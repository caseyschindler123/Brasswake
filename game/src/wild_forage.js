/* Wild patch size and yield policy shared by outdoor and cave gathering. */
const WildForage = (() => {
  const bands = [
    [[5,8],[9,14],[15,20]],
    [[3,5],[6,9],[10,15]],
    [[2,3],[4,6],[7,10]],
    [[1,1],[2,2],[3,3]],
    [[1,2],[3,4],[5,6]],
  ];
  const sizes = ['small', 'medium', 'large'];
  const mixes = [[.4,.8],[.55,.9],[.7,.95],[.7,.95],[.7,.95]];
  function draw(key, generation) {
    let hash = 2166136261;
    for (const c of key + ':' + generation) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    hash ^= hash >>> 16;
    hash = Math.imul(hash, 0x45d9f3b);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  }
  const protectedPatch = (key, id) => key === '1:reid-oats' || id === 'fungus-wavy-cap';
  const bandOf = row => ['Study XP','Vision'].includes(row?.use) ? 4 : (row?.band ?? 0);
  function size(key, patch, row) {
    if (protectedPatch(key, patch.id)) return 'small';
    if (sizes.includes(patch.size)) return patch.size;
    const [small, medium] = mixes[bandOf(row)];
    const value = draw(key, patch.life);
    return sizes[value < small ? 0 : value < medium ? 1 : 2];
  }
  function range(key, patch, row) {
    if (protectedPatch(key, patch.id)) return [1,1];
    return bands[bandOf(row)][sizes.indexOf(size(key, patch, row))];
  }
  function quantity(key, patch, row, rank, quality) {
    const [min,max] = range(key, patch, row);
    const rankFactor = Math.min(1, Math.max(0, rank) / 120);
    const gradeFactor = Math.min(1, Math.max(0, (quality - .7) / .3));
    return min + Math.round((max - min) * (.4 * rankFactor + .6 * gradeFactor));
  }
  function coldWinter(region, calendar) {
    return calendar?.season === 'winter' && [4,6,7,8].includes(region);
  }
  function winterKeys(keys, region, calendar, shelter) {
    if (!coldWinter(region, calendar)) return null;
    const ranked = keys.map(key => [key, draw(key, calendar.year)]);
    ranked.sort(([a,x],[b,y]) => x-y || a.localeCompare(b));
    const count=Math.max(1,Math.round(keys.length/4));
    const selected=keys.includes(shelter)?[shelter]:[];
    for(const [key] of ranked){
      if(selected.length>=count)break;
      if(key!==shelter)selected.push(key);
    }
    return new Set(selected);
  }
  return {size, range, quantity, winterKeys, coldWinter, draw};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WildForage;
