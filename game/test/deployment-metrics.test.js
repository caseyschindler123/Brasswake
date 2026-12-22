'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { appendEvent, readEvents, scorecard, forecast, distribution } = require('./deployment-metrics');
const { trial, compare } = require('./deployment-metrics-benchmark');

const first = '1'.repeat(40), next = 'a'.repeat(40);
const utc = minute => new Date(Date.UTC(2026, 11, 1, 0, minute)).toISOString();
const event = (type, minute, extra) => ({ releaseId: first, type, source: first, at: utc(minute), ...extra });

test('a legacy repair inherits its unique dispatch, never a separately staged or ambiguous project', () => {
  const third = 'b'.repeat(40);
  const rows = [event('staged', 0), event('dispatch', 1, {source:next}),
    event('repair', 2, {releaseId:next, previousSource:next, source:third}),
    event('hosted', 10, {releaseId:next, source:third, result:'success'})];
  const {releases} = scorecard(rows);
  assert.equal(releases.length, 1);
  assert.equal(releases[0].elapsedMinutes, 10);
  assert.equal(scorecard([...rows,event('staged', 1, {releaseId:next,source:next})]).releases.length, 2);
  assert.equal(scorecard([...rows,event('dispatch', 1,{releaseId:third,source:next})]).releases.length, 3);
});

test('append-only log accepts only bounded non-secret fields and reports truncation', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-timeline-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const staged = event('staged', 4), repair = event('repair', 10, { previousSource: first, source: next });
  appendEvent(dir, staged);
  appendEvent(dir, repair);
  for (const data of [{ token: 'anything' }, { cause: 'free text' }, { source: '../' }, { type: 'dispatch\n' },
    { start: utc(15) }, { at: '2026-02-31T05:00:00Z' }, { path: 'experimental' }, { runId: -1 }])
    assert.throws(() => appendEvent(dir, { ...staged, ...data }));
  assert.deepEqual(readEvents(dir), [staged, repair]);
  fs.appendFileSync(path.join(dir, fs.readdirSync(dir)[0]), '{"type":');
  assert.throws(() => readEvents(dir), /Incomplete/);
});

test('repairs, retries and duplicate attempts retain elapsed time and count overlapping work once', () => {
  const failed = event('workflow', 50, { start: utc(20), runId: 1, attempt: 1, result: 'failure', cause: 'fixture' });
  const events = [
    event('requested', -10), event('staged', 0), event('plan', 1, { path: 'Standard' }),
    event('local', 10, { start: utc(0) }), event('local', 15, { start: utc(5) }),
    event('dispatch', 20), failed, failed, event('repair', 55, { start: utc(40), source: next, previousSource: first }),
    event('staged', 56, { source: next }), event('plan', 57, { path: 'Comprehensive', source: next }),
    event('workflow', 90, { start: utc(60), source: next, runId: 2, attempt: 1, result: 'interrupted' }),
    event('workflow', 110, { start: utc(100), source: next, runId: 2, attempt: 2, result: 'success' }),
    event('approval', 120, { start: utc(110), source: next }), event('hosted', 125, { source: next, result: 'success' }),
    event('followup', 140, { urgentFixes: 1 }), event('followup', 15000, { urgentFixes: 2 }),
  ];
  const { releases: [row], summaries } = scorecard(events.reverse());
  assert.equal(row.elapsedMinutes, 125);
  assert.equal(row.requestMinutes, 135);
  assert.equal(row.dispatchMinutes, 105);
  assert.equal(row.activeMinutes, 90);
  assert.equal(row.approvalMinutes, 10);
  assert.equal(row.urgentFixes, 1);
  assert.equal(row.regressions, null);
  assert.equal(row.pathChanged, true);
  assert.equal(row.firstPassed, false);
  assert.equal(row.reviews, 2);
  assert.equal(row.attempts, 3);
  assert.equal(summaries['Comprehensive/repaired'].firstReviewRate, 0);
});

test('held and abandoned releases keep their ages outside the verified population', () => {
  const second = { releaseId: next, source: next };
  const report = scorecard([event('staged', 0), event('held', 2, { cause: 'approval' }),
    event('staged', 4, second), event('abandoned', 10, second)], utc(20));
  assert.deepEqual(report.releases.map(r => [r.status, r.reason, r.ageMinutes]),
    [['held', 'approval', 20], ['abandoned', null, 16]]);
  assert.deepEqual(report.summaries, {});
});

test('budget is distinct from measured median and nearest-rank p90, missing attempts stay unknown', () => {
  assert.deepEqual(distribution([1, 4, null, 2, 3]), { n: 4, median: 2.5, p90: 4 });
  const events = [1, 2, 3].flatMap(n => [event('staged', 0, { path: 'Standard' }),
    event('hosted', 20 * n, { result: 'success' })].map(e => ({ ...e, releaseId: String(n).repeat(40) })));
  assert.deepEqual(forecast('Standard', events).estimateMinutes, [40, 60]);
  assert.deepEqual(forecast('Comprehensive', events).estimateMinutes, [256, 305]);
  assert.equal(scorecard(events).summaries.Standard.firstReviewRate, null);
});

const plan = { kind: 'combined', revision: first, checks: [
  { type: 'browser', id: 'browser-a', profile: 'phone-webkit', cases: [{ file: 'browser.js', title: 'opens' }] },
] };
function runner(plan, options) {
  assert.equal(options.benchmark, true);
  const result = { id: 'browser-a', status: 'passed', completed: [{ ...plan.checks[0].cases[0], status: 'passed' }] };
  const file = 'benchmark-' + options.workers;
  options.onCheckpoint({ result, file });
  return { file, benchmark: true, inputs: { package: first }, results: [result], blockers: [] };
}

test('benchmark runs only isolated local plans and compares original outcomes across settings', () => {
  const rows = [1, 2, 3, 4].map(n => trial(plan, n, undefined, runner));
  assert(rows.every(r => r.passed));
  assert(compare(rows).sameOutcomes);
  assert(!compare(rows).fullSample);
  assert.throws(() => compare([...rows, rows[0]]), /distinct/);
  assert.throws(() => compare([rows[0], { ...rows[1], inputs: 'changed' }]), /identical inputs/);
  assert.equal(compare(rows).settings[3].workers,4);
  assert.throws(() => trial(plan, 5, undefined, runner), /workers/);
  assert.throws(() => trial({ ...plan, checks: [{ type: 'hosted-browser' }] }, 2, undefined, runner), /hosted/);
  const partial = trial(plan, 1, '--stop-at=1', runner);
  assert.equal(partial.interrupted, true);
  assert.equal(partial.observed, 1);
  assert.throws(() => compare([partial]), /uninterrupted/);
  const altered = trial(plan, 3, undefined, (p, options) => {
    const report = runner(p, options);
    report.results[0].completed[0].title = 'replaced';
    return report;
  });
  assert(!altered.passed);
  assert(!compare([rows[0], altered]).sameOutcomes);
});

test('read-only collection binds release SHA, rejects unrelated runs and counts retained jobs just once', () => {
  const { collect } = require('./deployment-metrics-collect');
  const events = [event('staged', 0), event('dispatch', 1), event('approval', 60, { runId: 2, attempt: 2 })];
  const repo = { id: 20 };
  const review = { id: 2, head_sha: first, head_branch: 'codex/verify/full/' + first, event: 'push',
    status: 'completed', run_attempt: 2, run_started_at: utc(30), updated_at: utc(50),
    path: '.github/workflows/verify.yml', repository: repo, head_repository: repo, conclusion: 'success' };
  const initial = { ...review, run_attempt: 1, conclusion: 'failure', created_at: utc(2), updated_at: utc(25) };
  const keep = { name: 'core', started_at: utc(4), completed_at: utc(10), run_attempt: 1 };
  function pages(route) {
    if (route.startsWith('runs?')) return [{ workflow_runs: [
      { ...review, event: 'schedule' }, { ...review, status: 'in_progress' },
      { ...review, head_sha: next }, { ...review, head_repository: { id: 41 } },
      { ...review, head_branch: 'codex/check/phone-webkit' },
    ] }, { workflow_runs: [review] }];
    if (route.startsWith('runs/2/jobs?')) return [{ jobs: [keep, { ...keep, run_attempt: 2 },
      { ...keep, name: 'phone-webkit', started_at: utc(31), completed_at: utc(49), run_attempt: 2 }] }];
    if (route.startsWith('runs/2/artifacts?')) return [{ artifacts: [{ size_in_bytes: 12 }] }];
    if (route === 'runs/2/attempts/1') return [initial];
    assert.fail('Unexpected GitHub route');
  }
  const collected = collect(events, first, pages);
  assert.equal(collected.length, 2);
  const full = events.concat(collected);
  const [row] = scorecard(full).releases;
  assert.equal(row.firstPassed, false);
  assert.equal(row.attempts, 2);
  assert.equal(row.workerMinutes, 24);
  assert.equal(row.activeMinutes, 24);
  assert.equal(row.storageBytes, 12);
  assert.equal(row.queueMinutes, 3);
  assert.equal(row.handoffMinutes, 10);
  assert.deepEqual(collect(full, first, pages), []);
  assert.throws(() => collect(events, next, pages), /No review/);
});

test('explicit restaging retains original history and verification-only closure stays out of game metrics', () => {
  const replacement = { releaseId: next, source: next };
  const events = [event('staged', 0), event('abandoned', 5), event('staged', 8, replacement),
    event('hosted', 30, { ...replacement, result: 'success' }), event('continuation', 33, { source: next })];
  const { releases } = scorecard(events);
  assert.equal(releases.length, 1);
  assert.equal(releases[0].releaseId, first);
  assert.equal(releases[0].elapsedMinutes, 30);
  assert.equal(releases[0].outcome, 'repaired');
  assert.throws(() => scorecard(events.slice(1)), /prior release/);
  const closed = scorecard([event('staged', 0), event('verification-only', 12)]);
  assert.equal(closed.releases[0].status, 'verification-only');
  assert.deepEqual(closed.summaries, {});
});

test('published run gives the end time only after exact-source queue confirmation', () => {
  const events = [event('staged', 0), event('publication', 15, { result: 'success' })];
  assert.equal(scorecard(events).releases[0].status, 'open');
  const close = event('hosted', 55, { result: 'success' });
  assert.equal(scorecard([...events, close]).releases[0].elapsedMinutes, 15);
  assert.equal(scorecard([...events, { ...close, source: next }]).releases[0].elapsedMinutes, 55);
});
