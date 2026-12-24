const {sessionAction,sessionField,openSettings,returnToCharacters}=require('./session-ui');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');
const {chooseCreationAppearance}=require('./creation-helper');
const { test, expect } = require('@playwright/test');
const { observeErrors, screenshot, waitForWorldRequests } = require('./flow');
const { prepareOpeningDojo, waitForSavedCharacter } = require('./intro-helper');
const { drivePath } = require('./movement');
const { openTallyport } = require('./surface-fixture');
const { landmarkProof } = require('./landmark-proof');

const {fromTownSurvey} = require('../../src/geography');
const tallyport = (x,y) => fromTownSurvey(1,x,y);

const position = frame => frame.evaluate(() => Scene.pos());

test('venues · the dojo west stair rail clears the gallery wall in both directions',async({page},info)=>{
  // Allow all three physical round trips and the evidence capture on WebKit.
  // Each movement below still has its own seven-second deadline.
  test.setTimeout(90_000);
  const errors=observeErrors(page),frame=await surface(page);
  const {street,landing}=await frame.evaluate(()=>{
    const v=Scene.venues().find(v=>v.type==='dojo'&&v.r===1);
    return {street:v.street,landing:v.landing};
  });
  const floor=()=>frame.evaluate(()=>Scene.debug().P.venueFloor?.floor||0);
  const box=await frame.locator('.movement-joystick').boundingBox();
  const cx=box.x+box.width/2,cy=box.y+box.height/2;
  async function steer(dx,dy,goal,run=false){
    const heading=await frame.evaluate(([x,y])=>Scene.projectHeading(x,y),[dx,dy]);
    await page.mouse.move(cx,cy);
    await page.mouse.down();
    try{
      const distance=box.width*(run?.41:.20);
      await page.mouse.move(cx+heading[0]*distance,cy+heading[1]*distance);
      await frame.waitForFunction(({dx,dy,goal})=>{
        const {P}=Scene.debug();
        return (dx?(P.fx-goal)*dx:(P.fy-goal)*dy)>=0;
      },{dx,dy,goal},{timeout:7000});
    }finally{await page.mouse.up();}
  }
  for(const offset of [-.25,0,.20]){
    await stage(frame,street);
    const approachX=street[0]+offset;
    // Release the sideways input on the game frame. Waiting for a second
    // browser command can carry the player past the stair mouth before turning.
    if(offset)await drivePath(frame,[[approachX,street[1]]],false);
    const startX=await frame.evaluate(()=>Scene.debug().P.fx);
    expect(Math.abs(startX-approachX)).toBeLessThanOrEqual(.12);
    await steer(0,-1,street[1]-1);
    await steer(0,1,street[1]-.05);
    expect(await floor()).toBe(0);
    // A tapped tile centre would hide the edge case. Approach through the
    // normal joystick, holding the world north direction at the rail.
    await steer(0,-1,landing[1]+.04,true);
    expect(await floor()).toBe(1);
    await steer(1,0,landing[0]+.65);
    await steer(-1,0,landing[0]+Math.max(-.06,offset));
    await steer(0,1,street[1]-.04,true);
    expect(await floor()).toBe(0);
    expect(await position(frame)).toEqual(street);
  }
  await screenshot(page,info,'dojo-stair-return');
  expect(errors).toEqual([]);
});

async function surface(page, {liveTraffic=false,readyForInput=false}={}) {
  const frame=await openTallyport(page,{readyForInput});
  await frame.evaluate(() => Sound.setMu(false));
  if(!liveTraffic)await freezeTraffic(frame);
  return frame;
}

async function freezeTraffic(frame) {
  await frame.evaluate(() => {
    for (const actor of Scene.ents()) if (actor.wander) {
      actor.wander = 0;
      actor.tx = null;
      actor.fx = actor.x;
      actor.fy = actor.y;
    }
  });
}

async function stage(frame, at) {
  await frame.evaluate(at => Scene.hop(...at), at);
  await frame.waitForFunction(() => !Scene.debug().map.pending);
  expect(await position(frame)).toEqual(at);
}

async function approach(frame, kind, fields = {}) {
  const target = await frame.evaluate(({ kind, fields }) => {
    const e = Scene.find(e => e.kind === kind && Object.entries(fields).every(([key, value]) => e[key] === value));
    if (!e) throw Error('Missing venue actor: ' + kind + JSON.stringify(fields));
    const { map } = Scene.debug(), candidates = [[0, 1], [1, 0], [-1, 0], [0, -1]];
    const at = candidates.map(([dx, dy]) => [e.x + dx, e.y + dy]).find(([x, y]) => {
      const i = y * map.w + x;
      return x >= 0 && y >= 0 && x < map.w && y < map.h && !map.solid[i] && map.t[i] !== 4 && !map.occ.has(i);
    });
    if (!at) throw Error('No open approach to ' + e.name);
    return { at, xy: [e.x, e.y], name: e.name };
  }, { kind, fields });
  await stage(frame, target.at);
  return target;
}

async function clickActor(frame, [x, y]) {
  await frame.waitForFunction(([x, y]) => {
    const { cam, zoom } = Scene.debug(), canvas = document.querySelector('#stage canvas.over');
    const [px,foot] = Scene.projectGround(x+.5,y+.5), py = foot-4*zoom;
    return px > 24 && px < canvas.clientWidth - 24 && py > 34 && py < canvas.clientHeight - 34;
  }, [x, y]);
  const point = await frame.evaluate(([x, y]) => {
    const { cam, zoom } = Scene.debug();
    const [sx,sy] = Scene.projectGround(x+.5,y+.5);
    return { x:sx, y:sy-4*zoom };
  }, [x, y]);
  await frame.locator('#stage').click({ position: point });
}

async function drive(frame, path, run=false) {
  await drivePath(frame, path, run);
  await expect.poll(() => position(frame)).toEqual(path.at(-1));
  await frame.waitForFunction(() => !Scene.traveling());
}

async function driveDojoAisle(frame,path,[stairX,stairY]){
  const wide=([x,y])=>Math.abs(x-stairX)>2||Math.abs(y-stairY)>2;
  // Run through open floor and use walking input beside the stair turns.
  for(let start=0;start<path.length;){
    const run=wide(path[start]);
    let end=start+1;
    while(end<path.length&&wide(path[end])===run)end++;
    await drive(frame,path.slice(start,end),run);
    start=end;
  }
}

function dojoFlight(from,to){
  const [x,y]=from, direction=Math.sign(to[1]-y);
  return Array.from({length:Math.abs(to[1]-y)},(_,i)=>[x,y+direction*(i+1)]);
}

test('venues · the regional gallery floor and Aldermoot apartment clear foreground geometry',async({page},info)=>{
  test.setTimeout(90000);
  const errors=observeErrors(page),frame=await surface(page);
  const sites=await frame.evaluate(()=>{
    const {world}=Scene.debug();
    const door=b=>{
      const d=b.plan.doors.find(d=>d.side==='south')||b.plan.doors[0];
      return [d.outside,d,d.inside].map(p=>[b.x+p.x,b.y+p.y]);
    };
    const v=world.venues.get('dojo-4'),b=v.building;
    const dojo=door(b),toLocal=([x,y])=>[x-b.x,y-b.y];
    const path=Navigation.create(b.w,b.h,(x,y)=>{
      const wx=b.x+x,wy=b.y+y,i=wy*world.w+wx;
      return !(wx===v.stair.x&&wy===v.stair.y)&&Buildings.walkable(b.plan,x,y)&&!world.solid[i]&&!world.occ.get(i)?.solid;
    },(x,y,nx,ny)=>LandmarkFootprints.footClear(b.foundation,x,y,nx,ny,Movement.radius,false))
      .route(toLocal(dojo[2]),toLocal(v.street),[])?.path.slice(1).map(([x,y])=>[b.x+x,b.y+y]);
    if(!path)throw Error('No native approach to the Four Fords staircase');
    const home=world.blds.find(b=>b.plan?.id==='building-8-342-179');
    return {dojo:[...dojo,...path,[v.stair.x,v.stair.y],v.landing],home:door(home)};
  });
  await stage(frame,sites.dojo[0]);
  await drive(frame,sites.dojo.slice(1));
  expect(await frame.evaluate(()=>Scene.venueState()?.id)).toBe('dojo-4');
  const deck=await frame.evaluate(()=>{
    const d=Scene.debug(),b=d.P.venueFloor.building,c=d.regionalBuildingCache().floor(b,1);
    return {height:c?.height||0,limit:Math.ceil(((b.w+b.h)*8+4)*2)};
  });
  expect(deck.height).toBeGreaterThan(0);
  expect(deck.height).toBeLessThanOrEqual(deck.limit);
  await screenshot(page,info,'four-fords-gallery-and-well');

  await stage(frame,sites.home[0]);
  expect(await frame.evaluate(()=>Scene.townCatalogAudit().occupiedSightline)).toBeNull();
  await drive(frame,sites.home.slice(1));
  await expect.poll(()=>frame.evaluate(()=>Scene.townCatalogAudit().occupiedSightline)).toBe('building-8-342-179');
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(false);
  await screenshot(page,info,'aldermoot-apartment-occupied');
  await drive(frame,[sites.home[1],sites.home[0]]);
  await expect.poll(()=>frame.evaluate(()=>Scene.townCatalogAudit().occupiedSightline)).toBeNull();
  expect(errors).toEqual([]);
});

async function walkAgainstFront(frame,b,offset=2,inside=false,wallDepth=0){
  const box=await frame.locator('.movement-joystick').boundingBox(),mouse=frame.page().mouse;
  const center=[box.x+box.width/2,box.y+box.height/2];
  const site=await frame.evaluate(({id,offset,inside,wallDepth})=>{
    const {world,movementClear,movementTile}=Scene.debug(),b=world.blds.find(o=>o.plan?.id===id),d=b.plan.doors[0];
    const {x:doorX,y:doorY}=d.facing, start=inside?d.inside:d.outside;
    const shape=b.measured?b.foundation:b.regionalOutline||b.foundation;
    const wallEdges=all=>shape?shape.edges.filter(e=>!e.door&&(all||e.front||b.regionalOutline)):
      b.plan.roofEdges.filter(e=>(all||e.side===d.side)&&b.plan.tiles[e.y*b.w+e.x]===Buildings.WALL)
        .map(e=>({a:[e.x0,e.y0],b:[e.x1,e.y1]}));
    const frontEdges=wallEdges(false),allEdges=wallEdges(true);
    const footY=shape&&!shape.centerFeet?15/16:.5;
    const offsets=[-offset,offset,-offset-1,offset+1];
    if(!b.measured)for(let n=offset+2;n<Math.max(b.w,b.h);n++)offsets.push(-n,n);
    const occupies=(x,y)=>shape?LandmarkFootprints.footInside(shape,x-b.x,y-b.y):
      Buildings.contains(b.plan,x-b.x,y-b.y);
    function approach(x,y,dx,dy,fromInside,slideSign,allWalls=false){
      const i=y*world.w+x;
      if(world.solid[i]||world.occ.has(i)||world.t[i]===4)return null;
      const edges=allWalls?allEdges:frontEdges;
      const depth=fromInside?wallDepth:0;
      const site={at:[x,y],dx,dy,inside:fromInside,slideSign,footY,edges,depth};
      if(b.measured)return site;
      if(allWalls&&(occupies(x,y)!==fromInside||!movementClear(x,y,x,y)))return null;
      // Find a physical wall contact on the same grade. Native input still
      // has to reach that wall and obey its clearance below.
      const direction=fromInside?1:-1;
      let tx=x,ty=y;
      for(let step=0;step<250;step++){
        const nx=tx+dx*direction*.01,ny=ty+dy*direction*.01;
        if(!Movement.clear(nx,ny,movementTile,tx,ty)||!movementClear(tx,ty,nx,ny))break;
        tx=nx;ty=ny;
      }
      if(Math.hypot(tx-x,ty-y)<.10||LandmarkFootprints.clear({edges},tx-b.x+.5,ty-b.y+footY,
        tx-b.x+.5,ty-b.y+footY,.19+depth,true))return null;
      if(!allWalls||b.slot!=='dojo')return site;
      const slide=(x,y,nx,ny)=>LandmarkFootprints.footSlide(shape,x-b.x,y-b.y,nx-b.x,ny-b.y,Movement.radius,false);
      for(const sign of [slideSign,-slideSign]){
        const foot={x:Math.round(tx),y:Math.round(ty),fx:tx,fy:ty};
        Movement.advance(foot,dx*direction+dy*sign,dy*direction+dx*sign,.95,movementTile,()=>true,movementClear,slide);
        if(Math.abs((foot.fx-tx)*dy+(foot.fy-ty)*dx)>.42)return {...site,slideSign:sign};
      }
      return null;
    }
    for(const n of offsets){
      const result=approach(b.x+start.x+n*doorY,b.y+start.y+n*doorX,doorX,doorY,inside,
        Math.sign(n)*(inside&&b.measured?-1:1));
      if(result)return result;
    }
    if(!b.measured){
      // A stilt wall can face open water. Find a reachable wall from another
      // part of the parcel or from the occupied floor of the same building.
      for(const fromInside of [false,true])for(let y=b.y-2;y<=b.y+b.h+1;y++)for(let x=b.x-2;x<=b.x+b.w+1;x++){
        for(const [dx,dy] of [[doorX,doorY],[doorY,doorX],[-doorX,-doorY],[-doorY,-doorX]]){
          const result=approach(x,y,dx,dy,fromInside,1,true);
          if(result)return result;
        }
      }
    }
    throw Error('No walking approach on the tested wall of '+b.name);
  },{id:b.id,offset,inside,wallDepth});
  await stage(frame,site.at);
  const footDistance=()=>frame.evaluate(({id,dx,dy,footY,edges,depth})=>{
    const {world,P}=Scene.debug(),b=world.blds.find(o=>o.plan?.id===id);
    const shape=b.measured?b.foundation:b.regionalOutline||b.foundation;
    const x=P.fx-b.x+.5,y=P.fy-b.y+footY;
    const distances=edges.map(({a,b})=>{
      const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
      const u=length?Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/length)):0;
      return Math.hypot(x-a[0]-u*dx,y-a[1]-u*dy);
    });
    const outside=shape?!LandmarkFootprints.contains(shape.points,x,y):!Buildings.contains(b.plan,P.x-b.x,P.y-b.y);
    return {distance:Math.min(...distances)-depth,outside,along:x*dy+y*dx};
  },{...site,id:b.id});
  async function steer(dx,dy){
    const [sx,sy]=await frame.evaluate(([x,y])=>Scene.projectHeading(x,y),[dx,dy]);
    await mouse.move(center[0]+sx*box.width*.36,center[1]+sy*box.height*.36);
  }
  await mouse.move(...center);await mouse.down();
  try{
    const direction=site.inside?1:-1;
    await steer(site.dx*direction,site.dy*direction);
    await expect.poll(async()=>(await footDistance()).distance).toBeLessThan(.23);
    const feet=await footDistance();
    expect(feet.outside).toBe(!site.inside);expect(feet.distance).toBeGreaterThanOrEqual(.1599);
    if(b.kind==='dojo'){
      const sign=site.slideSign;
      await steer(site.dx*direction+site.dy*sign,site.dy*direction+site.dx*sign);
      await expect.poll(async()=>Math.abs((await footDistance()).along-feet.along)).toBeGreaterThan(.35);
      const sliding=await footDistance();
      expect(sliding.outside).toBe(!site.inside);expect(sliding.distance).toBeGreaterThanOrEqual(.1599);
    }
  }finally{await mouse.up();}
}
function savedSlot(page, uid) {
  return registeredAction(registeredPage(page,'start.world'),'session.play',uid);
}

async function restoreCharacter(page, {name,uid}, waitForRequests) {
  await waitForRequests();
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  const slot=savedSlot(page,uid);
  await expect(slot).toContainText(name);
  await slot.click();
  await waitForSavedCharacter(page);
}

test('venues · Tallyport survey registers every door bay, landing, working fitting and attendant',async({page})=>{
  const audit=await require('./measured-town').measuredTownAudit(await surface(page,{liveTraffic:true,readyForInput:true}));
  expect(audit.errors).toEqual([]);
  expect(audit).toMatchObject({lots:18,floors:24,doors:audit.plannedDoors});
});

test('venues · all eight towns have correctly staffed and furnished public buildings', async ({ page }, info) => {
  test.setTimeout(90000);
  const errors = observeErrors(page), frame = await surface(page,{liveTraffic:true});
  const result = await frame.evaluate(() => {
    const { world } = Scene.debug();
    const free = (x, y) => !world.solid[y * world.w + x] && !world.occ.has(y * world.w + x) && world.t[y * world.w + x] !== 4;
    const cardinal = [[0, 1], [1, 0], [-1, 0], [0, -1]];
    const roles = [['healer', 'healer'], ['banker', 'bank'], ['shopkeep', 'shop'], ['tavern', 'tavern'],
      ['casino', 'casino'], ['attendant', 'guild'], ['bench', 'work']];
    return Array.from({ length: 8 }, (_, i) => i + 1).flatMap(r => roles.map(([kind, slot]) => {
      const person = world.ents.find(e => e.r === r && (kind==='attendant'
        ? (r===1 ? e.kind==='venuefolk' && e.name==='Hall attendant' : e.kind==='npc' && e.i===0)
        : e.kind===kind));
      if(kind==='attendant'){
        const boards=world.ents.filter(e=>e.r===r&&e.kind==='pilgrimageBoard'&&e.pilgrimageMode==='official');
        if(boards.length!==1 || world.ents.some(e=>e.r===r&&e.kind==='registrar'))
          throw Error('Expected one official board and no retired clerk in region '+r);
      }
      if(r===1&&kind==='bench'){
        const label='Workbench';
        const [,x,y]=TallyportPlan.fixtures.find(([name])=>name===label);
        const route=cardinal.some(([dx,dy])=>free(x+dx,y+dy)&&world.cartography.navigator.route(Geography.fromTownSurvey(1,310,931),[x+dx,y+dy],[]));
        return {r,kind,outdoor:true,inside:person?.x===x&&person?.y===y&&!world.venueRoofs.has(y*world.w+x),
          occupied:world.occ.get(y*world.w+x)===person,accessible:route};
      }
      const room = person && world.blds.find(b => b.plan?.id === person.venueId && b.r === r && b.slot === slot);
      if (!room) return { r, kind, missingRoom: true };
      const { x, y, w, h, plan } = room, index = (xx, yy) => yy * world.w + xx;
      const occupied = world.occ.get(index(person.x, person.y)) === person;
      const inside = plan.tiles[(person.y - y) * w + person.x - x] === Buildings.FLOOR;
      const door = plan.doors.find(d => [d, d.outside, d.inside].every(p => free(x + p.x, y + p.y)));
      if (!door) return { r, kind, failedApproaches: plan.doors.map(d => ({ side: d.side,
        blockers: [d.outside, d, d.inside].flatMap(p => {
          const at = [x + p.x, y + p.y], i = index(...at), actor = world.occ.get(i);
          return free(...at) ? [] : [{ at, wall: !!world.solid[i], water: world.t[i] === 4, actor: actor?.kind }];
        }) })) };
      const start = [x + door.inside.x, y + door.inside.y], queue = [start], seen = new Set([index(...start)]);
      for (let j = 0; j < queue.length; j++) for (const [dx, dy] of cardinal) {
        const xx = queue[j][0] + dx, yy = queue[j][1] + dy, i = index(xx, yy);
        if (xx < x || yy < y || xx >= x + w || yy >= y + h || seen.has(i) || !free(xx, yy)) continue;
        if(room.measured&&!LandmarkFootprints.footClear(room.measuredCollision,queue[j][0]-x,queue[j][1]-y,xx-x,yy-y,Movement.radius))continue;
        queue.push([xx, yy]); seen.add(i);
      }
      return { r, kind, inside, occupied, accessible: cardinal.some(([dx, dy]) => seen.has(index(person.x + dx, person.y + dy))),
        name: room.name, pieces: room.furniture.map(p => p.p) };
    }));
  });
  expect(result).toHaveLength(56);
  expect(result.filter(room => !room.inside || !room.occupied || !room.accessible)).toEqual([]);
  const purpose = { healer: [/Infirmary/, 'bed'], banker: [/Counting House|Wool Bank/, 'bankctr'], shopkeep: [/Provisioners/, 'counter'],
    tavern: [/./, 'bar'], casino: [/Card Room/, 'rtable'], attendant: [/Guildhall/, 'ltable'], bench: [/Workshop/, 'chest'] };
  const missingFittings = [];
  for (const room of result) {
    if(room.outdoor)continue;
    const [label, fitting] = purpose[room.kind];
    expect(room.name).toMatch(label);
    const surveyed={healer:['f1_cupboard','venue_medicine'],casino:['venue_poker','venue_wheel','venue_blackjack']};
    const required = room.r===1&&surveyed[room.kind] ? surveyed[room.kind]
      : [`f${room.r}_${fitting}`, ...(room.kind === 'healer' ? ['venue_medicine'] : [])];
    for (const piece of required) if (!room.pieces.includes(piece)) missingFittings.push({ room: room.name, piece });
  }
  expect(missingFittings).toEqual([]);
  if (info.project.name !== 'phone-webkit') for (let r = 1; r <= 8; r++) {
    await approach(frame, 'healer', { r });
    await frame.waitForFunction(r => Scene.debug().world.blds.some(b => b.r === r && b.slot === 'healer' && b.inside && b.fa === 0), r);
    await screenshot(page, info, `venue-regional-infirmary-${r}`);
  }
  expect(errors).toEqual([]);
});

test('venues · civic layouts have real open space and preserve existing roads and site IDs', async ({ page }, info) => {
  test.setTimeout(90000);
  const errors = observeErrors(page), frame = await surface(page);
  const facts = await frame.evaluate(() => {
    const { world } = Scene.debug(), registry = Scene.venues();
    const civic = [1, 2, 3].map(r => {
      const b = registry.find(v => v.type === 'civic' && v.r === r).building, p = b.plan;
      const open = [...p.tiles].flatMap((t, i) => t === Buildings.VOID || t === Buildings.COURT ? [i] : []);
      const courts = open.filter(i => p.tiles[i] === Buildings.COURT);
      const yard = courts.map(i => [b.x + i % b.w, b.y + Math.floor(i / b.w)])
        .find(([x, y]) => !world.occ.has(y * world.w + x));
      const d=p.doors[0], entry=[b.x+d.inside.x,b.y+d.inside.y];
      return { shape: p.shape, open: open.length, court: p.tiles.includes(Buildings.COURT),
        freeAndOpen: open.every(i => !world.solid[(b.y + Math.floor(i / b.w)) * world.w + b.x + i % b.w] && !p.roof[i]),
        doors: p.doors.map(d=>d.side), yard, courtCells:courts.length,
        connectedYard:!!yard&&!!world.cartography.navigator.route(entry,yard,[]) };
    });
    const capitalBounds = Geography.city(8);
    const capital = world.blds.filter(b => b.x >= capitalBounds[0] && b.y >= capitalBounds[1] &&
      b.x + b.w - 1 <= capitalBounds[2] && b.y + b.h - 1 <= capitalBounds[3]).length;
    const streets = registry.filter(v => v.type === 'civic').map(({ building: b, r }) => {
      const free = ([x, y]) => {
        const i = y * world.w + x;
        return !world.solid[i] && world.t[i] !== 4 && !world.occ.has(i);
      };
      const door = b.plan.doors.find(d => d.side === 'south') || b.plan.doors[0];
      const x = b.x + door.outside.x, y = b.y + door.outside.y;
      const at = [[x, y + 3], [x, y + 2], [x - 1, y + 2], [x + 1, y + 2], [x, y]].find(free);
      return { r, at };
    });
    const named = world.cartography.named, navigator = world.cartography.navigator;
    const clearRoads = [[1, 4], [7, 8]].map(([a, b]) => {
      const path = navigator.route(named.get('town' + a).at, named.get('town' + b).at, [])?.path;
      return !!path && path.every(([x, y]) => !world.solid[y * world.w + x] && world.t[y * world.w + x] !== 4) &&
        path.some(([x, y]) => world.t[y * world.w + x] === 2);
    });
    return { civic, capital, streets, clearRoads, stairs: registry.length, upperRooms:registry.filter(v=>v.floor===1).length, cellars:registry.filter(v=>v.floor===-1).length, distinctStairs: new Set(registry.map(v => v.id)).size,
      dojoGalleries:registry.filter(v=>v.type==='dojo'&&v.floor===1).map(v=>v.r).sort(),
      dungeons: Scene.cartographyCatalogue().filter(d => d.kind === 'stairs').map(d => d.id),
      ferries: Scene.ferries().map(f => f.id) };
  });
  expect(facts.civic[0]).toMatchObject({ shape: 'L', court: false, freeAndOpen: true, doors: ['east','south'] });
  expect(facts.civic[1]).toMatchObject({ court: true, courtCells:16, connectedYard:true, freeAndOpen: true, doors: ['south'] });
  expect(facts.civic[2]).toMatchObject({ court: false, freeAndOpen: true, doors: ['south'] });
  for (const b of facts.civic) expect(b.open).toBeGreaterThan(4);
  expect(facts.capital).toBeGreaterThanOrEqual(60);
  expect(facts.capital).toBeLessThanOrEqual(80);
  expect(facts.clearRoads).toEqual([true, true]);
  expect(facts.stairs).toBe(42);
  expect(facts.upperRooms).toBe(34);
  expect(facts.cellars).toBe(8);
  expect(facts.dojoGalleries).toEqual([1,2,3,4,5,6,7,8]);
  expect(facts.distinctStairs).toBe(facts.stairs);
  expect(facts.dungeons).toEqual(Array.from({ length: 8 }, (_, i) => 'stairs' + (i + 1)));
  expect(facts.ferries).toEqual(['tallyport-brackwater', 'brackwater-haverly', 'four-fords-cinderwick', 'cinderwick-aldermoot']);
  expect(facts.civic[1].yard).toBeTruthy();
  expect(facts.streets).toHaveLength(8);
  const passage=await frame.evaluate(yard=>{
    const {world,movementClear}=Scene.debug(), b=world.blds.find(b=>b.plan?.id==='civic-2');
    const d=b.plan.doors[0],street=[b.x+d.outside.x,b.y+d.outside.y];
    const path=world.cartography.navigator.route(street,yard,[])?.path;
    const inside=[b.x+6,b.y+8],court=[b.x+6,b.y+7];
    const wall=[[b.x+5,b.y+8],[b.x+5,b.y+7]];
    const threshold=path?.findIndex(([x,y])=>x===inside[0]&&y===inside[1])??-1;
    return {street,path,crossing:threshold>=0?path[threshold+1]:null,court,
      adjoiningWall:movementClear(...wall[0],...wall[1])};
  },facts.civic[1].yard);
  expect(passage.crossing).toEqual(passage.court);
  expect(passage.adjoiningWall).toBe(false);
  await stage(frame,passage.street);
  await drive(frame,passage.path.slice(1));
  await screenshot(page,info,'venue-reedworkers-courtyard');
  await drive(frame,passage.path.slice(0,-1).reverse());
  if (info.project.name !== 'phone-webkit') {
    for (const street of facts.streets) {
      await stage(frame, street.at);
      await frame.waitForTimeout(650); // Capture the street once the region fade clears.
      await screenshot(page, info, `venue-regional-civic-${street.r}`);
    }
  }
  expect(errors).toEqual([]);
});

test('venues · the joystick opens a real door, reveals the infirmary and triggers one cue each way', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page);
  const door = await frame.evaluate(() => {
    const { world, movementTile, movementClear } = Scene.debug();
    const clinic = world.blds.find(b => b.r === 2 && b.slot === 'healer');
    const index = clinic.plan.doors.findIndex(d => d.side === 'south'), d = clinic.plan.doors[index];
    const at = p => [clinic.x + p.x, clinic.y + p.y];
    const outside = at(d.outside), threshold = at(d), inside = at(d.inside), far = [outside[0], outside[1] + 1];
    const path = [far, outside, threshold, inside];
    // The street occupancy grid also contains residents the joystick can pass.
    if (path.some(([x,y],i) => world.t[y*world.w+x] === 4 || movementTile(x,y) ||
        !movementClear(...(path[i-1] ?? path[i]),x,y)))
      throw Error('Blocked clinic doorway fixture');
    return { index, id: clinic.plan.id, far, outside, threshold, inside };
  });
  await stage(frame, door.far);
  const readDoor = () => frame.evaluate(({ id, index }) => {
    const b = Scene.debug().world.blds.find(b => b.plan?.id === id);
    return { open: b.doorMotion?.[index].open, amount: b.doorMotion?.[index].amount, inside: !!b.inside, cues: window.__venueDoorCues || 0 };
  }, door);
  const renderedLeaf = () => frame.evaluate(({id,index}) => {
    const {draw,world,zoom}=Scene.debug(),b=world.blds.find(b=>b.plan.id===id);
    const [,,w,h]=ArchitectureArt.at['architecture_'+b.r+'_door'].r;
    const canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const original=g.drawImage;
    const {polygon}=Scene.measuredDoors(id).find(d=>d.index===index);
    const scale=canvas.width/canvas.getBoundingClientRect().width;
    let transform;
    g.drawImage=function(image,...args){
      if(image.width===w&&image.height===h&&args.join(',')==='0,0,1,1'){
        const matrix=this.getTransform();
        if(polygon.slice(0,2).some(([x,y])=>Math.hypot(x-matrix.e/scale,y-matrix.f/scale)<2))
          transform=matrix;
      }
      return original.call(this,image,...args);
    };
    try{draw();}finally{g.drawImage=original;}
    if(!transform)return null;
    const center=polygon.reduce(([x,y],[px,py])=>[x+px/4,y+py/4],[0,0]);
    const [x,y]=center.map(n=>Math.floor(n*scale));
    return {swing:[transform.a,transform.b].map(n=>Math.round(n*10)),
      aperture:[...g.getImageData(x,y,1,1).data],span:Math.abs(polygon[1][0]-polygon[0][0])/zoom};
  }, door);
  await expect.poll(readDoor).toEqual({ open: false, amount: 0, inside: false, cues: 0 });
  const closed = await renderedLeaf();
  expect(closed, 'The closed south door is drawn on the live canvas').toBeTruthy();
  await frame.waitForTimeout(3300); // Let the surface transition and town banner clear before the door captures.
  await frame.evaluate(() => {
    Sound.setFx(true);
    const play = Sound.sfx;
    window.__venueDoorCues = 0;
    Sound.sfx = (...args) => { if (args[0] === 'door') window.__venueDoorCues++; return play(...args); };
  });
  await screenshot(page, info, 'venue-infirmary-closed-door');
  await drive(frame, [door.outside]);
  await expect.poll(readDoor).toEqual({ open: true, amount: 1, inside: false, cues: 1 });
  const opened = await renderedLeaf();
  expect(opened, 'The open south door is drawn on the live canvas').toBeTruthy();
  expect(opened.swing).not.toEqual(closed.swing);
  expect(opened.aperture).not.toEqual(closed.aperture);
  expect(opened.aperture[0]+opened.aperture[1]+opened.aperture[2]).toBeGreaterThan(35);
  await screenshot(page, info, 'venue-infirmary-open-door');
  await drive(frame, [door.threshold, door.inside]);
  await expect.poll(readDoor).toEqual({ open: true, amount: 1, inside: true, cues: 1 });
  await frame.waitForFunction(id => Scene.debug().world.blds.find(b => b.plan?.id === id).fa === 0, door.id);
  await screenshot(page, info, 'venue-infirmary-treatment-room');
  await drive(frame, [door.threshold, door.outside, door.far]);
  await expect.poll(readDoor).toEqual({ open: false, amount: 0, inside: false, cues: 2 });
  expect((await renderedLeaf()).swing).toEqual(closed.swing);
  expect(errors).toEqual([]);
});

test('venues · old gallery saves recover inside the inset dojo and the upper wall stops real input',async({page})=>{
  const frame=await surface(page);
  const floor=await frame.evaluate(()=>{
    const {world}=Scene.debug(),v=world.venues.get('dojo-1'),b=v.building;
    const restored=Scene.restoreVenue({v:1,id:v.id,r:v.r,f:1,x:12,y:3,back:v.street});
    const room=v.room.blds[0],outline=MeasuredFloor.outline(b.measured,v.measuredLevel);
    return {restored,at:Scene.pos(),origin:[b.x,b.y],registered:JSON.stringify(room.foundation.points)===JSON.stringify(outline),
      east:Math.max(...outline.map(p=>p[0])),oldRimSolid:!!v.room.solid[3*v.room.w+12]};
  });
  expect(floor).toMatchObject({restored:true,registered:true,east:11.5,oldRimSolid:true});
  expect(floor.at).toEqual([floor.origin[0]+10,floor.origin[1]+3]);
  const stick=await frame.locator('.movement-joystick').boundingBox(),center=[stick.x+stick.width/2,stick.y+stick.height/2];
  const [sx,sy]=await frame.evaluate(()=>Scene.projectHeading(1,0));
  await page.mouse.move(...center);await page.mouse.down();
  try{
    await page.mouse.move(center[0]+sx*stick.width*.38,center[1]+sy*stick.height*.38);
    await expect.poll(()=>frame.evaluate(()=>Scene.debug().P.fx)).toBeGreaterThan(floor.origin[0]+10.78);
    await frame.waitForTimeout(220);
  }finally{await page.mouse.up();}
  const result=await frame.evaluate(()=>{
    const {P}=Scene.debug(),v=P.venueFloor,b=v.building,shape=v.room.blds[0].measuredCollision;
    const x=P.fx-b.x,y=P.fy-b.y,saved=Scene.venueState();
    const inside=LandmarkFootprints.footInside(shape,x,y);
    Scene.restoreVenue(saved);
    return {x,inside,restored:Scene.venueState()};
  });
  expect(result.inside).toBe(true);
  expect(result.x+.5).toBeLessThanOrEqual(floor.east-.1599);
  expect(result.restored).toMatchObject({id:'dojo-1',f:1,x:10,y:3});
});

test('venues · the rounded dojo flank stops and deflects diagonal input on both sides',async({page},info)=>{
  const frame=await surface(page);
  const b=await frame.evaluate(()=>{
    const b=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo'),d=b.plan.doors[0];
    return {id:b.plan.id,kind:b.slot,unit:[[b.x+d.x,b.y+d.y]]};
  });
  await stage(frame,b.unit[0]);
  const proof=await frame.evaluate(id=>{
    const facade=Scene.debug().world.blds.find(b=>b.plan?.id===id),faces=Scene.measuredDoors(id);
    return faces.map(face=>{
      const edge=facade.foundation.edges.find(e=>e.door&&e.side===face.side);
      const ground=[edge.a,edge.b].map(([x,y])=>Scene.projectGround(facade.x+x,facade.y+y)).sort((a,b)=>a[0]-b[0]);
      const image=face.polygon.slice(2).sort((a,b)=>a[0]-b[0]);
      return {side:face.side,error:Math.max(...ground.map(([x,y],i)=>Math.hypot(x-image[i][0],y-image[i][1])))};
    });
  },b.id);
  expect(proof.map(p=>p.side)).toEqual(['S','E']);
  for(const face of proof)expect(face.error).toBeLessThan(.6);
  // Four cells from the entrance, the drum's front is visibly oblique.
  await walkAgainstFront(frame,b,4);
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(true);
  expect(await frame.evaluate(()=>Scene.debug().labels.some(({e})=>e.kind==='dummy'))).toBe(false);
  await screenshot(page,info,'dojo-flank-exterior');
  await walkAgainstFront(frame,b,3,true);
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(false);
  await screenshot(page,info,'dojo-flank-interior');
});

test('venues · a returning player can walk from a former dojo floor tile to the painted entrance',async({page})=>{
  const frame=await surface(page);
  const route=await frame.evaluate(()=>{
    const {world}=Scene.debug(),b=world.blds.find(b=>b.r===1&&b.townLandmark==='dojo'),d=b.plan.doors[0];
    // A previously open equipment-room floor cell now contains the registered rack.
    const saved=[b.x+11,b.y+1];
    if(!world.solid[saved[1]*world.w+saved[0]])throw Error('Missing rack at the former floor tile');
    Scene.load(saved,1);
    const at=Scene.pos(),entry=[b.x+d.outside.x,b.y+d.outside.y];
    const path=world.cartography.navigator.route(at,entry,[])?.path;
    if(!path||at[0]===saved[0]&&at[1]===saved[1])throw Error('Former dojo position has no route to the door: '+JSON.stringify({saved,at,entry,path}));
    return [...path,[b.x+d.x,b.y+d.y],[b.x+d.inside.x,b.y+d.inside.y]];
  });
  await drive(frame,route);
  expect(await frame.evaluate(()=>Scene.inHall())).toBe(1);
});

test('venues · the second beginner student has an open teaching approach beside the dojo stair',async({page},info)=>{
  const frame=await surface(page);
  await prepareOpeningDojo(frame,false);
  const start=await frame.evaluate(()=>{
    const b=Scene.debug().world.blds.find(o=>o.r===1&&o.townLandmark==='dojo');
    return [b.x+8,b.y+4];
  });
  await stage(frame,start); // Recreate the point reached after the first student's lesson.
  await expect(frame.locator('.npc-nameplate.dojo-call[aria-label="Odalys Brine"]')).toBeVisible();
  await expect(registeredPage(frame,'dialogue.story')).toBeHidden();
  const layout=await frame.evaluate(()=>{
    const {world}=Scene.debug(),b=world.blds.find(o=>o.r===1&&o.townLandmark==='dojo');
    const student=world.ents.find(e=>e.venueId===b.plan.id&&e.kind==='student'&&e.i===1);
    const approach=[student.x,student.y+1],index=approach[1]*world.w+approach[0];
    const clear=LandmarkFootprints.footClear(b.measuredCollision,student.x-b.x,student.y-b.y,approach[0]-b.x,approach[1]-b.y,Movement.radius);
    return {student:[student.x-b.x,student.y-b.y],rack:b.furniture.find(p=>p.label==='Equipment rack').box,
      open:clear&&!world.solid[index]&&!world.occ.has(index),route:world.cartography.navigator.route(Scene.pos(),approach,[])?.path};
  });
  expect(layout.student).toEqual([10,3]);
  expect(layout.rack).toEqual([10,1,2,1]);
  expect(layout.open).toBe(true);
  expect(layout.route?.length).toBeGreaterThan(1);
  const {visit}=require('./first-day-helper');
  await visit(frame,'student',{fixture:false,steps:0},{i:1});
  const services=registeredPage(frame,'services.town');
  await expect(services.or(frame.locator('dialog[data-story-scene]'))).toBeVisible();
  if(await services.isVisible())await services.getByRole('button',{name:'Talk to the student',exact:true}).click();
  await require('./first-day-helper').studentGreeting(frame);
  const specialist=registeredPage(frame,'ledger.lessons.specialist');
  await expect(registeredAction(specialist,'open.ledger.lessons.reader','limit')).toBeVisible();
  await screenshot(page,info,'dojo-second-student-lesson');
});

test('venues · the first dojo uses modular construction and Odalys still teaches', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page);
  await prepareOpeningDojo(frame,false);
  const door=await frame.evaluate(()=>{const b=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo'),d=b.plan.doors[0];return [d.outside,d,d.inside].map(p=>[b.x+p.x,b.y+p.y]);});
  await stage(frame,door[0]);
  // The teacher calls out in the world without interrupting the walk inside.
  await drivePath(frame,door.slice(1),false);
  await expect.poll(() => frame.evaluate(() => Scene.inHall())).toBe(1);
  const welcome=frame.locator('.npc-nameplate.dojo-call[aria-label="Odalys Brine"]');
  await expect(welcome).toBeVisible();
  await expect(welcome.locator('small')).toHaveText('Over here!');
  const anchors=await welcome.evaluate(label=>{
    const {cam,zoom}=Scene.debug(),stage=document.querySelector('#stage').getBoundingClientRect();
    const actor=Scene.find(e=>e.kind==='odalys'&&e.r===1),box=label.getBoundingClientRect();
    const head=(actor.rendered.headY-cam.y)*zoom+stage.top;
    return {dx:Math.abs(box.left+box.width/2-((actor.rendered.headX-cam.x)*zoom+stage.left)),
      dy:Math.abs(box.bottom-head),speechBottom:label.querySelector('small').getBoundingClientRect().bottom-head};
  });
  expect(anchors.dx).toBeLessThanOrEqual(1);
  expect(anchors.dy).toBeLessThanOrEqual(1);
  expect(anchors.speechBottom).toBeLessThan(0);
  expect(await frame.evaluate(()=>Scene.debug().labels.some(label=>label.e.kind==='dummy'))).toBe(false);
  await expect(frame.locator('#tracked-task')).toContainText('Talk with Odalys in Tallyport');
  await frame.waitForTimeout(650);
  await expect(registeredPage(frame,'dialogue.story')).toBeHidden();
  await drive(frame,[door[2]]);
  const hall = await frame.evaluate(() => {
    const { map,world } = Scene.debug(), room = map.blds.find(b => b.townLandmark==='dojo'&&b.r===1);
    return { sameView:map===world, modular: !!room?.modular, floors: room ? room.plan.tiles.filter(t => t === Buildings.FLOOR).length : 0,
      walls: room ? room.foundation.edges.filter(e=>!e.door).length : 0, mats: room ? room.furniture.filter(p => p.p === 'venue_training_mat').length : 0,
      positions: map.ents.filter(e => e.kind === 'odalys' || (e.kind === 'dummy' && e.i === 9)).map(e => [e.kind, e.x-room.x, e.y-room.y]) };
  });
  expect(hall).toMatchObject({ sameView:true, modular: true, mats: 2 });
  expect(hall.floors).toBeGreaterThan(20);
  expect(hall.walls).toBeGreaterThan(10);
  expect(hall.positions).toEqual(expect.arrayContaining([['odalys', 6, 3], ['dummy', 6, 4]]));
  await approach(frame, 'odalys');
  await frame.waitForTimeout(650); // Capture the hall after the scene fade.
  await screenshot(page, info, 'venue-dojo-modular-hall');
  const plate=frame.locator('.npc-nameplate[aria-label="Odalys Brine"]');
  await require('./menu-helpers').useWorldName(plate,info.project.use.hasTouch);
  const conversation=registeredPage(frame,'dialogue.story');
  await expect(conversation.getByRole('heading',{name:'Odalys Brine',exact:true})).toBeVisible();
  const {advanceToPassage,expectSparringOrders,watchOdalysStrike}=require('./first-day-helper');
  await advanceToPassage(frame,'Watch what happens when I cast.');
  await expect(conversation.locator('[data-menu-action="reply"]')).toHaveCount(1);
  await expect(conversation.getByRole('button',{name:'Try the dummy',exact:true})).toHaveCount(0);
  await conversation.getByRole('button',{name:'Watch Odalys',exact:true}).click();
  await watchOdalysStrike(frame);
  await frame.waitForFunction(()=>Scene.find(e=>e.kind==='dummy'&&e.i===9)?.ok==='dj_dummy2');
  await conversation.getByRole('button',{name:'Watch the match',exact:true}).click();
  const spar=frame.locator('#fight.lesson-spar');
  await spar.getByRole('button',{name:'Attack',exact:true}).click();
  await expectSparringOrders(spar);
  await spar.getByRole('button',{name:'Write',exact:true}).click();
  await expect(spar.locator('#sql')).toBeVisible();
  await screenshot(page,info,'venue-dojo-first-sql-editor');
  expect(errors).toEqual([]);
});

test('venues · a physical stair restores its upper room and returns to the same town view', async ({ page }, info) => {
  test.setTimeout(120000);
  const waitForRequests=waitForWorldRequests(page);
  const errors=observeErrors(page),frame=await surface(page);
  const route=await frame.evaluate(()=>{
    const v=Scene.venues().find(v=>v.r===1&&v.type==='healer');
    return {id:v.id,ground:v.street,step:[v.stair.x,v.stair.y],landing:v.landing};
  });
  await stage(frame,route.ground);
  await drive(frame,[route.step]);
  expect(await frame.evaluate(()=>!!Scene.debug().P.venueSteps)).toBe(true);
  await drive(frame,[route.ground]);
  expect(await frame.evaluate(()=>Scene.inInterior())).toBe(false);
  await drive(frame,[route.step,route.landing]);
  const upper=await frame.evaluate(()=>{
    const {map,world,P}=Scene.debug(),v=P.venueFloor,b=v.building,room=v.room,upper=room.blds[0];
    const footprint=plan=>[...plan.tiles].map(t=>t===Buildings.VOID||t===Buildings.COURT?t:Buildings.FLOOR);
    const walk=[[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[P.x+dx,P.y+dy]).find(([x,y])=>{
      const xx=x-b.x,yy=y-b.y,i=yy*room.w+xx;
      return xx>=0&&yy>=0&&xx<room.w&&yy<room.h&&!room.solid[i]&&!room.occ.has(i)
        &&LandmarkFootprints.footClear(upper.measuredCollision,P.x-b.x,P.y-b.y,xx,yy,Movement.radius,true);
    });
    const healer=map.ents.find(e=>e.kind==='healer'&&e.r===1);
    return {sameView:map===world, state:Scene.venueState(),walk,origin:[b.x,b.y],
      dungeon:Scene.inDungeon(), groundBlocked:!Number.isFinite(Scene.debug().interactionDistance(healer)),
      floors:[footprint(upper.plan),footprint(b.plan)],furnishings:upper.furniture.map(f=>f.p)};
  });
  expect(upper).toMatchObject({sameView:true,dungeon:false,groundBlocked:true});
  expect(upper.state).toMatchObject({id:route.id,v:1,r:1,f:1,back:route.ground});
  expect(upper.floors[0]).toEqual(upper.floors[1]);
  expect(upper.furnishings).toEqual(expect.arrayContaining(['f1_bed','venue_medicine']));
  await drive(frame,[upper.walk]);
  await screenshot(page,info,'venue-upstairs-recovery-ward');
  const expected={...upper.state,x:upper.walk[0]-upper.origin[0],y:upper.walk[1]-upper.origin[1]};
  await expect.poll(()=>frame.evaluate(()=>{
    const a=JSON.parse(localStorage.getItem('brasswake.acct.v10')), w=a.worlds[a.world];
    return w.slots[w.cur].interior;
  }),{message:'Walking upstairs autosaves the current floor and position'}).toEqual(expected);
  await openSettings(frame);
  await sessionAction(frame,'saves').click();
  await sessionAction(frame,'backup').click();
  await sessionAction(frame,'copyPage').click();
  const code=await sessionField(frame,'code').inputValue();
  const saved=JSON.parse(Buffer.from(code,'base64').toString('utf8'));
  const household=saved.worlds[saved.world],traveler=household.slots[household.cur];
  expect(traveler.interior).toEqual(expected);
  expect(traveler.pos).toEqual(route.ground);
  await frame.evaluate(({traveler,at})=>{
    __bw.A.slots[1]={...traveler,name:'Ground-floor Visitor',uid:'ground-floor-visitor',pilgrimage:undefined,interior:null,pos:at};
    __bw.save();
  },{traveler,at:route.ground});
  await frame.evaluate(()=>{Scene.debug().draw();Scene.pause();});
  await restoreCharacter(page,{name:'Ground-floor Visitor',uid:'ground-floor-visitor'},waitForRequests);
  expect(await page.evaluate(()=>({inside:Scene.inInterior(),at:Scene.pos()}))).toEqual({inside:false,at:route.ground});
  await returnToCharacters(page);
  const travelerSlot=savedSlot(page,traveler.uid);
  await expect(travelerSlot).toContainText(traveler.name);
  await travelerSlot.click();
  await waitForSavedCharacter(page);
  await expect.poll(()=>page.evaluate(()=>Scene.venueState())).toEqual(expected);
  expect(await position(page)).toEqual(upper.walk);
  await drive(page,[route.landing,route.step,route.ground]);
  expect(await page.evaluate(()=>{
    const at=Scene.pos(), {world,map}=Scene.debug(),i=at[1]*world.w+at[0];
    const a=JSON.parse(localStorage.getItem('brasswake.acct.v10')),w=a.worlds[a.world],slot=w.slots[w.cur];
    return {at,sameView:map===world,safe:!world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4,
      saved:slot.pos,floor:slot.interior??null,liveFloor:Scene.venueState()};
  })).toEqual({at:route.ground,sameView:true,safe:true,saved:route.ground,floor:null,liveFloor:null});
  expect(errors).toEqual([]);
});

test('venues · Wool Bank blocks its drawn wall and admits players through the doorway',async({page},info)=>{
  test.setTimeout(110000);
  if(info.project.name.startsWith('phone'))await page.setViewportSize({width:390,height:720});
  const frame=await surface(page);
  const bank=await frame.evaluate(()=>{
    const {world,movementClear}=Scene.debug(),b=world.blds.find(b=>b.plan.id==='bank-3');
    const doors=b.plan.doors[0], point=p=>[b.x+p.x,b.y+p.y];
    const markers=world.cartography.destinations.filter(p=>p.type==='bank');
    return {id:b.plan.id,unit:[doors.outside,doors,doors.inside].map(point),
      wallClear:movementClear(b.x+3,b.y+5.82,b.x+3,b.y+5.53),
      markers:markers.map(p=>[p.id,p.name]),address:markers.find(p=>p.r===3)?.at};
  });
  expect(bank.wallClear).toBe(false);
  expect(bank.markers).toHaveLength(8);
  expect(bank.markers.every(([,name])=>name.includes('Bank'))).toBe(true);
  expect(bank.markers.find(([id])=>id.startsWith('service:3:bank:'))?.[1]).toBe('Wool Bank');
  expect(bank.address).toEqual(bank.unit[0]);
  await walkAgainstFront(frame,bank);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'wool-bank-wall');
  await stage(frame,bank.unit[0]);
  await drive(frame,bank.unit.slice(1));
  await screenshot(page,info,'wool-bank-doorway');
  await drive(frame,bank.unit.slice(0,2).reverse());
});

test('venues · Odalys teaches from one place inside the dojo',async({page},info)=>{
  test.setTimeout(120000);
  if(info.project.name==='phone-chromium')await page.setViewportSize({width:390,height:720});
  const errors=observeErrors(page);
  const frame=await surface(page);
  const door=await frame.evaluate(()=>{
    const {world}=Scene.debug(), actors=world.ents.filter(e=>e.name==='Odalys Brine');
    const b=world.blds.find(b=>b.plan.id==='dojo-1'),d=b.plan.doors[0];
    return {unit:[d.outside,d,d.inside].map(p=>[b.x+p.x,b.y+p.y]),
      actors:actors.map(e=>({kind:e.kind,venue:e.venueId})),visible:Scene.ents().some(e=>e.name==='Odalys Brine')};
  });
  expect(door).toMatchObject({actors:[{kind:'odalys',venue:'dojo-1'}],visible:false});
  await stage(frame,tallyport(312,930));
  const plate=frame.locator('.npc-nameplate[aria-label="Odalys Brine"]');
  await expect(plate).toHaveCount(0);
  await screenshot(page,info,'odalys-quay-street');
  await prepareOpeningDojo(frame,true);
  await stage(frame,door.unit[0]);
  await drivePath(frame,door.unit.slice(1),false);
  await expect.poll(()=>frame.evaluate(()=>Scene.inHall())).toBe(1);
  await expect(frame.locator('.npc-nameplate.dojo-call')).toHaveCount(0);
  await expect(registeredPage(frame,'dialogue.story')).toBeHidden();
  await approach(frame,'odalys');
  expect(await frame.evaluate(()=>Scene.ents().filter(e=>e.name==='Odalys Brine').map(e=>e.kind))).toEqual(['odalys']);
  await expect(plate).toHaveCount(1);
  await expect(plate).toBeVisible();
  await frame.waitForTimeout(5200);
  await expect(plate).toBeVisible();
  await screenshot(page,info,'odalys-dojo');
  await require('./menu-helpers').useWorldName(plate,info.project.use.hasTouch);
  const {readFirstSql}=require('./first-day-helper');
  const conversation=registeredPage(frame,'dialogue.story');
  await expect(conversation.getByRole('heading',{name:'Odalys Brine',exact:true})).toBeVisible();
  await expect(conversation.locator('.menu-ui-portrait-image')).toBeVisible();
  const encounter=frame.locator('#enc');
  await expect(encounter).toBeHidden();
  await expect(frame.getByRole('button',{name:'Try the dummy'})).toBeVisible();
  await screenshot(page,info,'odalys-resumed-conversation');
  await conversation.getByRole('button',{name:'Try the dummy',exact:true}).click();
  await expect(encounter.getByRole('heading',{name:'Training dummy'})).toBeVisible();
  await expect(encounter).toHaveAttribute('data-dojo-practice-step','dummy-choose');
  const spark = encounter.getByRole('button',{name:'Spark',exact:true});
  await expect(spark).toBeInViewport({ratio:1});
  await spark.click();
  await readFirstSql(frame);
  await expect(encounter).toHaveAttribute('data-dojo-practice-step','turn');
  await expect(encounter.locator('#sql')).toBeInViewport({ratio:1});
  await expect(encounter.getByText('Show every purchase date from orders.',{exact:true})).toBeVisible();
  await encounter.getByRole('button',{name:'Leave'}).click();
  await frame.evaluate(()=>{__bw.S.gd=99;__bw.S.tut=3;});
  await require('./menu-helpers').useWorldName(plate,info.project.use.hasTouch);
  const services=registeredPage(frame,'services.town');
  await expect(services.getByRole('heading',{name:'Odalys Brine',exact:true})).toBeVisible();
  await services.getByRole('button',{name:'Talk to Odalys',exact:true}).click();
  await expect(registeredPage(frame,'dialogue.story').getByRole('heading',{name:'Odalys Brine',exact:true})).toBeVisible();
  await expect(encounter).toBeHidden();
  await conversation.getByRole('button',{name:'Practice SQL',exact:true}).click();
  await expect(encounter).toContainText('Practice with Odalys Brine');
  expect(errors).toEqual([]);
});

const townWalks=[{
  region:1,name:'town 1 has walk-in landmarks and connected floors',landmarks:true,floor:v=>v.type==='bank',
}];
for(let region=2;region<=8;region++)townWalks.push(
  {region,name:'town '+region+' has walk-in landmarks',landmarks:true,floor:()=>false},
  {region,name:'town '+region+' has connected floors',floor:()=>true},
);
townWalks.push(
  {region:1,name:'Tallyport dojo study is reachable from the street and back',floor:v=>v.type==='dojo',dojoRoundTrip:true},
  {region:1,name:'Tallyport service floors connect to their surveyed landings',floor:v=>!['bank','dojo'].includes(v.type)},
);
async function townWalkSurface(page){
  const errors=observeErrors(page), frame=await surface(page,{liveTraffic:true});
  return {errors,frame};
}

const dojoRoundTrip=test.extend({
  townSurface:[async({page},use)=>await use(await townWalkSurface(page)),{timeout:45_000}],
});

for(const walk of townWalks){
  if(walk.dojoRoundTrip){
    dojoRoundTrip('venues · '+walk.name,async({page,townSurface},info)=>{
      // World entry took 29 seconds in the hosted trace. Start the route
      // budget at readiness so it covers input, dialogue and the trip back.
      info.setTimeout(110_000);
      await verifyTownWalk(page,info,walk,townSurface);
    });
  }else{
    test('venues · '+walk.name,async({page},info)=>{
      info.setTimeout(120_000);
      await verifyTownWalk(page,info,walk,await townWalkSurface(page));
    });
  }
}

async function verifyTownWalk(page,info,{region,landmarks,floor,dojoRoundTrip},{errors,frame}){
  const town=await frame.evaluate(r=>{
    const {world}=Scene.debug(),routes=Scene.venues().filter(v=>v.r===r).map(v=>({
      id:v.id,type:v.type,floor:v.floor,ground:v.street,step:[v.stair.x,v.stair.y],landing:v.landing,
      reserved:world.venueGroundLandings.has(v.street[0]+v.street[1]*world.w)
    }));
    const rooms=world.blds.filter(b=>b.r===r&&b.townLandmark).map(b=>{
      const d=b.plan.doors[0], px=b.x+d.outside.x,py=b.y+d.outside.y;
      const named=world.cartography.named,navigator=world.cartography.navigator;
      const access=navigator.route(named.get('town'+r).at,[px,py],[])?.path;
      return {id:b.plan.id,kind:b.slot,name:b.name,unit:[d.outside,d,d.inside].map(p=>[b.x+p.x,b.y+p.y]),access:!!access};
    });
    return {routes,rooms};
  },region);
  // The chart router distinguishes moving traffic from fixed obstacles.
  // Freeze residents for the joystick checks only after measuring street access.
  await freezeTraffic(frame);
  expect(town.rooms.map(b=>b.kind).sort()).toEqual(['bank','casino','dojo']);
  expect(town.routes.map(b=>b.floor).sort()).toEqual(region===1||region===8?[-1,1,1,1,1,1]:[-1,1,1,1,1]);
  expect(town.routes.filter(route=>!route.reserved)).toEqual([]);
  if(region===1)expect(town.routes.map(b=>b.type).sort()).toEqual(['bank','bank','civic','dojo','healer','tavern']);
  for(const b of landmarks?town.rooms:[]){
    expect(b.access,b.name+' approach from town').toBe(true);
    // The raised Counting House blocks an exterior approach before the wall.
    // Measure interior clearance from its .13-tile-thick wall's inner face.
    const wallDepth=region===2 && b.kind==='bank' ? .13 : 0;
    await walkAgainstFront(frame,b,2,false,wallDepth);
    await stage(frame,b.unit[0]);
    await frame.waitForFunction(id=>{
      const building=Scene.debug().world.blds.find(x=>x.plan?.id===id);
      return building.fa===1&&building.doorMotion?.[0]?.amount>=.45;
    },b.id);
    if(region===1){
      const registration=await frame.evaluate(id=>{
        const site=Scene.debug().world.blds.find(o=>o.plan?.id===id);
        return Scene.measuredDoors(id).map(({index,polygon,side,at,outside})=>{
          const d=site.measured.doors[index], mid=d.k+d.span/2, half=(d.span===1?1:2.4)/3;
          const support=k=>side==='S'?Scene.projectGround(site.x+k,site.y+site.h):Scene.projectGround(site.x+site.w,site.y+k);
          const ends=[support(mid-half),support(mid+half)].sort((a,b)=>a[0]-b[0]);
          const [tl,tr,br,bl]=polygon;
          const error=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
          return {side,aligned:error(ends[0],bl)<.05&&error(ends[1],br)<.05,
            upright:Math.abs(tl[0]-bl[0])<.05&&Math.abs(tr[0]-br[0])<.05&&bl[1]>tl[1],
            slope:Math.abs((br[1]-bl[1])/(br[0]-bl[0])),at,outside,door:d};
        });
      },b.id);
      expect(registration.length).toBeGreaterThan(0);
      for(const face of registration){
        expect(face).toMatchObject({aligned:true,upright:true,side:face.door.side,at:face.door.at,outside:face.door.out});
        expect(face.slope).toBeCloseTo(.5,5);
      }
    }
    await drive(frame,b.unit.slice(1));
    expect(await frame.evaluate(kind=>{
      const {map,world,P}=Scene.debug();
      return map===world&&world.venueRoofs.get(P.y*world.w+P.x).slot===kind;
    },b.kind)).toBe(true);
    await frame.waitForFunction(id=>{
      const {world,regionalBuildingCache}=Scene.debug();
      const room=world.blds.find(b=>b.plan?.id===id);
      return room.inside&&room.fa===0&&(room.measured||regionalBuildingCache().floor(room)?.width>0);
    },b.id);
    if(region!==1){
      const proof=await frame.evaluate(landmarkProof,{id:b.id,overlay:!!process.env.BW_LANDMARK_PROOF});
      if(proof.image)await info.attach(b.kind+'-'+region+'-registration',{body:Buffer.from(proof.image,'base64'),contentType:'image/png'});
      expect(proof,b.name+' native origin, doorway patch and rendered floor mask').toMatchObject({width:true,grade:true,aperture:true,mismatched:0});
      expect(proof.native,b.name+' occupied diagonal floor agrees with its parcel').toMatchObject({mismatched:0});
      expect(proof.native.painted).toBeGreaterThan(0);
      expect(proof.sideError,b.name+' side wall returns').toBeLessThanOrEqual(6);
      expect(proof.medianContact,b.name+' structural foundation').toBeLessThan(4);
      expect(proof.nearWorstContact,b.name+' projecting posts, trim and steps').toBeLessThan(12);
    }
    await drive(frame,[b.unit[1],b.unit[0]]);
  }
  for(const v of town.routes.filter(floor)){
    let streetExit;
    if(v.type==='dojo'){
      const room=town.rooms.find(b=>b.id===v.id);
      await stage(frame,room.unit[0]);
      await drive(frame,room.unit.slice(1));
      const path=await frame.evaluate(({id,ground})=>{
        const {world,movementTile,movementClear}=Scene.debug(), {building:b,stair}=world.venues.get(id);
        const local=([x,y])=>[x-b.x,y-b.y];
        // The stair lookup includes the flat apron beside the treads.
        // Follow the actual ground-floor movement rules around the flight.
        const floor=Navigation.create(b.w,b.h,(x,y)=>{
          const wx=b.x+x,wy=b.y+y,i=wy*world.w+wx;
          if(!Buildings.walkable(b.plan,x,y))return false;
          if(b.measured)return !movementTile(wx,wy)&&movementClear(wx,wy,wx,wy);
          return (wx!==stair.x||wy!==stair.y)&&!world.solid[i]&&!world.occ.has(i);
        },(x,y,nx,ny)=>{
          if(!b.measured)return LandmarkFootprints.footClear(b.foundation,x,y,nx,ny,Movement.radius,false);
          // The middle of an edge can cross the stair's near face even
          // when both tile centres are open.
          for(let i=1;i<=10;i++){
            const dx=(nx-x)/10,dy=(ny-y)/10;
            const fx=b.x+x+dx*(i-1),fy=b.y+y+dy*(i-1);
            if(!Movement.clear(fx+dx,fy+dy,movementTile,fx,fy)||!movementClear(fx,fy,fx+dx,fy+dy))return false;
          }
          return true;
        });
        return floor.route(local(Scene.pos()),local(ground))?.path.map(([x,y])=>[b.x+x,b.y+y]);
      },v);
      expect(path).toBeTruthy();
      if(region===1)await driveDojoAisle(frame,path.slice(1),v.step);
      else await drive(frame,path.slice(1));
      expect(await frame.evaluate(()=>Scene.venueState())).toBeNull();
      if(region===1){
        streetExit=[...path.slice(0,-1).reverse(),room.unit[1],room.unit[0]];
        await screenshot(page,info,'dojo-training-hall');
      }
    } else await stage(frame,v.ground);
    if(v.floor<0&&region===1){
      await frame.waitForFunction(id=>Scene.debug().world.venues.get(id).building.fa===0,v.id);
      await screenshot(page,info,'bank-stair-from-above');
    }
    const inbound=dojoRoundTrip?dojoFlight(v.ground,v.landing):[v.step,v.landing];
    expect(inbound).toContainEqual(v.step);
    await drive(frame,inbound);
    expect(await frame.evaluate(()=>Scene.venueState())).toMatchObject({id:v.id,f:v.floor,back:v.ground});
    expect(await frame.evaluate(()=>Scene.debug().map===Scene.debug().world)).toBe(true);
    if(v.floor<0)await screenshot(page,info,'bank-cellar-'+region);
    if(v.type==='dojo'){
      const gallery = await frame.evaluate(() => {
        const { P } = Scene.debug(), { building, room } = P.venueFloor;
        const upper = room.blds[0];
        return {
          stairs: Scene.inHall(), ground: building.plan.roof.join(''), upper: upper.plan.roof.join(''),
          sameFoundation: upper.foundation === building.foundation,
          openWell: room.galleryWell && Array.from({length:room.galleryWell.h},(_,dy)=>
            Array.from({length:room.galleryWell.w},(_,dx)=>room.solid[(room.galleryWell.y+dy)*room.w+room.galleryWell.x+dx])
          ).flat().every(Boolean),
          downstairsProps: room.galleryWell?.props.length,
          scribe: Scene.ents().find(e => e.job === 'Dojo scribe')?.name,
          masterVisible: Scene.ents().some(e => e.kind === 'master'),
        };
      });
      expect(gallery).toMatchObject({stairs:region, sameFoundation:region!==1, openWell:true, scribe:expect.any(String), masterVisible:false});
      expect(gallery.downstairsProps).toBeGreaterThan(0);
      if(region===1){
        expect([...gallery.ground].filter(c=>c==='1')).toHaveLength(87);
        expect([...gallery.upper].filter(c=>c==='1')).toHaveLength(55);
        expect([...gallery.upper].every((c,i)=>c==='0'||gallery.ground[i]==='1')).toBe(true);
      }else expect(gallery.upper).toBe(gallery.ground);
      if(region===1){
        const approach=await frame.evaluate(()=>{
          const {P,movementTile,movementClear}=Scene.debug(),{building:b,room}=P.venueFloor;
          const scribe=room.ents.find(e=>e.dojoStudy), x=scribe.x-b.x, y=scribe.y-b.y;
          const nav=Navigation.create(b.w,b.h,(cx,cy)=>{
            const wx=b.x+cx,wy=b.y+cy,i=cy*b.w+cx;
            return !room.solid[i]&&!room.occ.has(i)&&!movementTile(wx,wy)&&movementClear(wx,wy,wx,wy);
          },(x,y,nx,ny)=>movementClear(b.x+x,b.y+y,b.x+nx,b.y+ny));
          const start=[P.x-b.x,P.y-b.y];
          const ends=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]], paths=[];
          // Prefer a continuous lane around the well over equally short
          // zigzags, which need extra stops to release the thumb at each turn.
          const lanes=[start,...Array.from({length:b.w*b.h},(_,i)=>[i%b.w,Math.floor(i/b.w)])];
          for(const at of lanes){
            const first=nav.route(start,at)?.path;
            if(!first)continue;
            for(const end of ends){
              const last=nav.route(at,end)?.path;
              if(last)paths.push([...first,...last.slice(1)]);
            }
          }
          const cost=path=>path.length+3*path.slice(2).filter(([x,y],i)=>
            x!==path[i][0]&&y!==path[i][1]).length;
          return paths.sort((a,b)=>cost(a)-cost(b))[0]?.slice(1).map(([xx,yy])=>[b.x+xx,b.y+yy]);
        });
        expect(approach).toBeTruthy();
        async function walkGallery(path) {
          const crossing=await frame.evaluateHandle(()=>{
            const origin=Scene.pos(), visited=[origin];
            let next;
            function sample(){
              const tile=Scene.pos(), last=visited.at(-1);
              if(tile[0]!==last[0]||tile[1]!==last[1])visited.push(tile);
            }
            function observe(){
              sample();
              next=requestAnimationFrame(observe);
            }
            observe();
            return {origin,finish:()=>{
              cancelAnimationFrame(next);
              sample();
              return visited;
            }};
          });
          const origin=await crossing.evaluate(walk=>walk.origin);
          let visited;
          try{
            const runs=[];
            let previous=origin;
            for(const tile of path){
              const dx=tile[0]-previous[0], dy=tile[1]-previous[1], run=runs.at(-1);
              if(run?.dx===dx&&run.dy===dy)run.tiles.push(tile);
              else runs.push({dx,dy,tiles:[tile]});
              previous=tile;
            }
            // Keep the feet on their current line, using an ordinary walk
            // for the short moves around each corner.
            for(const run of runs){
              const targets=await frame.evaluate(({dx,dy,tiles})=>{
                const {P}=Scene.debug();
                return tiles.map(([x,y])=>[dx?x:P.fx,dy?y:P.fy]);
              },run);
              await drivePath(frame,targets,run.tiles.length>=3);
            }
            await frame.waitForFunction(()=>!Scene.traveling());
          }finally{
            visited=await crossing.evaluate(walk=>walk.finish());
            await crossing.dispose();
          }
          expect(visited,'Gallery walking tiles').toEqual([origin,...path]);
        }
        await walkGallery(approach);
        const scribe=frame.locator('.npc-nameplate').and(frame.getByRole('button',{name:gallery.scribe,exact:true}));
        await expect(scribe).toBeVisible();
        await scribe.click();
        await expect(scribe).toHaveAttribute('aria-pressed','true');
        await expect(scribe.locator('small')).toHaveText('Dojo scribe');
        await screenshot(page,info,'dojo-study-gallery');
        if(!info.project.use.hasTouch){
          await page.setViewportSize({width:390,height:720});
          await screenshot(page,info,'dojo-study-gallery-narrow');
          await page.setViewportSize({width:1280,height:800});
        }
        await expect(frame.locator('#world-contact')).toContainText(gallery.scribe);
        await frame.locator('#world-contact').click();
        await frame.getByRole('button',{name:'Review lessons'}).click();
        const ledger=registeredPage(frame,'ledger.progress');
        await expect(ledger.getByRole('button',{name:'Lessons',exact:true})).toHaveAttribute('aria-current','true');
        await expect(registeredAction(ledger,'open.ledger.lessons.reader','limit')).toBeVisible();
        await closeRegisteredPage(ledger);
        const saved=await frame.evaluate(()=>Scene.venueState());
        expect(await frame.evaluate(state=>Scene.restoreVenue(state),saved)).toBe(true);
        expect(await frame.evaluate(()=>Scene.venueState())).toEqual(saved);
        await walkGallery([...approach.slice(0,-1).reverse(),v.landing]);
      }
    }
    const outbound=dojoRoundTrip?dojoFlight(v.landing,v.ground):[v.step,v.ground];
    await drive(frame,outbound);
    expect(await frame.evaluate(()=>Scene.venueState())).toBeNull();
    if(streetExit){
      await driveDojoAisle(frame,streetExit,v.step);
      expect(await frame.evaluate(()=>Scene.outdoors())).toBe(true);
    }
  }
  expect(errors).toEqual([]);
}

test('world scenery · shrubs and shallow ponds admit the hero while the Bilge landmark stops the feet',async({page},info)=>{
  const frame=await surface(page);
  const sites=await frame.evaluate(()=>{
    const {world:m}=Scene.debug();
    const clear=(x,y)=>!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
    const openNorth=(x,y)=>clear(x,y-1)&&clear(x,y);
    const shrub=m.o.findIndex((kind,i)=>kind===6&&openNorth(i%m.w,Math.floor(i/m.w)));
    const pond=m.props.find(p=>p.kind==='sc_oasis'&&openNorth(p.x,p.y));
    return {shrub:shrub<0?null:[shrub%m.w,Math.floor(shrub/m.w)],pond:pond&&[pond.x,pond.y]};
  });
  expect(sites.shrub).toBeTruthy();
  expect(sites.pond).toBeTruthy();
  for(const [x,y] of [sites.shrub,sites.pond]){
    await stage(frame,[x,y-1]);
    await drive(frame,[[x,y]]);
  }
  // Walk back to the northern lip, where a depth-sorted pool used to hide the
  // player's legs. Inspect one real frame to verify the water paints first.
  const [x,y]=sites.pond;
  await drivePath(frame,[[x,y-.35]],false);
  await frame.waitForFunction(()=>!Scene.traveling()&&Scene.debug().viewSettled);
  const layers=await frame.evaluate(([x,y])=>{
    const {P,map,spr,draw,heroPaintImage}=Scene.debug(),pond=map.props.find(p=>p.x===x&&p.y===y&&p.kind==='sc_oasis');
    const water=spr(pond.kind,pond.r).c;
    const context=document.querySelector('#stage canvas.game').getContext('2d'),paint=context.drawImage,order=[];
    context.drawImage=function(im,...args){
      if(im===water)order.push('pond');
      if(heroPaintImage()===im)order.push('hero');
      return paint.call(this,im,...args);
    };
    try{draw();}finally{delete context.drawImage;}
    return {order,foot:P.fy};
  },sites.pond);
  expect(layers.foot).toBeLessThan(y);
  expect(layers.order).toContain('pond');
  expect(layers.order).toContain('hero');
  expect(layers.order.indexOf('pond')).toBeLessThan(layers.order.indexOf('hero'));
  await screenshot(page,info,'shallow-oasis-crossing');
  const obstacle=await frame.evaluate(()=>{
    __bw.DP.enter(1);
    const {map:m}=Scene.debug();
    for(const e of m.spawnDefs){
      const actor=m.ents.find(actor=>actor.id===e.id);
      if(actor)actor.agg=actor.wander=0;
    }
    for(const cover of m.layout.cover.filter(c=>c.landmark)){
      if(!m.props.some(p=>p.kind==='diagonal_landmark'&&p.x>=cover.x&&p.x<cover.x+cover.w&&
        p.y>=cover.y&&p.y<cover.y+cover.h))continue;
      const y=cover.y+cover.h-1;
      for(let x=cover.x;x<cover.x+cover.w;x++){
        const index=y*m.w+x,approach=index+m.w;
        if(m.occ.has(index)||m.solid[approach]||m.occ.has(approach))continue;
        return {at:[x,y],solid:!!m.solid[index],opaque:!!m.opaque[index]};
      }
    }
    throw Error('No painted Bilge landmark with an open approach');
  });
  expect(obstacle).toMatchObject({solid:true,opaque:true});
  await stage(frame,[obstacle.at[0],obstacle.at[1]+1]);
  await drivePath(frame,[obstacle.at],false);
  const foot=await frame.evaluate(()=>Scene.debug().P.fy);
  expect(foot).toBeLessThan(obstacle.at[1]+.95);
  expect(foot).toBeGreaterThan(obstacle.at[1]+.5);
  await screenshot(page,info,'bilge-landmark-collision');
});

test('venues · named waters are offshore and the pier opens through water alone',async({page},info)=>{
  const frame=await surface(page);
  const result=await frame.evaluate(()=>{
    const {world}=Scene.debug(),fish=world.ents.filter(e=>e.kind==='fish');
    const unsafe=[];
    for(const e of fish){
      const at=world.cartography.named.get(e.fid)?.at;
      if(!at){unsafe.push([e.fid,'missing chart destination']);continue;}
      const [bx,by]=at,i=by*world.w+bx;
      if(!BoatRoutes.castWater(world,e.x,e.y)||!BoatRoutes.shoreCastClear(world,bx,by,e.x,e.y)||
        bx!==e.castAt[0]||by!==e.castAt[1]||!world.seen[i]||!world.keep[i]||world.occ.get(i)?.kind==='node')
        unsafe.push([e.fid,'invalid casting step',at,world.occ.get(i)?.kind]);
    }
    const pier=fish.find(e=>e.fid==='f1-pier'),at=world.cartography.named.get(pier.fid).at;
    return {count:fish.length,unsafe,at};
  });
  expect(result).toMatchObject({count:73,unsafe:[]});
  await stage(frame,result.at);
  await expect(frame.getByRole('button',{name:'End of the pier',exact:true})).toHaveCount(0);
  expect(await frame.evaluate(()=>Scene.debug().labels.some(({e})=>e.kind==='fish'))).toBe(false);
  const {prepareFishingRod,openPierFishing}=require('./first-day-helper');
  await prepareFishingRod(frame);
  await screenshot(page,info,'pier-without-fishing-markers');
  await openPierFishing(frame);
  const practice=registeredPage(frame,'fishing.practice');
  await expect(practice.getByRole('heading',{name:'SQL practice and salvage',exact:true})).toBeVisible();
  await expect(practice.locator('button[data-menu-action="fishing.practiceCast"]:visible').first()).toBeVisible();
});

test('venues · the north pier fascia follows the deck and descends vertically to the water',async({page},info)=>{
  const frame=await surface(page);
  await stage(frame,tallyport(264,932));
  const evidence=await frame.evaluate(()=>{
    const canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const {draw}=Scene.debug(),original=g.drawImage;
    const [x,y]=Geography.fromTownSurvey(1,264,934);
    const a=Scene.projectGround(x,y),b=Scene.projectGround(x+1,y);
    const sx=canvas.clientWidth/canvas.width,sy=canvas.clientHeight/canvas.height,faces=[];
    const size=WorldArt.at.pier_edge.r.slice(2);
    g.drawImage=function(im,...args){
      if(im.width===size[0]&&im.height===size[1]&&args.length===8&&args[6]===1&&args[7]===1){
        const m=this.getTransform(),p=[m.e*sx,m.f*sy],q=[(m.e+m.a)*sx,(m.f+m.b)*sy];
        if(Math.hypot(p[0]-a[0],p[1]-a[1])<1){
          faces.push({edgeError:Math.hypot(q[0]-b[0],q[1]-b[1]),horizontal:m.c*sx,drop:m.d*sy});
        }
      }
      return original.call(this,im,...args);
    };
    try{draw();}finally{g.drawImage=original;}
    return faces;
  });
  expect(evidence).toHaveLength(1);
  expect(evidence[0].edgeError).toBeLessThan(1);
  expect(Math.abs(evidence[0].horizontal)).toBeLessThan(.01);
  expect(evidence[0].drop).toBeGreaterThan(5);
  await screenshot(page,info,'tallyport-pier-waterline');
});

test('venues · measured vessels have painted decks, upright masts and registered quay landings',async({page})=>{
  const frame=await surface(page);
  const vessels=await frame.evaluate(()=>[...new Set(Scene.debug().world.props.filter(p=>p.berth).map(p=>p.kind))].sort());
  expect(vessels).toEqual(['pi_rowboat','pi_sailboat','ship_cog','ship_ferry','ship_three']);
  for(const [kind,view] of [['ship_three',[270,932]],['ship_cog',[262,951]],['ship_ferry',[284,973]],['pi_sailboat',[274,933]],['pi_rowboat',[250,904]]]){
    let at=tallyport(...view);
    if(kind==='pi_rowboat'){
      at=await frame.evaluate(hint=>{
        const {world}=Scene.debug(), boat=world.props.filter(p=>p.r===1&&p.kind==='pi_rowboat'&&p.berth&&!p.berth.water)
          .sort((a,b)=>Math.hypot(a.x-hint[0],a.y-hint[1])-Math.hypot(b.x-hint[0],b.y-hint[1]))[0];
        if(!boat)throw Error('Tallyport has no beached rowboat');
        const tiles=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[boat.x+dx,boat.y+dy]);
        return tiles.find(([x,y])=>{const i=y*world.w+x;return !world.solid[i]&&!world.occ.has(i)&&world.t[i]!==4;});
      },at);
      expect(at,'walkable ground beside the beached rowboat').toBeTruthy();
    }
    await stage(frame,at);
    const evidence=await frame.evaluate(kind=>{
      const {draw,world,P}=Scene.debug(),o=world.props.filter(v=>v.kind===kind&&v.berth)
        .sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y))[0];
      const {x,y,spec,water,gangway}=o.berth;
      const mast=spec.masts?.[0];
      const probes=[[.28,-.17],[.52,.18],[.79,-.19]].map(([f,b])=>[x+f*spec.length,y+b*spec.beam,spec.deck]);
      if(mast)for(const f of [.25,.53,.79])probes.push([x+mast[0]*spec.length,y,spec.deck+mast[4]*f]);
      const canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d'),original=g.drawImage;
      const sx=canvas.width/canvas.clientWidth,sy=canvas.height/canvas.clientHeight;
      const seen=new Set(),paintedProbes=new Set();
      let matte=0;
      g.drawImage=function(im,...args){
        // Large ships render in depth-sorted slices. A skiff uses its full painted
        // hull afloat and complementary near/far layers on land.
        const sliced=args.length===8&&args[1]===0&&args[3]===im.height&&args[6]<=8;
        const skiff=!mast&&im.width/76===im.height/56;
        if(im instanceof HTMLCanvasElement&&!seen.has(im)&&(mast?sliced:skiff&&(sliced||args.length===4))){
          const [u,v,sw,sh,left,top,width,height]=sliced?args:[0,0,im.width,im.height,...args];
          const scale=sw/width, inverse=this.getTransform().inverse(), layer=im.getContext('2d');
          if(skiff){
            const cx=x+spec.length/2, base=Scene.projectGround(cx,y,water?0:undefined);
            if(!water)base[1]+=.39*(Scene.projectGround(cx,y,1)[1]-Scene.projectGround(cx,y,0)[1]);
            const p=inverse.transformPoint(new DOMPoint(base[0]*sx,base[1]*sy));
            // The skiff proof is registered at (38,31) in its 76×56 paint frame.
            if(Math.abs(u+(p.x-left)*scale-im.width/2)>2 ||
              Math.abs(v+(p.y-top)*sh/height-im.height*31/56)>2)return original.call(this,im,...args);
          }
          seen.add(im);
          // Map the complete registered source from a real on-screen blit. A phone
          // cannot show the whole flagship and mast at this zoom.
          const pixels=mast?probes.map(p=>{
            const [px,py]=Scene.projectGround(...p),screen=inverse.transformPoint(new DOMPoint(px*sx,py*sy));
            return [Math.round(u+(screen.x-left)*scale),Math.round(v+(screen.y-top)*sh/height)];
          }):[[.39,.54],[.50,.54],[.61,.54]].map(([px,py])=>[Math.floor(im.width*px),Math.floor(im.height*py)]);
          const covered=pixels.map(([px,py])=>px>=0&&py>=0&&px<im.width&&py<im.height&&layer.getImageData(px,py,1,1).data[3]>140);
          if(mast?covered.every(Boolean):covered.some(Boolean)){
            covered.forEach((ok,i)=>{if(ok)paintedProbes.add(i);});
            const data=layer.getImageData(0,0,im.width,im.height).data;
            for(let i=0;i<data.length;i+=4)if(data[i+3]>200&&data[i+1]>135&&data[i+1]>data[i+2]*1.45&&data[i+1]>data[i]*1.5)matte++;
          }
        }
        return original.call(this,im,...args);
      };
      try{draw();}finally{g.drawImage=original;}
      const landing=gangway&&[Math.floor(gangway.x),Math.floor(gangway.y)],i=landing&&landing[1]*world.w+landing[0];
      return {painted:paintedProbes.size===probes.length,matte,wet:water,landing,plank:i==null?null:world.surface[i],blocked:i==null?null:!!world.solid[i]};
    },kind);
    expect(evidence,kind).toMatchObject({painted:true,matte:0,wet:kind!=='pi_rowboat'});
    if(kind.startsWith('ship_'))expect(evidence,kind).toMatchObject({plank:2,blocked:false});
    if(kind==='ship_three'){
      const north=await frame.evaluate(()=>TallyportPlan.roads.find(([label])=>label==='North pier'));
      const [,x,y,w,h]=north,[gx,gy]=evidence.landing;
      expect(gx>=x&&gx<x+w&&gy>=y&&gy<y+h,'flagship gangway lands on the public north pier').toBe(true);
    }
    if(kind==='ship_ferry'){
      const expected=await frame.evaluate(()=>TallyportPlan.anchors.find(([label])=>label==='Ferry').slice(1));
      expect(evidence.landing).toEqual(expected);
    }
  }
});

test('venues · public quay reaches Chandlers’ Lane beside the Netmaker', async ({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  await stage(frame,tallyport(297,917));
  const path=[297,298,299,300].map(x=>tallyport(x,918));
  await drive(frame,path);
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(path.at(-1));
  await screenshot(page,info,'tallyport-clear-quay');
  expect(errors).toEqual([]);
});

test('venues · rendered harbor basins are deep while neighboring natural coast is shallow', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await surface(page,{readyForInput:true});
  const facts = await frame.evaluate(() => {
    const { world: m, GCL, gclass } = Scene.debug(), cardinal = [[0, 1], [1, 0], [-1, 0], [0, -1]];
    const scene = r => {
      const berth = Scene.ferries().flatMap(f => [f.from, f.to]).find(b => b.r === r);
      const [bx, by] = berth.at, dock = [], shore = [];
      for (let y = by - 50; y <= by + 50; y++) for (let x = bx - 50; x <= bx + 50; x++) {
        const i = y * m.w + x;
        if (m.t[i] !== 4 || m.freshwater.has(i)) continue;
        const neighbors = cardinal.map(([dx, dy]) => (y + dy) * m.w + x + dx);
        const artifact = neighbors.some(j => m.t[j] === 6 || m.surface[j] === 1 || m.surface[j] === 2);
        let natureClose = false;
        for (let dy = -2; dy <= 2 && !natureClose; dy++) for (let dx = -2; dx <= 2; dx++) {
          const j = (y + dy) * m.w + x + dx;
          if ([0, 1, 5, 9].includes(m.t[j]) && !m.surface[j]) { natureClose = true; break; }
        }
        const color = GCL[gclass(m, m.b[i], m.gk[i])].name;
        if (artifact && !natureClose) dock.push(color);
        if (!artifact && neighbors.some(j => [0, 1, 5, 9].includes(m.t[j]) && !m.surface[j])) shore.push(color);
      }
      const pier = [];
      for (let y = by - 2; y <= by + 2; y++) for (let x = bx - 6; x <= bx; x++) {
        const i = y * m.w + x;
        if (m.t[i] === 6 && !m.solid[i] && !m.occ.has(i)) pier.push([x, y]);
      }
      // Frame the water and its built edge in the narrow phone view.
      const at = pier.sort((a, b) => a[0] - b[0] || Math.abs(a[1] - by) - Math.abs(b[1] - by))[0];
      return { r, at, depth: [...new Set(dock)], shallow: [...new Set(shore)], count: dock.length };
    };
    const [cx,cy]=Scene.towns()[1];
    const riverCrossing=()=>{
      // Select a finished inland span with dry, empty approaches at both ends.
      for(let y=cy-65;y<=cy+25;y++)for(let x=cx-18;x<=cx+55;x++){
        for(const [dx,dy] of [[1,0],[0,1]]){
          const path=[[x,y]], start=y*m.w+x;
          if(m.solid[start]||m.occ.has(start)||![2,3].includes(m.t[start]))continue;
          for(let step=1;step<=10;step++){
            const xx=x+dx*step, yy=y+dy*step, i=yy*m.w+xx;
            if(m.solid[i]||m.occ.has(i))break;
            if(m.t[i]===6){path.push([xx,yy]);continue;}
            if(path.length>1&&[2,3].includes(m.t[i])&&path.slice(1).some(([bx,by])=>
              cardinal.some(([sx,sy])=>m.t[(by+sy)*m.w+bx+sx]===4)))return [...path,[xx,yy]];
            break;
          }
        }
      }
      return [];
    };
    return {crossing:riverCrossing(),basins:[scene(1),scene(8)]
      .map(basin=>({...basin,lighthouse:m.props.some(p=>p.r===basin.r&&p.kind==='land_lighthouse')}))};
  });
  async function captureBasin(basin) {
    expect(basin.lighthouse).toBe(basin.r===8);
    expect(basin.count).toBeGreaterThan(10);
    expect(basin.depth).toEqual(['deep']);
    expect(basin.shallow).toEqual(['shallow']);
    expect(basin.at).toBeTruthy();
    await stage(frame, basin.at);
    await frame.waitForFunction(() => Scene.debug().map.chunks.size > 0);
    await frame.waitForTimeout(650); // Capture the water after the scene fade clears.
    await screenshot(page, info, `venue-deep-harbor-${basin.r}`);
  }
  const [tallyportBasin,aldermootBasin]=facts.basins;
  // Finish both Tallyport views before switching to Aldermoot's regional art.
  await captureBasin(tallyportBasin);
  expect(facts.crossing.length).toBeGreaterThan(2);
  await stage(frame,facts.crossing[0]);
  await drive(frame,facts.crossing.slice(1));
  expect(await frame.evaluate(()=>Scene.pos())).toEqual(facts.crossing.at(-1));
  await screenshot(page,info,'venue-bridge-and-natural-shore');
  await captureBasin(aldermootBasin);
  expect(errors).toEqual([]);
});

test('venues · casino exam areas, a resumed paid round and free Ledger review',async({page},info)=>{
  test.setTimeout(120000);
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Exam scholar',"warrior");
  await sessionAction(page,'begin').click();
  await require('./intro-helper').skipArrival(page,'Exam scholar');
  const examButton=(directory,exam)=>directory.getByRole('button',{name:new RegExp('^MB-'+exam+' Mastery')});
  async function dealer(){
    await page.waitForFunction(()=>!!Scene.find(e=>e.kind==='casino'&&e.station==='poker'&&e.r===1));
    const target=await approach(page,'casino',{station:'poker',r:1});
    const contact=page.locator('#world-contact');
    await expect(contact).toHaveAccessibleName(target.name);
    await contact.click();
    const coach=page.locator('#coach').getByRole('button',{name:'Got it',exact:true});
    if(await coach.isVisible())await coach.click();
    const directory=registeredPage(page,'games.directory');
    for(const exam of ['800','820'])
      await expect(examButton(directory,exam)).toBeVisible();
    return directory;
  }
  const state=()=>page.evaluate(()=>({gold:__bw.S.gold,round:__bw.S.examRound,study:__bw.A.examMastery}));
  const areas=registeredPage(page,'ledger.exams.areas');
  const practice=registeredPage(page,'ledger.exams.practice');
  const feedback=registeredPage(page,'ledger.exams.feedback');
  const chooseExam=async exam=>examButton(await dealer(),exam).click();
  const examArea=id=>registeredAction(areas,'open.ledger.exams.practice',id);
  const answers=practice.locator('.menu-ui-single-select-row');
  const radios=practice.getByRole('radio');
  const answer=index=>radios.and(practice.locator('input[value$=":answer-'+index+'"]'));
  const submit=practice.getByRole('button',{name:'Submit answer'});
  const select=async radio=>{
    const point={x:80,y:18};
    if(info.project.use.hasTouch) await radio.tap({position:point});
    else await radio.click({position:point});
    await expect(radio).toBeChecked();
    await expect(submit).toBeEnabled();
  };
  const play=registeredAction(practice,'ledger.command','play');
  async function verifyReference() {
    const reference='https://learn.microsoft.com/**';
    await page.context().route(reference,route=>route.fulfill({status:200,body:'Microsoft Learn'}));
    try {
      const [popup]=await Promise.all([
        page.waitForEvent('popup'),
        registeredAction(feedback,'ledger.command','reference').click()
      ]);
      await expect(popup).toHaveURL(/^https:\/\/learn\.microsoft\.com\//);
      await popup.close();
    } finally {
      await page.context().unroute(reference);
    }
  }
  const pinQuestion = (exam, focus, id) => page.evaluate(({exam, focus, id}) => {
    const start = ExamMastery.start;
    ExamMastery.start = (bank, study, player, options, random) => {
      if (options.exam !== exam || options.focus !== focus) return start(bank, study, player, options, random);
      ExamMastery.start = start;
      const pool = bank.filter(q => q.exam === exam && q.area === focus && q.difficulty === 'easy' &&
        !study.recent.includes(q.id) && !study.history[q.id]);
      const index = pool.findIndex(q => q.id === id);
      if (index < 0) throw Error('Missing casino exam geometry fixture: ' + id);
      const draws = [.5, (index + .5) / pool.length];
      return start(bank, study, player, options, () => draws.shift() ?? .5);
    };
  }, {exam, focus, id});
  const initialGold=(await state()).gold;
  await chooseExam('800');
  await expect(areas).toContainText('5 of 5 rounds left here today');
  await screenshot(page,info,'exam-area-choice');
  await examArea('800:finance').click();
  await expect(play).toHaveText('Play free round');
  const proseId='800-alternative-posting-1';
  await pinQuestion('800','finance',proseId);
  await play.click();
  await expect(answers).toHaveCount(4);
  const first=await state();
  expect(first.gold).toBe(initialGold);
  expect(first.round.id).toBe(proseId);
  const savedAccount=()=>page.evaluate(()=>localStorage.getItem('brasswake.acct.v10'));
  const savedBeforeChoice=await savedAccount();
  const incorrect=await page.evaluate(()=>{const q=ExamMB800.find(x=>x.id===__bw.S.examRound.id);return (q.correct+1)%4;});
  await expect(submit).toBeDisabled();
  await select(answer(incorrect));
  expect(await state()).toEqual(first);
  expect(await savedAccount()).toBe(savedBeforeChoice);
  await screenshot(page,info,'exam-prose-selected');
  await submit.click();
  const review=id=>registeredAction(practice,'open.ledger.exams.feedback',id);
  await review(first.round.id).click();
  await expect(feedback).toContainText('Review this answer');
  await verifyReference();
  await screenshot(page,info,'exam-answer-feedback');
  await closeRegisteredPage(feedback);
  await chooseExam('820');
  await examArea('820:objects').click();
  await expect(play).toHaveText('Play · 3 gold');
  // Replay the exact long AL identifiers from the failed desktop-to-390 CI case.
  const questionId = '820-triggers-3';
  await pinQuestion('820','objects',questionId);
  await play.click();
  await expect(answers).toHaveCount(4);
  const paid=await state();
  expect(paid.round.id).toBe(questionId);
  expect(paid.gold).toBe(initialGold-3);
  await screenshot(page,info,'exam-developer-question');
  async function checkNarrowAnswers() {
    const geometry=await answers.evaluateAll(items=>items.map(el=>{
      const {left,right,top,bottom,width,height}=el.getBoundingClientRect();
      const label=el.querySelector('.menu-ui-single-select-label');
      const range=document.createRange();
      range.selectNodeContents(label);
      const lines=new Set(Array.from(range.getClientRects(),rect=>rect.top)).size;
      return {label:label.textContent, scrollWidth:el.scrollWidth, clientWidth:el.clientWidth,
        left,right,top,bottom,width,height,lines,viewport:innerWidth};
    }));
    const file=info.outputPath('exam-question-narrow-geometry.json');
    await require('node:fs/promises').writeFile(file,JSON.stringify(geometry,null,2));
    await info.attach('exam-question-narrow-geometry', {contentType:'application/json',path:file});
    expect(await answers.evaluateAll(items=>items.every(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth))).toBe(true);
    const [first]=geometry;
    expect(first.width).toBeGreaterThanOrEqual(first.viewport*.9);
    expect(geometry.map(option=>[option.left,option.width,option.height,option.lines]))
      .toEqual(Array.from({length:4},()=>[first.left,first.width,first.height,1]));
    expect(geometry.slice(1).every((option,index)=>option.top>=geometry[index].bottom)).toBe(true);
  }
  await expect(submit).toBeDisabled();
  if (!info.project.use.hasTouch) {
    await radios.first().focus();
    await page.keyboard.press('Space');
    await expect(radios.first()).toBeChecked();
    await page.keyboard.press('ArrowDown');
    await expect(radios.nth(1)).toBeChecked();
    await expect(radios.nth(1)).toBeFocused();
  } else {
    await select(radios.nth(1));
  }
  expect(await state()).toEqual(paid);
  const viewport=page.viewportSize();
  await page.setViewportSize({width:390,height:720});
  await checkNarrowAnswers();
  await expect(radios.nth(1)).toBeChecked();
  await screenshot(page,info,'exam-question-narrow');
  for (const [width,height] of [[640,320],[720,390],[844,390]]) {
    await page.setViewportSize({width,height});
    const readLandscape=()=>answers.evaluateAll(items=>items.map(el=>{
      const {left,right,height,bottom,top}=el.getBoundingClientRect();
      const content=el.closest('.menu-ui-content');
      const prompt=content.querySelector('.menu-ui-introduction').getBoundingClientRect();
      const scroller=content.getBoundingClientRect();
      return {left,height,top,bottom,promptRight:prompt.right,
        fits:el.scrollWidth<=el.clientWidth+1&&right<=innerWidth,
        visible:top>=scroller.top-1 && bottom<=scroller.bottom+1,
        viewport:[innerWidth,innerHeight]};
    }));
    await expect.poll(async ()=>{
      const landscape=await readLandscape();
      return {
        columnsFit:landscape.every(option=>option.fits&&option.height>=44&&option.left>option.promptRight),
        answerColumns:new Set(landscape.map(option=>option.left)).size,
        viewport:landscape[0]?.viewport,
        enoughVisible:landscape.filter(option=>option.visible).length>=(height===320 ? 3 : 4)
      };
    }).toEqual({columnsFit:true,answerColumns:1,viewport:[width,height],enoughVisible:true});
    await expect(radios.nth(1)).toBeChecked();
    await expect(submit).toBeInViewport();
    await screenshot(page,info,'exam-question-'+width+'x'+height);
  }
  await page.setViewportSize(viewport);
  await closeRegisteredPage(practice);
  await chooseExam('820');
  await examArea('resume-'+paid.round.serial).click();
  await expect(radios.and(practice.locator(':checked'))).toHaveCount(0);
  await expect(submit).toBeDisabled();
  await page.reload();
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await chooseExam('820');
  await examArea('resume-'+paid.round.serial).click();
  expect((await state()).round).toEqual(paid.round);
  const correct=await page.evaluate(()=>ExamMB820.find(x=>x.id===__bw.S.examRound.id).correct);
  await expect(submit).toBeDisabled();
  await select(answer(correct));
  await submit.click();
  await expect(practice.locator('.menu-ui-summary')).toHaveText('Correct');
  const saved=await state();expect(saved.study.points['820-objects']).toBe(5);expect(saved.study.towns[1]).toBe(2);
  expect(saved.gold).toBe(paid.gold+saved.round.result.gold);
  await closeRegisteredPage(practice);
  await page.locator('#nav [data-t=ledger]').click();
  const ledger=registeredPage(page,'ledger.progress');
  await selectRegisteredSection(ledger,'exams','ledger.section');
  await registeredAction(ledger,'open.ledger.exams.areas','800').click();
  await expect(areas.getByText('Missed questions',{exact:true})).toBeVisible();
  const missed=areas.locator('[data-menu-action="open.ledger.exams.feedback"]');
  await expect(missed).toHaveCount(1);
  await registeredAction(areas,'open.ledger.exams.feedback',first.round.id).click();
  await verifyReference();
});

test('venues · Aldermoot poker floor, weekday buy-in and weekend hand resume',async({page},info)=>{
  test.setTimeout(150000);
  const errors=observeErrors(page);
  await page.clock.setFixedTime(new Date(2026,11,4,13));
  // The reload checks the saved poker hand. Silence the fixture before the first visit.
  await page.addInitScript(()=>localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0})));
  await page.goto('/index.html?visual_test=1');
  await sessionAction(page,'new').first().click();
  await chooseCreationAppearance(page,'Open contender',"warrior");
  await sessionAction(page,'begin').click();
  await require('./intro-helper').skipArrival(page,'Open contender');
  const marks=await page.evaluate(()=>{
    window.__bwFast=true;
    __bw.S.gold=25000;
    const {world}=Scene.debug(),v=world.venues.get('casino-8'),b=v.building,d=b.plan.doors[0];
    return {outside:[b.x+d.outside.x,b.y+d.outside.y],street:v.street,landing:v.landing,stair:[v.stair.x,v.stair.y]};
  });
  await stage(page,marks.outside);
  await page.waitForTimeout(850); // Let the town name fade before inspecting the facade.
  await screenshot(page,info,'aldermoot-casino-frontage');
  await stage(page,marks.street);
  await drivePath(page,[marks.stair,marks.landing],false);
  await expect.poll(()=>page.evaluate(()=>Scene.venueState()?.id)).toBe('casino-8');

  async function visit(name) {
    await page.evaluate(name=>{
      const world=Scene.debug().world,v=world.venues.get('casino-8'),m=v.room;
      const e=m.ents.find(e=>e.name===name);
      const at=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[e.x+dx,e.y+dy]).find(([x,y])=>{
        const lx=x-v.building.x,ly=y-v.building.y,idx=ly*m.w+lx;
        return lx>0&&lx<m.w-1&&ly>0&&ly<m.h-1&&!m.solid[idx]&&!m.occ.has(idx);
      });
      const start=Scene.venueState();
      if(!at||!Scene.restoreVenue({...start,x:at[0]-v.building.x,y:at[1]-v.building.y}))throw Error('No approach to '+name);
    },name);
    const contact=page.locator('#world-contact');
    const coach=page.getByRole('dialog').getByRole('button',{name:'Got it',exact:true});
    await expect(page.locator('#world-contact:visible').or(coach).first()).toBeVisible();
    if(await coach.isVisible())await coach.click();
    await expect(contact).toHaveAccessibleName(name);
    await contact.click();
    const route=name==='Capital Open registration'?'games.tournament':'games.poker.rules';
    await expect(registeredPage(page,route)).toBeVisible();
  }

  const reachable=await page.evaluate(()=>{
    const v=Scene.debug().world.venues.get('casino-8'),m=v.room;
    const start=m.entry[1]*m.w+m.entry[0],seen=new Set([start]),q=[start];
    const steps=(x,y)=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].filter(([x,y])=>x>=0&&y>=0&&x<m.w&&y<m.h).map(([x,y])=>y*m.w+x);
    for(const at of q)for(const next of steps(at%m.w,Math.floor(at/m.w))){
      if(!seen.has(next)&&!m.solid[next]&&!m.occ.has(next)){seen.add(next);q.push(next);}
    }
    return m.ents.filter(e=>e.kind==='capitalpoker'&&steps(e.x-v.building.x,e.y-v.building.y).some(i=>seen.has(i))).length;
  });
  expect(reachable).toBe(11);
  const gallery=await page.evaluate(()=>{
    const v=Scene.debug().world.venues.get('casino-8'),m=v.room;
    const {x,y,w,h}=m.galleryWell;
    const blocked=Array.from({length:w*h},(_,i)=>m.solid[(y+Math.floor(i/w))*m.w+x+i%w]).every(Boolean);
    const upstairs=m.blds[0].furniture.filter(f=>f.p==='venue_poker').length;
    const downstairs=v.building.furniture.filter(f=>f.p==='venue_poker'||f.p==='venue_blackjack'||f.p==='venue_wheel').length;
    const chairs=m.blds[0].furniture.filter(f=>f.p==='venue_seat').length;
    const patrons=m.ents.filter(e=>e.venueSeated);
    const occupiedTables=new Set(patrons.map(e=>e.id.split('-')[2])).size;
    const ready=Scene.restoreVenue({...Scene.venueState(),x:13,y:5});
    return {size:[m.w,m.h],opening:[w,h],blocked,upstairs,downstairs,chairs,seated:patrons.length,occupiedTables,ready};
  });
  expect(gallery).toEqual({size:[28,15],opening:[12,4],blocked:true,upstairs:10,downstairs:3,chairs:60,seated:16,occupiedTables:8,ready:true});
  await page.waitForTimeout(750); // Let the transition settle before inspecting both floors.
  await screenshot(page,info,'aldermoot-poker-floor');
  const streetView=await page.evaluate(()=>{
    const {P}=Scene.debug(), {building:b}=P.venueFloor;
    return Scene.restoreVenue({...Scene.venueState(),x:15,y:b.h-2});
  });
  expect(streetView).toBe(true);
  await page.waitForTimeout(750);
  await screenshot(page,info,'aldermoot-gallery-street-view');
  if (info.project.use.hasTouch) {
    const original=page.viewportSize();
    await page.setViewportSize({width:390,height:720});
    await expect(page.locator('#stage canvas.game')).toBeVisible();
    await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
    await screenshot(page,info,'aldermoot-poker-portrait');
    await page.setViewportSize(original);
    await expect(page.locator('#movement-joystick')).toBeInViewport({ratio:1});
  }
  for(const [name,buy,bb] of [['Low stakes',40,2],['Mid stakes',200,10],['High stakes',1000,50],['High roller',4000,200]]){
    await visit(name);
    await expect(page.locator('[data-menu-page="games.poker.rules"] h2')).toHaveText(name);
    const before=await page.evaluate(()=>__bw.S.gold);
    await page.locator('[data-menu-page="games.poker.rules"]').getByRole('button',{name:new RegExp('^'+buy+' gold')}).click();
    const coach=page.locator('#coach').getByRole('button',{name:'Got it',exact:true});
    if(await coach.isVisible())await coach.click();
    await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('Blinds '+bb/2+'/'+bb);
    await expect.poll(()=>page.evaluate(()=>__bw.PK.h.over||__bw.PK.h.to===0)).toBe(true);
    const current=page.locator('[data-menu-page="games.poker"]');
    const turn=current.getByRole('button',{name:/^(Check|Call \d+)$/});
    if(await turn.isVisible())await current.getByRole('button',{name:'Fold',exact:true}).or(turn).first().click();
    await expect.poll(()=>page.evaluate(()=>__bw.PK.h.over||__bw.PK.h.to===0)).toBe(true);
    const stack=await page.evaluate(()=>__bw.PK.h.stack[0]);
    await page.getByRole('button',{name:'Cash out',exact:true}).click();
    expect(await page.evaluate(()=>__bw.S.gold)).toBe(before-buy+stack);
  }
  await page.clock.setFixedTime(new Date(2026,11,6,23,50));
  await visit('Capital Open registration');
  await expect(page.locator('[data-menu-page="games.tournament"]')).toContainText('10 tables · 60 seats');
  const balance=await page.evaluate(()=>__bw.S.gold);
  await page.locator('[data-menu-action="games.capitalEnter"]').click();
  const call=page.locator('[data-menu-page="games.poker"]').getByRole('button',{name:/^(Check|Call \d+)$/});
  await expect(call).toBeVisible();
  await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('60 left · 10 tables · 6 paid');
  await page.locator('[data-menu-action="games.pokerRead"]').click();
  const study=await page.evaluate(()=>Poker.readForm(__bw.PK.room.guard,__bw.PK.h.street));
  await page.locator('[data-menu-page="games.poker"] textarea').fill(study.sql+' LIMIT 1');
  await page.locator('[data-menu-action="games.pokerRun"]').click();
  await expect(page.locator('[data-menu-action="games.pokerRead"]')).toBeDisabled();
  await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('Partly right SQL');
  await screenshot(page,info,'aldermoot-open-table');
  const dealt=await page.evaluate(()=>({cards:__bw.PK.h.hole[0],pot:__bw.PK.h.pot,call:Poker.legal(__bw.PK.h).call}));
  await page.getByRole('button',{name:'Save & leave',exact:true}).click();
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(balance-500);
  await page.clock.setFixedTime(new Date(2026,11,7,10));
  await page.reload();
  await sessionAction(page,'play').first().click();
  await waitForSavedCharacter(page);
  await expect.poll(()=>page.evaluate(()=>Scene.venueState()?.id)).toBe('casino-8');
  await visit('Capital Open registration');
  await expect(page.locator('[data-menu-action="games.capitalEnter"]')).toHaveCount(0);
  await page.locator('[data-menu-action="games.capitalResume"]').click();
  await expect(call).toBeVisible();
  await expect(page.locator('[data-menu-action="games.pokerRead"]')).toBeDisabled();
  await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('Partly right SQL');
  expect(await page.evaluate(()=>({cards:__bw.PK.h.hole[0],pot:__bw.PK.h.pot,call:Poker.legal(__bw.PK.h).call}))).toEqual(dealt);
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(balance-500);
  await page.getByRole('button',{name:'Save & leave',exact:true}).click();
  await visit('Capital Open registration');
  await page.locator('[data-menu-action="games.capitalForfeit"]').click();
  await page.locator('[data-menu-action="games.capitalConfirm"]').click();
  await expect(page.locator('[data-menu-page="games.tournament"]')).toContainText('forfeited');
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(balance-500);
  await page.locator('[data-menu-page="games.tournament"]').getByRole('button',{name:'Close',exact:true}).click();

  // Prepare the final two stacks. Enter through the registration desk and
  // settle the final showdown with the regular table button.
  await page.evaluate(()=>{
    window.__bwFast=true;
    const a=__bw.A,s=__bw.S;
    const record=CapitalPoker.enter(a.capitalPoker,new Date(2026,11,12,13),a.world+':'+s.uid,s.name,s.gold,1);
    record.run.round=112;
    record.run.entrants.forEach(e=>{e.table=0;e.chips=e.id===0?119999:e.id===1?1:0;});
    a.capitalPoker=record;s.gold-=CapitalPoker.fee;__bw.save();
  });
  await visit('Capital Open registration');
  await page.locator('[data-menu-action="games.capitalResume"]').click();
  await expect(call).toBeVisible();
  await call.click();
  await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('Place #1');
  await expect(page.locator('[data-menu-page="games.poker"]')).toContainText('12000 gold');
  await screenshot(page,info,'capital-open-champion');
  expect(await page.evaluate(()=>__bw.S.gold)).toBe(balance-1000+12000);
  await page.getByRole('button',{name:'Return to room',exact:true}).click();
  await visit('Capital Open registration');
  await expect(page.locator('[data-menu-page="games.tournament"]')).toContainText('placed #1 · 12000 gold');
  await expect(page.locator('[data-menu-action="games.capitalResume"]')).toHaveCount(0);
  await page.locator('[data-menu-page="games.tournament"]').getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>{const v=Scene.debug().world.venues.get('casino-8');Scene.restoreVenue({...Scene.venueState(),x:v.landing[0]-v.building.x,y:v.landing[1]-v.building.y});});
  await drivePath(page,[marks.stair,marks.street],false);
  expect(await page.evaluate(()=>Scene.venueState())).toBe(null);
  expect(errors).toEqual([]);
});

test('venues · lit measured doorways and a full-height foreground wall respond to the circular reveal',async({page},info)=>{
  const errors=observeErrors(page),frame=await surface(page);
  const bank=await frame.evaluate(()=>{
    const b=Scene.debug().world.blds.find(b=>b.measured?.id===1),d=b.plan.doors[0];
    return {outside:[b.x+d.outside.x,b.y+d.outside.y],inside:[b.x+3,b.y+b.h-1],behind:[b.x-1,b.y+2]};
  });
  await stage(frame,bank.outside);
  await frame.waitForFunction(()=>{
    const b=Scene.debug().world.blds.find(b=>b.measured?.id===1);
    return b.doorMotion?.[0].amount>.98&&Scene.debug().viewSettled;
  });
  // Compare the separately cached room with the real open and closed leaves.
  const opening=await frame.evaluate(()=>{
    const {world,measuredBuildingCache,draw}=Scene.debug(),facade=world.blds.find(b=>b.measured?.id===1),b=facade.measured,d=b.doors[0];
    const shell=measuredBuildingCache().shells.find(item=>item.id===b.id);
    const c=shell.canvas,preview=shell.previews[0],ctx=preview.canvas.getContext('2d');
    const scale=c.width/((b.w+b.h)*16+14),px=b.h*16+6;
    const py=20+Math.ceil((b.levels.filter(l=>l.name!=='Cellar').reduce((n,l)=>n+l.height+.25,0)+4)*14);
    const live=document.querySelector('#stage canvas.game'),g=live.getContext('2d'),zoom=live.width/live.clientWidth;
    const [a,e,,bottom]=Scene.measuredDoors(facade.plan.id)[0].polygon,probes=[],colors=new Set();let lit=0,n=0;
    for(let u=.13;u<.9;u+=.07)for(let h=.15;h<.92;h+=.075){
      const k=d.k+d.span/2+(u-.5)*d.widthTiles,x=d.side==='S'?k:b.w,y=d.side==='S'?b.h:k;
      const [r,g,blue,alpha]=ctx.getImageData(Math.floor((px+(x-y)*16-preview.x)*scale),
        Math.floor((py+(x+y)*8-h*d.heightMetres*(16*Math.sqrt(1.5)/1.5)-preview.y)*scale),1,1).data;
      n++;if(alpha>240&&r+g+blue>195)lit++;colors.add([r,g,blue].join(','));
      probes.push([u,h,[r,g,blue]]);
    }
    const distance=()=>{
      const data=g.getImageData(0,0,live.width,live.height).data;
      return probes.map(([u,h,rgb])=>{
        const x=Math.floor((a[0]+(e[0]-a[0])*u)*zoom),y=Math.floor((bottom[1]+(e[1]-a[1])*u+(a[1]-bottom[1])*h)*zoom);
        const i=(y*live.width+x)*4;return rgb.reduce((sum,c,k)=>sum+Math.abs(c-data[i+k]),0);
      });
    };
    const open=distance(),motion=facade.doorMotion[0],saved=motion.amount;
    let closed;
    try{motion.amount=0;motion.last=performance.now()+20;draw();closed=distance();}
    finally{motion.amount=saved;motion.last=performance.now();draw();}
    const matches=open.filter((delta,i)=>delta<55&&delta+12<closed[i]).length/n;
    return {diversity:colors.size,lit:lit/n,matches};
  });
  expect(opening.diversity).toBeGreaterThan(20);expect(opening.lit).toBeGreaterThan(.65);
  expect(opening.matches,'open leaf exposes the registered room pixels').toBeGreaterThan(.22);
  await screenshot(page,info,'tallyport-lit-open-door');
  await stage(frame,bank.inside);
  await frame.waitForFunction(()=>Scene.debug().measuredBuildingCache().lastInterior?.id===1&&Scene.debug().viewSettled);
  const compare=async()=>{
    await openSettings(frame);
    const settings=registeredPage(frame,'settings');
    try{
      await expect(settings.getByRole('slider',{name:'Reveal radius',exact:true})).toBeVisible();
      await expect(settings.getByRole('slider',{name:'Obstruction transparency',exact:true})).toBeVisible();
      return await settings.evaluate(root=>{
        const {P,draw}=Scene.debug(),canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
        const originalNow=performance.now.bind(performance),now=originalNow(),random=Math.random;
        const radius=root.querySelector('[data-session-field=radius]');
        const opacity=root.querySelector('[data-session-field=transparency]');
        if(!radius||!opacity)throw Error('Missing real visibility controls');
        const saved=[radius.value,opacity.value];
        const set=(input,v)=>{input.value=v;input.dispatchEvent(new Event('input',{bubbles:true}));};
        Scene.pause();
        try{
          performance.now=()=>now;Math.random=()=>.5;
          const buffer=(r,t)=>{set(radius,r);set(opacity,t);draw();return g.getImageData(0,0,canvas.width,canvas.height).data;};
          buffer(32,0);const solid=buffer(32,0),normal=buffer(32,80),clear=buffer(32,95),wider=buffer(60,80);
          const redrawn=buffer(32,0);
          const [sx,sy]=Scene.projectGround(P.fx+.5,P.fy+.5),{zoom,TS}=Scene.debug(),pixel=TS/16;
          // Use raster units so the measurements also work with Settings open.
          const center=[sx/zoom*pixel,(sy/zoom-.90*16*Math.sqrt(1.5)/1.5)*pixel];
          let core=0,outer=0,widened=0,strength=0,reference=0,repeat=0;
          let left=canvas.width,right=0,top=canvas.height,bottom=0;
          for(let yy=0;yy<canvas.height;yy++)for(let xx=0;xx<canvas.width;xx++){
            const i=(yy*canvas.width+xx)*4,d=Math.hypot(xx+.5-center[0],yy+.5-center[1])/pixel;
            const delta=im=>Math.abs(solid[i]-im[i])+Math.abs(solid[i+1]-im[i+1])+Math.abs(solid[i+2]-im[i+2]);
            const change=delta(normal);
            if(change>6){left=Math.min(left,xx);top=Math.min(top,yy);right=Math.max(right,xx);bottom=Math.max(bottom,yy);}
            if(d<15&&change>6){core++;strength+=change;reference+=delta(clear);}
            if(d>34&&change>4)outer++;
            if(d>34&&delta(redrawn)>4)repeat++;
            if(d>34&&d<58&&delta(wider)>8)widened++;
          }
          return {core,outer,widened,repeat,ratio:strength/reference,center,pixel,changed:[left,top,right,bottom],position:[P.fx,P.fy]};
        }finally{
          performance.now=originalNow;Math.random=random;
          set(radius,saved[0]);set(opacity,saved[1]);
        }
      });
    }finally{
      await closeRegisteredPage(settings);
      await frame.evaluate(()=>Scene.resume());
    }
  };
  const verify=result=>{
    expect(result.repeat,JSON.stringify(result)).toBe(0);
    expect(result.core,JSON.stringify(result)).toBeGreaterThan(35);expect(result.outer,JSON.stringify(result)).toBe(0);
    expect(result.widened).toBeGreaterThan(25);expect(result.ratio).toBeGreaterThan(.76);expect(result.ratio).toBeLessThan(.91);
  };
  verify(await compare());
  await stage(frame,bank.behind);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  verify(await compare());
  await stage(frame,tallyport(318,930));
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  expect((await compare()).core,'a clear sightline across the square').toBe(0);
  const cache=await frame.evaluate(()=>{
    const {bytes,temporaryBytes,budgetBytes}=Scene.debug().measuredBuildingCache();
    return {used:bytes+temporaryBytes,temporaryBytes,budgetBytes};
  });
  expect(cache.temporaryBytes).toBeGreaterThan(0);expect(cache.used).toBeLessThanOrEqual(cache.budgetBytes);
  expect(errors).toEqual([]);
});
