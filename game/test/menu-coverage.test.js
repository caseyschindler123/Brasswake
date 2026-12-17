const test = require('node:test');
const assert = require('node:assert/strict');
const {plannedCases, auditCoverage} = require('./menu-route-coverage');

const bag = {id: 'bag.items', sections: [], entryPoints: ['bag.kits']};
const npc = {id: 'dialogue.town', sections: []};
const market = {id: 'market', sections: [{id: 'services'}]};
const registry = (...pages) => ({list: () => pages});
const routes = registry(bag, npc, market);
const caller = {pageId: npc.id, instanceId: 1};
const child = {id: 'P02', entry: {pageId: bag.id, callerInstanceId: 1},
  caller, back: caller, scene: 'farm', close: 'farm'};

test('historical and provisional IDs retain the independent crosswalk', () => {
  const cases = plannedCases();
  const historical = cases.filter(({id}) => id.startsWith('M'));
  assert.deepEqual(historical.map(({id}) => id),
    Array.from({length: 207}, (_, i) => 'M' + String(i + 1).padStart(3, '0')));
  assert.equal(new Set(historical.map(({route}) => route)).size, 101);
  assert.equal(historical.find(({id}) => id === 'M112').route, 'shop.healer');
  assert.deepEqual(cases.slice(207).map(({id}) => id), ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07']);
  assert.equal(cases.find(({id}) => id === 'P02').route, 'bag.kits');
});

test('the historical Kits route opens the Bag inventory with fixed kit access', () => {
  assert.deepEqual(auditCoverage(routes, ['P02'], [child]), []);
  assert.deepEqual(auditCoverage(routes, ['P02'], [{...child, entry: {...child.entry, section: 'kits'}}]),
    ['P02: expected route bag.kits', 'P02: missing registered entry bag.items']);
  assert.deepEqual(auditCoverage(registry({...bag, sections: [{id: 'kits'}]}, npc), ['P02'], [child]),
    ['P02: expected a page without sections']);
});

test('contextual Back reaches the actual caller instance and section', () => {
  const shop = {pageId: market.id, section: 'services', instanceId: 5};
  const fromShop = {...child, entry: {...child.entry, callerInstanceId: 5}, caller: shop, back: shop};
  assert.deepEqual(auditCoverage(routes, ['P02'], [child, fromShop]), []);
  for (const observation of [
    {...child, back: null},
    {...child, back: {...caller, instanceId: 2}},
    {...fromShop, back: {...shop, section: undefined}},
  ]) assert.deepEqual(auditCoverage(routes, ['P02'], [observation]),
    ['P02: Back must reach the registered caller instance and section']);
  assert.deepEqual(auditCoverage(routes, ['P02'], [{...child, close: 'world'}]),
    ['P02: Close must reach the invoking scene']);
});

test('root observations require explicit absence of caller and Back', () => {
  const root = {...child, entry: {...child.entry, callerInstanceId: undefined}, caller: null, back: null};
  assert.deepEqual(auditCoverage(routes, ['P02'], [root]), []);
  assert.deepEqual(auditCoverage(routes, ['P02'], [{...root, back: caller}]), ['P02: root must have no Back']);
  assert.deepEqual(auditCoverage(routes, ['P02'], [{...root, entry: child.entry}]), ['P02: root must have no Back']);
});

test('missing destinations and observations fail independently', () => {
  assert.deepEqual(auditCoverage(registry(), ['P02'], []),
    ['Missing required observation: P02', 'P02: missing page bag.items']);
});

test('duplicate required cases, registrations and contextual observations fail', () => {
  assert.deepEqual(auditCoverage(registry(bag, npc, bag), ['P02', 'P02'], [child, child]),
    ['Duplicate page: bag.items', 'Duplicate required case ID', 'Duplicate observation: P02']);
});

test('the follow-up names every outstanding case and actor without changing historical IDs', () => {
  const {historical, actors, variants} = require('./menu-route-crosswalk');
  const rolloutHistorical = require('./menu-route-rollout-crosswalk');
  assert.deepEqual(Object.keys(historical), [
    'M001', 'M002', 'M003', 'M004', 'M005', 'M006', 'M007', 'M008',
    'M022', 'M023', 'M024', 'M026', 'M030', 'M036', 'M041', 'M046', 'M052', 'M053', 'M054', 'M058',
    'M081', 'M082', 'M083', 'M084', 'M085', 'M104', 'M105', 'M106', 'M107', 'M108', 'M109', 'M110',
    'M135', 'M136', 'M137', 'M138', 'M139', 'M141', 'M142', 'M146', 'M147', 'M148', 'M186',
    'M199', 'M200', 'M201', 'M202', 'M203', 'M204', 'M205', 'M206', 'M207', 'P02', 'P05',
    ...Object.keys(rolloutHistorical),
  ]);
  assert.deepEqual(Object.keys(actors), [
    'farmplant', 'fieldcat', 'estateinterior', 'landmark', 'poi', 'shipcargo', 'fish', 'board',
    'ltable', 'page', 'journal', 'dojo', 'traveler', 'sorrel', 'foe', 'casino', 'cache',
    'keeper', 'stairs', 'mon', 'dtravel', 'dlore', 'stock', 'node',
  ]);
  assert.ok(Object.values({...historical, ...actors}).every(record => record.source &&
    variants(record).every(([, variant]) => variant.kind === 'page' || variant.gesture || variant.reason)));
});

test('a named route needs the exact registered caller, command and declaration', () => {
  const {auditDeclarations, historical} = require('./menu-route-crosswalk');
  const seller = {id: 'shop.stallkeeper', sections: [{id: 'buy'}],
    actions: [{id: 'details', command: 'details'}]};
  const details = {id: 'market.details', sections: [], entryPoints: ['market-details']};
  const assembly = registry(seller, details);
  const from = {pageId: seller.id, section: 'buy', instanceId: 3};
  const root = {id: 'M108', entry: {pageId: details.id, callerInstanceId: 3}, caller: from,
    back: from, scene: 'Tallyport', close: 'Tallyport',
    actions: [{pageId: seller.id, actionId: 'details', command: 'details'}]};
  assert.deepEqual(auditCoverage(assembly, ['M108'], [root]), []);
  assert.match(auditCoverage(assembly, ['M108'], [{...root, actions: []}])[0], /missing observed command/);
  assert.match(auditCoverage(assembly, ['M108'], [{...root, caller: null, back: null}])[0], /expected caller/);
  const wrong = {...seller, actions: [{id: 'details', command: 'submit'}]};
  assert.deepEqual(auditDeclarations(registry(wrong, details), {M108: historical.M108}),
    ['M108: missing command shop.stallkeeper/details']);
});

test('World controls require named gestures and reject an invented menu', () => {
  const {historical, variants} = require('./menu-route-crosswalk');
  const observations = variants(historical.M022).map(([variant, {gesture, outcome}]) => ({
    id: 'M022', variant, gesture, outcome, scene: 'Tallyport',
    entry: null, caller: null, back: null, close: null,
  }));
  assert.deepEqual(auditCoverage(registry(), ['M022'], observations), []);
  assert.deepEqual(auditCoverage(registry(), ['M022'], observations.slice(0, -1)),
    ['Missing required observation: M022.cancel']);
  assert.match(auditCoverage(registry(), ['M022'], [
    {...observations[0], entry: {pageId: 'world.controls'}}, ...observations.slice(1),
  ])[0], /without a menu/);
});

test('P05 requires separate floor, overlay, stairs and protected-exit proof', () => {
  const {historical, variants} = require('./menu-route-crosswalk');
  const {P05} = historical;
  const map = {id: 'dungeon.map', sections: [], entryPoints: ['dungeon.minimap'],
    actions: [{id: 'dungeon.mapReturn', command: 'dungeon.mapReturn'}]};
  const checkpoint = {tile: [2, 3], floor: 0, instanceId: 7};
  const exitProtection = {before: checkpoint, after: {...checkpoint}, savedDungeonUnchanged: true};
  const observations = variants(P05).map(([variant, spec]) => ({
    id: 'P05', variant, scene: 'Bilge Vaults',
    entry: spec.pageId ? {pageId: spec.pageId, instanceId: 7} : null, caller: null, back: null,
    close: spec.pageId ? 'Bilge Vaults' : null,
    gesture: spec.gesture, outcome: spec.outcome, actions: spec.commands,
    ...(variant === 'protectedExit' ? {exitProtection} : {}),
  }));
  assert.deepEqual(auditCoverage(registry(map), ['P05'], observations), []);
  assert.deepEqual(auditCoverage(registry(map), ['P05'], observations.slice(0, 3)),
    ['Missing required observation: P05.protectedExit']);
  const exit = observations.at(-1);
  assert.deepEqual(auditCoverage(registry(map), ['P05'], [
    ...observations.slice(0, -1), {...exit, actions: []},
  ]), ['P05.protectedExit: missing observed command dungeon.map/dungeon.mapReturn']);
  for (const proof of [undefined, {...exitProtection, savedDungeonUnchanged: false},
    {...exitProtection, after: {...checkpoint, tile: [2, 4]}},
    {...exitProtection, after: {...checkpoint, instanceId: 8}}]) {
    assert.deepEqual(auditCoverage(registry(map), ['P05'], [
      ...observations.slice(0, -1), {...exit, exitProtection: proof},
    ]), ['P05.protectedExit: outward input must leave the invoking dungeon unchanged under the modal']);
  }
});

test('actor evidence preserves an unobserved branch even when other variants are observed', () => {
  const {auditActorCoverage} = require('./menu-route-coverage');
  const stock = {id: 'stock', scene: 'Tallyport', gesture: 'world.stockFeedback',
    outcome: 'show local creature feedback without opening a page', entry: null, caller: null, back: null, close: null};
  assert.deepEqual(auditActorCoverage(registry(), ['stock'], [stock]), []);
  const warning = {id: 'dungeon.interaction', sections: [], entryPoints: ['ltable']};
  assert.deepEqual(auditActorCoverage(registry(warning), ['ltable'], [{
    ...stock, id: 'ltable', variant: 'claim', gesture: 'dungeon.claimTravelNote',
    outcome: 'the claim is saved after the keeper is defeated',
  }]), ['Missing required observation: ltable.guarded']);
  assert.ok(auditActorCoverage(registry(), ['cache'], [{...stock, id: 'cache', variant: 'empty',
    gesture: 'world.inspectEmptyCache', outcome: 'show the already collected message without another reward'}])
    .includes('cache.locked: missing page loot.lock'));
});

test('named and dungeon collections cannot substitute for each other', () => {
  const menu = {id: 'bag.finds', sections: [], entryPoints: ['bag.namedRares', 'bag.dungeonFinds']};
  const root = {...bag, actions: [{id: 'bag.inspect', command: 'bag.inspect'}]};
  const from = {pageId: root.id, instanceId: 7};
  const observation = {id: 'M054', caller: from, back: from, close: 'Tallyport', scene: 'Tallyport',
    entry: {pageId: menu.id, callerInstanceId: from.instanceId, params: {collection: 'dungeon'}},
    actions: [{pageId: root.id, actionId: 'bag.inspect', command: 'bag.inspect'}]};
  assert.deepEqual(auditCoverage(registry(root, menu), ['M054'], [observation]), []);
  assert.deepEqual(auditCoverage(registry(root, menu), ['M054'], [
    {...observation, entry: {...observation.entry, params: {collection: 'named'}}},
  ]), ['M054: expected collection dungeon']);
});
test('M170 requires the animal Name command, the form save and Back to the same animal', () => {
  const animal = {id: 'farm.animal', sections: [], actions: [{id: 'farm-command', command: 'farm-command'}]};
  const form = {id: 'profession.form', sections: [], entryPoints: ['profession-native-form'],
    actions: [{id: 'form-save', command: 'form-save'}]};
  const stable = {id: 'farm.stable', sections: []};
  const caller = {pageId: animal.id, instanceId: 7};
  const entry = {pageId: form.id, callerInstanceId: caller.instanceId};
  const open = {pageId: animal.id, actionId: 'farm-command', command: 'farm-command', targetId: 'name'};
  const save = {pageId: form.id, actionId: 'form-save', command: 'form-save'};
  const observed = {id: 'M170', entry, caller, back: caller, scene: 'farm', close: 'farm', actions: [open, save]};
  const audit = observation => auditCoverage(registry(animal, form, stable), ['M170'], [observation]);
  assert.deepEqual(audit(observed), []);
  assert.deepEqual(audit({...observed, actions: [{...open, targetId: 'release'}, save]}),
    ['M170: missing observed command farm.animal/farm-command']);
  assert.deepEqual(audit({...observed, actions: [open]}),
    ['M170: missing observed command profession.form/form-save']);
  const wrongCaller = {...caller, pageId: stable.id};
  assert.deepEqual(audit({...observed, caller: wrongCaller, back: wrongCaller}), ['M170: expected caller farm.animal']);
  assert.deepEqual(audit({...observed, back: {...caller, instanceId: 8}}),
    ['M170: Back must reach the registered caller instance and section']);
});

test('a scene variant in a mixed case can be audited without menu declarations', () => {
  const {auditSceneObservation} = require('./menu-route-coverage');
  const observed = {
    id: 'P05', variant: 'transition', entry: null, caller: null, back: null,
    scene: 'Bilge Vaults', close: null, gesture: 'dungeon.crossStairs', outcome: 'arrived on the selected floor',
  };
  assert.deepEqual(auditSceneObservation(observed), []);
  assert.match(auditSceneObservation({...observed, variant: 'overlay'})[0], /no declared scene gesture/);
  assert.match(auditSceneObservation({...observed, outcome: 'same floor'})[0], /expected scene gesture/);
  assert.match(auditSceneObservation({...observed, entry: {pageId: 'dungeon.map'}})[0], /without a menu/);
});
