'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {resolve} = require('node:path');
const Markets = require('../../src/regional_markets');
const {combatMarket} = require('./seasons-combat-market.cjs');
const {careerCase} = require('./seasons-career.cjs');
const {measure} = require('./seasons-ledger.cjs');
const {recorder} = require('./seasons-native-ledger.cjs');
const {collect} = require('./seasons-matched-summary.cjs');
const modules = resolve(__dirname, '../../node_modules');

test('merchant pays only once for paid stock within the native quote limit', () => {
  const market = combatMarket(Markets);
  const actor = {region: 1, gold: 0, eq: {weapon: 'w'}, inv: [
    {id: 'w'}, {id: 'u', unique: true}, {id: 'r', reserved: true},
    ...Array.from({length: 26}, (_, index) => ({id: 'drop-' + index}))
  ]};
  const store = {worth: () => 20};
  const [equipped, unique, reserved, first] = actor.inv;
  for (const item of [equipped, unique, reserved]) assert.equal(market.sell(actor, item, store, 0), null);
  assert.equal(market.sell(actor, first, store, 0), 20);
  assert.throws(() => market.sell(actor, first, store, 0), /held item once/);
  const stock = actor.inv.filter(item => market.sellable(actor, item));
  for (const item of stock.slice(0, 23)) assert.equal(market.sell(actor, item, store, 0), 20);
  assert.equal(market.sell(actor, stock[23], store, 0), null);
  assert.equal(actor.gold, 480);
  assert.equal(market.sell(actor, stock[23], store, 720000), 20);
  assert.equal(market.count(), 25);
});

test('uninterrupted native work records 60 seconds credit for 62 seconds moving from true zero', async () => {
  const observed = await careerCase({discipline: 'smithing', seed: 16381, policy: {config: {
    calibrated: true, allocateEarned: true, minutes: 2, accuracy: 1, responseSeconds: 20,
    restMs: 0, walkMs: 62000, deskMs: 12000, returnDeskMs: 8000
  }}}, modules);
  assert.equal(observed.diagnostics.startingRank, 0);
  assert.equal(observed.diagnostics.activities.rest, 0);
  assert.equal(observed.diagnostics.activities.desk, 20000);
  assert.equal(observed.diagnostics.simulatedEligibleTravelMs,
    Math.floor(observed.diagnostics.activities.walk * 30 / 31));
  assert.equal(measure(observed).totals.wage, 4);
});

test('hourly study windows include cash paid at the boundary and preserve capital and rank bands', () => {
  const trace = recorder('test');
  const actor = {gold: 15};
  trace.open(actor);
  trace.profile(1, 0, 0, 50);
  trace.clock(3600);
  trace.gold('wage', 'purse', 40);
  trace.outcome('accepted-xp', 60);
  trace.profile(2, 8, 60, 50);
  trace.gold('capital', 'purse', -10);
  trace.clock(3601);
  trace.gold('sale', 'purse', 20);
  actor.gold += 50;
  trace.close(actor);
  const study = collect(trace.result('completed'));
  assert.deepEqual(study.windows[1].profile, {level: 2, rank: 8, xp: 60, cap: 50});
  assert.equal(study.windows[1].netPerHour, 40);
  assert.equal(study.windows[1].afterCapitalPerHour, 30);
  assert.equal(study.windows[1].xpPerHour, 60);
  assert.equal(study.windows[5], undefined);
  assert.equal(study.rankBands[0].ms, 3601000);
});
