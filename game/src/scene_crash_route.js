  // Synthetic phone lab only. Use the same Tallyport and trail starts as the
  // field benchmark. The caller positions a disposable character once.
  function crashStart(mode) {
    if (mode === 'I' || mode === 'J') return [1025,2085];
    if (mode === 'L') return [1004,2015];
    if (mode === 'M') return [1023,2040];
    return [984,2111];
  }

  function crashWaypoints(mode) {
    // West quay, market frontage and the bridge. The long circuit continues
    // up the western stadium wall and comes back past the gate and workshops.
    const market = [[979,2111],[979,2099],[966,2099],[966,2088],[979,2088],
      [979,2087],[987,2087],[987,2090],[988,2090],[988,2096],[987,2096],[987,2098]];
    // Turn south one tile before the solid north ridge at (1034,2063).
    const stadium = [[1014,2085],[1014,2062],[1020,2062],[1020,2063],[1033,2063],
      [1033,2064],[1039,2064],[1039,2063],[1044,2063],[1044,2076],
      [1035,2076],[1035,2086],[1025,2086]];
    const points = mode === 'I' ? [[1029,2085],[1029,2089],[1023,2089],[1023,2086],[1025,2086]]
      : mode === 'J' ? stadium
      : mode === 'L' ? [[1004,2036],[1011,2036],[1011,2025],[1012,2025],[1012,2023],
          [1011,2023],[1011,2008],[1004,2008]]
      : mode === 'M' ? [[1027,2040],[1027,2034],[1026,2034],[1026,2029],[1027,2029],
          [1027,2014],[1015,2014],[1015,2002],[1014,2002],[1014,2040],[1017,2040],[1017,2041],[1023,2041]]
      : [...market,...(mode === 'K' ? [[1017,2098]] : [[1014,2098],...stadium,[1025,2085],[1017,2085]]),
          [1017,2110],[984,2110]];
    points.push(crashStart(mode));
    return points;
  }

  function crashRoute(mode) {
    const actor = P, surface = world, start = crashStart(mode);
    if (!actor || !surface || map !== surface || Math.hypot(actor.fx-start[0],actor.fy-start[1]) > 3)
      throw Error('The route needs its field starting point.');
    const points=crashWaypoints(mode);

    const initialDistance = actor.wd || 0;
    let lap = 0, index = 0, distance = 0, progressed = performance.now();
    let route = null, stopped = false;
    const ends = [];
    function open(x,y) {
      if (playerBlocked(x,y)) return false;
      const i = y * surface.w + x;
      return surface.t[i] !== 4 && !surface.pilgrimageCells?.has(i) &&
        !surface.landmarkCells?.has(i) && !surface.venueRoofs?.has(i);
    }
    function leg(from,target) {
      if (!open(...target)) return [];
      // The surveyed legs are straight. Use the existing surface search only
      // for a changed obstruction or an adjusted starting position.
      let [x,y] = from;
      const [u,v] = target, path = [];
      if (x === u || y === v) {
        while (x !== u || y !== v) {
          const nx = x + Math.sign(u-x), ny = y + Math.sign(v-y);
          if (!open(nx,ny) || !playerMovementClear(x,y,nx,ny)) break;
          path.push([nx,ny]);
          x = nx; y = ny;
        }
        if (x === u && y === v) return path;
      }
      return Companion.route(from,target,open,2400,0,playerMovementClear);
    }
    function stop() {
      stopped = true;
      if (actor.path === route) Movement.stop(actor);
    }
    function tick() {
      if (stopped || P !== actor || map !== surface || actor.boatId || actor.venueFloor || actor.venueSteps)
        throw Error('The player left the route.');
      const now = performance.now(), travelled = (actor.wd || 0) - initialDistance;
      if (travelled > distance || document.hidden) progressed = now;
      distance = travelled;
      if (now - progressed > 12000) throw Error('The route stopped moving.');
      // Scene.step shifts each completed step. Count an end only when the
      // player reaches it, even when two corners pass between timer samples.
      while (ends.length && !route.includes(ends[0])) {
        ends.shift();
        if (++index === points.length) { index = 0; lap++; }
      }
      if (route !== actor.path) {
        if (actor.path.length || actor.manual) throw Error('The route lost movement control.');
        ends.length = 0;
        route = actor.path;
      }
      // Queue the next turn before stopping. If the scene cleared the path
      // on a live collision, retry the same destination from current footing.
      if (!document.hidden && !surface.pending && inputAvailable() && route.length <= 1) {
        const from = route.at(-1) || [actor.x,actor.y];
        const path = leg(from,points[(index+ends.length)%points.length]);
        if (path.length) {
          if (!route.length && (actor.fx !== actor.x || actor.fy !== actor.y)) route.push(from);
          ends.push(path.at(-1));
          route.push(...path);
          actor.run = true;
        }
      }
      return {distance,laps:lap,waypoint:index+1,total:points.length};
    }
    return {tick,stop};
  }
