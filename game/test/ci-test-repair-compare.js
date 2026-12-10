const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { execFileSync, spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { verifyExecution } = require('./browser-execution');
const { finalPublishedBase, selectedMatrix, validateImpact, verifyPackage, workflowContext } = require('./ci-verify');
const { isSHA } = require('./deployment-baseline');
const { graph, sourceTree } = require('./impact-graph');
const { readCases } = require('./repair-validation');
const { PROFILES } = require('./scope-policy');
const approvedSkips = require('./browser-approved-skips.json');

const repository = 'caseyschindler123/Brasswake';
const prefix = 'refs/heads/codex/test-repair-compare/';
const root = path.resolve(__dirname, '../..');
const work = path.join(root, 'work/test-repair-comparison');
const output = path.join(work, 'diagnostic');
const reportKind = 'test-repair-diagnostic';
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

function parseRef(ref) {
  assert(typeof ref === 'string' && ref.startsWith(prefix), 'Use a test-repair comparison branch.');
  const [run, attempt, parent, child, ...extra] = ref.slice(prefix.length).split('/');
  assert(!extra.length && positive.test(run || '') && positive.test(attempt || '') &&
    [parent, child].every(isSHA) && parent !== child, 'Expected exact parent run, attempt, parent SHA and child SHA.');
  return { run, attempt, parent, child };
}

function validateRequest(request) {
  assert(request?.schema === 1 && number(request.run) && number(request.attempt) &&
    [request.parent, request.child, request.harness].every(value => typeof value === 'string' && isSHA(value)) &&
    new Set([request.harness, request.parent, request.child]).size === 3, 'Invalid exact comparison request.');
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
    assert.deepEqual(graph(sourceTree(source, checkout)).impact(file), { suites:[suite], modules:[], groups:[] },
      'A repair must affect just its registered browser suite.');
  }
  return { file, suite };
}

// Optional semantic admission for the owner of a reviewed reuse study. The
// collected observations remain diagnostic even when the syntax is admitted.
function reviewedScope(request, review, checkout = root, admit) {
  const { file } = validateCheckouts(request, checkout);
  const beforeTree = sourceTree(request.parent,checkout);
  const afterTree = sourceTree(request.child,checkout);
  const mode = commit => git(checkout,'ls-tree',commit,'--',file).split(' ')[0];
  const prove = admit || require('./fixture-reuse').admitFixtureReuse;
  return prove({
    git:{
      parent:request.parent, successor:request.child, parents:[request.parent], beforeTree, afterTree,
      changes:[{path:file, status:'M', oldMode:mode(request.parent), newMode:mode(request.child),
        before:beforeTree.code.get(file), after:afterTree.code.get(file)}],
    },
    review,
  });
}

const gh = (...args) => JSON.parse(execFileSync('gh', ['api', ...args], { encoding:'utf8', maxBuffer:8*1024*1024 }));
const apiPath = request => 'repos/' + repository + '/actions/runs/' + request.run;
const numbered = value => positive.test(String(value));
const jobName = ({ project, shard }) => 'verify browser (' + project + ', ' + shard + ')';
const matrix = () => selectedMatrix({ ui:true, tier:'full' });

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
  return { request, workflow:run.path, headBranch:run.head_branch, jobs:statuses, artifacts:selected };
}

async function digestFile(file) {
  const hasher = createHash('sha256');
  for await (const chunk of fs.createReadStream(file)) hasher.update(chunk);
  return hasher.digest('hex');
}

async function deterministicArchive(dist, executable = 'tar') {
  const tar = spawn(executable,['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner',
    '--mode=a=rX','-cf','-','-C',dist,'.'], { stdio:['ignore','pipe','inherit'] });
  const exited = once(tar,'close');
  exited.catch(()=>{});
  const hasher = createHash('sha256');
  for await (const chunk of tar.stdout) hasher.update(chunk);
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
    if (/^(?:BW_|PLAYWRIGHT_JSON_|PW_TEST_|GH_TOKEN$|GITHUB_TOKEN$|NODE_OPTIONS$|NODE_PATH$)/i.test(key)) delete env[key];
  }
  return { ...env, BW_UI_WORKERS:'1', BW_UI_SUITES:JSON.stringify(suites), BW_SCENES:JSON.stringify(plan.scenes),
    BW_SCENE_PROFILES:JSON.stringify(plan.sceneProfiles) };
}

function officialOutcomes(doc, original, request, inventories) {
  const { selection, packageReceipt, reported } = original;
  const packageSha = hash(JSON.stringify(packageReceipt.package));
  const archiveSha = packageReceipt.archiveSha256;
  const failed = {};
  const receiptKeys = ['core', ...matrix().map(job => job.key)].sort();
  assert.deepEqual(Object.keys(reported).sort(), receiptKeys, 'Original job receipt set is incomplete.');
  for (const key of receiptKeys) {
    const record = reported[key];
    assert(record.schema === 1 && record.key === key && record.commit === request.parent &&
      record.run === request.run && record.attempt === request.attempt && record.planSha256 === original.planSha &&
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
  { live = finalPublishedBase, archive = deterministicArchive } = {}) {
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
    sides[role].archiveSha256=await archive(path.join(locations[role],'game','dist'));
    assert(digest.test(sides[role].archiveSha256),'Missing canonical archive digest.');
  }
  assert.equal(sides.parent.archiveSha256,original.packageReceipt.archiveSha256,
    'Fresh parent archive differs from the authenticated official archive.');
  const failed = officialOutcomes(official, original, request, sides.parent.inventory);
  const replay = makeReplayPlan(sides.parent, sides.child, failed, [leaf.suite]);
  return { request, leaf, baseline, official, plan, replay, sides, prior:original.reported };
}

function replaySide(role, prepared, locations, resultRoot) {
  const game = path.join(locations[role], 'game');
  const reports = {};
  for (const profile of PROFILES) {
    const cases = prepared.replay.selections[profile];
    const directory = path.join(resultRoot, role, 'replay', profile);
    // Use full discovery when a prior failure belongs to another suite.
    const scope = cases.every(test => prepared.sides[role].suite[profile].some(entry => entry.id === test.id))
      ? prepared.replay.suites : prepared.plan.suites;
    const cli = path.join(game,'test/browser-check.js');
    const args = ['run','--profile',profile,...scope.flatMap(suite=>['--suite',suite]),
      ...cases.flatMap(test=>['--id',test.id]),'--output',directory];
    const result = spawnSync(process.execPath, [cli,...args], {
      cwd:game, env:browserEnvironment(prepared.plan,scope), stdio:'inherit',
    });
    const resultFile = path.join(directory,'result.json');
    let report;
    try {
      if (result.error) throw result.error;
      const receipt = json(resultFile);
      const { commit, htmlSha256 } = prepared.sides[role].package.identity;
      assert.deepEqual(receipt.release, { commit, htmlSha256 }, 'Executed package identity differs.');
      assert.deepEqual(sortIds(receipt.selected), sortIds(cases), 'Replay selected different exact test IDs.');
      const projectCases = readCases(json(path.join(directory,'playwright.json')), profile);
      assert.deepEqual(sortIds(projectCases), sortIds(cases), 'Replay did not observe every required case.');
      assert(projectCases.every(test=>test.statuses.length === 1), 'Replay omitted an outcome or retried a case.');
      const outcome = projectCases.map(({id,statuses})=>({id,status:statuses[0]}));
      const passed = outcome.every(test=>test.status === 'passed');
      assert.equal(result.status === 0, passed, 'Replay exit disagrees with recorded outcomes.');
      assert.equal(receipt.status, passed ? 'passed' : 'failed', 'Replay receipt disagrees with its native report.');
      report = { status:passed ? 'passed' : 'failed', outcome,
        result:path.relative(resultRoot,resultFile).split(path.sep).join('/'),
        resultSha256:hash(fs.readFileSync(resultFile)) };
    } catch(error) {
      report = { status:'incomplete', detail:error.message };
    }
    reports[profile] = report;
    write(path.join(resultRoot,role,'replay-outcomes.json'), reports);
  }
  return reports;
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
      for (const outcome of ['passed','failed','skipped']) {
        for (const id of browser[outcome])
          prior.set(id,{ outcome, origin:'parent', source:prepared.request.parent, ...originalRun(prepared),
            job:prepared.official.jobs[jobName(job)].id, artifact });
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
    ...(outcome ? { failed:outcome.filter(item=>item.status!=='passed').map(item=>item.id) } : {}),
  }]));
}

// Content projection for an independently authenticated caller. Neither this
// function nor the diagnostic workflow grants verification or release authority.
function publicationSummary(report, provenanceBytes) {
  assert(report?.schema === 1 && report.purpose === reportKind && report.status === 'child-replay-passed' &&
    report.admission === 'independent-reviewed-negative-required', 'Expected a completed diagnostic observation.');
  assert(Buffer.isBuffer(provenanceBytes) && report.caseProvenance?.file === 'case-provenance.json' &&
    report.caseProvenance.sha256 === hash(provenanceBytes), 'Case provenance bytes differ from the comparison.');
  const branch = parseRef(report.comparisonRun?.ref);
  assert(isSHA(report.harness) && isSHA(report.publishedBaseline) &&
    number(report.comparisonRun.run) && number(report.comparisonRun.attempt) &&
    report.comparisonRun.run !== branch.run && report.parentRun?.ref?.startsWith('refs/heads/codex/verify/') &&
    !report.parentRun.ref.startsWith('refs/heads/codex/verify/probe/') &&
    report.parentRun?.run === branch.run && report.parentRun.attempt === branch.attempt &&
    report.parentSource === branch.parent && report.successorSource === branch.child, 'Comparison identities disagree.');
  const { identity, archiveSha256 } = report.successorPackage;
  const parent = report.byteComparison?.parentIdentity;
  assert(identity?.commit === branch.child && parent?.commit === branch.parent &&
    digest.test(archiveSha256) && digest.test(report.byteComparison?.parentArchiveSha256) &&
    report.byteComparison?.equalOutsideReleaseCommit === true, 'Comparison has no exact byte-equivalence observation.');
  const { commit:parentCommit, ...parentBytes } = parent;
  const { commit:childCommit, ...childBytes } = identity;
  assert.deepEqual(childBytes,parentBytes,'Compared package identities differ outside the revision stamp.');
  const casesDocument = JSON.parse(provenanceBytes);
  assert(casesDocument.schema === 1 && casesDocument.purpose === reportKind &&
    Array.isArray(casesDocument.cases),'Invalid case provenance format.');
  const counts = { parent:0, successor:0, unobserved:0 };
  const recorded = new Map();
  for (const item of casesDocument.cases) {
    const key = item.profile + '/' + item.id;
    assert(PROFILES.includes(item.profile) && /^[a-f0-9]{20}-[a-f0-9]{20}$/.test(item.id) &&
      ['parent','successor'].includes(item.origin) && !recorded.has(key), 'Invalid or duplicate case provenance.');
    const expectedRun = item.origin === 'parent' ? report.parentRun : report.comparisonRun;
    assert(item.source === (item.origin === 'parent' ? parentCommit : childCommit) &&
      item.run === expectedRun.run && item.attempt === expectedRun.attempt && item.ref === expectedRun.ref &&
      (item.origin === 'parent' ? ['passed','skipped'].includes(item.outcome) : item.outcome === 'passed'),
    'Mismatched or unresolved case provenance.');
    counts[item.origin]++;
    recorded.set(key,item);
  }
  assert(counts.parent > 0 && counts.successor > 0 && PROFILES.every(profile=>casesDocument.cases.some(item=>
    item.profile === profile && item.origin === 'successor')), 'Incomplete diagnostic profile coverage.');
  assert.deepEqual(counts,report.countsByOrigin,'Case origin counts disagree.');
  assert.deepEqual(Object.keys(report.originalFailedCaseIds).sort(),[...PROFILES].sort());
  const red = PROFILES.flatMap(profile=>report.originalFailedCaseIds[profile].map(id=>profile+'/'+id));
  assert(red.length && new Set(red).size === red.length && red.every(key=>recorded.get(key)?.origin === 'successor'),
    'An original failed case is absent from the successor observations.');
  return {
    schema:report.schema, purpose:report.purpose, status:report.status, admission:report.admission,
    harness:report.harness, parentSource:parentCommit, successorSource:childCommit,
    parentRun:report.parentRun, comparisonRun:report.comparisonRun, publishedBaseline:report.publishedBaseline,
    successorPackage:report.successorPackage, byteComparison:report.byteComparison,
    originalFailedCaseIds:report.originalFailedCaseIds, countsByOrigin:counts, caseProvenance:report.caseProvenance,
  };
}

async function main([action, requestFile = path.join(work,'request.json'), reviewFile]) {
  if (action === 'ref') {
    const request = refRequest();
    validateCheckouts(request);
    write(requestFile,request);
    emitOutput('parent',request.parent);
    emitOutput('child',request.child);
    emitOutput('parent_run',request.run);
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
    write(path.join(work,'official-run.json'),official);
    write(path.join(output,'parent','official-run.json'),official);
    emitOutput('artifact_ids',Object.values(official.artifacts).map(item=>item.id).join(','));
    return;
  }
  const leaf = validateCheckouts(request);
  const locations = Object.fromEntries(['parent','child'].map(role => [role,exactSide(role,request[role])]));
  const preparedFile = path.join(work,'prepared.json');
  const run = studyRun();
  if (action === 'prepare') {
    const official = json(path.join(work,'official-run.json'));
    const original = await loadOfficial(official,path.join(work,'official'));
    const prepared = await prepare(request,official,original,leaf,locations);
    write(preparedFile,prepared);
    emitOutput('prepared_sha256',await digestFile(preparedFile));
    write(path.join(output,'comparison.json'),{
      schema:1, purpose:reportKind, status:'incomplete', harness:request.harness,
      parentSource:request.parent, successorSource:request.child, parentRun:originalRun(prepared), comparisonRun:run,
      publishedBaseline:prepared.baseline, leaf, originalFailedCaseIds:prepared.replay.failed,
      successorPackage:{ archiveSha256:prepared.sides.child.archiveSha256, identity:prepared.sides.child.package.identity },
      byteComparison:{ equalOutsideReleaseCommit:true, parentArchiveSha256:prepared.sides.parent.archiveSha256,
        parentIdentity:prepared.sides.parent.package.identity, comparedFiles:prepared.sides.parent.package.files.length+1 },
      parent:null, child:null, admission:'independent-reviewed-negative-required',
    });
    write(path.join(output,'parent','official-outcomes.json'),{
      source:request.parent, official:prepared.official, shardReceipts:prepared.prior,
    });
    for (const role of ['parent','child']) write(path.join(output,role,'source.json'),{
      source:request[role], package:prepared.sides[role].package.identity, archiveSha256:prepared.sides[role].archiveSha256,
      inventory:prepared.sides[role].inventory, suite:prepared.sides[role].suite,
    });
    return;
  }
  assert.equal(action,'execute','Expected ref, collect, admit, prepare or execute.');
  assert(digest.test(process.env.BW_COMPARE_PLAN_DIGEST || '') &&
    await digestFile(preparedFile) === process.env.BW_COMPARE_PLAN_DIGEST, 'Prepared comparison changed.');
  const prepared = json(preparedFile);
  assert.deepEqual(prepared.request,request);
  assert.deepEqual(prepared.leaf,leaf);
  const comparison = json(path.join(output,'comparison.json'));
  assert.deepEqual(comparison.comparisonRun,run);
  assert.deepEqual([comparison.harness,comparison.parentSource,comparison.successorSource],
    [request.harness,request.parent,request.child]);
  const observations = {};
  for (const role of ['parent','child']) {
    const current = packageSnapshot(locations[role],request[role]);
    assert.deepEqual(current,prepared.sides[role].package,'Package changed since preparation: '+role);
    observations[role]=replaySide(role,prepared,locations,output);
    comparison[role]=compact(observations[role]);
    write(path.join(output,'comparison.json'),comparison);
  }
  const parentRecords = Object.values(observations.parent);
  const childRecords = Object.values(observations.child);
  comparison.status = [...parentRecords,...childRecords].some(item=>item.status === 'incomplete')
    ? 'incomplete' : childRecords.every(item=>item.status === 'passed') ? 'child-replay-passed' : 'child-replay-failed';
  const {countsByOrigin,cases} = provenance(prepared,observations.child,run);
  const origins = path.join(output,'case-provenance.json');
  write(origins,{ schema:1, purpose:reportKind, cases });
  comparison.countsByOrigin=countsByOrigin;
  comparison.caseProvenance={ file:'case-provenance.json', sha256:await digestFile(origins) };
  if (comparison.status === 'child-replay-passed') publicationSummary(comparison,fs.readFileSync(origins));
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
  deterministicArchive,
};
