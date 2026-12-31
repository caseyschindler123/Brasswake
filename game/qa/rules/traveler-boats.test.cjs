'use strict';
const {sourcePath} = require('../source.cjs');

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Adventurers = require('../../src/adventurers');
const BoatRoutes = require('../../src/boat_routes');
const Navigation = require(sourcePath('navigation'));
const PersonalBoats = require('../../src/personal_boats');

const source=readFileSync(resolve(__dirname,'../../src/scene_traveler_boats.js'),'utf8');
function fixture(){
  // A straight channel with real skiff clearance at both dry landings.
  const w=30,h=24,t=new Uint8Array(w*h),boatWater=new Uint8Array(w*h);
  for(let y=1;y<h-1;y++)for(let x=5;x<25;x++){
    t[y*w+x]=4;
    boatWater[y*w+x]=1;
  }
  const link={id:'private:blackwake:1',from:[4,11],fromWater:[5,11],
    to:[25,11],toWater:[24,11]};
  const world={w,h,t,boatWater,b:new Uint8Array(w*h),solid:new Uint8Array(w*h),
    blackwakeTraveler:{ferryLinks:[link]}};
  const roster=Adventurers.normalize(null,1);
  const traveler=roster.people[162];
  traveler.at=link.from.slice();
  traveler.wait=0;
  const runtime={}, playerBoats=[];
  const view={roster,runtime:new Map([[traveler.id,runtime]])};
  const context={world,map:world,host:{adventurerRoster:()=>view.roster},adventurerView:view,
    boatFleet:()=>playerBoats,travelerEvent:()=>{},travelerRemove:()=>{},
    chartRouteOpen:(m,x,y)=>BoatRoutes.dry(m,x,y),heroOverlaps:()=>false,
    D8:(dx,dy)=>dx>0?6:dx<0?2:dy>0?0:4,BoatRoutes,Navigation,PersonalBoats};
  const scene=runInNewContext(source+'\n({beginTravelerVoyage,advanceTravelerVoyage,travelerFleet})',context);
  return {scene,traveler,link,world,view,runtime,playerBoats};
}

test('the market bridge closes without a street scan and checks walkers on every request or passing hull',()=>{
  const MarketDrawbridge=require('../../src/world/market_drawbridge');
  const src=readFileSync(resolve(__dirname,'../../src/scene_personal_boats.js'),'utf8');
  const bridge=MarketDrawbridge.create(10,16,8,12,1),P={fx:9,fy:10};
  const walker={x:10,y:9,fx:10,fy:9};
  let hull=false,reads=0;
  const map={marketDrawbridge:bridge,get ents(){reads++;return [walker];}};
  const tick=runInNewContext(src.slice(src.indexOf('  function marketBridgeTick'),src.indexOf('  function restoreMarketBridge'))+
    '\nmarketBridgeTick',{P,map,MarketDrawbridge,Movement:{radius:.3},marketHullInSpan:()=>hull,
      npcStepClear:()=>true,faceActor:()=>{},sit:(_,e,x,y)=>Object.assign(e,{x,y})});
  MarketDrawbridge.restore(bridge,true);
  tick(.75);
  assert.equal(bridge.demand,false);
  assert.equal(bridge.linger,0);
  assert(MarketDrawbridge.open(bridge));
  tick(1.65);
  assert.equal(bridge.angle,0);
  assert.equal(reads,0);
  bridge.requested=true;
  tick(.1);
  assert.equal(bridge.requested,false);
  assert.equal(bridge.angle,0);
  assert.equal(walker.tx,9);
  walker.fx=9;walker.tx=11;
  hull=true;
  tick(.1);
  assert.equal(bridge.angle,0,'a reserved step onto the span still blocks lifting');
  walker.hidden=true;
  tick(.1);
  assert(bridge.angle>0);
  assert.equal(reads,3);
});

test('one traveler-owned hull reserves its destination and sails actual connected water before landfall',()=>{
  const {scene,traveler,link,view,runtime,playerBoats}=fixture();
  assert.equal(scene.beginTravelerVoyage(view,traveler,runtime,link,'from',null),true);
  const reserved=scene.travelerFleet(true);
  assert.equal(reserved.length,2);
  assert.equal(reserved[0].id,'traveler-vessel:162');
  assert.equal(reserved[1].x,link.toWater[0]);
  assert.equal(playerBoats.length,0);
  assert.equal(scene.beginTravelerVoyage(view,traveler,runtime,link,'from',null),false);
  scene.advanceTravelerVoyage(view,traveler,runtime,1);
  assert.ok(traveler.voyage.at[0]>link.fromWater[0]&&traveler.voyage.at[0]<link.toWater[0]);
  assert.deepEqual(traveler.at,link.from);
  const saved=Adventurers.normalize(view.roster,1).people[162];
  assert.deepEqual(saved.voyage.at,[...traveler.voyage.at]);
  view.roster.people[162]=saved;
  const restoredRuntime={};
  for(let i=0;i<24&&saved.voyage;i++)scene.advanceTravelerVoyage(view,saved,restoredRuntime,.5);
  assert.equal(saved.voyage,undefined);
  assert.deepEqual([...saved.at],link.to);
  assert.equal(scene.travelerFleet(true).length,0);
});

test('a player-owned boat prevents reserving a berth and keeps its ownership',()=>{
  const {scene,traveler,link,view,runtime,playerBoats}=fixture();
  const owner={id:3,owner:'player',hull:PersonalBoats.hull,x:link.toWater[0],y:link.toWater[1]};
  playerBoats.push(owner);
  assert.equal(scene.beginTravelerVoyage(view,traveler,runtime,link,'from',null),false);
  assert.equal(traveler.voyage,undefined);
  assert.equal(playerBoats[0],owner);
  assert.deepEqual(traveler.at,link.from);
});

test('an invalidated crossing falls back to the original shore after active time',()=>{
  const {scene,traveler,link,view,runtime,world}=fixture();
  assert.equal(scene.beginTravelerVoyage(view,traveler,runtime,link,'from',null),true);
  world.blackwakeTraveler.ferryLinks.length=0;
  scene.advanceTravelerVoyage(view,traveler,runtime,1);
  assert.equal(traveler.voyage,undefined);
  assert.equal(traveler.wait,60);
  assert.equal(traveler.rb,true);
  assert.deepEqual([...traveler.landing],link.from);
  assert.deepEqual(traveler.at,link.from);
});
