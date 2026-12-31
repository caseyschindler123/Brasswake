  const huntReserve=.70;
  function quarryFree(foe,hunter){
    return foe?.kind==='mon'&&!foe.dead&&!foe.hidden&&foe.dying==null&&!foe.tutorial&&!foe.lieutenant&&
      !foe.mastery&&!foe.deepBoss&&!foe.challengeBoss&&!foe.rankedOpponent&&!foe.pilgrimageSpectator&&
      !foe.inst?.lead&&!foe.inst?.lair&&!foe.terr?.lair&&!foe.busy&&!foe.engaged&&
      !foe.returning&&!foe.chase&&(!foe.npcHunter||foe.npcHunter===hunter)&&
      !foe.dungeonPursuit&&foe.combat?.phase!=='chase'&&foe.combat?.phase!=='return'&&!(foe.combat?.bleedTime>0)&&!host.combatSelected?.(foe);
  }

  // Count unclaimed monsters, including earlier reservations in this frame.
  // A cleared entrance is protected even when distant chambers are full.
  function findQuarry(a,e,site,look,transfer){
    const dungeon=a.scene&&adventurerDungeon(a.scene);
    const district=site.target.huntDistrict;
    let available=0,local=0,nearest=13,quarry=null;
    for(const other of map.ents){
      if(!dungeon&&other.terr!==site.target)continue;
      if(!quarryFree(other,e))continue;
      const profile=Dungeons.combatProfile(other);
      if(profile.special||!profile.hostile)continue;
      available++;
      if(dungeon&&other.huntDistrict!==district)continue;
      local++;
      if(!adventurerRisk(look,other,profile))continue;
      const distance=Math.hypot(other.fx-e.fx,other.fy-e.fy);
      if(distance>=nearest)continue;
      if(transfer&&(profile.id!==transfer.species||other.combat&&other.combat.hp!==other.combat.max||
          other.combat?.windup||other.combat?.manaRecovery||travelerOnScreen(other)))continue;
      if(clearSight(e.fx,e.fy,other.fx,other.fy)){
        nearest=distance;
        quarry=other;
      }
    }
    if(dungeon){
      if(available<=Math.ceil(dungeon.targets.length*huntReserve)||
          local<=Math.ceil(dungeon.districts.get(district)*huntReserve))return null;
    }else if(local<=Math.ceil(site.target.n/2))return null;
    return quarry;
  }

  // Map references and flights live only as long as their encounter. The
  // world roster owns its clock, identity and the one abstract health pool.
  const huntLinks=new WeakMap();
  const huntPosition=e=>[e.fx,e.fy];
  const huntOpen=()=>true;

  function endTravelerHunt(a){
    const q=a.quarry;
    if(!q)return;
    const link=huntLinks.get(q);
    // The search interval starts when prey is found. Combat consumes part
    // of the interval but never heals the traveler or skips the rest stop.
    a.search=Math.max(75,a.search-(q.last-q.start));
    delete a.quarry;
    huntLinks.delete(q);
    if(a.action?.target===q.id)TravelerTactics.cancel(a,link?.visible?
      (phase,action)=>travelerEffect(link.e,link.foe,phase,action):null);
    if(!link?.e)return;
    const {e,foe,state,flight}=link;
    if(flight)flight.done=true;
    if(e.quarry===foe)e.quarry=null;
    if(foe.npcHunter!==e)return;
    foe.npcHunter=null;
    if(state===foe.combat&&state.phase!=='chase'){
      state.windup=0;
      state.chargedAttack=null;
      state.aim=null;
    }
  }

  function remoteQuarry(target,opponent){
    const {role,circle,combat}=opponent;
    const p=LiveCombat.profile({role,circle,name:target.name});
    const attack=LiveCombat.attacks.select(target,opponent,p);
    if(attack)Object.assign(p,{attack,range:attack.range,windup:attack.windup,magic:attack.magic,
      ranged:attack.type!=='contact'});
    if(combat)Object.assign(p,{ranked:combat,speed:combat.speed,windup:combat.windup,
      recovery:combat.interval-combat.windup,magic:combat.magic});
    return p;
  }

  function linkQuarry(q,e,foe,opponent){
    let state,profile;
    if(e){
      if(!quarryFree(foe,e))return;
      state=combatState(foe);
      if(!state||!(state.hp>0))return;
      profile=state.profile;
      e.quarry=foe;
      foe.npcHunter=e;
      q.live=true;
    }else{
      profile=remoteQuarry(foe,opponent);
      const max=opponent.combat?.hp??opponent.fixedHealth??BattleRules.health(opponent.dangerCircle,opponent.mult);
      state=q.foe??={hp:max,max,round:0,mana:profile.ranked?.mana??null,windup:0,cooldown:0};
      if(state.max!==max||state.mana>(profile.ranked?.mana??0)||
          (state.mana===null)!==(profile.ranked?.mana==null)||state.manaRecovery>0&&!profile.ranked?.mana)return;
    }
    const link={foe,e,state,opponent,profile,generation:foe.lifeGeneration,random:()=>TravelerQuarry.random(q)};
    huntLinks.set(q,link);
    return link;
  }

  function huntAwayTarget(a,site){
    return a.scene?site.target:{...fieldTarget(site.target),kind:'mon'};
  }

  function startTravelerHunt(view,a,rt,sites,e,foe){
    const start=view.roster.clock,site=a.site;
    const target=foe||huntAwayTarget(a,sites[site]),opponent=Dungeons.combatProfile(target);
    const q={world:a.seed,id:TravelerQuarry.key(a,start),site,species:opponent.id,start,last:start,
      turn:start+.35,counter:start+.35,gap:2.5,rng:Math.floor(Adventurers.roll(a,Math.floor(start*1000)+site)*4294967296)};
    a.search=75+TravelerQuarry.random(q)*60;
    a.site=(site+1)%sites.length;
    rt.scouting=0;
    if(!adventurerRisk(rt.look,target,opponent)||target.inst?.lead||target.terr?.lair)return;
    const link=linkQuarry(q,e,target,opponent);
    if(!link)return;
    if(e)q.counter=start+Math.max(.35,link.state.cooldown||0);
    a.quarry=q;
  }

  function huntLegal(a,q,link){
    const {e,foe,state,generation}=link;
    return a.quarry===q&&a.hp>0&&state.hp>0&&(!e||e.quarry===foe&&foe.npcHunter===e&&
      foe.combat===state&&foe.lifeGeneration===generation&&quarryFree(foe,e));
  }

  function mountQuarry(a,q,rt,site,e,old){
    const foe=findQuarry(a,e,site,rt.look,q);
    const live=foe&&combatState(foe);
    if(!live||live.hp!==live.max||live.max!==old.state.max||live.profile.ranked?.key!==old.profile.ranked?.key||
        live.profile.ranked&&live.mana!==live.profile.ranked.mana)return false;
    const link=linkQuarry(q,e,foe,Dungeons.combatProfile(foe));
    if(!link)return false;
    if(live.hp>old.state.hp)host.wildDamage?.(foe,live,live.hp-old.state.hp);
    // Keep the physical slot and life. Project committed aim from the line
    // of engagement onto the new bearing without retargeting a missed shot.
    const rotate=x=>[e.fx+(foe.fx-e.fx)*x/q.gap,e.fy+(foe.fy-e.fy)*x/q.gap];
    const s=old.state;
    for(const k of ['hp','mana','round','windup','cooldown','slow','slowTime','controlImmune','exposed','manaRecovery']){
      if(s[k]!=null)live[k]=s[k];
    }
    if(s.windup>0){
      live.windupTotal=s.windupTotal;
      live.chargedAttack=old.attack;
      live.aim=rotate(old.aim[0]);
      link.aim=live.aim;
      link.attack=old.attack;
    }
    const action=a.action;
    if(action?.target===q.id){
      [action.x,action.y]=rotate(action.x);
      [action.tx,action.ty]=rotate(action.tx);
    }
    if(old.flight){
      const flight=old.flight;
      flight.origin=rotate(flight.origin[0]);
      flight.at=rotate(flight.at[0]);
      flight.end=rotate(flight.end[0]);
      flight.source=foe;
      flight.state=live;
      link.flight=flight;
    }
    delete q.foe;
    return true;
  }

  function hurtQuarry(view,a,q,link,damage,def,action){
    if(!huntLegal(a,q,link))return;
    const {foe,opponent,state:s,profile:p,e}=link;
    const spell=def.discipline==='magery',rank=p.ranked;
    const intent=BattleRules.intent({role:opponent.role,magic:p.magic,circle:opponent.circle},s.round);
    const pierce=['pierce','expose'].includes(def.effect)||s.exposed>0;
    const block=rank?(1-BattleRules.rankMitigation(pierce?0:rank.armor,rank.ward,spell))*
      (pierce||spell?1:intent.physicalArmor):pierce?1:spell?(p.magic?.85:1):(opponent.role==='armored'?.8:1)*intent.physicalArmor;
    const net=Math.round(damage*block*LiveCombat.reaction(foe,def.element).factor);
    const before=s.hp;
    action.damage=Math.max(0,Math.min(before,net));
    s.hp=Math.min(s.max,Math.max(0,before-net));
    if(e&&s.hp<=0&&a.scene&&!host.adventurerDefeat?.(foe)){
      s.hp=before;
      action.damage=0;
      endTravelerHunt(a);
      return;
    }
    if(e&&net>0){
      s.hp=before;
      host.wildDamage?.(foe,s,Math.min(before,net));
      s.hp=Math.max(0,before-net);
    }
    if(e&&link.visible)FX.hit(foe,net>0?'−'+Math.min(net,before):net<0?'+'+(s.hp-before):'miss',spell?'#a4d8ff':'#e8be8a');
    if(s.hp<=0){
      // Break the claim before any externally observable loot or save callback.
      endTravelerHunt(a);
      const loot=host.adventurerLoot(foe,p,a);
      if(e){
        corpse(foe,loot);
        e.toCollect=foe;
      }else Adventurers.receive(a,loot);
      travelerEvent(view.roster,a,'kill',!!e);
      return;
    }
    if(net<=0)return;
    if(def.effect==='slow'){s.slow=LiveCombat.RULES.maxSlow*action.quality;s.slowTime=4*action.quality;}
    if(def.effect==='expose')s.exposed=4*action.quality;
    if((def.effect==='interrupt'||def.id==='fencing.stop-thrust')&&s.windup>0&&
        (!rank||rank.danger==='routine')&&LiveCombat.interrupt(s,def.id==='fencing.stop-thrust'?.65:1.1)){
      q.counter=q.last+s.cooldown;
    }
  }

  function hurtHunter(view,a,q,rt,link,attack,connected){
    if(!huntLegal(a,q,link))return;
    const {e,profile:p,opponent,state:s,foe,random}=link,rank=p.ranked;
    const magic=attack?.magic??p.magic;
    const intent=BattleRules.intent({role:opponent.role,magic,circle:opponent.circle},s.round-1);
    const odds=rank?BattleRules.rankAccuracy(rank.rank,rt.look.skill,opponent.dangerCircle,intent.accuracy):
      BattleRules.enemyHit(rt.look.skill,opponent.diff,intent.accuracy);
    let damage=0;
    if(connected&&intent.swings&&random()*100<odds){
      const roll=rank?rank.low+Math.floor(random()*(rank.high-rank.low+1)):
        6+Math.floor(random()*5)+2*opponent.dangerCircle;
      const raw=Math.max(1,Math.round(roll*intent.damage*(attack?.power??1)));
      damage=TravelerTactics.defend(a,q.last,raw,{discipline:magic?'magery':'swords'},
        link.visible?(phase,action)=>travelerEffect(e,foe,phase,action):null);
      if(intent.manaDrain)a.mana=Math.max(0,a.mana-intent.manaDrain);
      a.hp=Math.max(0,a.hp-damage);
      // Learn only from blows this life has actually taken in this fight.
      // A wounded foe can still finish a hunter with one more heavy hit.
      q.danger=Math.max(q.danger||0,damage);
    }
    if(e&&link.visible)FX.hit(e,damage?'−'+damage:'miss','#e8be8a',!!attack,false,false,foe,magic);
    if(!a.hp){endTravelerHunt(a);travelerDeath(view,a,e);}
  }

  function moveHunter(q,link,result,dt,speed){
    const {e,foe}=link,back=result.kind==='retreat';
    if(!e){
      q.gap=back?Math.min(result.range,q.gap+1):Math.max(1,result.range,q.gap-1);
      return;
    }
    if(e.tx!=null||link.walkAfter>q.last)return;
    link.walkAfter=q.last+.3;
    const blockedStep=(x,y)=>blocked(x,y,e)||heroOverlaps(x,y);
    const next=back?D4.map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>
      !blockedStep(x,y)&&creatureEdgeClear(e.x,e.y,x,y)&&
      Math.hypot(foe.x-x,foe.y-y)>LiveCombat.distance(e,foe)&&clearSight(x,y,foe.x,foe.y)):
      LiveCombat.pathStep(pointOf(e),pointOf(foe),blockedStep,
        {range:1.05,maxNodes:170,edgeClear:creatureEdgeClear});
    if(next)combatMove(e,next,dt,2.75*speed);
    if(next||back)link.stuck=null;
    else link.stuck??=q.last;
  }

  function hunterTurn(view,a,q,rt,link,dt){
    const {foe,opponent,state:s,profile:p,e}=link;
    if(e?.tx!=null&&!a.action){q.turn=q.last+.08;return;}
    const source=e?{x:e.fx,y:e.fy}:{x:0,y:0};
    const target={id:q.id,life:0,x:e?foe.fx:q.gap,y:e?foe.fy:0,hp:s.hp,maxHp:s.max,
      ranked:!!p.ranked,danger:opponent.dangerCircle,skill:p.ranked?.rank??Adventurers.huntRank(opponent),
      casting:s.windup>0,magic:p.magic};
    if(e&&foe.tx!=null){
      const scale=p.speed*(1-(s.slow||0))/(Math.hypot(foe.tx-foe.fx,foe.ty-foe.fy)||1);
      target.vx=(foe.tx-foe.fx)*scale;
      target.vy=(foe.ty-foe.fy)*scale;
    }
    const result=TravelerTactics.step(a,{now:q.last,look:rt.look,source,target,trace:view.travelerTrace,encounter:q.id,monster:true,random:link.random,
      legal:()=>huntLegal(a,q,link),clear:e?clearSight:huntOpen,
      hit:(damage,def,action)=>hurtQuarry(view,a,q,link,damage,def,action),
      emit:(phase,action)=>{
        if(!e)return;
        if(phase==='commit')faceActor(e,foe.fx-e.fx,foe.fy-e.fy);
        if(link.visible)travelerEffect(e,foe,phase,action);
      }});
    if(!a.quarry)return;
    q.turn=Math.max(q.last+.01,result.next);
    if(result.kind==='flee'){
      // A tactical escape still leaves the rest of the expedition available.
      // A serious injury or a full pack separately sends the hunter home.
      endTravelerHunt(a);
    }else if(result.kind==='approach'||result.kind==='retreat'){
      const speed=TravelerTactics.speed(a,q.last);
      moveHunter(q,link,result,dt,speed);
      if(!e)q.turn=q.last+1/(2.75*speed);
      if(link.stuck!=null&&q.last-link.stuck>2)endTravelerHunt(a);
    }
  }

  function stepHuntFlight(view,a,q,rt,link,dt){
    const {flight,e}=link;
    if(!flight)return;
    if(e&&link.visible&&!flight.painted){
      (map.creatureFlights??=[]).push(flight);
      flight.painted=true;
    }
    const result=LiveCombat.attacks.advance(flight,dt,e?huntPosition(e):[0,0],e?clearSight:huntOpen);
    if(!result)return;
    flight.done=true;
    link.flight=null;
    if(e&&link.visible)creatureImpact(flight);
    hurtHunter(view,a,q,rt,link,flight.attack,result==='hit');
  }

  function quarryTurn(view,a,q,rt,link,dt){
    const {e,foe,state:s,profile:p,opponent}=link;
    const attack=s.windup?link.attack:LiveCombat.attacks.choose(p.attack,e?LiveCombat.distance(e,foe):q.gap,s);
    const range=attack?.range??p.range;
    const origin=e?huntPosition(foe):[q.gap,0],target=e?huntPosition(e):[0,0];
    const visible=!e||clearSight(...origin,...target);
    const reachable=visible&&(e?LiveCombat.distance(e,foe):q.gap)<=range;
    const mana=LiveCombat.enemyManaCost(attack,p);
    if(s.windup>0){
      const launches=attack&&['shot','mark','line'].includes(attack.type);
      s.windup=0;
      s.round++;
      s.cooldown=p.recovery;
      q.counter=q.last+p.recovery;
      if(!launches&&attack?.type!=='cone'&&!reachable){
        if(e&&link.visible)FX.hit(e,'miss','#cfd6d8');
        return;
      }
      if(mana)s.mana-=mana;
      if(e){s.striking=.34;s.artReleased=true;}
      if(launches){
        const flight=link.flight=LiveCombat.attacks.release(attack,origin,link.aim,foe,s);
        flight.traveler=true;
        if(e&&link.visible){
          if(typeof illustratedMouth==='function')flight.artMouth=illustratedMouth(foe);
          creatureRelease(foe,attack);
        }
      }else{
        if(e&&link.visible){
          if(attack?.type==='cone')creatureBreath(foe,attack,link.aim);
          else FX.swing(foe,e,attack?.magic?'spell':'hit');
        }
        hurtHunter(view,a,q,rt,link,attack,visible&&
          LiveCombat.hitsPattern(attack?.pattern||opponent.pattern,origin,link.aim,target));
      }
      return;
    }
    if(!reachable){
      const speed=p.speed*(1-(s.slow||0));
      q.counter=q.last+(e?.3:1/speed);
      if(e){
        if(foe.tx==null){
          const next=LiveCombat.pathStep(pointOf(foe),pointOf(e),(x,y)=>blocked(x,y,foe)||heroOverlaps(x,y),
            {range:1.01,maxNodes:140,edgeClear:creatureEdgeClear});
          if(next)combatMove(foe,next,dt,speed);
        }
      }else q.gap=Math.max(1,q.gap-1);
      return;
    }
    if(LiveCombat.recoverEnemyMana(s,0,p,mana,true)){
      q.counter=q.last+s.manaRecovery;
      return;
    }
    if(e)faceActor(foe,e.fx-foe.fx,e.fy-foe.fy);
    s.windupTotal=s.windup=p.ranked?.windup??attack?.windup??p.windup;
    link.attack=attack;
    link.aim=LiveCombat.attacks.aim(attack,origin,target);
    if(e){s.chargedAttack=attack;s.aim=link.aim;}
    q.counter=q.last+s.windup;
  }

  const huntCaution={fearless:.92,brave:1,pragmatic:1.1,cautious:1.2,cowardly:1.3};
  function huntBeat(view,a,q,rt,link,now){
    const dt=now-q.last,s=link.state;
    q.last=now;
    if(s.manaRecovery>0){
      // An absolute deadline such as 5.6 - 2.6 can leave a fraction too
      // small to advance this clock. Settle the remaining time exactly.
      const remaining=s.manaRecovery-dt;
      LiveCombat.recoverEnemyMana(s,now+remaining<=now?s.manaRecovery:dt,link.profile,0,false);
    }
    // The creature never enters the hero chase loop. Age control effects
    // with the live rule and advance its own windup on the encounter clock.
    LiveCombat.advanceEnemy(s,dt,{},link.profile);
    if(s.striking>0)s.striking=Math.max(0,s.striking-dt);
    if(s.windup>0&&q.counter>now)s.windup=q.counter-now;
    if(s.cooldown>0)s.cooldown=Math.max(0,s.cooldown-dt);
    if(link.flight)stepHuntFlight(view,a,q,rt,link,dt);
    if(!a.quarry)return;
    const withdraw=q.danger&&a.hp<=q.danger*(huntCaution[rt.look.disposition]??1.1)&&
      !link.flight&&q.counter-now<=1;
    if(q.turn<=now&&(a.action||!withdraw))hunterTurn(view,a,q,rt,link,dt);
    if(withdraw&&!a.action)return endTravelerHunt(a);
    if(a.quarry&&q.counter<=now)quarryTurn(view,a,q,rt,link,dt);
  }

  function advanceTravelerHunt(view,a,rt,sites,e){
    const q=a.quarry,site=sites[q.site],now=view.roster.clock;
    if(!site||!TravelerQuarry.matches(a,q)||q.last>now)return endTravelerHunt(a);
    let link=huntLinks.get(q);
    if(!link&&!q.live){
      const foe=huntAwayTarget(a,site),opponent=Dungeons.combatProfile(foe);
      if(q.species===opponent.id&&adventurerRisk(rt.look,foe,opponent)&&walkDistance(a.at,site.at)<=1)
        link=linkQuarry(q,null,foe,opponent);
    }
    if(!link||!huntLegal(a,q,link)||q.live&&e!==link.e)return endTravelerHunt(a);
    if(!q.live){
      // At most one roster visit's work. Preserve overdue deadlines for
      // the next visit instead of discarding a hit on a slow frame.
      for(let budget=e?64:20;budget>0;budget--){
        const next=Math.min(q.turn,q.counter,link.flight?q.last+.15:Infinity);
        if(next>now)break;
        huntBeat(view,a,q,rt,link,next);
        if(!a.quarry)return;
      }
      if(!e||Math.min(q.turn,q.counter)<=now)return;
      if(link.flight&&now>q.last)huntBeat(view,a,q,rt,link,now);
      if(!a.quarry)return;
      if(!mountQuarry(a,q,rt,site,e,link))return endTravelerHunt(a);
      link=huntLinks.get(q);
    }
    if(now<=q.last)return;
    link.visible=travelerOnScreen(e)&&travelerOnScreen(link.foe);
    huntBeat(view,a,q,rt,link,now);
  }

  function travelerHunt(view,a,rt,stop,e,dt){
    const look=rt.look;
    const retreatAt=look.hp*({fearless:.06,brave:.12,pragmatic:.18,cautious:.24,cowardly:.30}[look.disposition]??.18);
    a.hunt=Math.max(0,a.hunt-dt);
    if(!a.hunt||a.hp<=retreatAt||a.bag.length>=Adventurers.capacity||
        a.bag.some(g=>g.item&&['epic','legendary'].includes(g.item.rarity))){
      travelerRetreat(a,rt,e);
      return;
    }
    const sites=stop.sites;
    if(!sites[a.site])a.site=0;
    const site=sites[a.site];
    if(a.quarry){
      advanceTravelerHunt(view,a,rt,sites,e);
      return;
    }
    let foe=e?.quarry;
    if(foe&&!quarryFree(foe,e)){
      travelerRelease(e);
      foe=null;
    }
    if(!foe){
      if(a.search>0){
        a.search=Math.max(0,a.search-dt);
        a.hp=Math.min(look.hp,a.hp+dt*look.hp/100);
        a.mana=Math.min(look.mana,a.mana+dt*look.mana/90);
        return;
      }
      if(e&&walkDistance(a.at,pointOf(e))){a.at=pointOf(e);rt.path=null;}
      if(!rt.scouting&&walkDistance(a.at,site.at)>1){
        travelerWalk(view,a,rt,{...site,scene:a.scene,action:'hunt'},e,dt);
        return;
      }
      rt.path=null;
      if(!e){
        startTravelerHunt(view,a,rt,sites,null,null);
        return;
      }
      e.mounted=false;
      rt.scout=(rt.scout||0)-dt;
      if(rt.scout>0)return;
      foe=findQuarry(a,e,site,look);
    }
    if(!foe){
      rt.scouting=(rt.scouting||0)+1;
      if(rt.scouting>4){
        rt.scouting=0;
        a.site=(a.site+1)%sites.length;
        a.search=sites.length>1?6:30;
      }else{
        const style=a.scene?rt.style:null;
        const spots=D4.filter(([dx,dy])=>npcStepClear(e,dx,dy)&&
          walkDistance([e.x+dx,e.y+dy],site.at)<=(style?.radius??5));
        const turn=style?DungeonMovement.scout(map,e,spots,style):
          spots.find(([dx,dy])=>e.dir===LiveCombat.heading(dx,dy))||spots[0];
        if(style)e.scoutStep=turn;
        if(turn)travelerStride(e,[e.x+turn[0],e.y+turn[1]],dt,2.3);
        rt.scout=style?style.scout*(1+Math.random()*.6):1.2+Math.random()*1.6;
      }
      return;
    }
    startTravelerHunt(view,a,rt,sites,e,foe);
  }
