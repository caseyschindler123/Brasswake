/* Gameplay adapter: presentation consumes snapshots; all mutations revalidate here. */
const CombatController = (() => {
  const claimReason=e=>e?.pilgrimageSpectator?'These fighters are in an exhibition.':e?.npcHunter?'An adventurer is already fighting this creature.':'';
  function create(h) {
    const swimmingReason = 'Reach solid ground before fighting.';
    let owner=null,ownerScope=null,target=null,theftTarget=null,cooldown=LiveCombat.recovery(),protection=null,prepared=null,serial=0,defensePractice=0;
    let recoveringTarget=null,shieldBrace=null,braceRecovery=0;
    let sequenceReview=null;
    let healing=LiveCombat.recovery(),sequence=LiveCombat.basicSequence(),repeating=false,loopTarget=null,wasChasing=false,armed=false,pending=null,guidedSequence=false;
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
      if(owner&&owner===state()&&ownerScope===scope())delete owner.assistedAttackSequence;
      sequenceReview=null;
      sequence=LiveCombat.basicSequence();
      setSelecting(false);
      repeating=wasChasing=guidedSequence=false;
      loopTarget=pending=null;
    }
    const presented=[];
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
      if(owner!==actor || (ownerScope!=null && ownerScope!==nextScope)){
        endSequence();owner=actor;presented.length=0;target=null;theftTarget=null;
        cooldown=LiveCombat.recovery();healing=actor.healingRecovery||LiveCombat.recovery();
        recoveringTarget=shieldBrace=null;braceRecovery=0;
        protection=null;defensePractice=0;resetQuestions();Techniques.normalize(actor);
      } else if(!actor.techniques)Techniques.normalize(actor);
      ownerScope=nextScope;
    };
    const pursuing=e=>!e.dead&&!e.npcHunter&&!e.pilgrimageSpectator&&e.combat?.phase==='chase'&&e.combat.hp>0;
    const active=()=>h.entities().some(pursuing);
    const weapon=()=>h.weapon()?.w||'swords', equippedWeapon=()=>h.weapon()?.w||null;
    const matchingBasic=d=>!d.id.startsWith('basic.')||weapon()===d.discipline;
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
      endSequence();resetQuestions();
      target=null;theftTarget=null;cooldown=LiveCombat.recovery();healing=state().healingRecovery||LiveCombat.recovery();protection=null;defensePractice=0;
      recoveringTarget=shieldBrace=null;braceRecovery=0;
      if(e){delete e.combatConfig;delete e.combat;}
    }
    function checkSequenceTarget(e){
      const guided=!!h.guidedGull?.(e);
      const circle=targetCircle(e);
      const compatible=guided||masteryTarget(e);
      if(sequence.circle!==null && (circle!==sequence.circle||guidedSequence!==guided||!compatible))endSequence();
      if(!sequence.pips&&state().assistedAttackSequence){
        if(compatible)restoreSequence(circle,guided);
        if(sequence.pips)guidedSequence=guided;
        else delete state().assistedAttackSequence;
      }
    }
    function selectTarget(value,automatic=false) {
      sync();const e=typeof value==='string'?h.entities().find(e=>e.id===value):value;
      if(armed||!e||e.pilgrimageSpectator||!h.facts(e)||e.dead)return false;
      if(!automatic)theftTarget=e;
      if(claimReason(e)){if(!automatic)h.message(claimReason(e));return false;}
      if(automatic&&(loopTarget||validTarget(target)))return true;
      if(h.fight()?.live&&h.fight().st==='prompt')return false;
      if(!enemy(e))return false;
      if(!automatic)checkSequenceTarget(e);
      if(!automatic&&loopTarget&&loopTarget!==e){
        repeating=false;pending=null;
        loopTarget=e;wasChasing=e.combat?.phase==='chase';
      }
      target=e;h.changed();return true;
    }
    function selectContact(e){sync();if(armed||e?.pilgrimageSpectator)return;theftTarget=e;target=null;repeating=false;pending=null;h.changed();}
    const baseline=id=>{
      if(id==='recover')return {id,name:'Recover',discipline:'support',target:'self',effect:'recover',power:1,mana:0,stamina:0,sqlOffset:0,range:0,recovery:3};
      if(id==='supply'||id==='drink'){
        const effect=id==='drink'?'draught':state().techniques.supply;
        return {id,name:effect==='draught'?'Draught':'Bandage',discipline:'support',target:'self',effect,mana:0,stamina:0,sqlOffset:0,range:0,recovery:2.8};
      }
      if(id==='backstab')return {id,name:'Backstab',discipline:'fencing',target:'enemy',effect:'backstab',power:1,mana:0,stamina:8,sqlOffset:0,range:1.35,recovery:3};
      if(id==='steal')return {id,name:theftTarget?.kind==='adventurer'?'Snoop':'Steal',discipline:'stealing',target:'enemy',effect:'covert',mana:0,stamina:0,sqlOffset:0,range:1.35,recovery:2};
      if(id==='hide')return {id,name:h.hidden?.()?'Reveal':'Hide',discipline:'support',target:'self',effect:'hide',mana:0,stamina:0,sqlOffset:0,range:0,recovery:2};
      if(id==='brace')return {id,name:'Brace Shield',discipline:'support',target:'self',effect:'brace',mana:0,stamina:8,sqlOffset:0,range:0,recovery:3.5};
      return id?.startsWith('basic.')?Techniques.basic(id.slice(6)):Techniques.get(id);
    };
    function validTarget(e,read){
      const facts=e&&!e.npcHunter&&!e.pilgrimageSpectator&&(read?read(e):h.facts(e));
      return !!facts&&facts.distance<=LiveCombat.RULES.trackRange&&!e.dead&&enemy(e).hp>0;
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
    const heals = d => ['bandage','draught','heal'].includes(d.effect);
    function startHealingRecovery(){
      healing=LiveCombat.recovery(LiveCombat.HEALING_RECOVERY,'support');
      state().healingRecovery=healing;
    }
    function descriptor(id,picture) {
      const d=baseline(id);if(!d)return null;
      const s=state(),support=d.target==='self'&&id!=='brace';
      const e=id==='steal'?theftTarget:support?
        (picture?picture.pursuer:h.entities().filter(pursuing).sort(harderFirst)[0]||null):
        (picture?picture.target:referenceTarget());
      const facts=e&&(id==='steal'&&h.theftFacts?h.theftFacts(e):picture?picture.read(e):h.facts(e));
      const baseCircle=e?(id==='steal'?e.r:targetCircle(e)):h.circle(), circle=baseCircle===0?0:baseCircle+d.sqlOffset, mana=manaFor(d,e);
      let reason='';
      if(!matchingBasic(d))reason='Equip the matching weapon.';
      else if(Techniques.get(id)?.source){
        if(!s.techniques.equipped.includes(id))reason='Equip this technique in the Technique Book.';
        else {const check=Techniques.eligibility(s,id,{weapon:equippedWeapon()});if(!check.ok)reason=check.reason;}
      }
      if(!reason&&(picture?picture.swimming:h.swimming?.()))reason=swimmingReason;
      if(!reason&&(picture&&id!=='steal'?picture.paused:h.paused(id==='steal'?e:null)))reason='Finish or leave the current activity.';
      if(!reason)reason=h.actionReason?.(d,e)||'';
      if(!reason&&d.target==='enemy'&&!facts)reason='Choose a target.';
      if(!reason&&e&&id==='steal')reason=claimReason(e);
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
      if(!reason&&d.effect==='heal'&&s.hp>=h.maxHp())reason='Health is already full.';
      if(!reason&&id==='recover'&&s.mana>=h.maxMana()&&s.stamina>=h.maxStamina())reason='Mana and stamina are already full.';
      if(!reason&&id==='drink'&&active()&&s.techniques.supply!=='draught')reason='Prepare a draught after reaching safety.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&(s.hp>=h.maxHp()||!(s[d.effect==='draught'?'tonics':'bandages']>0)))reason=s.hp>=h.maxHp()?'Health is already full.':'You have none of that supply.';
      if(!reason&&id==='backstab'){const why=h.backstab(e);if(why)reason=why;}
      if(!reason&&id==='steal')reason=h.covert?.(e)||'';
      if(!reason&&id==='hide')reason=h.hideReason?.()||'';
      if(!reason&&id==='brace'){
        const es=e?.combat;
        if(weapon()!=='swords'||!h.shield?.()||(s.sk.parrying||0)<25)reason='Equip a sword and shield and reach Parrying 25.';
        else if(!facts?.visible||es?.config.opponent?.trial||!(es?.windup>0)||
          ['mark','cone'].includes(es.chargedAttack?.type))reason='Brace during a visible direct attack.';
      }
      const recovery=LiveCombat.recoveryView(id==='brace'?{total:d.recovery,remaining:braceRecovery}:heals(d)?healing:cooldown);
      const canApproach=recovery.ready&&(quietApproach||
        !reason&&!!positionReason&&id.startsWith('basic.')&&e?.kind!=='boss'&&e===target);
      reason=reason||positionReason;
      return {...d,icon:d.discipline==='magery'?'scroll_spell':d.discipline==='archery'?'bow':d.discipline==='support'?'healing':'sword',sqlCircle:id==='hide'?h.circle():circle,mana,countercast:countercast(d,e)>0,eligible:!reason,ready:!reason&&(recovery.ready||id==='hide'&&h.hidden?.()),canApproach,reason:reason||(!recovery.ready?'Recovering.':''),remaining:recovery.remaining,targetId:e?.id||null,recoveryFraction:recovery.fraction};
    }
    function masteryTarget(e) {
      if(!h.mastery||h.mastery.available?.()===false||!e||e.rankedOpponent||e.tutorial||e.deepBoss||e.kind!=='mon'||h.guided?.(e)||h.guidedGull?.(e))return false;
      const config=enemy(e)?.config;
      if(!config||config.boss||config.opponent?.trial)return false;
      const circle=targetCircle(e);
      return Number.isInteger(circle)&&circle>=0&&circle<=8;
    }
    const masterySummary = circle => h.mastery?.summary(circle);
    const sameLoop = view => !!loopTarget && view.targetId===loopTarget.id && view.sqlCircle===sequence.circle;
    function sqlControlFor(view){
      const eligible=masteryTarget(target)&&view.targetId===target.id;
      const required=eligible&&sameLoop(view)&&pending?.actionId===view.id&&pending.decision.required;
      const potentialBonus=eligible?masterySummary(view.sqlCircle)?.bonusPercent||0:0;
      const autoBoost=state().autoBoost===true;
      const canArm=eligible&&(autoBoost||potentialBonus>0&&(view.eligible||view.canApproach));
      return {eligible,pending:required,potentialBonus,canArm,autoBoost};
    }
    function assistedTheftBlocked(){
      const assisted=help=>help?.hint||help?.shown||help?.fixed||tierOf(help);
      return assisted(assistance)||Object.values(state().combatDecisions?.pending||{}).some(opportunity=>assisted(opportunity.assistance));
    }
    function healAmount(effect){
      if(effect==='heal')return 8+(state().sk.magery||0)*.4;
      return effect==='draught'?30:h.bandage();
    }
    // Price a boost with the same rounding and ceilings used at settlement.
    function improvesSupport(view,percent){
      const s=state(),factor=1+percent/100;
      const improves=(base,room)=>Math.min(room,Math.round(base*factor))>Math.min(room,Math.round(base));
      if(heals(view))return improves(healAmount(view.effect),h.maxHp()-s.hp);
      if(view.id==='recover'&&h.recoveryPreview){
        const next=h.recoveryPreview();
        return improves(next.mana-s.mana,h.maxMana()-s.mana)||improves(next.stamina-s.stamina,h.maxStamina()-s.stamina);
      }
      return true;
    }
    function supportBonus(view,selected){
      if(!view?.ready||!h.mastery||h.mastery.available?.()===false||
          !(heals(view)||['recover','steal','hide'].includes(view.id))||
          view.id==='hide'&&h.hidden?.()||view.id==='steal'&&assistedTheftBlocked())return 0;
      const e=view.id==='steal'?theftTarget:selected;
      if(h.guided?.(e)||e?.rankedOpponent||e?.tutorial||e?.deepBoss||
          e&&e.kind!=='adventurer'&&e.kind!=='rival'&&!masteryTarget(e))return 0;
      const circle=view.id==='steal'?(h.theftCircle?.(e)??view.sqlCircle):view.sqlCircle;
      if(!Number.isInteger(circle)||circle<0||circle>8)return 0;
      const percent=masterySummary(circle)?.bonusPercent||0;
      const bonus=percent>0?(h.supportBonus?.(view,e,percent)??percent):0;
      return bonus>0&&improvesSupport(view,bonus)?bonus:0;
    }
    // Choosing an action never spends a queued attack or its unresolved SQL draw.
    function setSelecting(value){
      if(armed===value)return;
      armed=value;
      h.selecting?.(value);
    }
    // One persisted draw per unresolved kind, shared across targets. Prompts are bound to a target life.
    function decisionFor(action, {voluntaryOnly=false, armed:useArm=false}={}){
      const kind=action.actionId==='recover'?'recover':'basic';
      const actor=state(), ledger=actor.combatDecisions ||= {serial:0, pending:{}};
      const opportunity=ledger.pending[kind] ||= {serial:++ledger.serial, decisions:{}, questions:{}};
      const ownerId=(h.scope?.()||actor.uid||'actor').replace(/[^A-Za-z0-9_.:@-]/g,'_').slice(0,40);
      const drawReceipt=['combat',ownerId,kind,opportunity.serial].join(':');
      const life=h.life?.(action.ent)||action.ent?.id||'self';
      const key=[life,action.kc,action.actionId,voluntaryOnly?'boost':'opening'].join('|');
      const decisions=opportunity.decisions;
      if(!Object.hasOwn(decisions,key)){
        decisions[key]=h.mastery.policy({circle:action.kc,receipt:drawReceipt+':'+Object.keys(decisions).length,
          kind:'ordinary',component:kind==='basic'?'damage':null,voluntaryOnly}, masterySummary(action.kc),
          {armed:useArm,roll:()=>h.mastery.actionRoll(drawReceipt)});
        h.save();
      }
      action.decisionKey=key;
      return decisions[key];
    }
    function settleDecision(action){
      if(action.decision)delete state().combatDecisions.pending[action.actionId==='recover'?'recover':'basic'];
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
      const attack=describe('basic.'+weapon()),sql=sqlControlFor(attack);
      const guided=!!e&&attack.targetId===e.id&&!!h.guidedGull?.(e);
      const carries=attack.sqlCircle===sequence.circle&&(guidedSequence?guided:sql.eligible);
      const earned=carries&&sequence.pips>0&&sequence.bonusPercent>0;
      const canBoostAttack=sql.canArm;
      const boostPreview=armed&&canBoostAttack;
      const bonusPercent=boostPreview?sql.potentialBonus:earned?sequence.bonusPercent:0;
      const actions=[{...attack,bonusPercent,boostChoice:boostPreview,autoBoost:sql.eligible&&sql.autoBoost,
        sqlRequired:sql.pending, repeating:repeats(attack),
        pipCount:carries?sequence.pips:0, pipBoost:earned}];
      actions.push(describe('recover'),describe('supply'));
      if(e&&weapon()==='swords'&&h.shield?.()&&(s.sk.parrying||0)>=25)actions.push(describe('brace'));
      if(h.hideUnlocked?.())actions.push(describe('hide'));
      if(e&&(!h.backstab(e)||weapon()==='fencing'&&h.hidden?.()))actions.push(describe('backstab'));
      if(h.theftUnlocked?.()||theftTarget&&h.offersTheft?.(theftTarget))actions.push({...describe('steal'),targetName:theftTarget?.name});
      const loadout=s.techniques.equipped.map((id,slot)=>slot===Techniques.hideSlot(s)?describe('hide'):id?describe(id):null);
      let support=false;
      if(!guided&&!paused&&(armed||!canBoostAttack)){
        for(const action of [...actions.slice(1).filter(a=>a.id!=='hide'),...loadout]){
          const percent=supportBonus(action,e);
          if(!percent)continue;
          support=true;
          if(!armed)break;
          Object.assign(action,{boostChoice:true,bonusPercent:percent});
        }
      }
      sql.sqlEnabled=armed||!paused&&(support||canBoostAttack);
      if(!sql.sqlEnabled){
        if(paused)sql.boostBlock='paused';
        else if(h.guided?.(e)||guided)sql.boostBlock='guided';
        else if(!e)sql.boostBlock='target';
        else if(!sql.eligible)sql.boostBlock='authored';
        else if(!sql.potentialBonus)sql.boostBlock='mastery';
        else sql.boostBlock='attack';
      }
      const result={version:1,active:!!pursuer,locked:armed||!!pursuer||paused,worldPaused:armed||paused,
        target:facts?{...facts,entity:undefined,id:e.id||'target',sqlCircle:targetCircle(e),
          ceiling:enemy(e)?.config.opponent?.ceiling,reason:h.targetReason?.(e)||''}:null,
        sequence:{...sequence,...sql,repeating,armed,guided},recovery:LiveCombat.recoveryView(cooldown),healingRecovery:LiveCombat.recoveryView(healing),resources:{hp:s.hp,maxHp:h.maxHp(),mana:s.mana,maxMana:h.maxMana(),stamina:s.stamina,maxStamina:h.maxStamina()},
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
    function ordinaryBasic(action,view){
      if(!action.ent||h.stale?.())return false;
      action.ordinaryBasic=true;
      const hasPips=sameLoop(view)&&sequence.pips>0;
      if(!hasPips){
        // Persist the ordinary draw even if Auto Boost later changes. A skipped
        // check can become optional, but a required check always keeps its draft.
        action.decision=decisionFor(action);
        if(!action.decision.prompt&&state().autoBoost===true&&masterySummary(action.kc)?.bonusPercent>0)
          action.decision=decisionFor(action,{voluntaryOnly:true,armed:true});
      }
      if(h.fight()?.live)h.retire();
      if(action.decision?.prompt){
        action.boostedBasic=action.decision.reason==='voluntary';
        pending=action;
        if(!state().combatSequenceCue)h.sequenceCue?.();
        if(!openQuestion(action)){stopRepeating();return false;}
        return true;
      }
      pending=null;
      if(!hasPips){
        sequenceReview=null;
        // Switching Auto Boost off after looking at a hint cannot erase it.
        const help=currentOpportunity(action)?.assistance;
        action.assistTier=help?.shown?3:tierOf(help);
      }
      if(!state().combatSequenceCue)h.sequenceCue?.();
      return automatic(action);
    }
    function toggleSQL(){
      sync();
      if(armed){setSelecting(false);h.changed();return true;}
      if(h.paused()||h.stale?.()||!snapshot({catalog:false}).sequence.sqlEnabled)return false;
      setSelecting(true);h.changed();return true;
    }
    function repeats(view){
      return repeating&&!pending&&sameLoop(view);
    }
    function stopRepeating(){
      repeating=false;h.changed();
    }
    function begin(id) {
      sync();
      const view=descriptor(id);
      let boost=0;
      if(armed){
        if(h.paused()||h.stale?.())return false;
        const menu=snapshot({catalog:false});
        const choice=[...menu.actions,...menu.loadout].find(a=>a?.id===id&&a.boostChoice);
        if(!choice){h.message('Choose a highlighted action or tap SQL again to cancel.');return false;}
        if(basic(choice)){
          const actor=state(),before=actor.autoBoost;
          actor.autoBoost=before!==true;
          if(h.save()===false){
            if(before===undefined)delete actor.autoBoost;
            else actor.autoBoost=before;
            return false;
          }
          setSelecting(false);h.changed();return true;
        }
        boost=choice.bonusPercent;
        setSelecting(false);
      }
      if(!view?.ready){h.message(view?.reason||'That action is unavailable.');return false;}
      const e=id==='steal'?theftTarget:view.targetId?h.entities().find(e=>e.id===view.targetId):null;
      if(id==='brace'){
        if(!e||h.stale?.())return false;
        state().stamina-=view.stamina;
        shieldBrace={enemy:e,round:e.combat.round,left:1.5};
        braceRecovery=view.recovery;
        h.changed();return true;
      }
      if(id==='hide'){if(h.fight()?.live)h.retire();return !!h.hide(boost);}
      if(id==='steal'){
        if(assistedTheftBlocked()){
          h.message('Finish this prepared action before switching to theft.');
          return false;
        }
        return !!h.steal(e,boost);
      }
      if(view.target==='enemy'&&e?.kind==='boss'&&!e.combatAuthorized){h.challenge(e);return false;}
      if(h.stale?.()){h.message('A newer save is open. Reload before continuing.');return false;}
      if(view.target==='enemy'&&h.human?.(e)&&!h.humanGate(e,false))return false;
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
      if(basic(view)&&masteryTarget(e)){
        if(target!==e)target=e;
        loopTarget=e;wasChasing=e.combat?.phase==='chase';
        LiveCombat.bindSequence(sequence,action.kc);
        repeating=true;
        return ordinaryBasic(action,view);
      }
      if(h.fight()?.live)h.retire();
      if(boost)action.supportBoost=boost;
      if(id==='recover' && h.mastery && h.mastery.available?.()!==false && !h.guided?.(e) && (!e||masteryTarget(e))){
        action.decision=decisionFor(action);
        if(!action.decision.prompt){
          if(!boost)return automatic(action);
          action.optionalSupport=true;
        }
      }
      if(view.effect==='bandage'||view.effect==='draught'){
        if(boost){action.optionalSupport=true;return openQuestion(action);}
        if(h.stale?.()){h.message('A newer save is open. Reload before healing.');return false;}
        const s=state(),base=healAmount(view.effect);
        s[view.effect==='draught'?'tonics':'bandages']--;
        startHealingRecovery();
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
      if(action.decision && opportunity?.decisions?.[action.decisionKey]!==action.decision)return false;
      let question=opportunity ? opportunity.questions?.[action.decisionKey] : preparations.get(key);
      if(!question){
        const task=h.task(circle,e,action,presented);
        if(!task){h.message('No question is available at that Circle.');return false;}
        presented.push(task.sql);
        if(presented.length>12)presented.shift();
        question={task,draft:'',editorState:null};
        if(opportunity){
          (opportunity.questions ||= {})[action.decisionKey]=question;
          h.save();
        } else preparations.set(key,question);
      }
      prepared={question,opportunity,life};
      const help=opportunity ? opportunity.assistance||{} : action.guidedGull ? question : assistance;
      h.open({...action,instant:false,st:'prompt',task:question.task,historyPresentation:action.decision?.receipt,historyAttempt:question.historyAttempt,
        assistTier:Math.max(tierOf(help),tierOf(question)),assistState:question.assistState?structuredClone(question.assistState):null,
        hint:help.hint||0,shown:help.shown||0,fixed:help.fixed||0,syntaxError:!!help.fixed,readinessHelp:!!help.readinessHelp,hints:[],editorState:question.editorState,drafts:{[question.task.sql]:question.draft}});
      h.changed();return true;
    }
    function currentOpportunity(action) {
      return action.decision && state().combatDecisions?.pending?.[action.actionId==='recover'?'recover':'basic'];
    }
    function questionCurrent(f) {
      return f?.st==='prompt'&&questionBound(f);
    }
    function questionBound(f) {
      if(!f?.live||f!==h.fight()||!prepared||owner!==state()||ownerScope!==scope()||
          f.task!==prepared.question.task||h.stale?.())return false;
      if(f.ent?.dead || (h.life?.(f.ent)||f.ent?.id||'self')!==prepared.life)return false;
      if(f.guidedGull && !h.guidedGull?.(f.ent))return false;
      if(!f.decision)return true;
      const opportunity=currentOpportunity(f);
      return !!opportunity && opportunity===prepared.opportunity &&
        opportunity.decisions?.[f.decisionKey]===f.decision && opportunity.questions?.[f.decisionKey]===prepared.question;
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
      if(f.st==='prompt'&&f.definition&&basic(f.definition))repeating=false;
      h.retire();h.resume();h.changed();return true;
    }
    function equip(id,slot){sync();const result=Techniques.equip(state(),id,slot,{weapon:equippedWeapon(),combat:active()||!!h.fight()||h.pausedForLoadout()});if(result.ok){h.save();h.changed();}else h.message(result.reason);return result;}
    function setSupply(kind){sync();if(!['bandage','draught'].includes(kind)||!(state()[kind==='draught'?'tonics':'bandages']>0)||active()||h.fight())return false;state().techniques.supply=kind;h.save();h.changed();return true;}
    function combatOpening(e) {
      if(e?.combat?.phase==='chase'&&e.combat.evasiveOpening>0&&recoveringTarget&&
        weapon()==='magery'&&(state().sk.magery||0)>=50&&
        cooldown.discipline==='magery'&&cooldown.remaining>0)cooldown.remaining=Math.min(.12,cooldown.remaining);
    }
    function tick(dt,moving,swimSeconds=0,closing=false) {
      sync();if(armed||h.paused())return;
      LiveCombat.advanceRecovery(cooldown,dt,moving && !(closing && ['swords','fencing','macing'].includes(cooldown.discipline)));
      LiveCombat.advanceRecovery(healing,dt,moving);
      braceRecovery=Math.max(0,braceRecovery-dt);
      if(shieldBrace&&(swimSeconds>0||(shieldBrace.left-=dt)<=0))shieldBrace=null;
      if(!active())defensePractice=0;
      if(protection){protection.left-=dt;if(protection.left<=0)protection=null;}
      const s=state();
      const drySeconds=dt-Math.min(dt,Math.max(0,swimSeconds));
      if(drySeconds>0)s.stamina=Math.min(h.maxStamina(),s.stamina+drySeconds*LiveCombat.RULES.staminaRecovery);
      if(swimSeconds>0){
        if(h.hidden?.())h.reveal();
        if(repeating)stopRepeating();
      }
      if(loopTarget&&(s.hp<=0||loopTarget.dead||!h.facts(loopTarget)||
          loopTarget.combat?.phase==='return'||wasChasing&&loopTarget.combat?.phase==='idle')){
        endSequence();h.changed();return;
      }
      if(!repeating||pending||!loopTarget||!LiveCombat.recoveryView(cooldown).ready||h.stale?.())return;
      const view=descriptor('basic.'+weapon());
      if(!view.ready||!sameLoop(view))return;
      if(guidedSequence&&sequence.pips>0&&h.guidedGull?.(loopTarget))
        guidedBasic({...buildAction(view,loopTarget),guidedGull:true});
      else if(!guidedSequence&&masteryTarget(loopTarget))ordinaryBasic(buildAction(view,loopTarget),view);
    }
    function resolve(f,res) {
      const s=state(),d=f.definition,e=f.ent;
      if(f.committed)return;
      if(h.swimming?.()){
        f.st='prompt';f.busy=false;h.message(swimmingReason);return;
      }
      if((f.ordinaryBasic&&f.origin!=='automatic')||f.supportBoost){
        if(h.fight()!==f)return;
        const eligibility=commitEligibility();
        if(!eligibility.ok){
          f.round--;f.st='prompt';h.message(eligibility.reason);return;
        }
      }
      if(d.target==='enemy'&&claimReason(e)){f.round--;f.st='prompt';h.message(claimReason(e));return;}
      const auto=f.origin==='automatic';
      const assistTier=f.ordinaryBasic&&f.shown?3:tierOf(f);
      const independent=!!res?.ok&&!assistTier&&!f.hint&&!f.shown&&!f.fixed&&!f.readinessHelp&&!f.syntaxError&&!f.task?.newTeaching;
      // Optional SQL only risks the bonus. A graded required miss still uses
      // the actual result power. Keep the grade for learning and review.
      const normal=f.optionalSupport||f.ordinaryBasic&&(f.boostedBasic||res?.ok);
      const es=e&&enemy(e),q=normal?1:f.queryPower||0,gains=[];
      const supportPower=q*(1+(independent?f.supportBoost||0:0)/100);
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
      f.countercast=countercast(d,e);
      if(f.countercast>0)e.combat.evasiveOpening=0;
      if(basic(d)){
        // Keep the settled answer available on the last automatic hit, even
        // after the fifth pip is consumed. Never save it in the next question.
        if(auto && sequence.pips)f.sequenceReview=sequenceReview;
        if(!auto)sequenceReview=res?.ok && (independent||assistTier||f.ordinaryBasic) && f.sqlReview?.task===f.task ? f.sqlReview : null;
      }
      if(f.guidedGull){
        if(!auto&&(independent||res?.ok&&assistTier))LiveCombat.fillSequence(sequence,0,assistTier);
        f.attackAssistTier=auto?tierOf(sequence):assistTier;
        LiveCombat.commitBasic(sequence);
        rememberSequence();
        repeating=sequence.pips>0;
      }else if(f.ordinaryBasic){
        // Every opening pays for one strike now, including optional Boost.
        // A reveal or miss ends repetition at this strike.
        if(f.decision){
          if((auto||res?.ok)&&assistTier<3)
            LiveCombat.fillSequence(sequence,independent?f.decision.bonusPercent:0,assistTier);
          else repeating=false;
        }
        f.attackAssistTier=f.decision?assistTier:tierOf(sequence);
        f.damageBonusPct=LiveCombat.commitBasic(sequence);
        rememberSequence();
        pending=null;
      }
      f.attackAssistTier ??= assistTier;
      settleDecision(f);
      f.manaSpent=0;
      if(d.discipline==='magery'&&s.prepared>0&&(f.scroll||s.mana<mana)){s.prepared--;f.scroll=false;}
      else{s.mana-=mana;f.manaSpent=mana;}
      if(f.manaSpent>0)h.manaCommitted?.(f.manaSpent);
      s.stamina-=d.stamina||0;
      if(es&&!auto)es.queries++;
      if(es&&d.target==='enemy'&&basic(d)&&loopTarget===e)wasChasing=true;
      if(es?.config.opponent?.trial&&d.target==='enemy')es.trialDiscipline=d.discipline;
      if(heals(d))startHealingRecovery();
      else {
        const recovery=d.effect==='burst'&&q>0?Techniques.basic(d.discipline).recovery:d.recovery;
        cooldown=LiveCombat.recovery(recovery-(q>0&&f.countercast>0?.4:0),d.discipline,s.attr.dex);
        recoveringTarget=d.discipline==='magery'&&d.target==='enemy'?e:null;
      }
      resetQuestions();f.busy=true;
      const skill=d.discipline==='support'?(d.effect==='recover'?'meditation':'healing'):d.discipline;
      let note=q>0?'The action succeeds.':'The query gives no useful effect.';
      if(e&&d.target==='enemy'){h.engage(e);h.reveal();}
      defensePractice=quality;f.strikes=[];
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
            if(!auto)h.recovered?.(manaGain,staminaGain);
          }
          note=`Recovered ${Math.round(manaGain*10)/10} mana and ${Math.round(staminaGain*10)/10} stamina.`;
        }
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
          protection={left:5,physical:strength*q,magic:(d.effect==='ward'?strength:.15)*q,
            riposte:d.effect==='riposte'?(d.power||10)/20*q:0,skill,quality,
            assistTier:f.attackAssistTier,practice:quality,ward:d.effect==='ward',
            bracedFor:shieldTiming?e:null,braceRound:es?.round,brace:shieldTiming?.2*q:0};
          const shieldRelic=es && h.relic?.(e,'u_w7','defense');
          if(shieldRelic)es.relicMagic=shieldRelic.magicDamageMultiplier;
          note=shieldTiming?'Your shield is braced for the coming blow.':'Protection holds for five seconds of active combat.';
        }
      }else if(es&&q>0){
        const facts=h.facts(e);
        f.stopThrust=d.id==='fencing.stop-thrust'&&!!es.config.opponent?.combat&&es.windup>0;
        f.aimedShot=!!f.settledAim&&!!es.config.opponent?.combat&&facts?.distance>=3.25&&!facts.moving;
        const strike=h.attack(d,e,q,f);
        const guard=e.pilgrimageOpponent && es.guard && !d.piercing && d.discipline!=='magery';
        const landed=Math.min(es.hp,guard?Math.round(strike.damage*.62):strike.damage);
        f.strikes=strike.hits||[];
        h.credit?.(f,d.discipline,quality,es.hp,landed,gains);
        f.bonusDamage=strike.bonusDamage>0?landed-Math.min(es.hp,strike.damage-strike.bonusDamage):0;
        LiveCombat.recordDamage(es,landed,f.attackAssistTier);
        es.hp-=landed;f.foe.hp=es.hp;h.present(e,d,landed,strike.guardHeld,f.damageBonusPct);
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
            es.slow=LiveCombat.RULES.maxSlow*q;
            es.slowTime=4*q+(bonus?.durationMs || 0)/1000;
          }
          if(d.effect==='bleed'){es.bleed=Math.max(1,Math.round(3*q));es.bleedTime=4*q;es.bleedSource={skill:d.discipline,quality,assistTier:f.attackAssistTier,humanSource:f.humanSource};}
          if((['interrupt','disrupt'].includes(d.effect)||f.stopThrust)&&LiveCombat.interrupt(es,f.stopThrust?.65:d.rare?1.8:1.1)){
            const bonus=h.relic?.(e,'u_w1','interrupt');
            if(bonus)s.stamina=Math.min(h.maxStamina(),s.stamina+bonus.stamina);
          }
          if(d.effect==='push')h.push(e,Math.ceil(2*q));
          if(d.effect==='expose')es.exposed=4*q;
          if(d.effect==='siphon'&&es.profile.magic){const restored=Math.min(h.maxMana()-s.mana,Math.round(10*q));s.mana+=restored;note=`Drained ${restored} mana from the caster.`;}
        }
        const siphonNote=landed>0&&d.effect==='siphon'&&es.profile.magic?' '+note:'';
        note=landed>0?`${d.name} dealt ${landed} damage.`+siphonNote:'The attack missed.';
        if(landed>0&&f.countercast>0)note+=' Countercast.'+(f.counterMana>0?' Restored '+f.counterMana+' mana.':'');
        if(f.bonusDamage>0)note+=' +'+f.bonusDamage+' from SQL.';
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
      if(es&&es.hp<=0){
        finishTarget(e);
        return h.victory(res,gains,f);
      }
      if(auto)h.automaticResult?.(f,note,gains);
      else h.finish(note,gains);
      h.save();h.changed();
    }
    function finishTarget(e){
      if(loopTarget!==e)return;
      if(!sequence.pips||(guidedSequence?!h.guidedGull?.(e):!masteryTarget(e)))return endSequence();
      // Unspent strikes keep their power and XP tier. They cannot start combat.
      loopTarget=pending=null;
      repeating=wasChasing=false;
    }
    function hit(e,es,release) {
      if(armed||h.paused()||state().hp<=0||e.npcHunter||e.pilgrimageSpectator)return;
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
      if(damage>0&&defense){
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
      h.changed();if(s.hp<=0){endSequence();h.defeat(e,es);}
    }
    function damageOverTime(e,es,amount,source){
      if(h.human?.(e)&&!h.humanEffectAllowed(e,source?.humanSource))return;
      const before=es.hp;
      const landed=Math.min(before,h.effectDamage?.(es,source,amount)??amount);
      if(!landed)return;
      const gains=[];
      h.credit?.({...es.config,ent:e},source?.skill,source?.quality,before,landed,gains,false);
      LiveCombat.recordDamage(es,landed,source?.assistTier);
      es.hp-=landed;
      h.present(e,{discipline:source?.skill||'swords'},landed);
      h.settled(e);
      if(es.hp<=0&&source&&h.effectVictory){
        finishTarget(e);
        h.effectVictory(e,es,gains);
      }
      else h.save();
    }
    function bleed(e,amount){if(e?.npcHunter)return;const es=enemy(e);if(es?.hp>0)damageOverTime(e,es,amount,es.bleedSource);}
    function reset(e){if(e===loopTarget)endSequence();if(e.combat)Object.assign(e.combat,LiveCombat.enemy(e.combat.profile),{phase:e.combat.phase,queries:0,hp:e.combat.max,trialDiscipline:null,damageByAssist:null});h.settled(e);}
    function commitEligibility(){
      const f=h.fight(),d=f?.definition,s=state();if(!f?.live||!d)return {ok:false,reason:'No live action is prepared.'};

      let reason=matchingBasic(d)?'':'Equip the matching weapon.';const facts=f.ent&&h.facts(f.ent);
      if(!reason&&h.stale?.())reason='A newer save is open. Reload before continuing.';
      if(!reason&&h.swimming?.())reason=swimmingReason;
      if(!reason&&f.committed)reason='This action already settled.';
      if(!reason&&f.ordinaryBasic&&!questionBound(f))reason='This attack is no longer prepared.';
      if(!reason)reason=h.actionReason?.(d,f.ent)||'';
      if(!reason&&f.ent)reason=h.targetReason?.(f.ent)||'';
      if(!reason&&f.guidedGull&&!h.guidedGull?.(f.ent))reason='This gull is no longer part of the hunt.';
      if(!reason&&d.target==='enemy')reason=claimReason(f.ent);
      if(!reason&&d.target==='enemy'&&(!facts||f.ent.dead||f.ent.combat?.hp<=0))reason='The target is no longer available.';
      if(!reason&&f.ent&&(f.decision||f.guidedGull)&&d.target==='enemy'&&targetCircle(f.ent)!==f.kc)
        reason='The target’s Circle has changed.';
      if(!reason&&f.decision&&basic(d)&&(!masteryTarget(f.ent)||f.ent!==target))
        reason='This target no longer qualifies for this SQL check.';
      if(!reason&&d.target==='enemy'&&facts.returning)reason='This creature is returning to its territory.';
      if(!reason&&d.target==='enemy'&&(!facts.lineOfFire||facts.distance>d.range||d.range<=1.5&&!facts.melee))reason='The target is out of reach or behind an obstacle.';
      if(!reason&&Techniques.get(d.id)?.source){const result=Techniques.eligibility(s,d.id,{weapon:equippedWeapon()});if(!result.ok)reason=result.reason;else if(!s.techniques.equipped.includes(d.id))reason='This technique is no longer equipped.';}
      if(!reason&&f.supportBoost&&f.actionId==='recover'&&s.mana>=h.maxMana()&&s.stamina>=h.maxStamina())
        reason='Mana and stamina are already full.';
      if(!reason&&d.id==='backstab')reason=h.backstab(f.ent)||'';
      if(!reason&&heals(d)&&(!LiveCombat.recoveryView(healing).ready||s.hp>=h.maxHp()))
        reason=s.hp>=h.maxHp()?'Health is already full.':'Healing supplies and Mend are recovering.';
      if(!reason&&s.stamina<(d.stamina||0))reason='Not enough stamina for that action.';
      if(!reason&&s.mana<manaFor(d,f.ent)&&!(s.prepared>0&&d.discipline==='magery'))reason='Not enough mana for that action.';
      if(!reason&&['bandage','draught'].includes(d.effect)&&!(s[d.effect==='draught'?'tonics':'bandages']>0))reason='That supply is no longer available.';
      return {ok:!reason,reason};
    }
    function utilityCommitted(seconds=2){cooldown=LiveCombat.recovery(seconds,'support');}
    function request(id) {
      sync();
      const view=descriptor(id), enemy=target, character=owner;
      if(armed)return begin(id);
      if(view&&basic(view)&&repeats(view)){stopRepeating();return true;}
      if(!view?.canApproach||!h.approach)return begin(id);
      return h.approach(enemy,view.range,()=>{
        if(owner!==character||state()!==character||target!==enemy)return 'cancel';
        const action=descriptor(id);
        if(action?.targetId!==enemy.id)return 'cancel';
        return action.ready?'ready':action.canApproach?'approach':'cancel';
      },()=>begin(id),{quiet:id==='backstab'});
    }
    return {snapshot,targetEntity:()=>owner===state()?target:null,begin,request,cancel,questionCurrent,rememberQuestion,toggleSQL,stopRepeating,equip,setSupply,selectTarget,selectContact,contactIs:e=>owner===state()&&theftTarget===e,selected:e=>owner===state()&&target===e,prepare,enemy,tick,combatOpening,resolve,hit,bleed,reset,resetBout,active,descriptor,utilityCommitted,commitEligibility};
  }
  return {create,claimReason};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CombatController;
