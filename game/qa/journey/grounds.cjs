'use strict';

const assert = require('node:assert/strict');
const {choose} = require('./arrival.cjs');
const {controls, checkpoint, scene} = require('./player.cjs');

// Inspect the live surface, including the actor's legacy-site fallback rules.
// Keep all browser objects here. Only the counts and player-facing gates leave.
function survey() {
  const {world:m,map,movementTile,movementClear} = Scene.debug();
  if (!m || m!==map) throw Error('Expected a loaded outdoor map');
  const cell=(x,y)=>y*m.w+x;
  const same=(a,b)=>a[0]===b[0] && a[1]===b[1];
  const requireAt=(ok,what,at)=>{
    if(!ok) throw Error(what+' at '+at.join(','));
  };
  const dry=(x,y)=>!m.solid[cell(x,y)] && m.t[cell(x,y)]!==4;
  for(const edge of m.regionalBarriers){
    const [a,b]=edge.split(':').map(Number);
    requireAt(m.regionalGradeCells.has(a)&&m.regionalGradeCells.has(b),'Unmarked rail', [a,b]);
  }
  // Only intermediate cells can detour around an obstruction. Check every
  // destination against generated terrain without tying this to live NPCs.
  for(const mode of 'AIJKLM')for(const [x,y] of Scene.debug().crashWaypoints(mode)){
    const i=cell(x,y);
    requireAt(dry(x,y)&&!m.pilgrimageCells?.has(i)&&!m.landmarkCells?.has(i)&&!m.venueRoofs?.has(i),
      'Blocked phone test '+mode,[x,y]);
  }
  const destinations=Scene.cartographyCatalogue();
  const gates=[];
  let routes=0, entrances=0;

  // Refuse cartography's nearby-tile fallback: a route must end at the gate.
  function route(from,to) {
    const result=Scene.cartographyRoute('qa-survey',from,{x:to[0],y:to[1]}, {landOnly:true});
    requireAt(result?.path.length && same(result.path.at(-1),to),'No land route from '+from.join(','),to);
    routes++;
  }
  function walk(from,to) {
    const [x,y]=from, actor={x,y,fx:x,fy:y};
    const dx=to[0]-x,dy=to[1]-y, length=Math.hypot(dx,dy);
    const distance=Movement.advanceOnFoot(actor,dx,dy,length,movementTile,undefined,movementClear);
    requireAt(distance>=length-.001 && actor.x===to[0] && actor.y===to[1],'Blocked approach from '+from.join(','),to);
  }

  // Test both directions against actual continuous collision and the
  // tap-to-walk graph, including every pier head and the launch turn.
  const lake=WorldAtlas.lakefront;
  requireAt(m.lakeBoats?.length>=4,'Missing lake fleet',[1104,1606]);
  for(const line of [...lake.promenades,...lake.piers.map(([,a,y,b])=>[[a,y],[b,y]])]){
    for(let n=1;n<line.length;n++){
      const a=line[n-1],b=line[n];
      for(const [start,end] of [[a,b],[b,a]]){
        walk(start,end);
        const path=Scene.cartographyRoute('qa-shore',start,{x:end[0],y:end[1]},{landOnly:true})?.path;
        requireAt(path?.length&&same(path.at(-1),end),'No pier route',end);
      }
    }
  }
  for(const i of m.lakePromenade)requireAt(m.t[i]===6&&!m.solid[i]&&m.regionalLanes.has(i),
    'Uneven lake walk',[i%m.w,Math.floor(i/m.w)]);

  for(let r=1;r<=8;r++) {
    const center=destinations.find(site=>site.id==='town'+r).at;
    const doors=m.blds.filter(b=>b.r===r && b.enter && b.plan && !b.home &&
      (b.measured || b.townCore || b.regionalDesign || b.cartographer || b.stalls))
      .flatMap(b=>b.plan.doors.map(d=>[b.x+d.outside.x,b.y+d.outside.y]));
    requireAt(doors.length>0,'Missing doorways for region '+r,center);
    for(const door of doors) requireAt(dry(...door),'Impassable exterior doorway',door);
    entrances+=doors.length;
    for (const mode of ['official','practice']) {
      const pitch=Scene.pilgrimageGround(r,mode);
      requireAt(pitch && pitch.region===r && pitch.mode===mode,'Missing '+mode+' ground for region '+r,center);
      const board=m.ents.find(e=>e.kind==='pilgrimageBoard' && e.r===r && e.pilgrimageMode===mode);
      requireAt(board && same([board.x,board.y],pitch.board) &&
        Math.hypot(board.x-pitch.gate[0],board.y-pitch.gate[1])<=2.2,'Unreachable '+mode+' board',pitch.gate);
      route(center,pitch.gate);
      route(pitch.gate,center);
      if(mode==='practice')continue;

      // No prior homes on this save. Require each approved full stadium.
      const plan=PilgrimageCompetitionGrounds.surveyed(r);
      requireAt(pitch.parcel && same(pitch.approach,plan.approach) && same(pitch.gate,plan.gate) &&
        pitch.width===plan.width && pitch.depth===plan.depth,'Wrong stadium placement',pitch.gate);
      for(const point of [pitch.approach,pitch.gate,pitch.board,pitch.watchView,...pitch.starts])
        requireAt(dry(...point),'Blocked stadium position',point);
      for(const point of pitch.covers)requireAt(movementTile(...point),'Walkable cover',point);
      walk(pitch.approach,pitch.entrance);
      walk(pitch.entrance,pitch.approach);
      gates.push(pitch.gate);
    }
  }

  const spans=m.surveyRoadCrossings;
  const decks=spans.filter(s=>s.type==='plank');
  for(const span of spans) {
    const ledger=m.worldRouteLedger.get(span.route);
    requireAt(ledger && WorldRoutes.traverses(ledger.path,span.walk),'Road bypasses '+span.id,span.walk[0]);
    if(span.type!=='plank')continue;
    const {west,east,north}=span.plank;
    for(const y of [north,north+1]) {
      requireAt(dry(west,y) && dry(east,y) && span.wet.some(p=>p[1]===y),'Disconnected plank banks',[west,y]);
    }
    for(const p of span.wet) {
      const i=cell(...p);
      requireAt(m.bridgeWater.has(i) && m.t[i]===6 && !m.solid[i],'Missing raised deck',p);
    }
    // Same production validator must reject a blocked walking surface.
    const blocked=span.wet.find(p=>p[1]===north+1);
    const fault=WorldRoutes.audit(span.walk,(x,y)=>!same([x,y],blocked),()=>true);
    requireAt(fault?.reason==='blocked footing' && same(span.walk[fault.segment],blocked),
      'Blocked plank accepted',blocked);
  }

  // Inspect actual ground. A valid ledger alone did not catch a second
  // road round the lake or a surviving parallel ferry approach.
  const tread=([x,y])=>[2,3,6].includes(m.t[cell(x,y)]);
  for(const p of [[920,1326],[934,1428],[948,1432],[1406,1976],[1407,1976],[1652,2442],[1653,2442]])
    requireAt(!tread(p)&&dry(...p),'Duplicate road or blocked former cut',p);
  for(const p of [[912,1398],[1396,1976],[1406,2046],[1653,2576]])
    requireAt(tread(p)&&dry(...p),'Lost through road, launch or dungeon tie',p);
  for(const p of [[948,1456],[1132,1776],[1132,1788],[1652,2428],[1565,2381]]){
    const sample=WaterLocomotion.sample(m,...p,{});
    requireAt(m.t[cell(...p)]===4&&sample.underlyingWater&&!sample.deck,'Orphaned planks',p);
  }
  for(const [x,y] of [[948,1456],[367,1584],[491,1254]]){
    const i=cell(x,y),at=Scene.dryRecoveryBank([x,y],m.reg[i]);
    requireAt(m.retiredRoadbeds.has(i)&&m.t[i]===4&&at&&dry(...at)&&
      Math.max(Math.abs(x-at[0]),Math.abs(y-at[1]))<=12,'Lost local recovery bank',[x,y]);
  }
  for(const e of m.ents)if(e.kind==='folk'&&e.sub==='On the road')
    requireAt(tread([e.x,e.y]),'Road traveler off the final route',[e.x,e.y]);
  for(let x=1521;x<=1524;x++)requireAt(tread([x,1235]),'Missing harbour stair turn',[x,1235]);
  for(const [a,b] of [[[1524,1235],[1521,1235]],[[1521,1235],[1521,1236]],[[1521,1236],[1556,1236]]]){
    walk(a,b);
    walk(b,a);
  }
  const weir=m.camps.find(c=>c.id==='H1').bypasses[1];
  requireAt(weir.some(p=>same(p,[961,1951])),'Missed Lower Split Weir stair',weir[0]);
  for(let j=1;j<weir.length;j++){
    walk(weir[j-1],weir[j]);
    walk(weir[j],weir[j-1]);
  }
  for(const id of [5,14]){
    const {path}=m.worldRouteLedger.get(id);
    requireAt(new Set(path.map(p=>cell(...p))).size===path.length,'Backtracking at Market',path[0]);
  }

  // Walk every lane from bank to bank. Swimming would also let an actor
  // cross open water, so verify the surface under each step separately.
  const trestles=new Set(m.trestles.values());
  let lanes=0,boards=0;
  for(const span of trestles) {
    const {alongX,start,end,across,width}=span;
    for(let n=0;n<width;n++) {
      const point=u=>alongX?[u,across+n]:[across+n,u];
      const a=point(start-1),b=point(end+1);
      for(let u=start-1;u<=end+1;u++) {
        const p=point(u),i=cell(...p),surface=WaterLocomotion.sample(m,...p,{});
        requireAt(dry(...p) && m.regionalLanes.get(i)?.trestle &&
          WaterLocomotion.mode(surface,false)==='walk','Broken boardwalk or landing',p);
        if(u===start-1 || u===end+1) {
          const plank=m.trestleEnds.has(i);
          requireAt(!m.trestles.has(i) && !m.regionalGrade.get(i) &&
            (plank?surface.deck && surface.underlyingWater:!surface.underlyingWater),'Missing level landing',p);
          continue;
        }
        requireAt(m.trestles.get(i)===span && m.t[i]===6 && m.regionalDecks.has(i) &&
          m.regionalWet.has(i) && m.regionalWaterUnder.has(i) && !m.bridgeWater.has(i) &&
          surface.deck && surface.underlyingWater,'Missing water beneath boardwalk',p);
        boards++;
      }
      walk(a,b);
      walk(b,a);
      lanes++;
    }
  }
  if(boards!==m.trestles.size)throw Error('Unsurveyed boardwalk cells');
  for(const [name,p,alongX,width] of [
    ['Tallyport',[1130,2032],true,1],['Brackwater',[1652,2303],false,2],['Kell',[1512,1298],false,2]
  ]) {
    const span=m.trestles.get(cell(...p));
    requireAt(span?.alongX===alongX && span.width===width,'Missing '+name+' crossing',p);
  }
  function bank(points,former) {
    const water=WaterLocomotion.sample(m,...former,{});
    requireAt(m.t[cell(...former)]===4 && water.underlyingWater && !water.deck,'Old causeway remains',former);
    PilgrimageTownPlan.walk(points,(x,y)=>{
      const i=cell(x,y);
      requireAt(dry(x,y) && (m.t[i]===2 || m.trestles.has(i)),'Missing bank route',[x,y]);
    });
    for(let j=1;j<points.length;j++) {
      walk(points[j-1],points[j]);
      walk(points[j],points[j-1]);
    }
  }
  bank([[1097,2028],[1097,2029],[1100,2029],[1100,2030],[1108,2030],[1108,2031],[1116,2031],
    [1116,2032],[1139,2032],[1139,2031],[1140,2031],[1140,2030],[1141,2030],[1141,2028]],[1130,2028]);
  bank([[1236,1650],[1236,1643],[1237,1643],[1237,1640],[1243,1640],[1243,1639],[1278,1639]],[1255,1645]);
  bank([[1600,540],[1600,538],[1603,538],[1603,548]],[1601,540]);
  bank([[958,1674],[958,1666],[954,1666]],[956,1674]);
  bank([[1221,586],[1221,608]],[1220,596]);
  bank([[1089,1722],[1089,1736]],[1088,1732]);
  bank([[1095,894],[1095,895],[1097,895],[1097,896],[1099,896],[1099,897],[1112,897],
    [1112,896],[1114,896],[1114,895],[1115,895],[1115,894]],[1104,894]);
  bank([[1630,1229],[1657,1229]],[1640,1236]);

  const rocks=m.rockAudit;
  for(const {id,path} of m.worldRouteLedger.values()) {
    for(let j=1;j<path.length;j++) {
      const [x,y]=path[j-1],[u,v]=path[j];
      if(x===u || y===v)continue;
      for(const corner of [[x,v],[u,y]])
        requireAt(!m.solid[cell(...corner)],'Blocked diagonal on route '+id,corner);
    }
  }
  const joined=new Set();
  let slopes=0;
  for(const {art,added} of rocks.ridges) {
    if(!added.length)continue;
    // Check all new collision cells, but construct a render shape only
    // once per region to avoid warming the whole world's drawing cache.
    for(const i of added) {
      const p=[i%m.w,Math.floor(i/m.w)];
      requireAt(m.solid[i] && movementTile(...p),'Passable back slope',p);
      requireAt(!m.keep[i] && !m.townPublic[i] && !m.occ.has(i) && !m.rockTravelLandings.has(i) &&
        !m.regionalLanes.has(i) && !m.regionalGradeCells.has(i) && ![2,3,4,6,7,8].includes(m.t[i]),
        'Back slope overlaps reserved travel',p);
      slopes++;
    }
    if(joined.has(art.r))continue;
    const shape=rocks.footing(art);
    requireAt(art.joinedRidge && shape?.reliefRegion===art.r && added.every(i=>shape.reliefCells.includes(i)),
      'Back slope missing from regional relief',[art.x,art.y]);
    joined.add(art.r);
  }
  const regions=new Set();
  for(const {art,cells} of rocks.placements) {
    if(!cells.length)continue;
    const r=m.reg[cells[0]];
    if(regions.has(r) || r<1 || r>8)continue;
    const shape=rocks.footing(art);
    if(shape?.reliefRegion && shape.reliefCells.length)regions.add(shape.reliefRegion);
    if(regions.size===8)break;
  }
  const saddle=m.saddle.path.map(([x,y])=>[x,y]);
  const badStep=WorldRoutes.audit(saddle,dry,movementClear);
  if(badStep)throw Error('Saddle '+badStep.reason+' at '+saddle[badStep.segment]);
  return {gates,routes,entrances,crossings:spans.length,decks:decks.length,failures:m.surveyCrossingFailures,
    trestles:trestles.size,lanes,boards,slopes,joined:[...joined].sort(),
    saddle:saddle.length,regions:[...regions].sort(),surfaces:rocks.surfaces,
    gaps:rocks.collisionGaps,roadHits:rocks.obstructions,bridgeHits:rocks.bridges};
}

function saved() {
  const account=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
  const w=account.worlds[account.world], s=w.slots[w.cur];
  if (!PilgrimageState.compatible(account) || !s.uid || s.uid!==window.__bw.S.uid || w.main!==w.cur)
    throw Error('Invalid save owner at stadium');
  return {world:account.world,slot:w.cur,uid:s.uid,gold:s.gold,competition:s.pilgrimage.competition};
}

// Restore a synthetic player at the guard, then compare the same instant
// with maximum and zero visibility assistance. Sample the projected rail
// around the boots with no moving overlays or intervening animation frame.
function atLanding(y) {
  const venue=Scene.venues().find(v=>v.r===1&&v.type==='dojo');
  if(!Scene.restoreVenue({v:1,id:venue.id,r:venue.r,f:venue.floor,x:1,y})||
    Scene.venueState().x!==1||Scene.venueState().y!==y)throw Error('Missing stair landing');
  const {P,movementClear}=Scene.debug();
  return movementClear(P.fx,P.fy,P.fx+1,P.fy);
}

function railIsStable() {
  const {P,draw,zoom}=Scene.debug();
  const canvas=document.querySelector('#stage canvas.game');
  const ratio=canvas.width/canvas.getBoundingClientRect().width, size=Math.ceil(zoom*ratio*8);
  const host=__bw.HOST, original=host.visibilitySettings;
  function sample(transparency) {
    host.visibilitySettings=()=>({radius:64,transparency});
    draw();
    const [x,y]=Scene.projectGround(P.fx+.5,P.fy+.5);
    return canvas.getContext('2d').getImageData(Math.round(x*ratio)-size,
      Math.round(y*ratio)-size,2*size,2*size).data;
  }
  try {
    const solid=sample(0), assisted=sample(1);
    // Opaque scene pixels with real texture keep this witness sensitive
    // to blank or covered frames at the moment of the comparison.
    return new Set(new Uint32Array(solid.buffer)).size>32 && solid.every((v,i)=>v===assisted[i]);
  } finally { host.visibilitySettings=original;draw(); }
}

async function arrive(ctx) {
  const {page,log}=ctx;
  const {button,use,see}=controls(ctx);
  const url=new URL(ctx.url);
  assert.equal(url.hostname,'localhost');
  url.searchParams.set('rock_audit','1');
  await choose({...ctx,url:url.href});
  await use(button('Begin'));
  await use(button('Continue after the rescue'));
  await use('[data-a=boatname]');
  await use('[data-a=boathome]');
  await use(button('Skip the crossing'));
  await use(button('Skip and go ashore'));
  await page.locator('#artload[hidden] ~ #app:not([inert]) #minimap').waitFor({timeout:60000});
  await see('#stage .world-location',/Tallyport/);
}

async function run(ctx) {
  await arrive(ctx);
  const {page,log}=ctx;
  const {use,see}=controls(ctx);
  const layout=await page.evaluate(()=>{
    const rect=sel=>document.querySelector(sel).getBoundingClientRect();
    const map=rect('#minimap'),task=rect('#tracked-task'),name=rect('.world-location');
    return {aligned:Math.abs(map.top-task.top)<1&&task.left>map.right,
      below:name.top>map.bottom&&Math.abs((map.left+map.right-name.left-name.right)/2)<1};
  });
  assert.deepEqual(layout,{aligned:true,below:true});
  const before=await page.evaluate(saved);
  const result=await page.evaluate(survey);
  log('Generated surface '+JSON.stringify(result));
  assert.equal(result.routes,32);
  assert.equal(result.gates.length,8);
  assert.deepEqual(result.failures,[]);
  assert.equal(result.crossings,12);
  assert.equal(result.decks,4);
  assert.deepEqual(result.regions,[1,2,3,4,5,6,7,8]);
  assert.deepEqual(result.joined,result.regions);
  assert.ok(result.surfaces>0);
  assert.equal(result.saddle,49);
  assert.deepEqual([result.gaps,result.roadHits,result.bridgeHits],[0,0,0]);

  // Stage at the foot. From there use a real tap on a tread in each direction.
  await page.evaluate(()=>Scene.hop(...Scene.debug().world.venues.get('civic-1').street));
  for(const upper of [true,false]){
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    const [x,y]=await page.evaluate(()=>{
      const {P,world,draw,householdHeight}=Scene.debug(),v=world.venues.get('civic-1');
      draw();
      const rect=document.querySelector('#stage canvas.game').getBoundingClientRect();
      const point=Scene.projectGround(v.stair.x+.61,v.stair.y+.5,householdHeight()+(P.venueFloor?-1:1)*1.45);
      return [rect.x+point[0],rect.y+point[1]];
    });
    if(ctx.profile.startsWith('phone'))await page.touchscreen.tap(x,y);
    else await page.mouse.click(x,y);
    await page.waitForFunction(up=>{
      const {P}=Scene.debug();
      return !P.path.length&&!P.venueSteps&&(up?P.venueFloor?.id==='civic-1':!P.venueFloor);
    },upper);
    if(upper)await checkpoint(ctx,'exchange-upper');
  }

  assert.equal(await page.evaluate(atLanding,2),false,'Guard stops movement');
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  assert.ok(await page.evaluate(railIsStable),'Low rail must remain visible');
  await checkpoint(ctx,'dojo-stair-guard');
  assert.equal(await page.evaluate(atLanding,3),true,'The opening beside the rail must stay clear');

  // Position only. The player must use the physical board, and this visitor
  // has not earned official entry or any marks by being on the grounds.
  await page.evaluate(gate=>Scene.hop(...gate),result.gates[7]);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await page.locator('#world-contact[aria-label="Grand Tournament"]').waitFor();
  await checkpoint(ctx,'aldermoot-stadium');
  await page.evaluate(gate=>Scene.hop(...gate),result.gates[0]);
  await page.waitForFunction(()=>Scene.debug().viewSettled);
  await scene(page);
  const board=page.locator('#world-contact[aria-label="Tournament"]');
  await board.waitFor();
  await checkpoint(ctx,'tallyport-stadium');
  await use(board);
  const menu=await see('[data-menu-page="dojo.tournament"]',/0 of 7 marks/);
  assert.match(await menu.innerText(),/first lesson/i);
  await menu.locator('[data-menu-action="dojo.exhibition"]').waitFor();
  assert.equal(await menu.locator('[data-menu-action="dojo.enter"]').count(),0);
  await checkpoint(ctx,'first-meeting-board');
  assert.deepEqual(await page.evaluate(saved),before);
}

function auditLandmarks(){
  const m=Scene.debug().world, atlas=Scene.cartographyCatalogue(), checked=[];
  function requireAt(ok,what,id){if(!ok)throw Error(what+' at '+id);}
  requireAt(m.ruralLandmarks.size===24,'Incomplete landmark roster','surface');
  requireAt(!m.ents.some(e=>e.kind==='page'||(e.kind==='poi'&&e.ok==='pi_sign')),'Retired post remains','surface');
  requireAt(m.pilgrimageSites.has('pw-site-hinge'),'Missing shrine rear','Cinderwick');
  for(const [id,b] of m.ruralLandmarks){
    const v=m.venues.get(id),site=atlas.find(e=>e.id===id);
    requireAt(site?.at.join()===b.approach.join(),'Guide lost door',id);
    Scene.hop(...b.approach);
    const {movementTile,movementClear}=Scene.debug();
    const walk=(from,to)=>{
      const [x,y]=from,actor={x,y,fx:x,fy:y}, dx=to[0]-x,dy=to[1]-y, len=Math.hypot(dx,dy);
      return Movement.advanceOnFoot(actor,dx,dy,len,movementTile,undefined,movementClear)>=len-.001;
    };
    const [x,y]=b.approach,step=[x,y-2],mid=[b.x+2,y-2];
    requireAt(walk(b.approach,step)&&walk(step,b.approach),'Impassable door',id);
    if(x!==mid[0])requireAt(walk(step,mid),'No turn',id);
    requireAt(!walk([b.x+1,y],[b.x+1,y-2])||b.approach[0]===b.x+1,'Open wall',id);
    if(v){
      const side=[b.x+2,v.street[1]];
      requireAt((mid[1]===side[1]||walk(mid,side))&&walk(side,v.street),'No stair',id);
      const save={v:1,id,r:b.r,f:v.floor,x:2,y:1,back:v.street.slice()};
      requireAt(!Scene.restoreVenue({...save,f:-v.floor}),'Wrong level accepted',id);
      requireAt(Scene.restoreVenue(save)&&Scene.venueState()?.id===id,'Lost room',id);
      const turn=[b.x+2,v.landing[1]];
      requireAt(walk(v.landing,turn)&&(turn[1]===b.y+1||walk(turn,[b.x+2,b.y+1])),'No path to fixture',id);
    }else Scene.hop(b.x+2,b.y+1);
    const e=Scene.ents().find(e=>e.pid===id);
    requireAt(e&&Scene.ruralReach(e),'Missing fixture contact',id);
    Scene.hop(...b.approach);
    requireAt(!Scene.ruralReach(e),'Exterior contact',id);
    checked.push(id);
  }
  return checked.length;
}

async function landmarks(ctx) {
  await arrive(ctx);
  const {page,profile}=ctx,{button,use,see}=controls(ctx);
  assert.equal(await page.evaluate(auditLandmarks),24);
  // Retiring a source must preserve already collected pages in this slot.
  const directory=page.locator('[data-menu-page="journal.tasks"]:visible');
  const entries=directory.locator('[data-menu-row^="ilva-page-"]');
  async function findings(){
    await use(button('Quests'));
    await directory.waitFor();
    const tab=directory.locator('[data-menu-section="story"]');
    if(await tab.isVisible())await use(tab);
    else await directory.locator('select.menu-ui-picker').selectOption('story');
    await directory.locator('.journal-tracing image').waitFor({state:'attached'});
  }
  await findings();
  assert.equal(await entries.count(),0);
  await use(directory.getByRole('button',{name:'Close',exact:true}));
  await directory.waitFor({state:'hidden'});
  await page.evaluate(()=>{__bw.S.jr={6:1,2:1};});
  await findings();
  assert.deepEqual(await entries.allTextContents(),['Page 2 · Brackwater','Page 6 · Kell']);
  await use(entries.first().locator('[data-menu-action="journal.inspect"]'));
  await see('[data-menu-page="journal.detail"]',/Pell held the boat steady/);
  await use(button('Close'));
  await page.locator('[data-menu-page="journal.detail"]').waitFor({state:'hidden'});
  for(const pk of ['tower','ruin','shrine']){
    const id='p1-'+pk;
    const zoom=await page.evaluate(id=>{
      const {world:m}=Scene.debug(),b=m.ruralLandmarks.get(id),v=m.venues.get(id);
      Scene.hop(...(v?v.street:[b.x+2,b.y+1]));
      const s=__bw.S;
      s.hp=10;
      s.er.a.find={id:'find',type:'find',at:id,x:'the compass',from:'Its owner'};
      return Scene.debug().zoom;
    },id);
    if(pk!=='shrine'){
      await page.waitForFunction(()=>Scene.debug().viewSettled);
      const [x,y]=await page.evaluate(id=>{
        const {draw,world,householdHeight}=Scene.debug(),v=world.venues.get(id);
        draw();
        const rect=document.querySelector('#stage canvas.game').getBoundingClientRect();
        const at=Scene.projectGround(v.stair.x+.61,v.stair.y+.5,householdHeight()+1.45*v.floor);
        return [rect.x+at[0],rect.y+at[1]];
      },id);
      if(profile.startsWith('phone'))await page.touchscreen.tap(x,y);
      else await page.mouse.click(x,y);
      await page.waitForFunction(id=>Scene.debug().P.venueFloor?.id===id&&!Scene.debug().P.venueSteps,id);
      if(pk==='tower')assert.ok(await page.evaluate(()=>Scene.debug().zoom)<zoom);
      await page.evaluate(id=>{
        const {P,world}=Scene.debug(),b=world.ruralLandmarks.get(id);
        P.path=(b.slot==='ruin'?[[2,3],[2,2],[2,1]]:[[2,1]]).map(([x,y])=>[b.x+x,b.y+y]);
      },id);
      await page.waitForFunction(()=>!Scene.debug().P.path.length);
    }
    await page.waitForFunction(()=>Scene.debug().viewSettled);
    const action={tower:'Survey',ruin:'Open chest',shrine:'Rest'}[pk];
    const contact=page.locator('#world-contact:not([hidden])');
    await contact.waitFor();
    assert.equal(await contact.textContent(),action);
    assert.match(await contact.getAttribute('aria-label'),/^(Rest|Open chest|Survey) · /);
    if(pk==='shrine'){
      assert.ok(await page.evaluate(()=>{
        const e=Scene.ents().find(e=>e.pid==='p1-shrine');
        e.chase=1;
        try{__bw.HOST.interact(e);return __bw.S.hp===10&&!__bw.S.poi[e.pid];}
        finally{delete e.chase;}
      }),'Pursued player rested');
    }
    if(pk==='ruin'){
      assert.ok(await page.evaluate(()=>{
        const e=Scene.ents().find(e=>e.pid==='p1-ruin'),s=__bw.S;
        const {gold}=s,count=s.inv.length,write=Storage.prototype.setItem;
        Storage.prototype.setItem=function(key,value){
          if(key==='brasswake.acct.v10')throw Error('Interrupted chest save');
          return write.call(this,key,value);
        };
        try{__bw.HOST.interact(e);}
        finally{Storage.prototype.setItem=write;}
        return !s.poi[e.pid]&&e.ok==='chest'&&s.gold===gold&&s.inv.length===count&&!s.er.a.find.found;
      }),'Interrupted claim gave a reward');
    }
    for(const again of [false,true]){
      const before=await page.evaluate(again=>{
        const s=__bw.S;
        if(again){s.er.a.find.found=0;s.hp=10;}
        return {gold:s.gold,count:s.inv.length};
      },again);
      await contact.waitFor();
      await use(contact);
      const menu=await see('[data-menu-page="map.location"]',/You find the compass/);
      await use(menu.locator('[data-menu-action="close"]'));
      if(pk==='tower'&&!again){
        const tip=button('Got it');
        await tip.waitFor();
        await use(tip);
      }
      const state=await page.evaluate(id=>{
        const s=__bw.S,e=Scene.ents().find(e=>e.pid===id);
        return {gold:s.gold,count:s.inv.length,found:s.er.a.find.found,mark:s.poi[id],
          art:e.ok,known:s.known[1],sat:!!Scene.debug().P.restSeat,hp:s.hp,full:__bw.maxHp()};
      },id);
      assert.equal(state.found,1);
      assert.ok(state.mark);
      if(pk==='ruin'){
        assert.equal(state.art,'chestopen');
        const paid=state.gold-before.gold;
        assert.ok(again?paid===0:paid>=12&&paid<=26);
        assert.equal(state.count,before.count+(again?0:1));
      }else if(pk==='tower')assert.equal(state.known,1);
      else {assert.equal(state.hp,again?10:state.full);assert.ok(state.sat);}
    }
    await checkpoint(ctx,'rural-'+pk);
  }
}

module.exports=[
  {name:'grounds-and-crossings',localOnly:true,timeout:150000,run},
  {name:'rural-landmarks',localOnly:true,timeout:150000,run:landmarks}
];
