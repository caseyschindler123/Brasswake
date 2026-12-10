const assert = require('node:assert/strict');
const { PROFILES } = require('./scope-policy');
const approved = require('./browser-approved-skips.json');
const caseId = /^[a-f0-9]{20}-[a-f0-9]{20}$/;
const statuses = ['passed', 'skipped', 'failed', 'timedOut', 'interrupted'];
const sorted = values => [...values].sort();
const isId = id => typeof id === 'string' && caseId.test(id);
const uniqueIds = values => Array.isArray(values) && values.every(isId) && new Set(values).size === values.length;
const equalIds = (left, right) => JSON.stringify(sorted(left)) === JSON.stringify(sorted(right));
const isFirst = shard => shard.startsWith('1/');

function executionReceipt({ project, shard, expected, inventory }, events) {
  assert(PROFILES.includes(project) && uniqueIds(expected), 'Expected exact browser IDs.');
  assert(isFirst(shard) ? uniqueIds(inventory) && inventory.length : inventory === undefined,
    'Only the first shard must include the unsharded browser inventory.');
  const expectedIds = new Set(expected);
  const executions = new Set();
  const retried = new Set();
  const duplicates = new Set();
  const passed = new Set();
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
      if (event.status === 'passed') passed.add(event.id);
      else if (event.status === 'skipped') skipped.add(event.id);
      else failed.add(event.id);
    } else {
      errors++;
    }
  }
  return {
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

function verifyExecution(receipt, { project, shard }) {
  const name = project + ' ' + shard;
  assert(receipt?.schema === 1 && receipt.project === project && receipt.shard === shard &&
    PROFILES.includes(project) && uniqueIds(receipt.expected), 'Missing or invalid browser receipt for ' + name);
  assert(isFirst(shard) ? uniqueIds(receipt.inventory) && receipt.inventory.length : receipt.inventory === undefined,
    'Missing or misplaced unsharded inventory for ' + name);
  for (const key of ['passed', 'skipped', 'failed', 'missing', 'unexpected', 'duplicates', 'retried'])
    assert(uniqueIds(receipt[key]), 'Malformed ' + key + ' browser IDs for ' + name);
  const unapproved = receipt.skipped.filter(id => !approved[project].includes(id));
  assert(!unapproved.length, 'Browser skips require explicit approval in ' + name + ': ' + unapproved.join(', '));
  assert(receipt.registered === true && receipt.status === 'passed' && receipt.errors === 0 &&
    !receipt.failed.length && !receipt.missing.length && !receipt.unexpected.length &&
    !receipt.duplicates.length && !receipt.retried.length, 'Incomplete or unsuccessful browser execution for ' + name);
  const executed = [...receipt.passed, ...receipt.skipped];
  assert(uniqueIds(executed) && equalIds(receipt.expected, executed), 'Executed IDs differ from the discovered shard for ' + name);
}

function verifyBrowserCoverage(matrix, evidence) {
  for (const project of PROFILES) {
    const shards = matrix.filter(job => job.project === project);
    if (!shards.length) continue;
    const assigned = [];
    let inventory;
    for (const job of shards) {
      const receipt = evidence[job.key]?.browser;
      verifyExecution(receipt, job);
      assigned.push(...receipt.expected);
      if (isFirst(job.shard)) inventory = receipt.inventory;
    }
    assert(uniqueIds(assigned), 'Browser shards overlap for ' + project);
    assert(inventory && equalIds(inventory, assigned), 'Browser shard union differs from unsharded discovery for ' + project);
  }
}

module.exports = { executionReceipt, verifyExecution, verifyBrowserCoverage };
