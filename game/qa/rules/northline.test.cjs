'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const Learning=require('../../src/learning');
const Engine=require('../../src/engine');
const World=require('../../src/world');
const {company}=Learning;
let SQL;
before(async()=>{
  SQL=await require('sql.js/dist/sql-asm.js')();
  Engine.init(SQL,World);
});

test('Northline reporting extract matches the field guide and stock controls',()=>{
  const db=new SQL.Database();
  try {
    db.run(company.setup());
    assert.equal(company.tables.length,33);
    assert.equal(Object.values(company.columns).flat().length,225);
    let rows=0;
    for(const name of company.tables){
      const table=company.quote(name);
      const info=db.exec('PRAGMA table_info('+table+')')[0].values;
      assert.deepEqual(info.map(c=>c[1]),company.columns[name]);
      assert.deepEqual(info.filter(c=>c[5]).map(c=>c[1]),company.guide[name].key);
      rows+=db.exec('SELECT COUNT(*) FROM '+table)[0].values[0][0];
    }
    assert.equal(rows,22425);
    const control=db.exec('SELECT [Location Code],SUM(Quantity) FROM [Item Ledger Entry] GROUP BY [Location Code] ORDER BY 1')[0].values;
    assert.deepEqual(control,[['PDX',493],['SEA',455]]);
    const wrong=db.exec('SELECT SUM(i.Quantity) FROM [Item Ledger Entry] i JOIN [Value Entry] v ON i.[Entry No.]=v.[Item Ledger Entry No.]')[0].values;
    assert.deepEqual(wrong,[[23]],'summing after multiplying movements by valuation components loses units');
    const report=Learning.businessById('northline.1.6c.report.case9');
    assert.deepEqual(Engine.target(report).rows.map(row=>row.slice(0,2)),control);
    const financial=Learning.businessById('northline.1.9.report.case13');
    assert.deepEqual(Engine.target(financial).rows.map(row=>[row[0],row[4]]),[['1100',0],['1200',0],['2000',0]]);
    assert.throws(()=>company.setup(['creatures']),/Unknown/);
  } finally { db.close(); }
});

test('every specialist lesson changes a result and leads to independent practice at its Circle',()=>{
  const prior=new Set();
  assert.equal(Learning.CONCEPTS.length,44);
  for(const c of Learning.CONCEPTS){
    for(const id of c.prerequisites)assert.ok(prior.has(id),c.id+' needs '+id);
    prior.add(c.id);
    const teacher=Learning.specialists(c.circle).find(t=>t.concepts.includes(c.id));
    assert.ok(teacher,c.id);
    const independent=Learning.pool(c.circle).filter(t=>t.targetConceptIds.includes(c.id));
    assert.ok(independent.length>=7,c.id);
    const task=Learning.practice({},Learning.fresh(),{circle:c.circle,concept:c.id,exactCircle:true});
    assert.equal(task.specialist,teacher.id,c.id);
    assert.ok(task.concepts.includes(c.id));
    const render=code=>{
      const db=new SQL.Database();
      try {
        db.run(c.practiceSetup);
        for(const name of c.tables)assert.ok(db.exec('SELECT * FROM '+company.quote(name))[0]);
        return db.exec(code).concat(c.inspect?db.exec(c.inspect):[]);
      } finally {db.close();}
    };
    assert.notDeepEqual(render(c.code),render(c.code.replace(c.change[1],c.change[2])),c.id);
  }
  for(let circle=0;circle<=8;circle++){
    const all=Learning.specialists(circle).flatMap(t=>t.concepts);
    assert.deepEqual(all.sort(),Learning.regionConcepts(circle).sort());
  }
});

test('all exercise families rotate ordinary tasks separately from fresh checks',()=>{
  assert.equal(Learning.FAMILIES.length,35);
  for(const {id,circle} of Learning.FAMILIES){
    const ordinary=Learning.pool(circle).filter(t=>t.family===id && t.length==='short');
    const checks=Learning.pool(circle,null,true).filter(t=>t.family===id);
    assert.ok(new Set(ordinary.map(t=>t.variant)).size>=2,id);
    assert.ok(new Set(ordinary.map(t=>t.context)).size>=2,id);
    assert.ok(new Set(checks.map(t=>t.fingerprint)).size>=2,id);
    const fingerprints=new Set(ordinary.map(t=>t.fingerprint));
    for(const task of checks)assert.ok(!fingerprints.has(task.fingerprint),task.id);
    const farm=Learning.business(circle,'s1',{family:id,activity:'gather',animal:'pig'});
    const attack=Learning.business(circle,'s1',{family:id,activity:'attack',monster:'gull'});
    assert.equal(farm.id,attack.id);
    assert.equal(farm.transfer,false);
    assert.equal(Learning.business(circle,'s1',{family:id,transfer:true}).transfer,true);
  }
  const original=Learning.annotate({sql:'SELECT Name FROM Customer WHERE [Credit Limit (LCY)]>5000'});
  const changed=Learning.annotate({sql:original.sql.replace('5000','10000')});
  assert.equal(original.fingerprint,changed.fingerprint);
});

test('Northline requests stand alone with explicit outputs and usable filter values',()=>{
  const {promptValues}=require('../../src/menu_sql_workbench');
  const ask=id=>Learning.businessById('northline.1.'+id).ask;
  for(let circle=0;circle<=10;circle++)for(const held of [false,true]){
    for(const task of Learning.pool(circle,null,held)){
      assert.doesNotMatch(task.ask,/\bin this sample\b|\b(?:1 units|keys in both sources|whole-row shortcut)\b/i,task.id);
      assert.match(task.ask,/^[A-Z].*[.?]$/,task.id);
      if(task.kind==='dml')assert.match(task.ask,/\bpractice\b/i,task.id);
      for(const label of task.labels??[])if(label)assert.ok(task.ask.includes(label),task.id);
    }
  }
  assert.match(ask('0a.export0.field'),/customer names.*duplicates/i);
  for(const party of ['customer','vendor']){
    const queue=ask('1d.'+party+'.overdue');
    assert.match(queue,new RegExp(party+' number, document number and due date','i'));
    assert.match(queue,/entry number/i);
    assert.ok(promptValues(queue).some(x=>x.sql==="'2026-12-31'"));
  }
  assert.deepEqual(promptValues(ask('1c.sales.either')).map(x=>x.sql),["'PDX'","'IT0001'"]);
  assert.deepEqual(promptValues(ask('3c.sales.label')).map(x=>x.sql),["'Portland'","'PDX'","'Other'"]);
  assert.match(ask('5a.sales.peak'),/across all locations/i);
  assert.match(ask('5d.sales.by-site'),/each location/i);
  assert.match(ask('6c.procurement.counts'),/location code, purchase order line count and sales invoice line count/i);
  assert.match(ask('9.report.case13'),/subledger total minus the G\/L total/i);
});

test('course, profession and advanced prompts describe the task without spelling out SQL syntax',()=>{
  const advanced=require('../../src/advanced_sql');
  const tasks=[];
  for(let r=0;r<=10;r++)tasks.push(...Learning.pool(r),...Learning.pool(r,null,true));
  for(const r of [9,10])tasks.push(...advanced.tasks(r).filter(t=>!t.northline));
  const curriculum=require('../../src/profession_curriculum');
  const {concepts,variants}=curriculum.catalog();
  for(const {id:conceptId} of concepts)for(const {id:variantId,presentation} of variants){
    const task=curriculum.buildTask({profession:'farming',conceptId,variantId,presentation,seed:117});
    if(conceptId==='relation-alias')assert.match(task.ask,/short name/i);
    tasks.push(task);
  }
  tasks.push(...Object.values(require('../../src/learning_drills')));
  for(const task of tasks){
    assert.doesNotMatch(task.ask,/\*|\[|\b(?:SELECT|FROM|HAVING|CASE|JOIN|EXISTS|UNION|ROW_NUMBER|COALESCE|NULLIF|GROUP BY|WITH|NULL)\b/,task.id);
    if(task.must?.includes('qualified')){
      assert.match(task.ask,/source table/i);
      assert.match(task.ask,/every row and column/i);
    }
  }
  const whole=Learning.businessById('northline.1.0b.export6.whole');
  const qualified=Learning.businessById('northline.1.0b.export6.qualified');
  assert.match(whole.ask,/Dimension Value/);
  assert.notEqual(whole.ask,qualified.ask);
});

test('all supplied Northline solutions pass the activity grader on visible and held data',t=>{
  const ids=new Set();
  for(let r=0;r<=10;r++)for(const transfer of [false,true]){
    const tasks=Learning.pool(r,null,transfer);
    assert.ok(tasks.length>=(transfer?2:6));
    for(const task of tasks){
      assert.ok(!ids.has(task.id),task.id);
      ids.add(task.id);
      assert.equal(Learning.businessById(task.id),task);
      assert.notEqual(task.practiceSetup,task.checkSetup);
      assert.ok(task.schemaOnly && task.bankForm && task.northline);
      assert.doesNotMatch([task.sql,task.ask,task.tip].join(' '),/\b(?:gulls?|monsters?|swords?|dungeons?|bandages?|xp|fishing|farming|spells?)\b/i);
      const v=Engine.grade(task,task.sql);
      assert.ok(v.ok,task.id+' '+(v.err||v.msg||v.why));
      if(task.variant!=='case14')assert.ok(v.got.rows.length,task.id);
    }
  }
  t.diagnostic(ids.size+' Northline forms');
});

test('equivalent rows on a teaching slice alone cannot pass a method or unseen fixture check',()=>{
  const whole=Learning.businessById('northline.1.0b.export0.qualified');
  assert.equal(Engine.grade(whole,'SELECT * FROM Customer').why,'must');
  assert.ok(Engine.grade(whole,'SELECT c.* FROM Customer c').ok);
  const task=Learning.businessById('northline.1.0a.export3.field');
  const fixed="SELECT 'SEA' UNION ALL SELECT 'PDX'";
  assert.ok(Engine.judge(Engine.readTask(task,fixed),Engine.target(task)).ok);
  assert.equal(Engine.grade(task,fixed).why,'counterexample');
  assert.equal(Engine.grade({...task,checkSetup:''},task.sql).ok,false);
  assert.equal(Learning.businessById('northline.0.retired'),null);
  assert.ok(Learning.businessById('practice.7.partition-moving')?.sql.includes('ROWS BETWEEN'));
});
