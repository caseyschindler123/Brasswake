'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {sourcePath}=require('../source.cjs');
const Landscape=require(sourcePath('landscape')),env=require(sourcePath('seasonal_environment'));

test('Chart washes cross band and region boundaries without inheriting a straight survey line',()=>{
  const biomes=require(sourcePath('northern_biomes'));
  const anchors={1:[45,95],3:[145,95],4:[500,230],6:[500,400],7:[200,450],8:[30,400]};
  const colours=Array.from({length:9},(_,id)=>[[id*25,80,40]]);
  const map=biomes.create(512,512,anchors);
  for(const y of [63,64,127,128]){
    const a=map.chart(95,y,1,colours[1][0],colours,0)[0];
    const b=map.chart(95,y,3,colours[3][0],colours,0)[0];
    assert.equal(a,b);
    assert.ok(a>25&&a<75);
    assert.ok(Math.abs(a-map.chart(95,y+1,3,colours[3][0],colours,0)[0])<5);
    for(const r of [0,2,5])assert.equal(map.chart(95,y,r,colours[r][0],colours,0),colours[r][0]);
  }
});
test('mainland joins cross both sides of the survey line consistently and leave islands alone',()=>{
  const biomes=require(sourcePath('northern_biomes'));
  const anchors={1:[45,95],3:[145,95],4:[500,230],6:[500,400],7:[200,450],8:[30,400]};
  const make=()=>biomes.create(192,192,anchors,{moisture:()=>.45,altitude:()=>.68});
  const a=make(),b=make(),mix=new Set();
  for(let y=0;y<192;y++){
    assert.equal(a.border(1,y,1),0);
    assert.equal(a.border(188,y,3),0);
    for(let x=88;x<=102;x++){
      const id=x<95?1:3,style=a.border(x,y,id);
      assert.ok(style===1||style===3);
      assert.equal(style,b.border(x,y,id));
      assert.equal(a.border(x,y,2),0);
      assert.equal(a.border(x,y,5),0);
      if(id!==style)mix.add(id);
    }
  }
  assert.equal(mix.size,2);
});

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

function mixedField(){
  const w=224,h=192,grid=value=>new Uint8Array(w*h).fill(value);
  const habitats=['meadow','marsh','desert','ridge','volcanic','forest','scrub','town','alpine','coast','river','lake'];
  const m={w,h,t:grid(0),reg:grid(4),b:grid(4),o:grid(0),keep:grid(0),solid:grid(0),
    sites:[{id:'pears',kind:'home',role:'farmer',x:35,y:7,r:4}],
    props:[{kind:'tree2',x:162,y:35,r:6,gardenBeds:[[-2,-2],[3,-2]]}],
    ecology:{at:(x,y)=>habitats[Math.floor(y/16)],moisture:(x,y)=>x/w},
    north:{at:(x,y)=>({highwatch:x/w,kell:1-x/w,evergreen:y/h})}};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    m.b[i]=x%11;m.reg[i]=1+x%8;
    if(y%4===0&&x%6===0)m.o[i]=m.solid[i]=1;
    if(x===43)m.t[i]=2;
  }
  return m;
}
function fingerprint(data){
  const {chunks,trees,trails,orchards,stats,buildingCells}=data;
  return require('node:crypto').createHash('sha256')
    .update(JSON.stringify([[...chunks],[...trees],trails,orchards,stats,[...buildingCells]])).digest('hex');
}

test('the original landscape survives a full traversal and later physical world changes',()=>{
  const m=mixedField(),data=Landscape.build(m);
  // Ordered descriptors from e0e844ab, including exact doubles and optional fields.
  const expected='3e1876e50a70a1177952862148a9376b4d6e8cf7febf6c017516f67ecd9e52e7';
  assert.equal(fingerprint(data),expected);
  assert.equal(data.orchards[0].id,'pears');
  assert.equal(data.trails.length,1);
  const plants=details(data);
  assert.ok(plants.some(o=>o.tended&&o.annual===false));
  const shifted=plants.find(o=>Math.floor(o.x/16)!==Math.floor((o.anchor%m.w)/16));
  assert.ok(shifted);
  assert.deepEqual(Landscape.visible(data,shifted.x,shifted.y,shifted.x,shifted.y),[shifted]);
  for(const a of [m.t,m.b,m.o,m.reg,m.keep,m.solid])a.fill(0);
  m.ecology.at=m.ecology.moisture=m.north.at=()=>assert.fail('consulted the live field after construction');
  assert.equal(fingerprint(data),expected);
});

test('nearby descriptors are shared, bounded and reconstructed exactly after eviction',()=>{
  const {chunks,trees}=Landscape.build(mixedField());
  for(const [map,limit]of [[chunks,64],[trees,1024]]){
    const keys=[...map.keys()],first=keys[0],initial=map.get(first);
    assert.equal(map.size,keys.length);
    assert.ok(keys.length>limit);
    assert.equal(map.has(first),true);
    assert.equal(map.has(-1),false);
    assert.equal(map.get(-1),undefined);
    assert.strictEqual(map.get(first),initial);
    for(let i=1;i<limit;i++)map.get(keys[i]);
    assert.strictEqual(map.get(first),initial);
    map.get(keys[limit]);
    const again=map.get(first);
    assert.notStrictEqual(again,initial,'distant visit retained the initial descriptor');
    assert.deepEqual(again,initial);
    const visited=[];
    map.forEach((value,key,owner)=>{
      assert.strictEqual(owner,map);
      assert.strictEqual(map.get(key),value);
      visited.push(key);
    });
    assert.deepEqual(visited,keys);
  }
});

test('a trail clears tended plants only after the chunk density limit',()=>{
  function garden(count){
    const m=fixture('meadow');
    m.keep.fill(1); // Only beds can grow.
    m.sites=[{kind:'camp',x:13,y:9,r:8}];
    m.t[10*m.w+10]=2;
    const gardenBeds=Array.from({length:count},()=>[-2,-4]);
    gardenBeds.push([-3,-2]); // The one bed off the approach.
    m.props=[{kind:'tree0',x:14,y:14,r:8,gardenBeds}];
    return Landscape.build(m);
  }
  const full=garden(Landscape.MAX_CHUNK);
  assert.deepEqual(full.chunks.get('0,0'),[]);
  assert.equal(full.stats.gardens,0);
  const spare=garden(Landscape.MAX_CHUNK-1);
  assert.equal(spare.stats.gardens,1);
  assert.deepEqual(details(spare).map(o=>[o.x,o.y]),[[11,12]]);
});
