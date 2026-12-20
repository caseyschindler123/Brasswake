'use strict';

// Explicit read-only import of completed attempts for the release's known review
// commits. GitHub observations never create the queue's approved/hosted events.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { reviewBranch, parseRepairReviewBranch } = require('./release-promotion');

function github(route) {
  const request = ['api', '--method', 'GET', '--paginate', '--slurp', 'repos/{owner}/{repo}/actions/' + route];
  return JSON.parse(execFileSync('gh', request, { encoding: 'utf8', timeout: 90000, maxBuffer: 32 * 1024 ** 2 }));
}

function collect(events, releaseId, pages = github) {
  const selected = events.filter(e => e.releaseId === releaseId);
  const sources = new Set(selected.filter(e => e.type === 'dispatch').map(e => e.source));
  assert(sources.size, 'No review dispatch in the timeline for this release');
  const fresh = [];
  const list = (route, key) => pages(route + (route.includes('?') ? '&' : '?') + 'per_page=100').flatMap(p => p[key]);
  for (const source of sources) {
    const branches = [reviewBranch(source), reviewBranch(source, true)];
    for (const run of list('runs?head_sha=' + source, 'workflow_runs')) {
      if (run.status !== 'completed' || run.head_sha !== source || !run.repository?.id ||
          run.head_repository?.id !== run.repository.id) continue;
      const review = run.event === 'push' && run.path === '.github/workflows/verify.yml' &&
        (branches.includes(run.head_branch) || parseRepairReviewBranch(run.head_branch)?.source === source);
      const publication = run.event === 'workflow_dispatch' && run.path === '.github/workflows/publish-approved.yml' &&
        run.head_branch === 'main' && selected.some(e => e.type === 'approval' && e.source === source);
      if (!review && !publication) continue;
      const type = review ? 'workflow' : 'publication';
      assert(Number.isSafeInteger(run.id) && Number.isSafeInteger(run.run_attempt) && run.run_attempt > 0);
      const missing = attempt => !selected.concat(fresh).some(e => e.type === type && e.runId === run.id &&
        e.attempt === attempt && e.result && e.result !== 'pending');
      const pending = Array.from({ length: run.run_attempt }, (_, i) => i + 1).filter(missing);
      if (!pending.length) continue;
      const base = 'runs/' + run.id;
      const jobs = list(base + '/jobs?filter=all', 'jobs');
      // When a retry lists retained jobs they have new IDs but the original
      // execution timestamps. Count each execution once on its earliest attempt.
      const unique = new Map();
      for (const job of jobs.sort((a, b) => a.run_attempt - b.run_attempt)) {
        if (!job.started_at || !job.completed_at || job.conclusion === 'skipped') continue;
        const key = [job.name, job.started_at, job.completed_at].join('\0');
        if (!unique.has(key)) unique.set(key, job);
      }
      for (const attempt of pending) {
        const meta = attempt === run.run_attempt ? run : pages(base + '/attempts/' + attempt)[0];
        assert(meta.id === run.id && meta.head_sha === source && meta.run_attempt === attempt &&
          meta.status === 'completed', 'Mismatched attempt metadata');
        const work = [...unique.values()].filter(j => j.run_attempt === attempt);
        const start = work.map(j => j.started_at).sort()[0];
        const row = { type, releaseId, source, runId: run.id, attempt, at: meta.updated_at,
          result: ['cancelled', 'success'].includes(meta.conclusion) ? meta.conclusion : 'failure' };
        if (start) {
          row.start = start;
          row.jobIntervals = work.map(j => [j.started_at, j.completed_at]);
          row.workerMinutes = work.reduce((total, j) =>
            total + (Date.parse(j.completed_at) - Date.parse(j.started_at)) / 60000, 0);
          const wait = Date.parse(start) - Date.parse(attempt === 1 ? meta.created_at : meta.run_started_at);
          if (wait >= 0) row.queueMinutes = wait / 60000;
        }
        // Artifacts are run-level snapshots. Attribute additions only once.
        if (attempt === 1) row.storageBytes = list(base + '/artifacts', 'artifacts')
          .reduce((sum, artifact) => sum + artifact.size_in_bytes, 0);
        fresh.push(row);
      }
    }
  }
  return fresh;
}

module.exports = { collect };
