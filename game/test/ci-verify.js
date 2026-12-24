const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { verifyBrowserCoverage, verifyExecution } = require('./browser-execution');
const { mergeBrowserRetry, verifyOriginalFailure } = require('./browser-retry');
const { isAncestor, isSHA, publishedSource } = require('./deployment-baseline');
const { finalCoverage } = require('./baseline-health');
const { localManifest, trailer } = require('./release-verification');
const { encodeSelection } = require('./selection-transport');
const { PROFILES } = require('./scope-policy');
const { repairRequest, validateRepairBinding } = require('./trusted-repair-proof');
const { validSelection } = require('./ui-suites');
const { recommend, executedDigest, passedDigest, browserShardCount } = require('./deployment-policy');

const game = path.resolve(__dirname, '..');
const root = path.dirname(game);
const output = path.join(root, 'work', 'branch-verification');
const planPath = path.join(output, 'selection.json');
const artifactPath = path.join(output, 'artifact');
const dist = path.resolve(game, process.env.BW_DIST || 'dist');
const sha256 = data => createHash('sha256').update(data).digest('hex');
const isHash = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const getJSON = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
const runNumber = value => typeof value === 'string' && /^[1-9]\d*$/.test(value);

function writeJSON(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}
function setOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, name + '=' + value + '\n');
}
function execute(script, args = [], env = {}) {
  const result = spawnSync(process.execPath, [script, ...args], { cwd:game, stdio:'inherit',
    env: { ...process.env, ...env } });
  if (result.error) throw result.error;
  assert.equal(result.status, 0, script + ' did not pass.');
}
function workflowContext(env = process.env) {
  const { GITHUB_SHA:source, GITHUB_REF:ref, GITHUB_EVENT_NAME:event, GITHUB_RUN_ID:run,
    GITHUB_RUN_ATTEMPT:attempt } = env;
  const pr = event === 'pull_request' && /^refs\/pull\/[1-9]\d*\/merge$/.test(ref || '');
  const branch = ['push', 'workflow_dispatch'].includes(event) && /^refs\/heads\/codex\/verify\/.+/.test(ref || '');
  assert(isSHA(source) && (pr || branch) && runNumber(run) && runNumber(attempt),
    'Expected an exact verification branch or pull-request merge SHA.');
  const purpose = pr || ref.startsWith('refs/heads/codex/verify/probe/') ? 'diagnostic' : 'final';
  return { source, ref, run, attempt, purpose };
}
function validateImpact(plan, source, full) {
  assert(validSelection(plan) && plan.impactVersion === 1 &&
    ['minor', 'moderate', 'major'].includes(plan.severity) &&
    Array.isArray(plan.systems) && Array.isArray(plan.reasons) &&
    plan.release === false && plan.live === false &&
    (plan.mode == null || plan.mode === '') &&
    (plan.candidate == null || plan.candidate === source),
    'Expected a valid verification-only impact plan.');
  assert(!(full || plan.severity === 'major') || plan.tier === 'full',
    'Full verification requires the full legacy inventory.');
  return plan;
}
// A reviewed, exact-source repository setting may permit an expanded matrix.
// Freeze the result in selection.json. Later jobs and reruns must not reread it.
function fullShardCount(selection, capacity) {
  const { source, ref, plan, rollback } = selection;
  if (!capacity || rollback || repairRequest(ref, source)) return 4;
  if (plan.tier!=='full' && !(selection.purpose==='final' && plan.tier==='focused' &&
      plan.everyday && plan.ui && plan.core && plan.coreGroups?.includes('all') &&
      plan.severity==='moderate' && plan.candidate===source)) return 4;
  let review;
  try { review = JSON.parse(capacity); } catch { return 4; }
  return isSHA(source) && review?.source === source && review.reviewed === true && review.stable === true &&
    review.storageAndCostApproved === true && Number.isSafeInteger(review.quota) &&
    Number.isSafeInteger(review.reserved) && review.reserved >= 1 &&
    review.quota - review.reserved - 1 >= PROFILES.length * 6 &&
    Number.isFinite(review.queueMinutes) && review.queueMinutes >= 0 &&
    Number.isFinite(review.savingsMinutes) && review.savingsMinutes > review.queueMinutes ? 6 : 4;
}
function selectedMatrix(plan, fullShards = 4) {
  const count = browserShardCount(plan,fullShards);
  if (!plan.ui) return [];
  // Impact suites remain portable across all currently required engines.
  return PROFILES.flatMap(project => Array.from({ length:count }, (_, i) => ({
    key:project + '-' + (i + 1), project, browser:project.endsWith('webkit') ? 'webkit' : 'chromium',
    shard:(i + 1) + '/' + count,
  })));
}
function needsPackage(plan) {
  return plan.ui || plan.coreGroups.some(group => ['all','build','packaging'].includes(group));
}

async function finalPublishedBase(source, read = publishedSource, ancestor = isAncestor) {
  const { commit } = await read();
  assert(isSHA(commit) && (commit === source || ancestor(commit, source)),
    'Final verification requires the live revision to be an ancestor of the candidate.');
  return commit;
}

async function createSelection() {
  const context = workflowContext();
  const { source, ref } = context;
  assert.equal(git('rev-parse', 'HEAD'), source, 'Selector checkout differs from the workflow SHA.');
  const diagnostic = context.purpose === 'diagnostic';
  const rollback = trailer('Mode') === 'rollback';
  const requestedFull = process.env.BW_VERIFY_REQUEST === 'full' ||
    ref.startsWith('refs/heads/codex/verify/full/') || Boolean(repairRequest(ref, source)) || rollback;
  const publishedBase = diagnostic ? null : await finalPublishedBase(source);
  let base = null;
  let previous = diagnostic ? process.env.BW_PUSH_BASE : publishedBase;
  try {
    // First pushes have a zero before-SHA. A diagnostic can use the exact
    // first parent because its evidence cannot authorize publication.
    if (diagnostic && ref.startsWith('refs/heads/') && (!isSHA(previous) || /^0+$/.test(previous))) {
      const parents = git('show', '-s', '--format=%P', 'HEAD').split(' ');
      previous = parents.length === 1 ? parents[0] : null;
    }
    if (isSHA(previous) && previous !== source && isAncestor(previous, source)) base = previous;
  } catch (error) {
    console.log('Coverage baseline is unavailable: ' + error.message);
  }
  let { full, health } = await finalCoverage(base, diagnostic, requestedFull);
  if (health) console.log('Final coverage baseline: ' + health.reason);
  const args = ['test/impact-plan.js', '--base', base || source, '--head', source];
  if (full && !requestedFull && health?.failedRun && health.publication && health.commit===base) {
    const proposal = JSON.parse(execFileSync(process.execPath,args,{cwd:game,encoding:'utf8',maxBuffer:16*1024*1024}));
    if (require('./everyday').matchingRepair(proposal,health) ||
        require('./superseded-nightly').matches(proposal,health)) full=false;
  }
  if (full) args.push('--full');
  const plan = validateImpact(JSON.parse(execFileSync(process.execPath, args, {
    cwd:game, encoding:'utf8', maxBuffer:16 * 1024 * 1024,
  })), source, full);
  const selection = { schema:1, source, ref, run:context.run, base, publishedBase, full, rollback,
    purpose:context.purpose, baselineHealth:health, plan, route:recommend(plan) };
  if (plan.everyday) for (const reason of plan.reasons) console.log('Everyday: '+JSON.stringify(reason));
  selection.fullShards = fullShardCount(selection, process.env.BW_BROWSER_CAPACITY);
  writeJSON(planPath, selection);
  setOutput('plan_sha256', sha256(fs.readFileSync(planPath)));
  setOutput('build', needsPackage(plan));
  setOutput('ui', plan.ui);
  setOutput('rollback', rollback);
  setOutput('full', plan.tier === 'full');
  const include = repairRequest(ref, source) ? [] : selectedMatrix(plan, selection.fullShards);
  setOutput('matrix', JSON.stringify({ include:include.length ? include : [{ key:'none' }] }));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const summary = [
      '## Verification scope', '',
      'Testing path — ' + selection.route.path + '. Scope digest `' + selection.route.scopeDigest + '`.', '',
      '| Candidate | Risk | Browser suites | Browser jobs |', '| --- | --- | ---: | ---: |',
      '| `' + source.slice(0,12) + '` | ' + plan.severity + ' | ' + plan.suites.length + ' | ' + include.length + ' |',
      ...((plan.tier === 'full' || plan.everyday) && include.length ? [
        '', 'Browser shards per profile — ' + selection.fullShards +
          (selection.fullShards === 6 ? ' (reviewed capacity).' : ' (conservative default).'),
      ] : []),
      '', 'Comparison source: ' + (base ? '`' + base + '`' : 'unavailable; full inventory requested') + '.',
      'Selected game systems: ' + (plan.systems.join(', ') || 'none') + '.',
      'The bw-selection artifact records every changed path and selection reason.',
      'To inspect elapsed time and failures, run `node game/test/ci-metrics.js status ' + context.run + '`.', ''
    ];
    fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n'));
  }
  console.log(JSON.stringify({ source, base, purpose:selection.purpose, tier:plan.tier, severity:plan.severity,
    package:needsPackage(plan), browserJobs:include.map(job => job.key) }));
}
function loadSelection(context, env = process.env) {
  assert.equal(git('rev-parse', 'HEAD'), context.source, 'Job checkout differs from the workflow SHA.');
  const bytes = fs.readFileSync(planPath);
  assert(isHash(env.BW_PLAN_SHA256) && sha256(bytes) === env.BW_PLAN_SHA256, 'Verification plan digest differs.');
  const selection = JSON.parse(bytes);
  assert(selection.schema === 1 && selection.source === context.source && selection.ref === context.ref &&
    selection.run === context.run && typeof selection.full === 'boolean' &&
    (selection.full || isSHA(selection.base)) && (selection.publishedBase === null || isSHA(selection.publishedBase)) &&
    typeof selection.rollback === 'boolean' && selection.purpose === context.purpose,
    'Verification plan belongs to a different source or run.');
  if (selection.purpose === 'final' && selection.base)
    assert.equal(selection.base, selection.publishedBase, 'Final selection must cover the independently verified live delta.');
  if (selection.purpose === 'final' && selection.plan.tier !== 'full')
    assert((selection.baselineHealth?.healthy === true && selection.baselineHealth.commit === selection.base) ||
      require('./everyday').matchingRepair(selection.plan,selection.baselineHealth) ||
      require('./superseded-nightly').matches(selection.plan,selection.baselineHealth),
      'Selective final coverage requires hosted baseline acceptance.');
  validateImpact(selection.plan, context.source, selection.full);
  assert.deepEqual(selection.route, recommend(selection.plan), 'Inconsistent verification path.');
  assert.equal(selection.plan.base, selection.base || context.source, 'Selection coverage baseline differs.');
  return selection;
}

function verifyPackage(directory, exactSource) {
  assert(fs.lstatSync(directory).isDirectory(), 'Expected a regular package directory.');
  const actualFiles = new Set();
  function visit(relative = '') {
    for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes:true })) {
      const name = relative ? relative + '/' + entry.name : entry.name;
      if (entry.isDirectory()) visit(name);
      else {
        assert(entry.isFile() && !name.startsWith('__dev'), 'Unexpected package entry: ' + name);
        actualFiles.add(name);
      }
    }
  }
  visit();
  const identity = localManifest(directory, exactSource);
  const inventory = getJSON(path.join(directory, 'offline-manifest.json'));
  const expected = new Set(['release.json','service-worker.js','offline-manifest.json', ...inventory.files.map(f => f.url)]);
  assert.deepEqual(actualFiles, expected, 'Package includes files outside the offline inventory.');
  const html = fs.readFileSync(path.join(directory, 'index.html'), 'utf8');
  assert(!/\/__dev(?:\/|['"])/.test(html), 'Test harness was packaged into the public HTML.');
  return { ...identity, entries:inventory.files.length, bytes:inventory.bytes };
}

function checkBuilt(context, selection, env = process.env) {
  if (!needsPackage(selection.plan)) return null;
  const packageReceipt = getJSON(path.join(artifactPath, 'package-receipt.json'));
  const actual = verifyPackage(dist, context.source);
  assert(isHash(env.BW_PACKAGE_SHA256) && sha256(JSON.stringify(actual)) === env.BW_PACKAGE_SHA256 &&
    packageReceipt.planSha256 === env.BW_PLAN_SHA256 && packageReceipt.run === context.run &&
    isHash(env.BW_ARCHIVE_SHA256) && packageReceipt.archiveSha256 === env.BW_ARCHIVE_SHA256,
    'Package is stale or does not match the selected source and digests.');
  assert.deepEqual(packageReceipt.package, actual);
  return actual;
}
function checkReceipt(key, context, packageIdentity, result = 'passed') {
  return {
    schema:1, key, commit:context.source, run:context.run, attempt:context.attempt, result,
    planSha256:process.env.BW_PLAN_SHA256,
    packageSha256:packageIdentity ? sha256(JSON.stringify(packageIdentity)) : null,
    archiveSha256:packageIdentity ? process.env.BW_ARCHIVE_SHA256 : null,
  };
}
function writeCheck(key, context, packageIdentity, result, browser, browserRetry) {
  writeJSON(path.join(output, 'result.json'), {
    ...checkReceipt(key, context, packageIdentity, result),
    ...(browser ? { browser } : {}),
    ...(browserRetry ? { browserRetry } : {}),
  });
}
function verifyResults({ context, selection, scope, core, packageJob, browser, packageSha256, archiveSha256, planSha256, evidence, repair }) {
  const { plan } = selection;
  const request = repairRequest(context.ref, context.source);
  if (request) {
    assert(plan.tier === 'full' && plan.ui && plan.core && selection.purpose === 'final' && !selection.rollback,
      'A repair comparison must reconcile the full forward release plan.');
    validateRepairBinding(repair, request, selection.publishedBase, archiveSha256, packageSha256);
  } else assert(!repair, 'An ordinary verification cannot substitute earlier evidence.');
  const built = needsPackage(plan);
  assert(scope === 'success' && core === 'success' && packageJob === (built ? 'success' : 'skipped') &&
    browser === (plan.ui && !request ? 'success' : 'skipped'), 'A selected verification job did not pass.');
  assert(isHash(planSha256) && (built ? isHash(packageSha256) && isHash(archiveSha256) : !packageSha256 && !archiveSha256), 'Wrong package or plan identity.');
  assert(!(request || selection.rollback) || [undefined, 4].includes(selection.fullShards),
    'Rollback and protected comparison require the historical matrix.');
  const matrix = request ? [] : selectedMatrix(plan, selection.fullShards);
  const keys = ['core', ...matrix.map(job => job.key)].sort();
  assert.deepEqual(Object.keys(evidence).sort(), keys, 'Missing or extra selected job evidence.');
  for (const key of keys) {
    const receipt = evidence[key];
    assert(receipt.schema === 1 && receipt.key === key && receipt.commit === context.source &&
      receipt.run === context.run && runNumber(receipt.attempt) && Number(receipt.attempt) <= Number(context.attempt) &&
      receipt.result === 'passed' && receipt.planSha256 === planSha256 &&
      receipt.packageSha256 === (built ? packageSha256 : null) &&
      receipt.archiveSha256 === (built ? archiveSha256 : null), 'Mismatched evidence for ' + key);
  }
  for (const job of matrix) {
    const check = evidence[job.key];
    if (check.browserRetry) {
      const { initial, replay } = check.browserRetry;
      assert.deepEqual(check.browser, mergeBrowserRetry(initial, replay, check, job),
        'Combined browser outcomes differ from the verified retry for ' + job.key + '.');
    }
  }
  if (!request) verifyBrowserCoverage(matrix, evidence);
  return keys;
}
function collectEvidence() {
  const directory = path.join(output, 'results');
  return Object.fromEntries(fs.readdirSync(directory).map(name => {
    assert(name.startsWith('bw-check-'), 'Unexpected verification receipt path.');
    return [name.slice(9), getJSON(path.join(directory, name, 'result.json'))];
  }));
}
function finish(context, selection) {
  const request = repairRequest(context.ref, context.source);
  let repair;
  if (request) {
    const control = process.env.BW_REPAIR_CONTROL_SHA;
    const directory = path.join(root,'trusted-repair-control');
    assert(isSHA(control) && git('-C',directory,'rev-parse','HEAD') === control,
      'The independent repair verifier checkout does not match its configured revision.');
    const authoritative = require(path.join(directory,'game/test/trusted-repair-proof'));
    repair = authoritative.verifyTrustedRepair({request, control, baseline:selection.publishedBase,
      archive:process.env.BW_ARCHIVE_SHA256, packageDigest:process.env.BW_PACKAGE_SHA256, output});
  }
  const evidence = collectEvidence();
  const jobs = verifyResults({ context, selection, scope:process.env.BW_SCOPE_RESULT,
    core:process.env.BW_CORE_RESULT, packageJob:process.env.BW_PACKAGE_RESULT, browser:process.env.BW_BROWSER_RESULT,
    packageSha256:process.env.BW_PACKAGE_SHA256, archiveSha256:process.env.BW_ARCHIVE_SHA256,
    planSha256:process.env.BW_PLAN_SHA256, evidence, repair });
  const artifact = needsPackage(selection.plan) ? JSON.parse(process.env.BW_PACKAGE_RECEIPT) : null;
  if (artifact) {
    assert(artifact.package.commit === context.source && artifact.run === context.run &&
      artifact.planSha256 === process.env.BW_PLAN_SHA256 &&
      sha256(JSON.stringify(artifact.package)) === process.env.BW_PACKAGE_SHA256 && artifact.archiveSha256 === process.env.BW_ARCHIVE_SHA256 &&
      runNumber(process.env.BW_PACKAGE_ARTIFACT_ID),
      'Aggregate received inconsistent package evidence.');
  }
  const plan = selection.plan;
  const receipt = { schemaVersion:repair ? 2 : 1, ...(repair ? {repair} : {}), status:'verified-only', candidate:context.source, ref:context.ref,
    runId:context.run, runAttempt:context.attempt, purpose:selection.purpose,
    coverageBase:selection.base, publishedBase:selection.publishedBase,
    tier:plan.tier, severity:plan.severity, rollback:selection.rollback, planSha256:process.env.BW_PLAN_SHA256,
    ...(repair ? {} : {inventoryDigest:executedDigest(evidence)}),
    ...(!repair && plan.ui && plan.tier==='full' ? {requiredPassDigest:passedDigest(evidence)} : {}),
    plan, packageSha256:process.env.BW_PACKAGE_SHA256 || null,
    packageArtifactId:process.env.BW_PACKAGE_ARTIFACT_ID || null,
    package:artifact ? { ...artifact.package, archiveSha256:artifact.archiveSha256 } : null, jobs,
    fullShards:selection.fullShards };
  writeJSON(path.join(output, 'verified-candidate.json'), receipt);
  setOutput('evidence_name', selection.purpose === 'final' ? 'verified-candidate' : 'diagnostic-verification');
  console.log(JSON.stringify({ candidate:receipt.candidate, purpose:receipt.purpose, tier:receipt.tier, jobs }));
}

async function main(action, jobKey) {
  if (action === 'select') return createSelection();
  const context = workflowContext();
  const selection = loadSelection(context);
  if (context.purpose === 'final' && Number(context.attempt)>2)
    throw Error('One same-source replay exhausted. Diagnose and repair before submitting a successor.');
  if (action === 'package') {
    assert(needsPackage(selection.plan), 'The plan does not select a package.');
    const identity = verifyPackage(dist, context.source);
    // The caller calculates the tar digest after the sole build.
    assert(isHash(process.env.BW_ARCHIVE_SHA256), 'Expected the package archive digest.');
    const receipt = { package:identity, run:context.run,
      planSha256:process.env.BW_PLAN_SHA256, archiveSha256:process.env.BW_ARCHIVE_SHA256 };
    writeJSON(path.join(artifactPath, 'package-receipt.json'), receipt);
    setOutput('package_receipt', JSON.stringify(receipt));
    setOutput('package_sha256', sha256(JSON.stringify(identity)));
    setOutput('archive_sha256', process.env.BW_ARCHIVE_SHA256);
  } else if (action === 'history') {
    require('./ci-setup').prepareHistory(selection.plan.coreGroups);
  } else if (action === 'core') {
    const identity = checkBuilt(context, selection);
    execute('test/verify.js', ['--defer-ui','--use-selection', ...(identity ? ['--prepared-build'] : [])],
      { BW_SELECTION:encodeSelection(selection.plan) });
    if (selection.rollback) execute('test/rollback-verification.js', ['--prepared-build']);
    writeCheck('core', context, identity);
  } else if (action === 'browser') {
    const job = selectedMatrix(selection.plan, selection.fullShards).find(candidate => candidate.key === jobKey);
    assert(job, 'Browser shard is outside this plan.');
    writeCheck(job.key, context, null, 'failed');
    const identity = checkBuilt(context, selection);
    const plan = selection.plan;
    const receiptPath = path.join(output, 'browser-execution.json');
    const replayPath = receiptPath + '.retry.json';
    const initialPath = path.join(output, 'browser-initial', 'result.json');
    const current = checkReceipt(job.key, context, identity);
    fs.rmSync(receiptPath, { force:true });
    fs.rmSync(replayPath, { force:true });
    let initial;
    if (Number(context.attempt) > 1 && process.env.BW_BROWSER_INITIAL_VERIFIED === 'true' && fs.existsSync(initialPath)) {
      try {
        const original = getJSON(initialPath);
        verifyOriginalFailure(original, current, job);
        initial = original;
      } catch (error) {
        console.log('Original browser evidence is ineligible. Running the complete shard. %s', error.message);
      }
    }
    try {
      execute('test/browser-runtime.js', ['test/browser-shard.js', job.project, job.shard, '--receipt', receiptPath], {
        BW_UI_WORKERS:'1', BW_UI_SUITES:JSON.stringify(plan.suites), BW_SCENES:JSON.stringify(plan.scenes),
        BW_SCENE_PROFILES:JSON.stringify(plan.sceneProfiles), BW_UI_SESSION_PROFILE:'',
          BW_EVERYDAY:plan.everyday ? JSON.stringify(plan.everyday) : '',
          BW_BROWSER_RETRY_INPUT:initial ? initialPath : '',
      });
      const retry = initial && fs.existsSync(replayPath) ? { initial, replay: getJSON(replayPath) } : undefined;
      const receipt = retry ? mergeBrowserRetry(retry.initial, retry.replay, current, job) : getJSON(receiptPath);
      verifyExecution(receipt, job);
      writeCheck(job.key, context, identity, 'passed', receipt, retry);
    } catch (error) {
      try {
        const receipt = fs.existsSync(receiptPath) ? getJSON(receiptPath) : undefined;
        const retry = initial && fs.existsSync(replayPath) ? { initial, replay: getJSON(replayPath) } : undefined;
        writeCheck(job.key, context, identity, 'failed', receipt, retry);
      } catch (receiptError) {
        console.error('Could not retain the browser execution receipt:', receiptError.message);
      }
      throw error;
    }
  } else if (action === 'finish') finish(context, selection);
  else throw Error('Expected select, package, history, core, browser or finish.');
}

if (require.main === module) main(...process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = { finalPublishedBase, fullShardCount, needsPackage, selectedMatrix, validateImpact, verifyPackage, verifyResults, workflowContext };
