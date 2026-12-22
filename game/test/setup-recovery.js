// A failed-jobs rerun gives successful jobs fresh IDs while preserving their
// original timestamps. Keep the actual producer of each receipt independently
// of the latest run attempt used for publication.
const assert = require('node:assert/strict');
const coverage = 'Verify complete coverage';
const installation = 'Install the locked browser and OS dependencies';
const start = 'Verify every selected browser case in this shard';
const finish = 'Verify every selected browser case through completion';
const nameFor = ({project,shard}) => 'verify browser (' + project + ', ' + shard + ')';

function reconcileSetup(request, matrix, first, latest, artifacts) {
  assert.equal(request.attempt,'2','Only one setup recovery is allowed.');
  const owners = { 'bw-selection':'scope', 'verified-game-package':'package', 'bw-check-core':'core' };
  for (const row of matrix) owners['bw-check-'+row.key] = nameFor(row);
  const roster = [...Object.values(owners),coverage].sort();
  const ids = new Set();
  for (const [attempt,jobs] of [['1',first],['2',latest]]) {
    assert.deepEqual(jobs.map(job=>job.name).sort(),roster,'Incomplete recovery job roster.');
    for (const job of jobs) {
      assert(Number.isSafeInteger(job.id) && job.id > 0 && !ids.has(job.id) &&
        String(job.run_id) === request.run && String(job.run_attempt) === attempt &&
        job.head_sha === request.parent && job.status === 'completed' &&
        ['success','failure'].includes(job.conclusion) &&
        Date.parse(job.started_at) < Date.parse(job.completed_at),'Missing or stale recovery job.');
      ids.add(job.id);
    }
    assert.equal(jobs.find(job=>job.name === coverage).conclusion,'failure');
  }
  const failed = first.filter(job=>job.name !== coverage && job.conclusion === 'failure');
  assert(failed.length === 1 && matrix.some(row=>nameFor(row) === failed[0].name),
    'Only a single browser installation may have failed.');
  const setup = failed[0];
  const rerun = latest.find(job=>job.name === setup.name);
  assert(rerun.conclusion === 'failure' && Date.parse(rerun.started_at) >=
    Math.max(...first.map(job=>Date.parse(job.completed_at))), 'Expected a new, closed failing shard.');
  function step(job,name,result) {
    const hits = job.steps.filter(item=>item.name === name);
    assert(hits.length === 1 && hits[0].status === 'completed' && hits[0].conclusion === result,
      'Unexpected recovery step: '+name);
  }
  assert.deepEqual(setup.steps.filter(s=>s.conclusion === 'failure').map(s=>s.name),[installation]);
  step(setup,installation,'failure');
  step(setup,start,'skipped');
  step(setup,finish,'skipped');
  step(rerun,installation,'success');
  step(rerun,start,'success');
  step(rerun,finish,'failure');
  assert.deepEqual(rerun.steps.filter(s=>s.conclusion === 'failure').map(s=>s.name),[finish]);
  const origins = {};
  const artifactIds = new Set();
  for (const [name,owner] of Object.entries(owners)) {
    const previous = first.find(job=>job.name === owner);
    const current = latest.find(job=>job.name === owner);
    const producer = owner === setup.name ? rerun : previous;
    if (producer === previous) {
      assert(current.conclusion === 'success' && previous.conclusion === 'success' &&
        current.started_at === previous.started_at && current.completed_at === previous.completed_at,
      'Unproven carry-forward for '+owner);
    }
    const hits = artifacts.filter(item=>item.name === name);
    const artifact = hits[0];
    assert(hits.length === 1 && artifact.expired === false && Number.isSafeInteger(artifact.id) &&
      artifact.id > 0 && !artifactIds.has(artifact.id) && String(artifact.workflow_run?.id) === request.run &&
      artifact.workflow_run.head_sha === request.parent &&
      Date.parse(producer.started_at) <= Date.parse(artifact.created_at) &&
      Date.parse(artifact.created_at) <= Date.parse(producer.completed_at),
    'Unbound recovery artifact '+name);
    artifactIds.add(artifact.id);
    origins[name] = { attempt:String(producer.run_attempt), job:String(producer.id),
      latestJob:String(current.id), artifact:String(artifact.id), created:artifact.created_at };
  }
  return { failedInstallation:String(setup.id), recoveredJob:String(rerun.id), origins };
}

module.exports = { reconcileSetup };
