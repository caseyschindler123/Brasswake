const assert = require('node:assert/strict');
const {before, test} = require('node:test');
const SQL = require('sql.js/dist/sql-asm.js');
const Engine = require('../src/engine');
const Campaign = require('../src/pilgrimage_campaign');
const Text = require('../src/pilgrimage_campaign_text');
const Towns = require('../src/pilgrimage_campaign_towns');
const TownQuests = require('../src/town_quests');

before(async () => {
  const lib = await SQL();
  Engine.init(lib, {build: database => new database.Database()});
});

const start = (extra = {}, legacy) => ({
  personal: Campaign.normalize(null,legacy), shared: Campaign.normalizeWorld(),
  ctx: {worldId:0,characterId:'fixture-main',isMain:true,region:1,place:'practice',
    startingClass:'warrior',name:'Rowan',origin:'Sunspire',day:0,...extra}
});

test('physical rescue and identity replies hand over once and preserve the saved line on return', () => {
  for (const [shipPhase, cursor] of [['recognition','line:33'],['question','line:42'],['where','line:59']]) {
    const state = start({place:'ship',shipPhase},{prologue:{phase:shipPhase,named:true}});
    const {ctx} = state;
    set(state, Campaign.open(state.personal,state.shared,ctx,'M-01'));
    const first = Campaign.view(state.personal,state.shared,ctx);
    assert.equal(first.cursor,cursor);
    set(state, Campaign.advance(state.personal,state.shared,ctx,first));
    if (shipPhase==='where') {
      assert.equal(state.personal.completed['M-01'],true);
      continue;
    }
    const next = Campaign.view(state.personal,state.shared,ctx);
    assert.notEqual(next.cursor,cursor);
    const resumed = Campaign.normalize(JSON.parse(JSON.stringify(state.personal)));
    set(state, Campaign.open(resumed,state.shared,ctx,'M-01'));
    assert.equal(Campaign.view(state.personal,state.shared,ctx).cursor,next.cursor);
  }
});

function set(state,result) {
  assert.equal(result.ok,true,result.reason);
  state.personal = result.personal;
  state.shared = result.shared;
  return result;
}

function open(state,id) {
  set(state,Campaign.open(state.personal,state.shared,state.ctx,id));
  return Campaign.view(state.personal,state.shared,state.ctx);
}
function current(state) {
  return Campaign.view(state.personal,state.shared,state.ctx);
}
function advance(state,options) {
  const beat = current(state);
  assert.ok(beat);
  const next = {sceneId:beat.sceneId,cursor:beat.cursor,revision:beat.revision,...options};
  return set(state,Campaign.advance(state.personal,state.shared,state.ctx,next));
}
function finish(state, choices = {}) {
  for (let n=0;n<90;n++) {
    const beat = current(state);
    if (!beat || beat.kind === 'lesson') return beat;
    const option = choices[beat.cursor] || beat.choices?.[0]?.id;
    if (beat.kind === 'line' || beat.kind === 'letter') assert.ok(beat.text,beat.cursor);
    advance(state,option ? {choice:option} : {action:beat.action});
  }
  assert.fail('Scene did not settle');
}
function lesson(state,id,action,fields={}) {
  const model = Campaign.lesson(state.personal,state.ctx,id);
  assert.ok(model,id);
  return set(state,Campaign.submitLesson(state.personal,state.shared,state.ctx,
    {id,revision:model.revision,action,...fields},Engine.grade));
}
function assignedPass(state,sql='SELECT order_date FROM orders') {
  assert.equal(finish(state)?.lessonId,'L2-assigned');
  lesson(state,'L2-assigned','demonstrate');
  lesson(state,'L2-assigned','row',{value:104});
  lesson(state,'L2-assigned','heading',{value:'order_date'});
  return lesson(state,'L2-assigned','run',{sql});
}
function accept(state, consent='sealed') {
  open(state,'M-05');
  assert.equal(assignedPass(state).passed,true);
  open(state,'M-06');
  finish(state);
  open(state,'M-07');
  finish(state,{'choice:privacy':consent,'choice:invitation':'accept'});
}
function award(state,region) {
  return Campaign.award(state.personal,state.shared,state.ctx,{
    id:'result-' + region, kind:region === 8 ? 'title' : 'mark', region,
    day:region * 3 - 1, characterId:state.ctx.characterId
  });
}

test('all four arrivals visit native controls in sequence and run the deck form', () => {
  for (const startingClass of ['warrior','mage','thief','crafter']) {
    const state = start({startingClass,place:'ship'}, {prologue:{phase:'rescue'}});
    for (const id of ['M-01','M-02','M-03']) {
      open(state,id);
      finish(state);
      assert.ok(state.personal.completed[id],id);
    }
    open(state,'M-04');
    assert.equal(finish(state)?.lessonId,'L1');
    const wrong = lesson(state,'L1','run',{sql:'SELECT 101 FROM orders'});
    assert.equal(wrong.passed,false);
    assert.match(wrong.feedback,/same number/);
    const right = lesson(state,'L1','run',{sql:'SELECT order_id FROM orders ORDER BY order_id DESC'});
    assert.deepEqual(right.rows,[[104],[103],[102],[101]]);
    finish(state);
    state.ctx.place = 'pier';
    open(state,'landing');
    finish(state);
    state.ctx.place = 'practice';
    assert.equal(open(state,'M-05').cursor,'line:158');
  }
});

test('assigned lesson requires each input and saves ordinary feedback before an interruptible scene', () => {
  const state = start();
  open(state,'M-05');
  assert.equal(finish(state)?.kind,'lesson');
  assert.equal(Campaign.submitLesson(state.personal,state.shared,state.ctx,
    {id:'L2-assigned',revision:state.personal.revision,action:'run',sql:'SELECT order_date FROM orders'},Engine.grade).reason,'query-required');
  lesson(state,'L2-assigned','demonstrate');
  lesson(state,'L2-assigned','row',{value:101});
  assert.equal(Campaign.lesson(state.personal,state.ctx,'L2-assigned').step,1);
  lesson(state,'L2-assigned','row',{value:104});
  lesson(state,'L2-assigned','heading',{value:'order_id'});
  assert.equal(Campaign.lesson(state.personal,state.ctx,'L2-assigned').step,2);
  lesson(state,'L2-assigned','heading',{value:'order_date'});
  const wrong = lesson(state,'L2-assigned','run',{sql:'SELECT * FROM orders'});
  assert.equal(wrong.passed,false);
  assert.equal(Campaign.lesson(state.personal,state.ctx,'L2-assigned').draft,'SELECT * FROM orders');
  assert.equal(state.personal.incident,'');
  const passed = lesson(state,'L2-assigned','run',{sql:'SELECT order_date AS date FROM orders ORDER BY order_date'});
  assert.deepEqual(passed.effects,[{kind:'first-practice-passed'}]);
  assert.equal(state.personal.incident,'pending');
  assert.equal(Campaign.memory(state.personal,state.ctx),null);
  open(state,'M-06');
  advance(state);
  const atEvent = current(state);
  assert.equal(atEvent.kind,'performance');
  const before = JSON.stringify(state.personal);
  const committed = Campaign.advance(state.personal,state.shared,state.ctx,{...atEvent,action:atEvent.action});
  assert.equal(before,JSON.stringify(state.personal));
  assert.equal(committed.effects.length,1);
  set(state,committed);
  assert.equal(Campaign.advance(state.personal,state.shared,state.ctx,{...atEvent,action:atEvent.action}).reason,'stale');
  const after = current(state);
  assert.notEqual(after.cursor,atEvent.cursor);
  set(state,Campaign.close(state.personal,state.shared,state.ctx,after));
  state.personal = Campaign.normalize(JSON.parse(JSON.stringify(state.personal)));
  assert.equal(open(state,'M-06').cursor,after.cursor);
  finish(state);
  assert.ok(Campaign.memory(state.personal,state.ctx));
});

test('four supporting characters get their own monastery greetings in all eight regions',()=>{
  const main=start({name:'Marin',place:'monastery',quiet:true});
  Object.assign(main.personal,{owner:main.ctx.characterId,worldId:0,heardOffer:true,privacy:'named'});
  const resident={name:'Teacher',resident:true,publicResult:true,privateTopic:true,authorizedRecipient:true};
  for(let region=1;region<=8;region++){
    const visitor={...main.ctx,region};
    const greeting=Campaign.town(main.personal,main.shared,visitor,resident);
    assert.equal(greeting.key,'house:'+region);
    for(let i=1;i<=4;i++){
      const id='visitor-'+i;
      const other=start({...visitor,characterId:id,isMain:false,name:'Guest '+i});
      Object.assign(other.personal,{owner:id,worldId:0});
      const {personal,ctx}=other;
      assert.equal(Campaign.town(main.personal,main.shared,ctx,resident),null);
      const welcome=Campaign.town(personal,main.shared,ctx,resident);
      assert.equal(welcome.key,'welcome:'+region);
      assert.doesNotMatch(welcome.line.text,/Marin/);
      assert.equal(Campaign.next(personal,main.shared,ctx).objective,null);
      assert.equal(Campaign.journal(personal,ctx).entries.length,0);
      assert.equal(Campaign.townAction(personal,main.shared,ctx,{
        actor:resident,key:greeting.key,revision:personal.revision}).ok,false);
      assert.equal(Campaign.open(personal,main.shared,ctx,'M-05').ok,false);
    }
  }
});

test('supports and practices away from the assignment stay independent', () => {
  const main = start();
  assert.equal(lesson(main,'L2-basics','run',{sql:'SELECT order_date FROM orders'}).passed,true);
  assert.equal(main.personal.incident,'');
  const support = start({isMain:false,characterId:'support'});
  assert.equal(Campaign.open(support.personal,support.shared,support.ctx,'M-05').ok,false);
  for (const action of ['demonstrate','row','heading']) {
    lesson(support,'L2',action,{value:action === 'row' ? 104 : 'order_date'});
  }
  const passed = lesson(support,'L2','run',{sql:'SELECT order_date FROM orders'});
  assert.equal(passed.passed,true);
  assert.equal(support.personal.incident,'');
  assert.equal(lesson(support,'L3','run',{sql:'SELECT order_total FROM orders'}).passed,true);
  assert.deepEqual(Campaign.journal(support.personal,support.ctx).entries,[]);
});

test('physical inputs resume in order and a deferred invitation stays reachable', () => {
  const state = start();
  open(state,'M-05');
  assignedPass(state);
  open(state,'M-06');
  finish(state);
  open(state,'M-07');
  while (current(state)?.action !== 'tip-block') {
    const beat = current(state);
    assert.ok(beat);
    advance(state,beat.choices ? {choice:'sealed'} : {});
  }
  const wrong = Campaign.advance(state.personal,state.shared,state.ctx,{...current(state),action:'stop-block'});
  assert.equal(wrong.reason,'action-required');
  advance(state,{action:'tip-block'});
  const stop = current(state);
  set(state,Campaign.close(state.personal,state.shared,state.ctx,stop));
  assert.equal(open(state,'M-07').action,'stop-block');
  finish(state,{'choice:invitation':'defer'});
  assert.equal(state.personal.accepted,false);
  assert.equal(award(state,1).ok,false);
  open(state,'invitation');
  finish(state,{'choice:invitation':'accept'});
  assert.equal(state.personal.accepted,true);
  assert.equal(Campaign.next(state.personal,state.shared,state.ctx).objective.label,'Next meeting');
});
test('dated awards carry progress while private visits can be skipped or read separately', () => {
  const state = start();
  assert.equal(Campaign.journal(state.personal,state.ctx).entries.length,0);
  accept(state);
  assert.equal(award(state,2).reason,'ineligible-award');
  for (let region=1;region<=7;region++) {
    const result = award(state,region);
    assert.deepEqual(result.effects,[]);
    set(state,result);
  }
  const before = Campaign.journal(state.personal,state.ctx);
  assert.equal(before.nextMeeting.region,8);
  assert.equal(before.people.region,1);
  assert.equal(before.letter,null);
  assert.equal(before.entries.every(entry => !entry.read),true);
  assert.equal(before.entries[0].day,2);
  assert.equal(award(state,7).reason,'already-recorded');
  const result = award(state,8);
  assert.deepEqual(result.effects,[{kind:'campaign-title',eventId:'result-8'}]);
  set(state,result);
  assert.equal(Campaign.journal(state.personal,state.ctx).nextMeeting,null);
  assert.equal(Campaign.journal(state.personal,state.ctx).ending.id,'M-20');
  assert.equal(award(state,8).reason,'already-recorded');
  const ctx = state.ctx;
  set(state,Campaign.journalAction(state.personal,state.shared,ctx,{revision:state.personal.revision,action:'track-people'}));
  set(state,Campaign.journalAction(state.personal,state.shared,ctx,{revision:state.personal.revision,action:'track-meeting'}));
  set(state,Campaign.journalAction(state.personal,state.shared,ctx,{revision:state.personal.revision,action:'read',id:'M-09'}));
  assert.equal(Campaign.journal(state.personal,ctx).entries[0].read,true);
  assert.equal(state.personal.slips['M-09'].visited,false);
  assert.equal(state.personal.meetingTrack,true);
  assert.equal(state.personal.personalTrack,true);
  assert.equal(state.personal.letters['M-18'].opened,false);
});

test('apart from the intended reader, dates and personal records do not identify a visitor', () => {
  const state = start();
  accept(state,'sealed');
  for (let region=1;region<=2;region++) set(state,award(state,region));
  state.ctx = {...state.ctx,region:2,place:'raised-walk',actor:'Pell Rushing'};
  assert.equal(open(state,'M-10').kind,'page');
  advance(state,{action:'read-prior'});
  assert.equal(current(state).cursor,'choice:mark-reply');
  advance(state,{choice:'sealed'});
  assert.equal(current(state).kind,'letter');
  advance(state);
  assert.equal(state.personal.disclosures[2],undefined);
  assert.equal(state.personal.slips['M-10'].read,true);
  assert.equal(state.personal.slips['M-10'].visited,false);
  open(state,'M-10');
  advance(state,{choice:'tell'});
  advance(state);
  advance(state);
  assert.equal(state.personal.disclosures[2],true);
  assert.equal(state.personal.disclosures[3],undefined);
  finish(state);
  assert.equal(state.personal.slips['M-10'].visited,true);
  const other = {...state.ctx,characterId:'different-reader',isMain:false};
  assert.equal(Campaign.next(state.personal,state.shared,other).scenes.length,0);
  assert.equal(Campaign.journal(state.personal,other).entries.length,0);
  for (const worldId of [1,2]) {
    const otherWorld = {...state.ctx,worldId};
    assert.equal(Campaign.journal(state.personal,otherWorld).entries.length,0);
    assert.equal(Campaign.view(state.personal,state.shared,otherWorld),null);
  }
});

test('reply, confirmation and follow-up persist separately across both decision paths', () => {
  for (const branch of ['A','B']) {
    const state = start();
    accept(state);
    for (let region=1;region<=8;region++) set(state,award(state,region));
    state.ctx = {...state.ctx,region:8,place:'coliseum'};
    open(state,'M-18');
    finish(state,{'choice:letter-reply':'stool'});
    assert.equal(state.personal.letters['M-18'].received,false);
    state.ctx = {...state.ctx,region:1,place:'berth'};
    open(state,'M-20');
    finish(state);
    assert.equal(state.personal.letters['M-18'].received,true);
    open(state,'M-21');
    while (current(state)?.cursor !== 'choice:decision') {
      const beat = current(state);
      assert.ok(beat);
      const choice = beat.choices?.[0]?.id;
      advance(state,choice ? {choice} : {action:beat.action});
    }
    advance(state,{choice:branch});
    advance(state);
    assert.equal(current(state).kind,'confirmation');
    advance(state,{choice:'back'});
    assert.equal(current(state).cursor,'choice:decision');
    advance(state,{choice:'defer'});
    finish(state);
    assert.equal(state.personal.branch,'');
    assert.equal(state.shared.outcome,null);
    assert.equal(open(state,'M-21').cursor,'choice:decision');
    advance(state,{choice:branch});
    advance(state);
    advance(state,{choice:'commit'});
    assert.equal(state.personal.branch,branch);
    assert.equal(state.shared.outcome,null);
    const ending = branch === 'A' ? 'M-22' : 'M-23';
    assert.equal(Campaign.open(state.personal,state.shared,state.ctx,ending + '-return').ok,false);
    open(state,ending);
    finish(state);
    assert.equal(state.shared.outcome.branch,branch);
    assert.equal(state.shared.revision,1);
    open(state,ending + '-return');
    finish(state);
    state.ctx.place = 'practice';
    open(state,'M-24');
    finish(state);
    assert.equal(Campaign.journal(state.personal,state.ctx).ending,null);
    assert.ok(Campaign.journal(state.personal,state.ctx).outcome);
  }
});
test('all circles grade fresh copies, and an interrupted draft remains with its learner', () => {
  const state = start({isMain:false});
  for (const [i,circle] of Text.circles.entries()) {
    const id = 'L4-' + (i + 1);
    const model = Campaign.lesson(state.personal,state.ctx,id);
    assert.ok(model.teachers.length >= 3);
    assert.equal(!!model.reference.boarding,i >= 3);
    lesson(state,id,'draft',{sql:circle.example});
    const loaded = Campaign.normalize(JSON.parse(JSON.stringify(state.personal)));
    assert.equal(Campaign.lesson(loaded,state.ctx,id).draft,circle.example);
    const outcome = lesson(state,id,'run',{sql:circle.example});
    assert.equal(outcome.passed,true);
    assert.equal(Campaign.lesson(state.personal,state.ctx,id).passed,true);
    lesson(state,id,'restart');
    assert.equal(Campaign.lesson(state.personal,state.ctx,id).draft,'');
  }
  const dml = 'UPDATE boarding SET berth = \'Stern\' WHERE berth = \'Bow\'';
  const wrong = lesson(state,'L4-8','run',{sql:dml});
  assert.equal(wrong.passed,false);
  const right = lesson(state,'L4-8','run',{sql:Text.circles[7].example});
  assert.equal(right.passed,true);
  assert.deepEqual(Campaign.lesson(state.personal,state.ctx,'L4-8').reference.boarding.rows,[[101,'Bow'],[103,'Stern'],[104,'Bow']]);
});

test('legacy receipts and drafts migrate once while prior accomplishments stay independent', () => {
  const legacy = {
    prologue:{phase:'done'}, gold:125, dj:{1:{champ:1}}, seen:{
      'intro.practice':1,
      'intro.cargo':1,
      'intro.dummyRound':0,
      'intro.dummyDraft':'SELECT order_date FROM orders'
    }
  };
  const original = JSON.stringify(legacy);
  const state = start({},legacy);
  assert.equal(state.personal.firstPractice,true);
  assert.equal(state.personal.deckPassed,true);
  assert.equal(state.personal.arrival,'shore');
  assert.equal(state.personal.drafts['L2-assigned'].sql,legacy.seen['intro.dummyDraft']);
  assert.equal(Campaign.next(state.personal,state.shared,state.ctx).marks,0);
  open(state,'M-05');
  const result = assignedPass(state);
  assert.equal(result.passed,true);
  assert.deepEqual(result.effects,[]);
  const loaded = JSON.parse(JSON.stringify(state.personal));
  assert.deepEqual(Campaign.normalize(loaded,legacy),loaded);
  assert.equal(JSON.stringify(legacy),original);
  const interrupted = Campaign.normalize(null,{prologue:{phase:'kit',named:true,tools:['map']}});
  assert.equal(interrupted.scenes['M-03'].cursor,'action:99');
  assert.equal(interrupted.completed['M-02'],true);
});

test('live town contacts derive both job routes and retries from actual job state', () => {
  for (let region=1;region<=8;region++) {
    const actor = {townQuests:{}};
    const quest = TownQuests.forTown(region);
    const ctx = {region,place:'guildhall'};
    const npc = index => ({kind:'npc',i:index,r:region,name:'Contact'});
    const options = {workRequested:true};
    const giver = Towns.fromEntity(npc(quest.giver),ctx,actor,TownQuests,options);
    assert.equal(giver.job.phase,'available');
    assert.equal(TownQuests.advance(actor,quest,'accept'),true);
    const worker = Towns.fromEntity(npc(quest.worker),ctx,actor,TownQuests,options);
    assert.equal(worker.job.phase,'accepted');
    assert.deepEqual(Towns.jobCopy(region,'accepted',null,true).choices.map(c=>c.id),quest.paths.map(p=>p.id));
    for (const path of quest.paths) {
      const fail = Towns.jobCopy(region,'failed',path.id,true);
      const worked = Towns.jobCopy(region,'succeeded',path.id,true);
      const claim = Towns.jobCopy(region,'worked',path.id,false);
      assert.notEqual(fail.line.text,worked.line.text);
      assert.equal(worked.line.speaker,fail.line.speaker);
      assert.notEqual(claim.line.speaker,worked.line.speaker);
    }
    assert.equal(TownQuests.advance(actor,quest,'retry'),true);
    assert.equal(Towns.fromEntity(npc(quest.worker),ctx,actor,TownQuests,options).job.phase,'retry');
    assert.equal(TownQuests.advance(actor,quest,'work',quest.paths[1].id),true);
    assert.equal(Towns.fromEntity(npc(quest.giver),ctx,actor,TownQuests,options).job.path,quest.paths[1].id);
    assert.equal(TownQuests.advance(actor,quest,'claim'),true);
    assert.equal(TownQuests.advance(actor,quest,'claim'),false);
  }
});

test('town greetings require the relevant introduction, actual witnesses or local conditions', () => {
  const state = start();
  accept(state,'named');
  state.ctx = {...state.ctx,region:2,place:'monastery',quiet:true};
  const resident = {name:'Sister Calloway',resident:true,privateTopic:true};
  const first = Campaign.town(state.personal,state.shared,state.ctx,resident);
  assert.match(first.line.text,/Rowan/);
  set(state,Campaign.townAction(state.personal,state.shared,state.ctx,{actor:resident,key:first.key,revision:state.personal.revision}));
  const paired = {...resident,presentActors:['Hob Sedge']};
  assert.equal(Campaign.town(state.personal,state.shared,state.ctx,paired).key,'V-02A');
  const authorized = {...paired,authorizedRecipient:true};
  assert.match(Campaign.town(state.personal,state.shared,state.ctx,authorized).key,/resident-brief/);
  const novice = start({isMain:false,characterId:'support',region:2,place:'monastery',quiet:true});
  const independent = Campaign.town(novice.personal,novice.shared,novice.ctx,authorized);
  assert.equal(independent.key,'V-02A');
  assert.doesNotMatch(independent.line.text,/Rowan/);
  state.ctx = {...state.ctx,region:7,place:'street'};
  const snow = Campaign.town(state.personal,state.shared,{...state.ctx,weather:'snow'},{name:'Ivo Strand'});
  const dry = Campaign.town(state.personal,state.shared,{...state.ctx,weather:'clear'},{name:'Ivo Strand'});
  assert.notEqual(snow.line.text,dry.line.text);
  state.ctx = {...state.ctx,region:8};
  const witness = {name:'Scrivener Hale Quarto',witnessedTitle:true};
  const stranger = Campaign.town(state.personal,state.shared,state.ctx,{name:witness.name});
  const report = Campaign.town(state.personal,state.shared,state.ctx,witness);
  assert.notEqual(report.line.text,stranger.line.text);
});
test('a newly created guide and a historical reading never settle a payment or a visit', () => {
  const state = start({}, {firstDay:{stage:'dojo',gulls:0},seen:{}});
  assert.equal(state.personal.firstPractice,false);
  accept(state,'named');
  assert.equal(state.personal.firstPractice,true);
  set(state,award(state,1));
  assert.equal(Campaign.historical(state.personal,state.ctx,'M-09'),null);
  set(state,Campaign.journalAction(state.personal,state.shared,state.ctx,{
    revision:state.personal.revision,action:'read',id:'M-09'
  }));
  const saved = JSON.stringify(state.personal);
  const entry = Campaign.historical(state.personal,state.ctx,'M-09');
  assert.ok(entry.beats.length);
  assert.equal(state.personal.slips['M-09'].visited,false);
  assert.equal(JSON.stringify(state.personal),saved);
});

test('optional practice and shore guidance follow current bag and activity state', () => {
  const state = start();
  assert.equal(Campaign.guidance(state.personal,state.ctx,{stage:'offer'}),null);
  accept(state);
  const offer = Campaign.guidance(state.personal,state.ctx,{stage:'offer'});
  assert.deepEqual(offer.choices.map(choice=>choice.id),['begin','defer']);
  const missing = Campaign.guidance(state.personal,state.ctx,{stage:'equip',weapon:'the new blade',inBag:false});
  const held = Campaign.guidance(state.personal,state.ctx,{stage:'equip',weapon:'the new blade',inBag:true});
  assert.equal(missing.choices.some(choice=>choice.id === 'bag'),false);
  assert.equal(held.choices.some(choice=>choice.id === 'bag'),true);
  const activity = Campaign.guidance(state.personal,state.ctx,{stage:'reid',activities:['gardening']});
  assert.deepEqual(activity.activities,['gardening']);
});
