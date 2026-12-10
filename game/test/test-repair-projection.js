const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { PROFILES } = require('./scope-policy');
const prefix = 'refs/heads/codex/test-repair-compare/';
const reportKind = 'test-repair-diagnostic';
const digest = /^[a-f0-9]{64}$/;
const isSHA = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const positive = /^[1-9]\d*$/;
const number = value => typeof value === 'string' && positive.test(value);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function parseRef(ref) {
  assert(typeof ref === 'string' && ref.startsWith(prefix), 'Use a test-repair comparison branch.');
  const [run, attempt, parent, child, ...extra] = ref.slice(prefix.length).split('/');
  assert(positive.test(run || '') && positive.test(attempt || '') &&
    [parent, child].every(isSHA) && parent !== child, 'Expected exact parent run, attempt, parent SHA and child SHA.');
  if (!extra.length) return { run, attempt, parent, child };
  assert(extra.length === 3 && extra[0] === 'review' && isSHA(extra[1]) && digest.test(extra[2]),
    'Expected an independent review commit and exact review digest.');
  return { run, attempt, parent, child, review:{ commit:extra[1], sha256:extra[2] } };
}


function diagnosticSummary(report, provenanceBytes) {
  assert(report?.schema === 1 && report.purpose === reportKind && report.status === 'child-replay-passed' &&
    ['independent-reviewed-negative-required','reviewed-fixture-reuse-verified'].includes(report.admission),
  'Expected a completed diagnostic observation.');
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
      item.outcome === (item.skipped ? 'skipped' : 'passed'),
    'Mismatched or unresolved case provenance.');
    counts[item.origin]++;
    recorded.set(key,item);
  }
  assert(counts.parent > 0 && counts.successor > 0 && PROFILES.every(profile=>casesDocument.cases.some(item=>
    item.profile === profile && item.origin === 'successor')), 'Incomplete diagnostic profile coverage.');
  assert.deepEqual(counts,report.countsByOrigin,'Case origin counts disagree.');
  assert.deepEqual(Object.keys(report.originalFailedCaseIds).sort(),[...PROFILES].sort());
  const red = PROFILES.flatMap(profile=>report.originalFailedCaseIds[profile].map(id=>profile+'/'+id));
  assert(red.length && new Set(red).size === red.length && red.every(key=>recorded.get(key)?.origin === 'successor' &&
    recorded.get(key)?.outcome === 'passed'),
    'An original failed case is absent from the successor observations.');
  return {
    schema:report.schema, purpose:report.purpose, status:report.status, admission:report.admission,
    harness:report.harness, parentSource:parentCommit, successorSource:childCommit,
    parentRun:report.parentRun, comparisonRun:report.comparisonRun, publishedBaseline:report.publishedBaseline,
    successorPackage:report.successorPackage, byteComparison:report.byteComparison,
    originalFailedCaseIds:report.originalFailedCaseIds, countsByOrigin:counts, caseProvenance:report.caseProvenance,
    ...(report.approvedSkipPolicySha256 ? { approvedSkipPolicySha256:report.approvedSkipPolicySha256 } : {}),
  };
}

function publicationSummary(report, provenanceBytes) {
  const summary = diagnosticSummary(report,provenanceBytes);
  assert(summary.admission === 'reviewed-fixture-reuse-verified',
    'The strict verifier and named semantic no-op must pass first.');
  assert(digest.test(summary.approvedSkipPolicySha256 || ''), 'Missing exact approved skip policy digest.');
  const { review, scope, control, proofSha256 } = report.semanticProof || {};
  const requested = parseRef(summary.comparisonRun.ref).review;
  assert(requested && review?.sha256 === requested.sha256 && review.commit === requested.commit &&
    review.base === summary.harness && review.file === 'game/test/release-reviews/'+summary.successorSource+'.json' &&
    ![summary.parentSource,summary.successorSource,summary.harness].includes(review.commit) &&
    scope?.parent === summary.parentSource && scope.successor === summary.successorSource &&
    isSHA(control?.source) && number(control.run) && number(control.attempt) &&
    ![summary.parentRun.run,summary.comparisonRun.run].includes(control.run) &&
    digest.test(proofSha256) && typeof control.witness === 'string' && control.witness.trim().length >= 18 &&
    summary.originalFailedCaseIds[control.profile]?.includes(control.caseId),
  'The pinned review and semantic no-op observation differ from the verified transition.');
  return { ...summary, semanticProof:report.semanticProof };
}


module.exports = { prefix, reportKind, parseRef, diagnosticSummary, publicationSummary };
