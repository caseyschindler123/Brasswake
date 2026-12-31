/* Carry the coordinates and unused cooldown of paid fishing through a surface survey migration. */
const WorldExpansionFishing = (() => {
  const point = value => Array.isArray(value) && value.length === 2 &&
    value.every(coordinate => Number.isSafeInteger(coordinate) && coordinate >= 0);
  const legacyPoint = value => point(value) && value[0] < 768 && value[1] < 1152;
  const asKey = value => value.join(',');
  const portion = value => value.map(coordinate => coordinate - coordinate % 2);
  const timed = value => typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
  const usable = water => water && typeof water.bodyId === 'string' && water.bodyId && water.patchReachable !== false;
  const oldTimerKey = text => {
    if (!/^\d+,\d+$/.test(text)) return null;
    const coordinates = text.split(',').map(Number);
    return legacyPoint(coordinates) && asKey(portion(coordinates)) === text ? coordinates : null;
  };
  const assignedIn = (book, slot, worldId) => book && book.actor === slot.uid &&
    Number.isSafeInteger(book.world) && (worldId == null || book.world === worldId);
  const belongsTo = (cast, book) => cast?.id === book.world + ':' + book.actor + ':cast:' + book.sequence;
  const pendingHold = last => last.cargoDisposition === 'pending' ||
    last.cargoDisposition?.catch === 'pending' || last.cargoDisposition?.extra === 'pending';

  function closestWater(seed, accepts, waterAt, reach) {
    if (!point(seed)) return null;
    const [x, y] = seed;
    const sameWater = (px,py) => {
      const water = waterAt(px,py);
      return usable(water) && accepts(water,[px,py]);
    };
    if (sameWater(x,y)) return seed;
    let best = null, bestDistance = Infinity;
    for(let radius=1;radius<=reach&&radius*radius<=bestDistance;radius++){
      for (let dy=-radius;dy<=radius;dy++) for (let dx=-radius;dx<=radius;dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
        const distance=dx*dx+dy*dy, px=x+dx,py=y+dy;
        if (distance>reach*reach || distance>bestDistance || px<0 || py<0 || !sameWater(px,py)) continue;
        if (distance<bestDistance || !best || py<best[1] || py===best[1]&&px<best[0]){
          best=[px,py];
          bestDistance=distance;
        }
      }
    }
    return best;
  }

  function migrate(world, {
    moveSurface, legacyWaterAt, currentWaterAt, currentStanceAt, matchesWater,
    now, revision=4, worldId, marker='wv', searchRadius=64,
  }) {
    if(!world || !timed(now) || !Number.isInteger(searchRadius) || searchRadius<0 || searchRadius>256)
      throw new TypeError('Fishing coordinate migration requires a valid clock and bounded water search');
    const oldWorld=!(world[marker]>=revision);
    const oldSlots=(world.slots||[]).filter(slot=>slot&&!(slot[marker]>=revision));
    if(!oldWorld&&!oldSlots.length)return {ok:true,converted:0,timers:Object.keys(world.fishingWater||{}).length};
    const slotPlans=[], located=new Map(), migratedTimers=new Map(), unresolved=[], historicalUnmapped=[];
    let oldCells=0, unknownTiles=0, relocated=0;
    const waters=new Map();
    const waterAt=(x,y)=>{
      const key=x+','+y;
      if(!waters.has(key))waters.set(key,currentWaterAt(x,y));
      return waters.get(key);
    };
    function registerTimer(key,expiry){
      if(timed(expiry)&&expiry>now)migratedTimers.set(key,Math.max(expiry,migratedTimers.get(key)||0));
    }
    function translation(original,body,region){
      const legacy=legacyWaterAt(...original), bodyId=body||legacy?.bodyId;
      if(!bodyId)return null;
      const seed=moveSurface(original,region??legacy?.region,bodyId);
      const accepts=(water,destination)=>water.bodyId===bodyId ||
        matchesWater?.({original,source:{...legacy,bodyId,region:region??legacy?.region},destination,water})===true;
      const moved=closestWater(seed,accepts,waterAt,searchRadius);
      if(moved && asKey(moved)!==asKey(seed))relocated++;
      return moved;
    }
    function locate(source,dest){
      const key=asKey(portion(source));
      if(!located.has(key))located.set(key,new Set());
      located.get(key).add(asKey(portion(dest)));
    }

    for(const slot of oldSlots){
      const book=slot.fishingCast;
      if(!assignedIn(book,slot,worldId))continue;
      const {active,last}=book, activeContext=active?.context;
      if(belongsTo(active,book) && ['waiting','bite','sql'].includes(active.phase) && activeContext){
        const oldTarget=[active.target?.x,active.target?.y];
        const legacy=legacyPoint(activeContext.waterTile)?activeContext.waterTile:oldTarget;
        if(legacyPoint(legacy)){
          const destination=translation(legacy,activeContext.bodyId,activeContext.region);
          if(!destination)unresolved.push({id:active.id,waterTile:[...legacy],bodyId:activeContext.bodyId});
          else{
            locate(legacy,destination);
            const patch=portion(destination);
            if(timed(active.startedAt)&&timed(active.patch?.expires))
              registerTimer(asKey(patch),Math.max(active.patch.expires,active.startedAt+8000));
            const originalStance=activeContext.stance;
            const projected=legacyPoint(originalStance)?moveSurface(originalStance,activeContext.region,activeContext.bodyId):null;
            const translatedTarget=moveSurface(legacy,activeContext.region,activeContext.bodyId);
            const offset=point(projected)&&point(translatedTarget)?
              [projected[0]-translatedTarget[0],projected[1]-translatedTarget[1]]:null;
            const relative=offset&&[destination[0]+offset[0],destination[1]+offset[1]];
            let stance=point(relative)?relative:projected;
            if(currentStanceAt&&!currentStanceAt({slot,context:activeContext,target:destination,stance})){
              // The old two-tile square can strand a paid cast when a beach
              // shelf pushes the nearest productive target farther offshore.
              const routes=typeof BoatRoutes==='undefined'?require('./boat_routes'):BoatRoutes;
              const range=activeContext.access==='boat'?routes.BOAT_CAST_RANGE:routes.SHORE_CAST_RANGE;
              const options=[];
              for(let dy=-range;dy<=range;dy++)for(let dx=-range;dx<=range;dx++){
                const near=[destination[0]+dx,destination[1]+dy];
                if(point(near)&&routes.withinCastRange(...near,...destination)&&
                    currentStanceAt({slot,context:activeContext,target:destination,stance:near}))
                  options.push(near);
              }
              const reference=stance||destination;
              options.sort((a,b)=>(a[0]-reference[0])**2+(a[1]-reference[1])**2-
                (b[0]-reference[0])**2-(b[1]-reference[1])**2 || a[1]-b[1] || a[0]-b[0]);
              stance=options[0];
              if(!stance)unresolved.push({id:active.id,waterTile:[...legacy],bodyId:activeContext.bodyId,reason:'stance'});
            }
            slotPlans.push({
              target:active, patch:active.patch, context:activeContext, point:destination, cell:patch, stance,
            });
          }
        }
      }
      const landing=last?.landing;
      if(belongsTo(last,book) && last.status==='landed' && legacyPoint(landing?.waterTile)){
        const oldWater=landing.waterTile;
        const destination=translation(oldWater,landing.bodyId,landing.region);
        if(!destination){
          const record={id:last.id,waterTile:[...oldWater],bodyId:landing.bodyId};
          (pendingHold(last)?unresolved:historicalUnmapped).push(record);
        }else{
          locate(oldWater,destination);
          slotPlans.push({landing,point:destination});
        }
      }
    }
    // A pending paid settlement and its canonical tile must move together.
    if(unresolved.length)return {ok:false,unresolved,historicalUnmapped};

    for(const [key,expiry] of Object.entries(world.fishingWater||{})){
      if(!timed(expiry)||expiry<=now)continue;
      if(!oldWorld){
        registerTimer(key,expiry);
        continue;
      }
      const original=oldTimerKey(key);
      if(!original)continue;
      oldCells++;
      if(located.has(key)){
        for(const destination of located.get(key))registerTimer(destination,expiry);
        continue;
      }
      for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){
        const tile=[original[0]+dx,original[1]+dy];
        if(!legacyPoint(tile))continue;
        const previous=legacyWaterAt(...tile);
        if(!usable(previous))continue;
        const destination=translation(tile,previous.bodyId,previous.region);
        if(destination)registerTimer(asKey(portion(destination)),expiry);
        else unknownTiles++;
      }
    }
    for(const step of slotPlans){
      if(step.landing)step.landing.waterTile=[...step.point];
      else{
        step.target.target={...step.target.target,x:step.point[0],y:step.point[1]};
        step.context.waterTile=[...step.point];
        if(step.stance)step.context.stance=[...step.stance];
        if(step.patch)step.patch.cell=[...step.cell];
      }
    }
    if(world.fishingWater || migratedTimers.size)world.fishingWater=Object.fromEntries(migratedTimers);
    return {ok:true,converted:slotPlans.length,oldCells,timers:migratedTimers.size,unknownTiles,relocated,historicalUnmapped};
  }
  return {migrate};
})();
if(typeof module!=='undefined')module.exports=WorldExpansionFishing;
