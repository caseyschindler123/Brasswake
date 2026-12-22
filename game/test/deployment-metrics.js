'use strict';

// Observations only. Never use this log to attest a check, grant approval or
// choose a smaller test selection. Installed alongside the release queue.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const targets = { Everyday:[30,60], Hotfix: [15, 30], Standard: [45, 90], Comprehensive: [256, 305] };
const types = ['requested', 'staged', 'plan', 'local', 'repair', 'queue', 'dispatch', 'workflow',
  'approval', 'hosted', 'publication', 'held', 'abandoned', 'scope', 'followup', 'verification-only', 'continuation'];
const causes = ['game', 'fixture', 'timing', 'environment', 'coverage', 'scope', 'approval', 'interrupted', 'unknown'];
const measures = ['workerMinutes', 'storageBytes', 'queueMinutes', 'approvedSkips', 'unexpectedSkips',
  'repeatFailures', 'missedDependencies', 'regressions', 'urgentFixes', 'rollbacks', 'lostMinutes'];
const fields = new Set(['releaseId', 'type', 'source', 'previousSource', 'path', 'at', 'start', 'result',
  'runId', 'attempt', 'cause', 'jobIntervals', ...measures]);
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const utc = value => typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value.replace(/:(\d\d)Z$/, ':$1.000Z');

function validate(event) {
  assert(event && typeof event === 'object' && Object.keys(event).every(key => fields.has(key)), 'Unknown event field');
  assert(sha(event.releaseId) && types.includes(event.type), 'Invalid release ID or event type');
  assert(sha(event.source) || (event.type === 'requested' && event.source === undefined), 'Invalid source');
  if (event.previousSource !== undefined) assert(sha(event.previousSource), 'Invalid previous source');
  assert(utc(event.at) && (event.start === undefined || (utc(event.start) && Date.parse(event.start) <= Date.parse(event.at))),
    'Use ordered UTC timestamps');
  if (event.jobIntervals !== undefined) assert(event.start && Array.isArray(event.jobIntervals) &&
    event.jobIntervals.length > 0 && event.jobIntervals.every(pair => Array.isArray(pair) && pair.length === 2 &&
      pair.every(utc) && Date.parse(event.start) <= Date.parse(pair[0]) && Date.parse(pair[0]) <= Date.parse(pair[1]) &&
      Date.parse(pair[1]) <= Date.parse(event.at)), 'Invalid job intervals');
  if (event.path !== undefined) assert(typeof event.path === 'string' && Object.hasOwn(targets, event.path), 'Unknown path');
  if (event.cause !== undefined) assert(causes.includes(event.cause), 'Unknown failure cause');
  if (event.result !== undefined)
    assert(['success', 'failure', 'interrupted', 'pending', 'cancelled'].includes(event.result), 'Unknown result');
  for (const key of measures) if (event[key] !== undefined)
    assert(Number.isFinite(event[key]) && event[key] >= 0, 'Invalid metric');
  for (const key of ['attempt', 'runId']) if (event[key] !== undefined)
    assert(Number.isSafeInteger(event[key]) && event[key] > 0, 'Invalid Actions identifier');
  return event;
}

function eventFile(commonDir) {
  const file = path.join(commonDir, 'brasswake-deployments.jsonl');
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (stat) assert(stat.isFile() && stat.nlink === 1, 'Expected a regular timeline file');
  return file;
}

function appendEvent(commonDir, event) {
  const entry = validate({ ...event, at: event.at ?? new Date().toISOString() });
  if (entry.type === 'continuation') linkReplacements([...readEvents(commonDir), entry]);
  fs.appendFileSync(eventFile(commonDir), JSON.stringify(entry) + '\n', { mode: 0o600 });
}

function readEvents(commonDir) {
  const file = eventFile(commonDir);
  if (!fs.existsSync(file)) return [];
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  assert.equal(lines.pop(), '', 'Incomplete timeline entry');
  return lines.map(line => validate(JSON.parse(line)));
}

function minutes(start, end) {
  return start && end && Date.parse(start) <= Date.parse(end) ? (Date.parse(end) - Date.parse(start)) / 60000 : null;
}

function activeMinutes(events) {
  let end = 0, total = null;
  const intervals = events.flatMap(e => e.jobIntervals?.map(([start, at]) => ({ start, at })) ?? (e.start ? [e] : []));
  for (const e of intervals.sort((a, b) => Date.parse(a.start) - Date.parse(b.start))) {
    total = (total ?? 0) + Math.max(0, Date.parse(e.at) - Math.max(end, Date.parse(e.start)));
    end = Math.max(end, Date.parse(e.at));
  }
  return total === null ? null : total / 60000;
}

function distribution(values) {
  const xs = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = xs.length;
  return { n, median: n ? (xs[Math.floor((n - 1) / 2)] + xs[Math.floor(n / 2)]) / 2 : null,
    p90: n ? xs[Math.ceil(n * 0.9) - 1] : null };
}

// An approved re-selection can mint a new queue ID. Preserve both raw histories
// and associate them explicitly. Never guess from time proximity or filenames.
function linkReplacements(events) {
  const roots = new Map();
  // Legacy handoff wrote the preceding SHA as the release ID on repair.
  // Only an explicit parent with a unique earlier dispatch can link it.
  for (const repair of events.filter(e => e.type === 'repair' && e.previousSource === e.releaseId)) {
    if (events.some(e => e.releaseId === repair.releaseId && e.type === 'staged')) continue;
    const parents = new Set(events.filter(e => e.type === 'dispatch' && e.source === repair.previousSource &&
      Date.parse(e.at) < Date.parse(repair.at)).map(e => e.releaseId));
    if (parents.size !== 1) continue;
    const [parent] = parents;
    if (parent === repair.releaseId || events.some(e => e.releaseId === parent &&
        (e.type === 'abandoned' || e.type === 'held' || e.type === 'hosted' && e.result === 'success'))) continue;
    roots.set(repair.releaseId, parent);
  }
  for (const e of events.filter(e => e.type === 'continuation')) {
    const old = events.filter(x => x.releaseId === e.releaseId);
    const next = events.find(x => x.releaseId === e.source && x.type === 'staged');
    assert(!roots.has(e.source) && !roots.has(e.releaseId) && e.releaseId !== e.source &&
      ![...roots.values()].includes(e.source) && next && old.some(x => x.type === 'staged' &&
        Date.parse(x.at) <= Date.parse(next.at)) && old.some(x => x.type === 'abandoned' || x.type === 'held') &&
      !old.some(x => x.type === 'hosted' && x.result === 'success'), 'Expected an unverified prior release and a fresh staged successor');
    roots.set(e.source, e.releaseId);
  }
  return events.map(e => roots.has(e.releaseId) ? { ...e, releaseId: roots.get(e.releaseId) } : e);
}

function summarize(events, now) {
  events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const first = type => events.find(e => e.type === type)?.at;
  const staged = first('staged'), requested = first('requested');
  const confirmation = events.find(e => e.type === 'hosted' && e.result === 'success');
  // The queue can be closed much later than successful hosted verification.
  // Require its confirmation before using the exact publication timestamp.
  const publication = events.find(e => e.type === 'publication' && e.result === 'success' &&
    e.source === confirmation?.source && Date.parse(e.at) <= Date.parse(confirmation.at));
  const hosted = publication?.at ?? confirmation?.at;
  const last = events.filter(e => ['staged', 'held', 'abandoned', 'repair', 'dispatch'].includes(e.type)).at(-1);
  const status = hosted ? 'verified' : first('verification-only') ? 'verification-only'
    : ['held', 'abandoned'].includes(last?.type) ? last.type : 'open';
  const paths = events.filter(e => e.path).map(e => e.path);
  const attempts = new Map();
  for (const e of events.filter(e => e.type === 'workflow' && e.runId && e.attempt))
    attempts.set(e.runId + '/' + e.attempt, e);
  const jobs = [...attempts.values()].sort((a, b) => Date.parse(a.start || a.at) - Date.parse(b.start || b.at));
  const firstReview = jobs[0];
  const firstPassed = !firstReview || firstReview.attempt !== 1 || !firstReview.result || firstReview.result === 'pending' ||
    (first('dispatch') && events.find(e => e.type === 'dispatch').source !== firstReview.source)
    ? null : firstReview.result === 'success';
  const dispatch = first('dispatch') || firstReview?.start;
  const repaired = events.some(e => ['repair', 'continuation'].includes(e.type) || ['failure', 'interrupted', 'cancelled'].includes(e.result)) ||
    jobs.length > 1;
  const observed = events.filter(e => e.type !== 'workflow').concat(jobs);
  const approval = events.find(e => e.type === 'approval');
  const approved = jobs.find(e => e.runId === approval?.runId && e.attempt === approval.attempt && e.result === 'success');
  const followupEnd = hosted && Date.parse(hosted) + 7 * 86400000;
  const samples = observed.filter(e => e.type !== 'followup' ||
    (hosted && Date.parse(e.at) >= Date.parse(hosted) && Date.parse(e.at) <= followupEnd));
  return {
    releaseId: events[0].releaseId, status, reason: hosted ? null : last?.cause ?? null,
    path: paths.at(-1) ?? 'Unknown', initialPath: paths[0] ?? null,
    pathChanged: new Set(paths).size > 1,
    scopeChanges: events.filter(e => e.type === 'scope').length, sources: [...new Set(events.map(e => e.source).filter(Boolean))],
    staged, hosted: hosted ?? null, queueClosed: confirmation?.at ?? null,
    ageMinutes: hosted || status === 'verification-only' ? null : minutes(staged || requested, now),
    elapsedMinutes: minutes(staged, hosted), requestMinutes: minutes(requested, hosted),
    preStageMinutes: minutes(requested, staged), dispatchMinutes: minutes(dispatch, hosted),
    activeMinutes: activeMinutes(observed.filter(e => ['local', 'workflow', 'repair', 'hosted', 'publication'].includes(e.type))),
    approvalMinutes: activeMinutes(events.filter(e => e.type === 'approval')),
    handoffMinutes: minutes(approved?.at, approval?.at),
    reviews: jobs.length ? new Set(jobs.map(e => e.runId)).size : null,
    attempts: jobs.length || null, firstPassed, outcome: repaired ? 'repaired' : firstPassed ? 'clean' : 'unknown',
    publicationAttempts: events.filter(e => e.type === 'publication').length || null,
    causes: [...new Set(events.map(e => e.cause).filter(Boolean))],
    followupDue: hosted ? new Date(followupEnd).toISOString() : null,
    followupObserved: samples.some(e => e.type === 'followup'),
    ...Object.fromEntries(measures.map(key => [key, samples.reduce((sum, e) =>
      e[key] === undefined ? sum : (sum ?? 0) + e[key], null)])),
  };
}

function scorecard(events, now = new Date().toISOString()) {
  assert(utc(now), 'Expected UTC reporting time');
  const releases = Object.values(Object.groupBy(linkReplacements(events.map(validate)), e => e.releaseId)).map(list => summarize(list, now));
  const groups = {};
  for (const release of releases.filter(e => e.status === 'verified')) {
    for (const name of [release.path, release.path + '/' + release.outcome]) (groups[name] ??= []).push(release);
  }
  const summaries = {};
  for (const [name, rows] of Object.entries(groups)) {
    const known = rows.filter(row => row.firstPassed !== null);
    summaries[name] = { count: rows.length, firstReviewSample: known.length,
      firstReviewRate: known.length ? known.filter(row => row.firstPassed).length / known.length : null,
      ...Object.fromEntries(['elapsedMinutes', 'dispatchMinutes', 'activeMinutes', 'approvalMinutes', 'handoffMinutes', 'reviews', 'attempts',
        ...measures].map(key => [key, distribution(rows.map(row => row[key]))])) };
  }
  return { asOf: now, releases, summaries };
}

function forecast(pathName, events) {
  assert(Object.hasOwn(targets, pathName), 'Unknown path');
  const observed = scorecard(events).summaries[pathName]?.elapsedMinutes ?? distribution([]);
  return { path: pathName, budgetMinutes: targets[pathName], observed,
    estimateMinutes: observed.n >= 3 ? [observed.median, observed.p90] : targets[pathName],
    basis: observed.n >= 3 ? 'observed median to p90' : 'unvalidated plan budget' };
}

if (require.main === module) {
  const [command, arg] = process.argv.slice(2);
  const dir = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim();
  if (command === 'record') appendEvent(dir, JSON.parse(fs.readFileSync(arg, 'utf8')));
  else if (command === 'collect') {
    const additions = require('./deployment-metrics-collect').collect(linkReplacements(readEvents(dir)), arg);
    for (const entry of additions) appendEvent(dir, entry);
    console.log(JSON.stringify({ recorded: additions.length }));
  }
  else if (command === 'report' || command === 'forecast')
    console.log(JSON.stringify(command === 'report' ? scorecard(readEvents(dir)) : forecast(arg, readEvents(dir)), null, 2));
  else throw Error('Use report, record <event.json>, collect <releaseId> or forecast <Hotfix|Standard|Comprehensive>');
}

module.exports = { appendEvent, readEvents, scorecard, forecast, distribution };
