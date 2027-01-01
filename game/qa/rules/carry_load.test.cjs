'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Inventory = require('../../src/profession_inventory');
const Load = require('../../src/carry_load');
const Loot = require('../../src/menu_activity_loot');
const axe = {id:'axe',slot:'weapon',name:'Broad Axe',v:3};
const where = {map:'floor:2',x:4,y:8};
const minute = 60000;
const fresh = (props={}) => {
  const actor = {uid:'test',carryVersion:1,inv:[],eq:{},...props};
  Inventory.normalize(actor,0);
  return actor;
};
const restore = data => JSON.parse(JSON.stringify(data));

test('load from the one physical copy of worn gear, selected supplies and measured fish',()=>{
  const actor=fresh({gold:100000,bank:{items:[axe]},inv:[axe],eq:{weapon:'axe'},bandages:4,
    food:{loaf:2},mats:{hide:3},farmGoods:{'seed:oats':3},furniture:{bed:1}});
  const c={actor,worldId:0};
  assert.ok(Inventory.apply(c,Inventory.quote(c,{kind:'grant',kitId:'fishing'})).ok);
  assert.ok(Inventory.select(c,'fishing','bait',{store:'farmGoods',id:'seed:oats'}).ok);
  const fish = {id:'fish-harbor-sprat',massMg:6000};
  const stock = Object.fromEntries([{}, {boatId:1}, {packedFor:'job'}, {pending:true}, {consignment:true}]
    .map((flags,i)=>['catch-'+(i+1),{catchId:'catch-'+(i+1), ...fish,...flags}]));
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{0:{stock}}};
  const before=structuredClone(actor);
  assert.equal(Load.stats(actor).kits.fishing.eligibleMg,6000);
  assert.equal(Load.stats(actor).mg,(1370+120+900+4200+18+36000+520+10+14+800000)*1000);
  assert.deepEqual(actor,before);
  assert.equal(Load.drop(actor,'inv:axe',1,where,0),false);
  assert.equal(Load.drop(actor,'farmGoods:seed:oats',3,where,0),true);
  assert.deepEqual(actor.professionInventory.kits.fishing.selection,{});
  assert.equal(Load.drop(actor,'catch:catch-1',1,where,0),true);
  const pile=Load.piles(actor,where.map,0)[0];
  assert.deepEqual(pile.items.map(i=>i.until),[10*minute,5*minute]);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,1,1),true);
  assert.deepEqual(stock['catch-1'],before.fishingRecords.worlds[0].stock['catch-1']);
});

test('continuous slowing, becoming immobile, lightening load and legacy relief',()=>{
  for(const lb of [0,79,80,85,87.5,90,95,100,105,110,115,119.5,120,170]) {
    const factor = Load.factor(Math.round(lb*453592.37));
    assert.ok(Math.abs(factor-(lb<=80?1:lb>=120?0:1-(lb-80)*.02))<.000001);
  }
  const actor=fresh({carryVersion:undefined,mats:{hide:40}});
  assert.equal(Load.stats(actor).factor,0);
  Load.migrate(actor);
  assert.ok(Load.relief(actor));
  assert.ok(Load.store(actor,'mats:hide',15));
  assert.equal(Load.stats(actor).factor,1);
  assert.equal(Load.relief(actor),false);
  const [bank]=Load.piles(actor,'bank',1e12);
  assert.ok(Load.take(actor,bank.id,bank.items[0].id,15,1e12));
  Load.migrate(actor);
  assert.equal(Load.store(actor,'mats:hide',1),false);
  assert.equal(Load.drop(actor,'mats:hide',2,where,1e12),true);
  assert.ok(Load.stats(actor).factor>0);
});

test('saved piles expire per original stack and reject wrong owner, world, count and replay',()=>{
  let actor=fresh({meat:8,tonics:3});
  assert.ok(Load.drop(actor,'meat:meat',3,where,0));
  assert.ok(Load.drop(actor,'meat:meat',4,where,minute));
  assert.ok(Load.drop(actor,'tonics:tonics',1,where,minute));
  actor=restore(actor);
  const [pile] = Load.piles(actor,where.map,minute);
  assert.deepEqual(pile.items.map(i=>i.until),[5*minute,6*minute,16*minute]);
  assert.deepEqual(Load.piles(actor,'floor:1',minute),[]);
  const before=structuredClone(actor);
  for(const changed of [{uid:'other'}, {professionInventory:{...actor.professionInventory,worldId:1}}]) {
    const foreign={...actor,...changed};
    assert.equal(Load.take(foreign,pile.id,pile.items[0].id,1,minute),false);
    Load.prune(foreign,30*minute);
  }
  for(const n of [-1,0,.5,5,Infinity])assert.equal(Load.take(actor,pile.id,pile.items[1].id,n,minute),false);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,5*minute),false);
  assert.deepEqual(actor,before);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,3,5*minute),true);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,3,5*minute),false);
  assert.equal(Load.take(actor,pile.id,pile.items[1].id,1,5*minute),false);
  assert.equal(actor.meat,4);
  Load.prune(actor,6*minute);
  assert.equal(Load.piles(actor,where.map,6*minute)[0].items.length,1);
  Load.prune(actor,16*minute);
  assert.deepEqual(Load.piles(actor,where.map,16*minute),[]);
  assert.ok(Load.drop(actor,'meat:meat',1,where,17*minute));
  assert.notEqual(Load.piles(actor,where.map,17*minute)[0].id,pile.id);
});

test('confirmed rare drops preserve identity, block duplicate recovery and protect quest items',()=>{
  const rare={...axe,rarity:'rare',stats:{bonus:3}};
  const actor=fresh({inv:[rare,{...axe,id:'blessed',bless:1},{...axe,id:'letter',quest:true}]});
  for(const id of ['axe','blessed','letter'])assert.equal(Load.drop(actor,'inv:'+id,1,where,0),false);
  assert.equal(Load.drop(actor,'inv:letter',1,where,0,true),false);
  assert.ok(Load.drop(actor,'inv:axe',1,where,0,true));
  const [pile]=Load.piles(actor,where.map,0);
  assert.equal(pile.items[0].until,60*minute);
  actor.inv.push(rare);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,0),false);
  actor.inv.pop();
  assert.ok(Load.take(actor,pile.id,pile.items[0].id,1,0));
  assert.deepEqual(actor.inv.at(-1),rare);
  assert.equal(Load.take(actor,pile.id,pile.items[0].id,1,0),false);
});

test('a chosen quantity moves exactly once and unclaimed goods retain their identities',()=>{
  assert.equal(Loot.changeCount(300,300,1),1);
  assert.equal(Loot.changeCount(1,300,-1),300);
  assert.equal(Loot.changeCount(1,1,1),null);
  assert.equal(Loot.changeCount(7,6,-1),null);
  for (const k of ['meat','hide','runes','sigils','gscr','bless']) {
    const source={[k]:7,items:[axe]};
    const result=Loot.split({k,n:7},source,3);
    assert.equal(result.remaining[k],4);
    assert.equal(result.grant[k],3);
    assert.equal(source[k],7);
    assert.equal(result.remaining.items[0],axe);
    assert.equal(Loot.split({k,n:7},result.remaining,1),null);
  }
  for (const [k,table] of [['dye','dyes'],['mat','mats'],['food','food'],['farm','farm']]) {
    const source={[table]:{a:5,b:2}},part={k,n:5,id:'a',t:'a'};
    for(const qty of [0,6,1.5,-1])assert.equal(Loot.split(part,source,qty),null);
    const partial=Loot.split(part,source,2);
    assert.deepEqual(partial.grant,{[table]:{a:2}});
    assert.deepEqual(partial.remaining,{[table]:{a:3,b:2}});
    const end=Loot.split({...part,n:3},partial.remaining,3);
    assert.deepEqual(end.remaining,{[table]:{b:2}});
    assert.deepEqual(source,{[table]:{a:5,b:2}});
  }
  let gold=0;
  for(let n=53;n>0;n--)gold+=Loot.split({k:'gold',n},{gold:n},1,1.18).grant.gold;
  assert.equal(gold,Math.round(53*1.18));
});

test('ground preview identifies the current stack without opening a leather bag or claiming other drops',()=>{
  const parts=[{count:3,label:'Raw meat',icon:'meat',weight:'1 lb',expiry:'4 min',brief:'Restores 15 HP'},
    {count:1,label:'Iron sword',icon:'sword'}];
  const input={ground:true,contextId:'test',parts,satchel:Loot.satchelFor({},parts),revision:'r',selected:0,quantity:2};
  const view=Loot.readLoot(input);
  assert.equal(view.satchel,undefined);
  assert.equal(view.preview.icon,'meat');
  assert.match(view.preview.label,/Raw meat/);
  assert.equal(view.title,'Raw meat');
  assert.equal(view.preview.brief,'Restores 15 HP');
  assert.deepEqual(view.actions.map(a=>a.id),['loot.less','loot.amount','loot.extra','loot.leave','loot.more']);
  assert.equal(view.actions[1].label,'Pick up 2');
  assert.equal(view.actions[1].target,0);
  assert.deepEqual(Loot.readLoot({...input,expired:true}).actions.map(a=>a.id),['loot.leave']);
  parts[0].taken=true;
  const only=Loot.readLoot({...input,selected:1,quantity:1});
  assert.deepEqual(only.actions.map(a=>a.label),['Pick up','Leave']);
  assert.equal(only.actions[0].target,1);
});

test('the satchel shows the selected quantity and the resulting weight, never a bulk claim',()=>{
  const parts=[{k:'meat',n:3,count:3,label:'Meat',detail:'74 / 80 lb',expiry:'4 min'}];
  const satchel=Loot.satchelFor({},parts);
  const input={contextId:'test',parts,satchel,revision:'r'};
  assert.deepEqual(Loot.readLoot(input).actions,[]);
  const selected=Loot.readLoot({...input,selected:0,quantity:2});
  assert.deepEqual(selected.actions.map(a=>a.id),['loot.less','loot.amount','loot.extra']);
  assert.equal(selected.actions[1].label,'Take 2');
  assert.equal(selected.message,'Meat ×2 · 4 min\n74 / 80 lb');
  assert.deepEqual(Loot.readLoot({...input,selected:0,quantity:2,expired:true}).actions,[]);
});
