'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {runInNewContext} = require('node:vm');
const Adventurers = require('../../src/adventurers');

const source = readFileSync(resolve(__dirname,'../../src/scene_adventurers.js'),'utf8');
function fixture(sceneMethods) {
  const roster=Adventurers.normalize(null,1);
  const world={w:60,h:60,ents:[],occ:new Map(),solid:[]};
  const P={x:10,y:10,fx:10,fy:10};
  const host={adventurerRoster:()=>roster,combatEnabled:()=>true,combatRunning:()=>true,
    wildSettled:()=>{},...sceneMethods};
  const context={world,map:world,P,host,locked:false,Adventurers,walkDistance:()=>0,
    corpse(entity,loot){entity.kind='corpse';entity.dead=true;entity.loot=loot;},
    addEnt(scene,entity){scene.ents.push(entity);return entity;},
    performance:{now:()=>0}};
  const scene=runInNewContext(source+'\n({stepAdventurers,travelerDeath,rememberTravelerSighting,travelerSight})',context);
  return {scene,roster,world,P,host,context};
}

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
