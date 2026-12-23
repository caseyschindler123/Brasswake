const assert = require('node:assert/strict');
const test = require('node:test');
const { baselineHealth, finalCoverage } = require('./baseline-health');

const live = 'a'.repeat(40);
const main = 'b'.repeat(40);
const repo = { full_name:'caseyschindler123/Brasswake' };
const time = minute => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString();
const flows = {
  'publish-approved.yml':{ id:15, path:'.github/workflows/publish-approved.yml', state:'active' },
  'pages.yml':{ id:11, path:'.github/workflows/pages.yml', state:'active' },
};

function run(id, minute, event, conclusion = 'success', attempt = 1) {
  const flow = event === 'workflow_dispatch' ? flows['publish-approved.yml'] : flows['pages.yml'];
  return { id, run_attempt:attempt, workflow_id:flow.id, path:flow.path, event, status:'completed', conclusion,
    head_sha:event === 'schedule' ? main : live, head_branch:'main', head_repository:repo, repository:repo,
    created_at:time(minute), run_started_at:time(minute), updated_at:time(minute + 2) };
}
function job(run, name, step, conclusion = 'success') {
  return { id:10000 + run.id, name, head_sha:run.head_sha, run_id:run.id, run_attempt:run.run_attempt,
    status:'completed', conclusion, steps:[{ name:step, status:'completed', conclusion, completed_at:run.updated_at }] };
}
function fixture() {
  const publication = run(101, 10, 'workflow_dispatch');
  const history = [publication];
  const jobs = new Map([[101, [job(publication, 'deploy', 'Verify public identity and actual game behavior')]]]);
  const prior = new Map();
  const calls = [];
  async function read(endpoint) {
    calls.push(endpoint);
    const url = new URL(endpoint, 'https://example.test');
    const parts = url.pathname.split('/');
    if (parts[2] === 'workflows' && parts.length === 4) return flows[parts[3]];
    if (parts[4] === 'runs') {
      assert.equal(url.searchParams.get('branch'), 'main');
      const event = url.searchParams.get('event');
      if (event === 'schedule') assert(url.searchParams.get('created')?.startsWith('>='));
      else assert.equal(url.searchParams.get('head_sha'), live);
      const list = history.filter(run => run.event === event);
      return { total_count:list.length, workflow_runs:list };
    }
    assert.equal(parts[4], 'attempts');
    if (parts[6] === 'jobs') {
      const list = jobs.get(Number(parts[3])) || [];
      return { total_count:list.length, jobs:list };
    }
    return prior.get(parts[3] + '/' + parts[5]);
  }
  function nightly(id, minute, conclusion, recorded, attempt) {
    const item = run(id, minute, 'schedule', conclusion, attempt);
    history.push(item);
    if (recorded) jobs.set(id, [job(item, 'Record verified nightly for ' + recorded,
      'Record the last fully verified playable release')]);
    return item;
  }
  return { publication, history, jobs, prior, calls, read, nightly, check:() => baselineHealth(live, read) };
}
test('only automatic final coverage consults published health and escalates on an unresolved failure', async () => {
  const f = fixture();
  const check = () => f.check();
  for (const [base, diagnostic, full, expected] of [[live,true,false,false], [live,false,true,true], [null,false,false,true]])
    assert.deepEqual(await finalCoverage(base, diagnostic, full, check), { full:expected, health:null });
  assert.equal(f.calls.length, 0);
  assert.equal((await finalCoverage(live, false, false, check)).full, false);
  f.nightly(202, 30, 'failure');
  assert.equal((await finalCoverage(live, false, false, check)).full, true);
});
test('an approved minor publication with a successful hosted step is an accepted base without a full tag', async () => {
  const f = fixture();
  const result = await f.check();
  assert.equal(result.healthy, true);
  assert.deepEqual(result.publication, { workflow:15, run:101, attempt:1, job:10101, at:time(12) });
  assert.equal(result.commit, live);
  assert.equal(f.calls.length, 5);
});
test('marker alone, deployment without hosted acceptance, unavailable metadata or an incomplete history require full', async () => {
  const f = fixture();
  f.jobs.get(101)[0].steps[0].conclusion = 'skipped';
  assert.equal((await f.check()).healthy, false);
  f.history.length = 0;
  assert.equal((await f.check()).healthy, false);
  assert.equal((await baselineHealth(live, async () => { throw Error('503'); })).healthy, false);
  const good = fixture();
  const bad = endpoint => endpoint.includes('event=schedule') ? { total_count:1, workflow_runs:[] } : good.read(endpoint);
  assert.equal((await baselineHealth(live, bad)).healthy, false);
});
test('accepted metadata must bind repo, SHA, branch, workflow, run and attempt', async () => {
  for (const patch of [{ head_sha:main }, { head_branch:'release' }, { repository:{ full_name:'elsewhere/game' } },
    { path:'.github/workflows/other.yml' }, { workflow_id:454 }]) {
    const f = fixture();
    Object.assign(f.publication, patch);
    assert.equal((await f.check()).healthy, false);
  }
  for (const patch of [{ run_id:202 }, { run_attempt:2 }, { head_sha:main }]) {
    const f = fixture();
    Object.assign(f.jobs.get(101)[0], patch);
    assert.equal((await f.check()).healthy, false);
  }
});
test('failed and canceled nightlies block selective publication even after a superseded success', async () => {
  for (const conclusion of ['failure', 'cancelled', 'timed_out']) {
    const f = fixture();
    f.nightly(202, 25, conclusion);
    f.nightly(203, 40, 'success', main);
    assert.equal((await f.check()).failedRun, 202);
    f.nightly(204, 50, 'success'); // hosted check skipped after a new Pages deployment
    assert.equal((await f.check()).healthy, false);
    f.nightly(205, 55, 'success', live);
    const result = await f.check();
    assert.equal(result.healthy, true);
    assert.equal(result.recovery.run, 205);
    f.nightly(206, 59, 'failure');
    assert.equal((await f.check()).healthy, false);
  }
});
test('a green rerun cannot hide its failed attempt when actual nightly hosted work was superseded', async () => {
  const f = fixture();
  f.nightly(202, 45, 'success', main, 2);
  f.prior.set('202/1', run(202, 25, 'schedule', 'failure'));
  assert.equal((await f.check()).failedRun, 202);
  f.jobs.get(202)[0].name = 'Record verified nightly for ' + live;
  assert.equal((await f.check()).healthy, true);
});
test('a completed full publication can supersede earlier failures and re-enable routine selection', async () => {
  const f = fixture();
  f.nightly(202, 3, 'failure');
  assert.equal((await f.check()).healthy, true);
  // An older legacy receipt proves a full hosted acceptance only when the playable-recording step passed.
  f.history.shift();
  const legacy = run(301, 20, 'push');
  f.history.push(legacy);
  f.jobs.set(301, [job(legacy, 'deploy', 'Verify deployed commit and relevant game behavior')]);
  assert.equal((await f.check()).healthy, false);
  f.jobs.get(301).push(job(legacy, 'record-verified', 'Record the last fully verified playable release'));
  assert.equal((await f.check()).publication.run, 301);
});

test('only a complete superseded scheduled attempt yields a witness list, never a healthy baseline',async()=>{
  const {verifyNightly}=require('./superseded-nightly');
  const {PROFILES}=require('./scope-policy');
  const scheduled=run(201,5,'schedule','failure');
  scheduled.updated_at=time(15);
  const publication={run:101,at:time(12)};
  const row=(name,conclusion='success',step='ok')=>job(scheduled,name,step,conclusion);
  const jobs=[row('scope'),row('core'),row('build','failure','Require scope, core and every selected browser profile')];
  for(const p of PROFILES) for(let i=1;i<=4;i++) jobs.push(row('browser ('+p+', '+i+')'));
  jobs[0].completed_at=time(6);
  jobs[3]=row(jobs[3].name,'failure','Verify every selected suite in this profile');
  jobs.forEach((j,i)=>j.id=i+1);
  const logs={1:'"base": "'+main+'"',4:'Running 3 tests using 1 worker\n1) ['+PROFILES[0]+
    '] › test/browser/farm.js:10:1 › rare report \n1 failed\n1 skipped\n1 passed (10s)'};
  const check=(change=()=>{})=>{
    const x=structuredClone({scheduled,jobs,logs});change(x);
    return verifyNightly(x.scheduled,publication,live,()=>({jobs:x.jobs,total_count:x.jobs.length}),
      id=>x.logs[id],(a,b)=>a===main&&b===live);
  };
  const result=await check();
  assert.deepEqual(result.failures,[{job:4,profile:PROFILES[0],witness:'farm.js\nrare report'}]);
  for(const change of [x=>x.scheduled.run_attempt++,x=>x.scheduled.run_started_at=time(14),
    x=>x.logs[1]='"base": "'+live+'"',x=>x.logs[1]+='\n'+x.logs[1],x=>x.logs[4]='',
    x=>x.logs[4]=x.logs[4].replace('3 tests','4 tests'),x=>x.jobs.pop(),x=>x.jobs[0].run_id++,
    x=>x.jobs[1].conclusion='failure',x=>x.jobs[3].steps[0].name='Install dependencies',
    x=>x.jobs[3].run_attempt++,x=>x.jobs[3].status='in_progress',x=>x.jobs[3].id=x.jobs[4].id,
    x=>x.jobs[2].steps[0].name='build package']) await assert.rejects(check(change));
});

test('publication and local plans require every reviewed witness on the same verified live version',()=>{
  const {matches,checkLocal}=require('./superseded-nightly');
  const {checkBaseline}=require('./approved-publication');
  const {select}=require('./everyday');
  const f='game/src/game.js',witness='farm.js\nrare report',extra='learning.js\nswitch';
  const superseded={source:main,live,publication:101,run:201,attempt:1,failures:[{job:4,profile:'phone-webkit',witness}]};
  const map={version:1,files:{},misses:{[f]:[witness,extra]},superseded,additional:[extra]};
  const health={healthy:false,commit:live,failedRun:201,failedAttempt:1,publication:{run:101},superseded};
  const plan=select({base:live,files:[f],reasons:[]},{patch:'+ function draw(){}',map});
  assert.equal(matches(plan,health),true);
  const receipt={publishedBase:live,plan};
  checkBaseline(receipt,health,structuredClone(health));
  const inventory={},selected=[];
  for(const profile of plan.profiles){
    inventory[profile]=[witness,extra].map((k,i)=>({file:'game/test/browser/'+k.split('\n')[0],
      title:k.split('\n')[1],id:profile+i,profile}));
    selected.push(...inventory[profile]);
  }
  checkLocal(plan,inventory,selected);
  assert.throws(()=>checkLocal(plan,inventory,selected.slice(1)));
  assert.throws(()=>checkLocal(plan,inventory,selected.slice(0,-1)));
  selected[0].approvedSkip=true;
  assert.throws(()=>checkLocal(plan,inventory,selected));
  for(const change of [h=>h.failedRun++,h=>h.failedAttempt++,h=>h.commit=main,
    h=>h.publication.run++,h=>h.superseded.source=live,h=>h.superseded.failures.pop(),
    h=>h.superseded.failures[0].profile='other',h=>delete h.superseded]){
    const other=structuredClone(health);change(other);
    assert.equal(matches(plan,other),false);
    assert.throws(()=>checkBaseline(receipt,health,other));
    assert.throws(()=>checkBaseline(receipt,other,health));
  }
  plan.everyday.neighbours=[];
  assert.equal(matches(plan,health),false);
  assert.equal(select({base:live,files:['game/src/character_worlds.js'],reasons:[]},{map}).tier,'full');
});
