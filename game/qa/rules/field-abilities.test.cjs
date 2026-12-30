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

test('heavy armor shortens travel, slows casts and a quiet step cannot create an approach',()=>{
  const Hide=require('../../src/player/sneaking');
  const s={inv:[],eq:{}};
  const dress=(slot,name)=>{s.inv.push({slot,id:slot,name});s.eq[slot]=slot;};
  dress('armor','Plate Mail');dress('head','Steel Helm');dress('shield','Iron Shield');
  dress('hands','Gauntlets');dress('feet','Sabatons');
  assert.equal(T.burden(s),1);
  assert.equal(T.windup(s,T.get('magery.fireball')),1.35*1.5);
  assert.ok(Hide.budget(100,1)<Hide.budget(100,0));
  assert.equal(Hide.effective(100,1),25);
  const quiet=Hide.create();
  Hide.conceal(quiet,{hiding:100,stealth:100,quality:1,diff:10,armor:0,random:()=>0,x:0,y:0});
  assert.equal(Hide.extend(quiet),true);
  assert.equal(Hide.extend(quiet),false);
  assert.equal(quiet.steps,quiet.max);
  assert.equal(Hide.approach(quiet,{x:2,y:0},1),false);
  for(let i=1;i<=12;i++)Hide.move(quiet,i,0,false,1);
  assert.equal(Hide.restrict(quiet,100,1),true);
  assert.equal(quiet.hidden,false);
});

test('named finds have a shared five percent gate and a duplicate-free monastery alternative',()=>{
  const h={};
  const ent={kind:'mon',species:'wreck-diver',name:'An unfamiliar diver'};
  assert.equal(T.discovery(h,ent,.05),null);
  assert.equal(T.discovery(h,ent,-1),null);
  assert.equal(T.discovery(h,{...ent,kind:'boss'},0),null);
  assert.equal(T.discovery(h,ent,0),'swords.cleave');
  assert.equal(T.learn(h,'swords.cleave'),true);
  assert.notEqual(T.discovery(h,ent,0),'swords.cleave');
  for(let i=1;i<=8;i++)T.teach(h,i);
  assert.equal(T.discovery(h,ent,0),null);
  assert.equal(Object.keys(h.techniques.learned).length,79);
  assert.deepEqual(T.legacyIds('s5'),['magery.fireball']);
  const old={pages:{s5:1}};
  T.normalize(old);const migrated=structuredClone(old);T.normalize(old);
  assert.deepEqual(old,migrated);
  assert.deepEqual(old.techniques.learned,{'magery.fireball':true});
});

test('splash checks shape, distinct targets, hard caps and clear links',()=>{
  const rows=[[1,0],[-1,0],[.7,.5],[.6,-.5]].map((point,id)=>({point,id}));
  const arc=Combat.splash(T.get('swords.cleave'),[0,0],[1,0],rows,()=>true);
  assert.equal(arc.length,2);
  assert.equal(arc.some(row=>row.id===1),false);
  const spin=Combat.splash(T.get('axes.whirlwind'),[0,0],[1,0],rows,()=>true);
  assert.equal(new Set(spin.map(row=>row.id)).size,3);
  assert.deepEqual(Combat.splash(T.get('magery.chain-lightning'),[0,0],[1,0],rows,()=>false),[]);
});
