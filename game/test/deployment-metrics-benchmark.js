'use strict';

// Local experiments only. Store stdout outside the checkout. The runner owns
// isolated receipts. These observations confer no authority to use more workers.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { distribution } = require('./deployment-metrics');
const digest = input => createHash('sha256').update(JSON.stringify(input)).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

function sample() {
  const { bsize, bavail } = fs.statfsSync('.');
  const times = os.cpus().map(cpu => cpu.times);
  return {
    idle: times.reduce((sum, t) => sum + t.idle, 0),
    total: times.reduce((sum, t) => sum + t.user + t.sys + t.nice + t.irq + t.idle, 0),
    freeBytes: os.freemem(), diskFreeBytes: bsize * bavail,
  };
}

function trial(plan, workers, option, run = require('./verification-receipt').runEvidence) {
  assert([1, 2, 3, 4].includes(workers), 'Use one to four workers');
  assert(plan.kind === 'combined' && plan.checks.every(check => ['browser', 'node-test', 'diff'].includes(check.type)),
    'Use a combined plan without hosted probes');
  const resume = option?.startsWith('--resume=') && option.slice(9);
  const stopAt = option?.startsWith('--stop-at=') && Number(option.slice(10));
  assert(!option || (resume && path.isAbsolute(resume)) || (Number.isSafeInteger(stopAt) && stopAt > 0), 'Invalid option');
  const expected = plan.checks.flatMap(c => c.type === 'browser' ? c.cases.map(item => [c.profile, item.file, item.title]) : []);
  assert(expected.length && new Set(expected.map(row => JSON.stringify(row))).size === expected.length,
    'Require distinct browser cases');
  const samples = [sample()], start = Date.now();
  const interrupted = Error('Intentional checkpoint stop');
  let file, outcomes, observed = 0;
  try {
    outcomes = run(plan, { workers, benchmark: resume || true, onCheckpoint(checkpoint) {
      samples.push(sample());
      file = checkpoint.file;
      observed += checkpoint.result.completed?.length || 0;
      if (stopAt && observed >= stopAt) throw interrupted;
    } });
  } catch (error) {
    if (error !== interrupted) throw error;
  }
  samples.push(sample());
  const [first, last] = [samples[0], samples.at(-1)];
  const completed = [];
  for (const result of outcomes?.results ?? []) {
    const check = plan.checks.find(c => c.id === result.id);
    if (check?.type === 'browser') for (const item of result.completed ?? [])
      completed.push([check.profile, item.file, item.title, item.status, item.id]);
  }
  const actual = completed.map(row => row.slice(0, 3));
  const order = (a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'en');
  const matched = digest(expected.sort(order)) === digest(actual.sort(order));
  return {
    plan: digest(plan), workers, revision: plan.revision, file: outcomes?.file ?? file,
    inputs: outcomes?.inputs?.package ? digest(outcomes.inputs) : null,
    interrupted: !outcomes, resumed: Boolean(resume), expected: expected.length,
    observed: outcomes ? completed.length : observed, matchesPlan: matched,
    passed: Boolean(outcomes?.benchmark && outcomes.inputs?.package && !outcomes.blockers.length && outcomes.results.length === plan.checks.length &&
      outcomes.results.every(r => r.status === 'passed') && matched && completed.every(row => row[3] === 'passed')),
    output: digest(completed.sort(order)), wallMinutes: (Date.now() - start) / 60000,
    cpuBusyFraction: last.total === first.total ? null : 1 - (last.idle - first.idle) / (last.total - first.total),
    minFreeBytes: Math.min(...samples.map(s => s.freeBytes)),
    minDiskFreeBytes: Math.min(...samples.map(s => s.diskFreeBytes)),
    graphicsContention: null,
  };
}

function compare(trials) {
  assert(trials.length && new Set(trials.map(t => t.file)).size === trials.length, 'Require distinct trial receipts');
  for (const t of trials) assert(t.plan && t.plan === trials[0].plan && t.inputs && t.inputs === trials[0].inputs &&
    t.file && [1, 2, 3, 4].includes(t.workers) &&
    !t.resumed && !t.interrupted && Number.isFinite(t.wallMinutes) && t.wallMinutes >= 0,
  'Only compare fresh, uninterrupted trials of one plan with identical inputs');
  const settings = [1, 2, 3, 4].map(workers => {
    const rows = trials.filter(t => t.workers === workers);
    const failures = rows.filter(t => !t.passed).length;
    return { workers, failures, failureRate: rows.length ? failures / rows.length : null,
      minutes: distribution(rows.map(t => t.wallMinutes)) };
  });
  return { plan: trials[0].plan, cases: trials[0].expected, settings,
    sameOutcomes: trials.every(t => t.matchesPlan && t.output && t.output === trials[0].output),
    fullSample: trials[0].expected === 358 && settings.every(s => s.minutes.n >= 3) };
}

if (require.main === module) {
  const [command, ...args] = process.argv.slice(2);
  if (command === 'run') {
    assert(args.length === 2 || args.length === 3);
    const report = trial(read(args[0]), Number(args[1]), args[2]);
    console.log(JSON.stringify(report, null, 2));
    if (!report.passed) process.exitCode = 1;
  } else if (command === 'compare') console.log(JSON.stringify(compare(args.map(read)), null, 2));
  else throw Error('Use run <plan.json> <1|2|3> [--stop-at=N|--resume=absoluteFile] or compare <trial.json>...');
}

module.exports = { compare, trial };
