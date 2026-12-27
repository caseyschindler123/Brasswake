'use strict';
const {sourcePath} = require('../source.cjs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const LiveCombat=require(sourcePath('live_combat'));
const Techniques=require('../../src/techniques');
const Mastery=require('../../src/sql_mastery');
const Feedback=require('../../src/query_feedback');

// Bind the same two globals as the shipped controller in a disposable context.
const Controller=vm.runInNewContext(
  fs.readFileSync(sourcePath('combat_controller'),'utf8')+'\nCombatController',
  {LiveCombat,Techniques,structuredClone}
);

function exercise(weapon,{required=false,restore,guided=false,fresh=false}={}){
  const actor=restore || {uid:'tester',sk:{},attr:{dex:10},hp:100,mana:100,stamina:100};
  const world={sqlMastery:Mastery.fresh()};
  if(!fresh)Object.assign(world.sqlMastery.circles[1],{attempts:10,recent:Array(10).fill(1)});
  const target={kind:'mon',id:'practice',r:1,inst:{tpl:guided?'b102':'b401'}};
  const questions=[],strikes=[],draws=[],notes=[];
  let fight=null, draft='', spent=0, engaged=0;
  const noop=()=>{};
  const host={
    state:()=>actor, fight:()=>fight, entities:()=>[target], guidedGull:()=>guided,
    encounter:()=>({act:'fight',title:'Practice',r:1,diff:1,foe:{hp:2000,max:2000}}),
    facts:()=>({distance:1,lineOfFire:true,melee:true}), weapon:()=>({w:weapon}),
    backstab:()=> 'Not available.', paused:()=>fight?.st==='prompt',
    circle:()=>1, manaCost:n=>n, maxMana:()=>100, maxStamina:()=>100, maxHp:()=>100,
    changed:noop, save:()=>true, resume:noop, present:noop, reveal:noop, settled:noop,
    draft:()=>draft, retire:()=>{fight=null;}, message:msg=>notes.push(msg),
    task:()=>({sql:'SELECT '+(questions.length+1)}),
    open:f=>{fight=f; if(f.st==='prompt')questions.push(f.task);},
    finish:msg=>notes.push(msg), manaCommitted:n=>{spent+=n;},
    engage:e=>{e.combat.phase='chase';engaged++;},
    attack:(_d,_e,q,f)=>{
      const damage=Math.round((100+(f.damageBonusPct||0))*LiveCombat.assistDamage(f.attackAssistTier)*q);
      strikes.push(damage);
      return {damage};
    },
    mastery:{
      summary:circle=>Mastery.summary(world,circle),
      policy:Mastery.policy,
      // An optional draw on the first attempt, then force a required roll.
      actionRoll:key=>{draws.push(key);return required||draws.length>1||restore ? .1 : .9;}
    }
  };
  const c=Controller.create(host), id='basic.'+weapon;
  assert.ok(c.selectTarget(target));
  function start(boost=true){
    if(boost)assert.equal(c.toggleSQL(),true);
    assert.equal(c.request(id),true);
    return fight;
  }
  function answer(ok,help={}){
    assert.equal(c.questionCurrent(fight),true);
    assert.equal(c.commitEligibility().ok,true);
    if(help.newTeaching)fight.task.newTeaching=true;
    Object.assign(fight,help);
    const result={ok,quality:ok?1:0,grade:ok?'correct':'wrong'};
    fight.queryPower=Feedback.power(result,fight.assistTier?{}:{shown:fight.shown,hint:fight.hint});
    fight.st='after';
    fight.round++;
    c.resolve(fight,result);
    return fight;
  }
  return {actor,world,target,questions,strikes,draws,notes,c,id,start,answer,
    setDraft:value=>{draft=value;},current:()=>fight,tick:()=>c.tick(4,false),
    spent:()=>spent,engaged:()=>engaged,sequence:()=>c.snapshot().sequence};
}

test('a fresh Circle explains the locked Boost and offers a choice at the first eligible threshold',()=>{
  const h=exercise('swords',{fresh:true});
  assert.equal(h.sequence().boostBlock,'mastery');
  assert.equal(h.sequence().sqlEnabled,false);
  assert.equal(h.c.toggleSQL(),false);
  assert.deepEqual(h.draws,[]);
  assert.equal(h.actor.stamina,100);
  assert.deepEqual(Mastery.nextImprovement(h.world,1),{answers:5,automaticPercent:25});
  const progress=h.world.sqlMastery.circles[1];
  Object.assign(progress,{attempts:4,recent:[1,1,1,1]});
  assert.equal(Mastery.nextImprovement(h.world,1).answers,1);
  assert.equal(h.sequence().sqlEnabled,false);
  progress.attempts++;
  progress.recent.push(1);
  assert.equal(h.sequence().sqlEnabled,true);
  assert.equal(h.c.toggleSQL(),true);
  const attack=h.c.snapshot().actions.find(action=>action.id===h.id);
  assert.equal(attack.boostChoice,true);
  assert.equal(attack.bonusPercent,5);
  assert.equal(h.c.request(h.id),true);
  assert.equal(h.questions.length,1);
  h.answer(true);
  for(let strike=0;strike<5;strike++)h.tick();
  assert.deepEqual(h.strikes,[105,105,105,105,105]);
  assert.equal(h.questions.length,1);
});

for(const [name,weapon] of [['Attack','swords'],['Spark','magery']]){
  for(const required of [false,true]){
    const opening=required?'required':'voluntary';
    test(name+' '+opening+' Boost grants five strikes before the next mandatory roll',()=>{
      for(const [help,power] of [[{},110],[{assistTier:3,shown:1},100],[{newTeaching:true},100],
        [{shown:1},100],[{hint:2},100],
        [{readinessHelp:true},100],[{fixed:1,syntaxError:true},100]]){
        const h=exercise(weapon,{required});
        assert.equal(h.start().decision.reason,opening);
        h.answer(true,help);
        const immediate=required?1:0;
        assert.equal(h.strikes.length,immediate);
        assert.equal(h.sequence().pips,5-immediate);
        for(let i=immediate;i<5;i++){
          h.tick();
          assert.equal(h.strikes.length,i+1);
          assert.equal(h.questions.length,1);
          assert.equal(h.sequence().pips,4-i);
          assert.equal(h.draws.length,1);
        }
        assert.deepEqual(h.strikes,Array(5).fill(power));
        assert.equal(h.spent(),weapon==='magery'?15:0);
        h.tick();
        assert.equal(h.current().decision.required,true);
        assert.equal(h.questions.length,2);
        assert.equal(h.strikes.length,5);
        assert.equal(h.draws.length,2);
      }
    });
    test(name+' '+opening+' wrong Boost stops on the failed result until deliberate retry',()=>{
      const h=exercise(weapon,{required});
      h.start();
      const f=h.answer(false);
      assert.equal(h.sequence().repeating,false);
      assert.equal(h.sequence().pips,0);
      assert.equal(h.engaged(),required?1:0);
      assert.equal(h.spent(),required&&weapon==='magery'?3:0);
      assert.equal(h.actor.stamina,required&&weapon==='swords'?97:100);
      assert.equal(h.c.snapshot().recovery.ready,!required);
      h.c.resolve(f,{ok:false});
      for(let i=0;i<5;i++)h.tick();
      assert.equal(h.current(),f);
      assert.equal(h.current().st,'after');
      assert.equal(h.questions.length,1);
      assert.equal(h.notes.length,1);
      assert.equal(h.draws.length,1);
      assert.equal(h.engaged(),required?1:0);
      assert.equal(h.spent(),required&&weapon==='magery'?3:0);
      assert.equal(h.sequence().retry,required?0:5);
      assert.equal(h.start(false).decision.required,true);
      assert.equal(h.questions.length,2);
    });
  }
}

for(const weapon of ['swords','magery']){
  test(weapon+' reopens the existing required question and draft through cancellation, repair and reload',()=>{
    const h=exercise(weapon,{required:true});
    const question=h.start(false);
    h.setDraft('SELECT broken');
    Object.assign(question,{fixed:1,syntaxError:true});
    assert.equal(h.c.rememberQuestion(),true);
    assert.equal(h.c.cancel(),true);
    h.tick();
    assert.equal(h.questions.length,1);
    assert.equal(h.sequence().pips,0);
    const retry=h.start();
    assert.equal(retry.task,question.task);
    assert.equal(retry.decision,question.decision);
    assert.equal(h.draws.length,1);
    assert.equal(h.c.cancel(),true);

    const reopened=exercise(weapon,{restore:JSON.parse(JSON.stringify(h.actor))});
    const repaired=reopened.start();
    assert.equal(repaired.decision.receipt,question.decision.receipt);
    assert.equal(repaired.fixed,1);
    assert.equal(repaired.drafts[repaired.task.sql],'SELECT broken');
    assert.equal(reopened.draws.length,0);
    assert.equal(reopened.spent(),0);
    reopened.answer(true);
    for(let i=0;i<4;i++)reopened.tick();
    assert.deepEqual(reopened.strikes,Array(5).fill(100));
    assert.equal(reopened.questions.length,1);
    assert.equal(reopened.draws.length,0);
  });

  test(weapon+' voluntary refresh retains repeat setting, cooldown and strike cost',()=>{
    for(const repeat of [false,true]){
      const h=exercise(weapon);
      h.start(false);
      if(!repeat)assert.equal(h.c.request(h.id),true);
      assert.equal(h.sequence().pips,4);
      assert.equal(h.sequence().repeating,repeat);
      const before=h.c.snapshot();
      assert.equal(before.recovery.ready,false);
      h.start();
      h.answer(true);
      assert.deepEqual(h.c.snapshot().resources,before.resources);
      assert.deepEqual(h.c.snapshot().recovery,before.recovery);
      assert.equal(h.sequence().repeating,repeat);
      assert.equal(h.sequence().pips,5);
      h.tick();
      assert.equal(h.sequence().pips,repeat?4:5);
      assert.deepEqual(h.strikes,repeat?[100,110]:[100]);
    }
  });

  test(weapon+' failed refresh leaves old attacks available, stops and waits for player input',()=>{
    const h=exercise(weapon);
    h.start(false);
    h.start();
    h.answer(false);
    h.tick();
    assert.equal(h.sequence().pips,4);
    assert.equal(h.sequence().retry,5);
    assert.equal(h.sequence().repeating,false);
    assert.deepEqual(h.strikes,[100]);
    h.start(false);
    assert.deepEqual(h.strikes,[100,100]);
    assert.equal(h.questions.length,1);
    assert.equal(h.sequence().retry,4);
  });

  test(weapon+' unboosted mandatory assistance and guided gulls still carry their assistance tier',()=>{
    for(const guided of [true,false]){
      const h=exercise(weapon,{required:true,guided});
      if(guided)assert.equal(h.c.toggleSQL(),false);
      h.start(false);
      h.answer(true,{assistTier:2});
      assert.equal(h.sequence().pips,4);
      assert.equal(h.sequence().assistTier,2);
      assert.equal(h.actor.assistedAttackSequence.pips,4);
      for(let i=0;i<4;i++)h.tick();
      assert.deepEqual(h.strikes,Array(5).fill(90));
      assert.equal(h.questions.length,1);
      assert.equal(h.actor.assistedAttackSequence,undefined);
    }
    const lesson=exercise(weapon,{required:true});
    lesson.start(false);
    lesson.answer(true,{newTeaching:true});
    assert.equal(lesson.sequence().pips,0);
    assert.deepEqual(lesson.strikes,[100]);
  });

  test(weapon+' rejects a changed Circle or missing resources before Boost commitment',()=>{
    const h=exercise(weapon);
    h.start();
    h.target.inst.c=2;
    assert.equal(h.c.commitEligibility().ok,false);
    delete h.target.inst.c;
    h.actor[weapon==='magery'?'mana':'stamina']=0;
    assert.equal(h.c.commitEligibility().ok,false);
    assert.equal(h.spent(),0);
    assert.equal(h.sequence().pips,0);
  });
}

test('a registered ripe plot offers Boost only while eligible and toggles without spending the crop',()=>{
  const Farm=require('../../src/farm'), FarmField=require('../../src/farm_field');
  const FieldJournal=require('../../src/field_journal');
  const screen=vm.runInNewContext(fs.readFileSync(sourcePath('farm_screen'),'utf8')+'\nFarmScreen',
    {Farm,FarmField,FieldJournal});
  const actor={uid:'owner',sk:{harvesting:30}}, entity={kind:'farmplot',hid:'home',cell:'0,0'};
  const crop={id:'oats',elapsed:Farm.crops.oats.time*Farm.minute,life:1};
  const tile={crop},farm={gold:8,parcels:{home:{tiles:{'0,0':tile}}}};
  const original=structuredClone(farm);
  let earned=false,armed=false,near=true;
  const ui=screen.create({farm:()=>farm,character:()=>actor,world:()=>0,reach:()=>near,
    estate:()=>({id:'home'}),skill:key=>actor.sk[key]||0,
    workState:(op,frame,key)=>{
      assert.equal(frame.liveEntity,entity);
      const req=FarmField.taskRequest(farm,actor,op,frame,key);
      if (!req||typeof req==='string'||!FarmField.workComponent(farm,req)) return null;
      return earned?{bonus:5,effect:'samples'}:{locked:'Finish practice'};
    },
    workArmed:()=>armed,workNotice:()=>armed?'Ready':'Arm',toggleWork:()=>armed=!armed});
  const menu=()=>ui.registeredFarm(entity,'plot',{});
  const submit=cmd=>ui.registeredCommand(entity,'plot',{},cmd);
  assert.equal(menu().rows[0].reason,'Finish practice');
  assert.match(submit(menu().rows[0].command),/no longer available/);
  assert.equal(armed,false);
  earned=true;
  const arm=menu().rows[0].command;
  assert.equal(submit(arm),true);
  assert.match(submit(arm),/no longer available/);
  const [cancel,harvest]=menu().rows;
  assert.equal(harvest.sqlBonus,5);
  assert.equal(harvest.command.kind,'query');
  assert.equal(submit(harvest.command).frame.entity,entity);
  assert.equal(submit(cancel.command),true);
  assert.equal(armed,false);
  assert.equal(menu().actions.find(a=>a.id==='harvest').sqlBonus,undefined);
  assert.deepEqual(farm,original);
  near=false;
  assert.match(submit(arm),/no longer available/);
  near=true;
  delete tile.crop;
  tile.soil='rough';
  assert.match(submit(arm),/no longer available/);
  assert.equal(armed,false);
});
