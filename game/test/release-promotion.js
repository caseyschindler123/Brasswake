// Validation and publication use separate GitHub runs. Keep this contract in
// sync with verify.yml and publish-approved.yml; a review push never updates main.
const REVIEW = 'codex/verify/';
const VERIFICATION = 'verify.yml';
const PUBLICATION = 'publish-approved.yml';
const SHA = /^[a-f0-9]{40}$/;
const NUMBER = /^[1-9]\d*$/;
const HASH = /^[a-f0-9]{64}$/;

function assert(condition, message) {
  if (!condition) throw Error(message);
}
function reviewBranch(sha, full = false) {
  assert(SHA.test(sha), 'Use an exact review revision.');
  return REVIEW + (full ? 'full/' : 'final/') + sha;
}

function repairReviewBranch(source, run, attempt) {
  assert(SHA.test(source || '') && NUMBER.test(run || '') && NUMBER.test(attempt || ''),
    'Use the exact child SHA, comparison run ID and attempt for --repair-proof.');
  return REVIEW + 'repair/' + run + '/' + attempt + '/' + source;
}

function parseRepairReviewBranch(branch) {
  const match = /^codex\/verify\/repair\/([1-9]\d*)\/([1-9]\d*)\/([a-f0-9]{40})$/.exec(branch || '');
  return match ? { run: match[1], attempt: match[2], source: match[3] } : null;
}

function reviewRefHead(output, branch) {
  if (!output) return '';
  const [head, ref, extra] = output.split('\t');
  assert(SHA.test(head) && ref === 'refs/heads/' + branch && extra === undefined,
    'Unexpected ref returned for this exact review branch.');
  return head;
}

function requiredRun(run, workflow, revision, branch) {
  const event = workflow === VERIFICATION ? 'push' : 'workflow_dispatch';
  assert(run && run.path === '.github/workflows/' + workflow && run.head_sha === revision &&
    run.head_branch === branch && run.event === event &&
    run.status === 'completed' && run.conclusion === 'success' && NUMBER.test(String(run.run_attempt)),
  'Require a successful ' + workflow + ' run for this exact revision and branch.');
  return run;
}
function artifactFor(artifacts, id, name) {
  assert(NUMBER.test(String(id)), 'Use the exact numeric artifact ID.');
  const artifact = artifacts.find(entry => String(entry.id) === String(id));
  assert(artifact && artifact.name === name && !artifact.expired && artifact.size_in_bytes > 0 &&
    typeof artifact.digest === 'string' && /^sha256:[a-f0-9]{64}$/.test(artifact.digest),
  'Missing, expired or unverified ' + name + ' artifact on that exact run.');
  return artifact;
}
function approval(value) {
  const allowed = /^(?:https:\/\/(?:chatgpt\.com|chat\.openai\.com)\/[^\s]+|codex:\/\/threads\/[0-9a-f-]{36})$/i;
  assert(typeof value === 'string' && value.length <= 260 && allowed.test(value),
    'Provide the conversation link containing Casey’s explicit approval for this revision.');
  return value;
}
function pendingHash(value) {
  assert(HASH.test(value || ''), 'Expected a SHA-256 digest.');
  return value;
}
function verificationReceipt(receipt, batch, run) {
  const {repairRequest, validateRepairBinding} = require('./trusted-repair-proof');
  const request = repairRequest('refs/heads/' + run.head_branch, batch.candidate);
  assert(receipt?.schemaVersion === (request ? 2 : 1) && receipt.status === 'verified-only' &&
    receipt.purpose === 'final' && receipt.candidate === batch.candidate &&
    String(receipt.runId) === String(run.id) && String(receipt.runAttempt) === String(run.run_attempt) &&
    receipt.ref === 'refs/heads/' + run.head_branch && receipt.plan?.candidate === batch.candidate &&
    receipt.coverageBase === batch.live && receipt.publishedBase === batch.live,
  'Verification receipt does not match the frozen candidate, run, attempt and baseline.');
  if (request) {
    assert(receipt.tier === 'full' && !receipt.rollback && JSON.stringify(receipt.jobs) === '["core"]',
      'A repair release requires the fresh core receipt and a full reconciled comparison.');
    validateRepairBinding(receipt.repair,request,batch.live,receipt.package?.archiveSha256,receipt.packageSha256);
  } else assert(!receipt.repair, 'Unexpected inherited evidence on an ordinary verification.');
  return receipt;
}

function repositoryRuns(repo, filters, readPages) {
  const query = new URLSearchParams({ ...filters, per_page: '100' });
  const pages = readPages('repos/' + repo + '/actions/runs?' + query);
  assert(Array.isArray(pages) && pages.every(page => Array.isArray(page.workflow_runs)),
    'Invalid repository Actions run inventory.');
  return pages.flatMap(page => page.workflow_runs);
}
function candidateRuns(runs, source, workflow, branch, event) {
  return runs.filter(run => run.path === '.github/workflows/' + workflow &&
    run.head_sha === source && run.head_branch === branch && run.event === event);
}
function pendingPublications(runs) {
  const pending = new Set(['queued', 'in_progress', 'pending', 'waiting', 'requested']);
  return runs.filter(run => run.head_branch === 'main' && pending.has(run.status) &&
    (run.path === '.github/workflows/' + PUBLICATION && run.event === 'workflow_dispatch' ||
    run.path === '.github/workflows/pages.yml' && (run.event === 'push' ||
      run.event === 'workflow_dispatch' && !run.display_title?.startsWith('Validate Brasswake without publication'))));
}
function publicationArguments(repo, source, run, attempt, archive) {
  assert(SHA.test(source) && NUMBER.test(run) && NUMBER.test(attempt), 'Use the exact source and verification run attempt.');
  return ['workflow', 'run', PUBLICATION, '--repo', repo, '--ref', 'main',
    '-f', 'source=' + source, '-f', 'verification_run=' + run, '-f', 'verification_attempt=' + attempt,
    '-f', 'package_sha256=' + pendingHash(archive)];
}

module.exports = { reviewBranch, repairReviewBranch, parseRepairReviewBranch, reviewRefHead,
  requiredRun, artifactFor, approval, pendingHash, verificationReceipt,
  publicationArguments, repositoryRuns, candidateRuns, pendingPublications, VERIFICATION, PUBLICATION };
