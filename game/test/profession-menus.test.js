const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const kits = require('../src/profession_kit_view.js');
const MenuBag = require('../src/menu_bag.js');
const navigation = require('../src/profession_menu_navigation.js');
const merchants = require('../src/profession_merchant_view.js');

test('Bag has five permanent kit positions and distinguishes unowned and upgraded kits', () => {
  const bag = MenuBag.create({
    readBag: () => ({ items: [] }),
    readKitSlots: () => Object.entries(kits.kits).map(([id, { name }]) => ({ id, name, tier: id === 'crafting' ? 3 : 0 }))
  }).view({ pageId: 'bag.items' });
  const ids = bag.inventory.groups.find(group => group.id === 'kits').rowIds;
  const rows = bag.rows.filter(row => ids.includes(row.id));
  assert.equal(rows.length, 5);
  assert.equal(rows.filter(kit => kit.unowned).length, 4);
  assert.equal(rows.find(kit => kit.id === 'fishing').label, 'Tackle Box');
  assert.deepEqual(rows.find(kit => kit.id === 'crafting'), {
    id: 'crafting', label: 'Artisan’s Toolbox', icon: undefined, actionId: 'bag.openKit',
    count: 'Tier 3', unowned: false
  });
});

test('kit projects counts, capacity and the current reference without exposing other tabs', () => {
  const model = {
    id: 'fishing', tier: 1, tabs: [{id: 'supplies', label: 'Supplies'}, {id: 'catch', label: 'Catch'}],
    groups: [
      {id: 'lures', label: 'Lures', tabId: 'supplies', capacity: {used: 1, max: 2},
        items: [{id: 'lure&1', name: 'Spinner', count: 5,
          comparison: [{label: 'Loss', current: '3%', candidate: '2%'}],
          actions: [{id: 'equip', label: 'Equip', ref: 'lure&1', reason: 'Finish your cast'}]}]},
      {id: 'catch', label: 'Catch', tabId: 'catch', items: [{id: 'fish', name: 'Channel Herring'}]}
    ]
  };
  const menus = MenuBag.create({ readKit: () => model });
  const params = { kitId: 'fishing' };
  const root = menus.view({ pageId: 'bag.kit', params });
  assert.equal(root.summary, undefined);
  assert.deepEqual(root.inventory.groups.find(group => group.id === 'lures').capacity, {used: 1, max: 2});
  assert.equal(root.rows.length, 1);
  assert.match(root.rows[0].label, /Spinner/);
  assert.equal(root.rows[0].count, 5);
  const detail = menus.view({ pageId: 'bag.item', params: { ...params, rowId: JSON.stringify(['lures','lure&1']) } });
  assert.match(detail.details, /Loss · 3% → 2%/);
  assert.equal(JSON.parse(detail.dock.actions[0].targetId)[1], 'lure&1');
  assert.equal(detail.dock.actions[0].enabled, false);
  assert.equal(detail.dock.actions[0].reason, 'Finish your cast');
});

test('only the matching kit offers an owned guide or its free entry', () => {
  const views = Object.fromEntries(Object.entries(kits.kits).map(([id, kit]) => [id, {
    ...kit, tier: 1, book: kit.book ? {
      id: kit.book[0], title: kit.book[1], price: 100, seller: '<seller>', freeEntryId: id === 'taming' ? 'a11' : undefined
    } : undefined
  }]));
  const opened = [];
  const menus = MenuBag.create({
    readKit: id => views[id], available: () => true,
    execute: command => { opened.push(command); return { status: 'ok' }; }
  });
  const entry = kitId => ({ pageId: 'bag.kit', params: { kitId } });
  const locked = menus.view(entry('field'));
  assert.equal(locked.rows.length, 1);
  assert.equal(locked.rows[0].note, '100 gold at <seller>');
  assert.equal(locked.rows[0].actionId, undefined);
  views.field.book.owned = true;
  assert.equal(menus.view(entry('field')).rows[0].id, 'plants');
  assert.equal(menus.dispatch('bag.readGuide', 'creatures', entry('taming')).status, 'ok');
  assert.equal(opened[0].entryId, 'a11');
  assert.equal(menus.view(entry('alchemy')).rows.length, 0);
  for (const kit of Object.values(kits.kits).filter(kit => kit.book)) {
    const art = readFileSync(path.resolve(__dirname, '../art/profession-books', kit.book[2] + '.png'));
    assert.equal(art.readUInt32BE(16), 192);
    assert.equal(art.readUInt32BE(20), 240);
  }
});

test('navigation restores the originating frame and rejects a different actor or world', () => {
  const actor = {};
  const history = navigation.create();
  history.begin(actor, 'world', {tab: 'bag'}, 'field');
  const view = {focusKey: 'item-oats', scroll: 220};
  history.push(actor, 'world', {itemId: 'oats'}, view);
  assert.equal(history.current(actor, 'world').itemId, 'oats');
  assert.equal(history.back(actor, 'world').view, view);
  assert.equal(history.origin().tab, 'bag');
  assert.equal(history.current(actor, 'other'), undefined);
  assert.equal(history.origin(), undefined);
});

test('merchant stock remains inspectable at 99 gold and confirmation gives an exact shortfall', () => {
  const row = {name: 'Fishing Waters', price: {label: '100 gold'}, command: {action: 'shopreview', data: {i: 0}}};
  assert.match(merchants.renderProductList([row]), /data-a="shopreview"/);
  const offer = {description: '', amount: 100, priceHTML: '100', gold: 99, offerId: '1'};
  assert.match(merchants.renderProductDetail(offer), /You need 1 more gold/);
  assert.match(merchants.renderProductDetail(offer), /data-id="1" disabled/);
  assert.doesNotMatch(merchants.renderProductDetail({...offer, gold: 100}), /disabled/);
});

test('offer confirmation checks identity, reach and fresh terms, and consumes once', () => {
  const session = merchants.createOfferSession();
  const context = {actor: {}, world: 'one', vendor: {}, inReach: true};
  const product = {};
  const stock = session.open(context);
  const {id} = session.review(context, product, '100');
  assert.equal(session.valid({...context, actor: {}}, stock), false);
  assert.equal(session.valid({...context, world: 'two'}, stock), false);
  assert.equal(session.valid({...context, vendor: {}}, stock), false);
  assert.equal(session.consume({...context, inReach: false}, id, product, '100'), false);
  assert.equal(session.consume(context, id, product, '101'), false);
  assert.equal(session.consume(context, id, product, '100'), false);
  const current = session.review(context, product, '100');
  assert.equal(session.consume(context, id, product, '100'), false);
  assert.equal(session.consume(context, current.id, product, '100'), true);
  assert.equal(session.consume(context, current.id, product, '100'), false);
  const old = session.review(context, product, '100');
  session.invalidate();
  session.open(context);
  assert.equal(session.consume(context, old.id, product, '100'), false);
});
