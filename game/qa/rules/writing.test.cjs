'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const campaign = require('../../src/pilgrimage_campaign');
const lessons = require('../../src/pilgrimage_campaign_lessons');
const prologue = require('../../src/prologue');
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
    scene('landing',{'choice:149':'reply-2'});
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
    scene('invitation',{'choice:invitation':'accept'});
    assert.equal(status().accepted,true);
    assert.equal(status().incident,'shown');
  }
});

test('Reid notices the fish you landed and responds once for each catch', () => {
  const reid=require('../../src/reid_lessons');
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
    assert.doesNotMatch(lines.join(' '),/GORKED|DUDE|first lesson/i);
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
