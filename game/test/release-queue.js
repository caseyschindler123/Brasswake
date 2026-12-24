// A machine-local queue shared by all worktrees of the same Brasswake clone.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { publishedSource, isSHA } = require('./deployment-baseline');
const { hostedManifest, readVerified, rollbackFiles, saveSourcesHash } = require('./release-verification');
const { publicationNeeded, promotionState, dispatchPublication, requireSameApproval, startPromotion,
  recoverPreparation, requireAcceptedRun } = require('./publication-dispatch');
const { runEvidence, requireEvidence, requireFrozenHeldEvidence, readJson } = require('./verification-receipt');
const { pendingEvidence, parallelBinding } = require('./verification-receipt');
const { reviewBranch, repairReviewBranch, parseRepairReviewBranch, reviewRefHead,
  requiredRun, artifactFor, approval, pendingHash, verificationReceipt,
  repositoryRuns, candidateRuns, pendingPublications, VERIFICATION, PUBLICATION } = require('./release-promotion');

const retirement = require('./review-retirement');
const prefix = 'refs/brasswake/';
const activeRef = prefix + 'active';
const zero = '0'.repeat(40);
const lines = value => value.split('\n').filter(Boolean);
const gamePaths = ['game/src', 'game/art', 'game/vendor', 'game/build.js',
  'game/retired-art.js', 'game/package.json', 'game/package-lock.json'].map(file => ':(top)' + file);
const heldPaths = [...gamePaths, ':(top).gitattributes', ':(top).node-version'];

function command(program, args, options = {}) {
  return execFileSync(program, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 32 * 1024 * 1024, ...options }).trimEnd();
}
const gitTransportVariables = new Set([
  'GIT_ASKPASS', 'GIT_TERMINAL_PROMPT', 'GIT_SSH', 'GIT_SSH_COMMAND', 'GIT_SSH_VARIANT',
  'GIT_SSL_CAINFO', 'GIT_SSL_CAPATH', 'GIT_SSL_CERT', 'GIT_SSL_KEY', 'GIT_PROXY_COMMAND',
]);
const gitTransportCommands = new Set(['fetch', 'push', 'ls-remote']);
let gitTransport;
function operatorGitOptions() {
  return gitTransport ? { env: { ...process.env, ...gitTransport } } : {};
}
const git = (...args) => {
  const transport = gitTransportCommands.has(args[0]);
  // A reviewed comparison ref includes both sources and the review digest.
  // Use long paths for its Windows tracking ref without changing clone-wide configuration.
  const argv = transport && process.platform === 'win32' ? ['-c','core.longpaths=true',...args] : args;
  return command('git', argv, transport ? operatorGitOptions() : {});
};
function assert(condition, message) { if (!condition) throw Error(message); }

// Observational only. Never retry a successful state transition due to a log write.
function event(batch, type, extra = {}) {
  try {
    const common = git('rev-parse','--path-format=absolute','--git-common-dir');
    require('./deployment-metrics').appendEvent(common, {
      releaseId:releaseIdentity(batch),
      source:batch.candidate, type, ...extra,
    });
  } catch (error) { console.warn('Release timing unavailable: ' + error.message); }
}

// A legacy active batch can enter the new queue halfway through a repair.
// Resolve its identity before overwriting "previous" with the next parent.
function releaseIdentity(batch) {
  return batch.releaseId || batch.previous || batch.candidate;
}

function repairRoute(batch, files, scope) {
  if (!batch.previous) return { action: 'selected-review', scope };
  const common = { parent:batch.previous, source:batch.candidate, files, scope };
  if (!files.length) return { ...common, action:'inspect-original-run',
    reason:'No tree changes. Check the preceding run for an eligible same-build replay.' };
  if (batch.exactRepair?.parent === batch.previous && batch.exactRepair.source === batch.candidate &&
      files.length === 1 && /^game\/test\/browser\/[a-z][a-z0-9-]*\.js$/.test(files[0]))
    return { ...common, action:'compare-first',
      reason:'One direct test repair. Verify the protected comparison before retaining any parent results.' };
  return { ...common, action:'selected-review',
    reason:files.every(file => file.startsWith('game/test/browser/'))
      ? 'No supported single-file proof for this test change. Recheck the selected coverage.'
      : 'The changes extend beyond an isolated test. Use the live-to-candidate selection.' };
}

function requireReviewReason(route, request) {
  if (['compare-first','inspect-original-run'].includes(route.action))
    assert(request.flag === '--full' && request.reason?.trim(),
      'Check the narrower route first. If unavailable, use --full --reason "why the narrower route is unavailable".');
}

function retryRoute(batch, run, jobs) {
  if (!run || run.headSha !== batch.candidate) return {action:'inspect-run'};
  const base = {run:run.databaseId, source:batch.candidate};
  if (run.status !== 'completed' || jobs.some(job => job.status !== 'completed'))
    return {...base, action:'wait', reason:'Collect every result before selecting a retry.'};
  if (run.conclusion === 'success') return {...base, action:'verify-package'};
  if (run.attempt >= 2) return {...base,action:'repair',reason:'Same-source replay exhausted. Preserve both failures and fix the cause.'};
  const failed = jobs.filter(job => !['success','skipped'].includes(job.conclusion));
  const browser = failed.filter(job => /^verify browser \((phone-webkit|phone-chromium|desktop-chromium), \d+\/\d+\)$/.test(job.name));
  const exact = run.attempt === 1 && run.conclusion === 'failure' && browser.length &&
    failed.every(job => job.conclusion === 'failure' &&
      (browser.includes(job) && job.steps?.some(step =>
        ['Verify every selected browser case in this shard','Verify every selected browser case through completion']
          .includes(step.name) && step.conclusion === 'failure') ||
       job.name === 'Verify complete coverage'));
  return {...base, action:exact ? 'same-build-replay' : 'diagnose-failed-jobs',
    failed:failed.map(job => job.name), passed:jobs.filter(job => job.conclusion === 'success').map(job => job.name),
    reason:exact ? 'Diagnose first. Rerun failed jobs on this run only. CI checks the original inventory, replays eligible failed cases and reconciles coverage. Missing proof requires the affected group.'
      : 'Inspect the failing steps and keep passing jobs. Do not queue a new review for an unchanged build.' };
}

function needsReport(batch) {
  // Historical queue records and non-game fixtures have no new policy.
  return [batch.candidate,batch.live].some(sha =>
    git('ls-tree','--name-only',exact(sha),'--','game/test/deployment-policy.js',
      ...(batch.releaseId ? ['game/test/ci-verify.js'] : [])));
}
function candidateReport(batch, plan, receipt, forceFull = false, compile = false) {
  if (compile || plan?.localCoverage) {
    assert(!batch.previous && !batch.exactRepair && batch.mode !== 'rollback',
      'Use complete local checks for repairs and rollback.');
    if (compile) assert(!batch.review && !batch.pushStarted, 'Compile before starting a review.');
  }
  const folder = batch.folder || git('rev-parse','--show-toplevel');
  const script = path.resolve(folder,'game/test/deployment-preflight.js');
  assert(fs.existsSync(script), 'Candidate lacks deployment preflight. Use its reviewed compatible queue.');
  const policyFile = 'game/test/deployment-policy.js';
  assert(fs.readFileSync(path.resolve(folder,policyFile),'utf8').replaceAll('\r\n','\n') ===
    fs.readFileSync(require.resolve('./deployment-policy'),'utf8').replaceAll('\r\n','\n'),
    'The candidate and installed verification policies differ. Review the tool migration.');
  const full = forceFull || ['full','rollback'].includes(batch.mode);
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    !/^(BW_|GITHUB_|PLAYWRIGHT_|PW_TEST_|NODE_OPTIONS$|NODE_PATH$|NODE_TEST_CONTEXT$)|(?:TOKEN|SECRET|PASSWORD|API_KEY)$/i.test(name)));
  let report;
  try {
    report = JSON.parse(command(process.execPath,[script,exact(batch.live),exact(batch.candidate),
      ...(full ? ['--full'] : []),'-'], {cwd:folder,env,input:JSON.stringify({plan,receipt,compile})}));
  } catch (error) {
    throw Error('Deployment preflight failed. ' + (error.stderr || error.message));
  }
  const policy = require('./deployment-policy');
  const delta = git('diff','--no-renames','--name-only','-z',batch.live,batch.candidate,'--').split('\0').filter(Boolean).sort();
  assert(report.selection.base === batch.live && report.selection.candidate === batch.candidate &&
    JSON.stringify(report.selection.files) === JSON.stringify(delta) && (!full || report.selection.tier === 'full'),
    'Selection does not cover the frozen release.');
  assert(policy.recommend(report.selection).scopeDigest === report.summary.scopeDigest,
    'Installed policy and candidate disagree on scope.');
  if (plan) policy.verifyTestReview(plan,delta,report.inventory,report.selected);
  if (plan?.localCoverage) assert(report.summary.localCoverage?.decisionDigest===policy.digest(plan.localCoverage),
    'Candidate did not verify the local coverage decision.');
  const repairFiles = batch.previous ?
    git('diff','--no-renames','--name-only','-z',batch.previous,batch.candidate,'--').split('\0').filter(Boolean).sort() : [];
  report.repairRoute = repairRoute(batch, repairFiles, report.summary.path);
  return report;
}

function clearGitEnvironment() {
  // Git shell aliases export context for the caller's worktree. Keep only the
  // operator's transport settings for explicit remote operations.
  const transport = {};
  for (const key of Object.keys(process.env)) {
    const name = key.toUpperCase();
    if (!name.startsWith('GIT_')) continue;
    if (gitTransportVariables.has(name)) transport[name] = process.env[key];
    delete process.env[key];
  }
  return transport;
}

function installedAlias(file) {
  const absolute = path.resolve(file).split(path.sep).join('/');
  return "!node '" + absolute.replaceAll("'", "'\\''") + "'";
}

async function runCli() {
  gitTransport = clearGitEnvironment();
  if (/^brasswake-tools(?:-[a-f0-9]{40}-[\w-]+)?$/.test(path.basename(__dirname))) {
    const common = git('rev-parse', '--path-format=absolute', '--git-common-dir');
    assert(fs.realpathSync.native(common) === fs.realpathSync.native(path.dirname(__dirname)),
      'This installed release queue belongs to another clone.');
  }
  return cli(process.argv.slice(2));
}
function exact(value) { assert(isSHA(value), 'Use the full SHA shown in the inventory.'); return value; }
function subject(sha) { return git('show', '-s', '--format=%s', exact(sha)); }
function lookup(ref) { return git('for-each-ref', '--format=%(objectname)', ref); }
function ancestor(first, second) {
  try { git('merge-base', '--is-ancestor', first, second); return true; }
  catch (error) { if (error.status === 1) return false; throw error; }
}
function changes(sha) { return lines(git('diff-tree', '--no-commit-id', '--name-only', '-r', exact(sha))); }
function single(sha) {
  exact(sha);
  assert(git('rev-list', '--parents', '-1', sha).split(' ').length === 2, 'Queue individual, non-merge commits.');
}
function tag(target, data) {
  const body = ['object ' + exact(target), 'type commit', 'tag brasswake-local',
    'tagger ' + git('var', 'GIT_COMMITTER_IDENT'), '', JSON.stringify(data), ''].join('\n');
  return command('git', ['mktag'], { input: body });
}
function record(ref) {
  const oid = lookup(ref);
  return oid && { oid, ...JSON.parse(git('cat-file', 'tag', oid).split('\n\n').slice(1).join('\n\n')) };
}
function ready(sha, checks, owner, dependencies = []) {
  single(sha);
  assert(checks && checks.trim(), 'Record the local checks actually completed.');
  assert(owner === 'release-owner' || /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(owner),
    'Record the originating CODEX_THREAD_ID, or use release-owner for adopted work.');
  dependencies.forEach(single);
  assert(!dependencies.includes(sha), 'A commit cannot depend on itself.');
  assert(!lookup(prefix + 'done/' + sha), 'Commit already integrated.');
  const base = git('rev-parse', sha + '^');
  const evidence = requireEvidence('developer', sha, base);
  const data = { sha, subject: subject(sha), owner, checks, dependencies, evidence: evidence.seal };
  const ref = prefix + 'ready/' + sha;
  const previous = record(ref);
  if (previous) {
    const { oid, evidence: oldSeal, ...saved } = previous;
    const { evidence: newSeal, ...metadata } = data;
    assert(JSON.stringify(saved) === JSON.stringify(metadata), 'Commit already queued with different metadata.');
    if (oldSeal !== newSeal) git('update-ref', ref, tag(sha, data), oid);
    return data;
  }
  git('update-ref', ref, tag(sha, data), zero);
  return data;
}
function records(group) {
  return lines(git('for-each-ref', '--format=%(refname)', prefix + group + '/')).map(record);
}
function readyEvidence(item) {
  assert(item.evidence, 'Legacy handoff needs recorded verification before selection: ' + item.sha);
  return requireEvidence('developer', item.sha, git('rev-parse', item.sha + '^'), { expectedSeal: item.evidence });
}
function evidenceStatus(item) {
  try { readyEvidence(item); return 'verified'; }
  catch { return item.evidence ? 'blocked' : 'legacy'; }
}
function backlog(base) {
  const detached = lines(git('worktree', 'list', '--porcelain')).filter(line => line.startsWith('HEAD '))
    .map(line => exact(line.slice(5)));
  return lines(git('log', '--topo-order', '--format=%H %s', '--branches', '--remotes', ...detached, '--not', base));
}
function inventory(base, live) {
  assert(ancestor(exact(live), exact(base)), 'The verified live source diverges from origin/main.');
  const items = records('ready').map(item => ({ ...item, evidenceStatus: evidenceStatus(item) }));
  const done = new Set(lines(git('for-each-ref', '--format=%(refname:strip=3)', prefix + 'done/')));
  const known = new Set([...done, ...items.map(item => item.sha)]);
  const active = record(activeRef);
  if (active) known.add(active.candidate);
  const alreadyOnMain = items.filter(item => ancestor(item.sha, base));
  const integrated = new Set(alreadyOnMain.map(item => item.sha));
  return { base, live, active, ready: items.filter(item => !integrated.has(item.sha)), alreadyOnMain, onMainSinceLive: lines(git('log', '--reverse', '--format=%H %s', live + '..' + base)),
    unregistered: backlog(base).filter(row => !known.has(row.slice(0, 40))) };
}
function orderedSelection(shas, base) {
  assert(shas.length && new Set(shas).size === shas.length, 'Select distinct, displayed source SHAs.');
  const selected = new Map(shas.map(sha => {
    const item = record(prefix + 'ready/' + exact(sha));
    assert(item, 'Commit is not registered as ready: ' + sha);
    assert(!ancestor(sha, base), 'Selected source is already on main: ' + sha);
    return [sha, item];
  }));
  const ordered = [], seen = new Set(), visiting = new Set();
  function visit(sha) {
    if (seen.has(sha)) return;
    assert(!visiting.has(sha), 'Circular release dependency.');
    visiting.add(sha);
    const item = selected.get(sha);
    for (const dep of item.dependencies) {
      const done = record(prefix + 'done/' + dep);
      if (ancestor(dep, base) || (done && ancestor(done.candidate, base))) continue;
      assert(selected.has(dep), 'Selection also requires ' + dep);
      visit(dep);
    }
    visiting.delete(sha);
    seen.add(sha);
    ordered.push(item);
  }
  shas.forEach(visit);
  return ordered;
}
function assemble(base, items) {
  const ops = require('./release-operations');
  ops.guard(ops.assembly(exact(base)));
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-batch-'));
  const candidateDir = path.join(folder, 'candidate');
  git('worktree', 'add', '--detach', candidateDir, exact(base));
  try {
    for (const item of items) {
      // Fast-forward when possible. Otherwise preserve source identity in the pick.
      if (git('rev-parse', item.sha + '^') === git('-C', candidateDir, 'rev-parse', 'HEAD'))
        git('-C', candidateDir, 'merge', '--ff-only', item.sha);
      else git('-C', candidateDir, 'cherry-pick', '-x', item.sha);
    }
    const candidate = git('-C', candidateDir, 'rev-parse', 'HEAD');
    return { candidate, folder: candidateDir };
  } catch (error) {
    // The worktree was created solely by this invocation and contains only its attempted picks.
    git('worktree', 'remove', '--force', candidateDir);
    fs.rmdirSync(folder);
    throw Error('Could not integrate the selected commits. Review prerequisites or conflicts. ' + error.message);
  }
}
function discardWorktree(folder, expected) {
  // A developer may have used this checkout to investigate a failure. Keep their edits.
  if (!folder || !fs.existsSync(folder) || git('-C', folder, 'rev-parse', 'HEAD') !== expected ||
      git('-C', folder, 'status', '--porcelain')) return;
  git('worktree', 'remove', folder);
  const parent = path.dirname(folder);
  if (path.basename(parent).startsWith('brasswake-batch-') && !fs.readdirSync(parent).length) fs.rmdirSync(parent);
}
function activate(result, previous) {
  result.releaseId ||= result.previous || result.candidate;
  try { git('update-ref', activeRef, tag(result.candidate, result), previous); }
  catch (error) { discardWorktree(result.folder, result.candidate); throw error; }
  event(result,result.previous ? 'repair' : 'staged',result.previous ? {previousSource:result.previous} : {});
  return result;
}
function markMode(result, mode, extra = '') {
  git('-C', result.folder, 'commit', '--allow-empty', '-m', 'Select Brasswake publication mode',
    '-m', 'Brasswake-Mode: ' + mode + extra);
  result.candidate = git('-C', result.folder, 'rev-parse', 'HEAD');
}
function prepare(base, live, shas, mode) {
  assert(!lookup(activeRef), 'A batch is already active. Resume it first.');
  assert(git('rev-parse', 'origin/main') === exact(base), 'Main moved. Show a fresh inventory.');
  assert(ancestor(exact(live), base), 'Invalid live baseline.');
  const items = orderedSelection(shas, base);
  items.forEach(readyEvidence);
  assert(!mode || ['quick', 'full'].includes(mode), 'Choose quick or full verification.');
  const result = { base, live, parent: base, ...assemble(base, items), items, repairs: [] };
  if (mode) {
    result.mode = mode;
    result.owner = process.env.CODEX_THREAD_ID;
    try { markMode(result, mode); }
    catch (error) { discardWorktree(result.folder, result.candidate); throw error; }
  }
  return activate(result, zero);
}
function getActive(sha) {
  const active = record(activeRef);
  assert(active && active.candidate === exact(sha), 'Active candidate changed. Inspect the batch.');
  return active;
}
function assertReleaseOwner(batch, owner) {
  assert(!batch.owner || batch.owner === owner, 'Resume this release in its owning chat.');
}
function refresh() { git('fetch', '--no-tags', 'origin', 'refs/heads/main:refs/remotes/origin/main'); }
function repair(sha, fixes) {
  const { oid, ...active } = getActive(sha);
  const main = git('rev-parse', 'origin/main');
  assert(main === active.parent || main === sha, 'Main changed. Reconcile the active candidate before repair.');
  assert(fixes.length && new Set(fixes).size === fixes.length, 'Supply distinct, reviewed fix commits.');
  const reviewed = fixes.map(fix => {
    single(fix);
    assert(git('rev-parse', fix + '^') === sha, 'Each fix must be based directly on the failed candidate.');
    return requireEvidence('developer', fix, sha);
  });
  const [leaf] = fixes;
  if (fixes.length === 1 && active.mode !== 'rollback' &&
      [reviewBranch(sha), reviewBranch(sha, true)].includes(active.review?.final) &&
      repairTestLeaf(sha, leaf)) {
    const result = resumeHeld(sha, leaf, { live: active.live,
      exactRepair: { parent: sha, source: leaf, seal: reviewed[0].seal } });
    discardWorktree(active.folder, active.candidate);
    return result;
  }
  const patch = assemble(sha, fixes.map(fix => ({ sha: fix })));
  const modified = lines(git('diff', '--no-renames', '--name-only', sha, patch.candidate));
  if (!modified.some(file => !file.endsWith('.md'))) {
    discardWorktree(patch.folder, patch.candidate);
    throw Error('The repair has no CI-triggering change. Inspect the failed run before retrying.');
  }
  git('-C', patch.folder, 'commit', '--allow-empty', '-m', 'Verify repairs against the selected Brasswake batch',
    '-m', 'Brasswake-Batch-Base: ' + active.base + '\nBrasswake-Batch-Live: ' + active.live +
      (active.mode ? '\nBrasswake-Mode: ' + active.mode : '') +
      (active.restore ? '\nBrasswake-Restore: ' + active.restore + '\nBrasswake-Recovery-Live: ' + active.live +
        '\nBrasswake-Recovery-Manifest: ' + active.manifestSha256 +
        '\nBrasswake-Recovery-Worker: ' + active.workerSha256 : ''));
  patch.candidate = git('-C', patch.folder, 'rev-parse', 'HEAD');
  git('update-ref', prefix + 'attempts/' + sha, oid);
  const { review, verification, promotion, exactRepair, ...original } = active;
  const result = activate({ ...original, releaseId: releaseIdentity(active), previous: sha, pushStarted: false, parent: main, ...patch,
    repairs: [...active.repairs, ...fixes] }, oid);
  discardWorktree(active.folder, active.candidate);
  return result;
}
function authorizedLive(batch, live) {
  if (live === batch.live) return true;
  while (batch.previous) {
    if (live === batch.previous) return true;
    batch = record(prefix + 'attempts/' + batch.previous);
    assert(batch, 'Missing previous batch receipt.');
  }
  return false;
}
function updateBatch(batch, changes) {
  const { oid, ...saved } = batch;
  const data = { ...saved, ...changes };
  const updated = tag(batch.candidate, data);
  git('update-ref', activeRef, updated, oid);
  return { oid: updated, ...data };
}
function savePromotion(batch, promotion) {
  return updateBatch(batch, { promotion });
}
function assertMain(batch) {
  const head = git('rev-parse', 'origin/main');
  assert(head === batch.candidate || head === batch.parent && ancestor(head, batch.candidate),
    'Main moved. Reconcile the candidate.');
  return head;
}
const pushUsage = 'Use push <candidate> [--full [--reason "why comparison cannot be used"] | --repair-proof <comparison-run> <attempt>].' +
  ' Hosted diagnostics select explicit browser cases.';
const repairControlBranch = 'brasswake-release-control/fixture-reuse-v1';
const repairControlVariable = 'BW_REPAIR_CONTROL_SHA';

function reviewPushArgs(args) {
  const [sha, flag, run, attempt] = args;
  if (args.length === 4 && flag === '--full' && run === '--reason' && attempt.trim() && attempt.length <= 500)
    return { sha:exact(sha), flag, reason:attempt.trim() };
  assert(args.length === 1 || args.length === 2 && ['final', '--full'].includes(flag) ||
    args.length === 4 && flag === '--repair-proof', pushUsage);
  if (flag === '--repair-proof') repairReviewBranch(sha, run, attempt);
  return { sha: exact(sha), flag: flag === 'final' ? undefined : flag, run, attempt };
}

function repairTestLeaf(parent, child, raw = git('diff', '--raw', '--no-abbrev', '--no-renames', '-z', parent, child, '--')) {
  const [change, file, end, extra] = raw.split('\0');
  if (end !== '' || extra !== undefined ||
      !/^:(100644|100755) \1 [a-f0-9]{40} [a-f0-9]{40} M$/.test(change)) return null;
  if (!/^game\/test\/browser\/[a-z][a-z0-9-]*\.js$/.test(file) ||
      git('rev-list', '--parents', '-1', child) !== child + ' ' + parent) return null;
  // The operator checks an existing case file without loading candidate code.
  // The trusted verifier enumerates the exact case and scope again.
  const registered = source => /require\(['"]@playwright\/test['"]\)/.test(source) &&
    /^[\t ]*(?:test|journey)\s*\(/m.test(source);
  return registered(git('show', parent + ':' + file)) && registered(git('show', child + ':' + file)) ? file : null;
}

function reviewRuns(source, branch) {
  const repo = repository();
  const runs = repositoryRuns(repo, { head_sha: source, branch, event: 'push' }, readRunPages);
  return { repo, runs, selection: run => readOriginalSelection(repo, run) };
}

function failedReview(run, source, repo) {
  return Boolean(run && run.path === '.github/workflows/' + VERIFICATION &&
    run.head_sha === source && [reviewBranch(source, true), reviewBranch(source)].includes(run.head_branch) &&
    run.event === 'push' &&
    run.status === 'completed' && run.conclusion === 'failure' &&
    /^[1-9]\d*$/.test(String(run.id)) && /^[1-9]\d*$/.test(String(run.run_attempt)) &&
    run.head_repository?.full_name?.toLowerCase() === repo.toLowerCase());
}

function originalSelectionIsFull(selection, run, live) {
  const { plan } = selection || {};
  assert(selection?.schema === 1 && selection.source === run.head_sha && selection.ref === 'refs/heads/' + run.head_branch &&
    String(selection.run) === String(run.id) && selection.base === live && selection.publishedBase === live &&
    selection.purpose === 'final' && selection.rollback === false &&
    plan && (plan.candidate == null || plan.candidate === run.head_sha), 'Original selection is not bound to the exact review and live base.');
  if (['focused', 'none'].includes(plan.tier)) return false;
  const fullProfiles = ['desktop-chromium', 'phone-chromium', 'phone-webkit'];
  assert(plan.tier === 'full' && plan.core === true && Array.isArray(plan.coreGroups) && plan.coreGroups.includes('all') &&
    Array.isArray(plan.profiles) && JSON.stringify([...plan.profiles].sort()) === JSON.stringify(fullProfiles),
  'Original selection does not establish full core and browser coverage.');
  return true;
}

function readOriginalSelection(repo, run) {
  const endpoint = 'repos/' + repo + '/actions/runs/' + run.id;
  const sameAttempt = observed => failedReview(observed, run.head_sha, repo) && observed.head_branch === run.head_branch &&
    String(observed.id) === String(run.id) && String(observed.run_attempt) === String(run.run_attempt);
  const attempt = gh('api', endpoint + '/attempts/' + run.run_attempt);
  assert(sameAttempt(attempt), 'Original verification attempt changed.');
  const selection = readReviewFile(repo,runArtifact(repo,run,'bw-selection'),'selection.json',attempt.run_started_at);
  assert(sameAttempt(gh('api', endpoint)), 'Original verification attempt changed while reading its scope.');
  return selection;
}

function readReviewFile(repo,artifact,entry,startedAt) {
  assert(Date.parse(artifact.created_at) >= Date.parse(startedAt) && artifact.size_in_bytes <= 1024 * 1024,
    'Original review artifact cannot be bound to this attempt.');
  const archive = execFileSync('gh', ['api', 'repos/' + repo + '/actions/artifacts/' + artifact.id + '/zip'],
    { maxBuffer: 1024 * 1024 });
  assert(archive.length === artifact.size_in_bytes && 'sha256:' + createHash('sha256').update(archive).digest('hex') === artifact.digest,
    'Original review archive differs from the recorded digest.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-original-selection-'));
  const zip = path.join(directory, 'selection.zip');
  try {
    fs.writeFileSync(zip, archive);
    const windows = process.platform === 'win32';
    const extractor = windows ? path.join(process.env.SystemRoot,'System32','tar.exe') : 'unzip';
    const entries = command(extractor, [windows ? '-tf' : '-Z1', zip], { maxBuffer: 64 * 1024 });
    assert(entries === entry, 'Original review archive must contain only ' + entry + '.');
    const json = command(extractor, [windows ? '-xOf' : '-p', zip, entry], { maxBuffer: 1024 * 1024 });
    return JSON.parse(json);
  } finally {
    fs.rmSync(zip, { force: true });
    fs.rmdirSync(directory);
  }
}

function priorFullFailure(previous, readRuns) {
  const branch = previous?.review?.final;
  if (!branch || ![reviewBranch(previous.candidate, true), reviewBranch(previous.candidate)].includes(branch)) return null;
  try {
    const { repo, runs, selection } = readRuns(previous.candidate, branch);
    const [latest] = candidateRuns(runs, previous.candidate, VERIFICATION, branch, 'push');
    if (!failedReview(latest, previous.candidate, repo)) return null;
    return branch === reviewBranch(previous.candidate, true) ||
      originalSelectionIsFull(selection(latest), latest, previous.live) ? latest : null;
  } catch (error) {
    throw Error('Could not authenticate the preceding review scope. ' + error.message +
      ' Use --full to review this candidate in full.', { cause: error });
  }
}

function fullBrowserHistory(repo,parent,run,selected,report,jobs) {
  const endpoint='repos/'+repo+'/actions/runs/'+run.id;
  const {artifacts,total_count}=gh('api',endpoint+'/artifacts?per_page=100');
  assert(artifacts.length===total_count && [4,6].includes(selected.fullShards),'Incomplete artifact inventory.');
  const checks={};
  for(const profile of require('./scope-policy').PROFILES)for(let i=1;i<=selected.fullShards;i++) {
    const key=profile+'-'+i,name='bw-check-'+key;
    const found=artifacts.filter(a=>a.name===name);
    assert(found.length===1,'Missing or duplicate browser receipt '+name);
    const artifact=artifactFor(found,found[0].id,name);
    checks[key]=readReviewFile(repo,artifact,'result.json',run.run_started_at);
  }
  return require('./everyday-transition').checkBrowserHistory(parent,run,selected,checks,report,jobs);
}

// The local reservation is not sufficient evidence of what GitHub ran.
function escalatedHistory(parent,report,readRuns) {
  const source=parent.candidate,branch=parent.review.final;
  const {repo,runs,selection}=readRuns(source,branch);
  const records=candidateRuns(runs,source,VERIFICATION,branch,'push');
  const run=records[0];
  assert(branch===reviewBranch(source) && records.length===1 &&
    failedReview(run,source,repo) && run.run_attempt===1,
    'Await the complete original failed verification before Everyday recovery.');
  const selected=selection(run);
  assert(originalSelectionIsFull(selected,run,parent.live),'Expected an escalated full review.');
  const endpoint='repos/'+repo+'/actions/runs/'+run.id;
  const {jobs,total_count}=gh('api',endpoint+'/attempts/1/jobs?per_page=100');
  assert(jobs.length===total_count,'Incomplete review job list.');
  const failures=fullBrowserHistory(repo,parent,run,selected,report,jobs);
  const current=gh('api',endpoint);
  assert(failedReview(current,source,repo) && current.id===run.id &&
    current.run_attempt===1 && current.head_branch===branch,'Parent changed during verification.');
  return {repo,source,run:run.id,attempt:1,failures,fullInventoryDigest:report.fullInventoryDigest};
}

// No previous passing result transfers to the new build.
function everydayHistory(batch, report, readRuns=reviewRuns) {
  // A second Everyday build may overlap only when every earlier case
  // remains mandatory. This never downgrades a Comprehensive review.
  const previous = batch.previous && record(prefix+'attempts/'+exact(batch.previous));
  if (previous?.review?.coverage?.path === 'Everyday' && previous.review.transfer &&
      report.summary.path === 'Everyday' && report.automatic.path === 'Everyday') {
    const review = {final:reviewBranch(batch.candidate),coverage:report.summary,
      ...retirement.enrollment(batch,report)};
    retirement.covers(previous,{...batch,review},batch.owner,ancestor);
    if(report.selection.everyday?.superseded) {
      assert(report.revision===batch.candidate && report.base===batch.live && !batch.exactRepair);
      const folder=batch.folder;
      assert(folder && git('-C',folder,'rev-parse','HEAD')===batch.candidate,'Changed recovery checkout.');
      const inspected=JSON.parse(command(process.execPath,[path.resolve(folder,'game/test/superseded-nightly.js')],
        {cwd:folder}));
      assert(inspected.source===batch.candidate && inspected.live===batch.live &&
        (inspected.health.healthy || inspected.covered),'Check the current published nightly baseline.');
      if(!previous.previous) return [escalatedHistory(previous,report,readRuns)];
      assert(previous.review.history?.some(item=>item.source===previous.previous),
        'Missing recovery chain.');
    }
    return [{source:previous.candidate,inventoryDigest:previous.review.coverage.inventoryDigest,
      repeatAll:true}];
  }
  const guard=require('./everyday-transition');
  const history=[],seen=new Set();
  assert(batch.mode==='quick' && batch.owner && batch.previous && !batch.exactRepair &&
    guard.eligible(report) && report.revision===batch.candidate && report.base===batch.live,
    'Everyday recovery requires an automatic read-only classification on the same live base.');
  const inspect=source=>{
    const files=git('diff','--name-only','--no-renames','-z',batch.live,source,'--').split('\0').filter(Boolean);
    const patch=git('diff','--no-renames','--no-ext-diff','--unified=5',batch.live,source,'--',
      'game/src/*.js','game/src/*.ts','game/src/*.mjs','game/src/*.html','game/build.js');
    guard.requireReadOnlyDelta(files,patch);
    assert(JSON.parse(git('show',source+':game/test/everyday-config.json')).mode==='everyday',
      'Full policy cannot be reduced.');
  };
  inspect(batch.candidate);
  const store=path.join(git('rev-parse','--path-format=absolute','--git-common-dir'),'brasswake-evidence');
  let prior=batch.previous;
  while(prior) {
    assert(!seen.has(prior),'Repeated historical candidate.');
    seen.add(prior);
    const parent=record(prefix+'attempts/'+exact(prior));
    assert(parent?.candidate===prior && parent.live===batch.live && parent.owner===batch.owner &&
      releaseIdentity(parent)===releaseIdentity(batch) && parent.review?.final===reviewBranch(prior,true) &&
      ancestor(prior,batch.candidate),'Cannot link the previous full review to this release.');
    inspect(prior);
    const local=path.join(store,'combined-'+prior+'-'+batch.live+'.json');
    assert(!fs.existsSync(local+'.lock'),'An earlier local check is still active.');
    guard.checkLocal(parent,readJson(local),report);
    const branch=parent.review.final;
    const {repo,runs,selection}=readRuns(prior,branch);
    const records=candidateRuns(runs,prior,VERIFICATION,branch,'push');
    const run=records[0];
    assert(records.length===1 && failedReview(run,prior,repo) && run.run_attempt===1,
      'Need the completed first full attempt for '+prior+'. Wait or use full review.');
    const selected=selection(run);
    assert(originalSelectionIsFull(selected,run,batch.live) &&
      selected.route?.scopeDigest===parent.review.coverage.scopeDigest,'Unbound original full selection.');
    const failures=fullBrowserHistory(repo,parent,run,selected,report);
    history.push({repo,source:prior,run:run.id,attempt:run.run_attempt,failures});
    prior=parent.previous;
  }
  assert(seen.has(releaseIdentity(batch)),'Incomplete full review chain.');
  for(const entry of history){
    const current=gh('api','repos/'+entry.repo+'/actions/runs/'+entry.run);
    assert(failedReview(current,entry.source,entry.repo) && current.id===entry.run &&
      current.run_attempt===entry.attempt && current.head_branch===reviewBranch(entry.source,true),
      'A prior run changed during verification.');
  }
  return history;
}

function verifyRepairControl(sha, repo = repository(), read = endpoint => gh('api', endpoint)) {
  const endpoint = 'repos/' + repo;
  const unavailable = 'The trusted repair verifier is not installed for this candidate. Use --full to review this candidate in full.';
  try {
    const variable = read(endpoint + '/actions/variables/' + repairControlVariable);
    const branch = read(endpoint + '/branches/' + encodeURIComponent(repairControlBranch));
    assert(variable.name === repairControlVariable && isSHA(variable.value) &&
      branch.name === repairControlBranch && branch.protected === true && branch.commit?.sha === variable.value,
    unavailable);
    const control = variable.value;
    assert(git('cat-file', '-t', control) === 'commit', unavailable);
    const file = '.github/workflows/' + VERIFICATION;
    const installed = git('ls-tree', control, '--', file);
    assert(/^100(?:644|755) blob /.test(installed) && git('ls-tree', sha, '--', file) === installed, unavailable);
    const workflow = git('show', control + ':' + file);
    assert(workflow.includes(repairControlVariable) && workflow.includes('codex/verify/repair/'), unavailable);
    return control;
  } catch (error) {
    throw Error(unavailable, { cause: error });
  }
}

function readRepairComparison(sha, comparison) {
  const repo = repository();
  const control = verifyRepairControl(sha, repo);
  let locate;
  try {
    ({ locate } = require('./trusted-repair-proof'));
    assert(typeof locate === 'function', 'No trusted repair comparison reader.');
  }
  catch (error) { throw Error('The trusted repair proof reader is unavailable. Use --full to review this candidate in full.', { cause: error }); }
  try { return locate(comparison, control, endpoint => gh('api', 'repos/' + repo + endpoint)); }
  catch (error) { throw Error('Cannot use the repair comparison. ' + error.message + ' Use --full if uncertain.', { cause: error }); }
}

function parallelReview(batch, pending, report, reason, everyday=false, history=[]) {
  const selected=everyday
    ? batch.mode==='quick' && report.summary.path==='Everyday' && report.automatic?.path==='Everyday' &&
      report.selection.tier==='focused' && report.selection.everyday &&
      (!batch.previous || history.some(item=>item.source===batch.previous))
    : report.summary.path==='Comprehensive' && report.selection.tier==='full';
  assert(batch.owner && !batch.promotion && !batch.exactRepair && !batch.pushStarted &&
    ['quick','full'].includes(batch.mode) && reason &&
    report.revision === batch.candidate && report.base === batch.live &&
    selected &&
    report.selection.ui && report.selection.core && report.selection.coreGroups.includes('all') &&
    report.selectionDigest === pending.selectionDigest && report.repairRoute.action === 'selected-review',
    'Parallel review requires the matching selection and ordinary owner-controlled batch.');
  const final = reviewBranch(batch.candidate,!everyday);
  const review = {final,seal:'pending-local',coverage:report.summary,pending:pending.pending,
    ...retirement.enrollment(batch,report),
    ...(everyday ? {everydayReason:reason,history} : {fullReviewReason:reason})};
  if (batch.review) assert(JSON.stringify(batch.review) === JSON.stringify(review),
    'Another review or plan has already been reserved.');
  return review;
}

// Both branches are verification only. A non-hash marker prevents an older
// queue from accepting the reservation for promotion before local completion.
function startParallel(sha, reason, everyday=false) {
  const batch = getActive(sha);
  assertMain(batch);
  requireHeldSupplementEvidence(batch);
  const snapshot = () => pendingEvidence(sha,batch.live,batch.folder);
  const before = snapshot();
  const report = candidateReport(batch,before.plan,undefined,!everyday);
  const history=everyday && batch.previous ? everydayHistory(batch,report) : [];
  const review = parallelReview(batch,before,report,reason,everyday,history);
  const ref = 'refs/heads/'+review.final;
  const existing = reviewRefHead(git('ls-remote','--refs','origin',ref),review.final);
  assert(!existing || (batch.review && existing===sha),'Unreserved or mismatched remote review.');
  const current = snapshot();
  assert(JSON.stringify(before.pending) === JSON.stringify(current.pending) &&
    getActive(sha).oid === batch.oid,'Local inputs or reservation changed during review setup.');
  if (!batch.review) updateBatch(batch,{review});
  if (!existing) {
    git('push','origin',sha+':'+ref);
    event(batch,'dispatch');
  }
  return {candidate:sha,reviewBranch:review.final,started:!existing,pendingLocal:true,published:false};
}

function finishParallel(batch,evidence,report,existing) {
  const everyday=Boolean(batch.review.everydayReason);
  assert(!everyday || batch.mode==='quick' && report.summary.path==='Everyday' &&
    report.automatic?.path==='Everyday' && report.selection?.everyday && report.selection.tier==='focused' &&
    (!batch.previous || batch.review.history?.some(item=>item.source===batch.previous)),
    'Missing automatic Everyday proof or preceding history.');
  assert(batch.review.seal === 'pending-local' && batch.review.final === reviewBranch(batch.candidate,!everyday) &&
    existing === batch.candidate && evidence.revision === batch.candidate && evidence.base === batch.live &&
    evidence.selectionDigest === report.selectionDigest &&
    JSON.stringify(batch.review.coverage) === JSON.stringify(report.summary),
    'Missing exact remote review or changed verification scope.');
  parallelBinding(evidence,batch.review.pending);
  const {pending,...review}=batch.review;
  return {...review,seal:evidence.seal,parallel:true};
}

function push(sha, phase = 'final', request = {}, readRuns = reviewRuns, readComparison = readRepairComparison) {
  assert(phase === 'final', pushUsage);
  const batch = getActive(sha);
  assertMain(batch);
  if (request.joinOnly) assert(batch.review?.pending && batch.review.seal==='pending-local' &&
    batch.review.final===request.branch,'Expected an existing pending review. No dispatch allowed.');
  const evidence = requireEvidence('combined', sha, batch.live);
  requireHeldSupplementEvidence(batch);
  if (batch.exactRepair) requireExactRepairEvidence(batch.exactRepair, batch.previous, sha);
  const { flag, run, attempt } = request;
  assert(!flag || flag === '--full' || flag === '--repair-proof', pushUsage);
  const ordinary = reviewBranch(sha, ['full', 'rollback'].includes(batch.mode));
  const requested = flag === '--repair-proof' ? repairReviewBranch(sha, run, attempt)
    : flag === '--full' ? reviewBranch(sha, true) : null;
  const recorded = batch.review?.final;
  if (recorded) {
    assert(batch.review.pending || batch.review.seal === evidence.seal, 'Review preflight changed. Reconcile this candidate.');
    const repair = parseRepairReviewBranch(recorded);
    assert((repair ? repair.source === sha : [ordinary, reviewBranch(sha, true)].includes(recorded)) &&
      (!requested || requested === recorded), 'The recorded final review differs. Reconcile this candidate before choosing another route.');
  }
  const branch = recorded || requested || ordinary;
  const comparison = parseRepairReviewBranch(branch);
  let coverage, finalReport, history;
  if (needsReport(batch)) {
    const report = candidateReport(batch,evidence.plan,evidence,branch === reviewBranch(sha,true));
    finalReport = report;
    if (!recorded && !comparison && batch.previous) {
      const route = report.repairRoute;
      console.error('Review selection — ' + JSON.stringify(route));
      requireReviewReason(route, request);
    }
    assert(evidence.selectionDigest === report.selectionDigest,
      'Selection or discovery changed. Repeat combined evidence for this route before review.');
    // A protected comparison uses its own independently verified parent/child union.
    if (!comparison) coverage = report.summary;
  }
  const ref = 'refs/heads/' + branch;
  const existing = reviewRefHead(git('ls-remote', '--refs', 'origin', ref), branch);
  assert(!existing || existing === sha, 'The exact review branch points to a different revision.');
  if (batch.review?.pending) {
    const review = finishParallel(batch,evidence,finalReport,existing);
    updateBatch(batch,{review});
    return {candidate:sha,reviewBranch:branch,phase,started:false,joined:true,published:false};
  }
  if ((!existing || !recorded && (comparison || finalReport?.summary.path==='Everyday')) &&
      (comparison || !recorded && !flag && batch.previous)) {
    const previous = batch.previous ? record(prefix + 'attempts/' + batch.previous) : null;
    assert(!batch.previous || previous, 'The preceding candidate record is missing. Use --full to review this candidate in full.');
    assert(!previous || previous.candidate === batch.previous, 'The archived review does not match the preceding candidate.');
    const raw = previous ? git('diff', '--raw', '--no-abbrev', '--no-renames', '-z', previous.candidate, sha, '--') : '';
    if (comparison || raw) {
      const leaf = previous && repairTestLeaf(previous.candidate, sha, raw);
      const failed = priorFullFailure(previous, readRuns);
      if (comparison) {
        assert(failed, 'Repair proof requires a current completed failed full review of the immediately preceding candidate. Use --full if uncertain.');
        assert(leaf && batch.live === previous.live,
          'Repair proof requires a direct child with a single existing browser-test leaf change and the same live baseline. Use --full if uncertain.');
        assert(batch.exactRepair, 'Use repair with the reviewed leaf to bind its exact developer receipt before repair review.');
        const proof = readComparison(sha, comparison);
        assert(proof.source === sha && proof.parent === previous.candidate &&
          String(proof.run) === comparison.run && String(proof.attempt) === comparison.attempt &&
          String(proof.parentRun) === String(failed.id) && String(proof.parentAttempt) === String(failed.run_attempt),
        'Repair proof must match this child and the current completed failed full review of its parent. Use --full if uncertain.');
      } else if (finalReport?.summary.path==='Everyday' && (previous.review?.coverage?.path==='Comprehensive' ||
          finalReport.selection.everyday?.superseded)) {
        history=everydayHistory(batch,finalReport,readRuns);
      } else if (failed) {
        const fallback = 'To run the full review, use push ' + sha + ' --full.';
        const repair = leaf && batch.exactRepair && batch.live === previous.live
          ? ' For repair-only review, obtain a successful comparison for full run ' + failed.id + ' attempt ' +
            failed.run_attempt + ', then use push ' + sha + ' --repair-proof <comparison-run> <attempt>.' : '';
        throw Error('The preceding full review failed. ' + fallback + repair);
      }
    }
  }
  // Reserve the route only after preflight. Different review refs could both
  // trigger Actions if the active batch were updated after the push.
  if (!recorded) {
    try { updateBatch(batch, { review: { final: branch, seal: evidence.seal, ...(coverage ? {coverage} : {}),
      ...(!existing && !comparison ? retirement.enrollment(batch,finalReport) : {}),
      ...(history ? {history} : {}), ...(request.reason ? {fullReviewReason:request.reason} : {}) } }); }
    catch (error) {
      throw Error('Could not reserve the review route. Inspect the active batch and retry its recorded route.', { cause: error });
    }
  }
  if (!existing) git('push', 'origin', sha + ':' + ref);
  if (!existing) event(batch,'dispatch');
  return { candidate: sha, reviewBranch: branch, phase, started: !existing, published: false };
}
function compareSupplementInputs(sha, replacement, supplements) {
  exact(sha);
  exact(replacement);
  assert(supplements.length && supplements.length === new Set(supplements).size,
    'Supply distinct exact reviewed supplement SHAs.');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-held-inputs-'));
  const env = { ...process.env, GIT_INDEX_FILE: path.join(directory, 'index') };
  try {
    command('git', ['read-tree', sha], { env });
    for (const supplement of supplements) {
      single(supplement);
      const parent = git('rev-parse', supplement + '^');
      assert(ancestor(sha, parent), 'A reviewed supplement must be based on the held candidate or its descendant.');
      const patch = execFileSync('git', ['diff', '--binary', '--full-index', '--no-renames',
        parent, supplement, '--', ...heldPaths], { maxBuffer: 32 * 1024 * 1024 });
      assert(patch.length, 'Reviewed supplement has no protected game input change: ' + supplement);
      try { command('git', ['apply', '--cached', '--binary'], { env, input: patch }); }
      catch { throw Error('Reviewed supplement does not apply to the protected game inputs in order: ' + supplement); }
    }
    assert(!command('git', ['diff', '--cached', '--name-only', replacement, '--', ...heldPaths], { env }),
      'Reviewed supplements do not reproduce the exact protected game input changes.');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}
function supplementEvidence(sha, replacement, supplements, expected) {
  const read = (kind, source, base, seal) => expected ? requireFrozenHeldEvidence(kind, source, base, seal)
    : requireEvidence(kind, source, base);
  const reviewed = read('combined', replacement, sha, expected?.seal);
  assert(JSON.stringify(reviewed.plan.supplements) === JSON.stringify(supplements),
    'The combined adoption receipt must name the exact reviewed supplements in order.');
  const sources = supplements.map((source, index) => {
    const evidence = read('developer', source, git('rev-parse', source + '^'), expected?.sources[index].seal);
    return { sha: source, seal: evidence.seal };
  });
  return { from: sha, to: replacement, seal: reviewed.seal, sources };
}
function requireHeldSupplementEvidence(batch) {
  const reviews = batch.heldInputReviews || [];
  for (const review of reviews)
    supplementEvidence(review.from, review.to, review.sources.map(source => source.sha), review);
  const latest = reviews.at(-1);
  if (latest)
    assert(!git('diff', '--name-only', latest.to, batch.candidate, '--', ...heldPaths),
      'Protected game inputs changed after the last reviewed held-candidate supplement.');
  return reviews.reduce((count, review) => count + 1 + review.sources.length, 0);
}

function requireExactRepairEvidence(repair, parent, source) {
  assert(repair.parent === parent && repair.source === source && /^[a-f0-9]{64}$/.test(repair.seal || '') &&
    repairTestLeaf(parent, source), 'The recorded exact repair does not match its candidate, parent and developer seal.');
  return requireEvidence('developer', source, parent, { expectedSeal: repair.seal });
}

function resumeHeld(sha, replacement, { live, supplements = [], exactRepair }) {
  const { oid, review, verification, promotion, exactRepair: priorRepair, ...batch } = getActive(sha);
  requireHeldSupplementEvidence(batch);
  const main = git('rev-parse', 'origin/main');
  assert(sha !== exact(replacement) && ancestor(sha, replacement) && ancestor(main, replacement),
    'The new held candidate must descend from the old candidate and current main.');
  assert(ancestor(batch.live, exact(live)) && ancestor(live, replacement),
    'The verified live baseline must descend from the held live stamp and precede the successor.');
  const inputsDiffer = git('diff', '--name-only', sha, replacement, '--', ...heldPaths);
  let adoption;
  if (supplements.length) {
    compareSupplementInputs(sha, replacement, supplements);
    adoption = supplementEvidence(sha, replacement, supplements);
  } else {
    assert(!inputsDiffer, 'A held-candidate replacement must preserve its exact game inputs or name reviewed supplements.');
  }
  if (exactRepair) {
    assert(!supplements.length && live === batch.live, 'An exact repair must keep the held comparison and game inputs.');
    requireExactRepairEvidence(exactRepair, sha, replacement);
  }
  assert(git('cat-file', '-t', replacement + ':.github/workflows/verify.yml') === 'blob' &&
    git('cat-file', '-t', replacement + ':.github/workflows/publish-approved.yml') === 'blob',
  'The replacement must include the verification and approval workflows.');
  const previous = prefix + 'attempts/' + sha;
  const archived = lookup(previous);
  assert(!archived || archived === oid, 'The archived held stamp differs from the active batch.');
  if (!archived) git('update-ref', previous, oid, zero);
  return activate({ ...batch, releaseId: releaseIdentity(batch), candidate: replacement, parent: main, previous: sha,
    live, historicalLive: batch.historicalLive || batch.live, pushStarted: false, folder: null, held: true,
    ...(exactRepair ? { exactRepair, repairs: [...batch.repairs, replacement] } : {}),
    ...(adoption ? { heldInputReviews: [...(batch.heldInputReviews || []), adoption] } : {}) }, oid);
}
function abandon(sha) {
  const batch = getActive(sha);
  const head = git('rev-parse', 'origin/main');
  assert(!ancestor(sha, head) && (!batch.pushStarted || !ancestor(head, sha)), 'A submitted candidate must be reconciled.');
  if (batch.previous) {
    const previous = record(prefix + 'attempts/' + batch.previous);
    assert(previous, 'Missing previous batch receipt.');
    git('update-ref', activeRef, previous.oid, batch.oid);
  } else git('update-ref', '-d', activeRef, batch.oid);
  discardWorktree(batch.folder, batch.candidate);
  event(batch,'abandoned');
  return { discardedUnpushedCandidate: sha };
}
function complete(batch, evidence) {
  const done = tag(batch.candidate, { candidate: batch.candidate, ...evidence });
  const updates = ['start', 'delete ' + activeRef + ' ' + batch.oid,
    'create ' + prefix + 'finished/' + batch.candidate + ' ' + done];
  for (const item of batch.items) {
    updates.push('delete ' + prefix + 'ready/' + item.sha + ' ' + item.oid,
      'create ' + prefix + 'done/' + item.sha + ' ' + done);
  }
  updates.push('prepare', 'commit', '');
  command('git', ['update-ref', '--stdin'], { input: updates.join('\n') });
  if (evidence.hosted) event(batch,'hosted',{result:'success'});
  else event(batch,'verification-only',{result:'success'});
  discardWorktree(batch.folder, batch.candidate);
}
const gh = (...args) => JSON.parse(command('gh', args));
function readRunPages(endpoint) {
  return gh('api', '--paginate', '--slurp', endpoint);
}
function summarizeRun(run) {
  return { databaseId: run.id, headSha: run.head_sha, attempt: run.run_attempt, status: run.status, conclusion: run.conclusion, url: run.html_url };
}
function runsForCandidate(sha, workflow = 'pages.yml', branch = 'main', event = 'push') {
  const runs = repositoryRuns(repository(), { head_sha: sha, branch, event }, readRunPages);
  return candidateRuns(runs, sha, workflow, branch, event).map(summarizeRun);
}
function repository() {
  const { nameWithOwner } = gh('repo', 'view', '--json', 'nameWithOwner');
  assert(/^[\w.-]+\/[\w.-]+$/.test(nameWithOwner || ''), 'Cannot identify the GitHub repository.');
  return nameWithOwner;
}
function exactRun(id, attempt, revision, workflow, branch, repo = repository()) {
  assert(/^[1-9]\d*$/.test(id || '') && /^[1-9]\d*$/.test(attempt || ''), 'Use the exact Actions run ID and attempt.');
  const run = requiredRun(gh('api', 'repos/' + repo + '/actions/runs/' + id), workflow, revision, branch);
  assert(String(run.id) === id && String(run.run_attempt) === attempt &&
    run.head_repository?.full_name?.toLowerCase() === repo.toLowerCase(),
  'Actions run attempt or source repository changed.');
  return run;
}
function runArtifact(repo, run, name, id) {
  const { artifacts, total_count: count } = gh('api',
    'repos/' + repo + '/actions/runs/' + run.id + '/artifacts?name=' + name + '&per_page=2');
  assert(count === 1 && artifacts.length === 1, 'Expected one retained ' + name + ' artifact.');
  return artifactFor(artifacts, id ?? artifacts[0].id, name);
}
function verifiedCandidate(batch, id, attempt) {
  const repo = repository();
  const branch = batch.review?.final;
  assert(branch, 'Push final review before retrieving its evidence.');
  const run = exactRun(id, attempt, batch.candidate, VERIFICATION, branch, repo);
  const name = 'verified-candidate';
  const published = runArtifact(repo, run, name);
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-verify-receipt-'));
  try {
    command('gh', ['run', 'download', id, '--repo', repo, '--name', name, '--dir', directory]);
    const receipt = verificationReceipt(readJson(path.join(directory, 'verified-candidate.json')), batch, run);
    const selectionArtifact = runArtifact(repo, run, 'bw-selection');
    const selectionDir = path.join(directory, 'selection');
    command('gh', ['run', 'download', id, '--repo', repo, '--name', 'bw-selection', '--dir', selectionDir]);
    const selectionBytes = fs.readFileSync(path.join(selectionDir, 'selection.json'));
    const selection = JSON.parse(selectionBytes);
    const planHash = createHash('sha256').update(selectionBytes).digest('hex');
    if (batch.review.coverage)
      require('./deployment-policy').verifyHandoff(batch.review.coverage,selection,receipt);
    assert(planHash === receipt.planSha256 && selection.source === batch.candidate &&
      selection.ref === receipt.ref && selection.run === id && selection.purpose === receipt.purpose &&
      selection.base === receipt.coverageBase && selection.publishedBase === receipt.publishedBase &&
      JSON.stringify(selection.plan) === JSON.stringify(receipt.plan), 'Verification selection differs from its receipt.');
    exactRun(id, attempt, batch.candidate, VERIFICATION, branch, repo);
    assert(runArtifact(repo, run, name).id === published.id &&
      runArtifact(repo, run, 'bw-selection').id === selectionArtifact.id,
    'Verification artifacts changed while reading them.');
    assert(receipt.package || !gameChanged(batch), 'Final verification did not exercise a game package.');
    if (receipt.package) {
      assert(receipt.package.commit === batch.candidate, 'Final verification used a different game package.');
      pendingHash(receipt.package.htmlSha256);
      pendingHash(receipt.package.archiveSha256);
      assert(/^[1-9]\d*$/.test(String(receipt.packageArtifactId)), 'Final verification is missing its package artifact ID.');
      runArtifact(repo, run, 'verified-game-package', receipt.packageArtifactId);
    }
    return receipt;
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}
function gameChanged(batch) {
  return Boolean(git('diff', '--name-only', batch.live, batch.candidate, '--', ...gamePaths));
}
async function promote(sha, id, attempt, approvedArchive, approvalLink, approvedComparison) {
  const batch = getActive(sha);
  assert(!batch.review?.pending,'Local verification pending. Join the completed local receipt with push --full first.');
  assertMain(batch);
  const reference = approval(approvalLink);
  const evidence = requireEvidence('combined', sha, batch.live, { expectedSeal: batch.review?.seal });
  if (evidence.plan.localCoverage) {
    const local = batch.review?.coverage?.localCoverage;
    assert(local && local.decisionDigest === require('./deployment-policy').digest(evidence.plan.localCoverage),
      'Release coverage does not match the sealed local plan.');
  }
  requireHeldSupplementEvidence(batch);
  assert(batch.review?.final, 'Final verification must finish before promotion.');
  const receipt = verifiedCandidate(batch, id, attempt);
  const pkg = receipt.package;
  const archive = approvedArchive === 'none' ? null : pendingHash(approvedArchive);
  assert(archive === (pkg?.archiveSha256 ?? null),
    'Supply the approved archive SHA-256 from final verification, or none when verification produced no package.');
  const comparisonSha256 = receipt.repair?.comparisonSha256;
  assert(approvedComparison === comparisonSha256, 'Approval must bind the exact repair comparison digest when that path was used.');
  if (comparisonSha256) {
    const { repairRequest, verifyTrustedRepair } = require('./trusted-repair-proof');
    const variable = gh('api', 'repos/' + repository() + '/actions/variables/BW_REPAIR_CONTROL_SHA');
    const request = repairRequest(receipt.ref, sha);
    const actual = verifyTrustedRepair({request, control:variable.value, baseline:batch.live,
      archive, packageDigest:receipt.packageSha256});
    require('node:assert/strict').deepEqual(actual,receipt.repair,'The current trusted comparison differs from final verification.');
  }
  const previous = batch.promotion;
  if (previous) {
    requireSameApproval(previous, { run: id, attempt, approval: reference, preflight: evidence.seal, packageSha256: archive, comparisonSha256 });
    const state = promotionState(previous);
    if (state === 'verification-only') return { candidate: sha, promoted: true, published: false, dispatch: previous.dispatch };
    if (state === 'accepted')
      return { candidate: sha, publicationRequested: true, dispatchAlreadyStarted: true, dispatch: previous.dispatch };
    assert(state === 'unsent', 'Publication dispatch is ' + state + '. Run status to reconcile it before continuing.');
  }
  const live = await publishedSource();
  assert(live.commit === batch.live, 'Live changed since verification. Recheck the candidate and request new approval.');
  const manifest = pkg ? await hostedManifest(live.commit) : null;
  const game = publicationNeeded(pkg, live, manifest);
  const reread = pkg ? await publishedSource() : live;
  assert(reread.commit === live.commit && reread.htmlSha256 === live.htmlSha256,
    'Live changed while checking package equivalence.');
  const repo = game ? repository() : null;
  if (game) {
    requireIdle(activeReleases());
    assert(gh('api', 'user').login?.toLowerCase() === repo.split('/')[0].toLowerCase(),
      'The GitHub repository owner must dispatch approved publication.');
  }
  const promotion = { run: id, attempt, approval: reference, preflight: evidence.seal, game,
    ...(comparisonSha256 ? {comparisonSha256} : {}),
    htmlSha256: pkg?.htmlSha256 ?? null, packageSha256: archive, identicalLiveContents: Boolean(pkg && !game) };
  event(batch,'approval',{runId:Number(id),attempt:Number(attempt)});
  const dispatch = startPromotion(batch, promotion, {
    save: savePromotion,
    advance() {
      if (git('rev-parse', 'origin/main') !== sha) git('push', 'origin', sha + ':refs/heads/main');
      assert(git('ls-remote', '--refs', 'origin', 'refs/heads/main').split(/\s/)[0] === sha,
        'Main does not equal the approved source. Publication was not requested.');
    },
    submit: () => dispatchPublication(repo, sha, promotion),
  });
  if (dispatch.state === 'verification-only') return { candidate: sha, promoted: true, published: false, dispatch };
  assert(dispatch.state === 'accepted', dispatch.detail || 'Publication request did not return an accepted run.');
  return { candidate: sha, publicationRequested: true, dispatch };
}
function jobsFor(run) {
  return gh('run', 'view', String(run.databaseId), '--json', 'jobs').jobs;
}
function activeReleases() {
  // The new workflow can run on review branches before it exists on default main.
  const repo = repository();
  return ['queued', 'in_progress', 'pending', 'waiting', 'requested'].flatMap(status =>
    pendingPublications(repositoryRuns(repo, { branch: 'main', status }, readRunPages)).map(summarizeRun));
}
function requireIdle(runs) {
  assert(!runs.length, 'Release already underway. Wait for ' + runs.map(run => run.url).join(', '));
}
async function rollback(base, live, owner) {
  refresh();
  assert(owner, 'Run rollback in its owning release chat.');
  const active = record(activeRef);
  if (active) {
    assert(active.mode === 'rollback' && active.owner === owner && active.base === base && active.live === live,
      'A batch is already active. Resume its owner.');
    assert((await publishedSource()).commit === live || git('rev-parse', 'origin/main') === active.candidate,
      'Live changed. Review the recovery baseline.');
    return { candidate: active.candidate, restore: active.restore, prepared: true };
  }
  requireIdle(activeReleases());
  assert(git('rev-parse', 'origin/main') === exact(base) && (await publishedSource()).commit === exact(live),
    'Main or live changed. Refresh the inventory.');
  assert(ancestor(live, base) && lines(git('diff', '--name-only', live, base)).every(file => /\.md$/i.test(file)),
    'Main has unpublished changes. Reconcile them before recovery.');
  const receipt = readVerified(git);
  assert(receipt, 'Complete the first fully verified playable release before using rollback.');
  const paths = rollbackFiles(receipt.commit, live);
  assert(receipt.saveSourcesSha256 === saveSourcesHash(live), 'The published build changed save or packaging sources.');
  const result = { base, live, parent: base, ...assemble(base, []), mode: 'rollback', owner, items: [], repairs: [],
    restore: receipt.commit, manifestSha256: receipt.manifestSha256, workerSha256: receipt.workerSha256 };
  try {
    command('git', ['-C', result.folder, '--literal-pathspecs', 'restore', '--source=' + receipt.commit,
      '--staged', '--worktree', '--pathspec-from-file=-', '--pathspec-file-nul'], { input: paths.join('\0') + '\0' });
    markMode(result, 'rollback', '\nBrasswake-Restore: ' + receipt.commit + '\nBrasswake-Recovery-Live: ' + live +
      '\nBrasswake-Recovery-Manifest: ' + receipt.manifestSha256 + '\nBrasswake-Recovery-Worker: ' + receipt.workerSha256);
    refresh();
    assert(git('rev-parse', 'origin/main') === base && (await publishedSource()).commit === live,
      'Main or live moved while preparing recovery.');
  } catch (error) { discardWorktree(result.folder, result.candidate); throw error; }
  activate(result, zero);
  return { candidate: result.candidate, restore: receipt.commit, prepared: true };
}
function claimRetirement(batch, parent, request) {
  assert(batch.previous === parent.candidate && request.source === parent.candidate &&
    request.replacement === batch.candidate,'Wrong superseded review.');
  const previousRef = prefix+'attempts/'+exact(parent.candidate);
  const claimRef = prefix+'retirements/'+parent.candidate;
  const oid = tag(batch.candidate,request);
  command('git',['update-ref','--stdin'],{input:[
    'start','verify '+activeRef+' '+exact(batch.oid),'verify '+previousRef+' '+exact(parent.oid),
    'create '+claimRef+' '+oid,'prepare','commit',''].join('\n')});
}

// A new verification has already been dispatched. Cleanup is advisory and
// must never turn a successful push into a reason to submit another build.
async function retireCovered(result, owner, wait = true) {
  try {
    const batch = getActive(result.candidate);
    if (!batch.previous || !batch.review?.transfer) return result;
    const previousRef = prefix+'attempts/'+exact(batch.previous);
    const parent = record(previousRef);
    if (!parent?.review?.transfer) return {...result,retirement:{state:'earlier review protected'}};
    const claimRef = prefix+'retirements/'+parent.candidate;
    const repo = retirement.repo;
    const endpoint = 'repos/'+repo+'/actions/runs/';
    const list = (run,key) => {
      const page = gh('api',endpoint+run.id+(key === 'jobs' ? '/attempts/1' : '')+'/'+key+'?per_page=100');
      assert(page.total_count === page[key].length,'Incomplete review inventory.');
      return page[key];
    };
    if (result.started) console.error('Submitted '+batch.review.final+'. Checking predecessor coverage.');
    const outcome = await retirement.retire(parent,batch,{
      owner,ancestor,prior:()=>record(claimRef),
      access:()=>gh('repo','view','--json','nameWithOwner,viewerPermission'),
      runs:b=>candidateRuns(repositoryRuns(repo,{head_sha:b.candidate,branch:b.review.final,event:'push'},readRunPages),
        b.candidate,VERIFICATION,b.review.final,'push'),
      jobs:r=>list(r,'jobs'),artifacts:r=>list(r,'artifacts'),
      selection:r=>readReviewFile(repo,runArtifact(repo,r,'bw-selection'),'selection.json',r.run_started_at),
      read:(...args)=>readReviewFile(repo,...args),
      wait:wait ? ()=>require('node:timers/promises').setTimeout(15000) : null,
      claim:request=>{
        assertMain(batch);
        claimRetirement(batch,parent,request);
      },
      cancel:id=>command('gh',['api','--method','POST',endpoint+id+'/cancel'],{timeout:20000}),
    });
    return {...result,retirement:outcome};
  } catch {
    return {...result,retirement:{state:'check unavailable, inspect both runs'}};
  }
}

function status(batch) {
  if (batch.review?.transfer) {
    const {transfer,...review} = batch.review;
    batch = {...batch,review:{...review,transfer:{version:transfer.version}}};
  }
  const branch = batch.review?.final || batch.review?.targeted;
  const [run] = branch ? runsForCandidate(batch.candidate, VERIFICATION, branch) : runsForCandidate(batch.candidate);
  const publishRuns = ['submitting', 'accepted', 'unknown'].includes(promotionState(batch.promotion))
    ? runsForCandidate(batch.candidate, PUBLICATION, 'main', 'workflow_dispatch') : [];
  const jobs = run ? jobsFor(run) : [];
  return { batch, run, publishRuns, retryRoute: retryRoute(batch,run,jobs), handoffs: lines(git('for-each-ref', '--format=%(refname:strip=4)', prefix + 'sent/' + batch.candidate + '/')),
    jobs: jobs.map(({name, databaseId, status, conclusion, url, steps}) =>
    ({ name, databaseId, status, conclusion, url, siteUploaded: name === 'core' &&
      steps?.some(step => step.name === 'Upload site' && step.conclusion === 'success') })), ownership: batch.items.map(item =>
    ({ source: item.sha, owner: item.owner, files: changes(item.sha) })) };
}
function routeFailure(report, jobId, paths) {
  const job = report.jobs.find(row => String(row.databaseId) === jobId);
  assert(job && ['failure', 'timed_out'].includes(job.conclusion), 'Choose a failed job on the active candidate.');
  const matches = report.ownership.filter(item => item.files.some(file => paths.includes(file)));
  const owners = [...new Set(matches.map(item => item.owner))];
  if (owners.length !== 1 || owners[0] === 'release-owner') {
    return { action: 'investigate in deploy chat', job: job.url, matches };
  }
  const owner = owners[0];
  const delivered = report.handoffs.includes(jobId + '/' + owner);
  return { action: delivered ? 'follow existing handoff' : 'send to originating chat', owner, job: job.url,
    candidate: report.batch.candidate, sources: matches.map(item => item.source), paths };
}
function validateCompletion(batch, run, jobs) {
  assert(ancestor(batch.candidate, git('rev-parse', 'origin/main')), 'Candidate has not reached main.');
  if (!run) {
    const files = lines(git('diff', '--name-only', batch.base, batch.candidate));
    assert(files.length && files.every(file => file.endsWith('.md')), 'Waiting for exact-commit Actions.');
    return { docsOnly: true };
  }
  assert(run.headSha === batch.candidate && run.status === 'completed' && run.conclusion === 'success',
    'Exact-commit CI or hosted verification is incomplete.');
  assert(jobs.some(job => job.name === 'build' && job.conclusion === 'success'), 'Missing passing aggregate.');
  const deploy = jobs.find(job => job.name === 'deploy');
  assert(deploy && ['success','skipped'].includes(deploy.conclusion), 'Missing publication decision.');
  if (jobs.some(job => job.siteUploaded)) assert(deploy.conclusion === 'success', 'Hosted verification is required for the uploaded game.');
  return { run: run.url, hosted: deploy.conclusion === 'success' };
}
function validatePromotedCompletion(batch, run, jobs, receipt) {
  assert(batch.promotion && ancestor(batch.candidate, git('rev-parse', 'origin/main')),
    'The approved candidate has not reached main.');
  if (!batch.promotion.game) return { verificationRun: batch.promotion.run, hosted: false, verificationOnly: true,
    ...(batch.promotion.identicalLiveContents ? { identicalLiveContents: true } : {}) };
  requiredRun(run, PUBLICATION, batch.candidate, 'main');
  requireAcceptedRun(batch.promotion, run);
  assert(jobs.some(job => job.name === 'prepare' && job.conclusion === 'success') &&
    jobs.some(job => job.name === 'deploy' && job.conclusion === 'success'),
  'Approval-only publication did not complete its guarded deploy.');
  assert(receipt?.commit === batch.candidate && receipt.playable === true &&
    receipt.htmlSha256 === batch.promotion.htmlSha256,
  'Hosted playable evidence differs from the approved verification package.');
  return { run: run.html_url, verificationRun: batch.promotion.run, hosted: true, htmlSha256: receipt.htmlSha256 };
}
function repairCoverage(before, verified) {
  const trailer = key => git('show', '-s', '--format=%(trailers:key=Brasswake-Batch-' + key + ',valueonly)', 'HEAD');
  const base = trailer('Base'), live = trailer('Live');
  if (!base && !live) return '';
  assert(ancestor(exact(base), exact(before)) && ancestor(before, 'HEAD') && ancestor(exact(live), base) &&
    ancestor(live, exact(verified)), 'Repair coverage must include the original batch and verified live baseline.');
  return 'BW_DIFF_BASE=' + base + '\nBW_BATCH_LIVE_BASE=' + live + '\n';
}
function hostedReceipt(run, sha, requirePlayable) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-live-receipt-'));
  try {
    command('gh', ['run', 'download', String(run.databaseId), '--name', 'live-verification', '--dir', directory]);
    const file = path.join(directory, 'work', requirePlayable ? 'live-playable.json' : 'live-release.json');
    const receipt = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert(receipt.commit === sha && /^[0-9a-f]{64}$/.test(receipt.htmlSha256) &&
      (!requirePlayable || receipt.playable === true), 'Hosted receipt does not match the candidate.');
    return receipt;
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
}
async function joinPendingReview(plan,owner,active=getActive,refreshMain=refresh,readLive=publishedSource,submit=push) {
  const current=active(plan.revision);
  assert(owner && current.owner===owner && current.live===plan.base && current.candidate===plan.revision,
    'Local release identity changed before join.');
  if (!current.review?.pending)
    return {joined:false,started:false,reason:'No pending review. Check queue before submitting.'};
  assert(current.review.seal==='pending-local' && current.review.final,'Invalid pending review.');
  refreshMain();
  assert((await readLive()).commit===current.live,'Live changed before join.');
  const join=submit(plan.revision,'final',{joinOnly:true,branch:current.review.final});
  assert(join.joined && join.started===false && join.published===false,'Unexpected join result.');
  return join;
}

async function cli([action, ...args]) {
  const currentOwner = process.env.CODEX_THREAD_ID;
  switch (action) {
    case 'resources': {
      const ops=require('./release-operations');
      return ops.assembly(exact(args[0] || git('rev-parse','HEAD')));
    }
    case 'rehearse': {
      assert(args.length===1,'Use rehearse <candidate>.');
      const batch=getActive(exact(args[0]));
      assertReleaseOwner(batch,currentOwner);
      assert(currentOwner && batch.folder && !batch.pushStarted && !batch.review,'Use the pre-review owner checkout.');
      const common=git('rev-parse','--path-format=absolute','--git-common-dir');
      return require('./release-operations').rehearse(batch.folder,batch.candidate,
        path.join(common,'brasswake-evidence'),require('./verification-receipt').claim);
    }
    case 'ci-base': {
      const env = repairCoverage(process.env.BW_DIFF_BASE, process.env.BW_RELEASE_BASE);
      if (env) fs.appendFileSync(process.env.GITHUB_ENV, env);
      return { repair: Boolean(env) };
    }
    case 'preview-recovery':
    case 'recover-groups':
    case 'evidence': {
      const plan = readJson(args[0]);
      const four = action === 'evidence' && args.includes('--workers=4');
      const joinPending=action==='evidence' && args.includes('--join-pending');
      if (action === 'evidence') assert(args.slice(1).every(arg=>['--full','--workers=4','--join-pending'].includes(arg)),
        'Use evidence <plan.json> [--full] [--workers=4] [--join-pending].');
      const active = plan.kind === 'combined' && record(activeRef);
      const batch = active && active.candidate === plan.revision && needsReport(active) ? active : null;
      const archive = action === 'evidence' ? undefined : {seal:args[1], invocation:args[2]};
      if (archive) {
        assert(args.length === 3 && batch && !batch.review && !batch.pushStarted && batch.live === plan.base,
          'Use a pre-review active plan, direct historical seal and recorded original call ID.');
        assertReleaseOwner(batch,currentOwner);
      }
      const start = new Date().toISOString();
      if (joinPending) assert(batch && currentOwner && batch.owner===currentOwner && batch.live===plan.base,
        'Only the active combined owner can join an existing review.');
      if (four && batch) assertReleaseOwner(batch,currentOwner);
      const report = batch && candidateReport(batch,plan,undefined,action==='evidence' && args.includes('--full'));
      if (action === 'preview-recovery')
        return runEvidence(plan,{selectionDigest:report.selectionDigest,archive,preview:true});
      if (report) {
        event(batch,'plan',report.summary.targetMinutes ? {path:report.summary.path} : {});
        console.error('Testing path — ' + report.summary.path + '. ' + report.reason);
        console.error('Rehearsal before overlap — '+JSON.stringify(require('./verification-receipt').rehearsal(plan)));
      }
      if (batch) event(batch,'local',{at:start,result:'pending'});
      let result;
      try { result = runEvidence(plan,{selectionDigest:report?.selectionDigest,archive,...(four ? {workers:4} : {})}); }
      catch (error) {
        if (batch) event(batch,'local',{start,result:'interrupted',cause:'interrupted'});
        throw error;
      }
      if (batch) event(batch,'local',{start,result:result.blockers.length ? 'failure' : 'success'});
      if (result.blockers.length) {
        console.log(JSON.stringify({ receipt: result.file, blockers: result.blockers }, null, 2));
        throw Error('Verification evidence is incomplete.');
      }
      // No shell pipeline, polling or stderr parsing. Only a successful
      // local writer may take this branch. Never start a new review here.
      const join=joinPending && await joinPendingReview(plan,currentOwner);
      return { receipt: result.file, seal: result.seal, revision: result.revision, ...(join ? {join} : {}),
        ...(report ? {route:report.summary,resumed:result.resumed} : {}) };
    }
    case 'local-plan': {
      assert(args.length===2, 'Use local-plan <candidate> <original-combined.json>.');
      const batch = getActive(args[0]);
      const report = candidateReport(batch,readJson(args[1]),undefined,false,true);
      const {plan,delegated,reason} = report.localPlan;
      console.error(report.summary.path+' · '+reason+' '+delegated.length+' local duplicates moved to GitHub.');
      for (const item of delegated) console.error(item.profile+' '+item.title+' · '+item.reason);
      return plan;
    }
    case 'path': {
      const batch = getActive(args[0]);
      const plan=args[1] ? readJson(args[1]) : undefined;
      return {...candidateReport(batch,plan),...(plan ? {rehearsal:require('./verification-receipt').rehearsal(plan)} : {})};
    }
    case 'migration-check': {
      const active = record(activeRef);
      const ready = records('ready').map(item => ({sha:item.sha, status:evidenceStatus(item)}));
      if (active) {
        requireHeldSupplementEvidence(active);
        if (active.review?.seal)
          requireEvidence('combined',active.candidate,active.live,{expectedSeal:active.review.seal});
      }
      return {active:active?.candidate || null,ready,blocked:ready.filter(item=>item.status === 'blocked')};
    }
    case 'check-evidence': {
      const [kind, sha, base] = args;
      if (kind === 'held') {
        assert(!base && args.length === 2, 'Use check-evidence held <candidate>.');
        return { candidate: sha, frozenReceipts: requireHeldSupplementEvidence(getActive(sha)) };
      }
      const result = requireEvidence(kind, sha, base || (kind === 'developer'
        ? git('rev-parse', exact(sha) + '^') : getActive(sha).live));
      return { receipt: result.file, seal: result.seal, revision: result.revision, files: result.files };
    }
    case 'ready': return ready(args[0], args[1], currentOwner, args.slice(2));
    case 'adopt': return ready(args[0], args[1], args[2], args.slice(3));
    case 'list': {
      git('fetch', '--no-tags', 'origin');
      const { commit } = await publishedSource();
      return { ...inventory(git('rev-parse', 'origin/main'), commit), running: activeReleases(), fullyVerified: readVerified(git) };
    }
    case 'full-test': {
      const batch = getActive(args[0]);
      assert(batch.mode === 'full', 'Stage a full review batch and record its combined preflight before Full test.');
      assert(args.length === 1, 'Use full-test <candidate>.');
      return cli(['push', batch.candidate]);
    }
    case 'rollback': return rollback(args[0], args[1], currentOwner);
    case 'prepare':
      refresh();
      requireIdle(activeReleases());
      {
        const [flag, ...rest] = args;
        const mode = flag === '--full' ? 'full' : ['--quick','--auto'].includes(flag) ? 'quick' : undefined;
        assert(!mode || currentOwner, 'Select the publication mode from its owning release chat.');
        const [base, live, ...shas] = mode ? rest : args;
        assert((await publishedSource()).commit === live, 'Live changed. Refresh the inventory.');
        return prepare(base, live, shas, mode);
      }
    case 'history-check': {
      assert(args.length===2,'Use history-check <candidate> <combined-plan.json>.');
      const batch=getActive(exact(args[0]));
      const report=candidateReport(batch,readJson(args[1]));
      return {candidate:batch.candidate,history:everydayHistory(batch,report)};
    }
    case 'parallel': {
      const everyday=args[1]==='--everyday';
      const {sha,flag,reason}=reviewPushArgs(everyday ? [args[0],'--full',...args.slice(2)] : args);
      assert(flag==='--full' && reason && currentOwner,'Use parallel <candidate> --full or --everyday with --reason "why" from the release owner.');
      refresh();
      const batch=getActive(sha);
      assertReleaseOwner(batch,currentOwner);
      assert((await publishedSource()).commit===batch.live,'Live changed. Reconcile before review.');
      const submission = startParallel(sha,reason,everyday);
      return retireCovered(submission,currentOwner,submission.started);
    }
    case 'push': {
      const request = reviewPushArgs(args);
      refresh();
      const { sha } = request;
      const batch = getActive(sha);
      assertReleaseOwner(batch, currentOwner);
      requireEvidence('combined', sha, batch.live);
      const live = (await publishedSource()).commit;
      assert(live === batch.live, 'Live changed. Reconcile the comparison before pushing for review.');
      const submission = push(sha,'final',request);
      return submission.joined ? submission : retireCovered(submission,currentOwner,submission.started);
    }
    case 'retire-covered': {
      assert(args.length === 1 && currentOwner,'Use retire-covered <active candidate> as the release owner.');
      const batch = getActive(exact(args[0]));
      assertReleaseOwner(batch,currentOwner);
      assert(batch.previous && batch.review?.transfer,'No enrolled replacement.');
      refresh();
      assert((await publishedSource()).commit === batch.live,'Changed live base.');
      return retireCovered({candidate:batch.candidate},currentOwner,false);
    }
    case 'promote':
      refresh();
      assert(currentOwner, 'Promote in the owning release chat after Casey approves that exact revision.');
      assertReleaseOwner(getActive(args[0]), currentOwner);
      return promote(...args);
    case 'promote-recover': {
      const batch = getActive(args[0]);
      assert(currentOwner, 'Recover in the owning release chat.');
      assertReleaseOwner(batch, currentOwner);
      return { candidate: batch.candidate, dispatch: recoverPreparation(batch, savePromotion) };
    }
    case 'resume-held': {
      const [sha, successor, ...reviewed] = args;
      refresh();
      assertReleaseOwner(getActive(sha), currentOwner);
      assert(!reviewed.length || reviewed[0] === '--supplement' && reviewed.length > 1,
        'Use resume-held <held> <successor> [--supplement <sha> ...].');
      const { commit: live } = await publishedSource();
      return resumeHeld(sha, exact(successor), { live, supplements: reviewed.slice(1) });
    }
    case 'route': {
      const [sha, job, ...paths] = args;
      return routeFailure(status(getActive(sha)), job, paths);
    }
    case 'probe':
    case 'probe-recover': {
      const [candidate, repairSha, runId, attempt, jobId] = args;
      const batch = getActive(candidate);
      const report = status(batch);
      assert(report.run && String(report.run.databaseId) === runId && /^\d+$/.test(attempt) &&
        report.jobs.some(job => String(job.databaseId) === jobId && ['failure', 'timed_out'].includes(job.conclusion)),
        'Probe requires a failed job from the active candidate run.');
      assert(git('rev-parse', exact(repairSha) + '^') === candidate, 'Probe repair must be based on the exact candidate.');
      requireEvidence('developer', repairSha, candidate);
      assert(currentOwner && (currentOwner === batch.owner || (report.handoffs.includes(jobId + '/' + currentOwner) &&
        batch.items.some(item => item.owner === currentOwner))), 'Only the active release owner or its assigned repair chat can dispatch this probe.');
      const probe = path.join(git('rev-parse', '--show-toplevel'), 'game', 'test', 'repair-validation.js');
      assert(fs.existsSync(probe), 'Use a checkout of the active candidate containing the repair probe.');
      return { probe: command(process.execPath, [probe, action === 'probe' ? 'dispatch' : 'recover',
        '--candidate', candidate, '--repair', repairSha, '--run', runId, '--attempt', attempt, '--job', jobId], operatorGitOptions()) };
    }
    case 'sent': {
      const [sha, job, owner] = args;
      const batch = getActive(sha);
      assert(/^\d+$/.test(job) && batch.items.some(item => item.owner === owner), 'Unknown job ID or chat.');
      git('update-ref', prefix + 'sent/' + sha + '/' + job + '/' + owner, sha);
      return { job, owner };
    }
    case 'status': {
      const batch = record(activeRef);
      return batch ? status(batch) : { active: null };
    }
    case 'repair': {
      refresh();
      const batch = getActive(args[0]);
      assertReleaseOwner(batch, currentOwner);
      const { run, jobs } = status(batch);
      assert(run && (run.conclusion === 'failure' || jobs.some(job => ['failure','timed_out'].includes(job.conclusion))),
        'A repair requires a failed job on this exact candidate.');
      return repair(args[0], args.slice(1));
    }
    case 'abandon':
      refresh();
      assertReleaseOwner(getActive(args[0]), currentOwner);
      return abandon(args[0]);
    case 'finish': {
      refresh();
      const finished = record(prefix + 'finished/' + exact(args[0]));
      if (finished) return finished;
      const batch = getActive(args[0]);
      assertReleaseOwner(batch, currentOwner);
      if (batch.promotion) {
        let evidence;
        if (batch.promotion.game) {
          const repo = repository();
          const run = exactRun(args[1], args[2], batch.candidate, PUBLICATION, 'main', repo);
          requireAcceptedRun(batch.promotion, run);
          const owner = repo.split('/')[0].toLowerCase();
          assert(run.actor?.login?.toLowerCase() === owner && run.triggering_actor?.login?.toLowerCase() === owner,
            'Publication run was not approved by the repository owner.');
          const ghRun = { databaseId: run.id };
          runArtifact(repo, run, 'live-verification');
          const receipt = hostedReceipt(ghRun, batch.candidate, true);
          evidence = validatePromotedCompletion(batch, run, jobsFor(ghRun), receipt);
        } else {
          assert(promotionState(batch.promotion) === 'verification-only', 'Complete the approved verification-only promotion first.');
          evidence = validatePromotedCompletion(batch);
        }
        complete(batch, evidence);
        return evidence;
      }
      assert(!batch.review, 'Complete the explicit promotion before finishing a review batch.');
      const { run, jobs } = status(batch);
      const evidence = validateCompletion(batch, run, jobs);
      if (evidence.hosted) {
        // The exact run already exercised the hosted game. Its receipt remains
        // authoritative when a subsequent release is live before this chat resumes.
        let receipt;
        try { receipt = hostedReceipt(run, batch.candidate, Boolean(batch.mode)); }
        catch (error) {
          if (batch.mode) throw error;
          receipt = await publishedSource();
          assert(receipt.commit === batch.candidate, 'Cannot confirm the historical hosted receipt: ' + error.message);
        }
        evidence.htmlSha256 = receipt.htmlSha256;
      }
      complete(batch, evidence);
      return evidence;
    }
    default: throw Error('Use evidence, check-evidence, ready, adopt, list, prepare, push, promote, promote-recover, resume-held, status, repair, probe, probe-recover, route, sent, abandon, finish, full-test or rollback.');
  }
}
if (require.main === module) runCli().then(result => console.log(JSON.stringify(result, null, 2)))
  .catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { ready, inventory, prepare, push, abandon, repair, getActive, complete, validateCompletion,
  validatePromotedCompletion, requireIdle, changes, repairCoverage, routeFailure, authorizedLive, resumeHeld,
  compareSupplementInputs, savePromotion, clearGitEnvironment, installedAlias, reviewPushArgs, failedReview,
  verifyRepairControl, originalSelectionIsFull, readOriginalSelection, repairRoute, retryRoute, releaseIdentity, requireReviewReason,
  parallelReview,finishParallel,everydayHistory,claimRetirement,joinPendingReview };
