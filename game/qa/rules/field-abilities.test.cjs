'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const Combat = require('../../src/combat/live_combat');
const T = require('../../src/techniques');
const Levels = require('../../src/character_levels');

test('fractional melee contact advances toward a reachable adjacent cell instead of stopping at rounded range',()=>{
  const next=Combat.pathStep([0,0],[1.48,0],()=>false,{range:1.35});
  assert.deepEqual(next,[1,0]);
  assert.equal(Combat.pathStep([0,0],[1.34,0],()=>false,{range:1.35}),null);
  assert.equal(Combat.pathStep([0,0],[1.48,0],(x,y)=>x===1,{range:1.35}),null);
});

test('a legacy axe and mace preserve one total until a single validated review',()=>{
  const s={uid:'hero',...Levels.newProgression('warrior'),inv:[
    {id:'i1',slot:'weapon',w:'swords',v:3},{id:'i2',slot:'weapon',w:'swords',v:5}],eq:{weapon:'i1'}};
  delete s.weaponSplit;
  Levels.migrateWeapons(s);
  assert.equal(T.hand(s),'swords');
  assert.deepEqual(Levels.weaponReview(s),{points:40,axes:true,maces:true});
  assert.equal(Levels.applyWeaponReview(s,{swords:40,axes:40,maces:0}),false);
  assert.equal(Levels.applyWeaponReview(s,{swords:0,axes:-1,maces:41}),false);
  assert.equal(Levels.applyWeaponReview(s,{swords:5,axes:25,maces:10}),true);
  assert.equal(T.hand(s),'axes');
  const saved=structuredClone(s);
  Levels.migrateWeapons(saved);
  assert.deepEqual(saved,s);
  assert.equal(Levels.applyWeaponReview(s,{swords:0,axes:0,maces:40}),false);
  assert.equal(Levels.view(s).skill.spent,70);
  assert.equal(s.progression.correctionRemaining,10);
});

test('only the active hand enables spells and the clock through reload retains each duration',()=>{
  const s={sk:{magery:100},inv:[{id:'staff',slot:'weapon',w:'magery'},{id:'book',slot:'shield',off:24},
    {id:'sword',slot:'weapon',w:'swords',v:0}],eq:{weapon:'sword',shield:'book'},prepared:1};
  T.teach(s,3);
  assert.equal(T.eligibility(s,'magery.fireball').ok,false);
  assert.equal(T.eligibility(s,'magery.ward').ok,false);
  delete s.eq.weapon;
  assert.equal(T.eligibility(s,'magery.ward').ok,true);
  delete s.eq.shield;
  assert.equal(T.eligibility(s,'magery.ward').ok,false);
  s.eq.weapon='staff';
  assert.equal(T.eligibility(s,'magery.fireball').ok,true);
  for(const remaining of [11.9,6.1,.1,-1,15,null,NaN]){
    s.offense={scope:'hero',technique:{remaining,total:12,discipline:'support'}};
    assert.equal(Combat.normalizeOffense(s,'hero').technique.remaining,remaining>0&&remaining<=12?remaining:0);
  }
});
