/* Local browser checks using Playwright case identities. */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { parseArgs } = require('node:util');
const { PROFILES } = require('./scope-policy');
const { ALL_SUITES, normalizeSuites } = require('./ui-suites');
const { checkExecution, failedCases, readCases, resolveCases } = require('./repair-validation');

const game = path.resolve(__dirname, '..');
const usage = [
  'node game/test/browser-check.js list --profile PROFILE [--suite SUITE]',
  'node game/test/browser-check.js run --profile PROFILE --suite SUITE',
  'node game/test/browser-check.js run --profile PROFILE --id ID [--suite SUITE]',
  'node game/test/browser-check.js run --profile PROFILE --case "FILE › FULL TITLE"',
  'node game/test/browser-check.js run --profile PROFILE --failed PATH',
  'Repeat --suite, --id or --case to select multiple entries of the same kind.',
  'For run, --output PATH creates a new evidence directory. PATH for --failed is a Playwright JSON report or complete text job log.',
  'Profiles: ' + PROFILES.join(', '),
].join('\n');

function exactCase(description) {
  const separator = description.indexOf(' › ');
  const file = description.slice(0, separator);
  const title = description.slice(separator + 3);
  assert(separator > 0 && /^[\w-]+(?:\.spec)?\.js$/.test(file) && title.trim() &&
    !/[\x00-\x1f\x7f]/.test(title), 'Expected a browser filename and full title separated by ›.');
  return { file, title };
}

function failuresFrom(file, profile) {
  const input = path.resolve(file);
  const info = fs.statSync(input);
  assert(info.isFile() && info.size <= 32 * 1024 * 1024, 'Expected a retained browser report or log no larger than 32 MiB.');
  const source = fs.readFileSync(input, 'utf8').replace(/^\uFEFF/, '');
  if (source.trimStart().startsWith('{')) {
    const failed = readCases(JSON.parse(source), profile).filter(test =>
      test.statuses.some(status => ['failed', 'timedOut', 'interrupted'].includes(status)));
    assert(failed.length, 'No failed cases for this profile in the report.');
    return failed;
  }
  const failed = failedCases(source.replace(/( › )test\\browser\\/g, '$1test/browser/'), profile);
  assert(failed.length, 'No complete, supported failure subset for this profile in the log.');
  return failed;
}

function sameIds(expected, actual) {
  const ids = cases => cases.map(test => test.id).sort();
  assert.deepEqual(ids(actual), ids(expected), 'Playwright selected different IDs from the verified inventory.');
}

function runPlaywright(args, env, capture = false) {
  const runner = require.resolve('@playwright/test/cli');
  const result = spawnSync(process.execPath, [runner, 'test', ...args], {
    cwd: game, env, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
    stdio: capture ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  });
  if (result.error) throw result.error;
  return result;
}

function evidenceDirectory(output) {
  if (output) {
    const directory = path.resolve(output);
    fs.mkdirSync(directory);
    return directory;
  }
  const parent = path.resolve(game, '../work/browser-checks');
  fs.mkdirSync(parent, { recursive: true });
  return fs.mkdtempSync(path.join(parent, 'run-'));
}

function relevantArtifacts(report, outcomes) {
  const failures = new Map(outcomes.filter(test =>
    test.statuses.some(status => status !== 'passed' && status !== 'skipped')).map(test => [test.id, test]));
  function visit(suite) {
    return [...(suite.specs || []).filter(spec => failures.has(spec.id)).map(spec => ({
      ...failures.get(spec.id),
      artifacts: spec.tests.flatMap(test => test.results).flatMap(result => result.attachments || [])
        .filter(attachment => attachment.path && ['trace', 'screenshot', 'fixture-state'].includes(attachment.name))
        .map(({ name, path: file }) => ({ name, path: file })),
    })), ...(suite.suites || []).flatMap(visit)];
  }
  return report.suites.flatMap(visit);
}

function main(argv) {
  const { values, positionals, tokens } = parseArgs({
    args: argv, allowPositionals: true, tokens: true,
    options: {
      profile: { type: 'string' }, suite: { type: 'string', multiple: true },
      id: { type: 'string', multiple: true }, case: { type: 'string', multiple: true },
      failed: { type: 'string' }, output: { type: 'string' }, help: { type: 'boolean' },
    },
  });
  for (const option of ['profile', 'failed', 'output', 'help']) {
    assert(tokens.filter(token => token.kind === 'option' && token.name === option).length <= 1, 'Duplicate option --' + option);
  }
  if (values.help) {
    console.log(usage);
    return 0;
  }
  const [mode] = positionals;
  assert(positionals.length === 1 && ['list', 'run'].includes(mode), 'Choose list or run. Use --help for examples.');
  const { profile, suite, id, case: descriptions, failed, output } = values;
  assert(PROFILES.includes(profile), 'Choose one supported --profile. Use --help to list profiles.');
  assert([id, descriptions, failed].filter(Boolean).length <= 1, 'Choose only one of --id, --case or --failed.');
  assert(mode === 'run' || !output, '--output applies only to run.');
  assert(mode !== 'run' || suite || id || descriptions || failed, 'Run requires a suite or an exact selection.');

  const suites = suite ? normalizeSuites(suite) : ALL_SUITES;
  const env = { ...process.env, BW_UI_SUITES: JSON.stringify(suites) };
  for (const key of ['BW_LIVE', 'BW_UI_SESSION_PROFILE', 'BW_SCENES', 'BW_SCENE_PROFILES',
    'PW_TEST_REPORTER', 'PLAYWRIGHT_JSON_OUTPUT_FILE', 'PLAYWRIGHT_JSON_OUTPUT_DIR',
    'PLAYWRIGHT_JSON_OUTPUT_NAME']) delete env[key];
  const base = ['--project=' + profile, '--workers=1', '--retries=0'];
  function discover(args = []) {
    const result = runPlaywright([...base, ...args, '--list', '--reporter=json'], env, true);
    if (result.status) throw Error('Playwright discovery failed. ' + (result.stdout || '').slice(0, 2000));
    return readCases(JSON.parse(result.stdout), profile);
  }
  const requested = failed ? failuresFrom(failed, profile) : descriptions?.map(exactCase);
  const inventory = discover();
  const exact = Boolean(id || requested);
  const found = id ? id.map(key => {
    const match = inventory.find(test => test.id === key);
    assert(match, 'Unknown or unsupported test ID for this profile and suite: ' + key);
    return match;
  }) : requested ? resolveCases(requested, inventory) : inventory;
  assert(found.length && new Set(found.map(test => test.id)).size === found.length,
    'Select at least one unique browser case.');
  if (mode === 'list') {
    for (const test of found) console.log(test.id + '\t' + test.file + ' › ' + test.title);
    return 0;
  }

  const directory = evidenceDirectory(output);
  const manifest = path.join(directory, 'cases.txt');
  const reportFile = path.join(directory, 'playwright.json');
  const planned = found.map(test => test.file + ' › ' + test.title);
  // Preserve ui.spec.js registration for imported case definitions.
  planned.push('ui.spec.js › ' + createHash('sha256').update(JSON.stringify(planned)).digest('hex'));
  fs.writeFileSync(manifest, planned.join('\n') + '\n');
  sameIds(found, discover(['--test-list', manifest]));

  const args = [...base, '--test-list', manifest, '--output', path.join(directory, 'artifacts'), '--reporter=list,json'];
  const packageDir = path.resolve(game, env.BW_DIST || 'dist');
  let release;
  try {
    const { commit, htmlSha256 } = JSON.parse(fs.readFileSync(path.join(packageDir, 'release.json'), 'utf8'));
    if (/^[a-f0-9]{40}$/.test(commit) && /^[a-f0-9]{64}$/.test(htmlSha256)) release = { commit, htmlSha256 };
  } catch { /* A missing package marker does not prevent diagnosing local builds. */ }
  const receipt = { invocation: ['node', 'game/test/browser-check.js', ...argv], profile,
    packageDir, release, port: env.BW_TEST_PORT || (env.GITHUB_ACTIONS === 'true' ? '8781' : 'auto'),
    suites: suites, selected: found.map(({ id, file, title }) => ({ id, file, title })), status: 'incomplete' };
  const receiptFile = path.join(directory, 'result.json');
  console.log('Evidence: ' + directory);
  try {
    const run = runPlaywright(args, { ...env, BW_BROWSER_CHECK_DIAGNOSTICS: '1', PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile });
    if (fs.existsSync(reportFile)) {
      const report = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
      const outcomes = readCases(report, profile);
      sameIds(found, outcomes);
      receipt.outcomes = outcomes;
      receipt.failures = relevantArtifacts(report, outcomes);
      receipt.report = reportFile;
      receipt.status = run.status === 0 ? 'passed' : 'failed';
      if (run.status === 0) checkExecution(found, outcomes, exact);
    }
    if (run.status === 0 && receipt.status === 'incomplete') throw Error('Playwright did not write a completion report.');
    return run.status ?? 1;
  } catch (error) {
    receipt.status = 'incomplete';
    throw error;
  } finally {
    fs.writeFileSync(receiptFile, JSON.stringify(receipt, null, 2) + '\n');
    console.log('Result: ' + receiptFile);
  }
}

if (require.main === module) {
  try { process.exitCode = main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = {exactCase};
