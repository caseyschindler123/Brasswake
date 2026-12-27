'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const Atlas = require('../../src/world_atlas');
const { routes } = require(sourcePath('world_route_atlas'));
const Services = require(sourcePath('world_services'));
const Weather = require('../../src/world_weather');
const Clock = require('../../src/world_calendar');
const Combat = require(sourcePath('live_combat'));
const Sneak = require(sourcePath('sneaking'));
const Menu = require(sourcePath('menu_navigation'));
const Water = require('../../src/boat_routes');
const Ice = require(sourcePath('fishing_ice'));

// Route fitting expects Navigation in browser scope. Keep this binding private.
const Routes = vm.runInNewContext(
  fs.readFileSync(sourcePath('world_routes'), 'utf8') + '\nWorldRoutes',
  { Navigation:require(sourcePath('navigation')) });

test('surveyed paths have continuous steps and all regions connect by road and ferry', t => {
  const [w,h] = Atlas.size;
  const inside = (x,y) => x>0 && y>0 && x<w && y<h;
  const links = [];
  const nearTown = ([x,y],r) => Math.hypot(x-Atlas.towns[r][0],y-Atlas.towns[r][1]) <= 2;
  let cells = 0;
  assert.ok(routes.length >= 135);
  for (const [id,,[kind,a,b],survey] of routes) {
    // Synthetic footing checks the fitter and atlas, not current scene collision.
    const start = survey[0].map(Math.round), end = survey.at(-1).map(Math.round);
    const direct = Routes.fit(w,h,start,end,survey,inside,()=>true);
    assert.deepEqual(Array.from(direct[0]), start);
    assert.deepEqual(Array.from(direct.at(-1)), end);
    assert.equal(Routes.audit(direct,inside,()=>true), null, 'route ' + id);
    cells += direct.length;
    if (kind === 'towns') {
      assert.ok(nearTown(start,a) && nearTown(end,b), 'town route ' + id);
      links.push([a,b]);
      const midpoint = direct[Math.floor(direct.length/2)];
      const open = (x,y) => inside(x,y) && (x!==midpoint[0] || y!==midpoint[1]);
      assert.equal(Routes.audit(direct,open,()=>true).reason, 'blocked footing');
      const detour = Routes.fit(w,h,start,end,survey,open,()=>true);
      assert.equal(Routes.audit(detour,open,()=>true), null, 'detour ' + id);
      assert.ok(detour.every(([x,y])=>open(x,y)));
    }
  }
  for (const [id,a,from,b,to] of Atlas.ferries) {
    const leg = { id, from:{r:a,at:from}, to:{r:b,at:to} };
    for (const [side,other] of [['from','to'],['to','from']]) {
      const {r,at:[x,y]} = leg[side];
      const approach = routes.find(([, ,tag]) => tag[0]==='ferry' && tag[1]===id && tag[2]===side);
      assert.ok(approach && nearTown(approach[3][0],r), id + '/' + side);
      const ferry = {kind:'ferry',route:id,side,r,x,y};
      assert.deepEqual(Services.ferryDestination([leg],ferry,[x+1,y]), leg[other]);
      assert.equal(Services.ferryDestination([leg],ferry,[x+1,y+1]), null);
      assert.equal(Services.ferryDestination([leg],{...ferry,r:leg[other].r},[x+1,y]), null);
    }
    links.push([a,b]);
  }
  const visited = new Set([1]);
  for (const region of visited) for (const [a,b] of links) {
    if (region === a) visited.add(b);
    if (region === b) visited.add(a);
  }
  assert.deepEqual([...visited].sort(), [1,2,3,4,5,6,7,8]);
  t.diagnostic(routes.length + ' surveys, ' + cells + ' fitted cells');
});

test('the clock follows actual daylight, noon, midnight and fractional season progress', () => {
  const Screen = require(sourcePath('calendar_screen'));
  const dialAt = elapsedMs => Screen.dial(Clock.snapshot({elapsedMs}));
  for (let day = 0; day < 40; day++) {
    const {rise, set, sunrise, sunset} = Screen.daylight(day);
    assert.match(sunrise, /^\d+:\d\d AM$/);
    assert.match(sunset, /^\d+:\d\d PM$/);
    assert.equal(dialAt(rise-1).sky, 'moon');
    assert.equal(dialAt(rise).sky, 'sun');
    assert.equal(dialAt(set-1).sky, 'sun');
    assert.equal(dialAt(set).sky, 'moon');
    const noon = (day + .5) * Clock.DAY;
    assert.equal(dialAt(noon - 1).hour, '11 AM');
    assert.equal(dialAt(noon).hour, '12 PM');
    assert.equal(dialAt(noon).progress, (day % 10 + .5) / 10);
    const midnight = (day + 1) * Clock.DAY;
    assert.equal(dialAt(midnight - 1).hour, '11 PM');
    assert.equal(dialAt(midnight).hour, '12 AM');
    assert.equal(dialAt(midnight).progress, (day + 1) % 10 / 10);
  }
});

test('weather survives split play sessions and winter snow thaws on schedule', t => {
  const seeds = process.env.BW_DEEP === '1' ? 64 : 2;
  const { DAY, MINUTE } = Clock;
  for (let seed=0; seed<seeds; seed++) {
    const calendar = Clock.fresh(seed);
    for (let region=1; region<=8; region++) {
      const year = Weather.eventsBetween(calendar, region, 0, 40*DAY);
      const first = year.find(e => e.kind !== 'weather-end' && e.kind !== 'snow-thaw');
      const label = 'seed ' + seed + ' region ' + region;
      assert.ok(first, label);
      const saved = Clock.normalize(JSON.parse(JSON.stringify(calendar)));
      const replay = [...Weather.eventsBetween(calendar,region,0,first.atMs),
        ...Weather.eventsBetween(saved,region,first.atMs,40*DAY)];
      assert.deepEqual(replay, year, label);
      assert.equal(new Set(year.map(e=>e.id)).size, year.length, label);
      const at = elapsedMs => Weather.at({ ...calendar, elapsedMs }, region);
      assert.equal(at(first.atMs - 1).kind, 'clear', label);
      assert.equal(at(first.atMs).kind, first.kind, label);
      assert.equal(at(first.endMs - 1).kind, first.kind, label);
      assert.equal(at(first.endMs).kind, 'clear', label);
      if (region === 1) {
        const snow = year.filter(e=>e.kind==='snow');
        assert.equal(snow.length, 1, label);
        const [event] = snow;
        assert.ok(event.atMs >= 30*DAY, label);
        assert.equal(event.endMs-event.atMs, 5*MINUTE, label);
        assert.ok(at(event.thawMs-1).accumulation > 0, label);
        assert.equal(at(event.thawMs).accumulation, 0, label);
      }
    }
  }
  t.diagnostic(seeds*8 + ' regional years');
});

test('alert, pursuit, loss and return respect distance, visibility, pause and safe zones', () => {
  const enemy = Combat.enemy();
  const tick = (dt, changes={}) => Combat.awareness(enemy,dt,
    { aggressive:true, visible:true, distance:2.5, homeDistance:1, ...changes });
  tick(5,{distance:6.51});
  tick(5,{visible:false});
  tick(5,{detectable:false});
  assert.equal(enemy.phase,'idle');
  tick(.4);
  assert.equal(enemy.phase,'alert');
  const paused = structuredClone(enemy);
  tick(60,{paused:true});
  assert.deepEqual(enemy,paused);
  tick(.06);
  assert.equal(enemy.phase,'chase');
  tick(3,{visible:false});
  assert.equal(enemy.awareness,100);
  tick(1,{visible:false});
  assert.equal(enemy.awareness,80);
  tick(1,{distance:12});
  assert.equal(enemy.awareness,100);
  tick(.1,{safe:true});
  assert.equal(enemy.phase,'return');
  tick(.1,{homeDistance:.6});
  assert.equal(enemy.phase,'idle');
  assert.equal(Sneak.detection({hidden:true},120,.8,true,true),false);
  assert.equal(Sneak.detection({hidden:true},120,.6,true,true),true);
});

test('changed offers need fresh confirmation and changing identity invalidates the frame', () => {
  for (const key of ['actorId','worldId','sessionId']) {
    const scope = { actorId:'anne',worldId:1,sessionId:1 };
    let offer = 'a';
    const menu = Menu.create({ scope:()=>scope, requestExit:()=>({status:'confirm',key:offer,reason:'Discard this offer?'}) });
    assert.equal(menu.open({pageId:'market'}).status,'ok');
    const first = menu.close();
    assert.equal(first.status,'confirm');
    offer = 'b';
    const second = menu.resolveExit(first.token,'confirm');
    assert.equal(second.status,'confirm');
    assert.notEqual(second.token, first.token);
    assert.equal(menu.resolveExit(first.token,'confirm').status,'stale');
    assert.equal(menu.current().pageId,'market');
    scope[key] = key === 'actorId' ? 'jo' : 2;
    assert.equal(menu.resolveExit(second.token,'confirm').status,'stale');
    assert.equal(menu.current(),undefined);
  }
});

test('shore and boat fishing enforce cast distance, clear water and live stance', () => {
  const w = 22, h = 12, size = w*h;
  const sea = { w,h,t:new Uint8Array(size).fill(4), b:new Uint8Array(size), reg:new Uint8Array(size).fill(1),
    solid:[], pal:[{}], boatWater:new Uint8Array(size).fill(1) };
  const shore = {x:2,y:5}, boat = {x:5,y:5,boatId:1,hull:'coastal-skiff'};
  sea.t[shore.y*w+shore.x] = 0;
  for (const [actor,access] of [[shore,'shore'],[boat,'boat']]) {
    const target = {x:actor.x+5,y:5}, far = {...target,x:target.x+1};
    assert.equal(Water.fishableWater(sea,actor,target).access,access);
    assert.equal(Water.fishableWater(sea,actor,far),null);
    assert.equal(Water.inspectCastOpportunity(sea,actor,far).outOfRange,true);
    assert.equal(Water.fishableWater(sea,{...actor,swimming:true},target),null);
    sea.harbourHullWater = new Set([5*w+actor.x+2]);
    assert.equal(Water.fishableWater(sea,actor,target),null);
    sea.harbourHullWater.clear();
  }
  const lake = {ice:'stable',kind:'lake',bodyId:'lake'};
  const auger = (changes,sample=()=>lake,occupied=()=>false) =>
    Ice.canAuger({}, {...shore,...changes}, { x:3,y:5 }, sample, occupied);
  assert.equal(auger({}),true);
  assert.equal(auger({mounted:true}),false);
  assert.equal(auger({},()=>lake,()=>true),false);
  assert.equal(auger({},(_,x)=>x===3?{...lake,ice:'open'}:lake),false);
});
