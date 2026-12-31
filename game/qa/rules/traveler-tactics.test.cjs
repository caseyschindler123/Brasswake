'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const A=require('../../src/adventurers');
const T=require('../../src/techniques');
const C=require('../../src/combat/traveler_tactics');
const live=require('../../src/combat/live_combat');

function duel(id=94,x=1,extra={},engine=C){
  const a=A.fresh(id,47),look=A.describe(a),events=[],hits=[],trace=[];
  const ctx={now:10,source:{x:0,y:0},target:{id:extra.hero?'p:hero':'n:8',life:0,hp:100,maxHp:100,level:look.level,skill:look.skill,x,y:0},
    legal:()=>true,clear:()=>true,emit:(phase,action)=>events.push([phase,action.id]),
    hit:amount=>hits.push(amount),trace:event=>trace.push(event),random:()=>.5,...extra};
  const step=(time=ctx.now)=>engine.step(a,Object.assign(ctx,{now:time}));
  const resolve=()=>{
    let result=step();
    for(let i=0;a.action&&i<2;i++)result=step(result.next);
    return result;
  };
  return {a,look,ctx,step,resolve,events,hits,trace};
}

const assigned={ 'basic.swords':55,'swords.cross-cut':40,'swords.pommel-strike':18,'swords.final-stroke':8,
  'basic.axes':49,'axes.split':44,'axes.fell':10,'basic.maces':42,'maces.knock':36,'maces.set-guard':19,
  'basic.magery':70,'magery.flame-touch':59,'magery.frost-dart':59,'magery.healing':27,
  'magery.fireball':42,'magery.ward':19,'magery.ice-lance':18 };
const synthetic=['basic.fencing','fencing.stop-thrust','basic.archery','archery.pinning-shot'];

test('audit every action, hand and permanent training assignment for all 216 lives',()=>{
  const people=A.normalize(null,87).people;
  assert.equal(people.length,216);
  const counts={};
  for(const a of people){
    const look=A.describe(a),p=C.profile(look);
    assert.equal(p.skill,look.skill);
    assert.equal(p.sk[p.discipline],look.skill);
    assert.equal(p.gear,look.gear);
    assert.ok(p.burden>=0&&p.burden<=1);
    assert.ok(p.moves.length>=1&&p.moves.length<=6);
    assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.techniques.learned));
    for(const d of p.moves){
      counts[d.id]=(counts[d.id]||0)+1;
      assert.equal(d.equipment,p.discipline);
      assert.equal(T.eligibility({...p,stamina:p.maxStamina,mana:look.mana},d.id,{weapon:p.discipline,use:true}).ok,true);
      assert.ok(!d.rare&&!d.source?.discovery);
    }
    a.bag.push({item:{w:'archery',slot:'weapon'}},{page:'s8'});
    a.trip+=90;
    assert.deepEqual(C.profile(A.describe(a)),p);
    A.die(a,true);
    const returned=A.respawn(a);
    assert.deepEqual(C.profile(A.describe(returned)),p);
    assert.deepEqual([returned.hp,returned.mana],[look.hp,look.mana]);
  }
  assert.deepEqual(counts,assigned);
  const all=[...Object.keys(T.weapons).map(T.basic),...T.catalog,T.get('backstab')];
  assert.equal(new Set(all.map(d=>d.id)).size,90);
  const reasons={};
  for(const d of all){
    const reason=assigned[d.id]?'assigned':synthetic.includes(d.id)?'fixture':d.rare?'rare':
      d.discipline==='theft'?'covert':d.source.discovery?'discovery':
      d.shape!=='single'?'multi-target or area':'outside assigned specialties';
    reasons[reason]=(reasons[reason]||0)+1;
    if(!assigned[d.id])assert.ok(people.every(a=>!C.profile(A.describe(a)).moves.includes(d)));
  }
  assert.equal(reasons.assigned,17);
  assert.equal(reasons.fixture,4);
  assert.equal(Object.values(reasons).reduce((n,x)=>n+x),90);
});

test('wrong weapon, forged skill, secondary prerequisites and corrupt identity cannot unlock a move',()=>{
  assert.equal(C.profile({gear:'sword',skill:121}),null);
  assert.equal(C.profile({gear:'sword',skill:-1}),null);
  assert.equal(C.profile({gear:'sword',skill:NaN}),null);
  assert.equal(C.profile({gear:'toString',skill:100}),null);
  for(const [gear,id,threshold] of [['sword','swords.cross-cut',45],['sword','swords.final-stroke',100],
      ['axe','axes.fell',95],['hammer','maces.set-guard',80],['book','magery.flame-touch',45],
      ['bow','archery.pinning-shot',60],['rapier','fencing.stop-thrust',45]]){
    for(const skill of [threshold-1,threshold,120]){
      const p=C.profile({skill,gear});
      assert.equal(p.moves.includes(T.get(id)),skill>=threshold);
      assert.equal(T.eligibility(p,id,{weapon:null}).ok,false);
      assert.equal(T.eligibility(p,'unknown',{weapon:p.discipline}).ok,false);
    }
  }
  const p=C.profile({gear:'rapier',skill:120});
  assert.equal(T.skillProgress(p,T.get('theft.hooked-blade')).met,false);
  for(const extra of [{look:{gear:'sword',skill:100}},{weapon:'bow'},{legal:()=>false},{commit:()=>false}]){
    const {a,step,hits}=duel(0,1,extra);
    assert.equal(step().kind,'cancel');
    assert.equal(a.combat?.seq||0,0);
    assert.equal(hits.length,0);
  }
});

test('isolated rapier and bow fixtures execute the same engine without assigning a traveler new equipment',()=>{
  const source=fs.readFileSync(require.resolve('../../src/combat/traveler_tactics'),'utf8');
  for(const [gear,id,range] of [['rapier','fencing.stop-thrust',1],['bow','archery.pinning-shot',4]]){
    const engine=vm.runInNewContext(source+'\nTravelerTactics;',{
      Adventurers:{...A,describe:a=>({...A.describe(a),gear,skill:90})},Techniques:T,LiveCombat:live,
      Progression:require('../../src/progression'),EquipmentRules:require('../../src/equipment_rules'),
      BattleRules:require('../../src/battle_rules')
    });
    const {ctx,hits,resolve}=duel(0,range,{},engine);
    ctx.target.vx=-1;
    assert.equal(resolve().id,id);
    assert.equal(hits.length,1);
  }
});

test('the shared ability clock allows basics, blocks repeat abilities and rewards a timely finish',()=>{
  const {a,step,ctx,hits,trace}=duel();
  const max=C.profile(A.describe(a)).maxStamina;
  assert.equal(step().id,'swords.cross-cut');
  assert.equal(a.combat.stamina,max-7);
  assert.equal(step().kind,'wait');
  assert.equal(step(a.combat.ready).id,'basic.swords');
  ctx.target.hp=24;
  assert.equal(step(a.combat.shared).id,'swords.final-stroke');
  assert.equal(hits.length,3);
  assert.ok(hits[2]>hits[0]&&hits[0]>hits[1]);
  assert.ok(trace.some(e=>e.event==='choice'&&e.candidates.some(c=>c.reason==='recovering')));
  assert.deepEqual(trace.filter(e=>e.event==='commit').map(e=>e.seq),[1,2,3]);
  const novice=duel(0);
  novice.a.combat={seq:0,at:10,stamina:0};
  assert.equal(novice.step().kind,'wait');
  assert.equal(novice.step(11).id,'basic.swords');
  assert.equal(novice.a.combat.stamina,0);
  const mage=duel(7,3);
  mage.a.mana=0;
  assert.equal(mage.step().kind,'flee');
  assert.equal(mage.a.combat.seq,0);
});

test('spells commit once, preserve aim across approach, recheck life, sight, law and equipment',()=>{
  for(const change of ['none','move','cover','dead','respawn','law','actor','weapon','wrong target']){
    const {a,look,ctx,events,hits,step}=duel(7,3);
    const first=step();
    assert.equal(first.id,'magery.fireball');
    assert.equal(first.kind,'commit');
    assert.equal(a.mana,look.mana-10);
    const copy=structuredClone(a.action);
    assert.equal(step(10.4).kind,'wait');
    assert.deepEqual(a.action,copy);
    const second=step(first.next);
    assert.equal(second.kind,'release');
    assert.equal(second.next,first.next+3/14);
    if(change==='move')ctx.target.y=1;
    if(change==='cover')ctx.clear=()=>false;
    if(change==='dead')ctx.target.hp=0;
    if(change==='respawn')ctx.target.life++;
    if(change==='law')ctx.legal=()=>false;
    if(change==='actor')a.life++;
    if(change==='weapon')ctx.weapon='sword';
    if(change==='wrong target')ctx.target.id='n:9';
    const final=step(second.next);
    assert.equal(final.kind,change==='none'?'impact':change==='move'?'miss':'cancel');
    assert.equal(hits.length,Number(change==='none'));
    assert.equal(events.filter(([phase])=>phase==='commit').length,1);
    assert.equal(a.mana,look.mana-10);
    assert.equal(a.action,undefined);
    step(second.next);
    assert.equal(hits.length,Number(change==='none'));
  }
});

test('guard, ward, slow and interrupts change combat without touching player learning or cargo',()=>{
  const mage=duel(7,3),hammer=duel(14),sword=duel(94);
  mage.ctx.target.casting=true;
  hammer.ctx.target.casting=true;
  sword.ctx.target.casting=true;
  assert.equal(mage.resolve().id,'magery.ward');
  assert.equal(hammer.resolve().id,'maces.set-guard');
  assert.equal(sword.resolve().id,'swords.pommel-strike');
  const magic=T.basic('magery'),physical=T.basic('swords');
  const armored=A.normalize(null,1).people.find(a=>C.profile(A.describe(a)).defense>0);
  assert.ok(C.defend(armored,11,100,physical)<100);
  assert.equal(C.defend(armored,12,100,{...physical,mitigated:true}),100);
  armored.combat.guard=.4;armored.combat.guardUntil=14;
  assert.equal(C.defend(armored,13,100,{...physical,mitigated:true}),60);
  const protectedHit=C.defend(mage.a,11,40,magic);
  assert.ok(C.defend(mage.a,11.1,40,magic)>protectedHit);
  const spellDamage=C.defend(hammer.a,11,40,magic);
  const guardDamage=C.defend(hammer.a,11.1,40,physical);
  assert.ok(guardDamage<spellDamage);
  assert.ok(guardDamage<C.defend(hammer.a,11.2,40,physical));
  const cast=duel(7,3);
  cast.step();
  const paid=cast.a.mana;
  C.defend(cast.a,10.1,10,T.get('swords.pommel-strike'));
  assert.equal(cast.a.action,undefined);
  assert.equal(cast.step(11).kind,'wait');
  assert.equal(cast.a.mana,paid);
  assert.equal(cast.hits.length,0);
  C.defend(cast.a,12,10,T.get('magery.frost-dart'));
  assert.equal(C.speed(cast.a,13),1-live.RULES.maxSlow);
  assert.equal(C.speed(cast.a,16),1);
  assert.deepEqual(cast.a.bag,[]);
  assert.equal(cast.a.techniques,undefined);
});

test('healing spends real mana and respects the separate healing lock',()=>{
  const {a,look,ctx,step,events}=duel(10,3,{noFlee:true});
  a.hp=look.hp*.45;
  const health=a.hp;
  assert.equal(step().id,'magery.healing');
  assert.equal(a.hp,health);
  assert.equal(a.mana,look.mana-12);
  assert.equal(a.combat.heal,10+live.HEALING_RECOVERY);
  assert.equal(step(a.action.release).kind,'heal');
  assert.equal(a.hp,health+Math.round(8+look.skill*.4));
  assert.equal(events.filter(([p])=>p==='heal').length,1);
  a.hp=health;
  assert.equal(step(a.combat.ready).id,'basic.magery');
  assert.equal(ctx.target.hp,100);
});

test('reload preserves committed costs, locks and slow but rejects cross-life intent and forged clocks',()=>{
  const {a,step}=duel(7,3);
  step();
  const saved=structuredClone(a),fresh=structuredClone(a);
  C.restore(fresh,saved,10.1);
  assert.equal(fresh.action,undefined);
  assert.equal(fresh.mana,a.mana);
  assert.equal(fresh.combat.shared,a.combat.shared);
  assert.equal(fresh.combat.ready,a.combat.ready);
  assert.equal(fresh.combat.seq,1);
  C.restore(fresh,{...saved,life:1},10.1);
  assert.equal(fresh.combat,undefined);
  Object.assign(saved.combat,{ready:1e9,shared:Infinity,heal:-1,stamina:-5,seq:-100,guardUntil:14,guard:10});
  C.restore(fresh,saved,11);
  assert.equal(fresh.combat.ready,16);
  assert.equal(fresh.combat.shared,undefined);
  assert.equal(fresh.combat.heal,undefined);
  assert.equal(fresh.combat.stamina,0);
  assert.equal(fresh.combat.seq,0);
  assert.equal(fresh.combat.guard,.7);
  const legacy=A.fresh(21,1);
  C.restore(legacy,legacy,10);
  assert.equal(legacy.combat,undefined);
});

test('equal-level travelers judge observed threats differently, without reading hidden inventories',()=>{
  const sample=[14,101,178].map(id=>duel(id));
  assert.deepEqual(sample.map(d=>d.look.name),['Flint Brook','Dara Gorse','Kelda Blackfin']);
  assert.ok(sample.every(d=>d.look.level===35));
  assert.equal(new Set(sample.map(d=>C.danger(d.a,d.ctx))).size,3);
  for(const d of sample){
    d.a.hp=d.look.hp*.3;
    Object.defineProperty(d.ctx.target,'bag',{get(){throw new Error('private inventory');}});
  }
  assert.deepEqual(sample.map(d=>d.step().kind),['impact','impact','flee']);
  const cautious=sample[2];
  const base=C.danger(cautious.a,cautious.ctx);
  assert.ok(C.danger(cautious.a,{...cautious.ctx,watch:1,enemies:2})>base);
});

test('accuracy and answer quality remain independent, and an observed approach changes spell choice',()=>{
  for(const [quality,accuracy] of [[.5,.5],[.5,.99],[0,.1]]){
    const rolls=[quality,accuracy],d=duel(0,1,{random:()=>rolls.shift()});
    d.resolve();
    assert.equal(rolls.length,0);
    assert.equal(d.hits.length,Number(quality===.5&&accuracy===.5));
  }
  const moving=duel(7,3);
  moving.ctx.target.vx=-2;
  assert.equal(moving.resolve().id,'magery.frost-dart');
  const still=duel(7,3);
  assert.equal(still.resolve().id,'magery.fireball');
  assert.ok(moving.a.mana>still.a.mana);
  const lane=duel(10,5);
  assert.equal(lane.step().id,'magery.ice-lance');
  lane.ctx.target.y=1;
  const launch=lane.step(lane.a.action.release);
  assert.equal(lane.step(launch.next).kind,'miss');
  assert.equal(lane.hits.length,0);
});

test('hero-facing cadence and per-hit damage stay within prior pursuit and attack ceilings',()=>{
  for(const pursuit of [true,false])for(let id=0;id<A.count;id++){
    const d=duel(id,1,{hero:true,pursuit,random:()=>0});
    const {look}=d;
    d.ctx.target.hp=15;
    const limit=pursuit?5+look.skill*.085:Math.round((6+look.skill*.11)*(look.mage?.9:1));
    const interval=look.mage?2:1.45;
    const first=d.resolve();
    assert.equal(first.kind,'impact');
    assert.equal(d.hits.length,1);
    assert.ok(d.hits[0]<=limit);
    assert.ok(d.a.combat.ready>=10+interval);
    assert.equal(d.step(10+interval-.01).kind,'wait');
  }
});

test('a depleted pursuit costs three active seconds and cannot survive an interruption or target switch',()=>{
  for(const change of ['none','interrupt','different target','reload','law']){
    const {ctx,a,step}=duel(7,3,{hero:true,pursuit:true,noFlee:true});
    a.mana=0;
    assert.equal(step().next,13);
    assert.equal(a.mana,0);
    assert.equal(step(12.99).kind,'wait');
    assert.equal(a.mana,0);
    if(change==='interrupt')C.defend(a,12.99,10);
    if(change==='different target')ctx.target.life++;
    if(change==='reload')C.restore(a,structuredClone(a),12.99);
    if(change==='law')ctx.legal=()=>false;
    step(13);
    assert.equal(a.mana>0,change==='none');
  }
});

test('stored costs load through the roster normalizer without replaying the last cast',()=>{
  const {a,step}=duel(7,3);
  step();
  const roster=A.normalize(null,a.seed);
  Object.assign(roster,{clock:10.4});
  roster.people[a.id]=a;
  const loaded=A.normalize(JSON.parse(JSON.stringify(roster)),a.seed).people[a.id];
  assert.equal(loaded.action,undefined);
  assert.equal(loaded.combat.seq,1);
  assert.equal(loaded.combat.ready,a.combat.ready);
  assert.equal(loaded.combat.shared,a.combat.shared);
  assert.equal(loaded.mana,a.mana);
});

test('bad references, same actor, hidden targets, paused time and out-of-range orders spend nothing',()=>{
  for(const patch of [{id:'n:94'},{id:''},{life:-1},{x:NaN},{hp:Infinity},{dead:true},{hidden:true}]){
    const d=duel(94);
    Object.assign(d.ctx.target,patch);
    assert.equal(d.step().kind,'cancel');
    assert.equal(d.a.combat,undefined);
  }
  const distant=duel(94,8);
  assert.equal(distant.step().kind,'approach');
  assert.equal(distant.a.combat.seq,0);
  const delayed=duel(7,3);
  delayed.step();
  const snapshot=structuredClone(delayed.a);
  delayed.ctx.paused=true;
  assert.equal(delayed.step(45).kind,'wait');
  assert.deepEqual(delayed.a,snapshot);
  delayed.ctx.paused=false;
  delayed.ctx.source.x=1;
  assert.equal(delayed.step(delayed.a.action.release).kind,'cancel');
  assert.equal(delayed.hits.length,0);
});

test('axe fighters reserve Fell for an exposed cast and maces interrupt magical tells',()=>{
  const ax=duel(11);
  assert.equal(ax.resolve().id,'axes.split');
  const interrupt=duel(11);
  interrupt.ctx.target.casting=true;
  assert.equal(interrupt.resolve().id,'axes.fell');
  const mace=duel(14);
  Object.assign(mace.ctx.target,{casting:true,magic:true});
  assert.equal(mace.resolve().id,'maces.knock');
});
