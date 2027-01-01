/* Character-owned fishing records, catch stock and tackle. Mutate inside the game's save transaction. */
const FishingRecords = (() => {
  const catalog = typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const charters = () => typeof BoatCharters === 'undefined' ? require('./boat_charters') : BoatCharters;
  const meals = Object.freeze({
    'fish-bellwater-tench': Object.freeze({id:'find-freshwater',duration:600000}),
    'fish-lamplight-char': Object.freeze({id:'read-bottom',duration:300000}),
    'fish-starwake-sail': Object.freeze({id:'find-offshore-school',duration:600000}),
  });
  const legacyFood = Object.freeze({fish:1,bigfish:2,marshpike:2});
  const consignmentSpace = 24, maxRigCount = 30;
  const token = value => typeof value === 'string' && /^[a-z0-9][a-z0-9:_.-]{0,79}$/i.test(value) &&
    !Object.hasOwn(Object.prototype,value);
  const whole = n => Number.isSafeInteger(n) && n >= 0;
  const amount = n => whole(n) ? n : 0;
  const validRegion = region => Number.isInteger(region) && region >= 1 && region <= 8;
  function identity(actor, world) {
    const key = String(world);
    return token(actor?.uid) && (typeof world === 'number' ? whole(world) : token(world)) ? key : null;
  }
  function state(actor) {
    const state = actor?.fishingRecords;
    return state?.v === 1 && state.owner === actor.uid && state.worlds && typeof state.worlds === 'object' ? state : null;
  }
  function getWorld(actor, world) {
    const key = identity(actor,world);
    const worlds = state(actor)?.worlds;
    return key !== null && worlds && Object.hasOwn(worlds,key) ? worlds[key] : null;
  }
  function oldCounts(actor) {
    const legacy = Object.create(null);
    for (const [name,n] of Object.entries(actor.fishlog || {})) {
      const row = catalog.fromName(name);
      if (row && whole(n) && n > 0) legacy[row.id] = Math.min(Number.MAX_SAFE_INTEGER, (legacy[row.id] || 0) + n);
    }
    return legacy;
  }
  function writable(actor, world) {
    const key = identity(actor,world);
    let value = state(actor);
    if (!value) {
      const historical = oldCounts(actor);
      value = actor.fishingRecords = {v:1,owner:actor.uid,legacyWorld:key,historical,worlds:{}};
    }
    return value.worlds[key] ||= {sequence:0,tallies:{},stock:{},sightings:{},gear:{},claimedGear:{}};
  }
  function page(actor, world, id, legacy = null) {
    const row = catalog.get(id);
    const key = identity(actor,world);
    if (!row || key === null) return null;
    const value = state(actor);
    const local = getWorld(actor,world);
    const saved = local?.tallies?.[row.id];
    const historical = value ? (value.legacyWorld === key ? amount(value.historical?.[row.id]) : 0) :
      amount((legacy || oldCounts(actor))[row.id]);
    const best = catalog.validMass(id,saved?.best?.mg) ? {...saved.best} : null;
    const landed = Math.min(Number.MAX_SAFE_INTEGER, historical + amount(saved?.landed));
    return {id:row.id,landed,historical,best,sighting:local?.sightings?.[row.id] || null};
  }
  function journal(actor, world) {
    if (identity(actor,world) === null) return [];
    const legacy = state(actor) ? null : oldCounts(actor);
    return catalog.species.map(row => page(actor,world,row.id,legacy));
  }
  function report(actor, world, filter='all') {
    return journal(actor,world).filter(row=>filter==='all' || (filter==='caught'?row.landed>0:catalog.get(row.id).salinities.includes(filter)))
      .sort((a,b)=>b.landed-a.landed || catalog.get(a.id).name.localeCompare(catalog.get(b.id).name));
  }
  const nextSequence = (actor, world) => amount(getWorld(actor,world)?.sequence) + 1;
  function landingSite(event) {
    return {
      region:event.region,
      ...(token(event.bodyId) ? {bodyId:event.bodyId} : {}),
      ...(whole(event.at) ? {at:event.at} : {}),
    };
  }
  const collectorRate = 0.25;
  const validDay = value => typeof value === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(value);
  function collectorAvailable(actor, world, id, region, day) {
    const used = getWorld(actor,world)?.collector;
    return identity(actor,world) !== null && catalog.get(id)?.use === 'Collector' &&
      validRegion(region) && validDay(day) && !(used?.day === day && used.regions?.[region]);
  }
  function collectorOffer(actor, world, id, region, day, draw) {
    return Number.isFinite(draw) && draw >= 0 && draw < collectorRate &&
      collectorAvailable(actor,world,id,region,day);
  }
  function claimCollector(local, region, day) {
    if (local.collector?.day !== day) local.collector = {day,regions:{}};
    local.collector.regions[region] = true;
  }
  function recordEvent(actor, world, event, timed = null, intoHold = false) {
    const row = catalog.get(event?.id);
    const dispositions = ['keep','pending','release','none','collector'];
    const existing = getWorld(actor,world);
    const mass = event?.massMg ?? null;
    const disposition = event?.disposition ?? 'keep';
    const collector = row && event.collectorOffer === true &&
      collectorAvailable(actor,world,row.id,event.region,event.day);
    if (identity(actor,world) === null || !row || !validRegion(event.region) ||
        !Number.isSafeInteger(event.sequence) || event.sequence !== nextSequence(actor,world) ||
        !dispositions.includes(disposition) ||
        (mass === null ? disposition !== 'none' && disposition !== 'collector' : !catalog.validMass(row.id,mass)) ||
        (disposition === 'collector' && (!collector || !whole(actor.gold) ||
          actor.gold > Number.MAX_SAFE_INTEGER - 34 * event.region))) return null;

    const before = page(actor,world,row.id);
    const local = existing || writable(actor,world);
    local.sequence = event.sequence;
    if (timed) local.lastLandedCast = timed.sequence;
    const tally = local.tallies[row.id] ||= {landed:0};
    tally.landed = Math.min(Number.MAX_SAFE_INTEGER, amount(tally.landed) + 1);
    if (!row.privateCatch) {
      actor.fishlog ||= {};
      actor.fishlog[row.name] = Math.min(Number.MAX_SAFE_INTEGER, amount(actor.fishlog[row.name]) + 1);
    }

    const estimate = mass !== null && catalog.alongside(row.id,mass);
    let badge = before.landed === 0 ? 'New species' : null;
    if (mass !== null && (!before.best || mass > before.best.mg)) {
      if (!badge) badge = before.best ? 'New personal best' : 'First weighed catch';
      tally.best = {mg:mass,estimated:estimate,...(row.privateCatch ? {} : landingSite(event))};
      if (catalog.tackle(event.tackle)) tally.best.tackle = event.tackle;
      if (row.method === 'survey') tally.best.method = 'survey';
    }

    let catchId = null, paid = 0;
    const consignment = estimate || collector;
    if (disposition === 'keep' || disposition === 'pending') {
      const used = intoHold ? 0 : Object.values(local.stock).filter(item => !item.boatId && item.consignment === consignment).length;
      if (disposition === 'pending' || !consignment || used < consignmentSpace) {
        catchId = 'catch-' + event.sequence;
        if (collector && disposition==='keep') claimCollector(local,event.region,event.day);
        const locked = timed?.market?.version === 2 ? timed.market : null;
        const value = locked ? locked.ordinaryGross :
          timed ? catalog.firstSaleQuote(row.id,mass,timed.skill,timed.water) : catalog.saleQuote(row.id);
        local.stock[catchId] = {
          catchId,id:row.id,massMg:mass,consignment,collector:!!collector,
          ...(disposition === 'pending' ? {pending:true,...(collector?{pendingCollectorDay:event.day}:{})} : {}),
          quote:collector ? Math.max(34 * event.region,value) : value,...landingSite(event),
          ...(locked ? {ordinaryGross:value} : {}),
          ...(timed ? {timed:{castId:timed.castId, skill:timed.skill, water:timed.water ?? null, site:timed.site ?? null,
            ...(timed.school ? {school:{...timed.school}} : {})}} : {}),
          ...(row.method === 'survey' ? {method:'survey'} : {}),
        };
        if (timed?.destination?.access === 'boat') {
          const charter = charters().origin(actor,world,timed.destination.boatId,timed.castId);
          if (charter) local.stock[catchId].charter = charter;
        }
      }
    } else if (disposition === 'collector') {
      claimCollector(local,event.region,event.day);
      paid = 34 * event.region;
      actor.gold += paid;
    }
    return {
      id:row.id, massMg:mass, estimated:estimate,
      badge, previousBest:before.best?.mg ?? null, landed:Math.min(Number.MAX_SAFE_INTEGER,before.landed + 1),
      best:tally.best?.mg ?? null, catchId, paid,
      disposition:disposition === 'keep' && !catchId ? 'release' : consignment && catchId ? 'consignment' : disposition,
    };
  }
  const record = (actor, world, event) => recordEvent(actor,world,event);
  function recordTimed(actor, world, castId, disposition = 'keep', intoHold = false) {
    const castRules = typeof FishingCast === 'undefined' ? require('./fishing_cast') : FishingCast;
    const receipt = castRules.landedReceipt(actor,world,castId);
    if ((disposition !== 'keep' && disposition !== 'release' && disposition !== 'pending') ||
        !receipt || intoHold && receipt.destination?.access !== 'boat' ||
        receipt.sequence <= amount(getWorld(actor,world)?.lastLandedCast) ||
        !Number.isFinite(receipt.skill) || receipt.skill < 0) return null;
    return recordEvent(actor,world,{
      sequence:nextSequence(actor,world), id:receipt.species, massMg:receipt.massMg, tackle:receipt.tackle,
      region:receipt.region, bodyId:receipt.bodyId, at:receipt.at, day:receipt.day, collectorOffer:receipt.collectorOffer,
      disposition,
    },receipt,intoHold);
  }
  function observe(actor, world, event) {
    const row = catalog.get(event?.id);
    if (identity(actor,world) === null || row?.method !== 'survey' || !validRegion(event.region) ||
        !token(event.bodyId) || getWorld(actor,world)?.sightings?.[row.id]) return false;
    writable(actor,world).sightings[row.id] = landingSite(event);
    return true;
  }
  function stockItem(actor, world, id, includeHold = false) {
    const item = typeof id === 'string' && /^catch-[1-9]\d*$/.test(id) ? getWorld(actor,world)?.stock?.[id] : null;
    return item && !item.pending && (includeHold || !item.boatId) ? item : null;
  }
  function price(item) {
    const row = catalog.get(item?.id);
    const basic = catalog.saleQuote(item?.id);
    const collector = item?.collector && item.consignment && row?.use === 'Collector' && validRegion(item.region)
      ? 34 * item.region : 0;
    // A certified sale uses the quote fixed at landing, including any Collector alternative.
    if (row && item?.timed && whole(item.quote) && item.quote > 0) return item.quote;
    return Math.max(basic,collector);
  }
  function saleParts(item) {
    const totalGross = price(item);
    if (!item?.collector) return {ordinaryGross:totalGross,collectorBonus:0,totalGross};
    // Older certified fish retain their saved total and the ordinary price rule at the time.
    const ordinary = whole(item.ordinaryGross) ? item.ordinaryGross :
      item.timed ? catalog.firstSaleQuote(item.id,item.massMg,item.timed.skill,item.timed.water) : catalog.saleQuote(item.id);
    const ordinaryGross = Math.min(ordinary,totalGross);
    return {ordinaryGross,collectorBonus:totalGross-ordinaryGross,totalGross};
  }
  function buyerBudget(region) {
    return validRegion(region) ? 405 + 30*region : 0;
  }
  function saleQuote(actor,world,item,marketGross) {
    const parts = saleParts(item), ordinary = marketGross ?? parts.ordinaryGross;
    if (!whole(ordinary)) return null;
    const split = charters().quoteSale(actor,world,item.charter,ordinary);
    return split && {...split,gross:ordinary+parts.collectorBonus,
      net:split.net+parts.collectorBonus,collectorBonus:parts.collectorBonus};
  }
  const copyStock = item => ({
    ...item, quote:price(item), ...(item.timed ? {timed:{...item.timed}} : {}),
  });
  const stock = (actor, world) => Object.values(getWorld(actor,world)?.stock || {}).filter(item=>!item.boatId&&!item.pending).map(copyStock);
  function orderCatch(actor, world, catchId, castId, site, includeHold = false) {
    const item = stockItem(actor,world,catchId,includeHold);
    if (typeof castId !== 'string' || item?.timed?.castId !== castId || item?.timed?.site !== site ||
        item.consignment || catalog.get(item.id)?.use !== 'Fish') return null;
    return copyStock(item);
  }
  function packForOrder(actor, world, catchId, castId, site, orderId) {
    const item = orderCatch(actor,world,catchId,castId,site);
    if (!item || !token(orderId) || item.packedFor === orderId) return false;
    stockItem(actor,world,catchId).packedFor = orderId;
    return true;
  }
  function unpackForOrder(actor, world, catchId, orderId) {
    const item = stockItem(actor,world,catchId);
    if (!token(orderId) || item?.packedFor !== orderId) return false;
    delete item.packedFor;
    return true;
  }
  function release(actor, world, catchId) {
    const item = stockItem(actor,world,catchId);
    if (!item) return null;
    delete getWorld(actor,world).stock[catchId];
    return item;
  }
  function spend(actor, world, catchId) {
    const item = stockItem(actor,world,catchId);
    return offering(actor,world,catchId) ? release(actor,world,catchId) : null;
  }
  function offering(actor, world, catchId) {
    const item=stockItem(actor,world,catchId);
    return item && !item.consignment && !item.charter && !item.packedFor &&
      !catalog.get(item.id)?.denominator && contents(item.id) ? copyStock(item) : null;
  }
  const carriedCount = (actor,world) => stock(actor,world).length;
  function pendingCatch(actor,world,castId) {
    return Object.values(getWorld(actor,world)?.stock || {}).find(item=>item.pending && item.timed?.castId===castId);
  }
  function finishPendingCatch(actor,world,castId,{decision,capacity,replaceId,boatId}={}) {
    const item=pendingCatch(actor,world,castId);
    if(!item)return null;
    const local=getWorld(actor,world);
    if(decision==='release')delete local.stock[item.catchId];
    else if(decision==='keep' && Number.isSafeInteger(boatId) && boatId>0)delete item.pending;
    else if(decision==='keep' && whole(capacity) && capacity>0){
      const replace=replaceId && stockItem(actor,world,replaceId);
      if(replaceId && (!replace || replace.packedFor || replace.charter || replace.consignment || replace.pending))return null;
      if(item.consignment && stock(actor,world).filter(row=>row.consignment).length>=consignmentSpace)return null;
      if(carriedCount(actor,world)-Number(!!replace)>=capacity)return null;
      if(replace)delete local.stock[replaceId];
      delete item.pending;
    }else return null;
    if(decision==='keep' && item.pendingCollectorDay){
      claimCollector(local,item.region,item.pendingCollectorDay);
    }
    delete item.pendingCollectorDay;
    const {pending,...result}=copyStock(item);
    return result;
  }
  function sell(actor, world, catchId, revision, marketGross) {
    const item = stockItem(actor,world,catchId);
    if (!item) return null;
    const {ordinaryGross:base,collectorBonus} = saleParts(item);
    const ordinaryGross = marketGross ?? base;
    if (!whole(ordinaryGross)) return null;
    const split = charters().quoteSale(actor,world,item.charter,ordinaryGross);
    if (!ordinaryGross || !split || !whole(actor.gold) || actor.gold > Number.MAX_SAFE_INTEGER - split.net - collectorBonus ||
        item.charter && revision !== split.revision ||
        !charters().settleSale(actor,world,item.charter,'fish:'+catchId,ordinaryGross,split.revision)) return null;
    release(actor,world,catchId);
    const gold = split.net+collectorBonus;
    actor.gold += gold;
    return {item,gold};
  }
  function meal(actor, world, now) {
    const current = getWorld(actor,world)?.meal;
    const effect = meals[current?.species];
    return effect && whole(now) && whole(current.expires) && current.expires > now ?
      {...effect,species:current.species,expires:current.expires,remaining:current.expires - now} : null;
  }
  function contents(id) {
    const row = catalog.get(id);
    if (!row || row.method === 'survey') return null;
    if (meals[row.id]) return {heal:0,effect:meals[row.id].id};
    if (!['Fish','Fine fish','Marsh pike','Cook'].includes(row.use)) return null;
    return {heal:row.value === 'ordinary' ? 12 : 26, effect:null};
  }
  function eat(actor, world, catchId, now, dockside = false) {
    const item = stockItem(actor,world,catchId);
    const nutrition = contents(item?.id);
    if (!item || !nutrition || !whole(now) || (item.consignment && !(dockside && nutrition.effect)) ||

        (nutrition.effect && now > Number.MAX_SAFE_INTEGER - meals[item.id].duration)) return null;
    release(actor,world,catchId);
    if (nutrition.effect) {
      const effect = meals[item.id];
      getWorld(actor,world).meal = {species:item.id,expires:now + effect.duration};
    }
    return {item,...nutrition,meal:meal(actor,world,now)};
  }
  function legacyItem(actor, key) {
    if (typeof key !== 'string') return null;
    if (Object.hasOwn(legacyFood,key))
      return {key,store:actor.food,name:{fish:'Fish',bigfish:'Fine fish',marshpike:'Marsh pike'}[key],quote:legacyFood[key]};
    const row = key.startsWith('specimen:') && catalog.get(key.slice(9));
    return row?.legacy ? {key,store:actor.farmGoods,name:row.name,quote:catalog.saleQuote(row.id)} : null;
  }
  function legacyStock(actor, world) {
    if (identity(actor,world) === null) return [];
    return [...Object.keys(legacyFood),...Object.keys(actor.farmGoods || {})].flatMap(key => {
      const value = legacyItem(actor,key);
      const n = amount(value?.store?.[key]);
      return n ? [{key,name:value.name,quote:value.quote,n}] : [];
    });
  }
  function sellLegacy(actor, world, key, count = 1) {
    if (identity(actor,world) === null || !whole(count) || count === 0) return null;
    const value = legacyItem(actor,key);
    const available = amount(value?.store?.[key]);
    const gold = value?.quote * count;
    if (available < count || !whole(gold) || !whole(actor.gold) || actor.gold > Number.MAX_SAFE_INTEGER - gold) return null;
    if (available === count) delete value.store[key];
    else value.store[key] -= count;
    actor.gold += gold;
    return {key,name:value.name,count,gold};
  }
  function rigCount(actor, world, id) {
    const local = getWorld(actor,world);
    if (identity(actor,world) === null || !catalog.tackle(id)) return 0;
    return id === 'plain' ? Number(!local?.plainLost) : amount(local?.gear?.[id]);
  }
  function equipped(actor, world) {
    const selected = getWorld(actor,world)?.equipped;
    const id = selected === undefined ? 'plain' : selected;
    return rigCount(actor,world,id) ? id : null;
  }
  function equip(actor, world, id) {
    if (!rigCount(actor,world,id)) return false;
    const local = writable(actor,world);
    if (local.equipped !== id) delete local.layer;
    local.equipped = id;
    return true;
  }
  const layer = () => 'auto';
  function migrateLayers(actor) {
    let changed=false;
    for (const local of Object.values(state(actor)?.worlds || {})) {
      if (local && typeof local==='object' && Object.hasOwn(local,'layer')) {
        delete local.layer;
        changed=true;
      }
    }
    return changed;
  }
  function setLayer(actor, world, value) {
    if (value !== 'auto' || !equipped(actor,world)) return false;
    const local=getWorld(actor,world);
    if (local) delete local.layer;
    return true;
  }
  function buy(actor, world, id, region) {
    const rig = catalog.tackle(id);
    if (identity(actor,world) === null || !rig?.regions?.includes(region) || !whole(actor.gold) ||
        !rig.price || actor.gold < rig.price || rigCount(actor,world,id) >= maxRigCount) return false;
    const local = writable(actor,world);
    local.gear[id] = rigCount(actor,world,id) + 1;
    actor.gold -= rig.price;
    return true;
  }
  function lose(actor, world, id) {
    if (equipped(actor,world) !== id || !rigCount(actor,world,id) || id === 'survey') return false;
    const local = writable(actor,world);
    if (id === 'plain') local.plainLost = true;
    else if (local.gear[id] > 1) local.gear[id]--;
    else delete local.gear[id];
    local.equipped = null;
    delete local.layer;
    return true;
  }
  function retie(actor, world) {
    if (identity(actor,world) === null) return false;
    const local = writable(actor,world);
    delete local.plainLost;
    if (local.equipped !== 'plain') delete local.layer;
    local.equipped = 'plain';
    return true;
  }
  function loan(actor, world, id) {
    const rig = catalog.tackle(id);
    if (!rig?.specialist || identity(actor,world) === null || rigCount(actor,world,id)) return false;
    writable(actor,world).gear[id] = 1;
    return true;
  }
  function canClaimRig(actor, world, id, source) {
    const rig = catalog.tackle(id);
    return !!rig?.cache && rig.cache === source && identity(actor,world) !== null &&
      !getWorld(actor,world)?.claimedGear?.[source];
  }
  // Admission runs inside the caller's save transaction. A cargo claim
  // consumes the same source as the existing personal tackle award.
  function claimRig(actor, world, id, source, admit = null) {
    if (!canClaimRig(actor,world,id,source)) return false;
    if (admit !== null && admit({store:'rigs',key:id}) !== true) return false;
    const local = writable(actor,world);
    local.claimedGear[source] = true;
    if (admit === null) local.gear[id] = rigCount(actor,world,id) + 1;
    return true;
  }

  return Object.freeze({offering,carriedCount,pendingCatch,finishPendingCatch,page,journal,report,nextSequence,record,recordTimed,observe,stock,orderCatch,packForOrder,unpackForOrder,spend,release,sell,saleParts,saleQuote,buyerBudget,contents,eat,meal,
    legacyStock,sellLegacy,rigCount,equipped,equip,layer,migrateLayers,setLayer,buy,lose,retie,loan,canClaimRig,claimRig,
    collectorAvailable,collectorOffer,collectorRate});
})();
if (typeof module !== 'undefined') module.exports = FishingRecords;
