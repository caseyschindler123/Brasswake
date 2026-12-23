'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const { execFileSync } = require('node:child_process');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { validateRequest, validateRun, selectArtifact, repairContext, validateReceipt, confirmRepairProof,
  protectedControl, loadIndependentProof, checkPublicationContent, verifyTar } = require('./approved-publication');
const { publicationDecision } = require('./deployment-baseline');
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

test('approval binds the selected full shard count to every old or expanded job key', () => {
  for (const count of [4,6]) {
    const { receipt, selectionBytes } = evidence();
    const selected = Buffer.from(JSON.stringify({...JSON.parse(selectionBytes), fullShards:count}));
    receipt.planSha256 = sha(selected);
    receipt.fullShards = count;
    receipt.jobs = ['core', ...selectedMatrix(receipt.plan, count).map(job => job.key)].sort();
    const check = patch => validateReceipt({...receipt,...patch}, validateRequest(env), run, selected);
    assert.deepEqual(check({}), receipt.package);
    for (const patch of [{fullShards:undefined},{fullShards:count === 4 ? 6 : 4}, {jobs:receipt.jobs.slice(1)},
      {jobs:receipt.jobs.concat(receipt.jobs[0])}]) assert.throws(() => check(patch));
  }
});

test('Everyday publication requires every job in the exact expanded matrix',()=>{
  const {receipt,selectionBytes}=evidence();
  const plan={...receipt.plan,tier:'focused',severity:'moderate',coreGroups:['all'],everyday:{broad:true}};
  const branch='codex/verify/final/'+source;
  const ref='refs/heads/'+branch;
  const selected=Buffer.from(JSON.stringify({...JSON.parse(selectionBytes),ref,plan,full:false,fullShards:6}));
  const jobs=['core',...selectedMatrix(plan,6).map(job=>job.key)].sort();
  const check=patch=>validateReceipt({...receipt,plan,ref,planSha256:sha(selected),fullShards:6,
    tier:plan.tier,severity:plan.severity,jobs,...patch},validateRequest(env),{...run,head_branch:branch},selected);
  assert.equal(jobs.length,19);
  assert.deepEqual(check({}),receipt.package);
  assert.throws(()=>check({fullShards:4}));
  assert.throws(()=>check({jobs:jobs.filter(k=>!k.endsWith('-6'))}));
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

const control = 'd'.repeat(40);
const comparison = sha('the reviewed raw comparison document');
const repairBranch = 'codex/verify/repair/321/1/' + source;
const pinnedControlBranch = 'brasswake-release-control/fixture-reuse-v1';
const repairRun = { ...run, head_branch: repairBranch };
const parsedRepair = { run: '321', attempt: '1', source };

function repairEvidence() {
  const { receipt, selectionBytes } = evidence();
  const selection = JSON.parse(selectionBytes);
  selection.ref = 'refs/heads/' + repairBranch;
  const selected = Buffer.from(JSON.stringify(selection, null, 2) + '\n');
  const repair = { schema: 1, ...parsedRepair, parent: 'c'.repeat(40), parentRun: '319', parentAttempt: '1',
    control, ref: 'codex/comparison/321', artifactId: '149', artifactBytes: 4096, artifactSha256: sha('comparison ZIP'),
    comparisonSha256: comparison, provenanceSha256: sha('structured exact-case provenance'), baseline: base,
    archiveSha256: receipt.package.archiveSha256, packageSha256: receipt.packageSha256,
    countsByOrigin: { parent: 1400, repair: 28 }, originalFailedCaseIds: ['6cacfa4b79c1be8f210f-0fded0df79badd05c565'] };
  return { receipt: { ...receipt, schemaVersion: 2, ref: selection.ref, jobs: ['core'],
    planSha256: sha(selected), repair }, selected, selection };
}

function mapping(set = { calls: [] }) {
  return () => ({
    repairRequest(ref, candidate) {
      set.calls.push(['ref', ref, candidate]);
      return ref === 'refs/heads/' + repairBranch && candidate === source ? parsedRepair : null;
    },
    validateRepairBinding(repair, request, baseline, digest, packageDigest) {
      set.calls.push(['binding', request, baseline, digest, packageDigest]);
      assert.deepEqual(request, parsedRepair);
      assert.equal(repair.run, request.run);
      assert.equal(repair.attempt, request.attempt);
      assert.equal(repair.baseline, baseline);
      assert.equal(repair.archiveSha256, digest);
      assert.equal(repair.packageSha256, packageDigest);
    },
  });
}

test('ordinary schema and payload stay unchanged and never load repair code', () => {
  const request = validateRequest(env);
  assert.deepEqual(validateRequest({ ...env, APPROVED_REPAIR_COMPARISON_SHA256: '' }), request);
  assert.throws(() => validateRequest({ ...env, APPROVED_REPAIR_COMPARISON_SHA256: 'current' }), /SHA-256/);
  const { receipt, selectionBytes } = evidence();
  const mustNeverLoad = () => assert.fail('ordinary publication loaded the repair proof');
  assert.deepEqual(validateReceipt(receipt, request, run, selectionBytes, mustNeverLoad), receipt.package);
  assert.throws(() => validateReceipt({ ...receipt, schemaVersion: 2 }, request, run, selectionBytes, mustNeverLoad),
    /does not belong/);
  assert.throws(() => repairContext(run, { ...request, repairComparisonSha256: comparison }, mustNeverLoad),
    /Ordinary publication/);
});

test('schema 2 is restricted to the strict ref, approved digest, full plan and bound core result', () => {
  const set = { calls: [] };
  const load = mapping(set);
  const request = validateRequest({ ...env, APPROVED_REPAIR_COMPARISON_SHA256: comparison });
  const { receipt, selected } = repairEvidence();
  assert.deepEqual(validateReceipt(receipt, request, repairRun, selected, load), receipt.package);
  assert.deepEqual(set.calls.at(-1), ['binding', parsedRepair, base, request.archiveSha256, receipt.packageSha256]);
  assert.throws(() => repairContext(repairRun, validateRequest(env), load), /requires the approved comparison/);
  for (const head_branch of ['codex/verify/repair', 'codex/verify/repair/x/1/'+source, 'codex/verify/repair/321/1/'+base])
    assert.throws(() => repairContext({ ...repairRun, head_branch }, request, load), /Invalid strict repair/);
  for (const changed of [{ schemaVersion: 1 }, { jobs: ['core', 'phone-webkit-1'] }, { severity: 'moderate' },
    { repair: { ...receipt.repair, comparisonSha256: sha('another comparison') } },
    { repair: { ...receipt.repair, parentAttempt: '1', run: '318' } },
    { repair: { ...receipt.repair, archiveSha256: sha('another archive') } }])
    assert.throws(() => validateReceipt({ ...receipt, ...changed }, request, repairRun, selected, load));
  assert.throws(() => validateReceipt(receipt, { ...request, repairComparisonSha256: sha('different approval') },
    repairRun, selected, load), /exact full comparison/);
});

test('independent proof must agree on complete canonical repair evidence on publication or recovery', async () => {
  const { receipt } = repairEvidence();
  const request = validateRequest({ ...env, APPROVED_REPAIR_COMPARISON_SHA256: comparison });
  let checkCount = 0;
  const independent = { verifyTrustedRepair(args) {
    checkCount++;
    assert.deepEqual(args, { request: parsedRepair, control, baseline: base,
      archive: receipt.package.archiveSha256, packageDigest: receipt.packageSha256 });
    return structuredClone(receipt.repair);
  } };
  // The exact-source hosted retry must still use the original approved comparison and skip upload.
  for (const observed of [base, source]) {
    assert.equal(publicationDecision(observed, source, base, () => true), observed === base);
    await confirmRepairProof(receipt, request, repairRun, control, independent, mapping());
  }
  assert.equal(checkCount, 2);
  await assert.rejects(confirmRepairProof(receipt, request, repairRun, source, independent, mapping()),
    /approved protected control/);
  for (const changed of [{ provenanceSha256: sha('different provenance') }, { originalFailedCaseIds: [] },
    { countsByOrigin: { parent: 1401, repair: 27 } }, { comparisonSha256: sha('new compare') }]) {
    const proof = { verifyTrustedRepair: () => ({ ...receipt.repair, ...changed }) };
    await assert.rejects(confirmRepairProof(receipt, request, repairRun, control, proof, mapping()),
      /comparison or exact case provenance/);
  }
  await assert.rejects(confirmRepairProof(receipt, request, repairRun, control, {
    verifyTrustedRepair() { throw Error('Official evidence unavailable'); },
  }, mapping()), /Official evidence unavailable/);
});

test('control anchor is externally pinned and must resolve to an independently protected exact SHA', async () => {
  const { receipt } = repairEvidence();
  const anchored = { name: pinnedControlBranch, protected: true, commit: { sha: control } };
  const api = value => async endpoint => {
    assert.equal(endpoint, '/branches/' + encodeURIComponent(pinnedControlBranch));
    return value;
  };
  assert.equal(await protectedControl(api(anchored), control, receipt), control);
  for (const branch of [{ ...anchored, protected: false }, { ...anchored, commit: { sha: base } },
    { ...anchored, name: 'another-branch' }])
    await assert.rejects(protectedControl(api(branch), control, receipt), /protected control branch/);
  for (const pin of ['', source, base])
    await assert.rejects(protectedControl(async () => assert.fail('read remote before a valid pin'), pin, receipt),
      /repository-approved/);
});

test('protected verifier executes only from a clean independent checkout, with no installed modules', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'bw-protected-control-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  function git(...args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); }
  git('init', '--quiet');
  await fs.mkdir(path.join(root, 'game/test'), { recursive: true });
  const script = path.join(root, 'game/test/trusted-repair-proof.js');
  const content = "'use strict'; module.exports = { verifyTrustedRepair() { return 'from protected control'; } };\n";
  await fs.writeFile(script, content);
  git('add', '--', 'game/test/trusted-repair-proof.js');
  git('-c','user.name=Test','-c','user.email=test@example.invalid','commit','--quiet','-m','Protected verifier');
  const pin = git('rev-parse','HEAD');
  assert.equal(loadIndependentProof(root, pin).verifyTrustedRepair(), 'from protected control');
  assert.throws(() => loadIndependentProof(root, control), /different SHA/);
  await fs.writeFile(script, content + '// altered\n');
  assert.throws(() => loadIndependentProof(root, pin), /not clean/);
});

test('workflow performs the protected comparison before staging without broader permissions', async () => {
  const workflow = await fs.readFile(path.resolve(__dirname, '../../.github/workflows/publish-approved.yml'), 'utf8');
  const prepare = workflow.split('\n  prepare:\n')[1].split('\n  deploy:\n')[0];
  assert.match(prepare,/permissions:\s+contents: read\s+actions: read/);
  assert.doesNotMatch(prepare,/(?:pages|id-token|contents|actions): write/);
  assert.match(workflow,/APPROVED_REPAIR_COMPARISON_SHA256: \$\{\{ inputs\.repair_comparison_sha256 \}\}/);
  assert.match(prepare,/ref: \$\{\{ steps\.select\.outputs\.control_sha \}\}\s+path: work\/promotion\/control/);
  assert.match(prepare,/Check out the independently protected repair verifier[\s\S]*persist-credentials: false[\s\S]*approved-publication\.js prepare[\s\S]*Stage the exact verified tar/);
});

test('publication uses the same locked Chromium path to install, launch and run hosted smoke',async()=>{
  const workflow=(await fs.readFile(path.join(__dirname,'../../.github/workflows/publish-approved.yml'),'utf8')).replaceAll('\r\n','\n');
  const deploy=workflow.slice(workflow.indexOf('\n  deploy:'),workflow.indexOf('\n  record-verified:'));
  assert.match(deploy,/\n    env:\n      PLAYWRIGHT_BROWSERS_PATH: \$\{\{ github\.workspace \}\}\/work\/playwright-browsers/);
  const install=deploy.indexOf('node node_modules/@playwright/test/cli.js install --with-deps chromium');
  const launch=deploy.indexOf("require('@playwright/test').chromium.launch()");
  const publish=deploy.indexOf('uses: actions/deploy-pages@');
  const smoke=deploy.indexOf('run: node test/live.js');
  assert(install>=0 && install<launch && launch<publish && publish<smoke);
});
