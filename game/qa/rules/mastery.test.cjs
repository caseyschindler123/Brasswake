'use strict';
const {test,before} = require('node:test');
const assert = require('node:assert/strict');
const E = require('../../src/engine');
const L = require('../../src/learning');
const P = require('../../src/profession_learning');
const M = require('../../src/sql_mastery');
const H = require('../../src/learning_history');

before(async () => E.init(await require('sql.js/dist/sql-asm.js')(),require('../../src/world')));

const scope = {actorId:'A',worldId:0};
const day = 86400000;
const fixture = (setup, delta, sql, options = {}) => ({
  northline:true, bankForm:true, practiceSetup:setup, checkSetup:setup + delta, sql, ...options
});
function submit(world,task,sql=task.sql,options={}) {
  const sequence = P.nextSequence(world,scope.actorId);
  const identity = {...scope,presentationId:'task-' + sequence,attempt:1,sequence};
  return P.recordSubmission(world,{scope,identity,task,grade:E.grade(task,sql),sql,at:day, ...options});
}
const company = "CREATE TABLE orders(id,account,status); INSERT INTO orders VALUES (11,1,'Open'),(12,2,'Paid');" +
  "CREATE TABLE accounts(id,name); INSERT INTO accounts VALUES (1,'One'),(2,'Two');";
const delta = "INSERT INTO orders VALUES (13,2,'Open'),(14,1,'Open'); INSERT INTO accounts VALUES (3,'Three');";
const join = fixture(company,delta,"SELECT a.name, o.id FROM accounts a JOIN orders o ON a.id = o.account WHERE o.status = 'Open'",
  {r:4,targetConceptIds:['select','join','filter'],variant:'open-orders',context:'receivables'});

test('an equivalent filter in an inner join proves filtering once without multiplying Circle attempts',()=>{
  const world = {};
  const sql = join.sql.replace(' WHERE ', ' AND ');
  const accepted = submit(world,join,sql,{masteryCircle:6});
  assert.equal(accepted.masteryRecorded,true);
  assert.deepEqual(accepted.demonstrated,['select','join','filter']);
  assert.equal(M.summary(world,4).attempts,1);
  for (const circle of [0,1,6]) assert.equal(M.summary(world,circle).attempts,0);
  assert.equal(M.summary(world,0).beginner.named,1);
  assert.equal(world.learning.evidence.filter.attempts.length,1);
  const retry = submit(world,join,sql,{identity:{...scope,presentationId:'task-1',attempt:1,sequence:2}});
  assert.equal(retry.code,'duplicate');
  assert.equal(submit(world,join,sql).masteryRecorded,false);
  assert.equal(E.grade({...join,must:['where']},sql).ok,false);
  const failed = {};
  submit(failed,join,join.sql.replace('Open','Paid'));
  assert.deepEqual(failed.sqlMastery.circles[4].recent,[0]);
  assert.equal(failed.learning.evidence.join,undefined);
  assert.equal(failed.learning.evidence.filter.attempts[0].ok,false);
  assert.equal(H.concept(failed.learningHistory,'select').totals.wrong,0);
});

test('only an isolated WHERE or LIMIT mistake updates that skill on a failed report',()=>{
  const overdue = L.businessById('northline.1.1d.customer.overdue');
  const sql = overdue.sql;
  for (const [answer,expected] of [
    [sql.replace('LIMIT 5','LIMIT 0'),'limit'],
    [sql.replace('2026-12-31','2000-01-01'),'filter'],
    [sql.replace('LIMIT 5','LIMIT 0').replace('Invoice','Credit Memo'),null],
    [sql.replace('LIMIT 5','LIMIT 0').replace('ORDER BY','/* WHERE */ order by')+';','limit'],
    [sql.replace('[Customer No.]','17'),null],
    [sql.replace('LIMIT 5','LIMIT 0').replace(/WHERE .* ORDER BY/,'ORDER BY'),null],
    [sql.replace('LIMIT 5','LIMIT (SELECT 0)'),null]
  ]) {
    const world = {};
    assert.equal(submit(world,overdue,answer).masteryRecorded,true);
    assert.deepEqual(world.sqlMastery.circles[1].recent,[0],answer);
    assert.deepEqual(Object.keys(world.learning.evidence),expected ? [expected] : [],answer);
    if (expected) assert.equal(world.learning.evidence[expected].attempts[0].ok,false);
  }
  const omitted = {};
  submit(omitted,join,join.sql.split(' WHERE ')[0]);
  assert.deepEqual(Object.keys(omitted.learning.evidence),['filter']);
  const projection = {...join,sql:join.sql.replace('a.name',"'WHERE LIMIT 10'")};
  const changed = {};
  submit(changed,projection,projection.sql.replace('10','20'));
  assert.deepEqual(changed.learning.evidence,{});
  const supplied = {};
  submit(supplied,{...overdue,suppliedConceptIds:['limit']},sql.replace('LIMIT 5','LIMIT 0'));
  assert.deepEqual(supplied.learning.evidence,{});
});

test('practice avoids recent questions for both the active learner and household',()=>{
  const world = {sqlMastery:M.fresh(),learning:L.fresh()};
  const request = {circle:0,concept:'select',seed:37};
  const selected = L.next(world.learning,request);
  const other = L.next(world.learning,{...request,credited:[selected.fingerprint]});
  M.selectLearner(world,'Ada');
  submit(world,selected);
  M.selectLearner(world,'Bea');
  submit(world,other);
  const third = L.next(world.learning,{...request,credited:[selected.fingerprint,other.fingerprint]});
  submit(world,third);
  M.selectLearner(world,'Ada');
  const next = L.practice(world,L.fresh(),request);
  assert.ok(![selected,other,third].some(task=>task.fingerprint===next.fingerprint));
  assert.equal(M.personal(world,0).attempts,1);
  assert.equal(M.summary(world,0).attempts,3);
});

test('when no question is fresh for both records, practice favors the active learner',()=>{
  const world = {};
  const request = {circle:1,concept:'filter',family:'1d',exactCircle:true};
  const personal = L.businessById('northline.1.1d.customer.overdue');
  const household = L.businessById('northline.1.1d.vendor.overdue');
  M.selectLearner(world,'Ada');
  submit(world,personal);
  M.selectLearner(world,'Bea');
  submit(world,household);
  submit(world,L.pool(1).find(t=>t.family==='1a'));
  M.selectLearner(world,'Ada');
  const choice = L.practice(world,world.learning,request);
  assert.equal(choice.fingerprint,household.fingerprint);
  const receipt = submit(world,choice);
  assert.equal(receipt.personalRecorded,true);
  assert.equal(receipt.masteryRecorded,false);
});

test('personal and household credit can diverge after switching learners',()=>{
  const world = {};
  function credit(i,options) {
    const task = starter(i), receipt = submit(world,task,task.sql,options);
    return [receipt.masteryRecorded,receipt.personalRecorded];
  }
  assert.deepEqual(credit(0),[true,false]);
  M.selectLearner(world,'Ada');
  assert.deepEqual(credit(0),[false,true]);
  assert.deepEqual(credit(0),[false,false]);
  M.selectLearner(world,'Bea');
  assert.deepEqual(credit(1),[true,true]);
  assert.deepEqual(credit(2),[true,true]);
  M.selectLearner(world,'Ada');
  assert.deepEqual(credit(0),[true,false]);
  assert.deepEqual(credit(3,{assisted:true}),[false,false]);
  assert.equal(M.personal(world,0).attempts,1);
  assert.equal(M.summary(world,0).attempts,4);
});

test('monastery coverage follows the selected learner and the same current gaps as the Ledger',()=>{
  const world={};
  M.selectLearner(world,'Ada');
  for(let i=0;i<6;i++)submit(world,starter(i));
  assert.deepEqual(M.studyTopics(world,['select']),{name:'Ada',missing:[],count:1,covered:1});
  M.selectLearner(world,'Bea');
  const study=M.studyTopics(world,['select']);
  assert.deepEqual(study.missing,M.personal(world,0).missing);
  assert.equal(study.covered,0);
  assert.equal(M.summary(world,0).readyCount,1);
  assert.equal(M.summary(world,0).allowance,60);
  M.selectLearner(world,'');
  assert.equal(M.studyTopics(world,['select']).covered,1);
});

test('incidental syntax and supplied logic do not establish evidence',()=>{
  const t = {...join,sql:'SELECT id, NULL, RANK() OVER (ORDER BY id) FROM accounts',targetConceptIds:['select','filter','sort','null']};
  assert.deepEqual(submit({},t,t.sql+' WHERE 1=1').demonstrated,['select']);
  assert.deepEqual(submit({},{...join,suppliedConceptIds:['filter']}).demonstrated,['select','join']);
});

test('the first execution error counts, assistance and retries do not, missing fixtures are not attempts',()=>{
  const world = {};
  assert.equal(submit(world,join,'-- comment').accepted,false);
  assert.equal(submit(world,{...join,checkSetup:null}).accepted,false);
  assert.equal(submit(world,join,'SELECT unknown FROM accounts').masteryRecorded,true);
  assert.equal(submit(world,join,join.sql,{identity:{...scope,presentationId:'task-1',attempt:2,sequence:2}}).masteryRecorded,false);
  for (const help of [{assisted:true},{role:'guided'},{assistTier:1},{assistTier:2},{assistTier:3}]) {
    assert.equal(submit(world,join,join.sql,help).masteryRecorded,false);
  }
  assert.equal(world.learning.evidence.select,undefined);
  assert.deepEqual(world.sqlMastery.circles[4].recent,[0]);
  assert.equal(M.summary(world,4).allowance,5);
});

test('withheld changes expose the boundary, multiplicity, ties, frames, rounding and aliases',()=>{
  const task = (sql,opts) => fixture("CREATE TABLE [Invoice Detail](id,g,n); INSERT INTO [Invoice Detail] VALUES (1,'a',2),(2,'a',4);",
    "INSERT INTO [Invoice Detail] VALUES (3,'b',2),(4,'b',1),(5,'b',NULL),(6,'a',4),(7,'b',1);",sql,opts);
  for (const [name,sql,wrong] of [
    ['endpoint','SELECT id FROM t WHERE n>1','SELECT id FROM t WHERE n>=1'],
    ['connector','SELECT id FROM t WHERE n>1 AND g=' + "'a'","SELECT id FROM t WHERE n>1 OR g='a'"],
    ['group threshold','SELECT g FROM t GROUP BY g HAVING SUM(n)>5','SELECT g FROM t GROUP BY g'],
    ['c701','SELECT id,RANK() OVER(ORDER BY n) FROM t','SELECT id,ROW_NUMBER() OVER(ORDER BY n) FROM t'],
    ['c702','SELECT id,SUM(n) OVER(ORDER BY n ROWS UNBOUNDED PRECEDING) FROM t','SELECT id,SUM(n) OVER(ORDER BY n) FROM t'],
    ['practice.7.partition-moving','SELECT id,AVG(n) OVER(PARTITION BY g ORDER BY id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM t',
      'SELECT id,AVG(n) OVER(PARTITION BY g ORDER BY id) FROM t'],
    ['rounding','SELECT ROUND(AVG(n),2) FROM t','SELECT ROUND(AVG(n),1) FROM t'],
    ['equal payments','SELECT SUM(n) FROM t','SELECT SUM(DISTINCT n) FROM t'],
    ['duplicate sets','SELECT n FROM t UNION ALL SELECT 1','SELECT n FROM t UNION SELECT 1']
  ]) {
    const form = task(sql.replace(/\bt\b/g,'[Invoice Detail]'));
    assert.equal(E.grade(form,'/* alternative */ ' + form.sql).ok,true,name);
    assert.equal(E.grade(form,wrong.replace(/\bt\b/g,'[Invoice Detail]')).why,'counterexample',name);
  }
  const outer = fixture(company,delta,'SELECT a.name,o.id FROM accounts a LEFT JOIN orders o ON o.account=a.id');
  assert.equal(E.grade(outer,outer.sql.replace('LEFT ','')).why,'counterexample','c411');
  const alias = task('SELECT id AS ref FROM [Invoice Detail]',{labels:['ref']});
  assert.equal(E.grade(alias,alias.sql.replace('ref','other')).why,'label');
});

test('schema, transaction boundaries, actual rollback and unrelated rows are part of the write result',()=>{
  const setup = 'CREATE TABLE a(id,n); CREATE TABLE b(id,n); INSERT INTO a VALUES(1,2),(2,5); INSERT INTO b VALUES(1,2),(2,5);';
  const task = fixture(setup,'INSERT INTO a VALUES(3,8);',
    'BEGIN; UPDATE a SET n=7 WHERE id=1; UPDATE b SET n=8 WHERE id=1; COMMIT;',
    {kind:'dml',check:'SELECT n FROM a WHERE id=1'});
  assert.equal(E.grade(task,task.sql.replace('COMMIT','END')).ok,true);
  for (const wrong of [task.sql.replaceAll(' WHERE id=1',''), task.sql.replace('BEGIN;','').replace('COMMIT;',''),
    task.sql.replace('COMMIT;',''), task.sql.replace('COMMIT;','ROLLBACK;'), task.sql+' DELETE FROM b;']) {
    assert.equal(E.grade(task,wrong).ok,false,'practice.8.commit-two-tables ' + wrong);
  }
  const rollback = {...task,sql:task.sql.replace('COMMIT','ROLLBACK')};
  assert.equal(E.grade(rollback,rollback.sql).ok,true);
  assert.equal(E.grade(rollback,rollback.sql.replace('n=7','n=9')).ok,false);
  const create = {...task,sql:'CREATE TABLE staging(id INTEGER PRIMARY KEY, code TEXT UNIQUE, n INTEGER CHECK(n>0))',
    check:"SELECT name FROM pragma_table_info('staging')"};
  assert.equal(E.grade(create,create.sql).ok,true);
  for (const wrong of ['TEXT','UNIQUE','CHECK(n>0)']) assert.equal(E.grade(create,create.sql.replace(wrong,'')).ok,false,'c805');
});

function starter(index) {
  const name = ['orders','accounts','vendors','items','invoices','receipts'][index];
  const shape = index % 2 ? '*' : 'id';
  return fixture('CREATE TABLE ' + name + '(id,n); INSERT INTO ' + name + ' VALUES (1,7);',
    'INSERT INTO ' + name + ' VALUES (2,8);','SELECT ' + shape + ' FROM ' + name,
    {id:name,context:name,variant:'read-'+index,r:0,targetConceptIds:['select'],ask:'Export '+name+'.'});
}

test('allowances, invitations, personal retention, upgrade and identity survive round trips',t=>{
  const world = {};
  assert.equal(M.selectLearner(world,'Avery'),true);
  assert.equal(M.selectLearner(world,'<script>'),false);
  assert.equal(M.summary(world,0).allowance,5);
  for (const [i,allowance] of [10,10,15,15,15,60].entries()) {
    assert.equal(submit(world,starter(i)).masteryRecorded,true);
    assert.equal(M.summary(world,0,day).allowance,allowance);
  }
  assert.equal(M.personal(world,0,day).check.available,false);
  assert.equal(M.personal(world,0,day).check.wait,12);
  assert.equal(M.personal(world,0,2*day).check.available,true);
  const transfer = [0,1,2,3,4,5].map(i=>({...starter(i),transfer:true,id:'test-transfer-'+i}));
  t.mock.method(L,'pool',()=>transfer);
  function answer(at) {
    const task = M.checkTask(world,0,at);
    assert.ok(task);
    assert.match(task.ask,/\?\nA\) [^\n]+\nB\) [^\n]+(?:\nC\) [^\n]+)?\nEnd your SQL with -- choice:/);
    return submit(world,task,task.sql+' -- choice: '+task.assessment.answer,{at});
  }
  answer(2*day);
  world.sqlMastery = M.normalize(JSON.parse(JSON.stringify(world.sqlMastery)));
  assert.equal(M.personal(world,0,2*day).check.step,1);
  assert.equal(answer(2*day).mastered,true);
  assert.equal(M.summary(world,0).allowance,120);
  assert.equal(M.title(world).current,'Apprentice');
  assert.equal(M.personal(world,0,8*day).check.available,false);
  answer(9*day);
  answer(9*day);
  assert.equal(M.personal(world,0,31*day).check.available,false);
  answer(32*day);
  answer(32*day);
  assert.equal(M.personal(world,0,32*day).stage,'Retention verified');
  assert.ok(M.selectLearner(world,'River'));
  assert.equal(M.personal(world,0).attempts,0);
  assert.equal(M.summary(world,0).allowance,120);
  assert.ok(M.selectLearner(world,''));
  assert.equal(M.personal(world,0).allowance,120);
  assert.deepEqual(M.learners({}),{active:'',names:[]});
  const legacy = {v:1,circles:[{masteredAt:1,attempts:10,recent:Array(10).fill(1)}]};
  const restored = {sqlMastery:M.normalize(M.normalize(legacy))};
  assert.equal(M.summary(restored,0).legacy,true);
  assert.equal(M.summary(restored,0).allowance,120);
  assert.equal(M.summary(restored,0).attempts,0);
  M.selectLearner(restored,'Avery');
  assert.equal(M.personal(restored,0).allowance,5);
});

test('twelve intervening exercises unlock a held invitation and failure rotates the check',t=>{
  const world = {sqlMastery:M.fresh()};
  const forms = Array.from({length:6},(_,i)=>starter(i));
  for (const task of forms) submit(world,task);
  for (let i=0;i<12;i++) {
    assert.equal(M.summary(world,0,day).check.wait,12-i);
    const task = {...forms[i%6],r:1};
    submit(world,task);
  }
  assert.equal(M.summary(world,0,day).check.available,true);
  const transfer = forms.map(f=>({...f,transfer:true,id:'held-'+f.id}));
  t.mock.method(L,'pool',()=>transfer);
  const first = M.checkTask(world,0,day);
  assert.equal(submit(world,first).mastered,false);
  const again = M.checkTask(world,0,day);
  assert.notEqual(first.id,again.id);
  submit(world,again,again.sql+' -- choice: '+again.assessment.answer);
  const final = M.checkTask(world,0,day);
  const grade = submit(world,final,final.sql+' -- choice: '+final.assessment.partial);
  assert.equal(grade.result.score,7);
  assert.equal(grade.mastered,true);
  assert.equal(M.summary(world,0,day).attempts,6);
  assert.equal(M.summary(world,0,day).allowance,120);
});

test('ordinary attempts are bounded, stages persist and unrounded thresholds apply',()=>{
  const world = {sqlMastery:M.fresh()};
  for (let i=0;i<24;i++) {
    const t = {...starter(i%6),r:1};
    submit(world,t);
    assert.equal(M.summary(world,1).allowance,i<2?5:i<5?10:15);
  }
  assert.equal(M.summary(world,1).recentAttempts,20);
  assert.equal(world.learning.evidence.select.attempts.length,4);
  for (let i=0;i<6;i++) submit(world,starter(i));
  assert.equal(M.summary(world,0).allowance,60);
  const record = world.sqlMastery.circles[0];
  record.attempts=13;
  record.recent=[0,0,...Array(11).fill(1)];
  assert.equal(M.summary(world,0,day).ready,false,'11/13 is less than 85%');
  record.recent[1]=1;
  assert.equal(M.summary(world,0,day).ready,true);
  record.recent.fill(0);
  assert.equal(M.summary(world,0,day).allowance,60);
});
test('explicit methods reject coincidentally identical reports and tautological clauses',()=>{
  const wild = fixture(company,delta,'SELECT [orders].* FROM [orders]',{must:['qualified']});
  assert.equal(E.grade(wild,wild.sql).ok,true);
  assert.equal(E.grade(wild,'SELECT * FROM orders').why,'must');
  assert.equal(E.grade({...wild,must:['wildcard']},'SELECT id,account,status FROM orders').why,'must');
  const moved = join.sql.replace(' WHERE ',' AND ') + ' WHERE 1=1';
  assert.equal(E.grade({...join,must:['where']},moved).why,'must');
  const frame = fixture(company,delta,'SELECT SUM(id) OVER(ORDER BY id ROWS UNBOUNDED PRECEDING) FROM orders',{must:['frame']});
  assert.equal(E.grade(frame,frame.sql).ok,true);
  assert.equal(E.grade(frame,frame.sql.replace(' ROWS UNBOUNDED PRECEDING','')).why,'must');
  const a = fixture(company,delta,'SELECT COALESCE(id,0) FROM orders',{must:['coalesce']});
  assert.equal(E.grade(a,a.sql.replace('COALESCE','IFNULL')).why,'must');
});
