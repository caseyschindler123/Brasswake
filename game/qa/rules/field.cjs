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
  await use(page.locator('[data-a=skipguide]'));
  await use(button('Skip and go ashore'));
  await page.locator('#artload[hidden] ~ #app:not([inert]) #minimap').waitFor({timeout:60000});
  await page.locator('#stage .world-location').filter({hasText:/Tallyport/}).waitFor();
  log('Ashore in Tallyport');
  const findings = await page.evaluate(survey);
  log(JSON.stringify(findings));
  assert.equal(findings.banks,73);
  assert.equal(findings.routes,135);
  const plot = await page.evaluate(cottage);
  log(JSON.stringify(plot));
  assert.deepEqual(findings.failures,[]);
  assert.equal(plot.saved,true);
  assert.equal(plot.duplicate,false);
  assert.equal(plot.entered,true);
  log('Entered and saved one owned cottage at ' + plot.at.join(','));
}

function survey() {
  const {world,map} = Scene.debug();
  if (!world || world!==map || window.__bw.S.name!=='Marin') throw Error('Wrong map or character');
  const failures = [];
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
