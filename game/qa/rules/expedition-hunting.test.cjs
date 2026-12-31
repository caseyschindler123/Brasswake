'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {runInNewContext}=require('node:vm');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const Adventurers=require('../../src/adventurers');
const Dungeons=require('../../src/dungeons');
const DungeonDiagonal=require('../../src/dungeon_diagonal');
const Navigation=require('../../src/world/navigation');
const DungeonMovement=require('../../src/world/dungeon_movement');
const TravelerTactics=require('../../src/combat/traveler_tactics');
const TravelerQuarry=require('../../src/combat/traveler_quarry');
const LiveCombat=require('../../src/combat/live_combat');
const BattleRules=require('../../src/battle_rules');
const source=['scene_adventurers','scene_traveler_hunts'].map(name=>
  readFileSync(resolve(__dirname,'../../src/'+name+'.js'),'utf8')).join('\n');

function setup(){
  const world={ents:[],w:32,h:32,solid:new Uint8Array(32*32),adventurerRegions:Array.from({length:9},()=>({
    square:[1,1],neighbors:[],entry:[4,4],fields:[],points:[]
  })),cartography:{ferryLinks:[]}};
  const map={ents:[]},host={combatSelected:e=>!!e.selected,adventurerLoot:()=>({gold:2,mats:{1:1}})};
  const fixed=Object.assign(Object.create(Math),{random:()=>.5});
  const rules={...Adventurers,huntDamage:(look,p,cast)=>Adventurers.huntDamage(look,p,cast,fixed.random)};
  const context={world,map,host,TravelerTactics,TravelerQuarry,LiveCombat,BattleRules,travelerOnScreen:()=>false,Adventurers:rules,Dungeons,DungeonDiagonal,Navigation,DungeonMovement,
    D4:[[1,0],[-1,0],[0,1],[0,-1]],clearSight:()=>true,Math:fixed,performance:{now:()=>0},floats:[],
    emptied:e=>{e.empty=true;},faceActor(){},FX:{swing(){},hit(){}},combatState:e=>e.combat,
    corpse(e,loot){Object.assign(e,{kind:'corpse',dead:true,loot});}};
  const scene=runInNewContext(source+'\n({adventurerDungeon,adventurerItinerary,adventurerRisk,travelerHunt,'+
    'travelerArrival,travelerCollect,findQuarry,quarryFree,travelerRuntime,expeditionMaps})',context);
  const trip=a=>{
    const look=Adventurers.describe(a),style=DungeonMovement.traveler(a,look);
    const route=scene.adventurerItinerary(a,look,style);
    return {look,style,route};
  };
  return {scene,map,host,trip};
}

test('expedition route uses the actual danger and excludes protected lives on every hunt',()=>{
  const {scene,trip}=setup();
  const weak=Adventurers.describe(Adventurers.fresh(3,1)),high=Adventurers.describe(Adventurers.fresh(14,1));
  const rat=scene.adventurerDungeon(1).targets[0].e,deep=scene.adventurerDungeon(4).targets[0].e;
  assert.ok(scene.adventurerRisk(weak,rat));
  assert.ok(!scene.adventurerRisk(high,rat));
  assert.ok(!scene.adventurerRisk(weak,deep));
  for(const tag of ['tutorial','mastery','deepBoss','lieutenant','challengeBoss']){
    assert.ok(!scene.quarryFree({kind:'mon',[tag]:true},{}));
  }
  for(const a of Adventurers.normalize(null,1).people.slice(0,128)){
    for(a.trip=0;a.trip<5;a.trip++){
      if(Adventurers.outing(a,[]).kind!=='dungeon')continue;
      const {look,route}=trip(a),hunt=route.find(s=>s.action==='hunt');
      assert.ok(hunt,'no suitable goal for '+a.id+' trip '+a.trip);
      assert.ok(Adventurers.depth(hunt.scene)<=look.tier);
      assert.equal(route.filter(s=>s.action==='hunt').length,1);
      for(const {target} of hunt.sites)assert.ok(scene.adventurerRisk(look,target));
    }
  }
  const {route}=trip(Adventurers.fresh(14,1));
  assert.equal(route.slice(2,6).map(s=>s.action).join(','),'stairs,stairs,stairs,hunt');
});

test('distant trips share a single cold layout per batch while a visible visitor starts immediately',()=>{
  const {scene}=setup(),a=Adventurers.fresh(14,1),b=Adventurers.fresh(126,1);
  const view={roster:{clock:1},runtime:new Map()};
  const before=JSON.stringify(a);
  assert.equal(scene.travelerRuntime(view,a,true),null);
  assert.equal(scene.travelerRuntime(view,b,true),null);
  assert.equal(scene.expeditionMaps.size,1);
  assert.equal(JSON.stringify(a),before);
  let plan;
  for(let i=0;!plan&&i<6;i++){
    view.roster.clock+=1;
    const count=scene.expeditionMaps.size;
    plan=scene.travelerRuntime(view,a,true);
    assert.ok(scene.expeditionMaps.size<=count+1);
  }
  assert.equal(plan.route.find(stop=>stop.action==='hunt').scene,4);
  assert.equal(scene.travelerRuntime(view,b).look.region,8);
});

test('hunt time and staged encounters survive reload, quality and accuracy vary independently',()=>{
  const ranges=[[15,25],[20,35],[25,45],[30,60]];
  for(const a of Adventurers.normalize(null,1).people.slice(0,128)){
    const {tier}=Adventurers.describe(a), seconds=Adventurers.huntSeconds(a,tier);
    assert.ok(seconds>=60*ranges[tier][0]&&seconds<=60*ranges[tier][1]);
  }
  const a=Adventurers.fresh(0,1);
  const roster=Adventurers.normalize({v:2,people:[{...a,hunt:2080,search:38,site:2}]},1);
  assert.equal(roster.people[0].hunt,2080);
  assert.equal(roster.people[0].search,38);
  assert.equal(roster.people[0].site,2);
  const forged=Adventurers.normalize({v:2,people:[{...a,hunt:1e9,search:1e9,site:-1}]},1).people[0];
  assert.equal(forged.hunt,3600);
  assert.equal(forged.search,180);
  assert.equal(forged.site,0);
  const look={tier:1,skill:60};
  assert.deepEqual([.01,.06,.12,.25,.75].map(roll=>Adventurers.attackPower(look,60,()=>roll)),[0,.3,.6,.85,1]);
  const hit=(accuracy,power)=>{
    const rolls=[accuracy,power];
    return Adventurers.huntDamage(look,{diff:60},false,()=>rolls.shift());
  };
  assert.equal(hit(.99,.95),0);
  assert.equal(hit(.01,.01),0);
  assert.ok(hit(.1,.11)>0&&hit(.1,.11)<hit(.1,.8));
});

test('floor and district protect 70 percent of live monsters including simultaneous reservations',()=>{
  const {scene,map}=setup(), a=Adventurers.fresh(3,1),look=Adventurers.describe(a),hunter={fx:0,fy:0};
  a.scene=1;
  const all=scene.adventurerDungeon(a.scene).targets.map(({e})=>({...e,kind:'mon',fx:0,fy:0}));
  const local=all.filter(e=>e.huntDistrict===all[0].huntDistrict),other=all.filter(e=>!local.includes(e));
  const site={target:local[0]},pick=()=>scene.findQuarry(a,hunter,site,look);
  const reserve=Math.ceil(all.length*.7);
  map.ents=local.concat(other.slice(0,reserve-local.length));
  assert.equal(pick(),null,'floor at reserve');
  map.ents.push(other.at(-1));
  assert.equal(pick(),local[0]);
  local[0].selected=true;
  assert.equal(pick(),null,'selected counts against remaining availability');
  local[0].selected=false;
  local[0].npcHunter={};
  assert.equal(pick(),null,'another hunter already claimed this slot');
  delete local[0].npcHunter;
  map.ents=other.concat(local.slice(0,Math.ceil(local.length*.7)));
  assert.equal(pick(),null,'nearby district empty but full floor');
  map.ents.push(local.at(-1));
  assert.ok(pick());
});

test('hunters can collect more than two times and rest before another distant reward',()=>{
  const {scene,map,trip,host}=setup();
  const a=Adventurers.fresh(3,1),rt=trip(a),stop=rt.route.find(s=>s.action==='hunt');
  const view={roster:{clock:1,people:[a]},runtime:new Map([[a.id,rt]])};
  Object.assign(a,{at:stop.at,scene:stop.scene,leg:rt.route.indexOf(stop)});
  scene.travelerArrival(view,a,rt,stop,null);
  const e={x:5,y:5};
  for(let i=0;i<3;i++){
    const body=e.toCollect={x:4,y:5,loot:{mats:{1:4},gold:1}};
    scene.travelerCollect(view,a,e,.1);
    assert.ok(body.empty&&!a.returning&&a.hunt>0);
  }
  assert.deepEqual(a.bag,[{key:'1',n:12}]);
  const purse=a.purse;
  host.adventurerDefeat=()=>assert.fail('simulated combat changed the active dungeon');
  scene.travelerHunt(view,a,rt,stop,null,1);
  assert.equal(a.purse,purse,'a hunt cannot pay on the scouting tick');
  assert.ok(a.quarry);
  for(let n=0;n<60&&a.quarry;n++){
    view.roster.clock++;
    scene.travelerHunt(view,a,rt,stop,null,1);
  }
  assert.equal(a.purse,purse+2);
  assert.ok(a.search>0);
  view.roster.clock++;
  scene.travelerHunt(view,a,rt,stop,null,1);
  assert.equal(a.purse,purse+2);
  assert.equal(map.ents.length,0);
  assert.deepEqual(a.bag,[{key:'1',n:12},{key:'1',n:1}]);
  a.hp=1;
  scene.travelerHunt(view,a,rt,stop,null,1);
  assert.ok(a.returning&&!a.hunt&&rt.route[a.leg].action==='stairs');
});

test('a refused live defeat releases its target and cannot award loot',()=>{
  const {scene,trip,host}=setup(),a=Adventurers.fresh(3,1),rt=trip(a),stop=rt.route.find(s=>s.action==='hunt');
  const view={roster:{clock:1,people:[a]}},hunter={x:4,y:5,fx:4,fy:5,nextCounter:1};
  const profile=LiveCombat.profile();
  const target={...stop.target,kind:'mon',combat:{...LiveCombat.enemy(profile),profile,hp:1,max:1},x:5,y:5,fx:5,fy:5};
  Object.assign(a,{at:[4,5],scene:stop.scene,leg:rt.route.indexOf(stop),hunt:120,search:85});
  let drops=0;
  host.adventurerLoot=()=>{drops++;return {gold:1};};
  for(const accepted of [false,true]){
    host.adventurerDefeat=()=>accepted;
    hunter.quarry=target;
    target.npcHunter=hunter;
    hunter.nextHit=0;
    scene.travelerHunt(view,a,rt,stop,hunter,.1);
    for(let n=0;n<120&&hunter.quarry;n++){
      view.roster.clock+=.1;
      scene.travelerHunt(view,a,rt,stop,hunter,.1);
    }
    assert.equal(target.combat.hp,accepted?0:1);
    assert.equal(hunter.quarry,null);
    assert.equal(target.npcHunter,null);
    assert.equal(drops,accepted?1:0);
    assert.equal(hunter.toCollect,accepted?target:undefined);
  }
});

test('the third hunter on the Bilge entrance floor turns back and overflow remains on the corpse',()=>{
  const {scene,trip}=setup(),a=Adventurers.fresh(3,1),rt=trip(a),stop=rt.route.find(s=>s.action==='hunt');
  const view={roster:{clock:1,people:[a,{hp:1,hunt:10,scene:1},{hp:1,hunt:10,scene:1}]}};
  Object.assign(a,{at:stop.at,scene:stop.scene,leg:rt.route.indexOf(stop)});
  scene.travelerArrival(view,a,rt,stop,null);
  assert.ok(a.returning&&!a.hunt);
  a.bag=Array.from({length:7},()=>({key:'1',n:12}));
  const item={name:'Sword'},body={x:1,y:1,loot:{items:[item],mats:{1:2}}};
  scene.travelerCollect(view,a,{x:2,y:1,toCollect:body},.1);
  assert.equal(a.bag[7].item,item);
  assert.equal(body.loot.mats[1],2);
  assert.ok(!body.empty);
});
