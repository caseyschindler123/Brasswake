'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const worlds=require('../../src/character_worlds');

test('fresh waters are a household choice and normalization never moves a legacy household',()=>{
  const account=worlds.fresh();
  const [legacy,fresh]=account.worlds;
  assert.equal(fresh.watersRevision,1);
  delete legacy.watersRevision;
  legacy.slots[0]={uid:'old-angler',pos:[330,2690],wv:4};
  legacy.fishingSupply={v:1,played:20,actors:{},cells:{'330,2690':9000}};
  legacy.wv=4;
  const before=JSON.stringify(account);
  const loaded=worlds.normalize(JSON.parse(before));
  assert.equal(loaded.worlds[0].watersRevision,0);
  assert.equal(loaded.worlds[1].watersRevision,1);
  assert.deepEqual(loaded.slots[0].pos,[330,2690]);
  assert.equal(loaded.worlds[0].fishingSupply.cells['330,2690'],9000);
  assert.equal(JSON.stringify(account),before);
  assert.equal(worlds.select(loaded,1),true);
  const again=worlds.normalize(JSON.parse(JSON.stringify(loaded)));
  assert.equal(again.worlds[again.world].watersRevision,1);
  assert.equal(worlds.select(again,0),true);
  assert.equal(again.worlds[again.world].watersRevision,0);
  assert.equal(again.slots[0].uid,'old-angler');
});
test('terrain revision is strict, scoped and independent of surface survey migration',()=>{
  for(const value of [false,0,null,'1',{},[]]){
    const a=worlds.fresh();a.worlds[1].watersRevision=value;
    const saved=worlds.normalize(a);
    assert.equal(saved.worlds[1].watersRevision,0);
    assert.equal(saved.worlds[0].watersRevision,1);
  }
});
