'use strict';
// Local diagnostic only. No delivery threshold and no hooks in the game.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {parseArgs}=require('node:util');
const {serve}=require('./site.cjs');
const pkg=require('./package.cjs');
const {account,key}=require('./continuity/data.cjs');

// ArrowRight moves NE on this map. Keep the same clear line on both passes.
const routes=[['Tallyport',984,2111,1],['Aldermoot',921,738,8],['Wilderness',1004,2015,0]];
// The same outdoor line as the portrait motion check. Use both directions,
// plus a screen diagonal and a straight walk over the quay's paving.
const directions=[['Path down',1023,2040,0,'down'],['Path up',1027,2044,0,'up'],
  ['Path diagonal',1023,2043,0,'diagonal'],['Town down',963,2106,1,'down']];
const round=n=>Math.round(n*100)/100;
function stats(intervals){
  assert(intervals.length&&intervals.every(n=>Number.isFinite(n)&&n>0),'Invalid frame intervals');
  const sorted=intervals.slice().sort((a,b)=>a-b);
  const percentile=p=>sorted[Math.ceil(p*sorted.length)-1];
  const ms=intervals.reduce((a,b)=>a+b,0),over=t=>intervals.filter(x=>x>t).length;
  return {frames:sorted.length,ms:round(ms),p50:percentile(.5),p95:percentile(.95),worst:sorted.at(-1),
    over50:over(50),over100:over(100),perMin50:round(over(50)*60000/ms),perMin100:round(over(100)*60000/ms)};
}
function check(sample,walk,zoom,phone,direction='right'){
  const {capture:c,dx,dy,latencyMs}=sample;
  assert(c&&!c.interruptions&&c.samples<c.limit&&c.samples===c.intervalsMs.length,'Interrupted or capped capture');
  assert.deepEqual(c.start,c.end,'Frame environment changed');
  assert.equal(c.start.dpr,phone?3:1);
  assert.deepEqual(c.start.viewport,phone?[390,720]:[1280,800],'Wrong viewport');
  assert(Math.abs(c.start.zoom-zoom*(phone?2:3)/100)<1e-6,'Wrong effective camera zoom');
  if(walk){
    const clear=direction==='right'?dx>0&&dy<0&&Math.abs(dx+dy)<.05:
      direction==='down'?dx>0&&dy>0&&Math.abs(dx-dy)<.05:
      direction==='up'?dx<0&&dy<0&&Math.abs(dx-dy)<.05:
      direction==='diagonal'&&dx>0&&Math.abs(dy)<.05;
    assert(clear&&Math.hypot(dx,dy)>=.5,'Missing or obstructed walk '+direction);
    assert(Number.isFinite(latencyMs)&&latencyMs>=0,'Missing movement latency');
  }else assert.equal(Math.hypot(dx,dy),0,'Unexpected idle movement');
  return stats(c.intervalsMs);
}
function schedule(mode,count,oldZoom){
  assert(Number.isInteger(count)&&count>0&&count<=20,'Expected 1–20 runs');
  if(oldZoom!==undefined)assert(mode!=='candidate'&&['110','115'].includes(oldZoom),'Use --old-zoom 110 or 115 with a baseline');
  const result=[];
  for(let i=1;i<=count;i++){
    const variants=mode==='candidate'?[]:oldZoom?['old'+oldZoom]:['old110','old115'];
    if(mode!=='baseline')variants.push('new115');
    if(i%2===0)variants.reverse();
    for(const profile of ['desktop','phone'])for(const variant of variants)result.push({run:i,profile,variant});
  }
  return result;
}

// Install before startup, exclusively for the separate diagnostic run.
// Attribute work during synchronous game loop callbacks, not art load or DOM events.
function instrument(){
  const raf=window.requestAnimationFrame;
  let current;
  const counters=window.fieldCounters={};
  window.requestAnimationFrame=function(cb){
    if(cb.name!=='loop')return raf.call(window,cb);
    return raf.call(window,function(ts){
      current=counters;
      const t=performance.now();
      try{return cb.call(window,ts);}
      finally{
        current.loopMs=(current.loopMs||0)+performance.now()-t;
        current.loops=(current.loops||0)+1;
        current=null;
      }
    });
  };
  for(const name of ['drawImage','fillRect','getImageData','putImageData','clearRect']){
    const proto=CanvasRenderingContext2D.prototype,original=proto[name];
    proto[name]=function(...args){
      if(current){
        current[name]=(current[name]||0)+1;
        const view=this.canvas;
        if(view.className==='over'||view.parentNode?.id==='minimap'){
          const key=(view.className==='over'?'overlay':'mini')+'_'+name;
          current[key]=(current[key]||0)+1;
        }
      }
      return original.apply(this,args);
    };
  }
}
// Sample both startup and each scene in the diagnostic pass. Inclusive counts
// overlap, so a caller cannot be added to any of its descendants.
function cpuSamples({nodes,samples}){
  const parents=new Map(),names=new Map();
  for(const {id,callFrame,children} of nodes){
    names.set(id,callFrame.functionName||'(anonymous)');
    for(const child of children||[])parents.set(child,id);
  }
  const inclusive=Object.create(null),self=Object.create(null);
  for(const id of samples){
    const leaf=names.get(id);
    self[leaf]=(self[leaf]||0)+1;
    const seen=new Set();
    for(let node=id;node!=null;node=parents.get(node)){
      const name=names.get(node);
      if(seen.has(name))continue;
      seen.add(name);
      inclusive[name]=(inclusive[name]||0)+1;
    }
  }
  return {samples:samples.length,self,inclusive};
}
async function sampling(page){
  const client=await page.context().newCDPSession(page);
  await client.send('Profiler.enable');
  return {
    start:()=>client.send('Profiler.start'),
    stop:async()=>cpuSamples((await client.send('Profiler.stop')).profile)
  };
}
function monitorTerrain(){
  const chunks=Scene.debug().world.chunks,get=chunks.get,set=chunks.set;
  // A hit reinserts a canvas under the same key. The same canvas painted
  // for a different chunk is fresh raster work, including unseen warmups.
  const seen=new WeakMap(Array.from(chunks,([key,value])=>[value,key]));
  chunks.set=function(key,value){
    if(seen.get(value)!==key){
      seen.set(value,key);
      const c=window.fieldCounters;
      c.terrainPaint=(c.terrainPaint||0)+1;
    }
    return set.call(this,key,value);
  };
  chunks.get=function(key){
    const value=get.call(this,key),c=window.fieldCounters;
    const name=value?'terrainHit':'terrainMiss';
    c[name]=(c[name]||0)+1;
    return value;
  };
}
function memory(){
  const d=Scene.debug();
  const numeric=obj=>Object.fromEntries(Object.entries(obj).filter(([,n])=>Number.isFinite(n)));
  let chunkBytes=0;
  for(const ch of d.world.chunks.values())chunkBytes+=ch.width*ch.height*4;
  return {actors:d.world.ents.length,heap:performance.memory?.usedJSHeapSize??null,chunks:d.world.chunks.size,chunkBytes,
    npc:numeric(d.npcCache()),regional:numeric(d.regionalBuildingCache()),measured:numeric(d.measuredBuildingCache()),
    buildings:numeric(d.buildingCache()),characters:numeric(CharacterBank.status())};
}
async function boot(page,url,zoom,phone,diagnose){
  const origin=new URL(url).origin;
  assert.equal(new URL(url).hostname,'localhost');
  await page.addInitScript(({seed,key,origin,zoom})=>{
    if(window!==top||location.origin!==origin)return;
    if(localStorage.length)throw Error('Expected disposable origin');
    localStorage.setItem(key,JSON.stringify(seed));
    localStorage.setItem('brasswake.visibility',JSON.stringify({zoom}));
    let state=81083;
    Math.random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
    window.addEventListener('click',e=>{
      if(e.target.closest('[data-menu-action="session.play"]'))window.playTime=performance.now();
    },true);
  },{seed:account(),key,origin,zoom});
  if(diagnose)await page.addInitScript(instrument);
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden',timeout:60000});
  const play=page.locator('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
  if(phone)await play.tap();else await play.click();
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  await page.waitForFunction(()=>Scene.viewSettled());
  const times=await page.evaluate(()=>{
    const now=performance.now();
    return {navigationMs:Math.round(now),playMs:Math.round(now-window.playTime)};
  });
  assert(times.playMs>0,'Missing Play input');
  return times;
}

// Native event creation until first observed changed position, after a scene draw.
// Record inside the page so Playwright round trips cannot lengthen the sampled walk.
function arm({event,ms}){
  const {P}=Scene.debug(),x=P.fx,y=P.fy;
  window.fieldSample=new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('Missing input or scene frame')),ms+10000);
    const start=e=>{
      if(e&&!e.isTrusted)return reject(Error('Expected a real browser input'));
      const t=performance.now();
      const counters=window.fieldCounters;
      if(counters)for(const k in counters)counters[k]=0;
      Scene.startFrameCapture();
      let latencyMs=null;
      function sample(){
        const now=performance.now(),dx=P.fx-x,dy=P.fy-y;
        if(e&&latencyMs==null&&(dx||dy))latencyMs=now-e.timeStamp;
        if(now-t<ms)return requestAnimationFrame(sample);
        clearTimeout(timeout);
        resolve({capture:Scene.finishFrameCapture(),dx,dy,latencyMs,elapsedMs:now-t,
          diagnostics:counters?{...counters}:null});
      }
      requestAnimationFrame(sample);
    };
    if(event)window.addEventListener(event,start,{once:true,capture:true});else start();
  });
}
async function input(page,phone){
  if(!phone){
    const keys={right:['ArrowRight'],up:['ArrowUp'],down:['ArrowDown'],diagonal:['ArrowDown','ArrowRight']};
    const press=(method,direction)=>Promise.all(keys[direction].map(key=>page.keyboard[method](key)));
    return {event:'keydown',down:dir=>press('down',dir),up:dir=>press('up',dir)};
  }
  const client=await page.context().newCDPSession(page);
  const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints});
  return {event:'pointerdown',async down(direction){
    const box=await page.locator('#movement-joystick:visible').boundingBox();
    assert(box,'Missing joystick');
    const [x,y]={right:[.75,.5],up:[.5,.25],down:[.5,.75],diagonal:[.7,.6]}[direction];
    await touch('touchStart',[{x:box.x+box.width*x,y:box.y+box.height*y}]);
  },up:()=>touch('touchEnd',[])};
}
async function enter(page,route){
  return page.evaluate(async([name,x,y,r])=>{
    const counters=window.fieldCounters;
    if(counters)for(const k in counters)counters[k]=0;
    const t=performance.now();
    Scene.hop(x,y);
    const {P}=Scene.debug();
    if(P.fx!==x||P.fy!==y||Geography.inTown(x,y)!==r)throw Error('Invalid route start '+name);
    let firstFrameMs;
    do{
      if(performance.now()-t>20000)throw Error('Did not settle '+name);
      await new Promise(requestAnimationFrame);
      firstFrameMs??=Math.round(performance.now()-t);
    }while(!Scene.viewSettled());
    return {firstFrameMs,settledMs:Math.round(performance.now()-t),diagnostics:counters?{...counters}:null};
  },route);
}
async function trial(browser,url,job,options,log){
  const phone=job.profile==='phone',zoom=job.variant==='old110'?110:115;
  const context=await browser.newContext({viewport:phone?{width:390,height:720}:{width:1280,height:800},
    isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?3:1});
  try{
    const page=await context.newPage(),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status());});
    const profiler=options.diagnose?await sampling(page):null;
    await profiler?.start();
    const startup=await boot(page,url,job.variant==='old115'?115:110,phone,options.diagnose);
    if(profiler){
      startup.cpu=await profiler.stop();
      await page.evaluate(monitorTerrain);
    }
    const controls=await input(page,phone),walks=[];
    log({...job,startup,memory:await page.evaluate(memory)});
    async function windowSample(name,pass,arrival,direction='right'){
      const walk=pass!=='idle';
      await profiler?.start();
      await page.evaluate(arm,{event:walk?controls.event:null,ms:options.ms});
      if(walk)await controls.down(direction);
      let sample;
      try{sample=await page.evaluate(()=>window.fieldSample);}
      finally{if(walk)await controls.up(direction);}
      const {capture,dx,dy,latencyMs,elapsedMs,diagnostics}=sample;
      if(profiler&&diagnostics)diagnostics.cpu=await profiler.stop();
      let timing;
      try{
        timing=check(sample,walk,zoom,phone,direction);
        if(options.diagnose)assert(diagnostics?.loops>0&&diagnostics.drawImage>0,'Missing instrumented scene draws');
      }catch(e){
        log({...job,name,pass,failedSample:sample});
        throw e;
      }
      const movement=walk?{latencyMs:round(latencyMs),tiles:round(Math.hypot(dx,dy)),
        tilesPerSec:round(Math.hypot(dx,dy)*1000/elapsedMs)}:{};
      log({...job,name,pass,arrival,timing,...movement,dx,dy,elapsedMs,diagnostics,capture,memory:await page.evaluate(memory)});
      if(walk)walks.push({intervals:capture.intervalsMs,latencyMs,elapsedMs,tiles:Math.hypot(dx,dy)});
      return timing;
    }
    const idle=await windowSample('Tallyport','idle');
    for(const route of options.routes)for(const pass of ['first','repeat']){
      await windowSample(route[0],pass,await enter(page,route),route[4]);
    }
    assert.deepEqual(errors,[],'Page errors '+errors.join('\n'));
    const sum=field=>walks.reduce((n,w)=>n+w[field],0);
    const walksTiming=stats(walks.flatMap(w=>w.intervals));
    return {...job,navigationMs:startup.navigationMs,playMs:startup.playMs,idleP95:idle.p95,...walksTiming,
      fps:round(1000*walksTiming.frames/walksTiming.ms),
      meanLatencyMs:round(sum('latencyMs')/walks.length),tilesPerSec:round(sum('tiles')*1000/sum('elapsedMs'))};
  }finally{await context.close();}
}
function medians(rows){
  const groups=new Map();
  for(const row of rows){
    const key=row.profile+' '+row.variant;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(row);
  }
  return [...groups].map(([key,group])=>{
    const out={key,runs:group.length};
    for(const k of ['navigationMs','playMs','idleP95','fps','p95','perMin50','perMin100','meanLatencyMs','tilesPerSec']){
      const a=group.map(row=>row[k]).sort((a,b)=>a-b);
      out[k]=round((a[(a.length-1)>>1]+a[a.length>>1])/2);
    }
    return out;
  });
}
async function main(args){
  const {values}=parseArgs({args,options:{before:{type:'string'},baseline:{type:'boolean'},runs:{type:'string'},'old-zoom':{type:'string'},
    profile:{type:'string'},ms:{type:'string',default:'1600'},diagnose:{type:'boolean'},directions:{type:'boolean'}}});
  const selected=values.directions?directions:routes;
  const {BW_SCRATCH:scratch,BW_DIST:dist,BW_OUTPUT:output}=process.env;
  assert(scratch&&dist&&output,'Use node qa/temporary.cjs qa/field-bench.cjs');
  assert(!(values.before&&values.baseline),'Choose either --before <old dist> or --baseline');
  const mode=values.before?'paired':values.baseline?'baseline':'candidate';
  const runs=Number(values.runs??(mode==='paired'&&!values.diagnose?3:1));
  const jobs=schedule(mode,runs,values['old-zoom'])
    .filter(j=>values.profile===undefined||j.profile===values.profile);
  assert(jobs.length,'Expected --profile desktop or phone');
  const ms=Number(values.ms);
  assert(Number.isInteger(ms)&&ms>=1000&&ms<=10000,'Expected 1000–10000 ms per window');
  const file=path.join(output,'logs','field-'+(values.diagnose?'diagnostic':'timing')+'-'+Date.now()+'.log');
  const log=row=>fs.appendFileSync(file,JSON.stringify(row)+'\n');
  console.log('Field benchmark',file);
  const current=pkg.verify(pkg.commit(),dist);
  const before=values.before&&path.resolve(values.before);
  const old=before&&pkg.verify(JSON.parse(fs.readFileSync(path.join(before,'release.json'))).commit,before);
  if(old)assert.notEqual(old.htmlSha256,current.htmlSha256,'Identical game packages');
  const browser=await require('playwright').chromium.launch({headless:true,downloadsPath:scratch});
  const results=[];
  try{
    log({current,old,browser:browser.version(),mode,ms,diagnose:!!values.diagnose,jobs,routes:selected});
    for(const job of jobs){
      const site=await serve(0,before&&job.variant.startsWith('old')?before:dist);
      try{
        const result=await trial(browser,site.url,job,{...values,ms,routes:selected},log);
        results.push(result);
        log({result});
        console.log(JSON.stringify(result));
      }finally{site.close();}
    }
    const summary=medians(results);
    log({summary});
    console.table(summary);
  }catch(error){
    log({error:error.stack});
    throw error;
  }finally{await browser.close();}
}
module.exports={stats,check,schedule,medians,cpuSamples,monitorTerrain};
if(require.main===module)main(process.argv.slice(2)).catch(error=>{console.error(error);process.exitCode=1;});
