/* Surface exploration and map entitlements, independent of Scene and the economy UI. */
const Cartography = ((geography) => {
  const VERSION = 2;
  const [width,height]=geography.size;
  const cellSize=4,radius=14;
  const cols = width / cellSize, rows = height / cellSize;
  const groups = cols * rows / 6;
  const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const regionCount = 8, atlasPrice = 30000;
  const publicKinds = new Set(['town', 'stairs', 'poi', 'fish', 'ferry', 'service', 'hunt', 'boatdock', 'sailingsite', 'waterside']);
  const own = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const inBounds = (x, y) => Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x < width && y >= 0 && y < height;
  const validRegion = r => Number.isInteger(r) && r >= 1 && r <= regionCount;
  const stableId = id => typeof id === 'string' && id.length <= 64 && /^[A-Za-z]/.test(id) && !/[^A-Za-z0-9_:-]/.test(id);
  const validMask = mask => mask instanceof Uint8Array && mask.length === groups;

  const create = () => ({ v: VERSION, explored: '', maps: {}, waypoint: null });
  const createMask = () => new Uint8Array(groups);

  function readExplored(saved){
    if(typeof saved!=='string'||saved.length>groups||/[^A-Za-z0-9_.-]/.test(saved))return null;
    const mask=createMask();
    let at=0;
    for(let i=0;i<saved.length;i++){
      if(saved[i]!=='.'){
        if(at===groups)return null;
        mask[at++]=digits.indexOf(saved[i]);
        continue;
      }
      const close=saved.indexOf(".",i+1),digits36=saved.slice(i+1,close);
      if(close<0||!/^([1-9a-z][0-9a-z]{0,3})$/.test(digits36))return null;
      const count=parseInt(digits36,36),value=digits.indexOf(saved[close+1]);
      if(value<0||count<6||at+count>groups)return null;
      mask.fill(value,at,at+count);
      at+=count;i=close+1;
    }
    return mask;
  }

  function decode(saved){return readExplored(saved)||createMask();}

  function encode(mask){
    if(!validMask(mask))return '';
    let end=mask.length;
    while(end&&!mask[end-1])end--;
    let packed="";
    for(let i=0;i<end;){
      const ch=digits[mask[i]];
      if(ch===undefined)return '';
      let next=i+1;
      while(next<end&&mask[next]===mask[i])next++;
      const count=next-i;
      packed+=count>=6?"."+count.toString(36)+"."+ch:ch.repeat(count);
      i=next;
    }
    return packed;
  }

  function exploredAt(mask, x, y) {
    if (!inBounds(x, y) || !validMask(mask)) return false;
    const index = Math.floor(y / cellSize) * cols + Math.floor(x / cellSize);
    return !!(mask[Math.floor(index / 6)] & (1 << (index % 6)));
  }

  function reveal(mask, x, y, distance = radius) {
    if (!inBounds(x, y) || !validMask(mask) || !Number.isFinite(distance) || distance <= 0) return false;
    const reach = Math.min(radius, distance), squared = reach * reach;
    const left = Math.max(0, Math.floor((x - reach) / cellSize));
    const right = Math.min(cols - 1, Math.floor((x + reach) / cellSize));
    const top = Math.max(0, Math.floor((y - reach) / cellSize));
    const bottom = Math.min(rows - 1, Math.floor((y + reach) / cellSize));
    const offset = (cellSize - 1) / 2;
    let changed = false;
    // Each cell is charted as a unit when its centre is within the walking radius.
    for (let row = top; row <= bottom; row++) {
      const dy = row * cellSize + offset - y;
      for (let col = left; col <= right; col++) {
        const dx = col * cellSize + offset - x;
        if (dx * dx + dy * dy > squared) continue;
        const index = row * cols + col, group = Math.floor(index / 6), bit = 1 << (index % 6);
        if (mask[group] & bit) continue;
        mask[group] |= bit;
        changed = true;
      }
    }
    return changed;
  }

  function normalizeWaypoint(value) {
    return value && stableId(value.id) ? { id: value.id } : null;
  }

  function ownsMap(state, r) {
    const maps = state && [1,VERSION].includes(state.v) && state.maps;
    return !!(validRegion(r) && maps && typeof maps === 'object' && !Array.isArray(maps) && own(maps, r) && maps[r] === true);
  }

  function moveExploration(saved){
    const oldCols=768/cellSize,oldGroups=oldCols*(1152/cellSize)/6;
    if(typeof saved!=='string'||saved.length>oldGroups||/[^A-Za-z0-9_-]/.test(saved))return '';
    const mask=createMask();
    for(let i=0;i<saved.length;i++){
      const group=digits.indexOf(saved[i]);
      for(let bit=0;bit<6;bit++){
        if(!(group&(1<<bit)))continue;
        const cell=i*6+bit,sx=(cell%oldCols)*cellSize,sy=Math.floor(cell/oldCols)*cellSize;
        const [x,y]=geography.fromTownSurvey(geography.surveyedRegion(sx,sy),sx,sy);
        if(!inBounds(x,y))continue;
        const to=Math.floor(y/cellSize)*cols+Math.floor(x/cellSize);
        mask[Math.floor(to/6)]|=1<<(to%6);
      }
    }
    return encode(mask);
  }

  // Cache only the validated immutable string, never a mutable map or waypoint.
  // The weak keys disappear with discarded characters and imports.
  const validatedExploration = new WeakMap();
  function normalize(value) {
    const state = create();
    if(!value||![1,VERSION].includes(value.v))return state;
    const saved=value.explored;
    if(value.v===1)state.explored=moveExploration(saved);
    else if(typeof saved==='string'&&validatedExploration.get(value)===saved)state.explored=saved;
    else {
      state.explored=encode(decode(saved));
      if(state.explored===saved)validatedExploration.set(value,saved);
    }
    validatedExploration.set(state,state.explored);
    state.waypoint = normalizeWaypoint(value.waypoint);
    for (let r = 1; r <= regionCount; r++) {
      if (!ownsMap(value,r)) continue;
      state.maps[r] = true;
      if (mapBanked(value,r)) (state.bankedMaps ||= {})[r] = true;
    }
    return state;
  }

  const mapBanked = (state,r) => state?.bankedMaps && own(state.bankedMaps,r) && state.bankedMaps[r] === true;
  const hasMap = (state,r) => ownsMap(state,r) && !mapBanked(state,r);
  function allMaps(state, available = ownsMap) {
    for (let r = 1; r <= regionCount; r++) {
      if (!available(state, r)) return false;
    }
    return true;
  }

  const price = r => validRegion(r) ? 600 + 300 * (r - 1) : null;
  const quotation = (cost, reason = null) => ({ ok: reason === null, cost, reason });
  const canAfford = (gold, cost) => Number.isFinite(gold) && gold >= cost;

  function quoteMap(state, r, gold, shopRegion) {
    const cost = price(r);
    if (cost === null) return quotation(cost, 'region');
    if (shopRegion !== r) return quotation(cost, 'shop');
    if (ownsMap(state, r)) return quotation(cost, 'owned');
    return quotation(cost, canAfford(gold, cost) ? null : 'gold');
  }

  function quoteAtlas(state, gold, shopRegion, atlasOwned) {
    if (shopRegion !== regionCount) return quotation(atlasPrice, 'shop');
    if (atlasOwned) return quotation(atlasPrice, 'owned');
    if (!allMaps(state)) return quotation(atlasPrice, 'maps');
    return quotation(atlasPrice, canAfford(gold, atlasPrice) ? null : 'gold');
  }

  function validDestination(dest) {
    return !!(dest && stableId(dest.id) && !dest.secret && validRegion(dest.r) &&
      Number.isInteger(dest.x) && Number.isInteger(dest.y) && inBounds(dest.x, dest.y));
  }
  const isPublicDestination = dest => validDestination(dest) && publicKinds.has(dest.kind);
  const isPersonalBoatDestination = dest => validDestination(dest) && dest.kind === 'personalboat';
  const waypointOnly = dest => ['hunt','boatdock','sailingsite','waterside'].includes(dest.kind);

  function canTravel(state, dest, context) {
    if (!context || context.surface !== true || context.blocked || !isPublicDestination(dest) || waypointOnly(dest)) return false;
    if (context.mode === 'regional') return context.region === dest.r && hasMap(state, dest.r);
    return context.mode === 'atlas' && stableId(context.houseId) && context.houseId === context.installedHouseId && allMaps(state,hasMap);
  }

  function directoryRows(rows, rawQuery, sort) {
    const query = rawQuery.trim().toLocaleLowerCase();
    const field = ['type', 'region'].includes(sort) ? sort : 'name';
    const ordered = rows.map(({name, type, region}, index) => ({
      index, hidden: ![name, type, region].join(' ').toLocaleLowerCase().includes(query)
    }));
    return ordered.sort((left, right) => {
      const a = rows[left.index], b = rows[right.index];
      if (sort === 'reverse') return b.name.localeCompare(a.name);
      return a[field].localeCompare(b[field]) || a.name.localeCompare(b.name);
    });
  }

  function projection([x,y,x1,y1],[a,b,c,d]) {
    const w=x1-x, h=y1-y;
    const left=Math.min(0,a*w)+Math.min(0,c*h), top=Math.min(0,b*w)+Math.min(0,d*h);
    const width=Math.abs(a)*w+Math.abs(c)*h, height=Math.abs(b)*w+Math.abs(d)*h;
    const point=(px,py)=>[a*(px-x)+c*(py-y)-left,b*(px-x)+d*(py-y)-top];
    return {w,h,left,top,width,height,point};
  }

  return { VERSION, width, height, cellSize, radius, create, createMask, decode, encode, reveal, exploredAt,
    normalize, normalizeWaypoint, ownsMap, hasMap, allMaps, price, atlasPrice, quoteMap, quoteAtlas, isPublicDestination, isPersonalBoatDestination, waypointOnly, canTravel, directoryRows, projection };
})(typeof module==='undefined'?Geography:require('./geography'));
if (typeof module !== 'undefined') module.exports = Cartography;
