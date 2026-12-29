'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {sourcePath}=require('../source.cjs');
const PokerRoom=require('../../src/poker_room');
const Clock=require('../../src/world_calendar');
const Interiors=require('../../src/interiors');
const Adventurers=require('../../src/adventurers');
const NpcAppearance=require('../../src/npc_appearance');
const LandmarkFootprints=require('../../src/landmark_footprints');
const Buildings=require(sourcePath('buildings'));
const Movement=require(sourcePath('movement'));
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
      assert.ok(rows.length>=2 && rows.length<=5);
      if(hour===7)assert.ok(rows.length<=3);
      if(hour===21)assert.ok(rows.length>=4);
    }
  }
  assert.deepEqual(seats(structuredClone(peak)),tables);
});

test('the same people retain their chairs across an in-hand clock jump and leave one at a time',()=>{
  const world=at(21),account={worlds:[world,at(7)],world:0};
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
