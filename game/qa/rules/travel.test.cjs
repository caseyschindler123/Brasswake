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

test('a century of played time matches the local seasonal sky budgets within three percentage points',t=>{
  const targets=[
    [1, [49,12,0, 64,7,0, 43,15,0, 40,12,.6]],
    [2, [38,18,0, 43,21,0, 42,16,0, 49,10,0]],
    [3, [60,10,0, 82,3,0, 57,12,0, 51,14,0]],
    [3, [83,3,0, 92,1,0, 82,3,0, 76,5,0], 'desert'],
    [4, [47,15,1, 62,10,0, 45,14,1, 42,5,12]],
    [5, [52,10,0, 69,5,0, 47,12,0, 44,12,0]],
    [6, [35,18,2, 48,13,0, 32,19,2, 33,9,10]],
    [7, [40,6,10, 57,10,0, 36,7,11, 37,1,21]],
    [8, [48,11,3, 62,9,0, 42,14,3, 42,4,15]]
  ];
  for(const [region,target,habitat='meadow'] of targets){
    const [x,y]=habitat==='desert'?[1690,1653]:Atlas.towns[region];
    const site=Weather.site(region,{at:()=>habitat,altitude:()=>.2,moisture:()=>.5},x,y);
    const totals=target.map(()=>0);
    for(let seed=0;seed<100;seed++)for(let day=0;day<40;day++){
      const base=3*Math.floor(day/10);
      totals[base]+=Clock.DAY;
      let previous=day*Clock.DAY;
      for(const event of Weather.schedule({seed},region,day,site)){
        const duration=event.endMs-event.atMs;
        assert.ok(event.atMs>previous&&duration>0&&event.endMs<(day+1)*Clock.DAY);
        previous=event.endMs;
        totals[base]-=duration;
        if(event.kind==='rain')totals[base+1]+=duration;
        if(event.kind==='snow')totals[base+2]+=duration;
      }
    }
    const percentages=totals.map(ms=>ms/(10*Clock.DAY));
    t.diagnostic(region+' '+habitat+' '+percentages.map(n=>n.toFixed(1)).join(' '));
    for(const [i,n] of percentages.entries())
      assert.ok(Math.abs(target[i]-n)<=3,region+' '+habitat+' index '+i+' expected '+target[i]+' observed '+n);
  }
});

test('local forecasts agree with live weather across sleep, restore, altitude and dry breaks',()=>{
  const region=6, calendar=Clock.fresh(17);
  const terrain={at:()=> 'river',altitude:()=>0,moisture:()=>.95};
  const low=Weather.site(region,terrain,...Atlas.towns[region]);
  const high=Weather.site(region,{...terrain,at:()=> 'ridge',altitude:()=>1},...Atlas.towns[region]);
  const live=(event,local)=>Weather.at({...calendar,elapsedMs:event.atMs},region,local);
  let warning,settled,mist;
  for(let day=0;day<40;day++)for(const event of Weather.schedule(calendar,region,day,low)){
    if(event.passSnow){
      warning=event;
      assert.equal(live(event,low).kind,'rain');
      assert.equal(live(event,high).kind,'snow');
    }
    if(event.kind==='mist'){
      mist=event;
      assert.ok(live(event,low).wind<.36);
      assert.ok(event.endMs%Clock.DAY<Clock.DAY/2);
    }
    if(event.kind==='snow'){
      const clear=Weather.at({...calendar,elapsedMs:event.endMs},region,low);
      assert.equal(clear.kind,'clear');
      assert.ok(clear.accumulation>0);
      settled=true;
    }
  }
  assert.ok(warning&&settled&&mist);
  calendar.elapsedMs=warning.atMs-Clock.DAY;
  const forecast=Weather.forecast(calendar,region,3,low);
  assert.ok(forecast.some(event=>event.id===warning.id));
  const check=events=>{
    for(const event of events)assert.equal(event.kind,live(event,low).kind,'incorrect forecast '+event.id);
  };
  check(forecast);
  assert.throws(()=>check([{...warning,kind:'snow'}]),/incorrect forecast/);
  const sleep=Clock.sleepPreview(calendar,24);
  assert.equal(sleep.ok,true);
  const crossed=Weather.eventsBetween(calendar,region,sleep.before.elapsedMs,sleep.wake.elapsedMs,low);
  assert.equal(crossed.at(-1).id,warning.id);
  assert.equal(Clock.sleepCommit(calendar,sleep),true);
  const restored=Clock.normalize(JSON.parse(JSON.stringify(calendar)));
  assert.deepEqual(Weather.at(restored,region,low),live(warning,low));
  assert.equal(Weather.at(restored,region,high).kind,'snow');
});

test('fronts travel both ways, shelter softens wind and isolated rocks leave the basin climate intact',()=>{
  const terrain={at:()=> 'ridge',habitat:()=> 'desert',altitude:()=>.1,moisture:()=>.1};
  const west=Weather.site(3,terrain,200,1400), east=Weather.site(3,terrain,1900,1400);
  assert.equal(west.desert,1);
  const exposed=Weather.site(3,{...terrain,habitat:()=> 'ridge'},200,1400);
  const forest=Weather.site(3,{...terrain,habitat:()=> 'forest'},200,1400);
  let eastward=0,westward=0;
  for(let day=0;day<400;day++){
    const calendar={seed:17,elapsedMs:day*Clock.DAY};
    assert.ok(Weather.at(calendar,3,exposed).wind>Weather.at(calendar,3,forest).wind);
    const other=Weather.schedule(calendar,3,day,east);
    for(const e of Weather.schedule(calendar,3,day,west)){
      const pair=other.find(f=>e.id===f.id);
      if(!pair)continue;
      if(pair.atMs>e.atMs)eastward++;
      if(pair.atMs<e.atMs)westward++;
    }
  }
  assert.ok(eastward>westward&&westward>0);
});

test('only the scheduled surface controls footing, cast reservations, boats and swimmers through thaw',()=>{
  const surface=require(sourcePath('seasonal_surface'));
  const pond={region:6,salinity:'fresh',bodyId:'pond',kind:'pond',habitat:'meadow-pond'};
  const lake={region:7,salinity:'fresh',bodyId:'lake',kind:'lake',habitat:'north-lake'};
  const map={w:2,h:1,freshwater:new Set([0,1]),hydrology:{profileAt:x=>x?lake:pond}};
  const hydro={sample:(_,x)=>map.hydrology.profileAt(x)};
  const world={calendar:Clock.fresh(31),slots:[{}],iceHoles:[1]};
  const mask=day=>{
    world.calendar.elapsedMs=Clock.DAY*day;
    return surface.mask(map,world,hydro,Clock.DAY);
  };
  assert.deepEqual(surface.events(world,30*Clock.DAY,40*Clock.DAY,Clock.DAY).map(e=>e.atMs/Clock.DAY),[31,33,39]);
  assert.equal(mask(30).frozenBodyIds.size,0);
  assert.deepEqual([...mask(31).frozenBodyIds],['pond']);
  assert.deepEqual([...mask(33).frozenBodyIds],['pond','lake']);
  assert.deepEqual([...mask(33).holes],[1]);
  world.slots=[{swim:true,pos:[0,0]},{boats:{fleet:[{id:'hull',x:1,y:0}]}}];
  const blocked=mask(35);
  assert.equal(blocked.frozenBodyIds.size,0);
  assert.equal(blocked.deferred.length,2);
  world.slots[0].swim=false;
  assert.equal(surface.released(map,blocked.deferred,0,world.slots[0],hydro),true);
  world.slots=[{pos:[0,0]}];
  surface.reserveCasts(map,world,hydro,()=>({id:'open',context:{waterTile:[0,0]}}));
  assert.deepEqual([...mask(38).frozenBodyIds],['lake']);
  surface.reserveCasts(map,world,hydro,()=>({id:'hole',context:{waterTile:[1,0],iceHole:1}}));
  assert.deepEqual([...mask(39).frozenBodyIds],['lake']);
  surface.reserveCasts(map,world,hydro,()=>null);
  assert.equal(mask(39).frozenBodyIds.size,0);
  assert.equal(mask(39).holes.size,0);
  world.slots.push({swim:true,pos:[1,0]});
  assert.equal(surface.recover(world,p=>p[1]===0,()=>[0,1]),true);
  assert.deepEqual(world.slots.map(s=>s.pos),[[0,1],[1,0]]);
});
