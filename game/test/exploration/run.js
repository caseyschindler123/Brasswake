'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {actions,init}=require('./rules');
const {search,policies,digest,checkPlans,plans,play}=require('./search');
const {compare}=require('./trial');
const root=path.resolve(__dirname,'../../..');
const sha=()=>execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
async function explore({seed,episodes,proposals=plans,limit=60000}) {
  const deadline=performance.now()+limit, rows=[];
  checkPlans(proposals);
  await init();
  for(const domain of Object.keys(actions)) for (const policy of policies) {
    const at=performance.now();
    try {
      const row=search({domain,policy,seed,episodes,proposals,deadline});
      rows.push({...row,ms:Math.round(performance.now()-at)});
    } catch(e) {
      rows.push({domain,policy,incomplete:true,reason:e.name});
    }
  }
  const findings=[...new Set(rows.filter(r=>r.finding).map(r=>r.domain+'/'+r.finding))];
  const incomplete=rows.filter(r=>r.incomplete).length;
  return {seed,episodes,proposalDigest:digest(proposals),steps:rows.reduce((n,r)=>n+(r.steps||0),0),
    findings,incomplete,rows};
}
function reproduce(report,index,source) {
  assert(report.schema===1 && source===report.source && /^[a-f0-9]{40}$/.test(source) &&
    report.kind==='explore' && Number.isSafeInteger(index),'Wrong revision or report.');
  const row=report.rows[index];
  assert(row?.finding && row.minimal,'Select an actual finding.');
  const result=play(row.domain,row.seed,row.minimal);
  assert.equal(result.finding,row.finding,'Divergence remains open. Preserve the original evidence.');
  return {domain:row.domain,seed:row.seed,path:row.minimal,finding:row.finding};
}
async function main([mode,file,arg]) {
  const source=sha(), start=performance.now();
  assert(!execFileSync('git',['status','--porcelain','--untracked-files=normal'],{cwd:root,encoding:'utf8'}).trim(),
    'Exploration requires clean source.');
  if (process.env.BW_SOURCE) assert.equal(source,process.env.BW_SOURCE);
  assert(['nightly','probe','calibration','challenge','replay'].includes(mode) && file,
    'Use nightly|probe|calibration|challenge <new-report.json> [proposal.json] or replay <report.json> <row>.');
  await init();
  if (mode==='replay') {
    console.log(reproduce(JSON.parse(fs.readFileSync(file,'utf8')),Number(arg),source));
    return;
  }
  const nightly=mode==='nightly', trial=['calibration','challenge'].includes(mode);
  assert(!arg || mode==='probe','Only a manual probe can read extra plans.');
  if (arg) assert(fs.statSync(arg).size<=32768);
  const proposals=arg?JSON.parse(fs.readFileSync(arg,'utf8')):plans;
  const seed=nightly?Number.parseInt(digest([source,new Date().toISOString().slice(0,10)]).slice(0,8),16):13;
  const result=trial?compare(mode,16,seed):await explore({seed,episodes:nightly?128:24,proposals});
  assert.equal(source,sha());
  const report={schema:1,kind:trial?'comparison':'explore',advisory:true,source,
    run:process.env.GITHUB_RUN_ID||null,attempt:process.env.GITHUB_RUN_ATTEMPT||null,
    elapsedMs:Math.round(performance.now()-start),...result};
  fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  if (trial) {
    console.log(JSON.stringify(result.summary));
    if (result.result.some(x=>['inconclusive','false-alert','unstable'].includes(x.outcome))) process.exitCode=1;
  } else {
    console.log(JSON.stringify({source,seed,steps:result.steps,ms:report.elapsedMs,findings:result.findings,
      incomplete:result.incomplete}));
    if (result.incomplete || result.findings.length) process.exitCode=1;
  }
}
if (require.main===module) main(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1;});
module.exports={explore,reproduce};
