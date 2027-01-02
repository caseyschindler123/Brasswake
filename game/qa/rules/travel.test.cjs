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

test('foot pace skips riding checks and riders use current terrain, danger and load',()=>{
  const game=fs.readFileSync(require.resolve('../../src/game'),'utf8');
  const context=game.slice(game.indexOf('function mountContext()'),game.indexOf('function mounted()'));
  const speed=game.slice(game.indexOf('travelSpeed:(running,ordinary)'),game.indexOf(', inspectService: inspectServiceLocation'));
  let rider=null,outdoors=0,pursuits=0,danger=false;
  const state={S:{},sceneUp:true,rankedBout:false,F:null,Q:null,DU:null,
    Scene:{outdoors:()=>{outdoors++;return true;},isSwimming:()=>false,inDungeon:()=>false,
      inShip:()=>false,piloting:()=>false,onRidingRoad:()=>false},
    activePursuit:()=>{pursuits++;return danger;},carried:()=>({factor:.5}),gift:()=>false,
    ActorRig:{speed:()=>6},farmRider:()=>rider,Mounts:require('../../src/mounts'),
    Farm:{animals:{horse:{speed:1.5}}}};
  const pace=vm.runInNewContext(context+'\n({'+speed+'}).travelSpeed',state);
  assert.equal(pace(true,4),2);
  state.rankedBout=true;
  assert.equal(pace(false,3),3);
  assert.deepEqual([outdoors,pursuits],[0,0]);
  state.rankedBout=false;
  state.S.horse={owned:true,mounted:true};
  assert.ok(pace(true,4)>3);
  assert.deepEqual([outdoors,pursuits],[1,1]);
  danger=true;
  assert.equal(pace(true,4),2);
  state.S.horse.mounted=false;
  rider={species:'horse'};
  assert.equal(pace(true,4),2);
  danger=false;
  assert.equal(pace(true,4),4.5);
  assert.deepEqual([outdoors,pursuits],[4,4]);
});

test('country roads follow an open verge and leave narrow causeways straight',()=>{
  const road=Routes.axisPath([8,20],[64,20]);
  const north=([,y])=>y<=20;
  const path=Routes.ease(road,(_,next)=>next.every(north));
  assert.deepEqual(path[0],road[0]);
  assert.deepEqual(path.at(-1),road.at(-1));
  assert.ok(path.every(north)&&path.some(([,y])=>y<20));
  assert.equal(Routes.audit(path,()=>true,()=>true),null);
  assert.equal(Routes.ease(road,(_,next)=>next.every(([,y])=>y===20)),road);
  assert.equal(Routes.ease(null,()=>true),null);
});

test('country bends move the actual tread only when both directions and the entire old cut are safe',()=>{
  const code=fs.readFileSync(require.resolve('../../src/scene_routes'),'utf8');
  const part=code.slice(code.indexOf('function countryRoadBends('),code.indexOf('function fitWorldRouteLedger('));
  const bends=vm.runInNewContext(part+'\ncountryRoadBends',{WorldRoutes:Routes,
    savedPlotGuard:()=>()=>false,Geography:{inTown:()=>false}});
  const corner=[20,8],path=[...Routes.axisPath([8,8],corner),...Routes.axisPath(corner,[20,20]).slice(1)];
  const index=(x,y)=>y*32+x;
  function fixture(){
    const m={w:32,h:32,pal:[{}],surveyRoadCrossings:[],roadScratch:{tracks:[path],verge:new Map()}};
    for(const key of ['b','t','keep','o','solid','townPublic','surface','fo'])m[key]=new Uint8Array(32*32);
    for(const key of ['occ','bridgeWater','freshwater','regionalLanes','regionalGradeCells','regionalDecks',
      'doorApproaches','stairApproaches','landmarkCells','fixedCampCells','campSpawnCells','forageParcels',
      'campDeck','measuredStairs'])m[key]=new Set();
    for(const [x,y] of path)for(const i of [index(x,y),index(x+1,y)]){
      m.t[i]=2;m.keep[i]=1;m.roadScratch.verge.set(i,1);
    }
    return m;
  }
  const m=fixture(),next=bends(m,()=>true,()=>true).fit(path,1);
  assert.ok(next.length<path.length);
  assert.equal(m.t[index(...corner)],1);
  assert.equal(Routes.audit(next,(x,y)=>m.t[index(x,y)]===2,()=>true),null);
  const track=fixture();
  bends(track,()=>true,()=>true).finish();
  assert.equal(track.t[index(...corner)],1);
  // The same L is now provisional. The final walk touches both ends.
  // Keep a single tie to the two-cell boardwalk, never the old loop.
  const cut=fixture(),wet=index(20,16),landing=wet+32;
  cut.roadScratch.tracks=[];
  cut.roadScratch.cuts=new Map(cut.roadScratch.verge);
  cut.t[wet]=cut.t[landing]=6;
  cut.regionalDecks.add(wet);
  cut.regionalLanes.add(landing);
  cut.roadScratch.cuts.set(index(20,19),5);
  const fitCut=bends(cut,()=>true,()=>true);
  fitCut.claim(index(8,8));
  fitCut.claim(index(20,20));
  const collision=cut.solid.slice();
  fitCut.finish();
  assert.equal(cut.t[index(20,8)],1,'redundant corner survives');
  assert.equal(cut.t[index(21,8)],1,'redundant shoulder survives');
  assert.equal(cut.t[wet],6);
  assert.equal(cut.t[landing],6);
  assert.equal(cut.t[index(20,18)],2,'shore connection severed');
  assert.equal(cut.t[index(20,19)],2);
  assert.equal(cut.t[index(20,20)],2);
  assert.deepEqual(cut.solid,collision);
  for(const reason of ['bridge','wet','branch','reverse','claim']){
    const held=fixture();
    if(reason==='bridge')held.surveyRoadCrossings.push({walk:[corner]});
    if(reason==='wet')held.freshwater.add(index(...corner));
    if(reason==='branch')held.t[index(20,7)]=2;
    const before=held.t.slice();
    const fit=bends(held,()=>true,(x,y,u,v)=>reason!=='reverse'||x<=u||y<=v);
    if(reason==='claim')fit.claim(index(...corner));
    assert.equal(fit.fit(path,1),path,reason);
    fit.finish();
    assert.deepEqual(held.t,before,reason);
  }
});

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

test('preview stays inside the displayed year and paints only local weather at the selected instant', () => {
  const Screen = require(sourcePath('calendar_screen'));
  const saved = Clock.fresh(184);
  saved.elapsedMs = 41 * Clock.DAY + Clock.DAY / 2;
  const now = Clock.snapshot(saved);
  const before = structuredClone(now);
  for (const [day, minute] of [[39,0],[80,0],[40,-1],[79,1440],[40,0.5],[42,NaN],[42,'180']])
    assert.equal(Screen.preview(now, day, minute), null);
  assert.equal(Screen.preview(now,79,1439).season,'winter');
  assert.deepEqual(Screen.preview(now,40,0), Clock.snapshot({elapsedMs:40*Clock.DAY}));
  for (const day of [40,55,64,79]) {
    for (const area of [1,3,5,7]) {
      const events = Weather.schedule(saved,area,day);
      for (let minute=0; minute<1440; minute+=11) {
        const chosen = Screen.preview(now,day,minute);
        const actual = Weather.at({...saved,elapsedMs:chosen.elapsedMs},area);
        const label = Screen.describeWeather(actual);
        assert.ok(Screen.conditions(chosen,events).startsWith(label), label);
      }
    }
  }
  const noon = now.elapsedMs;
  const rain = [{kind:'rain',label:'Rain',atMs:noon,endMs:noon+Clock.DAY/1440}];
  assert.equal(Screen.conditions(now,rain), 'Rain until 12:01 PM');
  assert.equal(Screen.conditions(Screen.preview(now,41,721),rain), 'Clear for the rest of the day');
  assert.equal(Screen.conditions(Screen.preview(now,41,719),rain), 'Clear · Rain at 12:00 PM');
  assert.deepEqual(['clear','cloud','rain','snow','mist','ash'].map(k=>Screen.skyCell('day',k)),[4,6,7,8,9,10]);
  assert.deepEqual(['clear','cloud'].map(k=>Screen.skyCell('night',k)),[5,11]);
  assert.deepEqual(now,before);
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

test('bare wash can be crossed by a line, but cannot be highlighted or fished',()=>{
  const w=18,h=12,n=w*h, at=(x,y)=>x+y*w;
  const m={w,h,t:new Uint8Array(n).fill(4),b:new Uint8Array(n),reg:new Uint8Array(n).fill(3),
    pal:[{}],solid:[],boatWater:new Uint8Array(n).fill(1),waterBed:new Uint8Array(n),
    hydrology:{ice:new Map()},shoreField:new Uint8Array(n).fill(190)};
  const dry={x:2,y:5},wash={x:4,y:5},edge={x:6,y:5};
  m.t[at(2,5)]=0;
  for(let i=0;i<n;i++)m.waterBed[i]=8+Math.min(5,Math.max(1,i%w-2));
  assert.equal(Water.castLane(m,4,5),true);
  for(const x of [3,4,5]){
    assert.equal(Water.castWater(m,x,5),false);
    assert.equal(Water.waterProfile(m,x,5).patchReachable,false);
    assert.equal(Water.waterProfile(m,x,5).depth,'shallow');
  }
  assert.equal(Water.inspectCastOpportunity(m,dry,wash),null);
  assert.equal(Water.fishableWater(m,dry,wash),null);
  assert.equal(Water.fishableWater(m,{...wash,boatId:3},wash),null);
  assert.equal(Water.shoreCastClear(m,2,5,6,5),true);
  assert.equal(Water.fishableWater(m,dry,edge).depth,'mid');
  assert.equal(Water.fishableWater(m,dry,{x:7,y:5}).depth,'mid','deep swimming alone cannot create trophy water');
  m.reg[at(6,5)]=7;
  m.shoreField[at(6,5)]=42;
  assert.equal(Water.waterProfile(m,6,5).habitat,'salt-reef','dark coastal edge remains shore habitat');
  m.reg[at(6,5)]=3;
  const profile=(x,y)=>Water.waterProfile(m,x,y);
  const candidates=[];
  for(let y=2;y<=9;y++)for(let x=3;x<=12;x++)candidates.push({...profile(x,y),x,y});
  const cast=require('../../src/fishing_cast');
  const targets=cast.patches({uid:'bank'},1,candidates,profile,60000,{});
  assert(targets.length);
  for(const target of targets){
    assert(target.x>=6);
    assert(target.patchTiles.every(([x,y])=>x>=6&&Water.castWater(m,x,y)));
  }
  m.harbourHullWater=new Set([at(4,5)]);
  assert.equal(Water.fishableWater(m,dry,edge),null,'a hull still blocks the lane');
});

test('shallow cover needs connected refuge and a stream-end pool keeps its own contact',()=>{
  const w=15,h=15,n=w*h,i=7*w+7;
  const m={w,h,t:new Uint8Array(n).fill(4),b:new Uint8Array(n).fill(1),reg:new Uint8Array(n).fill(3),
    pal:[{},{}],solid:[],waterBed:new Uint8Array(n).fill(3*8+1),freshwater:new Set([i,i+1]),
    hydrology:{ice:new Map(),lines:new Map(),mouths:new Map()}};
  let kind='lake';
  m.hydrology.profileAt=()=>({kind,bodyId:'reed',bank:2,poolId:kind==='pool'?'end':null});
  m.waterBed[i]=3*8+3;
  assert.equal(Water.castWater(m,7,7),false);
  m.waterBed[i+1]=3*8+4;
  assert.equal(Water.castWater(m,7,7),true);
  const wader={x:7,y:7,wading:true}, target={x:8,y:7};
  assert.equal(Water.fishableWater(m,wader,target).access,'shore');
  assert.equal(Water.fishableWater(m,{...wader,mounted:true},target),null);
  assert.equal(Water.fishableWater(m,wader,wader),null);
  assert.equal(Water.shoreCastClear(m,7,7,8,7),false,'chart stances stay dry');
  m.harbourHullWater=new Set([i+1]);
  assert.equal(Water.castWater(m,7,7),false);
  m.harbourHullWater.clear();
  kind='stream';
  assert.equal(Water.castWater(m,7,7),false);
  kind='pool';
  m.waterBed[i+1]=3*8+2;
  assert.equal(Water.castWater(m,7,7),true);
  assert.equal(Water.waterProfile(m,7,7).poolId,'end');
  m.waterBed[i]=3*8+1;
  assert.equal(Water.castWater(m,7,7),false);
  m.hydrology.ice.set(i,'hole');
  assert.equal(Water.castWater(m,7,7),true);
});

test('a station in thin wash keeps its dry approach and identity when the cast can land farther out',()=>{
  const code=fs.readFileSync(sourcePath('scene_cartography'),'utf8');
  const fit=new Function('BoatRoutes','WorldAtlas','sit','shorelineRing',
    code.slice(0,code.indexOf('  function cartographySetup('))+';return fitNamedFishingWaters')(
      Water,{fishingDestinations:new Map()},(_,e,x,y)=>Object.assign(e,{x,y}),
      ()=>assert.fail('a local alternative should precede a wider search'));
  const w=16,h=16,n=w*h,origin=[3,7],bank=7*w+3;
  const entity={kind:'fish',fid:'shore',x:5,y:7,r:3,castAt:origin};
  const m={w,h,t:new Uint8Array(n).fill(4),b:new Uint8Array(n),reg:new Uint8Array(n).fill(3),
    solid:[],pal:[{}],keep:[],occ:new Map(),sites:[{id:'shore'}],ents:[entity],
    waterBed:new Uint8Array(n).fill(8+1),boatWater:new Uint8Array(n).fill(1)};
  m.t[bank]=0;
  m.waterBed[bank+4]=8+4;
  const reachable=new Uint8Array(n);
  reachable[bank]=1;
  fit(m,reachable);
  assert.deepEqual(entity.castAt,origin);
  assert.deepEqual([entity.x,entity.y],[7,7]);
  assert.deepEqual(m.sites[0],{id:'shore',x:7,y:7,castAt:origin});
  assert.equal(Water.shoreCastClear(m,...origin,7,7),true);

  // A provisional fit can be valid but far from the finished survey.
  const surveyed=new Function('BoatRoutes','WorldAtlas','sit','shorelineRing',
    code.slice(0,code.indexOf('  function cartographySetup('))+';return fitNamedFishingWaters')(
      Water,{fishingDestinations:new Map([['shore',{water:[7,7],approach:origin}]])},
      (_,e,x,y)=>Object.assign(e,{x,y}),(_,seed,ok)=>ok(...seed)&&seed);
  entity.x=11;
  entity.castAt=[14,7];
  m.t[7*w+14]=0;
  reachable[7*w+14]=1;
  m.waterBed[7*w+11]=8+4;
  assert.equal(Water.shoreCastClear(m,14,7,11,7),true);
  surveyed(m,reachable);
  assert.deepEqual([entity.x,entity.y,entity.castAt],[7,7,origin]);
});

test('legacy paid shore casts can recover across a wide shelf without changing their reservation',()=>{
  const survey=require('../../src/world_expansion_fishing');
  const active={id:'1:angler:cast:2',phase:'waiting',startedAt:1000,patch:{cell:[10,10],expires:13000},
    target:{x:10,y:10},candidate:{kind:'bite',species:'kept'},draw:.75,
    context:{bodyId:'test-lake',access:'shore',waterTile:[10,10],stance:[9,10]}};
  const world={slots:[{uid:'angler',fishingCast:{world:1,actor:'angler',sequence:2,active}}],
    fishingWater:{'10,10':17000}};
  const options={now:2000,worldId:1,moveSurface:([x,y])=>[x+100,y+100],legacyWaterAt:()=>({bodyId:'test-lake'}),
    currentWaterAt:(x,y)=>x===110&&y===110?{bodyId:'test-lake',patchReachable:true}:null,
    currentStanceAt:({stance:[x,y]})=>x===104&&y===110};
  const before=structuredClone(world);
  assert.equal(survey.migrate(world,options).ok,false,'a sixth tile stays beyond the line');
  assert.deepEqual(world,before);
  options.currentStanceAt=({stance:[x,y]})=>x===105&&y===110;
  assert.equal(survey.migrate(world,options).ok,true);
  assert.deepEqual(active.context.stance,[105,110]);
  assert.deepEqual(active.patch,{cell:[110,110],expires:13000});
  assert.deepEqual(world.fishingWater,{'110,110':17000});
  assert.deepEqual(active.candidate,before.slots[0].fishingCast.active.candidate);
  assert.equal(active.draw,.75);
  assert.equal(active.id,'1:angler:cast:2');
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

const Horses = require('../../src/mounts');
const epoch = Date.UTC(2026,11,28), twoDays = 48*60*60*1000;

test('the horse market covers all eight towns once per cycle and rotates the rarest mount', () => {
  const lanterns = new Set();
  const sequence = ['prize','prize','redbank','prize','prize','lantern','prize','redbank'];
  for (let cycle=0;cycle<8;cycle++) {
    for (let i=0;i<8;i++) {
      const now = epoch + (cycle*8+i)*twoDays, offer = Horses.market(now);
      assert.equal(offer.region,i+1);
      assert.equal(offer.grade,sequence[(i+8-cycle)%8]);
      assert.equal(offer.endsAt,now+twoDays);
      assert.deepEqual(Horses.market(offer.endsAt-1),offer);
      assert.notEqual(Horses.market(offer.endsAt).region,i+1);
      if (offer.grade==='lantern') lanterns.add(offer.region);
      for(let r=0;r<=8;r++) {
        const stock=Horses.stock(r,now);
        assert.equal(stock.length, r===offer.region ? 2 : 1);
        assert.equal(stock[0].breed,r ? Horses.regionalBreed(r) : 'bay');
        assert.equal(stock[0].price,650);
        for(const index of [0,2]) assert.ok(Horses.same(Horses.stall(r,index,now),stock[0]));
        assert.deepEqual(Horses.stall(r,1,now),stock[1]??null);
        if(r===offer.region) assert.deepEqual(stock[1],offer);
      }
    }
  }
  assert.equal(lanterns.size,8);
  assert.equal(Horses.market(epoch-1).region,8);
});

test('legacy mounts survive, unknown records stay recoverable, switching is free and purchases are local', () => {
  const bay=Horses.normalize({owned:true,mounted:true});
  assert.equal(bay.breed,'bay');
  assert.equal(bay.mounted,true);
  const original={owned:true,mounted:true,breed:'redbank-appaloosa'};
  const old=Horses.normalize(original);
  assert.equal(old.grade,'redbank');
  assert.equal(old.mounted,true);
  const unknown={breed:'future-horse',grade:'gold',mark:7};
  const recovered=Horses.normalize({owned:true,...unknown});
  assert.equal(recovered.breed,'bay');
  assert.deepEqual(recovered.collection[0],{owned:true,...unknown});
  assert.deepEqual(Horses.normalize(recovered),recovered);
  for(const breed of Object.keys(Horses.breeds)) {
    const migrated=Horses.normalize({owned:true,breed,mounted:true});
    assert.equal(migrated.breed,breed);
    assert.equal(migrated.mounted,true);
    assert.deepEqual(migrated.collection,[{breed,grade:migrated.grade}]);
    assert.deepEqual(Horses.normalize(JSON.parse(JSON.stringify(migrated))),migrated);
  }
  const future=Horses.normalize({...original,collection:[unknown]});
  assert.deepEqual(Horses.normalize(future),future);
  assert.deepEqual(future.collection.find(h=>h.breed===unknown.breed),unknown);
  assert.equal(Horses.select(future,unknown).ok,false);
  const [local,prize]=Horses.stock(1,epoch);
  const first=Horses.buy(old,15650,1,local,epoch);
  assert.equal(first.gold,15000);
  assert.equal(first.state.breed,old.breed);
  const paid=Horses.buy(first.state,first.gold,1,prize,epoch);
  assert.equal(paid.gold,0);
  assert.equal(paid.state.collection.length,3);
  assert.equal(Horses.buy(paid.state,90000,1,prize,epoch).reason,'owned');
  assert.equal(Horses.buy(old,14999,1,prize,epoch).reason,'gold');
  assert.equal(Horses.buy(old,90000,2,prize,epoch).ok,false);
  assert.equal(Horses.buy(old,90000,1,{...prize,price:1},epoch).ok,false);
  assert.equal(Horses.buy(old,90000,1,prize,prize.endsAt).ok,false);
  assert.equal(Horses.buy(old,90000,1,prize,epoch+64*twoDays).ok,false);
  assert.equal(Horses.select(old,prize).ok,false);
  const active=Horses.select(paid.state,prize).state;
  assert.equal(active.grade,'prize');
  assert.equal(active.breed,local.breed);
  assert.deepEqual(Horses.normalize(JSON.parse(JSON.stringify(active))),active);
  assert.equal(Horses.dismount(active).collection.length,3);
  assert.equal(Horses.select(active,local).state.grade,'regional');
  assert.equal(Horses.buy(undefined,650,1,local,epoch).state.collection.length,1);
  assert.equal(old.collection.length,1);
});

test('galloping bonuses only apply to roads and preserve the existing riding exclusions', () => {
  for(const [i,price,multiplier] of [[0,15000,1.85],[2,45000,2],[5,90000,2.1]]) {
    const now=epoch+i*twoDays, offer=Horses.market(now);
    const bought=Horses.buy(null,price,i+1,offer,now);
    assert.equal(bought.gold,0);
    const ctx={outdoors:true,road:true}, mount=Horses.toggle(bought.state,ctx).state;
    const travel=(context,pace=1)=>Horses.speed(mount,2,4,pace,context);
    assert.equal(travel(ctx),4*multiplier);
    assert.equal(travel(ctx,0),4);
    assert.equal(travel({...ctx,road:false}),4*1.7);
    for(const block of ['indoors','dungeon','ship','combat']){
      const location={...ctx,[block]:true};
      assert.equal(travel(location),2);
      assert.equal(Horses.enforceContext(mount,location).mounted,false);
    }
  }
  const legacy=Horses.normalize({owned:true,breed:'lantern-palomino',mounted:true});
  assert.equal(Horses.speed(legacy,2,4,1,{outdoors:true,road:true}),8.4);
});

test('stable confirmations bind the actor, contact, visit and current ownership', async () => {
  const buyer={gold:15650}, other={gold:15650};
  let actor=buyer, now=epoch, entry, next=0;
  const vendor={kind:'stablekeep',r:1}, scope={actorId:'A',worldId:1,sessionId:'live'};
  const navigation={current:()=>entry,push:target=>entry={...target,instanceId:++next}};
  const host=require('../../src/interface/menu_shop_host').create({
    actor:()=>actor,vendor:()=>vendor,scope:()=>scope,canUse:()=>true,now:()=>now,
    commit:op=>op(),mounts:Horses,regionName:r=>'Town '+r,navigation:()=>navigation
  });
  const shop=require('../../src/interface/menu_shop').create(host);
  const visit=()=>{
    host.push(vendor,'services.stable',{contactId:'stall',npcId:'keeper'});
    return host.context(entry);
  };
  const inspect=()=>shop.dispatch('inspect',visit().offers[1].id,entry);
  const confirm=()=>shop.dispatch('confirm',null,entry);
  inspect();
  actor=other;
  assert.equal((await confirm()).status,'rejected');
  actor=buyer;
  inspect();
  now+=64*twoDays; // Same town, breed, grade and price, different visit
  assert.equal((await confirm()).status,'rejected');
  assert.deepEqual(buyer,{gold:15650});
  inspect();
  assert.equal((await confirm()).status,'committed');
  assert.equal((await confirm()).status,'rejected');
  assert.equal(buyer.gold,650);
  assert.equal(visit().offers[1].operation,'select');
  actor=other;
  assert.equal(visit().offers[1].operation,'buy');
  assert.deepEqual(other,{gold:15650});
  vendor.blackwakeService='stable';
  const blackwake=visit();
  assert.deepEqual(blackwake.offers.map(o=>o.horse.breed),['bay']);
  assert.match(blackwake.note,/Town 1 · Prize Brine Coast Cob/);
});

test('flat-road travel uses physical distance and sweeps blockers even at the fastest gallop', t => {
  const movement=require(sourcePath('movement')), pace=require('../../src/actor_rig').speed(true);
  const road={outdoors:true,road:true};
  const ride=horse=>Horses.speed(Horses.toggle(Horses.buy(null,90000,horse.region??1,
    horse,horse.endsAt ? horse.endsAt-1 : epoch).state,road).state,1,pace,1,road);
  const rates=[Horses.stock(1,epoch)[0],...[0,2,5].map(i=>Horses.market(epoch+i*twoDays))].map(ride);
  const times=rates.map(speed=>{
    const rider={x:0,y:0,fx:0,fy:0};
    let steps=0;
    while(rider.fx<1000 && steps<15000){
      movement.advanceOnFoot(rider,1,0,speed/60,()=>false);
      steps++;
    }
    assert.equal(rider.x,1000);
    return Math.round(steps/60);
  });
  assert.deepEqual(times,[189,173,160,153]);
  t.diagnostic('1000 flat road tiles at 60 Hz, seconds '+times.join(', '));
  for(const dy of [0,1]){
    const rider={x:0,y:0,fx:0,fy:0};
    movement.advanceOnFoot(rider,1,dy,rates.at(-1),(x,y)=>x===1||y===1);
    assert.ok(rider.fx<=.5-movement.radius && rider.fy<=.5-movement.radius);
    assert.equal(rider.x,0);
    assert.equal(rider.y,0);
  }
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

test('Only idle dry footing can omit the water-step ownership read', () => {
  const code=fs.readFileSync(sourcePath('scene_water_locomotion'),'utf8');
  const P={fx:2,fy:2,path:[],walk:0}, waterFoot={};
  let reads=0, mode='walk';
  const step=new Function('P','host','waterMode','waterFoot',
    'const waterSurface=()=>true,inputAvailable=()=>true,map={},document={};'+
    code.slice(code.indexOf('function surfaceWaterStep('),code.indexOf('function waterTap('))+
    'return surfaceWaterStep;')(P,{waterPaused(){reads++;return true;}},()=>mode,waterFoot);
  for(let i=0;i<60;i++)assert.equal(step(.016,null),false);
  assert.equal(reads,0);
  const check = (manual=null) => {
    const before=structuredClone(P), prior=reads;
    assert.equal(step(.016,manual),true);
    assert.equal(reads,prior+1);
    assert.deepEqual(P,before);
  };
  check([1,0]);
  P.path=[[3,2]];check();P.path=[];
  for (const key of ['swim','wading','waterRide']) {P[key]=true;check();P[key]=false;}
  waterFoot.ice='stable';check();waterFoot.ice=null;
  for (mode of ['wade','ride-water','swim'])check();
});
