'use strict';
const {sourcePath}=require('../source.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const Depth=require(sourcePath('water_depth'));
const Hydro=require(sourcePath('hydrology'));
const Foot=require(sourcePath('water_locomotion'));

function bank({region=3,rock=false,kind='sea',surface=0}={}){
  const w=24,h=20,n=w*h;
  const m={w,h,t:new Uint8Array(n),b:new Uint8Array(n),reg:new Uint8Array(n).fill(region),
    freshwater:new Set(),pal:[],o:new Uint8Array(n),surface:new Uint8Array(n),bridgeWater:new Map(),roadFordCells:new Set(),
    hydrology:{ice:new Map(),lines:new Map(),mouths:new Map(),profileAt:x=>({kind,bank:x-7,habitat:kind==='pond'?'reed-pond':'river-run'})}};
  for(let i=0;i<n;i++){
    if(i%w<8){m.t[i]=rock?9:0;m.b[i]=region;m.surface[i]=surface;continue;}
    m.t[i]=4;
    if(kind!=='sea'){m.b[i]=12;m.freshwater.add(i);}
  }
  return m;
}
function fit(m){
  const {field}=Depth.layers(m,true,true,true);
  m.shoreField=field;
  return x=>Hydro.sample(m,x+.5,10.5);
}

test('bare sea wash and a plunge face give different footing on the same coast',()=>{
  const m=bank(),i=10*m.w+8;
  assert.equal(Hydro.sample(m,8,10).footing,'swim','legacy sea has no measured bank');
  const read=fit(m);
  assert.deepEqual([7,8,9,10,11].map(x=>read(x).footing),['dry','wade','wade','swim','swim']);
  assert(m.shoreField[i]>m.shoreField[i+1]&&m.shoreField[i+1]>100&&m.shoreField[i+2]<64);
  assert(Depth.gradeAt(m,7.5,10)<0&&Depth.gradeAt(m,7.5,10)>Depth.gradeAt(m,8,10));
  const cliff=bank({rock:true});
  assert.equal(fit(cliff)(8).footing,'swim');
  assert(cliff.shoreField[i]<64&&Depth.gradeAt(cliff,8,10)<Depth.gradeAt(m,8,10));
  const quay=bank({surface:2});
  assert.equal(fit(quay)(8).footing,'swim');
  assert.equal(quay.waterBed[i],0);
});

test('ice, dry decks, blocked lava and open stream pools override generic shore fitting',()=>{
  for(const kind of ['stream','pool']){
    const m=bank({kind}),i=10*m.w+9;
    m.bridgeWater.set(i,2);
    const read=fit(m);
    assert.equal(read(9).footing,'dry');
    assert.equal(read(16).footing,'wade');
    assert.equal(Foot.mode(read(16),true),'wade');
    m.hydrology.ice.set(i+7,'stable');
    assert.equal(Foot.mode(read(16),false),'walk');
  }
  const lava=bank({kind:'pond'});
  lava.pal[12]={liquid:'lava'};
  assert.equal(Foot.mode(fit(lava)(8),false),'blocked');
  assert.equal(lava.waterBed[248],0);
});

test('local reed pockets require wet neighbours and preserve the dry outline',()=>{
  const m=bank({kind:'pond'}),i=m.w*10+8,read=fit(m);
  const before=m.t.slice();
  assert.equal(Depth.shelter(m,7,10,'pond'),false);
  assert.equal(Depth.shelter(m,8,10,'stream'),false);
  assert.equal(Depth.shelter(m,8,10,'pond'),true);
  assert.equal(m.waterBed[i],3*8+3);
  assert.equal(read(8).footing,'wade');
  assert.equal(m.shoreField[i],147);
  assert.deepEqual(m.t,before);
});

test('paired reed cells can hold a small pond station, isolated wash cannot',()=>{
  const m=bank({kind:'pond'}),i=m.w*10+8;
  const routes=require(sourcePath('boat_routes'));
  for(let k=0;k<m.t.length;k++)if(k!==i&&k!==i+1)m.t[k]=0;
  fit(m);
  assert.equal(routes.castWater(m,8,10),false);
  assert(Depth.shelter(m,8,10,'pond'));
  assert.equal(routes.castWater(m,8,10),true);
  m.t[i+1]=0;
  assert.equal(routes.castWater(m,8,10),false);
});

test('deeper wading and shoal boundaries keep a continuous waterline',()=>{
  const heights=[0,.45,.84,1.17,1.5];
  const depth=x=>Foot.immersion(x,2,i=>heights[i],heights[Math.round(x)]);
  assert.equal(depth(1),.45);
  assert.equal(depth(2),.84);
  assert.equal(depth(3),1.17);
  assert(Math.abs(depth(1.49999)-depth(1.50001))<.001);
  assert.equal(depth(.5),0);
  assert(depth(3.49)>1.4);
});

test('a fixed river span keeps deep water on both approaches without deepening the bank, ford or stream',()=>{
  const m=bank({kind:'river'}),i=m.w*10+9;
  m.hydrology.profileAt=x=>({kind:'river',bank:x===9?3:2,habitat:'river-run',cover:'reed'});
  m.steppedBridgeWater=new Set([i-m.w,i-m.w-1]);
  for(const j of m.steppedBridgeWater){m.t[j]=6;m.bridgeWater.set(j,3);}
  const read=fit(m);
  assert.equal(read(9).footing,'swim');
  assert.equal(Hydro.sample(m,9.5,8.5).footing,'swim');
  assert.equal(read(8).footing,'wade');
  assert.equal(Hydro.sample(m,9.5,9.5).footing,'dry');
  assert.ok(m.shoreField[i]<64);
  // Older atlas rivers identify the channel by name, without an explicit kind.
  m.hydrology.profileAt=x=>({name:'Tally River',bank:x===9?3:2,habitat:'river-run',cover:'reed'});
  assert.equal(fit(m)(9).footing,'swim');
  m.roadFordCells.add(i);assert.equal(fit(m)(9).footing,'wade');
  m.roadFordCells.clear();m.hydrology.profileAt=()=>({kind:'stream',bank:3});
  assert.equal(fit(m)(9).footing,'wade');
});

test('Cut banks follow the outside of a surveyed bend and leave the stream bed intact',()=>{
  const terrain=require(sourcePath('terrain_edges'));
  const m=bank({kind:'river'});
  const curve=[[1,16],[10.5,10.5],[20,16]];
  let kind='river';
  Hydro.prepare(m,{rivers:[['Fork',curve]],tallyport:curve,estuary:curve,riverDeltas:[],riverRapids:[]},
    ()=>({name:'Fork',kind,reachId:'fork',habitat:'river-run',substrate:'gravel',bank:1}));
  fit(m);
  const before=m.waterBed.slice();
  const shore=dy=>Hydro.bankSite(m,10,10,0,dy);
  assert.equal(shore(-1).bend,'outer');
  assert.equal(shore(1).bend,'inner');
  assert.equal(terrain.inlandStyle(shore(-1),2,false,.5),'cut');
  assert.equal(terrain.inlandStyle(shore(1),2,false,.5),'gravel');
  kind='stream';
  assert.equal(terrain.inlandStyle(shore(-1),2,true,.5),'roots','larger wooded bend');
  m.t[13*m.w+10]=0;
  assert.equal(shore(-1).narrow,true);
  assert.equal(terrain.inlandStyle(shore(-1),2,true,.5),'gravel');
  assert.deepEqual(m.waterBed,before);
});

test('Lake, tarn, pond and marsh edges are low even when the underlying shelf is steep',()=>{
  const {inlandStyle}=require(sourcePath('terrain_edges'));
  const beach={kind:'lake',substrate:'rock'};
  assert.equal(inlandStyle(beach,2,false,.91),'sand');
  assert.equal(inlandStyle(beach,2,false,.2),'rock');
  assert.equal(inlandStyle({...beach,cover:'reed'},3,true,.3),'mud');
  assert.equal(inlandStyle({...beach,habitat:'north-lake'},4,true,.99),'gravel');
  for(const kind of ['pond','pool','stream','lake']){
    const edges=Array.from({length:101},(_,i)=>inlandStyle({kind,narrow:true},5,false,i/100));
    assert.equal(edges.includes('cut'),false);
  }
});
