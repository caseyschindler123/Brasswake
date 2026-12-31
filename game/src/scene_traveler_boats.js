  /* Traveler-owned boats coexist with the player fleet without becoming boardable. */
  const travelerVesselLimit=4;
  const travelerVesselId=actor=>'traveler-vessel:'+actor.id;
  function travelerVessel(actor,at=actor.voyage?.at){
    if(!actor.voyage||!at)return null;
    return {id:travelerVesselId(actor),hull:PersonalBoats.hull,x:at[0],y:at[1],
      heading:actor.voyage.heading,travelerVessel:true};
  }

  function travelerFleet(includeReservations=false,roster=host.adventurerRoster?.()){
    if(!roster)return [];
    const fleet=[];
    for(const actor of roster.people){
      const boat=actor.hp>0&&travelerVessel(actor);
      if(!boat)continue;
      const next=adventurerView?.runtime.get(actor.id)?.seaLeg;
      if(next){
        boat.drawX=boat.x+(next[0]-boat.x)*actor.voyage.progress;
        boat.drawY=boat.y+(next[1]-boat.y)*actor.voyage.progress;
      }
      fleet.push(boat);
      if(includeReservations){
        const voyage=actor.voyage;
        fleet.push({...boat,x:voyage.to[0],y:voyage.to[1],land:voyage.landing});
      }
    }
    return fleet;
  }

  function travelerSeaTraffic(actor,includeReservations=false,roster=adventurerView?.roster){
    const player=boatFleet();
    const charter=host.charterSlip?.();
    const fleet=charter&&!player.some(boat=>boat.id===charter.id&&boat.x===charter.x&&boat.y===charter.y)
      ? [...player,charter]:player;
    return [...fleet,...travelerFleet(includeReservations,roster)]
      .filter(boat=>boat.id!==travelerVesselId(actor));
  }

  function travelerSeaSearch(start,end,obstructions=[]){
    const m=world, blocked=new Set(obstructions.map(at=>at[1]*m.w+at[0]));
    const navigate=Navigation.create(m.w,m.h,(x,y)=>
      !blocked.has(y*m.w+x)&&Boolean(m.boatWater?.[y*m.w+x]&1)&&
      BoatRoutes.passable(m,x,y,PersonalBoats.hull));
    return navigate.search(start,end,[],50000);
  }

  function travelerSeaRoute(actor,obstructions=[]){
    const voyage=actor.voyage;
    if(!voyage)return null;
    const job=travelerSeaSearch(voyage.at,voyage.to,obstructions);
    job.advance();
    return job.result?.path.slice(1)??null;
  }

  // The last walk to the wharf already identifies both water tiles. Only
  // prepare the terrain search. Ownership, traffic and berths are live checks.
  function takeTravelerSeaPlan(view,id){
    const plan=view.seaPlans?.get(id);
    if(plan){
      view.seaPlans.delete(id);
      plan.job?.cancel();
    }
    return plan;
  }

  function planTravelerSeaLeg(view,a,rt){
    const plans=view.seaPlans??=new Map();
    takeTravelerSeaPlan(view,a.id);
    if(plans.size>=travelerVesselLimit)return;
    const {link,side}=rt.seaLink;
    const start=link[side+'Water'].slice(),end=(side==='from'?link.toWater:link.fromWater).slice();
    const m=world, water=m.boatWater, bridges=m.bridgeWater, rivers=m.riverNavigation;
    const ice=m.hydrology?.ice, revision=m.hydrology?.iceRevision;
    const sea=rt.seaLink,leg=a.leg;
    const same=(point,expected)=>point?.[0]===expected[0]&&point[1]===expected[1];
    // Channel and clearance maps are built once per world. Ice changes in play.
    const current=()=>world===m&&view.map===map&&m.boatWater===water&&m.bridgeWater===bridges&&
      m.riverNavigation===rivers&&ice===m.hydrology?.ice&&revision===m.hydrology?.iceRevision&&
      view.roster.people[a.id]===a&&view.runtime.get(a.id)===rt&&a.hp>0&&!a.voyage&&
      a.life===rt.life&&a.trip===rt.trip&&a.leg===leg&&rt.seaLink===sea&&rt.landing&&
      sea.link===link&&sea.side===side&&same(link[side+'Water'],start)&&
      same(side==='from'?link.toWater:link.fromWater,end);
    plans.set(a.id,{start,end,current,sea,rt,actor:a});
  }

  function cancelTravelerSeaPlans(view){
    for(const plan of view.seaPlans.values())plan.job?.cancel();
    view.seaPlans.clear();
  }

  function stepTravelerSeaPlans(view){
    const plans=view.seaPlans;
    let next;
    for(const [id,plan] of plans){
      if(!plan.current()||!plan.rt.path){
        takeTravelerSeaPlan(view,id);
      }else if(!next&&plan.path===undefined)next=plan;
    }
    // Land jobs always go first. At most one sea job holds search pages.
    const budget=Math.min(TRAVEL_SLICE,TRAVEL_BURST-view.routeWork);
    if(!next||budget<=0||view.routeStarts>=REMOTE_ROUTES_PER_FRAME)return;
    view.routeStarts++;
    const job=next.job??=travelerSeaSearch(next.start,next.end);
    const before=job.expanded;
    job.advance(budget);
    view.routeWork+=job.expanded-before;
    view.routeStats.maxFrameWork=Math.max(view.routeStats.maxFrameWork,view.routeWork);
    if(job.reason){
      // null means the identical bounded search failed, including hitting its cap.
      next.path=job.result?.path.slice(1)??null;
      next.job=null;
    }
  }

  function travelerBerthClear(actor,water,land,fleet){
    const boat=travelerVessel(actor,water);
    return boat&&BoatRoutes.clear(world,boat.x,boat.y,fleet,boat.id,boat.hull)&&
      BoatRoutes.suitableLanding(world,{...boat,land},fleet,land);
  }

  function beginTravelerVoyage(view,actor,runtime,link,side,entity){
    const plan=takeTravelerSeaPlan(view,actor.id);
    if(!link?.fromWater||!link.toWater||actor.id%3!==0||actor.voyage||actor.wait||
      travelerFleet(false,view.roster).length>=travelerVesselLimit)return false;
    const from=link[side], start=link[side+'Water'];
    const opposite=side==='from'?'to':'from', landing=link[opposite], end=link[opposite+'Water'];
    const prepared=plan&&plan.actor===actor&&plan.rt===runtime&&plan.sea.link===link&&
      plan.sea.side===side&&plan.current();
    const heading=D8(end[0]-start[0],end[1]-start[1]);
    actor.voyage={link:link.id,board:from.slice(),start:start.slice(),at:start.slice(),
      to:end.slice(),landing:landing.slice(),heading,progress:0,failures:0};
    const fleet=travelerSeaTraffic(actor,true,view.roster);
    if(!travelerBerthClear(actor,start,from,fleet)||!travelerBerthClear(actor,end,landing,fleet)){
      delete actor.voyage;
      return false;
    }
    const path=prepared&&plan.path!==undefined?plan.path:travelerSeaRoute(actor);
    if(!path?.length){
      delete actor.voyage;
      return false;
    }
    runtime.seaPath=path;
    runtime.seaObstructions=[];
    runtime.seaLeg=null;
    runtime.path=null;
    runtime.landing=null;
    runtime.seaLink=null;
    if(entity)travelerRemove(view,map,actor,entity);
    travelerEvent(view.roster,actor,'departed by skiff',!!entity);
    return true;
  }

  function cancelTravelerVoyage(view,actor,runtime){
    // If an old save or changed water makes its berth invalid, wait for a
    // scheduled transfer to the original shore. Do not materialize at sea.
    actor.landing=actor.voyage.board.slice();
    actor.wait=60;
    actor.rb=true;
    delete actor.voyage;
    runtime.seaPath=null;
    runtime.seaObstructions=null;
    runtime.seaLeg=null;
    runtime.landing=null;
    runtime.path=null;
    travelerEvent(view.roster,actor,'awaiting a safe landing',false);
  }

  function advanceTravelerVoyage(view,actor,runtime,dt){
    const voyage=actor.voyage;
    const link=world.blackwakeTraveler?.ferryLinks.find(candidate=>candidate.id===voyage.link);
    const outward=link&&link.from[0]===voyage.board[0]&&link.from[1]===voyage.board[1];
    const to=outward?link.toWater:link?.fromWater;
    const same=(at,expected)=>expected?.[0]===at[0]&&expected[1]===at[1];
    if(!link||!same(voyage.to,to)||!same(voyage.board,outward?link.from:link.to)||
      !same(voyage.landing,outward?link.to:link.from)||!BoatRoutes.passable(world,...voyage.at,PersonalBoats.hull)){
      cancelTravelerVoyage(view,actor,runtime);
      return;
    }
    if(voyage.retry>0){
      voyage.retry=Math.max(0,voyage.retry-dt);
      return;
    }
    const fleet=travelerSeaTraffic(actor,false,view.roster);
    if(voyage.at[0]===voyage.to[0]&&voyage.at[1]===voyage.to[1]){
      if(travelerBerthClear(actor,voyage.to,voyage.landing,fleet)&&
        chartRouteOpen(world,...voyage.landing)&&!(map===world&&heroOverlaps(...voyage.landing))){
        actor.at=voyage.landing.slice();
        delete actor.voyage;
        runtime.seaPath=null;
        runtime.seaObstructions=null;
        runtime.seaLeg=null;
        travelerEvent(view.roster,actor,'landed by skiff',false);
        return;
      }
      voyage.retry=1;
      if(++voyage.failures>12)cancelTravelerVoyage(view,actor,runtime);
      return;
    }
    if(!runtime.seaPath)runtime.seaPath=travelerSeaRoute(actor,runtime.seaObstructions);
    if(!runtime.seaPath?.length){
      voyage.retry=2;
      if(++voyage.failures>6)cancelTravelerVoyage(view,actor,runtime);
      return;
    }
    let credit=Math.min(8,voyage.progress+dt*PersonalBoats.seaSpeed);
    while(runtime.seaPath.length){
      const next=runtime.seaPath[0], boat=travelerVessel(actor);
      const heading=D8(next[0]-boat.x,next[1]-boat.y);
      if(!BoatRoutes.skiffRouteStep(world,boat,boat.x,boat.y,next[0],next[1],heading,fleet)){
        if(!same(next,voyage.to))
          runtime.seaObstructions=[...(runtime.seaObstructions||[]),next].slice(-8);
        runtime.seaPath=null;
        runtime.seaLeg=null;
        voyage.retry=2;
        voyage.progress=0;
        if(++voyage.failures>6)cancelTravelerVoyage(view,actor,runtime);
        return;
      }
      voyage.heading=heading;
      if(credit<1){
        runtime.seaLeg=next;
        voyage.progress=credit;
        return;
      }
      voyage.at=runtime.seaPath.shift();
      runtime.seaLeg=null;
      voyage.progress=0;
      voyage.failures=0;
      credit--;
    }
  }
