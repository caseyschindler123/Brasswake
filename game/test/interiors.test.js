const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Buildings = require('../src/buildings');
const Interiors = require('../src/interiors');
const LandmarkFootprints = require('../src/landmark_footprints');
const Movement = require('../src/movement');
const InteractionRules = require('../src/interaction_rules');

const regions = Array.from({length:8}, (_, n) => n + 1);
const streetRooms = [
  ['tavern',7,7,['south','east']], ['bank',6,6,['south','east']], ['shop',6,5,['south','east']],
  ['guild',7,5,['south']], ['casino',7,5,['south']], ['dojo',7,5,['south']],
  ['house',5,4,['south']], ['cottage',5,4,['south']],
];
const source = fs.readFileSync(path.resolve(__dirname,'../src/scene_venues.js'), 'utf8');
const livingSource = fs.readFileSync(path.resolve(__dirname,'../src/scene_living.js'), 'utf8');
const neighbors = [[0,-1], [1,0], [0,1], [-1,0]];

test('all eight town kits compile distinct usable frontages, preserve both public shop doors, and leave actual exterior space', () => {
  for (const r of regions) for (const [slot, w, h, doors] of streetRooms) {
    const diagram = Interiors.frontage(slot,w,h,r);
    const plan = Buildings.compile({ id:slot+r, w,h,doors,diagram });
    assert.deepEqual(plan.doors.map(d=>d.side), doors);
    assert.ok(plan.tiles.includes(Buildings.VOID), slot + ' has a physical setback');
    for (const d of plan.doors) assert.ok(Buildings.walkable(plan,d.inside.x,d.inside.y));
  }
  assert.notDeepEqual(Interiors.frontage('tavern',7,7,1), Interiors.frontage('tavern',7,7,2));
  assert.equal(new Set(regions.map(r=>Interiors.civic[r].name)).size, 8);
  assert.equal(new Set(regions.map(r=>Interiors.civic[r].shape)).size, 3);
});

function canvas(w,h) {
  const noop=()=>{};
  return { width:w, height:h, getContext:()=>new Proxy({createLinearGradient:()=>({addColorStop:noop})}, { get:(target,key)=>target[key]||noop, set:()=>true }) };
}
function fixture() {
  const world = { w:80, h:80, venues:new Map(), venueStairs:new Map(), props:[], ents:[], occ:new Map(), solid:new Uint8Array(6400) };
  let time=0;
  const sounds=[];
  const api = { world, map:world, actorFootprint:()=>false, fitRegionalInterior:()=>{}, IMG:{}, have:name=>!!api.IMG[name], lh:im=>im.height/3,lw:im=>im.width/3, P:{x:1,y:1,fx:1,fy:1}, Buildings, Interiors, LandmarkFootprints, Movement, T:16, K:3, mk:canvas, AD:null,document:{createElement:()=>canvas(0,0)},
    BIO:Object.fromEntries(regions.map(r=>[r,{}])), chartSteps:neighbors,
    performance:{ now:()=>time }, clamp:(n,a,b)=>Math.max(a,Math.min(b,n)), emit:s=>sounds.push(s),
    folkSprite:()=>null, architecturePiece:()=>null, worldPiece:()=>null, host:{regionName:r=>'Region '+r},
    chartOpen:(m,x,y)=>x>=0 && y>=0 && x<m.w && y<m.h && !m.solid[y*m.w+x] && !m.occ.has(y*m.w+x),
    reserveFloorFurniture(m,room,i) {
      m.solid[i]=1;
      (room.furnitureReservations??=new Set()).add(i);
    },
    floorFurnitureReservation(m,floor,x,y) {
      if(!floor)return false;
      const {building:b,room}=floor;
      return room.blds[0].furnitureReservations?.has((y-b.y)*room.w+x-b.x)||false;
    },
    floorSolidHit:()=>null,
    buildingFloorHit:()=>null,
    addEnt(m,e) { Object.assign(e,{fx:e.x,fy:e.y}); m.ents.push(e); m.occ.set(e.y*m.w+e.x,e); return e; },
    worldBuilding(m,b,opts) {
      b.plan=Buildings.compile({id:opts.id||'hall',x:b.x,y:b.y,w:b.w,h:b.h,diagram:opts.diagram,doors:opts.doors});
      b.name=opts.name; b.foundation=opts.foundation; b.room={fl:'floor'};
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)
        m.solid[(b.y+y)*m.w+b.x+x]=b.plan.tiles[y*b.w+x]===Buildings.WALL?1:0;
    },
    interactionDistance:e=>InteractionRules.distance(api.P,e,api.map),
    go(m,x,y) { api.map=m; Object.assign(api.P,{x,y,fx:x,fy:y}); },
  };
  const view=fs.readFileSync(path.join(__dirname,'../src/building_view.js'),'utf8');
  const methods=vm.runInNewContext(view+'\n'+source+'\n'+livingSource+'\n({ venueGroundStair, venueUpper, venueBlocks, venueStairStepClear, moveOnStairs, restoreVenue, venueState, venueLift, venueFlight, venueStairArt, venueStairLayers, dojoFurnishings, venueDoors, venueProp })', api);
  return { api, methods, sounds, tick(ms) {time+=ms;} };
}
function floorFlood(m, entry, target) {
  const queue=[entry], seen=new Set([entry.join(',')]);
  for(let head=0;head<queue.length;head++) {
    const [x,y]=queue[head];
    if(x===target[0] && y===target[1]) return true;
    for(const [dx,dy] of neighbors) {
      const nx=x+dx,ny=y+dy,key=nx+','+ny;
      if(nx<0||ny<0||nx>=m.w||ny>=m.h||seen.has(key)||m.solid[ny*m.w+nx]||m.occ.has(ny*m.w+nx)) continue;
      seen.add(key); queue.push([nx,ny]);
    }
  }
  return false;
}

function groundVenue(api,methods,r,type) {
  const civic=Interiors.civic[r];
  const {w,h}=type==='bank'?Interiors.landmarkPlan('bank',r):type==='healer'?{w:7,h:5}:type==='tavern'?{w:7,h:7}:civic;
  const shape=type==='civic'&&civic.shape==='court'?'courtyard':type==='civic'&&civic.shape==='L'?'L':'rect';
  const plan=Buildings.compile({id:type+r,w,h,shape,diagram:type==='bank'?Interiors.landmarkPlan(type,r).diagram:type==='tavern'?Interiors.frontage(type,w,h,r):undefined});
  const building={name:type,w,h,plan,x:10,y:10,r,foundation:type==='bank'?Interiors.landmarkPlan(type,r).foundation:undefined};
  methods.venueGroundStair(api.world,building,type,type,type==='bank'?-1:1);
  return api.world.venues.get(plan.id);
}

test('painted stairs register an open shaft above and a full flight below at both landings', () => {
  const {api,methods}=fixture();
  assert.equal(methods.venueStairArt(false),null);
  const ascent=canvas(93,198),descent=canvas(87,72);
  api.IMG={'venues/ascent.webp':{im:ascent},'venues/descent.webp':{im:descent}};
  for(const r of regions)for(const type of ['tavern','bank']){
    const v=groundVenue(api,methods,r,type),b=v.building,cellar=v.floor<0;
    const flight=methods.venueFlight(v);
    b.inside=true;
    for(const atRoom of [false,true]){
      api.P.venueFloor=atRoom?v:null;
      const above=cellar?!atRoom:atRoom;
      const layers=[];methods.venueStairLayers(b,layers);
      const [,art,x,y]=layers[0];
      assert.equal(art,above?descent:ascent);
      assert.equal(x+art.width/6,flight.center);
      if(above){
        assert.ok(y<=flight.top && y+art.height/3>flight.top);
        if(cellar)assert.ok(y+art.height/3<=(b.y+b.h)*16);
      }else assert.equal(y+art.height/3,flight.bottom+1);
    }
    api.P.venueSteps=v;
    api.P.fy=v.street[1]-.5*v.floor;
    assert.equal(methods.venueLift(),0);
    assert.equal(api.P.fy*16+15,cellar?flight.top:flight.bottom);
    api.P.fy=v.landing[1]+.5*v.floor;
    assert.equal(methods.venueLift(),38*v.floor);
    assert.equal(api.P.fy*16+15-methods.venueLift(),cellar?flight.bottom:flight.top);
    api.P.venueSteps=null;
    api.P.venueFloor=null;
  }
});

test('all 24 upper rooms and eight cellars match their footprints and have reachable stairs and staff', () => {
  const {api,methods}=fixture();
  for(const r of regions)for(const type of ['tavern','healer','civic','bank']){
    const venue=groundVenue(api,methods,r,type), room=methods.venueUpper(venue);
    assert.ok(room.blds[0].indoor);
    assert.equal(room.blds[0].fa,0);
    assert.ok(api.chartOpen(room,...room.entry));
    assert.equal(room.dungeon,false);
    assert.equal(room.w,venue.building.w);
    assert.equal(room.h,venue.building.h);
    venue.building.plan.tiles.forEach((t,i)=>{
      if(t===Buildings.VOID||t===Buildings.COURT)assert.equal(room.solid[i],1);
    });
    const staff=room.ents.find(e=>e.kind==='folk');
    assert.ok(staff,type+' '+r+' staff');
    const {x,y}=venue.building;
    const tread=[venue.stair.x-x,venue.stair.y-y];
    assert.equal(room.solid[tread[1]*room.w+tread[0]],1,type+' '+r+' stairwell cuts the floor');
    assert.equal(Math.abs(tread[0]-room.entry[0])+Math.abs(tread[1]-room.entry[1]),1);
    assert.ok(neighbors.some(([dx,dy])=>floorFlood(room,room.entry,[staff.x-x+dx,staff.y-y+dy])),type+' '+r);
    if(type==='healer'){
      assert.ok(room.blds[0].furniture.some(f=>f.p.endsWith('_bed')));
      assert.ok(room.blds[0].furniture.some(f=>f.p==='venue_medicine'));
    }
  }
});

test('cold entry checks household furniture and avoids a stair tread before the player exists', () => {
  const {api,methods}=fixture(), {world}=api;
  const venue=groundVenue(api,methods,1,'bank');
  const scene=fs.readFileSync(path.resolve(__dirname,'../src/scene_b.js'),'utf8');
  const collision=scene.slice(scene.indexOf('function playerBlocked('),scene.indexOf('const playerMovementTile='));
  const building={home:{},x:1,y:1};
  world.estates={building:new Map([[2*world.w+3,building]])};
  const checks=[];
  const arena=fs.readFileSync(path.resolve(__dirname,'../src/scene_pilgrimage.js'),'utf8');
  const arenaCollision=arena.slice(arena.indexOf('function pilgrimageGroundPlayerBlocked('),arena.indexOf('function pilgrimageGroundCover('));
  const blocked=vm.runInNewContext(arenaCollision+collision+'\nplayerBlocked',{
    pilgrimageBout:null,
    P:null,world,map:world,householdBlocked:(home,floor,x,y)=>{checks.push([floor,x,y]);return true;}
  });
  assert.equal(blocked(3,2),true);
  assert.deepEqual(checks,[[0,2,1]]);
  world.pilgrimageCells=new Map([[2*world.w+4,{solid:()=>true}]]);
  assert.equal(blocked(4,2),true);
  assert.deepEqual(checks,[[0,2,1]]);
  api.map=world;
  api.P=null;
  assert.equal(methods.venueBlocks(venue.stair.x,venue.stair.y),true);
});

test('upper floors and cellars share the world view, restore coordinates and return along the stair', () => {
  for(const type of ['bank','tavern']){
    const {api,methods}=fixture(), {world}=api;
    const venue=groundVenue(api,methods,1,type);
    const {x,y}=venue.stair;
    const [sx,sy]=venue.street, [ux,uy]=venue.landing;
    api.go(world,x-1,y);
    assert.equal(methods.venueBlocks(x,y),true);
    api.go(world,sx,sy);
    assert.equal(methods.venueBlocks(x,y),false);
    Object.assign(api.P,{x,y,fx:x,fy:y});
    methods.moveOnStairs(sx,sy);
    assert.equal(api.P.venueSteps,venue);
    assert.equal(methods.venueBlocks(x-1,y),true);
    assert.equal(methods.venueState().id,venue.id);
    api.P.fy=sy;
    methods.moveOnStairs(x,y);
    assert.equal(api.P.venueSteps,null,'reversing before the landing stays on the starting floor');
    assert.equal(api.P.venueFloor,undefined);
    api.go(world,sx,sy);
    Object.assign(api.P,{x,y,fx:x,fy:y});
    methods.moveOnStairs(sx,sy);
    Object.assign(api.P,{x:ux,y:uy,fx:ux,fy:uy});
    methods.moveOnStairs(x,y);
    assert.equal(api.map,world);
    const saved=methods.venueState();
    assert.deepEqual({...saved,back:Array.from(saved.back)},{v:1,id:venue.id,r:1,f:venue.floor,x:ux-venue.building.x,y:uy-venue.building.y,back:[sx,sy]});
    api.P.venueFloor=null;
    api.go(world,sx,sy);
    assert.equal(methods.restoreVenue({...saved,r:2}),false);
    assert.equal(methods.restoreVenue({...saved,id:'missing'}),false);
    if(type==='bank'){
      assert.equal(methods.restoreVenue({...saved,x:6,y:6}),true,'valid former cellar tile beyond the new rear wall');
      assert.deepEqual([api.P.x,api.P.y],[ux,uy]);
    }
    assert.equal(methods.restoreVenue({...saved,x:9999,y:-2}),true);
    assert.deepEqual([api.P.x,api.P.y],[ux,uy]);
    assert.equal(methods.venueBlocks(x,y),false);
    Object.assign(api.P,{x,y,fx:x,fy:y});
    methods.moveOnStairs(ux,uy);
    Object.assign(api.P,{x:sx,y:sy,fx:sx,fy:sy});
    methods.moveOnStairs(x,y);
    assert.equal(api.map,world);
    assert.equal(methods.venueState(),null);
  }
});

test('Haverly stairs take an off-centre approach both ways and ignore crossing the mouth sideways',()=>{
  const {api,methods}=fixture(),{world}=api;
  const flight=groundVenue(api,methods,3,'dojo');
  const {x,y}=flight.stair;
  flight.stairEdges=[x-.78,x+.5];
  let changes=0;
  api.host.venueChanged=()=>changes++;
  world.wideVenueStairs=new Map([[y*world.w+x-1,[flight]]]);
  const walk=(dx,dy,d)=>Movement.advance(api.P,dx,dy,d,(x,y)=>methods.venueBlocks(x,y,true)??false,
    undefined,methods.venueStairStepClear,undefined,methods.moveOnStairs);
  const offsets=[-.39,-.58,.30,.41];
  for(const offset of offsets){
    api.go(world,...flight.street);
    api.P.fx+=offset;
    api.P.x=Math.round(api.P.fx);
    walk(0,-1,1.85);
    assert.equal(api.P.venueFloor?.id,flight.id,'held ascent at offset '+offset);
    assert.equal(api.P.venueSteps,null);
    walk(0,1,1.9);
    assert.equal(api.P.venueFloor,null,'held descent at offset '+offset);
    assert.equal(api.P.venueSteps,null);
  }
  api.go(world,x-1,flight.street[1]);
  delete api.P.venueFloor;
  delete api.P.venueSteps;
  api.P.fy-=.48;
  walk(1,0,.9);
  assert.equal(api.P.venueFloor,undefined);
  assert.equal(api.P.venueSteps,undefined);
  assert.ok(api.P.fx>x-.2,'the landing remains usable as a walkway');
  assert.equal(changes,offsets.length*2);
  const [sx,sy]=flight.street;
  assert.equal(methods.venueStairStepClear(sx-.72,sy-.48,sx-.72,sy-.52,.10),true);
  assert.equal(methods.venueStairStepClear(sx-.72,sy-.48,sx-.72,sy-.52,.25),false);
});

test('every dojo has an ordinary south doorway and a clear ring in the full hall footprint', () => {
  for(const r of regions){
    const {api,methods}=fixture(),spec=Interiors.landmarkPlan('dojo',r);
    const b={x:10,y:10,w:spec.w,h:spec.h,r};
    api.world.props=[];
    api.worldBuilding(api.world,b,{name:'Dojo',id:'dojo-'+r,doors:['south'],diagram:spec.diagram});
    methods.dojoFurnishings(api.world,b);
    const door=b.plan.doors[0];
    assert.ok(Buildings.walkable(b.plan,door.x,door.y));
    const index=(x,y)=>(b.y+y)*api.world.w+b.x+x;
    assert.equal(b.h,7);
    assert.equal(require('../src/landmark_footprints').contains(spec.foundation.points,0,0),false);
    assert.equal(door.x,6);
    assert.equal(door.y,6);
    assert.equal(api.world.solid[index(4,2)],1);
    const entrance=[b.x+door.inside.x,b.y+door.inside.y];
    for(const [x,y] of [[6,5],[6,4],[6,2],[5,4],[8,4]])assert.ok(floorFlood(api.world,entrance,[b.x+x,b.y+y]));
    for(const e of api.world.ents)assert.equal(b.plan.tiles[(e.y-b.y)*b.w+e.x-b.x],Buildings.FLOOR);
    assert.equal(api.world.ents.filter(e=>e.kind==='dummy').length,3);
  }
});

test('door leaves swing progressively and sound once opening and once closing', () => {
  const {api,methods,tick,sounds}=fixture();
  const b={x:10,y:10,w:5,h:5,r:1,by:15*16-1,fa:1,
    plan:Buildings.compile({id:'door-motion',w:5,h:5,doors:['south']}),slot:'house'};
  const door=b.plan.doors[0],x=b.x+door.x,y=b.y+door.y;
  api.go(api.world,x,y+3);
  methods.venueDoors(b,[]);
  assert.equal(b.doorMotion[0].amount,0);
  api.go(api.world,x,y+1);
  tick(75); methods.venueDoors(b,[]);
  assert.ok(b.doorMotion[0].amount>0&&b.doorMotion[0].amount<1);
  for(let i=0;i<5;i++){tick(80);methods.venueDoors(b,[]);}
  assert.equal(b.doorMotion[0].amount,1);
  assert.deepEqual(sounds,['door']);
  api.go(api.world,x,y+3);
  for(let i=0;i<5;i++){tick(80);methods.venueDoors(b,[]);}
  assert.equal(b.doorMotion[0].amount,0);
  assert.deepEqual(sounds,['door','door']);
});

test('interior saves retain only bounded coordinates and a canonical building reference', () => {
  const good={v:1,id:'building-7-620-145',r:7,f:1,x:3,y:2,back:[623,151]};
  const normalized=Interiors.normalizeProgress({...good,debug:'discard'});
  assert.deepEqual(normalized,good);
  assert.notEqual(normalized.back,good.back);
  const [width,height]=require('../src/geography').size;
  const expanded={...good,back:[width-1,height-1]};
  assert.deepEqual(Interiors.normalizeProgress(expanded),expanded);
  const estate={...expanded,id:'estate:expanded-house',layout:2,f:0};
  assert.deepEqual(Interiors.normalizeProgress(estate),estate);
  for(const bad of [null,{}, {...good,v:2},{...good,r:0},{...good,r:9},{...good,f:0},
    {...good,id:'A\nB'},{...good,id:'x'.repeat(97)},{...good,x:128},{...good,y:-1},
    {...good,back:[width,0]},{...good,back:[0,height]},{...good,back:[1.5,2]}]) {
    assert.equal(Interiors.normalizeProgress(bad),null);
  }
});

test('all registered wall faces stop the foot on both sides and allow travel through the open jambs',()=>{
  const radius=Movement.radius;
  for(const id of Object.keys(LandmarkFootprints.traces)){
    const shape=LandmarkFootprints.compile(id);
    for(const {a,b,door} of shape.edges){
      const [ax,ay]=a,[bx,by]=b,length=Math.hypot(bx-ax,by-ay);
      const ex=(bx-ax)/length,ey=(by-ay)/length,mx=(ax+bx)/2,my=(ay+by)/2;
      const at=(offset,tangent=0)=>[mx-ey*offset+ex*tangent,my+ex*offset+ey*tangent];
      for(const sign of [1,-1]){
        const start=at(sign*(radius+.05)),end=at(-sign*(radius+.05));
        assert.equal(LandmarkFootprints.clear(shape,...start,...end,radius),door,id+' wall crossing');
        assert.equal(LandmarkFootprints.clear(shape,...start,...end,radius,true),false,id+' sealed cellar');
        if(length<1||door)continue;
        assert.ok(LandmarkFootprints.clear(shape,...start,...at(sign*(radius+.05),.2),radius),id+' along wall');
        assert.equal(LandmarkFootprints.clear(shape,...start,...at(sign*(radius-.05),.15),radius),false,id+' diagonal approach');
      }
      if(door){
        assert.equal(LandmarkFootprints.clear(shape,ax+.02,ay-.35,ax+.02,ay+.35,radius),false,id+' left jamb');
        assert.equal(LandmarkFootprints.clear(shape,bx-.02,by-.35,bx-.02,by+.35,radius),false,id+' right jamb');
      }
    }
  }
});

test('diagonal input follows the raised brass rim on the west half of the fifth dojo',()=>{
  const shape=LandmarkFootprints.compile('dojo-5'),hero={fx:4,fy:7,x:4,y:7};
  const probe=(x,y,nx,ny)=>LandmarkFootprints.footClear(shape,x,y,nx,ny,Movement.radius);
  const slide=(x,y,nx,ny)=>LandmarkFootprints.footSlide(shape,x,y,nx,ny,Movement.radius);
  Movement.advance(hero,0,-1,1.5,()=>false,undefined,probe,slide);
  const at=hero.fx;
  Movement.advance(hero,-1,-1,1,()=>false,undefined,probe,slide);
  assert.ok(hero.fx<at-.6);
  assert.ok(!LandmarkFootprints.footInside(shape,hero.fx,hero.fy));
  assert.ok(probe(hero.fx,hero.fy,hero.fx,hero.fy));
});
