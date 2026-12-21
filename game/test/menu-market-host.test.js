const assert = require('node:assert/strict');
const test = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const Farm = require('../src/farm');
const FarmField = require('../src/farm_field');
const OutdoorEcology = require('../src/outdoor_ecology');
const Market = require('../src/menu_market');
const Host = require('../src/menu_market_host');

function fixture(shop = false, healer = false) {
  let farm = Farm.create(), current, waiting, failSave = false, reachable = true, saves = 0, after;
  let scope = { actorId: 'actor', worldId: 0, sessionId: 'session' };
  farm.gold = 20;
  const vendor = { kind: healer ? 'healer' : shop ? 'stallkeep' : 'farmmarket', r: 1, hid: 'vendor', x: 2, y: 3 };
  const actor = { region: 1, gold: 15, farmGoods: { [Farm.sample('oats')]: 7 }, bank: { gold: 5 }, mats: { hide: 3 },
    stall: { r: 1, n: 0, stock: [{ id: 'sword', name: 'Sword', price: 8 }, { id: 'shield', name: 'Shield', price: 7 }] },
    inv: [{ id: 'club', name: 'Club', value: 4 }, { id: 'worn', name: 'Worn', value: 5 },
      { id: 'charter', name: 'Charter', value: 3, charter: true }],
    eq: { weapon: 'worn' }, gd: 2, codex: {} };
  const FarmScreen = runInNewContext(readFileSync(require.resolve('../src/farm_screen'), 'utf8') + '\nFarmScreen;', {
    Farm, FarmField, OutdoorEcology, FieldJournal: { books: {} }
  });
  const screen = FarmScreen.create({ farm: () => farm, character: () => actor, reach: () => reachable, bagLimit: 100 });
  function farmCommit(operation) {
    const beforeActor = structuredClone(actor), beforeFarm = structuredClone(farm);
    const result = operation();
    if (result === true && !failSave) {
      saves++;
      return true;
    }
    Object.assign(actor, beforeActor);
    farm = beforeFarm;
    return failSave ? 'Save refused.' : result;
  }
  let parent;
  const navigation = {
    current: () => structuredClone(current),
    open(entry) { current = { ...entry, instanceId: 1 }; },
    push(entry) { parent = current; current = { ...entry, instanceId: 2, callerInstanceId: parent.instanceId }; },
    back() { current = parent; },
    selectSection(section) { current.section = section; }
  };
  const healerSource = readFileSync(require.resolve('../src/game'), 'utf8');
  const healerContext = { S: actor, registeredContactAllowed: () => reachable, maxHp: () => 50,
    estateMoney: value => value + ' gold', weightLabel: () => 'Weight 150 g total' };
  function loadHealer(name) {
    const start = healerSource.indexOf('  function ' + name + '(');
    const end = healerSource.indexOf('\n  }', start);
    assert.ok(start >= 0 && end > start);
    return runInNewContext('(' + healerSource.slice(start, end + 4) + ')', healerContext);
  }
  healerContext.healerOffer = loadHealer('healerOffer');
  actor.bandages = 994;
  actor.tonics = 1;
  const host = Host.create({
    healerMerchant: loadHealer('healerMerchant'),
    bindHealerWounds: entity => ({ status: entity === vendor ? 'ok' : 'rejected' }),
    actor: () => actor, world: () => 0, vendor: () => vendor,
    merchantContext: () => ({ actor, world: 0, vendor, inReach: reachable }),
    saleVendor: () => reachable && vendor, currentScope: () => scope, navigation: () => navigation,
    farmScreen: screen, farmCommit,
    async castTransaction(change) {
      if (waiting) await waiting;
      let result;
      return farmCommit(() => Boolean(result = change())) === true ? result : null;
    },
    supportsTimedFishing: () => true, day: () => 1, price: it => it.price, worth: it => it.value,
    have: key => actor.mats[key], give: item => actor.inv.push(item), gid: () => 'sell',
    shop: shop ? { providers: [], context() {}, gearFacts: () => ({ details: 'Weight 2.5 kg\n+3% defence' }) } : undefined,
    places: {
      contactFields: entry => ({ contactId: entry.contactId, npcId: entry.npcId, instanceId: entry.instanceId, region: 1 }),
      services: context => [{ id: 'reidoats', label: context.region === 1 ? 'Show oats' : 'Unavailable', prominent: true }],
      performService: (id, context) => ({ id, contactId: context.contactId })
    },
    afterTrade: result => { after = result; }
  });
  const market = Market.create(host);
  host.open(vendor, healer ? 'shop.healer' : shop ? 'shop.stallkeeper' : 'market', healer || shop ? 'buy' : 'sell', { contactId: 'contact:1', npcId: 'npc:2' });
  return { actor, host, market, screen, vendor, navigation, farm: () => farm, entry: navigation.current,
    saves: () => saves, after: () => after, changeScope: () => { scope = { ...scope, sessionId: 'next' }; },
    failSave: value => { failSave = value; }, reachable: value => { reachable = value; },
    wait: promise => { waiting = promise; } };
}

test('stall stock keeps gear facts in its illustrated inspection', async () => {
  const f = fixture(true);
  const catalogue = f.market.view(f.entry());
  assert.equal(catalogue.layout, 'full');
  const stock = catalogue.rows.find(row => row.id === 'sword');
  assert.equal(stock.note, undefined);
  assert.equal(stock.detailsActionId, 'details');
  await f.market.dispatch(stock.detailsActionId, stock.id, f.entry());
  const inspection = f.market.view(f.entry());
  assert.equal(inspection.details, 'Weight 2.5 kg\n+3% defence');
  assert.equal(inspection.detailAmount.amount, 8);
  assert.equal(inspection.layout, undefined);
  assert.equal(f.actor.gold, 15);
  assert.equal(f.saves(), 0);
});

for (const quantity of [1, 5]) {
  test('live farm sale of ' + quantity + ' oats updates the household balance and daily usage once', async () => {
    const f = fixture();
    f.farm().stands[1] = Farm.stand();
    const beforeStand = structuredClone(f.farm().stands[1]);
    const entry = f.entry();
    f.market.dispatch(quantity === 1 ? 'toggle' : 'max', 'oats', entry);
    const result = await f.market.dispatch('submit', null, f.entry());
    assert.equal(result.receipt.total, quantity * 2);
    assert.equal(result.receipt.recipient, 'Household wallet');
    assert.equal(f.farm().gold, 20 + quantity * 2);
    assert.equal(f.farm().baker.sold, quantity);
    assert.equal(f.actor.farmGoods[Farm.sample('oats')], 7 - quantity);
    assert.equal(f.actor.gold, 15);
    assert.equal(f.saves(), 1);
    assert.deepEqual(f.farm().stands[1], beforeStand);
    assert.equal(f.market.view(f.entry()).dock, null);
    assert.equal(f.market.view(f.entry()).message,
      'Baker paid your household ' + quantity * 2 + ' gold for ' + quantity +
      ' oat bundle' + (quantity === 1 ? '' : 's') + '.');
    if (quantity === 5) assert.equal(f.market.view(f.entry()).rows[0].enabled, false);
  });
}

test('live mixed stallkeeper buys use exact combined cash and sell only eligible lines', async () => {
  const f = fixture(true);
  f.market.dispatch('select-all', null, f.entry());
  f.actor.stall.stock.reverse();
  assert.equal((await f.market.dispatch('submit', null, f.entry())).receipt.total, 15);
  assert.equal(f.actor.gold, 0);
  assert.deepEqual(f.actor.stall.stock, []);
  assert.ok(f.actor.inv.some(item => item.id === 'shield'));
  f.navigation.selectSection('sell');
  assert.ok(!f.market.view(f.entry()).rows.some(row => ['worn', 'charter'].includes(row.id)));
  f.market.dispatch('toggle', 'club', f.entry());
  f.market.dispatch('max', 'hides', f.entry());
  f.market.dispatch('review-sale', null, f.entry());
  assert.equal(f.entry().pageId, 'market.sale-review');
  assert.equal(f.actor.gold, 0);
  f.actor.inv.find(item => item.id === 'club').value = 6;
  assert.equal(f.market.view(f.entry()).dock.actions[0].enabled, false);
  assert.match((await f.market.dispatch('confirm-sale', null, f.entry())).reason, /current unit price/);
  assert.equal(f.actor.gold, 0);
  assert.equal(f.saves(), 1);
  f.navigation.back();
  assert.ok(f.market.view(f.entry()).rows.find(row => row.id === 'club').selected);
  f.actor.inv.find(item => item.id === 'club').value = 4;
  f.market.dispatch('review-sale', null, f.entry());
  assert.equal((await f.market.dispatch('confirm-sale', null, f.entry())).receipt.total, 13);
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(f.actor.gold, 13);
  assert.equal(f.actor.gd, 3);
  assert.equal(f.actor.mats.hide, 0);
  assert.equal(f.saves(), 2);
  assert.equal(f.after().advanceGuide, true);
  assert.equal(f.after().receipt.advanceGuide, true);
});

test('live failed save restores the wallet, inventory and allowance and permits retry', async () => {
  const f = fixture();
  f.market.dispatch('max', 'oats', f.entry());
  f.failSave(true);
  assert.match((await f.market.dispatch('submit', null, f.entry())).reason, /Save refused/);
  assert.deepEqual([f.farm().gold, f.actor.farmGoods[Farm.sample('oats')], f.saves()], [20, 7, 0]);
  assert.equal(f.farm().baker.sold, 0);
  assert.equal(f.market.view(f.entry()).dock.summary, '5 oat bundles');
  assert.deepEqual(f.market.view(f.entry()).dock.amount, { amount: 10, sign: '+' });
  f.failSave(false);
  assert.equal((await f.market.dispatch('submit', null, f.entry())).status, 'committed');
  assert.equal(f.saves(), 1);
});

test('asynchronous character transaction blocks exit and refuses stale scope before save', async () => {
  const f = fixture(true);
  let release;
  f.wait(new Promise(resolve => { release = resolve; }));
  f.market.dispatch('toggle', 'sword', f.entry());
  const order = f.market.dispatch('submit', null, f.entry());
  const page = f.market.pages.find(item => item.id === 'shop.stallkeeper');
  assert.equal(page.exitPolicy.guard(f.entry()).status, 'block');
  assert.match(f.market.dispatch('submit', null, f.entry()).reason, /pending/);
  f.changeScope();
  release();
  assert.equal((await order).status, 'rejected');
  assert.equal(f.actor.gold, 15);
  assert.equal(f.saves(), 0);
});

test('live stand stock and withdrawal preserve direct-sale counters', () => {
  const f = fixture();
  const marketEntry = f.entry();
  f.navigation.selectSection('services');
  f.market.dispatch('stand', null, f.entry());
  const key = Farm.sample('oats');
  for (const crop of ['clover', 'carrot', 'pear', 'barley']) f.actor.farmGoods[Farm.sample(crop)] = 1;
  const rows = f.market.view(f.entry()).rows;
  assert.deepEqual(Array.from(rows, row => row.icon),
    ['oat-bundle', 'plant-clover', 'plant-carrot', 'plant-pear', 'plant-barley']);
  assert.ok(rows.every(row => row.price === null && row.pricePlaceholder === '—'));
  const run = (id, target = null) => f.market.dispatch(id, target, f.entry());
  assert.equal(run('rent').status, 'committed');
  run('details', key);
  run('stock', key);
  run('units-up');
  assert.equal(run('stand-apply').status, 'updated');
  const shelf = () => f.farm().stands[1].listings[key];
  assert.equal(shelf().stock, 2);
  assert.equal(f.market.view(f.entry()).rows.find(row => row.id === key).price, shelf().price);
  assert.equal(f.farm().gold, 12);
  const missed = f.host.performStand('withdraw', key, {}, f.entry(), { units: 3 });
  assert.equal(missed.status, 'rejected');
  assert.match(missed.reason, /quantity/);
  assert.equal(f.farm().stands[1].listings[key].stock, 2);
  run('reprice', key);
  run('ask-up');
  run('stand-apply');
  assert.equal(shelf().price, Math.max(1, Math.round(Farm.reference(1, key))) + 1);
  run('withdraw', key);
  run('stand-apply');
  assert.equal(shelf().stock, 1);
  const ask = shelf().price;
  run('withdraw', key);
  run('stand-apply');
  assert.equal(shelf().stock, 0);
  assert.equal(shelf().price, ask);
  const empty = f.market.view(f.entry()).rows.find(row => row.id === key);
  assert.equal(empty.price, 5);
  assert.equal(empty.pricePlaceholder, undefined);
  assert.equal(f.farm().baker.sold, 0);
  const result = f.market.dispatch('service', 'reidoats', marketEntry);
  assert.equal(result.contactId, marketEntry.contactId);
});

test('household wallet transfers use their own draft and persist once', () => {
  const f = fixture();
  f.navigation.selectSection('services');
  const services = f.market.view(f.entry());
  assert.equal(services.actionLayout, 'list');
  assert.equal(services.actions[0].id, 'stand');
  assert.ok(services.actions.some(action => action.id === 'funds'));
  assert.ok(!services.actions.some(action => action.id === 'bankin'));
  assert.equal(f.market.dispatch('bankin', null, f.entry()).status, 'rejected');
  f.market.dispatch('funds', null, f.entry());
  const page = f.market.pages.find(item => item.id === f.entry().pageId);
  assert.equal(page.id, 'market.services.funds');
  assert.deepEqual(f.market.view(f.entry()).actions.map(action => action.id),
    ['cashin', 'bankin', 'cashout', 'bankout']);
  f.market.dispatch('bankin', null, f.entry());
  assert.equal(page.exitPolicy.guard(f.entry()).status, 'confirm');
  f.market.dispatch('wallet-more', null, f.entry());
  assert.equal(f.market.dispatch('wallet-apply', null, f.entry()).status, 'committed');
  assert.deepEqual([f.farm().gold, f.actor.bank.gold, f.actor.gold, f.saves()], [22, 3, 15, 1]);
  assert.equal(page.exitPolicy.guard(f.entry()).status, 'allow');

  for (const operation of ['cashin', 'cashout', 'bankout']) {
    f.market.dispatch(operation, null, f.entry());
    assert.equal(f.market.dispatch('wallet-apply', null, f.entry()).status, 'committed');
  }
  assert.deepEqual([f.farm().gold, f.actor.bank.gold, f.actor.gold, f.saves()], [21, 4, 15, 4]);
  f.market.dispatch('bankin', null, f.entry());
  f.reachable(false);
  assert.equal(f.market.dispatch('wallet-apply', null, f.entry()).status, 'rejected');
  assert.deepEqual([f.farm().gold, f.actor.bank.gold, f.actor.gold, f.saves()], [21, 4, 15, 4]);
});
test('integrated market keeps the initialized shop and its provider factories once', () => {
  const factory = { create: () => ({ pages: [] }) };
  const farm = {}, profession = {};
  const shop = { context: () => ({}), providers: [factory], farm, profession };
  const market = Host.create({ shop, farmMenus: {}, professionMenus: {} });
  assert.equal(market.shop, shop);
  assert.equal(market.farm, farm);
  assert.equal(market.profession, profession);
  assert.deepEqual(market.providers, [factory]);
});
test('registered merchant services take precedence over duplicate legacy routes', () => {
  let legacyCalls = 0;
  const entry = { pageId: 'market', section: 'services', instanceId: 7 };
  const market = Host.create({
    shop: {
      context: () => ({}), providers: [],
      ownsMarketService: id => id === 'market.bookseller',
      marketServices: () => [{ id: 'market.bookseller', label: 'Field books' }],
      marketService: (id, frame) => ({ status: 'ok', id, frame })
    },
    places: {
      services: () => [{ id: 'market.bookseller', label: 'Legacy books' }, { id: 'reidoats', label: 'Show oats' }],
      performService: () => { legacyCalls++; }
    },
    navigation: () => ({ current: () => entry })
  });
  assert.deepEqual(market.services({}).map(row => row.label), ['Show oats', 'Field books']);
  assert.deepEqual(market.performService('market.bookseller', {}), { status: 'ok', id: 'market.bookseller', frame: entry });
  assert.equal(legacyCalls, 0);
  market.performService('reidoats', {});
  assert.equal(legacyCalls, 1);
});

test('healer sells a reviewed mixed basket with atomic rollback and no Sell section', async () => {
  const f = fixture(false, true);
  const { market, actor, vendor } = f;
  const call = (id, target) => market.dispatch(id, target, f.entry());
  const view = () => market.view(f.entry());
  const amounts = () => [actor.gold, actor.bandages, actor.tonics];
  const before = amounts();
  const page = market.pages.find(item => item.id === 'shop.healer');
  assert.deepEqual(page.sections.map(item => item.id), ['buy', 'services']);
  assert.equal(call('section', 'sell').status, 'rejected');
  assert.deepEqual(view().rows.map(row => [row.id, row.icon, row.price]), [
    ['town-draught', 'draught', 10], ['town-bandages', 'bandage', 1]
  ]);

  call('toggle', 'town-draught');
  call('toggle', 'town-bandages');
  assert.equal(view().dock.amount.amount, 11);
  call('increase', 'town-bandages');
  assert.equal(view().dock.amount.amount, 12);
  call('max', 'town-bandages');
  const bandages = view().rows.find(row => row.id === 'town-bandages');
  assert.equal(bandages.count, '5');
  assert.equal(bandages.quantity, undefined);
  assert.equal(view().actions.some(action => action.id === 'select-all'), false);
  const reviewAction = view().dock.actions.find(action => action.id === 'review-purchase');
  assert.equal(reviewAction.label, 'Review');
  assert.equal(reviewAction.accessibleLabel, 'Review purchase');
  assert.equal(call('increase', 'town-bandages').status, 'rejected');
  assert.equal(call('submit').status, 'rejected');
  call('review-purchase');
  assert.equal(f.entry().pageId, 'shop.healer.review');
  assert.equal(view().dock.amount.amount, 13);
  assert.equal(view().rows.find(row => row.id === 'town-bandages').count, 5);
  assert.equal(view().rows.find(row => row.id === 'town-bandages').price, 3);
  f.navigation.back();
  assert.deepEqual(amounts(), before);

  call('review-purchase');
  vendor.r = 2;
  assert.equal(view().dock.actions[0].enabled, false);
  assert.ok(view().dock.actions[0].reason, 'the renderer requires a reason for a disabled confirmation');
  const stale = await call('confirm-purchase');
  assert.equal(stale.status, 'rejected');
  assert.match(stale.reason, /unavailable|unit price|gold/i);
  assert.deepEqual(amounts(), before);
  vendor.r = 1;
  f.reachable(false);
  assert.equal((await call('confirm-purchase')).status, 'rejected');
  f.reachable(true);
  f.failSave(true);
  assert.equal((await call('confirm-purchase')).status, 'rejected');
  assert.deepEqual(amounts(), before);
  assert.equal(f.saves(), 0);

  f.failSave(false);
  let releaseSave;
  f.wait(new Promise(resolve => { releaseSave = resolve; }));
  const first = call('confirm-purchase');
  const pending = view().dock.actions[0];
  assert.equal(pending.enabled, false);
  assert.equal(pending.reason, 'Saving your purchase.');
  assert.equal(f.entry().pageId, 'shop.healer.review');
  assert.equal((await call('confirm-purchase')).status, 'rejected');
  releaseSave();
  assert.equal((await first).status, 'committed');
  assert.deepEqual(amounts(), [2, 999, 2]);
  assert.equal(f.saves(), 1);
});


test('healer Max spends the remaining purse on individual bandages at the rounded line rate', async () => {
  const f = fixture(false, true);
  f.actor.gold = 12;
  f.actor.bandages = 990;
  const call = (id, target) => f.market.dispatch(id, target, f.entry());
  const view = () => f.market.view(f.entry());
  call('toggle', 'town-draught');
  call('toggle', 'town-bandages');
  call('max', 'town-bandages');
  const row = view().rows.find(item => item.id === 'town-bandages');
  assert.equal(row.count, '3');
  assert.equal(row.price, 2);
  assert.equal(view().dock.amount.amount, 12);
  assert.equal(view().dock.actions.find(item => item.id === 'increase').enabled, false);
  call('review-purchase');
  assert.equal((await call('confirm-purchase')).status, 'committed');
  assert.deepEqual([f.actor.gold, f.actor.bandages, f.actor.tonics], [0, 993, 2]);
});
