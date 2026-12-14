const assert = require('node:assert/strict');
const {test} = require('node:test');
const Inventory = require('../src/profession_inventory');
const Journal = require('../src/field_journal');

function setup(uid='casey') {
  return {actor:{uid,gold:1000,inv:[],farmGoods:{},tonics:0},worldId:0,farm:{books:{}},now:10};
}
const apply = (c,intent) => Inventory.apply(c,Inventory.quote(c,intent));
const starter = (c,kitId='fishing') => apply(c,{kind:'grant',kitId,
  tool:{id:kitId+'-starter',kitId,group:'tools'}});
const model = (c,id='fishing') => Inventory.view(c.actor,c.worldId,id);
const stock = (c,items) => c.actor.fishingRecords = {v:1,owner:c.actor.uid,
  worlds:{0:{sequence:8,stock:Object.fromEntries(items.map(item=>[item.catchId,item]))}}};

test('corpse recovery restores worn gear to a vacant slot and leaves replacement gear equipped', () => {
  for (const replacement of [false,true]) {
    const c = setup();
    const sword = {id:'lost',slot:'weapon',was:'weapon'};
    const spare = {id:'spare',slot:'feet'};
    const body = c.actor.remains = {until:100,loot:{items:[sword,spare]}};
    const dropped = Inventory.dropCarried(c,body);
    if (replacement) {
      c.actor.inv.push({id:'new',slot:'weapon'});
      c.actor.eq = {weapon:'new'};
    }
    for (const entry of [...dropped.entries].reverse()) {
      const claim = {body,bodyId:dropped.id,entryId:entry.id};
      assert.equal(Inventory.recover(c,claim).ok,true);
      assert.equal(Inventory.recover(c,claim).ok,false);
    }
    assert.deepEqual(c.actor.eq,{weapon:replacement?'new':'lost'});
    assert.deepEqual(c.actor.inv.filter(item => item.id === sword.id),[{id:'lost',slot:'weapon'}]);
    assert.equal(c.actor.inv.filter(item => item.id === spare.id).length,1);
  }
});

test('views are read-only and starter kits and tier purchases settle once', () => {
  const c = setup();
  const before = structuredClone(c.actor);
  assert.equal(model(c).tier,0);
  assert.deepEqual(c.actor,before);
  const claim = Inventory.quote(c,{kind:'grant',kitId:'fishing'});
  assert.equal(Inventory.apply(c,claim).ok,true);
  assert.equal(Inventory.apply(c,claim).reason,'stale');
  assert.equal(starter(c).reason,'grant');
  assert.deepEqual(model(c).used,{tools:1,supplies:2,catches:0});
  Inventory.select(c,'fishing','pole',{store:'tools',id:'starter-pole'});
  assert.equal(apply(c,{kind:'upgrade',kitId:'fishing',tier:2}).ok,true);
  assert.equal(c.actor.gold,250);
  assert.equal(model(c).selection.pole.id,'starter-pole');
  assert.deepEqual(model(c).limits,{tools:2,supplies:8,catches:30});
  assert.equal(apply(c,{kind:'upgrade',kitId:'fishing',tier:3}).reason,'funds');
  assert.equal(Inventory.resolve({...c,worldId:1},model(c).selection.pole),null);
  assert.equal(Inventory.resolve(setup('other'),model(c).selection.pole),null);
});

test('field goods have one stack even when selected in kits with full tackle slots', () => {
  const c = setup();
  starter(c);
  starter(c,'field');
  starter(c,'taming');
  const ref = {store:'farmGoods',id:'crop:oats'};
  assert.equal(apply(c,{kind:'add',ref,count:5}).ok,true);
  assert.equal(Inventory.view(c.actor,0,'taming',[ref]).rows.find(r=>r.ref.id===ref.id).count,5);
  Inventory.select(c,'fishing','bait',ref);
  Inventory.select(c,'taming','offering',ref);
  assert.equal(apply(c,{kind:'consume',ref,count:5}).ok,true);
  assert.equal(Inventory.resolve(c,ref),null);
  assert.deepEqual(model(c).selection,{});
  assert.deepEqual(model(c,'taming').selection,{});
});

test('book charges are exact, household-wide and rollback can retry a loose page binding', () => {
  const c = setup();
  const companion = {...setup('companion'),farm:c.farm};
  for (const [bookId,kitId] of [['fishing','fishing'],['plants','field'],['creatures','taming']]) {
    c.actor.gold = 99;
    assert.equal(apply(c,{kind:'book',bookId}).reason,'funds');
    assert.equal(c.actor.gold,99);
    c.actor.gold = 100;
    assert.equal(apply(c,{kind:'book',bookId}).ok,true);
    assert.equal(c.actor.gold,0);
    assert.equal(apply(companion,{kind:'book',bookId}).reason,'book');
    starter(c,kitId);
  }
  const page = Array.from({length:8},(_,i)=>Journal.dropLeaf(c.actor,i+1,0)).find(Boolean);
  assert.ok(page);
  assert.equal(Inventory.receivePage(c,{code:page}).ok,true);
  assert.equal(Inventory.receivePage(c,{code:page}).reason,'page');
  const kitId = {plants:'field',creatures:'taming',fishing:'fishing'}[Journal.leaf(page).book];
  const ref = {store:'fieldLeaves',id:page};
  const before = structuredClone(c.actor);
  assert.equal(Inventory.bindPage(c,kitId,ref).ok,true);
  c.actor = before;
  assert.equal(Inventory.resolve(c,ref).count,1);
  assert.equal(Inventory.bindPage(c,kitId,ref).ok,true);
  assert.equal(c.actor.fieldJournal.leaves[page],1);
  assert.equal(Inventory.resolve(c,ref),null);
});

test('death moves exact stock and pending payload while preserving external custody', () => {
  const c = setup();
  c.actor.gold = 0;
  for (const id of ['fishing','field','taming','alchemy','crafting']) starter(c,id);
  const catches = [
    {catchId:'catch-1',id:'test',massMg:321,quality:'silver',charter:{owner:'test'}},
    {catchId:'catch-2',id:'test',massMg:456,boatId:1},
    {catchId:'catch-3',id:'test',massMg:456,packedFor:'order'},
  ];
  stock(c,catches);
  Inventory.select(c,'fishing','pole',{store:'tools',id:'starter-pole'});
  c.actor.mats = {oak:4};
  c.actor.bank = {gold:55};
  c.actor.tonics = 2;
  let clears = 0;
  const pending = {catchId:'catch-8',id:'test',massMg:789};
  c.actor.fishingRecords.worlds[0].stock['catch-8'] = {...pending,pending:true};
  assert.equal(Inventory.resolve(c,{store:'catch',id:'catch-8'}),null);
  c.pendingCatch = {item:pending,clear:()=>++clears===1};
  c.actor.remains = {until:100};
  const body = c.actor.remains;
  const result = Inventory.dropCarried(c,body);
  assert.equal(result.ok,true);
  assert.equal(Inventory.dropCarried(c,body).reason,'body');
  assert.equal(clears,1);
  assert.deepEqual(Object.values(c.actor.fishingRecords.worlds[0].stock),catches.slice(1));
  assert.equal(c.actor.bank.gold,55);
  assert.equal(c.actor.tonics,0);
  assert.deepEqual(model(c).selection,{});
  c.actor = JSON.parse(JSON.stringify(c.actor));
  const restored = c.actor.remains;
  for (const entry of [...restored.profession.entries]) {
    assert.equal(Inventory.recover(c,{body:restored,bodyId:result.id,entryId:entry.id}).ok,true,entry.ref.id);
  }
  assert.deepEqual(c.actor.fishingRecords.worlds[0].stock['catch-1'],catches[0]);
  assert.deepEqual(c.actor.fishingRecords.worlds[0].stock['catch-8'],pending);
  assert.deepEqual(c.actor.mats,{oak:4});
  assert.equal(c.actor.tonics,2);
});

test('recovery keeps partial overflow and respects stale and expired bodies', () => {
  const c = setup();
  starter(c,'field');
  const ref = {store:'farmGoods',id:'crop:oats'};
  apply(c,{kind:'add',ref,count:70});
  function recover(id) {
    return Inventory.recover(c,{body:c.actor.remains,bodyId:id,entryId:entry.id});
  }
  c.actor.remains = {until:100};
  const dropped = Inventory.dropCarried(c,c.actor.remains);
  const entry = dropped.entries.find(e=>e.ref.id===ref.id);
  apply(c,{kind:'add',ref:{store:'farmGoods',id:'seed:oats'},count:50});
  assert.equal(recover(dropped.id+1).reason,'body');
  assert.equal(recover(dropped.id).taken,50);
  assert.equal(entry.count,20);
  assert.equal(recover(dropped.id).reason,'capacity');
  c.actor = JSON.parse(JSON.stringify(c.actor));
  apply(c,{kind:'consume',ref,count:50});
  assert.equal(recover(dropped.id).taken,20);
  c.now = 100;
  assert.equal(recover(dropped.id).reason,'body');
});

test('a full Bag leaves exact gear on the body and keeps a replacement equipped', () => {
  const c = setup();
  const old = {id:'old',slot:'weapon',name:'Old weapon',magic:{damage:2},ins:1};
  c.actor.remains = {until:100,loot:{items:[old]}};
  const dropped = Inventory.dropCarried(c,c.actor.remains);
  const gear = dropped.entries.find(entry=>entry.ref.id===old.id);
  c.actor.inv = Array.from({length:60},(_,i)=>({id:'replacement-'+i}));
  c.actor.eq = {weapon:'replacement-0'};
  const request = {body:c.actor.remains,bodyId:dropped.id,entryId:gear.id};
  assert.equal(Inventory.recover(c,request).reason,'capacity');
  assert.equal(gear.count,1);
  c.actor.inv.pop();
  assert.equal(Inventory.recover(c,request).ok,true);
  assert.deepEqual(c.actor.inv.at(-1),old);
  assert.equal(c.actor.eq.weapon,'replacement-0');
  assert.equal(Inventory.recover(c,request).reason,'quantity');
});
