'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const Poker=require('../../src/poker');
const Chips=require('../../src/poker_chips');
const Playback=require('../../src/poker_playback');
const Games=require('../../src/menu_activity_games');

function table(){
  const h=Poker.deal(2,[200,200],0);
  const chips=Chips.start(h), last=['',''], log=[];
  return (type,to)=>{
    const seat=h.to, street=h.street, amount=type==='raise'?to-h.in[seat]:type==='call'?Poker.legal(h).call:0;
    Chips.commit(chips,h,seat,amount);
    const placed=structuredClone(chips);
    Poker.act(h,type,to);
    Chips.settle(chips,h);
    last[seat]=type;
    log.unshift(type);
    const before=structuredClone({h,chips});
    const list=Playback.frames({h,chips,last,log},placed,street,type);
    assert.deepEqual({h,chips},before);
    for(const frame of list){
      const {hand,chips:c}=frame;
      assert.deepEqual(c.stacks.map(Chips.total),hand.stack);
      assert.equal([...c.stacks,...c.wagers,c.center].reduce((s,p)=>s+Chips.total(p),0),400);
      const view=Games.readPoker({contextId:1,workspaceId:1,hand,phase:frame.phase,names:['You','Guest'],log});
      assert.equal(view.actions.some(a=>a.id==='games.pokerNext'),hand.shown||hand.over);
      assert.ok(!view.actions.some(a=>a.id==='games.pokerAct'));
    }
    return list;
  };
}

test('Capital Open deals the next hand into the same registered table, clearing old reads and pending moves',()=>{
  const C=require('../../src/capital_poker');
  const source=require('node:fs').readFileSync(require('../source.cjs').sourcePath('game'),'utf8');
  const record=C.enter({},new Date(2026,11,26,14),'owner','River',1000,5);
  const session={open:true,h:{over:true},handNo:1,draft:'old',choice:{seat:1},pending:{seat:2},rng:12};
  record.run.round=1;
  let opened=0, visible, saved;
  const deal=new Function('PK','Poker','PokerChips','CapitalPoker','capitalRecord','pkRecord',
    'capitalWrite','pkOpenTable','pkStep',source.slice(source.indexOf('function capitalDeal()'),
      source.indexOf('function capitalCheckpoint()'))+'capitalDeal();');
  deal(session,Poker,Chips,C,()=>record,()=>'Hand 1',next=>{saved=next;return true;},
    ()=>opened++,()=>{visible=session.handNo;});
  assert.equal(visible,2);
  assert.equal(opened,0);
  assert.equal(session.previousHand.summary,'Hand 1');
  assert.equal(session.draft,'');
  for(const key of ['pending','choice','rng'])assert.equal(session[key],undefined);
  assert.deepEqual(saved.run.hand.h,session.h);
});

test('a closing call stays on its own board with a visible wager before collection and the turn',()=>{
  const play=table();
  play('call');
  play('check');
  play('raise',10);
  const [call,gather,turn]=play('call');
  assert.equal(call.ms,1000);
  assert.deepEqual(call.hand.in,[10,10]);
  assert.deepEqual([call.phase,gather.phase,turn.phase],['action','collect','deal']);
  assert.deepEqual([call,gather,turn].map(f=>f.hand.board.length),[3,3,4]);
  assert.deepEqual([call,gather,turn].map(f=>f.chips.events.map(e=>e.kind)),[['bet'],['sweep'],[]]);
  assert.equal(call.last[0],'call');
  assert.equal(Chips.total(gather.chips.center),24);
  assert.ok(turn.fast<turn.ms);
});

test('all-in runout reveals separate streets, then holds face-up cards for three seconds at either speed',()=>{
  const play=table();
  play('raise',200);
  const frames=play('call');
  assert.deepEqual(frames.map(f=>f.hand.board.length),[0,0,3,4,5,5,5]);
  assert.deepEqual(frames.filter(f=>f.hand.shown).map(f=>f.phase),['showdown','award']);
  for(const key of ['ms','fast'])assert.equal(frames.filter(f=>f.hand.shown).reduce((n,f)=>n+f[key],0),3000);
  for(const frame of frames.slice(0,-1)){
    assert.deepEqual(frame.hand.stack,[0,0]);
    assert.deepEqual(frame.hand.won,[0,0]);
    assert.equal(frame.hand.score,undefined);
  }
  assert.equal(Chips.total(frames.at(-1).chips.center),0);
  assert.ok(frames.at(-1).chips.events.every(e=>e.kind==='award'));
});

test('uncontested hands stop only for the chip push and never expose the winner’s cards',()=>{
  const frames=table()('fold');
  assert.deepEqual(frames.map(f=>f.phase),['action','collect','award']);
  assert.ok(frames.every(f=>!f.hand.shown));
  assert.equal(frames.at(-1).ms,180);
  assert.equal(frames.at(-1).fast,60);
  assert.deepEqual(frames.at(-1).hand.stack,[199,201]);
});
