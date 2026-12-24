// Shared by the local queue and GitHub. No network, checkout or workflow side effects.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const version = 1;
const targets = { Everyday:[30,60], Hotfix: [15, 30], Standard: [45, 90], Comprehensive: [256, 305] };
const profiles = ['desktop-chromium', 'phone-chromium', 'phone-webkit'];
const sorted = list => [...list].sort();

function recommend(plan) {
  const path = plan.tier === 'full' ? 'Comprehensive'
    : plan.tier === 'none' ? 'No game release'
    : plan.everyday ? 'Everyday' : plan.severity === 'minor' ? 'Hotfix' : 'Standard';
  assert(['full','focused','none'].includes(plan.tier), 'Unknown verification tier.');
  if (plan.ui) assert.deepEqual(sorted(plan.profiles), profiles, 'Missing release browser profile.');
  assert(plan.severity !== 'major' || path === 'Comprehensive', 'Unsafe focused review.');
  // Normalize force reasons across an automatic full plan and an explicit full request.
  const scope = { version, base:plan.base, source:plan.candidate, path, tier:plan.tier,
    severity:plan.severity, ui:plan.ui, core:plan.core };
  for (const key of ['files','coreGroups','profiles','suites','scenes','sceneProfiles'])
    scope[key] = sorted(plan[key]);
  if (plan.everyday) scope.everyday = plan.everyday;
  return { version, path, targetMinutes:targets[path] || null, scopeDigest:digest(scope) };
}

function inventoryDigest(byProfile) {
  if (Object.keys(byProfile).length) assert.deepEqual(sorted(Object.keys(byProfile)), profiles);
  return digest(Object.keys(byProfile).sort().map(profile => {
    const ids = sorted(byProfile[profile]);
    assert(ids.length && ids.every(id => /^[a-f0-9]{20}-[a-f0-9]{20}$/.test(id)) &&
      ids.length === new Set(ids).size, 'Empty, duplicate or invalid browser inventory for ' + profile);
    return [profile, ids];
  }));
}

// Called only after verifyBrowserCoverage has reconciled every outcome and approved skip.
function executedDigest(evidence) {
  const inventory = {};
  for (const {browser} of Object.values(evidence)) {
    if (!browser?.inventory) continue;
    assert(!Object.hasOwn(inventory, browser.project), 'Duplicate profile inventory.');
    inventory[browser.project] = browser.inventory;
  }
  return inventoryDigest(inventory);
}

// The reviewed skip list is a ceiling. A listed case that actually ran can
// never compensate for a missing mandatory pass on this or another profile.
function requiredPassDigest(byProfile) {
  const approved = require('./browser-approved-skips.json');
  return inventoryDigest(Object.fromEntries(Object.entries(byProfile).map(([profile,ids]) =>
    [profile, ids.filter(id => !approved[profile].includes(id))])));
}

// Only after verifyBrowserCoverage, including the reconciled results of a retry.
function passedDigest(evidence) {
  const passed = {};
  for (const {browser} of Object.values(evidence)) {
    if (browser) (passed[browser.project] ??= []).push(...browser.passed);
  }
  return requiredPassDigest(passed);
}

// One matrix contract for selection, retry, local handoff and publication.
// The exact-source capacity review is read once by the scope job.
function browserShardCount(plan, shards = 4) {
  const everyday = plan.tier==='focused' && plan.everyday && plan.core &&
    plan.coreGroups?.includes('all') && plan.severity==='moderate';
  assert(shards===4 || (shards===6 && plan.ui && (plan.tier==='full' || everyday)),
    'Unsupported browser matrix.');
  return plan.tier==='full' || plan.everyday ? shards : plan.severity==='moderate' ? 2 : 1;
}

function verifyHandoff(expected, selection, receipt) {
  const route = recommend(selection.plan);
  assert.deepEqual(selection.route, route, 'Remote selection has no matching path proof.');
  assert.equal(expected.scopeDigest, route.scopeDigest, 'Local and GitHub verification paths differ.');
  assert(/^[a-f0-9]{64}$/.test(expected.inventoryDigest || ''), 'Missing inventory digest.');
  assert.equal(expected.inventoryDigest, receipt.inventoryDigest, 'Local and GitHub browser inventories differ.');
  if (expected.localCoverage) {
    assert(route.path === 'Comprehensive' && !selection.rollback && !receipt.repair &&
      selection.plan.ui && selection.plan.core && selection.plan.coreGroups.includes('all'),
      'Split verification requires ordinary full coverage.');
    const {requiredPassDigest, decisionDigest} = expected.localCoverage;
    assert([requiredPassDigest,decisionDigest].every(id=>/^[a-f0-9]{64}$/.test(id || '')) &&
      receipt.requiredPassDigest === requiredPassDigest, 'Missing or different mandatory GitHub passes.');
  }
  const shards = selection.fullShards;
  assert([4,6].includes(shards) && receipt.fullShards === shards &&
    (shards === 4 || !selection.rollback), 'Unrecognized job matrix.');
  const count = browserShardCount(selection.plan,shards);
  const jobs = ['core'];
  if (selection.plan.ui) for (const profile of profiles)
    for (let i=1;i<=count;i++) jobs.push(profile+'-'+i);
  assert.deepEqual(receipt.jobs,jobs.sort(),'Incomplete GitHub job set.');
}

// Review the complete live delta, including tests changed without changing the game.
// One entry can cover many files in a single behavior. Human reasoning is explicit,
// while source coverage, registration, check identity and execution are machine checked.
function reviewFiles(files) {
  return files.filter(file => !/\.md$/i.test(file) &&
    /^(?:game\/|\.github\/workflows\/|\.node-version$|\.gitattributes$)/.test(file));
}
function verifyTestReview(plan, files, inventory, selected) {
  const pending = new Set(reviewFiles(files));
  if (!pending.size) return;
  const rows = plan.testReview;
  assert(Array.isArray(rows) && rows.length,'Missing testReview for the live-to-candidate changes.');
  const required = new Map(plan.checks.filter(c=>c.required && ['browser','node-test'].includes(c.type))
    .map(c=>[c.id,c]));
  for (const row of rows) {
    assert(Array.isArray(row.files) && row.files.length && row.files.every(f=>files.includes(f)),
      'Review must name exact changed files.');
    assert(['updated','existing'].includes(row.decision) &&
      [row.behavior,row.reason,row.witness].every(s=>typeof s === 'string' && s.trim().length > 0),
      'Describe behavior, updated or existing coverage, rationale and failure witness.');
    assert(Array.isArray(row.checks) && row.checks.length && row.checks.every(id=>required.has(id)),
      'Tie each review decision to required local test checks.');
    if (row.decision === 'updated')
      assert(row.files.some(f=>/^(game\/test\/|\.github\/workflows\/)/.test(f)),
        'An updated-test claim needs a changed test or workflow.');
    const runtime = row.files.some(f=>/^game\/(src\/|art\/|vendor\/|build\.js$)/.test(f));
    if (runtime) for (const profile of profiles) {
      assert(selected.some(c=>c.profile === profile && row.checks.includes(c.check) &&
        inventory[profile]?.some(test=>test.id === c.id && !test.approvedSkip)),
        'No required playable GitHub case in the test review for ' + profile + ': ' + row.behavior);
    }
    row.files.forEach(file=>pending.delete(file));
  }
  assert(!pending.size,'Test review omitted changes: ' + [...pending].join(', '));
}
module.exports = { passedDigest, requiredPassDigest, recommend, digest, inventoryDigest, executedDigest, browserShardCount, verifyHandoff, reviewFiles, verifyTestReview };
