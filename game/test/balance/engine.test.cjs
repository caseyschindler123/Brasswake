'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {runBattle, makeCharacter} = require('./engine.cjs');
const cases = require('./catalog.cjs');
const Progression = require('../../src/progression');
const warrior = makeCharacter({discipline:'swords',skill:40,kit:'leather'});
const mage = makeCharacter({discipline:'magery',skill:40,kit:'leather'});
const settings = {character:warrior,opponent:'b401',seed:123,wrongRate:.5,querySeconds:20};

test('seed replays each hit and grade without modifying initial state', () => {
  const before=structuredClone(warrior);
  const a=runBattle({...settings,heal:'bandage',trace:true});
  assert.deepEqual(a,runBattle({...settings,heal:'bandage',trace:true}));
  assert.deepEqual(warrior,before);
  assert.equal(a.sqlSeconds,a.queries*20);
  assert.equal(a.damageTaken,a.events.filter(e=>e.type==='enemy').reduce((sum,e)=>sum+e.damage,0));
  assert.ok(a.queries>0&&a.enemyAttacks>0);
});

test('query time changes elapsed duration only and an unfinished query cannot resolve', () => {
  const fast=runBattle({...settings,querySeconds:5});
  const slow=runBattle({...settings,querySeconds:35});
  for(const key of ['activeSeconds','status','wrong','heals','damageTaken','skillGain','gold'])assert.equal(fast[key],slow[key],key);
  assert.equal(slow.sqlSeconds-fast.sqlSeconds,30*fast.queries);
  const truncated=runBattle({...settings,remainingSeconds:10});
  assert.equal(truncated.status,'timeout');
  assert.equal(truncated.reason,'horizon');
  assert.equal(truncated.activeSeconds,0);
  assert.equal(truncated.sqlSeconds,10);
  assert.equal(truncated.commits,0);
  assert.equal(truncated.state.hp,warrior.hp);
  assert.equal(truncated.state.stamina,warrior.stamina);
});

test('mage at the ordinary opening faces melee pursuit; fractional opening can be replayed from either side', () => {
  const normal=runBattle({...settings,character:mage,start:'normal',wrongRate:1});
  assert.equal(normal.openingRange,4);
  assert.equal(normal.status,'death');
  assert.ok(normal.enemyAttacks>0);
  for(const startSide of ['east','west']) {
    const edge=runBattle({...settings,character:mage,start:'edge',startSide,wrongRate:1});
    assert.equal(edge.openingRange,4.5);
    assert.ok(['timeout','death'].includes(edge.status));
    assert.ok(edge.queries>0 && Number.isFinite(edge.finalDistance));
  }
});

test('an instant bandage heals once with a finite supply and needs no SQL', () => {
  const injured={...mage,hp:12,bandages:2};
  const one=runBattle({...settings,character:injured,heal:'bandage',remainingSeconds:.01,trace:true});
  assert.equal(one.heals,1);
  assert.equal(one.hpRestored,Progression.bandage(injured));
  assert.equal(one.queries,0);
  assert.equal(one.state.bandages,1);
  assert.equal(one.events[0].type,'heal');
  const all=runBattle({...settings,character:mage,heal:'bandage',wrongRate:1});
  assert.equal(all.status,'death');
  assert.equal(all.heals,mage.bandages);
  assert.equal(all.state.bandages,0);
  assert.equal(all.wrong,all.commits);
  assert.equal(all.hpRestored,all.heals*Progression.bandage(mage));
  assert.equal(all.skillGain,0);
});

test('first syntax repair costs query time; failed repairs, partial results and shown answers commit', () => {
  for(const [mistake,extra] of [['syntax',1],['repairFailed',1],['partial',0],['shown',0]]){
    const a=runBattle({...settings,wrongRate:1,mistake});
    assert.equal(a.queries,a.commits*(1+extra));
    if(mistake==='repairFailed')assert.equal(a.wrong,a.commits);
    if(mistake==='shown'||mistake==='repairFailed')assert.equal(a.skillGain,0);
    if(mistake==='syntax')assert.ok(a.skillGain>0);
  }
});

test('each full kill spends only useful practice and distinguishes first from repeat Examiner gold', () => {
  const veteran=makeCharacter({discipline:'swords',skill:100,kit:'enchanted'});
  const first=runBattle({...settings,character:veteran,opponent:'examiner:1',wrongRate:0});
  assert.equal(first.status,'win');
  assert.equal(first.grossGold,100);
  assert.equal(first.state.gold,veteran.gold+first.gold);
  const repeat=runBattle({...settings,state:first.state,opponent:'examiner:1',wrongRate:0});
  assert.equal(repeat.grossGold,40);
  assert.equal(repeat.state.examinerWins[1],2);
  assert.equal(repeat.skillGain,0);
  const rat=runBattle({...settings,opponent:'b101',wrongRate:0});
  assert.equal(rat.status,'win');
  assert.ok(Math.abs(rat.skillGain-.1)<1e-6);
});

test('every learned technique can enter its real controller action path', () => {
  for(const d of cases.techniques()){
    const character=makeCharacter({discipline:d.discipline,skill:100,technique:d.id,kit:'plate'});
    if(d.effect==='heal')character.hp=Math.round(character.hp*.45);
    const battle=runBattle({...settings,character,technique:d.id,opponent:'b803',start:'contact',wrongRate:0,heal:d.effect==='heal'?'spell':'none'});
    assert.ok(battle.actionCounts[d.id]>0,d.id);
    assert.ok(['win','death'].includes(battle.status),d.id);
  }
});
