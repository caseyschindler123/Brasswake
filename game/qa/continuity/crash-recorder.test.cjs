'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {open}=require('../../src/core/crash_recorder');

function device(){
  const local=new Map([['save','untouched']]);
  const store={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)};
  let time=0;
  function boot(origin,storage=()=>store,discarded){
    const state={phase:'field',running:true,callbacks:4,steps:3,draws:4,fadePct:85,
      name:'private',message:'private',width:'private'};
    const recorder=open({storage,origin,build:'acdef1234567',standalone:true,discarded,
      now:()=>time+=2000,observe:()=>state});
    recorder.record('boot');
    return {...recorder,state};
  }
  return {boot,local,store};
}

test('Latest trusted page transitions survive row turnover without storing raw events',()=>{
  const {boot,local}=device(),app=boot(1,undefined,true);
  app.record('pageshow',false);
  app.record('hidden');
  app.record('pagehide',true);
  app.record('pageshow',true);
  app.record('visible');
  for(let i=0;i<20;i++)app.record('rotate');
  const {columns,sessions}=JSON.parse(boot(2).report());
  assert.equal(columns.length,53);
  assert.equal(sessions[0].rows.length,18);
  assert.ok(sessions[0].rows.every(row=>row.length===53&&row[1]==='rotate'));
  assert.deepEqual(sessions[0].lifecycle,{
    discarded:1,pageshow:[10000,1],pagehide:[8000,1],hidden:6000,visible:12000
  });
  assert.deepEqual(sessions[1].lifecycle,{discarded:null});
  assert.equal(local.get('save'),'untouched');
});

test('Older sessions, tampered lifecycle fields and invalid artwork readings remain safe to copy',()=>{
  const {boot,local}=device(),key='brasswake.crash.v1';
  const first=boot(1);
  first.record('sample');
  const [older]=JSON.parse(local.get(key));
  delete older.lifecycle;
  delete older.art;
  local.set(key,JSON.stringify([older]));
  const app=boot(2,undefined,'private');
  app.record('pagehide',{persisted:true,href:'private'});
  Object.assign(app.state,{workerPeakBytes:'private',lastJobType:'private',lastJobAgeMs:-20,
    transientBytes:1.25,peakTransientBytes:Number.MAX_SAFE_INTEGER+1,peakCreatureMs:'private',peakMountMs:-1});
  app.record('sample');
  const live=JSON.parse(app.report()).sessions.at(-1);
  assert.deepEqual(live.art,[[10000,null,null,null,null,null,null,null]]);
  assert.deepEqual(live.lifecycle,{discarded:null,pagehide:[8000,null]});
  live.lifecycle={discarded:'private',pageshow:[1,'private'],pagehide:['private',0],hidden:[],visible:-1,url:'private'};
  live.art.push([10000,5,99,'private',0,1],[1234,4,2,1,4,1],['private'],
    [10000,5,1,1,0,1,'private',1],[10000,5,1,1,0,1,0,-1]);
  local.set(key,JSON.stringify([older,live]));
  const report=boot(3,undefined,false).report();
  assert.doesNotMatch(report,/private/);
  const {sessions}=JSON.parse(report);
  assert.equal(sessions[0].rows.length,2);
  assert.equal(sessions[0].lifecycle,undefined);
  assert.equal(sessions[2].lifecycle.discarded,0);
  assert.deepEqual(sessions[1].art,[[10000,null,null,null,null,null,null,null]]);
  assert.equal(local.get('save'),'untouched');
});

test('Older artwork samples keep their byte estimates and have no invented first-use timings',()=>{
  const {boot,local}=device(),key='brasswake.crash.v1',app=boot(1);
  app.record('sample');
  const [session]=JSON.parse(local.get(key));
  const old=[4000,100,2,10,508,1020];
  session.art=[old,[...old,20],[...old,20,40,60]];
  local.set(key,JSON.stringify([session]));
  const {sessions}=JSON.parse(boot(2).report());
  assert.deepEqual(sessions[0].art,[[...old,null,null]]);
});

test('Only six recent two-second samples carry painter, transient byte and first-use estimates',()=>{
  const {boot}=device(),app=boot(1);
  for(let i=0;i<12;i++){
    Object.assign(app.state,{workerPeakBytes:77000000,lastJobType:'gait',lastJobAgeMs:i,
      transientBytes:1000+i,peakTransientBytes:22000,peakCreatureMs:i<8?null:0,peakMountMs:i<8?null:17});
    app.record('sample');
  }
  app.record('rotate');
  const {artColumns,sessions}=JSON.parse(boot(2).report());
  assert.deepEqual(artColumns,['uptimeMs','workerPeakBytes','lastJobType','lastJobAgeMs','transientBytes','peakTransientBytes',
    'peakCreatureMs','peakMountMs']);
  const {art,rows}=sessions[0];
  assert.equal(art.length,6);
  assert.deepEqual(art.map(r=>r[0]),rows.filter(r=>r[1]==='sample').map(r=>r[0]));
  assert.deepEqual(art[0].slice(-2),[null,null]);
  assert.deepEqual(art.at(-1),[26000,77000000,2,11,1011,22000,0,17]);
});

test('A failed display reading still leaves a lifecycle timestamp without a guessed phase',()=>{
  const {boot,local}=device(),app=boot(1);
  Object.defineProperty(app.state,'phase',{get(){throw Error('private')}});
  app.record('hidden');
  app.record('pagehide',false);
  const [session]=JSON.parse(local.get('brasswake.crash.v1'));
  assert.deepEqual(session.lifecycle,{discarded:null,hidden:4000,pagehide:[6000,0]});
  assert.deepEqual(session.rows.map(row=>row[1]),['boot']);
});

test('Real launch handlers capture fast transitions before saving, outside the fault throttle',()=>{
  const src=require('node:fs').readFileSync(require.resolve('../../src/game.js'),'utf8');
  const log=src.slice(src.indexOf('  let crashLog,'),src.indexOf('  let recoveryPaused='));
  const departure=src.slice(src.indexOf('  function storeDeparture('),src.indexOf('  function startupSnapshot('));
  const {store,local}=device(),intervals=[],seen=[];
  function target(){
    const handlers={};
    return {
      addEventListener(type,fn,capture){const list=handlers[type]||=[];if(capture)list.unshift(fn);else list.push(fn);},
      fire(type,persisted,isTrusted=true){for(const fn of handlers[type])fn({type,persisted,isTrusted});}
    };
  }
  const document=Object.assign(target(),{hidden:false,querySelector:()=>null,querySelectorAll:()=>[]});
  const window=target();
  let at=80;
  const read=()=>JSON.parse(local.get('brasswake.crash.v1'))[0];
  const ctx={document,window,localStorage:store,CrashRecorder:require('../../src/core/crash_recorder'),
    innerWidth:390,innerHeight:720,navigator:{standalone:true},PracticeBoot:{active:false},
    performance:{now:()=>at,timeOrigin:1234567,getEntriesByType:()=>[{type:'back_forward'}]},
    setInterval:(fn,ms)=>intervals.push({fn,ms}),Date:{now:()=>1234567+at},
    A:{},S:{path:true},F:null,PK:null,SB:null,entry:null,openingPresentation:()=>false,
    startupPending:false,sceneUp:true,Scene:{crashState:()=>({running:true,peakCreatureMs:5})},
    CharacterBank:{status:()=>({transientBytes:400,peakTransientBytes:800})},
    CharacterField:{stats:()=>({peakMountMs:19,motion:{failed:[],lastJobType:'rack',lastJobAgeMs:20,workerPeakBytes:4096}})},
    $:()=>({}),Sound:{state:()=>0},leavingForPractice:false,deviceSave:{ok:true},
    calendarSuspended:false,calendarResetTick(){},calendarCheckOwnership(){},fitPanel(){},flush(){},
    save(){seen.push(read().rows.at(-1)[1]);}
  };
  require('node:vm').runInNewContext(log+departure+'\nstartCrashLog();',ctx);
  window.fire('pageshow',false);
  at=2000;
  intervals.find(t=>t.ms===2000).fn();
  assert.deepEqual(read().art,[[2000,4096,3,20,400,800,5,19]]);
  document.hidden=true;
  at=2100;document.fire('visibilitychange');
  at=2200;window.fire('pagehide',true);
  at=2300;window.fire('pageshow',true);
  document.hidden=false;
  at=2400;document.fire('visibilitychange');
  at=2500;window.fire('pagehide',false);
  at=2600;window.fire('pageshow',false,false);
  const recovery=read();
  assert.deepEqual(seen,['hidden','pagehide','pagehide']);
  assert.deepEqual(recovery.lifecycle,{discarded:null,pageshow:[2300,1],pagehide:[2500,0],hidden:2100,visible:2400});
  assert.equal(recovery.rows.filter(r=>r[1]==='pagehide').length,2);
  assert.equal(JSON.parse(local.get('brasswake.diagnostics')).filter(e=>e.kind==='pagehide').length,1);
});

test('Travel counters preserve earlier canvas records and share no painter messages',()=>{
  const {boot,local}=device(),origin=boot(1);
  origin.state.canvasAllocBytes=560000000;
  const {columns,sessions}=JSON.parse(origin.report());
  const end=columns.indexOf('canvasAllocBytes')+1;
  sessions[0].rows=sessions[0].rows.map(row=>row.slice(0,end));
  local.set('brasswake.crash.v1',JSON.stringify(sessions));
  const next=boot(2),values={painterStarts:2,painterAwake:1,stripRequests:31,stripFailures:0,
    frameBytes:16200000,materialBytes:9420000,terrainBuilds:201,terrainFallbacks:4,regionalBuilds:277};
  Object.assign(next.state,values,{painterAwake:true,stripFailures:'private'});
  next.record('sample');
  const out=next.report(),result=JSON.parse(out);
  assert.doesNotMatch(out,/private/);
  const [a,b]=result.sessions;
  assert.equal(a.rows.at(-1)[end-1],560000000);
  for(const [k,v] of Object.entries(values)){
    const i=result.columns.indexOf(k);
    assert.ok(i>=end,k);
    assert.equal(a.rows.at(-1)[i],null,k);
    assert.equal(b.rows.at(-1)[i],k==='stripFailures'?null:v,k);
  }
});

test('Independent ticks retain a stalled frame through a white reset, reentry and relaunch',()=>{
  const {boot,local}=device();
  const first=boot(1);
  first.record('entered');
  for(let i=0;i<100;i++)first.record('sample');
  const second=boot(2);
  second.record('rotate');
  second.state.painterClosed=true;
  second.record('frame');
  second.record('hidden');
  const report=JSON.parse(boot(3).report());
  assert.equal(report.saved,true);
  const at=k=>report.columns.indexOf(k);
  assert.deepEqual(report.sessions.map(s=>s.start),[1,2,3]);
  const [a,b]=report.sessions;
  assert.ok(a.rows.some(r=>r[1]==='entered'));
  const ticks=a.rows.filter(r=>r[1]==='sample');
  assert.equal(ticks.length,6);
  assert.ok(ticks[5][0]>ticks[0][0]);
  assert.ok(ticks.every(r=>r[at('callbacks')]===4&&r[at('fadePct')]===85&&r[at('draws')]===4));
  assert.equal(b.rows.find(r=>r[1]==='frame')[at('painterClosed')],1);
  assert.equal(local.get('save'),'untouched');
});

test('Pre-comparison sessions retain eviction readings and new sessions count repeat and canvas volume',()=>{
  const {boot,local}=device();
  const old=boot(1);
  old.state.evictions=30;
  old.record('sample');
  const {sessions,columns}=JSON.parse(old.report());
  sessions[0].rows=sessions[0].rows.map(row=>row.slice(0,columns.indexOf('readmissions')));
  local.set('brasswake.crash.v1',JSON.stringify(sessions));
  const next=boot(2);
  Object.assign(next.state,{readmissions:4,canvasAllocBytes:136000,buildingBuilds:6});
  next.record('sample');
  const [a,b]=JSON.parse(next.report()).sessions;
  assert.equal(a.rows.at(-1)[columns.indexOf('evictions')],30);
  assert.equal(a.rows.at(-1)[columns.indexOf('readmissions')],null);
  assert.equal(b.rows.at(-1)[columns.indexOf('readmissions')],4);
  assert.equal(b.rows.at(-1)[columns.indexOf('canvasAllocBytes')],136000);
});

test('Older reports survive stall recovery and new image counters without invented readings',()=>{
  const {boot,local}=device();
  const row=[500,'entered','field',0,390,797,1,1,0,100,0,0,1,477,900,1170,2208,111144960,5,537268,0,0,1,null,0];
  local.set('brasswake.crash.v1',JSON.stringify([{start:1,build:'c5b3dfd5',standalone:true,rows:[row,[...row,123]]}]));
  const current=boot(2);
  Object.assign(current.state,{stalls:1,wakes:0,peakBytes:120000000,scenePending:4,controlled:true,navigation:1});
  current.record('stall');
  current.state.wakes++;
  current.record('wake');
  const {columns,sessions}=JSON.parse(current.report());
  const [old,now]=sessions;
  assert.equal(old.rows.length,1);
  assert.equal(old.rows[0].length,columns.length);
  assert.deepEqual(old.rows[0].slice(0,row.length),row);
  assert.ok(old.rows[0].slice(row.length).every(v=>v===null));
  const value=(event,name)=>now.rows.find(r=>r[1]===event)[columns.indexOf(name)];
  assert.equal(value('stall','wakes'),0);
  assert.equal(value('wake','wakes'),1);
  assert.equal(value('wake','peakBytes'),120000000);
  assert.equal(value('wake','controlled'),1);
});

test('Crash export bounds history, rejects tampered strings and excludes unrelated keys',()=>{
  const {boot,local}=device();
  const key='brasswake.crash.v1';
  local.set(key,'broken');
  for(let t=1;t<=8;t++){
    const app=boot(t);
    for(let i=0;i<40;i++)app.record('error');
    app.record('private');
  }
  const data=JSON.parse(local.get(key));
  assert.equal(data.length,6);
  assert.ok(data.every(s=>s.rows.length===18));
  data[5].secret='private';
  data[5].rows[0][5]='private';
  data[4].build='private';
  data.push(null);
  local.set(key,JSON.stringify(data));
  const result=boot(9).report();
  assert.doesNotMatch(result,/private|untouched/);
  assert.ok(JSON.parse(result).sessions.some(s=>s.start===8&&s.rows.length===17));
});

test('Large valid counters keep the last complete session readable on the next launch',()=>{
  const {boot,local}=device();
  const key='brasswake.crash.v1';
  for(let t=1;t<=6;t++){
    const app=boot(t);
    const {columns,artColumns}=JSON.parse(app.report());
    for(const name of [...columns.slice(3),...artColumns.slice(1)])app.state[name]=Number.MAX_SAFE_INTEGER;
    app.state.lastJobType='paint';
    for(let i=0;i<18;i++){
      app.record('error');
      assert.ok(local.get(key).length<=32768);
    }
    for(let i=0;i<6;i++){
      app.record('sample');
      assert.ok(local.get(key).length<=32768);
    }
  }
  const {sessions}=JSON.parse(boot(7).report());
  assert.deepEqual(sessions.slice(-2).map(s=>s.start),[6,7]);
  assert.equal(sessions.at(-2).rows.length,18);
  assert.equal(sessions.at(-2).art.length,6);
  assert.deepEqual(sessions.at(-2).art[5].slice(-2),[Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER]);
  assert.equal(local.get('save'),'untouched');
});

test('A failed observation cannot inherit a successful save from a previous tick',()=>{
  const {boot,local}=device();
  const app=boot(1);
  const before=Array.from(local);
  Object.defineProperty(app.state,'phase',{get(){throw Error('unavailable')}});
  assert.equal(JSON.parse(app.report()).saved,false);
  assert.deepEqual(Array.from(local),before);
});

test('Storage denial or quota never blocks the game or erases a previous launch',()=>{
  const {boot,local,store}=device();
  boot(1);
  const before=Array.from(local);
  const denied=()=>{throw Error('denied')};
  for(const storage of [denied,()=>({...store,setItem:denied})]){
    const app=boot(2,storage);
    app.record('contextlost');
    const out=JSON.parse(app.report());
    assert.equal(out.saved,false);
    assert.ok(out.sessions.at(-1).rows.some(r=>r[1]==='contextlost'));
    assert.deepEqual(Array.from(local),before);
  }
});
