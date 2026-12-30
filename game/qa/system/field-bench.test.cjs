'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {stats,check,schedule,medians,cpuSamples}=require('../field-bench.cjs');

test('Field placement keeps the original junction and requires a clear three by three lane',()=>{
  const {placeCrossing}=require('../journey/field-motion.cjs');
  const world={w:2048,solid:{},seen:{},occ:new Map(),t:{}};
  const hops=[],scene={debug:()=>({world}),hop:(...p)=>hops.push(p)};
  const cell=(x,y)=>y*world.w+x;
  for(let y=2033;y<=2049;y++)for(let x=1023;x<=1025;x++)world.seen[cell(x,y)]=1;
  assert.equal(placeCrossing(scene),2040);
  for(const y of [2039,2042,2045])world.occ.set(cell(1024,y),{});
  assert.equal(placeCrossing(scene),2036);
  world.t[cell(1025,2036)]=4;
  world.solid[cell(1023,2046)]=1;
  assert.equal(placeCrossing(scene),2033);
  delete world.seen[cell(1023,2033)];
  assert.equal(placeCrossing(scene),2047);
  world.occ.set(cell(1025,2049),{});
  assert.throws(()=>placeCrossing(scene),/No clear crossing.*occupied.*unseen.*occupied/);
  assert.deepEqual(hops,[[1023,2040],[1023,2036],[1023,2033],[1023,2047]]);
});

test('Frame stalls use strict cutoffs and elapsed capture time',()=>{
  const sample=[100,50,120,10,20];
  assert.deepEqual(stats(sample),{frames:5,ms:300,p50:50,p95:120,worst:120,over50:2,over100:1,
    perMin50:400,perMin100:200});
  assert.equal(stats(Array.from({length:20},(_,i)=>20-i)).p95,19);
  assert.equal(sample[0],100);
  for(const bad of [[],[0],[NaN],[-1],[Infinity]])assert.throws(()=>stats(bad),/Invalid/);
});
test('Field sessions require actual movement, correct zoom and continuous frames',()=>{
  const screen={dpr:3,zoom:2.3,viewport:[390,720]};
  const capture={interruptions:0,samples:2,limit:3600,start:screen,end:screen,intervalsMs:[16.7,16.6]};
  const walk={capture,dx:2,dy:-2,latencyMs:42};
  assert.equal(check(walk,true,115,true).frames,2);
  assert.equal(check({...walk,dy:2},true,115,true,'down').frames,2);
  assert.equal(check({...walk,dx:-2},true,115,true,'up').frames,2);
  assert.equal(check({...walk,dy:0},true,115,true,'diagonal').frames,2);
  for(const direction of ['up','down','diagonal','unknown']){
    assert.throws(()=>check(walk,true,115,true,direction),/walk/);
  }
  assert.throws(()=>check({...walk,dx:.01,dy:.01},true,115,true,'down'),/walk/);
  assert.throws(()=>check({...walk,dy:2},true,115,true,'up'),/walk/);
  assert.throws(()=>check({...walk,dx:0,dy:0},true,115,true,'diagonal'),/walk/);
  assert.equal(check({...walk,dx:0,dy:0},false,115,true).frames,2);
  assert.throws(()=>check({...walk,dx:0,dy:0},true,115,true),/walk/);
  assert.throws(()=>check({...walk,dy:-1},true,115,true),/walk/);
  assert.throws(()=>check(walk,false,115,true),/idle/);
  assert.throws(()=>check({...walk,latencyMs:null},true,115,true),/latency/);
  assert.throws(()=>check(walk,true,110,true),/zoom/);
  const wrong={...screen,zoom:2.299};
  assert.throws(()=>check({...walk,capture:{...capture,start:wrong,end:wrong}},true,115,true),/zoom/);
  for(const changes of [{interruptions:1},{limit:2},{samples:1},{end:{...screen,dpr:2}}]){
    assert.throws(()=>check({...walk,capture:{...capture,...changes}},true,115,true));
  }
});
test('Terrain diagnostics distinguish new raster work from a cache promotion',()=>{
  const chunks=new Map(),counters={},ctx={Scene:{debug:()=>({world:{chunks}})},window:{fieldCounters:counters}};
  const watch=require('../field-bench.cjs').monitorTerrain;
  require('node:vm').runInNewContext('('+watch+')()',ctx);
  const tile={};
  chunks.set(7,tile);
  assert.equal(chunks.get(7),tile);
  chunks.delete(7);
  chunks.set(7,tile);
  assert.equal(chunks.get(8),undefined);
  chunks.set(7,{});
  assert.deepEqual(counters,{terrainPaint:2,terrainHit:1,terrainMiss:1});
  chunks.set(8,tile);
  assert.deepEqual(counters,{terrainPaint:3,terrainHit:1,terrainMiss:1},'a reused tile at a new key was painted again');
});
test('Alternating comparisons keep both baselines and profiles separate',()=>{
  const jobs=schedule('paired',3);
  assert.equal(jobs.length,18);
  const first=['old110','old115','new115'];
  for(const profile of ['desktop','phone']){
    assert.deepEqual(jobs.filter(j=>j.profile===profile).map(j=>j.variant),[...first,...first.slice().reverse(),...first]);
  }
  assert.equal(schedule('baseline',1).length,4);
  assert.equal(schedule('candidate',1).length,2);
  assert.deepEqual(schedule('paired',2,'115').filter(j=>j.profile==='desktop').map(j=>j.variant),
    ['old115','new115','new115','old115']);
  assert.throws(()=>schedule('paired',3,'100'),/old-zoom/);
  assert.throws(()=>schedule('candidate',3,'110'),/old-zoom/);
  for(const count of [0,1.5,NaN,21])assert.throws(()=>schedule('paired',count));
  const rows=jobs.map((job,i)=>({...job,p95:i,perMin50:i*2}));
  assert.deepEqual(medians(rows).map(r=>[r.key,r.runs,r.p95,r.perMin50]),[
    ['desktop old110',3,8,16],['desktop old115',3,7,14],['desktop new115',3,6,12],
    ['phone old110',3,11,22],['phone old115',3,10,20],['phone new115',3,9,18]]);
});

test('CPU profiles attribute recursive calls only once per sample',()=>{
  const node=(id,functionName,...children)=>({id,callFrame:{functionName},children});
  const {self,inclusive,samples}=cpuSamples({
    nodes:[node(1,'loop',2,4),node(2,'draw',3),node(3,'draw'),node(4,'step')],samples:[2,3,4]
  });
  assert.equal(samples,3);
  assert.deepEqual({...self},{draw:2,step:1});
  assert.deepEqual({...inclusive},{loop:3,draw:2,step:1});
});
