'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {PROFILES} = require('./scope-policy');
const {inventoryDigest,recommend} = require('./deployment-policy');
const {reviewBranch} = require('./release-promotion');
const {repo,enrollment,retire} = require('./review-retirement');
const id = n => 'a'.repeat(20)+'-'+String(n).padStart(20,'0');
const profile = PROFILES[0];
const owner = 'release-owner';

function fixture(full = false) {
  const data = {};
  const base = 'd'.repeat(40), live = 'c'.repeat(40), releaseId = 'a'.repeat(40);
  function batch(number,candidate,count) {
    const b = {owner,candidate,base,live,releaseId,mode:'quick'};
    const selection = {candidate,base:live,ui:true,core:true,coreGroups:['all'],severity:full?'major':'moderate',
      profiles:PROFILES,files:[],scenes:[],sceneProfiles:[],suites:[],tier:full?'full':'focused',
      ...(!full ? {everyday:{broad:true}} : {})};
    const ids = Object.fromEntries(PROFILES.map(p=>[p,Array.from({length:count},(_,i)=>id(i))]));
    const inventory = Object.fromEntries(PROFILES.map(p=>[p,ids[p].map(id=>({id,approvedSkip:false}))]));
    const selected = PROFILES.map(profile=>({profile,id:id(0)}));
    const route = recommend(selection);
    const report = {summary:{...route,inventoryDigest:inventoryDigest(ids)},selection,selected,inventory,
      repairRoute:{action:'selected-review'}};
    const final = reviewBranch(candidate,full);
    b.review = {final,coverage:report.summary,...enrollment(b,report)};
    const run = {id:number,run_attempt:1,head_sha:candidate,head_branch:final,event:'push',
      path:'.github/workflows/verify.yml',repository:{full_name:repo},head_repository:{full_name:repo},
      status:'in_progress',conclusion:null};
    const s = {schema:1,plan:selection,route,source:candidate,base:live,publishedBase:live,
      run:String(number),ref:'refs/heads/'+final,purpose:'final',rollback:false,fullShards:4};
    const jobs = ['scope','package','core',...PROFILES.flatMap(p=>[1,2,3,4].map(i=>
      'verify browser ('+p+', '+i+'/4)'))].map((name,i)=>({name,id:i+1,run_id:number,run_attempt:1,
      status:i<3?'completed':number===1?'in_progress':'queued',conclusion:i<3?'success':null}));
    data[number] = {run,selection:s,jobs,artifacts:[]};
    return b;
  }
  const a = batch(1,releaseId,4), b = batch(2,'b'.repeat(40),5);
  b.previous = a.candidate;
  const calls = [];
  let claim;
  const io = {owner,ancestor:()=>true,prior:()=>claim,
    access:()=>({nameWithOwner:repo,viewerPermission:'ADMIN'}),
    runs:x=>[data[x===a?1:2].run],jobs:r=>data[r.id].jobs,selection:r=>data[r.id].selection,
    artifacts:r=>data[r.id].artifacts,read:()=>data[1].receipt,
    claim:record=>{assert(!claim);claim=record;calls.push('claim');},
    cancel:number=>{assert(claim);calls.push(number);}};
  const signal = {name:'bw-alert-1-'+profile+'-1-'+id(0),id:41,workflow_run:{id:1,head_sha:a.candidate}};
  const failed = () => {
    const key = profile+'-1';
    data[1].artifacts.push(signal,{name:'bw-check-'+key,id:42,size_in_bytes:800,digest:'sha256:'+'d'.repeat(64)});
    Object.assign(data[1].jobs[3],{status:'completed',conclusion:'failure'});
    data[1].receipt = {schema:1,commit:a.candidate,key,run:'1',attempt:'1',result:'failed',
      archiveSha256:'d'.repeat(64),packageSha256:'f'.repeat(64),
      planSha256:createHash('sha256').update(JSON.stringify(data[1].selection,null,2)+'\n').digest('hex'),
      browser:{schema:1,project:profile,shard:'1/4',registered:true,status:'failed',errors:0,
        inventory:a.review.transfer.ids[profile],expected:[id(0)],failed:[id(0)],passed:[],skipped:[],
        missing:[],unexpected:[],duplicates:[],retried:[]}};
  };
  return {a,b,io,calls,signal,failed,old:data[1],next:data[2],start:()=>retire(a,b,io)};
}

test('an expanded Everyday replacement requires all eighteen browser jobs',async()=>{
  for(const omit of [false,true]){
    const f=fixture();
    f.failed();
    f.next.selection.fullShards=6;
    const template=f.next.jobs[3];
    f.next.jobs.length=3;
    for (const profile of PROFILES) for(let i=1;i<=6;i++) f.next.jobs.push({...template,
      name:'verify browser ('+profile+', '+i+'/6)',id:f.next.jobs.length+1});
    if(omit) f.next.jobs.pop();
    const result=await f.start();
    assert.equal(result.state==='requested',!omit,result.reason);
    if(omit) assert.deepEqual(f.calls,[]);
  }
});

for (const full of [false,true]) test('fresh '+(full?'full':'Everyday')+' superset retires only its direct predecessor once',async()=>{
  const f = fixture(full);
  f.failed();
  const result = await f.start();
  assert.equal(result.state,'requested',result.reason);
  assert.deepEqual(f.calls,['claim',1]);
  assert.equal(result.record.pending.length,11);
  assert.equal(result.record.queued,12);
  assert.equal(result.record.failures.length,2);
  assert.equal(result.record.receipts[0].id,42);
  assert.equal(result.record.replacementRun,2);
  assert.equal((await f.start()).state,'already recorded');
  assert.deepEqual(f.calls,['claim',1]);
});

test('only one durable claim may verify both archived and current queue refs',t=>{
  const fs = require('node:fs');
  const path = require('node:path');
  const {execFileSync} = require('node:child_process');
  const {claimRetirement} = require('./release-queue');
  const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bw-retire-'));
  const cwd = process.cwd();
  t.after(()=>{process.chdir(cwd);fs.rmSync(root,{recursive:true,force:true});});
  process.chdir(root);
  const git = (...args)=>execFileSync('git',args,{encoding:'utf8',stdio:'pipe'}).trim();
  git('init','-b','main');
  git('config','user.name','Queue test');
  git('config','user.email','test@example.invalid');
  const commit = message=>{
    git('-c','commit.gpgsign=false','commit','--allow-empty','-m',message);
    return git('rev-parse','HEAD');
  };
  const before=commit('earlier'),after=commit('successor');
  const active='refs/brasswake/active', archive='refs/brasswake/attempts/'+before;
  const previous={candidate:before,oid:before};
  const batch={candidate:after,previous:before,oid:after};
  const request={source:before,replacement:after,run:11,replacementRun:12};
  const submit=()=>claimRetirement(batch,previous,request);
  git('update-ref',archive,before);
  git('update-ref',active,before);
  assert.throws(submit);
  git('update-ref',active,after);
  git('update-ref',archive,after);
  assert.throws(submit);
  git('update-ref',archive,before);
  submit();
  assert.throws(submit);
  const saved=git('cat-file','tag','refs/brasswake/retirements/'+before);
  assert.deepEqual(JSON.parse(saved.split('\n\n')[1]),request);
  assert.equal(git('rev-parse',active),after);
  assert.equal(git('rev-parse',archive),before);
});

test('pending review waits for all profiles without changing the release',async()=>{
  const f=fixture();
  const last=f.next.jobs.pop();
  assert.equal((await f.start()).state,'waiting for replacement jobs');
  assert.deepEqual(f.calls,[]);
  f.io.wait=async()=>{f.next.jobs.push(last);};
  assert.equal((await f.start()).state,'requested');
});

test('legacy runs, different owners, release lines, holds and other workflows stay untouched',async()=>{
  for (const mutate of [
    f=>delete f.a.review.transfer,f=>delete f.b.review.transfer,f=>f.io.owner='other',
    f=>f.b.owner='other',f=>f.a.releaseId='other',f=>f.b.previous=f.b.candidate,
    f=>f.a.live=f.a.base,f=>f.io.ancestor=()=>false,f=>f.b.held=true,f=>f.a.exactRepair={},
    f=>f.b.promotion={},f=>f.b.mode='rollback',f=>f.old.run.event='workflow_dispatch',
    f=>f.old.run.path='.github/workflows/pages.yml',f=>f.old.run.head_repository.full_name='other/repo',
    f=>f.next.run.run_attempt=2,f=>f.old.run.status='completed',f=>f.next.run.head_sha=f.a.candidate,
    f=>f.old.run.head_branch='main',f=>f.old.run.id='1/cancel',f=>f.next.selection.rollback=true,
    f=>f.io.runs=()=>[f.old.run,f.old.run],f=>f.io.access=()=>({nameWithOwner:repo,viewerPermission:'READ'}),
    f=>f.old.selection.purpose='diagnostic',f=>f.next.selection.route.scopeDigest='stale',
    f=>f.next.jobs[4].name=f.next.jobs[5].name,f=>f.next.jobs[3].run_id=1,
    f=>f.next.jobs[0].conclusion='failure',f=>f.next.jobs[1].conclusion='failure',
    f=>f.next.jobs[2].conclusion='failure',f=>f.next.jobs[8].conclusion='failure',
    f=>f.next.artifacts.push(f.signal),f=>f.io.claim=()=>{throw Error('lost race');}
  ]) {
    const f=fixture();
    mutate(f);
    assert.equal((await f.start()).state,'kept',String(mutate));
    assert.deepEqual(f.calls,[],String(mutate));
  }
});

test('retain missing profiles, omitted local witnesses, new skips and unverified failures',async()=>{
  for(const mutate of [
    f=>{f.b.review.transfer.ids[profile].shift();f.b.review.coverage.inventoryDigest=inventoryDigest(f.b.review.transfer.ids);},
    f=>f.b.review.transfer.local[profile].pop(),f=>f.b.review.transfer.skipped[profile].push(id(3)),
    f=>f.a.review.coverage.path='Comprehensive',f=>f.old.artifacts.pop(),f=>f.signal.expired=true,
    f=>f.old.receipt.attempt=2,f=>f.old.receipt.planSha256='wrong',f=>f.old.receipt.browser.missing.push(id(1)),
    f=>f.signal.name='bw-alert-1-'+profile+'-1-'+id(1),
    f=>f.signal.workflow_run.head_sha=f.b.candidate,
    f=>f.io.artifacts=(()=>{let n=0;return ()=>++n===1?f.old.artifacts:[];})(),
    f=>f.io.runs=(()=>{let n=0;return b=>b===f.a?[f.old.run]:[{...f.next.run,id:++n===1?2:3}];})()
  ]) {
    const f=fixture();
    f.failed();
    mutate(f);
    assert.equal((await f.start()).state,'kept',String(mutate));
    assert.deepEqual(f.calls,[],String(mutate));
  }
});

test('lost cancellation response retains durable intent and never sends twice',async()=>{
  const f=fixture();
  f.io.cancel=id=>{f.calls.push(id);throw Error('unknown response');};
  assert.equal((await f.start()).state,'unconfirmed');
  assert.equal((await f.start()).state,'already recorded');
  assert.deepEqual(f.calls,['claim',1]);
});
