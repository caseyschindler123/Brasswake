'use strict';
const {sourcePath} = require('../source.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../../src/dungeons');
const Progress = require('../../src/dungeon_progress');
const Estates = require('../../src/estates');
const Services = require(sourcePath('world_services'));
const Adventurers = require('../../src/adventurers');
const World = require('../../src/world');

test('Boardwalks pair staggered flooded roads and require two clear approaches',()=>{
  const {roadSpans}=require('../../src/world/water_depth');
  const seven=[43,44,45,46,47,48,49],all=()=>true;
  const spans=(cells,landing=all)=>roadSpans(new Set(cells),20,landing);
  assert.deepEqual(spans(seven.slice(1)),[],'short crossing');
  assert.deepEqual(spans(seven,i=>i!==42),[],'blocked landing');
  assert.deepEqual(spans([...seven,...seven.slice(1,-1).map(i=>i+20)]),
    [{alongX:true,start:4,end:8,across:2,width:2}]);
  assert.deepEqual(spans(seven.map(i=>(i-40)*20+2)),
    [{alongX:false,start:3,end:9,across:2,width:1}]);
  assert.deepEqual(spans([...seven,51,52,53,54,55,56,57]),
    [{alongX:true,start:3,end:9,across:2,width:1}],'cannot double-book a landing');
});

test('An overlapping ridge walk reuses full-resolution stone and bounds retention',()=>{
  const source=require('node:fs').readFileSync(sourcePath('scene_b'),'utf8');
  const draws=[],project=[],blits=[];
  const ctx={K:3,zoom:2.3,vw:170,vh:300,gVer:1,performance:{now:()=>900},
    ridgeRetryAt:0,ridgeSheet:()=>true,paintRidge:(...args)=>draws.push(args),
    ridgePen:(cache,key,width,height)=>({canvas:{width,height},setTransform(...args){project.push(args);}})};
  const start=source.includes('const ridgeWindows=')?'const ridgeWindows=':'function paintReliefSkin(';
  const {draw,drop}=require('node:vm').runInNewContext(source.slice(source.indexOf(start),source.indexOf('function finishRockRelief('))+
    ';({draw:typeof drawRidgeWindow!=="undefined"?drawRidgeWindow:paintRidge,drop:typeof dropRidgeWindow!=="undefined"?dropRidgeWindow:null})',ctx);
  const g={drawImage(...args){blits.push(args);}},view={region:1};
  for(let i=0;i<40;i++)assert.ok(draw(g,view,3,50+i/3,150,330+i/3));
  assert.equal(draws.length,1,'Repeated full mountain draws');
  assert.equal(blits.length,40);
  const [first,x,y,w,h]=blits[0];
  assert.equal(w*3,first.width);
  assert.equal(h*3,first.height);
  assert.deepEqual(project[0],[3,0,0,3,-3*x,-3*y]);
  assert.ok(blits.every(([tile,u,v])=>tile===first&&u===x&&v===y));
  draw(g,view,3,110,150,390);
  assert.equal(first.width,0);
  const second=blits.at(-1)[0];
  ctx.gVer++;
  draw(g,view,3,110,150,390);
  assert.equal(second.width,0);
  const third=blits.at(-1)[0];
  drop(view);
  assert.equal(third.width,0);
  draw(g,view,0,0,1000,1000);
  assert.equal(draws.at(-1)[0],g,'direct fallback for an oversized view');
  ctx.ridgePen=()=>null;
  draw(g,view,3,110,150,390);
  assert.equal(draws.at(-1)[0],g,'direct fallback when a window is unavailable');
});

test('Mountain paint survives unavailable tint canvases, late loss and re-entry',()=>{
  const source=require('node:fs').readFileSync(sourcePath('scene_b'),'utf8');
  let mode='null',made=0,now=0,drawn=null;
  const original={},g={drawImage(image){drawn=image;}};
  const mk=(width,height)=>{
    made++;
    if(mode==='throw')throw Object.assign(new Error('canvas'),{name:'QuotaExceededError'});
    const canvas={width,height,addEventListener(type,fn){if(type==='contextlost')this.lose=fn;}};
    canvas.getContext=()=>mode==='null'?null:{canvas,isContextLost:()=>mode==='lost',drawImage(){},
      getImageData:()=>({data:new Uint8ClampedArray(4)}),putImageData(){}};
    return canvas;
  };
  const api=require('node:vm').runInNewContext(source.slice(source.indexOf('const ridgeSheets='),source.indexOf('function paintRidge('))+
    ';({ridgeSheet,drawStone,foothill})',{mk,performance:{now:()=>now},img:()=>({ok:true,im:original}),
    AD:{scen:{ridge0:[0,0,12,16]}},MountainTerrain:require(sourcePath('mountain_terrain')),gpat:()=>({})});
  assert.equal(api.ridgeSheet(5),original);
  api.drawStone(g,original,2,'ridge0',0,0,1,1);
  assert.equal(drawn,original);
  assert.equal(api.foothill(3,0),null);
  assert.equal(made,1,'do not churn canvases for every visible face');
  now+=600;mode='throw';
  assert.equal(api.ridgeSheet(7),original);
  now+=600;mode='lost';
  assert.equal(api.foothill(2,0),null);
  now+=600;mode='available';
  const first=api.ridgeSheet(5);
  assert.notEqual(first,original);
  assert.equal(api.ridgeSheet(5),first);
  first.lose();
  assert.equal(first.width,0);
  now+=600;
  const next=api.ridgeSheet(5);
  assert.notEqual(first,next);
  first.lose();
  assert.equal(api.ridgeSheet(5),next);
});

test('generated orders refer to actual customers and line items', () => {
  const { orders, customers, items, order_lines } = World.generate();
  const people = new Set(customers.map(row => row[0]));
  const catalog = new Set(items.map(row => row[0]));
  const ids = new Set(orders.map(row => row[0]));
  assert.equal(ids.size, orders.length);
  assert.ok(ids.size >= 300);
  for (const [id, customer] of orders) assert.ok(people.has(customer), 'order ' + id);
  const lines = new Set();
  for (const [order, line, item, quantity, price, discount] of order_lines) {
    assert.ok(ids.has(order) && catalog.has(item), 'order ' + order + ' item ' + item);
    assert.ok(quantity > 0 && price >= 0 && discount >= 0 && discount <= 1);
    lines.add(order + ':' + line);
  }
  assert.equal(lines.size, order_lines.length);
  assert.deepEqual(new Set(order_lines.map(row => row[0])), ids);
});

test('eight regions receive distinct, stable adventurers with valid resources', () => {
  const names = new Set(), regions = new Set();
  for (let id = 0; id < Adventurers.count; id++) {
    const actor = Adventurers.fresh(id, 2718);
    const look = Adventurers.describe(actor);
    assert.deepEqual(Adventurers.fresh(id, 2718), actor);
    assert.equal(actor.id, id);
    assert.equal(look.region, actor.region);
    assert.ok(look.skill >= 30 && look.skill <= 120);
    assert.ok(actor.hp > 0 && (look.mage ? actor.mana > 0 : actor.mana === 0));
    names.add(look.name);
    regions.add(actor.region);
  }
  assert.equal(names.size, Adventurers.count);
  assert.deepEqual([...regions], [1,2,3,4,5,6,7,8]);
});

// Static topology only. The real-time controller and combat are exercised separately.
function area(map, closed) {
  const {w,h,tiles,entry} = map;
  const id = (x,y) => Math.round(y)*w + Math.round(x);
  const blocked = new Set(closed.flatMap(e => (e.cells || [[e.x,e.y]]).map(pair => id(...pair))));
  const queue = [entry.map(Math.round)];
  const seen = new Set([id(...entry)]);
  for (const [x,y] of queue) for (const [nx,ny] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]) {
    const index = id(nx,ny);
    if (nx<0 || nx>=w || ny<0 || ny>=h || seen.has(index) || blocked.has(index) || [D.WALL,D.WATER].includes(tiles[index])) continue;
    seen.add(index);
    queue.push([nx,ny]);
  }
  return (x,y) => seen.has(id(x,y));
}

test('each dungeon control is accessible before opening its gate and stairs lead back', t => {
  let floors = 0;
  for (let r = 1; r <= 8; r++) {
    const count = D.get(r).floors.length;
    assert.ok(count >= 4);
    const run = Progress.ensure({}, r, 1);
    const maps = Array.from({length:count}, (_, f) => D.build(r, f));
    const open = maps.map(map => area(map, []));
    for (const [f, map] of maps.entries()) {
      floors++;
      const label = 'region ' + r + ' floor ' + f;
      const gates = map.entities.filter(e => e.kind === 'dgate');
      assert.ok(gates.length, label);
      const closed = area(map, gates);
      for (const gate of gates) {
        const control = map.entities.find(e => e.kind === 'dlever' && e.target === gate.id);
        assert.ok(control && closed(control.x, control.y), label + ' ' + gate.id);
      }
      const stairs = map.entities.filter(e => e.kind === 'dtravel');
      const destinations = f === count-1 ? [f-1] : [f-1, f+1];
      assert.deepEqual(stairs.map(e => e.to).sort((a,b)=>a-b), destinations, label);
      for (const stair of stairs) {
        assert.ok(open[f](stair.x,stair.y), stair.id);
        if (stair.to >= 0) assert.ok(open[stair.to](...stair.arrival), stair.id + ' arrival');
      }
      const boss = map.entities.find(e => f === count-1 ? e.deepBoss : e.lieutenant);
      assert.ok(boss && open[f](boss.x,boss.y), label + ' boss');
      assert.equal(Progress.defeat(run, { ...boss, floor:f }, 1000 + f), true);
    }
    assert.ok(Progress.canVault(run, count), 'region ' + r + ' vault');
  }
  t.diagnostic(floors + ' dungeon floors');
});

test('estate prices, foundation limits and furnished interior access agree across towns', () => {
  const price = { cottage:4000, homestead:14000, 'great-house':32000, manor:60000, castle:150000 };
  assert.equal(Services.deedPrice(4000, 1.25), 5000);
  assert.equal(Services.deedPrice(4000, 1.001), 4000);
  assert.ok(Estates.catalog.length >= 33);
  for (const plan of Estates.catalog) {
    const {id, w, h} = plan;
    assert.equal(plan.price, price[plan.tier], id);
    const house = { blueprint:id, x:2, y:2, w, h };
    assert.equal(Estates.validHome(house, 32, 32), true, id);
    assert.equal(Estates.validHome({ ...house, x:32-w }, 32, 32), false, id);
    assert.equal(Estates.validHome({ ...house, stalls:[{ id:'stall', x:10, y:29 }] }, 32, 32), false, id);
    if (plan.tier === 'castle') continue; // Castles use a separate authored floor.
    for (let floor=0; floor<plan.floors; floor++) {
      const center = Math.floor(w/2);
      const layout = Estates.roomLayout(plan, w, h, floor, [[center,1]], [[1,1]]);
      const tiles = layout.flatMap((row,y) => Array.from(row, (cell,x) =>
        cell === '#' || x===0 || x===w-1 || y===0 || y===h-1 || (x===1 && y===1) ? D.WALL : D.FLOOR));
      const reachable = area({w,h,tiles,entry:[center,h-2]}, []);
      assert.ok(reachable(center,1), id + ' stairs');
      assert.ok(reachable(2,1) || reachable(1,2), id + ' furniture');
      tiles.forEach((tile,i) => {
        if (tile === D.FLOOR) assert.ok(reachable(i%w, Math.floor(i/w)), id + ' trapped cell ' + i);
      });
    }
  }
});

test('only a four by three homestead fits the short rural parcel', () => {
  const Buildings=require(sourcePath('buildings'));
  const lot={id:'cabin',w:4,h:3};
  assert.throws(()=>Buildings.compile(lot),RangeError);
  assert.throws(()=>Buildings.compile({...lot,homestead:true,h:2}),RangeError);
  assert.throws(()=>Buildings.compile({...lot,homestead:true,w:5}),RangeError);
  const room=Buildings.compile({...lot,homestead:true});
  assert.equal(room.doors.length,1);
  assert.deepEqual(room.doors[0].outside,{x:2,y:3});
  assert.deepEqual(room.doors[0].inside,{x:2,y:1});
  assert.equal(Buildings.walkable(room,2,1),true);
  assert.equal(Buildings.walkable(room,2,0),false);
});

test('continuous movement respects a furnished entry, solid walls and a newly occupied cell', () => {
  const Buildings = require(sourcePath('buildings'));
  const Movement = require(sourcePath('movement'));
  const Interaction = require(sourcePath('interaction_rules'));
  const plan = Buildings.compile({id:'test-house',w:7,h:6});
  const occupant = new Map([[2*7+3,{kind:'desk'}]]);
  const blocked = (x,y) => Buildings.contains(plan,x,y) &&
    (!Buildings.walkable(plan,x,y) || occupant.has(7*y+x));
  const walk = x => {
    const actor = {x,y:6,fx:x,fy:6};
    Movement.advanceOnFoot(actor,0,-1,5,blocked);
    return actor;
  };
  assert.equal(walk(2).y,6);
  const actor = walk(3);
  assert.equal(actor.y,3);
  assert.ok(actor.fy-Movement.radius>2.5);
  const map = {w:7,h:7,solid:[],occ:occupant};
  const chest = {kind:'chest',fx:4,fy:2};
  assert.equal(Interaction.distance(actor,chest,map,null,1.75),Infinity);
  occupant.clear();
  assert.ok(Interaction.distance(actor,chest,map,null,1.75)<1.75);
  // NPC reserves a tile the player already overlaps. The exit must remain open.
  occupant.set(2*7+3,{kind:'npc'});
  actor.fy = 2.6;
  assert.equal(Movement.advanceOnFoot(actor,0,-1,.5,blocked),0);
  assert.ok(Movement.advanceOnFoot(actor,0,1,.5,blocked)>.49);
  assert.ok(actor.fy>3);
});

test('an off-centre path checks the entire hero footprint even when both endpoints are clear',()=>{
  const Movement=require(sourcePath('movement'));
  const rock=(x,y)=>x===1&&y===1;
  for(const [a,b] of [[[.2,.48],[1,0]],[[.33,.37],[.37,.33]],[[0,1],[2,1]]]){
    assert(Movement.clear(...a,rock)&&Movement.clear(...b,rock));
    assert(!Movement.segmentClear(...a,...b,rock));
    assert(!Movement.segmentClear(...b,...a,rock));
    assert(Movement.segmentClear(...a,0,0,rock));
    assert(Movement.segmentClear(0,0,b[0],0,rock));
    assert(Movement.segmentClear(b[0],0,...b,rock));
  }
  assert(Movement.segmentClear(0,.339,2,.339,rock));
  assert(!Movement.segmentClear(0,.341,2,.341,rock));
  const shingle=(x,y)=>y===1745&&x>=547&&x<=549;
  assert(!Movement.segmentClear(543,1747,550,1745,shingle));
  assert(Movement.segmentClear(543,1747,550,1746,shingle));
});

test('all eight dungeon footprints stop at the shoulders and crest but admit the open sill',()=>{
  const {runInNewContext}=require('node:vm'),{readFileSync}=require('node:fs');
  const radius=require(sourcePath('movement')).radius;
  const doors=runInNewContext(readFileSync(require.resolve('../../src/world/dungeon_surface_entrances'),'utf8')+'\nDungeonSurfaceEntrances',
    {LandmarkFootprints:require('../../src/landmark_footprints')});
  assert.equal(doors.records.length,8);
  const ridge=[74,42,52,58,65,43,64,45];
  for(const [i,site] of doors.records.entries()){
    const [ax,ay]=site.anchor, [left,right]=site.open;
    const rear=(ridge[i]-ay)/48;
    assert(!doors.clear(site,rear,rear,rear,rear,radius),site.id+' crest');
    assert(doors.clear(site,1,1,0,0,radius),site.id+' mouth');
    assert(doors.crossing(site,1,1,0,0,radius),site.id+' inward');
    assert(!doors.crossing(site,0,0,1,1,radius),site.id+' outward');
    assert(doors.clear(site,-5,-5,-4,-4,radius),site.id+' behind');
    for(const u of [left-.25,right+.25]){
      assert(!doors.crossing(site,1+u/2,1-u/2,u/2,-u/2,radius));
      // Crystal's right side slopes away behind the plane of the sill.
      assert(!doors.clear(site,1+u/2,1-u/2,u/2-.5,-u/2-.5,radius),site.id+' jamb');
    }
    if(site.id==='sealed-stacks')assert(!doors.tap(site,(299-ax)/48,0),'closed grille');
  }
});

test('joined ridges share overlapping stamps, preserve regional borders and bound the working set', () => {
  const {ridgeGroups,indexRanges,visibleRanges}=require(sourcePath('mountain_terrain'));
  const stride=192, rock=(r,x,n)=>({r,cells:Array.from({length:n},(_,i)=>stride*21+x+i)});
  const a=rock(7,14,5),b=rock(7,27,4),c=rock(7,18,9),d=rock(6,31,6);
  const bodies=ridgeGroups([a,b,c,d],stride);
  assert.equal(bodies.length,2);
  const high=bodies.find(body=>body.r===7);
  assert.equal(high.base.size,17);
  assert.deepEqual([high.x,high.y,high.w,high.h],[14,22,17,1]);
  const chain=ridgeGroups(Array.from({length:25},(_,j)=>rock(5,10+j*6,6)),stride);
  assert.ok(chain.length>1 && chain.every(body=>body.w<=64));
  const bins=indexRanges(chain);
  assert.ok([...visibleRanges(bins,12,20,13,22)].length<chain.length);
  for(const body of chain){
    const visible=[...visibleRanges(bins,body.x,20,body.x+body.w,22)];
    assert.equal(visible.filter(b=>b===body).length,1);
  }
});

test('a rear slope thickens in open ground but cannot seal a pass or move a landing', () => {
  const {thickenRidge}=require(sourcePath('mountain_terrain'));
  const stride=32, c=stride*10+10;
  const probe=(fixed,protectedCell=false)=>{
    const base=new Set([c+1,c+stride,c+stride+1]);
    const occupied=new Set([...fixed,...base]);
    const free=i=>i===c&&!protectedCell;
    thickenRidge(base,stride,free,i=>!occupied.has(i),i=>occupied.add(i));
    return base.has(c);
  };
  assert.equal(probe([]),true);
  assert.equal(probe([c-stride-1]),false,'the turn around the northwest corner must remain reachable');
  assert.equal(probe([],true),false);
  const pass=new Set([c+1,c+2,c-1]);
  thickenRidge(pass,stride,i=>i===c,i=>!pass.has(i),()=>assert.fail('opened a wall across a pass'));
  assert.equal(pass.has(c),false);
});

test('late ridge growth preserves the four surveyed approaches to extensive desert herds',()=>{
  const {thickenRidge}=require(sourcePath('mountain_terrain'));
  const {reserveHomes}=require('../../src/creatures/wilderness_population');
  const w=64,home={type:'animal',tpl:'wild-camel',x:32,y:32,condition:'extensive'};
  const center=home.y*w+home.x;
  const cells=new Set();
  reserveHomes([home,{x:5,y:5}],w,cells);
  assert.ok(cells.has(center)&&cells.has(5*w+5));
  for(const delta of [12,-12,12*w,-12*w]){
    const c=center+delta;
    const grows=reserved=>{
      const base=new Set([c+1,c+w,c+w+1]);
      thickenRidge(base,w,i=>i===c&&!reserved.has(i),i=>!base.has(i),()=>{});
      return base.has(c);
    };
    assert.ok(grows(new Set([center])),'Protecting only the home lets the ridge close a surveyed cell');
    assert.equal(grows(cells),false,'The surveyed cell must remain open at '+delta);
  }
  assert.equal(cells.size,6,'No blanket exclusion around ordinary territory');
});

test('continuous ridges use fixed courses and leave the valley open', () => {
  const terrain=require(sourcePath('mountain_terrain'));
  const cells=[];
  for(let x=8;x<24;x++)for(let y=5;y<28;y++)if(y<13||y>16)cells.push(y*64+x);
  const ground=new Set(cells);
  for(const r of [1,5,7]){
    const faces=terrain.ridgeCourses(r,cells,64,16,true);
    assert.deepEqual(faces,terrain.ridgeCourses(r,cells.slice().reverse(),64,16,true));
    assert.notDeepEqual(faces,terrain.ridgeCourses(r,cells,64,16));
    for(const {x,y,h} of faces){
      assert.ok(h>0&&h<=terrain.reliefStyles[r].rise);
      assert.ok(ground.has(Math.floor((y+x/2)/16)+64*Math.floor((y-x/2)/16)));
    }
  }
});

test('regional rock courses keep their feet on the ground through a saddle', () => {
  const Terrain=require(sourcePath('mountain_terrain'));
  const cells=[];
  for(let x=10;x<25;x++)for(let y=6;y<31;y++)if(y<16||y>=20)cells.push(y*64+x);
  const ground=new Set(cells);
  const supported=({x,y})=>{
    const u=Math.floor((y+x/2)/16),v=Math.floor((y-x/2)/16);
    return ground.has(u+64*v);
  };
  for(const r of [1,2,3,4,5,6,7,8]){
    const plan=Terrain.ridgeCourses(r,cells,64,16);
    assert.deepEqual(plan,Terrain.ridgeCourses(r,[...cells].reverse(),64,16));
    assert.ok(plan.some(p=>p.row>0)&&plan.some(p=>p.row<0));
    assert.ok(plan.every(p=>p.h>0&&p.h<=Terrain.reliefStyles[r].rise));
    assert.ok(plan.every(supported),'unsupported foot in '+r);
    const banks=plan.filter(p=>p.row===-3);
    assert.ok(banks.length>1,'missing foothills in '+r);
    for(const {x,y,w,h} of banks){
      assert.ok(h<w*.75,'a low shoulder must be broader than its rise');
      for(const dx of [-.2,0,.2])assert.ok(supported({x:x+w*dx,y}),'bank spans an opening in '+r);
    }
    assert.equal(supported({x:0,y:18*16}),false);
  }
  assert.deepEqual(Terrain.ridgeCourses(1,[],64,16),[]);
  const lone=Terrain.ridgeCourses(7,[10*64+10],64,16);
  assert.ok(lone.length&&lone.every(supported));
  for(const r of [0,9])assert.equal(Terrain.ridgeCourses(r,cells,64,16),null);
});

test('regional crests and loose stones use the intended painted silhouettes', () => {
  const Terrain=require(sourcePath('mountain_terrain'));
  const pieces=(r,row,w,h)=>new Set(Array.from({length:13},(_,i)=>Terrain.ridgePiece(r,row,w,h,i)));
  const crest=r=>pieces(r,1,62,47);
  assert.deepEqual(crest(2),new Set(['ridge0','ridge1']));
  assert.deepEqual(crest(3),new Set(['sandstone0','sandstone1']));
  assert.deepEqual(pieces(3,-1,18,11),new Set(['ridge0','ridge1']));
  assert.ok(crest(4).has('cliff')&&!crest(4).has('peak2'));
  assert.ok(crest(6).has('peak2')&&crest(6).has('ridge0'));
  assert.ok(crest(8).has('cliff')&&!crest(8).has('boulders'));
});

test('mountain art stays behind a road across the entire projected frontage', () => {
  const Terrain = require(sourcePath('mountain_terrain'));
  const cells = [];
  for (let x=10;x<=14;x++) for (let y=10;y<=14;y++) cells.push(y*32+x);
  const shape = Terrain.contact(cells,32);
  const original = Terrain.fitCrest(shape,32,300,()=>null);
  assert.ok(original.top < -100);
  for (const raised of [0,16,32]) {
    const fit = Terrain.fitCrest(shape,32,300,(x,y)=>x+y===17 ? raised : null);
    // Road lower edge is one 16px half-tile above the back of the mountain.
    assert.ok(fit && fit.top > -16-raised);
    assert.ok(fit.width>0 && fit.height>0 && fit.top>original.top);
  }
});

test('a paid cottage keeps its deed, chest and recovery assets through normalization', () => {
  const Worlds = require('../../src/character_worlds');
  const Farm = require('../../src/farm');
  const account = Worlds.fresh();
  Worlds.select(account,1);
  const world = account.worlds[1];
  world.slots[0] = { uid:'anne', deeds:[{uid:'deed',blueprint:'1-cottage'}] };
  world.cur = world.main = 0;
  world.homes = [{id:'house',x:20,y:20,w:5,h:5,blueprint:'1-cottage',chest:[{id:'pole'}]}];
  world.householdRecovery = [{id:'loose-chair',owner:'anne'}];
  world.farm = Farm.create();
  world.farm.gold = 101;
  assert.ok(Farm.claimTile(world.farm,'house','2,3'));
  assert.ok(Farm.sow(world.farm,world.farm.parcels.house.tiles['2,3'],{'seed:oats':1},'oats',100));
  delete world.estateVersion;
  const loaded = Worlds.normalize(JSON.parse(JSON.stringify(account)));
  const restored = loaded.worlds[1];
  Estates.preservePaidEstates(restored);
  assert.deepEqual(restored.homes,world.homes);
  assert.deepEqual(restored.householdRecovery,world.householdRecovery);
  assert.deepEqual(restored.slots[0].deeds,world.slots[0].deeds);
  assert.equal(restored.farm.parcels.house.tiles['2,3'].crop.id,'oats');
  assert.deepEqual(loaded.worlds[0].homes,[]);
});

test('Harbour fittings keep both sides of each doorway and the stair landings connected',()=>{
  const {buildings}=require('../../src/tallyport_plan');
  const Buildings=require(sourcePath('buildings')),LandmarkFootprints=require('../../src/landmark_footprints');
  const radius=require(sourcePath('movement')).radius;
  const compile=require('node:vm').runInNewContext(
    require('node:fs').readFileSync(sourcePath('measured_floor'),'utf8')+'\nMeasuredFloor.compile',
    {Buildings,LandmarkFootprints});
  function connected(b,level){
    const {plan,collision,flight}=compile(b,level,'survey');
    const {w,h}=plan,free=plan.roof.slice(),goals=[];
    const reserve=(x,y,width,depth)=>{
      for(let v=y;v<y+depth;v++)for(let u=x;u<x+width;u++)free[u+w*v]=0;
    };
    for(const [,x,y,width,depth] of level.fit)reserve(x,y,width,depth);
    if(level.well)reserve(level.well.x,level.well.y,level.well.w,level.well.h);
    for(const d of plan.doors)for(let i=0;i<d.span;i++)goals.push([d.x+i*d.facing.y,d.y+i*d.facing.x]);
    if(flight){
      const {x,y,h:run}=flight;
      reserve(x,y,1,run);
      if(level.name==='Ground'){
        if(b.levels.some(l=>l.name==='Upper'))goals.push([x,y+run]);
        if(b.levels.some(l=>l.name==='Cellar'))goals.push([x,y-1]);
      }else goals.push([x,level.name==='Upper'?y-1:y+run]);
    }
    for(const d of level.links)goals.push([d.x,d.y],[d.x-Number(d.side==='E'),d.y-Number(d.side==='S')]);
    const todo=[goals[0]],seen=new Set();
    for(const [x,y] of todo){
      const index=x+y*w;
      if(!free[index]||seen.has(index))continue;
      seen.add(index);
      for(const [u,v] of [[x-1,y],[x+1,y],[x,y+1],[x,y-1]]){
        if(u>=0&&u<w&&v>=0&&v<h&&free[u+w*v]&&!seen.has(u+w*v)&&
          LandmarkFootprints.footClear(collision,x,y,u,v,radius))todo.push([u,v]);
      }
    }
    return goals.filter(([x,y])=>!seen.has(x+w*y));
  }
  for(const b of buildings)for(const l of b.levels)assert.deepEqual(connected(b,l),[],b.name+' '+l.name);
  const stable=buildings.find(b=>b.id===11),ground=stable.levels[0];
  const sealed=ground.links.filter(d=>d.a.n!=='Cross-aisle'||d.b.n!=='Tack & feed');
  assert.deepEqual(connected(stable,{...ground,links:sealed}),[[11,6]]);
  const dojo=buildings.find(b=>b.id===3),upper=dojo.levels.find(l=>l.name==='Upper');
  assert.ok(connected(dojo,{...upper,fit:upper.fit.concat([['Blocked stairs',0,1,1,1]])}).length);
});

test('Final harbour plans reserve distinct cells, including inherited furniture and doors',()=>{
  const {buildings}=require('../../src/tallyport_plan');
  function clear(b,l){
    const cells=new Set();
    for(const [,x,y,w,h] of l.fit){
      if(x<0||y<0||x+w>b.w||y+h>b.h||w<=0||h<=0)return false;
      for(let u=x;u<x+w;u++)for(let v=y;v<y+h;v++){
        const k=u+v*b.w;
        if(cells.has(k))return false;
        cells.add(k);
      }
    }
    const open=(x,y)=>!cells.has(x+b.w*y);
    return l.links.every(d=>open(d.x,d.y)&&open(d.x-Number(d.side==='E'),d.y-Number(d.side==='S')))&&
      (l.name!=='Ground'||b.doors.every(d=>open(d.at[0]-b.x,d.at[1]-b.y)));
  }
  for(const b of buildings)for(const l of b.levels){
    assert.ok(clear(b,l),b.name+' '+l.name);
    if(l.fit.length)assert.ok(!clear(b,{...l,fit:l.fit.concat([l.fit[0]])}));
  }
});

test('Only the serving surface belonging to this seller permits contact',()=>{
  const rules=require('../../src/core/interaction_rules');
  const m={w:5,h:3,occ:new Map(),solid:new Uint8Array(15)};
  m.solid[7]=1;
  const seller={kind:'shopkeep',fx:3,fy:1,x:3,y:1,shopDesk:{cells:[7]}};
  const reach=(e,clear)=>rules.distance({fx:1,fy:1},e,m,null,rules.interactionReach(e),clear);
  assert.equal(reach(seller),2);
  assert.equal(reach({...seller,shopDesk:{cells:[8]}}),Infinity);
  assert.equal(reach(seller,()=>false),Infinity);
  m.occ.set(7,{kind:'folk'});
  assert.equal(reach(seller),Infinity);
});

test('only a public farm supplier receives a service marker', () => {
  const places = require('../../src/world/service_places');
  assert.equal(places.typeFor({slot:'farm',homesteadId:'h5-2'}),null);
  assert.equal(places.typeFor({slot:'farm'}),'farm');
});

test('Tallyport frontages open onto connected streets without paving the lots', () => {
  const survey = require('../../src/tallyport_plan');
  const streets = require('../../src/pilgrimage_town_plan');
  const shop = id => survey.buildings.find(b=>b.id===id);
  const boxes = [shop(7),shop(8)];
  assert.deepEqual(boxes.map(b=>[b.x,b.y,b.w,b.h,...b.doors.map(d=>d.out)]),[
    [1002,2115,9,6,[1011,2116]], [966,2101,8,6,[969,2107],[974,2103]]
  ]);
  const square=survey.roads.find(([name])=>name==='Town square');
  assert.deepEqual(square.slice(1),[973,2107,20,15,'paved']);
  const lots=[...survey.buildings,{x:966,y:2115,w:5,h:5}];
  assert.deepEqual(streets.destination(1,988,2104),[966,2115]);
  const occupied = (x,y) => lots.some(b=>x>=b.x && y>=b.y && x<b.x+b.w && y<b.y+b.h);
  const road = new Set();
  function pave(x,y) {
    assert.ok(!occupied(x,y),'Public walk inside the new walls at '+[x,y]);
    road.add(x+','+y);
  }
  for(const [,u,v,w,h] of survey.roads)
    for(let y=v;y<v+h;y++)for(let x=u;x<u+w;x++)pave(x,y);
  for(const {path} of survey.spurs)for(const point of path)pave(...point);
  for(const corners of streets.streets[1])streets.walk(corners,pave);
  assert.throws(()=>pave(966,2101),/inside/);
  const connected=new Set(['977,2111']);
  for(const cell of connected){
    const [x,y]=cell.split(',').map(Number);
    for(const point of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
      if(road.has(String(point)))connected.add(String(point));
    }
  }
  for(const b of survey.buildings)for(const {out:[x,y],side,span} of b.doors){
    for(let i=0;i<span;i++)assert.ok(connected.has(String([x+(side==='S'?i:0),y+(side==='E'?i:0)])),b.name);
  }
  for(let y=2116;y<=2120;y++)for(let x=1011;x<=1013;x++)assert.ok(road.has(x+','+y));
  for(let x=1013;x<=1019;x++)assert.ok(road.has(x+',2118'));
  for(let y=2103;y<=2107;y++)assert.ok(road.has('974,'+y));
  for(let x=969;x<=979;x++)assert.ok(road.has(x+',2107'));
  assert.ok(connected.has('967,2120'));
});

test('Tallyport walks use diagonal approaches, clear the market basin and keep stair landings',()=>{
  const plan=require('../../src/tallyport_plan'),town=require('../../src/pilgrimage_town_plan');
  const {x,y,diameter}=plan.fountain;
  const clear=points=>points.every(([u,v])=>Math.hypot(u-x,v-y)>diameter/2);
  assert.ok(!clear([[x,y]]));
  assert.ok(clear(Array.from({length:6},(_,i)=>[984-i,2111])),'keep the full phone lab start and westbound lane dry');
  assert.ok(clear(plan.buildings.flatMap(b=>b.doors.map(d=>d.out))));
  assert.ok(clear(plan.fixtures.map(([,u,v])=>[u,v])));
  const route=[];
  town.walk(town.streets[1][0],(u,v)=>route.push([u,v]));
  assert.ok(clear(route));
  assert.ok(plan.walks.filter(w=>w.material==='cobble').length>5);
  for(const w of plan.walks){
    assert.ok(w.width>=1&&w.width<=3,w.name);
    assert.ok(w.points.every(([u,v])=>plan.roads.some(([,a,b,c,d])=>u>=a&&u<a+c&&v>=b&&v<b+d)),w.name);
  }
  const steps=[];
  town.walk([[2,3],[5,8],[9,6]],(u,v)=>steps.push([u,v]));
  assert.deepEqual(steps[5],[5,8]);
  assert.deepEqual(steps.at(-1),[9,6]);
  assert.ok(steps.every(([a,b],i)=>!i||Math.max(Math.abs(a-steps[i-1][0]),Math.abs(b-steps[i-1][1]))===1));
});

test('The fourth town survey moves door returns, overlapping plots and the square exactly once',()=>{
  const {TownPosition}=require('../../src/regional_save');
  const house={regionalLayout:3,pos:[971,2108],interior:{id:'bank-1',x:3,y:2,back:[971,2108]},
    dungeon:{back:[1017,2137]},deathPending:{at:[984,2113]},
    remains:{x:1018,y:2116},surfaceBodies:{a:{x:978,y:2119}}};
  TownPosition.migrate(house);
  assert.deepEqual(house.pos,[979,2107]);
  assert.deepEqual(house.interior,{id:'bank-1',x:3,y:2,back:[979,2107]});
  assert.deepEqual(house.dungeon.back,[1010,2139]);
  assert.deepEqual(house.deathPending.at,[981,2114]);
  assert.deepEqual(house.remains,{x:969,y:2107});
  assert.deepEqual(house.surfaceBodies.a,{x:978,y:2131});
  assert.equal(house.regionalLayout,4);
  const after=structuredClone(house);
  TownPosition.migrate(house);
  assert.deepEqual(house,after);
  for(const state of [{boats:{active:'canoe'}},{interior:{id:'estate:house',back:[984,2113]}}]){
    const slot={...state,pos:[984,2113],regionalLayout:3};
    TownPosition.migrate(slot);
    assert.deepEqual(slot.pos,[984,2113]);
  }
  const kept={regionalLayout:3,pos:[981,2108],remains:{x:984,y:2113}};
  TownPosition.migrate(kept,[{x:984,y:2113,w:4,h:4}]);
  assert.deepEqual(kept.remains,{x:984,y:2113});
  assert.deepEqual(kept.pos,[981,2108]);
});

test('Regional layout 4 follows the original room and apron once, even when sites overlap',()=>{
  const {TownPosition}=require('../../src/regional_save');
  const plan=require('../../src/pilgrimage_town_plan');
  assert.equal(plan.revisionFour.length,9);
  for(const [r,x,y,u,v,w,h] of plan.revisionFour){
    const dx=Math.floor(w/2),closed=r===9&&w===6;
    const slot={regionalLayout:3,pos:[x+dx,y+h],interior:{id:'room',back:[x+dx,y+h],x:2,y:1},
      remains:{x:x+1,y:y+1},deathPending:{at:[x+2,y+1]},surfaceBodies:{a:{x:x+1,y:y+2}}};
    TownPosition.migrate(slot);
    // The old cottage had no door. Its former frontage is now inside the builder.
    const apron=closed?[1986,185]:[u+dx,v+h];
    assert.deepEqual(slot.pos,apron);
    assert.deepEqual(slot.interior,{id:'room',back:apron,x:2,y:1});
    for(const body of [slot.remains,slot.surfaceBodies.a])assert.deepEqual([body.x,body.y],[u+dx,v+h]);
    assert.deepEqual(slot.deathPending.at,[u+dx,v+h]);
    const copy=structuredClone(slot);
    TownPosition.migrate(slot);
    assert.deepEqual(slot,copy);
  }
  const legacy={regionalLayout:1,pos:[1527,1075]};
  TownPosition.migrate(legacy);
  assert.deepEqual(legacy.pos,[1531,1121]);
  const overlap={regionalLayout:3,pos:[945,729],deathPending:{at:[944,727]},remains:{x:1984,y:180}};
  TownPosition.migrate(overlap);
  assert.deepEqual(overlap.pos,[883,770]);
  assert.deepEqual(overlap.deathPending.at,[946,732]);
  assert.deepEqual(overlap.remains,{x:1986,y:175});
  const home={regionalLayout:3,pos:[880,767]};
  TownPosition.migrate(home,[{x:880,y:766,w:5,h:5}]);
  assert.deepEqual(home.pos,[880,767]);
});

test('Regional layout 3 recovers only affected feet and body records after older translations', () => {
  const {TownPosition} = require('../../src/regional_save');
  const workshop=[1011,2116], shop=[969,2107];
  const moved={regionalLayout:2,pos:[1002,2115],remains:{x:968,y:2102}};
  TownPosition.migrate(moved);
  assert.deepEqual(moved.pos,workshop);
  assert.deepEqual(moved.remains,{x:969,y:2107});
  const old={regionalLayout:2,pos:[1009,2117],interior:{id:'bank-1',x:3,y:2,back:[1015,2114]},
    deathPending:{at:[1011,2121]},dungeon:{back:[1022,2119],pos:[1,2]},
    remains:{x:1007,y:2118,owner:'legacy'},surfaceBodies:{a:{x:1019,y:2117},b:{x:1014,y:2117}}};
  TownPosition.migrate(old);
  assert.equal(old.regionalLayout,4);
  assert.deepEqual(old.pos,workshop);
  assert.deepEqual(old.interior,{id:'bank-1',x:3,y:2,back:shop});
  assert.deepEqual(old.deathPending.at,workshop);
  assert.deepEqual(old.dungeon,{back:shop,pos:[1,2]});
  assert.deepEqual(old.remains,{x:1011,y:2116,owner:'legacy'});
  assert.deepEqual(old.surfaceBodies,{a:{x:969,y:2107},b:{x:1014,y:2117}});
  old.pos=[1009,2117];
  TownPosition.migrate(old);
  assert.deepEqual(old.pos,[1009,2117],'Player has walked inside on the new plan');
  for(const sample of [{pos:[1000,2118]}, {pos:[1005,2116],boats:{active:'sloop'}},
    {pos:[1017,2118],interior:{id:'estate:h1',back:[1017,2118]}}, {pos:[1015.25,2118]}]){
    const slot={...structuredClone(sample),regionalLayout:2};
    TownPosition.migrate(slot);
    assert.deepEqual(slot,{...sample,regionalLayout:4});
  }
  const legacy={regionalLayout:1,pos:[1000,2118],remains:{x:1007,y:2116}};
  TownPosition.migrate(legacy);
  assert.deepEqual(legacy.pos,workshop);
  assert.deepEqual(legacy.remains,{x:969,y:2107});
  const privatePlot={regionalLayout:2,pos:[1009,2118]};
  TownPosition.migrate(privatePlot,[{x:1009,y:2118,w:4,h:3}]);
  assert.deepEqual(privatePlot.pos,[1009,2118]);
});

test('Regional workshops grow behind their original doors without covering public routes or private returns',()=>{
  const plan=require('../../src/pilgrimage_town_plan');
  const {TownPosition}=require('../../src/regional_save');
  const Buildings=require(sourcePath('buildings'));
  const addresses=[
    ['2-614-1029',1617,2713,6,6], ['3-584-765',1428,1919,8,5], ['4-363-717',1149,1629,8,5],
    ['5-118-511',359,1305,8,6], ['6-620-440',1543,1114,6,5], ['7-616-149',1519,428,8,5]
  ];
  for(const [key,u,v,w,h] of addresses){
    const id='building-'+key;
    const b=plan.workshops?.[id];
    assert.ok(b,'Missing expanded workshop '+id);
    assert.deepEqual([b.x,b.y,b.w,b.h],[u-3,v-h,w,h]);
    const diagram=Array.from({length:h},(_,i)=>b.grid.slice(i*w,i*w+w).replaceAll('0',' ').replace(/[123]/g,'.'));
    const door={side:'south',offset:3};
    const mask=Buildings.compile({id,w,h,x:b.x,y:b.y,diagram,doors:[door]});
    assert.equal([...mask.tiles].join(''),b.grid);
    const {outside}=mask.doors[0];
    assert.deepEqual([b.x+outside.x,b.y+outside.y],[u,v]);
    for(const path of plan.streets[+key[0]])plan.walk(path,(x,y)=>{
      assert.ok(!Buildings.contains(mask,x-b.x,y-b.y),'Public walk inside '+id+' '+[x,y]);
    });
    const slot={regionalLayout:2,pos:[u,v-h],remains:{x:u,y:v-2},dungeon:{back:[u,v+1]}};
    TownPosition.migrate(slot);
    assert.deepEqual(slot.pos,[u,v]);
    assert.deepEqual(slot.remains,{x:u,y:v});
    assert.deepEqual(slot.dungeon.back,[u,v+1]);
    slot.pos=[u,v-2];
    TownPosition.migrate(slot);
    assert.deepEqual(slot.pos,[u,v-2]);
  }
  const turn={regionalLayout:2,pos:[1614,2708]};
  TownPosition.migrate(turn);
  assert.deepEqual(turn.pos,[1614,2708]);
});
