'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../../src/poker');
const Open = require('../../src/capital_poker');

const sum = xs => xs.reduce((a,b)=>a+b,0);
const seeded = initial => {
  let seed = initial;
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
};
const saturday = () => Open.enter(null,new Date(2026,11,26,12),'player','You',500,87654).run;
const fixture = traits => ({...P.person('regular-0','Marl',2),...traits});

test('Blind level, not region, sets the cash pool. Personal traits survive repeat visits',()=>{
  const names = P.ROOM.flatMap((_,i)=>P.regulars(i+1).map(p=>p.name));
  assert.equal(new Set(names).size,40);
  const targets = [.90,.80,.65,.50,.35,.25,.20,.15];
  for(const [i,{bb}] of P.ROOM.entries()){
    const group = Array.from({length:1600},(_,j)=>P.person('candidate-'+j,names[j%40],bb));
    assert.ok(Math.abs(group.filter(p=>!p.skill).length/group.length-targets[i])<.04);
    assert.ok(group.some(p=>p.skill===0&&p.style===3));
    assert.ok(group.some(p=>p.skill===0&&p.style===0));
    assert.ok(group.every(p=>p.sql>=0&&p.sql<=8&&P.seatWeight(p,bb)===1));
    assert.deepEqual(P.person(group[23].id,group[23].name,bb),group[23]);
  }
  const richAmateur = fixture({skill:0,bb:500});
  assert.ok(P.seatWeight(richAmateur,2)>P.seatWeight(richAmateur,500));
});

function sample(n,bb) {
  const random = seeded(98234), count=90;
  let limp=0, called=0, multi=0;
  for(let j=0;j<count;j++){
    const bots=Array.from({length:n},(_,i)=>P.mkBot(i ? P.person('sample-'+(j*6+i-1),'Player',bb) : P.SOLID,n));
    const h=P.withRandom(random,()=>P.deal(bb,bots.map(()=>bb*100),j%n));
    bots.forEach((b,i)=>P.botStart(b,h,i));
    while(!h.over && !h.street){
      const m=P.withRandom(random,()=>P.decide(bots[h.to],h));
      if(h.to && m.type==='call'){
        called++;
        if(!h.raises)limp++;
      }
      P.act(h,m.type,m.amt);
    }
    if(h.street && h.out.filter(v=>!v).length>=3)multi++;
    assert.equal(sum(h.stack)+(h.over?0:h.pot),100*bb*n);
  }
  return {limp,called,multi};
}
test('Low games produce more limps, preflop calls and multiway flops at equal seat counts',()=>{
  for(let n=3;n<=6;n++){
    const low=sample(n,2), high=sample(n,500);
    for (const key of Object.keys(low)) assert.ok(low[key]>high[key],JSON.stringify({n,key,low,high}));
    if(n===6) assert.ok(low.limp>90*5*.076 && low.multi>90*.19);
  }
});

test('The four-handed opener plays the cutoff range instead of first-to-act six-handed',()=>{
  const opens = n=>{
    const h=P.deal(2,Array(n).fill(100),0);
    assert.equal(h.to,3);
    const index=P.CA.findIndex((a,i)=>{const r=P.PCT[P.cls(a,P.CB[i])];return r>.16&&r<.27;});
    h.hole[3]=[P.CA[index],P.CB[index]];
    const bot=P.mkBot(P.SOLID,n);
    P.botStart(bot,h,3);
    return P.withRandom(()=>.5,()=>P.decide(bot,h)).type;
  };
  assert.equal(opens(4),'raise');
  assert.equal(opens(6),'fold');
});

test('Same loss, contrasting reactions. A quiet player can change strategy without giving a tell',()=>{
  const h={n:2,over:true,shown:false,out:[true,false],bb:2,start:[100,100],stack:[40,160],won:[0,120]};
  const volatile={...P.SOLID,name:'Marl',skill:3,tilt:1.65,recovery:10,expression:.95,reaction:'revenge',sql:7};
  function lose(p){
    const bot=P.mkBot(p,2);
    P.botStart(bot,h,0,['marl','winner']);
    const reaction=P.botEnd(bot,h), saved=P.mood(bot);
    assert.equal(P.botEnd(bot,h),'');
    assert.deepEqual(P.mood(bot),saved);
    return {bot,reaction};
  }
  const angry=lose(volatile), composed=lose({...volatile,tilt:0}), quiet=lose({...volatile,expression:0});
  assert.match(angry.reaction,/Marl/);
  assert.equal(composed.bot.tilt,0);
  assert.equal(quiet.reaction,'');
  assert.equal(P.circle(quiet.bot),P.circle(composed.bot));
  assert.ok(P.circle(angry.bot)<P.circle(composed.bot));
  const next=P.deal(2,[100,100],1);
  P.act(next,'raise',6);
  const index=P.CA.findIndex((a,i)=>{const v=P.PCT[P.cls(a,P.CB[i])];return v>.32&&v<.47;});
  next.hole[0]=[P.CA[index],P.CB[index]];
  for(const {bot} of [angry,quiet,composed])P.botStart(bot,next,0,['marl','winner']);
  const choice=bot=>P.withRandom(()=>.2,()=>P.decide(bot,next)).type;
  assert.equal(choice(quiet.bot),'raise');
  assert.equal(choice(angry.bot),'raise');
  assert.notEqual(choice(composed.bot),'raise');
  P.botStart(angry.bot,next,0,['marl','stranger']);
  assert.notEqual(choice(angry.bot),'raise');
  const before=angry.bot.tilt;
  P.botEnd(angry.bot,{...h,stack:[100,100]});
  assert.ok(angry.bot.tilt<before);
  const caller=P.mkBot(fixture({skill:0,style:0,tilt:0}),2);
  for(let i=0;i<5;i++){P.botStart(caller,h,0);P.botEnd(caller,h);}
  assert.equal(caller.tilt,0);
});

test('A witnessed river loss can sting more. Mucked cards cannot trigger it',()=>{
  const h={n:2,bb:2,over:true,start:[100,100],stack:[84,116],won:[0,32],
    board:[0,5,10,27,44],hole:[[48,49],[45,46]],out:[false,false],shown:true};
  h.score=h.hole.map(cards=>P.ev(cards.concat(h.board)));
  const heat=hand=>{
    const b=P.mkBot(fixture({tilt:1,recovery:8}),2);
    P.botStart(b,hand,0);
    P.botEnd(b,hand);
    return b.tilt;
  };
  const hidden={...h,shown:false,hole:undefined,score:undefined};
  assert.ok(heat(h)>heat(hidden));
  assert.equal(heat({...h,shown:false}),heat(hidden));
});

test('A beginner can love top pair. A composed player can display the same confidence with different cards',()=>{
  const h={n:2,street:3,board:[0,5,10,27,44],hole:[[45,29],null]};
  const feel=(traits,move)=>{
    const b=P.mkBot(fixture(traits),2);
    P.botStart(b,h,0);
    return P.impression(b,h,move);
  };
  assert.ok(feel({skill:0,deception:0})>feel({skill:3,deception:0}));
  const bluff={skill:3,deception:.89}, raise={type:'raise'};
  const value=feel(bluff,raise);
  h.hole[0]=[32,37];
  assert.equal(feel(bluff,raise),value);
});

test('Impressions and timing consume no decision draws, show no future card and preserve the Circle',()=>{
  const h=P.withRandom(seeded(44),()=>P.deal(2,[100,100,100],0)), b=P.mkBot(fixture({deception:0,sql:0}),3);
  P.botStart(b,h,h.to);
  const other=(h.to+1)%3, before=structuredClone(h);
  const act={type:'raise',amt:20};
  P.withRandom(()=>assert.fail('presentation advanced the decision stream'),()=>{
    const tell=P.impression(b,h,act), wait=P.timing(b,h,act);
    assert.deepEqual(h,before);
    h.full=undefined; h.hole[other]=undefined;
    assert.equal(P.impression(b,h,act),tell);
    assert.deepEqual(P.timing(b,h,act),wait);
    assert.ok(Number.isInteger(tell)&&tell>=0&&tell<=4);
    assert.ok(wait.ms>=200&&wait.ms<=7000);
    assert.equal(P.circle(b),0);
  });
});

test('Routine folds beat difficult river decisions, while timing can hide a bluff or suggest a false one',()=>{
  const h=P.withRandom(seeded(52),()=>P.deal(2,[100,100,100],0));
  const actor=P.mkBot(fixture({pace:1,skill:2}),3);
  P.botStart(actor,h,h.to);
  h.hole[actor.me]=[0,21]; // 7-2 offsuit
  const fold=[], bluff=[], strong=[], difficult=[];
  const river={...h,board:[5,14,23,33,44],street:3,cur:100,pot:160};
  for(let i=0;i<200;i++){
    actor.hands=i;
    h.hole[actor.me]=[0,21];
    fold.push(P.timing(actor,h,{type:'fold'}).ms);
    bluff.push(P.timing(actor,h,{type:'raise',amt:6}).ms);
    h.hole[actor.me]=[48,49];
    strong.push(P.timing(actor,h,{type:'raise',amt:6}).ms);
    river.hole[actor.me]=[12,28];
    difficult.push(P.timing(actor,river,{type:'call'}).ms);
  }
  assert.ok(sum(difficult)>sum(fold)*3);
  assert.ok(Math.min(...bluff)<Math.max(...strong));
  assert.ok(Math.max(...difficult)<=7000);
  assert.ok(fold.filter(ms=>ms<750).length>170);
});

test('Short stacks, side pots and split pots conserve chips with personality and presentation enabled',()=>{
  function play(present) {
    const random=seeded(994);
    return P.withRandom(random,()=>{
      const h=P.deal(2,[20,31,44,50],0);
      // The board is a royal flush. The last player's unmatched chips come back.
      h.full=[32,36,40,44,48];
      h.hole=[[0,1],[2,3],[4,5],[6,7]];
      const bots=h.stack.map((_,i)=>P.mkBot(P.person('pot-'+i,'Guest',2),4));
      bots.forEach((b,i)=>P.botStart(b,h,i));
      while(!h.over){
        const actor=bots[h.to], allowed=P.legal(h);
        const m=allowed.canRaise ? {type:'raise',amt:allowed.maxTo} : {type:'call'};
        if(present){P.timing(actor,h,m);P.impression(actor,h,m);}
        P.act(h,m.type,m.amt);
        assert.equal(sum(h.stack)+(h.over?0:h.pot),145);
      }
      assert.deepEqual(h.stack,h.start);
      bots.forEach(b=>P.botEnd(b,h));
      return {h,bots,next:random()};
    });
  }
  assert.deepEqual(play(true),play(false));
});

test('Open entrants carry stable profiles and mood across blind increases, seating changes and old saves',()=>{
  const run=saturday(), seats=Open.tables(run)[0], h=Open.deal(run,seats);
  const player=Open.bot(run,1,6);
  assert.equal(player.p.name,'Kes Ashford');
  assert.equal(Open.name(run,59),'Nix Lowry');
  assert.throws(()=>Open.remember(run,2,player),/Mismatched/);
  player.tilt=47;
  player.hot=2;
  player.memory=[{id:0,cue:'pressure',age:2}];
  Open.remember(run,1,player);
  run.round=92;
  run.entrants[1].table=2;
  const returned=Open.bot(run,1,6);
  assert.equal(returned.tilt,47);
  assert.deepEqual(P.mood(returned),P.mood(player));
  assert.deepEqual(returned.p,player.p);
  run.entrants[1].table=0;
  const old={h,names:seats.map(e=>Open.name(run,e.id)),bots:[null,...seats.slice(1).map(()=>({p:P.SOLID,f:'retired'}))],
    reads:[{st:0,theirs:'private'}],readSt:0};
  const restored=Open.unpack(old,run);
  assert.deepEqual(restored.h,h);
  assert.deepEqual(restored.reads,[{st:0}]);
  assert.equal(restored.readSt,0);
  assert.equal(restored.bots[1].p.id,'open-1');
  assert.deepEqual(P.mood(restored.bots[1]),P.mood(player));
  assert.equal(restored.bots[1].f,undefined);
  assert.deepEqual(Open.unpack(Open.pack(restored),run),restored);
});

test('Every simulated table reacts once per hand without a chip or entrant leak',()=>{
  const run=saturday();
  Open.round(run);
  assert.equal(sum(run.entrants.map(e=>e.chips)),120000);
  assert.ok(run.entrants.slice(1).every(e=>e.mood.hands===1));
  const alive=run.entrants.slice(1).filter(e=>e.chips>0);
  Open.round(run);
  assert.ok(alive.every(e=>e.mood.hands===2));
  assert.equal(sum(run.entrants.map(e=>e.chips)),120000);
});


// Deal the same three-bet pot to the button. Change only the previous public
// impression of the big blind. The two blinds bet and raise on a dry flop.
function pressure({tilt=0,condition='',read,age=0,skill=3,hidden=false,price=44}={}) {
  const h=P.withRandom(seeded(831),()=>P.deal(2,[300,300,300],0)),T=P.mkTable(3);
  h.full=[24,13,6,41,49];h.hole[0]=[32,33]; // 8s 5h 3d, TT
  const bot=P.mkBot({...P.SOLID,id:'test',skill,expression:.9,sql:7},3,
    {tilt,condition,memory:read?[{id:'bb',cue:read,age}]:[]});
  P.botStart(bot,h,0,['hero','sb','bb']);
  for(const [type,amt] of [['raise',6],['call'],['raise',18],['call'],['call'],['raise',14],['raise',price]]){
    const {to,board,street}=h;
    P.act(h,type,amt);P.track(T,h,to,type,board,street);
  }
  assert.equal(h.to,0);
  if(hidden){ h.hole[1]=h.hole[2]=h.full=undefined; }
  return P.withRandom(seeded(114),()=>Array.from({length:48},()=>P.decide(bot,h,T).type));
}

test('An attentive player can release an overpair to a passive raise, or pay a recent bluffer',()=>{
  const folds=options=>pressure(options).filter(x=>x==='fold').length;
  const quiet=folds({read:'passive'}),wild=folds({read:'bluff'});
  assert.ok(quiet>=36 && wild<=quiet-18,JSON.stringify({quiet,wild}));
  assert.ok(folds({read:'passive',price:28})<quiet);
  assert.ok(folds({read:'bluff',price:282})>wild+12);
  assert.ok(folds({read:'passive',age:9})<quiet);
  assert.ok(folds({read:'passive',skill:1})<quiet);
  assert.ok(folds({read:'passive',condition:'drinking'})<quiet);
  assert.ok(folds({read:'passive',tilt:100})<=quiet-15);
  assert.deepEqual(pressure({read:'passive'}),pressure({read:'passive',hidden:true}));
});

test('Even beginners value bet river quads. A shared board is not a private monster',()=>{
  const h=P.deal(2,[200,200],0);
  h.full=[48,49,24,13,6];
  while(!h.over&&h.street<3)P.act(h,'call');
  const b=P.mkBot(P.regulars(1)[3],2);
  P.botStart(b,h,h.to);
  h.hole[h.to]=[50,51];
  assert.equal(P.withRandom(()=>.99,()=>P.decide(b,h)).type,'raise');
  h.full=h.board=[48,49,50,51,44];h.hole[h.to]=[1,7];
  assert.equal(P.withRandom(()=>.99,()=>P.decide(b,h)).type,'check');
});


test('Recent impressions follow the person and expire. Folded and mucked cards give no evidence',()=>{
  function encounter(bot,id,reveal){
    const h=P.deal(2,[200,200],0);
    h.full=[24,13,6,41,47]; h.hole=[[32,33],[17,9]]; // missed straight draw
    P.botStart(bot,h,0,[bot.p.id,id]);
    while(h.street<3)P.act(h,'call');
    P.act(h,'raise',4);
    P.act(h,reveal?'call':'fold');
    if(!reveal)h.hole=h.score=undefined;
    P.botEnd(bot,h);
  }
  const p={...P.SOLID,skill:3,id:'watcher'};
  const b=P.mkBot(p,2);
  encounter(b,0,false);
  assert.ok(!b.memory.some(m=>m.cue==='bluff'));
  encounter(b,0,true);
  assert.deepEqual(b.memory[0],{id:0,cue:'bluff',age:0});
  const resumed=P.mkBot(p,3,JSON.parse(JSON.stringify(P.mood(b))));
  assert.deepEqual(resumed.memory,b.memory);
  const next=P.deal(2,[100,100,100],0);
  P.botStart(resumed,next,1,['stranger','watcher',0]);
  while(!next.over)P.act(next,'fold');
  P.botEnd(resumed,next);
  assert.deepEqual(resumed.memory[0],{id:0,cue:'bluff',age:1});
  assert.equal(b.memory[0].age,0);
  for(let i=0;i<12;i++)encounter(resumed,i+1,true);
  assert.ok(resumed.memory.length<=4);
  assert.ok(!resumed.memory.some(m=>m.id===0));
  for(let i=0;i<15;i++){
    const h=P.deal(2,[100,100],0);
    P.botStart(resumed,h,0);P.act(h,'fold');P.botEnd(resumed,h);
  }
  assert.deepEqual(resumed.memory,[]);
});

test('A rough session eases the visible read and a player protecting a win passes on marginal opens',()=>{
  const p={...P.SOLID,id:'pro',skill:3,sql:7,expression:.95,tilt:1,recovery:12};
  const sober=P.mkBot(p,6), tipsy=P.mkBot(p,6,{condition:'drinking'});
  assert.ok(P.circle(tipsy)<P.circle(sober));
  assert.equal(P.circle(P.mkBot({...p,sql:0},6,{condition:'drinking'})),0);
  const h=P.deal(2,Array(6).fill(200),0);
  const idx=P.CA.findIndex((a,i)=>{const pc=P.PCT[P.cls(a,P.CB[i])];return pc>.135&&pc<.16;});
  h.hole[3]=[P.CA[idx],P.CB[idx]];
  P.botStart(sober,h,3);
  const choice=()=>P.withRandom(()=>.5,()=>P.decide(sober,h).type);
  assert.equal(choice(),'raise');
  sober.protect=true;
  assert.equal(choice(),'fold');
  h.hole[3]=[48,49];
  assert.equal(choice(),'raise');
});

test('Winning a big pot can briefly widen a regular’s range, with no permanent change',()=>{
  const p={...P.SOLID,id:'winner',skill:3};
  const b=P.mkBot(p,6);
  const h=P.deal(2,Array(6).fill(200),0);
  const i=P.CA.findIndex((a,i)=>{const pc=P.PCT[P.cls(a,P.CB[i])]; return pc>.16&&pc<.178;});
  h.hole[3]=[P.CA[i],P.CB[i]];
  P.botStart(b,h,3);
  const choice=()=>P.withRandom(()=>.5,()=>P.decide(b,h).type);
  assert.equal(choice(),'fold');
  P.act(h,'raise',40);P.act(h,'raise',80);P.act(h,'fold');P.act(h,'fold');P.act(h,'fold');
  P.act(h,'fold');P.act(h,'raise',150);P.act(h,'fold');
  P.botEnd(b,h);
  assert.equal(b.hot,3);
  for(let hand=0;hand<=3;hand++){
    const next=P.deal(2,Array(6).fill(200),0);
    next.hole[3]=h.hole[3];
    P.botStart(b,next,3);
    const move=P.withRandom(()=>.5,()=>P.decide(b,next)).type;
    if(!hand)assert.equal(move,'raise');
    if(hand===3)assert.equal(move,'fold');
    while(!next.over)P.act(next,'fold');
    P.botEnd(b,next);
  }
});
