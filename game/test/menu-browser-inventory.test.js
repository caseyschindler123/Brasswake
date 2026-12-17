const test = require('node:test');
const assert = require('node:assert/strict');
const {browserMenuInventory, groups, inspectBrowserMenuSource} = require('./menu-browser-inventory');

test('every browser file with a legacy selector has one reviewed migration owner', () => {
  const inventory = browserMenuInventory();
  assert.deepEqual(inventory.filter(entry => !entry.owner), []);
  assert.deepEqual(inventory.filter(entry => entry.status !== 'baseline' && !entry.reviewed).map(entry => entry.file).sort(),
    Object.values(groups).flat().sort());
  assert.equal(inventory.find(entry => entry.file === 'live.spec.js').owner, 'hosted');
});

test('exact browser selection accepts registered specs and rejects paths', () => {
  const {exactCase} = require('./browser-check');
  const title = 'menu gallery · packaged HUD opens real Bag and Ledger fixtures';
  assert.deepEqual(exactCase('ui.spec.js › ' + title), {file: 'ui.spec.js', title});
  assert.throws(() => exactCase('../ui.spec.js › ' + title), /Expected a browser filename/);
  assert.throws(() => exactCase('ui.spec.js › bad\nname'), /Expected a browser filename/);
});

test('completed browser migrations reject restored legacy selectors', () => {
  for (const file of ['worlds.js', 'deletion.js', 'arming.js', 'world-expansion-dungeons.js', 'offline.js', 'offline-restart.js', 'painted-release.js', 'dev-mode.js', 'first-day-migration.js', 'music.js', 'offline-flow.js', 'sound.js', 'prologue.js', 'shared-field-gameplay.js', 'battle-boundaries.js', 'world-expansion-overworld.js']) {
    assert.equal(inspectBrowserMenuSource(file, "page.getByRole('heading')"), undefined);
    const regression = inspectBrowserMenuSource(file, "page.locator('#view .view-close')");
    assert.equal(regression.status, 'regression');
    assert.equal(regression.owner, undefined);
  }
});

test('gallery world gesture locators do not allow other shell roots or duplicate uses', () => {
  const lines = ["  const canvas = page.locator('#stage canvas.over');",
    "    const stage = page.locator('#stage');"];
  const file = 'menu-gallery-world.js';
  assert.equal(inspectBrowserMenuSource(file, lines.join('\n')), undefined);
  assert.deepEqual(inspectBrowserMenuSource(file, [...lines, lines[0]].join('\n')).roots, [3]);
  assert.deepEqual(inspectBrowserMenuSource(file, [...lines, "await page.locator('#sheet').click();"].join('\n')).roots, [3]);
  assert.deepEqual(inspectBrowserMenuSource('menu-gallery-market.js', lines.join('\n')).roots, [1, 2]);
});

test('gallery ownership distinguishes mounted encounter checks from exact dialogue compatibility debt', () => {
  const market = [
    "await expect(page.locator('#enc')).toBeHidden();",
    "const encounter = page.locator('#enc');",
    "const encounter=page.locator('#enc');",
    "await speech(page,'#say [data-a=reidlesson][data-id=oats]');",
    "const encounter=harvest.locator('#enc');",
    "await speech(page,'#say [data-a=ctrade]');",
  ].join('\n');
  const player = [
    "const encounter = page.locator('#enc');",
    "const encounter = page.locator('#enc'), editor = encounter.locator('#sql');",
  ].join('\n');
  const activity = [
    "const panel=page.locator('#enc:visible');",
    "await expect(page.locator('#enc:visible #sql')).toBeEditable();",
    "await page.locator('#enc:visible .q-foot [data-a=\"qleave\"]').click();",
  ].join('\n');
  const inspect = (file, text, owner) => inspectBrowserMenuSource('menu-gallery-' + file + '.js', text, owner);
  assert.equal(inspect('market', market).owner, 'economy');
  assert.deepEqual(inspect('market', market).reviewed.map(({kind}) => kind), [
    'native-encounter', 'native-encounter', 'native-encounter', 'dialogue-compatibility', 'native-encounter', 'dialogue-compatibility',
  ]);
  assert.equal(inspect('player', player).owner, 'ledger');
  assert.equal(inspect('activity', activity).owner, 'activities');
  assert.deepEqual(inspect('activity', activity).reviewed.map(({kind}) => kind),
    ['native-encounter', 'native-encounter', 'native-encounter']);
  const changes = [
    ['market', market.replace('data-a=ctrade', 'data-a=other'), 'economy'],
    ['market', market + "\nawait page.locator('#enc').click();", 'economy'],
    ['player', player.replace('page.locator', 'dialogue.locator'), 'ledger'],
    ['player', player + "\nawait page.locator('.sheet-x').click();", 'ledger'],
    ['activity', activity.replace('qleave', 'genericclose'), 'activities'],
    ['activity', activity + "\nconst panel=page.locator('#enc:visible');", 'activities'],
  ];
  for (const [file, altered, owner] of changes) {
    assert.equal(inspect(file, altered, owner).status, 'regression');
    assert.equal(inspect(file, altered, owner).owner, undefined);
  }
});

test('the Notice board drill tracks only the exact mounted encounter selector', () => {
  const file = 'menu-session.js';
  const native = "const encounter = page.locator('#enc'), editor = encounter.locator('#sql');";
  const record = inspectBrowserMenuSource(file, native);
  assert.equal(record.owner, 'session');
  assert.deepEqual(record.reviewed, [{line: 1, kind: 'native-encounter'}]);
  for (const changed of [native.replace('#sql', '#other'), native + '\n' + native,
    native + "\nawait page.locator('#view .pclose').click();"]) {
    const regression = inspectBrowserMenuSource(file, changed);
    assert.equal(regression.status, 'regression');
    assert.equal(regression.owner, undefined);
  }
  assert.equal(inspectBrowserMenuSource('unowned-session.js', native).owner, undefined);
  const oldMap = "await page.locator('#view .pclose').first().click();";
  assert.equal(inspectBrowserMenuSource('world-expansion-overworld.js', oldMap).status, 'regression');
});
