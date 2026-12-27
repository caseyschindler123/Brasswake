'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const Worlds = require('../../src/character_worlds');
const Levels = require('../../src/character_levels');
const Housing = require(sourcePath('housing_furnishings'));
const Clock = require('../../src/world_calendar');
const Battle = require('../../src/battle_rules');
const Trade = require(sourcePath('menu_trade'));
const Inventory = require(sourcePath('inventory_presentation'));

test('all level costs, thresholds and ceilings match the approved progression schedule', () => {
  const {columns,rows} = require('./reference/approved-table.json');
  assert.equal(rows.length,70);
  assert.deepEqual(Levels.table.map(row=>columns.map(key=>row[key])),rows);
});

test('single-world imports keep slots, ownership and belongings through another save', () => {
  for (const v of [6,7,8]) {
    const slots = [{uid:'first',gold:41}, null, null, null, {uid:'last',gold:91}];
    const homes = [{id:'cottage',owner:'last',chest:[{id:'rod'}]}];
    const legacy = {v,cur:4,main:0,slots,homes};
    const loaded = Worlds.normalize(structuredClone(legacy));
    assert.deepEqual(loaded.slots, slots);
    assert.equal(loaded.cur,4);
    assert.equal(loaded.main,0);
    assert.equal(loaded.world,0);
    loaded.slots[4].gold++;
    const restored = Worlds.normalize(JSON.parse(JSON.stringify(loaded)));
    assert.equal(restored.slots[4].gold,92);
    assert.equal(restored.slots[0].gold,41);
    assert.deepEqual(restored.homes,homes);
    assert.ok(Worlds.select(restored,2));
    assert.ok(restored.slots.every(slot=>slot===null));
    assert.deepEqual(restored.homes,[]);
  }
});

test('household inventory rejects stale, equipped, oversized or duplicate transfers', () => {
  const sword = {id:'sword-1',name:'Brass sword'};
  const source = {inv:[sword],eq:{weapon:sword.id},pscr:[{id:'new'}],houseGoods:{desk:1}};
  const destination = {houseGoods:{chair:59},farmGoods:{'crop:oats':5}};
  const item = {store:'inv',key:sword.id};
  assert.equal(Housing.take(source,item,1),null);
  assert.equal(Housing.take(source,{store:'pscr',index:0,signature:'stale'},1),null);
  assert.deepEqual(source.pscr,[{id:'new'}]);
  source.eq = {};
  const payload = Housing.take(source,item,1);
  assert.equal(Housing.receive(destination,payload),true);
  assert.equal(Housing.receive(destination,payload),false);
  assert.deepEqual(destination.inv,[sword]);
  assert.deepEqual(source.inv,[]);
  const desk = {store:'houseGoods',key:'desk'};
  for (const n of [0,-1,1.5,2,NaN,Infinity]) assert.equal(Housing.take(source,desk,n),null);
  const last = Housing.take(source,desk,1);
  assert.deepEqual(source.houseGoods,{});
  assert.equal(Housing.receive(destination,last),true);
  assert.equal(Housing.receive(destination,last),false);
  assert.equal(Housing.receive(destination,{store:'farmGoods',key:'crop:oats',quantity:1},5),false);
  assert.equal(destination.houseGoods.desk,1);
  assert.equal(destination.farmGoods['crop:oats'],5);
  const deskItems = [{id:'cup',transform:{parent:'tray'}},{id:'tray',transform:{parent:'desk'}},
    {id:'desk',owner:'anne'},{id:'lamp',owner:'jo'}];
  assert.deepEqual(Housing.linked(deskItems,'desk').map(p=>p.id).sort(),['cup','desk','tray']);
  assert.equal(Housing.editableBy(deskItems[2],'jo'),false);
});

test('trade quotes reject unsafe numbers, duplicate lines, stale prices and changed buyers', async () => {
  const scope = {actor:'anne',world:1,session:1,vendor:'mill',direction:'buy',wallet:'gold',inventory:'pack',day:1,balance:27};
  const current = {...scope};
  const goods = {id:'oats',label:'Oats',max:20,price:5,enabled:true};
  const line = {id:'oats',quantity:2};
  for (const quantity of [0,-1,NaN,1.2,21,Infinity,Number.MAX_SAFE_INTEGER+1]) {
    assert.equal(Trade.quote(scope,[goods],[{...line,quantity}]).status,'rejected');
  }
  assert.equal(Trade.quote(scope,[goods],[line,line]).status,'rejected');
  assert.equal(Trade.quote({...scope,direction:'sell',balance:Number.MAX_SAFE_INTEGER},[goods],[line]).status,'rejected');
  assert.equal(Trade.quote(scope,[{...goods,priceDivisor:0}],[line]).status,'rejected');
  const trade = Trade.create({
    readContext:()=>current,
    listOffers:()=>[goods],
    commit:prepare=>({status:prepare().status==='quoted'?'committed':'rejected'})
  },scope);
  assert.equal(trade.change('max','oats').status,'updated');
  assert.equal(trade.snapshot().selected[0].quantity,5);
  goods.price = 4;
  assert.equal((await trade.submit()).status,'rejected');
  assert.equal(trade.change('review','oats').status,'updated');
  for (const key of ['actor','world','session','vendor','wallet','inventory','day']) {
    current[key] = 'changed';
    assert.equal((await trade.submit()).status,'rejected',key);
    current[key] = scope[key];
  }
  const paid = await trade.submit();
  assert.equal(paid.status,'committed');
  assert.equal(paid.receipt.balance,7);
  assert.equal((await trade.submit()).status,'rejected');
});

test('inventory markup retains the last unit, maximum selection, accessible reasons and row commands', () => {
  const command = {action:'transfer',data:{id:'key-2'}};
  const item = {name:'Key',quantity:2,rarity:'rare',command,actionLabel:'Take'};
  const grid = Inventory.slotGrid([item],{chest:true});
  assert.match(grid,/class="lb-grid"/);
  assert.match(grid,/class="lb-cell rar-rare"/);
  assert.match(grid,/data-a="transfer"/);
  assert.match(grid,/data-id="key-2"/);
  assert.match(grid,/×2/);
  const list = Inventory.compactList([{...item,quantity:1,quantityInput:{id:'qty',max:1}}]);
  assert.match(list,/class="good"/);
  assert.match(list,/inventory-quantity/);
  assert.match(list,/max="1"/);
  assert.match(list,/data-a="transfer"/);
  assert.match(Inventory.quantityChooser({max:9,value:9}),/value="9"/);
  const disabled = Inventory.merchantRows([{...item,disabled:true,reason:'Pack full'}]);
  assert.match(disabled,/aria-label="[^"]*Pack full"/);
  assert.match(disabled,/class="inventory-reason">Pack full</);
  assert.match(disabled,/ disabled/);
});

test('combat cycles, hit caps, shield training, ward and mana drain retain distinct effects', () => {
  assert.ok(Battle.enemyHit(15,50)>Battle.enemyHit(75,50));
  assert.equal(Battle.rankAccuracy(20,55,2),0);
  assert.equal(Battle.health(8,1,true),78);
  assert.equal(Battle.ward(0),.5);
  assert.equal(Battle.ward(120),.7);
  assert.equal(Battle.guard({shield:true,parrying:100,tactics:0}).physical,.65);
  assert.equal(Battle.guard({shield:false,parrying:100,tactics:0}).physical,.5);
  assert.equal(Battle.intent({role:'caster',circle:8},1).manaDrain,11);
  assert.equal(Battle.intent({role:'caster',circle:1},1).manaDrain,4);
  const cycle = ['attack','heavy-blow','guarded-strike'];
  for (let round=0;round<12;round++) assert.equal(Battle.intent({boss:true},round).id,cycle[round%3]);
});

test('stale sleep cannot rewind time, same-phase sleep advances, debt and year boundaries hold', () => {
  const calendar = Clock.fresh(101);
  const same = Clock.sleepPreview(calendar,'dawn');
  assert.ok(same.skipMs>80*Clock.MINUTE);
  const next = Clock.sleepPreview(calendar,'day');
  assert.equal(next.nextDebtMs,45*Clock.MINUTE);
  const start = calendar.elapsedMs;
  Clock.advance(calendar,1);
  assert.equal(Clock.sleepCommit(calendar,next),false);
  assert.equal(calendar.elapsedMs,start+1);
  assert.equal(Clock.sleepCommit(calendar,Clock.sleepPreview(calendar,'day')),true);
  Clock.advance(calendar,1000,500);
  assert.equal(calendar.sleepDebtMs,45*Clock.MINUTE-500);
  assert.equal(Clock.snapshot({elapsedMs:40*Clock.DAY-1}).year,1);
  assert.equal(Clock.snapshot({elapsedMs:40*Clock.DAY}).year,2);
});
