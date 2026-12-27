'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const {runInNewContext}=require('node:vm');
const Snooping=require('../../src/snooping');
const CriminalLaw=require('../../src/criminal_law');
const Adventurers=require('../../src/adventurers');
const Levels=require('../../src/character_levels');
const {account}=require('../continuity/data.cjs');

test('old characters retain their investments and can spend ordinary points on Snooping',()=>{
  const player=account().worlds[0].slots[0];
  const before=Levels.view(player);
  assert.ok(before.ok);
  assert.ok(before.skill.caps.snooping>0);
  player.sk.swords--;
  player.sk.snooping=1;
  assert.deepEqual(Levels.view(player).skill,before.skill);
  player.sk.snooping=before.skill.caps.snooping+1;
  assert.equal(Levels.view(player).ok,false);
});

test('a lift transfers one partial stack, leaving the purse and other goods untouched',()=>{
  const actor=Adventurers.fresh(3,1);
  const purse=actor.purse;
  actor.bag=[{key:'bandages',n:7},{key:'hide',n:2},{key:'tonics',n:3},{key:'1',n:5}];
  const [gold,bandages,hide,tonics,ore]=Snooping.inspect(actor);
  assert.ok(Snooping.difficulty(gold,purse)>Snooping.difficulty(gold,1));
  assert.ok(Snooping.difficulty(hide,1)>Snooping.difficulty(bandages,1));
  assert.ok(tonics&&ore);
  for(const n of [0,-1,1.5,8,NaN,Infinity])assert.equal(Snooping.take(actor,bandages,n),null);
  assert.deepEqual(Snooping.take(actor,bandages,3),{bandages:3,raw:true});
  assert.deepEqual(actor.bag.map(g=>g.n),[4,2,3,5]);
  assert.equal(actor.purse,purse);
  assert.equal(Snooping.take(actor,gold,1),null);
});

test('a replaced stack, changed purse, or protected gear cannot settle a stale choice',()=>{
  const actor=Adventurers.fresh(3,1);
  actor.bag=[{key:'meat',n:3},...['unique','ins','bless','quest','bound'].map(k=>({
    item:{name:'Protected',id:'special',slot:'weapon',ic:'sword',[k]:true}}))];
  const entries=Snooping.inspect(actor);
  assert.equal(entries.length,2);
  actor.bag[0]={key:'meat',n:3};
  actor.purse--;
  assert.equal(Snooping.take(actor,entries[1],1),null);
  assert.equal(Snooping.take(actor,entries[0],1),null);
  const replacement=Snooping.inspect(actor)[1];
  actor.bag[0].n++;
  assert.equal(Snooping.take(actor,replacement,1),null);
});

test('witnesses and the watch sharply lower the chance of going unnoticed',()=>{
  const alone={level:12,witnesses:0,behind:true,hidden:true};
  const novice=Snooping.unnoticed(0,alone);
  const expert=Snooping.unnoticed(100,alone);
  assert.ok(expert>novice);
  assert.ok(Snooping.unnoticed(100,{...alone,witnesses:3})<expert);
  assert.ok(Snooping.unnoticed(100,{...alone,watch:true})<novice);
});

const source=readFileSync(resolve(__dirname,'../../src/game.js'),'utf8');
function fixture({quiet=true,blocked=false}={}){
  const actor=Adventurers.fresh(3,1), player={uid:'owner',hp:40,gold:50,stats:{steals:0}};
  const world={criminalLaw:CriminalLaw.fresh()}, e={adventurer:actor,kind:'adventurer',name:'Ren'};
  const ref=target=>target?{id:'n:3',life:0,role:'adventurer',level:12}:{id:'p:owner',life:0,role:'player',level:20};
  const roster={people:{3:actor},clock:1};
  const entries=Snooping.inspect(actor);
  const f={bag:{actor,entity:e,owner:player,world,life:0,entries},ent:e,quote:{n:3,row:entries[0],label:'Gold',quiet:50}};
  const noop=()=>{};
  const context={
    A:{world:0,worlds:[world],adventurers:roster},S:player,Snooping,CriminalLaw,Adventurers,
    sceneUp:true,staleDevice:()=>false,bestPage:()=>true,rankedBout:false,
    Scene:{isSwimming:()=>false,theftFacts:()=>({lineOfFire:true,melee:true,distance:1})},theftOpening:()=>true,
    humanLaw:()=>world.criminalLaw,humanFacts:()=>({scene:'surface',watch:true}),humanRef:ref,
    rnd:()=>quiet?.1:.9,structuredClone,
    farmCommit(change){
      const original=structuredClone(player);
      const ok=change()&&!blocked;
      if(!ok)Object.assign(player,original);
      return ok;
    },
    alertTownWatch(){context.alerted=true;},grant(loot){player.gold+=loot.gold;return loot;},
    CONCEAL:{},Sneaking:{reveal:noop},tick:noop,closeF:noop,toast:noop,
    renderHud:noop,barsF:noop,drawF:noop,activityFightResult:noop,activityVictoryReceipt:noop
  };
  const body=(start,end)=>source.slice(source.indexOf('  function '+start+'('),source.indexOf('  function '+end+'('));
  const settle=runInNewContext(body('criminalTransaction','settleHumanDeath')+
    body('canSnoop','snoopTraveler')+body('finishBagLift','theftOpening')+'\nfinishBagLift',context);
  return {actor,player,world,context,f,run:success=>settle(f,success,[])};
}

test('a single SQL attempt resolves the lift and discovery independently',()=>{
  for(const quiet of [true,false])for(const success of [true,false]){
    const {actor,player,world,context,run}=fixture({quiet}),purse=actor.purse;
    run(success);
    run(true);
    assert.equal(player.gold,success?53:50);
    assert.equal(actor.purse,purse+50-player.gold);
    assert.equal(!!context.alerted,!quiet);
    assert.equal(!!actor.pursuit,!quiet);
    assert.equal(world.criminalLaw.incidents.length,quiet?0:1);
    assert.equal(!!world.criminalLaw.people['p:owner']?.warrant,!quiet&&success);
  }
});

test('interrupted writes, replaced worlds and changed lives cannot debit the target',()=>{
  for(const mode of ['blocked','world','life']){
    const {actor,player,world,context,run}=fixture({quiet:false,blocked:mode==='blocked'}),purse=actor.purse;
    if(mode==='world')context.A.worlds[0]={...world};
    if(mode==='life')actor.life++;
    run(true);
    assert.equal(player.gold,50);
    assert.equal(actor.purse,purse);
    assert.equal(!!actor.theft,false);
    assert.equal(!!actor.pursuit,false);
    assert.equal(world.criminalLaw.incidents.length,0);
    assert.equal(!!context.alerted,false);
  }
});
