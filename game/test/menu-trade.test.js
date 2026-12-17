const assert = require('node:assert/strict');
const test = require('node:test');
const Trade = require('../src/menu_trade');

function fixture(direction = 'buy') {
  const context = { actor: 'a', world: 'w', vendor: 'v', direction,
    wallet: 'character', inventory: 'bag', day: 4, balance: 100, limits: { slots: 5 } };
  const offers = [
    { id: 'a', label: 'A', max: 5, price: 2, costs: { slots: 1 } },
    { id: 'b', label: 'B', max: 5, price: 3, costs: { slots: 1 } }
  ];
  const gate = { commits: 0, wait: null, fail: false };
  const trade = Trade.create({
    readContext: () => ({ ...context }), listOffers: () => offers,
    async commit(prepare) {
      if (gate.wait) await gate.wait;
      const result = prepare();
      if (result.status !== 'quoted') return result;
      if (gate.fail) return Trade.reject('Save refused.');
      context.balance = result.balance;
      gate.commits++;
      return { status: 'committed', changes: result.lines };
    }
  }, { ...context });
  return { context, offers, trade, gate };
}

test('mixed selections retain independent quantities and calculate checked totals', async () => {
  const { trade, context, gate } = fixture();
  trade.change('toggle', 'a');
  trade.change('increase', 'a');
  trade.change('toggle', 'b');
  const result = await trade.submit();
  assert.equal(result.status, 'committed');
  assert.deepEqual(result.changes.map(line => [line.id, line.quantity]), [['a', 2], ['b', 1]]);
  assert.equal(result.receipt.total, 7);
  assert.equal(context.balance, 93);
  assert.equal(gate.commits, 1);
  assert.equal(trade.hasDraft(), false);
  assert.equal((await trade.submit()).status, 'rejected');
});

test('combined capacity and funds are checked for the whole basket', async () => {
  const { trade, gate, context } = fixture();
  trade.change('max', 'a');
  trade.change('toggle', 'b');
  assert.match((await trade.submit()).reason, /shared limit/);
  context.limits.slots = 6;
  context.balance = 12;
  assert.match((await trade.submit()).reason, /wallet/);
  assert.equal(context.balance, 12);
  assert.equal(gate.commits, 0);
  assert.equal(trade.snapshot().selected.length, 2);
});

test('last-line stock failure cannot settle the first line', async () => {
  const { trade, offers, context, gate } = fixture('sell');
  trade.selectAll();
  offers[1].max = 0;
  const outcome = await trade.submit();
  assert.equal(outcome.nextFocusId, 'b');
  assert.equal(context.balance, 100);
  assert.equal(gate.commits, 0);
  assert.deepEqual(trade.snapshot().selected.map(line => line.id), ['a', 'b']);
});

test('new price requires explicit review and other quantities survive', async () => {
  const { trade, offers, gate } = fixture();
  trade.selectAll();
  offers[1].price = 9;
  trade.change('increase', 'b');
  assert.match((await trade.submit()).reason, /unit price/);
  assert.equal(gate.commits, 0);
  trade.change('review', 'b');
  assert.equal((await trade.submit()).receipt.total, 20);
});

test('double submit and context change after submission starts', async () => {
  const { trade, context, gate } = fixture();
  let proceed;
  gate.wait = new Promise(resolve => { proceed = resolve; });
  trade.change('toggle', 'a');
  const first = trade.submit();
  assert.match((await trade.submit()).reason, /pending/);
  context.actor = 'other';
  proceed();
  assert.match((await first).reason, /context changed/);
  assert.equal(gate.commits, 0);
});

test('rollover, failed persistence and clear leave the balance intact', async () => {
  const { trade, context, gate } = fixture();
  trade.change('toggle', 'a');
  context.day++;
  assert.match((await trade.submit()).reason, /workday changed/);
  trade.change('clear');
  trade.change('toggle', 'a');
  gate.fail = true;
  assert.match((await trade.submit()).reason, /Save refused/);
  assert.equal(trade.hasDraft(), true);
  trade.change('clear');
  assert.equal(context.balance, 100);
  assert.equal(gate.commits, 0);
});

test('duplicate identities, invalid quantities and unsafe totals fail closed', () => {
  const { offers, context } = fixture();
  const selected = [{ id: 'a', quantity: 2 }];
  assert.equal(Trade.quote(context, [...offers, offers[0]], selected).status, 'rejected');
  for (const quantity of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(Trade.quote(context, offers, [{ id: 'a', quantity }]).status, 'rejected');
  }
  offers[0].price = Number.MAX_SAFE_INTEGER;
  assert.match(Trade.quote(context, offers, selected).reason, /too large/);
});

test('Max respects remaining shared capacity and wallet after sibling selections', () => {
  const { trade, context } = fixture();
  trade.change('toggle', 'b');
  context.balance = 7;
  trade.change('max', 'a');
  assert.deepEqual(trade.snapshot().selected.map(line => [line.id, line.quantity]), [['b', 1], ['a', 2]]);
  assert.equal(trade.snapshot().current.balance, 0);
});

test('rounded line pricing preserves the five-unit rate and rejects changes to its divisor', () => {
  const context = { direction: 'buy', balance: 20 };
  const offer = { id: 'bandage', price: 6, priceDivisor: 5, max: 10 };
  for (const [quantity, total] of [[1, 2], [2, 3], [5, 6], [6, 8]]) {
    const quoted = Trade.quote(context, [offer], [{ id: offer.id, quantity }]);
    assert.equal(quoted.total, total);
    assert.equal(quoted.lines[0].total, total);
  }
  const reviewed = new Map([[offer.id, '6/5']]);
  assert.match(Trade.quote(context, [{ ...offer, priceDivisor: 4 }],
    [{ id: offer.id, quantity: 1 }], reviewed).reason, /review the current unit price/i);
});
