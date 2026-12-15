/* Persistent dungeon rules; deliberately independent of drawing and DOM. */
const DungeonProgress = (() => {
  const VERSION = 1, RESPAWN = 300000, IMPORTANT_RESPAWN = 900000;
  const PURSUIT_WAIT=90000;
  const CACHE_RESTOCK=30*60*1000, CACHE_RETRY=20*1000;
  const SEEN_PREFIX = 'b1:', SEEN_DIGITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  // Imported saves cannot allocate a discovery map larger than 512 × 512 cells.
  const MAX_SEEN_CELLS = 512 * 512;

  function packSeen(cells) {
    let end = Math.min(cells.length, MAX_SEEN_CELLS);
    while (end > 0 && !cells[end - 1]) end--;
    let packed = SEEN_PREFIX;
    for (let base = 0; base < end; base += 6) {
      let bits = 0;
      for (let i = base; i < Math.min(base + 6, end); i++) {
        if (cells[i]) bits |= 1 << (i - base);
      }
      packed += SEEN_DIGITS[bits];
    }
    return packed;
  }

  function unpackSeen(saved, size) {
    const length = Number.isSafeInteger(size) && size > 0 ? Math.min(size, MAX_SEEN_CELLS) : 0;
    const cells = new Uint8Array(length);
    if (Array.isArray(saved)) {
      const limit = Math.min(saved.length, MAX_SEEN_CELLS);
      for (let i = 0; i < limit; i++) {
        const index = saved[i];
        if (Number.isInteger(index) && index >= 0 && index < length) cells[index] = 1;
      }
    } else if (typeof saved === 'string' && saved.startsWith(SEEN_PREFIX)) {
      const end = Math.min(saved.length, SEEN_PREFIX.length + Math.ceil(length / 6));
      for (let i = SEEN_PREFIX.length, base = 0; i < end; i++, base += 6) {
        const bits = SEEN_DIGITS.indexOf(saved[i]);
        if (bits < 0) return cells.fill(0);
        for (let bit = 0; bit < 6 && base + bit < length; bit++) cells[base + bit] = (bits >>> bit) & 1;
      }
    }
    return cells;
  }

  function compact(character, now = Date.now()) {
    const regions = character && character.dungeons;
    if (!regions || typeof regions !== 'object') return character;
    for (const progress of Object.values(regions)) {
      if (!progress || typeof progress !== 'object') continue;
      if (progress.seen && typeof progress.seen === 'object') {
        for (const [floor, saved] of Object.entries(progress.seen)) {
          if (!Array.isArray(saved)) continue;
          let size = 0;
          const limit = Math.min(saved.length, MAX_SEEN_CELLS);
          for (let i = 0; i < limit; i++) {
            const index = saved[i];
            if (Number.isInteger(index) && index >= 0 && index < MAX_SEEN_CELLS) size = Math.max(size, index + 1);
          }
          progress.seen[floor] = packSeen(unpackSeen(saved, size));
        }
      }
      for(const [id,cache] of Object.entries(progress.caches||{}))
        if(!(cache?.restock>now||cache?.retry>now))delete progress.caches[id];
      if (progress.bodies && typeof progress.bodies === 'object') {
        for (const [id, body] of Object.entries(progress.bodies)) {
          if (!body || !Number.isFinite(body.until) || body.until <= now) delete progress.bodies[id];
        }
      }
    }
    return character;
  }

  function ensure(s, r, day) {
    if (!s.dungeons || typeof s.dungeons !== 'object') s.dungeons = {};
    let p = s.dungeons[r];
    if (!p || p.v !== VERSION) p = s.dungeons[r] = { v: VERSION, day, seen: {}, gates: {}, lore: {}, kills: {}, seals: {}, claimed: {}, keeper: false };
    for (const k of ['seen', 'gates', 'lore', 'kills', 'seals', 'claimed', 'arrivals']) if (!p[k] || typeof p[k] !== 'object') p[k] = {};
    if(p.storyKeeper==null||p.layout<5&&!p.storyKeeper)p.storyKeeper=!!(p.keeper||s.vault?.[r]);
    if (p.day !== day) { p.day = day; p.seals = {}; p.claimed = {}; p.keeper = false; p.deepBoss = false; }
    return p;
  }
  function alive(p, e, now) { return !p.kills[e.id] || now - p.kills[e.id] >= (e.lieutenant || e.kind === 'keeper' || e.mastery ? IMPORTANT_RESPAWN : RESPAWN); }
  function rememberPursuit(p,e,floor,now,departing) {
    if(!e.id)return;
    const previous=p.pursuers?.[e.id];
    const chasing=e.chase>0||e.engaged||e.combat?.phase==='chase';
    const returning=e.returning||e.combat?.phase==='return';
    if(e.dead||e.dying!=null||(!e.dungeonPursuit&&!(departing&&(chasing||returning)))){
      if(previous)delete p.pursuers[e.id];
      return;
    }
    const home=e.home;
    if(!home||![e.x,e.y,e.fx,e.fy].every(Number.isFinite)||!alive(p,e,now))return;
    if(e.fx===home[0]&&e.fy===home[1]&&e.x===home[0]&&e.y===home[1]){
      if(previous)delete p.pursuers[e.id];
      return;
    }
    (p.pursuers ||= {})[e.id]={floor,x:e.x,y:e.y,fx:e.fx,fy:e.fy,dir:e.dir,
      walkAt: e.dungeonPursuit?.walkAt ?? (now+(returning?0:PURSUIT_WAIT)), savedAt:now};
  }
  function defeat(p, e, now) {
    if (!alive(p,e,now)) return false;
    p.kills[e.id] = now;
    if(p.pursuers)delete p.pursuers[e.id];
    if(e.lieutenant)p.seals[e.floor]=true;
    if(e.storyKeeper)p.storyKeeper=p.keeper=true;
    if(e.deepBoss)p.deepBoss=true;
    return true;
  }
  function missing(p, floors) { return Array.from({ length: floors - 1 }, (_, i) => i).filter(i => !p.seals[i]); }
  function canVault(p, floors) { return !!p.deepBoss && missing(p, floors).length === 0; }
  function claim(p, id) { if (p.claimed[id]) return false; p.claimed[id] = true; return true; }
  // Repeatable caches use absolute deadlines independent of daily story rewards.
  function cacheStatus(p,id,now){
    const cache=p.caches?.[id];
    if(cache?.restock>now)return {phase:'restocking',until:cache.restock};
    if(cache?.retry>now)return {phase:'retry',until:cache.retry};
    return {phase:'ready',until:now};
  }
  function resolveCache(p,id,now,success){
    if(cacheStatus(p,id,now).phase!=='ready')return false;
    const deadline=success?{restock:now+CACHE_RESTOCK}:{retry:now+CACHE_RETRY};
    (p.caches ||= {})[id]=deadline;
    return true;
  }
  // Layout revisions are independent of the account/character save envelope.
  // Stable reward/encounter keys survive; tile addresses cannot cross revisions.
  function revise(p, layouts, revision, now = Date.now()) {
    if(p.layout===revision)return false;
    const oldLayout=p.layout;
    for(const [floor,saved] of Object.entries(p.seen||{}))
      if(+floor>0&&(Array.isArray(saved)?saved.length:typeof saved==='string'&&saved.length>SEEN_PREFIX.length))
        (p.arrivals ||= {})[floor]=true;
    if(!(revision===5&&(oldLayout===3&&layouts[0]?.r===1||oldLayout===4&&layouts[0]?.r!==1)))p.seen={};
    const anchors=new Map(layouts.flatMap(m=>m.entities.filter(e=>e.kind==='dmon'||e.kind==='keeper').map(e=>[e.id,e])));
    if(revision>=5&&oldLayout===4&&p.keeper){
      const previousKeeper=[...anchors.values()].find(e=>e.storyKeeper&&e.deepBoss);
      if(previousKeeper&&p.kills[previousKeeper.id])p.deepBoss=true;
    }
    for(const [id,body]of Object.entries(p.bodies||{})){
      const anchor=anchors.get(id);
      if(!body||!(body.until>now)){delete p.bodies[id];continue;}
      if(anchor&&revision<6){body.x=anchor.x;body.y=anchor.y;body.floor=anchor.f;continue;}
      const retired=/^r\d+f(\d+)-lieutenant$/.exec(id);
      const layout=layouts[anchor?.f??body.floor??(retired?Number(retired[1]):-1)];
      if(revision>=5&&layout){
                [body.x,body.y]=layout.diagonal
          ? layout.up.landing.map(Math.round) : [layout.entry[0]+1,layout.entry[1]];
        body.floor=layout.f;body.orphan=!anchor;
      }else delete p.bodies[id];
    }
    delete p.pursuers;
    p.layout=revision;
    return true;
  }
  function validPosition(layout, point, progress = { gates:{}, kills:{} }, now = Date.now(), landing = false) {
    if (!point || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) return false;
    const blocked=(x,y)=>{
      if (!(x >= 0 && y >= 0 && x < layout.w && y < layout.h && [1,4].includes(layout.tiles[y*layout.w+x]))) return true;
      return layout.entities.some(e => {
        if(e.kind==='dgate'||e.kind==='dsecret')return !progress.gates[e.target||e.gate||e.id] &&
          (e.x===x&&e.y===y||(e.cells||[]).some(c=>c[0]===x&&c[1]===y));
        if(landing&&(e.kind==='dmon'||e.kind==='keeper'||e.kind==='dtravel'))return false;
        if((e.kind==='dmon'||e.kind==='keeper')&&!alive(progress,e,now))return false;
        return e.x===x&&e.y===y;
      });
    };
    if(layout.diagonal){
      const diagonal=typeof DungeonDiagonal==='undefined'?require('./dungeon_diagonal'):DungeonDiagonal;
      return diagonal.clearDisc(point,blocked)&&diagonal.fixtureClear(layout,...point,...point);
    }
    return point.every(Number.isInteger)&&!blocked(...point);
  }
  return { VERSION, RESPAWN, IMPORTANT_RESPAWN, packSeen, unpackSeen, compact, ensure, revise, alive, rememberPursuit, defeat, missing, canVault, claim, cacheStatus, resolveCache, CACHE_RESTOCK, CACHE_RETRY, validPosition };
})();
if (typeof module !== 'undefined') module.exports = DungeonProgress;
