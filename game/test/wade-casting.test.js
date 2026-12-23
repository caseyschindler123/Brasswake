const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');
const Routes=require('../src/boat_routes');

const stand={x:4,y:5,wading:true}, target={x:9,y:5};
function lake(){
  const w=16,h=12,n=w*h, t=new Uint8Array(n).fill(4);
  const m={w,h,t,b:new Uint8Array(n),o:new Uint8Array(n),pal:[{}],solid:new Uint8Array(n),
    reg:new Uint8Array(n).fill(1),boatWater:new Uint8Array(n).fill(1),
    freshwater:new Set([5*w+4]),boatObstacles:new Set(),bridgeWater:new Map(),
    hydrology:{profileAt:()=>({kind:'lake',bank:2}),lines:new Map(),mouths:new Map(),ice:new Map()}};
  return m;
}

test('only the live wading stance gains a shore cast, with the same range and lane',()=>{
  const m=lake();
  const before=Routes.waterProfile(m,9,5);
  assert.equal(Routes.fishableWater(m,{x:4,y:5},target),null);
  assert.equal(Routes.shoreCastClear(m,4,5,9,5),false);
  const water=Routes.fishableWater(m,stand,target);
  assert.equal(water?.access,'shore');
  assert.deepEqual(water.stance,[4,5]);
  assert.equal('boatId' in water,false);
  assert.deepEqual(Routes.waterProfile(m,9,5),before);
  assert.equal(Routes.fishableWater(m,stand,stand),null);
  const far={x:10,y:5};
  assert.equal(Routes.fishableWater(m,stand,far),null);
  assert.equal(Routes.inspectCastOpportunity(m,stand,far)?.outOfRange,true);
  m.o[5*m.w+6]=1;
  assert.equal(Routes.inspectCastOpportunity(m,stand,far),null);
  m.o[5*m.w+5]=m.o[6*m.w+4]=1;
  assert.equal(Routes.fishableWater(m,stand,{x:7,y:8}),null);
});

test('a stale wading flag cannot bypass origin or ice checks',()=>{
  for(const actor of [{mounted:true},{swimming:true},{boatId:1},{x:4.2},{x:-1}]){
    assert.equal(Routes.fishableWater(lake(),{...stand,...actor},target),null);
  }
  for(const change of [
    m=>m.freshwater.clear(),m=>delete m.hydrology,m=>m.hydrology.ice.set(84,'stable'),
    m=>m.hydrology.ice.set(84,'hole'),m=>m.hydrology.ice.set(89,'hole'),
    m=>m.bridgeWater.set(84,10),m=>m.boatObstacles.add(84),m=>m.o[84]=1,
    m=>m.pal[0].liquid='lava',m=>m.dungeon=true,m=>m.ship=true,m=>m.venue=true
  ]){
    const m=lake();
    change(m);
    assert.equal(Routes.fishableWater(m,stand,target),null,String(change));
  }
});

test('scene checks the current on-foot stance even when movement flags are stale',()=>{
  const world=lake(),P={x:4,y:5,fx:3.6,fy:5,wading:false};
  world.blds=[];
  let mounted=false,blocked=false;
  const source=['water_locomotion','scene_personal_boats','scene_water_locomotion']
    .map(file=>readFileSync(require.resolve('../src/'+file),'utf8')).join('\n');
  const {sceneFishableWater,wadeDepth}=runInNewContext(source+'\n({sceneFishableWater,wadeDepth})',{
    map:world,world,P,Hydrology:require('../src/hydrology'),BoatRoutes:Routes,
    host:{mounted:()=>mounted,boatWorld:()=>0},playerMovementTile:()=>blocked
  });
  assert.equal(sceneFishableWater(target)?.access,'shore');
  P.wading=true;
  assert.ok(wadeDepth()>0);
  mounted=true;
  assert.equal(sceneFishableWater(target),null);
  assert.equal(wadeDepth(),0);
  mounted=false;
  blocked=true;
  assert.equal(sceneFishableWater(target),null);
  blocked=false;
  P.swim=true;
  assert.equal(sceneFishableWater(target),null);
  P.swim=false;
  P.fx=4.51;
  assert.equal(sceneFishableWater(target),null);
  assert.equal(wadeDepth(),0);
});
