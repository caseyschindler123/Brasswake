const test=require('node:test'),assert=require('node:assert/strict');
global.LiveCombat=require('../src/live_combat');global.Techniques=require('../src/techniques');global.BattleRules=require('../src/battle_rules');
const {create}=require('../src/combat_controller');
function setup(){
  let s={sk:{magery:100,swords:100},attr:{dex:50},pages:{},mana:100,stamina:100,hp:50,bandages:3,tonics:2},f=null,paused=false,draft='',tasks=0;
  const e={id:'enemy',kind:'mon',name:'Mage',r:8},config={r:8,diff:92,title:'Mage',foe:{hp:200,max:200}};
  const h={state:()=>s,weapon:()=>({w:'magery'}),entities:()=>[e],facts:e=>({distance:1,visible:true,lineOfFire:true,melee:true,returning:e.combat?.phase==='return'}),
    encounter:()=>config,fight:()=>f,paused:()=>paused,pausedForLoadout:()=>false,retire:()=>{f=null;paused=false;},resume:()=>paused=false,changed:()=>{},message:()=>{},save:()=>{},circle:()=>8,difficulty:()=>92,
    maxHp:()=>100,maxMana:()=>100,maxStamina:()=>100,manaCost:n=>n,backstab:()=>'No opening.',draft:()=>draft,
    open:cfg=>{f=cfg;paused=true;},task:c=>({sql:'SELECT '+(++tasks),r:c}),challenge:()=>{},
    practice:()=>{},engage:e=>LiveCombat.engage(e.combat),reveal:()=>{},recover:()=>{s.mana=Math.min(100,s.mana+25);},bandage:()=>10,heal:n=>{const old=s.hp;s.hp=Math.min(100,s.hp+n);return s.hp-old;},
    attack:()=>({damage:20}),present:()=>{},settled:()=>{},push:()=>{},victory:()=>{},finish:()=>paused=false,enemyDamage:()=>5,defeat:()=>{}};
  const c=create(h);c.snapshot();c.selectTarget(e);return {c,e,host:h,get s(){return s;},get f(){return f;},setDraft:v=>draft=v,tasks:()=>tasks,replace:()=>{s={...s,techniques:undefined,pages:{}};}};
}
test('exhibition fighters never enter the player HUD or compete with a real pursuer',()=>{
  const {c,e,host}=setup();
  const pair=[1,2].map(id=>({id:'watch-'+id,kind:'foe',pilgrimageSpectator:true,
    combat:{phase:'chase',hp:90,config:{r:8}}}));
  host.entities=()=>pair;
  c.resetBout();
  assert.equal(c.active(),false);
  assert.equal(c.selectTarget(pair[0]),false);
  assert.equal(c.selectTarget(pair[1].id,true),false);
  c.selectContact(pair[0]);
  assert.equal(c.contactIs(pair[0]),false);
  assert.doesNotThrow(()=>c.snapshot());
  assert.equal(c.selectTarget(e),true);
  e.combat.phase='chase';
  host.entities=()=>[...pair,e];
  assert.equal(c.active(),true);
  assert.equal(c.descriptor('basic.magery').targetId,e.id);
  assert.doesNotThrow(()=>c.descriptor('recover'));
  assert.doesNotThrow(()=>c.snapshot());
  assert.equal(c.selected(e),true);
});
test('swimming blocks new and prepared attacks while retaining incoming danger',()=>{
  const x=setup();
  let swimming=false;
  x.host.swimming=()=>swimming;
  assert.equal(x.c.begin('basic.magery'),true);
  swimming=true;
  assert.match(x.c.commitEligibility().reason,/solid ground/);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.s.mana,100);
  assert.equal(x.e.combat.hp,200);
  x.c.cancel();
  assert.equal(x.c.request('basic.magery'),false);
  assert.equal(x.c.request('recover'),false);
  let incoming=0;
  x.host.enemyDamage=()=>{incoming++;x.s.hp-=5;return 5;};
  x.c.hit(x.e,x.e.combat,{attack:{magic:false},round:0});
  assert.equal(incoming,1);
  assert.equal(x.s.hp,45);
  swimming=false;
  assert.equal(x.c.request('basic.magery'),true);
});
test('stamina recovery counts only the dry fraction of an active step',()=>{
  const x=setup();
  x.s.stamina=10;
  x.c.tick(.1,true,.1);
  assert.equal(x.s.stamina,10);
  x.c.tick(.1,true,.075);
  assert.equal(x.s.stamina,10.075);
  x.c.tick(.1,false);
  assert.equal(x.s.stamina,10.375);
});
test('countercast costs one mana and consumes the earned opening once',()=>{
  const x=setup();
  x.c.enemy(x.e).evasiveOpening=LiveCombat.openingSeconds;
  assert.equal(x.c.descriptor('basic.magery').mana,1);
  x.s.mana=4;
  assert.equal(x.c.request('basic.magery'),true);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.f.manaSpent,1);
  assert.equal(x.f.counterMana,5);
  assert.equal(x.s.mana,8);
  assert.equal(x.f.countercast,1);
  assert.equal(x.e.combat.evasiveOpening,0);
  assert.ok(Math.abs(x.c.descriptor('basic.magery').remaining-.9)<1e-9);
  assert.equal(x.c.descriptor('basic.magery').mana,3);
  x.c.combatOpening({id:'other'});
  assert.ok(x.c.descriptor('basic.magery').remaining>.12);
  x.e.combat.evasiveOpening=LiveCombat.openingSeconds;
  x.c.combatOpening(x.e);
  assert.equal(x.c.descriptor('basic.magery').remaining,.12);
  x.c.tick(.12,false);
  assert.equal(x.c.request('basic.magery'),true);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.f.counterMana,undefined);
  assert.equal(x.s.mana,7);
});
test('a prepared countercast rechecks the mana cost if its opening disappears',()=>{
  const x=setup();
  x.s.mana=1;
  x.c.enemy(x.e).evasiveOpening=LiveCombat.openingSeconds;
  assert.equal(x.c.request('basic.magery'),true);
  x.e.combat.evasiveOpening=0;
  assert.match(x.c.commitEligibility().reason,/mana/);
  assert.equal(x.s.mana,1);
  assert.equal(x.e.combat.hp,200);
});
test('covert approach stays a walk and cancels if concealment or the target is lost',()=>{
  const x=setup();
  let distance=2, hidden=true, planned;
  x.host.weapon=()=>({w:'fencing'});
  x.host.hidden=()=>hidden;
  x.host.facts=()=>({distance,visible:true,lineOfFire:true,melee:distance<=1.35});
  x.host.backstab=()=>hidden&&distance<=1.35?'':'Concealed rear approach required';
  x.host.backstabApproach=()=>hidden&&distance>1.35;
  x.host.approach=(target,range,validate,commit,options)=>{
    planned={target,range,validate,commit,options};return true;
  };
  assert.equal(x.c.request('backstab'),true);
  assert.equal(planned.target,x.e);
  assert.deepEqual(planned.options,{quiet:true});
  assert.equal(planned.validate(),'approach');
  hidden=false;
  assert.equal(planned.validate(),'cancel');
  hidden=true;distance=1.2;
  assert.equal(planned.validate(),'ready');
  assert.equal(planned.commit(),true);
  assert.equal(x.f.actionId,'backstab');
});
test('learned Fencing and Archery techniques reward the intended attack windows',()=>{
  for(const [discipline,id] of [['fencing','fencing.stop-thrust'],['archery','archery.true-shot']]){
    const x=setup();
    let moving=discipline==='archery';
    x.host.weapon=()=>({w:discipline});
    x.s.sk[discipline]=100;
    x.host.facts=()=>({distance:discipline==='archery'?4:1,visible:true,lineOfFire:true,melee:true,moving});
    Techniques.learn(x.s,id);
    assert.equal(x.c.equip(id,0).ok,true);
    const enemy=x.c.enemy(x.e);
    enemy.config.opponent={combat:{danger:'routine'}};
    enemy.windup=1;
    x.host.attack=()=>({damage:20});
    assert.equal(x.c.request(id),true);
    moving=false;
    x.f.queryPower=1;
    x.c.resolve(x.f,{ok:true,quality:1});
    if(discipline==='fencing'){
      assert.equal(x.f.stopThrust,true);
      assert.equal(enemy.windup,0);
      assert.ok(enemy.controlImmune>0);
    }else assert.equal(x.f.aimedShot,false,'a prompt cannot steady a shot that was begun in motion');
  }
});
test('a timed shield guard protects only the committed physical blow',()=>{
  const x=setup();
  x.host.weapon=()=>({w:'swords'});
  x.host.shield=()=>true;
  Techniques.learn(x.s,'swords.iron-guard');
  assert.equal(x.c.equip('swords.iron-guard',0).ok,true);
  const enemy=x.c.enemy(x.e);
  enemy.config.opponent={combat:{danger:'routine'}};
  enemy.windup=1;enemy.phase='chase';enemy.profile.magic=false;
  const defenses=[];
  x.host.enemyDamage=(_e,_state,_accuracy,blocked)=>{defenses.push(blocked);return 5;};
  assert.equal(x.c.request('swords.iron-guard'),true);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  x.c.hit(x.e,enemy,{round:0,attack:{magic:false}});
  x.c.hit(x.e,enemy,{round:1,attack:{magic:false}});
  assert.equal(defenses.length,2);
  assert.ok(Math.abs(defenses[0]-defenses[1]-.2)<1e-9);
});
test('Brace spends stamina without SQL and protects only the targeted strike',()=>{
  const x=setup();
  x.host.weapon=()=>({w:'swords'});
  x.host.shield=()=>true;
  x.s.sk.parrying=25;
  const enemy=x.c.enemy(x.e);
  enemy.phase='chase';
  enemy.profile.magic=false;
  assert.equal(x.c.request('brace'),false);
  enemy.windup=.6;
  assert.equal(x.c.request('brace'),true);
  assert.equal(x.f,null);
  assert.equal(x.s.stamina,92);
  assert.equal(x.c.request('brace'),false);
  const reductions=[];
  x.host.enemyDamage=(_e,_s,_accuracy,blocked)=>{reductions.push(blocked);return 5;};
  x.c.hit(x.e,enemy,{attack:{magic:false},round:0});
  x.c.hit(x.e,enemy,{attack:{magic:false},round:1});
  assert.ok(Math.abs(reductions[0]-.55)<1e-9);
  assert.equal(reductions[1],0);
});
test('a successful evasion protects one later hit and a natural miss preserves it',()=>{
  const x=setup(), enemy=x.c.enemy(x.e);
  enemy.evasionWard=LiveCombat.evasionWardSeconds;
  const reductions=[];
  x.host.enemyDamage=(_e,_s,_accuracy,blocked)=>{
    reductions.push(blocked);
    return reductions.length===1?0:9;
  };
  for(let round=0;round<3;round++)x.c.hit(x.e,enemy,{attack:{magic:true},round});
  assert.deepEqual(reductions,[.65,.65,0]);
  assert.equal(enemy.evasionWard,0);
});
test('ordinary gulls and crabs keep basic, learned and rare queries at zero while their combat tier stays regional',()=>{
  for(const tpl of ['b102','b103']){
    const x=setup();x.e.inst={tpl};
    assert.equal(x.c.snapshot().target.sqlCircle,0);
    assert.equal(x.c.descriptor('basic.magery').sqlCircle,0);
    assert.equal(x.c.descriptor('magery.frost-dart').sqlCircle,0);
    assert.equal(x.c.descriptor('magery.unwrite').sqlCircle,0);
    assert.equal(x.c.begin('basic.magery'),true);
    assert.equal(x.f.task.r,0);assert.equal(x.f.kc,0);assert.equal(x.f.r,8);
    x.c.cancel();x.e.inst.elite=true;
    assert.equal(x.c.descriptor('magery.unwrite').sqlCircle,10);
  }
});
test('the equipped weapon sets the only basic action and stale requests fail',()=>{
  const x=setup();
  const basics=()=>x.c.snapshot().actions.filter(a=>a.id.startsWith('basic.')).map(a=>a.id);
  assert.deepEqual(basics(),['basic.magery']);
  assert.equal(x.c.begin('basic.magery'),true);
  for(const discipline of ['swords','fencing','archery']){
    x.host.weapon=()=>({w:discipline});
    assert.equal(x.c.commitEligibility().ok,false);
    assert.deepEqual(basics(),['basic.'+discipline]);
    assert.equal(x.c.begin('basic.magery'),false);
  }
  x.host.weapon=()=>null;
  assert.deepEqual(basics(),['basic.swords']);
});
test('a ranked dojo master uses live combat and starts rematches with fresh questions and recovery',()=>{
  const x=setup(), trial=require('../src/slice_trials').profile(1,'dojo');
  const config={kind:'ranked-dojo',r:1,diff:trial.opposed,title:'Hesper Coyle',ent:x.e,
    opponent:{sql:1,trial},foe:{hp:trial.health,max:trial.health}};
  Object.assign(x.e,{kind:'master',rankedOpponent:true,name:config.title,r:1});
  x.c.resetBout(x.e);
  assert.equal(x.c.prepare(config),true);
  assert.equal(x.e.combat.profile.range,trial.range);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.task.r,1);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.e.combat.trialDiscipline,'magery');
  assert.equal(x.c.snapshot().recovery.ready,false);
  x.c.cancel();
  x.c.resetBout(x.e);
  assert.equal(x.e.combat,undefined);
  assert.equal(x.c.prepare(config),true);
  assert.equal(x.c.snapshot().recovery.ready,true);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.task.sql,'SELECT 2');
});
test('guard feedback explains a correct weak hit and gives the native exit for each trial',()=>{
  const trials=require('../src/slice_trials');
  for(const kind of ['dojo','keeper']){
    const trial=trials.profile(1,kind);
    const weak=trials.attack(40,trial), ready=trials.attack(48,trial);
    assert.equal(trials.guardLimited(weak.power,4,trial.health),true);
    assert.equal(trials.guardLimited(weak.power,0,trial.health),false);
    assert.equal(trials.guardLimited(weak.power,16,trial.health),false);
    assert.equal(trials.guardLimited(ready.power,4,trial.health),false);
    for(const [queryPower,ok,damage,maxHp,power,expected] of [
      [1,true,4,trial.health,weak.power,true],
      [0,false,4,trial.health,weak.power,false],
      [.7,false,4,trial.health,weak.power,false],
      [.6,true,4,trial.health,weak.power,false],
      [1,true,0,trial.health,weak.power,false],
      [1,true,16,trial.health,weak.power,false],
      [1,true,4,trial.health,ready.power,false],
    ]){
      const x=setup();
      Object.assign(x.e,{kind:kind==='dojo'?'master':'keeper',rankedOpponent:kind==='dojo'});
      x.c.resetBout(x.e);
      assert.equal(x.c.prepare({r:1,diff:trial.opposed,ent:x.e,opponent:{trial},foe:{hp:maxHp,max:maxHp}}),true);
      x.host.attack=()=>({damage,guardLimited:trials.guardLimited(power,damage,maxHp)});
      assert.equal(x.c.begin('basic.magery'),true);
      x.f.queryPower=queryPower;
      x.c.resolve(x.f,{ok,quality:queryPower});
      assert.equal(!!x.f.guardFeedback,expected);
      if(expected){
        assert.match(x.f.pline,/Your skill is low for this guard\. You dealt 4 damage/);
        assert.match(x.f.pline,kind==='dojo'?/concede the bout/:/Move away to retreat/);
      }
    }
  }
});
test('an approach checks current range, line of fire, weapon and character before opening a prompt',()=>{
  const x=setup();
  let motion=null,distance=5,lineOfFire=false;
  x.host.facts=()=>({distance,visible:lineOfFire,lineOfFire,melee:false});
  x.host.approach=(target,range,validate,commit)=>{motion={target,range,validate,commit};return true;};
  assert.equal(x.c.request('basic.magery'),true);
  assert.equal(motion.target,x.e);
  assert.ok(motion.range>LiveCombat.RULES.meleeRange);
  assert.equal(x.tasks(),0);
  assert.equal(motion.validate(),'approach');
  x.host.weapon=()=>({w:'archery'});
  assert.equal(motion.validate(),'cancel');
  x.host.weapon=()=>({w:'magery'});
  lineOfFire=true;distance=2;
  assert.equal(motion.validate(),'ready');
  assert.equal(motion.commit(),true);
  assert.equal(x.tasks(),1);
  assert.equal(x.s.mana,100);
  x.replace();
  assert.equal(motion.validate(),'cancel');
});
test('opponent offsets reach real IX/X and four-slot equipment uses real skill',()=>{
  const x=setup();x.host.weapon=()=>({w:'swords'});Techniques.learn(x.s,'magery.frost-dart');Techniques.learn(x.s,'magery.unwrite');
  assert.equal(x.c.equip('magery.frost-dart',0).ok,true);assert.equal(x.c.equip('magery.unwrite',1).ok,true);
  assert.equal(x.c.descriptor('magery.frost-dart').sqlCircle,9);assert.equal(x.c.descriptor('magery.unwrite').sqlCircle,10);
  x.s.sk.magery=94;assert.equal(x.c.descriptor('magery.unwrite').eligible,false);assert.equal(x.s.techniques.equipped[1],'magery.unwrite');
});
test('cancel restores the same action draft and assistance while a different action draws a fresh question',()=>{
  const x=setup();x.c.begin('basic.magery');const original=x.f.task;
  x.f.hint=1;x.f.fixed=1;x.f.editorState={selectionStart:4};x.setDraft('SELECT draft');x.c.cancel();
  x.host.weapon=()=>({w:'swords'});
  assert.equal(x.c.begin('basic.swords'),true);assert.notEqual(x.f.task,original);
  assert.equal(x.f.hint,1);assert.equal(x.f.fixed,1);assert.equal(x.f.drafts[x.f.task.sql],'');x.c.cancel();
  x.host.weapon=()=>({w:'magery'});assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.task,original);assert.equal(x.f.drafts[original.sql],'SELECT draft');assert.equal(x.f.editorState.selectionStart,4);assert.equal(x.tasks(),2);
});
test('supplies settle once, Mend requires its own authored SQL, and weapon recovery is independent',()=>{
  for(const ok of [true,false]){
    const x=setup();x.s.hp=10;
    Techniques.learn(x.s,'magery.healing');
    assert.equal(x.c.equip('magery.healing',0).ok,true);
    assert.equal(x.c.begin('basic.magery'),true);
    x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
    const weaponDue=x.c.snapshot().recovery.remaining;
    assert.equal(x.c.begin('supply'),true);assert.equal(x.f.st,'after');
    assert.equal(x.s.hp,20);assert.equal(x.s.bandages,2);assert.equal(x.s.mana,97);
    assert.equal(x.c.snapshot().recovery.remaining,weaponDue);
    assert.equal(x.c.begin('supply'),false);
    assert.equal(x.c.begin('magery.healing'),false);
    x.c.tick(4.9,true);
    assert.equal(x.c.descriptor('magery.healing').ready,false);
    x.c.tick(.1,true);
    assert.equal(x.c.begin('magery.healing'),true);assert.equal(x.f.st,'prompt');
    assert.equal(x.f.task.r,9);assert.equal(x.s.hp,20);assert.equal(x.s.mana,97);
    x.c.tick(30,false);
    assert.equal(x.s.stamina,100);assert.equal(x.c.snapshot().healingRecovery.ready,true);
    x.f.queryPower=ok?1:0;x.c.resolve(x.f,{ok,quality:ok?1:0});
    assert.equal(x.s.hp,20+(ok?48:0));assert.equal(x.s.mana,85);
    assert.equal(x.s.bandages,2);assert.equal(x.c.snapshot().healingRecovery.remaining,5);
  }
});
test('wrong committed spells spend resources and recovery; movement never bypasses shared physical recovery',()=>{
  const x=setup();x.c.begin('basic.magery');const f=x.f;f.queryPower=0;f.round=1;x.c.resolve(f,{quality:0});
  x.host.weapon=()=>({w:'swords'});
  assert.equal(x.s.mana,97);assert.equal(x.e.combat.hp,200);assert.equal(x.c.snapshot().recovery.discipline,'magery');assert.equal(x.c.begin('basic.swords'),false);
  x.c.tick(2,false);x.c.cancel();assert.equal(x.c.begin('basic.swords'),true);x.f.queryPower=1;x.f.round=1;x.c.resolve(x.f,{quality:1});
  const remaining=x.c.snapshot().recovery.remaining;x.c.tick(2,true);assert.equal(x.c.snapshot().recovery.remaining,remaining);assert.equal(x.e.combat.hp,180);
});
test('prepared scroll pays mana only and cannot bypass learned skill or slots',()=>{
  const x=setup();x.s.mana=0;x.s.prepared=2;assert.equal(x.c.begin('magery.unwrite'),false);
  assert.equal(x.c.begin('basic.magery'),true);x.f.queryPower=1;x.f.round=1;x.c.resolve(x.f,{quality:1});assert.equal(x.s.prepared,1);assert.equal(x.s.mana,0);
});
test('owner replacement clears target/preparation/recovery without sharing knowledge',()=>{
  const x=setup();Techniques.teach(x.s,1);x.c.begin('basic.magery');x.c.cancel();x.replace();const view=x.c.snapshot();assert.equal(view.target,null);assert.equal(view.techniques.some(t=>t.learned),false);assert.equal(view.recovery.ready,true);
});
test('a defeated target cannot award another action victory or keep combat active',()=>{
  const x=setup();x.e.combat.hp=0;x.e.combat.phase='chase';assert.equal(x.c.active(),false);assert.equal(x.c.descriptor('basic.magery').ready,false);assert.equal(x.c.begin('basic.magery'),false);
});
test('Mend and wards are available before high mastery and support uses local SQL outside pursuit',()=>{
  const x=setup();assert.equal(Techniques.get('magery.healing').name,'Mend');assert.equal(Techniques.get('magery.healing').requirement,60);assert.equal(Techniques.get('magery.ward').requirement,70);
  Techniques.teach(x.s,2);x.c.equip('magery.healing',0);assert.equal(x.c.descriptor('magery.healing').sqlCircle,9);
  assert.equal(x.c.begin('magery.healing'),true);assert.equal(x.f.ent,null);assert.equal(x.f.kc,9);
});
test('a depleted prepared action fails commitment before spending its recovery or resources',()=>{
  const x=setup();x.c.begin('basic.magery');x.s.mana=0;const before=JSON.stringify(x.s);assert.equal(x.c.commitEligibility().ok,false);assert.equal(JSON.stringify(x.s),before);assert.equal(x.c.snapshot().recovery.ready,true);
});
test('brute preparation causes no damage while its following live attack does',()=>{
  const x=setup();let hits=0;x.host.enemyDamage=()=>{hits++;return 5;};const es=x.e.combat;es.config.drole='brute';es.round=1;x.c.hit(x.e,es);assert.equal(hits,0);es.round=2;x.c.hit(x.e,es);assert.equal(hits,1);
});
test('committed query phases are independent of timed enemy attacks and reset at a full leash reset',()=>{
  const x=setup();x.e.combat.round=3;x.c.begin('basic.magery');x.f.queryPower=1;x.f.round=1;x.c.resolve(x.f,{quality:1});assert.equal(x.e.combat.queries,1);assert.equal(x.e.combat.round,3);x.c.reset(x.e);assert.equal(x.e.combat.queries,0);assert.equal(x.e.combat.round,0);
});
test('defensive practice is budgeted once per useful committed SQL action, including a blocked or missed attack',()=>{
  const x=setup(),qualities=[];x.host.enemyDamage=(e,s,a,b,i,q)=>{qualities.push(q);return 0;};x.c.begin('basic.magery');x.f.queryPower=1;x.c.resolve(x.f,{quality:1});x.e.combat.round=1;x.c.hit(x.e,x.e.combat);x.c.hit(x.e,x.e.combat);assert.deepEqual(qualities,[1,0]);
  x.c.tick(2,false);x.c.cancel();x.c.begin('basic.magery');x.f.queryPower=0;x.c.resolve(x.f,{quality:0});x.c.hit(x.e,x.e.combat);assert.equal(qualities.at(-1),0);
});

test('full return clears encounter effects and phases while retaining return attack exclusion',()=>{
  const x=setup(),es=x.e.combat;Object.assign(es,{phase:'return',hp:1,queries:4,round:7,bleed:4,bleedTime:3,slow:.4,slowTime:3,controlImmune:4,exposed:2,windup:.5});x.c.reset(x.e);assert.equal(es.phase,'return');assert.equal(es.hp,es.max);for(const k of ['queries','round','bleed','bleedTime','slow','slowTime','controlImmune','exposed','windup'])assert.equal(es[k],0,k);
});

test('an adventurer-owned creature rejects selection, prepared actions and lingering player damage',()=>{
  const x=setup(), claim='An adventurer is already fighting this creature.';
  assert.equal(x.c.begin('basic.magery'),true);
  const f=x.f, before=x.e.combat.hp;
  const hunter={name:'Iris Hale'};
  x.e.npcHunter=hunter;
  assert.deepEqual(x.c.commitEligibility(),{ok:false,reason:claim});
  f.queryPower=1;f.round=1;f.st='after';
  x.c.resolve(f,{quality:1});
  assert.equal(f.round,0);
  assert.equal(f.st,'prompt');
  assert.equal(x.s.mana,100);
  x.c.bleed(x.e,8);
  assert.equal(x.e.combat.hp,before);
  assert.equal(x.c.cancel(),true);
  assert.equal(x.c.selectTarget(x.e),false);
  assert.equal(x.c.prepare({...x.e.combat.config,ent:x.e}),false);
  x.e.npcHunter=null;
  assert.equal(x.c.selectTarget(x.e),true);
  assert.equal(x.c.begin('basic.magery'),true);
});

test('Steal follows only the explicit selection and verifies reach, visibility and ownership at use',()=>{
  const {c,e,host,replace}=setup();
  const rival={kind:'rival',id:'person',r:1,name:'Rival'};
  host.entities=()=>[e,rival];host.offersTheft=()=>true;host.covert=()=>'';
  let distance=1,lineOfFire=true;const attempts=[];
  host.theftFacts=()=>({distance,lineOfFire,melee:distance<=1.35});
  host.steal=target=>{attempts.push(target);return true;};
  c.selectContact(rival);
  c.selectTarget(e,true);
  assert.equal(c.begin('steal'),true);assert.equal(attempts[0],rival);
  distance=4;assert.equal(c.begin('steal'),false);
  distance=1;lineOfFire=false;assert.equal(c.begin('steal'),false);
  lineOfFire=true;e.npcHunter='another adventurer';assert.equal(c.selectTarget(e),false);
  assert.equal(c.begin('steal'),false);assert.equal(attempts.length,1);
  replace();assert.equal(c.begin('steal'),false);
});

test('Recover reports only effective post-query gains and displays clean amounts',()=>{
  const cases=[
    {mana:100,stamina:75.2,power:1,gains:[[0,12]],note:'Recovered 0 mana and 12 stamina.'},
    {mana:100,stamina:99,power:.25,gains:[],note:'Recovered 0 mana and 0 stamina.'},
    {mana:80,stamina:100,power:1,gains:[[20,0]],note:'Recovered 20 mana and 0 stamina.'},
    {mana:80,stamina:70,power:0,gains:[],note:'The query gives no useful effect.'},
  ];
  for(const row of cases){
    const x=setup(), gains=[];
    Object.assign(x.s,{mana:row.mana,stamina:row.stamina});
    const restoreMana=x.host.recover;
    x.host.recover=()=>{
      restoreMana();
      x.s.stamina=Math.min(100,x.s.stamina+12);
    };
    x.host.recovered=(mana,stamina)=>gains.push([mana,stamina]);
    assert.equal(x.c.begin('recover'),true);
    x.f.queryPower=row.power;
    x.c.resolve(x.f,{ok:row.power===1,quality:row.power});
    assert.deepEqual(gains,row.gains);
    assert.equal(x.f.pline,row.note);
  }
});

function masteryFixture(x, required, bonus) {
  const state={required,bonus,draws:0,roll:.6,attacks:[]};
  x.host.mastery={
    summary:()=>({requiredPercent:state.required,bonusPercent:state.bonus}),
    policy:(contract,summary,{armed,roll})=>{
      const pct=summary.requiredPercent;
      const mandatory=!contract.voluntaryOnly&&(pct===100||pct>0&&roll()*100<pct);
      const voluntary=armed&&!mandatory&&summary.bonusPercent>0;
      return {...contract,required:mandatory,prompt:mandatory||voluntary,
        reason:mandatory?'required':voluntary?'voluntary':'automatic',bonusPercent:summary.bonusPercent};
    },
    actionRoll:()=>{state.draws++;return state.roll;}
  };
  x.host.attack=(d,e,q,f)=>{state.attacks.push({bonus:f.damageBonusPct,origin:f.origin});return {damage:2};};
  return state;
}

test('a required check opens immediately without redrawing on cancel and load',()=>{
  const x=setup(),m=masteryFixture(x,80,4);
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.tasks(),1);
  assert.equal(x.c.snapshot().sequence.pending,true);assert.equal(m.draws,1);assert.equal(x.s.mana,100);
  x.c.tick(2,false);assert.equal(x.tasks(),1);
  assert.equal(x.f.st,'prompt');const receipt=x.f.decision.receipt,original=x.f.task.sql;
  x.setDraft('SELECT draft');
  x.c.cancel();assert.equal(x.c.snapshot().sequence.pending,true);
  x.replace();x.c.selectTarget(x.e);
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.f.st,'prompt');
  assert.equal(x.f.decision.receipt,receipt);assert.equal(x.f.task.sql,original);
  assert.equal(x.f.drafts[original],'SELECT draft');
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.s.mana,97);assert.equal(m.draws,1);
  assert.deepEqual(m.attacks,[{bonus:4,origin:undefined}]);
  assert.equal(x.c.snapshot().sequence.pips,4);
});

test('a disclosed mastery answer prevents switching to theft after closing or reloading the question',()=>{
  const x=setup();masteryFixture(x,100,4);
  let thefts=0,notice='';
  x.host.steal=()=>{thefts++;return true;};
  x.host.message=text=>{notice=text;};
  assert.equal(x.c.begin('steal'),true);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.st,'prompt');
  x.f.shown=1;
  assert.equal(x.c.cancel(),true);
  for(const reload of [false,true]){
    if(reload){x.replace();x.c.selectTarget(x.e);}
    assert.equal(x.c.descriptor('steal').ready,true);
    assert.equal(x.c.begin('steal'),false);
    assert.match(notice,/before switching to theft/);
    assert.equal(thefts,1);
    assert.equal(x.f,null);
  }
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.st,'prompt');
  assert.equal(x.f.shown,1);
  x.f.queryPower=.35;x.c.resolve(x.f,{ok:true,quality:.35});
  x.c.cancel();x.c.stopRepeating();x.c.tick(10,false);
  assert.equal(x.c.begin('steal'),true);
  assert.equal(thefts,2);
});

test('an assisted basic can settle on another creature after retreat and the original life ends',()=>{
  const x=setup();masteryFixture(x,80,4);
  const receipts=[];
  x.host.mastery.actionRoll=receipt=>{receipts.push(receipt);return .6;};
  const second={...x.e,id:'second',combat:undefined};
  x.host.entities=()=>[x.e,second];
  x.host.steal=()=>true;
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.f.st,'prompt');
  const original=x.f.task.sql;
  x.f.fixed=1;assert.equal(x.c.cancel(),true);
  x.e.combat.phase='return';x.c.tick(1,false);
  assert.equal(x.c.snapshot().sequence.repeating,false);
  x.e.dead=true;
  x.s.combatDecisions=JSON.parse(JSON.stringify(x.s.combatDecisions));
  x.replace();assert.equal(x.c.selectTarget(second),true);
  assert.equal(x.c.begin('steal'),false);
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.f.st,'prompt');
  assert.notEqual(x.f.task.sql,original);
  assert.equal(x.f.fixed,1);
  assert.equal(receipts.length,2);
  assert.equal(receipts[0],receipts[1]);
  x.f.queryPower=0;x.c.resolve(x.f,{ok:false,quality:0});x.c.cancel();x.c.stopRepeating();x.c.tick(10,false);
  assert.equal(x.c.begin('steal'),true);
});

test('assisted Recover blocks theft until the Recover commitment even after another action and resting',()=>{
  const x=setup();masteryFixture(x,100,4);
  x.host.steal=()=>true;
  x.s.mana=95;
  assert.equal(x.c.begin('recover'),true);
  x.f.hint=1;assert.equal(x.c.cancel(),true);
  x.s.mana=100;
  assert.equal(x.c.descriptor('recover').ready,false);
  assert.equal(x.c.begin('steal'),false);
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.f.st,'prompt');
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});x.c.cancel();x.c.stopRepeating();x.c.tick(10,false);
  assert.equal(x.c.begin('steal'),false);
  assert.equal(x.c.begin('recover'),true);
  assert.equal(x.f.hint,1);
  x.f.queryPower=.6;x.c.resolve(x.f,{ok:true,quality:.6});x.c.cancel();x.c.tick(10,false);
  assert.equal(x.c.begin('steal'),true);
});

test('tapping an active basic stops through recovery and preserves the next paid hit',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  assert.equal(x.c.request('basic.magery'),true);
  const charged=x.c.snapshot();
  assert.equal(charged.actions[0].repeating,true);
  assert.equal(charged.recovery.ready,false);
  assert.equal(x.c.request('basic.magery'),true);
  assert.equal(x.c.snapshot().actions[0].repeating,false);
  assert.equal(x.c.snapshot().recovery.remaining,charged.recovery.remaining);
  x.c.tick(10,false);
  assert.equal(x.c.snapshot().sequence.pips,4);
  assert.equal(m.attacks.length,1);
  assert.equal(x.c.request('basic.magery'),true);
  assert.equal(x.c.snapshot().sequence.pips,3);
  assert.equal(m.attacks.length,2);
  assert.equal(x.s.mana,94);
});

test('a required check opens directly and a second tap cannot duplicate it',()=>{
  const x=setup(),m=masteryFixture(x,80,4);
  assert.equal(x.c.request('basic.magery'),true);
  const action=x.c.snapshot().actions[0];
  assert.equal(action.repeating,false);assert.equal(action.sqlRequired,true);
  assert.equal(x.c.request('basic.magery'),false);
  assert.equal(x.tasks(),1);
  assert.equal(x.f.decision.required,true);
  assert.equal(m.draws,1);
});

test('a correct first lesson keeps Stop available without granting unearned attacks',()=>{
  const x=setup();
  masteryFixture(x,100,10);
  assert.equal(x.c.request('basic.magery'),true);
  x.f.task.newTeaching=true;
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  const sequence=x.c.snapshot().sequence;
  assert.deepEqual([sequence.repeating,sequence.pending,sequence.pips],[true,false,0]);
  assert.equal(x.c.request('basic.magery'),true);
  assert.equal(x.c.snapshot().sequence.repeating,false);
  x.c.tick(10,false);
  assert.equal(x.tasks(),1);
  assert.equal(x.s.mana,97);
});

test('a required miss or syntax repair without a repeat keeps feedback after recovery',()=>{
  for(const power of [0,.4,1]){
    const x=setup();
    masteryFixture(x,100,10);
    assert.equal(x.c.request('basic.magery'),true);
    const first=x.f;
    first.queryPower=power;
    if(power===1){first.fixed=1;first.syntaxError=true;}
    x.c.resolve(first,{ok:power===1,quality:power});
    assert.equal(x.c.snapshot().sequence.pips,0);
    assert.equal(x.s.mana,97);
    assert.equal(x.c.snapshot().sequence.repeating,false);
    assert.ok(x.c.snapshot().recovery.remaining>0);
    x.c.tick(10,false);
    assert.equal(x.f,first);
    assert.equal(x.f.st,'after');
    assert.equal(x.tasks(),1);
    assert.equal(x.s.mana,97);
    assert.equal(x.c.request('basic.magery'),true);
    assert.equal(x.f.st,'prompt');
    assert.equal(x.f.decision.required,true);
    assert.equal(x.tasks(),2);
  }
});

test('automatic basics use active time and five commitments without learning or opening an editor',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.c.snapshot().sequence.pips,4);
  const due=x.c.snapshot().recovery.remaining;
  x.host.paused=()=>true;x.c.tick(40,false);
  assert.equal(x.c.snapshot().recovery.remaining,due);
  x.host.paused=()=>false;
  for(let i=0;i<4;i++)x.c.tick(10,false);
  assert.equal(x.s.mana,85);assert.equal(x.c.snapshot().sequence.pips,0);
  assert.equal(x.e.combat.queries,0);assert.equal(x.tasks(),0);assert.equal(m.draws,0);
  assert.deepEqual(m.attacks,Array(5).fill({bonus:0,origin:'automatic'}));
  x.c.stopRepeating();x.c.tick(10,false);assert.equal(x.s.mana,85);
});

test('an optional success replaces the remaining bar and a failure preserves gold during the five-attack lock',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  x.c.begin('basic.magery');x.c.tick(10,false);
  const due=x.c.snapshot().recovery.remaining;
  assert.equal(x.c.snapshot().sequence.pips,3);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.request('basic.magery'),true);
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.c.snapshot().recovery.remaining,due);assert.equal(x.c.snapshot().sequence.pips,5);
  assert.equal(x.s.mana,94);assert.equal(x.c.snapshot().sequence.canArm,false);
  for(let i=0;i<3;i++)x.c.tick(10,false);
  assert.equal(x.c.snapshot().sequence.pips,2);assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.request('basic.magery'),true);
  x.f.queryPower=0;x.c.resolve(x.f,{ok:false,quality:0});
  assert.deepEqual([x.c.snapshot().sequence.pips,x.c.snapshot().sequence.retry],[2,5]);
  assert.equal(x.c.snapshot().sequence.canArm,false);
  x.c.tick(10,false);x.c.tick(10,false);
  assert.equal(m.attacks.slice(2).filter(a=>a.bonus===20).length,5);
  m.required=100;m.bonus=12;x.c.tick(10,false);
  assert.equal(x.c.snapshot().sequence.pending,true);assert.equal(x.f.st,'prompt');
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.deepEqual([x.c.snapshot().sequence.pips,x.c.snapshot().sequence.retry],[4,2]);
  assert.equal(m.attacks.at(-1).bonus,12);assert.equal(m.draws,0);
});

test('Mend uses its own single check, consumes the selection and leaves required Attack intact',()=>{
  const x=setup(),m=masteryFixture(x,100,10);
  x.host.circle=()=>7; // Mend checks one Circle higher.
  x.s.hp=10;Techniques.learn(x.s,'magery.healing');x.c.equip('magery.healing',0);
  assert.equal(x.c.toggleSQL(),true);assert.equal(x.c.snapshot().sequence.armed,true);
  assert.equal(x.c.begin('magery.healing'),true);assert.equal(x.f.decision,undefined);
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.s.hp,63);assert.equal(x.c.snapshot().sequence.armed,false);
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.f.decision.required,true);
  assert.equal(x.tasks(),2);assert.equal(m.draws,0);
  x.f.queryPower=0;x.c.resolve(x.f,{ok:false,quality:0});
  assert.equal(x.c.snapshot().sequence.pips,0);assert.equal(x.c.snapshot().sequence.armed,false);
});

test('a voluntary opening resumes the loop after settling the bar',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.decision.reason,'voluntary');
  assert.equal(x.c.snapshot().sequence.pending,false);
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.deepEqual([x.c.snapshot().sequence.armed,x.c.snapshot().sequence.pips],[false,5]);
  x.c.tick(.1,false);
  assert.deepEqual([x.c.snapshot().sequence.pending,x.c.snapshot().sequence.pips],[false,4]);
  assert.deepEqual(m.attacks,[{bonus:20,origin:'automatic'}]);
});

test('canceling an optional opening or refresh stops the loop without spending or redrawing',()=>{
  for(const refreshing of [false,true]){
    const x=setup(),m=masteryFixture(x,40,12);
    if(refreshing)x.c.begin('basic.magery');
    assert.equal(x.c.toggleSQL(),true);
    assert.equal(x.c.request('basic.magery'),true);
    const canceled=x.f,{receipt}=canceled.decision,task=canceled.task.sql;
    const {pips,retry}=x.c.snapshot().sequence,mana=x.s.mana,attacks=m.attacks.length;
    assert.equal(canceled.decision.reason,'voluntary');
    assert.equal(x.c.cancel(),true);
    x.c.tick(10,false);
    x.c.resolve(canceled,{ok:true,quality:1});
    const stopped=x.c.snapshot().sequence;
    assert.deepEqual([stopped.pips,stopped.retry,stopped.repeating,x.s.mana,m.attacks.length],[pips,retry,false,mana,attacks]);
    assert.equal(x.c.toggleSQL(),true);
    assert.equal(x.c.request('basic.magery'),true);
    assert.equal(x.f.decision.receipt,receipt);
    assert.equal(x.f.task.sql,task);
    assert.equal(m.draws,1);
  }
});

test('an optional answer cannot settle on a blocked or stale action',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  x.c.toggleSQL();
  x.c.begin('basic.magery');
  const f=x.f,facts=x.host.facts;
  x.host.facts=e=>({...facts(e),lineOfFire:false});
  x.c.resolve(f,{ok:true,quality:1});
  assert.equal(f.st,'prompt');
  x.host.facts=facts;
  x.host.stale=()=>true;
  x.c.resolve(f,{ok:true,quality:1});
  assert.equal(f.st,'prompt');
  assert.deepEqual([x.s.mana,x.c.snapshot().sequence.pips,x.c.snapshot().sequence.retry,m.attacks.length],[100,0,0,0]);
  x.host.stale=()=>false;
  x.c.resolve(f,{ok:true,quality:1});
  assert.deepEqual([x.s.mana,x.c.snapshot().sequence.pips,m.attacks.length],[100,5,0]);
});

test('cancelling Boost leaves supplies, Recover, Hide, Steal and authored techniques at native settlement',()=>{
  const x=setup(),m=masteryFixture(x,40,12);
  m.roll=.1;
  x.host.hideUnlocked=()=>true;
  x.host.theftUnlocked=()=>true;
  let hides=0,steals=0;
  x.host.hide=()=>{hides++;return true;};
  x.host.steal=()=>{steals++;return true;};
  x.s.mana=50;
  Techniques.learn(x.s,'magery.frost-dart');
  x.c.equip('magery.frost-dart',0);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.begin('magery.frost-dart'),false);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.begin('hide'),true);
  assert.equal(x.c.begin('steal'),true);
  assert.equal(x.c.begin('supply'),true);
  assert.deepEqual([hides,steals,x.s.bandages,x.s.hp],[1,1,2,60]);
  assert.equal(x.c.begin('recover'),true);
  assert.equal(x.f.decision.component,null);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.s.mana,75);
  x.c.tick(10,false);
  assert.equal(x.c.begin('magery.frost-dart'),true);
  assert.equal(x.f.decision,undefined);
  x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  const view=x.c.snapshot();
  assert.deepEqual([view.sequence.armed,view.sequence.pips,view.sequence.retry],[false,0,0]);
  assert.deepEqual(m.attacks,[{bonus:undefined,origin:undefined}]);
});

test('one eligible basic advertises and earns required Boost on every weapon path',()=>{
  for(const [discipline,mana,stamina] of [['swords',100,97],['fencing',100,97],['archery',100,97],['magery',97,100]]){
    const x=setup(),m=masteryFixture(x,40,12),id='basic.'+discipline;
    m.roll=.1;
    x.host.weapon=()=>({w:discipline});
    x.host.hideUnlocked=()=>true;
    x.host.theftUnlocked=()=>true;
    assert.equal(x.c.toggleSQL(),true);
    const armed=x.c.snapshot();
    assert.deepEqual(armed.actions.filter(a=>a.bonusPercent>0).map(a=>a.id),[id,'supply','steal']);
    assert.equal(x.c.begin(id),true);
    const f=x.f;
    assert.equal(f.decision.reason,'required');
    assert.equal(x.c.snapshot().actions[0].bonusPercent,0);
    f.queryPower=1;
    x.c.resolve(f,{ok:true,quality:1});
    x.c.resolve(f,{ok:true,quality:1});
    assert.deepEqual(m.attacks,[{bonus:12,origin:undefined}]);
    assert.deepEqual([x.c.snapshot().sequence.pips,x.s.mana,x.s.stamina,m.draws,x.tasks()],[4,mana,stamina,1,1]);
  }
});

test('an assisted first-teaching answer grants all five basics with no gold or legacy practice penalty',()=>{
  const x=setup(),m=masteryFixture(x,40,12),practice=[];
  m.roll=.1;
  x.host.credit=(f,_discipline,quality)=>practice.push({tier:f.attackAssistTier,quality});
  x.c.toggleSQL();
  x.c.begin('basic.magery');
  Object.assign(x.f,{assistTier:2,hint:1,shown:1,queryPower:1});
  x.f.task.newTeaching=true;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.deepEqual(practice,[{tier:2,quality:1}]);
  const view=x.c.snapshot();
  assert.deepEqual([view.sequence.pips,view.sequence.bonusPercent,view.sequence.assisted,view.sequence.canArm],[4,0,true,false]);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.request('basic.magery'),false);
  assert.equal(x.c.toggleSQL(),true);
  for(let i=0;i<4;i++)x.c.tick(10,false);
  assert.equal(m.attacks.length,5);
  assert.ok(m.attacks.every(a=>a.bonus===0));
  assert.ok(practice.every(gain=>gain.tier===2&&gain.quality===1));
});

test('the first sequence cue waits until the player sees required SQL or automatic attacks',()=>{
  const x=setup();masteryFixture(x,0,20);
  let cues=0;
  x.host.sequenceCue=()=>{cues++;x.s.combatSequenceCue=true;};
  x.c.toggleSQL();
  x.c.begin('basic.magery');
  assert.equal(cues,0);
  x.c.resolve(x.f,{ok:true,quality:1});
  x.c.tick(10,false);
  x.c.tick(10,false);
  assert.equal(cues,1);
});

test('an authored overflow Circle and a teaching presentation never generate a bank of attacks',()=>{
  const expert=setup(),m=masteryFixture(expert,0,20);
  expert.e.inst={c:9};
  assert.equal(expert.c.begin('basic.magery'),true);assert.equal(expert.f.task.r,9);
  assert.equal(expert.f.decision,undefined);assert.equal(m.draws,0);
  const student=setup();masteryFixture(student,100,8);
  assert.equal(student.c.begin('basic.magery'),true);assert.equal(student.f.st,'prompt');
  student.f.task.newTeaching=true;student.f.queryPower=1;
  student.c.resolve(student.f,{ok:true,quality:1});
  assert.equal(student.c.snapshot().sequence.pips,0);
});


test('guided gull SQL grants five total attacks at native cadence without a mastery decision',()=>{
  const x=setup(),m=masteryFixture(x,20,20);
  x.e.inst={tpl:'b102'};
  x.host.guidedGull=e=>e===x.e;
  x.host.guided=e=>e===x.e;
  assert.equal(x.c.toggleSQL(),false);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.guidedGull,true);
  assert.equal(x.f.decision,undefined);
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.c.snapshot().sequence.pips,4);
  assert.equal(x.c.snapshot().actions[0].pipCount,4);
  const delay=x.c.snapshot().recovery.remaining;
  x.c.tick(delay/2,false);assert.equal(m.attacks.length,1);
  const facts=x.host.facts;
  x.host.facts=e=>({...facts(e),lineOfFire:false});
  x.c.tick(delay,false);assert.equal(m.attacks.length,1);
  assert.equal(x.c.snapshot().sequence.pips,4);
  x.host.facts=facts;
  for(let count=2;count<=5;count++){
    x.c.tick(delay,false);
    assert.equal(x.c.snapshot().sequence.pips,5-count);
    assert.equal(m.attacks.length,count);
  }
  assert.equal(x.s.mana,85);
  assert.equal(x.c.snapshot().sequence.repeating,false);
  x.c.tick(delay,false);assert.equal(m.attacks.length,5);
  assert.equal(x.tasks(),1);
  assert.equal(x.s.combatDecisions,undefined);
  assert.equal(m.draws,0);
  assert.deepEqual(m.attacks.map(row=>row.origin),[undefined,'automatic','automatic','automatic','automatic']);
  assert.ok(m.attacks.every(row=>!row.bonus));
  assert.equal(x.c.begin('basic.magery'),true);assert.equal(x.tasks(),2);
});

test('remaining guided pips follow the next explicitly selected same-Circle gull, subject to resources',()=>{
  const x=setup();
  const next={id:'next',kind:'mon',r:1,inst:{tpl:'b102'}};
  const otherCircle={id:'other',kind:'mon',r:1,inst:{tpl:'b102',c:1}};
  x.e.inst={tpl:'b102'};
  x.host.entities=()=>[x.e,next,otherCircle];
  x.host.guidedGull=e=>e?.inst?.tpl==='b102';
  x.host.attack=()=>({damage:2});
  x.e.combat.hp=2;
  x.host.victory=(_res,_gains,f)=>{f.ent.dead=true;x.host.retire();};
  x.c.begin('basic.magery');
  x.f.queryPower=1;x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(x.c.snapshot().sequence.pips,4);
  x.c.tick(10,false);
  assert.equal(next.combat,undefined);
  x.c.selectTarget(next);
  assert.equal(x.c.snapshot().actions[0].pipCount,4);
  x.s.mana=0;
  assert.equal(x.c.begin('basic.magery'),false);
  assert.equal(x.c.snapshot().sequence.pips,4);
  x.s.mana=20;
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(next.combat.hp,198);
  assert.equal(x.c.snapshot().sequence.pips,3);
  x.c.stopRepeating();x.c.tick(10,false);
  assert.equal(next.combat.hp,198);
  x.c.selectTarget(otherCircle);
  assert.equal(x.c.snapshot().actions[0].pipCount,0);
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.tasks(),2);
});

test('guided wrong, hinted, shown, repaired and readiness-assisted answers do not grant a repeat',()=>{
  for(const [help,ok] of [[{},false],[{hint:1},true],[{shown:1},true],[{fixed:1},true],
    [{syntaxError:true},true],[{readinessHelp:true},true]]){
    const x=setup();x.host.guidedGull=e=>e===x.e;
    x.c.begin('basic.magery');
    Object.assign(x.f,help,{queryPower:ok?1:0});
    x.c.resolve(x.f,{ok,quality:ok?1:0});
    assert.equal(x.c.snapshot().sequence.pips,0);
    assert.equal(x.c.snapshot().sequence.repeating,false);
    x.c.tick(10,false);
    assert.equal(x.tasks(),1);
  }
});

test('a required assisted answer carries exactly five attacks through cancellation, a kill and reload',()=>{
  for(const tier of [1,2,3]){
    const x=setup(),m=masteryFixture(x,100,12), attacks=[];
    const second={...x.e,id:'second',combat:undefined};
    x.host.scope=()=> 'world:hero';
    x.host.entities=()=>[x.e,second];
    x.host.attack=(d,e,power,f)=>{
      attacks.push([e.id,f.attackAssistTier,f.damageBonusPct,power]);
      return {damage:20};
    };
    x.host.victory=()=>{x.e.dead=true;x.host.retire();};
    x.e.combat.hp=10;
    assert.equal(x.c.toggleSQL(),true);
    assert.equal(x.c.begin('basic.magery'),true);
    assert.equal(x.f.decision.required,true);
    x.f.assistTier=tier;
    x.f.assistState={version:1,assisted:{sql:'guided'}};
    assert.equal(x.c.rememberQuestion(),true);
    x.c.cancel();
    x.replace();
    x.s.combatDecisions=JSON.parse(JSON.stringify(x.s.combatDecisions));
    x.c.selectTarget(x.e);
    x.c.begin('basic.magery');assert.equal(x.f.st,'prompt');
    assert.equal(x.f.assistTier,tier);
    assert.equal(x.f.assistState.assisted.sql,'guided');
    x.f.queryPower=1;
    x.c.resolve(x.f,{ok:true,quality:1});
    assert.deepEqual(x.e.combat.damageByAssist,
      [0,0,0,0].map((damage,i)=>i===tier?10:0));
    assert.equal(x.s.assistedAttackSequence.pips,4);
    x.replace();
    x.s.assistedAttackSequence=JSON.parse(JSON.stringify(x.s.assistedAttackSequence));
    assert.equal(x.c.selectTarget(second),true);
    assert.equal(x.c.begin('basic.magery'),true);
    for(let i=0;i<3;i++)x.c.tick(10,false);
    assert.deepEqual(attacks,[[x.e.id,tier,0,1],...Array(4).fill([second.id,tier,0,1])]);
    assert.equal(x.s.assistedAttackSequence,undefined);
    x.c.tick(10,false);
    assert.equal(x.c.snapshot().sequence.pending,true);
    assert.equal(attacks.length,5);
    assert.equal(m.draws,0);
  }
});

test('retargeting and reload preserve the opportunity tier and keep each question draft private',()=>{
  const x=setup();masteryFixture(x,100,4);
  const second={...x.e,id:'second',combat:undefined};
  x.host.entities=()=>[x.e,second];
  const open=e=>{
    assert.equal(x.c.selectTarget(e),true);
    assert.equal(x.c.begin('basic.magery'),true);
    assert.equal(x.f.st,'prompt');
  };
  open(x.e);
  const originalTask=x.f.task.sql;
  x.f.assistTier=3;
  x.f.assistState={tier:3,active:'original',original:{sql:''},assisted:{sql:'first guided copy'}};
  assert.equal(x.c.cancel(),true);
  open(second);
  assert.notEqual(x.f.task.sql,originalTask);
  assert.equal(x.f.assistTier,3);
  assert.equal(x.f.assistState,null);
  x.f.assistState={tier:1,active:'assisted',assisted:{sql:'second guided copy'}};
  assert.equal(x.c.cancel(),true);
  x.s.combatDecisions=JSON.parse(JSON.stringify(x.s.combatDecisions));
  x.replace();
  open(x.e);
  assert.equal(x.f.task.sql,originalTask);
  assert.equal(x.f.assistTier,3);
  assert.deepEqual(x.f.assistState,{tier:3,active:'original',original:{sql:''},assisted:{sql:'first guided copy'}});
  assert.equal(x.c.cancel(),true);
  open(second);
  assert.equal(x.f.assistTier,3);
  assert.equal(x.f.assistState.assisted.sql,'second guided copy');
});

test('guided gull assistance follows only the same question in memory',()=>{
  const x=setup();
  const other={...x.e,id:'other-gull',combat:undefined};
  x.host.entities=()=>[x.e,other];
  x.host.guidedGull=()=>true;
  x.host.save=()=>assert.fail('A guided prompt must stay in memory');
  assert.equal(x.c.begin('basic.magery'),true);
  const original=x.f.task;
  x.f.assistTier=3;
  x.f.assistState={tier:3,original:{sql:'my draft'},assisted:{sql:'guided copy'}};
  x.c.cancel();
  x.c.selectTarget(other);
  x.c.begin('basic.magery');
  assert.notEqual(x.f.task,original);
  assert.equal(x.f.assistTier,0);
  assert.equal(x.f.assistState,null);
  x.c.cancel();
  x.c.selectTarget(x.e);
  x.c.begin('basic.magery');
  assert.equal(x.f.task,original);
  assert.equal(x.f.assistTier,3);
  assert.equal(x.f.assistState.original.sql,'my draft');
  assert.equal(x.s.combatDecisions,undefined);
  x.c.cancel();
  x.replace();
  x.c.selectTarget(x.e);
  x.c.begin('basic.magery');
  assert.equal(x.f.assistTier,0);
  assert.equal(x.f.assistState,null);
});

test('a stale combat prompt cannot write a replacement opportunity or another world',()=>{
  const x=setup();masteryFixture(x,100,4);
  let world='one';
  x.host.scope=()=>world;
  assert.equal(x.c.begin('basic.magery'),true);
  assert.equal(x.f.st,'prompt');
  const ledger=x.s.combatDecisions.pending;
  x.f.assistTier=3;
  x.f.assistState={tier:3};
  const initial=JSON.stringify(ledger);
  x.host.save=()=>false;
  assert.equal(x.c.rememberQuestion(),false);
  assert.equal(JSON.stringify(ledger),initial);
  world='two';
  assert.equal(x.c.questionCurrent(x.f),false);
  assert.equal(x.c.rememberQuestion(),false);
  world='one';
  ledger.basic={...ledger.basic};
  assert.equal(x.c.questionCurrent(x.f),false);
  assert.equal(x.c.rememberQuestion(),false);
  assert.equal(JSON.stringify(ledger),initial);
});

test('voluntary assistance keeps baseline damage and the retry interval, while a partial required answer does not refill',()=>{
  const x=setup(),m=masteryFixture(x,0,20);
  x.c.toggleSQL();x.c.begin('basic.magery');
  assert.equal(x.f.decision.reason,'voluntary');
  x.f.assistTier=3;x.f.queryPower=1;
  x.c.resolve(x.f,{ok:true,quality:1});
  assert.equal(m.attacks.length,0);
  assert.equal(x.c.snapshot().sequence.retry,5);
  x.c.tick(10,false);
  assert.deepEqual(m.attacks,[{origin:'automatic',bonus:0}]);
  assert.deepEqual(x.e.combat.damageByAssist,[2,0,0,0]);
  m.required=100;
  for(let i=0;i<5;i++)x.c.tick(10,false);
  assert.equal(x.f.st,'prompt');
  assert.equal(x.f.decision.reason,'required');
  x.f.assistTier=2;x.f.queryPower=.4;
  x.c.resolve(x.f,{ok:false,quality:.4});
  assert.equal(x.c.snapshot().sequence.pips,0);
  assert.deepEqual(x.e.combat.damageByAssist,[10,0,2,0]);
});

test('delayed assisted damage counts only remaining health before a once-only victory',()=>{
  const x=setup();
  const enemy=x.e.combat;
  enemy.hp=50;
  LiveCombat.recordDamage(enemy,50,0);
  enemy.bleedSource={skill:'swords',quality:1,assistTier:2};
  let victories=0;
  x.host.effectVictory=()=>victories++;
  x.c.bleed(x.e,100);
  x.c.bleed(x.e,100);
  assert.deepEqual(enemy.damageByAssist,[50,0,50,0]);
  assert.equal(LiveCombat.killXpShare(enemy),.85);
  assert.equal(victories,1);
});

test('time stops mid-repeat and cancel resumes the same draw, including a due mandatory check',()=>{
  const x=setup(),m=masteryFixture(x,0,20),states=[];
  x.host.selecting=value=>states.push(value);
  x.c.request('basic.magery');
  for(let i=0;i<4;i++)x.c.tick(10,false);
  assert.equal(m.attacks.length,5);
  m.required=80;m.bonus=4;m.roll=.1;
  const wait=x.c.snapshot().recovery.remaining;
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.snapshot().worldPaused,true);
  x.c.tick(30,false);
  x.c.hit(x.e,x.e.combat,{attack:{magic:false},round:0});
  assert.deepEqual([m.draws,x.tasks(),m.attacks.length,x.s.hp,x.c.snapshot().recovery.remaining],[0,0,5,50,wait]);
  assert.equal(x.c.toggleSQL(),true);
  x.c.tick(10,false);
  assert.equal(x.f.decision.required,true);
  assert.deepEqual([m.draws,x.tasks(),states],[1,1,[true,false]]);
  const task=x.f.task;
  x.c.cancel();x.c.tick(10,false);
  assert.equal(x.f,null);
  x.c.toggleSQL();x.c.request('supply');
  assert.equal(x.f.definition.effect,'bandage');
  x.c.cancel();
  assert.equal(x.s.bandages,3);
  x.c.request('basic.magery');
  assert.equal(x.f.task,task);
  assert.equal(m.draws,1);
});

test('selected supplies heal once, respect caps and retain baseline on assisted or failed voluntary answers',()=>{
  for(const [supply,ok,tier,health] of [['bandage',true,0,62],['bandage',false,0,60],['draught',true,1,80],['draught',true,0,86]]){
    const x=setup();masteryFixture(x,0,20);
    x.c.setSupply(supply);
    assert.equal(x.c.toggleSQL(),true);
    assert.equal(x.c.request('supply'),true);
    const f=x.f;
    assert.equal(f.supportBoost,20);
    assert.equal(x.s.hp,50);
    f.assistTier=tier;f.queryPower=ok?1:0;
    x.c.resolve(f,{ok,quality:f.queryPower});x.c.resolve(f,{ok,quality:f.queryPower});
    assert.equal(x.s.hp,health);
    assert.equal(x.s.bandages+x.s.tonics,4);
    assert.equal(x.c.snapshot().healingRecovery.remaining,5);
    assert.equal(x.c.begin('supply'),false);
  }
  const y=setup();masteryFixture(y,0,20);
  y.s.hp=95;y.c.toggleSQL();y.c.request('supply');
  y.f.queryPower=1;y.c.resolve(y.f,{ok:true,quality:1});
  assert.equal(y.s.hp,100);
});

test('Recover rolls once, combines required and optional SQL, and never consumes basic commitments',()=>{
  for(const [roll,ok,expected] of [[.1,true,78],[.9,true,78],[.1,false,50],[.9,false,75]]){
    const x=setup(),m=masteryFixture(x,40,12);
    m.roll=roll;x.s.mana=50;
    x.c.toggleSQL();x.c.request('recover');
    assert.equal(x.f.optionalSupport===true,roll>.4);
    x.f.queryPower=ok?1:0;x.c.resolve(x.f,{ok,quality:x.f.queryPower});
    assert.deepEqual([x.s.mana,m.draws,x.tasks(),x.c.snapshot().sequence.pips],[expected,1,1,0]);
  }
});

test('selected covert actions pass the reward only to the chosen action and require real eligibility',()=>{
  const x=setup();masteryFixture(x,0,20);
  x.host.hideUnlocked=x.host.theftUnlocked=()=>true;
  const prizes=[];
  x.host.hide=bonus=>{prizes.push(['hide',bonus]);return true;};
  x.host.steal=(e,bonus)=>{assert.equal(e,x.e);prizes.push(['steal',bonus]);return true;};
  x.s.techniques.equipped[0]='hide';
  x.c.toggleSQL();assert.equal(x.c.request('hide'),true);
  x.c.toggleSQL();assert.equal(x.c.request('steal'),true);
  x.host.covert=()=>'No purse.';
  x.c.toggleSQL();assert.equal(x.c.request('steal'),false);
  assert.deepEqual(prizes,[['hide',20],['steal',20]]);
  assert.equal(x.c.snapshot().sequence.armed,true);
  x.replace();assert.equal(x.c.snapshot().sequence.armed,false);
});

test('a stale supply answer and an empty stack cannot spend health or an item',()=>{
  const x=setup();masteryFixture(x,0,20);
  assert.equal(x.c.toggleSQL(),true);
  assert.equal(x.c.request('supply'),true);
  const f=x.f;
  f.queryPower=1;
  x.host.stale=()=>true;
  assert.equal(x.c.commitEligibility().ok,false);
  x.c.resolve(f,{ok:true,quality:1});
  assert.deepEqual([x.s.hp,x.s.bandages,x.c.snapshot().healingRecovery.remaining],[50,3,0]);
  x.host.stale=()=>false;x.s.bandages=0;
  assert.equal(x.c.commitEligibility().ok,false);
  x.c.resolve(f,{ok:true,quality:1});
  assert.deepEqual([x.s.hp,x.s.bandages,x.c.snapshot().healingRecovery.remaining],[50,0,0]);
});

test('refreshing a stopped bar leaves it stopped, including on a missed bonus',()=>{
  for(const ok of [false,true]){
    const x=setup(),m=masteryFixture(x,0,20);
    x.c.request('basic.magery');
    x.c.request('basic.magery');
    assert.equal(x.c.snapshot().sequence.repeating,false);
    assert.equal(x.c.toggleSQL(),true);
    assert.equal(x.c.request('basic.magery'),true);
    x.c.resolve(x.f,{ok,quality:ok?1:0});
    x.c.tick(10,false);
    const {retry,repeating,pips}=x.c.snapshot().sequence;
    assert.deepEqual([retry,repeating,pips,m.attacks.length],[ok?0:5,false,ok?5:4,1]);
  }
});
