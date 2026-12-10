const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { PROFILES } = require('./scope-policy');
const { ALL_SUITES, suitesFromEnvironment } = require('./ui-suites');
const timings = require('./browser-shard-timings.json');

function timedPartition(cases, project, count, history = timings) {
  const profile = history.profiles.indexOf(project);
  if (profile === -1) return undefined;
  const weighted = cases.map(test => ({ ...test, seconds: history.medianSecondsByFile[test.file]?.[profile] }));
  if (weighted.some(test => !Number.isFinite(test.seconds) || test.seconds <= 0)) return undefined;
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
  return shards;
}

function playwright(args, capture = false) {
  const result = spawnSync(process.execPath, [require.resolve('@playwright/test/cli'), 'test', ...args], {
    cwd: path.resolve(__dirname, '..'), stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  return result;
}

function discover(args, project) {
  const result = playwright([...args, '--list', '--reporter=json'], true);
  if (result.status !== 0) throw Error('Playwright discovery failed for ' + project + '.');
  const report = JSON.parse(result.stdout);
  assert.deepEqual(report.errors, []);
  const cases = [];
  function visit(suite, titles) {
    for (const spec of suite.specs || []) {
      assert.deepEqual(spec.tests.map(test => test.projectName), [project]);
      cases.push({ id: spec.id, file: spec.file,
        description: [spec.file, ...titles, spec.title].join(' › ') });
    }
    for (const child of suite.suites || []) visit(child, [...titles, child.title]);
  }
  for (const suite of report.suites) visit(suite, []);
  assert.equal(new Set(cases.map(test => test.id)).size, cases.length, 'Playwright case IDs must be unique.');
  return { report, cases };
}

function runShard([project, shard, option, ...extra]) {
  if (!PROFILES.includes(project) || !/^(?:1\/1|[12]\/2|[1-4]\/4)$/.test(shard) ||
      (option !== undefined && option !== '--list') || extra.length) {
    throw Error('Expected a browser project, 1/1, a two-way shard, or a four-way shard, and optional --list.');
  }
  const args = ['--project=' + project];
  const native = [...args, '--shard=' + shard];
  const listOnly = option === '--list';
  const print = report => { console.log(JSON.stringify(report)); return 0; };
  const execute = argv => playwright(argv).status ?? 1;

  // Keep the existing split for focused plans, session filters, and any full
  // inventory lacking empirical timings. Every runner for a profile sees the same inputs.
  let partition;
  if (shard.endsWith('/4') && !process.env.BW_UI_SESSION_PROFILE && suitesFromEnvironment().length === ALL_SUITES.length) {
    partition = timedPartition(discover(args, project).cases, project, 4);
  }
  if (!partition) return listOnly ? print(discover(native, project).report) : execute(native);

  const selected = partition[Number(shard[0]) - 1];
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-shard-'));
  const manifest = path.join(directory, 'tests.txt');
  try {
    fs.writeFileSync(manifest, selected.cases.map(test => test.description).join('\n') + '\n');
    const selectedArgs = [...args, '--test-list', manifest];
    const matched = discover(selectedArgs, project);
    const ids = cases => cases.map(test => test.id).sort();
    if (JSON.stringify(ids(matched.cases)) !== JSON.stringify(ids(selected.cases))) {
      throw Error('Playwright matched a different inventory for ' + project + ' shard ' + shard +
        ' (' + matched.cases.length + ' matched, ' + selected.cases.length + ' planned).');
    }
    if (listOnly) return print(matched.report);
    console.log('Timed browser shard %s %s: %d cases, %d modeled seconds.',
      project, shard, selected.cases.length, selected.load);
    return execute(selectedArgs);
  } finally {
    fs.rmSync(manifest, { force: true });
    fs.rmdirSync(directory);
  }
}

if (require.main === module) process.exitCode = runShard(process.argv.slice(2));
module.exports = { timedPartition };
