'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {select,key,filterCases}=require('./everyday');
const {aggregate,exercised}=require('./nightly-neighbours');
const {recommend}=require('./deployment-policy');
const {selectedMatrix}=require('./ci-verify');
const {validSelection}=require('./ui-suites');
const sample=require('./everyday-sample.json');
const config=require('./everyday-config.json');
const plan=(name,options={})=>select({files:[name],impactVersion:1,systems:[],reasons:[],release:false,live:false},
  {patch:'+ function perform() {}',...options});
const cases=sample.map((c,i)=>({...c,id:String(i)}));
const source='1'.repeat(40);
test('recorded save, Ledger and fishing incidents survive stale or high-fanout observations',()=>{
  const map=require('./everyday-neighbours.json');
  const owners=[
    ['game/src/game.js',['shared-sql-progression.js','skill-system.js','offline.js']],
    ['game/src/world_calendar.js',['farm.js','level-progression.js']],
    ['game/src/world_weather.js',['level-progression.js']],
    ['game/src/profession_inventory.js',['level-progression.js']],
    ['game/src/fishing_cast.js',['farm.js','skill-system.js']]
  ];
  for (const [file,expected] of owners) {
    const keys=map.misses[file];
    for(const owner of expected) assert(keys.some(id=>id.startsWith(owner+'\n')));
    const shared={...map,files:{[file]:Array.from({length:config.sharedLimit+1},(_,i)=>String(i))}};
    const result=plan(file,{map:shared,current:false});
    assert.equal(result.tier,'focused');
    assert(result.everyday.broad);
    for(const key of keys) assert(result.everyday.neighbours.includes(key));
    assert.throws(()=>filterCases([],result.everyday),/Unknown owning test/);
  }
});
test('a nightly workflow change needs both actual protocol and workflow tests in combined evidence',()=>{
  const {requireWorkflowTests}=require('./deployment-preflight');
  const files=['.github/workflows/pages.yml'];
  const checks=['protocol','workflow'].map(f=>({type:'node-test',required:true,files:['game/test/'+f+'.test.js']}));
  requireWorkflowTests(files,checks);
  requireWorkflowTests(['game/src/menu.js'],[]);
  assert.throws(()=>requireWorkflowTests(files,checks.slice(1)),/protocol/);
  assert.throws(()=>requireWorkflowTests(files,[checks[0],{...checks[1],required:false}]),/workflow/);
});
test('nightly repair exception binds live, known run, attempt and durable witness',()=>{
  const {matchingRepair}=require('./everyday');
  const file='game/src/casino.js';
  const repair={source,run:24,attempt:1,witnesses:[key(cases[0])]};
  const proposal=select({base:source,files:[file,'game/test/everyday-neighbours.json'],reasons:[]},{
    patch:'+ function cards() {}',map:{version:1,source,files:{},misses:{[file]:repair.witnesses},repair}});
  const health={commit:source,healthy:false,publication:{run:23},failedRun:24,failedAttempt:1};
  assert(matchingRepair(proposal,health));
  for (const override of [{commit:'x'},{failedAttempt:2},{failedRun:23},{publication:null}])
    assert(!matchingRepair(proposal,{...health,...override}));
  assert(!matchingRepair({...proposal,files:[file]},health));
  assert(!matchingRepair({...proposal,everyday:{...proposal.everyday,neighbours:[]}},health));
});
test('nightly work defers to a release and rejects a superseded checkout',()=>{
  const {available}=require('./local-nightly');
  assert.equal(available({live:source,source,active:'reserved'}),'deferred-release');
  assert.equal(available({live:source,source,dirty:'modified'}),'superseded');
  assert.equal(available({live:'other',source}),'superseded');
  assert.equal(available({live:source,source}),'ready');
});
test('everyday retains SQL, saves, all three profiles, entire owner files, neighbours and reviewed consumers',()=>{
  const file='game/src/casino.js';
  const witness={file:'mounts.js',title:'other interaction',id:'horse'};
  const rule=plan(file,{current:true,owners:['game/test/browser/venues.js'],
    map:{version:1,source,files:{[file]:[key(witness)]},misses:{}}});
  assert.equal(recommend(rule).path,'Everyday');
  assert(validSelection(rule));
  assert.equal(selectedMatrix(rule).length,12);
  assert.deepEqual(rule.coreGroups,['all']);
  const input=[...cases,witness,{file:'venues.js',title:'also needed',id:'second'}];
  const selected=filterCases(input,rule.everyday);
  for (const stem of [...config.always,'venues','playability','settlements'])
    assert(selected.some(c=>c.file===stem+'.js'));
  assert(selected.includes(witness));
  assert(selected.some(c=>c.id==='second'));
  assert.throws(()=>filterCases(cases,rule.everyday),/Missing/);
  assert.throws(()=>filterCases(input,rule.everyday,['horse']),/skipped/);
});
test('full review for save or identity owners, sensitive code, ambiguous diffs and public mode',()=>{
  for (const file of ['regional_save.js','character_identity.js','character_worlds.js','menu_session_host.js'])
    assert.equal(plan('game/src/'+file).tier,'full');
  for (const patch of ['+ localStorage.setItem(k,v)','- function migrateSave() {}','+ saveVersion: 7',
    '+ CharacterIdentity.load()', '+ function save() {}','','Binary files changed'])
    assert.equal(plan('game/src/game.js',{patch}).tier,'full',patch);
  assert.equal(plan('game/src/a.css',{policy:{...config,mode:'public'}}).tier,'full');
});
test('fallback sample guards unknown paths, high fan-out and stale maps while retaining explicit misses',()=>{
  const file='game/src/casino.js';
  const missed={file:'farm.js',title:'protect this miss',id:'miss'};
  for (const p of [plan('game/src/unfamiliar.css'),plan(file),
    plan(file,{current:true,map:{version:1,files:{[file]:Array(121).fill('huge')},misses:{[file]:[key(missed)]}}})]){
    assert(p.everyday.broad);
    assert.equal(filterCases([...cases,missed],p.everyday).length,cases.length+Number(p.everyday.neighbours.includes(key(missed))));
    assert.throws(()=>filterCases(cases.slice(1),p.everyday));
    assert.throws(()=>filterCases([...cases,cases[0]],p.everyday));
  }
});
test('coverage ignores uncalled functions and keeps exact source, test identities and existing misses',()=>{
  const fn=(startOffset,endOffset,count)=>({ranges:[{startOffset,endOffset,count}]});
  const files=exercised([fn(0,300,1),fn(0,100,1),fn(3,20,1),fn(120,130,0)],
    [{file:'game/src/a.js',start:0,end:100},{file:'game/src/b.js',start:100,end:200}]);
  assert.deepEqual(files,['game/src/a.js']);
  const inventory={},rows=[],misses={'game/src/a.js':['query-feedback.js\nmissing witness']};
  for(const profile of ['phone-chromium','phone-webkit','desktop-chromium']){
    const item={...cases[0],id:profile};
    inventory[profile]=[item];
    rows.push({...item,source,profile,files});
  }
  const build=r=>aggregate(r,source,inventory,{version:1,misses});
  assert.deepEqual(build(rows).files[files[0]],[key(cases[0])]);
  assert.deepEqual(build(rows).misses,misses);
  const skip={file:'first-day.js',title:'cargo guidance keeps each control clear · desktop',id:'desktop-only',approvedSkip:true};
  inventory['phone-chromium'].push(skip);
  const excluded={...skip,source,profile:'phone-chromium',files:[]};
  assert.deepEqual(build([...rows,excluded]),build(rows));
  for(const invalid of [[...rows,excluded,excluded],[...rows,{...excluded,files}],
    [...rows,{...excluded,profile:'desktop-chromium'}],[...rows,{...excluded,title:'different'}],
    [...rows.slice(1),excluded]]) assert.throws(()=>build(invalid));
  for (const invalid of [rows.slice(1),[...rows,rows[0]],rows.map(c=>({...c,source:'b'.repeat(40)})),
    rows.map(c=>({...c,files:[]})),rows.map(c=>({...c,title:'other'}))]) assert.throws(()=>build(invalid));
});
