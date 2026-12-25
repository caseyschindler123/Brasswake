'use strict';
// The candidate is a normal, inspectable branch. No private copy of the game,
// background process, automatic promotion or long-lived release queue.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {live,hex}=require('./package.cjs');
const {eligible}=require('./proof.cjs');
const repo='caseyschindler123/Brasswake';
const root=path.resolve(__dirname,'../..');
const invoke=(cmd,args)=>execFileSync(cmd,args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const git=(...args)=>invoke('git',args);
const gh=(...args)=>invoke('gh',[...args,'--repo',repo]);
const state=path.resolve(root,git('rev-parse','--git-common-dir'),'brasswake-delivery');
const hold=path.join(state,'hold');
const main=()=>git('ls-remote','origin','refs/heads/main').split(/\s/)[0];
function checkSource(source){
  assert(hex.test(source)&&source===git('rev-parse','HEAD'),'Expected exact current commit');
  assert.equal(git('status','--porcelain'),'','Commit intended work or isolate it first');
  assert.match(git('remote','get-url','--push','origin'),/^(https:\/\/github\.com\/|git@github\.com:)caseyschindler123\/Brasswake(?:\.git)?$/i);
}
function unheld(){
  assert(!fs.existsSync(hold),'Deployment held. Check Casey’s instructions.');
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
async function mainCommand([action,sha,run,hash,...extra]){
  assert(!extra.length);
  if(action==='hold'){
    fs.mkdirSync(state,{recursive:true});
    fs.writeFileSync(hold,new Date().toISOString());
    console.log('Local hold active. Stop any in-flight publisher on GitHub separately.');
    return;
  }
  if(action==='resume'){
    assert.equal(sha,'authorized');
    fs.unlinkSync(hold);
    return;
  }
  if(action==='status'){
    console.log({hold:fs.existsSync(hold),main:main(),live:await live()});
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
}
if(require.main===module)mainCommand(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
