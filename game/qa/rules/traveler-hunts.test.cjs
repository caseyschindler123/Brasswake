'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const Adventurers=require('../../src/adventurers');
const Dungeons=require('../../src/dungeons');
const TravelerQuarry=require('../../src/combat/traveler_quarry');
const TravelerTactics=require('../../src/combat/traveler_tactics');
const LiveCombat=require('../../src/combat/live_combat');
const BattleRules=require('../../src/battle_rules');
const source=['scene_adventurers','scene_traveler_hunts'].map(name=>
  fs.readFileSync(path.resolve(__dirname,'../../src/'+name+'.js'),'utf8')).join('\n');

function expedition({id=3,seed=17,distance=1}={}){
  const map={ents:[]},events=[],art=[],drops=[],impacts=[];
  const view={roster:{clock:1},travelerTrace:event=>events.push(event)};
  const host={adventurerLoot(foe){drops.push(foe);return {gold:3,mats:{1:2}};},
    combatSelected:foe=>foe.selected,adventurerDefeat:()=>assert.fail('not a dungeon'),
    wildDamage:(_foe,_state,damage)=>impacts.push(damage)};
  const context={map,host,Adventurers,Dungeons,TravelerTactics,TravelerQuarry,LiveCombat,BattleRules,
    travelerOnScreen:e=>!!e.visible,clearSight:()=>true,faceActor(){},creatureImpact(){art.push('land');},
    creatureRelease(){art.push('shot');},travelerEffect(_e,_foe,phase,action){art.push(phase+':'+action.id);},
    FX:{swing(){art.push('swing');},hit(){art.push('hit');}},corpse(e,loot){e.dead=true;e.loot=loot;},
    combatState:e=>e.combat,blocked:()=>false,heroOverlaps:()=>false,creatureEdgeClear:()=>true,
    combatMove:()=>{},emptied:e=>{e.empty=true;},floats:[],performance:{now:()=>0}};
  const scene=vm.runInNewContext(source+
    '\n({travelerHunt,travelerRelease,travelerCollect,remoteQuarry,findQuarry,endTravelerHunt})',context);
  const a=Adventurers.fresh(id,seed),look=Adventurers.describe(a);
  const camp={r:1,tpl:'b104',n:4,x:8,y:6};
  const stop={scene:0,action:'hunt',at:[6,6],sites:[{target:camp,at:[6,6]}]};
  Object.assign(a,{at:stop.at.slice(),wait:0,hunt:180,site:0,search:0});
  const rt={look,route:[stop,{scene:0,action:'rest'}]};
  const hunter={adventurer:a,x:6,y:6,fx:6,fy:6,visible:true};
  const foes=map.ents=Array.from({length:4},(_,i)=>{
    const x=6+distance+i,y=6;
    const foe={x,y,fx:x,fy:y,r:1,kind:'mon',inst:{tpl:camp.tpl},terr:camp,lifeGeneration:2};
    const opp=Dungeons.combatProfile(foe),profile=scene.remoteQuarry(foe,opp);
    foe.combat={...LiveCombat.enemy(profile),profile,hp:opp.combat.hp,max:opp.combat.hp};
    return foe;
  });
  function tick(dt=0,actor=null){
    view.roster.clock+=dt;
    scene.travelerHunt(view,a,rt,stop,actor,dt);
  }
  return {scene,context,map,view,events,art,drops,impacts,a,rt,stop,hunter,foes,tick};
}

test('a distant expedition spends real actions on due dates, with identical results across update batches',()=>{
  function run(dt){
    const {a,tick,events,art,drops,foes}=expedition();
    tick();
    assert.ok(a.quarry);
    assert.deepEqual(drops,[]);
    const snapshot=JSON.stringify(a);
    tick();
    assert.equal(JSON.stringify(a),snapshot);
    for(let n=0;n<1200&&a.quarry;n++)tick(dt);
    assert.ok(events.some(e=>e.event==='commit'));
    assert.ok(!a.quarry&&a.hp>0);
    assert.equal(drops.length,1);
    assert.equal(art.length,0);
    assert.ok(foes.every(e=>!e.dead&&e.combat.hp===e.combat.max));
    assert.deepEqual(a.bag,[{key:'1',n:2}]);
    tick(1);
    assert.equal(drops.length,1);
    return JSON.stringify({hp:a.hp,purse:a.purse,events});
  }
  assert.equal(run(.05),run(2.3));
});

test('restore validates actor, expedition, site and world, with no saved actor links or flight replay',()=>{
  const {a,tick,view}=expedition();
  tick();
  tick(1.4);
  const raw=JSON.parse(JSON.stringify(a));
  assert.ok(raw.quarry);
  const restored={...raw};
  delete restored.quarry;
  TravelerQuarry.restore(restored,raw,view.roster.clock);
  assert.ok(restored.quarry);
  assert.equal(restored.quarry.foe.hp,raw.quarry.foe.hp);
  assert.equal(restored.quarry.foe.windup,0);
  assert.equal(restored.quarry.foe.mana,raw.quarry.foe.mana);
  for(const bad of [{world:999},{id:'another life'},{site:-1},{live:true},{rng:Infinity},
    {last:999},{foe:{...raw.quarry.foe,hp:0}},{foe:{...raw.quarry.foe,round:-2}}]){
    const actor={...raw};
    delete actor.quarry;
    TravelerQuarry.restore(actor,{...raw,quarry:{...raw.quarry,...bad}},view.roster.clock);
    assert.equal(actor.quarry,undefined,JSON.stringify(bad));
  }
  a.quarry=restored.quarry;
  a.quarry.species='invalid';
  tick(.1);
  assert.equal(a.quarry,undefined);
});

test('a distant wound can move once to a matching healthy unseen life and never manufactures a kill on exit',()=>{
  const {a,foes,scene,hunter,tick,drops}=expedition();
  tick();
  const id=a.quarry.id;
  const hp=a.quarry.foe.hp-=9;
  tick(.1,hunter);
  assert.equal(a.quarry.id,id);
  assert.ok(a.quarry.live);
  assert.equal(a.quarry.foe,undefined);
  assert.equal(foes[0].combat.hp,hp);
  assert.equal(foes[0].npcHunter,hunter);
  assert.equal(hunter.quarry,foes[0]);
  const other={...a};
  delete other.quarry;
  TravelerQuarry.restore(other,a,2);
  assert.equal(other.quarry,undefined);
  scene.travelerRelease(hunter);
  assert.equal(foes[0].npcHunter,null);
  assert.equal(a.quarry,undefined);
  tick(10);
  assert.equal(foes[0].combat.hp,hp);
  assert.equal(drops.length,0);
});

test('promotion cannot take visible, wounded, reserved, out-of-sight, wrong species or player-owned lives',()=>{
  for(const mode of ['visible','wounded','claimed','selected','blocked','species','reserve']){
    const {a,context,foes,hunter,tick,drops}=expedition();
    tick();
    a.hp-=5;
    for(const [i,f] of foes.entries()){
      if(mode==='visible')f.visible=true;
      if(mode==='wounded')f.combat.hp--;
      if(mode==='claimed')f.npcHunter={};
      if(mode==='selected')f.selected=true;
      if(mode==='reserve'&&i<2)f.dead=true;
      if(mode==='species')f.inst.tpl='b101';
      if(mode==='blocked')context.clearSight=()=>false;
    }
    const health=foes.map(f=>f.combat.hp),before=a.hp;
    tick(.1,hunter);
    assert.equal(a.quarry,undefined,mode);
    assert.deepEqual(foes.map(f=>f.combat.hp),health,mode);
    assert.equal(a.hp,before,mode);
    assert.equal(drops.length,0,mode);
  }
});

test('a painted hunt shot loses its owner on a player kill and cannot hang or hit the player',()=>{
  const combat=fs.readFileSync(path.resolve(__dirname,'../../src/scene_combat.js'),'utf8');
  for(const replaced of [false,true]){
    const {a,scene,context,foes,hunter,tick,map,art}=expedition({distance:4});
    const advance=vm.runInNewContext(combat.slice(combat.indexOf('  function stepCreatureFlights'),
      combat.indexOf('  function otherSignatureAttack'))+'\nstepCreatureFlights',context);
    tick(0,hunter);
    foes[0].visible=true;
    tick(.36,hunter);tick(.9,hunter);tick(.01,hunter);
    const [shot]=map.creatureFlights;
    assert(shot.traveler&&!shot.done);
    const position=[...shot.at];
    advance(.2);
    assert.equal(map.creatureFlights[0],shot);
    assert.deepEqual(shot.at,position,'hunt simulation owns projectile timing');
    if(replaced)a.quarry=structuredClone(a.quarry);
    else{
      assert(Adventurers.die(a,true));
      scene.travelerRelease(hunter);
    }
    advance(.01);
    assert.equal(map.creatureFlights.length,0);
    assert(!art.includes('land'));
  }
});

test('live imp consumes mana after a real windup, and a wall stops the launched shot',()=>{
  const {a,context,foes,hunter,tick,drops,art,map}=expedition({distance:4});
  tick(0,hunter);
  foes[0].visible=true;
  const s=foes[0].combat,mana=s.mana,hp=a.hp;
  assert.equal(s.phase,'idle');
  tick(.36,hunter);
  assert.ok(s.windup>0);
  assert.equal(s.mana,mana);
  tick(.9,hunter);
  assert.equal(s.mana,mana-3);
  assert.ok(art.includes('shot'));
  context.clearSight=()=>false;
  tick(.1,hunter);
  assert.equal(a.hp,hp);
  assert.ok(art.includes('land'));
  assert.equal(map.creatureFlights[0].traveler,true);
  assert.equal(map.creatureFlights[0].done,true);
  foes[0].lifeGeneration++;
  tick(.2,hunter);
  assert.equal(hunter.quarry,null);
  assert.equal(drops.length,0);
});

test('a real mage spends mana and loses the target if the claim changes during windup',()=>{
  const {a,foes,hunter,tick,drops,art,impacts}=expedition({id:1,distance:3});
  foes[0].visible=true;
  const before=a.mana;
  tick(0,hunter);
  tick(.4,hunter);
  assert.ok(a.mana<before);
  const paid=a.mana;
  assert.ok(art.some(row=>row.startsWith('commit:')));
  foes[0].selected=true;
  tick(1,hunter);
  assert.equal(a.mana,paid);
  assert.equal(a.action,undefined);
  assert.equal(foes[0].npcHunter,null);
  assert.equal(impacts.length,0);
  assert.equal(drops.length,0);
});

test('a hunter learns from a heavy hit, leaves before another lethal counter and spends the search interval resting',()=>{
  const {a,tick,drops}=expedition();
  tick();
  a.hp=65;
  a.quarry.danger=75;
  const interval=a.search;
  tick(.5);
  assert.ok(!a.quarry&&!a.returning);
  assert.equal(a.hp,65);
  assert.ok(a.search>=75&&a.search<interval);
  tick(10);
  assert.ok(a.hp>65);
  assert.equal(drops.length,0);
});

test('a real roster round trip keeps paid mana and recovery and cannot replay an airborne spell or transfer it to another life',()=>{
  const {a,tick,view}=expedition({id:1});
  tick();
  tick(.36);
  assert.ok(a.action);
  if(!a.action.released)tick(a.action.release-view.roster.clock);
  assert.equal(a.action.released,true);
  const raw=JSON.parse(JSON.stringify(a));
  const roster={v:2,clock:view.roster.clock,people:[]};
  roster.people[a.id]=raw;
  const restore=seed=>Adventurers.normalize(roster,seed).people[a.id];
  const resumed=restore(a.seed);
  assert.equal(resumed.action,undefined);
  assert.equal(resumed.combat.ready,a.combat.ready);
  assert.equal(resumed.mana,a.mana);
  assert.equal(resumed.quarry.id,a.quarry.id);
  assert.equal(restore(a.seed+1).quarry,undefined);
  raw.life++;
  assert.equal(restore(a.seed).quarry,undefined);
});

test('interrupted collection, a full bag, theft and hunter death each leave a single owner',()=>{
  const Market=require('../../src/economy/world_market');
  const Theft=require('../../src/pickpockets');
  const {a,hunter,scene,view}=expedition();
  const first={id:'w1',name:'Sword',slot:'weapon',stats:{},rarity:'common'},overflow={...first,id:'w2'};
  const body={x:6,y:7,dying:1,loot:Market.stamp({gold:5,items:[first,overflow],scrolls:['tech:magery.fireball']},a)};
  const stamp=body.loot.scrollOrigin,purse=a.purse;
  a.bag=Array.from({length:Adventurers.capacity-1},()=>({key:'1',n:12}));
  const collect=()=>{
    hunter.toCollect=body;
    scene.travelerCollect(view,a,hunter,.1);
    assert.equal(hunter.toCollect,null);
  };
  collect();
  assert.equal(a.purse,purse);
  assert.equal(body.loot.items.length,2);
  delete body.dying;
  collect();
  assert.equal(a.purse,purse+5);
  assert.equal(a.bag.at(-1).item,first);
  assert.equal(body.loot.items.length,1);
  assert.equal(body.loot.items[0],overflow);
  assert.equal(body.loot.scrollOrigin,stamp);
  const thief=Adventurers.fresh(128,17);
  assert.ok(Theft.transfer(a,false,thief,{key:'item',itemId:first.id,count:1}));
  assert.equal(first.marketOrigin,undefined);
  assert.equal(thief.bag.at(-1).item,first);
  collect();
  assert.equal(a.purse,purse+5);
  assert.equal(a.bag.at(-1).item,overflow);
  assert.ok(!body.loot.items.length);
  assert.ok(Adventurers.die(a,true));
  assert.equal(a.bag.length,0);
  assert.equal(a.corpse.bag.at(-1).item,overflow);
  assert.equal(body.loot.scrolls.length,1);
});

test('32 simultaneous late hunts drain in bounded visits without a duplicate settlement',()=>{
  const trials=Array.from({length:32},(_,seed)=>expedition({seed:seed+1}));
  for(const t of trials)t.tick();
  for(const t of trials)t.tick(50);
  for(const t of trials){
    assert.ok(t.events.filter(r=>r.event==='commit').length<=20);
    for(let visits=0;t.a.quarry&&visits<20;visits++)t.tick(.1);
    assert.equal(t.a.quarry,undefined);
    assert.ok(t.drops.length<=1);
    assert.equal(t.foes.filter(e=>e.dead).length,0);
  }
});

test('mana recovery cannot leave a remote caster stuck on an unrepresentable deadline',()=>{
  const {a,tick}=expedition();
  tick();
  const q=a.quarry;
  q.foe.mana=0;
  q.turn=8;
  q.counter=2.6;
  tick(1.6);
  assert.equal(q.foe.manaRecovery,3);
  tick(3);
  assert.equal(q.foe.manaRecovery,0);
  assert.equal(q.foe.mana,10);
  assert.ok(q.counter>q.last);
});
