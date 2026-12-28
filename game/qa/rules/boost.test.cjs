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
const Assist=require(sourcePath('sql_assist'));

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
  const questions=[],strikes=[],draws=[],notes=[],entities=[target];
  let fight=null, draft='', spent=0, engaged=0;
  const noop=()=>{};
  const host={
    state:()=>actor, fight:()=>fight, entities:()=>entities, guidedGull:()=>guided,
    encounter:()=>({act:'fight',title:'Practice',r:1,diff:1,foe:{hp:2000,max:2000}}),
    facts:()=>({distance:1,lineOfFire:true,melee:true}), weapon:()=>({w:weapon}),
    backstab:()=> 'Not available.', paused:()=>fight?.st==='prompt',
    circle:()=>1, difficulty:()=>1, manaCost:n=>n, maxMana:()=>100, maxStamina:()=>100, maxHp:()=>100,
    bandage:()=>6, heal:amount=>{const before=actor.hp;actor.hp=Math.min(100,before+amount);return actor.hp-before;},
    recoveryPreview:()=>({mana:Math.min(100,actor.mana+8),stamina:Math.min(100,actor.stamina+12)}),
    recover:()=>Object.assign(actor,host.recoveryPreview()),practice:noop, victory:(_res,_gains,f)=>{f.ent.dead=true;},
    changed:noop, save:()=>true, resume:noop, present:noop, reveal:noop, settled:noop,
    draft:()=>draft, retire:()=>{fight=null;}, message:msg=>notes.push(msg),
    task:()=>({sql:'SELECT '+(questions.length+1)}),
    open:f=>{fight=f; if(f.st==='prompt')questions.push(f.task);},
    finish:msg=>notes.push(msg), manaCommitted:n=>{spent+=n;},
    engage:e=>{e.combat.phase='chase';engaged++;},
    attack:(_d,_e,q,f)=>{
      const damage=Math.round((100+(f.damageBonusPct||0))*LiveCombat.assistDamage(f.attackAssistTier,f.ordinaryBasic)*q);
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
  function toggleBoost(){
    assert.equal(c.toggleSQL(),true);
    assert.equal(c.request(id),true);
  }
  function start(boost=true){
    if(boost&&!c.snapshot().sequence.autoBoost)toggleBoost();
    assert.equal(c.request(id),true);
    return fight;
  }
  function answer(ok,help={}){
    assert.equal(c.questionCurrent(fight),true);
    assert.equal(c.commitEligibility().ok,true);
    if(help.newTeaching)fight.task.newTeaching=true;
    Object.assign(fight,help);
    const result={ok,quality:ok?1:help.partial||0,grade:ok?'correct':help.partial?'partial':'wrong'};
    fight.queryPower=Feedback.power(result,fight.assistTier?{}:{shown:fight.shown,hint:fight.hint});
    fight.st='after';
    fight.round++;
    c.resolve(fight,result);
    return fight;
  }
  return {actor,world,target,questions,strikes,draws,notes,c,id,start,answer,host,entities,toggleBoost,
    setDraft:value=>{draft=value;},current:()=>fight,tick:()=>c.tick(4,false),
    spent:()=>spent,engaged:()=>engaged,sequence:()=>c.snapshot().sequence};
}

test('the HUD reads each target once, preserves book actions and rechecks a blocked attack',()=>{
  const {host,c,target,id,actor,entities,strikes}=exercise('swords');
  let scans=0,reads=0,open=true;
  host.entities=()=>{scans++;return entities;};
  host.facts=()=>{reads++;return {distance:1,lineOfFire:open,melee:true};};
  actor.hp=60;
  actor.bandages=2;
  target.combat.phase='chase';
  const hud=c.snapshot({catalog:false});
  assert.equal(scans,1);
  assert.equal(reads,1);
  assert.equal('techniques' in hud,false);
  const {techniques,...book}=c.snapshot();
  assert.equal(techniques.length,Techniques.catalog.length);
  assert.deepEqual({...hud},book);
  assert.equal(scans,2);
  assert.equal(reads,2);
  assert.ok(hud.actions[0].ready);
  open=false;
  assert.equal(c.request(id),false);
  assert.deepEqual(strikes,[]);
  assert.match(c.snapshot({catalog:false}).actions[0].reason,/obstacle/);
  target.combat.phase='idle';
  c.selectContact(null);
  scans=reads=0;
  const idle=c.snapshot({catalog:false});
  assert.equal(idle.target,null);
  assert.equal(idle.active,false);
  assert.equal(scans,1);
  assert.equal(reads,0);
});

test('one HUD pause and footing check still permits a theft from the active speaker',()=>{
  const {host,c,target}=exercise('swords');
  let pauses=0,swims=0;
  host.theftUnlocked=()=>true;
  host.paused=e=>{pauses++;return e!==target;};
  host.swimming=()=>{swims++;return false;};
  const hud=c.snapshot({catalog:false});
  assert.ok(hud.worldPaused);
  assert.ok(hud.actions.find(action=>action.id==='steal').ready);
  assert.equal(hud.actions[0].ready,false);
  assert.deepEqual([pauses,swims],[2,1]);
});

test('self actions use the hardest pursuer while attacks keep their selected target',()=>{
  const {host,c,target,entities}=exercise('swords');
  const other={kind:'mon',id:'other',r:3};
  c.enemy(other,{...host.encounter(),r:3}).phase='chase';
  entities.push(other);
  target.combat.phase='chase';
  const hud=c.snapshot({catalog:false});
  assert.equal(hud.actions[0].targetId,target.id);
  assert.equal(hud.actions[1].targetId,other.id);
  target.dead=true;
  assert.equal(c.snapshot({catalog:false}).target.id,other.id);
  other.npcHunter={};
  assert.equal(c.snapshot({catalog:false}).target,null);
});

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
  assert.equal(h.questions.length,0);
  assert.equal(h.actor.autoBoost,true);
  assert.equal(h.sequence().armed,false);
  assert.deepEqual(h.draws,[]);
  assert.equal(h.start(false).decision.reason,'voluntary');
  h.answer(true);
  for(let strike=1;strike<5;strike++)h.tick();
  assert.deepEqual(h.strikes,[105,105,105,105,105]);
  assert.equal(h.questions.length,1);
});

for(const [name,weapon] of [['Attack','swords'],['Spark','magery']]){
  for(const required of [false,true]){
    const opening=required?'required':'voluntary';
    test(name+' '+opening+' Boost grants five strikes before the next mandatory roll',()=>{
      for(const [help,power] of [[{},110],[{assistTier:1},100],[{assistTier:2},100],[{newTeaching:true},100],
        [{hint:2},100],
        [{readinessHelp:true},100],[{fixed:1,syntaxError:true},100]]){
        const h=exercise(weapon,{required});
        assert.equal(h.start().decision.reason,opening);
        h.answer(true,help);
        const immediate=1;
        assert.equal(h.current().ordinaryBasic,true);
        assert.equal(h.current().boostedBasic,!required);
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
        assert.equal(LiveCombat.killXpShare(h.target.combat),LiveCombat.assistXpShare(help.assistTier));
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
      assert.equal(h.engaged(),1);
      assert.equal(h.spent(),weapon==='magery'?3:0);
      assert.equal(h.actor.stamina,weapon==='swords'?97:100);
      assert.equal(h.c.snapshot().recovery.ready,false);
      assert.deepEqual(h.strikes,required?[]:[100]);
      assert.equal(h.target.combat.hp,required?2000:1900);
      h.c.resolve(f,{ok:false});
      for(let i=0;i<5;i++)h.tick();
      assert.equal(h.current(),f);
      assert.equal(h.current().st,'after');
      assert.equal(h.questions.length,1);
      assert.equal(h.notes.length,1);
      assert.equal(h.draws.length,1);
      assert.equal(h.engaged(),1);
      assert.equal(h.spent(),weapon==='magery'?3:0);
      assert.equal(h.start(false).decision.required,true);
      assert.equal(h.questions.length,2);
    });

    test(name+' '+opening+' full solution earns exactly one strike, even after restoring the original draft',()=>{
      for(const help of [{assistTier:3},{shown:1}]){
        const h=exercise(weapon,{required});
        h.start();
        h.answer(true,help);
        assert.equal(h.sequence().repeating,false);
        assert.equal(h.sequence().pips,0);
        assert.equal(h.actor.assistedAttackSequence,undefined);
        h.tick();
        assert.deepEqual(h.strikes,[100]);
        assert.equal(h.questions.length,1);
        assert.equal(LiveCombat.killXpShare(h.target.combat),.55);
      }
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

  test(weapon+' Auto Boost changes preserve repeat, remaining pips, cooldown and strike cost',()=>{
    for(const repeat of [false,true]){
      const h=exercise(weapon);
      h.start(false);
      if(!repeat)assert.equal(h.c.request(h.id),true);
      assert.equal(h.sequence().pips,4);
      assert.equal(h.sequence().repeating,repeat);
      const before=h.c.snapshot();
      assert.equal(before.recovery.ready,false);
      h.toggleBoost();
      assert.equal(h.sequence().autoBoost,true);
      assert.equal(h.questions.length,0);
      assert.deepEqual(h.c.snapshot().resources,before.resources);
      assert.deepEqual(h.c.snapshot().recovery,before.recovery);
      assert.equal(h.sequence().repeating,repeat);
      assert.equal(h.sequence().pips,4);
      h.tick();
      assert.equal(h.sequence().pips,repeat?3:4);
      assert.deepEqual(h.strikes,repeat?[100,100]:[100]);
      h.toggleBoost();
      assert.equal(h.sequence().autoBoost,false);
      assert.equal(h.sequence().repeating,repeat);
      assert.equal(h.questions.length,0);
      assert.equal(h.draws.length,1);
    }
  });

  test(weapon+' toggled Auto Boost waits until the next sequence and persists across reload',()=>{
    const h=exercise(weapon);
    h.host.mastery.actionRoll=key=>{h.draws.push(key);return .9;};
    h.start(false);
    h.toggleBoost();
    for(let i=1;i<5;i++)h.tick();
    assert.deepEqual(h.strikes,Array(5).fill(100));
    assert.equal(h.questions.length,0);
    h.tick();
    assert.equal(h.current().decision.reason,'voluntary');
    assert.equal(h.draws.length,2);
    assert.equal(h.c.cancel(),true);
    const restored=exercise(weapon,{restore:structuredClone(h.actor)});
    assert.equal(restored.sequence().autoBoost,true);
    assert.equal(restored.start(false).decision.reason,'voluntary');
    assert.equal(restored.draws.length,0);
    assert.equal(restored.c.cancel(),true);
    restored.toggleBoost();
    restored.start(false);
    assert.deepEqual(restored.strikes,[100]);
    assert.equal(restored.questions.length,1);
    assert.equal(restored.draws.length,0);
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
      assert.deepEqual(h.strikes,Array(5).fill(guided?90:100));
      assert.equal(h.questions.length,1);
      assert.equal(h.actor.assistedAttackSequence,undefined);
    }
    const lesson=exercise(weapon,{required:true});
    lesson.start(false);
    lesson.answer(true,{newTeaching:true});
    assert.equal(lesson.sequence().pips,4);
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

test('required ordinary attack can earn bonus with Auto Boost off, partial power stops after a single strike',()=>{
  for(const ok of [false,true]){
    const h=exercise('swords',{required:true});
    assert.equal(h.sequence().autoBoost,false);
    assert.equal(h.start(false).decision.required,true);
    h.answer(ok,{partial:.6});
    assert.equal(h.sequence().pips,ok?4:0);
    assert.equal(h.sequence().repeating,ok);
    assert.deepEqual(h.strikes,[ok?110:60]);
    assert.equal(h.c.snapshot().actions[0].pipBoost,ok);
    h.tick();
    assert.deepEqual(h.strikes,ok?[110,110]:[60]);
  }
});

test('a kill carries exactly the earned remainder, bonus and XP share to a same-Circle creature on deliberate attack',()=>{
  for(const help of [null,{},{assistTier:1},{assistTier:2}]){
    const h=exercise('swords',{required:!!help});
    h.target.combat.hp=1;
    h.start(false);
    if(help)h.answer(true,help);
    const boosted=!!help&&!help.assistTier;
    assert.equal(h.target.dead,true);
    assert.equal(h.sequence().pips,4);
    assert.equal(h.sequence().repeating,false);
    const next={kind:'mon',id:'next',r:1,inst:{c:1}};
    h.entities.push(next);
    assert.equal(h.c.selectTarget(next),true);
    const attack=h.c.snapshot().actions[0];
    assert.equal(attack.pipCount,4);
    assert.equal(attack.pipBoost,boosted);
    assert.equal(attack.bonusPercent,boosted?10:0);
    h.tick();
    assert.equal(h.strikes.length,1);
    h.start(false);
    assert.equal(h.sequence().pips,3);
    for(let i=0;i<3;i++)h.tick();
    assert.deepEqual(h.strikes,Array(5).fill(boosted?110:100));
    assert.equal(h.questions.length,help?1:0);
    assert.equal(h.draws.length,1);
    assert.equal(h.sequence().pips,0);
    assert.equal(LiveCombat.killXpShare(next.combat),LiveCombat.assistXpShare(help?.assistTier));
    h.tick();
    assert.equal(h.questions.length,help?2:1);
  }
});

test('swapping Circles or entering authored fights prevents any carried bonus or assistance from returning',()=>{
  for(const help of [{},{assistTier:2}]){
    for(const other of [{inst:{c:2}},{tutorial:true}]){
      const h=exercise('swords',{required:true});
      h.target.combat.hp=1;
      h.start(false);
      h.answer(true,help);
      h.tick();
      const next={kind:'mon',id:'other',r:1,inst:{c:1},...other};
      h.entities.push(next);
      assert.equal(h.c.selectTarget(next),true);
      assert.equal(h.sequence().pips,0);
      assert.equal(h.actor.assistedAttackSequence,undefined);
      const same={kind:'mon',id:'same',r:1,inst:{c:1}};
      h.entities.push(same);
      assert.equal(h.c.selectTarget(same),true);
      assert.equal(h.start(false).decision.required,true);
      assert.equal(h.questions.length,2);
      assert.equal(h.strikes.length,1);
    }
  }
});

test('one-shot supply boost can still heal after an attack miss or while earned strikes remain',()=>{
  for(const success of [false,true]){
    for(const correct of [false,true]){
      const h=exercise('swords',{required:true});
      Object.assign(h.actor,{hp:70,bandages:2});
      h.start();
      h.answer(success);
      assert.equal(h.c.toggleSQL(),true);
      assert.equal(h.c.snapshot().actions.find(a=>a.id==='supply').boostChoice,true);
      assert.equal(h.c.request('supply'),true);
      assert.equal(h.current().optionalSupport,true);
      h.answer(correct);
      assert.equal(h.actor.hp,correct?77:76);
      assert.equal(h.actor.bandages,1);
      assert.equal(h.sequence().autoBoost,true);
      assert.equal(h.sequence().pips,success?4:0);
      assert.equal(h.sequence().repeating,success);
      assert.equal(h.c.snapshot().healingRecovery.ready,false);
      h.tick();
      assert.deepEqual(h.strikes,success?[110,110]:[]);
      assert.equal(h.target.combat.hp,success?1780:2000);
    }
  }
});

test('Recover is still required when rolled, and an optional miss recovers the usual amount once',()=>{
  for(const required of [false,true]){
    for(const ok of [false,true]){
      const h=exercise('swords',{required});
      Object.assign(h.actor,{mana:70,stamina:70});
      assert.equal(h.c.toggleSQL(),true);
      assert.equal(h.c.request('recover'),true);
      const action=h.current();
      assert.equal(action.decision.required,required);
      assert.equal(!!action.optionalSupport,!required);
      h.answer(ok);
      h.c.resolve(action,{ok:true});
      assert.equal(h.actor.mana,ok?79:required?70:78);
      assert.equal(h.actor.stamina,ok?83:required?70:82);
      assert.equal(h.sequence().autoBoost,false);
      assert.equal(h.sequence().pips,0);
    }
  }
});

test('turning off Auto Boost cannot shed the assistance used on the pending draw',()=>{
  for(const tier of [1,2,3]){
    const h=exercise('swords');
    const prompt=h.start();
    prompt.assistTier=tier;
    assert.equal(h.c.cancel(),true);
    h.toggleBoost();
    h.start(false);
    assert.equal(h.questions.length,1);
    assert.equal(h.draws.length,1);
    assert.deepEqual(h.strikes,[100]);
    assert.equal(h.sequence().pips,tier===3?0:4);
    assert.equal(h.sequence().repeating,tier!==3);
    assert.equal(LiveCombat.killXpShare(h.target.combat),LiveCombat.assistXpShare(tier));
  }
});

test('a stale character, changed world or canceled question cannot commit a required attack',()=>{
  for(const stale of ['actor','world','canceled']){
    const h=exercise('swords',{required:true});
    const f=h.start(false);
    const replacement=structuredClone(h.actor);
    if(stale==='actor')h.host.state=()=>replacement;
    if(stale==='world')h.host.scope=()=>'another:tester';
    if(stale==='canceled')assert.equal(h.c.cancel(),true);
    assert.equal(h.c.questionCurrent(f),false);
    assert.equal(h.c.commitEligibility().ok,false);
    f.queryPower=1;
    h.c.resolve(f,{ok:true,quality:1});
    assert.equal(h.actor.stamina,100);
    assert.equal(replacement.stamina,100);
    assert.deepEqual(h.strikes,[]);
  }
});

test('a saved assisted sequence is scoped, bounded and cannot restore extra strikes after a reveal',()=>{
  const h=exercise('swords',{required:true});
  h.start(false);
  h.answer(true,{assistTier:2});
  for(const invalid of [null,{assistTier:3},{pips:5},{pips:-1},{guided:true},{scope:'someone else'}]){
    const restore=structuredClone(h.actor);
    Object.assign(restore.assistedAttackSequence,invalid);
    const next=exercise('swords',{restore});
    assert.equal(next.c.snapshot().actions[0].pipCount,invalid?0:4);
    next.start(false);
    assert.equal(next.questions.length,invalid?1:0);
    assert.equal(next.strikes.length,invalid?0:1);
    if(!invalid)assert.equal(LiveCombat.killXpShare(next.target.combat),.7);
  }
});

test('support preview only offers a gain after rounding and maximums',()=>{
  const h=exercise('swords');
  Object.assign(h.actor,{hp:94,bandages:2,mana:92,stamina:88});
  assert.equal(h.c.toggleSQL(),true);
  const offered=id=>!!h.c.snapshot().actions.find(a=>a.id===id).boostChoice;
  assert.equal(offered('supply'),false);
  assert.equal(offered('recover'),false);
  h.actor.hp=93;h.actor.stamina=87;
  assert.equal(offered('supply'),true);
  assert.equal(offered('recover'),true);
  Object.assign(h.world.sqlMastery.circles[1],{attempts:5,recent:Array(5).fill(1)});
  assert.equal(offered('supply'),false);
  assert.equal(offered('recover'),true);
  h.actor.mana=80;h.actor.stamina=100;
  assert.equal(offered('recover'),false);
  assert.equal(h.c.request('supply'),false);
  assert.equal(h.actor.bandages,2);
  assert.equal(h.questions.length,0);
});

test('Auto Boost can be switched off after the available bonus vanishes and respects failed saves',()=>{
  const h=exercise('swords');
  h.toggleBoost();
  h.world.sqlMastery=Mastery.fresh();
  assert.equal(h.c.toggleSQL(),true);
  h.host.save=()=>false;
  assert.equal(h.c.request(h.id),false);
  assert.equal(h.sequence().autoBoost,true);
  assert.equal(h.sequence().armed,true);
  h.host.save=()=>true;
  assert.equal(h.c.request(h.id),true);
  assert.equal(h.sequence().autoBoost,false);
  assert.equal(h.sequence().sqlEnabled,false);
  assert.equal(h.draws.length,0);
});

test('Assist preview agrees with full ordinary damage, tiered XP and the reveal limit',()=>{
  const reference='SELECT name FROM goods';
  let state=Assist.create('ordinary');
  const inherited=Assist.preview(state,reference,{mode:'basic',minimumTier:3});
  assert.equal(inherited.xp,55);
  assert.match(inherited.cost,/1 attack/);
  for(let tier=1;tier<=3;tier++){
    const options={mode:'basic',confirmFull:true};
    const next=Assist.preview(state,reference,options);
    assert.equal(next.damage,100);
    assert.equal(next.xp/100,LiveCombat.assistXpShare(tier));
    assert.match(next.cost,/No.*[Bb]oost/);
    assert.equal(/1 attack|one attack/i.test(next.cost),tier===3);
    state=Assist.reveal(state,reference,next,options);
  }
});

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
