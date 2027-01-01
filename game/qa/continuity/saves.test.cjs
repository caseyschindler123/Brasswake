'use strict';
const {sourcePath} = require('../source.cjs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const saves = require('../../src/progression_snapshots');
const worlds = require('../../src/character_worlds');
const reset = require('../../src/progression_reset');
const deletion = require(sourcePath('deletion_rules'));
const expansion = require('../../src/world_expansion_save');
const {key, history, account, preserved} = require('./data.cjs');

function householdCode(from,to,context){
  const source=require('node:fs').readFileSync(require.resolve('../../src/game.js'),'utf8');
  const code=source.slice(source.indexOf(from),source.indexOf(to,source.indexOf(from)));
  return require('node:vm').runInNewContext(code,context);
}

test('a failed water survey write leaves the original household intact and a retry commits every slot together',()=>{
  const A=worlds.normalize(saves.accountFrom(account())),world=A.worlds[0];
  world.watersRevision=0;
  world.surfaceRevision=1;
  world.fishingLayout=4;
  world.homes=[{id:'old-home',x:10,y:10,w:5,h:5,chest:[{id:'shield'}]}];
  world.fishingSupply={v:1,played:40,cells:{'946,1986':7000},actors:{}};
  const cast={id:'0:c90000:cast:1',phase:'waiting',context:{stance:[946,1986],waterTile:[945,1986]}};
  Object.assign(world.slots[0],{pos:[946,1986],fishingLayout:4,waterFooting:null,cartography:{explored:'known'},
    boats:{fleet:[{id:'keel',x:144,y:64,hold:['cargo']}]},fishingCast:{world:0,actor:'c90000',sequence:1,active:cast}});
  Object.assign(world.slots[4],{pos:[11,12],fishingLayout:4});
  const S=structuredClone(world.slots[0]),before=JSON.stringify(A);
  const helpers={};
  householdCode('  function moveHouseholdWithHome(', '  function homesUp(',helpers);
  let fail=true,raw=before;
  const state={A,S,deviceSnapshot:before,calendarWorld:()=>world,staleDevice:()=>false,slotOut:structuredClone,
    structuredClone,now:()=>1800000000000,WorldTransaction:require('../../src/world_transaction'),
    WorldTransitions:require('../../src/core/world_transitions'),calendarApplyEvent(){},...helpers,
    Scene:{cartographyAtlas(){},restoreHomes(homes,moved){
      const home=homes[0];home.x+=4;moved(home,[10,10],[4,0]);
    },stageSurface(draft,restoring,id){
      assert.equal(restoring,true);assert.equal(id,0);assert.equal(draft.watersRevision,0);
      assert.deepEqual(draft.slots[0].pos,[946,1986]);draft.slots[0].pos=[946,1985];return true;
    }},
    WorldExpansionSave:expansion,FishingSupply:require('../../src/fishing_supply'),dayKey:()=>1,
    Hydrology:{successor:id=>id},commitDevice(value){if(fail)throw Error('storage full');raw=value;},
    deviceSave:{},drawSaveStatus(){},Cloud:{},linkS(){}};
  householdCode('  function calendarOwner()', '  function calendarTick()', state);
  assert.equal(state.calendarPersist(world.calendar,[],true),false);
  assert.equal(raw,before);assert.equal(JSON.stringify(A),before);assert.deepEqual(S.pos,[946,1986]);
  fail=false;
  assert.equal(state.calendarPersist(world.calendar,[],true),true);
  const restored=worlds.normalize(saves.accountFrom(JSON.parse(raw))),w=restored.worlds[0];
  assert.equal(w.watersRevision,1);assert.equal(world.watersRevision,1);
  assert.deepEqual(w.slots[0].pos,[946,1985]);assert.deepEqual(w.slots[4].pos,[15,12]);
  assert.deepEqual(w.slots[0].fishingCast.active,cast);assert.equal(w.fishingSupply.cells['946,1986'],7000);
  assert.equal(w.slots[0].cartography.explored,'known');assert.deepEqual(w.slots[0].boats.fleet[0].hold,['cargo']);
  assert.equal(w.homes[0].x,14);assert.equal(w.homes[0].chest[0].id,'shield');
  assert.equal(restored.worlds[1].watersRevision,0);
});

test('crop settlement failure leaves the map reveal and world-owned records attached for a retry',()=>{
  const Farm=require('../../src/farm');
  for(const active of [true,false]){
    const A=worlds.normalize(saves.accountFrom(account())),world=A.worlds[0];
    const S={...A.slots[0],rev:9,at:45,homes:A.homes,codex:A.codex,cartography:{}};
    const initial=[A.rev,A.at,S.rev,S.at],previous=A.slots[0];
    const farm=world.farm=Farm.create();
    farm.gold=101;
    assert(Farm.claimTile(farm,'house','2,3'));
    const tile=farm.parcels.house.tiles['2,3'];
    tile.greenhouse=true;
    assert(Farm.sow(farm,tile,{'seed:oats':1},'oats',100));
    Object.assign(tile.crop,{elapsed:719999,care:2,carer:active?S.uid:A.slots[4].uid});
    let attempts=0;
    const state={A,S,sceneUp:true,sceneOwner:S,livePaused:()=>false,$:()=>({hidden:true}),tab:'world',
      Scene:{inShip:()=>false,region:()=>1},farmState:()=>world.farm,farmTickWorld:null,farmSavedAt:0,
      staleDevice:()=>false,registeredBlocksWorld:()=>true,Farm,structuredClone,F:null,
      RuralCareers:{creditWalk:()=>0},ruralCalendar:()=>null,farmGain:()=>{},save(){
        attempts++;
        S.rev++;S.at++;A.rev++;A.at++;
        if(attempts===1)S.cartography.explored='pending reveal';
        world.slots[0]={...S};
        return attempts===2;
      }};
    householdCode('  let farmFraction=', '  function populateCaveForage',state);
    const elapsed=()=>world.farm.parcels.house.tiles['2,3'].crop.elapsed;
    state.farmTick(.25);
    assert.equal(attempts,1);
    assert.equal(elapsed(),719999);
    assert.equal(A.slots[0],previous);
    assert.equal(S.homes,world.homes);
    assert.equal(S.codex,world.codex);
    assert.deepEqual([A.rev,A.at,S.rev,S.at],initial);
    S.codex.u_w4=1;
    state.farmTick(.25);
    assert.equal(attempts,2);
    assert.equal(elapsed(),720000);
    assert.equal(world.codex.u_w4,1);
    assert.equal(world.slots[0].cartography.explored,'pending reveal');
  }
});

test('abandonment rejects a stale home reference before packing or removing another property',()=>{
  const homes=[{id:'first'},{id:'last'}],world={homes},stale={...homes[0]};
  let commits=0;
  const state={CE:{hid:'first',kind:'myhome'},homeById:()=>stale,houseWorld:()=>world,
    farmReach:()=>true,Scene:{inInterior:()=>false},farmState:()=>({parcels:{},chests:{}}),
    HousingFurnishings:{editable:()=>true,pieces:()=>[]},farmCommit:()=>{commits++;},toast:()=>{}};
  householdCode('  function abandonHouse(', '  const usesLegacyFittings',state);
  state.abandonHouse('first');
  assert.equal(commits,0);
  state.homeById=()=>homes[0];
  state.abandonHouse('first');
  assert.equal(commits,1);
});

test('Device upgrades preserve identity, including inactive worlds, and have deterministic calendars', () => {
  const original = account(), before = structuredClone(original);
  const first = worlds.normalize(saves.accountFrom(original));
  preserved(first, before);
  const clocks = a => a.worlds.map(w => w.calendar);
  assert.deepEqual(clocks(first), clocks(worlds.normalize(original)));
  assert.equal(new Set(clocks(first).map(c => c.seed)).size, 3);
  assert.equal(worlds.select(first, 2), true);
  assert.equal(worlds.select(first, 3), false);
  first.slots[4].bank.gold++;
  const saved = JSON.parse(JSON.stringify(first));
  assert.ok(!Object.hasOwn(saved, 'slots'));
  const expected = account();
  expected.world = 2;
  expected.worlds[2].slots[4].bank.gold++;
  preserved(worlds.normalize(saves.accountFrom(saved)), expected);
  assert.deepEqual(original, before);
  for (const breakIt of [
    a => { a.world = 4; }, a => { a.worlds.pop(); }, a => { a.worlds[2].main = 2; },
    a => { a.worlds[1].slots[4].uid = ''; }, a => { a.worlds[0].slots[4].progression.era = 0; },
    a => { a.v = 11; }, a => { a.rev = -1; }, a => { a.worlds[0].learning = {rev: -1}; }
  ]) {
    const bad = account();
    breakIt(bad);
    assert.equal(saves.accountFrom(bad), null);
  }
  // Verify the comparison itself rejects valid-looking swapped and lost records.
  for (const breakIt of [
    a => { a.worlds.reverse(); }, a => { a.worlds[1].slots[4].bank.gold--; },
    a => { a.worlds[1].slots[4].progression.xpReceipts = {}; }
  ]) {
    const bad = account();
    breakIt(bad);
    assert.throws(() => preserved(bad, original), assert.AssertionError);
  }
});

test('Old rosters require explicit reset; only their household and learning survive, exactly once', () => {
  const world = {
    main: 0, cur: 0, slots: [{uid: 'former', stats: {ok: 2}}, null, null, null, null],
    homes: [{furnishings: {pieces: [{id: 1, owner: 'former'}]}}], cmds: {},
    farm: {stable: {animals: {pony: {rider: 'former'}}}}
  };
  for (const v of [6, 7, 8, 9]) {
    const input = {v, rev: 37, ...v === 9 ? {world: 1, worlds: [world, world, world]} : world};
    const raw = JSON.stringify(input);
    assert.equal(saves.accountFrom(input), null);
    assert.equal(reset.convert(input).ok, false);
    const out = reset.convert(input, {targetEra: 1});
    assert.equal(out.ok, true);
    assert.equal(out.counts.characters, v === 9 ? 3 : 1);
    const w = out.account.worlds[out.account.world];
    assert.equal(w.main, -1);
    assert.equal(w.cur, -1);
    assert.deepEqual(w.slots, Array(5).fill(null));
    assert.deepEqual(w.homes, [{furnishings: {pieces: [{id: 1}]}}]);
    assert.equal(w.farm.stable.animals.pony.rider, null);
    assert.equal(w.cmds.intro, 2);
    assert.ok(w.learning.introduced.select);
    assert.equal(out.account.progressionReset.sourceVersion, v);
    assert.deepEqual(saves.accountFrom(out.account), out.account);
    assert.equal(JSON.stringify(input), raw);
  }
});

test('Surface migration translates land, occupants, boats and return points only once', () => {
  const w = {
    slots: [{region: 1, pos: [320,930], dungeon: {r: 1, back: [321,930], pos: [2,3]},
      remains: {x: 322, y: 930, r: 1}, boats: {fleet: [{id:'skiff', bodyId:'central-lake', x: 502, y: 640}]}}],
    homes: [{x:320, y:930, r:1, land:['320,930'], gate:{from:'320,930', to:'321,930'}}]
  };
  expansion.migrateWorld(w);
  const s = w.slots[0];
  assert.deepEqual(s.pos, [987,2110]);
  assert.deepEqual(s.dungeon, {r: 1, back: [988,2110], pos:[2,3]});
  assert.deepEqual(s.remains, {x:989, y:2110, r:1});
  assert.deepEqual(s.boats.fleet[0], {id:'skiff', bodyId:'central-lake', x:1293, y:1630});
  assert.deepEqual(w.homes[0].land, ['987,2110']);
  assert.equal(w.homes[0].gate.to, '988,2110');
  const after = structuredClone(w);
  expansion.migrateWorld(w);
  assert.deepEqual(w, after);
});

test('Destructive confirmations bind to one live account, world and character', () => {
  const a = account();
  const ticket = deletion.begin(a, 'character', 4);
  assert.equal(deletion.commit(ticket, a, 'Rowan'), false);
  const second = deletion.advance(ticket, a);
  assert.equal(deletion.commit(second, structuredClone(a), 'Rowan'), false);
  a.world = 1;
  assert.equal(deletion.commit(second, a, 'Rowan'), false);
  a.world = 0;
  assert.equal(deletion.commit(second, a, 'Aster'), false, 'reject the wrong confirmation phrase');
  a.worlds[0].slots[4] = a.worlds[2].slots[4];
  assert.equal(deletion.commit(second, a, 'Rowan'), false, 'reject a same-name replacement with a different ID');
  a.worlds[0].slots[4] = account().worlds[0].slots[4];
  assert.ok(deletion.commit(second, a, 'Rowan'));
  assert.equal(deletion.commit(second, a, 'Rowan'), false);
  const expected = account();
  expected.worlds[0].slots[4] = null;
  assert.deepEqual(a, expected, 'delete only the confirmed secondary slot');
  const del = deletion.advance(deletion.begin(a, 'world'), a);
  assert.equal(deletion.commit(del, a, 'DELETE WORLD 2', worlds.freshWorld), false);
  assert.ok(deletion.commit(del, a, 'DELETE WORLD 1', worlds.freshWorld));
  assert.deepEqual(a.worlds[0].slots, Array(5).fill(null));
  assert.deepEqual(a.worlds.slice(1), expected.worlds.slice(1));
});

test('World deletion requires two stages and clears only the selected household', () => {
  const a = account();
  a.world = 2;
  const keep = structuredClone(a.worlds.slice(0, 2));
  const ticket = deletion.begin(a, 'world');
  assert.equal(deletion.commit(ticket, a, 'DELETE WORLD 3', worlds.freshWorld), false,
    'block first-stage world deletion');
  assert.ok(deletion.commit(deletion.advance(ticket, a), a, 'DELETE WORLD 3', worlds.freshWorld));
  assert.deepEqual(a.worlds.slice(0, 2), keep, 'protect the other households when deleting world three');
  assert.deepEqual(a.worlds[2].slots, Array(5).fill(null));
  assert.equal(a.worlds[2].cur, -1);
  assert.equal(a.worlds[2].main, -1);
});

test('A full household resumes its selected supporting character and keeps its property', () => {
  const a = account();
  a.world = 2;
  const w = a.worlds[2];
  w.cur = 4;
  for (let i = 1; i < 4; i++) w.slots[i] = {...structuredClone(w.slots[0]), uid: 'helper-' + i};
  w.homes.push({id:'birch', chest:[{id:'ore', count:6}]});
  const read = state => worlds.normalize(saves.accountFrom(JSON.parse(JSON.stringify(state))));
  const loaded = read(a);
  assert.equal(loaded.world, 2, 'resume the selected world');
  assert.deepEqual(loaded.slots.map(s => s?.uid), w.slots.map(s => s.uid), 'retain all five characters');
  assert.equal(loaded.cur, 4, 'resume the supporting character instead of the main character');
  assert.equal(loaded.main, 0);
  assert.deepEqual(loaded.homes, w.homes, 'restore the saved house and chest');
  // Exercise the actual active-world setter, not a nested object mutation.
  loaded.homes = [...loaded.homes, {id:'ash'}];
  assert.deepEqual(loaded.worlds[0].homes, [], 'keep shared writes out of world one');
  loaded.cur = 1;
  const again = read(loaded);
  assert.deepEqual(again.worlds[0].homes, []);
  assert.deepEqual(again.homes, [...w.homes, {id:'ash'}]);
  assert.equal(again.cur, 1);
  assert.equal(again.slots[again.cur].uid, 'helper-1');
  assert.equal(again.worlds[0].cur, 0);
});

test('Legacy world reader preserves the roster before any explicit progression reset', () => {
  for (const v of [6,7,8]) {
    const slots = [{uid:'original', gold:18}, null, null, null, {uid:'support', gold:49}];
    const legacy = {v, slots, main:0, cur:4};
    const loaded = worlds.normalize(structuredClone(legacy));
    assert.deepEqual(loaded.slots, slots, 'restore legacy single-world character slots');
    assert.equal(loaded.cur, 4);
    assert.equal(saves.accountFrom(legacy), null);
  }
});

test('Pre-write protection rejects changed owners, lost writes, malformed history and failed verification', () => {
  const rows = new Map();
  const store = {getItem: k => rows.get(k) ?? null, setItem: (k, v) => rows.set(k, v)};
  const build = i => String(i).padStart(64, '0');
  for (let n = 1; n <= 5; n++) {
    rows.set(key, 'v' + n);
    saves.protect(store, 'v' + n, build(n), n);
  }
  const expected = ['v5', 'v4', 'v3'];
  const before = rows.get(history);
  rows.set(key, 'v6');
  saves.protect(store, 'v6', build(5));
  assert.equal(rows.get(history), before);
  assert.deepEqual(saves.history(store).copies.map(c => c.raw), expected);
  assert.throws(() => saves.protect(store, 'v5', build(6)), /changed/);
  assert.throws(() => saves.protect(store, 'v6', 'unknown'), /build/);
  assert.throws(() => saves.protect({...store, setItem() {}}, 'v6', build(6)), /confirm/);
  assert.throws(() => saves.protect({...store, setItem(k,v) {rows.set(k,v); rows.set(key, 'other tab');}},
    'v6', build(6)), /confirm/);
  assert.equal(rows.get(key), 'other tab');
  rows.set(history, '{}');
  assert.throws(() => saves.protect(store, 'other tab', build(7)), /Unreadable/);
  assert.equal(rows.get(history), '{}');
});

test('Update history preserves old copies and fences a freshly restarted v1-only writer', () => {
  const older='a'.repeat(64), newer='b'.repeat(64);
  const copies=[{at:12,raw:'original'}, {at:11,raw:'earlier'}];
  const rows=new Map([[key,'latest'],[history,JSON.stringify({version:1,build:older,copies})]]);
  const store={getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,v)};
  assert.deepEqual(saves.history(store).copies,copies);
  saves.protect(store,'latest',newer,13);
  const protectedHistory=rows.get(history);
  assert.deepEqual(saves.history(store),{version:2,build:newer,copies:[{at:13,raw:'latest'},...copies]});
  // The shipped first-write contract checks this exact version before
  // replacing either record, including when departing from the picker.
  function legacyCommit() {
    if (JSON.parse(store.getItem(history)).version!==1) throw Error('Unreadable save history');
    store.setItem(key,'downgrade');
  }
  assert.throws(legacyCommit,/Unreadable/);
  assert.equal(rows.get(key),'latest');
  assert.equal(rows.get(history),protectedHistory);
  rows.set(history,JSON.stringify({version:3,build:newer,copies}));
  assert.throws(()=>saves.protect(store,'latest',newer),/Unreadable/);
  assert.equal(rows.get(key),'latest');
});

test('Sync never merges divergent characters or resurrects a missing remote', () => {
  const base = {id: 'checkpoint-base', json: 'base'};
  const local = saves.descendant({id: 'checkpoint-left', json: 'local'}, base);
  const remote = saves.descendant({id: 'checkpoint-right', json: 'remote'}, base);
  const later = saves.descendant({id:'checkpoint-later', json:'later'}, remote);
  for (const [l, r, result] of [
    [local, remote, 'conflict'], [local, null, 'conflict'], [local, base, 'upload'],
    [base, later, 'download'], [remote, remote, 'same'], [base, {}, 'invalid']
  ]) assert.equal(saves.transition({local: l, remote: r, baseId: base.id}), result);
  assert.equal(saves.transition({local, remote}), 'conflict');
});

if (process.env.BW_DEEP === '1') test('Every active position survives serialization with sparse and full rosters', () => {
  for (const full of [true, false]) for (let w = 0; w < 3; w++) for (let i = 0; i < 5; i++) {
    const a = account();
    a.world = w;
    for (const [n, world] of a.worlds.entries()) {
      world.cur = world.main = i;
      const template = world.slots[0];
      for (let j = 0; j < 5; j++) world.slots[j] = full || j === i
        ? {...template, uid: 'slot-' + n + '-' + j} : null;
    }
    const after = worlds.normalize(saves.accountFrom(JSON.parse(JSON.stringify(a))));
    preserved(after, a);
    assert.equal(after.slots[i].uid, 'slot-' + w + '-' + i);
  }
});

test('Duplicate character IDs cannot authorize a different slot in the same household', () => {
  const save = account();
  const [a,b] = save.worlds;
  b.slots[4].name = b.slots[0].name;
  b.slots[4].uid = a.slots[0].uid;
  assert.ok(saves.accountFrom(save), 'matching names or a matching ID in a different world are safe');
  b.slots[4].uid = b.slots[0].uid;
  const before = JSON.stringify(save);
  assert.equal(saves.accountFrom(save) === null, true, 'ambiguous household must be recoverable without authorizing play');
  assert.equal(JSON.stringify(save), before);
});

test('Saving a full roster normalizes learning once per world and reuses only unchanged chart strings', () => {
  const fs = require('node:fs');
  const game = fs.readFileSync(sourcePath('game'), 'utf8');
  const chart = fs.readFileSync(sourcePath('cartography'), 'utf8');
  let masks = 0, snapshots = 0;
  class CountedMask extends Uint8Array { constructor(...args) { super(...args); masks++; } }
  const Cartography = new Function('module','Geography','Uint8Array',chart+'\nreturn Cartography;')(
    undefined, require('../../src/geography'), CountedMask);
  const A = account();
  for (const [index,w] of A.worlds.entries()) {
    w.learning = {index};
    w.slots = w.slots.map((_,i) => ({uid:index+'-'+i,cartography:{v:2,explored:'ab.c.b',maps:{1:true}}}));
  }
  const sync = new Function('A','Cartography','Learning',
    'let S=null, loadStats, groundCache, sceneUp=false, interiorSaveTimer=0;'+
    'const boatActive=()=>false, CMap={snapshot(){}}, DungeonProgress={compact(){}},'+
    'now=()=>0, Interiors={normalizeProgress(){}};'+
    game.slice(game.indexOf('function syncA('),game.indexOf('const calendarEventSource'))+
    'return syncA;')(A,Cartography,{normalize(value){snapshots++;return {...value};}});
  sync();
  const first = JSON.stringify(A);
  assert.equal(masks,15);
  masks=0;
  sync();
  assert.equal(JSON.stringify(A),first);
  assert.equal(masks,0);
  assert.equal(snapshots,6);
  const changed=A.worlds[2].slots[4].cartography;
  changed.explored='!invalid';
  changed.maps[1]='yes';
  A.worlds[2].learning.index=9;
  sync();
  assert.equal(masks,1);
  assert.equal(A.worlds[2].slots[4].cartography.explored,'');
  assert.deepEqual(A.worlds[2].slots[4].cartography.maps,{});
  assert.equal(A.worlds[2].slots[4].learningSnapshot.index,9);
  assert.equal(A.worlds[1].slots[4].learningSnapshot.index,1);
});
