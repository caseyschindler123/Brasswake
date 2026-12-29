'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {open}=require('../../src/core/crash_recorder');

function device(){
  const local=new Map([['save','untouched']]);
  const store={getItem:k=>local.get(k),setItem:(k,v)=>local.set(k,v)};
  let time=0;
  function boot(origin,storage=()=>store){
    const state={phase:'field',running:true,callbacks:4,steps:3,draws:4,fadePct:85,
      name:'private',message:'private',width:'private'};
    const recorder=open({storage,origin,build:'acdef1234567',standalone:true,
      now:()=>time+=2000,observe:()=>state});
    recorder.record('boot');
    return {...recorder,state};
  }
  return {boot,local,store};
}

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
