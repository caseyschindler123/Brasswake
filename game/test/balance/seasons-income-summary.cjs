'use strict';

const assert = require('node:assert/strict');
const {readFileSync, writeFileSync} = require('node:fs');
const {measure, hour} = require('./seasons-ledger.cjs');
const {compareCases, distribution} = require('./seasons-compare.cjs');

function cashAt(run, hours) {
  let time = 0, net = 0, xp = 0, milestoneLevel = run.diagnostics?.startingLevel ?? 1;
  for (const event of run.events) {
    if (event.type === 'time') time += event.foreground;
    if (time > hours * hour) return {netPerHour: net / hours, xpPerHour: xp / hours, milestoneLevel};
    if (event.type === 'gold' && ['sale', 'wage', 'repeatable', 'operating-cost'].includes(event.category)) {
      for (const posting of event.postings) net += posting.delta;
    }
    if (event.type === 'outcome' && event.name === 'accepted-xp') xp += event.quantity;
    if (event.type === 'milestone' && /^level-\d+$/.test(event.name)) milestoneLevel = Number(event.name.slice(6));
  }
  return time === hours * hour ? {netPerHour: net / hours, xpPerHour: xp / hours, milestoneLevel} : null;
}

function summarize(arms) {
  const groups = new Map();
  for (const arm of arms) {
    assert.equal(arm.sourceChangedDuringRun, false);
    for (const run of arm.runs) {
      const key = [arm.revision, arm.name, run.input.group].join('/');
      const rows = groups.get(key) ?? [];
      rows.push({run, report: measure(run)});
      groups.set(key, rows);
    }
  }
  return Object.fromEntries([...groups].map(([key, rows]) => {
    const observed = rows.filter(row => row.report.time);
    const spread = fn => distribution(observed.map(fn).filter(Number.isFinite));
    const rate = outcome => spread(({report}) => (report.outcomes[outcome] ?? 0) * hour / report.time.foreground);
    const actions = name => spread(({report}) => report.outcomes[name] ?? 0);
    const levels = [2, 5, 10, 20, 25, 30, 40, 42, 50, 55, 60, 65, 70];
    const horizons = Object.fromEntries([60, 70].map(duration => {
      const samples = observed.map(({run}) => cashAt(run, duration)).filter(Boolean);
      return [duration, {n: samples.length, netPerHour: distribution(samples.map(row => row.netPerHour)),
        xpPerHour: distribution(samples.map(row => row.xpPerHour)),
        milestoneLevel: distribution(samples.map(row => row.milestoneLevel))}];
    }));
    return [key, {samples: rows.map(({run}) => ({seed: run.input.seed, status: run.status, reason: run.reason})),
      hours: spread(({report}) => report.time.foreground / hour),
      netPerHour: spread(({report}) => report.netPerHour), acceptedXpPerHour: rate('accepted-xp'),
      level: spread(({run}) => run.finalLevel ?? run.diagnostics?.finalLevel),
      rank: spread(({run}) => run.diagnostics?.finalRank),
      levelHours: Object.fromEntries(levels.map(level => [level, spread(({report}) => report.milestones['level-' + level])])),
      annualWindows: horizons, issuedPay: actions('issued-wage-gold'), botanicalPay: actions('field-delivery-gold'),
      deliveryAllowance: actions('delivery-allowance-gold'), fieldXp: actions('field-production-xp'),
      samplesDelivered: actions('actual-field-samples-delivered'), appraisalsPaid: actions('appraisals-paid'),
      appraisalDenials: actions('appraisals-denied'), fieldXpDenials: actions('field-xp-budget-denied'),
      capsEarned: actions('level-caps-earned'), stageDenials: actions('employer-budget-wait'),
      sqlMinutes: spread(({run}) => run.diagnostics?.activities?.sql / 60000),
      interruptionMinutes: spread(({run}) => run.diagnostics?.activities?.interruption / 60000),
      seasons: Object.fromEntries(['spring', 'summer', 'autumn', 'winter'].map(season =>
        [season, spread(({report}) => report.seasonal[season]?.netPerHour)]))}];
  }));
}

function comparisons(arms) {
  const plans = [
    ['slow-sql-early-gold', 'alchemy-issued-60m', 'alchemy-slow-sql-60m', 'gold'],
    ['interruptions-early-gold', 'alchemy-slow-sql-60m', 'alchemy-slow-sql-interrupted-60m', 'gold'],
    ['slow-sql-level-70-hours', 'alchemy-earned-level-70-standard', 'alchemy-earned-level-70-slower', 'level-70'],
    ['interruptions-level-70-hours', 'alchemy-earned-level-70-slower', 'alchemy-earned-level-70-interrupted', 'level-70'],
    ['winter-appraisal-gold', 'foraging-appraisal-summer-0-dedicated', 'foraging-appraisal-winter-0-dedicated', 'gold'],
    ['swords-to-issued-farming-annual-gold-percent', 'swords-earned-level-70', 'farming-issued-60h', 'annual-percent'],
    ['swords-to-botanical-delivery-annual-gold-percent', 'swords-earned-level-70', 'foraging-botanical-earned-60h', 'annual-percent'],
    ['swords-to-appraisals-annual-gold-percent', 'swords-earned-level-70', 'foraging-appraisals-earned-60h', 'annual-percent']
  ];
  const sources = new Map();
  for (const arm of arms) {
    const key = arm.revision + '/' + arm.name;
    const groups = sources.get(key) ?? new Map();
    for (const run of arm.runs) {
      const group = groups.get(run.input.group) ?? new Map();
      assert(!group.has(run.input.seed), 'Duplicate seed in route group');
      group.set(run.input.seed, run);
      groups.set(run.input.group, group);
    }
    sources.set(key, groups);
  }
  return Object.fromEntries([...sources].map(([source, groups]) => [source, Object.fromEntries(
    plans.filter(([, left, right]) => groups.has(left) && groups.has(right)).map(([id, left, right, metric]) => {
      const seeds = new Set([...groups.get(left).keys(), ...groups.get(right).keys()]);
      const a = {}, b = {};
      const value = run => {
        if (!run || !['completed', 'censored'].includes(run.status)) return undefined;
        if (metric === 'annual-percent') return cashAt(run, 60)?.netPerHour;
        const result = measure(run);
        return metric === 'gold' ? result.netPerHour : result.milestones[metric];
      };
      for (const seed of seeds) {
        const before = value(groups.get(left).get(seed));
        const after = value(groups.get(right).get(seed));
        a[seed] = metric === 'annual-percent' ? 0 : before;
        b[seed] = metric === 'annual-percent' ? 100 * (after / before - 1) : after;
      }
      return [id, compareCases([...seeds].map(seed => ({seed, id: seed})), a, b, x => x,
        metric === 'annual-percent' ? {min: -10, max: 10} : undefined, 3)];
    })
  )]));
}

if (require.main === module) {
  const [output, ...files] = process.argv.slice(2);
  assert(output && files.length, 'Usage: node seasons-income-summary.cjs output.json arm.json [arm.json...]');
  const arms = files.map(file => JSON.parse(readFileSync(file, 'utf8')));
  writeFileSync(output, JSON.stringify({groups: summarize(arms), comparisons: comparisons(arms)}, null, 2) + '\n', {flag: 'wx'});
}

module.exports = {cashAt, comparisons, summarize};
