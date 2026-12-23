'use strict';

// Only an owner submission may retire its direct predecessor. Never grant pass
// credit or infer a run from recency, branch prefixes, job names or alerts alone.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {PROFILES} = require('./scope-policy');
const {inventoryDigest, recommend, browserShardCount} = require('./deployment-policy');
const {reviewBranch, artifactFor} = require('./release-promotion');
const {verifyExecution} = require('./browser-execution');
const {alerts} = require('./browser-alerts');
const repo = 'caseyschindler123/Brasswake';
const profiles = fn => Object.fromEntries(PROFILES.map(p => [p,fn(p)]));
const hash = value => createHash('sha256').update(value).digest('hex');

function enrollment(batch, report) {
  if (!batch.owner || !['quick','full'].includes(batch.mode) || batch.held || batch.exactRepair ||
      batch.promotion || batch.pushStarted || !report?.inventory || !report.selection?.ui ||
      !report.selection.core || !report.selection.coreGroups.includes('all') ||
      !['Everyday','Comprehensive'].includes(report.summary.path) ||
      report.repairRoute?.action !== 'selected-review') return {};
  const ids = profiles(p => report.inventory[p].map(t => t.id).sort());
  assert.equal(inventoryDigest(ids),report.summary.inventoryDigest,'Inconsistent review inventory.');
  const skipped = profiles(p => report.inventory[p].filter(t => t.approvedSkip).map(t => t.id).sort());
  const local = profiles(p => report.selected.filter(t => t.profile === p).map(t => t.id).sort());
  return {transfer:{version:1,ids,skipped,local}};
}

function covers(parent, child, owner, ancestor) {
  assert(owner && parent.owner === owner && child.owner === owner &&
    child.previous === parent.candidate && child.candidate !== parent.candidate &&
    parent.releaseId && parent.releaseId === child.releaseId && parent.mode === child.mode &&
    parent.live === child.live && parent.base === child.base &&
    ancestor(parent.candidate,child.candidate),'Different release, source, owner or baseline.');
  for (const b of [parent,child]) {
    const r = b.review;
    assert(['quick','full'].includes(b.mode) && !b.held && !b.pushStarted && !b.promotion && !b.exactRepair &&
      r?.transfer?.version === 1 && ['Everyday','Comprehensive'].includes(r.coverage.path) &&
      (r.final === reviewBranch(b.candidate) || r.final === reviewBranch(b.candidate,true)) &&
      inventoryDigest(r.transfer.ids) === r.coverage.inventoryDigest,'Protected or unregistered review.');
  }
  assert(parent.review.coverage.path !== 'Comprehensive' || child.review.coverage.path === 'Comprehensive',
    'A full review cannot be retired by a smaller path.');
  const a = parent.review.transfer, b = child.review.transfer;
  for (const p of PROFILES) {
    const next = new Set(b.ids[p]), local = new Set(b.local[p]);
    assert(a.ids[p].every(id => next.has(id) && (!b.skipped[p].includes(id) || a.skipped[p].includes(id))) &&
      a.local[p].every(id => local.has(id)), 'Reduced browser or local coverage on '+p);
  }
}

function running(batch, run, id) {
  assert(run && Number.isSafeInteger(run.id) && run.id > 0 && (!id || run.id === id) &&
    run.run_attempt === 1 && run.event === 'push' && run.path === '.github/workflows/verify.yml' &&
    run.head_branch === batch.review.final && run.head_sha === batch.candidate &&
    [run.repository,run.head_repository].every(r => r?.full_name?.toLowerCase() === repo.toLowerCase()) &&
    run.status === 'in_progress' && run.conclusion === null,'Not the unique active first verification attempt.');
  return run;
}

function matrix(batch,run,selection,jobs) {
  const s = selection, r = batch.review.coverage;
  assert(s.schema === 1 && s.source === batch.candidate && s.plan.candidate === batch.candidate &&
    s.base === batch.live && s.publishedBase === batch.live && s.plan.base === batch.live &&
    s.ref === 'refs/heads/'+run.head_branch && String(s.run) === String(run.id) &&
    s.purpose === 'final' && s.rollback === false && s.route.path === r.path &&
    s.route.scopeDigest === r.scopeDigest && recommend(s.plan).scopeDigest === r.scopeDigest &&
    s.plan.ui && s.plan.core && s.plan.coreGroups.includes('all') &&
    [4,6].includes(s.fullShards) && browserShardCount(s.plan,s.fullShards)===s.fullShards,
    'GitHub scope does not match the reservation.');
  const one = name => {
    const found = jobs.filter(j => j.name === name && j.run_id === run.id && j.run_attempt === 1);
    assert.equal(found.length,1,'Missing or ambiguous job '+name);
    return found[0];
  };
  for (const key of ['scope','package']) assert.equal(one(key).conclusion,'success','Missing successful '+key);
  const shards = [];
  for (const project of PROFILES) for (let i=1;i<=s.fullShards;i++) {
    const shard = i+'/'+s.fullShards;
    shards.push({project,shard,key:project+'-'+i,job:one('verify browser ('+project+', '+shard+')')});
  }
  assert(jobs.length === shards.length+3,'Unexpected verification jobs.');
  return {shards,core:one('core')};
}

function evidence(parent, child, run, selection, old, artifacts, read) {
  const inventory = profiles(p => parent.review.transfer.ids[p].map(id => ({id})));
  const signals = artifacts.filter(a => a.name.startsWith('bw-alert-'));
  const failures = alerts(run,signals,{revision:parent.candidate,inventory}).firstFailurePerShard;
  assert.equal(signals.length,failures.length,'Incomplete provisional alerts.');
  const receipts = [];
  const plan = hash(JSON.stringify(selection,null,2)+'\n');
  let bundle;
  for (const {project,shard,key,job} of old.shards) {
    const name = 'bw-check-'+key;
    const found = artifacts.filter(a => a.name === name);
    if (job.conclusion !== 'failure' && (!found.length || job.conclusion === 'success')) continue;
    assert.equal(found.length,1,'Missing or duplicate failed check '+key);
    const artifact = artifactFor(found,found[0].id,name);
    const check = read(artifact,'result.json',run.run_started_at);
    assert(check.schema === 1 && check.commit === parent.candidate && check.key === key &&
      String(check.run) === String(run.id) && String(check.attempt) === '1' && !check.browserRetry &&
      check.planSha256 === plan && [check.archiveSha256,check.packageSha256].every(v=>/^[a-f0-9]{64}$/.test(v)) &&
      ['failed','passed'].includes(check.result) && (job.conclusion !== 'failure' || check.result === 'failed'),
      'Unbound earlier browser outcome.');
    bundle ||= [check.archiveSha256,check.packageSha256];
    assert.deepEqual([check.archiveSha256,check.packageSha256],bundle,'Mixed earlier packages.');
    verifyExecution(check.browser,{project,shard},{completedFailure:check.result === 'failed'});
    assert(check.browser.expected.every(id => parent.review.transfer.ids[project].includes(id)));
    for (const id of check.browser.failed) failures.push({profile:project,id,job:job.id});
    receipts.push({id:artifact.id,digest:artifact.digest,key});
  }
  for (const {profile:p,id} of failures)
    assert(child.review.transfer.local[p].includes(id) && !child.review.transfer.skipped[p].includes(id),
      'Earlier failure missing from replacement local checks on '+p+' '+id);
  return {failures,receipts};
}

const active = job => ['queued','in_progress','pending','waiting','requested'].includes(job.status) && job.conclusion === null;
const healthy = job => active(job) || job.status === 'completed' && job.conclusion === 'success';

async function retire(parent, child, io) {
  let intent;
  try {
    covers(parent,child,io.owner,io.ancestor);
    const prior = io.prior();
    if (prior) return {state:'already recorded',record:prior};
    const access = io.access();
    assert(access.nameWithOwner.toLowerCase() === repo.toLowerCase() &&
      ['ADMIN','MAINTAIN','WRITE'].includes(access.viewerPermission),'Need the existing Actions write session.');
    const one = (b,id) => {
      const runs = io.runs(b);
      assert.equal(runs.length,1,'Missing or ambiguous verification run.');
      return running(b,runs[0],id);
    };
    const a = one(parent);
    let b, jobs;
    // A busy runner pool may queue some or all browser jobs. Wait only for
    // scope, packaging and the complete job list. Do not await any test result.
    const deadline = Date.now()+180000;
    for (;;) {
      const matches = io.runs(child);
      if (matches.length && !(matches.length === 1 && matches[0].status === 'queued')) {
        b = running(child,matches[0],b?.id);
        assert(matches.length === 1 && a.id !== b.id,'Ambiguous replacement.');
        jobs = io.jobs(b);
        assert(jobs.every(healthy),'Replacement already has a failed job.');
        if (jobs.some(j=>j.name === 'package' && j.conclusion === 'success') && jobs.length >= 15) break;
      }
      if (!io.wait || Date.now() >= deadline) return {state:'waiting for replacement jobs'};
      await io.wait();
    }
    const next = io.selection(b);
    const selected = matrix(child,b,next,jobs);
    assert(selected.shards.some(s=>active(s.job)),'Replacement has finished.');
    const original = io.selection(a);
    const old = matrix(parent,a,original,io.jobs(a));
    const pending = old.shards.filter(s=>active(s.job)).map(s=>s.key);
    assert(pending.length && old.shards.every(s=>healthy(s.job) || s.job.conclusion === 'failure') &&
      (healthy(old.core) || old.core.conclusion === 'failure'),'No remaining ordinary browser work.');
    const artifacts = io.artifacts(a);
    const proof = evidence(parent,child,a,original,old,artifacts,io.read);
    const snapshot = list => list.map(x=>[x.name,x.id,x.digest]).sort();
    const latest = matrix(parent,a,original,io.jobs(a));
    const outcomes = m => [m.core,...m.shards.map(s=>s.job)].map(j=>[j.id,j.status,j.conclusion]);
    assert.deepEqual(outcomes(latest),outcomes(old),'Previous jobs changed. Reconcile first.');
    assert.deepEqual(snapshot(io.artifacts(a)),snapshot(artifacts),'Earlier results changed. Reconcile first.');
    const currentJobs = io.jobs(b);
    const current = matrix(child,b,next,currentJobs);
    assert(currentJobs.every(healthy) && current.shards.some(s=>active(s.job)),
      'Replacement changed during inspection.');
    assert(!io.artifacts(b).some(x=>x.name.startsWith('bw-alert-')),'Replacement already has alerts.');
    one(child,b.id);
    one(parent,a.id);
    const request = {version:1,repo,releaseId:child.releaseId,owner:child.owner,live:child.live,
      source:parent.candidate,run:a.id,replacement:child.candidate,replacementRun:b.id,attempt:1,
      pending,core:old.core.conclusion,queued:current.shards.filter(s=>s.job.status==='queued').length,
      ...proof,artifacts:snapshot(artifacts),requestedAt:new Date().toISOString()};
    // Compare both refs and create one durable claim before the single POST.
    // An uncertain response is never retried. Observe the original run instead.
    io.claim(request);
    intent = request;
    io.cancel(a.id);
    return {state:'requested',record:request};
  } catch (error) {
    return intent ? {state:'unconfirmed',record:intent} :
      {state:'kept',reason:error.code === 'ERR_ASSERTION' ? error.message.split('\n')[0] :
        'Could not verify review state or reserve the cancellation.'};
  }
}

module.exports = {repo,enrollment,covers,retire};
