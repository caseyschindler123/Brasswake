'use strict';
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../../src/engine');
const World = require('../../src/world');
const { CONTRACTS, BOSSES, BOUNTIES } = require('../../src/quests');
const Advanced = require('../../src/advanced_sql');
const Curriculum = require('../../src/profession_curriculum');
const Feedback = require('../../src/query_feedback');

test('professional SQL prompts give the assignment directly across both feeds and all lesson modes', () => {
  const {concepts, variants} = Curriculum.catalog();
  const feeds = new Set();
  for (const {id:conceptId} of concepts) for (const {id:variantId,presentation} of variants) {
    const task = Curriculum.buildTask({profession:'farming', conceptId, variantId, presentation, seed:117});
    assert.ok(task, conceptId + '/' + variantId);
    feeds.add(task.datasetKey);
    assert.equal(task.ask, task.objective.text, task.id);
    assert.doesNotMatch(task.ask, /\b(?:Northline|practice table|dispatch exactly|in this sample|include the boundary|undefined)\b/i);
    assert.ok(task.tables.some(table => task.ask.includes(table)) || task.check, task.ask);
    if (conceptId === 'case') for (const value of ['urgent','next','hold']) assert.ok(task.ask.includes('‘'+value+'’'));
  }
  assert.deepEqual([...feeds].sort(), ['inbound','outbound']);
  const shipping = Curriculum.practiceWriteForm(808);
  assert.ok(shipping.ask.includes('‘High Local’') && shipping.sql.includes("'High Local'"));
});

before(async () => Engine.init(await require('sql.js/dist/sql-asm.js')(), World));

test('resumed reports and advanced drills describe the business measure and required technique', () => {
  const learning = require('../../src/learning');
  const price = learning.businessById('practice.3.having-range');
  assert.match(price.ask, /unit price/i);
  assert.doesNotMatch(price.ask, /ounces/i);
  const paid = learning.businessById('practice.3.having-comparison');
  assert.match(paid.ask, /paid/i);
  assert.match(paid.ask, /invoiced/i);
  const required = {
    // Require the operation in everyday language. The learner supplies the SQL.
    cte:/\bnamed step\b/i, groupby:/\b(?:each (?:month|supplier|category|region)|by (?:account|category))\b/i,
    join:/\bmatch\b/i, leftjoin:/\bmatch\b.*\bfull list\b.*\bzero orders\b/i,
    window:/\b(?:rank|number (?:each|the)|running total|percentage of its category|preceding monthly totals|previous|consecutive|share of all)\b/i,
    subquery:/\binner query\b/i, casewhen:/\b(?:otherwise|overdue invoices)\b/i,
    exists:/\bcheck whether\b.*\bany\b/i, union:/\bcombine\b.*\bkeep duplicates\b/i,
    having:/\bcount\b.*\bkeep only\b.*\bat least\b/i
  };
  const drills = Object.keys(require('../../src/learning_drills')).map(id => learning.businessById(id));
  const advanced = [...Advanced.tasks(9), ...Advanced.tasks(10)].filter(t => !t.northline);
  for (const task of [...drills, ...advanced]) {
    assert.doesNotMatch(task.ask, /^In this sample\b/i, task.id);
    if (task.kind === 'dml') assert.match(task.ask, /\bpractice\b/i, task.id);
    for (const key of task.must ?? []) assert.match(task.ask, required[key], task.id + ' requires ' + key);
  }
});

test('the introductory order report and its practice questions use the same terms', () => {
  const first = require('../../src/story/first_day');
  const select = require('../../src/learning').CONCEPTS.find(c => c.id === 'select');
  assert.equal(first.deckTask.ask, select.question);
  for (const task of [...first.tasks, first.techniqueRound(2), first.dummyTask(0), first.dummyTask(1)]) {
    assert.match(task.ask, /\borders?\b/i);
    assert.doesNotMatch(task.ask, /\b(?:receipt|purchase)s?\b/i);
  }
});

test('spent poker reads explain missing columns without combat power or a free repair',()=>{
  const task={sql:'SELECT 1, 2'}, sql='SELECT 1';
  const result=Engine.grade(task,sql);
  const poker=Feedback.prepare(task,sql,result,Engine,true,{showPower:false});
  assert.match(poker.message,/needs 2 columns/);
  assert.doesNotMatch(poker.message,/power/i);
  assert.match(Feedback.prepare(task,sql,result,Engine).message,/Query power/);
  const broken=Engine.grade(task,'SELECT FROM');
  assert.ok(broken.err);
  assert.equal(Feedback.prepare(task,'SELECT FROM',broken,Engine,true,{showPower:false}).solution,task.sql);
});

test('a missing period before * points to the wildcard only for a matching table or alias',()=>{
  const task={
    readScript:'CREATE TABLE [Dimension Value] (Code, Name); INSERT INTO [Dimension Value] VALUES (1,2)',
    sql:'SELECT [Dimension Value].* FROM [Dimension Value]', must:['qualified']
  };
  for (const sql of ['SELECT [Dimension Value] *\nFROM [Dimension Value]',
    'select d * from [Dimension Value] as D', 'SELECT d/* note */* FROM [Dimension Value] d;']) {
    const result=Engine.grade(task,sql);
    assert.match(result.err,/period.*\*/i);
    const repair=Feedback.prepare(task,sql,result,Engine);
    assert.equal(repair.solution,undefined);
    assert.doesNotMatch(repair.error,/SELECT|FROM/i);
    const spent=Feedback.prepare(task,sql,result,Engine,true,{showPower:false});
    const {start,end}=spent.diff.yours;
    assert.equal(sql.slice(start,end),'*');
    assert.equal(spent.solution,task.sql);
  }
  assert.match(Engine.runSandbox('SELECT 1; SELECT Customer * FROM Customer').err,/period/i);
  assert.match(Engine.runRead('SELECT o * FROM orders o').err,/period/i);
  for (const sql of ['SELECT Code * FROM [Dimension Value]', 'SELECT 1 * FROM orders',
    'SELECT orders * FROM orders AS o', 'SELECT orders * FROM customers']) {
    assert.match(Engine.runRead(sql).err,/Near "FROM"/i);
  }
  assert.ok(Engine.grade(task,task.sql).ok);
  assert.match(Engine.grade(task,'SELECT * FROM [Dimension Value]').msg,/table name or alias/i);
  assert.match(Engine.grade({...task,must:['wildcard']},'SELECT Code, Name FROM [Dimension Value]').msg,/every column/i);
});

test('sandbox counts materialized rows, never a stale prior write, and reset restores Northline',()=>{
  Engine.resetSandbox();
  try {
    const run=sql=>Engine.runSandbox(sql);
    assert.match(run('CREATE TABLE qa_points AS SELECT 42 AS score').note,/1 row changed/);
    assert.deepEqual(run('SELECT score FROM qa_points').rows,[[42]]);
    assert.match(run('INSERT INTO qa_points VALUES (3),(4)').note,/2 rows changed/);
    assert.match(run('CREATE TABLE IF NOT EXISTS qa_points AS SELECT 6').note,/0 rows changed/);
    assert.match(run('CREATE TEMP TABLE [copy report] AS SELECT * FROM qa_points').note,/3 rows changed/);
    assert.match(run('CREATE TABLE empty_copy AS SELECT * FROM qa_points WHERE 0').note,/0 rows changed/);
    assert.match(run('BEGIN; UPDATE qa_points SET score=1 WHERE score=42; COMMIT').note,/1 row changed/);
  } finally { Engine.resetSandbox(); }
  assert.match(Engine.runSandbox('SELECT * FROM qa_points').err,/No such table/i);
  assert.ok(Engine.runSandbox('SELECT * FROM Customer LIMIT 1').rows.length);
});

test('battle repair locates a single error without giving away the answer',()=>{
  const task = {sql:'SELECT 1'};
  for (const sql of ['SELECT 1)', 'SELECT 1 FROM', 'SELECT 1))']) {
    const result = Engine.runRead(sql);
    assert.ok(result.err);
    const free = Feedback.prepare(task,sql,result,Engine);
    assert.equal(free.solution,undefined);
    assert.equal(free.yours,sql);
    assert.deepEqual(free.diff.yours, {start:sql==='SELECT 1)'?8:sql.length,end:sql.length});
    assert.equal(Feedback.prepare(task,sql,result,Engine,true).solution,task.sql);
  }
});

test('display formatting keeps the submitted SQL, literals and verified correction intact',()=>{
  const yours = "select 'A FROM B' from customers limit 3";
  const task = {sql:yours.replace('3','2')};
  const result = Engine.grade(task,yours);
  assert.equal(result.ok,false);
  const model = Feedback.prepare(task,yours,result,Engine);
  assert.equal(model.corrected,true);
  const shown = Feedback.displaySolution(model.solution);
  assert.equal(shown,"SELECT 'A FROM B'\nFROM customers\nLIMIT 2");
  assert.ok(Engine.check(task,shown).ok);
  assert.equal(model.yours,yours);
  const mark = Feedback.difference(yours,shown).solution;
  assert.equal(shown.slice(mark.start,mark.end),'2');
  const comment = 'SELECT 1 -- Keep the following column\n, 2';
  const shownComment = Feedback.displaySolution(comment);
  assert.equal(shownComment,'SELECT 1\n-- Keep the following column\n, 2');
  assert.deepEqual(Engine.runRead(shownComment).rows,[[1,2]]);
  const exponent = 'SELECT 1e-3 FROM customers';
  assert.equal(Feedback.displaySolution(exponent),exponent);
});

test('read tasks isolate writes and the private sandbox can be reset', () => {
  const count = 'SELECT COUNT(*) FROM customers';
  const original = Engine.runRead(count).rows;
  assert.ok(original[0][0] > 0);
  for (const query of ['DELETE FROM customers', 'SELECT 1; DELETE FROM customers',
    'WITH t AS (SELECT 1) DELETE FROM customers', 'SELECT FROM']) {
    assert.ok(Engine.runRead(query).err, query);
  }
  assert.deepEqual(Engine.runRead("SELECT ‘a;--b’ /* ; */;").rows, [['a;--b']]);
  const rows='SELECT COUNT(*) FROM Customer';
  const starting=Engine.runSandbox(rows).rows;
  assert.ok(starting[0][0]>0);
  assert.deepEqual(Engine.runSandbox('DELETE FROM Customer; '+rows).rows, [[0]]);
  assert.deepEqual(Engine.runRead(count).rows, original);
  assert.ok(Engine.runSandbox('SELECT * FROM my_skills').err);
  Engine.resetSandbox();
  assert.deepEqual(Engine.runSandbox(rows).rows, starting);
});

test('combat gives credit for demonstrated filters and top-N structure without changing mastery',()=>{
  const setup="CREATE TABLE [Purchase Line] ([Document No.] TEXT,[Line No.] INTEGER,[Location Code] TEXT,[No.] TEXT, Quantity INTEGER);"+
    "INSERT INTO [Purchase Line] VALUES "+Array.from({length:9},(_,i)=>
      "('D"+i+"',1,"+(i<5?"'SEA','IT0002'":"'PDX','IT0001'")+","+(i+1)+")").join(',')+';';
  const report='SELECT [Document No.], [Line No.] FROM [Purchase Line]';
  const either=report+" WHERE [Location Code]='SEA' OR [No.]='IT0001'";
  const highest='SELECT [Document No.], [Line No.], Quantity FROM [Purchase Line] ORDER BY Quantity DESC, [Document No.], [Line No.] LIMIT 4';
  for(const [reference,sql,quality,marked] of [
    [either,either.replace(' OR ',' AND '),.4,['OR']],
    [highest,highest.replaceAll('Quantity','[Quantity]').replace(' DESC, [Document No.]',''),.5,['DESC','[Document No.]']],
    [report+' WHERE Quantity < 3',report,.25,['WHERE Quantity < 3']]
  ]){
    const task={practiceSetup:setup,sql:reference},raw=Engine.grade(task,sql);
    const result=Feedback.combatGrade(task,sql,raw);
    assert.equal(result.ok,false);
    assert.equal(result.grade,'partial');
    assert.equal(Feedback.power(result),quality);
    assert.equal(raw.quality,0);
    const comparison=Feedback.prepare(task,sql,result,Engine);
    assert.deepEqual(comparison.diff.solution.ranges.map(r=>comparison.solution.slice(r.start,r.end)),marked);
    assert.equal(Feedback.combatGrade(task,reference,Engine.grade(task,reference)).quality,1);
    assert.equal(Feedback.combatGrade(task,'SELECT 1',Engine.grade(task,'SELECT 1')).quality,0);
  }
  const task={practiceSetup:setup,sql:either},changed=either.replace('SEA','sea');
  const raw=Engine.grade(task,changed);
  assert.equal(Feedback.combatGrade(task,changed,raw),raw);
  const higher={...raw,quality:.8};
  assert.equal(Feedback.combatGrade(task,either.replace(' OR ',' AND '),higher).quality,.8);
});

test('grading distinguishes wrong values, missing duplicates, order and techniques', () => {
  const task = { practiceSetup: 'CREATE TABLE t(n); INSERT INTO t VALUES (1),(2),(1),(NULL);',
    sql: 'SELECT n FROM t ORDER BY n', order: [0] };
  const answer = 'SELECT n FROM t ORDER BY n ASC';
  const correct = Engine.grade(task, answer);
  assert.equal(correct.grade, 'correct');
  assert.deepEqual(correct.got.rows, [[null], [1], [1], [2]]);
  assert.equal(Engine.grade(task, 'SELECT DISTINCT n FROM t').why, 'rowcount');
  assert.equal(Engine.grade(task, 'SELECT coalesce(n,0) FROM t').why, 'values');
  assert.equal(Engine.grade(task, 'SELECT n FROM t ORDER BY n DESC').why, 'order');
  const technique = { ...task, must: ['cte'] };
  assert.equal(Engine.grade(technique, '/* WITH */ ' + answer).why, 'must');
  assert.equal(Engine.grade(technique, 'WITH z AS (SELECT * FROM t) SELECT * FROM z ORDER BY n').grade, 'correct');
});

test('write exercises score the effect and reset between submissions', () => {
  const task = { kind: 'dml', practiceSetup: 'CREATE TABLE t(n); INSERT INTO t VALUES (2),(4);',
    sql: 'UPDATE t SET n=8 WHERE n=4', check: 'SELECT n FROM t ORDER BY n' };
  const good = Engine.grade(task, 'UPDATE t SET n=n*2 WHERE n>2');
  assert.equal(good.grade, 'correct');
  assert.deepEqual(good.got.rows, [[2],[8]]);
  const unchanged = Engine.grade(task, 'SELECT 8');
  assert.equal(unchanged.grade, 'wrong');
  assert.deepEqual(unchanged.got.rows, [[2],[4]]);
  assert.equal(Engine.grade(task, 'UPDATE t SET n=8').ok, false);
});

// These are solvability checks. Independent expected results live above.
function solvable(task, label) {
  const result = Engine.grade(task, task.sql);
  assert.equal(result.grade, 'correct', label + ' ' + (result.err || result.msg || result.why || ''));
  assert.ok(result.got.cols.length > 0, label);
}

test('contracts, advanced circles, bounties and boss phases have executable answers', t => {
  assert.ok(CONTRACTS.length >= 84 && BOSSES.length >= 8 && BOUNTIES.length >= 33);
  assert.equal(new Set(CONTRACTS.map(task => task.id)).size, CONTRACTS.length);
  let count = 0;
  for (const task of CONTRACTS) { solvable(task, task.id); count++; }
  for (const circle of [9, 10]) {
    const tasks = Advanced.tasks(circle);
    assert.ok(tasks.length >= 6);
    for (const task of tasks) { solvable(task, task.id); count++; }
  }
  for (const high of [false, true]) {
    const rng = { int: (lo, hi) => high ? hi : lo, pick: list => list.at(high ? -1 : 0) };
    for (const bounty of BOUNTIES) { solvable(bounty.gen(rng), bounty.id); count++; }
    for (const boss of BOSSES) {
      assert.ok(boss.phases.length);
      for (const [i, phase] of boss.phases.entries()) { solvable(phase(rng), boss.id + '/' + i); count++; }
    }
  }
  t.diagnostic(count + ' generated or authored SQL tasks');
});

if (process.env.BW_DEEP === '1') {
  test('nightly checks every profession and concept together', t => {
    const { professions, concepts } = Curriculum.catalog();
    assert.ok(professions.length >= 13 && concepts.length >= 44);
    let count = 0;
    for (const profession of professions) for (const concept of concepts) {
      const form = Curriculum.practiceForm(concept.id, profession.id, concept.circle, 117);
      const name = profession.id + '/' + concept.id;
      assert.ok(form, name);
      solvable(form, name);
      count++;
    }
    t.diagnostic(count + ' profession exercises');
  });
}
