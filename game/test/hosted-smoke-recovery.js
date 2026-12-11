'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { validateRun, validateReceipt, selectArtifact, checkPublicationContent } = require('./approved-publication');
const { publishedSource, site } = require('./deployment-baseline');
const { hostedManifest } = require('./release-verification');
const { encodeSelection } = require('./selection-transport');
const { liveSuites } = require('./live-suites');

const owner = 'caseyschindler123';
const repository = owner + '/Brasswake';
const source = 'd30183253184d306e0228876e835cc558cbc23b2';
const sha = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
const positive = /^[1-9][0-9]*$/;
const base = 'work/hosted-recovery';
const receiptFolder = base + '/verification';
const checkout = 'tested';
const project = 'live-phone-chromium';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));

function request(env) {
  const ref = /^refs\/heads\/codex\/hosted-recovery\/([a-f0-9]{40})\/([1-9][0-9]*)\/([1-9][0-9]*)$/.exec(env.GITHUB_REF || '');
  assert(env.GITHUB_EVENT_NAME === 'push' && env.GITHUB_REPOSITORY === repository &&
    env.GITHUB_REPOSITORY_OWNER === owner && env.GITHUB_ACTOR === owner && env.GITHUB_TRIGGERING_ACTOR === owner,
  'The exact recovery branch must be pushed by the repository owner.');
  assert(ref?.[1] === source && sha.test(env.GITHUB_SHA || '') &&
    positive.test(env.GITHUB_RUN_ID || '') && positive.test(env.GITHUB_RUN_ATTEMPT || ''),
  'Expected the exact supported source and original publication attempt.');
  return { source, ref:env.GITHUB_REF, harness:env.GITHUB_SHA, run:env.GITHUB_RUN_ID, attempt:env.GITHUB_RUN_ATTEMPT,
    publication:{ run:ref[2], attempt:ref[3] } };
}

function publication(request, latest, run, workflow, response) {
  const { run:id, attempt } = request.publication;
  assert(String(latest.id) === id && String(latest.run_attempt) === attempt &&
    String(run.id) === id && String(run.run_attempt) === attempt &&
    run.workflow_id === workflow.id && run.path === '.github/workflows/publish-approved.yml' &&
    run.event === 'workflow_dispatch' && run.actor?.login === owner && run.triggering_actor?.login === owner &&
    run.head_sha === request.source && run.head_branch === 'main' && run.head_repository?.full_name === repository &&
    run.status === 'completed' && run.conclusion === 'failure','Expected the latest failed, owner-approved publication.');
  const jobs = response.jobs;
  assert(Array.isArray(jobs) && response.total_count === 3 && jobs.length === 3 &&
    jobs.every(job => job.status === 'completed' && String(job.run_attempt) === attempt &&
      String(job.run_id) === id && positive.test(String(job.id))), 'Missing publication jobs for the exact attempt.');
  function job(name, conclusion) {
    const matches = jobs.filter(item=>item.name === name && item.conclusion === conclusion);
    assert.equal(matches.length,1,'Unexpected original publication job ' + name + '.');
    return matches[0];
  }
  const prepare = job('prepare','success');
  const deploy = job('deploy','failure');
  job('record-verified','skipped');
  function step(job, name, conclusion) {
    const matches = job.steps.filter(item=>name.test(item.name) && item.conclusion === conclusion);
    assert.equal(matches.length,1,'Could not substantiate the original publication step ' + name + '.');
    return matches[0].number;
  }
  step(prepare,/^Require owner dispatch on the approved main revision$/,'success');
  step(prepare,/^Stage the exact verified tar for Pages$/,'success');
  const deployment = step(deploy,/^Run actions\/deploy-pages@[a-f0-9]{40}$/,'success');
  const smoke = step(deploy,/^Verify public identity and actual game behavior$/,'failure');
  assert(deployment < smoke,'Pages deployment must precede the original failed smoke.');
  return { ...request.publication, prepareJob:String(prepare.id), deployJob:String(deploy.id) };
}

function approvedInputs(log, expected) {
  const ansi = /\x1b\[[0-?]*[ -/]*[@-~]/g;
  const clean = log.replace(ansi,'');
  function value(name) {
    const values = new Set([...clean.matchAll(new RegExp('^\\S+\\s{2,}'+name+':[ \\t]*([^\\r\\n]*?)\\s*$', 'gm'))]
      .map(match=>match[1].trim()));
    assert.equal(values.size,1,'Missing or conflicting original input ' + name + '.');
    return [...values][0];
  }
  const source = value('APPROVED_SOURCE');
  const runId = value('VERIFICATION_RUN');
  const runAttempt = value('VERIFICATION_ATTEMPT');
  const archiveSha256 = value('APPROVED_ARCHIVE_SHA256');
  const comparison = value('APPROVED_REPAIR_COMPARISON_SHA256');
  assert(source === expected && positive.test(runId) && positive.test(runAttempt) && digest.test(archiveSha256) &&
    (comparison === '' || digest.test(comparison)), 'Invalid original approved verification inputs.');
  return { repository,source,runId,runAttempt,archiveSha256,...(comparison ? {repairComparisonSha256:comparison} : {}) };
}

async function api(endpoint, asText = false) {
  const response = await fetch('https://api.github.com/repos/' + repository + endpoint,{
    headers:{Authorization:'Bearer '+process.env.GH_TOKEN,Accept:'application/vnd.github+json'},
    signal:AbortSignal.timeout(20000),
  });
  assert(response.ok,'GitHub evidence lookup failed at ' + endpoint + ' (' + response.status + ').');
  return asText ? response.text() : response.json();
}

function output(values) {
  for (const [key,value] of Object.entries(values)) {
    assert(!/[\r\n]/.test(value),'Unexpected multiline workflow output.');
    fs.appendFileSync(process.env.GITHUB_OUTPUT,key+'='+value+'\n');
  }
}
function save(file, value) {
  fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
}
function checkMain(expected) {
  const remote = execFileSync('git',['ls-remote','--refs','origin','refs/heads/main'],{encoding:'utf8'}).trim();
  assert.equal(remote,expected+'\trefs/heads/main','Main moved during recovery.');
}

async function locate(context) {
  checkMain(context.source);
  const url = '/actions/runs/'+context.publication.run;
  const exact = url+'/attempts/'+context.publication.attempt;
  const [latest,run,workflow,jobs] = await Promise.all([api(url),api(exact),
    api('/actions/workflows/publish-approved.yml'),api(exact+'/jobs?per_page=20')]);
  const original = publication(context,latest,run,workflow,jobs);
  const log = await api('/actions/jobs/'+original.prepareJob+'/logs',true);
  const approved = approvedInputs(log,context.source);
  const verificationUrl = '/actions/runs/'+approved.runId;
  const [verification,verifyWorkflow,artifacts] = await Promise.all([api(verificationUrl),
    api('/actions/workflows/verify.yml'),api(verificationUrl+'/artifacts?name=verified-candidate&per_page=2')]);
  validateRun(verification,approved,verifyWorkflow.id);
  const artifactId = selectArtifact(artifacts,'verified-candidate');
  const artifactDigest = artifacts.artifacts[0].digest;
  assert(/^sha256:[a-f0-9]{64}$/.test(artifactDigest || ''),'Expected an authenticated verification artifact digest.');
  fs.mkdirSync(base,{recursive:true});
  save(base+'/inputs.json',{context,publication:{...original,prepareLogSha256:hash(log)},approved,verification,artifactId,artifactDigest});
  output({source:context.source,verification_run:approved.runId,verification_artifact:artifactId});
}

function visitCases(report, mode) {
  assert.deepEqual(report.errors,[],'Playwright reported an error outside hosted cases.');
  function visit(suites) {
    return suites.flatMap(suite=>[...(suite.specs || []), ...visit(suite.suites || [])]);
  }
  const cases = visit(report.suites).map(spec=>{
    assert(spec.file.replaceAll('\\','/') === 'live.spec.js' && spec.tests.length === 1 && spec.tests[0].projectName === project,
      'Unexpected hosted case or profile.');
    const { expectedStatus, results } = spec.tests[0];
    assert.equal(expectedStatus,'passed','A hosted case was pre-skipped.');
    if (mode === 'list') assert.deepEqual(results,[],'Expected only hosted discovery.');
    else assert(results.length === 1 && results[0].status === 'passed' && results[0].retry === 0,
      'Hosted case failed, skipped, retried or did not run: ' + spec.title);
    assert(typeof spec.id === 'string' && spec.id.length && typeof spec.title === 'string' && spec.title.length,'Invalid hosted case.');
    return {id:spec.id,title:spec.title};
  }).sort((a,b)=>a.id.localeCompare(b.id));
  assert(cases.length && new Set(cases.map(item=>item.id)).size === cases.length,'Expected unique nonempty hosted cases.');
  return cases;
}

async function checkHosted(pkg) {
  const live = await publishedSource();
  assert.equal(live.commit,pkg.commit,'Current public source is not the approved candidate.');
  const manifest = await hostedManifest(pkg.commit);
  checkPublicationContent(live,manifest,pkg);
  assert.equal(manifest.version,pkg.version,'Public offline package version differs from verified source.');
}

async function prepare(context) {
  const input = read(base+'/inputs.json');
  assert.deepEqual(input.context,context,'Recovery context changed.');
  const testedHead = execFileSync('git',['-C',checkout,'rev-parse','HEAD'],{encoding:'utf8'}).trim();
  assert.equal(testedHead,context.source,'Recovery must execute only the approved main source.');
  assert(fs.readFileSync('.node-version').equals(fs.readFileSync(path.join(checkout,'.node-version'))),'Node version drifted from the approved source.');
  checkMain(context.source);
  const receipt = read(receiptFolder+'/verified-candidate.json');
  const pkg = validateReceipt(receipt,input.approved,input.verification,fs.readFileSync(receiptFolder+'/selection.json'));
  await checkHosted(pkg);
  const suites = liveSuites(receipt.plan);
  const selections = encodeSelection(receipt.plan);
  const list = path.resolve(base,'discovered.json');
  execFileSync(process.execPath,['node_modules/@playwright/test/cli.js','test','--list','--reporter=json'],{
    cwd:path.join(checkout,'game'), env:{...process.env,BW_LIVE:'1',BW_BASE_URL:site,BW_EXPECT_COMMIT:context.source,
      BW_LIVE_SUITES:JSON.stringify(suites),PLAYWRIGHT_JSON_OUTPUT_FILE:list},encoding:'utf8',
  });
  const cases = visitCases(read(list),'list');
  assert(cases.some(item=>item.title === 'the exact deployed commit serves a working game'),'Hosted smoke canary is missing.');
  const verification = {run:input.approved.runId,attempt:input.approved.runAttempt,artifactId:input.artifactId,
    artifactDigest:input.artifactDigest,archiveSha256:pkg.archiveSha256,planSha256:receipt.planSha256};
  const packageIdentity = {commit:pkg.commit,htmlSha256:pkg.htmlSha256,manifestSha256:pkg.manifestSha256,
    workerSha256:pkg.workerSha256,version:pkg.version};
  save(base+'/prepared.json',{schemaVersion:1,purpose:'hosted-smoke-recovery',...context,publication:input.publication,
    verification,package:packageIdentity,site,suites,cases,full:receipt.severity === 'major' && receipt.plan.tier === 'full'});
  output({html:pkg.htmlSha256,plan:selections});
}

async function seal(context) {
  const prepared = read(base+'/prepared.json');
  const { package:pkg, cases } = prepared;
  assert(context.source === pkg.commit && context.source === prepared.source && context.run === prepared.run &&
    context.attempt === prepared.attempt && context.harness === prepared.harness && context.ref === prepared.ref,
  'Recovery proof context changed.');
  const files = ['live-release.json','live-playable.json'].map(file=>read(path.join(checkout,'work',file)));
  assert(files.every(item=>item.commit === context.source && item.site === site && item.htmlSha256 === pkg.htmlSha256) &&
    files[1].playable === true,'Exact native hosted playable proof is required.');
  const report = fs.readFileSync(base+'/playwright.json');
  assert.deepEqual(visitCases(JSON.parse(report),'run'),cases,'Hosted execution differs from the exact discovered cases.');
  checkMain(context.source);
  await checkHosted(pkg);
  save(base+'/recovery.json',{...prepared,playable:true,playwrightSha256:hash(report)});
  output({record:prepared.full ? 'true' : 'false',manifest:pkg.manifestSha256,worker:pkg.workerSha256});
}

async function cli(action) {
  const context = request(process.env);
  if (action === 'locate') return locate(context);
  if (action === 'prepare') return prepare(context);
  if (action === 'seal') return seal(context);
  throw Error('Expected locate, prepare or seal.');
}

if (require.main === module) cli(process.argv[2]).catch(error=>{console.error(error.message); process.exitCode=1;});
module.exports = {request,publication,approvedInputs,visitCases};
