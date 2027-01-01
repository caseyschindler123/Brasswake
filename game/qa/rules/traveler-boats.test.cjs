'use strict';
const {sourcePath} = require('../source.cjs');

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Adventurers = require('../../src/adventurers');
const BoatRoutes = require('../../src/boat_routes');

test('Distant docks avoid roster and berth searches, preserving the two-tile hold reach',()=>{
  const source=readFileSync(sourcePath('scene_personal_boats'),'utf8');
  const PersonalBoats=require(sourcePath('personal_boats'));
  for(const dock of PersonalBoats.launchDocks)assert.equal(Math.abs(dock.dx)+Math.abs(dock.dy),1);
  const world={w:20,ents:[],seen:Array(400).fill(true),occ:new Map()};
  const P={x:1,y:1};
  const boat={x:10,y:10};
  let scans=0,holds=0,boards=0;
  const context={map:world,world,P,PersonalBoats:{launchDocks:[{id:'s',x:10,y:11,dx:0,dy:1,region:4}],label:()=>''},
    BoatRoutes:{dry:()=>true,berths:()=>[]},boatFleet:()=>[boat],canBoard:()=>{boards++;return false},
    boatHoldAccess:()=>{holds++;return null},boatControls:{dataset:{},replaceChildren(){}},document:{createElement:()=>({addEventListener(){}})},
    piloting:()=>false,interactionAvailable:()=>true,interactionDistance:()=>1,host:{openBoatHold(){},boatWorld:()=>1},
    AD:{chars:{extra:{}}},regionalGradeClear:()=>true,landmarkStepClear:()=>true,folkSprite:()=>0,
    addEnt(m,e){m.ents.push(e);return e}};
  runInNewContext(source.slice(source.indexOf('  function placeBoatSellers('),source.indexOf('  function tapBoatSeller('))+
    source.slice(source.indexOf('  function updateBoatControls('),source.indexOf('  function boatPaintLayer(')),context);
  context.placeBoatSellers(world);
  const seller=world.ents[0];
  assert(seller);
  world.ents.find=function(cb){scans++;return Array.prototype.find.call(this,cb)};
  context.updateBoatControls();
  assert.deepEqual([scans,boards,holds],[0,0,0]);
  P.x=8;P.y=10;context.updateBoatControls();
  assert.equal(holds,1);
  P.x=9;context.updateBoatControls();
  assert.equal(boards,1);assert.equal(holds,2);
  assert.equal(context.nearbyBoatSeller(4),seller);
  assert.equal(context.nearbyBoatSeller(5),undefined);
  world.ents=[];
  assert.equal(context.nearbyBoatSeller(),undefined);
});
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

// Queue a real surface leg whose last step leads to a private berth.
function approach({large=false,frozen=false}={}){
  const {traveler:a,view,world,link,runtime:rt,playerBoats}=fixture();
  if(large){
    world.w=320;world.h=240;
    world.boatWater=new Uint8Array(world.w*world.h).fill(1);
    world.t=new Uint8Array(world.w*world.h).fill(4);
    world.solid=new Uint8Array(world.w*world.h);
    world.b=new Uint8Array(world.w*world.h);
    link.to=[315,11];link.toWater=[314,11];
    for(const [x,y] of [link.from,link.to])world.t[y*world.w+x]=world.boatWater[y*world.w+x]=0;
  }
  world.hydrology={ice:new Map(),iceRevision:0};
  if(frozen)for(let y=0;y<world.h;y++)world.hydrology.ice.set(y*world.w+(large?240:15),'stable');
  const jobs=[],budgets=[];
  const navigation={create(...args){
    const nav=Navigation.create(...args);
    const search=(...input)=>{
      const job=nav.search(...input),advance=job.advance;
      jobs.push(job);
      job.advance=n=>{budgets.push(n??Infinity);advance(n);};
      return job;
    };
    return {search,route(...input){const job=search(...input);job.advance();return job.result;}};
  }};
  const actors=readFileSync(resolve(__dirname,'../../src/scene_adventurers.js'),'utf8');
  const scene=runInNewContext(source+'\n'+actors+
    '\n({travelerWalk,beginTravelerVoyage,step:stepTravelerSeaPlans})',{
    world,map:world,host:{adventurerRoster:()=>view.roster},boatFleet:()=>playerBoats,
    D8:()=>6,BoatRoutes,Navigation:navigation,PersonalBoats
  });
  Object.assign(view,{world,map:world,routeStats:{maxFrameWork:0},routeWork:0,routeStarts:0});
  world.cartography={ferryLinks:[],navigator:{route:start=>({path:[start,link.from],
    boarding:{route:link.id,side:'from'}})}};
  Object.assign(rt,{look:{homeSite:'blackwake'},life:a.life,trip:a.trip});
  Object.assign(a,{scene:0,at:[3,11],rb:false});
  const stop={action:'pass',at:link.to,scene:0};
  const old=JSON.stringify(a);
  scene.travelerWalk(view,a,rt,stop,null,0);
  assert.equal(JSON.stringify(a),old);
  const step=(work=0,starts=0)=>{
    const before=JSON.stringify(a);
    view.routeWork=work;view.routeStarts=starts;
    scene.step(view);
    assert.equal(JSON.stringify(a),before,'preparation cannot move travelers or create a voyage');
    assert(view.routeWork<=2048&&view.routeStarts<=2);
  };
  const board=()=>{
    a.at=link.from.slice();rt.path=null;
    return scene.beginTravelerVoyage(view,a,rt,rt.seaLink.link,'from',null);
  };
  return {a,rt,world,view,link,jobs,budgets,step,board,playerBoats};
}

test('a capped distant sea crossing shares the land budget without a second search at the wharf',()=>{
  const s=approach({large:true,frozen:true});
  s.step(2048);s.step(100,2);
  assert.equal(s.jobs.length,0);
  s.step(2040,1);
  assert.equal(s.budgets[0],8);
  for(let i=0;i<120;i++)s.step();
  assert.equal(s.jobs.length,1);
  assert.equal(s.jobs[0].reason,'cap');
  assert.equal(s.jobs[0].expanded,50000);
  assert(s.budgets.every(n=>n>0&&n<=512));
  const count=s.budgets.length;
  assert.equal(s.board(),false);
  assert.equal(s.a.voyage,undefined);
  assert.equal(s.jobs.length,1);
  assert.equal(s.budgets.length,count);
});

test('a forecast cannot authorize boarding, retain canceled work or outlive changed water',()=>{
  const warm=approach();
  warm.step();
  assert.equal(warm.jobs[0]?.reason,'found');
  assert.equal(warm.board(),true);
  const cold=fixture();
  assert(cold.scene.beginTravelerVoyage(cold.view,cold.traveler,cold.runtime,cold.link,'from',null));
  assert.deepEqual(warm.rt.seaPath,cold.runtime.seaPath);
  assert.equal(warm.jobs.length,1);
  const blocked=approach();
  blocked.step();
  blocked.playerBoats.push({id:1,hull:PersonalBoats.hull,x:24,y:11});
  assert.equal(blocked.board(),false);
  const thaw=approach({frozen:true});
  thaw.step();
  assert.equal(thaw.jobs[0]?.reason,'exhausted');
  thaw.world.hydrology.ice=new Map();
  thaw.world.hydrology.iceRevision++;
  assert.equal(thaw.board(),true);
  assert.equal(thaw.jobs.length,2);
  const moved=approach();
  moved.step();
  moved.link.toWater[1]++;
  moved.step();
  assert.equal(moved.view.seaPlans.size,0);
  const canceled=approach({large:true,frozen:true});
  canceled.step();
  canceled.a.trip++;
  canceled.step();
  assert.equal(canceled.jobs[0].reason,'cancelled');
  assert.equal(canceled.view.seaPlans.size,0);
});

test('arrival releases the search even when the fleet fills, and never skips a changed or unfinished crossing',()=>{
  const full=approach({large:true,frozen:true});
  full.step();
  for(const a of full.view.roster.people.slice(0,4)){
    a.hp=10;a.voyage={at:[10,10],to:[12,12],heading:6};
  }
  assert.equal(full.board(),false);
  assert.equal(full.jobs[0].reason,'cancelled');
  assert.equal(full.view.seaPlans.size,0);
  const early=approach();
  early.step(2046);
  assert.equal(early.jobs[0].expanded,2);
  assert.equal(early.board(),true);
  assert.equal(early.jobs[0].reason,'cancelled');
  assert.equal(early.jobs[1].reason,'found');
  const freeze=approach();
  freeze.step();
  for(let y=0;y<freeze.world.h;y++)freeze.world.hydrology.ice.set(y*freeze.world.w+15,'stable');
  freeze.world.hydrology.iceRevision++;
  assert.equal(freeze.board(),false);
  assert.equal(freeze.jobs[1].reason,'exhausted');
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
