'use strict';
// The queue stores private coordination data. Source and proof stay in Git and Actions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {live,hex,download,digest}=require('./package.cjs');
const {project}=require('./worktrees.cjs');
const cleanup=require('./cleanup.cjs');
const {current}=require('./managed.cjs');
const {eligible}=require('./proof.cjs');
const repo='caseyschindler123/Brasswake';
const root=path.resolve(__dirname,'../..');
const invoke=(cmd,args)=>execFileSync(cmd,args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const git=(...args)=>invoke('git',args);
const gh=(...args)=>invoke('gh',[...args,'--repo',repo]);
// Proof consumers, including container tests, need no local Git state.
const state=()=>path.resolve(root,git('rev-parse','--git-common-dir'),'brasswake-delivery');
const hold=()=>path.join(state(),'hold');
const main=()=>git('ls-remote','origin','refs/heads/main').split(/\s/)[0];
function checkSource(source,opening=false){
  assert(hex.test(source)&&source===git('rev-parse','HEAD'),'Expected exact current commit');
  assert.equal(git('status','--porcelain',...(opening?['-uno']:[])),'','Commit intended work or isolate it first');
  assert.match(git('remote','get-url','--push','origin'),/^(https:\/\/github\.com\/|git@github\.com:)caseyschindler123\/Brasswake(?:\.git)?$/i);
}
function unheld(){
  assert(!fs.existsSync(hold()),'Deployment held. Check Casey’s instructions.');
}
function report(run,source){
  assert(/^[1-9]\d+$/.test(run));
  const record=JSON.parse(invoke('gh',['api','repos/'+repo+'/actions/runs/'+run]));
  eligible(record,source);
  const artifacts=JSON.parse(invoke('gh',['api','repos/'+repo+'/actions/runs/'+run+'/artifacts']));
  require('./flight.cjs').validateArtifacts(artifacts.artifacts);
  const logs=invoke('gh',['api','repos/'+repo+'/actions/jobs/'+job(run)+'/logs','--allow-escape-sequences']);
  const archive=logs.match(/\b([a-f0-9]{64})  artifact\.tar\b/);
  const identity=logs.match(/Complete release ([a-f0-9]{40}) ([a-f0-9]{64})/);
  const base=logs.match(/Compared against ([a-f0-9]{40})/);
  assert(archive && identity && identity[1]===source && base,'Missing final evidence');
  return {run,source,baseline:base[1],archive:archive[1],package:identity[2],url:record.html_url};
}
function job(run){
  const jobs=JSON.parse(gh('run','view',run,'--json','jobs')).jobs;
  const result=jobs.find(j=>j.name==='reconcile');
  assert(result?.conclusion==='success'&&jobs.every(j=>j.conclusion==='success'),'Incomplete jobs');
  return String(result.databaseId);
}
function coordinator(who,batch){
  const fields='headRefOid,baseRefOid,baseRefName,state,isDraft,isCrossRepository,mergeable,mergeStateStatus,reviewDecision';
  return require('./flight.cjs').worker({
    q:require('./studio.cjs').queue(),git,main,live,unheld,
    canPublish:()=>JSON.parse(invoke('gh',['api','repos/'+repo])).permissions?.push===true,
    pr:number=>JSON.parse(gh('pr','view',number,'--json',fields)),
    deliveries:source=>{
      const list=(...args)=>JSON.parse(gh('run','list','--workflow','deliver.yml','--limit','30',
        '--json','databaseId,headSha,status',...args));
      const active=list().filter(r=>r.headSha!==source);
      return [...active,...list('--commit',source)];
    },
    push:(source,ref)=>{
      if(ref==='candidate/'+source&&current(root))cleanup.remember(current(root),'candidate',source);
      console.log(git('push','origin',source+':refs/heads/'+ref));
    },
    dispatch:info=>console.log(gh('workflow','run','deliver.yml','--ref','main','-f','review='+info.run,
      '-f','baseline='+info.baseline,'-f','archive='+info.archive))
  },who,batch);
}
async function finishBatch(who,batch,delivery){
  const studio=require('./studio.cjs'),q=studio.queue();
  const current=()=>studio.active(q.read(),who,batch,['verifying','dispatching','delivered']);
  const b=current(),source=b.source;
  const proof=await closure(source,delivery);
  assert.equal(require('./docs.cjs').scope(source,proof.main).paths.length,0,'Main has other game changes');
  require('./docs.cjs').check(source,proof.main,false,console.error);
  q.edit(s=>{
    const active=studio.active(s,who,batch,[b.phase]);
    assert(!active.delivery||active.delivery===delivery);
    Object.assign(active,{phase:'delivered',delivery});
  });
  const results=Object.create(null);
  for(const id of b.ids){
    current();
    results[id]=await project(root,id).close(async()=>{
      current();
      assert.equal(main(),proof.main);
      assert.equal((await live()).commit,source);
      unheld();
      return proof;
    });
    cleanup.finish(root,results[id]);
  }
  const next=q.edit(s=>studio.finish(s,who,batch,results));
  console.log(JSON.stringify({results,...next},null,2));
  if(Object.values(results).some(r=>r.outstanding))process.exitCode=2;
}
function recover(){
  return cleanup.recover(root,async()=>{
    unheld();
    const head=main();
    checkSource(head,true);
    return {main:head};
  });
}
async function mainCommand([action,...args]){
  const [sha,run,hash,...extra]=args;
  if(action==='stage'){
    assert.equal(args.length,0);
    const p=current(root);
    assert(p,'Stage from a registered working copy');
    const head=git('rev-parse','HEAD'),ref='refs/heads/codex/temporary-'+p.id;
    checkSource(head);
    assert.equal(git('symbolic-ref','HEAD'),ref);
    const files=new Set(git('ls-tree','-rz','--name-only',head).split('\0').filter(Boolean));
    require('./docs.cjs').index(files,file=>files.has(file)?git('show',head+':'+file):'');
    unheld();
    cleanup.remember(p,'temporary',head);
    console.log(git('push','origin',head+':'+ref));
    return;
  }
  if(action==='cleanup'){
    assert.equal(args.length,0);
    unheld();
    checkSource(main(),true);
    const receipts=await recover();
    console.log(JSON.stringify(receipts,null,2));
    if(receipts.some(r=>r.held?.length))process.exitCode=2;
    return;
  }
  if(action==='retire'){
    assert.equal(args.length,2);
    unheld();
    const result=await project(root,sha).retire(run,async()=>{
      const head=main();
      checkSource(head,true);
      unheld();
      return {main:head};
    });
    cleanup.finish(root,result);
    console.log(JSON.stringify(result,null,2));
    if(result.outstanding)process.exitCode=2;
    return;
  }
  if(action==='complete'){
    assert.equal(args.length,3);
    unheld();
    return finishBatch(...args);
  }
  if(action==='reconcile'){
    assert.equal(args.length,3);
    return console.log(await coordinator(sha,run).reconcile(hash));
  }
  if(action==='handoff'||action==='finish'||action==='finish-record'){
    const [key,id,tip,guide,summary,who,batch]=args;
    if(action==='finish-record')assert.equal(args.length,3,'finish-record <project> <id> <merged-record-tip>');
    else assert(args.length===5||action==='finish'&&args.length===7,action+' <project> <id> <tip> <game/docs/guide.md|unchanged> "<summary>" [owner batch]');
    unheld();
    const job=project(root,key);
    const reference={guide,summary};
    if(action==='handoff')return console.log(JSON.stringify(await job.handoff(id,tip,reference)));
    const studio=batch&&require('./studio.cjs'),q=batch&&studio.queue();
    if(batch){
      const s=q.read();
      assert.deepEqual(studio.active(s,who,batch,['integrating']).ids,[key]);
      assert(studio.item(s,key).tip===tip&&studio.item(s,key).mode==='control');
    }
    const verify=async()=>{
      const head=git('rev-parse','refs/heads/main');
      assert.equal(git('rev-parse','HEAD'),head,'Run from integrated local main');
      assert.equal(git('status','--porcelain','-uno'),'','Tracked control changes');
      const remote=main();
      assert(hex.test(remote));
      git('merge-base','--is-ancestor',remote,head);
      const receipt=await live();
      assert(hex.test(receipt.commit));
      const docs=require('./docs.cjs');
      assert.equal(docs.scope(receipt.commit,head).paths.length,0,'Game inputs changed. Require verified delivery');
      docs.check(receipt.commit,head,false,console.error);
      assert.equal(digest(await download('index.html')),receipt.htmlSha256,'Public HTML differs');
      assert.deepEqual(await live(),receipt);
      assert.equal(main(),remote);
      unheld();
      return {main:head,live:receipt.commit};
    };
    const result=action==='finish-record'?await job.finishRecord(id,tip,verify):await job.finish(id,tip,reference,verify);
    cleanup.finish(root,result);
    if(batch)result.next=q.edit(s=>studio.finish(s,who,batch,{[key]:result}));
    console.log(JSON.stringify(result,null,2));
    if(result.outstanding)process.exitCode=2;
    return;
  }
  assert(!extra.length||['review','publish','dispatch'].includes(action));
  if(action==='open'){
    const [key]=args;
    assert(args.length===1,'open <project>');
    unheld();
    const job=project(root,key);
    const remote=main(),base=git('rev-parse','HEAD');
    checkSource(base,true);
    assert(hex.test(remote)&&remote===git('rev-parse','refs/remotes/origin/main'),'Refresh origin/main first');
    if(base!==remote){
      assert.equal(base,git('rev-parse','refs/heads/main'),'Expected local main');
      git('merge-base','--is-ancestor',remote,base);
      assert.equal(require('./docs.cjs').scope(remote,base).paths.length,0,'Resolve pending game changes first');
    }
    const recovered=await recover();
    if(recovered.length)console.error('Prior cleanup',JSON.stringify(recovered));
    return console.log(JSON.stringify(await job.open(base,remote)));
  }

  if(action==='close'){
    const [source,delivery,key]=args;
    unheld();
    const result=await project(root,key).close(()=>closure(source,delivery));
    cleanup.finish(root,result);
    console.log(JSON.stringify(result,null,2));
    if(result.outstanding)process.exitCode=2;
    return;
  }
  if(action==='hold'){
    fs.mkdirSync(state(),{recursive:true});
    fs.writeFileSync(hold(),new Date().toISOString());
    console.log('Local hold active. Stop any in-flight publisher on GitHub separately.');
    return;
  }
  if(action==='resume'){
    assert.equal(sha,'authorized');
    fs.unlinkSync(hold());
    return;
  }
  if(action==='status'){
    console.log({hold:fs.existsSync(hold()),main:main(),live:await live()});
    console.log(gh('run','list','--limit','8'));
    return;
  }
  checkSource(sha);
  if(action==='inspect')return console.log(report(run,sha));
  unheld();
  const remote=main();
  const baseline=(await live()).commit;
  assert(hex.test(remote));
  git('merge-base','--is-ancestor',remote,sha);
  git('merge-base','--is-ancestor',baseline,sha);
  require('./docs.cjs').check(baseline,sha);
  if(action==='review'){
    assert(args.length===4,'review <sha> <owner> <batch> <pr>');
    git('diff','--check',baseline,sha);
    console.log({baseline,remote,sha});
    console.log(git('diff','--stat',baseline,sha));
    assert(!git('ls-remote','origin','refs/heads/candidate/'+sha),'Review already submitted');
    unheld();
    return coordinator(run,hash).submit(sha,remote,baseline,extra[0]);
  }
  assert(['publish','dispatch'].includes(action)&&args.length===5,'publish <sha> <run> <archive> <owner> <batch>');
  const info=report(run,sha);
  assert.equal(info.baseline,baseline,'Public version changed after review');
  assert.equal(info.archive,hash,'Unapproved archive');
  assert.notEqual(sha,baseline,'Already live. Verify in place.');
  unheld();
  await coordinator(...extra)[action](sha,info);
  console.log('After hosted verification and documentation merge, run release.cjs complete',...extra,'<delivery-id>');
}
function validateClosure({source,delivery,record,jobs,receipt,html,history}){
  assert(hex.test(source)&&/^[1-9]\d+$/.test(delivery));
  assert.equal(String(record.id),delivery);
  assert.equal(record.head_repository.full_name,repo);
  assert.equal(record.path,'.github/workflows/deliver.yml');
  assert.equal(record.event,'workflow_dispatch');
  assert.equal(record.head_branch,'main');
  assert.equal(record.head_sha,source);
  assert(record.status==='completed'&&record.conclusion==='success','Delivery incomplete');
  const required=['prepare','publish',...require('./browser.cjs').profiles.map(name=>'hosted ('+name+')')];
  assert.deepEqual(jobs.map(j=>j.name).sort(),required.sort(),'Missing or unexpected delivery job');
  assert(jobs.every(j=>j.status==='completed'&&j.conclusion==='success'),'Hosted verification incomplete');
  assert.equal(receipt.commit,source);
  assert.equal(receipt.htmlSha256,digest(html),'Public HTML differs');
  const entry=history.split(/^## /m)[1]||'';
  assert(entry.includes(source)&&entry.includes('https://github.com/'+repo+'/actions/runs/'+delivery+')')&&entry.includes(receipt.htmlSha256),
    'Record this delivery, source and public HTML in the newest release entry before closure');
}
async function closure(source,delivery){
  assert(hex.test(source)&&/^[1-9]\d+$/.test(delivery),'close <live-sha> <delivery-id> <project>');
  const head=main();
  checkSource(head,true);
  const record=JSON.parse(invoke('gh',['api','repos/'+repo+'/actions/runs/'+delivery]));
  const jobs=JSON.parse(gh('run','view',delivery,'--json','jobs')).jobs;
  const history=git('show',head+':game/docs/RELEASE_HISTORY.md');
  const receipt=await live();
  validateClosure({source,delivery,record,jobs,receipt,html:await download('index.html'),history});
  assert.deepEqual(await live(),receipt);
  assert.equal(main(),head);
  unheld();
  return {source,delivery,main:head,htmlSha256:receipt.htmlSha256};
}
if(require.main===module)mainCommand(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={validateClosure};
