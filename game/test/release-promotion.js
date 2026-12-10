// Validation and publication use separate GitHub runs. Keep this contract in
// sync with verify.yml and publish-approved.yml; a review push never updates main.
const REVIEW = 'codex/verify/';
const TARGETED = 'verify.yml';
const PUBLICATION = 'publish-approved.yml';
const SHA = /^[a-f0-9]{40}$/;
const NUMBER = /^[1-9]\d*$/;
const HASH = /^[a-f0-9]{64}$/;

function assert(condition, message) {
  if (!condition) throw Error(message);
}
function reviewBranch(sha, phase = 'targeted', full = false, base) {
  assert(SHA.test(sha) && ['targeted', 'final'].includes(phase), 'Use an exact review revision and phase.');
  if (phase === 'targeted') {
    assert(SHA.test(base || ''), 'Targeted review requires the frozen comparison SHA.');
    return REVIEW + 'probe/' + base + '/' + sha;
  }
  return REVIEW + (full ? 'full/' : 'final/') + sha;
}
function frozenTargetedBase(ref, sha) {
  const match = /^refs\/heads\/codex\/verify\/probe\/([a-f0-9]{40})\/([a-f0-9]{40})$/.exec(ref);
  if (!match) return null;
  assert(match[2] === sha, 'Targeted review branch does not match the source SHA.');
  return match[1];
}
function requiredRun(run, workflow, revision, branch) {
  const event = workflow === TARGETED ? 'push' : 'workflow_dispatch';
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
function verificationReceipt(receipt, batch, run, phase) {
  const targeted = phase === 'targeted';
  assert(receipt?.schemaVersion === 1 && receipt.status === 'verified-only' &&
    receipt.purpose === (targeted ? 'diagnostic' : 'final') && receipt.candidate === batch.candidate &&
    String(receipt.runId) === String(run.id) && String(receipt.runAttempt) === String(run.run_attempt) &&
    receipt.ref === 'refs/heads/' + run.head_branch && receipt.plan?.candidate === batch.candidate &&
    receipt.coverageBase === batch.live && (targeted
      ? frozenTargetedBase(receipt.ref, batch.candidate) === batch.live : receipt.publishedBase === batch.live),
  'Verification receipt does not match the frozen candidate, run, attempt and baseline.');
  return receipt;
}

function publicationArguments(repo, source, run, attempt, archive) {
  assert(SHA.test(source) && NUMBER.test(run) && NUMBER.test(attempt), 'Use the exact source and verification run attempt.');
  return ['workflow', 'run', PUBLICATION, '--repo', repo, '--ref', 'main',
    '-f', 'source=' + source, '-f', 'verification_run=' + run, '-f', 'verification_attempt=' + attempt,
    '-f', 'package_sha256=' + pendingHash(archive)];
}

module.exports = { reviewBranch, frozenTargetedBase, requiredRun, artifactFor, approval, pendingHash, verificationReceipt,
  publicationArguments, TARGETED, PUBLICATION };
