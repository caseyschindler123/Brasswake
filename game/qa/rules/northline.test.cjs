'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const Learning=require('../../src/learning');
const Engine=require('../../src/engine');
const World=require('../../src/world');
const {company}=Learning;

test('the game shell cannot silently replace a lesson or tutorial function',()=>{
  const source=require('node:fs').readFileSync(require.resolve('../../src/game.js'),'utf8');
  const functions=new Set();
  for(const [,name] of source.matchAll(/^  (?:async )?function (\w+)\(/gm)){
    assert.ok(!functions.has(name),'Duplicate game shell function '+name);
    functions.add(name);
  }
  assert.ok(functions.size>0,'Expected the outer game shell');
});
let SQL;
before(async()=>{
  SQL=await require('sql.js/dist/sql-asm.js')();
  Engine.init(SQL,World);
});

test('every lesson has a separate prediction, explanation and changed example in reading order',()=>{
  const ids=Learning.CONCEPTS.map(c=>c.id);
  assert.deepEqual(Object.keys(Learning.notes).sort(),[...ids].sort());
  for(const c of Learning.CONCEPTS){
    const note=Learning.notes[c.id], list=Learning.readingList([c.id]);
    assert.equal(list.at(-1),c.id);
    assert.equal(list.length,new Set(list).size);
    for(const key of ['goal','syntax','predict','answer','next','difference','recap']){
      assert.ok(note[key]?.trim(),c.id+' missing '+key);
      assert.doesNotMatch(note[key],/\b(?:Brasswake|Odalys|Tamsin|gulls?|mana|stamina|gold|XP)\b/i);
    }
    assert.match(note.predict,/\?$/);
    assert.notEqual(note.goal,note.next);
    assert.notEqual(note.answer,note.difference);
    for(const prior of c.prerequisites)assert.ok(list.indexOf(prior)>=0 && list.indexOf(prior)<list.length-1);
    for(const key of list)assert.ok(Learning.CONCEPTS.find(x=>x.id===key).circle<=c.circle);
  }
  const before=(first,later)=>{
    const order=Learning.readingList([later]);
    assert.ok(order.includes(first)&&order.indexOf(first)<order.indexOf(later));
  };
  before('relation-alias','derived');
  before('boolean','self');
  before('correlated','exists');
  before('update','view');
  before('group','having');
  before('agg','sub');
  assert.deepEqual(Learning.practiceReading('sort',['select','sort','limit']),['limit']);
  assert.deepEqual(Learning.practiceReading('limit',['select','sort','limit']),[]);
  for(const c of Learning.CONCEPTS){
    for(const task of Learning.pool(c.circle).filter(t=>t.concepts.includes(c.id))){
      const steps=[...Learning.readingList([c.id]),...Learning.practiceReading(c.id,task.concepts)];
      assert.equal(new Set(steps).size,steps.length);
      assert.ok(task.concepts.every(t=>steps.includes(t)));
    }
  }
  const {circles}=require('../../src/pilgrimage_campaign_text');
  const {TOWN}=require('../../src/dojo');
  for(const [i,assignment] of circles.entries()){
    const task=Learning.businessById(assignment.taskId);
    assert.equal(assignment.town,TOWN[i]);
    assert.equal(task.r,i+1);
    for(const key of Learning.readingList(task.concepts)){
      assert.ok(Learning.CONCEPTS.find(c=>c.id===key).circle<=i+1,key+' premature in '+assignment.town);
    }
  }
});

test('guided and quick examples share real source, results and independent copies',()=>{
  for(const lesson of Learning.CONCEPTS){
    const id=lesson.id, steps=Learning.studySteps(id);
    assert.equal(steps[0],'source',id);
    assert.deepEqual(steps.slice(-5),['predict','answer','change','compare','finish'],id);
    for(const step of steps){
      const actor={v:1,steps:{[id]:step}};
      const restored=Learning.studyBookmarks(JSON.parse(JSON.stringify(actor)));
      assert.deepEqual(restored,actor,id);
      assert.notEqual(restored.steps,actor.steps);
    }
    const source=Learning.studyData(SQL,lesson,'source');
    assert.deepEqual(source.map(row=>row.name),lesson.tables,id);
    for(const part of ['original','change']){
      const tables=Learning.studyData(SQL,lesson,part);
      assert.equal(tables.length,id==='transaction'?2:1,id);
      assert.ok(tables.every(t=>t.columns.length&&t.values.length),id);
    }
    assert.deepEqual(Learning.studyData(SQL,lesson,'source'),source,id);
  }
  assert.ok(Learning.studySteps('join').length>Learning.studySteps('limit').length);
  assert.deepEqual(Learning.studyBookmarks({v:1,steps:{retired:'finish',count:'change',join:'condition',filter:'answer'}}),
    {v:1,steps:{filter:'answer'}});
  for(const old of [undefined,{},null,{v:0,steps:{join:'answer'}},{v:1,steps:{select:'retired'}}]){
    assert.deepEqual(Learning.studyBookmarks(old),{v:1,steps:{}});
  }
  let closed=false;
  const Broken={Database:class { run(){throw Error('bad teaching data');} close(){closed=true;} }};
  assert.throws(()=>Learning.studyData(Broken,Learning.CONCEPTS[0],'source'),/bad teaching data/);
  assert.ok(closed);
});

test('worked examples prove the stated contrasts on the actual teaching copies',()=>{
  const rows=(id,changed=false)=>{
    const c=Learning.CONCEPTS.find(c=>c.id===id),db=new SQL.Database();
    try{
      db.run(c.practiceSetup);
      const sql=changed?c.code.replace(c.change[1],c.change[2]):c.code;
      return db.exec(sql).concat(c.inspect?db.exec(c.inspect):[]).flatMap(table=>table.values);
    }finally{db.close();}
  };
  assert.deepEqual(rows('filter'),[['IT0018','Wall display mount']]);
  assert.equal(rows('filter',true).length,17);
  assert.equal(rows('select',true).find(([id])=>id===104)[1],850);
  assert.equal(rows('distinct').filter(([city])=>city==='Seattle').length,1);
  assert.equal(rows('distinct',true).filter(([city])=>city==='Seattle').length,9);
  assert.equal(rows('group').find(([city])=>city==='Austin')[1],8);
  assert.equal(rows('group',true).find(([city])=>city==='Austin')[1],123000);
  assert.equal(rows('join').filter(([item,vendor])=>['Adjustable monitor arm','Acoustic divider'].includes(item)&&vendor==='Summit Components').length,2);
  assert.ok(rows('sub').some(([item])=>item==='Acoustic divider'));
  assert.ok(!rows('sub').some(([item])=>item==='Adjustable monitor arm'));
  for(const changed of [false,true]){
    assert.equal(rows('rank',changed).find(([item])=>item==='Office air filter')[2],changed?3:4);
    assert.deepEqual(rows('transaction',changed),changed?[[7],[7]]:[[7],[5]]);
  }
});

function reportingFixture(){
  const open=new Set();
  let prepared=0,rows=1;
  class Database extends SQL.Database{
    constructor(bytes){super(bytes);open.add(this);}
    prepare(...args){prepared++;return super.prepare(...args);}
    close(){open.delete(this);return super.close();}
  }
  const catalog={tables:['fruit'],guide:{fruit:{id:1,row:'items',key:'id'}},
    setup:()=>'CREATE TABLE fruit(id INTEGER PRIMARY KEY);INSERT INTO fruit VALUES '+
      Array.from({length:rows},(_,i)=>'('+(i+1)+')').join(',')};
  const source=require('node:fs').readFileSync(require.resolve('../../src/engine.js'),'utf8');
  const engine=new Function('Learning','module',source+';return Engine')({company:catalog});
  function init(count){
    rows=count;
    engine.init({Database},{build:()=>new Database()});
  }
  return {engine,init,open,prepares:()=>prepared};
}

test('a reporting atlas reads immutable metadata once, and keeps practice and caller changes private',()=>{
  const {engine,init,prepares,open}=reportingFixture();
  init(1);
  const first=engine.atlas(),known=structuredClone(first);
  first[0].cols[0].name='changed';first[0].cols.pop();first[0].count=9;first.pop();
  const before=prepares();
  assert.deepEqual(engine.atlas(),known);
  assert.equal(prepares(),before);
  engine.runSandbox('DELETE FROM fruit');
  assert.equal(engine.runSandbox('SELECT COUNT(*) FROM fruit').rows[0][0],0);
  assert.equal(engine.peek('fruit').rows.length,1);
  engine.resetSandbox();
  assert.deepEqual(engine.atlas(),known);
  const readers=[...open];
  init(2);
  assert.equal(engine.atlas()[0].count,2);
  assert(readers.every(db=>!open.has(db)));
});

test('failed scratch setup releases its database and a live exercise stays open until closed',()=>{
  const {engine,init,open}=reportingFixture();
  init(1);
  const count=open.size;
  assert.throws(()=>engine.scratch('CREATE TABLE'));
  assert.equal(open.size,count);
  const session=engine.scratch('CREATE TABLE words(word TEXT)');
  assert.equal(open.size,count+1);
  assert.deepEqual(session.read('SELECT * FROM words').rows,[]);
  session.close();
  assert.equal(open.size,count);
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
