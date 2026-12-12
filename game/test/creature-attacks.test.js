'use strict';

const {test}=require('node:test');
const assert=require('node:assert/strict');
const Live=require('../src/live_combat');
const Dungeons=require('../src/dungeons');
const Camps=require('../src/wilderness_camps');
const Content=require('../src/quests');
const {attacks}=Live;
const owner={round:1};
const select=(species,name='',role='',extra={})=>attacks.select({species,name,kind:'mon',...extra},{},Live.profile({role,name}));
const clear=(...coords)=>Live.clearLine(...coords,()=>false);
const flight=(attack,a=[0,0],b=[5,0])=>attacks.release(attack,a,b,{},owner);

test('ranged is selective and the big fireball has an independent close attack',()=>{
  const dragon=select('ashwing-dragon','Ashwing Dragon','caster');
  assert.equal(attacks.choose(dragon,4).style,'fire');
  assert.equal(attacks.choose(dragon,2).type,'cone');
  assert.equal(select('rivet-thrower','Rivet Thrower','skirmisher').magic,false);
  assert.equal(select('paper-moth','Paper Moth','caster').type,'contact');
  assert.equal(select('l12','Frost Giant','brute').type,'contact');
  assert.equal(select('l21','Winter Wolf','skirmisher'),null);
  assert.equal(select('s4','Horse','caster',{kind:'stock'}),null);
});

test('shots use release direction, resolve at arrival, and respect sealed corners',()=>{
  const arrow=select('l16','Skeleton Archer','skirmisher');
  const straight=flight(arrow);
  assert.equal(attacks.advance(straight,.1,[5,0],clear),'');
  assert.equal(attacks.advance(straight,.3,[5,0],clear),'hit');
  assert.equal(straight.round,0);
  const aimed=attacks.aim(arrow,[0,0],[2,0],[0,3]);
  assert.ok(aimed[1]>2,'aim leads steady lateral movement');
  assert.equal(attacks.advance(flight(arrow,[0,0],aimed),Math.hypot(...aimed)/arrow.speed,aimed,clear),'hit');
  assert.equal(attacks.advance(flight(arrow),1,[5,1],clear),'end');
  const walls=(...c)=>Live.clearLine(...c,(x,y)=>x===3&&y===0);
  assert.equal(attacks.advance(flight(arrow),1,[5,0],walls),'end');
  const corner=(...c)=>Live.clearLine(...c,(x,y)=>x===1&&y===0);
  assert.equal(attacks.advance(flight(arrow,[0,0],[4,4]),1,[3,3],corner),'end');
});

test('a fireball bursts on cover on the near side and ice or lightning can be dodged',()=>{
  const dragon=select('ashwing-dragon','Ashwing Dragon','caster');
  const wall=(...c)=>Live.clearLine(...c,(x,y)=>x===4&&y===0);
  assert.equal(attacks.advance(flight(dragon),1,[4.15,.1],wall),'end');
  assert.equal(attacks.advance(flight(dragon),1,[3.35,.6],wall),'hit');
  const ice=select('glacier-seer','Glacier Seer','caster');
  assert.equal(attacks.advance(flight(ice),2,[5,1],clear),'end');
  const line=flight(select('d62','Crystal Seer','caster'));
  assert.equal(attacks.advance(line,.05,[5,0],clear),'');
  assert.equal(attacks.advance(line,.11,[5,0],wall),'end');
  const mark=flight(select('l30','Cloaked Archivist','caster'));
  assert.equal(attacks.advance(mark,.2,[5,0],clear),'');
  assert.equal(attacks.advance(mark,.3,[5,2],clear),'end');
});

test('all eight dungeon builders expose shootable lanes beside opaque cover',()=>{
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const map=Dungeons.build(r,f);
    const opaque=(x,y)=>x<0||y<0||x>=map.w||y>=map.h||
      (map.opaque?!!map.opaque[y*map.w+x]:map.tiles[y*map.w+x]===Dungeons.WALL);
    const sight=(...coords)=>Live.clearLine(...coords,opaque);
    const arrow=select('l16','Skeleton Archer','skirmisher');
    let lane;
    for(let y=2;y<map.h-2&&!lane;y++)for(let x=2;x<map.w-7&&!lane;x++){
      if([0,1,2,3,4].every(d=>!opaque(x+d,y))&&opaque(x+5,y))lane=[x,y];
    }
    assert.ok(lane,`r${r}f${f} has a lane and cover`);
    const [x,y]=lane;
    assert.equal(attacks.advance(flight(arrow,lane,[x+4,y]),1,[x+4,y],sight),'hit');
    assert.equal(attacks.advance(flight(arrow,lane,[x+6,y]),1,[x+6,y+1],sight),'end');
    for(const e of map.entities.filter(e=>e.species)){
      assert.ok(Dungeons.species[e.species],e.species);
      if(e.tutorial||e.mastery||e.deepBoss||e.lieutenant||e.kind==='keeper')
        assert.equal(attacks.select(e,Dungeons.combatProfile(e),Live.profile(e)),null);
    }
  }
  assert.deepEqual(Object.keys(Camps.sites).sort(),[
    'H1','L1a','L2a','L2b','L3a','L3b','L4a','L5a','L5b','L6a','L6b','L7a','L7b','L8a',
  ]);
  assert.equal(Content.REGIONS.length,8);
});
