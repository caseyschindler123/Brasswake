'use strict';

const assert = require('node:assert/strict');
const { isSHA } = require('./deployment-baseline');
const repository = 'caseyschindler123/Brasswake';
const positiveId = id => Number.isSafeInteger(id) && id > 0;
const apiRoot = 'https://api.github.com/repos/' + repository;
const publicationStep = 'Verify public identity and actual game behavior';
const nightlyStep = 'Record the last fully verified playable release';

async function githubRead(endpoint) {
  assert(process.env.GITHUB_REPOSITORY === repository && process.env.GH_TOKEN, 'Missing trusted Actions reader.');
  const response = await fetch(apiRoot + endpoint, { redirect:'error', signal:AbortSignal.timeout(20000),
    headers:{ Authorization:'Bearer ' + process.env.GH_TOKEN, Accept:'application/vnd.github+json' } });
  assert(response.ok, 'GitHub Actions metadata unavailable (HTTP ' + response.status + ').');
  return response.json();
}

function timestamp(value) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN;
  assert(Number.isFinite(time), 'Invalid time in Actions evidence.');
  return time;
}

async function workflow(read, file) {
  const data = await read('/actions/workflows/' + file);
  assert(positiveId(data.id) && data.path === '.github/workflows/' + file && data.state === 'active',
    'Missing or inactive workflow ' + file + '.');
  return data;
}

async function runs(read, flow, event, filters = {}) {
  const params = new URLSearchParams({ branch:'main', event, ...filters, per_page:'100' });
  const result = [];
  let expected;
  for (let page = 1; ; page++) {
    const data = await read('/actions/workflows/' + flow.id + '/runs?' + params + '&page=' + page);
    if (page === 1) expected = data.total_count;
    assert(Number.isInteger(expected) && expected >= 0 && expected <= 1000 && data.total_count === expected &&
      Array.isArray(data.workflow_runs) && data.workflow_runs.length === Math.min(100, expected - result.length),
      'Incomplete or changing Actions run inventory.');
    for (const run of data.workflow_runs) {
      assert(positiveId(run.id) && positiveId(run.run_attempt) && run.workflow_id === flow.id &&
        run.repository?.full_name === repository && run.head_repository?.full_name === repository &&
        run.path === flow.path && run.head_branch === 'main' && run.event === event && isSHA(run.head_sha) &&
        (!filters.head_sha || run.head_sha === filters.head_sha), 'Mismatched Actions run identity.');
      result.push(run);
    }
    if (result.length === expected) break;
  }
  assert.equal(new Set(result.map(run => run.id)).size, result.length, 'Actions inventory changed while reading.');
  return result;
}

async function passedStep(read, run, jobName, stepName) {
  if (run.status !== 'completed' || run.conclusion !== 'success') return null;
  const attempt = '/actions/runs/' + run.id + '/attempts/' + run.run_attempt;
  const data = await read(attempt + '/jobs?per_page=100');
  assert(Array.isArray(data.jobs) && data.jobs.length === data.total_count, 'Incomplete attempt job evidence.');
  const matches = data.jobs.filter(job => job.name === jobName);
  if (!matches.length) return null;
  const [job] = matches;
  assert(matches.length === 1 && positiveId(job.id) && job.run_id === run.id && job.head_sha === run.head_sha &&
    (job.run_attempt === undefined || job.run_attempt === run.run_attempt), 'Mismatched job identity.');
  if (job.status !== 'completed' || job.conclusion !== 'success') return null;
  const steps = job.steps.filter(step => step.name === stepName);
  if (steps.length !== 1 || steps[0].status !== 'completed' || steps[0].conclusion !== 'success') return null;
  const at = steps[0].completed_at;
  timestamp(at);
  return { workflow:run.workflow_id, run:run.id, attempt:run.run_attempt, job:job.id, at };
}

// publishedSource independently verifies the Pages marker and HTML before either caller consults Actions.
async function jobLog(id) {
  assert(positiveId(id) && process.env.GITHUB_REPOSITORY === repository && process.env.GH_TOKEN);
  const response = await fetch(apiRoot+'/actions/jobs/'+id+'/logs', {
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN},redirect:'manual',signal:AbortSignal.timeout(20000)});
  // GitHub redirects to an expiring download. Never forward authentication.
  assert(response.status===302,'Missing job log.');
  const url=new URL(response.headers.get('location'));
  assert(url.protocol==='https:');
  const file=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
  assert(file.ok,'Cannot read job log.');
  return file.text();
}

async function baselineHealth(commit, read = githubRead, readLog = jobLog) {
  try {
    assert(isSHA(commit), 'A verified Pages commit is required.');
    const nightly = await workflow(read, 'pages.yml');
    const approved = await workflow(read, 'publish-approved.yml');
    let publication;
    for (const [flow, event, job, step] of [[approved, 'workflow_dispatch', 'deploy', publicationStep],
      [nightly, 'push', 'record-verified', nightlyStep]]) {
      const candidates = await runs(read, flow, event, { head_sha:commit, status:'success' });
      for (const candidate of candidates) {
        const passed = await passedStep(read, candidate, job, step);
        if (passed && (!publication || timestamp(passed.at) > timestamp(publication.at))) publication = passed;
      }
      if (publication) break;
    }
    if (!publication) return { healthy:false, commit, reason:'No successful hosted publication check for the live SHA.' };

    // Include workflows already underway at publication and eligible historical reruns.
    // GitHub allows reruns for 30 days and a workflow can run for up to 35 days.
    const from = new Date(timestamp(publication.at) - 70 * 86400000).toISOString().slice(0,10);
    const history = await runs(read, nightly, 'schedule', { created:'>=' + from });
    // A successful rerun can skip hosted verification if Pages moved. It must not
    // erase the original failed attempt from the nightly history.
    for (const run of history.slice()) {
      if (run.run_attempt <= 1 || timestamp(run.updated_at) < timestamp(publication.at)) continue;
      for (let attempt = run.run_attempt - 1; attempt > 0; attempt--) {
        const prior = await read('/actions/runs/' + run.id + '/attempts/' + attempt);
        assert(prior.id === run.id && prior.run_attempt === attempt && prior.workflow_id === nightly.id &&
          prior.path === nightly.path && prior.repository?.full_name === repository &&
          prior.head_repository?.full_name === repository && prior.head_branch === 'main' &&
          prior.event === 'schedule' && prior.head_sha === run.head_sha, 'Mismatched prior nightly attempt.');
        history.push(prior);
      }
    }
    let failed;
    const failures=[];
    for (const run of history) {
      if (timestamp(run.updated_at) < timestamp(publication.at)) continue;
      if (run.status !== 'completed') {
        assert(['queued','in_progress','waiting','requested','pending'].includes(run.status) && run.run_attempt === 1,
          'Nightly ' + run.id + ' has an unresolved result.');
        continue;
      }
      assert(typeof run.conclusion === 'string', 'Completed nightly is missing a conclusion.');
      if (run.conclusion !== 'success') {
        failures.push(run);
        if (!failed || timestamp(run.updated_at)>timestamp(failed.updated_at)) failed=run;
      }
    }
    if (!failed) return { healthy:true, commit, publication, reason:'Live publication accepted with no later failed nightly.' };

    for (const run of history) {
      if (timestamp(run.run_started_at || run.created_at) <= timestamp(failed.updated_at)) continue;
      const recovery = await passedStep(read, run, 'Record verified nightly for ' + commit, nightlyStep);
      if (recovery) return { healthy:true, commit, publication, recovery,
        reason:'A later full nightly verified this live SHA after run ' + failed.id + '.' };
    }
    const result={ healthy:false, commit, publication, failedRun:failed.id, failedAttempt:failed.run_attempt,
      reason:'Comprehensive nightly ' + failed.id + ' ended ' + failed.conclusion + ' without a later verified recovery.' };
    if (failures.length===1 && failed.run_attempt===1 && failed.conclusion==='failure' &&
        timestamp(failed.run_started_at || failed.created_at)<timestamp(publication.at)) {
      try {
        result.superseded=await require('./superseded-nightly').verifyNightly(failed,publication,commit,read,readLog);
      } catch {
        result.reason+=' Missing or incomplete proof of supersession.';
      }
    }
    return result;
  } catch (err) {
    return { healthy:false, commit, reason:'Cannot establish baseline health. ' + err.message };
  }
}

async function finalCoverage(base, diagnostic, requestedFull, check = baselineHealth) {
  if (requestedFull || !base) return { full:true, health:null };
  if (diagnostic) return { full:false, health:null };
  const health = await check(base);
  return { full:!health.healthy, health };
}

module.exports = { baselineHealth, finalCoverage };
