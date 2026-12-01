'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {economyBench}=require('./economy.cjs');
const result=economyBench();

test('dying after finite bandages exposes carried gold and ordinary armor',()=>{
  const [recovered,abandoned,unfunded]=result.death;
  assert.equal(result.finiteSupplies.used,result.finiteSupplies.started);
  assert.ok(result.finiteSupplies.healedHp>0);
  for(const r of result.death){
    assert.equal(r.cashAtDeath,0);
    assert.equal(r.endingBandages,0);
    assert.ok(r.armorOnBody);
  }
  assert.ok(recovered.weaponKept&&recovered.restoredArmor);
  assert.equal(recovered.endingCash,recovered.goldAtRisk);
  assert.equal(recovered.liquidLoss,recovered.quotedFee);
  assert.equal(abandoned.liquidLoss,abandoned.goldAtRisk+abandoned.quotedFee);
  assert.ok(abandoned.restoredWeapon&&!abandoned.restoredArmor);
  assert.equal(unfunded.fee,0);
  assert.ok(!unfunded.weaponKept&&unfunded.restoredWeapon);
});

test('collection credits each coin and item on an eligible corpse once',()=>{
  const {coinOnly,itemOnly,both,neither}=result.drops;
  assert.ok(coinOnly.collected>0&&coinOnly.items===0);
  assert.ok(itemOnly.collected===0&&itemOnly.items>0);
  assert.ok(both.collected>0&&both.items>0);
  assert.ok(neither.collected===0&&neither.items===0);
  assert.ok(Object.values(result.drops).every(drop=>drop.extraCoinsOnRetry===0));
});

test('healing and repeated engagement spend a single life credit budget until genuine respawn',()=>{
  const life=result.lifeCredit;
  assert.ok(life.firstHalf>0);
  assert.equal(life.firstHalf,life.otherHalfAfterReset);
  assert.equal(life.exhausted,0);
  assert.equal(life.generation,1);
  assert.equal(life.freshLife,life.firstHalf+life.otherHalfAfterReset);
  assert.ok(life.respawnSeconds>0);
});
