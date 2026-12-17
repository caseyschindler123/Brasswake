const assert = require('node:assert/strict');
const { test } = require('node:test');
const Cartography = require('../src/cartography');
const Geography = require('../src/geography');
const [worldWidth,worldHeight]=Geography.size;
const Hunts = require('../src/hunt_charts');
const Dungeons = require('../src/dungeons');

test('the same surveyed tile center aligns on north-up and diagonal chart imagery',()=>{
  const [x,y]=Geography.towns[1], bounds=[x-6,y-4,x+6,y+4];
  const north=Cartography.projection(bounds,[1,0,0,1]);
  assert.deepEqual([north.width,north.height],[12,8]);
  assert.deepEqual(north.point(x+.5,y+.5),[6.5,4.5]);
  const q=Math.SQRT1_2;
  const diagonal=Cartography.projection(bounds,[q,q,-q,q]);
  const marker=diagonal.point(x+.5,y+.5).map((value,i)=>100*value/[diagonal.width,diagonal.height][i]);
  assert.ok(Math.abs(marker[0]-50)<1e-10);
  assert.ok(Math.abs(marker[1]-55)<1e-10);
  for(const [px,py] of [[x-6,y-4],[x+6,y-4],[x-6,y+4],[x+6,y+4]]) {
    const [sx,sy]=diagonal.point(px,py);
    assert.ok(sx>=-1e-10 && sy>=-1e-10 && sx<=diagonal.width+1e-10 && sy<=diagonal.height+1e-10);
  }
});

const town = { id: 'town-1', kind: 'town', r: 1, x: 320, y: 930 };
const filledState = () => {
  const state = Cartography.create();
  for (let r = 1; r <= 8; r++) state.maps[r] = true;
  return state;
};

test('destination directory orders every row and searches its visible labels', () => {
  const rows = Object.freeze([
    Object.freeze({name:'West Ferry', type:'Boat', region:'Tallyport'}),
    Object.freeze({name:'East Dojo', type:'Training', region:'Brackwater'}),
    Object.freeze({name:'East Ferry', type:'Boat', region:'Tallyport'}),
    Object.freeze({name:'East Ferry', type:'Boat', region:'Brackwater'}),
    Object.freeze({name:'Bridge', type:'Crossing', region:'Brackwater'})
  ]);
  const by = (sort, query = '') => Cartography.directoryRows(rows, query, sort);
  for (const [sort, expected] of [
    ['name', [4, 1, 2, 3, 0]],
    ['reverse', [0, 2, 3, 1, 4]],
    ['type', [2, 3, 0, 4, 1]],
    ['region', [4, 1, 3, 2, 0]]
  ]) assert.deepEqual(by(sort), expected.map(index => ({index, hidden:false})));
  assert.deepEqual(by('type',' BOAT tallyPORT ').filter(row=>!row.hidden).map(row=>row.index), [2, 0]);
  assert.deepEqual(by('name','  eAsT dOjO  ').filter(row=>!row.hidden).map(row=>row.index), [1]);
  assert.equal(by('name','unmatched').every(row=>row.hidden), true);
  assert.deepEqual(Cartography.directoryRows([], '', 'name'), []);
});

test('directory presentation leaves a restored historical map and waypoint intact', () => {
  const save = {v:1, explored:'B', maps:{1:true}, waypoint:{id:town.id}};
  const cart = Cartography.normalize(structuredClone(save));
  const serialized = JSON.stringify(cart);
  const rows = [{name:'Town', type:'Town', region:'Tallyport'}];
  assert.deepEqual(Cartography.directoryRows(rows, 'nothing', 'region'), [{index:0,hidden:true}]);
  assert.equal(JSON.stringify(cart), serialized);
  assert.equal(Cartography.ownsMap(cart, 1), true);
  assert.deepEqual(cart.waypoint, save.waypoint);
});

test('local camps are pinnable without granting survey or atlas travel', () => {
  const camp = { ...town, kind: 'hunt', id: 'hunt:1:b101' }, state = filledState();
  assert.equal(Cartography.isPublicDestination(camp), true);
  assert.equal(Cartography.canTravel(state,camp,{mode:'regional',surface:true,region:1}), false);
  assert.equal(Cartography.canTravel(state,camp,{mode:'atlas',surface:true,houseId:'house',installedHouseId:'house'}), false);
  state.waypoint = { id:camp.id };
  assert.deepEqual(Cartography.normalize(JSON.parse(JSON.stringify(state))).waypoint, state.waypoint);
});

test('local floor advice rates the through-route and finds each story keeper on the real floor', () => {
  const expected = [
    ['I','II–III','V–VII','VIII'], ['II','III–IV','V–VI','VIII'],
    ['II–III','III–V','V–VI','VIII'], ['III–IV','IV–VI','V–VI','VIII'],
    ['IV','V–VII','VI–VII','VIII'], ['V','VI','VI','VIII'],
    ['VI','VI','VII','VIII'], ['VII','VII','VII–VIII','VIII'],
  ];
  for(let r=1;r<=8;r++){
    const {storyFloor,keeper} = Dungeons.get(r);
    assert.deepEqual(Dungeons.get(r).floors.map(f=>Hunts.floorInfo(r,f.f).circle),
      expected[r-1].map(label=>'Combat Circle '+label));
    assert.ok(Hunts.keeperAdvice(r).includes(Dungeons.species[keeper].name));
    assert.ok(Hunts.keeperAdvice(r).includes('Floor '+Hunts.numerals[storyFloor+1]+'.'));
  }
  assert.ok(Hunts.floorInfo(1,3).caption.includes('Recommended skill 100–105'));
  assert.ok(Hunts.floorInfo(7,3).caption.includes('Recommended skill 115–120'));
  assert.equal(Hunts.floorInfo(8,3).mastery,'');
  assert.equal(Hunts.floorInfo(1,-1), null);
  assert.equal(Hunts.floorInfo(9,0), null);
});

test('local advice uses the equipped discipline and the quarry rating', () => {
  const s = {sk:{swords:53,fencing:0},boss:{1:true},bandages:4};
  const input = {weapon:'fencing',learning:{introduced:{},ready:{}}};
  const fresh = Hunts.profile(s,input), alternate = Hunts.profile(s,input,'swords');
  const rats = [Dungeons.combatProfile({species:'b101'})];
  assert.deepEqual([fresh.discipline,fresh.skill,fresh.mark,alternate.discipline,alternate.skill], ['fencing',0,1,'swords',53]);
  assert.equal(Hunts.guidance(fresh,rats).practice,'Strong practice at this skill.');
  assert.match(Hunts.guidance(fresh,rats).sql,/new to you/);
  assert.equal(Hunts.guidance(alternate,rats).practice,'No matching quarry for practice.');
});

test('walking adds a bounded circle of cells and retains previously charted ground', () => {
  const mask = Cartography.createMask();
  assert.equal(Cartography.exploredAt(mask, 160, 300), false);
  assert.equal(Cartography.reveal(mask, 160, 300), true);
  assert.equal(Cartography.reveal(mask, 160, 300), false);
  assert.equal(Cartography.exploredAt(mask, 160, 300), true);
  assert.equal(Cartography.exploredAt(mask, 172, 300), true);
  assert.equal(Cartography.exploredAt(mask, 176, 300), false);
  assert.equal(Cartography.exploredAt(mask, 172, 312), false);

  assert.equal(Cartography.reveal(mask, 0, 0, 9999), true);
  assert.equal(Cartography.exploredAt(mask, 0, 0), true);
  assert.equal(Cartography.exploredAt(mask, 16, 0), false);
  assert.equal(Cartography.exploredAt(mask, worldWidth-1, worldHeight-1), false);
  assert.equal(Cartography.reveal(mask, worldWidth, 300), false);
  assert.equal(Cartography.reveal(mask, NaN, 300), false);
  assert.equal(Cartography.exploredAt(mask, -1, 0), false);
  assert.equal(Cartography.exploredAt(mask, 160, 300), true);
});

test('the packed form round-trips edge and sparsely revealed cells', () => {
  const mask = Cartography.createMask();
  assert.equal(Cartography.encode(mask), '');
  for (const [x, y] of [[0, 0], [360, 600], [worldWidth-1, worldHeight-1]]) Cartography.reveal(mask, x, y);
  const packed = Cartography.encode(mask);
  const loaded = Cartography.decode(JSON.parse(JSON.stringify(packed)));
  assert.deepEqual(loaded, mask);
  assert.equal(Cartography.exploredAt(loaded, worldWidth-1, worldHeight-1), true);
  assert.equal(Cartography.exploredAt(loaded, 767, 0), false);
  assert.equal(Cartography.exploredAt(loaded, 360, 600), true);
  assert.equal(Cartography.exploredAt(loaded, 361, 650), false);
});

test('corrupt and oversize discovery strings cannot reveal terrain or expand slot storage', () => {
  const blank = Cartography.createMask();
  for (const explored of ['B B', 'B\n', '/+', '_'.repeat(blank.length + 1), [], {}]) {
    const restored = Cartography.normalize({ v: 2, explored, maps: { 1: true }, waypoint: { id: 'town-1' } });
    assert.deepEqual(restored, { v: 2, explored: '', maps: { 1: true }, waypoint: { id: 'town-1' } });
    assert.deepEqual(Cartography.decode(explored), blank);
  }
  assert.equal(Cartography.encode(Cartography.decode('BAAA')), 'B');
  assert.equal(Cartography.exploredAt(Cartography.decode('B'), 0, 0), true);
});

test('all five fully explored slots serialize compactly and remain independent', () => {
  const full = Cartography.createMask().fill(63);
  const explored = Cartography.encode(full);
  const save = JSON.stringify(Array.from({ length: 5 }, () => ({ cartography: { ...filledState(), explored } })));
  assert.ok(Buffer.byteLength(save, 'utf8') < 48_000);
  const states = JSON.parse(save).map(slot => Cartography.normalize(slot.cartography));
  for (const state of states) {
    const mask = Cartography.decode(state.explored);
    assert.deepEqual(mask, full);
    assert.equal(Cartography.exploredAt(mask, worldWidth-1, worldHeight-1), true);
  }
  const firstOnly = Cartography.decode(states[0].explored);
  firstOnly.fill(0);
  states[0].explored = Cartography.encode(firstOnly);
  states[0].waypoint = { id: 'town-1' };
  delete states[0].maps[1];
  assert.equal(Cartography.exploredAt(Cartography.decode(states[1].explored), worldWidth-1, worldHeight-1), true);
  assert.equal(Cartography.ownsMap(states[1], 1), true);
  assert.equal(states[1].waypoint, null);
  assert.notEqual(Cartography.create().maps, Cartography.create().maps);
});

test('normalization accepts only current map booleans and a stable, coordinate-free waypoint', () => {
  const saved = {
    v: 2, explored: 'BAAA', maps: { 0: true, 1: true, 2: 1, 3: 'true', 8: true, 9: true, '02': true },
    waypoint: { id: 'ferry:tallyport-brackwater:from', x: 25, y: 30, teleport: true }
  };
  const state = Cartography.normalize(saved);
  assert.deepEqual(state, { v: 2, explored: 'B', maps: { 1: true, 8: true }, waypoint: { id: saved.waypoint.id } });
  state.maps[1] = false;
  state.waypoint.id = 'town-1';
  assert.equal(saved.maps[1], true);
  assert.equal(saved.waypoint.id, 'ferry:tallyport-brackwater:from');
  assert.deepEqual(Cartography.normalize({ ...saved, v: 999 }), Cartography.create());
  assert.deepEqual(Cartography.normalize(undefined), Cartography.create());
  for (const waypoint of [{ x: 1, y: 2 }, { id: 'X'.repeat(65) }, { id: 'town-1\n' }, { id: '../town-1' }, 'town-1']) {
    assert.equal(Cartography.normalizeWaypoint(waypoint), null);
  }
  assert.equal(Cartography.ownsMap({ v: 1, maps: Object.create({ 1: true }) }, 1), false);
});

test('old chart discovery follows the revised world and retains the named waypoint',()=>{
  const [x,y]=Geography.fromTownSurvey(8,0,0);
  const prior={v:1,explored:'B',maps:{8:true},waypoint:{id:'town8'}};
  const current=Cartography.normalize(prior);
  assert.equal(current.v,2);
  assert.deepEqual(current.maps,prior.maps);
  assert.deepEqual(current.waypoint,prior.waypoint);
  assert.ok(Cartography.exploredAt(Cartography.decode(current.explored),x,y));
  assert.deepEqual(Cartography.normalize(current),current);
});
test('regional purchase quotes recheck the shop, gold and ownership after each purchase', () => {
  const state = Cartography.create();
  let wallet = 13200;
  assert.deepEqual(Cartography.quoteMap(state, 1, 599, 1), { ok: false, cost: 600, reason: 'gold' });
  assert.equal(Cartography.quoteMap(state, 1, wallet, 2).reason, 'shop');
  assert.equal(Cartography.quoteMap(state, 9, wallet, 9).reason, 'region');
  assert.equal(Cartography.quoteMap(state, 1, Infinity, 1).reason, 'gold');
  for (let r = 1; r <= 8; r++) {
    assert.equal(Cartography.allMaps(state), false);
    const quote = Cartography.quoteMap(state, r, wallet, r);
    assert.equal(quote.ok, true);
    assert.equal(Cartography.ownsMap(state, r), false);
    wallet -= quote.cost;
    state.maps[r] = true;
    assert.equal(Cartography.quoteMap(state, r, wallet, r).reason, 'owned');
  }
  assert.equal(wallet, 0);
  assert.equal(Cartography.allMaps(state), true);
  assert.equal(Cartography.price(8), 2700);
  assert.equal(Cartography.price('8'), null);
  assert.equal(state.explored, '');
});

test('atlas purchase is available in Aldermoot only after all eight maps, and is shared once bought', () => {
  const state = filledState();
  assert.equal(Cartography.quoteAtlas(state, 50000, 7, false).reason, 'shop');
  assert.equal(Cartography.quoteAtlas(state, 29999, 8, false).reason, 'gold');
  assert.deepEqual(Cartography.quoteAtlas(state, 30000, 8, false), { ok: true, cost: 30000, reason: null });
  delete state.maps[4];
  assert.equal(Cartography.quoteAtlas(state, 30000, 8, false).reason, 'maps');
  assert.equal(Cartography.quoteAtlas(filledState(), 30000, 8, true).reason, 'owned');
  assert.equal(Cartography.quoteAtlas(Cartography.create(), 30000, 8, true).reason, 'owned');
});

test('only registered public surface kinds are eligible and a regional map works in its own region', () => {
  const state = Cartography.create();
  const here = { mode: 'regional', surface: true, region: 1 };
  assert.equal(Cartography.canTravel(state, town, here), false);
  state.maps[1] = true;
  for (const kind of ['town', 'stairs', 'poi', 'fish', 'ferry']) {
    assert.equal(Cartography.canTravel(state, { ...town, kind }, here), true, kind);
  }
  for (const site of [{ kind: 'home' }, { kind: 'lair' }, { kind: 'roam' }, { kind: 'dtravel' }, { kind: 'mon' },
    { kind: 'poi', secret: true }, { id: '' }, { x: -1 }, { y: 0.5 }]) {
    assert.equal(Cartography.isPublicDestination({ ...town, ...site }), false, JSON.stringify(site));
    assert.equal(Cartography.canTravel(state, { ...town, ...site }, here), false);
  }
  for (const kind of ['boatdock', 'sailingsite']) {
    const site = { ...town, kind };
    assert.equal(Cartography.isPublicDestination(site), true, kind);
    assert.equal(Cartography.canTravel(state, site, here), false, kind);
  }
  const skiff = { ...town, kind: 'personalboat', id: 'personal-boat:1' };
  assert.equal(Cartography.isPublicDestination(skiff), false);
  assert.equal(Cartography.isPersonalBoatDestination(skiff), true);
  assert.equal(Cartography.isPersonalBoatDestination({ ...skiff, secret: true }), false);
  assert.equal(Cartography.canTravel(state, skiff, here), false);
  state.maps[2] = true;
  assert.equal(Cartography.canTravel(state, { ...town, id: 'town-2', r: 2 }, here), false);
  for (const context of [{ mode: 'preview' }, { surface: false }, { blocked: true }, { region: 2 }]) {
    assert.equal(Cartography.canTravel(state, town, { ...here, ...context }), false);
  }
});

test('atlas travel requires the installed house, safe context and the using character’s collection', () => {
  const state = filledState();
  const use = { mode: 'atlas', surface: true, region: 8, houseId: 'home-a', installedHouseId: 'home-a' };
  assert.equal(Cartography.canTravel(state, town, use), true);
  for (const context of [{ houseId: null }, { houseId: 'home-b' }, { installedHouseId: null }, { blocked: true },
    { surface: false }, { mode: 'regional' }]) {
    assert.equal(Cartography.canTravel(state, town, { ...use, ...context }), false);
  }
  assert.equal(Cartography.canTravel(state, { ...town, kind: 'home' }, use), false);
  assert.equal(Cartography.canTravel(Cartography.create(), town, use), false);
  delete state.maps[8];
  assert.equal(Cartography.canTravel(state, town, use), false);
});

test('registered cartographer purchase validates live reach and ownership before charging', () => {
  const { readFileSync } = require('node:fs');
  const { runInNewContext } = require('node:vm');
  const source = readFileSync(require.resolve('../src/cartography_screen'), 'utf8');
  const Screen = runInNewContext(source + '\nCartographyScreen', { Cartography, HuntCharts: Hunts });
  const actor = { gold: 40000, cartography: Cartography.create() };
  const account = {};
  const vendor = { kind: 'cartographer', r: 1, x: 5, y: 3 };
  let position = [5, 4];
  let saves = 0;
  const screen = Screen.create({
    state: () => actor, account: () => account, blocked: () => false,
    scene: { pos: () => position, ents: () => [vendor], inDungeon: () => false, inHall: () => false },
    region: () => ({ name: 'Tallyport' }), save: () => { saves++; }, toast() {}
  });
  const price = Cartography.price(1);
  assert.equal(screen.shopFacts(vendor).chart.cost, price);
  assert.equal(screen.purchase(vendor, 'region-2').status, 'rejected');
  position = [1, 1];
  assert.equal(screen.purchase(vendor, 'region-1').status, 'rejected');
  assert.equal(actor.gold, 40000);
  position = [5, 4];
  assert.equal(screen.purchase(vendor, 'region-1').status, 'committed');
  assert.equal(actor.gold, 40000 - price);
  assert.equal(Cartography.ownsMap(actor.cartography, 1), true);
  assert.equal(screen.visual().maps[1], true);
  const carriedRevision = screen.visual().revision;
  actor.cartography.bankedMaps = {1:true};
  assert.equal(screen.visual().maps[1], undefined);
  assert.ok(screen.visual().revision > carriedRevision);
  assert.equal(screen.selectOwnedRegion(1), false);
  assert.equal(screen.purchase(vendor, 'region-1').status, 'rejected');
  delete actor.cartography.bankedMaps[1];
  assert.equal(screen.selectOwnedRegion(1), true);
  assert.equal(screen.visual().maps[1], true);
  assert.equal(screen.purchase(vendor, 'grand-atlas').status, 'rejected');
  assert.equal(saves, 1);
});

test('registered chart and atlas workspaces require a currently reachable eligible host', () => {
  const { readFileSync } = require('node:fs');
  const { runInNewContext } = require('node:vm');
  const source = readFileSync(require.resolve('../src/cartography_screen'), 'utf8');
  const Screen = runInNewContext(source + '\nCartographyScreen', { Cartography, HuntCharts: Hunts });
  const actor = { cartography: Cartography.create() };
  const account = {};
  const chart = { kind: 'regionchart', r: 1, x: 5, y: 3 };
  let position = [5, 4];
  const screen = Screen.create({
    state: () => actor, account: () => account, homes: () => [], blocked: () => false,
    scene: { pos: () => position, ents: () => [chart], inDungeon: () => false, inHall: () => false }
  });
  const workspace = screen.workspace('chart', chart, 'chart-1');
  assert.equal(workspace.id, 'chart-1');
  position = [1, 1];
  assert.equal(screen.workspace('chart', chart, 'chart-2'), null);
  let mounted = false;
  workspace.mount({ addEventListener() { mounted = true; } });
  assert.equal(mounted, false);
  assert.equal(screen.workspace('atlas', chart, 'atlas-1'), null);
});

test('Atlas custody updates only after the scene places the table and restores that house', () => {
  const { readFileSync } = require('node:fs');
  const { runInNewContext } = require('node:vm');
  const source = readFileSync(require.resolve('../src/cartography_screen'), 'utf8');
  const Screen = runInNewContext(source + '\nCartographyScreen', { Cartography, HuntCharts: Hunts });
  const actor = { cartography: Cartography.create() };
  const account = { atlas: { owned: true, homeId: 'old-house' } };
  const old = { id: 'old-house' };
  const house = { id: 'current-house', name: 'Cottage' };
  const contact = { kind: 'myhome', hid: house.id, x: 5, y: 3 };
  let available = false;
  let saves = 0;
  const placed = [];
  const screen = Screen.create({
    state: () => actor, account: () => account, homes: () => [old, house], blocked: () => false,
    save: () => { saves++; }, toast() {},
    scene: {
      pos: () => [5, 4], ents: () => [contact], inDungeon: () => false, inHall: () => false,
      cartographyAtlas(home) {
        placed.push(home);
        return available ? { hid: home.id } : null;
      }
    }
  });

  account.atlas = {owned:true,homeId:null,bankedBy:'depositor',bankEntry:{id:'atlas'}};
  assert.equal(screen.atlasCustody(), null);
  assert.equal(screen.installAtlas(house, contact).status, 'rejected');
  assert.deepEqual(placed, []);
  account.atlas = {owned:true,homeId:old.id};
  assert.equal(screen.installAtlas(house, contact).status, 'rejected');
  assert.equal(account.atlas.homeId, old.id);
  assert.equal(saves, 0);
  available = true;
  assert.equal(screen.installAtlas(house, contact).status, 'committed');
  assert.equal(account.atlas.homeId, house.id);
  assert.equal(saves, 1);
  screen.restore();
  assert.deepEqual(placed, [house, house, house]);
});
