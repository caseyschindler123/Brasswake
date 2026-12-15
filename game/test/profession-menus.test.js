const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const kits = require('../src/profession_kit_view.js');
const navigation = require('../src/profession_menu_navigation.js');
const merchants = require('../src/profession_merchant_view.js');

test('Bag has five permanent kit positions and distinguishes unowned and upgraded kits', () => {
  const html = kits.renderBagSlots([{id: 'crafting', tier: 3}]);
  assert.equal((html.match(/data-a="professionkit"/g) || []).length, 5);
  assert.equal((html.match(/aria-label="[^"]+ · Unowned"/g) || []).length, 4);
  assert.match(html, /aria-label="Tackle Box · Unowned"/);
  assert.match(html, /aria-label="Artisan’s Toolbox · Tier 3"/);
  assert.equal(html.replace(/<[^>]*>/g, '').trim(), '');
  assert.match(html, /data-tier="3".*data-k="crafting"/);
});

test('kit renders counts, capacity, tabs and the current reference without exposing other tabs', () => {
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
  const root = kits.renderKit(model);
  assert.match(root, /1 \/ 2 used · 1 free/);
  assert.match(root, /Spinner ×5/);
  assert.doesNotMatch(root, /Channel Herring/);
  const detail = kits.renderKit(model, {tabId: 'supplies', itemId: 'lure&1'});
  assert.match(detail, /Equipped.*Selected/);
  assert.match(detail, /data-ref="lure&amp;1"[^>]* disabled/);
  assert.match(detail, /Finish your cast/);
});

test('only the matching kit renders a guide, with a read-only locked cover and one free entry', () => {
  const locked = kits.renderKit({id: 'field', tier: 1, book: {owned: false, seller: '<seller>', price: 100}});
  assert.match(locked, /100 gold at &lt;seller&gt;/);
  assert.doesNotMatch(locked, /data-a="professionbook"/);
  assert.match(kits.renderKit({id: 'field', book: {owned: true}}), /data-id="plants"/);
  assert.match(kits.renderKit({id: 'taming', book: {freeEntryId: 'a11'}}), /data-id="creatures"\s+data-entry="a11"/);
  assert.doesNotMatch(kits.renderKit({id: 'alchemy', book: {owned: true}}), /profession-book/);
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
