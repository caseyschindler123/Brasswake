'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Adventurers = require('../../src/adventurers');
const CriminalLaw = require('../../src/criminal_law');

const source = readFileSync(resolve(__dirname,'../../src/scene_adventurers.js'),'utf8');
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
