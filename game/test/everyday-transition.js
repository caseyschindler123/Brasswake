'use strict';

// A changed candidate never inherits a passing result from an earlier build.
// These records only add required witnesses to a fresh Everyday review.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {verifyExecution}=require('./browser-execution');
const {inventoryDigest}=require('./deployment-policy');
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

function checkBrowserHistory(parent,run,selection,checks,report) {
  const count=selection.fullShards;
  assert(eligible(report) && parent.live===report.base && selection.source===parent.candidate &&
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
        failures.push({project,id});
      }
    }
    assert.deepEqual(all.sort(),[...inventory[project]].sort(),'Incomplete earlier profile '+project);
  }
  assert.equal(inventoryDigest(inventory),parent.review.coverage.inventoryDigest,'Wrong prior inventory.');
  return failures;
}

module.exports={eligible,checkLocal,requireReadOnlyDelta,checkBrowserHistory};
