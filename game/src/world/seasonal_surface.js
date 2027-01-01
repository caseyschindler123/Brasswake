// Calendar events change footing for the entire household, including saved slots.
// Keep the mask out of the save. Rebuild it from the calendar, reservations and holes.
const SeasonalSurface = (() => {
  const edges = [
    [31, 'ponds', 'Northern ponds freeze'],
    [33, 'lakes', 'Highland lakes freeze'],
    [39, 'thaw', 'Winter ice breaks up']
  ];
  const survey = new WeakMap();
  const pair = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
  function events(world, from, to, day = WorldCalendar.DAY) {
    if (Math.floor(from / day) === Math.floor(to / day)) return [];
    const result = [];
    for (let year = Math.floor(from / day / 40); year <= Math.floor(to / day / 40); year++) {
      for (const [offset, phase, label] of edges) {
        const atMs = (year * 40 + offset) * day;
        if (atMs > from && atMs <= to)
          result.push({ id: 'ice-' + year + '-' + phase, kind: 'ice', atMs, phase, label });
      }
    }
    return result;
  }
  function inventory(map) {
    const state = map.hydrology;
    if (survey.has(state)) return survey.get(state);
    const bodies = new Map();
    for (const i of map.freshwater) {
      const water = state.profileAt(i % map.w, Math.floor(i / map.w));
      if (!water?.bodyId || water.reachId || water.outlet || water.salinity !== 'fresh') continue;
      if (water.region === 7 && (water.kind === 'lake' || water.habitat === 'north-lake'))
        bodies.set(water.bodyId, 33);
      else if ([6, 7, 8].includes(water.region) && water.habitat === 'meadow-pond')
        bodies.set(water.bodyId, 31);
    }
    survey.set(state, bodies);
    return bodies;
  }
  function reserveCasts(map, household, hydro, read) {
    const locks = [];
    household.slots.forEach((actor,slot) => {
      const cast = actor && read(actor);
      const water = cast?.context?.waterTile;
      if (!pair(water)) return;
      const { bodyId, kind } = hydro.sample(map,...water);
      if (!bodyId || !['lake','pond'].includes(kind)) return;
      locks.push({slot, cast:cast.id, bodyId, frozen:cast.context.iceHole != null});
    });
    if (locks.length) household.iceReservations = locks;
    else delete household.iceReservations;
  }
  function mask(map, household, hydro, day = WorldCalendar.DAY) {
    const date = Math.floor(household.calendar.elapsedMs / day) % 40;
    const frozenBodyIds = new Set(), holes = new Set(), deferred = [];
    if (date >= 31 && date < 39) {
      for (const [id, first] of inventory(map)) if (date >= first) frozenBodyIds.add(id);
    }
    for (const lock of household.iceReservations || []) {
      if (lock.frozen && inventory(map).has(lock.bodyId)) frozenBodyIds.add(lock.bodyId);
      else frozenBodyIds.delete(lock.bodyId);
    }
    if (frozenBodyIds.size) {
      // A hull, occupied or otherwise, needs its whole connected passage to shore.
      // Keep the affected body open until the next safe transition.
      // Keep one live blocker per body. On release, staging evaluates every
      // occupant again, including boats owned by inactive characters.
      const reserve = (index, boatId, x, y) => {
        const bodyId = hydro.sample(map, x, y).bodyId;
        if (frozenBodyIds.delete(bodyId)) deferred.push({ index, boatId, bodyId });
      };
      for (const [index,slot] of household.slots.entries()) {
        if (!slot) continue;
        for (const boat of slot.boats?.fleet || []) if (boat && !boat.stowed) reserve(index,boat.id,boat.x,boat.y);
        if ((slot.swim || slot.waterFooting === 'swim') && pair(slot.pos)) reserve(index,null,...slot.pos);
      }
      if (Array.isArray(household.iceHoles)) for (const i of household.iceHoles)
        if (Number.isSafeInteger(i) && i >= 0 && i < map.w * map.h && map.freshwater.has(i)) holes.add(i);
    }
    return { frozenBodyIds, holes, deferred };
  }
  function released(map, deferred, index, actor, hydro) {
    for (const lock of deferred) {
      if (lock.index !== index) continue;
      if (lock.boatId === null) {
        if (!actor.swim && actor.waterFooting !== 'swim') return true;
        continue;
      }
      const boat = actor.boats?.fleet?.find(b => b?.id === lock.boatId);
      if (!boat || boat.stowed || hydro.sample(map,boat.x,boat.y).bodyId !== lock.bodyId) return true;
    }
    return false;
  }
  // The scene and the live hydrology cache must never see a speculative thaw.
  // The stage callback is synchronous. Only the disposable draft may be changed.
  function stage(map, draft, hydro, reconcile, day = WorldCalendar.DAY) {
    const state = map.hydrology;
    const next = mask(map, draft, hydro, day);
    const shadow = { ...map, hydrology: { ...state, scratch: {} } };
    hydro.applyIce(shadow, next);
    if (draft.iceHoles !== undefined)
      draft.iceHoles = [...next.holes].filter(i => shadow.hydrology.ice.get(i) === 'hole');
    return reconcile(shadow, draft) !== false;
  }
  // Surface return coordinates are distinct from interior and dungeon coordinates.
  // Preserve every valid point, including fractional positions. Refuse the whole
  // draft if even one displaced record cannot be restored on reachable ground.
  function recover(draft, needsBank, findBank) {
    function repair(record, key, region) {
      const p = record?.[key];
      if (!pair(p) || !needsBank(p,record)) return true;
      const at = findBank(p, region);
      if (!pair(at) || needsBank(at,record)) return false;
      record[key] = at;
      return true;
    }
    for (const slot of draft.slots) {
      if (!slot) continue;
      const aboard = slot.boats?.fleet?.some(b => b && !b.stowed && b.id === slot.boats.active);
      if (!aboard && !slot.swim && slot.waterFooting !== 'swim' && !slot.cave && !slot.dungeon && !slot.interior &&
          !repair(slot, 'pos', slot.region)) return false;
      for (const record of [slot.interior, slot.dungeon, slot.cave])
        if (!repair(record, 'back', record?.r || slot.region)) return false;
      if (!repair(slot.deathPending, 'at', slot.deathPending?.r)) return false;
      for (const body of [slot.remains, ...Object.values(slot.surfaceBodies || {})]) {
        if (!body || body.dungeon || body.interior || body.cave) continue;
        const point = { at: [body.x, body.y] };
        if (!repair(point, 'at', body.r || slot.region)) return false;
        [body.x, body.y] = point.at;
      }
    }
    for (const actor of draft.adventurers?.people || [])
      if (actor && !actor.scene && !repair(actor, 'at', actor.region)) return false;
    return true;
  }
  return { events, mask, stage, recover, reserveCasts, released };
})();
if (typeof module !== 'undefined') module.exports = SeasonalSurface;
