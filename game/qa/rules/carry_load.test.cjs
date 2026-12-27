'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Inventory = require('../../src/profession_inventory');
const Load = require('../../src/carry_load');
const axe = {id:'axe',slot:'weapon',name:'Broad Axe',v:3};
const where = {map:'floor:2',x:4,y:8};
const minute = 60000;
const fresh = (props={}) => {
  const actor = {uid:'test',carryVersion:1,inv:[],eq:{},...props};
  Inventory.normalize(actor,0);
  return actor;
};
const restore = data => JSON.parse(JSON.stringify(data));

test('load from the one physical copy of worn gear, selected supplies and measured fish',()=>{
  const actor=fresh({gold:100000,bank:{items:[axe]},inv:[axe],eq:{weapon:'axe'},bandages:4,
    food:{loaf:2},mats:{hide:3},farmGoods:{'seed:oats':3},furniture:{bed:1}});
  const c={actor,worldId:0};
  assert.ok(Inventory.apply(c,Inventory.quote(c,{kind:'grant',kitId:'fishing'})).ok);
  assert.ok(Inventory.select(c,'fishing','bait',{store:'farmGoods',id:'seed:oats'}).ok);
  const fish = {id:'fish-harbor-sprat',massMg:6000};
  const stock = Object.fromEntries([{}, {boatId:1}, {packedFor:'job'}, {pending:true}, {consignment:true}]
    .map((flags,i)=>['catch-'+(i+1),{catchId:'catch-'+(i+1), ...fish,...flags}]));
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{0:{stock}}};
  const before=structuredClone(actor);
  assert.equal(Load.stats(actor).mg,(1370+120+900+4200+18+36000+520+10+14+6)*1000);
  assert.deepEqual(actor,before);
  assert.equal(Load.drop(actor,'inv:axe',1,where,0),false);
  assert.equal(Load.drop(actor,'farmGoods:seed:oats',3,where,0),true);
  assert.deepEqual(actor.professionInventory.kits.fishing.selection,{});
  assert.equal(Load.drop(actor,'catch:catch-1',1,where,0),true);
  const pile=Load.piles(actor,where.map,0)[0];
  assert.deepEqual(pile.items.map(i=>i.until),[10*minute,5*minute]);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,1,1),true);
  assert.deepEqual(stock['catch-1'],before.fishingRecords.worlds[0].stock['catch-1']);
});

test('continuous slowing, becoming immobile, lightening load and legacy relief',()=>{
  for(const lb of [0,79,80,85,87.5,90,95,100,105,110,115,119.5,120,170]) {
    const factor = Load.factor(Math.round(lb*453592.37));
    assert.ok(Math.abs(factor-(lb<=80?1:lb>=120?0:1-(lb-80)*.02))<.000001);
  }
  const actor=fresh({carryVersion:undefined,mats:{hide:40}});
  assert.equal(Load.stats(actor).factor,0);
  Load.migrate(actor);
  assert.ok(Load.relief(actor));
  assert.ok(Load.store(actor,'mats:hide',15));
  assert.equal(Load.stats(actor).factor,1);
  assert.equal(Load.relief(actor),false);
  const [bank]=Load.piles(actor,'bank',1e12);
  assert.ok(Load.take(actor,bank.id,bank.items[0].id,15,1e12));
  Load.migrate(actor);
  assert.equal(Load.store(actor,'mats:hide',1),false);
  assert.equal(Load.drop(actor,'mats:hide',2,where,1e12),true);
  assert.ok(Load.stats(actor).factor>0);
});

test('saved piles expire per original stack and reject wrong owner, world, count and replay',()=>{
  let actor=fresh({meat:8,tonics:3});
  assert.ok(Load.drop(actor,'meat:meat',3,where,0));
  assert.ok(Load.drop(actor,'meat:meat',4,where,minute));
  assert.ok(Load.drop(actor,'tonics:tonics',1,where,minute));
  actor=restore(actor);
  const [pile] = Load.piles(actor,where.map,minute);
  assert.deepEqual(pile.items.map(i=>i.until),[5*minute,6*minute,16*minute]);
  assert.deepEqual(Load.piles(actor,'floor:1',minute),[]);
  const before=structuredClone(actor);
  for(const changed of [{uid:'other'}, {professionInventory:{...actor.professionInventory,worldId:1}}]) {
    const foreign={...actor,...changed};
    assert.equal(Load.take(foreign,pile.id,pile.items[0].id,1,minute),false);
    Load.prune(foreign,30*minute);
  }
  for(const n of [-1,0,.5,5,Infinity])assert.equal(Load.take(actor,pile.id,pile.items[1].id,n,minute),false);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,5*minute),false);
  assert.deepEqual(actor,before);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,3,5*minute),true);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,3,5*minute),false);
  assert.equal(actor.meat,4);
  Load.prune(actor,6*minute);
  assert.equal(Load.piles(actor,where.map,6*minute)[0].items.length,1);
  Load.prune(actor,16*minute);
  assert.deepEqual(Load.piles(actor,where.map,16*minute),[]);
  assert.ok(Load.drop(actor,'meat:meat',1,where,17*minute));
  assert.notEqual(Load.piles(actor,where.map,17*minute)[0].id,pile.id);
});

test('confirmed rare drops preserve identity, block duplicate recovery and protect quest items',()=>{
  const rare={...axe,rarity:'rare',stats:{bonus:3}};
  const actor=fresh({inv:[rare,{...axe,id:'blessed',bless:1},{...axe,id:'letter',quest:true}]});
  for(const id of ['axe','blessed','letter'])assert.equal(Load.drop(actor,'inv:'+id,1,where,0),false);
  assert.equal(Load.drop(actor,'inv:letter',1,where,0,true),false);
  assert.ok(Load.drop(actor,'inv:axe',1,where,0,true));
  const [pile]=Load.piles(actor,where.map,0);
  assert.equal(pile.items[0].until,60*minute);
  actor.inv.push(rare);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,0),false);
  actor.inv.pop();
  assert.ok(Load.take(actor,pile.id,pile.items[0].id,1,0));
  assert.deepEqual(actor.inv.at(-1),rare);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,0),false);
});
