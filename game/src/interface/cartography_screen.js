/* Cartography screens, save bridge and interaction sessions. Scene provides the live world. */
const CartographyScreen = (() => {
  const C = Cartography, regions = [1, 2, 3, 4, 5, 6, 7, 8];
  const labels = { town:'Town', stairs:'Dungeon entrance', poi:'Landmark', fish:'Fishing water', ferry:'Ferry quay',
    home:'Homestead', lair:'Lair', hunt:'Wilderness hunt', service:'Business', errand:'Errand', roam:'Local resident', room:'Chamber',
    dtravel:'Stairs or passage', dcache:'Cache', chest:'Chest', ltable:'Travel note', keeper:'Keeper',
    dlever:'Lever', dsecret:'Hidden passage', lieutenant:'Seal bearer' };
  const siteType = site => site.bankGuide?'Fishing bank · Look for green water':({personalboat:site.charter?'Chartered skiff':site.id.startsWith('personal-launch:')?'Launch point':'Owned boat',boatdock:'Boat seller',sailingsite:'Sailing destination'}[site.kind]) || site.danger || ServicePlaces.types[site.type]?.name || labels[site.kind] || 'Place';

  function create(adapter) {
    const { state, account, scene, region, save, toast, world, blocked, close, homes } = adapter;
    let active, activeAccount, mask = C.createMask(), revision = 0, dirty = false, saveTimer = null;
    let selected = 0;
    let mapAvailability = '';
    const availableMaps = cart => Object.fromEntries(regions.filter(r=>C.hasMap(cart,r)).map(r=>[r,true]));
    const availabilityKey = cart => regions.map(r=>Number(C.hasMap(cart,r))).join('')+Number(!!state()?.blackwakeKnown);
    let rasterRevision = -1;
    const rasters = new Map();
    const name = r => region(r).name;
    const boatSites = () => scene.ownedBoatSites?.() || [];
    const publicCatalogue = (boats = boatSites()) => [...scene.cartographyCatalogue(), ...boats].filter(C.isPublicDestination);
    function catalogue() {
      const boats = boatSites();
      return [...publicCatalogue(boats), ...boats.filter(C.isPersonalBoatDestination),
        ...scene.cartographyCatalogue().filter(s=>s.kind==='tradeStall')];
    }
    const destination = id => catalogue().find(site => site.id === id);
    const publicDestination = id => publicCatalogue().find(site => site.id === id);
    const knownDestination = (id, cart) => {
      if(id?.startsWith('field:')&&state().fieldWaypoint?.id===id)return state().fieldWaypoint;
      const site = destination(id);
      if (site && (visible(site, cart)||cart.waypoint?.id===id&&townBusiness(site))) return site;
      return recordedLandmarks(catalogue()).find(p => p.id === id);
    };
    const surface = () => !!scene.pos() && !scene.inDungeon() && !scene.inHall() && !(scene.inInterior && scene.inInterior());

    function current() {
      const s = state(), a = account();
      if (s === active && a === activeAccount) {
        const key = availabilityKey(s?.cartography);
        if (key !== mapAvailability) {
          mapAvailability = key;
          revision++;
        }
        return s && s.cartography;
      }
      active = s; activeAccount = a; selected = 0;
      revision++;
      dirty = false;
      if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
      if (!s) { mask = C.createMask(); return null; }
      const legacy = s.cartography == null;
      s.cartography = C.normalize(s.cartography);
      mapAvailability = availabilityKey(s.cartography);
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
      if(dirty)remember();
      return changed;
    }
    function remember(){
      if(!current())return;
      dirty=true;
      if (saveTimer === null) {
        const expected = active, expectedAccount = activeAccount;
        saveTimer = setTimeout(() => {
          saveTimer = null;
          if (state() === expected && account() === expectedAccount && dirty) save();
        }, 1500);
      }
    }

    function snapshot() {
      const cart = current();
      if (cart && dirty) { cart.explored = C.encode(mask); dirty = false; }
      if (saveTimer !== null) { clearTimeout(saveTimer); saveTimer = null; }
      return cart;
    }

    function visual() {
      const cart = current();
      return { mask, maps: availableMaps(cart), revision };
    }

    function installedHome() {
      const atlas = account() && account().atlas;
      return atlas && atlas.owned === true && !atlas.bankedBy && !atlas.bankEntry && atlas.homeId && (homes() || []).find(h => h.id === atlas.homeId);
    }
    function atlasCustody() {
      const atlas = account()?.atlas;
      return atlas?.owned === true && !atlas.bankedBy && !atlas.bankEntry ? {home:installedHome()||null} : null;
    }

    function ownedRegions() {
      const cart=current();
      return regions.filter(r=>C.hasMap(cart,r));
    }

    function selectOwnedRegion(r) {
      if(!C.hasMap(current(),r))return false;
      selected=r;
      return true;
    }

    function restore() {
      current();
      scene.cartographyAtlas(installedHome() || null);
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

    function townBusiness(site){
      return (site.kind==='service'||site.kind==='tradeStall')&&
        (site.r===scene.region()||state().been?.[site.r])&&scene.blackwakePlaceVisible?.(site.x,site.y)!==false;
    }
    function visible(site, cart, preview = 0) {
      if(site.kind==='tradeStall')return false;
      if(scene.blackwakePlaceVisible?.(site.x,site.y)===false)return false;
      if(site.kind==='personalboat')return !preview||site.r===preview;
      if(site.kind==='service')return !!(state().services&&state().services[site.id])&&(!preview||site.r===preview);
      // Visiting the corresponding offshore island reveals a farther bearing.
      // A map-shop preview alone never reveals expedition destinations.
      if(site.expedition){
        if(preview)return false;
        if(C.exploredAt(mask,site.x,site.y))return true;
        return !!site.lead&&C.exploredAt(mask,...site.lead);
      }
      if(site.bankGuide&&!preview&&site.r===scene.region())return true;
      if (preview && site.r !== preview) return false;
      if (['hunt','sailingsite'].includes(site.kind) && cart.waypoint?.id === site.id) return true;
      const s = state();
      return (site.kind==='stairs'&&!!(s.knownEntrances?.[site.r]||s.dungeons?.[site.r])) || C.exploredAt(mask, site.x, site.y) ||
        (site.kind === 'poi' && !!(s.poi && s.poi[site.id] || s.known && s.known[site.r])) ||
        (site.kind === 'fish' && !!(s.fishd && s.fishd[site.id] || s.known && s.known[site.r]));
    }

    function recordedLandmarks(publicSites) {
      const s = state(), publicIds = new Set(publicSites.map(p => p.id));
      const saved = scene.sites().filter(p => !publicIds.has(p.id) && (
        p.kind === 'poi' && (s.poi?.[p.id] || s.known?.[p.r]) || p.kind === 'lair' && s.lairs && s.lairs[p.id] ||
        p.kind === 'home' && s.known && s.known[p.r]));
      const targets = Object.values(s.er && s.er.a || {}).map(job => {
        const id = job.type === 'deliver' ? job.to : job.type === 'find' && !job.found ? job.at : job.id;
        const site = publicSites.find(p => p.id === id && p.kind === 'poi') ||
          scene.sites().find(p => p.id === id);
        return site ? { ...site, kind: 'errand' } : null;
      }).filter(Boolean);
      const owned = (homes() || []).filter(h=>scene.blackwakePlaceVisible?.(h.x,h.y)!==false)
        .map(h => ({ id: 'owned-' + h.id, r: h.r, x: h.x, y: h.y, kind: 'home', name: h.name }));
      return Array.from(new Map(saved.concat(owned, targets).map(p => [p.id, p])).values());
    }

    function raster(bounds, preview, cart) {
      if (rasterRevision !== revision) { rasters.clear(); rasterRevision = revision; }
      const key = `${preview}:${bounds.join(',')}`;
      if (rasters.has(key)) return rasters.get(key);
      const source = scene.cartographyMap(mask, availableMaps(cart), preview, revision);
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

    function fieldChart(shading){
      const w=C.width,h=C.height;
      const url=raster([0,0,w,h],0,current());
      const at=(x,y)=>'left:'+100*(x+.5)/w+'%;top:'+100*(y+.5)/h+'%';
      const image='<img alt="Chart of Brasswake" src="'+url+'" draggable="false">';
      const shade=shading?'<img class="field-range" alt="Known habitat" src="'+shading+'" draggable="false">':'';
      const pos=surface()&&scene.pos();
      const here=pos?'<i class="me" style="'+at(...pos)+'" title="You are here"></i>':'';
      return zoomChart(image+shade+here,w,h,'field','field-chart');
    }
    function centerField(frame,x,y) {
      if(!frame||!Number.isFinite(x)||!Number.isFinite(y))return;
      setZoom(frame,3);
      const viewport=frame.querySelector('.cmap-viewport'),layer=frame.querySelector('.cmap-layer');
      viewport.scrollLeft=layer.clientWidth*(x+.5)/C.width-viewport.clientWidth/2;
      viewport.scrollTop=layer.clientHeight*(y+.5)/C.height-viewport.clientHeight/2;
    }
    function zoomChart(content, w, h, mode, css = '') {
      return `<div class="wmap cmap-frame ${css}" style="aspect-ratio:${w}/${h};--chart-ratio:${w/h}" data-mode="${mode}">
        <div class="cmap-viewport"><div class="cmap-layer">${content}</div></div>
        <div class="cmap-zoom" role="group" aria-label="Map zoom"></div></div>`;
    }

    function near(e, kind, inside = false) {
      if (!e || e.kind !== kind || !surface() || !scene.ents().includes(e)) return false;
      if (kind==='cartographer' && adapter.counterReach) return adapter.counterReach(e);
      const [x, y] = scene.pos(), distance = Math.abs(e.x - x) + Math.abs(e.y - y);
      return distance <= (inside ? 2 : 1);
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

    function goodAtlas(record) {
      const h = installedHome();
      return h && record.h && h.id === record.h.id && near(record.e, 'homeatlas', true) && scene.cartographyInsideHome(h) && C.allMaps(current(),C.hasMap);
    }

    function moveTo(site) {
      if (!Array.isArray(site.at)) return;
      const at = scene.safePosition(site.at, site.r);
      if (!at || at[0] !== site.at[0] || at[1] !== site.at[1]) { toast('The approach is blocked. Try again shortly.'); return; }
      const s = state();
      close();
      scene.load(at, site.r);
      s.pos = scene.pos();
      s.region = scene.region();
      s.been[s.region] = 1;
      selected = 0;
      reveal(s.pos);
      if (s.cartography.waypoint && s.cartography.waypoint.id === site.id) s.cartography.waypoint = null;
      if (adapter.afterTravel) adapter.afterTravel();
      save();
      world();
      toast('Arrived at ' + site.name + '.');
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
      const mark = frame.querySelector('[data-map-pin][aria-expanded=true]');
      placeMarkerCard(frame, mark, frame.closest('.menu-ui-content'));
    }
    function placeMarkerCard(frame, mark, panel) {
      const card = frame.querySelector('.cmap-popover');
      if (!card || card.hidden || !mark || !panel) return;
      const viewport = frame.querySelector('.cmap-viewport').getBoundingClientRect();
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
    function mountCompanionChart(frame, records = [], selectRecord) {
      if (!frame) return;
      const doc = frame.ownerDocument;
      const tools = frame.querySelector('.cmap-zoom');
      const layer = frame.querySelector('.cmap-layer');
      const controls = new Set();
      const makeButton = (parent, text, label, click) => {
        const control = doc.createElement('button');
        control.type = 'button';
        control.textContent = text;
        control.setAttribute('aria-label', label);
        control.addEventListener('click', click);
        controls.add(control);
        parent.append(control);
        return control;
      };
      const done = makeButton(tools, 'Done', 'Done', () => {
        setZoom(frame, 0);
        zoomIn.focus({ preventScroll: true });
      });
      done.className = 'cmap-done';
      const turn = delta => setZoom(frame, Math.max(0, Math.min(zoomLevels.length - 1, (+frame.dataset.zoom || 0) + delta)));
      const zoomOut = makeButton(tools, '−', 'Zoom out', () => turn(-1));
      zoomOut.dataset.step = '-1';
      zoomOut.disabled = true;
      const zoomIn = makeButton(tools, '+', 'Zoom in', () => turn(1));
      zoomIn.dataset.step = '1';
      records.forEach((rows, index) => {
        const { x, y } = rows[0].site;
        const seen = rows.every(row => row.kind === 'seen');
        const pin = makeButton(layer, rows.length > 1 ? rows.length : seen ? '○' : '◆',
          'Open ' + rows.length + ' personal records at ' + Math.round(x) + ', ' + Math.round(y),
          () => selectRecord(index));
        pin.className = 'field-pin ' + (seen ? 'seen' : 'done');
        pin.style.left = 100 * (x + .5) / C.width + '%';
        pin.style.top = 100 * (y + .5) / C.height + '%';
      });
      return controls;
    }
    function bindInput() {
      const inMapPanels = (event, listener, options) => {
        for (const id of ['view', 'sheet-body']) document.getElementById(id).addEventListener(event, listener, options);
      };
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

    function shopFacts(entity) {
      if (blocked() || !near(entity, 'cartographer')) return null;
      const cart = current(), gold = state().gold, r = entity.r;
      const chart = C.quoteMap(cart, r, gold, r);
      const atlas = r === 8 ? C.quoteAtlas(cart, gold, r, !!account().atlas?.owned) : null;
      return { r, gold, chart, atlas, regionName: name(r), hunting: HuntCharts.enabled(r) && !!adapter.huntProfile };
    }

    function installAtlas(home, entity) {
      const atlas = account()?.atlas, h = (homes() || []).find(candidate => candidate === home);
      if (!h || !atlasCustody() || h.id === atlas.homeId || blocked() || entity?.hid !== h.id ||
          !(near(entity, 'myhome') || scene.cartographyInsideHome(h))) {
        return { status: 'rejected', reason: 'The atlas cannot be installed here.' };
      }
      if (!scene.cartographyAtlas(h)) {
        return { status: 'rejected', reason: 'The atlas room is not available at this house.' };
      }
      atlas.homeId = h.id;
      save();
      toast('Grand Atlas installed in ' + h.name + '.');
      return { status: 'committed', changes: { atlasHomeId: h.id } };
    }

    function purchase(entity, id) {
      const live = shopFacts(entity);
      if (!live) return { status: 'rejected', reason: 'Speak to the cartographer again.' };
      const atlas = id === 'grand-atlas';
      const quote = atlas ? live.atlas : id === 'region-' + live.r ? live.chart : null;
      if (!quote?.ok) return { status: 'rejected', reason: 'This map cannot be purchased.' };
      const owner = atlas ? account() : current().maps, key = atlas ? 'atlas' : live.r;
      const previous = owner[key];
      state().gold -= quote.cost;
      owner[key] = atlas ? { owned: true, homeId: null } : true;
      if (!save()) {
        state().gold = live.gold;
        if (previous === undefined) delete owner[key];
        else owner[key] = previous;
        return { status:'rejected', reason:'Could not save the purchase.' };
      }
      revision++;
      toast(atlas ? 'Bought the Grand Atlas. Install it from a house panel.' : 'Bought the ' + live.regionName + ' map.');
      return { status: 'committed', changes: { spent: quote.cost, purchaseId: id } };
    }

    function huntFacts(entity, discipline) {
      if (blocked() || !near(entity, 'cartographer') || !HuntCharts.enabled(entity.r) || !adapter.huntProfile) return null;
      const r = entity.r, cart = current();
      const profile = HuntCharts.profile(state(), adapter.huntProfile(), discipline);
      const sites = HuntCharts.selectSites(profile, r, huntSites(r));
      const marked = profile.mark ? HuntCharts.numerals[profile.mark] : 'None';
      const concepts = Learning.regionConcepts(r);
      const ready = concepts.filter(id => Learning.ready(profile.learning, id)).length;
      const note = [
        HuntCharts.disciplines[profile.discipline] + ' ' + profile.skill,
        'Highest Trial mark ' + marked,
        ready + ' of ' + concepts.length + ' local SQL concepts ready'
      ].join(' · ');
      const preparation = [
        !profile.matches && profile.level ? 'Equip a weapon that uses your chosen discipline before challenging stronger quarry.' : '',
        profile.techniques.length ? 'Learned techniques within reach · ' + profile.techniques.join(', ') : '',
        !profile.supplied ? 'Bring bandages or potions for the return.' : ''
      ].filter(Boolean).join(' ');
      return { title: 'Where can I hunt?', regionName: name(r), advice: HuntCharts.advice(r, profile, sites),
        note: [note, preparation].filter(Boolean).join(' · '),
        disciplines: Object.entries(HuntCharts.disciplines).map(([id, label]) => ({
          id, label, selected: id === profile.discipline, equipped: id === profile.equipped
        })),
        sites: sites.map(site => {
          const guidance = HuntCharts.guidance(profile, site.quarry);
          const detail = [guidance.risk, guidance.practice, guidance.sql,
            site.kind === 'stairs' ? HuntCharts.keeperAdvice(r) : ''].filter(Boolean).join(' · ');
          return { id: site.id, name: site.name, kind: site.role,
            danger: site.danger || 'Wilderness · ' + HuntCharts.labels(site.quarry[0].dangerCircle),
            quarry: site.quarry.map(animal => animal.name), detail, active: cart.waypoint?.id === site.id };
        }) };
    }

    function markHunt(entity, discipline, id) {
      const offer = huntFacts(entity, discipline)?.sites.find(site => site.id === id);
      if (!offer || offer.active) return { status: 'rejected', reason: 'Choose an available hunting ground.' };
      const cart = current();
      const previous = cart.waypoint;
      cart.waypoint = { id };
      if (!save()) {
        cart.waypoint = previous;
        return { status: 'rejected', reason: 'Could not save the waypoint.' };
      }
      toast('Waypoint set for ' + offer.name + '.');
      return { status: 'committed', changes: { waypointId: id } };
    }

    // Keep one viewport-sized surface. Pan and pinch reuse the same terrain
    // until the camera needs another buffered neighborhood.
    const colors={creatures:'#ffc064',plants:'#8af38f',fishing:'#53dfff',birds:'#e9b3ff'};
    const glyphs={creatures:'A',plants:'F',fishing:'≈',birds:'B'};
    let miniCache;
    const atlas=()=>FieldJournal.atlas(state(),account().world);
    function habitatRows(data,codes){
      const actor=state(),rows=[];
      if(!codes){
        const journal=FieldJournal.baseline(actor);
        codes=new Set([...Object.keys(journal.pages),...Object.keys(data.heard).map(id=>'birds:'+id),
          ...Object.keys(journal.historical).map(id=>'fishing:'+id)]);
      }
      for(const code of codes){
        const [book,id]=code.split(':');
        const entry=FieldJournal.layerSpecies(book,id);
        if(!entry)continue;
        const info=FieldJournal.layerInfo(actor,book,id);
        if(info.status==='unrecorded')continue;
        let sites;
        rows.push({code,book,id,entry,info,get sites(){return sites??=scene.fieldRange(book,id,entry,info);}});
      }
      return rows;
    }
    // One buffered tile-resolution sheet per current viewport. Pan and walking
    // reuse it until the viewport crosses the buffer or knowledge changes.
    function shade(ctx,cache,bounds,detail,scale){
      const [l,t,r,b]=bounds;
      if(!cache.rows.length)return;
      if(detail&&(!cache.image||cache.l>l||cache.r<r||cache.t>t||cache.b<b)){
        const pad=cache.mini?8:24;
        cache.l=Math.max(0,Math.floor(l)-pad);cache.r=Math.min(C.width,Math.ceil(r)+pad);
        cache.t=Math.max(0,Math.floor(t)-pad);cache.b=Math.min(C.height,Math.ceil(b)+pad);
        const image=cache.image??=document.createElement('canvas');
        image.width=cache.r-cache.l;image.height=cache.b-cache.t;
        const g=image.getContext('2d');
        g.translate(-cache.l,-cache.t);
        cache.visible=[];
        for(const row of cache.rows){
          const sites=row.sites.filter(({at:[x,y]})=>x>=cache.l-22&&x<cache.r+22&&y>=cache.t-22&&y<cache.b+22);
          if(!sites.length)continue;
          cache.visible.push({book:row.book,sites});
          g.fillStyle=colors[row.book];
          scene.fieldRange(row.book,row.id,row.entry,row.info,{
            g,sites,bounds:[cache.l,cache.t,cache.r,cache.b]
          });
        }
      }
      if(detail&&!cache.visible.length)return;
      ctx.save();
      if(detail){
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(cache.image,cache.l,cache.t);
      }
      // Place a small upright label per screen group, including the count
      // when several areas overlap. It cannot intercept map gestures.
      const matrix=ctx.getTransform(),groups=new Map(),size=cache.mini?10:15*scale;
      for(const row of detail?cache.visible:cache.rows)for(const {at:[x,y],estimate} of row.sites){
        if(x<l||x>=r||y<t||y>=b)continue;
        const u=matrix.a*x+matrix.c*y+matrix.e,v=matrix.b*x+matrix.d*y+matrix.f;
        const k=Math.floor(u/(size*1.7))+','+Math.floor(v/(size*1.7));
        if(groups.has(k))groups.get(k).count++;
        else groups.set(k,{u,v,estimate,book:row.book,count:1});
      }
      ctx.resetTransform();
      ctx.font='bold '+size+'px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.lineWidth=Math.max(2,size*.21);ctx.strokeStyle='#17202c';
      for(const {u,v,book,count,estimate} of groups.values()){
        const text=count>1?String(count):estimate?'?':glyphs[book];
        ctx.fillStyle=colors[book];ctx.strokeText(text,u,v);ctx.fillText(text,u,v);
      }
      ctx.restore();
    }
    function miniLayers(ctx,bounds){
      const actor=state();
      if(!actor?.habitatMap?.pins?.length||!surface())return;
      const data=atlas(),rev=FieldJournal.revision(actor);
      if(miniCache?.data!==data||miniCache.rev!==rev||miniCache.journal!==actor.fieldJournal)
        miniCache={data,rev,journal:actor.fieldJournal,mini:true,rows:habitatRows(data,data.pins)};
      shade(ctx,miniCache,bounds,true,1);
    }
    // The chart shares the actual terrain revision and visibility mask. Cache
    // only while this personal map is open, never in the household save.
    function waterLayer(ctx,cache,bounds,s,ratio){
      if(!cache.water)return;
      const survey=scene.waterSurvey?.();
      if(!survey)return;
      const [l,t,r,b]=bounds;
      const step=s>=2?1:4;
      if(!cache.sea||cache.step!==step||l<cache.left||r>cache.right||t<cache.top||b>cache.bottom){
        const pad=step*48;
        const x0=Math.max(0,Math.floor(l/step)*step-pad),y0=Math.max(0,Math.floor(t/step)*step-pad);
        const x1=Math.min(C.width,Math.ceil(r/step)*step+pad),y1=Math.min(C.height,Math.ceil(b/step)*step+pad);
        const sea=cache.sea??=document.createElement('canvas');
        sea.width=(x1-x0)/step;sea.height=(y1-y0)/step;
        Object.assign(cache,{left:x0,top:y0,right:x1,bottom:y1,step});
        const g=sea.getContext('2d');
        const tint=['','','#67bce475','#ef8d37ac','#c43e57be'];
        for(let y=y0;y<y1;y+=step)for(let x=x0;x<x1;x+=step){
          if(!C.exploredAt(mask,x,y))continue;
          const z=survey.sea(x,y);
          if(z<2)continue;
          g.fillStyle=tint[z];
          g.fillRect((x-x0)/step,(y-y0)/step,1,1);
        }
      }
      ctx.save();
      ctx.drawImage(cache.sea,cache.left,cache.top,cache.right-cache.left,cache.bottom-cache.top);
      const m=ctx.getTransform();
      ctx.resetTransform();
      ctx.font='bold '+Math.round(12*ratio)+'px sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.strokeStyle='#132733';ctx.lineWidth=3*ratio;
      const label=(x,y,text,color)=>{
        if(x<l||x>r||y<t||y>b||!C.exploredAt(mask,x,y))return;
        const u=m.a*(x+.5)+m.c*(y+.5)+m.e,v=m.b*(x+.5)+m.d*(y+.5)+m.f;
        const top=v-(text.length>1?19:11)*ratio;
        ctx.fillStyle=color;ctx.strokeText(text,u,top);ctx.fillText(text,u,top);
      };
      for(const line of survey.lines.values())for(const p of line.pools||[]){
        if(s<.7&&!p.boat)continue;
        if(s>=.7)label(p.x,p.y,s>=3?'Rapids':'≈','#ffad68');
        if(p.boat||s>=1.5)label(p.px,p.py,s>=2?p.boat?p.name+' · Boat only':'Pool':p.boat?'◆':'○',p.boat?'#ffe192':'#8ef5be');
      }
      ctx.restore();
    }
    function personalMap({camera, frame, viewport, layer, projection, axes, listen, events,
                          pins, cart, follow, active, recenter,overlay}) {
      const [a,b,c,d]=axes, det=a*d-b*c;
      const doc=frame.ownerDocument, win=doc.defaultView;
      const canvas=doc.createElement('canvas'), ctx=canvas.getContext('2d');
      canvas.setAttribute('aria-label','Map of Brasswake');
      viewport.prepend(canvas);
      const routes=layer.querySelector('.ferry-routes'), walker=layer.querySelector('.me');
      const marks=[...pins,...(walker?[walker]:[])].map(node=>({
        node, x:parseFloat(node.style.left)*projection.width/100,
        y:parseFloat(node.style.top)*projection.height/100,
        shop:node.classList.contains('cmap-service'),city:node.classList.contains('cmap-town')
      }));
      const plus=frame.querySelector('[data-step="1"]'),minus=frame.querySelector('[data-step="-1"]');
      let w,h,fit,ratio,tick=0,detail,overview,coast;
      const home=()=>{
        const [x,y]=surface()?scene.pos():Geography.towns[state().region];
        [camera.x,camera.y]=projection.point(x+.5,y+.5);
        camera.scale=3;
      };
      const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
      const screen=(x,y)=>[(d*x-c*y)/det,(a*y-b*x)/det];
      function terrain(s){
        const [x,y]=screen(camera.x+projection.left,camera.y+projection.top);
        const dx=(Math.abs(d)*w+Math.abs(c)*h)/(2*s*Math.abs(det));
        const dy=(Math.abs(b)*w+Math.abs(a)*h)/(2*s*Math.abs(det));
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.setTransform(a*s*ratio,b*s*ratio,c*s*ratio,d*s*ratio,
          (w/2-camera.x*s-projection.left*s)*ratio,(h/2-camera.y*s-projection.top*s)*ratio);
        const left=Math.max(0,x-dx),right=Math.min(C.width,x+dx);
        const top=Math.max(0,y-dy),bottom=Math.min(C.height,y+dy);
        if(right<=left||bottom<=top)return;
        if(s>=2 && dx<=185 && dy<=185){
          if(!detail||left<detail.l||right>detail.r||top<detail.t||bottom>detail.b){
            const reach=Math.max(108,Math.ceil(Math.max(dx,dy))+28);
            const l=Math.max(0,Math.floor(x)-reach),r=Math.min(C.width,Math.floor(x)+reach);
            const t=Math.max(0,Math.floor(y)-reach),b=Math.min(C.height,Math.floor(y)+reach);
            detail={l,r,t,b,image:scene.townChart([l,t,r,b],mask,availableMaps(cart),revision)};
          }
          const {image,l,t,r,b}=detail;
          ctx.drawImage(image,l,t,r-l,b-t);
        }else{
          overview ||= scene.cartographyMap(mask,availableMaps(cart),0,revision);
          if(overview&&s<.28&&!coast){
            coast=doc.createElement('canvas');
            coast.width=Math.ceil(C.width/4);coast.height=Math.ceil(C.height/4);
            const small=coast.getContext('2d');
            small.imageSmoothingQuality='high';
            small.drawImage(overview,0,0,coast.width,coast.height);
          }
          if(overview)ctx.drawImage(s<.28?coast:overview,0,0,C.width,C.height);
        }
        waterLayer(ctx,overlay,[left,top,right,bottom],s,ratio);
        shade(ctx,overlay,[left,top,right,bottom],s>=2&&dx<=185&&dy<=185,ratio);
      }
      function paint(){
        tick=0;
        if(!active()||!w||!h)return;
        const s=camera.scale=clamp(camera.scale,fit,16);
        for(const [axis,size,span] of [['x',projection.width,w],['y',projection.height,h]]){
          const edge=Math.min(size/2,span/(2*s));
          camera[axis]=clamp(camera[axis],edge,size-edge);
        }
        terrain(s);
        plus.disabled=s>=16;minus.disabled=s<=fit;
        frame.dataset.zoom=s.toFixed(3);
        const ox=w/2-camera.x*s,oy=h/2-camera.y*s;
        if(routes)routes.setAttribute('viewBox',[-ox/s,-oy/s,w/s,h/s].join(' '));
        const player=walker&&marks.at(-1);
        const placed=player?[{u:ox+player.x*s,v:oy+player.y*s,hw:8,hh:8}]:[];
        for(const {node,x,y,shop,city} of marks){
          const px=ox+x*s,py=oy+y*s;
          const priority=node===walker||node.classList.contains('waypoint');
          const show=px>=-12&&px<=w+12&&py>=-12&&py<=h+12&&
            (priority||(shop?s>=4:city?s<4:s>=.35));
          if(node.hidden===show)node.hidden=!show;
          if(!show)continue;
          let dx=0,dy=0;
          if(shop){
            const hw=node.classList.contains('paired')?25:16,hh=16;
            let clear=false;
            for(let dist=0;dist<=150&&!clear;dist+=7)for(let j=0;j<16;j++){
              dx=Math.round(dist*Math.cos(j*Math.PI/8));dy=Math.round(dist*Math.sin(j*Math.PI/8));
              const u=px+dx,v=py+dy;
              if(u<hw||v<hh||u>w-hw||v>h-hh||u>w-64&&v<170||
                placed.some(p=>Math.abs(p.u-u)<p.hw+hw+3&&Math.abs(p.v-v)<p.hh+hh+3))continue;
              placed.push({u,v,hw,hh});clear=true;break;
            }
            if(!clear){node.hidden=true;continue;}
            node.style.marginLeft=dx+'px';node.style.marginTop=dy+'px';
            node.style.setProperty('--leader',Math.hypot(dx,dy)+'px');
            node.style.setProperty('--angle',Math.atan2(-dy,-dx)+'rad');
          }
          node.style.left=px+'px';node.style.top=py+'px';
        }
        follow();
      }
      const schedule=()=>{if(!tick)tick=win.requestAnimationFrame(paint);};
      overlay.paint=schedule;
      function resize(){
        w=viewport.clientWidth;h=viewport.clientHeight;
        if(!w||!h)return;
        ratio=Math.min(2,win.devicePixelRatio||1,1500/Math.max(w,h));
        canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
        const whole=camera.scale===fit&&fit;
        fit=Math.min(w/projection.width,h/projection.height);
        if(!camera.scale&&camera.focus){
          [camera.x,camera.y]=projection.point(...camera.focus);
          camera.scale=5;
        }else if(!camera.scale&&camera.survey){
          const [l,t,r,b]=camera.survey;
          [camera.x,camera.y]=projection.point((l+r)/2,(t+b)/2);
          const area=C.projection(camera.survey,axes);
          camera.scale=Math.min(w/area.width,h/area.height);
        }else if(!camera.scale)home();
        else if(whole)camera.scale=fit;
        schedule();
      }
      const observer=new win.ResizeObserver(resize);
      observer.observe(viewport);
      events.push(()=>{observer.disconnect();win.cancelAnimationFrame(tick);});
      resize();
      const zoomAt=(next,[x,y]=[w/2,h/2])=>{
        const s=clamp(next,fit,16);
        camera.x+=(x-w/2)*(1/camera.scale-1/s);
        camera.y+=(y-h/2)*(1/camera.scale-1/s);
        camera.scale=s;schedule();
      };
      recenter(()=>{home();schedule();});
      const pointers=new Map();
      let moved=false;
      const gesture=()=>{
        const [p,q]=pointers.values();
        return q?[(p[0]+q[0])/2,(p[1]+q[1])/2,Math.max(1,Math.hypot(p[0]-q[0],p[1]-q[1]))]:[...p,1];
      };
      const point=e=>{const rect=viewport.getBoundingClientRect();return [e.clientX-rect.left,e.clientY-rect.top];};
      listen(viewport,'pointerdown',e=>{
        if(!active()||e.button>0||pointers.size>=2)return;
        if(!pointers.size)moved=false;
        const p=point(e);p.start=p.slice();pointers.set(e.pointerId,p);
        if(pointers.size===2)moved=true;
        if(!e.target.closest('button'))viewport.setPointerCapture(e.pointerId);
      });
      listen(viewport,'pointermove',e=>{
        const last=pointers.get(e.pointerId);
        if(!last||!active())return;
        const p=point(e);p.start=last.start;
        if(!moved&&Math.hypot(p[0]-p.start[0],p[1]-p.start[1])<5)return;
        moved=true;
        if(!viewport.hasPointerCapture(e.pointerId))viewport.setPointerCapture(e.pointerId);
        const [x,y,span]=gesture();
        pointers.set(e.pointerId,p);
        const [nx,ny,next]=gesture();
        camera.x+=(x-nx)/camera.scale;camera.y+=(y-ny)/camera.scale;
        zoomAt(camera.scale*next/span,[nx,ny]);
      });
      for(const type of ['pointerup','pointercancel','lostpointercapture'])
        listen(viewport,type,e=>{if(e.target===viewport||type!=='lostpointercapture')pointers.delete(e.pointerId);});
      listen(viewport,'click',e=>{if(moved&&e.detail){e.stopPropagation();e.preventDefault();}},true);
      listen(viewport,'wheel',e=>{
        if(!active())return;
        e.preventDefault();zoomAt(camera.scale*Math.pow(1.6,-Math.sign(e.deltaY)),point(e));
      },{passive:false});
      return delta=>{if(!camera.scale)resize();zoomAt(camera.scale*Math.pow(1.8,delta));};
    }

    function includesTile(bounds, x, y) {
      const [left, top, right, bottom] = bounds;
      return x >= left && x < right && y >= top && y < bottom;
    }

    function drawSketch(parent, { townX, townY, shipX, shipY, width, height, left, top, land }) {
      const make = (host, tag, fields, text) => {
        const node = host.ownerDocument.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key, value] of Object.entries(fields)) node.setAttribute(key, value);
        if (text) node.textContent = text;
        host.append(node);
        return node;
      };
      const image = make(parent, 'svg', { viewBox: [left, top, width, height].join(' '),
        role: 'img', 'aria-label': 'A rough sketch of the southern coast, the Marigold offshore, and Tallyport' });
      make(image, 'rect', { x: left, y: top, width, height, fill: '#d6dfd8' });
      make(image, 'path', { d: land, fill: '#b4a275', 'data-sketch-land': '' });
      make(image, 'path', { d: 'M' + shipX + ' ' + shipY + ' Q' + (shipX + 20) + ' ' + (townY + 4) + ' ' + townX + ' ' + townY,
        fill: 'none', stroke: '#5c7580', 'stroke-width': 2.5, 'stroke-dasharray': '6 5' });
      make(image, 'path', { d: 'M' + (shipX - 8) + ' ' + (shipY + 5) + 'l8-17 8 17z', fill: '#fff9df', stroke: '#4b5d66' });
      make(image, 'circle', { cx: townX, cy: townY, r: 5, fill: '#8f5b13', 'data-sketch-town': '' });
      make(image, 'text', { x: townX + 10, y: townY - 8, fill: '#352e20', 'font-size': 17 }, 'Tallyport');
      make(image, 'text', { x: shipX - 33, y: shipY + 24, fill: '#354e5c', 'font-size': 16 }, 'Marigold');
      make(image, 'text', { x: left + 14, y: top + 22, fill: '#4b5d66', 'font-size': 15 }, 'N ↑');
    }
    function workspace(kind, entity, id, complete, lookup) {
      current();
      const actor = state(), owner = account(), worldId = owner?.world;
      const chartReach = () => ['cartographer', 'regionchart'].includes(entity?.kind) &&
        near(entity, entity.kind, entity.kind === 'regionchart') && C.price(entity.r);
      const house = kind === 'atlas' ? installedHome() : null;
      const usable = () => state() === actor && account() === owner && owner?.world === worldId &&
        (kind === 'personal' || !blocked() && (kind === 'chart' ? chartReach() :
          kind === 'atlas' && entity?.kind === 'homeatlas' && goodAtlas({ e: entity, h: house })));
      if (!usable()) return null;
      let root, renderedRegion, active = false, zoom = 0, marker, query = '', sort = 'name';
      let regionId = kind === 'atlas' ? 0 : kind === 'chart' ? entity.r : selected || scene.region() || actor.region;
      const personal=kind==='personal',camera={};
      if(lookup)camera.focus=lookup.facts.center;
      if(personal&&selected&&!lookup){
        camera.survey=scene.cartographyBounds(selected);
        selected=0;
      }
      let mode=personal?'world':kind;
      const handlers = new WeakMap();
      const landmarkControls = new WeakSet();
      const events = [];
      const add = (parent, tag, cls, label) => {
        const node = parent.ownerDocument.createElement(tag);
        if (cls) node.className = cls;
        if (label != null) node.textContent = label;
        parent.append(node);
        return node;
      };
      const listen = (node, type, listener, options) => {
        node.addEventListener(type, listener, options);
        events.push(() => node.removeEventListener(type, listener, options));
      };
      const unload = () => {
        for (const off of events.splice(0)) off();
      };
      function button(parent, label, run, options = {}) {
        const control = add(parent, 'button', options.className ?? 'btn sm quiet', options.text ?? label);
        control.type = 'button';
        control.disabled = options.disabled === true;
        control.setAttribute('aria-label', label);
        if (options.pressed != null) control.setAttribute('aria-pressed', String(options.pressed));
        handlers.set(control, run);
        return control;
      }
      let expanded='',queryLayer='',showLayers=false,showWater=false;
      function layerControls({frame,layer,tools,pins,place,projection}){
        const data=atlas();
        const code=lookup?.code;
        const needed=showLayers||data.all.length?null:[...new Set([...data.filters,...data.pins,...(code?[code]:[])])];
        const rows=habitatRows(data,needed);
        const selected=row=>data.filters.includes(row.code)||data.all.includes(row.book);
        const overlay={rows:[]};
        const action=(host,label,run,options)=>{
          const node=button(host,label,run,{className:'habitat-action',...options});
          landmarkControls.add(node);
          return node;
        };
        const toggle=(a,key)=>a.includes(key)?a.filter(k=>k!==key):[...a,key];
        const change=(key,value)=>{
          const before=data[key];
          data[key]=value;
          if(save()===false){
            data[key]=before;toast('Could not save map settings.');
          }
          miniCache=null;
        };
        const pin=(host,row)=>{
          const pinned=data.pins.includes(row.code);
          const control=action(host,(pinned?'Unpin ':'Pin to map · ')+row.entry.name,()=>{
            change('pins',toggle(data.pins,row.code));
            refresh();
          },{pressed:pinned,text:pinned?'Unpin':host===frame?'Pin to map':'Pin',className:'habitat-pin'});
          return control;
        };
        if(lookup?.pins)lookup.facts.clusters.forEach((events,index)=>{
          const {x,y}=events[0].site;
          const seen=events.every(e=>e.kind==='seen');
          const control=action(layer,'Open '+events.length+' personal records at '+Math.round(x)+', '+Math.round(y),
            ()=>lookup.select(index),{className:'field-pin '+(seen?'seen':'done'),text:events.length>1?events.length:seen?'○':'◆'});
          place(control,x,y);
          pins.push(control);
        });
        const togglePanel=action(tools,'Map layers',()=>open(!showLayers),{text:'☷',className:'cmap-layer-button'});
        const panel=add(frame,'section','habitat-panel');
        panel.setAttribute('aria-label','Map layers');
        const heading=add(panel,'div','habitat-heading');
        action(heading,'Close map layers',()=>open(false),{text:'×'});
        action(heading,'Clear filters',()=>{
          showWater=false;
          const all=data.all;
          data.all=[];
          const previous=data.filters;
          change('filters',[]);
          if(data.filters===previous)data.all=all;
          refresh();
        });
        const list=add(panel,'div','habitat-list');
        function open(next){
          if(next&&!showLayers&&needed){
            showLayers=true;
            draw();
            return;
          }
          panel.hidden=!(showLayers=next);
          togglePanel.setAttribute('aria-expanded',String(next));
        }
        open(showLayers);
        listen(frame,'keydown',e=>{
          if(e.key==='Escape'&&showLayers){e.stopPropagation();open(false);}
        });
        listen(frame,'pointerdown',e=>{
          if(showLayers&&!panel.contains(e.target)&&!tools.contains(e.target))open(false);
        });
        function fill(){
          const scroll=list.scrollTop;
          list.replaceChildren();
          if(scene.waterSurvey){
            const row=add(list,'div','habitat-row');
            row.style.setProperty('--habitat','#77d3db');
            action(row,'Rapids and swell',()=>{showWater=!showWater;refresh();},{pressed:showWater});
            if(showWater)add(list,'small','','Explored water · Blue exposed, orange rough, red heavy swell. ≈ Rapids · ◆ Boat fishing · ○ Bank pool');
          }
          for(const [book,label] of Object.entries(FieldJournal.layers)){
            const items=rows.filter(r=>r.book===book).sort((a,b)=>a.entry.name.localeCompare(b.entry.name));
            const head=add(list,'div','habitat-row');
            head.style.setProperty('--habitat',colors[book]);
            const heading=action(head,label,()=>{
              expanded=expanded===book?'':book;queryLayer='';fill();
            },{text:(expanded===book?'▾ ':'▸ ')+label+' · '+items.length,
              pressed:items.some(selected)});
            heading.setAttribute('aria-expanded',String(expanded===book));
            if(items.length)action(head,'All known '+label.toLowerCase(),()=>{
              change('all',toggle(data.all,book));refresh();
            },{text:'All',pressed:data.all.includes(book)});
            if(expanded!==book)continue;
            if(book==='birds'&&!lookup)action(list,'Birdwatching',()=>adapter.birdBook());
            if(!items.length){add(list,'small','','No discoveries yet.');continue;}
            const search=add(list,'input');
            search.type='search';search.placeholder='Search '+label.toLowerCase();
            search.setAttribute('aria-label',search.placeholder);
            search.value=queryLayer;
            const results=add(list,'div');
            function filter(){
              results.replaceChildren();
              for(const row of items){
                if(!row.entry.name.toLowerCase().includes(queryLayer.trim().toLowerCase()))continue;
                const group=add(results,'div','habitat-row');
                const entry=action(group,row.entry.name,()=>{
                  if(data.all.includes(book)){
                    const before=data.all,previous=data.filters;
                    data.all=before.filter(b=>b!==book);
                    change('filters',[...new Set([...previous,...items.map(i=>i.code)])].filter(k=>k!==row.code));
                    if(data.filters===previous)data.all=before;
                  }else change('filters',toggle(data.filters,row.code));
                  if(selected(row)){
                    const at=row.sites[0]?.at;
                    if(!at)toast('No known location for '+row.entry.name+'.');
                    else{
                      [camera.x,camera.y]=projection.point(...at);
                      camera.scale=5;
                    }
                  }
                  refresh();
                },{pressed:selected(row)});
                const hint=adapter.layerHint(row);
                if(hint)add(entry,'small','',hint);
                pin(group,row);
              }
              if(!results.childElementCount)add(results,'small','','No matches.');
            }
            search.oninput=()=>{queryLayer=search.value;filter();};
            filter();
          }
          list.scrollTop=scroll;
        }
        function refresh(){
          overlay.image=null;
          overlay.water=showWater;
          overlay.rows=rows.filter(r=>r.code===code?lookup.range:selected(r)||data.pins.includes(r.code));
          togglePanel.classList.toggle('has-layers',!!(showWater||data.pins.length||data.filters.length||data.all.length));
          frame.querySelector(':scope > .habitat-pin')?.remove();
          const target=rows.find(r=>r.code===code);
          if(target)pin(frame,target);
          if(showLayers||!needed)fill();
          overlay.paint?.();
        }
        refresh();
        return overlay;
      }
      function facts() {
        const cart = current(), all = catalogue(), known = all.filter(site => visible(site, cart)||
          personal&&townBusiness(site));
        const visibleIds = new Set(known.map(site => site.id));
        const discovered = known.concat(recordedLandmarks(all).filter(site => !visibleIds.has(site.id)));
        const publicSites = publicCatalogue().filter(site =>
          (visibleIds.has(site.id) || site.kind==='hunt') &&
          (kind === 'chart' || site.kind !== 'hunt') &&
          (!site.expedition || kind!=='chart'&&visibleIds.has(site.id)));
        const r = mode === 'world' ? 0 : regionId;
        return { cart, r, sites: (kind === 'personal' ? discovered : publicSites)
          .filter(site => !r || site.r === r), regions: kind === 'atlas' ? [0, ...regions] :
            regions.filter(other => other === regionId || other === actor.region ||
              C.hasMap(cart, other) || known.some(site => site.r === other)) };
      }
      function travelAllowed(cart, site) {
        return C.canTravel(cart, site, kind === 'atlas'
          ? { mode: 'atlas', surface: surface(), blocked: blocked(), houseId: house?.id, installedHouseId: installedHome()?.id }
          : { mode: 'regional', surface: surface(), blocked: blocked(), region: scene.region() });
      }
      function updateWaypoint(id) {
        const live = facts(), site = live.sites.find(item => item.id === id);
        if (!site || blocked()) return;
        live.cart.waypoint = live.cart.waypoint?.id === id ? null : { id };
        save();
        if (kind === 'chart') complete?.('waypoint');
        else draw();
      }
      function travel(id) {
        const live = facts(), site = live.sites.find(item => item.id === id);
        if (!site || !travelAllowed(live.cart, site) || scene.piloting?.()) return;
        const from = scene.pos().slice();
        moveTo(site);
        const to = scene.pos();
        if (to && (to[0] !== from[0] || to[1] !== from[1])) complete?.('travel');
      }
      function switchView(nextMode, nextRegion = regionId) {
        mode = nextMode;
        regionId = nextRegion;
        zoom = 0;
        marker = null;
        draw();
      }
      function draw() {
        if (!root || !active || !usable()) return;
        unload();
        const { cart, r, sites, regions: selectable } = facts();
        const nameCounts = new Map();
        for (const site of sites) nameCounts.set(site.name, (nameCounts.get(site.name) || 0) + 1);
        const destinationLabel = site => nameCounts.get(site.name) > 1
          ? site.name + ' · ' + siteType(site) + ' · ' + name(site.r)
          : site.name;
        const paintKey = mode + ':' + r;
        const previous = renderedRegion === paintKey ? root.querySelector('.cmap-viewport') : null;
        const pan = previous ? [previous.scrollLeft, previous.scrollTop] : null;
        renderedRegion = paintKey;
        const town=personal, bounds=r&&scene.cartographyBounds(r)||[0,0,C.width,C.height];
        const visual={bounds,image:personal?'':raster(bounds,kind==='chart'?r:0,cart)};
        const axes = kind === 'personal' && scene.chartAxes ? scene.chartAxes() : [1, 0, 0, 1];
        const [a, b, c, d] = axes;
        const projection = C.projection(visual.bounds, axes);
        const place = (node, x, y) => {
          const [px, py] = projection.point(x + .5, y + .5);
          node.style.left = 100 * px / projection.width + '%';
          node.style.top = 100 * py / projection.height + '%';
        };
        root.replaceChildren();
        const reader = add(root, 'section', 'cmap-reader');
        reader.setAttribute('aria-label', kind === 'personal' ? 'Personal map' : 'Regional survey');
        const canSwitchRegion = kind !== 'chart' && selectable.length > 1 && mode !== 'world';
        if (canSwitchRegion) {
          const regions = add(reader, 'select');
          regions.setAttribute('aria-label', 'Region');
          regions.dataset.cmapRegion = 'true';
          for (const region of selectable) {
            const option = add(regions, 'option', '', region ? name(region) : 'World');
            option.value = region;
            option.selected = regionId === region;
          }
          listen(regions, 'change', () => {
            const next = Number(regions.value);
            if (!active || !usable() || !facts().regions.includes(next)) return;
            switchView(town ? 'region' : mode, next);
            root.querySelector('[data-cmap-region]')?.focus({ preventScroll: true });
          });
        }
        const frame = add(reader, 'div', 'wmap cmap-frame' + (r ? ' cmap-region' : '') + (town ? ' cmap-local' : ''));
        frame.dataset.mode = 'registered';
        if(!r)frame.classList.add('cmap-ocean');
        if(personal)frame.classList.add('cmap-continuous');
        frame.style.aspectRatio = projection.width + ' / ' + projection.height;
        frame.style.setProperty('--chart-ratio', projection.width / projection.height);
        frame.dataset.zoom = '0';
        const viewport = add(frame, 'div', 'cmap-viewport');
        const layer = add(viewport, 'div', 'cmap-layer');
        layer.style.aspectRatio = projection.width + ' / ' + projection.height;
        if (visual.image) {
          const image = add(layer, 'img');
          image.alt = r ? name(r) + (town ? ' town chart' : ' regional chart') : 'Chart of Brasswake';
          image.src = visual.image;
          image.draggable = false;
          if (b || c) {
            Object.assign(image.style, { position: 'absolute', left: -100 * projection.left / projection.width + '%',
              top: -100 * projection.top / projection.height + '%', width: 100 * projection.w / projection.width + '%',
              height: 100 * projection.h / projection.height + '%', transformOrigin: '0 0',
              transform: 'matrix(' + [a,b,c,d,0,0].join(',') + ')' });
          }
        }
        if (b || c) {
          const north = add(frame, 'span', 'cmap-north');
          north.setAttribute('aria-label', 'North');
          const arrow = add(north, 'i', '', '↑');
          arrow.setAttribute('aria-hidden', 'true');
          arrow.style.transform = 'rotate(' + Math.atan2(-c, d) + 'rad)';
          add(north, 'span', '', 'N');
        }
        let changeScale;
        const tools = add(frame, 'div', 'cmap-zoom');
        tools.setAttribute('role', 'group');
        tools.setAttribute('aria-label', 'Map zoom');
        const step = (label, delta) => {
          const control = button(tools, label, () => personal ? changeScale(delta) : updateZoom(zoom + delta), {
            disabled: delta < 0 && !zoom, text: delta < 0 ? '−' : '+'
          });
          control.dataset.step = delta;
          if(personal)landmarkControls.add(control);
        };
        const updateZoom = (next, anchor) => {
          zoom = Math.max(0, Math.min(zoomLevels.length - 1, next));
          setZoom(frame, zoom, anchor);
        };
        if(!personal)button(tools, 'Done', () => {
          updateZoom(0);
          tools.querySelector('[data-step="1"]').focus({ preventScroll: true });
        }, { className: 'cmap-done' });
        step('Zoom out', -1);
        step('Zoom in', 1);
        if (zoom) setZoom(frame, zoom);
        if (pan) viewport.scrollTo(...pan);
        if (!r && kind !== 'chart') {
          const ferrySites = new Set(sites.filter(site => site.kind === 'ferry').map(site => site.id));
          const routes = scene.ferries().filter(leg => leg.path?.length > 1 &&
            ['from', 'to'].every(side => ferrySites.has('ferry:' + leg.id + ':' + side)));
          if (routes.length) {
            const svg = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'ferry-routes');
            svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('viewBox', [0, 0, projection.width, projection.height].join(' '));
            svg.setAttribute('preserveAspectRatio', 'none');
            for (const route of routes) {
              const line = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'polyline');
              line.dataset.route = route.id;
              line.setAttribute('points', route.path.map(([x,y]) => projection.point(x + .5, y + .5).join(',')).join(' '));
              line.setAttribute('fill', 'none');
              line.setAttribute('stroke', '#b8d6de');
              line.setAttribute('stroke-width', '2');
              line.setAttribute('stroke-dasharray', '4 4');
              line.setAttribute('vector-effect', 'non-scaling-stroke');
              svg.append(line);
            }
            layer.append(svg);
          }
        }
        if (surface()) {
          const [x, y] = scene.pos();
          if (includesTile(visual.bounds, x, y)) {
            const walker = add(layer, 'i', 'me');
            walker.title = 'You are here';
            walker.setAttribute('role', 'img');
            walker.setAttribute('aria-label', 'You are here');
            place(walker, x, y);
          }
        }
        const placeCard = add(frame, 'div', 'cmap-popover');
        placeCard.setAttribute('role', 'group');
        placeCard.setAttribute('aria-label', 'Selected map place');
        const pins = [];
        function selectSite(site, pin) {
          marker = site.id;
          placeCard.replaceChildren();
          placeCard.hidden = false;
          for (const other of pins) other.setAttribute('aria-expanded', String(other === pin));
          add(placeCard, 'b', '', site.name);
          add(placeCard, 'small', '', site.types?.map(t=>ServicePlaces.types[t].name).join(' · ')||siteType(site));
          if(site.roles?.length)add(placeCard,'small','',site.roles.join(' · '));
          if(pin.classList.contains('prize'))add(placeCard,'small','','Rare horse available');
          button(placeCard, 'Close map place', () => {
            marker = null;
            placeCard.hidden = true;
            pin.setAttribute('aria-expanded', 'false');
            pin.focus({ preventScroll: true });
          }, { text: '×', className: 'cmap-popover-close' });
          const commands = add(placeCard, 'div', 'cmap-popover-actions');
          const isWaypoint = cart.waypoint?.id === site.id;
          if (!blocked()) button(commands, isWaypoint ? 'Clear waypoint' : 'Set waypoint',
            () => updateWaypoint(site.id), { pressed: isWaypoint });
          if (kind !== 'chart' && travelAllowed(cart, site)) button(commands, 'Travel', () => travel(site.id));
          placeMarkerCard(frame, pin, root);
        }
        placeCard.hidden = true;
        for (const site of sites) {
          if (!includesTile(visual.bounds, site.x, site.y)) continue;
          const townPin = site.kind === 'town' && !r;
          const service = ServicePlaces.types[site.type]||(town&&ServicePlaces.types[{boatdock:'boat',ferry:'ferry'}[site.kind]]);
          const css = townPin ? 'pin cmap-town' : service ? 'cmap-service' + (town ? '' : ' compact') : 'cmap-dot ' + site.kind;
          const capital = townPin && site.r === 8 ? ' · Capital' : '';
          const pin = button(layer, destinationLabel(site) + capital, () => selectSite(site, pin),
            { className: css + (cart.waypoint?.id === site.id ? ' waypoint' : ''), text: '' });
          if (townPin) {
            if(!personal)add(pin, 'b', '', site.r);
            add(pin, 'span', '', site.name + capital);
          }
          if (service) {
            const doc=root.ownerDocument;
            pin.append(ServicePlaces.image(doc,site.type||({boatdock:'boat',ferry:'ferry'})[site.kind]));
            if(town){
              const other=ServicePlaces.types[site.types?.[1]];
              if(other){
                pin.append(ServicePlaces.image(doc,site.types[1]));
                pin.classList.add('paired');
              }
              const prize=site.type==='stable'&&!site.id.startsWith('blackwake:')&&
                typeof Mounts!=='undefined'&&Mounts.market?.().region===site.r;
              if(prize)pin.classList.add('prize');
              const title=siteType(site)+(other?' · '+other.name:'');
              pin.setAttribute('aria-label',[...new Set([destinationLabel(site),title,...site.roles||[],prize?'Rare horse available':''].filter(Boolean))].join(' · '));
              add(pin,'span','',title);
            }
          }
          pin.dataset.mapPin = site.id;
          landmarkControls.add(pin);
          pin.setAttribute('aria-expanded', 'false');
          place(pin, site.x, site.y);
          pins.push(pin);
          if (marker === site.id) selectSite(site, pin);
        }
        if(personal){
          const overlay=layerControls({frame,layer,tools,pins,place,projection});
          changeScale=personalMap({camera,frame,viewport,layer,projection,axes,listen,events,pins,cart,overlay,
            active:()=>active&&root?.isConnected,
            recenter:run=>landmarkControls.add(button(tools,'Center on me',run,{text:'◎'})),
            follow:()=>{
              if(!marker)return;
              const pin=pins.find(node=>node.dataset.mapPin===marker);
              if(pin&&!pin.hidden)placeMarkerCard(frame,pin,root);
              else placeCard.style.visibility='hidden';
            }
          });
        } else {
          listen(viewport, 'scroll', () => {
            const marked = pins.find(node => node.dataset.mapPin === marker);
            if (marked) placeMarkerCard(frame, marked, root);
          }, { passive: true });
          const pointers = new Map();
          let pinchSpan;
          const span = () => {
            const [first, second] = pointers.values();
            return second && Math.hypot(first[0] - second[0], first[1] - second[1]);
          };
          viewport.style.touchAction = 'none';
          listen(viewport, 'pointerdown', event => {
            if (!active || !usable() || event.target.closest('button') || event.button > 0) return;
            viewport.setPointerCapture(event.pointerId);
            pointers.set(event.pointerId, [event.clientX, event.clientY]);
            pinchSpan = span();
          });
          listen(viewport, 'pointermove', event => {
            const previous = pointers.get(event.pointerId);
            if (!previous || !active || !usable()) return;
            pointers.set(event.pointerId, [event.clientX, event.clientY]);
            if (pinchSpan) {
              const distance = span();
              const ratio = distance / pinchSpan;
              if (ratio < .8 || ratio > 1.25) {
                updateZoom(zoom + (ratio > 1 ? 1 : -1));
                pinchSpan = distance;
              }
            } else viewport.scrollBy(previous[0] - event.clientX, previous[1] - event.clientY);
            const pin = pins.find(node => node.dataset.mapPin === marker);
            if (pin) placeMarkerCard(frame, pin, root);
          });
          for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            listen(viewport, type, event => {
              pointers.delete(event.pointerId);
              pinchSpan = span();
            });
          }
          listen(viewport, 'wheel', event => {
            if (!active || !usable()) return;
            if (zoom && !event.ctrlKey && !event.metaKey && (event.deltaX || event.shiftKey)) return;
            event.preventDefault();
            const rect = viewport.getBoundingClientRect();
            updateZoom(zoom - Math.sign(event.deltaY), [event.clientX - rect.left, event.clientY - rect.top]);
          }, { passive: false });
        }
        if(lookup){
          lookup.records(root);
          return;
        }
        if (kind === 'chart') add(root, 'p', '', 'Choose a waypoint to follow on foot, by ferry, or under sail.');
        if (kind === 'personal') add(root, 'p', 'cmap-map-guidance',
          'Pinch to zoom. Explore to add places to your map.');
        if (cart.waypoint && kind === 'personal') {
          const waypoint = add(root, 'div', 'row cmap-current-waypoint');
          const site = knownDestination(cart.waypoint.id, cart);
          add(waypoint, 'span', '', site ? 'Waypoint · ' + site.name : 'Waypoint unavailable');
          button(waypoint, 'Clear waypoint', () => {
            if (blocked()) return;
            cart.waypoint = null;
            save();
            draw();
          }, { text: 'Clear' });
        }
        const directory = add(root, 'section', 'cmap-directory');
        directory.setAttribute('aria-label', 'Destinations');
        const filter = add(directory, 'div', 'cmap-filters');
        const search = add(filter, 'input');
        search.type = 'search';
        search.setAttribute('aria-label', 'Search destinations');
        search.placeholder = 'Search destinations';
        search.value = query;
        const order = add(filter, 'select');
        order.setAttribute('aria-label', 'Sort destinations');
        for (const [key, label] of [['name', 'Name'], ['reverse', 'Name (Z–A)'], ['type', 'Type'], ['region', 'Region']]) {
          const option = add(order, 'option', '', label);
          option.value = key;
          option.selected = sort === key;
        }
        const list = add(directory, 'ul', 'goods cmap-destinations');
        const empty = add(directory, 'p', 'cap2 cmap-empty', 'No destinations match.');
        const rows = sites.map(site => ({ name: site.name, type: siteType(site), region: name(site.r) }));
        function fill() {
          list.replaceChildren();
          const matching = C.directoryRows(rows, query, sort).filter(row => !row.hidden);
          empty.hidden = matching.length > 0;
          for (const { index } of matching) {
            const site = sites[index], row = add(list, 'li', 'good');
            Object.assign(row.dataset, { mapDestination: site.id, ...rows[index] });
            const heading = add(row, 'div');
            add(heading, 'b', '', site.name);
            add(heading, 'small', '', rows[index].type + ' · ' + rows[index].region);
            const commands = add(row, 'div', 'row cmap-dest-actions');
            const selected = cart.waypoint?.id === site.id;
            const label = destinationLabel(site);
            const waypoint = button(commands, (selected ? 'Clear' : 'Set') + ' waypoint for ' + label, () => {
              updateWaypoint(site.id);
              if (kind === 'chart') return;
              root?.querySelector('[data-map-waypoint="' + CSS.escape(site.id) + '"]')?.focus({ preventScroll: true });
            }, { text: selected ? '◆' : '◇', disabled: blocked() });
            waypoint.dataset.mapWaypoint = site.id;
            landmarkControls.add(waypoint);
            if (kind !== 'chart' && travelAllowed(cart, site)) {
              button(commands, 'Travel to ' + label, () => travel(site.id), { text: 'Travel' });
            }
          }
        }
        listen(search, 'input', () => { query = search.value; fill(); });
        listen(order, 'change', () => { sort = order.value; fill(); });
        fill();
        if (kind !== 'personal') return;
        const info = region(regionId);
        const notes = add(root, 'details', 'cmap-region-notes');
        add(notes, 'summary', '', 'About ' + info.name);
        add(notes, 'p', '', info.blurb);
        if (info.teaches) add(notes, 'p', '', 'Teaches · ' + info.teaches);
        if (C.hasMap(cart, regionId)) add(notes, 'p', '', 'Travel is available within the region while you are there.');
        const quays = new Set(sites.filter(site => site.kind === 'ferry' && site.r === regionId).map(site => site.id));
        const crossings = scene.ferries().flatMap(leg => ['from', 'to'].filter(side => quays.has('ferry:' + leg.id + ':' + side))
          .map(side => leg[side === 'from' ? 'to' : 'from'].r));
        if (crossings.length) {
          add(notes, 'h3', '', 'Ferry destinations');
          const routes = add(notes, 'ul', 'tale plain');
          for (const destination of crossings) add(routes, 'li', '', name(destination) + ' · Free crossing');
        }
        if (adapter.sketch) {
          const sketch = add(root, 'details', 'cmap-region-notes');
          add(sketch, 'summary', '', "Tamsin's sketch");
          listen(sketch, 'toggle', () => {
            if (sketch.open && !sketch.querySelector('svg')) {
              drawSketch(sketch, adapter.sketch());
              add(sketch, 'p', '', 'This rough chart helped you find Tallyport. Walking adds places to your map. The sketch grants neither a survey nor fast travel.');
            }
          });
        }
        const jobs = adapter.errands?.() ?? [];
        if (jobs.length) {
          const errands = add(root, 'details', 'cmap-region-notes');
          add(errands, 'summary', '', 'Errands');
          const tasks = add(errands, 'ul', 'tale plain');
          for (const job of jobs) {
            const row = add(tasks, 'li', '', job.title);
            add(row, 'small', '', ' · ' + job.note);
            button(row, 'Drop errand: ' + job.title, () => {
              if (!blocked() && adapter.dropErrand(job.id)) draw();
            }, { text: 'Drop', disabled: blocked() });
          }
        }
        const houses = homes();
        if (houses.length) {
          const homeList = add(root, 'details', 'cmap-region-notes');
          add(homeList, 'summary', '', 'Your homes');
          const addresses = add(homeList, 'ul', 'tale plain');
          for (const home of houses) {
            const row = add(addresses, 'li', '', home.name + ' · ' + name(home.r));
            if (home.pad) button(row, 'Teleport to ' + home.name, () => {
              if (!blocked() && adapter.teleportHome(home.id) === true) complete?.('travel');
            }, { text: 'Teleport', disabled: blocked() });
            else add(row, 'small', '', ' · No teleport pad');
          }
        }
      }
      function click(event) {
        const control = event.target.closest?.('button');
        const run = control && handlers.get(control);
        if (!run || !root.contains(control)) return;
        event.stopPropagation();
        if (active && usable() && !control.disabled) run();
      }
      return {
        id,
        mount(element) {
          if (!usable()) return;
          root = element;
          active = true;
          root.addEventListener('click', click);
          draw();
        },
        landmarkInput() {
          if (kind !== 'personal' || !active || !usable() || !root?.isConnected) return null;
          const surface = root, waypoint = current().waypoint;
          return {
            surface, identity: waypoint ?? surface, input: 'native',
            replayTouchControl: (_entry, button) => active && usable() && root === surface &&
              current().waypoint === waypoint && landmarkControls.has(button) && handlers.has(button) &&
              surface.contains(button) && !button.disabled &&
              !button.closest('[hidden], [inert], [aria-disabled="true"]')
          };
        },
        suspend() { active = false; },
        resume() { if (usable()&&!active) { active = true; if(personal)draw(); } },
        redraw:draw,
        dispose() {
          active = false;
          root?.removeEventListener('click', click);
          unload();
          root = null;
        }
      };
    }

    function charterHome() {
      const site = publicDestination('boat-dock:1'), cart = current();
      if (!site || !cart) return false;
      const previous = cart.waypoint;
      cart.waypoint = {id:site.id};
      if (save()) return true;
      cart.waypoint = previous;
      return false;
    }

    return { fieldChart, centerField, zoomChart, bindInput, mountCompanionChart, atlasCustody, ownedRegions,
      selectOwnedRegion, snapshot, visual, moved, restore, hasPendingReveal:()=>dirty && state()===active && account()===activeAccount,
      guide, charterHome, workspace, shopFacts, huntFacts, purchase, markHunt, installAtlas,miniLayers,remember };
  }

  return { create };
})();
