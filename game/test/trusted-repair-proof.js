'use strict';

const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const repository = 'caseyschindler123/Brasswake';
const controlBranch = 'brasswake-release-control/fixture-reuse-v1';
const comparisonWorkflow = 'test-repair-compare.yml';
const sha = /^[0-9a-f]{40}$/;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const decimal = /^[1-9]\d*$/;
const prefix = 'refs/heads/codex/verify/repair/';

function repairRequest(ref, source) {
  if (!ref?.startsWith(prefix)) return null;
  const fields = ref.slice(prefix.length).split('/');
  assert(fields.length === 3 && decimal.test(fields[0]) && decimal.test(fields[1]) &&
    sha.test(source) && fields[2] === source, 'Repair review must name the comparison run, attempt and exact candidate.');
  return {run: fields[0], attempt: fields[1], source};
}

function authenticateComparison(request, control, controlRef, run, workflow, artifacts) {
  assert(sha.test(control) && controlRef.name === controlBranch && controlRef.protected === true &&
    controlRef.commit?.sha === control, 'The independently configured protected verifier is unavailable or has moved.');
  assert(run.head_sha === control && run.path === '.github/workflows/' + comparisonWorkflow &&
    run.workflow_id === workflow.id && workflow.path === run.path && run.event === 'push' &&
    run.head_repository?.full_name === repository && run.status === 'completed' && run.conclusion === 'success' &&
    String(run.id) === request.run && String(run.run_attempt) === request.attempt,
  'The comparison must come from the configured control revision and its successful official attempt.');
  const parts = run.head_branch.split('/');
  assert(parts.length === 9 && parts[6] === 'review' && sha.test(parts[7]) && /^[0-9a-f]{64}$/.test(parts[8]) && parts[0] === 'codex' && parts[1] === 'test-repair-compare' &&
    decimal.test(parts[2]) && decimal.test(parts[3]) && sha.test(parts[4]) && parts[5] === request.source &&
    parts[4] !== request.source, 'Unexpected comparison ref or source pair.');
  const name = 'brasswake-test-repair-diagnostic-' + request.attempt;
  assert(artifacts.total_count === 1 && artifacts.artifacts?.length === 1, 'Expected one exact comparison artifact.');
  const [artifact] = artifacts.artifacts;
  assert(artifact.name === name && !artifact.expired && decimal.test(String(artifact.id)) &&
    /^sha256:[a-f0-9]{64}$/.test(artifact.digest) && artifact.size_in_bytes > 0 && artifact.size_in_bytes <= 16 * 1024 * 1024,
  'Missing, expired or invalid comparison artifact.');
  return { source:request.source, parent:parts[4], parentRun:parts[2], parentAttempt:parts[3],
    control, run:request.run, attempt:request.attempt, ref:run.head_branch, reviewCommit:parts[7], reviewSha256:parts[8],
    artifactId:String(artifact.id), artifactSha256:artifact.digest.slice(7), artifactBytes:artifact.size_in_bytes };
}

function authenticateParent(proof, run, workflow) {
  assert(String(run.id) === proof.parentRun && String(run.run_attempt) === proof.parentAttempt &&
    run.head_sha === proof.parent && run.head_repository?.full_name === repository &&
    run.event === 'push' && run.path === '.github/workflows/verify.yml' && workflow.id === run.workflow_id &&
    workflow.path === run.path && ['codex/verify/full/', 'codex/verify/final/'].some(branch => run.head_branch === branch + proof.parent) &&
    run.status === 'completed' && run.conclusion === 'failure',
  'The original complete full run or its latest attempt has changed.');
}

function api(endpoint, binary = false) {
  const data = execFileSync('gh', ['api', 'repos/' + repository + endpoint], {maxBuffer:20 * 1024 * 1024});
  return binary ? data : JSON.parse(data);
}

function comparisonArchive(proof, download = api) {
  const zip = download('/actions/artifacts/' + proof.artifactId + '/zip', true);
  assert(zip.length === proof.artifactBytes && sha256(zip) === proof.artifactSha256, 'Comparison archive digest mismatch.');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-repair-proof-'));
  const file = path.join(dir, 'report.zip');
  try {
    fs.writeFileSync(file, zip);
    const reader = process.platform === 'win32' ? 'tar.exe' : 'unzip';
    const listArgs = reader === 'tar.exe' ? ['-tf',file] : ['-Z1',file];
    const names = execFileSync(reader, listArgs, {encoding:'utf8', maxBuffer:65536}).trimEnd().split(/\r?\n/);
    const read = name => {
      assert(names.filter(entry => entry === name).length === 1, 'Missing or ambiguous comparison member: ' + name);
      const args = reader === 'tar.exe' ? ['-xOf',file,name] : ['-p',file,name];
      return execFileSync(reader, args, {maxBuffer:16 * 1024 * 1024});
    };
    return { report:read('comparison.json'), provenance:read('case-provenance.json') };
  } finally {
    fs.rmSync(file, {force:true});
    fs.rmdirSync(dir);
  }
}

function locate(request, control, read = api) {
  assert(sha.test(control), 'Configure the reviewed external control revision before using repair evidence.');
  const run = read('/actions/runs/' + request.run);
  const branch = read('/branches/' + encodeURIComponent(controlBranch));
  const workflow = read('/actions/workflows/' + comparisonWorkflow);
  const artifacts = read('/actions/runs/' + request.run + '/artifacts?name=brasswake-test-repair-diagnostic-' + request.attempt + '&per_page=2');
  const proof = authenticateComparison(request, control, branch, run, workflow, artifacts);
  authenticateParent(proof, read('/actions/runs/' + proof.parentRun), read('/actions/workflows/verify.yml'));
  return proof;
}

const digest = /^[0-9a-f]{64}$/;

function validateRepairBinding(repair, request, baseline, archive, packageDigest) {
  assert(repair?.schema === 1 && repair.source === request.source && repair.run === request.run &&
    repair.attempt === request.attempt && sha.test(repair.parent) && repair.parent !== request.source &&
    sha.test(repair.control) && sha.test(baseline) && repair.baseline === baseline &&
    digest.test(archive) && repair.archiveSha256 === archive && digest.test(packageDigest) &&
    repair.packageSha256 === packageDigest, 'Repair evidence does not belong to this source, package or live baseline.');
  assert(decimal.test(repair.parentRun) && decimal.test(repair.parentAttempt) && decimal.test(repair.artifactId) &&
    Number.isSafeInteger(repair.artifactBytes) && repair.artifactBytes > 0 &&
    sha.test(repair.reviewCommit) && digest.test(repair.reviewSha256) &&
    repair.ref === ['codex','test-repair-compare',repair.parentRun,repair.parentAttempt,repair.parent,repair.source,
      'review',repair.reviewCommit,repair.reviewSha256].join('/') &&
    [repair.comparisonSha256,repair.provenanceSha256,repair.artifactSha256].every(value => digest.test(value)),
  'Repair evidence is missing its original observations or comparison identity.');
  const counts = repair.countsByOrigin;
  assert([counts?.parent,counts?.successor].every(count => Number.isSafeInteger(count) && count > 0) &&
    counts.unobserved === 0 && Object.values(repair.originalFailedCaseIds || {}).flat().length > 0,
  'Repair comparison must account for both earlier and fresh evidence.');
  return repair;
}

function bindComparison({proof, summary, report, provenance}, {request, baseline, archive, packageDigest}) {
  assert(summary.harness === proof.control && summary.parentSource === proof.parent &&
    summary.successorSource === request.source && summary.parentRun.run === proof.parentRun &&
    summary.parentRun.attempt === proof.parentAttempt && summary.comparisonRun.run === proof.run &&
    summary.comparisonRun.attempt === proof.attempt && summary.comparisonRun.ref === 'refs/heads/' + proof.ref &&
    summary.caseProvenance.sha256 === sha256(provenance), 'Authenticated run and comparison evidence disagree.');
  // Only the trusted workflow may issue this admission after its real negative control and complete suite pass.
  assert(summary.admission === 'reviewed-fixture-reuse-verified', 'This comparison is diagnostic only.');
  return validateRepairBinding({schema:1, ...proof, comparisonSha256:sha256(report),
    provenanceSha256:summary.caseProvenance.sha256, baseline:summary.publishedBaseline,
    archiveSha256:summary.successorPackage.archiveSha256,
    packageSha256:sha256(JSON.stringify(summary.successorPackage.identity)),
    countsByOrigin:summary.countsByOrigin, originalFailedCaseIds:summary.originalFailedCaseIds},
  request,baseline,archive,packageDigest);
}

function verifyTrustedRepair(options) {
  const {request, control, output} = options;
  const proof = locate(request,control);
  const commit = api('/git/commits/' + request.source);
  assert(commit.sha === request.source && commit.parents?.length === 1 && commit.parents[0].sha === proof.parent,
    'The compared source is not the sole direct child of the failed full revision.');
  const {report, provenance} = comparisonArchive(proof);
  const {publicationSummary} = require('./test-repair-projection');
  const summary = publicationSummary(JSON.parse(report),provenance);
  const repair = bindComparison({proof,summary,report,provenance}, options);
  if (output) {
    fs.writeFileSync(path.join(output, 'repair-comparison.json'),report);
    fs.writeFileSync(path.join(output, 'case-provenance.json'),provenance);
  }
  return repair;
}

module.exports = { repairRequest, authenticateComparison, authenticateParent, comparisonArchive, locate,
  bindComparison, validateRepairBinding, verifyTrustedRepair, controlBranch, repository, sha256 };
