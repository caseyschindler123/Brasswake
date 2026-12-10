'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { encodeSelection } = require('./selection-transport');
const { baselineHealth } = require('./baseline-health');
const { selectedMatrix } = require('./ci-verify');
const { hostedManifest } = require('./release-verification');
const { validSelection } = require('./ui-suites');
const { isSHA, publishedSource, publicationDecision } = require('./deployment-baseline');

const sha256 = value => createHash('sha256').update(value).digest('hex');
const isDigest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const isId = value => typeof value === 'string' && /^[1-9][0-9]*$/.test(value);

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
  return { source, runId, runAttempt, archiveSha256, repository: env.GITHUB_REPOSITORY };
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

function validateReceipt(receipt, request, run, selectionBytes) {
  const selection = JSON.parse(selectionBytes);
  requireCondition(receipt.schemaVersion === 1 && receipt.status === 'verified-only' && receipt.purpose === 'final' &&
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
  const expectedJobs = ['core', ...selectedMatrix(receipt.plan).map(job => job.key)].sort();
  requireCondition(Array.isArray(receipt.jobs) && JSON.stringify(receipt.jobs) === JSON.stringify(expectedJobs),
    'Missing, duplicate or unexpected job in the final approval receipt.');
  const pkg = receipt.package;
  requireCondition(pkg?.commit === request.source && [pkg.archiveSha256, pkg.htmlSha256, pkg.manifestSha256,
    pkg.workerSha256, receipt.packageSha256].every(isDigest) && isId(String(receipt.packageArtifactId)),
    'Missing candidate package identity.');
  requireCondition(pkg.archiveSha256 === request.archiveSha256, 'Approved archive digest differs from verification.');
  return pkg;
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
    const live = await publishedSource();
    const publishing = publicationDecision(live.commit, req.source, receipt.publishedBase);
    if (publishing && receipt.plan.tier !== 'full') {
      const selected = read('work/promotion/receipt/selection.json').baselineHealth;
      requireCondition(selected?.healthy === true && selected.commit === receipt.publishedBase,
        'Selective final receipt lacks accepted baseline evidence. Run full candidate verification.');
      const health = await baselineHealth(live.commit, api);
      requireCondition(health.healthy, health.reason + ' Run full candidate verification before publication.');
    }
    checkPublicationContent(live, await hostedManifest(live.commit), pkg);
    fs.mkdirSync('work/promotion/pages', { recursive: true });
    fs.renameSync(tar, 'work/promotion/pages/artifact.tar');
    return;
  }
  throw new Error('Expected locate, select or prepare.');
}

if (require.main === module) cli(process.argv[2]).catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { validateRequest, validateRun, selectArtifact, validateReceipt, checkPublicationContent, verifyTar };
