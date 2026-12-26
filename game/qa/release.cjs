'use strict';
// The candidate is a normal, inspectable branch. No private copy of the game,
// background process, automatic promotion or long-lived release queue.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {live,hex,download,digest}=require('./package.cjs');
const {project}=require('./worktrees.cjs');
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
async function mainCommand([action,...args]){
  const [sha,run,hash,...extra]=args;
  if(action==='handoff'||action==='finish'){
    const [key,id,tip,guide,summary]=args;
    assert(args.length===5,action+' <project> <id> <tip> <game/docs/guide.md|unchanged> "<summary>"');
    unheld();
    const job=project(root,key);
    const reference={guide,summary};
    if(action==='handoff')return console.log(JSON.stringify(await job.handoff(id,tip,reference)));
    const result=await job.finish(id,tip,reference,async()=>{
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
    });
    console.log(JSON.stringify(result,null,2));
    if(result.outstanding)process.exitCode=2;
    return;
  }
  assert(!extra.length);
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
    return console.log(JSON.stringify(await job.open(base,remote)));
  }

  if(action==='close'){
    const [source,delivery,key]=args;
    unheld();
    const result=await project(root,key).close(()=>closure(source,delivery));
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
    assert(!run);
    git('diff','--check',baseline,sha);
    console.log({baseline,remote,sha});
    console.log(git('diff','--stat',baseline,sha));
    assert(!git('ls-remote','origin','refs/heads/candidate/'+sha),'Review already submitted');
    unheld();
    console.log(git('push','origin',sha+':refs/heads/candidate/'+sha));
    return;
  }
  assert.equal(action,'publish');
  const info=report(run,sha);
  assert.equal(info.baseline,baseline,'Public version changed after review');
  assert.equal(info.archive,hash,'Unapproved archive');
  assert.notEqual(sha,baseline,'Already live. Verify in place.');
  unheld();
  if(remote!==sha)console.log(git('push','origin',sha+':refs/heads/main'));
  assert.equal(main(),sha);
  assert.equal((await live()).commit,baseline);
  unheld();
  console.log(gh('workflow','run','deliver.yml','--ref','main','-f','review='+run,
    '-f','baseline='+baseline,'-f','archive='+hash));
  console.log('After hosted verification and documentation merge, finish each project with release.cjs close',sha,'<delivery-id> <project>');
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
  checkSource(head);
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
