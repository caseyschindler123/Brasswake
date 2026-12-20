const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { createHash, createHmac } = require('node:crypto');
const { runEvidence, requireEvidence, readJson } = require('./verification-receipt');

// Small disposable Playwright CLI stand-in. Exercise the real worker, process,
// inventory, file, lock and receipt boundaries without needing a browser.
function playwright() {
  const fs = require('node:fs');
  const path = require('node:path');
  const args = process.argv;
  const projectName = args[args.indexOf('--project') + 1];
  const listing = args.includes('--list');
  const grep = listing ? null : new RegExp(args[args.indexOf('--grep') + 1]);
  const mode = fs.readFileSync('dist/mode', 'utf8');
  const specs = [];
  if (!listing) {
    if (process.env.BW_TEST_PORT !== '0' || !args.includes('--workers=1') ||
        !args.includes('--retries=0') || !fs.existsSync(process.env.TMPDIR)) process.exit(1);
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  }
  const attachment = listing ? null : path.join(args[args.indexOf('--output') + 1], 'capture.txt');
  if (!listing) {
    fs.mkdirSync(path.dirname(attachment), { recursive: true });
    fs.writeFileSync(attachment, process.env.TMPDIR);
  }
  for (let i = 1; i <= 358; i++) {
    const title = 'case ' + i;
    if (grep && !grep.test(title)) continue;
    const id = '1'.repeat(20) + '-' + String(i).padStart(20, '0');
    const status = mode === 'fail' && i === 1 ? 'failed' : 'passed';
    specs.push({ file: 'example.js', title, id, tests: [{ projectName, timeout: 60000,
      results: listing ? [] : [{ status, attachments: i === 1 ? [{ path: attachment }] : [] }] }] });
  }
  const report = JSON.stringify({ suites: [{ specs }], errors: [] });
  if (listing) process.stdout.write(report);
  else fs.writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, report);
}

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-local-'));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true, maxRetries: 3 }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim();
  function put(file, content) {
    const name = path.join(cwd, file);
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(name, content);
    return name;
  }
  git('init', '-q');
  git('config', 'user.email', 'local@example.invalid');
  git('config', 'user.name', 'Receipt tests');
  put('.gitignore', 'game/dist/\ngame/node_modules/\ngame/binaries/\n');
  git('add', '.gitignore');
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  put('game/package-lock.json', '{}');
  put('game/playwright.config.js', '// example');
  put('game/test/browser/example.js', '// registered by the CLI');
  put('game/test/ui-suites.js', 'exports.normalizeSuites = values => values.sort();');
  put('game/test/ci-verify.js', "exports.verifyPackage = dir => require('fs').readFileSync(require('path').join(dir,'mode'),'utf8');");
  put('game/test/browser-path.js', "process.env.PLAYWRIGHT_BROWSERS_PATH = 'binaries';");
  git('add', 'game');
  git('commit', '-qm', 'browser fixture');
  const revision = git('rev-parse', 'HEAD');
  const binary = put('game/binaries/chromium_headless_shell-1/browser', 'browser');
  put('game/node_modules/.package-lock.json', '{}');
  put('game/node_modules/playwright-core/package.json', '{}');
  put('game/node_modules/playwright-core/browsers.json', '{}');
  put('game/node_modules/@playwright/test/cli.js', '(' + playwright + ')();');
  const htmlSha256 = createHash('sha256').update('test').digest('hex');
  put('game/dist/index.html', 'test');
  put('game/dist/release.json', JSON.stringify({ commit: revision, htmlSha256 }));
  const url = 'vendor/game-' + htmlSha256 + '.js';
  put('game/dist/' + url, 'test');
  put('game/dist/offline-manifest.json', JSON.stringify({
    files: [{ url: 'index.html', sha256: htmlSha256 }, { url, sha256: htmlSha256 }],
  }));
  const mode = put('game/dist/mode', 'ok');
  const browser = (id, start, n) => ({ id, type: 'browser', required: true, profile: 'phone-chromium',
    suites: ['example'], acceptance: 'Finish the selected cases',
    cases: Array.from({ length: n }, (_, j) => ({ title: 'case ' + (start + j), file: 'game/test/browser/example.js' })) });
  const plan = { version: 1, kind: 'combined', base, revision, systems: ['verification'], risks: [],
    checks: [{ type: 'diff', id: 'diff', required: true, acceptance: 'Patch is clean' },
      browser('first', 1, 323), browser('last', 324, 35)] };
  const file = path.join(cwd, '.git', 'brasswake-evidence', 'combined-' + revision + '-' + base + '.json');
  const run = options => runEvidence(plan, { cwd, workers: 1, ...options });
  const verify = options => requireEvidence('combined', revision, base, { cwd, ...options });
  const interrupt = options => assert.throws(() => run({ ...options,
    onCheckpoint({ completed }) { if (completed === 323) throw Error('intentional stop'); } }), /intentional stop/);
  return { cwd, plan, file, run, verify, interrupt, mode, binary };
}

test('resume keeps 323 sealed passes and runs the missing 35, with the same outcomes as a fresh run', t => {
  const { run, file, verify, interrupt } = fixture(t);
  const selectionDigest = 'a'.repeat(64);
  interrupt({ selectionDigest });
  assert.throws(verify, /did not finish/);
  const stopped = readJson(file);
  assert.equal(stopped.results[1].completed.length, 323);
  fs.writeFileSync(file + '.lock', '2147483647');
  const resumed = run({ selectionDigest });
  assert.deepEqual(resumed.resumed, ['diff', 'first']);
  assert.equal(resumed.previousSeal, stopped.seal);
  assert.equal(verify().selectionDigest, selectionDigest);
  assert.deepEqual(verify().results[1], stopped.results[1]);
  const history = path.join(path.dirname(file), 'history', stopped.seal + '.json');
  assert.deepEqual(readJson(history), stopped);
  const fresh = run({ benchmark: true });
  assert.equal(verify().seal, resumed.seal);
  const outcomes = receipt => receipt.results.flatMap(result => result.completed || []);
  assert.equal(outcomes(resumed).length, 358);
  assert.deepEqual(outcomes(resumed), outcomes(fresh));
  fs.copyFileSync(fresh.file, file);
  assert.throws(verify, /Benchmark evidence/);
});

test('changed selection, package, environment or browser build invalidates all reuse', t => {
  const { run, file, interrupt, mode, binary } = fixture(t);
  interrupt();
  function noReuse(options) {
    interrupt(options);
    assert.deepEqual(readJson(file).resumed, []);
  }
  fs.writeFileSync(mode, 'new package');
  noReuse();
  fs.writeFileSync(binary, 'replacement browser');
  noReuse();
  const selectionDigest = 'b'.repeat(64);
  noReuse({ selectionDigest });
  const old = process.env.TZ;
  try {
    process.env.TZ = old === 'UTC' ? 'Pacific/Honolulu' : 'UTC';
    assert.deepEqual(run({ selectionDigest }).resumed, []);
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test('tampered log, attachment and checkpoint seal cannot be reused', t => {
  const { run, interrupt, file } = fixture(t);
  interrupt();
  const saved = readJson(file);
  const entries = saved.results[1].artifacts;
  for (const item of [entries[0], entries.at(-1)]) {
    const original = fs.readFileSync(item.file);
    fs.appendFileSync(item.file, 'changed');
    assert.throws(run, /altered evidence artifact/);
    fs.writeFileSync(item.file, original);
  }
  saved.results[1].completed.pop();
  fs.writeFileSync(file, JSON.stringify(saved));
  assert.throws(run, /integrity seal/);
});

test('two browser groups overlap in separate processes and outputs, with one writer per clone', t => {
  const { run, verify } = fixture(t);
  const result = run({ workers: 2, onCheckpoint({ result }) {
    if (result.id === 'diff') {
      assert.throws(run, /Another evidence runner/);
      assert.throws(() => run({ benchmark: true }), /Another evidence runner/);
    }
  } });
  assert.deepEqual(result.blockers, []);
  const [first, second] = verify().results.slice(1).sort((a,b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  assert.ok(Date.parse(first.startedAt) + first.durationMs > Date.parse(second.startedAt));
  assert.notEqual(first.command.env.TMPDIR, second.command.env.TMPDIR);
  assert.notEqual(first.command.env.PLAYWRIGHT_JSON_OUTPUT_FILE, second.command.env.PLAYWRIGHT_JSON_OUTPUT_FILE);
  assert.throws(() => run({ workers: 3 }), /worker count/);
  assert.throws(() => run({ workers: 4, benchmark: true }), /worker count/);
});

test('a red group is checkpointed immediately, later groups finish and a blind rerun stays blocked', t => {
  const { run, verify, mode, plan } = fixture(t);
  plan.checks[1].risky = true;
  fs.writeFileSync(mode, 'fail');
  const observed = [];
  const red = run({ onCheckpoint({ result }) { observed.push(result.status); } });
  assert.deepEqual(observed, ['passed', 'failed', 'passed']);
  assert.deepEqual(red.blockers, ['first: failed']);
  assert.throws(verify, /first: failed/);
  fs.writeFileSync(mode, 'ok');
  assert.throws(run, /explicit resolution/);
  plan.knownFailures = [{ id: 'restore', check: 'first', detail: 'Corrected the fixture input. Replay the original action.' }];
  assert.deepEqual(run().blockers, []);
});

test('only a pinned seal can carry a completed pre-upgrade receipt', t => {
  const { run, verify, file } = fixture(t);
  run();
  const { seal, ...data } = readJson(file);
  data.runner = '4b769ef384418ef9c9f8c5bfff48b4ea2d91c32dbad4e65351f71b1f3c437041';
  const key = fs.readFileSync(path.join(path.dirname(file), 'key'));
  const expectedSeal = createHmac('sha256', key).update(JSON.stringify(data)).digest('hex');
  fs.writeFileSync(file, JSON.stringify({ ...data, seal: expectedSeal }));
  assert.throws(verify, /Evidence runner changed/);
  assert.throws(() => verify({ expectedSeal: seal }), /Evidence changed/);
  assert.equal(verify({ expectedSeal }).seal, expectedSeal);
});
