'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { encodeSelection } = require('./selection-transport');
const { baselineHealth } = require('./baseline-health');
const { selectedMatrix } = require('./ci-verify');
const { hostedManifest } = require('./release-verification');
const { validSelection } = require('./ui-suites');
const { isSHA, publishedSource, publicationDecision } = require('./deployment-baseline');

const sha256 = value => createHash('sha256').update(value).digest('hex');
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const isId = value => typeof value === 'string' && /^[1-9][0-9]*$/.test(value);
const repairPrefix = 'refs/heads/codex/verify/repair';
const controlBranch = 'brasswake-release-control/fixture-reuse-v1';
const controlFolder = 'work/promotion/control';
const loadRepairProof = () => require('./trusted-repair-proof');

function requireCondition(condition, message) {
  if (!condition) throw new Error(message);
}

function validateRequest(env) {
  const source = env.APPROVED_SOURCE;
  const runId = env.VERIFICATION_RUN;
  const runAttempt = env.VERIFICATION_ATTEMPT;
  requireCondition(env.GITHUB_EVENT_NAME === 'workflow_dispatch' && env.GITHUB_REF === 'refs/heads/main',
    'Publication requires an explicit dispatch on main.');
  requireCondition(env.GITHUB_REPOSITORY === 'caseyschindler123/Brasswake' &&
    env.GITHUB_REPOSITORY_OWNER === env.GITHUB_REPOSITORY.split('/')[0] &&
    env.GITHUB_ACTOR === env.GITHUB_REPOSITORY_OWNER && env.GITHUB_TRIGGERING_ACTOR === env.GITHUB_REPOSITORY_OWNER,
    'Only the repository owner can authorize or rerun publication.');
  requireCondition(isSHA(source) && source === env.GITHUB_SHA && isId(runId) && isId(runAttempt),
    'Supply the exact reviewed main SHA, verification run and attempt.');
  const archiveSha256 = env.APPROVED_ARCHIVE_SHA256;
  requireCondition(isDigest(archiveSha256), 'Approval must name the verified archive digest.');
  const comparison = env.APPROVED_REPAIR_COMPARISON_SHA256;
  requireCondition(comparison === undefined || comparison === '' || isDigest(comparison),
    'The approved repair comparison must be a SHA-256 digest.');
  return { source, runId, runAttempt, archiveSha256, repository: env.GITHUB_REPOSITORY,
    ...(comparison ? { repairComparisonSha256: comparison } : {}) };
}

function validateRun(run, request, workflowId) {
  requireCondition(String(run.id) === request.runId && String(run.run_attempt) === request.runAttempt &&
    run.workflow_id === workflowId && run.path === '.github/workflows/verify.yml' &&
    run.head_sha === request.source && run.event === 'push' &&
    run.head_repository?.full_name === request.repository && run.head_branch?.startsWith('codex/verify/') &&
    run.status === 'completed' && run.conclusion === 'success',
    'Expected a successful final verification of the approved source and attempt in this repository.');
}

function selectArtifact(response, name, id) {
  const artifacts = response.artifacts;
  requireCondition(response.total_count === 1 && Array.isArray(artifacts) && artifacts.length === 1,
    'Expected one retained artifact named ' + name + '.');
  const artifact = artifacts[0];
  requireCondition(artifact.name === name && !artifact.expired && isId(String(artifact.id)) &&
    (!id || String(artifact.id) === id), 'Artifact identity or availability changed: ' + name);
  return String(artifact.id);
}

function repairContext(run, request, load = loadRepairProof) {
  const ref = 'refs/heads/' + run.head_branch;
  const repairRef = ref === repairPrefix || ref.startsWith(repairPrefix + '/');
  if (!repairRef) {
    requireCondition(!request.repairComparisonSha256, 'Ordinary publication does not accept a repair comparison.');
    return null;
  }
  requireCondition(isDigest(request.repairComparisonSha256), 'Repair publication requires the approved comparison digest.');
  const repair = load().repairRequest(ref, request.source);
  requireCondition(repair?.source === request.source && isId(repair.run) && isId(repair.attempt),
    'Invalid strict repair verification ref.');
  return repair;
}

function validateReceipt(receipt, request, run, selectionBytes, load = loadRepairProof) {
  const repair = repairContext(run, request, load);
  const selection = JSON.parse(selectionBytes);
  requireCondition(receipt.schemaVersion === (repair ? 2 : 1) && receipt.status === 'verified-only' && receipt.purpose === 'final' &&
    receipt.candidate === request.source && String(receipt.runId) === request.runId &&
    String(receipt.runAttempt) === request.runAttempt && receipt.ref === 'refs/heads/' + run.head_branch,
    'The verification receipt does not belong to this approved final run.');
  requireCondition(isSHA(receipt.publishedBase), 'The verification did not establish a live publication baseline.');
  requireCondition(selection.schema === 1 && selection.source === request.source && selection.ref === receipt.ref &&
    selection.purpose === 'final' && selection.run === request.runId && selection.rollback === receipt.rollback &&
    selection.base === receipt.coverageBase && selection.publishedBase === receipt.publishedBase &&
    sha256(selectionBytes) === receipt.planSha256 && JSON.stringify(selection.plan) === JSON.stringify(receipt.plan),
    'Verification selection bytes or context differ from the receipt.');
  requireCondition(validSelection(receipt.plan) && receipt.plan.candidate === request.source &&
    receipt.plan.impactVersion === 1 && receipt.plan.severity === receipt.severity &&
    receipt.plan.base === (receipt.coverageBase || request.source), 'The verified impact plan is inconsistent.');
  requireCondition(receipt.tier === receipt.plan.tier && receipt.plan.ui && receipt.plan.core &&
    (receipt.tier === 'full' || receipt.coverageBase === receipt.publishedBase),
    'Expected full coverage or a selective plan measured from the current publication.');
  requireCondition(selection.fullShards === receipt.fullShards &&
    (!(repair || receipt.rollback) || [undefined, 4].includes(selection.fullShards)),
  'Verification matrix differs from the selected or permitted shard count.');
  const expectedJobs = repair ? ['core'] :
    ['core', ...selectedMatrix(receipt.plan, selection.fullShards).map(job => job.key)].sort();
  requireCondition(Array.isArray(receipt.jobs) && JSON.stringify(receipt.jobs) === JSON.stringify(expectedJobs),
    'Missing, duplicate or unexpected job in the final approval receipt.');
  const pkg = receipt.package;
  requireCondition(pkg?.commit === request.source && [pkg.archiveSha256, pkg.htmlSha256, pkg.manifestSha256,
    pkg.workerSha256, receipt.packageSha256].every(isDigest) && isId(String(receipt.packageArtifactId)),
    'Missing candidate package identity.');
  requireCondition(pkg.archiveSha256 === request.archiveSha256, 'Approved archive digest differs from verification.');
  if (repair) {
    requireCondition(receipt.tier === 'full' && receipt.severity === 'major' && !receipt.rollback &&
      selection.full === true && receipt.coverageBase === receipt.publishedBase &&
      receipt.repair?.comparisonSha256 === request.repairComparisonSha256,
      'Repair approval requires an exact full comparison digest and live baseline.');
    load().validateRepairBinding(receipt.repair, repair, receipt.publishedBase, pkg.archiveSha256, receipt.packageSha256);
  }
  return pkg;
}

async function confirmRepairProof(receipt, request, run, control, proof, load = loadRepairProof) {
  const repair = repairContext(run, request, load);
  requireCondition(repair && isSHA(control) && receipt.repair?.control === control,
    'The repair receipt does not use the approved protected control checkout.');
  const independentlyVerified = await proof.verifyTrustedRepair({ request: repair, control,
    baseline: receipt.publishedBase, archive: receipt.package.archiveSha256, packageDigest: receipt.packageSha256 });
  requireCondition(independentlyVerified?.comparisonSha256 === request.repairComparisonSha256 &&
    isDeepStrictEqual(independentlyVerified, receipt.repair),
    'The independent repair comparison or exact case provenance differs from the approved receipt.');
}

async function protectedControl(api, pin, receipt) {
  requireCondition(isSHA(pin) && receipt.repair?.control === pin && pin !== receipt.candidate,
    'Schema 2 publication requires the repository-approved independent BW_REPAIR_CONTROL_SHA.');
  const branch = await api('/branches/' + encodeURIComponent(controlBranch));
  requireCondition(branch.name === controlBranch && branch.protected === true && branch.commit?.sha === pin,
    'The configured repair control must be the exact head of the independently protected control branch.');
  return pin;
}

function loadIndependentProof(folder, pinned) {
  requireCondition(isSHA(pinned), 'An exact protected control SHA is required.');
  const root = fs.realpathSync.native(folder);
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  requireCondition(root !== fs.realpathSync.native(process.cwd()) &&
    fs.realpathSync.native(git('rev-parse', '--show-toplevel')) === root &&
    git('rev-parse', 'HEAD') === pinned && git('status', '--porcelain', '--untracked-files=all') === '',
    'The independent control checkout is not clean or is on a different SHA.');
  const file = 'game/test/trusted-repair-proof.js';
  const script = path.join(root, file);
  requireCondition(git('ls-files', '--error-unmatch', '--', file) === file && fs.lstatSync(script).isFile() &&
    fs.realpathSync.native(script) === script,
    'The protected checkout does not contain a tracked repair verifier.');
  return require(script);
}

function checkPublicationContent(live, manifest, pkg) {
  const keys = ['htmlSha256', 'manifestSha256', 'workerSha256'];
  requireCondition(manifest.htmlSha256 === live.htmlSha256 && keys.every(key => isDigest(manifest[key])),
    'Could not establish the current live game contents.');
  const identical = keys.every(key => manifest[key] === pkg[key]);
  requireCondition(live.commit === pkg.commit ? identical : !identical,
    live.commit === pkg.commit ? 'The already published game differs from the approved package.' :
      'The live game already has the same contents. Keep this revision as verification-only.');
}

async function verifyTar(file, receipt, packageReceipt) {
  const identity = packageReceipt.package;
  requireCondition(packageReceipt.run === receipt.runId && identity?.commit === receipt.candidate && packageReceipt.planSha256 === receipt.planSha256 &&
    packageReceipt.archiveSha256 === receipt.package.archiveSha256 && sha256(JSON.stringify(identity)) === receipt.packageSha256,
    'The build receipt does not match the gated package.');
  for (const key of ['commit', 'htmlSha256', 'manifestSha256', 'workerSha256', 'version', 'entries', 'bytes']) {
    requireCondition(identity[key] === receipt.package[key], 'Package identity differs at ' + key);
  }
  const digest = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) digest.update(chunk);
  requireCondition(digest.digest('hex') === receipt.package.archiveSha256,
    'Archive bytes differ from those exercised by the verification jobs.');
}

function checkBaseline(receipt,selected,health) {
  const {matches}=require('./superseded-nightly');
  const base=receipt.publishedBase;
  requireCondition(selected?.commit===base && health.commit===base &&
    ((selected.healthy===true && health.healthy===true) ||
      (matches(receipt.plan,selected) && matches(receipt.plan,health) &&
       isDeepStrictEqual(selected.publication,health.publication))),
    'Live baseline or nightly evidence changed. Run full candidate verification before publication.');
}

async function cli(action, env = process.env) {
  const req = validateRequest(env);
  const base = 'https://api.github.com/repos/' + req.repository;
  async function api(endpoint) {
    const response = await fetch(base + endpoint, { headers: { Authorization: 'Bearer ' + env.GH_TOKEN,
      Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(20000) });
    requireCondition(response.ok, 'GitHub evidence lookup failed (' + response.status + ') at ' + endpoint);
    return response.json();
  }
  const current = await api('/git/ref/heads/main');
  requireCondition(current.object?.sha === req.source, 'Main moved since approval. Reassess the release.');
  const [run, workflow] = await Promise.all([api('/actions/runs/' + req.runId), api('/actions/workflows/verify.yml')]);
  validateRun(run, req, workflow.id);
  const repair = repairContext(run, req);
  const artifact = async (name, id) => selectArtifact(await api('/actions/runs/' + req.runId +
    '/artifacts?name=' + name + '&per_page=2'), name, id);
  function output(name, value) {
    requireCondition(!/[\r\n]/.test(String(value)), 'Invalid workflow output.');
    fs.appendFileSync(env.GITHUB_OUTPUT, name + '=' + value + '\n');
  }
  const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
  if (action === 'locate') return output('receipt_id', await artifact('verified-candidate'));
  const receipt = read('work/promotion/receipt/verified-candidate.json');
  const pkg = validateReceipt(receipt, req, run, fs.readFileSync('work/promotion/receipt/selection.json'));
  if (action === 'select') {
    if (repair) output('control_sha', await protectedControl(api, env.BW_REPAIR_CONTROL_SHA, receipt));
    output('package_id', await artifact('verified-game-package', String(receipt.packageArtifactId)));
    output('published_base', receipt.publishedBase);
    output('full', receipt.severity === 'major' && receipt.plan.tier === 'full');
    output('html', pkg.htmlSha256);
    output('manifest', pkg.manifestSha256);
    output('worker', pkg.workerSha256);
    output('plan', encodeSelection(receipt.plan));
    return;
  }
  if (action === 'prepare') {
    const folder = 'work/promotion/package';
    const tar = path.join(folder, 'game.tar');
    await verifyTar(tar, receipt, read(path.join(folder, 'package-receipt.json')));
    if (repair) {
      const control = await protectedControl(api, env.BW_REPAIR_CONTROL_SHA, receipt);
      const proof = loadIndependentProof(controlFolder, control);
      await confirmRepairProof(receipt, req, run, control, proof);
      await protectedControl(api, control, receipt);
      const checkedMain = await api('/git/ref/heads/main');
      requireCondition(checkedMain.object?.sha === req.source, 'Main moved during the independent repair recheck.');
    }
    const live = await publishedSource();
    const publishing = publicationDecision(live.commit, req.source, receipt.publishedBase);
    if (publishing && receipt.plan.tier !== 'full') {
      const selected = read('work/promotion/receipt/selection.json').baselineHealth;
      const health = await baselineHealth(live.commit, api);
      checkBaseline(receipt,selected,health);
    }
    checkPublicationContent(live, await hostedManifest(live.commit), pkg);
    fs.mkdirSync('work/promotion/pages', { recursive: true });
    fs.renameSync(tar, 'work/promotion/pages/artifact.tar');
    return;
  }
  throw new Error('Expected locate, select or prepare.');
}

if (require.main === module) cli(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { checkBaseline, validateRequest, validateRun, selectArtifact, repairContext, validateReceipt, confirmRepairProof,
  protectedControl, loadIndependentProof, checkPublicationContent, verifyTar };
