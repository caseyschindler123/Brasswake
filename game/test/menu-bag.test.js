
const test = require('node:test');
const assert = require('node:assert/strict');
const MenuBag = require('../src/menu_bag');
const Inventory = require('../src/profession_inventory');
const FieldKits = require('../src/field_kits');
const { kits } = require('../src/profession_kit_view');

function fixture(guide = {}) {
  const context = {
    actor: { uid: 'gardener', gold: 0, inv: [], farmGoods: {} },
    worldId: 0, farm: { books: {} }, kitId: 'field',
    inventory: Inventory, goodInfo: () => ({ name: 'Oat seed' })
  };
  const quote = Inventory.quote(context, { kind: 'grant', kitId: 'field',
    tool: { id: 'hoe-1', name: 'Hoe', kitId: 'field', group: 'tools' } });
  assert.equal(Inventory.apply(context, quote).ok, true);
  context.actor.farmGoods['seed:oats'] = 3;
  const bag = { items: [], equipment: [] };
  const calls = [];
  const host = {
    available: entry => entry.actorId === context.actor.uid,
    readBag: () => bag,
    readKitSlots: () => Object.entries(kits).map(([id, data]) => ({
      id, name: data.name, tier: Inventory.view(context.actor, 0, id).tier
    })),
    readKit: id => ({
      ...kits[id], ...FieldKits.getKitView(id, context),
      ...(id === 'field' && { book: { id: 'plants', title: 'Herbalist’s Atlas', price: 100, ...guide } })
    }),
    route: (intent, entry) => {
      calls.push({ intent, entry });
      return { status: 'ok' };
    },
    execute: intent => {
      calls.push({ intent });
      return { status: 'ok' };
    }
  };
  return { context, bag, calls, menu: MenuBag.create(host) };
}

const main = { pageId: 'bag.items', actorId: 'gardener' };
const satchel = { ...main, pageId: 'bag.kit', params: { kitId: 'field' } };

test('Bag inspection highlights one live row in the same visit without equipping it', () => {
  const { bag, menu } = fixture();
  const page = { ...main, instanceId: 41 };
  bag.items = ['key','draught'].map(id => ({id, name:id, container:'supplies', count:2}));
  const rows = menu.view(page).rows;
  assert.equal(menu.view(page).inventory.inspectedRowId, undefined);
  for (const row of rows.slice(0, 2)) {
    assert.equal(menu.dispatch('bag.inspect', row.id, page).status, 'ok');
    assert.equal(menu.view(page).inventory.inspectedRowId, row.id);
    assert.equal(menu.view(page).rows.find(r => r.id === row.id).selected, undefined);
  }
  assert.equal(menu.view({ ...page, instanceId:42 }).inventory.inspectedRowId, undefined);
  bag.items.pop();
  assert.equal(menu.view(page).inventory.inspectedRowId, undefined);
});

test('Bag sections and Field Satchel route through stable return targets', () => {
  const { context, calls, menu } = fixture();
  const before = structuredClone(context.actor);
  const entry = { ...main, callerId: 'npc.farm' };
  assert.equal(menu.pages.find(page => page.id === 'bag.items').sections.length, 0);
  assert.equal(menu.view(entry).rows.filter(row => row.actionId === 'bag.openKit').length, 5);
  assert.equal(menu.view(entry).rows.find(row => row.id === 'fishing').count, 'Unowned');
  menu.dispatch('bag.openKit', 'field', entry);
  assert.deepEqual(calls.pop(), { entry, intent: {
    type: 'push', pageId: 'bag.kit', params: { kitId: 'field' }, returnFocusId: 'field'
  } });
  const oat = menu.view(satchel).rows.find(row => row.label.includes('Oat seed'));
  assert.equal(oat.count, 3);
  menu.dispatch('bag.inspect', oat.id, satchel);
  const { intent } = calls.pop();
  assert.equal(intent.returnFocusId, oat.id);
  const detail = { ...satchel, ...intent };
  assert.equal(menu.view(detail).title, 'Oat seed');
  assert.deepEqual(context.actor, before);
});

test('equipment inspection offers one read-only breakdown and opens insurance help without executing gear commands', () => {
  const { bag, calls, menu } = fixture();
  const insurance = { id: 'gear.insurance', label: 'Insure · 5 gold per fall', ref: { id: 'armor-1', fee: 5 } };
  const item = {
    id: 'armor-1', container: 'gear', name: 'Travel coat',
    equipment: { breakdown: [{ label: 'Base', value: '+2% defence' }] },
    actions: [insurance]
  };
  bag.items.push(item);
  const entry = { ...main, pageId: 'bag.item', instanceId: 1,
    params: { sourceSection: 'items', rowId: JSON.stringify(['items', 'gear', item.id]) } };
  const details = menu.view(entry);
  assert.equal(details.workspaceLabel, 'Equipment details');
  assert.equal(typeof details.workspace.mount, 'function');
  assert.deepEqual(details.dock.actions.map(action => action.id), ['bag.itemAction', 'bag.insuranceHelp']);
  assert.equal(menu.dispatch('bag.insuranceHelp', undefined, entry).status, 'ok');
  const help = { ...entry, ...calls.pop().intent };
  const helpView = menu.view(help);
  assert.equal(helpView.title, 'Equipment insurance');
  assert.match(helpView.details, /from your bank each time you fall/);
  assert.equal(helpView.dock, undefined);
  assert.equal(menu.dispatch('bag.itemAction', JSON.stringify([insurance.id, insurance.ref]), help).status, 'rejected');
  assert.equal(calls.length, 0);
  item.actions = [];
  assert.equal(menu.dispatch('bag.insuranceHelp', undefined, entry).status, 'rejected');
});

test('kit actions preserve the live adapter reference and guard lost items and locked guides', () => {
  const { calls, menu, context } = fixture();
  const hoe = menu.view(satchel).rows.find(row => row.label === 'Hoe' && row.group === 'Tools');
  menu.dispatch('bag.inspect', hoe.id, satchel);
  const detail = { ...satchel, ...calls.pop().intent };
  const equip = menu.view(detail).dock.actions[0];
  menu.dispatch(equip.id, equip.targetId, detail);
  const { intent } = calls.pop();
  assert.equal(intent.type, 'kit.action');
  assert.equal(intent.operation, 'field-select-tool');
  assert.equal(intent.ref, intent.itemId);
  assert.equal(JSON.parse(intent.ref).id, 'hoe-1');
  assert.equal(menu.dispatch(equip.id, equip.targetId, { ...detail, actorId: 'other' }).status, 'rejected');
  assert.equal(menu.dispatch('bag.readGuide', 'plants', satchel).status, 'rejected');
  assert.equal(calls.length, 0);
  const kitView = menu.view(satchel);
  assert.equal(kitView.rows.find(row => row.id === 'plants').note, '100 gold at a field bookseller');
  assert.equal(kitView.rows.find(row => row.id === 'plants').actionId, undefined);
  assert.equal(kitView.dock, undefined);
  const rows = kitView.rows;
  assert.equal(rows.some(row => row.id === hoe.id), true);
  assert.ok(menu.view(satchel).inventory.groups.some(group => group.capacity?.used === 1));
  const ref = JSON.parse(intent.ref);
  Inventory.apply(context, Inventory.quote(context, { kind: 'consume', kitId: 'field', ref, count: 1 }));
  assert.equal(menu.dispatch(equip.id, equip.targetId, detail).status, 'rejected');
  assert.equal(calls.length, 0);
});

test('Bag capacity limits empty wells in both groups while carried stacks stay usable', () => {
  const { bag, menu } = fixture();
  bag.items=[{ id: 'tonic', name: 'Healing Draught', container: 'supplies', count: 3 }];
  for (const used of [59, 60]) {
    bag.capacity={used,max:60};
    const view=menu.view(main);
    assert.deepEqual(view.inventory.groups.slice(0,2).map(group=>group.emptyLimit),[60-used,60-used]);
    const stack=view.rows.find(row=>row.label==='Healing Draught');
    assert.equal(stack.count,3);
    assert.equal(stack.actionId,'bag.inspect');
    assert.notEqual(stack.enabled,false);
    assert.equal(view.actions.find(action=>action.id==='bag.capacity').label,'Inventory capacity');
  }
});

test('an available illustrated guide has one stable activation target', () => {
  for (const [guide, entryId] of [[{ owned: true }, undefined], [{ freeEntryId: 'wavy-cap' }, 'wavy-cap']]) {
    const { menu, calls } = fixture(guide);
    const view = menu.view(satchel);
    const books = view.rows.filter(row => row.actionId === 'bag.readGuide' || row.detailsActionId === 'bag.readGuide');
    assert.deepEqual(books, [{
      id: 'plants', label: 'Herbalist’s Atlas', group: 'Guide', icon: 'scroll', actionId: 'bag.readGuide'
    }]);
    assert.equal(view.rows.find(row => row.label === 'Hoe').actionId, 'bag.inspect');
    assert.equal(menu.dispatch('bag.readGuide', books[0].id, satchel).status, 'ok');
    assert.deepEqual(calls.pop().intent, { type: 'kit.guide', kitId: 'field', bookId: 'plants', entryId });
  }
});

test('same-name inventory rows remain distinct and dispatched actions re-resolve their target', () => {
  const { bag, calls, menu } = fixture();
  const item = { id: '1', name: 'Tonic', container: 'pack', actions: [{ id: 'use', label: 'Use', ref: 'tonic' }] };
  bag.items = [item, { ...item, container: 'pouch' }];
  const [pack, pouch] = menu.view(main).rows;
  assert.notEqual(pack.id, pouch.id);
  bag.items.reverse();
  menu.dispatch('bag.inspect', pack.id, main);
  const detail = { ...main, ...calls.pop().intent };
  const use = menu.view(detail).dock.actions[0];
  menu.dispatch(use.id, use.targetId, detail);
  assert.equal(calls.pop().intent.container, 'pack');
  bag.items = bag.items.filter(candidate => candidate !== item);
  assert.equal(menu.dispatch(use.id, use.targetId, detail).status, 'rejected');
  assert.equal(menu.view(detail).message, 'This item is no longer available.');
});

test('equipment and empty Bag views remain distinct from kit actions', () => {
  const { menu, bag } = fixture();
  bag.equipment.push({ id: 'sword-7', name: 'Sword', container: 'worn', selected: true });
  assert.equal(menu.view(main).message, 'No items here.');
  assert.equal(menu.view({ ...main, section: 'equipment' }).rows[0].selected, true);
  assert.equal(menu.dispatch('bag.openKit', 'field', main).status, 'ok');
  assert.equal(menu.dispatch('bag.section', 'bogus', main).status, 'rejected');
});

test('a full Field Satchel still exposes its actual stacks for inspection', () => {
  const { menu, context } = fixture();
  Object.assign(context.actor.farmGoods, { 'seed:beans': 1, 'crop:oats': 4, 'specimen:moth': 1 });
  const view = menu.view(satchel);
  assert.ok(view.inventory.groups.some(group => group.capacity?.used === 4 && group.capacity.max === 4));
  assert.equal(view.rows.filter(row => row.group === 'Seeds and specimens').length, 4);
});

test('kit tabs show only the active group and keep item inspection in that group', () => {
  const { context } = fixture();
  const host = {
    available: () => true,
    readKit: () => ({
      name: 'Kit', tier: Inventory.view(context.actor, 0, 'field').tier, activeTab: 'stored',
      tabs: [{ id: 'tools', label: 'Tools' }, { id: 'stored', label: 'Stored' }],
      groups: [
        { id: 'tools', tabId: 'tools', items: [{ id: 'hoe', name: 'Hoe' }] },
        { id: 'stock', tabId: 'stored', items: [{ id: 'oats', name: 'Oats' }] }
      ]
    }),
    selectKitTab: id => ({ status: 'ok', section: id })
  };
  const kitMenu = MenuBag.create(host);
  assert.deepEqual(kitMenu.view(satchel).rows.map(row => row.label), ['Oats']);
  assert.deepEqual(kitMenu.view(satchel).actions.map(action => action.targetId), ['tools', 'stored']);
  assert.equal(kitMenu.dispatch('bag.kitTab', 'tools', satchel).section, 'tools');
  assert.equal(kitMenu.dispatch('bag.kitTab', 'obsolete', satchel).status, 'rejected');
});

test('Bag and Field Satchel use the market icon for the oat bundle stack', () => {
  const { bag, context, menu } = fixture();
  bag.items.push(
    { id: 'crop:oats', container: 'farm', name: 'Oat bundle', icon: 'herb', count: 4 },
    { id: 'seed:oats', container: 'farm', name: 'Oat seed', icon: 'seed', count: 3 }
  );
  assert.deepEqual(menu.view(main).rows.filter(row => row.actionId === 'bag.inspect').map(row => [row.icon, row.count]), [
    ['oat-bundle', 4], ['seed', 3]
  ]);
  context.actor.farmGoods['crop:oats'] = 4;
  const bundle = menu.view(satchel).rows.find(row => row.icon === 'oat-bundle');
  assert.equal(bundle.count, 4);
});

test('inventory displays gold as one Items stack with the ordinary inventory quantity', () => {
  const { bag, menu } = fixture();
  bag.capacityText = '1 of 60 gear slots';
  bag.atlasHome = 'Riverside Cottage';
  bag.items = [
    { id: 'gold', name: 'Gold', container: 'purse', icon: 'gold', count: 25 },
    { id: 'bandage', name: 'Bandages', container: 'supplies', icon: 'bandage', count: 3 }
  ];
  const view = menu.view(main);
  assert.equal(view.inventory.layout, 'bag');
  assert.equal(view.balance, undefined);
  assert.equal(view.summary, '1 of 60 gear slots');
  assert.equal(view.inventory.atlasHome, 'Riverside Cottage');
  const [gold, bandages] = view.rows;
  assert.equal(gold.label, 'Gold');
  assert.equal(gold.icon, 'gold');
  assert.equal(gold.count, 25);
  assert.equal(view.inventory.groups.find(group => group.id === 'items').rowIds.includes(gold.id), true);
  assert.equal(bandages.label, 'Bandages');
  assert.equal(bandages.count, 3);
  assert.equal(bandages.detailsActionId, bandages.actionId);
});

test('Bag reveals only the carried gift with the tracked inventory identity', () => {
  const { bag, menu } = fixture();
  const gift = { id: 'gift', name: 'Sword', container: 'gear', icon: 'sword', gearSlot: 'weapon' };
  bag.items = [{ ...gift, id: 'other' }, { ...gift, container: 'supplies' }, gift];
  bag.trackedItemId = gift.id;
  const view = menu.view(main);
  assert.equal(view.surface, 'inventory');
  assert.equal(view.inventory.trackedRowId, view.inventory.groups[0].rowIds[1]);
  assert.equal(view.rows.find(row => row.id === view.inventory.trackedRowId).selected, undefined);
  bag.items.pop();
  assert.equal(menu.view(main).inventory.trackedRowId, undefined);
  bag.items.push(gift);
  delete bag.trackedItemId;
  assert.equal(menu.view(main).inventory.trackedRowId, undefined);
});

test('Tackle Box renders poles, lures and full catches with one optional shared bait well', () => {
  const fishing = { ...satchel, params: { kitId: 'fishing' } };
  const targets = [];
  const host = {
    available: () => true,
    readKit: () => ({ name: 'Tackle Box', tier: 1, compartmentKit: true, groups: [
      { id: 'poles', label: 'Poles', tabId: 'setup', items: [{ id: 'pole', name: 'Pole' }], capacity: { used: 1, max: 1 } },
      { id: 'lures', label: 'Lures', tabId: 'setup', items: [], capacity: { used: 0, max: 2 } },
      { id: 'bait', label: 'Bait', tabId: 'setup', items: [{ id: 'food:bread', name: 'Bread' }] },
      { id: 'catch', label: 'Catch', tabId: 'catch', capacity: { used: 10, max: 10 },
        items: Array.from({ length: 10 }, (_, index) => ({ id: 'fish-' + index, name: 'Fish' })) }
    ] }),
    route(intent) { targets.push(intent); return { status: 'ok' }; }
  };
  const menu = MenuBag.create(host);
  const view = menu.view(fishing);
  const [pole, lure, bait, catches] = view.inventory.groups;
  assert.equal(pole.capacity.used, 1);
  assert.equal(lure.capacity.used, 0);
  assert.equal(bait.capacity, undefined);
  assert.deepEqual(bait.rowIds, ['shared-bait']);
  assert.equal(bait.status, 'Optional');
  assert.equal(catches.rowIds.length, 10);
  assert.equal(menu.dispatch('bag.chooseBait', 'shared-bait', fishing).status, 'ok');
  assert.equal(menu.view({ ...fishing, ...targets.pop() }).rows[0].label, 'Bread');
});
