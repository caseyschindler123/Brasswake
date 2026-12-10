'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { validateRequest, validateRun, selectArtifact, validateReceipt, checkPublicationContent, verifyTar } = require('./approved-publication');
const { selectedMatrix } = require('./ci-verify');
const { chooseUI } = require('./select-tests');
const sha = value => createHash('sha256').update(value).digest('hex');
const source = 'a'.repeat(40);
const base = 'b'.repeat(40);
const archive = Buffer.from('verified archive');
const owner = 'caseyschindler123';
const repository = owner + '/Brasswake';
const run = {
  id: 320, run_attempt: 2, workflow_id: 105, head_sha: source,
  path: '.github/workflows/verify.yml', head_branch: 'codex/verify/full/review', head_repository: { full_name: repository },
  status: 'completed', conclusion: 'success', event: 'push',
};
const env = {
  APPROVED_SOURCE: source, VERIFICATION_RUN: '320', VERIFICATION_ATTEMPT: '2', APPROVED_ARCHIVE_SHA256: sha(archive),
  GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_REF: 'refs/heads/main', GITHUB_SHA: source,
  GITHUB_ACTOR: owner, GITHUB_TRIGGERING_ACTOR: owner, GITHUB_REPOSITORY_OWNER: owner, GITHUB_REPOSITORY: repository,
};
function evidence() {
  const plan = { ...chooseUI({ scope: 'full', files: ['game/src/game.js'] }), candidate: source,
    base, impactVersion: 1, severity: 'major' };
  const identity = { commit: source, htmlSha256: sha('index'), manifestSha256: sha('manifest'),
    workerSha256: sha('worker'), version: 'sample', entries: 5, bytes: 32 };
  const selection = { schema: 1, source, ref: 'refs/heads/' + run.head_branch, purpose: 'final',
    base, publishedBase: base, rollback: false, run: '320', full: true, plan };
  const selectionBytes = Buffer.from(JSON.stringify(selection, null, 2) + '\n');
  const planSha256 = sha(selectionBytes);
  const pack = { run: '320', package: identity, planSha256, archiveSha256: sha(archive) };
  const receipt = { schemaVersion: 1, status: 'verified-only', purpose: 'final', ref: selection.ref,
    jobs: ['core', ...selectedMatrix(plan).map(job => job.key)].sort(),
    candidate: source, runId: '320', runAttempt: '2', publishedBase: base, coverageBase: base, rollback: false,
    plan, tier: 'full', severity: 'major', planSha256, packageArtifactId: '143', packageSha256: sha(JSON.stringify(identity)),
    package: { ...identity, archiveSha256: pack.archiveSha256 } };
  return { receipt, pack, selectionBytes };
}

test('owner explicitly binds main, verification attempt and archive to publication', () => {
  assert.equal(validateRequest(env).source, source);
  for (const override of [{ GITHUB_EVENT_NAME: 'push' }, { GITHUB_REF: 'refs/heads/review' },
    { GITHUB_ACTOR: undefined, GITHUB_TRIGGERING_ACTOR: undefined, GITHUB_REPOSITORY_OWNER: undefined },
    { GITHUB_ACTOR: 'builder' }, { GITHUB_TRIGGERING_ACTOR: 'builder' }, { GITHUB_SHA: base },
    { GITHUB_REPOSITORY: 'other/Brasswake' }, { VERIFICATION_RUN: 'x' }, { VERIFICATION_ATTEMPT: '' },
    { APPROVED_ARCHIVE_SHA256: '' }]) assert.throws(() => validateRequest({ ...env, ...override }));
});

test('official successful final-run provenance is required', () => {
  const request = validateRequest(env);
  validateRun(run, request, run.workflow_id);
  for (const patch of [{ run_attempt: 1 }, { status: 'in_progress' }, { conclusion: 'cancelled' },
    { conclusion: 'failure' }, { event: 'pull_request' }, { head_ref: '', head_sha: base },
    { head_repository: { full_name: 'elsewhere/Brasswake' } }, { path: '.github/workflows/pages.yml' },
    { workflow_id: 106 }, { head_branch: 'other' }]) {
    assert.throws(() => validateRun({ ...run, ...patch }, request, run.workflow_id));
  }
  const artifact = { name: 'verified-game-package', id: 143, expired: false };
  const select = (artifacts, expected = '143') => selectArtifact({ artifacts, total_count: artifacts.length }, artifact.name, expected);
  assert.equal(select([artifact]), '143');
  for (const items of [[], [artifact, artifact], [{ ...artifact, expired: true }], [{ ...artifact, id: 92 }]]) {
    assert.throws(() => select(items));
  }
});

test('final receipt must bind the reviewed selection, live baseline, exact run and approved bytes', () => {
  const request = validateRequest(env);
  const { receipt, selectionBytes } = evidence();
  assert.deepEqual(validateReceipt(receipt, request, run, selectionBytes), receipt.package);
  for (const patch of [{ purpose: 'diagnostic' }, { jobs: [] }, {jobs: ['core', 'core']}, { runAttempt: '1' }, { candidate: base }, { publishedBase: null },
    { coverageBase: source }, { tier: 'none' }, { package: null }, { planSha256: sha('other') }]) {
    assert.throws(() => validateReceipt({ ...receipt, ...patch }, request, run, selectionBytes));
  }
  assert.throws(() => validateReceipt(receipt, { ...request, archiveSha256: sha('other') }, run, selectionBytes));
  assert.throws(() => validateReceipt(receipt, request, run, Buffer.concat([selectionBytes, Buffer.from(' ')])));
});

test('downloaded archive and its producer receipt must match all approved package bytes', async t => {
  const { receipt, pack } = evidence();
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'bw-publication-'));
  const file = path.join(dir, 'game.tar');
  t.after(async () => { await fs.unlink(file); await fs.rmdir(dir); });
  await fs.writeFile(file, archive);
  await verifyTar(file, receipt, pack);
  for (const patch of [{ run: '319' }, { planSha256: sha('other') }, { archiveSha256: sha('other') },
    { package: { ...pack.package, bytes: 1024 } }]) await assert.rejects(verifyTar(file, receipt, { ...pack, ...patch }));
  await fs.appendFile(file, 'changed');
  await assert.rejects(verifyTar(file, receipt, pack), /Archive bytes differ/);
});

test('verification-only fixture edits keep the published marker, with intact same-source recovery', () => {
  const { receipt } = evidence();
  const pkg = receipt.package;
  const live = { commit: base, htmlSha256: pkg.htmlSha256 };
  assert.throws(() => checkPublicationContent(live, pkg, pkg), /verification-only/);
  checkPublicationContent(live, { ...pkg, workerSha256: sha('older worker') }, pkg);
  checkPublicationContent({ ...live, commit: source }, pkg, pkg);
  assert.throws(() => checkPublicationContent({ ...live, commit: source }, { ...pkg, workerSha256: sha('different') }, pkg));
  assert.throws(() => checkPublicationContent(live, { ...pkg, htmlSha256: sha('stale') }, pkg));
});
