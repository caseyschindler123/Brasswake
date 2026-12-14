const assert = require('node:assert/strict');
const { timingIdentity, verifyExecution } = require('./browser-execution');

const binding = ['key', 'commit', 'run', 'planSha256', 'packageSha256', 'archiveSha256'];

function verifyOriginalFailure(initial, current, job) {
  assert(initial?.schema === 1 && initial.attempt === '1' && Number(current.attempt) > 1 &&
    initial.result === 'failed' && !initial.browserRetry &&
    binding.every(field => initial[field] === current[field]),
  'Original failure is from a different run, attempt, job or package.');
  verifyExecution(initial.browser, job, { completedFailure: true });
  assert.deepEqual(timingIdentity(initial.browser.timing),
    timingIdentity({ run: current.run, attempt: initial.attempt, source: current.commit }),
    'Original failure was not reported by its identified run attempt.');
  return initial.browser;
}

function mergeBrowserRetry(initial, replay, current, job) {
  const original = verifyOriginalFailure(initial, current, job);
  verifyExecution(replay, { project: job.project, shard: '1/1' });
  assert.deepEqual(timingIdentity(replay.timing),
    timingIdentity({ run: current.run, attempt: current.attempt, source: current.commit }),
    'Browser replay is from a different run attempt.');
  assert.deepEqual(replay.passed.slice().sort(), original.failed.slice().sort(),
    'Browser replay must pass exactly the original failed cases.');
  assert.deepEqual(replay.inventory, replay.expected, 'Browser replay discovered a different subset.');
  const { timing, ...coverage } = original;
  return { ...coverage, passed: [...original.passed, ...replay.passed].sort(), failed: [], status: 'passed' };
}

module.exports = { mergeBrowserRetry, verifyOriginalFailure };
