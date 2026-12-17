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

const bankRef = (c,store,id) => Inventory.listCarried(c).find(row => row.ref.store === store && row.ref.id === id).ref;
const take = (c,store,id,count=1) => Inventory.extract(c,bankRef(c,store,id),count);

test('Bank transfers mixed stacks and distinct items with exact identity and provenance', () => {
  const c = setup();
  c.actor.mats = { hide: 3 };
  c.actor.dyes = { blue: 2 };
  c.actor.houseGoods = { chair: 4 };
  c.actor.runes = 3;
  c.actor.prepared = 2;
  c.actor.deeds = [{uid:'home-deed',blueprint:'cottage'}];
  c.actor.pscr = [{id:'alchemy',cap:105},{id:'alchemy',cap:105},{id:'alchemy',cap:110}];
  c.actor.farmGoods = {'specimen:fungus-wavy-cap':2};
  const sword = {id:'blade',slot:'weapon',enchant:{type:'fire',level:2}};
  c.actor.inv = [sword,{id:'trophy',trophy:true}];
  c.actor.eq = {weapon:'blade'};
  assert.equal(take(c,'inv','blade').reason,'equipped');
  delete c.actor.eq.weapon;
  const before = structuredClone(c.actor);
  const current = Inventory.listCarried(c);
  assert.deepEqual(c.actor,before);
  const payloads = current.map(row => {
    const result = Inventory.extract(c,row.ref,row.count);
    assert.equal(result.ok,true,row.ref.store);
    return result.payload;
  });
  assert.deepEqual(Inventory.listCarried(c),[]);
  assert.equal(Inventory.restore(setup('someone-else'),payloads[0],1).reason,'context');
  assert.equal(Inventory.restore({...c,worldId:1},payloads[0],1).reason,'context');
  for (const payload of payloads) assert.equal(Inventory.restore(c,payload,payload.count).ok,true);
  assert.deepEqual(Inventory.listCarried(c),current);
  assert.deepEqual(c.actor.eq,{});
  assert.deepEqual(c.actor.inv[0],sword);
});

test('Bank reserves all packed kit contents and rejects an active pole or shared bait', () => {
  const c = setup();
  starter(c);
  starter(c,'taming');
  c.actor.farmGoods['crop:oats'] = 4;
  stock(c,[{catchId:'catch-8',id:'carp',place:'Wool Pier',caughtAt:4}]);
  Inventory.select(c,'fishing','pole',{store:'tools',id:'starter-pole'});
  Inventory.select(c,'fishing','bait',{store:'farmGoods',id:'crop:oats'});
  c.actor.eq = {weapon:'starter-rod'};
  assert.equal(take(c,'tools','starter-pole').reason,'equipped');
  assert.equal(take(c,'farmGoods','crop:oats').reason,'assigned');
  assert.equal(take(c,'kits','fishing').reason,'assigned');
  delete c.actor.eq.weapon;
  Inventory.select(c,'fishing','pole',null);
  Inventory.select(c,'fishing','bait',null);
  const result = take(c,'kits','fishing');
  assert.equal(result.ok,true);
  assert.equal(result.payload.bankSlots,5);
  assert.equal(result.payload.contents.length,4);
  assert.equal(result.payload.contents.find(row=>row.ref.store==='catch').item.place,'Wool Pier');
  assert.equal(c.actor.farmGoods['crop:oats'],4);
  assert.equal(model(c).banked,true);
  assert.equal(starter(c).reason,'grant');
  assert.equal(Inventory.restore(c,result.payload,1).ok,true);
  assert.equal(model(c).tier,1);
  assert.deepEqual(model(c).used,{tools:1,supplies:2,catches:1});
  assert.equal(Inventory.restore(c,result.payload,1).reason,'kit');
});

test('Bank returns respect live capacity, and a failed kit unpack leaves the draft intact', () => {
  const c = setup();
  starter(c,'field');
  c.actor.farmGoods = {'crop:oats':2};
  const packed = take(c,'kits','field').payload;
  c.actor.farmGoods = {'crop:peas':100};
  const full = structuredClone(c.actor);
  assert.equal(Inventory.restore(c,packed,1).reason,'capacity');
  assert.deepEqual(c.actor,full);
  c.actor.farmGoods = {'crop:peas':98};
  assert.equal(Inventory.restore(c,packed,1).ok,true);
  c.actor.inv = [{id:'gear'}];
  const gear = take(c,'inv','gear').payload;
  c.actor.inv = Array.from({length:60},(_,id)=>({id:'item-'+id}));
  assert.equal(Inventory.restore(c,gear,1).reason,'capacity');
  assert.equal(c.actor.inv.length,60);
  const gold = take(c,'gold','gold',10).payload;
  c.actor.gold = Number.MAX_SAFE_INTEGER - 9;
  assert.equal(Inventory.restore(c,gold,10).reason,'capacity');
  assert.equal(Inventory.restore(c,gold,9).ok,true);
  assert.equal(c.actor.gold,Number.MAX_SAFE_INTEGER);
});

test('a packed Field Satchel keeps loose pages unavailable and preserves learned pages on reload', () => {
  const c = setup();
  starter(c,'field');
  const [loose,learned] = [2,6].map(region=>Journal.dropLeaf(c.actor,region,0));
  assert.equal(Journal.collectLeaf(c.actor,loose),true);
  assert.equal(Journal.collectLeaf(c.actor,learned),true);
  assert.ok(Journal.readLeaf(c.actor,learned));
  const result = take(c,'kits','field');
  assert.equal(result.ok,true);
  assert.equal(result.payload.bankSlots,3);
  assert.ok(result.payload.contents.some(entry=>entry.ref.id===loose));
  c.actor = JSON.parse(JSON.stringify(c.actor));
  assert.deepEqual(Journal.leaves(c.actor).map(page=>[page.code,page.read]),[[learned,true]]);
  assert.equal(Journal.readLeaf(c.actor,loose),null);
  assert.equal(Journal.collectLeaf(c.actor,loose),false);
  assert.equal(Journal.dropLeaf(c.actor,2,0),null);
  assert.equal(Inventory.receivePage(c,{code:loose}).ok,false);
  assert.equal(Inventory.restore(c,result.payload,1).ok,true);
  assert.deepEqual(Journal.leaves(c.actor).map(page=>[page.code,page.read]),[[loose,false],[learned,true]]);
});

test('legacy rod cannot be equipped, migrated or reissued while in the bank', () => {
  const Reid = require('../src/reid_lessons');
  const c = setup();
  c.actor.fishingRod = {id:'starter-rod',equipped:true};
  c.actor.reidLessons = {v:1,fishing:true};
  Reid.migrateRod(c.actor);
  assert.equal(Reid.hasEquippedRod(c.actor),true);
  assert.equal(take(c,'fishingRod','starter-rod').reason,'equipped');
  delete c.actor.eq.weapon;
  const result = take(c,'fishingRod','starter-rod');
  assert.equal(result.ok,true);
  c.actor = JSON.parse(JSON.stringify(c.actor));
  c.actor.eq.weapon = 'starter-rod';
  Reid.migrateRod(c.actor);
  assert.equal(c.actor.eq.weapon,undefined);
  assert.equal(Reid.rodItem(c.actor),null);
  assert.equal(Reid.issueRod(c.actor),false);
  assert.equal(starter(c).reason,'grant');
  assert.equal(Reid.completed(c.actor,'fishing'),true);
  assert.equal(Inventory.restore(c,result.payload,1).ok,true);
  assert.equal(Reid.rodItem(c.actor).id,'starter-rod');
  assert.equal(Reid.hasEquippedRod(c.actor),false);
});

test('a stored regional map retains surveyed history and ownership but blocks travel after reload', () => {
  const Cartography = require('../src/cartography');
  const c = setup();
  const historical = {v:1,explored:'B',maps:{1:true},waypoint:{id:'town-1'}};
  c.actor.cartography = historical;
  const expected = Cartography.normalize(historical);
  const result = take(c,'regionalMap','1');
  assert.equal(result.ok,true);
  c.actor.cartography = Cartography.normalize(JSON.parse(JSON.stringify(historical)));
  assert.equal(Cartography.ownsMap(c.actor.cartography,1),true);
  assert.equal(Cartography.hasMap(c.actor.cartography,1),false);
  assert.equal(Cartography.quoteMap(c.actor.cartography,1,5000,1).reason,'owned');
  const town = {id:'town-1',kind:'town',r:1,x:320,y:930};
  const visit = {mode:'regional',region:1,surface:true};
  assert.equal(Cartography.canTravel(c.actor.cartography,town,visit),false);
  assert.equal(c.actor.cartography.explored,expected.explored);
  assert.deepEqual(c.actor.cartography.waypoint,expected.waypoint);
  assert.equal(Inventory.restore(c,result.payload,1).ok,true);
  assert.equal(Cartography.canTravel(c.actor.cartography,town,visit),true);
  assert.deepEqual(Cartography.normalize(c.actor.cartography),expected);
});

test('the world Atlas survives depositor deletion and is redeemable only once in its world', () => {
  const Worlds = require('../src/character_worlds');
  const account = Worlds.fresh();
  const c = {...setup(),world:account.worlds[0]};
  c.world.atlas = {owned:true,homeId:'installed'};
  assert.equal(Inventory.listCarried(c).some(row=>row.ref.store==='atlas'),false);
  c.world.atlas.homeId = null;
  c.world.slots[0] = {...c.actor,v:8};
  const response = take(c,'atlas','grand-atlas');
  assert.equal(response.ok,true);
  const {payload} = response;
  assert.equal(payload.ref.owner,undefined);
  assert.equal(c.world.atlas.bankedBy,c.actor.uid);
  c.world.atlas.bankEntry = {id:'atlas',worldId:0,count:1,slots:1,owner:c.actor.uid,payload};
  c.world.slots[0] = null;
  const restored = Worlds.normalize(JSON.parse(JSON.stringify(account)));
  const recipient = {...setup('survivor'),world:restored.worlds[0]};
  assert.deepEqual(recipient.world.atlas,c.world.atlas);
  assert.equal(Inventory.listCarried(recipient).some(row=>row.ref.store==='atlas'),false);
  assert.equal(Inventory.restore({...recipient,worldId:1,world:restored.worlds[1]},payload,1).reason,'context');
  assert.equal(Inventory.restore(recipient,payload,1).ok,true);
  delete recipient.world.atlas.bankEntry;
  assert.equal(Inventory.restore(recipient,payload,1).reason,'capacity');
  assert.deepEqual(recipient.world.atlas,{owned:true,homeId:null});
});
