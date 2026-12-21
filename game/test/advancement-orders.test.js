'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Orders = require('../src/advancement_orders');

test('an order requires new, distinct work and reconciliation before payment', () => {
  const state = Orders.fresh();
  const fisher = {uid:'net-keeper',sk:{fishing:95}};
  assert.equal(Orders.accept(state,'watershed',{uid:'new',sk:{fishing:94}},{},0),null);
  const active = Orders.accept(state,'watershed',fisher,{skill:'fishing',skillTier:2,levelTier:1},60000);
  assert.equal(Orders.recognize(state,fisher.uid,{id:'catch-1',kind:'fish',site:'a'},0),false);
  assert.equal(Orders.recognize(state,fisher.uid,{id:'catch-1',kind:'fish',site:'a'},720000),true);
  assert.equal(Orders.recognize(state,fisher.uid,{id:'catch-1',kind:'fish',site:'a'},750000),false);
  assert.equal(Orders.recognize(state,fisher.uid,{id:'catch-2',kind:'fish',site:'a'},900000),true);
  assert.equal(Orders.progress(active,1600000).ready,false);
  assert.equal(Orders.recognize(state,fisher.uid,{id:'catch-3',kind:'fish',site:'b'},1500000),true);
  assert.equal(Orders.progress(active,1600000).ready,false);
  assert.equal(Orders.progress(JSON.parse(JSON.stringify(active)),9600000).ready,false);
  assert.equal(Orders.credit(state,fisher.uid,'profession',24*60000),true);
  assert.equal(Orders.progress(active,1600000).ready,true);
  assert.equal(Orders.settle(state,fisher.uid,1600000,.226),null);
  active.review=true;
  assert.deepEqual(Orders.settle(state,fisher.uid,1600000,.226),{
    id:active.id,rank:8,reward:'level',target:active.target,payout:381
  });
  assert.equal(Orders.settle(state,fisher.uid,1600000,.226),null);
});

test('issued workshop supplies and products are restricted to the accepted order', () => {
  const state=Orders.fresh(), smith={uid:'smith-1',sk:{smith:95}};
  const active=Orders.accept(state,'fittings',smith,{skill:'smith'},0,8,.23,true);
  assert.equal(Orders.serviceOrder(state,smith.uid,'tonic','wrong-recipe',true,5),false);
  assert.equal(Orders.serviceOrder(state,smith.uid,'uncommon','attempt-1',false,10),true);
  assert.equal(active.sponsor.uncommon,21);
  assert.equal(Orders.serviceOrder(state,smith.uid,'uncommon','attempt-1',true,11),false);
  assert.equal(Orders.serviceOrder(state,smith.uid,'uncommon','attempt-2',true,12),true);
  assert.equal(Orders.serviceOrder(state,smith.uid,'uncommon','attempt-3',true,13),true);
  assert.deepEqual(active.escrow.map(item=>item.id),['attempt-2','attempt-3']);
  assert.equal(Orders.serviceOrder(state,smith.uid,'uncommon','attempt-4',true,14),false);
  Orders.credit(state,smith.uid,'profession',24*60000);
  active.review=true;
  assert.equal(Orders.settle(state,smith.uid,24*60000,.23).payout,375);
});

test('winter produce orders allow stored delivery against distinct fresh lots and keep old oats terms',()=>{
  const state=Orders.fresh(), actor={uid:'farmer',sk:{farming:95}};
  const legacy=Orders.accept(state,'granary',actor,{},0);
  assert.equal(Orders.goodsFor(legacy,key=>key==='crop:barley'?6:0),null);
  assert.deepEqual(Orders.goodsFor(legacy,key=>key==='crop:oats'?6:0),{'crop:oats':6});
  delete state.active.farmer;
  const order=Orders.accept(state,'granary',actor,{},0,8,.25,false,['barley','oats']);
  const stores={'crop:barley':4,'crop:oats':2};
  assert.deepEqual(Orders.goodsFor(order,key=>stores[key]),stores);
  Orders.credit(state,actor.uid,'profession',24*60000);
  assert.equal(Orders.progress(order,24*60000).ready,false);
  const barley={id:'winter-lot-1',kind:'crop',species:'barley',quantity:1,site:'cold-field'};
  assert.equal(Orders.recognize(state,actor.uid,{...barley,species:'pear'},180000),false);
  assert.equal(Orders.recognize(state,actor.uid,barley,180000),true);
  assert.equal(Orders.recognize(state,actor.uid,barley,180000),false);
  assert.equal(Orders.recognize(state,actor.uid,{...barley,id:'winter-lot-2',species:'oats'},200000),true);
  assert.equal(Orders.progress(order,24*60000).ready,true);

  const surveyor={uid:'surveyor',sk:{harvesting:95}};
  const survey=Orders.accept(state,'wetland',surveyor,{},0,8,.25,false,['oats']);
  for(let count=0;count<3;count++)assert(Orders.recognize(state,surveyor.uid,
    {id:'patch-'+count,kind:'field',species:'oats',quantity:1,site:'same-bank'},240000));
  Orders.credit(state,surveyor.uid,'profession',24*60000);
  assert.equal(Orders.progress(survey,24*60000).ready,false);
});

test('only a distinct successful lot advances the approved order credit', () => {
  for(const [id,skill,kind,minutes] of [
    ['granary','farming','crop',4],
    ['wetland','harvesting','field',2],
  ]){
    const state=Orders.fresh(), actor={uid:skill,sk:{[skill]:95}};
    const active=Orders.accept(state,id,actor,{},0);
    const outcome={id:'lot-1',kind,site:'site-1'};
    assert.equal(Orders.recognize(state,actor.uid,outcome,2100),true);
    assert.equal(Orders.recognize(state,actor.uid,outcome,2700000),false);
    assert.equal(active.work,minutes*60000);
    assert.equal(state.work.profession,minutes*60000);
    assert.equal(Orders.progress(JSON.parse(JSON.stringify(active)),2700000).remaining,(24-minutes)*60000);
  }
});
