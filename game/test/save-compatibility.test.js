const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '../..');
const key = 'brasswake.acct.v9';
const v9Release='1403f1828d5f14ad82438d8054791effbcf6ba45';
const v10Key='brasswake.acct.v10';
const priorCalendarReader='d3a72cc519f8686426fb26cef30fd2bcb0a3b850';
const priorFarmReader='c09035be9f4c3a13f8d723c7f01ea135224f447b';
const releases = [
  '3e4601a75be8f2a2fd460410e23c62cf54276bb8',
  'e6075e4d3a6c61bf7931a3fe5c6865ceb4e7c328',
];

function source(file, revision) {
  const relative = 'game/src/' + file + '.js';
  if (!revision) return fs.readFileSync(path.join(root, relative), 'utf8');
  return execFileSync('git', ['show', revision + ':' + relative], { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
}

function between(code, first, last) {
  const start = code.indexOf(first), end = code.indexOf(last, start + first.length);
  assert.ok(start >= 0 && end > start, 'Save regression could not locate the runtime source section');
  return code.slice(start, end);
}

// Execute the real save adapter and cartography timer without the UI, clock,
// or canvas. Earlier runtime functions come from immutable Git revisions.
function runtime(storage, revision=v9Release) {
  const v10=revision===null||revision===priorCalendarReader;
  const code = source('game', revision);
  const dependencies = ['geography', 'world_progress', 'cartography', 'progression',
    'prologue', 'character_worlds', 'dungeon_progress', 'interiors'];
  const modern=v10||revision===priorFarmReader||revision===v9Release;
  if (modern) dependencies.unshift('tallyport_plan','taming_catalog','farm','estates');
  if (v10||revision===v9Release) dependencies.unshift('regional_walks','regional_save');
  if(v10){
    dependencies.unshift('practice_boot','outdoor_ecology', 'reid_lessons', 'ilva_story', 'sql_mastery');
    dependencies.push('advancement_rewards','character_levels','learning_history','progression_reset','progression_snapshots');
    dependencies.splice(dependencies.indexOf('geography'),1);
    dependencies.unshift('world_atlas','geography');
    if (!revision) dependencies.unshift('pilgrimage_town_plan','pilgrimage_competition_grounds',
      'watershed_atlas','seasonal_surface','farm_seasons',
      'regional_markets','mushroom_effects','wild_forage','career_contracts');
    dependencies.push('legacy_fishing_water','world_expansion_fishing','world_expansion_save');
  }
  if (modern) dependencies.push('adventurers', 'equipment_rules', 'horse_catalog', 'mounts', 'character_profiles', 'techniques');
  const timers = new Map();
  let timerId = 0, itemId = 99;
  const quiet = () => {};
  const localStorage = {
    getItem: name => {
      if (storage.rejectReads && name === 'brasswake.acct.v10') throw new Error('Device storage unreadable');
      return storage.get(name) ?? null;
    },
    setItem: (name, value) => {
      if (storage.rejectWrites) throw new Error('Device storage unavailable');
      storage.set(name, value);
    },
  };
  let storageListener;
  const context = vm.createContext({
    ...(!revision ? {PilgrimageState:require('../src/pilgrimage_state'),
      PilgrimageCampaign:require('../src/pilgrimage_campaign'),PilgrimageCompetition:require('../src/pilgrimage_competition'),
      PilgrimageExpeditions:require('../src/pilgrimage_expeditions')} : {}),
    ...(!revision ? {registeredSession:{isStartOpen:()=>false},entry:null,queueMicrotask:quiet,
      tab:'world',livePaused:()=>false,ruralCalendar:()=>null,RuralCareers:{creditWalk:()=>0},F:null,
      renderTrackedHud:quiet, mountContext:()=>({})} : {}),
    ...(v10?{ProfessionInventory:require('../src/profession_inventory'), WorldCalendar:require('../src/world_calendar')} : {}),
    ...(modern?{Learning:require('../src/learning'), Content:require('../src/quests')}:{}),
    URL, location: {href:'https://example.test/Brasswake/index.html'},
    window: {localStorage,addEventListener(type,cb){if(type==='storage')storageListener=cb;}},
    localStorage,
    Scene: {
      inShip:()=>false,region:()=>1,inCave:()=>false,inDungeon:()=>false,inInterior:()=>false,
      venueState:quiet,venueGround:quiet,pos:()=>[10,10],
      cartographyAtlas: quiet,
      cartographyCatalogue: () => [],
      ownedBoatSites: () => [{id:'boat-dock:1',kind:'boatdock',name:'Tallyport boat seller',x:907,y:2130,r:1}],
    },
    document: { querySelectorAll: () => [] },
    $: () => null, boatActive: () => false, now: () => 1000, rid: () => ++itemId,
    region: quiet, esc: quiet, sheet: quiet, toast: quiet, render: quiet, closeSheet: quiet,
    surfaceBodies: quiet, fitPanel: quiet, title: quiet,
    dropMapErrand: quiet, teleportFromMap: quiet, boatSketch: quiet,
    resetTactics: quiet, CONCEAL: {}, Sneaking: { reveal: quiet },
    setTimeout(callback, delay) {
      timers.set(++timerId, { callback, delay });
      return timerId;
    },
    clearTimeout: id => timers.delete(id),
  });
  const sections = [
    ...dependencies.map(file => source(file, revision)),
    source('cartography_screen', revision),
    'let S, DG = null, sceneOwner = null, sceneUp = false, interiorSaveTimer = 0;',
    ...(v10 ? [between(code,'  const practiceStorage =','  const practiceBlockedActions')] : []),
    between(code, '  const fresh = ', '  function saveCode'),
    between(code, '  const CMap = CartographyScreen.create(', '\n  });') + '\n  });',
  ];
  if (modern) sections.push(between(code, '  function equipmentTree', '  const activePursuit'));
  if (v10) sections.push(between(code, '  const equipmentRequirement', '  function supportGains'));
  if (revision===null) sections.push(between(code,'  function saveRestoredScene(', '  function restoreAccountScene('));
  if (!revision) sections.push(
    between(code,'  let farmFraction=', '  function populateCaveForage('),
    between(code,"  window.addEventListener('storage'", "  document.addEventListener('visibilitychange'"),
    'const farmState=()=>A.worlds[A.world].farm ||= Farm.create();',
    'loadA();');
  sections.push(`globalThis.saveProbe = {
    fresh, account: CharacterWorlds.fresh,
    activateFixture(account) { A = account; loadCur(); },
    writeFixture(account) { A = account; loadCur(); save(); },
    writeRankedFixture(account) {
      A = account;
      loadCur();
      rankedBout = { owner:S, resources:{ hp:S.hp, mana:S.mana, stamina:S.stamina, bandages:S.bandages, tonics:S.tonics } };
      Object.assign(S, {hp:1, mana:0, stamina:0, bandages:0, tonics:0});
      try { save(); } finally { rankedBout = null; }
    },
    loadDevice() { A = loadA()||freshA(); loadCur(); },
    markStartingPosition() { CMap.restore(); CMap.moved(...Geography.towns[1]); },
    arrive(at) { CMap.restore(); CMap.moved(...at); return saveRestoredScene(false); },
    walk(at) { return CMap.moved(...at); },
    charterHome: () => CMap.charterHome(),
    waypoint: () => S.cartography?.waypoint?.id,
    save,
    ${!revision ? `staleDevice, commitDevice,
      tickFarm(ms) {
        const select=$;
        sceneOwner=S; sceneUp=true;
        $=()=>({hidden:true});
        try {farmTick(ms/1000);} finally {sceneUp=false; $=select;}
      },` : ''}
  };`);
  vm.runInContext(sections.join('\n'), context, { filename: (revision || 'working tree') + ':save-adapter' });
  return {
    ...context.saveProbe,
    observe(key,newValue,storageArea=localStorage){storageListener({key,newValue,storageArea});},
    pendingMapWrites: () => [...timers.values()].filter(t=>t.delay===1500).length,
    runStartingAutosave() {
      const pending = [...timers.values()].filter(timer => timer.delay === 1500);
      assert.equal(pending.length, 1, 'Published cartography must schedule its real boot autosave');
      pending[0].callback();
    },
  };
}

test('a successful full save resets the active farm checkpoint and a failed save leaves it due',()=>{
  for(const failed of [false,true]){
    const storage=new Map(), game=runtime(storage,null), account=game.account(), world=account.worlds[0];
    world.cur=world.main=0;
    world.slots[0]={...game.fresh(),name:'Winter Traveler',path:'warrior'};
    world.slots[1]={...game.fresh(),name:'Winter Partner',path:'warrior'};
    world.regionalMarkets=require('../src/regional_markets').fresh();
    game.writeFixture(account);
    game.tickFarm(4800);
    account.cur=1;
    game.activateFixture(account);
    storage.rejectWrites=failed;
    assert.equal(game.save(),!failed);
    storage.rejectWrites=false;
    const entry=storage.get(v10Key);
    game.tickFarm(200);
    if(!failed){
      assert.equal(JSON.parse(entry).worlds[0].farm.time,4800);
      assert.ok(storage.get(v10Key)===entry,'a completed switch must not be followed by the previous checkpoint');
      game.tickFarm(4600);
      assert.ok(storage.get(v10Key)===entry,'only 4800 ms since the account save');
      game.tickFarm(200);
    }
    const stored=JSON.parse(storage.get(v10Key));
    assert.equal(stored.rev,JSON.parse(entry).rev+(failed?2:1));
    assert.equal(stored.worlds[0].farm.time,failed?5000:9800);
    assert.equal(stored.worlds[0].cur,1);
  }
});

test('a delayed device event retires a conflicting same-revision writer even after its own bytes return',()=>{
  for(const kind of ['other save','deletion','clear']){
    const storage=new Map(), game=runtime(storage,null);
    game.writeFixture(game.account());
    const bytes=storage.get(v10Key);
    const other=JSON.stringify({...JSON.parse(bytes),differentOwner:true});
    game.observe(v10Key+'.cloud',other);
    game.observe(v10Key,other,{});
    assert.equal(game.staleDevice(),false,'unrelated keys and session storage do not change ownership');
    game.observe(kind==='clear'?null:v10Key,kind==='other save'?other:null);
    assert.equal(game.staleDevice(),true,'a late '+kind+' event still proves a conflict');
    assert.equal(game.save(),false);
    assert.equal(storage.get(v10Key),bytes,'never restore event bytes over a different save');
  }
});

test('restoring an undiscovered landing saves once, clears its timer and leaves movement deferred',()=>{
  const C=require('../src/cartography'), towns=require('../src/geography').towns;
  for(const pos of [towns[1],towns[2]]){
    const storage=new Map(), game=runtime(storage,null), account=game.account(), world=account.worlds[0];
    world.cur=world.main=0;
    world.slots[0]={...game.fresh(),name:'Arrival',path:'warrior',pos:towns[1],cartography:C.create()};
    game.activateFixture(account);
    assert.equal(game.arrive(pos),true);
    const first=storage.get(v10Key), actor=JSON.parse(first).worlds[0].slots[0];
    assert.ok(C.exploredAt(C.decode(actor.cartography.explored),...pos));
    assert.equal(game.pendingMapWrites(),0);
    game.arrive(pos);
    assert.equal(storage.get(v10Key),first,'a clean landing does not save again');
    assert.equal(game.pendingMapWrites(),0);
    assert.equal(game.walk(towns[4]),true);
    assert.equal(storage.get(v10Key),first,'ordinary discovery keeps its delay');
    game.runStartingAutosave();
    assert.notEqual(storage.get(v10Key),first);
  }
});

test('a rejected arrival write reports failure and cannot replace a sibling account',()=>{
  const storage=new Map(), game=runtime(storage,null), account=game.account(), world=account.worlds[0];
  const towns=require('../src/geography').towns;
  world.cur=world.main=0;
  world.slots[0]={...game.fresh(),name:'Arrival',path:'warrior'};
  game.writeFixture(account);
  const previous=storage.get(v10Key);
  storage.rejectWrites=true;
  assert.equal(game.arrive(towns[2]),false);
  assert.equal(storage.get(v10Key),previous);
  storage.rejectWrites=false;
  const sibling=JSON.parse(previous);
  sibling.rev++;
  sibling.worlds[0].slots[0].name='Second owner';
  const owned=JSON.stringify(sibling);
  storage.set(v10Key,owned);
  assert.equal(game.arrive(towns[3]),false);
  game.runStartingAutosave();
  assert.equal(storage.get(v10Key),owned);
});

test('the charter waypoint reports the real device write and rolls back a failed save',()=>{
  const storage=new Map(), game=runtime(storage,null), account=game.account(), world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]={...game.fresh(),name:'Tallyport angler',path:'crafter'};
  world.slots[0].cartography={...require('../src/cartography').create(),waypoint:{id:'town-2'}};
  game.writeFixture(account);
  storage.rejectWrites=true;
  assert.equal(game.charterHome(),false);
  assert.equal(game.waypoint(),'town-2');
  assert.equal(JSON.parse(storage.get(v10Key)).worlds[0].slots[0].cartography.waypoint.id,'town-2');
  storage.rejectWrites=false;
  assert.equal(game.charterHome(),true);
  assert.equal(JSON.parse(storage.get(v10Key)).worlds[0].slots[0].cartography.waypoint.id,'boat-dock:1');
});

test('an older household relocates both Tallyport characters exactly once across reloads', () => {
  const storage=new Map(), game=runtime(storage), account=game.account(), world=account.worlds[0];
  world.cur=world.main=0;
  for(const [i,pos] of [[0,[300,925]],[1,[342,918]]]){
    const slot=Object.assign(game.fresh(),{name:'Harbour resident '+i,path:'warrior',tut:3,pos});
    delete slot.tallyportLayout;
    world.slots[i]=slot;
  }
  game.writeFixture(account);
  const saved=()=>JSON.parse(storage.get(key));
  const positions=()=>saved().worlds[0].slots.slice(0,2).map(slot=>[slot.tallyportLayout,slot.pos]);
  assert.deepEqual(positions(),[[1,[302,925]],[1,[341,938]]]);
  runtime(storage).writeFixture(saved());
  assert.deepEqual(positions(),[[1,[302,925]],[1,[341,938]]]);
});

test('all five town positions migrate after expansion and survive a failed write and reload', () => {
  const CharacterLevels = require('../src/character_levels');
  const storage = new Map(), game = runtime(storage, null);
  const account = game.account(), world = account.worlds[0];
  world.cur = world.main = 0;
  const positions = [[330,923],[1004,2104],[964,741],[1021,2070],[1004,2104]];
  for (const [i,pos] of positions.entries()) {
    world.slots[i] = {...game.fresh(),...CharacterLevels.newProgression('warrior'),
      name:'Resident '+i,region:i===2?8:1,path:'warrior',tut:3,pos};
    if (i < 4) world.slots[i].regionalLayout = 1;
  }
  world.slots[0].wv = 3;
  world.slots[1].interior = {v:1,id:'dojo-1',r:1,f:1,x:3,y:2,back:[1004,2104]};
  const before = JSON.stringify(account);
  storage.set(v10Key,before);
  storage.rejectWrites = true;
  game.loadDevice();
  assert.equal(game.staleDevice(),false,'the writer still owns the pre-migration snapshot');
  assert.equal(game.save(),false);
  assert.equal(storage.get(v10Key),before);
  storage.rejectWrites = false;
  for (let attempt=0;attempt<2;attempt++) {
    const reader = runtime(storage,null);
    reader.loadDevice();
    assert.equal(reader.save(),true);
    const slots = JSON.parse(storage.get(v10Key)).worlds[0].slots;
    assert.deepEqual(slots.map(s=>s.uid),Array.from(world.slots,s=>s.uid));
    assert.deepEqual(slots.map(s=>s.pos),[[1004,2104],[1008,2105],[862,753],[1025,2084],[1004,2104]]);
    assert.deepEqual(slots.map(s=>s.regionalLayout),[2,2,2,2,2]);
    assert.deepEqual(slots[1].interior,{v:1,id:'dojo-1',r:1,f:1,x:3,y:2,back:[1008,2105]});
  }
});

test('the device save keeps a riverfront upper room across the layout change', () => {
  const storage = new Map(), game = runtime(storage, null);
  const account = game.account(), world = account.worlds[0];
  const tile = (x,y) => require('../src/geography').fromTownSurvey(1,x,y);
  world.cur = world.main = 0;
  world.slots[0] = {
    ...game.fresh(), name:'Tavern guest', path:'warrior', tut:3, tallyportLayout:1,
    pos:tile(330,953),
    interior:{v:1,id:'building-1-317-949-upper',r:1,f:1,x:1,y:4,back:tile(330,953)},
  };
  world.slots[1] = {
    ...game.fresh(), name:'Quay apprentice', path:'warrior', tut:3, tallyportLayout:1,
    pos:tile(334,938),
  };
  const [x,y] = tile(331,954);
  world.slots[2] = {
    ...game.fresh(), name:'River walker', path:'warrior', tut:3, tallyportLayout:1,
    pos:[x,y], remains:{x,y,r:1,loot:{gold:7},until:Date.now()+60000},
  };
  game.writeFixture(account);

  const read = () => JSON.parse(storage.get(v10Key)).worlds[0].slots.slice(0,3);
  const first = read();
  assert.deepEqual(first.map(slot=>[slot.tallyportLayout,slot.pos]), [
    [2,tile(332,955)], [2,tile(335,940)], [2,tile(332,955)]
  ]);
  assert.deepEqual([first[2].remains.x,first[2].remains.y],tile(332,955));
  assert.equal(first[2].remains.loot.gold,7);
  assert.deepEqual(first[0].interior, {
    v:1,id:'building-1-317-949-upper',r:1,f:1,x:1,y:4,back:tile(332,955),
  });
  const reopened = runtime(storage,null);
  reopened.loadDevice();
  reopened.save();
  assert.deepEqual(read().map(slot=>[slot.pos,slot.interior,slot.remains]),
    first.map(slot=>[slot.pos,slot.interior,slot.remains]));
});

test('a ranked attempt saves field resources and keeps previously earned ranks and dungeon finds', () => {
  const storage = new Map(), game = runtime(storage), account = game.account(), world = account.worlds[0];
  world.cur = world.main = 0;
  world.slots[0] = Object.assign(game.fresh(), {
    path:'warrior', tut:3, name:'Ranked traveler', hp:20, tonics:2, bandages:4,
    dj:{1:{ranked:true}}, huntFinds:{'hunt-1-keepsake':true},
  });
  game.writeRankedFixture(account);
  const saved = JSON.parse(storage.get(key)).worlds[0].slots[0];
  assert.equal(saved.hp,20);
  assert.equal(saved.bandages,4);
  assert.equal(saved.tonics,2);
  assert.deepEqual(saved.dj,{1:{ranked:true}});
  assert.deepEqual(saved.huntFinds,{'hunt-1-keepsake':true});
});

test('legacy paid trust reload preserves a named mount, cargo, retreat and a single pending owner',()=>{
  const storage=new Map(), adapter=runtime(storage), account=adapter.account();
  const world=account.worlds[0], other=account.worlds[1];
  world.cur=world.main=0;
  world.slots[0]={...adapter.fresh(),uid:'owner',name:'Ada',path:'crafter'};
  world.farm={v:1,serial:25,time:1000,gold:7,stable:{capacity:2,animals:{
    7:{species:'pony',name:'Fern',cargo:{'crop:oats':2},rider:null},
  }},discoveries:{pony:true},books:{creatures:true},sightings:{
    hart:{life:14,pos:[500,700],attempt:{owner:'owner',step:1,trust:2}},
    elk:{life:25,pos:[100,900],retreat:122000},
  }};
  adapter.writeFixture(account);adapter.loadDevice();adapter.save();
  const saved=JSON.parse(storage.get(key));
  const farm=saved.worlds[0].farm;
  assert.equal(farm.stable.animals[7].name,'Fern');
  assert.equal(farm.stable.animals[7].cargo['crop:oats'],2);
  assert.deepEqual(farm.sightings.hart.attempt,{v:1,owner:'owner',step:1,rev:1,tamed:66,patience:100,plate:null});
  assert.equal(farm.sightings.hart.life,14);
  assert.equal(farm.sightings.elk.retreat,122000);
  assert.equal(farm.discoveries.pony,true);
  assert.equal(farm.books.creatures,true);
  assert.equal(saved.worlds[1].farm,other.farm);
});

function currentSave() {
  const storage = new Map(), game = runtime(storage), account = game.account();
  account.world = 1;
  for (const [worldIndex, slotIndex] of [[0, 1], [1, 3]]) {
    const world = account.worlds[worldIndex], rider = game.fresh(), sword = 'sword-' + worldIndex;
    world.cur = world.main = slotIndex;
    world.slots[slotIndex] = Object.assign(rider, {
      name: 'Rider ' + worldIndex, path: 'warrior', tut: 3, g: 'done',
      horse: { owned: true, mounted: false },
      app: { body: 0, build:worldIndex===0?2:1,skin: 2, hair: 2, hc: 1, beard: 3, headStyle: 'm-moustache', hairstyle: worldIndex===0?'short':'shoulder' },
      bank: { gold: 1432 + worldIndex, items: [{ id: 'bank-keepsake-' + worldIndex }] },
      inv: [{ id: sword, slot: 'weapon', w: 'swords', name: 'Iron short sword',
        tier: 2, rarity: 'common', stats: { dmg: 27 } }],
      eq: { weapon: sword }, done: { storyMilestone: true }, boss: { 1: 1 },
      techniques:{v:1,legacyMigrated:true,learned:{'swords.cross-cut':true},equipped:[null,'swords.cross-cut',null,null],dojo:{1:true},supply:'draught'},
    });
    world.codex['world-keepsake-' + worldIndex] = 1;
    world.learning={v:1,rev:7+worldIndex,introduced:{select:true,sort:true},evidence:{},ready:{},recent:[]};
  }
  game.writeFixture(account);
  const stored = JSON.parse(storage.get(key));
  assert.equal(stored.v, 9);
  assert.equal(stored.world, 1);
  assert.deepEqual(stored.worlds.map(world => world.cur), [1, 3, -1]);
  for (const [index, world] of stored.worlds.slice(0, 2).entries()) {
    const rider = world.slots[world.cur];
    assert.equal(rider.v, 8);
    assert.match(rider.uid, /\S/);
    assert.equal(rider.name, 'Rider ' + index);
    assert.equal(rider.bank.gold, 1432 + index);
    assert.equal(rider.done.storyMilestone, true);
    assert.deepEqual(rider.horse, { owned: true, mounted: false });
    assert.equal(rider.app.headStyle, 'm-moustache');
    assert.equal(rider.app.build,index===0?2:1);
    assert.equal(rider.app.hairstyle,index===0?'short':'shoulder');
    assert.equal(rider.inv[0].equipment.v, 1);
    assert.equal(rider.inv[0].stats.dmg, 27);
  }
  return stored;
}

function persistentData(account) {
  return account.worlds.map(({cur, main, codex, slots}) => ({
    cur, main, codex,
    slots: slots.map(rider => {
      if (!rider) return null;
      const { v, uid, name, path, horse, app, bank, inv, eq, done, boss, techniques } = rider;
      return { v, uid, name, path, horse, app, bank, inv, eq, done, boss, techniques };
    }),
  }));
}

for (const release of releases) {
  test(`older reader ${release.slice(0, 7)} keeps both worlds through boot autosave`, () => {
    const written = currentSave(), storage = new Map([[key, JSON.stringify(written)]]);
    const old = runtime(storage, release);
    old.loadDevice();
    old.markStartingPosition();
    old.runStartingAutosave();
    const storedAgain = JSON.parse(storage.get(key));
    assert.ok(storedAgain.rev > written.rev, 'The old client must actually rewrite the same key');
    assert.equal(storedAgain.v, 9);
    assert.equal(storedAgain.world, 1);
    assert.deepEqual(persistentData(storedAgain), persistentData(written));
    for(let index=0;index<2;index++)assert.deepEqual(storedAgain.worlds[index].slots[storedAgain.worlds[index].cur].learningSnapshot,written.worlds[index].learning,'The real older writer preserves the character mirror');
    const current=runtime(storage);current.loadDevice();current.save();
    const restored=JSON.parse(storage.get(key));
    for(let index=0;index<2;index++)assert.deepEqual(restored.worlds[index].learning,written.worlds[index].learning,'Final era-zero reader restores canonical world learning');
    assert.deepEqual(persistentData(restored),persistentData(written));
  });
}

test('candidate character v9 drafts normalize to compatible v8 without losing data', () => {
  const compatible = currentSave(), draft = JSON.parse(JSON.stringify(compatible));
  for (const world of draft.worlds) {
    for (const rider of world.slots) if (rider) rider.v = 9;
  }
  const storage = new Map([[key, JSON.stringify(draft)]]), game = runtime(storage);
  game.loadDevice();
  game.save();
  const normalized = JSON.parse(storage.get(key));
  assert.ok(normalized.rev > draft.rev);
  assert.equal(normalized.v, 9);
  assert.equal(normalized.world, draft.world);
  assert.deepEqual(persistentData(normalized), persistentData(compatible));
});

test('legacy dye discoveries convert once and the applied effects survive the save',()=>{
  const storage=new Map(), game=runtime(storage), account=game.account(), world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=Object.assign(game.fresh(),{
    path:'warrior',name:'Dyer',tut:3,
    dyeU:['ember','iri','ember','unknown'],app:{dye:'iri',wglow:'ember'}
  });
  game.writeFixture(account);
  const first=JSON.parse(storage.get(key)), slot=first.worlds[0].slots[0];
  assert.deepEqual(slot.dyes,{iri:1,ember:1});
  assert.equal(slot.dyeU,undefined);
  assert.equal(slot.app.dye,'iri');
  assert.equal(slot.app.wglow,'ember');
  delete slot.dyes.ember;
  game.writeFixture(first);
  assert.deepEqual(JSON.parse(storage.get(key)).worlds[0].slots[0].dyes,{iri:1});
});

test('a versionless save preserves a playable legacy home and its paid plot, chest and supplies',()=>{
  const storage=new Map(), runtimeV9=runtime(storage), account=runtimeV9.account();
  const world=account.worlds[0];
  world.cur=world.main=0;
  world.slots[0]=Object.assign(runtimeV9.fresh(),{path:'warrior',tut:3,name:'Longtime resident',bank:{gold:71,items:[]},horse:{owned:true}});
  world.homes=[{id:'restored-cottage',shape:0,mat:2,region:1,r:1,w:3,h:2,x:181,y:912,garden:1,chest:[{id:'old-keepsake',slot:'cloak'}]}];
  runtimeV9.writeFixture(account);
  const fromOldReader=JSON.parse(storage.get(key));
  const Farm=require('../src/farm');
  const savedWorld=fromOldReader.worlds[0];
  savedWorld.farm=Farm.create();
  savedWorld.farm.gold=8;
  savedWorld.farm.parcels['restored-cottage']={tiles:{'0,0':{id:Farm.tileId('restored-cottage','0,0'),soil:'rough',crop:null}},furrows:[]};
  delete savedWorld.estateVersion;
  savedWorld.slots[0].farmGoods={'seed:oats':2};
  const later=runtime(storage);
  later.writeFixture(fromOldReader);
  later.loadDevice();later.save();
  const result=JSON.parse(storage.get(key));
  assert.equal(result.worlds[0].farm.gold,8);
  assert.deepEqual(result.worlds[0].farm.parcels,savedWorld.farm.parcels);
  assert.equal(result.worlds[0].estateVersion,1);
  assert.deepEqual(result.worlds[0].slots[0].farmGoods,{'seed:oats':2});
  assert.equal(result.worlds[0].slots[0].bank.gold,71);
  assert.equal(result.worlds[0].slots[0].horse.owned,true);
  assert.deepEqual(result.worlds[0].homes,savedWorld.homes);
  assert.equal(result.worlds[1].farm,undefined);
});

test('a farm-aware previous reader round trips paid land, stalls, crops and held taming',()=>{
  const storage=new Map(),current=runtime(storage),prior=runtime(storage,priorFarmReader),account=current.account();
  const world=account.worlds[0],Farm=require('../src/farm');
  world.cur=world.main=0;
  world.slots[0]=Object.assign(current.fresh(),{uid:'court',name:'Casey',path:'crafter',bank:{gold:123,items:[]},
    deeds:[{blueprint:'1-cottage'},{blueprint:'1-cottage'}],farmGoods:{'seed:oats':2}});
  const home='home-paid',tile=Farm.tileId(home,'6,6'),other=Farm.tileId(home,'6,7');
  world.homes=[{id:home,x:420,y:920,w:5,h:5,r:1,layout:2,blueprint:'1-cottage',
    land:['422,925','427,927','426,926','426,927'],gate:{from:'422,925',to:'422,926',side:2},
    stalls:{'stall-1':{id:'stall-1',x:425,y:922},'stall-2':{id:'stall-2',x:428,y:922}},chest:[{id:'heirloom'}]}];
  world.farm=Farm.create();
  Object.assign(world.farm,{gold:107,serial:20,parcels:{[home]:{
    tiles:{'6,6':{id:tile,soil:'tilled',crop:{id:'oats',life:11,elapsed:45,care:2}},
      '6,7':{id:other,soil:'clear',crop:null}},furrows:[[tile,other]],
  }},workers:{a:{paid:720000,tiles:[tile]}},sightings:{
    hart:{life:19,epoch:4,pos:[432,926],attempt:{v:1,owner:'court',step:1,rev:2,patience:87,tamed:34,plate:null,stall:'stall-2'}},
  }});
  world.farm.stable.capacity=1;
  Farm.recordStall(world.farm,'stall-1',home);
  Farm.recordStall(world.farm,'stall-2',home);
  world.farm.stable.animals.mount={species:'pony',name:'Fern',cargo:{'crop:oats':2},rider:'court',stall:'stall-1'};
  current.writeFixture(account);
  const before=JSON.parse(storage.get(key)).worlds[0];
  prior.loadDevice();prior.save();
  current.loadDevice();current.save();
  const after=JSON.parse(storage.get(key)).worlds[0];
  for(const field of ['homes','farm'])assert.deepEqual(after[field],before[field],field);
  assert.deepEqual(after.slots[0].deeds,before.slots[0].deeds);
  assert.deepEqual(after.slots[0].farmGoods,before.slots[0].farmGoods);
  assert.equal(after.slots[0].bank.gold,123);
  assert.equal(Farm.freeStalls(after.farm).length,0);
  assert.equal(after.farm.stable.capacity,3);
});

test('the real v10 device flow starts fresh and fences later v9 writes',()=>{
  const legacy=currentSave();
  const storage=new Map([[key,JSON.stringify(legacy)]]);
  const v10=runtime(storage,null);
  v10.loadDevice();
  assert.equal(storage.has(v10Key),false);
  assert.equal(v10.save(),true);
  const saved=JSON.parse(storage.get(v10Key));
  assert.equal(saved.v,10);
  assert.equal(saved.era,1);
  assert.ok(saved.worlds.every(world=>world.slots.every(slot=>slot===null)&&!world.homes.length));
  assert.equal(JSON.parse(storage.get(key)).rev,legacy.rev);
  saved.worlds[1].workbenchExample={name:'Current-era proof'};
  storage.set(v10Key,JSON.stringify(saved));
  storage.set(key,JSON.stringify({...legacy,rev:9000}));
  const reopened=runtime(storage,null);
  reopened.loadDevice();
  assert.equal(reopened.save(),true);
  const settled=JSON.parse(storage.get(v10Key));
  assert.ok(settled.worlds.every(world=>world.slots.every(slot=>slot===null)));
  assert.equal(settled.worlds[1].workbenchExample.name,'Current-era proof');
  assert.equal(JSON.parse(storage.get(key)).rev,9000);
});

test('the real v10 device flow retains a pending landing and its original owned hull',()=>{
  const FishingCast=require('../src/fishing_cast');
  const CharacterLevels=require('../src/character_levels');
  const storage=new Map(), game=runtime(storage,null), account=game.account(), world=account.worlds[0];
  world.cur=world.main=0;
  const sailor=world.slots[0]=Object.assign(game.fresh(),{uid:'fisher',name:'Fisher',path:'crafter'},
    CharacterLevels.newProgression('crafter'));
  const neighbor=world.slots[1]=Object.assign(game.fresh(),{uid:'neighbor',name:'Neighbor',path:'warrior'},
    CharacterLevels.newProgression('warrior'));
  sailor.boats={serial:42,active:41,fleet:[41,42].map(id=>({
    id,owner:sailor.uid,world:0,hull:'coastal-skiff',x:230,y:930,heading:0,dock:1,land:[231,930],
  }))};
  const at=Date.UTC(2026,11,8,12);
  const cast=FishingCast.reserve(sailor,0,{
    target:{x:232,y:930},patch:{id:'coastal-test',cell:[232,930],expires:at+12_000},
    context:{access:'boat',boatId:41,region:1,bodyId:'coast'},
    candidate:{kind:'bite',id:'fish-sand-goby',massMg:710},skill:25,difficulty:0,draw:0,
  },at,world);
  assert.ok(cast);
  assert.ok(FishingCast.activate(sailor,0,cast.id,at+5000));
  assert.equal(FishingCast.resolve(sailor,0,cast.id,{elapsed:500,now:at+5500}).status,'hooked');
  assert.equal(FishingCast.land(sailor,0,cast.id,{landed:true,now:at+12_000}).status,'landed');
  assert.ok(FishingCast.deferLanding(sailor,0,cast.id));
  sailor.boats.active=42;
  game.writeFixture(account);

  const reopened=runtime(storage,null);
  reopened.loadDevice();
  assert.equal(reopened.save(),true);
  const saved=JSON.parse(storage.get(v10Key)), restored=saved.worlds[0].slots[0];
  const pending=FishingCast.pendingLanding(restored,0);
  assert.deepEqual(pending.destination,{access:'boat',owner:sailor.uid,world:0,boatId:41});
  assert.equal(pending.massMg,710);
  assert.equal(restored.boats.active,42);
  assert.equal(saved.worlds[0].slots[1].uid,neighbor.uid);
  assert.equal(saved.worlds[0].slots[1].fishingCast,undefined);
  assert.equal(FishingCast.pendingLanding(restored,1),null);
  assert.equal(FishingCast.resolvePendingLanding(restored,0,cast.id,'released').castId,cast.id);
  reopened.writeFixture(saved);

  const final=runtime(storage,null);
  final.loadDevice();
  assert.equal(final.save(),true);
  const resolved=JSON.parse(storage.get(v10Key)).worlds[0].slots[0];
  assert.deepEqual(resolved.fishingCast.last.cargoDisposition,{catch:'released'});
  assert.equal(FishingCast.pendingLanding(resolved,0),null);
  assert.equal(FishingCast.resolvePendingLanding(resolved,0,cast.id,'kept'),null);
});

test('the previous v10 reader can save and return a world calendar without dropping it', () => {
  const storage = new Map(), current = runtime(storage, null), previous = runtime(storage, priorCalendarReader);
  const account = current.account();
  for (const [index, world] of account.worlds.entries()) {
    world.calendar.elapsedMs += 2000000 * index;
    world.calendar.seed = index + 100;
    world.calendar.sleepDebtMs = 450000 * index;
    world.calendar.lastSleepDay = index ? 0 : null;
    world.calendar.claimed['winter-transition'] = 120;
  }
  const calendars = JSON.parse(JSON.stringify(account.worlds.map(world => world.calendar)));
  current.writeFixture(account);
  previous.loadDevice();
  assert.equal(previous.save(), true);
  current.loadDevice();
  assert.equal(current.save(), true);
  assert.deepEqual(JSON.parse(storage.get(v10Key)).worlds.map(world => world.calendar), calendars);
});

test('a failed initial read never grants this document permission to write the primary save', () => {
  const storage=new Map();
  const account=runtime(storage,null).account();
  const original=JSON.stringify(account);
  storage.set(v10Key,original);
  storage.set(v10Key+'.before-update','retain exact history bytes');
  storage.rejectReads=true;
  const game=runtime(storage,null);
  assert.equal(game.save(),false);
  storage.rejectReads=false;
  assert.equal(game.staleDevice(),true);
  assert.throws(()=>game.commitDevice(JSON.stringify({...account,rev:90})),/cannot read device storage/);
  assert.equal(storage.get(v10Key),original);
  assert.equal(storage.get(v10Key+'.before-update'),'retain exact history bytes');
  const reopened=runtime(storage,null);
  reopened.loadDevice();
  assert.equal(reopened.save(),true);
});

test('write ownership fails closed during a read fault and stays lost after another document replaces the save', () => {
  const storage=new Map();
  const original=JSON.stringify(runtime(storage,null).account());
  storage.set(v10Key,original);
  const game=runtime(storage,null);
  game.loadDevice();
  storage.rejectReads=true;
  assert.equal(game.save(),false);
  storage.rejectReads=false;
  assert.equal(storage.get(v10Key),original);
  assert.equal(game.staleDevice(),false);
  const newer=JSON.stringify({...JSON.parse(original),rev:17});
  storage.set(v10Key,newer);
  assert.equal(game.save(),false);
  assert.equal(storage.get(v10Key),newer);
  storage.set(v10Key,original);
  assert.equal(game.staleDevice(),true,'an observed replacement invalidates the original document even if bytes return');
  assert.equal(game.save(),false);
});

test('a blocked device read leaves the same creature drop available for one valid pickup', () => {
  const storage = new Map();
  const original = JSON.stringify(runtime(storage, null).account());
  storage.set(v10Key, original);
  const game = runtime(storage, null);
  game.loadDevice();
  const drop = { k: 'gold', taken: false };
  const corpse = { kind: 'corpse', decay: 30, loot: { gold: 7 } };
  const grants = [];
  const take = vm.runInNewContext(
    between(source('game', null), '  function lootTake(i, quiet)', '  function lootDone()') + '\nlootTake',
    { LB: { L: [drop], e: corpse }, staleDevice: game.staleDevice,
      grant(receipt) { grants.push(receipt.gold); return receipt; } }
  );
  storage.rejectReads = true;
  assert.equal(take(0, true), null);
  assert.equal(drop.taken, false);
  assert.equal(corpse.loot.gold, 7);
  assert.deepEqual(grants, []);
  assert.equal(storage.get(v10Key), original);
  storage.rejectReads = false;
  assert.equal(take(0, true).gold, 7);
  assert.equal(drop.taken, true);
  assert.equal(corpse.loot.gold, 0);
  assert.equal(take(0, true), null);
  assert.deepEqual(grants, [7]);
});
