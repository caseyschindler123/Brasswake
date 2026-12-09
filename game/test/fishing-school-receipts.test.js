'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const Cast = require('../src/fishing_cast');
const Catalog = require('../src/fishing_catalog');
const Records = require('../src/fishing_records');

const day = '2026-12-8', time = 1_000_000;
const clone = value => JSON.parse(JSON.stringify(value));

function pay(actor, world, shared, {id='fish-old-whiskers', skill=45, version=2}={}) {
  const fish = Catalog.get(id), massMg = Catalog.massMg(id,'worm-standard',[.995,.1,.9]);
  const school = {kind:'seam',id:'four-fords-bend',generation:'river:72:14'};
  const candidate = {id,kind:'bite',massMg,tackle:'worm-standard',day,collectorOffer:true,landingDraw:0.1};
  if (version===2) candidate.market = {version,ordinaryGross:Catalog.firstSaleQuote(id,massMg,skill,'site',version,school)};
  return Cast.reserve(actor,world,{target:{x:971,y:1791},patch:{cell:[970,1790],id:'river:72:14',expires:time+54000},
    candidate,context:{waterTile:[971,1791],region:4,fid:'f4-0',access:'boat',boatId:7,saleWater:'site',
      ...(version===2 ? {school} : {})},skill,difficulty:fish.difficulty,draw:0},time,shared);
}

function hook(actor, world, cast) {
  Cast.activate(actor,world,cast.id,cast.readyAt);
  assert.equal(Cast.resolve(actor,world,cast.id,{elapsed:1500,now:cast.readyAt+1500}).phase,'sql');
}

test('river quote and school survive paid SQL, drift, full hold and repeat disposition', () => {
  const world=2,shared={};
  let actor={uid:'angler',gold:17};
  const paid=pay(actor,world,shared);
  const expected=clone(paid.candidate.market), original=clone(paid.context.school);
  hook(actor,world,paid);
  actor=clone(actor);
  assert.equal(Cast.land(actor,world,paid.id,{landed:true,now:time+9500,collectorOpportunity:true}).status,'landed');
  assert.ok(Cast.deferLanding(actor,world,paid.id));
  actor=clone(actor);
  const pending=Cast.pendingLanding(actor,world);
  assert.deepEqual(pending.school,original);
  assert.deepEqual(pending.market,expected);
  assert.equal(pending.destination.boatId,7);
  assert.deepEqual(pending.waterTile,[971,1791]);
  assert.equal(Cast.landedReceipt(actor,3,paid.id),null);
  assert.ok(Cast.resolvePendingLanding(actor,world,paid.id,'kept'));
  const kept=Records.recordTimed(actor,world,paid.id,'keep',true);
  const item=actor.fishingRecords.worlds[world].stock[kept.catchId];
  assert.equal(kept.massMg,paid.candidate.massMg);
  assert.deepEqual(item.timed.school,original);
  const totalGross=Math.max(4*34,expected.ordinaryGross);
  assert.deepEqual(Records.saleParts(item),{totalGross,ordinaryGross:expected.ordinaryGross,collectorBonus:totalGross-expected.ordinaryGross});
  assert.equal(Records.recordTimed(actor,world,paid.id),null);
  assert.equal(Cast.resolvePendingLanding(actor,world,paid.id,'kept'),null);
  assert.equal(actor.gold,17);
  assert.deepEqual(Object.keys(shared.fishingWater),['970,1790']);
});

test('an old paid catch uses its original quote rules and a release creates no sale stock', () => {
  const world=1;
  for (const disposition of ['release','keep']) {
    let actor={uid:'old',gold:12};
    const paid=pay(actor,world,{}, {version:1});
    hook(actor,world,paid);
    actor=clone(actor);
    Cast.land(actor,world,paid.id,{landed:true,now:time+7200,collectorOpportunity:true});
    const receipt=Cast.landedReceipt(actor,world,paid.id);
    assert.equal(receipt.market,undefined);
    assert.equal(receipt.school,undefined);
    const result=Records.recordTimed(actor,world,paid.id,disposition);
    if (disposition==='keep') {
      const item=Records.stock(actor,world)[0];
      const old=Catalog.firstSaleQuote(item.id,item.massMg,paid.skill,'site');
      assert.equal(item.ordinaryGross,undefined);
      assert.equal(item.quote,Math.max(136,old));
      assert.equal(Records.saleParts(item).ordinaryGross,old);
    } else {
      assert.equal(result.catchId,null);
      assert.equal(Records.stock(actor,world).length,0);
    }
    assert.equal(actor.gold,12);
  }
});
