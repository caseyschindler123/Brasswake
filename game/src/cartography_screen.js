/* Cartography screens, save bridge and interaction sessions. Scene provides the live world. */
const CartographyScreen = (() => {
  const C = Cartography, regions = [1, 2, 3, 4, 5, 6, 7, 8];
  const labels = { town:'Town', stairs:'Dungeon entrance', poi:'Landmark', fish:'Fishing water', ferry:'Ferry quay',
    home:'Homestead', lair:'Lair', hunt:'Wilderness hunt', service:'Business', errand:'Errand', roam:'Local resident', room:'Chamber',
    dtravel:'Stairs or passage', dcache:'Cache', chest:'Chest', ltable:'Travel note', keeper:'Keeper',
    dlever:'Lever', dsecret:'Hidden passage', lieutenant:'Seal bearer' };
  const siteType = site => ({personalboat:site.charter?'Chartered skiff':'Owned skiff',boatdock:'Boat seller',sailingsite:'Sailing destination'}[site.kind]) || site.danger || ServicePlaces.types[site.type]?.name || labels[site.kind] || 'Place';
  const money = n => n.toLocaleString('en-US') + ' gold';

  function create(adapter) {
    const { state, account, scene, region, esc, sheet, save, toast, render, world, blocked, close, homes, houseSize } = adapter;
    let active, activeAccount, mask = C.createMask(), revision = 0, dirty = false, saveTimer = null;
    let selected = 0, worldView = false, townView = false, serial = 0, session = null;
    let rasterRevision = -1;
    const rasters = new Map();
    const name = r => region(r).name;
    const boatSites = () => scene.ownedBoatSites?.() || [];
    const publicCatalogue = (boats = boatSites()) => [...scene.cartographyCatalogue(), ...boats].filter(C.isPublicDestination);
    function catalogue() {
      const boats = boatSites();
      return [...publicCatalogue(boats), ...boats.filter(C.isPersonalBoatDestination)];
    }
    const destination = id => catalogue().find(site => site.id === id);
    const publicDestination = id => publicCatalogue().find(site => site.id === id);
    const knownDestination = (id, cart) => {
      if(id?.startsWith('field:')&&state().fieldWaypoint?.id===id)return state().fieldWaypoint;
      const site = destination(id);
      if (site && visible(site, cart)) return site;
      return recordedLandmarks(catalogue()).find(p => p.id === id);
    };
    const surface = () => !!scene.pos() && !scene.inDungeon() && !scene.inHall() && !(scene.inInterior && scene.inInterior());
    const mapOpen = () => !adapter.activeMap || adapter.activeMap();
    const sheetOpen = () => !adapter.sheetOpen || adapter.sheetOpen();

    function current() {
      const s = state(), a = account();
      if (s === active && a === activeAccount) return s && s.cartography;
      active = s; activeAccount = a; session = null; selected = 0; worldView = false; townView=false;
      revision++;
      dirty = false;
      if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
      if (!s) { mask = C.createMask(); return null; }
      const legacy = s.cartography == null;
      s.cartography = C.normalize(s.cartography);
      mask = C.decode(s.cartography.explored);
      if (legacy) for (const r of regions) if (s.been && s.been[r]) reveal(Geography.towns[r]);
      reveal(s.dungeon ? s.dungeon.back : s.pos);
      return s.cartography;
    }

    function reveal(at) {
      if (!Array.isArray(at) || !C.reveal(mask, at[0], at[1])) return false;
      revision++;
      dirty = true;
      return true;
    }

    function moved(x, y) {
      if (!current()) return false;
      const changed = reveal([x, y]);
      if (dirty && saveTimer === null) {
        const expected = active, expectedAccount = activeAccount;
        saveTimer = setTimeout(() => {
          saveTimer = null;
          if (state() === expected && account() === expectedAccount && dirty) save();
        }, 1500);
      }
      return changed;
    }

    function snapshot() {
      const cart = current();
      if (cart && dirty) { cart.explored = C.encode(mask); dirty = false; }
      if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
      return cart;
    }

    function visual() {
      const cart = current();
      return { mask, maps: cart ? cart.maps : {}, revision };
    }

    function installedHome() {
      const atlas = account() && account().atlas;
      return atlas && atlas.owned === true && atlas.homeId && (homes() || []).find(h => h.id === atlas.homeId);
    }
    function atlasCustody() {
      return account()?.atlas?.owned===true?{home:installedHome()||null}:null;
    }

    function ownedRegions() {
      const cart=current();
      return regions.filter(r=>C.ownsMap(cart,r));
    }

    function selectOwnedRegion(r) {
      if(!C.ownsMap(current(),r))return false;
      selected=r;
      worldView=townView=false;
      return true;
    }

    function updateAtlas() {
      const h = installedHome();
      if (!h) { scene.cartographyAtlas(null); return; }
      const [w, height] = houseSize(h);
      scene.cartographyAtlas({ ...h, w, h: height });
    }

    function restore() {
      current();
      session = null;
      updateAtlas();
    }

    function guide() {
      const cart = current();
      if (!cart || !cart.waypoint || !surface() || adapter.guidancePaused()) return null;
      const site = destination(cart.waypoint.id) || knownDestination(cart.waypoint.id, cart);
      if (!site) return null;
      const leg = scene.cartographyGuide(site.id, undefined, site);
      if (leg && leg.arrived) {
        cart.waypoint = null;
        save();
        toast('Reached ' + site.name + '.');
        return null;
      }
      if(leg)return leg.adjusted ? {...leg, name:leg.name+' · alternate approach'} : leg;
      return {id:site.id,name:site.name,waiting:true};
    }

    function visible(site, cart, preview = 0) {
      if(site.kind==='personalboat'||site.kind==='boatdock')return !preview||site.r===preview;
      if(site.kind==='service')return !!(state().services&&state().services[site.id])&&(!preview||site.r===preview);
      if (preview) return site.r === preview;
      if (['hunt','sailingsite'].includes(site.kind) && cart.waypoint?.id === site.id) return true;
      const s = state();
      return (site.kind==='stairs'&&!!s.knownEntrances?.[site.r]) || C.ownsMap(cart, site.r) || C.exploredAt(mask, site.x, site.y) ||
        (site.kind === 'poi' && !!(s.poi && s.poi[site.id] || s.known && s.known[site.r])) ||
        (site.kind === 'fish' && !!(s.fishd && s.fishd[site.id] || s.known && s.known[site.r]));
    }

    function recordedLandmarks(publicSites) {
      const s = state(), publicIds = new Set(publicSites.map(p => p.id));
      const saved = scene.sites().filter(p => !publicIds.has(p.id) && (
        p.kind === 'poi' && s.poi && s.poi[p.id] || p.kind === 'lair' && s.lairs && s.lairs[p.id] ||
        p.kind === 'home' && s.known && s.known[p.r]));
      const targets = Object.values(s.er && s.er.a || {}).map(job => {
        const id = job.type === 'deliver' ? job.to : job.type === 'find' && !job.found ? job.at : job.id;
        const site = scene.sites().find(p => p.id === id);
        return site ? { ...site, kind: 'errand' } : null;
      }).filter(Boolean);
      const owned = (homes() || []).map(h => ({ id: 'owned-' + h.id, r: h.r, x: h.x, y: h.y, kind: 'home', name: h.name }));
      return Array.from(new Map(saved.concat(owned, targets).map(p => [p.id, p])).values());
    }

    function raster(bounds, preview, cart) {
      if (rasterRevision !== revision) { rasters.clear(); rasterRevision = revision; }
      const key = `${preview}:${bounds.join(',')}`;
      if (rasters.has(key)) return rasters.get(key);
      const source = scene.cartographyMap(mask, cart.maps, preview, revision);
      if (!source) return '';
      const [x, y, x1, y1] = bounds;
      let image = source;
      if (x || y || x1 !== C.width || y1 !== C.height) {
        const sx = source.width / C.width, sy = source.height / C.height;
        image = document.createElement('canvas');
        image.width = Math.ceil((x1 - x) * sx);
        image.height = Math.ceil((y1 - y) * sy);
        image.getContext('2d').drawImage(source, x * sx, y * sy, (x1 - x) * sx, (y1 - y) * sy, 0, 0, image.width, image.height);
      }
      const url = image.toDataURL();
      rasters.set(key, url);
      return url;
    }

    function chartImage(r, cart, sites, { preview = 0, mode = 'map', ticket = 0, town = false } = {}) {
      const center=r&&Geography.towns[r],reach=r===8?85:r===4?72:42;
      const bounds = town&&center?[Math.max(0,center[0]-reach),Math.max(0,center[1]-reach),Math.min(C.width,center[0]+reach),Math.min(C.height,center[1]+reach)]:r&&scene.cartographyBounds(r)||[0,0,C.width,C.height];
      if(town&&center)for(const p of sites)if(p.r===r&&p.kind==='service'&&['casino','stable'].includes(p.type)){bounds[0]=Math.max(0,Math.min(bounds[0],p.x-7));bounds[1]=Math.max(0,Math.min(bounds[1],p.y-7));bounds[2]=Math.min(C.width,Math.max(bounds[2],p.x+8));bounds[3]=Math.min(C.height,Math.max(bounds[3],p.y+8));}
      const [x, y, x1, y1] = bounds;
      const url = town&&scene.pos()?scene.townChart(bounds,mask,cart.maps,revision):raster(bounds, preview, cart);
      const axes=mode==='map'&&scene.chartAxes?scene.chartAxes():[1,0,0,1];
      const [a,b,c,d]=axes;
      const {w,h,left,top,width,height,point:plot}=C.projection(bounds,axes);
      const at=(px,py,inset=0)=>{
        const [sx,sy]=plot(px+.5,py+.5);
        const inside=n=>Math.max(inset,Math.min(100-inset,n));
        return `left:${inside(100*sx/width)}%;top:${inside(100*sy/height)}%`;
      };
      const within = (px, py) => px >= x && px < x1 && py >= y && py < y1;
      const coordinate = site => at(site.x, site.y);
      const marks = sites.filter(p => within(p.x, p.y)).map(p => {
        const label = esc(p.name + (p.kind === 'town' && p.r === 8 ? ' · Capital' : '')), style = coordinate(p);
        const waypoint = cart.waypoint && cart.waypoint.id === p.id ? ' waypoint' : '';
        const attrs = `style="${style}" data-a="cmapmark" data-id="${esc(p.id)}" aria-label="${label}" aria-expanded="false"`;
        if(p.kind==='personalboat')return `<button class="cmap-dot personalboat${waypoint}" ${attrs}>◆</button>`;
        if(p.kind==='service')return `<button class="cmap-service${town?'':' compact'}${waypoint}" ${attrs}>${ServicePlaces.html(p.type)}${town?`<span>${esc(siteType(p))}</span>`:''}</button>`;
        if (p.kind === 'town' && !r) return `<button class="pin cmap-town${waypoint}" ${attrs}><b>${p.r}</b><span>${label}</span></button>`;
        return `<button class="cmap-dot ${p.kind}${waypoint}" ${attrs}></button>`;
      });
      const pos = surface() && scene.pos();
      const here = pos && within(pos[0], pos[1]) ? `<i class="me" style="${at(pos[0],pos[1],2)}" title="You are here"></i>` : '';
      const ferries = sites.filter(p => p.kind === 'ferry');
      const routes = !r && !preview ? scene.ferries().filter(leg => leg.path && leg.path.length > 1 &&
        ['from', 'to'].every(side => ferries.some(p => p.id === `ferry:${leg.id}:${side}`))) : [];
      const paths = routes.length ? `<svg class="ferry-routes" aria-hidden="true" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none">${routes.map(leg => `<polyline data-route="${esc(leg.id)}" points="${leg.path.map(([x,y])=>plot(x+.5,y+.5).join(',')).join(' ')}" fill="none" stroke="#b8d6de" stroke-width="2" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>`).join('')}</svg>` : '';
      const oriented=b||c;
      const imageStyle=oriented?`position:absolute;left:${-100*left/width}%;top:${-100*top/height}%;width:${100*w/width}%;height:${100*h/height}%;transform-origin:0 0;transform:matrix(${a},${b},${c},${d},0,0)`:'';
      const image = url ? `<img style="${imageStyle}" alt="${r ? esc(name(r)) + (town ? ' town chart' : ' regional chart') : 'Chart of Brasswake'}" src="${url}" draggable="false">` : '';
      const compass=oriented?`<span class="cmap-north" aria-label="North"><i aria-hidden="true" style="transform:rotate(${Math.atan2(-c,d)}rad)">↑</i>N</span>`:'';
      return zoomChart(image+paths+marks.join('')+here,width,height,mode,r ? 'cmap-region'+(town?' cmap-local':'') : '',ticket,compass);
    }

    function fieldChart(shading,clusters){
      const w=C.width,h=C.height;
      const base=scene.cartographyMap(mask,current().maps,0,revision);
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      const g=canvas.getContext('2d');
      g.drawImage(base,0,0,w,h);
      // Show only the surveyed coastline under unexplored black cells. No roads,
      // landmarks, biomes, resources or travel rights are added to the chart.
      const imageData=g.getImageData(0,0,w,h),pixels=imageData.data;
      for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
        const land=Geography.land(x,y);
        for(let dy=0;dy<4;dy++)for(let dx=0;dx<4;dx++){
          const offset=((y+dy)*w+x+dx)*4;
          if(pixels[offset]||pixels[offset+1]||pixels[offset+2])continue;
          pixels[offset]=land?114:41;pixels[offset+1]=land?106:68;pixels[offset+2]=land?80:80;pixels[offset+3]=255;
        }
      }
      g.putImageData(imageData,0,0);
      const url=canvas.toDataURL();
      const at=(x,y)=>'left:'+100*(x+.5)/w+'%;top:'+100*(y+.5)/h+'%';
      const image='<img alt="Chart of Brasswake" src="'+url+'" draggable="false">';
      const shade=shading?'<img class="field-range" alt="Known habitat" src="'+shading+'" draggable="false">':'';
      const pins=clusters.map((rows,i)=>{
        const {x,y}=rows[0].site,seen=rows.every(r=>r.kind==='seen');
        return '<button type="button" class="field-pin '+(seen?'seen':'done')+'" data-a="fieldcluster" data-i="'+i+
          '" style="'+at(x,y)+'" aria-label="Open '+rows.length+' personal records at '+Math.round(x)+', '+Math.round(y)+'">'+
          (rows.length>1?rows.length:seen?'○':'◆')+'</button>';
      }).join('');
      const pos=surface()&&scene.pos();
      const here=pos?'<i class="me" style="'+at(...pos)+'" title="You are here"></i>':'';
      return zoomChart(image+shade+pins+here,w,h,'field','field-chart');
    }
    function centerField(frame,x,y) {
      if(!frame||!Number.isFinite(x)||!Number.isFinite(y))return;
      setZoom(frame,3);
      const viewport=frame.querySelector('.cmap-viewport'),layer=frame.querySelector('.cmap-layer');
      viewport.scrollLeft=layer.clientWidth*(x+.5)/C.width-viewport.clientWidth/2;
      viewport.scrollTop=layer.clientHeight*(y+.5)/C.height-viewport.clientHeight/2;
    }
    function zoomChart(content, w, h, mode, css = '', ticket = 0, compass = '') {
      return `<div class="wmap cmap-frame ${css}" style="aspect-ratio:${w}/${h};--chart-ratio:${w/h}" data-mode="${mode}" data-ticket="${ticket}">
        <div class="cmap-viewport"><div class="cmap-layer">${content}</div></div>${compass}
        <div class="cmap-zoom" role="group" aria-label="Map zoom"><button class="cmap-done" data-a="cmapdone">Done</button><button data-a="cmapzoom" data-step="-1" aria-label="Zoom out" disabled>−</button><button data-a="cmapzoom" data-step="1" aria-label="Zoom in">+</button></div>
        <div class="cmap-popover" role="group" aria-label="Selected map place" hidden></div></div>`;
    }

    function dungeonSites(m) {
      const explored = (x,y) => m.discovered[y*m.w+x];
      const sites = m.ents.filter(e => !e.hidden && !e.dead && e.kind !== 'corpse' &&
        explored(e.x,e.y) && (['dtravel','dcache','chest','ltable','keeper','dlever','dsecret'].includes(e.kind) || e.lieutenant))
        .map(e => ({ id:e.id, name:e.name, kind:e.lieutenant?'lieutenant':e.kind, r:m.r, x:e.x, y:e.y, entity:e,
          danger: e.kind === 'dtravel' ? HuntCharts.floorInfo(m.r, e.to)?.caption : undefined }));
      for (const [i,room] of m.layout.rooms.entries()) {
        if (explored(room.cx,room.cy)) sites.push({id:'room-'+i, name:room.name, kind:'room', r:m.r, x:room.cx, y:room.cy});
      }
      return sites.sort((a,b)=>a.name.localeCompare(b.name));
    }

    function dungeon(m, progress, at, def, objective) {
      const sites = dungeonSites(m), waypoint = m.chartWaypoint;
      const turn=m.layout.diagonal, k=turn?Math.SQRT1_2:1, tilt=turn?k:0;
      const left=tilt*m.h, width=k*m.w+left, height=tilt*m.w+k*m.h;
      const location=(x,y)=>{
        const px=k*(x+.5)-tilt*(y+.5)+left,py=tilt*(x+.5)+k*(y+.5);
        return `left:${100*px/width}%;top:${100*py/height}%`;
      };
      const raster=turn?`position:absolute;left:${100*left/width}%;top:0;width:${100*m.w/width}%;height:${100*m.h/height}%;transform-origin:0 0;transform:matrix(${k},${tilt},${-tilt},${k},0,0)`:'';
      const image = `<img style="${raster}" alt="Explored passages on this dungeon floor" src="${m.mini.toDataURL()}" draggable="false">`;
      const marks = sites.map(site => `<button class="cmap-dot ${site.kind}${waypoint?.id===site.id?' waypoint':''}" style="${location(site.x,site.y)}"
        data-a="cmapmark" data-id="${esc(site.id)}" aria-label="${esc(site.name)}" aria-expanded="false"></button>`).join('');
      const here = `<i class="me" style="${location(...at)}" title="You are here"></i>`;
      const floors = def.floors.map((floor,i)=>`<li>${i+1}. ${esc(floor.name)} <small>${i===m.f?'You are here':progress.seen[i]?'Visited':'Unexplored'}${progress.seals[i]?' · seal recovered':''}${HuntCharts.floorInfo(m.r,i) ? ' · '+esc(HuntCharts.floorInfo(m.r,i).circle) : ''}</small></li>`).join('');
      const danger = HuntCharts.floorInfo(m.r,m.f,m.layout);
      return `<section class="place"><p class="eyebrow">${esc(def.name)} · Floor ${m.f+1} of ${def.floors.length}</p><h1>${esc(m.layout.name)}</h1></section>
        ${danger ? `<p class="cap2">${esc([danger.circle,danger.mastery].filter(Boolean).join(' · '))}</p>` : ''}
        ${zoomChart(image+marks+here,width,height,'dungeon','cmap-region dungeon-map',0,
          turn?'<span class="cmap-north" aria-label="North"><i aria-hidden="true" style="transform:rotate(45deg)">↑</i>N</span>':'')}
        ${waypoint?`<div class="row cmap-current-waypoint"><span>Waypoint · ${esc(waypoint.name)}</span><button class="btn sm quiet" data-a="cmapcleardungeon">Clear</button></div>`:''}
        <div class="row end"><button class="btn solid" data-a="tab" data-t="world">Return to dungeon</button></div>
        ${destinationsHTML(sites,{waypoint},'dungeon',0,true)}
        <details class="cmap-region-notes"><summary>Expedition and floors</summary><p>${esc(objective)}</p><ul class="tale plain">${floors}</ul></details>`;
    }

    function waypointsHTML(cart) {
      const site = cart.waypoint && (destination(cart.waypoint.id) || knownDestination(cart.waypoint.id, cart));
      return cart.waypoint ? `<div class="row cmap-current-waypoint"><span>${site ? 'Waypoint · ' + esc(site.name) : 'Waypoint unavailable'}</span><button class="btn sm quiet" data-a="cmapclear">Clear</button></div>` : '';
    }

    function waypointButton(action, id, name, set, extra='') {
      const label=(set?'Clear waypoint':'Set waypoint') + (name?' for '+name:'');
      return `<button class="btn sm quiet cmap-waypoint-toggle" data-a="${action}" data-id="${esc(id)}"${extra}
        aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${!!set}"><span aria-hidden="true">${set?'◆':'◇'}</span></button>`;
    }

    function destinationsHTML(sites, cart, mode, ticket = 0, compact = false) {
      const travelContext = { mode, surface: surface(), blocked: blocked(), region: scene.region() };
      const ticketAttr = ticket ? ` data-ticket="${ticket}"` : '';
      const rows = sites.map(site => {
        const id = esc(site.id);
        const type = siteType(site), label = `<div><b>${esc(site.name)}</b><small>${esc(type)}</small></div>`;
        const attrs = `class="good" data-name="${esc(site.name)}" data-type="${esc(type)}" data-region="${esc(name(site.r))}"`;
        if (mode === 'atlas') {
          const jump = C.waypointOnly(site) ? '' : `<button class="btn sm" data-a="cmapatlastravel" data-id="${id}"${ticketAttr} aria-label="Travel to ${esc(site.name)}">Travel</button>`;
          return `<li ${attrs}>${label}<div class="cmap-dest-actions">${waypointButton('cmapatlaswaypoint',site.id,site.name,cart.waypoint?.id===site.id,ticketAttr)}${jump}</div></li>`;
        }
        const set = cart.waypoint && cart.waypoint.id === site.id;
        const waypoint = waypointButton(mode==='dungeon'?'cmapdungeonwaypoint':'cmapwaypoint',site.id,site.name,set,ticketAttr);
        const travel = C.canTravel(cart, site, travelContext) ? `<button class="btn sm" data-a="cmaptravel" data-id="${id}" aria-label="Travel to ${esc(site.name)}">Travel</button>` : '';
        return `<li ${attrs}>${label}<div class="cmap-dest-actions">${waypoint}${travel}</div></li>`;
      }).join('');
      if (compact) return `<section class="cmap-directory" aria-label="Destinations"><div class="cmap-filters">
        <input type="search" aria-label="Search destinations" placeholder="Search destinations" autocomplete="off">
        <select aria-label="Sort destinations"><option value="name">Name A–Z</option><option value="reverse">Name Z–A</option><option value="type">Type</option>${mode==='dungeon'?'':'<option value="region">Region</option>'}</select>
        </div><ul class="goods cmap-destinations">${rows}</ul><p class="cap2 cmap-empty"${rows ? ' hidden' : ''}>${rows ? 'No destinations match.' : 'Walk farther to find places to mark.'}</p></section>`;
      return rows ? `<ul class="goods cmap-destinations">${rows}</ul>` : '<p class="cap2">Walk farther to find places to mark.</p>';
    }

    function regionSelect(list, cur, extra = '') {
      const choices=list.map(r=>`<option value="${r}"${r===cur?' selected':''}>${esc(r?name(r):'World')}</option>`).join('');
      return `<label class="cmap-regions">Map region <select data-cmap-region${extra}>${choices}</select></label>`;
    }

    function ferryList(r, publicSites) {
      const quays = publicSites.filter(p => p.kind === 'ferry' && p.r === r);
      const to = scene.ferries().map(leg => {
        for (const side of ['from', 'to']) {
          if (quays.some(p => p.id === `ferry:${leg.id}:${side}`)) return leg[side === 'from' ? 'to' : 'from'].r;
        }
        return null;
      }).filter(Boolean);
      return to.length ? `<h4>Ferry destinations</h4><ul class="tale plain">${to.map(other => `<li>${esc(name(other))} <small>Free crossing</small></li>`).join('')}</ul>` : '';
    }

    function map() {
      const cart = current(), s = state();
      const r = selected || scene.region() || s.region || 1;
      const all = catalogue(), known = all.filter(p => visible(p, cart));
      const selectable = regions.filter(other => other === r || other === s.region || C.ownsMap(cart, other) || known.some(p => p.r === other));
      const knownIds = new Set(known.map(p => p.id));
      const projected = known.concat(recordedLandmarks(all).filter(p => !knownIds.has(p.id)))
        .filter(p => worldView || p.r === r);
      const details = region(r), owned = C.ownsMap(cart, r);
      const view = worldView ? 'world' : townView ? 'town' : 'region';
      const modes = [['town','Town'],['region','Region'],['world','World']].map(([id,label]) =>
        `<button class="btn sm ${id===view?'solid':'quiet'}" data-a="cmapview" data-mode="${id}" aria-pressed="${id===view}">${label}</button>`).join('');
      return `<section class="cmap-reader" aria-label="Personal map">
        <nav class="cmap-mode" aria-label="Map views">${modes}${worldView ? '' : `<small class="cmap-place">${esc(details.name)}</small>`}</nav>
        ${chartImage(worldView ? 0 : r, cart, projected,{town:townView})}</section>
        ${!worldView && selectable.length > 1 ? regionSelect(selectable, r) : ''}
        ${waypointsHTML(cart)}${destinationsHTML(projected.slice().sort((a,b) => a.name.localeCompare(b.name)), cart, 'regional', 0, true)}
        <details class="cmap-region-notes"><summary>About ${esc(details.name)}</summary><p>${esc(details.blurb)}</p>
        <div class="kv"><span>Teaches</span><span>${esc(details.teaches)}</span></div><p>${owned ? 'Your regional map shows the surveyed ground in muted colours. Travel is available within the region while you are there.' : 'Walking charts the terrain around you. The cartographer’s shop has a regional survey.'}</p>${ferryList(r, known)}</details>`;
    }

    function near(e, kind, inside = false) {
      if (!e || e.kind !== kind || !surface() || !scene.ents().includes(e)) return false;
      const [x, y] = scene.pos(), distance = Math.abs(e.x - x) + Math.abs(e.y - y);
      return distance <= (inside ? 2 : 1);
    }

    function startSession(kind, e, h) {
      current();
      session = { kind, e, h, ticket: ++serial, s: state(), a: account() };
      return session;
    }

    function validSession(d, kind) {
      current();
      return sheetOpen() && session && session.kind === kind && String(session.ticket) === String(d && d.ticket) &&
        session.s === state() && session.a === account() && !blocked() ? session : null;
    }

    function openShop(e, currentSession) {
      const cart = current(), s = state(), r = e.r;
      const quote = C.quoteMap(cart, r, s.gold, r);
      const atlasQuote = C.quoteAtlas(cart, s.gold, r, !!(account().atlas && account().atlas.owned));
      const button = (label, action, disabled) => `<button class="btn sm" data-a="${action}" data-ticket="${currentSession.ticket}"${disabled ? ' disabled' : ''}>${label}</button>`;
      const regional = quote.reason === 'owned' ? '<small>Map owned by this character</small>' : button(`Buy map · ${money(quote.cost)}`, 'cmapbuy', !quote.ok);
      const atlasStatus = { owned: 'Your household owns the atlas.', maps: 'Collect all eight regional maps on this character.', gold: 'You need 30,000 gold in your purse.' };
      const atlasRow = r === 8 ? `<li class="good"><div><b>Grand Atlas of Brasswake</b><small>${atlasStatus[atlasQuote.reason] || 'A chart table for one of your homes'}</small></div>${atlasQuote.reason === 'owned' ? '' : button(`Buy atlas · ${money(atlasQuote.cost)}`, 'cmapbuyatlas', !atlasQuote.ok)}</li>` : '';
      const hunt = HuntCharts.enabled(r) && adapter.huntProfile ? button('Where can I hunt?', 'cmaphunt', false) : '';
      sheet(`<p class="eyebrow">${esc(name(r))}</p><h2>Cartographer</h2><div class="row wrap">${hunt}${button('Consult chart', 'cmapchart', false)}</div><p>Buy a copy to carry the regional survey and travel to public destinations within ${esc(name(r))}.</p><ul class="goods cmap-shop"><li class="good"><div><b>${esc(name(r))} map</b>${quote.reason === 'gold' ? '<small>Pay from your purse</small>' : ''}</div>${regional}</li>${atlasRow}</ul><div class="row end"><button class="btn sm quiet" data-a="closesheet">Close</button></div>`);
    }

    function huntSites(r) {
      const all = catalogue().filter(site => site.r === r);
      const camps = all.filter(site => site.hunt).map(site => ({ ...site,
        quarry: site.hunt.campId ? [
          ...(site.hunt.species||[]).map(species=>({name:Dungeons.species[species].name,...Dungeons.combatProfile({species})})),
          ...(site.hunt.templates||[]).map(({inst,name})=>({name,...Dungeons.combatProfile({inst})})),
        ] : [{ name:site.hunt.quarry, ...Dungeons.combatProfile({inst:{tpl:site.hunt.tpl}}) }],
        role:site.hunt.role }));
      const entrance = all.find(site => site.id === 'stairs'+r), floor = HuntCharts.floorInfo(r,0);
      if (entrance && floor) camps.push({ ...entrance, quarry:floor.quarry, role:'Dungeon hunt' });
      return camps;
    }

    function openHunts(record, chosen = record.discipline) {
      const s = state(), r = record.e.r, cart = current();
      const p = HuntCharts.profile(s, adapter.huntProfile(), chosen);
      record.discipline = p.discipline;
      const discipline = HuntCharts.disciplines[p.discipline];
      const choices = Object.entries(HuntCharts.disciplines).map(([id,label]) =>
        `<option value="${id}"${id===p.discipline?' selected':''}>${label}${id===p.equipped?' · Equipped':''}</option>`).join('');
      const sites = HuntCharts.selectSites(p, r, huntSites(r));
      const rows = sites.map(site => {
        const g = HuntCharts.guidance(p, site.quarry), set = cart.waypoint?.id === site.id;
        const reason = [g.practice, g.sql, site.kind==='stairs' ? HuntCharts.keeperAdvice(r) : ''].filter(Boolean).join(' ');
        const role = g.practice ? site.role : site.role === 'Dungeon practice' ? 'Dungeon expedition' : site.role === 'Field practice' ? 'Quieter quarry' : site.role;
        return `<section class="sec"><p class="eyebrow">${esc(role)}</p><div class="row"><h3 class="grow">${esc(site.name)}</h3><button class="btn sm quiet" data-a="cmaphuntwaypoint" data-id="${esc(site.id)}" data-ticket="${record.ticket}" aria-label="Mark ${esc(site.name)} on my map"${set?' disabled':''}>${set?'Waypoint set':'Mark on my map'}</button></div><p class="cap2">${esc(site.danger || 'Wilderness · '+HuntCharts.labels(site.quarry[0].dangerCircle))} · ${esc(site.quarry.map(q=>q.name).join(', '))}</p><p>${esc(g.risk + '.')} ${esc(reason)}</p></section>`;
      });
      const limit = p.level ? (p.skill>=p.cap?'A later character level or a studied mastery scroll can increase this ceiling.':p.canTrain?'Spend available points in Character development.':'Earn XP for more points to invest.') : p.skill >= 120 ? 'You’ve mastered this discipline. Hunt for coin, trophies or a challenge.' : p.skill >= p.cap ? 'A power scroll can raise this discipline’s cap.' : !p.canTrain ? 'Check this discipline’s training settings and your total skill limit.' : '';
      const opening = !p.matches && p.level ? 'Equip a weapon that uses your chosen discipline before challenging stronger quarry.' : p.skill<40 && r===2 ? 'For gentler quarry, try the harbor gulls in Tallyport.' : '';
      const marked = p.mark ? HuntCharts.numerals[p.mark] : 'None';
      const concepts = Learning.regionConcepts(r), ready = concepts.filter(id=>Learning.ready(p.learning,id)).length;
      const prep = [opening,limit,!p.supplied?'Bring bandages or draughts for the return.':''].filter(Boolean).join(' ');
      sheet(`<p class="eyebrow">${esc(name(r))} · Free advice</p><h2>Where can I hunt?</h2><p>${esc(HuntCharts.advice(r,p,sites))}</p><div class="cmap-filters" style="grid-template-columns:auto minmax(0,1fr);max-width:22rem;align-items:center"><label for="hunt-discipline">Plan for</label><select id="hunt-discipline" data-ticket="${record.ticket}">${choices}</select></div><p class="cap2">${discipline} ${p.skill} · Highest Trial mark ${marked} · ${ready} of ${concepts.length} local SQL concepts ready${p.techniques.length?`<br>Learned techniques within reach · ${esc(p.techniques.map(t=>t.name).join(', '))}`:''}</p>${rows[0]||''}${prep?`<p>${esc(prep)}</p>`:''}${rows.slice(1).join('')}<div class="row end"><button class="btn sm quiet" data-a="cmaphuntback" data-ticket="${record.ticket}">Back to cartographer</button></div>`);
    }

    function shop(e) {
      if (blocked() || !near(e, 'cartographer') || !C.price(e.r)) return;
      openShop(e, startSession('shop', e));
    }

    function openChart(record) {
      const cart = current(), r = record.e.r, sites = publicCatalogue().filter(p => p.r === r);
      sheet(`<h2>${esc(name(r))} wall chart</h2>
        <details><summary><span aria-label="Wall chart help">?</span></summary><p>Choose a waypoint to follow on foot, by ferry, or under sail. Consultation is free and leaves your explored map as it was.</p></details>
        ${chartImage(r, cart, sites, { preview: r, mode: 'preview', ticket: record.ticket })}${destinationsHTML(sites, cart, 'preview', record.ticket, true)}`);
    }

    function chart(e) {
      if (blocked() || !near(e, 'regionchart', true) || !C.price(e.r)) return;
      openChart(startSession('chart', e));
    }

    function goodAtlas(record) {
      const h = installedHome();
      return h && record.h && h.id === record.h.id && near(record.e, 'homeatlas', true) && scene.cartographyInsideHome(h) && C.allMaps(current());
    }

    function openAtlas(record, r = 0) {
      const cart = current(), sites = publicCatalogue().filter(p => p.kind !== 'hunt');
      const listed = r ? sites.filter(p => p.r === r) : sites;
      sheet(`<h2>Grand Atlas of Brasswake</h2>${regionSelect([0,...regions], r, ` data-mode="atlas" data-ticket="${record.ticket}"`)}
        ${chartImage(r, cart, listed, { mode: 'atlas', ticket: record.ticket })}
        ${destinationsHTML(listed, cart, 'atlas', record.ticket, true)}`);
    }

    function atlas(e) {
      const cart = current(), h = installedHome();
      if (blocked() || !h || !near(e, 'homeatlas', true) || !scene.cartographyInsideHome(h)) return;
      if (!C.allMaps(cart)) { toast('Collect all eight regional maps on this character to use the atlas.'); return; }
      openAtlas(startSession('atlas', e, h));
    }

    function houseHTML(h) {
      current();
      const a = account().atlas;
      if (!a || !a.owned) return '';
      if (a.homeId === h.id) return '<ul class="goods cmap-house"><li class="good"><div><b>Grand Atlas of Brasswake</b><small>Installed inside this house</small></div></li></ul>';
      const e = adapter.entity && adapter.entity();
      const record = startSession('house', e, h);
      return `<ul class="goods cmap-house"><li class="good"><div><b>Grand Atlas of Brasswake</b><small>Chart table</small></div><button class="btn sm" data-a="cmapinstall" data-ticket="${record.ticket}">${a.homeId ? 'Move atlas here' : 'Install atlas'}</button></li></ul>`;
    }

    function moveTo(site) {
      if (!Array.isArray(site.at)) return;
      const at = scene.safePosition(site.at, site.r);
      if (!at || at[0] !== site.at[0] || at[1] !== site.at[1]) { toast('The approach is blocked. Try again shortly.'); return; }
      const s = state();
      session = null;
      close();
      scene.load(at, site.r);
      s.pos = scene.pos();
      s.region = scene.region();
      s.been[s.region] = 1;
      selected = s.region;
      reveal(s.pos);
      if (s.cartography.waypoint && s.cartography.waypoint.id === site.id) s.cartography.waypoint = null;
      if (adapter.afterTravel) adapter.afterTravel();
      save();
      world();
      toast('Arrived at ' + site.name + '.');
    }

    function changePersonalMap() {
      render();
      const view = document.getElementById('view');
      view.scrollTop = 0;
      view.querySelector('.cmap-mode [aria-pressed=true]')?.focus({preventScroll:true});
    }

    function filterDirectory(directory) {
      const query = directory.querySelector('input').value;
      const sort = directory.querySelector('select').value;
      const list = directory.querySelector('ul');
      const rows = [...list.children];
      const display = C.directoryRows(rows.map(row => row.dataset), query, sort);
      for (const { index, hidden } of display) {
        rows[index].hidden = hidden;
        list.append(rows[index]);
      }
      directory.querySelector('.cmap-empty').hidden = display.some(row => !row.hidden);
    }
    const zoomLevels = [1, 1.5, 2, 3, 4];
    function setZoom(frame, index, anchor) {
      const viewport = frame.querySelector('.cmap-viewport'), old = zoomLevels[+frame.dataset.zoom || 0];
      const scale = zoomLevels[index];
      if (scale === old) return;
      const layer = frame.querySelector('.cmap-layer');
      const before = viewport.getBoundingClientRect();
      const [x, y] = anchor || [before.width / 2, before.height / 2];
      const previousLayer=layer.getBoundingClientRect();
      const mapX=(before.left+x-previousLayer.left)/previousLayer.width;
      const mapY=(before.top+y-previousLayer.top)/previousLayer.height;
      frame.dataset.zoom = index;
      frame.style.setProperty('--cmap-scale', scale);
      // Keep the field guide's layers, history and return control in reach while panning.
      const expand=index>0&&frame.dataset.mode!=='field';
      frame.classList.toggle('cmap-expanded', expand);
      if (expand && !frame.matches(':popover-open') && frame.showPopover) {
        frame.setAttribute('popover','manual');
        frame.showPopover();
      } else if (!index && frame.hasAttribute('popover')) {
        frame.hidePopover();
        frame.removeAttribute('popover');
      }
      adapter.resized?.();
      const after = viewport.getBoundingClientRect();
      const nextX = anchor ? before.left + x - after.left : after.width / 2;
      const nextY = anchor ? before.top + y - after.top : after.height / 2;
      const nextLayer=layer.getBoundingClientRect();
      viewport.scrollBy(nextLayer.left+mapX*nextLayer.width-after.left-nextX,
        nextLayer.top+mapY*nextLayer.height-after.top-nextY);
      frame.querySelector('[data-step="-1"]').disabled = index === 0;
      frame.querySelector('[data-step="1"]').disabled = index === zoomLevels.length - 1;
      positionMarkerCard(frame);
    }
    function positionMarkerCard(frame) {
      const card = frame.querySelector('.cmap-popover');
      if (!card || card.hidden) return;
      const mark = frame.querySelector('[data-a=cmapmark][aria-expanded=true]');
      if (!mark) return;
      const viewport = frame.querySelector('.cmap-viewport').getBoundingClientRect();
      const panel = frame.closest('#view, .sheet-card');
      const bounds = frame.classList.contains('cmap-expanded') ? viewport : panel.getBoundingClientRect();
      const x0 = Math.max(viewport.left, bounds.left), y0 = Math.max(viewport.top, bounds.top);
      const x1 = Math.min(viewport.right, bounds.right), y1 = Math.min(viewport.bottom, bounds.bottom);
      const pin = mark.getBoundingClientRect(), x = (pin.left + pin.right) / 2, y = (pin.top + pin.bottom) / 2;
      const inView = x >= x0 && x <= x1 && y >= y0 && y <= y1;
      card.style.visibility = inView ? '' : 'hidden';
      if (!inView) return;
      const gap = 6, pad = 3;
      card.style.maxWidth = Math.min(255, Math.max(0, x1 - x0 - 2 * pad)) + 'px';
      card.style.maxHeight = Math.max(0, y1 - y0 - 2 * pad) + 'px';
      const {width, height} = card.getBoundingClientRect();
      let left = x - width / 2, top = pin.bottom + gap;
      if (top + height > y1 - pad) {
        if (pin.top - gap - height >= y0 + pad) top = pin.top - gap - height;
        else {
          left = x1 - pin.right >= pin.left - x0 ? pin.right + gap : pin.left - gap - width;
          top = y - height / 2;
        }
      }
      card.style.left = Math.max(x0 + pad, Math.min(left, x1 - width - pad)) - viewport.left + 'px';
      card.style.top = Math.max(y0 + pad, Math.min(top, y1 - height - pad)) - viewport.top + 'px';
    }
    function bindInput() {
      // On a narrow screen the town chart opens on the walker, with the rest of
      // the town available by panning. Region and World retain their full extent.
      const townViewport=new ResizeObserver(entries=>{
        for(const {target:viewport} of entries){
          if(!viewport.isConnected||viewport.closest('.cmap-expanded'))continue;
          const mark=viewport.querySelector('.me'),layer=viewport.querySelector('.cmap-layer');
          if(layer&&viewport.scrollWidth>viewport.clientWidth){
            const fraction=mark?parseFloat(mark.style.left)/100:.5;
            viewport.scrollLeft=layer.clientWidth*fraction-viewport.clientWidth/2;
          }
        }
      });
      document.addEventListener('load',e=>{
        const viewport=e.target.closest?.('.cmap-reader .cmap-local:has(.cmap-north) .cmap-viewport');
        if(viewport&&e.target.tagName==='IMG'){townViewport.disconnect();townViewport.observe(viewport);}
      },true);
      const inMapPanels = (event, listener, options) => {
        for (const id of ['view','sheet-body']) document.getElementById(id).addEventListener(event,listener,options);
      };
      let markerFrame = 0;
      function followMarker() {
        if (markerFrame) return;
        markerFrame = requestAnimationFrame(() => {
          markerFrame = 0;
          for (const card of document.querySelectorAll('.cmap-popover:not([hidden])')) positionMarkerCard(card.closest('.cmap-frame'));
        });
      }
      document.addEventListener('scroll', followMarker, {capture:true, passive:true});
      window.addEventListener('resize', followMarker);
      inMapPanels('input', e => {
        if (e.target.matches('.cmap-filters input')) filterDirectory(e.target.closest('.cmap-directory'));
      });
      inMapPanels('change', e => {
        if (e.target.matches('[data-cmap-region]')) {
          actions.cmapregion({...e.target.dataset,r:e.target.value});
          document.querySelector(e.target.dataset.mode==='atlas'?'#sheet [data-cmap-region]':'#view [data-cmap-region]')
            ?.focus({preventScroll:true});
        } else if (e.target.id === 'hunt-discipline') {
          const record = validSession(e.target.dataset, 'hunt'), id = e.target.value;
          if (record && near(record.e, 'cartographer') && Object.hasOwn(HuntCharts.disciplines,id)) {
            openHunts(record,id);
            document.getElementById('hunt-discipline').focus({preventScroll:true});
          }
        } else if (e.target.matches('.cmap-filters select')) filterDirectory(e.target.closest('.cmap-directory'));
      });
      inMapPanels('wheel', e => {
        const frame = e.target.closest?.('.cmap-frame');
        if (!frame) return;
        if (+frame.dataset.zoom && !e.ctrlKey && !e.metaKey && (e.deltaX || e.shiftKey)) return;
        e.preventDefault();
        const rect = frame.querySelector('.cmap-viewport').getBoundingClientRect();
        const next = Math.max(0, Math.min(zoomLevels.length - 1, (+frame.dataset.zoom || 0) - Math.sign(e.deltaY)));
        setZoom(frame, next, [e.clientX - rect.left, e.clientY - rect.top]);
      }, {passive:false});

      let pinch, drag;
      const touchSpan = touches => Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
      inMapPanels('touchstart', e => {
        const frame = e.target.closest?.('.cmap-viewport')?.parentElement;
        if (frame && e.touches.length === 2) {
          pinch = { frame, span:touchSpan(e.touches) };
          if (e.cancelable) e.preventDefault();
        }
      }, {passive:false});
      inMapPanels('touchmove', e => {
        if (!pinch || e.touches.length !== 2) return;
        if (e.cancelable) e.preventDefault();
        const span = touchSpan(e.touches), ratio = span / pinch.span;
        if (ratio > .83 && ratio < 1.20) return;
        const { frame } = pinch, [a,b] = e.touches;
        const rect = frame.querySelector('.cmap-viewport').getBoundingClientRect();
        const index = (+frame.dataset.zoom || 0) + (ratio > 1 ? 1 : -1);
        setZoom(frame, Math.max(0, Math.min(zoomLevels.length - 1, index)), [
          (a.clientX+b.clientX)/2-rect.left, (a.clientY+b.clientY)/2-rect.top,
        ]);
        pinch.span = span;
      }, {passive:false});
      for (const event of ['touchend','touchcancel']) document.addEventListener(event, () => { pinch = null; });
      inMapPanels('pointerdown', e => {
        const viewport = e.target.closest?.('.cmap-viewport');
        if (e.pointerType !== 'mouse' || e.button !== 0 || !+viewport?.parentElement.dataset.zoom) return;
        drag = {viewport, id:e.pointerId, x:e.clientX, y:e.clientY, left:viewport.scrollLeft, top:viewport.scrollTop};
      });
      document.addEventListener('pointermove', e => {
        if (!drag || drag.id !== e.pointerId) return;
        const {viewport, x, y, left, top} = drag;
        if (Math.hypot(e.clientX-x, e.clientY-y) < 5 && !viewport.hasPointerCapture(e.pointerId)) return;
        if (!viewport.hasPointerCapture(e.pointerId)) viewport.setPointerCapture(e.pointerId);
        viewport.scrollTo(left+x-e.clientX, top+y-e.clientY);
      });
      for (const event of ['pointerup','pointercancel']) document.addEventListener(event, e => {
        if (drag?.id === e.pointerId) drag = null;
      });
    }

    function showMarker(frame, id) {
      const mode = frame.dataset.mode, ticket = frame.dataset.ticket, floor = mode === 'dungeon' && scene.dungeonChart();
      const cart = current(), personal = mode === 'map' || mode === 'dungeon';
      const record = !personal && validSession({ticket}, mode === 'atlas' ? 'atlas' : 'chart');
      if (personal ? !mapOpen() : !record) return;
      const site = floor ? dungeonSites(floor).find(p=>p.id===id) : mode === 'map' ? knownDestination(id, cart) : publicDestination(id);
      if (!site || (mode === 'preview' && site.r !== record.e.r) || (mode === 'atlas' && !goodAtlas(record))) return;
      const mark = [...frame.querySelectorAll('[data-a=cmapmark]')].find(button => button.dataset.id === id);
      if (!mark) return;
      const popover = frame.querySelector('.cmap-popover'), set = (floor ? floor.chartWaypoint : cart.waypoint)?.id === id;
      frame.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded', 'false');
      mark.setAttribute('aria-expanded', 'true');
      const waypoint = waypointButton('cmapmarkwaypoint',id,'',set,mode==='preview'?` data-ticket="${ticket}"`:'');
      const travel = mode === 'atlas' && !C.waypointOnly(site) ? `<button class="btn sm" data-a="cmapatlastravel" data-id="${esc(id)}" data-ticket="${ticket}">Travel</button>` : '';
      const regionButton = site.kind === 'town' && frame.matches(':not(.cmap-region)') && mode !== 'preview'
        ? `<button class="btn sm quiet" data-a="cmapregion" data-r="${site.r}" data-mode="${mode}" data-ticket="${ticket}">Open region</button>` : '';
      popover.innerHTML = `<div><b>${esc(site.name)}</b><small>${esc(siteType(site))}</small></div><button class="cmap-popover-close" data-a="cmapclosemark" aria-label="Close map place">×</button><div class="cmap-popover-actions">${waypoint}${travel}${regionButton}</div>`;
      popover.hidden = false;
      positionMarkerCard(frame);
    }

    function toggleAtlasWaypoint(d) {
      const record=validSession(d,'atlas'), site=publicDestination(d.id);
      if(!record||!site||!goodAtlas(record))return;
      const cart=current();
      cart.waypoint=cart.waypoint?.id===site.id?null:{id:site.id};
      save();
      const frame=document.querySelector('#sheet .cmap-frame');
      if(!frame)return;
      for(const mark of frame.querySelectorAll('[data-a=cmapmark]')){
        mark.classList.toggle('waypoint',mark.dataset.id===cart.waypoint?.id);
      }
      const destinations=new Map(publicCatalogue().map(place=>[place.id,place]));
      for(const control of document.querySelectorAll('#sheet [data-a=cmapatlaswaypoint]')){
        const dest=destinations.get(control.dataset.id);
        if(!dest)continue;
        const set=dest.id===cart.waypoint?.id, label=(set?'Clear':'Set')+' waypoint for '+dest.name;
        control.setAttribute('aria-pressed',String(set));
        control.setAttribute('aria-label',label);
        control.title=label;
        control.firstElementChild.textContent=set?'◆':'◇';
      }
      if(frame.querySelector('[aria-expanded=true]'))showMarker(frame,frame.querySelector('[aria-expanded=true]').dataset.id);
    }

    function refreshPersonalMap() {
      const view = document.getElementById('view');
      const old = view.querySelector('.cmap-frame'), directory = view.querySelector('.cmap-directory');
      const viewport = old?.querySelector('.cmap-viewport');
      const pan = viewport && [viewport.scrollLeft, viewport.scrollTop];
      const mark = old?.querySelector('[aria-expanded=true]')?.dataset.id;
      render();
      const frame = view.querySelector('.cmap-frame'), next = view.querySelector('.cmap-directory');
      if (old && frame) {
        setZoom(frame, +old.dataset.zoom || 0);
        frame.querySelector('.cmap-viewport').scrollTo(...pan);
        if (mark) showMarker(frame, mark);
      }
      if (directory && next) {
        for (const selector of ['input','select']) next.querySelector(selector).value = directory.querySelector(selector).value;
        filterDirectory(next);
      }
    }

    const actions = {
      cmapzoom(d, button) {
        const frame = button.closest('.cmap-frame');
        setZoom(frame, (+frame.dataset.zoom || 0) + Number(d.step));
      },
      cmapdone(d, button) {
        const frame = button.closest('.cmap-frame');
        setZoom(frame,0);
        frame.querySelector('[data-step="1"]').focus({preventScroll:true});
      },
      cmapmark(d, button) { showMarker(button.closest('.cmap-frame'), d.id); },
      cmapclosemark(d, button) {
        const frame = button.closest('.cmap-frame'), mark = frame.querySelector('[aria-expanded=true]');
        button.closest('.cmap-popover').hidden = true;
        mark?.setAttribute('aria-expanded', 'false');
        mark?.focus({preventScroll:true});
      },
      cmapmarkwaypoint(d, button) {
        const frame = button.closest('.cmap-frame');
        if (frame.dataset.mode === 'dungeon') return actions.cmapdungeonwaypoint(d);
        if (frame.dataset.mode !== 'atlas') return actions.cmapwaypoint({...d, fromMarker:frame.dataset.mode === 'map'});
        toggleAtlasWaypoint({...d,ticket:frame.dataset.ticket});
      },
      cmapatlaswaypoint:toggleAtlasWaypoint,
      cmapdungeonwaypoint(d) {
        const floor = scene.dungeonChart();
        if (!mapOpen() || !floor) return;
        const site = dungeonSites(floor).find(p=>p.id===d.id);
        if (!site) return;
        floor.chartWaypoint = floor.chartWaypoint?.id===site.id?null:site;
        floor.chartRoute = null;
        refreshPersonalMap();
      },
      cmapcleardungeon() {
        const floor = scene.dungeonChart();
        if (!mapOpen() || !floor?.chartWaypoint) return;
        floor.chartWaypoint = floor.chartRoute = null;
        refreshPersonalMap();
      },
      cmapview(d) { if (!mapOpen()) return; worldView = d.mode === 'world'; townView=d.mode==='town'; changePersonalMap(); },
      cmapregion(d) {
        const r = +d.r;
        if (!C.price(r) && (r!==0 || d.mode!=='atlas')) return;
        if (d.mode === 'atlas') {
          const record = validSession(d, 'atlas');
          if (record && goodAtlas(record)) openAtlas(record, r);
          return;
        }
        const cart = current();
        if (!mapOpen() || !(r === state().region || C.ownsMap(cart, r) || catalogue().some(p => p.r === r && visible(p, cart)))) return;
        selected = r;
        worldView = false;
        changePersonalMap();
      },
      cmapwaypoint(d) {
        const cart = current(), site = d.ticket ? publicDestination(d.id) : knownDestination(d.id, cart);
        if (!site || blocked()) return;
        if (d.ticket) {
          const record = validSession(d, 'chart');
          if (!record || site.r !== record.e.r || !near(record.e, record.e.kind, record.e.kind === 'regionchart')) return;
        } else if (!mapOpen()) return;
        const clear=cart.waypoint?.id===site.id;
        cart.waypoint = clear ? null : { id: site.id };
        save();
        if (!d.fromMarker) toast(clear?'Waypoint cleared.':'Waypoint set for ' + site.name + '.');
        if (d.ticket) { session = null; close(); world(); }
        else refreshPersonalMap();
      },
      cmapclear() {
        const cart = current();
        if (!mapOpen() || !cart || !cart.waypoint) return;
        cart.waypoint = null;
        save();
        refreshPersonalMap();
      },
      cmapchart(d) {
        const record = validSession(d, 'shop');
        if (record && near(record.e, 'cartographer')) openChart(startSession('chart', record.e));
      },
      cmaphunt(d) {
        const record = validSession(d, 'shop');
        if (record && HuntCharts.enabled(record.e.r) && adapter.huntProfile && near(record.e, 'cartographer')) openHunts(startSession('hunt', record.e));
      },
      cmaphuntback(d) {
        const record = validSession(d, 'hunt');
        if (record && near(record.e, 'cartographer')) shop(record.e);
      },
      cmaphuntwaypoint(d) {
        const record = validSession(d, 'hunt');
        if (!record || !near(record.e, 'cartographer')) return;
        const site = huntSites(record.e.r).find(p => p.id === d.id);
        if (!site) return;
        current().waypoint = {id:site.id};
        save();
        session = null;
        close();
        world();
        toast('Waypoint set for '+site.name+'.');
      },
      cmapbuy(d) {
        const record = validSession(d, 'shop');
        if (!record || !near(record.e, 'cartographer')) return;
        const cart = current(), s = state(), r = record.e.r, quote = C.quoteMap(cart, r, s.gold, record.e.r);
        if (!quote.ok) return;
        s.gold -= quote.cost;
        cart.maps[r] = true;
        revision++;
        save();
        toast('Bought the ' + name(r) + ' map.');
        openShop(record.e, record);
      },
      cmapbuyatlas(d) {
        const record = validSession(d, 'shop');
        if (!record || !near(record.e, 'cartographer')) return;
        const s = state(), a = account(), quote = C.quoteAtlas(current(), s.gold, record.e.r, !!(a.atlas && a.atlas.owned));
        if (!quote.ok) return;
        s.gold -= quote.cost;
        a.atlas = { owned: true, homeId: null };
        save();
        toast('Bought the Grand Atlas. Install it from a house panel.');
        openShop(record.e, record);
      },
      cmapinstall(d) {
        const record = validSession(d, 'house'), a = account();
        if (!record || !a.atlas || !a.atlas.owned) return;
        const h = (homes() || []).find(home => home === record.h);
        const e = record.e;
        if (!h || h.id === a.atlas.homeId || !e || e.hid !== h.id || !(near(e, 'myhome') || scene.cartographyInsideHome(h))) return;
        a.atlas.homeId = h.id;
        updateAtlas();
        session = null;
        save();
        close();
        toast('Grand Atlas installed in ' + h.name + '.');
      },
      cmaptravel(d) {
        if(scene.piloting?.())return toast('Land your skiff first.');
        if (!mapOpen()) return;
        const cart = current(), site = destination(d.id);
        if (C.canTravel(cart, site, { mode: 'regional', surface: surface(), blocked: blocked(), region: scene.region() })) moveTo(site);
      },
      cmapatlastravel(d) {
        if(scene.piloting?.())return toast('Land your skiff first.');
        const record = validSession(d, 'atlas');
        if (!record || !goodAtlas(record)) return;
        const site = destination(d.id), h = installedHome();
        if (C.canTravel(current(), site, { mode: 'atlas', surface: surface(), blocked: blocked(), houseId: record.h.id, installedHouseId: h.id })) moveTo(site);
      }
    };
    function charterHome() {
      const site = publicDestination('boat-dock:1'), cart = current();
      if (!site || !cart) return false;
      const previous = cart.waypoint;
      cart.waypoint = {id:site.id};
      if (save()) return true;
      cart.waypoint = previous;
      return false;
    }

    return { map, dungeon, fieldChart, centerField, zoomChart, bindInput, shop, chart, atlas, houseHTML, atlasCustody, ownedRegions,
      selectOwnedRegion, snapshot, visual, moved, restore, guide, actions, charterHome };
  }

  return { create };
})();
