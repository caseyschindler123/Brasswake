const assert = require('node:assert/strict');
const { before, test } = require('node:test');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const init = require('sql.js/dist/sql-wasm-inline.js');
const Assist = require('../src/sql_assist.js');
const AdvancedSQL = require('../src/advanced_sql.js');
const Content = require('../src/quests.js');
const Curriculum = require('../src/profession_curriculum.js');
const Dungeons = require('../src/dungeons.js');
const Engine = require('../src/engine.js');
const Expeditions = require('../src/dungeon_expeditions.js');
const Farm = require('../src/farm.js');
const FarmTasks = require('../src/farm_tasks.js');
const FirstDay = require('../src/first_day.js');
const Learning = require('../src/learning.js');
const LiveCombat = require('../src/live_combat.js');
const Reid = require('../src/reid_lessons.js');
const World = require('../src/world.js');

const options = { confirmFull: true };
const reveal = (state, reference, flags = options) => Assist.reveal(state, reference, Assist.preview(state, reference, flags), flags);
const fresh = (sql = '') => Assist.update(Assist.create('actor:world:opportunity'), { sql, start: sql.length, end: sql.length });
const solution = 'SELECT order_date FROM orders';

let SQL;
before(async () => {
  SQL = await init();
  Engine.init(SQL, World);
});

test('the dummy keeps a meaningful choice at each partial tier', () => {
  const first = reveal(fresh(), solution);
  assert.deepEqual(Assist.draft(first), {
    sql: 'SELECT ⟦columns⟧ FROM ⟦table⟧', start: 7, end: 16,
    direction: 'none', scrollTop: 0, scrollLeft: 0,
    gaps: [{ label: 'columns', start: 7, end: 16 }, { label: 'table', start: 22, end: 29 }]
  });
  const second = reveal(first, solution);
  assert.equal(Assist.draft(second).sql, 'SELECT ⟦columns⟧ FROM orders');
  assert.equal(Assist.blocked(second), true);
  assert.equal(Assist.blocked(Assist.update(second, { sql: 'SELECT ⟦columns FROM orders' })), true);
  const ordinary = Assist.update(second, { sql: 'SELECT order_date FROM orders' });
  assert.equal(Assist.blocked(ordinary), false);
  assert.equal(ordinary.tier, 2);
  assert.equal(Assist.draft(reveal(second, solution)).sql, solution);
});

test('original and assisted drafts retain exact text, focus and scroll through switching and JSON save', () => {
  const input = { sql: "  SELECT a.name FROM customers a WHERE a.city = 'unfinished  ", start: 5, end: 12,
    direction: 'backward', scrollTop: 8, scrollLeft: 4 };
  const base = Assist.create('one');
  const state = Assist.update(base, input);
  const coached = reveal(state, solution);
  const edited = Assist.update(coached, { sql: ' SELECT status FROM ⟦table⟧ ', start: 8, end: 14,
    direction: 'forward', scrollTop: 11, scrollLeft: 6 });
  const next = reveal(edited, solution);
  assert.equal(Assist.draft(next).sql, edited.assisted.sql);
  assert.equal(next.clue, 'FROM orders');
  assert.equal(next.tier, 2);
  const reopened = Assist.restore(JSON.parse(JSON.stringify(Assist.toggle(next))), 'one');
  assert.deepEqual(Assist.draft(reopened), { ...input, gaps: [] });
  assert.deepEqual(Assist.draft(Assist.toggle(reopened)), Assist.draft(edited));
  assert.equal(Assist.toggle(reopened).tier, 2);
  assert.equal(base.original.sql, '');
  assert.equal(Assist.restore(reopened, 'other').tier, 0);
  assert.equal(Assist.restore({ ...reopened, version: 5 }, 'one').tier, 0);
});

test('cost previews carry no SQL and cannot authorize stale or unconfirmed reveals', () => {
  const state = fresh('SELECT name FROM');
  const first = Assist.preview(state, solution);
  assert.equal(first.xp, 85);
  assert.equal(first.damage, 95);
  assert.ok(!JSON.stringify(first).includes('order'));
  assert.equal(Assist.reveal(state, 'SELECT status FROM purchases', first), null);
  assert.equal(Assist.reveal(Assist.update(state, { sql: 'SELECT * FROM' }), solution, first), null);
  assert.equal(Assist.reveal(state, solution, { ...first }), null);
  assert.equal(Assist.reveal(fresh(), solution, first), null);
  const coached = Assist.reveal(state, solution, first);
  assert.equal(coached.clue, 'Add a table name after FROM. You can look it up in Tables.');
  assert.equal(Assist.reveal(coached, solution, first), null);
  const second = reveal(coached, solution);
  const full = Assist.preview(second, solution);
  assert.equal(full.full, true);
  assert.equal(full.xp, 55);
  assert.match(full.label, /full solution/);
  assert.equal(Assist.reveal(second, solution, full), null);
  assert.equal(Assist.preview(reveal(second, solution), solution), null);
  assert.equal(Assist.preview(state, solution, { free: true }).cost, 'Free.');
  assert.equal(Assist.preview(state, solution, { mode: 'work' }).damage, 100);
  assert.equal(Assist.preview(state, solution, { mode: 'voluntary' }).xp, 100);
});

function helpHost(actor={uid:'hero',seen:{}}) {
  const game = readFileSync(require.resolve('../src/game.js'), 'utf8');
  const source = game.slice(game.indexOf('  function sqlHelp('),game.indexOf('  function incompleteSql('));
  const host = {
    S:actor,A:{world:0},F:null,Q:null,SqlAssist:Assist,LiveCombat,
    Combat:{questionCurrent:()=>true,rememberQuestion:()=>host.save()},
    castingState:()=>host.cast,staleDevice:()=>host.stale===true,
    toast:()=>{},save(){ host.saves++; return host.saving!==false; },
    saves:0,
  };
  return { host, open:runInNewContext(source+'\nsqlHelp',host) };
}

const editorDraft = sql => ({sql,start:0,end:0,direction:'none',scrollTop:0,scrollLeft:0});
const assistOnce = (help,snapshot) => { help.state(); return help.assist(snapshot); };

test('a carried combat tier prices a fresh local guide and binds its drafts across reload',()=>{
  for(const reason of ['required','voluntary']){
    const {host,open}=helpHost();
    const task={sql:solution};
    const fight=host.F={task,round:7,live:true,assistTier:3,decision:{receipt:'right-gull',reason}};
    const help=open(fight,task,()=>true), original=editorDraft(' SELECT status ');
    const expected=reason==='required'?/55% of eligible kill XP and 85% damage/:/No SQL Boost/;
    assert.match(help.state().cost,expected);
    assert.match(help.state().status,/Assist 3 already used/);
    assert.equal(help.initial(),null);
    host.saving=false;
    assert.equal(assistOnce(help,original),undefined);
    assert.equal(fight.assistState,undefined);
    assert.equal(fight.assistTier,3);
    host.saving=true;
    const reveal=assistOnce(help,original);
    assert.equal(fight.assistTier,3);
    assert.equal(fight.assistState.tier,1);
    assert.match(reveal.sql,/⟦columns⟧/);
    const cleared=editorDraft('');
    help.changed(cleared);
    assert.equal(help.restore(cleared).sql,original.sql);
    help.remember({...original,start:1,end:5,direction:'backward',scrollTop:7,scrollLeft:3});
    const reloaded=host.F=JSON.parse(JSON.stringify({...fight,round:0}));
    const resumed=open(reloaded,reloaded.task,()=>true);
    assert.deepEqual(resumed.initial(),{...original,start:1,end:5,direction:'backward',scrollTop:7,scrollLeft:3,gaps:[]});
    assert.equal(resumed.restore(resumed.initial()).sql,'');
    assert.match(resumed.state().cost,expected);
  }
});

test('a stale device warns the mounted editor without retiring an unrelated question',()=>{
  for(const kind of ['town-quest','skillwork']){
    const {host,open}=helpHost();
    const task={sql:solution};
    const question=host.Q={kind,task,owner:host.S,world:0,work:kind==='skillwork'?'recover':undefined};
    const notices=[];
    host.toast=text=>notices.push(text);
    host.closeQ=()=>{host.Q=null;};
    let mounted=true;
    const help=open(question,task,()=>mounted);
    host.stale=true;
    const draft=editorDraft('SELECT 1');
    mounted=false;
    assert.equal(help.beforeRun(draft),false);
    assert.equal(host.Q,question);
    mounted=true;
    const replacement=host.Q={...question};
    assert.equal(help.beforeRun(draft),false);
    assert.equal(host.Q,replacement);
    assert.deepEqual(notices,[]);
    host.Q=question;
    assert.equal(help.beforeRun(draft),false);
    assert.deepEqual(notices,['A newer save is open. Reload before continuing.']);
    assert.equal(host.Q,kind==='town-quest'?null:question);
    assert.equal(host.saves,0);
  }
});

test('work drafts follow their receipt and fishing drafts follow an active cast',()=>{
  const circle={next:4,pending:{}};
  const {host,open}=helpHost({uid:'hero',seen:{},sqlWork:{circles:{1:circle}}});
  const work=(id,sql=solution)=>({task:{sql},workDecision:{circle:1,receipt:'work:1:4:'+id,reason:'required'}});
  const first=work('first'), second=work('second', 'SELECT status FROM purchases');
  const help=open(first,first.task,()=>true);
  const original=editorDraft(' SELECT order_date ');
  assert.match(help.state().cost,/85% of eligible XP/);
  assert.doesNotMatch(help.state().cost,/damage/);
  host.saving=false;
  assert.equal(assistOnce(help,original),undefined);
  assert.equal(Object.hasOwn(circle,'sqlAssist'),false);
  host.saving=true;
  assert.ok(assistOnce(help,original));
  const different=open(second,second.task,()=>true);
  assert.equal(different.initial(),null);
  assert.ok(assistOnce(different,editorDraft('second')));
  const reopened=work('first');
  const again=open(reopened,reopened.task,()=>true);
  assert.ok(again.initial());
  assert.equal(again.restore(again.initial()).sql,original.sql);
  circle.next++;
  assert.equal(again.initial(),null);
  assert.equal(again.beforeRun(original),false);
  assert.equal(open(first,first.task,()=>true),undefined);
  const fish={...work('fish'),timed:'cast-1'};
  host.cast={id:'cast-1',phase:'sql'};
  const fishing=open(fish,fish.task,()=>true);
  const workSaved=circle.sqlAssist;
  assert.ok(assistOnce(fishing,editorDraft('fishing')));
  assert.equal(circle.sqlAssist,workSaved);
  assert.equal(host.cast.sqlAssist.tier,1);
  const fromSave={...fish,assistState:undefined,assistTier:undefined};
  assert.ok(open(fromSave,fromSave.task,()=>true).initial());
  host.cast={...host.cast,id:'cast-2'};
  assert.equal(fishing.initial(),null);
  assert.equal(fishing.restore(original),undefined);
  assert.equal(open(fish,fish.task,()=>true),undefined);
  host.A.world++;
  assert.equal(fishing.beforeRun(original),false);
});

test('conservative fallbacks preserve aliases, comments, unfinished quotes and additional statements', () => {
  const ref = "SELECT name FROM customers WHERE city = 'Seattle'";
  for (const input of [
    "SELECT name FROM customers WHERE city = 'Portland' ORDER BY 1 LIMIT 999999",
    'SELECT c.name FROM customers AS c WHERE c.city =',
    "SELECT c.name FROM customers c WHERE city = '",
    'SELECT "city" FROM "customers" -- FROM orders',
    'SELECT c.name FROM customers c; SELECT 10',
    'SELECT [unclosed_identifier',
    'SELECT city /* unfinished comment',
    "select c.name from customers c where c.name like '%a%' and c.city = 'Seattle'"
  ]) {
    const first = reveal(fresh(input), ref);
    assert.ok(first);
    assert.equal(Assist.draft(Assist.toggle(first)).sql, input);
    assert.equal(Assist.blocked(first), true);
    assert.ok(!Assist.draft(first).sql.includes('Seattle'));
  }
});

test('a complete single source stays with its alias if only the SELECT list is missing', () => {
  const sql = '  SELECT  FROM "customers" AS c; ';
  const ref = 'SELECT name FROM customers';
  const first = reveal(fresh(sql), ref);
  assert.equal(Assist.draft(first).sql, '  SELECT ⟦columns⟧ FROM "customers" AS c; ');
  assert.equal(Assist.draft(Assist.toggle(first)).sql, sql);
  const second = reveal(first, ref);
  assert.equal(Assist.draft(second).sql, Assist.draft(first).sql);
  assert.equal(Assist.blocked(second), true);
});

test('explains the actual predicate and distinguishes result ordering from window ordering', () => {
  const actual = 'SELECT name FROM customers WHERE email IS NOT NULL';
  const reference = "SELECT name FROM customers WHERE city = 'Seattle'";
  const scored = Assist.explain(actual, { columns: ['name'], rows: [['Ada'], ['Iona']], reference });
  assert.match(scored.summary, /2 rows.*name/);
  assert.ok(scored.steps.includes('Your condition is email IS NOT NULL.'));
  assert.doesNotMatch(JSON.stringify(scored), /Seattle/);
  assert.equal(scored.worked, null);
  assert.equal(Assist.explain(actual, { reference, tier: 3 }).worked.sql, reference);
  assert.equal(Assist.explain(actual, { reference, final: true }).worked.sql, reference);
  const bad = Assist.explain("SELECT 'oops", { error: 'Incomplete input.', reference });
  assert.deepEqual(bad, { summary: 'Incomplete input.', steps: [], worked: null });

  const inner = Assist.explain('SELECT ROW_NUMBER() OVER (ORDER BY order_id) FROM sales_orders');
  assert.ok(inner.steps.some(line => line.includes('window order')));
  assert.ok(!inner.steps.includes('ORDER BY sets the order of the returned rows.'));
  const outer = Assist.explain('SELECT ROW_NUMBER() OVER (ORDER BY order_id) FROM sales_orders ORDER BY 1');
  assert.ok(outer.steps.includes('ORDER BY sets the order of the returned rows.'));
  const quoted = Assist.explain("SELECT 'FROM ORDER BY x', [where] FROM orders -- HAVING x");
  assert.equal(quoted.steps.length, 2);
  assert.deepEqual(Assist.explain('SELECT 1; SELECT 2').steps, []);
});

test('explains the SQLite grade before discussing the submitted clauses', () => {
  const task = {
    sql: "SELECT name FROM buyers WHERE city = 'Seattle'",
    practiceSetup: "CREATE TABLE buyers(name, city, email); INSERT INTO buyers VALUES " +
      "('Ada','Seattle','a'), ('Iona','Seattle','i'), ('Lee','Chicago',NULL);"
  };
  const sql = 'SELECT name FROM buyers WHERE email IS NOT NULL';
  const grade = Engine.grade(task, sql);
  const review = Assist.explain(sql, { grade, reference: task.sql });
  assert.equal(review.reason, 'Your result matches the request.');
  assert.match(review.summary, /returned 2 rows/);
  assert.ok(review.steps.includes('Your condition is email IS NOT NULL.'));
  assert.equal(review.worked, null);

  const partialSql = "SELECT name FROM buyers WHERE name = 'Ada'";
  const partial = Engine.grade(task, partialSql);
  assert.equal(partial.grade, 'partial');
  assert.match(Assist.explain(partialSql, { grade: partial }).reason, /1 fewer row/);

  const sorted = { ...task, sql: task.sql + ' ORDER BY name DESC', order: [0] };
  const unsorted = Engine.grade(sorted, task.sql + ' ORDER BY name ASC');
  assert.equal(unsorted.why, 'order');
  assert.match(Assist.explain(task.sql, { grade: unsorted }).reason, /right rows.*order/);

  const invalid = 'SELECT name FROM missing_table';
  const failure = Engine.grade(task, invalid);
  const repair = Assist.explain(invalid, { grade: failure, reference: task.sql });
  assert.equal(repair.reason, failure.err);
  assert.deepEqual(repair.steps, ['FROM missing_table asks SQLite to read a table with that exact name.']);
  assert.equal(repair.worked, null);
  assert.equal(Assist.explain(invalid, { grade: failure, reference: task.sql, final: true }).worked.sql, task.sql);
});

test('dummy review teaches what the submitted clauses do and keeps real result counts', () => {
  const { steps, summary } = Assist.explain('SELECT order_date FROM orders', {
    grade: { ok: true, got: { cols: ['order_date'], rows: [['2026-02-18']] } }
  });
  assert.deepEqual(steps, [
    'FROM orders reads rows from the orders table. The table has one order per row.',
    'SELECT order_date keeps only the order date column.'
  ]);
  assert.equal(summary, 'SQLite returned 1 row with the column order_date.');
  const columns = Assist.explain('SELECT order_date, order_total FROM orders').steps;
  assert.match(columns[1], /in that order.*commas separate the names/);
  assert.equal(Assist.explain('SELECT * FROM orders').steps[1], 'SELECT * keeps every column from the source.');
  assert.equal(Assist.explain('SELECT order_id n FROM orders').steps[1], 'SELECT sets the columns and expressions to return.');
});

test('explains LEFT JOIN, CTEs and transaction boundaries from syntax only', () => {
  const join = Assist.explain('SELECT a.name FROM customers a LEFT OUTER JOIN orders b ON a.id = b.customer_id');
  assert.ok(join.steps.some(line => line.includes('even when no row')));
  const cte = Assist.explain('WITH x AS (SELECT id FROM orders WHERE y = 1) SELECT id FROM x');
  assert.ok(cte.steps.some(line => line.startsWith('WITH names')));
  assert.ok(!cte.steps.some(line => line.startsWith('WHERE keeps')));
  const script = 'BEGIN; UPDATE orders SET qty = 4; ROLLBACK; BEGIN; UPDATE orders SET qty = 3; COMMIT;';
  const first = reveal(fresh(), script);
  const second = reveal(first, script);
  assert.equal(Assist.draft(first).gaps.length, 2);
  assert.equal(Assist.draft(second).gaps.length, 1);
  assert.match(Assist.draft(second).sql, /ROLLBACK/);
  assert.deepEqual(Assist.explain(script).steps, [
    'BEGIN starts a group of changes.',
    'Inside the transaction, the UPDATE statement makes a change.',
    'ROLLBACK undoes uncommitted changes in that group.',
    'BEGIN starts a group of changes.',
    'Inside the transaction, the UPDATE statement makes a change.',
    'COMMIT keeps the changes made in that group.'
  ]);
});

function inspectBank(tasks, correct) {
  for (const task of tasks) {
    const ref = task.sql;
    const label = task.id || ref;
    const first = reveal(fresh(), ref);
    assert.ok(first && Assist.blocked(first), label);
    const second = reveal(first, ref);
    assert.ok(second && Assist.blocked(second), label);
    assert.ok(Assist.draft(first).sql !== Assist.draft(second).sql || second.clue, label);
    for (const guided of [first, second]) assert.notEqual(Assist.draft(guided).sql, ref, label);
    const full = reveal(second, ref);
    assert.equal(Assist.draft(full).sql, ref);
    assert.ok(correct(task, Assist.draft(full).sql), label);
    assert.ok(Assist.explain(ref, { final: true, reference: ref }).worked.steps.length, label);
  }
}

test('progressive reveals cover all unique core and advanced bank SQL while keeping the existing grader', () => {
  const bank = Array.from({ length: 9 }, (_, circle) => Learning.pool(circle)).flat().concat(AdvancedSQL.tasks(9), AdvancedSQL.tasks(10));
  const tasks = [...new Map(bank.map(task => [task.sql, task])).values()];
  assert.ok(tasks.length >= 241);
  inspectBank(tasks, (task, sql) => Engine.grade(task, sql).ok);
  for (const task of Learning.pool(0)) {
    assert.ok(Engine.grade(task, task.sql + ' ORDER BY 1 LIMIT 999999').ok, task.id);
  }
});

test('native contracts, farming, taming, dojo and profession variants keep their own graders', () => {
  const native = [
    ...Content.CONTRACTS,
    ...Array.from({ length: 8 }, (_, i) => [FarmTasks.at(i + 1, 0), FarmTasks.at(i + 1, 1)]).flat(),
    ...Object.entries(Farm.animals).map(([species, animal]) => FarmTasks.taming(species, animal.circle, 0)),
    FirstDay.techniqueRound(0),
    Reid.workshopTask({ name: 'Healing Draught', mats: 2 }, 'Flax')
  ];
  inspectBank(native, (task, sql) => Engine.grade(task, sql).ok);
  const profession = Curriculum.catalog().concepts.flatMap(({ id }) => ['guided', 'practical', 'ordinary'].map(presentation =>
    Curriculum.buildTask({ conceptId: id, profession: 'farming', presentation, seed: 6029 })));
  inspectBank(profession, (task, sql) => Curriculum.grade(task, sql, SQL).ok);
});

test('guided arrival, teaching bed and dungeon exercise reveals keep their isolated data', () => {
  const grade = script => (task, sql) => {
    const db = Engine.scratch(script);
    try {
      return FirstDay.grade(db, task, sql, Engine).ok;
    } finally {
      db.close();
    }
  };
  inspectBank(FirstDay.tasks.filter(task => task.practice), grade(FirstDay.script));
  const bed = Reid.careTask(Farm, { seen: {} });
  inspectBank([bed], grade(bed.careSheet.script));
  const stations = [Dungeons.docket, ...Array.from({ length: 7 }, (_, i) => Expeditions.recordFor(i + 2))];
  inspectBank(stations.map(station => station.task), (task, sql) => Engine.grade(task, sql).ok);
});

test('guided brewing and watering never lose XP to a free assist and field work uses its earned tier',()=>{
  const live=require('../src/live_combat');
  const award=owner=>Math.round(100*live.assistXpShare(Assist.workTier(owner)));
  for(const lesson of [{reidBench:{}},{kind:'farm',teachingRow:2},{timed:'pier',guidedWork:true},
    {kind:'farm',req:{practice:true}},{kind:'farm',req:{unpaid:true}}]){
    assert.equal(Assist.isPractice(lesson),true);
    assert.equal(award({...lesson,assistTier:3}),award(lesson));
  }
  for(const tier of [0,1,2,3]){
    const active={kind:'farm',workDecision:{prompt:true,reason:'required'},assistTier:tier,noHint:true};
    assert.equal(Assist.offersHelp(active,{sql:'SELECT id FROM plots'}),true);
    assert.equal(award(active),100-15*tier);
    assert.equal(award({...active,workDecision:{reason:'voluntary'}}),100);
    assert.equal(Assist.isPractice({guidedGull:true,assistTier:tier}),false);
  }
});
test('a paid hint ban in field work is separate from ranked, assessed and authored no-help rules',()=>{
  const task={sql:'SELECT name FROM crops'};
  for(const session of [{kind:'contract'},{mode:'watch'},{mode:'duel'},{ent:{rankedOpponent:true}},
    {kind:'farm',noHint:true,req:{op:'masterystudy'}},{kind:'farm',noHint:true,req:{op:'offer'}},
    {orderId:'work'},{inspection:true},{sponsor:true},{opponent:{trial:true}},{noHint:true}]){
    assert.equal(Assist.offersHelp(session,task),false);
  }
  for(const op of ['harvest','job','offer','batch']){
    assert.equal(Assist.offersHelp({kind:'farm',req:{op},noHint:true,workDecision:{prompt:true}},task),true);
  }
  assert.equal(Assist.offersHelp({mode:'practice'},task),true);
});
test('the first column-list cue recognizes selected fields rather than unrelated commas',()=>{
  for(const sql of ["SELECT a, b FROM orders","SELECT round(price,2), id FROM items"]){
    assert.equal(Assist.multipleColumns(sql),true);
  }
  for(const sql of ["SELECT 'a,b' FROM orders","SELECT a FROM t ORDER BY a,b","SELECT round(a,2) FROM t",
    "SELECT a /*, b */ FROM t","SELECT * FROM t","SELECT (SELECT max(a,b) FROM t) FROM x"]){
    assert.equal(Assist.multipleColumns(sql),false);
  }
});

test('guided writing keeps the caret in a list until the last column',()=>{
  const reference="SELECT batch_id, supplier, pack_size FROM seed_batches";
  for(const prefix of ["SELECT batch_id ", "SELECT batch_id, ", "SELECT batch_id, supplier ", "SELECT batch_id, supplier, ", "SELECT round(a,2), 'x,y' "])
    assert.equal(Assist.readyForTable(reference,prefix),false);
  assert.equal(Assist.readyForTable(reference,"SELECT batch_id, supplier, pack_size "),true);
  assert.equal(Assist.readyForTable("SELECT round(a,2) FROM t","SELECT round(a,2) "),true);
  assert.equal(Assist.readyForTable("SELECT * FROM t","SELECT * "),true);
});

test('support assistance does not quote attack damage or unrelated kill XP',()=>{
  for(const effect of ['recover','heal','defend','ward','riposte']){
    const {host,open}=helpHost();
    const task={sql:solution};
    const fight=host.F={task,live:true,definition:{target:'self',effect},round:1};
    const help=open(fight,task,()=>true);
    assert.doesNotMatch(help.state().status,/damage/);
    if(effect==='riposte')assert.match(help.state().cost,/85% of eligible kill XP on counter hits/);
    else assert.equal(help.state().status,'If assisted · No SQL mastery');
  }
});
