const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { Worker, workerData, MessageChannel, receiveMessageOnPort } = require('node:worker_threads');
const { spawnSync, execFileSync } = require('node:child_process');
const { createHash, createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const { artifactFor } = require('./release-promotion');

const VERSION = 1;
const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const PROFILES = new Set(['desktop-chromium', 'phone-chromium', 'phone-webkit']);
const CASE_ID = /^[a-f0-9]{20}-[a-f0-9]{20}$/;
const RUN_NUMBER = /^[1-9]\d*$/;
const BROWSER_ARTIFACT = 'exact-browser-diagnostic';
const digest = data => createHash('sha256').update(data).digest('hex');
const runnerDigest = () => digest(Buffer.concat([fs.readFileSync(__filename), fs.readFileSync(require.resolve('./release-promotion')),
  fs.readFileSync(require.resolve('./release-operations'))]));
const runner = runnerDigest();
const validText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;
const frozenHeldRunner = '2f46c4130d3f6a86f676784c6724cfe770b5af67a5dca6a88699a4d1ee3c3678';
// Only the exact seal recorded in a pre-upgrade queue entry can use this runner.
const previousRunner = '4b769ef384418ef9c9f8c5bfff48b4ea2d91c32dbad4e65351f71b1f3c437041';
const pilotRunner = 'a7f0fce8facbeeb6440689ec1b760214a36bda8b1bd9639d298f47fa065f7017';
// The exact 4c5cb974 runner. Only the bounded history transition below may
// resume failed work from that version.
const groupRunner = '73d49d67016347d262f252e94ca7d843957843c5e51d7b0564c4f268552bbda0';
const approvedWorkers = 2;
// Already registered, exact developer seals from 824417ee remain readable.
// Never resume a combined writer or grant a new registration under that runner.
const preRehearsalRunner = '184a6ae1d063b4f8dd7029ea3060a4db5e478d2061225d834d257f64273c3c0c';
const stableRunner = '4961adbb8038e2771d7ffaccaf123fab7214024a5ab1b9075da4ef9bc3c18067';
const hashJson = value => digest(JSON.stringify(value));

function ensure(condition, message) {
  if (!condition) throw Error(message);
}
function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trimEnd();
}
function context(cwd) {
  const root = git(cwd, 'rev-parse', '--show-toplevel');
  const common = git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir');
  return { root, store: path.join(common, 'brasswake-evidence') };
}
function relativeFile(value) {
  return typeof value === 'string' && !value.includes('\\') &&
    value.split('/').every(part => part.length && part !== '.' && part !== '..') &&
    !/[:\r\n\0]/.test(value);
}
function unique(items) {
  return items.length === new Set(items).size;
}
function boundedCases(profile, ids) {
  return PROFILES.has(profile) && Array.isArray(ids) && ids.length > 0 && ids.length <= 6 &&
    unique(ids) && ids.every(id => CASE_ID.test(id));
}
function changedFiles(root, base, revision) {
  return git(root, 'diff', '--name-only', '--no-renames', '-z', base, revision, '--').split('\0').filter(Boolean).sort();
}
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
function validPlan(plan, root) {
  ensure(plan?.version === VERSION && ['developer', 'combined'].includes(plan.kind) &&
    SHA.test(plan.base || '') && SHA.test(plan.revision || ''), 'Use a version 1 plan with exact base and revision SHAs.');
  ensure(git(root, 'cat-file', '-t', plan.revision) === 'commit' &&
    git(root, 'cat-file', '-t', plan.base) === 'commit', 'Evidence must refer to commits.');
  if (plan.kind === 'developer')
    ensure(git(root, 'rev-parse', plan.revision + '^') === plan.base, 'Developer evidence must compare against the source parent.');
  else
    git(root, 'merge-base', '--is-ancestor', plan.base, plan.revision);
  ensure(Array.isArray(plan.systems) && plan.systems.length && plan.systems.every(validText),
    'Name the affected systems.');
  ensure(Array.isArray(plan.risks) && plan.risks.every(validText), 'List risks or use an empty array.');
  if (plan.supplements !== undefined)
    ensure(plan.kind === 'combined' && Array.isArray(plan.supplements) && plan.supplements.length &&
      unique(plan.supplements) && plan.supplements.every(sha => typeof sha === 'string' && SHA.test(sha)),
    'Reviewed supplements require distinct exact SHAs on a combined plan.');
  ensure(Array.isArray(plan.checks) && plan.checks.length && unique(plan.checks.map(check => check?.id)),
    'Supply the planned checks with distinct IDs.');
  for (const check of plan.checks) {
    ensure(ID.test(check?.id || '') && validText(check.acceptance) && typeof check.required === 'boolean',
      'Every check needs an ID, acceptance criterion and required flag.');
    switch (check.type) {
      case 'diff':
        break;
      case 'node-test':
        ensure(Array.isArray(check.files) && check.files.length && unique(check.files) && check.files.every(file =>
          relativeFile(file) && /^game\/test\/.+(?:\.test|_test)\.(?:js|cjs|mjs)$/.test(file)),
        'Node checks must name repository test files.');
        if (check.minimum !== undefined)
          ensure(Number.isSafeInteger(check.minimum) && check.minimum > 0, 'Minimum tests must be positive.');
        break;
      case 'browser':
        ensure(PROFILES.has(check.profile) && Array.isArray(check.suites) && check.suites.length &&
          unique(check.suites) && check.suites.every(name => ID.test(name)), 'Name a browser profile and registered suites.');
        ensure(Array.isArray(check.cases) && check.cases.length && check.cases.every(item => relativeFile(item?.file) &&
          /^game\/test\/browser\/.+\.js$/.test(item.file) && validText(item.title) && !/[\r\n]/.test(item.title)) &&
          unique(check.cases.map(item => item.file + '\0' + item.title)),
        'Browser checks must list exact case files and titles.');
        break;
      case 'hosted-browser':
        ensure(boundedCases(check.profile, check.caseIds) &&
          typeof check.run === 'string' && RUN_NUMBER.test(check.run) &&
          typeof check.attempt === 'string' && RUN_NUMBER.test(check.attempt),
        'Hosted diagnostics require an exact run, attempt, profile and one to six distinct case IDs.');
        break;
      default: throw Error('Unsupported check type: ' + check.type);
    }
  }
  ensure(plan.checks.some(check => check.required && check.type === 'diff'), 'A required diff check is missing.');
  const files = changedFiles(root, plan.base, plan.revision);
  if (files.some(file => !/\.md$/i.test(file)))
    ensure(plan.checks.some(check => check.required && ['node-test', 'browser'].includes(check.type)),
      'A non-documentation change needs a required local runtime or tooling test.');
  const known = plan.knownFailures ?? [];
  ensure(Array.isArray(known) && known.every(item => {
    if (!ID.test(item?.id || '') || !validText(item.detail)) return false;
    const resolution = plan.checks.find(check => check.required && check.id === item.check);
    if (item.check != null && !resolution) return false;
    if (item.localCaseIds !== undefined && !(resolution?.type === 'browser' && resolution.independentCases === true &&
        boundedCases(resolution.profile,item.localCaseIds) && !item.probe)) return false;
    if (item.probe == null) return true;
    return boundedCases(item.probe.profile, item.probe.caseIds) && (!resolution ||
      resolution.type === 'hosted-browser' && resolution.profile === item.probe.profile &&
      item.probe.caseIds.every(id => resolution.caseIds.includes(id)));
  }) && unique(known.map(item => item.id)),
  'Known failures need distinct IDs and a required resolution check matching any declared hosted probe.');
  const declarations = plan.declarations ?? [];
  ensure(Array.isArray(declarations) && declarations.every(item => validText(item?.detail) &&
    (item.artifact == null || path.isAbsolute(item.artifact))),
  'Declared evidence needs a description and, when supplied, an absolute local artifact path.');
  return files;
}
function receiptPath(store, kind, revision, base) {
  ensure(['developer', 'combined'].includes(kind) && SHA.test(revision || '') && SHA.test(base || ''),
    'Evidence lookup requires exact base and revision SHAs.');
  return path.join(store, [kind, revision, base].join('-') + '.json');
}
function machineKey(store, create) {
  const file = path.join(store, 'key');
  if (create && !fs.existsSync(file)) {
    try { fs.writeFileSync(file, randomBytes(32), { flag: 'wx', mode: 0o600 }); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
  }
  const key = fs.readFileSync(file);
  ensure(key.length === 32, 'Invalid local evidence integrity key.');
  return key;
}
function signature(key, data) {
  return createHmac('sha256', key).update(JSON.stringify(data)).digest('hex');
}
function readSealed(file, store) {
  const { seal, ...data } = readJson(file);
  const expected = signature(machineKey(store, false), data);
  ensure(typeof seal === 'string' && HASH.test(seal) &&
    timingSafeEqual(Buffer.from(seal, 'hex'), Buffer.from(expected, 'hex')), 'Evidence integrity seal does not match.');
  return { data, seal };
}
function writeSealed(file, store, data) {
  const seal = signature(machineKey(store, true), data);
  const temporary = file + '.' + randomBytes(8).toString('hex');
  try {
    fs.writeFileSync(temporary, JSON.stringify({ ...data, seal }, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
  return seal;
}
function claim(lock) {
  const pid = String(process.pid);
  try { fs.writeFileSync(lock, pid, { flag: 'wx' }); }
  catch (error) {
    if (error.code !== 'EEXIST') throw error;
    const owner = Number(fs.readFileSync(lock, 'utf8'));
    ensure(Number.isSafeInteger(owner) && owner > 0, 'Another evidence runner owns this revision.');
    try { process.kill(owner, 0); }
    catch (dead) {
      if (dead.code !== 'ESRCH') throw dead;
      // Serialize stale-lock removal. Two waiting writers must never unlink
      // each other's newly acquired claim.
      const recovering = lock + '.recover';
      fs.writeFileSync(recovering, pid, { flag: 'wx' });
      try {
        ensure(fs.readFileSync(lock, 'utf8') === String(owner), 'Another evidence runner owns this revision.');
        fs.unlinkSync(lock);
        return claim(lock);
      } finally { fs.unlinkSync(recovering); }
    }
    throw Error('Another evidence runner owns this revision.');
  }
  return () => {
    ensure(fs.readFileSync(lock, 'utf8') === pid, 'Evidence lock changed during execution.');
    fs.unlinkSync(lock);
  };
}
function fingerprint(file) {
  ensure(fs.lstatSync(file).isFile(), 'Evidence artifact is not a regular file: ' + file);
  const hash = createHash('sha256'), fd = fs.openSync(file, 'r');
  try {
    const buffer = Buffer.alloc(64 * 1024);
    for (let length; (length = fs.readSync(fd, buffer, 0, buffer.length, null));)
      hash.update(buffer.subarray(0, length));
  } finally {
    fs.closeSync(fd);
  }
  return hash.digest('hex');
}
function artifact(file) {
  return { file, sha256: fingerprint(file) };
}
function safeEnvironment() {
  const env = { ...process.env };
  // Correlation metadata varies on every shell invocation. Do not expose it
  // to a test if it is not part of the test's execution identity.
  delete env.CODEX_TOOL_CALL_ID;
  for (const key of Object.keys(env)) {
    if (/^(?:BW_|GITHUB_|PLAYWRIGHT_JSON_|PW_TEST_|NODE_OPTIONS$|NODE_PATH$|NODE_TEST_CONTEXT$)/i.test(key) ||
      /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/i.test(key) || key === 'CI') delete env[key];
  }
  return env;
}
function checkPaths(root, revision, files) {
  for (const file of new Set(files)) {
    let type;
    try { type = git(root, 'cat-file', '-t', revision + ':' + file); }
    catch { throw Error('Check file is not tracked at the revision: ' + file); }
    ensure(type === 'blob', 'Check file is not tracked at the revision: ' + file);
  }
}
function browserArguments(root, check, revision, folder) {
  checkPaths(root, revision, check.cases.map(item => item.file));
  const dist = path.join(root, 'game', 'dist');
  const release = readJson(path.join(dist, 'release.json'));
  const manifest = readJson(path.join(dist, 'offline-manifest.json'));
  const html = fingerprint(path.join(dist, 'index.html'));
  ensure(release.commit === revision && release.htmlSha256 === html &&
    manifest.files?.some(file => file.url === 'index.html' && file.sha256 === html),
  'Build the exact revision in game/dist before running browser evidence.');
  const bundle = manifest.files.find(file => /^vendor\/game-[a-f0-9]{64}\.js$/.test(file.url));
  ensure(bundle && bundle.sha256 === fingerprint(path.join(dist, bundle.url)), 'Built browser runtime differs from its manifest.');
  const executable = require.resolve('@playwright/test/cli', { paths: [path.join(root, 'game')] });
  const grep = check.cases.map(item => item.title.replace(/[.*+?^\x24{}()|[\]\\]/g, '\\$&')).join('|');
  const report = path.join(folder, check.id + '.json');
  // Playwright creates a disposable browser profile and download directory
  // under the process temp root. Offline restart has its own mkdtemp profile.
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-'));
  return {
    program: process.execPath,
    args: [executable, 'test', '--project', check.profile, '--grep', '(?:' + grep + ')$',
      '--workers=1', '--retries=0', '--reporter=json', '--output', path.join(folder, check.id + '-attachments')],
    at: path.join(root, 'game'),
    env: { BW_UI_SUITES: JSON.stringify(check.suites), PLAYWRIGHT_JSON_OUTPUT_FILE: report,
      PLAYWRIGHT_BROWSERS_PATH: check.privateBrowsers, CHROME_LOG_FILE: path.join(temporary, 'chrome.log'),
      BW_DIST: dist, BW_TEST_PORT: '0', TMP: temporary, TEMP: temporary, TMPDIR: temporary },
    temporary,
    report,
    runtime: [artifact(path.join(dist, 'release.json')), artifact(path.join(dist, 'offline-manifest.json'))],
  };
}
function invocation(root, plan, check, folder) {
  switch (check.type) {
    case 'diff':
      return { program: 'git', args: ['diff', '--check', plan.base, plan.revision, '--'], at: root };
    case 'node-test':
      checkPaths(root, plan.revision, check.files);
      return { program: process.execPath, args: ['--test', '--test-reporter=tap', ...check.files], at: root };
    case 'browser':
      return browserArguments(root, check, plan.revision, folder);
  }
}
function nodeOutcome(output, minimum, files) {
  const count = name => Number([...output.matchAll(new RegExp('^# ' + name + ' (\\d+)\\r?$', 'gm'))].at(-1)?.[1]);
  const placeholder = output.split(/\r?\n/).filter(line => {
    const name = line.match(/^ok \d+ - (.+)$/)?.[1].replace(/\\+/g, '/');
    return name && files.some(file => name === file || name.endsWith('/' + file));
  }).length;
  const passed = count('pass') - placeholder, skipped = count('skipped'), todo = count('todo'), failed = count('fail');
  if (failed > 0) return { status: 'failed', failed, passed, skipped, todo };
  if (skipped > 0 || todo > 0) return { status: 'skipped', passed, skipped, todo };
  if (!Number.isSafeInteger(passed) || passed < minimum || failed !== 0 || skipped !== 0 || todo !== 0)
    return { status: 'incomplete', detail: 'Node did not report the required number of completed passing tests.' };
  return { status: 'passed', passed };
}
function browserOutcome(report, check, keepAttachments = true) {
  const completed = [];
  const attachments = [];
  let independent = check.independentCases === true && report.errors?.length === 0;
  function visit(suite) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        if (test.projectName !== check.profile) { independent = false; continue; }
        const result = test.results?.[0];
        independent &&= test.expectedStatus === 'passed' && test.results?.length === 1 && result.retry === 0 &&
          ['passed','failed','timedOut'].includes(result.status);
        completed.push({
          id: spec.id,
          title: spec.title,
          file: 'game/test/browser/' + spec.file.replaceAll('\\', '/'),
          status: test.results?.length === 1 ? result.status : 'incomplete',
        });
        for (const attached of result?.attachments || [])
          if (keepAttachments && attached.path) attachments.push(artifact(attached.path));
      }
    }
    for (const child of suite.suites || []) visit(child);
  }
  for (const suite of report.suites || []) visit(suite);
  const key = check.caseIds ? item => item.id : item => item.file + '\0' + item.title;
  const expected = (check.caseIds ? [...check.caseIds] : check.cases.map(key)).sort();
  const actual = completed.map(key).sort();
  if (check.replayingCases && !independent)
    return { status:'failed',completed,attachments,detail:'Ambiguous exact replay report.' };
  if (report.errors?.length || completed.some(item => ['failed', 'timedOut'].includes(item.status)))
    return { status: 'failed', completed, attachments, ...(independent ? {isolatedFailure:true} : {}) };
  if (completed.some(item => item.status === 'skipped')) return { status: 'skipped', completed, attachments };
  if (JSON.stringify(expected) !== JSON.stringify(actual) || completed.some(item => item.status !== 'passed'))
    return { status: 'incomplete', completed, attachments, detail: 'Required browser case identities or passing outcomes did not match.' };
  return { status: 'passed', completed, attachments };
}
function hostedBranch(run, check) {
  const branch = run.head_branch?.split('/');
  const parent = branch?.[2] === 'parent';
  const expected = ['codex', 'check', ...(parent ? ['parent'] : []), check.profile, ...check.caseIds];
  ensure(JSON.stringify(branch) === JSON.stringify(expected), 'Hosted diagnostic branch does not match the planned scope.');
  return parent;
}
function hostedSource(run, source, result, revision, check) {
  const { profile, caseIds } = check;
  const ref = 'refs/heads/' + run.head_branch;
  const parent = hostedBranch(run, check);
  ensure(source.parent === parent &&
    source.schemaVersion === 1 && source.purpose === 'exact-case-diagnostic' &&
    source.ref === ref && source.source === revision && source.harness === run.head_sha &&
    source.profile === profile && JSON.stringify(source.ids) === JSON.stringify(caseIds) &&
    source.artifact?.commit === revision && HASH.test(source.artifact.htmlSha256 || '') &&
    (!parent ? source.harness === revision && source.runner === revision :
      source.harness !== revision && [source.harness, revision].includes(source.runner)) &&
    result.release?.commit === revision && result.release.htmlSha256 === source.artifact.htmlSha256 &&
    result.profile === profile && result.status === 'passed' &&
    JSON.stringify(result.selected?.map(item => item.id)) === JSON.stringify(caseIds),
  'Hosted diagnostic source, profile, cases or packaged HTML do not match the planned check.');
}
function fetchHostedBrowser(root, plan, check, folder) {
  const options = { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 120000 };
  const calls = [];
  function gh(args) {
    calls.push({ executable: 'gh', args, cwd: root });
    return execFileSync('gh', args, options);
  }
  const destination = path.join(folder, check.id);
  fs.mkdirSync(destination);
  const record = { id: check.id, origin: 'github-actions', commands: calls, artifacts: [] };
  const retain = (name, json) => {
    const file = path.join(destination, name);
    fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n');
    record.artifacts.push(artifact(file));
  };
  try {
    const { nameWithOwner: repo } = JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner']));
    ensure(/^[\w.-]+\/[\w.-]+$/.test(repo || ''), 'Cannot identify the GitHub repository.');
    const api = 'repos/' + repo + '/actions/runs/' + check.run;
    const readRun = () => JSON.parse(gh(['api', api]));
    const run = readRun();
    retain('run.json', run);
    ensure(String(run.id) === check.run && String(run.run_attempt) === check.attempt &&
      run.path === '.github/workflows/browser-check.yml' && run.event === 'push' &&
      run.head_repository?.full_name?.toLowerCase() === repo.toLowerCase(),
    'Use the exact hosted browser-check run and attempt from this repository.');
    hostedBranch(run, check);
    if (run.status !== 'completed') return { ...record, status: 'incomplete', detail: 'Hosted diagnostic is still open.' };
    if (run.conclusion !== 'success') return { ...record, status: 'failed', detail: 'Hosted diagnostic ended with ' + run.conclusion };
    const readArtifact = () => {
      const { artifacts, total_count: count } = JSON.parse(gh(['api', api + '/artifacts?name=' + BROWSER_ARTIFACT + '&per_page=2']));
      ensure(count === 1 && artifacts.length === 1, 'Expected one exact browser diagnostic artifact.');
      return artifactFor(artifacts, artifacts[0].id, BROWSER_ARTIFACT);
    };
    const bundle = readArtifact();
    retain('artifact.json', bundle);
    const downloaded = path.join(destination, 'download');
    gh(['run', 'download', check.run, '--repo', repo, '--name', BROWSER_ARTIFACT, '--dir', downloaded]);
    const latest = readRun(), retained = readArtifact();
    ensure(latest.run_attempt === run.run_attempt && latest.conclusion === run.conclusion &&
      retained.id === bundle.id && retained.digest === bundle.digest,
    'Hosted diagnostic attempt or artifact changed during evidence collection.');
    const [source, result, report] = ['source.json', 'browser/result.json', 'browser/playwright.json'].map(name => {
      const file = path.join(downloaded, name);
      record.artifacts.push(artifact(file));
      return readJson(file);
    });
    hostedSource(run, source, result, plan.revision, check);
    record.remoteCommand = result.invocation;
    const outcome = browserOutcome(report, check, false);
    return { ...record, status: outcome.status, completed: outcome.completed, detail: outcome.detail };
  } catch (error) {
    return { ...record, status: 'incomplete', detail: error.message };
  }
}
function cleanRevision(root, revision) {
  ensure(git(root, 'rev-parse', 'HEAD') === revision && !git(root, 'status', '--porcelain', '--untracked-files=normal'),
    'Run evidence in a clean checkout of the exact planned revision.');
}
function execute(root, plan, check, folder) {
  const args = invocation(root, plan, check, folder);
  const log = path.join(folder, check.id + '.log');
  const fd = fs.openSync(log, 'wx');
  let result;
  try {
    result = spawnSync(args.program, args.args, {
      cwd: args.at, env: { ...safeEnvironment(), ...args.env }, stdio: ['ignore', fd, fd],
      timeout: 30 * 60 * 1000, windowsHide: true,
    });
  } finally {
    fs.closeSync(fd);
    if (args.temporary) fs.rmSync(args.temporary, { recursive: true, force: true, maxRetries: 3 });
  }
  const facts = {
    id: check.id, origin: 'runner',
    command: { executable: args.program, args: args.args, cwd: args.at, env: args.env || {} },
    exit: result.status, signal: result.signal,
    artifacts: [artifact(log)],
    ...(args.runtime ? { runtime: args.runtime } : {}),
  };
  let outcome;
  if (result.error || result.signal || result.status == null) {
    outcome = { status: 'incomplete', detail: result.error?.message || 'Command did not finish.' };
  } else if (check.type === 'browser' && fs.existsSync(args.report)) {
    facts.artifacts.push(artifact(args.report));
    try { outcome = browserOutcome(readJson(args.report), check); }
    catch (error) { outcome = { status: 'incomplete', detail: error.message }; }
  } else if (result.status !== 0) {
    outcome = { status: 'failed' };
  } else if (check.type === 'node-test') {
    outcome = nodeOutcome(fs.readFileSync(log, 'utf8'), check.minimum ?? 1, check.files);
  } else if (check.type === 'browser') {
    outcome = { status: 'incomplete', detail: 'No Playwright report.' };
  } else {
    outcome = { status: 'passed' };
  }
  if (outcome.status === 'passed' && result.status !== 0) outcome.status = 'failed';
  if (outcome.attachments) facts.artifacts.push(...outcome.attachments);
  delete outcome.attachments;
  return { ...facts, ...outcome };
}
function blockers(receipt) {
  const results = new Map(receipt.results.map(result => [result.id, result]));
  const issues = [];
  if (!receipt.finishedAt) issues.push('Evidence run did not finish.');
  for (const declaration of receipt.declarations)
    if (declaration.error) issues.push(declaration.error);
  for (const check of receipt.plan.checks) {
    const status = results.get(check.id)?.status ?? 'incomplete';
    if (check.required && status !== 'passed') issues.push(check.id + ': ' + status);
    if (!check.required && status === 'failed') issues.push(check.id + ': known failure');
  }
  for (const failure of receipt.plan.knownFailures || []) {
    if (!failure.check || results.get(failure.check)?.status !== 'passed')
      issues.push('Unresolved ' + failure.id + ': ' + failure.detail);
  }
  return issues;
}
function verifyArtifacts(data) {
  for (const entry of [...data.results.flatMap(result => result.artifacts),
    ...data.declarations.flatMap(item => item.attachment ? [item.attachment] : [])])
    ensure(fs.existsSync(entry.file) && fingerprint(entry.file) === entry.sha256,
      'Missing or altered evidence artifact: ' + entry.file);
}

// Keep candidate modules and their side effects out of the queue process.
function browserInputs(game, revision, checks) {
  const code = `
    const { revision, groups } = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
    require('./test/browser-path');
    const { verifyPackage } = require('./test/ci-verify');
    const { normalizeSuites } = require('./test/ui-suites');
    process.stdout.write(JSON.stringify({
      verified: verifyPackage(require('node:path').resolve('dist'), revision),
      directory: process.env.PLAYWRIGHT_BROWSERS_PATH,
      groups: groups.map(([id, suites]) => [id, normalizeSuites(suites)]),
    }));
  `;
  const groups = checks.map(check => [check.id, check.suites]);
  const result = JSON.parse(execFileSync(process.execPath, ['-e', code], {
    cwd: game, env: safeEnvironment(), input: JSON.stringify({ revision, groups }), encoding: 'utf8',
    windowsHide: true, timeout: 120000, maxBuffer: 8 * 1024 * 1024,
  }));
  const dist = path.join(game, 'dist');
  return { suites: new Map(result.groups), directory: result.directory,
    packageDigest: hashJson([result.verified, fingerprint(path.join(dist, 'release.json')),
      fingerprint(path.join(dist, 'offline-manifest.json'))]) };
}

function browserBuilds(game, profiles, directory, copyTo) {
  const browsers = path.resolve(game, directory);
  const core = path.dirname(require.resolve('playwright-core/package.json', { paths: [game] }));
  const versions = path.join(core, 'browsers.json');
  const builds = [artifact(versions)];
  for (const engine of new Set(profiles.map(p => p === 'phone-webkit' ? 'webkit' : 'chromium_headless_shell'))) {
    const names = fs.readdirSync(browsers).filter(name => name.startsWith(engine + '-')).sort();
    ensure(names.length, 'Missing Playwright browser build for ' + engine);
    for (const name of names) {
      const folder = path.join(browsers, name);
      // Include the actual browser and rendering libraries, not just the
      // requested version from browsers.json.
      const files = fs.readdirSync(folder, { recursive: true }).sort()
        .map(file => path.join(folder, file)).filter(file => fs.statSync(file).isFile());
      ensure(files.length, 'Empty Playwright installation: ' + name);
      builds.push([name, hashJson(files.map(file => [path.relative(folder, file), fingerprint(fs.realpathSync(file))]))]);
      if (copyTo) fs.cpSync(folder, path.join(copyTo, name), {
        recursive: true, verbatimSymlinks: true, mode: fs.constants.COPYFILE_FICLONE,
      });
    }
  }
  return hashJson(builds);
}

function browserInventory(root, checks, normalized) {
  const game = path.join(root, 'game');
  const cli = require.resolve('@playwright/test/cli', { paths: [game] });
  const inventory = new Map(), ids = new Map(), registrations = new Map();
  for (const check of checks) {
    const suites = JSON.stringify(normalized.get(check.id));
    const key = check.profile + suites;
    if (!inventory.has(key)) {
      const report = JSON.parse(execFileSync(process.execPath, [cli, 'test', '--project', check.profile,
        '--list', '--reporter=json', '--workers=1', '--retries=0'], {
        cwd: game, env: { ...safeEnvironment(), BW_UI_SUITES: suites, BW_TEST_PORT: '0' },
        maxBuffer: 32 * 1024 * 1024, timeout: 120000, windowsHide: true,
      }));
      const cases = [];
      function visit(suite) {
        for (const spec of suite.specs || []) {
          ensure(CASE_ID.test(spec.id) && spec.tests.length === 1 && spec.tests[0].projectName === check.profile,
            'Unexpected browser case registration.');
          cases.push({ id: spec.id, title: spec.title, file: 'game/test/browser/' + spec.file.replaceAll('\\', '/'),
            timeout: spec.tests[0].timeout, expected: spec.tests[0].expectedStatus });
        }
        for (const child of suite.suites || []) visit(child);
      }
      visit(report);
      ensure(!report.errors?.length && cases.length && unique(cases.map(item => item.id)),
        'Browser discovery failed for ' + check.profile);
      inventory.set(key, cases);
    }
    const matches = inventory.get(key).filter(item => check.cases.some(c => item.title.endsWith(c.title)));
    ensure(matches.length === check.cases.length &&
      check.cases.every(c => matches.some(item => item.file === c.file && item.title === c.title)),
    'Browser registration differs from the exact requested cases: ' + check.id);
    ids.set(check.id, matches.map(item => item.id).sort());
    registrations.set(check.id, matches);
  }
  return { inventory: hashJson([...inventory]), ids, registrations };
}

function environmentDigest(env) {
  return hashJson(Object.entries(env).sort(([a], [b]) => a.localeCompare(b)));
}
function inputIdentity(root, plan, selectionDigest, declarations, checks) {
  ensure(runnerDigest() === runner, 'Verification runner changed during execution.');
  const game = path.join(root, 'game');
  const lock = path.join(game, 'package-lock.json');
  const inputs = {
    runner, plan: hashJson(plan), declarations: hashJson(declarations), selectionDigest,
    platform: [process.platform, process.arch, os.release(), process.version, process.execPath],
    environment: environmentDigest(safeEnvironment()),
    lockfile: fs.existsSync(lock) ? fingerprint(lock) : null,
  };
  if (!checks.length) return { inputs, ids: new Map() };
  ensure(inputs.lockfile, 'Browser evidence requires locked dependencies.');
  const { suites, directory, packageDigest } = browserInputs(game, plan.revision, checks);
  const { inventory, ids, registrations } = browserInventory(root, checks, suites);
  Object.assign(inputs, { inventory, package: packageDigest, directory: path.resolve(game, directory),
    config: fingerprint(path.join(game, 'playwright.config.js')),
    browsers: browserBuilds(game, checks.map(c => c.profile), directory),
    dependencies: fingerprint(path.join(game, 'node_modules/.package-lock.json')) });
  return { inputs, ids, suites, registrations };
}

// A small first wave of existing groups. The selection cannot remove a case,
// change its fixture, or promote a synthetic check to release evidence.
const signals = [
  ['picker and reload','desktop-chromium','arming.js','paper doll in the Bag reflects equip, unequip, legacy gear and reload'],
  ['first sound','phone-chromium','sound.js','generated effects play on the effects bus and stop independently of music'],
  ['cold character entry','phone-webkit','sound.js','character entry holds gameplay for delayed music and effects'],
  ['saved household','phone-webkit','worlds.js','newer cloud saves normalize every world before selecting the active character']
];
function withRehearsal(plan,selection,inventory) {
  if (plan.kind!=='combined' || selection.tier!=='full' || !selection.ui ||
      !selection.files.some(file=>/^game\/(src\/|art\/|vendor\/|build\.js$|test\/browser\/)/.test(file))) return plan;
  const checks=plan.checks.slice();
  for (const [why,profile,name,title] of signals) {
    const file='game/test/browser/'+name;
    const match=c=>c.file===file && c.title===title;
    const rows=inventory[profile]?.filter(match);
    ensure(rows?.length===1 && rows[0].approvedSkip===false, 'Review missing or skipped rehearsal registration: '+title);
    if (checks.some(c=>c.type==='browser' && c.required && c.profile===profile && c.cases.some(match))) continue;
    const id='rehearsal-'+name.slice(0,-3)+'-'+profile;
    ensure(!checks.some(c=>c.id===id),'Rehearsal check ID already in use: '+id);
    checks.push({type:'browser',id,profile,required:true,rehearsal:true,keepLocal:true,
      acceptance:'Shared '+why+' passes on the reviewed package.',suites:[name.slice(0,-3)],cases:[{file,title}]});
  }
  return {...plan,checks};
}
function rehearsal(plan) {
  if (plan.kind !== 'combined') return [];
  const groups = plan.checks.filter(c => c.required && c.type === 'browser');
  const picked = new Map();
  const take = (group, why) => {
    if (group && !picked.has(group.id)) picked.set(group.id,{id:group.id,profile:group.profile,why});
  };
  for (const c of groups) if (c.rehearsal === true) take(c,'release owner');
  // Match the exact consumers that revealed the picker and door regressions.
  // Prefer a different profile for each signal. Never substitute an optional check.
  for (const [why,preferred,file,title] of signals) {
    const matches = groups.filter(c => c.cases.some(x=>x.file==='game/test/browser/'+file && x.title===title));
    take(matches.find(c=>c.profile===preferred) || matches[0],why);
  }
  if (groups.length > 1 && ![...picked.keys()].some(id=>groups.find(c=>c.id===id).cases.some(x=>x.file==='game/test/browser/worlds.js'))) {
    const saved = groups.filter(c=>c.cases.some(x=>x.file==='game/test/browser/worlds.js' &&
      /world|character|household|slot/i.test(x.title)));
    take(saved.find(c=>c.profile==='phone-webkit' && c.cases.length===1) ||
      saved.find(c=>c.cases.length===1) || saved[0],'world and character');
  }
  return [...picked.values()];
}

function scheduleAlone(check) {
  return check.serial === true || check.cases.some(c =>
    c.title === 'cartography · in-world backup restore recovers fog and a waypoint' ||
    c.title === 'wild forage uses exterior ground in all towns and repairs old saved plants');
}

// A diagnosis may add failure records. It cannot change a check or its inputs.
// A newly named resolution must run even when it passed in the prior attempt.
function recovery(previous, plan, inputs, identity, workers, benchmark) {
  if (!previous || previous.invalidated || previous.runner !== runner || previous.version !== VERSION ||
      previous.workers !== workers || Boolean(previous.benchmark) !== Boolean(benchmark)) return [];
  const open = !previous.finishedAt || previous.results.some(r => r.status !== 'passed');
  if (!open || (benchmark && previous.finishedAt)) return [];
  const before = previous.plan.knownFailures || [];
  const after = plan.knownFailures || [];
  const added = after.filter(item => !before.some(old => hashJson(old) === hashJson(item)));
  if (identity !== previous.identity) {
    const priorPlan = structuredClone(plan);
    if (previous.plan.knownFailures === undefined) delete priorPlan.knownFailures;
    else priorPlan.knownFailures = before;
    if (!added.length || hashJson(priorPlan) !== previous.inputs.plan ||
        hashJson({ ...inputs, plan: previous.inputs.plan }) !== hashJson(previous.inputs)) return [];
  }
  verifyArtifacts(previous);
  return previous.results.filter(result => result.status === 'passed' &&
    !added.some(item => item.check === result.id) &&
    plan.checks.some(check => check.id === result.id && check.type !== 'hosted-browser'));
}

// An explicit, predeclared set of independent cases may be recovered below
// group granularity. Never infer independence from the number of failures.
function caseReplays(previous, seal, plan, inputs, ids, workers, benchmark, archive) {
  const replay = new Map();
  const before = previous?.plan.knownFailures || [];
  const added = (plan.knownFailures || []).filter(row => !before.some(old => old.id === row.id));
  for (const diagnosis of added.filter(row => row.localCaseIds !== undefined)) {
    const check = plan.checks.find(c => c.id === diagnosis.check);
    const prior = previous?.results.find(r => r.id === check?.id);
    const unchanged = {...plan};
    if (previous?.plan.knownFailures === undefined) delete unchanged.knownFailures;
    else unchanged.knownFailures = before;
    ensure(!benchmark && !archive && previous?.finishedAt && !previous.invalidated && !previous.benchmark &&
      previous.runner === runner && previous.version === VERSION && previous.workers === workers &&
      previous.inputs.plan === hashJson(previous.plan) && hashJson(unchanged) === previous.inputs.plan &&
      previous.identity === hashJson({inputs:{...inputs,plan:previous.inputs.plan},workers,benchmark:false}) &&
      before.every(old => plan.knownFailures.some(row => hashJson(row) === hashJson(old))) &&
      !before.some(row => row.check === check?.id) && added.filter(row => row.check === check?.id).length === 1 &&
      !previous.replayed?.includes(check?.id) &&
      check?.type === 'browser' && check.required && check.independentCases === true && !scheduleAlone(check) &&
      prior?.status === 'failed' && prior.exit === 1 && !prior.signal && prior.isolatedFailure && !prior.caseReplay,
    'Exact local replay needs a completed independent failure on identical inputs.');
    verifyArtifacts(previous);
    const passed = prior.completed.filter(row => row.status === 'passed');
    const failed = prior.completed.filter(row => ['failed','timedOut'].includes(row.status));
    const expected = rows => hashJson(rows.map(row => row.id).sort());
    ensure(passed.length && failed.length && expected([...passed,...failed]) === hashJson(ids.get(check.id)) &&
      Array.isArray(diagnosis.localCaseIds) && expected(failed) === hashJson([...diagnosis.localCaseIds].sort()) &&
      check.cases.every(c => prior.completed.some(row => row.file === c.file && row.title === c.title)),
    'Exact local replay must include all and only failed cases.');
    const cases = failed.map(({file,title}) => ({file,title}));
    // Grep matches suffixes. An ambiguous subset cannot silently pick up a peer.
    ensure(prior.completed.filter(row => cases.some(c => row.title.endsWith(c.title))).length === failed.length,
      'Ambiguous exact local replay titles.');
    replay.set(check.id, {prior,passed,failed,cases,seal});
  }
  return replay;
}

function joinCaseReplay(result, replay) {
  const {passed, failed, prior, seal} = replay;
  result.caseReplay = {seal, retained:passed.map(r=>r.id), rerun:failed.map(r=>r.id)};
  result.artifacts.push(...prior.artifacts);
  const rows = result.completed || [];
  if (result.status === 'passed' && (rows.length !== failed.length ||
    !failed.every(old => rows.some(r => r.id === old.id && r.file === old.file &&
      r.title === old.title && r.status === 'passed')))) {
    result.status = 'incomplete';
    result.detail = 'Exact browser replay did not reproduce the failed registration.';
  }
  result.completed = [...passed,...rows];
}

// A failed complete run was archived when a second invocation began. Accept
// only its direct link, with one newly diagnosed browser failure. Never merge
// results from the interrupted run or change the live environment to match.
function archivedGroups(store, previous, plan, inputs, ids, workers, request) {
  const { seal, invocation } = request;
  ensure(HASH.test(seal) && /^exec-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(invocation) &&
    previous?.previousSeal === seal && plan.kind === 'combined' && HASH.test(inputs.selectionDigest),
  'Expected the immediate predecessor seal, original call ID and combined selection.');
  const archived = readSealed(path.join(store, 'history', seal + '.json'), store);
  const original = archived.data;
  ensure(archived.seal === seal && original.finishedAt && !previous.finishedAt &&
    [original, previous].every(r => r.runner === groupRunner && r.version === VERSION &&
      !r.benchmark && !r.invalidated && r.workers === workers &&
      r.revision === plan.revision && r.base === plan.base && r.selectionDigest === inputs.selectionDigest &&
      r.inputs.plan === hashJson(r.plan) && r.identity === hashJson({ inputs:r.inputs, workers, benchmark:false })),
  'Only an uninterrupted proof chain from the reviewed group runner may migrate.');
  ensure(previous.results.every(r => r.status === 'passed') && hashJson(previous.plan) === inputs.plan,
    'The newer attempt has a different plan or an unresolved result.');
  const failures = original.plan.knownFailures || [];
  const next = plan.knownFailures || [];
  const failed = original.results.filter(r => r.status !== 'passed');
  const retry = plan.checks.find(check => check.id === failed[0]?.id);
  ensure(failed.length === 1 && failed[0].status === 'failed' && retry?.type === 'browser' && retry.required &&
    next.length === failures.length + 1 && next.at(-1).check === retry.id &&
    hashJson(next.slice(0,-1)) === hashJson(failures) &&
    hashJson({...original.plan, knownFailures:next}) === inputs.plan,
  'Only an appended diagnosis for the single failed browser group may change.');
  const legacyEnv = environmentDigest({ ...safeEnvironment(), CODEX_TOOL_CALL_ID:invocation });
  ensure(hashJson({...inputs, runner:groupRunner, plan:original.inputs.plan, environment:legacyEnv}) === hashJson(original.inputs) &&
    hashJson({...inputs, runner:groupRunner, environment:previous.inputs.environment}) === hashJson(previous.inputs),
  'Original invocation environment or other verified inputs differ.');
  const results = new Map(original.results.map(r => [r.id,r]));
  ensure(results.size === plan.checks.length && original.results.length === results.size &&
    plan.checks.every(c => c.type !== 'hosted-browser' && results.get(c.id)?.origin === 'runner' &&
      (c.type !== 'browser' || hashJson(results.get(c.id).completed.map(item=>item.id).sort()) === hashJson(ids.get(c.id)))),
  'Archived inventory is incomplete or different.');
  verifyArtifacts(original);
  verifyArtifacts(previous);
  return original.results.filter(result => result.status === 'passed');
}

function runCheck(root, plan, check, folder) {
  const start = Date.now();
  let result;
  try {
    cleanRevision(root, plan.revision);
    result = check.type === 'hosted-browser'
      ? fetchHostedBrowser(root, plan, check, folder) : execute(root, plan, check, folder);
    cleanRevision(root, plan.revision);
  } catch (error) {
    result = { ...(result || { id: check.id, origin: 'runner', artifacts: [] }),
      status: result?.status === 'failed' ? 'failed' : 'incomplete', detail: error.message };
  }
  return { ...result, startedAt: new Date(start).toISOString(), durationMs: Date.now() - start };
}

// Keep blocking Git and Playwright invocations out of the shared Node process.
// Only the parent can checkpoint. The thread relays a bounded result to the
// synchronous queue without making that queue depend on event-loop callbacks.
if (require.main === module && process.argv[2] === '--browser-worker') {
  const { root, revision, check, folder } = JSON.parse(fs.readFileSync(0,'utf8'));
  process.stdout.write(JSON.stringify(runCheck(root, {revision}, check, folder)));
}
if (workerData?.brasswakeBrowserGroup && workerData.port) {
  const { root, revision, check, folder, port } = workerData;
  const child = require('node:child_process').execFile(process.execPath,[__filename,'--browser-worker'],
    {windowsHide:true, maxBuffer:16*1024*1024}, (error, output) => {
      try {
        if (error) throw error;
        const result = JSON.parse(output);
        ensure(result.id === check.id, 'Browser response for a different group.');
        port.postMessage(result);
      } catch (err) {
        port.postMessage({id:check.id,origin:'runner',status:'incomplete',detail:err.message,artifacts:[]});
      } finally { port.close(); }
    });
  child.stdin.on('error', () => {}); // execFile also reports an unsuccessful child.
  child.stdin.end(JSON.stringify({ root, revision, check, folder }));
}

function browserPool({ root, plan, checks, ids, folder, workers, record }) {
  const timingFile = path.join(root, 'game/test/browser-shard-timings.json');
  const history = fs.existsSync(timingFile) ? readJson(timingFile) : {};
  const failures = new Set(plan.knownFailures?.map(item => item.check));
  const priority = check => failures.has(check.id) ? 2 : check.risky === true ? 1 : 0;
  const cost = check => ids.get(check.id).reduce((sum, id) => sum +
    (history.observationsByProfile?.[check.profile]?.[id] || 0), 0);
  checks.sort((a, b) => priority(b) - priority(a) || cost(b) - cost(a));
  const active = new Map();
  const sleep = new Int32Array(new SharedArrayBuffer(4));
  let stopped;
  while (active.size || (checks.length && !stopped)) {
    while (!stopped && checks.length && active.size < workers) {
      const check = checks.shift();
      const { port1, port2 } = new MessageChannel();
      const thread = new Worker(__filename, {
        workerData: { brasswakeBrowserGroup: true, root, check, folder, revision: plan.revision, port: port2 },
        transferList: [port2], execArgv: [],
      });
      active.set(port1, { check, thread, start: Date.now() });
    }
    for (const [port, { check, thread, start }] of active) {
      const response = receiveMessageOnPort(port);
      if (!response && thread.threadId !== -1 && Date.now() - start < 31 * 60 * 1000) continue;
      port.close();
      active.delete(port);
      if (!response) thread.terminate();
      try {
        record(response?.message || { id: check.id, origin: 'runner', status: 'incomplete',
          detail: 'Browser worker did not finish.', artifacts: [] });
      } catch (error) {
        // Drain in-flight groups before releasing the pool. No new work.
        stopped ||= error;
      }
    }
    if (active.size === workers || active.size && (!checks.length || stopped)) Atomics.wait(sleep, 0, 0, 25);
  }
  if (stopped) throw stopped;
}

function runEvidence(plan, { cwd = process.cwd(), workers = approvedWorkers, benchmark = false,
  selectionDigest, onCheckpoint, archive, preview = false } = {}) {
  ensure(!preview || archive, 'Preview requires a linked recovery.');
  ensure(!archive || !benchmark, 'Benchmark receipts cannot migrate.');
  ensure(typeof benchmark === 'boolean' || typeof benchmark === 'string' && path.isAbsolute(benchmark),
    'A benchmark resume needs its exact receipt path.');
  ensure(Number.isInteger(workers) && workers >= 1 && workers <= 4,
    'Unsupported local worker count.');
  ensure(selectionDigest === undefined || typeof selectionDigest === 'string' && HASH.test(selectionDigest),
    'Invalid verification selection digest.');
  plan = structuredClone(plan);
  const { root, store } = context(cwd);
  const files = validPlan(plan, root);
  cleanRevision(root, plan.revision);
  if (!preview) fs.mkdirSync(store, { recursive: true, mode: 0o700 });
  let file = receiptPath(store, plan.kind, plan.revision, plan.base);
  if (benchmark === true) file = path.join(store, 'benchmark-' + randomBytes(16).toString('hex') + '.json');
  if (typeof benchmark === 'string') {
    file = path.resolve(benchmark);
    ensure(path.dirname(file) === path.resolve(store) && /^benchmark-[a-f0-9]{32}\.json$/.test(path.basename(file)) &&
      fs.lstatSync(file).isFile(), 'Use an existing isolated benchmark receipt.');
  }
  const release = preview ? null : claim(file + '.lock');
  let releasePool, privateBrowsers;
  try {
    let previous, previousSeal;
    const replayed = new Set();
    if (fs.existsSync(file)) {
      ({ data: previous, seal: previousSeal } = readSealed(file, store));
      ensure(previous.base === plan.base && previous.revision === plan.revision &&
        previous.plan.kind === plan.kind && Boolean(previous.benchmark) === Boolean(benchmark),
      'Previous receipt is for a different verification.');
      for (const id of previous.replayed || []) replayed.add(id);
      const declared = new Map((plan.knownFailures || []).map(item => [item.id, item]));
      for (const failure of previous.plan.knownFailures || []) {
        const next = declared.get(failure.id);
        ensure(next, 'Carry forward the recorded failure and name its resolution check: ' + failure.id);
        if (failure.probe)
          ensure(next.probe?.profile === failure.probe.profile &&
            failure.probe.caseIds.every(id => next.probe.caseIds.includes(id)),
          'Keep the required hosted probe scope for ' + failure.id);
      }
      const carried = new Map(plan.checks.map(check => [check.id, check]));
      for (const result of previous.results.filter(result => result.status === 'failed')) {
        ensure(!replayed.has(result.id), 'One diagnosed replay exhausted. Fix the source before another attempt: '+result.id);
        replayed.add(result.id);
        const check = carried.get(result.id);
        const original = previous.plan.checks.find(candidate => candidate.id === result.id);
        const scope = step => step?.type === 'hosted-browser'
          ? { ...step, run: null, attempt: null } : step;
        ensure(check && JSON.stringify(scope(check)) === JSON.stringify(scope(original)),
          'Retain and rerun the previously failed check: ' + result.id);
        ensure([...declared.values()].some(failure => failure.check === result.id &&
          !previous.plan.knownFailures?.some(old => old.id === failure.id && old.detail === failure.detail &&
            old.check === failure.check)), 'Record diagnosis and an explicit resolution for failed check: ' + result.id);
      }
    }
    const browser = plan.checks.filter(check => check.type === 'browser');
    // Parallel sessions share the clone's resource limit, including worktrees.
    if (browser.length && !preview) releasePool = claim(path.join(store, 'browser-pool.lock'));
    const declarations = (plan.declarations || []).map(item => {
      const declaration = { detail: item.detail, origin: 'declared' };
      if (item.artifact) {
        try { declaration.attachment = artifact(item.artifact); }
        catch { declaration.error = 'Missing or unreadable declared evidence: ' + item.artifact; }
      }
      return declaration;
    });
    const { inputs, ids, suites, registrations } = inputIdentity(root, plan, selectionDigest, declarations, browser);
    const identity = hashJson({ inputs, workers, benchmark: Boolean(benchmark) });
    const retained = archive ? archivedGroups(store, previous, plan, inputs, ids, workers, archive)
      : recovery(previous, plan, inputs, identity, workers, benchmark);
    const partial = caseReplays(previous, previousSeal, plan, inputs, ids, workers, benchmark, archive);
    for (const check of plan.checks) {
      if (previous?.replayed?.includes(check.id) && !retained.some(r => r.id === check.id) &&
          previous.plan.knownFailures?.some(row => row.check === check.id && row.localCaseIds !== undefined))
        throw Error('Exact local replay already spent. Preserve the evidence and investigate: '+check.id);
    }
    if (preview) {
      const pending = plan.checks.filter(c => !retained.some(r => r.id === c.id))
        .map(c => ({...c, caseIds:ids.get(c.id)}));
      return { preview:true, revision:plan.revision, prior:archive.seal, retained:retained.length,
        retainedCases:retained.reduce((n,r)=>n+(r.completed?.length || 0),0), pending };
    }
    const folder = fs.mkdtempSync(path.join(store, 'run-'));
    const profiles = browser.map(check => check.profile);
    const game = path.join(root, 'game');
    if (browser.some(check => !retained.some(r => r.id === check.id))) {
      const ops = require('./release-operations');
      ops.guard(ops.browserSpace(inputs.directory,profiles));
      ops.guard(ops.measure('local receipts',0,store));
      privateBrowsers = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-engines-'));
      ensure(browserBuilds(game, profiles, inputs.directory, privateBrowsers) === inputs.browsers &&
        browserBuilds(game, profiles, privateBrowsers) === inputs.browsers,
      'Private browser copy does not match the verified builds.');
    }
    if (previous) {
      const archive = path.join(store, 'history');
      fs.mkdirSync(archive, { recursive: true });
      const saved = path.join(archive, previousSeal + '.json');
      if (!fs.existsSync(saved)) fs.copyFileSync(file, saved, fs.constants.COPYFILE_EXCL);
      ensure(readSealed(saved, store).seal === previousSeal, 'Previous receipt archive mismatch.');
    }
    const data = { version: VERSION, runner, revision: plan.revision, base: plan.base, selectionDigest,
      files, plan, startedAt: new Date().toISOString(), declarations, results: retained,
      inputs, identity, workers, benchmark: Boolean(benchmark), previousSeal, replayed:[...replayed],
      ...(archive ? {recoveredFrom:archive.seal} : {}), resumed: retained.map(item => item.id) };
    writeSealed(file, store, data);
    const record = result => {
      if (result.isolatedFailure && !registrations?.get(result.id)?.every(item =>
        item.expected === 'passed' && result.completed.some(r =>
          r.id === item.id && r.file === item.file && r.title === item.title))) delete result.isolatedFailure;
      if (partial.has(result.id)) joinCaseReplay(result, partial.get(result.id));
      // A process may be interrupted immediately after any checkpoint.
      // Verify the private inputs before sealing a resumable browser pass.
      if (ids.has(result.id) && result.status === 'passed' &&
          browserBuilds(game, profiles, privateBrowsers) !== inputs.browsers) {
        data.invalidated = true;
        writeSealed(file, store, data);
        throw Error('Private browser build changed during execution.');
      }
      if (ids.has(result.id) && result.status === 'passed' &&
          hashJson(result.completed.map(item => item.id).sort()) !== hashJson(ids.get(result.id))) {
        result.status = 'incomplete';
        result.detail = 'Browser result IDs differ from discovery.';
      }
      data.results.push(result);
      writeSealed(file, store, data);
      const completed = data.results.reduce((n, item) => n + (item.completed?.length || 0), 0);
      if (result.status !== 'passed')
        console.error('Verification ' + result.id + ': ' + result.status + ' (' + file + ')');
      onCheckpoint?.({ file, completed, result: structuredClone(result) });
    };
    const pending = plan.checks.filter(check => !data.resumed.includes(check.id))
      .map(check => check.type === 'browser' ? { ...check, suites: suites.get(check.id),
        privateBrowsers, serial: scheduleAlone(check),
        ...(partial.has(check.id) ? {cases:partial.get(check.id).cases,serial:true,replayingCases:true} : {}) } : check);
    if (previous) console.error('Verified groups retained — ' + (data.resumed.join(', ') || 'none') +
      '. Running — ' + pending.map(check => check.id).join(', '));
    const early = new Set(rehearsal(plan).map(row=>row.id));
    const stage = check => check.type !== 'browser' ? 0 : early.has(check.id) ? 1 : 2;
    if (early.size) pending.sort((a,b)=>stage(a)-stage(b));
    while (pending.length) {
      const check = pending.shift();
      if (check.type !== 'browser' || check.serial === true) {
        record(runCheck(root, plan, check, folder));
        continue;
      }
      const checks = [check];
      while (pending[0]?.type === 'browser' && pending[0].serial !== true &&
        stage(pending[0]) === stage(check)) checks.push(pending.shift());
      browserPool({ root, plan, checks, ids, folder, workers, record });
    }
    try {
      cleanRevision(root, plan.revision);
      if (privateBrowsers) ensure(browserBuilds(game, profiles, privateBrowsers) === inputs.browsers,
        'Private browser build changed during execution.');
      ensure(hashJson(inputIdentity(root, plan, selectionDigest, declarations, browser).inputs) ===
        hashJson(inputs), 'Verification inputs changed during execution.');
      verifyArtifacts(data);
    } catch (error) {
      data.invalidated = true;
      writeSealed(file, store, data);
      throw error;
    }
    data.finishedAt = new Date().toISOString();
    const seal = writeSealed(file, store, data);
    return { file, seal, ...data, blockers: blockers(data) };
  } finally {
    releasePool?.();
    release?.();
    if (privateBrowsers) fs.rmSync(privateBrowsers, { recursive: true, force: true, maxRetries: 3 });
  }
}
// This snapshot authorizes only the start of a nonpublishing review. It has
// no usable final seal. A later retry may append diagnoses, never erase one.
function parallelBinding(data, prior) {
  const { knownFailures = [], ...plan } = data.plan;
  const { plan: planHash, ...inputs } = data.inputs;
  ensure(planHash === hashJson(data.plan) && inputs.package && inputs.inventory &&
    data.selectionDigest && inputs.selectionDigest === data.selectionDigest,
    'Missing local package, inventory or selection identity.');
  const fixed = hashJson({plan,inputs,workers:data.workers});
  const diagnoses = knownFailures.map(hashJson);
  if (prior) ensure(prior.fixed === fixed && prior.diagnoses.every(id => diagnoses.includes(id)),
    'Parallel review inputs changed. Reconcile before promotion.');
  return {fixed,diagnoses};
}

function requireRehearsal(plan,passed) {
  const missing = rehearsal(plan).filter(row=>!passed.has(row.id));
  ensure(!missing.length,'Wait for the local rehearsal: '+missing.map(row=>row.id).join(', '));
}

function pendingEvidence(revision, base, cwd = process.cwd()) {
  const { root, store } = context(cwd);
  const file = receiptPath(store,'combined',revision,base);
  const {data} = readSealed(file,store);
  ensure(data.version === VERSION && data.runner === runner && !data.benchmark && !data.invalidated &&
    !data.finishedAt && data.revision === revision && data.base === base && data.plan.kind === 'combined' &&
    data.plan.revision === revision && data.plan.base === base, 'Need an active combined local verification.');
  const pid = Number(fs.readFileSync(file+'.lock','utf8'));
  ensure(Number.isSafeInteger(pid) && pid > 0 &&
    fs.readFileSync(path.join(store,'browser-pool.lock'),'utf8') === String(pid),'Local writer is missing.');
  process.kill(pid,0);
  cleanRevision(root,revision);
  const passed = new Set(data.results.filter(r=>r.status==='passed').map(r=>r.id));
  ensure(passed.size === data.results.length && !data.declarations.some(d=>d.error) &&
    data.plan.checks.some(c=>c.type==='browser' && c.required && !passed.has(c.id)) &&
    data.plan.checks.every(c=>c.type==='browser' || passed.has(c.id)) &&
    (data.plan.knownFailures || []).every(f=>f.check),
    'Wait for passing prerequisites and resolve any failures before parallel review.');
  requireRehearsal(data.plan,passed);
  verifyArtifacts(data);
  return {plan:data.plan,selectionDigest:data.selectionDigest,pending:parallelBinding(data)};
}

function verifyEvidence(kind, revision, base, { cwd = process.cwd(), expectedSeal } = {}, historicalRunner) {
  const { root, store } = context(cwd);
  const file = receiptPath(store, kind, revision, base);
  ensure(fs.existsSync(file), 'Required ' + kind + ' evidence is missing for ' + revision);
  const { data, seal } = readSealed(file, store);
  ensure(!expectedSeal || expectedSeal === seal, 'Evidence changed. Review and register the current receipt.');
  ensure(!data.benchmark, 'Benchmark evidence cannot authorize a release.');
  ensure(data.version === VERSION && (data.runner === runner ||
      kind === 'developer' && expectedSeal && data.runner === preRehearsalRunner ||
      expectedSeal && [previousRunner, pilotRunner, groupRunner, stableRunner].includes(data.runner) ||
      historicalRunner && data.runner === historicalRunner),
    'Evidence runner changed. Verify this revision again.');
  ensure(data.revision === revision && data.base === base && data.plan.kind === kind &&
    data.plan.revision === revision && data.plan.base === base &&
    JSON.stringify(data.files) === JSON.stringify(changedFiles(root, base, revision)),
  'Evidence revision, comparison or changed files do not match.');
  const issues = blockers(data);
  ensure(!issues.length, issues.join('\n'));
  ensure(!data.invalidated, 'Invalidated evidence cannot authorize a release.');
  verifyArtifacts(data);
  return { file, seal, ...data };
}

function requireEvidence(kind, revision, base, options) {
  return verifyEvidence(kind, revision, base, options);
}

function requireFrozenHeldEvidence(kind, revision, base, expectedSeal, cwd = process.cwd()) {
  ensure(typeof expectedSeal === 'string' && HASH.test(expectedSeal), 'Frozen held evidence requires its recorded seal.');
  return verifyEvidence(kind, revision, base, { cwd, expectedSeal }, frozenHeldRunner);
}

module.exports = { runEvidence, requireEvidence, requireFrozenHeldEvidence, readJson, browserOutcome, hostedSource,
  parallelBinding, pendingEvidence, rehearsal, requireRehearsal, withRehearsal, claim };
