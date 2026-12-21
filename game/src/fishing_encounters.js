const FishingEncounters = (() => {
  const packed = typeof FishingEncounterData === 'string' ? FishingEncounterData : '';
  const rules = packed ? JSON.parse(packed.match(/../g).map((part,index) =>
    String.fromCharCode(parseInt(part,16) ^ ((53+index*17)%251))).join('')) : [];
  const byMap = new WeakMap();

  const tileKey = (x,y) => x+','+y;

  function connected(cells) {
    if (!cells.size) return false;
    const pending = [cells.values().next().value];
    const seen = new Set(pending);
    for (const tile of pending) {
      const [x,y] = tile.split(',').map(Number);
      for (const key of [tileKey(x-1,y),tileKey(x+1,y),tileKey(x,y-1),tileKey(x,y+1)]) {
        if (!cells.has(key) || seen.has(key)) continue;
        seen.add(key);
        pending.push(key);
      }
    }
    return seen.size === cells.size;
  }

  function prepare(map, sample) {
    if (!byMap.has(map)) {
      const pools = new Map(), ponds = new Map(), duplicatePools = new Set();
      for (const [index, rule] of rules.entries()) {
        const [left,top,right,bottom] = rule[2];
        const ids = new Set(), cells = new Set(), out = {};
        // Prefer one authored pool. A surveyed basin without a public body
        // identity can use the original contiguous wet footprint.
        for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
          const water = sample(map,x,y,out);
          if (water.kind === 'pool' && water.poolId) ids.add(water.poolId);
          if (water.kind === 'pond' && water.underlyingWater && !water.deck) cells.add(tileKey(x,y));
        }
        if (ids.size === 1) {
          const id = ids.values().next().value;
          if (pools.has(id)) duplicatePools.add(id);
          pools.set(id,index);
        } else if (!ids.size && connected(cells)) {
          for (const tile of cells) ponds.set(tile,ponds.has(tile) ? undefined : index);
        }
      }
      for (const id of duplicatePools) pools.delete(id);
      byMap.set(map,{pools,ponds});
    }
    return byMap.get(map);
  }

  function at(map, water, sample, x, y) {
    if (!rules.length) return undefined;
    if (water.kind === 'pool') return prepare(map,sample).pools.get(water.poolId);
    if (water.kind === 'pond' && water.underlyingWater && !water.deck)
      return prepare(map,sample).ponds.get(tileKey(x,y));
    return undefined;
  }

  const id = index => 'fish-secluded-' + (index+1);
  function entry(key) {
    const index = rules.findIndex((_,i) => id(i) === key);
    const rule = rules[index];
    return rule ? {id:key,name:rule[1]} : undefined;
  }
  function candidate(context, draw) {
    const index = context.encounter;
    const rule = rules[index];
    if (!rule || context.region !== undefined && rule[3] !== context.region ||
        context.profile?.region !== rule[3] || context.calendar?.phase !== rule[0] ||
        context.access !== 'shore' || context.method !== 'hook' || draw >= .15) return undefined;
    return id(index);
  }
  return {at, entry, candidate};
})();
