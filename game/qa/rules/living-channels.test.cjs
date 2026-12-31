'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Geography=require('../../src/geography');
const original=require('../../src/world_atlas');
const Hydrology=require('../../src/hydrology');
const Channels=require('../../src/world/living_channels');
const [w,h]=Geography.size;
const index=(x,y)=>y*w+x;
const held=['02','10','11','19','22','25','31'].map(n=>'stream-'+n);

test('new survey fits six bends while retaining drainage, protected mouths and crossing footprints',t=>{
  t.after(()=>Geography.selectWaters(false));
  assert.equal(Geography.selectWaters(1),original);
  const legacy=Geography.freshwaterAt;
  const drainage=Geography.drainage(),bars=Geography.riverBars();
  const locked=held.map(id=>Geography.streamCourse(id));
  const points=[
    [1791,1678,'Stream'],[1499,1847,'Stream'],[1715,1086,'Kell Inflow'],
    [1386,1497,'Haverly Inflow'],[984,2021,'Four Fords Outlet'],[1244,835,'Highwatch River'],
  ];
  for(const [x,y] of points)assert.equal(legacy(x,y),null);
  const revised=Geography.selectWaters(true);
  assert.notEqual(original,revised);
  assert.equal(Geography.selectWaters(true),revised);
  assert.deepEqual(Geography.drainage(),drainage);
  assert.deepEqual(Geography.riverBars(),bars);
  assert.deepEqual(held.map(id=>Geography.streamCourse(id)),locked);
  for(const [x,y,name] of points)assert.equal(Geography.freshwaterAt(x,y)?.name,name);
  assert.equal(Geography.streamCourse('stream-14').receiver,'central-lake');
  // Original ford cells, Haverly bridge abutments and the narrow rock spur.
  for(const [x,y] of [[977,1969],[1607,1110],[1608,1110],[1609,1110],[1621,461],
    [1621,462],[1621,463],[1421,412],[1421,413],[1421,414],[1355,1513],[1355,1522],
    [1464,1533],[1466,1543],[1801,1037],[1813,1025]]){
    assert.equal(Geography.freshwaterAt(x,y)?.bodyId,legacy(x,y)?.bodyId,x+','+y);
  }
  for(const [i,p] of original.watershed.streams.entries()){
    assert.equal(revised.streamWidths[i],p.length>15?3:1);
    const reach=Geography.streamReaches[i],course=Geography.streamCourse(reach.bodyId);
    assert.deepEqual(course.points[0],i<7?p.at(-1):p[0]);
    for(const [x,y] of course.points)assert.ok(Geography.inlandWater(Math.round(x),Math.round(y)),reach.bodyId);
  }
  const northern=original.watershed.north[0],trunk=revised.watershed.north[0];
  for(const i of [1,10,37,44,76,northern.length-1]){
    assert.equal(revised.trunkProgress(trunk.findIndex(([x,y])=>x===northern[i][0]&&y===northern[i][1]),1),
      i/(northern.length-1));
  }
  const fitted=Geography.freshwaterAt;
  assert.equal(Geography.selectWaters(false),original);
  assert.deepEqual(Geography.drainage(),drainage);
  for(const [x,y,name] of points){
    assert.equal(Geography.freshwaterAt(x,y),null);
    assert.equal(fitted(x,y)?.name,name);
  }
});

test('sheltered fishing and bed grades stay on the correct bank and never deepen running streams',t=>{
  t.after(()=>Geography.selectWaters(false));
  const bytes=()=>new Uint8Array(w*h),m={w,h,t:bytes(),b:bytes(),freshwater:new Set(),
    waterBed:bytes(),shoreField:bytes(),pal:[],bridgeWater:new Map(),roadFordCells:new Set()};
  const atlas=Geography.selectWaters(true);
  Geography.forEachFreshwater((x,y)=>{
    const i=index(x,y);
    m.freshwater.add(i);
    m.b[i]=12;
    m.t[i]=4;
  });
  Hydrology.prepare(m,atlas);
  const witnesses=[
    [1793,1680,'fish-rillglass-dace','stream-18'],[1528,1883,'fish-rootscribe','stream-26'],
    [1470,293,'fish-twin-echo-char','highwatch-east-tarn'],[940,1903,'fish-floodcall','central-lake'],
  ];
  assert.equal(Channels.profile(m,1793,1680),null);
  m.bridgeWater.set(index(1792,1680),0);
  m.roadFordCells.add(index(1794,1680));
  Channels.fitBed(m);
  const streamIds=new Set(),slopes=new Map(),running=new Map();
  for(const i of m.freshwater){
    const x=i%w,y=Math.floor(i/w),water=Geography.freshwaterAt(x,y);
    const depth=m.waterBed[i]&7;
    if(water.kind==='stream'){
      assert.ok(depth<=3);
      if(!running.has(water.bodyId))running.set(water.bodyId,new Set());
      running.get(water.bodyId).add(i);
    }
    if(!depth)continue;
    const fishing=Channels.profile(m,x,y);
    if(fishing?.kind==='stream'){
      streamIds.add(fishing.bodyId);
      assert.equal(depth,3);
      assert.equal(fishing.current,'slow');
      assert.ok([1,-1,w,-w].some(d=>m.channelRefuges.get(i+d)?.bodyId===fishing.bodyId));
    }
    if(!fishing){
      if(!slopes.has(water.name))slopes.set(water.name,new Set());
      slopes.get(water.name).add(depth);
    }
  }
  // A terminal pool can hide a detached last pixel even when there is a
  // continuous wet route. Verify the running channel itself is connected.
  for(const [id,cells] of running){
    const queue=[cells.values().next().value];
    cells.delete(queue[0]);
    for(const i of queue)for(const d of [1,-1,w,-w])if(cells.delete(i+d))queue.push(i+d);
    assert.equal(cells.size,0,id);
  }
  for(const name of ['Kell Inflow','Haverly Inflow','Four Fords Outlet','Highwatch River'])
    assert.deepEqual(slopes.get(name),new Set([2,3,4,5]),name);
  assert.deepEqual(streamIds,new Set(['01','05','18','24','26','38','39'].map(n=>'stream-'+n)));
  for(const [x,y,id,body] of witnesses){
    const p=Channels.profile(m,x,y);
    assert.equal(p.discoveryId,id);
    assert.equal(p.bodyId,body);
    assert.equal(p.depth,p.kind==='stream'?'shallow':'mid');
    assert.equal(p.salinity,'fresh');
    assert.equal(p.openWater,false);
    assert.equal(Hydrology.sample(m,x,y).hazard,null);
  }
  for(const [x,y] of [[1792,1680],[1794,1680],[1791,1678],[1314,1339],[1090,985],[-1,0]]){
    assert.equal(Channels.profile(m,x,y),null);
    assert.equal(m.waterBed[index(x,y)]||0,0);
  }
  Hydrology.applyIce(m,{frozenBodyIds:['highwatch-east-tarn']});
  assert.equal(Channels.profile(m,1470,293),null);
  Hydrology.applyIce(m,{});
  assert.equal(Channels.profile(m,1470,293).discoveryId,'fish-twin-echo-char');
});

test('the eastern Tallyport trail clears scattered rock and trees but keeps protected cells',()=>{
  const routes=require('../../src/world/world_routes'),n=2045*w;
  const m={w,h:2045,occ:new Map()};
  for(const k of ['t','fo','solid','o','keep'])m[k]=new Uint8Array(n);
  const open=[index(1027,2040),index(1026,2034),index(1023,2043)];
  const held=[index(1026,2040),index(1025,2040),index(1024,2040),index(1022,2043)];
  for(const i of [...open,...held])m.o[i]=m.fo[i]=m.solid[i]=1;
  m.o[open[0]]=5;m.keep[held[0]]=1;m.occ.set(held[1],{});m.t[held[2]]=4;
  routes.clearWoodlandPaths(m,Channels.woodlandPaths);
  for(const i of open)assert.equal(m.o[i]|m.fo[i]|m.solid[i],0);
  for(const i of held)assert.equal(m.o[i]&m.solid[i],1);
});
