const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { createHmac } = require('node:crypto');
const queue = require('./release-queue');

test('repair routing distinguishes exact retries, isolated test comparisons and broad repairs', () => {
  const source = 'b'.repeat(40), parent = 'a'.repeat(40), previous = 'c'.repeat(40);
  const batch = {candidate:source, previous:parent, exactRepair:{parent,source}};
  const leaf = 'game/test/browser/world-buildings.js';
  assert.equal(queue.repairRoute(batch,[leaf],'Comprehensive').action, 'compare-first');
  for (const files of [[], [leaf]]) {
    const route = queue.repairRoute(batch, files, 'Comprehensive');
    assert.throws(() => queue.requireReviewReason(route, {}), /narrower route/);
    assert.throws(() => queue.requireReviewReason(route, {flag:'--full'}), /narrower route/);
    queue.requireReviewReason(route, {flag:'--full', reason:'Parent inventory incomplete'});
  }
  assert.equal(queue.repairRoute(batch,[leaf,'game/test/browser/level-progression.js']).action,'selected-review');
  assert.equal(queue.repairRoute(batch,['game/game.js']).action,'selected-review');
  assert.equal(queue.repairRoute(batch,[]).action,'inspect-original-run');
  assert.equal(queue.releaseIdentity(batch),parent);
  assert.equal(queue.releaseIdentity({...batch,releaseId:previous}),previous);
  assert.equal(queue.reviewPushArgs([source,'--full','--reason','Shared helper changed']).reason,'Shared helper changed');
  assert.throws(() => queue.reviewPushArgs([source,'--full','--reason',' ']));
  const run = {headSha:source, databaseId:42, status:'completed', conclusion:'failure', attempt:1};
  const jobs = ['verify browser (phone-webkit, 4/4)','Verify complete coverage','core']
    .map((name,i)=>({name,status:'completed',conclusion:i===2?'success':'failure'}));
  assert.equal(queue.retryRoute(batch,run,jobs).action,'diagnose-failed-jobs');
  jobs[0].steps = [{name:'Verify every selected browser case in this shard',conclusion:'failure'}];
  assert.equal(queue.retryRoute(batch,run,jobs).action,'same-build-replay');
  jobs[0].steps=[{name:'Verify every selected browser case through completion',conclusion:'failure'}];
  assert.equal(queue.retryRoute(batch,run,jobs).action,'same-build-replay');
  assert.equal(queue.retryRoute(batch,{...run,attempt:2},jobs).action,'repair');
  assert.deepEqual(queue.retryRoute(batch,run,jobs).passed,['core']);
  assert.equal(queue.retryRoute(batch,{...run,headSha:parent},jobs).action,'inspect-run');
  assert.equal(queue.retryRoute(batch,{...run,status:'in_progress'},jobs).action,'wait');
  jobs[2].conclusion = 'failure';
  assert.equal(queue.retryRoute(batch,run,jobs).action,'diagnose-failed-jobs');
});
const { runEvidence, requireEvidence, readJson, browserOutcome, hostedSource } = require('./verification-receipt');
const { reviewBranch, repairReviewBranch, parseRepairReviewBranch, reviewRefHead,
  requiredRun, artifactFor, verificationReceipt,
  publicationArguments, repositoryRuns, candidateRuns, pendingPublications } = require('./release-promotion');
const { publicationNeeded, promotionState, dispatchOutcome, dispatchPublication, startPromotion,
  recoverPreparation } = require('./publication-dispatch');
const { readVerified, rollbackFiles, saveSourcesHash, verifiedRef } = require('./release-verification');
const owner = '00000000-0000-4000-8000-000000000001';
test('parallel review binds full or automatic Everyday coverage and joins only exact local completion',()=>{
  const source='a'.repeat(40),base='b'.repeat(40),selectionDigest='c'.repeat(64);
  const batch={owner,candidate:source,live:base,mode:'quick'};
  const report={revision:source,base,selectionDigest,summary:{path:'Comprehensive'},
    selection:{tier:'full',ui:true,core:true,coreGroups:['all']},repairRoute:{action:'selected-review'}};
  const plan={revision:source,base,checks:[{id:'group'}]};
  const evidence={revision:source,base,selectionDigest,plan,workers:4,seal:'d'.repeat(64),
    inputs:{package:'pkg',inventory:'cases',selectionDigest,plan:require('node:crypto').createHash('sha256').update(JSON.stringify(plan)).digest('hex')}};
  const pending={selectionDigest,pending:require('./verification-receipt').parallelBinding(evidence)};
  const start=(b=batch,r=report)=>queue.parallelReview(b,pending,r,'Concurrent full review');
  const review=start();
  assert.equal(review.final,reviewBranch(source,true));
  assert.equal(review.seal,'pending-local');
  assert.deepEqual(start({...batch,review}),review);
  for (const patch of [{owner:null},{mode:'rollback'},{exactRepair:{}},{promotion:{}},{review:{final:'other'}}])
    assert.throws(()=>start({...batch,...patch}));
  for (const patch of [{base:source},{revision:base},{selectionDigest:'diff'},{selection:{tier:'focused'}},
    {repairRoute:{action:'compare-first'}}]) assert.throws(()=>start(batch,{...report,...patch}));
  const finish=(e=evidence,r=report,remote=source)=>queue.finishParallel({...batch,review},e,r,remote);
  assert.equal(finish().seal,evidence.seal);
  assert.equal(finish().pending,undefined);
  for(const patch of [{workers:2},{revision:base},{base:source},{selectionDigest:'other'}])
    assert.throws(()=>finish({...evidence,...patch}));
  assert.throws(()=>finish(evidence,report,null));
  assert.throws(()=>finish(evidence,report,base));
  assert.throws(()=>finish(evidence,{...report,summary:{path:'other'}}));
  const automatic={...report,summary:{path:'Everyday'},automatic:{path:'Everyday'},
    selection:{...report.selection,tier:'focused',everyday:{owners:['ui.spec.js']}}};
  const previous='e'.repeat(40);
  const repaired={...batch,previous};
  const startEveryday=(b,r=automatic,h=[])=>queue.parallelReview(b,pending,r,'Read-only rendering',true,h);
  assert.equal(startEveryday(batch).final,reviewBranch(source));
  assert.throws(()=>startEveryday({...batch,mode:'full'}));
  assert.throws(()=>startEveryday(batch,report));
  assert.throws(()=>startEveryday(repaired));
  assert.throws(()=>startEveryday(repaired,automatic,[{source:base}]));
  const reviewed=startEveryday(repaired,automatic,[{source:previous}]);
  assert.equal(queue.finishParallel({...repaired,review:reviewed},evidence,automatic,source).seal,evidence.seal);
  assert.throws(()=>queue.finishParallel({...repaired,review:{...reviewed,history:[]}},evidence,automatic,source));
  assert.throws(()=>queue.finishParallel({...repaired,review:reviewed},evidence,automatic,base));
});
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function fixture(t, workName = 'developer') {
  const previous = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-queue-test-'));
  const remote = path.join(dir, 'origin.git');
  const work = path.join(dir, workName);
  git('init', '--bare', remote);
  git('init', '-b', 'main', work);
  process.chdir(work);
  git('config', 'user.name', 'Queue Test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('remote', 'add', 'origin', remote);
  function commit(file, content) {
    fs.writeFileSync(file, content + '\n');
    git('add', file);
    git('commit', '-m', content);
    return git('rev-parse', 'HEAD');
  }
  fs.mkdirSync('game/test', { recursive: true });
  for (const [name, body] of [
    ['green', "test('ordinary green check',()=>{});"],
    ['failing', "test('recorded broken check',()=>{throw Error('known breakage');});"],
    ['skip', "test.skip('unrun check',()=>{});"],
    ['empty', "console.log('no assertions');"],
  ]) {
    const file = 'game/test/' + name + '.test.js';
    fs.writeFileSync(file, "const test=require('node:test');\n" + body + '\n');
    git('add', file);
  }
  const base = commit('README.md', 'baseline');
  git('push', '-u', 'origin', 'main');
  git('switch', '-c', 'feature');
  t.after(() => {
    const candidates = git('worktree', 'list', '--porcelain').split('\n')
      .filter(line => line.startsWith('worktree ')).map(line => path.resolve(line.slice(9)))
      .filter(folder => path.basename(folder) === 'candidate' && path.dirname(path.dirname(folder)) === path.resolve(os.tmpdir()));
    for (const folder of candidates) {
      git('worktree', 'remove', folder);
      fs.rmdirSync(path.dirname(folder));
    }
    process.chdir(previous);
    fs.rmSync(dir, { recursive: true, force: true });
  });
  function sourceEvidence(sha, compare = git('rev-parse', sha + '^'), options = {}) {
    const checkout = fs.mkdtempSync(path.join(dir, 'evidence-checkout-'));
    git('worktree', 'add', '--detach', checkout, sha);
    try { return runEvidence(plan(sha, compare, options), { cwd: checkout }); }
    finally { git('worktree', 'remove', checkout); }
  }
  function ready(sha, checks, dependencies = []) {
    const result = sourceEvidence(sha);
    assert.deepEqual(result.blockers, []);
    return queue.ready(sha, checks, owner, dependencies);
  }
  function combined(batch, options) {
    return sourceEvidence(batch.candidate, batch.live, { kind: 'combined', ...options });
  }
  return { work, base, commit, dir, sourceEvidence, ready, combined };
}

function plan(revision, base, { kind = 'developer', testFile = 'green', failures = [], declarations = [], supplements } = {}) {
  return { version: 1, kind, revision, base, systems: ['Queue and verification'],
    risks: [], checks: [
      { id: 'patch', type: 'diff', required: true, acceptance: 'The exact patch passes the Git whitespace check.' },
      { id: 'behavior', type: 'node-test', required: true, acceptance: 'The recorded test checks the affected behavior.',
        files: ['game/test/' + testFile + '.test.js'] },
    ], knownFailures: failures, declarations, ...(supplements ? { supplements } : {}),
  };
}

test('Git context stays out of evidence commands launched from the installed alias or direct CLI', t => {
  const { work, base, commit, dir } = fixture(t, "developer's checkout");
  const revision = commit('game/test/scratch.test.js', `
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

test('Git init and configuration belong to scratch', t => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-scratch-git-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init');
  git('config', '--local', 'isolation.marker', 'written to scratch');
  assert.equal(fs.realpathSync.native(git('rev-parse', '--path-format=absolute', '--git-dir')),
    fs.realpathSync.native(path.join(cwd, '.git')));
  assert.equal(git('config', '--local', '--get', 'isolation.marker'), 'written to scratch');
  assert.deepEqual(Object.keys(process.env).filter(key => /^GIT_/i.test(key)), []);
});
`.trim());
  const linked = path.join(dir, 'linked worktree');
  const sibling = path.join(dir, 'another worktree');
  git('worktree', 'add', '--detach', linked, revision);
  git('worktree', 'add', '--detach', sibling, base);
  const common = fs.realpathSync.native(path.join(work, '.git'));
  const tools = path.join(common, 'brasswake-tools');
  const launcher = path.join(tools, 'release-queue.js');
  fs.mkdirSync(tools);
  for (const file of ['release-queue.js', 'deployment-baseline.js', 'verify-release.js', 'release-verification.js',
    'verification-receipt.js', 'release-promotion.js', 'publication-dispatch.js',
    'deployment-metrics.js', 'deployment-policy.js', 'everyday-transition.js', 'save-impact.js',
    'browser-execution.js', 'browser-approved-skips.json', 'browser-alerts.js', 'review-retirement.js', 'release-operations.js'])
    fs.copyFileSync(path.join(__dirname, file), path.join(tools, file));
  for (const file of ['trusted-repair-proof.js', 'test-repair-projection.js', 'scope-policy.js'])
    if (fs.existsSync(path.join(__dirname, file))) fs.copyFileSync(path.join(__dirname, file), path.join(tools, file));
  git('config', '--local', 'alias.bw-release', queue.installedAlias(launcher));
  const planFile = path.join(dir, 'plan.json');
  const foreign = path.join(dir, 'foreign');
  git('init', '-b', 'main', foreign);
  fs.writeFileSync(planFile, JSON.stringify(plan(revision, base, { testFile: 'scratch' })));

  const at = (cwd, ...args) => git('-C', cwd, ...args);
  const gitDir = cwd => at(cwd, 'rev-parse', '--path-format=absolute', '--git-dir');
  const refs = git('show-ref');
  const configFile = path.join(common, 'config');
  const config = fs.readFileSync(configFile);
  const foreignConfigFile = path.join(foreign, '.git', 'config');
  const foreignConfig = fs.readFileSync(foreignConfigFile);
  const siblingIndex = path.join(gitDir(sibling), 'index');
  const index = fs.readFileSync(siblingIndex);
  const invoke = (program, args, env = {}, cwd = linked) =>
    spawnSync(program, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8' });
  const projection = path.join(tools, 'test-repair-projection.js');
  if (fs.existsSync(projection)) {
    const result = invoke(process.execPath, ['-e',
      "require('node:assert/strict').equal(typeof require(process.argv[1]).publicationSummary, 'function')", projection]);
    assert.equal(result.status, 0, result.stderr);
  }
  const passed = result => {
    const data = result.stdout.trim() ? JSON.parse(result.stdout) : {};
    const logs = result.status !== 0 && data.receipt
      ? readJson(data.receipt).results.flatMap(check => check.artifacts)
          .map(artifact => fs.readFileSync(artifact.file, 'utf8')).join('\n')
      : '';
    assert.equal(result.status, 0, [result.stderr, result.stdout, logs].filter(Boolean).join('\n'));
    return data;
  };
  const receipt = result => {
    const data = passed(result);
    assert.equal(data.revision, revision);
    assert.equal(fs.realpathSync.native(path.dirname(data.receipt)),
      fs.realpathSync.native(path.join(common, 'brasswake-evidence')));
    const checked = passed(invoke('git', ['bw-release', 'check-evidence', 'developer', revision, base]));
    assert.equal(checked.seal, data.seal);
    assert.deepEqual(checked.files, ['game/test/scratch.test.js']);
  };

  // An existing installation keeps working with its previous alias definition.
  git('config', '--local', 'alias.bw-release', '!node "$(git rev-parse --path-format=absolute --git-common-dir)/brasswake-tools/release-queue.js"');
  receipt(invoke('git', ['bw-release', 'evidence', planFile]));
  git('config', '--local', 'alias.bw-release', queue.installedAlias(launcher));
  assert.deepEqual(fs.readFileSync(configFile), config, 'legacy alias evidence must not configure the clone');
  receipt(invoke('git', ['bw-release', 'evidence', planFile]));
  const invalidRepair = invoke('git', ['bw-release', 'push', revision, '--repair-proof', '0', '1']);
  assert.equal(invalidRepair.status, 1);
  assert.match(invalidRepair.stderr, /exact child SHA, comparison run ID and attempt/);
  const unstagedRepair = invoke('git', ['bw-release', 'push', revision, '--repair-proof', '79', '1']);
  assert.equal(unstagedRepair.status, 1);
  assert.match(unstagedRepair.stderr, /Active candidate changed/);
  const inherited = {
    GIT_DIR: gitDir(linked), GIT_COMMON_DIR: common, GIT_WORK_TREE: linked, GIT_INDEX_FILE: siblingIndex,
    GIT_OBJECT_DIRECTORY: path.join(common, 'objects'), GIT_CONFIG_COUNT: '1',
    GIT_CONFIG_KEY_0: 'isolation.inherited', GIT_CONFIG_VALUE_0: 'wrong repository context',
    GIT_TERMINAL_PROMPT: '0', GIT_ASKPASS: 'fixture-askpass',
  };
  receipt(invoke('git', ['-c', 'isolation.option=also inherited', 'bw-release', 'evidence', planFile], inherited));
  const direct = { ...inherited, GIT_DIR: gitDir(sibling), GIT_WORK_TREE: sibling };
  receipt(invoke(process.execPath, [path.join(__dirname, 'release-queue.js'), 'evidence', planFile], direct));

  // The launcher refuses a different physical clone even when its environment points home.
  const unrelated = invoke(process.execPath, [launcher, 'evidence', planFile], inherited, foreign);
  assert.equal(unrelated.status, 1);
  assert.match(unrelated.stderr, /belongs to another clone/);
  assert.equal(fs.existsSync(path.join(foreign, '.git', 'brasswake-evidence')), false);
  assert.deepEqual(fs.readFileSync(foreignConfigFile), foreignConfig);
  assert.deepEqual(fs.readFileSync(configFile), config);
  assert.deepEqual(fs.readFileSync(siblingIndex), index);
  assert.equal(git('show-ref'), refs);
  assert.equal(at(linked, 'rev-parse', 'HEAD'), revision);
  assert.equal(at(sibling, 'rev-parse', 'HEAD'), base);

  // Only the operator's fetch receives transport options. This local
  // upload-pack records its environment and aborts before any release work.
  const transportProbe = path.join(dir, 'transport.js').split(path.sep).join('/');
  const transportReport = path.join(dir, 'transport.json');
  fs.writeFileSync(transportProbe, "require('node:fs').writeFileSync(" + JSON.stringify(transportReport) +
    ", JSON.stringify({ prompt: process.env.GIT_TERMINAL_PROMPT, askpass: process.env.GIT_ASKPASS })); process.exit(1);");
  git('config', '--local', 'remote.origin.uploadpack', 'node "' + transportProbe + '"');
  const fetch = invoke('git', ['bw-release', 'promote', revision], inherited);
  assert.equal(fetch.status, 1);
  assert.deepEqual(readJson(transportReport), { prompt: '0', askpass: 'fixture-askpass' });
  assert.equal(git('show-ref'), refs);
});

test('another worktree discovers held, ready and dependent commits; validation only reaches its review branch', t => {
  const { base, commit, dir, ready, combined } = fixture(t);
  const held = commit('held.txt', 'held feature');
  const selected = commit('game.txt', 'selected feature');
  const dependent = commit('extra.txt', 'dependent feature');
  const legacy = commit('old.txt', 'legacy feature');
  ready(held, 'held rule passed');
  ready(selected, 'selected rule passed');
  assert.equal(queue.ready(selected, 'selected rule passed', owner).sha, selected);
  ready(dependent, 'integration passed', [selected]);
  assert.throws(() => queue.ready(dependent, 'other checks', owner), /different metadata/);
  const deploy = path.join(dir, 'fresh-chat');
  git('worktree', 'add', '--detach', deploy, base);
  process.chdir(deploy);
  const list = queue.inventory(base, base);
  assert.equal(list.ready.length, 3);
  assert.ok(list.unregistered.some(row => row.startsWith(legacy)));
  assert.deepEqual(list.onMainSinceLive, []);
  assert.throws(() => queue.prepare(base, base, [dependent]), /also requires/);
  assert.throws(() => queue.prepare(held, base, [selected]), /Main moved/);
  assert.throws(() => queue.prepare(base, base, []), /Select distinct/);
  const batch = queue.prepare(base, base, [dependent, selected]);
  assert.deepEqual(batch.items.map(item => item.sha), [selected, dependent]);
  assert.throws(() => queue.prepare(base, base, [held]), /already active/);
  assert.equal(git('rev-parse', 'origin/main'), base);
  assert.deepEqual(git('diff', '--name-only', base, batch.candidate).split('\n'), ['extra.txt', 'game.txt']);
  assert.throws(() => queue.validateCompletion(queue.getActive(batch.candidate), null, []), /has not reached/);
  assert.throws(() => queue.push(batch.candidate), /Required combined evidence is missing/);
  assert.deepEqual(combined(batch).blockers, []);
  assert.throws(() => queue.push(batch.candidate, 'targeted'), /explicit browser cases/);
  const review = queue.push(batch.candidate);
  assert.equal(review.started, true);
  assert.equal(queue.push(batch.candidate).started, false);
  assert.equal(git('rev-parse', 'origin/main'), base);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/' + review.reviewBranch).split(/\s/)[0], batch.candidate);
  // Simulate a previously published legacy batch in the disposable remote.
  git('push', 'origin', batch.candidate + ':refs/heads/main');
  assert.throws(() => queue.abandon(batch.candidate), /must be reconciled/);
  const run = { headSha: batch.candidate, status: 'completed', conclusion: 'success', url: 'test-run' };
  const jobs = [{ name: 'build', conclusion: 'success' }, { name: 'deploy', conclusion: 'success' }];
  const active = queue.getActive(batch.candidate);
  assert.throws(() => queue.validateCompletion(active, null, []), /Waiting/);
  assert.throws(() => queue.validateCompletion(active, { ...run, headSha: held }, jobs), /incomplete/);
  assert.throws(() => queue.validateCompletion(active, run, [jobs[0]]), /publication decision/);
  assert.throws(() => queue.validateCompletion(active, run, [jobs[0], { name: 'core', siteUploaded: true },
    { name: 'deploy', conclusion: 'skipped' }]), /Hosted verification/);
  assert.equal(queue.validateCompletion(active, run, jobs).hosted, true);
  queue.complete(active, { run: run.url });
  const after = queue.inventory(batch.candidate, batch.candidate);
  assert.deepEqual(after.ready.map(item => item.sha), [held]);
  assert.ok(!after.unregistered.some(row => row.startsWith(selected) || row.startsWith(dependent)));
});

test('conflicts leave the source checkout intact; an unpushed draft can be released for another selection', t => {
  const { base, commit, ready } = fixture(t);
  const left = commit('README.md', 'left');
  git('switch', '-c', 'right', base);
  const right = commit('README.md', 'right');
  ready(left, 'left checked');
  ready(right, 'right checked');
  assert.throws(() => queue.prepare(base, base, [left, right]), /Could not integrate/);
  assert.equal(git('rev-parse', 'HEAD'), right);
  assert.equal(git('status', '--porcelain'), '');
  assert.ok(!queue.inventory(base, base).active);
  const batch = queue.prepare(base, base, [left]);
  queue.abandon(batch.candidate);
  assert.equal(queue.inventory(base, base).ready.length, 2);
  assert.throws(() => queue.requireIdle([{ url: 'existing-run' }]), /existing-run/);
});

test('full mode is bound to the first push and preserved across a repair', t => {
  const { base, commit, ready, combined, sourceEvidence } = fixture(t);
  const source = commit('game.txt', 'selected feature');
  ready(source, 'focused feature check');
  const batch = queue.prepare(base, base, [source], 'full');
  const mode = sha => git('show', '-s', '--format=%(trailers:key=Brasswake-Mode,valueonly)', sha);
  assert.equal(mode(batch.candidate), 'full');
  assert.equal(git('diff', '--name-only', source, batch.candidate), '');
  const finalBranch = 'refs/heads/' + reviewBranch(batch.candidate, true);
  assert.throws(() => queue.push(batch.candidate), /Required combined evidence is missing/);
  assert.equal(git('ls-remote', 'origin', finalBranch), '');
  const prior = { id: 'exact-regression', detail: 'The affected local test must pass on the final source.' };
  combined(batch, { failures: [prior] });
  assert.throws(() => queue.push(batch.candidate), /Unresolved exact-regression/);
  assert.equal(git('ls-remote', 'origin', finalBranch), '');
  combined(batch, { failures: [{ ...prior, check: 'behavior' }] });
  const final = queue.push(batch.candidate);
  assert.equal(final.started, true);
  assert.equal(final.phase, 'final');
  assert.equal(queue.push(batch.candidate).started, false);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/codex/verify/*').split('\n').length, 1);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/codex/verify/probe/*'), '');
  assert.equal(git('rev-parse', 'origin/main'), base);
  git('switch', '--detach', batch.candidate);
  const fix = commit('game.txt', 'fixed feature');
  assert.throws(() => queue.repair(batch.candidate, [fix]), /Required developer evidence is missing/);
  sourceEvidence(fix);
  const repaired = queue.repair(batch.candidate, [fix]);
  assert.equal(repaired.mode, 'full');
  assert.equal(mode(repaired.candidate), 'full');
  assert.equal(repaired.previous, batch.candidate);
});

const repairCase = note => "const {test}=require('@playwright/test');\ntest('existing case',()=>{/* " + note + " */});";

function failedHeldReview(t, mode = 'full') {
  const { base, commit, ready, combined, sourceEvidence } = fixture(t);
  fs.mkdirSync('.github/workflows', { recursive: true });
  fs.mkdirSync('game/test/browser', { recursive: true });
  for (const [file, content] of [
    ['.github/workflows/verify.yml', '# BW_REPAIR_CONTROL_SHA codex/verify/repair/'],
    ['.github/workflows/publish-approved.yml', '# publication'],
    ['game/test/browser/live-combat.js', repairCase('original')],
    ['game/test/browser/flow.js', 'existing helper'],
  ]) {
    fs.writeFileSync(file, content + '\n');
    git('add', file);
  }
  const source = commit('game/test/browser-shard-timings.json', '{}');
  ready(source, 'fixture passed');
  const prior = queue.prepare(base, base, [source], mode);
  combined(prior);
  const first = queue.push(prior.candidate);
  git('switch', '--detach', prior.candidate);
  const repo = 'example/Brasswake';
  const failed = { id: 42, run_attempt: 2, path: '.github/workflows/verify.yml',
    head_branch: first.reviewBranch, head_sha: prior.candidate, head_repository: { full_name: repo },
    event: 'push', status: 'completed', conclusion: 'failure' };
  const readRuns = (source, branch) => {
    assert.equal(source, prior.candidate);
    assert.equal(branch, first.reviewBranch);
    return { repo, runs: [failed] };
  };
  const controlBranch = 'brasswake-release-control/fixture-reuse-v1';
  const variable = { name: 'BW_REPAIR_CONTROL_SHA', value: prior.candidate };
  const protectedBranch = { name: controlBranch, protected: true, commit: { sha: prior.candidate } };
  const checkControl = (sha, pin = variable, branch = protectedBranch) =>
    queue.verifyRepairControl(sha, repo, endpoint => {
      if (endpoint === 'repos/' + repo + '/actions/variables/BW_REPAIR_CONTROL_SHA') return pin;
      assert.equal(endpoint, 'repos/' + repo + '/branches/' + encodeURIComponent(controlBranch));
      return branch;
    });
  const successor = child => {
    const batch = queue.resumeHeld(prior.candidate, child, { live: base });
    assert.deepEqual(combined(batch).blockers, []);
    return batch;
  };
  const adoptRepair = child => {
    const developer = sourceEvidence(child);
    const batch = queue.repair(prior.candidate, [child]);
    assert.equal(batch.candidate, child);
    assert.deepEqual(batch.exactRepair, { parent:prior.candidate, source:child, seal:developer.seal });
    assert.deepEqual(combined(batch).blockers, []);
    return batch;
  };
  return { base, prior, commit, combined, sourceEvidence, failed, readRuns, successor, adoptRepair,
    checkControl, variable, protectedBranch };
}

test('repair review refs, flags and full failure records require exact identities', () => {
  const child = 'a'.repeat(40), parent = 'b'.repeat(40);
  const branch = repairReviewBranch(child, '42', '2');
  assert.equal(branch, 'codex/verify/repair/42/2/' + child);
  assert.deepEqual(parseRepairReviewBranch(branch), { run: '42', attempt: '2', source: child });
  assert.deepEqual(queue.reviewPushArgs([child, '--repair-proof', '42', '2']),
    { sha: child, flag: '--repair-proof', run: '42', attempt: '2' });
  assert.equal(queue.reviewPushArgs([child, '--full']).flag, '--full');
  for (const ref of [branch + '/extra', branch.replace('/42/', '/042/'), 'refs/heads/' + branch,
    branch.replace(child, child.toUpperCase()), branch.replace('/2/', '/0/')])
    assert.equal(parseRepairReviewBranch(ref), null);
  for (const args of [[child, '--repair-proof'], [child, '--repair-proof', '042', '2'],
    [child, '--repair-proof', '42', '2', '--full'], [child, '--full', 'extra']])
    assert.throws(() => queue.reviewPushArgs(args), /repair-proof/);
  assert.equal(reviewRefHead(child + '\trefs/heads/' + branch, branch), child);
  for (const output of [child + '\trefs/heads/main', child + '\trefs/heads/' + branch + '\tunexpected',
    'short\trefs/heads/' + branch, child + '\trefs/tags/' + branch])
    assert.throws(() => reviewRefHead(output, branch), /Unexpected ref/);
  const repo = 'example/Brasswake';
  const failed = { id: 42, run_attempt: 2, path: '.github/workflows/verify.yml',
    head_sha: parent, head_branch: reviewBranch(parent, true), head_repository: { full_name: repo },
    event: 'push', status: 'completed', conclusion: 'failure' };
  assert.equal(queue.failedReview(failed, parent, repo), true);
  for (const override of [{ head_sha: child }, { status: 'in_progress' }, { conclusion: 'cancelled' },
    { head_repository: { full_name: 'other/Brasswake' } }, { head_branch: branch },
    { event: 'workflow_dispatch' }, { path: '.github/workflows/pages.yml' }])
    assert.equal(queue.failedReview({ ...failed, ...override }, parent, repo), false);
});

test('failed held full review requires an explicit lane and records an idempotent repair ref', t => {
  const { base, prior, commit, combined, sourceEvidence, failed, readRuns, adoptRepair, checkControl } = failedHeldReview(t);
  const child = commit('game/test/browser/live-combat.js', repairCase('focused leaf fix'));
  const parentStamp = git('rev-parse', 'refs/brasswake/active');
  assert.throws(() => queue.repair(prior.candidate, [child]), /Required developer evidence is missing/);
  const next = adoptRepair(child);
  assert.equal(next.previous, prior.candidate);
  assert.equal(next.owner, prior.owner);
  assert.equal(next.live, prior.live);
  assert.deepEqual(next.items, prior.items);
  assert.deepEqual(next.repairs, [child]);
  assert.equal(git('rev-parse', 'refs/brasswake/attempts/' + prior.candidate), parentStamp);
  assert.equal(git('rev-list', '--parents', '-1', child), child + ' ' + prior.candidate);
  const repair = { flag: '--repair-proof', run: '79', attempt: '1' };
  const proof = { source: child, parent: prior.candidate, run: '79', attempt: '1', parentRun: '42', parentAttempt: '2' };
  const checkedProof = (sha, comparison) => {
    assert.equal(sha, child);
    assert.equal(comparison.source, child);
    assert.equal(checkControl(sha), prior.candidate);
    return proof;
  };
  const push = (request, scan = readRuns, readProof = checkedProof) =>
    queue.push(child, 'final', request, scan, readProof);
  const ordinary = 'refs/heads/' + reviewBranch(child, true);
  const branch = repairReviewBranch(child, '79', '1'), ref = 'refs/heads/' + branch;
  const developer = requireEvidence('developer', child, prior.candidate, { expectedSeal: next.exactRepair.seal });
  const savedDeveloper = fs.readFileSync(developer.file);
  sourceEvidence(child, prior.candidate, { declarations:[{detail:'A later receipt is a different seal'}] });
  assert.throws(() => push(repair), /Evidence changed/);
  fs.writeFileSync(developer.file, savedDeveloper);
  assert.throws(() => push({}), /preceding full review failed.*--full.*full run 42 attempt 2.*--repair-proof <comparison-run>/);
  assert.throws(() => push({ ...repair, attempt: '2' }), /current completed failed full/);
  assert.throws(() => push(repair, () => ({ repo: 'example/Brasswake',
    runs: [{ ...failed, conclusion: 'success', run_attempt: 3 }, failed] })), /current completed failed full/);
  for (const overrides of [{ parent: base }, { source: base }, { run: '42' }, { parentRun: '79' }, { parentAttempt: '1' }])
    assert.throws(() => push(repair, readRuns, () => ({ ...proof, ...overrides })), /current completed failed full/);
  assert.throws(() => push(repair, readRuns, () => checkControl(child, {})), /not installed.*--full/);
  assert.equal(git('ls-remote', 'origin', ordinary, ref), '');
  git('push', 'origin', prior.candidate + ':' + ref);
  assert.throws(() => push(repair), /points to a different revision/);
  git('push', 'origin', ':' + ref);
  assert.equal(push(repair).reviewBranch, branch);
  assert.equal(queue.getActive(child).review.final, branch);
  assert.equal(git('ls-remote', 'origin', ref).split(/\s/)[0], child);
  assert.equal(push({}, () => { throw Error('Already started'); }).started, false);
  assert.throws(() => push({ flag: '--full' }), /recorded final review differs/);
  assert.deepEqual(combined(next, { declarations: [{ detail: 'Updated review notes' }] }).blockers, []);
  assert.throws(() => push(repair), /preflight changed/);
  assert.equal(git('rev-parse', 'origin/main'), base);
});

test('repair review requires the protected trusted pin and the installed workflow blob', t => {
  const { base, prior, commit, checkControl, variable, protectedBranch } = failedHeldReview(t);
  assert.equal(checkControl(prior.candidate), prior.candidate);
  for (const [pin, branch] of [[{}, protectedBranch], [variable, { ...protectedBranch, protected: false }],
    [variable, { ...protectedBranch, commit: { sha: base } }],
    [{ ...variable, value: 'f'.repeat(40) }, { ...protectedBranch, commit: { sha: 'f'.repeat(40) } }]])
    assert.throws(() => checkControl(prior.candidate, pin, branch), /not installed.*--full/);
  const child = commit('.github/workflows/verify.yml', '# other BW_REPAIR_CONTROL_SHA codex/verify/repair/');
  assert.throws(() => checkControl(child), /not installed.*--full/);
  const oldWorkflow = commit('.github/workflows/verify.yml', '# old comparison workflow');
  assert.throws(() => checkControl(oldWorkflow, { ...variable, value: oldWorkflow },
    { ...protectedBranch, commit: { sha: oldWorkflow } }), /not installed.*--full/);
});

test('repair review rejects schedule, shared helper, two-file and non-direct changes', t => {
  const { base, prior, commit, successor, readRuns } = failedHeldReview(t);
  const active = 'refs/brasswake/active', old = git('rev-parse', active);
  const request = { flag: '--repair-proof', run: '42', attempt: '2' };
  const review = (child, options = request, scan = readRuns) => queue.push(child, 'final', options, scan);
  const cases = [
    () => commit('game/test/browser-shard-timings.json', '{"changed":true}'),
    () => commit('game/test/browser/flow.js', 'shared helper change'),
    () => {
      fs.writeFileSync('game/test/browser-shard-timings.json', '{"changed":true}');
      git('add', 'game/test/browser-shard-timings.json');
      return commit('game/test/browser/live-combat.js', repairCase('leaf and schedule together'));
    },
    () => {
      git('commit', '--allow-empty', '-m', 'intervening revision');
      return commit('game/test/browser/live-combat.js', repairCase('leaf with the wrong parent'));
    }
  ];
  for (const makeChild of cases) {
    git('update-ref', active, old);
    git('switch', '--detach', prior.candidate);
    const child = makeChild();
    successor(child);
    assert.throws(() => review(child), /direct child with a single existing browser-test leaf/);
    assert.throws(() => review(child, {}), /preceding full review failed.*--full/);
    assert.equal(git('ls-remote', 'origin', 'refs/heads/' + repairReviewBranch(child, '42', '2')), '');
  }
  const child = git('rev-parse', 'HEAD');
  const full = review(child, { flag: '--full' }, () => { throw Error('Explicit full fallback'); });
  assert.equal(full.reviewBranch, reviewBranch(child, true));
  assert.equal(git('rev-parse', 'origin/main'), base);
});

test('an unchanged held source recovers with its ordinary review route', t => {
  const { prior, successor } = failedHeldReview(t);
  git('commit', '--allow-empty', '-m', 'recover the same source');
  const child = git('rev-parse', 'HEAD');
  successor(child);
  const review = queue.push(child, 'final', {}, () => { throw Error('Unchanged recovery'); });
  assert.equal(review.reviewBranch, reviewBranch(child, true));
});

test('a failed final ref is treated as full only when the exact retained selection says so', t => {
  const { base, prior, failed, commit, successor, adoptRepair, readRuns, checkControl } = failedHeldReview(t, 'quick');
  assert.equal(failed.head_branch, reviewBranch(prior.candidate));
  const child = commit('game/test/browser/live-combat.js', repairCase('focused implicit-full repair'));
  const parentStamp = git('rev-parse', 'refs/brasswake/active');
  successor(child);
  const plan = { candidate: prior.candidate, tier:'full', core:true, coreGroups:['all'],
    profiles:['phone-chromium', 'phone-webkit', 'desktop-chromium'] };
  const selection = { schema:1, source:prior.candidate, ref:'refs/heads/' + failed.head_branch,
    run:String(failed.id), purpose:'final', base, publishedBase:base, rollback:false, plan };
  const synthesize = readSelection => (...args) => ({ ...readRuns(...args), selection: readSelection });
  const repair = { flag:'--repair-proof', run:'79', attempt:'1' };
  const proof = () => {
    checkControl(child);
    return { source:child, parent:prior.candidate, run:'79', attempt:'1', parentRun:'42', parentAttempt:'2' };
  };
  const push = (scope, args = {}) => queue.push(child, 'final', args, synthesize(scope), proof);
  assert.throws(() => push(() => selection, repair), /Use repair with the reviewed leaf/);
  git('update-ref', 'refs/brasswake/active', parentStamp);
  adoptRepair(child);
  assert.throws(() => push(() => selection), /preceding full review failed.*--full/);
  for (const mismatch of [{ source:child }, { base:child }, { publishedBase:child }, { run:'123' },
    { ref:'refs/heads/main' }, { plan:{...plan,coreGroups:['world']} }, { plan:{...plan,profiles:['phone-webkit']} }])
    assert.throws(() => push(() => ({ ...selection, ...mismatch })), /authenticate.*Use --full/);
  assert.throws(() => push(() => { throw Error('selection unavailable'); }), /selection unavailable.*--full/);
  const selective = () => ({ ...selection, plan:{ ...plan, tier:'focused', coreGroups:['world'] } });
  assert.throws(() => push(selective, repair), /requires a current completed failed full review/);
  const stamp = git('rev-parse', 'refs/brasswake/active');
  assert.equal(push(selective).reviewBranch, reviewBranch(child));
  git('push', 'origin', ':refs/heads/' + reviewBranch(child));
  git('update-ref', 'refs/brasswake/active', stamp);
  assert.equal(push(() => selection, repair).reviewBranch, repairReviewBranch(child, '79', '1'));
});

test('final review reserves one admitted route before pushing and can retry that route', t => {
  const { base, prior, commit, adoptRepair, readRuns, checkControl } = failedHeldReview(t);
  const child = commit('game/test/browser/live-combat.js', repairCase('admitted repair'));
  adoptRepair(child);
  const full = { flag:'--full' }, repair = { flag:'--repair-proof', run:'79', attempt:'1' };
  const fullRef = 'refs/heads/' + reviewBranch(child, true);
  const repairRef = 'refs/heads/' + repairReviewBranch(child, '79', '1');
  const proof = () => {
    checkControl(child);
    return { source:child, parent:prior.candidate, run:'79', attempt:'1', parentRun:'42', parentAttempt:'2' };
  };
  assert.throws(() => queue.push(child, 'final', repair, readRuns, () => {
    throw Error('comparison unavailable');
  }), /comparison unavailable/);
  assert.equal(queue.getActive(child).review, undefined);
  assert.throws(() => queue.push(child, 'final', repair, readRuns, () => {
    const admitted = proof();
    assert.equal(queue.push(child, 'final', full).started, true);
    return admitted;
  }), /reserve the review route/);
  assert.equal(git('ls-remote', 'origin', repairRef), '');
  assert.equal(git('ls-remote', 'origin', fullRef).split(/\s/)[0], child);
  assert.equal(queue.getActive(child).review.final, reviewBranch(child, true));

  // Model a dropped push after reservation and ensure retry uses the recorded lane.
  git('push', 'origin', ':' + fullRef);
  const missingRemote = path.join(process.cwd(), 'unavailable-push.git');
  git('config', '--local', 'remote.origin.pushurl', missingRemote);
  assert.throws(() => queue.push(child, 'final', full), /unavailable-push/);
  assert.equal(queue.getActive(child).review.final, reviewBranch(child, true));
  assert.equal(git('ls-remote', 'origin', fullRef), '');
  assert.throws(() => queue.push(child, 'final', repair, readRuns, proof), /recorded final review differs/);
  git('config', '--local', '--unset', 'remote.origin.pushurl');
  assert.equal(queue.push(child, 'final', {}, () => { throw Error('The full route is already reserved'); }).started, true);
  assert.equal(queue.push(child, 'final', full).started, false);
  assert.equal(git('rev-parse', 'origin/main'), base);
});

test('rollback preserves save source provenance and refuses a changed reader', t => {
  const { commit } = fixture(t);
  fs.mkdirSync('game/src', { recursive: true });
  commit('game/src/game.js', 'old reader');
  const target = commit('game/src/style.css', 'previous presentation');
  const live = commit('game/src/style.css', 'new presentation');
  process.chdir('game');
  assert.deepEqual(rollbackFiles(target, live), ['game/src/style.css']);
  assert.equal(saveSourcesHash(target), saveSourcesHash(live));
  assert.throws(() => rollbackFiles(live, target), /older/);
  process.chdir('..');
  const changed = commit('game/src/game.js', 'new reader');
  assert.notEqual(saveSourcesHash(target), saveSourcesHash(changed));
  assert.throws(() => rollbackFiles(target, changed), /no proven lossless save\/cache path/);
});

test('a fully verified remote tag must carry the exact playable and save identities', t => {
  const { base } = fixture(t);
  assert.equal(readVerified(), null);
  const digest = 'a'.repeat(64);
  const receipt = { commit: base, htmlSha256: digest, version: digest, manifestSha256: digest,
    workerSha256: digest, saveSourcesSha256: saveSourcesHash(base), run: '42', attempt: '1' };
  git('tag', '-a', 'brasswake-fully-verified', base, '-m', JSON.stringify(receipt));
  git('push', 'origin', verifiedRef);
  const verified = readVerified();
  const { oid, ...data } = verified;
  assert.deepEqual(data, receipt);
  assert.equal(oid, git('rev-parse', verifiedRef));
});

test('a repair retains source-chat ownership, rejects a stale fix, and advances only the failed batch', t => {
  const { base, commit, ready, combined, sourceEvidence } = fixture(t);
  const source = commit('feature.js', 'feature');
  ready(source, 'local checks');
  const first = queue.prepare(base, base, [source]);
  combined(first);
  queue.push(first.candidate);
  assert.throws(() => queue.repair(first.candidate, [source]), /based directly/);
  git('switch', '--detach', first.candidate);
  const fix = commit('feature.js', 'repaired');
  sourceEvidence(fix);
  const draft = queue.repair(first.candidate, [fix]);
  queue.abandon(draft.candidate);
  assert.equal(queue.getActive(first.candidate).items[0].sha, source);
  const second = queue.repair(first.candidate, [fix]);
  assert.equal(second.items[0].owner, owner);
  assert.deepEqual(second.repairs, [fix]);
  assert.equal(queue.authorizedLive(second, first.candidate), true);
  assert.equal(queue.authorizedLive(second, base), true);
  assert.equal(queue.authorizedLive(second, fix), false);
  const developer = process.cwd();
  process.chdir(second.folder);
  assert.equal(queue.repairCoverage(first.candidate, first.candidate),
    'BW_DIFF_BASE=' + base + '\nBW_BATCH_LIVE_BASE=' + base + '\n');
  assert.throws(() => queue.repairCoverage(base, 'bad'), /full SHA/);
  process.chdir(developer);
  assert.throws(() => queue.push(first.candidate), /candidate changed/);
  assert.throws(() => queue.push(second.candidate), /Required combined evidence is missing/);
  combined(second);
  const reviewed = queue.push(second.candidate, 'final', {}, () => ({ repo:'example/Brasswake', runs:[] }));
  assert.equal(git('show', 'origin/' + reviewed.reviewBranch + ':feature.js'), 'repaired');
  assert.equal(git('rev-parse', 'origin/main'), base);
  assert.deepEqual(queue.changes(fix), ['feature.js']);
});

test('Markdown-only completion uses actual push paths; main drift prevents publishing an old choice', t => {
  const { base, commit, ready } = fixture(t);
  const docs = commit('guide.md', 'docs');
  ready(docs, 'reviewed diff');
  const first = queue.prepare(base, base, [docs]);
  // Simulate an already published legacy docs-only batch in this bare remote.
  git('push', 'origin', first.candidate + ':refs/heads/main');
  const active = queue.getActive(first.candidate);
  queue.complete(active, queue.validateCompletion(active, null, []));
  const later = commit('later.js', 'later');
  ready(later, 'focused check');
  const staged = queue.prepare(docs, base, [later]);
  git('switch', '-c', 'another-publisher', docs);
  const other = commit('other.txt', 'other release');
  git('push', 'origin', 'HEAD:refs/heads/main');
  assert.throws(() => queue.push(staged.candidate), /Main moved/);
  assert.ok(queue.inventory(other, base).onMainSinceLive.some(row => row.startsWith(other)));
});

test('completed failing shards route independently before the overall run finishes; overlapping ownership stays with deploy', () => {
  const report = { batch: { candidate: 'candidate' }, jobs: [
    { databaseId: 27, conclusion: 'failure', url: 'job-27' },
    { databaseId: 28, conclusion: '', status: 'in_progress' }
  ], ownership: [
    { source: 'combat', owner, files: ['combat.js', 'shared.js'] },
    { source: 'maps', owner: 'second-chat', files: ['map.js', 'shared.js'] }
  ], handoffs: [] };
  const result = queue.routeFailure(report, '27', ['combat.js']);
  assert.equal(result.owner, owner);
  assert.deepEqual(result.sources, ['combat']);
  assert.equal(result.job, 'job-27');
  assert.equal(queue.routeFailure(report, '27', ['shared.js']).action, 'investigate in deploy chat');
  assert.equal(queue.routeFailure(report, '27', ['unknown.js']).action, 'investigate in deploy chat');
  report.handoffs.push('27/' + owner);
  assert.equal(queue.routeFailure(report, '27', ['combat.js']).action, 'follow existing handoff');
  assert.throws(() => queue.routeFailure(report, '28', ['map.js']), /failed job/);
});
test('free-text handoffs cannot advance; legacy entries can gain evidence without losing provenance', t => {
  const { base, commit, sourceEvidence } = fixture(t);
  const source = commit('game.txt', 'source');
  assert.throws(() => queue.ready(source, 'claimed a pass', owner), /Required developer evidence is missing/);
  const ref = 'refs/brasswake/ready/' + source;
  assert.equal(git('for-each-ref', '--format=%(objectname)', ref), '');
  const data = { sha: source, subject: 'source', owner, checks: 'legacy summary', dependencies: [] };
  const tag = 'object ' + source + '\ntype commit\ntag legacy-test\ntagger ' + git('var', 'GIT_COMMITTER_IDENT') +
    '\n\n' + JSON.stringify(data) + '\n';
  const oid = execFileSync('git', ['mktag'], { input: tag, encoding: 'utf8' }).trim();
  git('update-ref', ref, oid);
  assert.equal(queue.inventory(base, base).ready[0].evidenceStatus, 'legacy');
  assert.throws(() => queue.prepare(base, base, [source]), /Legacy handoff needs recorded verification/);
  sourceEvidence(source);
  assert.throws(() => queue.ready(source, 'different metadata', owner), /different metadata/);
  const reviewed = queue.ready(source, data.checks, owner);
  assert.equal(reviewed.owner, owner);
  assert.deepEqual(reviewed.dependencies, data.dependencies);
  assert.equal(queue.inventory(base, base).ready[0].evidenceStatus, 'verified');
  assert.notEqual(git('rev-parse', ref), oid);
});

test('exact revision and comparison, actual file digests, and runner version all bind the evidence', t => {
  const { base, commit, dir, sourceEvidence } = fixture(t);
  const source = commit('game.txt', 'source');
  const next = commit('another.txt', 'different source');
  assert.throws(() => runEvidence(plan(source, base)), /clean checkout of the exact planned revision/);
  assert.throws(() => sourceEvidence(next, base), /source parent/);
  const screen = path.join(dir, 'manual-capture.txt');
  fs.writeFileSync(screen, 'existing capture');
  const result = sourceEvidence(source, base, { declarations: [{ detail: 'Inspected capture', artifact: screen }] });
  assert.deepEqual(result.files, ['game.txt']);
  assert.equal(result.declarations[0].origin, 'declared');
  const check = result.results.find(row => row.id === 'behavior');
  assert.equal(check.origin, 'runner');
  assert.equal(check.status, 'passed');
  assert.deepEqual(check.command.args, ['--test', '--test-reporter=tap', 'game/test/green.test.js']);
  const shallowCopy = path.join(dir, 'stale-runner.cjs');
  fs.copyFileSync(require.resolve('./release-operations'), path.join(dir, 'release-operations.js'));
  fs.copyFileSync(require.resolve('./release-promotion'), path.join(dir, 'release-promotion.js'));
  fs.writeFileSync(shallowCopy, fs.readFileSync(require.resolve('./verification-receipt'), 'utf8') + '\n// changed runner\n');
  assert.throws(() => require(shallowCopy).requireEvidence('developer', source, base), /Evidence runner changed/);
  assert.throws(() => requireEvidence('combined', source, base), /Required combined evidence is missing/);
  fs.unlinkSync(screen);
  assert.throws(() => requireEvidence('developer', source, base), /Missing or altered evidence artifact/);
  fs.writeFileSync(screen, 'existing capture');
  fs.appendFileSync(check.artifacts[0].file, 'fake pass');
  assert.throws(() => requireEvidence('developer', source, base), /Missing or altered evidence artifact/);
  const fake = readJson(result.file);
  fake.results[1].status = 'skipped';
  fs.writeFileSync(result.file, JSON.stringify(fake));
  assert.throws(() => requireEvidence('developer', source, base), /integrity seal/);
});

test('known failures, skipped checks, empty tests and interrupted or incomplete commands block advancement', t => {
  const { base, commit, ready, sourceEvidence, combined } = fixture(t);
  const failure = commit('game.txt', 'failure fixture');
  assert.equal(sourceEvidence(failure, base, { testFile: 'failing' }).results[1].status, 'failed');
  assert.throws(() => queue.ready(failure, 'claimed good', owner), /behavior: failed/);
  assert.throws(() => sourceEvidence(failure, base), /Retain and rerun/);
  const skipped = commit('game.txt', 'skip fixture');
  assert.equal(sourceEvidence(skipped, failure, { testFile: 'skip' }).results[1].status, 'skipped');
  assert.throws(() => queue.ready(skipped, 'claimed good', owner), /behavior: skipped/);
  const empty = commit('game.txt', 'empty fixture');
  assert.equal(sourceEvidence(empty, skipped, { testFile: 'empty' }).results[1].status, 'incomplete');
  const absent = commit('game.txt', 'missing test fixture');
  const noTest = sourceEvidence(absent, empty, { testFile: 'missing' });
  assert.equal(noTest.results[1].status, 'incomplete');
  assert.ok(noTest.results[1].detail.includes('not a valid object name') ||
    noTest.results[1].detail.includes('not tracked'));
  const source = commit('reviewed.txt', 'review source');
  ready(source, 'green');
  const batch = queue.prepare(base, base, [source]);
  const known = { id: 'farm-offline', detail: 'An exact offline reload failed and still needs a regression check.' };
  assert.equal(combined(batch, { failures: [known] }).blockers[0], 'Unresolved farm-offline: ' + known.detail);
  assert.throws(() => queue.push(batch.candidate), /Unresolved farm-offline/);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/' + reviewBranch(batch.candidate)), '');
  assert.throws(() => combined(batch), /Carry forward the recorded failure/);
  assert.deepEqual(combined(batch, { failures: [{ ...known, check: 'behavior' }] }).blockers, []);
  assert.equal(queue.push(batch.candidate).published, false);
  assert.equal(git('rev-parse', 'origin/main'), base);
  const otherFailure = { id: 'window-timeout', detail: 'Household windows timed out on phone WebKit.' };
  combined(batch, { failures: [{ ...known, check: 'behavior' }, otherFailure] });
  assert.throws(() => queue.push(batch.candidate, 'final', '12', '1'), /Unresolved window-timeout/);
});

test('a held batch can advance to its tooling successor without changing the game or touching main', t => {
  const { base, commit, ready } = fixture(t);
  const published = commit('published.md', 'newer verified public release');
  git('push', 'origin', published + ':refs/heads/main');
  const source = commit('feature.js', 'held feature');
  ready(source, 'green');
  const batch = queue.prepare(published, base, [source]);
  git('push', 'origin', batch.candidate + ':refs/heads/main');
  const existingReady = git('for-each-ref', '--format=%(refname) %(objectname)', 'refs/brasswake/ready');
  git('switch', '--detach', batch.candidate);
  fs.mkdirSync('.github/workflows', { recursive: true });
  commit('.github/workflows/verify.yml', 'verification');
  const successor = commit('.github/workflows/publish-approved.yml', 'publication');
  const oldStamp = git('rev-parse', 'refs/brasswake/active');
  const next = queue.resumeHeld(batch.candidate, successor, { live: published });
  assert.equal(next.previous, batch.candidate);
  assert.equal(next.items[0].sha, source);
  assert.equal(next.historicalLive, base);
  assert.equal(next.live, published);
  assert.equal(git('rev-parse', 'refs/brasswake/attempts/' + batch.candidate), oldStamp);
  const historical = JSON.parse(git('cat-file', 'tag', oldStamp).split('\n\n').at(-1));
  assert.equal(historical.live, base);
  assert.equal(git('rev-parse', 'origin/main'), batch.candidate);
  assert.equal(git('for-each-ref', '--format=%(refname) %(objectname)', 'refs/brasswake/ready'), existingReady);
  assert.throws(() => queue.push(successor), /Required combined evidence is missing/);
  fs.mkdirSync('game/src', { recursive: true });
  const changedGame = commit('game/src/game.js', 'unreviewed game');
  assert.throws(() => queue.resumeHeld(successor, changedGame, { live: published }), /preserve its exact game inputs/);
});

test('held adoption accepts only named, evidenced supplements that reproduce every protected input change', t => {
  const { base, commit, ready, sourceEvidence, combined } = fixture(t);
  const source = commit('held.txt', 'pending legacy release');
  ready(source, 'held pass');
  const batch = queue.prepare(base, base, [source], 'full');
  git('push', 'origin', batch.candidate + ':refs/heads/main');
  const readyRefs = git('for-each-ref', '--format=%(refname) %(objectname)', 'refs/brasswake/ready');
  git('switch', '--detach', batch.candidate);
  fs.mkdirSync('game/src', { recursive: true });
  const cartography = commit('game/src/cartography.js', 'reviewed cartography');
  const packaging = commit('game/package.json', '{"scripts":{"verify":"node test/verify.js"}}');
  fs.mkdirSync('.github/workflows', { recursive: true });
  commit('.github/workflows/verify.yml', 'verification');
  const successor = commit('.github/workflows/publish-approved.yml', 'publication');
  assert.throws(() => queue.resumeHeld(batch.candidate, successor, { live: base }), /preserve its exact game inputs/);
  assert.throws(() => queue.resumeHeld(batch.candidate, successor, { live: base, supplements: [cartography] }), /do not reproduce/);
  assert.throws(() => queue.resumeHeld(batch.candidate, successor, { live: base, supplements: [cartography, packaging] }), /Required combined evidence/);
  sourceEvidence(successor, batch.candidate, { kind: 'combined', supplements: [cartography, packaging] });
  assert.throws(() => queue.resumeHeld(batch.candidate, successor, { live: base, supplements: [cartography, packaging] }), /Required developer evidence/);
  sourceEvidence(cartography);
  sourceEvidence(packaging);
  const adopted = queue.resumeHeld(batch.candidate, successor, { live: base, supplements: [cartography, packaging] });
  assert.equal(adopted.previous, batch.candidate);
  assert.equal(adopted.mode, 'full');
  assert.equal(adopted.heldInputReviews[0].to, successor);
  assert.deepEqual(adopted.heldInputReviews[0].sources.map(item => item.sha), [cartography, packaging]);
  assert.equal(git('rev-parse', 'origin/main'), batch.candidate);
  assert.equal(git('for-each-ref', '--format=%(refname) %(objectname)', 'refs/brasswake/ready'), readyRefs);
  assert.throws(() => queue.push(successor), /Required combined evidence is missing/);
  assert.deepEqual(combined(adopted).blockers, []);
  assert.equal(queue.push(successor).started, true);
  assert.equal(git('rev-parse', 'origin/main'), batch.candidate);
});

test('only previously frozen held receipts can use the reviewed historical runner', t => {
  const { base, commit, ready, sourceEvidence, combined } = fixture(t);
  const legacyRunner = '2f46c4130d3f6a86f676784c6724cfe770b5af67a5dca6a88699a4d1ee3c3678';
  const active = 'refs/brasswake/active';
  fs.mkdirSync('.github/workflows', { recursive: true });
  for (const file of ['.github/workflows/verify.yml', '.github/workflows/publish-approved.yml']) {
    fs.writeFileSync(file, '# fixture workflow\n');
    git('add', file);
  }
  const source = commit('held.txt', 'hold selected source');
  ready(source, 'fixture passed');
  const held = queue.prepare(base, base, [source], 'full');
  const originalStamp = git('rev-parse', active);
  git('switch', '--detach', held.candidate);
  fs.mkdirSync('game/src', { recursive: true });
  const fix = commit('game/src/game.js', 'reviewed game input');
  const developer = sourceEvidence(fix);
  const reviewed = sourceEvidence(fix, held.candidate, { kind:'combined', supplements:[fix] });
  queue.resumeHeld(held.candidate, fix, { live:base, supplements:[fix] });
  const { oid, ...adopted } = queue.getActive(fix);
  const key = fs.readFileSync(path.join(path.dirname(developer.file), 'key'));
  const reseal = (file, runner) => {
    const { seal, ...data } = readJson(file);
    data.runner = runner;
    const next = createHmac('sha256', key).update(JSON.stringify(data)).digest('hex');
    fs.writeFileSync(file, JSON.stringify({ ...data, seal:next }));
    return next;
  };
  const review = { ...adopted.heldInputReviews[0], seal:reseal(reviewed.file, legacyRunner),
    sources:[{ sha:fix, seal:reseal(developer.file, legacyRunner) }] };
  const stamp = evidence => {
    const header = ['object ' + fix, 'type commit', 'tag fixture-held-stamp',
      'tagger ' + git('var', 'GIT_COMMITTER_IDENT'), '', JSON.stringify({...adopted,heldInputReviews:[evidence]}), ''];
    return execFileSync('git', ['mktag'], { input:header.join('\n'), encoding:'utf8' }).trim();
  };
  const frozen = stamp(review);
  git('update-ref', active, frozen, oid);
  const check = () => spawnSync(process.execPath, [require.resolve('./release-queue'), 'check-evidence', 'held', fix],
    { encoding:'utf8' });
  const accepted = check();
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.deepEqual(JSON.parse(accepted.stdout), { candidate:fix, frozenReceipts:2 });
  assert.throws(() => requireEvidence('developer', fix, held.candidate, { expectedSeal:review.sources[0].seal }),
    /Evidence runner changed/);
  git('update-ref', active, originalStamp);
  assert.throws(() => queue.resumeHeld(held.candidate, fix, { live:base,supplements:[fix] }), /Evidence runner changed/);
  git('update-ref', active, frozen);
  const originalReceipt = fs.readFileSync(developer.file);
  const unreviewed = reseal(developer.file, 'f'.repeat(64));
  assert.match(check().stderr, /Evidence changed/);
  git('update-ref', active, stamp({ ...review, sources:[{ sha:fix, seal:unreviewed }] }));
  assert.match(check().stderr, /Evidence runner changed/);
  git('update-ref', active, frozen);
  sourceEvidence(fix);
  assert.match(check().stderr, /Evidence changed/);
  fs.writeFileSync(developer.file, originalReceipt);
  const child = commit('README.md', 'keep the held protected inputs intact');
  const next = queue.resumeHeld(fix, child, { live:base });
  assert.deepEqual(next.heldInputReviews, [review]);
  combined(next);
  assert.equal(queue.push(child).published, false);
  assert.equal(git('rev-parse', 'origin/main'), base);
});

test('repository run inventory works before a workflow exists and surfaces transport errors', () => {
  const sha = 'a'.repeat(40);
  const repo = 'example/Brasswake';
  const review = { path: '.github/workflows/verify.yml', head_sha: sha,
    head_branch: 'codex/verify/final/' + sha, event: 'push', status: 'completed' };
  const pages = { path: '.github/workflows/pages.yml', head_sha: sha, head_branch: 'main',
    event: 'push', status: 'in_progress' };
  const approval = { ...pages, path: '.github/workflows/publish-approved.yml', event: 'workflow_dispatch', status: 'queued' };
  const validation = { ...pages, event: 'workflow_dispatch', display_title: 'Validate Brasswake without publication (full)' };
  const runs = repositoryRuns(repo, { head_sha: sha }, endpoint => {
    assert.equal(endpoint, 'repos/' + repo + '/actions/runs?head_sha=' + sha + '&per_page=100');
    return [{ workflow_runs: [pages, validation] }, { workflow_runs: [review] }];
  });
  assert.deepEqual(candidateRuns(runs, sha, 'publish-approved.yml', 'main', 'workflow_dispatch'), []);
  assert.deepEqual(candidateRuns(runs, sha, 'verify.yml', review.head_branch, 'push'), [review]);
  assert.deepEqual(pendingPublications(runs), [pages]);
  assert.deepEqual(pendingPublications([...runs, approval]), [pages, approval]);
  for (const failure of ['HTTP 401 Unauthorized', 'HTTP 503 Service Unavailable', 'HTTP 404 repository missing'])
    assert.throws(() => repositoryRuns(repo, {}, () => { throw Error(failure); }), new RegExp(failure));
});

test('browser evidence requires the accepted test identity, profile and completed outcomes', () => {
  const name = 'farm · paid legacy plots and mixed stable capacity survive offline and online reload';
  const check = { profile: 'desktop-chromium', cases: [{ title: name, file: 'game/test/browser/farm.js' }] };
  function report(status, options = {}) {
    return { errors: [], suites: [{ suites: [{ specs: [{ title: options.title || name, file: 'farm.js',
      tests: [{ projectName: options.project || check.profile, results: [{ status }] }] }] }] }] };
  }
  assert.equal(browserOutcome(report('passed'), check).status, 'passed');
  assert.equal(browserOutcome(report('skipped'), check).status, 'skipped');
  assert.equal(browserOutcome(report('timedOut'), check).status, 'failed');
  assert.equal(browserOutcome(report('passed', { title: 'other check' }), check).status, 'incomplete');
  assert.equal(browserOutcome(report('passed', { project: 'phone-webkit' }), check).status, 'incomplete');
  assert.equal(browserOutcome({ errors: [], suites: [] }, check).status, 'incomplete');
});

test('a failed combined check blocks the full review before a branch is created', t => {
  const { base, commit, ready, combined } = fixture(t);
  const source = commit('failed-review.txt', 'review failure');
  ready(source, 'green developer handoff');
  const batch = queue.prepare(base, base, [source], 'full');
  const evidence = combined(batch, { testFile: 'failing' });
  assert.equal(evidence.results[1].status, 'failed');
  assert.throws(() => queue.push(batch.candidate), /behavior: failed/);
  assert.equal(git('ls-remote', 'origin', 'refs/heads/codex/verify/*'), '');
  assert.equal(git('rev-parse', 'origin/main'), base);
});

test('a required hosted probe cannot use a local pass or discard the recorded case scope', t => {
  const { base, commit, sourceEvidence } = fixture(t);
  const source = commit('case.js', 'hosted diagnostic');
  const prior = { id: 'browser-proof', detail: 'Known phone regression requires exact hosted evidence.',
    probe: { profile: 'phone-webkit', caseIds: ['a'.repeat(20) + '-' + 'b'.repeat(20)] } };
  assert.throws(() => sourceEvidence(source, base, { failures: [{ ...prior, check: 'behavior' }] }),
    /resolution check matching any declared hosted probe/);
  const remoteOnly = plan(source, base);
  remoteOnly.checks.splice(1, 1, { id: 'remote', type: 'hosted-browser', required: true,
    acceptance: 'Use one exact hosted case.', ...prior.probe, run: '42', attempt: '1' });
  assert.throws(() => runEvidence(remoteOnly), /required local runtime or tooling test/);
  const blocked = sourceEvidence(source, base, { failures: [prior] });
  assert.match(blocked.blockers[0], /Unresolved browser-proof/);
  assert.throws(() => sourceEvidence(source, base, { failures: [{ id: prior.id, detail: prior.detail, check: 'behavior' }] }),
    /Keep the required hosted probe scope/);
});

test('hosted diagnostic evidence binds a bounded case to the exact tested source and report', () => {
  const revision = 'a'.repeat(40), htmlSha256 = 'b'.repeat(64);
  const id = 'c'.repeat(20) + '-' + 'd'.repeat(20);
  const check = { profile: 'phone-webkit', caseIds: [id] };
  const run = { head_sha: revision, head_branch: 'codex/check/phone-webkit/' + id };
  const source = { schemaVersion: 1, purpose: 'exact-case-diagnostic', parent: false,
    ref: 'refs/heads/' + run.head_branch, source: revision, harness: revision, runner: revision,
    profile: check.profile, ids: [id], artifact: { commit: revision, htmlSha256 } };
  const result = { profile: check.profile, status: 'passed', selected: [{ id }], release: { commit: revision, htmlSha256 } };
  assert.doesNotThrow(() => hostedSource(run, source, result, revision, check));
  assert.throws(() => hostedSource(run, source, result, 'e'.repeat(40), check), /do not match/);
  assert.throws(() => hostedSource(run, source, { ...result, status: 'failed' }, revision, check), /do not match/);
  assert.throws(() => hostedSource({ ...run, head_branch: 'codex/verify/full/' + revision }, source,
    result, revision, check), /planned scope/);
  const report = { errors: [], suites: [{ specs: [{ id, title: 'Phone regression', file: 'farm.js',
    tests: [{ projectName: check.profile, results: [{ status: 'passed' }] }] }] }] };
  assert.equal(browserOutcome(report, check, false).status, 'passed');
  report.suites[0].specs[0].id = 'e'.repeat(20) + '-' + 'f'.repeat(20);
  assert.equal(browserOutcome(report, check, false).status, 'incomplete');
});

test('promotion proof requires the exact staged workflow, unexpired artifact and approval-only hosted run', t => {
  const { base } = fixture(t);
  const digest = 'a'.repeat(64);
  const branch = reviewBranch(base, true);

  assert.deepEqual(publicationArguments('example/Brasswake', base, '22', '2', digest),
    ['workflow', 'run', 'publish-approved.yml', '--repo', 'example/Brasswake', '--ref', 'main',
      '-f', 'source=' + base, '-f', 'verification_run=22', '-f', 'verification_attempt=2', '-f', 'package_sha256=' + digest]);
  assert.throws(() => publicationArguments('example/Brasswake', base, '22', '2', 'missing-digest'), /SHA-256/);
  const final = { id: 22, path: '.github/workflows/verify.yml', head_sha: base,
    head_branch: branch, event: 'push', status: 'completed', conclusion: 'success', run_attempt: 2 };
  assert.equal(requiredRun(final, 'verify.yml', base, branch), final);
  assert.throws(() => requiredRun({ ...final, conclusion: 'failure' }, 'verify.yml', base, branch), /successful/);
  assert.throws(() => requiredRun({ ...final, event: 'workflow_dispatch' }, 'verify.yml', base, branch), /successful/);
  const archive = { id: 12, name: 'verified-candidate', digest: 'sha256:' + digest, size_in_bytes: 10, expired: false };
  assert.equal(artifactFor([archive], 12, 'verified-candidate'), archive);
  assert.throws(() => artifactFor([{ ...archive, expired: true }], 12, 'verified-candidate'), /expired/);
  assert.throws(() => artifactFor([archive], 8, 'verified-candidate'), /exact run/);
  const batch = { candidate: base, live: base, promotion: { game: true, run: '22', htmlSha256: digest,
    dispatch: { state: 'accepted', runId: '913' } } };
  const verified = { schemaVersion: 1, status: 'verified-only', candidate: base, purpose: 'final', runId: 22,
    runAttempt: 2, ref: 'refs/heads/' + branch, plan: { candidate: base }, coverageBase: base, publishedBase: base };
  assert.equal(verificationReceipt(verified, batch, final), verified);
  assert.throws(() => verificationReceipt({ ...verified, purpose: 'diagnostic' }, batch, final), /does not match/);
  assert.throws(() => verificationReceipt({ ...verified, runAttempt: 1 }, batch, final), /does not match/);
  assert.throws(() => verificationReceipt({ ...verified, coverageBase: 'f'.repeat(40) }, batch, final), /does not match/);
  const jobs = [{ name: 'prepare', conclusion: 'success' }, { name: 'deploy', conclusion: 'success' }];
  const play = { commit: base, playable: true, htmlSha256: digest };
  assert.throws(() => queue.validatePromotedCompletion(batch, final, jobs, play), /publish-approved/);
  const publish = { ...final, id: 913, path: '.github/workflows/publish-approved.yml', event: 'workflow_dispatch',
    head_branch: 'main', html_url: 'approval-run' };
  assert.throws(() => queue.validatePromotedCompletion(batch, { ...publish, id: 914 }, jobs, play), /returned by the approved dispatch/);
  assert.throws(() => queue.validatePromotedCompletion(batch, publish, jobs, { ...play, htmlSha256: 'b'.repeat(64) }), /approved/);
  assert.deepEqual(queue.validatePromotedCompletion(batch, publish, jobs, play),
    { run: 'approval-run', verificationRun: '22', hosted: true, htmlSha256: digest });
});
function promotionFixture(t) {
  const { base } = fixture(t);
  const batch = { base, live: base, parent: base, candidate: base, mode: 'full', items: [], repairs: [] };
  const tag = ['object ' + base, 'type commit', 'tag promotion-fixture',
    'tagger ' + git('var', 'GIT_COMMITTER_IDENT'), '', JSON.stringify(batch), ''].join('\n');
  const oid = execFileSync('git', ['mktag'], { input: tag, encoding: 'utf8' }).trim();
  git('update-ref', 'refs/brasswake/active', oid);
  const approved = { run: '22', attempt: '3', approval: 'https://chatgpt.com/c/approved',
    preflight: 'a'.repeat(64), htmlSha256: 'b'.repeat(64), packageSha256: 'c'.repeat(64), game: true };
  return {
    base, approved, batch: queue.getActive(base),
    read: () => queue.getActive(base),
    effects: { save: queue.savePromotion, advance() {}, submit() { return acceptedDispatch(); } },
  };
}

function acceptedDispatch(id = '913') {
  return { state: 'accepted', runId: id, url: 'https://github.com/example/Brasswake/actions/runs/' + id };
}

test('promotion CAS only allows one publisher when both callers observed the original stamp', t => {
  const { approved, batch, effects, read } = promotionFixture(t);
  const sameSnapshot = read();
  let posts = 0;
  const dispatch = startPromotion(batch, approved, { ...effects, advance() {
    assert.throws(() => startPromotion(sameSnapshot, approved, { ...effects, submit() {
      posts++;
      return acceptedDispatch('914');
    } }), /cannot lock ref|is at.*expected/i);
  }, submit() { posts++; return acceptedDispatch(); } });
  assert.equal(posts, 1);
  assert.equal(dispatch.runId, '913');
  assert.equal(read().promotion.dispatch.state, 'accepted');
  assert.throws(() => startPromotion(read(), approved, effects), /already recorded/);
});

test('a promotion stopped before its submission claim can recover without giving the old caller a POST', t => {
  const { approved, batch, effects, read } = promotionFixture(t);
  let posts = 0;
  const submit = () => { posts++; return acceptedDispatch(); };
  assert.throws(() => startPromotion(batch, approved, { ...effects, submit, advance() {
    assert.equal(promotionState(read().promotion), 'preparing');
    assert.equal(recoverPreparation(read(), queue.savePromotion).state, 'unsent');
  } }), /cannot lock ref|is at.*expected/i);
  assert.equal(posts, 0);
  assert.equal(startPromotion(read(), approved, { ...effects, submit }).state, 'accepted');
  assert.equal(posts, 1);
});

test('a failed main advance never submits, and a rejected POST permits only the same approval to retry', t => {
  const { approved, batch, effects, read } = promotionFixture(t);
  let posts = 0;
  const submit = () => {
    posts++;
    return dispatchOutcome({ pid: 10, status: 1,
      stdout: 'HTTP/2 403 Forbidden\r\nX-GitHub-Request-Id: ABCD:1234\r\n\r\n{"message":"Forbidden"}' },
    'example/Brasswake');
  };
  assert.throws(() => startPromotion(batch, approved, { ...effects, submit, advance() {
    throw Error('remote main changed');
  } }), /remote main changed/);
  assert.equal(posts, 0);
  assert.equal(promotionState(read().promotion), 'unsent');
  assert.equal(startPromotion(read(), approved, { ...effects, submit }).state, 'unsent');
  assert.equal(posts, 1);
  for (const field of ['approval', 'run', 'attempt', 'packageSha256', 'preflight'])
    assert.throws(() => startPromotion(read(), { ...approved, [field]: 'different' }, { ...effects, submit }),
      /Promotion details changed/);
  assert.equal(posts, 1);
  assert.equal(startPromotion(read(), approved, effects).runId, '913');
});

test('unknown publication outcomes cannot be retried or cleared as a pre-dispatch reservation', t => {
  const { approved, batch, effects, read } = promotionFixture(t);
  let posts = 0;
  const dispatch = startPromotion(batch, approved, { ...effects, submit() {
    posts++;
    throw Error('connection reset after the write');
  } });
  assert.equal(dispatch.state, 'unknown');
  assert.throws(() => startPromotion(read(), approved, { ...effects, submit() { posts++; } }), /already recorded/);
  assert.throws(() => recoverPreparation(read(), queue.savePromotion), /cannot be retried automatically/);
  assert.equal(posts, 1);
  assert.equal(promotionState({ dispatchStarted: 'legacy' }), 'unknown');
  assert.equal(dispatchOutcome({ pid: 4, status: null, signal: 'SIGTERM', error: { code: 'ETIMEDOUT' } },
    'example/Brasswake').state, 'unknown');
  assert.equal(dispatchOutcome({ pid: 4, status: 1,
    stdout: 'HTTP/2 503 Service Unavailable\r\nX-GitHub-Request-Id: A:B\r\n\r\n{}' }, 'example/Brasswake').state, 'unknown');
  assert.equal(dispatchOutcome({ pid: 4, status: 1, stdout: 'HTTP/2 403 Forbidden\r\n\r\n{}' },
    'example/Brasswake').state, 'unknown');
  assert.equal(dispatchOutcome({ pid: 4, status: 0, stdout: 'HTTP/2 200 OK\r\n\r\n{}' },
    'example/Brasswake').state, 'unknown');
  assert.equal(dispatchOutcome({ pid: 0, error: { code: 'ENOENT' } }, 'example/Brasswake').state, 'unsent');
});

test('repair promotion binds the same comparison to the approval and dispatch', () => {
  const {requireSameApproval} = require('./publication-dispatch');
  const approval = {run:'22',attempt:'3',packageSha256:'b'.repeat(64),comparisonSha256:'c'.repeat(64)};
  assert.doesNotThrow(()=>requireSameApproval(approval,{...approval}));
  assert.throws(()=>requireSameApproval(approval,{...approval,comparisonSha256:'e'.repeat(64)}));
  assert.throws(()=>requireSameApproval(approval,{...approval,comparisonSha256:undefined}));
  dispatchPublication('example/Brasswake','a'.repeat(40),approval,(_program,_args,options)=>{
    assert.equal(JSON.parse(options.input).inputs.repair_comparison_sha256,approval.comparisonSha256);
    return {pid:0,error:{code:'ENOENT'}};
  });
});

test('the publication POST binds the approved archive and retains the exact run ID from GitHub', () => {
  const source = 'a'.repeat(40), archive = 'b'.repeat(64), repo = 'example/Brasswake';
  const expected = acceptedDispatch();
  const actual = dispatchPublication(repo, source, { run: '22', attempt: '3', packageSha256: archive },
    (program, args, options) => {
      assert.equal(program, 'gh');
      assert.ok(args.includes('repos/example/Brasswake/actions/workflows/publish-approved.yml/dispatches'));
      assert.ok(args.includes('X-GitHub-Api-Version: 2026-03-10'));
      assert.deepEqual(JSON.parse(options.input), { ref: 'main', inputs: {
        source, verification_run: '22', verification_attempt: '3', package_sha256: archive,
      } });
      return { pid: 31, status: 0, stdout: 'HTTP/2 200 OK\r\nX-GitHub-Request-Id: ABCD:1234\r\n\r\n' +
        JSON.stringify({ workflow_run_id: 913, html_url: expected.url }) };
    });
  assert.deepEqual(actual, expected);
});

test('a verified package with identical live contents can finish without any publication request', t => {
  const { base, approved, batch, effects, read } = promotionFixture(t);
  const content = { htmlSha256: 'b'.repeat(64), manifestSha256: 'd'.repeat(64), workerSha256: 'e'.repeat(64) };
  const live = { commit: base, htmlSha256: content.htmlSha256 };
  const pkg = { ...content, commit: 'f'.repeat(40), archiveSha256: approved.packageSha256 };
  assert.equal(publicationNeeded(pkg, live, content), false);
  assert.equal(publicationNeeded(pkg, live, { ...content, workerSha256: '9'.repeat(64) }), true);
  assert.equal(publicationNeeded(null, live, null), false);
  assert.throws(() => publicationNeeded(pkg, live, { ...content, htmlSha256: '1'.repeat(64) }), /Cannot establish/);
  let touchedMain = false;
  const dispatch = startPromotion(batch, { ...approved, game: false, identicalLiveContents: true },
    { ...effects, advance() { touchedMain = true; }, submit() { assert.fail('No Pages dispatch is needed.'); } });
  assert.equal(dispatch.state, 'verification-only');
  assert.equal(touchedMain, true);
  const promoted = read();
  const evidence = queue.validatePromotedCompletion(promoted);
  assert.deepEqual(evidence, { verificationRun: approved.run, hosted: false, verificationOnly: true, identicalLiveContents: true });
  queue.complete(promoted, evidence);
  assert.equal(git('for-each-ref', '--format=%(refname)', 'refs/brasswake/active'), '');
  assert.equal(git('for-each-ref', '--format=%(refname)', 'refs/brasswake/finished'), 'refs/brasswake/finished/' + base);
});

test('release capacity blocks inadequate space and low memory before copying a checkout',()=>{
  const {guard,budget}=require('./release-operations');
  const GiB=1024**3;
  assert.doesNotThrow(()=>guard(budget('build',GiB,5*GiB,3*GiB)));
  assert.throws(()=>guard(budget('build',GiB,GiB,3*GiB)),/Insufficient/);
  assert.throws(()=>guard(budget('build',0,5*GiB,128)),/Insufficient/);
  assert.throws(()=>budget('build',-1,5*GiB,3*GiB));
});

test('rehearsal owns only new scratch, preserves logs, failures and unknown files',t=>{
  const {scratch}=require('./release-operations');
  const base=fs.mkdtempSync(path.join(os.tmpdir(),'bw-scratch-test-'));
  t.after(()=>fs.rmSync(base,{recursive:true,force:true}));
  const first=scratch(base,{ORIGINAL:'yes'});
  assert.equal(first.env.ORIGINAL,'yes');
  assert.equal(first.env.TMP,first.env.TEMP);
  assert.equal(first.env.CHROME_LOG_FILE,path.join(first.env.TMPDIR,'chrome.log'));
  fs.writeFileSync(path.join(first.folder,'debug.log'),'warning');
  first.finish(true,base);
  assert.equal(fs.readFileSync(path.join(base,'debug.log'),'utf8'),'warning');
  assert(!fs.existsSync(first.folder));
  const second=scratch(base,{});
  fs.writeFileSync(path.join(second.folder,'unknown'),'retain');
  second.finish(true,base);
  assert(fs.existsSync(path.join(second.folder,'unknown')));
  const failed=scratch(base,{});
  fs.writeFileSync(path.join(failed.folder,'chrome.log'),'failure');
  failed.finish(false,base);
  assert(fs.existsSync(path.join(failed.folder,'chrome.log')));
});

test('local completion joins only the active pending branch and never starts a new review',async()=>{
  const plan={revision:'a'.repeat(40),base:'b'.repeat(40)};
  const current={owner:'owner',candidate:plan.revision,live:plan.base,
    review:{pending:{},final:reviewBranch(plan.revision,true),seal:'pending-local'}};
  const calls=[];
  const join=(batch,live=plan.base)=>queue.joinPendingReview(plan,'owner',()=>batch,()=>{},
    async()=>({commit:live}),(...args)=>{
      calls.push(args);
      return {joined:true,started:false,published:false};
    });
  assert.equal((await join({...current,review:null})).joined,false);
  await assert.rejects(join({...current,owner:'different'}));
  await assert.rejects(join({...current,review:{...current.review,seal:'already joined'}}));
  await assert.rejects(join(current,'c'.repeat(40)));
  assert.equal(calls.length,0);
  assert.equal((await join(current)).joined,true);
  assert.deepEqual(calls,[[plan.revision,'final',{joinOnly:true,branch:current.review.final}]]);
});

test('production rehearsal owns the pool and private log path and never accepts a stale success after a failed child',async t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'bw-rehearsal-test-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  git('init','-q');
  const put=(name,data)=>{
    fs.mkdirSync(path.dirname(path.join(root,name)),{recursive:true});
    fs.writeFileSync(path.join(root,name),data);
  };
  put('.gitignore','game/dist/\nwork/\n');
  put('game/test/server.js',"console.log('Browser fixture: http://localhost:41901');setInterval(()=>{},1000);");
  put('game/test/live.js',[
    "const fs=require('node:fs'),path=require('node:path'),e=process.env;",
    "if(!fs.existsSync('../.git/evidence/browser-pool.lock') || e.BW_LIVE_UI!=='1' || e.BW_SELECTION || e.BW_LIVE_SUITES ||",
    "   e.BW_BASE_URL!=='http://127.0.0.1:41901/Brasswake/' || e.CHROME_LOG_FILE!==path.join(e.TEMP,'chrome.log'))process.exit(2);",
    "fs.writeFileSync(e.CHROME_LOG_FILE,'diagnostic');",
    "if(fs.existsSync('dist/fail')) process.exit(3);",
    "fs.mkdirSync('../work',{recursive:true});",
    "fs.writeFileSync('../work/live-playable.json',JSON.stringify({commit:e.BW_EXPECT_COMMIT,htmlSha256:e.BW_EXPECT_HTML_SHA256,playable:true}));"
  ].join('\n'));
  git('add','.');
  git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','fixture');
  const revision=git('rev-parse','HEAD');
  const store=path.join(root,'.git/evidence');
  const htmlSha256=require('node:crypto').createHash('sha256').update('content').digest('hex');
  put('game/dist/index.html','content');
  put('game/dist/release.json',JSON.stringify({commit:revision,htmlSha256}));
  const run=()=>require('./release-operations').rehearse(root,revision,store,require('./verification-receipt').claim);
  const proof=await run();
  assert(proof.localOnly);
  assert.equal(fs.readFileSync(path.join(proof.archive,'chrome.log'),'utf8'),'diagnostic');
  put('game/dist/fail','');
  await assert.rejects(run,/Production rehearsal failed/);
  assert(!fs.existsSync(path.join(store,'browser-pool.lock')));
  put('game/dist/index.html','changed');
  await assert.rejects(run,/Expected values/);
});
