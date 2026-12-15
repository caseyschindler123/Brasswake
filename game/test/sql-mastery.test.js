const test = require('node:test');
const assert = require('node:assert/strict');
const Learning = require('../src/learning');
const SqlMastery = require('../src/sql_mastery');
const ProfessionLearning = require('../src/profession_learning');
const CharacterWorlds = require('../src/character_worlds');
const ProfessionWork = require('../src/profession_work');

const taskFor = (circle, index) => ({
  r: circle, sql: 'SELECT name FROM specimens LIMIT ' + (index + 1), targetConceptIds: ['select']
});

function attempt(world, {actorId = 'worker', worldId = 0, task, sequence, presentationId,
  attempt: number = 1, at = 1700000000000, grade = {ok: true}, role, assisted, masteryExcluded, masteryCircle} = {}) {
  const scope = {worldId, actorId};
  sequence ??= ProfessionLearning.nextSequence(world, actorId);
  const identity = {...scope, sequence, presentationId: presentationId || 'task-' + sequence, attempt: number};
  return ProfessionLearning.recordSubmission(world, {scope, identity, task, at,
    sql: task.sql, grade: {...grade, demonstratedConceptIds: task.targetConceptIds}, role, assisted, masteryExcluded, masteryCircle});
}

test('all 318 cells use the exact integer assessment cutoff, with distinct Circle 0 count bands', () => {
  const counts = [[0, 3, 5, 8, 10], [0, 5, 10, 15, 20, 25], [0, 6, 12, 18, 24, 30],
    [0, 5, 10, 15, 20, 25], [0, 6, 12, 18, 24, 30], [0, 7, 14, 21, 28, 35],
    [0, 7, 14, 21, 28, 35], [0, 8, 16, 24, 32, 40], [0, 10, 20, 30, 40, 50]];
  const zero = ['100 100 95 90 80', '100 90 80 70 60', '100 85 70 55 40',
    '100 80 65 45 20', '100 80 60 40 0', '100 75 50 30 0'];
  const regular = ['100 100 95 90 85 80', '100 95 85 75 65 60', '100 90 75 60 50 40',
    '100 85 65 50 35 20', '100 80 60 40 25 0', '100 75 50 30 0 0'];
  let cells = 0;
  const minima = [0, 0];
  for (const [circle, bands] of counts.entries()) {
    const rows = circle ? regular : zero;
    for (const [row, correct] of [0, 12, 14, 16, 18, 19].entries()) {
      const terms = rows[row].split(' ').map(Number);
      for (const [column, count] of bands.entries()) {
        const want = terms[column];
        assert.deepEqual(SqlMastery.matrix(circle, count, correct, 20), {row, column, requiredPercent: want});
        const cell = SqlMastery.grid(circle)[row][column];
        assert.equal(cell.bonusPercent, (100 - want) / 5);
        assert.equal(cell.minAttempts, count);
        if (column > 0) assert.equal(SqlMastery.matrix(circle, count - 1, correct, 20).column, column - 1);
        if (row > 0) assert.equal(SqlMastery.matrix(circle, count, correct * 5 - 1, 100).row, row - 1);
        cells++;
      }
      if (row >= 4) minima[5 - row] += bands[terms.indexOf(0)];
    }
  }
  assert.equal(cells, 318);
  assert.deepEqual(minima, [226, 280]);
  assert.equal(Learning.CONCEPTS.length, 44);
  assert.equal(SqlMastery.matrix(4, 19, 16, 19).requiredPercent, 50);
  assert.equal(SqlMastery.matrix(4, 25, 17, 19).requiredPercent, 35);
  assert.equal(SqlMastery.matrix(8, 40, 19, 20).requiredPercent, 0);
  assert.equal(SqlMastery.summary({}, 0).accuracy, null);
  assert.equal(SqlMastery.summary({}, 9), null);
});

test('accepted presentation counts once across concepts and preserves exclusions and old sequence rejection', () => {
  const world = CharacterWorlds.freshWorld();
  const task = {...taskFor(2, 0), sql: 'SELECT name FROM specimens WHERE mass BETWEEN 1 AND 9',
    targetConceptIds: ['select', 'filter', 'between']};
  const first = attempt(world, {task});
  assert.equal(first.masteryRecorded, true);
  assert.equal(attempt(world, {task, sequence: 1}).accepted, false);
  assert.equal(attempt(world, {task, presentationId: 'task-1', attempt: 2}).masteryRecorded, false);
  for (const [i, options] of [{grade: {err: 'parse'}}, {assisted: true}, {role: 'guided'},
    {masteryExcluded: true}, {masteryCircle: 9}, {masteryCircle: 10}].entries()) {
    assert.equal(attempt(world, {task: taskFor(2, i + 1), ...options}).masteryRecorded, false);
  }
  assert.equal(attempt(world, {task}).masteryRecorded, false, 'an immediately replayed question cannot farm attempts');
  assert.equal(attempt(world, {task: taskFor(2, 9), grade: {ok: false, grade: 'close'}}).masteryRecorded, true);
  assert.equal(attempt(world, {task: taskFor(2, 10), grade: {ok: false}}).masteryRecorded, true);
  assert.deepEqual(world.sqlMastery.circles[2].recent, [1, 0, 0]);
  assert.equal(world.sqlMastery.circles[0].attempts, 0);
  for (let i = 11; i < 280; i++) attempt(world, {task: taskFor(2, i)});
  assert.equal(world.learningHistory.history.length, 256);
  assert.equal(attempt(world, {task, sequence: 1}).accepted, false);
  assert.equal(world.sqlMastery.circles[2].attempts, 272);
  assert.equal(world.sqlMastery.circles[2].samples.length, 96);
  assert.deepEqual(world.sqlMastery.circles[2].samples[0], [1, 1, 1, 0]);
  assert.deepEqual(world.sqlMastery.circles[2].samples.at(-1), [272, 20, 20, 0]);
});

test('readiness gates the rate, out-of-order mastery stays earned, and two actors share one saved world', () => {
  const account = CharacterWorlds.fresh();
  account.worlds[0].slots[0] = {uid: 'worker'};
  account.worlds[0].slots[1] = {uid: 'adventurer'};
  const world = account.worlds[0];
  for (let i = 0; i < 24; i++) attempt(world, {
    task: taskFor(4, i), actorId: i < 10 ? 'worker' : 'adventurer', grade: {ok: i !== 19}
  });
  assert.equal(SqlMastery.summary(world, 4).recentCorrect, 19);
  assert.equal(SqlMastery.summary(world, 4).requiredPercent, 20);
  assert.equal(SqlMastery.summary(world, 4).bonusPercent, 16);
  for (const id of Learning.regionConcepts(4)) world.learning.ready[id] = true;
  const award = attempt(world, {task: taskFor(4, 24)});
  assert.equal(award.mastered, true);
  for (let i = 25; i < 46; i++) attempt(world, {task: taskFor(4, i), grade: {ok: false}});
  const restored = CharacterWorlds.normalize(JSON.parse(JSON.stringify(account)));
  const saved = restored.worlds[0];
  assert.deepEqual(saved.sqlMastery, world.sqlMastery);
  assert.equal(SqlMastery.summary(saved, 4).accuracy, 0);
  assert.equal(SqlMastery.summary(saved, 4).bonusPercent, 20);
  assert.equal(SqlMastery.title(saved).current, 'Novice');
  assert.equal(SqlMastery.title(saved).count, 1);
  delete saved.slots[0];
  assert.equal(SqlMastery.summary(saved, 4).attempts, 46);
  assert.ok(restored.worlds.flatMap(w => w.slots).filter(Boolean).every(slot => slot.sqlMastery === undefined));
  assert.equal(SqlMastery.title(restored.worlds[1]).current, 'Untrained');
  assert.equal(SqlMastery.summary(CharacterWorlds.freshWorld(), 4).attempts, 0);
  for (const record of saved.sqlMastery.circles) record.masteredAt = null;
  const titles = ['Apprentice', 'Apprentice', 'Journeyman', 'Journeyman', 'Adept',
    'Adept', 'Expert', 'Sage', 'Master of the Ledger'];
  for (const [i, title] of titles.entries()) {
    saved.sqlMastery.circles[i].masteredAt = 1;
    assert.equal(SqlMastery.title(saved).current, title);
  }
});

test('a required draw outranks an armed voluntary request and snapshots only the eligible component', () => {
  const task = {circle: 4, receipt: 'world-0:uid:op:1', kind: 'ordinary', component: 'chance'};
  const summary = {circle: 4, requiredPercent: 29, bonusPercent: 14.2};
  assert.throws(() => SqlMastery.policy(task, summary), /non-endpoint/);
  assert.deepEqual(SqlMastery.policy(task, summary, {armed: true, roll: 0.29}), {
    ...task, reason: 'voluntary', required: false, prompt: true, bonusPercent: 14.2, consumesArm: true
  });
  assert.equal(SqlMastery.policy(task, summary, {armed: true, roll: 0.289999}).reason, 'required');
  assert.equal(SqlMastery.policy(task, summary, {roll: 0.5}).bonusPercent, 0);
  const never = () => assert.fail('deterministic endpoint drew twice');
  assert.equal(SqlMastery.policy(task, {...summary, requiredPercent: 0}, {roll: never}).reason, 'automatic');
  assert.equal(SqlMastery.policy(task, {...summary, requiredPercent: 100, bonusPercent: 0}, {roll: never}).reason, 'required');
  assert.equal(SqlMastery.policy({...task, voluntaryOnly: true}, summary, {armed: true, roll: never}).reason, 'voluntary');
  for (const contract of [{...task, kind: 'technique'}, {...task, kind: 'authored'}, {...task, circle: 9}, {...task, circle: 10}]) {
    const decision = SqlMastery.policy(contract, null, {armed: true, roll: never});
    assert.equal(decision.bonusPercent, 0);
    assert.equal(decision.consumesArm, false);
    assert.equal(decision.reason, 'authored');
  }
  assert.equal(SqlMastery.actionRoll(task.receipt), SqlMastery.actionRoll(task.receipt));
  assert.notEqual(SqlMastery.actionRoll(task.receipt), SqlMastery.actionRoll(task.receipt + ':next'));
});

test('independent native tasks reach Ready for every concept and award a complete nine-Circle route', async () => {
  const init = require('../node_modules/sql.js/dist/sql-asm.js');
  const Engine = require('../src/engine');
  Engine.init(await init(), require('../src/world'));
  const world = CharacterWorlds.freshWorld();
  function practice(task, circle, sql=task.sql) {
    const grade = ProfessionLearning.grade(task, sql, {gradeNative:Engine.grade});
    assert.equal(grade.ok, true, task.variant+': '+(grade.err||grade.msg||task.ask));
    const actorId = 'independent';
    const scope = {worldId:0, actorId};
    const sequence = ProfessionLearning.nextSequence(world, actorId);
    return ProfessionLearning.recordSubmission(world, {scope,
      identity:{...scope, sequence, presentationId:'independent-'+sequence, attempt:1},
      task, sql, grade, at:1700000000000, profession:'ledger', activity:'mastery-practice', masteryCircle:circle});
  }
  assert.equal(Learning.projectionForm('SELECT q."named column", q.[city] FROM customer_accounts q'), 'named');
  assert.equal(Learning.projectionForm('/* next */ SELECT q.* FROM customer_accounts q'), 'all');
  assert.notEqual(Learning.projectionForm('SELECT COUNT(*) FROM customer_accounts'), 'all');
  for (const [circle, concepts] of Array.from({length:9},(_,circle)=>[circle,Learning.regionConcepts(circle)])) {
    for (const concept of concepts) {
      for(let seed=1;seed<=40&&!Learning.ready(world.learning,concept);seed++){
        const task=Learning.next(world.learning,{circle,concept,exactCircle:true,seed});
        assert.ok(task, 'Reachable independent practice for '+concept);
        practice(task,circle);
      }
      assert.equal(Learning.ready(world.learning,concept),true,concept);
    }
    if(circle===0){
      for(const form of ['all','named']){
        for(let seed=1;seed<=12&&(SqlMastery.summary(world,0).beginner[form]<2);seed++){
          practice(Learning.next(world.learning,{circle:0,projectionForm:form,seed}),0);
        }
      }
      assert.deepEqual(SqlMastery.summary(world,0).beginner,{all:2,named:2});
    }
    for(let seed=1;seed<=60&&!SqlMastery.summary(world,circle).mastered;seed++){
      practice(Learning.next(world.learning,{circle,exactCircle:true,seed}),circle);
    }
    assert.equal(SqlMastery.summary(world,circle).mastered,true,'Circle '+circle);
  }
  assert.equal(SqlMastery.title(world).current,'Master of the Ledger');
});

test('blocks immediate A/B alternation and awards when the last readiness flag changes at the current threshold', () => {
  const world = CharacterWorlds.freshWorld();
  for(let i=0;i<24;i++)attempt(world,{task:taskFor(4,i)});
  for(const id of Learning.regionConcepts(4))world.learning.ready[id]=true;
  world.sqlMastery.circles[4].samples = [];
  const duplicate=attempt(world,{task:taskFor(4,22)});
  assert.equal(duplicate.accepted,true);
  assert.equal(duplicate.masteryRecorded,false);
  assert.equal(duplicate.mastered,true);
  assert.deepEqual(world.sqlMastery.circles[4].samples,[[24,20,20,1]]);
  assert.equal(attempt(world,{task:taskFor(4,23)}).masteryRecorded,false);
  assert.equal(attempt(world,{task:taskFor(4,24)}).masteryRecorded,true);
});

test('chance and integer yield share the 20 percent ceiling and keep their local caps', () => {
  assert.equal(SqlMastery.chance(40,20,95),48);
  assert.equal(SqlMastery.chance(90,20,95),95);
  assert.equal(SqlMastery.chance(0,20,95),0);
  assert.equal(SqlMastery.quantity(3,20,.59),4);
  assert.equal(SqlMastery.quantity(3,20,.6),3);
  assert.equal(SqlMastery.quantity(3,20,.61),3);
  assert.equal(SqlMastery.quantity(3,20,0,3),3);
  assert.equal(SqlMastery.quantity(0,20,0),0);
  assert.equal(SqlMastery.quantity(10,200,.99),12);
  const quote=ProfessionWork.quote({skill:8,minimum:8,difficulty:8,commitment:'graded',
    available:{material:6},successCosts:{material:6},failureCosts:{material:3}});
  assert.deepEqual(ProfessionWork.resolve(quote,null,.55,{origin:'automatic',bonusPercent:20}),
    {result:'failure',chance:50,baseChance:50,costs:{material:3}});
  assert.deepEqual(ProfessionWork.resolve(quote,{ok:true},.55,{bonusPercent:20}),
    {result:'success',chance:60,baseChance:50,costs:{material:6}});
  const boostedWrong=ProfessionWork.resolve(quote,{ok:false,grade:'wrong'},.55,{bonusPercent:20});
  assert.equal(boostedWrong.result,'failure');
  assert.equal(boostedWrong.chance,boostedWrong.baseChance);
});

test('a weak target takes priority within the current pool and still rotates questions', () => {
  const state=Learning.fresh(), seen=new Set();
  for(let seed=1;seed<=6;seed++){
    const task=Learning.next(state,{circle:7,exactCircle:true,seed,priorityConcepts:['lag']});
    assert.ok(task.concepts.includes('lag'));
    seen.add(task.fingerprint);
    Learning.record(state,task,{ok:true,sql:task.sql});
  }
  assert.ok(seen.size>=3);
});
