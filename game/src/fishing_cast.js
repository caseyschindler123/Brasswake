/* Fixed-duration cast state and deterministic, bounded water patches. */
const FishingCast = (() => {

  const WAIT = 5000, SWEEP = 1500, LEGACY_SWEEP = 3000, REEL = 1500, RESULT = 2400, PITCH = 2;
  const SMALL = Object.freeze({size:8, active:54_000, cycle:72_000});
  const BLOCK_PHASE_SPREAD = 36_000;
  const OCEAN = Object.freeze({size:16, active:432_000, cycle:504_000});
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const key = (x,y) => x + ',' + y;
  const coord = value => Number.isSafeInteger(value) && value >= 0;
  const point = value => Array.isArray(value) && value.length === 2 && value.every(coord);
  const instant = value => Number.isSafeInteger(value) && value > 0;
  const distinct = (world, actor, data) => data?.world === world && data.actor === actor.uid;

  const habitatOf = water => water.waterHabitat || water.habitat || '';
  const profileKey = water => {
    const key=[water.bodyId,water.region,water.salinity,habitatOf(water),water.depth,!!water.openWater];
    // Do not let a patch on a nearby ordinary tile absorb a discovery or
    // combine two different stock ledgers. Preserve legacy patch identities.
    if(water.islandId||water.discoveryId)key.push(water.islandId||'',water.discoveryId||'');
    if(water.quietPool)key.push(water.quietPool);
    return JSON.stringify(key);
  };
  const deepOcean = water => water?.salinity === 'salt' && water.depth === 'deep' && water.openWater === true;
  const rulesFor = water => deepOcean(water) ? OCEAN : SMALL;
  const eligibleWater = water => water?.bodyId && water.patchReachable !== false;
  const align = (v, size) => v - v % size;
  const coords = value => value.split(',').map(Number);
  const portionId = (x,y) => key(align(x,PITCH),align(y,PITCH));
  const sortByTile = (a,b) => a[1]-b[1] || a[0]-b[0];

  // Fixed stations on the surveyed rivers reuse existing four-cast grounds.
  const riverGrounds = {
    Kell:{axis:0, stations:[1470,1736], grounds:['f6-0','f6-4','f6-6']},
    Haverly:{axis:0, stations:[1454,1626], grounds:['f3-0','f3-4','f3-6']},
    'Four Fords':{axis:1, stations:[1806,1976,2072], grounds:['f4-0','f4-6','f4-7','f1-5']},
  };

  function riverQuota(x,y,flowAt,sites) {
    const [left,top] = coords(portionId(x,y));
    let station;
    for (let ty=top;ty<top+PITCH;ty++) for (let tx=left;tx<left+PITCH;tx++) {
      const flow = flowAt(tx,ty);
      if (!flow || flow.kind!=='river') continue;
      const river = riverGrounds[flow.reach];
      if (!station && river) station=river;
    }
    if (!station) return null;
    // An exact, legal named anchor owns its whole portion on both bank and boat.
    const named = sites.find(site=>site.kind==='fish' && site.x>=left &&
      site.x<left+PITCH && site.y>=top && site.y<top+PITCH && flowAt(site.x,site.y));
    if (named) return named.id;
    const distance = station.axis===0 ? left : top;
    const reach = station.stations.findIndex(boundary=>distance<boundary);
    const id = station.grounds[reach<0 ? station.grounds.length-1 : reach];
    return sites.some(site=>site.kind==='fish' && site.id===id) ? id : null;
  }

  function hash(text) {
    let n = 2166136261;
    for (const ch of text) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
    return (n ^ n >>> 16) >>> 0;
  }

  function read(actor, world) {
    const book = actor?.fishingCast;
    return actor?.uid && distinct(world, actor, book) ? book : null;
  }

  function bookFor(actor, world) {
    return read(actor, world) || (actor.fishingCast = { actor:actor.uid, world, sequence:0 });
  }

  function get(actor, world) {
    const active = read(actor, world)?.active;
    return active?.id && ['waiting','bite','sql'].includes(active.phase) && instant(active.readyAt) ? active : null;
  }

  const sweepFor = cast => instant(cast?.hookWindow) && cast.hookWindow <= LEGACY_SWEEP ? cast.hookWindow : LEGACY_SWEEP;

  function hookChance(skill, difficulty, elapsed, sweep = SWEEP) {
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= sweep) return 0;
    const peak = 80 + .15 * clamp(Number(skill) || 0, 0, 100) - clamp(Number(difficulty) || 0, 0, 100);
    return clamp(peak / 100, 0, 1) * Math.exp(-.5 * ((elapsed / sweep - .5) / (550 / LEGACY_SWEEP)) ** 2);
  }

  function patchSize(water, seed) {
    if (deepOcean(water)) return 12 + seed % 19;
    const habitat = habitatOf(water);
    if (/pond|spring|riffle/.test(habitat)) return 2 + seed % 2;
    if (/reef|channel|shoal/.test(habitat)) return 3 + seed % 2;
    return 3;
  }

  function describeArea(world, water, now) {
    const rules = rulesFor(water), opens = now + hash(JSON.stringify([
      world, align(water.x,OCEAN.size), align(water.y,OCEAN.size),
    ])) % BLOCK_PHASE_SPREAD;
    const bx = align(water.x,rules.size), by = align(water.y,rules.size);
    const habitat = profileKey(water), visit = Math.floor(opens / rules.cycle);
    const locality = [world,bx,by,habitat];
    return { bx, by, habitat, opens, visit, locality, size:rules.size,
      id:JSON.stringify([...locality,visit]),
      expires:now - opens % rules.cycle + rules.active };
  }

  // Give a mixed 2×2 portion one publisher. Long and short generations share
  // an aligned block clock, so ownership cannot change halfway through either.
  function ownedTiles(world, area, cx,cy, sample) {
    const groups = new Map();
    for (let y=cy;y<cy+PITCH;y++) for (let x=cx;x<cx+PITCH;x++) {
      const water = sample(x,y);
      if (!eligibleWater(water)) continue;
      const profile = profileKey(water);
      if (!groups.has(profile)) groups.set(profile,{rules:rulesFor(water),tiles:[]});
      groups.get(profile).tiles.push([x,y]);
    }
    const keys = [...groups.keys()].sort();
    if (!groups.has(area.habitat)) return [];
    if (keys.length === 1) return groups.get(area.habitat).tiles;
    const limit = keys.some(id=>groups.get(id).rules===OCEAN) ? OCEAN : SMALL;
    const round = Math.floor(area.opens / limit.cycle);
    const owner = keys[(round + hash(JSON.stringify([world,cx,cy]))) % keys.length];
    return owner===area.habitat ? groups.get(owner).tiles : [];
  }

  function neighboringTiles(tiles, [x,y]) {
    return directions.map(([dx,dy])=>key(x+dx,y+dy)).filter(id=>tiles.has(id));
  }

  function componentFrom(root, tiles, unvisited) {
    const cells = [root], portions = new Set();
    unvisited.delete(root);
    for (let i=0;i<cells.length;i++) {
      const at = tiles.get(cells[i]);
      portions.add(portionId(...at));
      for (const id of neighboringTiles(tiles,at)) if (unvisited.delete(id)) cells.push(id);
    }
    return {cells,capacity:portions.size};
  }

  function refillChoice(area,values,kind) {
    const count=values.length;
    const round=JSON.stringify([...area.locality,Math.floor(area.visit/count),kind]);
    const order=values.map(value=>[hash(round+value),value]);
    order.sort(([a,x],[b,y])=>a-b||x.localeCompare(y));
    return order[area.visit%count][1];
  }

  function patchRoot(area, parts, tiles) {
    const byPortion=new Map();
    for(const part of parts)for(const id of part.cells){
      const portion=portionId(...tiles.get(id));
      if(!byPortion.has(portion))byPortion.set(portion,[]);
      byPortion.get(portion).push(id);
    }
    const chosen=byPortion.get(refillChoice(area,[...byPortion.keys()],'roots'));
    return chosen[hash(area.id+'root')%chosen.length];
  }

  function growFrom(root,tiles,capacity,seed) {
    const [rx,ry]=tiles.get(root);
    const frontier = [{id:root,priority:0}], touched = new Set([root]), portions = new Set(), wet = [];
    while (frontier.length) {
      frontier.sort((a,b)=>b.priority-a.priority);
      const {id} = frontier.pop(), at = tiles.get(id), portion = portionId(...at);
      if (!portions.has(portion) && portions.size>=capacity) continue;
      portions.add(portion);
      wet.push(at);
      for (const next of neighboringTiles(tiles,at)) if (!touched.has(next)) {
        touched.add(next);
        const [nx,ny]=tiles.get(next);
        const distance=Math.abs(nx-rx)+Math.abs(ny-ry);
        frontier.push({id:next,priority:(hash(seed+next)%1024)-distance*1024});
      }
    }

    return {portions,wet};
  }

  function smallRefill(area,parts,tiles,capacity) {
    // Cycling distinct connected shapes avoids spending several refills on
    // the same three portions merely because nearby roots grow the same patch.
    const shapes=new Map(), seed=JSON.stringify(area.locality);
    for(const part of parts)for(const root of part.cells){
      const shape=growFrom(root,tiles,capacity,seed);
      const key=[...shape.portions].sort().join(';');
      if(!shapes.has(key))shapes.set(key,shape);
    }
    return shapes.get(refillChoice(area,[...shapes.keys()],'shapes'));
  }

  function growPatch(world, area, water, sample, spent, now) {
    if (now >= area.expires) return null;
    const tiles = new Map();
    for (let y=area.by;y<area.by+area.size;y+=PITCH) for (let x=area.bx;x<area.bx+area.size;x+=PITCH)
      for (const at of ownedTiles(world,area,x,y,sample)) tiles.set(key(...at),at);
    const unvisited = new Set(tiles.keys()), components = [];
    for (const id of tiles.keys()) if (unvisited.has(id)) components.push(componentFrom(id,tiles,unvisited));
    if (!components.length) return null;

    const seed = hash(area.id), largest=Math.max(...components.map(part=>part.capacity));
    // A tiny body can need all its portions. Leave one at the edge in roomier
    // water so a saturated highlight can move without changing quota.
    const margin=largest>=4?1:0;
    const capacity=Math.min(patchSize(water,seed),largest-margin);
    const choices=components.filter(part=>part.capacity>=capacity);
    const shape=largest<=8?smallRefill(area,choices,tiles,capacity):
      growFrom(patchRoot(area,choices,tiles),tiles,capacity,area.id);
    const {portions,wet}=shape;
    const live = id => !spent(id);
    const footprint = [...portions].filter(live).map(coords).sort(sortByTile);
    const waterTiles = wet.filter(at=>live(portionId(...at))).sort(sortByTile);
    return {patchCapacity:portions.size,patchFootprint:footprint,patchTiles:waterTiles,
      tileIds:new Set(waterTiles.map(at=>key(...at)))};
  }

  function patches(actor, world, candidates, profile, now, sharedWorld) {
    if (!actor?.uid || !instant(now)) return [];
    const areas = new Map(), observed = new Map(), open = [], offered = new Set();
    const sample = (x,y) => {
      const id = key(x,y);
      if (!observed.has(id)) observed.set(id,profile(x,y));
      return observed.get(id);
    };
    const spent = id => sharedWorld?.fishingWater?.[id] > now ||
      (typeof FishingSupply !== 'undefined' && FishingSupply.cellSpent(sharedWorld,id));
    for (const water of candidates) {
      if (!eligibleWater(water) || !coord(water.x) || !coord(water.y)) continue;
      const tile = key(water.x,water.y);
      if (offered.has(tile)) continue;
      const area = describeArea(world,water,now);
      if (water.iceHole === undefined && !areas.has(area.id)) areas.set(area.id,growPatch(world,area,water,sample,spent,now));
      const shape = water.iceHole === undefined ? areas.get(area.id) :
        spent(portionId(water.x,water.y)) || now >= area.expires ? null : {
          patchCapacity:1,patchFootprint:[coords(portionId(water.x,water.y))],patchTiles:[[water.x,water.y]],tileIds:new Set([tile]),
        };
      if (!shape?.tileIds.has(tile)) continue;
      offered.add(tile);
      open.push({...water,patchId:area.id,patchCell:coords(portionId(water.x,water.y)),patchExpires:area.expires,
        patchCapacity:shape.patchCapacity,patchFootprint:shape.patchFootprint,patchTiles:shape.patchTiles});
    }
    return open;
  }

  function reserve(actor, world, data, now, sharedWorld) {
    if (!actor?.uid || !instant(now) || !sharedWorld || get(actor, world) || pendingLanding(actor, world)) return null;
    const {target, patch, candidate, context, skill, difficulty, draw} = data || {};
    if (!coord(target?.x) || !coord(target?.y) || !point(patch?.cell) || !patch.id ||
      !instant(patch.expires) || patch.expires <= now || patch.expires > now + rulesFor(context).active ||
      !['bite','quiet','break','survey'].includes(candidate?.kind) ||
      (candidate.reidGuide === true && candidate.kind !== 'bite') || !Number.isFinite(draw) || draw < 0 || draw >= 1) return null;
    const [cx,cy] = patch.cell;
    if (cx !== Math.floor(target.x / PITCH) * PITCH || cy !== Math.floor(target.y / PITCH) * PITCH) return null;
    const book = bookFor(actor, world), cell = key(cx,cy);
    if (sharedWorld.fishingWater?.[cell] > now) return null;

    if (context?.productiveSupply && typeof FishingSupply !== 'undefined') {
      FishingSupply.migrateCells(sharedWorld,now);
      if (!FishingSupply.reserveCell(sharedWorld,cell)) return null;
    } else {
      sharedWorld.fishingWater = Object.fromEntries(Object.entries(sharedWorld.fishingWater || {}).filter(([,expiry]) => expiry > now));
      sharedWorld.fishingWater[cell] = Math.max(patch.expires, now + WAIT + SWEEP + (candidate.hookMs===120 ? 120 : 0));
    }
    const sequence = book.sequence = Number.isSafeInteger(book.sequence) && book.sequence >= 0 ? book.sequence + 1 : 1;
    const {patchTiles,patchFootprint,...savedContext}=context||{};
    return book.active = { id:world + ':' + actor.uid + ':cast:' + sequence,
      phase:'waiting', hookWindow:SWEEP + (candidate.hookMs===120 ? 120 : 0), startedAt:now, readyAt:now + WAIT, target, patch, candidate, context:context&&savedContext, skill, difficulty, draw };
  }

  function activate(actor, world, id, now) {
    const cast = get(actor, world);
    if (cast?.id !== id || cast.phase !== 'waiting' || cast.candidate.kind !== 'bite' ||
      !instant(now) || now < cast.readyAt) return null;
    cast.phase = 'bite';
    cast.activatedAt = now;
    if (cast.candidate.reidGuide !== true) cast.deadline = now + sweepFor(cast);
    return cast;
  }

  function resolve(actor, world, id, {elapsed, now, reload = false} = {}) {
    const cast = get(actor, world);
    if (cast?.id !== id || !instant(now) || now < cast.readyAt) return null;
    if (cast.phase === 'sql') return null;
    let status = cast.candidate.kind === 'survey' ? 'hooked' : cast.candidate.kind;
    if (status === 'bite') {
      if (cast.phase !== 'bite') return null;
      const sweep = sweepFor(cast);
      if (cast.candidate.reidGuide === true) {
        if (reload || !Number.isFinite(elapsed) || elapsed < 0 || now < cast.activatedAt) return null;
        return Object.assign(cast,{phase:'sql',status:'hooked',hookedAt:now,elapsed:sweep/2,guidedHook:true});
      }
      if (reload || elapsed >= sweep || now >= cast.deadline) status = 'escaped';
      else if (!Number.isFinite(elapsed) || elapsed < 0 || now < cast.activatedAt) return null;
      else status = cast.draw < hookChance(cast.skill, cast.difficulty, elapsed, sweep) ? 'hooked' : 'escaped';
    }
    if (status === 'hooked') {
      Object.assign(cast, { phase:'sql', status, hookedAt:now, ...(Number.isFinite(elapsed) ? { elapsed } : {}) });
      return cast;
    }
    return terminal(actor, world, cast, status, now, elapsed);
  }

  function terminal(actor, world, cast, status, now, elapsed = cast.elapsed) {
    const book = read(actor, world);
    delete book.active;
    book.last = { id:cast.id, status, endedAt:now };
    return { ...cast, ...book.last, elapsed };
  }

  function retireSurveyCast(actor,world,id,now){
    const cast=get(actor,world);
    if(!cast||cast.id!==id||!instant(now)||now<cast.startedAt)return false;
    return !!terminal(actor,world,cast,"escaped",now);
  }

  function landingDestination(access, boatId, owner, world) {
    if (access === 'shore') return {access, owner, world};
    if (access === 'boat' && Number.isSafeInteger(boatId) && boatId > 0) return {access, owner, world, boatId};
    return null;
  }

  function landingFind(draw) {
    const {version,roll,seed}=draw || {};
    if (version !== 1 || !Number.isFinite(roll) || roll < 0 || roll >= 1 ||
        !Number.isInteger(seed) || seed < 0 || seed >= 0x100000000) return null;
    return {version,roll,seed};
  }

  function land(actor, world, id, {landed, now, collectorOpportunity, quality, assistTier} = {}) {
    const cast = get(actor, world);
    if (cast?.id !== id || cast.phase !== 'sql' || typeof landed !== 'boolean' || !instant(now) || now < cast.hookedAt)
      return null;
    const ended = terminal(actor, world, cast, landed ? 'landed' : 'escaped', now);
    if (landed) {
      const book = read(actor, world), {candidate, context, skill} = cast;
      const destination = landingDestination(context?.access, context?.boatId, book.actor, book.world);
      const find = candidate.kind === 'bite' ? landingFind(candidate.find) : null;
      book.last.landing = {
        sequence:book.sequence, species:candidate.id, massMg:candidate.massMg, tackle:candidate.tackle,
        pole:candidate.pole, bait:candidate.reservedBait,
        skill, region:context?.region, bodyId:context?.bodyId, site:context?.orderSite || context?.fid,
        water:context?.saleWater, day:candidate.day, collectorOffer:candidate.collectorOffer,
        ...(candidate.market?.version===2 && Number.isSafeInteger(candidate.market.ordinaryGross) &&
          candidate.market.ordinaryGross>0 ? {market:{...candidate.market}} : {}),
        ...(context?.school ? {school:{...context.school}} : {}),
        ...(typeof collectorOpportunity === 'boolean' ? {collectorOpportunity} : {}),
        ...(Number.isFinite(quality) ? {quality} : {}),
        ...([1, 2, 3].includes(assistTier) ? {assistTier} : {}),
        ...(point(context?.waterTile) ? {waterTile:[...context.waterTile], fid:context.fid} : {}),
        ...(typeof candidate.bonusRig === 'string' ? {bonusRig:candidate.bonusRig} : {}),
        ...(destination ? {destination} : {}),
        ...(find ? {find} : {}),
      };
    }
    return ended;
  }
  function landedReceipt(actor, world, castId) {
    const book = read(actor, world), last = book?.last;
    if (last?.status !== 'landed' || !last.landing || last.id !== castId ||
        !Number.isSafeInteger(book.sequence) || book.sequence <= 0 ||
        castId !== world + ':' + actor.uid + ':cast:' + book.sequence ||
        last.landing.sequence !== book.sequence || !instant(last.endedAt)) return null;
    const {destination:savedDestination, find:savedFind, ...landing} = last.landing;
    const destination = savedDestination?.world === world && savedDestination.owner === actor.uid
      ? landingDestination(savedDestination.access, savedDestination.boatId, book.actor, book.world) : null;
    const find = landingFind(savedFind);
    return Object.freeze({...landing, castId, at:last.endedAt,
      ...(destination ? {destination:Object.freeze(destination)} : {}),
      ...(find ? {find:Object.freeze(find)} : {}),
    });
  }

  // Presentation is short-lived and reads coordinates from the existing landing receipt.
  // Reopening an account can play the remaining reel without spending or grading anything.
  function rememberLanding(actor, world, result) {
    const last=read(actor,world)?.last;
    if(!last?.landing || last.id!==result?.id || last.status!=='landed' || last.presentation)return false;
    last.presentation={rig:result.candidate?.rig,text:result.text,large:!!result.large,
      ...(result.xp>0&&result.beforeXp?{xp:result.xp,beforeXp:result.beforeXp}:{})};
    return true;
  }

  function recentLanding(actor, world, now) {
    const last=read(actor,world)?.last, display=last?.presentation;
    if(!display || !instant(now) || now<last.endedAt || now-last.endedAt>=REEL+RESULT)return null;
    const receipt=landedReceipt(actor,world,last.id);
    if(!receipt?.destination || !point(receipt.waterTile))return null;
    const [x,y]=receipt.waterTile, {access,boatId}=receipt.destination;
    return {id:last.id,status:'landed',endedAt:last.endedAt,target:{x,y},context:{fid:receipt.fid,access,boatId},
      candidate:{id:receipt.species,rig:display.rig},weightMg:receipt.massMg,large:display.large,text:display.text,
      xp:display.xp,beforeXp:display.beforeXp};
  }

  // Store the choice with the original paid cast. The caller settles cargo
  // and the choice together inside the fishing save transaction.
  function deferLanding(actor, world, castId, stage = 'catch', extra = null) {
    const receipt = landedReceipt(actor, world, castId);
    if (!receipt?.destination || (stage !== 'catch' && stage !== 'extra') ||
        (stage==='catch' && receipt.destination.access==='shore' && !Number.isSafeInteger(receipt.massMg)) ||
        pendingLanding(actor, world)) return null;
    const last = read(actor, world).last;
    const choices = cargoChoices(last);
    if (choices[stage] !== undefined || (stage === 'extra' && choices.catch === 'released')) return null;
    const custody = stage === 'extra' ? copyExtra(castId, extra) : null;
    if (stage === 'extra' && !custody) return null;
    if (custody) last.cargoExtra = custody;
    last.cargoDisposition = {...choices,[stage]:'pending'};
    return pendingLanding(actor, world);
  }

  function cargoChoices(last) {
    const value=last?.cargoDisposition;
    // Early receipts from the single catch-decision checkpoint use one string.
    if (typeof value === 'string') return {catch:value};
    return value || {};
  }

  function copyExtra(castId, item) {
    if (!item?.ref || typeof item.ref.store !== 'string' ||
        !Number.isSafeInteger(item.count) || item.count <= 0 ||
        typeof item.name !== 'string' || !item.name.trim()) return null;
    const isRig = item.kind === 'rig' && item.id === 'fish-rig:' + castId &&
      item.ref.store === 'rigs' && typeof item.source === 'string' && item.count === 1;
    const isFind = ['coins','supply','magic','rare'].includes(item.kind) && item.id === 'fish-find:' + castId;
    return isRig || isFind ? JSON.parse(JSON.stringify(item)) : null;
  }

  function pendingLanding(actor, world) {
    const book = read(actor, world);
    if (book?.salvage) {
      const {castId,destination,sourceId,entries} = book.salvage;
      const extra = entries?.[0];
      if (extra && destination?.world === world && destination.owner === actor.uid)
        return Object.freeze({castId,destination:{...destination},sourceId,stage:'salvage',extra:JSON.parse(JSON.stringify(extra))});
    }
    const last = book?.last;
    const choices = cargoChoices(last);
    const stage = ['catch','extra'].find(key => choices[key] === 'pending');
    const receipt = stage && landedReceipt(actor, world, last.id);
    if (!receipt) return null;
    const extra = stage === 'extra' ? copyExtra(receipt.castId, last.cargoExtra) : null;
    return Object.freeze({...receipt,stage,...(extra ? {extra} : {})});
  }

  function resolvePendingLanding(actor, world, castId, disposition, stage = 'catch') {
    if (disposition !== 'kept' && disposition !== 'released') return null;
    const receipt = pendingLanding(actor, world);
    if (!receipt || receipt.castId !== castId || receipt.stage !== stage ||
        (stage === 'extra' && disposition === 'kept' && !receipt.extra)) return null;
    const book = read(actor, world);
    if (stage === 'salvage') {
      book.salvage.entries.shift();
      if (!book.salvage.entries.length) delete book.salvage;
      return receipt;
    }
    const last = book.last;
    last.cargoDisposition = {...cargoChoices(last),[stage]:disposition};
    if (stage === 'extra') delete last.cargoExtra;
    return receipt;
  }

  function landingTask(cast) {
    const task = cast?.phase === 'sql' ? cast.task : null;
    if (!task || task.practiceSetup || task.readScript ||
        !/^(?:practice\.[0-8]\.[\w-]+|c[1-8]\d{2})$/.test(task.id) ||
        typeof task.sql !== 'string') return task;
    return {...task, heldFishing:true, schemaOnly:true,
      ask:'Finish the SQL you saved when this fish took the hook.'};
  }

  function deferSalvage(actor, world, castId, sourceId, access, boatId, entries) {
    if (!actor?.uid || typeof castId !== 'string' || typeof sourceId !== 'string' ||
        !Array.isArray(entries) || !entries.length || get(actor, world) || pendingLanding(actor, world)) return null;
    const destination=landingDestination(access,boatId,actor.uid,world);
    if (!destination) return null;
    bookFor(actor, world).salvage={castId,sourceId,destination,entries:JSON.parse(JSON.stringify(entries))};
    return pendingLanding(actor, world);
  }

  // Local simulation and save form one synchronous transaction within this shared lock.
  const canLock = () => typeof navigator !== 'undefined' && typeof navigator.locks?.request === 'function';
  function exclusive(change) {
    return canLock() ? navigator.locks.request('brasswake.timed-fishing-save', change) : Promise.resolve(null);
  }

  const createRuntime = options => FishingView.create({ sweepFor, REEL, RESULT, supported:canLock, ...options });
  return { WAIT, SWEEP, REEL, riverQuota, patches, reserve, get, activate, resolve, land, landedReceipt, retireSurveyCast, rememberLanding, recentLanding,
    deferLanding, deferSalvage, landingTask, pendingLanding, resolvePendingLanding, hookChance, canLock, exclusive, createRuntime };
})();

if (typeof module !== 'undefined') module.exports = FishingCast;
