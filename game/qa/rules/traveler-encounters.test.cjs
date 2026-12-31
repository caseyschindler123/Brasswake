'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const CriminalLaw=require('../../src/criminal_law');
const Adventurers=require('../../src/adventurers');
const TravelerTactics=require('../../src/combat/traveler_tactics');
const TravelerEncounters=require('../../src/combat/traveler_encounters');
const LiveCombat=require('../../src/combat/live_combat');
const source=file=>readFileSync(resolve(__dirname,'../../src',file+'.js'),'utf8');
const game=source('game');
function fragment(start,end,code=game){
  const i=code.indexOf('function '+start+'('),j=code.indexOf('function '+end+'(',i);
  assert(i>=0&&j>i);
  return code.slice(i,j);
}
const scene=[source('scene_adventurers'),source('scene_traveler_encounters'),
  fragment('combatMove','offerEvasiveOpening',source('scene_combat')),
  fragment('humanRef','humanPlace'),fragment('humanContract','criminalTransaction'),
  fragment('settleHumanDeath','showHumanDefeat'),fragment('travelerProtection','npcHumanTheft'),
  fragment('beginHumanDemand','finishHumanDemand'),
  'Object.assign(host,{humanRef,humanIntent,humanLaw,humanFacts,travelerCombatAllowed,travelerIntent});',
  '({advanceTravelerEncounters,adoptTravelerEncounter,indexTravelerContact,travelerRemove,stepTraveler,travelerEncounterClose,travelerInEncounter})'
].join('\n');

function fixture(seed=42){
  const roster=Adventurers.normalize(null,seed),law=CriminalLaw.fresh(),host={regionName:()=> 'Tallyport'};
  const world={w:110,h:110,ents:[],occ:new Map(),reg:new Uint8Array(12100).fill(1),solid:new Uint8Array(12100)};
  const S={path:true,tut:2,uid:'synthetic',hp:100,gold:12},P={x:90,y:90,fx:90,fy:90};
  const seated=new Set(),trace=[],effects=[];
  const view={roster,world,map:world,scene:0,actors:new Map(),bodies:new Map(),runtime:new Map(),
    last:roster.people.map(()=>0),pendingWalks:[],routeStats:{stale:0},travelerTrace:e=>trace.push(e)};
  const blocked=(x,y)=>!!world.solid[y*world.w+x];
  const humanFacts=(e,target)=>({scene:'surface',watch:!!world.townWatch,protected:!!S.sheltered,
    warrant:host.humanRef(e)?.role==='hunter'&&!!CriminalLaw.warrantFor(law,host.humanRef(target))});
  const open=()=>true,no=()=>false;
  const context={Adventurers,TravelerEncounters,TravelerTactics,LiveCombat,CriminalLaw,world,map:world,host,P,S,
    A:{adventurers:roster},Scene:{ents:()=>world.ents},humanLaw:()=>law,humanFacts,humanLevel:()=>32,
    gOn:no,openingPresentation:no,rankedBout:false,livePaused:no,staleDevice:no,
    ACTOR_STEPS:[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],
    ActorRig:{speed:()=>4},Movement:{radius:.3},Geography:{inTown:no},pokerSeated:a=>seated.has(a.id),
    surfaceEntranceClear:open,landmarkStepClear:open,chartRouteOpen:(m,x,y)=>!blocked(x,y),
    npcStepClear:open,combatStepClear:open,blocked,heroOverlaps:(x,y)=>x===P.x&&y===P.y,
    clearSight:(...points)=>LiveCombat.clearLine(...points,blocked),faceActor:()=>{},advanceGait:()=>{},
    sit:(m,e,x,y)=>Object.assign(e,{x,y}),corpse:e=>{e.dead=true;},
    addEnt:(m,e)=>{m.ents.push(e);e.fx=e.x;e.fy=e.y;return e;},
    endTravelerHunt:a=>{delete a.quarry;},
    travelerEffect:(e,b,phase,action)=>effects.push({phase,id:action.id,target:b.adventurer.id})};
  const api=runInNewContext(scene,context);
  const place=(id,x,y)=>{
    const a=Object.assign(roster.people[id],{at:[x,y],wait:0});
    view.runtime.set(id,{life:a.life,trip:a.trip,look:Adventurers.describe(a),
      route:[{intent:'huntPeople',scene:0,action:'pass',at:[35,20]}],credit:2});
    return a;
  };
  const mark=b=>{
    const ref=host.humanRef({adventurer:b});
    return CriminalLaw.propertyCrime(law,ref,170);
  };
  function tick(dt=.05,near=false){
    roster.clock+=dt;
    CriminalLaw.tick(law,dt);
    P.x=P.fx=near?21:90;P.y=P.fy=near?24:90;
    api.advanceTravelerEncounters(view,[P.x,P.y],dt);
    for(const [id,e] of view.actors){
      const a=roster.people[id];
      if(api.travelerEncounterClose(view,a)===false)api.travelerRemove(view,world,a,e);
    }
  }
  tick();
  const start=(a,b,action='attack')=>api.adoptTravelerEncounter(view,a,b,{action});
  const index=(...people)=>people.forEach(a=>api.indexTravelerContact(view,a));
  return {api,view,roster,world,law,S,host,seated,trace,effects,place,mark,tick,start,index};
}

test('Overlapping times are required for two distant road segments to meet',()=>{
  const p={start:1,end:3,x:16,y:5,vx:4,vy:0},q={start:1,end:3,x:8,y:5,vx:-4,vy:0};
  assert(TravelerEncounters.crossed(p,q,1));
  assert.equal(TravelerEncounters.crossed(p,{...q,start:3,end:5},1),false);
  assert.equal(TravelerEncounters.crossed(p,{...q,y:7},1),false);
});

test('Contact requires the same active lives, legal ground, sight, warrant and freedom to leave',()=>{
  for(const block of ['wall','floor','safe','boat','poker','lodged','warrant','tutorial','none']){
    const f=fixture(),a=f.place(209,20,20),b=f.place(99,24,20);
    if(block!=='warrant')f.mark(b);
    if(block==='wall')f.world.solid[20*110+22]=1;
    if(block==='floor')b.scene=3;
    if(block==='safe')a.scene=b.scene=1;
    if(block==='boat')b.voyage={};
    if(block==='poker')f.seated.add(a.id);
    if(block==='lodged')b.lodged=true;
    if(block==='tutorial')f.S.tut=1;
    f.index(a);
    let canceled=false;
    f.view.pendingWalks.push({a,job:{cancel(){canceled=true;}}});
    f.index(b);
    assert.equal(f.roster.encounters.length,block==='none'?1:0,block);
    assert.equal(canceled,block==='none',block);
    if(canceled){
      assert.equal(f.view.runtime.get(a.id).credit,0);
      f.start(b,a);
      assert.equal(f.roster.encounters.length,1);
    }
  }
});

test('A paid demand transfers one purse share. The same bandit cannot demand it again',()=>{
  for(const near of [false,true]){
    const f=fixture(),bandit=f.place(144,20,20),victim=f.place(99,21,20);
    victim.purse=1000;
    const original=bandit.purse+victim.purse;
    f.index(bandit,victim);
    f.tick(.6,near);
    assert.equal(f.law.demands.length,1);
    const [d]=f.law.demands;
    assert.equal(d.result,'paid');
    assert.equal(victim.purse,1000-d.amount);
    assert.equal(victim.purse+bandit.purse,original);
    assert.equal(f.roster.encounters.length,0);
    f.tick(3,near);
    f.index(bandit,victim);
    assert.equal(f.law.demands.length,1);
    assert.equal(f.roster.encounters.length,0);
  }
  const f=fixture(),a=f.place(144,20,20),b=f.place(0,21,20);
  assert(Adventurers.describe(b).level<10);
  f.index(a,b);
  f.start(a,b,'shakedown');
  assert.equal(f.roster.encounters.length,0);
});

test('Only witnesses with both lives in sight can report. Two rescuers can join the same incident',()=>{
  const f=fixture(),a=f.place(144,20,20),b=f.place(99,21,20);
  b.purse=0;
  f.start(a,b,'shakedown');
  const helpful=f.roster.people.filter(w=>w.id<128&&w.id!==b.id&&Adventurers.describe(w).level>22&&
    Adventurers.describe(w).altruism==='heroic'&&Adventurers.roll(w,1)<.95).slice(0,4);
  assert.equal(helpful.length,4);
  const people=helpful.map((w,i)=>f.place(w.id,19+i,22));
  people[3].at=[17,20];
  f.world.solid[20*110+18]=1;
  f.index(...people);
  f.tick(.6);
  assert.equal(f.law.demands[0].result,'fight');
  assert.equal(f.law.incidents[0].helpers.length,2);
  assert.equal(f.roster.encounters[0].members.length,4);
  for(const w of people.slice(0,3))assert.equal(w.crimeMemory.length,1);
  assert.equal(people[3].crimeMemory,undefined);
  for(let i=0;i<80;i++)f.tick();
  assert(f.law.incidents.filter(i=>i.crime).every(i=>i.attacker.id==='n:144'));
});

test('A committed spell, resource spend and action trace survive repeated promotion and demotion',()=>{
  function run(near){
    const f=fixture(),a=f.place(209,20,20),b=f.place(154,23,20);
    f.mark(b);
    f.index(b,a);
    for(let i=0;i<120;i++)f.tick(.05,near(i));
    assert(f.trace.some(e=>e.event==='commit'&&e.actor===209));
    assert(a.mana<Adventurers.describe(a).mana);
    assert.equal(f.S.hp,100);
    assert.equal(f.S.gold,12);
    return {trace:f.trace,final:[a.hp,b.hp,a.mana,b.mana,a.at,b.at],effects:f.effects,stats:f.view.encounterStats};
  }
  const remote=run(()=>false),observed=run(()=>true),crossing=run(i=>i%9<4);
  assert.equal(remote.effects.length,0);
  assert(observed.effects.some(e=>e.phase==='release'));
  assert(crossing.stats.promotions>2&&crossing.stats.demotions>2);
  assert.deepEqual(crossing.trace,observed.trace);
  assert.deepEqual(remote.trace,observed.trace);
  assert.equal(JSON.stringify(crossing.final),JSON.stringify(observed.final));
});

test('Player entry does not choose a target. An actual attack provokes only the threatened life',()=>{
  const f=fixture(),a=f.place(209,20,20),b=f.place(154,23,20);
  f.mark(b);
  f.index(b,a);
  f.tick(.1,true);
  const e=f.view.actors.get(a.id),hero=f.host.humanRef(null),victim=f.host.humanRef(e);
  assert.equal(f.view.runtime.get(a.id).engagement,null);
  assert(f.roster.encounters.length);
  assert(CriminalLaw.commit(f.law,hero,victim,{scene:'surface',confirmed:true}));
  f.tick(.5,true);
  const reply=f.view.runtime.get(a.id).engagement;
  assert.equal(reply.id,hero.id);
  assert.equal(reply.target,null);
  assert.equal(f.roster.encounters.length,0);
  assert.equal(f.view.runtime.get(b.id).engagement,null);
  assert.equal(f.S.hp,100);
});

test('Only a visible pursuing guard in the same jurisdiction changes a suspect’s decision',()=>{
  for(const behindWall of [false,true]){
    const f=fixture(),a=f.place(209,20,20),b=f.place(154,23,20);
    f.mark(b);
    f.index(b,a);
    f.tick(.1,true);
    const guard={fx:26,fy:20,x:26,y:20,watchEngaged:{victim:f.host.humanRef(f.view.actors.get(b.id))}};
    f.world.townWatch=new Map([[1,guard]]);
    if(behindWall)f.world.solid[20*110+24]=1;
    for(let i=0;i<14;i++)f.tick(.05,true);
    assert.equal(!!f.roster.encounters[0].members[1].flee,!behindWall);
  }
});

test('Save restoration retains wounded lives and costs, drops transient casts and rejects forged links',()=>{
  const f=fixture(),a=f.place(209,20,20),b=f.place(154,23,20);
  f.mark(b);
  f.index(b,a);
  f.tick(.56);
  assert(a.action);
  b.hp-=3;
  const saved=JSON.parse(JSON.stringify(f.roster));
  const api=runInNewContext(source('adventurers')+';Adventurers',{CriminalLaw,TravelerTactics,TravelerEncounters});
  const restored=api.normalize(saved,42);
  assert.equal(restored.encounters.length,1);
  assert.equal(restored.people[a.id].action,undefined);
  assert.equal(restored.people[a.id].mana,a.mana);
  assert.equal(restored.people[a.id].combat.ready,a.combat.ready);
  assert.equal(restored.people[b.id].hp,b.hp);
  assert.equal(api.normalize(saved,43).encounters,undefined);
  const corrupt=[
    r=>r.members[1].life++,r=>r.members[0].id=300,
    r=>r.members.push(...r.members),r=>r.members[0].next='now',
    r=>r.members[0].id=r.members[1].id,r=>r.scene++,r=>r.rng=-1,r=>r.start=Infinity
  ];
  for(const mutate of corrupt){
    const bad=structuredClone(saved);
    mutate(bad.encounters[0]);
    assert.equal(api.normalize(bad,42).encounters,undefined,String(mutate));
  }
  const duplicate=structuredClone(saved);
  duplicate.encounters.push({...duplicate.encounters[0],id:++duplicate.encounterSerial});
  assert.equal(api.normalize(duplicate,42).encounters.length,1);
  delete saved.encounters;
  assert.equal(api.normalize(saved,42).people[a.id].mana,a.mana);
});

test('An NPC kill closes the warrant without paying a bystander. A body and its purse settle once',()=>{
  const f=fixture(),a=f.place(215,20,20),b=f.place(154,21,20);
  const award=f.mark(b),purse=b.purse,bank=b.bank=179,heroGold=f.S.gold;
  const ref=f.host.humanRef({adventurer:b});
  f.S.criminalBounty={warrantId:award.id,target:ref};
  b.hp=1;
  f.index(b,a);
  for(let i=0;i<160&&f.roster.encounters.length;i++)f.tick();
  assert.equal(b.hp,0);
  assert.equal(f.S.gold,heroGold);
  assert.equal(f.S.criminalBounty.closed,true);
  assert.equal(f.S.criminalBounty.reward,0);
  assert.equal(b.purse,0);
  assert.equal(b.corpse.purse,purse);
  assert.equal(f.law.incidents.length,0);
  assert.equal(f.host.travelerIntent(a,b,'attack',{damage:1},{scene:'surface'}),false);
  f.view.scene=-1;
  let previous=0;
  for(const seconds of [5,20,60,180,600]){
    const dt=seconds-previous;
    f.tick(dt);
    f.api.stepTraveler(f.view,b,dt,null);
    assert.equal(f.roster.encounters.length,0);
    assert.equal(f.S.gold,heroGold);
    assert.equal(b.corpse?.purse,seconds<180?purse:undefined);
    previous=seconds;
  }
  const returned=f.roster.people[b.id];
  assert.equal(returned.life,b.life+1);
  assert.equal(returned.bank,bank);
  assert.equal(returned.purse,0);
  assert.deepEqual(Adventurers.describe(returned),Adventurers.describe(b));
});

test('Overload defers new distant contacts and services every duel without a simultaneous fight cap',()=>{
  const f=fixture();
  for(let i=0;i<32;i++){
    const x=10+4*(i%8),y=10+4*Math.floor(i/8);
    f.start(f.place(160+i,x,y),f.place(80+i,x+1,y));
  }
  assert.equal(f.roster.encounters.length,32);
  assert.equal(f.view.duels.owners.size,64);
  f.tick(.56);
  assert.equal(f.view.encounterStats.events,24);
  assert(f.view.duels.backlog);
  const a=f.place(209,20,42),b=f.place(154,23,42);
  f.mark(b);
  f.index(b,a);
  assert.equal(f.roster.encounters.length,32);
  f.tick(.05);
  assert(f.view.encounterStats.late>0);
  assert.equal(f.view.duels.backlog,false);
  assert(f.roster.encounters.every(row=>row.members.every(m=>m.next>f.roster.clock)));
});

test('Sheltering or changing observer floors during a cast preserves the original spend and impact',()=>{
  function run(leave){
    const f=fixture(),a=f.place(209,20,20),b=f.place(154,23,20);
    f.mark(b);
    f.index(b,a);
    f.tick(.56,true);
    assert(a.action);
    const cost=a.mana;
    for(let n=0;n<20;n++){
      f.S.sheltered=leave&&n<10;
      f.view.scene=leave&&n>=10?-1:0;
      f.tick(.05,true);
    }
    assert.equal(a.mana,cost);
    assert.equal(a.action,undefined);
    return f.trace;
  }
  assert.deepEqual(run(true),run(false));
});

test('A shared remote route cell separates on foot before an extortion attempt',()=>{
  const f=fixture(),a=f.place(144,20,20),b=f.place(99,20,20);
  b.purse=1000;
  f.index(b,a);
  assert.equal(f.roster.encounters.length,1);
  f.tick(.05);
  assert.equal(f.law.demands.length,0);
  f.tick(.55);
  assert.equal(f.law.demands.length,1);
  assert.notDeepEqual(a.at,b.at);
  assert.equal(Math.hypot(a.at[0]-20,a.at[1]-20),Math.SQRT2);
});
