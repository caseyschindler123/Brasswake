'use strict';

const assert = require('node:assert/strict');
const {readFileSync, writeFileSync} = require('node:fs');
const {hour, measure} = require('./seasons-ledger.cjs');
const {distribution} = require('./seasons-compare.cjs');

const standardCheckpoints = [1, 5, 10, 20, 40, 60, 70];
const levels = [1, 5, 10, 20, 30, 40, 50, 55, 60, 65, 70];
const ranks = [0, 25, 40, 45, 70, 90, 95, 100, 105, 120];
const cash = () => ({wage: 0, sale: 0, repeatable: 0, 'operating-cost': 0, capital: 0, oneTime: 0});
const operating = balances => balances.wage + balances.sale + balances.repeatable + balances['operating-cost'];
const bandAt = (bands, value) => bands.findLast(minimum => minimum <= value);

function collect(run, checkpoints = standardCheckpoints) {
  const checked = measure(run);
  const {diagnostics} = run;
  if (!checked.time) return {status: run.status, reason: run.reason, seed: run.input?.seed};
  const balances = cash(), windows = {}, levelBands = {}, rankBands = {};
  let elapsed = 0, index = 0, xp = 0, profile;
  function addToBands(fn) {
    if (!profile) return;
    for (const [group, band] of [[levelBands, bandAt(levels, profile.level)], [rankBands, bandAt(ranks, profile.rank)]]) {
      fn(group[band] ??= {ms: 0, xp: 0, cash: cash()});
    }
  }
  function saveWindow(duration) {
    const net = operating(balances);
    windows[duration] = {netPerHour: net / duration, afterCapitalPerHour: (net + balances.capital) / duration,
      xpPerHour: xp / duration, cash: {...balances}, profile};
  }
  for (const event of run.events) {
    if (event.type === 'time') {
      addToBands(band => { band.ms += event.foreground; });
      while (checkpoints[index] * hour < elapsed + event.foreground) saveWindow(checkpoints[index++]);
      elapsed += event.foreground;
    } else if (event.type === 'profile') {
      profile = {level: event.level, rank: event.rank, xp: event.xp, cap: event.cap};
    } else if (event.type === 'gold') {
      const category = event.category === 'one-time' ? 'oneTime' : event.category;
      if (!Object.hasOwn(balances, category)) continue;
      const delta = event.postings.reduce((sum, posting) => sum + posting.delta, 0);
      balances[category] += delta;
      addToBands(band => { band.cash[category] += delta; });
    } else if (event.type === 'outcome' && event.name === 'accepted-xp') {
      xp += event.quantity;
      addToBands(band => { band.xp += event.quantity; });
    }
  }
  if (checkpoints[index] * hour === elapsed) saveWindow(checkpoints[index]);
  assert.equal(elapsed, checked.time.foreground);
  assert.equal(operating(balances), checked.operatingNet);
  const counters = diagnostics?.counters;
  if (counters?.marketGearSold !== undefined) {
    assert.equal(counters.marketGearSold, checked.outcomes['gear-sold-once'] ?? 0);
    assert.equal(counters.lootSold, balances.sale);
    assert.equal(counters.starts, checked.outcomes['combat-starts']);
    assert(Math.abs(elapsed / 1000 - Object.values(diagnostics.clock).reduce((a, b) => a + b, 0)) < .001,
      'Campaign clock differs from the cash ledger clock');
  }
  return {seed: run.input?.seed, status: run.status, reason: run.reason, elapsedHours: elapsed / hour,
    windows, levelBands, rankBands, milestones: checked.milestones, outcomes: checked.outcomes, diagnostics};
}

function summarize(arm, checkpoints = standardCheckpoints) {
  assert.equal(arm.sourceChangedDuringRun, false);
  const groups = new Map();
  for (const run of arm.runs) {
    const group = groups.get(run.input.group) ?? [];
    group.push(collect(run, checkpoints));
    groups.set(run.input.group, group);
  }
  return {revision: arm.revision, harness: arm.harness, groups: Object.fromEntries([...groups].map(([name, runs]) => {
    assert.equal(new Set(runs.map(run => run.seed)).size, runs.length, 'Duplicate seed in comparison group');
    const windows = Object.fromEntries(checkpoints.map(hours => {
      const observed = runs.map(run => run.windows?.[hours]).filter(Boolean);
      const metrics = Object.fromEntries(['netPerHour', 'afterCapitalPerHour', 'xpPerHour'].map(metric =>
        [metric, distribution(observed.map(sample => sample[metric]))]));
      return [hours, {n: observed.length, ...metrics,
        level: distribution(observed.map(sample => sample.profile?.level).filter(Number.isFinite)),
        rank: distribution(observed.map(sample => sample.profile?.rank).filter(Number.isFinite))}];
    }));
    return [name, {windows, runs}];
  }))};
}

if (require.main === module) {
  const [output, ...files] = process.argv.slice(2);
  assert(output && files.length, 'Use seasons-matched-summary.cjs output.json arm.json [arm.json...]');
  function read(file) { return JSON.parse(readFileSync(file, 'utf8')); }
  writeFileSync(output, JSON.stringify(files.map(file => summarize(read(file))), null, 2) + '\n', {flag: 'wx'});
}

module.exports = {collect, summarize};
