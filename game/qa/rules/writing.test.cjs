'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const campaign = require('../../src/pilgrimage_campaign');
const lessons = require('../../src/pilgrimage_campaign_lessons');
const prologue = require(sourcePath('prologue'));
const copy = require('../../src/pilgrimage_campaign_text');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, '../..', name), 'utf8');

function crossing(startingClass, origin = 'Sunspire') {
  const ctx = { characterId:'reader', worldId:0, isMain:true, name:'Mira',
    startingClass, origin, shipPhase:'recognition', region:1, place:'ship' };
  let p = campaign.normalize(null, {prologue:{phase:'recognition',named:true}});
  let w = campaign.normalizeWorld();
  const view = () => campaign.view(p,w,ctx);
  function save(result) {
    assert.equal(result.ok,true, result.reason);
    p = JSON.parse(JSON.stringify(result.personal));
    w = result.shared;
  }
  function scene(id, choose = {}) {
    save(campaign.open(p,w,ctx,id));
    const lines = [];
    while (p.active) {
      const beat = view();
      assert.ok(beat && lines.length < 100, id);
      lines.push(beat);
      if (beat.kind === 'lesson') break;
      const input = {sceneId:id, revision:beat.revision, cursor:beat.cursor,
        action:beat.action, choice:choose[beat.id] || beat.choices?.[0].id};
      save(campaign.advance(p,w,ctx,input));
      assert.equal(campaign.advance(p,w,ctx,input).ok,false);
    }
    return lines;
  }
  function submit(action,value) {
    // Only the route is under test here. SQL grading is exercised with the engine in pilgrimage.test.cjs.
    const grade = (task,sql) => ({ok:task.sql===sql});
    const result = campaign.submitLesson(p,w,ctx,{id:view().lessonId,revision:p.revision,action,value,sql:value},grade);
    save(result);
    return result;
  }
  return {scene,ctx,view,submit,status:()=>p};
}

test('the rescue explains the crossing before asking about it on all four class routes', () => {
  const native = prologue.fresh();
  assert.match(prologue.beat(native).text,/rope/);
  for (const [job,recognition,memory] of [
    ['warrior',/duel/,/wrist guard/], ['mage',/fire/,/lamp/],
    ['thief',/lock/,/key/], ['crafter',/sword/,/chisel/]
  ]) {
    const {scene} = crossing(job);
    const first = scene('M-01');
    assert.match(first[0].text,/glass in Tallyport/);
    assert.match(first[1].text,recognition);
    const yesterday = first.findIndex(b=>b.speaker==='You' && b.text.includes('Sunspire yesterday'));
    assert.ok(yesterday > 1);
    assert.match(first[yesterday+1].text,/weeks/);
    assert.match(first[yesterday+2].text,memory);
    const deck = scene('M-02');
    const question = deck.findIndex(b=>b.text?.includes('Who’s Edda'));
    assert.ok(question>0);
    assert.match(deck[question-1].text,/Edda.*inside/);
    assert.match(deck[question+1].text,/aunt/);
    assert.deepEqual(scene('M-03').filter(b=>b.action).map(b=>b.action),['map','bag','character','ledger']);
    const rope = scene('M-04');
    const read = rope.find(b=>b.cursor==='line:deck-16');
    assert.equal(read.reference.orders.rows[0][0],101);
    assert.equal(read.reference.orders.columns[0],'order_id');
    assert.equal(rope.find(b=>b.cursor==='line:deck-20').sql,'SELECT order_id FROM orders');
    assert.equal(rope.at(-1).lessonId,'L1');
    assert.equal(rope.filter(b=>b.action==='cleat').length,1);
  }
  for (const [origin,trade] of [['Sylvanreach','cloth'],['Dwarrowdeep','iron']]) {
    const first = crossing('mage',origin).scene('M-01');
    assert.ok(first[0].text.includes(trade));
    assert.ok(first.some(b=>b.text.includes(origin+' yesterday')));
    assert.ok(first.every(b=>!b.text.includes('Sunspire')));
  }
});

test('the teacher uses the visible orders and gives a specific correction for each answer', () => {
  const lesson = lessons.view('L2-assigned',null,false);
  assert.match(lesson.narration.join(' '),/Each row represents one order/);
  assert.match(lesson.narration[0],/A query is/);
  assert.doesNotMatch(lessons.view('L2-assigned',null,true).narration.join(' '),/A query is/);
  const tryIt = (draft,action,value) => lessons.submit('L2-assigned',draft,{action,value});
  const demo = tryIt(null,'demonstrate');
  assert.deepEqual(demo.rows,lesson.rows.map(([id])=>[id]));
  const wrong = tryIt(demo.draft,'row','101');
  assert.equal(wrong.draft.step,1);
  assert.match(wrong.feedback,/order_total/);
  const right = tryIt(wrong.draft,'row','104');
  assert.match(right.feedback,/104.*850/);
  assert.equal(tryIt(right.draft,'heading','order_id').draft.step,2);
  assert.equal(tryIt(right.draft,'heading','order_date').draft.step,3);
});

test('the writing rules agree and every individually cast speaker has a brief', () => {
  assert.equal(read('STYLE.md'),read('docs/04_WRITING_STYLE.md'));
  const book=read('docs/CHARACTER_PERSONALITIES.md');
  const cast=require('../../src/character_roster');
  const names=new Set(Object.entries(cast).filter(([id])=>id.startsWith('person/')).map(([,row])=>row[0]));
  for (const group of [copy.main,copy.returns,copy.voices]) {
    for (const [who] of Object.values(group).flat()) {
      if (/^(Brother|Sister|Bosun) /.test(who)) names.add(who);
    }
  }
  const travelers=require('../../src/field_travelers');
  for (let region=1;region<=8;region++) {
    for (const {name} of travelers.residents(region)) names.add(name);
  }
  for (const name of names) assert.ok(book.includes('| '+name+' |'),name);
  const reid=read('src/game.js').split('const reidWelcome =')[1].split('function reidTarget')[0];
  assert.match(reid,/seeds get heavy/);
  assert.doesNotMatch(reid,/chanterelle by the fence|rip some lip|sun happening|not in the fun fishing way/i);
});

test('the first successful lessons lead through both privacy choices and a resumable invitation', () => {
  for (const privacy of ['named','sealed']) {
    const run = crossing('mage');
    for (const id of ['M-01','M-02','M-03','M-04']) run.scene(id);
    const {submit,scene,ctx,view,status} = run;
    assert.equal(view().lessonId,'L1');
    assert.equal(submit('run','SELECT 101 FROM orders').passed,false);
    assert.equal(view().cursor,'action:121');
    assert.equal(submit('run','SELECT order_id FROM orders').passed,true);
    assert.equal(view().cursor,'line:123');
    assert.equal(scene('M-04').at(-1).action,'land');
    ctx.place='pier';
    const together=privacy==='named';
    const pier=scene('landing',{'choice:149':'reply-2','choice:walk':together?'together':'alone'});
    const consent=pier.find(beat=>beat.id==='line:147');
    assert.match(consent.text,/Was that all right/);
    assert.deepEqual(consent.responses.map(reply=>reply.label),['Of course. Thanks for arranging it.','Yes. Did she say when I could come?']);
    assert.deepEqual(pier.find(beat=>beat.id==='choice:walk').responses.map(reply=>reply.label),
      ['Show me around','I’ll meet her there']);
    assert.match(pier.at(-1).text,together?/start at the pier/:/School Lane/);
    ctx.place='practice';
    const intro=scene('M-05');
    assert.match(intro[0].text,/Mira/);
    assert.equal(view().lessonId,'L2-assigned');
    submit('demonstrate');
    submit('row','104');
    submit('heading','order_date');
    assert.equal(submit('run','SELECT order_date FROM orders').passed,true);
    const incident=scene('M-06',{'choice:212':'reply-3'});
    assert.equal(incident.filter(b=>b.action==='incident').length,1);
    assert.ok(incident.some(b=>b.text?.includes('water') && b.speaker==='Odalys Brine'));
    const offer=scene('M-07',{'choice:privacy':privacy,'choice:invitation':'defer'});
    assert.equal(status().privacy,privacy);
    const question=offer.findIndex(b=>b.id==='line:285');
    assert.ok(question>0);
    assert.equal(offer[question-1].id,'line:reply-privacy-'+privacy);
    assert.equal(offer[question+1].id,'line:286');
    assert.match(offer[question].text,/teach me/);
    assert.match(offer[question+1].text,/Circle/);
    assert.deepEqual(offer.filter(b=>b.action).map(b=>b.action),['tip-block','stop-block']);
    assert.equal(status().accepted,false);
    ctx.meeting = require('../../src/pilgrimage_competition').meeting({elapsedMs:0});
    const returned=scene('invitation',{'choice:invitation':'accept'});
    assert.match(returned[0].text,/next tournament is on Spring day 2, year 1/);
    assert.match(returned.at(-1).text,/tournament on Spring day 2, year 1/);
    assert.equal(status().accepted,true);
    assert.equal(status().incident,'shown');
  }
});

test('Reid notices the fish you landed and responds once for each catch', () => {
  const reid=require(sourcePath('reid_lessons'));
  const actor={};
  reid.accompany(actor,true);
  let sequence=0;
  for (const [species,detail] of [
    ['harbor-sprat',/sprat/],['dock-perch',/dock perch/],['sand-goby',/goby/],
    ['common-dab',/both eyes/],['sea-bass',/sea bass/],['brass-scaled-wrasse',/brass-scaled wrasse/]
  ]) {
    const receipt={fid:'f1-pier',destination:{access:'shore'},at:500,castId:species,
      sequence:++sequence,species:'fish-'+species};
    assert.equal(reid.reactToLanding(actor,receipt,599,100),null);
    const lines=reid.reactToLanding(actor,receipt,600,100);
    assert.match(lines.join(' '),detail);
    if(sequence===1)assert.equal(lines[0],'WHOA! He absolutely GORKED it!!');
    else assert.doesNotMatch(lines.join(' '),/GORKED/);
    assert.doesNotMatch(lines.join(' '),/DUDE|first lesson/i);
    assert.equal(reid.reactToLanding(actor,receipt,601,100),null);
  }
});

test('the first lessons distinguish a missing table from a missing column', () => {
  for (const id of ['L1','L2-assigned']) {
    const retry = err => lessons.submit(id,{step:3},{action:'run',sql:'SELECT id FROM sales'},()=>({err})).feedback;
    const table = retry('No such table: sales.');
    assert.match(table,/orders.*FROM/);
    assert.match(table,/No such table: sales/);
    assert.doesNotMatch(table,/column|101/);
    const column = retry('No such column: id.');
    assert.match(column,/column/);
    assert.match(column,/No such column: id/);
    assert.equal(retry('Incomplete input.'),'Incomplete input.');
  }
});

test('only marked dialogue can advance by reading across the shared conversation panels',()=>{
  const dialogue=require(sourcePath('menu_dialogue'));
  const pages=dialogue.create({bind:(_,pages)=>pages,services:()=>[]});
  const options=[{t:'I’ve never seen it before in my life.',a:'cargostep',scripted:true}];
  const base={paced:true,read:true,passages:['Have you used it before?'],passage:0,turnId:'visit:1'};
  const live={...base,replies:dialogue.replies(options)};
  for (const page of pages) {
    const actions=view=>view.dock?.actions || view.actions;
    const project=state=>actions(page.project(state,{}));
    const [next]=project({...live,passages:['First','Second']});
    assert.equal(next.id,'continue');
    assert.equal(next.accessibleLabel,'Next passage');
    assert.equal(next.nextPassage,true);
    const [reply]=project(live);
    assert.equal(reply.nextPassage,true);
    assert.equal(reply.targetId,live.replies[0].id);
    assert.equal(dialogue.scripted(live).label,options[0].t);
    assert.equal(dialogue.scripted({...live,read:false}),null);
    for (const action of ['roadtopic','reidfarewell','eraccept','townwork','firstattack','odx','gskip']) {
      const decision={...base,replies:dialogue.replies([{t:'Choose',a:action}])};
      assert.equal(dialogue.scripted(decision),null);
      assert.equal(project(decision)[0].nextPassage,undefined);
      assert.equal(dialogue.scripted({...live,replies:live.replies.concat(decision.replies)}),null);
    }
  }
});

test('a fresh passage accepts the next tap even when the browser continues the click count',()=>{
  const dialogue=require(sourcePath('menu_dialogue'));
  const calls=[],events={};
  const body={ownerDocument:{defaultView:{}},classList:{add(){},remove(){}},
    isConnected:true,scrollHeight:80,clientHeight:80,
    setAttribute(){},removeAttribute(){},addEventListener(name,fn){events[name]=fn;},
    removeEventListener(name){delete events[name];}};
  for(const turn of [1,2,3]){
    const reader=dialogue.speechWorkspace({line:'Line '+turn,read:true,turn,
      command:(name,id)=>calls.push([name,id])});
    reader.mount(body);
    events.click({type:'click',detail:turn});
    reader.suspend();
    events.click({type:'click',detail:turn+1});
    reader.dispose();
  }
  assert.deepEqual(calls,[['speechBody',1],['speechBody',2],['speechBody',3]]);
});

test('a repeated tap in the reading position cannot select a newly opened decision',()=>{
  const dialogue=require(sourcePath('menu_dialogue'));
  const body={scrollTop:0,clientHeight:110,scrollHeight:180};
  assert.equal(dialogue.scrollPassage(body),true);
  assert.ok(body.scrollTop>0);
  assert.equal(dialogue.scrollPassage(body),false);
  const events={};
  dialogue.protectChoices({addEventListener:(name,run)=>events[name]=run});
  const button=reading=>({
    closest(selector) { return selector==='button' || selector.startsWith('.conversation-panel') ||
      selector.endsWith('button,.menu-dialogue-speech') || reading ? this : null; },
    matches:selector=>selector==='button'
  });
  function tap(reading,x,touch=false,detail=1) {
    const target=button(reading);
    let blocked=false;
    const event={target,clientX:x,clientY:460,detail:touch?0:detail,preventDefault(){},stopImmediatePropagation(){blocked=true;}};
    events.pointerdown(event);
    events.click(event);
    return blocked;
  }
  for (const touch of [false,true]) {
    assert.equal(tap(true,170,touch),false);
    assert.equal(tap(false,170,touch),true);
    assert.equal(tap(false,170,touch,2),true);
    assert.equal(tap(false,80,touch),false);
  }
});

function savedTurn(scene, cursor, data={}, context={}) {
  const ctx={characterId:'reader',worldId:0,name:'Mira',origin:'Sunspire',startingClass:'warrior',
    isMain:true,region:1,place:'ship',...context};
  const state=campaign.normalize({v:1,owner:'reader',worldId:0,arrival:'ship',active:scene,
    scenes:{[scene]:{cursor,variant:{},answers:{}}},...data});
  const shared=campaign.normalizeWorld();
  const show=(p=state)=>campaign.view(p,shared,ctx);
  const input={sceneId:scene,cursor,revision:state.revision};
  const answer=(response,p=state)=>campaign.advance(p,shared,ctx,{...input,response});
  return {show,answer,state,ctx,shared,input};
}

test('scripted speech appears as reading once on every class route and survives an old save',()=>{
  for(const startingClass of ['warrior','mage','thief','crafter']){
    const turn=savedTurn('M-01','line:44',{}, {startingClass});
    const reply=turn.show().reading;
    assert.equal(turn.show().responses,undefined);
    assert.match(turn.show().text,/last thing you remember/);
    assert.equal(reply.text,copy.main[46+['warrior','mage','thief','crafter'].indexOf(startingClass)][0][1]);
    assert.equal(turn.answer('line:53').ok,false);
    const moved=turn.answer(reply.id);
    assert.equal(moved.personal.revision,turn.state.revision+1);
    assert.equal(turn.show(moved.personal).cursor,'line:51');
    assert.equal(turn.answer(reply.id,moved.personal).ok,false);
    const old=savedTurn('M-01',reply.id,{}, {startingClass});
    assert.equal(old.show().speaking,true);
    assert.equal(old.show().reading.text,reply.text);
    assert.equal(old.show(old.answer(reply.id).personal).cursor,'line:51');
  }
  assert.equal(savedTurn('M-01','line:33').show().responses,undefined);
  const table=savedTurn('M-04','line:deck-16',{completed:{'M-03':true}});
  const number=table.show().reading;
  assert.equal(number.text,'101.');
  assert.equal(table.show().reference.orders.rows[0][0],101);
  assert.match(table.show(table.answer(number.id).personal).sql,/SELECT order_id/);
});

test('after the query, questions and answers stay together without skipping an old position',()=>{
  const turn=cursor=>savedTurn('M-04',cursor,{completed:{'M-03':true},deckPassed:true});
  for (const [question,answer,next] of [[123,125,127],[127,128,129],[129,130,131],[131,132,135]]) {
    const pair=turn('line:'+question);
    const beat=pair.show();
    assert.equal(beat.responses,undefined);
    assert.equal(beat.reading.text,copy.main[question][0][1]);
    assert.deepEqual(beat.reading.answer,{speaker:'Tamsin',text:copy.main[answer][0][1]});
    const moved=pair.answer(beat.reading.id);
    assert.equal(moved.personal.revision,1);
    assert.equal(pair.show(moved.personal).cursor,(next===135?'action:':'line:')+next);
    const old=turn('line:'+answer).show();
    assert.equal(old.text,copy.main[answer][0][1]);
    assert.equal(old.reading,undefined);
  }
});

test('Hesper gives today’s tournament during registration, the next date at dusk, and a usable fallback',()=>{
  const calendar=require('../../src/world_calendar');
  const competition=require('../../src/pilgrimage_competition');
  const returning=meeting=>savedTurn('invitation','line:317',
    {heardOffer:true,completed:{'M-07':true}}, {place:'practice',meeting});
  for (const [phase,day] of [['day',2],['dusk',5]]) {
    const turn=returning(competition.meeting({elapsedMs:calendar.phaseStart(1,phase)}));
    assert.ok(turn.show().text.includes('Spring day '+day+', year 1.'));
    assert.ok(turn.show(turn.answer('accept').personal).text.includes('Spring day '+day+', year 1.'));
  }
  const noDate=returning(null);
  assert.match(noDate.show().text,/stadium board shows the next tournament date/);
  assert.match(noDate.show(noDate.answer('accept').personal).text,/for the next tournament\./);
});

test('questions show their real options immediately and only commit the selected response',()=>{
  const ask=savedTurn('M-07','line:277',{completed:{'M-06':true}},{place:'practice'});
  assert.deepEqual(ask.show().responses.map(o=>o.id),['named','sealed']);
  assert.equal(ask.show().reading,undefined);
  assert.deepEqual(ask.show().responses.map(o=>o.label),['You can use my name.','Please leave it out.']);
  assert.equal(ask.answer('accept').ok,false);
  for(const choice of ['named','sealed']){
    const res=ask.answer(choice);
    assert.equal(res.personal.privacy,choice);
    assert.equal(res.personal.revision,1);
    assert.equal(res.personal.scenes['M-07'].answers['choice:privacy'],choice);
    assert.equal(ask.show(res.personal).cursor,'line:reply-privacy-'+choice);
    assert.match(ask.show(res.personal).reading.text,/teach me/);
  }
  assert.equal(ask.state.privacy,'');
  const offer=savedTurn('M-07','line:306',{completed:{'M-06':true}},{place:'practice'});
  assert.deepEqual(offer.show().responses.map(o=>o.id),['accept','defer']);
  for (const cursor of ['line:305','line:306','choice:invitation']) {
    const turn=savedTurn('M-07',cursor,{completed:{'M-06':true}},{place:'practice'});
    assert.match(turn.show().text,/Would you like to try it/);
    assert.equal(turn.show().aside.text,copy.main[306][0][1]);
    assert.deepEqual(turn.show().responses,offer.show().responses);
    assert.equal(turn.show().reading,undefined);
    const res=turn.answer('defer');
    assert.equal(res.personal.revision,1);
    assert.equal(turn.show(res.personal).cursor,'line:reply-invitation-defer');
  }
  assert.ok(offer.answer('accept').personal.accepted);
  const deferred=offer.answer('defer').personal;
  assert.ok(deferred.heardOffer && !deferred.accepted);
  assert.equal(offer.show(deferred).cursor,'line:reply-invitation-defer');
  const side=savedTurn('M-07','choice:privacy',{completed:{'M-06':true}},{place:'practice'});
  assert.deepEqual(side.show().responses,ask.show().responses);
  assert.equal(side.show().text,ask.show().text);
  assert.equal(side.show().speaker,ask.show().speaker);
  assert.equal(side.show().reading,undefined);
  const joined=savedTurn('M-06','line:190',{incident:'shown'},{place:'practice'});
  const reply=joined.show().reading;
  assert.equal(reply.text,'I don’t think so.\nDid I do that to the dummy?');
  assert.equal(joined.show(joined.answer(reply.id).personal).cursor,'line:194');
  const prompt=savedTurn('M-06','line:211',{incident:'shown'},{place:'practice'});
  assert.equal(prompt.show().responses.length,3);
  assert.match(prompt.show(prompt.answer('reply-3').personal).text,/water/);
});

test('inspection, disclosure, deferral, confirmation and back are still separate decisions',()=>{
  const gate=savedTurn('M-09','choice:mark-reply',{slips:{'M-09':{eventId:'one'}},
    scenes:{'M-09':{cursor:'choice:mark-reply',variant:{anonymous:true}}}},{place:'practice-yard'});
  const [tell,sealed,laterOption]=gate.show().responses;
  assert.equal(tell.context,'Tell this teacher');
  assert.match(tell.label,/Odalys asked you/);
  assert.equal(gate.show(gate.answer(tell.id).personal).cursor,'line:private-reply');
  assert.equal(gate.show(gate.answer(sealed.id).personal).cursor,'line:sealed');
  assert.equal(gate.answer(laterOption.id).personal.active,'');
  const turn=cursor=>savedTurn('M-21',cursor,{completed:{'M-20':true}},{place:'berth'});
  const check=turn('line:830');
  const read=check.answer('frame');
  assert.ok(check.show(read.personal).observation);
  assert.deepEqual(check.show(read.personal).responses.map(o=>o.id),['weight','all']);
  const decide=turn('line:913');
  for (const id of ['A','B']) {
    const staged=decide.answer(id);
    assert.equal(staged.ok,true);
    const confirm=decide.show(staged.personal);
    assert.equal(confirm.kind,'confirmation');
    assert.equal(confirm.responses,undefined);
    assert.ok(confirm.text);
    assert.ok(!staged.personal.branch);
    const choose=choice=>campaign.advance(staged.personal,staged.shared,decide.ctx,{
      sceneId:confirm.sceneId,cursor:confirm.cursor,revision:confirm.revision,choice});
    assert.equal(decide.show(choose('back').personal).cursor,'choice:decision');
    assert.equal(choose('commit').personal.branch,id);
  }
  const later=decide.answer('defer');
  assert.ok(!later.personal.branch);
  assert.equal(decide.show(later.personal).responses,undefined);
  assert.equal(decide.show(later.personal).cursor,'line:choice-deferred');
  const action=savedTurn('M-23','action:1004',{branch:'B'},{place:'berth'});
  assert.equal(action.show().responses,undefined);
  assert.equal(action.answer('line:1006').ok,false);
  const reply=savedTurn('M-23','line:1006',{branch:'B'},{place:'berth'});
  assert.match(reply.show().reading.text,/^Mira\.\nTake my name/);
});

test('Tamsin and Odalys teach the same magic on the crossing, ashore and in older conversations', () => {
  const host=read('src/game.js');
  const deck=host.split('const deckLines =')[1].split('function drawDeckLesson')[0];
  const run=crossing('warrior');
  for (const id of ['M-01','M-02','M-03']) run.scene(id);
  const before=run.scene('M-04').map(b=>b.text).join(' ');
  run.submit('run','SELECT order_id FROM orders');
  const after=run.scene('M-04').map(b=>b.text).join(' ');
  for (const text of [deck,before+' '+after]) {
    assert.match(text,/magical language/);
    assert.match(text,/rope/);
    assert.match(text,/nobody knows why/i);
    assert.match(text,/practice/);
    assert.doesNotMatch(text,/information from records|work with information/);
  }
  assert.match(before,/order_id.*SELECT.*FROM.*orders/);
  assert.match(after,/rope went tight/);
  run.ctx.place='pier';
  run.scene('landing');
  run.ctx.place='practice';
  const arrived=run.scene('M-05').map(b=>b.text).join(' ');
  const skipped=savedTurn('M-05','line:164',{arrival:'shore'},{place:'practice'});
  const welcome=skipped.show();
  const answer=skipped.show(skipped.answer(welcome.reading.id).personal);
  for (const intro of [arrived,welcome.text+' '+answer.text]) {
    assert.match(intro,/SQL/);
    assert.match(intro,/nobody knows why/i);
    assert.match(intro,/dummy/);
  }
  assert.match(welcome.text,/magical language/);
  assert.match(host.split('function presentOdalys')[1].split('const invitation=')[0],/magical language/);
  assert.match(host.split('function advanceOdalysStrike')[1].split('demo.result =')[0],/nobody knows why/i);
});

test('Iven separates what he can do from what he believes and the road book describes a rescue', () => {
  const bench=savedTurn('R1-belief','line:25',{}, {place:'monastery',actor:'Brother Iven'}).show();
  assert.match(bench.text,/warm.*water/i);
  assert.match(bench.text,/I believe/);
  assert.match(bench.text,/don’t know why/);
  assert.match(bench.text,/sister/);
  assert.match(copy.returns[27][1][1],/^No\./);
  const state=campaign.normalize({v:1,owner:'reader',worldId:0,slips:{'M-15':{eventId:'seven'}}});
  const journal=campaign.journal(state,{characterId:'reader',worldId:0,isMain:true});
  assert.match(journal.entries.find(e=>e.id==='M-15').text,/reach.*water/);
});

test('all eight Circles teach with practice examples, including alternate greetings', () => {
  const greetings=require('../../src/dojo').STUDENT_GREETING;
  const welcome=require('../../src/town_dialogue').towns[7].circle.opening;
  assert.match(welcome.join(' '),/practice table/);
  const story=require('../../src/quests').GOSSIP.find(line=>line.includes('learning SQL'));
  assert.match(story,/lifted.*bucket/);
  const notes=read('docs/pilgrimage/LESSONS.md').replaceAll('`','');
  for(let i=0;i<8;i++) {
    const {teachers}=lessons.view('L4-'+(i+1));
    assert.match(teachers[0].reason,/practice/i,teachers[0].speaker);
    for (const {speaker,reason,forms} of teachers) {
      assert.ok(notes.includes(reason),speaker+' lesson differs from manuscript');
      assert.ok(Object.values(copy.lessons).some(group=>group.some(([s,t])=>s===speaker && t===reason)),speaker);
      if(forms.length) assert.match(reason,/\b[A-Z]{2,}\b|substr|date\(/,speaker);
    }
    assert.doesNotMatch([...greetings[i],...teachers.map(t=>t.reason)].join(' '),
      /sort deliveries|preparing one bill|check our sales|list to the foreman|I’m delivering|comparing tournament results|which orders are on the boat/);
  }
});
