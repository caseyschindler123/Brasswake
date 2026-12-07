const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { parseArgs, validateParents, sourceJob, failedCases, failedCoreCases, dispatchOnce, readCases, resolveCases,
  checkExecution, currentReceipt, recoverReceipt, correlation, readAcceptedRun, checkRepeatRevision } = require('./repair-validation');

const repo = { full_name: 'caseyschindler123/Brasswake' };
const project = 'phone-webkit';
const input = { candidate: 'a'.repeat(40), repair: 'b'.repeat(40), run: '45663390526', attempt: '1', job: '139381763643' };
const run = { id: Number(input.run), run_attempt: 1, head_sha: input.candidate, head_branch: 'main',
  event: 'push', path: '.github/workflows/pages.yml', repository: repo, head_repository: repo, status: 'in_progress' };
const failedStep = name => [{ name, conclusion: 'failure' }];
const job = { id: Number(input.job), run_id: Number(input.run), head_sha: input.candidate,
  status: 'completed', conclusion: 'failure', name: 'browser (phone-webkit, 4)',
  steps: failedStep('Verify every selected suite in this profile') };

test('accepts exact IDs and a direct repair, rejects malformed arguments and merges', () => {
  const args = Object.entries(input).flatMap(([key, value]) => ['--' + key, value]);
  assert.deepEqual(parseArgs(args), input);
  for (const invalid of ['main', input.candidate, input.repair + '\n', '$(command)']) {
    assert.throws(() => parseArgs(args.with(3, invalid)));
  }
  assert.throws(() => parseArgs(args.with(2, '--candidate')));
  validateParents(input, [input.candidate]);
  assert.throws(() => validateParents(input, [input.candidate, input.repair]));
  assert.throws(() => validateParents(input, [input.repair]));
});

test('binds the failed job to an exact Pages attempt even while the run is active', () => {
  assert.deepEqual(sourceJob(input, run, [job]), { kind: 'browser', project, engine: 'webkit', shard: '4' });
  assert.equal(sourceJob(input, run, [{ ...job, name: 'browser (phone-webkit, webkit)' }]).shard, null);
  assert.deepEqual(sourceJob(input, run, [{ ...job, name: 'core', steps: failedStep('Verify selected core and release tooling') }]), { kind: 'core' });
  for (const field of [{ run_attempt: 2 }, { path: '.github/workflows/other.yml' }, { head_sha: input.repair },
    { event: 'pull_request' }, { head_repository: { full_name: 'fork/Brasswake' } }]) {
    assert.throws(() => sourceJob(input, { ...run, ...field }, [job]));
  }
  for (const field of [{ conclusion: 'cancelled' }, { name: 'browser (phone-webkit, chromium)' }, { steps: failedStep('Upload site') }]) {
    assert.throws(() => sourceJob(input, run, [{ ...job, ...field }]));
  }
});

test('parses real WebKit summary format and distinguishes cases that share one source line', () => {
  const warrior = 'a new player meets Tamsin, learns SQL and completes the guided day without skipping · warrior';
  const mage = warrior.replace('warrior', 'mage');
  const dated = line => `2026-11-25T18:36:43.6529786Z   ${line}`;
  const log = [dated(`\u001b[31m2) [phone-webkit] › test/browser/first-day.js:142:81 › ${warrior} ─────\u001b[0m`),
    dated(`3) [phone-webkit] › test/browser/first-day.js:142:81 › ${mage}`), dated('2 failed'),
    dated(`[phone-webkit] › test/browser/first-day.js:142:81 › ${warrior}`)].join('\r\n');
  assert.deepEqual(failedCases(log, project), [{ file: 'first-day.js', title: warrior }, { file: 'first-day.js', title: mage }]);
  assert.deepEqual(failedCases(log.replace('2 failed', '3 failed'), project), []);
  assert.deepEqual(failedCases(log.replace('[phone-webkit]', '[phone-chromium]'), project), []);
  assert.deepEqual(failedCases(log.replace('test/browser/first-day.js', '../first-day.js'), project), []);
});

test('requires a unique case, correct project and observed one-shot execution', () => {
  const entry = { file: 'first-day.js', title: 'lesson › completes · mage' };
  const actual = [{ ...entry, id: 'a', statuses: ['passed'] }];
  assert.deepEqual(resolveCases([entry], actual), actual);
  assert.throws(() => resolveCases([{ ...entry, title: 'lesson' }], actual));
  assert.throws(() => resolveCases([entry], [...actual, { ...actual[0], id: 'b' }]));
  assert.throws(() => readCases({ errors: [], suites: [] }, project));
  assert.throws(() => readCases({ errors: [], suites: [{ specs: [{ tests: [{ projectName: 'desktop-chromium' }] }] }] }, project));
  checkExecution(actual, actual, true);
  assert.throws(() => checkExecution(actual, [{ id: 'b', statuses: ['passed'] }], false));
  for (const statuses of [[], ['skipped'], ['failed', 'passed']]) {
    assert.throws(() => checkExecution(actual, [{ id: 'a', statuses }], false));
  }
});

test('targets a top-level core TAP failure and uses job scope for ambiguous failures', () => {
  const log = ["not ok 1 - nested inventory [town]", '  ---',
    "  location: '/home/runner/work/Brasswake/Brasswake/game/test/world-progress.test.js:10:1'",
    "  failureType: 'testCodeFailure'", '  ...', '# fail 1'].map(line => `2026-12-07T06:37:54.9809836Z ${line}`).join('\n');
  assert.deepEqual(failedCoreCases(log), [{ file: 'test/world-progress.test.js', title: 'nested inventory [town]' }]);
  assert.deepEqual(failedCoreCases(log.replace('not ok', '    not ok')), []);
  assert.deepEqual(failedCoreCases(log.replace('testCodeFailure', 'subtestsFailed')), []);
  assert.deepEqual(failedCoreCases(log.replace('# fail 1', '# fail 2')), []);
});

test('a persisted receipt suppresses a competing or resumed dispatch after an uncertain response', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-test-'));
  try {
    const file = path.join(dir, 'receipt.json');
    assert.throws(() => dispatchOnce(file, input, () => {
      assert.equal(dispatchOnce(file, input, assert.fail), false);
      throw Error('Connection dropped after submitting');
    }), /Connection dropped/);
    assert.equal(dispatchOnce(file, input, assert.fail), false);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), input);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a definitive permission or validation rejection permits one fresh claim', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-reject-'));
  try {
    const base = path.join(dir, 'receipt.json');
    for (const httpStatus of [403, 422]) {
      const claim = currentReceipt(base);
      assert.throws(() => dispatchOnce(claim, input, () => {
        assert.equal(currentReceipt(base), claim);
        assert.equal(dispatchOnce(claim, input, assert.fail), false);
        throw Object.assign(Error('Explicit GitHub rejection'), { httpStatus });
      }), /Explicit GitHub rejection/);
      assert.notEqual(currentReceipt(base), claim);
    }
    const retry = currentReceipt(base);
    let submissions = 0;
    assert.equal(dispatchOnce(retry, input, () => { submissions += 1; }), true);
    assert.equal(dispatchOnce(retry, input, assert.fail), false);
    assert.equal(submissions, 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('stale startup or ambiguous receipts require explicit recovery and a successful hosted lookup', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-recover-'));
  try {
    const base = path.join(dir, 'receipt.json');
    fs.closeSync(fs.openSync(base, 'wx')); // Crash immediately after obtaining the exclusive claim.
    assert.throws(() => recoverReceipt(base, assert.fail), /Wait ten minutes/);
    const later = Date.now() + 11 * 60 * 1000;
    assert.throws(() => recoverReceipt(base, () => { throw Error('GitHub unavailable'); }, later), /unavailable/);
    assert.equal(currentReceipt(base), base);
    const hosted = { id: 42 };
    assert.equal(recoverReceipt(base, () => hosted, later), hosted);
    assert.equal(currentReceipt(base), base);
    assert.equal(recoverReceipt(base, () => undefined, later), undefined);
    assert.equal(recoverReceipt(base, () => undefined, later), undefined); // A competing recovery is idempotent.
    const retry = currentReceipt(base);
    assert.notEqual(retry, base);
    assert.throws(() => dispatchOnce(retry, input, () => {
      throw Object.assign(Error('Server response is ambiguous'), { httpStatus: 502 });
    }), /ambiguous/);
    assert.equal(currentReceipt(base), retry);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('separate processes submit once after a rejected claim', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-concurrent-'));
  try {
    const base = path.join(dir, 'receipt.json');
    const submissions = path.join(dir, 'submissions');
    assert.throws(() => dispatchOnce(base, input, () => {
      throw Object.assign(Error('Forbidden'), { httpStatus: 403 });
    }), /Forbidden/);
    const worker = `
      const fs = require('node:fs');
      const [modulePath, base, submissions] = process.argv.slice(1);
      const { currentReceipt, dispatchOnce } = require(modulePath);
      dispatchOnce(currentReceipt(base), {}, () => fs.appendFileSync(submissions, 'submitted\\n'));
    `;
    const run = () => new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['-e', worker, require.resolve('./repair-validation'), base, submissions],
        { stdio: 'inherit' });
      child.once('error', reject);
      child.once('exit', code => code === 0 ? resolve() : reject(Error(`Worker exited with ${code}`)));
    });
    await Promise.all([run(), run(), run()]);
    assert.equal(fs.readFileSync(submissions, 'utf8'), 'submitted\n');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('workflow stays manual and read-only outside release concurrency', () => {
  const workflow = require('yaml').parse(fs.readFileSync(path.join(__dirname, '../../.github/workflows/repair-validation.yml'), 'utf8'));
  assert.deepEqual(Object.keys(workflow.on), ['workflow_dispatch']);
  assert.deepEqual(workflow.permissions, { contents: 'read', actions: 'read' });
  assert.match(workflow.concurrency.group, /^repair-validation-/);
  assert.equal(workflow.concurrency['cancel-in-progress'], false);
  const job = workflow.jobs.validate;
  assert.equal(job.env.PLAYWRIGHT_BROWSERS_PATH, job.env.BW_REPAIR_CHECKOUT + '/work/playwright-browsers');
  assert.equal(job.environment, undefined);
  for (const step of job.steps.filter(step => step.uses?.startsWith('actions/checkout@'))) {
    assert.equal(step.with['persist-credentials'], false);
  }
  assert.doesNotMatch(JSON.stringify(job), /secrets\.|deploy-pages|upload-pages-artifact/);
});

test('an accepted run stays discoverable through a transient 404', () => {
  assert.deepEqual(readAcceptedRun('42', () => { throw Error('gh: Not Found (HTTP 404)\n'); }), {
    id: '42', html_url: 'https://github.com/caseyschindler123/Brasswake/actions/runs/42', status: 'accepted-pending-index',
  });
  const listed = { id: 42, status: 'in_progress' };
  assert.equal(readAcceptedRun('42', () => listed), listed);
  assert.throws(() => readAcceptedRun('42', () => { throw Error('Forbidden (HTTP 403)'); }), /Forbidden/);
});

test('an explicit repeat uses a different receipt and requires a changed current main validator', () => {
  const validator = 'c'.repeat(40);
  const repeat = { ...input, validator };
  const args = Object.entries(repeat).flatMap(([key, value]) => ['--' + key, value]);
  assert.deepEqual(parseArgs(args), repeat);
  assert.throws(() => parseArgs(args.with(-1, 'main')), /Invalid validator/);
  assert.equal(correlation(input), correlation({ ...input, validator: '' }));
  assert.notEqual(correlation(input), correlation(repeat));
  const previous = { status: 'completed', head_sha: 'd'.repeat(40) };
  checkRepeatRevision(repeat, validator, previous, (before, after) => before === previous.head_sha && after === validator);
  assert.throws(() => checkRepeatRevision(repeat, input.repair, previous, assert.fail), /current GitHub main/);
  assert.throws(() => checkRepeatRevision(repeat, validator, undefined, assert.fail), /completed original/);
  assert.throws(() => checkRepeatRevision(repeat, validator, { ...previous, head_sha: validator }, assert.fail), /already used/);
  assert.throws(() => checkRepeatRevision(repeat, validator, previous, () => ''), /must have changed/);
});
