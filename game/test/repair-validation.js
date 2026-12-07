const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash, randomUUID } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');
const { encodeSelection } = require('./selection-transport');

const repo = 'caseyschindler123/Brasswake';
const remote = `https://github.com/${repo}.git`;
const workflow = 'repair-validation.yml';
const keys = ['candidate', 'repair', 'run', 'attempt', 'job'];
const sha = /^[0-9a-f]{40}$/;
const id = /^[1-9][0-9]{0,15}$/;
const engines = { 'phone-chromium': 'chromium', 'phone-webkit': 'webkit', 'desktop-chromium': 'chromium' };
const browserStep = 'Verify every selected suite in this profile';
const coreStep = 'Verify selected core and release tooling';
const buildStep = 'Build only for selected browser-tooling checks';
const recoveryDelayMs = 10 * 60 * 1000;

function validate(input) {
  for (const key of keys) {
    assert(typeof input[key] === 'string' && (key === 'candidate' || key === 'repair' ? sha : id).test(input[key]),
      `Invalid ${key}.`);
  }
  assert.notEqual(input.candidate, input.repair, 'Candidate and repair must differ.');
  assert(input.validator === undefined || (typeof input.validator === 'string' &&
    (input.validator === '' || sha.test(input.validator))), 'Invalid validator SHA.');
  return input;
}

function parseArgs(args) {
  assert([keys.length * 2, (keys.length + 1) * 2].includes(args.length),
    'Supply --candidate, --repair, --run, --attempt and --job, with optional --validator.');
  const input = {};
  for (let index = 0; index < args.length; index += 2) {
    const key = args[index].slice(2);
    assert(args[index].startsWith('--') && [...keys, 'validator'].includes(key) && !Object.hasOwn(input, key), 'Invalid or duplicate option.');
    input[key] = args[index + 1];
  }
  return validate(input);
}

function command(file, args, options = {}) {
  const result = spawnSync(file, args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    const error = Error(`${file} ${args[0]} failed (${result.status ?? result.signal}). ${result.stderr || ''}`);
    // Only an HTTP response printed by gh --include establishes rejection.
    error.httpStatus = Number(/^HTTP\/\S+ (\d{3})\b/.exec(result.stdout || '')?.[1]);
    throw error;
  }
  return result.stdout?.trim() || '';
}

function api(endpoint, args = []) {
  return command('gh', ['api', '--hostname', 'github.com', `repos/${repo}/${endpoint}`, ...args]);
}

function repairRef(input) {
  return `refs/heads/repair-validation/${input.repair}`;
}

function correlation(input) {
  const identity = [repo, ...keys.map(key => input[key])];
  if (input.validator) identity.push(input.validator);
  return createHash('sha256').update(JSON.stringify(identity)).digest('hex');
}

function validateParents(input, parents) {
  assert.deepEqual(parents, [input.candidate], 'Repair must have the failed candidate as its sole parent.');
}

function sourceJob(input, run, jobs) {
  assert(String(run.id) === input.run && String(run.run_attempt) === input.attempt &&
    run.head_sha === input.candidate && run.head_branch === 'main' && run.event === 'push' &&
    run.path === '.github/workflows/pages.yml' && run.repository?.full_name === repo &&
    run.head_repository?.full_name === repo, 'Source must be the exact Brasswake main push Pages run attempt.');
  const job = jobs.find(item => String(item.id) === input.job);
  assert(job && String(job.run_id) === input.run && job.head_sha === input.candidate &&
    job.status === 'completed' && job.conclusion === 'failure', 'Job must have failed in the source attempt.');
  const failed = step => job.steps?.some(item => item.name === step && item.conclusion === 'failure');
  const browser = /^browser \((phone-chromium|phone-webkit|desktop-chromium), ([1-4]|chromium|webkit)\)$/.exec(job.name);
  if (browser && failed(browserStep)) {
    const [, project, suffix] = browser;
    const engine = engines[project];
    if (suffix === engine || /^[1-4]$/.test(suffix)) {
      return { kind: 'browser', project, shard: suffix === engine ? null : suffix, engine };
    }
  }
  if (job.name === 'core' && failed(coreStep)) return { kind: 'core' };
  if (job.name === 'core' && failed(buildStep)) return { kind: 'build' };
  throw Error('No supported failed browser test or core verification step in this job.');
}

function failedCases(log, project) {
  const cases = new Map();
  let summarySize;
  let incomplete = false;
  for (const raw of log.split(/\r?\n/)) {
    const line = stripVTControlCharacters(raw).replace(/^\d{4}-\d\d-\d\dT\S+Z\s+/, '').trim();
    const summary = /^(\d+) failed$/.exec(line);
    if (summary) summarySize = Number(summary[1]);
    if (!/^\d+\) \[/.test(line)) continue;
    const match = /^\d+\) \[([^\]]+)\] › (?:test\/browser\/)?([\w-]+\.js):\d+:\d+ › (.{1,1024}?)(?: ─+)?$/.exec(line);
    if (!match || match[1] !== project || /[\x00-\x1f\x7f]/.test(match[3])) {
      incomplete = true;
      continue;
    }
    const entry = { file: match[2], title: match[3] };
    cases.set(JSON.stringify(entry), entry);
  }
  return !incomplete && cases.size > 0 && cases.size <= 30 && summarySize === cases.size ? [...cases.values()] : [];
}

function failedCoreCases(log) {
  const lines = stripVTControlCharacters(log).replace(/^\d{4}-\d\d-\d\dT\S+Z /gm, '').split(/\r?\n/);
  const failures = [];
  for (let index = 0; index < lines.length; index += 1) {
    if (!/^\s*not ok\b/.test(lines[index])) continue;
    const title = /^not ok \d+ - ([^\x00-\x1f\x7f]{1,300})$/.exec(lines[index]);
    const location = /^  location: '[^']*\/(test\/[a-z0-9_-]+\.test\.js):\d+:\d+'$/.exec(lines[index + 2] || '');
    if (!title || !location || lines[index + 1] !== '  ---' ||
      lines[index + 3] !== "  failureType: 'testCodeFailure'") return [];
    failures.push({ file: location[1], title: title[1] });
  }
  const counts = lines.flatMap(line => /^# fail (\d+)$/.exec(line)?.[1] || []);
  return failures.length > 0 && failures.length <= 30 && Number(counts.at(-1)) === failures.length &&
    new Set(failures.map(entry => JSON.stringify(entry))).size === failures.length ? failures : [];
}

function fetchPlan(input) {
  const source = `actions/runs/${input.run}`;
  const attempt = `${source}/attempts/${input.attempt}`;
  const run = JSON.parse(api(attempt));
  const jobs = JSON.parse(api(`${attempt}/jobs?per_page=100`));
  assert(jobs.total_count <= 100, 'Source attempt exceeds supported job count.');
  const target = sourceJob(input, run, jobs.jobs);
  const jobUrl = `https://github.com/${repo}/actions/runs/${input.run}/job/${input.job}`;
  if (target.kind === 'build') return { input, target, jobUrl, cases: [] };

  const artifacts = JSON.parse(api(`${source}/artifacts?name=build-verification&per_page=100`));
  assert(artifacts.total_count === 1 && artifacts.artifacts[0]?.name === 'build-verification' &&
    !artifacts.artifacts[0].expired && artifacts.artifacts[0].size_in_bytes < 4 * 1024 * 1024,
  'A single retained selection receipt is required.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-selection-'));
  let selection;
  try {
    command('gh', ['run', 'download', input.run, '-R', `github.com/${repo}`, '-n', 'build-verification', '-D', directory]);
    const file = path.join(directory, 'test-selection.json');
    assert(fs.lstatSync(file).isFile() && fs.statSync(file).size <= 4 * 1024 * 1024, 'Invalid selection receipt.');
    selection = JSON.parse(fs.readFileSync(file, 'utf8'));
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
  let cases = [];
  if (target.kind === 'browser' || target.kind === 'core') {
    try {
      const log = api(`actions/jobs/${input.job}/logs`, ['--allow-escape-sequences']);
      cases = target.kind === 'browser' ? failedCases(log, target.project) : failedCoreCases(log);
    }
    catch (error) {
      if (!/HTTP (404|410)\b/.test(error.message)) throw error;
    }
  }
  return { input, target, jobUrl, cases, selection,
    activeSourceJobs: jobs.jobs.filter(item => item.status === 'in_progress').map(item => item.id) };
}

function acceptedRun(runId) {
  return { id: runId, html_url: `https://github.com/${repo}/actions/runs/${runId}`, status: 'accepted-pending-index' };
}

function readAcceptedRun(runId, fetchRun) {
  assert(id.test(runId), 'Invalid hosted run ID in the local receipt.');
  try { return fetchRun(runId); }
  catch (error) {
    if (!/\(HTTP 404\)\s*$/.test(error.message)) throw error;
    return acceptedRun(runId);
  }
}

function findRun(input, runFile, firstReceipt) {
  if (fs.existsSync(runFile)) {
    const runId = fs.readFileSync(runFile, 'utf8').trim();
    return readAcceptedRun(runId, acceptedId => {
      const run = JSON.parse(api(`actions/runs/${acceptedId}`));
      assert(run.path === `.github/workflows/${workflow}` && run.display_title === `Repair validation ${correlation(input)}`,
        'Hosted run does not match the local receipt.');
      return run;
    });
  }
  const query = new URLSearchParams({ event: 'workflow_dispatch', branch: 'main', per_page: '100' });
  if (fs.existsSync(firstReceipt)) {
    // Allow for clock skew between the local receipt and GitHub's created_at.
    const since = new Date(fs.statSync(firstReceipt).mtimeMs - recoveryDelayMs).toISOString();
    query.set('created', '>=' + since);
  }
  const pages = JSON.parse(api(`actions/workflows/${workflow}/runs?${query}`, ['--paginate', '--slurp']));
  const runs = new Map(pages.flatMap(page => page.workflow_runs.map(run => [run.id, run])));
  assert(runs.size >= Math.max(...pages.map(page => page.total_count)),
    'GitHub did not return the complete run search. Retry status before recovering.');
  const matches = [...runs.values()].filter(run => run.display_title === `Repair validation ${correlation(input)}`);
  assert(matches.length <= 1, 'More than one hosted run matches this receipt.');
  return matches[0];
}

function currentReceipt(base) {
  let file = base;
  for (let attempt = 2; fs.existsSync(file + '.retry'); attempt += 1) file = `${base}.${attempt}`;
  return file;
}

function permitRetry(file) {
  try {
    const marker = fs.openSync(file + '.retry', 'wx');
    try { fs.fsyncSync(marker); }
    finally { fs.closeSync(marker); }
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }
}

function dispatchOnce(file, receipt, dispatch) {
  let fd;
  try { fd = fs.openSync(file, 'wx'); }
  catch (error) {
    if (error.code === 'EEXIST') return false;
    throw error;
  }
  try {
    fs.writeFileSync(fd, JSON.stringify(receipt) + '\n');
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
  try { dispatch(); }
  catch (error) {
    if ([400, 401, 403, 404, 405, 422, 429].includes(error.httpStatus)) permitRetry(file);
    throw error;
  }
  return true;
}

function recoverReceipt(file, findHosted, now = Date.now()) {
  assert(fs.existsSync(file), 'No unresolved dispatch receipt.');
  assert(now - fs.statSync(file).mtimeMs >= recoveryDelayMs, 'Wait ten minutes after the dispatch claim before recovery.');
  const run = findHosted();
  if (!run) permitRetry(file);
  return run;
}

function checkRepeatRevision(input, main, previous, changedFiles) {
  assert.equal(main, input.validator, 'The explicit validator SHA must be current GitHub main.');
  assert(previous?.status === 'completed' && sha.test(previous.head_sha), 'A completed original validation is required.');
  assert.notEqual(input.validator, previous.head_sha, 'The original run already used this validator revision.');
  assert(changedFiles(previous.head_sha, input.validator), 'The trusted validator workflow or implementation must have changed.');
}

function verifyRepeat(input, directory) {
  const main = JSON.parse(api('git/ref/heads/main')).object.sha;
  const original = { ...input, validator: undefined };
  const originalReceipt = path.join(directory, correlation(original) + '.json');
  const previous = findRun(original, originalReceipt + '.run', originalReceipt);
  checkRepeatRevision(input, main, previous, (before, after) => {
    command('git', ['merge-base', '--is-ancestor', before, after]);
    return command('git', ['diff', '--name-only', before, after, '--',
      '.github/workflows/repair-validation.yml', 'game/test/repair-validation.js']);
  });
}

function local(commandName, input) {
  const origin = command('git', ['remote', 'get-url', 'origin']);
  assert(/^https:\/\/github\.com\/caseyschindler123\/Brasswake(?:\.git)?$/i.test(origin), 'Expected the Brasswake GitHub origin.');
  const directory = path.join(command('git', ['rev-parse', '--path-format=absolute', '--git-common-dir']), 'brasswake-repair-validation');
  const base = path.join(directory, correlation(input) + '.json');
  const runFile = base + '.run';
  const file = currentReceipt(base);
  const findHosted = () => findRun(input, runFile, base);
  const status = () => {
    const run = findHosted();
    const receipt = fs.existsSync(base);
    const pending = fs.existsSync(currentReceipt(base));
    console.log(JSON.stringify({ ...input, jobUrl: `https://github.com/${repo}/actions/runs/${input.run}/job/${input.job}`,
      receipt, validationUrl: run?.html_url,
      status: run?.status || (pending ? 'awaiting-run-discovery' : receipt ? 'ready-to-retry' : 'no-receipt'),
      conclusion: run?.conclusion }));
    return Boolean(run);
  };
  if (commandName === 'recover') {
    recoverReceipt(file, findHosted);
    return status();
  }
  if (commandName === 'status' || (commandName === 'dispatch' && fs.existsSync(file))) return status();
  const [commit, ...parents] = command('git', ['rev-list', '--parents', '-n', '1', input.repair]).split(' ');
  assert.equal(commit, input.repair);
  validateParents(input, parents);
  const plan = fetchPlan(input);
  console.log(JSON.stringify({ ...plan, selection: undefined,
    mode: plan.cases.length ? 'exact failed cases' : 'affected-job fallback' }));
  if (commandName === 'plan' || status()) return;
  if (input.validator) verifyRepeat(input, directory);

  const ref = repairRef(input);
  const definition = JSON.parse(api(`actions/workflows/${workflow}`));
  assert.equal(definition.state, 'active', 'Repair validation workflow must be active on GitHub.');
  const published = command('git', ['ls-remote', remote, ref]);
  if (published) assert.equal(published, `${input.repair}\t${ref}`, 'Existing repair ref differs.');
  else {
    try { command('git', ['push', `--force-with-lease=${ref}:`, remote, `${input.repair}:${ref}`]); }
    catch (error) {
      // Another worktree may have won creation of this same exact ref.
      if (command('git', ['ls-remote', remote, ref]) !== `${input.repair}\t${ref}`) throw error;
    }
  }
  fs.mkdirSync(directory, { recursive: true });
  let accepted;
  dispatchOnce(file, { ...input, activeSourceJobs: plan.activeSourceJobs, requestedAt: new Date().toISOString() }, () => {
    const output = command('gh', ['api', '--include', '--hostname', 'github.com',
      `repos/${repo}/actions/workflows/${workflow}/dispatches`, '--method', 'POST', '--input', '-',
      '-H', 'X-GitHub-Api-Version: 2026-03-10'], {
      input: JSON.stringify({ ref: 'main', inputs: { ...input, correlation: correlation(input) } }),
      timeout: 60_000,
    });
    const response = JSON.parse(output.split(/\r?\n\r?\n/).at(1) || '{}');
    const runId = String(response.workflow_run_id);
    if (id.test(runId)) {
      const temporary = runFile + '.' + randomUUID();
      fs.writeFileSync(temporary, `${runId}\n`, { flag: 'wx', flush: true });
      fs.renameSync(temporary, runFile);
      accepted = acceptedRun(runId);
    }
  });
  if (accepted) {
    console.log(JSON.stringify({ validationUrl: accepted.html_url, run: accepted.id, status: accepted.status }));
    return;
  }
  status();
}

function preflight() {
  assert.equal(process.env.GITHUB_REPOSITORY, repo);
  assert.equal(process.env.GITHUB_REF, 'refs/heads/main');
  const input = validate(JSON.parse(process.env.BW_REPAIR_INPUT));
  if (input.validator) assert.equal(process.env.GITHUB_SHA, input.validator, 'Main changed before this validator started.');
  assert.equal(input.correlation, correlation(input), 'Dispatch correlation does not match the input.');
  assert.equal(JSON.parse(api(`git/ref/${repairRef(input).slice(5)}`)).object.sha, input.repair);
  const commit = JSON.parse(api(`git/commits/${input.repair}`));
  assert.equal(commit.sha, input.repair);
  validateParents(input, commit.parents.map(parent => parent.sha));
  const plan = fetchPlan(input);
  fs.writeFileSync(process.env.BW_REPAIR_PLAN, JSON.stringify(plan));
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `repair=${input.repair}\nengine=${plan.target.engine || ''}\n`);
}

function readCases(report, project) {
  assert.deepEqual(report.errors, [], 'Playwright reported errors outside the cases.');
  const cases = [];
  function visit(suite, titles) {
    for (const spec of suite.specs || []) {
      assert.deepEqual(spec.tests.map(test => test.projectName), [project]);
      cases.push({ id: spec.id, file: spec.file.replaceAll('\\', '/'), title: [...titles, spec.title].join(' › '),
        statuses: spec.tests[0].results.map(result => result.status) });
    }
    for (const child of suite.suites || []) visit(child, [...titles, child.title]);
  }
  for (const suite of report.suites) visit(suite, []);
  assert(cases.length && new Set(cases.map(test => test.id)).size === cases.length && cases.every(test => test.id),
    'Playwright must discover a nonempty set of unique case IDs.');
  return cases;
}

function resolveCases(requested, inventory) {
  return requested.map(entry => {
    const matches = inventory.filter(test => test.file === entry.file && test.title === entry.title);
    assert.equal(matches.length, 1, `Could not uniquely identify ${entry.file} › ${entry.title} on the repair.`);
    return matches[0];
  });
}

function checkExecution(expected, actual, exact) {
  const ids = list => list.map(test => test.id).sort();
  assert.deepEqual(ids(actual), ids(expected), 'Executed case IDs differ from the verified inventory.');
  assert(actual.some(test => test.statuses[0] === 'passed'), 'No case passed.');
  assert(actual.every(test => test.statuses.length === 1 &&
    (test.statuses[0] === 'passed' || (!exact && test.statuses[0] === 'skipped'))),
  'The report contains a missing execution, failed test, skipped exact case, or retry.');
}

function browserValidation(plan, game, directory, env) {
  const { project, shard } = plan.target;
  const gameRequire = require('node:module').createRequire(path.join(game, 'package.json'));
  const cli = gameRequire.resolve('@playwright/test/cli');
  const reportFile = path.join(directory, 'browser-report.json');
  Object.assign(env, { BW_UI_WORKERS: '1', BW_UI_SUITES: JSON.stringify(plan.selection.suites) });
  assert(plan.selection.ui === true && Array.isArray(plan.selection.suites) && plan.selection.suites.length,
    'Browser selection must contain suites.');
  for (const [key, value] of Object.entries({ BW_SCENES: plan.selection.scenes,
    BW_SCENE_PROFILES: plan.selection.sceneProfiles })) {
    if (value !== undefined) env[key] = JSON.stringify(value);
  }
  if (plan.selection.sessionProfile) env.BW_UI_SESSION_PROFILE = plan.selection.sessionProfile.id;
  const opts = { cwd: game, env };
  const base = ['--project=' + project, '--workers=1', '--retries=0'];
  const list = args => readCases(JSON.parse(command(process.execPath,
    [cli, 'test', ...args, '--list', '--reporter=json'], opts)), project);
  const exact = plan.cases.length > 0;
  const inventory = exact || !shard ? list(base) : readCases(JSON.parse(command(process.execPath,
    ['test/browser-shard.js', project, `${shard}/4`, '--list'], opts)), project);
  const expected = exact ? resolveCases(plan.cases, inventory) : inventory;
  const manifest = path.join(directory, 'cases.txt');
  // Playwright must load ui.spec.js to register tests imported from helper files.
  const descriptions = expected.map(test => `${test.file} › ${test.title}`);
  descriptions.push(`ui.spec.js › ${createHash('sha256').update(JSON.stringify(descriptions)).digest('hex')}`);
  fs.writeFileSync(manifest, descriptions.join('\n') + '\n');
  const args = [...base, '--test-list', manifest];
  const selected = list(args);
  assert.deepEqual(selected.map(test => test.id).sort(), expected.map(test => test.id).sort(),
    'Case filter selected different cases during discovery.');
  const runArgs = [cli, 'test', ...args];
  command(process.execPath, runArgs, { ...opts, env: { ...env, PW_TEST_REPORTER: 'json',
    PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile }, stdio: 'inherit' });
  const actual = readCases(JSON.parse(fs.readFileSync(reportFile, 'utf8')), project);
  checkExecution(expected, actual, exact);
  return { executed: actual.filter(test => test.statuses[0] === 'passed').length };
}

function verifiedCheckout() {
  const plan = JSON.parse(fs.readFileSync(process.env.BW_REPAIR_PLAN, 'utf8'));
  const input = validate(plan.input);
  const root = path.resolve(process.env.BW_REPAIR_CHECKOUT);
  const [commit, ...parents] = command('git', ['rev-list', '--parents', '-n', '1', 'HEAD'], { cwd: root }).split(' ');
  assert.equal(commit, input.repair);
  validateParents(input, parents);
  return { plan, input, game: path.join(root, 'game') };
}

function coreCases(plan, game, env) {
  for (const entry of plan.cases) {
    assert(/^test\/[a-z0-9_-]+\.test\.js$/.test(entry.file));
    const title = entry.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const output = command(process.execPath, ['--test', '--test-reporter=tap', '--test-name-pattern=^' + title + '$',
      entry.file], { cwd: game, env });
    console.log(output);
    assert(output.split(/\r?\n/).includes(`ok 1 - ${entry.title}`) && /^# tests 1$/m.test(output) &&
      /^# pass 1$/m.test(output) && /^# skipped 0$/m.test(output), 'The named core case did not execute exactly once.');
  }
}

function execute() {
  const { plan, input, game } = verifiedCheckout();
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(?:BW_|PW_TEST_REPORTER$|PLAYWRIGHT_JSON_OUTPUT|GH_TOKEN$|GITHUB_TOKEN$)/.test(key)) delete env[key];
  }
  // The local runner accepts an explicit port. Hosted Actions gives each job its own VM.
  env.BW_TEST_PORT = process.env.BW_TEST_PORT || '8793';
  assert(/^[1-9][0-9]{3,4}$/.test(env.BW_TEST_PORT) && Number(env.BW_TEST_PORT) <= 65535, 'Invalid test port.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-run-'));
  const mode = plan.cases.length ? 'exact failed cases' : 'affected-job fallback';
  const summary = [`Source job ${plan.jobUrl}`, `Candidate ${input.candidate}`, `Repair ${input.repair}`,
    `Mode ${mode}`, `Target ${plan.target.project || plan.target.kind}`];
  console.log(JSON.stringify({ ...plan, selection: undefined, mode }));
  try {
    if (plan.target.kind === 'browser') {
      const result = browserValidation(plan, game, directory, env);
      summary.push(`Passed cases ${result.executed}`);
    } else if (plan.target.kind === 'build') {
      command(process.execPath, ['build.js'], { cwd: game, env, stdio: 'inherit' });
    } else if (plan.cases.length) {
      coreCases(plan, game, env);
      summary.push(`Passed cases ${plan.cases.length}`);
    } else {
      assert(plan.selection.core === true && plan.selection.coreGroups?.length, 'No selected core checks.');
      env.BW_SELECTION = encodeSelection(plan.selection);
      const output = command(process.execPath, ['test/verify.js', '--defer-ui', '--use-selection'], { cwd: game, env,
        stdio: ['ignore', 'pipe', 'inherit'] });
      console.log(output);
      assert(/^Verification tier:/m.test(output) && /^(?:Packed art|Engine and content|Character skills, attributes and professional actions|Arrival, first-day teaching and companion routing|Poker|Casino|Sound and magic|Music routing, assets and playback lifecycle|Build|Workflow tooling|Offline storage and server)$/m.test(output),
        'Core verification did not report running a selected group.');
    }
    summary.push('Outcome passed');
  } catch (error) {
    summary.push('Outcome failed or inconclusive. See the job log.');
    throw error;
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n\n') + '\n');
  }
}

function main([action, ...args]) {
  if (action === 'preflight') return preflight();
  if (action === 'checkout-check') return verifiedCheckout();
  if (action === 'execute') return execute();
  assert(['plan', 'dispatch', 'status', 'recover'].includes(action), 'Expected plan, dispatch, status or recover.');
  return local(action, parseArgs(args));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { parseArgs, validateParents, sourceJob, failedCases, failedCoreCases, dispatchOnce, readCases,
  resolveCases, checkExecution, browserValidation, currentReceipt, recoverReceipt, correlation, readAcceptedRun,
  checkRepeatRevision };
