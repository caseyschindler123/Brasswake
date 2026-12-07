// A machine-local queue shared by all worktrees of the same Brasswake clone.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { publishedSource, isSHA } = require('./deployment-baseline');
const { readVerified, rollbackFiles, saveSourcesHash, trailer } = require('./release-verification');

const prefix = 'refs/brasswake/';
const activeRef = prefix + 'active';
const zero = '0'.repeat(40);
const lines = value => value.split('\n').filter(Boolean);

function command(program, args, options = {}) {
  return execFileSync(program, args, { encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 32 * 1024 * 1024, ...options }).trimEnd();
}
const git = (...args) => command('git', args);
function assert(condition, message) { if (!condition) throw Error(message); }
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
  const data = { sha, subject: subject(sha), owner, checks, dependencies };
  const ref = prefix + 'ready/' + sha;
  const previous = record(ref);
  if (previous) {
    const { oid, ...saved } = previous;
    assert(JSON.stringify(saved) === JSON.stringify(data), 'Commit already queued with different metadata.');
    return saved;
  }
  git('update-ref', ref, tag(sha, data), zero);
  return data;
}
function records(group) {
  return lines(git('for-each-ref', '--format=%(refname)', prefix + group + '/')).map(record);
}
function backlog(base) {
  const detached = lines(git('worktree', 'list', '--porcelain')).filter(line => line.startsWith('HEAD '))
    .map(line => exact(line.slice(5)));
  return lines(git('log', '--topo-order', '--format=%H %s', '--branches', '--remotes', ...detached, '--not', base));
}
function inventory(base, live) {
  assert(ancestor(exact(live), exact(base)), 'The verified live source diverges from origin/main.');
  const items = records('ready');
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
  try { git('update-ref', activeRef, tag(result.candidate, result), previous); }
  catch (error) { discardWorktree(result.folder, result.candidate); throw error; }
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
  assert(git('rev-parse', 'origin/main') === sha, 'Only the current main candidate can receive a release repair.');
  assert(fixes.length && new Set(fixes).size === fixes.length, 'Supply distinct, reviewed fix commits.');
  for (const fix of fixes) {
    single(fix);
    assert(git('rev-parse', fix + '^') === sha, 'Each fix must be based directly on the failed candidate.');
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
  const result = activate({ ...active, previous: sha, pushStarted: false, parent: sha, ...patch, repairs: [...active.repairs, ...fixes] }, oid);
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
function push(sha) {
  const batch = getActive(sha);
  const head = git('rev-parse', 'origin/main');
  if (head === sha) return { candidate: sha, pushed: true };
  assert(head === batch.parent && ancestor(head, sha), 'Main moved. Stop before publishing.');
  if (!batch.pushStarted) {
    const { oid, ...saved } = batch;
    git('update-ref', activeRef, tag(sha, { ...saved, pushStarted: true }), oid);
  }
  git('push', 'origin', sha + ':refs/heads/main');
  return { candidate: sha, pushed: true };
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
  discardWorktree(batch.folder, batch.candidate);
}
const gh = (...args) => JSON.parse(command('gh', args));
function runsForCandidate(sha) {
  return gh('run', 'list', '--workflow', 'pages.yml', '--branch', 'main', '--event', 'push', '--commit', sha,
    '--json', 'databaseId,headSha,status,conclusion,url');
}
function jobsFor(run) {
  return gh('run', 'view', String(run.databaseId), '--json', 'jobs').jobs;
}
function activeReleases() {
  // Query each unfinished state separately so older active runs survive a busy history.
  return ['queued', 'in_progress', 'pending', 'waiting', 'requested'].flatMap(status =>
    gh('run', 'list', '--workflow', 'pages.yml', '--branch', 'main', '--status', status, '--limit', '100',
      '--json', 'event,status,url,displayTitle').filter(run => run.event === 'push' ||
        (run.event === 'workflow_dispatch' && !run.displayTitle.startsWith('Validate Brasswake without publication'))));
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
    return push(active.candidate);
  }
  requireIdle(activeReleases());
  assert(git('rev-parse', 'origin/main') === exact(base) && (await publishedSource()).commit === exact(live),
    'Main or live changed. Refresh the inventory.');
  assert(ancestor(live, base) && lines(git('diff', '--name-only', live, base)).every(file => /\.md$/i.test(file)),
    'Main has unpublished changes. Reconcile them before recovery.');
  const receipt = readVerified();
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
  return { ...push(result.candidate), restore: receipt.commit };
}
function status(batch) {
  const [run] = runsForCandidate(batch.candidate);
  const jobs = run ? jobsFor(run) : [];
  return { batch, run, handoffs: lines(git('for-each-ref', '--format=%(refname:strip=4)', prefix + 'sent/' + batch.candidate + '/')),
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
async function cli([action, ...args]) {
  const currentOwner = process.env.CODEX_THREAD_ID;
  switch (action) {
    case 'ci-base': {
      const env = repairCoverage(process.env.BW_DIFF_BASE, process.env.BW_RELEASE_BASE);
      if (env) fs.appendFileSync(process.env.GITHUB_ENV, env);
      if (trailer('Mode') === 'quick') {
        const verified = readVerified();
        if (verified && ancestor(verified.commit, process.env.BW_RELEASE_BASE))
          fs.appendFileSync(process.env.GITHUB_ENV, 'BW_FULL_BASE=' + verified.commit + '\n');
      }
      return { repair: Boolean(env) };
    }
    case 'ready': return ready(args[0], args[1], currentOwner, args.slice(2));
    case 'adopt': return ready(args[0], args[1], args[2], args.slice(3));
    case 'list': {
      git('fetch', '--no-tags', 'origin');
      const { commit } = await publishedSource();
      return { ...inventory(git('rev-parse', 'origin/main'), commit), running: activeReleases(), fullyVerified: readVerified() };
    }
    case 'full-test': {
      refresh();
      const sha = exact(args[0] || git('rev-parse', 'origin/main'));
      assert(ancestor(sha, 'origin/main'), 'Validation requires an exact SHA from fetched main.');
      return { candidate: sha, dispatch: command('gh', ['workflow', 'run', 'pages.yml', '--ref', 'main',
        '-f', 'scope=full', '-f', 'publish=false', '-f', 'source=' + sha]) };
    }
    case 'rollback': return rollback(args[0], args[1], currentOwner);
    case 'prepare':
      refresh();
      requireIdle(activeReleases());
      {
        const [flag, ...rest] = args;
        const mode = flag === '--full' ? 'full' : flag === '--quick' ? 'quick' : undefined;
        assert(!mode || currentOwner, 'Select the publication mode from its owning release chat.');
        const [base, live, ...shas] = mode ? rest : args;
        assert((await publishedSource()).commit === live, 'Live changed. Refresh the inventory.');
        return prepare(base, live, shas, mode);
      }
    case 'push': {
      refresh();
      const batch = getActive(args[0]);
      assertReleaseOwner(batch, currentOwner);
      if (git('rev-parse', 'origin/main') !== batch.candidate) {
        requireIdle(activeReleases());
        // After a hosted-only failure, the failed candidate may already be live.
        const live = (await publishedSource()).commit;
        assert(authorizedLive(batch, live), 'Live changed. Reconcile before pushing.');
      }
      return push(args[0]);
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
      assert(currentOwner && (currentOwner === batch.owner || (report.handoffs.includes(jobId + '/' + currentOwner) &&
        batch.items.some(item => item.owner === currentOwner))), 'Only the active release owner or its assigned repair chat can dispatch this probe.');
      const probe = path.join(git('rev-parse', '--show-toplevel'), 'game', 'test', 'repair-validation.js');
      assert(fs.existsSync(probe), 'Use a checkout of the active candidate containing the repair probe.');
      return { probe: command(process.execPath, [probe, action === 'probe' ? 'dispatch' : 'recover',
        '--candidate', candidate, '--repair', repairSha, '--run', runId, '--attempt', attempt, '--job', jobId]) };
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
    default: throw Error('Use ready, adopt, list, prepare, push, status, repair, probe, probe-recover, route, sent, abandon, finish, full-test or rollback.');
  }
}
if (require.main === module) cli(process.argv.slice(2)).then(result => console.log(JSON.stringify(result, null, 2)))
  .catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { ready, inventory, prepare, push, abandon, repair, getActive, complete, validateCompletion, requireIdle, changes, repairCoverage, routeFailure, authorizedLive };
