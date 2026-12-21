'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Buyers=require('../src/forage_buyers');
const Markets=require('../src/regional_markets');
const Farm=require('../src/farm');
const Field=require('../src/farm_field');

const terms=(season='winter',time=0)=>({region:6,time,calendar:{season,day:5}});
const harvest=(actor,life,species='fungus-turkey-tail',rank=95,context=terms())=>
  Buyers.record(actor,{lot:life,specimen:species,samples:6,activity:'field'},'test-patch:'+life,{...context,rank,quality:1});
const review=quote=>({life:quote.lot.life,price:quote.market.price,period:quote.market.period});
const actor=()=>({gold:0,farmGoods:{'specimen:fungus-turkey-tail':9,'crop:oats':7}});

test('one wild harvest cannot support a second paid delivery even with surplus stock',()=>{
  const seller=actor(),evidence={kind:'field',id:'7'};
  assert.equal(harvest(seller,7,'oats',70,{...terms(),career:{evidence}}),false);
  assert.equal(harvest(seller,7,'oats',70,{...terms(),order:{evidence:[evidence]}}),false);
  assert.deepEqual(Buyers.lots(seller,0),[]);
  assert.equal(harvest(seller,8,'oats',70,{...terms(),career:{evidence}}),true);
  assert.deepEqual(Buyers.lots(seller,0).map(lot=>lot.life),[8]);
});

test('a paid shift buys only the sample and preserves earlier independent fieldwork',()=>{
  const context=terms(),species='fungus-turkey-tail',market=Markets.fresh();
  for(const job of [{career:{id:'career-7'}},{nursery:{record:{id:2}}}]){
    const seller=actor();
    assert.ok(harvest(seller,1,species,95,context));
    assert.ok(harvest(seller,2,species,95,{...context,...job}));
    const full=Buyers.quote(seller,market,'stallkeep',{...context,...job},1);
    const saved=JSON.parse(JSON.stringify(seller));
    const sample=Buyers.quote(saved,market,'stallkeep',context,2);
    assert.ok(!full.lot.onShift&&sample.lot.onShift);
    assert.ok(sample.market.price>0&&sample.market.price<full.market.price/4);
    assert.equal(Buyers.settle(saved,market,'stallkeep',context,{...review(full),life:2},Farm.change),false);
    assert.ok(Buyers.settle(saved,market,'stallkeep',context,review(sample),Farm.change));
    assert.equal(saved.gold,sample.market.price);
    assert.deepEqual(Buyers.lots(saved,0).map(l=>l.life),[1]);
  }
});

test('wild buyers require an earned lot and a matching sample, and cannot pay the lot twice',()=>{
  const seller=actor(), shared=Markets.fresh(), winter=terms();
  assert.deepEqual(Buyers.offers(seller,shared,'stallkeep',winter),[]);
  assert.equal(harvest(seller,7),true);
  assert.equal(harvest(seller,7),false);
  assert.equal(Buyers.quote(seller,shared,'farmmarket',winter,7),null);
  assert.equal(Buyers.quote(seller,shared,'stallkeep',{...winter,region:7},7),null);
  const q=review(Buyers.quote(seller,shared,'stallkeep',winter,7));
  delete seller.farmGoods['specimen:fungus-turkey-tail'];
  assert.equal(Buyers.settle(seller,shared,'stallkeep',winter,q,Farm.change),false);
  seller.farmGoods['specimen:fungus-turkey-tail']=2;
  assert.equal(Buyers.settle(seller,shared,'stallkeep',winter,q,()=>false),false);
  assert.deepEqual(shared,Markets.fresh());
  assert.equal(Buyers.settle(seller,shared,'stallkeep',winter,q,Farm.change).cash,q.price);
  assert.equal(seller.gold,q.price);
  assert.equal(seller.farmGoods['specimen:fungus-turkey-tail'],1);
  assert.equal(Buyers.settle(seller,shared,'stallkeep',winter,q,Farm.change),false);
  assert.equal(harvest(seller,7),false);
  const loaded=JSON.parse(JSON.stringify(seller));
  assert.equal(harvest(loaded,7),false);
});

test('two buyers have separate finite limits shared by all characters in a world',()=>{
  const seller=actor(), second=actor(), shared=Markets.fresh(), winter=terms();
  for(let i=1;i<=4;i++)assert.ok(harvest(seller,i));
  for(let i=1;i<=3;i++){
    const q=review(Buyers.quote(seller,shared,'stallkeep',winter,i));
    assert.ok(Buyers.settle(seller,shared,'stallkeep',winter,q,Farm.change));
  }
  assert.ok(harvest(second,8));
  assert.equal(Buyers.quote(second,shared,'stallkeep',winter,8).available,false);
  assert.equal(Buyers.quote(second,shared,'stallkeep',terms('summer'),8).available,false);
  assert.ok(harvest(second,9,'oats'));
  const kitchen=review(Buyers.quote(second,shared,'farmmarket',winter,9));
  assert.ok(Buyers.settle(second,shared,'farmmarket',winter,kitchen,Farm.change));
  const next=terms('winter',12*Farm.minute);
  assert.equal(Buyers.settle(second,shared,'stallkeep',next,{...review(Buyers.quote(second,shared,'stallkeep',next,8)),period:0},Farm.change),false);
  assert.ok(Buyers.quote(second,shared,'stallkeep',next,8).available);
  assert.equal(Buyers.quote(second,shared,'stallkeep',terms('winter',24*Farm.minute),8),null);
});

test('new appraisals exclude crop farming, tutorial oats and vision specimens',()=>{
  const seller=actor(), raw={lot:1,specimen:'oats',samples:4,activity:'field'};
  assert.equal(Buyers.record(seller,{...raw,activity:'crop'},'plot:x',{...terms(),rank:95,quality:1}),false);
  assert.equal(Buyers.record(seller,raw,'1:reid-oats',{...terms(),rank:95,quality:1}),false);
  assert.equal(harvest(seller,2,'fungus-wavy-cap'),false);
  assert.equal(harvest(seller,3,'fungus-dreamveil'),false);
  assert.equal(seller.forageLots,undefined);
});

test('the sheltered winter source takes a place within the same sparse allocation',()=>{
  const at=(_r,_id,previous)=>previous||[8,8], local={calendar:{season:'winter',year:1},region:6};
  const winter=Field.populate(Farm.create(),6,at,()=>.5,undefined,at,local).filter(e=>e.kind==='farmplant');
  const summer=Field.populate(Farm.create(),6,at,()=>.5,undefined,at,
    {calendar:{season:'summer',year:1},region:6}).filter(e=>e.kind==='farmplant');
  const refuge=winter.find(e=>e.farmKey==='ecology:q:fungus:1');
  assert.equal(refuge?.crop,'fungus-turkey-tail');
  assert.ok(Field.taskRequest({patches:{[refuge.farmKey]:{id:refuge.crop,life:refuge.life,pos:refuge.pos}}},
    {sk:{harvesting:0}},'harvest',{view:'wild',entity:refuge}).op);
  assert.equal(winter.length,Math.round(summer.length/4));
});
test('matched specialist controls retain winter pay and reach the master annual band',()=>{
  const {run}=require('./balance/grove-buyer-study.cjs');
  const seeds=[73129,90191,30299];
  const mean=rows=>rows.reduce((sum,row)=>sum+row.rate,0)/rows.length;
  const compare=rank=>Object.fromEntries(['summer','winter'].map(season=>[
    season,seeds.map(seed=>run({seed,rank,season}))
  ]));
  const expert=compare(70), master=compare(95), apprentice=compare(10);
  for(const group of [expert,master,apprentice]){
    assert.ok(mean(group.winter)>=.75*mean(group.summer));
    assert.ok(group.winter.reduce((sum,row)=>sum+row.harvests,0)<
      group.summer.reduce((sum,row)=>sum+row.harvests,0));
  }
  const year=seeds.map(seed=>run({seed,rank:95,minutes:3600}));
  assert.ok(mean(year)>=1170&&mean(year)<=1430);
  assert.ok(year.every(row=>row.visits.farmmarket>0&&row.visits.stallkeep>0));
});
