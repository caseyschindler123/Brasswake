// World tile coordinates. The origin is the centre of the ground footprint;
// +y faces the aisle at turn 0. Heights are tiles, converted by the renderer.
const BW_FURNISHINGS = (() => {
  const rectangle = (w, d) => Object.freeze([
    [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2],
  ].map(point => Object.freeze(point)));
  const support = (w, d, height) => Object.freeze({outline: rectangle(w, d), height});
  const define = (w, d, art, surfaces = {}, portable = false) => Object.freeze({
    outline: rectangle(w, d), contact: Object.freeze([0, 0]), art,
    surfaces: Object.freeze(surfaces), portable,
  });
  const catalog = new Map(Object.entries({
    'drafting-desk': define(1.55, .82, 'oak-table', {top: support(1.47, .74, .63)}),
    'reading-table': define(1.42, .76, 'oak-table', {top: support(1.34, .68, .61)}),
    'dining-table': define(1.40, .76, 'oak-table', {top: support(1.32, .68, .62)}),
    'compact-table': define(.83, .65, 'oak-table', {top: support(.77, .59, .58)}),
    'work-table': define(1.54, .83, 'oak-table', {top: support(1.46, .75, .66)}),
    'survey-table': define(1.36, .58, 'oak-table', {top: support(1.26, .53, .66)}),
    'low-storage-chest': define(.78, .51, 'chest', {top: support(.70, .43, .44)}),
    'guest-bed': define(.88, 1.40, 'canopy-bed'),
    'wall-bookcase': define(.94, .29, 'bookcase', {
      lower: support(.80, .23, .31), upper: support(.80, .23, .69),
    }),
    'narrow-bookcase': define(.64, .28, 'bookcase', {
      lower: support(.53, .21, .31), upper: support(.53, .21, .69),
    }),
    chair: define(.45, .45, 'chair'),
    map: define(.72, .49, 'grand_atlas', {}, true),
    'navigation-chart': define(.99, .67, 'grand_atlas', {}, true),
    'desk-compass': define(.22, .18, 'desk_compass', {}, true),
    'ink-parchment': define(.37, .31, 'ink_parchment', {}, true),
    'study-lantern': define(.19, .19, 'lantern', {}, true),
    'rolled-chart': define(.32, .22, 'rolled_maps', {}, true),
    'book-open': define(.49, .35, 'venue_records', {}, true),
    cup: define(.16, .16, 'cup', {}, true),
    plate: define(.32, .29, 'plate', {}, true),
    meal: define(.37, .33, 'meal', {}, true),
    'drafting-tools': define(.37, .30, 'venue_tools', {}, true),
    'display-small': define(.26, .26, null, {}, true),
    'display-medium': define(.48, .36, null, {}, true),
    'display-long': define(.94, .25, null, {}, true),
    'display-wide': define(.54, .54, null, {}, true),
  }));
  const get = id => catalog.get(id);
  const quarter = turn => (turn % 4 + 4) % 4;
  function supportFor(id, surfaceId) {
    const surfaces = get(id)?.surfaces;
    return surfaces && Object.hasOwn(surfaces, surfaceId) ? surfaces[surfaceId] : undefined;
  }
  function transform(pose, [x, y], height = 0) {
    const turn = quarter(pose.turn ?? 0);
    const [dx, dy] = [[x, y], [-y, x], [-x, -y], [y, -x]][turn];
    return [pose.x + dx, pose.y + dy, (pose.z ?? 0) + height];
  }
  function footprint(id, pose) {
    return get(id)?.outline.map(point => transform(pose, point));
  }
  function contact(id, pose) {
    const anchor = get(id)?.contact;
    return anchor && transform(pose, anchor);
  }
  function surface(id, pose, surfaceId) {
    const local = supportFor(id, surfaceId);
    return local && {outline: local.outline.map(point => transform(pose, point, local.height)),
      height: (pose.z ?? 0) + local.height};
  }
  function placeProp(parentId, parentPose, surfaceId, propId, localPose) {
    const support = supportFor(parentId, surfaceId);
    if (!support || !get(propId)?.portable) return null;
    const [[left, back], , [right, front]] = support.outline;
    if (!footprint(propId, localPose).every(([x,y]) =>
      x >= left && x <= right && y >= back && y <= front)) return null;
    const [x, y, z] = transform(parentPose, [localPose.x, localPose.y], support.height);
    return {x, y, z, turn: quarter((parentPose.turn ?? 0) + (localPose.turn ?? 0))};
  }
  function againstWall(id, a, b, inward, target) {
    const item = get(id);
    if (!item) return null;
    const turn = [[0,1],[-1,0],[0,-1],[1,0]].findIndex(([x,y]) =>
      x * inward[0] + y * inward[1] > .99999);
    if (turn < 0) return null;
    const [[left,back], , [right]] = item.outline;
    const length = Math.hypot(b[0]-a[0], b[1]-a[1]);
    const margin = (right-left)/2 + .025;
    if (length < 2*margin) return null;
    const tangent = [(b[0]-a[0])/length, (b[1]-a[1])/length];
    const desired = (target[0]-a[0])*tangent[0]+(target[1]-a[1])*tangent[1];
    const along = Math.max(margin, Math.min(length-margin, desired));
    return {x:a[0]+along*tangent[0]-back*inward[0],
      y:a[1]+along*tangent[1]-back*inward[1], turn};
  }
  return Object.freeze({get, footprint, contact, surface, placeProp, transform, againstWall});
})();

if (typeof module !== 'undefined') module.exports = BW_FURNISHINGS;
