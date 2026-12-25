'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const yaml=require('yaml');
const {profiles,select}=require('../browser.cjs');
const {validate,eligible}=require('../proof.cjs');
const sha='a'.repeat(40);
const list=[{name:'load',run(){},hosted:true},{name:'fault',run(){},deep:true}];
const result=profiles.map(profile=>({
  commit:sha,mode:'release',rules:{count:10},packageSha256:'b'.repeat(64),
  profiles:[{profile,planned:['load','fault'],passed:true,commit:sha,deep:true,hosted:false,
    cases:list.map(({name})=>({name,ok:true,ms:10}))}]
}));
test('Reject missing, partial, duplicated, mismatched and failed results even when job reports success',()=>{
  validate(result,'release',sha,list);
  for(const corrupt of [
    rows=>rows.pop(), rows=>rows[2]=rows[1], rows=>rows[1].packageSha256='a'.repeat(64),
    rows=>rows[0].commit='b'.repeat(40),rows=>rows[2].rules.count=0,
    rows=>rows[1].profiles[0].cases.pop(),rows=>rows[0].profiles[0].cases[0].ok=false,
    rows=>rows[2].profiles[0].planned.reverse(),rows=>rows[1].profiles[0].deep=false]){
    const rows=structuredClone(result);corrupt(rows);
    assert.throws(()=>validate(rows,'release',sha,list));
  }
  assert.throws(()=>select([...list,list[0]],profiles[0]));
  assert.deepEqual(select(list,profiles[1],{hosted:true}),[list[0]]);
});
test('Only an original exact candidate run can authorize the archive',()=>{
  const run={head_sha:sha,head_branch:'candidate/'+sha,event:'push',path:'.github/workflows/examine.yml',
    head_repository:{full_name:'caseyschindler123/Brasswake'},conclusion:'success',run_attempt:1};
  eligible(run,sha);
  for(const [k,v] of Object.entries({head_sha:'b'.repeat(40),head_branch:'main',event:'schedule',run_attempt:2,
    path:'other',head_repository:{full_name:'fork'},conclusion:'failure'}))assert.throws(()=>eligible({...run,[k]:v},sha));
});
test('Nightly, candidate and delivery jobs have separate permissions, fixed dependencies and expiry',()=>{
  const load=name=>yaml.parse(fs.readFileSync(path.resolve(__dirname,'../../../.github/workflows/'+name+'.yml'),'utf8'));
  const examine=load('examine'),deliver=load('deliver');
  assert.deepEqual(examine.permissions,{contents:'read'});
  assert.deepEqual(examine.on.schedule,[{cron:'7 10 * * *'}]);
  assert.deepEqual(Object.keys(deliver.on),['workflow_dispatch']);
  assert.deepEqual(deliver.jobs.hosted.needs,'publish');
  assert.equal(deliver.jobs.publish.needs,'prepare');
  for(const doc of [examine,deliver])for(const [name,job] of Object.entries(doc.jobs)){
    assert(job['timeout-minutes']>0);
    if(name!=='publish')assert(!job.permissions);
    if(job.strategy)assert.deepEqual(job.strategy.matrix.device,profiles);
    if(job.container)assert.match(job.container.image,/@sha256:[a-f0-9]{64}$/);
    for(const step of job.steps.filter(s=>s.uses)){
      assert.match(step.uses,/@[a-f0-9]{40}$/);
      if(step.uses.startsWith('actions/upload-artifact'))assert([1,3].includes(step.with['retention-days']));
    }
  }
});
