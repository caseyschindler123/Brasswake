  // A temporary presentation of the roster identity. It has no combat life.
  let widowVisit=null;

  function clearWidowVisit() {
    const visit=widowVisit;
    if(!visit)return;
    const index=visit.map.ents.indexOf(visit.actor);
    if(index>=0)visit.map.ents.splice(index,1);
    widowVisit=null;
  }

  function showWidowVisit(profile, person) {
    if(!map?.dungeonFloor || !P || map.tutorial || map.r!==1 || map.f!==0)return false;
    if(widowVisit?.map===map)return widowVisit.ready;
    clearWidowVisit();
    const at=adventurerPoint(map,[P.x+4,P.y],4,(x,y)=>blocked(x,y)||heroOverlaps(x,y)||
      Math.hypot(x-P.fx,y-P.fy)<2);
    if(!at)return true;
    const actor=addEnt(map,{kind:'adventurer',role:'widowVisit',r:1,x:at[0],y:at[1],name:profile.name,
      storyVisitor:true,portraitPerson:person.id,humanStanding:'murderer',level:70,circle:8,
      outfit:profile.outfit,carried:profile.gear,solid:0});
    actor.presentationLook=NpcAppearance.describe({...actor,adventurer:person});
    actor.presentationLook.murderer=true;
    widowVisit={map,actor,time:0,ready:false,leaving:false};
    return false;
  }

  function dismissWidowVisit() {
    if(widowVisit) {
      widowVisit.leaving=true;
      widowVisit.time=0;
    }
  }

  function stepWidowVisit(dt) {
    const visit=widowVisit;
    if(!visit)return;
    if(visit.map!==map || !P){clearWidowVisit();return;}
    const actor=visit.actor;
    visit.time+=dt;
    if(!visit.leaving && (Math.hypot(actor.fx-P.fx,actor.fy-P.fy)<2.15 || visit.time>=3)){
      visit.ready=true;
      faceActor(actor,P.fx-actor.fx,P.fy-actor.fy);
      return;
    }
    if(visit.leaving && visit.time>=4){clearWidowVisit();return;}
    if(visit.ready && !visit.leaving)return;
    if(actor.tx!=null){combatMove(actor,null,dt,ActorRig.speed(false));return;}
    const stairs=visit.leaving && map.ents.find(e=>e.kind==='dtravel' && e.to===1);
    const target=stairs||P;
    const next=LiveCombat.pathStep([actor.x,actor.y],[target.x,target.y],(x,y)=>blocked(x,y,actor)||heroOverlaps(x,y),
      {range:visit.leaving?1.1:1.85,maxNodes:160,edgeClear:creatureEdgeClear});
    if(next)combatMove(actor,next,dt,ActorRig.speed(false));
    else if(visit.leaving)clearWidowVisit();
    else visit.ready=true;
  }
