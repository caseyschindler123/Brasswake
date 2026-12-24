const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {spawnSync,execFileSync} = require('node:child_process');
const yaml = require('yaml');
const {alerts,watch} = require('./browser-alerts');
const {auditRange} = require('./browser-fixture-audit');
const {requirements,missingCoverage} = require('./world-expansion-preflight');
const script = require.resolve('./browser-feedback');
const id = 'a'.repeat(20)+'-'+'b'.repeat(20);
const job = 'phone-webkit-2';

test('early diagnostics identify an operation and failing line without leaking page data',()=>{
  const {diagnosis}=require('./browser-feedback');
  const {readDetail}=require('./browser-alerts');
  const detail=diagnosis({duration:15101,error:{message:'locator.click: Timeout 15000ms exceeded.\nsecret-value ::error::',
    stack:'at step (C:\\private\\game\\test\\browser\\flow.js:420:9)'}});
  assert.deepEqual(detail,{kind:'timeout',message:'locator.click - Timeout 15000ms exceeded',
    at:{file:'flow.js',line:420},durationMs:15101});
  const run={id:42,head_sha:'a'.repeat(40),run_attempt:2};
  const alert={profile:'phone-webkit',shard:'2',id};
  const item={id,source:run.head_sha,run:'42',attempt:'2',job,status:'failed',detail};
  assert.equal(readDetail(run,item,alert).line,420);
  for (const patch of [{source:'bad'},{job:'phone-webkit-1'},{attempt:'1'},{id:'bad'},
    {detail:{...detail,message:'::error::'}},{detail:{...detail,at:{file:'../x.js',line:2}}}])
    assert.throws(()=>readDetail(run,{...item,...patch},alert));
  const runtime=diagnosis({error:{message:"TypeError: Cannot read properties of null (reading 'private')"}});
  assert.equal(runtime.kind,'runtime');
  assert.doesNotMatch(runtime.message,/private/);
  assert.equal(diagnosis({error:{message:'expect(locator).toBeVisible()'}}).kind,'assertion');
});
test('a nested failed Playwright step supplies a redacted location when the top-level alert is unknown',()=>{
  const {diagnosis}=require('./browser-feedback');
  const detail = diagnosis({status:'failed',duration:32405,error:{message:'Error',location:{file:'/internal/runner.js',line:3}},
    steps:[{category:'test.step',steps:[
      {category:'expect',title:'expect.toBeLessThan secret-value ::error::',error:{message:'hidden account 123'},
        location:{file:'C:\\game\\test\\browser\\skill-system.js',line:530}}
    ]}]});
  assert.deepEqual(detail,{kind:'assertion',message:'toBeLessThan',at:{file:'skill-system.js',line:530},durationMs:32405});
  assert.equal(diagnosis({steps:[{category:'expect',title:'expect.toBe(40)'}]}).kind,'unknown');
  assert.equal(diagnosis({steps:[{error:{},title:'page.waitForSecretValue'}]}).message,'unknown');
  assert.equal(diagnosis({steps:[{category:'hook',title:'After Hooks',steps:[
    {error:{message:'Timeout 300ms exceeded'}}]}]}).kind,'unknown');
  assert.deepEqual(diagnosis({error:{message:'Error'},steps:[{error:{message:'locator.click: Timeout 5000ms exceeded.'},
    location:{file:'/private/unrelated.js',line:4}}]}),{kind:'timeout',message:'locator.click - Timeout 5000ms exceeded',durationMs:null});
});
const source = 'c'.repeat(40);

function workspace(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(),'bw-feedback-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true,maxRetries:5}));
  return cwd;
}

function fixture(t,code) {
  const cwd = workspace(t);
  const dir = path.join(cwd,'bw-browser-feedback');
  const output = path.join(cwd,'output');
  fs.mkdirSync(path.join(cwd,'test'));
  const reporter = require.resolve('./browser-execution-reporter');
  fs.writeFileSync(path.join(cwd,'test/ci-verify.js'),[
    "const fs = require('node:fs');",
    "require('node:assert/strict').deepEqual(process.argv.slice(2),['browser','"+job+"']);",
    "if (process.env.BW_BROWSER_INITIAL_VERIFIED !== 'true') throw Error('lost retry input');",
    "fs.appendFileSync('calls','once');",
    "const Reporter = require("+JSON.stringify(reporter)+");",
    "const report = new Reporter({file:'events'});",
    "const emit = (id,status) => report.onTestEnd({id,title:'title\\n::error::bad%0A',location:{file:'test/browser/x.js',line:2}},{status,retry:0,duration:10});",
    code
  ].join('\n'));
  function step(mode) {
    const result = spawnSync(process.execPath,[script,mode],{cwd,encoding:'utf8',timeout:20000,
      env:{...process.env,RUNNER_TEMP:cwd,GITHUB_OUTPUT:output,BW_VERIFY_JOB:job,
        BW_BROWSER_INITIAL_VERIFIED:'true',GITHUB_SHA:source,GITHUB_RUN_ID:'42',GITHUB_RUN_ATTEMPT:'2'}});
    assert.ifError(result.error);
    return result;
  }
  return {cwd,dir,output,step};
}

test('first alert precedes completion, next cases still run and the same failing process blocks release',t=>{
  const {cwd,dir,output,step} = fixture(t,[
    "emit('"+id+"','failed');",
    "const limit=Date.now()+15000;",
    "while (!fs.existsSync('continue') && Date.now()<limit) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,50);",
    "emit('"+'d'.repeat(20)+'-'+'e'.repeat(20)+"','timedOut');",
    "console.log('last case completed');process.exitCode=7;"
  ].join('\n'));
  const first = step('start');
  fs.writeFileSync(path.join(cwd,'continue'),'');
  const last = step('finish');
  assert.equal(first.status,0,first.stderr+first.stdout);
  assert.equal(last.status,7,last.stderr+last.stdout);
  assert.equal(fs.readFileSync(output,'utf8'),'failed_id='+id+'\n');
  const alert = JSON.parse(fs.readFileSync(path.join(dir,'first.json')));
  assert.equal(alert.id,id);
  assert.equal(alert.source,source);
  assert.equal(alert.attempt,'2');
  assert.equal(alert.job,job);
  assert.doesNotMatch(alert.title,/[\r\n%:]/);
  assert.match(first.stdout,/::error title=Browser failure::failed/);
  assert.doesNotMatch(first.stdout,/last case completed/);
  assert.match(last.stdout,/last case completed/);
  assert.equal((first.stdout+last.stdout).match(/::error title=/g).length,2);
  assert.equal(fs.readFileSync(path.join(cwd,'calls'),'utf8'),'once');
  assert.deepEqual(fs.readFileSync(path.join(cwd,'events'),'utf8').trim().split('\n')
    .map(row=>JSON.parse(row).status),['failed','timedOut']);
});

test('green case and authorized skip emit no alerts, a stale directory cannot start a second writer',t=>{
  const {output,step} = fixture(t,"emit('"+id+"','passed');emit('"+id+"','skipped');");
  assert.equal(step('start').status,0);
  assert.equal(step('finish').status,0);
  assert(!fs.existsSync(output));
  assert.notEqual(step('start').status,0);
});

test('missing terminal proof, interrupted verifier and startup failure cannot be reported as green',t=>{
  const {dir,step} = fixture(t,"process.exitCode=1;");
  assert.notEqual(step('finish').status,0);
  assert.equal(step('start').status,0);
  assert.equal(step('finish').status,1);
  fs.writeFileSync(path.join(dir,'exit.json'),JSON.stringify({signal:'SIGTERM',code:null}));
  assert.notEqual(step('finish').status,0);
});

test('artifact alerts are advisory and tied to the current run, source, attempt and inventory',()=>{
  const run={id:42,head_sha:source,path:'.github/workflows/verify.yml',run_attempt:2,status:'in_progress'};
  const report={revision:source,inventory:{'phone-webkit':[{id,file:'x.js',title:'case'}]}};
  const item={name:'bw-alert-2-'+job+'-'+id,workflow_run:run};
  const earlier={...item,name:item.name.replace('alert-2-','alert-1-')};
  const found=alerts(run,[earlier,item,{...item,expired:true},{name:'bw-check-core'}],report);
  assert.equal(found.provisional,true);
  assert.deepEqual(found.firstFailurePerShard.map(c=>c.title),['case']);
  assert.throws(()=>alerts(run,[item],{...report,revision:'b'.repeat(40)}));
  assert.throws(()=>alerts(run,[{...item,workflow_run:{...run,id:43}}],report));
  assert.throws(()=>alerts(run,[item],{...report,inventory:{'phone-webkit':[]}}));
});

test('read-only watch reports new alerts during a run, suppresses duplicates and stops on completion',async()=>{
  const running={status:'in_progress',firstFailurePerShard:[]};
  const failure={...running,firstFailurePerShard:[{id}]};
  const finished={...failure,status:'completed'};
  const states=[running,running,failure,failure,finished],seen=[];
  await watch(()=>states.shift(),value=>seen.push(value),async()=>{});
  assert.deepEqual(seen,[running,failure,finished]);
  assert.deepEqual(states,[]);
});

test('workflow keeps the final verifier required even if provisional upload fails',()=>{
  const workflow=yaml.parse(fs.readFileSync(path.join(__dirname,'../../.github/workflows/verify.yml'),'utf8'));
  const {steps}=workflow.jobs.browser;
  const start=steps.findIndex(s=>s.id==='browser_start');
  const [launch,alert,finish]=steps.slice(start,start+3);
  assert.equal(launch.run,'node test/browser-feedback.js start');
  assert.equal(finish.run,'node test/browser-feedback.js finish');
  assert.equal(finish.id,'browser_execution');
  assert.deepEqual(launch.env,finish.env);
  assert.equal(alert['continue-on-error'],true);
  assert.equal(alert.uses,steps.find(s=>s.with?.name?.startsWith('bw-check-')).uses);
  assert.equal(alert.if,"steps.browser_start.outputs.failed_id != ''");
  for(const step of [launch,finish]) {
    assert(!step['continue-on-error'] && !step.if);
  }
});

test('seasonal changes require related legacy journeys on every profile, unrelated content does not',t=>{
  const root=workspace(t);
  const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
  git('init','-q');
  const src=path.join(root,'game/src');
  fs.mkdirSync(src,{recursive:true});
  const commit=()=>{
    git('add','--all');
    git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','fixture');
    return git('rev-parse','HEAD');
  };
  fs.writeFileSync(path.join(src,'game.js'),'const unrelated = 1;');
  const base=commit();
  fs.writeFileSync(path.join(src,'game.js'),'const unrelated = 2;');
  const other=commit();
  assert.equal(auditRange(base,other,root).families.length,0);
  fs.writeFileSync(path.join(src,'game.js'),'seasonalFishing(); creditCombatHit(); WorldCalendar.tick();');
  fs.writeFileSync(path.join(src,'scene_b.js'),'const buoy = 1;');
  fs.writeFileSync(path.join(src,'scene_roof_weather.js'),'const snow = true;');
  const audit={...auditRange(other,commit(),root),contracts:[],verification:{selection:{files:[]}}};
  const needed=requirements(audit);
  const selected=needed.map(row=>({...row,title:row.titles[0],consumerSuites:[]}));
  for (const profile of ['desktop-chromium','phone-webkit','phone-chromium']) {
    const cases=selected.filter(row=>row.profile===profile);
    assert(cases.length>=14);
    for(const snippet of ['fishing, dungeon keys','same dungeon life','coastal skiffs','cave travel','estate roofs']){
      const item=cases.find(c=>c.title.includes(snippet));
      assert(item);
      assert(missingCoverage(audit,selected.filter(c=>c!==item)).some(line=>line.includes(snippet)));
    }
  }
  assert.deepEqual(missingCoverage(audit,selected),[]);
});

test('partial artifact counts stream known failures immediately and cannot finish a watch',async t=>{
  const {snapshot,journal}=require('./browser-alerts');
  const run={id:42,head_sha:source,path:'.github/workflows/verify.yml',run_attempt:2,status:'completed'};
  const report={revision:source,inventory:{'phone-webkit':[{id,file:'x.js',title:'example'}]}};
  const item={id:6,name:'bw-alert-2-phone-webkit-2-'+id,workflow_run:run};
  const file=path.join(workspace(t),'journal');
  const out=journal(file);
  try {
    const list=Array.from({length:100},(_,i)=>({name:'other',id:i+10}));
    const missing=snapshot(run,report,()=>({total_count:10,artifacts:[item,...list.slice(0,8)]}));
    const complete=snapshot(run,report,n=>({total_count:101,artifacts:n===1?list:[item]}));
    assert.equal(complete.firstFailurePerShard[0].id,id);
    const reads=[missing,complete];
    await watch(()=>reads.shift(),x=>out.write(x),async ms=>{
      assert.equal(ms,2000);
      const line=JSON.parse(fs.readFileSync(file,'utf8'));
      assert.equal(line.firstFailurePerShard[0].id,id);
      assert.equal(line.incomplete.listed,9);
    });
    assert.equal(fs.readFileSync(file,'utf8').trim().split('\n').length,2);
    assert.throws(()=>journal(file),/EEXIST/);
    await assert.rejects(watch(()=>missing,()=>{},async()=>{}),/still incomplete/);
    assert.throws(()=>snapshot(run,report,()=>({total_count:1,artifacts:[{...item,workflow_run:{...run,id:99}}]})));
  } finally {out.close();}
});
