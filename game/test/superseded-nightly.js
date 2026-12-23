'use strict';
// Keep the red result. Require proof of the older game actually checked out
// by the scheduled workflow, not the workflow's own main branch revision.
const assert = require('node:assert/strict');
const { isAncestor, isSHA } = require('./deployment-baseline');
const { PROFILES } = require('./scope-policy');

function one(values, what) {
  assert.equal(values.length, 1, 'Missing or ambiguous '+what);
  return values[0];
}
const lines=log=>log.split(/\r?\n/).map(s=>s.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z\s+/, '').trim());
function failedCases(log, profile) {
  const rows=lines(log);
  const count=(pattern,optional=false)=>{
    const hits=rows.map(s=>s.match(pattern)).filter(Boolean);
    return optional && !hits.length ? 0 : Number(one(hits,'nightly case count')[1]);
  };
  const total=count(/^Running (\d+) tests using \d+ workers?$/);
  const failed=count(/^(\d+) failed$/);
  const passed=count(/^(\d+) passed \(.+\)$/);
  const skipped=count(/^(\d+) skipped$/,true);
  assert(failed>0 && passed+failed+skipped===total,'Incomplete failed nightly shard.');
  const cases=[];
  for(const row of rows){
    const m=/^(\d+)\) \[([^\]]+)\] › test\/browser\/([\w.-]+\.js):\d+:\d+ › (.+)$/.exec(row);
    if(!m) continue;
    assert(Number(m[1])===cases.length+1 && m[2]===profile,'Unexpected failure identity.');
    cases.push(m[3]+'\n'+m[4]);
  }
  assert(cases.length===failed && new Set(cases).size===failed,'Unresolved nightly failure titles.');
  return cases;
}

async function verifyNightly(run,publication,live,read,readLog,ancestor=isAncestor) {
  assert(run.event==='schedule' && run.run_attempt===1 && run.conclusion==='failure' &&
    run.status==='completed' && Date.parse(run.run_started_at)<Date.parse(publication.at) &&
    Date.parse(run.updated_at)>=Date.parse(publication.at),'Not a superseded first nightly attempt.');
  const {jobs,total_count}=await read('/actions/runs/'+run.id+'/attempts/1/jobs?per_page=100');
  assert(total_count===jobs.length && new Set(jobs.map(j=>j.id)).size===total_count &&
    jobs.every(j=>j.run_id===run.id && j.run_attempt===1 && j.head_sha===run.head_sha &&
      Number.isSafeInteger(j.id) && j.id>0 && j.status==='completed'),'Incomplete nightly jobs.');
  const job=name=>one(jobs.filter(j=>j.name===name),name);
  const scope=job('scope');
  assert(scope.conclusion==='success' && job('core').conclusion==='success' &&
    Date.parse(scope.completed_at)<Date.parse(publication.at),'Unverified scope or core.');
  const gate=job('build');
  assert(gate.conclusion==='failure' && one(gate.steps.filter(s=>s.conclusion==='failure'),'aggregate failure')
    .name==='Require scope, core and every selected browser profile','Unexpected aggregate failure.');
  const source=one(lines(await readLog(scope.id)).map(s=>/^"base": "([a-f0-9]{40})",?$/.exec(s)).filter(Boolean),'nightly source')[1];
  assert(isSHA(live) && source!==live && ancestor(source,live),'Nightly is not a strict ancestor of live.');
  const failures=[];
  for(const profile of PROFILES) for(let i=1;i<=4;i++){
    const b=job('browser ('+profile+', '+i+')');
    if(b.conclusion==='success') continue;
    assert(b.conclusion==='failure' && one(b.steps.filter(s=>s.conclusion==='failure'),'failed browser step')
      .name==='Verify every selected suite in this profile','Infrastructure or unknown nightly failure.');
    for(const witness of failedCases(await readLog(b.id),profile)) failures.push({job:b.id,profile,witness});
  }
  assert(failures.length && jobs.filter(j=>j.conclusion!=='skipped').length===15 &&
    jobs.filter(j=>j.conclusion==='skipped').every(j=>j.name==='verify-nightly-live' ||
      j.name.startsWith('Record verified nightly for ')),'Unexpected nightly job set.');
  return {source,live,publication:publication.run,run:run.id,attempt:run.run_attempt,failures};
}

function matches(plan,health) {
  const rule=plan?.everyday, review=rule?.superseded, proof=health?.superseded;
  if(!review || !proof || !health.publication || health.healthy!==false || plan.tier!=='focused' ||
    !plan.ui || !plan.core || !plan.coreGroups?.includes('all') || !rule.broad ||
    health.commit!==plan.base || proof.live!==plan.base || proof.source===plan.base ||
    proof.publication!==health.publication.run || proof.run!==health.failedRun ||
    proof.attempt!==1 || proof.attempt!==health.failedAttempt || !proof.failures?.length ||
    !PROFILES.every(profile=>plan.profiles.includes(profile)) ||
    !require('node:util').isDeepStrictEqual(review,proof)) return false;
  return [...proof.failures.map(f=>f.witness),...rule.additional].every(key=>rule.neighbours.includes(key));
}
function checkLocal(plan, inventory, selected, checks) {
  const incident=plan.everyday?.superseded;
  if(!incident) return;
  for(const file of plan.everyday.escalation?.core || [])
    assert(checks.some(c=>c.required && c.type==='node-test' && c.files.includes(file)),
      'Missing local core failure check: '+file);
  for(const profile of PROFILES) for(const key of new Set([
    ...incident.failures.map(f=>f.witness),...plan.everyday.additional])) {
    const test=one(inventory[profile].filter(t=>!t.approvedSkip &&
      t.file.replace(/^game\/test\/browser\//,'')+'\n'+t.title===key),key);
    assert(selected.some(t=>t.profile===profile && t.id===test.id && t.title===test.title && t.file===test.file),
      'Required local recovery case missing on '+profile+': '+key);
  }
}
// Read-only local counterpart of the Actions baseline check. Run from the
// candidate. Missing access cannot authorize an Everyday submission.
async function inspect() {
  const {execFileSync}=require('node:child_process');
  const {publishedSource}=require('./deployment-baseline');
  const {baselineHealth}=require('./baseline-health');
  const {rangePlan}=require('./impact-plan');
  const api=path=>execFileSync('gh',['api','repos/caseyschindler123/Brasswake'+path,'--allow-escape-sequences'],
    {encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});
  const {commit}=await publishedSource();
  const health=await baselineHealth(commit,e=>JSON.parse(api(e)),id=>api('/actions/jobs/'+id+'/logs'));
  const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
  const plan=rangePlan(commit,source);
  const covered=matches(plan,health);
  console.log(JSON.stringify({source,live:commit,health,covered},null,2));
  assert(health.healthy || covered,'Full review required. Check the published source and the complete failure list.');
}
if(require.main===module) inspect().catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={verifyNightly,failedCases,matches,checkLocal};
