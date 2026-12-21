'use strict';

const assert = require('node:assert/strict');
const {measure} = require('./seasons-ledger.cjs');
const {levels} = require('./seasons-study.cjs');

function cashOf(actor, farm) {
  return {purse: actor.gold, bank: actor.bank?.gold ?? 0, household: farm?.gold ?? 0};
}

function recorder(method) {
  const events = [];
  let opening, closing, elapsed = 0, serial = 0;
  let lastProfile;
  const reached = new Set();
  const id = kind => kind + '-' + ++serial;
  function outcome(name, quantity) {
    assert(Number.isSafeInteger(quantity) && quantity >= 0, 'Invalid native outcome ' + name);
    events.push({type: 'outcome', id: id('outcome'), name, quantity});
  }
  function gold(category, account, delta, season = 'unobserved') {
    if (!delta) return;
    events.push({type: 'gold', id: id('gold'), season, category, postings: [{account, delta}]});
  }
  function transfer(from, to, amount) {
    if (!amount) return;
    events.push({type: 'gold', id: id('transfer'), category: 'transfer', season: 'unobserved',
      postings: [{account: from, delta: -amount}, {account: to, delta: amount}]});
  }
  return {
    open(actor, farm) { opening = cashOf(actor, farm); },
    clock(now, productive = false, danger = false, season = 'unobserved') {
      const stamp = Math.round(now * 1000);
      assert(stamp >= elapsed, 'Native clock moved backwards');
      const foreground = stamp - elapsed;
      if (foreground) events.push({type: 'time', season, foreground,
        productive: productive ? foreground : 0, danger: danger ? foreground : 0, effect: 0, skipped: 0});
      elapsed = stamp;
    },
    gold, transfer, outcome,
    profile(level, rank, xp, cap) {
      const snapshot = {level, rank, xp, cap};
      if (lastProfile && Object.keys(snapshot).every(key => snapshot[key] === lastProfile[key])) return;
      events.push({type: 'profile', ...snapshot});
      lastProfile = snapshot;
    },
    expense(before, after, category = 'operating-cost') {
      const debit = before.bank - after.bank;
      assert(debit >= 0, 'Unexpected bank credit on purchase');
      transfer('bank', 'purse', debit);
      const cost = before.purse + debit - after.purse;
      assert(cost >= 0, 'Unexpected purchase profit');
      gold(category, 'purse', -cost);
    },
    mark(name) {
      if (reached.has(name)) return;
      reached.add(name);
      events.push({type: 'milestone', id: id('milestone'), name});
    },
    levels(level) {
      for (const target of levels) if (level >= target) this.mark('level-' + target);
    },
    initialLevel(level) {
      for (const target of levels) if (level >= target) reached.add('level-' + target);
    },
    close(actor, farm) { closing = cashOf(actor, farm); },
    result(status, reason) {
      const run = {status, reason, opening, closing, events, method};
      measure(run);
      return run;
    }
  };
}

function farmGross(farm) {
  return Object.values(farm.stands).reduce((sum, stand) =>
    sum + Object.values(stand.listings).reduce((subtotal, listing) => subtotal + listing.gross, 0), 0);
}

module.exports = {cashOf, recorder, farmGross};
