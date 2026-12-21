'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const {resolve} = require('node:path');
const {coverageTemplate} = require('./seasons-coverage-cases.cjs');
const {careerCase} = require('./seasons-career.cjs');
const {measure, hour} = require('./seasons-ledger.cjs');
const {recorder} = require('./seasons-native-ledger.cjs');
const {coverageSummary} = require('./seasons-coverage-summary.cjs');

const modules = resolve(__dirname, '../../node_modules');

test('coverage compares all native careers and legal combat starts at the same foreground horizons', () => {
  const revision = '1'.repeat(40);
  for (const [mode, hours] of [['sessions', 2], ['annual', 71]]) {
    const {cases, caseSeeds} = coverageTemplate(mode, revision);
    assert.equal(cases.length, 28);
    assert.equal(new Set(cases.map(row => row.id)).size, 28);
    assert.equal(caseSeeds.confirmation.length, 3);
    for (const row of cases) {
      const {config, driver} = row.policy;
      assert(!config.interruptEvery);
      const seconds = row.id.endsWith('-steady') ? 20 : 35;
      if (driver === 'combat-replay') {
        assert(config.legalStart);
        assert.deepEqual(row.policy.nativeRuntimeRevisions, [revision]);
        assert.deepEqual([config.maxHours, config.querySeconds], [hours, seconds]);
      } else {
        assert(config.creationStart);
        assert.deepEqual([config.minutes, config.responseSeconds, config.restMs], [hours * 60, seconds, 0]);
      }
    }
  }
  assert.deepEqual(coverageTemplate('bow', revision).cases.map(row => row.discipline), ['archery', 'archery']);
  assert.equal(coverageTemplate('bow-audit', revision).caseSeeds.confirmation.length, 1);
  assert(coverageTemplate('hybrid', revision).cases.every(row => row.policy.config.harvestPlan !== 'mastery-survey'));
});

test('botanical hybrid settles distinct harvested lots and employer wages without a second claim', async () => {
  const result = await careerCase({discipline: 'foraging', seed: 20113, policy: {config: {
    harvestPlan: 'delivery-hybrid', rank: 70, region: 6, minutes: 90, calibrated: true, restMs: 0,
    responseSeconds: 20, returnDeskMs: 8000, accuracy: 1
  }}}, modules);
  assert.equal(result.status, 'completed');
  const {time, totals, outcomes} = measure(result);
  assert.equal(time.foreground, 1.5 * hour);
  assert(outcomes['lots-reserved-from-appraisal'] > 0);
  assert(outcomes['appraisals-paid'] > 0);
  assert(outcomes['actual-field-samples-delivered'] > 0);
  assert(outcomes['actual-field-samples-delivered'] <= outcomes['lots-reserved-from-appraisal']);
  assert(outcomes['appraisals-paid'] <= outcomes['lots-listed-for-appraisal']);
  assert.equal(totals.wage, outcomes['issued-wage-gold'] + outcomes['field-delivery-gold']);
  assert(totals.sale > 0);
});

test('coverage compares the same cash windows and includes the first actual wage milestone', () => {
  const runs = [1, 2, 3].flatMap(seed => [false, true].map(slower => {
    const actor = {gold: 0};
    const trace = recorder('test');
    trace.open(actor);
    trace.profile(1, 0, 0, 50);
    trace.clock(slower ? 210 : 150);
    trace.mark('first-public-wage');
    actor.gold += slower ? 5 : 10;
    trace.gold('wage', 'purse', actor.gold);
    trace.clock(1800);
    trace.close(actor);
    return {...trace.result('completed'), input: {seed, group: slower ? 'study-slower' : 'study-steady'}};
  }));
  const proof = coverageSummary({sourceChangedDuringRun: false, runs});
  assert.equal(proof.groups['study-steady'].wageHours['first-public-wage'].median, 150 / 3600);
  assert.equal(proof.groups['study-steady'].windows[2].n, 0);
  assert.equal(proof.pairedSlowerMinusSteady['study-steady'][.5].netPerHour.median, -10);
});

test('archery retains fallback earnings and reports separate bow-access windows', () => {
  const runs = [1, 2, 3].map(seed => {
    const actor = {gold: 0};
    const trace = recorder('test');
    trace.open(actor);
    trace.profile(1, 0, 0, 50);
    trace.clock(seed * 1200);
    if (seed < 3) trace.mark('first-bow-equipped');
    trace.clock(7200);
    trace.close(actor);
    return {...trace.result('completed'), input: {seed, group: 'coverage-archery-legal-steady'}};
  });
  const result = coverageSummary({sourceChangedDuringRun: false, runs}).groups['coverage-archery-legal-steady'];
  assert.equal(result.windows[2].n, 3);
  assert.equal(result.bowAcquiredWindows[.5].n, 1);
  assert.equal(result.bowAcquiredWindows[2].n, 2);
  assert.deepEqual(result.bowNotAcquired, [3]);
});
