'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const inv=require('../../src/profession_inventory');
const load=require('../../src/carry_load');
const pound=453592.37;
function player(){
  const actor={uid:'porter',gold:0,attr:{str:50},farmGoods:{},inv:[],eq:{},mats:{}};
  const state=inv.normalize(actor,2);
  for(const k of ['fishing','field','alchemy','crafting','taming'])state.kits[k]={tier:1,selection:{}};
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{2:{stock:{}}}};
  return actor;
}
test('Collection storage accepts many stacks, measured catches and bulk harvest beyond legacy cutoffs',()=>{
  const actor=player(),ctx={actor,worldId:2};
  for(let i=1;i<=250;i++){
    const item={id:'fish-harbor-sprat',catchId:'catch-'+i,massMg:6000};
    actor.fishingRecords.worlds[2].stock[item.catchId]=item;
  }
  actor.farmGoods={'crop:oats':550};
  assert.ok(inv.room(ctx,{store:'farmGoods',id:'crop:oats'})>0);
  assert.ok(inv.room(ctx,{store:'catch',id:'catch-251'},{catchId:'catch-251'}));
  const result=load.stats(actor);
  assert.equal(result.kits.fishing.physicalMg,1500000);
  assert.equal(result.kits.fishing.mg,0);
  assert.equal(result.kits.field.mg,Math.round((137500000-Math.round(pound*3))*.35));
  assert.equal(result.mg,result.kits.field.mg);
});
test('Hides use one physical stack and a packed cost, even after banking and restoring a kit',()=>{
  const actor=player(),ctx={actor,worldId:2};
  assert.equal(load.projection(actor,load.stats(actor),[{ref:{store:'mats',key:'hide'},count:3}]),0);
  actor.mats.hide=3;
  assert.equal(load.stats(actor).mg,0);
  assert.equal(load.stats(actor).kits.crafting.physicalMg,4200000);
  actor.bagPacked={'["items","supplies","hides"]':'loose'};
  assert.equal(load.stats(actor).mg,4200000);
  delete actor.bagPacked;
  const bank=inv.extract(ctx,{store:'kits',id:'crafting'},1);
  assert.ok(bank.ok); assert.equal(bank.payload.bankSlots,2);
  assert.ok(!actor.mats.hide); assert.equal(load.stats(actor).mg,0);
  assert.ok(inv.restore(ctx,bank.payload,1).ok);
  assert.equal(actor.mats.hide,3);assert.equal(load.stats(actor).mg,0);
  assert.ok(!inv.restore(ctx,bank.payload,1).ok);
});
test('Relief preserves coins in an older loaded purse and cannot be renewed by reopening',()=>{
  const actor=player();
  actor.gold=8000;actor.carryVersion=1;
  assert.ok(load.migrate(actor));assert.ok(load.relief(actor));
  assert.equal(load.stats(actor).factor,0);
  assert.ok(load.store(actor,'gold:gold',4000));
  assert.equal(actor.gold,4000);
  const reopened=JSON.parse(JSON.stringify(actor));
  assert.equal(load.migrate(reopened),false);
  const [pile]=load.piles(reopened,'bank',0);
  assert.equal(pile.items[0].count,4000);
  assert.ok(load.take(reopened,pile.id,pile.items[0].id,4000,0));
  assert.equal(reopened.gold,8000);
  assert.equal(load.relief(reopened),false);
  assert.equal(load.take(reopened,pile.id,pile.items[0].id,4000,0),false);
});
test('Large bandage collections survive normalization and individual custody changes',()=>{
  const actor=player(),ctx={actor,worldId:2};
  actor.bandages=1200;
  require('../../src/progression').normalize(actor);
  assert.equal(actor.bandages,1200);
  const part=inv.extract(ctx,{store:'bandages',id:'bandages'},1001);
  assert.ok(part.ok);
  assert.equal(actor.bandages,199);
  assert.ok(inv.restore(ctx,part.payload,1001).ok);
  assert.equal(actor.bandages,1200);
});
test('Purse has mass, bank does not, and strength changes the movement threshold',()=>{
  const actor=player();
  actor.gold=5000;actor.bank={gold:30000};
  assert.equal(load.stats(actor).mg,40000000);
  assert.ok(load.stats(actor).factor<1);
  for(let tier=0;tier<=3;tier++){
    actor.backpackTier=tier;
    const stats=load.stats(actor);
    assert.equal(stats.normalMg,Math.round((80+tier*25)*pound));
    assert.equal(load.factor(stats.normalMg,stats.normalMg),1);
    assert.equal(load.factor(stats.stopMg,stats.normalMg),0);
  }
  actor.attr.str=10;assert.equal(load.stats(actor).normalMg,Math.round(95*pound));
});
