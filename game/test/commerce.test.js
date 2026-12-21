const {test} = require('node:test');
const assert = require('node:assert/strict');
const Jobs = require('../src/career_contracts');
const Markets = require('../src/regional_markets');
const Orders = require('../src/advancement_orders');

test('zero capital jobs pay earned stages once, across reload and cancellation', () => {
  const state=Jobs.fresh(), actor={uid:'apprentice',sk:{}};
  const job=Jobs.accept(state,actor,'smith',0,1,0);
  assert.ok(job);
  assert.equal(Jobs.accept(state,actor,'farming',0,1,0),null);
  assert.equal(Jobs.settle(state,actor.uid,job.id,0,1,0),null);
  Jobs.credit(state,actor.uid,60000);
  assert.equal(Jobs.settle(state,'other',job.id,0,1,60000),null);
  assert.equal(Jobs.settle(state,actor.uid,job.id,0,2,60000),null);
  const stage=Jobs.settle(state,actor.uid,job.id,0,1,60000);
  assert.equal(stage.amount,4);
  assert.equal(stage.complete,false);
  const resumed=JSON.parse(JSON.stringify(state));
  assert.equal(Jobs.settle(resumed,actor.uid,job.id,0,1,60001),null);
  assert.equal(Jobs.cancel(resumed,actor.uid,job.id),true);
  assert.equal(resumed.paid[1].amount,4);
  assert.equal(Jobs.settle(resumed,actor.uid,job.id,1,1,60001),null);
});

test('tier gates and staged pay equal the accepted total', () => {
  for(let i=0;i<Jobs.tiers.length;i++){
    const rank=Jobs.tiers[i][1], state=Jobs.fresh(), actor={uid:'worker',sk:{smith:rank}};
    if(i)assert.equal(Jobs.accept(state,{...actor,sk:{smith:rank-1}},'smith',i,1,0),null);
    const job=Jobs.accept(state,actor,'smith',i,1,0);
    assert.ok(job);
    let total=0;
    for(let stage=0;stage<job.stages;stage++){
      Jobs.credit(state,actor.uid,6000000);
      total+=Jobs.settle(state,actor.uid,job.id,stage,1,stage*720000).amount;
    }
    assert.equal(total,job.pay);
    assert.equal(state.active[actor.uid],undefined);
  }
});

test('buyer gold and demand survive seasonal transitions and reset on productive time only', () => {
  const state=Markets.fresh();
  const order={buyer:'produce:1',product:'carrot',time:0,budget:20,max:3,base:6,group:'vegetables',
    calendar:{season:'summer',day:5}};
  const preview=Markets.quote(state,order);
  assert.equal(preview.price,5);
  assert.ok(Markets.charge(state,order,3,preview));
  const winter={...order,calendar:{season:'winter',day:5}};
  assert.equal(Markets.charge(state,winter,1,preview),false);
  assert.equal(Markets.quote(state,winter).max,0);
  assert.equal(Markets.quote(state,{...winter,product:'barley'}).max,0);
  const next={...winter,time:720000};
  assert.equal(Markets.charge(state,next,1,preview),false);
  assert.equal(Markets.quote(state,next).max,2);
});

test('new orders accept qualified substitution lots and preserve older oat obligations', () => {
  const actor={uid:'grower',sk:{farming:95}}, state=Orders.fresh();
  const job=Orders.accept(state,'granary',actor,null,0,8,0,false,['oats']);
  const sample={id:'harvest1',kind:'crop',species:'barley',quantity:4};
  assert.equal(Orders.recognize(state,actor.uid,sample,1),false);
  assert.ok(Orders.substitute(job,['barley']));
  assert.ok(Orders.recognize(state,actor.uid,sample,1));
  assert.equal(Orders.recognize(state,actor.uid,sample,1),false);
  const held=key=>({'crop:barley':4,'crop:oats':2})[key]||0;
  assert.deepEqual(Orders.goodsFor(job,held),{'crop:oats':2,'crop:barley':4});
  const old=Orders.accept(Orders.fresh(),'granary',actor,null,0);
  assert.equal(Orders.goodsFor(old,held),null);
});

test('specialty delivery consumes fresh verified evidence once and keeps escrow across reload',()=>{
  const actor={uid:'farmer',sk:{farming:90}}, state=Jobs.fresh();
  const job=Jobs.accept(state,actor,'farming',4,4,0,{season:'spring',variant:'specialty',employer:'Granary'});
  assert.equal(Jobs.termsFor(job).kind,'crop');
  assert.equal(job.escrow.wage,job.pay);
  Jobs.credit(state,actor.uid,1000000);
  assert.equal(Jobs.settle(state,actor.uid,job.id,0,4,0,{id:'made-up'}),null);
  const event={id:'lot-1',kind:'crop',species:'carrot',region:4};
  assert.equal(Jobs.observe(state,actor.uid,{...event,region:1}),false);
  assert.equal(Jobs.observe(state,actor.uid,event),true);
  const restored=structuredClone(state);
  const receipt=Jobs.settle(restored,actor.uid,job.id,0,4,0,event);
  assert.ok(receipt.amount>0);
  assert.equal(restored.active[actor.uid].escrow.wage,job.pay-receipt.amount);
  assert.equal(Jobs.settle(restored,actor.uid,job.id,0,4,0,event),null);
  restored.active[actor.uid].stage=2;
  assert.equal(Jobs.observe(restored,actor.uid,event),false);
});

test('issued piece uses sponsor stock, retains paid work and supports winter substitution',()=>{
  const actor={uid:'worker',sk:{smith:90,farming:90}}, state=Jobs.fresh();
  const options={season:'spring',variant:'specialty',employer:'Order desk'};
  const job=Jobs.accept(state,actor,'smith',4,1,0,options);
  Jobs.credit(state,actor.uid,1000000);
  const iron=job.escrow.stock.iron;
  assert.ok(Jobs.spendStock(job,false));
  assert.equal(job.paid,0);
  assert.equal(job.escrow.stock.iron,iron-1);
  const paid=Jobs.settle(state,actor.uid,job.id,0,1,0,{kind:'issued'});
  assert.equal(paid.output,'repaired tool');
  assert.deepEqual(job.delivered,['repaired tool']);
  assert.ok(Jobs.cancel(state,actor.uid,job.id));
  assert.equal(state.paid[1].amount,paid.amount);
  const farm=Jobs.accept(state,actor,'farming',4,4,0,options);
  assert.equal(Jobs.substitute(farm,'spring'),false);
  assert.ok(Jobs.substitute(farm,'winter'));
  assert.equal(Jobs.substitute(farm,'winter'),false);
  assert.equal(Jobs.termsFor(farm).output,'prepared beds');
  assert.equal(farm.escrow.wage,farm.pay);
});

test('every discipline offers apprentice supplies and advanced work in each season',()=>{
  for(const [,skill] of Jobs.disciplines){
    for(const season of ['spring','summer','autumn','winter']){
      const actor={uid:'worker',sk:{[skill]:105}};
      for(let tier=0;tier<Jobs.tiers.length;tier++){
        const job=Jobs.accept(Jobs.fresh(),actor,skill,tier,1,0,{season,variant:'specialty'});
        assert.ok(job);
        assert.equal(job.escrow.wage,job.pay);
        for(let stage=0;stage<job.stages;stage++)assert.ok(Jobs.termsFor(job,stage).label);
        if(tier===0)assert.equal(Jobs.termsFor(job).kind,'issued');
      }
    }
  }
});

test('workshop goods orders ask for actual workshop outputs and use issued stock on a later stage',()=>{
  for(const [skill,[kind]] of Object.entries(Jobs.madeGoods)){
    const state=Jobs.fresh(), actor={uid:'maker',sk:{[skill]:25}};
    const job=Jobs.accept(state,actor,skill,1,1,0,{season:'spring',variant:'delivery'});
    assert.equal(Jobs.termsFor(job).kind,kind);
    assert.equal(Jobs.observe(state,actor.uid,{kind:'crop',id:'wrong'}),false);
    assert.ok(Jobs.observe(state,actor.uid,{kind,id:'product',payload:'equipment-id'}));
    Jobs.credit(state,actor.uid,600000);
    assert.ok(Jobs.settle(state,actor.uid,job.id,0,1,600000,{id:'product'}));
    assert.equal(Jobs.termsFor(job).kind,'issued');
  }
});

test('regional employer reservations and replenishment cannot be reset by extra accepts or seasons',()=>{
  const state=Jobs.fresh();
  const first=Jobs.accept(state,{uid:'a',sk:{smith:105}},'smith',5,1,0,{season:'summer'});
  const second=Jobs.accept(state,{uid:'b',sk:{smith:105}},'smith',5,1,0,{season:'winter'});
  assert.ok(first&&second);
  assert.equal(Jobs.accept(state,{uid:'c',sk:{smith:105}},'smith',5,1,0,{season:'spring'}),null);
  Jobs.credit(state,'a',1000000);
  Jobs.credit(state,'b',1000000);
  assert.ok(Jobs.settle(state,'a',first.id,0,1,1000000,{kind:'issued'}));
  assert.equal(Jobs.settle(state,'b',second.id,0,1,1000000,{kind:'issued'}),null);
  assert.ok(Jobs.settle(state,'b',second.id,0,1,1440000,{kind:'issued'}));
  assert.ok(Jobs.cancel(state,'a',first.id));
  assert.ok(Jobs.accept(state,{uid:'c',sk:{smith:105}},'smith',5,1,1440000,{season:'spring'}));
});

test('a second of confirmed walking pays the same on fast and slow screens',()=>{
  for (const hz of [5,10,30,60,120]) {
    const dt=1/hz, simulated=Math.min(dt,.05);
    assert.ok(Math.abs(hz*Jobs.travelTime(dt,simulated,simulated)-1)<1e-9);
  }
  assert.equal(Jobs.travelTime(.2,.1,.05),.1);
  assert.equal(Jobs.travelTime(.2,.1,0),0);
  assert.equal(Jobs.travelTime(.5,.1,.1),0);
  assert.equal(Jobs.travelTime(5,.05,.05),0);
  assert.equal(Jobs.travelTime(.4,.05,.05),.25);
});
test('blocked and numerically sliding frames earn zero career walking time',()=>{
  assert.equal(Jobs.walkingSeconds(0,0,.02),0);
  assert.equal(Jobs.walkingSeconds(0,.00037,.05),0);
  assert.equal(Jobs.walkingSeconds(0,.00037,.001),0);
  assert.equal(Jobs.walkingSeconds(.0022,0,.001),.001);
  assert.equal(Jobs.walkingSeconds(.04,.01,.02),.02);
  assert.equal(Jobs.walkingSeconds(2,0,.02),0);
});

test('delivery allowance is reserved at acceptance and only enters cash on verified delivery',()=>{
  const state=Jobs.fresh(), actor={uid:'maker',sk:{smith:95}};
  const options={season:'winter',variant:'delivery'};
  const preview=Jobs.offer('smith',4,7,options);
  const job=Jobs.accept(state,actor,'smith',4,7,0,options);
  assert.equal(job.pay,preview.pay);
  assert.equal(job.escrow.wage,preview.pay);
  assert.ok(preview.pay>preview.basePay);
  Jobs.credit(state,actor.uid,Jobs.required(job));
  const tender=Jobs.stagePay(job);
  assert.equal(Jobs.settle(state,actor.uid,job.id,0,7,0,{id:'missing'}),null);
  assert.equal(job.escrow.wage,preview.pay);
  assert.ok(Jobs.observe(state,actor.uid,{id:'forge-17',kind:'gear',payload:'gear-17',region:7}));
  const paid=Jobs.settle(state,actor.uid,job.id,0,7,0,{id:'forge-17'});
  assert.equal(paid.amount,tender);
  assert.equal(job.escrow.wage,preview.pay-tender);
  assert.equal(Jobs.settle(state,actor.uid,job.id,0,7,0,{id:'forge-17'}),null);
});

test('a seasonal substitution keeps base wages and releases only the unused delivery reimbursement',()=>{
  const state=Jobs.fresh(), actor={uid:'angler',sk:{fishing:95}};
  const job=Jobs.accept(state,actor,'fishing',4,1,0,{season:'summer',variant:'specialty'});
  assert.equal(Jobs.termsFor(job).kind,'fish');
  const pay=Jobs.stagePay(job), allowed=job.allowances[0], reserved=job.escrow.wage;
  assert.ok(allowed>0);
  assert.ok(Jobs.substitute(job,'winter'));
  assert.equal(Jobs.stagePay(job),pay-allowed);
  assert.equal(job.escrow.wage,reserved-allowed);
  assert.equal(job.escrow.stock.twine,7);
  assert.equal(Jobs.substitute(job,'winter'),false);
});

test('an issued stage cannot burn the next stage supplies and rest cannot unlock a wage',()=>{
  const state=Jobs.fresh(), actor={uid:'smith',sk:{smith:95}};
  const job=Jobs.accept(state,actor,'smith',4,1,0,{season:'spring',variant:'public'});
  assert.equal(job.escrow.stock.iron,7);
  const later=job.escrow.stageStock[1];
  assert.equal(Jobs.canWork(state,job,12*60000),false);
  Jobs.credit(state,actor.uid,Jobs.required(job));
  for(let miss=0;miss<5;miss++)assert.ok(Jobs.spendStock(job,false));
  assert.equal(job.escrow.stock.iron,2);
  assert.equal(job.escrow.stageStock[1],later);
  assert.equal(job.paid,0);
  assert.ok(Jobs.settle(state,actor.uid,job.id,0,1,12*60000,{kind:'issued'}));
  assert.equal(job.escrow.stock.iron,later);
});

test('active produce buying scales units under a fixed budget without resetting its seasonal ledger',()=>{
  const base={buyer:'produce:4',product:'crop:carrot',time:0,budget:Markets.directProduceBudget,
    max:Markets.produceLimit('crop:carrot','vegetables',6),base:6,group:'vegetables'};
  assert.equal(Markets.produceLimit('crop:oats','grain',9),5);
  assert.equal(base.max,16);
  const state=Markets.fresh(), spring={...base,calendar:{season:'spring',day:5}};
  const offer=Markets.quote(state,spring);
  assert.ok(Markets.charge(state,spring,offer.max,offer));
  const winter={...base,calendar:{season:'winter',day:5}};
  assert.equal(Markets.quote(state,winter).max,0);
  assert.ok(Markets.quote(state,{...winter,time:720000}).max>0);
});

test('registered paid work accepts public and workshop goods subjects with the quoted variant',()=>{
  assert.deepEqual(Jobs.menuChoice('smith-1-delivery'),{skill:'smith',tier:1,variant:'delivery'});
  assert.deepEqual(Jobs.menuChoice('farming-4-public'),{skill:'farming',tier:4,variant:'public'});
  assert.deepEqual(Jobs.menuChoice('fishing-0'),{skill:'fishing',tier:0,variant:'specialty'});
  assert.equal(Jobs.menuChoice('taming-1-delivery'),null);
});
