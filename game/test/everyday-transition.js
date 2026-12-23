'use strict';

// A changed candidate never inherits a passing result from an earlier build.
// These records only add required witnesses to a fresh Everyday review.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {verifyExecution}=require('./browser-execution');
const {inventoryDigest,recommend}=require('./deployment-policy');
const {parallelBinding}=require('./verification-receipt');
const {PROFILES}=require('./scope-policy');
const {protectedChange}=require('./save-impact');

function eligible(report) {
  const s=report?.selection;
  return report?.summary?.path==='Everyday' && report.automatic?.path==='Everyday' &&
    report.repairRoute?.action==='selected-review' && s?.tier==='focused' &&
    s.everyday && s.ui && s.core && s.coreGroups?.includes('all') &&
    s.reasons?.some(r=>r.includes('reviewed read-only references'));
}

function checkLocal(parent,data,report) {
  assert(eligible(report) && parent.mode==='quick' && parent.live===report.base &&
    parent.review?.coverage?.path==='Comprehensive' && parent.review.pending &&
    data.revision===parent.candidate && data.base===parent.live &&
    data.plan.kind==='combined' && data.plan.revision===parent.candidate && data.plan.base===parent.live,
    'Missing comparable automatic review or prior local plan.');
  // Use the frozen plan even when a former local writer stopped early. No credit
  // is given to its results. Repeat every required local browser witness.
  parallelBinding(data,parent.review.pending);
  const checks=data.plan.checks.filter(c=>c.type==='browser' && c.required);
  assert(checks.length && checks.every(c=>c.cases?.length),'Missing previous local cases.');
  for (const c of checks) for (const {file,title} of c.cases) {
    const match=report.selected.find(i=>i.profile===c.profile && i.file===file && i.title===title);
    assert(match && report.inventory[c.profile]?.some(i=>i.id===match.id && !i.approvedSkip),
      'Restore the prior local and GitHub witness on '+c.profile+': '+title);
  }
}

function requireReadOnlyDelta(files,patch) {
  const notes=[];
  assert(!protectedChange(files,patch,notes) && notes.length,
    'Cannot establish an appearance or status read on the protected delta.');
}

// An automatic final branch can run the full inventory even when the local
// reservation covered Everyday. Validate the actual selection independently.
function checkEscalation(parent,run,selection,report,jobs) {
  const {superseded,escalation}=report.selection.everyday;
  const h=selection.baselineHealth;
  assert(parent.mode==='quick' && parent.review.coverage.path==='Everyday' &&
    parent.review.pending && parent.review.transfer && !parent.previous &&
    report.repairRoute.action==='selected-review' && report.summary.path==='Everyday' &&
    report.automatic.path==='Everyday' && report.fullInventoryDigest &&
    report.base===parent.live && report.selection.base===parent.live &&
    report.selection.profiles.length===3 && report.selection.coreGroups.includes('all') &&
    escalation?.run===run.id && escalation.source===parent.candidate &&
    selection.full===true && selection.plan.tier==='full' && selection.route.path==='Comprehensive' &&
    selection.route.scopeDigest===recommend(selection.plan).scopeDigest &&
    h?.healthy===false && h.commit===parent.live && h.publication?.run===superseded.publication &&
    superseded.live===parent.live && h.failedRun===superseded.run && h.failedAttempt===superseded.attempt,
    'Full review not caused by the reviewed superseded nightly.');
  const one=name=>{
    const found=jobs.filter(j=>j.name===name);
    assert(found.length===1 && found[0].head_sha===parent.candidate &&
      found[0].run_id===run.id && found[0].run_attempt===1 && found[0].status==='completed',
      'Missing or incomplete review job '+name);
    return found[0];
  };
  for(const job of ['scope','package']) assert.equal(one(job).conclusion,'success');
  const core=one('core');
  assert(core.conclusion==='success' || (core.conclusion==='failure' && escalation.core?.length &&
    core.steps.filter(s=>s.conclusion==='failure').map(s=>s.name).join()===
      'Verify selected rules, tooling and rollback where applicable'),'Unresolved core failure.');
  const conclusions={};
  const n=selection.fullShards;
  for(const p of PROFILES) for(let i=1;i<=n;i++){
    const b=one('verify browser ('+p+', '+i+'/'+n+')');
    assert(['success','failure'].includes(b.conclusion),'Incomplete browser shard.');
    conclusions[p+'-'+i]=b.conclusion==='success'?'passed':'failed';
  }
  return conclusions;
}

function checkBrowserHistory(parent,run,selection,checks,report,jobs) {
  const count=selection.fullShards;
  const escalated=parent.review.coverage.path==='Everyday';
  const outcomes=escalated ? checkEscalation(parent,run,selection,report,jobs) : null;
  assert((escalated || eligible(report)) && parent.live===report.base && selection.source===parent.candidate &&
    selection.base===parent.live && selection.plan.tier==='full' && [4,6].includes(count) &&
    run.head_sha===parent.candidate && run.run_attempt===1 && run.status==='completed' &&
    run.conclusion==='failure' && String(selection.run)===String(run.id),
    'Only complete first-attempt full failures on this baseline qualify.');
  const planHash=createHash('sha256').update(JSON.stringify(selection,null,2)+'\n').digest('hex');
  const inventory={}, failures=[];
  let pkg;
  for(const project of PROFILES) {
    const all=[];
    for(let i=1;i<=count;i++) {
      const key=project+'-'+i, check=checks[key], shard=i+'/'+count;
      assert(check?.schema===1 && check.key===key && check.commit===parent.candidate &&
        String(check.run)===String(run.id) && String(check.attempt)==='1' && !check.browserRetry &&
        check.planSha256===planHash && ['failed','passed'].includes(check.result) &&
        [check.archiveSha256,check.packageSha256].every(v=>/^[0-9a-f]{64}$/.test(v)),
        'Unbound browser evidence for '+key);
      if(outcomes) assert.equal(check.result,outcomes[key],'Receipt disagrees with job '+key);
      const bundle=[check.archiveSha256,check.packageSha256];
      pkg ||= bundle;
      assert.deepEqual(bundle,pkg,'Different packages in parent review.');
      const b=check.browser;
      verifyExecution(b,{project,shard},{completedFailure:check.result==='failed'});
      if(i===1)inventory[project]=b.inventory;
      all.push(...b.expected);
      for(const id of b.failed){
        assert(report.inventory[project]?.some(t=>t.id===id && !t.approvedSkip) &&
          report.selected.some(t=>t.profile===project && t.id===id),
          'Missing failed case on '+project+' in required local or GitHub coverage: '+id);
        if(escalated) {
          const failed=report.inventory[project].find(t=>t.id===id);
          for(const p of PROFILES){
            const witness=report.inventory[p].find(t=>!t.approvedSkip && t.file===failed.file && t.title===failed.title);
            assert(witness && report.selected.some(t=>t.profile===p && t.id===witness.id),
              'Repeat failed case locally and on GitHub on '+p+': '+failed.title);
          }
        }
        failures.push({project,id});
      }
    }
    assert.deepEqual(all.sort(),[...inventory[project]].sort(),'Incomplete earlier profile '+project);
  }
  assert.equal(inventoryDigest(inventory),escalated ? report.fullInventoryDigest :
    parent.review.coverage.inventoryDigest,'Wrong prior inventory.');
  return failures;
}

module.exports={eligible,checkLocal,requireReadOnlyDelta,checkBrowserHistory};
