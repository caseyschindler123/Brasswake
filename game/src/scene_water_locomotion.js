  const waterFoot = {}, waterTest = {}, swimFlow = {};
  let lastSwimSeconds = 0;
  const waterSurface = () => !!map && map === world && !!P && !P.venueFloor && !P.venueSteps &&
    !map.ship && !map.venue && !map.dungeon && !piloting() && WaterLocomotion.hasQueries();
  const isSwimming = () => waterSurface() && !!P.swim;

  const onWaterLevel = () => !!(P?.swim || P?.wading && !P.waterRide && !host.mounted?.());
  function waterMode(x, y, mounted, sample = waterFoot, wet = onWaterLevel()) {
    const surface = WaterLocomotion.sample(map, x, y, sample);
    const below = wet && !mounted && surface?.deck &&
      WaterLocomotion.channel(map, Math.round(y)*map.w + Math.round(x));
    return WaterLocomotion.mode(surface, mounted, below);
  }

  function savedWaterMode(position, surface, footing) {
    const wet = footing === 'swim' || footing === 'wade';
    const below = wet && surface?.deck &&
      WaterLocomotion.channel(world, Math.round(position[1])*world.w + Math.round(position[0]));
    return WaterLocomotion.mode(surface, footing === 'ride-water', below);
  }

  function footingFor(mode,surface) {
    if(surface.ice==='stable')return 'ice';
    if(mode==='wade'||mode==='ride-water'||mode==='swim')return mode;
    return null;
  }

  function openFooting(x, y, surface) {
    const i = y * world.w + x;
    return (world.t[i] === 4 || onWaterLevel() && WaterLocomotion.channel(world,i)) &&
      surface.kind !== 'lava' && !world.o[i] &&
      (surface.underlyingWater || surface.ice === 'stable' || surface.deck) &&
      !world.boatObstacles?.has(i);
  }

  const wadeSample={};
  function kneeDepth(x,y){
    const level=world.waterBed?.[y*world.w+x]&7;
    return level===1?.45:level===2?.84:level===3?1.17:1;
  }
  function neighbouringDepth(x,y) {
    const mode=waterMode(x,y,false,wadeSample);
    if(wadeSample.ice!=='open'||!openFooting(x,y,wadeSample))return 0;
    return mode==='swim'?1.5:mode==='wade'?kneeDepth(x,y):0;
  }

  function wadeDepth() {
    if(!P.wading||P.swim||P.waterRide||host.mounted?.()||!waterSurface()||
        waterMode(P.fx,P.fy,false,wadeSample)!=='wade'||wadeSample.ice!=='open')return 0;
    return WaterLocomotion.immersion(P.fx,P.fy,neighbouringDepth,kneeDepth(Math.round(P.fx),Math.round(P.fy)));
  }

  // The measured knee is 18 native pixels above the registered ground.
  // Ease down on the deep lip until the surface meets the swim anchor.
  const wadeHeight=depth=>18*depth/K;
  const wadeLowering=depth=>Math.max(0,depth-1)*2*wadeHeight(depth);

  // All positions here are on the final projected actor layer. The W10 feet
  // move independently of the ground anchor shared by idle, travel and rod.
  const wadeSteps={actor:null,distance:0,mask:0,starts:[0,0]};
  function wadeContact(g,im,x,y,flip,scale,depth,alpha,now) {
    const unit=scale/K;
    const cx=x+(im.originX==null?im.width/2:flip?im.width-im.originX:im.originX)*unit;
    const cy=y+(im.originY??im.height)*unit-wadeHeight(depth)*scale;
    const reduced=SeasonalEnvironment.settings().reducedEffects||host.visionReduced?.();
    const steps=wadeSteps,distance=ActorRig.distance(P);
    const moving=P.moving&&!reduced&&im.feet&&!P.swim&&!document.hidden&&!host.waterPaused?.();
    const fresh=steps.actor!==P||distance<steps.distance||distance-steps.distance>1;
    if(fresh||!moving)steps.mask=0;
    const advanced=fresh||distance!==steps.distance;
    steps.actor=P;
    steps.distance=distance;
    g.save();
    g.translate(cx,cy);
    g.scale(scale,scale);
    g.globalAlpha=alpha*Math.min(1,depth);
    g.lineWidth=.55;
    g.strokeStyle='rgba(173,224,224,.55)';
    g.beginPath();
    g.ellipse(0,0,4.3,.86,0,.05,Math.PI-.05);
    g.stroke();
    if(moving){
      for(let i=0;i<2;i++){
        const foot=im.feet[i], bit=1<<i;
        if(im.flight||!im.supports?.some(p=>p[0]===foot[0]&&p[1]===foot[1])){
          steps.mask&=~bit;
          continue;
        }
        if(!(steps.mask&bit)&&advanced){
          steps.starts[i]=now;
          steps.mask|=bit;
        }
        const t=(now-steps.starts[i])/190;
        if(!(steps.mask&bit)||t>=1)continue;
        const dx=(foot[0]-im.originX)*(flip?-1:1)/K, dy=(foot[2]-im.originY)/K;
        g.globalAlpha=alpha*(1-t)*Math.min(1,depth);
        g.strokeStyle='#d8f4f0';
        g.beginPath();
        g.ellipse(dx,dy,1.6+3*t,.6+t,0,0,Math.PI*2);
        g.stroke();
        for(const side of [-1,1]){
          g.beginPath();
          g.arc(dx+side*(1.8+2*t),dy-.7-2.4*Math.sin(Math.PI*t),.53-.25*t,0,Math.PI*2);
          g.fillStyle='#d5f2f4';
          g.fill();
        }
      }
    }
    g.restore();
  }

  function surfaceWaterStep(dt, manual, chartTile) {
    if (!waterSurface()) return false;
    const actor = P;
    let target = manual ? null : P.path[0];
    const mounted = !!host.mounted?.();
    const initialMode = waterMode(P.fx, P.fy, mounted);
    // A stationary, dry actor has no change to authorize. Re-sample every step
    // so ice, flooding and every movement still reach the live ownership check.
    if (!manual && !target && !P.walk && !P.swim && !P.wading && !P.waterRide &&
        initialMode === 'walk' && waterFoot.ice !== 'stable') return false;
    if (host.waterPaused?.()) return true;
    if (!inputAvailable() || map.pending || document.hidden) return !!P.swim;
    if (manual) P.waterTapGoal = null;
    P.wading = initialMode === 'wade' || initialMode === 'ride-water';
    P.waterRide = initialMode === 'ride-water';
    // Leave the established dry gait, stairs and tile events on their current path.
    // A water tap can reach eight tiles. Finish its dry portion in the same
    // bounded steps so the hero cannot jump from a bank over a ridge.
    if (initialMode === 'walk' && !P.swim && waterFoot.ice !== 'stable' &&
        !(target && target === P.waterTapGoal)) {
      if (!manual && !target) return false;
      const nx = manual ? P.x + manual[0] : target[0];
      const ny = manual ? P.y + manual[1] : target[1];
      const touchesWater = (x,y) => waterMode(x,y,mounted) !== 'walk' || waterFoot.ice === 'stable';
      const diagonal = nx !== P.x && ny !== P.y;
      if (!touchesWater(nx,ny) && !(diagonal && (touchesWater(nx,P.y) || touchesWater(P.x,ny)))) return false;
    }

    const beforeX = P.fx, beforeY = P.fy, startedSwimming = !!P.swim;
    let wasSwimming = startedSwimming;
    const pace = P.run ? RUN * (host.runMul?.() ?? 1) : WALK;
    let ordinary = host.travelSpeed?.(P.run, pace) ?? pace;
    let distance = 0, footDistance = 0;
    let left = dt;
    while (left > 1e-8 && P === actor && map === world) {
      const dx = manual?.[0] ?? (target ? target[0] - P.fx : 0);
      const dy = manual?.[1] ?? (target ? target[1] - P.fy : 0);
      const intent = Math.hypot(dx, dy);
      const riding = !!host.mounted?.();
      const mode = waterMode(P.fx, P.fy, riding);
      if (mode === 'swim' && riding && !host.waterDismount?.()) break;
      P.swim = mode === 'swim';
      if (P.swim && !wasSwimming) host.swimEntered?.();
      wasSwimming = P.swim;

      const speed = P.swim ? 1.5 * (host.swimArmorScale?.() ?? 1) * (host.carryScale?.() ?? 1) :
        mode === 'ride-water' ? WALK * .5 * (host.carryScale?.() ?? 1) : ordinary;
      const flow = P.swim ? WaterLocomotion.current(map, P.fx, P.fy, swimFlow) : null;
      const [vx,vy] = flow && target ? WaterLocomotion.steer(dx,dy,speed,flow,true) : [
        (intent ? dx / intent * speed : 0) + (flow?.x ?? 0),
        (intent ? dy / intent * speed : 0) + (flow?.y ?? 0)
      ];
      const velocity = Math.hypot(vx, vy);
      const slice = Math.min(left, .02, .055 / (velocity || 1));
      left -= slice;
      let travel = velocity * slice;
      if (target && (!P.swim || Math.abs(vx*dy-vy*dx)<.00001)) travel = Math.min(travel,intent);
      const x = P.fx, y = P.fy;
      const actual = Movement.advance(P, vx, vy, travel, playerMovementTile, chartTile, (a,b,nx,ny) =>
        playerMovementClear(a,b,nx,ny) &&
        waterMode(nx, ny, riding, waterTest) !== 'blocked', playerMovementSlide, moveOnStairs);
      const nextMode = waterMode(P.fx, P.fy, riding);
      const nextSwimming = nextMode === 'swim';
      const part = nextSwimming === P.swim ? (P.swim ? 1 : 0) :
        (P.swim ? 1 : -1) * WaterLocomotion.crossingFraction(x,y,P.fx,P.fy,
          (a,b)=>(waterMode(a,b,riding,waterTest)==='swim')===P.swim) + (P.swim ? 0 : 1);
      const seconds = slice * part;
      let alive = true;
      if (nextSwimming && riding && !host.waterDismount?.()) {
        P.fx = x; P.fy = y; P.x = Math.round(x); P.y = Math.round(y); P.swim = false;
        break;
      }
      if (seconds > 0) {
        if (!wasSwimming && nextSwimming) host.swimEntered?.();
        P.swim = true;
        lastSwimSeconds += seconds;
        alive = host.swimSpend?.(seconds, !!intent) !== false;
      }
      if (!alive || P !== actor || map !== world) {
        if (!alive && P === actor && !host.swimDown?.()) {
          P.fx = x; P.fy = y; P.x = Math.round(x); P.y = Math.round(y);
          P.swim = mode === 'swim';
        }
        break;
      }
      P.swim = nextSwimming;
      P.wading = nextMode === 'wade' || nextMode === 'ride-water';
      P.waterRide = nextMode === 'ride-water';
      if(nextSwimming && riding)ordinary = P.run ? RUN*(host.runMul?.() ?? 1) : WALK;
      wasSwimming = P.swim;
      P.swimClock = ((P.swimClock || 0) + seconds) % 1;
      distance += actual;
      footDistance += actual * (1 - part);
      const remaining = target && Math.hypot(P.fx-target[0],P.fy-target[1]);
      if (target && target === P.waterTapGoal) {
        P.waterTapStall = remaining < intent - .00001 ? 0 : (P.waterTapStall || 0) + slice;
        if (P.waterTapStall >= .75) {
          P.waterTapGoal = null;
          P.path = [];
          target = null;
        }
      }
      if (target && remaining < .08) {
        P.path.shift();
        if (target === P.waterTapGoal) P.waterTapGoal = null;
        if (!P.swim) break;
        target = P.path[0];
      }
      if (target && actual < 1e-8 && !P.swim) {
        stopManualStep();
        break;
      }
    }

    if (P !== actor || map !== world || host.swimDown?.()) return true;
    P.moving = distance > .00001;
    if (P.moving) {
      const dx = manual?.[0] ?? P.fx - beforeX, dy = manual?.[1] ?? P.fy - beforeY;
      P.d8 = D8(dx, dy); P.dir = dirOf(dx, dy); P.dg = null;
      if (footDistance) advanceGait(P, footDistance, P.run && !P.swim && !P.waterRide);
      if (manual && footDistance) host.manualMotion?.(footDistance, P.run && !P.swim && !P.waterRide);
    }
    const surfaceMode = waterMode(P.fx,P.fy,!!host.mounted?.());
    host.waterFooting?.(P.underBridge?'underpass':footingFor(surfaceMode,waterFoot));
    // Keep the save position current on every tile change. Only real
    // supported travel contributes to step-based healing and tutorial progress.
    P.footDistance = (P.footDistance || 0) + footDistance;
    if (P.footDistance >= 1) {
      P.footDistance -= 1;
      onTile();
    } else if (Math.round(beforeX) !== P.x || Math.round(beforeY) !== P.y) {
      host.waterMoved?.(P.x,P.y);
    }
    if (lastSwimSeconds || startedSwimming !== !!P.swim) host.swimHud?.(startedSwimming !== !!P.swim);
    return true;
  }

  function waterTap(wx, wy) {
    if (!waterSurface()) return false;
    const x = Math.floor(wx), y = Math.floor(wy);
    if (x < 1 || y < 1 || x >= map.w-1 || y >= map.h-1) return isSwimming();
    const mode = waterMode(x,y,!!host.mounted?.());
    const bridgeWade = onWaterLevel() && mode === 'wade' &&
      (map.steppedBridgeWater?.has(y*map.w+x) || map.steppedBridgeWater?.has(P.y*map.w+P.x));
    if (!isSwimming() && !bridgeWade && mode !== 'swim' && waterFoot.ice !== 'stable') return false;
    // A nearby water tap is deliberate. Map guides and distant taps keep
    // their existing dry paths and paid travel requirements.
    if (Math.hypot(x-P.fx,y-P.fy) <= 8 && mode !== 'blocked' && !playerBlocked(x,y,true)) {
      P.waterTapGoal = [x,y]; P.waterTapStall = 0;
      P.path = [P.waterTapGoal]; P.run = false;
    }
    return true;
  }

  function dryRecoveryBank(position = [P?.fx,P?.fy], region) {
    if (!world || !position.every(Number.isFinite) || !WaterLocomotion.hasQueries()) return null;
    const surface = {};
    const dry = (x,y) => {
      if (x < 2 || y < 2 || x >= world.w-2 || y >= world.h-2 || !BoatRoutes.dry(world,x,y)) return false;
      const i = y * world.w + x;
      const s = WaterLocomotion.sample(world,x,y,surface);
      return s && s.kind !== 'lava' && s.depth === 'dry' && s.ice === 'open' && !s.deck &&
        (!world.seen || world.seen[i]) && !world.occ.has(i) && !world.o[i] && landmarkStepClear(world,x,y,x,y) &&
        !buildingFloorHit(world,null,x,y,x,y,Movement.radius);
    };
    const town = TOWN[region] || TOWN[1];
    const healer = safePosition([town[0]-13,town[1]+10],region);
    if (!healer) return null;
    const access = world.cartography;
    if (!access?.navigator) return null;
    // The player's carried gold can be on the body. Recovery must be
    // possible from the healer without a ticket or an owned vessel.
    const reachable = ([x,y]) => !!access.navigator.route(healer,[x,y],[],35000)?.path;
    const pick = (origin, radius, requireShore=true) => {
      const [cx,cy] = origin.map(Math.round), banks = [];
      for (let y = cy-radius; y <= cy+radius; y++)for (let x = cx-radius; x <= cx+radius; x++) {
        if (!dry(x,y)) continue;
        if (requireShore&&!D4.some(([dx,dy]) => {
          const s = WaterLocomotion.sample(world,x+dx,y+dy,surface);
          return s && s.kind !== 'lava' && s.underlyingWater;
        })) continue;
        banks.push([x,y,(x-origin[0])**2+(y-origin[1])**2]);
      }
      banks.sort((a,b)=>a[2]-b[2] || a[1]-b[1] || a[0]-b[0]);
      const found = banks.slice(0,48).find(reachable);
      return found?.slice(0,2) || null;
    };
    // A former road can cross lava, where searching only for a water
    // shore would send a returning walker to a different port.
    if(world.retiredRoadbeds?.has(Math.round(position[1])*world.w+Math.round(position[0]))){
      const nearby=pick(position,12,false);
      if(nearby)return nearby;
    }
    const local = pick(position,32);
    if (local) return local;
    const docks = [...PersonalBoats.docks, Geography.lakeLaunch].filter(Boolean);
    docks.sort((a,b)=>Math.hypot(a.x-position[0],a.y-position[1])-Math.hypot(b.x-position[0],b.y-position[1]));
    for (const dock of docks) {
      const bank = pick([dock.x,dock.y],8);
      if (bank) return bank;
    }
    return dry(...healer) ? healer : null;
  }

  function reconcileWater(slot) {
    if (!world || !WaterLocomotion.hasQueries() || !slot) return {ok:true, changed:false};
    let changed = false;
    const fleet = (slot.boats?.fleet || []).filter(boat=>!boat.stowed);
    const staged = fleet.map(boat => ({...boat}));
    BoatRoutes.repairFleet(world,staged);
    const occupied = new Set();
    for (const boat of staged) {
      const cell = boat.y * world.w + boat.x;
      if (occupied.has(cell) || !BoatRoutes.boatPosition(world,boat)) return {ok:false,changed:false};
      occupied.add(cell);
    }
    const aboard = staged.find(boat => boat.id === slot.boats?.active);
    let position = slot.pos, footing = slot.waterFooting;
    if (!slot.cave && !slot.dungeon && !slot.interior && !slot.deathPending &&
        !(slot.prologue && Prologue.active(slot.prologue)) && Array.isArray(position)) {
      const surface = WaterLocomotion.sample(world,...position,waterTest);
      const mode = savedWaterMode(position,surface,footing);
      if (aboard) { position = [aboard.x,aboard.y]; footing = null; }
      else if (world.gorgeCliffs?.has(Math.round(position[1])*world.w+Math.round(position[0])) ||
          footing === 'ice' && mode !== 'walk' ||
          mode === 'blocked' || mode === 'swim' && footing !== 'swim' || mode === 'swim' && surface.ice === 'hole') {
        position = dryRecoveryBank(position,slot.region);
        if (!position) return {ok:false,changed:false};
        footing = null;
      } else if(footing!=='underpass'||!world.bridgePassages?.has(Math.round(position[0])+Math.round(position[1])*world.w)){
        footing = footingFor(mode,surface);
      }
    }
    let remains = slot.remains;
    if (remains && !remains.cave && !remains.dungeon && !remains.interior && Number.isFinite(remains.x) && Number.isFinite(remains.y)) {
      const surface = WaterLocomotion.sample(world,remains.x,remains.y,waterTest);
      if (WaterLocomotion.mode(surface,false) !== 'walk' || surface.ice === 'stable') {
        const bank = dryRecoveryBank([remains.x,remains.y],remains.r || slot.region);
        if (!bank) return {ok:false,changed:false};
        remains = {...remains,x:bank[0],y:bank[1]};
      }
    }
    for (const [i,boat] of staged.entries()) {
      const old = fleet[i];
      if (old.x !== boat.x || old.y !== boat.y || old.land !== boat.land) {
        Object.assign(old,{x:boat.x,y:boat.y,land:boat.land});
        changed = true;
      }
    }
    if (position !== slot.pos && (position[0] !== slot.pos[0] || position[1] !== slot.pos[1])) {
      slot.pos = position; changed = true;
    }
    if (footing !== slot.waterFooting && (footing || slot.waterFooting)) {
      slot.waterFooting = footing; changed = true;
    }
    if (remains !== slot.remains) {slot.remains = remains; changed = true;}
    return {ok:true,changed};
  }
