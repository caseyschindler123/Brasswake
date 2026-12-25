'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {select,cases,profiles}=require('./browser.cjs');
const {hex,live,commit,verify}=require('./package.cjs');
const repo='caseyschindler123/Brasswake';
function validate(reports,mode,sha,inventory=cases()){
  assert(hex.test(sha));
  assert.equal(reports.length,profiles.length);
  const first=reports[0];
  assert(/^[0-9a-f]{64}$/.test(first.packageSha256));
  for(const name of profiles){
    const report=reports.find(r=>r.profiles.length===1 && r.profiles[0].profile===name);
    assert(report,'Missing profile '+name);
    assert.equal(report.mode,mode);
    assert.equal(report.commit,sha);
    assert.equal(report.packageSha256,first.packageSha256,'The builds differ');
    const profile=report.profiles[0];
    const expected=select(inventory,name,{hosted:mode==='hosted',deep:mode!=='hosted'}).map(c=>c.name);
    assert.equal(profile.commit,sha);
    assert.equal(profile.passed,true);
    assert.deepEqual(profile.planned,expected);
    assert.deepEqual(profile.cases.map(c=>c.name),expected);
    assert(profile.cases.every(c=>c.ok===true && c.ms>=0));
    assert.equal(profile.hosted,mode==='hosted');
    assert.equal(profile.deep,mode!=='hosted');
    if(mode!=='hosted'&&name==='desktop-chromium')assert(report.rules.count>0);
  }
  return first.packageSha256;
}
async function api(route){
  const response=await fetch('https://api.github.com/repos/'+repo+'/'+route,{
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},
    signal:AbortSignal.timeout(20000)});
  assert(response.ok,'GitHub '+route+' '+response.status);
  return response.json();
}
function eligible(run,sha){
  assert(hex.test(sha));
  assert.equal(run.head_sha,sha);
  assert.equal(run.head_branch,'candidate/'+sha);
  assert.equal(run.event,'push');
  assert.equal(run.path,'.github/workflows/examine.yml');
  assert.equal(run.head_repository.full_name,repo);
  assert.equal(run.conclusion,'success');
  assert.equal(run.run_attempt,1,'New candidate required after failure');
}
async function guard(sha,base,runId){
  assert(hex.test(sha)&&hex.test(base)&&/^[1-9][0-9]+$/.test(runId));
  assert.equal(process.env.GITHUB_REF,'refs/heads/main');
  assert.equal(process.env.GITHUB_SHA,sha);
  const [head,review,current]=await Promise.all([api('git/ref/heads/main'),api('actions/runs/'+runId),live()]);
  assert.equal(head.object.sha,sha);
  eligible(review,sha);
  assert.equal(current.commit,base,'Live moved');
  assert.notEqual(base,sha,'Already published');
  const comparison=await api('compare/'+base+'...'+sha+'?per_page=1');
  assert.equal(comparison.merge_base_commit.sha,base,'Live game must be an ancestor');
  assert.equal(comparison.status,'ahead');
  console.log('Matched main, review and public baseline',sha,runId,base);
}
async function main([command,...args]){
  if(command==='guard')return guard(...args);
  if(command==='pin'){
    const receipt=await live();
    console.log('Pinned',receipt);
    fs.appendFileSync(process.env.GITHUB_OUTPUT,'live='+receipt.commit+'\n');
    return;
  }
  if(command==='reports'){
    const [folder,mode,sha]=args;
    const reports=profiles.map(name=>JSON.parse(fs.readFileSync(path.join(folder,name+'.json'))));
    const hash=validate(reports,mode,sha);
    if(mode==='release'){
      assert(hex.test(process.env.BW_BASE));
      for(const report of reports)assert.equal(report.baseline,process.env.BW_BASE,'Wrong baseline');
      console.log('Compared against',process.env.BW_BASE);
      assert.equal(verify(sha).packageSha256,hash);
    }
    if(mode==='nightly'||mode==='hosted')assert.equal((await live()).commit,sha,'Superseded');
    console.log('Complete',mode,sha,hash);
    for(const r of reports)console.log(r.profiles[0].profile,r.profiles[0].cases.length,r.elapsedSeconds);
    return;
  }
  if(command==='wait'){
    const end=Date.now()+180000;
    do{
      if((await live()).commit===commit())return;
      await new Promise(resolve=>setTimeout(resolve,4000));
    }while(Date.now()<end);
    throw Error('Public receipt did not converge');
  }
  throw Error('Unknown proof operation');
}
module.exports={validate,eligible,guard};
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
