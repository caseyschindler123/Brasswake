'use strict';

const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');
const {before, test} = require('node:test');
const initSQL = require('sql.js/dist/sql-wasm-inline.js');
const SQLLearning = require('../src/profession_learning');
const SqlScreen = require('../src/sql_presentation');
const Character = require('../src/development_presentation');
const Levels = require('../src/character_levels');
const Rewards = require('../src/advancement_rewards');

let SQL;
before(async () => { SQL = await initSQL(); });

function actor(level = 1, combinedTomes = 0) {
  const character = {uid: 'warrior', ...Levels.newProgression('warrior')};
  Object.assign(character.progression, {xp: Levels.table[level - 1].totalXp,
    unlockedCap: Math.max(50, level), combinedTomes});
  return character;
}
const context = {actorId: 'warrior', worldId: 1, inventoryRevision: 0};
const combined = Rewards.item('combined', {id: 'combined', tier: 1});

test('skill and attribute plus and minus stage whole points and only show draft actions for changes', () => {
  assert.deepEqual(Character.tabs, ['Skills', 'Attributes', 'Techniques', 'Stats']);
  const character = actor(2);
  const before = structuredClone(character);
  const options = {context};
  const start = Character.points(character, options);
  assert.deepEqual([start.hasDraft, start.canApply, start.remaining], [false, false, 8]);
  const draft = Character.stage(character, options, 'smith', 1);
  assert.deepEqual([draft.hasDraft, draft.canApply, draft.remaining], [true, true, 7]);
  assert.deepEqual(draft.rows.find(row => row.id === 'smith'),
    {id: 'smith', current: 0, ceiling: 46, staged: 1, proposed: 1, canUndo: true, canStage: true});
  const undo = Character.stage(character, {...options, changes: draft.changes}, 'smith', -1);
  assert.deepEqual([undo.hasDraft, undo.canApply, undo.remaining], [false, false, 8]);
  assert.deepEqual(undo.changes, {});
  const stat = Character.stage(character, {...options, mode: 'stats'}, 'dex', 1);
  assert.equal(stat.rows.find(row => row.id === 'dex').proposed, 36);
  assert.equal(stat.remaining, 1);
  assert.deepEqual(character, before);
});

test('retraining quotes charge and item custody, cancel is read-only, and a bound charge keeps its mode', () => {
  const character = actor(2);
  const before = structuredClone(character);
  const item = Rewards.item('retrain', {id: 'retrain-one', tier: 1});
  const retrain = {item};
  const skillDraft = Character.points(character, {context, retrain, changes: {swords: 10}});
  assert.equal(skillDraft.rows.find(row => row.id === 'swords').proposed, 30);
  assert.deepEqual([skillDraft.chargeBefore, skillDraft.chargeAfter, skillDraft.canApply], [10, 0, true]);
  assert.equal(skillDraft.chargedItem.id, item.id);
  const statDraft = Character.points(character, {context, retrain, mode: 'stats', changes: {dex: 2}});
  assert.deepEqual([statDraft.chargeBefore, statDraft.chargeAfter, statDraft.canApply], [2, 0, true]);
  assert.deepEqual(character, before);

  const choice = Character.stage(character, {context, retrain}, 'swords', 1);
  const committed = Levels.apply(character, {...choice.operation, quoteToken: choice.quote.quoteToken});
  assert.equal(committed.ok, true);
  const bound = {...character, ...committed.delta};
  const locked = Character.points(bound, {context, retrain: {chargeId: item.id}, mode: 'stats'});
  assert.equal(locked.lockedMode, 'skills');
  assert.match(locked.reason, /already assigned/);
  assert.equal(locked.rows.some(row => row.canStage), false);
});

test('the tome detail previews actual 70, 490, 570, and 700 budgets before inventory mutation', () => {
  for (const [level, ordinary] of [[1, 70], [50, 490], [70, 570]]) {
    const preview = Character.tome(actor(level), {context, item: combined});
    assert.deepEqual([preview.ordinary, preview.current, preview.proposed, preview.increase, preview.ceiling],
      [ordinary, ordinary, ordinary + 10, 10, 700]);
  }
  assert.equal(Character.tome(actor(70, 12), {context, item: combined}).proposed, 700);
  const full = Character.tome(actor(70, 13), {context, item: combined});
  assert.equal(full.ok, false);
  assert.equal(full.headroom, 0);
  assert.equal(full.proposed, 700);
  assert.match(full.reason, /fewer than ten/);
});

test('drink shows the quantity, action, and applicable reason', () => {
  assert.deepEqual(Character.draught({count: 2, health: 42, maxHealth: 80}),
    {count: 2, action: 'Drink', disabled: false, reason: null});
  assert.equal(Character.draught({count: 2, health: 80, maxHealth: 80}).reason, 'Health is full.');
  assert.match(Character.draught({count: 2, health: 42, maxHealth: 80, busy: true}).reason, /combat/);
  assert.match(Character.draught({count: 0, health: 42, maxHealth: 80}).reason, /none left/);
});

test('both practice table entry points share rows and the editor keeps its selection and draft', () => {
  const task = SQLLearning.buildTask({profession: 'smith', conceptId: 'sort', variantId: 'dispatch'});
  const draft = {sql: 'SELECT id FROM forge_batches', start: 7, end: 9, scrollTop: 4, scrollLeft: 3};
  const editor = SqlScreen.sandbox(task, draft);
  assert.deepEqual(editor.draft, draft);
  const tableFromSchema = SqlScreen.table(task, editor.tables[0].name, {SQL});
  const tableFromList = SqlScreen.table(task, editor.tables[0].name, {SQL});
  assert.deepEqual(tableFromSchema, tableFromList);
  assert.ok(tableFromSchema.rows.length);
  assert.equal(SqlScreen.table(task, 'absent_table', {SQL}), null);
  assert.deepEqual(editor.draft, draft);
  const write = SQLLearning.buildTask({profession: 'smith', conceptId: 'insert', variantId: 'dispatch'});
  assert.equal(SqlScreen.sandbox(write).mode, 'write');
  assert.equal(Object.hasOwn(editor, 'proofSetup'), false);
});

test('practice offers one row per concept and exam or craft results use separate labelled states', () => {
  const circles = SQLLearning.catalog({learning: {introduced: {sort: true}}});
  const rows = SqlScreen.practiceRows(circles, [{id: 'smith', label: 'Blacksmithing'}]).flatMap(group => group.rows);
  const sort = rows.find(row => row.id === 'sort');
  assert.equal(rows.filter(row => row.id === 'sort').length, 1);
  assert.deepEqual(sort.actions, [{id: 'practice', label: 'Practice'}]);
  assert.deepEqual(sort.contexts, [{id: 'smith', label: 'Blacksmithing'}]);
  const failedCraft = SqlScreen.result({ok: true, grade: 'correct'}, {
    outcome: {result: 'failure', label: 'Craft failed', costs: {crystal: 2}},
    explanation: 'Check the smithing odds before starting another piece.'
  });
  assert.deepEqual(failedCraft.sql, {icon: '✓', tone: 'correct', label: 'Correct query'});
  assert.equal(failedCraft.work.label, 'Craft failed');
  assert.deepEqual(failedCraft.work.costs, {crystal: 2});
  assert.equal(SqlScreen.result({ok: false, grade: 'close'}, {rewards: []}).sql.icon, '◐');
  assert.equal(SqlScreen.result({ok: false, grade: 'wrong'}).sql.icon, '×');
  assert.equal(SqlScreen.result({ok: false, err: 'Syntax error'}).message, 'Syntax error');
});

test('the standalone modules concatenate in runtime order without CommonJS', () => {
  const directory = join(__dirname, '..', 'src');
  const names = ['progression', 'advancement_rewards', 'character_levels', 'battle_rules', 'world',
    'practice_bank_data', 'practice_bank', 'town_dialogue', 'quests', 'engine', 'learning_drills',
    'learning', 'sql_mastery', 'profession_curriculum', 'learning_history', 'profession_learning', 'profession_work',
    'development_presentation', 'sql_presentation'];
  const script = names.map(name => readFileSync(join(directory, name + '.js'), 'utf8')).join('\n');
  const ran = runInNewContext(script + `
    const world = {sqlMastery: SqlMastery.fresh()};
    const scope = {worldId: 0, actorId: 'standalone-smith'};
    const task = ProfessionLearning.buildTask({profession: 'smith', conceptId: 'sort', seed: 7});
    const grade = ProfessionLearning.grade(task, task.sql, {SQL});
    const receipt = ProfessionLearning.recordSubmission(world, {
      scope, identity: {...scope, presentationId: 'standalone-work', attempt: 1, sequence: 1},
      task, grade, sql: task.sql, at: 1700000000000
    });
    const mastery = SqlMastery.summary(world, 1);
    [ProfessionLearning.catalog({}).length, ProfessionWork.standardForgeMinimum,
      DevelopmentPresentation.tabs.length, SqlPresentation.result({ok:true}).sql.label,
      typeof require, typeof module, grade.ok, receipt.masteryRecorded, mastery.attempts, mastery.recentCorrect];
  `, {SQL});
  assert.deepEqual(Array.from(ran), [9, 8, 4, 'Correct query', 'undefined', 'undefined', true, true, 1, 1]);
});
