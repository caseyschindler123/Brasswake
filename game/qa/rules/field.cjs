'use strict';
const assert = require('node:assert/strict');

// One synthetic character and one generated surface. This hook exists only on localhost.
async function run({page, profile, url, log}) {
  assert.equal(new URL(url).hostname, 'localhost');
  const use = control => profile.startsWith('phone') ? control.tap() : control.click();
  const button = name => page.getByRole('button',{name,exact:true});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#artload').waitFor({state:'hidden'});
  assert.ok(await page.evaluate(()=>!!window.__bw && localStorage.getItem('brasswake.acct.v10')===null));
  await use(page.locator('[data-menu-action="session.new"]').first());
  await page.getByLabel('Name',{exact:true}).fill('Marin');
  await use(button('Warrior'));
  await use(button('Next'));
  await use(button('Begin'));
  await use(button('Continue after the rescue'));
  await use(page.locator('[data-a=boatname]'));
  await use(page.locator('[data-a=boathome]'));
  await use(button('Skip the crossing'));
  await use(button('Skip and go ashore'));
  await page.locator('#artload[hidden] ~ #app:not([inert]) #minimap').waitFor({timeout:60000});
  await page.locator('#stage .world-location').filter({hasText:/Tallyport/}).waitFor();
  log('Ashore in Tallyport');
  const findings = await page.evaluate(survey);
  log(JSON.stringify(findings));
  assert.equal(findings.banks,73);
  assert.equal(findings.routes,135);
  assert.equal(await page.evaluate(bridgeChecks),8);
  const plot = await page.evaluate(cottage);
  log(JSON.stringify(plot));
  assert.deepEqual(findings.failures,[]);
  assert.equal(plot.saved,true);
  assert.equal(plot.duplicate,false);
  assert.equal(plot.entered,true);
  log('Entered and saved one owned cottage at ' + plot.at.join(','));
  log('Downstairs contact at '+await page.evaluate(checkKeeper));
  const geography=page.locator('.world-location > span:first-child');
  await page.waitForFunction(()=>document.querySelector('.world-location > span').textContent===__bw.HOST.regionName(2));
  assert.doesNotMatch(await geography.innerText(),/The Sunken Reed/);
  await page.evaluate(()=>{Scene.enterHall(1);});
  await geography.filter({hasText:/^Tallyport$/}).waitFor();
  assert.doesNotMatch(await geography.innerText(),/Harbour (?:Training Hall|Monastery)/);
  await page.evaluate(checkBearing);
  const metrics=await page.evaluate(checkMotion);
  assert.equal(metrics.count,12);
  assert.equal(metrics.failures.length,0,metrics.failures.join('\n'));
  log('Two bodies, both carries, guard, technique and two-hand fishing checked');
}

// Resolve actual game paints on a synthetic character after playing the
// arrival and the field journey. No mutation of a character's equipment.
async function checkMotion(){
  const base=__bw.HOST.app();
  let count=0;
  const failures=[];
  async function resolve(make){
    const first=make();
    if(first&&!first.pendingParts&&first.weaponPose)return first;
    await CharacterBank.wait();
    const frame=make();
    if(!frame||frame.pendingParts||!frame.weaponPose)throw Error('Field art pending '+JSON.stringify(FieldMotion.status()));
    return frame;
  }
  for(const combo of [5,10]){
    const a={...base,combo,wpn:1,shield:21,gear:{weapon:'w1',shield:'shield-kite'},armorGear:'armor-plate'};
    // As on scene entry, load all cloth and head dependencies for this actor.
    const layers=await CharacterField.warm(a);
    if(!layers.every(Boolean))throw Error('Missing player appearance layer');
    const source=combo===5?4:0;
    const make=(row,action,carry,progress=0)=>()=>CharacterField.frame(a,{row,source,frame:0,progress,
      intent:{action,carry,progress,player:true,technique:action==='attack'?'swords.cross-cut':null}});
    const walk=await resolve(make(0,'walk','stowed'));
    const run=await resolve(make(5,'run','drawn'));
    const idle=await resolve(make(-1,'guard','drawn'));
    const stroke=await resolve(make(10,'attack','drawn',.65));
    if(!walk.weaponPose.stowed||run.weaponPose.stowed||idle.weaponPose.stowed||stroke.weaponPose.stowed)failures.push('carry');
    if(!walk.feet?.length||!run.feet?.length||idle.weaponPose.cell!==0||stroke.weaponPose.cell===0)failures.push('phase');
    const line=await resolve(()=>CharacterField.cast(a,source,{phase:'waiting',time:1150}));
    const bite=await resolve(()=>CharacterField.cast(a,source,{phase:'bite'}));
    if(!line.fishingPalms?.leftPalm||!line.fishingPalms?.rightPalm||!line.fishingRodAxis?.every(Number.isFinite)||
       line.weaponPose.cell!==bite.weaponPose.cell)failures.push('two hand cast');
    for(const c of [walk,run,idle,stroke,line,bite]){
      if(c.density!==1.5||c.detail.width!==Math.ceil(c.width*1.5)||c.detail.height!==Math.ceil(c.height*1.5))failures.push('density');
      count++;
    }
  }
  const state=FieldMotion.status();
  if(state.high>state.limit)failures.push('cache');
  return {count,failures:failures.concat(state.failed)};
}

// Use the painted ramps in both orientations. A glancing stride at the
// first riser should keep advancing along the lane without losing a foot.
function bridgeChecks(){
  const {world,movementClear,movementTile}=Scene.debug();
  const spans=world.raisedBridges.filter(b=>['Lake Gate span','Market span','Guild span','West Road span'].includes(b.name));
  let walks=0;
  for(const b of spans){
    const axis=Number(b.knots[0][0]===b.knots[1][0]);
    const first=b.knots[0],last=b.knots.at(-1);
    for(const sign of [1,-1]){
      const start=sign===1?first:last;
      const point=(along,side)=>axis?[side,along]:[along,side];
      const edge=start[1-axis]-.5;
      const [fx,fy]=point(start[axis]+sign*.05,edge+.18);
      const hero={fx,fy,x:Math.round(fx),y:Math.round(fy)};
      const walk=(side,distance)=>Movement.advanceOnFoot(hero,...point(sign,side),distance,movementTile,undefined,movementClear);
      walk(-1,1.2);
      const pos=()=>[hero.fx,hero.fy];
      if(pos()[1-axis]<edge+Movement.radius-1e-9||sign*(pos()[axis]-start[axis])<.8)
        throw Error('Slipped off the ramp at '+b.name+' '+sign);
      walk(0,Math.abs(last[axis]-first[axis])-.9);
      if(Math.abs(pos()[axis]-(sign===1?last:first)[axis])>.2 ||
        WaterLocomotion.mode(WaterLocomotion.sample(world,...pos(),{}),false)!=='walk')
        throw Error('Blocked or wet deck at '+b.name+' '+sign);
      walks++;
    }
  }
  return walks;
}

function checkKeeper(){
  const k=Scene.find(e=>e.kind==='tavern'&&e.r===2);
  Scene.hop(k.x-2,k.y+1);
  const {P,movementTile,movementClear}=Scene.debug();
  const d=Scene.interactionDistance(k);
  if(P.venueFloor||P.venueSteps||movementTile(P.x,P.y)||!movementClear(P.fx,P.fy,P.fx,P.fy)||
    !(d>1.75&&d<=2.5)||Scene.theftFacts(k)?.melee)
    throw Error('Downstairs keeper should be available for conversation from clear floor at '+d);
  return d;
}

function checkBearing(){
  const {P}=Scene.debug(),teacher=Scene.find(e=>e.kind==='odalys');
  const target={kind:'npc',role:'odalys',region:1};
  const [x,y]=[teacher.fx,teacher.fy];
  try{
    for(const [dx,dy] of [[.4,-.2],[-.2,.4],[.6,.9]]){
      teacher.fx=P.fx+dx;teacher.fy=P.fy+dy;
      const actual=Scene.taskHeading(target),expected=Scene.projectHeading(dx,dy);
      if(!actual||Math.hypot(actual[0]-expected[0],actual[1]-expected[1])>1e-8)
        throw Error('Bearing does not follow the moving teacher');
    }
  }finally{teacher.fx=x;teacher.fy=y;}
}

function survey() {
  const {world,map} = Scene.debug();
  if (!world || world!==map || window.__bw.S.name!=='Marin') throw Error('Wrong map or character');
  const failures = [];
  const habitat=world.ecology;
  if(!habitat||habitat!==Scene.surfaceEcology())throw Error('Missing surface survey');
  if(world.missingWildSites.length)failures.push('Unplaced wildlife '+world.missingWildSites.join());
  // The surveyed ratios include clearings in a stand. Sample once per
  // eight-tile cell, keeping shore water out of the land denominator.
  const woods=Array(9).fill(0),land=Array(9).fill(0);
  for(let y=4;y<world.h;y+=8)for(let x=4;x<world.w;x+=8){
    const i=y*world.w+x,r=world.reg[i];
    if(!r||world.t[i]===4)continue;
    const zone=habitat.at(x,y);
    land[r]++;
    if(zone==='desert'&&r!==3)failures.push('Sand outside Haverly at '+[x,y]);
    if(zone==='forest')woods[r]++;
  }
  for(const [i,[low,high]] of [[25,35],[25,40],[15,25],[25,40],[5,15],[55,70],[40,60],[40,55]].entries()){
    const r=i+1,share=100*woods[r]/land[r];
    if(!(share>=low&&share<=high))failures.push('Woodland coverage '+r+' '+share);
  }
  for(const prop of world.props){
    if(/^sc_(cactus|palm|oasis|dune|sandstone)/.test(prop.kind)&&habitat.at(prop.x,prop.y)!=='desert')
      failures.push('Desert prop at '+[prop.x,prop.y]);
  }
  const present=new Set();
  for(const t of world.roaming){
    if(t.type!=='animal')continue;
    const p=WildernessSpecies.get(t.tpl),hab=WildernessPopulation.habitat(world,t.x,t.y);
    const cave=t.resident&&p.habitats.includes('cave');
    if(!p.regions.includes(t.r)||hab!==t.hab||t.aquatic&&!t.shore||
        !(cave?hab===(t.aquatic?'water':'rock'):WildernessPopulation.matches(p,t.r,hab)))
      failures.push('Bad habitat '+[t.tpl,t.r,t.x,t.y,hab]);
    if(t.condition==='volcanic'&&!WorldWeather.ashPossible(t.r,WorldWeather.site(t.r,habitat,t.x,t.y)))
      failures.push('Ash cannot reach '+t.tpl);
    if(!t.resident)present.add(p.id);
    if(t.condition==='extensive')for(const [dx,dy] of [[12,0],[-12,0],[0,12],[0,-12]]){
      const x=t.x+dx,y=t.y+dy,i=y*world.w+x;
      if(t.r!==3||world.solid[i]||!world.forageReach[i]||WildernessPopulation.habitat(world,x,y)!=='desert')
        failures.push('Broken desert range '+t.tpl);
    }
  }
  for(const p of Object.values(WildernessSpecies.species))
    if(p.ready&&p.tameable&&(p.site||p.surface&&p.kind!=='monster')&&!present.has(p.id))
      failures.push('No habitat for '+p.id);
  for(const e of world.ents){
    const t=e.terr;
    if(!t?.lifeOrigin||t.type!=='animal'||e.kind!=='mon')continue;
    const expected=['wild',t.lifeRegion,...t.lifeOrigin,'',t.tpl,0,e.slot].join(':');
    if(e.lifeKey!==expected)failures.push('Lost animal identity '+e.lifeKey);
  }
  const sites = Scene.cartographyCatalogue();
  const fish = sites.filter(site=>site.kind==='fish');
  const ids = new Set(fish.map(site=>site.id));
  for (const id of WorldAtlas.fishingDestinations.keys()) if (!ids.has(id)) failures.push('Missing ' + id);
  for (const {id,at,site,r} of fish) {
    const [x,y] = at;
    const entity = world.ents.find(e=>e.fid===id);
    const water = BoatRoutes.fishableWater(world,{x,y},{x:site[0],y:site[1],fid:id});
    if (!entity || entity.x!==site[0] || entity.y!==site[1] || entity.castAt?.join()!==at.join())
      failures.push(id+' map and water entity disagree');
    if (!water || water.access!=='shore' || !Scene.validFishingMigrationStance({
      slot:window.__bw.S, context:{access:'shore'}, stance:at, target:site
    })) failures.push(id+' cannot cast from '+at.join());
    const town = sites.find(row=>row.id==='town'+r);
    const plan = Scene.cartographyRoute(id,town.at,null,{landOnly:true});
    if (!plan?.path.length || plan.path.at(-1).join()!==at.join()) failures.push(id+' no path from town '+r);
  }
  const routes = Scene.worldRouteAudit();
  for (const {id,failure} of routes) if (failure) failures.push('route '+id+' '+JSON.stringify(failure));
  const sightlines = [];
  const {movementTile,movementClear} = Scene.debug();
  if(!world.livingWaters||world.livingIslands?.sites.length!==24)failures.push('Missing island survey');
  for(const site of world.livingIslands?.sites||[]){
    const {id,landing:[x,y]}=site,hull=id.startsWith('R')?'offshore-boat':'coastal-skiff';
    const returnable=[[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dy])=>
      BoatRoutes.suitableLanding(world,{id:1,hull,x:x+dx,y:y+dy,land:[x,y]},[],[x,y]));
    if(!returnable||!BoatRoutes.dry(world,x,y))failures.push('No island return at '+id);
  }
  if(world.surfaceEntrances.size!==8)failures.push('Missing dungeon entrance');
  // Earlier town-to-approach distances on the same land-only chart. An
  // indirect route to a nearby sill cannot substitute for leaving town.
  const priorTrips=[98,91,130,114,64,85,74,99];
  for(const [r,{x,y,entrance:{site,landing,approach,path}}] of world.surfaceEntrances){
    const town=sites.find(d=>d.id==='town'+r).at;
    const trip=Scene.cartographyRoute('stairs'+r,town,null,{landOnly:true});
    if(!(trip?.distance>priorTrips[r-1])||trip.path.at(-1).join()!==approach.join()||
        Math.hypot(x-town[0],y-town[1])<(r===8?80:100)||
        Geography.inTown(x,y)!==(r===8?8:0))
      failures.push('Dungeon outing '+site.id+' from '+town+' to '+[x,y]);
    const trail=[landing,...path];
    if(!path.length||path[0].join()!==approach.join()||!Scene.dungeonReturn(r,null)||
        trail.some(([a,b],i)=>!BoatRoutes.dry(world,a,b)||i&&(
          !movementClear(...trail[i-1],a,b)||!movementClear(a,b,...trail[i-1]))))
      failures.push('Broken dungeon return path '+site.id);
    for(const [[a,b],[u,v]] of [[landing,[x,y]],[[x,y],landing]]){
      const foot={x:a,y:b,fx:a,fy:b};
      Movement.advanceOnFoot(foot,u-a,v-b,Math.hypot(u-a,v-b),movementTile,undefined,movementClear);
      if(Math.hypot(foot.fx-u,foot.fy-v)>.001)failures.push('Blocked dungeon sill '+site.id);
    }
    if(movementClear(x,y,x-1,y-1))failures.push('Open dungeon back wall '+site.id);
  }
  // This swim tap ends on dry ground beyond a ridge, with a clear detour one tile south.
  if(!world.solid[1745*world.w+548]||Movement.segmentClear(547,1746,550,1745,movementTile)||
      !Movement.segmentClear(547,1746,550,1746,movementTile))failures.push('Split Shingle ridge or detour');
  // The design audit reports foreground art overlap as well as actual obstructions.
  // Keep sightline diagnostics visible and move through each flagged doorway both ways.
  for (const {b,d,obstacle} of Scene.townEntranceAudit()) {
    if (b.r===1 || !obstacle) failures.push('entrance '+b.plan.id+' '+d.side);
    if (obstacle) sightlines.push(b.plan.id+' behind '+obstacle.plan.id);
    for (const [start,end] of [[d.outside,d.inside],[d.inside,d.outside]]) {
      const x=b.x+start.x,y=b.y+start.y;
      const dx=end.x-start.x,dy=end.y-start.y;
      const actor={x,y,fx:x,fy:y};
      const distance=Movement.advanceOnFoot(actor,dx,dy,Math.hypot(dx,dy),movementTile,undefined,movementClear);
      if (distance<1.99 || actor.x!==b.x+end.x || actor.y!==b.y+end.y)
        failures.push('cannot pass '+b.plan.id+' from '+x+','+y);
    }
  }
  return {banks:fish.length,routes:routes.length,sightlines,failures};
}

function cottage() {
  const {A,S,save} = window.__bw;
  if (S.homes!==A.homes || S.homes.length || A.cur!==A.main) throw Error('Expected an empty household');
  const {world} = Scene.debug();
  const blueprint = Estates.plan('1-cottage');
  const [cx,cy] = Scene.towns()[1];
  let lot;
  // Use generated ground as-is. Only choose a plot with no clearing charge.
  for (let y=cy-110;y<=cy+110&&!lot;y+=2) for (let x=cx-110;x<=cx+110;x+=2) {
    const i = y*world.w+x;
    if (world.reg[i]!==1 || world.solid[i] || world.t[i]>1 || world.keep[i] || !world.seen[i]) continue;
    const candidate = {kind:'house',blueprint,x,y};
    const quote = Scene.estateFits(candidate);
    if (!quote.why && quote.price===0) { lot=candidate; break; }
  }
  if (!lot) throw Error('No suitable coastal cottage lot near Tallyport');
  const {x,y} = lot;
  const home = {id:'field-cottage',blueprint:blueprint.id,layout:2,householdLayout:1,
    deedUid:'field-deed',shape:blueprint.shape,mat:0,x,y,w:blueprint.w,h:blueprint.h,r:1,
    furnishings:HousingFurnishings.newHouse(),chest:[],name:'Field cottage',pad:0,cleared:{}};
  S.homes.push(home);
  Scene.addHome(home);
  const duplicate = !Scene.estateFits(lot).why;
  const door = Scene.homeDoor(home.id);
  if (!door || world.solid[door[1]*world.w+door[0]]) throw Error('Cottage entrance blocked');
  const entered = Scene.enterEstate(home) && Scene.householdContext()?.home===home;
  if (!entered) throw Error('Could not enter owned home');
  const ctx=Scene.householdContext();
  const chair=(x,y)=>({id:'seat',owner:S.uid,shape:'chair',transform:{kind:'floor',floor:0,x:x+.5,y:y+.5,turn:0}});
  if (!Scene.householdCheck(chair(...ctx.protectedTiles[0]))) throw Error('Furniture blocked door');
  let seat;
  for (let i=1;i<home.w-1&&!seat;i++) for (let j=1;j<home.h-1;j++) {
    const piece=chair(i,j);
    if (!Scene.householdCheck(piece)) { seat=piece; break; }
  }
  if (!seat) throw Error('No furnishable floor');
  home.furnishings.pieces.push(seat);
  Scene.householdUpdate(home);
  if (!Scene.householdCheck({...seat,id:'other'})) throw Error('Occupied floor reused');
  if (!Scene.leaveEstate(home)) throw Error('Could not leave cottage');
  if (!save()) throw Error('Could not save cottage');
  const account = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
  const active = account.worlds[A.world];
  const saved = active.slots[active.cur].uid===S.uid && active.homes.length===1 &&
    active.homes[0].id===home.id && active.homes[0].furnishings.pieces[0].owner===S.uid &&
     account.worlds.every((w,i)=>i===A.world || !w.homes.length);
  return {at:[x,y],entered,duplicate,saved};
}

module.exports = [{name:'field-surface',deep:true,localOnly:true,run}];
