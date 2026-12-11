// Run against a built game served by test/server.js. Audit hooks exist only in
// this browser context. The production bundle and its debug API stay intact.
const { chromium } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');

async function main() {
  const browser = await chromium.launch();
  try {
    const viewport=process.env.BW_PLACEMENT_PHONE==='1'?{width:390,height:720}:{width:1280,height:800};
    const page = await browser.newPage({ viewport });
    await page.addInitScript(()=>{
      let seed=196417;
      Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    });
    await page.route(/\/vendor\/game-[0-9a-f]{64}\.js$/, async route => {
      const response = await route.fetch();
      const original = await response.text();
      const returnScene = 'return { fishingGuideWaters, plantGuideSite,';
      const worldReady = 'm.landscape=Landscape.build(m);';
      if (!original.includes(returnScene) || !original.includes(worldReady)) throw Error('Missing audit hooks');
      const body = original.replace(worldReady, worldReady +
        'window.__placementSpawns=m.ents.map(e=>[e,e.x,e.y]);')
        .replace(returnScene, 'window.__placementHooks={genDungeon,genShip,venueRoom,regionalShape,playerMovementTile,' +
          'landmarkStepClear,chartReachable,chartSteps,publicNpcGround,livingNpcPublic,livingNpcReach,livingNpcStops,householdFoundation};\n  ' + returnScene);
      await route.fulfill({ response, body });
    });
    await page.goto(`http://localhost:${process.env.BW_TEST_PORT || 8781}/__visual?scene=tallyport`);
    await page.locator('body:is([data-ready],[data-error])').waitFor({ timeout: 90000 });
    const error = await page.locator('body').getAttribute('data-error');
    if (error) throw Error(error);
    const frame = page.frames().find(f => f.url().includes('visual_test=1'));
    const result = await frame.evaluate(audit);
    if (process.argv[2]) await fs.writeFile(process.argv[2], JSON.stringify(result, null, 2));
    const { roster, parcels, structures, ...summary } = result;
    const structuresAtRisk=structures.filter(s=>s.wet.length);
    console.log(JSON.stringify({structuresRecorded:structures.length,structuresAtRisk},null,2));
    console.log(JSON.stringify({ ...summary, actorsRecorded: roster.length, parcelsRecorded: parcels.length,
      issues: result.issues.slice(0, 30), wallIssues: result.wallIssues.slice(0, 15) }, null, 2));
    if (process.argv[3]) {
      await fs.mkdir(process.argv[3], { recursive: true });
      const suspects = await frame.evaluate(()=>{
        const {world,movementClear}=Scene.debug();
        const records=[
          ['brackwater-candidate',2,'Sister Calloway'],['cinderwick-farmer',5,'Farmer'],
          ['highwatch-weaver',7,'Weaver'],['aldermoot-weaponsmith',8,'Weaponsmith'],
          ['cinderwick-map-room',5,'Cartographer'],['highwatch-map-room',7,'Cartographer'],
        ];
        const views=records.flatMap(([id,r,name])=>{
          const actor=world.ents.find(e=>e.r===r&&e.name===name);
          if(!actor)return [];
          const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[actor.x+dx,actor.y+dy])
            .find(([x,y])=>!world.solid[y*world.w+x]&&world.t[y*world.w+x]!==4&&movementClear(x,y,actor.x,actor.y));
          return at?[[id,at]]:[];
        });
        return views.concat([['reedworkers-court',[628,1005]],['aldermoot-party-wall',[320,169]]]);
      });
      for (const [name,at] of suspects) {
        await frame.evaluate(at=>Scene.hop(...at),at);
        await frame.waitForFunction(()=>Scene.debug().viewSettled);
        await page.screenshot({ path: path.join(process.argv[3], name+'.png') });
      }
    }
    const parcelsAtRisk=result.parcels.filter(b=>b.wet.length||b.wetBase.length||b.approaches.some(door=>!door.dry||!door.reachable));
    if(parcelsAtRisk.length)console.log(JSON.stringify({parcelsAtRisk:parcelsAtRisk.map(({footprint, ...parcel})=>parcel)},null,2));
    if(result.issues.length||result.wallIssues.length||parcelsAtRisk.length||structuresAtRisk.length)
      throw Error(`Placement audit found ${result.issues.length} actor, ${result.wallIssues.length} wall, ${parcelsAtRisk.length} parcel and ${structuresAtRisk.length} structure flags`);
  } finally {
    await browser.close();
  }
}

function audit() {
  // Clip the registered base, in ground coordinates, to an individual water
  // cell. A shared edge has zero area and is a valid riverfront contact.
  function clip(points, axis, limit, side) {
    return points.flatMap((a, i) => {
      const b = points[(i + 1) % points.length];
      const insideA = (a[axis] - limit) * side >= 0;
      const insideB = (b[axis] - limit) * side >= 0;
      if (insideA === insideB) return insideA ? [a] : [];
      const cross = a.slice();
      cross[axis] = limit;
      const other = 1 - axis;
      cross[other] += (b[other] - a[other]) * (limit - a[axis]) / (b[axis] - a[axis]);
      return insideA ? [a, cross] : [cross];
    });
  }
  function overlapsCell(points, x, y) {
    let ring = clip(points, 0, x, 1);
    ring = clip(ring, 0, x + 1, -1);
    ring = clip(ring, 1, y, 1);
    ring = clip(ring, 1, y + 1, -1);
    const twiceArea = ring.reduce((area, [u, v], i) => {
      const [a, b] = ring[(i + 1) % ring.length];
      return area + u * b - v * a;
    }, 0);
    return Math.abs(twiceArea) > 1e-6;
  }
  const { world } = Scene.debug(), hooks = window.__placementHooks;
  const issues = [], wallIssues = [], exceptions = {}, underRoof = [], spaces = {}, roles = {};
  const roster = [], parcels = [];
  const route = { actors: 0, stops: 0, cells: 0, localCells: 0, localEdges: 0 };
  const reachable = hooks.chartReachable(world);
  const chartOffsets=hooks.chartSteps.map(([dx,dy])=>dx+dy*world.w);
  let blockedLinks=0,cutLinks=0;
  for(const [id,bits] of world.pavedWallSteps)for(let step=0;step<chartOffsets.length;step++){
    if(!(bits&(1<<step)))continue;
    blockedLinks++;
    const other=id+chartOffsets[step];
    if(reachable[id]&&!reachable[other])cutLinks++;
    const x=id%world.w,y=Math.floor(id/world.w);
    if(hooks.landmarkStepClear(world,x,y,other%world.w,Math.floor(other/world.w)))
      wallIssues.push({test:'sparse wall link disagrees with movement',at:[x,y]});
  }
  const four = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const eight = four.concat([[1, 1], [-1, 1], [-1, -1], [1, -1]]);
  const human = e => NpcAppearance.isHuman(e) || !!e.npcLook ||
    ['farmbookseller','farmnursery','farmmarket','resident','traveller','reidactor','reidtamsin'].includes(e.kind);
  function scan(m, scope, actors) {
    const count = spaces[scope] = { actors: 0, homes: 0, roamers: 0, legalSteps: 0 };
    const byTile = new Map();
    for (const [e,x,y] of actors) {
      if (!e.solid) continue;
      const i=y*m.w+x;
      if (!byTile.has(i)) byTile.set(i,[]);
      byTile.get(i).push(e);
    }
    const tile = (x,y) => y*m.w+x;
    const valid = (x,y) => x>=0 && y>=0 && x<m.w && y<m.h;
    const dry = (x,y) => valid(x,y) && !m.solid[tile(x,y)] && m.t[tile(x,y)]!==4;
    const roof = (x,y) => m.venueRoofs?.get(tile(x,y));
    const edge = (x,y,nx,ny) => (m===world ? hooks.landmarkStepClear(m,x,y,nx,ny) : m.venue ?
      (!m.blds[0]?.measuredCollision || LandmarkFootprints.footClear(m.blds[0].measuredCollision,x,y,nx,ny,Movement.radius,true)) : !m.layout?.flights ||
      m.layout.flights.every(f=>DungeonDiagonal.flightClear(f,[x,y],[nx,ny])));
    const roomReach = new Map();
    function fromEntry(passable){
      const reached=new Set();
      if(!m.entry||m===world)return reached;
      const q=[m.entry];
      reached.add(tile(...m.entry));
      for(const [x,y] of q)for(const [dx,dy] of four){
        const nx=x+dx,ny=y+dy,i=tile(nx,ny);
        if(reached.has(i)||!passable(nx,ny)||!edge(x,y,nx,ny))continue;
        reached.add(i);q.push([nx,ny]);
      }
      return reached;
    }
    const entryReach=fromEntry(dry);
    const gateCells=new Set(m.dungeonFloor?m.ents.filter(e=>['dgate','dsecret'].includes(e.kind))
      .flatMap(e=>(e.cells||[]).map(p=>tile(...p))):[]);
    let openedReach;
    function roomWalk(b) {
      if (roomReach.has(b)) return roomReach.get(b);
      const q=(b.plan?.doors||[]).flatMap(d=>Array.from({length:d.span||1},(_,i)=>[
        b.x+d.outside.x+i*d.facing.y,b.y+d.outside.y+i*d.facing.x
      ])).filter(([x,y])=>reachable[tile(x,y)]);
      const seen=new Set(q.map(([x,y])=>tile(x,y)));
      for(let k=0;k<q.length;k++){
        const [x,y]=q[k];
        for(const [dx,dy] of four){
          const nx=x+dx,ny=y+dy,i=tile(nx,ny);
          if(seen.has(i)||roof(nx,ny)!==b||!dry(nx,ny)||!edge(x,y,nx,ny))continue;
          seen.add(i);q.push([nx,ny]);
        }
      }
      roomReach.set(b,seen);
      return seen;
    }
    for (const [e,x,y] of actors) {
      if (!human(e) || e.dead || e.hidden) continue;
      count.actors++;
      roles[e.kind]=(roles[e.kind]||0)+1;
      const note = (test,at=[x,y]) => issues.push({scope,r:e.r,kind:e.kind,name:e.name,at,test,venue:e.venueId});
      const exempt = reason => { exceptions[reason]=(exceptions[reason]||0)+1; };
      const i=tile(x,y), b=roof(x,y);
      if(!dry(x,y))note(m.t[i]===4?'water footing':'blocked footing');
      else if(!edge(x,y,x,y))note('overlaps drawn boundary');
      if(e.solid && byTile.get(i)?.length>1) note('shared solid spawn');
      if(e.venueId && m===world && b?.plan?.id!==e.venueId)note('outside assigned venue');
      if(!e.venueId && b && m===world)underRoof.push({r:e.r,kind:e.kind,name:e.name,at:[x,y],room:b.name});
      const approach=four.map(([dx,dy])=>[x+dx,y+dy]).filter(([nx,ny])=>dry(nx,ny)&&edge(nx,ny,x,y));
      if(!approach.length)note('no adjacent approach');
      else if(b&&e.venueId&&!approach.some(([nx,ny])=>roomWalk(b).has(tile(nx,ny))))note('no approach from venue entrance');
      else if(m.venue&&!approach.some(([nx,ny])=>entryReach.has(tile(nx,ny))))note('no approach from floor landing');
      else if(m===world&&!b&&!approach.some(([nx,ny])=>reachable[tile(nx,ny)]))note('outside accessible surface component');
      else if(m.dungeonFloor&&!approach.some(([nx,ny])=>entryReach.has(tile(nx,ny)))){
        openedReach ||= fromEntry((nx,ny)=>dry(nx,ny)||gateCells.has(tile(nx,ny)));
        if(approach.some(([nx,ny])=>openedReach.has(tile(nx,ny))))exempt('dungeon approach opens after its gate');
        else note('no approach from dungeon entry with gates open');
      }
      if(e.venueSeated)exempt('seated resident');
      if(e.kind==='ferry')exempt('ferry landing service');
      const home=e.regionalDuty?.home || (Array.isArray(e.home) ? e.home : null);
      const actor={scope,region:e.r,kind:e.kind,name:e.name,index:e.i,
        venue:e.venueId||b?.plan?.id||m.venue?.id,at:[x,y],home,
        approaches:approach,stops:[],seated:!!e.venueSeated};
      roster.push(actor);
      if(home){
        count.homes++;
        if(!dry(...home))note('blocked home',home);
      }
      if(!e.wander)continue;
      count.roamers++;
      const origin=home||[x,y],room=e.regionalDuty?.b;
      const allowed=(nx,ny)=>{
        if(!dry(nx,ny)||m.doorApproaches?.has(tile(nx,ny)))return false;
        if(room)return roof(nx,ny)===room && Math.hypot(nx-origin[0],ny-origin[1])<=1;
        if(e.wander>=2)return hooks.publicNpcGround(m,e,tile(nx,ny))&&
          (!e.roam||(nx>=e.roam[0]&&ny>=e.roam[1]&&nx<=e.roam[2]&&ny<=e.roam[3]));
        return (!m.keep[tile(nx,ny)]||e.kind==='rival')&&Math.hypot(nx-origin[0],ny-origin[1])<=(e.range||0);
      };
      const steps=(room?four:eight).filter(([dx,dy])=>allowed(x+dx,y+dy)&&
        (!dx||!dy||dry(x+dx,y)&&dry(x,y+dy))&&edge(x,y,x+dx,y+dy));
      count.legalSteps+=steps.length;
      if(!steps.length&&!e.adventurer){
        if(room&&approach.length)exempt('indoor duty has no safe alternate cell');
        else note('no initial roaming step');
      }
      const local=[[x,y]],seen=new Set([i]);
      for(const [sx,sy] of local)for(const [dx,dy] of room?four:eight){
        const nx=sx+dx,ny=sy+dy,key=tile(nx,ny);
        if(Math.hypot(nx-x,ny-y)>26||!allowed(nx,ny)||
          dx&&dy&&(!dry(nx,sy)||!dry(sx,ny))||!edge(sx,sy,nx,ny))continue;
        route.localEdges++;
        if(!seen.has(key)){seen.add(key);local.push([nx,ny]);}
      }
      route.localCells+=seen.size;
      if(m===world&&e.wander>=2&&['Townsfolk','Aldermoot','Harbour crew'].includes(e.sub)&&!e.venueId){
        const state={map:m,home:origin,seed:23},saved=[e.x,e.y];
        e.x=x;e.y=y;
        try{
          if(hooks.livingNpcPublic(e,state,x,y)){
            const reach=hooks.livingNpcReach(e,state), stops=hooks.livingNpcStops(e,state,reach);
            actor.stops=stops;
            route.actors++;route.cells+=reach.size;route.stops+=stops.length;
          }
        }finally{[e.x,e.y]=saved;}
      }
    }
  }
  for(let r=1;r<=8;r++)scan(world,'surface-'+r,window.__placementSpawns.filter(([e])=>e.r===r));
  for(const v of Scene.venues()){
    const m=hooks.venueRoom(v);
    scan(m,'upper/cellar-'+v.id,m.ents.map(e=>[e,e.x-v.building.x,e.y-v.building.y]));
  }
  for(let r=1;r<=8;r++)for(let f=0;Dungeons.floor(r,f);f++){
    const m=hooks.genDungeon(r,{floor:f});
    scan(m,'dungeon-'+r+'-'+f,m.ents.map(e=>[e,e.x,e.y]));
  }
  const tutorial=hooks.genDungeon(1,{tutorial:true});
  scan(tutorial,'tutorial-dungeon',tutorial.ents.filter(e=>e.tutorial).map(e=>[e,e.x,e.y]));
  for(const phase of ['rescue','walk','arrival']){
    const m=hooks.genShip('audit',phase);
    scan(m,'marigold-'+phase,m.ents.map(e=>[e,e.x,e.y]));
  }
  const alternate=hooks.genShip('audit','walk',[10,18]);
  scan(alternate,'marigold-alternate-start',alternate.ents.filter(e=>e.shipPerson==='tamsin').map(e=>[e,e.x,e.y]));
  __bw.S.gd=-1;
  for(let r=1;r<=8;r++){
    __bw.S.djb=null;
    Scene.enterHall(r);
    scan(world,'dojo-'+r,Scene.ents().filter(e=>e.dojoDynamic).map(e=>[e,e.x,e.y]));
    for(let trav=0;trav<Dojo.TRAVEL.length;trav++){
      Scene.hop(...Scene.spots()['dojo'+r]);
      __bw.S.djb={r,trav};
      Scene.enterHall(r);
      scan(world,'dojo-visitors-'+r+'-'+trav,Scene.ents()
        .filter(e=>['sorrel','traveler'].includes(e.kind)).map(e=>[e,e.x,e.y]));
    }
  }
  __bw.S.djb=null;__bw.S.gd=3;
  Scene.enterHall(1);
  scan(world,'dojo-first-day',Scene.ents().filter(e=>e.dojoDynamic).map(e=>[e,e.x,e.y]));
  Scene.hop(...Scene.spots().dojo1);
  const guide=Scene.guidePut(...Scene.spots().dojo1);
  if(guide)scan(world,'guide-dojo-approach',[[guide,guide.x,guide.y]]);
  Scene.guideOff();
  __bw.S.gd=-1;
  Scene.hop(...Scene.towns()[1]);
  const walls = { parcels: 0, faces: 0, samples: 0, blockedStarts: 0, gaps: 0, families:{} };
  for(const b of world.blds){
    {
      const footprint=[],wet=[],wetBase=[],supported=[],approaches=[];
      const water=(x,y)=>{
        const i=y*world.w+x;
        return world.t[i]===4||world.regionalWaterUnder?.has(i)||world.tallyRiver?.has(i);
      };
      const raisedSupport=(x,y)=>{
        const i=y*world.w+x;
        return b.r===2&&b.regionalRise>0&&world.regionalDecks.has(i)&&
          world.regionalWaterUnder.has(i)&&world.t[i]!==4;
      };
      for(let dy=0;dy<b.h;dy++)for(let dx=0;dx<b.w;dx++){
        if(b.plan&&!Buildings.contains(b.plan,dx,dy))continue;
        const at=[b.x+dx,b.y+dy];
        footprint.push(at);
        if(water(...at)){
          if(raisedSupport(...at))supported.push(at);
          else wet.push(at);
        }
      }
      const points=hooks.regionalShape(b).points;
      if(points?.length){
        const xs=points.map(([x])=>x), ys=points.map(([,y])=>y);
        for(let y=Math.floor(Math.min(...ys));y<Math.ceil(Math.max(...ys));y++){
          for(let x=Math.floor(Math.min(...xs));x<Math.ceil(Math.max(...xs));x++){
            const col=b.x+x,row=b.y+y;
            if(water(col,row)&&!raisedSupport(col,row)&&overlapsCell(points,x,y))wetBase.push([col,row]);
          }
        }
      }else wetBase.push(...wet);
      for(const d of b.plan?.doors||[])for(let k=0;k<(d.span||1);k++){
        const x=b.x+k*d.facing.y,y=b.y+k*d.facing.x;
        const u=x+d.outside.x,v=y+d.outside.y;
        const cells=[[u,v],[u+d.facing.x,v+d.facing.y]];
        const usable=([x,y])=>{
          const i=y*world.w+x;
          return world.t[i]!==4&&(!water(x,y)||world.regionalDecks.has(i));
        };
        approaches.push({cells,dry:cells.every(usable),
          reachable:cells.some(([x,y])=>usable([x,y])&&!!reachable[y*world.w+x])});
      }
      const stairs=Scene.venues().filter(v=>v.building===b).map(v=>({
        floor:v.floor,stair:v.stair,street:v.street,landing:v.landing
      }));
      parcels.push({id:b.plan?.id,name:b.name||b.slot,region:b.r,origin:[b.x,b.y],footprint,wet,wetBase,supported,approaches,stairs});
    }
    const family=b.measured?'measured':b.foundation?'surveyed':b.regionalOutline?'bevel':b.plan?'tile':'scenery';
    const edges=b.measured?b.foundation.edges:hooks.regionalShape(b).bays.flatMap(edge=>{
      if(!edge.passage)return [edge];
      const at=t=>edge.a.map((n,i)=>n+(edge.b[i]-n)*t);
      return [{a:edge.a,b:at(edge.passage)},{a:at(1-edge.passage),b:edge.b}];
    });
    const counts=walls.families[family] ||= {parcels:0,faces:0,samples:0};
    walls.parcels++;counts.parcels++;
    for(const {a,b:end,door} of edges){
      if(door)continue;
      const dx=end[0]-a[0],dy=end[1]-a[1],len=Math.hypot(dx,dy);
      if(len<.05)continue;
      walls.faces++;counts.faces++;
      const samples=Math.max(1,Math.ceil(len/.5));
      for(let j=0;j<samples;j++){
        const t=(j+.5)/samples, x=b.x+a[0]+dx*t-.5, y=b.y+a[1]+dy*t-.5;
        const nx=dy/len,ny=-dx/len;
        walls.samples++;counts.samples++;
        const blocked=(xx,yy)=>hooks.playerMovementTile(xx,yy);
        const start=[x+nx*.38,y+ny*.38],finish=[x-nx*.24,y-ny*.24];
        if(!Movement.clear(...start,blocked)||!hooks.landmarkStepClear(world,...start,...start)){
          walls.blockedStarts++;continue;
        }
        const p={x:Math.round(start[0]),y:Math.round(start[1]),fx:start[0],fy:start[1]};
        Movement.advance(p,-nx,-ny,.62,blocked,()=>true,(...step)=>hooks.landmarkStepClear(world,...step));
        if((p.fx-x)*nx+(p.fy-y)*ny>=-.02)continue;
        walls.gaps++;
        wallIssues.push({id:b.plan?.id||b.slot,r:b.r,family,at:start,end:finish});
      }
    }
  }
  const campGroups=world.terr.filter(t=>t.camp&&human({kind:'mon',species:t.species,tpl:t.tpl}));
  const camps={groups:campGroups.length,sites:new Set(campGroups.map(t=>t.camp)).size,positions:0};
  for(const t of campGroups)for(const [x,y] of t.spots||[]){
    camps.positions++;
    if(world.solid[y*world.w+x]||world.t[y*world.w+x]===4)
      issues.push({scope:'camp '+t.camp,r:t.r,at:[x,y],test:'blocked authored spawn option'});
  }
  const estates={blueprints:0,faces:0,solidSamples:0,doors:0};
  for(const plan of Estates.catalog){
    const shape=hooks.householdFoundation(plan.id);
    if(!shape)throw Error('Missing estate outline '+plan.id);
    estates.blueprints++;
    for(const {a,b,door} of shape.edges){
      if(door){estates.doors++;continue;}
      const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
      if(!len)continue;
      estates.faces++;
      for(const t of [.2,.5,.8]){
        const x=a[0]+dx*t,y=a[1]+dy*t,sx=dy/len*.3,sy=-dx/len*.3;
        if(!LandmarkFootprints.clear(shape,x+sx,y+sy,x-sx,y-sy,Movement.radius))estates.solidSamples++;
        else wallIssues.push({id:plan.id,family:'estate',at:[x,y]});
      }
    }
  }
  const structures=[];
  function recordStructure(name,region,contacts){
    const wet=[],supported=[];
    for(const [x,y] of contacts){
      const i=y*world.w+x;
      if(world.t[i]===4||world.tallyRiver?.has(i))wet.push([x,y]);
      else if(world.regionalWaterUnder?.has(i)){
        (world.regionalDecks.has(i)?supported:wet).push([x,y]);
      }
    }
    structures.push({name,region,contacts,wet,supported});
  }
  for(const zone of world.regionalStructures){
    if(!['cover','shed'].includes(zone.type))continue;
    const {x,y,w,h}=zone;
    const contacts=[];
    for(let row=0;row<h;row++)for(let col=0;col<w;col++){
      const corner=(row===0||row===h-1)&&(col===0||col===w-1);
      if(corner||zone.type==='shed'&&zone.diagram?.[row]?.[col]==='1')contacts.push([x+col,y+row]);
    }
    recordStructure(zone.label,zone.r,contacts);
  }
  for(const prop of world.props.filter(p=>p.kind==='land_lighthouse')){
    recordStructure('Aldermoot lighthouse',prop.r,[[prop.x,prop.y]]);
  }
  const tower=world.ents.find(e=>e.kind==='lookout'&&e.r===1);
  if(tower)recordStructure(tower.name,tower.r,[[tower.x,tower.y]]);
  return {size:[world.w,world.h],spaces,roles,roster,parcels,structures,route,exceptions,underRoof,issues,walls,wallIssues,camps,estates,
    pavedReach:{blockedLinks,cutLinks}};
}

main().catch(error => { console.error(error); process.exitCode=1; });
