  /* Scene-owned spatial facts; game host owns resources, SQL and rewards. */
  const combatEntity = e => !!(e && (['mon','boss','guard','keeper'].includes(e.kind) || e.rankedOpponent || e.adventurer || e.watchId) && !e.dead && e.dying == null && !(e.challengeBoss && e.hidden));
  let combatPlateLayer;
  const combatPlates=new Map();
  let combatTapRegions = [];
  function combatLabelTraits(e) {
    if (e.kind === 'boss' || e.kind === 'keeper' || e.deepBoss || e.mastery) {
      return { tone:'boss', mark:'◆', description:'Boss' };
    }
    if (e.agg || e.engaged || e.combat?.phase === 'chase') {
      return { tone:'hostile', mark:'⚠', description:'Hostile creature' };
    }
    return { tone:'neutral', mark:'', description:'Neutral creature' };
  }
  function pickCombatLabel(e, button, event) {
    if (combatPlates.get(e) !== button || !interactionAvailable() ||
        !combatEntity(e) || !sceneEntities().includes(e) || !visibleTarget(e) || !sight(e)) return;
    if (event.detail) {
      const stage = cv.getBoundingClientRect();
      const x = event.clientX - stage.left, y = event.clientY - stage.top;
      const region = combatTapRegions.find(r => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom);
      if (region) {
        tapAt(x, y, region.fixture);
        return;
      }
    }
    combatTarget(e);
  }
  function renderCombatPlates(plates, status, namedPeople, signs) {
    if (!combatPlateLayer) return;
    const screenWidth = ov.width / dpr;
    const fixtures = [], captions = [], people = [];
    if (plates.length) {
      const ox = cam.x, oy = cam.y;
      for (const e of namedPeople) {
        if (e.kind === 'adventurer' && e.rendered && Number.isFinite(interactionDistance(e))) {
          const r = e.rendered;
          people.push({left:(r.leftX-ox)*zoom, top:(r.topY-oy)*zoom,
            right:(r.rightX-ox)*zoom, bottom:(r.bottomY-oy)*zoom});
        }
      }
      for (const {e,x,y,width,band} of labelTargets) {
        if (actorFootprint(e) || !visibleTarget(e) || !Number.isFinite(interactionDistance(e))) continue;
        captions.push({left:x-width/2, top:band?.top??y-12, right:x+width/2, bottom:band?.bottom??y+3, fixture:e});
        for (const [px,py] of InteractionRules.faces(e) || [[e.fx,e.fy]]) {
          const [sx,sy] = projectGround(px+.5,py+.5);
          fixtures.push({left:sx-12, top:sy-12, right:sx+12, bottom:sy+12, fixture:e});
        }
      }
    }
    combatTapRegions = [...captions, ...people, ...fixtures];
    const charging=e=>!!(e.combat?.phase==='chase'&&e.combat.windup>0);
    plates.sort((a,b) => Number(b.selected)-Number(a.selected) ||
      Number(charging(b.e))-Number(charging(a.e)) ||
      Number(!!b.e.engaged)-Number(!!a.e.engaged) || a.d-b.d);
    const placed = status ? [status] : [];
    if (signs && plates.length) placed.push(...signs);
    let suggestGull = !plates.some(plate => plate.selected);
    const drawn = new Set();
    for (const plate of plates) {
      const {e,text,number,width,selected} = plate;
      if (plate.y <= 0) continue;
      const x = clamp(plate.x, width/2+3, screenWidth-width/2-3);
      const lane=LiveCombat.labelLane(x,plate.y,width,placed);
      if(!lane)continue;
      placed.push(lane);
      const bottom=lane.bottom,y=bottom-13;
      let button = combatPlates.get(e);
      if (!button) {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'creature-plate';
        const badge = document.createElement('span');
        badge.className = 'creature-circle';
        const name = document.createElement('span');
        name.className = 'creature-name';
        const health = document.createElement('span');
        health.className = 'creature-health';
        health.setAttribute('aria-hidden', 'true');
        button.append(badge, name, health);
        button.addEventListener('click', event => pickCombatLabel(e, button, event));
        combatPlateLayer.append(button);
        combatPlates.set(e, button);
      }
      const guided = suggestGull && !!host.guideGull?.(e);
      if (guided) suggestGull = false;
      button.classList.toggle('guided-gull', guided);
      const [badge,name,health] = button.children;
      const traits = combatLabelTraits(e);
      button.dataset.tone = traits.tone;
      const mark = charging(e) ? '!' : e.combat?.evasiveOpening>0&&host.combatCountercast?.() ? '◇' : traits.mark;
      if (name.dataset.mark !== mark) name.dataset.mark = mark;
      if (name.textContent !== text) name.textContent = text;
      if (badge.textContent !== number) badge.textContent = number;
      badge.hidden = !number;
      badge.dataset.readiness = plate.readiness;
      const label = number ? text + ', Circle ' + number : text;
      if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label);
      const pressed = String(!!selected);
      if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
      combatLabels(button, health, e, selected,
        traits.description + (guided ? ', First Day target' : ''));
      if (e.id && button.dataset.creatureId !== e.id) button.dataset.creatureId = e.id;
      button.style.width = width + 'px';
      FieldProjection.place(button,x,bottom,'bottom',tallyView?.screen);
      button.style.zIndex = selected ? '2' : guided ? '1' : '0';
      drawn.add(e);
      labelTargets.push({e,x,y,width,plate:true});
    }
    for (const [e,button] of combatPlates) {
      if (drawn.has(e)) continue;
      button.remove();
      combatPlates.delete(e);
    }
  }
  function combatState(e) { return combatEntity(e) && host.combatEnemy ? host.combatEnemy(e) : null; }
  function combatOpaque(x,y) {
    if (!map || x<0 || y<0 || x>=map.w || y>=map.h) return true;
    if(map===world&&pilgrimageGroundCover(map,x,y))return true;
    if (map.opaque) return !!map.opaque[y*map.w+x];
    /* On the surface water stops feet, not sight. Building walls remain solid. */
    return !!map.solid[y*map.w+x] && !(map === world && map.t[y*map.w+x]===4);
  }
  function combatFacts(e) {
    if (!map || !P || !combatEntity(e) || !map.ents.includes(e)) return null;
    const state=combatState(e),d=LiveCombat.distance(P,e),visible=clearSight(P.fx,P.fy,e.fx,e.fy);
    return { entity:e,id:e.id||e,name:e.name,distance:d,visible,lineOfFire:visible,
      melee:d<=LiveCombat.RULES.meleeRange&&interactionDistance(e,false)<Infinity,
      moving:!!(P.moving||P.path.length),returning:state?.phase==='return',
      hp:state?.hp,max:state?.max,aggro:state?.awareness||0,phase:state?.phase||'idle',
      windup:state?.windup||0,position:[e.fx,e.fy],player:[P.fx,P.fy] };
  }
  function theftFacts(e) {
    if(!map||!P||!visibleTarget(e)||e.dead||e.dying!=null||!(P.venueFloor?sceneEntities():map.ents).includes(e))return null;
    const melee=Number.isFinite(interactionDistance(e,false));
    return {distance:LiveCombat.distance(P,e),lineOfFire:P.venueFloor?melee:sight(e),melee,returning:e.combat?.phase==='return'};
  }
  let combatApproach = null;
  function stopCombatApproach() {
    if (!combatApproach) return;
    combatApproach=null;
    Movement.stop(P);
  }
  function beginCombatApproach(entity, range, validate, commit, {quiet=false}={}) {
    if (!inputAvailable() || !visibleTarget(entity)) return false;
    if (combatApproach?.entity === entity) return true;
    clearSceneControls();
    combatApproach={entity,range,validate,commit,quiet,time:0};
    return true;
  }
  function stepCombatApproach(dt) {
    const approach=combatApproach;
    if (!approach) return false;
    const {entity,range,validate,commit,quiet}=approach;
    const state=visibleTarget(entity)&&!entity.dead ? validate() : 'cancel';
    if(state==='ready'){
      stopCombatApproach();
      return commit();
    }
    if(state!=='approach'){stopCombatApproach();return false;}
    approach.time+=dt;
    if(approach.time<=7 && P.path.length) return false;
    const collision=P.venueFloor?(x,y)=>venueCollision(P.venueFloor,x,y):null;
    const blocked=(x,y)=>playerBlocked(x,y)||x===entity.x&&y===entity.y||
      quiet&&map===world&&map.t[y*map.w+x]===4;
    const canStrike=(x,y)=>Math.hypot(x-entity.fx,y-entity.fy)<=range &&
      clearSight(x,y,entity.fx,entity.fy) &&
      (!quiet||Backstab.rear(x-entity.fx,y-entity.fy,entity.npcLook?npcPose(entity).direction:(FACING_D8[entity.dir]??0)))&&
      (range>1.5||InteractionRules.distance({fx:x,fy:y},entity,map,collision)<Infinity);
    const center=[Math.round(P.fx),Math.round(P.fy)];
    const next=approach.time<=7 && (!blocked(...center)&&canStrike(...center) ? center :
      LiveCombat.pathStep([P.fx,P.fy],[entity.fx,entity.fy],blocked,{
        range:range+.72,maxNodes:quiet?36:280,edgeClear:playerMovementClear,visible:canStrike
      }));
    if(next&&queueApproachStep(next)){
      P.run=!quiet;
    }else{
      stopCombatApproach();
      host.combatMessage?.('You can’t get a clear approach to that creature.');
    }
    return false;
  }
  function combatTarget(value) {
    const e=typeof value==='string'?map?.ents.find(x=>x.id===value):value;
    if(!combatFacts(e))return false;
    if(e.kind==='mon')e.unseen=!e.alert;
    const accepted=host.combatSelect?.(e)??false;
    if(accepted)selectedNpc=null;
    return accepted;
  }
  function endDungeonPursuit(e) {
    delete e.dungeonPursuit;
    if(map.progress?.pursuers)delete map.progress.pursuers[e.id];
  }
  // A herd may roam much farther than a combat leash. Chase and return
  // start where it noticed the player, within the same legal habitat.
  function roamingGroup(e) {
    return e.inst?.wilderness || (e.terr?.wilderness && e.terr.mode);
  }
  function combatAnchor(e) {
    return e.pursuitAnchor || (!roamingGroup(e) && e.home?.slice()) || [e.x,e.y];
  }
  function combatBlocked(e,x,y) {
    if(roamingGroup(e)){
      if(e.terr?.shore)return !wildernessStepClear(e,x-e.x,y-e.y);
      if(!wildernessGround(map,x,y,e.r))return true;
    }
    return blocked(x,y,e)||heroOverlaps(x,y);
  }
  function combatStepClear(e,dx,dy) {
    if(roamingGroup(e)){
      if(e.terr?.shore)return wildernessStepClear(e,dx,dy);
      if(!wildernessGround(map,e.x+dx,e.y+dy,e.r))return false;
    }
    return npcStepClear(e,dx,dy);
  }
  function combatEngage(e) {
    if(e?.npcHunter)return false;
    const state=combatState(e);if(!state||!LiveCombat.engage(state))return false;
    if(e.dungeonPursuit)endDungeonPursuit(e);
    e.pursuitAnchor=combatAnchor(e);e.engaged=true;e.chase=LiveCombat.RULES.loseDelay+100/LiveCombat.RULES.aggroDecay;e.alert=4;e.calm=0;e.busy=0;e.lastSeen=[P.fx,P.fy];
    return true;
  }
  function combatPush(e,amount=2,radial=false) {
    if(!combatEntity(e)||!map)return 0;
    const dx=e.fx-P.fx,dy=e.fy-P.fy,n=Math.hypot(dx,dy)||1;let moved=0;
    if(radial){
      // The pin hook must first release any forward reservation. Sample the
      // outward ray one tile at a time, including the two sides of corners.
      if(e.tx!=null || (!dx&&!dy))return 0;
      const x=e.x,y=e.y;
      for(let k=1;k<=amount;k++){
        const nx=x+Math.round(dx*k/n),ny=y+Math.round(dy*k/n);
        if(nx===e.x && ny===e.y)continue;
        if(heroOverlaps(nx,ny)||!combatStepClear(e,nx-e.x,ny-e.y))break;
        sit(map,e,nx,ny);moved++;
      }
      if(moved){e.tx=e.x;e.ty=e.y;e.combat.repelling=true;}
      return moved;
    }
    e.tx=e.ty=null;
    for(let k=0;k<Math.floor(Math.abs(amount));k++){
      const sign=Math.sign(amount);
      const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx)*sign:0,sy=sx?0:(Math.sign(dy)||1)*sign;
      if(heroOverlaps(e.x+sx,e.y+sy))break;
      if(!combatStepClear(e,sx,sy))break;
      sit(map,e,e.x+sx,e.y+sy);e.fx=e.x;e.fy=e.y;moved++;
    }
    return moved;
  }
  // Use the walking collision radius and the same floor, wall, bridge and stair
  // checks for both preview and movement. Never slide a failed rush around a corner.
  function abilityMovement(e,mode,limit,preview=false) {
    if(!P || !map || P.venueSteps || P.swim || piloting())return false;
    const toward=mode==='close',forward=mode==='forward';
    if(!forward && !combatFacts(e)?.lineOfFire)return false;
    if(toward && combatFacts(e)?.melee)return true;
    const direction=forward?(DIRV[P.dir]||[0,1]):[e.fx-P.fx,e.fy-P.fy];
    const [dx,dy]=direction.map(v=>mode==='away'?-v:v);
    const distance=Math.min(limit,toward?Math.max(0,Math.hypot(dx,dy)-1.07):2);
    if(!(distance>0) || !Math.hypot(dx,dy))return false;
    const start=[P.fx,P.fy],actor={fx:P.fx,fy:P.fy,x:P.x,y:P.y};
    const obstacle=(x,y)=>playerBlocked(x,y)||map===world&&map.t[y*map.w+x]===4||
      !!map.occ.get(y*map.w+x) || !!map.venueStairs?.has?.(y*map.w+x);
    const clear=(x,y,nx,ny)=>playerMovementClear(x,y,nx,ny)&&
      Math.abs((nx-start[0])*dy-(ny-start[1])*dx)<.00001;
    const moved=Movement.advanceOnFoot(actor,dx,dy,distance,obstacle,undefined,clear);
    if(moved<.0001 || !clearSight(...start,actor.fx,actor.fy))return false;
    if(preview) return !toward || Math.hypot(e.fx-actor.fx,e.fy-actor.fy)<=LiveCombat.RULES.meleeRange;
    clearSceneControls();
    Object.assign(P,actor,{d8:D8(dx,dy),dir:dirOf(dx,dy)});
    advanceGait(P,moved,true);
    P.walk+=moved*13/4.6;
    P.footDistance=(P.footDistance||0)+moved;
    while(P.footDistance>=1){P.footDistance--;onTile();}
    return true;
  }
  function combatLunge(e,commit=false){return abilityMovement(e,'close',3,!commit);}
  const combatActions={
    move:abilityMovement,scope:()=>map,line:(from,to)=>clearSight(...from,...to),
    stop:()=>clearSceneControls(),
    pin(e) {
      // A walking enemy owns its next tile before arriving. A stun stops it at
      // its real position. Release a future reservation only if the current
      // cell is still free, without moving or evicting another occupant.
      if(e.tx==null || !combatFacts(e))return;
      const x=Math.round(e.fx),y=Math.round(e.fy);
      if((x!==e.x || y!==e.y) && !combatStepClear(e,x-e.x,y-e.y))return;
      sit(map,e,x,y);
      e.tx=e.ty=null;
    },
    distract(e) {
      if(!combatFacts(e)?.visible || e.combat.phase!=='idle' || e.chase>0)return false;
      e.combat.distracted=4.5;
      e.combat.distraction=[e.fx-P.fx,e.fy-P.fy];
      faceActor(e,...e.combat.distraction);
      return true;
    }
  };
  function combatMove(e,next,dt,speed,running=true) {
    if(e.tx==null&&next){const [nx,ny]=next;if(combatStepClear(e,nx-e.x,ny-e.y)){faceActor(e,nx-e.x,ny-e.y);sit(map,e,nx,ny);e.tx=nx;e.ty=ny;}}
    if(e.tx==null)return;
    const dx=e.tx-e.fx,dy=e.ty-e.fy,d=Math.hypot(dx,dy),step=Math.min(d,speed*dt);
    advanceGait(e,step,running);e.walk=(e.walk||0)+step*2;
    if(d<=step){e.fx=e.tx;e.fy=e.ty;e.tx=e.ty=null;}else{e.fx+=dx/d*step;e.fy+=dy/d*step;}
  }
  function offerEvasiveOpening(e,state,origin,range) {
    const opponent=state.config.opponent;
    if(!e||e.dead||e.npcHunter||state!==e.combat||state.phase!=='chase'||
      e.rankedOpponent||opponent?.trial&&!(e.kind==='keeper'&&opponent.pattern)||
      host.combatDryFoot?.()===false)return;
    const player=[P.fx,P.fy];
    if(!LiveCombat.evasiveOpening(origin,player,LiveCombat.distance(P,e),range,
      clearSight(e.fx,e.fy,...player)))return;
    if(opponent?.combat?.danger==='routine'){
      state.evasiveOpening=LiveCombat.openingSeconds;
      host.combatOpening?.(e);
    }else if(opponent?.special||opponent?.pattern||opponent?.combat?.danger==='challenge'){
      state.evasionWard=LiveCombat.evasionWardSeconds;
    }
  }
  function stepCreatureFlights(dt) {
    if(!map.creatureFlights?.length)return;
    const scene=map;
    for(const flight of scene.creatureFlights){
      if(flight.traveler){
        // Only the hunt advances this shot. Death or restore can replace its
        // owner before the normal hunt cleanup gets a chance to retire it.
        const quarry=flight.source?.npcHunter?.adventurer?.quarry;
        if(huntLinks.get(quarry)?.flight!==flight)flight.done=true;
        continue;
      }
      if(pilgrimageBout && flight.source!==pilgrimageBout.entity){flight.done=true;continue;}
      if(host.safeGround?.(flight.source) || flight.source?.challengeBoss &&
          (flight.source.dead || flight.source.dying!=null || flight.state.phase!=='chase')){flight.done=true;continue;}
      const result=LiveCombat.attacks.advance(flight,dt,[P.fx,P.fy],clearSight);
      if(!result)continue;
      flight.done=true;
      if(typeof creatureImpact==='function')creatureImpact(flight);
      if(result==='hit')host.combatHit?.(flight.source,flight.state,flight);
      else offerEvasiveOpening(flight.source,flight.state,flight.windupPosition,flight.attack.range);
      if(map!==scene||!host.combatRunning?.())break;
    }
    scene.creatureFlights=scene.creatureFlights.filter(flight=>!flight.done);
  }
  function otherSignatureAttack(e) {
    const sameOpening=other=>other!==e&&LiveCombat.distance(e,other)<8&&clearSight(e.fx,e.fy,other.fx,other.fy);
    return map.ents.some(other=>other.chase&&!other.dead&&other.combat?.windup>0&&
      other.combat.chargedAttack?.stagger&&sameOpening(other))||
      map.creatureFlights?.some(flight=>flight.attack.stagger&&sameOpening(flight.source));
  }
  // Public stair paths prevent a fresh wildlife ambush. Crossing one during
  // pursuit never cancels a chase, windup, projectile or player-initiated fight.
  function stairPathPassage(scene,hero) {
    return !!scene.stairApproaches?.has(hero.y*scene.w+hero.x);
  }
  function needsCombatSight(e,phase,nearby,publicApproach) {
    if(phase==='chase')return true;
    if(phase==='return'||!nearby||!e.agg)return false;
    return !(publicApproach&&e.kind==='mon'&&e.terr&&!e.terr.camp&&!e.rankedOpponent);
  }
  let activeHumanPath=null;
  // Pathfinding starts at a rounded centre. A fractional approach may need
  // that first half step before it can safely round a solid corner.
  function queueApproachStep(next){
    if(!playerPathClear(...next)){
      const center=[Math.round(P.fx),Math.round(P.fy)];
      if((P.fx===center[0]&&P.fy===center[1])||!playerPathClear(...center))return false;
      next=center;
    }
    P.path=[next];
    return true;
  }
  function endHumanPursuit(){
    if(activeHumanPath && P)Movement.stop(P);
    activeHumanPath=null;
  }
  function moveHumanPursuit(e){
    if(!inputAvailable() || P.venueFloor || !visibleTarget(e) || !sight(e))return false;
    if(activeHumanPath?.entity===e && P.path.length)return true;
    const next=LiveCombat.pathStep([P.fx,P.fy],[e.fx,e.fy],(x,y)=>playerBlocked(x,y)||x===e.x&&y===e.y,
      {range:1.35,maxNodes:180,edgeClear:playerMovementClear});
    if(!next || !queueApproachStep(next))return false;
    activeHumanPath={entity:e};
    P.run=true;
    return true;
  }

  function stepWatchCombat(dt){
    if(map!==world)return;
    // Direct attacks set combat flags even if other guards get the assignment.
    // End both together without resetting the guard's wounds or cooldowns.
    function dismiss(guard){
      if(!guard.watchEngaged&&!guard.chase&&!guard.engaged&&guard.combat?.phase!=='chase')return;
      guard.watchEngaged=null;
      guard.engaged=false;
      guard.chase=guard.alert=0;
      if(guard.combat?.phase==='chase'){
        guard.combat.phase='idle';
        guard.combat.awareness=guard.combat.lost=0;
      }
    }
    if(P.venueFloor || host.humanFacts?.(null,null)?.protected){
      for(const guard of world.townWatch?.values()||[])dismiss(guard);
      return;
    }
    const law=host.humanLaw?.(), player=host.humanRef?.(null);
    if(!law || !player || player.dead)return;
    const watchers=[];
    for(const guard of world.townWatch?.values()||[]){
      if(Math.hypot(guard.fx-P.fx,guard.fy-P.fy)<23)watchers.push(guard);
      else dismiss(guard);
    }
    for(const guard of watchers){
      const saved=host.humanRef(guard);
      if(saved?.dead){guard.dead=true;dismiss(guard);continue;}
      if(guard.dead){
        dismiss(guard);
        guard.dead=false;
        guard.combat=null;
        [guard.x,guard.y]=guard.watchPost;
        guard.fx=guard.x;guard.fy=guard.y;guard.tx=guard.ty=null;
      }
      if(!guard.watchEngaged && (guard.scanAt||0)<=law.clock){
        guard.scanAt=law.clock+.45;
        let nearest=8, suspect;
        const consider=(person,ref)=>{
          if(!ref||ref.dead||!['murderer','wanted'].includes(ref.standing))return;
          const d=Math.hypot(guard.fx-person.fx,guard.fy-person.fy);
          if(d>=nearest || watchers.filter(g=>CriminalLaw.same(g.watchEngaged?.victim,ref)).length>=2)return;
          if(person===P?!sight(guard):!clearSight(guard.fx,guard.fy,person.fx,person.fy))return;
          const facts=host.humanFacts(guard,person===P?null:person);
          if(!facts.watch||facts.protected)return;
          nearest=d;suspect=ref;
        };
        consider(P,player);
        for(const other of adventurerView?.actors.values()||[]){
          if(!other.dead&&Math.abs(guard.fx-other.fx)<nearest&&Math.abs(guard.fy-other.fy)<nearest)
            consider(other,host.humanRef(other));
        }
        if(suspect)guard.watchEngaged={victim:suspect,until:law.clock+35};
      }
      const pursuit=guard.watchEngaged;
      if(!pursuit){
        // A third guard can be struck after the two responders are chosen.
        // Keep the target in place until any committed spell or bolt resolves.
        if(guard.engaged&&!host.combatInFlight?.(guard))dismiss(guard);
        continue;
      }
      const target=CriminalLaw.same(pursuit.victim,player) ? null :
        adventurerView?.actors.get(Number(pursuit.victim.id.slice(2)));
      if(target && !CriminalLaw.same(pursuit.victim,host.humanRef(target))){
        dismiss(guard);continue;
      }
      const facts=host.humanFacts(guard,target);
      const person=target||P;
      if(target===undefined || host.humanRef(target)?.dead ||
          !CriminalLaw.eligibility(law,saved,host.humanRef(target),facts).lawful || facts.protected || !facts.watch || pursuit.until<=law.clock ||
          Math.hypot(guard.fx-guard.watchPost[0],guard.fy-guard.watchPost[1])>23){
        dismiss(guard);continue;
      }
      // Only a chase against this character locks rest, travel and other encounters.
      guard.chase=target?0:pursuit.until-law.clock;
      if(guard.tx!=null){combatMove(guard,null,dt,ActorRig.speed(true));continue;}
      const distance=Math.hypot(guard.fx-person.fx,guard.fy-person.fy);
      if(distance<=1.35 && clearSight(guard.fx,guard.fy,person.fx,person.fy)){
        if((guard.nextWatchStrike||0)<=law.clock){
          const damage=Math.round(guard.watchKit.weapon.stats.dmg*(.8+Math.random()*.2));
          const result=host.humanIntent(guard,target,'attack',{damage});
          if(result){
            guard.nextWatchStrike=law.clock+1.8;
            FX.swing(guard,target||'me','swords');
          }
        }
        continue;
      }
      if((guard.nextWatchPath||0)>law.clock)continue;
      const next=LiveCombat.pathStep([guard.x,guard.y],[person.x,person.y],(x,y)=>
        !world.townPublic[y*world.w+x]||blocked(x,y,guard)||heroOverlaps(x,y),
        {range:1.2,maxNodes:140,edgeClear:creatureEdgeClear});
      if(next)combatMove(guard,next,dt,ActorRig.speed(true));
      guard.nextWatchPath=law.clock+.2;
    }
  }

  function combatStep(dt) {
    if(!map||!P||!host.combatEnabled?.())return;
    const paused=locked||map.pending||document.hidden||!host.combatRunning?.();
    if(paused)return;
    host.combatTick?.(dt,!!(P.moving||P.path.length));
    // A repeating attack can open its question in this tick, before incoming shots move.
    if(!host.combatRunning?.())return;
    if(host.humanLaw)stepWatchCombat(dt);
    const time=Date.now();
    const scene=map, targetPosition=[P.fx,P.fy], lastPosition=scene.creatureTarget;
    scene.creatureTarget=targetPosition;
    const velocity=lastPosition&&dt>0?targetPosition.map((p,i)=>(p-lastPosition[i])/dt):null;
    const lead=velocity&&Math.hypot(...velocity)<=5.5?velocity:null;
    const publicApproach=stairPathPassage(scene,P);
    stepCreatureFlights(dt);
    if(map!==scene||!host.combatRunning?.())return;
    if(pilgrimageBout){
      stepPilgrimageOpponent(dt,pilgrimageBout.entity);
      return;
    }
    for(const e of map.ents){
      if(!combatEntity(e)||e.npcHunter)continue;
      if(e.adventurer||e.watchId){
        const state=e.combat;
        if(state?.bleed>0&&state.bleedTime>0){
          state.bleedTime-=dt;
          state.bleedTick=(state.bleedTick||0)+dt;
          if(state.bleedTick>=1){state.bleedTick-=1;host.combatBleed?.(e,state.bleed);}
        }
        continue;
      }
      const s=combatState(e);if(!s)continue;
      if(s.striking>0)s.striking=Math.max(0,s.striking-dt);
      const p=s.profile,oldPhase=s.phase;
      if(s.distracted>0){
        if(oldPhase!=='idle')s.distracted=0;
        else{
          s.distracted=Math.max(0,s.distracted-dt);
          faceActor(e,...s.distraction);
        }
      }
      // Neither safety nor a leash can lower awareness below zero. Only
      // skip settled actors outside notice, after updating the strike timer.
      if(oldPhase==='idle'&&s.awareness===0&&s.windup===0&&!e.pursuitAnchor&&!e.dungeonPursuit&&
          (!e.agg||Math.abs(P.fx-e.fx)>p.noticeRange||Math.abs(P.fy-e.fy)>p.noticeRange)){
        e.chase=0;e.engaged=false;e.hunt=false;e.alert=0;e.returning=false;
        continue;
      }
      const anchor=e.pursuitAnchor||e.home||[e.x,e.y],d=LiveCombat.distance(P,e);
      // An idle or alerted creature can only gain awareness inside its notice range.
      // Chasing creatures still use sight for facing, pursuit and attacks at every distance.
      const needsSight=needsCombatSight(e,oldPhase,d<=p.noticeRange,publicApproach);
      const visible=needsSight&&clearSight(e.fx,e.fy,P.fx,P.fy);
      let detectable=false;
      if(visible){
        const facing=(P.fx-e.fx)*(DIRV[e.dir]?.[0]??0)+(P.fy-e.fy)*(DIRV[e.dir]?.[1]??1)>0;
        const chasing=oldPhase==='chase';
        detectable=(chasing&&!host.visibility?.().hidden)||(host.detects?.(d,facing,chasing||!!e.agg)??true);
      }
      const insideCamp=!e.terr?.camp||Math.hypot(P.fx-anchor[0],P.fy-anchor[1])<=Math.max(e.inst?.lead?4:5,p.attack?.notice?p.attack.range:0);
      const homeDistance=!e.pursuitAnchor&&roamingGroup(e)?0:Math.hypot(e.fx-anchor[0],e.fy-anchor[1]);
      LiveCombat.awareness(s,dt,{distance:d,homeDistance,visible,detectable,
        aggressive:oldPhase!=='chase'&&visible&&detectable&&insideCamp&&!!e.agg&&host.aggro(),safe:!!host.safeGround?.(e)},p);
      if(s.phase==='idle'&&e.pursuitAnchor&&roamingGroup(e))delete e.pursuitAnchor;
      if(e.dungeonPursuit){
        // Brief visibility alone must not restart or cancel the return clock.
        if(s.phase==='chase')endDungeonPursuit(e);
        else{
          if(time>=e.dungeonPursuit.walkAt){
            const home=e.home;
            if(e.tx==null&&e.x===home[0]&&e.y===home[1])endDungeonPursuit(e);
            else{
              e.livePathWait=Math.max(0,(e.livePathWait||0)-dt);
              let next;
              if(e.tx==null&&!e.livePathWait){
                e.livePathWait=.3;
                next=LiveCombat.pathStep([e.x,e.y],home,(x,y)=>blocked(x,y,e)||heroOverlaps(x,y),
                  {range:0,maxNodes:1400,diagonals:true,edgeClear:creatureEdgeClear});
              }
              combatMove(e,next,dt,DUNGEON_RETURN_SPEED);
            }
          }
          continue;
        }
      }
      if(s.phase==='chase'){
        e.engaged=true;e.chase=1;e.alert=4;e.hunt=true;
        if(oldPhase!=='chase'){e.pursuitAnchor=combatAnchor(e);host.noticed?.();host.combatSelect?.(e,true);}
        if(visible&&detectable)e.lastSeen=[P.fx,P.fy];
      }else{e.chase=0;e.engaged=false;e.hunt=false;e.alert=s.awareness>0?1:0;}
      if(s.phase==='return'){
        if(oldPhase!=='return'){s.hp=s.max;s.bleed=s.bleedTime=s.slow=s.slowTime=s.windup=0;e.lastSeen=null;host.combatReset?.(e);}
        e.returning=true;
      }else e.returning=false;
      if(s.phase==='chase'||s.phase==='return'){
        const oldWindup=s.windup;
        const attack=oldWindup?s.chargedAttack:LiveCombat.attacks.choose(p.attack,d,s);
        const range=attack?.range??p.range;
        const pattern=attack?attack.pattern:s.config.opponent?.pattern;
        const launches=attack&&['shot','line','mark'].includes(attack.type);
        const needsContact=!p.ranged&&range<=LiveCombat.RULES.meleeRange;
        const canAttack=s.phase==='chase'&&d<=range&&visible&&detectable&&(!needsContact||interactionDistance(e,false)<Infinity);
        if(s.phase==='chase'&&e.tx==null){
          if(oldWindup&&(pattern||launches)&&s.aim)faceActor(e,s.aim[0]-e.fx,s.aim[1]-e.fy);
          else if(visible)faceActor(e,P.fx-e.fx,P.fy-e.fy);
        }
        const waiting=!oldWindup&&canAttack&&attack?.stagger&&s.cooldown<=dt&&otherSignatureAttack(e);
        const resolve=oldWindup&&(launches||attack?.type==='cone')?s.phase==='chase':canAttack&&!waiting;
        const manaCost=LiveCombat.enemyManaCost(attack,p);
        const wasRecovering=s.manaRecovery>0;
        const resting=LiveCombat.recoverEnemyMana(s,dt,p,manaCost,!oldWindup&&resolve&&s.cooldown<=dt);
        if(resting&&!wasRecovering)host.combatMessage?.(e.name+' pauses to recover mana.');
        if(LiveCombat.advanceEnemy(s,dt,{canAttack:resolve&&!resting},p)){
          if(manaCost)s.mana-=manaCost;
          s.striking=.34;
          s.artReleased=true;
          const origin=[e.fx,e.fy], target=[P.fx,P.fy];
          if(launches){
            const flight = LiveCombat.attacks.release(attack,origin,s.aim,e,s);
            flight.windupPosition=s.windupPosition;
            if (typeof illustratedMouth === 'function') flight.artMouth = illustratedMouth(e);
            (map.creatureFlights??=[]).push(flight);
            if(typeof creatureRelease==='function')creatureRelease(e,attack);
            if(attack.followup){
              const followup=LiveCombat.attacks.release(attack.followup,origin,s.aim,e,s);
              followup.windupPosition=s.windupPosition;
              followup.artMouth=flight.artMouth;
              map.creatureFlights.push(followup);
            }
          }else if(attack?.type==='cone'){
            if(typeof creatureBreath==='function')creatureBreath(e,attack,s.aim);
            if(visible&&detectable&&LiveCombat.hitsPattern(pattern,origin,s.aim,target))
              host.combatHit?.(e,s,{attack,round:s.round-1});
            else if(visible&&detectable)offerEvasiveOpening(e,s,s.windupPosition,range);
          }else if(LiveCombat.hitsPattern(pattern,origin,s.aim,target))host.combatHit?.(e,s);
          else offerEvasiveOpening(e,s,s.windupPosition,range);
        }else if(oldWindup&&!s.windup&&s.phase==='chase'){
          s.striking=.34;
          s.artReleased=false;
          if(visible&&detectable&&d>range)offerEvasiveOpening(e,s,s.windupPosition,range);
        }
        if(!oldWindup&&s.windup){
          s.chargedAttack=attack;
          s.windupTotal=s.windup=p.ranked?.windup??attack?.windup??s.windup;
          s.windupPosition=targetPosition;
          s.aim=LiveCombat.attacks.aim(attack,[e.fx,e.fy],targetPosition,lead);
        }
        if(map!==scene||host.combatRunning?.()===false)break;
        if(s.bleed>0&&s.bleedTime>0){s.bleedTick=(s.bleedTick||0)+dt;if(s.bleedTick>=1){s.bleedTick-=1;host.combatBleed?.(e,s.bleed);if(e.dead)continue;}}
        if(s.repelling){
          // Slide to the reserved cell without playing a walking cycle.
          const dx=e.x-e.fx,dy=e.y-e.fy,d=Math.hypot(dx,dy);
          if(d<=dt*15 || !s.rootTime){
            e.fx=e.x;e.fy=e.y;e.tx=e.ty=null;s.repelling=false;
          }else{e.fx+=dx*dt*15/d;e.fy+=dy*dt*15/d;}
        }
        if(s.rootTime>0)continue;
        if(e.tx==null&&!(s.windup&&(pattern||attack))){
          e.livePathWait=Math.max(0,(e.livePathWait||0)-dt);
          if(!e.livePathWait){
            const target=s.phase==='return'?anchor:e.lastSeen||[P.fx,P.fy];
            e.livePathWait=.3;
            if(s.phase==='return'||!canAttack){
              const next=LiveCombat.pathStep([e.x,e.y],target,(x,y)=>combatBlocked(e,x,y),{
                range:s.phase==='return'?.4:p.range,maxNodes:1400,diagonals:true,edgeClear:creatureEdgeClear,
                visible:s.phase==='return'?()=>true:(x,y)=>clearSight(x,y,target[0],target[1])});
              if(next)combatMove(e,next,dt,p.speed*(1-s.slow));
              // An occupied or frozen return tile must not strand a group member.
              else if(s.phase==='return'&&roamingGroup(e))e.pursuitAnchor=[e.x,e.y];
            }
          }
        }else combatMove(e,null,dt,p.speed*(1-s.slow));
      }
    }
  }
  function combatLabels(button, health, e, selected, description) {
    const state = host.combatEnabled?.() && combatState(e);
    const charging = state?.phase === 'chase' && state.windup > 0;
    const show = !!(state?.max && (selected || e.engaged || charging || state.awareness || state.hp < state.max));
    health.hidden = !show;
    if (show) {
      const ratio = clamp(state.hp / state.max, 0, 1);
      const activity = charging ? 'windup' : state.manaRecovery > 0 ? 'recover' : state.awareness ? state.phase : '';
      const progress = charging ? 1-state.windup/Math.max(state.windup,state.windupTotal||0) :
        activity === 'recover' ? 1-state.manaRecovery/3 : state.awareness/100;
      health.style.setProperty('--creature-health', Math.round(ratio * 100) + '%');
      health.dataset.activity = activity;
      if (activity) health.style.setProperty('--creature-activity', Math.round(clamp(progress, 0, 1) * 100) + '%');
      description += ', ' + Math.round(ratio * 100) + '% health';
      if (charging) description += ', preparing an attack';
      else if(state.evasiveOpening>0&&host.combatCountercast?.())description += ', open to a countercast';
      else if(state.evasionWard>0)description += ', next landed attack weakened';
    }
    if (button.getAttribute('aria-description') !== description) button.setAttribute('aria-description', description);
  }
