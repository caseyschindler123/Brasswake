'use strict';

const assert = require('node:assert/strict');

const hour = 3_600_000;
const accounts = ['purse', 'bank', 'household'];
const categories = ['sale', 'wage', 'repeatable', 'operating-cost', 'capital', 'one-time', 'financing', 'transfer'];

function integer(value, minimum = 0) {
  assert(Number.isSafeInteger(value) && value >= minimum, 'Invalid integer: ' + value);
  return value;
}

function balances(value) {
  assert.deepEqual(Object.keys(value).sort(), [...accounts].sort(), 'Expected all three cash accounts');
  return Object.fromEntries(accounts.map(key => [key, integer(value[key])]));
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function identify(ids, id) {
  assert(typeof id === 'string' && id.length, 'Missing receipt identity');
  assert(!ids.has(id), 'Duplicate receipt: ' + id);
  ids.add(id);
}

function measure(run) {
  const status = run.status;
  assert(['completed', 'failed', 'censored', 'unavailable'].includes(status), 'Invalid run status');
  assert(status === 'completed' || (typeof run.reason === 'string' && run.reason.trim()), 'Missing run limitation');
  assert(Array.isArray(run.events), 'Expected event array');
  if (status === 'unavailable') {
    assert.equal(run.events.length, 0);
    return {status, reason: run.reason, method: run.method};
  }

  const cash = balances(run.opening);
  const closing = balances(run.closing);
  const time = {foreground: 0, productive: 0, danger: 0, effect: 0, skipped: 0};
  const seasonal = new Map();
  const totals = Object.fromEntries(categories.map(key => [key, 0]));
  const milestones = new Map();
  const outcomes = new Map();
  const routes = [];
  const assets = [];
  const receipts = new Set();
  for (const event of run.events) {
    if (event.type === 'time') {
      for (const clock of Object.keys(time)) integer(event[clock]);
      for (const clock of ['productive', 'danger', 'effect']) {
        assert(event[clock] <= event.foreground, clock + ' exceeds foreground time');
      }
      assert(!event.skipped || !event.foreground, 'Split skipped time from foreground steps');
      for (const clock of Object.keys(time)) time[clock] += event[clock];
      const season = seasonBucket(seasonal, event.season);
      season.foreground += event.foreground;
      season.skipped += event.skipped;
    } else if (event.type === 'gold') {
      identify(receipts, event.id);
      const net = postGold(cash, event);
      totals[event.category] += net;
      const season = seasonBucket(seasonal, event.season);
      if (['sale', 'wage', 'repeatable', 'operating-cost'].includes(event.category)) season.operatingNet += net;
    } else if (event.type === 'milestone') {
      identify(receipts, event.id);
      assert(typeof event.name === 'string' && event.name.length && !milestones.has(event.name), 'Repeated or invalid milestone');
      milestones.set(event.name, time.foreground / hour);
    } else if (event.type === 'outcome') {
      identify(receipts, event.id);
      assert(typeof event.name === 'string' && event.name.length, 'Missing outcome name');
      outcomes.set(event.name, (outcomes.get(event.name) || 0) + integer(event.quantity));
    } else if (event.type === 'profile') {
      assert(event.level >= 1 && event.level <= event.cap && event.cap <= 70, 'Invalid level profile');
      assert(Number.isFinite(event.rank) && event.rank >= 0 && event.rank <= 120, 'Invalid rank profile');
      integer(event.level);
      integer(event.cap);
      integer(event.xp);
    } else if (event.type === 'route') {
      assert(typeof event.routeId === 'string' && event.routeId.length, 'Missing route identity');
      assert(['outbound', 'return'].includes(event.direction), 'Invalid route direction');
      assert(typeof event.mode === 'string' && event.mode.length, 'Missing travel mode');
      assert(typeof event.arrived === 'boolean', 'Missing arrival result');
      assert(event.arrived || (typeof event.reason === 'string' && event.reason.trim()), 'Missing route failure');
      assert(integer(event.durationMs, 1) <= time.foreground, 'Route duration exceeds observed time');
      if (event.season !== undefined) seasonBucket(seasonal, event.season);
      routes.push(event);
    } else if (event.type === 'assets') {
      for (const key of ['debtGold', 'remainingConsumables', 'unsoldStock', 'unrecoveredGear', 'retainedCompanions']) {
        integer(event[key]);
      }
      assets.push({...event, hour: time.foreground / hour});
    } else {
      assert.fail('Unknown event type: ' + event.type);
    }
  }

  assert.deepEqual(cash, closing, 'Observed balances disagree with settled ledger');
  assert(time.foreground > 0, 'An observed run requires elapsed time');
  const net = totals.sale + totals.wage + totals.repeatable + totals['operating-cost'];
  return {
    status, reason: run.reason, method: run.method, diagnostics: run.diagnostics,
    time, opening: run.opening, closing, totals, routes, assets,
    outcomes: Object.fromEntries(outcomes), milestones: Object.fromEntries(milestones),
    seasonal: Object.fromEntries([...seasonal].map(([name, entry]) => [name, {
      ...entry, netPerHour: entry.foreground ? entry.operatingNet * hour / entry.foreground : null
    }])),
    operatingNet: net, netPerHour: net * hour / time.foreground,
    netPerProductiveHour: time.productive ? net * hour / time.productive : null,
    cashChange: sum(Object.values(closing)) - sum(Object.values(run.opening))
  };
}

function seasonBucket(seasonal, name) {
  assert(['spring', 'summer', 'autumn', 'winter', 'unobserved'].includes(name), 'Missing or invalid season');
  if (!seasonal.has(name)) seasonal.set(name, {foreground: 0, skipped: 0, operatingNet: 0});
  return seasonal.get(name);
}

function postGold(cash, {category, postings}) {
  assert(categories.includes(category), 'Unknown cash category');
  assert(Array.isArray(postings) && postings.length, 'Missing postings');
  const changes = new Map();
  for (const {account, delta} of postings) {
    assert(accounts.includes(account) && Number.isSafeInteger(delta) && delta !== 0, 'Invalid posting');
    assert(!changes.has(account), 'Combine postings for each account');
    changes.set(account, delta);
  }
  const net = sum([...changes.values()]);
  if (category === 'transfer') {
    assert.equal(net, 0, 'Unbalanced internal transfer');
    assert(changes.size >= 2, 'Transfer requires distinct accounts');
  } else {
    assert(net !== 0 && [...changes.values()].every(delta => Math.sign(delta) === Math.sign(net)), 'Split transfers from external cash');
    if (['sale', 'wage', 'repeatable'].includes(category)) assert(net > 0, 'Expected receipt');
    if (['operating-cost', 'capital'].includes(category)) assert(net < 0, 'Expected expense');
  }
  for (const [account, delta] of changes) cash[account] = integer(cash[account] + delta);
  return net;
}

module.exports = {measure, hour};
