'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const YAML = require('yaml');
const {launch,invocation,checkLock,version,image,config} = require('./browser-runtime');

const {runProfile,probeProfile}=require('./browser-runtime');
const workspace = '/home/runner/work/repo/repo';
const out = workspace+'/work/branch-verification';
const alert = '/home/runner/work/_temp/bw-browser-feedback';
function settings(engine='webkit') {
  return {env:{CI:'true',GITHUB_ACTIONS:'true',GITHUB_WORKSPACE:workspace,GITHUB_RUN_ID:'124',
    GITHUB_RUN_ATTEMPT:'1',GITHUB_SHA:'a'.repeat(40),RUNNER_TEMP:'/home/runner/work/_temp',
    BW_BROWSER_ENGINE:engine,BW_UI_WORKERS:'1',BW_VERIFY_JOB:'phone-'+engine+'-1',
    BW_UI_SESSION_PROFILE:'',BW_UI_SUITES:'["smoke"]',BW_SCENES:'[]',BW_SCENE_PROFILES:'[]',
    BW_EVERYDAY:'{"sample":true}',BW_BROWSER_RETRY_INPUT:out+'/browser-initial/result.json',
    BW_ALERT_DIR:alert,GITHUB_TOKEN:'do-not-copy',GITHUB_OUTPUT:'/private/output',GH_TOKEN:'do-not-copy'},
  uid:1001,gid:118,node:'/opt/hostedtoolcache/node/24.16.0/x64/bin/node',cwd:workspace+'/game',workspace};
}
const shard = project=>['test/browser-shard.js',project,'1/4','--receipt',out+'/browser-execution.json'];
function fixture(...responses) {
  const calls = [];
  const docker = (args,timeout)=>{
    calls.push({args,timeout});
    return responses.shift() || {status:0,stdout:args[0]==='image'?config+'\n':''};
  };
  return {calls,docker,commands:()=>calls.map(c=>c.args[0])};
}

test('the official image, host Node and all locked Playwright packages must agree',()=>{
  const lock = require('../package-lock.json');
  const installed = name=>require('../node_modules/'+name+'/package.json').version;
  const node = fs.readFileSync(path.resolve(__dirname,'../../.node-version'),'utf8').trim();
  checkLock(lock,installed,process.versions.node,node);
  assert.match(image,/^mcr\.microsoft\.com\/playwright@sha256:[a-f0-9]{64}$/);
  assert.match(config,/^sha256:[a-f0-9]{64}$/);
  assert.throws(()=>checkLock(lock,installed,'26.0.0',node));
  for (const name of ['playwright','playwright-core','@playwright/test']) {
    const other=structuredClone(lock);
    other.packages['node_modules/'+name].version='0.0.0';
    assert.throws(()=>checkLock(other,installed,node,node));
    assert.throws(()=>checkLock(lock,n=>n===name?'0.0.0':version,node,node));
  }
});

test('green setup downloads once and probes the requested engine without any game test',()=>{
  for (const engine of ['chromium','webkit']) {
    const f=fixture();
    launch(['prepare'],settings(engine),f.docker);
    assert.deepEqual(f.commands(),['pull','image','run']);
    assert.deepEqual(f.calls[2].args.slice(-6),[image,'node','test/browser-runtime.js','probe',engine,process.versions.node]);
    assert(f.calls.every(c=>c.args.includes(image)));
    assert(!JSON.stringify(f.calls).includes('browser-shard.js'));
  }
});

test('one transient acquisition failure recovers inside the existing ten minute step',()=>{
  for (const first of [{error:{code:'ETIMEDOUT'},signal:'SIGKILL'},
    {status:1,stderr:'failed to fetch layer: connection reset by peer'},
    {status:1,stderr:'context deadline exceeded'},
    {status:1,stderr:'unexpected status code 503 Service Unavailable'}]) {
    const f=fixture(first);
    launch(['prepare'],settings(),f.docker);
    assert.deepEqual(f.commands(),['pull','pull','image','run']);
    assert.deepEqual(f.calls[0].args,f.calls[1].args);
    assert(f.calls.reduce((total,c)=>total+c.timeout,0)<600000);
  }
});

test('a second outage, invalid manifest, failed digest, cancellation or probe failure blocks testing',()=>{
  const timeout={error:{code:'ETIMEDOUT'}};
  for(const [results,expected] of [
    [[timeout,timeout],['pull','pull']],
    [[{status:1,stderr:'denied: timeout'}],['pull']],
    [[{status:1,stderr:'manifest unknown'}],['pull']],
    [[{status:1,stderr:'digest mismatch after timeout'}],['pull']],
    [[{signal:'SIGTERM',stderr:'timeout'}],['pull']],
    [[null,{status:0,stdout:'sha256:'+'0'.repeat(64)}],['pull','image']],
    [[null,null,{status:1}],['pull','image','run']]
  ]) {
    const f=fixture(...results);
    assert.throws(()=>launch(['prepare'],settings(),f.docker));
    assert.deepEqual(f.commands(),expected);
  }
});

test('each of the three profiles runs once with exact receipts, alerts and selected case inputs',()=>{
  for(const project of ['phone-webkit','phone-chromium','desktop-chromium']) {
    const s=settings(project.split('-')[1]);
    const f=fixture();
    launch(shard(project),s,f.docker);
    assert.deepEqual(f.commands(),['run']);
    const {args,timeout}=f.calls[0];
    assert.equal(timeout,undefined);
    assert.deepEqual(args.slice(-7),[image,'node',...shard(project)]);
    for(const item of ['--pull=never','--network=none','--cap-drop=ALL','1001:118',
      s.node+':/usr/local/bin/node:ro','PLAYWRIGHT_BROWSERS_PATH=/ms-playwright',s.cwd+':'+s.cwd,
      out+':'+out,alert+':'+alert,'BW_ALERT_DIR','BW_EVERYDAY','BW_UI_SUITES','BW_BROWSER_RETRY_INPUT',
      'BW_SCENES','BW_SCENE_PROFILES','GITHUB_SHA','GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','BW_VERIFY_JOB'])
      assert(args.includes(item),item);
    assert(!args.some(x=>/TOKEN|GITHUB_OUTPUT|docker\.sock|do-not-copy|--privileged/.test(x)));
  }
});

test('the launcher never retries a test or falls back to the host after a shard starts',()=>{
  for (const failure of [{status:1,stderr:'Timeout exceeded'}, {status:125}, {signal:'SIGTERM'}, {error:Error('missing docker')}]) {
    const f=fixture(failure);
    assert.throws(()=>launch(shard('phone-webkit'),settings(),f.docker));
    assert.deepEqual(f.commands(),['run']);
  }
});

test('reject mismatched profiles and unexpected evidence locations before invoking Docker',()=>{
  for(const change of [s=>s.env.BW_BROWSER_ENGINE='chromium',s=>s.env.BW_ALERT_DIR='/etc',
    s=>s.env.BW_BROWSER_RETRY_INPUT='/wrong',s=>s.uid=0,s=>s.cwd='/another']) {
    const s=settings();
    change(s);
    assert.throws(()=>invocation(shard('phone-webkit'),s));
  }
  assert.throws(()=>invocation([...shard('phone-webkit'),'--retries=1'],settings()));
  assert.throws(()=>invocation(['test/browser-shard.js','phone-webkit','1/4','--receipt','/wrong'],settings()));
});

test('nightly shards retain the pinned observation source and directory',()=>{
  const s=settings();
  delete s.env.BW_ALERT_DIR;
  delete s.env.BW_BROWSER_RETRY_INPUT;
  s.env.BW_NEIGHBOUR_SOURCE='c'.repeat(40);
  s.env.BW_NEIGHBOUR_DIR=s.cwd+'/nightly-observations';
  const args=invocation(shard('phone-webkit').slice(0,3),s);
  assert(args.includes('BW_NEIGHBOUR_DIR') && args.includes('BW_NEIGHBOUR_SOURCE'));
  assert(args.includes(s.cwd+':'+s.cwd));
  assert(!args.includes('BW_ALERT_DIR'));
  assert(!args.includes('BW_BROWSER_RETRY_INPUT'));
});

test('Chromium keeps its locked native setup and selected arguments, WebKit cannot fall back',()=>{
  for (const project of ['desktop-chromium','phone-chromium']) {
    const calls=[], native=args=>{calls.push(args);return {status:0};};
    const host=settings('chromium');
    for (const args of [['prepare'],shard(project),shard(project).slice(0,3)]) {
      const s=structuredClone(host);
      if(args.length===3){delete s.env.BW_ALERT_DIR;delete s.env.BW_BROWSER_RETRY_INPUT;}
      runProfile(args,s,assert.fail,native);
    }
    assert.deepEqual(calls,[['node_modules/@playwright/test/cli.js','install','--with-deps','chromium'],
      shard(project),shard(project).slice(0,3)]);
    assert.throws(()=>runProfile(shard('phone-webkit'),host,assert.fail,native));
    assert.throws(()=>runProfile(['prepare'],host,assert.fail,()=>({status:1})),/Native Chromium/);
    assert.equal(calls.length,3);
  }
  const f=fixture({status:125});
  let fallback=false;
  assert.throws(()=>runProfile(shard('phone-webkit'),settings(),f.docker,()=>{fallback=true;}),/shard failed/);
  assert.deepEqual(f.commands(),['run']);
  assert.equal(fallback,false);
});

test('the probe and both WebKit matrices provide writable isolated persistent storage',()=>{
  for (const args of [['prepare'],shard('phone-webkit'),shard('phone-webkit').slice(0,3)]) {
    const s=settings();
    if(args.length===3){delete s.env.BW_ALERT_DIR;delete s.env.BW_BROWSER_RETRY_INPUT;}
    const cmd=invocation(args,s);
    assert.equal(cmd[cmd.indexOf('--tmpfs')+1],workspace+'/work:rw,nosuid,nodev,mode=1777');
    assert(!cmd.includes(workspace+'/work:'+workspace+'/work'));
    assert.equal(cmd.includes(out+':'+out),args.length===5);
  }
});

test('the probe requires a reopened persistent profile and real codec results, even after a successful launch',async t=>{
  const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'bw-test-profile-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  for(const fault of ['profile','codec','launch',null]){
    const visits=[],closed=[];
    const fake={name:()=> 'webkit',async launchPersistentContext(profile){
      assert.equal(path.dirname(profile),dir);
      visits.push(profile);
      if(fault==='launch')throw Error('engine refused');
      return {browser:()=>null,close:async()=>closed.push(profile),newPage:async()=>({
        route:async()=>{},goto:async()=>{},click:async()=>{},
        evaluate:async(fn,files)=>{
          if(files){assert.deepEqual(files,['art/fx/s_click.wav','art/mu/m_tallyport.mp3']);return fault==='codec'?[1,0]:[1,2];}
          return fault==='profile'?null:'ready';
        }
      })};
    }};
    if(fault)await assert.rejects(probeProfile(fake,dir));
    else await probeProfile(fake,dir);
    assert.equal(visits.length,fault==='launch'||fault==='codec'?1:2);
    assert.equal(new Set(visits).size,1);
    assert.equal(closed.length,fault==='launch'?0:visits.length);
    assert.deepEqual(fs.readdirSync(dir),[]);
  }
});

test('both browser matrices require setup before testing, retaining historical nightly checkouts',()=>{
  for (const workflow of ['verify','pages']) {
    const job=YAML.parse(fs.readFileSync(path.join(__dirname,'../../.github/workflows/'+workflow+'.yml'),'utf8')).jobs.browser;
    const steps=job.steps, i=steps.findIndex(s=>s.run?.includes('node test/browser-runtime.js prepare'));
    assert(i>steps.findIndex(s=>s.run==='npm ci') && i>0);
    const setup=steps[i];
    assert.equal(setup['timeout-minutes'],10);
    assert.equal(setup['continue-on-error'],undefined);
    assert.equal(job.env.BW_BROWSER_ENGINE,'$'+'{{ matrix.browser }}');
    assert.equal(job.strategy['fail-fast'],false);
    if(workflow==='verify') {
      assert(!steps.some(s=>s.run?.includes('install --with-deps')));
      assert(i<steps.findIndex(s=>s.id==='browser_start'));
      assert.match(fs.readFileSync(path.join(__dirname,'ci-verify.js'),'utf8'),
        /execute\('test\/browser-runtime.js', \['test\/browser-shard.js', job.project, job.shard, '--receipt', receiptPath\]/);
    } else {
      assert.match(setup.run,/git cat-file -e HEAD:game\/test\/browser-runtime.js/);
      assert.match(setup.run,/git rev-parse HEAD.*!=.*GITHUB_SHA/);
      assert.match(steps[i+1].run,/launcher=\(node test\/browser-runtime.js\)/);
      assert.match(steps[i+1].run,/steps\.runtime\.outputs\.historical/);
    }
  }
});
