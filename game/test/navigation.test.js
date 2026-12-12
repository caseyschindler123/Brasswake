const { test } = require('node:test');
const assert = require('node:assert/strict');
const Navigation = require('../src/navigation');

function grid(rows) {
  return Navigation.create(rows[0].length, rows.length, (x, y) => rows[y][x] === '.');
}
function verifySteps(rows, path) {
  for (let i = 0; i < path.length; i++) {
    const [x, y] = path[i];
    assert.equal(rows[y][x], '.');
    if (i) assert.equal(Math.abs(path[i - 1][0] - x) + Math.abs(path[i - 1][1] - y), 1);
  }
}

test('ground steps take the shortest legal detour around connected walls and sea', () => {
  const rows = ['......', '.#~~..', '...#..', '...#..', '......'];
  const result = grid(rows).route([0, 2], [5, 2]);
  assert.equal(result.distance, 9);
  assert.equal(result.path.length, 10);
  assert.deepEqual(result.path.at(0), [0, 2]);
  assert.deepEqual(result.path.at(-1), [5, 2]);
  assert.equal(result.boarding, null);
  verifySteps(rows, result.path);
});
test('a chain of islands gives one walkable leg and an explicit boarding side at a time', () => {
  const rows = ['..~...~...', '..~...~...', '..~...~...'];
  const routes = [{ id: 'west', from: [1, 1], to: [3, 1] }, { id: 'east', from: [7, 1], to: [5, 1] }];
  const nav = grid(rows);
  for (const [start, last, boarding] of [
    [[0, 0], [1, 1], { route: 'west', side: 'from' }],
    [[3, 1], [5, 1], { route: 'east', side: 'to' }],
    [[7, 1], [9, 1], null],
  ]) {
    const result = nav.route(start, [9, 1], routes);
    assert.deepEqual(result.boarding, boarding);
    assert.deepEqual(result.path.at(0), start);
    assert.deepEqual(result.path.at(-1), last);
    verifySteps(rows, result.path);
  }
  assert.deepEqual(nav.route([1, 1], [9, 1], routes).path, [[1, 1]]);
});
test('the planner compares actual walking costs at competing ferries', () => {
  const rows = ['....~....', '.##.~.##.', '....~....'];
  const routes = [{ id: 'north', from: [3, 0], to: [5, 0] }, { id: 'south', from: [3, 2], to: [5, 2] }];
  const nav = grid(rows);
  const trip = nav.route([1, 2], [7, 2], routes);
  assert.deepEqual(trip.boarding, { route: 'south', side: 'from' });
  assert.equal(trip.distance, 5);
  assert.deepEqual(nav.route([7, 0], [0, 0], routes).boarding, { route: 'north', side: 'to' });
});
test('outside, unreachable and budget-exhausted routes terminate; the search can be reused', () => {
  const nav = grid(['...~..', '...~..']);
  assert.equal(nav.route([-1, 0], [1, 0]), null);
  assert.equal(nav.route([0, 0], [4, 1]), null);
  assert.equal(nav.route([0, 0], [2, 1], [], 1), null);
  assert.equal(nav.route([0, 0], [3, 0]), null);
  assert.equal(nav.route([0, 0], [2, 1]).distance, 3);
  assert.deepEqual(nav.route([1, 1], [1, 1]).path, [[1, 1]]);
});

test('a reverse check rejects a sealed goal early and observes changes on the next route', () => {
  let entranceBlocked = true;
  let checks = 0;
  const start = [0, 0], goal = [16, 15];
  const pocket = (x, y) => x >= 15 && x <= 17 && y >= 14 && y <= 16;
  const open = (x, y) => {
    checks++;
    return !entranceBlocked || x !== 14 || y !== 15;
  };
  const enter = (x, y, nx, ny) =>
    pocket(x, y) || !pocket(nx, ny) || (x === 14 && y === 15 && nx === 15 && ny === 15);
  const nav = Navigation.create(70, 40, open, enter);
  const options = { rejectEnclosedGoal: true };

  assert.equal(nav.route(start, goal), null);
  const fullChecks = checks;
  checks = 0;
  assert.equal(nav.route(start, goal, [], undefined, options), null);
  assert(checks < fullChecks / 2);

  entranceBlocked = false;
  const reachable = nav.route(start, goal);
  assert(reachable);
  assert.deepEqual(nav.route(start, goal, [], undefined, options), reachable);

  entranceBlocked = true;
  const ferries = [{ id: 'pocket', from: [65, 30], to: [17, 15] }];
  const ferryRoute = nav.route(start, goal, ferries);
  assert.deepEqual(ferryRoute.boarding, { route: 'pocket', side: 'from' });
  assert.deepEqual(nav.route(start, goal, ferries, undefined, options), ferryRoute);
});

test('corner-safe diagonal search is opt-in and still uses the supplied step check', () => {
  const open=()=>true;
  assert.equal(grid(['..','..']).route([0,0],[1,1]).path.length,3);
  assert.deepEqual(Navigation.create(2,2,open,null,{diagonal:true}).route([0,0],[1,1]).path,[[0,0],[1,1]]);
  const narrow=Navigation.create(2,2,(x,y)=>x===y,null,{diagonal:true});
  assert.equal(narrow.route([0,0],[1,1]),null);
  const levelStep=Navigation.create(2,2,open,(x,y,nx,ny)=>x===nx||y===ny,{diagonal:true});
  assert.equal(levelStep.route([0,0],[1,1]).path.length,3);
});

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const BoatRoutes = require('../src/boat_routes');
const sceneFragment = fs.readFileSync(path.join(__dirname, '../src/scene_cartography.js'), 'utf8');

test('under a bridge, the pilot and water tap stay at water level while walking uses the deck', () => {
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_tallyport_view.js'),'utf8');
  const world={w:20,bridgeWater:new Map([[5*20+4,3.5]]),solid:new Uint8Array(400),t:new Uint8Array(400).fill(6)};
  const result=vm.runInNewContext(source+`
    tallyView={project:(x,y,z)=>[x,z],unproject:(x,y,z)=>[x,y+z]};
    const foot=[tallyPlayerElevation(),projectGround(4.5,5.5),tallyGroundTap(9,11)];
    P.boatId=1;
    JSON.stringify({foot,pilot:[tallyPlayerElevation(),projectGround(4.5,5.5),tallyGroundTap(9,11)]});
  `,{T:16,TallyportPlan:{tileMetres:1.5},world,map:world,P:{fx:4,fy:5},zoom:2,
    regionalElevation:()=>3.75,regionalCellGrade:()=>3.75,householdGroundElevation:()=>0});
  assert.deepEqual(JSON.parse(result),{foot:[3.75,[9,7.5],[4.5,9.25]],pilot:[0,[9,0],[4.5,5.5]]});
});

test('a fishing bank remains chartable under passing wildlife and respawning resources', () => {
  const w=10, h=10, m={w,h,t:new Uint8Array(w*h).fill(4),solid:new Uint8Array(w*h),
    b:new Uint8Array(w*h),pal:[{}],
    reg:new Uint8Array(w*h).fill(6),occ:new Map()};
  for(let x=1;x<=4;x++)m.t[5*w+x]=0;
  const bank=vm.runInNewContext(sceneFragment+'\n(m => chartFishingBank(m,6,5,6,chartReachable(m)))',{BoatRoutes,townArrival:()=>[1,5]});
  const at=5*w+4;
  for(const occupant of [null,{kind:'mon',wander:1},{kind:'node'}]){
    if(occupant)m.occ.set(at,occupant);
    assert.deepEqual(Array.from(bank(m)),[4,5]);
  }
  m.occ.set(at,{kind:'peddler'});
  assert.equal(bank(m),null,'a permanently staffed square cannot serve as the only casting step');
  m.occ.clear();
  m.solid[5*w+3]=1;
  assert.equal(bank(m),null,'the bank must be reachable from a settlement');
});

function canvas(width, height) {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const ctx = {
    getImageData(x=0,y=0,w=width,h=height){
      const data=new Uint8ClampedArray(w*h*4);
      for(let row=0;row<h;row++){
        const from=((y+row)*width+x)*4;
        data.set(pixels.subarray(from,from+w*4),row*w*4);
      }
      return {data,width:w,height:h};
    },
    createImageData(w=width,h=height){return {data:new Uint8ClampedArray(w*h*4),width:w,height:h};},
    putImageData({data,width:w,height:h},x=0,y=0){
      for(let row=0;row<h;row++)pixels.set(data.subarray(row*w*4,(row+1)*w*4),((y+row)*width+x)*4);
    },
  };
  return { pixels, getContext: () => ctx };
}

test('world and local charts share opaque fog, update changed cells, and isolate preview and character masks', () => {
  const mini = canvas(8, 4), reg = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    mini.pixels.set([150, 100, 60, 255], i * 4);
    reg[i] = i % 8 < 4 ? 1 : 2;
  }
  const draw = vm.runInNewContext(sceneFragment + '\ncartographyMap', {
    BoatRoutes, world: { w: 8, h: 4, mini, reg, cartography: {} }, Cartography: { cellSize: 4 }, mk: canvas,
  });
  const pixel = (c, x) => Array.from(c.pixels.subarray(x * 4, x * 4 + 4));
  const black = [0, 0, 0, 255], surface = [150, 100, 60, 255];
  const mask = new Uint8Array(1), map = draw(mask, {}, 0, 0);
  assert.deepEqual(pixel(map, 0), black);
  assert.deepEqual(pixel(map, 4), black);
  const preview = draw(mask, {}, 2, 0), surveyed = pixel(preview, 4);
  assert.deepEqual(pixel(preview, 0), black);
  assert.notDeepEqual(surveyed, black);
  assert.notDeepEqual(surveyed, surface);
  assert.deepEqual(pixel(map, 4), black);
  assert.equal(mask[0], 0);
  mask[0] = 1;
  assert.equal(draw(mask, {}, 0, 1), map);
  assert.deepEqual(pixel(map, 0), surface);
  assert.deepEqual(pixel(map, 4), black);
  draw(mask, { 2: true }, 0, 1);
  assert.deepEqual(pixel(map, 4), surveyed);
  const other = draw(new Uint8Array(1), {}, 0, 1);
  assert.deepEqual(pixel(other, 0), black);
  assert.deepEqual(pixel(other, 4), black);
});

test('moving a physical atlas restores the previous house, fits a tiny tower and retains an indoor approach', () => {
  const world = { w: 40, h: 30, cartography: {}, blds: [], ents: [], occ: new Map(), solid: new Uint8Array(1200), seen: new Uint8Array(1200) };
  const P = { x: 0, y: 0 };
  const api = vm.runInNewContext(sceneFragment + '\n({ install: cartographyAtlas, inside: cartographyInsideHome })', {
    BoatRoutes, world, map: world, P, T: 16, K: 3, CartographyArt: { at: { grand_atlas: { r: [0, 0, 288, 199] } } },
    addEnt(m, e) { m.ents.push(e); m.occ.set(e.y * m.w + e.x, e); return e; },
  });
  const homes = [[3, 2], [2, 2], [6, 4]].map(([w, h], i) => {
    const house = { id: 'house' + i, x: 3 + i * 10, y: 4, w, h, r: 1 };
    world.blds.push({ ...house, home: house });
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) world.solid[(house.y + yy) * world.w + house.x + xx] = 1;
    return house;
  });
  for (const [i, house] of homes.entries()) {
    const e = api.install(house);
    assert.equal(world.ents.length, 1);
    assert.equal(api.install(house), e);
    assert.ok(e.objectScale * 288 / 3 <= house.w * 16);
    P.x = e.x; P.y = house.y + house.h;
    assert.equal(api.inside(house), false);
    P.y = e.y + 1;
    assert.equal(world.solid[P.y * world.w + P.x], 0);
    assert.equal(api.inside(house), true);
    if (i) {
      const prior = homes[i - 1], door = prior.x + (prior.w >> 1);
      assert.equal(world.solid[(prior.y + prior.h - 1) * world.w + door], 1);
      assert.equal(api.inside(prior), false);
    }
  }
  api.install(null);
  assert.equal(world.ents.length, 0);
  assert.equal(world.occ.size, 0);
  assert.equal(api.inside(homes.at(-1)), false);
});

test('tracked task bearings use the real destination in either camera orientation',()=>{
  const {bearing}=require('../src/navigation');
  const target=[7,9], outdoor=[1,9], building=[8,5];
  assert.deepEqual(bearing(outdoor,target,(x,y)=>[x,y]),[6,0]);
  assert.deepEqual(bearing(building,target,(x,y)=>[-y,x]),[-4,-1]);
  assert.deepEqual(bearing(outdoor,[8,10],(x,y)=>[-y,x]),[-1,7]);
  assert.equal(bearing(target,target,()=>assert.fail('arrival should hide the arrow')),null);
  assert.equal(bearing(outdoor,null,()=>assert.fail('missing target should hide the arrow')),null);
});
