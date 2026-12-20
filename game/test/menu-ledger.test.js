
const test = require('node:test');
const assert = require('node:assert/strict');
const MenuLedger = require('../src/menu_ledger');
const Learning = require('../src/learning');
const Mastery = require('../src/sql_mastery');

const progress = { pageId: 'ledger.progress', actorId: 'active', worldId: 0 };
const circle = { ...progress, pageId: 'ledger.circle', params: { circle: 0 } };
const sandbox = { ...progress, section: 'sandbox' };

function fixture() {
  const world = { sqlMastery: Mastery.fresh() };
  const gate = { available: true, blockedSections: [] };
  const calls = [];
  const sessions = new Map();
  const host = {
    available: entry => entry.actorId === 'active' && !gate.blockedSections.includes(entry.section),
    readLedger: (_page, params) => params.section === 'sandbox' ? { editorOpen: gate.editorOpen } : undefined,
    readMastery: () => ({
      available: gate.available, reason: gate.reason, practiceReason: gate.practiceReason,
      title: Mastery.title(world),
      circles: Array.from({ length: 9 }, (_, number) => {
        const summary = Mastery.summary(world, number);
        return {
          ...summary, topic: 'Topic ' + number, improvement: Mastery.nextImprovement(world, number),
          concepts: Learning.CONCEPTS.filter(concept => concept.circle === number)
            .map(concept => ({ id: concept.id, title: concept.title, ready: !summary.missing.includes(concept.id) }))
        };
      })
    }),
    route: (intent, entry) => {
      calls.push({ intent, entry });
      return { status: 'ok' };
    },
    execute: (intent, entry) => {
      calls.push({ intent, entry });
      return { status: 'ok' };
    },
    workspace: kind => {
      if (!sessions.has(kind)) {
        const editor = { draft: '', selection: [], resultTop: 0 };
        sessions.set(kind, {
          id: kind + ':active:0',
          resume: slot => { slot.editor = editor; },
          suspend: () => calls.push({ suspended: editor })
        });
      }
      return sessions.get(kind);
    },
    guardWorkspace: (entry, exit) => ({ status: 'confirm', key: 'draft', reason: exit.operation + ' draft?' })
  };
  return { menu: MenuLedger.create(host), calls, world, gate };
}

test('Sandbox shortcuts run only the five declared read queries and mastery shows the earned date', () => {
  const { menu, calls, world, gate } = fixture();
  assert.deepEqual(menu.view(sandbox).actions.map(action => action.id), ['ledger.tables', 'ledger.sandboxEditor']);
  gate.editorOpen = false;
  const view = menu.view(sandbox);
  const examples = view.actions.filter(action=>action.id==='ledger.sandboxExample');
  assert.deepEqual(examples.map(action=>action.targetId),['my_skills','bestiary','my_bag','my_materials','recipes']);
  for (const example of examples) {
    assert.equal(menu.dispatch(example.id,example.targetId,sandbox).status,'ok');
    assert.equal(calls.pop().intent.ref,example.targetId);
  }
  assert.equal(menu.dispatch('ledger.sandboxExample','other',sandbox).status,'rejected');
  assert.equal(menu.dispatch('ledger.sandboxEditor',null,progress).status,'rejected');
  assert.equal(menu.dispatch('ledger.sandboxEditor',null,sandbox).status,'ok');
  assert.equal(calls.pop().intent.operation,'sandbox.editor');
  const earned = Date.UTC(2025,0,4,12);
  Object.assign(world.sqlMastery.circles[0],{attempts:10,masteredAt:earned});
  assert.ok(menu.view(circle).details.includes(new Date(earned).toLocaleDateString()));
});

test('on deck the Ledger previews the first spell without advertising blocked sections', () => {
  const {menu,gate}=fixture();
  gate.available=false;
  gate.blockedSections=['lessons','sandbox','exams'];
  const preview=menu.view(progress);
  assert.equal(preview.overviewOnly,true);
  assert.match(preview.summary,/Tamsin/);
  assert.match(preview.message,/return to the deck/);
  for(const section of gate.blockedSections)assert.equal(menu.dispatch('ledger.section',section,progress).status,'rejected');
  gate.blockedSections=[];
  assert.equal(menu.view(progress).overviewOnly,undefined);
  assert.equal(menu.dispatch('ledger.section','sandbox',progress).status,'ok');
});

test('fresh Ledger starts with real household mastery and distinct introductory work', () => {
  const { menu, world } = fixture();
  const data = menu.view(progress);
  assert.equal(data.section, 'progress');
  assert.equal(data.rows.length, 9);
  assert.equal(data.rows[0].label, 'Intro · Topic 0');
  assert.equal(data.rows[8].label, 'VIII · Topic 8');
  assert.ok(data.rows.every(row => row.count === 'New' && !row.label.includes('automatic')));
  const title = Mastery.title(world);
  const next = Mastery.nextImprovement(world, 0);
  assert.equal(data.subtitle, 'SQL mastery · ' + title.current + ' · 0/9 mastered');
  assert.equal(data.summary, 'Next: ' + title.next + ' with one qualifying answer. Guided lessons teach SQL. Independent answers count toward mastery.');
  assert.equal(data.listKind, 'progress');
  assert.match(data.rows[0].accessibleLabel, /Circle 0 · Topic 0 · 0% automatic · Unattempted/);
  assert.equal(data.dock.actions[0].label, 'Practice');
  assert.match(data.dock.actions[0].accessibleLabel, /^Practice · .+/);
  assert.equal(data.details, undefined);
  assert.equal(data.dock.actions.length, 1);
  const detail = menu.view(circle);
  assert.equal(detail.title, 'Circle 0 · Topic 0');
  assert.ok(detail.summary.includes(next.automaticPercent + '% automatic'));
  assert.match(detail.details, /Named columns: 0 of 2 tables/);
  assert.equal(detail.details.split('\n').length, 3);
  assert.equal(detail.workspaceLabel, 'Mastery calculations');
});

test('circle inspection and practice preserve the initiating identity', () => {
  const { menu, calls } = fixture();
  menu.dispatch('ledger.circle', 'circle-0', progress);
  const { intent } = calls.pop();
  assert.deepEqual(intent, { type: 'push', pageId: 'ledger.circle', params: { circle: 0 }, returnFocusId: 'circle-0' });
  const practice = menu.view(circle).dock.actions[0];
  assert.equal(menu.dispatch(practice.id, practice.targetId, circle).status, 'ok');
  assert.deepEqual(calls.pop(), { entry: circle, intent: {
    type: 'ledger.practice', circle: 0, conceptId: practice.targetId, returnFocusId: practice.targetId
  } });
  assert.equal(menu.dispatch(practice.id, practice.targetId, { ...circle, params: { circle: 8 } }).status, 'rejected');
});

test('locked and stale hosts prevent independent practice and disallowed sections', () => {
  const { menu, gate, calls } = fixture();
  const practice = menu.view(progress).dock.actions[0];
  gate.practiceReason = 'Independent practice is unavailable in this session.';
  assert.equal(menu.view(progress).dock.actions[0].enabled, false);
  assert.equal(menu.dispatch(practice.id, practice.targetId, progress).status, 'rejected');
  gate.available = false;
  gate.reason = 'Finish the cargo lesson first.';
  gate.blockedSections = ['sandbox'];
  assert.equal(menu.view(progress).message, gate.reason);
  assert.equal(menu.dispatch('ledger.section', 'sandbox', progress).status, 'rejected');
  assert.equal(menu.dispatch(practice.id, practice.targetId, { ...progress, actorId: 'old' }).status, 'rejected');
  assert.equal(calls.length, 0);
});

test('mid-rank progress shows actual automatic rate separately from accuracy and capped progress offers no next rank', () => {
  const { menu, world } = fixture();
  world.sqlMastery = Mastery.normalize({ v: 1, circles: [
    { attempts: 10, recent: [1, 1, 1, 1, 1, 1, 1, 1, 0, 0] }
  ] });
  const summary = Mastery.summary(world, 0);
  const overview = menu.view(progress);
  assert.equal(overview.rows[0].count, summary.automaticPercent + '%');
  assert.equal(overview.rows[1].count, 'New');
  assert.ok(overview.summary.includes(Mastery.title(world).next));
  assert.match(menu.view(circle).details, /Recent accuracy: 8 of 10 · 80%/);
  assert.ok(menu.view(circle).subtitle.includes(summary.automaticPercent + '% automatic'));
  assert.ok(menu.view(circle).subtitle.includes('+' + summary.bonusPercent + '% available bonus'));
  world.sqlMastery.circles.forEach(record => { record.masteredAt = 1700000000000; });
  const capped = menu.view(progress);
  assert.match(capped.summary, /Highest household title earned/);
  assert.ok(capped.rows.every(row => row.count === 'Mastered'));
  assert.equal(capped.actions.length, 0);
});

test('SQL destinations use section navigation and resume the same editor session after suspension', () => {
  const { menu, calls } = fixture();
  for (const section of ['lessons', 'sandbox', 'exams', 'progress']) {
    assert.equal(menu.dispatch('ledger.section', section, progress).status, 'ok');
    assert.deepEqual(calls.pop().intent, { type: 'section', section });
    assert.equal(menu.view({ ...progress, section }).section, section);
  }
  const original = {};
  const workspace = menu.view(sandbox).workspace;
  workspace.mount(original);
  Object.assign(original.editor, { draft: 'SELECT name FROM seedlings', selection: [7, 11, 'backward'], resultTop: 120 });
  assert.equal(menu.dispatch('ledger.tables', null, sandbox).status, 'rejected');
  assert.equal(calls.length, 0);
  assert.equal(menu.view({ ...progress, section: 'lessons' }).workspace, undefined);
  assert.equal(menu.view({ ...progress, section: 'exams' }).workspace, undefined);
  const resize = menu.view(sandbox).workspace;
  assert.equal(resize.id, workspace.id);
  workspace.dispose();
  assert.equal(calls.pop().suspended, original.editor);
  const resumed = {};
  resize.mount(resumed);
  assert.equal(resumed.editor, original.editor);
  assert.deepEqual(resumed.editor, { draft: 'SELECT name FROM seedlings', selection: [7, 11, 'backward'], resultTop: 120 });
  assert.equal(menu.pages[0].exitPolicy.guard(sandbox, { operation: 'close' }).status, 'confirm');
  assert.equal(menu.dispatch('ledger.tables', null, progress).status, 'rejected');
});

test('Progress does not start the Sandbox activity or show its tables action', () => {
  const mounted = [];
  const host = {
    available: () => true,
    readMastery: () => ({ available: true, title: { current: 'Novice', count: 0 }, circles: [] }),
    workspaceView: kind => { mounted.push(kind); return { id: kind }; }
  };
  const menu = MenuLedger.create(host);
  assert.equal(menu.view(progress).workspace, undefined);
  assert.deepEqual(menu.view(progress).actions, []);
  assert.deepEqual(mounted, []);
  assert.equal(menu.view(sandbox).workspace.id, 'sandbox');
  assert.deepEqual(mounted, ['sandbox']);
});

test('Ledger routes tables, lessons, drills and exams through current provider records', () => {
  const calls = [];
  const states = {
    'ledger.progress:lessons': { rows: [
      { id: 'select', label: 'Read columns', destination: 'ledger.lessons.reader' },
      { id: 'daily', label: 'Daily drills', destination: 'ledger.lessons.drillList' }
    ] },
    'ledger.progress:exams': { rows: [{ id: '800', label: 'Exam 800', destination: 'ledger.exams.areas' }] },
    'ledger.lessons.reader': { rows: [{ id: 'practice', label: 'Practice', destination: 'ledger.lessons.practice', recordId: 'select' }] },
    'ledger.lessons.drillList': { rows: [{ id: 'today', label: 'Today', destination: 'ledger.lessons.drill' }] },
    'ledger.exams.areas': { rows: [{ id: 'finance', label: 'Finance', destination: 'ledger.exams.practice' }] },
    'ledger.exams.practice': { actionLayout: 'choices', commands: [{ id: 'answer-a', label: 'A', operation: 'exam.answer', ref: { serial: 1, index: 0 } },
      { id: 'answer-b', label: 'B', operation: 'exam.answer', ref: { serial: 1, index: 1 } }] },
    'ledger.sandbox.tables': { rows: [{ id: 'my_bag', label: 'my_bag', destination: 'ledger.sandbox.table' }] },
    'ledger.sandbox.table': { details: 'Rows for the current character.' }
  };
  const host = {
    available: () => true,
    readLedger: (id, params) => states[id === 'ledger.progress' ? id + ':' + params.section : id],
    workspaceView: (kind, entry) => ({ id: kind + ':' + entry.params?.recordId }),
    route: intent => { calls.push(intent); return { status: 'ok' }; },
    execute: intent => { calls.push(intent); return { status: 'ok' }; }
  };
  const menu = MenuLedger.create(host);
  const open = (entry, index = 0) => {
    const row = menu.view(entry).rows[index];
    assert.equal(menu.dispatch(row.actionId, row.id, entry).status, 'ok');
    return calls.pop();
  };
  const lessons = { ...progress, section: 'lessons' };
  assert.equal(open(open(lessons)).params.recordId, 'select');
  assert.equal(open(open(lessons, 1)).pageId, 'ledger.lessons.drill');
  const exam = open(open({ ...progress, section: 'exams' }));
  assert.equal(menu.view(exam).workspace, undefined);
  const offered = menu.view(exam);
  const group = offered.singleSelect;
  const submit = offered.dock.actions[0];
  assert.equal(submit.enabled, false);
  assert.equal(menu.dispatch(submit.id, submit.targetId, exam).status, 'rejected');
  assert.equal(menu.dispatch('ledger.command', 'answer-a', exam).status, 'rejected');
  assert.equal(menu.dispatch(group.actionId, group.options[0].id, exam).status, 'ok');
  assert.equal(menu.dispatch(group.actionId, group.options[1].id, exam).status, 'ok');
  assert.deepEqual(calls, []);
  assert.equal(menu.view(exam).singleSelect.selected, group.options[1].id);
  assert.equal(menu.view(exam).dock.actions[0].enabled, true);
  assert.equal(menu.view({ ...exam, instanceId: 2 }).dock.actions[0].enabled, false);
  assert.equal(menu.dispatch(submit.id, submit.targetId, { ...exam, instanceId: 2 }).status, 'rejected');
  assert.equal(menu.dispatch(submit.id, submit.targetId, exam).status, 'ok');
  assert.equal(calls[0].operation, 'exam.answer');
  assert.deepEqual(calls.pop().ref, { serial: 1, index: 1 });
  const offers = states['ledger.exams.practice'].commands;
  offers[1].reason = 'Exam closed';
  assert.equal(menu.dispatch(submit.id, submit.targetId, exam).reason, 'Exam closed');
  offers.forEach(command => command.ref.serial++);
  assert.equal(menu.view(exam).dock.actions[0].enabled, false);
  assert.equal(menu.dispatch(group.actionId, group.options[0].id, exam).status, 'rejected');
  assert.equal(menu.dispatch(submit.id, submit.targetId, exam).status, 'rejected');

  const original = menu.view(sandbox).workspace;
  menu.dispatch('ledger.tables', null, sandbox);
  const tables = calls.pop();
  assert.equal(tables.pageId, 'ledger.sandbox.tables');
  const table = open(tables);
  assert.equal(menu.view(table).details, 'Rows for the current character.');
  assert.equal(menu.view(sandbox).workspace.id, original.id);
});

function liveLedgerFixture() {
  const { readFileSync } = require('node:fs');
  const { runInNewContext } = require('node:vm');
  const ExamMastery = require('../src/exam_mastery');
  const source = readFileSync(require.resolve('../src/game.js'), 'utf8');
  const start = source.indexOf('  function registeredLedgerBoard(');
  const end = source.indexOf('  function vLedger(', start);
  assert.ok(start >= 0 && end > start);
  const actor = { uid:'mara', path:'warrior', gold:5, stats:{ ok:4 }, seen:{} };
  const lesson = Learning.CONCEPTS.find(row=>row.id==='select');
  const account = { world:0, worlds:[{slots:[]}] };
  const day = '2026-12-15';
  const question = { id:'q1', exam:'800', area:'finance', difficulty:'easy', prompt:'Which ledger?',
    choices:['A','B'], correct:0, why:'A records the entry.' };
  const state = { failSave:false, active:null, town:true, introduced:new Set() };
  const context = {
    S:actor, A:account, ready:true, sceneUp:true, CE:{ r:1 }, structuredClone, F:null, DU:null, Q:null,
    openQ: question=>{state.question=question;}, makeTask:()=>({r:1,title:'Read orders'}),
    ExamMastery, ExamMB800:[question], ExamMB820:[], Scene:{ inHall:()=>true, region:()=>1, pos:()=>[2,2], ents:()=>[{kind:'board',x:2,y:2}] },
    liveService:()=>state.town, here:()=>1, tName:()=> 'Tallyport', dayKey:()=>day, staleDevice:()=>false, boatActive:()=>false,
    concept: key=>key===lesson.id?lesson:undefined, masteryNumerals:['0','I'], prerequisiteIds:()=>[],
    introduceConcepts: ids=>ids.forEach(id=>state.introduced.add(id)),
    learningState:()=>({}), Learning:{ ...Learning, ready:()=>false, missing:(_owner,ids)=>ids.filter(id=>!state.introduced.has(id)) },
    sqlCatalogRows:()=>[{circle:1,rows:[lesson]}], sqlConceptStatus:()=>'', currentMenuEntry:entry=>entry===state.active,
    BOUNTIES:[{id:'q',title:'Read orders'}], CIRCLE:['0','I'], tplOf:()=>({r:1}), tplSkills:()=>[], rusty:()=>false,
    rounds:()=>{ actor.rounds={day,tasks:[{tpl:'q',done:false}]}; },
    farmCommit: run => {
      const previous = structuredClone(actor);
      const result = run();
      if (state.failSave) {
        for (const key of Object.keys(actor)) if (!Object.hasOwn(previous,key)) delete actor[key];
        Object.assign(actor, previous);
        return 'Save failed.';
      }
      return result;
    },
    awardLedgerExamPrize:()=> 'Bandage', renderHud:()=>{},
    menuOk:()=>({status:'ok'}), menuRejected:reason=>({status:'rejected',reason})
  };
  runInNewContext(source.slice(start,end),context);
  function entry(pageId, recordId) {
    return (state.active={ pageId, actorId:actor.uid, worldId:0, params:{recordId} });
  }
  const read = frame=>context.registeredLedgerRecord(frame.pageId,frame.params,frame);
  const execute = (frame, command, hooks)=>context.registeredLedgerCommand({
    type:'ledger.command', operation:command.operation, ref:command.ref
  },frame,hooks);
  return { actor, account, state, entry, read, execute, question, day, context, source };
}

test('real Ledger records resolve lesson prerequisites and daily drill freshness without mutation on read', () => {
  const { actor,state,entry,read,execute,day } = liveLedgerFixture();
  const lesson=entry('ledger.lessons.reader','select');
  assert.equal(read(lesson).commands[0].operation,'lesson.learn');
  assert.equal(state.introduced.size,0);
  assert.equal(execute(lesson,read(lesson).commands[0]).status,'ok');
  assert.equal(read(lesson).commands.length,0);
  const list=entry('ledger.lessons.drillList','daily');
  assert.equal(read(list).rows.length,0);
  assert.equal(actor.rounds,undefined);
  assert.equal(execute(list,read(list).commands[0]).status,'ok');
  const drill=read(list).rows[0];
  assert.equal(drill.id,day+':0');
  const active=entry(drill.destination,drill.id);
  assert.equal(read(active).commands[0].operation,'drill.begin');
  actor.rounds.tasks[0].done=true;
  assert.equal(read(active).commands.length,0);
  assert.equal(read(entry('ledger.lessons.feedback',drill.id)).summary,'Drill complete');
  assert.equal(read(entry('ledger.lessons.drill','2026-12-14:0')),null);
});

test('real Ledger exam transaction rejects changed fees and duplicate answers', async () => {
  const { actor,account,state,entry,read,execute } = liveLedgerFixture();
  const exam=entry('ledger.exams.practice','800:finance');
  assert.equal(account.examMastery,undefined);
  const offer=read(exam).commands[0];
  assert.equal(offer.label,'Play free round');
  assert.equal((await execute(exam,{...offer,ref:{...offer.ref,fee:3}})).status,'rejected');
  assert.equal(actor.gold,5);
  state.failSave=true;
  assert.equal((await execute(exam,offer)).status,'rejected');
  assert.equal(account.examMastery,undefined);
  assert.equal(actor.examRound,undefined);
  assert.equal(actor.gold,5);
  state.failSave=false;
  assert.equal((await execute(exam,offer)).status,'ok');
  assert.equal(actor.gold,5);
  const attempt=read(exam).commands.find(choice=>choice.ref.index===0);
  assert.equal((await execute(exam,attempt)).status,'ok');
  assert.equal(account.examMastery.history.q1.tries,1);
  const gold=actor.gold;
  assert.equal((await execute(exam,attempt)).status,'rejected');
  assert.equal(actor.gold,gold);
  assert.match(read(entry('ledger.exams.feedback','q1')).details,/Correct answer · A/);
  assert.equal((await execute(exam,offer)).status,'rejected');
  state.town=false;
  assert.match(read(entry('ledger.exams.practice','800:finance')).commands[0].reason,/card room/);
});

test('a native Ledger drill requires a host handoff and defers focus until the editor closes', () => {
  const { state, entry, read, execute } = liveLedgerFixture();
  const list = entry('ledger.lessons.drillList','daily');
  execute(list,read(list).commands[0]);
  const drill = read(list).rows[0];
  const frame = entry(drill.destination,drill.id);
  const begin = read(frame).commands[0];
  assert.equal(execute(frame,begin).reason,'The SQL editor is unavailable.');
  assert.equal(state.question,undefined);

  const changed = execute(frame,begin,{openQuestion(run) {
    entry('ledger.progress');
    return run();
  }});
  assert.equal(changed.reason,'This Ledger page has changed.');
  assert.equal(state.question,undefined);

  const current = entry(drill.destination,drill.id);
  const result = execute(current,begin,{openQuestion(run) {
    assert.equal(state.question,undefined);
    return run();
  }});
  assert.equal(result.status,'ok');
  assert.equal(result.deferFocus,true);
  assert.equal(state.question.kind,'rounds');
  assert.equal(state.question.inst.done,false);
});

test('registered First SQL lesson renders the original orders table and three real query results', async () => {
  const { context, source, entry, read } = liveLedgerFixture();
  const Engine = require('../src/engine');
  const World = require('../src/world');
  const init = require('sql.js/dist/sql-asm.js');
  Engine.init(await init(), World);
  const FirstDay = require('../src/first_day');
  function element(tag) {
    return {
      tag, children:[], ownerDocument:doc,
      append(...nodes) { this.children.push(...nodes); },
      make(tagName) { const node=element(tagName); this.append(node); return node; },
      createCaption() { return this.make('caption'); },
      createTHead() { return this.make('thead'); },
      createTBody() { return this.make('tbody'); },
      insertRow() { return this.make('tr'); },
      insertCell() { return this.make('td'); },
      setAttribute() {}
    };
  }
  const doc = { createElement:element };
  Object.assign(context, { document:doc, Engine, FirstDay,
    MenuPlayerHost:{ retainActivity:root=>root },
    sheet(){throw Error('Registered reference must use its own workspace');}
  });
  const { runInNewContext } = require('node:vm');
  const start=source.indexOf('  function renderFirstSqlReference(');
  const end=source.indexOf('  function drawGuidedTechnique(',start);
  runInNewContext(source.slice(start,end),context);
  const root=entry('ledger.progress');
  root.params.section='lessons';
  const item=read(root).rows.find(row=>row.label==='First SQL lesson');
  assert.equal(item.destination,'ledger.lessons.intro');
  assert.ok(read(root).rows.some(row=>row.label==='Daily drills'));
  assert.ok(read(root).rows.some(row=>row.label==='SQL help'));
  const view=read(entry(item.destination,item.id));
  const workspace=view.createWorkspace();
  const tables=workspace.children.filter(node=>node.className==='tw').map(node=>node.children[0]);
  assert.equal(view.title,'Your first SQL queries');
  assert.match(workspace.children[1].textContent,/SELECT chooses columns/);
  assert.equal(tables.length,4);
  assert.equal(tables[0].children[2].children[0].children[0].textContent,101);
  assert.equal(tables[1].children[1].children[0].children[0].textContent,101);
  assert.deepEqual(workspace.children.filter(node=>node.tag==='pre').map(node=>node.textContent),
    [0,2,3].map(index=>FirstDay.tasks[index].sql));
});

test('registered Lessons retain dojo specialties and per-concept submission history', () => {
  const { context, entry, read } = liveLedgerFixture();
  context.ProfessionLearning=require('../src/profession_learning');
  context.activeLearningWorld=()=>({});
  const hub=entry('ledger.lessons.dojo','dojo');
  hub.params.regionId=1;
  const dojo=read(hub);
  assert.ok(dojo.commands.some(command=>command.operation==='lesson.dojo'));
  assert.ok(dojo.rows.some(row=>row.destination==='ledger.lessons.specialist'));
  const lesson=read(entry('ledger.lessons.reader','select'));
  assert.equal(lesson.rows.find(row=>row.id==='history').destination,'ledger.lessons.history');
  const history=read(entry('ledger.lessons.history','select'));
  assert.match(history.summary,/0 attempts · 0 correct/);
});

test('only short Dojo practice pickers use the conversation sheet', () => {
  const link = { label: 'Selection', destination: 'ledger.lessons.reader' };
  const commands = [
    { id: 'suggested', label: 'Begin lesson', operation: 'lesson.practice' },
    { id: 'mixed', label: 'Technique training', operation: 'lesson.dojo', reason: 'Visit the dojo to practice.' }
  ];
  let count = 4;
  const menu = MenuLedger.create({
    available: () => true,
    readLedger: () => ({ rows: Array.from({ length: count }, (_, id) => ({ ...link, id })), commands })
  });
  const view = pageId => menu.view({ ...progress, pageId });
  for (const page of ['ledger.lessons.dojo', 'ledger.lessons.specialist']) {
    const short = view(page);
    assert.equal(short.layout, 'sheet');
    assert.equal(short.surface, 'conversation');
    assert.equal(short.rows.length, 4);
    assert.equal(short.actions[0].label, 'Begin lesson');
    assert.equal(short.actions[1].enabled, false);
    assert.equal(short.actions[1].reason, 'Visit the dojo to practice.');
  }
  assert.equal(view('ledger.lessons.reader').layout, undefined);
  count += 1;
  const long = view('ledger.lessons.specialist');
  assert.equal(long.layout, undefined);
  assert.equal(long.rows.length, 5);
  assert.deepEqual(long.dock.actions.map(action => action.targetId), ['suggested', 'mixed']);
});

test('Character SQL skills are one Progress destination and keep household Circles intact', () => {
  const calls = [];
  const directory = 'ledger.progress.skills', detail = 'ledger.progress.skill';
  const menu = MenuLedger.create({
    available: () => true,
    readMastery: () => ({ available: true, title: {current: 'Untrained', count: 0}, circles: [] }),
    readLedger: (id, params) => id === directory ? {
      rows: [{ id: 'sql-select', label: 'Selection', count: '25.0', note: 'Rusty', destination: detail }]
    } : id === detail && params.recordId === 'sql-select' ? {
      title: 'Selection', summary: '25.0 · Rusty', details: 'SELECT, columns, aliases, DISTINCT'
    } : null,
    route: (intent, entry) => { calls.push({ intent, entry }); return { status: 'ok' }; }
  });
  const root = menu.view(progress);
  assert.match(root.subtitle, /SQL mastery/);
  assert.deepEqual(root.dock.actions.map(action => action.label), ['Character SQL skills']);
  assert.equal(menu.dispatch('ledger.skills', null, { ...progress, section: 'lessons' }).status, 'rejected');
  menu.dispatch('ledger.skills', null, progress);
  assert.deepEqual(calls.pop().intent, { type: 'push', pageId: directory });
  const catalogue = { ...progress, pageId: directory };
  assert.equal(menu.view(catalogue).rows[0].note, 'Rusty');
  menu.dispatch('open.' + detail, 'sql-select', catalogue);
  const { intent } = calls.pop();
  assert.deepEqual(intent.params, { recordId: 'sql-select' });
  assert.equal(menu.view({ ...catalogue, ...intent }).summary, '25.0 · Rusty');
  assert.equal(menu.dispatch('open.' + detail, 'deleted', catalogue).status, 'rejected');
});
