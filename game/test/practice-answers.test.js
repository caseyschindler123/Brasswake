const assert = require('node:assert/strict');
const { before, test } = require('node:test');
const initSQL = require('sql.js/dist/sql-wasm-inline.js');
const Answers = require('../src/practice_answers.js');
const Engine = require('../src/engine.js');
const World = require('../src/world.js');
const Content = require('../src/quests.js');
const Curriculum = require('../src/profession_curriculum.js');
const Learning = require('../src/learning.js');
const Farm = require('../src/farm.js');
const FarmTasks = require('../src/farm_tasks.js');
const FirstDay = require('../src/first_day.js');
const Reid = require('../src/reid_lessons.js');
const Dungeons = require('../src/dungeons.js');
const Expeditions = require('../src/dungeon_expeditions.js');
const House = require('../src/casino.js');
const Poker = require('../src/poker.js');

let SQL;
before(async () => {
  SQL = await initSQL();
  Engine.init(SQL, World);
});

function verified(task, gradeSql = Engine.grade, mode = 'graded', grades = ['correct', 'partial', 'incorrect']) {
  for (const grade of grades) {
    let reason;
    const options = { task, grade, gradeSql, mode, editorText: 'DELETE FROM items;',
      onUnavailable: message => { reason = message; } };
    const sql = Answers.candidate(options);
    const label = [task.id || task.ask || task.sql, grade, reason].filter(Boolean).join(' | ');
    assert.equal(typeof sql, 'string', label);
    assert.equal(reason, undefined, label);
    if (grade === 'correct') assert.equal(sql, task.sql, label);
    const result = gradeSql(task, sql);
    assert.equal(result.err, undefined, label);
    assert.equal(result.grade, grade === 'incorrect' ? 'wrong' : grade, label);
    assert.equal(result.ok, grade === 'correct', label);
  }
}

function unavailable(task, grade = 'partial', extras = {}) {
  let reason;
  assert.equal(Answers.candidate({ task, grade, gradeSql: Engine.grade, ...extras,
    onUnavailable: message => { reason = message; } }), null);
  assert.ok(reason);
  return reason;
}

function scratch(script, run) {
  const db = Engine.scratch(script);
  try { return run(db); }
  finally { db.close(); }
}

test('actual Ledger graders accept fills for native battle, dojo, theft and workshop prompts', () => {
  const rng = { pick: choices => choices[0], int: low => low };
  const tasks = [
    FirstDay.techniqueRound(0),
    Learning.next(Learning.fresh(), { circle: 0, seed: 17, beginnerCreature: true }),
    Content.BOUNTIES.find(task => task.r === 2).gen(rng),
    Content.BOSSES[0].phases[0](rng),
    ...Content.CONTRACTS.filter(task => task.r <= 2).slice(0, 6),
    Reid.workshopTask({ name: 'Healing Draught', mats: 2 }, 'Flax')
  ];
  for (const task of tasks) {
    assert.ok(task);
    verified(task);
  }
  assert.ok(Engine.runRead('SELECT * FROM clinic_supplies').err);
  assert.match(unavailable({ sql: 'SELECT name FROM items WHERE 0' }), /No partial answer/);
});

test('native fishing question builder and nursery, crop, field harvest and taming support real partial', () => {
  for (let circle = 0; circle <= 8; circle++) {
    // Timed fish and legacy casts both use the live Engine grader.
    const fishing = Learning.next(Learning.fresh(), { circle, seed: 941 + circle, beginnerCreature: circle === 0 });
    if (fishing.id === 'practice.8.delete-vendor') {
      verified(fishing, Engine.grade, 'graded', ['correct', 'incorrect']);
      assert.match(unavailable(fishing), /No partial answer/);
    } else verified(fishing);
  }
  for (let circle = 1; circle <= 8; circle++) {
    verified(FarmTasks.at(circle, 0));
    verified(FarmTasks.at(circle, 1));
  }
  for (const [species, animal] of Object.entries(Farm.animals)) {
    verified(FarmTasks.taming(species, animal.circle, 0));
  }
});

test('native read partials are matched rows, with neither close grades nor syntax errors accepted', () => {
  const ordered = { sql: 'SELECT name FROM items ORDER BY name LIMIT 4;', order: [0] };
  verified(ordered);
  const result = Engine.grade(ordered, Answers.candidate({ task: ordered, grade: 'partial', gradeSql: Engine.grade }));
  assert.equal(result.want.rows.length, 4);
  assert.equal(result.got.rows.length, 3);
  assert.equal(result.share, .75);
  const scalar = { sql: 'SELECT COUNT(*) FROM items;' };
  verified(scalar);
  const duplicate = Engine.grade(scalar, Answers.candidate({ task: scalar, grade: 'partial', gradeSql: Engine.grade }));
  assert.equal(duplicate.share, .5);
  assert.deepEqual(duplicate.got.rows, [duplicate.want.rows[0], duplicate.want.rows[0]]);
  for (const grade of ['partial', 'incorrect']) {
    assert.match(unavailable(ordered, grade, {
      gradeSql: (task, sql) => sql === task.sql ? Engine.grade(task, sql) : { ok: false, grade: 'close' }
    }), /verified/);
    assert.match(unavailable(ordered, grade, {
      gradeSql: (task, sql) => sql === task.sql ? Engine.grade(task, sql) : { ok: false, grade: 'wrong', err: 'SQLite rejected it' }
    }), /verified/);
  }
});

test('write contracts validate isolated changes and use the Engine baseline for partial progress', () => {
  const writes = Content.CONTRACTS.filter(task => task.kind === 'dml');
  assert.ok(writes.length >= 8);
  const ledger = Engine.runRead('SELECT item_id, unit_price FROM items ORDER BY item_id');
  const sandbox = Engine.runSandbox('CREATE TABLE proof (seen INTEGER); INSERT INTO proof VALUES (9); SELECT seen FROM proof;');
  for (const task of writes) verified(task, Engine.grade, 'graded', ['correct', 'incorrect']);
  for (const id of ['c802', 'c804', 'c805', 'c806', 'c809', 'c811']) {
    verified(writes.find(row => row.id === id), Engine.grade, 'graded', ['partial']);
  }
  for (const suffix of ['insert-multirow', 'schema-composite-key', 'schema-compound-index', 'schema-priority-index']) {
    const task = Learning.pool(8).find(row => row.id === 'practice.8.' + suffix);
    verified(task, Engine.grade, 'graded', ['partial']);
  }
  for (const id of ['c801', 'c803', 'c808', 'c810']) assert.match(unavailable(writes.find(task => task.id === id)), /No partial answer/);
  assert.deepEqual(Engine.runRead('SELECT item_id, unit_price FROM items ORDER BY item_id'), ledger);
  assert.deepEqual(Engine.runSandbox('SELECT seen FROM proof'), sandbox);
});

test('profession answers use the real method and second-fixture checks across the concept catalog', () => {
  const catalog = Curriculum.catalog();
  const gradeSql = (task, sql) => Curriculum.grade(task, sql, SQL);
  const all = catalog.concepts.flatMap(({ id }) => ['guided', 'practical', 'ordinary'].map(presentation =>
    Curriculum.buildTask({ conceptId: id, profession: 'farming', presentation, seed: 6029 })));
  for (const task of all) {
    verified(task, gradeSql, 'graded', ['correct', 'incorrect']);
    const assessment = gradeSql(task, Answers.candidate({ task, grade: 'correct', gradeSql }));
    assert.equal(assessment.resultMatch, true);
    assert.equal(assessment.methodMatch, true);
  }
  for (const id of ['select', 'window', 'create', 'view']) {
    const task = all.find(row => row.conceptId === id && row.presentation === 'guided');
    verified(task, gradeSql, 'graded', ['partial']);
  }
  for (const id of ['insert', 'update']) {
    const indivisible = all.find(row => row.conceptId === id && row.presentation === 'guided');
    assert.match(unavailable(indivisible, 'partial', { gradeSql }), /No partial answer/);
  }
});

test('a proof-ledger or taught-method miss makes the correct fill unavailable', () => {
  const gradeSql = (task, sql) => Curriculum.grade(task, sql, SQL);
  const task = Curriculum.buildTask({ conceptId: 'join', profession: 'farming', presentation: 'guided', seed: 6029 });
  const { objective, proofGoal } = task._assessment;
  const mismatch = { ...task, _assessment: { objective, proofSetup: task.setup,
    proofGoal: { ...proofGoal, sql: 'SELECT NULL WHERE 0' } } };
  const assessment = gradeSql(mismatch, mismatch.sql);
  assert.equal(assessment.ok, false);
  assert.equal(assessment.why, 'fixture');
  assert.match(unavailable(mismatch, 'correct', { gradeSql }), /authored answer/);

  const alias = Curriculum.buildTask({ conceptId: 'alias', profession: 'farming', presentation: 'guided', seed: 6029 });
  const bare = { ...alias, sql: alias.sql.replace(/\s+AS\s+\w+/gi, '') };
  const native = gradeSql(bare, bare.sql);
  assert.equal(native.ok, false);
  assert.match(unavailable(bare, 'correct', { gradeSql }), /authored answer/);
});

test('binary Marigold and teaching-bed exercises fill only correct and incorrect', () => {
  for (const task of FirstDay.tasks.filter(row => row.practice)) {
    scratch(FirstDay.script, db => verified(task, (row, sql) => FirstDay.grade(db, row, sql, Engine),
      'binary', ['correct', 'incorrect']));
  }
  const bed = Reid.careTask(Farm, { seen: {} });
  const gradeSql = (task, sql) => scratch(task.careSheet.script, db => FirstDay.grade(db, task, sql, Engine));
  verified(bed, gradeSql, 'binary', ['correct', 'incorrect']);
  assert.match(unavailable(bed, 'partial', { mode: 'binary', gradeSql }), /correct or incorrect/);
});

test('binary dungeon forms grade their exercise tables and keep physical directions outside the result', () => {
  const stations=[Dungeons.docket,...Array.from({length:7},(_,index)=>Expeditions.recordFor(index+2))];
  for (const station of stations) {
    const {task,visible}=station;
    verified(task,Engine.grade,'binary',['correct','incorrect']);
    assert.ok(Engine.grade(task,'SELECT FROM '+task.tables[0]).err);
    const copy=Engine.target(task);
    assert.ok(copy.rows.length);
    assert.ok(!JSON.stringify(copy.rows).includes(visible), 'physical directions do not come from training rows');
    assert.equal(Engine.grade(task,"SELECT '"+visible.replaceAll("'","''")+"'").ok,false);
  }
});

test('open Ledger and casino modes fill validated read-only examples', () => {
  const open = (exampleSql, runExample) => Answers.candidate({ mode: 'open', grade: 'example', exampleSql, runExample });
  assert.equal(open('SELECT name FROM items LIMIT 5;', Engine.runRead), 'SELECT name FROM items LIMIT 5;');
  assert.equal(open('DELETE FROM items;', () => assert.fail('write reached executor')), null);
  assert.equal(open('SELECT * FROM imaginary;', Engine.runRead), null);
  assert.equal(open('SELECT name FROM items; DELETE FROM items;', Engine.runRead), null);
  assert.equal(open('WITH named AS (SELECT 1) DELETE FROM items;', Engine.runRead), null);
  assert.match(unavailable({}, 'correct', { mode: 'open' }), /no answer to grade/);

  const wheel = House.wheelTables({ flat: true, spins: [4, 7, 22, 1, 3] });
  scratch(wheel.script, db => {
    assert.ok(open('SELECT * FROM spins LIMIT 5;', sql => db.read(sql)));
    assert.ok(open('SELECT pocket FROM wheel WHERE ring = 1;', sql => {
      const result = db.read(sql);
      const bet = House.cover(result);
      return bet.err ? bet : result;
    }));
  });
  for (const guard of ['open', 'keyed', 'logged']) {
    const form = House.bjForm(guard);
    verified(form, (task,sql) => House.bjGrade(task,sql,Engine), 'binary', ['correct','incorrect']);
  }
  for(const guard of ['open','keyed','coded','logged']){
    for(let street=0;street<4;street++)verified(Poker.readForm(guard,street));
  }
});
