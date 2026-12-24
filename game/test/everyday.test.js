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
test('the music sample names the current full soundtrack decode test',()=>{
  const witnesses=sample.filter(c=>c.file==='music.js' && c.title.endsWith('music files decode with valid loops and audible finite samples'));
  assert.equal(witnesses.length,1);
  const source=require('node:fs').readFileSync(require.resolve('./browser/music'),'utf8');
  assert(source.includes("test('"+witnesses[0].title+"',"),'Update the audio selector when the soundtrack inventory changes.');
});

test('only the reviewed music URL edit can keep its unchanged audio loader context',()=>{
  const file='game/src/audio.js';
  const patch=`diff --git a/game/src/audio.js b/game/src/audio.js
--- a/game/src/audio.js
+++ b/game/src/audio.js
@@ -322,11 +735,11 @@ const Sound = (() => {
       if (!old) break;
       order.splice(order.indexOf(old), 1); delete buf[old];
     }
   }
   function musicBytes(id, signal) {
-    return fetch('art/mu/' + id + (MUSIC[id].loop === false ? '.wav' : '.mp3'), { signal, cache: 'no-cache' })
+    return fetch('art/mu/' + id + (isCue(id) ? '.wav' : '.mp3'), { signal, cache: 'no-cache' })
       .then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); });
   }
   function load(id) {
     const controller = new AbortController(), timeout = setTimeout(() => controller.abort(), 8000);
     const request = pending = { id, controller }; musicLoads.set(id,request);
`;
  const rule=plan(file,{patch});
  assert.equal(recommend(rule).path,'Everyday');
  assert(rule.reasons.some(s=>s.includes('unchanged music loader')));
  assert.deepEqual(rule.coreGroups,['all']);
  assert.equal(rule.profiles.length,3);
  for (const owner of [...config.always,'music','sound']) assert(rule.everyday.owners.includes(owner+'.js'));
  const full=(body,name=file)=>assert.equal(recommend(plan(name,{patch:body})).path,'Comprehensive');
  full(patch.replaceAll(file,'game/src/game.js'),'game/src/game.js');
  full(patch.replace('isCue(id)','isCue(other)'));
  full(patch.replace('musicLoads.set','requests.set'));
  full(patch.replace('   function load(id)', '+  function load(id)'));
  full(patch.replace('   function load(id)', '-  function load(id)'));
  full(patch.replace('   function load(id)', '   function load(slot)'));
  full(patch.replace('   function musicBytes','   function fetchBytes'));
  for (const edit of ['function load(id) {','function save() {','localStorage.clear();',
    'migrateSave(v);','CharacterIdentity.resolve(a);','A.world=2;','currentSlot=1;']) {
    full(patch+'@@ -900,1 +900,1 @@\n-old();\n+'+edit);
  }
  const storage='game/src/storage.js';
  assert.equal(select({files:[file,storage],reasons:[]},{patch}).tier,'full');
  assert.equal(plan(file,{patch,policy:{...config,mode:'public'}}).tier,'full');
});

test('only unchanged read operands may stay focused across a rendering or calendar edit',()=>{
  const game='game/src/game.js', field='game/src/character_field.js', scene='game/src/scene_b.js';
  const h=(file,body)=>'diff --git a/'+file+' b/'+file+'\n--- a/'+file+'\n+++ b/'+file+'\n@@ -1,5 +1,5 @@\n'+body;
  const check=(file,body)=>plan(file,{patch:h(file,body)});
  const guard='!openingPresentation() && !loadError && !calendarSuspended && !calendarExplicitPause &&';
  const calendar='-  '+guard+'\n+  '+guard+' !paused &&';
  const swim='-    const look=CharacterIdentity.resolve(a),dir=headings[d],name=t<2.2?\'swim\':\'rescue\';\n+    const look=CharacterIdentity.resolve(a),dir=headings[d];';
  const mount='actorImage=CharacterField.mount(CharacterIdentity.resolve(host.app()),breed,pictureFacing,moving)||baseImage;';
  const ride='-  '+mount+'\n+  '+mount.replace('.mount(','.riding(');
  for(const [file,body] of [[game,calendar],[game,'-  draw(1);\n+  draw(2);\n   function save() {\n     if (loadError) return false;'],
    [game,'   if(staleDevice())return;\n-  draw(1);\n+  draw(2);'],[field,swim],[scene,ride]]){
    const rule=check(file,body);
    assert.equal(recommend(rule).path,'Everyday',body);
    assert(rule.reasons.some(s=>s.includes('read-only')),body);
    assert.equal(rule.profiles.length,3);
    for(const owner of config.always)assert(rule.everyday.owners.includes(owner+'.js'));
  }
  for(const [file,body] of [[game,calendar.replace('!paused','loadError = false')],
    [game,calendar.replace('!loadError','loadError')],[game,calendar.replace('!paused &&','!paused ||')],
    [game,'   function save() {\n     if (loadError) return false;\n-  keep();\n+  clear();'],
    [game,'-  if(staleDevice())return;\n+  draw();'],[game,'   if(staleDevice())return;\n+  A.cur=2;'],
    [game,calendar+'\n+  localStorage.clear()'],[game,calendar+'\n+  staleDevice = other;'],
    [field,swim.replace('resolve(a),dir=headings[d];','resolve(b),dir=headings[d];')],
    [field,swim+'\n+  look.uid="replacement";'],[field,swim+'\n+  CharacterIdentity.reset();'],
    [field,swim.split('\n')[1]],[scene,ride.replace('riding(CharacterIdentity.resolve(host.app())','riding(CharacterIdentity.resolve(other)')],
    [scene,ride+'\n+  selectedSlot=1;'],[scene,ride+'\n+  CharacterIdentity.resolve(host.app()).uid=1;'],
    [game,swim],[game,'   const db=localStorage;\n+  db.clear()']])
    assert.equal(check(file,body).tier,'full',body);
  assert.equal(plan(game,{patch:h(game,calendar)+'\n'+h(scene,ride+'\n+  saveVersion++')}).tier,'full');
});
test('full review for save or identity owners, sensitive code, ambiguous diffs and public mode',()=>{
  for (const file of ['regional_save.js','character_identity.js','character_worlds.js','menu_session_host.js'])
    assert.equal(plan('game/src/'+file).tier,'full');
  for (const patch of ['+ localStorage.setItem(k,v)','- function migrateSave() {}','+ saveVersion: 7',
    '+ CharacterIdentity.load()', '+ function save() {}','','Binary files changed'])
    assert.equal(plan('game/src/game.js',{patch}).tier,'full',patch);
  assert.equal(plan('game/src/a.css',{policy:{...config,mode:'public'}}).tier,'full');
});
test('Everyday recovery repeats the prior plan and all failed IDs from every full shard on their original profiles',()=>{
  const {checkLocal,checkBrowserHistory,requireReadOnlyDelta}=require('./everyday-transition');
  const {inventoryDigest}=require('./deployment-policy');
  const {parallelBinding}=require('./verification-receipt');
  const hash=value=>require('node:crypto').createHash('sha256').update(value).digest('hex');
  const parent={live:'a'.repeat(40),candidate:'b'.repeat(40),mode:'quick'};
  const rule=plan('game/src/game.js',{patch:'diff --git a/game/src/game.js b/game/src/game.js\n@@ -1,2 +1,2 @@\n   if(staleDevice())return;\n-  draw(1);\n+  draw(2);'});
  const report={summary:recommend(rule),selection:rule,automatic:recommend(rule),repairRoute:{action:'selected-review'},
    base:parent.live,inventory:{},selected:[]};
  const run={id:123,head_sha:parent.candidate,run_attempt:1,status:'completed',conclusion:'failure'};
  const selection={source:parent.candidate,base:parent.live,run:'123',fullShards:4,plan:{tier:'full'}};
  const checks={},inventory={},priorChecks=[];
  for(const project of rule.profiles){
    const ids=[1,2,3,4].map(i=>hash(project+i).slice(0,20)+'-'+hash('case'+i).slice(0,20));
    inventory[project]=ids;
    report.inventory[project]=ids.map((id,n)=>({id,file:'game/test/browser/field.js',title:'case '+n,profile:project}));
    report.selected.push(...report.inventory[project]);
    priorChecks.push({type:'browser',required:true,profile:project,cases:[{file:'game/test/browser/field.js',title:'case 0'}]});
    for(const [n,id] of ids.entries()){
      const key=project+'-'+(n+1),fail=n===2;
      checks[key]={schema:1,key,commit:parent.candidate,run:'123',attempt:'1',
        planSha256:hash(JSON.stringify(selection,null,2)+'\n'),archiveSha256:hash('archive'),packageSha256:hash('package'),
        result:fail?'failed':'passed',browser:{schema:1,project,shard:(n+1)+'/4',expected:[id],
          ...(n===0?{inventory:ids}:{}),passed:fail?[]:[id],skipped:[],failed:fail?[id]:[],
          missing:[],unexpected:[],duplicates:[],retried:[],errors:0,registered:true,status:fail?'failed':'passed'}};
    }
  }
  const localPlan={kind:'combined',base:parent.live,revision:parent.candidate,checks:priorChecks};
  const local={revision:parent.candidate,base:parent.live,plan:localPlan,workers:4,selectionDigest:'scope',
    inputs:{plan:hash(JSON.stringify(localPlan)),package:'package',inventory:'inventory',selectionDigest:'scope'}};
  parent.review={coverage:{path:'Comprehensive',inventoryDigest:inventoryDigest(inventory)},pending:parallelBinding(local)};
  checkLocal(parent,local,report);
  const verify=(e=checks,r=report,b=parent,a=run)=>checkBrowserHistory(b,a,selection,e,r);
  assert.equal(verify().length,3);

  // A locally selective reservation that GitHub escalated must reconcile
  // every shard against complete discovery, not just the reserved subset.
  const recovered=structuredClone(report);
  recovered.fullInventoryDigest=parent.review.coverage.inventoryDigest;
  recovered.selection.base=parent.live;
  recovered.selection.everyday.superseded={live:parent.live,publication:90,run:91,attempt:1};
  recovered.selection.everyday.escalation={run:run.id,source:parent.candidate,core:['parity.test.js']};
  const reserved=structuredClone(parent);
  reserved.review.coverage={path:'Everyday',inventoryDigest:hash('smaller')};
  reserved.review.transfer={version:1};
  const remote={...selection,full:true,plan:{...rule,tier:'full',severity:'major',everyday:undefined},
    baselineHealth:{healthy:false,commit:parent.live,publication:{run:90},failedRun:91,failedAttempt:1}};
  remote.route=recommend(remote.plan);
  const artifacts=structuredClone(checks);
  const job=(name,conclusion='success')=>({name,conclusion,status:'completed',head_sha:parent.candidate,
    run_id:run.id,run_attempt:1});
  const jobs=[job('scope'),job('package'),job('core')];
  for(const check of Object.values(artifacts)){
    check.planSha256=hash(JSON.stringify(remote,null,2)+'\n');
    const b=check.browser;
    jobs.push(job('verify browser ('+b.project+', '+b.shard+')',check.result==='failed'?'failure':'success'));
  }
  const verifyEscalation=(r=recovered,j=jobs)=>checkBrowserHistory(reserved,run,remote,artifacts,r,j);
  assert.equal(verifyEscalation().length,3);
  assert.throws(()=>verifyEscalation(recovered,jobs.slice(1)));
  assert.throws(()=>verifyEscalation(recovered,jobs.concat(jobs[0])));
  const wrong=structuredClone(jobs);wrong[3].conclusion='failure';
  assert.throws(()=>verifyEscalation(recovered,wrong));
  for(const change of [r=>r.fullInventoryDigest='other',r=>r.selection.everyday.superseded.run++,
    r=>r.selection.everyday.escalation.source='other',r=>r.selected.length=0]){
    const copy=structuredClone(recovered);change(copy);assert.throws(()=>verifyEscalation(copy));
  }
  const key=rule.profiles[0]+'-3';
  for(const change of [
    c=>delete c[key],c=>c[key].commit='wrong',c=>c[key].attempt='2',c=>c[key].planSha256='stale',
    c=>c[key].browser.errors++,c=>c[key].browser.failed=[],c=>c[key].browser.shard='2/4',
    c=>c[key].archiveSha256=hash('other'),c=>c[key].browser.missing.push(c[key].browser.failed[0])]){
    const e=structuredClone(checks);change(e);assert.throws(()=>verify(e));
  }
  const bad=structuredClone(report);
  bad.selected=bad.selected.filter(c=>c.profile!==rule.profiles[0]);
  assert.throws(()=>verify(checks,bad));assert.throws(()=>checkLocal(parent,local,bad));
  assert.throws(()=>verify(checks,report,parent,{...run,status:'in_progress'}));
  assert.throws(()=>checkLocal({...parent,mode:'full'},local,report));
  assert.throws(()=>checkLocal(parent,{...local,workers:2},report));
  assert.throws(()=>requireReadOnlyDelta(['game/src/game.js'],'+localStorage.setItem(k,v)'));
  for(const update of [r=>r.inventory[rule.profiles[0]][2].approvedSkip=true,
    r=>r.inventory[rule.profiles[0]].splice(2,1),r=>r.selection.coreGroups=[],
    r=>r.automatic.path='Comprehensive',r=>r.repairRoute.action='compare-first']){
    const copy=structuredClone(report);update(copy);assert.throws(()=>verify(checks,copy));
  }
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

test('audio paths keep the full sound and music files without guessing features from asset names',()=>{
  for(const f of ['game/art/fx/s_ambient_market.wav','game/art/fx/s_ambient_cave.wav',
    'game/art/mu/m_cards.mp3','arttools/music/history/soundtrack-before-seasonal-2026-12-22.json']){
    const rule=plan(f);
    assert.deepEqual(rule.everyday.owners,[...config.always,'sound','music'].map(n=>n+'.js').sort());
    assert(rule.everyday.broad);
  }
  assert(plan('game/src/casino.js').everyday.owners.includes('venues.js'));
  assert(!plan('game/test/core-inventory.js').everyday.owners.includes('equipment.js'));
  assert(plan('game/src/unknown_module.js').everyday.broad);
  for(const sources of [undefined,[]])
    assert.equal(plan('game/src/audio.js',{policy:{...config,sources}}).tier,'full');
});

test('shared owners follow both revisions, never words from other files or adjacent context',()=>{
  const file='game/src/game.js', audio='game/src/audio.js';
  const diff=(f,body)=>'diff --git a/'+f+' b/'+f+'\n@@ -2 +2 @@\n'+body+'\n';
  const patch=diff(file,'-    play();\n+    playCue();')+diff(audio,'+    play("dungeon_market_map");');
  const read=(side,name)=>{
    assert.equal(name,file);
    return side==='base'?'  function resolveF() {\n    play();\n  }':'  function soundUp() {\n    playCue();\n  }';
  };
  const item=select({files:[file,audio],reasons:[]},{read,patch});
  for(const owner of ['live-combat.js','music.js','sound.js','worlds.js']) assert(item.everyday.owners.includes(owner));
  for(const owner of ['cartography.js','venues.js','dungeons.js']) assert(!item.everyday.owners.includes(owner));
  assert.equal(plan(file,{patch:patch+diff(audio,'+    localStorage.clear();'),read}).tier,'full');
  const unknown=plan(file,{patch,read:()=> '  function unseen() {\n    play();\n  }',
    current:true,map:{version:1,files:{[file]:['sound.js\nobserved']},misses:{}}});
  assert(unknown.everyday.broad);
  assert(unknown.everyday.neighbours.includes('sound.js\nobserved'));
});

test('fixture consumers, all profiles, observed cases and historical failures survive owner selection',()=>{
  const file='game/src/scene_b.js',recorded=require('./everyday-neighbours.json').misses[file];
  const result=plan(file,{owners:['game/test/browser/first-day.js'],map:{version:1,files:{[file]:['other.js\ncase']},misses:{[file]:recorded}}});
  assert.deepEqual(result.coreGroups,['all']);
  assert.equal(result.profiles.length,3);
  assert(result.everyday.owners.includes('first-day.js'));
  assert(result.everyday.neighbours.includes('other.js\ncase'));
  for(const phrase of ['Tallyport harbor cargo','dungeon components 8','Odalys','estate blueprint'])
    assert(result.everyday.neighbours.some(k=>k.includes(phrase)),phrase);
});

test('movement changes retain the gameplay files for each contact and stance',()=>{
  for(const [file,required] of [
    ['mountain_terrain',['mountain-contact','world-travel']],
    ['character_field',['movement-sprites','mounts','npc-appearance','painted-release']],
    ['boat_routes',['movement-water','riverboat-fishing']],
    ['scene_b',['mountain-contact','movement-water','movement-sprites']]
  ]){
    const result=plan('game/src/'+file+'.js');
    for(const stem of required)assert(result.everyday.owners.includes(stem+'.js'),file+' needs '+stem);
  }
});

test('nightly 158784289973 remains a required witness for each affected file',()=>{
  const map=require('./everyday-neighbours.json');
  const witness="cartography.js\ncartography · eight real shops have reachable keepers and road signs read their approaches";
  for (const file of ["game/src/scene_b.js","game/src/scene_cartography.js","game/src/world_atlas.js"]) {
    assert.equal(map.misses[file].filter(id=>id===witness).length,1);
    const result=plan(file,{map,current:false});
    assert(result.everyday.broad && result.everyday.neighbours.includes(witness));
  }
});

test('nightly 158784290275 remains a required witness for each affected file',()=>{
  const map=require('./everyday-neighbours.json');
  const witness="deletion.js\ndeletion · backing up keeps both character confirmations valid and stale hot data cannot undo deletion";
  for (const file of ["game/src/game.js","game/src/menu_session.js","game/src/deletion_rules.js"]) {
    assert.equal(map.misses[file].filter(id=>id===witness).length,1);
    const result=plan(file,{map,current:false});
    assert(result.everyday.broad && result.everyday.neighbours.includes(witness));
  }
});
