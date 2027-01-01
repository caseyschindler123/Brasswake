'use strict';
const {sourcePath} = require('../source.cjs');
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const LiveCombat=require(sourcePath('live_combat'));
const Techniques=require('../../src/techniques');
const Feedback=require('../../src/query_feedback');
const Assist=require(sourcePath('sql_assist'));

// Bind the same two globals as the shipped controller in a disposable context.
const Controller=vm.runInNewContext(
  fs.readFileSync(sourcePath('combat_controller'),'utf8')+'\nCombatController',
  {LiveCombat,Techniques,structuredClone}
);

function exercise(weapon,{restore,guided=false,allowance=5}={}){
  const actor=restore || {uid:'tester',sk:{},attr:{dex:10},hp:100,mana:100,stamina:100};
  const target={kind:'mon',id:'practice',r:1,inst:{tpl:guided?'b102':'b401'}};
  const questions=[],strikes=[],notes=[],entities=[target];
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
      const damage=Math.round(100*LiveCombat.assistDamage(f.attackAssistTier)*q);
      strikes.push(damage);
      return {damage};
    },
    mastery:{summary:()=>({allowance})}
  };
  const c=Controller.create(host), id='basic.'+weapon;
  assert.ok(c.selectTarget(target));
  function start(){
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
  return {actor,target,questions,strikes,notes,c,id,start,answer,host,entities,
    setDraft:value=>{draft=value;},current:()=>fight,tick:()=>c.tick(4,false),
    spent:()=>spent,engaged:()=>engaged,sequence:()=>c.snapshot().sequence};
}

test('only unspent defense practice needs a pursuit check during recovery',()=>{
  const h=exercise('swords');
  let scans=0;
  h.host.entities=()=>{scans++;return h.entities;};
  for(let i=0;i<60;i++)h.c.tick(1/60,false);
  assert.equal(scans,0);
  h.start();h.answer(true);
  assert.equal(h.target.combat.phase,'chase');
  scans=0;
  h.c.tick(.01,false);
  h.c.tick(.01,false);
  assert.equal(scans,2,'keep practice during the chase');
  h.target.combat.phase='idle';
  h.c.tick(.01,false);
  assert.equal(scans,3,'clear practice when the last pursuer leaves');
  h.c.tick(.01,false);
  assert.equal(scans,3);
});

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

test('Snoop opens only a selected traveler and respects skill recovery and blocked attempts',()=>{
  const {host,c,target}=exercise('swords');
  const opened=[];
  host.steal=e=>{opened.push(e);return true;};
  assert.equal(c.request('snoop'),false,'Monster is not a traveler');
  target.kind='adventurer';
  c.selectContact(target);
  assert.equal(c.request('steal'),false,'Steal cannot open a backpack');
  host.covert=()=> 'Hide or approach from behind.';
  assert.equal(c.request('snoop'),false);
  host.covert=()=>'';
  assert.equal(c.request('snoop'),true);
  assert.equal(c.request('snoop'),false,'No second attempt during recovery');
  assert.deepEqual(opened,[target]);
});

test('Steal requires a selected, reachable target and still respects recovery',()=>{
  const {host,c,target}=exercise('swords');
  const opened=[];
  host.steal=e=>{opened.push(e);return true;};
  host.covert=()=> 'Learn a page from the Book of Shadows.';
  assert.equal(c.request('steal'),false);
  host.covert=()=>'';
  c.selectContact(null);
  assert.equal(c.request('steal'),false);
  c.selectTarget(target);
  assert.equal(c.request('steal'),true);
  assert.equal(c.request('steal'),false);
  assert.deepEqual(opened,[target]);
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
  const other={kind:'mon',r:3};
  c.enemy(other,{...host.encounter(),r:3}).phase='chase';
  assert.match(other.id,/^live-\d+$/);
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

test('each bank shuffles complete 100-presentation sets and retains its exact position on reload',()=>{
  const mix=[[100],[25,75],[10,20,70],[6,12,17,65],[4,8,12,16,60],
    [3,6,9,12,15,55],[2,5,7,10,12,14,50],[2,4,6,8,10,12,13,45],[2,3,5,7,8,10,12,13,40]];
  const actor={};
  for(const [circle,row] of mix.entries()){
    let bank=LiveCombat.normalizeOffense(actor,'test').banks[circle];
    for(let round=0;round<3;round++){
      const counts=row.map(()=>0);
      for(let i=0;i<100;i++){
        const draw=LiveCombat.drawCircle(bank,circle);
        if(i===45)bank=LiveCombat.normalizeOffense(actor,'test').banks[circle];
        assert.equal(LiveCombat.drawCircle(bank,circle),draw);
        counts[draw]++;
        bank.position++;
      }
      assert.deepEqual(counts,row);
    }
  }
});

test('all learned, rare and dynamic actions have an explicit policy',()=>{
  const h=exercise('swords');
  for(const a of [...Techniques.catalog,...h.c.snapshot().actions,h.c.descriptor('backstab')])
    assert.equal(Controller.offensive(a),a.target==='enemy'&&!['covert','false-footfall'].includes(a.effect),a.id);
  assert.throws(()=>Controller.offensive({effect:'unknown'}),/Unclassified/);
  assert.equal(Techniques.get('swords.cross-cut').power,1.7);
  assert.equal(Techniques.get('magery.fireball').power,1.75);
  const finish=Techniques.get('swords.final-stroke');
  assert.equal(Techniques.power(finish,25,100),1.55);
  assert.equal(Techniques.power(finish,24,100),2.8);
  assert.ok(Techniques.power(finish,24,100)>Techniques.get('swords.cross-cut').power);
  assert.equal(Techniques.power(Techniques.get('maces.judgment'),20,100,true),2.4);
});

function prepareTechnique(h){
  h.actor.sk.swords=100;
  for(const [i,id] of ['swords.cross-cut','swords.guard-break'].entries()){
    h.actor.techniques.learned[id]=true;
    h.actor.techniques.equipped[i]=id;
  }
}
test('a Technique can open a lower question, pays once for a miss and shares Cross Cut’s five-second lock across slots',()=>{
  const h=exercise('swords',{allowance:10});
  prepareTechnique(h);
  const bank=h.actor.offense.banks[1];
  bank.order=[...Array(25).fill(0),...Array(75).fill(1)];bank.position=0;
  h.host.attack=()=>({hits:[0,0],damage:0});
  assert.equal(h.c.request('swords.cross-cut'),true);
  assert.equal(h.current().kc,0);
  assert.equal(h.c.snapshot().target.sqlCircle,1);
  h.answer(true);
  assert.equal(h.sequence().repeating,false);
  assert.equal(bank.remaining,9);
  assert.equal(h.actor.offense.banks[0].remaining,0);
  assert.equal(h.actor.stamina,93);
  h.c.resolve(h.current(),{ok:true});
  assert.equal(bank.remaining,9);
  assert.equal(h.c.snapshot().loadout[1].techniqueRemaining,5);
  h.c.tick(2,false);
  assert.equal(h.c.request('swords.guard-break'),false);
  assert.equal(h.c.request(h.id),true);
  assert.equal(bank.remaining,8);
  assert.equal(h.questions.length,1);
  assert.equal(h.c.request(h.id),true);
  h.host.weapon=()=>({w:'fencing'});
  h.c.tick(1,false);
  h.host.weapon=()=>({w:'swords'});
  assert.equal(h.c.snapshot().loadout[0].techniqueRemaining,2);
  const restored=exercise('swords',{restore:structuredClone(h.actor)});
  assert.equal(restored.sequence().repeating,false);
  assert.equal(restored.c.request('swords.cross-cut'),false);
  restored.host.paused=()=>true;
  restored.tick();
  restored.host.paused=()=>false;
  restored.c.tick(3,false);
  assert.equal(restored.c.request('swords.guard-break'),true);
  assert.equal(restored.sequence().remaining,7);
});

test('Mana Siphon restores only the player on a caster hit and reports the actual amount',()=>{
  for (const [magic,mana,restore] of [[true,50,10],[true,100,4],[false,50,0]]) {
    const h=exercise('magery'), id='magery.mana-siphon';
    h.actor.sk.magery=100;
    h.actor.mana=mana;
    h.actor.techniques.learned[id]=true;
    h.actor.techniques.equipped[0]=id;
    assert.equal(h.c.request(id),true);
    const enemy=h.target.combat;
    enemy.profile={...enemy.profile,magic};
    enemy.mana=17;
    const result=h.current();
    h.answer(true);
    assert.equal(h.c.snapshot().casting.id,id);
    assert.equal(h.actor.mana,mana-4);
    h.c.tick(.8,false);
    assert.ok(Math.abs(h.actor.mana-Math.min(100,mana-4+restore+.8*.6))<1e-8);
    assert.equal(enemy.mana,17);
    if(magic)assert.ok(result.pline.includes('Restored '+restore+' mana.'));
    else assert.doesNotMatch(result.pline,/Restored/);
  }
});

test('failed Technique still pays costs and ends the loop',()=>{
  const h=exercise('swords');
  prepareTechnique(h);
  assert.ok(h.c.request('swords.cross-cut'));
  h.answer(false);
  assert.equal(h.actor.stamina,93);
  assert.equal(h.sequence().remaining,0);
  assert.equal(h.c.snapshot().loadout[1].techniqueRemaining,5);
  assert.deepEqual(h.strikes,[]);
});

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
    assert.equal(h.sequence().remaining,0);
    const retry=h.start();
    assert.equal(retry.task,question.task);
    assert.equal(retry.decision.receipt,question.decision.receipt);
    assert.equal(h.actor.offense.banks[1].position,1);
    assert.equal(h.c.cancel(),true);

    const reopened=exercise(weapon,{restore:JSON.parse(JSON.stringify(h.actor))});
    const repaired=reopened.start();
    assert.equal(repaired.decision.receipt,question.decision.receipt);
    assert.equal(repaired.fixed,1);
    assert.equal(repaired.drafts[repaired.task.sql],'SELECT broken');
    assert.equal(reopened.actor.offense.banks[1].position,1);
    assert.equal(reopened.spent(),0);
    reopened.answer(true);
    for(let i=0;i<4;i++)reopened.tick();
    if(weapon==='magery')reopened.c.tick(.7,false);
    assert.deepEqual(reopened.strikes,Array(5).fill(100));
    assert.equal(reopened.questions.length,1);
    assert.equal(reopened.actor.offense.banks[1].position,1);
  });

  test(weapon+' assistance, XP and refill stay on every charge including the last',()=>{
    for(const tier of [0,1,2,3]){
      const h=exercise(weapon);
      h.start();
      h.answer(true,{assistTier:tier});
      const count=tier===3?1:5;
      assert.equal(h.sequence().remaining,count-1);
      for(let i=1;i<count;i++)h.tick();
      if(weapon==='magery')h.c.tick(.7,false);
      assert.equal(h.sequence().remaining,0);
      assert.deepEqual(h.strikes,Array(count).fill(100-5*tier));
      assert.equal(LiveCombat.killXpShare(h.target.combat),LiveCombat.assistXpShare(tier));
      h.tick();
      assert.equal(h.sequence().repeating,true);
      assert.equal(h.questions.length,2);
      assert.notEqual(h.questions[0].sql,h.questions[1].sql);
    }
  });
  test(weapon+' guided gulls remain separate from ordinary banks',()=>{
    const h=exercise(weapon,{guided:true});
    h.start();h.answer(true,{assistTier:2});
    assert.equal(h.actor.assistedAttackSequence.pips,4);
    assert.equal(h.c.snapshot().sequence.gullRemaining,4);
    assert.equal(h.actor.offense.banks[0].remaining,0);
    assert.equal(h.c.snapshot().target.remaining,undefined);
    h.tick();
    if(weapon==='magery')h.c.tick(.7,false);
    assert.deepEqual(h.strikes,[90,90]);
  });
  test(weapon+' rejects changed Circle and missing resources before commitment',()=>{
    const h=exercise(weapon);
    h.start();
    h.target.inst.c=2;
    assert.equal(h.c.commitEligibility().ok,false);
    delete h.target.inst.c;
    h.actor[weapon==='magery'?'mana':'stamina']=0;
    assert.equal(h.c.commitEligibility().ok,false);
    assert.equal(h.spent(),0);
    assert.equal(h.sequence().remaining,0);
  });
}

test('switching targets stops Attack, keeps balances and never redirects a new swing',()=>{
  const h=exercise('swords',{allowance:15});
  h.start();h.answer(true,{assistTier:1});
  const other={kind:'mon',id:'other',inst:{c:2}};
  h.entities.push(other);
  h.c.selectTarget(other,true);
  assert.equal(h.c.targetEntity(),h.target);
  h.c.selectTarget(other);
  h.tick();
  assert.equal(h.questions.length,1);
  assert.equal(h.sequence().repeating,false);
  assert.equal(h.sequence().remaining,0);
  h.start();h.answer(true);h.c.selectTarget(h.target);
  assert.equal(h.sequence().remaining,14);
  h.tick();
  h.start();
  assert.equal(h.sequence().remaining,13);
  assert.deepEqual(h.strikes,[95,100,95]);
  h.c.selectTarget(other);
  assert.equal(h.sequence().remaining,14);
});
test('a kill leaves the bank and help for a deliberate same-Circle follow-up',()=>{
  for(const tier of [0,1,2]){
    const h=exercise('swords');
    h.target.combat.hp=1;
    h.start();h.answer(true,{assistTier:tier});
    assert.equal(h.target.dead,true);
    assert.equal(h.sequence().repeating,false);
    const next={kind:'mon',id:'next',inst:{c:1}};
    h.entities.push(next);
    assert.equal(h.c.selectTarget(next),true);
    assert.equal(h.sequence().remaining,4);
    h.tick();
    assert.equal(h.strikes.length,1);
    h.start();
    for(let i=0;i<3;i++)h.tick();
    assert.deepEqual(h.strikes,Array(5).fill(100-5*tier));
    assert.equal(h.questions.length,1);
    assert.equal(LiveCombat.killXpShare(next.combat),LiveCombat.assistXpShare(tier));
    h.tick();
    assert.equal(h.questions.length,2);
  }
});
test('tap to stop during recovery or approach, without spending another action',()=>{
  const h=exercise('swords');
  let callback,validate;
  h.host.facts=()=>({distance:4,melee:false,lineOfFire:true});
  h.host.approach=(_e,_range,v,c)=>{callback=c;validate=v;return true;};
  h.start();assert.ok(h.sequence().repeating);
  h.start();assert.equal(validate(),'cancel');assert.equal(callback(),false);
  assert.equal(h.questions.length,0);
  h.host.facts=()=>({distance:1,melee:true,lineOfFire:true});
  h.start();h.answer(true);h.start();h.tick();
  assert.equal(h.sequence().repeating,false);
  assert.equal(h.sequence().remaining,4);
  assert.deepEqual(h.strikes,[100]);
});

test('pending draft, highest help and repair follow a change of weapon or Technique',()=>{
  const h=exercise('swords');
  prepareTechnique(h);
  const first=h.start();
  Object.assign(first,{assistTier:2,fixed:1});
  h.setDraft('SELECT 17');
  h.c.cancel();
  assert.ok(h.c.request('swords.cross-cut'));
  assert.equal(h.current().decision.receipt,first.decision.receipt);
  assert.equal(h.current().assistTier,2);
  assert.equal(h.current().fixed,1);
  assert.equal(h.current().drafts[first.task.sql],'SELECT 17');
  h.answer(true);
  assert.equal(h.actor.offense.banks[1].position,1);
  assert.deepEqual(h.strikes,[90]);
});

test('a grade survives lost eligibility and pays only on the next explicit legal action',()=>{
  const h=exercise('swords');
  const f=h.start();
  f.st='after';f.queryPower=1;h.actor.stamina=0;
  h.c.resolve(f,{ok:true,quality:1});
  assert.equal(h.engaged(),0);
  assert.equal(h.sequence().repeating,false);
  h.actor.stamina=100;
  h.tick();
  assert.equal(h.engaged(),0);
  h.start();
  assert.equal(h.questions.length,1);
  assert.equal(h.sequence().remaining,4);
  assert.equal(h.actor.stamina,97);
});
test('support uses separate healing, supply and recovery without opening SQL or spending offense',()=>{
  const h=exercise('swords');
  Object.assign(h.actor,{hp:20,bandages:2,stamina:70});
  assert.ok(h.c.request('supply'));
  assert.equal(h.actor.hp,26);
  assert.equal(h.actor.bandages,1);
  assert.ok(!h.c.request('supply'));
  assert.ok(h.c.request('recover'));
  assert.equal(h.actor.stamina,82);
  assert.equal(h.questions.length,0);
  assert.equal(h.sequence().remaining,0);
  h.c.tick(4,false);
  assert.ok(!h.c.request('supply'));
  h.c.tick(1,false);
  assert.ok(h.c.request('supply'));
  assert.equal(h.actor.bandages,0);
});
test('two failed answers each commit once and keep an active attack without a refill',()=>{
  for(const partial of [0,.6]){
    const h=exercise('swords');
    const first=h.start();
    h.setDraft('SELECT 73');
    h.answer(false,{partial});
    assert.equal(h.sequence().remaining,0);
    assert.equal(h.questions.length,1);
    h.tick();
    assert.equal(h.sequence().repeating,true);
    assert.equal(h.questions.length,2);
    assert.equal(h.current().decision.receipt,first.decision.receipt);
    assert.equal(h.current().drafts[first.task.sql],'SELECT 73');
    assert.deepEqual(h.strikes,partial?[60]:[]);
    h.answer(false,{partial:partial?0:.4});
    assert.equal(h.sequence().remaining,0);
    h.tick();
    assert.notEqual(h.current().decision.receipt,first.decision.receipt);
    assert.notEqual(h.current().task.sql,first.task.sql);
    assert.deepEqual(h.strikes,partial?[60]:[40]);
  }
});
test('a retry restores the draft and help, but never restarts a loop on reload',()=>{
  const h=exercise('swords'),first=h.start();
  h.setDraft('SELECT 73');
  h.answer(false,{partial:.4,assistTier:2,historyAttempt:1});
  h.tick();
  assert.equal(h.c.cancel(),true);
  const restored=exercise('swords',{restore:structuredClone(h.actor)});
  restored.tick();
  assert.equal(restored.sequence().repeating,false);
  const retry=restored.start();
  assert.equal(retry.decision.receipt,first.decision.receipt);
  assert.equal(retry.assistTier,2);
  assert.equal(retry.historyAttempt,1);
  assert.equal(retry.drafts[first.task.sql],'SELECT 73');
  restored.answer(true);
  assert.equal(restored.sequence().remaining,4);
  assert.deepEqual(restored.strikes,[90]);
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

test('migration carries a valid old assisted sequence once and never across characters',()=>{
  const legacy={scope:'tester',circle:1,pips:4,assistTier:2,guided:false};
  for(const invalid of [null,{assistTier:3},{pips:5},{pips:-1},{guided:true},{scope:'someone else'}]){
    const actor={assistedAttackSequence:{...legacy,...invalid},autoBoost:true};
    LiveCombat.normalizeOffense(actor,'tester');
    LiveCombat.normalizeOffense(actor,'tester');
    assert.equal(actor.offense.banks[1].remaining,invalid?0:4);
    assert.equal(actor.offense.banks[1].assistTier,invalid?0:2);
    assert.equal(actor.autoBoost,undefined);
    LiveCombat.normalizeOffense(actor,'other');
    assert.equal(actor.offense.banks[1].remaining,0);
  }
});
test('Assist preview agrees with ordinary damage, tiered XP and the reveal limit',()=>{
  const reference='SELECT name FROM goods';
  let state=Assist.create('ordinary');
  const inherited=Assist.preview(state,reference,{mode:'basic',minimumTier:3});
  assert.equal(inherited.xp,55);
  assert.match(inherited.cost,/1 action/);
  for(let tier=1;tier<=3;tier++){
    const options={mode:'basic',confirmFull:true};
    const next=Assist.preview(state,reference,options);
    assert.equal(next.damage,100-tier*5);
    assert.equal(next.xp/100,LiveCombat.assistXpShare(tier));
    assert.match(next.cost,/No mastery/);
    assert.equal(/1 action|one attack/i.test(next.cost),tier===3);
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

test('live field cues follow actual strikes, not selection, prompts, failed SQL or bleed ticks',()=>{
  const h=exercise('swords'),events=[];
  h.host.present=(_e,d)=>events.push(d.id);
  h.host.techniqueCue=d=>events.push(d.id);
  prepareTechnique(h);
  assert.deepEqual(events,[]);
  assert.ok(h.c.request('swords.cross-cut'));
  assert.deepEqual(events,[]);
  h.answer(true);
  assert.deepEqual(events,['swords.cross-cut']);
  h.c.bleed(h.target,1);
  assert.deepEqual(events,['swords.cross-cut',undefined]);

  const miss=exercise('swords');
  miss.host.present=h.host.present;
  miss.host.techniqueCue=h.host.techniqueCue;
  prepareTechnique(miss);
  assert.ok(miss.c.request('swords.cross-cut'));
  miss.answer(false);
  assert.equal(events.length,2);
});

test('self techniques and a legal shield brace each report one committed field cue',()=>{
  for(const id of ['swords.iron-guard','magery.ward','magery.healing','fencing.riposte','fencing.mirror-riposte']){
    const skill=Techniques.get(id).discipline;
    const h=exercise(skill),cues=[];
    h.host.techniqueCue=d=>cues.push([d.id,d.discipline]);
    h.actor.sk[skill]=100;
    h.actor.hp=50;
    assert.equal(h.c.request(id),false);
    assert.equal(cues.length,0);
    h.actor.techniques.learned[id]=true;
    h.actor.techniques.equipped[0]=id;
    assert.ok(h.c.request(id),id);
    if(skill==='magery'){
      assert.equal(cues.length,0);
      h.c.tick(Techniques.get(id).cast,false);
    }
    assert.deepEqual(cues,[[id,skill]]);
    assert.deepEqual(h.strikes,[]);
    assert.equal(h.c.request(id),false);
    assert.equal(cues.length,1);
  }
  const h=exercise('swords'),cues=[];
  h.host.techniqueCue=d=>cues.push(d.id);
  h.actor.sk.parrying=30;
  h.host.shield=()=>true;
  h.host.facts=()=>({distance:1,lineOfFire:true,melee:true,visible:true});
  assert.equal(h.c.request('brace'),false);
  h.target.combat.windup=.4;
  assert.equal(h.c.request('brace'),true);
  assert.deepEqual(cues,['brace']);
});

// Deterministic actor and current controller, with only the world and random damage supplied by the fixture.
function sample(id,range=1){
  const d=Techniques.get(id);
  const h=exercise(d.equipment||'fencing');
  const {actor,c,host,target}=h;
  actor.sk={magery:100,stealth:100,hiding:100,fencing:100,swords:100,archery:100,axes:100,maces:100};
  actor.hp=50;
  actor.pages={h1:1};
  target.point=[range,0];
  host.facts=e=>({distance:Math.hypot(...e.point),lineOfFire:true,melee:Math.hypot(...e.point)<=1.35,
    position:e.point,player:[0,0],visible:true});
  const cues=[],spent=[],audio=[];
  Object.assign(host,{
    backstab:()=>'',hidden:()=>true,ambush:()=>true,quietStep:()=>true,distract:()=>true,push:()=>true,
    move:e=>{if(e)e.point=[1,0];return true;},
    foley:key=>audio.push(key),stopCharge:()=>audio.push('stop'),
    visual:(kind,actor,target,def)=>cues.push([kind,def.id,def.travel]),
    offenseCommitted:(e,d,f)=>spent.push(d.id)
  });
  if(d.source && id!=='backstab')assert.equal(Techniques.learn(actor,id),true,id);
  return {...h,d,cues,spent,audio,cast(ok=true){
    assert.equal(c.begin(id),true,id+' '+c.descriptor(id).reason);
    if(h.current()?.st==='prompt')h.answer(ok);
  }};
}

test('all 90 hand actions commit through one controller, even outside the old four slots',()=>{
  const ids=[...Techniques.catalog.map(d=>d.id),'backstab',...Object.keys(Techniques.weapons).map(key=>'basic.'+key)];
  assert.equal(new Set(ids).size,90);
  for(const id of ids){
    const {actor,c,cast,spent,d,audio}=sample(id);
    cast();
    assert.equal(actor.mana,100-d.mana,id);
    assert.equal(actor.stamina,100-d.stamina,id);
    assert.equal(actor.offense.technique.remaining,d.shared,id);
    assert.deepEqual(spent,d.target==='enemy'?[id]:[],id);
    c.stopRepeating();
    for(let i=0;i<120;i++) c.tick(.05,false);
    assert.equal(c.inFlight(),false,id);
    assert.equal(c.snapshot().casting,null,id);
    assert.ok(audio.includes(id),id+' has no contact');
    if(d.cast)assert.equal(audio[0],id+':cast');
    if(d.effect==='barrage'||id==='magery.blizzard')assert.equal(audio.filter(k=>k===id).length,3);
  }
});

test('rooted casts commit once, respect pause, lose the effect on movement or broken sight and never refund',()=>{
  for(const exit of ['move','sight','claimed','death','scene','gear','hands']){
    const {actor,c,cast,host,target,cues,d,spent,audio}=sample('magery.fireball',4);
    cast();
    assert.ok(c.canSwap());
    assert.equal(actor.mana,90);
    const before=c.snapshot().casting;
    host.paused=()=>true;
    c.tick(3,true);
    assert.deepEqual(c.snapshot().casting,before);
    host.paused=()=>false;
    if(exit==='move') c.tick(.1,true);
    if(exit==='sight') host.line=()=>false;
    if(exit==='claimed') target.npcHunter={};
    if(exit==='death') target.dead=true;
    if(exit==='scene') host.scene=()=>2;
    if(exit==='gear') host.weapon=()=>({w:'swords'});
    if(exit==='hands') host.weapon=()=>({w:'magery',id:'other'});
    c.tick(1.4,false);
    c.tick(.5,false);
    assert.equal(target.combat.hp,2000,exit);
    assert.ok(actor.mana<92,exit);
    assert.ok(actor.offense.technique.remaining>3.9,exit);
    assert.deepEqual(cues.map(c=>c[0]),['cast'],exit);
    assert.ok(audio.includes('stop'),exit);
    assert.ok(!audio.includes('magery.fireball'),exit);
    assert.deepEqual(spent,[d.id],exit);
  }
});

test('projectile flight and net fire absorption precede damage, assist credit and death',()=>{
  const {actor,c,cast,target,cues}=sample('magery.fireball',4);
  target.species='bellows-drake';
  target.combat.hp=10;
  cast();
  c.tick(1.35,false);
  assert.equal(target.combat.hp,10);
  assert.equal(c.inFlight(target),true);
  assert.equal(cues[1][2],4/14);
  c.tick(.1,false);
  assert.equal(target.combat.hp,10);
  c.tick(.19,false);
  assert.equal(target.combat.hp,110);
  assert.ok(!target.combat.damageByAssist);
  assert.equal(actor.combatReactions['bellows-drake'].fire.factor,-1);
  assert.equal(c.inFlight(target),false);
});

test('Impale throws once, closes and settles the second packet only on the same active target',()=>{
  for(const mode of ['clear','blocked','claimed','dead']){
    const {c,cast,target,host,audio}=sample('fencing.impale',4);
    cast();
    assert.equal(target.combat.hp,2000);
    c.tick(.30,false);
    assert.equal(target.combat.hp,1900);
    assert.equal(target.combat.rootTime,.8);
    if(mode==='blocked')host.move=()=>false;
    if(mode==='claimed')target.npcHunter={};
    if(mode==='dead')target.dead=true;
    c.tick(.10,false);
    assert.equal(target.combat.hp,mode==='clear'?1850:1900);
    assert.deepEqual(audio.slice(0,2),['fencing.impale:throw','fencing.impale']);
    assert.equal(audio.includes('fencing.impale:pull'),mode==='clear',mode);
  }
});

test('a safe Bag allows a second fitting during paused recovery without bypassing a field swap',()=>{
  const {c,host,target}=sample('swords.cross-cut');
  host.entities=()=>[];
  host.fight=()=>null;
  c.swapped();
  assert.equal(c.canSwap(),'Changing weapons.');
  assert.equal(c.canSwap({fitting:true}),'');
  assert.equal(c.swapLeft(),.75);
  host.entities=()=>[{...target,combat:{phase:'chase',hp:10}}];
  assert.equal(c.canSwap({fitting:true}),'Changing weapons.');
  host.entities=()=>[];
  host.fight=()=>({st:'prompt'});
  assert.match(c.canSwap({fitting:true}),/Finish/);
  host.fight=()=>null;
  host.stale=()=>true;
  assert.match(c.canSwap({fitting:true}),/Reload/);
  assert.equal(c.swapLeft(),.75);
});

test('Final Stroke survives switching, skills, healing, Recover and reload without restarting Attack',()=>{
  const {actor,c,host,cast}=sample('swords.final-stroke');
  actor.bandages=1; actor.tonics=1;
  cast(false);
  assert.equal(actor.offense.technique.remaining,10);
  assert.equal(c.canSwap(),'');
  host.weapon=()=>({w:'magery'});
  c.swapped();
  assert.equal(c.swapLeft(),.75);
  assert.equal(c.snapshot().sequence.repeating,false);
  assert.ok(c.begin('draught'));
  assert.equal(actor.bandages,1);
  assert.equal(actor.tonics,0);
  assert.equal(c.begin('bandage'),false);
  assert.ok(c.itemLeft(true)>0);
  assert.ok(c.begin('recover'));
  c.skillUsed();
  c.tick(1,false);
  assert.equal(c.swapLeft(),0);
  const copy=exercise('magery',{restore:structuredClone(actor)});
  assert.equal(copy.c.skillLeft(),1);
  assert.equal(copy.c.itemLeft(true),4);
  assert.equal(copy.c.descriptor('recover').remaining,2);
  assert.equal(copy.c.descriptor('magery.fireball').techniqueRemaining,9);
});

test('Lightning Bolt commits against the first legal contact and cannot be diverted after release',()=>{
  const {actor,entities,target,cast,c}=sample('magery.lightning-bolt',4);
  const closer={kind:'mon',id:'near',inst:{c:1},point:[2,.1]};
  entities.push(closer);
  cast();
  assert.equal(c.snapshot().casting.targetId,'near');
  assert.equal(actor.offense.banks[1].remaining,4);
  c.tick(.8,false);
  entities.push({kind:'mon',id:'late',inst:{c:1},point:[1,.05]});
  c.tick(.2,false);
  assert.equal(closer.combat.hp,2000);
  assert.equal(target.combat.hp,2000);
  assert.equal(actor.offense.banks[1].remaining,4);
});

test('Whirlwind can hit distinct flanking enemies once and excludes a claimed creature or harmless animal',()=>{
  const {actor,entities,target,cast,c}=sample('axes.whirlwind');
  const flanks=[[0,1],[-1,0],[0,-1],[.5,.5],[.1,.8]].map((point,i)=>({kind:'mon',id:'side'+i,inst:{c:1},point}));
  entities.push(...flanks);
  flanks[3].npcHunter={};
  c.enemy(flanks[4]).config.opponent={hostile:false};
  cast();
  assert.equal(target.combat.hp,1900);
  for(const e of flanks.slice(0,3))assert.equal(e.combat.hp,1900);
  assert.equal(flanks[3].combat,undefined);
  assert.equal(flanks[4].combat.hp,2000);
  assert.equal(actor.offense.banks[1].remaining,4);
});

test('Poison settles four timed doses, respects pause and never reaches a reset, claimed or replaced target',()=>{
  for(const exit of ['normal','reset','claim','life','line']){
    const {actor,c,target,cast,host}=sample('magery.poison',4);
    cast();
    c.tick(.7,false);
    c.tick(.3,false);
    assert.equal(target.combat.hp,1900);
    host.paused=()=>true;
    c.tick(5,false);
    host.paused=()=>false;
    c.tick(.99,false);
    assert.equal(target.combat.hp,1900);
    c.tick(.01,false);
    assert.equal(target.combat.hp,1800);
    if(exit==='reset')c.reset(target);
    if(exit==='claim')target.npcHunter={};
    if(exit==='life')host.life=()=>2;
    if(exit==='line')host.facts=()=>null;
    c.tick(4,false);
    assert.equal(target.combat.hp,exit==='normal'?1500:exit==='reset'?2000:1800,exit);
    assert.equal(c.inFlight(),false);
    assert.equal(actor.offense.banks[1].remaining,4);
  }
});

test('Worn plate changes passive mana and actual windup, carried plate and a swimming interval do not regenerate extra mana',()=>{
  for(const worn of [true,false]) {
    const {actor,c,cast}=sample('magery.fireball',4);
    actor.inv=['armor','shield','hands','feet','head'].map(slot=>({id:'plate-'+slot,slot,name:'Plate mail'}));
    actor.eq=worn?Object.fromEntries(actor.inv.map(item=>[item.slot,item.id])):{};
    actor.mana=50;
    actor.sk.meditation=100;
    c.tick(3,false,1);
    assert.ok(Math.abs(actor.mana-(worn?50.104:55.2))<.00001);
    cast();
    c.tick(1.35,false);
    assert.equal(!!c.snapshot().casting,worn);
  }
});

test('Force Wave resolves one centered ring, shoves every eligible neighbor and spends and damages once',()=>{
  const id='magery.force-wave';
  const {entities,target,c,cast,host,actor,audio,strikes,spent}=sample(id,2);
  const push=[],visuals=[],mana=[];
  host.manaCommitted=n=>mana.push(n);
  host.push=(e,n,radial)=>push.push([e.id,n,radial]);
  host.visual=(phase,a,b,d)=>visuals.push([phase,a.x,a.y,b.x,b.y,d.travel,d.cast]);
  const extras=[[0,3.5],[-2,-1],[0,-1],[1,1],[2,1],[1,-1],[3.51,0],[0,-2],[-1,2],[-1,0],[-3,1],[2,-1],[2,-2]]
    .map((point,i)=>({kind:'mon',point,id:'flank'+i,inst:{c:1}}));
  entities.push(...extras);
  extras[6].kind='guard';extras[7].deepBoss=true;extras[8].npcHunter={};
  c.enemy(extras[9]).controlImmune=1;
  c.enemy(extras[10]).config.opponent={hostile:false};
  host.line=(_a,b)=>b!==extras[11].point;
  host.actionReason=(_d,e)=>e===extras[12]?'Protected':'';
  const beside={kind:'mon',id:'distant',point:[0,3.51],inst:{c:1}};
  entities.push(beside);
  c.enemy(extras[1]).windup=.4;
  cast();
  assert.equal(visuals[0][6],c.snapshot().casting.total);
  assert.deepEqual(push,[]);
  c.tick(.7,false);
  assert.deepEqual(push.map(v=>v[0]).sort(),[target,...extras.slice(0,6)].map(e=>e.id).sort());
  assert.ok(push.every(([,n,radial])=>n===3&&radial));
  assert.equal(push[0][0],extras[0].id);
  assert.equal(extras[1].combat.windup,0);
  for(const e of [target,...extras.slice(0,6)]){
    assert.equal(e.combat.rootTime,.75);
    assert.ok(e.combat.controlImmune>0);
    assert.equal(e.combat.phase,'chase');
  }
  assert.equal(target.combat.hp,1900);
  assert.deepEqual(strikes,[100]);
  assert.deepEqual(spent,[id]);
  assert.deepEqual(mana,[9]);
  assert.deepEqual(visuals.map(v=>v.slice(0,6)),['cast','strike','impact'].map(k=>[k,0,0,0,0,0]));
  assert.equal(audio.filter(v=>v===id).length,1);
});

test('a canceled wave clears its charge without moving anyone and a direct arrow only sounds on impact',()=>{
  const wave=sample('magery.force-wave');
  let ended=0;
  wave.host.endCast=()=>ended++;
  wave.host.push=()=>assert.fail('interrupted shove');
  wave.cast();wave.c.tick(.1,true);wave.c.tick(.9,false);
  assert.equal(ended,1);
  assert.equal(wave.actor.mana,91+.1*.6+.9*.6);
  assert.deepEqual(wave.audio,['magery.force-wave:cast','stop']);
  const bow=sample('basic.archery',4);
  bow.cast();bow.c.stopRepeating();
  assert.deepEqual(bow.cues,[['strike','basic.archery',.125]]);
  bow.c.tick(.10,false);
  assert.deepEqual(bow.audio,[]);
  bow.c.tick(.026,false);
  assert.deepEqual(bow.audio,['basic.archery']);
});

test('Thief attacks in a trial use the real fencing rank for the incoming challenge',()=>{
  const {cast,target}=sample('theft.cut-and-run');
  target.combat.config.opponent={trial:true};
  cast();
  assert.equal(target.combat.trialDiscipline,'fencing');
});

test('a hero spell checks the same human incident at release and impact, keeping its cost on expiry',()=>{
  for(const expires of ['cast','flight','never']){
    const h=exercise('magery'), id='magery.fireball', source={id:47};
    h.actor.sk.magery=100;
    h.actor.techniques.learned[id]=true;
    h.actor.techniques.equipped[0]=id;
    let valid=true,checks=0;
    Object.assign(h.host,{human:e=>e===h.target,humanGate(e,apply,f){
      if(apply)f.humanSource=source;
      return true;
    },humanEffectAllowed(e,entry){checks++;return entry===source&&valid;},
      facts:()=>({distance:2,lineOfFire:true,position:[2,0],origin:[0,0]})});
    assert.equal(h.c.request(id),true);
    const before=h.actor.mana;
    h.answer(true);
    assert.ok(h.actor.mana<before);
    assert.equal(h.c.inFlight(h.target),true);
    assert.equal(h.c.inFlight({}),false);
    if(expires==='cast')valid=false;
    h.c.tick(2,false);
    assert.equal(h.c.inFlight(h.target),expires!=='cast');
    if(expires==='flight')valid=false;
    h.c.tick(.5,false);
    assert.equal(h.c.inFlight(h.target),false);
    assert.equal(h.strikes.length,expires==='never'?1:0,expires);
    assert.equal(checks,expires==='cast'?1:2);
    assert.ok(h.actor.mana<before);
  }
});
