  const allHulls=()=>host.boatFleet?.()||[];
  const boatFleet=(includeStowed=false)=>includeStowed?allHulls():allHulls().filter(b=>!b.stowed);
  const sailingFleet=()=>[...boatFleet(),...travelerFleet()];
  function mooringFleet(){
    const fleet=[...boatFleet(),...travelerFleet(true)], slip=host.charterSlip?.();
    return slip&&!fleet.some(boat=>boat.id===slip.id&&boat.x===slip.x&&boat.y===slip.y)?[...fleet,slip]:fleet;
  }
  const piloting=()=>map===world&&P?.boatId;
  const ownedHull=()=>boatFleet().find(boat=>boat.id===piloting());
  const pilotBlocked=(x,y)=>{
    const fleet=sailingFleet(), id=piloting(), hull=fleet.find(boat=>boat.id===id)?.hull;
    return !BoatRoutes.clear(world,x,y,fleet,id,hull);
  };
  let boatGuide,boatControls;

  function boatPlace(x,y,id) {
    clearSceneControls();
    P.x=P.fx=x;
    P.y=P.fy=y;
    P.boatId=id;
    P.boatOwner=id?ownedHull():null;
    if(Number.isFinite(curReg))pilotRegion(x,y);
    near=null;
    P.footDistance=0;
    host.revealSurface?.(x,y);
  }

  function pilotRegion(x,y){
    const at=y*world.w+x, region=world.reg[at]||curReg;
    curB=world.b[at]||region;
    if(region!==curReg){
      curReg=region;
      need(region);
      host.entered(region);
    }
  }

  function placeBoatSellers(m){
    const art=AD?.chars.extra.stall;
    m.boatSellers=[];
    for(const dock of PersonalBoats.launchDocks){
      const faces=BoatRoutes.berths(m,dock);
      const reserved=new Set(faces.map(([, ,x,y])=>y*m.w+x));
      const candidates=[[dock.x-dock.dx,dock.y-dock.dy],[dock.x+dock.dy,dock.y+dock.dx],
        [dock.x-dock.dy,dock.y-dock.dx],[dock.x,dock.y]];
      if(dock.bodyId)candidates.unshift([dock.x,dock.y+2]);
      const free=([x,y])=>BoatRoutes.dry(m,x,y)&&m.seen[y*m.w+x]&&!m.occ.has(y*m.w+x)&&
        landmarkStepClear(m,x,y,x,y)&&regionalGradeClear(m,dock.x,dock.y,x,y);
      const at=candidates.find(at=>free(at)&&!reserved.has(at[1]*m.w+at[0]))||candidates.find(free);
      if(!at)continue;
      const [x,y]=at;
      const seller=addEnt(m,{kind:'boatseller',role:'fisher',name:dock.bodyId?'Lake boat seller':'Boat seller',
        job:dock.bodyId?'Lake boats':'Coastal boats',sub:'Boats and fishing',dockId:dock.id,
        x,y,r:dock.region,solid:0,ak:art,spr:folkSprite(art,'boat-seller-'+(dock.bodyId?dock.id:dock.region))});
      m.boatSellers.push(seller);
    }
  }

  function nearbyBoatSeller(region) {
    if(map!==world||!P||P.boatId||P.venueFloor)return null;
    // Fixed seller locations can rule out a distant dock. In range, use
    // the live roster for removals, order, region and actual reach.
    if(map.boatSellers&&!map.boatSellers.some(e=>Math.abs(e.x-P.x)<=2&&Math.abs(e.y-P.y)<=2))return;
    return map.ents.find(e=>e.kind==='boatseller'&&(!region||e.r===region)&&
      Math.abs(e.x-P.x)<=2&&Math.abs(e.y-P.y)<=2&&Number.isFinite(interactionDistance(e)));
  }

  function tapBoatSeller(px,py) {
    const seller=nearbyBoatSeller();
    if(!seller)return false;
    const [x,y]=projectGround(seller.fx+.5,seller.fy+.5);
    if(Math.abs(px-x)>15||py<y-42||py>y+8)return false;
    interactNear(seller);
    return true;
  }

  function boatDock(region) {
    const seller=nearbyBoatSeller(region);
    return seller&&PersonalBoats.launchDocks.find(d=>d.id===seller.dockId);
  }

  function boatFace(x,y,boat=ownedHull()) {
    if(boat?.trip&&world.hydrology&&(Hydrology.insideGorge(world,x,y)||Hydrology.poolAt(world,x,y)?.boat||Hydrology.sample(world,x+.5,y+.5).hazard==='rapids'))return null;
    return BoatRoutes.landings(world,x,y).find(([a,b])=>!playerBlocked(a,b)&&
      playerMovementClear(a,b,a,b)&&landmarkStepClear(world,a,b,a,b)&&
      (!boat||BoatRoutes.suitableLanding(world,boat,mooringFleet(),[a,b])));
  }

  function canBoard(boat) {
    if(isSwimming())return false;
    const face=[P.x,P.y];
    return BoatRoutes.passable(world,boat.x,boat.y,boat.hull)&&
      BoatRoutes.landings(world,boat.x,boat.y).some(([x,y])=>x===P.x&&y===P.y)&&
      (BoatRoutes.suitableLanding(world,boat,boatFleet(),face)||
       boat.hull===PersonalBoats.hull&&boat.land?.[0]===P.x&&boat.land[1]===P.y);
  }

  function boatHoldAccess(worldId,boatId) {
    if(map!==world||!P||P.venueFloor||P.venueSteps||worldId!==host.boatWorld())return null;
    const boat=allHulls().find(entry=>entry.id===boatId);
    if(!boat)return null;
    if(piloting())return piloting()===boatId?{mode:'aboard',boatId}:null;
    if(!boat.charterId&&bankSafe(P.x,P.y)){
      const seller=nearbyBoatSeller(),site=seller&&boatDock(seller.r);
      if(site)return {mode:'dock',boatId,dockId:site.id,region:site.region};
      if(boat.stowed&&boat.lastBank?.[0]===P.x&&boat.lastBank[1]===P.y)
        return {mode:'dock',boatId,dockId:'bank-'+P.x+'-'+P.y};
      if(boat.stowed&&BoatRoutes.landings(world,boat.x,boat.y).some(([a,b])=>a===P.x&&b===P.y)&&
        BoatRoutes.suitableLanding(world,boat,mooringFleet(),[P.x,P.y]))
        return {mode:'dock',boatId,dockId:'bank-'+P.x+'-'+P.y};
    }
    if(boat.stowed)return null;
    const dock=PersonalBoats.launchDocks.find(site=>BoatRoutes.berths(world,site,boat.hull)
      .some(([x,y,a,b])=>x===boat.x&&y===boat.y&&Math.abs(a-P.x)+Math.abs(b-P.y)<=1&&
        playerMovementClear(P.x,P.y,a,b)&&landmarkStepClear(world,P.x,P.y,a,b)));
    return dock?{mode:'dock',boatId,dockId:dock.id,region:dock.region}:null;
  }

  function bankSafe(x,y){
    return BoatRoutes.landingGround(world,x,y)&&!playerBlocked(x,y)&&
      landmarkStepClear(world,x,y,x,y)&&playerMovementClear(x,y,x,y);
  }
  function bankFallback(x,y){
    for(const [a,b] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]])
      if(bankSafe(a,b)&&playerMovementClear(x,y,a,b)&&landmarkStepClear(world,x,y,a,b))return [a,b];
    return [x,y];
  }
  function recoveryBank(boat){
    if(PersonalBoats.validTrip(boat)){
      const {launch,fallback}=boat.trip;
      const safe=([x,y])=>typeof map!=='undefined'&&map!==world?
        BoatRoutes.landingGround(world,x,y)&&landmarkStepClear(world,x,y,x,y)&&!world.occ.has(y*world.w+x):bankSafe(x,y);
      if(safe(launch))return launch;
      if(safe(fallback))return fallback;
    }
    const home=PersonalBoats.docks.find(d=>d.region===boat.dock)||PersonalBoats.docks[0];
    return safePosition([home.x,home.y],home.region,false,true);
  }
  function endBoatTrip(boat,face){
    boat.land=face;
    seaNotice='';lastSounding=null;sternTrail=null;
    if(!boat.charterId){
      PersonalBoats.stow(boat);
      boat.lastBank=[...face];
    }
    boatGuide=null;
    host.boatOccupy(null);
    boatPlace(...face,null);
    P.moving=false;
    P.riverGroundingAt=null;
  }
  function recoverCapsizedBoat(boat){
    if(!boat||boat!==ownedHull()||boat.charterId)return false;
    const bank=recoveryBank(boat);
    if(!bank)return false;
    endBoatTrip(boat,bank);
    host.boatSave();
    return true;
  }
  function fleetOffer(boat){
    if(!boat||boat.charterId||map!==world||!P||P.venueFloor||P.venueSteps||P.underBridge||isSwimming())
      return {reason:'Stand on an outdoor bank or board your boat.'};
    if(host.mounted?.())return {reason:'Dismount before launching.'};
    const from=ownedHull();
    if(from){
      if(from.charterId||!PersonalBoats.validTrip(from))return {reason:'Land before changing boats.'};
      if(from===boat)return {reason:'You are aboard.'};
      // A calm switching site can still have a fading warning. Embark
      // preserves both meters until they recover under normal simulation.
      return BoatRoutes.swapSite(world,from,boat,mooringFleet());
    }
    const {x,y}=P;
    if(!bankSafe(x,y))return {reason:'Stand on a dry bank.'};
    const trial=BoatRoutes.bankLaunch(world,boat,[x,y],mooringFleet());
    if(!trial.reason)trial.fallback=bankFallback(x,y);
    return trial;
  }
  function fleetHint(boat){
    if(!P||map!==world||P.boatId)return '';
    const fleet=mooringFleet(), candidates=[];
    // Test nearby banks and the working slips. Rank by distance before
    // running the more costly two-way clearance check.
    for(let y=P.y-8;y<=P.y+8;y++)for(let x=P.x-8;x<=P.x+8;x++){
      if((x!==P.x||y!==P.y)&&BoatRoutes.landingGround(world,x,y)&&
        [1,-1,world.w,-world.w].some(d=>world.t[y*world.w+x+d]===4))candidates.push([x,y]);
    }
    for(const dock of PersonalBoats.launchDocks)
      for(const [,,x,y] of BoatRoutes.berths(world,dock,boat.hull))candidates.push([x,y,dock]);
    const distance=([x,y])=>Math.hypot(x-P.x,y-P.y);
    candidates.sort((a,b)=>distance(a)-distance(b));
    for(const [x,y,dock] of candidates){
      if(!bankSafe(x,y)||BoatRoutes.bankLaunch(world,boat,[x,y],fleet).reason)continue;
      return (dock?dock.bodyId?'Central Lake':host.regionName(dock.region):'Nearby bank')+' · '+x+', '+y;
    }
    return '';
  }
  function takeFleetHelm(boat,site,from){
    if(!PersonalBoats.embark(boat,site,from))return false;
    host.boatOccupy(boat.id);
    syncFleetHelm(site.land);
    return true;
  }
  function syncFleetHelm(bank){
    const active=host.activeBoat?.();
    boatGuide=null;
    if(active){
      boatPlace(active.x,active.y,active.id);
      P.d8=active.heading;
    }else if(bank)boatPlace(...bank,null);
  }

  function boardBoat(id) {
    if(map!==world||!P||P.boatId||!inputAvailable()||host.mounted?.()||P.venueFloor)return false;
    const boat=boatFleet().find(b=>b.id===id);
    if(!boat||!canBoard(boat))return false;
    if(!boat.charterId){
      if(host.fleetBusy?.())return false;
      const trial=fleetOffer(boat);
      if(trial.reason){host.boatMessage?.(trial.reason);return false;}
      return takeFleetHelm(boat,trial);
    }
    host.boatOccupy(id);
    boat.land=[P.x,P.y];
    P.d8=boat.heading;
    boatPlace(boat.x,boat.y,id);
    return true;
  }

  function landBoat() {
    const boat=ownedHull(),face=boat&&boatFace(boat.x,boat.y,boat);
    if(!face||!inputAvailable())return false;
    if(!boat.charterId&&host.fleetBusy?.()){host.boatMessage?.('Finish fishing before landing.');return false;}
    endBoatTrip(boat,face);
    return true;
  }

  function reportRiverGrounding() {
    if(P.riverGroundingAt)return;
    P.riverGroundingAt=[P.fx,P.fy];
    host.boatMessage?.('Your hull touches bottom.');
  }

  function marketHullTouches(bridge,pose,approach=0) {
    return BoatRoutes.hullTouchesBox(pose,bridge.west,bridge.north-approach,bridge.east,bridge.south+approach);
  }

  function marketHullInSpan(bridge,live=false) {
    const fleet=sailingFleet();
    return fleet.some(boat=>{
      const aboard=live&&boat.id===P?.boatId;
      const x=aboard?P.fx:boat.x,y=aboard?P.fy:boat.y;
      if(!MarketDrawbridge.covers(bridge,x,y,5))return false;
      const pose=aboard&&!boat.land&&BoatRoutes.sailingSkiff(world,boat,x,y,boat.heading,fleet)||
        BoatRoutes.mooredSkiff(world,boat,x,y);
      return marketHullTouches(bridge,pose);
    });
  }

  function marketBridgeTick(dt) {
    const bridge=map.marketDrawbridge;
    if(!bridge||!MarketDrawbridge.covers(bridge,P.fx,P.fy,38))return;
    const hull=marketHullInSpan(bridge,true);
    // Walkers only block lifting. Keep advancing linger and closing on quiet ticks.
    if(!bridge.requested&&!hull){
      MarketDrawbridge.step(bridge,dt,false,false);
      return;
    }
    const overlaps=(x,y)=>MarketDrawbridge.covers(bridge,x,y,Movement.radius);
    const walkers=map.ents.filter(e=>!e.hidden&&!e.dead&&!e.venueFloor&&
      (overlaps(e.fx,e.fy)||overlaps(e.tx,e.ty)));
    MarketDrawbridge.step(bridge,dt,(!P.boatId&&!P.venueFloor&&overlaps(P.fx,P.fy))||walkers.length>0,
      hull);
    if(!bridge.demand||bridge.angle!==0)return;
    // The piloting loop normally leaves town actors paused. Keep anyone
    // already on the span walking to their bank before lifting the leaves.
    for(const actor of walkers) {
      if(actor.tx==null) {
        const dx=actor.x+.5<(bridge.west+bridge.east)/2?-1:1;
        if(!npcStepClear(actor,dx,0))continue;
        faceActor(actor,dx,0);
        sit(map,actor,actor.x+dx,actor.y);
        actor.tx=actor.x;actor.ty=actor.y;
      }
      if(!P.boatId)continue;
      const dx=actor.tx-actor.fx,dy=actor.ty-actor.fy,distance=Math.hypot(dx,dy);
      const step=Math.min(distance,ActorRig.speed(false)*dt);
      if(step>0) {
        actor.fx+=dx/distance*step;actor.fy+=dy/distance*step;
        advanceGait(actor,step,false);
      }
      if(step>=distance) {
        actor.fx=actor.tx;actor.fy=actor.ty;actor.tx=actor.ty=null;
      }
    }
  }

  function restoreMarketBridge(m,x,y,aboard) {
    const bridge=m.marketDrawbridge;
    if(!bridge)return [x,y];
    MarketDrawbridge.restore(bridge,marketHullInSpan(bridge));
    if(!aboard&&bridge.demand&&MarketDrawbridge.covers(bridge,x,y,Movement.radius)) {
      const nearerWest=x+.5<(bridge.west+bridge.east)/2;
      const west=Math.floor(bridge.west),east=Math.floor(bridge.east);
      const banks=nearerWest?[west,east]:[east,west];
      for(const bank of banks)
        if(!m.solid[y*m.w+bank]&&m.t[y*m.w+bank]!==4&&landmarkStepClear(m,bank,y,bank,y))
          return [bank,y];
    }
    return [x,y];
  }

  const pilotFlow={}, routeFlow={};
  function hullFlow(x,y,model,out) {
    if(WaterLocomotion.hasQueries())return WaterLocomotion.current(world,x,y,out)||Object.assign(out,{x:0,y:0});
    const downstream = model===PersonalBoats.riverboat && BoatRoutes.riverAt(world,Math.round(x),Math.round(y))?.downstream;
    out.x = downstream ? downstream[0] * model.driftSpeed : 0;
    out.y = downstream ? downstream[1] * model.driftSpeed : 0;
    return out;
  }

  let seaNotice='',lastSounding;
  function checkPassage(boat,dt,manual){
    if(!world.hydrology||!boat.trip||boat.charterId||typeof WaterPassages==='undefined'){
      seaNotice='';
      return false;
    }
    const x=P.x,y=P.y,dx=Math.sign(manual?.[0]??((P.path[0]?.[0]??x)-x)),
      dy=Math.sign(manual?.[1]??((P.path[0]?.[1]??y)-y));
    const last=lastSounding;
    if(!last||last.boat!==boat||last.x!==x||last.y!==y||last.dx!==dx||last.dy!==dy){
      const level=Hydrology.danger(world,x,y,boat.hull);
      const next=(dx||dy)?Hydrology.danger(world,x+dx*6,y+dy*6,boat.hull):level;
      const trail=last?.boat===boat?last.trail:[];
      const back=WaterPassages.retreat(trail,x,y,level,projectHeading);
      const narrow=level<2&&next<2&&BoatRoutes.narrowing(world,boat,x,y,dx,dy,D8(dx,dy));
      lastSounding={boat,x,y,dx,dy,level,next,trail,back,narrow,water:waterAtHelm(x,y)};
    }
    const {level,next,back}=lastSounding;
    if(running&&!locked&&!host.inputBlocked?.()){
      const previous=boat.instability||0,grace=boat.chopTime||0;
      if(WaterPassages.advance(boat,level,dt)&&recoverCapsizedBoat(boat)){
        seaNotice='';lastSounding=null;
        host.boatMessage?.('Your boat tipped. You’re back at the launch with your gear.');
        return true;
      }
      if(previous!==(boat.instability||0)||grace!==(boat.chopTime||0))host.boatMoved?.();
    }
    const message=level>=3?'Turn now':level===2?'Turn back':next>=2?'Rough water ahead':
      lastSounding.narrow?'Narrow water ahead':level===1||next===1?'Chop ahead':boat.instability?'Steadying':'';
    seaNotice=message+(back?' '+back:'');
    return false;
  }

  // Hold a bearing across small variations near an octant boundary.
  // The short clock is visual steering state, never part of a saved boat.
  let turnDelay=0;
  function driftHeading(boat,dt,flow,fleet){
    turnDelay=Math.max(0,turnDelay-dt);
    const head=boat.heading;
    if(turnDelay>0)return head;
    const angle=Math.atan2(-flow.x,flow.y)*4/Math.PI;
    const delta=(angle-head+12)%8-4;
    if(Math.abs(delta)<.6)return head;
    const next=(head+(delta<0?7:1))%8;
    turnDelay=.28;
    return BoatRoutes.navigableStep(world,boat,P.fx,P.fy,P.fx,P.fy,next,fleet)?next:head;
  }

  function pilotStep(dt,manual) {
    const boat=ownedHull();
    if(!boat||host.waterPaused?.()||document.hidden||map.pending)return;
    if(host.fishingBlocking?.()||host.boatCasting?.()){
      P.moving=false;P.path=[];
      return;
    }
    if(checkPassage(boat,dt,manual))return;
    const target=P.path[0];
    const model=PersonalBoats.classOf(boat.hull), riverboat=model===PersonalBoats.riverboat;
    const river=riverboat&&BoatRoutes.riverAt(world,P.x,P.y);
    const hasPhysicalCurrent=WaterLocomotion.hasQueries();
    const flow=hullFlow(P.fx,P.fy,model,pilotFlow);
    const drifting=!!(flow.x||flow.y)&&!target&&!manual&&!boat.land&&!boat.anchored&&running&&!locked&&
      !document.hidden&&!map.pending&&!host.inputBlocked?.();
    if(!drifting)turnDelay=0;
    else if(hasPhysicalCurrent)Hydrology.drift(world,P.fx,P.fy,flow,model===PersonalBoats.canoe);
    const dx=manual?.[0]??(target?target[0]-P.fx:drifting?flow.x:0);
    const dy=manual?.[1]??(target?target[1]-P.fy:drifting?flow.y:0);
    const arrivalTolerance=hasPhysicalCurrent ? .055 : .0001;
    const distance=Math.hypot(dx,dy);
    const lastGrounding=P.riverGroundingAt;
    if(lastGrounding&&Math.hypot(P.fx-lastGrounding[0],P.fy-lastGrounding[1])>=2)P.riverGroundingAt=null;
    if(boat.anchored||!drifting&&!inputAvailable()||distance<arrivalTolerance){
      P.moving=false;
      if(boat.anchored)P.path=[];
      else if(target&&distance<arrivalTolerance)P.path.shift();
      return;
    }
    if(manual)P.path=[];
    const fleet=sailingFleet();
    // Plotted legs keep their checked heading and manual input takes
    // over immediately. Only loose hulls turn with the current.
    let heading=drifting?driftHeading(boat,dt,flow,fleet):!manual&&target?target[2]:D8(dx,dy);
    if(drifting&&hasPhysicalCurrent)BoatRoutes.deflect(world,boat,P.fx,P.fy,heading,flow);
    const drive=river?model.riverSpeed:model.seaSpeed||PersonalBoats.seaSpeed;
    const [vx,vy]=drifting?[flow.x,flow.y]:
      WaterLocomotion.steer(dx,dy,drive,hasPhysicalCurrent?flow:{x:0,y:0},!!target);
    const velocity=Math.hypot(vx,vy);
    const speed=velocity*dt;
    if(velocity<.0001){P.moving=false;return;}
    // A boat can back off a bank in its current pose when there is no
    // room to turn the hull through 180 degrees at the threshold.
    if(heading===(boat.heading+4)%8){
      const fraction=Math.min(speed,.06,distance)/distance;
      const x=P.fx+vx/velocity*distance*fraction,y=P.fy+vy/velocity*distance*fraction;
      if(!BoatRoutes.sailingSkiff(world,boat,x,y,heading,fleet)&&
        BoatRoutes.sailingSkiff(world,boat,x,y,boat.heading,fleet))heading=boat.heading;
    }
    // An old save can already be on water too small for the new hull.
    // Let manual steering leave that position under the old centre rule.
    let recovering=!!manual&&!BoatRoutes.sailingSkiff(world,boat,P.fx,P.fy,boat.heading,fleet);
    const bridge=world.marketDrawbridge;
    const nearBridge=MarketDrawbridge.covers(bridge,P.fx,P.fy,7);
    let bridgeWait=false;
    const clears=(x,y,nx,ny)=>{
      if(Math.round(x)!==Math.round(nx)&&Math.round(y)!==Math.round(ny)&&
        (pilotBlocked(Math.round(nx),Math.round(y))||pilotBlocked(Math.round(x),Math.round(ny))))return false;
      const fits=BoatRoutes.sailingSkiff(world,boat,nx,ny,heading,fleet);
      if(fits&&boat.trip&&!BoatRoutes.navigableStep(world,boat,x,y,nx,ny,heading,fleet))return false;
      if(nearBridge&&fits) {
        if(marketHullTouches(bridge,fits,.65))bridge.requested=true;
        if(!MarketDrawbridge.open(bridge)&&marketHullTouches(bridge,fits)) {
          bridgeWait=true;
          bridge.requested=true;
          return false;
        }
      }
      if(fits)recovering=false;
      return !!fits||recovering&&BoatRoutes.hullIceFree(world,boat,nx,ny,heading)&&!BoatRoutes.groundsInRiver(world,boat,nx,ny,heading)&&
        !(nearBridge&&marketHullTouches(bridge,BoatRoutes.skiffPose({...boat,heading},nx,ny,null)));
    };
    P.moving=Movement.advance(P,vx,vy,target?Math.min(speed,distance):speed,pilotBlocked,(x,y)=>{
      boat.x=x;
      boat.y=y;
      boat.land=null;
      pilotRegion(x,y);
      host.revealSurface?.(x,y);
      host.boatMoved?.();
    },clears)>.00001;
    if(P.moving&&(!drifting||heading!==boat.heading)){
      boat.heading=P.d8=heading;
      if(drifting)host.boatMoved?.();
      P.dir=dirOf(dx,dy);
    }else if(!P.moving&&!bridgeWait){
      const ahead=Math.min(speed,distance)/velocity;
      if(!drifting&&BoatRoutes.groundsInRiver(world,boat,P.fx+ahead*vx,P.fy+ahead*vy,heading))reportRiverGrounding();
      const goal=target&&P.path.at(-1);
      const retry=goal&&hasPhysicalCurrent&&P.routeRetry!==goal;
      P.path=[];
      if(retry){sailTo(goal[0],goal[1],true);P.routeRetry=P.path.at(-1);}
    }
  }

  function waterRoute(start,goal,position=start) {
    const boat=ownedHull(),fleet=sailingFleet();
    const clear=(x,y)=>BoatRoutes.clear(world,x,y,fleet,boat.id,boat.hull);
    const check=BoatRoutes.courseCheck(world,boat,fleet,start,goal,position);
    const route=Navigation.create(world.w,world.h,clear,(x,y,nx,ny,prev)=>{
      const arrival=prev>=0?D8(x-prev%world.w,y-Math.floor(prev/world.w)):null;
      return check(x,y,nx,ny,D8(nx-x,ny-y),arrival);
    },{diagonal:true,withApproach:!!boat.trip,edgeCost:WaterLocomotion.hasQueries() ? (x,y,nx,ny,length)=>{
      const model=PersonalBoats.classOf(boat.hull);
      const speed=model===PersonalBoats.riverboat&&BoatRoutes.riverAt(world,x,y) ? model.riverSpeed :
        model.seaSpeed||PersonalBoats.seaSpeed;
      const flow=hullFlow((x+nx)/2,(y+ny)/2,model,routeFlow);
      const dx=nx-x,dy=ny-y,n=Math.hypot(dx,dy);
      const [vx,vy]=WaterLocomotion.steer(dx,dy,speed,flow,true);
      const progress=(vx*dx+vy*dy)/n;
      return progress>0 ? Math.max(length,Math.ceil(64*n/progress)) : Infinity;
    } : undefined});
    return route.route(start,goal)?.path;
  }

  function sailTo(x,y,retry=false) {
    if(!retry)P.routeRetry=null;
    const boat=ownedHull();
    if(!boat)return;
    if(boat.anchored){host.boatMessage?.('Raise the anchor to sail.');return;}
    if(boat.hull!==PersonalBoats.riverboat.id&&BoatRoutes.riverAt(world,x,y)&&
      !BoatRoutes.passable(world,x,y,boat.hull)){
      P.path=[];
      reportRiverGrounding();
      return;
    }
    const route=waterRoute([P.x,P.y],[x,y],[P.fx,P.fy]);
    P.path=route?.slice(1).map(([nx,ny],i)=>[nx,ny,D8(nx-route[i][0],ny-route[i][1])])||[];
  }

  function advanceBoatFromDock(dx,dy) {
    const boat=ownedHull();
    if(!boat||boat.anchored)return false;
    const x=boat.x+dx, y=boat.y+dy, heading=D8(dx,dy);
    if(!BoatRoutes.boatPosition(world,{...boat,x,y}) ||
        !BoatRoutes.skiffRouteStep(world,boat,boat.x,boat.y,x,y,heading,sailingFleet()))return false;
    Object.assign(boat,{x,y,land:null,heading});
    P.d8=heading;
    boatPlace(x,y,boat.id);
    return true;
  }

  function* riverPracticeStarts(boat) {
    const fleet=boatFleet(), tried=[];
    for(const [cell,current] of world.riverNavigation||[]){
      if(!current.riverboatOnly||current.transition)continue;
      const x=cell%world.w,y=Math.floor(cell/world.w);
      if(tried.some(([a,b])=>Math.hypot(x-a,y-b)<8))continue;
      const [dx,dy]=current.downstream,heading=D8(dx,dy);
      const start={x,y,heading,land:null,anchored:false};
      const downstreamX=x+dx*4,downstreamY=y+dy*4;
      if(!BoatRoutes.boatPosition(world,{...boat,...start})||
        !BoatRoutes.riverAt(world,Math.round(downstreamX),Math.round(downstreamY)))continue;
      const origin={x,y,boatId:boat.id,hull:boat.hull};
      if(!fishingShoreOffsets.some(([u,v])=>BoatRoutes.fishableWater(world,origin,{x:x+u,y:y+v})))continue;
      if(!BoatRoutes.skiffRouteStep(world,boat,x,y,downstreamX,downstreamY,heading,fleet))continue;
      tried.push([x,y]);
      yield start;
      if(tried.length===12)return;
    }
  }

  function ownedBoatSites() {
    if(!world)return [];
    const docks=PersonalBoats.launchDocks.map(d=>({id:'boat-dock:'+(d.bodyId?d.id:d.region),kind:'boatdock',
      name:d.bodyId?'Central Lake launch':host.regionName(d.region)+' boat seller',r:d.region,x:d.x,y:d.y}));
    docks.push(...(world.waterLandmarks||[]));
    // A walker follows the bank waypoint. A pilot uses its surveyed wet
    // neighbour, including on the upstream face of a narrow channel.
    if(typeof LivingChannels!=='undefined'&&LivingChannels.gorges){
      for(const [i,gate] of LivingChannels.gorges.entries()){
        for(const side of ['upper','lower']){
          const [x,y]=gate[side],reach=WaterPassages.sites[i];
          docks.push({id:'gorge-bank:'+i+':'+side,kind:'sailingsite',name:reach.name+' · '+side+' launch',
            r:world.reg[y*world.w+x]||Geography.region(x,y),x,y,berth:gate[side+'Berth']});
        }
      }
    }
    for(const site of world.livingIslands?.sites||[]){
      const [x,y]=site.landing;
      const lead=site.id.startsWith('R')?world.livingIslands.sites.find(s=>s.id==='O'+site.region):null;
      docks.push({id:'island:'+site.id,kind:'sailingsite',name:site.name,r:site.region,x,y,
        expedition:site.id.startsWith('R'),lead:lead?.landing});
    }
    for(const site of PersonalBoats.waters){
      const name=site.id.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join(' ');
      docks.push({id:site.id,kind:'sailingsite',name,r:site.region,x:site.x,y:site.y});
    }
    const places=boatFleet().filter(boat=>boat.id===piloting()||boat.charterId).map(boat=>{
      const approach=boat.land||BoatRoutes.landings(world,boat.x,boat.y)[0];
      const shoreRegion=approach&&world.reg[approach[1]*world.w+approach[0]];
      const waterRegion=BoatRoutes.fishableWater(world,{x:boat.x,y:boat.y,boatId:boat.id},boat)?.region;
      return {id:'personal-boat:'+boat.id,kind:'personalboat',name:PersonalBoats.label(boat),
        boatId:boat.id,x:boat.x,y:boat.y,r:shoreRegion||waterRegion||boat.dock,approach,
        ...(boat.charterId?{charter:true}:{})};
    });
    const boat=ownedHull();
    if(PersonalBoats.validTrip(boat)){
      const [x,y]=boat.trip.launch;
      places.push({id:'personal-launch:'+boat.id,kind:'personalboat',name:'Launch · '+PersonalBoats.label(boat),
        boatId:boat.id,x,y,r:world.reg[y*world.w+x]||boat.dock,approach:[x,y]});
    }
    return docks.concat(places);
  }


  function islandLandingGoals(site) {
    const island=Geography.lakeIslandAt(site.x,site.y);
    if(!island)return [];
    const goals=[];
    for(let y=site.y-18;y<=site.y+18;y++)for(let x=site.x-18;x<=site.x+18;x++){
      if(pilotBlocked(x,y))continue;
      if(BoatRoutes.landings(world,x,y).some(at=>Geography.lakeIslandAt(...at)===island))
        goals.push([x,y]);
    }
    return goals.sort(([x,y],[a,b])=>Math.hypot(x-P.x,y-P.y)-Math.hypot(a-P.x,b-P.y));
  }

  function pilotGuide(site) {
    if(site.id?.startsWith('island:')){
      const beach=world.livingIslands?.sites.find(s=>s.id===site.id.slice(7));
      const at=BoatRoutes.islandBearing(world,ownedHull(),mooringFleet(),beach);
      if(!at)return null;
      return {at,name:site.name,distance:Math.ceil(Math.hypot(at[0]-P.fx,at[1]-P.fy)),
        arrived:at[0]===P.x&&at[1]===P.y};
    }
    const key=[piloting(),site.id,site.x,site.y].join(':');
    const start=[P.x,P.y];
    const index=at=>at[1]*world.w+at[0];
    let cursor=boatGuide?.key===key?boatGuide.indices.get(index(start)):null;
    if(cursor==null){
      if(boatGuide?.key===key&&boatGuide.failed===index(start))return null;
      const island=site.kind==='sailingsite'?islandLandingGoals(site):[];
      const goals=site.berth?[site.berth]:island.length?island:site.boatId===piloting()&&!site.id?.startsWith('personal-launch:')||!site.boatId&&!pilotBlocked(site.x,site.y)?[[site.x,site.y]]:
        [[site.x+1,site.y],[site.x-1,site.y],[site.x,site.y+1],[site.x,site.y-1]];
      let path;
      for(const goal of goals){
        if(pilotBlocked(...goal))continue;
        path=waterRoute(start,goal);
        if(path)break;
      }
      boatGuide={key,path,indices:new Map(path?.map((at,i)=>[index(at),i])),failed:path?null:index(start)};
      if(!path)return null;
      cursor=0;
    }
    const remaining=boatGuide.path.length-1-cursor;
    const at=boatGuide.path.at(-1);
    return {at,name:site.name,distance:Math.ceil(Math.hypot(at[0]-P.fx,at[1]-P.fy)),arrived:!remaining};
  }

  function sceneFishingOrigin() {
    if(map!==world||!P||isSwimming()||P.boatId&&!ownedHull()||P.venueFloor||P.venueSteps||
      world.blds.some(b=>b.enter&&buildingContainsPlayer(b)))return null;
    if(!P.boatId&&world.hydrology&&waterSurface()&&waterMode(P.fx,P.fy,false)==='wade'){
      if(host.mounted?.()||waterFoot.ice!=='open'||P.x!==Math.round(P.fx)||P.y!==Math.round(P.fy)||
        !openFooting(P.x,P.y,waterFoot)||playerMovementTile(P.x,P.y))return null;
      return {x:P.x,y:P.y,wading:true};
    }
    return {x:P.x,y:P.y,boatId:P.boatId,hull:ownedHull()?.hull};
  }

  function sceneFishableWater(target,origin=sceneFishingOrigin(),includeDistant=false) {
    const context=(includeDistant?BoatRoutes.inspectCastOpportunity:BoatRoutes.fishableWater)(map,origin,target);
    return context&&{...context,worldId:host.boatWorld()};
  }

  function updateBoatControls() {
    if(!boatControls)return;
    const buttons=[];
    if(map===world&&interactionAvailable()&&!P.venueFloor&&!host.boatIntro?.()){
      if(piloting()){
        const boat=ownedHull();
        const casts=host.charterCasts?.(boat?.id);
        const rapid=lastSounding?.boat===boat?lastSounding.water==='Rapids':
          world.hydrology&&Hydrology.sample(world,P.x+.5,P.y+.5).hazard==='rapids';
        if(boat)buttons.push([boat.anchored?'Raise anchor':rapid?'No anchor':'Drop anchor',()=>{
          if(ownedHull()!==boat)return;
          if(!boat.anchored&&world.hydrology&&Hydrology.sample(world,P.x+.5,P.y+.5).hazard==='rapids')return;
          boat.anchored=!boat.anchored;
          clearSceneControls();
          host.boatSave();
          updateBoatControls();
        },'anchor',rapid&&!boat.anchored]);
        if(boatFace(P.x,P.y))buttons.push(['Land',()=>{if(landBoat())host.boatSave();}]);
        if(host.openBoatHold){
          const label=casts==null?'Hold':casts===0?'Hold · Return to Tallyport':'Hold · '+casts+(casts===1?' cast left':' casts left');
          buttons.push([label,()=>host.openBoatHold(piloting()),'hold']);
        }
      }else{
        let shownLanding=false;
        for(const boat of boatFleet(true)){
          if(boat.stowed){
            if(!shownLanding&&host.openBoatHold&&boat.lastBank?.[0]===P.x&&boat.lastBank[1]===P.y){
              buttons.push(['Hold · '+PersonalBoats.label(boat),()=>host.openBoatHold(boat.id)]);
              shownLanding=true;
            }
            continue;
          }
          // Landing faces are one cardinal step from the hull. A dock
          // hold also accepts the tile next to that face.
          const distance=Math.abs(P.x-boat.x)+Math.abs(P.y-boat.y);
          if(distance>2)continue;
          if(distance===1&&canBoard(boat))buttons.push(['Board '+PersonalBoats.label(boat),()=>{if(boardBoat(boat.id))host.boatSave();}]);
          if(host.openBoatHold&&boatHoldAccess(host.boatWorld(),boat.id))
            buttons.push(['Hold · '+PersonalBoats.label(boat),()=>host.openBoatHold(boat.id)]);
        }
        const seller=nearbyBoatSeller();
        if(seller)buttons.push(['Boat seller',()=>interactNear(seller)]);
      }
    }
    const helm=buttons.some(([, ,part])=>part==='hold')?ownedHull():null;
    const live=helm&&lastSounding?.boat===helm?lastSounding:null;
    const notice=live?seaNotice:'';
    const key=buttons.map(([name,,part,disabled])=>[name,part,!!disabled].join(':')).join('|')+
      '|'+(helm?.id||0)+'|'+(live?.water||'')+'|'+(live?.level??0)+'|'+notice;
    const tile=P?.x+':'+P?.y;
    if(boatControls.dataset.options===key&&(helm||boatControls.dataset.tile===tile)){
      if(helm)refreshBuoyancy(helm);
      return;
    }
    boatControls.dataset.tile=tile;
    boatControls.dataset.options=key;
    const controls=[];
    helmGauge=null;
    let panel,deck;
    if(helm){
      panel=document.createElement('div');
      panel.className='helm-panel';
      const status=document.createElement('div');
      status.className='stability';
      status.dataset.danger=live?.level??0;
      const symbol=live?.level>=3?'✕':live?.level===2?'!':'✓';
      const caption=document.createElement('strong');
      caption.textContent=symbol+' '+(live?.water||waterAtHelm(P.x,P.y));
      status.append(caption);
      if(notice){
        const warning=document.createElement('span');
        warning.textContent=notice;
        status.append(warning);
      }
      const meter=document.createElement('span');
      meter.className='hpbar';
      meter.setAttribute('role','meter');
      meter.setAttribute('aria-label','Boat stability');
      meter.setAttribute('aria-valuemin','0');
      meter.setAttribute('aria-valuemax','100');
      const fill=document.createElement('i'),label=document.createElement('b');
      meter.append(fill,label);
      helmGauge={meter,fill,label};
      refreshBuoyancy(helm);
      deck=document.createElement('div');
      deck.className='helm-deck';
      panel.append(status,meter,deck);
    }
    for(const [name,act,part,disabled] of buttons){
      const button=document.createElement('button');
      button.type='button';
      if(part&&deck){
        button.className='helm-'+part;
        const paint=document.createElement('img');
        paint.draggable=false;
        paint.alt='';
        paint.src='art/ui/boat-'+part+'.webp';
        const caption=document.createElement('span');
        caption.textContent=name;
        button.append(paint,caption);
        button.disabled=!!disabled;
        if(part==='anchor'){
          button.setAttribute('aria-pressed',String(!!helm.anchored));
          if(disabled)button.title='Cannot anchor in rapids';
        }
        deck.append(button);
      }else{
        button.className='btn sm';
        button.textContent=name;
        controls.push(button);
      }
      button.addEventListener('click',act);
    }
    if(panel)controls.push(panel);
    boatControls.replaceChildren(...controls);
  }

  let helmGauge=null;
  function refreshBuoyancy(boat){
    if(!helmGauge)return;
    const percent=Math.round(100*(1-(boat.instability||0)));
    if(helmGauge.percent===percent)return;
    const {fill,label,meter}=helmGauge;
    helmGauge.percent=percent;
    meter.setAttribute('aria-valuenow',percent);
    fill.style.width=percent+'%';
    label.textContent='Stability '+percent+'%';
  }

  function waterAtHelm(x,y){
    if(!world.hydrology)return 'Calm water';
    const sample=Hydrology.sample(world,x+.5,y+.5);
    if(sample.kind==='sea'){
      const band=Hydrology.exposure(world,x,y);
      return WaterPassages.bands[band]+(band<4?' sea':'');
    }
    if(sample.hazard==='rapids')return 'Rapids';
    if(Hydrology.poolAt(world,x,y))return 'Quiet pool';
    if(sample.kind==='mouth')return 'River mouth';
    return ({pond:'Pond',pool:'Pool',lake:'Lake',river:'River',stream:'Stream'})[sample.kind]||'Inland water';
  }

  function boatPaintLayer(list,depth,draw) {
    const layer=[depth,null,draw];
    layer.boat=true;
    list.push(layer);
  }

  const paintedHullRequests=new Set();
  function skiffHeading(dx,dy) {
    return (Math.round((Math.atan2(-dy,-dx)-Math.PI/2)/(Math.PI/4))+8)%8;
  }
  // The pose vector points to the transom. Its negative is the pointed end
  // of BoatRoutes.skiffWaterline. Mirror only across the camera's vertical.
  const fleetAngles=[6,1,4,3,4,5,6,7];
  const hullPaintPath=(hull,bearing)=>'fleet/'+hull+(hull==='tender'?'':'-'+bearing)+'.webp';
  function requestHullPaint(hull){
    if(paintedHullRequests.has(hull))return;
    paintedHullRequests.add(hull);
    for(const bearing of [1,3,4,5,6,7])img(hullPaintPath(hull,bearing),false,false);
  }

  // Hand traces of the foreground rail, as percentages of the complete
  // painting. Order is aft quarter, forward quarter, broadside, aft, bow.
  // These are ownership cuts. No stroke or fill is added to any boat.
  const fleetRails={
    'coastal-skiff':[
      [[0,69],[19,80],[46,70],[73,52],[88,34],[100,5]],
      [[0,10],[7,38],[21,59],[41,73],[66,82],[100,85]],
      [[0,57],[20,69],[56,74],[81,65],[100,16]],
      [[0,47],[12,77],[84,77],[100,52]],[[0,56],[14,73],[49,80],[86,73],[100,55]]],
    canoe:[
      [[0,83],[17,84],[39,76],[62,64],[86,42],[100,4]],
      [[0,4],[12,43],[32,61],[58,76],[83,84],[100,84]],
      [[0,32],[24,71],[52,76],[77,70],[100,32]],
      [[0,60],[22,78],[52,83],[80,78],[100,60]],[[0,60],[22,78],[52,83],[80,78],[100,60]]],
    riverboat:[
      [[0,78],[26,83],[90,33],[100,5]],[[0,8],[67,81],[100,72]],
      [[0,63],[35,72],[89,69],[100,10]],
      [[0,75],[13,82],[85,82],[100,76]],[[0,77],[21,84],[80,84],[100,76]]],
    'fishing-lugger':[
      [[0,72],[22,83],[49,73],[69,59],[87,40],[100,9]],
      [[0,10],[11,37],[32,56],[60,72],[82,76],[100,77]],
      [[0,73],[22,81],[52,83],[79,78],[100,56]],
      [[0,53],[20,80],[80,80],[100,53]],[[0,48],[18,66],[50,85],[82,66],[100,48]]],
    'offshore-boat':[
      [[0,66],[25,78],[48,68],[71,52],[91,31],[100,10]],
      [[0,10],[11,36],[32,61],[56,71],[56,48],[85,46],[100,69]],
      [[0,55],[24,68],[54,71],[79,63],[100,29]],
      [[0,55],[17,75],[84,75],[100,55]],[[0,51],[22,47],[50,36],[79,48],[100,52]]],
    tender:[[[0,6],[16,36],[37,57],[61,72],[86,80],[100,61]]]
  };
  function hullRegistration(hull,heading){
    const bearing=fleetAngles[heading],mirror=hull!=='tender'&&(heading===0||heading===2);
    const {length,beam}=hull==='tender'?HARBOUR_VESSELS.pi_sailboat:PersonalBoats.classOf(hull);
    const side=bearing===1||bearing===5,end=bearing===3||bearing===7;
    const trace=side?2:end?(bearing===3?3:4):bearing===4||hull==='tender'?0:1;
    const rail=fleetRails[hull][trace];
    const lengthPx=length*T,beamPx=beam*T;
    // Transom corners extend beyond their centre on the diagonal. Raised
    // posts and rigs get their own headroom above the projected waterline.
    const width=Math.ceil(side?lengthPx*Math.SQRT2:end?beamPx*Math.SQRT2:lengthPx+.36*beamPx);
    const run=side?beamPx/Math.SQRT2:end?lengthPx/Math.SQRT2:(lengthPx+.36*beamPx)/2;
    const headroom=hull==='fishing-lugger'?[21,28,35,10,10][trace]:
      hull==='offshore-boat'?[15,11,21,14,9][trace]:hull==='tender'?12:hull==='canoe'?4:7;
    const height=Math.ceil(run+headroom);
    const offset=side||end?0:beamPx*.18*(heading===4||heading===0?1:-1);
    return {bearing,mirror,rail,width,height,left:-Math.round(width/2+offset),top:-Math.round(height-run/2)};
  }

  function skiffPlacement(boat,x,y,aboard) {
    if(!aboard||boat.land&&!P.moving)return BoatRoutes.mooredSkiff(world,boat,x,y);
    return BoatRoutes.sailingSkiff(world,boat,x,y,boat.heading,boatFleet())||
      BoatRoutes.skiffPose(boat,x,y,null);
  }


  // Each master pixel belongs to exactly one pass. Applying the near mask by
  // ownership preserves the original alpha on the antialiased silhouette.
  function splitHullPaint(full,g,mask) {
    const size=[full.width,full.height];
    const back=mk(...size),front=mk(...size);
    const background=back.getContext('2d'),foreground=front.getContext('2d');
    const paint=g.getImageData(0,0,...size),depth=mask.getImageData(0,0,...size).data;
    const behind=background.createImageData(...size),ahead=foreground.createImageData(...size);
    const rgba=paint.data;
    for(let i=0;i<rgba.length;i+=4){
      const layer=depth[i+3]>=128?ahead.data:behind.data;
      layer[i]=rgba[i];layer[i+1]=rgba[i+1];layer[i+2]=rgba[i+2];layer[i+3]=rgba[i+3];
    }
    background.putImageData(behind,0,0);
    foreground.putImageData(ahead,0,0);
    return {full,back,front};
  }

  const paintedSkiffs=new Map();

  function paintedHull(hull,dx,dy) {
    const heading=skiffHeading(dx,dy),key=hull+':'+heading+':'+K;
    if(paintedSkiffs.has(key))return paintedSkiffs.get(key);
    const {width,height,left,top,bearing,mirror,rail}=hullRegistration(hull,heading);
    const source=img(hullPaintPath(hull,bearing),false,false);
    if(!source.ok)return null;
    const w=width*K,h=height*K,full=mk(w,h),cut=mk(w,h);
    const master=full.getContext('2d',{willReadFrequently:true});
    const mask=cut.getContext('2d',{willReadFrequently:true});
    if(mirror){master.translate(w,0);master.scale(-1,1);}
    master.drawImage(source.im,0,0,w,h);
    // Clip a second copy of the same master to its rail for the existing
    // one-owner split. A translucent edge retains its original coverage.
    mask.beginPath();
    mask.moveTo(mirror?w:0,h);
    for(const [x,y] of rail)mask.lineTo((mirror?100-x:x)*w/100,y*h/100);
    mask.lineTo(mirror?0:w,h);
    mask.closePath();mask.clip();mask.drawImage(full,0,0);
    const view={...splitHullPaint(full,master,mask),left,top,width,height,bearing,mirror};
    if(paintedSkiffs.size>=12)paintedSkiffs.delete(paintedSkiffs.keys().next().value);
    paintedSkiffs.set(key,view);
    return view;
  }

  function skiffLineExit(target) {
    const boat=ownedHull();
    if(!boat)return null;
    const {dx,dy,cx,cy}=skiffPlacement(boat,P.fx,P.fy,true);
    const {length,beam}=PersonalBoats.classOf(boat.hull);
    const x=P.fx+.5-cx,y=P.fy+.5-cy;
    const stepX=target.x-P.fx,stepY=target.y-P.fy;
    const edges=[
      {from:x*dx+y*dy,step:stepX*dx+stepY*dy,limit:length/2,depth:dx+dy},
      {from:-x*dy+y*dx,step:-stepX*dy+stepY*dx,limit:beam/2,depth:dx-dy}
    ];
    const [a,b]=edges.map(edge=>{
      const side=Math.sign(edge.step);
      return {at:side?(edge.limit-side*edge.from)/Math.abs(edge.step):Infinity,
        near:side*edge.depth>.001};
    });
    const exit=a.at<b.at?a:b;
    return exit.near&&exit.at>0&&exit.at<1?exit.at:null;
  }

  function skiffCastPose() {
    const boat=ownedHull();
    if(!boat)return null;
    const {dx,dy,cx,cy}=skiffPlacement(boat,P.fx,P.fy,true);
    return {dx,dy,cx,cy,hull:PersonalBoats.classOf(boat.hull)};
  }

  function skiffCoversCast(x,y,pose=skiffCastPose()) {
    if(!pose)return false;
    const {dx,dy,cx,cy,hull}=pose;
    const px=x+.5-cx,py=y+.5-cy;
    return Math.abs(px*dx+py*dy)<hull.length/2+.12&&
      Math.abs(-px*dy+py*dx)<hull.beam/2+.12;
  }

  // This is a painted wake, projected onto the same water plane as the hull.
  // Leave two faint impressions at actual past positions as the boat turns.
  let sternTrail;
  const stillWater=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
  function sternLayer(list,depth,boat,cx,cy){
    if(stillWater?.matches||!running){sternTrail=null;return;}
    const now=performance.now();
    let trail=sternTrail;
    if(!trail||trail.boat!==boat||now-trail.time>400||Math.hypot(cx-trail.x,cy-trail.y)>1){
      sternTrail={boat,x:cx,y:cy,time:now,travel:0,foam:[]};
      return;
    }
    // Artwork headings can point along the transom, and a boat can reverse.
    // Use the actual travelled vector, including side drift.
    const vx=cx-trail.x,vy=cy-trail.y;
    const distance=Math.hypot(vx,vy);
    const elapsed=now-trail.time;
    trail.x=cx;trail.y=cy;trail.time=now;
    const moving=P.moving&&!boat.anchored&&!boat.land&&distance>.0001;
    const hull=PersonalBoats.classOf(boat.hull);
    if(moving){
      const dx=vx/distance,dy=vy/distance;
      trail.travel+=distance;
      const speed=Math.min(1,1000*distance/Math.max(1,elapsed)/3);
      if(!trail.tip||trail.travel>.68){
        if(trail.tip)trail.foam.unshift(trail.tip);
        if(trail.foam.length>2)trail.foam.pop();
        trail.travel=0;
        trail.tip={};
      }
      const tip=trail.tip;
      tip.x=cx-dx*hull.length*.28;tip.y=cy-dy*hull.length*.28;
      tip.dx=dx;tip.dy=dy;tip.time=now;
      tip.alpha=(tip.alpha??speed)*.75+speed*.25;
    }
    if(!trail.tip||now-trail.tip.time>800)return;
    const source=img('g/boat-wake.webp',false,false);
    if(!source.ok)return;
    const length=Math.min(hull.length*1.05,5.5),span=hull.beam*2.7;
    boatPaintLayer(list,depth-.02,g=>{
      const [x,y]=sceneGroundPoint(cx,cy);
      g.save();
      g.transform(T*(tallyView?.a??1),T*(tallyView?.b??0),T*(tallyView?.c??0),T*(tallyView?.d??1),x,y);
      const paint=(stamp,strength)=>{
        const alpha=strength*stamp.alpha*(1-(now-stamp.time)/800);
        if(alpha<.025)return;
        const {dx,dy}=stamp;
        const x=stamp.x-cx,y=stamp.y-cy;
        g.save();
        // Crop to wet tiles so a stern beside a bank cannot foam over grass or a deck.
        const midX=stamp.x-dx*length/2,midY=stamp.y-dy*length/2;
        const w=(Math.abs(dx)*length+Math.abs(dy)*span)/2,h=(Math.abs(dy)*length+Math.abs(dx)*span)/2;
        let clip=false;
        for(let j=Math.floor(midY-h);j<=midY+h;j++)for(let i=Math.floor(midX-w);i<=midX+w;i++){
          const k=j*world.w+i;
          if(world.t[k]===4&&!world.hydrology?.ice?.has(k)&&!world.bridgeWater?.has(k))continue;
          if(!clip){g.beginPath();g.rect(midX-w-cx-1,midY-h-cy-1,2*w+2,2*h+2);clip=true;}
          g.rect(i-cx,j-cy,1,1);
        }
        if(clip){g.clip('evenodd');g.beginPath();}
        g.globalAlpha*=alpha;
        g.transform(-dy,dx,-dx,-dy,x,y);
        g.drawImage(source.im,-span/2,0,span,length);
        g.restore();
      };
      for(const stamp of trail.foam)paint(stamp,.22);
      paint(trail.tip,.94);
      g.restore();
    });
  }

  // Standing contacts in open footwells, as percentages of the six
  // authored views (1, 3, 4, 5, 6, 7). They travel with the boat even
  // when the mooring solver shifts its centre clear of a bank.
  const fleetHelm={
    canoe:[[50,55],[50,51],[49,51],[50,55],[50,51],[50,51]],
    'coastal-skiff':[[50,54],[50,52],[47,51],[50,54],[48,52],[50,51]],
    riverboat:[[50,53],[50,51],[49,51],[50,53],[49,50],[50,52]],
    'fishing-lugger':[[52,68],[50,62],[45,55],[48,68],[45,52],[36,53]],
    'offshore-boat':[[59,55],[50,62],[39,54],[41,55],[39,41],[50,29]]
  };
  function fleetPilotContact(hull,view,atX,atY){
    const index=[1,3,4,5,6,7].indexOf(view.bearing);
    const [u,v]=fleetHelm[hull][index];
    const [px,py]=tallyView.project(P.fx+.5,P.fy+.5,tallyPlayerElevation());
    return [atX+view.width*(view.mirror?100-u:u)/100-px,atY+view.height*v/100-py];
  }
  function placeFleetPilot(list,start,[dx,dy]){
    // Keep actor and shadows between the two hull passes. The fishing rod
    // takes its grip from this same corrected actor layer.
    for(let i=start;i<list.length;i++){
      list[i][2]+=dx;
      list[i][3]+=dy;
    }
    const bounds=P.rendered;
    if(!bounds)return;
    for(const key of ['headX','leftX','rightX','left','right'])if(Number.isFinite(bounds[key]))bounds[key]+=dx;
    for(const key of ['headY','topY','bottomY','bottom'])if(Number.isFinite(bounds[key]))bounds[key]+=dy;
  }
  function boatLayers(list,left,top,heroDepth) {
    if(map!==world)return;
    let helm;
    for(const site of PersonalBoats.waters){
      if(Math.abs(site.x-P.fx)>22||Math.abs(site.y-P.fy)>22)continue;
      const tile=site.y*world.w+site.x;
      if(world.t[tile]===4)continue;
      const rockX=site.id==='pier-skerry'?site.x+.7:site.x;
      const decorations=site.id==='reed-cove'
        ? [['pi_reeds',site.x-.9,site.y-.7],['pi_reeds',site.x+.5,site.y+.9]]
        : site.id==='shell-beach'?[]
        : [['rock0',rockX,site.y]];
      for(const [kind,gx,gy] of decorations){
        const native=spr(kind,site.region);
        if(!native?.c)continue;
        const [x,y]=tallyEffectPoint(gx,gy,0,left,top), scale=kind==='rock0'?.62:.78;
        boatPaintLayer(list,gx+gy,g=>g.drawImage(native.c,layerPixel(x-native.ax*scale),layerPixel(y-native.ay*scale),
          lw(native.c)*scale,lh(native.c)*scale));
      }
    }
    for(const boat of sailingFleet()){
      const aboard=boat.id===piloting(),x=aboard?P.fx:boat.drawX??boat.x,y=aboard?P.fy:boat.drawY??boat.y;
      if(Math.abs(x-P.fx)>30||Math.abs(y-P.fy)>30)continue;
      requestHullPaint(boat.hull);
      const {dx,dy,cx,cy}=boat.travelerVessel ?
        BoatRoutes.sailingSkiff(world,boat,x,y,boat.heading,[])||BoatRoutes.skiffPose(boat,x,y,null) :
        skiffPlacement(boat,x,y,aboard);
      const view=paintedHull(boat.hull,dx,dy);
      if(!view)continue;
      const {full,back,front,left:ox,top:oy,width,height}=view;
      const [px,py]=sceneGroundPoint(cx,cy);
      const atX=layerPixel(px)+ox,atY=layerPixel(py)+oy;
      if(aboard&&tallyView)helm=fleetPilotContact(boat.hull,view,atX,atY);
      const draw=image=>g=>g.drawImage(image,atX,atY,width,height);
      const depth=tallyView?x+y+1:aboard?heroDepth:y*T+15;
      if(aboard)sternLayer(list,depth,boat,cx,cy);
      boatPaintLayer(list,aboard?depth-.01:depth,draw(aboard?back:full));
      if(aboard)boatPaintLayer(list,depth+.01,draw(front));
    }
    return helm;
  }
