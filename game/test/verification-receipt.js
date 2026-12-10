const fs = require('node:fs');
const path = require('node:path');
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
const runner = digest(Buffer.concat([fs.readFileSync(__filename), fs.readFileSync(require.resolve('./release-promotion'))]));
const validText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;
const frozenHeldRunner = '2f46c4130d3f6a86f676784c6724cfe770b5af67a5dca6a88699a4d1ee3c3678';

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
      // Leave any newer owner's claim intact.
      ensure(fs.readFileSync(lock, 'utf8') === String(owner), 'Another evidence runner owns this revision.');
      fs.unlinkSync(lock);
      return claim(lock);
    }
    throw Error('Another evidence runner owns this revision.');
  }
  return () => fs.unlinkSync(lock);
}
function fingerprint(file) {
  ensure(fs.statSync(file).isFile(), 'Evidence artifact is not a file: ' + file);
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
  for (const key of Object.keys(env)) {
    if (/^(?:BW_|GITHUB_|PLAYWRIGHT_JSON_|PW_TEST_|NODE_OPTIONS$|NODE_PATH$|NODE_TEST_CONTEXT$)/i.test(key) ||
      /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/i.test(key) || key === 'CI') delete env[key];
  }
  return env;
}
function checkPaths(root, revision, files) {
  for (const file of files) {
    let type;
    try { type = git(root, 'cat-file', '-t', revision + ':' + file); }
    catch { throw Error('Check file is not tracked at the revision: ' + file); }
    ensure(type === 'blob', 'Check file is not tracked at the revision: ' + file);
  }
}
function browserArguments(root, check, revision, folder) {
  checkPaths(root, revision, check.cases.map(item => item.file));
  const { normalizeSuites } = require(path.join(root, 'game', 'test', 'ui-suites'));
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
  return {
    program: process.execPath,
    args: [executable, 'test', '--project', check.profile, '--grep', '(?:' + grep + ')$',
      '--workers=1', '--retries=0', '--reporter=json', '--output', path.join(folder, check.id + '-attachments')],
    at: path.join(root, 'game'),
    env: { BW_UI_SUITES: JSON.stringify(normalizeSuites(check.suites)), PLAYWRIGHT_JSON_OUTPUT_FILE: report },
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
  function visit(suite) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        if (test.projectName !== check.profile) continue;
        const result = test.results?.[0];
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
  if (report.errors?.length || completed.some(item => ['failed', 'timedOut'].includes(item.status)))
    return { status: 'failed', completed, attachments };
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
function runEvidence(plan, { cwd = process.cwd() } = {}) {
  const { root, store } = context(cwd);
  const files = validPlan(plan, root);
  cleanRevision(root, plan.revision);
  fs.mkdirSync(store, { recursive: true, mode: 0o700 });
  const file = receiptPath(store, plan.kind, plan.revision, plan.base);
  const release = claim(file + '.lock');
  try {
    if (fs.existsSync(file)) {
      const previous = readSealed(file, store).data;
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
        const check = carried.get(result.id);
        const original = previous.plan.checks.find(candidate => candidate.id === result.id);
        const scope = step => step?.type === 'hosted-browser'
          ? { ...step, run: null, attempt: null } : step;
        ensure(check && JSON.stringify(scope(check)) === JSON.stringify(scope(original)),
          'Retain and rerun the previously failed check: ' + result.id);
      }
    }
    const folder = fs.mkdtempSync(path.join(store, 'run-'));
    const declarations = (plan.declarations || []).map(item => {
      const declaration = { detail: item.detail, origin: 'declared' };
      if (item.artifact) {
        try { declaration.attachment = artifact(item.artifact); }
        catch { declaration.error = 'Missing or unreadable declared evidence: ' + item.artifact; }
      }
      return declaration;
    });
    const data = { version: VERSION, runner, revision: plan.revision, base: plan.base,
      files, plan, startedAt: new Date().toISOString(), declarations, results: [] };
    writeSealed(file, store, data);
    for (const check of plan.checks) {
      let result;
      try {
        cleanRevision(root, plan.revision);
        result = check.type === 'hosted-browser'
          ? fetchHostedBrowser(root, plan, check, folder) : execute(root, plan, check, folder);
        cleanRevision(root, plan.revision);
      } catch (error) {
        result = { ...(result || { id: check.id, origin: 'runner', artifacts: [] }),
          status: 'incomplete', detail: error.message };
      }
      data.results.push(result);
      writeSealed(file, store, data);
    }
    data.finishedAt = new Date().toISOString();
    const seal = writeSealed(file, store, data);
    return { file, seal, ...data, blockers: blockers(data) };
  } finally {
    release();
  }
}
function verifyEvidence(kind, revision, base, { cwd = process.cwd(), expectedSeal } = {}, historicalRunner) {
  const { root, store } = context(cwd);
  const file = receiptPath(store, kind, revision, base);
  ensure(fs.existsSync(file), 'Required ' + kind + ' evidence is missing for ' + revision);
  const { data, seal } = readSealed(file, store);
  ensure(!expectedSeal || expectedSeal === seal, 'Evidence changed. Review and register the current receipt.');
  ensure(data.version === VERSION && (data.runner === runner || historicalRunner && data.runner === historicalRunner),
    'Evidence runner changed. Verify this revision again.');
  ensure(data.revision === revision && data.base === base && data.plan.kind === kind &&
    data.plan.revision === revision && data.plan.base === base &&
    JSON.stringify(data.files) === JSON.stringify(changedFiles(root, base, revision)),
  'Evidence revision, comparison or changed files do not match.');
  const issues = blockers(data);
  ensure(!issues.length, issues.join('\n'));
  for (const entry of [...data.results.flatMap(result => result.artifacts),
    ...data.declarations.flatMap(item => item.attachment ? [item.attachment] : [])])
    ensure(fs.existsSync(entry.file) && fingerprint(entry.file) === entry.sha256,
      'Missing or altered evidence artifact: ' + entry.file);
  return { file, seal, ...data };
}

function requireEvidence(kind, revision, base, options) {
  return verifyEvidence(kind, revision, base, options);
}

function requireFrozenHeldEvidence(kind, revision, base, expectedSeal, cwd = process.cwd()) {
  ensure(typeof expectedSeal === 'string' && HASH.test(expectedSeal), 'Frozen held evidence requires its recorded seal.');
  return verifyEvidence(kind, revision, base, { cwd, expectedSeal }, frozenHeldRunner);
}

module.exports = { runEvidence, requireEvidence, requireFrozenHeldEvidence, readJson, browserOutcome, hostedSource };
