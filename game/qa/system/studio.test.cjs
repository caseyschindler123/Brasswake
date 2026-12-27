'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {store,transition,active,finish}=require('../studio.cjs');
const {worker,validatePR}=require('../flight.cjs');
const tip='a'.repeat(40),source='b'.repeat(40),base='c'.repeat(40),head='d'.repeat(40),live='e'.repeat(40);
const info={source,run:'123',archive:'f'.repeat(64),baseline:live};
const review={headRefOid:head,baseRefOid:base,baseRefName:'main',mergeable:'MERGEABLE',
  mergeStateStatus:'CLEAN',isCrossRepository:false,isDraft:false,reviewDecision:'',state:'OPEN'};
function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bw-queue-'));
  t.after(()=>fs.rmSync(dir,{recursive:true}));
  const q=store(dir),act=(...args)=>q.edit(s=>transition(s,args));
  const start=(id,mode='group',...deps)=>act('start',id,id,'Requested '+id,'Customer request recorded',mode,...deps);
  const ready=id=>act('ready',id,id,tip,'Verified boundaries in the project');
  return {q,dir,act,start,ready};
}
test('Concurrent notifications, failure and restart preserve order, exact owner and scope',t=>{
  const {q,dir,act,start,ready}=setup(t);
  start('bag');start('map');start('late');start('money','solo');
  start('shop','group','bag');start('art','preview');
  assert.throws(()=>ready('art'),/preview/);
  ready('bag');ready('money');ready('shop');ready('map');
  assert.throws(()=>act('take','map'),/coordinator/);
  const {batch:b}=act('work','bag');
  assert.deepEqual(b.ids,['bag','map']);
  ready('late');
  assert.throws(()=>act('take','bag'));
  assert(act('work','map').waiting);
  assert.equal(act('work','bag').batch.id,b.id);
  assert.deepEqual(store(dir).read().batch,b);
  assert.throws(()=>q.edit(()=>act('take','map')),/Busy/);
  act('transfer','bag','map','First writer stopped, state checked');
  assert.throws(()=>active(q.read(),'bag',b.id,['integrating']),/different/);
  act('hold','map','Customer requested a preview');
  assert.throws(()=>active(q.read(),'map',b.id,['integrating']),/hold/);
  act('return',b.id,'map','Remove held work and repeat verification');
  assert.deepEqual(act('work','map').batch.ids,['bag','late']);
  assert.throws(()=>act('start','bag','bag','duplicate','test authority'));
});
test('Control work is isolated and only verified closure unblocks its dependents',t=>{
  const {q,act,start,ready}=setup(t);
  start('docs','control');start('ui','group','docs');
  ready('docs');ready('ui');
  const b=act('take','docs').batch;
  assert.deepEqual(b.ids,['docs']);
  assert.throws(()=>q.edit(s=>finish(s,'docs',b.id,{})));
  q.edit(s=>finish(s,'docs',b.id,{docs:{project:'docs',source:tip,results:[{status:'retired'}]}}));
  assert.deepEqual(act('work','docs').batch.ids,['ui']);
});
test('Joint ready event is atomic, interrupted locks and invalid state fail closed',t=>{
  const {q,dir,start,act}=setup(t);
  start('map');start('bag');
  assert.throws(()=>act('together','bag','bag',tip,'bag evidence','map',tip,'map evidence'));
  assert.equal(q.read().items[1].stage,'building');
  fs.writeFileSync(path.join(dir,'studio.lock'),'diagnose');
  assert.throws(()=>act('work','bag'),/Busy/);
  fs.writeFileSync(path.join(dir,'studio.json'),'truncated');
  assert.throws(()=>q.read());
});
test('Expired, missing and duplicate review artifacts block the main update',()=>{
  const {validateArtifacts}=require('../flight.cjs');
  const artifacts=['tested-game','result-phone-chromium','result-desktop-chromium','result-phone-webkit']
    .map(name=>({name,size_in_bytes:25,expired:false,expires_at:new Date(20).toISOString()}));
  validateArtifacts(artifacts,10);
  assert.throws(()=>validateArtifacts(artifacts,21));
  assert.throws(()=>validateArtifacts(artifacts.slice(1),10));
  assert.throws(()=>validateArtifacts([...artifacts,artifacts[0]],10));
  artifacts[0].expired=true;
  assert.throws(()=>validateArtifacts(artifacts,10));
});
test('Changed bases, PR state and approvals require reconciliation',()=>{
  for(const change of [{isDraft:true},{isCrossRepository:true},{baseRefName:'branch'},{mergeable:'UNKNOWN'},
      {state:'CLOSED'},{reviewDecision:'CHANGES_REQUESTED'},{reviewDecision:'REVIEW_REQUIRED'},
      {headRefOid:base},{baseRefOid:tip},{mergeStateStatus:'BLOCKED'}]){
    assert.throws(()=>validatePR({...review,...change},head,base));
  }
});
function fixture(t){
  const {q,start,ready,act}=setup(t);
  start('boost');ready('boost');
  const b=act('work','boost').batch;
  const env={remote:base,receipt:live,runs:[],events:[],pr:{...review},write:true};
  const driver=worker({q,
    canPublish:()=>env.write,
    git:(cmd,arg)=>cmd==='rev-parse'&&arg==='HEAD'?source:'',
    main:()=>env.remote,live:async()=>({commit:env.receipt}),pr:()=>env.pr,deliveries:()=>env.runs,
    push:(sha,ref)=>{
      env.events.push(ref);
      if(ref==='main'){env.remote=sha;env.pr.state='MERGED';if(env.crash)throw Error('lost response');}
    },
    unheld:()=>assert(!env.hold,'global hold'),
    dispatch:()=>{env.events.push('dispatch');if(env.interrupt)throw Error('timeout');}
  },'boost',b.id);
  driver.submit(source,base,live,'77');
  return {q,b,driver,env,act};
}
test('Read-only and unknown CLI access leave main, delivery and the successful review untouched',async t=>{
  const {q,driver,env}=fixture(t);
  for(const permission of [false,undefined,'true']){
    env.write=permission;
    await assert.rejects(driver.publish(source,info),/repository write/);
    assert.equal(q.read().batch.phase,'submitted');
    assert.equal(env.remote,base);
    assert.deepEqual(env.events,['candidate/'+source]);
  }
  env.write=true;
  await driver.publish(source,info);
  assert.deepEqual(env.events,['candidate/'+source,'main','dispatch']);
});
test('A frozen selection cannot publish on a stale baseline, stale PR, duplicate wake or hold',async t=>{
  const {driver,env,act}=fixture(t);
  env.hold=true;
  await assert.rejects(driver.publish(source,info),/global hold/);
  env.hold=false;
  env.receipt=tip;
  await assert.rejects(driver.publish(source,info),/Live advanced/);
  env.receipt=live;
  env.pr.headRefOid=tip;
  await assert.rejects(driver.publish(source,info),/PR head/);
  env.pr.headRefOid=head;
  env.runs.push({headSha:source,status:'completed'});
  await assert.rejects(driver.publish(source,info),/already exists/);
  env.runs=[];
  act('hold','boost','Wait for the customer');
  await assert.rejects(driver.publish(source,info),/hold/);
  assert.deepEqual(env.events,['candidate/'+source]);
});
test('A crash after main advances can resume only the dispatch of the same approved package',async t=>{
  const {q,driver,env}=fixture(t);
  env.crash=true;
  await assert.rejects(driver.publish(source,info),/lost response/);
  assert.equal(q.read().batch.phase,'promoting');
  await assert.rejects(driver.publish(source,info),/phase/);
  assert.equal(await driver.reconcile('Observed push, no dispatch'), 'promoting');
  await assert.rejects(driver.dispatch(source,{...info,archive:'e'.repeat(64)}),/decision/);
  await driver.dispatch(source,info);
  await assert.rejects(driver.dispatch(source,info),/phase/);
  assert.deepEqual(env.events,['candidate/'+source,'main','dispatch']);
});
test('An ambiguous dispatch stays blocked, then adopts the existing job without publishing twice',async t=>{
  const {q,b,driver,env,act}=fixture(t);
  env.interrupt=true;
  await assert.rejects(driver.publish(source,info),/timeout/);
  await assert.rejects(driver.reconcile('No run visible yet'),/Ambiguous/);
  env.runs.push({headSha:source,status:'in_progress'});
  assert.equal(await driver.reconcile('Existing job on GitHub'), 'verifying');
  assert.throws(()=>act('return',b.id,'boost','Do not start again'));
  q.edit(s=>Object.assign(s.batch,{phase:'delivered',delivery:'99'}));
  const held={project:'boost',source,delivery:'99',results:[{id:'held-id',status:'held'}]};
  assert.throws(()=>q.edit(s=>finish(s,'boost',b.id,{boost:{...held,delivery:'100'}})));
  q.edit(s=>finish(s,'boost',b.id,{boost:held}));
  assert.equal(q.read().items[0].cleanup[0].status,'held');
  assert.equal(q.read().worker,null);
  assert.equal(env.events.filter(e=>e==='dispatch').length,1);
});
