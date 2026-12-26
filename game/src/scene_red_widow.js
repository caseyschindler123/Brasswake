  // The visit borrows the roster look without adding a second combat life.
  let widowVisit=null;

  function clearWidowVisit() {
    if(!widowVisit)return;
    const {map:floor,actor}=widowVisit;
    const index=floor.ents.indexOf(actor);
    if(index>=0)floor.ents.splice(index,1);
    widowVisit=null;
  }

  function widowFloor() {
    return !!(P && map?.dungeonFloor && !map.tutorial && map.r===1 && map.f===0);
  }

  function widowNearHero(x,y) {
    const distance=Math.hypot(x-P.fx,y-P.fy);
    return distance>=1 && distance<1.75 && clearSight(x,y,P.fx,P.fy);
  }

  function widowPath(from,to,actor,range,visible) {
    return LiveCombat.pathStep(from,to,(x,y)=>blocked(x,y,actor)||heroOverlaps(x,y),
      {range,visible,maxNodes:150,edgeClear:creatureEdgeClear});
  }

  function stageWidowVisit(visit) {
    const actor=visit.actor;
    const at=adventurerPoint(map,[P.x,P.y],3,(x,y)=>blocked(x,y,actor)||heroOverlaps(x,y)||!widowNearHero(x,y));
    // If every adjacent cell is reserved, share the hero's tile as a nonsolid
    // scene actor. The fractional position separates the two figures on screen.
    [actor.x,actor.y]=at||[Math.round(P.fx),Math.round(P.fy)];
    actor.fx=actor.x+(at ? 0 : P.fx>actor.x ? -.4 : .4);
    actor.fy=actor.y+(at ? 0 : P.fy<actor.y ? .4 : -.4);
    actor.tx=actor.ty=null;
    actor.rendered=null;
    faceActor(actor,P.fx-actor.fx,P.fy-actor.fy);
    visit.ready=true;
  }

  function widowVisitCurrent(actor) {
    return widowFloor() && widowVisit?.map===map && widowVisit.actor===actor &&
      !widowVisit.leaving && map.ents.includes(actor);
  }

  function showWidowVisit() {
    if(!widowFloor() || !viewSettled())return null;
    if(widowVisit?.map===map){
      const {actor,ready,leaving}=widowVisit;
      if(!ready || leaving)return null;
      if(Math.hypot(actor.fx-P.fx,actor.fy-P.fy)>2.3){
        stageWidowVisit(widowVisit);
        return null;
      }
      return actor.rendered && npcLabels.has(actor) ? actor : null;
    }
    clearWidowVisit();
    // The introduction can run without the active world roster.
    const person={id:205};
    const profile=Adventurers.murdererProfile(person.id);
    const start=adventurerPoint(map,[P.x+4,P.y],4,(x,y)=>blocked(x,y)||heroOverlaps(x,y)||
      Math.hypot(x-P.fx,y-P.fy)<2.2);
    const [x,y]=start||[P.x,P.y];
    const entity={kind:'adventurer',role:'widowVisit',r:1,x,y,name:profile.name,
      sub:'Murderer · Circle VIII · Level 70',storyVisitor:true,humanStanding:'murderer',
      outfit:profile.outfit,carried:profile.gear,solid:0};
    entity.presentationLook=NpcAppearance.describe({...entity,adventurer:person});
    const actor=addEnt(map,entity);
    widowVisit={map,actor,time:0,ready:false,leaving:false};
    if(!start || !widowPath(start,[P.x,P.y],actor,1.74,widowNearHero))stageWidowVisit(widowVisit);
    return null;
  }

  function dismissWidowVisit(actor) {
    if(widowVisit?.actor!==actor)return;
    widowVisit.leaving=true;
    widowVisit.time=0;
  }

  function stepWidowVisit(dt) {
    const visit=widowVisit;
    if(!visit)return;
    if(!widowFloor() || visit.map!==map){clearWidowVisit();return;}
    const {actor}=visit;
    visit.time+=dt;
    if(visit.leaving && visit.time>=4){clearWidowVisit();return;}
    if(visit.ready && !visit.leaving)return;
    if(actor.tx!=null){combatMove(actor,null,dt,ActorRig.speed(false));return;}
    if(visit.leaving){
      const stairs=map.ents.find(e=>e.kind==='dtravel' && e.to===1);
      const next=stairs && widowPath([actor.x,actor.y],[stairs.x,stairs.y],actor,1.1);
      if(next)combatMove(actor,next,dt,ActorRig.speed(false));
      else if(visit.time>.4)clearWidowVisit();
      return;
    }
    if(widowNearHero(actor.fx,actor.fy)){
      faceActor(actor,P.fx-actor.fx,P.fy-actor.fy);
      visit.ready=true;
      return;
    }
    const next=visit.time<3.2 && widowPath([actor.x,actor.y],[P.x,P.y],actor,1.74,widowNearHero);
    if(next)combatMove(actor,next,dt,ActorRig.speed(false));
    else stageWidowVisit(visit);
  }
