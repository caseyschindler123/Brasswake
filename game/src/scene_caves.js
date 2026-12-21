  let cavePortalSprite;
  function cavePortalArt() {
    if (cavePortalSprite) return cavePortalSprite;
    const canvas = mk(32, 30), g = canvas.getContext('2d');
    const stone = g.createLinearGradient(0, 0, 0, 30);
    stone.addColorStop(0, '#9a9282');
    stone.addColorStop(.55, '#585650');
    stone.addColorStop(1, '#302c28');
    g.fillStyle = stone;
    g.beginPath();
    for (const [x, y] of [[1, 29], [4, 16], [8, 8], [15, 3], [24, 5], [30, 17], [31, 29]]) g.lineTo(x, y);
    g.fill();
    g.fillStyle = '#16151a';
    g.beginPath();
    g.moveTo(7, 29);
    g.lineTo(10, 16);
    g.lineTo(16, 10);
    g.lineTo(23, 12);
    g.lineTo(26, 21);
    g.lineTo(26, 29);
    g.fill();
    g.strokeStyle = '#c0b8a1';
    g.beginPath();
    g.moveTo(4, 26);
    g.lineTo(9, 13);
    g.lineTo(16, 6);
    g.stroke();
    return cavePortalSprite = { c: canvas, ax: 16, ay: 28 };
  }

  function fitCaveEntrances(surface) {
    surface.caves = CaveSites.fit(surface, (...step) => routeStepClear(surface,...step));
    for (const site of surface.caves.values()) {
      for (const end of site.endpoints) {
        const [x, y] = end.approach;
        addEnt(surface, { kind: 'caveEntry', x, y, r: site.region,
          caveId: site.id, endpointId: end.id, name: 'Cave mouth', solid: 0 });
      }
    }
  }

  function caveMap(site) {
    const w = site.rows[0].length, h = site.rows.length, count = w * h;
    const region = site.region, pal = world.pal.slice();
    pal[region] = { ...pal[region], fx: null, amb: .18, mt: '#25232a', g: '#68605a' };
    const m = { w, h, r: region, cave: site, pal, dungeon: false, t: new Uint8Array(count),
      b: new Uint8Array(count).fill(region), reg: new Uint8Array(count).fill(region),
      solid: new Uint8Array(count), o: new Uint8Array(count), occ: new Map(),
      props: [], blds: [], ents: [], lights: [], terr: [], chunks: new Map(), mini: mk(w, h) };
    const mini = m.mini.getContext('2d');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, wall = site.rows[y][x] === '#';
      m.solid[i] = Number(wall);
      m.t[i] = wall ? 9 : 0;
      mini.fillStyle = wall ? '#22212a' : '#80776b';
      mini.fillRect(x, y, 1, 1);
    }
    for (const end of site.endpoints) {
      const [x, y] = end.door;
      addEnt(m, { kind: 'caveExit', x, y, r: region, caveId: site.id,
        endpointId: end.id, name: 'Daylight', solid: 0 });
      m.lights.push({ x, y, r: 42 });
    }
    const habitat = site.ecology.find(entry => entry.category === 'taming');
    if (habitat) {
      m.ruralWildlifeSite = {
        id: site.id, region,
        resolve(r, species) {
          // This chamber has dry floor cells. Aquatic animals need an authored pool.
          const offset = ['a29', 'a31', 'a32'].indexOf(species);
          if (offset < 0 || r !== region) return null;
          const x = habitat.x - (offset % 2) * 2, y = habitat.y + Math.floor(offset / 2) * 2;
          return site.rows[y]?.[x] === '.' ? [x, y] : null;
        }
      };
    }
    return m;
  }

  function paintCaveChunk(m, g, x0, y0) {
    const caveStone = gpat('cave');
    const wallColors = ['#3d353b','#39363f','#413941'];
    const floorColors = ['#817265','#786e64','#7e736b'];
    for (let y = y0; y < Math.min(y0+CS,m.h); y++) {
      for (let x = x0; x < Math.min(x0+CS,m.w); x++) {
        const wall = m.solid[y*m.w+x], tones = wall ? wallColors : floorColors;
        const px = x*TS, py = y*TS, noise = rng(x*29173+y*93199+15);
        g.fillStyle = tones[Math.floor(noise()*tones.length)];
        g.fillRect(px,py,TS,TS);
        if (caveStone) {
          g.globalAlpha = wall ? .32 : .48;
          g.fillStyle = caveStone;
          g.fillRect(px,py,TS,TS);
          g.globalAlpha = 1;
        }
        for (let n = 0; n < 7; n++) {
          g.fillStyle = noise() < .5 ? '#b2a38d24' : '#211e2444';
          g.fillRect(px+noise()*(TS-2),py+noise()*(TS-1),1+noise()*2,1);
        }
        if (wall && m.cave.rows[y+1]?.[x] === '.') {
          const ledge = py+TS-5, offset = Math.floor(noise()*4);
          g.fillStyle = '#29272d';
          g.beginPath();
          g.moveTo(px,ledge);
          g.lineTo(px+6,ledge-offset);
          g.lineTo(px+TS,ledge-1);
          g.lineTo(px+TS,py+TS);
          g.lineTo(px,py+TS);
          g.fill();
          g.fillStyle = '#28242b60';
          g.fillRect(px,py+TS,TS,3);
        }
      }
    }
    return !!caveStone;
  }

  function caveState() {
    if (!map?.cave || !P) return null;
    return { v: 1, id: map.cave.id, end: map.caveEnd, layout: map.cave.layoutRevision, x: P.x, y: P.y };
  }

  function caveRecovery(state = caveState(), recovery = true) {
    return CaveSites.resolveReturn(state, world?.caves, (x, y) =>
      CaveSites.dry(world, x, y) && landmarkStepClear(world, x, y, x, y), recovery);
  }

  function restoreCave(state) {
    const resolved = CaveSites.restore(state, world?.caves);
    if (!resolved || !caveRecovery(state)) return false;
    const { site, end, position } = resolved;
    const local = caveMap(site);
    local.caveEnd = end.id;
    go(local, ...position);
    return true;
  }

  function enterCave(caveId, endpointId) {
    if (map !== world) return false;
    const site = world.caves.get(caveId), end = site?.endpoints.find(end => end.id === endpointId);
    if (!end) return false;
    return restoreCave({ v: 1, id: caveId, end: endpointId, layout: site.layoutRevision });
  }

  function caveExitPad(endpointId) {
    const state = caveState();
    return state && CaveSites.resolveReturn({ ...state, end: endpointId }, world.caves,
      (x, y) => CaveSites.dry(world, x, y) && landmarkStepClear(world, x, y, x, y), false, false);
  }

  function leaveCave(endpointId) {
    const at = caveExitPad(endpointId);
    if (!at) return false;
    go(world, ...at);
    return true;
  }

  function caveEcologySites() {
    return map?.cave?.ecology || [];
  }
