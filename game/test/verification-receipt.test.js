const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { execFileSync } = require('node:child_process');
const { createHash, createHmac } = require('node:crypto');
const { runEvidence, requireEvidence, readJson, pendingEvidence, parallelBinding } = require('./verification-receipt');

// Small disposable Playwright CLI stand-in. Exercise the real worker, process,
// inventory, file, lock and receipt boundaries without needing a browser.
function playwright() {
  const fs = require('node:fs');
  const path = require('node:path');
  const args = process.argv;
  const projectName = args[args.indexOf('--project') + 1];
  const listing = args.includes('--list');
  const grep = listing ? null : new RegExp(args[args.indexOf('--grep') + 1]);
  const mode = fs.readFileSync('dist/mode', 'utf8');
  const specs = [];
  if (!listing) {
    const privateBinary = path.join(process.env.PLAYWRIGHT_BROWSERS_PATH, 'chromium_headless_shell-1/browser');
    if (!fs.existsSync(privateBinary) || !process.env.CHROME_LOG_FILE ||
        path.dirname(process.env.CHROME_LOG_FILE) !== process.env.TMPDIR) process.exit(2);
    fs.writeFileSync(process.env.CHROME_LOG_FILE, 'transient DNS warning');
    if (mode === 'tamper') fs.appendFileSync(privateBinary, 'changed');
    if (mode === 'incomplete' && grep.test('case 1') && !fs.existsSync('dist/attempted')) {
      fs.writeFileSync('dist/attempted', '');
      process.exit(0);
    }
    if (process.env.BW_TEST_PORT !== '0' || !args.includes('--workers=1') ||
        !args.includes('--retries=0') || !fs.existsSync(process.env.TMPDIR)) process.exit(1);
    if (mode === 'four') {
      const here = args[args.indexOf('--output')+1];
      const dir = path.dirname(here);
      fs.writeFileSync(here+'.running',String(process.pid));
      const end = Date.now()+12000;
      while (fs.readdirSync(dir).filter(name=>name.endsWith('.running')).length < 4) {
        if (Date.now()>end) process.exit(3);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,20);
      }
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  }
  const attachment = listing ? null : path.join(args[args.indexOf('--output') + 1], 'capture.txt');
  if (!listing) {
    fs.mkdirSync(path.dirname(attachment), { recursive: true });
    fs.writeFileSync(attachment, process.env.TMPDIR);
  }
  for (let i = 1; i <= 358; i++) {
    const title = mode === 'map' && i === 1 ?
      'cartography · in-world backup restore recovers fog and a waypoint' : 'case ' + i;
    if (grep && !grep.test(title)) continue;
    const id = '1'.repeat(20) + '-' + String(i).padStart(20, '0');
    const once = ['once','global','swap'].includes(mode) && i === 1 && !listing && !fs.existsSync('dist/attempted');
    if (once) fs.writeFileSync('dist/attempted', '');
    const status = (mode === 'fail' && i === 1 || once) ? 'failed' : 'passed';
    specs.push({ file: 'example.js', title, id, tests: [{ projectName, timeout: 60000, expectedStatus:'passed',
      results: listing ? [] : [{ status, retry:0, attachments: i === 1 ? [{ path: attachment }] : [] }] }] });
  }
  const failed = !listing && specs.some(s => s.tests[0].results[0].status === 'failed');
  if(failed && mode==='swap') [specs[0].id,specs[1].id]=[specs[1].id,specs[0].id];
  if (failed) process.exitCode=1;
  const report = JSON.stringify({ suites: [{ specs }], errors: failed && mode==='global' ? [{message:'global'}] : [] });
  if (listing) process.stdout.write(report);
  else fs.writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, report);
}

function fixture(t) {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-local-'));
  t.after(() => fs.rmSync(cwd, { force: true, recursive: true, maxRetries: 3 }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore','pipe','pipe'] }).trim();
  function put(file, content) {
    const name = path.join(cwd, file);
    fs.mkdirSync(path.dirname(name), { recursive: true });
    fs.writeFileSync(name, content);
    return name;
  }
  git('init', '-q');
  git('config', 'user.email', 'local@example.invalid');
  git('config', 'user.name', 'Receipt tests');
  put('.gitignore', 'game/dist/\ngame/node_modules/\ngame/binaries/\n');
  git('add', '.gitignore');
  git('commit', '-qm', 'base');
  const base = git('rev-parse', 'HEAD');
  put('game/package-lock.json', '{}');
  put('game/playwright.config.js', '// example');
  put('game/test/browser/example.js', '// registered by the CLI');
  put('game/test/ui-suites.js', 'exports.normalizeSuites = values => values.sort();');
  put('game/test/ci-verify.js', "exports.verifyPackage = dir => require('fs').readFileSync(require('path').join(dir,'mode'),'utf8');");
  put('game/test/browser-path.js', "process.env.PLAYWRIGHT_BROWSERS_PATH = 'binaries';");
  git('add', 'game');
  git('commit', '-qm', 'browser fixture');
  const revision = git('rev-parse', 'HEAD');
  const binary = put('game/binaries/chromium_headless_shell-1/browser', 'browser');
  put('game/node_modules/.package-lock.json', '{}');
  put('game/node_modules/playwright-core/package.json', '{}');
  put('game/node_modules/playwright-core/browsers.json', '{}');
  put('game/node_modules/@playwright/test/cli.js', '(' + playwright + ')();');
  const htmlSha256 = createHash('sha256').update('test').digest('hex');
  put('game/dist/index.html', 'test');
  put('game/dist/release.json', JSON.stringify({ commit: revision, htmlSha256 }));
  const url = 'vendor/game-' + htmlSha256 + '.js';
  put('game/dist/' + url, 'test');
  put('game/dist/offline-manifest.json', JSON.stringify({
    files: [{ url: 'index.html', sha256: htmlSha256 }, { url, sha256: htmlSha256 }],
  }));
  const mode = put('game/dist/mode', 'ok');
  const browser = (id, start, n) => ({ id, type: 'browser', required: true, profile: 'phone-chromium',
    suites: ['example'], acceptance: 'Finish the selected cases',
    cases: Array.from({ length: n }, (_, j) => ({ title: 'case ' + (start + j), file: 'game/test/browser/example.js' })) });
  const plan = { version: 1, kind: 'combined', base, revision, systems: ['verification'], risks: [],
    checks: [{ type: 'diff', id: 'diff', required: true, acceptance: 'Patch is clean' },
      browser('first', 1, 323), browser('last', 324, 35)] };
  const file = path.join(cwd, '.git', 'brasswake-evidence', 'combined-' + revision + '-' + base + '.json');
  const run = options => runEvidence(plan, { cwd, workers: 1, ...options });
  const verify = options => requireEvidence('combined', revision, base, { cwd, ...options });
  const interrupt = options => assert.throws(() => run({ ...options,
    onCheckpoint({ completed }) { if (completed === 323) throw Error('intentional stop'); } }), /intentional stop/);
  return { cwd, plan, file, run, verify, interrupt, mode, binary };
}

test('resume keeps 323 sealed passes and runs the missing 35, with the same outcomes as a fresh run', t => {
  const { run, file, verify, interrupt } = fixture(t);
  const selectionDigest = 'a'.repeat(64);
  interrupt({ selectionDigest });
  assert.throws(verify, /did not finish/);
  const stopped = readJson(file);
  assert.equal(stopped.results[1].completed.length, 323);
  fs.writeFileSync(file + '.lock', '2147483647');
  const resumed = run({ selectionDigest });
  assert.deepEqual(resumed.resumed, ['diff', 'first']);
  assert.equal(resumed.previousSeal, stopped.seal);
  assert.equal(verify().selectionDigest, selectionDigest);
  assert.deepEqual(verify().results[1], stopped.results[1]);
  const history = path.join(path.dirname(file), 'history', stopped.seal + '.json');
  assert.deepEqual(readJson(history), stopped);
  const fresh = run({ benchmark: true });
  assert.equal(verify().seal, resumed.seal);
  const outcomes = receipt => receipt.results.flatMap(result => result.completed || []);
  assert.equal(outcomes(resumed).length, 358);
  assert.deepEqual(outcomes(resumed), outcomes(fresh));
  fs.copyFileSync(fresh.file, file);
  assert.throws(verify, /Benchmark evidence/);
});

test('changed selection, package, environment or browser build invalidates all reuse', t => {
  const { run, file, interrupt, mode, binary } = fixture(t);
  interrupt();
  function noReuse(options) {
    interrupt(options);
    assert.deepEqual(readJson(file).resumed, []);
  }
  fs.writeFileSync(mode, 'new package');
  noReuse();
  fs.writeFileSync(binary, 'replacement browser');
  noReuse();
  const selectionDigest = 'b'.repeat(64);
  noReuse({ selectionDigest });
  const old = process.env.TZ;
  try {
    process.env.TZ = old === 'UTC' ? 'Pacific/Honolulu' : 'UTC';
    assert.deepEqual(run({ selectionDigest }).resumed, []);
  } finally {
    if (old === undefined) delete process.env.TZ;
    else process.env.TZ = old;
  }
});

test('tampered log, attachment and checkpoint seal cannot be reused', t => {
  const { run, interrupt, file } = fixture(t);
  interrupt();
  const saved = readJson(file);
  const entries = saved.results[1].artifacts;
  for (const item of [entries[0], entries.at(-1)]) {
    const original = fs.readFileSync(item.file);
    fs.appendFileSync(item.file, 'changed');
    assert.throws(run, /altered evidence artifact/);
    fs.writeFileSync(item.file, original);
  }
  saved.results[1].completed.pop();
  fs.writeFileSync(file, JSON.stringify(saved));
  assert.throws(run, /integrity seal/);
});

test('two browser groups overlap in separate processes and outputs, with one writer per clone', t => {
  const { run, verify } = fixture(t);
  const result = run({ workers: 2, onCheckpoint({ result }) {
    if (result.id === 'diff') {
      assert.throws(run, /Another evidence runner/);
      assert.throws(() => run({ benchmark: true }), /Another evidence runner/);
    }
  } });
  assert.deepEqual(result.blockers, []);
  const [first, second] = verify().results.slice(1).sort((a,b) => Date.parse(a.startedAt) - Date.parse(b.startedAt));
  assert.ok(Date.parse(first.startedAt) + first.durationMs > Date.parse(second.startedAt));
  assert.notEqual(first.command.env.TMPDIR, second.command.env.TMPDIR);
  assert.notEqual(first.command.env.PLAYWRIGHT_JSON_OUTPUT_FILE, second.command.env.PLAYWRIGHT_JSON_OUTPUT_FILE);
  assert.throws(() => run({ workers: 5 }), /worker count/);
  assert.throws(() => run({ workers: 5, benchmark: true }), /worker count/);
});

test('four CLI processes reach the same barrier, pending evidence cannot authorize promotion',t=>{
  const {cwd,mode,plan,run,verify}=fixture(t);
  fs.writeFileSync(mode,'four');
  const group=plan.checks[1];
  plan.checks=[plan.checks[0],...[0,1,2,3].map(i=>({...group,id:'group-'+i,cases:[group.cases[i]]}))];
  plan.knownFailures=[{id:'prior',check:'group-0',detail:'Preserve this failure.'}];
  let snapshot;
  const pending=()=>pendingEvidence(plan.revision,plan.base,cwd);
  const result=run({workers:4,selectionDigest:'a'.repeat(64),onCheckpoint({result}){
    if(result.id==='diff'){
      snapshot=pending();
      assert.throws(verify,/did not finish/);
    }
  }});
  assert.deepEqual(result.blockers,[]);
  assert.throws(pending,/active combined/);
  const data=verify();
  assert.equal(data.workers,4);
  assert.equal(new Set(data.results.slice(1).map(r=>r.command.env.TMPDIR)).size,4);
  parallelBinding(data,snapshot.pending);
  assert.throws(()=>parallelBinding({...data,workers:2},snapshot.pending),/inputs changed/);
  const modified=structuredClone(data);
  modified.inputs.package='b'.repeat(64);
  assert.throws(()=>parallelBinding(modified,snapshot.pending),/inputs changed/);
  assert.throws(()=>parallelBinding(data,{...snapshot.pending,diagnoses:['missing']}),/inputs changed/);
});

test('a failed or interrupted run cannot start a parallel review',t=>{
  const {cwd,mode,plan,run}=fixture(t);
  fs.writeFileSync(mode,'fail');
  const pending=()=>pendingEvidence(plan.revision,plan.base,cwd);
  let blocked=false;
  run({selectionDigest:'b'.repeat(64),onCheckpoint({result}){
    if(result.status==='failed'){
      assert.throws(pending,/resolve any failures/);
      blocked=true;
    }
  }});
  assert(blocked);
  assert.throws(pending,/active combined/);
});

test('a red group is checkpointed immediately, later groups finish and a blind rerun stays blocked', t => {
  const { run, verify, mode, plan } = fixture(t);
  plan.checks[1].risky = true;
  fs.writeFileSync(mode, 'fail');
  const observed = [];
  const red = run({ onCheckpoint({ result }) { observed.push(result.status); } });
  assert.deepEqual(observed, ['passed', 'failed', 'passed']);
  assert.deepEqual(red.blockers, ['first: failed']);
  assert.throws(verify, /first: failed/);
  fs.writeFileSync(mode, 'ok');
  assert.throws(run, /explicit resolution/);
  plan.knownFailures = [{ id: 'restore', check: 'first', detail: 'Corrected the fixture input. Replay the original action.' }];
  assert.deepEqual(run().blockers, []);
});

test('only a pinned seal can carry a completed pre-upgrade receipt', t => {
  const { run, verify, file } = fixture(t);
  run();
  const { seal, ...data } = readJson(file);
  data.runner = '4b769ef384418ef9c9f8c5bfff48b4ea2d91c32dbad4e65351f71b1f3c437041';
  const key = fs.readFileSync(path.join(path.dirname(file), 'key'));
  const expectedSeal = createHmac('sha256', key).update(JSON.stringify(data)).digest('hex');
  fs.writeFileSync(file, JSON.stringify({ ...data, seal: expectedSeal }));
  assert.throws(verify, /Evidence runner changed/);
  assert.throws(() => verify({ expectedSeal: seal }), /Evidence changed/);
  assert.equal(verify({ expectedSeal }).seal, expectedSeal);
});

test('a finished incomplete group reruns without repeating verified peers', t => {
  const { run, mode, verify } = fixture(t);
  fs.writeFileSync(mode, 'incomplete');
  const first = run();
  assert.deepEqual(first.blockers, ['first: incomplete']);
  const done = run();
  assert.deepEqual(done.resumed, ['diff', 'last']);
  assert.equal(done.previousSeal, first.seal);
  assert.equal(verify().seal, done.seal);
});

test('a second red result blocks even another written same-input replay', t => {
  const {run,mode,plan}=fixture(t);
  fs.writeFileSync(mode,'fail');
  assert.deepEqual(run().blockers,['first: failed']);
  plan.knownFailures=[{id:'first-review',check:'first',detail:'Diagnosed environment issue. Retry this group.'}];
  assert.deepEqual(run().blockers,['first: failed','Unresolved first-review: Diagnosed environment issue. Retry this group.']);
  plan.knownFailures.push({id:'loop',check:'first',detail:'A second explanation cannot reset the limit.'});
  assert.throws(run,/One diagnosed replay exhausted/);
});

test('a diagnosed failure reruns its exact group and preserves the passing group', t => {
  const { run, mode, plan, verify } = fixture(t);
  fs.writeFileSync(mode, 'once');
  const first = run();
  assert.deepEqual(first.blockers, ['first: failed']);
  assert.throws(run, /explicit resolution/);
  plan.knownFailures = [{ id:'network', check:'first', detail:'Transient error, retry the same case.' }];
  const done = run();
  assert.deepEqual(done.resumed, ['diff', 'last']);
  assert.deepEqual(done.blockers, []);
  assert.equal(done.previousSeal, first.seal);
  assert.equal(verify().seal, done.seal);
});

test('changed browser files invalidate a private run and cannot change the shared browser', t => {
  const { run, mode, binary, verify } = fixture(t);
  fs.writeFileSync(mode, 'tamper');
  assert.throws(run, /Private browser build changed/);
  assert.equal(fs.readFileSync(binary, 'utf8'), 'browser');
  assert.throws(verify, /did not finish/);
  fs.writeFileSync(mode, 'ok');
  assert.deepEqual(run().resumed, []);
});

test('the map backup group runs alone at the original deadline', t => {
  const { run, mode, plan } = fixture(t);
  fs.writeFileSync(mode, 'map');
  plan.checks[1].cases[0].title = 'cartography · in-world backup restore recovers fog and a waypoint';
  const result = run({workers:2});
  assert.deepEqual(result.blockers, []);
  const [,first,last] = result.results;
  assert(Date.parse(last.startedAt) >= Date.parse(first.startedAt) + first.durationMs);
});

test('the local runner ignores only the per-command ID and keeps its environment private', t => {
  const { interrupt, run } = fixture(t);
  const saved = process.env.CODEX_TOOL_CALL_ID;
  t.after(() => {
    if (saved === undefined) delete process.env.CODEX_TOOL_CALL_ID;
    else process.env.CODEX_TOOL_CALL_ID = saved;
  });
  process.env.CODEX_TOOL_CALL_ID = 'exec-first';
  interrupt();
  process.env.CODEX_TOOL_CALL_ID = 'exec-next';
  assert.deepEqual(run().resumed, ['diff','first']);
});

test('linked legacy recovery previews without writing, reruns just four and rejects mismatches', t => {
  const { run, plan, mode, file, verify, binary } = fixture(t);
  // Use the disposable fixture's own seals to model the previous runner's
  // on-disk format, including an interrupted successor with a different ID.
  plan.checks[1].cases = plan.checks[1].cases.slice(0,4);
  const selectionDigest = 'a'.repeat(64);
  fs.writeFileSync(mode, 'once');
  const first = run({selectionDigest});
  assert.deepEqual(first.blockers, ['first: failed']);
  plan.knownFailures = [{id:'diagnosis',check:'first',detail:'Recheck the original four cases alone.'}];
  const dir = path.dirname(file), key = fs.readFileSync(path.join(dir,'key'));
  const invocation = 'exec-aaaabbbb-1111-2222-3333-123456abcdef';
  const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
  const sealed = data => ({...data, seal:createHmac('sha256',key).update(JSON.stringify(data)).digest('hex')});
  const {seal:originalSeal, ...old} = readJson(file);
  const env = {...process.env, CODEX_TOOL_CALL_ID:invocation};
  for (const name of Object.keys(env)) if (/^(?:BW_|GITHUB_|PLAYWRIGHT_JSON_|PW_TEST_|NODE_OPTIONS$|NODE_PATH$|NODE_TEST_CONTEXT$)/i.test(name) ||
      /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/i.test(name) || name === 'CI') delete env[name];
  old.runner = old.inputs.runner = '73d49d67016347d262f252e94ca7d843957843c5e51d7b0564c4f268552bbda0';
  old.inputs.environment = hash(Object.entries(env).sort(([a],[b])=>a.localeCompare(b)));
  const id = inputs => hash({inputs,workers:1,benchmark:false});
  old.identity = id(old.inputs);
  const historical = sealed(old);
  fs.mkdirSync(path.join(dir,'history'), {recursive:true});
  fs.writeFileSync(path.join(dir,'history',historical.seal+'.json'),JSON.stringify(historical));
  const interrupted = structuredClone(old);
  interrupted.results = [interrupted.results[0]];
  delete interrupted.finishedAt;
  interrupted.plan = plan;
  interrupted.inputs.plan = hash(plan);
  interrupted.inputs.environment = hash('second invocation');
  interrupted.identity = id(interrupted.inputs);
  interrupted.previousSeal = historical.seal;
  const save = data => fs.writeFileSync(file, JSON.stringify(sealed(data)));
  save(interrupted);
  const archive = {seal:historical.seal, invocation};
  const options = {archive, selectionDigest};
  const preview = () => run({...options,preview:true});
  const untouched = fs.readFileSync(file);
  fs.writeFileSync(file+'.lock',String(process.pid));
  const report = preview();
  assert.deepEqual(report.pending.map(c=>[c.id,c.cases.length]),[['first',4]]);
  assert.equal(report.retained,2);
  assert.equal(report.retainedCases,35);
  assert.throws(()=>run(options),/Another evidence runner/);
  fs.unlinkSync(file+'.lock');
  assert.deepEqual(fs.readFileSync(file), untouched);
  assert.throws(()=>run({...options,preview:true,archive:{...archive,seal:originalSeal}}),/immediate predecessor/);
  assert.throws(()=>run({...options,preview:true,archive:{...archive,invocation:invocation.replace('aaaa','1234')}}),/environment/);
  save({...interrupted,results:old.results});
  assert.throws(preview,/explicit resolution/);
  save({...interrupted,results:[{...old.results[0],status:'incomplete'}]});
  assert.throws(preview,/unresolved/);
  save(interrupted);
  fs.writeFileSync(binary, 'replacement');
  assert.throws(preview,/inputs differ/);
  fs.writeFileSync(binary, 'browser');
  const done = run(options);
  assert.equal(done.recoveredFrom,historical.seal);
  assert.deepEqual(done.resumed,['diff','last']);
  assert.equal(done.results.at(-1).completed.length,4);
  assert.deepEqual(done.blockers,[]);
  assert.equal(verify().seal,done.seal);
});

test('independent exact replay keeps peer proofs, demands exact diagnosis and checks the old artifacts',t=>{
  const {run,plan,verify,mode}=fixture(t);
  plan.checks[1].independentCases=true;
  fs.writeFileSync(mode,'once');
  const first=run();
  assert.deepEqual(first.blockers,['first: failed']);
  const [bad,good]=first.results[1].completed;
  plan.knownFailures=[{id:'probe',check:'first',detail:'Transient interruption at the final gesture, rerun case one.',localCaseIds:[good.id]}];
  assert.throws(run,/only failed cases/);
  plan.knownFailures[0].localCaseIds=[bad.id];
  assert.throws(()=>run({workers:2}),/identical inputs/);
  const recovered=run();
  const joined=verify().results.find(row=>row.id==='first');
  assert.equal(joined.caseReplay.seal,first.seal);
  assert.deepEqual(joined.caseReplay.rerun,[bad.id]);
  assert.equal(joined.caseReplay.retained.length,322);
  assert.equal(joined.completed.length,323);
  assert.equal(recovered.previousSeal,first.seal);
  assert.deepEqual(recovered.replayed,['first']);
  assert.deepEqual(joined.command.args[joined.command.args.indexOf('--grep')+1],'(?:case 1)$');
  fs.appendFileSync(first.results[1].artifacts[0].file,'changed');
  assert.throws(verify,/altered evidence/);
});
for(const problem of ['global','swap'])
test(problem+' report cannot be converted into independent case replay',t=>{
  const {run,plan,mode}=fixture(t);
  plan.checks[1].independentCases=true;
  fs.writeFileSync(mode,problem);
  const first=run();
  plan.knownFailures=[{id:'fault',check:'first',detail:'Check one',localCaseIds:[first.results[1].completed[0].id]}];
  assert.throws(run,/independent failure/);
  delete plan.knownFailures[0].localCaseIds;
  const second=run();
  assert.deepEqual(second.blockers,[]);
  assert(!second.results.some(r=>r.caseReplay));
});

test('the selected rehearsal runs first and blocks parallel review until its sealed checkpoint',t=>{
  const {plan,cwd,run,verify}=fixture(t);
  plan.checks[2].rehearsal=true;
  const ids=[];
  run({selectionDigest:'b'.repeat(64),onCheckpoint({result}){
    ids.push(result.id);
    const snapshot=()=>pendingEvidence(plan.revision,plan.base,cwd);
    if (result.id==='diff') assert.throws(snapshot,/local rehearsal: last/);
    if (result.id==='last') assert.equal(snapshot().plan.checks.length,3);
  }});
  assert.deepEqual(ids,['diff','last','first']);
  assert.equal(verify().results.flatMap(c=>c.completed||[]).length,358);
});

test('picker, first sound, entry and household canaries preserve the actual plan',()=>{
  const {rehearsal,requireRehearsal}=require('./verification-receipt');
  const entries=[
    ['arming','paper doll in the Bag reflects equip, unequip, legacy gear and reload'],
    ['sound','generated effects play on the effects bus and stop independently of music'],
    ['sound','character entry holds gameplay for delayed music and effects'],
    ['worlds','household save and load']
  ];
  const plan={kind:'combined',checks:entries.map(([file,title],i)=>({id:'g'+i,required:true,
    profile:'phone-chromium',type:'browser',cases:[{file:'game/test/browser/'+file+'.js',title}]}))};
  const before=structuredClone(plan);
  assert.deepEqual(rehearsal(plan).map(row=>row.id),['g0','g1','g2','g3']);
  assert.throws(()=>requireRehearsal(plan,new Set(['g0','g1','g2'])),/g3/);
  assert.deepEqual(plan,before);
  assert.deepEqual(rehearsal({...plan,kind:'developer'}),[]);
});

test('full game compilation adds only missing witnesses and rejects a stale registration',()=>{
  const {withRehearsal,rehearsal}=require('./verification-receipt');
  const plan={kind:'combined',checks:[{id:'diff',type:'diff'}]};
  const inventory={};
  const add=(p,name,title)=>(inventory[p]??=[]).push({title,file:'game/test/browser/'+name+'.js',approvedSkip:false});
  add('desktop-chromium','arming','paper doll in the Bag reflects equip, unequip, legacy gear and reload');
  add('phone-chromium','sound','generated effects play on the effects bus and stop independently of music');
  add('phone-webkit','sound','character entry holds gameplay for delayed music and effects');
  add('phone-webkit','worlds','newer cloud saves normalize every world before selecting the active character');
  const scope={tier:'full',ui:true,files:['game/src/game.js']};
  const compiled=withRehearsal(plan,scope,inventory);
  assert.equal(compiled.checks.length,5);
  assert.equal(plan.checks.length,1);
  assert.equal(rehearsal(compiled).length,4);
  assert.deepEqual(withRehearsal(compiled,scope,inventory),compiled);
  assert.equal(withRehearsal(plan,{...scope,tier:'focused'},inventory),plan);
  inventory['phone-webkit'][0].approvedSkip=true;
  assert.throws(()=>withRehearsal(plan,scope,inventory),/skipped/);
  assert.throws(()=>withRehearsal(plan,scope,{}),/missing/);
});
