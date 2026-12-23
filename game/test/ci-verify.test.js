const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const yaml = require('yaml');
const approvedSkips = require('./browser-approved-skips.json');
const { executionReceipt, verifyExecution } = require('./browser-execution');
const { mergeBrowserRetry } = require('./browser-retry');
const { finalPublishedBase, fullShardCount, needsPackage, selectedMatrix, validateImpact, verifyPackage, verifyResults, workflowContext } = require('./ci-verify');
const { historicalInputs, prepareHistory, fetchHistory } = require('./ci-setup');
const { schedulingReceipts, timedPartition } = require('./browser-shard');
const { ALL_SUITES } = require('./ui-suites');
const { PROFILES, SCENES } = require('./scope-policy');
const { branchRequest, settings } = require('./ci-browser-diagnostic');

const source = 'a'.repeat(40);
const digest = ch => ch.repeat(64);
const impact = { impactVersion:1, severity:'major', systems:['tooling-or-unmapped'], reasons:['Full.'],
  tier:'full', ui:true, core:true, release:false, live:false, coreGroups:['all'], suites:ALL_SUITES,
  profiles:PROFILES, scenes:SCENES, sceneProfiles:PROFILES, candidate:source };
const docs = { ...impact, severity:'minor', tier:'none', ui:false, core:false, coreGroups:['protocol'], suites:[], scenes:[] };
const run = { GITHUB_SHA:source, GITHUB_REF:'refs/heads/codex/verify/test', GITHUB_EVENT_NAME:'push',
  GITHUB_RUN_ID:'77', GITHUB_RUN_ATTEMPT:'2' };
const context = workflowContext(run);

const exactId = value => '0'.repeat(20) + '-' + createHash('sha256').update(value).digest('hex').slice(0, 20);
const start = ({ project, expected }) => ({ type:'begin', projects:expected.length ? [project] : [], ids:expected, retries:0 });
const outcome = (id, status = 'passed', retry = 0) => ({ type:'test', id, status, retry });
const end = { type:'end', status:'passed' };

function aggregate(plan = impact, fullShards) {
  const built = needsPackage(plan);
  const matrix = selectedMatrix(plan, fullShards);
  const keys = ['core', ...matrix.map(job => job.key)];
  const state = { context, selection:{plan,fullShards}, scope:'success', core:'success',
    packageJob:built ? 'success' : 'skipped', browser:plan.ui ? 'success' : 'skipped',
    packageSha256:built ? digest('2') : null, archiveSha256:built ? digest('3') : null, planSha256:digest('1') };
  state.evidence = Object.fromEntries(keys.map(key => [key, {
    schema:1, key, commit:source, run:context.run, attempt:'1', result:'passed',
    planSha256:state.planSha256, packageSha256:state.packageSha256, archiveSha256:state.archiveSha256,
  }]));
  for (const job of matrix) {
    const expected = [exactId(job.key)];
    const inventory = job.shard.startsWith('1/') ?
      matrix.filter(peer => peer.project === job.project).map(peer => exactId(peer.key)) : undefined;
    const source = { ...job, expected, inventory };
    state.evidence[job.key].browser = executionReceipt(source, [start(source), outcome(expected[0]), end]);
  }
  return { keys, state };
}

test('verification workflow accepts read-only branch/PR events and grants no publication credential', () => {
  const file = path.resolve(__dirname, '../../.github/workflows/verify.yml');
  const workflow = yaml.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(workflow.on.push.branches, ['codex/verify/**']);
  assert.deepEqual(workflow.on.pull_request.branches, ['main']);
  assert.equal(workflow.on.pull_request_target, undefined);
  assert.deepEqual(workflow.permissions, { contents:'read' });
  assert.equal(workflowContext({ ...run, GITHUB_REF:'refs/heads/codex/verify/probe/test' }).purpose, 'diagnostic');
  assert.equal(workflowContext({ ...run, GITHUB_REF:'refs/pull/12/merge', GITHUB_EVENT_NAME:'pull_request' }).purpose, 'diagnostic');
  for (const [name, job] of Object.entries(workflow.jobs)) {
    assert.equal(job.environment, undefined, name);
    assert.deepEqual(job.permissions, ['scope','browser','verified'].includes(name) ? { contents:'read', actions:'read' } : undefined, name);
    assert.equal(job['runs-on'], 'ubuntu-24.04');
    for (const step of job.steps) {
      assert(!/(?:deploy-pages|configure-pages|upload-pages-artifact)/.test(step.uses || ''));
      if (step.uses?.startsWith('actions/checkout@')) assert.equal(step.with['persist-credentials'], false);
      if (step.uses?.startsWith('actions/setup-node@')) assert.equal(step.with['node-version-file'], '.node-version');
    }
  }
  const scripts = Object.values(workflow.jobs).flatMap(job => job.steps.map(step => step.run || ''));
  assert.equal(scripts.filter(script => /(^|\n)\s*node build\.js\s*(\n|$)/.test(script)).length, 1);
  assert.equal(scripts.filter(script => /sha256sum --check/.test(script)).length, 2);
  assert.equal(workflow.jobs.browser.strategy['fail-fast'], false);
  const browserSteps = workflow.jobs.browser.steps;
  assert.equal(browserSteps.find(step => step.with?.name?.startsWith('bw-check-')).if,
    "always() && !cancelled() && (steps.browser_execution.outcome == 'success' || steps.browser_execution.outcome == 'failure')");
  const browserReport = browserSteps.find(step => step.with?.name?.startsWith('bw-browser-report-'));
  assert.equal(browserReport.if, 'always()');
  assert(browserReport.with.name.includes('github.run_attempt'));
  assert.equal(browserReport.with.overwrite, undefined);
  const initialArtifacts = browserSteps.filter(step => step.with?.name?.startsWith('bw-browser-initial-'));
  assert.equal(initialArtifacts.length, 2);
  const [download, upload] = initialArtifacts;
  assert.equal(download.if, 'github.run_attempt > 1');
  assert.equal(download['continue-on-error'], true);
  assert.equal(download.with['run-id'], '${{ github.run_id }}');
  assert.equal(download.with['github-token'], '${{ github.token }}');
  assert.equal(upload.if, "always() && !cancelled() && github.run_attempt == '1' && steps.browser_execution.outcome == 'failure'");
  assert.equal(upload.with.overwrite, undefined);
  assert.equal(browserSteps.find(step => step.id === 'browser_execution').env.BW_BROWSER_INITIAL_VERIFIED,
    "${{ steps.initial_browser_receipt.outcome == 'success' }}");
  const evidenceSteps = workflow.jobs.verified.steps;
  assert(evidenceSteps.some(step => step.with?.name === 'bw-check-core' &&
    step.with.path.endsWith('/results/bw-check-core')));
  assert.match(evidenceSteps.at(-1).with.path, /verified-candidate\.json\n.*selection\.json/);
  for (const GITHUB_REF of ['refs/heads/main','refs/tags/codex/verify/test','refs/pull/12/merge'])
    assert.throws(() => workflowContext({ ...run, GITHUB_REF }), /Expected an exact verification/);
  assert.throws(() => workflowContext({ ...run, GITHUB_EVENT_NAME:'pull_request_target' }), /Expected an exact verification/);
});

test('major and explicitly full plans retain the complete inventory and profile matrix', () => {
  assert.equal(validateImpact(impact, source, true), impact);
  assert.equal(selectedMatrix(impact).length, 12);
  assert(selectedMatrix(impact).every(job => /^[1-4]\/4$/.test(job.shard)));
  const compact = { ...docs, tier:'focused', ui:true, suites:['canary'] };
  assert.deepEqual(selectedMatrix(validateImpact(compact, source, false)).map(job => job.project), PROFILES);
  const moderate = validateImpact({...compact,severity:'moderate'}, source, false);
  assert.deepEqual(selectedMatrix(moderate).map(job => job.shard), ['1/2','2/2','1/2','2/2','1/2','2/2']);
  for (const [plan, full] of [[compact,true],[{...compact,severity:'major'},false],
    [{...impact,suites:ALL_SUITES.slice(1)},false],[{...impact,release:true},false],[{...impact,live:true},false],
    [{...impact,candidate:'b'.repeat(40)},false]]) assert.throws(() => validateImpact(plan, source, full));
});

test('setup stalls stop before testing and independently bounded setup cannot soften case deadlines', () => {
  const workflow = yaml.parse(fs.readFileSync(path.resolve(__dirname, '../../.github/workflows/verify.yml'), 'utf8'));
  for (const job of Object.values(workflow.jobs)) {
    const setup = job.steps.find(step => step.uses?.startsWith('actions/setup-node@'));
    assert.equal(setup['timeout-minutes'], 8);
    assert(!setup['continue-on-error']);
    for (const step of job.steps.filter(step => step.run === 'npm ci' || step.run?.includes('install --with-deps') ||
      step.uses?.startsWith('actions/checkout@') || step.uses?.startsWith('actions/download-artifact@')))
      assert(step['timeout-minutes'] > 0 && step['timeout-minutes'] <= 10);
  }
  const core = workflow.jobs.core.steps;
  const history = core.findIndex(step => step.run === 'node test/ci-verify.js history');
  assert(history > 0 && history < core.findIndex(step => step.run === 'node test/ci-verify.js core'));
  assert.equal(core[history]['timeout-minutes'], 5);
  assert(!core[history]['continue-on-error']);
  assert.match(workflow.jobs.browser['timeout-minutes'], /150 \|\| 90/);
  assert.equal(workflow.jobs.browser.steps.find(step => step.id === 'browser_execution')['timeout-minutes'], undefined);
  // Replay the December menu incident's 149m51 setup against the step budget.
  const stalled = workflow.jobs.browser.steps.find(step => step.uses?.startsWith('actions/setup-node@'));
  const interrupted = 149 * 60 + 51 > stalled['timeout-minutes'] * 60 && !stalled['continue-on-error'];
  const {state} = aggregate();
  if (interrupted) delete state.evidence['phone-webkit-2'];
  assert.throws(() => verifyResults(state), /Missing or extra/);
});

test('historical inputs are pinned and missing, corrupted or unknown failures block core', () => {
  assert.equal(historicalInputs(['all']).size, 6);
  assert.equal(historicalInputs(['quick-saves']).size, 4);
  assert.equal(historicalInputs(['cards']).size, 0);
  const unavailable = () => { throw Error('Missing history'); };
  assert.throws(() => prepareHistory(['all'], unavailable), /Missing history/);
  const fake = (args, input) => {
    if (args[0] === 'ls-tree')
      return Buffer.from(args.slice(4).map(file => '100644 blob ' + source + '\t' + file).join('\n'));
    assert.equal(input, source + '\n');
    return Buffer.from(args[1] === '--batch-check' ? source + ' blob 3\n' : source + ' blob 3\nbad\n');
  };
  assert.throws(() => prepareHistory(['actors'], fake), /identity mismatch/);
  const timeout = "fatal: unable to access 'https://github.com/example/project/': SSL connection timeout";
  for (const message of [timeout, 'missing object', 'timed out', 'bad digest', 'unexpected error', timeout + '\nfatal: corrupt object']) {
    let calls = 0;
    assert.throws(() => fetchHistory([source], () => { calls++; throw Error(message); }, () => {}));
    assert.equal(calls, message === timeout ? 2 : 1);
  }
  const attempts = [], warnings = [];
  fetchHistory([source], (...args) => {
    attempts.push(args);
    if (attempts.length === 1) throw Error(timeout);
  }, message => warnings.push(message));
  assert.equal(warnings.length, 1);
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[0], attempts[1]);
});

test('expansion requires measured free capacity for the exact full source with core and other work reserved', () => {
  const selection = { source, ref:context.ref, plan:impact };
  const review = { source, quota:20, reserved:1, reviewed:true, stable:true, storageAndCostApproved:true,
    queueMinutes:2, savingsMinutes:12 };
  for (const raw of [undefined, '', 'malformed', 'null']) assert.equal(fullShardCount(selection, raw), 4);
  for (const patch of [{quota:19},{reserved:2},{reserved:0},{reviewed:false},{stable:false},{storageAndCostApproved:false},
    {source:'b'.repeat(40)},{savingsMinutes:2},{queueMinutes:-1},{queueMinutes:'0'}])
    assert.equal(fullShardCount(selection, JSON.stringify({...review,...patch})), 4);
  assert.equal(fullShardCount(selection, JSON.stringify(review)), 6);
  for (const patch of [{plan:docs}, {rollback:true}, {ref:'refs/heads/codex/verify/repair/44/1/' + source}])
    assert.equal(fullShardCount({...selection,...patch}, JSON.stringify(review)), 4);
  for (const invalid of [1, 2, 5, '6', null]) assert.throws(() => selectedMatrix(impact, invalid));
  assert.throws(() => selectedMatrix(docs, 6));
});

test('Everyday can use six reviewed shards per profile without changing scope or losing a job',()=>{
  const plan={...impact,tier:'focused',severity:'moderate',everyday:{broad:true}};
  const selection={source,ref:context.ref,plan,purpose:'final'};
  const capacity=JSON.stringify({source,quota:20,reserved:1,reviewed:true,stable:true,
    storageAndCostApproved:true,queueMinutes:2,savingsMinutes:12});
  assert.equal(fullShardCount(selection,capacity),6);
  for(const override of [{rollback:true},{purpose:'diagnostic'},{plan:{...plan,everyday:null}},
    {plan:{...plan,coreGroups:[]}},{plan:{...plan,candidate:'f'.repeat(40)}}])
    assert.equal(fullShardCount({...selection,...override},capacity),4);
  for(const patch of [{quota:19},{reserved:2},{storageAndCostApproved:false},{stable:false},{savingsMinutes:2}])
    assert.equal(fullShardCount(selection,JSON.stringify({...JSON.parse(capacity),...patch})),4);
  assert.equal(fullShardCount(selection),4);
  assert.equal(selectedMatrix(plan).length,12);
  const {state,keys}=aggregate(plan,6);
  assert.equal(keys.length,19);
  assert.deepEqual(verifyResults(state),keys.sort());
  assert.throws(()=>verifyResults({...state,selection:{plan,fullShards:4}}));
  delete state.evidence['phone-webkit-6'];
  assert.throws(()=>verifyResults(state));
  assert.throws(()=>selectedMatrix({...plan,everyday:null},6));
});

test('expanded scheduling preserves exact coverage and cannot be confused with a historical matrix', () => {
  const {state,keys} = aggregate(impact, 6);
  const matrix = selectedMatrix(impact, 6);
  assert.equal(matrix.length, 18);
  for (const project of PROFILES) {
    const jobs = matrix.filter(job => job.project === project);
    const cases = jobs.map(job => ({ id:exactId(job.key), file:'ui.spec.js' }));
    const partition = timedPartition(cases, project, 6);
    const schedules = schedulingReceipts(partition, project);
    for (const [index, job] of jobs.entries()) {
      const expected = partition[index].cases.map(test => test.id);
      const identity = {...job, expected, schedule:schedules[index], inventory:index ? undefined : cases.map(test => test.id)};
      state.evidence[job.key].browser = executionReceipt(identity, [start(identity), outcome(expected[0]), end]);
    }
  }
  assert.deepEqual(verifyResults(state), keys.sort());
  assert.throws(() => verifyResults({...state,selection:{plan:impact}}), /Missing or extra/);
  const key = 'phone-webkit-6';
  const check = state.evidence[key];
  delete state.evidence[key];
  assert.throws(() => verifyResults(state), /Missing or extra/);
  state.evidence[key] = check;
  check.browser.schedule.assignmentSha256 = digest('5');
  assert.throws(() => verifyResults(state), /scheduling snapshots disagree/);
});

test('aggregate fails closed for missing, skipped, wrong-run, wrong-attempt or wrong-package evidence', () => {
  const { keys, state } = aggregate();
  assert.deepEqual(verifyResults(state), keys.sort(), 'Successful siblings can come from the prior same-run attempt.');
  for (const change of [{scope:'skipped'},{core:'failure'},{browser:'cancelled'},{browser:'skipped'},
    {packageJob:'skipped'},{archiveSha256:digest('4')},{planSha256:digest('4')}]) {
    assert.throws(() => verifyResults({...state,...change}));
  }
  const key = keys.find(id => id !== 'core');
  const { [key]:shard, ...other } = state.evidence;
  assert.throws(() => verifyResults({ ...state, evidence:other }), /Missing or extra/);
  assert.throws(() => verifyResults({ ...state, evidence:{...state.evidence, extra:shard} }), /Missing or extra/);
  for (const change of [{attempt:'3'},{run:'76'},{commit:'b'.repeat(40)},{packageSha256:null},{archiveSha256:null},{result:'skipped'}])
    assert.throws(() => verifyResults({ ...state, evidence:{...other,[key]:{...shard,...change}} }), /Mismatched evidence/);
});

test('aggregate recomputes complete browser coverage from a same-package failed-case replay', () => {
  const {state, keys} = aggregate();
  const job = selectedMatrix(impact)[0];
  const earlier = state.evidence[job.key];
  const failed = earlier.browser.expected[0];
  const passed = exactId('passes on the first attempt');
  const scheduledSkip = approvedSkips[job.project][0];
  const originalArgs = { ...job, expected: [failed, passed, scheduledSkip],
    inventory: [...earlier.browser.inventory, passed, scheduledSkip],
    timing: { run: earlier.run, attempt: earlier.attempt, source: earlier.commit } };
  const originalBrowser = executionReceipt(originalArgs, [start(originalArgs), outcome(failed, 'failed'), outcome(passed),
    outcome(scheduledSkip, 'skipped'), { type: 'end', status: 'failed' }]);
  const initial = { ...earlier, browser: originalBrowser, result: 'failed' };
  const current = { ...earlier, attempt: context.attempt };
  const replayArgs = { project: job.project, shard: '1/1', expected: [failed], inventory: [failed],
    timing: { run: current.run, attempt: current.attempt, source: current.commit } };
  const replay = executionReceipt(replayArgs, [start(replayArgs), outcome(failed), end]);
  const browser = mergeBrowserRetry(initial, replay, current, job);
  const accepted = { ...current, browser, browserRetry: { initial, replay } };
  const verify = (receipt = accepted) => verifyResults({ ...state, evidence: { ...state.evidence, [job.key]: receipt } });
  assert.deepEqual(verify(), keys.sort());
  assert.deepEqual(browser.passed, [failed, passed].sort());
  assert.deepEqual(browser.skipped, [scheduledSkip]);
  assert.deepEqual(initial.browser.failed, [failed]);

  const invalid = [
    check => { check.browserRetry.initial.commit = 'c'.repeat(40); },
    check => { check.browserRetry.initial.run = '78'; },
    check => { check.browserRetry.initial.attempt = '2'; },
    check => { check.browserRetry.initial.archiveSha256 = digest('5'); },
    check => { check.browserRetry.initial.planSha256 = digest('5'); },
    check => { check.browserRetry.initial.browser.missing.push(passed); },
    check => { check.browserRetry.initial.browser.duplicates.push(passed); },
    check => { check.browserRetry.initial.browser.timing.attempt = '2'; },
    check => { check.browserRetry.replay.timing.attempt = '1'; },
    check => { check.browserRetry.replay.passed = []; check.browserRetry.replay.failed = [failed]; },
    check => {
      const actual = { ...replayArgs, expected: [passed], inventory: [passed] };
      check.browserRetry.replay = executionReceipt(actual, [start(actual), outcome(passed), end]);
    },
    check => {
      const actual = { ...replayArgs, expected: [scheduledSkip], inventory: [scheduledSkip] };
      check.browserRetry.replay = executionReceipt(actual, [start(actual), outcome(scheduledSkip, 'skipped'), end]);
    },
    check => { check.browser.passed.pop(); },
  ];
  for (const edit of invalid) {
    const changed = structuredClone(accepted);
    edit(changed);
    assert.throws(() => verify(changed));
  }
});

test('a reviewed fixture repair uses a fresh core receipt and the exact authorized comparison', () => {
  const {state} = aggregate();
  const parent = 'b'.repeat(40), baseline = 'c'.repeat(40), control = 'd'.repeat(40);
  const ref = 'refs/heads/codex/verify/repair/244/1/' + source;
  const repair = {schema:1, source, parent, parentRun:'201', parentAttempt:'1', control, run:'244', attempt:'1',
    reviewCommit:'e'.repeat(40),reviewSha256:digest('8'),ref:'codex/test-repair-compare/201/1/' + parent + '/' + source +
      '/review/' + 'e'.repeat(40) + '/' + digest('8'), artifactId:'9', artifactBytes:512,
    artifactSha256:digest('1'), comparisonSha256:digest('2'), provenanceSha256:digest('3'),
    baseline, archiveSha256:state.archiveSha256, packageSha256:state.packageSha256,
    countsByOrigin:{parent:100,successor:20,unobserved:0},originalFailedCaseIds:{'phone-webkit':[exactId('combat')]}};
  const input = {...state, context:{...context,ref}, browser:'skipped', repair,
    selection:{plan:impact, purpose:'final',publishedBase:baseline}, evidence:{core:state.evidence.core}};
  assert.deepEqual(verifyResults(input),['core']);
  for (const delta of [{context}, {repair:null}, {evidence:{}}, {core:'skipped'}, {browser:'failure'},
    {selection:{...input.selection, rollback:true}}, {packageSha256:digest('9')},
    {selection:{...input.selection,plan:docs}}, {repair:{...repair,attempt:'2'}}]) {
    assert.throws(()=>verifyResults({...input,...delta}));
  }
});

test('intentional scope skips package and browser, and still requires the core receipt', () => {
  const { state } = aggregate(docs);
  assert.deepEqual(verifyResults(state), ['core']);
  assert.throws(() => verifyResults({...state, evidence:{}}), /Missing or extra/);
  assert.throws(() => verifyResults({...state, packageJob:'success'}), /selected verification job/);
  assert.throws(() => verifyResults({...state, browser:'success'}), /selected verification job/);
});

test('browser execution detects a missing test, duplicate attempts and identities outside discovery', () => {
  const passed = exactId('passed');
  const other = exactId('other');
  const job = { project:'phone-webkit', shard:'1/1', expected:[passed], inventory:[passed] };
  const report = (...events) => executionReceipt(job, events);
  verifyExecution(report(start(job), outcome(passed), end), job);
  const missing = report(start(job), end);
  assert.deepEqual(missing.missing, [passed]);
  const duplicate = report(start(job), outcome(passed), outcome(passed, 'passed', 1), end);
  assert.deepEqual(duplicate.duplicates, [passed]);
  assert.deepEqual(duplicate.retried, [passed]);
  const unexpected = report(start(job), outcome(passed), outcome(other), end);
  assert.deepEqual(unexpected.unexpected, [other]);
  for (const evidence of [missing, duplicate, unexpected, report(start(job), outcome(passed, 'passed', 1), end),
    report(start(job), outcome(passed)), report({ ...start(job), retries:1 }, outcome(passed), end),
    report({ ...start(job), ids:[other] }, outcome(passed), end),
    report(start(job), outcome(passed), { type:'error', details:'private' }, end)])
    assert.throws(() => verifyExecution(evidence, job), /Incomplete or unsuccessful/);
  const failed = report(start(job), { ...outcome(passed, 'timedOut'), error:'private', title:'private' },
    { type:'end', status:'failed' });
  assert.deepEqual(failed.failed, [passed]);
  assert.equal(failed.status, 'failed');
  assert.doesNotMatch(JSON.stringify(failed), /private/);
});

test('browser skips require an approved exact case in the current profile', () => {
  const [approved] = approvedSkips['phone-webkit'];
  const [unapproved] = approvedSkips['desktop-chromium'];
  assert.deepEqual(Object.keys(approvedSkips).sort(), [...PROFILES].sort());
  for (const ids of Object.values(approvedSkips)) assert.equal(new Set(ids).size, ids.length);
  for (const [id, valid] of [[approved, true], [unapproved, false], [exactId('new-skip'), false]]) {
    const job = { project:'phone-webkit', shard:'1/1', expected:[id], inventory:[id] };
    const receipt = executionReceipt(job, [start(job), outcome(id, 'skipped'), end]);
    if (valid) verifyExecution(receipt, job);
    else assert.throws(() => verifyExecution(receipt, job), /require explicit approval/);
  }
});

test('browser aggregate requires complete disjoint native and timed shard inventories', () => {
  const minor = { ...docs, tier:'focused', ui:true, suites:['canary'] };
  for (const plan of [minor, { ...minor, severity:'moderate' }, impact]) {
    const { state } = aggregate(plan);
    const [first, second] = selectedMatrix(plan).filter(job => job.project === 'phone-webkit');
    const firstReceipt = state.evidence[first.key].browser;
    assert(verifyResults(state).includes(first.key));
    firstReceipt.inventory.push(exactId('silently-missing'));
    assert.throws(() => verifyResults(state), /union differs from unsharded discovery/);
    firstReceipt.inventory.pop();
    delete state.evidence[first.key].browser;
    assert.throws(() => verifyResults(state), /Missing or invalid browser receipt/);
    state.evidence[first.key].browser = firstReceipt;
    if (second) {
      const secondReceipt = state.evidence[second.key].browser;
      const emptyShard = { ...second, expected:[] };
      state.evidence[second.key].browser = executionReceipt(emptyShard, [start(emptyShard), end]);
      assert.throws(() => verifyResults(state), /union differs from unsharded discovery/);
      firstReceipt.inventory = firstReceipt.inventory.filter(id => id !== secondReceipt.expected[0]);
      assert(verifyResults(state).includes(second.key), 'The discovered native split can legitimately assign an empty shard.');
      firstReceipt.inventory.push(secondReceipt.expected[0]);
      state.evidence[second.key].browser = secondReceipt;
      secondReceipt.expected = firstReceipt.expected;
      secondReceipt.passed = firstReceipt.passed;
      assert.throws(() => verifyResults(state), /Browser shards overlap/);
    }
  }
});

test('package verification rejects stale source, altered offline bytes, and extra harness files', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-ci-verify-'));
  t.after(() => fs.rmSync(directory, { recursive:true, force:true }));
  const hash = input => createHash('sha256').update(input).digest('hex');
  const put = (name, value) => fs.writeFileSync(path.join(directory, name), value);
  const game = 'console.log("static")';
  const bundle = 'vendor/game-' + hash(game) + '.js';
  const files = [];
  function add(url, content) {
    put(url, content);
    files.push({ url, bytes:Buffer.byteLength(content), sha256:hash(content) });
  }
  fs.mkdirSync(path.join(directory, 'vendor'));
  add('index.html', '<script defer src="' + bundle + '"></script>');
  add(bundle, game);
  add('manifest.webmanifest', '{}');
  put('release.json', JSON.stringify({commit:source,htmlSha256:files[0].sha256}));
  put('service-worker.js', 'const worker = true;');
  put('offline-manifest.json', JSON.stringify({ version:digest('b'), bytes:files.reduce((sum,f) => sum + f.bytes,0), files }));
  assert.equal(verifyPackage(directory, source).entries, 3);
  assert.throws(() => verifyPackage(directory, 'c'.repeat(40)), /Malformed publication/);
  put(bundle, game + '\n');
  assert.throws(() => verifyPackage(directory, source), /failed integrity/);
  put(bundle, game);
  fs.mkdirSync(path.join(directory, '__dev'));
  put('__dev/commands.js', 'fixture');
  assert.throws(() => verifyPackage(directory, source), /Unexpected package entry/);
});

const caseId = '6cacfa4b79c1be8f210f-0b289ef9b1712b555bdd';
const browserRef = 'refs/heads/codex/check/';

test('diagnostic refs decode only bounded exact IDs and have no publication path', () => {
  const second = '0'.repeat(20) + '-' + '2'.repeat(20);
  const valid = branchRequest(browserRef + 'phone-webkit/' + caseId + '/' + second);
  assert.deepEqual(valid, {parent:false,profile:'phone-webkit',ids:[caseId,second],browser:'webkit'});
  assert.equal(branchRequest(browserRef + 'parent/desktop-chromium/' + caseId).parent, true);
  for (const ref of [browserRef+'webkit/'+caseId, browserRef+'phone-webkit', browserRef+'phone-webkit/--grep',
    browserRef+'phone-webkit/'+caseId+'/'+caseId, browserRef+'phone-webkit/%24%28cmd%29',
    browserRef+'phone-webkit/'+Array.from({length:7},(_,i)=>digest(String(i)).slice(0,20)+'-'+second.slice(21)).join('/'),
    'refs/heads/codex/verify/phone-webkit/'+caseId, 'refs/pull/4/merge'])
    assert.throws(() => branchRequest(ref));
  const workflow = yaml.parse(fs.readFileSync(path.resolve(__dirname,'../../.github/workflows/browser-check.yml'),'utf8'));
  assert.deepEqual(workflow.on, {push:{branches:['codex/check/**']}});
  assert.deepEqual(workflow.permissions,{contents:'read'});
  const job = workflow.jobs.check;
  assert.equal(job.environment, undefined);
  assert.equal(job.permissions, undefined);
  assert.equal(job['runs-on'], 'ubuntu-24.04');
  assert.equal(job.steps.filter(step => step.uses?.includes('actions/checkout@')).length,2);
  assert(job.steps.filter(step => step.uses?.includes('actions/checkout@')).every(step => step.with['persist-credentials'] === false));
  assert.equal(job.steps.find(step => step.name === 'Run exact case selection')['continue-on-error'], undefined);
  assert(!job.steps.some(step => /(?:pages|verified-candidate|verified-game-package)/.test(step.uses || step.with?.name || '')));
});

test('diagnostic checkout pins the actual head or one harness-only parent', t => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'bw-diagnostic-git-'));
  t.after(() => fs.rmSync(directory,{recursive:true,force:true}));
  const git = (...args) => execFileSync('git',args,{cwd:directory,encoding:'utf8'}).trim();
  const add = (name, content) => {
    fs.mkdirSync(path.dirname(path.join(directory,name)),{recursive:true});
    fs.writeFileSync(path.join(directory,name),content);
    git('add','--',name);
  };
  const commit = message => {
    git('-c','user.name=CI test','-c','user.email=ci@example.invalid','commit','--quiet','-m',message);
    return git('rev-parse','HEAD');
  };
  git('init','--quiet');
  add('game/src/game.js','Original game\n');
  const original = commit('Original');
  add('.github/workflows/browser-check.yml','on: push\n');
  add('game/test/browser-check.js','Diagnostic harness\n');
  const harness = commit('Diagnostic harness');
  const env = { GITHUB_EVENT_NAME:'push', GITHUB_SHA:harness, GITHUB_REF:browserRef+'parent/phone-webkit/'+caseId };
  assert.equal(settings(env,directory).source,original);
  assert.equal(settings({...env,GITHUB_REF:browserRef+'phone-webkit/'+caseId},directory).source,harness);
  assert.throws(() => settings({...env,GITHUB_SHA:original},directory),/workflow SHA/);
  assert.throws(() => settings({...env,GITHUB_EVENT_NAME:'workflow_dispatch'},directory),/require a branch push/);
  add('.github/workflows/browser-check.yml','on:\n  push:\n');
  add('game/src/game.js','Changed game\n');
  assert.throws(() => settings({...env,GITHUB_SHA:commit('Disallowed source change')},directory),/only the diagnostic harness/);
});

test('a final candidate checks the live revision before launching expensive jobs', async () => {
  const live = 'b'.repeat(40);
  const read = async () => ({ commit:live });
  assert.equal(await finalPublishedBase(source, read, (base, next) => base === live && next === source), live);
  assert.equal(await finalPublishedBase(live, read, () => false), live);
  await assert.rejects(finalPublishedBase(source, read, () => false), /ancestor/);
  await assert.rejects(finalPublishedBase(source, async () => { throw Error('Pages unavailable'); }), /Pages unavailable/);
});
