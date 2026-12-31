'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Adventurers = require('../../src/adventurers');
const CriminalLaw = require('../../src/criminal_law');

const source = ['scene_adventurers','scene_traveler_encounters','scene_traveler_hunts','scene_traveler_combat']
  .map(name=>readFileSync(resolve(__dirname,'../../src/'+name+'.js'),'utf8')).join('\n');
function visits(){
  const {context,roster,world}=fixture();
  const clerk={x:15,y:20},armorer={x:24,y:22};
  const town={square:[29,24],bench:{x:20,y:10,measuredBox:[20,10,2,1]},
    inn:{e:clerk,at:[16,20]},armor:{e:armorer,at:[24,23]},stall:{e:clerk,at:[16,20]}};
  Object.assign(world,{adventurerRegions:[null,town],townPublic:new Uint8Array(3600).fill(1),
    venueRoofs:new Map(),doorApproaches:new Set(),stairApproaches:new Set()});
  const view={roster,actors:new Map(),runtime:new Map()};
  const a=roster.people[0],e={adventurer:a,x:16,y:20,fx:16,fy:20};
  Object.assign(a,{trip:0,wait:0,at:[16,20],leg:0});
  const rt={look:Adventurers.describe(a),route:[{scene:0,action:'sell',service:clerk,at:[16,20]},
    {scene:0,action:'bank',service:clerk,at:[16,20]},{scene:0,action:'rest',at:[30,25]}]};
  view.actors.set(0,e);view.runtime.set(0,rt);
  Object.assign(context,{floats:[],Geography:{inTown:()=>1},chartRouteOpen:()=>true,npcWanderDestination:()=>true,
    clearSight:()=>true,faceActor:(actor,x,y)=>{actor.look=[x,y]}});
  const api=runInNewContext('({travelerArrival,planTownVisit,beginTownVisit,endTownVisit,stepTraveler,visitDuration,travelerWalk})',context);
  return {api,view,a,rt,e,world,town,context};
}
test('An adventurer sells and banks once, even when reloaded during the stop',()=>{
  const {api,view,a,rt,e}=visits();
  a.bag=[{key:'hide',n:2}];a.purse=8;
  api.travelerArrival(view,a,rt,rt.route[0],e);
  assert.equal(a.purse,14);assert.equal(a.leg,1);assert.ok(a.wait>=20&&a.wait<=40);
  assert.deepEqual(e.look,[-1,0]);
  const saved=Adventurers.normalize(JSON.parse(JSON.stringify(view.roster)),1).people[0];
  assert.equal(saved.leg,1);assert.equal(saved.purse,14);assert.equal(saved.wait,a.wait);
  api.travelerArrival(view,saved,rt,rt.route[saved.leg],null);
  assert.equal(saved.bank,6);assert.equal(saved.purse,8);assert.equal(saved.leg,2);
  assert.ok(saved.wait>=8&&saved.wait<=18);
});
test('Staggered visits use open visitor positions, preserve itinerary indices and fall back on a blocked route',()=>{
  const {api,view,a,rt,e,world,town}=visits();
  const stop=rt.route[2];a.trip=1;a.leg=2;a.returning=true;
  const {x,y}=town.armor.e;
  world.doorApproaches.add(y*60+x+2);
  world.stairApproaches.add(y*60+x-2);
  world.occ.set((y-2)*60+x,{});
  const other=view.roster.people[1];other.at=[x,y+2];
  api.planTownVisit(view,a,rt,stop);
  assert.equal(stop.visit,'equip');assert.equal(stop.host,town.armor.e);
  assert.equal(rt.route.length,3);assert.equal(a.leg,2);
  const [u,v]=stop.at;
  assert.ok(Math.abs(u-x)+Math.abs(v-y)<=3);
  assert.ok(!world.doorApproaches.has(v*60+u)&&!world.stairApproaches.has(v*60+u)&&!world.occ.has(v*60+u));
  assert.notDeepEqual([u,v],other.at);
  world.cartography={ferryLinks:[],navigator:{route:()=>null}};
  api.travelerWalk(view,a,rt,stop,null,.1);
  assert.deepEqual(stop.at,[30,25]);assert.equal(stop.visit,undefined);assert.equal(a.leg,2);
  for(const [kind,min,max] of [['equip',30,90],['tavern',120,300],['shop',30,60],['social',30,90],['bench',60,180]]){
    const times=view.roster.people.slice(0,16).map(p=>api.visitDuration(p,kind));
    assert.ok(times.every(t=>min<=t&&t<=max));assert.ok(new Set(times).size>10);
  }
  assert.equal(e.venueSeated,undefined);
  const home={scene:0,action:'rest',at:[30,25]};
  a.hp=1;
  api.planTownVisit(view,a,rt,home);assert.equal(home.visit,undefined);
});
test('A seated visitor leaves the seat for pursuit and social stops face only an idle neighbour',()=>{
  const {api,view,a,rt,e,world,context}=visits();
  const stop=rt.route[2];a.trip=3;
  world.doorApproaches.add(11*60+20);
  api.planTownVisit(view,a,rt,stop);assert.deepEqual([...stop.at],[21,11]);
  a.at=[21,11];Object.assign(e,{x:21,y:11,fx:21,fy:11});
  api.travelerArrival(view,a,rt,stop,e);
  assert.equal(e.venueSeated,true);assert.ok(e.ay<0);assert.equal(a.leg,0);
  rt.trip=a.trip;rt.life=a.life;
  a.pursuit={until:100,uid:'elsewhere'};view.roster.clock=0;
  context.host.adventurerTarget=()=>null;
  rt.perceptionAt=40;
  api.stepTraveler(view,a,.1,e);
  assert.equal(e.venueSeated,undefined);assert.equal(e.ay,undefined);
  const other={adventurer:{wait:12},x:20,y:11,fx:20,fy:11,busy:true};
  view.actors.set(1,other);delete a.pursuit;
  api.beginTownVisit(view,e,{visit:'social'});assert.equal(other.look,undefined);
  other.busy=false;api.beginTownVisit(view,e,{visit:'social'});
  assert.deepEqual(other.look,[1,0]);assert.deepEqual(e.look,[-1,0]);
});
function returningVisitor(id){
  const f=visits(),{view,e,rt,context}=f;
  const a=view.roster.people[id];
  Object.assign(a,{at:[16,20],leg:2,returning:true,wait:0,trip:0,bank:60});
  Object.assign(rt,{look:Adventurers.describe(a),life:a.life,trip:0});
  view.actors.clear();view.runtime.clear();
  view.actors.set(id,e);view.runtime.set(id,rt);
  e.adventurer=a;e.mounted=true;
  context.walkDistance=([x,y],[u,v])=>Math.abs(x-u)+Math.abs(y-v);
  return {...f,a,stop:rt.route[2]};
}
test('dock and wild plant visits protect the player stance, resources and saved trip',()=>{
  for(const [id,activity] of [[3,'fish'],[6,'forage']]){
    const {world,context,a,e,api,view,rt,stop}=returningVisitor(id);
    const fish={kind:'fish',fid:'f1-pier',x:20,y:16,r:1,castAt:[20,18],stock:5};
    const herb={kind:'farmplant',r:1,x:25,y:25,crop:'plant-sorrel',life:1};
    world.ents.push(fish,herb);
    const before=JSON.stringify(world.ents);
    world.t=new Uint8Array(3600);
    world.t[18*60+20]=world.t[18*60+21]=world.t[18*60+19]=6;
    world.townWatch=new Map([['post',{r:1,x:19,y:18}]]);
    context.BoatRoutes={castWater:()=>true,shoreCastClear:()=>true};
    api.planTownVisit(view,a,rt,stop);
    assert.equal(stop.visit,activity);
    if(id===3)assert.deepEqual([...stop.at],[21,18]);
    else assert.equal(context.walkDistance(stop.at,[25,25]),1);
    const [x,y]=a.at=stop.at.slice();
    Object.assign(e,{x,y,fx:x,fy:y});
    api.travelerArrival(view,a,rt,stop,e);
    assert.equal(e.mounted,false);
    assert.equal(e.travelerFocus,id===3?fish:herb);
    assert.deepEqual(e.look,[stop.host.x-x,stop.host.y-y]);
    assert.ok(a.wait>0);
    assert.deepEqual([a.trip,a.leg,a.bank,a.bag.length],[1,0,60,0]);
    api.endTownVisit(e);assert.equal(e.travelerFocus,undefined);
    assert.equal(JSON.stringify(world.ents),before);
  }
});
test('only a funded returner can take a poker seat and the seat expires with the same rest',()=>{
  for(const solvent of [false,true]){
    const {world,context,a,e,api,view,rt,stop}=returningVisitor(10);
    world.pokerChairs=[{x:22,y:22,r:1,pokerTable:0}];
    context.PokerRoom=require('../../src/poker_room');
    let arrived=0,left=0;
    context.beginPokerVisit=p=>{assert.equal(p,a);assert.ok(p.wait>0);arrived++;return true};
    context.endPokerVisit=p=>{assert.equal(p,a);left++};
    if(!solvent)a.bank=0;
    api.planTownVisit(view,a,rt,stop);
    assert.equal(stop.visit==='poker',solvent);
    if(!solvent)continue;
    a.at=stop.at.slice();
    api.travelerArrival(view,a,rt,stop,e);
    assert.equal(arrived,1);assert.equal(view.actors.has(a.id),false);
    assert.ok(a.wait>=150&&a.wait<=300);
    rt.trip=a.trip;
    api.stepTraveler(view,a,a.wait+.1,null);
    assert.equal(left,1);assert.equal(a.wait,0);assert.equal(a.bank,60);
  }
});
function fixture(sceneMethods) {
  const roster=Adventurers.normalize(null,1);
  const world={w:60,h:60,ents:[],occ:new Map(),solid:[]};
  const P={x:10,y:10,fx:10,fy:10};
  const host={adventurerRoster:()=>roster,combatEnabled:()=>true,combatRunning:()=>true,
    wildSettled:()=>{},...sceneMethods};
  const context={world,map:world,P,host,locked:false,Adventurers,CriminalLaw,walkDistance:()=>0,
    showMurdererTaunt:()=>false,
    corpse(entity,loot){entity.kind='corpse';entity.dead=true;entity.loot=loot;},
    addEnt(scene,entity){scene.ents.push(entity);return entity;},
    performance:{now:()=>0}};
  const scene=runInNewContext(source+'\n({stepAdventurers,travelerDeath,rememberTravelerSighting,travelerSight,travelerPerception,travelerFight,current:()=>adventurerView})',context);
  return {scene,roster,world,P,host,context};
}

function distantWalks(){
  const {scene,world,roster,P}=fixture();
  const {people}=roster;
  people.length=16;
  const searches=[],closed=new Set();
  const nav=require('../../src/world/navigation').create(120,20,(x,y)=>!closed.has(y*120+x));
  world.cartography={ferryLinks:[],navigator:{route(from,to,links,...rest){
    searches.push([from[1],links.length]);
    return nav.route(from,to,links,...rest);
  }}};
  scene.stepAdventurers(0);
  const view=scene.current();
  for(const a of people){
    Object.assign(a,{at:[60,a.id],scene:0,wait:a.id<8?0:5,leg:0});
    view.last[a.id]=roster.clock-1;
    view.runtime.set(a.id,{life:a.life,trip:a.trip,look:{},route:[{action:'pass',scene:0,at:[110,a.id]}]});
  }
  return {step:scene.stepAdventurers,world,people,view,searches,closed,P};
}

test('remote long searches spread across frames in roster order and earn the original movement credit',()=>{
  const {step,people,view,searches}=distantWalks();
  step(.08);
  assert.deepEqual(searches,[[0,0],[1,0]]);
  for(let i=0;i<3;i++)step(.016);
  assert.deepEqual(searches,people.slice(0,8).map(a=>[a.id,0]));
  for(const a of people.slice(0,8)){
    assert.deepEqual(a.at,[63,a.id]);
    assert.ok(Math.abs(view.runtime.get(a.id).credit-.51)<1e-9);
  }
  step(.08);
  assert.equal(searches.length,8);
  assert.ok(people[8].wait<4);
});

test('the approach margin counts travel credit once and flushes before an actor can reappear',()=>{
  const {step,people,view,searches,P}=distantWalks();
  P.x=21; // The final walker is 42 tiles away with only 3.51 tiles to spend.
  step(.08);
  assert.deepEqual(searches,[[0,0],[1,0]]);
  assert.equal(view.pendingWalks.length,6);
  P.x=30;
  step(.016);
  assert.equal(view.pendingWalks.length,0);
  assert.deepEqual(searches,people.slice(0,8).map(a=>[a.id,0]));
  const fast=distantWalks();
  fast.P.x=21;
  fast.view.runtime.get(7).credit=12; // This move could enter the 28-tile retention band.
  fast.step(.08);
  assert.ok(fast.searches.some(([id])=>id===7));
  assert.equal(fast.view.pendingWalks.some(w=>w.a.id===7),false);
});

test('a separate venue floor keeps street travelers distant until the observer returns',()=>{
  const {step,people,view,searches,P}=distantWalks();
  P.x=30;
  P.venueFloor={};
  step(.08);
  assert.deepEqual(searches,[[0,0],[1,0]]);
  assert.equal(view.pendingWalks.length,6);
  step(.016);
  assert.equal(searches.length,4);
  delete P.venueFloor;
  step(.016);
  assert.equal(view.pendingWalks.length,0,'same-scene approaches must still finish the queue');
  assert.deepEqual(searches,people.slice(0,8).map(a=>[a.id,0]));
  for(const a of people.slice(0,8))assert.deepEqual(a.at,[63,a.id]);
});

test('boarding, nearby visits and retries stay immediate and approaching a queue finishes it',()=>{
  const {step,world,people,view,searches,P}=distantWalks();
  world.cartography.ferryLinks.push({id:'cross',from:[60,3],to:[109,3]});
  people[4].at=[35,4];
  view.runtime.get(5).failures=1;
  step(.08);
  assert.deepEqual(searches,[[0,1],[1,1],[3,1],[4,1],[5,1]]);
  assert.equal(people[3].rb,true);
  assert.deepEqual(people[3].landing,[109,3]);
  P.x=30;
  people[4].lodged=true;
  step(.01);
  assert.deepEqual(searches.slice(5),[[2,1],[6,1],[7,1]]);
});

test('remote walks read current terrain and ferry links, discard stale trips and finish before a slow batch',()=>{
  const {step,world,people,searches,closed}=distantWalks();
  step(.08);
  closed.add(120*2+61);
  world.cartography.ferryLinks.push({id:'new',from:[61,3],to:[109,3]});
  people[4].trip++;
  people[5].lodged=true;
  step(.08);
  assert.deepEqual(searches,[[0,0],[1,0],[2,1],[3,1],[6,1],[7,1]]);
  assert.notDeepEqual(people[2].at,[63,2]);
  assert.deepEqual(people[3].at,[61,3]);
  assert.deepEqual(people[4].at,[60,4]);
  assert.deepEqual(people[5].at,[60,5]);
});

function bankWalk(){
  const {scene,world,roster,context,P}=fixture();
  Object.assign(world,{w:360,h:240,solid:new Uint8Array(360*240)});
  const wall=160;
  for(let y=0;y<world.h;y++)world.solid[y*world.w+wall]=1;
  const nav=require('../../src/world/navigation').create(world.w,world.h,(x,y)=>!world.solid[y*world.w+x]);
  world.cartography={navigator:nav,ferryLinks:[]};
  const step=scene.stepAdventurers;
  step(0);
  const view=scene.current(),a=roster.people[0];
  const stop={scene:0,action:'bank',at:[265,120],planned:true};
  for(const person of roster.people){
    Object.assign(person,{at:[60,120],scene:0,wait:600,leg:0});
    view.runtime.set(person.id,{life:person.life,trip:person.trip,look:{},route:[stop]});
  }
  Object.assign(a,{wait:0,purse:100,returning:true});
  view.last[a.id]=roster.clock-1;
  function until(done){
    for(let i=0;i<850&&!done();i++)step(.016);
    assert.ok(done(),'the next active travel tick must finish');
  }
  return {step,scene,view,stats:view.routeStats,a,rt:view.runtime.get(a.id),stop,world,P,context,until,
    open:()=>{world.solid[120*world.w+wall]=0;}};
}

test('a capped remote bank leg keeps three attempts, original waits and no deposit, with one checked retry',()=>{
  const {step,view,stats,a,rt,until}=bankWalk();
  step(.08);
  assert.equal(view.pendingWalks.length,1);
  assert.ok(stats.expansions>0&&stats.expansions<25000);
  assert.equal(rt.failures,undefined,'a yield cannot spend a retry');
  assert.equal(a.wait,0);
  assert.doesNotMatch(JSON.stringify(a),/pendingWalks|routeTrace|routeStats/);
  until(()=>rt.failures===1);
  assert.equal(a.wait,2);
  assert.equal(stats.cap,1);
  until(()=>rt.failures===2);
  assert.equal(stats.reusedFailures,1);
  assert.equal(stats.checked,25000);
  assert.equal(a.wait,2);
  until(()=>a.leg===1);
  assert.equal(stats.expansions,50000);
  assert.equal(stats.forced,0);
  assert.equal(a.purse,100);
  assert.equal(a.wait,2);
  assert.deepEqual(a.at,[60,120]);
});

test('a route opened between bank retries can succeed and spends only the successful movement tick',()=>{
  const {stats,a,rt,until,open}=bankWalk();
  until(()=>rt.failures===1);
  open();
  until(()=>stats.completed===1);
  assert.ok(stats.checked>0&&stats.checked<25000);
  assert.equal(stats.reusedFailures,0);
  assert.equal(rt.failures,0);
  assert.deepEqual(a.at,[67,120]);
  assert.ok(Math.abs(rt.credit-.02)<1e-8);
  assert.equal(a.purse,100);
});

test('reloading during a search or retry restarts at the saved foot and transacts only after walking there',()=>{
  for(const action of ['sell','bank'])for(const retry of [false,true]){
    const {a,scene,step,view,context,stop,stats,until,open,world}=bankWalk();
    const selling=action==='sell';
    stop.action=action;
    a.bag=[{key:selling?'hide':'tonics',n:2}];
    step(.08);
    if(retry)until(()=>stats.checked>0);
    const previous=view.pendingWalks[0].job;
    assert.equal(previous.reason,'');
    const save=JSON.stringify(view.roster);
    assert.doesNotMatch(save,/pendingWalks|routeTrace|routeHistory|routeStats/);
    const restored=Adventurers.normalize(JSON.parse(save),1),actor=restored.people[0];
    context.host.adventurerRoster=()=>restored;
    step(0);
    assert.equal(previous.reason,'cancelled');
    const current=scene.current();
    assert.equal(current.pendingWalks.length,0);
    assert.equal(current.routeHistory.length,0);
    // Reconstruct the same synthetic itinerary after restoring the actual roster.
    for(const person of restored.people)current.runtime.set(person.id,{
      life:person.life,trip:person.trip,look:{},route:[{scene:0,action,at:stop.at.slice(),planned:true}]});
    assert.deepEqual(actor.at,[60,120]);
    assert.equal(actor.leg,0);
    open();
    world.solid[120*world.w+61]=1;
    const started=restored.clock;
    for(let i=0;i<1000&&!actor.leg;i++){
      assert.equal(actor.purse,100);assert.equal(actor.bank,0);
      assert.deepEqual(actor.bag,a.bag);assert.deepEqual(actor.stored,{});
      assert.notDeepEqual(actor.at,[61,120]);
      step(.08);
      assert.ok(actor.at[0]-60<=(restored.clock-started)*3.25+1e-6);
    }
    assert.equal(current.routeStats.searches,1);assert.equal(current.routeStats.checked,0);
    assert.equal(actor.leg,1);assert.deepEqual(Array.from(actor.at),stop.at);
    assert.equal(actor.purse,selling?106:8);assert.equal(actor.bank,selling?0:92);
    assert.deepEqual(actor.bag,[]);assert.deepEqual(actor.stored,selling?{}:{tonics:2});
    assert.equal(actor.event.kind,selling?'sold':'banked');
    assert.equal(a.leg,0);assert.equal(a.purse,100);
  }
});

test('a slow background group shares one search and finishes each original movement tick once',()=>{
  const {step,view,stats,world,open}=bankWalk();
  open();
  const order=[],nav=world.cartography.navigator,search=nav.search;
  nav.search=(start,...args)=>{order.push(start[1]);return search(start,...args);};
  const people=view.roster.people.slice(0,8);
  for(const a of people){
    a.at=[60,100+a.id];a.wait=0;a.returning=false;
    view.last[a.id]=view.roster.clock-1;
    view.runtime.get(a.id).route=[{scene:0,action:'pass',at:[150,100+a.id]}];
  }
  for(let tick=0;tick<4;tick++){
    step(tick===0 ? .08 : .016);
    assert.equal(order.length,2*(tick+1));
  }
  assert.deepEqual(order,[100,101,102,103,104,105,106,107]);
  assert.equal(stats.forced,0);
  for(const a of people){
    assert.deepEqual(a.at,[63,100+a.id]);
    assert.ok(Math.abs(view.runtime.get(a.id).credit-.51)<1e-9);
  }
  const slow=bankWalk();
  slow.step(.1);
  slow.context.locked=true;
  const before=slow.stats.expansions,clock=slow.view.roster.clock;
  slow.step(3);
  assert.equal(slow.stats.expansions,before);assert.equal(slow.view.roster.clock,clock);
  slow.context.locked=false;
  for(let i=0;i<27;i++)slow.step(.1);
  assert.equal(slow.rt.failures,1);
  assert.equal(slow.view.pendingWalks.length,0);
  assert.equal(slow.stats.searches,1);
  assert.equal(slow.stats.cap,1);
});

test('an outstanding surface turn completes before another map takes over the same roster',()=>{
  const {view,context,step,stats,a,rt}=bankWalk();
  step(.08);
  const waiting=view.pendingWalks[0];
  context.map={w:10,h:10,dungeon:true,ents:[],occ:new Map()};
  step(.016);
  assert.equal(waiting.job.reason,'cap');
  assert.equal(stats.forced,1);
  assert.equal(rt.failures,1);
  assert.equal(a.wait,2);
  assert.equal(view.pendingWalks.length,0);
});

test('three simultaneous long retries share work from arrival through the next turn at 20, 30 and 60 Hz',()=>{
  for(const fps of [20,30,60]){
    const {view,stats,step}=bankWalk();
    const people=view.roster.people.slice(0,3);
    for(const a of people){
      a.wait=0;a.returning=true;a.purse=100;
      view.runtime.get(a.id).failures=1;
    }
    let first=0;
    for(let n=0;n<3*fps&&stats.cap<3;n++){
      const before=stats.expansions;
      step(1/fps);
      if(!first)first=stats.expansions;
      assert.ok(stats.expansions-before<=2048,'the entire ordinary frame fits the shared bound');
    }
    assert.ok(first>512,'start spreading a known backlog on its first frame');
    assert.equal(stats.peakQueue,3);
    assert.equal(stats.forced,0);
    assert.equal(stats.expansions,75000);
    for(const a of people){
      assert.equal(a.wait,2);
      assert.equal(a.purse,100);
      assert.equal(view.runtime.get(a.id).failures,2);
    }
  }
});

test('an interrupted search notices a changed crossing, cancellation and a player approaching before the next turn',()=>{
  const {step,stats,world,a,rt,view,until}=bankWalk();
  step(.08);
  const work=view.pendingWalks[0].job;
  world.cartography.ferryLinks.push({id:'new',from:[61,120],to:[264,120],duration:7});
  step(.016);
  assert.equal(work.reason,'cancelled');
  assert.equal(stats.stale,1);
  assert.deepEqual(a.at,[61,120]);assert.deepEqual(rt.landing,[264,120]);
  assert.equal(rt.sailingTime,7);
  // Access may disappear in the interval between walking to the dock
  // and boarding. The old ticket must never carry its owner across.
  world.cartography.ferryLinks.length=0;
  until(()=>stats.cap===1);
  assert.equal(a.landing,undefined);
  assert.ok(!a.rb);
  assert.deepEqual(a.at,[61,120]);
  const stale=bankWalk();
  stale.step(.08);stale.a.trip++;stale.step(.016);
  assert.equal(stale.view.pendingWalks.length,0);assert.equal(stale.stats.stale,1);
  assert.equal(stale.a.wait,0);assert.equal(stale.rt.failures,undefined);
  const near=bankWalk();
  near.step(.08);
  Object.assign(near.P,{x:25,y:120});
  near.step(.016);
  assert.equal(near.stats.forced,1);assert.equal(near.stats.cap,1);
  assert.equal(near.a.wait,2);
});

test('a suspended walk resumes only at the same foot and cannot cross a newly occupied step',()=>{
  const {context,world,a,rt,stop,view,stats,open}=bankWalk();
  const {travelerWalk,pauseTravelerRoute}=runInNewContext('({travelerWalk,pauseTravelerRoute})',context);
  open();
  const walk=()=>travelerWalk(view,a,rt,stop,null,.32);
  walk();assert.deepEqual(a.at,[61,120]);
  pauseTravelerRoute(rt);
  walk();assert.deepEqual(a.at,[62,120]);
  assert.equal(stats.resumedPaths,1);assert.equal(stats.searches,1);
  const [x,y]=rt.path[0];
  world.solid[y*world.w+x]=1;
  pauseTravelerRoute(rt);walk();
  assert.ok(a.at[0]!==x||a.at[1]!==y);assert.equal(stats.searches,2);
  pauseTravelerRoute(rt);
  a.at=[65,120];walk();
  assert.equal(stats.searches,3);assert.deepEqual(a.at,[66,120]);
  pauseTravelerRoute(rt);
  world.hydrology={iceRevision:1};walk();
  assert.equal(stats.searches,4);assert.equal(stats.resumedPaths,1);
});

test('leaving the camera before the foot lands puts the reserved step back exactly once',()=>{
  const {context,world,a,rt,stop,view,stats,open}=bankWalk();
  const {travelerWalk,travelerRemove}=runInNewContext('({travelerWalk,travelerRemove})',context);
  open();
  context.Geography={inTown:()=>false};
  context.npcStepClear=()=>true;
  context.ActorRig=require('../../src/actor_rig');
  context.combatMove=(e,[x,y])=>{e.x=e.tx=x;e.y=e.ty=y;};
  const e={x:60,y:120,adventurer:a};
  view.actors.set(a.id,e);
  world.ents.push(e);
  travelerWalk(view,a,rt,stop,e,.01);
  assert.deepEqual(a.at,[60,120]);
  assert.deepEqual(rt.path[0],[62,120]);
  travelerRemove(view,world,a,e);
  travelerWalk(view,a,rt,stop,null,.31);
  assert.deepEqual(Array.from(a.at),[61,120]);
  assert.equal(stats.resumedPaths,1);
  assert.equal(stats.searches,1);
});

test('an already settled death becomes one body and can never mint a second purse', () => {
  const {scene,roster,world}=fixture();
  const actor=roster.people[0];
  roster.people=[actor];
  actor.at=[10,11];
  const entity={kind:'adventurer',name:'Nell Reed',x:10,y:11,adventurer:actor};
  world.ents.push(entity);
  const view={map:world,roster,scene:0,actors:new Map([[actor.id,entity]]),bodies:new Map(),runtime:new Map()};
  assert.ok(Adventurers.die(actor,true));
  scene.travelerDeath(view,actor,entity);
  assert.equal(entity.kind,'corpse');
  assert.equal(view.actors.size,0);
  assert.equal(view.bodies.size,1);
  assert.ok(entity.loot.gold>0);
  Adventurers.updateRemains(actor,{});
  scene.travelerDeath(view,actor,entity);
  assert.equal(view.bodies.size,1);
  assert.equal(Adventurers.remains(actor).gold,0);
});

test('simulated murderers and bandits skip nearby protected targets and drop stale pursuit', () => {
  for (const role of ['murderer','bandit']) {
    const law=CriminalLaw.fresh(), facts={scene:'surface'};
    const attacker={id:'n:145',life:0,role,level:15};
    const player={id:'p:player',life:0,role:'player',level:9};
    const young={id:'n:0',life:0,role:'adventurer',level:9};
    const eligible={id:'n:64',life:0,role:'adventurer',level:10};
    let strikes=0;
    const {scene,roster,context}=fixture({
      humanLaw:()=>law,humanRef:e=>e?e.ref:player,humanFacts:()=>facts,
      humanIntent:()=>{strikes++;return {ok:true};}
    });
    context.Geography={inTown:()=>false};
    context.clearSight=()=>true;
    context.Math=Object.create(Math);
    context.Math.random=()=>0;
    const actor=roster.people[145];
    const e={x:9,y:10,fx:9,fy:10,ref:attacker};
    const juvenile={x:9,y:11,fx:9,fy:11,ref:young};
    const adult={x:12,y:10,fx:12,fy:10,ref:eligible};
    const view={roster,actors:new Map([[145,e],[0,juvenile],[64,adult]])};
    const rt={look:{role,level:15,archetype:'bully',skill:25},route:[{intent:'huntPeople'}]};
    if (role==='bandit') {
      const oldTarget={...young,level:10};
      const oldDemand=CriminalLaw.shakedown(law,attacker,oldTarget,facts,0,.9);
      CriminalLaw.answer(law,attacker,oldTarget,oldDemand.id,'refuse',0,facts);
    }
    actor.leg=0;
    scene.travelerPerception(view,actor,rt,e);
    assert.equal(rt.engagement?.id,eligible.id,'The closer protected NPC and player must not hide the eligible target.');
    assert.equal(rt.engagement?.action,role==='bandit'?'shakedown':'attack');
    rt.engagement={...rt.engagement,id:young.id,life:young.life,target:juvenile,strikeAt:0};
    assert.equal(scene.travelerFight(view,actor,rt,e,juvenile,1),false);
    assert.equal(strikes,0);
  }
});

test('a witness refreshes a matching observation and limits distinct reports', () => {
  let id=0;
  const {scene,roster,host}=fixture({humanIntent:()=>({id:++id})});
  const witness=roster.people[0];
  const entity={kind:'adventurer'};
  const seen={id:'n:160',life:1};
  const place={region:1,place:'Bilge Vaults, Floor 2'};
  scene.rememberTravelerSighting(witness,entity,{},seen,place,3);
  scene.rememberTravelerSighting(witness,entity,{},seen,place,6);
  assert.equal(id,1);
  assert.equal(witness.witnessMemory[0].at,6);
  for(let generation=2;generation<=4;generation++)
    scene.rememberTravelerSighting(witness,entity,{},{id:seen.id,life:generation},place,7+generation);
  assert.equal(id,4);
  assert.equal(witness.witnessMemory.length,3);
  assert.equal(witness.witnessMemory[0].target.life,2);
  host.humanIntent=()=>false;
  scene.rememberTravelerSighting(witness,entity,{},{id:seen.id,life:5},place,40);
  assert.equal(witness.witnessMemory.at(-1).target.life,4);
});

test('murderer taunts follow their personality, proximity, protection and encounter boundaries', () => {
  const lines=[], law=CriminalLaw.fresh(), facts={scene:'surface'};
  const murderer={id:'n:165',life:0,role:'murderer',level:36};
  const player={id:'p:player',life:0,role:'player',level:9};
  const {scene,roster,P,context}=fixture({
    humanLaw:()=>law,humanRef:e=>e?murderer:player,humanFacts:()=>facts,
    humanIntent:()=>assert.fail('A taunt cannot start combat or write a law record.')
  });
  context.clearSight=()=>true;
  context.showMurdererTaunt=(e,line)=>{lines.push(line);return true;};
  const actor=roster.people[165], e={x:9,y:10,fx:9,fy:10}, view={roster,actors:new Map([[165,e]])};
  const rt={look:{role:'murderer',archetype:'bloodthirsty'},route:[{intent:'rest'}]};
  const notice=()=>scene.travelerPerception(view,actor,rt,e);
  facts.protected=true;
  notice();
  facts.protected=false;
  player.level=10;
  notice();
  player.level=9;
  context.clearSight=()=>false;
  notice();
  context.clearSight=()=>true;
  P.fx=15;
  notice();
  assert.deepEqual(lines,[]);
  P.fx=10;
  notice();
  assert.deepEqual(lines,['You’re barely worth drawing steel for. At level 10, you’re fair game.']);
  roster.clock+=4;
  notice();
  roster.clock+=6;
  notice();
  assert.equal(lines.length,1,'Staying in earshot never repeats the line.');
  P.fx=20;
  notice();
  roster.clock+=9;
  P.fx=10;
  rt.look.archetype='honorable';
  notice();
  assert.equal(lines.length,2,'A fresh encounter can play a line again.');
  assert.match(lines[1],/some of my kind will call you fair game/);
  assert.deepEqual(law,CriminalLaw.fresh());
});

test('the scene denies an eyewitness behind a wall, outside range or on another floor', () => {
  const {scene,context}=fixture();
  context.clearSight=()=>true;
  const eye={fx:10,fy:10,venueFloor:'second'};
  const target={fx:9,fy:14,venueFloor:'second'};
  assert.equal(scene.travelerSight(eye,target),true);
  target.venueFloor='first';
  assert.equal(scene.travelerSight(eye,target),false);
  target.venueFloor='second';
  target.fy=30;
  assert.equal(scene.travelerSight(eye,target),false);
  target.fy=14;
  context.clearSight=()=>false;
  assert.equal(scene.travelerSight(eye,target),false);
});

test('travelers run at road and dungeon pace and walk in town from first step to landing',()=>{
  const ActorRig=require('../../src/actor_rig');
  const combat=readFileSync(resolve(__dirname,'../../src/scene_combat.js'),'utf8');
  const move=combat.slice(combat.indexOf('  function combatMove('),combat.indexOf('  function offerEvasiveOpening('));
  for(const [name,town,scene,mounted,speed,run] of [
    ['road',false,0,false,3.25,true],['town',true,0,false,ActorRig.speed(false),false],
    ['dungeon',false,2,false,2.6,true],['mounted',false,0,true,4.3,true]]){
    const {context,roster,world}=fixture();
    Object.assign(context,{ActorRig,Geography:{inTown:()=>town},npcStepClear:()=>true,combatStepClear:()=>true,
      faceActor(){},sit(_map,e,x,y){e.x=x;e.y=y;},advanceGait:ActorRig.advance});
    const {travelerWalk,stepTraveler}=runInNewContext(source+'\n'+move+'\n({travelerWalk,stepTraveler})',{...context});
    const a=roster.people[1],stop={scene,action:'pass',at:[25,20]};
    Object.assign(a,{at:[13,20],wait:0,scene});
    const rt={look:Adventurers.describe(a),life:a.life,trip:a.trip,style:{speed:2.6},
      route:[stop],path:[[14,20]],perceptionAt:10,nextTip:10};
    const view={roster,world,runtime:new Map([[a.id,rt]])};
    const e={adventurer:a,npcLook:{},x:13,y:20,fx:13,fy:20,mounted,rest:0};
    travelerWalk(view,a,rt,stop,e,.04);
    assert.equal(e.npcRun,run,name+' departure');
    stepTraveler(view,a,.04,e);
    assert.equal(e.npcRun,run,name+' stride');
    assert.ok(Math.abs(e.fx-13-speed*.08)<1e-6,name+' unchanged pace');
    stepTraveler(view,a,1,e);
    assert.deepEqual([...a.at],[14,20]);
    assert.equal(e.tx,null);
    assert.equal(e.npcRun,run,name+' arrival');
  }
});

test('an already running traveler still gives opening grace on each new pursuit',()=>{
  const {context,roster}=fixture(),a=roster.people[0],view={roster},rt={};
  const e={npcRun:true,mounted:true,fx:11,fy:10};
  Object.assign(context,{ActorRig:require('../../src/actor_rig'),clearSight:()=>true});
  const pursue=runInNewContext('travelerPursuit',context);
  for(const now of [11,18]){
    a.pursuit={uid:'hero',until:now+20};
    roster.clock=now;
    pursue(view,a,rt,e,.04);
    assert.equal(rt.strikeAt,now+.7);
    assert.equal(e.mounted,false);
    assert.deepEqual([...rt.lastSeen],[10,10]);
    roster.clock+=.3;
    pursue(view,a,rt,e,.04);
    assert.equal(rt.strikeAt,now+.7,'subsequent frames do not renew grace');
  }
});

test('interrupting a visible cast removes only its own pose and field cue',()=>{
  const {context}=fixture();
  const cast={id:'magery.fireball'},other={id:cast.id},e={attack:{traveler:cast},react:{row:20}};
  context.slashes=[{traveler:cast},{traveler:other},{hero:true}];
  const cancel=runInNewContext('cancelTravelerEffect',context);
  cancel(e,cast);
  assert.equal(e.attack,undefined);
  assert.equal(e.react.row,20);
  assert.equal(context.slashes.length,2);
  assert.equal(context.slashes[0].traveler,other);
  assert.ok(context.slashes[1].hero);
});

test('approach mid-cast or mid-flight shows only the remaining time without replaying sound',()=>{
  const {context,roster}=fixture(),a=roster.people[0],b=roster.people[1];
  const e={adventurer:a},target={adventurer:b};
  const view={roster,actors:new Map([[1,target]])};
  const action={id:'magery.fireball',start:10,release:11,impact:12,target:'n:1',life:b.life};
  let sounds=0,visible=false,poses=0;
  Object.assign(context,{streetInView:()=>visible,sight:()=>true,slashes:[],DIRV:{f:[0,1]},
    Techniques:require('../../src/techniques'),CombatVisuals:{cue:phase=>({phase})},
    playHumanAction(actor,person,kind,duration){actor.attack={until:duration};poses++;}});
  context.host.travelerSound=()=>sounds++;
  const resume=runInNewContext('resumeTravelerEffect',context);
  roster.clock=10.5;
  resume(view,e,action);
  assert.equal(context.slashes.length,0);
  visible=true;
  resume(view,e,action);
  resume(view,e,action);
  assert.equal(poses,1);
  assert.equal(e.attack.until,680);
  assert.equal(context.slashes[0].phase,'cast');
  assert.equal(context.slashes[0].t,.5);
  action.released=true;
  roster.clock=11.25;
  resume(view,e,action);
  assert.equal(context.slashes.length,1);
  assert.equal(context.slashes[0].phase,'flight');
  assert.equal(context.slashes[0].t,.25);
  assert.equal(sounds,0);
  assert.equal(poses,1);
});

test('an expiring pursuit retires the cast and rest but keeps recovery',()=>{
  const {a,rt,e,view,context,api}=visits();
  const action={target:'p:hero'};
  Object.assign(context,{TravelerTactics:require('../../src/combat/traveler_tactics'),slashes:[{traveler:action}]});
  Object.assign(rt,{life:a.life,trip:a.trip});
  a.action=action;
  e.attack={traveler:action};
  a.pursuit={uid:'hero',until:2};
  a.combat={ready:5,rest:{until:3}};
  view.roster.clock=2;
  api.stepTraveler(view,a,.04,e);
  assert.equal(a.action,undefined);
  assert.equal(a.combat.rest,undefined);
  assert.equal(a.combat.ready,5);
  assert.equal(e.attack,undefined);
  assert.equal(context.slashes.length,0);
});

test('a cached target tracks traveler healing and wounds before a later player hit',()=>{
  const {scene,context,roster}=fixture();
  roster.people.length=1;
  const a=roster.people[0],e={adventurer:a,combat:{hp:25}};
  scene.stepAdventurers(0);
  const view=scene.current();
  Object.assign(a,{at:[12,10],scene:0,hp:25});
  view.actors.set(a.id,e);
  view.runtime.set(a.id,{life:a.life,trip:a.trip});
  context.stepTraveler=()=>{a.hp=44;};
  scene.stepAdventurers(.04);
  assert.equal(e.combat.hp,44);
  context.stepTraveler=()=>{a.hp=18;};
  scene.stepAdventurers(.04);
  assert.equal(e.combat.hp,18);
  e.combat.hp=0;
  scene.stepAdventurers(.04);
  assert.equal(e.combat.hp,0,'leave a pending lethal settlement alone');
});
