const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const { assignmentDigest, digest, executionReceipt, timingIdentity, verifyExecution } = require('./browser-execution');
const { PROFILES } = require('./scope-policy');
const { ALL_SUITES, suitesFromEnvironment } = require('./ui-suites');
const timings = require('./browser-shard-timings.json');

function timedPartition(cases, project, count, history = timings) {
  assert(PROFILES.includes(project), 'Unsupported timing profile: ' + project);
  assert(history && typeof history === 'object' && !Array.isArray(history), 'Browser scheduling history must be an object.');
  assert(Number.isInteger(count) && count > 0 &&
    cases.every(test => test && typeof test.id === 'string' && test.id && typeof test.file === 'string' && test.file) &&
    new Set(cases.map(test => test.id)).size === cases.length, 'Invalid scheduling inventory or shard count.');
  const positive = value => Number.isFinite(value) && value > 0;
  const profile = Array.isArray(history.profiles) ? history.profiles.indexOf(project) : -1;
  const measurements = history.observationsByProfile?.[project];
  // Last complete four-shard observation for this engine. Never attribute
  // WebKit costs to a newer Chromium run with a missing WebKit shard.
  const source = timingIdentity(history.caseSourceByProfile ?
    history.caseSourceByProfile[project] : history.caseSource);
  const sourceRuns = Array.isArray(history.sourceRuns) ? history.sourceRuns.map(String).filter(run => /^[1-9]\d*$/.test(run)) : [];
  const fileMedians = history.medianSecondsByFile || {};
  // Use an upper-quartile estimate for unknown suites, and 60 seconds when a
  // supported profile has no history. The historical data is advisory.
  const medians = Object.values(fileMedians).map(values => values?.[profile]).filter(positive).sort((a, b) => a - b);
  const profileEstimate = medians[Math.floor((medians.length - 1) * .75)];
  const weighted = cases.map(test => {
    const measuredMs = measurements?.[test.id];
    const fileEstimate = fileMedians[test.file]?.[profile];
    // The migration cases are registered by the first-day suite.
    const suite = test.suite ?? (test.file === 'first-day-migration.js' ? 'first-day' : path.basename(test.file, '.js'));
    const suiteEstimate = history.suiteSecondsByProfile?.[project]?.[suite];
    if (source && positive(measuredMs) && measuredMs / 1000 > 0)
      return { ...test, seconds: measuredMs / 1000, kind: 'case', sourceRuns: [source.run], source };
    if (positive(fileEstimate)) return { ...test, seconds: fileEstimate, kind: 'file', sourceRuns };
    if (positive(suiteEstimate)) return { ...test, seconds: suiteEstimate, kind: 'suite', sourceRuns };
    if (positive(profileEstimate)) return { ...test, seconds: profileEstimate, kind: 'profile', sourceRuns };
    return { ...test, seconds: 60, kind: 'default', sourceRuns: [] };
  });
  weighted.sort((a, b) => b.seconds - a.seconds || (a.id < b.id ? -1 : 1));
  // Playwright filters collection by file before loading the imports registered
  // through ui.spec.js. Each manifest must select a case from that entry file.
  const entryCases = weighted.filter(test => test.file === 'ui.spec.js').slice(0, count);
  if (entryCases.length !== count) return undefined;
  const assigned = new Set(entryCases.map(test => test.id));
  const shards = entryCases.map(test => ({ load: test.seconds, cases: [test] }));
  for (const test of weighted) {
    if (assigned.has(test.id)) continue;
    const next = shards.reduce((best, shard) => shard.load < best.load ? shard : best);
    next.cases.push(test);
    next.load += test.seconds;
  }
  assert(shards.every(shard => Number.isFinite(shard.load)), 'Browser estimated shard load overflowed.');
  return shards;
}

function schedulingReceipts(partition, project, history = timings) {
  const weights = partition.map(shard => shard.cases.map(({ id, seconds, kind, sourceRuns, source }) =>
    ({ id, seconds, kind, sourceRuns, ...(source ? { source } : {}) })).sort((a, b) => a.id < b.id ? -1 : 1));
  const inventorySha256 = digest(weights.flat().map(test => test.id).sort());
  const timingSha256 = digest(history);
  const assignmentSha256 = assignmentDigest(project, timingSha256, weights);
  return weights.map(assigned => ({
    mode: 'timed', inventorySha256, timingSha256, assignmentSha256,
    modeledSeconds: assigned.reduce((total, weight) => total + weight.seconds, 0), weights: assigned,
  }));
}

function playwright(args, capture = false, env = {}) {
  const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', ...args], {
    cwd: path.resolve(__dirname, '..'), stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { ...process.env, ...env },
  });
  if (result.error) throw result.error;
  return result;
}

function discover(args, project, env) {
  const result = playwright([...args, '--list', '--reporter=json'], true, env);
  if (result.status !== 0) throw Error('Playwright discovery failed for ' + project + '.');
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.errors, []);
  const cases = [];
  function visit(suite, titles) {
    for (const spec of suite.specs || []) {
      assert.deepEqual(spec.tests.map(test => test.projectName), [project]);
      cases.push({ id: spec.id, file: spec.file, title: spec.title,
        description: [spec.file, ...titles, spec.title].join(' › ') });
    }
    for (const child of suite.suites || []) visit(child, [...titles, child.title]);
  }
  for (const suite of report.suites) visit(suite, []);
  assert.equal(new Set(cases.map(test => test.id)).size, cases.length, 'Playwright case IDs must be unique.');
  return { report, cases };
}

function runWithReceipt(args, file, identity) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-execution-'));
  const eventFile = path.join(directory, 'events.jsonl');
  const save = events => {
    const receipt = executionReceipt(identity, events);
    fs.writeFileSync(file, JSON.stringify(receipt) + '\n');
    return receipt;
  };
  let receipt;
  let result;
  try {
    save([]);
    result = playwright([...args, '--retries=0'], false, { BW_BROWSER_EXECUTION_EVENTS: eventFile });
  } finally {
    try {
      const events = fs.existsSync(eventFile) ? fs.readFileSync(eventFile, 'utf8').trim().split('\n').map(line => {
        try { return JSON.parse(line); } catch { return { type: 'error' }; }
      }) : [];
      receipt = save(events);
    } finally {
      fs.rmSync(eventFile, { force: true });
      fs.rmdirSync(directory);
    }
  }
  if (result.status !== 0) {
    console.error('Browser execution %s %s: %d failed, %d missing, %d skipped, %d reporter errors.',
      identity.project, identity.shard, receipt.failed.length, receipt.missing.length, receipt.skipped.length, receipt.errors);
    return result.status ?? 1;
  }
  verifyExecution(receipt, identity);
  return 0;
}

function withTestList(descriptions, execute) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-shard-'));
  const manifest = path.join(directory, 'tests.txt');
  try {
    fs.writeFileSync(manifest, descriptions.join('\n') + '\n');
    return execute(manifest);
  } finally {
    fs.rmSync(manifest, { force: true });
    fs.rmdirSync(directory);
  }
}

function exactRetry(args, matched, identity, prior, receiptPath) {
  if (!['expected', 'inventory', 'schedule'].every(field => isDeepStrictEqual(prior[field], identity[field]))) {
    console.log('Original browser assignment differs. Running the complete shard.');
    return undefined;
  }
  const failed = new Set(prior.failed);
  const descriptions = matched.cases.filter(test => failed.has(test.id)).map(test => test.description);
  // Keep the entry file discoverable when only imported cases are requested.
  descriptions.push('ui.spec.js › ' + digest(descriptions));
  return withTestList(descriptions, manifest => {
    const retryArgs = [...args, '--test-list', manifest];
    let ids;
    try {
      ids = discover(retryArgs, identity.project).cases.map(test => test.id).sort();
    } catch (error) {
      console.log('Exact browser replay discovery failed. Running the complete shard. %s', error.message);
      return undefined;
    }
    if (!isDeepStrictEqual(ids, [...failed].sort())) {
      console.log('Exact browser replay collected different tests. Running the complete shard.');
      return undefined;
    }
    console.log('Replaying %d failed browser cases; preserving %d prior outcomes.', ids.length,
      prior.passed.length + prior.skipped.length);
    return runWithReceipt(retryArgs, receiptPath + '.retry.json', {
      project: identity.project, shard: '1/1', expected: ids, inventory: ids, timing: identity.timing,
    });
  });
}

function runShard([project, shard, option, receiptPath, ...extra]) {
  if (!PROFILES.includes(project) || !/^(?:1\/1|[12]\/2|[1-4]\/4|[1-6]\/6)$/.test(shard) ||
      ![undefined, '--list', '--receipt'].includes(option) ||
      (option === '--receipt' ? !receiptPath : receiptPath !== undefined) || extra.length) {
    throw Error('Expected a browser project, a 1, 2, 4 or 6-way shard, and optional --list or --receipt PATH.');
  }
  const args = ['--project=' + project];
  const native = [...args, '--shard=' + shard];
  const listOnly = option === '--list';
  const print = report => { console.log(JSON.stringify(report)); return 0; };
  const ids = cases => cases.map(test => test.id).sort();
  const first = shard.startsWith('1/');
  const count = Number(shard.split('/')[1]);
  const useTimings = [4, 6].includes(count) && !process.env.BW_UI_SESSION_PROFILE &&
    suitesFromEnvironment().length === ALL_SUITES.length;
  const full = useTimings || (receiptPath && first) ? discover(args, project) : undefined;
  if (process.env.BW_EVERYDAY) {
    assert(full && useTimings && [4,6].includes(count), 'Everyday checks require complete discovery and four or six shards.');
    full.cases = require('./everyday').filterCases(full.cases,JSON.parse(process.env.BW_EVERYDAY),
      require('./browser-approved-skips.json')[project]);
  }
  const execute = (argv, matched, schedule) => {
    if (!receiptPath) return playwright(argv).status ?? 1;
    const identity = {
      project, shard, expected: ids(matched.cases), ...(first ? { inventory: ids(full.cases) } : {}),
      schedule, timing: timingIdentity({ run: process.env.GITHUB_RUN_ID, attempt: process.env.GITHUB_RUN_ATTEMPT,
        source: process.env.GITHUB_SHA }),
    };
    const original = process.env.BW_BROWSER_RETRY_INPUT;
    const retry = original ? exactRetry(args, matched, identity, JSON.parse(fs.readFileSync(original, 'utf8')).browser, receiptPath) : undefined;
    return retry ?? runWithReceipt(argv, receiptPath, identity);
  };

  // Focused plans and session filters retain their existing native split.
  const partition = useTimings ? timedPartition(full.cases, project, count) : undefined;
  if (!partition) {
    assert(!process.env.BW_EVERYDAY,'Everyday scheduling could not cover every selected ID.');
    const matched = listOnly || receiptPath ? (shard === '1/1' && full ? full : discover(native, project)) : undefined;
    if (listOnly) return print(matched.report);
    const reason = useTimings ? 'insufficient entry-file cases for timed manifests' : 'focused or session plan';
    console.log('Native browser shard %s %s: %s.', project, shard, reason);
    return execute(native, matched, { mode: 'native', reason });
  }

  const selected = partition[Number(shard[0]) - 1];
  return withTestList(selected.cases.map(test => test.description), manifest => {
    const selectedArgs = [...args, '--test-list', manifest];
    const matched = discover(selectedArgs, project);
    if (JSON.stringify(ids(matched.cases)) !== JSON.stringify(ids(selected.cases))) {
      throw Error('Playwright matched a different inventory for ' + project + ' shard ' + shard +
        ' (' + matched.cases.length + ' matched, ' + selected.cases.length + ' planned).');
    }
    if (listOnly) return print(matched.report);
    console.log('Timed browser shard %s %s: %d cases, %d modeled seconds.',
      project, shard, selected.cases.length, selected.load);
    const schedule = schedulingReceipts(partition, project)[Number(shard[0]) - 1];
    const measured = schedule.weights.filter(test => test.kind === 'case').length;
    console.log('Browser schedule %s: %d measured, %d estimated cases.', schedule.assignmentSha256,
      measured, schedule.weights.length - measured);
    return execute(selectedArgs, matched, schedule);
  });
}

// Local, discovery-only rehearsal. Compare actual collection, including imported
// fixtures, with one independent unsharded inventory per profile.
function benchmark() {
  const env = { BW_UI_SESSION_PROFILE:'', BW_UI_SUITES:JSON.stringify(ALL_SUITES),
    BW_SCENES:'', BW_SCENE_PROFILES:JSON.stringify(PROFILES), BW_LIVE:'0', BW_UI_WORKERS:'1' };
  const rows = [];
  for (const project of PROFILES) {
    const args = ['--project=' + project];
    const full = discover(args, project, env).cases;
    const ids = cases => cases.map(test => test.id).sort();
    for (const count of [4, 6]) {
      const partition = timedPartition(full, project, count);
      assert(partition, 'Not enough entry-file cases to benchmark timed shards.');
      const actual = partition.flatMap(shard => withTestList(shard.cases.map(test => test.description), manifest => {
        const matched = discover([...args, '--test-list', manifest], project, env).cases;
        assert.deepEqual(ids(matched), ids(shard.cases), 'Benchmark assignment differs from Playwright collection.');
        return matched;
      }));
      assert.deepEqual(ids(actual), ids(full), 'Benchmark dropped or duplicated a case.');
      rows.push({ project, count, cases:actual.length,
        measured:partition.flatMap(shard => shard.cases).filter(test => test.kind === 'case').length,
        modeledLongestMinutes:Math.max(...partition.map(shard => shard.load)) / 60,
        modeledWorkerMinutes:partition.reduce((sum, shard) => sum + shard.load, 0) / 60 });
    }
  }
  console.log(JSON.stringify({ source:timings.caseSourceByProfile || timings.caseSource, rows,
    limits:'Discovery and modeled case time only. Check quota, queue, setup, storage and cost before enabling six.' }));
}

if (require.main === module) {
  if (process.argv.length === 3 && process.argv[2] === '--benchmark') benchmark();
  else process.exitCode = runShard(process.argv.slice(2));
}
module.exports = { discover, schedulingReceipts, timedPartition };
