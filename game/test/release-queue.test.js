const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const queue = require('./release-queue');
const { readVerified, rollbackFiles, saveSourcesHash, verifiedRef } = require('./release-verification');
const owner = '00000000-0000-4000-8000-000000000001';
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

function fixture(t) {
  const previous = process.cwd();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-queue-test-'));
  const remote = path.join(dir, 'origin.git');
  const work = path.join(dir, 'developer');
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
  return { work, base, commit, dir };
}

test('another worktree discovers held, ready, dependent and legacy commits; one selection reaches a bare remote', t => {
  const { base, commit, dir } = fixture(t);
  const held = commit('held.txt', 'held feature');
  const selected = commit('game.txt', 'selected feature');
  const dependent = commit('extra.txt', 'dependent feature');
  const legacy = commit('old.txt', 'legacy feature');
  queue.ready(held, 'held rule passed', owner);
  queue.ready(selected, 'selected rule passed', owner);
  assert.equal(queue.ready(selected, 'selected rule passed', owner).sha, selected);
  queue.ready(dependent, 'integration passed', owner, [selected]);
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
  queue.push(batch.candidate);
  queue.push(batch.candidate);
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
  const { base, commit } = fixture(t);
  const left = commit('README.md', 'left');
  git('switch', '-c', 'right', base);
  const right = commit('README.md', 'right');
  queue.ready(left, 'left checked', owner);
  queue.ready(right, 'right checked', owner);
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
  const { base, commit } = fixture(t);
  const source = commit('game.txt', 'selected feature');
  queue.ready(source, 'focused feature check', owner);
  const batch = queue.prepare(base, base, [source], 'full');
  const mode = sha => git('show', '-s', '--format=%(trailers:key=Brasswake-Mode,valueonly)', sha);
  assert.equal(mode(batch.candidate), 'full');
  assert.equal(git('diff', '--name-only', source, batch.candidate), '');
  queue.push(batch.candidate);
  git('switch', '--detach', batch.candidate);
  const fix = commit('game.txt', 'fixed feature');
  const repaired = queue.repair(batch.candidate, [fix]);
  assert.equal(repaired.mode, 'full');
  assert.equal(mode(repaired.candidate), 'full');
  assert.equal(repaired.previous, batch.candidate);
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
  const { base, commit } = fixture(t);
  const source = commit('feature.js', 'feature');
  queue.ready(source, 'local checks', owner);
  const first = queue.prepare(base, base, [source]);
  queue.push(first.candidate);
  assert.throws(() => queue.repair(first.candidate, [source]), /based directly/);
  git('switch', '--detach', first.candidate);
  const fix = commit('feature.js', 'repaired');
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
  queue.push(second.candidate);
  assert.equal(git('show', 'origin/main:feature.js'), 'repaired');
  assert.deepEqual(queue.changes(fix), ['feature.js']);
});

test('Markdown-only completion uses actual push paths; main drift prevents publishing an old choice', t => {
  const { base, commit } = fixture(t);
  const docs = commit('guide.md', 'docs');
  queue.ready(docs, 'reviewed diff', owner);
  const first = queue.prepare(base, base, [docs]);
  queue.push(first.candidate);
  const active = queue.getActive(first.candidate);
  queue.complete(active, queue.validateCompletion(active, null, []));
  const later = commit('later.js', 'later');
  queue.ready(later, 'focused check', owner);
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
