#!/usr/bin/env node
'use strict';

const { execFileSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { stripVTControlCharacters } = require('node:util');

const repo = 'caseyschindler123/Brasswake';
const shaPattern = /^[a-f0-9]{40}$/;
const hashPattern = /^[a-f0-9]{64}$/;
const hash = value => createHash('sha256').update(value).digest('hex');
const sum = values => values.reduce((total, value) => total + (value ?? 0), 0);
const uniq = values => [...new Set(values)];
const readJSON = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const text = file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
const timestamp = value => typeof value === 'string' && !value.startsWith('0001-') &&
  Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;
const seconds = (start, end) => start !== null && end !== null && end >= start ? (end - start) / 1000 : null;

function percentile(values, fraction) {
  const sorted = values.filter(Number.isFinite).sort((left, right) => left - right);
  return sorted[Math.floor((sorted.length - 1) * fraction)] ?? null;
}

function parseLog(log) {
  if (log === null) return { availability: 'unavailable', planned: null, cases: [] };
  const stripped = stripVTControlCharacters(log).replace(/^\d{4}-\d\d-\d\dT\S+Z\s?/gm, '');
  const planned = [...stripped.matchAll(/^\s*Running (\d+) tests? using \d+ workers?/gm)].map(match => Number(match[1]));
  const matches = stripped.matchAll(/^\s*(✓|✘|-|x)\s+(\d+) \[([\w-]+)\] › (?:test\/browser\/)?([\w./-]+\.js):\d+:\d+ › ([^\r\n]+?)(?: \((\d+(?:\.\d+)?)(ms|s|m|h)\))?\s*$/gm);
  const cases = [...matches].map(([, mark, ordinal, profile, source, title, value, unit]) => ({
    ordinal: Number(ordinal),
    profile,
    source: path.posix.basename(source),
    // Titles can include story content. Expose stable identifiers and the source file only.
    id: hash(source + '\0' + title).slice(0, 20),
    result: { '✓': 'passed', '✘': 'failed', '-': 'skipped', x: 'failed' }[mark],
    seconds: unit ? Number(value) * ({ ms: .001, s: 1, m: 60, h: 3600 })[unit] : null,
  }));
  return { availability: 'available', planned: planned.length === 1 ? planned[0] : null, cases };
}

const browserJob = /^(?:verify )?browser \(([^,]+), (\d+)(?:\/\d+)?\)$/;

function profilePlan(selection, name) {
  const match = name.match(browserJob);
  if (!match) return null;
  const profile = selection?.profiles?.find(item => item.profile === match[1]);
  return profile?.shards?.[Number(match[2]) - 1]?.length ?? null;
}

function stepGroup(name) {
  if (/^Verify (?:every selected (?:suite|browser case)|selected (?:rules|core)|deployed commit|the still-current)/.test(name)) return 'verification';
  if (/^(?:Build |Verify publication artifact)/.test(name)) return 'build';
  if (/^(?:Install .*browser|Install this profile)/.test(name)) return 'browserInstall';
  if (/^(?:Set up |Check out |Install .*dependencies|Run actions\/(?:setup-node|checkout)@|Run npm ci|Check and unpack)/.test(name)) return 'setup';
  if (/^(?:Retain |Upload |Run actions\/(?:upload|download)-artifact@)/.test(name)) return 'evidence';
  return 'other';
}

function exactFixtureId(sha) {
  if (!shaPattern.test(sha)) return null;
  try {
    const objects = ['game/test', 'game/playwright.config.js', 'game/package-lock.json'];
    const fingerprints = execFileSync('git', ['rev-parse', ...objects.map(file => sha + ':' + file)],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split(/\r?\n/);
    return fingerprints.length === objects.length && fingerprints.every(id => shaPattern.test(id)) ?
      hash(fingerprints.join('\n')) : null;
  } catch (_) { return null; }
}

function exactRuntimeId(receipt, sha) {
  if (receipt?.commit !== sha) return null;
  const fields = [receipt.htmlSha256, receipt.manifestSha256, receipt.workerSha256];
  return fields.every(value => hashPattern.test(value)) ? hash(fields.join('\n')) : null;
}

function measures(job) {
  const started = timestamp(job.startedAt ?? job.started_at);
  const finished = timestamp(job.completedAt ?? job.completed_at);
  const groups = Object.fromEntries(['setup','build','browserInstall','verification','evidence','other'].map(key => [key, 0]));
  for (const step of job.steps ?? []) {
    const duration = seconds(timestamp(step.startedAt ?? step.started_at), timestamp(step.completedAt ?? step.completed_at));
    if (duration !== null) groups[stepGroup(step.name)] += duration;
  }
  return { started, finished, runnerSeconds: seconds(started, finished), groups };
}

function normalise(run, { getLog, selection, receipt, fixtureId = exactFixtureId(run.headSha) }) {
  if (!Number.isSafeInteger(run.databaseId) || !shaPattern.test(run.headSha) || !Number.isSafeInteger(run.attempt)) {
    throw new Error('Expected exact GitHub run metadata');
  }
  if (selection && (selection.commit ?? selection.candidate) !== run.headSha) {
    throw new Error('Plan candidate does not match the archived run SHA');
  }
  const jobs = run.jobs.map(job => {
    const browser = browserJob.test(job.name);
    const observed = browser ? parseLog(getLog(job.databaseId ?? job.id)) : null;
    return {
      id: job.databaseId ?? job.id, name: job.name, status: job.status, conclusion: job.conclusion,
      browser, ...measures(job),
      failedSteps: (job.steps ?? []).filter(step => step.conclusion === 'failure').map(step => step.name),
      observed: browser ? { ...observed, planned: profilePlan(selection, job.name) ?? observed.planned } : null,
    };
  });
  return {
    id: run.databaseId, attempt: run.attempt, sha: run.headSha, status: run.status, conclusion: run.conclusion,
    fixtureId, runtimeId: exactRuntimeId(receipt, run.headSha),
    started: timestamp(run.startedAt ?? run.createdAt), jobs,
  };
}

function fromArchive(dir) {
  const optional = name => {
    const file = path.join(dir, name);
    return fs.existsSync(file) ? readJSON(file) : null;
  };
  let run = optional('run.json');
  if (!run) {
    const inventory = optional('failure-intake.json');
    const archived = optional('raw-jobs.json');
    if (!inventory || !archived?.jobs?.length ||
      !archived.jobs.every(job => job.head_sha === inventory.candidate && job.run_id === inventory.run &&
        job.run_attempt === archived.jobs[0].run_attempt)) {
      throw new Error('Expected run.json or matching legacy raw-jobs.json and failure-intake.json');
    }
    run = { databaseId:inventory.run, headSha:inventory.candidate, attempt:archived.jobs[0].run_attempt,
      status:'archived', conclusion:'unknown', jobs:archived.jobs };
  }
  return normalise(run, {
    selection: optional('planned-browser-totals.json'),
    receipt: optional('core-build-receipt.json'),
    getLog: id => text(path.join(dir, 'job-' + id + '.log')) ??
      text(path.join(dir, 'raw-job-logs', id + '.log')) ?? text(path.join(dir, id + '.log')),
  });
}

function github(args) {
  return execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
    timeout: 25000, stdio: ['ignore', 'pipe', 'ignore'] });
}

function fromGitHub(id, metadataOnly) {
  let run;
  try {
    run = JSON.parse(github(['run', 'view', id, '-R', repo,
      '--json', 'attempt,databaseId,headSha,status,conclusion,startedAt,jobs']));
  } catch (_) { throw new Error('Cannot read GitHub Actions metadata. Check gh auth status and the run ID.'); }
  const terminal = new Set(run.jobs.filter(job => job.status === 'completed' && job.conclusion !== 'skipped')
    .map(job => job.databaseId));
  return normalise(run, {
    getLog(job) {
      if (metadataOnly || !terminal.has(job)) return null;
      try { return github(['api', `repos/${repo}/actions/jobs/${job}/logs`, '--allow-escape-sequences']); }
      catch (_) { return null; }
    },
  });
}

function reportRun(run) {
  const timed = run.jobs.filter(job => job.runnerSeconds !== null && job.conclusion !== 'skipped' &&
    (job.status === 'completed' || !!job.finished));
  const browser = run.jobs.filter(job => job.browser);
  const observed = browser.map(job => job.observed);
  const markers = observed.flatMap(job => job.cases);
  const starts = timed.map(job => job.started).filter(value => value !== null);
  const finishes = timed.map(job => job.finished).filter(value => value !== null);
  const wallStart = run.started ?? (starts.length ? Math.min(...starts) : null);
  return {
    id: run.id, attempt: run.attempt, sha: run.sha, status: run.status, conclusion: run.conclusion,
    wallSeconds: seconds(wallStart, finishes.length ? Math.max(...finishes) : null),
    runnerSeconds: timed.length ? sum(timed.map(job => job.runnerSeconds)) : null,
    browserRunnerSeconds: browser.some(job => job.runnerSeconds !== null) ?
      sum(browser.map(job => job.runnerSeconds)) : null,
    browserStages: Object.fromEntries(['setup','build','browserInstall','verification','evidence','other']
      .map(key => [key, sum(browser.map(job => job.groups[key]))])),
    browserJobs: browser.length,
    browserOutcomes: Object.fromEntries(['success','failure','cancelled','skipped']
      .map(key => [key, browser.filter(job => job.conclusion === key).length])),
    missingLogs: observed.filter(job => job.availability !== 'available').length,
    unknownPlanJobs: observed.filter(job => job.planned === null).length,
    plannedKnown: sum(observed.map(job => job.planned)),
    unreportedKnown: sum(observed.map(job => job.planned === null ? 0 : Math.max(0, job.planned - job.cases.length))),
    outsidePlanMarkers: sum(observed.map(job => job.planned === null ? 0 : Math.max(0, job.cases.length - job.planned))),
    passed: markers.filter(c => c.result === 'passed').length,
    failed: markers.filter(c => c.result === 'failed').length,
    skipped: markers.filter(c => c.result === 'skipped').length,
    timedCases: markers.filter(c => c.seconds !== null).length,
    caseSeconds: sum(markers.map(c => c.seconds)),
    gates: run.jobs.filter(job => !job.browser).map(job => ({
      job:job.name, conclusion:job.conclusion, status:job.status, runnerSeconds:job.runnerSeconds,
    })),
    failedJobSteps: run.jobs.flatMap(job => job.failedSteps.map(step => ({ job:job.name, step }))),
  };
}

function comparison(left, right) {
  if (left.sha === right.sha) return 'sameSha';
  if (!left.runtimeId || !right.runtimeId) return 'unknownRuntime';
  if (left.runtimeId !== right.runtimeId) return 'changedRuntime';
  if (!left.fixtureId || !right.fixtureId) return 'sameRuntimeUnknownFixture';
  return left.fixtureId === right.fixtureId ? 'sameRuntimeSameFixtureTree' : 'sameRuntimeChangedFixtureTree';
}

function byCase(runs) {
  const map = new Map();
  for (const run of runs) for (const job of run.jobs) {
    for (const c of job.observed?.cases ?? []) {
      const key = c.profile + ' ' + c.id;
      if (!map.has(key)) map.set(key, { id:c.id, source:c.source, profile:c.profile, rows:[] });
      map.get(key).rows.push({ ...c, run });
    }
  }
  return [...map.values()].map(({ rows, ...key }) => {
    const observed = rows.filter(c => c.result !== 'skipped');
    const passes = rows.filter(c => c.result === 'passed');
    const failures = rows.filter(c => c.result === 'failed');
    const exposure = new Map();
    for (const c of passes) {
      const runKey = c.run.id + ':' + c.run.attempt;
      if (!exposure.has(runKey)) exposure.set(runKey,c.seconds);
    }
    const elapsed = observed.map(c => c.seconds);
    return { ...key, passes:passes.length, failures:failures.length, skips:rows.length-observed.length,
      passingRuns:exposure.size, timed:elapsed.filter(Number.isFinite).length,
      p50Seconds:percentile(elapsed,.5), p90Seconds:percentile(elapsed,.9), maxSeconds:percentile(elapsed,1),
      cumulativeSeconds:sum(elapsed),
      repeatPassSeconds:sum([...exposure.values()].slice(1)),
      mixedEvidence:uniq(passes.flatMap(pass=>failures.map(fail=>comparison(pass.run,fail.run)))),
    };
  });
}

function report(runs, top = 10) {
  const seen = new Set();
  const ordered = [...runs].sort((a,b) => (a.started ?? 0) - (b.started ?? 0) || a.id - b.id || a.attempt - b.attempt);
  for (const run of ordered) {
    const key = `${run.id}:${run.attempt}`;
    if (seen.has(key)) throw new Error('Duplicate run attempt ' + key);
    seen.add(key);
  }
  const details = ordered.map(reportRun), cases = byCase(ordered);
  const rank = (items, getValue) => [...items].sort((left,right)=>getValue(right)-getValue(left) ||
    left.source.localeCompare(right.source) || (left.id || '').localeCompare(right.id || '')).slice(0,top);
  const groupCounts = new Map();
  for (const entry of cases) {
    if (!groupCounts.has(entry.source)) groupCounts.set(entry.source, { source:entry.source, failures:0, caseSeconds:0 });
    const group = groupCounts.get(entry.source);
    group.failures += entry.failures;
    group.caseSeconds += entry.cumulativeSeconds;
  }
  const failures=cases.filter(item=>item.failures);
  const mixed=failures.filter(item=>item.mixedEvidence.length);
  return {
    totals:Object.fromEntries(['wallSeconds','runnerSeconds','browserRunnerSeconds','plannedKnown','unreportedKnown',
      'passed','failed','skipped','outsidePlanMarkers','missingLogs','unknownPlanJobs','caseSeconds']
      .map(key => [key, details.some(r => r[key] !== null) ? sum(details.map(r => r[key])) : null])),
    runs:details, caseCount:cases.length,
    repeatedPasses:{cases:cases.filter(item=>item.passingRuns>1).length,
      seconds:sum(cases.map(item=>item.repeatPassSeconds))},
    sourceGroups:rank([...groupCounts.values()], item=>item.failures),
    slow:rank(cases.filter(item=>item.timed),item=>item.p90Seconds),
    failing:rank(failures,item=>item.failures),
    mixed:rank(mixed,item=>item.failures),
    mixedEvidenceTypes:uniq(mixed.flatMap(item=>item.mixedEvidence)).sort().map(evidence=>({
      evidence, cases:mixed.filter(item=>item.mixedEvidence.includes(evidence)).length
    })),
  };
}

function printReport(result) {
  const mins = value => value === null ? '—' : (value/60).toFixed(1);
  const headings = ['run/attempt','result','wall m','runner m','pass','fail','skip','known unreported','unknown plans','unavailable logs'];
  console.log(headings.join('\t'));
  for (const r of result.runs) console.log([`${r.id}/${r.attempt}`,r.conclusion||r.status,mins(r.wallSeconds),
    mins(r.runnerSeconds),r.passed,r.failed,r.skipped,r.unreportedKnown,r.unknownPlanJobs,r.missingLogs].join('\t'));
  console.log('Browser setup/build/install/verify minutes',
    ['setup','build','browserInstall','verification'].map(k=>mins(sum(result.runs.map(r=>r.browserStages[k])))).join(' / '));
  console.log('Repeated passing cases', result.repeatedPasses.cases, '| repeated pass minutes', mins(result.repeatedPasses.seconds));
  if (result.runs.length === 1) {
    for (const gate of result.runs[0].gates) {
      console.log(gate.job, gate.conclusion || gate.status, mins(gate.runnerSeconds) + 'm');
    }
    for (const failure of result.runs[0].failedJobSteps) console.log('Failed step', failure.job, failure.step);
  }
  for (const [label, rows, value] of [['Failures by source',result.sourceGroups.filter(r=>r.failures),r=>r.failures],
    ['Slow cases by p90 seconds',result.slow,r=>r.p90Seconds],['Failing cases',result.failing,r=>r.failures],
    ['Pass/fail variation',result.mixed,r=>r.mixedEvidence.join(', ')]]) {
    if (rows.length) console.log('\n'+label+'\n'+rows.map(r=>[r.source,r.profile,r.profile?r.id:null,value(r)].filter(v=>v!=null).join('\t')).join('\n'));
  }
}

function usage() {
  return 'Usage:\n  node game/test/ci-metrics.js status <run-id|archive-dir> [--json|--snapshot] [--metadata-only]\n' +
    '  node game/test/ci-metrics.js summary <snapshot|archive-dir> ... [--json]';
}

function main(args) {
  const [command,...rest] = args;
  const flags = new Set(rest.filter(arg=>arg.startsWith('--')));
  const inputs = rest.filter(arg=>!arg.startsWith('--'));
  if (!['status','summary'].includes(command) || !inputs.length ||
    [...flags].some(flag=>!['--json','--snapshot','--metadata-only'].includes(flag)) ||
    command === 'status' && inputs.length !== 1 ||
    command === 'summary' && (flags.has('--snapshot') || flags.has('--metadata-only'))) throw new Error(usage());
  const runs = inputs.flatMap(input => {
    if (command === 'status' && /^\d+$/.test(input)) return [fromGitHub(input, flags.has('--metadata-only'))];
    if (fs.statSync(input).isDirectory()) return [fromArchive(input)];
    if (command !== 'summary') throw new Error(usage());
    const snapshot = readJSON(input);
    if (snapshot.version !== 1 || !Array.isArray(snapshot.runs)) throw new Error('Expected a version 1 metrics snapshot');
    return snapshot.runs;
  });
  if (flags.has('--snapshot')) return console.log(JSON.stringify({version:1,runs},null,2));
  const result = report(runs);
  if (flags.has('--json')) console.log(JSON.stringify(result,null,2));
  else printReport(result);
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { comparison, normalise, parseLog, report };
