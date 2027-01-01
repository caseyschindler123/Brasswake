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
