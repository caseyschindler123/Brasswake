'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {measure, hour} = require('./seasons-ledger.cjs');
const {study} = require('./seasons-study.cjs');
const {calendarObservation, observeArm, observeJourney} = require('./seasons-journeys.cjs');
const {wilson, compareCases} = require('./seasons-compare.cjs');

const digest = digit => digit.repeat(64);
const time = {type: 'time', foreground: hour, productive: hour / 2, danger: 0, effect: 0, skipped: 0, season: 'winter'};
const opening = {purse: 20, bank: 0, household: 0};
const closing = {purse: 30, bank: 10, household: 0};
const sale = {type: 'gold', id: 'lot-1', category: 'sale', season: 'winter', postings: [{account: 'purse', delta: 20}]};
const transfer = {
  type: 'gold', id: 'transfer-1', category: 'transfer', season: 'winter',
  postings: [{account: 'purse', delta: -10}, {account: 'bank', delta: 10}]
};
const outbound = {type: 'route', routeId: '9', mode: 'foot', direction: 'outbound', arrived: true, durationMs: 18000};
const events = [time, outbound, sale, transfer, {type: 'outcome', id: 'loot-1', name: 'unsold-stock', quantity: 3}];
const run = {status: 'completed', opening, closing, events};
const scenario = {id: 'fisher-1', seed: 1729, group: 'winter-fisher', cohort: 'tuning',
  discipline: 'fishing', routeId: '9', policy: {durationMinutes: 60}};
const manifest = {version: 1, harness: digest('a'), cases: [scenario],
  routeLegs: [
    {routeId: '9', mode: 'foot', direction: 'outbound'},
    {routeId: '9', mode: 'foot', direction: 'return'}
  ]};

function arm(name, overrides = {}) {
  return {name, version: 1, harness: manifest.harness, revision: 'a'.repeat(40),
    bundle: digest('b'), geography: digest(name === 'control' ? 'c' : 'd'),
    economics: digest(name === 'final' ? 'f' : 'e'), sourceChangedDuringRun: false,
    runs: [{caseId: scenario.id, input: scenario, ...run}], ...overrides};
}

test('ledger reconciles cash and avoids recognizing transfers or retained stock as income', () => {
  const result = measure(run);
  assert.equal(result.operatingNet, 20);
  assert.equal(result.netPerHour, 20);
  assert.equal(result.seasonal.winter.netPerHour, 20);
  assert.equal(result.outcomes['unsold-stock'], 3);
  assert.equal(result.totals.transfer, 0);
  assert.equal(result.cashChange, 20);
  assert.throws(() => measure({...run, closing: opening}), /balances disagree/);
  assert.throws(() => measure({...run, events: [...events, sale]}), /Duplicate receipt/);
  assert.throws(() => measure({...run, events: [time, {...transfer, postings: transfer.postings.slice(1)}]}), /Unbalanced/);
});

test('sleep adds no foreground hours and a failed run retains real time and incurred costs', () => {
  const expense = {type: 'gold', id: 'bait', category: 'operating-cost', season: 'winter', postings: [{account: 'purse', delta: -5}]};
  const result = measure({...run, status: 'failed', reason: 'no buyer', closing: {...opening, purse: 15}, events: [
    time, {...time, foreground: 0, productive: 0, skipped: hour}, expense
  ]});
  assert.equal(result.netPerHour, -5);
  assert.equal(result.time.skipped, hour);
  assert.throws(() => measure({...run, events: [{...time, skipped: 5}]}), /Split/);
  assert.throws(() => measure({...run, status: 'unavailable', reason: 'missing adapter'}), /event array|length|strictly equal/);
});

test('report identifies missing arms, route legs and milestones', () => {
  const result = study(manifest, [arm('control')]);
  assert.deepEqual(result.missingArms, ['geography', 'final']);
  assert.deepEqual(result.coverage.control.map(leg => leg.status), ['observed', 'missing']);
  assert.equal(result.groups[0].results.control.milestones[70].observedWithoutMilestone, 1);
  const comparison = study(manifest, [arm('control'), arm('geography', {runs: []})]);
  assert.equal(comparison.groups[0].results.geography.counts.missing, 1);
  assert.deepEqual(comparison.groups[0].comparisons[0].netPerHour.missing, [scenario.id]);
  const winterLeg = {...manifest.routeLegs[0], season: 'winter'};
  const winterPlan = {...manifest, routeLegs: [...manifest.routeLegs, winterLeg]};
  assert.equal(study(winterPlan, [arm('control')]).coverage.control[2].status, 'missing');
  const blocked = {...outbound, season: 'winter', arrived: false, reason: 'ice'};
  const source = arm('control', {runs: [{...run, events: [...events, blocked], input: scenario, caseId: scenario.id}]});
  assert.equal(study(winterPlan, [source]).coverage.control[2].status, 'failed');
});

test('risk intervals expose missing counters and invalid attempt counts', () => {
  const configured = {...manifest, risks: [{id: 'death', events: 'deaths', attempts: 'starts'}]};
  const risksFor = events => {
    const source = arm('control', {runs: [{...run, events, caseId: scenario.id, input: scenario}]});
    return study(configured, [source]).groups[0].results.control.risks[0];
  };
  assert.equal(risksFor(events).missingRuns, 1);
  assert.equal(risksFor(events).interval, null);
  const deaths = {type: 'outcome', id: 'death-total', name: 'deaths', quantity: 0};
  const starts = {type: 'outcome', id: 'start-total', name: 'starts', quantity: 20};
  const result = risksFor([...events, deaths, starts]);
  assert.equal(result.missingRuns, 0);
  assert.equal(result.denominator, 20);
  assert.equal(result.interval[0], 0);
  assert.throws(() => risksFor([...events, {...deaths, quantity: 21}, starts]), /exceed attempts/);
});

test('comparison rejects changed policies, contaminated arms and overlapping confirmation', () => {
  assert.throws(() => study(manifest, [arm('control'), arm('geography', {economics: digest('2')})]), /changed economics/);
  assert.throws(() => study(manifest, [arm('geography'), arm('final', {geography: digest('2')})]), /changed geography/);
  assert.throws(() => study(manifest, [arm('control', {sourceChangedDuringRun: true})]), /stability/);
  assert.throws(() => study(manifest, [arm('control', {runs: [
    {...run, caseId: scenario.id, input: {...scenario, seed: 2}}
  ]})]), /Unmatched/);
  assert.throws(() => study({...manifest, cases: [
    scenario, {...scenario, id: 'again', cohort: 'confirmation'}
  ]}, []), /overlap/);
});

test('paired intervals count independent seeds and missing pairs prevent passing', () => {
  const cases = [{id: 'a', seed: 1}, {id: 'b', seed: 2}, {id: 'c', seed: 1}];
  const control = {a: 1, b: 2, c: 4};
  const candidate = {a: 11, b: 12, c: 14};
  const measure = value => value;
  const bounds = {min: 9, max: 11};
  const result = compareCases(cases, control, candidate, measure, bounds);
  assert.deepEqual(result.interval, [10, 10]);
  assert.equal(result.independentSeeds, 2);
  assert.equal(result.assessment, 'within-bounds');
  assert.equal(compareCases(cases, control, {...candidate, c: undefined}, measure, bounds).assessment, 'inconclusive');
  assert.equal(compareCases(cases, control, candidate, measure, bounds, 3).assessment, 'inconclusive');
  assert.equal(compareCases(cases, control, candidate, measure, {max: 8}).assessment, 'outside-bounds');
  const [low, high] = wilson(0, 100);
  assert.equal(low, 0);
  assert(high > .03 && high < .04);
});

test('observation adapter preserves calendar fallback and actual before and after balances', async () => {
  assert.deepEqual(calendarObservation({}, 'Kell'), {season: 'spring', phase: 'day', observed: false});
  const date = {elapsedMs: 0, absoluteDay: 0, year: 1, day: 1, season: 'spring', phase: 'dawn', fraction: .25};
  const weather = {kind: 'rain', intensity: .5};
  assert.deepEqual(calendarObservation({calendar: () => date, weather: () => weather}, 'Kell'),
    {...date, weather, observed: true});
  let cash = opening;
  const observed = await observeJourney({
    readBalances: () => cash,
    play: async () => {
      cash = closing;
      return {status: 'completed', events};
    }
  }, scenario);
  assert.equal(measure(observed).netPerHour, 20);
});

test('seasonal policy checks require measured pairs and preserve unavailable cases', () => {
  const cases = [scenario, {...scenario, id: 'other'}];
  const check = {
    id: 'seasonal-parity', arm: 'final', cohort: 'tuning', metric: 'net-per-hour-winter',
    scale: 'relative-change', bounds: {min: -.1, max: .1}, minSeeds: 2,
    pairs: [{reference: scenario.id, subject: 'other'}]
  };
  const source = arm('final', {runs: [
    {caseId: scenario.id, input: scenario, ...run},
    {caseId: 'other', input: cases[1], status: 'unavailable', reason: 'legacy callback', events: []}
  ]});
  const [result] = study({...manifest, cases, comparisons: [check]}, [source]).plannedComparisons;
  assert.equal(result.assessment, 'inconclusive');
  assert.equal(result.independentSeeds, 0);
  assert.deepEqual(result.missing, ['0']);
  assert.equal(result.matched[0].subject, 'other');
  const varied = {...cases[1], policy: {durationMinutes: 30}};
  assert.throws(() => study({...manifest, cases: [scenario, varied], comparisons: [check]}, []), /Undeclared difference/);
  assert.equal(study({...manifest, cases: [scenario, varied], comparisons: [
    {...check, vary: ['policy.durationMinutes']}
  ]}, []).plannedComparisons[0].assessment, 'inconclusive');
});

test('arm acquisition retains an unavailable case and rejects a changed runtime fingerprint', async () => {
  const {runs, ...source} = arm('control');
  let opened = false;
  const observed = await observeArm('control', manifest, {
    fingerprint: () => opened ? {...source, bundle: digest('2')} : source,
    openCase: async input => {
      assert.deepEqual(input, scenario);
      opened = true;
      return {unavailable: 'required route has no stable predecessor'};
    }
  });
  assert.equal(observed.runs[0].status, 'unavailable');
  assert.equal(observed.sourceChangedDuringRun, true);
  assert.throws(() => study(manifest, [observed]), /stability/);
});

test('a native fish sale contributes the committed amount and a rejected retry contributes no gold', async () => {
  const Records = require('../../src/fishing_records');
  const actor = {uid: 'test-actor', gold: 30, food: {fish: 2}, farmGoods: {}};
  const observed = await observeJourney({
    readBalances: () => ({purse: actor.gold, bank: 0, household: 0}),
    async play() {
      const sale = Records.sellLegacy(actor, 0, 'fish', 2);
      assert.equal(sale.gold, 2);
      assert.equal(Records.sellLegacy(actor, 0, 'fish', 2), null);
      return {status: 'completed', events: [
        {...time, season: 'unobserved'},
        {type: 'gold', id: 'native-sale', season: 'unobserved', category: 'sale',
          postings: [{account: 'purse', delta: sale.gold}]}
      ]};
    }
  }, scenario);
  assert.equal(measure(observed).operatingNet, 2);
  assert.equal(measure(observed).closing.purse, 32);
});

const {nativeCase, stamp, bindLandScene} = require('./seasons-acquire.cjs');
const {openRoutes, exportRoutes} = require('./seasons-route-import.cjs');
const {stepEvents} = require('./seasons-browser.cjs');

test('native farm and fishing acquisitions reconcile actual receipts through the ledger', () => {
  const farmer = nativeCase({seed: 1729, discipline: 'farming', policy: {
    driver: 'farm-replay', config: {route: 'financed', maxHours: 3}
  }});
  const farm = measure(farmer);
  assert.equal(farm.status, 'censored');
  assert(farm.totals.sale > 0 && farm.totals.capital < 0 && farm.outcomes['accepted-xp'] > 0);
  assert(farm.time.foreground >= 3 * hour);
  const fish = measure(nativeCase({seed: 1729, discipline: 'fishing', policy: {
    driver: 'fishing-replay', config: {sessionMinutes: 30}
  }}));
  assert.equal(fish.time.foreground, hour / 2);
  assert.equal(fish.outcomes.landings, fish.outcomes.sales);
  assert(fish.outcomes.sales > 0 && fish.operatingNet > 0 && fish.outcomes['accepted-xp'] > 0);
});

test('specialist field replays emit sales for sold crops and XP for retained companions', () => {
  function sample(discipline) {
    return measure(nativeCase({seed: 1729, discipline, policy: {driver: 'field-replay'}}));
  }
  const forage = sample('foraging');
  assert(forage.outcomes.harvests > 0 && forage.totals.sale > 0);
  const tame = sample('taming');
  assert(tame.outcomes['companions-retained'] > 0 && tame.outcomes['accepted-xp'] > 0);
  assert.equal(tame.totals.sale, 0);
});

test('measured route import matches the manifest, reconciles fees and retains terminal failures', () => {
  const source = {revision: 'a'.repeat(40), geography: digest('b')};
  const route = {caseId: scenario.id, seed: scenario.seed, routeId: scenario.routeId, mode: 'ferry',
    direction: 'return', season: 'winter', elapsedMs: 60000, dangerMs: 0, effectMs: 0,
    arrived: true, interactionReached: false, reason: 'endpoint-unreachable', opening,
    closing: {...opening, purse: opening.purse - 3}, fees: [{receipt: 'ferry-1', account: 'purse', gold: 3}]};
  const capture = {...source, version: 1, method: 'browser', captureBundle: digest('c'), cases: [route]};
  const input = {...scenario, policy: {direction: 'return', mode: 'ferry', season: 'winter'}};
  const read = openRoutes(capture, source);
  const result = measure(read(input));
  assert.equal(result.status, 'failed');
  assert.equal(result.operatingNet, -3);
  assert.equal(result.routes[0].arrived, false);
  assert.equal(result.time.foreground, 60000);
  assert.equal(read({...input, id: 'missing'}).status, 'unavailable');
  assert.throws(() => read({...input, seed: 1730}), /seed/);
  assert.throws(() => openRoutes(capture, {...source, geography: digest('e')}), /geography/);
  assert.throws(() => measure(openRoutes({...capture, cases: [{...route, closing: opening}]}, source)(input)), /balances disagree/);
  const exported = exportRoutes({...source, sourceChangedDuringRun: false, bundle: digest('c'), runs: [
    {...read(input), input, caseId: input.id, method: 'local-browser-actions'}
  ]});
  assert.equal(measure(openRoutes(exported, source)(input)).operatingNet, -3);
  assert.throws(() => exportRoutes({...source, sourceChangedDuringRun: true, runs: []}), /Unstable/);
});

test('browser ledger uses the native sleep receipt and separates elapsed environment time', () => {
  const before = {time: 100, xp: 3, level: 1, cap: 50, balance: opening, deaths: 0, skills: {},
    calendar: {elapsedMs: 1000, season: 'winter', observedSkips: []}};
  const after = {...before, time: 200, xp: 10, level: 2, calendar: {
    elapsedMs: 3090, season: 'spring', lastSleepDay: 39,
    observedSkips: [{ms: 2000, departure: 39, wake: 3000}]
  }};
  const rows = stepEvents(before, after, {kind: 'click', sleep: true}, 1);
  const audited = measure({status: 'completed', opening, closing: opening, events: rows});
  assert.equal(audited.time.foreground, 90);
  assert.equal(audited.time.skipped, 2000);
  assert.equal(audited.outcomes['accepted-xp'], 7);
  assert.equal(audited.milestones['level-2'], 90 / hour);
  assert.throws(() => stepEvents(before, after, {kind: 'click'}, 1), /Unexpected sleep/);
  assert.throws(() => stepEvents(before, {...before, balance: closing}, {kind: 'click'}, 1), /Unclassified/);
});

test('manifest stamping builds deterministic held-back seed and route cohorts', () => {
  const {seed, cohort, ...unseeded} = scenario;
  const value = stamp({...manifest, cases: [unseeded], caseSeeds: {tuning: [17], confirmation: [29]},
    routeSeeds: {confirmation: [29]}});
  assert.deepEqual(value.cases.map(row => [row.seed, row.cohort]), [
    [17, 'tuning'], [29, 'confirmation'], [29, 'confirmation'], [29, 'confirmation']
  ]);
  assert.deepEqual(value.cases.slice(2).map(row => row.policy.direction), ['outbound', 'return']);
});

test('provisional employer manifest spans all ten careers and keeps prepared and earned profiles distinct', () => {
  const {careerTemplate} = require('./seasons-career-cases.cjs');
  const planned = stamp(careerTemplate());
  assert.equal(new Set(planned.cases.map(row => row.discipline)).size, 10);
  assert.equal(planned.cases.length, 120);
  const farmer = planned.cases.filter(row => row.discipline === 'farming');
  assert.deepEqual(farmer.slice(0, 7).map(row => row.policy.config.rank), [0, 25, 45, 70, 95, 100, 120]);
  assert.equal(farmer.find(row => row.id.endsWith('earned-0')).policy.config.allocateEarned, true);
});

test('prepared-land recovery binding provides the missing callback and honors a supplied scene', () => {
  const source = 'const Scene=io.scene, DP=io.dungeon; return Scene.isSwimming();';
  const call = new Function('io', bindLandScene(source));
  assert.equal(call({scene: {}}), false);
  assert.equal(call({scene: {isSwimming: () => true}}), true);
  assert.throws(() => bindLandScene('changed runtime host'), /marker changed/);
});

const {confirmationTemplate, browserConfirmationTemplate} = require('./seasons-confirmation-cases.cjs');
const {studyClock} = require('./seasons-play-clock.cjs');
const {careerCase} = require('./seasons-career.cjs');
const {resolve} = require('node:path');

test('independent confirmation explicitly schedules long horizons and public browser proof', () => {
  const plan = stamp(confirmationTemplate());
  const seeds = new Set(plan.cases.map(row => row.seed));
  assert.deepEqual([...seeds], [73129, 90191, 30299]);
  assert(plan.cases.every(row => row.cohort === 'confirmation'));
  assert(plan.cases.some(row => row.policy.config.minutes === 3600));
  assert(plan.cases.some(row => row.policy.config.minutes === 4200));
  const browser = browserConfirmationTemplate();
  const job = browser.cases.find(row => row.discipline === 'alchemy');
  assert(job.policy.steps.some(step => step.kind === 'career-walk'));
  assert(job.policy.steps.some(step => step.kind === 'wait' && step.noWork));
  const field = browser.cases.find(row => row.discipline === 'foraging');
  assert(field.policy.steps.some(step => step.publicCrop === 'oats'));
});

test('world replay disconnects idle time from sleep debt and partitions a full 60-hour year', () => {
  const clock = studyClock(73129, 'spring', true);
  assert(clock.snapshot(), 'Integrated study requires the native world calendar');
  const time = {};
  clock.advance(60 * hour, false, (ms, before) => {time[before.season] = (time[before.season] ?? 0) + ms;});
  assert.equal(clock.snapshot().year, 2);
  assert.equal(clock.elapsed(), 60 * hour);
  assert.equal(Object.values(time).reduce((a, b) => a + b, 0), 60 * hour);
  assert.deepEqual(Object.keys(time).sort(), ['autumn', 'spring', 'summer', 'winter']);
});

test('integrated issuer stage uses capped work credit, real SQL and career XP', async () => {
  const result = await careerCase({seed: 73129, discipline: 'alchemy', policy: {config: {
    rank: 0, minutes: 2, accuracy: 1, responseSeconds: 10, walkMs: 30000, restMs: 1000, deskMs: 1000
  }}}, resolve(__dirname, '../../node_modules'));
  assert.equal(result.status, 'completed');
  const observed = measure(result);
  assert.equal(observed.totals.wage, 4);
  assert.equal(observed.outcomes['accepted-xp'], 5);
  assert.equal(observed.outcomes['stages-paid'], 1);
  assert.equal(result.diagnostics.activities.sql, 10000);
  assert(result.diagnostics.activities.rest > 0);
  assert.equal(Object.values(result.diagnostics.activities).reduce((sum, ms) => sum + ms, 0), 120000);
  assert.equal(result.diagnostics.simulatedEligibleTravelMs, result.diagnostics.activities.walk);
});

test('income cases keep independent seeds, actual deliveries and SQL interruptions distinguishable', () => {
  const {incomeTemplate} = require('./seasons-income-cases.cjs');
  const sessions = stamp(incomeTemplate('sessions'));
  const sustained = stamp(incomeTemplate('sustained'));
  assert.deepEqual([...new Set(sessions.cases.map(row => row.seed))], [45107, 65309, 112129]);
  const config = group => sessions.cases.find(row => row.group === group).policy.config;
  const slower = config('alchemy-slow-sql-60m');
  const {interruptEvery, interruptMs, ...otherwiseSame} = config('alchemy-slow-sql-interrupted-60m');
  assert.deepEqual(otherwiseSame, slower);
  assert.deepEqual([interruptEvery, interruptMs], [3, 45000]);
  assert(sustained.cases.some(row => row.policy.config.fieldOrders === true && row.policy.config.rank === undefined));
  assert(sustained.cases.some(row => row.policy.config.stopLevel === 70));
});

test('botanical career stages surrender earned samples and pay the delivery allowance without more production XP', async () => {
  const run = await careerCase({seed: 45107, discipline: 'foraging', policy: {config: {
    rank: 70, region: 6, season: 'summer', fieldOrders: true, minutes: 60, accuracy: 1
  }}}, resolve(__dirname, '../../node_modules'));
  assert.equal(run.status, 'completed');
  const {outcomes, totals} = measure(run);
  assert(outcomes['actual-field-samples-delivered'] > 0);
  assert(outcomes['actual-field-samples-delivered'] <= outcomes['genuine-field-lots']);
  assert.equal(outcomes['delivery-allowance-gold'], 12 * outcomes['actual-field-samples-delivered']);
  assert(outcomes['field-production-xp'] > 0);
  assert.equal(totals.wage, outcomes['field-delivery-gold'] + outcomes['issued-wage-gold']);
});

test('annual window excludes receipts from later actions and reports a short run as missing', () => {
  const {cashAt} = require('./seasons-income-summary.cjs');
  const {recorder} = require('./seasons-native-ledger.cjs');
  const trace = recorder('test');
  const actor = {gold: 30};
  trace.open(actor);
  trace.clock(60 * 3600);
  trace.gold('wage', 'purse', 120);
  trace.outcome('accepted-xp', 60);
  trace.levels(10);
  trace.clock(60 * 3600 + 1);
  trace.gold('sale', 'purse', 500);
  actor.gold += 620;
  trace.close(actor);
  const run = trace.result('completed');
  assert.deepEqual(cashAt(run, 60), {netPerHour: 2, xpPerHour: 1, milestoneLevel: 10});
  assert.equal(cashAt(run, 70), null);
});

test('income comparisons keep censored annual windows and reject missing seed coverage', () => {
  const {comparisons} = require('./seasons-income-summary.cjs');
  const {recorder} = require('./seasons-native-ledger.cjs');
  function annual(group, seed, gold, hours, status) {
    const actor = {gold: 0};
    const trace = recorder('test');
    trace.open(actor);
    trace.clock(hours * 3600);
    trace.gold('wage', 'purse', gold);
    actor.gold += gold;
    trace.close(actor);
    return {...trace.result(status, status === 'censored' ? 'End gate is unobserved' : undefined), input: {group, seed}};
  }
  const runs = [1, 2, 3].flatMap(seed => [
    annual('swords-earned-level-70', seed, 600, 60, 'censored'),
    annual('farming-issued-60h', seed, 300, seed === 3 ? 59 : 60, 'completed')
  ]);
  const result = comparisons([{revision: 'source', name: 'final', runs}])['source/final'];
  const gap = result['swords-to-issued-farming-annual-gold-percent'];
  assert.deepEqual(gap.interval, [-50, -50]);
  assert.deepEqual(gap.missing, [3]);
  assert.equal(gap.assessment, 'inconclusive');
});
