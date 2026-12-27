const CaveSites = (() => {
  const passage = [
    '#####################',
    '#####################',
    '####.....############',
    '##.........##########',
    '#............########',
    '#...............#####',
    '#......##..........##',
    '####..####..........#',
    '############........#',
    '################....#',
    '#####################',
    '#####################'
  ];
  const pocket = [
    '###############',
    '######.....####',
    '####.........##',
    '###...........#',
    '##............#',
    '##...........##',
    '##..##......###',
    '##.........####',
    '###......######',
    '###....########',
    '###############'
  ];

  // Survey centers guide placement. The final dry approach and blocking face
  // decide the exact location after roads, rocks and fixed scenery settle.
  const definitions = [
    { id: 'hw-pass', region: 7, kind: 'passage', survey: [[1440, 519], [1350, 550]] },
    { id: 'ke-pocket', region: 6, kind: 'pocket', survey: [[1515, 970]], category: 'forage' },
    { id: 'al-pocket', region: 8, kind: 'pocket', survey: [[972, 1010]], category: 'taming' },
    { id: 'ha-pocket', region: 3, kind: 'pocket', survey: [[1440, 1830]] }
  ];

  const waterSample = {};
  const steps = [[-1,0],[1,0],[0,-1],[0,1]];

  function dry(surface, x, y) {
    if (x <= 1 || y <= 1 || x >= surface.w - 2 || y >= surface.h - 2) return false;
    const i = y * surface.w + x;
    if (surface.solid[i] || surface.occ.has(i) || ![0, 1, 2, 5, 9].includes(surface.t[i])
        || surface.freshwater?.has(i) || surface.regionalWaterUnder?.has(i)
        || !(surface.forageReach || surface.seen)?.[i]) return false;
    if (typeof Hydrology !== 'undefined') return Hydrology.sample(surface, x, y, waterSample).kind === 'dry';
    return true;
  }

  function* fitEnds(surface, site, center, index, used, clearStep) {
    const [cx, cy] = center;
    const tried = new Set();
    for (let radius = 0; radius <= 180; radius++) {
      for (let offset = -radius; offset <= radius; offset++) {
        for (const [x, y] of [[cx + offset, cy - radius], [cx + offset, cy + radius],
          [cx - radius, cy + offset], [cx + radius, cy + offset]]) {
          if (!dry(surface, x, y) || !dry(surface, x, y + 1) || !dry(surface, x, y + 2)) continue;
          const i = y * surface.w + x, face = i - surface.w;
          if (surface.reg[i] !== site.region || !surface.solid[face] || surface.t[face] !== 9
              || surface.keep[i] || surface.townPublic?.[i] || surface.landmarkCells?.has(i)
              || surface.fixedCampCells?.has(i+surface.w) || surface.fixedCampCells?.has(i+2*surface.w)
              || !clearStep(x,y,x,y+1) || !clearStep(x,y+1,x,y+2)
              || used.some(end => Math.hypot(end.approach[0] - x, end.approach[1] - y) < 36)) continue;
          if (tried.has(i)) continue;
          tried.add(i);
          yield { id: site.id + '-' + (index + 1), approach: [x, y], returnPad: [x, y + 1],
            recoveryPad: [x, y + 2], door: site.kind === 'pocket' ? [4, 9] : index === 0 ? [2, 5] : [18, 9],
            spawn: site.kind === 'pocket' ? [4, 8] : index === 0 ? [3, 5] : [17, 8] };
        }
      }
    }
  }

  function ecologySites(caveId) {
    const site = definitions.find(site => site.id === caveId);
    if (!site?.category) return [];
    return [{ id: site.id + '-site', caveId, region: site.region, habitat: 'cave',
      category: site.category, x: 9, y: 3, light: 'dark' }];
  }

  function surfaceDistances(surface, from, left, top, right, bottom, region, clearStep) {
    left = Math.max(2,left); top = Math.max(2,top);
    right = Math.min(surface.w-3,right); bottom = Math.min(surface.h-3,bottom);
    const width = right-left+1, height = bottom-top+1;
    const queue = new Int32Array(width*height), distance = new Int32Array(queue.length).fill(-1);
    const first = (from[1]-top)*width+from[0]-left;
    let tail = 1;
    queue[0] = first;
    distance[first] = 0;
    const reach = surface.forageReach || surface.seen;
    for (let head = 0; head < tail; head++) {
      const i = queue[head], x = i % width, y = Math.floor(i/width);
      for (const [dx,dy] of steps) {
        if (x+dx < 0 || x+dx >= width || y+dy < 0 || y+dy >= height) continue;
        const next = i+dy*width+dx, wx = left+x+dx, wy = top+y+dy, tile = wy*surface.w+wx;
        if (distance[next] !== -1 || surface.reg[tile] !== region) continue;
        const deck = surface.t[tile] === 6 && reach[tile] && !surface.solid[tile] && !surface.occ.has(tile);
        if ((!deck && !dry(surface,wx,wy)) || !clearStep(left+x,top+y,wx,wy)) continue;
        distance[next] = distance[i]+1;
        queue[tail++] = next;
      }
    }
    return ([x,y]) => {
      if (x<left || y<top || x>right || y>bottom) return null;
      const value = distance[(y-top)*width+x-left];
      return value < 0 ? null : value;
    };
  }

  // A permanent public bridge counts as surface travel. Entry and recovery
  // pads must still be on land that remains dry after a thaw.
  function surfaceDistance(surface, from, to, region, clearStep = () => true) {
    const [x,y]=from, [nx,ny]=to, border = 48;
    return surfaceDistances(surface,from,Math.min(x,nx)-border,Math.min(y,ny)-border,
      Math.max(x,nx)+border,Math.max(y,ny)+border,region,clearStep)(to);
  }

  function fit(surface, clearStep = () => true) {
    const sites = new Map();
    const used = [];
    for (const site of definitions) {
      const [firstSurvey, secondSurvey] = site.survey;
      const first = fitEnds(surface,site,firstSurvey,0,used,clearStep).next().value;
      if (!first) continue;
      const endpoints = [first];
      let outsideTiles = null;
      if (secondSurvey) {
        const [x,y] = first.returnPad, [cx,cy] = secondSurvey, margin = 70;
        const distance = surfaceDistances(surface,first.returnPad,Math.min(x,cx)-margin,Math.min(y,cy)-margin,
          Math.max(x,cx)+margin,Math.max(y,cy)+margin,site.region,clearStep);
        for (const second of fitEnds(surface,site,secondSurvey,1,[...used,first],clearStep)) {
          outsideTiles = distance(second.returnPad);
          if (!(outsideTiles >= 36)) continue;
          endpoints.push(second);
          break;
        }
      }
      if (endpoints.length !== site.survey.length) continue;
      used.push(...endpoints);
      sites.set(site.id, { id: site.id, region: site.region, kind: site.kind, layoutRevision: 1,
        endpoints, outsideTiles, rows: site.kind === 'passage' ? passage : pocket, ecology: ecologySites(site.id) });
    }
    return sites;
  }

  function restore(state, sites) {
    const site = state?.v === 1 && sites?.get(state.id);
    const end = site?.endpoints?.find(end => end.id === state.end);
    if (!end) return null;
    const valid = state.layout === site.layoutRevision && Number.isInteger(state.x)
      && Number.isInteger(state.y) && site.rows[state.y]?.[state.x] === '.';
    return { site, end, position: valid ? [state.x, state.y] : end.spawn };
  }

  function resolveReturn(state, sites, legal, recovery = false, alternateEnd = true) {
    const restored = restore(state, sites);
    if (!restored) return null;
    const { site, end } = restored;
    const ends = alternateEnd ? [end, ...site.endpoints.filter(candidate => candidate !== end)] : [end];
    for (const candidate of ends) {
      for (const pad of recovery ? [candidate.recoveryPad, candidate.returnPad] : [candidate.returnPad, candidate.recoveryPad]) {
        if (legal(...pad)) return pad;
      }
    }
    return null;
  }

  return { fit, dry, ecologySites, restore, resolveReturn, surfaceDistance };
})();
if (typeof module !== 'undefined') module.exports = CaveSites;
