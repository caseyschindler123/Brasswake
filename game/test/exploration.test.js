'use strict';
const assert=require('node:assert/strict');
const {test,before}=require('node:test');
const fs=require('node:fs'),path=require('node:path');
const Reporter=require('./browser-cost');
const {breakdown,summarize}=Reporter;
const {actions,init}=require('./exploration/rules');
const {checkPlans,plans,play,reduce,search,policies}=require('./exploration/search');
const {explore,reproduce}=require('./exploration/run');
const {compare}=require('./exploration/trial');
const {probe}=require('./exploration/device');
const {entries}=require('./core-inventory');
const id='1'.repeat(20)+'-'+'2'.repeat(20);
const source='c'.repeat(40);
const step=(title,start,duration,category='pw:api',steps=[])=>({title,startTime:new Date(start),duration,category,steps});
before(init);

test('nested, overlapping and interrupted steps consume each millisecond once',()=>{
  const t=breakdown({startTime:new Date(10),duration:100,steps:[
    step('Before Hooks',0,30,'hook',[step('page.goto',15,12)]),
    step('page.goto',30,30),step('page.waitForFunction',45,30),
    step('toBeVisible',75,5,'expect'),step('After Hooks',100,50,'hook')]});
  assert.deepEqual(t,{setup:20,navigation:30,restore:0,readiness:0,wait:15,assertion:5,input:0,capture:0,teardown:10,other:20});
});
test('reporter never emits input values and summarizer refuses mixed or duplicate attempts',t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bw-cost-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const reporter=new Reporter(),item={id,parent:{project:()=>({name:'phone-webkit',outputDir:dir})}};
  reporter.onBegin({}, {allTests:()=>[item]});
  reporter.onTestEnd(item,{startTime:new Date(0),duration:14,retry:0,status:'failed',
    steps:[step('Fill SECRET',0,5),step('Navigate to PRIVATE',5,2),step('Wait for selector',7,7)]});
  reporter.onEnd();
  const raw=fs.readFileSync(path.join(dir,'browser-cost.json'),'utf8');
  assert(!raw.includes('SECRET'));
  const report=JSON.parse(raw);
  const total=summarize([report]).totals['phone-webkit'];
  assert.equal(total.ms,14);
  assert.equal(total.phases.input,5);
  assert.equal(total.phases.navigation,2);
  assert.equal(total.phases.wait,7);
  assert.equal(total.passed,0);
  assert.throws(()=>summarize([report,report]),/duplicate/);
  assert.throws(()=>summarize([report,{...report,attempt:'other'}]),/mixed/);
  assert.throws(()=>summarize([{...report,incomplete:true}]),/Incomplete/);
  report.rows[0].ms++;
  assert.throws(()=>summarize([report]),/accounting/);
});
test('unregistered goals, arbitrary actions and unbounded sequences are rejected',()=>{
  checkPlans(plans);
  for(const bad of [{...plans,extra:[]},{...plans,time:[['window.eval()']]},
    {...plans,ownership:[Array(25).fill('write')]},{...plans,battle:[]}]){
    assert.throws(()=>checkPlans(bad));
  }
  assert.throws(()=>play('constructor',1,['write']));
  assert.throws(()=>play('time',-1,['day']));
});
test('scripts, seeded agents and proposed sequences agree with independent checks and replay exactly',async()=>{
  const probe=await explore({seed:13,episodes:8});
  assert.equal(probe.incomplete,0,JSON.stringify(probe.rows.filter(x=>x.incomplete)));
  assert.deepEqual(probe.findings,[]);
  assert.equal(probe.rows.length,policies.length*Object.keys(actions).length);
  for(const row of probe.rows){
    const {ms,...expected}=row;
    assert.deepEqual(search({domain:row.domain,policy:row.policy,seed:13,episodes:8}),expected);
  }
  const capped=await explore({seed:13,episodes:1,limit:0});
  assert.equal(capped.incomplete,probe.rows.length);
});
test('faults and clean twins stay isolated, missed schedules remain visible',()=>{
  const r=compare('calibration',8,13);
  assert.equal(r.result.length,16);
  assert(r.result.every(x=>!x.clean.finding && !x.clean.incomplete && !x.changed.incomplete));
  assert(r.result.some(x=>x.outcome==='missed'));
  for(const row of r.result.filter(x=>x.policy==='proposal')){
    assert.equal(row.outcome,'detected');
    assert(row.changed.minimal.length<=row.changed.path.length);
    assert(!play(row.changed.domain,row.changed.seed,row.changed.minimal).finding);
  }
});
test('minimization preserves the precise failed invariant and cannot validate another source',()=>{
  const altered=name=>({...require('../src/'+name),charge:()=>true});
  const r=play('economy',4,['sow','quote','reload','winter','sell'],altered);
  assert.equal(r.finding,'reviewed-price');
  const minimal=reduce('economy',4,r,altered);
  assert.deepEqual(minimal,['quote','winter','sell']);
  const report={schema:1,kind:'explore',source,rows:[{domain:'economy',seed:4,minimal,finding:r.finding}]};
  assert.throws(()=>reproduce(report,0,'0'.repeat(40)),/Wrong revision/);
  assert.throws(()=>reproduce(report,0,source),/Divergence remains open/);
});
test('device boundary runs actual code in isolated memory, with clean and stale controls',()=>{
  const rows=probe(fs.readFileSync(path.join(__dirname,'../src/game.js'),'utf8'));
  assert.deepEqual(rows.map(r=>r.mode),['control','deleted','unreadable','during-backup']);
  assert(rows[0].correct && rows[1].correct);
  assert.throws(()=>probe(''),/boundary/);
});
test('scheduled and local exploration preserve independent core and browser work',()=>{
  const pages=require('yaml').parse(fs.readFileSync(path.join(__dirname,'../../.github/workflows/pages.yml'),'utf8'));
  const steps=pages.jobs.core.steps;
  const explore=steps.find(s=>s.run?.includes('exploration/run.js'));
  assert.match(explore.if,/event_name == 'schedule'.*hashFiles/);
  assert.equal(explore.env.BW_SOURCE,'$'+'{{ needs.scope.outputs.candidate }}');
  assert.equal(explore['timeout-minutes'],3);
  assert(steps.some(s=>s.if?.includes('always()') && s.with?.path?.includes('/exploration.json')));
  assert(steps.some(s=>s.run?.includes('test/verify.js')));
  const local=fs.readFileSync(path.join(__dirname,'local-nightly.js'),'utf8');
  assert(local.includes("work.push(['exploration'") && local.includes("const ready=await check()"));
  assert(entries.some(([,args])=>args.includes('test/exploration.test.js')));
});

test('a solid wall blocks a sustained push while the lane remains usable in all four directions',()=>{
  const motion=require('../src/movement');
  const omitRock=()=>({...motion,advanceOnFoot:(hero,x,y,d)=>
    motion.advanceOnFoot(hero,x,y,d,()=>false)});
  const freeze=()=>({...motion,advanceOnFoot:()=>0});
  for(let seed=0;seed<4;seed++){
    const route=plans.movement[0];
    assert.ifError(play('movement',seed,route).finding);
    assert.equal(play('movement',seed,route,omitRock).finding,'lane-displacement');
    assert.equal(play('movement',seed,['slide'],freeze).finding,'lane-displacement');
  }
});
