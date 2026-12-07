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
test('heals charge once on tap and only a correct optional boost restores the bonus',()=>{
  for(const [id,base] of [['supply',10],['magery.healing',48]]){
    for(const ok of [true,false]){
      const x=setup();x.s.hp=10;
      Techniques.teach(x.s,2);x.c.equip('magery.healing',0);
      const cost=x.c.descriptor(id).mana;
      x.c.begin('basic.magery');const first=x.f.task.sql;x.c.cancel();
      assert.equal(x.c.begin(id),true);assert.equal(x.f.st,'after');
      assert.equal(x.s.hp,10+base);assert.equal(x.s.bandages,id==='supply'?2:3);assert.equal(x.s.mana,100-cost);
      assert.equal(x.c.boostHeal(),true);assert.notEqual(x.f.task.sql,first);assert.equal(x.c.boostHeal(),false);
      x.f.queryPower=ok?1:0;x.c.resolve(x.f,{ok,quality:ok?1:0});
      assert.equal(x.s.hp,10+base+(ok?Math.round(.25*base):0));assert.equal(x.s.mana,100-cost);
      assert.equal(x.s.bandages,id==='supply'?2:3);assert.equal(x.c.boostHeal(),false);
    }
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
