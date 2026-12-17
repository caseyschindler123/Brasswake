'use strict';

const fs = require('node:fs');
const {createHash} = require('node:crypto');
const path = require('node:path');

// Reviewed ownership for files that still mention legacy menu selectors.
// Once the last selector is removed, retire the entry in that migration.
const groups = {
  checks: ['dungeon-helper.js', 'first-day-helper.js', 'fishing-fixture.js',
    'flow.js', 'intro-helper.js', 'journeys.js', 'landscape-ui.js', 'story-flow.spec.js', 'ui.spec.js'],
  economy: ['farm.js', 'profession-curriculum.js', 'skill-system.js'],
  equipment: ['equipment.js', 'mounts.js'],
  ledger: ['hosted-practice.js', 'learning-boundaries.js', 'learning.js', 'level-progression.js',
    'query-feedback.js', 'shared-sql-progression.js'],
  dialogue: ['first-day.js', 'guided-gulls.js', 'npc-appearance.js',
    'reid-lessons.js', 'living-world.js', 'venues.js'],
  world: ['cartography.js', 'household-diagonal.js', 'housing-furnishings.js', 'joystick.js',
    'regional-towns.js', 'settlements.js', 'world-buildings.js', 'world-travel.js'],
  activities: ['backstab.js', 'battle-release.js', 'battle-risk.js', 'creature-attacks.js',
    'dungeons.js', 'live-combat.js', 'riverboat-fishing.js',
    'world-expansion-entrances.js'],
  session: ['playability.js'],
  hosted: ['live.spec.js'],
};

// Session selectors retired in 2816eda6. The exact parent source remains
// reportable on parallel branches until their session migration lands.
const completed = {
  "painted-release.js": "40f25d5fa6fda590b32ca46cc56b24a909df6439681f89d0413b8e6a4f0c80f5",
  "offline-restart.js": "2959a58888934bddee8fe3f9b59cb0fa77950480ad6b24820aa84c2968ac0929",
  "offline.js": "770346dfdcc0583a470b71a045eb5384ed73d731bb6b284bfee8e3eee8ce844e",
  "world-expansion-dungeons.js": "1105ec30b8bbecf468264c47de2c6a76caf8a2c20cfcccf437cc9e935d12a7c4",
  "arming.js": "2371b7c4a186f7206712b6326d1804559a0e35d77ea81ee1e2695d081b1864f4",
  "deletion.js": "b7718c7a2bfbd9d1b6b2bdd3db0ff35daf14859434cd1dde499a010e7d9f4cd8",
  "worlds.js": "580e57440dc641c89680335f7821483024bcb7de75505b8febb4986323d391ee",
};

const retired = new Set(['dev-mode.js', 'first-day-migration.js', 'music.js', 'offline-flow.js', 'sound.js', 'prologue.js', 'shared-field-gameplay.js', 'battle-boundaries.js', 'world-expansion-overworld.js']);

// The gallery's two exact scene locators exercise actual zoom and contact hit
// testing. Repeated uses or other shell roots still need ownership review.
const worldGestureLocators = [
  "  const canvas = page.locator('#stage canvas.over');",
  "    const stage = page.locator('#stage');",
];
// Track exact browser references. Dialogue compatibility remains visible
// separately from mounted native encounters.
const reviewedReferences = {
  'menu-session.js': {owner: 'session', refs: [
    ["const encounter = page.locator('#enc'), editor = encounter.locator('#sql');", 'native-encounter'],
  ]},
  'menu-gallery-activity.js': {owner: 'activities', refs: [
    ["const panel=page.locator('#enc:visible');", 'native-encounter'],
    ["await expect(page.locator('#enc:visible #sql')).toBeEditable();", 'native-encounter'],
    ["await page.locator('#enc:visible .q-foot [data-a=\"qleave\"]').click();", 'native-encounter'],
  ]},
  'menu-gallery-market.js': {owner: 'economy', refs: [
    ["await expect(page.locator('#enc')).toBeHidden();", 'native-encounter'],
    ["const encounter = page.locator('#enc');", 'native-encounter'],
    ["const encounter=page.locator('#enc');", 'native-encounter'],
    ["await speech(page,'#say [data-a=reidlesson][data-id=oats]');", 'dialogue-compatibility'],
    ["const encounter=harvest.locator('#enc');", 'native-encounter'],
    ["await speech(page,'#say [data-a=ctrade]');", 'dialogue-compatibility'],
  ]},
  'menu-gallery-player.js': {owner: 'ledger', refs: [
    ["const encounter = page.locator('#enc');", 'native-encounter'],
    ["const encounter = page.locator('#enc'), editor = encounter.locator('#sql');", 'native-encounter'],
  ]},
};
const rootSelector = /#(?:sheet|view|say|title|fight|enc|coach|odq|stage)(?![\w-])/;
const legacyControl = /\.sheet-x\b|\.view-close\b|#sheet-body\b|\.menu-back\b|\.menu-frame-header\b/;

function inspectBrowserMenuSource(file, source, owner) {
  const text = source.replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const native = new Set(file === 'menu-gallery-world.js' ? worldGestureLocators : []);
  const roots = lines.flatMap((line, index) => {
    if (!rootSelector.test(line) || native.delete(line)) return [];
    return [index + 1];
  });
  const controls = lines.flatMap((line, index) => legacyControl.test(line) ? [index + 1] : []);
  if (!roots.length && !controls.length) return undefined;
  if (retired.has(file)) return {file, roots, controls, owner: undefined, status: 'regression'};
  if (Object.hasOwn(completed, file)) {
    const parallel = createHash('sha256').update(text).digest('hex') === completed[file];
    const previousOwner = ['arming.js', 'painted-release.js'].includes(file) ? 'equipment' : file === 'world-expansion-dungeons.js' ? 'activities' : 'session';
    return {file, roots, controls, owner: parallel ? previousOwner : undefined, status: parallel ? 'baseline' : 'regression'};
  }
  const reviewed = reviewedReferences[file];
  if (reviewed) {
    const exact = !controls.length && roots.length === reviewed.refs.length &&
      roots.every((number, index) => lines[number - 1].trim() === reviewed.refs[index][0]);
    if (!exact) return {file, roots, controls, owner: undefined, status: 'regression'};
    return {file, owner: reviewed.owner, roots, controls,
      reviewed: reviewed.refs.map(([, kind], index) => ({line: roots[index], kind}))};
  }
  return {file, owner, roots, controls};
}

function browserMenuInventory(directory = path.join(__dirname, 'browser')) {
  const owners = new Map();
  for (const [owner, files] of Object.entries(groups)) {
    for (const file of files) {
      if (owners.has(file)) throw Error('Duplicate browser menu owner: ' + file);
      owners.set(file, owner);
    }
  }
  return fs.readdirSync(directory).filter(file => file.endsWith('.js')).sort().flatMap(file => {
    const record = inspectBrowserMenuSource(file, fs.readFileSync(path.join(directory, file), 'utf8'), owners.get(file));
    return record ? [record] : [];
  });
}

if (require.main === module) process.stdout.write(JSON.stringify(browserMenuInventory(), null, 2) + '\n');

module.exports = {browserMenuInventory, groups, inspectBrowserMenuSource};
