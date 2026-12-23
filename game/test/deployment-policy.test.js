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
