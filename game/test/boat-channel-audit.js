/* Read-only channel survey for a generated world or an isolated route fixture. */
const BoatChannelAudit = (() => {
  const boats = typeof PersonalBoats === 'undefined' ? require('../src/personal_boats') : PersonalBoats;
  const routes = typeof BoatRoutes === 'undefined' ? require('../src/boat_routes') : BoatRoutes;
  const navigation = typeof Navigation === 'undefined' ? require('../src/navigation') : Navigation;
  const distance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const heading = (x, y, nx, ny) => [[3,4,5], [2,0,6], [1,0,7]][Math.sign(ny-y)+1][Math.sign(nx-x)+1];

  function leg(map, boat, start, end, nearby) {
    // A test leg is bounded by survey points. Allocate for the local
    // corridor rather than for the entire generated world at each bridge.
    for (const padding of [8, 24, 64]) {
      const left = Math.max(1, Math.min(start[0], end[0]) - padding);
      const top = Math.max(1, Math.min(start[1], end[1]) - padding);
      const right = Math.min(map.w - 2, Math.max(start[0], end[0]) + padding);
      const bottom = Math.min(map.h - 2, Math.max(start[1], end[1]) + padding);
      const water = navigation.create(right - left + 1, bottom - top + 1,
        (x, y) => routes.clear(map, x + left, y + top, nearby, boat.id, boat.hull),
        (x, y, nx, ny) => routes.skiffRouteStep(map, boat,
          x + left, y + top, nx + left, ny + top, heading(x, y, nx, ny), nearby), {diagonal:true});
      const result = water.route([start[0] - left, start[1] - top], [end[0] - left, end[1] - top]);
      if (result) return result.path.map(([x, y]) => [x + left, y + top]);
    }
    return null;
  }

  function inspectBridge(map, checkpoint, movement) {
    const foot = checkpoint.bridge;
    const at = checkpoint.water[1] * map.w + checkpoint.water[0];
    const covered = !!(map.bridgeWater?.has(at) || map.regionalWaterUnder?.has(at));
    const dryApproach = ([x, y]) => routes.dry(map, x, y) && !map.bridgeWater?.has(y * map.w + x);
    const deck = foot.length >= 3 && dryApproach(foot[0]) && dryApproach(foot.at(-1)) &&
      foot.every(([x, y], i) => movement.open(x, y) && (!i ||
        distance(foot[i - 1], [x, y]) === 1 && movement.step(...foot[i - 1], x, y)));
    return {
      id: checkpoint.id,
      covered,
      deck,
      boatWater: routes.passable(map, ...checkpoint.water),
      fishing: !!routes.fishableWater(map, {x: checkpoint.water[0], y: checkpoint.water[1], boatId: 1},
        {x: checkpoint.water[0], y: checkpoint.water[1]}),
    };
  }

  function mooring(map, boat, {water, land}, nearby) {
    const settled = {...boat, x: water[0], y: water[1], land};
    const moored = distance(water, land) === 1 && routes.dry(map, ...land) &&
      routes.suitableLanding(map, settled, nearby, land);
    const restored = JSON.parse(JSON.stringify([settled, ...nearby]));
    const before = JSON.stringify(restored);
    const valid = routes.boatPosition(map, restored[0]);
    const repaired = routes.repairFleet(map, restored);
    return {moored, retained: valid && !repaired && JSON.stringify(restored) === before};
  }

  function voyage(map, hull, origin, points, destination, nearby) {
    const boat = {id: 1, owner: 'audit-owner', world: 0, dock: origin.dock,
      hull: hull.id, heading: 0, ...(origin.bodyId ? {bodyId: origin.bodyId} : {})};
    const stops = [origin, ...points, destination];
    const legs = [];
    for (let i = 1; i < stops.length; i++) {
      const from = stops[i - 1], to = stops[i];
      const path = leg(map, boat, from.water, to.water, nearby);
      legs.push({from: from.id, to: to.id, path});
    }
    return {
      from: origin.id, to: destination.id,
      legs,
      departure: mooring(map, boat, origin, nearby),
      arrival: mooring(map, boat, destination, nearby),
    };
  }

  function inspect(map, fixture, options = {}) {
    const {id, lake, sea, checkpoints} = fixture;
    const movement = options.movement || {open: (x, y) => routes.dry(map, x, y), step: () => true};
    const nearby = options.nearby || [];
    const bridges = checkpoints.filter(checkpoint => checkpoint.bridge)
      .map(checkpoint => inspectBridge(map, checkpoint, movement));
    const voyages = boats.classes.map(hull => ({hull: hull.id, directions: [
      voyage(map, hull, lake, checkpoints, sea, nearby),
      voyage(map, hull, sea, checkpoints.slice().reverse(), lake, nearby),
    ]}));
    const pass = bridges.every(bridge => bridge.covered && bridge.deck && bridge.boatWater && !bridge.fishing) &&
      voyages.every(({directions}) => directions.every(({legs, departure, arrival}) =>
        legs.every(({path}) => path) && departure.moored && departure.retained && arrival.moored && arrival.retained));
    return {id, pass, bridges, voyages};
  }

  function inspectAldermoot(map, survey, movements) {
    const {gate, quay, lighthouse, ocean} = survey;
    const region=8, cell=([x,y])=>y*map.w+x;
    const dry=(x,y)=>routes.dry(map,x,y)&&movements.open(x,y);
    const left=Math.max(1,Math.min(gate[0],quay[0])-30);
    const top=Math.max(1,Math.min(gate[1],quay[1])-30);
    const width=Math.abs(gate[0]-quay[0])+61;
    const height=Math.abs(gate[1]-quay[1])+61;
    const shore=navigation.create(width,height, (x,y)=>dry(x+left,y+top), (x,y,nx,ny)=>
      movements.step(x+left,y+top,nx+left,ny+top));
    const local=([x,y])=>[x-left,y-top];
    const walk=shore.route(local(quay),local(gate));
    const walkLength=walk?walk.path.length-1:null;
    const stoneQuay=map.t[cell(quay)]===3;
    const port=map.props.filter(prop=>prop.r===region&&prop.berth&&prop.kind.startsWith('ship_'));
    const ferries=port.filter(prop=>prop.kind==='ship_ferry');
    const merchants=port.filter(prop=>prop.kind!=='ship_ferry');
    const fleet=map.props.filter(prop=>prop.aldermootVessel).map(({name,x,y,kind,berth})=>({
      name,at:[x,y],kind,hull:berth.hull,wet:berth.water,gangway:berth.gangway,
    }));
    function independent(a,b) {
      return a.x+a.spec.length<=b.x || b.x+b.spec.length<=a.x ||
        Math.abs(a.y-b.y)>=(a.spec.beam+b.spec.beam)/2;
    }
    const berthsSeparate=!!ferries.length&&!!merchants.length &&
      ferries.every(ferry=>merchants.every(merchant=>independent(ferry.berth,merchant.berth)));
    const lighthousePresent=[...map.props,...map.blds,...map.sites].some(entry=>
      distance([entry.x,entry.y],lighthouse)<=3 &&
      /lighthouse|light.house|beacon|pi_lookout/i.test([entry.kind,entry.name,entry.id,entry.sign].join(' ')));
    const seller=map.ents.find(e=>e.kind==='boatseller'&&e.r===region);
    const dock=boats.launchDocks.find(dock=>dock.id===seller?.dockId);
    const sea=routes.passable(map,...ocean)&&map.b[cell(ocean)]===0&&!map.freshwater?.has(cell(ocean));
    const reach=boats.offers(dock).map(hull=>{
      const berths=routes.availableBerths(map,dock,[],hull.id);
      const boat={id:1,hull:hull.id};
      const canReachSea=sea&&berths.some(([x,y])=>leg(map,boat,[x,y],ocean,[])&&leg(map,boat,ocean,[x,y],[]));
      return {hull:hull.id,berths:berths.length,canReachSea};
    });
    const shortWalk=Number.isFinite(walkLength)&&(survey.maxWalkTiles==null||walkLength<=survey.maxWalkTiles);
    return {pass:stoneQuay&&shortWalk&&berthsSeparate&&lighthousePresent&&!!dock&&
      !!reach.length&&reach.every(hull=>hull.canReachSea),
      stoneQuay, walkLength, berthsSeparate, lighthousePresent, seller: seller && [seller.x,seller.y], reach, fleet};
  }

  return {inspect, inspectAldermoot};
})();
if (typeof module !== 'undefined') module.exports = BoatChannelAudit;
