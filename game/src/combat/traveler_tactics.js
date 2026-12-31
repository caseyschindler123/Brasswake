/* A traveler owns costs and recovery. The encounter owns time, legal contact,
   movement, hit delivery and presentation. No player, account or map references. */
const TravelerTactics = (() => {
  const catalog = typeof Techniques === 'undefined' ? require('../techniques') : Techniques;
  const people = typeof Adventurers === 'undefined' ? require('../adventurers') : Adventurers;
  const live = typeof LiveCombat === 'undefined' ? require('./live_combat') : LiveCombat;
  const battle = typeof BattleRules === 'undefined' ? require('../battle_rules') : BattleRules;
  const gear = typeof EquipmentRules === 'undefined' ? require('../equipment_rules') : EquipmentRules;
  const progression = typeof Progression === 'undefined' ? require('../progression') : Progression;
  const weapons = {sword:'swords',axe:'axes',hammer:'maces',book:'magery',crystalStaff:'magery',
    rapier:'fencing',bow:'archery'};
  // Single-opponent assignments only. In particular Rift requires a second
  // lawful contact. Fell gives veteran axe users a single-target interruption.
  const schools = {
    swords:['cross-cut','pommel-strike','final-stroke'],
    axes:['split','fell'],
    maces:['knock','set-guard'],
    magery:['flame-touch','frost-dart','healing','fireball','ward','ice-lance'],
    fencing:['stop-thrust'],
    archery:['pinning-shot']
  };
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const finite=(n,base=0)=>Number.isFinite(n)?n:base;
  const cache=new WeakMap();
  function profile(look) {
    if(!look||!Object.hasOwn(weapons,look.gear)||!Number.isInteger(look.skill)||look.skill<1||look.skill>120)return null;
    const existing=cache.get(look);
    if(existing&&existing.gear===look.gear&&existing.skill===look.skill&&existing.outfit===look.outfit)return existing;
    const discipline=weapons[look.gear], skill=look.skill, magic=discipline==='magery';
    // Primary training and a stable specialty come from identity. No trip,
    // carried goods, character skill caps or learned flags enter this view.
    const specialty=Array.from(look.name||'').reduce((sum,c)=>sum+c.charCodeAt(0),0)%3;
    const sk=Object.freeze({[discipline]:skill,resisting:Math.floor(skill*.4),
      inscription:magic?Math.floor(skill*.5):0});
    const moves=[catalog.basic(discipline)];
    for(const key of schools[discipline]){
      const def=catalog.get(discipline+'.'+key);
      if(!catalog.skillProgress({sk},def).met)continue;
      if(magic && (key==='ice-lance'&&specialty!==0 || key==='ward'&&specialty===0 ||
          key==='healing'&&specialty===2 || key==='fireball'&&specialty===1))continue;
      moves.push(def);
    }
    const learned=Object.freeze(Object.fromEntries(moves.slice(1).map(d=>[d.id,true])));
    const outfit=['','Tunic','Robe','Leather','Chain','Plate'][look.outfit]||'Tunic';
    const armor=Object.freeze({id:'worn',name:outfit,slot:'armor'});
    const wear=Object.freeze({eq:Object.freeze({armor:armor.id}),inv:Object.freeze([armor])});
    const p=Object.freeze({skill,gear:look.gear,outfit:look.outfit,discipline,magic,specialty,sk,wear,
      defense:gear.mitigation([0,0,0,6,12,18][look.outfit]||0),burden:catalog.burden(wear),
      maxStamina:Math.min(100,35+Math.floor(skill/2)),moves:Object.freeze(moves),
      shortest:moves.reduce((time,d)=>d.target==='enemy'?Math.min(time,d.cast):time,Infinity),
      techniques:Object.freeze({v:1,learned})});
    cache.set(look,p);
    return p;
  }

  // The weak association lasts exactly as long as the roster object. Reject a
  // stale look even if it would otherwise unlock a valid technique.
  const identities=new WeakMap();
  function identity(a) {
    const row=identities.get(a);
    if(row&&row.id===a.id&&row.identity===(a.identityLife??a.life))return row.look;
    const look=people.describe(a);
    identities.set(a,{id:a.id,identity:a.identityLife??a.life,look});
    return look;
  }
  const compatible=(look,held)=>!held||look.gear===held.gear&&look.skill===held.skill;
  const state=(a,p,now)=>a.combat??={at:now,stamina:p.maxStamina,seq:0};
  function restore(a,old,now){
    const saved=old?.combat;
    // A launched projectile and a windup are both transient across reload.
    delete a.action;
    delete a.combat;
    if(!a.hp||!saved||old.life!==a.life||old.id!==a.id)return;
    const p=profile(identity(a));
    const c=state(a,p,now);
    c.seq=Number.isSafeInteger(saved.seq)&&saved.seq>=0?saved.seq:0;
    c.at=clamp(finite(saved.at,now),Math.max(0,now-60),now);
    c.stamina=clamp(finite(saved.stamina),0,p.maxStamina);
    for(const [key,limit] of [['ready',5],['shared',12],['heal',live.HEALING_RECOVERY],
      ['slowUntil',4],['guardUntil',5],['spaceAt',4],['immune',live.RULES.controlImmunity]]){
      if(saved[key]>now&&Number.isFinite(saved[key]))c[key]=Math.min(saved[key],now+limit);
    }
    if(c.guardUntil){
      c.guard=clamp(finite(saved.guard),0,.7);
      c.ward=saved.ward===true;
    }
    if(c.slowUntil)c.slow=clamp(finite(saved.slow),0,live.RULES.maxSlow);
  }
  function speed(a,now){
    return a.combat?.slowUntil>now?1-a.combat.slow:1;
  }
  function cancel(a,emit){
    const action=a.action;
    delete a.action;
    if(a.combat?.rest)delete a.combat.rest;
    if(action)emit?.('cancel',action);
  }
  function defend(a,now,raw,def,emit){
    if(!(raw>0)||!Number.isFinite(raw)||!a.hp)return 0;
    const p=profile(identity(a)), c=state(a,p,now), magic=def?.discipline==='magery';
    const guard=c.guardUntil>now&&(!magic||c.ward)?c.guard:0;
    const protectedAmount=def?.mitigated?raw:raw*(1-(def?.effect==='pierce'?0:p.defense/100))*
      (magic?progression.resistFactor(p):1);
    const damage=Math.round(protectedAmount*(1-guard));
    if(!damage)return 0;
    if(c.rest)delete c.rest;
    if(guard)c.guardUntil=0;
    if(def?.effect==='slow'){
      c.slow=live.RULES.maxSlow;
      c.slowUntil=now+4;
    }
    const action=a.action;
    if(action&&!action.released){
      const interrupt=def?.effect==='interrupt'&&!(c.immune>now);
      if(interrupt){
        c.immune=now+live.RULES.controlImmunity;
        c.ready=Math.max(c.ready,now+1.1);
      }
      if(interrupt||action.release>action.start)cancel(a,emit);
    }
    return damage;
  }

  // Perceived pressure uses only visible facts. Helpers and observed watch
  // patrols change the choice without changing anyone's skill or motive.
  function danger(a,ctx){
    const look=ctx.look||identity(a), foe=ctx.target;
    const level=finite(foe.level,look.level);
    const distance=Math.hypot(ctx.source.x-foe.x,ctx.source.y-foe.y);
    const close=distance<=1.5;
    const reach=foe.gear==='book'||foe.gear==='crystalStaff'||foe.gear==='bow';
    const health=clamp(foe.hp/(foe.maxHp||foe.hp||1),0,1);
    const support=clamp(finite(ctx.enemies,1)-finite(ctx.allies,1),-3,3);
    const risk=clamp((level-look.level)/65,-.23,.30)+(health-1)*.24+support*.12+
      (reach&&!close?.09:close&&look.mage?.10:0)+(foe.casting?.06:0)+
      (look.role==='murderer'||look.role==='bandit'?Math.min(2,finite(ctx.watch))*.10:0);
    const threshold={fearless:0,brave:.12,pragmatic:.22,cautious:.34,cowardly:.48}[look.disposition]??.22;
    return clamp(threshold+risk,0,.88);
  }
  const sameTarget=(action,t)=>action.target===t.id&&action.life===t.life;
  const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
  const canPay=(a,c,p,def)=>catalog.eligibility({sk:p.sk,techniques:p.techniques,
    mana:a.mana,stamina:c.stamina},def.id,{weapon:p.discipline,use:true}).ok;
  const legal=(ctx,d,action)=>ctx.legal?.(d,action)===true;
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const sight=(ctx,x,y,tx,ty)=>ctx.clear?.(x,y,tx,ty)===true;
  const movement=(kind,now,range)=>({kind,next:now+.2,range});
  const ready=(c,now)=>({kind:'wait',next:Math.max(c.ready||0,now+.1)});
  const flight=(d,range)=>d.discipline==='archery'?clamp(range/32,.06,.18):
    d.discipline==='magery'&&d.range>1.5?Math.max(.08,range/14):0;
  const trace=(ctx,a,event,detail)=>ctx.trace?.({event,actor:a.id,life:a.life,target:ctx.target?.id,
    encounter:ctx.encounter,time:ctx.now,seq:a.combat?.seq,...detail});

  function refusal(a,ctx,look,c,p,d,range){
    if(!d||!p.moves.includes(d))return 'unlearned';
    if(!compatible(look,ctx.look)||ctx.weapon!==undefined&&ctx.weapon!==p.gear)return 'weapon';
    if(a.action||c.ready>ctx.now||d.source&&c.shared>ctx.now||d.healing&&c.heal>ctx.now)return 'recovering';
    if(d.healing&&a.hp>=look.hp)return 'healthy';
    if(!canPay(a,c,p,d))return 'cost';
    if(d.target==='enemy'&&range>d.range+.001)return 'range';
    return '';
  }
  function priority(d,a,ctx,look,c,range,moving){
    const t=ctx.target, hp=a.hp/look.hp, safe=range>2&&!t.casting;
    if(!d.source)return 1;
    switch(d.id){
      case 'magery.healing': return hp<.62&&safe?12:0;
      case 'magery.ward': return t.casting&&!(c.guardUntil>ctx.now)?9:0;
      case 'maces.set-guard': return t.casting&&!t.magic&&!(c.guardUntil>ctx.now)?9:0;
      case 'swords.final-stroke': return t.hp*4<t.maxHp?11:0;
      case 'swords.pommel-strike': return t.casting?10:0;
      case 'axes.fell': return t.casting?10:0;
      case 'magery.flame-touch': return 7;
      case 'magery.frost-dart': return moving&&!t.slowed?6:0;
      case 'magery.ice-lance': return !moving&&(range>4.5||t.casting)?8:0;
      case 'magery.fireball': return !moving&&a.mana>=d.mana+3&&t.hp>12?5:0;
      case 'archery.pinning-shot': return moving?5:0;
      case 'fencing.stop-thrust': return moving?5:0;
      default: return 4;
    }
  }
  function outcome(a,look,ctx,d,seq){
    const t=ctx.target;
    const rank=finite(t.skill,30+finite(t.level)*1.2);
    const chance=ctx.pursuit?1:ctx.monster?(t.ranked?battle.rankAccuracy(look.skill,rank,t.danger)/100:
      clamp(.50+.02*(look.skill-rank),.35,.95)):clamp(.67+(look.skill-rank)/250,.25,.90);
    // Draw both at commitment. A transition never samples the same shot twice.
    let salt=0;
    const sample=ctx.random||(()=>people.roll({id:a.id,seed:a.seed,trip:seq,life:a.life},++salt));
    const quality=ctx.hero?1:people.attackPower(look,rank,sample);
    const landed=d.target==='self'||sample()<chance;
    return {quality,landed};
  }
  function damage(look,ctx,d,action){
    const t=ctx.target;
    if(!action.landed||!action.quality)return 0;
    const power=catalog.power(d,t.hp,t.maxHp,t.exposed);
    const magic=d.discipline==='magery';
    // Keep the two historical hero-facing damage ceilings, including the
    // independent theft pursuit. Hero armor and parry remain host-owned.
    if(ctx.pursuit)return 5+look.skill*.085;
    const base=ctx.monster?(11+look.skill*.22)*(magic?1.3:1):
      (6+look.skill*.11)*(magic?.9:1);
    return Math.round(base*action.quality*(ctx.hero?Math.min(1,power):power));
  }
  function reject(a,ctx,reason){
    const id=a.action?.id;
    cancel(a,ctx.emit);
    if(ctx.trace)trace(ctx,a,'cancel',{id,reason});
    return {kind:'cancel',reason,id,next:ctx.now+.2};
  }
  function resolve(a,ctx,p,look){
    const c=a.combat, action=a.action, d=catalog.get(action.id), t=ctx.target;
    const due=action.released?action.impact:action.release;
    if(!d||!Number.isFinite(due))return reject(a,ctx,'invalid');
    if(ctx.now<due)return {kind:'wait',id:d.id,next:due};
    if(action.actor!==a.id||action.actorLife!==a.life||action.seq!==c.seq||!sameTarget(action,t)||
        !p.moves.includes(d)||action.gear!==look.gear||!legal(ctx,d,action))return reject(a,ctx,'stale');
    const origin=[action.x,action.y];
    if(!action.released&&distance(action,ctx.source)>.01)return reject(a,ctx,'moved');
    if(d.target==='enemy'){
      if(distance(action,t)>d.range+.001||!sight(ctx,action.x,action.y,t.x,t.y))return reject(a,ctx,'blocked');
      if(!action.released&&d.shape!=='lane'){
        const seconds=flight(d,distance(action,t));
        const lead=p.skill>=80?seconds*(p.skill>=100?.9:.6):0;
        const dx=t.x+lead*clamp(finite(t.vx),-5,5), dy=t.y+lead*clamp(finite(t.vy),-5,5);
        const clear=lead>0&&Math.hypot(dx-action.x,dy-action.y)<=d.range&&sight(ctx,action.x,action.y,dx,dy);
        action.tx=clear?dx:t.x;
        action.ty=clear?dy:t.y;
      }
      if(!sight(ctx,action.x,action.y,action.tx,action.ty))return reject(a,ctx,'cover');
    }
    if(!action.released){
      action.released=true;
      action.impact=action.release+flight(d,Math.hypot(action.tx-action.x,action.ty-action.y));
      ctx.emit?.('release',action);
      if(action.impact>action.release)return {kind:'release',next:action.impact,id:d.id};
    }
    // A short cast following a long projectile must not compress two
    // hits against the hero into a new burst window.
    if(ctx.hero&&p.magic&&d.target==='enemy'){
      c.ready=Math.max(c.ready,action.impact+2-p.shortest);
    }
    // Detach before entering the host's damage/death transaction.
    delete a.action;
    let phase='impact';
    if(d.target==='enemy'){
      const traceLine=live.aim(origin,[action.tx,action.ty],[t.x,t.y]);
      const connected=d.shape==='lane'?traceLine.along>0&&traceLine.across<=.48:
        Math.hypot(t.x-action.tx,t.y-action.ty)<=.71;
      action.damage=connected?damage(look,ctx,d,action):0;
      if(action.damage)ctx.hit(action.damage,d,action);
      else phase='miss';
    }else if(action.quality<=0)phase='miss';
    else if(d.healing){
      action.heal=Math.min(Math.max(0,look.hp-a.hp),Math.round((8+p.skill*.4)*action.quality));
      a.hp+=action.heal;
      phase='heal';
    }else{
      c.ward=d.effect==='ward';
      c.guard=Math.min(.7,.25+d.power*.01+(c.ward?p.sk.inscription*.002:0))*action.quality;
      c.guardUntil=action.impact+(c.ward?5:2);
    }
    ctx.emit?.(phase,action);
    if(ctx.trace)trace(ctx,a,phase,{id:d.id,damage:action.damage,heal:action.heal,quality:action.quality});
    const space=p.magic&&p.skill>=80&&!ctx.noRetreat&&distance(ctx.source,t)<1.8&&!(c.spaceAt>ctx.now);
    return {kind:phase,id:d.id,next:space?Math.min(c.ready,ctx.now+.05):c.ready};
  }
  function begin(a,ctx,p,look,c,d,range){
    const t=ctx.target, source=ctx.source, now=ctx.now;
    const reason=refusal(a,ctx,look,c,p,d,range);
    if(reason)return reject(a,ctx,reason);
    const cast=catalog.windup(p.wear,d);
    const action={id:d.id,seq:c.seq+1,actor:a.id,actorLife:a.life,gear:p.gear,target:t.id,life:t.life,
      x:source.x,y:source.y,tx:d.target==='enemy'?t.x:source.x,ty:d.target==='enemy'?t.y:source.y,
      start:now,release:now+cast,impact:now+cast+flight(d,range)};
    if(!legal(ctx,d,action)||ctx.commit?.(d,action)===false)return reject(a,ctx,'denied');
    Object.assign(action,outcome(a,look,ctx,d,action.seq));
    c.seq=action.seq;
    c.stamina-=d.stamina;
    if(d.mana)a.mana-=d.mana;
    c.ready=action.release+live.recovery(d.recovery,d.discipline).total;
    if(ctx.hero)c.ready=Math.max(c.ready,now+(p.magic?2:1.45));
    if(d.source)c.shared=now+d.shared;
    if(d.healing)c.heal=now+live.HEALING_RECOVERY;
    a.action=action;
    ctx.emit?.('commit',action);
    if(ctx.trace)trace(ctx,a,'commit',{id:d.id,stamina:d.stamina,mana:d.mana,release:action.release,recovery:c.ready});
    return cast?{kind:'commit',next:action.release,id:d.id}:resolve(a,ctx,p,look);
  }

  // A depleted pursuer can spend three active seconds recovering. A hit,
  // a lost target or a reload cancels the benefit and keeps the delay.
  function recover(a,c,p,look,ctx){
    const {now,target}=ctx;
    if(!ctx.pursuit||!legal(ctx,null,null))return reject(a,ctx,'lost pursuit');
    if(!c.rest){
      c.ready=now+3;
      c.rest={target:target.id,life:target.life,until:c.ready};
      if(ctx.trace)trace(ctx,a,'rest',{until:c.ready});
    }else if(!sameTarget(c.rest,target))return reject(a,ctx,'changed pursuit');
    else if(now>=c.rest.until){
      const resources={sk:p.sk,attr:{int:look.mana,dex:p.maxStamina},mana:a.mana,stamina:c.stamina};
      progression.recover(resources,false,false,p.burden);
      a.mana=resources.mana;
      c.stamina=resources.stamina;
      delete c.rest;
      if(ctx.trace)trace(ctx,a,'recover',{mana:a.mana});
    }
    return ready(c,now);
  }

  function step(a,ctx){
    const {now,target:t,source}=ctx;
    if(ctx.paused)return {kind:'wait',next:now};
    if(!Number.isFinite(now)||now<0||!Number.isInteger(a.id)||a.id<0||a.id>=people.count||
       !Number.isSafeInteger(a.life)||a.life<0||finite(a.hp)<=0||finite(t?.hp)<=0||t.dead||t.hidden||
       typeof t.id!=='string'||!t.id||t.id==='n:'+a.id||!Number.isSafeInteger(t.life)||t.life<0||
       !validPoint(source)||!validPoint(t))return reject(a,ctx,'invalid');
    const look=identity(a), p=profile(look);
    if(!p||!compatible(look,ctx.look)||ctx.weapon!==undefined&&ctx.weapon!==look.gear)return reject(a,ctx,'weapon');
    const c=state(a,p,now);
    if(now<c.at)return {kind:'wait',next:c.at};
    if(now>c.at){
      c.stamina=Math.min(p.maxStamina,c.stamina+(now-c.at)*live.RULES.staminaRecovery);
      c.at=now;
    }
    if(a.action)return resolve(a,ctx,p,look);
    const range=distance(source,t);
    if(!sight(ctx,source.x,source.y,t.x,t.y)){
      if(c.rest)delete c.rest;
      return movement('approach',now,1.2);
    }
    if(c.rest&&!ctx.pursuit)delete c.rest;
    if(!ctx.noFlee&&(a.hp/look.hp<danger(a,ctx)||p.magic&&a.mana<p.moves[0].mana))
      return movement('flee',now,7);
    const basic=p.moves[0];
    if(c.ready>now){
      if(range>basic.range)return movement('approach',now,basic.range-.05);
      if(!ctx.noRetreat&&p.magic&&p.skill>=80&&range<1.8&&!(c.spaceAt>now)&&c.ready-now>.35){
        c.spaceAt=now+3;
        return movement('retreat',now,2.7);
      }
      return ready(c,now);
    }
    if(p.magic&&ctx.pursuit&&a.mana<basic.mana)return recover(a,c,p,look,ctx);
    const moving=Math.hypot(finite(t.vx),finite(t.vy))>.25;
    let choice=null, best=0;
    const candidates=ctx.trace?[]:null;
    for(const d of p.moves){
      const reason=refusal(a,ctx,look,c,p,d,range);
      const value=reason?0:priority(d,a,ctx,look,c,range,moving);
      if(candidates)candidates.push({id:d.id,reason,value});
      if(value>best){choice=d;best=value;}
    }
    if(ctx.trace)trace(ctx,a,'choice',{range,moving,casting:!!t.casting,candidates,id:choice?.id});
    if(choice)return begin(a,ctx,p,look,c,choice,range);
    if(range>basic.range)return movement('approach',now,basic.range-.05);
    return ready(c,now);
  }
  return Object.freeze({profile,step,defend,restore,speed,cancel,danger});
})();
if(typeof module!=='undefined')module.exports=TravelerTactics;
