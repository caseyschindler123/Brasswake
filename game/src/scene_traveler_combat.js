  // Traveler input is limited to the observed target and the public law
  // state. Never create a player exchange or spend a household allowance.
  function travelerAttack(view,a,rt,e,target,pursuit){
    const now=view.roster.clock, person=target||P, ref=host.humanRef(target);
    const victim=target?.adventurer, look=target?.travelerProfile;
    const seen=rt.aim;
    const same=seen?.id===ref.id&&seen.life===ref.life;
    if(same&&now<seen.next&&(!a.action||now<(a.action.released?a.action.impact:a.action.release)))
      return seen.decision;
    const position={x:person.fx,y:person.fy};
    const elapsed=same?now-seen.time:0;
    const vitality=target?{hp:victim?.hp??target.combat?.hp,maxHp:look?.hp??target.combat?.max}:host.travelerVitality();
    const opponent={...position,...vitality,id:ref.id,life:ref.life,level:ref.level,skill:look?.skill,
      gear:look?.gear,casting:!!(victim?.action&&!victim.action.released),
      vx:elapsed>0?(position.x-seen.x)/elapsed:0,vy:elapsed>0?(position.y-seen.y)/elapsed:0};
    const legal=(def,action)=>{
      if(ref.dead||!travelerSight(e,target))return false;
      const facts=host.humanFacts(e,target);
      if(facts.protected)return false;
      if(pursuit)return a.pursuit?.uid===host.adventurerTarget()&&a.pursuit.until>now;
      const gate=CriminalLaw.eligibility(host.humanLaw(),host.humanRef(e),ref,facts);
      return gate.ok&&(!action?.incident||gate.active?.id===action.incident);
    };
    const decision=TravelerTactics.step(a,{now,look:rt.look,source:{x:e.fx,y:e.fy},target:opponent,
      hero:!target,pursuit,noFlee:pursuit,noRetreat:pursuit,clear:clearSight,legal,
      trace:view.travelerTrace,encounter:ref.id,
      commit(def,action){
        if(def.target!=='enemy'||pursuit)return true;
        if(!host.humanIntent(e,target,'attack',{damage:0,def}))return false;
        const incident=CriminalLaw.incident(host.humanLaw(),host.humanRef(e),ref,host.humanFacts(e,target).scene);
        if(!incident)return false;
        action.incident=incident.id;
        return true;
      },
      hit(damage,def,action){
        const casting=def.discipline==='magery';
        action.damage=pursuit?host.adventurerStrike(e,rt.look,casting,damage):
          host.humanIntent(e,target,'attack',{damage,casting,def})?.damage||0;
      },
      emit(phase,action){
        if(phase==='commit')faceActor(e,person.fx-e.fx,person.fy-e.fy);
        travelerEffect(e,target,phase,action);
      }});
    rt.aim={...position,time:now,id:ref.id,life:ref.life,decision,next:Math.min(now+.16,decision.next)};
    return decision;
  }

  function travelerOnScreen(e){
    return !!e&&streetInView(e)&&sight(e);
  }

  function cancelTravelerEffect(e,action){
    if(e.attack?.traveler===action)delete e.attack;
    if(e.react?.traveler===action)delete e.react;
    if(slashes.length)slashes=slashes.filter(s=>s.traveler!==action);
  }

  // A player can first see an actor after the cast began. Reconstruct only
  // the remaining visual phase, without a second spend, sound or hit.
  const shownTravelerPhase=new WeakMap();
  function resumeTravelerEffect(view,e,action){
    const phase=action.released?'release':'commit',shown=shownTravelerPhase.get(e);
    if(shown?.action===action&&shown.phase===phase)return;
    const now=view.roster.clock;
    if(now>=(action.released?action.impact:action.release)||!travelerOnScreen(e))return;
    let target=null;
    if(action.target.startsWith('n:')){
      target=view.actors.get(Number(action.target.slice(2)));
      if(!target||target.adventurer.life!==action.life)return;
    }else if(action.target.startsWith('hunt:')){
      if(e.adventurer.quarry?.id!==action.target||!e.quarry)return;
      target=e.quarry;
    }else if(!action.target.startsWith('p:'))return;
    travelerEffect(e,target,phase,action,now);
  }

  function travelerEffect(e,target,phase,action,resumeAt){
    if(phase==='cancel')return cancelTravelerEffect(e,action);
    // Two mages can cast the same spell in either order. Match on object
    // identity, so cancelling one cannot clear the other or the hero.
    if((resumeAt!=null||phase!=='commit')&&slashes.length)slashes=slashes.filter(s=>s.traveler!==action);
    if(!travelerOnScreen(e))return;
    const def=Techniques.get(action.id), self=def.target==='self', person=self?e:target||P;
    if(person!==P&&!self&&!sight(person))return;
    const magic=def.discipline==='magery',kind=magic?'spell':def.discipline;
    const point={x:action.tx,y:action.ty};
    const elapsed=resumeAt==null?0:Math.max(0,resumeAt-(phase==='release'?action.release:action.start));
    if(phase==='commit'||phase==='release')shownTravelerPhase.set(e,{action,phase});
    if(phase==='commit'){
      const duration=Math.max(.4,action.release-action.start+.18);
      const guard=self&&!magic;
      playHumanAction(e,person,guard?'guard':magic?'cast':'attack',duration*1000,kind,def);
      const pose=guard?e.react:e.attack;
      if(pose){pose.traveler=action;pose.until-=elapsed*1000;}
    }
    if(phase==='release'&&resumeAt==null)host.travelerSound?.(def.id,magic?'basic.magery':'hit');
    const stage=phase==='commit'?'cast':phase==='release'?'flight':'impact';
    const cue=phase!=='miss'&&CombatVisuals.cue(stage,action,point,
      {...def,cast:action.release-action.start,travel:action.impact-action.release});
    if(cue){
      cue.traveler=action;
      cue.t=elapsed;
      cue.facing=DIRV[e.dir]||DIRV.f;
      slashes.push(cue);
    }
    if(phase==='heal')FX.hit(e,'+'+action.heal,'#9be0da',true);
    else if(phase==='miss')FX.hit(self?e:target||'me','miss','#f1ce86',true);
    else if(phase==='impact'&&!self&&(!target||target.adventurer||target.watchId)){
      const n=action.damage;
      FX.hit(target||'me',n?'−'+n:'blocked',n?'#f08070':'#f1ce86',true,false,false,e,magic);
    }
  }
