const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const { createHash, createHmac, randomBytes, timingSafeEqual } = require('node:crypto');

const VERSION = 1;
const SHA = /^[0-9a-f]{40}$/;
const HASH = /^[0-9a-f]{64}$/;
const ID = /^[a-z0-9][a-z0-9-]{0,63}$/;
const PROFILES = new Set(['desktop-chromium', 'phone-chromium', 'phone-webkit']);
const digest = data => createHash('sha256').update(data).digest('hex');
const runner = digest(fs.readFileSync(__filename));
const validText = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 2000;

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
      default: throw Error('Unsupported check type: ' + check.type);
    }
  }
  ensure(plan.checks.some(check => check.required && check.type === 'diff'), 'A required diff check is missing.');
  const files = changedFiles(root, plan.base, plan.revision);
  if (files.some(file => !/\.md$/i.test(file)))
    ensure(plan.checks.some(check => check.required && check.type !== 'diff'), 'A non-documentation change needs a required runtime or tooling test.');
  const known = plan.knownFailures ?? [];
  ensure(Array.isArray(known) && known.every(item => ID.test(item?.id || '') && validText(item.detail) &&
    (item.check == null || plan.checks.some(check => check.id === item.check && check.required))) &&
    unique(known.map(item => item.id)), 'Known failures need distinct IDs and an optional required resolution check.');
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
function browserOutcome(report, check) {
  const completed = [];
  const attachments = [];
  function visit(suite) {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        if (test.projectName !== check.profile) continue;
        const result = test.results?.[0];
        completed.push({
          title: spec.title,
          file: 'game/test/browser/' + spec.file.replaceAll('\\', '/'),
          status: test.results?.length === 1 ? result.status : 'incomplete',
        });
        for (const attached of result?.attachments || [])
          if (attached.path) attachments.push(artifact(attached.path));
      }
    }
    for (const child of suite.suites || []) visit(child);
  }
  for (const suite of report.suites || []) visit(suite);
  const key = item => item.file + '\0' + item.title;
  const expected = check.cases.map(key).sort();
  const actual = completed.map(key).sort();
  if (report.errors?.length || completed.some(item => ['failed', 'timedOut'].includes(item.status)))
    return { status: 'failed', completed, attachments };
  if (completed.some(item => item.status === 'skipped')) return { status: 'skipped', completed, attachments };
  if (JSON.stringify(expected) !== JSON.stringify(actual) || completed.some(item => item.status !== 'passed'))
    return { status: 'incomplete', completed, attachments, detail: 'Required browser case identities or passing outcomes did not match.' };
  return { status: 'passed', completed, attachments };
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
      const declared = new Set((plan.knownFailures || []).map(item => item.id));
      for (const failure of previous.plan.knownFailures || [])
        ensure(declared.has(failure.id), 'Carry forward the recorded failure and name its resolution check: ' + failure.id);
      const carried = new Map(plan.checks.map(check => [check.id, check]));
      for (const result of previous.results.filter(result => result.status === 'failed')) {
        const check = carried.get(result.id);
        const original = previous.plan.checks.find(candidate => candidate.id === result.id);
        ensure(check && JSON.stringify(check) === JSON.stringify(original),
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
        result = execute(root, plan, check, folder);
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
function requireEvidence(kind, revision, base, { cwd = process.cwd(), expectedSeal } = {}) {
  const { root, store } = context(cwd);
  const file = receiptPath(store, kind, revision, base);
  ensure(fs.existsSync(file), 'Required ' + kind + ' evidence is missing for ' + revision);
  const { data, seal } = readSealed(file, store);
  ensure(!expectedSeal || expectedSeal === seal, 'Evidence changed. Review and register the current receipt.');
  ensure(data.version === VERSION && data.runner === runner, 'Evidence runner changed. Verify this revision again.');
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

module.exports = { runEvidence, requireEvidence, readJson, browserOutcome };
