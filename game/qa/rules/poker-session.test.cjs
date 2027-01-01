'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const P=require('../../src/poker');
const S=require('../../src/poker_session');
const C=require('../../src/capital_poker');
const Chips=require('../../src/poker_chips');
const Engine=require('../../src/engine');
const room=require('../../src/poker_room');
function table(){
  const h=C.random({seed:742},()=>P.deal(2,[200,100,200],0));
  const names=['You','Jessa','Hask'],ids=[0,1,2];
  const bots=ids.map(i=>i?P.mkBot(P.person('open-'+i,names[i],2),3):null);
  for(const i of [1,2])P.botStart(bots[i],h,i,ids);
  const session={ids,h,names,bots,sessionKey:'fixture',handNo:11,bb:2,reads:[],moves:[],chips:Chips.start(h)};
  S.startStreet(session);
  return session;
}
test('A read survives the Open checkpoint and locks one player, draft, grade and impression',()=>{
  const a=table(), world={};
  assert.equal(S.target(a),1);
  assert.equal(S.choose(a,0,world),null);
  const c=S.choose(a,2,world);
  assert.equal(c.automatic,false);
  a.draft='SELECT 1';
  const b=C.unpack(C.pack(a));
  b.h.hole[2]=[0,1];
  b.h.full.reverse();
  assert.deepEqual(S.choose(b,2,world),c);
  assert.equal(b.draft,a.draft);
  assert.equal(S.choose(b,1,world),null);
  assert.ok(S.resolve(a,'correct'));
  assert.ok(S.resolve(b,'correct'));
  assert.deepEqual(a.reads,b.reads);
  assert.match(a.reads[0].tell,/^Hask looks /);
  assert.equal(S.resolve(b,'correct'),false);
  assert.equal(S.target(C.unpack(C.pack(b))),-1);
  assert.deepEqual(world,{});
});
test('A shove remains readable while facing it. A fold, stale street, prior all-in and pending turn do not qualify',()=>{
  const a=table();
  a.h.stack[1]=0;
  assert.equal(S.eligible(a,1),false);
  a.moves.push({seat:1,type:'raise',street:0,amount:99});
  assert.equal(S.target(a),1);
  a.h.out[2]=true;
  assert.equal(S.eligible(a,2),false);
  a.busy=true;
  assert.equal(S.target(a),-1);
  a.busy=false;
  S.choose(a,1,{});
  a.h.street++;
  assert.equal(S.resolve(a,'correct'),false);
  a.h.board=a.h.full.slice(0,3);
  S.startStreet(a);
  assert.equal(a.choice,null);
  assert.equal(S.eligible(a,1),false);
});
test('Mistakes spend the read and expose no tell. Partial answers give only a broad impression',()=>{
  for(const [grade,err] of [['wrong',''],['wrong','syntax error'],['partial','']]){
    const s=table();
    S.choose(s,1,{});
    assert.ok(S.resolve(s,grade,'SELECT 1',err));
    assert.equal(S.choose(s,2,{}),null);
    assert.equal(s.reads[0].name,'Jessa');
    if(grade==='partial')assert.match(s.reads[0].tell,/uneasy|fairly comfortable|hard to judge/);
    else assert.equal(s.reads[0].tell,'');
  }
});
test('A read spends the whole hand through the river, including saved and automatic reads',()=>{
  for(const [grade,err,automatic] of [['correct','',true],['correct'],['wrong'],['partial'],['wrong','syntax error']]){
    const s=table();
    const choice=S.choose(s,1,{});
    choice.automatic=!!automatic;
    assert.ok(S.resolve(s,grade,automatic?'':'SELECT 1',err));
    for(const hand of [s,C.unpack(C.pack(s))]){
      for(const street of [1,2,3]){
        hand.h.street=street;
        hand.h.board=hand.h.full.slice(0,street+2);
        S.startStreet(hand);
        assert.equal(S.eligible(hand,2),false);
        assert.equal(S.choose(hand,2,{}),null);
        assert.equal(hand.reads.length,1);
        assert.equal(hand.reads[0].st,0);
      }
    }
  }
});
test('Older Open reads and spent street markers each block a later read without erasing history',()=>{
  for(const saved of [{readSt:0},{reads:[{st:0},{st:1}]}]){
    const s=table();
    Object.assign(s,saved);
    s.h.street=2;
    s.h.board=s.h.full.slice(0,4);
    const resumed=C.unpack(C.pack(s));
    S.startStreet(resumed);
    assert.equal(S.choose(resumed,1,{}),null);
    assert.deepEqual(resumed.reads,s.reads);
  }
});
test('Opening a question without submitting it does not spend the next street’s opportunity',()=>{
  const s=table();
  assert.ok(S.choose(s,1,{}));
  s.h.street=1;
  s.h.board=s.h.full.slice(0,3);
  S.startStreet(s);
  assert.ok(S.choose(s,2,{}));
  assert.ok(S.resolve(s,'correct'));
  assert.equal(s.readSt,1);
});

test('An eliminated opponent does not ask the dealer for another hand',()=>{
  const gesture='Lorn raps the table sharply.';
  const bot={me:1,hands:1,visible:3,p:{reaction:'impatient'}};
  const hand={over:true,start:[2000,2000],stack:[4000,0]};
  assert.equal(S.reaction(bot,hand,gesture),gesture);
  hand.stack=[3900,100];
  assert.equal(S.reaction(bot,hand,gesture),gesture+' “Come on. Deal.”');
  assert.equal(S.reaction(bot,hand,gesture,true),gesture,'a player taking a break does not request a deal');
  hand.over=false;
  assert.equal(S.reaction(bot,hand,gesture),gesture);
});
test('Every Circle serves a stable, isolated and gradable Northline question',async()=>{
  Engine.init(await require('sql.js/dist/sql-asm.js')(),require('../../src/world'));
  for(let i=0;i<=8;i++){
    const task=P.readForm(i,9478);
    assert.equal(task.sql,P.readForm(i,9478).sql);
    assert.equal(Engine.grade(task,task.sql).grade,'correct');
    assert.equal(Engine.grade(task,'SELECT 1').grade,'wrong');
  }
});
function cash(world,r=1){
  const s={r,table:0,bb:P.ROOM[r-1].bb,stacks:[200],btn:0,sessionKey:'visit'};
  S.lineUp(s,room.lineup(world,r),world,[]);
  return s;
}
test('a short stack spends only its remaining reserve and cannot buy back indefinitely',()=>{
  const world={calendar:{seed:21,elapsedMs:0}},s=cash(world);
  const row=s.rows[0], key='p:'+row.id;
  s.stacks[1]=8;
  s.pockets[1].reserve=58;
  const before=s.pockets[1].bought;
  S.storeCash(s,world);
  assert.equal(world.cardRooms[key].rest,0);
  const saved=structuredClone(world);
  assert.equal(S.visit(world,row,2).stack,66);
  assert.deepEqual(world,saved,'pricing does not spend the reserve');
  S.lineUp(s,s.rows,world,[]);
  assert.equal(s.stacks[1],66);
  assert.equal(s.pockets[1].bought,before+58);
  assert.equal(s.pockets[1].reserve,0);
  s.stacks[1]=0;
  S.storeCash(s,world);
  const rest=S.breakLeft(world,row.id);
  assert.ok(rest>=8 && rest<=20);
  room.pin(world,1,0,s.rows);
  assert.ok(room.lineup(world,1).some(p=>p.id===row.id));
  const notes=[];
  S.lineUp(s,room.next(world,1,0,s.rows),world,notes);
  assert.ok(notes.some(line=>line.includes('broke')));
  assert.ok(!s.ids.includes(row.id));
  room.release(world);
  assert.ok(!room.lineup(structuredClone(world),1).some(p=>p.id===row.id));
  S.storeCash(cash(world,2),world);
  assert.equal(S.breakLeft(world,row.id),rest);
  for(let i=0;i<rest;i++)S.storeCash(s,world);
  assert.equal(S.breakLeft(world,row.id),0);
  assert.equal(S.visit(world,row,2).trip,1);
  assert.ok(S.visit(world,row,2).stack>=80);
});
test('hand history seats the replacement after the departing player has left',()=>{
  const world={calendar:{seed:2752,elapsedMs:21*5400000/24}},s=cash(world);
  const [out,stay,join]=s.rows;
  S.lineUp(s,[out,stay],world,[]);
  const log=[];
  S.lineUp(s,[stay,join],world,log);
  log.unshift('You check.');
  const text=require('../../src/menu_activity_games').pokerRecord({
    hand:P.deal(s.bb,s.stacks,s.btn),number:2,names:s.names,log,reads:[]
  });
  assert.ok(text.endsWith(out.name+' cashes out.\n'+join.name+' takes a seat.\nYou check.'),text);
});
test('simultaneous busts leave a playable table with funded seats and unique identities',()=>{
  const world={calendar:{seed:2752,elapsedMs:21*5400000/24}},s=cash(world);
  assert.equal(s.rows.length,5);
  for(let i=1;i<s.ids.length;i++){s.stacks[i]=0;s.pockets[i].reserve=0;}
  S.storeCash(s,world);
  S.lineUp(s,room.next(world,1,0,s.rows),world,[]);
  assert.equal(s.rows.length,5);
  assert.equal(new Set(s.positions).size,6);
  assert.equal(new Set(s.ids).size,6);
  assert.ok(s.stacks.every(v=>v>=40));
  assert.ok(s.pockets.slice(1).every(p=>p.trip===0));
  assert.ok(s.rows.every(p=>p.id.startsWith('reserve-')));
  assert.equal(Object.values(world.cardRooms).filter(p=>p.rest>0).length,5);
});
test('a traveler has a capped stake and a returning winner can protect their profits',()=>{
  const world={calendar:{seed:1}}, s=cash(world);
  const row=s.rows[0],id=row.id;
  const traveler=S.visit(world,{...row,maxBuy:42},2);
  assert.equal(traveler.stack+traveler.reserve,42);
  world.cardRooms={['p:'+id]:{day:0,bb:2,stack:144,mood:{tilt:19}}};
  assert.equal(S.visit(world,row,2).stack,144,'old saves retain playable stacks');
  s.stacks[1]=s.pockets[1].bought+80;
  S.storeCash(s,world);
  S.lineUp(s,s.rows,world,[]);
  assert.equal(s.bots[1].protect,true);
  assert.equal(s.stacks[1]-s.pockets[1].bought,80);
  const next={calendar:{seed:12}}, winner=cash(next);
  winner.stacks[1]=winner.pockets[1].bought+120;
  winner.bots[1].hands=6;
  S.storeCash(winner,next);
  assert.ok(S.breakLeft(next,winner.ids[1])>0,'a winner can take profit and leave');
  next.calendar.elapsedMs=5400000;
  assert.equal(S.breakLeft(next,winner.ids[1]),0);
});
test('Lineup quote changes with the roster and saved stacks, notes stay private, returning seats keep their chips and mood',()=>{
  const world={calendar:{seed:21,elapsedMs:0}}, a={}, b={};
  const rows=room.lineup(world,1);
  const quote=S.signature(world,rows,2);
  const s={bb:2,stacks:[200],btn:0,sessionKey:'first',moves:[]};
  S.lineUp(s,rows,world,[]);
  s.stacks[1]=225;
  s.bots[1].tilt=60;
  S.storeCash(s,world);
  assert.notEqual(S.signature(world,rows,2),quote);
  assert.notEqual(S.signature(world,rows,2),S.signature(world,rows.slice(1),2));
  const saved=JSON.parse(JSON.stringify(world));
  assert.equal(S.visit(saved,rows[0],2).stack,225);
  assert.equal(S.visit(saved,rows[0],2).mood.tilt,60);
  S.observe(s,a);
  S.note(a,rows[0].id,'x'.repeat(180));
  assert.equal(S.savedNote(a,rows[0].id).length,160);
  assert.equal(S.savedNote(b,rows[0].id),'');
  assert.match(S.lines(a,rows[0].id)[0],/^1 hand/);
  assert.deepEqual(S.lines(b,rows[0].id),['First meeting at the table.']);
  S.lineUp(s,rows.slice(1),world,[]);
  assert.equal(s.ids[1],rows[1].id);
  assert.equal(s.positions[1],rows[1].seat);
  S.lineUp(s,rows,world,[]);
  assert.equal(s.stacks[1],225);
  assert.equal(s.bots[1].tilt,60);
  saved.calendar.elapsedMs+=5400000;
  assert.equal(S.visit(saved,rows[0],2).mood,null);
});
