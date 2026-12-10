'use strict';

const assert = require('node:assert/strict');
const { test } = require('node:test');
const { comparison, normalise, parseLog, report } = require('./ci-metrics');

const sha = '1'.repeat(40);
const at = seconds => new Date(Date.UTC(2026, 11, 10, 0, 0, seconds)).toISOString();
const job = (id,name,start,end,conclusion,steps=[]) =>
  ({databaseId:id,name,startedAt:at(start),completedAt:at(end),status:'completed',conclusion,steps});
const browserName = 'browser (phone-webkit, 1)';
const profileMap = {commit:sha,profiles:[{profile:'phone-webkit',shards:[[0,1,2],[0,1]]}]};
const good = '✓  1 [phone-webkit] › test/browser/farm.js:1:1 › guarded fictional title (2.1m)';
const bad = '✘  1 [phone-webkit] › test/browser/farm.js:91:2 › guarded fictional title (23.1s)';
const skip = '-  2 [phone-webkit] › test/browser/farm.js:3:1 › spare title';
const logged = 'Running 3 tests using 1 worker\n' + good + '\n' + skip + '\n';
const snapshot = (jobs, logs={}, options={}) => normalise({
  databaseId:options.id ?? 100, attempt:options.attempt ?? 1, headSha:options.sha ?? sha,
  status:'completed', conclusion:'cancelled', startedAt:at(0), jobs
}, {getLog:id=>logs[id] ?? null, selection:options.selection, receipt:options.receipt, fixtureId:options.fixtureId ?? null});

test('reads official timing markers and protects story-bearing titles', () => {
  const result = parseLog('2026-12-10T00:00:00.123Z Running 3 tests using 1 worker\n' +
    '2026-12-10T00:00:01.253Z \u001b[32m' + good + '\u001b[0m\n' + skip + '\n');
  assert.equal(result.planned,3);
  assert.equal(result.cases[0].seconds,126);
  assert.equal(result.cases[1].seconds,null);
  assert.equal(result.cases[1].result,'skipped');
  assert.equal(result.cases[0].id,parseLog(bad).cases[0].id);
  assert.match(result.cases[0].id,/^[a-f0-9]{20}$/);
  assert(!JSON.stringify(result).includes('fictional title'));
  assert.deepEqual(parseLog(null),{availability:'unavailable',planned:null,cases:[]});
});

test('keeps canceled, omitted and unavailable cases distinct in counts and timing', () => {
  const steps = [
    {name:'Set up Node',startedAt:at(9),completedAt:at(12),conclusion:'success'},
    {name:'Build the exact source for this profile',startedAt:at(12),completedAt:at(14),conclusion:'success'},
    {name:"Install this profile's browser",startedAt:at(14),completedAt:at(19),conclusion:'success'},
    {name:'Verify every selected suite in this profile',startedAt:at(19),completedAt:at(43),conclusion:'cancelled'},
  ];
  const run = snapshot([
    job(1,'core',4,17,'success'),
    job(2,browserName,9,46,'cancelled',steps),
    job(3,'browser (phone-webkit, 2)',9,23,'failure'),
    job(4,'browser (phone-webkit, 3)',9,21,'failure'),
  ],{2:logged,4:'Setup aborted before any cases\n'},{selection:profileMap});
  const row = report([run]).runs[0];
  assert.equal(row.wallSeconds,46);
  assert.equal(row.runnerSeconds,76);
  assert.equal(row.browserRunnerSeconds,63);
  assert.equal(row.passed,1);
  assert.equal(row.skipped,1);
  assert.equal(row.failed,0);
  assert.equal(row.unknownPlanJobs,1);
  assert.equal(row.missingLogs,1);
  assert.equal(row.unreportedKnown,3);
  assert.deepEqual(row.browserStages,{setup:3,build:2,browserInstall:5,verification:24,evidence:0,other:0});
  assert.throws(()=>snapshot([],{}, {selection:{...profileMap,commit:'2'.repeat(40)}}), /Plan candidate/);
});

test('keeps same source, proven same runtime, changed fixtures and unknown runtime evidence separate', () => {
  const a = {sha:'a',runtimeId:'r',fixtureId:'f'};
  assert.equal(comparison(a,{...a,runtimeId:null}),'sameSha');
  assert.equal(comparison(a,{...a,sha:'b'}),'sameRuntimeSameFixtureTree');
  assert.equal(comparison(a,{...a,sha:'b',fixtureId:'g'}),'sameRuntimeChangedFixtureTree');
  assert.equal(comparison(a,{...a,sha:'b',fixtureId:null}),'sameRuntimeUnknownFixture');
  assert.equal(comparison(a,{...a,sha:'b',runtimeId:'other'}),'changedRuntime');
  assert.equal(comparison(a,{...a,sha:'b',runtimeId:null}),'unknownRuntime');
  const mk = (id,log) => snapshot([job(id,browserName,3,9,'success')],{[id]:log},{id});
  const result = report([mk(1,good),mk(2,good),mk(3,bad)]);
  assert.equal(result.repeatedPasses.cases,1);
  assert.equal(result.repeatedPasses.seconds,126);
  assert.equal(result.failing[0].failures,1);
  assert.equal(result.slow[0].profile,'phone-webkit');
  assert.deepEqual(result.failing[0].mixedEvidence,['sameSha']);
  assert.throws(()=>report([mk(1,good),mk(1,bad)]),/Duplicate run attempt/);
});

test('current verify.yml job and fractional shard names retain browser results and stage timing', () => {
  const name = 'verify browser (phone-webkit, 1/2)';
  const steps = [{name: 'Verify every selected browser case in this shard', startedAt:at(10), completedAt:at(17)}];
  const row = report([snapshot([job(1,name,3,18,'success',steps)], {1:logged}, {selection:profileMap})]).runs[0];
  assert.equal(row.browserRunnerSeconds,15);
  assert.equal(row.browserStages.verification,7);
  assert.equal(row.passed,1);
  assert.equal(row.unreportedKnown,1);
});
