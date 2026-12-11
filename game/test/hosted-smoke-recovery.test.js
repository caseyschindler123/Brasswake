'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const {request,publication,approvedInputs,visitCases} = require('./hosted-smoke-recovery');

const source = 'd30183253184d306e0228876e835cc558cbc23b2';
const owner = 'caseyschindler123';
const repository = owner+'/Brasswake';
const env = {GITHUB_REF:'refs/heads/codex/hosted-recovery/'+source+'/71/1',GITHUB_EVENT_NAME:'push',
  GITHUB_REPOSITORY:repository,GITHUB_REPOSITORY_OWNER:owner,GITHUB_ACTOR:owner,GITHUB_TRIGGERING_ACTOR:owner,
  GITHUB_SHA:'a'.repeat(40),GITHUB_RUN_ID:'99',GITHUB_RUN_ATTEMPT:'1'};
const publicationRun = {id:71,run_attempt:1,workflow_id:12,path:'.github/workflows/publish-approved.yml',
  event:'workflow_dispatch',actor:{login:owner},triggering_actor:{login:owner},head_sha:source,head_branch:'main',
  head_repository:{full_name:repository},status:'completed',conclusion:'failure'};
const stepped = (number,name,conclusion='success')=>({number,name,conclusion});
const originalJobs = () => ({total_count:3,jobs:[
  {id:100,name:'prepare',conclusion:'success',steps:[
    stepped(1,'Require owner dispatch on the approved main revision'),stepped(8,'Stage the exact verified tar for Pages')]},
  {id:101,name:'deploy',conclusion:'failure',steps:[
    stepped(7,'Run actions/deploy-pages@'+'d'.repeat(40)),stepped(8,'Verify public identity and actual game behavior','failure')]},
  {id:102,name:'record-verified',conclusion:'skipped',steps:[]},
].map(job=>({...job,status:'completed',run_id:71,run_attempt:1}))});

test('only the owner can push an exact recovery branch for the already published source',()=>{
  assert.deepEqual(request(env).publication,{run:'71',attempt:'1'});
  for (const change of [
    {GITHUB_TRIGGERING_ACTOR:'helper'},{GITHUB_ACTOR:'helper'},{GITHUB_EVENT_NAME:'pull_request'},
    {GITHUB_REPOSITORY:'another/Brasswake'},{GITHUB_REF:env.GITHUB_REF+'/other'},
    {GITHUB_REF:env.GITHUB_REF.replace('/71/','/071/')},{GITHUB_REF:env.GITHUB_REF.replace(source,'b'.repeat(40))},
  ]) assert.throws(()=>request({...env,...change}));
});

test('original official attempt must prove owner approval, successful Pages deployment and later smoke failure',()=>{
  const req = request(env);
  const verify = (jobs,run=publicationRun,latest=publicationRun)=>publication(req,latest,run,{id:12},jobs);
  assert.deepEqual(verify(originalJobs()),{run:'71',attempt:'1',prepareJob:'100',deployJob:'101'});
  assert.throws(()=>verify(originalJobs(),publicationRun,{...publicationRun,run_attempt:2}),/latest failed/);
  assert.throws(()=>verify(originalJobs(),{...publicationRun,actor:{login:'helper'}}),/owner-approved/);
  for (const change of [
    x=>{x.jobs[0].steps.pop();}, x=>{x.jobs[1].steps[0].conclusion='skipped';},
    x=>{x.jobs[1].steps[0].number=9;}, x=>{x.jobs[1].steps[1].conclusion='skipped';},
    x=>{x.jobs[1].run_attempt=2;}, x=>{x.jobs[2].conclusion='success';},
  ]) {
    const jobs = originalJobs();
    change(jobs);
    assert.throws(()=>verify(jobs));
  }
});

test('the exact verification run, attempt and approved archive come from unambiguous official prepare logs',()=>{
  const archiveSha256 = 'd'.repeat(64);
  const values={APPROVED_SOURCE:source,VERIFICATION_RUN:'124',VERIFICATION_ATTEMPT:'3',
    APPROVED_ARCHIVE_SHA256:archiveSha256,APPROVED_REPAIR_COMPARISON_SHA256:''};
  const line = (key,value)=>'2026-12-11T00:53:48.0598034Z   '+key+': '+value+'\r\n';
  const log = Object.entries(values).map(([k,v])=>line(k,v)).join('');
  assert.deepEqual(approvedInputs(log+log,source),{repository,source,runId:'124',runAttempt:'3',archiveSha256});
  assert.throws(()=>approvedInputs(log+line('VERIFICATION_RUN','125'),source),/conflicting/);
  assert.throws(()=>approvedInputs(log.replace(source,'b'.repeat(40)),source),/Invalid original/);
  assert.throws(()=>approvedInputs(log.replace(archiveSha256,'invalid'),source),/Invalid original/);
});

function browserReport(result) {
  return {errors:[],suites:[{specs:[{id:'browser-identity',title:'Hosted smoke',file:'live.spec.js',
    tests:[{projectName:'live-phone-chromium',expectedStatus:'passed',results:result?[result]:[]}]}]}]};
}
test('only real once-only passes in the hosted project can become playable evidence',()=>{
  assert.deepEqual(visitCases(browserReport(), 'list'),visitCases(browserReport({status:'passed',retry:0}),'run'));
  for (const value of [{status:'skipped',retry:0},{status:'failed',retry:0},{status:'passed',retry:1},undefined])
    assert.throws(()=>visitCases(browserReport(value),'run'));
  const wrong = browserReport({status:'passed',retry:0});
  wrong.suites[0].specs[0].tests[0].expectedStatus='skipped';
  assert.throws(()=>visitCases(wrong,'run'),/pre-skipped/);
});

test('recovery cannot deploy Pages and its write job runs only the original recording source after success',()=>{
  const workflow = fs.readFileSync('.github/workflows/hosted-smoke-recovery.yml','utf8').replaceAll('\r\n','\n');
  const [verify,record] = workflow.split('\n  record-verified:\n');
  assert.doesNotMatch(workflow,/deploy-pages|pages:\s*write|id-token:\s*write/);
  assert.doesNotMatch(verify,/contents:\s*write/);
  assert.match(verify,/PLAYWRIGHT_BROWSERS_PATH: .+\/tested\/work\/playwright-browsers/);
  const checkout=verify.slice(verify.indexOf('Check out the original source separately'),verify.indexOf('Install original locked test dependencies'));
  assert.doesNotMatch(checkout,/sparse-checkout/);
  assert.match(verify,/working-directory: tested\/game[\s\S]+run: node test\/live\.js/);
  assert.match(verify,/Check all original cases and seal the playable recovery evidence/);
  assert.match(record,/needs\.verify\.result == 'success' && needs\.verify\.outputs\.record == 'true'/);
  assert.match(record,new RegExp('ref: '+source));
  assert.match(record,/node game\/test\/release-verification\.js record/);
  assert.doesNotMatch(record,/github\.sha|hosted-smoke-recovery\.js|npm ci/);
});
