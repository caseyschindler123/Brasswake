// Read-only planning and Playwright discovery. No server, test dispatch or release.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {recommend, digest, inventoryDigest, reviewFiles, verifyTestReview} = require('./deployment-policy');
const {inspect, checkPlan, checkExecution, requirements, listCases} = require('./world-expansion-preflight');
const {rangePlan} = require('./impact-plan');
const {discover} = require('./browser-shard');
const {ALL_SUITES} = require('./ui-suites');
const {selectedMatrix} = require('./ci-verify');
const approved = require('./browser-approved-skips.json');
const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();

function collectInventory(plan, read = discover) {
  const inventory = {}, discovered={};
  if (plan.ui) for (const profile of plan.profiles) {
    const {cases} = read(['--project=' + profile], profile, {
      BW_LIVE:'0', BW_UI_SESSION_PROFILE:'', BW_UI_SUITES:JSON.stringify(plan.suites),
      BW_SCENES:JSON.stringify(plan.scenes), BW_SCENE_PROFILES:JSON.stringify(plan.sceneProfiles),
      BW_UI_WORKERS:'1'
    });
    discovered[profile]=cases.map(c=>c.id);
    const chosen = require('./everyday').filterCases(cases,plan.everyday,approved[profile]);
    inventory[profile] = chosen.map(({id,file,title}) => ({id, file:'game/test/browser/' + file.replaceAll('\\','/'),
      title, approvedSkip:approved[profile].includes(id)}));
  }
  const ids = Object.fromEntries(Object.entries(inventory).map(([profile, cases]) => [profile,cases.map(c=>c.id)]));
  return { inventory, inventoryDigest:inventoryDigest(ids),
    ...(plan.everyday?.superseded ? {fullInventoryDigest:inventoryDigest(discovered)} : {}) };
}

function verifyLocalCases(plan, audit, inventory, receipt, list = listCases) {
  const selected = checkPlan(plan,audit,list);
  for (const item of selected) {
    const matching = inventory[item.profile]?.filter(c => c.file === item.file && c.title === item.title) || [];
    // Extra local probes may extend beyond the CI scope. Resolve their precise registration separately.
    const cases = matching.length ? matching : list(item.profile,item.suites)
      .filter(c => c.file === item.file && c.title === item.title);
    assert.equal(cases.length,1,'Unresolved or ambiguous local browser case: ' + item.title);
    item.id = cases[0].id;
    if (receipt) {
      const result = receipt.results.find(row => row.id === item.check);
      assert(result?.completed?.some(c => c.id === item.id && c.file === item.file &&
        c.title === item.title && c.status === 'passed'), 'Missing exact passing local case: ' + item.title);
    }
  }
  if (receipt) checkExecution(receipt,audit,selected);
  return selected;
}

function requireWorkflowTests(files,checks) {
  if (!files.includes('.github/workflows/pages.yml')) return;
  for (const file of ['game/test/protocol.test.js','game/test/workflow.test.js'])
    assert(checks.some(c=>c.required && c.type==='node-test' && c.files.includes(file)),
      'Nightly workflow changed. Require the exact local contract: '+file);
}

function report(base, revision, {full=false,plan,receipt,compile=false}={}) {
  assert.equal(git('rev-parse','HEAD'),revision,'Inspect the exact candidate checkout.');
  assert(!git('status','--porcelain','--untracked-files=normal'),'Inspect a clean checkout.');
  const audit = inspect(base,revision,{cwd:root});
  const automatic = audit.verification.selection;
  const selection = full ? rangePlan(base,revision,{cwd:root,full:true}) : automatic;
  if (plan) requireWorkflowTests(selection.files,plan.checks);
  const route = recommend(selection);
  const {inventory,inventoryDigest:ids,fullInventoryDigest} = collectInventory(selection);
  if (selection.tier === 'full') require('./browser-fixture-audit').validateJourneyTitles(inventory);
  const required = requirements(audit);
  // Reuse discovery across the original and compiled plan, never across revisions.
  const cache = new Map();
  function list(profile,suites) {
    const key = JSON.stringify([profile,suites]);
    if (!cache.has(key)) cache.set(key,listCases(profile,suites));
    return cache.get(key);
  }
  function validate(input, sealed) {
    const local = verifyLocalCases(input,audit,inventory,sealed,list);
    verifyTestReview(input,selection.files,inventory,local);
    require('./superseded-nightly').checkLocal(selection,inventory,local,input.checks);
    return local;
  }
  const selected = plan ? validate(plan, receipt) : [];
  const summary = { ...route, inventoryDigest:ids };
  // Bind exact local case IDs in addition to the complete CI inventory.
  let localPlan;
  if (compile || plan?.localCoverage) {
    const {split,restore,confirm} = require('./local-coverage');
    assert(plan && (!compile || (!plan.localCoverage && !receipt)), 'Use the original combined plan before execution.');
    const original = compile ? require('./verification-receipt').withRehearsal(plan,selection,inventory) : restore(plan);
    const projected = split(original,original===plan ? selected : validate(original),audit,selection,inventory,
      file=>git('rev-parse',revision+':'+file));
    if (compile) {
      if (projected.delegated.length) validate(projected.plan);
      localPlan = projected;
    } else {
      summary.localCoverage = confirm(plan,projected,inventory);
    }
  }
  const selectionDigest = digest({summary,selected,workflow:audit.verification.workflowBlob,review:plan?.testReview});
  return { base, revision, summary, localPlan, selectionDigest, automatic:recommend(automatic), selection,
    testReviewFiles:reviewFiles(selection.files),
    reason:automatic.reason, reasons:automatic.reasons, systems:automatic.systems,
    required, controls:audit.controls, changedFixtures:audit.fixtures, hosted:audit.hostedSuites,
    unclassified:audit.unclassifiedRuntime, unresolved:audit.unresolvedFixtures,
    outstanding:plan?.knownFailures || [], core:selection.coreGroups, profiles:selection.profiles,
    suites:selection.suites, excludedSuites:ALL_SUITES.filter(s=>!selection.suites.includes(s)),
    exclusionBasis:selection.tier === 'full' ? null : automatic.reasons,
    jobsAtDefaultCapacity:selectedMatrix(selection), selected, inventory, fullInventoryDigest };
}

if (require.main === module) {
  const [base, revision, ...flags] = process.argv.slice(2);
  const full = flags[0] === '--full';
  if (full) flags.shift();
  const [file, ...extra] = flags;
  assert(!extra.length && base && revision,'Use deployment-preflight.js <live SHA> <candidate SHA> [--full] [plan.json]');
  const inputs = file === '-' ? JSON.parse(fs.readFileSync(0,'utf8'))
    : {plan:file && JSON.parse(fs.readFileSync(file,'utf8'))};
  console.log(JSON.stringify(report(base,revision,{...inputs,full}),null,2));
}
module.exports = {report, collectInventory, verifyLocalCases, requireWorkflowTests};
