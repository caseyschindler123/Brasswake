const MountainTerrain = (() => {
  const regions = [
    null,
    { material: 'limestone', widths: [34, 26, 20], art: [10, 1, 3], peaks: .15 },
    { material: 'moss', widths: [20], art: [10, 1], peaks: 0 },
    { material: 'sandstone', widths: [52, 40, 34, 26, 20], art: [9, 8], peaks: .1 },
    { material: 'limestone', widths: [34, 26, 20], art: [10, 3, 1], peaks: .1 },
    { material: 'basalt', widths: [52, 40, 34, 26, 20], art: [7], peaks: .35 },
    { material: 'slate', widths: [52, 40, 34, 26, 20], art: [8, 2, 6], peaks: .25 },
    { material: 'granite', widths: [64, 52, 40, 34, 26, 20], art: [4], peaks: .45 },
    { material: 'marble', widths: [52, 40, 34, 26, 20], art: [10, 1, 3], peaks: .15 }
  ];
  const category = size => size >= 500 ? 'range' : size >= 45 ? 'ridge' : 'outcrop';

  function* plan({ w, h, t, reg }) {
    const ids = new Int32Array(t.length);
    let queue = new Int32Array(Math.min(t.length, 4096));
    const formations = [null];
    for (let y = 0; y < h; y++) {
      if (y % 128 === 0) yield y / h;
      for (let x = 0; x < w; x++) {
        const first = y * w + x;
        if (t[first] !== 9 || ids[first]) continue;
        const id = formations.length;
        let size = 1, left = x, right = x, top = y, bottom = y;
        const counts = new Uint32Array(regions.length);
        queue[0] = first;
        ids[first] = id;
        for (let head = 0; head < size; head++) {
          const i = queue[head], xx = i % w, yy = Math.floor(i / w);
          if (head > 0 && head % 16384 === 0) yield y / h;
          left = Math.min(left, xx);
          right = Math.max(right, xx);
          top = Math.min(top, yy);
          bottom = Math.max(bottom, yy);
          counts[reg[i]]++;
          for (let direction = 0; direction < 4; direction++) {
            const next = direction === 0 ? (xx > 0 ? i - 1 : -1)
              : direction === 1 ? (xx + 1 < w ? i + 1 : -1)
              : direction === 2 ? i - w : i + w;
            if (t[next] !== 9 || ids[next]) continue;
            ids[next] = id;
            if (size === queue.length) {
              const bigger = new Int32Array(Math.min(t.length, queue.length * 2));
              bigger.set(queue);
              queue = bigger;
            }
            queue[size++] = next;
          }
        }
        let region = 1;
        for (let r = 2; r < regions.length; r++) if (counts[r] > counts[region]) region = r;
        formations.push({ id, size, region, material: regions[region].material,
          category: category(size), bounds: [left, top, right, bottom] });
      }
    }
    return { ids, formations };
  }

  // Follow a continuous dry contour, preferring uneven shoulders on either
  // side. A near-water tile must leave room for fractional foot movement.
  function saddle(surface, reachable = surface.seen) {
    const {w,h,t,reg,solid,occ} = surface;
    const left = 1080, top = 190, right = Math.min(1950,w-12), bottom = Math.min(800,h-12);
    const height = bottom-top, width = right-left, length = 49;
    if (height <= 2 || width < length) return null;
    const leg = new Uint8Array(width*height);
    const previous = new Int8Array(leg.length);
    const score = new Uint32Array(leg.length);
    const localRock = i => t[i] === 9 && (!surface.rangeIndex || solid[i]);
    const open = i => reg[i] === 7 && !solid[i] && !occ.has(i)
      && (!reachable || reachable[i]) && [0,1,2,5,9].includes(t[i]);
    let best = 0, finish = -1;
    for (let x = 0; x < width; x++) for (let y = 1; y < height-1; y++) {
      const at = (top+y)*w+left+x, key = x*height+y;
      if (!open(at) || !open(at-w) || !open(at+w)) continue;
      let step = 0, longest = 0, bestPrevious = 0;
      if (x) for (const dy of [0,-1,1]) {
        if (dy && !open(at-w*dy)) continue;
        const neighbor = key-height+dy;
        if (leg[neighbor] > longest || leg[neighbor] === longest && score[neighbor] > bestPrevious) {
          longest = leg[neighbor];
          bestPrevious = score[neighbor];
          step = dy;
        }
      }
      previous[key] = step;
      leg[key] = Math.min(length,longest+1);
      const north = localRock(at-4*w) || localRock(at-6*w) || localRock(at-8*w);
      const south = localRock(at+4*w) || localRock(at+6*w) || localRock(at+8*w);
      const shoulders = Number(north)+Number(south)+Number(north && south)*8;
      const wet = t[at-4*w] === 4 || t[at+4*w] === 4;
      score[key] = Math.round(bestPrevious*.93) + (wet ? 0 : shoulders);
      // Prefer a paired rocky profile near the midpoint of the route.
      const middle = at-24;
      const framed = (localRock(middle-5*w) || localRock(middle-8*w))
        && (localRock(middle+5*w) || localRock(middle+8*w));
      const placement = score[key] + Number(framed)*160;
      if (leg[key] === length && placement > best) {
        best = placement;
        finish = key;
      }
    }
    if (finish < 0) return null;
    const path = [];
    for (let n = 0, key = finish; n < length; n++) {
      const x = left+Math.floor(key/height), y = top+key%height;
      const radius = n < 6 || n >= length-7 ? 4 : n > 16 && n < 28 ? 2 : 3;
      path.push([x,y,radius]);
      key += previous[key]-height;
    }
    return { id:'highwatch-saddle', path:path.reverse() };
  }

  const widths = [64, 52, 40, 34, 26, 20, 15];
  function artFor(region, width, formation) {
    const style = regions[region] || regions[1];
    const available = formation?.category === 'range' ? style.widths
      : formation?.category === 'ridge' ? [20, 15] : [];
    return available.includes(width) ? style.art : [];
  }

  // On the diagonal surface u = x - y and depth = x + y. A tile's
  // front corner is two depth units beyond its back corner. Between
  // adjacent columns the two possible front edges have slopes ±1.
  function contact(cells, stride) {
    let lo=Infinity,hi=-Infinity,back=Infinity,front=-Infinity;
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride);
      lo=Math.min(lo,x-y);hi=Math.max(hi,x-y);
      back=Math.min(back,x+y);front=Math.max(front,x+y+2);
    }
    if(!cells.length)return null;
    const edge=new Uint16Array(hi-lo+1);
    for(const i of cells){
      const x=i%stride,y=Math.floor(i/stride),k=x-y-lo;
      edge[k]=Math.max(edge[k],x+y+2);
    }
    return {lo,hi,back,front,edge};
  }

  function frontDepth({lo,edge},u) {
    const k=Math.floor(u)-lo,t=u-Math.floor(u);
    return Math.max((edge[k]||-Infinity)-t,(edge[k+1]||-Infinity)-(1-t),
      t===0&&edge[k-1]?edge[k-1]-1:-Infinity);
  }

  // Fit the upright painting into the available space on its existing
  // footing. The ground painting and collision keep the surveyed cells.
  // Clearance is measured in short horizontal bands so a road at one
  // end can leave a taller face on the other flank.
  function fitCrest(shape, tile, sourceHeight, roadElevation) {
    const width = (shape.hi - shape.lo + 2) * tile;
    const height = (shape.front - shape.back) * tile / 2;
    const left = width * .035, right = width - left;
    const top = -.45 * sourceHeight, bottom = height * .88;
    const original = {left, top, width: right - left, height: bottom - top};
    const band = tile / 2, bands = Math.ceil(width / band);
    const clearance = new Float64Array(bands).fill(top);
    let constrained = false;
    for (let j = 0; j < bands; j++) {
      const lo = Math.max(left, j * band), hi = Math.min(right, (j + 1) * band);
      if (hi <= lo) continue;
      const u0 = shape.lo - 1 + lo / tile, u1 = shape.lo - 1 + hi / tile;
      const front = Math.max(frontDepth(shape, u0), frontDepth(shape, u1));
      if (!Number.isFinite(front)) continue;
      // Integer tile centers on the diagonals. The projected diamond
      // spans one tile to either side and half a tile up and down.
      for (let u = Math.ceil(u0 - 1); u <= Math.floor(u1 + 1); u++) {
        const side = Math.max(u0 - u, u - u1, 0);
        const halfDepth = 1 - side;
        // Include raised road decks and landings outside the flat-plane
        // bounds. Their actual projected elevation is applied below.
        const lastX = Math.floor((front + halfDepth + u - 1) / 2) + 3;
        const firstX = Math.floor((shape.back + 2 * top / tile + u - 1) / 2) - 3;
        for (let x = firstX; x <= lastX; x++) {
          const y = x - u, depth = x + y + 1;
          const elevation = roadElevation(x, y);
          if (elevation == null) continue;
          const center = (depth - shape.back) * tile / 2 - elevation;
          const halfHeight = halfDepth * tile / 2;
          const lower = center + halfHeight + 1;
          const upper = center - halfHeight - 1;
          const face = (front - shape.back) * tile / 2;
          if (lower <= top || upper >= Math.min(face, bottom)) continue;
          clearance[j] = Math.max(clearance[j], lower);
          constrained = true;
        }
      }
    }
    if (!constrained) return original;

    let best = null, bestArea = 0;
    const available = right - left;
    for (const fraction of [1, .8, .6, .4]) {
      const span = available * fraction;
      for (const position of fraction === 1 ? [0] : [0, .5, 1]) {
        const start = left + (available - span) * position;
        let safeTop = top;
        for (let j = Math.floor(start / band); j < Math.ceil((start + span) / band); j++) {
          safeTop = Math.max(safeTop, clearance[j]);
        }
        const rise = bottom - safeTop;
        const area = span * rise;
        if (rise < tile / 2 || area <= bestArea) continue;
        best = {left: start, top: safeTop, width: span, height: rise};
        bestArea = area;
      }
    }
    return best;
  }

  const bucketSize = 64;
  function indexRanges(ranges) {
    const bins = new Map();
    for (const range of ranges) {
      for (let y = Math.floor((range.y-range.h)/bucketSize); y <= Math.floor(range.y/bucketSize); y++) {
        for (let x = Math.floor(range.x/bucketSize); x <= Math.floor((range.x+range.w)/bucketSize); x++) {
          const key = x + ',' + y;
          if (!bins.has(key)) bins.set(key, []);
          bins.get(key).push(range);
        }
      }
    }
    return bins;
  }

  function* visibleRanges(bins, x0, y0, x1, y1) {
    const drawn = new Set();
    for (let y = Math.floor(y0/bucketSize); y <= Math.floor(y1/bucketSize); y++) {
      for (let x = Math.floor(x0/bucketSize); x <= Math.floor(x1/bucketSize); x++) {
        for (const range of bins.get(x + ',' + y) || []) {
          if (drawn.has(range)) continue;
          drawn.add(range);
          yield range;
        }
      }
    }
  }

  return { regions, widths, plan, artFor, saddle, contact, frontDepth, fitCrest, indexRanges, visibleRanges };
})();
if (typeof module !== 'undefined') module.exports = MountainTerrain;
