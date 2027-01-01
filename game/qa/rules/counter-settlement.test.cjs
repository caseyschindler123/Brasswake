'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const trade = require('../../src/economy/town_trade.js');
const poker = require('../../src/poker_session.js');
const actor = () => ({gold:40,bank:{gold:110},attr:{str:50},uid:'owner',inv:[{id:'axe'}]});
test('backpack offer freezes funding, character tier and Strength at the Provisioner',()=>{
  const a=actor(), offer=trade.backpack(a);
  assert.equal(offer.tier,1);
  assert.deepEqual([offer.payment.cash,offer.payment.bank],[40,110]);
  for (const change of [{gold:39},{gold:41},{uid:'other'},{attr:{str:30}},{bank:{gold:109}},{backpackTier:2}]){
    const other={...actor(),...change},before=structuredClone(other);
    assert.equal(trade.upgradePack(other,offer),false);
    assert.deepEqual(other,before);
  }
  assert.ok(trade.upgradePack(a,offer));
  assert.deepEqual([a.gold,a.bank.gold,a.backpackTier],[0,0,1]);
  assert.equal(trade.upgradePack(a,offer),false);
  a.bank.gold=3750;
  for(const tier of [2,3]) {
    assert.ok(trade.upgradePack(a,trade.backpack(a)));
    assert.equal(a.backpackTier,tier);
  }
  assert.equal(a.bank.gold,0);
  assert.equal(trade.backpack(a),null);
  assert.deepEqual(a.inv,[{id:'axe'}]);
});
test('bank-backed cash session refills, interruption and exit protect the exact remaining stack',()=>{
  const a=actor(), c={r:2,bb:2,stacks:[90],buy:100,h:{over:true},settled:true,source:'bank'};
  a.casino={r:2,stack:90};
  const before=structuredClone({a,c});
  assert.equal(poker.topUp(c,a,()=>false),false);
  assert.deepEqual({a,c},before);
  assert.ok(poker.topUp(c,a,()=>true));
  assert.deepEqual([a.gold,a.bank.gold,a.casino.stack,c.buy],[40,0,200,210]);
  assert.equal(poker.topUp(c,a,()=>true),false);
  const copy=structuredClone(a);
  assert.equal(poker.payOut(a,()=>false),false);
  assert.deepEqual(a,copy);
  assert.ok(poker.payOut(a,()=>true));
  assert.deepEqual([a.gold,a.bank.gold,a.casino],[40,200,null]);
  assert.equal(poker.payOut(a,()=>true),false);
  assert.ok(poker.payOut(copy));
  assert.deepEqual(a,copy);
  a.casino={r:2,stack:0};
  assert.ok(poker.payOut(a));
  assert.equal(a.bank.gold,200);
});
test('payout and funding policies cannot cross wallets or revive withdrawn quotes',()=>{
  const a=actor();
  assert.equal(poker.buyIn(a,2,100,'purse',()=>true),false);
  assert.equal(poker.buyIn(a,2,111,'bank',()=>true),false);
  assert.equal(poker.buyIn(a,2,100,'bank',()=>false),false);
  assert.deepEqual([a.gold,a.bank.gold],[40,110]);
  assert.ok(poker.buyIn(a,2,100,'bank',()=>true));
  assert.equal(poker.buyIn(a,2,10,'bank',()=>true),false);
  assert.deepEqual([a.gold,a.bank.gold,a.casino.stack],[40,10,100]);
  a.gold+=30;
  assert.ok(trade.bankProceeds(a,40,30));
  assert.deepEqual([a.gold,a.bank.gold],[40,40]);
  assert.equal(trade.bankProceeds(a,40,30),false);
});
test('personal quotes protect full item banks, short funds and unsafe settlement',()=>{
  const a=actor();
  a.bank.items=Array.from({length:60},(_,i)=>({id:String(i)}));
  const before=structuredClone(a);
  assert.equal(trade.pay(a,trade.payment(a,151)),false);
  assert.equal(trade.pay(a,{...trade.payment(a,150),bank:50}),false);
  assert.deepEqual(a,before);
  assert.ok(trade.pay(a,trade.payment(a,150)));
  assert.deepEqual([a.gold,a.bank.gold,a.bank.items],[0,0,before.bank.items]);
  a.bank.gold=Number.MAX_SAFE_INTEGER;
  a.casino={r:1,stack:1};
  assert.equal(poker.payOut(a),false);
  assert.equal(a.casino.stack,1);
  assert.equal(poker.buyIn(a,1,20,'farm',()=>true),false);
  assert.equal(trade.bankProceeds({...a,gold:1},0,1),false);
});
test('purse-only supplies deduct outgoing coin mass before checking Bag space',()=>{
  const a=actor(),goods=[{id:'ration',name:'Ration',price:5,parts:[{store:'food',key:'ration',n:1}]}];
  const rows=space=>trade.supplyRows(a,1,4,goods,space,{measureMg:()=>50000},8000);
  assert.equal(rows(9999)[0].max,0);
  assert.equal(rows(10000)[0].max,1);
  const order={lines:[{id:'ration',price:5,quantity:1}],balance:35};
  assert.equal(trade.supply(a,1,4,rows(10000),order,9999),false);
  assert.equal(trade.supply(a,1,4,rows(10000),order,10000),true);
  assert.equal(trade.supply(a,1,4,rows(10000),order,10000),false);
  assert.deepEqual([a.food.ration,a.gold,a.bank.gold],[1,35,110]);
});
test('kit counter applies the displayed split and allowance through the real inventory quote',()=>{
  const inventory=require('../../src/profession_inventory');
  const merchant=require('../../src/interface/profession_merchant_view');
  const a=actor(),context=()=>({actor:a,worldId:0}),kit=inventory.normalize(a,0);
  kit.kits.field={tier:1,selection:{}};
  const products=()=>merchant.fieldSupplyProducts({actor:a,worldId:0,inventory,context,trade,
    kits:{field:{name:'Field'},taming:{name:'Taming'}},field:{tools:{hoe:{id:'hoe'},crook:{id:'crook'}}},
    formatWeight:mg=>Math.round(mg/453592.37)+' lb'});
  const upgrade=products().find(product=>product.id==='field-tier-2'),quote=upgrade.quote();
  assert.deepEqual(quote.comparison[1],{label:'Weight allowance',current:'3 lb',candidate:'6 lb'});
  assert.equal(quote.payment.bank,110);
  a.bank.gold--;
  assert.equal(upgrade.apply(quote).status,'rejected');
  assert.deepEqual([a.gold,a.bank.gold,kit.kits.field.tier],[40,109,1]);
  a.bank.gold++;
  assert.equal(upgrade.apply(quote).status,'committed');
  assert.deepEqual([a.gold,a.bank.gold,kit.kits.field.tier],[0,0,2]);
  assert.equal(upgrade.apply(quote).status,'rejected');
});
