'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { repairRequest, authenticateComparison, authenticateParent, bindComparison, validateRepairBinding, controlBranch, repository, sha256 } = require('./trusted-repair-proof');

const source = 'a'.repeat(40), parent = 'b'.repeat(40), control = 'c'.repeat(40);
const request = {source, run:'244', attempt:'2'};
const branch = {name:controlBranch, protected:true, commit:{sha:control}};
const run = {id:244, run_attempt:2, head_sha:control, workflow_id:30, path:'.github/workflows/test-repair-compare.yml',
  event:'push', head_repository:{full_name:repository}, status:'completed', conclusion:'success',
  head_branch:'codex/test-repair-compare/201/1/' + parent + '/' + source + '/review/' + 'e'.repeat(40) + '/' + '8'.repeat(64)};
const flow = {id:30, path:run.path};
const archive = {id:96, name:'brasswake-test-repair-diagnostic-2', expired:false, size_in_bytes:4123, digest:'sha256:'+'1'.repeat(64)};
const artifacts = {total_count:1, artifacts:[archive]};
const proof = () => authenticateComparison(request, control, branch, run, flow, artifacts);
const parentRun = {...run, id:201, run_attempt:1, head_sha:parent, workflow_id:31, path:'.github/workflows/verify.yml',
  head_branch:'codex/verify/full/'+parent, conclusion:'failure'};
const parentFlow = {id:31, path:parentRun.path};

test('combining evidence requires an admitted comparison and the exact rebuilt archive', () => {
  const provenance = Buffer.from('case origins');
  const identity = {commit:source};
  const pack = '3'.repeat(64);
  const baseline = 'd'.repeat(40);
  const summary = {harness:control, parentSource:parent, successorSource:source,
    admission:'reviewed-fixture-reuse-verified', publishedBaseline:baseline,
    parentRun:{run:'201',attempt:'1'}, comparisonRun:{run:'244',attempt:'2',ref:'refs/heads/'+run.head_branch},
    caseProvenance:{sha256:sha256(provenance)}, successorPackage:{identity, archiveSha256:pack},
    countsByOrigin:{parent:100,successor:20,unobserved:0}, originalFailedCaseIds:{'phone-webkit':['failed-case']}};
  const options = {request,baseline,archive:pack,packageDigest:sha256(JSON.stringify(identity))};
  const bind = (delta={}, current=options) => bindComparison({proof:proof(), summary:{...summary,...delta},
    report:Buffer.from('reviewed comparison'),provenance}, current);
  const evidence = bind();
  assert.equal(evidence.comparisonSha256,sha256('reviewed comparison'));
  assert.equal(evidence.provenanceSha256,sha256(provenance));
  for (const delta of [{admission:'independent-reviewed-negative-required'}, {harness:parent},
    {publishedBaseline:parent},{successorSource:parent},{parentSource:source},{originalFailedCaseIds:{}},
    {comparisonRun:{...summary.comparisonRun,attempt:'3'}},{caseProvenance:{sha256:'1'.repeat(64)}},
    {countsByOrigin:{...summary.countsByOrigin,unobserved:1}},{countsByOrigin:{parent:120,successor:0,unobserved:0}}]) {
    assert.throws(() => bind(delta));
  }
  for (const field of ['archive','packageDigest']) assert.throws(() => bind({}, {...options,[field]:'9'.repeat(64)}));
  for (const delta of [{schema:0},{ref:'main'},{artifactBytes:0},{comparisonSha256:''},{source:parent}]) {
    assert.throws(()=>validateRepairBinding({...evidence,...delta},request,baseline,pack,options.packageDigest));
  }
});

test('an ordinary review is independent of repair control configuration', () => {
  assert.equal(repairRequest('refs/heads/codex/verify/full/' + source, source), null);
  const ref = 'refs/heads/codex/verify/repair/244/2/' + source;
  assert.deepEqual(repairRequest(ref, source), request);
  for (const bad of [ref+'/', ref.replace('244/2','244/0'), ref.replace(source, parent), ref.replace('244/2','244/2/3')]) {
    assert.throws(() => repairRequest(bad, source));
  }
});

test('comparison provenance binds an independently pinned verifier, exact pair, run, artifact and latest attempt', () => {
  const evidence = proof();
  assert.equal(evidence.parent, parent);
  assert.equal(evidence.artifactId, '96');
  assert.equal(evidence.parentRun, '201');
  assert.equal(evidence.parentAttempt, '1');
  assert.doesNotThrow(() => authenticateParent(evidence, parentRun, parentFlow));
  for (const change of [{head_sha:source}, {id:243}, {run_attempt:3}, {event:'pull_request'}, {workflow_id:31},
    {head_repository:{full_name:'other/Brasswake'}}, {conclusion:'cancelled'}, {status:'in_progress'},
    {head_branch:run.head_branch.replace(source,control)}, {head_branch:run.head_branch+'/extra'}]) {
    assert.throws(() => authenticateComparison(request, control, branch, {...run,...change}, flow, artifacts));
  }
  for (const change of [{protected:false}, {name:'unrestricted'}, {commit:{sha:source}}]) {
    assert.throws(() => authenticateComparison(request, control, {...branch,...change}, run, flow, artifacts));
  }
  for (const change of [{expired:true}, {name:'verified-candidate'}, {size_in_bytes:0}, {digest:'unknown'}]) {
    assert.throws(() => authenticateComparison(request, control, branch, run, flow, {total_count:1, artifacts:[{...archive,...change}]}));
  }
  assert.throws(() => authenticateComparison(request, control, branch, run, flow, {total_count:2, artifacts:[archive,archive]}));
  for (const change of [{head_sha:source}, {run_attempt:2}, {conclusion:'cancelled'}, {head_branch:'main'}, {workflow_id:99}]) {
    assert.throws(() => authenticateParent(evidence, {...parentRun,...change}, parentFlow));
  }
});
