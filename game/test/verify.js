const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { selection, saveSelection } = require('./select-tests');
const { decodeSelection } = require('./selection-transport');
const { validSelection } = require('./ui-suites');
const deferUI = process.argv.includes('--defer-ui');
const useSelection = process.argv.includes('--use-selection');
if (deferUI && process.argv.includes('--ui')) throw new Error('Cannot defer an explicit --ui request');
if (useSelection && !deferUI) throw new Error('Shared CI selection requires --defer-ui.');
process.chdir(path.resolve(__dirname, '..'));
delete process.env.BW_LIVE;

function run(label, args) {
  console.log('\n' + label);
  const result = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
const selected = useSelection ? decodeSelection(process.env.BW_SELECTION)
  : selection({ forceFull: process.argv.includes('--ui') });
if (!validSelection(selected)) throw new Error('Invalid verification selection.');
const groups=new Set(selected.coreGroups);
const entries=[
  ['Packed art', ['../arttools/check_packed_art.js']],
  ['Engine and content', ['test/test.js']],
  ['Character skills, attributes and professional actions', ['--test', 'test/progression.test.js', 'test/character-levels.test.js', 'test/advancement-rewards.test.js', 'test/advancement-orders.test.js', 'test/practice/practice-scenarios.test.cjs', 'test/balance/progression-release.test.cjs', 'test/balance/pack.test.cjs', 'test/farm.test.js', 'test/field-journal.test.js', 'test/outdoor-ecology.test.js', 'test/fishing-cast.test.js', 'test/fishing-catalog.test.js', 'test/fishing-landing.test.js', 'test/fishing-rewards.test.js', 'test/fishing-school-rules.test.js', 'test/fishing-schools.test.js', 'test/fishing-school-receipts.test.js', 'test/battle-rules.test.js', 'test/slice-trials.test.js', 'test/creature-loot.test.js','test/creature-attacks.test.js', 'test/live-combat.test.js', 'test/techniques.test.js', 'test/combat-controller.test.js', 'test/skill-actions.test.js', 'test/backstab.test.js', 'test/npc-appearance.test.js','test/equipment-rules.test.js','test/equipment-view.test.js','test/resource-equipment.test.js', 'test/item-mass.test.js']],
  ['Arrival, first-day teaching and companion routing', ['--test', 'test/first-day.test.js', 'test/beginner-delivery.test.js', 'test/reid-lessons.test.js', 'test/prologue.test.js', 'test/learning.test.js', 'test/learning-history.test.js', 'test/profession-curriculum.test.js', 'test/advanced-sql.test.js', 'test/practice-answers.test.js']],
  ['Narrative continuity and town quests', ['--test', 'test/narrative_test.js', 'test/town-quests.test.js']],
  ['World geography, construction and migration', ['--test', 'test/geography.test.js', 'test/buildings.test.js', 'test/building-cache.test.js', 'test/world-progress.test.js', 'test/world-expansion-fishing.test.js', 'test/eightfold-ecology.test.js', 'test/world-services.test.js', 'test/cartography.test.js', 'test/region-progression-guidance.test.js', 'test/navigation.test.js', 'test/water-depth.test.js', 'test/personal-boats.test.js', 'test/market-drawbridge.test.js', 'test/boat-cargo.test.js', 'test/boat-charters.test.js', 'test/interiors.test.js', 'test/home-restoration.test.js','test/settlements.test.js','test/tallyport-plan.test.js','test/regional-town-plans.test.js','test/tallyport-architecture.test.js','test/estates.test.js','test/housing-furnishings.test.js','test/furnishing-geometry.test.js']],
  ['Poker', ['test/pk_test.js']],
  ['Casino', ['--test', 'test/house_test.js', 'test/exam-mastery.test.js', 'test/capital-poker.test.js', 'test/poker-reads.test.js']],
  ['Sound and magic', ['--test', 'test/effects.test.js']],
  ['Dungeon layouts and progression', ['--test', 'test/dungeons.test.js', 'test/dungeon-progress.test.js', 'test/dungeon-play.test.js', 'test/architecture-dungeon.test.js', 'test/architecture-art.test.js']],
  ['Music routing, assets and playback lifecycle', ['--test', 'test/music.test.js']],
  ['World ownership, continuous motion and presentation', ['--test', 'test/worlds_test.js', 'test/movement.test.js', 'test/interaction-rules.test.js', 'test/actor-rig.test.js', 'test/painted-character.test.js', 'test/fitted-head-integration.test.js', 'test/paper-hand.test.js', 'test/painted-book-carry.test.js', 'test/human-locomotion.test.js', 'test/human-costume.test.js', 'test/human-sprites.test.js', 'test/living-places.test.js', 'test/landscape.test.js', 'test/respawn.test.js','test/attachment-fit.test.js','test/deletion-rules.test.js','test/mounts.test.js','test/save-compatibility.test.js','test/progression-reset.test.js','test/progression-snapshots.test.js']],
  ['Build', ['build.js']],
  ['Workflow tooling', ['--test', 'test/workflow.test.js', 'test/protocol.test.js', 'test/scope.test.js', 'test/release-queue.test.js', 'test/repair-validation.test.js']],
  ['Offline storage and server', ['--test','test/server.test.js','test/offline.test.js']],
];
const names=['assets','engine','actors','world','engine','world','cards','cards','effects','world','audio','actors','build','protocol','packaging'];
for(let i=0;i<entries.length;i++)if(groups.has('all')||groups.has(names[i]))run(...entries[i]);
const compact = {
  'quick-world': ['interiors', 'building-cache', 'home-restoration', 'movement', 'tallyport-architecture'],
  'quick-combat': ['combat-controller', 'battle-rules'],
  'quick-inventory': ['item-mass', 'equipment-rules', 'equipment-view', 'progression', 'character-levels', 'advancement-rewards', 'advancement-orders'],
  'quick-sql': ['learning', 'advanced-sql', 'learning-history', 'profession-curriculum', 'practice-answers'],
  'quick-audio': ['effects', 'music'],
  'quick-saves': ['save-compatibility', 'progression-reset', 'progression-snapshots'],
};
const affectedTests = Object.entries(compact).flatMap(([name, names]) => groups.has(name) ? names : []);
if (affectedTests.length)
  run('Affected gameplay and historical save checks', ['--test', ...affectedTests.map(name => 'test/' + name + '.test.js')]);
if (groups.has('all') || groups.has('actors') || (groups.has('assets') && selected.tier !== 'quick'))
  run('Illustrated creature animation', ['--test', 'test/illustrated-creatures.test.js','test/enemy-painted-actions.test.js']);
if(selected.ui&&!deferUI&&!groups.has('all')&&!groups.has('build'))run('Build for selected local browser checks',['build.js']);
console.log('\nVerification tier: ' + selected.tier + '. ' + selected.reason);
if (!useSelection) saveSelection(selected);
if (selected.ui && deferUI) {
  console.log('Selected browser suites are deferred to the authoritative CI release gate.');
} else if (selected.ui) {
  process.env.BW_UI_SUITES = JSON.stringify(selected.suites);
  if (selected.sessionProfile) process.env.BW_UI_SESSION_PROFILE = selected.sessionProfile.id;
  else delete process.env.BW_UI_SESSION_PROFILE;
  process.env.BW_SCENES=JSON.stringify(selected.scenes);process.env.BW_SCENE_PROFILES=JSON.stringify(selected.sceneProfiles);
  if (process.env.CI) run('Install required browsers', ['test/install-browsers.js']);
  run('Selected browser interactions', ['test/run-ui.js']);
}
