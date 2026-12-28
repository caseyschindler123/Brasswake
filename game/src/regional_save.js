// Revision 1 uses the original, pre-expansion grid. Run this pass before
// WorldExpansionSave moves the household to today's surface coordinates.
function migrateRegionalPosition(slot) {
  if(!slot||slot.regionalLayout>=1)return;
  const casino=RegionalWalks[3].buildings['casino-3'];
  const translate=(point,venueId)=>{
    if(!Array.isArray(point)||point.length!==2||!point.every(Number.isInteger))return point;
    const [x,y]=point,dy=y-casino.y,dx=x-casino.beforeX;
    const tied=venueId==='casino-3';
    if(tied&&dy===casino.h&&casino.doors.some(d=>d.side==='south'&&d.offset===dx))
      return [x+casino.x-casino.beforeX,y];
    if(dx<0||dy<0||dx>=casino.w||dy>=casino.h)return point;
    // The west two columns overlapped the Wool Market. Keep ambiguous
    // points there unless a venue record identifies them as card-room returns.
    if(!tied&&x<579)return point;
    const tile=Number(casino.legacy[dy*casino.w+dx]);
    if(tile<2)return point;
    return [x+casino.x-casino.beforeX,y];
  };
  if(slot.pos)slot.pos=translate(slot.pos,slot.interior?.id);
  if(slot.interior?.back)slot.interior.back=translate(slot.interior.back,slot.interior.id);
  if(slot.dungeon?.back)slot.dungeon.back=translate(slot.dungeon.back);
  if(slot.deathPending?.at)slot.deathPending.at=translate(slot.deathPending.at);
  if(slot.remains&&typeof slot.remains==='object')
    [slot.remains.x,slot.remains.y]=translate([slot.remains.x,slot.remains.y]);
  slot.regionalLayout=1;
}

// Revision 2 is applied after expansion. Floor coordinates stay relative to
// the same venue. The overlapping lots make a single lookup per point essential.
const TownPosition = ((plan, grounds) => {
  const revision = 3;
  const sites = plan.streets.map((_, r) => r ? grounds.surveyed(r) : null);
  const inside = (x, y, left, top, w, h) =>
    x >= left && y >= top && x < left + w && y < top + h;
  const destination = (x, y) => plan.moves.find(([, , , u, v, w, h]) => inside(x, y, u, v, w, h));
  const site = (x, y) => sites.find(p => p && inside(x, y, p.parcel.x, p.parcel.y, p.parcel.w, p.parcel.h));

  function street(r, x, y, free, radius = Infinity) {
    let at = null, best = radius * radius;
    for (const line of plan.streets[r] || []) plan.walk(line, (u, v) => {
      const distance = (x - u) ** 2 + (y - v) ** 2;
      if (distance > best || (at && distance === best) || destination(u, v) || site(u, v) || !free(u, v)) return;
      at = [u, v];
      best = distance;
    });
    return at;
  }

  function migrate(slot, homes = []) {
    if (!slot || slot.regionalLayout >= revision) return;
    const outsideHome = (x, y) => !homes.some(b => b && inside(x, y, b.x, b.y, b.w, b.h));
    function pilgrimagePoint(point) {
      if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isSafeInteger)) return point;
      const [x, y] = point;
      if (!outsideHome(x, y)) return point;
      const from = plan.moves.find(([, a, b, , , w, h]) => inside(x, y, a, b, w, h));
      if (from) {
        const [, a, b, u, v] = from;
        return [u + x - a, v + y - b];
      }
      // Open land may now be a stand, a closed field, or an unrelated room.
      const pitch = site(x, y);
      if (pitch) {
        // A private plot or its door apron keeps the old land in use and
        // forces the scene to select a different tournament site.
        const {x:u, y:v, w, h} = pitch.parcel;
        if (homes.some(b => b && u < b.x+b.w+1 && b.x < u+w+1 && v < b.y+b.h+2 && b.y < v+h+1)) return point;
        return pitch.approach.slice();
      }
      const lot = destination(x, y);
      return lot ? street(lot[0], x, y, outsideHome) || point : point;
    }
    // Revision 3 follows the overlapping Pilgrimage moves. Old street cells,
    // indoor feet and remains may all be under a new counter or in a closed bay.
    const survey = typeof module === 'undefined' ? TallyportPlan : require('./tallyport_plan');
    const tradeLots = survey.buildings.filter(b => b.seedSize);
    function move(point) {
      const at = slot.regionalLayout >= 2 ? point : pilgrimagePoint(point);
      if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isSafeInteger)) return at;
      const [x,y] = at;
      const shop = tradeLots.find(b => inside(x,y,b.x,b.y,b.w,b.h));
      if(shop && outsideHome(x,y))return shop.doors[0].out.slice();
      for(const b of Object.values(plan.workshops)){
        if(!inside(x,y,b.x,b.y,b.w,b.h)||b.grid[(y-b.y)*b.w+x-b.x]==='0')continue;
        if(outsideHome(x,y))return [b.x+3,b.y+b.h];
      }
      return at;
    }
    const estate = typeof slot.interior?.id === 'string' && slot.interior.id.startsWith('estate:');
    if (!estate) {
      if (slot.pos && !slot.boats?.active) slot.pos = move(slot.pos);
      if (slot.interior?.back) slot.interior.back = move(slot.interior.back);
    }
    if (slot.dungeon?.back) slot.dungeon.back = move(slot.dungeon.back);
    if (slot.deathPending?.at) slot.deathPending.at = move(slot.deathPending.at);
    for (const body of [slot.remains, ...Object.values(slot.surfaceBodies || {})]) {
      if (body && typeof body === 'object') [body.x, body.y] = move([body.x, body.y]);
    }
    slot.regionalLayout = revision;
  }
  return { revision, migrate, street };
})(typeof module === 'undefined' ? PilgrimageTownPlan : require('./pilgrimage_town_plan'),
   typeof module === 'undefined' ? PilgrimageCompetitionGrounds : require('./pilgrimage_competition_grounds'));
if (typeof module !== 'undefined') module.exports = Object.assign(migrateRegionalPosition, { TownPosition });
