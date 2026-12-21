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
  assert.equal(Cast.resolve(actor,world,cast.id,{elapsed:500,now:cast.readyAt+500}).phase,'sql');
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

test('a seasonal buyer quote charges the reviewed ordinary value once without changing the saved basis', () => {
  const world=1, actor={uid:'market-fisher',gold:12};
  const paid=pay(actor,world,{});
  hook(actor,world,paid);
  Cast.land(actor,world,paid.id,{landed:true,now:time+7200});
  const caught=Records.recordTimed(actor,world,paid.id);
  const item=Records.stock(actor,world)[0];
  const original=Records.saleQuote(actor,world,item);
  const marketPrice=original.gross-original.collectorBonus+5;
  const reviewed=Records.saleQuote(actor,world,item,marketPrice);
  assert.equal(reviewed.net,original.net+5);
  assert.equal(Records.saleQuote(actor,world,item).net,original.net);
  assert.equal(Records.sell(actor,world,caught.catchId,reviewed.revision,marketPrice).gold,reviewed.net);
  assert.equal(Records.sell(actor,world,caught.catchId,reviewed.revision,marketPrice),null);
  assert.equal(actor.gold,12+reviewed.net);
});

test('starter and grandmaster fresh quotes use the fishing table while saved offers and collectors keep legacy terms',()=>{
  const row='fish-harbor-sprat';
  const mass=Catalog.massMg(row,'plain',[.4,.4,.4]);
  const price=(rank,water,specialist)=>Catalog.firstSaleQuote(row,mass,rank,water,2,null,specialist);
  assert.equal(price(0,'site',false),5);
  assert.equal(price(0,'site',true),50);
  assert.equal(price(35,'site',true),50);
  assert.ok(price(120,'pooled',true)>price(100,'pooled',true));
  assert.equal(price(100,'pooled',false),price(120,'pooled',false));
  for(const protectedRow of Catalog.species.filter(row=>row.denominator||row.use==='Collector')){
    const id=protectedRow.id, weight=Catalog.massMg(id,'plain',[.4,.4,.4]);
    assert.equal(Catalog.firstSaleQuote(id,weight,110,'pooled',2,null,true),
      Catalog.firstSaleQuote(id,weight,110,'pooled',2,null,false));
  }
});

test('ordinary fishing retains a finite shared buyer and preserved allowance interval',()=>{
  const Market=require('../src/regional_markets'), Supply=require('../src/fishing_supply');
  const actor={uid:'market-angler',fishd:{}}, world={}, budget=Records.buyerBudget(1);
  const buyer=Market.fresh();
  const offer={buyer:'fish-market:1',product:'fish-harbor-sprat',time:0,budget,max:12,base:80,group:'fish',
    calendar:{season:'winter',day:5}};
  const quote=Market.quote(buyer,offer);
  assert.equal(budget,435);
  assert.equal(quote.price,100);
  assert.equal(Market.charge(buyer,offer,4,quote),true);
  assert.equal(Market.charge(buyer,offer,1,quote),false);
  assert.equal(Market.quote(buyer,{...offer,calendar:{season:'spring',day:5}}).max,0);
  assert.equal(Market.quote(buyer,{...offer,time:720_000}).max,4);
  for(let n=0;n<4;n++)assert.ok(Supply.spend(world,actor,'public-bank','date'));
  assert.equal(Supply.left(world,actor,'public-bank','next-date'),0);
  Supply.advance(world,actor,359_999);
  assert.equal(Supply.left(world,actor,'public-bank','next-date'),0);
  Supply.advance(world,actor,1);
  assert.equal(Supply.left(world,actor,'public-bank','next-date'),1);
});
