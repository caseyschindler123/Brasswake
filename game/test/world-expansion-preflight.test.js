const assert = require('node:assert/strict');
const { test } = require('node:test');
const { checkExecution, checkPlan, contracts, requirements } = require('./world-expansion-preflight');
const { PROFILES } = require('./scope-policy');

const base = 'a'.repeat(40);
const revision = 'b'.repeat(40);
const browser = 'game/test/browser/';
const makeCase = (suite, title = 'registered case for ' + suite) => ({ file: browser + suite + '.js', title });

function audit(overrides = {}) {
  return { base, revision, contracts: [], families: [], controls: [], fixtures: [], hostedSuites: [],
    unclassifiedRuntime: [], unresolvedFixtures: [], verification: { selection: { files: [] } }, ...overrides };
}

function plan(suites, cases) {
  return { version: 1, base, revision, kind: 'combined', checks: [
    { id: 'diff', type: 'diff', required: true },
    ...PROFILES.map(profile => ({ id: profile, type: 'browser', required: true, profile, suites, cases })),
  ] };
}

test('all eleven expansion journeys must be registered and covered in every profile', () => {
  assert.equal(contracts.length, 11);
  const scope = audit({ contracts });
  const proposed = plan(['world-expansion'], contracts);
  assert.equal(requirements(scope).length, contracts.length * PROFILES.length);
  const missing = contracts.at(-1);
  assert.throws(() => checkPlan(proposed, scope, profile => profile === 'phone-webkit' ? contracts.slice(0, -1) : contracts),
    error => error.message.includes('phone-webkit') && error.message.includes(missing.title));
  proposed.checks.find(check => check.profile === 'phone-webkit').cases = contracts.slice(0, -1);
  assert.throws(() => checkPlan(proposed, scope, () => contracts),
    error => error.message.includes('missing required cases') && error.message.includes(missing.title));
  assert.deepEqual(checkPlan(plan(['world-expansion'], contracts), scope, () => contracts).map(item => item.consumerSuites),
    Array.from({ length: contracts.length * PROFILES.length }, () => ['world-expansion']));
});

test('declared suites and changed helper consumers require their own registered cases', () => {
  const registered = {
    'first-day': [makeCase('first-day')], journeys: [makeCase('journeys')], 'living-world': [makeCase('living-world')],
    playability: [makeCase('playability')], venues: [makeCase('venues')],
  };
  const direct = makeCase('world-travel');
  const changed = 'game/src/scene_b.js';
  const scope = audit({ verification: { selection: { files: [changed] } },
    fixtures: [{ file: browser + 'movement.js', casesIn: [direct.file] }],
    families: [{ name: 'Named contract', cases: [{ file: direct.file, titles: [direct.title] }] }] });
  const suites = [...Object.keys(registered), 'world-travel'];
  const collect = (_profile, requested) => requested.flatMap(suite => registered[suite] || [direct]);
  const consumerCases = Object.values(registered).flat();
  assert.throws(() => checkPlan(plan(suites, consumerCases), scope, collect), /movement\.js fixture consumer/);
  assert.throws(() => checkPlan(plan(suites, [...consumerCases.filter(item => item.file !== browser + 'journeys.js'), direct]), scope, collect),
    /scene_b\.js shared consumer/);
  // The directly passing journey also satisfies the named requirement and helper consumer.
  assert.equal(checkPlan(plan(suites, [...consumerCases, direct]), scope, collect).length, PROFILES.length * 6);
});

test('repeating an identical case and profile for the same suites fails instead of replaying it', () => {
  const scope = audit();
  const fixture = makeCase('cartography');
  const proposed = plan(['smoke', 'cartography'], [fixture]);
  proposed.checks.push({ ...proposed.checks[1], id: 'repeat', suites: ['cartography', 'smoke'] });
  assert.throws(() => checkPlan(proposed, scope, () => [fixture]), /repeats an equivalent required check/);
});

test('an unplanned case with the same title suffix blocks evidence before browser execution', () => {
  const fixture = makeCase('cartography', 'verify the waypoint');
  const other = makeCase('cartography', 'before retreat, verify the waypoint');
  assert.throws(() => checkPlan(plan(['cartography'], [fixture]), audit(), () => [fixture, other]),
    /must register exactly the requested cases/);
});

test('passing exact cases must use the same package across profiles', () => {
  const scope = audit({ contracts });
  const proposed = plan(['world-expansion'], contracts);
  const selected = checkPlan(proposed, scope, () => contracts);
  const runtime = [{ sha256: '1'.repeat(64) }, { sha256: '2'.repeat(64) }];
  const receipt = { plan: proposed, results: proposed.checks.filter(check => check.type === 'browser').map(check => ({
    id: check.id, runtime, status: 'passed', completed: check.cases.map(item => ({ ...item, status: 'passed' })),
  })) };
  assert.doesNotThrow(() => checkExecution(receipt, scope, selected));
  receipt.results[0].completed.pop();
  assert.throws(() => checkExecution(receipt, scope, selected), /missing passed cases/);
  receipt.results[0].runtime = [runtime[0], { sha256: '3'.repeat(64) }];
  assert.throws(() => checkExecution(receipt, scope, selected), /different packages/);
});
