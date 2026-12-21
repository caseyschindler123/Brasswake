const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Dungeons = require('../src/dungeons.js');
const Movement = require('../src/movement.js');
const LandmarkFootprints = require('../src/landmark_footprints.js');
const {hash} = require('../src/landscape.js');

const scene = fs.readFileSync(path.join(__dirname, '../src/scene_dungeon.js'), 'utf8');
const surfaceSource = fs.readFileSync(path.join(__dirname, '../src/dungeon_surface_entrances.js'), 'utf8');
const DungeonSurfaceEntrances = vm.runInNewContext(surfaceSource+'\nDungeonSurfaceEntrances',{LandmarkFootprints});
const surfaceTestRecords = DungeonSurfaceEntrances.records.map((site,i)=>({
  ...site,at:[i%4*32+16,Math.floor(i/4)*32+16]
}));

test('each rendered ascent reaches the opening in its actual backing wall',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const {diagonalAscent,diagonalPortalCrown,diagonalUpperLanding}=vm.runInNewContext(source+
    '\n({diagonalAscent,diagonalPortalCrown,diagonalUpperLanding})',{});
  assert.ok(diagonalPortalCrown-diagonalUpperLanding>=1.75);
  const bearings=new Set();
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),w=layout.w,dry=i=>[1,4].includes(layout.tiles[i]);
    const {up}=layout,portal=diagonalAscent({w,layout},up),[dx,dy]=up.inward;
    bearings.add(up.inward.join(','));
    assert.ok(portal.wall<=up.openingFar);
    assert.equal(new Set(portal.faces).size,2);
    for(const face of portal.faces){
      const i=face>>2;
      assert.equal(layout.tiles[i],0);
      assert.ok(dry(i+dx+dy*w));
    }
  }
  assert.ok(bearings.size>=2);
});

test('vault art and ice controls keep the original interactable kinds',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const part=vm.runInNewContext(source+'\ndiagonalFurnishingPart',{});
  for(let r=1;r<=8;r++){
    const layout=Dungeons.build(r,3);
    const vault=layout.entities.find(e=>e.kind==='chest'),bolt=layout.entities.find(e=>e.kind==='dlever');
    assert.equal(part({r},vault),'vault');
    assert.equal(part({r},bolt),r===7?'bolt':null);
    assert.equal(part({r},{kind:'chest',tutorial:true}),null);
    assert.equal(part({r},{kind:'dcache'}),null);
  }
});

test('measured liquid bearings contain both crane feet and retain the solid scenery tiles',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const {dressDiagonalLandforms,waterLandmark}=vm.runInNewContext(source+
    '\n({dressDiagonalLandforms,waterLandmark})',{hash});
  const crane=waterLandmark[1],height=55,width=297*height/352;
  for(const [u,v] of crane.feet){
    const a=(u-.5)*width/32,b=(v-crane.anchor)*height/16;
    const x=1+a+b,y=1-a+b;
    assert.ok(x>2*crane.rim[0][0]&&x<2*crane.rim[2][0]);
    assert.ok(y>2*crane.rim[0][1]&&y<2*crane.rim[2][1]);
  }
  let water=0,molten=0;
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),m={r,f,w:layout.w,h:layout.h,dt:layout.tiles,layout};
    const terrain=Array.from(m.dt);
    dressDiagonalLandforms(m);
    assert.deepEqual(Array.from(m.dt),terrain);
    for(const [id,support] of m.diagonalWaterSupports){
      assert.ok(support.bed<support.top);
      assert.equal(m.dt[id],0);
      assert.equal(m.diagonalIslands.get(id),r===5?3:2);
      if(r===5)molten++;else water++;
    }
  }
  assert.ok(water>=10&&molten>=2);
});

test('dungeon captions fit both HUD axes and keep every fragment of warning text',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const layout=vm.runInNewContext(source+'\ndiagonalCaption',{});
  const text='Floor IV · Combat Circle VIII · Recommended skill 110–115';
  for(const [width,height] of [[844,390],[630,330],[390,720]])for(const ratio of [1,2]){
    const hud=width>height?[[width-166,0,width,246],[0,127,100,221]]:[[0,548,width,640],[0,430,95,535]];
    const obstacles=hud.map(coords=>{
      const [left,top,right,bottom]=coords.map(n=>n*ratio);return {left,top,right,bottom};
    });
    const box=layout(text,width*.68*ratio,height*.4*ratio,width*ratio,height*ratio,ratio,obstacles,
      line=>line.length*6.2*ratio);
    assert.equal(box.lines.join(' · '),text);
    assert.ok(box.top>=0&&box.top+box.height<=height*ratio&&box.left>=0&&box.left+box.width<=width*ratio);
    for(const b of obstacles)assert.ok(box.left+box.width<=b.left||box.left>=b.right||
      box.top+box.height<=b.top||box.top>=b.bottom);
  }
});

test('natural crests share room-scale relief across both dungeon axes',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const crests=vm.runInNewContext(source+'\ndiagonalCrests',{hash,CS:16,TS:48});
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),m={r,f,w:layout.w,h:layout.h,layout};
    const values=crests(m);
    if(![4,6,7].includes(r)){assert.equal(values,null);continue;}
    assert.deepEqual(values,crests(m));
    assert.ok(new Set(values).size>3,`region ${r} floor ${f} has broad elevation changes`);
    const width=m.w+1;
    let level=0,total=0;
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const i=y*width+x;
      assert.ok(values[i]<=layout.height+.00001&&values[i]>=2.5);
      for(const next of [i+1,i+width]){
        const change=Math.abs(values[i]-values[next]);
        assert.ok(change<=.75,`region ${r} floor ${f} avoids one-cell cliffs`);
        total++;
        if(change===0)level++;
      }
    }
    assert.ok(level/total>.25,`region ${r} floor ${f} retains level spans`);
  }
});

test('submerged landmark and the Barrows descent keep their registered contacts',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const dress=vm.runInNewContext(source+'\ndressDiagonalLandforms',{hash});
  const floor=(r,f)=>{
    const layout=Dungeons.build(r,f);
    const map={r,f,w:layout.w,h:layout.h,dt:layout.tiles,layout};
    dress(map);
    return map;
  };
  const ice=floor(7,1),[x,y]=ice.layout.marks.K[0];
  assert.equal(ice.diagonalIslands.size,9);
  assert.ok(ice.diagonalIslands.has(y*ice.w+x));
  assert.ok([...ice.diagonalIslands.keys()].every(i=>ice.dt[i]===0));
  const barrows=floor(3,0);
  const {inward,opening}=barrows.layout.down;
  const [left,top,w,h]=opening,[dx,dy]=inward;
  const rearX=left+(dx<0?w:0),rearY=top+(dy<0?h:0);
  for(let offset=0;offset<=2;offset++){
    const col=rearX+(dy?offset:0),row=rearY+(dx?offset:0);
    assert.ok(barrows.diagonalPlinthRims.has(row*(barrows.w+1)+col));
    assert.ok(!barrows.diagonalPlinthRims.has((row+dy*h)*(barrows.w+1)+col+dx*w));
  }
});

test('geology samples continue through straight runs, bends and closed loops',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const {diagonalRockRuns,geologyPeriod}=vm.runInNewContext(source+'\n({diagonalRockRuns,geologyPeriod})',{hash});
  let straight=0,bends=0,roots=0;
  for(const r of [4,6,7])for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),{w,h}=layout,vertices=new Map();
    const runs=diagonalRockRuns({r,f,w,h,dt:layout.tiles,layout});
    for(const [id,info] of runs){
      const cell=id>>2, side=id%4, x=cell%w, y=Math.floor(cell/w);
      const a=(y+(side===1?1:0))*(w+1)+x+(side===3?1:0),b=a+(side<2?1:w+1);
      for(const [point,last] of [[a,info.back],[b,!info.back]]){
        if(!vertices.has(point))vertices.set(point,[]);
        vertices.get(point).push({info,last,axis:Number(side>=2),
          sample:info.sample+(last?info.step||1:0)});
      }
    }
    for(const vertex of vertices.values()){
      if(vertex.length!==2||vertex[0].info.runId!==vertex[1].info.runId) continue;
      const [a,b]=vertex;
      const gap=(a.sample-b.sample)/geologyPeriod;
      assert.ok(Math.abs(gap-Math.round(gap))<.00001);
      if(a.axis===b.axis)straight++;
      else bends++;
      if(a.info.root!=null&&b.info.root!=null){
        assert.equal(Math.abs(a.info.root-b.info.root),1);
        roots++;
      }
    }
  }
  assert.ok(straight>100&&bends>30&&roots>10);
});

test('shore deposits and roots stay on their own cached top plane',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const shore=vm.runInNewContext(source+'\ndiagonalShore',{hash,TS:48});
  let painted=0;
  for(const r of [4,7])for(const wet of [false,true])for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(let x=3;x<10;x++)for(let y=3;y<10;y++){
      const point=(px,py)=>{
        assert.ok(px>=x*48&&px<=(x+1)*48, 'edge paint stays within its tile in x');
        assert.ok(py>=y*48&&py<=(y+1)*48, 'edge paint stays within its tile in y');
        painted++;
      };
      const g={beginPath(){},closePath(){},fill(){},stroke(){},moveTo:point,lineTo:point,
        bezierCurveTo(a,b,c,d,e,f){point(a,b);point(c,d);point(e,f);}};
      shore(g,{r,f:1},x,y,dx,dy,wet);
    }
  }
  assert.ok(painted>1000);
});

test('rock relief shares its vertices through bends and clears the stair surrounds',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const relief=vm.runInNewContext(source+'\ndiagonalRidge',{});
  let varied=0;
  for(const r of [6,7])for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),m={r,f,layout};
    for(let y=1;y<layout.h-1;y++)for(let x=1;x<layout.w-1;x++){
      const east=relief(m,x,y,0),south=relief(m,x,y,1);
      if(east&&south){
        assert.equal(east.a,south.a);
        const along=relief(m,x+1,y,0),bend=relief(m,x+1,y,1);
        if(along)assert.equal(east.b,along.a);
        if(bend)assert.equal(east.b,bend.a);
        if(east.crown||east.notch!==south.notch||east.a!==east.b)varied++;
      }
      for(const axis of [0,1]){
        const reach=Math.min(...layout.flights.map(({center})=>
          Math.hypot(x+(1-axis)*.5-center[0],y+axis*.5-center[1])));
        if(reach<2)assert.equal(relief(m,x,y,axis),null);
      }
    }
  }
  assert.ok(varied>1000);
});

test('Tanglewarren shelf varies across a run and keeps paint on the wet side of both normals',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const {diagonalBankApron,diagonalBankFace,diagonalBankReach}=vm.runInNewContext(source+
    '\n({diagonalBankApron,diagonalBankFace,diagonalBankReach})',{TS:48});
  const m={r:4,f:3,layout:{ledgeDepth:.52}};
  const width=Array.from({length:25},(_,i)=>diagonalBankReach(m,3+i,8));
  assert.ok(Math.max(...width)-Math.min(...width)>.25);
  assert.ok(width.every((n,i)=>!i||Math.abs(n-width[i-1])<.23));
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const point=(x,y)=>assert.ok(x>=144&&x<=192&&y>=240&&y<=288);
    const g={beginPath(){},closePath(){},fill(){},moveTo:point,lineTo:point};
    diagonalBankApron(g,m,3,5,dx,dy,null);
  }
  for(const [dx,dy] of [[1,0],[0,1]]){
    const a=diagonalBankFace(m,[[3,5],[3+dx,5+dy]]);
    const b=diagonalBankFace(m,[[3+dx,5+dy],[3+2*dx,5+2*dy]]);
    assert.deepEqual(a[2],b.at(-1));
    assert.ok(a.slice(2).every(([,,z])=>z<0&&z>-m.layout.ledgeDepth));
    assert.equal(a[0][2],0);
    assert.equal(a[1][2],0);
  }
});

test('bank and crest dressing stays within surveyed water and stone, with space around flights',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_dungeon_diagonal.js'),'utf8');
  const sites=vm.runInNewContext(source+'\ndiagonalDetailSites',{});
  for(let r=1;r<=8;r++)for(let f=0;f<4;f++){
    const layout=Dungeons.build(r,f),{w,tiles:dt}=layout;
    const details=sites({r,f,w,dt,layout});
    if(r!==4&&r!==6){assert.equal(details.length,0);continue;}
    assert.ok(details.length>=3&&details.length<=5);
    assert.equal(new Set(details.map(site=>site.column)).size,3);
    for(const {x,y,dx,dy} of details){
      assert.equal(dt[(y+Math.min(dy,0))*w+x+Math.min(dx,0)],r===4?2:0);
      assert.ok(layout.flights.every(flight=>Math.hypot(flight.center[0]-x,flight.center[1]-y)>=2.65));
    }
  }
});

function harness() {
  const art = new Map(), images = new Map();
  function canvas(width, height) {
    const draws = [], gradients = [], stack = [];
    let clip, rect, rotation = 0;
    const g = {
      save() { stack.push({clip, rotation}); },
      restore() { ({clip, rotation} = stack.pop()); },
      beginPath() { rect = null; },
      rect(...bounds) { rect = bounds; },
      clip() { clip = rect; },
      rotate(angle) { rotation += angle; },
      translate() {},
      scale() {},
      createRadialGradient() { return {addColorStop() {}}; },
      createLinearGradient() {
        const colors = [];
        gradients.push(colors);
        return {addColorStop(index, color) { colors.push([index, color]); }};
      },
      fillRect() {},
      moveTo() {},
      lineTo() {},
      arc() {},
      ellipse() {},
      fill() {},
      strokeRect() {},
      stroke() {},
      getImageData() { return {data:new Uint8ClampedArray(width*height*4).fill(225)}; },
      putImageData() {},
      drawImage(source, ...args) { draws.push({source, args, clip, rotation}); }
    };
    return {width, height, draws, gradients, getContext: () => g};
  }
  const context = vm.createContext({
    CS: 16, T: 16, K: 3, TS: 48, mk: canvas,
    lw: c => c.width / 3, lh: c => c.height / 3,
    architecturePiece: (r, name) => art.get(r + ':' + name),
    img: name => images.has(name) ? {ok: true, im: images.get(name)} : {ok: false},
    host: {dungeonName:r=>Dungeons.get(r).name}, Dungeons, Movement, hash,
    DungeonSurfaceEntrances:{...DungeonSurfaceEntrances,records:surfaceTestRecords},
    Geography:{inTown:()=>8}, chartSteps:[[0,1],[1,0],[-1,0],[0,-1]],
    landmarkStepClear:()=>true
  });
  const api = vm.runInContext(scene + '\n({dungeonPaint,dungeonDress,dungeonTravelArt,dungeonRespawn,dungeonTorchSites,fitSurfaceEntrances,surfaceEntranceClear})', context);
  return {art, images, canvas, ...api};
}

test('stair approaches prevent only new wildlife ambushes and retain active pursuit',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/scene_combat.js'),'utf8');
  const {stairPathPassage,needsCombatSight}=vm.runInNewContext(source+'\n({stairPathPassage,needsCombatSight})');
  const surface={w:20,stairApproaches:new Set([102,103])};
  const leech={kind:'mon',terr:{},agg:true}, combat=require('../src/live_combat');
  const sight=(e,x,phase)=>needsCombatSight(e,phase,true,stairPathPassage(surface,{x,y:5}));
  assert.equal(stairPathPassage({w:20},{x:2,y:5}),false);
  for(const x of [2,3]){
    assert.equal(sight(leech,x,'idle'),false);
    assert.equal(sight(leech,x,'alert'),false);
    assert.equal(sight({...leech,terr:{camp:true}},x,'idle'),true);
    assert.equal(sight({...leech,rankedOpponent:true},x,'idle'),true);
    assert.equal(sight({...leech,kind:'boss'},x,'idle'),true);
  }
  const s=combat.enemy();
  const step=x=>combat.awareness(s,4,{distance:1,homeDistance:1,visible:sight(leech,x,s.phase),aggressive:true});
  step(2);assert.equal(s.phase,'idle');
  step(1);assert.equal(s.phase,'chase');
  s.windup=.5;
  step(2);step(3);assert.equal(s.phase,'chase');assert.equal(s.windup,.5);
});

test('only crossing the aperture triggers travel, including the edge of a diagonal step',()=>{
  const door={kind:'stairs',x:10,y:8},P={},arrivals=[];
  const scope=vm.createContext({P,map:{w:32,occ:new Map([[8*32+10,door]])},host:{crossDungeonDoor:e=>arrivals.push(e)}});
  const cross=vm.runInContext(scene+'\ncrossDungeonDoor',scope);
  const move=(x,y,nx,ny)=>{P.fx=nx;P.fy=ny;return cross(x,y);};
  assert.equal(move(10,8.12,10,8.12),false,'a stationary spawn');
  assert.equal(move(10,8.09,10,8.22),false,'walking away');
  assert.equal(move(9.1,8.3,9.1,8.08),false,'beside the facade');
  assert.equal(move(10.35,8.19,10.55,8.07),true,'feet cross the sill before the next rounded cell');
  door.kind='dtravel';door.support={};
  assert.equal(move(10,8.9,10,8.68),true,'the accessible lip of a supported ascent');
  assert.deepEqual(arrivals,[door,door]);
});

test('only an inward movement through the measured exterior sill enters a dungeon',()=>{
  const P={},arrivals=[],door={kind:'stairs',x:10,y:10,entrance:{site:DungeonSurfaceEntrances.records[0]}};
  const map={surfaceEntrances:new Map([[1,door]])};
  const cross=vm.runInNewContext(scene+'\ncrossDungeonDoor',
    {P,map,DungeonSurfaceEntrances,Movement,host:{crossDungeonDoor:e=>arrivals.push(e)}});
  const move=(x,y,nx,ny)=>{P.fx=nx;P.fy=ny;return cross(x,y);};
  assert.equal(move(10,10,10,10),false,'a stationary spawn at the sill');
  assert.equal(move(9.9,9.9,10.1,10.1),false,'walking out through the mouth');
  assert.equal(move(12,9.5,11.1,8.8),false,'crossing the same projected line outside the jambs');
  assert.equal(move(10.43,10.23,9.93,9.9),true,'a diagonal inward crossing reaches the opening');
  assert.deepEqual(arrivals,[door]);
});

test('the Bilge Vaults painted shoulders block while the recessed sill stays open',()=>{
  const site=DungeonSurfaceEntrances.records[0];
  const painted=(x,y)=>[(y-site.anchor[1]+(x-site.anchor[0])/2)/48,
    (y-site.anchor[1]-(x-site.anchor[0])/2)/48];
  for(const x of [24,433]){
    assert.equal(DungeonSurfaceEntrances.clear(site,...painted(x,197),...painted(x,160),Movement.radius),false);
  }
  assert.equal(DungeonSurfaceEntrances.clear(site,...painted(202,197),0,0,Movement.radius),true);
  assert.equal(DungeonSurfaceEntrances.clear(site,...painted(202,197),...painted(202,139),Movement.radius),false);
});

test('returning dungeon pursuers wait, route around solids and respect arrival occupancy',()=>{
  const LiveCombat=require('../src/live_combat.js');
  const DungeonDiagonal=require('../src/dungeon_diagonal.js');
  const restore=vm.runInNewContext(scene+`
    dungeonSpawn=(m,source,tutorial,at)=>m.spawned={id:source.id,x:at[0],y:at[1],fx:at[0],fy:at[1]};
    restoreDungeonPursuer
  `,{LiveCombat,DungeonDiagonal,Movement,DIRV:{l:[-1,0]}});
  const make=()=>({w:7,h:5,solid:new Uint8Array(35),occ:new Map(),progress:{pursuers:{runner:{}}}});
  const enemy={id:'runner',x:4,y:2};
  const saved={x:2,y:2,fx:2,fy:2,dir:'l',walkAt:90000,savedAt:0};
  const early=make();
  restore(early,enemy,saved,[0,0],89999);
  assert.deepEqual([early.spawned.x,early.spawned.y],[2,2]);
  assert.equal(early.spawned.dungeonPursuit.walkAt,90000);
  const routed=make();
  routed.solid[2*7+3]=1;
  restore(routed,enemy,saved,[0,0],90600);
  assert.equal(routed.spawned.x,2,'first legal step rounds the obstacle vertically');
  assert.notEqual(routed.spawned.y,2);
  const late=make();
  late.solid[2*7+3]=1;
  restore(late,enemy,saved,[0,0],93000);
  assert.deepEqual([late.spawned.x,late.spawned.y],[4,2]);
  assert.equal(late.progress.pursuers.runner,undefined);
  const occupied=make();
  restore(occupied,enemy,saved,[2,2],89999);
  assert.equal(occupied.spawned,undefined);
  assert.ok(occupied.progress.pursuers.runner);
});

test('painted stairs select an adult-scale ascent or descent in Bilge and legacy layouts', () => {
  const h = harness();
  assert.equal(h.dungeonTravelArt({kind: 'dtravel', r: 1, floor: 0, to: -1}), null);
  let checked = 0;
  for (let r = 1; r <= 8; r++) {
    const up = h.canvas(180, 192), down = h.canvas(200, 98);
    h.art.set(r + ':stairs_up', up);
    h.art.set(r + ':stairs_down', down);
    const face=h.canvas(192,96),coping=h.canvas(192,24);
    h.art.set(r+':dungeon_face',face);h.art.set(r+':dungeon_coping',coping);
    const surface = h.dungeonTravelArt({kind: 'stairs', r});
    assert.equal(surface.source, down);
    const formerDepth=r<=4?3:4;
    for (const {f} of Dungeons.get(r).floors.slice(0,formerDepth)) {
      const {tiles, w, entities} = Dungeons.legacyBuild(r, f);
      for (const anchor of entities.filter(e => e.kind === 'dtravel'&&e.to<formerDepth)) {
        const ascending = anchor.to < f;
        const sprite = h.dungeonTravelArt({...anchor, floor: f});
        assert.equal(sprite.source, ascending ? up : down);
        assert.equal(sprite.c.hr, 1);
        assert.equal(sprite.ax, sprite.c.width / 6);
        assert.equal(sprite.ay, sprite.c.height / 3);
        assert.equal(sprite.c.height, ascending ? 144 : 74);
        assert.equal(sprite.c.width, ascending ? 144 : 150);
        const stairDraw=sprite.c.draws.find(d=>d.source===sprite.source);
        assert.ok(stairDraw);
        if(ascending){
          assert.equal(sprite.supported,true);assert.equal(sprite.faceSource,face);assert.equal(sprite.copingSource,coping);
          assert.ok(sprite.c.draws.some(d=>d.source===face));assert.ok(sprite.c.draws.some(d=>d.source===coping));
          assert.deepEqual(stairDraw.args,[10,12,124,132]);
        }
        assert.equal(h.dungeonTravelArt({...anchor, floor: f}), sprite);
        if (!ascending) assert.equal(sprite, surface);
        for (let dy = -2; dy <= 0; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            assert.equal(tiles[(anchor.y + dy) * w + anchor.x + dx], ascending?Dungeons.WALL:Dungeons.FLOOR);
          }
        }
        checked++;
      }
    }
  }
  assert.equal(checked, 48);
});


test('painted surface entrances remain separate from the measured interior flights', () => {
  const h = harness();
  for (let r = 1; r <= 8; r++) {
    const file = 'dun/entrances/' + r + '.webp';
    const outer = {kind: 'stairs', r, curatedEntrance: true};
    assert.equal(h.dungeonTravelArt(outer), null, 'wait for the outdoor entrance');
    const {size:[width,height],anchor:[x,y]}=DungeonSurfaceEntrances.records[r-1];
    const bitmap = h.canvas(width, height);
    bitmap.naturalWidth = width;
    bitmap.naturalHeight = height;
    h.images.set(file, bitmap);
    const sprite = h.dungeonTravelArt(outer);
    assert.equal(sprite.source, bitmap);
    assert.equal(sprite.surfaceFile, file);
    assert.equal(sprite.ax,x/3);
    assert.equal(sprite.ay,y/3+1);
    assert.equal(h.dungeonTravelArt(outer), sprite);
    const exit = Dungeons.build(r, 0).entities.find(e => e.kind === 'dtravel' && e.to === -1);
    assert.ok(exit.flight);
    assert.equal(h.dungeonTravelArt(exit), null, 'the diagonal renderer draws the flight');
  }
});

function surfaceTestMap() {
  const w=128,h=64,size=w*h,bytes=()=>new Uint8Array(size);
  const m={w,h,t:bytes(),b:bytes(),reg:bytes(),solid:bytes(),keep:bytes(),o:bytes(),fo:bytes(),townPublic:bytes(),
    props:[],lights:[],camps:[],spots:{},occ:new Map(),landmarkCells:new Map(),landmarkProximity:new Map()};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    m.reg[i]=1+Math.floor(y/32)*4+Math.floor(x/32);
    if(y%32===24)m.t[i]=2;
  }
  return m;
}

function fitTestEntrances(h,m){
  h.fitSurfaceEntrances(m,(kind,x,y,r,details)=>{
    const entity={kind,x,y,r,...details};
    m.occ.set(y*m.w+x,entity);
    return entity;
  },()=>{},[]);
}

test('a solid regional structure backs each portal while its doorway, water and occupied features stay clear',()=>{
  const h=harness(),m=surfaceTestMap(),original=[];
  for(const {at:[x,y]} of surfaceTestRecords){
    const water=y*m.w+x,occupied=water-m.w,landmark=occupied+1;
    m.t[water]=4;m.solid[water]=1;
    m.occ.set(occupied,{kind:'folk'});m.t[occupied]=2;m.o[occupied]=6;m.keep[occupied]=1;
    m.landmarkCells.set(landmark,{kind:'bank'});m.t[landmark]=3;m.solid[landmark]=1;m.o[landmark]=2;
    original.push(water,occupied,landmark);
  }
  const contents=cell=>[m.t[cell],m.o[cell],m.solid[cell],m.keep[cell],m.occ.get(cell)];
  const before=original.map(contents);
  fitTestEntrances(h,m);
  assert.deepEqual(original.map(contents),before,'protected tiles retain terrain, scenery, collision and reservation');
  assert.equal(m.surfaceEntrances.size,8);
  for(const [r,door] of m.surfaceEntrances){
    const {x,y,entrance:{approach,landing}}=door;
    assert.equal(m.t[y*m.w+x]===4,false,'a wet initial anchor must be rejected');
    assert.equal(h.surfaceEntranceClear(m,...approach,x,y,Movement.radius),true,'the approach and sill stay clear');
    assert.equal(h.surfaceEntranceClear(m,x,y,x-2,y-2,Movement.radius),false,'the construction backs the sill');
    assert.equal(m.solid[landing[1]*m.w+landing[0]],0,'outside landing is dry and open');
    assert.deepEqual(m.spots['dun'+r],landing);
  }
  assert.equal(m.props.length,0,'each entrance fitting is drawn as one entity');
  assert.equal(m.lights.length,8);
});


test('all reciprocal interior flights render without a flat portal sprite', () => {
  const h = harness();
  let pairs = 0;
  for (let r = 1; r <= 8; r++) {
    for (const {f} of Dungeons.get(r).floors.slice(0, -1)) {
      const down = Dungeons.build(r, f).entities.find(e => e.kind === 'dtravel' && e.to === f + 1);
      const up = Dungeons.build(r, f + 1).entities.find(e => e.kind === 'dtravel' && e.to === f);
      assert.ok(down.flight && up.flight);
      assert.deepEqual(down.destinationFlight, up.flight);
      assert.deepEqual(up.destinationFlight, down.flight);
      assert.equal(h.dungeonTravelArt(down), null);
      assert.equal(h.dungeonTravelArt(up), null);
      pairs++;
    }
  }
  assert.equal(pairs, 24);
});

test('legacy dungeon torches follow exposed wall faces around rounded corners and avoid ascent openings',()=>{
  const h=harness();let checked=0;
  for(let r=1;r<=8;r++)for(const {f} of Dungeons.get(r).floors.slice(0,r<=4?3:4)){
    const layout=Dungeons.legacyBuild(r,f);
    for(const room of layout.rooms)for(const {x,y} of h.dungeonTorchSites(layout,room)){
      assert.equal(layout.tiles[y*layout.w+x],Dungeons.WALL);assert.equal(layout.tiles[(y+1)*layout.w+x],Dungeons.FLOOR);
      assert.ok(!layout.entities.some(e=>e.support&&x>=e.support.x&&x<e.support.x+e.support.w&&y>=e.support.y&&y<e.support.y+e.support.h));checked++;
    }
  }
  assert.ok(checked>800);
  const m=Dungeons.legacyBuild(4,0),rounded=m.rooms.find(R=>R.shape==='lobe');
  assert.ok(h.dungeonTorchSites(m,rounded).every(p=>m.tiles[p.y*m.w+p.x]===Dungeons.WALL&&m.tiles[(p.y+1)*m.w+p.x]===Dungeons.FLOOR),'irregular rooms only mount torches on actual exposed walls');
});

test('ascent back walls continue their painted courses and coping across the supported frontage and chunk boundary',()=>{
  const h=harness(),face=h.canvas(192,96),coping=h.canvas(192,24),w=40,dt=new Uint8Array(w*24);
  for(let y=11;y<20;y++)for(let x=8;x<25;x++)dt[y*w+x]=Dungeons.FLOOR;
  h.art.set('1:dungeon_face',face);h.art.set('1:dungeon_coping',coping);
  const map={r:1,f:0,w,h:24,dt,solid:Uint8Array.from(dt,t=>t===0?1:0),props:[],layout:{theme:Dungeons.themes[1],rooms:[{x:8,y:11,w:17,h:9,name:'Dock Stair',cx:16,cy:15}],entities:[{support:{x:15,y:8,w:3,h:3},x:16,y:10}]}};
  const before=dt.slice();
  const draws=[0,16].map(X=>{const c=h.canvas(768,768);h.dungeonPaint(map,c.getContext('2d'),X,0);return c.draws;});
  for(const [index,x]of [[0,15],[1,16]]){
    const row=draws[index].filter(d=>d.source===coping&&d.args.join(',')===[x*48,8*48+4,48,7].join(','));
    assert.ok(row.length,'continuous top coping on both sides of the chunk boundary');
    assert.ok(draws[index].some(d=>d.source===face&&d.args.join(',')===[x*48,8*48+39,48,39].join(',')));
    for(const d of draws[index]){assert.ok(d.clip);const [cx,cy]=d.clip;assert.equal(dt[cy/48*w+cx/48],Dungeons.WALL);}
  }
  assert.deepEqual(dt,before,'raised construction stays inside existing solid mass');
});

test('painted faces, returns and display trim are clipped to authored solid cells across chunk boundaries', () => {
  const h = harness();
  for (let r = 1; r <= 8; r++) {
    const face = h.canvas(192, 96), coping = h.canvas(192, 24);
    h.art.set(r + ':dungeon_face', face);
    h.art.set(r + ':dungeon_coping', coping);
    const w = 32, dt = new Uint8Array(w * w);
    for (let y = 3; y <= 10; y++) dt.fill(Dungeons.FLOOR, y * w + 6, y * w + 25);
    dt[9 * w + 17] = Dungeons.WATER;
    dt[9 * w + 18] = Dungeons.BRIDGE;
    const solid = Uint8Array.from(dt, tile => +(tile === Dungeons.WALL || tile === Dungeons.WATER));
    const props = [{x: 16, y: 12, recess: {x: 16, y: 11, side: 'south'}}, {x: 20, y: 2, wallDisplay: 1}];
    const map = {r, f: 0, w, h: w, dt, solid, props, layout: {theme: Dungeons.themes[r], rooms: []}};
    const before = dt.slice(), beforeSolid = solid.slice();
    const halves = [0, 16].map(offset => {
      const c = h.canvas(768, 768);
      h.dungeonPaint(map, c.getContext('2d'), offset, 0);
      for (const draw of c.draws) {
        assert.ok(draw.clip, 'each painted piece is clipped before projection');
        const [x, y, width, height] = draw.clip;
        assert.equal(width, 48);
        assert.equal(height, 48);
        assert.ok(x / 48 >= offset && x / 48 < offset + 16);
        assert.equal(dt[y / 48 * w + x / 48], Dungeons.WALL);
        assert.ok(draw.source === face || draw.source === coping);
      }
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 39));
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 27));
      assert.ok(c.draws.some(d => d.source === face && d.args.at(-1) === 87));
      return c.draws;
    });
    assert.ok(halves[0].some(d => d.source === coping && d.rotation > 0));
    assert.ok(halves[1].some(d => d.source === coping && d.rotation < 0));
    const roof = d => d.source === coping && d.args.at(-2) === 118 && d.args.at(-1) === 7;
    assert.deepEqual(halves[0].find(roof).args, halves[1].find(roof).args);
    const shoulder = (draw, x) => draw.source === face && draw.args.slice(4).join(',') === [x, 11 * 48 + 3, 15, 87].join(',');
    assert.ok(halves[0].some(d => shoulder(d, 15 * 48)), 'left shoulder reaches the solid-cell edge');
    assert.ok(halves[1].some(d => shoulder(d, 18 * 48 - 15)), 'right shoulder reaches the solid-cell edge');
    assert.ok(halves[1].some(d => d.source === coping && d.args.slice(4).join(',') === [20 * 48 + 1, 2 * 48 + 4, 46, 6].join(',')),
      'the narrow north display is supported by the surrounding coping');
    assert.deepEqual(dt, before);
    assert.deepEqual(solid, beforeSolid);
  }
});

test('legacy far-wall purpose props stay in their supporting masonry across retired layouts', () => {
  const h = harness();
  let northDisplays = 0;
  for (let r = 1; r <= 8; r++) {
    for (const {f} of Dungeons.get(r).floors.slice(0,r<=4?3:4)) {
      const layout = Dungeons.legacyBuild(r, f);
      if(layout.authored)continue;
      const displays = h.dungeonDress(layout,r).filter(p => p.wallDisplay);
      assert.ok(displays.length > 0);
      for (const display of displays) {
        const i = display.y * layout.w + display.x;
        assert.equal(layout.tiles[i], Dungeons.WALL);
        assert.equal(layout.tiles[i + layout.w], Dungeons.FLOOR);
        const width = 48 * display.sc, height = 40 * display.sc, top = 14 - 38 * display.sc;
        assert.ok(width <= 16 && top >= 0 && top + height <= 16);
        assert.equal(display.hang, 1);
        northDisplays++;
      }
    }
  }
  assert.ok(northDisplays >= 28);
});

test('late painted wall art replaces fallback dungeon chunks once both pieces load', () => {
  const h = harness(), map = {dungeonFloor: true, r: 1, chunks: new Map()};
  h.dungeonRespawn(map);
  const fallback = h.canvas(48, 48);
  map.chunks.set(42, fallback);
  h.art.set('1:dungeon_face', h.canvas(192, 96));
  h.dungeonRespawn(map);
  assert.equal(map.chunks.get(42), fallback);
  h.art.set('1:dungeon_coping', h.canvas(192, 24));
  h.dungeonRespawn(map);
  assert.equal(map.chunks.size, 0);
  const painted = h.canvas(48, 48);
  map.chunks.set(42, painted);
  h.dungeonRespawn(map);
  assert.equal(map.chunks.get(42), painted);
});

test('a dungeon entrance preserves a narrow through lane and a marked road',()=>{
  const h=harness(),m=surfaceTestMap();
  const [x,y]=surfaceTestRecords[0].at,lane=y-2;
  for(let a=x-7;a<=x+7;a++){
    m.solid[(lane-1)*m.w+a]=1;
    m.solid[(lane+1)*m.w+a]=1;
    m.t[lane*m.w+a]=2;
    m.townPublic[lane*m.w+a]=1;
  }
  fitTestEntrances(h,m);
  assert.equal(h.surfaceEntranceClear(m,x-7,lane,x+7,lane,Movement.radius),true,
    'the measured body never cuts across the marked through lane');
  for(let a=x-7;a<=x+7;a++){
    assert.equal(m.solid[lane*m.w+a],0);
    assert.equal(m.t[lane*m.w+a],2);
  }
});
