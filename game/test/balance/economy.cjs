'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const {makeCharacter,runBattle} = require('./engine.cjs');
const Progression = require('../../src/progression');
const Dungeons = require('../../src/dungeons');
const Content = require('../../src/quests');
const {entity} = require('./catalog.cjs');
const load = name => fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8').replace(/\r/g,'');
const game=load('game'),scene=load('scene_b');

// Each declaration below is extracted from the live closure. Render, save, clock
// and scene placement have in-memory adapters. All money, goods and life credits
// pass through the normal death, corpse, collection and practice functions.
function declaration(source,name){
  const pattern=new RegExp('^  (const|function) '+name+'(?=[ (=:])','gm');
  const matches=[...source.matchAll(pattern)];
  assert.equal(matches.length,1,'Missing or ambiguous runtime declaration '+name);
  const start=matches[0].index;
  let end=source.indexOf('\n',start);
  if(matches[0][1]==='function' && !source.slice(start,end).trimEnd().endsWith('}')){
    const closing=/^  (?:function |const |let |\/\/|\/\*)/gm;
    closing.lastIndex=end;
    const found=closing.exec(source);
    assert.ok(found,'Could not locate end of '+name);
    end=found.index;
  }
  return source.slice(start,end)+'\n';
}
function functions(source,names){return names.map(name=>declaration(source,name)).join('');}
const common=functions(game,['itemById','GIFTB','gift','bonus','learnPct','worth','price','give',
  'matName','have','lootParts','lootOpen','lootTake','lootDone','lootAll','grant',
  'BODY_MS0','dropBody','insFee','placeBody','surfaceBodies','prepareDeath','wakeFromDeath','loseF',
  'combatLife','creditCombatHit','surfaceLife','storeSurfaceBody']);
const sceneCode=functions(scene,['respT','emptied','remains','corpse']);
const noop=()=>{};
function session(s){
  const map={w:64,h:64,reg:new Uint8Array(4096).fill(1),ents:[],occ:new Map()};
  let clock=1,position=[20,20];
  const pretendMath=Object.create(Math);
  pretendMath.random=()=>.5;
  const ctx={S:s,Progression,Dungeons,FOOD:Content.FOOD,MATS:Content.MATS,Deep:require('../../src/deep'),
    LB:null,F:{kind:'monster',act:'fight',r:1},DG:null,sceneUp:true,
    now:()=>clock,Date:{now:()=>clock},performance:{now:()=>clock},Math:pretendMath,map,heroArt:noop,
    gOn:()=>false,gid:noop,gainBoost:()=>false,rnd:()=>.5,rv:id=>s.sk[id]||0,maxHp:()=>Progression.maxHp(s),
    staleDevice:()=>false,owned:()=>false,addScroll:noop,pageById:noop,
    toast:noop,save:noop,sheet:noop,renderHud:noop,coach:noop,closeSheet:noop,lootDraw:noop,bitsOf:()=>[],
    esc:String,drawF:noop,gainLine:noop,tick:noop,barsF:noop,resetTactics:noop,Sound:{sfx:noop},
    Scene:{FX:{treasure:noop},inInterior:()=>false,inDungeonMap:()=>false,safePosition:at=>at,
      find:fn=>map.ents.find(fn),region:()=>s.region,pos:()=>position,
      towns:()=>({1:[32,32]}),load:at=>{position=at;map.ents=[];},clearRemains:()=>{map.ents=map.ents.filter(e=>!e.mine);}}};
  ctx.slashes=[];ctx.host={surfaceBody:(e,delay)=>ctx.storeSurfaceBody(e,delay)};
  vm.runInNewContext(common+sceneCode+'\nthis.runtimeInsFee=insFee;',ctx);
  Object.assign(ctx.Scene,{remains:ctx.remains,emptied:ctx.emptied});
  return {ctx,map,advance:ms=>{clock+=ms;}};
}
function fall(s,mode,bank){
  const state=structuredClone(s);
  state.bank={gold:bank};state.scr={};state.stats.falls=0;state.gold=80;
  state.inv.find(i=>i.id===state.eq.weapon).ins=true;
  const weapon=state.inv.find(i=>i.id===state.eq.weapon), armor=state.eq.armor;
  const {ctx,map,advance}=session(state);
  ctx.loseF({grade:'wrong'},[]);
  const fee=state.lastDeath.fee, quote=ctx.runtimeInsFee(weapon);
  const atRisk=state.remains.loot.gold;
  const bodyItems=state.remains.loot.items.map(it=>it.id), cashAtDeath=state.gold;
  const weaponKept=state.eq.weapon===weapon.id;
  ctx.wakeFromDeath();
  if(mode==='recover'){
    const body=map.ents.find(e=>e.mine);
    assert.ok(body);
    ctx.lootOpen(body);ctx.lootAll();
    const cash=state.gold,count=state.inv.length;
    ctx.lootOpen(body);ctx.lootAll();
    assert.equal(state.gold,cash);
    assert.equal(state.inv.length,count);
  }else{
    advance(10*60*1000+1);ctx.surfaceBodies();
    assert.equal(state.remains,null);
    assert.equal(map.ents.some(e=>e.mine),false);
  }
  return {mode,bankBefore:bank,cashAtDeath,goldAtRisk:atRisk,armorOnBody:bodyItems.includes(armor),
    weaponKept,fee,quotedFee:quote,endingCash:state.gold,endingBank:state.bank.gold,
    restoredArmor:state.eq.armor===armor,restoredWeapon:state.eq.weapon===weapon.id,
    endingBandages:state.bandages,liquidLoss:bank+80-state.gold-state.bank.gold};
}
function drops(character){
  const buckets={coinOnly:null,itemOnly:null,both:null,neither:null};
  for(let seed=0;seed<1000&&Object.values(buckets).includes(null);seed++){
    const trial=runBattle({character,opponent:'b401',seed,wrongRate:0});
    if(trial.status!=='win')continue;
    const loot=trial.loot, coins=!!loot.gold, item=loot.items.length>0;
    const kind=coins?(item?'both':'coinOnly'):(item?'itemOnly':'neither');
    if(buckets[kind])continue;
    const s=structuredClone(character);
    s.scr={};const {ctx}=session(s),mon=entity('b401');
    Object.assign(mon,{x:20,y:20});
    const start=s.gold,ids=loot.items.map(it=>it.id);
    ctx.corpse(mon,structuredClone(loot));ctx.lootOpen(mon);
    const first=ctx.lootAll();
    ctx.lootOpen(mon);ctx.lootAll();
    assert.equal(s.gold-start,trial.gold);
    assert.ok(ids.every(id=>s.inv.filter(it=>it.id===id).length===1));
    buckets[kind]={seed,rolledCoins:Math.round(loot.gold),collected:s.gold-start,
      items:first?.items.length??0,extraCoinsOnRetry:s.gold-start-(first?.gold??0)};
  }
  assert.ok(Object.values(buckets).every(Boolean),'Missing independent coin and equipment drop examples');
  return buckets;
}
function lifeCredit(){
  const character=makeCharacter({skill:40,discipline:'swords',kit:'bare'});
  const {ctx,map,advance}=session(character), key='field:rat:0', kind='b101';
  const make=()=>Object.assign(entity(kind),{lifeKey:key,lifeGeneration:ctx.surfaceLife(key).generation,terr:{},x:20,y:20});
  let mon=make();
  const maximum=require('../../src/battle_rules').health(1,Dungeons.combatProfile(mon).mult);
  const current=()=>character.sk.swords+(character.combatFractions.swords||0);
  const gains=[];
  function hit(before,amount){
    const prior=current();
    ctx.creditCombatHit({ent:mon,opponent:Dungeons.combatProfile(mon),foe:{max:maximum}},'swords',1,before,amount,[]);
    gains.push(Number((current()-prior).toFixed(8)));
  }
  hit(maximum,maximum/2);
  hit(maximum,maximum);  // same-life recovery supplies no second budget
  hit(maximum,maximum);
  ctx.corpse(mon,{gold:0,items:[]});
  const delay=ctx.surfaceLife(key).delay;
  assert.ok(delay>0 && map.respawn.length===1);
  advance(1000*delay+1);
  mon=make();
  hit(maximum,maximum);
  return {maximum,firstHalf:gains[0],otherHalfAfterReset:gains[1],exhausted:gains[2],
    freshLife:gains[3],respawnSeconds:delay,generation:mon.lifeGeneration};
}
function economyBench(){
  const fighter=makeCharacter({discipline:'swords',skill:40,kit:'leather',bandages:2});
  const lethal=runBattle({character:fighter,opponent:'b401',heal:'bandage',wrongRate:1,seed:33});
  assert.equal(lethal.status,'death');assert.equal(lethal.heals,2);assert.equal(lethal.state.bandages,0);
  const death=[fall(lethal.state,'recover',100),fall(lethal.state,'abandon',100),fall(lethal.state,'recover',0)];
  return {fixture:'Road Bandit, 80 carried gold, ordinary leather armor, insured starter weapon; two initial bandages',
    finiteSupplies:{started:2,used:lethal.heals,healedHp:lethal.hpRestored,remaining:lethal.state.bandages},
    death,drops:drops(fighter),lifeCredit:lifeCredit()};
}
if(require.main===module)console.log(JSON.stringify(economyBench(),null,2));
module.exports={economyBench};
