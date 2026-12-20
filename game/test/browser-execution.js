const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { PROFILES } = require('./scope-policy');
const approved = require('./browser-approved-skips.json');
const caseId = /^[a-f0-9]{20}-[a-f0-9]{20}$/;
const statuses = ['passed', 'skipped', 'failed', 'timedOut', 'interrupted'];
const sorted = values => [...values].sort();
const isId = id => typeof id === 'string' && caseId.test(id);
const uniqueIds = values => Array.isArray(values) && values.every(isId) && new Set(values).size === values.length;
const equalIds = (left, right) => JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));
const isFirst = shard => shard.startsWith('1/');

const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const assignmentDigest = (project, timingSha256, weights) => digest([project, timingSha256, weights]);
const hash = /^[a-f0-9]{64}$/;
const runNumber = /^[1-9]\d*$/;
const positive = value => Number.isFinite(value) && value > 0;

function timingIdentity(value) {
  if (!value || !runNumber.test(value.run) || !runNumber.test(value.attempt) ||
      typeof value.source !== 'string' || !/^[a-f0-9]{40}$/.test(value.source)) return undefined;
  return { run: String(value.run), attempt: String(value.attempt), source: value.source };
}

function executionReceipt({ project, shard, expected, inventory, schedule, timing }, events) {
  assert(PROFILES.includes(project) && uniqueIds(expected), 'Expected exact browser IDs.');
  assert(isFirst(shard) ? uniqueIds(inventory) && inventory.length : inventory === undefined,
    'Only the first shard must include the unsharded browser inventory.');
  const expectedIds = new Set(expected);
  const executions = new Set();
  const retried = new Set();
  const duplicates = new Set();
  const passed = new Set();
  const durations = new Map();
  const skipped = new Set();
  const failed = new Set();
  let starts = 0, registered = false, ends = 0, status = 'incomplete', errors = 0;
  for (const event of events) {
    if (event?.type === 'begin') {
      starts++;
      const projects = expected.length ? [project] : [];
      registered = uniqueIds(event.ids) && equalIds(expected, event.ids) &&
        Array.isArray(event.projects) && equalIds(projects, event.projects) && event.retries === 0;
    } else if (event?.type === 'end') {
      ends++;
      status = ['passed', 'failed', 'timedout', 'interrupted'].includes(event.status) ? event.status : 'incomplete';
    } else if (event?.type === 'test' && isId(event.id) && statuses.includes(event.status)) {
      if (executions.has(event.id)) duplicates.add(event.id);
      executions.add(event.id);
      if (event.retry !== 0) retried.add(event.id);
      if (event.status === 'passed') {
        passed.add(event.id);
        if (event.retry === 0 && positive(event.durationMs)) durations.set(event.id, event.durationMs);
      } else if (event.status === 'skipped') skipped.add(event.id);
      else failed.add(event.id);
    } else {
      errors++;
    }
  }
  const timingSource = timingIdentity(timing);
  const complete = starts === 1 && registered && ends === 1 && ['passed', 'failed'].includes(status);
  const durationsMs = Object.fromEntries(sorted(durations.keys())
    .filter(id => expectedIds.has(id) && !duplicates.has(id) && !retried.has(id) && !failed.has(id) && !skipped.has(id))
    .map(id => [id, durations.get(id)]));
  return {
    ...(schedule ? { schedule } : {}),
    ...(timingSource && complete ? { timing: { ...timingSource, durationsMs } } : {}),
    schema: 1, project, shard, expected: sorted(expected),
    ...(inventory ? { inventory: sorted(inventory) } : {}),
    passed: sorted(passed), skipped: sorted(skipped), failed: sorted(failed),
    missing: sorted(expected.filter(id => !executions.has(id))),
    unexpected: sorted([...executions].filter(id => !expectedIds.has(id))),
    duplicates: sorted(duplicates), retried: sorted(retried), errors,
    registered: starts === 1 && registered,
    status: ends === 1 ? status : 'incomplete',
  };
}

function verifyExecution(receipt, { project, shard }, { completedFailure = false } = {}) {
  const name = project + ' ' + shard;
  assert(receipt?.schema === 1 && receipt.project === project && receipt.shard === shard &&
    PROFILES.includes(project) && uniqueIds(receipt.expected), 'Missing or invalid browser receipt for ' + name);
  assert(isFirst(shard) ? uniqueIds(receipt.inventory) && receipt.inventory.length : receipt.inventory === undefined,
    'Missing or misplaced unsharded inventory for ' + name);
  for (const key of ['passed', 'skipped', 'failed', 'missing', 'unexpected', 'duplicates', 'retried'])
    assert(uniqueIds(receipt[key]), 'Malformed ' + key + ' browser IDs for ' + name);
  const unapproved = receipt.skipped.filter(id => !approved[project].includes(id));
  assert(!unapproved.length, 'Browser skips require explicit approval in ' + name + ': ' + unapproved.join(', '));
  assert(receipt.registered === true && receipt.status === (completedFailure ? 'failed' : 'passed') &&
    receipt.errors === 0 && Boolean(receipt.failed.length) === completedFailure &&
    !receipt.missing.length && !receipt.unexpected.length &&
    !receipt.duplicates.length && !receipt.retried.length, 'Incomplete or unsuccessful browser execution for ' + name);
  if (receipt.timing !== undefined) {
    const { durationsMs } = receipt.timing;
    assert(timingIdentity(receipt.timing) && durationsMs && typeof durationsMs === 'object' && !Array.isArray(durationsMs),
      'Invalid browser timing observations for ' + name);
    assert(Object.entries(durationsMs).every(([id, ms]) => receipt.passed.includes(id) && positive(ms)),
      'Browser timings must identify passed cases for ' + name);
  }
  verifySchedule(receipt, name);
  const executed = [...receipt.passed, ...receipt.skipped, ...receipt.failed];
  assert(uniqueIds(executed) && equalIds(receipt.expected, executed), 'Executed IDs differ from the discovered shard for ' + name);
}

function verifySchedule(receipt, name) {
  const { schedule } = receipt;
  if (schedule === undefined) return; // Historical receipts precede scheduling provenance.
  if (schedule?.mode === 'native') {
    assert(typeof schedule.reason === 'string' && schedule.reason.length, 'Native shard needs a reason for ' + name);
    return;
  }
  assert(schedule?.mode === 'timed' && ['inventorySha256', 'timingSha256', 'assignmentSha256'].every(key =>
    typeof schedule[key] === 'string' && hash.test(schedule[key])) && Array.isArray(schedule.weights),
  'Malformed scheduling snapshot for ' + name);
  assert(/^(?:[1-4]\/4|[1-6]\/6)$/.test(receipt.shard) && schedule.weights.every(weight => weight &&
    ['case', 'file', 'suite', 'profile', 'default'].includes(weight.kind) && positive(weight.seconds) &&
    Array.isArray(weight.sourceRuns) && weight.sourceRuns.every(run => typeof run === 'string' && runNumber.test(run)) &&
    (weight.kind === 'case' ? timingIdentity(weight.source) && weight.sourceRuns.length === 1 &&
      weight.sourceRuns[0] === weight.source.run : weight.source === undefined)),
  'Invalid scheduling weights for ' + name);
  const weightedIds = schedule.weights.map(weight => weight.id);
  assert(uniqueIds(weightedIds) && JSON.stringify(weightedIds) === JSON.stringify(receipt.expected) &&
    schedule.modeledSeconds === schedule.weights.reduce((total, weight) => total + weight.seconds, 0),
  'Scheduling weights differ from expected IDs or modeled load for ' + name);
}

function verifyBrowserCoverage(matrix, evidence) {
  for (const project of PROFILES) {
    const shards = matrix.filter(job => job.project === project).sort((a, b) => a.shard.localeCompare(b.shard));
    if (!shards.length) continue;
    const assigned = [];
    let inventory;
    const schedules = [];
    for (const job of shards) {
      const receipt = evidence[job.key]?.browser;
      verifyExecution(receipt, job);
      const check = evidence[job.key];
      if (receipt.timing) assert.deepEqual(timingIdentity(receipt.timing),
        timingIdentity({ run: check.run, attempt: check.attempt, source: check.commit }),
        'Browser duration source differs from the job receipt for ' + job.key);
      schedules.push(receipt.schedule);
      assigned.push(...receipt.expected);
      if (isFirst(job.shard)) inventory = receipt.inventory;
    }
    assert(uniqueIds(assigned), 'Browser shards overlap for ' + project);
    assert(inventory && equalIds(inventory, assigned), 'Browser shard union differs from unsharded discovery for ' + project);
    const first = schedules[0];
    assert(schedules.every(schedule => schedule?.mode === first?.mode), 'Browser scheduler modes differ for ' + project);
    if (first?.mode === 'native')
      assert(schedules.every(schedule => schedule.reason === first.reason), 'Browser native scheduling reasons differ for ' + project);
    if (first?.mode === 'timed') {
      const inventorySha256 = digest(sorted(inventory));
      const assignmentSha256 = assignmentDigest(project, first.timingSha256, schedules.map(schedule => schedule.weights));
      assert(schedules.every(schedule => schedule.inventorySha256 === inventorySha256 &&
        schedule.timingSha256 === first.timingSha256 && schedule.assignmentSha256 === assignmentSha256),
      'Browser scheduling snapshots disagree for ' + project);
    }
  }
}

module.exports = { assignmentDigest, digest, executionReceipt, timingIdentity, verifyExecution, verifyBrowserCoverage };
