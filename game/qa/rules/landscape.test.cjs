'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sourcePath}=require('../source.cjs');
const Landscape=require(sourcePath('landscape')),env=require(sourcePath('seasonal_environment'));

function fixture(habitat,moisture=.62){
  const w=72,h=72,grid=value=>new Uint8Array(w*h).fill(value);
  const m={w,h,t:grid(0),reg:grid(4),b:grid(4),o:grid(0),keep:grid(0),solid:grid(0),
    doorApproaches:new Set(),rockTravelLandings:new Set(),occ:new Map(),
    ecology:{at:()=>habitat,moisture:()=>moisture}};
  return m;
}
const details=data=>[...data.chunks.values()].flat();
const season=day=>env.seasons({elapsedMs:day*5400000});

test('static ground cover respects every route and never changes a physical tile',()=>{
  const m=fixture('meadow');
  const occupied=details(Landscape.build(m)).filter(o=>o.grass&&o.height>11).map(o=>o.anchor);
  assert.ok(occupied.length>100);
  const [road,door,ramp,keep,building,node,water,trunk]=occupied;
  m.t[road]=2;m.doorApproaches.add(door);m.rockTravelLandings.add(ramp);m.keep[keep]=1;
  m.blds=[{x:building%m.w,y:Math.floor(building/m.w),w:1,h:1}];
  m.occ.set(node,'gatherable');m.t[water]=4;m.o[trunk]=1;m.solid[trunk]=1;
  const before=[m.t,m.keep,m.solid,m.b,m.o].map(a=>a.slice());
  const data=Landscape.build(m),actual=details(data);
  assert.deepEqual(before,[m.t,m.keep,m.solid,m.b,m.o]);
  assert.equal(data.trees.size,1);
  assert.equal(data.trees.get(trunk).x,trunk%m.w);
  for(const i of occupied.slice(0,8))assert.ok(!actual.some(o=>o.anchor===i));
  assert.deepEqual(actual,details(Landscape.build(m)));
  assert.equal(data.stats.details,actual.length);
  for(const chunk of data.chunks.values())assert.ok(chunk.length<=Landscape.MAX_CHUNK);
});

test('wet banks have reeds, roads have short verges and arid cells leave broad gaps',()=>{
  const cover=habitat=>details(Landscape.build(fixture(habitat))).filter(o=>o.grass);
  const meadow=cover('meadow'),marsh=cover('marsh'),town=cover('town'),dry=cover('desert');
  assert.ok(marsh.some(o=>o.r===2&&o.height>25));
  assert.ok(town.length&&town.every(o=>o.height<8));
  assert.ok(dry.length<meadow.length/3&&dry.every(o=>o.r===5));
  assert.ok(meadow.some(o=>o.height>18)&&meadow.some(o=>o.height<10));
  const m=fixture('marsh');
  for(let y=0;y<m.h;y++)m.t[y*m.w+33]=2;
  const edge=details(Landscape.build(m)).filter(o=>Math.abs(o.anchor%m.w-33)===1);
  assert.ok(edge.length&&edge.every(o=>o.grass&&o.height<8));
});

test('local season and snow change height, solid bushes remain and annual blooms go dormant',()=>{
  const [grass]=details(Landscape.build(fixture('marsh'))).filter(o=>o.grass);
  const height=(day,snow)=>Landscape.growth(grass,season(day),snow);
  assert.ok(height(5)<height(15)&&height(25)>height(35)&&height(35,1)<height(35,0));
  assert.equal(height(15),1);
  for(const day of [0,10,20,30,40])assert.ok(Math.abs(height(day+.01)-height(day===0?39.99:day-.01))<.01);
  for(const habitat of ['desert','meadow','marsh','volcanic','ridge','alpine','scrub','forest','coast','town']){
    const shrub=Landscape.shrub(33,34,8,habitat);
    assert.ok(shrub.blocking&&shrub.scale>.8);
    assert.equal(Landscape.growth(shrub,season(35),1),1);
    if(habitat!=='town')assert.notEqual(shrub.r,8);
    const flower=Landscape.flower(33,34,4,habitat);
    if(flower)assert.equal(Landscape.growth(flower,season(35)),0);
  }
  assert.equal(Landscape.flower(3,4,2,'desert'),null);
  const fungus=Landscape.flower(5,6,6,'forest');
  assert.ok(Landscape.growth(fungus,season(25))>Landscape.growth(fungus,season(15)));
});

test('dune obstacles retain their surveyed footing without a stand of identical trunks',()=>{
  const m=fixture('desert');
  for(let y=12;y<42;y+=3)for(let x=12;x<42;x+=3){
    const i=y*m.w+x;
    m.o[i]=2;m.solid[i]=1;
  }
  const {trees}=Landscape.build(m);
  const cuts=new Set();
  for(const [i,t] of trees){
    assert.equal(t.y*m.w+t.x,i);
    assert.equal(m.solid[i],1);
    if(t.dryCut)cuts.add(t.dryCut);
  }
  assert.ok(cuts.size>=6);
  assert.ok([...trees.values()].filter(t=>!t.dryCut).length<15);
});

test('dry snags, wet alder and high conifers use the same rooted obstacle',()=>{
  for(const [habitat,region] of [['desert',5],['marsh',2],['ridge',7],['alpine',7],['volcanic',5]]){
    const m=fixture(habitat),i=m.w*30+31;
    m.o[i]=2;m.solid[i]=1;
    const plant=Landscape.build(m).trees.get(i);
    assert.equal(plant.r,region);
    assert.deepEqual([plant.x,plant.y],[31,30]);
    if(habitat==='desert')assert.equal(plant.snag,true);
    if(region===7)assert.equal(plant.snowless,true);
  }
});
