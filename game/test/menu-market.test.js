const assert = require('node:assert/strict');
const test = require('node:test');
const Market = require('../src/menu_market');

function fixture() {
  const state = { oats: 7, seeds: 0, sold: 0, gold: 20, cash: 50, day: 3, soldDay: 3,
    stand: { stock: 3, sold: 0, gross: 0 }, slots: 2, reached: true, allowed: true,
    farmSpace: 10, learned: false, hides: 3,
    stock: [{ id: 'sword', label: 'Sword', price: 8 }, { id: 'shield', label: 'Shield', price: 7 }],
    gear: [{ id: 'club', label: 'Club', price: 4, rarity: 'common' }, { id: 'worn', label: 'Worn', price: 2, equipped: true },
      { id: 'quest', label: 'Quest', price: 2, quest: true }, { id: 'rare', label: 'Rare', price: 2, unique: true },
      { id: 'reserved', label: 'Reserved', price: 2, reserved: true },
      { id: 'charter', label: 'Charter', price: 2, charter: true }] };
  const persist = (_entry, callback) => callback();
  const services = [
    { id: 'reidoats', label: 'Show oats', prominent: true },
    ...['fish', 'supplies', 'books', 'learn', 'jobs'].map(id => ({ id, label: id }))
  ];
  const host = {
    context(entry) {
      const shop = entry.pageId === 'shop.stallkeeper';
      return { actor: 'casey', world: 'world', vendor: entry.vendor ?? 'town',
        vendorName: shop ? 'Stallkeeper' : 'Baker', day: state.day,
        reason: !state.reached ? 'Out of reach.' : !state.allowed ? 'Trading is unavailable.' : null,
        balance: shop ? state.cash : state.gold, oats: state.oats, seeds: state.seeds,
        allowance: 5 - (state.soldDay === state.day ? state.sold : 0), farmSpace: state.farmSpace,
        stock: state.stock, gear: state.gear, bagSpace: state.slots, hides: state.hides, hidePrice: 3 };
    },
    commitFarm: persist,
    commitCharacter: persist,
    applyFarm(_entry, order, context) {
      const [line] = order.lines;
      if (context.direction === 'sell') {
        state.oats -= line.quantity;
        if (state.soldDay !== state.day) state.sold = 0;
        state.soldDay = state.day;
        state.sold += line.quantity;
      } else state.seeds += line.quantity;
      state.gold = order.balance;
      return { status: 'committed', changes: order.lines };
    },
    applyCharacter(_entry, order, context) {
      for (const { id, quantity } of order.lines) {
        if (context.direction === 'buy') state.stock = state.stock.filter(item => item.id !== id);
        else if (id === 'hides') state.hides -= quantity;
        else state.gear = state.gear.filter(item => item.id !== id);
      }
      state.cash = order.balance;
      return { status: 'committed', changes: order.lines };
    },
    services: context => services.filter(service => service.id !== 'reidoats' ||
      context.vendorName === 'Baker' && !state.learned),
    performService: id => ({ intent: 'service', id }),
    stand: () => ({
      summary: 'Stand independently leased',
      rows: [{ id: 'oats', label: 'Oat bundle', count: state.stand.stock + ' listed' }],
      actions: [{ id: 'stock', targetId: 'oats', label: 'Stock' }]
    }),
    performStand: (id, targetId) => ({ intent: 'stand', id, targetId }),
    selectSection: (id, _entry, dirty) => ({ intent: 'section', id, dirty }),
    current: () => state.active,
    openPage: (id, _entry, fields) => ({ intent: 'open', id, fields }),
    openDetails: offer => ({ intent: 'details', target: offer.id })
  };
  return { state, host, market: Market.create(host) };
}

for (const quantity of [1, 5]) {
  test('direct sale of ' + quantity + ' oats affects household proceeds and daily usage only', async () => {
    const { market, state } = fixture();
    const entry = { instanceId: 1, pageId: 'market', section: 'sell' };
    const initial = market.view(entry);
    assert.equal(initial.listKind, 'trade');
    assert.deepEqual([initial.itemLabel, initial.countLabel, initial.priceLabel], ['Item', 'In bag', 'Each']);
    assert.deepEqual(initial.balance, { label: 'Household', amount: 20 });
    assert.equal(initial.rows[0].count, 7);
    assert.equal(initial.rows[0].note, 'Sell up to 5 today');
    assert.equal(initial.rows[0].detailsActionId, 'details');
    market.dispatch(quantity === 1 ? 'toggle' : 'max', 'oats', entry);
    const dock = market.view(entry).dock;
    assert.equal(dock.actions.find(action => action.id === 'submit').label, 'Sell');
    assert.equal(dock.summary, quantity === 1 ? '1 selected' : '5 oat bundles');
    assert.deepEqual(dock.amount, { amount: quantity * 2, sign: '+' });
    assert.equal(market.view(entry).rows[0].quantity, undefined);
    assert.equal(market.view(entry).rows[0].note, 'Limit 5 today');
    assert.equal(market.view(entry).rows[0].count, 7);
    assert.deepEqual(dock.actions.slice(0, 3).map(action => action.id), ['decrease', 'increase', 'max']);
    if (quantity === 5) {
      const increase = dock.actions.find(action => action.id === 'increase');
      assert.equal(increase.enabled, false);
      assert.equal(increase.reason, 'Daily limit reached');
      assert.equal(increase.showReason, false);
      assert.equal(market.view(entry).message, null);
    }
    const result = await market.dispatch('submit', null, entry);
    assert.equal(market.view(entry).message,
      'Baker paid your household ' + quantity * 2 + ' gold for ' + quantity +
      ' oat bundle' + (quantity === 1 ? '' : 's') + '.');
    assert.equal(result.status, 'committed');
    assert.equal(result.receipt.payer, 'Baker');
    assert.equal(result.receipt.recipient, 'Household wallet');
    assert.deepEqual([state.oats, state.sold, state.gold, state.cash], [7 - quantity, quantity, 20 + quantity * 2, 50]);
    assert.deepEqual(state.stand, { stock: 3, sold: 0, gross: 0 });
    assert.equal(state.learned, false);
    if (quantity === 5) assert.equal(market.view(entry).rows[0].enabled, false);
  });
}

test('market rejects exhausted allowance, loss of reach or permissions, and stale day', async () => {
  const { market, state } = fixture();
  const entry = { instanceId: 1, pageId: 'market', section: 'sell' };
  market.dispatch('max', 'oats', entry);
  state.sold = 5;
  assert.equal((await market.dispatch('submit', null, entry)).status, 'rejected');
  state.reached = false;
  assert.match(market.dispatch('submit', null, entry).reason, /reach/);
  state.reached = true;
  state.allowed = false;
  assert.match(market.dispatch('submit', null, entry).reason, /unavailable/);
  state.allowed = true;
  state.day++;
  assert.match((await market.dispatch('submit', null, entry)).reason, /workday/);
  assert.deepEqual([state.gold, state.oats, state.sold, state.soldDay], [20, 7, 5, 3]);
  market.dispatch('clear', null, entry);
  market.dispatch('toggle', 'oats', entry);
  assert.equal((await market.dispatch('submit', null, entry)).status, 'committed');
  assert.deepEqual([state.gold, state.oats, state.sold, state.soldDay], [22, 6, 1, 4]);
});

test('seed capacity and household wallet are independent of the stallkeeper', async () => {
  const { market, state } = fixture();
  const entry = { instanceId: 1, pageId: 'market', section: 'buy' };
  market.dispatch('toggle', 'oat-seed', entry);
  state.farmSpace = 0;
  assert.equal((await market.dispatch('submit', null, entry)).status, 'rejected');
  assert.equal(state.gold, 20);
  state.farmSpace = 1;
  assert.equal((await market.dispatch('submit', null, entry)).receipt.destination, 'Farm bag');
  assert.deepEqual([state.gold, state.cash, state.seeds], [17, 50, 1]);
});

test('stallkeeper uses stable stock identity and compatible sale lines', async () => {
  const { market, state } = fixture();
  const buy = { instanceId: 2, pageId: 'shop.stallkeeper', section: 'buy' };
  market.dispatch('select-all', null, buy);
  state.stock.reverse();
  state.slots = 1;
  assert.equal((await market.dispatch('submit', null, buy)).status, 'rejected');
  assert.equal(state.stock.length, 2);
  state.slots = 2;
  assert.equal((await market.dispatch('submit', null, buy)).receipt.total, 15);
  assert.equal(state.stock.length, 0);
  const sell = { ...buy, section: 'sell' };
  assert.deepEqual(market.view(sell).rows.map(row => row.id), ['club', 'hides']);
  state.gear.push({ id: 'valuable', label: 'Valuable ring', price: 15, rarity: 'rare' });
  assert.equal(market.view(sell).actions.find(action => action.id === 'select-all').label, 'Select common');
  market.dispatch('select-all', null, sell);
  assert.deepEqual(market.view(sell).rows.filter(row => row.selected).map(row => row.id), ['club']);
  assert.deepEqual(market.view(sell).dock.actions.map(action => action.id), ['clear', 'review-sale']);
  market.dispatch('max', 'hides', sell);
  const increase = market.view(sell).dock.actions.find(action => action.id === 'increase');
  assert.equal(increase.enabled, false);
  assert.equal(increase.reason, 'Maximum selected');
  assert.equal(market.view(sell).dock.summary, '2 selected');
  assert.deepEqual(market.view(sell).dock.amount, { amount: 13, sign: '+' });
  assert.equal(market.dispatch('submit', null, sell).status, 'rejected');
  const nav = market.dispatch('review-sale', null, sell);
  const review = state.active = { instanceId: 2, callerInstanceId: sell.instanceId, pageId: nav.id, ...nav.fields };
  assert.deepEqual(market.view(review).rows.map(row => [row.id, row.count, row.price]), [
    ['club', 1, 4], ['hides', 3, 9]
  ]);
  assert.equal(state.cash, 35);
  const pending = market.dispatch('confirm-sale', null, review);
  assert.equal((await market.dispatch('confirm-sale', null, review)).status, 'rejected');
  assert.equal((await pending).receipt.total, 13);
  assert.equal(market.view(sell).message, 'Sold 4 units for 13 gold.');
  assert.equal(state.cash, 48);
  assert.equal(state.gold, 20);
  assert.equal(state.hides, 0);
  assert.equal(state.gear.length, 6);
});

test('stand edits group quantity and ask independently of fixed confirmation actions', () => {
  const { market, host, state } = fixture();
  host.stand = () => ({ summary: 'Stand independently leased', paid: true, actions: [],
    rows: [{ id: 'oats', label: 'Oat bundle', count: '0' }, { id: 'seed', label: 'Oat seed', count: '0' }],
    listings: [{ key: 'oats', stock: 0, ask: 0, reference: 4, gross: 0, held: state.oats, tradeable: true }]
  });
  const applied = [];
  host.performStand = (operation, key, _context, _entry, edit) => {
    applied.push({ operation, key, units: edit.units, ask: edit.ask });
    return { status: 'committed' };
  };
  const entry = { instanceId: 3, pageId: 'market.services.stand' };
  const action = id => market.view(entry).actions.find(item => item.id === id);
  market.dispatch('details', 'oats', entry);
  market.dispatch('stock', 'oats', entry);

  const edit = market.view(entry);
  assert.equal(edit.actionLayout, 'steppers');
  assert.deepEqual(edit.rows.map(row => [row.id, row.selected]), [['oats', true]]);
  assert.deepEqual(edit.dock.actions.map(({ id }) => id), ['stand-cancel', 'stand-apply']);
  assert.deepEqual(edit.actions.map(({ id, label, accessibleLabel, stepper }) => [id, label, accessibleLabel, stepper]), [
    ['units-down', '−', 'Fewer units', { id: 'units', label: 'Units', value: '1', side: 'decrease' }],
    ['units-up', '+', 'More units', { id: 'units', label: 'Units', value: '1', side: 'increase' }],
    ['ask-down', '−', 'Lower ask', { id: 'ask', label: 'Ask', value: '4 gold', side: 'decrease' }],
    ['ask-up', '+', 'Raise ask', { id: 'ask', label: 'Ask', value: '4 gold', side: 'increase' }]
  ]);
  assert.equal(market.dispatch('units-down', null, entry).status, 'rejected');
  market.dispatch('units-up', null, entry);
  assert.equal(action('units-down').stepper.value, '2');
  assert.equal(action('ask-up').stepper.value, '4 gold');
  market.dispatch('ask-up', null, entry);
  assert.equal(action('ask-down').stepper.value, '5 gold');
  assert.equal(action('units-up').stepper.value, '2');
  market.dispatch('stand-cancel', null, entry);
  assert.deepEqual(applied, []);
  assert.equal(market.view(entry).rows.length, 2);

  market.dispatch('stock', 'oats', entry);
  market.dispatch('units-up', null, entry);
  market.dispatch('ask-up', null, entry);
  market.dispatch('stand-apply', null, entry);
  assert.deepEqual(applied, [{ operation: 'stock', key: 'oats', units: 2, ask: 5 }]);
  assert.equal(market.view(entry).dock, undefined);
});

test('stand, conditional services and draft navigation dispatch explicit intents', () => {
  const { market, state } = fixture();
  const entry = { instanceId: 1, pageId: 'market', section: 'sell' };
  assert.deepEqual(market.dispatch('service', 'reidoats', entry), { intent: 'service', id: 'reidoats' });
  assert.equal(market.dispatch('details', 'oats', entry).target, 'oats');
  market.dispatch('toggle', 'oats', entry);
  assert.equal(market.dispatch('section', 'services', entry).dirty, true);
  assert.equal(market.pages[0].exitPolicy.guard(entry).status, 'confirm');
  market.discard(entry);
  assert.equal(market.pages[0].exitPolicy.guard(entry).status, 'allow');
  const serviceEntry = { ...entry, section: 'services' };
  assert.equal(market.view(serviceEntry).actions.filter(action => action.id === 'service').length, 6);
  state.learned = true;
  assert.equal(market.view(serviceEntry).actions.filter(action => action.id === 'service').length, 5);
  assert.equal(market.dispatch('service', 'reidoats', serviceEntry).status, 'rejected');
  const stand = { instanceId: 3, pageId: market.dispatch('stand', null, serviceEntry).id };
  assert.equal(market.view(stand).rows[0].count, '3 listed');
  assert.equal(market.dispatch('stock', 'oats', stand).intent, 'stand');
  assert.equal(market.dispatch('stock', 'unknown', stand).status, 'rejected');
  assert.equal(market.dispatch('submit', null, stand).status, 'rejected');
});

test('refresh, Details and discard use the identity of the navigation instance', () => {
  const { market } = fixture();
  const entry = { instanceId: 8, pageId: 'market', section: 'sell' };
  const guard = market.pages[0].exitPolicy.guard;
  assert.equal(guard(entry).status, 'allow');
  market.dispatch('toggle', 'oats', structuredClone(entry));
  const before = guard(structuredClone(entry));
  assert.equal(before.status, 'confirm');
  assert.equal(market.view(structuredClone(entry)).dock.summary, '1 selected');
  market.dispatch('max', 'oats', structuredClone(entry));
  assert.notEqual(guard(entry).key, before.key);
  assert.equal(market.view(structuredClone(entry)).rows[0].count, 7);
  assert.equal(market.view(structuredClone(entry)).rows[0].note, 'Limit 5 today');
  assert.equal(market.dispatch('details', 'oats', structuredClone(entry)).target, 'oats');
  assert.equal(market.view(structuredClone(entry)).dock.summary, '5 oat bundles');
  assert.equal(market.view({ ...entry, instanceId: 9 }).dock, null);
  market.discard(structuredClone(entry));
  assert.equal(guard(entry).status, 'allow');
  assert.equal(market.view(entry).dock, null);
});
test('bulk checkout keeps the Buy button short and omits redundant unit counts', async () => {
  const { state, market } = fixture();
  state.cash = 840;
  state.slots = 4;
  state.stock = ['Sword', 'Shield', 'Helmet', 'Boots'].map(label => ({
    id: label.toLowerCase(), label, price: 210
  }));
  const entry = { instanceId: 2, pageId: 'shop.stallkeeper', section: 'buy' };
  assert.equal(market.view(entry).actionLayout, 'list');
  assert.ok(market.view(entry).actions.some(action => action.id === 'select-all'));
  market.dispatch('select-all', null, entry);
  const selected = market.view(entry);
  const dock = selected.dock;
  assert.equal(dock.summary, '4 selected');
  assert.deepEqual(dock.amount, { amount: 840, sign: '−' });
  assert.equal(selected.actionLayout, undefined);
  assert.ok(!selected.actions.some(action => action.id === 'select-all'));
  assert.deepEqual(dock.actions.map(action => action.id), ['clear', 'submit']);
  assert.ok(selected.rows.every(row => row.selected));
  assert.equal(dock.actions.find(action => action.id === 'submit').label, 'Buy');
  assert.equal((await market.dispatch('submit', null, entry)).status, 'committed');
  assert.equal(market.view(entry).message, 'Bought 4 items for 840 gold.');
});
test('unit price review remains available for a selected one-per-item offer', () => {
  const { state, market } = fixture();
  const entry = { instanceId: 2, pageId: 'shop.stallkeeper', section: 'buy' };
  market.dispatch('toggle', 'sword', entry);
  state.stock[0].price++;
  const dock = market.view(entry).dock;
  assert.deepEqual(dock.actions.map(action => action.id), ['review', 'clear', 'submit']);
  market.dispatch('review', 'sword', entry);
  assert.equal(market.view(entry).dock.actions.find(action => action.id === 'submit').enabled, true);
});
test('typed market amounts update only the matching draft before explicit Apply', () => {
  const { market, host } = fixture();
  let apply, performed;
  host.form = (_entry, spec, callback) => {
    apply = callback;
    return spec;
  };
  host.wallet = () => ({ cash: 120, bank: 30, household: 20 });
  host.performWallet = (_entry, operation, amount) => {
    performed = [operation, amount];
    return { status: 'committed' };
  };
  const funds = { instanceId: 4, pageId: 'market.services.funds' };
  market.dispatch('cashin', null, funds);
  assert.equal(market.dispatch('wallet-amount', null, funds).value, 1);
  assert.equal(apply(1.5).status, 'rejected');
  assert.equal(apply(100).status, 'updated');
  assert.equal(performed, undefined);
  assert.equal(market.view(funds).dock.summary, '100 gold');
  market.dispatch('wallet-more', null, funds);
  market.dispatch('wallet-apply', null, funds);
  assert.deepEqual(performed, ['cashin', 101]);

  const stand = { instanceId: 5, pageId: 'market.services.stand' };
  host.stand = () => ({ paid: true, actions: [], rows: [{ id: 'oats' }], listings: [
    { key: 'oats', held: 8, ask: 0, reference: 4, sold: 2, gross: 10, tradeable: true }
  ] });
  host.performStand = (operation, key, _context, _entry, edit) => {
    performed = [operation, key, edit.units, edit.ask];
    return { status: 'committed' };
  };
  market.dispatch('details', 'oats', stand);
  market.dispatch('stock', 'oats', stand);
  assert.equal(market.dispatch('units-amount', null, stand).value, 1);
  assert.equal(apply(6).status, 'updated');
  assert.equal(market.dispatch('ask-amount', null, stand).value, 4);
  assert.equal(apply(Number.MAX_SAFE_INTEGER + 1).status, 'rejected');
  assert.equal(apply(9).status, 'updated');
  assert.match(market.view(stand).details, /2 sold · 10 gold earned · Local rate 4 gold/);
  market.dispatch('stand-apply', null, stand);
  assert.deepEqual(performed, ['stock', 'oats', 6, 9]);
  assert.equal(apply(7).status, 'rejected');
});
