const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { selection, saveSelection } = require('./select-tests');
const { decodeSelection } = require('./selection-transport');
const { validSelection } = require('./ui-suites');
const deferUI = process.argv.includes('--defer-ui');
const useSelection = process.argv.includes('--use-selection');
const preparedBuild = process.argv.includes('--prepared-build');
if (preparedBuild && !useSelection) throw Error('A prepared build requires the exact shared CI selection.');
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
const {entries, names} = require('./core-inventory');
for (let i = 0; i < entries.length; i++) {
  if (preparedBuild && names[i] === 'build') continue;
  if (groups.has('all') || groups.has(names[i])) run(...entries[i]);
}
const compact = {
  'quick-world': ['interiors', 'building-cache', 'home-restoration', 'movement', 'tallyport-architecture'],
  'quick-combat': ['combat-controller', 'battle-rules'],
  'quick-inventory': ['item-mass', 'equipment-rules', 'equipment-view', 'progression', 'character-levels', 'advancement-rewards', 'advancement-orders'],
  'quick-sql': ['learning', 'sql-mastery', 'advanced-sql', 'learning-history', 'profession-curriculum', 'practice-answers'],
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
