'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const state = require('../../src/pilgrimage_state');
const campaign = require('../../src/pilgrimage_campaign');
const competition = require('../../src/pilgrimage_competition');
const expeditions = require('../../src/pilgrimage_expeditions');
const play = require('../../src/pilgrimage_play');
const calendar = require('../../src/world_calendar');
const engine = require('../../src/engine');
const rules = { campaign, competition, expeditions };

test('Quests shows commitments, never nearby offers, and confirms a restart before forgetting a job',()=>{
  const journal=require('../../src/interface/menu_journal');
  const active={taskId:'town.landing-stage',status:'active',action:'Report back',cancelNote:'Restart the job.'};
  const rows=[{taskId:'lesson.oats',action:'Oats',status:'available'},active,
    {taskId:'lesson.fishing',status:'complete',action:'Fishing'}];
  let review, cancelled;
  const menu=journal.create({available:()=>true,readTasks:()=>({rows}),readJournal:()=>[],route:r=>r,
    cancelReview:()=>review,reviewCancel:id=>{review=id;},cancelTask:id=>{cancelled=id;}});
  for(const pageId of ['journal','journal.active','journal.tasks']){
    assert.deepEqual(menu.view({pageId}).rows.map(r=>r.id),[active.taskId]);
    assert.deepEqual(menu.view({pageId,section:'completed'}).rows.map(r=>r.id),['lesson.fishing']);
    assert.equal(menu.view({pageId,section:'story'}).drawings[0].path,'');
  }
  const detail=menu.dispatch('journal.inspect',active.taskId,{pageId:'journal.tasks'});
  const act=action=>menu.dispatch('journal.'+action,active.taskId,detail);
  assert.equal(act('confirm').status,'rejected');
  act('cancel');
  assert.equal(menu.view(detail).title,'Cancel quest?');
  act('keep');
  assert.equal(cancelled,undefined);
  act('cancel');
  act('confirm');
  assert.equal(cancelled,active.taskId);
  active.status='complete';
  assert.equal(act('confirm').status,'rejected');
});

test('Restarting unpaid work clears its pin, preserves earned items and cannot reopen a paid job',()=>{
  const tasks=require('../../src/story/task_tracking'), towns=require('../../src/town_quests');
  const reid=require('../../src/learning/reid_lessons'), quest=towns.forTown(1);
  const id='town.'+quest.id, actor={trackedTask:id,er:{a:{},d:{}}}, context={towns,reid,errands:[]};
  assert.equal(tasks.cancel(actor,id,context),false);
  assert.ok(towns.advance(actor,quest,'accept'));
  assert.ok(towns.advance(actor,quest,'work','line'));
  assert.ok(tasks.cancel(actor,id,context));
  assert.equal(actor.trackedTask,false);
  assert.equal(towns.advance(actor,quest,'claim'),false);
  assert.ok(towns.advance(actor,quest,'accept'));
  assert.ok(towns.advance(actor,quest,'work','brace'));
  assert.ok(towns.advance(actor,quest,'claim'));
  assert.equal(tasks.cancel(actor,id,context),false);
  assert.equal(towns.advance(actor,quest,'accept'),false);
  assert.equal(towns.advance(actor,quest,'claim'),false);
  reid.select(actor,'fishing');
  reid.issueRod(actor);
  reid.accompany(actor,true);
  assert.ok(tasks.cancel(actor,'lesson.fishing',context));
  assert.equal(reid.state(actor).active,null);
  assert.equal(reid.state(actor).atPier,false);
  assert.equal(reid.issueRod(actor),false);
  const job={id:'home',acceptedOn:'today'};
  actor.er.a.home=job;
  context.errands=[job];
  assert.equal(tasks.cancel(actor,'errand.home.yesterday',context),false);
  assert.ok(tasks.cancel(actor,'errand.home.today',context));
  assert.equal(actor.er.a.home,undefined);
  assert.equal(tasks.cancel(actor,'errand.home.today',context),false);
});

function household() {
  const worlds = [0, 1, 2].map(index => ({
    main: 2, cur: 2,
    slots: Array.from({ length: 5 }, (_, slot) => ({
      uid: 'w' + index + 's' + slot, name: 'Reader ' + slot, met: {}, seen: {}, gold: 10, tut: 0
    }))
  }));
  return state.migrate({ v: 10, era: 1, rev: 0, world: 0, worlds }, rules);
}
function reload(account) {
  return state.migrate(JSON.parse(JSON.stringify(account)), rules);
}
function reader(player, isMain = true, region = 1) {
  return { characterId: player.uid, worldId: 0, name: player.name, isMain, region, place: 'monastery', quiet: true };
}

test('a real first lesson preserves a wrong answer on reload and pays only once on success', async () => {
  engine.init(await require('sql.js/dist/sql-asm.js')(), require('../../src/world'));
  let account = household();
  const ctx = reader(account.worlds[0].slots[2]);
  const turn = () => play.current(account.worlds[0].slots[2], account.worlds[0], ctx);
  function act(method, input) {
    const world = account.worlds[0], player = world.slots[2];
    return play.stage({ world, player, personal: player.pilgrimage, shared: world.pilgrimage },
      ctx, method, input, engine.grade);
  }
  assert.equal(act('open', 'M-06'), false);
  assert.ok(act('open', 'M-05').ok);
  const old = play.move(turn());
  assert.ok(act('advance', old).ok);
  assert.equal(act('advance', old), false);
  for (let i = 0; i < 12 && turn().kind !== 'lesson'; i++) {
    assert.ok(act('advance', play.move(turn())).ok);
  }
  assert.equal(turn().lessonId, 'L2-assigned');
  const answer = (action, value) => act('submitLesson', {
    id: turn().lessonId, revision: turn().revision, action, value, sql: value
  });
  assert.ok(answer('demonstrate').ok);
  assert.ok(answer('row', '104').ok);
  assert.ok(answer('heading', 'order_date').ok);
  const wrong = 'SELECT order_id FROM orders';
  assert.equal(answer('run', wrong).passed, false);
  account = reload(account);
  const player = account.worlds[0].slots[2];
  assert.equal(player.gold, 10);
  assert.equal(campaign.lesson(player.pilgrimage.campaign, ctx, turn().lessonId).draft, wrong);
  const correct = { id: turn().lessonId, revision: turn().revision, action: 'run', sql: 'SELECT order_date FROM orders' };
  assert.ok(act('submitLesson', correct).passed);
  assert.equal(act('submitLesson', correct), false);
  assert.equal(player.gold, 35);
  assert.ok(act('open', 'M-06').ok);
  const cursor = turn().cursor;
  account = reload(account);
  assert.equal(turn().cursor, cursor);
  assert.equal(account.worlds[0].slots[2].gold, 35);
  for(const id of ['M-06','M-07']){
    if(id==='M-07')assert.ok(act('open',id));
    while(turn() && turn().kind!=='lesson'){
      const beat=turn();
      assert.ok(act('advance',play.move(beat,{action:beat.action})));
    }
  }
  assert.equal(turn().lessonId,'L2-assist');
  assert.equal(act('advance',play.move(turn(),{action:'lesson'})),false);
  assert.match(answer('run',correct.sql).feedback,/Assist/);
  assert.ok(act('submitLesson',{id:'L2-assist',revision:turn().revision,action:'draft',sql:wrong,assisted:true}));
  account=reload(account);
  assert.equal(answer('run',wrong).passed,false);
  assert.ok(answer('run',correct.sql).passed);
  assert.equal(turn().action,'tip-block');
  assert.equal(act('advance',play.move(turn(),{action:'stop-block'})),false);
  assert.equal(account.worlds[0].slots[2].gold,35);
});

test('all eight Circle assignments match the worked data and offer plain lesson notes', async () => {
  const lessons = require('../../src/pilgrimage_campaign_lessons');
  const text = require('../../src/pilgrimage_campaign_text');
  const prompts = Object.values(text.lessons).flat().filter(([label]) => label === 'Try').map(([,ask]) => ask);
  engine.init(await require('sql.js/dist/sql-asm.js')(), require('../../src/world'));
  const results = [
    [["SO0715",10000,5],["SO0712",10000,8],["SO0702",10000,9]],
    [["2025-01"]],
    [["PDX",16],["SEA",19]],
    [["IT0013"],["IT0014"],["IT0015"],["IT0016"],["IT0017"],["IT0018"]],
    [["IT0013","Dual display bracket"],["IT0014","Office air filter"],["IT0015","Desktop document holder"],["IT0016","Portable label printer"],["IT0017","Replacement power adapter"],["IT0018","Wall display mount"]],
    [["PDX",8,24],["SEA",8,22]],
    [["PI0004",10000,1],["PI0001",10000,2],["PI0006",10000,3],["PI0024",10000,3],["PI0002",10000,5],["PI0018",10000,5],["PI0009",10000,7],["PI0016",10000,7],["PI0003",10000,9],["PI0010",10000,10],["PI0012",10000,11],["PI0020",10000,11],["PI0007",10000,13],["PI0011",10000,13],["PI0015",10000,13],["PI0019",10000,13],["PI0021",10000,17],["PI0014",10000,18],["PI0005",10000,19],["PI0013",10000,20],["PI0008",10000,21],["PI0017",10000,21],["PI0023",10000,21],["PI0022",10000,24]],
    [[1,"A",5,"closed"],[2,"A",1,"closed"],[3,"B",4,"new"],[4,"B",2,"new"]],
  ];
  for (const [index, expected] of results.entries()) {
    const id = 'L4-' + (index + 1);
    const lesson = lessons.view(id);
    const fallback = text.circles[index];
    assert.doesNotMatch(fallback.prompt, /^In this sample\b/i);
    assert.equal(prompts[index], lesson.prompt, id);
    assert.equal(fallback.prompt, lesson.prompt, id);
    assert.equal(fallback.example, lesson.example);
    assert.ok(lesson.teachers.length >= 3);
    const previous = {sql:'SELECT old_name FROM retired',step:0};
    assert.equal(lessons.view(id,previous).draft,'');
    const edit = lessons.submit(id,previous,{action:'draft',sql:lesson.example}).draft;
    const saved = campaign.normalize(JSON.parse(JSON.stringify({v:1,drafts:{[id]:edit}}))).drafts[id];
    assert.equal(lessons.view(id,saved).draft,lesson.example);
    assert.equal(saved.previousSql,previous.sql);
    assert.doesNotMatch(lesson.prompt, /`/);
    for (const teacher of lesson.teachers) {
      assert.ok(teacher.speaker && teacher.reason);
      assert.doesNotMatch(teacher.reason, /`/);
    }
    const submit = sql => lessons.submit(id, null, { action: 'run', sql }, engine.grade);
    const wrong = submit(index === 7
      ? "BEGIN; UPDATE orders_review SET units=units+2,status='closed'; COMMIT"
      : 'SELECT 1');
    assert.ok(wrong.ok && !wrong.passed && wrong.feedback);
    assert.doesNotMatch(wrong.feedback, /`/);
    if (id==='L4-3') {
      const outside='SELECT * FROM ('+lesson.example.replace('SUM(Quantity)','SUM(Quantity) AS units')
        .split(' HAVING')[0]+') WHERE units >= 3';
      const method=submit(outside);
      assert.deepEqual(method.rows,expected);
      assert.ok(!method.passed);
      assert.match(method.feedback,/HAVING/);
      assert.notEqual(method.feedback,wrong.feedback);
    }
    const answer = submit(lesson.example);
    assert.equal(answer.passed, true, id);
    assert.deepEqual(answer.rows, expected, id);
  }
});

test('all eight monasteries keep the recognized reader and four household visitors distinct', () => {
  const account = household(), world = account.worlds[0];
  const lead = world.slots[world.main];
  Object.assign(lead.pilgrimage.campaign, {
    owner: lead.uid, worldId: 0, completed:{'M-07':true}, privacy: 'sealed', incident: 'shown'
  });
  const saved = reload(account).worlds[0], shared = saved.pilgrimage.campaign;
  const actor = { name: 'Visiting teacher', resident: true, publicResult: true, privateTopic: true, authorizedRecipient: true };
  const personal = saved.slots[saved.main].pilgrimage.campaign;
  assert.equal(personal.accepted,true);
  assert.equal('privacy' in personal,false);
  for (let region = 1; region <= 8; region++) {
    const ctx = reader(lead, true, region);
    const recognized = campaign.town(personal, shared, ctx, actor);
    assert.equal(recognized.key, 'house:' + region);
    for (const player of saved.slots.filter(p => p.uid !== lead.uid)) {
      const visitor = reader(player, false, region), own = player.pilgrimage.campaign;
      const greeting = campaign.town(own, shared, visitor, actor);
      assert.equal(greeting.key, 'welcome:' + region);
      assert.ok(!greeting.line.text.includes(lead.name));
      assert.equal(campaign.town(personal, shared, visitor, actor), null);
      assert.equal(campaign.next(own, shared, visitor).objective, null);
      assert.equal(campaign.open(own, shared, visitor, 'M-05').ok, false);
      assert.equal(campaign.memory(personal, visitor), null);
      const reply = { actor, revision: own.revision, key: recognized.key };
      assert.equal(campaign.townAction(own, shared, visitor, reply).ok, false);
      const visit = campaign.townAction(own, shared, visitor, { ...reply, key: greeting.key, choice: 'tables' });
      assert.ok(visit.ok);
      assert.equal(visit.personal.owner, player.uid);
      assert.equal(personal.townSeen[greeting.key], undefined);
    }
  }
  // A private introduction requires a quiet conversation with its intended recipient.
  const recipient = { ...actor, name: 'Brother Iven' }, ctx = reader(lead);
  const first = campaign.townAction(personal, shared, ctx, { actor: recipient, revision: personal.revision, key: 'house:1' });
  assert.ok(first.ok);
  const meeting = (where, who) => campaign.town(first.personal, shared, where, who)?.key;
  assert.match(meeting(ctx, recipient), /^resident-brief:/);
  assert.notEqual(meeting({ ...ctx, quiet: false }, recipient), meeting(ctx, recipient));
  assert.notEqual(meeting(ctx, { ...recipient, authorizedRecipient: false }), meeting(ctx, recipient));
  assert.equal(meeting({ ...ctx, worldId: 1 }, recipient), undefined);
});

test('scheduled contests require the right owner and three wins per venue before qualification', () => {
  let account = household();
  const first = account.worlds[0].slots[2], ctx = reader(first);
  Object.assign(first.pilgrimage.campaign, { owner: first.uid, worldId: 0, heardOffer: true, accepted: true });
  const time = calendar.normalize();
  const entry = { region: 1, worldId: 0, entrantId: first.uid, main: true, openingLesson: true, accepted: true, calendar: time };
  const initial = first.pilgrimage.competition;
  assert.equal(competition.board(initial, entry).status, 'closed');
  time.elapsedMs = calendar.phaseStart(1, 'day');
  for (const [change, reason] of [[{ main: false }, 'support'], [{ openingLesson: false }, 'lesson'],
    [{ accepted: false }, 'lesson'], [{ region: 8 }, 'qualification']]) {
    assert.equal(competition.board(initial, { ...entry, ...change }).status, reason);
    assert.equal(competition.enter(initial, { ...entry, ...change }), false);
  }
  for (let region = 1; region <= 8; region++) {
    const world = account.worlds[0], player = world.slots[2], record = player.pilgrimage;
    const personal = record.competition, shared = world.pilgrimage.competition;
    const context = { ...entry, region };
    const eventName = region === 8 ? 'Grand Tournament' : 'tournament';
    const objective = campaign.next(record.campaign, world.pilgrimage.campaign, ctx).objective;
    assert.equal(objective.label, 'Next ' + eventName);
    assert.equal(objective.tournament, true);
    const board = competition.board(personal, context);
    const menu = require('../../src/menu_activity_dojo');
    const report = menu.meetingReport({board, field:true, venueName:competition.venueName});
    assert.equal(report.actions.find(a => a.id === 'dojo.enter').label, 'Enter the ' + eventName);
    assert.equal(report.actions.find(a => a.id === 'dojo.remind').label, 'Mark this ' + eventName + ' in Quests');
    assert.equal(menu.meetingReport({board, practice:true, venueName:competition.venueName}).title, board.venue + ' · Practice ring');
    assert.ok(competition.enter(personal, context));
    for (let round = 0; round < 3; round++) {
      assert.ok(competition.readyBell(personal, context));
      assert.equal(competition.ticket(personal, { ...context, entrantId: world.slots[0].uid }), null);
      const ticket = competition.ticket(personal, context);
      const settle = () => competition.settleDraft({ personal, shared, calendar: time }, ticket, 'win');
      const event = settle();
      assert.equal(settle(), null);
      assert.equal(event.kind, round < 2 ? 'bout' : region === 8 ? 'title' : 'mark');
      const award = campaign.award(record.campaign, world.pilgrimage.campaign, ctx, event);
      assert.equal(award.ok, round === 2);
      if (award.ok) {
        record.campaign = award.personal;
        assert.equal(campaign.award(record.campaign, award.shared, ctx, event).ok, false);
        if (region === 7) assert.match(competition.board(personal, context).dialogue.report, /Grand Tournament at Aldermoot/);
        assert.ok(competition.finishAward(personal, context));
      }
    }
    assert.equal(competition.nextVenue(personal), region === 8 ? null : region + 1);
    assert.equal(campaign.journal(record.campaign, ctx).entries.length, region);
    assert.deepEqual(campaign.journal(record.campaign, reader(world.slots[1], false)).entries, []);
    account = reload(account);
  }
  const broken = structuredClone(account);
  broken.worlds[0].slots[2].pilgrimage.competition.marks[1].day++;
  assert.equal(state.compatible(broken), false);
  assert.throws(() => reload(broken), /Incompatible account/);
});

test('five contributors share one tracing, with personal reading state and no unlocked destination', () => {
  const account = household(), world = account.worlds[0], shared = world.pilgrimage.expeditions;
  assert.equal(expeditions.pattern(shared), null);
  const activities = [['fishing', 'fish-bellwater-tench'], ['vision', 'dreamveil'],
    ['taming', 'courser'], ['smithing', 'fine-gear']];
  for (const [i, [kind, subject]] of activities.entries()) {
    const receipt = { kind, subject, author: world.slots[i] };
    assert.equal(expeditions.recordActivity(shared, { ...receipt, settled: false }).ok, false);
    assert.ok(expeditions.recordActivity(shared, { ...receipt, settled: true }).ok);
    assert.equal(expeditions.recordActivity(shared, { ...receipt, settled: true }).ok, false);
    assert.equal(expeditions.pattern(shared).notes.length, i + 1);
  }
  for (let region = 1; region <= 8; region++) {
    const result = { region, floor: 3, deepBoss: true, day: '1-1-2', author: world.slots[4] };
    assert.equal(expeditions.recordDeepDefeat(shared, { ...result, floor: 2 }).ok, false);
    assert.ok(expeditions.recordDeepDefeat(shared, result).ok);
    assert.equal(expeditions.recordDeepDefeat(shared, result).ok, false);
    assert.equal(expeditions.regionalReading(region, 3), null);
    assert.ok(expeditions.regionalReading(region, 3, { vaultOpened: true }).fullText);
  }
  assert.ok(expeditions.readLeaf(shared, world.slots[0].pilgrimage.expeditions, 1).ok);
  const sheet = expeditions.pattern(shared);
  assert.equal(sheet.notes.length, 12);
  assert.equal(shared.unlocked, false);
  // Saved artwork or a forged flag must never replace the earned strokes.
  shared.unlocked = true;
  shared.pattern = { drawing: { path: 'invalid' } };
  const loaded = reload(account), home = loaded.worlds[0], evidence = home.pilgrimage.expeditions;
  assert.equal(expeditions.pattern(loaded.worlds[1].pilgrimage.expeditions), null);
  assert.equal(expeditions.depthVisibility(evidence).enter, false);
  for (const [i, player] of home.slots.entries()) {
    const personal = player.pilgrimage.expeditions;
    assert.equal(expeditions.enterDepths(evidence, personal).ok, false);
    const ledger = expeditions.ledger(evidence, personal, player.uid);
    assert.equal(ledger.found.find(row => row.id === 1).read, i === 0);
    assert.ok(sheet.notes.some(note => note.includes(player.name)));
    const page = play.reading(player, home, reader(player, i === home.main)).find(row => row.id === 'field-tracing');
    assert.ok(page.drawings[0].path === sheet.drawing.path);
  }
});

test('noticeboard copies and original accounts have separate, readable wording after a reload', () => {
  const account = household(), world = account.worlds[0], shared = world.pilgrimage.expeditions;
  const [writer, visitor] = world.slots;
  const add = (source, author) => expeditions.recordSource(shared, { source, author });
  assert.equal(add('f05-copy', writer).ok, false);
  assert.ok(expeditions.recordActivity(shared, {
    kind: 'fishing', subject: 'fish-bellwater-tench', author: writer, settled: true
  }).ok);
  for (const source of ['f05', 'f07']) {
    assert.ok(add(source + '-copy', writer).ok);
    assert.equal(add(source + '-copy', visitor).ok, false);
    assert.ok(add(source, visitor).ok);
  }

  const loaded = reload(account).worlds[0], player = loaded.slots[1];
  const journal = play.reading(player, loaded, reader(player, false));
  for (const [id, copy, original] of [
    ['field-5', /tracing in the corner of a notice/, /Gus had chalk/],
    ['field-7', /copy of the order/, /old foundry order/]
  ]) {
    const pages = journal.filter(row => row.id === id);
    assert.equal(pages.length, 1);
    const [first, second] = pages[0].details.split('\n\n');
    assert.ok(first.startsWith(writer.name + '\n'));
    assert.match(first, copy);
    assert.doesNotMatch(first, original);
    assert.ok(second.startsWith(visitor.name + '\n'));
    assert.match(second, original);
    assert.doesNotMatch(second, copy);
  }
  assert.equal(expeditions.pattern(loaded.pilgrimage.expeditions).notes.length, 1);
});

test('only a displayed, reachable trophy can send a current player to a safe, matching approach', () => {
  const world = household().worlds[0], shared = world.pilgrimage.expeditions;
  const spot = { homeId: 'cottage', surfaceId: 'mantel', floor: 0 };
  const travel = {
    current: () => true, reachable: address => address.surfaceId === spot.surfaceId,
    safe: () => true, entrance: id => ({ id, region: 3, position: [12, 18] })
  };
  const go = overrides => expeditions.travelTrophy(shared, 3, { ...travel, ...overrides });
  for (const region of [3, 4]) {
    assert.ok(expeditions.recordDeepDefeat(shared, { author: world.slots[1], day: '1-1-2', region, floor: 3, deepBoss: true }).ok);
  }
  assert.equal(go().ok, false);
  assert.ok(expeditions.placeTrophy(shared, 3, spot, () => true).ok);
  assert.equal(expeditions.placeTrophy(shared, 4, spot, () => true).ok, false);
  for (const guard of [{ blocked: () => true }, { current: () => false }, { reachable: () => false },
    { safe: () => false }, { entrance: id => ({ ...travel.entrance(id), region: 4 }) }]) {
    assert.equal(go(guard).ok, false);
  }
  assert.deepEqual(go().arrival.position, [12, 18]);
  assert.ok(expeditions.packTrophy(shared, 3).ok);
  assert.equal(go().ok, false);
});

test('failed storage, switched slots and stale tickets cannot install any personal or shared changes', () => {
  const account = household(), world = account.worlds[0], actor = world.slots[2];
  const ticket = state.prepare(account, actor, 'journal-entry');
  const before = structuredClone(account);
  let bytes;
  const commit = write => state.commit({
    ticket, current: () => ({ account, actor: world.slots[world.cur] }), now: () => 500,
    project: player => structuredClone(player), write,
    stage({ player, shared }) {
      player.gold += 10;
      return expeditions.recordActivity(shared.expeditions, { author: player, kind: 'smithing', subject: 'fine-gear', settled: true });
    }
  });
  const persist = value => { bytes = value; };
  assert.equal(commit(() => { throw Error('quota'); }).reason, 'write');
  assert.deepEqual(account, before);
  world.cur = 4;
  assert.equal(commit(persist).reason, 'stale');
  assert.equal(bytes, undefined);
  world.cur = 2;
  assert.ok(commit(persist).ok);
  assert.equal(commit(persist).reason, 'stale');
  const stored = JSON.parse(bytes);
  assert.equal(stored.worlds[0].slots[2].gold, 20);
  assert.equal(stored.worlds[0].pilgrimage.expeditions.imprint.author.uid, actor.uid);
  assert.deepEqual(account, stored);
  for (const damage of [
    copy => { copy.worlds[0].slots[1] = copy.worlds[0].slots[2]; },
    copy => { copy.worlds[0].pilgrimage = copy.worlds[1].pilgrimage; },
    copy => { copy.worlds[0].slots[2].pilgrimage.campaign.owner = copy.worlds[0].slots[1].uid; }
  ]) {
    const copy = structuredClone(stored);
    damage(copy);
    assert.equal(state.compatible(copy), false);
  }
});

test('the first-day indicator follows saved directions and missing equipment after reload', () => {
  const day=require(sourcePath('first_day'));
  const main={path:'warrior',gd:4,gk:'gift',inv:[{id:'gift'}],firstDay:{stage:'equip'}};
  const context={pilgrimage:true};
  assert.equal(day.pending(main,null,context),true);
  main.firstDay.equipDirections=true;
  const actor=JSON.parse(JSON.stringify(main));
  assert.equal(day.pending(actor,null,context),false);
  actor.inv=[];
  assert.equal(day.conversation(actor,null,context).action,'storedGift');
  assert.equal(day.pending(main,null,context),false);
});
