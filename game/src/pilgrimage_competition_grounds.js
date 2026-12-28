/* Measured tile geometry and presentation for the outdoor tournaments. */
const PilgrimageCompetitionGrounds = (() => {
  const layouts = [
    // Width, depth, trimmed corner, surface, trim, spectator banks, cover offsets.
    [12, 10, 0, '#aa9473', '#745741', 1, [[3, 3]]],
    [12, 11, 0, '#988166', '#594b36', 1, [[3, 3], [8, 7]]],
    [14, 12, 3, '#849365', '#d1c6a5', 2, [[3, 4], [10, 7]]],
    [14, 12, 0, '#998477', '#614e42', 2, [[3, 4], [10, 8]]],
    [15, 13, 1, '#9c8269', '#6c5750', 2, [[4, 3], [10, 9]]],
    [16, 14, 2, '#9393a3', '#575c70', 3, [[4, 4], [11, 9]]],
    [17, 15, 2, '#91938d', '#5f6570', 3, [[4, 4], [12, 10]]],
    [20, 16, 3, '#b4a38e', '#e2d5be', 4, [[4, 5], [15, 10]]]
  ];
  const spacing = 1.5;
  const validTile = (x, y) => Number.isSafeInteger(x) && Number.isSafeInteger(y);
  function field(region, origin, mode = 'official') {
    const layout = layouts[region - 1];
    if (!layout || !Array.isArray(origin) || !validTile(...origin) || !['official', 'practice'].includes(mode)) return null;
    const [x, y] = origin;
    const [width, depth, trim, floor, rail, tiers, placements] = mode === 'practice'
      ? [8, 7, 0, layout[3], layout[4], 0, []] : layout;
    const left = x, right = x + width - 1, top = y, bottom = y + depth - 1;
    const midX = x + Math.floor(width / 2), midY = y + Math.floor(depth / 2);
    const covers = placements.map(([dx, dy]) => [x + dx, y + dy]);
    const contains = (a, b) => {
      const u = Math.round(a), v = Math.round(b);
      return u >= left && u <= right && v >= top && v <= bottom &&
        Math.min(u - left, right - u) + Math.min(v - top, bottom - v) >= trim;
    };
    const corners = trim ? [[left + trim, top], [right - trim, top], [right, top + trim], [right, bottom - trim],
      [right - trim, bottom], [left + trim, bottom], [left, bottom - trim], [left, top + trim]]
      : [[left, top], [right, top], [right, bottom], [left, bottom]];
    return {
      id: `pilgrimage-${mode}-${region}`, mode, region, width, depth, spacing, floor, rail, tiers, corners,
      bounds: { left, top, right, bottom }, covers, contains,
      gate: [midX, bottom + 1], board: [midX + 1, bottom + 1], railView: [midX, top - 1],
      starts: [[midX - 3, midY], [midX + 2, midY]], center: [midX, midY]
    };
  }
  const obstruction = (pitch, x, y) => pitch.covers.some(([a, b]) => Math.round(x) === a && Math.round(y) === b);
  const blocked = (pitch, x, y) => !pitch.contains(x, y) || obstruction(pitch, x, y);
  function solid(pitch, x, y) {
    if (pitch.solid) return pitch.solid(x, y);
    // Occupied legacy sites use the smaller adaptive field. Keep the middle
    // aisle open down to railView and stay within the strip checked by fits().
    const {left, right, top} = pitch.bounds;
    const u = Math.round(x), v = Math.round(y);
    return obstruction(pitch, u, v) || (v >= top - pitch.tiers && v < top &&
      u > left && u < right && u !== pitch.railView[0]);
  }
  function fits(pitch, free, approach) {
    const { left, top, right, bottom } = pitch.bounds;
    const publicSpace = Math.max(1, pitch.tiers);
    if (!approach(...pitch.gate)) return false;
    for (let y = top - publicSpace; y <= bottom + 2; y++) {
      for (let x = left - 1; x <= right + 1; x++) {
        if (!free(x, y)) return false;
      }
    }
    return true;
  }
  function findField(region, anchor, { free, approach = free, limit = 48, mode = 'official' }) {
    if (!Array.isArray(anchor) || !validTile(...anchor) || !layouts[region - 1] || !Number.isInteger(limit) || limit < 0) return null;
    const [x, y] = anchor, center = field(region, [0, 0], mode);
    if (!center) return null;
    const candidates = [];
    for (let dy = -limit; dy <= limit; dy++) {
      for (let dx = -limit; dx <= limit; dx++) {
        const cost = dx * dx + dy * dy;
        if (cost <= limit * limit) candidates.push({ dx, dy, cost });
      }
    }
    candidates.sort((a, b) => a.cost - b.cost || a.dy - b.dy || a.dx - b.dx);
    for (const { dx, dy } of candidates) {
      const origin = [x + dx - center.gate[0], y + dy - center.gate[1]];
      const pitch = field(region, origin, mode);
      if (fits(pitch, free, approach)) return pitch;
    }
    return null;
  }
  // Authoritative public parcels. The last pair is the street tile outside the entrance.
  // Street geometry is north up, independent of which way each stand faces.
  const parcels = [
    [1016, 2067, 18, 17, 1025, 2084],
    [1668, 2672, 18, 18, 1677, 2690],
    [1426, 1892, 20, 20, 1436, 1912],
    [1113, 1680, 18, 20, 1122, 1679],
    [299, 1307, 21, 21, 320, 1317],
    [1543, 1068, 24, 22, 1555, 1090],
    [1508, 394, 21, 21, 1515, 415],
    [962, 737, 29, 24, 976, 761]
  ];

  function surveyed(region) {
    if (!Number.isInteger(region) || !parcels[region - 1]) return null;
    const [x, y, w, h, ax, ay] = parcels[region - 1];
    const [width, , trim] = layouts[region - 1];
    const offset = region === 8 ? 5 : 4;
    const pitch = field(region, [x + Math.ceil((w - width) / 2), y + offset]);
    const { left, top, right, bottom } = pitch.bounds;
    const east = ax === x + w, north = ay === y - 1;
    const direction = east ? [1, 0] : north ? [0, -1] : [0, 1];
    const [dx, dy] = direction;
    const gate = [ax - dx, ay - dy];
    const entrance = east ? [right, ay] : [ax, north ? top : bottom];
    const rows = Math.max(2, pitch.tiers);
    const stands = [];
    // A bank occupies whole world tiles immediately outside the combat edge.
    // The short timber bank deliberately leaves the end of the rail free.
    if (!north) stands.push({ edge: 'north', from: left + trim, to: right - trim, rows });
    if (region === 8 || north || region === 6) {
      stands.push({ edge: 'west', from: top + trim, to: bottom - trim, rows });
    } else {
      stands.push({ edge: 'bleachers', from: top + 3, to: top + 7, rows: 2 });
    }
    if (region === 8) stands.push({ edge: 'corner', rows });
    const solid = (u, v) => {
      u = Math.round(u);
      v = Math.round(v);
      if (u < x || v < y || u >= x + w || v >= y + h) return false;
      if (pitch.contains(u, v)) return obstruction(pitch, u, v);
      return stands.some(({ edge, from, to, rows }) => {
        if (edge === 'north') return u >= from && u <= to && v >= top - rows && v < top;
        if (edge === 'corner') {
          const a = u - left, b = v - top;
          return a < trim && b < trim && a + b >= trim - rows && a + b < trim;
        }
        return v >= from && v <= to && u >= left - rows && u < left;
      });
    };
    // The gate canopy projects over the middle of the aisle. Watch from
    // beside the rail, past the gate posts and the grand arch buttresses.
    const across = region===8 ? 5 : 3;
    const watchView = [entrance[0]+dx+across*Math.abs(dy), entrance[1]+dy+across*dx];
    return Object.assign(pitch, {
      parcel: { x, y, w, h }, gate, approach: [ax, ay], entrance, direction, stands, solid, watchView,
      board: [gate[0] + Math.abs(dy), gate[1] + dx],
      railView: [entrance[0] + dx, entrance[1] + dy]
    });
  }

  function paint(ctx, pitch, project, options = {}) {
    if (options.renderer) options.renderer(ctx, pitch, project, options);
  }

  return { field, findField, fits, surveyed, solid, blocked, opaque: solid, paint };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PilgrimageCompetitionGrounds;
