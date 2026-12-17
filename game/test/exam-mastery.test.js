const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('../src/exam_mastery');
const worlds=require('../src/character_worlds');
const bank=[...require('../src/exam_mb800'),...require('../src/exam_mb820')];
const find=id=>bank.find(q=>q.id===id);
const player=()=>({gold:30});
const start=(state,hero,values={},roll=()=>.25)=>rules.start(bank,state,hero,{exam:'800',focus:'setup',town:1,day:'2026-12-1',...values},roll);
function resolve(state,hero,right=true,roll=()=>.5){
  const p=hero.examRound,q=find(p.id),i=right?q.correct:(q.correct+1)%q.choices.length;
  return rules.answer(bank,state,hero,p.serial,i,roll);
}

test('both published banks cover every domain at all three difficulties with unambiguous answer keys and Learn references',()=>{
  assert.equal(bank.length,800);
  assert.equal(new Set(bank.map(q=>q.id)).size,800);
  assert.equal(new Set(bank.map(q=>q.prompt.trim().toLowerCase())).size,800);
  for(const [exam,areas] of Object.entries(rules.exams))for(const [area,[,count]] of Object.entries(areas)){
    const questions=bank.filter(q=>q.exam===exam&&q.area===area);
    assert.equal(questions.length,count,exam+' '+area);
    assert.deepEqual(new Set(questions.map(q=>q.difficulty)),new Set(rules.bands));
  }
  for(const q of bank){
    assert.ok(q.id.startsWith(q.exam+'-'),q.id);
    assert.equal(q.choices.length,4,q.id);
    assert.equal(new Set(q.choices.map(x=>x.trim().toLowerCase())).size,4,q.id);
    assert.ok(q.choices.every(x=>typeof x==='string'&&x.trim()),q.id);
    assert.ok(Number.isInteger(q.correct)&&q.correct>=0&&q.correct<4,q.id);
    assert.ok(q.prompt.trim()&&q.why.trim(),q.id);
    const url=new URL(q.source);
    assert.equal(url.protocol,'https:');assert.equal(url.hostname,'learn.microsoft.com');
  }
});

test('shared free play and five town seats persist across tracks and characters; a pending round and its award are idempotent',()=>{
  const s=rules.fresh(),a=player(),b=player();
  const first=start(s,a);
  assert.equal(a.gold,30);
  assert.deepEqual([...first.order].sort(),[0,1,2,3]);
  assert.equal(start(s,a).serial,first.serial);
  assert.equal(s.towns[1],1);
  assert.equal(rules.answer(bank,s,a,first.serial,9),undefined);
  for(let i=0;i<4;i++){start(s,b,{exam:'820',focus:'design'});resolve(s,b,false);}
  assert.equal(b.gold,18);
  assert.equal(start(s,b),undefined);
  start(s,b,{town:2});assert.equal(b.gold,15);
  const reward=resolve(s,a,true,()=>0);
  assert.equal(reward.gold,4);assert.equal(a.gold,34);assert.equal(reward.bonus,'bandage');
  assert.equal(resolve(s,a),undefined);assert.equal(a.gold,34);
  assert.equal(rules.level(s,'800','setup'),.5);
  assert.equal(rules.level(s,'820','design'),0);
  start(s,a,{day:'2026-12-2'});assert.equal(a.gold,34);
  assert.equal(s.towns[1],1);
});

test('real saved account preserves focus, player-specific pending choice order and shared revision; older saves start empty',()=>{
  const a=worlds.fresh(),hero=player();
  a.examMastery=rules.fresh();a.worlds[0].slots[0]=hero;
  start(a.examMastery,hero);
  hero.examMasterySnapshot=a.examMastery;
  const original=JSON.stringify(a),restored=worlds.normalize(JSON.parse(original));
  assert.deepEqual(restored.examMastery,a.examMastery);
  const loaded=restored.worlds[0].slots[0];
  assert.deepEqual(loaded.examRound,hero.examRound);
  resolve(restored.examMastery,loaded);
  assert.equal(loaded.gold,35);
  const legacy=JSON.parse(original);delete legacy.examMastery;
  assert.deepEqual(worlds.normalize(legacy).examMastery,a.examMastery);
  assert.equal(worlds.normalize(worlds.fresh()).examMastery,undefined);
});

test('adaptive questions use the selected domain level; a mixed draw respects exam domains, and advanced review still includes easy questions',()=>{
  for(const [points,roll,expected] of [[0,.99,'easy'],[200,.9,'medium'],[400,.99,'hard'],[700,0,'easy'],[700,.4,'medium'],[700,.9,'hard']]){
    const s=rules.fresh(),h=player();s.points['800-setup']=points;
    const q=find(start(s,h,{},()=>roll).id);
    assert.equal(q.area,'setup');assert.equal(q.difficulty,expected);
    const b=find(start(s,player(),{exam:'820',focus:'mixed'},()=>.99).id);
    assert.equal(b.area,'integrate');assert.equal(b.difficulty,'easy');
  }
});

test('mistakes are reviewable, first answers survive later practice, advanced prizes require mastery and a correct hard answer',()=>{
  const s=rules.fresh(),h=player();
  s.points['800-setup']=705;
  let p=start(s,h,{},()=>.99),q=find(p.id);
  assert.equal(q.difficulty,'hard');
  let r=resolve(s,h,false,()=>0);assert.equal(r.after,702);assert.equal(r.gold,0);assert.equal(r.bonus,null);
  s.recent=[];p=start(s,h,{},()=>.99);
  h.examRound.id=q.id; // Replay the missed case after a later draw.
  r=resolve(s,h,true,()=>0);assert.equal(r.bonus,'weapon');assert.equal(r.after,714);
  assert.deepEqual(s.history[q.id],{first:false,tries:2,missed:false,misses:1});
  s.points['800-setup']=690;start(s,h,{},()=>.99);assert.equal(resolve(s,h,true,()=>0).bonus,null);
  s.points['800-setup']=999;start(s,h,{},()=>.99);assert.equal(resolve(s,h,true,()=>.5).after,1000);
});

test('empty purse permits a daily free question and cannot buy the next question',()=>{
  const s=rules.fresh(),h={gold:0};start(s,h);resolve(s,h,false);
  assert.equal(start(s,h),undefined);assert.equal(s.towns[1],1);
  assert.equal(start(s,h,{focus:'missing'}),undefined);
});

test('changing the device date backwards cannot refresh the town limit or the daily free round',()=>{
  const s=rules.fresh(),hero=player();
  for(let i=0;i<5;i++){start(s,hero,{day:'2026-12-10'});resolve(s,hero,false);}
  assert.deepEqual(rules.allowance(s,'2026-12-9',1),{fee:3,left:0});
  assert.deepEqual(rules.allowance(s,'2026-11-30',2),{fee:3,left:5});
  assert.deepEqual(rules.allowance(s,'2027-1-1',1),{fee:0,left:5});
});

test('a failed registered exam save restores the charge, score, reward and pending round', async () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../src/game.js'), 'utf8');
  const ownerCode = source.match(/\n  (async function registeredLedgerExamCommand\([\s\S]*?\n  })\n/)?.[1];
  assert.ok(ownerCode, 'The registered exam command owns this transaction.');
  const account = worlds.fresh();
  const hero = { gold: 20, inv: [], mats: {}, eq: {}, bandages: 0 };
  account.worlds[0].slots[0] = hero;
  const day = '2026-12-1';
  let saves = true;
  const attempt = vm.runInNewContext('(' + ownerCode + ')', {
    A: account, S: hero, structuredClone, ExamMastery: rules, registeredExamBank: bank,
    staleDevice: () => false, currentMenuEntry: () => true, registeredExamTown: () => 1,
    registeredExamStudy: () => account.examMastery ||= rules.fresh(), dayKey: () => day,
    awardLedgerExamPrize: () => { hero.bandages++; return 'Bandage'; }, renderHud: () => {},
    menuOk: () => ({ status: 'ok' }), menuRejected: reason => ({ status: 'rejected', reason }),
    farmCommit: change => {
      const snapshot = structuredClone(hero);
      const result = change();
      if (saves && result === true) return true;
      for (const key of Object.keys(hero)) if (!Object.hasOwn(snapshot, key)) delete hero[key];
      Object.assign(hero, snapshot);
      return result === true ? 'Could not save this round.' : result;
    }
  });
  const play = (exam, focus) => {
    const study = account.examMastery || rules.fresh();
    const { fee } = rules.allowance(study, day, 1);
    return attempt({ operation: 'exam.start', ref: { exam, focus, rev: study.rev, fee, day, town: 1 } }, {});
  };
  assert.equal((await play('800', 'setup')).status, 'ok');
  const first = hero.examRound;
  const answer = () => attempt({ operation: 'exam.answer', ref: { serial: first.serial, index: find(first.id).correct } }, {});
  saves = false;
  assert.equal((await answer()).status, 'rejected');
  assert.equal(hero.gold, 20);
  assert.equal(hero.bandages, 0);
  assert.equal(hero.examRound.result, undefined);
  assert.equal(Object.keys(account.examMastery.history).length, 0);
  saves = true;
  assert.equal((await answer()).status, 'ok');
  const balance = hero.gold, revision = account.examMastery.rev, result = JSON.stringify(hero.examRound.result);
  saves = false;
  assert.equal((await play('820', 'objects')).status, 'rejected');
  assert.equal(hero.gold, balance);
  assert.equal(account.examMastery.rev, revision);
  assert.equal(account.examMastery.towns[1], 1);
  assert.equal(JSON.stringify(hero.examRound.result), result);
});
