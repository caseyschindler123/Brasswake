'use strict';
const {sourcePath} = require('../source.cjs');
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const Species=require('../../src/wilderness_species');
const Content=require('../../src/quests');
const Dungeons=require('../../src/dungeons');
const Loot=require(sourcePath('creature_loot'));
const LiveCombat=require(sourcePath('live_combat'));

test('A clean opening can preserve an ordinary ranked purse, never a second theft or elite premium',()=>{
  const e={species:'b803',combat:{cleanOpening:true}};
  const foe={hostile:true,combat:{rank:60}};
  assert.equal(Loot.purseFactor(e,foe),1.4);
  for(const change of [{special:true},{wildlife:true},{hostile:false},{combat:{rank:59}}])
    assert.equal(Loot.purseFactor(e,{...foe,...change}),1);
  for(const change of [{tutorial:true},{pocketsEmpty:true},{combat:{}}])
    assert.equal(Loot.purseFactor({...e,...change},foe),1);
  assert.equal(Loot.purseFactor({species:'b804'},foe),2);
  assert.equal(Loot.purseFactor({species:'b804'},{...foe,special:true}),1);
});

const rows=Object.values(Species.species);
const surface=rows.filter(p=>p.surface&&p.kind!=='monster'&&!/^a\d+$/.test(p.id));
const sites=rows.filter(p=>p.site);
function natural(id,r=Species.get(id).region) {
  return {kind:'mon',r,inst:{tpl:id,wilderness:true,elite:false},name:Content.MONSTERS[id][0]};
}

test('each additional surface and site species has a real identity and a finite ordinary combat profile after saving',()=>{
  assert.ok(surface.filter(p=>p.sprite===p.id).length>=107);
  assert.ok(sites.length>=60&&sites.every(p=>p.sprite===p.id));
  for(const row of [...surface,...sites]){
    const e=natural(row.id),opponent=Dungeons.combatProfile(e);
    assert.equal(e.name,row.name,row.id);
    assert.equal(opponent.id,row.id);
    assert.equal(opponent.wildlife,true,row.id);
    assert.equal(opponent.special,false);
    assert.equal(opponent.trial,undefined);
    assert.equal(LiveCombat.attacks.select(e,opponent,{}),null,row.id);
    assert.ok(Number.isInteger(opponent.circle)&&opponent.circle>=0&&opponent.circle<=8);
    for(const field of ['dangerSkill','diff','trainingDifficulty','fixedHealth']){
      assert.ok(Number.isFinite(opponent[field]),row.id+' '+field);
    }
    assert.ok(opponent.fixedHealth>0);
    if(opponent.combat){
      const c=opponent.combat;
      assert.equal(c.hp,opponent.fixedHealth);
      assert.equal(c.magic,false);
      assert.ok(c.speed>0&&c.notice>0&&c.windup>0&&c.interval>c.windup&&c.rank>0);
      assert.ok(c.low>0&&c.high>=c.low&&c.armor>=0&&c.ward>=0);
    }else assert.ok(!opponent.hostile&&opponent.animal);
    const saved=JSON.parse(JSON.stringify(e));
    assert.deepEqual(Dungeons.combatProfile(saved),opponent);
    assert.equal(Loot.identity({...saved,kind:'corpse',dead:1}),row.id);
  }
});

test('predators notice people, herds defend themselves and prey remain passive',()=>{
  for(const id of ['jaguar','anaconda','mire-serpent','wolverine','obsidian-drake','coyote','ashwing-dragon']){
    const p=Dungeons.combatProfile(natural(id));
    assert.ok(p.hostile&&p.combat&&!p.animal,id);
  }
  for(const id of ['bison','moose','wild-rime-mammoth']){
    const p=Dungeons.combatProfile(natural(id));
    assert.ok(!p.hostile&&p.combat&&!p.animal,id);
  }
  for(const id of ['s2','red-kite','burrow-bat','sandpiper','dragonfly','quail']){
    const p=Dungeons.combatProfile(natural(id));
    assert.ok(!p.hostile&&p.animal&&!p.combat,id);
  }
  const early=Dungeons.combatProfile(natural('jaguar',1));
  const late=Dungeons.combatProfile(natural('jaguar',7));
  assert.ok(early.combat.hp<late.combat.hp&&early.combat.high<late.combat.high&&early.diff<late.diff);
  assert.equal(Dungeons.combatProfile(natural('ashwing-dragon',8)).circle,8);
});

test('natural variants cannot inherit dungeon attacks, elite rewards or scripted progression',()=>{
  const dragon=natural('ashwing-dragon');
  const scripted={...dragon,species:dragon.inst.tpl,inst:{tpl:dragon.inst.tpl,dungeon:true}};
  const dungeon=Dungeons.combatProfile(scripted);
  assert.equal(dungeon.wildlife,undefined);
  assert.equal(LiveCombat.attacks.select(scripted,dungeon,{}).style,'fire');
  assert.ok(Loot.huntFinds(scripted,()=>0).length);
  assert.equal(LiveCombat.attacks.select(dragon,Dungeons.combatProfile(dragon),{}),null);
  const leader={kind:'mon',inst:{tpl:'b101',lk:'l14',lair:'L5a',lead:true,elite:true},r:5};
  assert.equal(Dungeons.combatProfile(leader).special,true);
  assert.equal(Dungeons.combatProfile(natural('l14')).special,false);
  for(const row of [...surface,...sites]){
    const e=natural(row.id);
    assert.equal(Loot.carries(e),false,row.id);
    assert.deepEqual(Loot.huntFinds(e,()=>0),[]);
    const body=Loot.filter({gold:100,mats:{5:2},items:['key'],scrolls:['rare']},e,()=>0);
    assert.deepEqual([body.gold,body.items,body.scrolls,body.mats],[0,[],[],{}]);
    assert.ok(Object.keys(body).every(k=>['gold','items','scrolls','mats','meat','hide'].includes(k)));
  }
  assert.equal(Loot.profile(natural('bison')),'game');
  assert.equal(Loot.profile(natural('anaconda')),'hide');
  assert.equal(Loot.profile(natural('geode-wyrm')),'none');
  assert.equal(Loot.profile({species:'geode-wyrm'}),'material');
});

test('bounty and protected encounters retain original identities and attacks',()=>{
  for(const bounty of Content.BOUNTIES){
    const original={kind:'mon',r:bounty.r,inst:{tpl:bounty.id}};
    const p=Dungeons.combatProfile(original);
    assert.equal(p.id,bounty.id);
    assert.equal(p.wildlife,undefined,bounty.id);
  }
  for(const id of ['b104','k2','deep1','unknown','constructor']){
    assert.equal(Dungeons.combatProfile({kind:'mon',inst:{tpl:id,wilderness:true}}).wildlife,undefined);
  }
});

function scene(){
  const key=(x,y)=>64*y+x;
  const P={fx:44,fy:8,x:44,y:8,path:[]};
  const map={w:64,h:16,occ:new Map(),ents:[]};
  const frozen=new Set();
  const e={...natural('anaconda'),x:40,fx:40,y:8,fy:8,home:[5,8],agg:true,
    terr:{shore:{wet:new Set([40,41,42,43].map(x=>key(x,8))),dry:new Set()}}};
  map.ents.push(e);
  const profile=LiveCombat.profile({circle:2});
  e.combat={...LiveCombat.enemy(profile),profile,config:{opponent:Dungeons.combatProfile(e)},hp:20,max:20};
  const host={combatRunning:()=>true,combatEnabled:()=>true,combatEnemy:e=>e.combat,aggro:()=>true};
  const context={P,map,host,LiveCombat,locked:false,document:{hidden:false},pilgrimageBout:null,
    Hydrology:{iceAt:(m,x,y)=>frozen.has(key(x,y))?'ice':'open'},
    heroOverlaps:(x,y)=>x===P.x&&y===P.y,clearSight:()=>true,creatureEdgeClear:()=>true,
    DIRV:{},interactionDistance:()=>1,faceActor(){},advanceGait(){},
    sit(m,e,x,y){e.x=x;e.y=y;},blocked:()=>true,npcStepClear:()=>false};
  const source=['scene_combat','scene_wilderness'].map(file=>
    fs.readFileSync(require.resolve('../../src/'+file),'utf8')).join('\n');
  const engine=vm.runInNewContext(source+'\n({combatEngage,combatStep,combatBlocked,combatPush,combatActions,combatFacts})',context);
  return {e,map,frozen,key,engine,P,host,context};
}

test('a thrown weapon closes on a free approach but never displaces a second creature to get there',()=>{
  for(const occupied of [false,true]){
    const {engine,context,map,e,P,key}=scene();
    const other={kind:'mon',x:40,y:8};
    // The target still stands at 40 but already owns 41 for its next step.
    P.x=P.fx=43;
    e.x=e.tx=41;e.ty=8;
    map.occ.set(key(41,8),e);
    if(occupied)map.occ.set(key(40,8),other);
    Object.assign(context,{
      Movement:require(sourcePath('movement')),world:null,piloting:()=>false,
      playerBlocked:()=>false,playerMovementClear:()=>true,clearSceneControls(){},
      D8:()=>0,dirOf:()=>0,onTile(){},
      sit(m,actor,x,y){
        assert.ok(!m.occ.has(key(x,y)),'stunning a target must not evict its neighbor');
        m.occ.delete(key(actor.x,actor.y));
        m.occ.set(key(x,y),actor);
        actor.x=x;actor.y=y;
      }
    });
    engine.combatActions.pin(e);
    assert.equal(map.occ.get(key(40,8)),occupied?other:e);
    assert.equal(map.occ.get(key(41,8)),occupied?e:undefined);
    assert.equal(e.tx,occupied?41:null);
    for(let i=0;i<12&&!engine.combatFacts(e).melee;i++)
      if(!engine.combatActions.move(e,'close',.25))break;
    assert.equal(engine.combatFacts(e).melee,!occupied);
    if(occupied)assert.ok(Math.abs(P.fx-41.66)<.00001);
  }
});

test('a radial shove reserves only legal cells, slides during stagger and stops before ice and occupants',()=>{
  for(const obstruction of ['ice','occupant','none']){
    const {engine,e,P,frozen,key,map}=scene();
    P.x=P.fx=38;
    engine.combatEngage(e);
    e.combat.rootTime=.75;
    e.combat.cooldown=.75;
    if(obstruction==='ice')frozen.add(key(42,8));
    if(obstruction==='occupant')map.occ.set(key(42,8),{});
    const steps=obstruction==='none'?3:1;
    assert.equal(engine.combatPush(e,3,true),steps);
    assert.equal(e.x,40+steps);
    assert.equal(e.fx,40);
    engine.combatStep(.04);
    assert.ok(e.fx>40&&e.fx<41);
    engine.combatStep(.25);
    assert.equal(e.fx,e.x);
    assert.equal(e.tx,null);
    assert.equal(e.combat.repelling,false);
  }
});

test('distant idle wildlife skips player checks but updates strikes, alert decay and nearby detection',()=>{
  const {e,P,engine,host}=scene();
  let ground=0,aggro=0;
  host.aggro=()=>{aggro++;return true;};
  host.safeGround=()=>{ground++;return false;};
  e.terr={wilderness:true,mode:'pack'};
  e.inst={tpl:'b403'};
  e.combat.striking=.5;
  P.x=P.fx=8;
  engine.combatStep(.25);
  assert.equal(e.combat.striking,.25);
  assert.equal(e.combat.phase,'idle');
  assert.deepEqual([ground,aggro],[0,0]);
  Object.assign(e.combat,{phase:'alert',awareness:90});
  engine.combatStep(.1);
  assert.ok(e.combat.awareness<90&&e.combat.awareness>0);
  assert.deepEqual([ground,aggro],[1,0]);
  P.x=P.fx=41;
  engine.combatStep(.4);
  assert.equal(e.combat.phase,'chase');
  assert.deepEqual([ground,aggro],[2,1]);
});

test('a roaming swimmer chases from its current position, respects the shore and cannot be pushed onto ice',()=>{
  const {e,frozen,key,map,engine,P}=scene();
  assert.equal(engine.combatBlocked(e,41,8),false);
  assert.equal(engine.combatBlocked(e,41,9),true);
  assert.equal(engine.combatBlocked(e,44,8),true);
  map.occ.set(key(41,8),{});
  assert.equal(engine.combatBlocked(e,41,8),true);
  map.occ.clear();
  assert.equal(engine.combatEngage(e),true);
  assert.deepEqual([...e.pursuitAnchor],[40,8]);
  engine.combatStep(.4);
  assert.equal(e.combat.phase,'chase');
  assert.equal(e.x,41);
  frozen.add(key(40,8));
  assert.equal(engine.combatPush(e),0);
  frozen.clear();
  assert.equal(engine.combatPush(e),1);
  assert.equal(e.x,40);
  P.x=P.fx=8;
  for(let i=0;i<30;i++)engine.combatStep(.4);
  assert.equal(e.combat.phase,'idle');
  assert.equal(e.pursuitAnchor,undefined);
});

test('a mobile wolf pack can notice a player beyond its original leash while an authored guard keeps its post',()=>{
  const {engine,e,P}=scene();
  P.x=P.fx=41;
  e.terr={wilderness:true,mode:'pack'};
  e.inst={tpl:'b403',wilderness:false};
  for(let i=0;i<5;i++)engine.combatStep(.1);
  assert.equal(e.combat.phase,'chase');
  assert.deepEqual([...e.pursuitAnchor],[40,8]);
  const guard=scene();
  guard.e.terr={};
  guard.e.inst={tpl:'b104'};
  for(let i=0;i<8;i++)guard.engine.combatStep(.4);
  assert.equal(guard.e.combat.phase,'idle');
  assert.equal(guard.e.pursuitAnchor,undefined);
});

test('a blocked return cannot strand a roaming swimmer in combat',()=>{
  const {engine,e,frozen,key,P}=scene();
  engine.combatEngage(e);
  engine.combatStep(.4);
  frozen.add(key(40,8));
  P.x=P.fx=8;
  e.combat.phase='return';
  for(let i=0;i<4;i++)engine.combatStep(.4);
  assert.equal(e.combat.phase,'idle');
  assert.equal(e.x,41);
  assert.equal(e.pursuitAnchor,undefined);
});
