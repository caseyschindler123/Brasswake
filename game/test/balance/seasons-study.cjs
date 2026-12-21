'use strict';

const assert = require('node:assert/strict');
const {readFileSync, writeFileSync} = require('node:fs');
const {resolve} = require('node:path');
const {compareCases, distribution, wilson} = require('./seasons-compare.cjs');
const {measure, hour} = require('./seasons-ledger.cjs');
const {summarizeRoutes} = require('./seasons-routes.cjs');

const armNames = ['control', 'geography', 'final'];
const sha256 = /^[0-9a-f]{64}$/;
const levels = [2, 5, 10, 20, 25, 30, 40, 42, 50, 55, 60, 65, 70];

function matchedInput(testCase, vary) {
  const {id, group, ...match} = testCase;
  match.policy = {...match.policy};
  for (const field of vary) {
    if (['discipline', 'routeId'].includes(field)) delete match[field];
    else {
      assert(/^policy\.[a-z][a-zA-Z0-9_-]*$/.test(field), 'Unknown declared variation: ' + field);
      const key = field.slice('policy.'.length);
      assert(Object.hasOwn(match.policy, key), 'Missing varied field: ' + field);
      delete match.policy[key];
    }
  }
  return match;
}

function plannedComparison(check, measurements, cases) {
  const {id, arm, pairs, metric, bounds, minSeeds, vary = []} = check;
  assert(typeof id === 'string' && id.length && armNames.includes(arm));
  assert(Array.isArray(pairs) && pairs.length && bounds, 'Comparison requires planned pairs and bounds');
  assert(Array.isArray(vary) && new Set(vary).size === vary.length, 'Invalid comparison variation');
  assert(Number.isSafeInteger(minSeeds) && minSeeds >= 2, 'Declare a sample floor for each comparison');
  const pick = {
    'net-per-hour': run => run?.netPerHour,
    'level-50-hours': run => run?.milestones?.['level-50'],
    'level-70-hours': run => run?.milestones?.['level-70'],
    'calendar-acceleration': run => run?.time && (run.time.foreground + run.time.skipped) / run.time.foreground
  }[metric] ?? (/^net-per-hour-(spring|summer|autumn|winter)$/.test(metric)
    ? run => run?.seasonal?.[metric.slice('net-per-hour-'.length)]?.netPerHour : null);
  assert(typeof pick === 'function', 'Unknown planned metric');
  assert(['difference', 'relative-change'].includes(check.scale));
  const left = Object.create(null);
  const right = Object.create(null);
  const pairIds = new Set();
  const matched = pairs.map(({reference, subject}, index) => {
    const a = cases.get(reference);
    const b = cases.get(subject);
    assert(a && b && a.seed === b.seed && a.cohort === b.cohort, 'Planned pairs require matching seed and cohort');
    assert(a.cohort === check.cohort, 'Comparison cohort mismatch');
    assert.deepEqual(matchedInput(a, vary), matchedInput(b, vary), 'Undeclared difference in paired inputs');
    const pairId = JSON.stringify([reference, subject]);
    assert(!pairIds.has(pairId), 'Duplicate planned comparison pair');
    pairIds.add(pairId);
    const baseline = pick(measurements[arm]?.[reference]);
    const candidate = pick(measurements[arm]?.[subject]);
    if (check.scale === 'difference') {
      left[index] = baseline;
      right[index] = candidate;
    } else if (baseline > 0 && Number.isFinite(candidate)) {
      left[index] = 0;
      right[index] = (candidate - baseline) / baseline;
    }
    return {id: String(index), seed: a.seed, reference, subject};
  });
  return {id, arm, cohort: check.cohort, metric, bounds, minSeeds, matched,
    ...compareCases(matched, left, right, value => value, bounds, minSeeds)};
}

function validateManifest(manifest) {
  assert.equal(manifest.version, 1);
  assert.match(manifest.harness, sha256);
  assert(manifest.cases.length > 0, 'Empty study manifest');
  const cases = new Map();
  const cohorts = {tuning: new Set(), confirmation: new Set()};
  for (const testCase of manifest.cases) {
    const {id, seed, routeId, discipline, policy, group, cohort} = testCase;
    for (const name of [id, routeId, discipline, group]) assert(typeof name === 'string' && name.length);
    assert(Number.isSafeInteger(seed) && seed > 0, 'Invalid seed');
    assert(policy && typeof policy === 'object' && !Array.isArray(policy), 'Missing measured policy');
    assert(Object.hasOwn(cohorts, cohort), 'Unknown cohort');
    assert(!cases.has(id), 'Duplicate case: ' + id);
    cases.set(id, testCase);
    cohorts[cohort].add(seed);
  }
  assert([...cohorts.confirmation].every(seed => !cohorts.tuning.has(seed)), 'Confirmation seeds overlap tuning seeds');
  return cases;
}

function readArm(arm, manifest, cases) {
  assert(armNames.includes(arm.name), 'Unknown study arm');
  assert.equal(arm.version, 1);
  assert.equal(arm.harness, manifest.harness, 'Harness mismatch');
  assert.match(arm.revision, /^[0-9a-f]{40}$/);
  for (const field of ['bundle', 'geography', 'economics']) assert.match(arm[field], sha256);
  assert.equal(arm.sourceChangedDuringRun, false, 'Source stability not verified');
  const measured = Object.create(null);
  for (const run of arm.runs) {
    assert(!Object.hasOwn(measured, run.caseId), 'Duplicate run: ' + run.caseId);
    assert(cases.has(run.caseId), 'Unplanned case: ' + run.caseId);
    assert.deepEqual(run.input, cases.get(run.caseId), 'Unmatched run inputs');
    measured[run.caseId] = measure(run);
  }
  return measured;
}

function summarize(cases, runs, riskMeasures) {
  const counts = {completed: 0, failed: 0, censored: 0, unavailable: 0, missing: 0};
  const observed = [];
  for (const testCase of cases) {
    const run = runs[testCase.id];
    counts[run?.status ?? 'missing']++;
    if (run?.time) observed.push(run);
  }
  const elapsed = observed.reduce((total, run) => total + run.time.foreground, 0);
  const net = observed.reduce((total, run) => total + run.operatingNet, 0);
  const risks = riskMeasures.map(({id, events, attempts}) => {
    const measured = observed.filter(run => Object.hasOwn(run.outcomes, events) &&
      Object.hasOwn(run.outcomes, attempts));
    let numerator = 0;
    let denominator = 0;
    for (const run of measured) {
      const count = run.outcomes[events];
      const eligible = run.outcomes[attempts];
      assert(count <= eligible, 'Risk events exceed attempts: ' + id);
      numerator += count;
      denominator += eligible;
    }
    return {id, numerator, denominator, missingRuns: cases.length - measured.length,
      interval: wilson(numerator, denominator)};
  });
  return {
    counts, risks, observedFailureInterval: wilson(counts.failed, observed.length),
    operatingNetPerHour: elapsed ? net * hour / elapsed : null,
    perRunNetPerHour: distribution(observed.map(run => run.netPerHour)),
    milestones: Object.fromEntries(levels.map(level => {
      const reached = observed.map(run => run.milestones['level-' + level]).filter(Number.isFinite);
      return [level, {...distribution(reached), observedWithoutMilestone: observed.length - reached.length}];
    }))
  };
}

function study(manifest, arms) {
  const cases = validateManifest(manifest);
  const measurements = Object.create(null);
  const sources = Object.create(null);
  for (const arm of arms) {
    assert(!Object.hasOwn(measurements, arm.name), 'Duplicate arm');
    measurements[arm.name] = readArm(arm, manifest, cases);
    const {runs, ...source} = arm;
    sources[arm.name] = source;
  }
  if (sources.control && sources.geography) {
    assert.equal(sources.control.economics, sources.geography.economics, 'Geography comparison changed economics');
  }
  if (sources.geography && sources.final) {
    assert.equal(sources.geography.geography, sources.final.geography, 'Final comparison changed geography');
  }

  const groups = new Map();
  for (const testCase of cases.values()) {
    const key = JSON.stringify([testCase.cohort, testCase.group]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(testCase);
  }
  return {
    sources, missingArms: armNames.filter(name => !sources[name]), declaredCases: manifest.cases.length,
    plannedComparisons: (manifest.comparisons ?? []).map(check => plannedComparison(check, measurements, cases)),
    coverage: Object.fromEntries(Object.entries(measurements).map(([name, runs]) => [
      name, summarizeRoutes(manifest.cases, runs, manifest.routeLegs)
    ])),
    groups: [...groups.values()].map(group => {
      const comparisons = [];
      for (const [left, right] of [['control', 'geography'], ['geography', 'final'], ['control', 'final']]) {
        if (!measurements[left] || !measurements[right]) continue;
        const compare = metric => compareCases(group, measurements[left], measurements[right], metric);
        comparisons.push({
        left, right, netPerHour: compare(run => run?.netPerHour),
          level50Hours: compare(run => run?.milestones?.['level-50']),
          level70Hours: compare(run => run?.milestones?.['level-70'])
        });
      }
      return {
        cohort: group[0].cohort, group: group[0].group,
        results: Object.fromEntries(Object.entries(measurements).map(([name, runs]) => [
          name, summarize(group, runs, manifest.risks ?? [])
        ])),
        comparisons
      };
    }),
    measurements
  };
}

if (require.main === module) {
  const [manifestPath, output, ...armPaths] = process.argv.slice(2);
  assert(manifestPath && output && armPaths.length, 'Usage: node seasons-study.cjs manifest.json report.json arm.json [...]');
  const read = path => JSON.parse(readFileSync(resolve(path), 'utf8'));
  const report = study(read(manifestPath), armPaths.map(read));
  writeFileSync(resolve(output), JSON.stringify(report, null, 2) + '\n', {flag: 'wx'});
}

module.exports = {study, levels, validateManifest};
