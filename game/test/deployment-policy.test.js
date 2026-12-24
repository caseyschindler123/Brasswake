const test = require('node:test');
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {recommend,inventoryDigest,executedDigest,verifyTestReview,verifyHandoff} = require('./deployment-policy');
const {impactPlan,rangePlan,tableStyleOnly} = require('./impact-plan');
const {validSelection} = require('./ui-suites');
const {validateJourneyTitles} = require('./browser-fixture-audit');
const {collectInventory} = require('./deployment-preflight');
const {PROFILES} = require('./scope-policy');
const {selectedMatrix} = require('./ci-verify');
const full = impactPlan({files:['game/src/style.css'],release:false,live:false});
const caseId = 'a'.repeat(20)+'-'+'b'.repeat(20);
const inventory = Object.fromEntries(PROFILES.map(profile=>[profile,[{id:caseId}]]));
const selected = PROFILES.map(profile=>({profile,id:caseId,check:profile}));
const checks = PROFILES.map(id=>({id,required:true,type:'browser'}));

test('automatic scope takes the maximum risk, including mixed and unmapped changes',()=>{
  const choose = (...files)=>recommend(impactPlan({files})).path;
  assert.equal(choose('game/docs/guide.md'),'No game release');
  assert.equal(choose('game/art/architecture/region-1.webp'),'Hotfix');
  assert.equal(choose('game/art/mu/song.ogg'),'Standard');
  for (const file of ['game/src/style.css','game/src/menu_input.js','game/src/movement.js',
    'game/src/unknown.js','game/test/browser/live.spec.js','game/build.js'])
    assert.equal(choose('game/art/architecture/region-1.webp',file),'Comprehensive');
  assert.throws(()=>recommend({...full,profiles:PROFILES.slice(1)}),/profile/);
  assert.throws(()=>recommend({...full,tier:'focused'}),/Unsafe/);
});

test('only exact private roulette presentation edits are eligible on an isolated Git range',t=>{
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'bw-path-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const git = (...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
  git('init','-q');
  git('config','user.name','Scope test'); git('config','user.email','test@example.invalid');
  const file = 'game/src/menu_roulette.css';
  fs.mkdirSync(path.join(cwd,'game/src'),{recursive:true});
  const original=fs.readFileSync(path.join(__dirname,'../src/menu_roulette.css'),'utf8').replaceAll('\r\n','\n');
  const commit = text => {
    fs.writeFileSync(path.join(cwd,file),text);
    git('add','-A'); git('commit','-qm','Exact range');
    return git('rev-parse','HEAD');
  };
  const base=commit(original);
  const changed=original.replace('gap: 4px 8px;', 'gap: 5px 8px;');
  const sha=commit(changed);
  const plan=rangePlan(base,sha,{cwd});
  assert(validSelection(plan));
  assert.equal(recommend(plan).path,'Hotfix');
  assert.deepEqual(plan.suites,['canary','settlements']);
  assert.equal(recommend(rangePlan(base,sha,{cwd,full:true})).path,'Comprehensive');
  for (const text of [original,changed+'body{display:none}',changed.replace('5px 8px','16px 8px'),
    changed.replace('.roulette-table','body')]) assert(!tableStyleOnly(original,text));
  fs.writeFileSync(path.join(cwd,'game/src/style.css'),'body{}');
  assert.equal(rangePlan(base,commit(changed),{cwd}).tier,'full');
});

test('combined review accounts for changed behavior, cites required tests and cannot claim a fictional update',()=>{
  const files=['game/src/style.css','game/test/browser/settlements.js'];
  const row={files,behavior:'Changed table layout',decision:'updated',reason:'Old fixture used a removed control',
    witness:'Old selector failed during table entry',checks:[...PROFILES]};
  const run = (rows, cases=selected) => verifyTestReview({checks,testReview:rows},files,inventory,cases);
  run([row]);
  run([{...row,decision:'existing'}]);
  assert.throws(()=>run(),/Missing testReview/);
  assert.throws(()=>run([{...row,files:[files[0]]}]),/updated-test/);
  assert.throws(()=>run([{...row,files:[files[1]]}]),/omitted/);
  assert.throws(()=>run([{...row,checks:['not-run']}]),/required/);
  assert.throws(()=>run([row],selected.slice(1)),/playable/);
  assert.throws(()=>run([{...row,witness:''}]),/witness/);
});

test('the local and CI inventories bind the exact path, job set, profiles and IDs',()=>{
  const local=collectInventory(full,()=>({cases:[{id:caseId,title:'title',file:'ui.spec.js'}]}));
  const evidence=Object.fromEntries(PROFILES.map(project=>[project,{browser:{project,inventory:[caseId]}}]));
  const expected={...recommend(full),inventoryDigest:local.inventoryDigest};
  const selection={plan:full,route:recommend(full),fullShards:4};
  const receipt={inventoryDigest:executedDigest(evidence),jobs:['core',...selectedMatrix(full).map(j=>j.key)].sort(),fullShards:4};
  verifyHandoff(expected,selection,receipt);
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,jobs:receipt.jobs.slice(1)}),/job set/);
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,inventoryDigest:'0'.repeat(64)}),/inventories/);
  assert.throws(()=>verifyHandoff({...expected,scopeDigest:'changed'},selection,receipt),/paths/);
  const focused={...full,tier:'focused',severity:'moderate',coreGroups:['all'],everyday:{broad:true}};
  const expanded={plan:focused,route:recommend(focused),fullShards:6,rollback:false};
  const expandedReceipt={...receipt,fullShards:6,jobs:['core',...selectedMatrix(focused,6).map(j=>j.key)].sort()};
  const proof={...expanded.route,inventoryDigest:local.inventoryDigest};
  verifyHandoff(proof,expanded,expandedReceipt);
  assert.throws(()=>verifyHandoff(proof,expanded,receipt));
  assert.throws(()=>verifyHandoff(proof,{...expanded,rollback:true},expandedReceipt));
  assert.throws(()=>verifyHandoff(proof,expanded,{...expandedReceipt,jobs:expandedReceipt.jobs.slice(1)}));
  assert.throws(()=>inventoryDigest({'phone-chromium':[caseId]}));
  assert.throws(()=>executedDigest({...evidence,extra:evidence[PROFILES[0]]}),/Duplicate/);
  assert.throws(()=>validateJourneyTitles({'phone-webkit':[]}),/No registered/);
});

// Use the committed registration keys. A changed key, body or fixture forces
// the complete local checks until the portability review is repeated.
function portableFixture() {
  const {reviewed,split} = require('./local-coverage');
  const audit = {verification:{selection:{files:[]}}, families:[],controls:[],fixtures:[],contracts:[],
    unclassifiedRuntime:[],unresolvedFixtures:[],hostedSuites:[]};
  const member = ({file,title})=>({file,title});
  const anchor = {file:'game/test/browser/worlds.js',title:'save, delete, restore and load identity'};
  const original = {version:1,kind:'combined',checks:[{type:'diff',id:'diff',required:true},
    {type:'node-test',id:'rules',required:true,files:['game/test/sql.test.js']},
    ...PROFILES.map(profile=>({type:'browser',id:profile,required:true,profile,suites:['world-travel','music','worlds'],
      cases:[anchor,...reviewed.map(member)]}))]};
  const inventory = Object.fromEntries(PROFILES.map(profile=>[profile,[{...anchor,id:caseId,approvedSkip:false},
    ...reviewed.map(row=>({...member(row),id:row.ids[profile],approvedSkip:false}))]]));
  const local = PROFILES.flatMap(profile=>inventory[profile].map(row=>({...row,profile,check:profile,
    suites:['world-travel','music','worlds'],consumerSuites:[]})));
  const blob = file=>reviewed.find(item=>item.file===file).blob;
  const project = (overrides={})=>split(overrides.plan || original,overrides.local || local,
    overrides.audit || audit,overrides.selection || full,overrides.inventory || inventory,overrides.blob || blob,overrides.map);
  return {audit,original,inventory,local,project,reviewed};
}

test('local plan keeps desktop, save and rule controls and the exact original checks for replay',()=>{
  const {restore,confirm} = require('./local-coverage');
  const {project,original,inventory,local} = portableFixture();
  const snapshot = structuredClone(original);
  const out = project();
  assert.equal(out.delegated.length,4);
  assert.deepEqual(original,snapshot);
  assert.deepEqual(restore(out.plan),original);
  assert.deepEqual(out.plan.checks.slice(0,2),original.checks.slice(0,2));
  for (const c of out.plan.checks.slice(2)) {
    assert.equal(c.cases.length,c.profile==='desktop-chromium' ? 3 : 1);
    assert.equal(c.cases[0].file,'game/test/browser/worlds.js');
  }
  for (const row of out.delegated) assert(local.some(c=>c.profile===row.profile && c.id===row.id && c.file===row.file));
  const recovered = {...out.plan,knownFailures:[{check:'phone-webkit'}]};
  assert.deepEqual(restore(recovered),original);
  assert.deepEqual(confirm(recovered,project({plan:restore(recovered)}),inventory),confirm(out.plan,out,inventory));
  for (const mutate of [
    p=>p.checks[2].cases.shift(), p=>p.localCoverage.delegated.pop(), p=>p.localCoverage.sourceDigest='changed',
    p=>p.localCoverage.delegated[0].id=caseId, p=>p.localCoverage.originals[0].cases.shift()
  ]) {
    const altered = structuredClone(out.plan);
    mutate(altered);
    assert.throws(()=>confirm(altered,project({plan:restore(altered)}),inventory));
  }
});

test('portable checks stay local on risk, changed registration, audit need or missing proof',()=>{
  const {project,original,audit,inventory,reviewed,local} = portableFixture();
  const first = reviewed[0];
  const map = {additional:[],misses:{one:reviewed.map(c=>c.file.split('/').pop()+'\n'+c.title)}};
  for (const reason of [
    {selection:{...full,tier:'focused'}},{selection:{...full,core:false}},
    {selection:{...full,files:reviewed.map(c=>c.file)}},
    {audit:{...audit,unresolvedFixtures:['mystery']}},{map},{map:{}},{blob:()=>null},
    {plan:{...original,knownFailures:[{check:'phone-webkit'}]}},
    {plan:{...original,supplements:['prior']}},
    {plan:{...original,checks:original.checks.map(c=>({...c,keepLocal:true}))}},
    {local:local.filter(c=>c.profile!=='desktop-chromium')},
    {local:local.filter(c=>c.id!==caseId)},
    {local:local.map(c=>c.profile==='phone-webkit'?{...c,suites:['other']}:c)},
    {inventory:{...inventory,'phone-webkit':[]}}
  ]) assert.deepEqual(project(reason).plan,reason.plan || original);
  for (const mutate of [
    rows=>rows[1].approvedSkip=true, rows=>rows[1].id=caseId, rows=>rows.push({...rows[1]})
  ]) {
    const inv = structuredClone(inventory);
    mutate(inv['phone-webkit']);
    const out=project({inventory:inv});
    assert.equal(out.delegated.length,2);
    assert(out.delegated.every(c=>c.file!==first.file));
  }
  const mandatory=project({audit:{...audit,families:[{name:'Must stay local',
    cases:[{file:first.file,titles:[first.title]}]}]}});
  assert.equal(mandatory.delegated.length,2);
  assert(mandatory.delegated.every(c=>c.file!==first.file));
});

test('promotion requires authenticated full-profile pass sets even if discovery and job names match',()=>{
  const {confirm} = require('./local-coverage');
  const {passedDigest} = require('./deployment-policy');
  const {project,inventory} = portableFixture();
  const out = project();
  const localCoverage = confirm(out.plan,out,inventory);
  const evidence = Object.fromEntries(PROFILES.map(project=>{
    const ids = inventory[project].map(c=>c.id);
    return [project,{browser:{project,inventory:ids,passed:[...ids].reverse()}}];
  }));
  const expected={...recommend(full),inventoryDigest:executedDigest(evidence),localCoverage};
  const selection={plan:full,route:recommend(full),fullShards:4};
  const receipt={inventoryDigest:expected.inventoryDigest,jobs:['core',...selectedMatrix(full).map(j=>j.key)].sort(),
    fullShards:4,requiredPassDigest:passedDigest(evidence)};
  verifyHandoff(expected,selection,receipt);
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,requiredPassDigest:undefined}),/mandatory/);
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,repair:{}}),/ordinary/);
  assert.throws(()=>verifyHandoff(expected,{...selection,rollback:true},receipt),/ordinary/);
  const phone=evidence['phone-webkit'].browser;
  const lost=phone.passed.shift();
  phone.skipped=[lost];
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,requiredPassDigest:passedDigest(evidence)}),/mandatory/);
  phone.passed.push(evidence['phone-chromium'].browser.passed[0]);
  assert.throws(()=>verifyHandoff(expected,selection,{...receipt,requiredPassDigest:passedDigest(evidence)}),/mandatory/);
  phone.passed.push(lost,lost);
  assert.throws(()=>passedDigest(evidence),/duplicate/);
});

test('a fully mapped unrelated finding preserves the local group and exact diagnosis while allowing proven duplicates',()=>{
  const {restore,confirm}=require('./local-coverage');
  const {original,project,inventory,reviewed}=portableFixture();
  const knownFailures=[{id:'earlier',check:'extra',detail:'Prior picker regression.'}];
  const group={...original.checks[2],id:'extra',cases:[{file:'game/test/browser/arming.js',title:'picker'}]};
  const plan={...original,checks:[...original.checks,group],knownFailures};
  const out=project({plan});
  assert.equal(out.delegated.length,4);
  assert.deepEqual(restore(out.plan),plan);
  assert.deepEqual(out.plan.checks.at(-1),group);
  const replay={...out.plan,knownFailures:[...knownFailures,{id:'new',check:'extra',detail:'Additional observation.'}]};
  confirm(replay,project({plan:restore(replay)}),inventory);
  assert.throws(()=>restore({...out.plan,knownFailures:[]}));
  const rules=project({plan:{...plan,knownFailures:[{...knownFailures[0],check:'rules'}]}});
  assert.equal(rules.delegated.length,4);
  assert.deepEqual(rules.plan.checks[1],original.checks[1]);
  for(const patch of [{check:'diff'},{check:'unknown'},{probe:{}},{localCaseIds:['x']}])
    assert.deepEqual(project({plan:{...plan,knownFailures:[{...knownFailures[0],...patch}]}}).delegated,[]);
  assert.deepEqual(project({plan:{...plan,knownFailures:[{...knownFailures[0],check:original.checks[2].id}]}}).delegated,[]);
  group.cases[0].file=reviewed[0].file;
  const sameFile=project({plan});
  assert.equal(sameFile.delegated.length,2);
  assert(sameFile.delegated.every(row=>row.file!==reviewed[0].file));
});
