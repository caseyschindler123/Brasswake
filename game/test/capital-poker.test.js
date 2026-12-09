const {test}=require('node:test');
const assert=require('node:assert/strict');
const Capital=require('../src/capital_poker'), Poker=require('../src/poker');
const Worlds=require('../src/character_worlds');
const saturday=new Date(2026,11,5,12);
const entry=(seed=3)=>Capital.enter(null,saturday,'0:hero','Player',500,seed);

test('the weekend spans Saturday and Sunday, preserves its key across January and rejects duplicate or rolled-back registrations',()=>{
  assert.equal(Capital.weekend(new Date(2026,11,4,23,59)),null);
  assert.equal(Capital.weekend(new Date(2026,11,6,23,59)),Capital.weekend(saturday));
  assert.equal(Capital.weekend(new Date(2026,11,7)),null);
  assert.equal(Capital.weekend(new Date(2028,0,2)),20280101);
  assert.equal(Capital.enter(null,saturday,'0:hero','Player',499,2),null);
  assert.equal(Capital.enter(entry(),saturday,'1:alt','Alt',500,2),null);
  assert.equal(Capital.enter({...entry(),run:null},new Date(2026,10,28),'1:alt','Alt',500,2),null);
});
test('a restored account retains the owning player, cards, typed bot ranges and next deterministic action',()=>{
  const a=Worlds.fresh(),rec=a.capitalPoker=entry(),run=rec.run;
  const seats=Capital.tables(run)[0],h=Capital.deal(run,seats),T=Poker.mkTable(h.n);
  T.pub[0][113]=.125;
  const bot=Poker.mkBot(Capital.profile(1),6);
  run.hand=Capital.pack({h,T,bot,readSt:1,reads:[{st:1,grade:'correct',tell:'A player matched the wager.'}]});
  const restored=Worlds.normalize(JSON.parse(JSON.stringify(a))).capitalPoker.run;
  assert.equal(restored.owner,run.owner);
  const frame=Capital.unpack(restored.hand);
  assert.deepEqual(frame.h,h);assert.deepEqual(frame.T,T);assert.deepEqual(frame.bot,bot);
  assert.equal(frame.readSt,1);assert.equal(frame.reads[0].tell,'A player matched the wager.');
  assert.equal(Capital.random(restored,()=>Capital.random({seed:1},()=>1)),1);
  assert.deepEqual(Capital.deal(restored,seats),Capital.deal(run,seats));
});
test('seeded ten-table events conserve chips, consolidate, award once and complete deterministically',()=>{
  for(const seed of [1,3,19]){
    const rec=entry(seed),r=rec.run;
    assert.deepEqual(Capital.tables(r).map(x=>x.length),Array(10).fill(6));
    let sawFinal=false;
    while(r.champion===null && r.round<250){
      Capital.round(r);
      assert.equal(r.entrants.reduce((a,e)=>a+e.chips,0),120000);
      const sizes=Capital.tables(r).map(t=>t.length);
      assert.ok(Math.max(...sizes)<=6);
      assert.ok(sizes.length===1 || Math.max(...sizes)-Math.min(...sizes)<=1);
      sawFinal ||= sizes.length===1 && sizes[0]>1;
    }
    assert.ok(sawFinal);assert.notEqual(r.champion,null);
    const prize=Capital.complete(rec);
    assert.ok(prize>=0);assert.equal(rec.results[0].prize,prize);
    assert.equal(Capital.complete(rec),0);
  }
  assert.equal(Capital.prizes.reduce((a,b)=>a+b),30000);
});
test('the blind clock uses the completed round count and supports a 15/30 level',()=>{
  assert.deepEqual(Capital.blinds(7),[10,20]);
  assert.deepEqual(Capital.blinds(8),[15,30]);
  const h=Poker.deal(50,[2000,2000],0,25);
  assert.equal(h.sbp,0);assert.equal(h.pot,75);
});
