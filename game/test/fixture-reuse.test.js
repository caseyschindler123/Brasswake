const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const test = require('node:test');
const { admitFixtureReuse, verifyFixtureReuse } = require('./fixture-reuse');
const { PROFILES } = require('./scope-policy');
const { ALL_SUITES } = require('./ui-suites');
const approved = require('./browser-approved-skips.json');

const repo = 'caseyschindler123/Brasswake';
const source = char => char.repeat(40);
const digest = value => createHash('sha256').update(value).digest('hex');
const id = n => '2'.repeat(20) + '-' + n.toString(16).padStart(20,'0');
const json = value => Buffer.from(JSON.stringify(value,null,2)+'\n');
const fixture = 'game/test/browser/live-combat.js';
const helper = 'game/test/browser/intro-helper.js';
const title = 'An imported character restores the same defeated opponent';
const witness = 'Load replaces the active character state';
const parentSha = source('a'), childSha = source('b'), liveSha = source('c'), noopSha = source('d');
const harnessSha = source('f');
const aggregate = input => verifyFixtureReuse(input,{trustedHarness:harnessSha});
const header = "const {test,expect}=require('@playwright/test');\n";
const original = header + "test('" + title + "',async ({page})=>{\n" +
  "  test.setTimeout(90000);\n  await page.locator('#old-load').click();\n  expect(await page.title()).toEqual('Roost');\n});\n";
const actualAction = "await page.locator('#load').click();";
const noopAction = "await page.locator('#close').click();";
const after = original.replace("await page.locator('#old-load').click();",
  actualAction+"\n  await require('./intro-helper').waitForSavedCharacter(page);\n  expect(await page.title(), '"+witness+"').toBe('Loaded Roost');");
const noOp = after.replace(actualAction,noopAction);
const helperSource = "const {expect}=require('@playwright/test');\nasync function waitForSavedCharacter(page){expect(await page.title()).toBe('Roost');}\nmodule.exports={waitForSavedCharacter};\n";
const edit = (before,after) => ({ path:fixture,status:'M',oldMode:'100644',newMode:'100644',before,after });

function tree(code){
  const files=new Map([[fixture,code],[helper,helperSource],['game/test/browser/venues.js',header+"test('A neighboring test',()=>{});\n"]]);
  return { code:files,paths:new Set(files.keys()) };
}
function admission(){
  const git={ parent:parentSha,successor:childSha,parents:[parentSha],changes:[edit(original,after)],
    beforeTree:tree(original),afterTree:tree(after) };
  const review={ parent:parentSha,successor:childSha,file:fixture,beforeSha256:digest(original),afterSha256:digest(after),
    title,reviewer:'independent fixture reviewer',reference:'fixture-review-1',rationale:'The native Load replaces active saved state.',
    assertionsPreserved:true,timeoutsAndSkipsPreserved:true,effectsConfinedToTest:true,
    helper:{module:'./intro-helper',symbol:'waitForSavedCharacter',closure:[{path:helper,sha256:digest(helperSource)}],
      reason:'Existing helper has no module-time effect.'},
    negative:{ source:noopSha,profile:'phone-webkit',caseId:id(101),caseIds:[id(101),id(201)],
      beforeAction:actualAction,noOpAction:noopAction,
      afterSha256:digest(noOp),witness } };
  return {git,review};
}
function changeGiven(input, newSource){
  input.git.changes[0].after=newSource;
  input.git.afterTree.code.set(fixture,newSource);
  input.review.afterSha256=digest(newSource);
}
function inventory(){
  return Object.fromEntries(PROFILES.map((profile,i)=>[profile,[
    { id:id(100+i), file:fixture,title,skipped:false },
    { id:id(200+i), file:fixture,title:'A second owning suite case',skipped:false },
    ...Array.from({length:5},(_,n)=>({ id:id(1000+100*i+n),file:'game/test/browser/venues.js',title:'Independent '+n,skipped:false })),
    ...approved[profile].map((known,j)=>({id:known,file:'game/test/browser/venues.js',title:'Approved '+j,skipped:true})),
  ]]));
}
const art = (value,run,name) => ({ id:String(value),name,digest:digest(String(value)),run:run.id,
  attempt:run.attempt,source:run.source,harness:run.harness });
const job = (value,run,conclusion='success') => ({ id:String(value),attempt:run.attempt,status:'completed',conclusion });
function makeRun(isParent){
  const revision=isParent?parentSha:childSha;
  return { id:isParent?'101':'102', attempt:'1', latestAttempt:'1',source:revision,repository:repo,event:'push',status:'completed',
    harness:isParent?revision:harnessSha,
    conclusion:isParent?'failure':'success',
    ref:isParent?'refs/heads/codex/verify/full/pair':'refs/heads/codex/reuse/pair',
    workflow:isParent?'.github/workflows/verify.yml':'.github/workflows/fixture-reuse.yml' };
}
function makePackage(run,selectionSha,seed) {
  const html=Buffer.from('<html></html>');
  const script=Buffer.from('void 0;');
  const swiper=Buffer.from('self.onfetch=()=>{};');
  const worker= { path:'service-worker.js',bytes:swiper.length,sha256:digest(swiper),type:'file' };
  const manifestFiles=[{ url:'index.html',bytes:html.length,sha256:digest(html) },
    { url:'vendor/game-'+digest(script)+'.js',bytes:script.length,sha256:digest(script) }];
  const bytes=manifestFiles.reduce((sum,item)=>sum+item.bytes,0);
  const version=digest('model version');
  const manifest=json({ version,bytes,files:manifestFiles });
  const release=json({ commit:run.source,htmlSha256:digest(html) });
  const identity={ commit:run.source,htmlSha256:digest(html),version,manifestSha256:digest(manifest),
    workerSha256:digest(swiper),entries:manifestFiles.length,bytes };
  const archiveSha256=digest('archive '+run.source);
  const files=manifestFiles.map(({url,...sizes})=>({path:url,...sizes,type:'file'}));
  files.push(worker,...[['release.json',release],['offline-manifest.json',manifest]].map(([path,data])=>
    ({path,bytes:data.length,sha256:digest(data),type:'file'})));
  return { artifact:art(seed,run,'verified-game-package'),archiveSha256,release,manifest,files,
    receipt:json({package:identity,run:run.id,planSha256:selectionSha,archiveSha256}) };
}
function runEvidence(isParent, expected) {
  const run=makeRun(isParent);
  const seed=isParent?2000:3000;
  const selectedBase=isParent?liveSha:parentSha;
  const selection=json({schema:1,source:run.source,run:run.id,ref:run.ref,
    ...(isParent?{}:{harness:run.harness}),
    purpose:isParent?'final':'fixture-reuse',rollback:false,base:selectedBase,publishedBase:liveSha,
    plan:{candidate:run.source,base:selectedBase,tier:isParent?'full':'focused',
      ui:true,release:false,live:false,profiles:PROFILES.slice(),suites:isParent?ALL_SUITES:['live-combat'],
      core:true,coreGroups:isParent?['all']:['protocol']} });
  const planSha256=digest(selection);
  const pack=makePackage(run,planSha256,seed+1);
  const packageIdentity=JSON.parse(pack.receipt).package;
  const jobBytes=(key,fail,browser)=>json({schema:1,key,commit:run.source,run:run.id,attempt:run.attempt,
    result:fail?'failed':'passed',planSha256,packageSha256:digest(JSON.stringify(packageIdentity)),archiveSha256:pack.archiveSha256,
    ...(browser?{browser}:{})});
  const browser=PROFILES.flatMap((profile,j)=>{
    const selected=expected[profile].filter(item=>isParent||item.file===fixture);
    const shards=isParent?4:2;
    return Array.from({length:shards},(_,i)=>{
      const local=selected.filter((_,index)=>index%shards===i);
      const failed=local.filter(item=>isParent&&profile==='phone-webkit'&&item.title===title).map(item=>item.id);
      const skipped=local.filter(item=>item.skipped).map(item=>item.id);
      const receipt={schema:1,project:profile,shard:(i+1)+'/'+shards,expected:local.map(item=>item.id),
        registered:true,status:failed.length?'failed':'passed',errors:0,failed,skipped,
        passed:local.filter(item=>!item.skipped&&!failed.includes(item.id)).map(item=>item.id),
        missing:[],unexpected:[],duplicates:[],retried:[],...(i===0?{inventory:selected.map(item=>item.id)}:{})};
      const origin=seed+20+j*4+i;
      return {...job(origin,run,failed.length?'failure':'success'),profile,shard:receipt.shard,
        artifact:art(origin,run,'bw-check-'+profile+'-'+(i+1)),bytes:jobBytes(profile+'-'+(i+1),failed.length,receipt)};
    });
  });
  return {run,scope:{artifact:art(seed,run,'bw-selection'),bytes:selection},package:pack,parentSource:parentSha,
    discovery:{source:run.source,profiles:structuredClone(expected)},jobs:{
      scope:job(seed,run),package:job(seed+1,run),core:{...job(seed+2,run),artifact:art(seed+2,run,'bw-check-core'),bytes:jobBytes('core',false)},browser}};
}
function negativeProof(child){
  const profile='phone-webkit';
  const caseId=id(101);
  const neighbor=id(201);
  const run={repository:repo,id:'103',attempt:'1',latestAttempt:'1',source:noopSha,harness:noopSha,event:'push',status:'completed',
    conclusion:'failure',workflow:'.github/workflows/browser-check.yml',ref:'refs/heads/codex/check/'+profile+'/'+caseId+'/'+neighbor};
  const artifact={...JSON.parse(child.package.receipt).package,commit:noopSha};
  return {git:{ source:noopSha,parents:[childSha],changes:[edit(after,noOp)] },run,job:job(4000,run,'failure'),
    artifact:art(4000,run,'exact-browser-diagnostic'),
    source:json({schemaVersion:1,purpose:'exact-case-diagnostic',source:noopSha,harness:noopSha,ref:run.ref,profile,ids:[caseId,neighbor],artifact}),
    result:json({status:'failed',profile,release:{commit:noopSha,htmlSha256:artifact.htmlSha256},selected:[{id:caseId},{id:neighbor}]}),
    report:json({errors:[],suites:[{file:'live-combat.js',specs:[{id:caseId,file:'live-combat.js',title,tests:[
      {projectName:profile,results:[{status:'failed',retry:0,errors:[{message:'Error: '+witness}]}]},
    ]},{id:neighbor,file:'live-combat.js',title:'A second owning suite case',tests:[
      {projectName:profile,results:[{status:'passed',retry:0}]},
    ]}]}]}) };
}
function complete(){
  const expected=inventory();
  const parent=runEvidence(true,expected);
  const successor=runEvidence(false,expected);
  return {...admission(),liveBaseline:liveSha,parent,successor,negative:negativeProof(successor)};
}
function replaceJSON(object,key,callback){
  const content=JSON.parse(object[key]);
  callback(content);
  object[key]=json(content);
}

function comparisonSample(){
  const input=complete();
  const { successor, liveBaseline } = input;
  delete input.successor;
  const run={id:successor.run.id,attempt:successor.run.attempt,source:childSha,harness:harnessSha,
    ref:'refs/heads/codex/test-repair-compare/101/1/'+parentSha+'/'+childSha};
  const suiteInventory=Object.fromEntries(PROFILES.map(profile=>[profile,successor.discovery.profiles[profile]
    .filter(item=>item.file===fixture || item.title==='Independent 0')]));
  const selectionBytes=json({parent:parentSha,successor:childSha,harness:harnessSha, run:run.id,attempt:run.attempt,
    ref:run.ref,suite:'live-combat',suiteInventorySha256:digest(JSON.stringify(suiteInventory)),baseline:liveBaseline});
  const kept=JSON.parse(successor.package.receipt);
  kept.planSha256=digest(selectionBytes);
  const resultFor=profile=>{
    const cases=suiteInventory[profile];
    return {
      receipt:json({status:'passed', profile, release:{commit:childSha,htmlSha256:kept.package.htmlSha256},
        selected:cases.map(item=>({id:item.id}))}),
      report:json({errors:[],suites:[{file:'live-combat.js',specs:cases.map(item=>({
        id:item.id,file:item.file.slice('game/test/browser/'.length),title:item.title,tests:[{projectName:profile,results:[
          {retry:0,status:item.skipped?'skipped':'passed'},
        ]}],
      }))}]}),
    };
  };
  input.comparison={parentSource:parentSha,run,selectionBytes,suiteInventory,package:{...successor.package,receipt:json(kept)},
    discovery:successor.discovery,results:Object.fromEntries(PROFILES.map(profile=>[profile,resultFor(profile)]))};
  return input;
}

test('only independently attributed parent producers can span the setup rerun',()=>{
  const input=comparisonSample();
  const {run,jobs,scope,package:pack}=input.parent;
  run.attempt=run.latestAttempt='2';
  const red=jobs.browser.find(job=>job.conclusion==='failure');
  red.attempt=red.artifact.attempt='2';
  replaceJSON(red,'bytes',value=>value.attempt='2');
  const origins={};
  for(const [job,ref=job.artifact] of [[jobs.scope,scope.artifact],[jobs.package,pack.artifact],
    [jobs.core],...jobs.browser.map(job=>[job])])
    origins[ref.name]={job:job.id,artifact:ref.id,attempt:job.attempt};
  const recovery={recoveredJob:red.id,origins};
  const trusted={trustedHarness:harnessSha,recovery};
  const proof=verifyFixtureReuse(input,trusted);
  assert.equal(proof.originalFailures[0].origin.attempt,'2');
  assert(proof.cases.some(item=>item.origin.source===parentSha && item.origin.attempt==='1'));
  assert.throws(()=>verifyFixtureReuse(input,{trustedHarness:harnessSha}));
  origins['bw-selection'].job='9876';
  assert.throws(()=>verifyFixtureReuse(input,trusted),/producer/);
  origins['bw-selection'].job=jobs.scope.id;
  replaceJSON(red,'bytes',value=>value.attempt='1');
  assert.throws(()=>verifyFixtureReuse(input,trusted),/receipt is mismatched/);
});

test('comparison transport verifies one actual successor replay per profile and the trusted no-op',()=>{
  const input=comparisonSample();
  const verified=verifyFixtureReuse(input,{trustedHarness:harnessSha});
  assert.equal(verified.purpose,'reviewed-fixture-comparison');
  assert.equal(verified.control.source,noopSha);
  assert.equal(verified.cases.filter(item=>item.origin.source===childSha).length,9);
  const original=input.comparison.results['phone-webkit'].report;
  replaceJSON(input.comparison.results['phone-webkit'],'report',report=>report.suites[0].specs[0].tests[0].results[0].retry++);
  assert.throws(()=>verifyFixtureReuse(input,{trustedHarness:harnessSha}),/omitted or retried/);
  input.comparison.results['phone-webkit'].report=original;
  replaceJSON(input.negative,'report',report=>{report.suites[0].specs[0].tests[0].results[0].errors=[];});
  assert.throws(()=>verifyFixtureReuse(input,{trustedHarness:harnessSha}),/reason other than the reviewed witness/);
});

test('admission limits changes to one reviewed case and verifies an exact pure helper closure',()=>{
  const input=admission();
  const proof=admitFixtureReuse(input);
  assert.equal(proof.file,fixture);
  assert.equal(proof.title,title);
  assert.equal(proof.helper.symbol,'waitForSavedCharacter');
  const topLevel=admission();
  const alternate=after.replace("require('./intro-helper').waitForSavedCharacter(page)","waitForSavedCharacter(page)")
    .replace(header,header+"const {waitForSavedCharacter}=require('./intro-helper');\n");
  changeGiven(topLevel,alternate);
  assert.equal(admitFixtureReuse(topLevel).helper.symbol,'waitForSavedCharacter');
  const simple=admission();
  changeGiven(simple,after.replace("  await require('./intro-helper').waitForSavedCharacter(page);\n",''));
  delete simple.review.helper;
  assert.equal(admitFixtureReuse(simple).helper,undefined);
});

test('a claimed Tallyport pair cannot admit an unpinned body or an unrelated witness',()=>{
  const input=admission();
  input.git.parent=input.review.parent=input.git.parents[0]='68ebabd7dd56a49d1a3daab581af3fa5404d147a';
  input.git.successor=input.review.successor='f974a9d89902d4f5bd0942bf18ae722b67167db9';
  assert.throws(()=>admitFixtureReuse(input),/reviewed joystick/);
});

test('admission rejects additional files, non-leaves, bad ancestry and unreviewed semantics',()=>{
  for (const change of [
    p=>{p.git.parents.push(source('e'));},
    p=>{p.git.parents[0]=source('e');},
    p=>{p.git.changes.push({...p.git.changes[0],path:'game/test/browser-shard-timings.json'});},
    p=>{p.git.changes[0].path='game/test/browser/flow.js';},
    p=>{p.git.changes[0].path='.github/workflows/verify.yml';},
    p=>{p.git.changes[0].path='game/src/game.js';},
    p=>{p.git.changes[0].oldMode='120000';},
    p=>{delete p.review.assertionsPreserved;},
    p=>{delete p.review.helper;},
    p=>{p.review.afterSha256=digest('different bytes');},
    p=>{p.git.afterTree.code.set(helper,'globalThis.debug = 1;\n'+helperSource);},
    p=>{p.git.afterTree.code.set('game/test/browser/venues.js',"require('./live-combat');\n");},
  ]) {
    const input=admission(); change(input);
    assert.throws(()=>admitFixtureReuse(input));
  }
  const effect=admission();
  const unsafe='globalThis.eagerEffect();\n'+helperSource;
  for (const graph of [effect.git.beforeTree,effect.git.afterTree]) graph.code.set(helper,unsafe);
  effect.review.helper.closure[0].sha256=digest(unsafe);
  assert.throws(()=>admitFixtureReuse(effect),/top-level helper effect/);
  const invokedEffect=admission();
  const impure=helperSource.replace('expect(await','process.env.CI = "false"; expect(await');
  for (const graph of [invokedEffect.git.beforeTree,invokedEffect.git.afterTree]) graph.code.set(helper,impure);
  invokedEffect.review.helper.closure[0].sha256=digest(impure);
  assert.throws(()=>admitFixtureReuse(invokedEffect),/Unknown executable effect in reviewed helper/);
});
test('admission rejects weakened original assertions, altered timeouts and registration',()=>{
  for(const [prior,next] of [
    ["toEqual('Roost')","not.toEqual('Roost')"],
    ["expect(await page.title()).toEqual('Roost');",''],
    ['test.setTimeout(90000)','test.setTimeout(120000)'],
    ['test.setTimeout(90000)','test.skip(true)'],
    ["test('"+title+"'", "test('A different test'"],
    [header,header+'let globalOnly=1;\n'],
  ]){
    const input=admission();
    changeGiven(input,after.replace(prior,next));
    assert.throws(()=>admitFixtureReuse(input));
  }
});
test('admission rejects branch and exit changes, newly rebound controls, and effects outside the local page',()=>{
  const needle = "expect(await page.title()).toEqual('Roost');";
  const invalid = [
    `if (false) { ${needle} }`,
    `false && (${needle.slice(0,-1)});`,
    `try { ${needle} } catch {}`,
    `return; ${needle}`,
    `throw Error('bypass'); ${needle}`,
    `const expect = () => ({ toEqual(){} }); ${needle}`,
    `expect = later; ${needle}`,
    `const process = 1; process.env.BW_SHARD = '1/1'; ${needle}`,
    `process.env.BW_SHARD = '1/1'; ${needle}`,
    `delete globalThis.expect; ${needle}`,
    `Object.defineProperty(page,'title',{value:async()=> 'Roost'}); ${needle}`,
    `await import('node:fs'); ${needle}`,
    `await fetch('https://example.invalid'); ${needle}`,
    `await page.request.get('https://example.invalid'); ${needle}`,
    `await page.evaluate(() => fetch('https://example.invalid')); ${needle}`,
    `await page.evaluate(() => __bw.S = {}); ${needle}`,
  ];
  for (const replacement of invalid) {
    const input=admission();
    changeGiven(input,after.replace(needle,replacement));
    assert.throws(()=>admitFixtureReuse(input),undefined,replacement);
  }
});

test('aggregate preserves original failures and per-case parent/successor provenance',()=>{
  const result=aggregate(complete());
  assert.equal(result.purpose,'fixture-only-evidence-reuse');
  assert.equal(result.originalFailures.length,1);
  assert.equal(result.originalFailures[0].origin.source,parentSha);
  assert.equal(result.control.source,noopSha);
  assert.deepEqual(result.control.passingNeighbors,[id(201)]);
  assert.equal(result.successor.harness,harnessSha);
  assert.equal(result.parent.harness,parentSha);
  assert.equal(result.cases.filter(t=>t.origin.source===childSha).length,6);
  assert(result.cases.some(t=>t.origin.source===parentSha&&t.status==='skipped'));
  assert(result.cases.some(t=>t.id===id(101)&&t.origin.source===childSha&&t.status==='passed'));
  assert(result.cases.every(t=>t.status==='passed'||t.status==='skipped'));
});
test('aggregate rejects missing or stale receipts, failures, inventory drift, owner omissions and moved live',()=>{
  for(const mutate of [
    p=>{p.parent.jobs.browser.pop();},
    p=>{p.parent.jobs.browser[0].conclusion='cancelled';},
    p=>{p.parent.run.latestAttempt='2';},
    p=>{p.parent.jobs.browser[0].artifact.source=childSha;},
    p=>{p.parent.jobs.browser[0].attempt='2';},
    p=>{p.successor.jobs.browser.pop();},
    p=>{p.successor.jobs.core.conclusion='skipped';},
    p=>{p.successor.run.harness=source('e');},
    p=>{p.successor.jobs.browser[0].artifact.harness=childSha;},
    p=>{p.successor.discovery.profiles['desktop-chromium'][0].title='A changed case';},
    p=>{p.successor.discovery.profiles['desktop-chromium'].find(t=>t.skipped).skipped=false;},
    p=>{replaceJSON(p.parent.jobs.browser[0],'bytes',v=>{v.browser.missing=[v.browser.passed[0]];});},
    p=>{replaceJSON(p.successor.jobs.browser[0],'bytes',v=>{v.browser.skipped=v.browser.passed.splice(0,1);});},
    p=>{replaceJSON(p.successor.scope,'bytes',v=>{v.plan.suites.push('smoke');});},
    p=>{p.liveBaseline=source('e');},
    p=>{p.successor.parentSource=source('e');},
  ]) {
    const input=complete(); mutate(input);
    assert.throws(()=>aggregate(input));
  }
});
test('aggregate rejects altered or undocumented production bytes and unsafe paths',()=>{
  for(const mutate of [
    p=>{p.successor.package.files.find(f=>f.path==='service-worker.js').sha256=digest('new worker');},
    p=>{p.successor.package.files[0].type='symlink';},
    p=>{p.successor.package.files[0].path='../index.html';},
    p=>{p.successor.package.files.push({...p.successor.package.files[0],path:'debug.js'});},
    p=>{replaceJSON(p.successor.package,'release',v=>{v.htmlSha256=digest('new html');});},
    p=>{replaceJSON(p.successor.package,'release',v=>{v.extra=true;});},
    p=>{p.successor.package.archiveSha256=digest('moved archive');},
  ]) {
    const input=complete(); mutate(input);
    assert.throws(()=>aggregate(input));
  }
  const input=complete();
  const changed=input.successor.package;
  const worker=changed.files.find(f=>f.path==='service-worker.js');
  worker.sha256=digest('authenticated different worker');
  replaceJSON(changed,'receipt',v=>{v.package.workerSha256=worker.sha256;});
  assert.throws(()=>aggregate(input),/Production bytes differ/);
});
test('a passing no-op, unrelated failure or changed witness blocks reuse',()=>{
  for(const mutate of [
    p=>{delete p.negative;},
    p=>{p.negative.run.conclusion='success';},
    p=>{replaceJSON(p.negative,'result',v=>{v.status='passed';});},
    p=>{replaceJSON(p.negative,'report',v=>{v.suites[0].specs[0].tests[0].results[0].status='timedOut';});},
    p=>{replaceJSON(p.negative,'report',v=>{v.suites[0].specs[0].tests[0].results[0].errors[0].message='An unrelated page error';});},
    p=>{replaceJSON(p.negative,'report',v=>{v.suites[0].specs[1].tests[0].results[0].status='failed';});},
    p=>{p.negative.git.parents=[parentSha];},
    p=>{p.negative.git.changes[0].after=noOp.replace(witness,'Different assertion');},
    p=>{replaceJSON(p.negative,'source',v=>{v.artifact.workerSha256=digest('different worker');});},
  ]) {
    const input=complete(); mutate(input);
    assert.throws(()=>aggregate(input));
  }
});
