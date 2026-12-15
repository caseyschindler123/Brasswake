  /* Scene-owned spatial facts; game host owns resources, SQL and rewards. */
  const combatEntity = e => !!(e && (['mon','boss','guard','keeper'].includes(e.kind) || e.rankedOpponent) && !e.dead && e.dying == null);
  let combatPlateLayer;
  const combatPlates=new Map();
  function renderCombatPlates(plates, status) {
    if(!combatPlateLayer)return;
    const width=ov.width/dpr,height=ov.height/dpr,placed=[];
    const stage=plates.length?wrap.getBoundingClientRect():null;
    const chrome=stage?Array.from(document.querySelectorAll('#top, #combat-bar, #combat-target, #movement-joystick, #minimap, #world-contact'),el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height):[];
    const reserved=status?[[status.left,status.top,status.right,status.bottom]]:[], adventurers=[];
    if(stage){
      const ox=Math.round(cam.x*K)/K,oy=Math.round(cam.y*K)/K;
      for(const {e,x,y,width} of labelTargets){
        reserved.push([x-width/2,y-12,x+width/2,y+3]);
        if(e.kind==='adventurer' && e.rendered) {
          const r=e.rendered;
          adventurers.push([(r.leftX-ox)*zoom,(r.topY-oy)*zoom,(r.rightX-ox)*zoom,(r.bottomY-oy)*zoom]);
        }
        if(actorFootprint(e))continue;
        // Protect the world tap points for fixtures beside a creature.
        for(const [px,py] of InteractionRules.faces(e)||[[e.fx,e.fy]]){
          const [sx,sy]=projectGround(px+.5,py+.5);
          reserved.push([sx-12,sy-12,sx+12,sy+12]);
        }
      }
    }
    const overlaps=(x,y,w,h,left,top,right,bottom,gap)=>x+w/2>left-gap&&x-w/2<right+gap&&y+h/2>top-gap&&y-h/2<bottom+gap;
    plates.sort((a,b)=>Number(b.selected)-Number(a.selected)||Number(!!b.e.engaged)-Number(!!a.e.engaged)||a.d-b.d);
    for(const plate of plates){
      const {e}=plate;
      let button=combatPlates.get(e);
      const columns=[0,-.55,.55,-1,1], rows=[0,-30,30,-60,60,-90,90];
      const left=8+plate.width/2, right=width-8-plate.width/2;
      const fit=(row,column,gap,bodies)=>{
        const x=clamp(plate.x+column*plate.width,left,right), y=plate.y+row;
        const blocked=(...rect)=>overlaps(x,y,plate.width,26,...rect,gap);
        return y>=16&&y<=height-16&&
          !chrome.some(r=>blocked(r.left-stage.left,r.top-stage.top,r.right-stage.left,r.bottom-stage.top))&&
          !reserved.some(rect=>blocked(...rect))&&!bodies.some(rect=>blocked(...rect))&&
          !placed.some(p=>blocked(p.x-p.width/2,p.y-13,p.x+p.width/2,p.y+13));
      };
      const position=Effects.labelSlot(rows,columns,button?.placement,
        (row,column,gap)=>fit(row,column,gap,adventurers)) ||
        ((plate.selected || e.engaged) && Effects.labelSlot(rows,columns,button?.placement,
          (row,column,gap)=>fit(row,column,gap,[])));
      if (!position) continue;
      const x=clamp(plate.x+position.column*plate.width,left,right), y=plate.y+position.row;
      if(!button){
        button=document.createElement('button');button.type='button';button.className='creature-plate';
        const badge=document.createElement('span');badge.className='creature-circle';
        const name=document.createElement('span');button.append(badge,name);
        if(e.id)button.dataset.creatureId=e.id;
        button.addEventListener('click',()=>{
          if(!interactionAvailable()||!visibleTarget(e)||!sight(e))return;
          if(host.combatEnabled?.())combatTarget(e);
          else interactNear(e);
        });
        combatPlateLayer.append(button);combatPlates.set(e,button);
      }
      button.placement=position;
      const [badge,name]=button.children;
      if(name.textContent!==plate.text)name.textContent=plate.text;
      const numeral=plate.number||'';
      if(badge.textContent!==numeral)badge.textContent=numeral;
      badge.hidden=!numeral;
      badge.dataset.readiness=plate.readiness;
      const label=numeral?`${plate.text}, Circle ${numeral}`:plate.text;
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      const pressed=String(!!plate.selected);
      if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed);
      button.style.width=plate.width+'px';button.style.transform=`translate(${Math.round(x-plate.width/2)}px,${Math.round(y-13)}px)`;
      placed.push({e,x,y,width:plate.width,plate:true});
    }
    for(const [e,button] of combatPlates)if(!placed.some(item=>item.e===e)){button.remove();combatPlates.delete(e);}
    labelTargets.push(...placed);
  }
  function combatState(e) { return combatEntity(e) && host.combatEnemy ? host.combatEnemy(e) : null; }
  function combatOpaque(x,y) {
    if (!map || x<0 || y<0 || x>=map.w || y>=map.h) return true;
    if (map.opaque) return !!map.opaque[y*map.w+x];
    /* On the surface water stops feet, not sight. Building walls remain solid. */
    return !!map.solid[y*map.w+x] && !(map === world && map.t[y*map.w+x]===4);
  }
  function combatFacts(e) {
    if (!map || !P || !combatEntity(e) || !map.ents.includes(e)) return null;
    const state=combatState(e),d=LiveCombat.distance(P,e),visible=clearSight(P.fx,P.fy,e.fx,e.fy);
    return { entity:e,id:e.id||e,name:e.name,distance:d,visible,lineOfFire:visible,
      melee:d<=LiveCombat.RULES.meleeRange&&interactionDistance(e)<Infinity,
      moving:!!(P.moving||P.path.length),returning:state?.phase==='return',
      hp:state?.hp,max:state?.max,aggro:state?.awareness||0,phase:state?.phase||'idle',
      windup:state?.windup||0,position:[e.fx,e.fy],player:[P.fx,P.fy] };
  }
  function theftFacts(e) {
    if(!map||!P||!visibleTarget(e)||e.dead||e.dying!=null||!(P.venueFloor?sceneEntities():map.ents).includes(e))return null;
    const melee=Number.isFinite(interactionDistance(e));
    return {distance:LiveCombat.distance(P,e),lineOfFire:P.venueFloor?melee:sight(e),melee,returning:e.combat?.phase==='return'};
  }
  let combatApproach = null;
  function stopCombatApproach() {
    if (!combatApproach) return;
    combatApproach=null;
    Movement.stop(P);
  }
  function beginCombatApproach(entity, range, validate, commit) {
    if (!inputAvailable() || !visibleTarget(entity)) return false;
    if (combatApproach?.entity === entity) return true;
    clearSceneControls();
    combatApproach={entity,range,validate,commit,time:0};
    return true;
  }
  function stepCombatApproach(dt) {
    const approach=combatApproach;
    if (!approach) return false;
    const {entity,range,validate,commit}=approach;
    const state=visibleTarget(entity)&&!entity.dead ? validate() : 'cancel';
    if(state==='ready'){
      stopCombatApproach();
      return commit();
    }
    if(state!=='approach'){stopCombatApproach();return false;}
    approach.time+=dt;
    if(approach.time<=7 && P.path.length) return false;
    const collision=P.venueFloor?(x,y)=>venueCollision(P.venueFloor,x,y):null;
    const blocked=(x,y)=>playerBlocked(x,y)||x===entity.x&&y===entity.y;
    const canStrike=(x,y)=>Math.hypot(x-entity.fx,y-entity.fy)<=range &&
      clearSight(x,y,entity.fx,entity.fy) &&
      (range>1.5||InteractionRules.distance({fx:x,fy:y},entity,map,collision)<Infinity);
    const center=[Math.round(P.fx),Math.round(P.fy)];
    const next=approach.time<=7 && (!blocked(...center)&&canStrike(...center) ? center :
      LiveCombat.pathStep([P.fx,P.fy],[entity.fx,entity.fy],blocked,{
        range:range+.72,maxNodes:280,edgeClear:playerMovementClear,visible:canStrike
      }));
    if(next&&playerMovementClear(P.fx,P.fy,...next)){
      P.run=true;
      P.path=[next];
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
    return host.combatSelect?.(e)??false;
  }
  function endDungeonPursuit(e) {
    delete e.dungeonPursuit;
    if(map.progress?.pursuers)delete map.progress.pursuers[e.id];
  }
  function combatEngage(e) {
    if(e?.npcHunter)return false;
    const state=combatState(e);if(!state||!LiveCombat.engage(state))return false;
    if(e.dungeonPursuit)endDungeonPursuit(e);
    e.pursuitAnchor=e.pursuitAnchor||e.home?.slice()||[e.x,e.y];e.engaged=true;e.chase=LiveCombat.RULES.loseDelay+100/LiveCombat.RULES.aggroDecay;e.alert=4;e.calm=0;e.busy=0;e.lastSeen=[P.fx,P.fy];
    return true;
  }
  function combatPush(e,amount=2) {
    if(!combatEntity(e)||!map)return 0;
    const dx=e.fx-P.fx,dy=e.fy-P.fy,n=Math.hypot(dx,dy)||1;let moved=0;
    e.tx=e.ty=null;
    for(let k=0;k<Math.floor(amount);k++){
      const sx=Math.abs(dx)>=Math.abs(dy)?Math.sign(dx):0,sy=sx?0:Math.sign(dy)||1;
      if(!npcStepClear(e,sx,sy))break;
      sit(map,e,e.x+sx,e.y+sy);e.fx=e.x;e.fy=e.y;moved++;
    }
    return moved;
  }
  function combatLunge(e,commit=false){
    if(!combatFacts(e))return false;
    if(LiveCombat.distance(P,e)<=LiveCombat.RULES.meleeRange)return true;
    const next=LiveCombat.pathStep([P.fx,P.fy],[e.fx,e.fy],playerBlocked,{
      range:LiveCombat.RULES.meleeRange,maxNodes:16,edgeClear:playerMovementClear,
      visible:(x,y)=>clearSight(x,y,e.fx,e.fy)
    });
    if(!next||Math.hypot(next[0]-e.fx,next[1]-e.fy)>LiveCombat.RULES.meleeRange||!clearSight(P.fx,P.fy,next[0],next[1]))return false;
    if(commit){clearSceneControls();P.x=P.fx=next[0];P.y=P.fy=next[1];P.path=[];P.moving=false;onTile();}
    return true;
  }
  function combatMove(e,next,dt,speed) {
    if(e.tx==null&&next){const [nx,ny]=next;if(npcStepClear(e,nx-e.x,ny-e.y)){faceActor(e,nx-e.x,ny-e.y);sit(map,e,nx,ny);e.tx=nx;e.ty=ny;}}
    if(e.tx==null)return;
    const dx=e.tx-e.fx,dy=e.ty-e.fy,d=Math.hypot(dx,dy),step=Math.min(d,speed*dt);
    advanceGait(e,step,true);e.walk=(e.walk||0)+step*2;
    if(d<=step){e.fx=e.tx;e.fy=e.ty;e.tx=e.ty=null;}else{e.fx+=dx/d*step;e.fy+=dy/d*step;}
  }
  function stepCreatureFlights(dt) {
    if(!map.creatureFlights?.length)return;
    const scene=map;
    for(const flight of scene.creatureFlights){
      if(host.safeGround?.(flight.source)){flight.done=true;continue;}
      const result=LiveCombat.attacks.advance(flight,dt,[P.fx,P.fy],clearSight);
      if(!result)continue;
      flight.done=true;
      if(typeof creatureImpact==='function')creatureImpact(flight);
      if(result==='hit')host.combatHit?.(flight.source,flight.state,flight);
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
  function combatStep(dt) {
    if(!map||!P||!host.combatEnabled?.())return;
    const paused=locked||map.pending||document.hidden||!host.combatRunning?.();
    if(paused)return;
    host.combatTick?.(dt,!!(P.moving||P.path.length));
    const time=Date.now();
    const scene=map, targetPosition=[P.fx,P.fy], lastPosition=scene.creatureTarget;
    scene.creatureTarget=targetPosition;
    const velocity=lastPosition&&dt>0?targetPosition.map((p,i)=>(p-lastPosition[i])/dt):null;
    const lead=velocity&&Math.hypot(...velocity)<=5.5?velocity:null;
    stepCreatureFlights(dt);
    if(map!==scene||!host.combatRunning?.())return;
    for(const e of map.ents){
      if(!combatEntity(e)||e.npcHunter)continue;
      const s=combatState(e);if(!s)continue;
      if(s.striking>0)s.striking=Math.max(0,s.striking-dt);
      const p=s.profile,anchor=e.pursuitAnchor||e.home||[e.x,e.y],d=LiveCombat.distance(P,e),oldPhase=s.phase;
      // An idle or alerted creature can only gain awareness inside its notice range.
      // Chasing creatures still use sight for facing, pursuit and attacks at every distance.
      const needsSight=oldPhase==='chase'||(oldPhase!=='return'&&e.agg&&d<=p.noticeRange);
      const visible=needsSight&&clearSight(e.fx,e.fy,P.fx,P.fy);
      let detectable=false;
      if(visible){
        const facing=(P.fx-e.fx)*(DIRV[e.dir]?.[0]??0)+(P.fy-e.fy)*(DIRV[e.dir]?.[1]??1)>0;
        const chasing=oldPhase==='chase';
        detectable=(chasing&&!host.visibility?.().hidden)||(host.detects?.(d,facing,chasing||!!e.agg)??true);
      }
      const insideCamp=!e.terr?.camp||Math.hypot(P.fx-anchor[0],P.fy-anchor[1])<=Math.max(e.inst?.lead?4:5,p.attack?.notice?p.attack.range:0);
      LiveCombat.awareness(s,dt,{distance:d,homeDistance:Math.hypot(e.fx-anchor[0],e.fy-anchor[1]),visible,detectable,
        aggressive:insideCamp&&!!e.agg&&host.aggro(),safe:!!host.safeGround?.(e)},p);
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
        if(oldPhase!=='chase'){e.pursuitAnchor=anchor.slice();host.noticed?.();host.combatSelect?.(e,true);}
        if(visible&&detectable)e.lastSeen=[P.fx,P.fy];
      }else{e.chase=0;e.engaged=false;e.hunt=false;e.alert=s.awareness>0?1:0;}
      if(s.phase==='return'){
        if(oldPhase!=='return'){s.hp=s.max;s.bleed=s.bleedTime=s.slow=s.slowTime=s.windup=0;e.lastSeen=null;host.combatReset?.(e);}
        e.returning=true;
      }else e.returning=false;
      if(s.phase==='chase'||s.phase==='return'){
        const oldWindup=s.windup;
        const attack=oldWindup?s.chargedAttack:LiveCombat.attacks.choose(p.attack,d);
        const range=attack?.range??p.range;
        const pattern=attack?attack.pattern:s.config.opponent?.pattern;
        const launches=attack&&['shot','line','mark'].includes(attack.type);
        const needsContact=!p.ranged&&range<=LiveCombat.RULES.meleeRange;
        const canAttack=s.phase==='chase'&&d<=range&&visible&&detectable&&(!needsContact||interactionDistance(e)<Infinity);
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
            if (typeof illustratedMouth === 'function') flight.artMouth = illustratedMouth(e);
            (map.creatureFlights??=[]).push(flight);
            if(typeof creatureRelease==='function')creatureRelease(e,attack);
          }else if(attack?.type==='cone'){
            if(typeof creatureBreath==='function')creatureBreath(e,attack,s.aim);
            if(visible&&detectable&&LiveCombat.hitsPattern(pattern,origin,s.aim,target))
              host.combatHit?.(e,s,{attack,round:s.round-1});
          }else if(LiveCombat.hitsPattern(pattern,origin,s.aim,target))host.combatHit?.(e,s);
        }else if(oldWindup&&!s.windup&&s.phase==='chase'){
          s.striking=.34;
          s.artReleased=false;
        }
        if(!oldWindup&&s.windup){
          s.chargedAttack=attack;
          s.windupTotal=s.windup=p.ranked?.windup??attack?.windup??s.windup;
          s.aim=LiveCombat.attacks.aim(attack,[e.fx,e.fy],targetPosition,lead);
        }
        if(map!==scene||host.combatRunning?.()===false)break;
        if(s.bleed>0&&s.bleedTime>0){s.bleedTick=(s.bleedTick||0)+dt;if(s.bleedTick>=1){s.bleedTick-=1;host.combatBleed?.(e,s.bleed);if(e.dead)continue;}}
        if(e.tx==null&&!(s.windup&&(pattern||attack))){
          e.livePathWait=Math.max(0,(e.livePathWait||0)-dt);
          if(!e.livePathWait){
            const target=s.phase==='return'?anchor:e.lastSeen||[P.fx,P.fy];
            e.livePathWait=.3;
            if(s.phase==='return'||!canAttack){
              const next=LiveCombat.pathStep([e.x,e.y],target,(x,y)=>blocked(x,y,e)||heroOverlaps(x,y),{
                range:s.phase==='return'?.4:p.range,maxNodes:1400,diagonals:true,edgeClear:creatureEdgeClear,
                visible:s.phase==='return'?()=>true:(x,y)=>clearSight(x,y,target[0],target[1])});
              if(next)combatMove(e,next,dt,p.speed*(1-s.slow));
            }
          }
        }else combatMove(e,null,dt,p.speed*(1-s.slow));
      }
    }
  }
  function combatLabels(o,ox0,oy0,z){
    if(!host.combatEnabled?.())return;
    const w=34*dpr,h=3*dpr;
    for(const e of map.ents){
      if(!combatEntity(e))continue;
      const screenX=(tallyView ? tallyView.projectX(e.fx+.5,e.fy+.5) : e.fx*T+8-ox0)*z;
      if(screenX<0||screenX>ov.width)continue;
      const [sx,sy]=tallyEffectPoint(e.fx,e.fy,36,ox0,oy0);
      const x=sx*z,y=sy*z;
      if(y<0||y>ov.height||!sight(e))continue;
      const s=combatState(e);if(!s||(!e.agg&&!s.awareness&&s.hp===s.max))continue;
      o.fillStyle='#101b24';o.fillRect(x-w/2-1,y-1,w+2,h*3+3);
      o.fillStyle='#b54646';o.fillRect(x-w/2,y,w*Math.max(0,s.hp/s.max),h);
      if(s.manaRecovery>0){
        o.fillStyle='#9bd9f2';o.fillRect(x-w/2,y+h*2,w*(1-s.manaRecovery/3),h);
      }else{
        o.fillStyle=s.phase==='chase'?'#ed844f':'#d7b15b';o.fillRect(x-w/2,y+h*2,w*s.awareness/100,h);
      }
    }
  }
