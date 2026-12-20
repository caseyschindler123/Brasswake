const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { auditRange } = require('./browser-fixture-audit');

function repository(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'brasswake-journey-audit-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-b', 'main');
  git('config', 'user.email', 'brasswake-test@example.invalid');
  git('config', 'user.name', 'Brasswake audit test');
  git('config', 'commit.gpgsign', 'false');
  function commit(files) {
    for (const [name, contents] of Object.entries(files)) {
      const file = path.join(root, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, contents + '\n');
    }
    git('add', '--all');
    git('commit', '-m', 'Fixture revision');
    return git('rev-parse', 'HEAD');
  }
  return { commit, root };
}

test('reports old selectors and moved controls when a similar Atlas control survives', t => {
  const { commit, root } = repository(t);
  const base = commit({
    'game/src/game.js': '<button data-a="cmapregion">Region</button><button data-a="oldbuy">Buy</button>',
    'game/src/cartography_screen.js': '<button data-a="cmapregion">Atlas Region</button>',
    'game/test/browser/world-travel.js': "test('map destination', () => page.locator('[data-a=cmapregion]'))",
    'game/test/browser/cartography.js': "test('map destination', () => page.locator('[data-a=cmapregion]'))",
    'game/test/browser/equipment.js': "test('purchase', () => page.locator('[data-a=\"oldbuy\"]'))",
  });
  const revision = commit({
    'game/src/game.js': '<select data-cmap-region></select><button data-a="shopreview">Buy</button>',
    'game/src/unknown.js': 'const result = 99;',
    'game/src/first_day.js': 'const guidePresentation = true;',
    'game/src/scene_b.js': 'const labelTargets = [];',
    'game/test/browser/equipment.js': "test('purchase', () => page.locator('[data-a=shopreview]'))",
    'game/test/browser/learning-boundaries.js': '// shop cases',
  });
  const audit = auditRange(base, revision, root);
  assert.deepEqual(auditRange(base, revision, path.join(root, 'game')), audit);
  assert.equal(audit.revision, revision);
  const tracking = audit.families.find(family => family.name === 'Map and objective tracking');
  assert(tracking.cases.some(item => item.file === 'game/test/browser/world-travel.js'));
  for (const name of ['Automatic first-day conversations', 'World nameplates and contact selection']) {
    const overlap = audit.families.find(family => family.name === name);
    assert(overlap.cases.some(item => item.file === 'game/test/browser/living-world.js' &&
      item.titles.includes('the active guide stays tappable when a town resident overlaps her')));
  }
  const selling = audit.families.find(family => family.name === 'Merchant stock and sale');
  const nameplate = audit.families.find(family => family.name === 'World nameplates and contact selection')
    .cases.find(item => item.file.endsWith('/npc-appearance.js'));
  assert.deepEqual(nameplate.titles, ['NPC names stay anchored and a tap selects the speaker and reveals the job']);
  assert(fs.readFileSync(path.resolve(__dirname,'browser/npc-appearance.js'),'utf8').includes(nameplate.titles[0]));
  assert(selling.cases.some(item => item.file === 'game/test/browser/learning-boundaries.js'));
  assert.deepEqual(audit.controls, [
    { file: 'game/test/browser/cartography.js', controls: ['cmapregion'], casesIn: ['game/test/browser/cartography.js'] },
    { file: 'game/test/browser/equipment.js', controls: ['oldbuy'], casesIn: ['game/test/browser/equipment.js'] },
    { file: 'game/test/browser/world-travel.js', controls: ['cmapregion'], casesIn: ['game/test/browser/world-travel.js'] },
  ]);
  assert.deepEqual(audit.unclassifiedRuntime, ['game/src/unknown.js']);
  assert.deepEqual(audit.hostedSuites, ['smoke', 'arrival', 'battle']);
});

test('an acceptance fixture change calls out production checks without changing the browser gate', t => {
  const { commit, root } = repository(t);
  const base = commit({ 'game/test/browser/intro-helper.js': 'const old = true;' });
  const revision = commit({ 'game/test/browser/intro-helper.js': 'const old = false;' });
  const audit = auditRange(base, revision, root);
  assert.deepEqual(audit.families, []);
  assert.deepEqual(audit.hostedSuites, ['smoke', 'arrival']);
});

test('reaches native cases through a shared helper and keeps the hosted acceptance suites separate', t => {
  const { commit, root } = repository(t);
  const browser = "game/test/browser/";
  const base = commit({
    'game/src/game.js': '<button data-a="headtotown">Go</button>',
    [browser + "step.js"]: "const click = page => page.locator('[data-a=headtotown]').click();",
    [browser + "arrival-bridge.js"]: "const step = require('./step');",
    [browser + "smoke.js"]: "const bridge = require('./arrival-bridge');\ntest('arrival to town', () => bridge());",
    [browser + "live.spec.js"]: "const step = require('./step');\ntest('public arrival', () => step());",
  });
  const revision = commit({
    'game/src/game.js': '<button data-a="entertown">Go</button>',
    [browser + "step.js"]: "const click = page => page.locator('[data-a=entertown]').click();",
  });
  const audit = auditRange(base, revision, root);
  assert.deepEqual(audit.controls, [
    { file: browser + "step.js", controls: ["headtotown"], casesIn: [browser + "smoke.js"] },
  ]);
  assert.deepEqual(audit.hostedSuites, ["smoke", "arrival", "audio", "battle", "offline"]);
  const fixtureOnly = auditRange(revision, commit({
    [browser + "step.js"]: "const click = page => page.getByRole('button').click();",
  }), root);
  assert.deepEqual(fixtureOnly.controls, []);
  assert.deepEqual(fixtureOnly.fixtures, [{ file: browser + "step.js", casesIn: [browser + "smoke.js"] }]);
});

test('shared SQL controls, public topology and measured entrances require their unchanged consumers', t => {
  const { commit, root } = repository(t);
  const expected = [
    ['Shared battle and practice SQL workspace', ['game/src/style.css'], [
      ['hosted-practice', 'hosted practice shares a readable SQL workspace across phone rotation'],
      ['landscape-ui', 'battle symbol shortcuts sit beside the centered keyboard and toggle symbols'],
    ]],
    ['Public roads and ferry approaches', ['game/src/world_atlas.js'], [
      ['world-buildings', 'surface roads join the mainland towns and connect each island town to its ferry piers'],
      ['world-travel', 'all four ferry routes sail both ways for free and chart their actual sea lanes'],
    ]],
    ['Measured surface dungeon entrances', ['game/src/dungeon_surface_entrances.js'], [
      ['dungeons', 'dungeon exteriors have full landforms or buildings and usable centered doorways in all eight regions'],
    ]],
  ];
  const browser = 'game/test/browser/';
  const unchangedCases = Object.fromEntries(expected.flatMap(([, , cases]) => cases.map(([stem, title]) =>
    [browser + stem + '.js', 'test(' + JSON.stringify(title) + ', () => {});'])));
  const base = commit({
    ...unchangedCases,
    'game/src/style.css': '.battle-query-symbols { gap: 4px; }',
    'game/src/world_atlas.js': 'const countryBridges = [[10, 20]];',
    'game/src/dungeon_surface_entrances.js': 'const DungeonSurfaceEntrances = [{\n  sill: [50, 90],\n}];',
  });
  const revision = commit({
    'game/src/style.css': '.battle-query-symbols { gap: 7px; }',
    'game/src/world_atlas.js': 'const countryBridges = [[12, 20]];',
    'game/src/dungeon_surface_entrances.js': 'const DungeonSurfaceEntrances = [{\n  sill: [62, 93],\n}];',
  });
  const audit = auditRange(base, revision, root);
  assert.deepEqual(audit.families, expected.map(([name, source, cases]) => ({
    name, source, cases: cases.map(([stem, title]) => ({ file: browser + stem + '.js', titles: [title] })),
  })));
  assert.deepEqual(audit.fixtures, []);
  assert.deepEqual(audit.controls, []);
  assert.deepEqual(audit.unclassifiedRuntime, []);
  const adjacent = commit({
    'game/src/style.css': '.notice { font-size: 15px; }\n.battle-query-symbols { gap: 7px; }',
    'game/src/world_atlas.js': 'const sceneryTint = 2;\nconst countryBridges = [[12, 20]];',
    'game/src/dungeon_surface_entrances.js': 'const roofTint = false;\nconst DungeonSurfaceEntrances = [{\n  sill: [62, 93],\n}];',
  });
  const unrelated = auditRange(revision, adjacent, root);
  assert.deepEqual(unrelated.families, []);
  assert.deepEqual(unrelated.unclassifiedRuntime, [
    'game/src/dungeon_surface_entrances.js', 'game/src/style.css', 'game/src/world_atlas.js',
  ]);
});

test('the guided gull helper requires fresh journeys and the reload receipt, and parcel edits require the paid deed', t => {
  const { commit, root } = repository(t);
  const browser = 'game/test/browser/';
  const paths = ['warrior','thief','mage','crafter'];
  const journeyTitles = paths.map(path => 'a new player meets Tamsin, learns SQL and completes the guided day without skipping · ' + path);
  const savedReceipt = 'first-day receipts · an earned third gull remains ready after reload and only a confirmed old-weapon sale advances';
  const deed = 'a paid legacy deed places one home with no second debit and survives reload';
  const base = commit({
    [browser + 'guided-gulls.js']: 'module.exports = { expectedPerVictory: true };',
    [browser + 'journeys.js']: "const helper = require('./guided-gulls');\n" +
      journeyTitles.map(title => 'test(' + JSON.stringify(title) + ', () => helper());').join('\n'),
    [browser + 'first-day-migration.js']: 'test(' + JSON.stringify(savedReceipt) + ', () => {});',
    [browser + 'world-buildings.js']: 'test(' + JSON.stringify(deed) + ', () => {});',
    'game/src/game.js': 'const victory = () => FirstDay.victory(actor, enemy, body);',
    'game/src/tallyport_plan.js': "const buildings = [\n  parcel(14, 'Chandler', 334, 910, 5, 4),\n];",
  });
  const revision = commit({
    [browser + 'guided-gulls.js']: 'module.exports = { expectedPerVictory: false };',
    'game/src/game.js': 'const victory = () => FirstDay.victory(actor, enemy, life);',
    'game/src/tallyport_plan.js': "const buildings = [\n  parcel(14, 'Chandler', 338, 903, 5, 4),\n];",
  });
  const audit = auditRange(base, revision, root);
  assert.deepEqual(audit.families, [
    { name: 'Guided gull victories, Tamsin and saved receipts', source: ['game/src/game.js', browser + 'guided-gulls.js'],
      cases: [
        ...journeyTitles.map(title => ({ file: browser + 'journeys.js', titles: [title] })),
        { file: browser + 'first-day-migration.js', titles: [savedReceipt] },
      ] },
    { name: 'Tallyport parcels and paid legacy deed placement', source: ['game/src/tallyport_plan.js'],
      cases: [{ file: browser + 'world-buildings.js', titles: [deed] }] },
  ]);
  assert.deepEqual(audit.fixtures, [{ file: browser + 'guided-gulls.js', casesIn: [browser + 'journeys.js'] }]);

  const helperOnly = commit({
    [browser + 'guided-gulls.js']: 'module.exports = { expectedPerVictory: true };',
  });
  assert.deepEqual(auditRange(revision, helperOnly, root).families, [{
    ...audit.families[0], source: [browser + 'guided-gulls.js'],
  }]);
  const cosmetic = commit({
    'game/src/game.js': 'const bannerHue = 32;',
    'game/src/tallyport_plan.js': 'const roofTint = 24;',
  });
  // Remove genuine symbols in one revision so the next unrelated edit has
  // neither a removed nor an added consumer boundary.
  const adjacent = commit({
    'game/src/game.js': 'const bannerHue = 37;',
    'game/src/tallyport_plan.js': 'const roofTint = 31;',
  });
  const unrelated = auditRange(cosmetic, adjacent, root);
  assert.deepEqual(unrelated.families, []);
  assert.deepEqual(unrelated.unclassifiedRuntime, ['game/src/game.js', 'game/src/tallyport_plan.js']);
});
