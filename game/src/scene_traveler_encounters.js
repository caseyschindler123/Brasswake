  // A fight belongs to the roster. The view owns only the lookup, transient
  // route samples and actors. No detached actor is ever passed as a player.
  const travelerCombatSteps=new WeakMap(),endingTravelerDuels=new WeakMap();
  function travelerInEncounter(view,a){
    return !!view.duels?.owners.has(a.id);
  }
  function travelerEncounterClose(view,a){
    if(!view.duels?.rows.length)return;
    const row=view.duels.owners.get(a.id);
    return row?view.duels.visible.has(row):undefined;
  }
  function duelAvailable(a){
    return TravelerEncounters.available(a)&&!(typeof pokerSeated==='function'&&pokerSeated(a))&&
      restingTravelers.get(a)?.visit!=='poker';
  }
  function duelLook(view,a){
    return view.runtime.get(a.id)?.look||Adventurers.describe(a);
  }
  function duelRef(view,a){
    const {level,role}=duelLook(view,a);
    return {id:'n:'+a.id,life:a.life,role,level,dead:!a.hp};
  }
  function duelFacts(view,a,b){
    const e=view.actors.get(a.id),target=view.actors.get(b.id);
    if(e&&target&&travelerEncounterClose(view,a)!==false){
      const local=host.humanFacts(e,target);
      // Shelter protects the hero. It cannot clear a pursuit on the street.
      if(!local.protected||!travelerInEncounter(view,a))return {...local,local:true};
    }
    const [x,y]=a.at,i=y*world.w+x;
    const watch=!a.scene&&!world.blackwake?.townCells.has(i)&&
      !!(Geography.inTown(x,y)||world.townPublic?.[i]||world.publicVenueDistrict?.has(i));
    return {scene:a.scene?'dungeon:'+(1+Math.floor((a.scene-1)/4))+':'+Adventurers.depth(a.scene):'surface',
      protected:a.scene!==b.scene||a.scene===1||!duelAvailable(a)||!duelAvailable(b),
      watch,warrant:duelLook(view,a).role==='hunter'&&!!CriminalLaw.warrantFor(host.humanLaw(),duelRef(view,b))};
  }
  function duelGround(scene){
    return scene?expeditionMaps.get(scene):world;
  }
  function duelTile(m,x,y){
    if(!m||x<1||y<1||x>=m.w-1||y>=m.h-1)return false;
    const i=y*m.w+x;
    return m!==world?!m.solid[i]:!m.doorApproaches?.has(i)&&!m.stairApproaches?.has(i)&&
      !m.estates?.building.has(i)&&!m.venueRoofs?.has(i)&&chartRouteOpen(m,x,y);
  }
  // Require a ground connection as well as a view. A visible traveler on
  // another river bank or on another side of a closed gate is not a contact.
  function duelLine(scene,x,y,u,v){
    const m=duelGround(scene);
    return !!m&&surfaceEntranceClear(m,x,y,u,v,.015)&&
      LiveCombat.clearLine(x,y,u,v,(tx,ty)=>!duelTile(m,tx,ty));
  }
  function releaseForDuel(view,a,row){
    const rt=view.runtime.get(a.id),e=view.actors.get(a.id);
    if(a.quarry)endTravelerHunt(a);
    if(e){
      travelerRelease(e);
      endTownVisit(e);
      e.toCollect=null;
      e.mounted=false;
      if(e.tx!=null){
        const m=row.members.find(m=>m.id===a.id);
        const speed=ActorRig.speed(true),distance=Math.hypot(e.tx-e.fx,e.ty-e.fy);
        m.next=Math.max(m.next,view.roster.clock+distance/speed);
        travelerCombatSteps.set(m,{from:[e.fx,e.fy],to:[e.tx,e.ty],start:view.roster.clock,
          end:view.roster.clock+distance/speed,speed});
      }else a.at=pointOf(e);
    }
    restingTravelers.delete(a);
    if(rt){
      pauseTravelerRoute(rt);
      rt.credit=0;
      rt.engagement=null;
      rt.evading=null;
    }
    const queue=view.pendingWalks;
    const ix=queue.findIndex(work=>work.a===a);
    if(ix>=0){
      queue[ix].job?.cancel();
      queue.splice(ix,1);
      view.routeStats.stale++;
    }
    view.duels.owners.set(a.id,row);
    view.last[a.id]=view.roster.clock;
  }
  function enlistTraveler(view,row,a){
    if(row.members.length>=4||!duelAvailable(a)||travelerInEncounter(view,a)||a.scene!==row.scene)return false;
    row.members.push(TravelerEncounters.member(a,view.roster.clock+.4));
    releaseForDuel(view,a,row);
    if(view.encounterStats)view.encounterStats.assists++;
    return true;
  }
  function adoptTravelerEncounter(view,a,b,engagement){
    const state=view.duels;
    if(!state)return false;
    const rt=view.runtime.get(a.id),law=host.humanLaw();
    if(rt)rt.engagement=null;
    if(travelerInEncounter(view,a)||a===b||!duelAvailable(a)||!duelAvailable(b)||
        a.scene!==b.scene||host.travelerCombatAllowed?.()===false)return true;
    const facts=duelFacts(view,a,b),source=duelRef(view,a),target=duelRef(view,b);
    if(!CriminalLaw.eligibility(law,source,target,facts).ok)return true;
    const active=state.owners.get(b.id);
    if(active){
      const incident=law.incidents.find(i=>i.id===active.incident&&i.until>law.clock&&
        CriminalLaw.same(i.attacker,target)&&i.helpers.some(h=>CriminalLaw.same(h,source)));
      if(incident)enlistTraveler(view,active,a);
      return true;
    }
    const {clock}=view.roster;
    const id=view.roster.encounterSerial=(view.roster.encounterSerial||0)+1;
    const row={id,scene:a.scene,seed:a.seed,rng:Math.floor(Adventurers.roll(a,1903+id+b.id)*4294967296),
      start:clock,demand:engagement.action==='shakedown',incident:0,
      members:[TravelerEncounters.member(a,clock+.55),TravelerEncounters.member(b,clock+.75)]};
    if(engagement.flee)row.members[0].flee=true;
    if(view.actors.has(a.id)||view.actors.has(b.id))state.visible.add(row);
    state.rows.push(row);
    releaseForDuel(view,a,row);
    releaseForDuel(view,b,row);
    // The travel scheduler can put two offscreen travelers on one route
    // cell. Separate on foot before either can strike or collect a payment.
    if(!walkDistance(a.at,b.at)&&!duelStep(view,row,a,row.members[0],view.actors.get(a.id),
        {x:b.at[0],y:b.at[1]},true,clock)){
      closeDuel(view,row,'escape');
      return true;
    }
    const stats=view.encounterStats;
    if(!stats)return true;
    stats.starts++;
    if(row.scene)stats.dungeon++;
    else if(Geography.inTown(...a.at))stats.town++;
    else stats.road++;
    stats.peak=Math.max(stats.peak,state.rows.length);
    return true;
  }

  // One sample per traveler and one bucket per occupied area. Movement work
  // already runs in batches. No additional traversal of a region or route.
  const contactBucket=(scene,x,y)=>scene*65536+Math.floor(y/16)*256+Math.floor(x/16);
  function nearbyTravelers(view,a,visit){
    const key=contactBucket(a.scene,...a.at);
    for(let j=-256;j<=256;j+=256)for(let i=-1;i<=1;i++){
      const occupants=view.duels.cells.get(key+j+i);
      if(occupants)for(const sample of occupants){
        const b=view.roster.people[sample.id];
        if(a===b||b.life!==sample.life||b.scene!==a.scene||sample.end<view.roster.clock-5||
          view.actors.has(b.id)||travelerInEncounter(view,b)||!duelAvailable(b)||
          b.at[0]!==sample.x||b.at[1]!==sample.y)continue;
        visit(b,sample);
      }
    }
  }
  function distantMotive(view,a,b){
    if(a.id<144)return false;
    const look=duelLook(view,a),role=look.role,other=duelRef(view,b);
    if(role==='hunter')return !!CriminalLaw.warrantFor(host.humanLaw(),other);
    if(role!=='bandit'&&role!=='murderer'||CriminalLaw.murderProtected(other.level))return false;
    const route=view.runtime.get(a.id)?.route;
    if(role==='bandit'){
      if(a.scene||Geography.inTown(...a.at,2)||candidateDemand(host.humanLaw(),duelRef(view,a),other)||
        other.level<look.level-20&&Adventurers.roll(a,347)<.88)return false;
    }else if((route?route[a.leg]?.intent||route[a.leg-1]?.intent:Adventurers.outing(a,[]).intent)!=='huntPeople'||
      !a.scene&&Geography.inTown(...a.at,1))return false;
    return other.role==='adventurer'||other.role==='hunter'||role==='murderer'&&
      ['bandit','thief'].includes(other.role)&&Adventurers.roll(a,1000+b.id)<.18;
  }
  function indexTravelerContact(view,a){
    const state=view.duels;
    if(!state||state.paused||view.actors.has(a.id)||travelerInEncounter(view,a)||
        view.pendingWalks.at(-1)?.a===a)return;
    const prev=state.samples[a.id],clock=view.roster.clock;
    const eligible=duelAvailable(a)&&duelGround(a.scene);
    const key=eligible?contactBucket(a.scene,...a.at):null;
    if(prev&&prev.key!==key){
      const cell=state.cells.get(prev.key);
      cell.delete(prev);
      if(!cell.size)state.cells.delete(prev.key);
      state.samples[a.id]=null;
    }
    if(!eligible)return;
    const [x,y]=a.at;
    const elapsed=prev&&prev.scene===a.scene&&prev.life===a.life?clock-prev.end:0;
    const span=elapsed>0&&Math.hypot(x-prev.x,y-prev.y)<=elapsed*5+1?elapsed:0;
    const sample=prev||{id:a.id};
    sample.vx=span?(x-prev.x)/span:0;
    sample.vy=span?(y-prev.y)/span:0;
    sample.start=clock-span;sample.end=clock;
    sample.life=a.life;sample.scene=a.scene;sample.x=x;sample.y=y;
    if(sample.key!==key){
      sample.key=key;
      state.samples[a.id]=sample;
      if(!state.cells.has(key))state.cells.set(key,new Set());
      state.cells.get(key).add(sample);
    }
    if(clock<state.nextScan[a.id]||state.backlog||!view.runtime.has(a.id))return;
    state.nextScan[a.id]=clock+1.8;
    // Check both directions. The second walker may be a victim who passed
    // a waiting attacker since the attacker's last distant update.
    const stats=view.encounterStats;
    let chosen,nearest=16;
    nearbyTravelers(view,a,(b,other)=>{
      if(a.id<144&&b.id<144)return;
      const d=Math.hypot(x-other.x,y-other.y);
      if(d>=nearest||d>PERCEPTION_RANGE&&!TravelerEncounters.crossed(sample,other,PERCEPTION_RANGE))return;
      const from=distantMotive(view,a,b)?a:distantMotive(view,b,a)?b:null;
      if(!from)return;
      const to=from===a?b:a;
      if(from.targetMemory?.some(r=>r.until>clock&&r.person==='n:'+to.id))return;
      if(stats)stats.contacts++;
      if(!duelTile(duelGround(a.scene),x,y)||!duelLine(a.scene,x,y,other.x,other.y)){
        if(stats)stats.blocked++;
        return;
      }
      nearest=d;
      chosen={from,to};
    });
    if(!chosen)return;
    const {from,to}=chosen,look=duelLook(view,from);
    from.targetMemory=[...(from.targetMemory||[]).filter(r=>r.until>clock),
      {person:'n:'+to.id,until:clock+80}].slice(-4);
    if(look.role==='murderer'&&Adventurers.roll(from,1203+to.id+Math.floor(clock/80))>=
      Adventurers.murderChance(look,duelLook(view,to).level)){
      if(stats)stats.declined++;
      return;
    }
    adoptTravelerEncounter(view,from,to,{action:look.role==='bandit'?'shakedown':'attack'});
  }

  // A reserved step has an absolute finish time. Actor animation samples
  // that step. Changing scenes cannot repeat it or refund its travel time.
  function duelPosition(a,m,now){
    const move=travelerCombatSteps.get(m);
    if(!move)return {x:a.at[0],y:a.at[1]};
    const {from,to,start,end}=move,span=end-start||1,t=Math.min(span,Math.max(0,now-start));
    const vx=(to[0]-from[0])/span,vy=(to[1]-from[1])/span;
    return {x:from[0]+vx*t,y:from[1]+vy*t,vx,vy};
  }
  function duelWalking(a,m,e,now){
    const move=travelerCombatSteps.get(m);
    if(!move)return;
    if(e){
      if(e.tx==null&&walkDistance(pointOf(e),move.to)){
        if(walkDistance(pointOf(e),a.at)){travelerCombatSteps.delete(m);a.at=pointOf(e);return;}
        combatMove(e,move.to,0,move.speed);
        if(e.tx==null){travelerCombatSteps.delete(m);return;}
      }
      if(e.tx!=null){
        const remaining=Math.hypot(e.fx-e.tx,e.fy-e.ty)/move.speed;
        combatMove(e,null,Math.max(0,remaining-Math.max(0,move.end-now)),move.speed);
      }
    }
    if(now>=move.end){
      if(e?.tx!=null)combatMove(e,null,.001,move.speed);
      if(e)a.at=pointOf(e);
      else if(duelTile(duelGround(a.scene),...move.to))a.at=move.to;
      travelerCombatSteps.delete(m);
    }
  }
  function duelStep(view,row,a,m,e,point,away,now){
    const ground=duelGround(row.scene),[x,y]=a.at;
    const score=(i,j)=>((i-point.x)**2+(j-point.y)**2)*(away?1:-1);
    let best=score(x,y),next;
    for(const [dx,dy] of ACTOR_STEPS){
      const i=x+dx,j=y+dy,value=score(i,j);
      if(value<=best||!duelTile(ground,i,j)||e&&!npcStepClear(e,dx,dy)||
         dx&&dy&&(!duelTile(ground,x,j)||!duelTile(ground,i,y)))continue;
      if(row.scene?!DungeonDiagonal.fixtureClear(ground.layout,x,y,i,j):
        !surfaceEntranceClear(ground,x,y,i,j,Movement.radius)||!landmarkStepClear(ground,x,y,i,j))continue;
      if(row.members.some(other=>{
        const at=travelerCombatSteps.get(other)?.to||view.roster.people[other.id].at;
        return at[0]===i&&at[1]===j;
      }))continue;
      next=[i,j];
      best=value;
    }
    if(!next)return false;
    const speed=ActorRig.speed(true)*TravelerTactics.speed(a,now);
    const end=now+Math.hypot(next[0]-x,next[1]-y)/speed;
    m.next=end;
    travelerCombatSteps.set(m,{from:a.at,to:next,start:now,end,speed});
    if(e){
      e.npcRun=true;
      duelWalking(a,m,e,view.roster.clock);
    }
    return true;
  }
  function showDuel(view,row,here){
    const {visible}=view.duels;
    const close=row.scene===view.scene&&!P.venueFloor&&row.members.some(({id})=>
      walkDistance(view.roster.people[id].at,here)<TRAVEL_RADIUS+(view.actors.has(id)?8:0));
    if(close===visible.has(row))return;
    if(!close){
      visible.delete(row);
      if(view.encounterStats)view.encounterStats.demotions++;
      return;
    }
    const reserved=new Set(),placements=[];
    for(const {id} of row.members){
      if(view.actors.has(id))continue;
      const a=view.roster.people[id];
      const at=adventurerPoint(map,a.at,3,(x,y)=>reserved.has(y*map.w+x)||blocked(x,y)||
        heroOverlaps(x,y)||!duelTile(duelGround(row.scene),x,y)||!duelLine(row.scene,...a.at,x,y));
      if(!at)return;
      reserved.add(at[1]*map.w+at[0]);
      placements.push({a,at});
    }
    for(const {a,at} of placements){
      if(walkDistance(at,a.at)){
        travelerCombatSteps.delete(row.members.find(m=>m.id===a.id));
        a.at=at;
      }
      travelerActor(view,a,travelerRuntime(view,a));
    }
    visible.add(row);
    if(view.encounterStats)view.encounterStats.promotions++;
  }
  function leaveDuel(view,row,m){
    const a=view.roster.people[m.id],e=view.actors.get(m.id),rt=view.runtime.get(m.id);
    travelerCombatSteps.delete(m);
    view.duels.owners.delete(m.id);
    view.last[m.id]=view.roster.clock;
    if(!a||a.life!==m.life)return;
    TravelerTactics.cancel(a);
    if(e){e.humanFleeing=false;e.npcRun=false;}
    if(rt){rt.perceptionAt=rt.engagement?.target===null?view.roster.clock+2:0;pauseTravelerRoute(rt);}
    if(!a.hp){
      travelerDeath(view,a,e);
      if(view.encounterStats)view.encounterStats.deaths++;
    }
  }
  function closeDuel(view,row,reason){
    for(const m of row.members)leaveDuel(view,row,m);
    view.duels.visible.delete(row);
    const rows=view.duels.rows;
    rows.splice(rows.indexOf(row),1);
    const stats=view.encounterStats;
    if(!stats)return;
    stats.finished++;
    stats.seconds+=view.roster.clock-row.start;
    if(reason==='escape')stats.escapes++;
    if(reason==='paid')stats.paid++;
  }
  function duelWitnesses(view,row,incident){
    if(!incident?.crime||row.scene===1)return;
    const [a,b]=row.members.map(m=>view.roster.people[m.id]);
    const cell=a.at[1]*world.w+a.at[0];
    if(!row.scene&&world.blackwake?.townCells.has(cell))return;
    const region=row.scene?1+Math.floor((row.scene-1)/4):world.reg[cell];
    if(!(region>=1&&region<=8))return;
    const law=host.humanLaw(),target=duelRef(view,a),victim=duelRef(view,b);
    nearbyTravelers(view,a,w=>{
      if(w.id>=Adventurers.lawfulCount||![a,b].every(person=>
        Math.hypot(w.at[0]-person.at[0],w.at[1]-person.at[1])<=PERCEPTION_RANGE&&
        duelLine(row.scene,...w.at,...person.at)))return;
      const reports=w.crimeMemory||=[];
      if(reports.some(r=>r.id===incident.id))return;
      const place=row.scene?Dungeons.get(region).name+' · Floor '+(1+Adventurers.depth(row.scene)):host.regionName(region);
      reports.push({id:incident.id,target:{id:target.id,life:target.life},at:law.clock,region,place,detail:incident.crime});
      if(reports.length>3)reports.shift();
      const look=duelLook(view,w);
      const odds=Adventurers.rescueChance(look.altruism)*(target.level>look.level+15?.25:1);
      if(incident.crime!=='theft'&&Adventurers.roll(w,incident.id)<odds&&
        host.travelerIntent(w,a,'defend',{victim},duelFacts(view,w,a)))enlistTraveler(view,row,w);
    });
  }

  function duelTurn(view,row,m,now){
    const [first,second]=row.members,enemy=m===first?second:first;
    const a=view.roster.people[m.id],b=view.roster.people[enemy.id];
    const look=duelLook(view,a),other=duelLook(view,b);
    const law=host.humanLaw(),facts=duelFacts(view,a,b),ref=duelRef(view,a),target=duelRef(view,b);
    const e=facts.local&&view.actors.get(a.id),foe=e&&view.actors.get(b.id);
    const source=duelPosition(a,m,now),point=duelPosition(b,enemy,now);
    const clear=e&&foe?clearSight:(x,y,u,v)=>duelLine(row.scene,x,y,u,v);
    const distance=Math.hypot(source.x-point.x,source.y-point.y);
    const seen=distance<=PERCEPTION_RANGE&&clear(source.x,source.y,point.x,point.y);
    const gate=CriminalLaw.eligibility(law,ref,target,facts);
    const intent=(action,detail)=>e&&foe?host.humanIntent(e,foe,action,detail):
      host.travelerIntent(a,b,action,detail,facts);
    if(!gate.ok&&(m===first||row.incident))return 'protected';
    if(row.incident){
      const incident=CriminalLaw.incident(law,duelRef(view,view.roster.people[first.id]),
        duelRef(view,view.roster.people[second.id]),facts.scene);
      if(incident?.id!==row.incident)return 'expired';
      if(m!==first&&m!==second&&!incident.helpers.some(h=>CriminalLaw.same(h,ref)))return 'expired';
    }
    m.next=now+.25;
    if(seen){
      m.last=[point.x,point.y];
      m.seenAt=now;
    }
    let watch=0;
    if(e&&!a.action){
      const player=host.humanRef(null);
      if(player&&CriminalLaw.incident(law,player,ref,facts.scene)&&travelerSight(e,null)){
        const rt=view.runtime.get(a.id);
        travelerEngage(view,rt,{target:null,other:player},{until:view.roster.clock+18,
          flee:look.role==='thief'||a.hp/look.hp<=Adventurers.fightThreshold(look,player.level)});
        return 'intervention';
      }
      if(facts.watch)for(const g of world.townWatch?.values()||[]){
        if(g.dead||!travelerSight(e,g))continue;
        watch++;
        if(CriminalLaw.same(g.watchEngaged?.victim,ref)&&
          ['murderer','thief','bandit'].includes(look.role))m.flee=true;
      }
    }
    if(!a.action&&!seen&&now-m.seenAt>3)return 'escape';
    if(!a.action&&m===first){
      const defense=CriminalLaw.incident(law,target,ref,facts.scene);
      // Never turn an expired defense or stale save into attack permission.
      if(!gate.active&&!defense&&!facts.warrant&&
        !(look.role==='murderer'&&distantMotive(view,a,b))&&
        !(look.role==='bandit'&&row.demand&&distantMotive(view,a,b)))return 'expired';
      if(row.demand&&seen&&distance<=1.8){
        const result=intent('shakedown',{roll:TravelerEncounters.random(row)});
        if(!result)return 'expired';
        if(result.result==='paid')return 'paid';
        row.demand=false;
        row.incident=CriminalLaw.incident(law,ref,target,facts.scene)?.id||0;
        return;
      }
    }
    if(!a.action&&m!==first&&!row.incident&&!m.flee){
      if(look.role==='thief'||other.role==='murderer'&&
        (look.level+14<other.level||a.roleMemory?.killer===target.id&&a.roleMemory.until>now)&&
        look.disposition!=='fearless')m.flee=true;
      else return;
    }
    if(m.flee&&distance>=7&&!a.action)return 'escape';
    const legal=(def,action)=>gate.ok&&(!action?.incident||CriminalLaw.incident(law,ref,target,facts.scene)?.id===action.incident)&&
      (m===first||gate.lawful);
    const detail=(def,damage)=>({now,damage,def,casting:def.discipline==='magery'});
    const ctx={now,look,source,legal,clear,watch,encounter:row.id,trace:view.travelerTrace,
      target:{...point,...target,hp:b.hp,maxHp:other.hp,skill:other.skill,gear:other.gear,
        slowed:b.combat?.slowUntil>now,casting:!!b.action&&!b.action.released&&b.action.release>now,magic:other.mage},
      enemies:m===first?row.members.length-1:1,allies:m===first?1:row.members.length-1,
      random:()=>TravelerEncounters.random(row),
      commit:(def,action)=>{
        if(def.target!=='enemy')return true;
        const result=intent('attack',detail(def,0));
        if(!result||result.ok===false)return false;
        const entry=CriminalLaw.incident(law,ref,target,facts.scene);
        if(!entry)return false;
        action.incident=entry.id;
        if(m===first)row.incident=entry.id;
        return true;
      },
      hit:(raw,def,action)=>{
        const result=intent('attack',detail(def,raw));
        action.damage=result?.damage||0;
      },
      emit:(phase,action)=>{
        if(!e||!foe)return;
        if(phase==='commit')faceActor(e,point.x-source.x,point.y-source.y);
        if(e.combat)e.combat.hp=a.hp;
        travelerEffect(e,foe,phase,action);
      }};
    const result=!a.action&&(row.demand||m.flee||!seen)?{kind:m.flee?'flee':'approach',next:m.next}:
      TravelerTactics.step(a,ctx);
    if(!a.hp||!b.hp)return 'death';
    if(!Number.isFinite(result.next))return 'expired';
    m.next=Math.max(now+.001,result.next);
    if(result.kind==='flee')m.flee=true;
    if(['approach','retreat','flee'].includes(result.kind)){
      const goal=seen?point:{x:m.last[0],y:m.last[1]};
      if(e)e.humanFleeing=!!m.flee;
      if(!duelStep(view,row,a,m,e,goal,result.kind!=='approach',now)){
        if(m.flee&&look.role!=='thief')m.flee=false;
        if((m.blocked=(m.blocked||0)+1)>=12)return 'escape';
      }else m.blocked=0;
    }
  }

  function advanceTravelerEncounters(view,here,dt){
    if(!host.humanLaw||!host.travelerIntent||!(dt>0))return;
    const {roster}=view,clock=roster.clock;
    if(view.travelerTrace&&!view.encounterStats)view.encounterStats={
      town:0,road:0,dungeon:0,contacts:0,blocked:0,declined:0,starts:0,assists:0,peak:0,deaths:0,escapes:0,events:0,late:0,worstLag:0,finished:0,
      seconds:0,promotions:0,demotions:0,paid:0};
    if(!view.duels){
      const rows=roster.encounters||=[];
      view.duels={rows,owners:new Map(),visible:new Set(),cells:new Map(),samples:[],
        nextScan:new Float64Array(roster.people.length),witnessAt:new WeakMap(),first:0};
      for(const row of rows)for(const m of row.members)view.duels.owners.set(m.id,row);
    }
    const state=view.duels,rows=state.rows,stats=view.encounterStats;
    state.backlog=false;
    state.paused=host.travelerCombatAllowed?.()===false;
    if(!rows.length||state.paused)return;
    // Stable participant order breaks ties. Rotate the first distant encounter
    // under overload and let approaches finish all due events before input.
    let allowance=24;
    for(let count=rows.length;count>0&&rows.length;count--){
      const index=state.first%rows.length,row=rows[index];
      const valid=m=>{
        const a=roster.people[m.id];
        return duelAvailable(a)&&a.life===m.life&&a.scene===row.scene;
      };
      if(!valid(row.members[0])||!valid(row.members[1])){
        closeDuel(view,row,'interrupted');
        continue;
      }
      for(let i=row.members.length-1;i>=2;i--)if(!valid(row.members[i]))
        leaveDuel(view,row,row.members.splice(i,1)[0]);
      state.first=index+1;
      if(row.scene&&!duelGround(row.scene)){
        if(view.plannedAt===clock)continue;
        view.plannedAt=clock;
        adventurerDungeon(row.scene);
      }
      showDuel(view,row,here);
      const visible=state.visible.has(row);
      let reason;
      for(let n=0;n<16;n++){
        // A departure or intervention stops new decisions, while an already
        // committed projectile keeps its one chance to land on this life.
        const ending=endingTravelerDuels.get(row);
        let m;
        for(const candidate of row.members){
          if(ending&&!roster.people[candidate.id].action)continue;
          if(!m||candidate.next<m.next)m=candidate;
        }
        if(!m){reason=ending;break;}
        if(m.next>clock)break;
        if(!visible&&allowance--<=0){state.backlog=true;break;}
        if(stats){
          stats.events++;
          stats.worstLag=Math.max(stats.worstLag,clock-m.next);
          if(clock-m.next>dt+.001)stats.late++;
        }
        const now=m.next;
        duelWalking(roster.people[m.id],m,visible&&view.actors.get(m.id),now);
        reason=duelTurn(view,row,m,now);
        if(reason==='escape'&&row.members.indexOf(m)>=2){
          row.members.splice(row.members.indexOf(m),1);
          leaveDuel(view,row,m);
          reason=null;
        }else if(reason==='escape'||reason==='intervention'){
          endingTravelerDuels.set(row,reason);
          reason=null;
        }
        if(reason)break;
      }
      if(clock-row.start>=180)endingTravelerDuels.set(row,'escape');
      if(reason){
        closeDuel(view,row,reason);
        state.first=index;
        continue;
      }
      if(visible)for(const m of row.members)duelWalking(roster.people[m.id],m,view.actors.get(m.id),clock);
      if(row.incident&&!visible&&(state.witnessAt.get(row)||0)<=clock){
        const law=host.humanLaw();
        duelWitnesses(view,row,law.incidents.find(i=>i.id===row.incident&&i.until>law.clock));
        state.witnessAt.set(row,clock+1.8);
      }
    }
    if(state.backlog)state.first++;
  }
