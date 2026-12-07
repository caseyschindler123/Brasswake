/* Gameplay adapter: presentation consumes snapshots; all mutations revalidate here. */
const CombatController = (() => {
  const claimReason=e=>e?.npcHunter?'An adventurer is already fighting this creature.':'';
  function create(h) {
    let owner=null,target=null,theftTarget=null,cooldown=LiveCombat.recovery(),protection=null,prepared=null,serial=0,defensePractice=0;
    const presented=[];
    const preparations=new Map();let assistance={hint:0,shown:0,fixed:0};
    function resetQuestions(){
      prepared=null;
      preparations.clear();
      assistance={hint:0,shown:0,fixed:0};
    }
    const state=()=>h.state();
    const sync=()=>{if(owner!==state()){owner=state();presented.length=0;target=null;theftTarget=null;cooldown=LiveCombat.recovery();protection=null;defensePractice=0;resetQuestions();Techniques.normalize(state());}else if(!state().techniques)Techniques.normalize(state());};
    const active=()=>h.entities().some(e=>!e.dead&&!e.npcHunter&&e.combat?.phase==='chase'&&e.combat.hp>0);
    const weapon=()=>h.weapon()?.w||'swords', equippedWeapon=()=>h.weapon()?.w||null;
    const matchingBasic=d=>!d.id.startsWith('basic.')||weapon()===d.discipline;
    function enemy(e,cfg) {
      if(!e||!(['mon','boss','guard','keeper'].includes(e.kind)||e.rankedOpponent)||e.dead)return null;
      if(!e.id)e.id='live-'+(++serial);
      if(cfg)e.combatConfig=cfg;
      if(e.combat&&e.combat.owner===state().uid)return e.combat;
      const config=cfg||e.combatConfig||h.encounter(e),p=LiveCombat.profile({role:config.drole,name:config.title,circle:config.r,boss:!!config.boss});
      if(config.opponent?.tell){
        const pattern=config.opponent.pattern;
        p.windup=1.5;
        const cone=LiveCombat.cone(pattern);
        if(cone)p.range=cone.range;
        if(['lane','charge','emergence'].includes(pattern))p.range=pattern==='charge'?4.5:6;
      }
      if(config.opponent?.trial)p.range=config.opponent.trial.range;
      const attack=LiveCombat.attacks.select(e,config.opponent,p);
      if(attack)Object.assign(p,{attack,range:attack.range,windup:attack.windup,magic:attack.magic,
        ranged:attack.type!=='contact',noticeRange:Math.max(p.noticeRange,attack.range)});
      e.combat={...LiveCombat.enemy(),queries:0,owner:state().uid,hp:config.foe.hp,max:config.foe.max,profile:p,config};
      return e.combat;
    }
    function prepare(cfg) {
      sync();const e=cfg.ent;if(!e)return false;
      if(claimReason(e)){h.message(claimReason(e));return false;}
      const s=enemy(e,cfg);s.config={...cfg,foe:{...cfg.foe,hp:s.hp,max:s.max}};
      if(cfg.boss)e.combatAuthorized=true;
      target=theftTarget=e;h.resume();h.changed();return true;
    }
    function resetBout(e) {
      resetQuestions();
      target=null;theftTarget=null;cooldown=LiveCombat.recovery();protection=null;defensePractice=0;
      if(e){delete e.combatConfig;delete e.combat;}
    }
    function selectTarget(value,automatic=false) {
      sync();const e=typeof value==='string'?h.entities().find(e=>e.id===value):value;
      if(!e||!h.facts(e)||e.dead)return false;
      if(!automatic)theftTarget=e;
      if(claimReason(e)){if(!automatic)h.message(claimReason(e));return false;}
      if(automatic&&validTarget(target))return true;
      if(h.fight()?.live&&h.fight().st==='prompt')return false;
      target=e;enemy(e);h.changed();return true;
    }
    function selectContact(e){sync();theftTarget=e;target=null;h.changed();}
    const baseline=id=>{
      if(id==='recover')return {id,name:'Recover',discipline:'support',target:'self',effect:'recover',power:1,mana:0,stamina:0,sqlOffset:0,range:0,recovery:3};
      if(id==='supply'||id==='drink'){
        const effect=id==='drink'?'draught':state().techniques.supply;
        return {id,name:effect==='draught'?'Draught':'Bandage',discipline:'support',target:'self',effect,mana:0,stamina:0,sqlOffset:0,range:0,recovery:2.8};
      }
      if(id==='backstab')return {id,name:'Backstab',discipline:'fencing',target:'enemy',effect:'backstab',power:1,mana:0,stamina:8,sqlOffset:0,range:1.35,recovery:3};
      if(id==='steal')return {id,name:'Steal',discipline:'stealing',target:'enemy',effect:'covert',mana:0,stamina:0,sqlOffset:0,range:1.35,recovery:2};
      if(id==='hide')return {id,name:h.hidden?.()?'Reveal':'Hide',discipline:'support',target:'self',effect:'hide',mana:0,stamina:0,sqlOffset:0,range:0,recovery:2};
      return id?.startsWith('basic.')?Techniques.basic(id.slice(6)):Techniques.get(id);
    };
    function validTarget(e){const facts=e&&!e.npcHunter&&h.facts(e);return !!facts&&facts.distance<=LiveCombat.RULES.trackRange&&!e.dead&&enemy(e).hp>0;}
    const targetCircle = e => {
      const config=enemy(e).config;
      return config.opponent?.sql??LiveCombat.sqlCircle(e,config.r);
    };
    const harderFirst = (a,b) => targetCircle(b) - targetCircle(a);
    function referenceTarget(){return validTarget(target)?target:h.entities().filter(e=>e.combat?.phase==='chase'&&validTarget(e)).sort(harderFirst)[0]||null;}
    function descriptor(id) {
      const d=baseline(id);if(!d)return null;
      const s=state(),e=id==='steal'?theftTarget:d.target==='self'?(active()?h.entities().filter(e=>!e.dead&&e.combat?.phase==='chase').sort(harderFirst)[0]:null):referenceTarget(),facts=e&&(id==='steal'&&h.theftFacts?h.theftFacts(e):h.facts(e));
      const baseCircle=e?(id==='steal'?e.r:targetCircle(e)):h.circle(), circle=baseCircle===0?0:baseCircle+d.sqlOffset, mana=h.manaCost(d.mana||0);
      let reason='';
      if(!matchingBasic(d))reason='Equip the matching weapon.';
      else if(Techniques.get(id)?.source){
        if(!s.techniques.equipped.includes(id))reason='Equip this technique in the Technique Book.';
        else {const check=Techniques.eligibility(s,id,{weapon:equippedWeapon()});if(!check.ok)reason=check.reason;}
      }
      if(!reason&&h.paused(id==='steal'?e:null))reason='Finish or leave the current activity.';
      if(!reason)reason=h.actionReason?.(d,e)||'';
      if(!reason&&d.target==='enemy'&&!facts)reason='Choose a target.';
      if(!reason&&e&&id==='steal')reason=claimReason(e);
      if(!reason&&e&&h.targetReason)reason=h.targetReason(e)||'';
      if(!reason&&facts?.returning)reason='This creature is returning to its territory.';
      let positionReason='';
      if(facts&&d.target==='enemy'){
        if(facts.distance>d.range)positionReason='Move within range.';
        else if(!facts.lineOfFire)positionReason='The target is behind an obstacle.';
        else if(d.range<=1.5&&!facts.melee)positionReason='Move beside the target with a clear approach.';
      }
      if(!reason&&!id.startsWith('basic.'))reason=positionReason;
      if(!reason&&d.effect==='lunge'&&h.lungeClear&&!h.lungeClear(e))reason='There is no clear ground for that thrust.';
      if(!reason&&s.mana<mana&&!(s.prepared>0&&d.discipline==='magery'))reason='Not enough mana.';
      if(!reason&&s.stamina<(d.stamina||0))reason='Not enough stamina.';
      if(!reason&&d.effect==='heal'&&s.hp>=h.maxHp())reason='Health is already full.';
      if(!reason&&id==='recover'&&s.mana>=h.maxMana()&&s.stamina>=h.maxStamina())reason='Mana and stamina are already full.';
      if(!reason&&id==='drink'&&active()&&s.techniques.supply!=='draught')reason='Prepare a draught after reaching safety.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&(s.hp>=h.maxHp()||!(s[d.effect==='draught'?'tonics':'bandages']>0)))reason=s.hp>=h.maxHp()?'Health is already full.':'You have none of that supply.';
      if(!reason&&id==='backstab'){const why=h.backstab(e);if(why)reason=why;}
      if(!reason&&id==='steal')reason=h.covert?.(e)||'';
      if(!reason&&id==='hide')reason=h.hideReason?.()||'';
      const recovery=LiveCombat.recoveryView(cooldown);
      const canApproach=!reason&&!!positionReason&&recovery.ready&&id.startsWith('basic.')&&e?.kind!=='boss'&&e===target;
      reason=reason||positionReason;
      return {...d,icon:d.discipline==='magery'?'scroll_spell':d.discipline==='archery'?'bow':d.discipline==='support'?'healing':'sword',sqlCircle:id==='hide'?h.circle():circle,mana,eligible:!reason,ready:!reason&&(recovery.ready||id==='hide'&&h.hidden?.()),canApproach,reason:reason||(!recovery.ready?'Recovering.':''),remaining:recovery.remaining,targetId:e?.id||null};
    }
    function snapshot() {
      sync();if(!validTarget(target))target=referenceTarget();
      const s=state(),e=referenceTarget(),facts=e&&h.facts(e),definitions=Techniques.catalog;
      const actions=[descriptor('basic.'+weapon())];
      actions.push(descriptor('recover'),descriptor('supply'));
      if(h.hideUnlocked?.())actions.push(descriptor('hide'));
      if(e&&!h.backstab(e))actions.push(descriptor('backstab'));
      if(h.theftUnlocked?.()||theftTarget&&h.offersTheft?.(theftTarget))actions.push({...descriptor('steal'),targetName:theftTarget?.name});
      return {version:1,active:active(),locked:active()||h.paused(),worldPaused:h.paused(),
        target:facts?{...facts,entity:undefined,id:e.id||'target',sqlCircle:targetCircle(e),
          ceiling:enemy(e)?.config.opponent?.ceiling,reason:h.targetReason?.(e)||''}:null,
        recovery:LiveCombat.recoveryView(cooldown),resources:{hp:s.hp,maxHp:h.maxHp(),mana:s.mana,maxMana:h.maxMana(),stamina:s.stamina,maxStamina:h.maxStamina()},
        actions,loadout:s.techniques.equipped.map((id,slot)=>slot===Techniques.hideSlot(s)?descriptor('hide'):id?descriptor(id):null),supply:s.techniques.supply,
        techniques:definitions.map(d=>({...descriptor(d.id),learned:!!s.techniques.learned[d.id],equipped:s.techniques.equipped.indexOf(d.id),source:d.source}))};
    }
    function begin(id) {
      sync();const view=descriptor(id);if(!view?.ready){h.message(view?.reason||'That action is unavailable.');return false;}
      const e=id==='steal'?theftTarget:view.targetId?h.entities().find(e=>e.id===view.targetId):null;
      if(id==='hide'){if(h.fight()?.live)h.retire();return !!h.hide();}
      if(id==='steal'){if(assistance.hint||assistance.shown||assistance.fixed){h.message('Finish this prepared action before switching to theft.');return false;}return !!h.steal(e);}
      if(view.target==='enemy'&&e?.kind==='boss'&&!e.combatAuthorized){h.challenge(e);return false;}
      if(h.fight()?.live)h.retire();
      const config=e?enemy(e).config:{kind:'recovery',act:'fight',r:h.circle(),diff:h.difficulty(h.circle()),title:'Recovery',foe:{hp:1,max:1,diff:0,swings:0}};
      const action={...config,ent:e||null,foe:e?{...config.foe,hp:enemy(e).hp,max:enemy(e).max}:config.foe,
        live:true,round:e?enemy(e).queries:0,actionId:id,definition:baseline(id),page:{id,book:view.discipline==='magery'?'spell':'arms',c:view.sqlCircle,rare:!!view.rare},
        verb:view.name,kc:view.sqlCircle,utility:view.target==='self'?view.effect:null};
      if(['bandage','draught','heal'].includes(view.effect)){
        if(h.stale?.()){h.message('A newer save is open. Reload before healing.');return false;}
        resetQuestions();
        const s=state(), spell=view.effect==='heal';
        const base=spell?Math.round(8+(s.sk.magery||0)*.4):view.effect==='draught'?30:h.bandage();
        if(spell){
          if(s.mana<view.mana)s.prepared--;else s.mana-=view.mana;
        }else s[view.effect==='draught'?'tonics':'bandages']--;
        const healed=h.heal(base),bonus=Math.min(Math.round(base*.25),h.maxHp()-s.hp);
        h.healed?.(view.effect,healed);
        cooldown=LiveCombat.recovery(view.recovery,view.discipline,s.attr.dex);
        const note='Restored '+healed+' health.';
        h.open({...action,st:'after',instant:true,boost:bonus,baseHealed:healed,pline:note});
        h.finish(note,[]);h.save();h.changed();return true;
      }
      return openQuestion(action);
    }
    function openQuestion(action){
      const {ent:e,kc:circle,actionId}=action;
      const key=[e?.id||'self',circle,actionId].join(':');
      if(!preparations.has(key)){
        const task=h.task(circle,e,action,presented);
        if(!task){h.message('No question is available at that Circle.');return false;}
        presented.push(task.sql);
        if(presented.length>12)presented.shift();
        preparations.set(key,{task,draft:'',editorState:null});
      }
      prepared=preparations.get(key);
      h.open({...action,instant:false,st:'prompt',task:prepared.task,
        hint:assistance.hint,shown:assistance.shown,fixed:assistance.fixed,syntaxError:!!assistance.fixed,readinessHelp:!!assistance.readinessHelp,hints:[],editorState:prepared.editorState,drafts:{[prepared.task.sql]:prepared.draft}});
      h.changed();return true;
    }
    function boostHeal(){
      sync();
      const f=h.fight();
      if(!f?.live||f.st!=='after'||!f.boost||h.paused()||h.stale?.())return false;
      return openQuestion({...f,boosting:true,verb:'Boost '+f.verb});
    }
    function cancel() {
      const f=h.fight();if(!f?.live||f.busy)return false;
      if(f.st==='prompt'&&prepared){prepared.draft=h.draft();prepared.editorState=f.editorState||null;assistance={hint:Math.max(assistance.hint,f.hint||0),shown:Math.max(assistance.shown,f.shown||0),fixed:Math.max(assistance.fixed,f.fixed||0),readinessHelp:assistance.readinessHelp||f.readinessHelp};}
      h.retire();h.resume();h.changed();return true;
    }
    function equip(id,slot){sync();const result=Techniques.equip(state(),id,slot,{weapon:equippedWeapon(),combat:active()||!!h.fight()||h.pausedForLoadout()});if(result.ok){h.save();h.changed();}else h.message(result.reason);return result;}
    function setSupply(kind){sync();if(!['bandage','draught'].includes(kind)||active()||h.fight())return false;state().techniques.supply=kind;h.save();h.changed();return true;}
    function tick(dt,moving) {
      sync();LiveCombat.advanceRecovery(cooldown,dt,moving);
      if(!active())defensePractice=0;
      if(protection){protection.left-=dt;if(protection.left<=0)protection=null;}
      const s=state();s.stamina=Math.min(h.maxStamina(),s.stamina+dt*LiveCombat.RULES.staminaRecovery);
    }
    function resolve(f,res) {
      const s=state(),d=f.definition,e=f.ent;
      if(d.target==='enemy'&&claimReason(e)){f.round--;f.st='prompt';h.message(claimReason(e));return;}
      const es=e&&enemy(e),q=f.queryPower||0,quality=f.shown?0:(res.quality??0)*(f.hint?.6:1),gains=[];
      if(f.boosting){
        const bonus=f.boost;
        f.boost=0;
        const healed=res.ok&&!f.shown?h.heal(bonus):0;
        if(healed>0&&d.effect!=='draught')h.practice(d.effect==='heal'?'magery':'healing',f.diff,quality,gains);
        f.pline=healed?'Restored '+f.baseHealed+' health, plus '+healed+' from SQL.':'Restored '+f.baseHealed+' health. No bonus healing.';
        f.st='after';f.busy=false;resetQuestions();
        h.finish(f.pline,gains);h.save();h.changed();return;
      }
      const mana=h.manaCost(d.mana||0);
      if(s.stamina<(d.stamina||0)||s.mana<mana&&!(s.prepared>0&&d.discipline==='magery')){f.round--;f.st='prompt';h.message('The action is no longer affordable.');return;}
      if(d.discipline==='magery'&&s.prepared>0&&(f.scroll||s.mana<mana)){s.prepared--;f.scroll=false;}else s.mana-=mana;
      s.stamina-=d.stamina||0;
      if(es)es.queries++;
      if(es?.config.opponent?.trial&&d.target==='enemy')es.trialDiscipline=d.discipline;
      cooldown=LiveCombat.recovery(d.recovery,d.discipline,s.attr.dex);resetQuestions();f.busy=true;
      const skill=d.discipline==='support'?(d.effect==='recover'?'meditation':'healing'):d.discipline;
      let note=q>0?'The action succeeds.':'The query gives no useful effect.';
      if(e&&d.target==='enemy'){h.engage(e);h.reveal();}
      defensePractice=quality;f.strikes=[];
      if(d.effect==='recover'){
        if(q>0){
          const beforeMana=s.mana, beforeStamina=s.stamina;
          h.recover();
          s.mana=Math.min(h.maxMana(),beforeMana+Math.round((s.mana-beforeMana)*q));
          s.stamina=Math.min(h.maxStamina(),beforeStamina+Math.round((s.stamina-beforeStamina)*q));
          const manaGain=s.mana-beforeMana, staminaGain=s.stamina-beforeStamina;
          if(manaGain>0||staminaGain>0){
            h.practice(skill,f.diff,quality,gains);
            h.recovered?.(manaGain,staminaGain);
          }
          note=`Recovered ${Math.round(manaGain*10)/10} mana and ${Math.round(staminaGain*10)/10} stamina.`;
        }
      }else if(d.target==='self'){
        if(q>0){
          const strength=Math.min(.7,.25+(d.power||10)*.01+(d.effect==='ward'?(s.sk.inscription||0)*.002:0));protection={left:5,physical:strength*q,magic:(d.effect==='ward'?strength:.15)*q,riposte:d.effect==='riposte'?(d.power||10)/20*q:0,skill,quality,practice:quality,ward:d.effect==='ward'};note='Protection holds for five seconds of active combat.';
        }
      }else if(es&&q>0){
        const strike=h.attack(d,e,q,f),landed=Math.min(es.hp,strike.damage);f.strikes=strike.hits||[];
        h.credit?.(f,d.discipline,quality,es.hp,landed,gains);
        es.hp-=landed;f.foe.hp=es.hp;h.present(e,d,landed,strike.guardHeld);
        if(landed>0){
          if(d.effect==='slow'){es.slow=LiveCombat.RULES.maxSlow*q;es.slowTime=4*q;}
          if(d.effect==='bleed'){es.bleed=Math.max(1,Math.round(3*q));es.bleedTime=4*q;es.bleedSource={skill:d.discipline,quality};}
          if(['interrupt','disrupt'].includes(d.effect))LiveCombat.interrupt(es,d.rare?1.8:1.1);
          if(d.effect==='push')h.push(e,Math.ceil(2*q));
          if(d.effect==='expose')es.exposed=4*q;
          if(d.effect==='siphon'&&es.profile.magic){const restored=Math.min(h.maxMana()-s.mana,Math.round(10*q));s.mana+=restored;note=`Drained ${restored} mana from the caster.`;}
        }
        note=landed>0?`${d.name} dealt ${landed} damage. ${d.effect==='siphon'?note:''}`:'The attack missed.';
        if(res.ok&&q===1&&strike.guardLimited&&es.hp>0){
          f.guardFeedback=true;
          const exit=e.rankedOpponent?'You can concede the bout.':'Move away to retreat.';
          note=strike.guardHeld?`Your attack couldn't break the guard. ${exit}`:
            `Your skill is low for this guard. You dealt ${landed} damage. ${exit}`;
        }
      }
      h.settled(e);
      f.pline=note;f.chips='';f.busy=false;f.st='after';
      if(es&&es.hp<=0)return h.victory(res,gains);
      h.finish(note,gains);h.save();h.changed();
    }
    function hit(e,es,release) {
      if(h.paused()||state().hp<=0||e.npcHunter)return;
      const s=state(),p=es.profile,magic=release?.attack.magic??p.magic;
      const intent=BattleRules.intent({role:es.config.drole,boss:!!es.config.boss,magic,circle:es.config.r},release?.round??es.round-1);
      if(intent.swings===0){h.changed();return;}
      const skill=s.sk[weapon()]||0,accuracy=BattleRules.enemyHit(skill,es.config.diff,intent.accuracy);
      const blocked=protection?(magic?protection.magic:protection.physical):0;
      const defense=protection;
      const damage=h.enemyDamage(e,es,accuracy,blocked,intent,defense?.practice||defensePractice,release);defensePractice=0;
      if(defense)defense.practice=0;
      if(damage>0&&defense){
        if(defense.riposte&&s.hp>0){
          const counter=Math.max(1,Math.round(damage*.6*defense.riposte));
          defense.riposte=0;
          damageOverTime(e,es,counter,defense);
        }
        if(defense.ward){
          defense.ward=false;
          h.defensivePractice?.(e,'inscription',defense.quality);
        }
      }
      h.changed();if(s.hp<=0)h.defeat(e,es);
    }
    function damageOverTime(e,es,amount,source){
      const before=es.hp;
      const landed=Math.min(before,h.effectDamage?.(es,source,amount)??amount);
      if(!landed)return;
      const gains=[];
      h.credit?.({...es.config,ent:e},source?.skill,source?.quality,before,landed,gains,false);
      es.hp-=landed;
      h.present(e,{discipline:source?.skill||'swords'},landed);
      h.settled(e);
      if(es.hp<=0&&source&&h.effectVictory)h.effectVictory(e,es,gains);
      else h.save();
    }
    function bleed(e,amount){if(e?.npcHunter)return;const es=enemy(e);if(es?.hp>0)damageOverTime(e,es,amount,es.bleedSource);}
    function reset(e){if(e.combat)Object.assign(e.combat,LiveCombat.enemy(),{phase:e.combat.phase,queries:0,hp:e.combat.max,trialDiscipline:null});h.settled(e);}
    function commitEligibility(){
      const f=h.fight(),d=f?.definition,s=state();if(!f?.live||!d)return {ok:false,reason:'No live action is prepared.'};
      if(f.boosting)return {ok:f.boost>0,reason:'The healing bonus was already used.'};
      let reason=matchingBasic(d)?'':'Equip the matching weapon.';const facts=f.ent&&h.facts(f.ent);
      if(!reason&&d.target==='enemy')reason=claimReason(f.ent);
      if(!reason&&d.target==='enemy'&&(!facts||f.ent.combat?.hp<=0))reason='The target is no longer available.';
      if(!reason&&d.target==='enemy'&&facts.returning)reason='This creature is returning to its territory.';
      if(!reason&&d.target==='enemy'&&(!facts.lineOfFire||facts.distance>d.range))reason='The target is out of reach or behind an obstacle.';
      if(!reason&&Techniques.get(d.id)?.source){const result=Techniques.eligibility(s,d.id,{weapon:equippedWeapon()});if(!result.ok)reason=result.reason;else if(!s.techniques.equipped.includes(d.id))reason='This technique is no longer equipped.';}
      if(!reason&&d.id==='backstab')reason=h.backstab(f.ent)||'';
      if(!reason&&s.stamina<(d.stamina||0))reason='Not enough stamina for that action.';
      if(!reason&&s.mana<h.manaCost(d.mana||0)&&!(s.prepared>0&&d.discipline==='magery'))reason='Not enough mana for that action.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&!(s[d.effect==='draught'?'tonics':'bandages']>0))reason='That supply is no longer available.';
      return {ok:!reason,reason};
    }
    function utilityCommitted(seconds=2){cooldown=LiveCombat.recovery(seconds,'support');}
    function request(id) {
      sync();
      const view=descriptor(id), enemy=target, character=owner;
      if(!view?.canApproach||!h.approach)return begin(id);
      return h.approach(enemy,view.range,()=>{
        if(owner!==character||state()!==character||target!==enemy)return 'cancel';
        const action=descriptor(id);
        if(action?.targetId!==enemy.id)return 'cancel';
        return action.ready?'ready':action.canApproach?'approach':'cancel';
      },()=>begin(id));
    }
    return {snapshot,begin,boostHeal,request,cancel,equip,setSupply,selectTarget,selectContact,contactIs:e=>owner===state()&&theftTarget===e,selected:e=>owner===state()&&target===e,prepare,enemy,tick,resolve,hit,bleed,reset,resetBout,active,descriptor,utilityCommitted,commitEligibility};
  }
  return {create,claimReason};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CombatController;
