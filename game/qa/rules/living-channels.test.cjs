'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Geography=require('../../src/geography');
const original=require('../../src/world_atlas');
const Hydrology=require('../../src/hydrology');
const Channels=require('../../src/world/living_channels');
const [w,h]=Geography.size;
const index=(x,y)=>y*w+x;
const held=['06','15','25'].map(n=>'stream-'+n);

test('rounded lake keeps the surveyed shore footprint and distances to the dry banks',t=>{
  t.after(()=>Geography.selectWaters(false));
  for(const [revision,area,depth] of [[false,55801,2103860],[true,55089,2064752]]){
    Geography.selectWaters(revision);
    let cells=0,total=0;
    Geography.forEachFreshwater((x,y,profile)=>{
      if(profile.name==='Central Lake'){cells++;total+=profile.bank;}
    });
    assert.equal(cells,area);
    assert.equal(total,depth);
  }
});

test('revised network retains drainage, protected mouths, crossing footprints and the three held courses',t=>{
  t.after(()=>Geography.selectWaters(false));
  assert.equal(Geography.selectWaters(1),original);
  const legacy=Geography.freshwaterAt;
  const drainage=Geography.drainage(),bars=Geography.riverBars();
  const locked=held.map(id=>Geography.streamCourse(id));
  const points=[
    [1791,1678,'Stream'],[1499,1847,'Stream'],[1715,1086,'Kell Inflow'],
    [1386,1497,'Haverly Inflow'],[984,2021,'Four Fords Outlet'],[1244,835,'Highwatch River'],
    [948,1986,'Stream'],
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
  for(const [x,y] of [[1030,1399],[1329,1450],[1333,1526],[1004,1528]]){
    assert.equal(legacy(x,y)?.bodyId,'central-lake');
    assert.equal(Geography.inlandWater(x,y),false);
  }
  assert.equal(Geography.inlandWater(1137,1615),false);
  assert.equal(Geography.freshwaterAt(1137,1614)?.bodyId,'central-lake');
  for(let y=2008;y<=2036;y++)assert.ok(!Geography.inlandWater(1004,y),'west bank at '+y);
  const fitted=Geography.freshwaterAt;
  assert.equal(Geography.selectWaters(false),original);
  assert.deepEqual(Geography.drainage(),drainage);
  for(const [x,y,name] of points){
    assert.equal(Geography.freshwaterAt(x,y),null);
    assert.equal(fitted(x,y)?.name,name);
  }
});

test('river shoulders keep every paired crest and pool wet, dry entry ledges and room for skiff turns',t=>{
  t.after(()=>Geography.selectWaters(false));
  const atlas=Geography.selectWaters(true),bytes=()=>new Uint8Array(w*h);
  const m={w,h,t:bytes(),reg:bytes(),o:bytes(),fo:bytes(),surface:bytes(),solid:bytes(),freshwater:new Set()};
  assert.equal(atlas.channelRevision,2);
  Geography.forEachFreshwater((x,y)=>{
    m.freshwater.add(index(x,y));
    m.t[index(x,y)]=4;
  });
  const reserved=index(1218,1019);
  const tree=index(...Channels.gorges[1].upper);
  m.o[tree]=m.fo[tree]=m.solid[tree]=1;
  Channels.fitGorges(m,atlas,i=>i===reserved);
  assert.equal(m.t[reserved],0,'protected entrance survives the ridge');
  assert.equal(m.t[reserved+1],9,'the same bank needs the guard');
  assert.equal(m.solid[tree],0,'clear scattered trees at a launch');
  const stamps=Channels.gorgeStamps(m);
  assert.deepEqual(new Set(stamps.flatMap(v=>v.cells)),m.gorgeCliffs);
  for(const i of m.gorgeCliffs){
    assert.equal(m.t[i],9);
    assert.equal(m.solid[i],1);
    assert.ok(!m.freshwater.has(i));
  }
  const pairs=[
    [1307,669,1274,690],[1242,961,1218,1012],[1115,1129,1102,1175],
    [1669,1127,1717,1115],[1830,1015,1834,986],
    [1377,1512,1398,1505],[1661,1675,1668,1697],[944,1863,935,1880],
    [1343,417,1331,454],[1244,821,1285,846],[1438,493,1402,493],
    [1397,318,1376,323],[1262,1391,1286,1374],[1325,1337,1362,1331],
    [1553,1621,1587,1638],[1017,1684,984,1702],[1469,513,1453,527],
    [1688,2757,1713,2771],[1211,1269,1199,1300],[1798,959,1779,976],
    [1418,1082,1419,1099],[1668,333,1638,330],[683,601,709,587],
    [1610,1086,1619,1056],[1009,1639,994,1611],[1752,438,1785,439],
    [1128,2211,1158,2208],[1307,2594,1303,2573],[1646,704,1667,700],
    [1015,373,1000,401],[1596,1530,1578,1515],
  ];
  for(const [j,[u,v,x,y]] of pairs.entries()){
    assert.equal(m.t[index(u,v)],4,'crest '+j);
    assert.equal(m.t[index(x,y)],4,'pool '+j);
    const gorge=Channels.gorges[j];
    if(!gorge)continue;
    for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
      if(dx*dx+dy*dy>25)continue;
      const tile=m.t[index(x+dx,y+dy)];
      assert.ok(tile===4||tile===9,'no dry fishing across the restricted lane');
      if(dx*dx+dy*dy<=16)assert.equal(tile,4,'turning clearance');
    }
    for(const edge of ['upper','lower']){
      const i=index(...gorge[edge]),j=index(...gorge[edge+'Berth']);
      assert.equal(m.t[i],0);
      assert.ok([1,-1,w,-w].includes(i-j));
      assert.ok(m.freshwater.has(j));
    }
  }
  const [,,,farm]=require('../../src/world/world_route_atlas').streamCrossings.find(([id])=>id===19);
  const [x,y]=original.ruralDestinations.get('h6-1');
  assert.deepEqual(farm.trail,[[x,y+1]]);
  assert.equal(m.t[index(x,y+1)],0);
  assert.ok(farm.trail.every(([a,b])=>b>y||a<x-1||a>x+2));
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
  // Start two deliberately shallow slips, one with a protected second tile.
  m.waterBed[index(1320,656)]=17;
  m.waterBed[index(1164,1221)]=17;
  m.waterBed[index(1163,1221)]=19;
  m.roadFordCells.add(index(1163,1221));
  m.bridgeWater.set(index(1792,1680),0);
  m.roadFordCells.add(index(1794,1680));
  Channels.fitBed(m);
  assert.equal(m.waterBed[index(1320,656)]&7,4);
  assert.equal(m.waterBed[index(1164,1221)]&7,4);
  assert.equal(m.waterBed[index(1163,1221)],19);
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
  const routes=require('../../src/world/world_routes'),n=2068*w;
  const m={w,h:2068,occ:new Map()};
  for(const k of ['t','fo','solid','o','keep'])m[k]=new Uint8Array(n);
  const open=[index(1027,2040),index(1026,2034),index(1023,2043),index(1020,2063),index(1004,2036)];
  const held=[index(1026,2040),index(1025,2040),index(1024,2040),index(1022,2043)];
  for(const i of [...open,...held])m.o[i]=m.fo[i]=m.solid[i]=1;
  m.o[open[0]]=5;m.keep[held[0]]=1;m.occ.set(held[1],{});m.t[held[2]]=4;
  routes.clearWoodlandPaths(m,Channels.woodlandPaths);
  for(const i of open)assert.equal(m.o[i]|m.fo[i]|m.solid[i],0);
  for(const i of held)assert.equal(m.o[i]&m.solid[i],1);
});
