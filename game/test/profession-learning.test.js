'use strict';

const assert = require('node:assert/strict');
const {before, test} = require('node:test');
const initSQL = require('sql.js/dist/sql-wasm-inline.js');
const SQLLearning = require('../src/profession_learning');
const Work = require('../src/profession_work');
const History = require('../src/learning_history');
const Levels = require('../src/character_levels');
const Worlds = require('../src/character_worlds');

let SQL;
before(async () => { SQL = await initSQL(); });

const taskFor = (profession, options = {}) => SQLLearning.buildTask({
  conceptId: 'sort', profession, variantId: 'dispatch', seed: 42, ...options
});
const qualify = (skill, available = 12) => Work.quote({
  skill, minimum: Work.standardForgeMinimum, difficulty: 8, requirements: {pattern: true, bagSpace: true},
  available: {crystal: available}, successCosts: {crystal: 4}, failureCosts: {crystal: 2}
});
const scopeFor = (actorId, worldId = 0) => ({actorId, worldId});
const identityFor = (world, scope, presentationId, attempt = 1) => ({
  ...scope, presentationId, attempt, sequence: SQLLearning.nextSequence(world, scope.actorId)
});
const grade = (task, sql = task.sql) => SQLLearning.grade(task, sql, {SQL});
const at = Date.UTC(2026, 11, 11);

function submit(world, scope, identity, task, options = {}) {
  const sql = options.sql ?? task.sql;
  return SQLLearning.recordSubmission(world, {scope, identity, task, grade: grade(task, sql), sql, at, ...options});
}

test('one sorting concept transfers from a farming lesson to paid forge work and preserves real replay rewards', () => {
  const account = Worlds.fresh();
  const world = account.worlds[0];
  const farmer = scopeFor('farmer-a');
  const smith = scopeFor('smith-b');
  const introductory = taskFor('farming', {presentation: 'guided', variantId: 'example'});
  const forge = taskFor('smith');
  assert.equal(introductory.datasetKey, 'planting_orders');
  assert.equal(forge.datasetKey, 'forge_batches');
  assert.equal(forge.conceptId, introductory.conceptId);

  const lesson = identityFor(world, farmer, 'sorting-first-lesson');
  assert.deepEqual(submit(world, farmer, lesson, introductory, {teach: true}).introduced, ['sort']);
  assert.equal(SQLLearning.readiness(world, 'sort').introduced, true);
  const repeatLesson = identityFor(world, farmer, 'sorting-repeat-lesson');
  assert.deepEqual(submit(world, farmer, repeatLesson, introductory, {teach: true}).introduced, []);
  assert.equal(SQLLearning.readiness(world, 'sort').learned, 1);
  const farmingPractice = taskFor('farming');
  for (const [task, name] of [[farmingPractice, 'farming-practice'],
    [taskFor('farming', {variantId: 'reconcile'}), 'farming-reconcile']]) {
    assert.equal(submit(world, farmer, identityFor(world, farmer, name), task).verdict, 'correct');
  }
  assert.equal(SQLLearning.readiness(world, 'sort').ready, false);
  const catalogs = SQLLearning.catalog(world).flatMap(circle => circle.concepts);
  assert.equal(catalogs.filter(concept => concept.id === 'sort').length, 1);

  const novice = qualify(0);
  assert.equal(novice.code, 'skill');
  assert.equal(Work.resolve(novice, grade(forge), .7).result, 'blocked');
  const entrySmith = qualify(8);
  const expert = qualify(40);
  assert.ok(expert.correctChance > entrySmith.correctChance);
  const warrior = {uid: 'level-two', ...Levels.newProgression('warrior')};
  warrior.progression.xp = Levels.table[1].totalXp;
  assert.equal(Levels.view(warrior).skill.unspent, 8);

  let crystals = 12;
  let products = 0;
  let character = {uid: smith.actorId, ...Levels.newProgression('crafter')};
  function work(identity, skill, random, task = forge) {
    const job = qualify(skill, crystals);
    if (!job.eligible) return;
    const recorded = submit(world, smith, identity, task, {awaitsRpg: true, activity: 'craft'});
    if (!recorded.accepted) return;
    const outcome = Work.resolve(job, grade(task), random);
    assert.equal(SQLLearning.resolveRpg(world, {scope: smith, identity, result: outcome.result}), true);
    crystals -= outcome.costs.crystal;
    if (outcome.result === 'success') {
      const progress = Levels.apply(character, {type: 'award-xp', source: 'profession', activity: 'craft',
        tier: 1, stream: 'forge', sequence: products + 1});
      assert.equal(progress.ok, true);
      character = {...character, ...progress.delta};
      products++;
    }
    return {recorded, outcome};
  }
  const first = identityFor(world, smith, 'forge-1');
  const failure = work(first, 8, .7);
  assert.deepEqual([failure.recorded.verdict, failure.outcome.result, crystals, character.progression.xp],
    ['correct', 'failure', 10, 0]);
  assert.deepEqual(failure.recorded.newlyReady, ['sort']);
  assert.equal(work(first, 40, .7), undefined);
  assert.equal(SQLLearning.resolveRpg(world, {scope: smith, identity: first, result: 'success'}), false);

  assert.equal(work(identityFor(world, smith, 'forge-2'), 40, .7).outcome.result, 'success');
  const earnedXp = character.progression.xp;
  assert.ok(earnedXp > 0);
  assert.equal(work(identityFor(world, smith, 'forge-3'), 40, .7).outcome.result, 'success');
  assert.equal(products, 2);
  assert.equal(crystals, 2);
  assert.ok(character.progression.xp > earnedXp);

  const report = SQLLearning.report(world, 'sort', {by: 'actor', key: smith.actorId});
  assert.equal(report.totals.correct, 3);
  assert.equal(report.totals.rpgFailed, 1);
  assert.equal(report.recent.at(-1).verdict, 'correct');
  assert.equal(report.recent.at(-1).rpg, 'failure');
  assert.equal(SQLLearning.report(world, 'sort', {by: 'profession', key: 'farming'}).totals.learned, 1);
  assert.equal(SQLLearning.report(account.worlds[1], 'sort').totals.attempts, 0);
});

test('syntax, partial, retries, and hints are different from a valid graded commitment', () => {
  const world = Worlds.freshWorld();
  const scope = scopeFor('smith');
  const task = taskFor('smith');
  const initial = identityFor(world, scope, 'forge-practice');
  const first = submit(world, scope, initial, task, {sql: 'SELEC 1'});
  assert.equal(first.verdict, 'error');
  const second = identityFor(world, scope, 'forge-practice', 2);
  const retry = submit(world, scope, second, task, {assisted: true});
  assert.equal(retry.verdict, 'correct');
  assert.equal(SQLLearning.readiness(world, 'sort').attempts.length, 0);
  assert.equal(SQLLearning.report(world, 'sort').totals.repaired, 1);

  const partial = {ok: false, grade: 'partial', share: .75};
  const commitment = Work.quote({skill: 8, minimum: 8, difficulty: 8, commitment: 'graded',
    available: {crystal: 4}, successCosts: {crystal: 4}, failureCosts: {crystal: 2}});
  assert.deepEqual(Work.resolve(commitment, partial, .25), {result: 'failure', chance: 20, costs: {crystal: 2}});
  assert.deepEqual(Work.resolve(commitment, partial, .15), {result: 'success', chance: 20, costs: {crystal: 4}});
  assert.equal(Work.resolve(qualify(8), partial, .15).result, 'pending');
  assert.equal(Work.resolve(commitment, {err: 'syntax', ok: false, grade: 'wrong'}, 0).result, 'pending');

  const deterministic = Work.quote({skill: 10, minimum: 10, difficulty: 8, mode: 'deterministic',
    requirements: {tool: true}});
  assert.equal(Work.resolve(deterministic, grade(task)).result, 'success');
  assert.equal(Work.quote({skill: 10, minimum: 10, difficulty: 8, requirements: {tool: false}}).code, 'requirements');
  assert.equal(qualify(10, 2).code, 'supplies');
});

test('the accepted sequence survives eviction and old pending settlements remain independent', () => {
  const account = Worlds.fresh();
  const world = account.worlds[0];
  const scope = scopeFor('smith');
  const task = taskFor('smith');
  const first = identityFor(world, scope, 'first-job');
  const later = {...first, presentationId: 'later-job', sequence: 2};
  assert.ok(submit(world, scope, first, task, {awaitsRpg: true}).accepted);
  assert.ok(submit(world, scope, later, task, {awaitsRpg: true}).accepted);
  const secondActor = scopeFor('other-smith');
  const independent = identityFor(world, secondActor, 'first-job');
  assert.ok(submit(world, secondActor, independent, task, {awaitsRpg: true}).accepted);
  assert.equal(SQLLearning.resolveRpg(world, {scope, identity: later, result: 'success'}), true);

  for (let i = 0; i < 256; i++) {
    assert.ok(History.record(world.learningHistory, {
      id: 'filler:' + i, actor: 'teacher', profession: 'farming', activity: 'practice',
      at, kind: 'practiced', targets: ['sort']
    }));
  }
  assert.equal(world.learningHistory.history.length, 256);
  assert.equal(world.learningHistory.history.some(row => row.presentation === 'first-job'), false);

  const restored = Worlds.normalize(JSON.parse(JSON.stringify(account)));
  const live = restored.worlds[0];
  assert.deepEqual(Worlds.normalize(JSON.parse(JSON.stringify(restored))), restored);
  assert.equal(submit(live, scope, first, task).code, 'duplicate');
  assert.equal(SQLLearning.resolveRpg(live, {scope, identity: first, result: 'failure'}), true);
  assert.equal(SQLLearning.resolveRpg(live, {scope, identity: first, result: 'failure'}), false);
  assert.equal(SQLLearning.resolveRpg(live, {scope: secondActor, identity: independent, result: 'cancelled'}), true);
  assert.equal(SQLLearning.report(live, 'sort').totals.correct, 3);
  assert.equal(SQLLearning.report(live, 'sort').totals.rpgFailed, 1);
  assert.equal(submit(restored.worlds[1], scopeFor('smith', 1), first, task).code, 'invalid-submission');
  assert.equal(submit(restored.worlds[1], scopeFor('smith', 1), {...first, worldId: 1}, task).accepted, true);
});

test('a prior save keeps introduced concepts, actors, and retained legacy event IDs without seeding receipts', () => {
  const prior = Worlds.fresh();
  const world = prior.worlds[0];
  world.learning = {v: 1, rev: 1, introduced: {sort: true}, evidence: {}, ready: {}, recent: []};
  world.learningHistory = History.fresh();
  world.slots[0] = {uid: 'smith', name: 'Smith', ...Levels.newProgression('crafter')};
  world.cur = world.main = 0;
  assert.ok(History.record(world.learningHistory, {
    id: 'legacy-forge:1:sort', kind: 'attempt', actor: 'smith', profession: 'smith', activity: 'craft',
    verdict: 'correct', role: 'ordinary', targets: ['sort'], demonstrated: ['sort'], at
  }));

  const restored = Worlds.normalize(JSON.parse(JSON.stringify(prior)));
  const live = restored.worlds[0];
  assert.deepEqual(live.slots[0], world.slots[0]);
  assert.deepEqual(live.learningHistory, world.learningHistory);
  assert.equal(SQLLearning.readiness(live, 'sort').introduced, true);
  const scope = scopeFor('smith');
  const identity = identityFor(live, scope, 'legacy-forge');
  assert.equal(submit(live, scope, identity, taskFor('smith')).code, 'duplicate');
  assert.equal(SQLLearning.nextSequence(live, scope.actorId), 1);
});

test('read and write assessments are isolated from world data and read tasks reject writes', () => {
  const world = Worlds.freshWorld();
  const start = structuredClone(world);
  const read = taskFor('smith');
  assert.equal(grade(read, 'DELETE FROM forge_batches').verdict, 'error');
  assert.equal(grade(read, read.sql.replace(/ DESC/g, ' ASC')).ok, false);
  const write = taskFor('smith', {conceptId: 'insert'});
  assert.equal(write.kind, 'dml');
  assert.equal(grade(write).verdict, 'correct');
  assert.equal(grade(write, 'SELECT 1').ok, false);
  assert.equal(grade(write).verdict, 'correct');
  assert.deepEqual(world, start);
});
