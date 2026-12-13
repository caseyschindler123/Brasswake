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

test('Circle IV pilot separates physical rank, SQL, training and reward danger',()=>{
  const pilot=[
    ['b401',65,131,0,53,71,24,3,3.45,1.65,.60,4.05],
    ['b402',66,110,0,46,62,12,40,3.80,2.45,.53,3.00],
    ['b403',67,101,0,39,53,8,0,5,.80,.36,2.18],
    ['b404',65,74,18,57,77,4,19,2.05,2.20,1.04,4.10],
  ];
  for(const [id,...expected] of pilot){
    const encounter=Dungeons.combatProfile({kind:'mon',r:4,inst:{tpl:id}});
    const p=encounter.combat;
    assert.deepEqual([p.rank,p.hp,p.mana,p.low,p.high,p.armor,p.ward,p.speed,p.notice,p.windup,p.interval],expected,id);
    assert.equal(encounter.sql,4);
    assert.notEqual(encounter.diff,p.rank);
    assert.notEqual(encounter.trainingDifficulty,p.rank);
    assert.ok(Dungeons.combatProfile({kind:'mon',r:4,inst:{tpl:id,elite:true}}).combat.hp>p.hp);
    assert.equal(Dungeons.combatProfile({kind:'guard',r:4,inst:{tpl:id},tutorial:true}).combat,null);
  }
  assert.equal(Dungeons.combatProfile({kind:'mon',r:4,inst:{tpl:'b401'}}).diff,44);
  assert.equal(Dungeons.combatProfile({kind:'mon',r:1,inst:{tpl:'b102'}}).combat,null);
  assert.equal(Dungeons.combatProfile({kind:'mon',r:8,species:'borrowers-wraith',mastery:true}).combat,null);
});

test('rank accuracy interpolates exact anchors and mitigation separates armor from ward',()=>{
  const {rankAccuracy,rankMitigation}=require('../src/battle_rules');
  assert.deepEqual([-20,0,8,15,20,30,35].map(gap=>rankAccuracy(40,40+gap,4)),[95,75,50,25,15,5,0]);
  assert.equal(rankAccuracy(65,69,4),62.5);
  assert.equal(rankAccuracy(40,80,4),0);
  assert.equal(rankAccuracy(40,80,1,-15),35);
  assert.equal(rankAccuracy(80,40,1,20),100);
  assert.equal(rankMitigation(80,80),.5);
  assert.equal(rankMitigation(80,28,true),.5);
  assert.equal(rankMitigation(300,0),.6);
});

test('ranked enemy initial tell waits for range and cast recovery is finite',()=>{
  const ranked=Dungeons.combatProfile({kind:'mon',r:4,inst:{tpl:'b404'}}).combat;
  const profile={...Live.profile(),ranked,magic:true,windup:ranked.windup,recovery:ranked.interval-ranked.windup};
  const state=Live.enemy(profile);
  const normal={magic:true}, powerful={magic:true,power:1.1};
  assert.equal(state.mana,18);
  assert.equal(Live.enemyManaCost(normal,profile),3);
  assert.equal(Live.enemyManaCost(powerful,profile),10);
  assert.equal(Live.enemyManaCost({magic:false},profile),0);
  Live.engage(state);
  assert.equal(Live.advanceEnemy(state,2,{canAttack:false},profile),false);
  assert.equal(state.cooldown,.35);
  assert.equal(Live.advanceEnemy(state,.35,{canAttack:true},profile),false);
  assert.equal(state.windup,1.04);
  assert.equal(Live.advanceEnemy(state,1.04,{canAttack:true,paused:true},profile),false);
  assert.equal(state.windup,1.04);
  assert.equal(Live.advanceEnemy(state,1.04,{canAttack:true},profile),true);
  assert.ok(Math.abs(state.cooldown-3.06)<1e-12);
  state.mana=1;
  assert.equal(Live.recoverEnemyMana(state,1,profile,3,false),false);
  assert.equal(Live.recoverEnemyMana(state,1,profile,3,true),true);
  assert.equal(state.manaRecovery,3);
  assert.equal(Live.recoverEnemyMana(state,2.5,profile,3,false),true);
  assert.equal(state.mana,1);
  assert.equal(Live.recoverEnemyMana(state,.5,profile,3,false),true);
  assert.equal(state.mana,11);
  assert.equal(Live.recoverEnemyMana(state,.05,profile,3,true),false);
});

test('all ordinary expanded dungeon slots have fixed stats and sustainable cast costs',()=>{
  for(let region=1;region<=8;region++)for(let floor=0;floor<4;floor++){
    const seen=new Set();
    for(const source of Dungeons.build(region,floor).entities){
      if(!['dmon','keeper'].includes(source.kind))continue;
      assert.ok(!seen.has(source.id),'Duplicate expanded encounter '+source.id);
      seen.add(source.id);
      const e={...source,r:region,floor,inst:{dungeon:1,elite:!!source.lieutenant}};
      const opponent=Dungeons.combatProfile(e),p=opponent.combat;
      if(e.tutorial||e.storyKeeper||e.deepBoss||e.lieutenant||e.mastery||!opponent.hostile){
        assert.equal(p,null,source.id);
        continue;
      }
      assert.ok(p,source.id);
      assert.ok(p.interval>p.windup&&p.low<=p.high,source.id);
      assert.equal(opponent.circle,opponent.sql,source.id);
      const old=Live.profile({role:opponent.role,name:e.name,circle:opponent.circle});
      const attack=attacks.select(e,opponent,old);
      if(attack?.magic??p.magic){
        const cost=attack?.power>1?10:3;
        assert.ok(p.mana>=cost,'Insufficient authored mana for '+source.id+' '+p.key);
        assert.equal(Live.enemyManaCost(attack,{...old,ranked:p,magic:p.magic}),cost);
      }
    }
  }
});

test('the Red Dragon can spend mana on both native attacks',()=>{
  const e={kind:'mon',name:'Red Dragon',r:5,inst:{lk:'l14',lair:'L5a',elite:true,lead:true}};
  const opponent=Dungeons.combatProfile(e);
  const ranked=opponent.combat;
  const profile={...Live.profile({role:opponent.role,name:e.name}),ranked,magic:ranked.magic};
  const far=attacks.select(e,opponent,profile);
  const near=attacks.choose(far,1);
  assert.equal(ranked.mana,23);
  assert.equal(far.style,'fire');
  assert.equal(near.type,'cone');
  assert.equal(Live.enemyManaCost(far,profile),10);
  assert.equal(Live.enemyManaCost(near,profile),3);
});
