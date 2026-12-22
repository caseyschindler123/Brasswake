const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yaml = require('yaml');
const { executionReceipt } = require('./browser-execution');
const { selectedMatrix } = require('./ci-verify');
const { PROFILES, SCENES } = require('./scope-policy');
const { ALL_SUITES } = require('./ui-suites');
const { parseRef, refRequest, validateCheckouts, makeReplayPlan, matchPackageBytes,
  officialOutcomes, reviewedScope, publicationSummary, diagnosticSummary, reviewEvidence,
  browserEnvironment } = require('./ci-test-repair-compare');

const sha = char => char.repeat(40);
const checksum = char => char.repeat(64);
const digest = value => createHash('sha256').update(value).digest('hex');
const caseId = value => '0'.repeat(20) + '-' + digest(value).slice(0,20);
const prefix = 'refs/heads/codex/test-repair-compare/';
const request = { schema:1, run:'31', attempt:'1', parent:sha('a'), child:sha('b'), harness:sha('c') };
const target = 'game/test/browser/live-combat.js';

test('comparison ref binds exact sources and the official parent attempt', () => {
  const ref = prefix + [request.run,request.attempt,request.parent,request.child].join('/');
  assert.deepEqual(parseRef(ref), { run:request.run, attempt:request.attempt, parent:request.parent, child:request.child });
  const env = { GITHUB_SHA:request.harness, GITHUB_REF:ref, GITHUB_EVENT_NAME:'push',
    GITHUB_REPOSITORY:'caseyschindler123/Brasswake' };
  assert.deepEqual(refRequest(env), request);
  assert.deepEqual(parseRef(ref+'/review/'+sha('d')+'/'+checksum('a')).review,{commit:sha('d'),sha256:checksum('a')});
  for (const invalid of [ref+'/extra',ref.replace('/31/','/031/'), ref.replace('/1/','/0/'),
    ref.replace(request.child,request.parent), ref.replace(request.parent,'main'), ref.replace('/31/','/31%2fscope/'),
    ref.replace('refs/heads','refs/tags'),prefix+'31/1/abc/def'])
    assert.throws(()=>parseRef(invalid));
  assert.throws(()=>refRequest({...env,GITHUB_EVENT_NAME:'pull_request'}));
  assert.throws(()=>refRequest({...env,GITHUB_REPOSITORY:'fork/Brasswake'}));
});

test('the control plane is separate from the eligible exact Git leaf', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(),'bw-comparison-git-'));
  t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd:directory,encoding:'utf8'}).trim();
  function add(file,body) {
    const dest=path.join(directory,file);
    fs.mkdirSync(path.dirname(dest),{recursive:true});
    fs.writeFileSync(dest,body);
    git('add','--',file);
  }
  const commit = message => {
    git('-c','user.name=Fixtures','-c','user.email=fixtures@example.invalid','commit','--quiet','-m',message);
    return git('rev-parse','HEAD');
  };
  git('init','--quiet');
  add(target,'const outcome = 0;\n');
  add('game/test/fixture-reuse.js','module.exports = {};\n');
  const parent=commit('Parent');
  add(target,'const outcome = 1;\n');
  const child=commit('Test');
  git('checkout','--detach',parent);
  add('.github/workflows/test-repair-compare.yml','name: Compare\n');
  const harness=commit('Control');
  const checked={...request,parent,child,harness};
  assert.deepEqual(validateCheckouts(checked,directory),{file:target,suite:'live-combat'});
  const review = { title:'Exact attached review' };
  assert.equal(reviewedScope(checked,review,directory,input=>{
    assert.deepEqual(input.review,review);
    assert.deepEqual(input.git.changes,[{path:target,status:'M',oldMode:'100644',newMode:'100644',
      before:'const outcome = 0;\n',after:'const outcome = 1;\n'}]);
    return 'observed';
  }),'observed');
  const reviewPath='game/test/release-reviews/'+child+'.json';
  const text='{"schema":1}\n';
  add(reviewPath,text);
  const reviewCommit=commit('Separate review data');
  git('update-ref','refs/remotes/origin/codex/repair-review-input/'+harness+'/'+child,reviewCommit);
  const withReview={...checked,review:{commit:reviewCommit,sha256:digest(text)}};
  assert.deepEqual(reviewEvidence(withReview,directory),{
    binding:{...withReview.review,base:harness,file:reviewPath},bytes:Buffer.from(text),
  });
  assert.throws(()=>reviewEvidence({...withReview,review:{commit:reviewCommit,sha256:checksum('d')}},directory), /digest differs/);
  git('checkout','--detach',harness);
  assert.throws(()=>validateCheckouts({...checked,parent:child},directory), /sole direct parent/);
  git('checkout','--detach',parent);
  add('game/test/fixture-reuse.js','module.exports = { altered:true };\n');
  const wrong=commit('Change the verifier');
  add('.github/workflows/test-repair-compare.yml','name: Compare\n');
  assert.throws(()=>validateCheckouts({...checked,child:wrong,harness:commit('Control again')},directory), /one existing browser fixture/);
});

test('only the revision field may differ between the two physical packages', () => {
  const one = commit => ({ identity:{commit,htmlSha256:checksum('d')},
    release:'{\n  "commit": "'+commit+'",\n  "htmlSha256": "'+checksum('d')+'"\n}\n',
    files:[{url:'index.html',bytes:104,sha256:checksum('d')}] });
  const before=one(request.parent), after=one(request.child);
  matchPackageBytes(before,after);
  assert.throws(()=>matchPackageBytes(before,{...after,files:[{...after.files[0],bytes:105}]}), /file inventories/);
  assert.throws(()=>matchPackageBytes(before,{...after,release:after.release.trim()}), /outside its exact commit/);
  assert.throws(()=>matchPackageBytes(before,{...after,identity:{...after.identity,htmlSha256:checksum('f')}}), /outside the revision/);
});

test('replay binds full discovery and includes original failures outside the owning suite', () => {
  const testCase=(file,title)=>({file,title,id:caseId(title),declaredSkip:false});
  const inside=testCase(target,'Inside');
  const outside=testCase('game/test/browser/worlds.js','Outside');
  const byProfile = value => Object.fromEntries(PROFILES.map(profile=>[profile,value]));
  const exact={inventory:byProfile([inside,outside]),suite:byProfile([inside])};
  const failed={...byProfile([]),'phone-webkit':[outside.id]};
  const plan=makeReplayPlan(exact,exact,failed,['live-combat']);
  assert.deepEqual(plan.selections['phone-webkit'],[inside,outside]);
  assert.deepEqual(plan.selections['phone-chromium'],[inside]);
  assert.throws(()=>makeReplayPlan(exact,{...exact,inventory:byProfile([inside])},failed,['live-combat']), /identity changed/);
  assert.throws(()=>makeReplayPlan(exact,exact,byProfile([caseId('missing')]),['live-combat']), /Missing selected or failed/);
});

function recoverySample() {
  const matrix=selectedMatrix({ui:true,tier:'full'});
  const owners={'bw-selection':'scope','verified-game-package':'package','bw-check-core':'core'};
  for (const row of matrix) owners['bw-check-'+row.key]='verify browser ('+row.project+', '+row.shard+')';
  const names=[...Object.values(owners),'Verify complete coverage'];
  const at=n=>new Date(1700000000000+n*1000).toISOString();
  function jobs(attempt) {
    return names.map((name,i)=>{
      const setup=name === owners['bw-check-phone-webkit-1'];
      const failed=setup || name==='Verify complete coverage';
      const time=failed && attempt===2 ? 20 : 0;
      const step=(name,first,second)=>({name,status:'completed',conclusion:attempt===1?first:second});
      return {id:attempt*100+i,run_id:31,run_attempt:attempt,name,head_sha:request.parent,
        started_at:at(time),completed_at:at(time+10),status:'completed',conclusion:failed?'failure':'success',
        steps:setup ? [step('Install the locked browser and OS dependencies','failure','success'),
          step('Verify every selected browser case in this shard','skipped','success'),
          step('Verify every selected browser case through completion','skipped','failure')] : []};
    });
  }
  const artifacts=Object.keys(owners).map((name,i)=>({id:i+1,name,expired:false,
    workflow_run:{id:31,head_sha:request.parent},created_at:at(name==='bw-check-phone-webkit-1'?25:5)}));
  return [{...request,attempt:'2'},matrix,jobs(1),jobs(2),artifacts];
}

test('closed installation recovery retains real producers and matches every receipt',()=>{
  const {reconcileSetup}=require('./setup-recovery');
  const args=recoverySample();
  const {doc,original,inventory,failedId}=officialSample();
  assert.throws(()=>officialOutcomes(doc,original,args[0],inventory),/installation history/);
  doc.recovery=reconcileSetup(...args);
  assert.deepEqual(doc.recovery.origins['bw-check-core'],{job:'102',latestJob:'202',artifact:'3',attempt:'1',
    created:args[4][2].created_at});
  const failed=original.reported['phone-webkit-1'];
  assert.throws(()=>officialOutcomes(doc,original,args[0],inventory),/receipt mismatch/);
  failed.attempt='2';
  assert.deepEqual(officialOutcomes(doc,original,args[0],inventory)['phone-webkit'],[failedId]);
  original.reported.core.attempt='2';
  assert.throws(()=>officialOutcomes(doc,original,args[0],inventory),/receipt mismatch/);
  original.reported.core.attempt='1';
  failed.browserRetry={};
  assert.throws(()=>officialOutcomes(doc,original,args[0],inventory),/receipt mismatch/);
});

test('setup recovery refuses unobserved, mixed, duplicate, stale or unrelated executions',()=>{
  const {reconcileSetup}=require('./setup-recovery');
  for (const mutate of [
    ([r])=>r.attempt='3', ([_r,_m,f])=>f.pop(),
    ([_r,_m,f])=>f[2].conclusion='failure',
    ([_r,_m,f])=>f.find(j=>j.steps.length).steps[1].conclusion='success',
    ([_r,_m,f])=>f.find(j=>j.steps.length).steps[0].name='Run npm ci',
    ([_r,_m,f,l])=>l[0].started_at=l[0].completed_at,
    ([_r,_m,f,l])=>l[2].id=f[2].id,
    ([_r,_m,f,l])=>l[4].run_id=32,
    ([_r,_m,f,l])=>l.find(j=>j.steps.length).steps.pop(),
    ([_r,_m,f,l])=>l[4].head_sha=sha('b'),
    ([_r,_m,f,l,a])=>a.push(a[0]),
    ([_r,_m,f,l,a])=>a[2].expired=true,
    ([_r,_m,f,l,a])=>a.find(x=>x.name==='bw-check-phone-webkit-1').created_at=a[0].created_at,
    ([_r,_m,f,l,a])=>a[2].workflow_run.head_sha=sha('d'),
  ]) {
    const args=recoverySample();
    mutate(args);
    assert.throws(()=>reconcileSetup(...args),String(mutate));
  }
});

function officialSample() {
  const plan = { impactVersion:1, severity:'major', tier:'full', systems:[], reasons:['Full test fixture.'],
    candidate:request.parent, coreGroups:['all'], suites:ALL_SUITES, scenes:SCENES, profiles:PROFILES,
    sceneProfiles:PROFILES, core:true, ui:true, live:false, release:false };
  const selection = { plan };
  const packageReceipt = { package:{commit:request.parent},archiveSha256:checksum('b') };
  const planSha = checksum('a');
  const jobKey = ({project,shard})=>'verify browser ('+project+', '+shard+')';
  const matrix=selectedMatrix(plan);
  const doc = { jobs:{} };
  const original = { selection, packageReceipt, planSha, reported:{} };
  const identity = { schema:1, commit:request.parent,run:request.run,attempt:request.attempt,planSha256:planSha,
    packageSha256:digest(JSON.stringify(packageReceipt.package)), archiveSha256:packageReceipt.archiveSha256 };
  original.reported.core={...identity,key:'core',result:'passed'};
  const inventory = {};
  let failedId;
  for(const job of matrix) {
    const expected=[caseId(job.key)];
    const full=matrix.filter(peer=>peer.project===job.project).map(peer=>({id:caseId(peer.key)}));
    inventory[job.project]=full;
    const failed=job.key==='phone-webkit-1';
    if(failed) failedId=expected[0];
    doc.jobs[jobKey(job)]={status:failed?'failure':'success'};
    const browser=executionReceipt({...job,expected,inventory:job.shard==='1/4'?full.map(item=>item.id):undefined},[
      {type:'begin',ids:expected,projects:[job.project],retries:0},
      {type:'test',id:expected[0],status:failed?'failed':'passed',retry:0},
      {type:'end',status:failed?'failed':'passed'},
    ]);
    original.reported[job.key]={...identity,key:job.key,result:browser.status,browser};
  }
  return {doc,original,inventory,failedId};
}
test('a complete failed parent preserves its red ID and rejects stale or omitted executions',()=>{
  const {doc,original,inventory,failedId}=officialSample();
  assert.deepEqual(officialOutcomes(doc,original,request,inventory),{
    'phone-chromium':[],'phone-webkit':[failedId],'desktop-chromium':[],
  });
  const failed=original.reported['phone-webkit-1'];
  assert.deepEqual(failed.browser.failed,[failedId]);
  const saved=failed.attempt;
  failed.attempt='2';
  assert.throws(()=>officialOutcomes(doc,original,request,inventory),/receipt mismatch/);
  failed.attempt=saved;
  failed.browser.retried.push(failedId);
  assert.throws(()=>officialOutcomes(doc,original,request,inventory), /Incomplete or unsuccessful/);
  failed.browser.retried=[];
  inventory['phone-webkit'].push({id:caseId('undiscovered')});
  assert.throws(()=>officialOutcomes(doc,original,request,inventory));
});

test('comparison projection binds exact provenance bytes and repaired former failures',()=>{
  const compare = {run:'32',attempt:'2',ref:prefix+[request.run,request.attempt,request.parent,request.child].join('/')};
  const prior = {run:request.run,attempt:request.attempt,ref:'refs/heads/codex/verify/full/'+request.parent};
  const id = caseId('successor');
  const cases = PROFILES.map(profile=>({id,profile,origin:'successor',source:request.child,outcome:'passed',...compare}));
  cases.push({id:caseId('original'),profile:'phone-webkit',origin:'parent',source:request.parent,outcome:'passed',...prior});
  const bytes = Buffer.from(JSON.stringify({schema:1,purpose:'test-repair-diagnostic',cases}));
  const report = {
    schema:1,purpose:'test-repair-diagnostic',status:'child-replay-passed',admission:'independent-reviewed-negative-required',
    harness:request.harness,parentSource:request.parent,successorSource:request.child,publishedBaseline:sha('f'),
    parentRun:prior,comparisonRun:compare,originalFailedCaseIds:{'phone-webkit':[id],'phone-chromium':[],'desktop-chromium':[]},
    successorPackage:{archiveSha256:checksum('b'),identity:{commit:request.child,htmlSha256:checksum('c')}},
    byteComparison:{equalOutsideReleaseCommit:true,parentArchiveSha256:checksum('a'),
      parentIdentity:{commit:request.parent,htmlSha256:checksum('c')}},
    countsByOrigin:{parent:1,successor:3,unobserved:0},
    caseProvenance:{file:'case-provenance.json',sha256:digest(bytes)},
  };
  assert.deepEqual(diagnosticSummary(report,bytes),report);
  assert.throws(()=>publicationSummary(report,bytes),/semantic no-op/);
  assert.throws(()=>diagnosticSummary(report,Buffer.concat([bytes,Buffer.from('\n')])),/bytes differ/);
  assert.throws(()=>diagnosticSummary({...report,countsByOrigin:{parent:4}},bytes),/counts disagree/);
  assert.throws(()=>diagnosticSummary({...report,originalFailedCaseIds:{...report.originalFailedCaseIds,
    'phone-webkit':[caseId('original')]}},bytes),/absent from the successor/);
  assert.throws(()=>diagnosticSummary({...report,status:'incomplete'},bytes),/completed diagnostic/);
});

test('the workflow is a read-only diagnostic and gives credentials only to collection',()=>{
  const file=path.resolve(__dirname,'../../.github/workflows/test-repair-compare.yml');
  const workflow=yaml.parse(fs.readFileSync(file,'utf8'));
  assert.deepEqual(workflow.on,{push:{branches:['codex/test-repair-compare/**']}});
  assert.deepEqual(workflow.permissions,{contents:'read',actions:'read'});
  assert.deepEqual(workflow.jobs.profile.strategy.matrix.include.map(item=>item.profile).sort(),[...PROFILES].sort());
  assert.equal(workflow.jobs.profile.strategy['fail-fast'],false);
  for(const job of Object.values(workflow.jobs)) {
    assert.equal(job['runs-on'],'ubuntu-24.04');
    assert.equal(job.environment,undefined);
    assert.equal(job.permissions,undefined);
  }
  for(const step of Object.values(workflow.jobs).flatMap(job=>job.steps)){
    if(step.uses?.startsWith('actions/checkout@'))assert.equal(step.with['persist-credentials'],false);
    if(step.env?.GH_TOKEN)assert.match(step.run,/^node game\/test\/ci-test-repair-compare\.js collect(?:-negative)?$/);
    assert(!/deploy|publish|verified-candidate/.test(step.uses || step.with?.name || ''));
  }
  assert(workflow.jobs.finish.steps.some(step=>step.with?.name?.startsWith('brasswake-test-repair-diagnostic-')));
});

test('browser workers do not inherit control credentials or writable workflow channels',()=>{
  const blocked=['GH_TOKEN','GITHUB_TOKEN','GITHUB_OUTPUT','GITHUB_ENV','GITHUB_STATE','GITHUB_PATH',
    'GITHUB_STEP_SUMMARY','ACTIONS_RUNTIME_TOKEN','USER_API_KEY','NODE_OPTIONS'];
  const prior=blocked.map(key=>process.env[key]);
  try {
    for(const key of blocked)process.env[key]='test-only-placeholder';
    const env=browserEnvironment({suites:['live-combat'],scenes:SCENES,sceneProfiles:PROFILES});
    assert(blocked.every(key=>env[key]===undefined));
    assert.equal(env.BW_UI_WORKERS,'1');
    assert.equal(env.BW_TEST_PORT,'8793');
  } finally {
    for(const [index,key] of blocked.entries()){
      if(prior[index]===undefined)delete process.env[key];
      else process.env[key]=prior[index];
    }
  }
});
