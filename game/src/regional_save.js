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
  const revision = 4;
  // Survey 3 footprints are frozen here. Resolve them before testing destination
  // lots because the new provisioner and the former bank overlap.
  const harbourOrigins = [
    [1,967,2102],[2,980,2103],[4,967,2115],[5,1003,2132],[6,992,2131],
    [7,1003,2116],[8,1015,2114],[9,981,2091],[10,967,2089],[12,966,2081],
    [14,1005,2083],[15,1008,2090],[16,966,2133],[17,987,2150],[19,982,2116]
  ];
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
    // Keep the original revision 3 capture areas when testing relocated shop doors.
    const oldTradeLots = [[7,1003,2116,9,6],[8,1015,2114,8,6]];
    const lots=harbourOrigins.map(([id,x,y])=>{
      const b=id===19?{x:966,y:2115,w:5,h:5,doors:[{side:'S',span:1,out:[967,2120]}]}:
        survey.buildings.find(lot=>lot.id===id);
      return {x,y,b,id};
    });
    function harbour(at){
      const [x,y]=at;
      if(x<950||x>1026||y<2077||y>2180||!outsideHome(x,y))return at;
      const safe=point=>outsideHome(...point)?point:at;
      for(const {x:u,y:v,b,id} of lots){
        if(id===5){
          if(x===1017&&y===2137)return safe(b.doors[0].out.slice());
          continue;
        }
        for(const {out,span,side} of b.doors){
          const dx=x-u+b.x-out[0],dy=y-v+b.y-out[1];
          if(dx>=0&&dy>=0&&dx<(side==='S'?span:1)&&dy<(side==='E'?span:1))
            return safe([out[0]+dx,out[1]+dy]);
        }
      }
      // Old occupied parcels take precedence over newly built obstruction.
      const lot=lots.find(({x:u,y:v,b})=>inside(x,y,u,v,b.w,b.h))||
        lots.find(({b})=>inside(x,y,b.x,b.y,b.w,b.h));
      if(lot)return safe(lot.b.doors[0].out.slice());
      const basin=survey.fountain;
      if((x-basin.x)**2+(y-basin.y)**2<=5)return safe([basin.x-3,basin.y]);
      if((x===975&&y===2118)||(x===987&&y===2116)||(x===976&&y===2118)||(x===988&&y===2116))
        return safe([x,y+1]);
      return at;
    }
    // Address an original parcel before checking new obstructions. The forge
    // and builder both free space for another lot. All nine surveyed lots
    // have a clear central south apron, including the formerly closed cove cottage.
    function regionalPoint(at) {
      const [x,y]=at;
      if(!outsideHome(x,y))return at;
      const lots=plan.revisionFour;
      const lot=lots.find(([,a,b,,,w,h])=>inside(x,y,a,b,w,h)) ||
        lots.find(([r,a,b,,,w,h])=>!(r===9&&w===6)&&y===b+h&&x===a+Math.floor(w/2)) ||
        lots.find(([,,,u,v,w,h])=>inside(x,y,u,v,w,h));
      if(!lot)return harbour(at);
      const [,,,u,v,w,h]=lot,exit=[u+Math.floor(w/2),v+h];
      return outsideHome(...exit)?exit:at;
    }
    function move(point) {
      const at = slot.regionalLayout >= 2 ? point : pilgrimagePoint(point);
      if (!Array.isArray(at) || at.length !== 2 || !at.every(Number.isSafeInteger)) return at;
      const [x,y] = at;
      if(slot.regionalLayout>=3)return regionalPoint(at);
      const former = oldTradeLots.find(([,u,v,w,h])=>inside(x,y,u,v,w,h));
      const shop = tradeLots.find(b => former ? b.id===former[0] : inside(x,y,b.x,b.y,b.w,b.h));
      if(shop && outsideHome(x,y))return shop.doors[0].out.slice();
      for(const b of Object.values(plan.workshops)){
        if(!inside(x,y,b.x,b.y,b.w,b.h)||b.grid[(y-b.y)*b.w+x-b.x]==='0')continue;
        if(outsideHome(x,y))return [b.x+3,b.y+b.h];
      }
      return regionalPoint(at);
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
