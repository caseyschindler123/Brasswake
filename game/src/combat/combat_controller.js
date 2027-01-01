/* Gameplay adapter: presentation consumes snapshots; all mutations revalidate here. */
const CombatController = (() => {
  const claimReason=e=>e?.pilgrimageSpectator?'These fighters are in an exhibition.':e?.npcHunter?'An adventurer is already fighting this creature.':'';
  const offenseEffects=new Set(['damage','burst','expose','slow','interrupt','lunge','pierce','bleed','precision','push','siphon','disrupt','backstab','area','aftershock','hurl','pull','lane','poison','zone','drain','root','barrage','pocket-sand','cut-and-run']);
  const defensiveEffects=new Set(['defend','ward','riposte','heal','hide','covert','brace','recover','bandage','draught','quiet-step','false-footfall','blink','regen']);
  function offensive(action){
    if(offenseEffects.has(action.effect))return true;
    if(defensiveEffects.has(action.effect))return false;
    throw new Error('Unclassified combat effect: '+action.effect);
  }
  const learned=action=>!!action.source;
  function create(h) {
    const swimmingReason = 'Reach solid ground before fighting.';
    let owner=null,ownerScope=null,target=null,theftTarget=null,cooldown=LiveCombat.recovery(),protection=null,prepared=null,defensePractice=0;
    let recoveringTarget=null,shieldBrace=null,braceRecovery=0;
    const reviews=new Map();
    let offense,approaching=null,serial=0,casting=null,travel=null,regeneration=null;
    const delayed=[];
    let healing=LiveCombat.recovery(),sequence=LiveCombat.basicSequence(),repeating=false,loopTarget=null,wasChasing=false,pending=null,guidedSequence=false;
    const basic = d => d.id.startsWith('basic.');
    const tierOf = action => LiveCombat.assistTier(action?.assistTier);
    function rememberSequence() {
      const s=state(), scope=h.scope?.()||s.uid;
      if(sequence.pips>0&&sequence.assistTier)
        s.assistedAttackSequence={scope,circle:sequence.circle,pips:sequence.pips,assistTier:sequence.assistTier,guided:guidedSequence};
      else delete s.assistedAttackSequence;
    }
    function savedAssistedSequence(circle,guided=false) {
      const saved=state().assistedAttackSequence;
      if(!saved||saved.scope!==(h.scope?.()||state().uid)||saved.circle!==circle||saved.guided!==guided||
          !Number.isInteger(saved.pips)||saved.pips<1||saved.pips>=LiveCombat.BASIC_COMMITMENTS||!tierOf(saved)||!guided&&saved.assistTier===3)return null;
      return saved;
    }
    function restoreSequence(circle, guided=false) {
      const saved=savedAssistedSequence(circle,guided);
      if(sequence.pips||!saved)return;
      LiveCombat.bindSequence(sequence,circle);
      sequence.pips=saved.pips;
      sequence.assistTier=tierOf(saved);
    }
    function endSequence(){
      if(guidedSequence&&owner===state()&&ownerScope===scope())delete owner.assistedAttackSequence;
      approaching=null;
      sequence=LiveCombat.basicSequence();
      repeating=wasChasing=guidedSequence=false;
      loopTarget=pending=null;
    }
    let presented=[];
    const preparations=new Map();let assistance={hint:0,shown:0,fixed:0};
    function resetQuestions(){
      prepared=null;
      preparations.clear();
      assistance={hint:0,shown:0,fixed:0};
    }
    const state=()=>h.state();
    const scope=()=>h.scope?.()||state().uid;
    function countercast(d,e) {
      return d.discipline==='magery'&&d.target==='enemy'&&e?.combat?.evasiveOpening>0
        ? LiveCombat.countercastPower(state().sk.magery||0) : 0;
    }
    function manaFor(d,e) {
      const cost=h.manaCost(d.mana||0);
      return countercast(d,e)>0 ? Math.max(1,cost-2) : cost;
    }
    const sync=()=>{
      const actor=state(), nextScope=scope();
      if(owner!==actor || ownerScope!==nextScope || offense!==actor.offense){
        // A failed save restores cloned balances for the same actor. Keep a
        // still-live contact so the player can retry the original action.
        const sameOwner=owner===actor && ownerScope===nextScope;
        if(!sameOwner || theftTarget?.dead || !h.entities().includes(theftTarget))theftTarget=null;
        endSequence();clearEffects();owner=actor;reviews.clear();target=null;
        offense=LiveCombat.normalizeOffense(actor,nextScope);
        presented=offense.recent ||= [];
        cooldown=offense.recovery;healing=actor.healingRecovery||LiveCombat.recovery();
        recoveringTarget=shieldBrace=null;braceRecovery=0;
        protection=null;defensePractice=0;resetQuestions();Techniques.normalize(actor);
      } else if(!actor.techniques)Techniques.normalize(actor);
      ownerScope=nextScope;
    };
    const pursuing=e=>!e.dead&&!e.npcHunter&&!e.pilgrimageSpectator&&e.combat?.phase==='chase'&&e.combat.hp>0;
    const active=()=>h.entities().some(pursuing);
    const equippedWeapon=()=>Techniques.hand(state(),h.weapon()), weapon=()=>equippedWeapon()||'swords';
    const matchingBasic=d=>!d.id.startsWith('basic.')||equippedWeapon()===d.discipline;
    function enemy(e,cfg) {
      if(!e||e.pilgrimageSpectator||!(['mon','boss','guard','keeper'].includes(e.kind)||e.rankedOpponent||h.human?.(e))||e.dead)return null;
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
      const profile=config.opponent?.combat;
      if(profile){
        Object.assign(p,{ranked:profile,notice:profile.notice,speed:profile.speed,windup:profile.windup,
          recovery:profile.interval-profile.windup,magic:profile.magic});
      }
      const hp=profile?.hp??config.foe.hp,max=profile?.hp??config.foe.max;
      e.combat={...LiveCombat.enemy(p),queries:0,owner:state().uid,hp,max,profile:p,config};
      return e.combat;
    }
    function prepare(cfg) {
      sync();const e=cfg.ent;if(!e)return false;
      if(claimReason(e)){h.message(claimReason(e));return false;}
      const s=enemy(e,cfg);s.config={...cfg,foe:{...cfg.foe,hp:s.hp,max:s.max}};
      if(cfg.boss)e.combatAuthorized=true;
      checkSequenceTarget(e);
      target=theftTarget=e;h.resume();h.changed();return true;
    }
    function resetBout(e) {
      endSequence();clearEffects();resetQuestions();
      sync();
      target=null;theftTarget=null;cooldown=offense.recovery;healing=state().healingRecovery||LiveCombat.recovery();protection=null;defensePractice=0;
      recoveringTarget=shieldBrace=null;braceRecovery=0;
      if(e){delete e.combatConfig;delete e.combat;}
    }
    function checkSequenceTarget(e){
      if(loopTarget && loopTarget!==e) endSequence();
      if(h.guidedGull?.(e)&&!sequence.pips)restoreSequence(targetCircle(e),true);
    }
    function selectTarget(value,automatic=false) {
      sync();const e=typeof value==='string'?h.entities().find(e=>e.id===value):value;
      if(!e||e.pilgrimageSpectator||!h.facts(e)||e.dead)return false;
      if(!automatic)theftTarget=e;
      if(claimReason(e)){if(!automatic)h.message(claimReason(e));return false;}
      if(automatic&&(loopTarget||validTarget(target)))return true;
      if(h.fight()?.live&&h.fight().st==='prompt')return false;
      if(!enemy(e))return false;
      if(!automatic)checkSequenceTarget(e);
      target=e;h.changed();return true;
    }
    function selectContact(e){sync();if(e?.pilgrimageSpectator)return;theftTarget=e;target=null;endSequence();h.changed();}
    const baseline=id=>{
      if(id==='recover')return {id,name:'Recover',discipline:'support',target:'self',effect:'recover',power:1,mana:0,stamina:0,sqlOffset:0,range:0,recovery:3};
      if(['supply','drink','bandage','draught'].includes(id)){
        const effect=id==='supply'?state().techniques.supply:id==='bandage'?'bandage':'draught';
        return {id,name:effect==='draught'?'Healing Potion':'Bandage',discipline:'support',target:'self',effect,mana:0,stamina:0,sqlOffset:0,range:0,recovery:2.8};
      }
      if(id==='steal'||id==='snoop')return {id,name:id==='snoop'?'Snoop':'Steal',discipline:id==='snoop'?'snooping':'stealing',target:'enemy',effect:'covert',mana:0,stamina:0,sqlOffset:0,range:1.35,recovery:2};
      if(id==='hide')return {id,name:h.hidden?.()?'Reveal':'Hide',discipline:'support',target:'self',effect:'hide',mana:0,stamina:0,sqlOffset:0,range:0,recovery:2};
      if(id==='brace')return {id,name:'Brace Shield',discipline:'support',target:'self',effect:'brace',mana:0,stamina:8,sqlOffset:0,range:0,recovery:3.5};
      return id?.startsWith('basic.')?Techniques.basic(id.slice(6)):Techniques.get(id);
    };
    function validTarget(e,read){
      const facts=e&&!e.npcHunter&&!e.pilgrimageSpectator&&(read?read(e):h.facts(e));
      return !!facts&&facts.distance<=LiveCombat.RULES.trackRange&&!e.dead&&enemy(e)?.hp>0;
    }
    const targetCircle = e => {
      const config=enemy(e).config;
      return config.opponent?.sql??LiveCombat.sqlCircle(e,config.r);
    };
    const harderFirst = (a,b) => targetCircle(b) - targetCircle(a);
    function referenceTarget(rows,read){
      if(validTarget(target,read))return target;
      return (rows||h.entities()).filter(e=>e.combat?.phase==='chase'&&validTarget(e,read)).sort(harderFirst)[0]||null;
    }
    const supply = d => ['bandage','draught'].includes(d.effect);
    const heals = d => supply(d)||d.healing;
    function itemLeft(healingItem=false) {
      sync();return Math.max(offense.item.remaining,healingItem?healing.remaining:0,casting?.remaining||travel?.remaining||0);
    }
    function itemUsed(healingItem=false) {
      sync();offense.item=LiveCombat.recovery(2.8,'support');
      if(healingItem) startHealingRecovery();
    }
    function skillLeft(){sync();return offense.skill.remaining;}
    function skillUsed(seconds=2){sync();offense.skill=LiveCombat.recovery(seconds,'support');}
    function swapLeft(){sync();return offense.swap.remaining;}
    function canSwap({fitting=false}={}){
      sync();
      if(h.stale?.())return 'Reload the newer save before switching.';
      if(casting||travel||h.fight()?.st==='prompt')return 'Finish the current action first.';
      if(h.swimming?.())return swimmingReason;
      // A safe Bag pauses the clock. A fitting may replace the pending
      // choice, but never consumes the delay owed on return to the field.
      if(fitting&&!h.fight()&&!active())return '';
      return swapLeft()>0?'Changing weapons.':'';
    }
    function swapped() {
      sync();endSequence();resetQuestions();
      offense.swap=LiveCombat.recovery(.75,'support');
    }
    function timer(d) {
      const base=d.id==='brace'?{total:d.recovery,remaining:braceRecovery}:supply(d)?offense.item:
        d.id==='recover'?offense.recover:['steal','snoop','hide'].includes(d.id)?offense.skill:cooldown;
      const clocks=[base];
      if(heals(d)) clocks.push(healing);
      if(learned(d)) clocks.push(offense.technique);
      if(d.equipment || basic(d) || d.id==='brace') clocks.push(offense.swap);
      if(casting||travel)clocks.push(casting||travel);
      return LiveCombat.recoveryView(clocks.reduce((a,b)=>a.remaining>=b.remaining?a:b));
    }
    function startHealingRecovery(){
      healing=LiveCombat.recovery(LiveCombat.HEALING_RECOVERY,'support');
      state().healingRecovery=healing;
    }
    function descriptor(id,picture) {
      if(!picture)sync();
      const d=baseline(id);if(!d)return null;
      const s=state(),support=d.target==='self'&&id!=='brace';
      const theft=d.effect==='covert';
      const e=theft?theftTarget:support?
        (picture?picture.pursuer:h.entities().filter(pursuing).sort(harderFirst)[0]||null):
        (picture?picture.target:referenceTarget());
      const facts=e&&(theft&&h.theftFacts?h.theftFacts(e):picture?picture.read(e):h.facts(e));
      const baseCircle=e?(theft?e.r:targetCircle(e)):h.circle(), circle=baseCircle===0||offensive(d)&&masteryTarget(e)?baseCircle:baseCircle+d.sqlOffset, mana=manaFor(d,e);
      let reason='';
      if(!matchingBasic(d))reason='Equip the matching weapon.';
      else if(learned(d) && id!=='backstab')reason=Techniques.eligibility(s,id,{weapon:equippedWeapon()}).reason;
      if(!reason&&(picture?picture.swimming:h.swimming?.()))reason=swimmingReason;
      if(!reason&&(picture&&!theft?picture.paused:h.paused(theft?e:null)))reason='Finish or leave the current activity.';
      if(!reason)reason=h.actionReason?.(d,e)||'';
      if(!reason&&d.target==='enemy'&&!facts)reason='Choose a target.';
      if(!reason&&id==='snoop'&&e?.kind!=='adventurer')reason='Choose a traveler.';
      if(!reason&&id==='steal'&&e?.kind==='adventurer')reason='Use Snoop to inspect a traveler.';
      if(!reason&&e&&theft)reason=claimReason(e);
      if(!reason&&e&&h.targetReason)reason=h.targetReason(e)||'';
      if(!reason&&facts?.returning)reason='This creature is returning to its territory.';
      const quietApproach=!reason&&id==='backstab'&&e===target&&h.backstabApproach?.(e);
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
      if(!reason&&['heal','regen'].includes(d.effect)&&s.hp>=h.maxHp())reason='Health is already full.';
      if(!reason&&id==='recover'&&s.mana>=h.maxMana()&&s.stamina>=h.maxStamina())reason='Mana and stamina are already full.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&(s.hp>=h.maxHp()||!(s[d.effect==='draught'?'tonics':'bandages']>0)))reason=s.hp>=h.maxHp()?'Health is already full.':'You have none of that supply.';
      if(!reason&&id==='backstab'){const why=h.backstab(e);if(why)reason=why;}
      if(!reason&&theft)reason=h.covert?.(e)||'';
      if(!reason&&id==='hide')reason=h.hideReason?.()||'';
      if(!reason&&id==='brace'){
        const es=e?.combat;
        if(weapon()!=='swords'||!h.shield?.()||(s.sk.parrying||0)<25)reason='Equip a sword and shield and reach Parrying 25.';
        else if(!facts?.visible||es?.config.opponent?.trial||!(es?.windup>0)||
          ['mark','cone'].includes(es.chargedAttack?.type))reason='Brace during a visible direct attack.';
      }
      const technique=learned(d)?LiveCombat.recoveryView(offense.technique):null;
      const recovery=timer(d);
      const canApproach=recovery.ready&&(quietApproach||
        !reason&&!!positionReason&&id.startsWith('basic.')&&e?.kind!=='boss'&&e===target);
      reason=reason||positionReason;
      return {...d,cast:d.cast?Techniques.windup(s,d):0,techniqueRemaining:technique?.remaining||0,techniqueFraction:technique?.fraction??1,icon:d.discipline==='magery'?'scroll_spell':d.discipline==='archery'?'bow':d.discipline==='support'?'healing':'sword',sqlCircle:id==='hide'?h.circle():circle,mana,countercast:countercast(d,e)>0,eligible:!reason,ready:!reason&&(recovery.ready||id==='hide'&&h.hidden?.()),canApproach,reason:reason||(!recovery.ready?'Recovering.':''),remaining:recovery.remaining,targetId:e?.id||null,recoveryFraction:recovery.fraction};
    }
    function masteryTarget(e) {
      if(!h.mastery||h.mastery.available?.()===false||!e||e.rankedOpponent||e.tutorial||e.deepBoss||e.kind!=='mon'||h.guided?.(e)||h.guidedGull?.(e))return false;
      const config=enemy(e)?.config;
      if(!config||config.boss||config.opponent?.trial)return false;
      const circle=targetCircle(e);
      return Number.isInteger(circle)&&circle>=0&&circle<=8;
    }
    const masterySummary = circle => h.mastery?.summary(circle);
    const sameLoop = view => !!loopTarget && view.targetId===loopTarget.id && target===loopTarget;
    function healAmount(effect){
      if(effect==='heal')return 8+(state().sk.magery||0)*.4;
      return effect==='draught'?30:h.bandage();
    }
    function snapshot({catalog=true}={}) {
      sync();
      // Share sight and pursuit only while building this view. Action requests
      // and even the next forced refresh must recheck the live scene.
      const rows=h.entities(),known=new Map();
      function read(entity){
        if(!known.has(entity))known.set(entity,h.facts(entity));
        return known.get(entity);
      }
      target=referenceTarget(rows,read);
      const s=state(),e=target,facts=e&&read(e);
      const pursuer=rows.filter(pursuing).sort(harderFirst)[0]||null;
      // Theft can be available during a conversation with that specific target.
      const paused=h.paused(),picture={target,read,pursuer,paused,swimming:h.swimming?.()};
      const describe=id=>descriptor(id,picture);
      const attack=describe('basic.'+weapon()), eligible=masteryTarget(e);
      const guided=!!e&&attack.targetId===e.id&&!!h.guidedGull?.(e);
      const bank=eligible?offense.banks[attack.sqlCircle]:null;
      const actions=[{...attack,sqlRequired:eligible&&!bank.remaining&&!bank.pending?.outcome,repeating:repeats(attack)}];
      actions.push(describe('recover'),describe('supply'));
      if(e&&weapon()==='swords'&&h.shield?.()&&(s.sk.parrying||0)>=25)actions.push(describe('brace'));
      if(h.hideUnlocked?.())actions.push(describe('hide'));
      if(e&&(!h.backstab(e)||weapon()==='fencing'&&h.hidden?.()))actions.push(describe('backstab'));
      if(h.theftUnlocked?.()||theftTarget&&h.offersTheft?.(theftTarget)){
        const traveler=theftTarget?.kind==='adventurer';
        actions.push({...describe(traveler?'snoop':'steal'),targetName:theftTarget?.name});
      }
      const loadout=s.techniques.equipped.map((id,slot)=>slot===Techniques.hideSlot(s)?describe('hide'):id?describe(id):null);
      const result={version:2,casting:casting?{id:casting.id,total:casting.total,remaining:casting.remaining,targetId:casting.entity?.id||null}:null,active:!!pursuer,locked:!!pursuer||paused,worldPaused:paused,
        target:facts?{...facts,entity:undefined,id:e.id||'target',sqlCircle:targetCircle(e),
          remaining:bank?.remaining,ceiling:enemy(e)?.config.opponent?.ceiling,reason:h.targetReason?.(e)||''}:null,
        sequence:{eligible,remaining:bank?.remaining,assistTier:bank?.assistTier??sequence.assistTier,pending:!!pending,repeating,guided,
          gullRemaining:guided ? sequence.pips : undefined},recovery:LiveCombat.recoveryView(cooldown),healingRecovery:LiveCombat.recoveryView(healing),resources:{hp:s.hp,maxHp:h.maxHp(),mana:s.mana,maxMana:h.maxMana(),stamina:s.stamina,maxStamina:h.maxStamina()},
        actions,loadout,supply:s.techniques.supply};
      if(catalog)result.techniques=Techniques.catalog.map(d=>({...describe(d.id),learned:!!s.techniques.learned[d.id],equipped:s.techniques.equipped.indexOf(d.id),source:d.source}));
      return result;
    }
    function buildAction(view,e){
      const {id}=view;
      const config=e?enemy(e).config:{kind:'recovery',act:'fight',r:h.circle(),diff:h.difficulty(h.circle()),title:'Recovery',foe:{hp:1,max:1,diff:0,swings:0}};
      const settledAim=view.discipline==='archery'&&view.effect==='precision'&&
        e&&h.facts(e)?.moving===false;
      return {...config,ent:e||null,foe:e?{...config.foe,hp:enemy(e).hp,max:enemy(e).max}:config.foe,
        live:true,round:e?enemy(e).queries:0,actionId:id,definition:baseline(id),page:{id,book:view.discipline==='magery'?'spell':'arms',c:view.sqlCircle,rare:!!view.rare},
        verb:view.name,kc:view.sqlCircle,settledAim,utility:view.target==='self'?view.effect:null};
    }
    function automatic(action){
      action.origin='automatic';
      action.queryPower=1;
      resolve(action,null);
      return true;
    }
    function guidedBasic(action) {
      if(h.fight()?.live)h.retire();
      if(sequence.pips>0)return automatic(action);
      repeating=false;
      return openQuestion(action);
    }
    function ordinaryAction(action){
      if(!action.ent||h.stale?.())return false;
      const circle=action.enemyCircle=targetCircle(action.ent);
      const bank=offense.banks[circle];
      if(h.fight()?.live)h.retire();
      if(bank.remaining>0)return automatic(action);
      if(!bank.pending){
        const actorId=String(scope()).replace(/[^A-Za-z0-9_.:@-]/g,'_').slice(0,40);
        bank.pending={circle:LiveCombat.drawCircle(bank,circle,h.random),
          receipt:['combat',actorId,'offense',++offense.serial].join(':')};
      }
      const draw=bank.pending;
      action.decision={kind:'ordinary',required:true,prompt:true,circle:draw.circle,receipt:draw.receipt};
      action.kc=draw.circle;
      // A grade can outlive the target that prompted it. A new explicit
      // commitment in that bank consumes it without grading a second time.
      if(draw.outcome){
        action.origin='automatic';
        action.queryPower=draw.outcome.power;
        action.assistTier=draw.outcome.assistTier;
        resolve(action,draw.outcome);
        return action.committed===true;
      }
      pending=action;
      if(!state().combatSequenceCue)h.sequenceCue?.();
      if(!openQuestion(action)){stopRepeating();return false;}
      return true;
    }
    function repeats(view){
      return repeating&&sameLoop(view);
    }
    function stopRepeating(){
      repeating=false;loopTarget=pending=approaching=null;h.changed();
    }
    function begin(id) {
      sync();
      const view=descriptor(id);
      if(!view?.ready){h.message(view?.reason||'That action is unavailable.');return false;}
      const e=view.effect==='covert'?theftTarget:view.targetId?h.entities().find(e=>e.id===view.targetId):null;
      h.prepareFoley?.(id);
      if(id==='brace'){
        if(!e||h.stale?.())return false;
        state().stamina-=view.stamina;
        shieldBrace={enemy:e,round:e.combat.round,left:1.5};
        braceRecovery=view.recovery;
        h.foley?.('brace');
        h.techniqueCue?.(view);
        h.changed();return true;
      }
      if(id==='hide'){if(h.fight()?.live)h.retire();return !!h.hide();}
      if(view.effect==='covert'){const ok=!!h.steal(e);if(ok)skillUsed();return ok;}
      if(view.target==='enemy'&&e?.kind==='boss'&&!e.combatAuthorized){h.challenge(e);return false;}
      if(h.stale?.()){h.message('A newer save is open. Reload before continuing.');return false;}
      if(view.target==='enemy'&&h.human?.(e)&&!h.humanGate(e,false))return false;
      // Pick the first hostile before binding a question. A later obstruction
      // during the cast can stop this bolt, never redirect paid credit.
      if(id==='magery.lightning-bolt' && routine(e)){
        const facts=h.facts(e);
        if(facts?.position){
          const nearer=firstInLane(e,originOf(facts),facts.position);
          if(nearer){
            if(!selectTarget(nearer))return false;
            return begin(id);
          }
        }
      }
      const action=buildAction(view,e);
      if(basic(view)){
        if(!e||!enemy(e))return false;
        checkSequenceTarget(e);
      }
      if(basic(view)&&h.guidedGull?.(e)){
        guidedSequence=true;
        target=loopTarget=e;
        wasChasing=e.combat?.phase==='chase';
        LiveCombat.bindSequence(sequence,action.kc);
        repeating=true;
        return guidedBasic({...action,guidedGull:true});
      }
      if(offensive(view)&&masteryTarget(e)){
        if(basic(view)){
          target=loopTarget=e;wasChasing=e.combat?.phase==='chase';repeating=true;
        }
        return ordinaryAction(action);
      }
      if(h.fight()?.live)h.retire();
      if(view.target==='self'&&!heals(view))return automatic(action);
      if(['heal','regen','false-footfall'].includes(view.effect))return automatic(action);
      if(view.effect==='bandage'||view.effect==='draught'){
        if(h.stale?.()){h.message('A newer save is open. Reload before healing.');return false;}
        const s=state(),base=healAmount(view.effect);
        s[view.effect==='draught'?'tonics':'bandages']--;
        itemUsed(true);
        const healed=h.heal(base);
        h.healed?.(view.effect,healed);
        const note='Restored '+healed+' health.';
        h.open({...action,st:'after',instant:true,baseHealed:healed,pline:note});
        h.finish(note,[]);h.save();h.changed();return true;
      }
      return openQuestion(action);
    }
    function openQuestion(action){
      const {ent:e,kc:circle,actionId}=action;
      const life=h.life?.(e)||e?.id||'self';
      const key=JSON.stringify([life,circle,actionId,action.round,!!action.guidedGull]);
      const opportunity=currentOpportunity(action);
      if(action.decision && opportunity?.receipt!==action.decision.receipt)return false;
      let question=opportunity ? opportunity.question : preparations.get(key);
      let task=question?.task;
      if(question?.businessId)task=h.restoreTask?.(question.businessId);
      if(!task && !question?.businessId){
        task=h.task(circle,e,action,presented);
        if(!task){h.save();h.message('No question is available at that Circle.');return false;}
        presented.push(task.sql);
        if(presented.length>12)presented.shift();
        question={draft:'',editorState:null,...question};
        if(task.northline)question.businessId=task.id;
        else question.task=task;
        if(opportunity){
          opportunity.question=question;
          if(!opportunity.presented){
            offense.banks[action.enemyCircle].position++;
            opportunity.presented=true;
          }
        } else preparations.set(key,question);
      }
      if(!task){h.message('This question could not be restored.');return false;}
      if(opportunity&&h.save()===false)return false;
      prepared={question,task,opportunity,life};
      const help=opportunity ? opportunity.assistance||question : action.guidedGull ? question : assistance;
      h.open({...action,instant:false,st:'prompt',task,historyPresentation:action.decision?.receipt,historyAttempt:question.historyAttempt,
        retryFeedback:question.retryFeedback,
        assistTier:Math.max(tierOf(help),tierOf(question)),assistState:question.assistState?structuredClone(question.assistState):null,
        hint:help.hint||0,shown:help.shown||0,fixed:help.fixed||0,syntaxError:!!help.fixed,readinessHelp:!!help.readinessHelp,hints:[],editorState:question.editorState,drafts:{[task.sql]:question.draft}});
      h.changed();return true;
    }
    function currentOpportunity(action) {
      return action.decision && offense.banks[action.enemyCircle]?.pending;
    }
    function questionCurrent(f) {
      return f?.st==='prompt'&&questionBound(f);
    }
    function questionBound(f) {
      if(!f?.live||f!==h.fight()||!prepared||owner!==state()||ownerScope!==scope()||
          f.task!==prepared.task||h.stale?.())return false;
      if(f.ent?.dead || (h.life?.(f.ent)||f.ent?.id||'self')!==prepared.life)return false;
      if(f.guidedGull && !h.guidedGull?.(f.ent))return false;
      if(!f.decision)return true;
      const opportunity=currentOpportunity(f);
      return !!opportunity && opportunity===prepared.opportunity && opportunity.receipt===f.decision.receipt &&
        opportunity.question===prepared.question && !opportunity.outcome;
    }
    function rememberQuestion(){
      const f=h.fight();if(!questionCurrent(f))return false;
      const {question,opportunity}=prepared;
      const before={...question};
      const help={hint:f.hint||0,shown:f.shown||0,fixed:f.fixed||0,readinessHelp:!!f.readinessHelp};
      Object.assign(question,help,{
        draft:h.draft(),editorState:f.editorState||null,historyAttempt:f.historyAttempt,
        assistTier:Math.max(tierOf(question),tierOf(f)),
        assistState:f.assistState?structuredClone(f.assistState):null,
      });
      if(opportunity){
        const beforeAssistance=opportunity.assistance;
        opportunity.assistance={...help,assistTier:Math.max(tierOf(beforeAssistance),tierOf(question))};
        if(h.save()===false){
          for(const field of Object.keys(question))if(!Object.hasOwn(before,field))delete question[field];
          Object.assign(question,before);
          if(beforeAssistance)opportunity.assistance=beforeAssistance;
          else delete opportunity.assistance;
          return false;
        }
      }
      else if(!f.guidedGull)assistance={hint:Math.max(assistance.hint,help.hint),shown:Math.max(assistance.shown,help.shown),
        fixed:Math.max(assistance.fixed,help.fixed),readinessHelp:assistance.readinessHelp||help.readinessHelp};
      return true;
    }
    function cancel() {
      const f=h.fight();if(!f?.live||f.busy)return false;
      rememberQuestion();
      if(f.st==='prompt')stopRepeating();
      h.retire();h.resume();h.changed();return true;
    }
    function equip(id,slot){sync();const result=Techniques.equip(state(),id,slot,{weapon:equippedWeapon(),combat:active()||!!h.fight()||h.pausedForLoadout()});if(result.ok){h.save();h.changed();}else h.message(result.reason);return result;}
    function setSupply(kind){sync();if(!['bandage','draught'].includes(kind)||!(state()[kind==='draught'?'tonics':'bandages']>0)||active()||h.fight())return false;state().techniques.supply=kind;h.save();h.changed();return true;}
    function combatOpening(e) {
      if(e?.combat?.phase==='chase'&&e.combat.evasiveOpening>0&&recoveringTarget&&
        weapon()==='magery'&&(state().sk.magery||0)>=50&&
        cooldown.discipline==='magery'&&cooldown.remaining>0)cooldown.remaining=Math.min(.12,cooldown.remaining);
    }
    // In-flight work belongs to one scene, owner, hand and creature life. Only costs
    // and recovery persist. Reloading cannot replay a projectile, heal or second strike.
    function endCast(){
      h.stopCharge?.();h.endCast?.();
    }
    function clearEffects(){
      if(casting)endCast();
      casting=travel=regeneration=null;
      delayed.length=0;
    }
    function inFlight(e) {
      return !![casting,travel,...delayed].some(event=>event && (!e || event.entity===e));
    }
    const life=e=>h.life?.(e)||e?.id;
    const sameLife=event=>event.entity && event.entity.combat===event.es && event.es.hp>0 &&
      !event.entity.dead && !claimReason(event.entity) && !event.es.returning && event.es.phase!=='return' &&
      h.entities().includes(event.entity) && life(event.entity)===event.life;
    const originOf=facts=>facts?.player||h.position?.()||[0,0];
    const xyz=point=>({x:point[0],y:point[1]});
    function cue(phase,context) {
      if(!h.visual)return;
      const {origin,aim,def,flight}=context;
      const center=def.id==='magery.force-wave'?origin:aim;
      h.visual(phase,xyz(origin),xyz(center),{...def,travel:flight||0,weapon:h.weapon(),
        cast:phase==='cast'?context.total:def.cast,secondary:!!context.secondary,
        tick:!!context.tick,retrieval:!!context.retrieval});
    }
    function interruption(message) {
      endCast();
      casting=travel=null;
      stopRepeating();
      h.message(message);h.save();
    }
    const clear=(a,b)=>h.line?.(a,b)??true;
    const routine=e=>!!e && e.kind==='mon' && !h.human?.(e) && !e.rankedOpponent && !e.tutorial &&
      e.combat?.config?.opponent?.hostile!==false && !e.deepBoss && !e.pilgrimageOpponent && !e.npcHunter && !e.pilgrimageSpectator &&
      !e.combat?.config?.boss && !e.combat?.config?.opponent?.trial && !e.combat?.config?.opponent?.special &&
      (!e.combat?.config?.opponent?.combat || e.combat.config.opponent.combat.danger==='routine');
    function nearby(subject) {
      const out=[];
      for(const entity of h.entities()){
        if(subject===entity||entity.kind!=='mon'||entity.dead||claimReason(entity)||entity.tutorial||h.human?.(entity))continue;
        const facts=h.facts(entity);
        if(!facts?.position || !facts.lineOfFire || facts.returning || facts.distance>LiveCombat.RULES.trackRange) continue;
        if(!enemy(entity)?.hp || !routine(entity) || h.targetReason?.(entity) || h.actionReason?.({target:'enemy'},entity))continue;
        out.push({entity,id:entity.id,point:facts.position,facts});
      }
      return out;
    }
    function firstInLane(e,origin,aim) {
      let contact=null,closest=LiveCombat.aim(origin,aim,aim).distance;
      for(const {entity,point} of nearby(e)){
        const trace=LiveCombat.aim(origin,aim,point);
        if(trace.along>0 && trace.across<=.48 && trace.distance<closest){
          closest=trace.distance;contact=entity;
        }
      }
      return contact;
    }
    function blocked(context,atImpact=false) {
      const {def:d,entity:e,origin,aim}=context;
      if(h.stale?.() || state().hp<=0 || h.swimming?.() || (d.target==='self' && h.actionReason?.(d,e)) || h.scene?.()!==context.scene)return true;
      if(d.equipment && (d.equipment!==equippedWeapon() || context.hand!==h.weapon()?.id || context.shield!==state().eq?.shield))return true;
      if(d.target!=='enemy')return false;
      if(!sameLife(context)||h.targetReason?.(e)||h.actionReason?.(d,e))return true;
      if(h.human?.(e)&&!h.humanEffectAllowed(e,context.humanSource))return true;
      const facts=h.facts(e);
      if(!facts?.lineOfFire || facts.returning || facts.distance>d.range+.001 || d.range<=1.5 && !facts.melee)return true;
      if(!facts.position)return false;
      if(!clear(origin,facts.position))return true;
      if(d.shape==='lane'){
        const trace=LiveCombat.aim(origin,aim,facts.position);
        if(trace.along<=0 || trace.across>.48)return true;
        if(d.id==='magery.lightning-bolt' && firstInLane(e,origin,aim))return true;
      }
      return atImpact && d.id==='magery.meteor' && Math.hypot(aim[0]-facts.position[0],aim[1]-facts.position[1])>.71;
    }
    function dispatch(context) {
      if(blocked(context))return interruption('The target is no longer in reach.');
      const {entity:e,def:d}=context;
      const facts=e&&h.facts(e);
      if(d.shape!=='lane' && d.shape!=='field' && facts?.position && d.target==='enemy')context.aim=facts.position;
      const missile=d.target==='enemy' && (d.effect==='hurl' || d.discipline==='archery' ||
        d.discipline==='magery' && d.range>1.5 && !['cone','field','ring'].includes(d.shape));
      context.flight=d.id==='magery.meteor'?.6:!missile||!facts?.position?0:
        d.discipline==='archery'?Math.min(.18,Math.max(.06,facts.distance/32)):Math.max(.08,facts.distance/14);
      cue('strike',context);
      if(d.effect==='hurl')h.foley?.(d.id+':throw',{fallback:'swing'});
      else if(d.id==='magery.meteor')h.foley?.(d.id+':fall',{duration:context.flight});
      else if(d.effect==='lunge'&&!facts.melee)h.foley?.('swing',{rate:.82});
      if(context.flight) {
        travel={...context,total:context.flight,remaining:context.flight};
      }else if(d.effect==='lunge' && h.move && !facts.melee){
        travel={...context,motion:'close',total:.4,remaining:.4};
      }else context.hit(context);
    }
    function activeStep(dt,moving) {
      const s=state();
      if(s.hp<=0 || h.stale?.()){clearEffects();return;}
      const event=casting||travel;
      if(event){
        const winding=casting===event;
        if(winding && moving)return interruption('Movement interrupted '+event.def.name+'.');
        event.remaining=Math.max(0,event.remaining-dt);
        if(event.motion) {
          if(moving || blocked(event) || !h.move(event.entity,'close',dt*8))return interruption('Your approach was blocked.');
          if(h.facts(event.entity)?.melee)event.remaining=0;
        }
        if(event.remaining<=.00001){
          if(winding){endCast();casting=null;dispatch(event);}
          else{
            travel=null;
            if(blocked(event,true)||event.motion&&!h.facts(event.entity)?.melee)return interruption(event.def.name+' missed.');
            event.hit(event);
          }
        }
      }
    }
    const packet=(e,d,f,quality)=>({entity:e,def:d,es:e.combat,life:life(e),scene:h.scene?.(),
      source:{skill:d.discipline==='theft'?'fencing':d.discipline,quality,assistTier:f.attackAssistTier,
        humanSource:f.humanSource,scaled:true}});
    function enqueue(event,key,total,count,spacing,point=null,radius=0) {
      if(!(total>0) || !count || !event.es.hp)return;
      // A replacement dose erases its predecessor. Integer apportionment conserves the exact roll.
      if(key==='poison' || key==='hew') {
        const i=delayed.findIndex(v=>v.entity===event.entity&&v.key===key);
        if(i>=0)delayed.splice(i,1);
      }
      delayed.push({...event,key,total:Math.round(total),count,spacing,point,radius,t:spacing,n:0});
    }
    function stepPackets(dt) {
      if(regeneration){
        regeneration.t-=dt;
        while(regeneration && regeneration.t<=0) {
          h.heal(4);
          regeneration.t+=1;
          if(--regeneration.n===0)regeneration=null;
          h.changed();h.save();
        }
      }
      for(let i=delayed.length-1;i>=0;i--){
        const row=delayed[i];
        if(!row)continue; // Resolving a kill can clear the remaining encounter.
        const e=row.entity,es=row.es;
        const facts=sameLife(row) && h.facts(e);
        if(!facts?.lineOfFire || row.scene!==h.scene?.() || facts.returning ||
          row.point && Math.hypot(facts.position[0]-row.point[0],facts.position[1]-row.point[1])>row.radius ||
          h.targetReason?.(e) || h.actionReason?.(row.def,e)){
          delayed.splice(i,1);continue;
        }
        row.t-=dt;
        while(row.t<=.00001 && row.n<row.count && es.hp>0 && delayed[i]===row) {
          const before=Math.round(row.total*row.n/row.count);
          row.t+=row.spacing;row.n++;
          const amount=Math.round(row.total*row.n/row.count)-before;
          if(amount){
            cue('impact',{origin:originOf(facts),aim:facts.position||originOf(facts),def:row.def,
              tick:true,retrieval:row.key==='retrieval',secondary:!['barrage','blizzard','aftershock','retrieval'].includes(row.key)});
            const clip=row.key==='retrieval'?row.def.id+':pull':row.key==='aftershock'?row.def.id+':echo':
              row.key==='barrage'?row.def.id:row.def.id==='magery.blizzard'?row.def.id:'tick';
            damageOverTime(e,es,amount,row.source,clip);
          }
        }
        if(delayed[i]===row&&(row.n===row.count||es.hp<=0))delayed.splice(i,1);
      }
    }
    function react(e,d,amount) {
      if(!(amount>0))return 0;
      const {key,factor}=LiveCombat.reaction(e,d.element);
      if(factor===1)return amount;
      const log=state().combatReactions ||= {};
      (log[key] ||= {})[d.element]={name:e.name||e.combat.config.title,factor};
      const net=Math.round(amount*factor);
      // Resolve absorption before any damage credit, trigger, kill check or combat feedback.
      const hp=e.combat.hp;
      if(net<0)e.combat.hp=Math.min(e.combat.max,hp-net);
      const change=net-amount;
      const suffix=net<0?' · healed '+(e.combat.hp-hp):' · '+(change>0?'+':'')+change;
      h.message(d.name+' · '+amount+' '+d.element+suffix);
      return Math.max(0,net);
    }
    // Resolve one ring at the caster. Only the original target takes damage or
    // grants credit. Move the outer foes first so they can clear a shared lane.
    function repel({origin,def}) {
      const rows=nearby(null).filter(row=>row.facts.distance<=def.radius && clear(origin,row.point));
      rows.sort((a,b)=>b.facts.distance-a.facts.distance);
      for(const {entity:e} of rows){
        const es=e.combat;
        if(!LiveCombat.interrupt(es,.75))continue;
        h.engage(e);
        es.rootTime=Math.max(es.rootTime||0,.75);
        h.pin?.(e);h.push(e,3,true);
      }
    }
    function secondary(context,f,q,quality) {
      const {entity:e,origin,aim,def:d}=context;
      if(d.id==='magery.force-wave')return repel(context);
      if(!d.radius || !routine(e) || ['aftershock','lane'].includes(d.effect))return;
      const selected=LiveCombat.splash(d,origin,aim,nearby(e).filter(row=>
        d.range>1.5||row.facts.melee),clear);
      selected.forEach(({entity,point},i)=>{
        if(!entity.combat?.hp || entity.dead || h.stale?.())return;
        const es=entity.combat;
        // Each secondary is its own defense and accuracy check, without a second
        // SQL roll, relic, mana return, weapon proc or spend.
        const power = d.id==='magery.chain-lightning'?(i===0?.65:.40):
          d.id==='magery.meteor'?.65:d.shape==='ring'?.5:d.shape==='lane'?.6:d.effect==='zone'?d.power:.55;
        const strike=h.attack({...d,power},entity,q,{...es.config,secondary:true,attackAssistTier:f.attackAssistTier});
        const amount=react(entity,d,strike.damage),next=packet(entity,d,f,quality);
        h.engage(entity);
        if(!amount)return;
        if(d.effect==='zone')return dose(next,amount,aim);
        if(d.id==='maces.earthshock'){es.slow=.30;es.slowTime=2;}
        cue('impact',{origin,aim:point,def:d,secondary:true});
        damageOverTime(entity,es,amount,next.source,d.id==='magery.chain-lightning'?d.id+':jump':null,i);
      });
    }
    function dose(event,amount,aim) {
      const cold=event.def.id==='magery.blizzard';
      if(cold){event.es.slow=.2;event.es.slowTime=3;}
      enqueue(event,cold?'blizzard':'poison',cold?amount*3:amount,cold?3:4,1,aim,event.def.radius);
    }
    function extras(context,f,q,quality,amount) {
      const {entity:e,es,def:d,aim}=context;
      const next=packet(e,d,f,quality);
      if(d.effect==='poison')enqueue(next,'poison',amount*4,4,1);
      if(d.effect==='zone')dose(next,amount,aim);
      if(d.effect==='barrage')enqueue(next,'barrage',amount*2,2,.18);
      if(d.id==='axes.hew')enqueue(next,'hew',amount*.45/d.power,3,1);
      if(d.effect==='aftershock')enqueue(next,'aftershock',amount*.65/d.power,1,.8,aim,.5);
      if(d.effect==='hurl' && es.hp>0) {
        const seconds=d.id==='fencing.impale'?.8:1.2;
        if(routine(e) && LiveCombat.interrupt(es,seconds)){es.rootTime=seconds;h.pin?.(e);}
        // The original item stays in its slot. Failure never leaves a world copy.
        const pull=()=>damageOverTime(e,es,amount*.5,next.source,d.id+':pull');
        if(h.facts(e)?.melee)enqueue(next,'retrieval',amount*.5,1,.12);
        else if(h.move)travel={...context,motion:'retrieve',total:seconds,remaining:seconds,hit:()=>{
          const facts=h.facts(e);
          cue('impact',{...context,origin:originOf(facts),aim:facts.position||aim,retrieval:true});pull();
        }};
      }
      if(d.effect==='root' && routine(e) && !(es.controlImmune>0)){
        es.rootTime=1;es.controlImmune=LiveCombat.RULES.controlImmunity;h.pin?.(e);
      }
      if(d.id==='axes.overrun' || d.id==='maces.earthshock'){
        es.slow=d.id==='axes.overrun'?.25:.30;es.slowTime=2;
      }
      if(d.effect==='cut-and-run')h.move?.(e,'away',2);
      if(d.effect==='pull'&&routine(e))h.push(e,-1);
      if(d.effect==='drain')h.heal(Math.min(12,Math.round(amount*.25)));
    }
    function tick(dt,moving,swimSeconds=0,closing=false) {
      sync();if(h.paused())return;
      for(const key of ['technique','skill','item','recover','swap'])LiveCombat.advanceRecovery(offense[key],dt,false);
      LiveCombat.advanceRecovery(cooldown,dt,moving && !(closing && ['swords','fencing','axes','maces','theft'].includes(cooldown.discipline)));
      LiveCombat.advanceRecovery(healing,dt,moving);
      braceRecovery=Math.max(0,braceRecovery-dt);
      if(shieldBrace&&(swimSeconds>0||(shieldBrace.left-=dt)<=0))shieldBrace=null;
      if(defensePractice!==0&&!active())defensePractice=0;
      if(protection){protection.left-=dt;if(protection.left<=0)protection=null;}
      const s=state();
      if((casting||travel||delayed.length||regeneration) && (s.hp<=0 || h.stale?.()))clearEffects();
      if(delayed.length||regeneration)stepPackets(dt);
      if(casting||travel)activeStep(dt,moving);
      if(s.hp<=0 || owner!==state() || h.paused())return;
      const drySeconds=dt-Math.min(dt,Math.max(0,swimSeconds));
      if(drySeconds>0 && s.mana<h.maxMana()){
        const regen=(.6+.02*(s.sk.meditation||0))*(1-.98*Techniques.burden(s));
        s.mana=Math.min(h.maxMana(),s.mana+drySeconds*regen);
      }
      if(drySeconds>0)s.stamina=Math.min(h.maxStamina(),s.stamina+drySeconds*LiveCombat.RULES.staminaRecovery);
      if(swimSeconds>0){
        if(h.hidden?.())h.reveal();
        if(repeating)stopRepeating();
      }
      if(loopTarget&&(s.hp<=0||loopTarget.dead||!h.facts(loopTarget)||
          loopTarget.combat?.phase==='return'||wasChasing&&loopTarget.combat?.phase==='idle')){
        endSequence();h.changed();return;
      }
      if(approaching){
        if(h.approaching && !h.approaching(approaching.id))stopRepeating();
        return;
      }
      if(!repeating||pending||!loopTarget||!LiveCombat.recoveryView(cooldown).ready||h.stale?.())return;
      const view=descriptor('basic.'+weapon());
      if(!view.ready||!sameLoop(view)){stopRepeating();return;}
      if(guidedSequence&&sequence.pips>0&&h.guidedGull?.(loopTarget))
        guidedBasic({...buildAction(view,loopTarget),guidedGull:true});
      else if(!guidedSequence&&masteryTarget(loopTarget))ordinaryAction(buildAction(view,loopTarget));
      else stopRepeating();
    }
    function resolve(f,res) {
      const s=state(),d=f.definition,e=f.ent;
      if(f.committed||owner!==s||scope()!==ownerScope||h.stale?.())return;
      const auto=f.origin==='automatic';
      const bank=offense.banks[f.enemyCircle];
      const assistTier=f.shown?3:Math.max(tierOf(f),f.hint?1:0);
      if(bank&&!auto){
        if(h.fight()!==f||!prepared||prepared.opportunity!==bank.pending||bank.pending?.outcome)return;
        const eligibility=commitEligibility();
        if(!res?.ok&&assistTier<3&&!bank.pending.retried){
          const help={hint:f.hint||0,shown:0,fixed:f.fixed||0,readinessHelp:!!f.readinessHelp,assistTier};
          bank.pending.assistance=help;
          const feedback=f.comparison?.counts||f.comparison?.error||'Check your previous answer.';
          Object.assign(bank.pending.question,help,{draft:f.submission??h.draft(),editorState:f.editorState||null,
            historyAttempt:f.historyAttempt,assistState:f.assistState?structuredClone(f.assistState):null,
            retryFeedback:'Final attempt · '+feedback});
        }
        bank.pending.outcome={ok:!!res?.ok,power:f.queryPower||0,quality:res?.quality||0,assistTier};
        if(!eligibility.ok){
          stopRepeating();h.retire();h.save();h.message(eligibility.reason);return;
        }
      }
      if(h.swimming?.()){f.st='prompt';f.busy=false;h.message(swimmingReason);return;}
      if(d.target==='enemy'&&claimReason(e)){f.round--;f.st='prompt';h.message(claimReason(e));return;}
      const independent=!!res?.ok&&!f.retryFeedback&&!assistTier&&!f.hint&&!f.shown&&!f.fixed&&!f.readinessHelp&&!f.syntaxError&&!f.task?.newTeaching;
      const es=e&&enemy(e),q=bank&&res?.ok?1:f.queryPower||0,gains=[];
      const supportPower=q;
      const gradeQuality=res?.quality??0;
      const quality=auto?1:basic(d)&&assistTier?gradeQuality:f.shown?0:gradeQuality*(f.hint?.6:1);
      const mana=manaFor(d,e);
      if(s.stamina<(d.stamina||0)||s.mana<mana&&!(s.prepared>0&&d.discipline==='magery')){f.round--;f.st='prompt';h.message('The action is no longer affordable.');return;}
      if(d.target==='enemy'&&h.human?.(e)&&!h.humanGate(e,true,f)){
        f.busy=false;
        h.retire();
        return;
      }
      f.committed=true;
      const lightlyEquipped=d.target==='enemy'&&Techniques.burden(s)<=.22;
      if(e&&d.target==='enemy')h.offenseCommitted?.(e,d,f);
      f.countercast=countercast(d,e);
      if(f.countercast>0)e.combat.evasiveOpening=0;
      if(f.guidedGull){
        if(auto)f.sequenceReview=reviews.get('guided');
        else reviews.set('guided',f.sqlReview);
        if(!auto&&(independent||res?.ok&&assistTier))LiveCombat.fillSequence(sequence,assistTier);
        f.attackAssistTier=auto?tierOf(sequence):assistTier;
        LiveCombat.commitBasic(sequence);
        rememberSequence();
        repeating=sequence.pips>0;
      }else if(bank){
        if(f.decision){
          if(res?.ok&&assistTier<3){
            const refill=masterySummary(f.enemyCircle)?.allowance;
            bank.remaining=[5,10,15,60,120].includes(refill)?refill:5;
          }else{
            // Spend exactly this action. An active basic attack stays bound to
            // its target. A manual technique never starts a loop here.
            bank.remaining=1;
          }
          bank.source=f.decision.receipt;
          bank.assistTier=assistTier;
          reviews.set(f.enemyCircle,f.sqlReview);
          if(!res?.ok&&assistTier<3&&!bank.pending.retried){
            bank.pending.retried=true;
            delete bank.pending.outcome;
          }else delete bank.pending;
        }else f.sequenceReview=reviews.get(f.enemyCircle);
        f.attackAssistTier=bank.assistTier;
        f.sourceReceipt=bank.source;
        if(--bank.remaining===0){bank.assistTier=0;delete bank.source;}
        pending=null;
      }
      f.attackAssistTier ??= assistTier;
      if(learned(d))offense.technique=LiveCombat.recovery(d.shared,'support');
      f.manaSpent=0;
      if(d.discipline==='magery'&&s.prepared>0&&(f.scroll||s.mana<mana)){s.prepared--;f.scroll=false;}
      else{s.mana-=mana;f.manaSpent=mana;}
      if(f.manaSpent>0)h.manaCommitted?.(f.manaSpent);
      s.stamina-=d.stamina||0;
      if(es&&!auto)es.queries++;
      if(es&&d.target==='enemy'&&basic(d)&&loopTarget===e)wasChasing=true;
      if(es?.config.opponent?.trial&&d.target==='enemy')es.trialDiscipline=d.discipline==='theft'?'fencing':d.discipline;
      if(heals(d)&&!supply(d))startHealingRecovery();
      if(d.effect==='recover')utilityCommitted(3);
      else if(supply(d))itemUsed(true);
      else {
        // Save the whole commitment now. A reload or cancellation cannot skip a windup.
        const windup=d.cast?Techniques.windup(s,d):0;
        cooldown=offense.recovery=LiveCombat.recovery(d.recovery-(q>0&&f.countercast>0?.4:0),d.discipline,s.attr.dex);
        cooldown.total+=windup;cooldown.remaining+=windup;
        recoveringTarget=d.discipline==='magery'&&d.target==='enemy'?e:null;
      }
      resetQuestions();f.busy=true;
      const skill=d.discipline==='support'?(d.effect==='recover'?'meditation':'healing'):
        d.discipline==='theft'?'fencing':d.discipline;
      const facts=e&&h.facts(e), origin=originOf(facts);
      const aim=d.target==='self'?origin:facts?.position||origin;
      const context={id:d.id,entity:e,def:d,es,scene:h.scene?.(),life:life(e),origin,aim,hand:h.weapon()?.id,shield:s.eq?.shield,humanSource:f.humanSource,hit:impact};
      if(e&&d.target==='enemy'&&d.effect!=='false-footfall'){
        if(d.id==='backstab')f.freshAmbush=h.ambush?.(e) && routine(e);
        h.engage(e);h.reveal();
      }else if(d.discipline==='magery' || d.effect==='recover')h.reveal();
      if(q>0 && d.cast>0){
        const duration=Techniques.windup(s,d);
        casting={...context,total:duration,remaining:duration};
        h.stopForCast?.();cue('cast',casting);
        h.foley?.(d.id+':cast',{charge:true,duration,fallback:'basic.magery:cast'});
      }else if(q>0 && d.target==='enemy') dispatch(context);
      else impact(context);
      if(casting||travel){
        if(!auto){f.origin='automatic';h.retire();}
        h.save();h.changed();
      }

      function impact(delivery) {
        let note=q>0?'The action succeeds.':'The query gives no useful effect.';
        defensePractice=quality;f.strikes=[];
        if(q>0&&d.target==='self'&&d.discipline!=='support'){
          cue('impact',delivery);h.techniqueCue?.(d);
          if(d.effect!=='quiet-step'&&d.effect!=='blink')h.foley?.(d.id,{fallback:'brace'});
        }
        if(d.effect==='bandage'||d.effect==='draught'){
          const base=healAmount(d.effect);
          s[d.effect==='draught'?'tonics':'bandages']--;
          const amount=h.heal(Math.round(base*supportPower));
          h.healed?.(d.effect,amount);
          note='Restored '+amount+' health.';
        }else if(d.effect==='recover'){
          if(q>0){
            const beforeMana=s.mana, beforeStamina=s.stamina;
            h.recover();
            s.mana=Math.min(h.maxMana(),beforeMana+Math.round((s.mana-beforeMana)*supportPower));
            s.stamina=Math.min(h.maxStamina(),beforeStamina+Math.round((s.stamina-beforeStamina)*supportPower));
            const manaGain=s.mana-beforeMana, staminaGain=s.stamina-beforeStamina;
            if(manaGain>0||staminaGain>0){
              h.practice(skill,f.diff,quality,gains);
              h.recovered?.(manaGain,staminaGain);
            }
            note=`Recovered ${Math.round(manaGain*10)/10} mana and ${Math.round(staminaGain*10)/10} stamina.`;
          }
        }else if(d.effect==='quiet-step'){
          const extended=h.quietStep?.();
          if(extended)h.foley?.(d.id);
          note=extended?'Two extra quiet steps.':'You are no longer hidden.';
        }else if(d.effect==='false-footfall'){
          const distracted=h.distract?.(e);
          if(distracted)h.foley?.(d.id);
          note=distracted?'Distracted for a moment.':'The enemy is alert.';
        }else if(d.effect==='blink'){
          const moved=h.move?.(null,'forward',2);
          if(moved)h.foley?.(d.id);
          note=moved?'Blinked forward.':'No clear ground.';
        }else if(d.effect==='regen'){
          regeneration={n:5,t:1};note='Restoring 4 health each second for five seconds.';
        }else if(d.effect==='heal'){
          const amount=q>0?h.heal(Math.round(healAmount(d.effect)*supportPower)):0;
          if(amount>0)h.practice('magery',f.diff,quality,gains);
          h.healed?.(d.effect,amount);
          note=amount?'Restored '+amount+' health.':note;
        }else if(d.target==='self'){
          if(q>0){
            const shieldTiming=d.id==='swords.iron-guard'&&h.shield?.()&&es?.windup>0&&
              es.config.opponent?.combat?.danger==='routine'&&!(es.chargedAttack?.magic??es.profile.magic);
            const strength=Math.min(.7,.25+(d.power||10)*.01+(d.effect==='ward'?(s.sk.inscription||0)*.002:0));
            const guard=d.id==='maces.set-guard';
            protection={left:guard?2:5,physical:strength*q,magic:(d.effect==='ward'?strength:guard?0:.15)*q,
              riposte:d.effect==='riposte'?(d.power||10)/20*q:0,skill,quality,counterId:d.id,
              assistTier:f.attackAssistTier,practice:quality,ward:d.effect==='ward',
              bracedFor:shieldTiming?e:null,braceRound:es?.round,brace:shieldTiming?.2*q:0};
            const shieldRelic=es && h.relic?.(e,'u_w7','defense');
            if(shieldRelic)es.relicMagic=shieldRelic.magicDamageMultiplier;
            note=shieldTiming?'Your shield is braced for the coming blow.':'Protection lasts up to '+protection.left+' seconds.';
          }
        }else if(d.effect==='pocket-sand'){
          if(q>0)h.foley?.(d.id);
          if(q>0 && routine(e) && es.windup>0 && !es.profile.ranged && LiveCombat.interrupt(es,1.1))note='The enemy lost its windup.';
        }else if(es&&q>0){
          const facts=h.facts(e);
          f.stopThrust=d.id==='fencing.stop-thrust'&&!!es.config.opponent?.combat&&es.windup>0;
          f.aimedShot=!!f.settledAim&&!!es.config.opponent?.combat&&facts?.distance>=3.25&&!facts.moving;
          const strike=h.attack(d,e,q,f);
          const amount=react(e,d,strike.damage);
          if(amount>0 || d.id==='magery.force-wave'){
            if(d.shape!=='field')delivery.aim=facts?.position||delivery.aim;
            cue('impact',delivery);
            // Blizzard follows the three damage pulses, not the placement marker.
            if(!strike.guardHeld&&d.id!=='magery.blizzard'){
              if(d.id==='swords.cleave'||d.id==='axes.split')h.foley?.(d.id+':swipe',{gain:.48,rate:1.4});
              const fallback=d.discipline==='magery'?'basic.magery':d.discipline==='archery'?'basic.archery':'hit';
              h.foley?.(d.id,{fallback});
            }
          }
          const guard=e.pilgrimageOpponent && es.guard && !['pierce','expose'].includes(d.effect) && d.discipline!=='magery';
          const defended=guard?Math.round(amount*.62):amount;
          const landed=d.effect==='zone'?0:Math.min(es.hp,h.humanProtection?.(e,defended,d,true)??defended);
          f.strikes=strike.hits||[];
          h.credit?.(f,skill,quality,es.hp,landed,gains);

          if(landed>0 && es.hp===es.max && !es.damageByAssist?.some(Boolean)){
            es.cleanOpening=lightlyEquipped && Techniques.burden(s)<=.22 && !f.attackAssistTier &&
              !f.hint && !f.shown && q>=1 && landed>=es.max*.5 && (f.freshAmbush || d.discipline==='magery');
          }
          LiveCombat.recordDamage(es,landed,f.attackAssistTier);
          es.hp-=landed;f.foe.hp=es.hp;
          if(d.effect!=='zone' && !(amount===0 && strike.damage>0))h.present(e,d,landed,strike.guardHeld);
          if(landed>0 || d.effect==='zone' && amount>0)extras(delivery,f,q,quality,landed||amount);
          secondary(delivery,f,q,quality);
          if(landed>0){
            if(f.countercast>0&&f.manaSpent>0&&quality===1&&!f.attackAssistTier&&!es.counterRecoveryUsed){
              es.counterRecoveryUsed=true;
              const before=s.mana;
              s.mana=Math.min(h.maxMana(),s.mana+(f.countercast>=.75?5:3));
              f.counterMana=s.mana-before;
              if(f.counterMana>0)h.counterRecovered?.(f.counterMana);
            }
            if(d.discipline==='magery'){
              const spell=h.relic?.(e,'u_w6','spell',{independence:independent&&!auto,cost:f.manaSpent,power:landed});
              if(spell)s.mana=Math.min(h.maxMana(),s.mana+spell.mana);
            }
            if(d.effect==='slow'){
              const bonus=h.relic?.(e,'u_w2','slow');
              es.slow=(d.id==='maces.low-blow'?.40:LiveCombat.RULES.maxSlow)*q;
              es.slowTime=(['maces.low-blow','theft.hooked-blade'].includes(d.id)?3:4)*q+(bonus?.durationMs || 0)/1000;
            }
            if(d.effect==='bleed' && d.id!=='axes.hew'){es.bleed=Math.max(1,Math.round(3*q));es.bleedTime=4*q;es.bleedSource={skill:d.discipline,quality,assistTier:f.attackAssistTier,humanSource:f.humanSource};}
            if((d.effect==='disrupt'||(d.effect==='interrupt'||d.id==='maces.battering-ram'||f.stopThrust) &&
               es.windup>0 && routine(e) && (d.id!=='magery.gust'||es.profile.magic))&&LiveCombat.interrupt(es,f.stopThrust?.65:d.rare?1.8:1.1)){
              const bonus=h.relic?.(e,'u_w1','interrupt');
              if(bonus)s.stamina=Math.min(h.maxStamina(),s.stamina+bonus.stamina);
            }
            if(d.effect==='push' && d.id!=='magery.force-wave' && routine(e))h.push(e,1);
            if(d.effect==='expose'){es.exposed=4*q;es.physicalExposure=d.id==='maces.crack';}
            if(d.effect==='siphon'&&es.profile.magic){const restored=Math.min(h.maxMana()-s.mana,Math.round(10*q));s.mana+=restored;note=`Restored ${restored} mana.`;}
          }
          const siphonNote=landed>0&&d.effect==='siphon'&&es.profile.magic?' '+note:'';
          note=landed>0?`${d.name} dealt ${landed} damage.`+siphonNote:'The attack missed.';
          if(d.effect==='zone'&&amount>0)note='The marked ground is dangerous.';
          if(!amount&&strike.damage>0)note='The target resisted '+d.name+'.';
          if(landed>0&&f.countercast>0)note+=' Countercast.'+(f.counterMana>0?' Restored '+f.counterMana+' mana.':'');

          if(res?.ok&&q===1&&strike.guardLimited&&es.hp>0){
            f.guardFeedback=true;
            const exit=e.rankedOpponent?'You can concede the bout.':'Move away to retreat.';
            note=strike.guardHeld?`Your attack couldn't break the guard. ${exit}`:
              `Your skill is low for this guard. You dealt ${landed} damage. ${exit}`;
          }
        }
        if(es && independent && !auto && q>0 && !basic(d) && d.kc===8 &&
            h.relic?.(e,'p-exp-offhand','technique',{independence:true,circle:d.kc})?.protection)es.relicGuard=4;
        h.settled(e);
        f.pline=note;f.chips='';f.busy=false;f.st='after';
        if(es&&d.target==='enemy'&&es.hp<=0){
          finishTarget(e);
          return h.victory(res,gains,f);
        }
        if(f.origin==='automatic')h.automaticResult?.(f,note,gains);
        else h.finish(note,gains);
        h.save();h.changed();
      }
    }
    function finishTarget(e){
      if(loopTarget!==e)return;
      if(guidedSequence&&sequence.pips&&h.guidedGull?.(e))return stopRepeating();
      endSequence();
    }
    function hit(e,es,release) {
      if(h.paused()||state().hp<=0||e.npcHunter||e.pilgrimageSpectator)return;
      const s=state(),p=es.profile,magic=release?.attack.magic??p.magic;
      const intent=BattleRules.intent({role:es.config.drole,boss:!!es.config.boss,magic,circle:es.config.r},release?.round??es.round-1);
      if(intent.swings===0){h.changed();return;}
      const skill=s.sk[weapon()]||0;
      const accuracy=p.ranked?BattleRules.rankAccuracy(p.ranked.rank,skill,es.config.opponent.dangerCircle,intent.accuracy):
        BattleRules.enemyHit(skill,es.config.diff,intent.accuracy);
      const brace=!magic&&protection?.bracedFor===e&&protection.braceRound===(release?.round??es.round-1)?protection.brace:0;
      const round=release?.round??es.round-1;
      const shielded=shieldBrace?.enemy===e&&shieldBrace.round===round&&h.shield?.()&&!h.swimming?.();
      const evasive=es.evasionWard>0&&!h.swimming?.();
      const regular=protection?(magic?protection.magic:Math.min(.8,protection.physical+brace)):0;
      const shieldFactor=shielded?(magic?.65:.45):1;
      const blocked=Math.min(.8,1-(1-regular)*shieldFactor*(evasive?.35:1));
      const defense=protection;
      const damage=h.enemyDamage(e,es,accuracy,blocked,intent,defense?.practice||defensePractice,release);defensePractice=0;
      if(shielded)shieldBrace=null;
      if(evasive&&damage>0)es.evasionWard=0;
      if(defense)defense.practice=0;
      if(brace){defense.bracedFor=null;defense.brace=0;}
      if(damage>0 && (casting||travel?.motion))interruption('A hit interrupted your action.');
      if(damage>0&&defense){
        if(!magic || defense.magic>0)protection=null;
        if(defense.riposte&&s.hp>0){
          const counter=Math.max(1,Math.round(damage*.6*defense.riposte));
          defense.riposte=0;
          if(!h.swimming?.())damageOverTime(e,es,counter,defense);
        }
        if(defense.ward){
          defense.ward=false;
          h.defensivePractice?.(e,'inscription',defense.quality);
        }
      }
      h.changed();if(s.hp<=0){clearEffects();endSequence();h.defeat(e,es);}
    }
    function damageOverTime(e,es,amount,source,clip,index=0){
      if(h.human?.(e)&&!h.humanEffectAllowed(e,source?.humanSource))return;
      const before=es.hp;
      amount=Math.round(amount*(source?.scaled?1:LiveCombat.assistDamage(source?.assistTier)));
      const adjusted=h.effectDamage?.(es,source,amount)??amount;
      const landed=Math.min(before,h.humanProtection?.(e,adjusted,{discipline:source?.skill})??adjusted);
      if(!landed)return;
      const gains=[];
      h.credit?.({...es.config,ent:e},source?.skill,source?.quality,before,landed,gains,false);
      LiveCombat.recordDamage(es,landed,source?.assistTier);
      es.hp-=landed;
      // Secondary victims share the primary impact. Only real follow-ups get another voice.
      if(clip)h.foley?.(clip,{gain:clip==='tick' ? .63 : .81,delay:clip.endsWith(':jump') ? .064*(index+1) : 0});
      if(source?.counterId)h.foley?.('basic.fencing',{gain:.88});
      h.present(e,{id:source?.counterId,discipline:source?.skill||'swords'},landed);
      h.settled(e);
      if(es.hp<=0&&source&&h.effectVictory){
        finishTarget(e);
        h.effectVictory(e,es,gains,source);
      }
      else h.save();
    }
    function bleed(e,amount){if(e?.npcHunter)return;const es=enemy(e);if(es?.hp>0)damageOverTime(e,es,amount,es.bleedSource);}
    function reset(e){
      if(e===loopTarget)endSequence();
      // A home reset preserves the object and life identifier. Clear its packets
      // before restoring health so late effects cannot open a second fight.
      if(casting?.entity===e){endCast();casting=null;}
      if(travel?.entity===e)travel=null;
      for(let i=delayed.length-1;i>=0;i--)if(delayed[i].entity===e)delayed.splice(i,1);
      if(e.combat)Object.assign(e.combat,LiveCombat.enemy(e.combat.profile),{
        phase:e.combat.phase,queries:0,hp:e.combat.max,trialDiscipline:null,damageByAssist:null,
        distracted:0,distraction:null,rootTime:0
      });
      h.settled(e);
    }
    function commitEligibility(){
      const f=h.fight(),d=f?.definition,s=state();if(!f?.live||!d)return {ok:false,reason:'No live action is prepared.'};

      let reason=matchingBasic(d)?'':'Equip the matching weapon.';const facts=f.ent&&h.facts(f.ent);
      if(!reason&&h.stale?.())reason='A newer save is open. Reload before continuing.';
      if(!reason&&h.swimming?.())reason=swimmingReason;
      if(!reason&&f.decision&&!questionBound(f))reason='This attack is no longer prepared.';
      if(!reason&&learned(d)&&!LiveCombat.recoveryView(offense.technique).ready)reason='Techniques are recovering.';
      if(!reason&&!timer(d).ready)reason='Recovering.';
      if(!reason&&f.committed)reason='This action already settled.';
      if(!reason)reason=h.actionReason?.(d,f.ent)||'';
      if(!reason&&f.ent)reason=h.targetReason?.(f.ent)||'';
      if(!reason&&f.guidedGull&&!h.guidedGull?.(f.ent))reason='This gull is no longer part of the hunt.';
      if(!reason&&d.target==='enemy')reason=claimReason(f.ent);
      if(!reason&&d.target==='enemy'&&(!facts||f.ent.dead||f.ent.combat?.hp<=0))reason='The target is no longer available.';
      if(!reason&&f.ent&&(f.decision||f.guidedGull)&&d.target==='enemy'&&targetCircle(f.ent)!==(f.enemyCircle??f.kc))
        reason='The target’s Circle has changed.';
      if(!reason&&f.decision&&(!masteryTarget(f.ent)||f.ent!==target))
        reason='This target no longer qualifies for this SQL check.';
      if(!reason&&d.target==='enemy'&&facts.returning)reason='This creature is returning to its territory.';
      if(!reason&&d.target==='enemy'&&(!facts.lineOfFire||facts.distance>d.range||d.range<=1.5&&!facts.melee))reason='The target is out of reach or behind an obstacle.';
      if(!reason&&learned(d)&&d.id!=='backstab')reason=Techniques.eligibility(s,d.id,{weapon:equippedWeapon()}).reason;
      if(!reason&&d.id==='backstab')reason=h.backstab(f.ent)||'';
      if(!reason&&heals(d)&&(!LiveCombat.recoveryView(healing).ready||d.effect!=='drain'&&s.hp>=h.maxHp()))
        reason=s.hp>=h.maxHp()?'Health is already full.':'Healing supplies and Mend are recovering.';
      if(!reason&&s.stamina<(d.stamina||0))reason='Not enough stamina for that action.';
      if(!reason&&s.mana<manaFor(d,f.ent)&&!(s.prepared>0&&d.discipline==='magery'))reason='Not enough mana for that action.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&!(s[d.effect==='draught'?'tonics':'bandages']>0))reason='That supply is no longer available.';
      return {ok:!reason,reason};
    }
    function utilityCommitted(seconds=2){sync();if(seconds===3)offense.recover=LiveCombat.recovery(seconds,'support');else skillUsed(seconds);}
    function request(id) {
      sync();
      const view=descriptor(id), enemy=target, character=owner;
      if(view&&basic(view)&&repeats(view)){stopRepeating();return true;}
      if(!view?.canApproach||!h.approach)return begin(id);
      if(basic(view)){
        loopTarget=approaching=enemy;repeating=true;
      }
      const accepted=h.approach(enemy,view.range,()=>{
        if(owner!==character||state()!==character||target!==enemy||basic(view)&&approaching!==enemy)return 'cancel';
        const action=descriptor(id);
        if(action?.targetId!==enemy.id)return 'cancel';
        return action.ready?'ready':action.canApproach?'approach':'cancel';
      },()=>{
        if(basic(view)&&approaching!==enemy)return false;
        approaching=null;
        return begin(id);
      },{quiet:id==='backstab'});
      if(!accepted&&basic(view))stopRepeating();
      return accepted;
    }
    return {snapshot,canSwap,swapped,swapLeft,itemLeft,itemUsed,skillLeft,skillUsed,inFlight,targetEntity:()=>owner===state()?target:null,begin,request,cancel,questionCurrent,rememberQuestion,stopRepeating,equip,setSupply,selectTarget,selectContact,contactEntity:()=>owner===state()?theftTarget:null,contactIs:e=>owner===state()&&theftTarget===e,selected:e=>owner===state()&&target===e,prepare,enemy,tick,combatOpening,resolve,hit,bleed,reset,resetBout,active,descriptor,utilityCommitted,commitEligibility};
  }
  return {create,claimReason,offensive};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CombatController;
