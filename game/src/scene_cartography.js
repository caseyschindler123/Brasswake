  /* Surface charts and physical navigation live inside Scene, alongside world generation. */
  function chartAxes(){
    const angle=(tallyView?.weight||0)*Math.PI/4;
    const c=Math.cos(angle),s=Math.sin(angle);
    return [c,s,-s,c];
  }
  const chartSteps = [[0, 1], [1, 0], [-1, 0], [0, -1]];
  const chartDry = (m, x, y) => x >= 0 && y >= 0 && x < m.w && y < m.h
    && !m.solid[y * m.w + x] && m.t[y * m.w + x] !== 4;
  const chartOpen = (m, x, y) => chartDry(m, x, y) && !m.occ.has(y * m.w + x);
  // A passing resident can occupy a square for just one animation tick.
  // Route around fixed scenery and staff, and let the player pass moving traffic.
  function chartRouteOpen(m,x,y) {
    if(x<0||x>=m.w||y<0||y>=m.h)return false;
    if(pilgrimageGroundCover(m,x,y))return false;
    const i=y*m.w+x;
    const frozen=m.t[i]===4 && m.hydrology?.ice?.get(i)==='stable' && !m.o[i] && !m.boatObstacles?.has(i);
    if((!frozen&&!chartDry(m,x,y)&&!roadFordOpen(m,x,y)&&!(m.t[i]!==4&&floorFurnitureReservation(m,null,x,y)))||
      m.measuredStairs?.has(y*m.w+x))return false;
    const at=m.occ.get(y*m.w+x);
    return !at || at.kind==='roadsign' || !!(at.wander || at.tx!=null || at.returning || at.chase>0 || at.kind==='adventurer');
  }
  const chartFerryId = (id, side) => 'ferry:' + id + ':' + side;

  function cartographyShops(m) {
    for (let r = 1; r <= 8; r++) {
      const [cx, cy] = TOWN[r], w = 8, h = 7;
      let shop = null;
      if(r===4){
        const id='building-4-351-678', parcel=lakefront.parcels[id];
        shop=worldGrownBuilding(m,...parcel.at,w,h,'cartographer',r,{id});
        if(!shop)throw Error('No dry parcel for the Four Fords Map Room');
        shop.serviceId=parcel.serviceId;
      }
      // The capital has occupied every large parcel. One of its unstaffed workshops
      // becomes the public map room, keeping the original footprint and its doors.
      if (r === 8) shop = m.blds.filter(b => b.r === r && b.name === 'City Workshop' && b.plan.shape === 'rect' && b.w >= w && b.h >= h
        && !m.ents.some(e => buildingContains(b, e.x, e.y, false)))
        .sort((a, b) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(b.x - cx, b.y - cy))[0];
      if (!shop) {
        const lots = [];
        for (let y = cy - 42; y <= cy + 38; y++) for (let x = cx - 42; x <= cx + 38; x++) {
          const entry = (y + h) * m.w + x + (w >> 1);
          if (!m.seen[entry] || !chartOpen(m, x + (w >> 1), y + h)) continue;
          let clear = true;
          for (let yy = y - 1; yy <= y + h && clear; yy++) for (let xx = x - 1; xx <= x + w; xx++) {
            const i = yy * m.w + xx;
            if (m.reg[i] !== r || (m.solid[i] ? !m.o[i] : !m.seen[i]) || m.t[i] > 1 ||
              (m.keep[i] && !Geography.inTown(xx, yy, 4))) { clear = false; break; }
          }
          if (!clear) continue;
          const inTown = Geography.inTown(x, y) === r && Geography.inTown(x + w - 1, y + h - 1) === r;
          const score = Math.abs(x + (w >> 1) - cx) + Math.abs(y + h - cy) + (inTown ? 0 : 16);
          lots.push({ x, y, score });
        }
        lots.sort((a, b) => a.score - b.score);
        // Keep discovery and waypoint IDs from the original Map Room parcels.
        const legacy = r < 8 ? 'service:'+r+':cartographer:'+(cx+11)+':'+(cy-17) : null;
        for (const lot of lots) {
          if (m.props.some(p => p.x >= lot.x - 1 && p.x <= lot.x + w && p.y >= lot.y - 1 && p.y <= lot.y + h)) continue;
          shop = worldGrownBuilding(m, lot.x, lot.y, w, h, 'cartographer', r);
          if (shop) {shop.serviceId=legacy;break;}
        }
      }
      if (!shop) throw new Error('No accessible map shop in ' + host.regionName(r));
      shop.name = host.regionName(r) + ' Map Room';
      shop.cartographer = true;
      // Starting stock varies with local work: nautical charts at the port, instruments in the mountains.
      const equipment = ['rolled_maps', 'desk_compass', 'ink_parchment', 'survey_instruments',
        'lantern', 'celestial_instrument', 'survey_instruments', 'atlas_case'];
      shop.furniture = [
        { p: 'scroll_rack', x: 1.65, y: 2.1 }, { p: 'chart_counter', x: 2.5, y: 4.4 },
        { p: 'map_cabinet', x: shop.w - 1.7, y: 2.1 }, { p: equipment[r - 1], x: 2.5, y: 3.95 },
        { p: 'mapmaker_stool', x: 1.6, y: 5.5 }, { p: 'chart_supply_' + r, x: shop.w - 1.7, y: 3.8 },
      ];
      const px = shop.x, py = shop.y;
      const entity = (kind, dx, dy, fields) => addEnt(m, { kind, r, x: px + dx, y: py + dy, venueId:shop.plan.id, ...fields });
      const ak = AD && AD.chars.extra.registrar;
      entity('cartographer', 4, 3, { ak, name: 'Cartographer', sub: shop.name,
        spr: folkSprite(ak, 'cartographer' + r, { apron: '#455e66' }) });
      entity('regionchart', 4, 1, { name: host.regionName(r) + ' wall chart', sub: 'Read the regional chart', ok: 'wall_chart_' + r });
      if (r === 8) shop.atlasDisplay=entity('atlasdisplay', shop.w - 3, 4,
        { name: 'Grand Atlas of Brasswake', sub: 'Display copy', ok: 'grand_atlas', objectScale: .56, atlasDesk:shop });
      const door = shop.plan.doors.find(d => d.side === 'south') || shop.plan.doors[0];
      const [dx, dy] = [px + door.outside.x, py + door.outside.y];
      venueStreet(m,shop);
      m.keep[dy * m.w + dx] = 1;
      m.spots['cartographer' + r] = [dx, dy];
    }
  }

  function fitMapWallCharts(m) {
    for(const chart of m.ents.filter(e=>e.kind==='regionchart')){
      const b=m.blds.find(o=>o.cartographer&&o.plan.id===chart.venueId);
      if(!b)continue;
      const old=chart.y*m.w+chart.x;
      if(m.occ.get(old)===chart)m.occ.delete(old);
      const within=(x,y)=>Buildings.walkable(b.plan,x-b.x,y-b.y);
      const starts=b.plan.doors.map(d=>[b.x+d.inside.x,b.y+d.inside.y])
        .filter(([x,y])=>within(x,y)&&chartOpen(m,x,y));
      const cells=starts.slice(), seen=new Set(cells.map(([x,y])=>y*m.w+x));
      for(const [x,y] of cells)for(const [dx,dy] of chartSteps){
        const nx=x+dx,ny=y+dy,i=ny*m.w+nx;
        if(seen.has(i)||!within(nx,ny)||!chartOpen(m,nx,ny)||!landmarkStepClear(m,x,y,nx,ny))continue;
        seen.add(i);cells.push([nx,ny]);
      }
      const bays=b.measured?TallyportArchitecture.mapChartBays(b):
        regionalShape(b).bays.filter(s=>!s.front&&!s.court&&!s.door).map(wall=>{
          const inset=([x,y])=>[x-wall.normal[0]*regionalWallThickness,y-wall.normal[1]*regionalWallThickness];
          return {wall,a:inset(wall.b),e:inset(wall.a)};
        });
      let best=null;
      for(const {wall,a,e} of bays){
        const length=Math.hypot(a[0]-e[0],a[1]-e[1]);
        if(length<.85)continue;
        const mid=[(a[0]+e[0])/2,(a[1]+e[1])/2];
        for(const [x,y] of cells){
          const near=Math.hypot(x-b.x+.5-mid[0],y-b.y+.5-mid[1]);
          if(near>1.8||near<.25)continue;
          const score=Math.abs(near-.92)*1.9+Math.hypot(x-chart.x,y-chart.y)*.24-length*.42;
          if(!best||score<best.score)best={wall,a,e,length,x,y,score};
        }
      }
      if(!best){if(chart.solid)m.occ.set(old,chart);continue;}
      const span=Math.min(.46,.72/best.length);
      b.regionChartMount={chart,wall:best.wall,a:regionalMix(best.a,best.e,.5-span),
        e:regionalMix(best.a,best.e,.5+span)};
      chart.mapWallChart=b;
      chart.solid=0;
      regionalMoveOccupant(m,chart,best.x,best.y);
    }
  }

  function mapWallChartProjection(pr,z,mount) {
    const {a,e}=mount,top=z+2.07,bottom=z+.95;
    return [pr(...a,top),pr(...e,top),pr(...e,bottom),pr(...a,bottom)];
  }
  function paintMapWallChart(g,pr,z,mount) {
    const [a,e,,foot]=mapWallChartProjection(pr,z,mount);
    const art=worldPiece(mount.chart.ok);
    if(art)regionalFace(g,art,a,e,foot);
  }
  function rememberMapFixtureTarget(entity,polygon){
    const left=cam.x,top=cam.y;
    entity.rendered={headX:left+polygon.reduce((sum,p)=>sum+p[0],0)/polygon.length,
      topY:top+Math.min(...polygon.map(p=>p[1])),polygon};
  }
  function placeMapWallChartTarget(pr,z,mount){
    rememberMapFixtureTarget(mount.chart,mapWallChartProjection(pr,z,mount));
  }

  // Flood using permanent collision. Roaming actors and respawning wilderness nodes
  // may move before the traveller arrives; actual route steps check live occupancy.
  function chartReachable(m) {
    const {w,h,t,solid,occ,pavedWallSteps,regionalGradeCells}=m;
    const seen=new Uint8Array(w*h),queue=m.roadScratch?.queue||new Int32Array(seen.length);
    // The road builder has already cleared its predecessor buffer. Reuse it
    // for the per-cell collision flags and leave it clean for the next caller.
    const scratch=m.roadScratch?.prev;
    const edges=scratch?new Uint8Array(scratch.buffer,scratch.byteOffset,seen.length):new Uint8Array(seen.length);
    if(scratch)edges.fill(0);
    const fixed=1,grade=2,wallShift=2;
    for(const [i,e] of occ)if(!e.wander&&!["mon","node","corpse","companion"].includes(e.kind))edges[i]|=fixed;
    for(const i of regionalGradeCells||[])edges[i]|=grade;
    for(const [i,walls] of pavedWallSteps||[])edges[i]|=walls<<wallShift;
    let head=0,tail=0;
    for(const r of [1,2,5]){
      const [x,y]=townArrival(r),i=y*w+x;
      if(!seen[i]&&!solid[i]&&t[i]!==4&&!(edges[i]&fixed)){
        seen[i]=1;queue[tail++]=i;
      }
    }
    const offsets=chartSteps.map(([dx,dy])=>dx+dy*w);
    while(head<tail){
      const i=queue[head++],x=i%w,from=edges[i],walls=from>>>wallShift;
      for(let step=0;step<chartSteps.length;step++){
        if(walls&(1<<step))continue;
        const next=i+offsets[step];
        if(next<0||next>=seen.length||step===1&&x===w-1||step===2&&x===0||
          seen[next]||solid[next]||t[next]===4)continue;
        const to=edges[next];
        if(to&fixed)continue;
        if(((from|to)&grade)&&!regionalGradeClear(m,x,Math.floor(i/w),next%w,Math.floor(next/w)))continue;
        seen[next]=1;queue[tail++]=next;
      }
    }
    if(scratch)edges.fill(0);
    return seen;
  }

  // Use permanent reachability for a saved casting step, even if someone is passing through.
  function chartFishingBank(m, x, y, r, reachable) {
    let alternate = null;
    for (const [dx, dy] of fishingShoreOffsets) {
      const a = x + dx, b = y + dy, i = b * m.w + a;
      if (!chartDry(m, a, b) || !reachable[i]) continue;
      if (!BoatRoutes.shoreCastClear(m,a,b,x,y)) continue;
      if (m.reg[i] === r) return [a, b];
      if (!alternate) alternate = [a, b];
    }
    return alternate;
  }
  const shoreCastRange=BoatRoutes.SHORE_CAST_RANGE;
  const shoreCastAxis=Array.from({length:2*shoreCastRange+1},(_,i)=>i-shoreCastRange);
  const fishingShoreOffsets=shoreCastAxis.flatMap(dy=>shoreCastAxis.map(dx=>[dx,dy]))
    .filter(([dx,dy])=>dx*dx+dy*dy<=shoreCastRange**2&&(dx||dy))
    .sort(([x,y],[u,v])=>x*x+y*y-u*u-v*v);

  function fitNamedFishingWaters(m,reachable) {
    const waters=m.ents.filter(e=>e.kind==='fish');
    const searchRadius=180;
    const lakeWaters=waters.filter(e=>e.r===5);
    // A casting search visits many adjacent tiles. Stamp each lake obstruction once.
    const lakeBounds=lakeWaters.length&&{
      left:Math.max(2,Math.round(Math.min(...lakeWaters.map(e=>e.x)))-searchRadius),
      right:Math.min(m.w-3,Math.round(Math.max(...lakeWaters.map(e=>e.x)))+searchRadius),
      top:Math.max(2,Math.round(Math.min(...lakeWaters.map(e=>e.y)))-searchRadius),
      bottom:Math.min(m.h-3,Math.round(Math.max(...lakeWaters.map(e=>e.y)))+searchRadius)
    };
    const lakeObstacles=new Set();
    if(lakeBounds)for(const p of m.props){
      const vessel=/ship|boat/.test(p.kind),radius=vessel?6:1;
      if(!p.solid&&!p.berth&&!vessel&&!/buoy|wetrock/.test(p.kind))continue;
      const left=Math.max(lakeBounds.left,Math.ceil(p.x-radius));
      const right=Math.min(lakeBounds.right,Math.floor(p.x+radius));
      const top=Math.max(lakeBounds.top,Math.ceil(p.y-radius));
      const bottom=Math.min(lakeBounds.bottom,Math.floor(p.y+radius));
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)lakeObstacles.add(y*m.w+x);
    }
    for(const e of waters){
      let stance=null;
      const fixed=WorldAtlas.fishingDestinations.get(e.fid);
      const seed=fixed?.water||(e.fid==='f1-0'?Geography.fromTownSurvey(1,266,954):[e.x,e.y]);
      const usable=(x,y,from=null,view=m)=>{
        const i=y*m.w+x,occupant=m.occ.get(i);
        if(e.r!==5&&m.reg[i]!==e.r||!BoatRoutes.castWater(view,x,y)||occupant&&occupant!==e)return false;
        const surveyed=fixed&&x===fixed.water[0]&&y===fixed.water[1];
        if(e.r===5&&!surveyed&&lakeObstacles.has(i))return false;
        if((x!==e.x||y!==e.y)&&waters.some(other=>other!==e&&Math.hypot(other.x-x,other.y-y)<16))
          return false;
        const published=from||surveyed&&fixed.approach;
        const bank=published&&chartDry(m,...published)&&reachable[published[1]*m.w+published[0]]&&
          BoatRoutes.shoreCastClear(view,...published,x,y)?published:from?null:chartFishingBank(view,x,y,e.r,reachable);
        if(!bank||e.r===5&&m.reg[bank[1]*m.w+bank[0]]!==5)return false;
        stance=bank;
        return true;
      };
      // The final water survey may put the original float in thin wash.
      // Cast farther from the first fitted dry step before moving a station.
      // Prefer its own habitat and body. Keep the pier lesson on its fixed search.
      let at=null;
      if(m.waterBed&&e.castAt&&e.fid!=='f1-pier'){
        // The first fit predates roads, piers and obstacle placement. Recover
        // the previous legal station on the finished map before retargeting.
        const prior=Object.create(m);
        prior.waterBed=null;
        const [ox,oy]=!fixed&&usable(e.x,e.y,e.castAt,prior)?[e.x,e.y]:
          shorelineRing(m,seed,(x,y)=>usable(x,y,null,prior),searchRadius)||[e.x,e.y];
        const origin=stance||e.castAt;
        if(usable(ox,oy,origin))at=[ox,oy];
        else{
          const original=BoatRoutes.waterProfile(m,ox,oy);
          if(original)for(const [dx,dy] of fishingShoreOffsets){
            const x=origin[0]+dx,y=origin[1]+dy;
            if(!usable(x,y,origin))continue;
            const next=BoatRoutes.waterProfile(m,x,y);
            if(next?.bodyId!==original.bodyId||next.reachId!==original.reachId)continue;
            if(next.habitat===original.habitat){at=[x,y];break;}
            at??=[x,y];
          }
          if(!at&&original){
            const kind=Hydrology.sample(m,ox+.5,oy+.5).kind;
            if(WaterDepth.shelter(m,ox,oy,kind)&&usable(ox,oy,origin))at=[ox,oy];
          }
        }
      }
      at??=shorelineRing(m,seed,usable,e.fid==='f1-pier'?6:searchRadius);
      if(!at)throw Error('No reachable offshore casting water for '+e.fid);
      const [x,y]=at;
      const site=m.sites.find(s=>s.id===e.fid);
      if(x!==e.x||y!==e.y){
        sit(m,e,x,y);
        e.fx=x;e.fy=y;
        site.x=x;site.y=y;
      }
      site.castAt=stance;
      e.castAt=stance;
      e.pool={x:x+.5,y:y+.5};
      m.keep[stance[1]*m.w+stance[0]]=1;
      if(e.fid==='f1-pier'){
        m.spots.pierfish=at;
        m.spots.piercast=stance;
      }
    }
  }

  function cartographySetup(m, reachable) {
    m.seen = worldReach(m);
    const destinations = [], named = new Map();
    const accessible = (x, y) => chartOpen(m, x, y) && !!reachable[y * m.w + x];
    function nearest(x, y, radius, predicate) {
      for (let d = 0; d <= radius; d++) for (let dy = -d; dy <= d; dy++) {
        const dx = d - Math.abs(dy);
        for (const xx of dx ? [x - dx, x + dx] : [x]) if (predicate(xx, y + dy)) return [xx, y + dy];
      }
      return null;
    }
    function destination(id, r, kind, name, site, at, published = true) {
      if (!at) return;
      const dest = { id, r, kind, name, site, at, x: at[0], y: at[1] };
      named.set(id, dest);
      if (published) destinations.push(dest);
      return dest;
    }
    function approach(e) {
      const eligible = chartSteps.map(([dx, dy]) => [e.x + dx, e.y + dy])
        .filter(([x, y]) => accessible(x, y));
      return eligible.find(([x, y]) => m.reg[y * m.w + x] === e.r) || eligible[0];
    }
    for (let r = 1; r <= 8; r++) {
      const arrival = townArrival(r);
      const town=destination('town'+r,r,'town',host.regionName(r),r===4?lakefront.map:arrival,nearest(...arrival,5,accessible));
      if(r===4&&town)[town.x,town.y]=town.site;
      const shop = m.spots['cartographer' + r];
      destination('shop' + r, r, 'poi', host.regionName(r) + ' Map Room', shop, nearest(...shop, 2, accessible));
      const civic = m.venues && Array.from(m.venues.values()).find(v => v.r === r && v.type === 'civic');
      if (civic) {
        const b = civic.building, d = b.measured?b.plan.doors[0]:b.plan.doors.find(door => door.side === 'south') || b.plan.doors[0];
        const entry = [b.x + d.outside.x, b.y + d.outside.y];
        destination('civic' + r, r, 'poi', b.name, [b.x + (b.w >> 1), b.y + (b.h >> 1)], nearest(...entry, 3, accessible));
      }
    }
    if (m.livingWaters) {
      // These are surveyed dry approaches, not promises of a live patch. Keep
      // existing station IDs, travel rights and stock independent of the guide.
      const banks=[[945,2121],[1622,2688],[1330,1941],[1105,1640],
        [384,1329],[1552,1132],[1565,474],[834,737]];
      banks.forEach(([bx,by],index)=>{
        const r=index+1;
        const at=nearest(bx,by,5,(x,y)=>{
          if(!accessible(x,y)||!chartDry(m,x,y))return false;
          return fishingShoreOffsets.some(([dx,dy])=>{
            const target={x:x+dx,y:y+dy};
            const water=BoatRoutes.fishableWater(m,{x,y},target);
            return water?.patchReachable&&FishingCatalog.eligible({
              site:water,profile:water,skill:0,tackle:'plain',access:'shore',time:.5
            }).some(row=>!row.denominator);
          });
        });
        if(!at)return;
        const bank=destination('bank:'+r,r,'waterside',host.regionName(r)+' fishing bank',at,at);
        bank.bankGuide=true;
      });
    }
    for (const e of m.ents) {
      const site = [e.x, e.y], r = e.r;
      if (e.kind === 'stairs') {
        const at=e.entrance.approach;
        if(!accessible(...at))throw Error('Unreachable public dungeon approach '+e.entrance.site.id+' at '+at.join(','));
        const entrance = destination('stairs' + r, r, e.kind, e.name, site, at);
        if (entrance && HuntCharts.enabled(r)) entrance.danger = HuntCharts.floorInfo(r, 0)?.caption;
      }
      if (e.kind === 'poi' && ['tower', 'shrine', 'well', 'graves'].includes(e.pk)
        && ['view', 'heal', 'tale'].includes((host.place(e.pk) || [])[3]))
        destination(e.pid, r, e.kind, e.name, site, approach(e));
      if (e.kind === 'fish') {
        const number = Number(e.fid.split('-')[1]);
        const name = Number.isInteger(number) ? host.regionName(r) + ' fishing water ' + (number + 1) : e.name;
        destination(e.fid, r, e.kind, name, site, e.castAt);
      }
      if (e.kind === 'ferry') {
        const route = m.ferries.find(f => f.id === e.route), other = route[e.side === 'from' ? 'to' : 'from'];
        destination(chartFerryId(e.route, e.side), r, 'ferry', 'Ferry to ' + host.regionName(other.r), site, approach(e));
      }
    }
    for (let r = 1; r <= 8; r++) for (const hunt of HuntCharts.camps(r)) {
      const arrival = townArrival(r);
      const fixed=WorldAtlas.huntDestinations.get('hunt:'+r+':'+hunt.tpl);
      const isSurveyed=t=>t.x===fixed?.center[0]&&t.y===fixed?.center[1];
      const territories = m.terr.filter(t => t.r === r && t.tpl === hunt.tpl && t.name && !t.lair)
        .sort((a,b) => Number(isSurveyed(b))-Number(isSurveyed(a)) || Math.hypot(a.x-arrival[0], a.y-arrival[1]) - Math.hypot(b.x-arrival[0], b.y-arrival[1]));
      for (const t of territories) {
        const [x,y] = [t.x,t.y], distance = Math.hypot(x-arrival[0],y-arrival[1]) || 1;
        const standOff = t.rad + 3;
        const edge = [Math.round(x+(arrival[0]-x)*standOff/distance), Math.round(y+(arrival[1]-y)*standOff/distance)];
        const usable=(xx,yy)=>Math.hypot(xx-x,yy-y)>=standOff&&accessible(xx,yy)&&m.reg[yy*m.w+xx]===r;
        const published=isSurveyed(t)&&(t.starterGulls?accessible(...fixed.approach):usable(...fixed.approach));
        const at=published?fixed.approach:nearest(...edge,8,usable);
        const camp = destination('hunt:'+r+':'+t.tpl, r, 'hunt', isSurveyed(t)?fixed.name:t.name, [x,y], at);
        if (camp) {
          camp.hunt = { ...hunt, quarry:host.monName({tpl:t.tpl}), agg:!!t.agg, capacity:t.n, radius:t.rad };
          m.keep[at[1]*m.w+at[0]]=1;
          break;
        }
      }
    }
    for(const camp of m.camps){
      const territories=m.terr.filter(t=>t.camp===camp.id);
      const species=[...new Set(territories.map(t=>t.species).filter(id=>id&&Dungeons.species[id]))];
      const templates=[...new Map(territories.filter(t=>!t.species&&t.tpl).map(t=>{
        const inst={tpl:t.tpl,lk:t.lk,lair:t.lair,c:t.c,lead:t.lead,elite:!!t.lead};
        return [[t.lk||t.tpl,!!t.lead].join(':'),{inst,name:t.lk?host.lairName(t.lk):host.monName(inst)}];
      })).values()];
      if(!species.length&&!templates.length)continue;
      const site=destination('hunt:'+camp.r+':'+camp.id,camp.r,'hunt',camp.name,[camp.x,camp.y],camp.entry);
      if(!site)continue;
      site.hunt={campId:camp.id,species,templates,agg:true,role:'Mixed hunting ground',
        reason:'Start at the edge and draw one creature into open ground.'};
      m.keep[camp.entry[1]*m.w+camp.entry[0]]=1;
    }
    const roads = (x, y) => accessible(x, y) && [2, 3, 6].includes(m.t[y * m.w + x]) &&
      !m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    for(const b of m.blds){
      if(b.blackwake)continue;
      const type=b.regionalTrade?(b.regionalDesign.trade==='Map seller'?'cartographer':'shop'):ServicePlaces.typeFor(b),door=b.measured?b.plan.doors[0]:b.plan&&b.plan.doors.find(d=>d.side==='south')||b.plan&&b.plan.doors[0];
      if(!type||!door||b.home)continue;
      const at=nearest(b.x+door.outside.x,b.y+door.outside.y,4,accessible);
      const name=type==='architect'?'Architect’s office':b.name||ServicePlaces.types[type].name;
      const label=type==='bank'&&name.endsWith('Counting House')?'Bank · '+name:name;
      const p=destination(b.serviceId||'service:'+b.r+':'+type+':'+b.x+':'+b.y,b.r,'service',label,[b.x+door.x,b.y+door.y],at);
      if(p){
        p.type=b.tradeTypes?.[0]||(type==='shop'?'civic':type);
        p.types=b.tradeTypes;p.roles=b.tradeNames;
        Object.defineProperties(p,{building:{value:b},door:{value:door}});
      }
    }
    for(const {type,e,team,grand} of m.tradeStalls){
      const at=e.tradeCustomer||nearest(e.x,e.y,5,accessible);
      const p=destination('stalls:'+e.r+':'+(grand?'grand':type),e.r,'tradeStall',
        grand?'Grand Market':ServicePlaces.types[type].name,[e.x,e.y],at);
      if(p){p.type=type;p.roles=team.map(s=>s.name);}
    }
    const ferryLinks = m.ferries.map(ferry => ({ id: ferry.id,
      from: named.get(chartFerryId(ferry.id, 'from')).at, to: named.get(chartFerryId(ferry.id, 'to')).at }));
    m.cartography = { destinations, named, ferryLinks, navigator: Navigation.create(m.w, m.h,
      (x,y)=>chartRouteOpen(m,x,y),
      (x,y,nx,ny)=>landmarkStepClear(m,x,y,nx,ny)&&!buildingFloorHit(m,null,x,y,nx,ny,Movement.radius)) };
    const signs = [];
    const streetFixtures=m.ents.filter(e=>!e.venueId&&(e.tradeRole||e.kind==='board'));
    // A ramp is often ordinary road material on dry ground. Check every
    // surveyed step, including the first and last level surfaces.
    const decks=new Set(m.raisedBridges.flatMap(bridge=>bridge.steps.map(([i])=>i)));
    const taken=new Set([...m.props,...m.ents].map(e=>e.y*m.w+e.x));
    const standingRoom=(x,y)=>{
      const i=y*m.w+x;
      if(taken.has(i)||signs.some(s=>Math.hypot(s.x-x,s.y-y)<2)||m.shopCustomers.has(i)||m.doorApproaches.has(i)||m.stairApproaches.has(i)||
         decks.has(i)||m.bridgeWater.has(i)||m.regionalWaterUnder?.has(i))return false;
      return !streetFixtures.some(e=>{
        const dx=x-e.x,dy=y-e.y;
        return Math.abs(dx-dy)<2.1&&Math.abs(dx+dy)<3.1;
      });
    };
    function sign(r, x, y, ids, radius, name, predicate = roads) {
      const clear=(u,v)=>predicate(u,v)&&standingRoom(u,v);
      // A direction post belongs at the edge of its road. Keep an open
      // plaza usable if there is no verge near the actual junction.
      const at=nearest(x,y,Math.min(6,radius),(u,v)=>clear(u,v)&&
          chartSteps.some(([dx,dy])=>![2,3,6].includes(m.t[(v+dy)*m.w+u+dx])))||
        nearest(x,y,radius,clear);
      const targets = ids.filter(id => named.has(id));
      if (!at || !targets.length) return;
      const nearby = signs.find(sign => Math.abs(sign.x-at[0])+Math.abs(sign.y-at[1]) <= 5 &&
        (sign.name === name || sign.name === 'Road junction' || name === 'Road junction'));
      if (nearby) {
        nearby.destinations = [...new Set([...nearby.destinations,...targets])];
        return;
      }
      taken.add(at[1]*m.w+at[0]);
      signs.push(addEnt(m, { kind:'roadsign',r,x:at[0],y:at[1],name,sub:'Read directions',
        ok:'road_sign',solid:0,destinations:targets }));
      m.keep[at[1] * m.w + at[0]] = 1;
      return signs.at(-1);
    }
    // The freight entrance is around the far side of the harbour. Point out the
    // cartway from South Market Lane so new arrivals needn't retrace both quays.
    const freight=destinations.find(d=>d.r===1&&d.types?.includes('carpenter'));
    if(freight){
      const marker=sign(1,978,2125,[freight.id],6,'Carpenter and tools');
      if(marker){
        marker.tradeGuide='carpenter';
        m.walkSigns.set('carpenter',[marker.x,marker.y]);
      }
    }
    // The old architect pitches can now lie inside a relocated shop.
    // Use a nearby open street and keep the same office identity.
    for(const b of m.blds)if(b.architectFrom)
      sign(b.r,...b.architectFrom,[b.serviceId],12,'Architect directions');
    for (let r = 1; r <= 8; r++) {
      const [x,y] = townArrival(r);
      const gates = new Map();
      for (const [next, offset] of Object.entries(townPlans[r].gates || {})) {
        const key = offset.join(',');
        if (!gates.has(key)) gates.set(key,{at:townPoint(r,offset), destinations:[]});
        gates.get(key).destinations.push('town'+next);
      }
      const berths = destinations.filter(d => d.r === r && d.kind === 'ferry');
      sign(r,x,y,['shop'+r,...berths.map(d=>d.id),...Array.from(gates.values()).flatMap(g=>g.destinations)],12,'Town signpost');
      for (const gate of gates.values()) sign(r,...gate.at,gate.destinations,6,'Road signpost');
      for (const berth of berths) {
        sign(r, berth.x, berth.y,  ['town' + r, berth.id], 20, 'Ferry signpost',
          (xx, yy) => roads(xx, yy) && Math.abs(xx - berth.x) + Math.abs(yy - berth.y) >= 6);
      }
    }
    for (const [a, b] of Geography.roadLinks) {
      const x = Math.round((TOWN[a][0] + TOWN[b][0]) / 2), y = Math.round((TOWN[a][1] + TOWN[b][1]) / 2);
      sign(Geography.region(x, y), x, y, ['town' + a, 'town' + b], 85, 'Road junction',
        (xx, yy) => m.t[yy * m.w + xx] === 2 && roads(xx, yy)
          && chartSteps.filter(([dx, dy]) => [-1, 0, 1].some(s => {
            const xp = xx + dx * 4 + dy * s, yp = yy + dy * 4 + dx * s;
            return m.t[yp * m.w + xp] === 2 && chartDry(m, xp, yp);
          })).length >= 3);
    }
    const districts = m.districts.filter(d => d.r === 8);
    for (let i = 0; i < districts.length; i++) {
      const { box, name } = districts[i], x = Math.floor((box[0] + box[2]) / 2), y = Math.floor((box[1] + box[3]) / 2);
      const at = nearest(x, y, 40, (xx, yy) => xx >= box[0] && xx <= box[2] && yy >= box[1] && yy <= box[3] && roads(xx, yy));
      destination('district' + i, 8, 'district', name, at, at, false);
    }
    const districtIds = districts.map((_, i) => 'district' + i);
    for (const id of districtIds) {
      const d = named.get(id);
      if (d) sign(8, d.x, d.y, districtIds.filter(other => other !== id), 8, d.name + ' signpost');
    }
  }

  function cartographyCatalogue() {
    if(!world?.cartography)return [];
    const marks=blackwakeMarks();
    return marks.length?world.cartography.destinations.concat(marks):world.cartography.destinations;
  }

  function cartographyPilgrimage(m) {
    const { destinations, named } = m.cartography;
    for (const pitch of m.pilgrimageGrounds.values()) {
      const { region: r, mode, board: site, gate: at } = pitch;
      const [x, y] = site;
      const id = `pilgrimage:${mode}:${r}`;
      const name = host.regionName(r) + (mode === 'official' ? ' stadium' : ' practice ring');
      const dest = { id, r, kind: 'poi', name, site, at, x, y };
      destinations.push(dest);
      named.set(id, dest);
      if (mode === 'official') named.set('boss' + r, dest);
      const sign = m.ents.find(e => e.kind === 'roadsign' && e.r === r && e.name === 'Town signpost');
      if (sign && !sign.destinations.includes(id)) sign.destinations.push(id);
    }
  }

  function chartPlan(dest, start, ferries) {
    const chart = world.cartography, path = chart.navigator.route(start, dest.at, ferries);
    if (!path) return null;
    const berth = path.boarding && chart.named.get(chartFerryId(path.boarding.route, path.boarding.side));
    return { ...path, target: dest, nextName: berth ? berth.name : dest.name };
  }
  function cartographyRoute(destId, position, discovery, {landOnly=false} = {}) {
    if (!world || !world.cartography || (!position && (map !== world || !P))) return null;
    if(typeof destId==='string'&&destId.startsWith('blackwake')&&!host.blackwakeKnown?.())return null;
    const chart = world.cartography, recorded = chart.named.get(destId)||blackwakeMark(destId);
    const dest = recorded?.kind === 'hunt' && !chartRouteOpen(world,...recorded.at)
      ? chartDiscovery(recorded,recorded.at) : recorded || (discovery?.kind==='personalboat' ? discovery.approach&&chartDiscovery(discovery,discovery.approach) : chartDiscovery(discovery));
    if (!dest) return null;
    const plan = chartPlan(dest, position || [P.x, P.y], landOnly?[]:chart.ferryLinks);
    return plan && recorded && recorded !== dest ? {...plan, adjusted:true} : plan;
  }

  function chartDiscovery(site,approach) {
    if (!site) return null;
    const home = world.blds.find(b => b.home && 'owned-' + b.home.id === site.id);
    if(!blackwakePlaceVisible(home?.x??site.x,home?.y??site.y))return null;
    const door = home?.plan?.doors[0];
    const [x, y] = home ? [home.x + (door?.outside.x ?? (home.w >> 1)), home.y + (door?.outside.y ?? home.h)] : approach || [site.x,site.y];
    // Prefer the entrance or a nearby walkable approach to the recorded place.
    for (let distance = 0; distance <= 8; distance++) for (let dy = -distance; dy <= distance; dy++) {
      const dx = distance - Math.abs(dy);
      for (const xx of dx ? [x-dx,x+dx] : [x]) {
        if (chartRouteOpen(world,xx,y+dy) && world.seen[(y+dy)*world.w+xx] &&
          (site.kind !== 'hunt' || world.reg[(y+dy)*world.w+xx] === site.r))
          return {...site, at:[xx,y+dy]};
      }
    }
    return null;
  }
  const roadNames = ['South','East','West','North'];
  let roadDirections = null;

  function cartographySign(e) {
    if (!world || !e || e.kind !== 'roadsign' || !world.ents.includes(e)) return [];
    if (e.roadArms) return e.roadArms;
    const chart = world.cartography, out = [];
    const road = (x,y) => chartRouteOpen(world,x,y) && [2,3,6].includes(world.t[y*world.w+x]);
    const onRoad = Navigation.create(15,15,(x,y)=>road(e.x+x-7,e.y+y-7));
    for (const id of e.destinations) {
      const dest = chart.named.get(id);
      const route = dest && chartPlan(dest,[e.x,e.y],chart.ferryLinks);
      if (!route?.path.length || !route.distance) continue;
      // Compare the route several tiles past the foot of the sign, where
      // separate branches are visible. Snap to the closest reachable road.
      const look = route.path[Math.min(6,route.path.length-1)];
      const candidates = [];
      for (let y=1;y<14;y++) for (let x=1;x<14;x++) {
        const offset = [x-7,y-7], distance = Math.hypot(...offset);
        if (distance < 2.8 || distance > 6.2 || !road(e.x+offset[0],e.y+offset[1])) continue;
        const score = Math.hypot(e.x+offset[0]-look[0],e.y+offset[1]-look[1]);
        candidates.push({x,y,score});
      }
      candidates.sort((a,b)=>a.score-b.score);
      let branch;
      for (const {x,y} of candidates) {
        branch=onRoad.route([7,7],[x,y],[],75);
        if (branch?.distance>=3) break;
      }
      const path = branch?.distance>=3
        ? branch.path.map(([x,y])=>[e.x+x-7,e.y+y-7])
        : route.path.slice(0,7).filter(([x,y])=>road(x,y));
      const point = path[Math.min(4,path.length-1)];
      if (!point || (point[0]===e.x && point[1]===e.y)) continue;
      const dx = point[0]-e.x, dy = point[1]-e.y;
      const direction = Math.abs(dx)>Math.abs(dy) ? dx>0?1:2 : dy>0?0:3;
      const arrowAt = Math.min(path.length-1,4), arrow = path[arrowAt];
      const previous = path[Math.max(0,arrowAt-1)];
      out.push({id,name:dest.name,direction:roadNames[direction],heading:direction,
        distance:route.distance,arrow,angle:Math.atan2(arrow[1]-previous[1],arrow[0]-previous[0])});
    }
    if (out.length) e.roadArms = out;
    return out;
  }

  const roadPostAxes=[[0,1],[1,0],[-1,0],[0,-1]];
  const roadPostHeight=[1.89,2.49,2.19,1.58];
  function roadPostVariant(region,directions) {
    const wood=architecturePiece(region,'post_inner');
    if(!wood)return null;
    const atlasKey='solid-road-post:'+region+':'+directions.join('');
    if(ACUT[atlasKey])return ACUT[atlasKey];
    const canvas=mk(168,156),g=canvas.getContext('2d');
    canvas.hr=1;g.scale(K,K);
    const pr=(x,y,z)=>[28+T*(x-y),48+T*(x+y)*.5-TALLY_METRE*z];
    regionalBox(g,pr,architecturePiece(region,'foundation'),-.18,-.18,.36,.36,0,.15,'#847561');
    regionalBox(g,pr,wood,-.070,-.070,.14,.14,.12,2.76,'#745333');
    regionalBox(g,pr,wood,-.095,-.095,.19,.19,2.67,2.78,'#896742');
    for(const heading of directions.slice().sort((a,b)=>roadPostHeight[a]-roadPostHeight[b])){
      const [dx,dy]=roadPostAxes[heading],z=roadPostHeight[heading],far=1.21;
      const poly=[[.012,-.13],[far-.34,-.13],[far-.34,-.247],[far,0],
        [far-.34,.247],[far-.34,.13],[.012,.13]];
      const p=(u,v,side)=>pr(dx*u-dy*side,dy*u+dx*side,z+v);
      const side=dx-dy>0?.07:-.07,face=poly.map(([u,v])=>p(u,v,side));
      const back=poly.map(([u,v])=>p(u,v,-side));
      for(let i=0;i<face.length;i++){
        const j=(i+1)%face.length;
        harbourFill(g,[back[i],back[j],face[j],face[i]],i>1&&i<5?'#a28150':'#68482c');
      }
      g.save();g.beginPath();regionalPath(g,face);g.clip();
      regionalFace(g,wood,p(0,.247,side),p(far,.247,side),p(0,-.247,side),'#957248',heading===0||heading===2?.16:.06);
      harbourLine(g,[p(.13,.077,side),p(far-.34,.08,side),p(far-.07,.004,side)],'#dcba7b',.55);
      harbourLine(g,[p(.10,-.09,side),p(far-.38,-.09,side),p(far-.05,-.01,side)],'#3b2b1b',.55);
      for(const u of [.15,.25]){
        const [x,y]=p(u,0,side);
        g.fillStyle='#3b2f26';g.fillRect(x-.58,y-.6,1.12,1.19);
        g.fillStyle='#c0a67a';g.fillRect(x-.54,y-.59,.48,.42);
      }
      g.restore();
    }
    return ACUT[atlasKey]={c:canvas,ax:28,ay:48};
  }
  function roadSignArt(e,projected=false) {
    const cache=projected?'projectedSignArt':'signArt';
    if (e[cache]) return e[cache];
    if (map !== world || !world?.cartography) return null;
    const directions = [...new Set(cartographySign(e).map(arm=>arm.heading))].sort();
    if (!directions.length) return null;
    if(projected){
      const variant=roadPostVariant(e.r,directions);
      if(variant)e[cache]=variant;
      return variant;
    }
    const image = img('cartography/boards.webp');
    if (!image.ok) return null;
    const key = 'board-sign:'+directions.join('');
    if (ACUT[key]) return (e[cache]=ACUT[key]);
    const post = worldProp('road_sign');
    if (!post?.c) return null;
    const c = mk(126,112), g = c.getContext('2d');
    c.hr = 1;
    // Extract the foot of the existing painted post, excluding its generic board.
    g.drawImage(post.c,post.c.width*.42,post.c.height*.50,post.c.width*.18,post.c.height*.48,57,31,13,78);
    for (const [index,direction] of directions.entries()) {
      const x = direction===1 ? 59 : direction===2 ? 5 : 32;
      const cell = [3,1,0,2][direction];
      g.drawImage(image.im,cell*96,0,96,72,x,5+index*16,61,38);
    }
    return (e[cache]=ACUT[key]={c,ax:21,ay:36});
  }

  function showRoadDirections(arms) {
    roadDirections = {map,arms,until:performance.now()+10000};
  }

  function drawRoadDirections(g,scale,left,top) {
    if (!roadDirections || roadDirections.map!==map || performance.now()>=roadDirections.until) {
      roadDirections = null;
      return;
    }
    const groups = new Map();
    for (const arm of roadDirections.arms) {
      const key = arm.arrow.join(',');
      if (!groups.has(key)) groups.set(key,{...arm,names:[]});
      groups.get(key).names.push(arm.name);
    }
    g.save();
    g.globalAlpha = Math.min(1,(roadDirections.until-performance.now())/1000);
    g.font = `700 ${13*dpr}px Alegreya Sans, sans-serif`;
    g.textAlign = 'center';
    for (const {arrow,angle,names} of groups.values()) {
      const [x,y]=sceneGroundPoint(arrow[0]+.5,arrow[1]+.5).map(v=>v*scale);
      g.save();
      g.translate(x,y);
      const [dx,dy]=projectHeading(Math.cos(angle),Math.sin(angle));
      g.rotate(Math.atan2(dy,dx));
      g.scale(dpr,dpr);
      g.beginPath();
      g.moveTo(-15,-4); g.lineTo(3,-4); g.lineTo(3,-10); g.lineTo(16,0);
      g.lineTo(3,10); g.lineTo(3,4); g.lineTo(-15,4); g.closePath();
      g.lineWidth=2; g.strokeStyle='#271a11'; g.fillStyle='#ffe6a3';
      g.fill(); g.stroke();
      g.restore();
      g.strokeStyle='#271a11'; g.fillStyle='#fff0cd'; g.lineWidth=3*dpr;
      for (const [row,name] of names.entries()) {
        fieldCaptions.draw(g,name,x,y-(13+14*row)*dpr);
      }
    }
    g.restore();
  }

  function cartographyGuide(destId, position, discovery) {
    if (!destId || map !== world || !P || !world.cartography) return null;
    if(typeof destId==='string'&&destId.startsWith('blackwake')&&!host.blackwakeKnown?.())return null;
    if(piloting())return ['personalboat','sailingsite'].includes(discovery?.kind)?pilotGuide(discovery):null;
    const chart = world.cartography, start = position || [P.x, P.y], key = start[1] * world.w + start[0];
    let cache = chart.guide;
    let cursor = cache && cache.id === destId && cache.indices.get(key);
    if (!Number.isInteger(cursor) || (cache.route.path[cursor + 1] && !chartRouteOpen(world, ...cache.route.path[cursor + 1]))) {
      // A temporarily sealed passage must not start a full-world search each frame.
      if (cache && cache.id === destId && cache.failedAt === key && Date.now() < cache.retryAt) return null;
      const route = cartographyRoute(destId, start, discovery), indices = new Map();
      cache = chart.guide = { id: destId, route, indices };
      if (!route) { cache.failedAt = key; cache.retryAt = Date.now() + 3000; return null; }
      route.path.forEach(([x, y], i) => indices.set(y * world.w + x, i));
      cursor = 0;
    }
    const route = cache.route, remaining = route.path.length - cursor - 1;
    // Keep route validation for arrival and access. The player chooses the way there.
    const at=route.target.at,[x,y]=position||[P.fx,P.fy];
    return {at,name:route.target.name,distance:Math.ceil(Math.hypot(at[0]-x,at[1]-y)),
      target:route.target,arrived:remaining===0&&!route.boarding};
  }

  function taskDestination(t, direct = false) {
    if(!map || !world || !P || !t || t.kind==='menu')return null;
    if(direct && t.kind==='point'){
      const space=map.ship?'ship':map.dungeonFloor?'dungeon':map.estateRoom?'estate':'world';
      return t.space===space && (space!=='dungeon' || t.region===map.r && t.floor===map.f) ? t.at : null;
    }
    const point=e=>e?(direct?[e.fx ?? e.x,e.fy ?? e.y]:[e.x,e.y]):null;
    const find=predicate=>{
      let best=null,distance=Infinity;
      const {all,allowed}=sceneRoster();
      for(const e of all){
        if(e.dead||e.dying!=null||direct&&e.hidden||allowed&&!allowed(e)||!predicate(e))continue;
        const d=direct?Math.hypot((e.fx??e.x)-P.fx,(e.fy??e.y)-P.fy):Math.hypot(e.x-P.x,e.y-P.y);
        if(d<distance){distance=d;best=e;}
      }
      return best;
    };
    if(map.ship)return t.kind==='ship'?(t.id==='gangplank'?Prologue.gangplank:point(find(e=>e.shipPerson===t.id))):null;
    if(map.estateRoom && !direct)return point(find(e=>e.kind==='estateinterior'&&e.action==='leave'));
    if(map.dungeonFloor){
      const here=map.f;
      const next=t.region===map.r && Number.isInteger(t.floor)?t.floor:-1;
      if(direct && next!==here)return null;
      const entity=next!==here?find(e=>(e.kind==='dtravel'||e.kind==='exit')&&
        (e.to===here+Math.sign(next-here)||here===0&&next<0&&e.kind==='exit')):
        find(e=>t.kind==='seal'?e.lieutenant:t.kind==='keeper'?e.deepBoss:t.kind==='storyKeeper'?e.storyKeeper:e.kind===t.kind);
      if(!entity || entity.hidden)return null;
      if(direct)return point(entity);
      if(Math.hypot(entity.x-P.x,entity.y-P.y)<4 && Number.isFinite(interactionDistance(entity)))return point(entity);
      const path=dungeonGuidePath(map,{entity},true);
      return path?.[1] || (path?.length?point(entity):null);
    }
    if(map!==world && !map.estateRoom)return null;
    const gallery=t.kind==='gallery'?world.venues.get('casino-8'):null;
    if(gallery && P.venueFloor===gallery)return point(find(e=>e.kind==='capitalpoker'&&!e.table));
    if(P.venueFloor && !direct)return P.venueFloor.landing;
    const from=world.landmarkCells?.get(P.y*world.w+P.x);
    const inside=from?.plan?.doors?.length && buildingContainsPlayer(from)?from:null;
    function doorway(b,entering){
      const door=b.measured?b.plan.doors[0]:b.plan.doors.find(d=>d.side==='south')||b.plan.doors[0];
      const x=b.x+door.outside.x,y=b.y+door.outside.y;
      return entering && Math.hypot(P.fx-x,P.fy-y)<1.4?[b.x+door.inside.x,b.y+door.inside.y]:[x,y];
    }
    if(gallery){
      if(direct){
        const room=venueRoom(gallery);
        return point(room.ents.find(e=>e.kind==='capitalpoker'&&!e.table));
      }
      if(inside && inside!==gallery.building)return doorway(inside,false);
      return inside===gallery.building?gallery.street:doorway(gallery.building,true);
    }
    if(t.kind==='stairs'||Number.isInteger(t.floor)){
      const entry=world.surfaceEntrances.get(t.region);
      if(!direct&&inside)return doorway(inside,false);
      return direct?point(entry):entry?.entrance.approach;
    }
    if(t.kind==='pilgrimageBoard'||t.kind==='boss'){
      if(!direct&&inside)return doorway(inside,false);
      const pitch=pilgrimageGround(t.region,t.mode==='practice'?'practice':'official');
      return pitch?(direct?pitch.board:pitch.gate).slice():null;
    }
    if(t.kind==='spot')return !direct && inside?doorway(inside,false):world.spots[t.id];
    const matches=e=>{
      if(t.region && e.r!==t.region && e!==GUIDE)return false;
      if(t.kind==='sighting')return e.kind==='farmwild' && e.species===t.species;
      if(t.kind==='inspection')return host.taskInspection(e)===t.id;
      if(t.kind==='resource')return e.kind==='mon' && [t.id,'game'].includes(CreatureLoot.profile(e));
      if(t.kind==='creature')return t.species==='b102' && FirstDay.gull?FirstDay.gull(e):
        e.kind==='mon' && CreatureLoot.identity(e)===t.species && !e.inst?.elite;
      if(t.kind==='venue')return e.kind===t.id;
      if(t.kind==='npc' && t.role)return t.role==='tamsin'?e===GUIDE||e.lessonRole==='tamsin'&&!host.lessonActorHidden?.(e):
        e.lessonRole===t.role||e.kind===t.role||e.tradeRole===t.role;
      if(t.kind==='lessonBench')return e.lessonBench;
      return e.kind===t.kind && (t.i==null||e.i===t.i) && (!t.tpl||e.inst?.tpl===t.tpl) &&
        (!t.pid||e.pid===t.pid) && (!t.hid||e.hid===t.hid) && (!t.farmKey||e.farmKey===t.farmKey);
    };
    // Guide the first hunt to the three visible quay birds before searching the wider region.
    const quay=t.starterGulls&&find(e=>e.terr?.starterGulls&&matches(e));
    const actor=map.estateRoom ? null : quay||find(matches);
    if (direct && map.estateRoom) {
      const local = find(e=>e.kind!=='estateinterior' && matches(e));
      if(local) return {local:point(local)};
    }
    if(direct){
      if(actor) return actor.castAt || point(actor);
      const origin=map.estateRoom?.home || P;
      let closest=null, distance=Infinity;
      for(const e of world.ents){
        if(e.hidden||e.dead||e.dying!=null||!matches(e))continue;
        const next=Math.hypot((e.fx??e.x)-(origin.fx??origin.x),(e.fy??e.y)-(origin.fy??origin.y));
        if(next<distance){closest=e;distance=next;}
      }
      return closest?.castAt || point(closest) || (t.role==='odalys'?world.spots['dojo'+t.region]:t.kind==='sighting'?t.pos:null);
    }
    const dojoTarget=['master','odalys','bracket','rnote','dojo','dummy'].includes(t.role||t.id||t.kind);
    const building=actor?.venueId?world.blds.find(b=>b.plan?.id===actor.venueId):
      dojoTarget?world.blds.find(b=>b.r===t.region && b.slot==='dojo'):null;
    if(inside && inside!==building && (!actor||!buildingContains(inside,actor.x,actor.y)))return doorway(inside,false);
    if(building?.plan?.doors?.length && !buildingContainsPlayer(building))return doorway(building,true);
    if(!actor && dojoTarget)return world.spots['dojo'+t.region];
    return actor?.castAt || point(actor) || (t.kind==='sighting'?t.pos:null);
  }

  function taskHeading(target,marker=false) {
    const destination = taskDestination(target, true);
    const to = destination?.local || destination;
    if (!to) return null;
    const estate = !destination.local && target.kind!=='point' && map.estateRoom?.home;
    // Only a detached estate uses a different coordinate system.
    const from = estate ? [estate.x,estate.y] : [P.fx,P.fy];
    const heading=Navigation.bearing(from,to,projectHeading);
    return heading && marker ? {heading,to:estate?null:to} : heading;
  }

  const dungeonChart = () => map?.dungeonFloor ? map : null;
  function dungeonGuidePath(floor,site,forTask) {
    const e=site.entity;
    const {w,h,discovered} = floor, start = [P.x,P.y], x = e?.x ?? site.x, y = e?.y ?? site.y;
    const open = (xx,yy) => (forTask || !!discovered[yy*w+xx]) && !playerBlocked(xx,yy,true);
    const key = [P.x,P.y,x,y].join(':');
    const cacheKey=forTask?'taskRoute':'chartRoute',navigatorKey=forTask?'taskNavigator':'chartNavigator';
    let cache = floor[cacheKey];
    const now = performance.now();
    if (!cache || cache.key !== key || cache.until < now) {
      const clearLocalStep = (x,y,nx,ny) => playerMovementClear(x,y,nx,ny) &&
        (!floor.layout.diagonal || DungeonDiagonal.sameFloorStep(floor.layout.flights,[x,y],[nx,ny]));
      floor[navigatorKey] ||= Navigation.create(w,h,open,clearLocalStep);
      const faces = e ? InteractionRules.faces(e) || [[x,y]] : [];
      const goals = e?.flight ? [e.flight.landing.map(Math.round)] : e ? faces.flatMap(([xx,yy])=>chartSteps.map(([dx,dy])=>[xx+dx,yy+dy])) : [[x,y]];
      let path = null;
      for (const goal of goals) {
        const route = floor[navigatorKey].route(start,goal);
        if (route && (!path || route.path.length < path.length)) path = route.path;
      }
      cache = floor[cacheKey] = {key, until:now+500, path};
    }
    return cache.path;
  }
  function dungeonChartGuide() {
    const floor = dungeonChart(), site = floor?.chartWaypoint, e = site?.entity;
    if (!site || !P) return null;
    if (e && (e.hidden || e.dead || !floor.ents.includes(e))) {
      floor.chartWaypoint = floor.chartRoute = null;
      return null;
    }
    const path=dungeonGuidePath(floor,site,false);
    if (!path) return {id:site.id,name:site.name,waiting:true};
    if (path.length === 1) { floor.chartWaypoint = floor.chartRoute = null; return null; }
    const at=e?[e.fx??e.x,e.fy??e.y]:[site.x,site.y];
    return {id:site.id,name:site.name,at,distance:Math.ceil(Math.hypot(at[0]-P.fx,at[1]-P.fy))};
  }

  function cartographyDrawGuide(o) {
    if(host.manualTaskGuide?.())return;
    const floor = dungeonChart();
    if (locked || !P || (!floor && (map !== world || !host.waypoint))) return;
    const step = floor ? dungeonChartGuide() : host.dojoGuide?.() || host.waypoint();
    if(!step || step.arrived)return;
    const heading=Navigation.bearing([P.fx,P.fy],step.at,projectHeading);
    const angle=heading && Math.atan2(heading[1],heading[0]);
    const width=Math.min((step.tutorial?220:264)*dpr,ov.width-(step.tutorial?96:24)*dpr);
    const left=step.tutorial?Math.max(84*dpr,(ov.width-width)/2):(ov.width-width)/2;
    const needle=left+15*dpr;
    // Narrow play puts the action bar at the bottom. Keep the guide below the map and floor label.
    const narrow=ov.width<560*dpr || ov.width<ov.height;
    // First landfall keeps its compass above both action-bar layouts and to
    // the right of the map. Other waypoints retain their established placement.
    const y=step.tutorial?(narrow?54:23)*dpr:narrow?Math.min(128*dpr,ov.height*.45):ov.height-111*dpr;
    o.save();
    o.resetTransform();
    o.fillStyle=step.tutorial?'rgba(36,27,15,.94)':'rgba(12,36,42,.92)';o.fillRect(left,y-13*dpr,width,26*dpr);
    if(step.tutorial){o.strokeStyle='#ad8450';o.lineWidth=dpr;o.strokeRect(left,y-13*dpr,width,26*dpr);}
    o.font=`600 ${12*dpr}px 'Alegreya Sans',sans-serif`;o.textAlign='center';
    const label=step.waiting?step.name:step.distance?step.name+' · '+step.distance+' tiles':step.name;
    o.fillStyle=step.tutorial?'#fbe7ab':'#d1eff3';o.fillText(label,left+(width+22*dpr)/2,y+4*dpr,width-35*dpr);
    o.translate(needle,y);o.scale(dpr,dpr);
    o.lineWidth=2;o.strokeStyle=step.tutorial?'#392719':'#173942';o.fillStyle=step.tutorial?'#f5cc68':'#a5e5f4';o.beginPath();
    if(step.waiting || angle==null)o.arc(0,0,3,0,Math.PI*2);
    else{
      o.rotate(angle);
      o.moveTo(8,0);o.lineTo(-6,-5.5);o.lineTo(-3,0);o.lineTo(-6,5.5);o.closePath();
    }
    o.stroke();o.fill();o.restore();
  }

  function cartographyBounds(r) {
    if (!world || !world.cartography) return null;
    const chart = world.cartography;
    if (!chart.bounds) {
      chart.bounds = Array.from({ length: 9 }, () => [world.w, world.h, -1, -1]);
      for (let y = 0; y < world.h; y++) for (let x = 0; x < world.w; x++) {
        const i = y * world.w + x, privateCell=blackwakeChartCell(world,x,y,i);
        const box = chart.bounds[privateCell?.region??world.reg[i]];
        if (!(privateCell?.bio??world.b[i]) || !box) continue;
        box[0] = Math.min(x, box[0]); box[1] = Math.min(y, box[1]);
        box[2] = Math.max(x, box[2]); box[3] = Math.max(y, box[3]);
      }
      for (const b of chart.bounds) {
        b[0] = Math.max(0, b[0] - 8); b[1] = Math.max(0, b[1] - 8);
        // Right and bottom are exclusive, matching drawImage source rectangles.
        b[2] = Math.min(world.w, b[2] + 9); b[3] = Math.min(world.h, b[3] + 9);
      }
    }
    return r >= 1 && r <= 8 ? chart.bounds[r].slice() : [0, 0, world.w, world.h];
  }

  // A dirty rectangle can start inside a run or span two source bands.
  function chartPixels(source,image,left,top,rows){
    const bytes=image.data,right=left+image.width;
    let p=0;
    for(let y=top;y<top+rows;y++){
      const band=source.bands[Math.floor(y/chartBandHeight)];
      let x=0,index=source.offsets[y];
      while(x<right){
        const run=band[index++],end=x+(run>>>24)+1;
        const stop=Math.min(end,right);
        for(let u=Math.max(x,left);u<stop;u++){
          bytes[p++]=(run>>>16)&255;
          bytes[p++]=(run>>>8)&255;
          bytes[p++]=run&255;
          bytes[p++]=255;
        }
        x=end;
      }
    }
  }

  // Only the unmasked Scene.mini() API and hosts without cartography need
  // a full source canvas. The chart reader below draws directly from runs.
  function worldMiniImage(){
    if(!world||world.mini)return world&&world.mini;
    const canvas=mk(world.w,world.h),g=canvas.getContext('2d');
    const image=g.createImageData(world.w,Math.min(chartBandHeight,world.h));
    for(let y=0;y<world.h;y+=image.height){
      chartPixels(world.chartSource,image,0,y,Math.min(image.height,world.h-y));
      g.putImageData(image,0,y);
    }
    return world.mini=canvas;
  }

  function cartographyMap(mask, maps, previewRegion = 0, revision) {
    if (!world?.chartSource || !world.cartography) return null;
    const chart = world.cartography, w = world.w, h = world.h;
    let rights = 0;
    for (let r = 1; r <= 8; r++) if (maps && maps[r] === true) rights |= 1 << r;
    let cache = previewRegion ? chart.preview : chart.mapCache;
    const ice = world.hydrology?.ice, privateKnown=!!host.blackwakeKnown?.();
    if (cache && cache.privateKnown===privateKnown&&cache.ice === ice && cache.region === previewRegion && (previewRegion ||
      (revision !== undefined && cache.revision === revision && cache.mask === mask && cache.rights === rights))) return cache.canvas;
    if(!cache){
      const canvas=mk(w,h);
      cache={canvas,ctx:canvas.getContext('2d')};
      if(previewRegion)chart.preview=cache;else chart.mapCache=cache;
    }
    const size=Cartography.cellSize,cols=Math.ceil(w/size);
    const groups=Math.ceil(cols*Math.ceil(h/size)/6);
    const full=cache.privateKnown!==privateKnown||cache.region!==previewRegion||cache.mask!==mask||cache.rights!==rights||!cache.previous;
    let left=w,top=h,right=0,bottom=0;
    if(full||previewRegion){
      left=top=0;right=w;bottom=h;
      if(!previewRegion)cache.previous=mask?.slice()||new Uint8Array(groups);
    }else{
      for(let group=0;group<groups;group++){
        const bits=mask?.[group]||0,changed=cache.previous[group]^bits;
        if(!changed)continue;
        cache.previous[group]=bits;
        for(let bit=0;bit<6;bit++){
          if(!(changed&(1<<bit)))continue;
          const cell=group*6+bit,x=cell%cols*size,y=Math.floor(cell/cols)*size;
          if(y>=h)break;
          left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+size);bottom=Math.max(bottom,y+size);
        }
      }
      right=Math.min(right,w);bottom=Math.min(bottom,h);
    }
    if (!full && cache.ice !== ice) {
      for (const [before,after] of [[cache.ice,ice],[ice,cache.ice]]) {
        if (!before) continue;
        for (const [i, status] of before) {
          if (status === after?.get(i)) continue;
          const x=i%w, y=Math.floor(i/w);
          left=Math.min(left,x); top=Math.min(top,y); right=Math.max(right,x+1); bottom=Math.max(bottom,y+1);
        }
      }
    }
    cache.ice=ice;
    const privateColours={0:[143,142,108],3:[162,138,103],6:[111,79,54],9:[112,112,104]};
    // Reuse a single strip. A short final strip must not overwrite the
    // unchanged pixels below the dirty rectangle.
    const image=right>left&&bottom>top&&cache.ctx.createImageData(right-left,Math.min(chartBandHeight,bottom-top));
    if(image)for(let y0=top;y0<bottom;y0+=image.height){
      const rows=Math.min(image.height,bottom-y0),bytes=image.data;
      // Without a survey, a strip with no explored cells is opaque black.
      // Include partially covered rows and groups at both edges.
      if(!previewRegion&&!rights){
        const limit=Math.ceil(Math.ceil((y0+rows)/size)*cols/6);
        let group=Math.floor(Math.floor(y0/size)*cols/6);
        while(group<limit&&!mask?.[group])group++;
        if(group===limit){
          cache.ctx.fillStyle='#000';
          cache.ctx.fillRect(left,y0,right-left,rows);
          continue;
        }
      }
      chartPixels(world.chartSource,image,left,y0,rows);
      let p=0;
      for(let y=y0;y<y0+rows;y++){
        const cellRow=Math.floor(y/size)*cols;
        for(let x=left;x<right;x++,p+=4){
          const i=y*w+x,privateTile=blackwakeChartCell(world,x,y,i);
          const r=privateKnown?world.reg[i]:privateTile?.region??world.reg[i],cell=cellRow+Math.floor(x/size);
          if(privateKnown&&privateTile){
            const rgb=privateColours[world.t[i]];
            if(rgb){bytes[p]=rgb[0];bytes[p+1]=rgb[1];bytes[p+2]=rgb[2];}
          }
          if (ice?.size && world.t[i]===4) {
            const status=ice.get(i);
            if (status) {
              const hole=status==='hole';
              bytes[p]=hole?34:195; bytes[p+1]=hole?69:224; bytes[p+2]=hole?88:233;
            }
          }
          if(!previewRegion&&((mask?.[Math.floor(cell/6)]||0)&(1<<(cell%6))))continue;
          if(previewRegion?r!==previewRegion:!(rights&(1<<r))){
            bytes[p]=bytes[p+1]=bytes[p+2]=0;bytes[p+3]=255;
            continue;
          }
          const luma=.30*bytes[p]+.59*bytes[p+1]+.11*bytes[p+2];
          bytes[p]=bytes[p]*.25+luma*.3+14;
          bytes[p+1]=bytes[p+1]*.25+luma*.3+16;
          bytes[p+2]=bytes[p+2]*.25+luma*.3+18;
        }
      }
      cache.ctx.putImageData(image,left,y0,0,0,image.width,rows);
    }
    Object.assign(cache, { mask, rights, revision, region: previewRegion, privateKnown });
    return cache.canvas;
  }

  // Local charts are drawn in world-tile coordinates. Only the visible town
  // or a small padded neighbourhood of the walker gets a high-resolution image.
  const chartInks={meadow:'#abc88d',lush:'#99bc7e',dry:'#bbc183',marsh:'#95b4a0',
    field:'#b6ac80',forest:'#79986b',rock:'#a8a99a',desert:'#e2c78e',beach:'#e2cfaa',
    black_sand:'#928879',tidal:'#bfbe98',shingle:'#b8b4a3',snow:'#dce1d5',frozen:'#cbd7d5',
    volcanic:'#ab8873',cave:'#909095'};
  function localChartTerrain(m, bounds, scale, prior) {
    const [left, top, right, bottom] = bounds, w = right-left, h = bottom-top;
    const image = prior||mk(w*scale,h*scale), g = image.getContext('2d');
    const wash = mk(w,h), ground = wash.getContext('2d');
    const northTone=[],northClimate={};
    const chartStone=[168,169,154],chartWoods=[121,152,107],chartGrass=[171,200,141];
    const privateKnown=!!host.blackwakeKnown?.();
    const privateCell=i=>!privateKnown&&m.blackwake?.original.get(i);
    const chartTile=i=>privateCell(i)?.tile??m.t[i];
    const colour = (i,t,x,y) => {
      const cell=privateCell(i);
      const bio=cell?.bio??m.b[i];
      if (t===4 && m.hydrology?.ice?.has(i))
        return m.hydrology.ice.get(i)==='hole'?'#224558':'#c3e0e9';
      if (t===4) return bio===5?'#ac7057':!cell&&m.shoreField?.[i]>64?'#91b7af':'#6d9da5';
      if(t===2||t===3||t===6)return '#c6c9a9';
      // Never expose a hidden settlement through its replacement terrain.
      if(cell)return t===9?chartInks.rock:t===5?chartInks.beach:cell.woods?chartInks.forest:chartInks.meadow;
      const name=chartGround(m,i),woods=name==='forest';
      if(m.north&&NorthernBiomes.natural(m,i)){
        const base=t===9?chartStone:woods?chartWoods:chartGrass;
        const tone=NorthernBiomes.tone(northTone,base,m.north.at(x,y,northClimate),woods,t===9);
        return 'rgb('+Math.round(tone[0])+','+Math.round(tone[1])+','+Math.round(tone[2])+')';
      }
      return chartInks[name]||chartInks.meadow;
    };
    for (let y=top;y<bottom;y++) for (let x=left;x<right;x++) {
      const i=y*m.w+x;
      ground.fillStyle=colour(i,chartTile(i),x,y); ground.fillRect(x-left,y-top,1,1);
    }
    if(prior)g.clearRect(0,0,image.width,image.height);
    g.save();
    g.scale(scale,scale); g.translate(-left,-top);
    g.drawImage(wash,left,top,w,h);
    const paths = new Map();
    const path = key => {
      if (!paths.has(key)) paths.set(key,new Path2D());
      return paths.get(key);
    };
    const line=(p,x,y,xx,yy)=>{p.moveTo(x,y);p.lineTo(xx,yy);};
    for (let y=top;y<bottom;y++) for (let x=left;x<right;x++) {
      const i=y*m.w+x,t=chartTile(i);
      // Trace the waterline midway between the surveyed cell centres. Quays
      // and timber landings have straight retaining edges drawn separately.
      if(x+1<m.w&&y+1<m.h) {
        const corners=[t,chartTile(i+1),chartTile(i+m.w+1),chartTile(i+m.w)];
        if(corners.includes(4)&&corners.some(k=>k!==4)&&corners.every(k=>k<2||k===4||k===5||k===9)) {
          const mid=[[x+1,y+.5],[x+1.5,y+1],[x+1,y+1.5],[x+.5,y+1]],cross=[];
          for(let k=0;k<4;k++)if((corners[k]===4)!==(corners[(k+1)%4]===4))cross.push(mid[k]);
          for(let k=0;k<cross.length;k+=2)line(path('coast'),...cross[k],...cross[k+1]);
        }
      }
      if (t===2||t===3||t===6) {
        path(t).rect(x,y,1,1);
        const perimeter=path('edge'+t);
        if (!x||chartTile(i-1)!==t) line(perimeter,x,y,x,y+1);
        if (!y||chartTile(i-m.w)!==t) line(perimeter,x,y,x+1,y);
        if (x+1===m.w||chartTile(i+1)!==t) line(perimeter,x+1,y,x+1,y+1);
        if (y+1===m.h||chartTile(i+m.w)!==t) line(perimeter,x,y+1,x+1,y+1);
        if(t===6) line(path('planks'),x,y+.5,x+1,y+.5);
      } else if(t===4 && x%4===(y%2)*2 && y%3===0) {
        const waves=path('waves');waves.moveTo(x+.12,y+.55);waves.quadraticCurveTo(x+.48,y+.72,x+.85,y+.48);
      } else if(t===9 && (x+y)%3===0) {
        const hill=path('hills');hill.moveTo(x-.3,y+.9);hill.lineTo(x+.45,y-.15);hill.lineTo(x+1.15,y+.9);
      } else if(t<2 && x%2===y%2 && (privateCell(i)?.woods??(chartGround(m,i)==='forest'))) {
        const trees=path('trees');trees.moveTo(x+.1,y+.68);trees.lineTo(x+.45,y+.08);trees.lineTo(x+.8,y+.68);
      }
    }
    for (const [key,fill,edge] of [[2,'#e6d6ae','#ae9e79'],[3,'#d7cebc','#aba08b'],[6,'#bd9a70','#735a44']]) {
      if(!paths.has(key)) continue;
      g.fillStyle=fill;g.fill(paths.get(key));g.strokeStyle=edge;g.lineWidth=.15;g.stroke(paths.get('edge'+key));
    }
    for (const [key,ink] of [['planks','#9c7a59'],['waves','#b6cebf'],['trees','#758b70'],['hills','#808575']]) {
      if(!paths.has(key)) continue;
      g.strokeStyle=ink;g.lineWidth=.14;g.stroke(paths.get(key));
    }
    if(paths.has('coast')) {
      g.lineCap='round';g.strokeStyle='#d7d6b3';g.lineWidth=.40;g.stroke(paths.get('coast'));
      g.strokeStyle='#657e78';g.lineWidth=.12;g.stroke(paths.get('coast'));
    }
    for(const b of m.blds) {
      if(b.blackwake&&!privateKnown)continue;
      if(b.x+b.w<=left||b.x>=right||b.y+b.h<=top||b.y>=bottom)continue;
      g.save();g.translate(b.x,b.y);
      const roof=new Path2D(),edge=new Path2D();
      if(b.foundation) {
        const points=b.foundation.points;roof.moveTo(...points[0]);
        for(const pt of points.slice(1)) roof.lineTo(...pt);
        roof.closePath();edge.addPath(roof);
      } else if(b.plan) {
        for(let y=0;y<b.h;y++) for(let x=0;x<b.w;x++) if(b.plan.roof[y*b.w+x]) roof.rect(x,y,1,1);
        for(const e of b.plan.roofEdges) line(edge,e.x0,e.y0,e.x1,e.y1);
      } else {roof.rect(0,0,b.w,b.h);edge.rect(0,0,b.w,b.h);}
      g.fillStyle=b.slot==='bank'?'#8f9287':b.slot==='dojo'?'#987452':b.slot==='civic'?'#8d8674':'#ad795d';g.fill(roof);
      g.save();g.clip(roof);
      const ridge=b.h*.48;
      g.fillStyle='rgba(255,235,192,.27)';g.fillRect(0,0,b.w,ridge);
      const hatch=new Path2D(),seams=new Path2D();
      if(b.slot==='dojo') {
        const rx=b.w*.39,ry=b.h*.37;
        for(const tier of [1,.68,.34]) {
          seams.moveTo(b.w/2+rx*tier,b.h/2);
          seams.ellipse(b.w/2,b.h/2,rx*tier,ry*tier,0,0,2*Math.PI);
          seams.closePath();
        }
      } else {
        const hip=Math.min(b.w*.32,b.h*.4);
        line(seams,hip,ridge,b.w-hip,ridge);
        for(const xx of [0,b.w]) {
          const end=xx?b.w-hip:hip;
          line(seams,xx,0,end,ridge);line(seams,xx,b.h,end,ridge);
        }
        for(let y=.48;y<b.h;y+=.54)line(hatch,0,y,b.w,y);
      }
      g.strokeStyle='rgba(78,49,38,.23)';g.lineWidth=.08;g.stroke(hatch);
      g.strokeStyle='rgba(255,237,186,.68)';g.lineWidth=.23;g.stroke(seams);
      g.strokeStyle='#775d48';g.lineWidth=.11;g.stroke(seams);
      g.restore();
      g.lineWidth=.26;g.lineJoin='round';g.strokeStyle='#654737';g.stroke(edge);
      for(const door of b.plan?.doors||[]) {
        const x=door.x+.5+door.facing.x*.45,y=door.y+.5+door.facing.y*.45;
        g.beginPath();g.arc(x,y,.37,0,2*Math.PI);g.fillStyle='#fff0b2';g.fill();
      }
      g.restore();
    }
    g.restore();
    return image;
  }

  function localChart(bounds, scale, mask, maps, revision, kind) {
    const chart=world.cartography, [left,top,right,bottom]=bounds;
    const lastBuilding=world.blds.at(-1);
    const privateKnown=!!host.blackwakeKnown?.();
    let cache=chart[kind];
    if(!cache||cache.privateKnown!==privateKnown||cache.ice!==world.hydrology?.ice||cache.scale!==scale||cache.lastBuilding!==lastBuilding||cache.buildingCount!==world.blds.length||bounds.some((v,i)=>v!==cache.bounds[i])) {
      // The HUD copies its private pair synchronously. An open town chart
      // has a separate lifetime. Discard a partial repaint on any exception.
      const reusable=c=>{
        if(c.width!==(right-left)*scale||c.height!==(bottom-top)*scale)return false;
        const ctx=c.getContext('2d');
        return ctx&&!ctx.isContextLost?.();
      };
      const pair=kind==='miniDetail'&&cache&&reusable(cache.terrain)&&reusable(cache.image)?cache:null;
      if(pair)chart[kind]=null;
      const terrain=localChartTerrain(world,bounds,scale,pair?.terrain);
      const image=pair?.image||mk(terrain.width,terrain.height);
      if(pair)image.getContext('2d').clearRect(0,0,image.width,image.height);
      cache={bounds,scale,privateKnown,ice:world.hydrology?.ice,lastBuilding,buildingCount:world.blds.length,terrain,image};
    }
    let rights=0;
    for(let r=1;r<=8;r++) if(maps[r])rights|=1<<r;
    if(cache.mask===mask&&cache.revision===revision&&cache.rights===rights)return cache.image;
    const g=cache.image.getContext('2d');
    g.drawImage(cache.terrain,0,0);
    const fog=new Path2D(),survey=new Path2D();
    for(let y=top;y<bottom;y++) {
      let start=left,last=0;
      for(let x=left;x<=right;x++) {
        const cell=y*world.w+x, oldTile=privateKnown?null:world.blackwake?.original.get(cell);
        const region=oldTile?.region??world.reg[cell];
        const shade=x===right||Cartography.exploredAt(mask,x,y)?0:(rights & (1<<region))?1:2;
        if(shade===last)continue;
        if(last)(last===2?fog:survey).rect(start-left,y-top,x-start,1);
        start=x;last=shade;
      }
    }
    g.save();g.scale(scale,scale);g.fillStyle='rgba(48,54,58,.50)';g.fill(survey);
    g.fillStyle='#000';g.fill(fog);g.restore();
    Object.assign(cache,{mask,revision,rights,url:null});
    chart[kind]=cache;
    return cache.image;
  }

  function townChart(bounds, mask, maps, revision) {
    const scale=Math.max(1,Math.min(14,Math.floor(1440/Math.max(bounds[2]-bounds[0],bounds[3]-bounds[1]))));
    const image=localChart(bounds,scale,mask,maps,revision,'townDetail');
    return world.cartography.townDetail.url ||= image.toDataURL();
  }

  function cartographyInsideHome(home) {
    if (!home || !world || map !== world || !P) return false;
    const house = world.blds.find(b => b.home && b.home.id === home.id && b.atlasFloor);
    return !!(house && house.atlasFloor.includes(P.y * world.w + P.x));
  }
  function cartographyAtlas(home) {
    if (!world || !world.cartography) return null;
    const m = world, chart = m.cartography;
    const house = home && m.blds.find(b => b.home && b.home.id === home.id);
    if (home && !house) return null;
    if (house && chart.atlasHouse === house && m.ents.includes(chart.atlas)) return chart.atlas;
    const old = chart.atlasHouse;
    if (old) {
      if (m.blds.includes(old)) {
        for (const i of old.atlasFloor) m.solid[i] = 1;
        old.enter = 0; old.room = null; old.ra = null; old.atlasFloor = null;
      }
      const entity = chart.atlas;
      if (m.occ.get(entity.y * m.w + entity.x) === entity) m.occ.delete(entity.y * m.w + entity.x);
      m.ents = m.ents.filter(e => e !== entity);
      chart.atlasHouse = chart.atlas = null;
    }
    chart.guide = null;
    if (!house) return null;
    const { x, y, w, h, r } = house, door = w >> 1;
    house.enter = 1; house.fa = 1; house.ra = null;
    house.room = { fl: 'floor', door, wall: [], fur: [] };
    house.atlasFloor = [];
    // Painted homes range from a 2×2 tower to a 6×4 manor. The back row holds
    // the table; even the smallest house retains a dry tile inside to stand on.
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) {
      if (dx !== door && (dx === 0 || dx === w - 1 || dy === h - 1)) continue;
      const i = (y + dy) * m.w + x + dx;
      m.solid[i] = 0; m.seen[i] = 1; house.atlasFloor.push(i);
    }
    const atlas = CartographyArt.at.grand_atlas, nativeWidth = atlas.r[2] / K;
    const entity = addEnt(m, { kind: 'homeatlas', x: x + door, y, r, hid: home.id,
      ax: w % 2 ? 0 : -.5, objectScale: Math.min(.88, (w - .5) * T / nativeWidth),
      name: 'Grand Atlas of Brasswake', sub: 'Read the atlas', ok: 'grand_atlas' });
    chart.atlasHouse = house; chart.atlas = entity;
    return entity;
  }
