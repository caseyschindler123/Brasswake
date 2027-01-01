'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {sourcePath}=require('../source.cjs');
const PokerRoom=require('../../src/poker_room');
const PokerSession=require('../../src/poker_session');
const Clock=require('../../src/world_calendar');
const Interiors=require('../../src/interiors');
const Adventurers=require('../../src/adventurers');
const NpcAppearance=require('../../src/npc_appearance');
const LandmarkFootprints=require('../../src/landmark_footprints');
const Buildings=require(sourcePath('buildings'));
const Movement=require(sourcePath('movement'));
const Poker=require('../../src/poker');
test('presets price the pot after matching the bet and respect stack and reopening',()=>{
  for(let limps=0;limps<=3;limps++){
    const hand=Poker.deal(2,Array(6).fill(200),0);
    for(let i=0;i<limps;i++)Poker.act(hand,'call');
    assert.equal(PokerSession.wager(hand,1),7+2*limps);
  }
  const h=Poker.deal(2,Array(6).fill(200),0);
  Poker.act(h,'raise',6);
  assert.equal(PokerSession.wager(h,1),21);
  Poker.act(h,'call');
  assert.equal(PokerSession.wager(h,1),27);
  while(h.to!==h.sbp)Poker.act(h,'fold');
  assert.equal(PokerSession.wager(h,1),26);
  Poker.act(h,'call');
  assert.equal(PokerSession.wager(h,1),30);
  Poker.act(h,'call');
  assert.equal(h.street,1);
  assert.equal(PokerSession.wager(h,1.25),30);
  assert.equal(PokerSession.wager(h,1.5),36);
  h.stack[h.to]=9;
  assert.equal(PokerSession.wager(h,1.5),9);
  h.open[h.to]=false;
  assert.equal(PokerSession.wager(h,1),null);
});

test('cash top-ups debit once at settlement and protect a failed save, short purse and Open',()=>{
  for(const stack of [160,0]){
    const session={r:1,bb:2,h:{over:true},settled:true,stacks:[stack],buy:200};
    const actor={gold:500,casino:{r:1,stack}};
    const start=structuredClone({session,actor});
    for(const change of [{open:true},{settled:false},{h:{over:false}}])
      assert.equal(PokerSession.topUp({...session,...change},actor,()=>true),false);
    assert.equal(PokerSession.topUp(session,{...actor,gold:0},()=>true),false);
    assert.equal(PokerSession.topUp(session,actor,()=>false),false);
    assert.deepEqual({session,actor},start);
    let snapshot;
    assert.ok(PokerSession.topUp(session,actor,()=>{snapshot=structuredClone(actor);return true;}));
    assert.deepEqual(actor,snapshot);
    assert.equal(actor.gold+actor.casino.stack,500+stack);
    assert.equal(session.buy,400-stack);
    assert.equal(session.stacks[0],200);
    assert.equal(PokerSession.topUp(session,actor,()=>true),false);
    assert.equal(PokerSession.shortfall({...session,stacks:[230]}),0);
  }
});

test('hourly full table rates and multiple empty seats use live eligible lineups',()=>{
  for(const [hour,percent] of [[0,65],[5,50],[9,75],[17,90],[20,95]]){
    const totals=Array.from({length:100},(_,i)=>PokerRoom.attendance(hour,i));
    assert.equal(totals.filter(n=>n===5).length,percent);
  }
  for (let day=0;day<60;day++){
    const world=at(24*day+21);
    const before=seats(world);
    world.cardRooms=Object.fromEntries(before.flatMap(rows=>rows.slice(0,2).map(row=>['p:'+row.id,{day,rest:8}])));
    const after=seats(world);
    assert.deepEqual(after.map(rows=>rows.length),before.map(rows=>rows.length));
    assert.ok(after.flat().every(row=>!PokerSession.breakLeft(world,row.id)));
    assert.equal(new Set(after.flat().map(p=>p.name)).size,after.flat().length);
  }
  const world=at(21),rows=PokerRoom.lineup(world,1);
  const next=PokerRoom.next(world,1,0,[rows[2]]);
  assert.equal(next.length,5);
  assert.equal(next[2].id,rows[2].id);
  assert.deepEqual(next.map(r=>r.seat),[1,2,3,4,5]);
});

const at=hour=>({calendar:{elapsedMs:hour*Clock.DAY/24,seed:2752}});
const seats=world=>Array.from({length:12},(_,i)=>PokerRoom.lineup(world,Math.min(8,i+1),Math.max(0,i-7)));

test('all twelve weekday games can fill sixty chairs without borrowing a player or service contact',()=>{
  const peak=at(21), tables=seats(peak);
  assert.deepEqual(tables.map(rows=>rows[0].bb),[2,4,10,20,50,100,200,500,2,10,50,200]);
  assert.equal(new Set(tables.flat().map(row=>row.id)).size,60);
  assert.equal(new Set(tables.flat().map(row=>row.name)).size,60);
  for(const table of tables)assert.deepEqual(table.map(row=>row.seat),[1,2,3,4,5]);
  for(let hour=0;hour<24;hour++){
    for(const rows of seats(at(hour))){
      assert.ok(rows.length>=(hour<9?3:4) && rows.length<=5);
      if(hour===21)assert.ok(rows.length>=4);
    }
  }
  assert.deepEqual(seats(structuredClone(peak)),tables);
});

test('the same people retain their chairs across an in-hand clock jump and leave one at a time',()=>{
  const world=at(21),account={worlds:[world,at(5)],world:0};
  const rows=PokerRoom.lineup(account,1);
  PokerRoom.pin(account,1,0,rows);
  world.calendar.elapsedMs+=Clock.DAY*10/24;
  assert.deepEqual(PokerRoom.lineup(account,1),rows);
  account.world=1;
  assert.ok(PokerRoom.lineup(account,1).length<=3);
  account.world=0;
  let last=rows;
  for(let i=0;i<8;i++){
    const next=PokerRoom.next(account,1,0,last);
    assert.ok(last.filter(p=>!next.some(q=>q.id===p.id&&q.seat===p.seat)).length<=1);
    assert.equal(new Set(next.map(p=>p.seat)).size,next.length);
    assert.equal(new Set(next.map(p=>p.id)).size,next.length);
    last=next;
  }
  assert.ok(last.length<=3);
  PokerRoom.release(account);
  assert.deepEqual(last.map(p=>p.id).sort(),PokerRoom.lineup(account,1).map(p=>p.id).sort());
});

test('only off-duty residents and solvent, lodged travelers can appear at their own game',()=>{
  const world=at(21), traveler=Adventurers.fresh(1,1);
  Object.assign(traveler,{lodged:true,at:[9,8],purse:8,bank:32});
  world.adventurers={people:[traveler]};
  const before=structuredClone(traveler);
  const visitor=PokerRoom.visitor(traveler,1,0);
  assert.equal(visitor.maxBuy,40);
  assert.equal(visitor.name,Adventurers.describe(traveler).name);
  assert.deepEqual(NpcAppearance.describe(visitor.actor),NpcAppearance.describe({...visitor.actor,adventurer:traveler}));
  assert.equal(visitor.actor.adventurer.purse,undefined);
  assert.notEqual(PokerRoom.visitor({...traveler,life:1},1,0).id,visitor.id);
  for(const bad of [{bank:31},{hp:0},{at:null},{lodged:false},{voyage:{}},{hunt:2},{pursuit:{}},{scene:2},{leg:1},{region:3}])
    assert.equal(PokerRoom.visitor({...traveler,...bad},1,0),null);
  const e={r:1,hidden:true,sub:'Townsfolk',name:'Weaver',pokerOrigin:{kind:'folk',name:'Weaver',r:1,x:8,y:10}};
  const register=extra=>PokerRoom.residents(world,[{slot:1,e:{...e,...extra},asleep:true}]);
  register({});
  const observed=[];
  for(let i=0;i<10;i++){
    world.calendar.elapsedMs+=Clock.DAY;
    observed.push(...PokerRoom.lineup(world,1));
  }
  const locals=observed.filter(p=>p.role==='Town resident');
  assert.ok(locals.length>1);
  assert.ok(new Set(locals.map(p=>p.seat)).size>1);
  for(const p of locals)assert.deepEqual(NpcAppearance.describe(p.actor),NpcAppearance.describe(e.pokerOrigin));
  assert.ok(observed.some(p=>p.id===visitor.id));
  for(const bad of [{hidden:false},{busy:true},{station:'poker'},{quest:1},{lessonRole:'tamsin'}]){
    register(bad);
    assert.ok(PokerRoom.lineup(world,1).every(p=>p.role!=='Town resident'));
  }
  assert.deepEqual(traveler,before);
});

function cashVisit(hour=7,id=1) {
  const roster=Adventurers.normalize(null,1),a=roster.people[id];
  const world={...at(hour),adventurers:roster};
  Object.assign(a,{at:[9,8],wait:90,leg:4,returning:true,lodged:false,purse:8,bank:32});
  const chairs=Array.from({length:6},(_,pokerSeat)=>({r:a.region,pokerSeat,pokerTable:0,hidden:true}));
  const src=fs.readFileSync(sourcePath('scene_venues'),'utf8');
  const hooks=vm.runInNewContext(src+'\n({beginPokerVisit,endPokerVisit,pokerSeated,seatPokerChairs})',{
    host:{pokerAccount:()=>world},world:{pokerChairs:chairs},CapitalPoker:{weekend:()=>null},
    PokerRoom,NpcAppearance});
  return {world,a,chairs,...hooks};
}

test('a funded arrival claims one visible cash seat using the same identity on the felt and street',()=>{
  const {world,a,chairs,beginPokerVisit,endPokerVisit,pokerSeated}=cashVisit();
  const before=JSON.stringify(world);
  const quote=()=>PokerSession.signature(world,PokerRoom.lineup(world,1),2);
  const original=quote();
  assert.ok(PokerRoom.canVisit(a,1));
  assert.equal(PokerRoom.visitor(a,1,0),null,'planning a homeward leg is not arrival');
  assert.ok(beginPokerVisit(a));
  assert.ok(beginPokerVisit(a),'repeated arrival cannot duplicate a seat');
  assert.ok(pokerSeated(a));
  assert.notEqual(quote(),original);
  const rows=PokerRoom.lineup(world,1),live=rows.filter(row=>row.role==='Adventurer');
  assert.equal(live.length,1);
  const [guest]=live;
  assert.equal(guest.name,Adventurers.describe(a).name);
  assert.equal(guest.id,'traveler-1-0');
  assert.equal(guest.seat,2);
  assert.equal(guest.actor.adventurer.bank,undefined);
  assert.equal(chairs[0].hidden,true,'the player chair stays free');
  assert.equal(chairs[2].pokerId,guest.id);
  assert.equal(chairs[2].name,guest.name);
  assert.equal(chairs[2].npcLook.key,JSON.stringify(NpcAppearance.describe(guest.actor)));
  assert.equal(JSON.stringify(world),before);
  assert.equal(PokerSession.signature(world,PokerRoom.lineup(structuredClone(world),1),2),original);
  const pk={bb:2,btn:0,sessionKey:'cash-visit',stacks:[100]};
  PokerSession.lineUp(pk,rows,world,[]);
  const seat=pk.ids.indexOf(guest.id);
  assert.equal(pk.names[seat],guest.name);
  assert.equal(pk.stacks[seat],40);
  assert.ok(pk.bots[seat]);
  PokerRoom.pin(world,1,0,rows);
  endPokerVisit(a);
  assert.ok(pokerSeated(a),'keep a pinned opponent until the deal finishes');
  assert.deepEqual(PokerRoom.lineup(world,1),rows);
  const next=PokerRoom.next(world,1,0,rows);
  assert.equal(next.filter(p=>!rows.some(old=>p.id===old.id)).length,1);
  assert.ok(!next.some(p=>p.id===guest.id));
  PokerRoom.release(world);
  assert.equal(quote(),original);
  assert.equal(JSON.stringify(world),before);
});

test('visitors take turns without displacing the first regular, borrowing a gallery identity or filling the player seat',()=>{
  const {world,chairs,beginPokerVisit,endPokerVisit,pokerSeated}=cashVisit(5);
  const original=PokerRoom.lineup(world,1);
  const group=[3,1,2,4].map(id=>Object.assign(world.adventurers.people[id],
    {at:[9,8],wait:120,purse:40,bank:0}));
  const count=original.length-1;
  for(const [i,a] of group.entries()){
    assert.equal(beginPokerVisit(a),i<count);
    assert.equal(pokerSeated(a),i<count);
  }
  const rows=PokerRoom.lineup(world,1);
  assert.equal(rows.length,original.length);
  assert.equal(rows[0].id,original[0].id);
  assert.deepEqual(rows.slice(1).map(p=>p.actor.adventurer.id),group.slice(0,count).map(a=>a.id));
  assert.equal(chairs[0].hidden,true);
  endPokerVisit(group[0]);
  assert.equal(pokerSeated(group[0]),false);
  assert.ok(beginPokerVisit(group[count]));
  assert.equal(new Set(PokerRoom.lineup(world,1).map(p=>p.name)).size,original.length);
  const capital=cashVisit(21,115);
  capital.a.bank=10000;
  const gallery=seats(capital.world).slice(8);
  assert.ok(capital.beginPokerVisit(capital.a));
  assert.deepEqual(seats(capital.world).slice(8),gallery);
  assert.equal(PokerRoom.canVisit({...capital.a,id:116},8),false);
});

test('visits reject stale, insolvent and ineligible travelers, preserve all other games and expire on departure',()=>{
  const {world,a,chairs,beginPokerVisit,endPokerVisit,pokerSeated,seatPokerChairs}=cashVisit(21);
  const old=seats(world);
  for(const bad of [{bank:31},{hp:0},{corpse:{}},{voyage:{}},{landing:[0,0]},{hunt:1},{pursuit:{}},
    {scene:1},{rb:true},{region:3},{id:7},{id:128}])assert.equal(PokerRoom.canVisit({...a,...bad},1),false);
  assert.equal(beginPokerVisit({...a}),false,'a matching id outside the active roster does not own this visit');
  for(const flags of [{wait:0},{at:null},{lodged:true}]){
    const saved={...a};
    Object.assign(a,flags);
    assert.equal(beginPokerVisit(a),false);
    Object.assign(a,saved);
  }
  assert.ok(beginPokerVisit(a));
  assert.deepEqual(seats(world).slice(1),old.slice(1));
  endPokerVisit(a);
  assert.equal(pokerSeated(a),false);
  assert.deepEqual(seats(world),old);
  assert.ok(beginPokerVisit(a));
  a.wait=0;
  seatPokerChairs(chairs);
  assert.equal(pokerSeated(a),false);
  assert.deepEqual(seats(world),old);
  a.wait=60;
  assert.deepEqual(seats(world),old,'a later break cannot revive a completed visit');
});

const directions=[[1,0],[-1,0],[0,1],[0,-1]];
test('card room refreshment tables leave a clear step in front of every dealer',()=>{
  const src=fs.readFileSync(sourcePath('scene_regional_shops'),'utf8');
  const layout=src.slice(src.indexOf('const cardRooms='),src.indexOf('for(const [r,plan] of Object.entries(cardRooms)'));
  const rooms=vm.runInNewContext(layout+'\ncardRooms');
  for(let r=2;r<=8;r++){
    for(const {key,dealer:[x,y]} of Interiors.casinoFor(r).stations){
      for(const [art,u,v,w,h] of rooms[r]){
        const dx=Math.max(u-x-.5,0,x+.5-u-w),dy=Math.max(v-y-1.5,0,y+1.5-v-h);
        assert.ok(Math.hypot(dx,dy)>Movement.radius,r+' '+art+' blocks '+key);
      }
    }
  }
});

test('six chairs and three staffed stations fit the existing ground footprints',()=>{
  for(let r=1;r<=8;r++){
    const {stations,w,h}=Interiors.casinoFor(r);
    const shape=LandmarkFootprints.compile('casino-'+r);
    assert.equal(stations[0].seats.length,6);
    if(r>1){
      const district=require('../../src/regional_walks')[r];
      const grid=district.buildings['casino-'+r].grid;
      for(const [x,y] of stations[0].seats)assert.equal(grid[y*w+x],String(Buildings.FLOOR),
        'region '+r+' would move poker chair from a wall at '+x+','+y);
      const {table:[x,y],dealer}=stations[0];
      for(const dx of [-1.15,1.15])for(const dy of [-1.37,-.09])
        assert.equal(grid[Math.floor(y+dy+1e-8)*w+Math.floor(x+dx)],String(Buildings.FLOOR),
          'region '+r+' table overlaps wall');
      assert.ok(dealer[1]+.5-(y-.09)>Movement.radius,'clear dealer approach');
    }
    const cells=stations.flatMap(s=>[s.dealer,...s.footprint,...s.seats]);
    const occupied=new Set(cells.map(([x,y])=>y*w+x));
    assert.equal(occupied.size,cells.length);
    for(const [x,y] of cells)assert.ok(LandmarkFootprints.footInside(shape,x,y));
    const reachable=new Set(),queue=[[Math.floor(w/2),h-2]];
    for(const [x,y] of queue){
      const i=y*w+x;
      if(x<0||y<0||x>=w||y>=h||occupied.has(i)||reachable.has(i)||!LandmarkFootprints.footInside(shape,x,y))continue;
      reachable.add(i);
      for(const [dx,dy] of directions)queue.push([x+dx,y+dy]);
    }
    for(const [x,y] of [...stations.map(s=>s.dealer),stations[0].seats[0]])
      assert.ok(directions.some(([dx,dy])=>reachable.has((y+dy)*w+x+dx)));
  }
});

test('the measured Tallyport refit keeps the player chair in the poker bay and its door clear',()=>{
  const read=name=>fs.readFileSync(sourcePath(name),'utf8');
  const {measuredStaff,measuredProtected,measuredLevel}=vm.runInNewContext(
    read('measured_floor')+'\n'+read('scene_tallyport_layout')+'\n({measuredStaff,measuredProtected,measuredLevel})',
    {Movement,Buildings,LandmarkFootprints,chartSteps:directions,
      sit(m,e,x,y){e.x=x;e.y=y;m.occ.set(y*m.w+x,e);}});
  const spec=require('../../src/tallyport_plan').buildings.find(b=>b.id===5);
  const b={x:0,y:0,w:spec.w,h:spec.h},ground=spec.levels[0];
  measuredLevel(b,spec,ground,'casino-1');
  const m={w:b.w,solid:new Uint8Array(b.w*b.h),occ:new Map()};
  for(const [,x,y,w,h] of ground.fit)
    for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++)m.solid[v*b.w+u]=1;
  const entries=Interiors.casino.stations.flatMap(s=>[[{station:s.key},s.dealer],
    ...s.seats.map((old,i)=>[{venueSeated:true,pokerSeat:s.key==='poker'?i:undefined},old])]);
  const reserved=measuredProtected(m,b);
  measuredStaff(m,b,entries,reserved);
  assert.equal(m.occ.size,entries.length);
  for(const [index,e] of m.occ){
    assert.ok(!reserved.has(index));
    if(e.pokerSeat!=null)assert.ok(e.x<5&&e.y<5,'chair outside the poker bay');
  }
});
