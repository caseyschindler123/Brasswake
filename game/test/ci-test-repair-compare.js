const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync, spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { verifyExecution } = require('./browser-execution');
const { reconcileSetup } = require('./setup-recovery');
const { finalPublishedBase, selectedMatrix, validateImpact, verifyPackage, workflowContext } = require('./ci-verify');
const { isSHA } = require('./deployment-baseline');
const { graph, sourceTree } = require('./impact-graph');
const { readCases } = require('./repair-validation');
const { PROFILES } = require('./scope-policy');
const approvedSkips = require('./browser-approved-skips.json');

const repository = 'caseyschindler123/Brasswake';
const root = path.resolve(__dirname, '../..');
const work = path.join(root, 'work/test-repair-comparison');
const output = path.join(work, 'diagnostic');
const handoff = path.join(work, 'handoff');
const payload = path.join(work, 'child-package');
const { reportKind,parseRef,diagnosticSummary,publicationSummary } = require('./test-repair-projection');
const positive = /^[1-9]\d*$/;
const digest = /^[a-f0-9]{64}$/;
const number = value => typeof value === 'string' && positive.test(value);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding:'utf8' }).trim();
const sortIds = cases => cases.map(test => test.id).sort();

function write(file, object) {
  fs.mkdirSync(path.dirname(file), { recursive:true });
  fs.writeFileSync(file, JSON.stringify(object, null, 2) + '\n');
}

function validateRequest(request) {
  assert(request?.schema === 1 && number(request.run) && number(request.attempt) &&
    [request.parent, request.child, request.harness].every(value => typeof value === 'string' && isSHA(value)) &&
    new Set([request.harness, request.parent, request.child]).size === 3, 'Invalid exact comparison request.');
  if (request.review) assert(isSHA(request.review.commit) && digest.test(request.review.sha256) &&
    ![request.parent,request.child,request.harness].includes(request.review.commit),'Invalid independent review reference.');
  return request;
}

function refRequest(env = process.env) {
  assert(env.GITHUB_EVENT_NAME === 'push' && env.GITHUB_REPOSITORY === repository,
    'Diagnostic comparison requires a branch push in the project repository.');
  return validateRequest({ schema:1, ...parseRef(env.GITHUB_REF), harness:env.GITHUB_SHA });
}

function validateCheckouts(request, checkout = root) {
  assert.equal(git(checkout, 'rev-parse', 'HEAD'), request.harness, 'Diagnostic harness SHA changed.');
  assert.equal(git(checkout, 'status', '--porcelain', '--untracked-files=no'), '', 'Tracked control source changed.');
  assert.equal(git(checkout, 'show', '-s', '--format=%P', request.child), request.parent,
    'The repair must have the official source as its sole direct parent.');
  const diff = git(checkout, 'diff', '--name-status', '--no-renames', request.parent, request.child, '--').split('\n');
  const leaf = /^M\t(game\/test\/browser\/([a-z0-9-]+)\.js)$/.exec(diff[0]);
  assert(diff.length === 1 && leaf, 'A repair requires exactly one existing browser fixture file.');
  const [, file, suite] = leaf;
  for (const source of [request.parent, request.child]) {
    assert.deepEqual(graph(sourceTree(source, checkout)).impact(file), { suites:[suite], modules:[], groups:[], integrations:[] },
      'A repair must affect just its registered browser suite.');
  }
  return { file, suite };
}

// Optional semantic admission for the owner of a reviewed reuse study. The
// collected observations remain diagnostic even when the syntax is admitted.
function gitFacts(request, checkout = root) {
  const { file } = validateCheckouts(request, checkout);
  const beforeTree = sourceTree(request.parent,checkout);
  const afterTree = sourceTree(request.child,checkout);
  const mode = commit => git(checkout,'ls-tree',commit,'--',file).split(' ')[0];
  return {
    parent:request.parent, successor:request.child, parents:[request.parent], beforeTree, afterTree,
    changes:[{path:file, status:'M', oldMode:mode(request.parent), newMode:mode(request.child),
      before:beforeTree.code.get(file), after:afterTree.code.get(file)}],
  };
}

function reviewedScope(request, review, checkout = root, admit) {
  const prove = admit || require('./fixture-reuse').admitFixtureReuse;
  return prove({git:gitFacts(request,checkout),review});
}

const gh = (...args) => JSON.parse(execFileSync('gh', ['api', ...args], { encoding:'utf8', maxBuffer:8*1024*1024 }));
const apiPath = request => 'repos/' + repository + '/actions/runs/' + request.run;
const numbered = value => positive.test(String(value));
const jobName = ({ project, shard }) => 'verify browser (' + project + ', ' + shard + ')';
const matrix = () => selectedMatrix({ ui:true, tier:'full' });

function reviewEvidence(request, checkout = root) {
  const pinned = request.review;
  const file = 'game/test/release-reviews/'+request.child+'.json';
  const ref = 'refs/remotes/origin/codex/repair-review-input/'+request.harness+'/'+request.child;
  assert.equal(git(checkout,'show','-s','--format=%P',pinned.commit),request.harness,
    'The review must descend directly from the pinned control revision.');
  git(checkout,'merge-base','--is-ancestor',pinned.commit,ref);
  const changed = git(checkout,'diff','--name-status','--no-renames',request.harness,pinned.commit,'--');
  assert.equal(changed,'A\t'+file,'The independent review must add only the named review file.');
  assert(git(checkout,'ls-tree',pinned.commit,'--',file).startsWith('100644 blob '),'Review must be an ordinary Git blob.');
  const bytes = execFileSync('git',['show',pinned.commit+':'+file],{cwd:checkout,maxBuffer:128*1024});
  assert.equal(hash(bytes),pinned.sha256,'Independent review digest differs.');
  return { binding:{...pinned,base:request.harness,file}, bytes };
}

function readReview(request, file = path.join(work,'review','review.json')) {
  const raw = fs.readFileSync(file);
  assert(request.review && hash(raw) === request.review.sha256,'Independent review digest differs.');
  const doc = JSON.parse(raw);
  assert(doc.schema === 1 && doc.review?.parent === request.parent && doc.review.successor === request.child &&
    number(doc.negativeRun?.id) && number(doc.negativeRun?.attempt), 'Review identifies a different transition or no-op run.');
  return doc;
}

function collectNegative(doc) {
  const { negative } = doc.review;
  const { id, attempt } = doc.negativeRun;
  const endpoint = 'repos/'+repository+'/actions/runs/'+id;
  const run = gh(endpoint);
  const ref = 'refs/heads/codex/check/'+negative.profile+'/'+negative.caseIds.join('/');
  assert(run.repository?.full_name === repository && run.head_repository?.full_name === repository &&
    String(run.id) === id && String(run.run_attempt) === attempt && run.head_sha === negative.source &&
    'refs/heads/'+run.head_branch === ref && run.path === '.github/workflows/browser-check.yml' &&
    run.status === 'completed' && run.conclusion === 'failure' && run.event === 'push',
  'Expected the actual terminal exact no-op control run.');
  const { jobs } = gh(endpoint+'/attempts/'+attempt+'/jobs?per_page=100');
  const [job] = jobs;
  assert(jobs.length === 1 && job.name === 'check' && String(job.run_id) === id &&
    String(job.run_attempt) === attempt && job.head_sha === negative.source &&
    job.status === 'completed' && job.conclusion === 'failure', 'No-op check job is stale or incomplete.');
  const { artifacts } = gh(endpoint+'/artifacts?per_page=100');
  const exact = artifacts.filter(item=>item.name === 'exact-browser-diagnostic' && !item.expired);
  const [artifact] = exact;
  assert(exact.length === 1 && numbered(artifact.id) && /^sha256:[a-f0-9]{64}$/.test(artifact.digest || '') &&
    String(artifact.workflow_run?.id) === id && artifact.workflow_run?.head_sha === negative.source,
  'No-op report does not belong to its official source run.');
  const binding = { source:run.head_sha, harness:run.head_sha };
  return { run:{id,attempt,latestAttempt:attempt, ...binding, repository, workflow:run.path,
      event:run.event,status:run.status,conclusion:run.conclusion,ref},
    job:{id:String(job.id),attempt,status:job.status,conclusion:job.conclusion},
    artifact:{id:String(artifact.id),digest:artifact.digest.slice(7),name:artifact.name,run:id,attempt,...binding} };
}

function collectOfficial(request) {
  const endpoint = apiPath(request);
  const run = gh(endpoint);
  const attempt = gh(endpoint + '/attempts/' + request.attempt);
  for (const info of [run, attempt]) {
    assert(String(info.id) === request.run && String(info.run_attempt) === request.attempt &&
      info.head_sha === request.parent && info.path === '.github/workflows/verify.yml' &&
      info.event === 'push' && info.status === 'completed' && info.conclusion === 'failure' &&
      info.repository?.full_name === repository && info.head_repository?.full_name === repository,
    'The requested source must be the current completed failing attempt of the official verification workflow.');
  }
  const jobs = gh(endpoint + '/attempts/' + request.attempt + '/jobs?per_page=100', '--paginate', '--slurp')
    .flatMap(page => page.jobs);
  const expected = ['scope', 'package', 'core', ...matrix().map(jobName), 'Verify complete coverage'];
  assert.deepEqual(jobs.map(job => job.name).sort(), expected.sort(), 'Official job roster differs from full verification.');
  const statuses = Object.fromEntries(jobs.map(job => {
    assert(numbered(job.id) && String(job.run_id) === request.run && String(job.run_attempt) === request.attempt &&
      job.head_sha === request.parent && job.status === 'completed' &&
      ['success','failure'].includes(job.conclusion), 'An official job is absent, stale or incomplete.');
    return [job.name, { id:String(job.id), status:job.conclusion }];
  }));
  assert(['scope','package','core'].every(name => statuses[name].status === 'success') &&
    statuses['Verify complete coverage'].status === 'failure' &&
    matrix().some(job => statuses[jobName(job)].status === 'failure'), 'Expected an otherwise complete browser failure.');
  assert.equal(new Set(jobs.map(job => job.id)).size, jobs.length, 'Duplicate official job ID.');
  const artifacts = gh(endpoint + '/artifacts?per_page=100', '--paginate', '--slurp').flatMap(page => page.artifacts);
  const required = ['bw-selection','verified-game-package','bw-check-core', ...matrix().map(job => 'bw-check-' + job.key)];
  const selected = Object.fromEntries(required.map(name => {
    const matches = artifacts.filter(item => item.name === name && !item.expired);
    const [artifact] = matches;
    assert(matches.length === 1 && numbered(artifact.id) && /^sha256:[a-f0-9]{64}$/.test(artifact.digest || '') &&
      String(artifact.workflow_run?.id) === request.run &&
      artifact.workflow_run?.head_sha === request.parent, 'Missing authentic parent artifact ' + name);
    return [name, { id:String(artifact.id), digest:artifact.digest.slice(7) }];
  }));
  assert(!artifacts.some(artifact => artifact.name === 'verified-candidate' && !artifact.expired),
    'The failed study source already advertises a final verification artifact.');
  const official = { request, workflow:run.path, headBranch:run.head_branch, jobs:statuses, artifacts:selected };
  if (request.attempt === '2') {
    const previous = gh(endpoint + '/attempts/1');
    assert(String(previous.id) === request.run && previous.run_attempt === 1 &&
      previous.repository?.full_name === repository && previous.head_repository?.full_name === repository &&
      previous.event === 'push' && previous.path === run.path && previous.head_sha === request.parent &&
      previous.head_branch === run.head_branch && attempt.head_branch === run.head_branch &&
      previous.status === 'completed' && previous.conclusion === 'failure','Wrong original verification attempt.');
    const first = gh(endpoint + '/attempts/1/jobs?per_page=100','--paginate','--slurp').flatMap(page=>page.jobs);
    assert(!artifacts.some(item=>item.name.startsWith('bw-browser-initial-')),
      'Case-level recovery cannot be used for cross-revision comparison.');
    official.recovery = reconcileSetup(request,matrix(),first,jobs,artifacts);
  } else assert.equal(request.attempt,'1','Unexpected parent attempt.');
  return official;
}

async function digestFile(file) {
  const hasher = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hasher.update(chunk);
  return hasher.digest('hex');
}

async function deterministicArchive(dist, executable = 'tar', retained) {
  const tar = spawn(executable,['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner',
    '--mode=a=rX','-cf','-','-C',dist,'.'], { stdio:['ignore','pipe','inherit'] });
  const exited = once(tar,'close');
  exited.catch(()=>{});
  const hasher = createHash('sha256');
  const file = retained && await fs.promises.open(retained,'wx');
  try {
    for await (const chunk of tar.stdout) {
      hasher.update(chunk);
      if (file) await file.writeFile(chunk);
    }
  } finally { if (file) await file.close(); }
  const [status] = await exited;
  assert.equal(status,0,'Canonical game archive could not be hashed.');
  return hasher.digest('hex');
}

function readInventory(checkout, profile, plan, suites = plan.suites) {
  const game = path.join(checkout, 'game');
  const cli = require.resolve('@playwright/test/cli', { paths:[game] });
  const report = JSON.parse(execFileSync(process.execPath, [cli,'test','--project='+profile,'--list','--reporter=json'],
    { cwd:game, env:browserEnvironment(plan, suites), encoding:'utf8', maxBuffer:16*1024*1024 }));
  const declarations = new Map();
  const visit = suite => {
    for (const spec of suite.specs || []) {
      assert(spec.tests.length === 1 && ['passed','skipped'].includes(spec.tests[0].expectedStatus),
        'A discovered test declares an unsupported expected outcome.');
      declarations.set(spec.id, spec.tests[0].expectedStatus === 'skipped');
    }
    for (const child of suite.suites || []) visit(child);
  };
  for (const suite of report.suites) visit(suite);
  return readCases(report, profile).map(({ statuses, ...test }) => {
    assert.equal(statuses.length, 0, 'Inventory must come from discovery without browser execution.');
    return { ...test, file:'game/test/browser/'+test.file, declaredSkip:declarations.get(test.id),
      skipped:approvedSkips[profile].includes(test.id) };
  }).sort((a,b) => a.id.localeCompare(b.id));
}

function browserEnvironment(plan, suites = plan.suites) {
  const env = { ...process.env };
  for (const key of Object.keys(env)) {
    if (/^(?:BW_|PLAYWRIGHT_JSON_|PW_TEST_|GITHUB_|ACTIONS_|NODE_OPTIONS$|NODE_PATH$)/i.test(key) ||
        /(?:TOKEN|SECRET|PASSWORD|API_KEY)$/i.test(key)) delete env[key];
  }
  return { ...env, CI:'true', BW_TEST_PORT:'8793', BW_UI_WORKERS:'1', BW_UI_SUITES:JSON.stringify(suites), BW_SCENES:JSON.stringify(plan.scenes),
    BW_SCENE_PROFILES:JSON.stringify(plan.sceneProfiles) };
}

function officialOutcomes(doc, original, request, inventories) {
  const { selection, packageReceipt, reported } = original;
  assert(request.attempt === '1' ? !doc.recovery : request.attempt === '2' && doc.recovery,
    'The parent attempt requires an authenticated installation history.');
  const packageSha = hash(JSON.stringify(packageReceipt.package));
  const archiveSha = packageReceipt.archiveSha256;
  const failed = {};
  const receiptKeys = ['core', ...matrix().map(job => job.key)].sort();
  assert.deepEqual(Object.keys(reported).sort(), receiptKeys, 'Original job receipt set is incomplete.');
  for (const key of receiptKeys) {
    const record = reported[key];
    const attempt = doc.recovery ? doc.recovery.origins['bw-check-'+key].attempt : request.attempt;
    assert(!record.browserRetry && record.schema === 1 && record.key === key && record.commit === request.parent &&
      record.run === request.run && record.attempt === attempt && record.planSha256 === original.planSha &&
      record.packageSha256 === packageSha && record.archiveSha256 === archiveSha, 'Official receipt mismatch: ' + key);
  }
  assert.equal(reported.core.result, 'passed');
  for (const profile of PROFILES) {
    const inventory = sortIds(inventories[profile]);
    const expected = [];
    const skipped = [];
    failed[profile] = [];
    for (const job of matrix().filter(job => job.project === profile)) {
      const { browser, result } = reported[job.key];
      const red = doc.jobs[jobName(job)].status === 'failure';
      assert(browser && Array.isArray(browser.passed) && Array.isArray(browser.failed) &&
        browser.status === (red ? 'failed' : 'passed') && result === browser.status &&
        (browser.failed.length > 0) === red, 'Official job outcome mismatch: ' + job.key);
      // Verify complete, once-only identity coverage while retaining the original failures.
      verifyExecution({ ...browser, status:'passed', passed:[...browser.passed, ...browser.failed], failed:[] }, job);
      if (job.shard === '1/4') assert.deepEqual([...browser.inventory].sort(), inventory);
      expected.push(...browser.expected);
      skipped.push(...browser.skipped);
      failed[profile].push(...browser.failed);
    }
    assert.deepEqual(expected.sort(), inventory, 'Official shards differ from exact unsharded discovery: ' + profile);
    assert.deepEqual(skipped.sort(),approvedSkips[profile].filter(id=>inventory.includes(id)).sort(),
      'Official skip outcomes differ from the approved profile inventory.');
  }
  validateImpact(selection.plan, request.parent, true);
  return failed;
}


function exactSide(role, source, checkout = root) {
  const directory = path.join(checkout, role);
  assert.equal(git(directory, 'rev-parse', 'HEAD'), source, 'Incorrect exact ' + role + ' checkout.');
  assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=no'), '', 'Changed tracked ' + role + ' checkout.');
  return directory;
}

function matchPackageBytes(parent, child) {
  const keep = ({ commit, ...rest }) => rest;
  assert.deepEqual(keep(parent.identity), keep(child.identity), 'Game packages differ outside the revision stamp.');
  assert.deepEqual(parent.files, child.files, 'Game file inventories differ.');
  const stamp = compact => {
    const parsed = JSON.parse(compact.release);
    assert.equal(parsed.commit, compact.identity.commit);
    const field = /"commit"\s*:\s*"([a-f0-9]{40})"/g;
    const matches = [...compact.release.matchAll(field)];
    assert.equal(matches.length, 1, 'Expected one exact revision field in release.json.');
    return compact.release.replace(field, text => text.replace(compact.identity.commit, '0'.repeat(40)));
  };
  assert.equal(stamp(parent), stamp(child), 'release.json differs outside its exact commit value.');
}

function packageSnapshot(checkout, source) {
  const dist = path.join(checkout,'game','dist');
  const stamp = json(path.join(dist,'release.json'));
  assert.equal(stamp.commit,source,'Compared archive was stamped with the wrong checkout.');
  const identity = verifyPackage(dist, source);
  const manifest = json(path.join(dist,'offline-manifest.json'));
  const files = [...manifest.files, ...['offline-manifest.json','service-worker.js'].map(url => {
    const bytes = fs.readFileSync(path.join(dist,url));
    return { url, bytes:bytes.length, sha256:hash(bytes) };
  })].sort((a,b) => a.url.localeCompare(b.url));
  return { identity, files, release:fs.readFileSync(path.join(dist,'release.json'),'utf8') };
}

async function loadOfficial(doc, directory) {
  const { request } = doc;
  const planFile = path.join(directory,'bw-selection','selection.json');
  const packageDir = path.join(directory,'verified-game-package');
  const selection = json(planFile);
  const planSha = hash(fs.readFileSync(planFile));
  const packageReceipt = json(path.join(packageDir,'package-receipt.json'));
  const context = workflowContext({
    GITHUB_EVENT_NAME:'push', GITHUB_SHA:request.parent, GITHUB_REF:'refs/heads/' + doc.headBranch,
    GITHUB_RUN_ID:request.run, GITHUB_RUN_ATTEMPT:request.attempt,
  });
  assert(selection.schema === 1 && selection.source === request.parent && selection.run === request.run &&
    selection.ref === context.ref && selection.purpose === 'final' && context.purpose === 'final' &&
    selection.full === true && selection.plan.tier === 'full' && selection.rollback === false &&
    selection.plan.ui === true && selection.plan.core === true &&
    selection.base === selection.publishedBase && selection.plan.base === selection.base && isSHA(selection.base),
  'Expected the official full, forward decision and published baseline.');
  assert(packageReceipt.run === request.run && packageReceipt.planSha256 === planSha &&
    packageReceipt.package.commit === request.parent &&
    packageReceipt.archiveSha256 === await digestFile(path.join(packageDir,'game.tar')),
  'Original package archive or metadata differs from official verification.');
  const reported = Object.fromEntries(['core', ...matrix().map(job => job.key)].map(key =>
    [key, json(path.join(directory,'bw-check-'+key,'result.json'))]));
  assert(Object.values(reported).every(check => !check.browserRetry),
    'A cross-revision fixture comparison requires unmixed attempt evidence.');
  return { selection, packageReceipt, planSha, reported };
}

function makeReplayPlan(parent, child, failed, suites) {
  const selections = {};
  for (const profile of PROFILES) {
    assert.deepEqual(child.inventory[profile], parent.inventory[profile], 'Case identity changed in ' + profile);
    assert.deepEqual(child.suite[profile], parent.suite[profile], 'Registered suite identity changed in ' + profile);
    assert(parent.suite[profile].every(test => parent.inventory[profile].some(full => full.id === test.id)),
      'Affected suite includes IDs outside full discovery in ' + profile);
    const required = new Set([...sortIds(parent.suite[profile]), ...failed[profile]]);
    const selected = parent.inventory[profile].filter(test => required.has(test.id));
    assert.equal(selected.length, required.size, 'Missing selected or failed ID for ' + profile);
    selections[profile] = selected;
  }
  return { suites, selections, failed };
}

async function prepare(request, official, original, leaf, locations,
  { live = finalPublishedBase, archive = deterministicArchive, childArchive } = {}) {
  assert.deepEqual(official.request, request, 'Official input identifies a different comparison.');
  const { plan, publishedBase } = original.selection;
  const baseline = await live(request.parent);
  assert.equal(publishedBase, baseline, 'The live published baseline moved since the full parent run.');
  const sides = Object.fromEntries(['parent','child'].map(role => {
    const checkout = locations[role];
    return [role, {
      package:packageSnapshot(checkout, request[role]),
      inventory:Object.fromEntries(PROFILES.map(profile => [profile, readInventory(checkout, profile, plan)])),
      suite:Object.fromEntries(PROFILES.map(profile => [profile, readInventory(checkout, profile, plan, [leaf.suite])])),
    }];
  }));
  assert.deepEqual(sides.parent.package.identity, original.packageReceipt.package,
    'Fresh parent does not match the authenticated official package.');
  matchPackageBytes(sides.parent.package, sides.child.package);
  for (const role of ['parent','child']) {
    sides[role].archiveSha256=await archive(path.join(locations[role],'game','dist'),undefined,
      role === 'child' ? childArchive : undefined);
    assert(digest.test(sides[role].archiveSha256),'Missing canonical archive digest.');
  }
  assert.equal(sides.parent.archiveSha256,original.packageReceipt.archiveSha256,
    'Fresh parent archive differs from the authenticated official archive.');
  const failed = officialOutcomes(official, original, request, sides.parent.inventory);
  if (official.recovery) {
    const failures = PROFILES.flatMap(profile=>failed[profile].map(id=>({profile,id})));
    assert(failures.length === 1 && sides.parent.suite[failures[0].profile].some(test=>test.id === failures[0].id),
      'Setup recovery requires one failure inside the repaired suite.');
  }
  const replay = makeReplayPlan(sides.parent, sides.child, failed, [leaf.suite]);
  return { request, leaf, baseline, official, plan, replay, sides, prior:original.reported };
}

function replayProfile(profile, prepared, checkout, directory) {
    assert(PROFILES.includes(profile),'Expected an existing native profile.');
    const game = path.join(checkout,'game');
    const cases = prepared.replay.selections[profile];
    // Use full discovery when a prior failure belongs to another suite.
    const wholeSuite = cases.length === prepared.sides.child.suite[profile].length &&
      cases.every(test => prepared.sides.child.suite[profile].some(entry => entry.id === test.id));
    const scope = wholeSuite ? prepared.replay.suites : prepared.plan.suites;
    const cli = path.join(game,'test/browser-check.js');
    const args = ['run','--profile',profile,...scope.flatMap(suite=>['--suite',suite]),
      ...(!wholeSuite ? cases.flatMap(test=>['--id',test.id]) : []),'--output',directory];
    const result = spawnSync(process.execPath, [cli,...args], {
      cwd:game, env:browserEnvironment(prepared.plan,scope), stdio:'inherit',
    });
    const resultFile = path.join(directory,'result.json');
    try {
      if (result.error) throw result.error;
      const receipt = json(resultFile);
      const { commit, htmlSha256 } = prepared.sides.child.package.identity;
      assert.deepEqual(receipt.release, { commit, htmlSha256 }, 'Executed package identity differs.');
      assert.deepEqual(sortIds(receipt.selected), sortIds(cases), 'Replay selected different exact test IDs.');
      const projectCases = readCases(json(path.join(directory,'playwright.json')), profile);
      assert.deepEqual(sortIds(projectCases), sortIds(cases), 'Replay did not observe every required case.');
      assert(projectCases.every(test=>test.statuses.length === 1), 'Replay omitted an outcome or retried a case.');
      const outcome = projectCases.map(({id,statuses})=>({id,status:statuses[0]}));
      const authorized = new Set(cases.filter(test=>test.skipped).map(test=>test.id));
      const observed = outcome.filter(test=>test.status === 'skipped').map(test=>test.id).sort();
      assert.deepEqual(observed,[...authorized].sort(),'Native skips differ from the authorized profile cases.');
      const passed = outcome.every(test=>test.status === (authorized.has(test.id) ? 'skipped' : 'passed'));
      assert.equal(result.status === 0, passed, 'Replay exit disagrees with recorded outcomes.');
      assert.equal(receipt.status, passed ? 'passed' : 'failed', 'Replay receipt disagrees with its native report.');
      return { status:passed ? 'passed' : 'failed', outcome,
        result:'child/replay/'+profile+'/result.json',
        resultSha256:hash(fs.readFileSync(resultFile)) };
    } catch(error) {
      return { status:'incomplete', detail:error.message };
    }
}


function emitOutput(name, value) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,name+'='+value+'\n');
}

function studyRun(env = process.env) {
  assert(positive.test(env.GITHUB_RUN_ID || '') && positive.test(env.GITHUB_RUN_ATTEMPT || ''),
    'A comparison report requires its own workflow run and attempt.');
  assert(typeof env.GITHUB_REF === 'string' && env.GITHUB_REF.startsWith('refs/heads/'),
    'A comparison report requires its exact workflow ref.');
  return { run:env.GITHUB_RUN_ID, attempt:env.GITHUB_RUN_ATTEMPT, ref:env.GITHUB_REF };
}

function originalRun(prepared) {
  const {request, official} = prepared;
  return { run:request.run, attempt:request.attempt, ref:'refs/heads/'+official.headBranch };
}

function provenance(prepared, successor, run) {
  const countsByOrigin = { parent:0, successor:0, unobserved:0 };
  const cases = PROFILES.flatMap(profile => {
    const prior = new Map();
    for (const job of matrix().filter(row=>row.project === profile)) {
      const { browser } = prepared.prior[job.key];
      const artifact = prepared.official.artifacts['bw-check-'+job.key];
      const producer = prepared.official.recovery?.origins['bw-check-'+job.key];
      for (const outcome of ['passed','failed','skipped']) {
        for (const id of browser[outcome])
          prior.set(id,{ outcome, origin:'parent', source:prepared.request.parent, ...originalRun(prepared),
            job:producer?.job || prepared.official.jobs[jobName(job)].id, artifact,
            ...(producer ? { producerAttempt:producer.attempt, latestJob:producer.latestJob } : {}) });
      }
    }
    const selected = new Set(sortIds(prepared.replay.selections[profile]));
    const child = successor[profile];
    const observed = new Map((child?.outcome || []).map(item=>[item.id,item.status]));
    return prepared.sides.child.inventory[profile].map(test => {
      const record = selected.has(test.id) ? {
        outcome:observed.get(test.id) || 'unobserved',
        origin:observed.has(test.id) ? 'successor' : 'unobserved',
        source:prepared.request.child, ...run,
        ...(observed.has(test.id) ? { result:child.result, resultSha256:child.resultSha256 } : {}),
      } : prior.get(test.id);
      assert(record,'Missing original case provenance.');
      countsByOrigin[record.origin]++;
      return { profile, ...test, ...record };
    });
  });
  return { countsByOrigin, cases };
}

function compact(reports) {
  return Object.fromEntries(Object.entries(reports).map(([profile, { outcome, ...status }])=>[profile,{
    ...status, recorded:outcome?.length || 0,
    ...(outcome ? {
      failed:outcome.filter(item=>!['passed','skipped'].includes(item.status)).map(item=>item.id),
      skipped:outcome.filter(item=>item.status === 'skipped').map(item=>item.id),
    } : {}),
  }]));
}

// Content projection for an independently authenticated caller. Neither this
// function nor the diagnostic workflow grants verification or release authority.
async function main([action, requestFile = path.join(work,'request.json'), reviewFile]) {
  if (action === 'ref') {
    const request = refRequest();
    validateCheckouts(request);
    write(requestFile,request);
    emitOutput('parent',request.parent);
    emitOutput('child',request.child);
    emitOutput('parent_run',request.run);
    emitOutput('has_review',Boolean(request.review));
    return;
  }
  const request = validateRequest(json(requestFile));
  if (action === 'admit') {
    assert(reviewFile,'Point to the reviewed scope and its exact blob hashes.');
    const admitted = reviewedScope(request,json(reviewFile));
    write(path.join(output,'reviewed-scope.json'),{ purpose:reportKind, ...admitted });
    return;
  }
  if (action === 'collect') {
    const official = collectOfficial(request);
    if (request.review) {
      const review = reviewEvidence(request);
      official.review=review.binding;
      fs.mkdirSync(path.join(work,'review'),{recursive:true});
      fs.writeFileSync(path.join(work,'review','review.json'),review.bytes);
    }
    write(path.join(work,'official-run.json'),official);
    write(path.join(output,'parent','official-run.json'),official);
    emitOutput('artifact_ids',Object.values(official.artifacts).map(item=>item.id).join(','));
    return;
  }
  if (action === 'collect-negative') {
    const control = collectNegative(readReview(request));
    write(path.join(work,'negative-run.json'),control);
    emitOutput('negative_run',control.run.id);
    emitOutput('negative_artifact',control.artifact.id);
    return;
  }
  const run = studyRun();
  const preparedFile = path.join(handoff,'prepared.json');
  if (action === 'prepare') {
    const leaf = validateCheckouts(request);
    const locations = Object.fromEntries(['parent','child'].map(role => [role,exactSide(role,request[role])]));
    const official = json(path.join(work,'official-run.json'));
    const original = await loadOfficial(official,path.join(work,'official'));
    fs.mkdirSync(payload,{recursive:true});
    const prepared = await prepare(request,official,original,leaf,locations,{childArchive:path.join(payload,'game.tar')});
    const copy = (from,to) => {
      fs.mkdirSync(path.dirname(to),{recursive:true});
      fs.copyFileSync(from,to);
    };
    if (request.review) {
      prepared.review = readReview(request).review;
      reviewedScope(request,prepared.review);
      copy(path.join(work,'review','review.json'),path.join(handoff,'review.json'));
      for (const name of ['source.json','browser/result.json','browser/playwright.json'])
        copy(path.join(work,'negative',name),path.join(handoff,'negative',name));
      copy(path.join(work,'negative-run.json'),path.join(handoff,'negative-run.json'));
    }
    prepared.comparisonRun = run;
    write(path.join(handoff,'request.json'),request);
    write(preparedFile,prepared);
    emitOutput('prepared_sha256',await digestFile(preparedFile));
    emitOutput('archive_sha256',prepared.sides.child.archiveSha256);
    for (const name of Object.keys(official.artifacts)) {
      const file = name === 'bw-selection' ? 'selection.json' :
        name === 'verified-game-package' ? 'package-receipt.json' : 'result.json';
      copy(path.join(work,'official',name,file),path.join(handoff,'official',name,file));
    }
    write(path.join(handoff,'comparison.json'),{
      schema:1, purpose:reportKind, status:'incomplete', harness:request.harness,
      parentSource:request.parent, successorSource:request.child, parentRun:originalRun(prepared), comparisonRun:run,
      publishedBaseline:prepared.baseline, leaf, originalFailedCaseIds:prepared.replay.failed,
      approvedSkipPolicySha256:hash(fs.readFileSync(require.resolve('./browser-approved-skips.json'))),
      successorPackage:{ archiveSha256:prepared.sides.child.archiveSha256, identity:prepared.sides.child.package.identity },
      byteComparison:{ equalOutsideReleaseCommit:true, parentArchiveSha256:prepared.sides.parent.archiveSha256,
        parentIdentity:prepared.sides.parent.package.identity, comparedFiles:prepared.sides.parent.package.files.length+1 },
      parent:{ evidence:'official-full-run', results:'parent/official-outcomes.json' },
      child:null, admission:'independent-reviewed-negative-required',
    });
    for (const role of ['parent','child'])
      copy(path.join(locations[role],'game','dist','offline-manifest.json'),path.join(handoff,role+'-manifest.json'));
    return;
  }
  assert(['profile','finish'].includes(action),'Expected ref, collect, collect-negative, admit, prepare, profile or finish.');
  assert(digest.test(process.env.BW_COMPARE_PLAN_DIGEST || '') &&
    await digestFile(preparedFile) === process.env.BW_COMPARE_PLAN_DIGEST, 'Prepared comparison changed.');
  const prepared = json(preparedFile);
  assert.deepEqual(prepared.request,request);
  assert.deepEqual(prepared.comparisonRun,run);
  assert.equal(git(root,'rev-parse','HEAD'),request.harness,'Control source changed between jobs.');
  if (action === 'profile') {
    const profile = reviewFile;
    const directory = path.join(work,'profile');
    const checkout = exactSide('child',request.child);
    assert.deepEqual(json(path.join(checkout,'game','dist','release.json')),
      JSON.parse(prepared.sides.child.package.release),'The exact extracted child package stamp changed.');
    const record = replayProfile(profile,prepared,checkout,directory);
    write(path.join(directory,'summary.json'),{profile,run,request,preparedSha256:process.env.BW_COMPARE_PLAN_DIGEST,record});
    if (record.status !== 'passed') process.exitCode=1;
    return;
  }
  const comparison = json(path.join(handoff,'comparison.json'));
  assert.deepEqual(comparison.comparisonRun,run);
  assert.deepEqual([comparison.harness,comparison.parentSource,comparison.successorSource],
    [request.harness,request.parent,request.child]);
  const children = {};
  for (const profile of PROFILES) {
    const directory = path.join(work,'profiles','brasswake-test-repair-child-'+profile+'-'+run.attempt);
    try {
      const results = json(path.join(directory,'summary.json'));
      assert.deepEqual([results.profile,results.run,results.request,results.preparedSha256],
        [profile,run,request,process.env.BW_COMPARE_PLAN_DIGEST], 'Child profile record is unrelated to the prepared plan.');
      const { record } = results;
      if (record.status !== 'incomplete') {
        assert.equal(hash(fs.readFileSync(path.join(directory,'result.json'))),record.resultSha256,'Profile result was altered.');
        const target = path.join(output,'child','replay',profile);
        fs.mkdirSync(target,{recursive:true});
        for (const file of ['result.json','playwright.json'])
          fs.copyFileSync(path.join(directory,file),path.join(target,file));
      }
      children[profile]=record;
    } catch(error) { children[profile]={status:'incomplete',detail:error.message}; }
  }
  comparison.child=compact(children);
  const childRecords = Object.values(children);
  comparison.status = childRecords.some(item=>item.status === 'incomplete')
    ? 'incomplete' : childRecords.every(item=>item.status === 'passed') ? 'child-replay-passed' : 'child-replay-failed';
  write(path.join(output,'parent','official-outcomes.json'),{
    source:request.parent, official:prepared.official, shardReceipts:prepared.prior,
  });
  for (const role of ['parent','child']) write(path.join(output,role,'source.json'),{
    source:request[role], package:prepared.sides[role].package.identity, archiveSha256:prepared.sides[role].archiveSha256,
    inventory:prepared.sides[role].inventory, suite:prepared.sides[role].suite,
  });
  const {countsByOrigin,cases} = provenance(prepared,children,run);

  const origins = path.join(output,'case-provenance.json');
  write(origins,{ schema:1, purpose:reportKind, cases });
  comparison.countsByOrigin=countsByOrigin;
  comparison.caseProvenance={ file:'case-provenance.json', sha256:await digestFile(origins) };
  if (comparison.status === 'child-replay-passed') {
    diagnosticSummary(comparison,fs.readFileSync(origins));
    if (request.review) {
      try {
        const rawReview = fs.readFileSync(path.join(handoff,'review.json'));
        assert.equal(hash(rawReview),request.review.sha256,'Pinned review bytes changed after preparation.');
        const verified = verifiedTransition(prepared,run,output,cases);
        comparison.semanticProof = { review:prepared.official.review, ...verified };
        comparison.admission='reviewed-fixture-reuse-verified';
        publicationSummary(comparison,fs.readFileSync(origins));
        fs.mkdirSync(path.join(output,'semantic-controls'),{recursive:true});
        fs.copyFileSync(path.join(handoff,'review.json'),path.join(output,'semantic-controls','review.json'));
        fs.cpSync(path.join(handoff,'negative'),path.join(output,'semantic-controls','negative'),{recursive:true});
      } catch(error) {
        comparison.status='reviewed-comparison-rejected';
        comparison.admission='independent-reviewed-negative-required';
        delete comparison.semanticProof;
        comparison.reviewError=error.message;
      }
    }
  }
  write(path.join(output,'comparison.json'),comparison);
  console.log(JSON.stringify({ purpose:reportKind, status:comparison.status, run, request }));
  if (comparison.status !== 'child-replay-passed') process.exitCode = 1;
}

if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode=1;
});
module.exports = {
  parseRef, refRequest, validateRequest, validateCheckouts, collectOfficial, loadOfficial, reviewedScope,
  makeReplayPlan, matchPackageBytes, officialOutcomes, readInventory, prepare, packageSnapshot, provenance, publicationSummary,
  deterministicArchive, diagnosticSummary, collectNegative, readReview, verifiedTransition, browserEnvironment, reviewEvidence,
};

function verifiedTransition(prepared, run, resultRoot, provenanceRecords, {
  checkout=root, proofDir=handoff, officialDir=path.join(proofDir,'official'), negativeDir=path.join(proofDir,'negative'),
  negativeOrigin=json(path.join(proofDir,'negative-run.json')),
} = {}) {
  const { request, official, sides, leaf, review } = prepared;
  const facts = gitFacts(request,checkout);
  const parentRun = { id:request.run, attempt:request.attempt, latestAttempt:request.attempt, source:request.parent,
    harness:request.parent, repository, workflow:official.workflow, event:'push', status:'completed', conclusion:'failure',
    ref:originalRun(prepared).ref };
  const origins = official.recovery?.origins;
  const bind = name => ({ ...official.artifacts[name], name, run:parentRun.id,
    attempt:origins?.[name].attempt || parentRun.attempt, source:parentRun.source,harness:parentRun.harness });
  const job = (name, key, artifact = 'bw-check-'+key) => ({
    id:origins?.[artifact].job || official.jobs[name].id, conclusion:official.jobs[name].status,
    status:'completed', attempt:origins?.[artifact].attempt || parentRun.attempt,
    ...(key ? { artifact:bind('bw-check-'+key), bytes:fs.readFileSync(path.join(officialDir,'bw-check-'+key,'result.json')) } : {}),
  });
  const packageFacts = (role, receipt) => {
    const { package:kept, archiveSha256 } = sides[role];
    const release = Buffer.from(kept.release);
    return { receipt, archiveSha256, release,
      manifest:fs.readFileSync(path.join(proofDir,role+'-manifest.json')),
      files:[...kept.files.map(({url, ...data})=>({path:url,type:'file', ...data})),
        {path:'release.json',type:'file',bytes:release.length,sha256:hash(release)}] };
  };
  const parent = {
    run:parentRun,
    scope:{ artifact:bind('bw-selection'), bytes:fs.readFileSync(path.join(officialDir,'bw-selection','selection.json')) },
    package:{ ...packageFacts('parent',fs.readFileSync(path.join(officialDir,'verified-game-package','package-receipt.json'))),
      artifact:bind('verified-game-package') },
    jobs:{scope:job('scope',null,'bw-selection'),package:job('package',null,'verified-game-package'),core:job('core','core'),
      browser:matrix().map(row=>({ ...job(jobName(row),row.key),profile:row.project,shard:row.shard })) },
    discovery:{source:request.parent,profiles:sides.parent.inventory},
  };
  const selectionBytes = Buffer.from(JSON.stringify({ parent:request.parent, successor:request.child, harness:request.harness,
    suite:leaf.suite, suiteInventorySha256:hash(JSON.stringify(sides.child.suite)), baseline:prepared.baseline, ...run }));
  const childReceipt = Buffer.from(JSON.stringify({ run:run.run, planSha256:hash(selectionBytes),
    archiveSha256:sides.child.archiveSha256, package:sides.child.package.identity }));
  const comparison = {
    run:{ id:run.run, attempt:run.attempt, ref:run.ref, source:request.child, harness:request.harness },
    selectionBytes, parentSource:request.parent, discovery:{ source:request.child, profiles:sides.child.inventory },
    suiteInventory:sides.child.suite,
    package:packageFacts('child',childReceipt),
    results:Object.fromEntries(PROFILES.map(profile=>{
      const dir = path.join(resultRoot,'child','replay',profile);
      return [profile,{ receipt:fs.readFileSync(path.join(dir,'result.json')),
        report:fs.readFileSync(path.join(dir,'playwright.json')) }];
    })),
  };
  const negativeSource = review.negative.source;
  const changes = git(checkout,'diff','--name-status','--no-renames',request.child,negativeSource,'--').split('\n');
  assert.deepEqual(changes,['M\t'+leaf.file],'No-op control changes an unrelated path.');
  const bytes = (revision,file) => execFileSync('git',['show',revision+':'+file],{cwd:checkout,encoding:'utf8'});
  const mode = revision => git(checkout,'ls-tree',revision,'--',leaf.file).split(' ')[0];
  const negative = { ...negativeOrigin, git:{
    source:negativeSource, parents:git(checkout,'show','-s','--format=%P',negativeSource).split(' '),
    changes:[{path:leaf.file,status:'M',oldMode:mode(request.child),newMode:mode(negativeSource),
      before:bytes(request.child,leaf.file),after:bytes(negativeSource,leaf.file)}],
  }, source:fs.readFileSync(path.join(negativeDir,'source.json')),
  result:fs.readFileSync(path.join(negativeDir,'browser','result.json')),
  report:fs.readFileSync(path.join(negativeDir,'browser','playwright.json')) };
  assert(negative.run.id !== run.run && negative.run.id !== request.run,'No-op observation must have its own official run.');
  const { verifyFixtureReuse } = require('./fixture-reuse');
  const proof = verifyFixtureReuse({ git:facts,review,parent,comparison,liveBaseline:prepared.baseline,negative },
    { trustedHarness:request.harness, recovery:official.recovery });
  const paired = cases => cases.map(item=>[item.profile,item.id,item.outcome || item.status,item.source || item.origin.source].join('/')).sort();
  assert.deepEqual(paired(provenanceRecords),paired(proof.cases),'Diagnostic provenance differs from the strict verifier.');
  if (origins) {
    const retained = new Map(proof.cases.map(item=>[item.profile+'/'+item.id,item.origin]));
    for (const item of provenanceRecords.filter(item=>item.origin === 'parent')) {
      const source = retained.get(item.profile+'/'+item.id);
      assert(item.producerAttempt === source.attempt && item.job === source.job &&
        item.artifact.id === source.artifact.id,'Incorrect recorded producer.');
    }
  }
  return { scope:proof.scope, control:proof.control, proofSha256:hash(JSON.stringify(proof)),
    ...(origins ? { recovery:official.recovery } : {}) };
}
