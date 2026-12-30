'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {open}=require('../../src/core/crash_trials');

const key='brasswake.trials.v1',build='a'.repeat(64);

test('A room trial needs movement, validates its order and restores only known numeric checkpoints',()=>{
  const {boot,state}=device(),first=boot();
  assert.equal(first.claim('rooms').mode,'P');
  first.sample(2000,{distance:0});
  assert.equal(boot().inspect().next,'P');
  const run=boot();
  assert.equal(run.claim('continue').durationMs,120000);
  run.sample(2000,{distance:2,buildingBuilds:40,private:88888});
  run.sample(4000,{distance:6,buildingBuilds:51});
  assert.equal(run.end('complete',119999).error,'state');
  const saved=JSON.parse(state.raw);
  saved.results[1].previous.secret='hidden';
  state.raw=JSON.stringify(saved);
  assert.deepEqual(boot().inspect().results[1].previous,{elapsedMs:2000,buildingBuilds:40});
  for(const reverse of [true,'yes',1]){
    state.raw=JSON.stringify({...saved,reverse});
    assert.equal(boot().inspect().error,'malformed');
  }
  state.raw=JSON.stringify(saved);
  const single=boot();
  single.claim('single-R');
  single.end('complete',120000);
  assert.equal(boot().claim('rooms').mode,'Q');
});
function device(){
  const state={raw:null,writes:0};
  const store={
    getItem(name){assert.equal(name,key);return state.raw;},
    setItem(name,value){assert.equal(name,key);state.writes++;state.raw=value;}
  };
  const boot=(overrides={})=>open({storage:()=>store,build,now:()=>1000,...overrides});
  return {state,store,boot};
}

test('An interrupted walk waits for explicit continuation and preserves the last sample and peaks',()=>{
  const {state,boot}=device();
  const a=boot();
  assert.equal(a.inspect().status,'empty');
  assert.equal(a.claim('continue').error,'state');
  assert.equal(state.writes,0);
  assert.equal(a.claim('start').mode,'A');
  assert.equal(a.sample(2000,{distance:4.125,standalone:true,sceneBytes:11000,draws:33}).status,'running');
  a.sample(4000,{distance:5.75,standalone:true,sceneBytes:8300,draws:40});
  const prior=state.raw;
  const next=boot();
  const resumed=next.inspect();
  assert.equal(resumed.status,'interrupted');
  assert.equal(resumed.next,'B');
  assert.equal(resumed.build,build);
  assert.equal(resumed.durationMs,180000);
  assert.equal(resumed.results[0].samples,2);
  assert.equal(resumed.results[0].elapsedMs,4000);
  assert.deepEqual(resumed.results[0].latest,{distance:5.75,standalone:1,sceneBytes:8300,draws:40});
  assert.equal(resumed.results[0].peaks.sceneBytes,11000);
  assert.deepEqual(JSON.parse(next.report()).results,resumed.results);
  assert.equal(next.sample(6000,{}).error,'state');
  assert.equal(next.end('complete',180000).error,'state');
  assert.equal(state.raw,prior);
  assert.equal(next.claim('continue').mode,'B');
  assert.equal(next.inspect().results[0].status,'interrupted');
  assert.equal(a.sample(6000,{}).error,'conflict');
});

test('Two completed baselines stop inconclusively. Only a deliberate rest claim enables B through G',()=>{
  const {boot}=device();
  const first=boot();
  first.claim('start');
  assert.equal(first.end('complete',179999).error,'state');
  assert.equal(first.end('complete',180000).next,'A');
  const repeat=boot();
  assert.equal(repeat.claim('continue').mode,'A');
  assert.equal(repeat.end('complete',180100).status,'inconclusive');
  assert.equal(boot().claim('continue').error,'state');
  for(const mode of 'BCDEFG'){
    const run=boot();
    assert.equal(run.claim(mode==='B'?'rest':'continue').mode,mode);
    assert.equal(run.end('complete',180000).status,mode==='G'?'finished':'complete');
  }
  const done=boot().inspect();
  assert.equal(done.next,null);
  assert.equal(done.results.map(r=>r.mode).join(''),'AABCDEFG');
  assert.equal(boot().claim('continue').error,'state');
});

test('Hidden, stopped, errored and pre-walk exits retry the same scenario. A final interruption cannot loop',()=>{
  const {boot}=device();
  boot().claim('start');
  assert.equal(boot().inspect().next,'A');
  const warming=boot();
  warming.claim('continue');
  warming.sample(10000,{distance:0});
  assert.equal(boot().inspect().next,'A');
  for(const status of ['paused','stopped','error']){
    const run=boot();
    run.claim('continue');
    run.sample(2000,{distance:3});
    assert.equal(run.end(status).status,status);
    assert.equal(boot().inspect().next,'A');
  }
  for(const mode of 'ABCDEFG'){
    const run=boot();
    assert.equal(run.claim('continue').mode,mode);
    run.sample(2000,{distance:1});
  }
  assert.equal(boot().inspect().status,'interrupted');
  assert.equal(boot().inspect().next,null);
  assert.equal(boot().claim('continue').error,'state');
});

test('Benchmarks allow stationary runs, independent 60 second timing and explicit single-mode resets',()=>{
  const {boot}=device();
  for(const mode of 'HIJKLMNO'){
    const run=boot();
    const started=run.claim(mode==='H'?'benchmark':'continue');
    assert.equal(started.suite,'benchmark');
    assert.equal(started.mode,mode);
    assert.equal(started.durationMs,60000);
    run.sample(2000,{distance:0,frames:120,frameSamples:119,dpr:2.75,medianMs:16.667,
      p95Ms:32.75,worstMs:62.9,over50:1,loadMs:144.125,fps:59.8,canvasAllocs:15,canvasAllocBytes:438982});
    if(mode==='I')continue;
    assert.equal(run.end('complete',59999).error,'state');
    assert.equal(run.end('complete',60000).status,mode==='O'?'finished':'complete');
  }
  const rows=boot().inspect().results;
  assert.equal(rows.map(r=>r.mode).join(''),'HIJKLMNO');
  assert.equal(rows[1].status,'interrupted');
  assert.equal(rows[1].latest.p95Ms,32.75);
  assert.equal(rows[1].peaks.canvasAllocBytes,438982);
  for(const mode of 'ABCDEFGHIJKLMNO'){
    const run=boot();
    const selected=run.claim('single-'+mode);
    assert.equal(selected.suite,'single');
    assert.equal(selected.mode,mode);
    assert.equal(selected.results.length,1);
    assert.equal(run.end('complete',selected.durationMs).status,'finished');
    assert.equal(boot().inspect().next,null);
  }
});

test('Privacy filtering applies at ingestion and export, including tampered and stale reports',()=>{
  const {boot,state}=device();
  const a=boot();
  a.claim('single-B');
  a.sample(2000,{distance:4,draws:Infinity,steps:NaN,width:'private',height:-1,standalone:false,
    unknown:701,sql:'private',waypoint:{name:'private'},hideNpcs:true,buildingFootprints:126});
  const parsed=JSON.parse(state.raw);
  assert.deepEqual(parsed.results[0].latest,{distance:4,standalone:0,hideNpcs:1,buildingFootprints:126});
  parsed.message='private';
  parsed.results[0].latest.width='private';
  parsed.results[0].peaks.player='private';
  parsed.results[0].latest.other=123;
  state.raw=JSON.stringify(parsed);
  const stale=boot({build:'b'.repeat(64)});
  assert.equal(stale.inspect().error,'stale');
  assert.equal(stale.inspect().build,build);
  assert.equal(stale.claim('continue').error,'stale');
  assert.doesNotMatch(stale.report(),/private|other/);
  assert.equal(JSON.parse(stale.report()).results[0].latest.buildingFootprints,126);
  assert.equal(stale.claim('start').mode,'A');
  assert.equal(stale.inspect().build,'b'.repeat(64));
  for(const raw of ['private','{}','x'.repeat(50001),JSON.stringify({...parsed,results:[null]}),
    JSON.stringify({...parsed,results:[{...parsed.results[0],status:'private'}]})]){
    state.raw=raw;
    const invalid=boot();
    assert.equal(invalid.inspect().error,'malformed');
    assert.equal(invalid.claim('continue').error,'malformed');
    assert.doesNotMatch(invalid.report(),/private/);
    assert.equal(state.raw,raw);
    assert.equal(invalid.claim('start').ok,true);
  }
});

test('The owner rejects concurrent claims, unconfirmed writes, quota failures and stale updates',()=>{
  const {boot,state,store}=device();
  const one=boot(),two=boot();
  one.claim('start');
  assert.equal(two.claim('benchmark').error,'conflict');
  assert.equal(one.claim('start').error,'state');
  assert.equal(one.claim('single-X').error,'state');
  one.sample(2000,{distance:1});
  assert.equal(one.sample(1000,{}).error,'state');
  assert.equal(one.end('private').error,'state');
  const snapshot=state.raw;
  const denied=()=>{throw Error('private');};
  assert.equal(boot({storage:denied}).claim('start').error,'storage');
  for(const setItem of [denied,()=>{}]){
    const run=boot({storage:()=>({...store,setItem})});
    assert.equal(run.claim('continue').error,'storage');
    assert.doesNotMatch(run.report(),/private/);
  }
  assert.equal(state.raw,snapshot);
  const other=boot({storage:()=>({...store,setItem(){state.raw='other owner';}})});
  assert.equal(other.claim('continue').error,'conflict');
  assert.equal(one.end('complete',180000).error,'conflict');
  assert.equal(state.raw,'other owner');
});

test('A same-millisecond replacement retires its previous writer. A quota error leaves the last saved sample',()=>{
  const {boot,state,store}=device();
  const original=boot();
  original.claim('start');
  const replacement=boot();
  replacement.claim('start');
  assert.equal(original.inspect().error,'conflict');
  assert.equal(original.end('paused',100).error,'conflict');
  replacement.sample(2000,{distance:4});
  const raw=state.raw;
  store.setItem=()=>{throw Error('private');};
  assert.equal(replacement.sample(4000,{distance:8}).error,'storage');
  assert.equal(state.raw,raw);
  const report=JSON.parse(boot().report());
  assert.equal(report.status,'interrupted');
  assert.equal(report.results[0].latest.distance,4);
  assert.equal(report.next,'B');
});

test('Long runs keep every decisive result and bound both synchronous writes and copied JSON',()=>{
  const {boot,state}=device();
  const fields=('distance laps waypoint width height worldW worldH overlayW overlayH dpr draws steps callbacks stalls wakes '+
    'frames frameSamples medianMs p95Ms worstMs over50 fps loadMs sceneBytes scenePending imageBytes imagePending '+
    'stripBytes stripPending peakBytes evictions admittedBytes evictedBytes decoding queuedImages peakDecoding '+
    'decodeFailures painterClosed worker terrainChunks terrainBytes terrainBuilds buildingBytes buildingBuilds buildingBudget '+
    'stadiumAllocs stadiumBytes visibleNpcs npcTicks canvasAllocs canvasAllocBytes simpleBuildings hideNpcs freezeNpcs '+
    'smallCache simpleTerrain terrainFallbacks buildingFootprints npcWarms suppressedNpcs').split(' ');
  const readings=Object.fromEntries(fields.map(name=>[name,Number.MAX_SAFE_INTEGER]));
  const first=boot();
  first.claim('start');
  for(let t=2000;t<=180000;t+=2000)first.sample(t,readings);
  assert.equal(first.end('complete').results[0].samples,90);
  for(let i=0;i<40;i++){
    const retry=boot();
    assert.equal(retry.claim('continue').mode,'A');
    retry.end('paused',30000,readings);
    assert.ok(state.raw.length<50000);
  }
  for(const mode of 'ABCDEFG'){
    const run=boot();
    assert.equal(run.claim(mode==='B'?'rest':'continue').mode,mode);
    run.end('complete',180000,readings);
    assert.ok(run.report().length<50000);
  }
  const done=boot().inspect();
  assert.ok(done.results.length<=28);
  assert.equal(done.results.filter(row=>row.status==='complete').map(r=>r.mode).join(''),'AABCDEFG');
  assert.deepEqual(done.results.at(-1).latest,readings);
});
