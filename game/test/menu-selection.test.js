
const test = require('node:test');
const assert = require('node:assert/strict');
const {impactPlan} = require('./impact-plan');
const {browserShards} = require('./select-tests');
const {ALL_SUITES, validSelection} = require('./ui-suites');
const {PROFILES} = require('./scope-policy');

const art = 'game/art/architecture/region-2.webp';
for (const [label, file] of [
  ['shared shell', 'game/src/game.js'],
  ['unmapped feature source', 'game/src/farm_screen.js'],
  ['unregistered menu test', 'game/test/menu-unmapped-fixture.test.js'],
  ['unknown module', 'game/src/menu_unmapped_fixture.js'],
]) {
  test(label + ' retains all checks even when combined with scoped art', () => {
    const plan = impactPlan({files: [file, art]});
    assert.equal(validSelection(plan), true);
    assert.equal(plan.tier, 'full');
    assert.deepEqual(plan.coreGroups, ['all']);
    assert.deepEqual(plan.suites, ALL_SUITES);
    assert.deepEqual(plan.profiles, PROFILES);
    assert.deepEqual(browserShards(plan), [1, 2, 3, 4]);
  });
}

test('scoped art still selects its canary and scene views on all profiles', () => {
  const plan = impactPlan({files: [art]});
  assert.equal(validSelection(plan), true);
  assert.equal(plan.tier, 'focused');
  assert.deepEqual(plan.suites, ['canary', 'scenes']);
  assert.deepEqual(plan.profiles, PROFILES);
  assert.deepEqual(browserShards(plan), [1]);
});

test('a registered feature test selects its focused core command', () => {
  const plan = impactPlan({files: ['game/test/capital-poker.test.js']});
  assert.equal(validSelection(plan), true);
  assert.equal(plan.release, false);
  assert.equal(plan.ui, false);
  assert.deepEqual(plan.coreGroups, ['cards']);
});

test('every menu Node test is selected by local and release commands', () => {
  const fs = require('node:fs');
  const listed = require('./menu-node-inventory');
  const {entries, names} = require('./core-inventory');
  const actual = fs.readdirSync(__dirname)
    .filter(name => /^menu-[\w-]+\.test\.js$/.test(name))
    .map(name => 'test/' + name).sort();
  assert.deepEqual([...listed].sort(), actual);
  const index = entries.findIndex(([label]) => label === 'Menu contracts and integration');
  assert.deepEqual(entries[index][1], ['--test', ...listed]);
  assert.equal(names[index], 'protocol');
  assert.equal(require('../package.json').scripts['test:menu'], 'node test/run-menu-tests.js');
  const focused = impactPlan({files: ['game/test/menu-selection.test.js']});
  assert.deepEqual(focused.coreGroups, ['all']);
  assert.equal(focused.release, false);
});

test('registered session cases are selectable through the named browser suite', () => {
  const {normalizeSuites, ALL_SUITES} = require('./ui-suites');
  assert.deepEqual(normalizeSuites(['menu-session']), ['menu-session']);
  assert.ok(ALL_SUITES.includes('menu-session'));
});
