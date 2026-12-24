const { test, expect } = require('@playwright/test');
const { waitForMountSheet } = require('./mount-readiness');
const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const { observeErrors, screenshot, waitForWorldRequests } = require('./flow');
const { drivePath } = require('./movement');
const { waitForSavedCharacter } = require('./intro-helper');
const { open: openDev } = require('./dev-helper');
const {openRequiredBasic,submitCombatQuery}=require('./dungeon-helper');
const {sessionPage,sessionAction,sessionField,chooseWorld,openSettings,returnToCharacters}=require('./session-ui');
const {registeredPage,registeredAction,selectRegisteredSection,closeRegisteredPage}=require('./menu-helpers');

const named = (page, action) => page.locator(`[data-a="${action}"]`);
const slot = (page,index) => sessionPage(page,'start.world').locator('[data-menu-row]').nth(index)
  .locator('[data-menu-action="session.play"]');
const horse = page => page.evaluate(() => ({ ...__bw.S.horse, gold: __bw.S.gold }));
const position = page => page.evaluate(() => Scene.pos());

async function hero(page) {
  await page.getByRole('button',{name:'Character',exact:true}).click();
  if (await named(page, 'coachok').isVisible()) await named(page, 'coachok').click();
}

async function toggleHorse(page, label) {
  await hero(page);
  const character = registeredPage(page,'character');
  await selectRegisteredSection(character,'stats','character.section');
  const toggle = character.getByRole('button',{name:label,exact:true});
  await expect(toggle).toBeVisible();
  await toggle.click();
  await character.getByRole('button',{name:'Close',exact:true}).click();
}

async function stage(page, at) {
  await page.evaluate(at => Scene.hop(...at), at);
  await page.waitForFunction(() => !Scene.debug().map.pending);
  await expect(page.locator('.movement-joystick')).toHaveAttribute('aria-disabled', 'false');
  expect(await position(page)).toEqual(at);
}

async function stageSafeRoad(page, road) {
  await stage(page, road);
  await expect.poll(() => page.evaluate(() => ({
    outdoors: Scene.outdoors(),
    town: Geography.inTown(...Scene.pos()),
    pursuing: __bw.Combat.snapshot().active,
  }))).toEqual({outdoors: true, town: 1, pursuing: false});
}

async function ready(page) {
  await expect(sessionPage(page,'start.world')).toBeHidden({timeout: 45000});
  await page.waitForFunction(() => Scene.pos() && !Scene.debug().map.pending, null, { timeout: 45000 });
  await page.evaluate(() => {
    Sound.setMu(false);
    for (const actor of Scene.ents()) if (actor.wander) {
      actor.wander = 0;
      actor.tx = null;
      actor.fx = actor.x;
      actor.fy = actor.y;
    }
  });
}

function stableFixture(page) {
  return page.evaluate(() => {
    const { world, movementClear } = Scene.debug();
    const keeper = Scene.find(e => e.r === 1 && e.kind === 'stablekeep');
    const stable = keeper && world.blds.find(b => b.plan?.id === keeper.venueId);
    if (!stable) throw Error('Missing Tallyport stable or keeper');
    const door = stable.plan.doors.find(d => d.side === 'south');
    const outside = [stable.x + door.outside.x, stable.y + door.outside.y];
    const inside = [stable.x + door.inside.x, stable.y + door.inside.y];
    const threshold = [stable.x + door.x, stable.y + door.y];
    const far = [outside[0], outside[1] + 1];
    const id = (x, y) => y * world.w + x;
    const free = (x, y) => !world.solid[id(x, y)] && !world.occ.has(id(x, y)) && world.t[id(x, y)] !== 4;
    if (![far, outside, threshold, inside].every(([x, y]) => free(x, y)))
      throw Error('Blocked stable doorway');
    const swept=(x,y,X,Y)=>LandmarkFootprints.footClear(stable.measuredCollision,x-stable.x,y-stable.y,X-stable.x,Y-stable.y,Movement.radius);
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const start = id(...far), queue = [start], previous = new Map([[start, start]]);
    let route;
    for (const cell of queue) {
      const x = cell % world.w, y = Math.floor(cell / world.w);
      if (Math.abs(x - keeper.x) + Math.abs(y - keeper.y) === 1 && swept(x,y,keeper.x,keeper.y)) {
        route = [];
        for (let at = cell; at !== start; at = previous.get(at)) route.unshift([at % world.w, Math.floor(at / world.w)]);
        break;
      }
      for (const [dx, dy] of steps) {
        const X = x + dx, Y = y + dy, next = id(X, Y);
        if (X < stable.x || X >= stable.x + stable.w || Y < stable.y || Y > far[1] ||
          previous.has(next) || !free(X, Y) || !swept(x,y,X,Y)) continue;
        previous.set(next, cell);
        queue.push(next);
      }
    }
    if (!route) throw Error('No walkable approach to the stable keeper');
    const wall = Array.from({ length: stable.w - 2 }, (_, i) => [stable.x + i + 1, threshold[1]])
      .find(([x, y]) => !swept(x,y+1,x,y) && free(x, y + 1) && free(x, y + 2));
    if (!wall) throw Error('No accessible solid stable wall');
    const openAir = (x, y) => !world.blds.some(b => b.enter &&
      x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
    function straightRoad(name, town) {
      const [, left, top, width, height] = TallyportPlan.roads.find(([label]) => label === name);
      for (let y = top + 1; y < top + height - 1; y++) {
        for (let x = left + 1; x + 9 < left + width; x++) {
          const cells = Array.from({length: 10}, (_, i) => x + i);
          if (cells.every((X, i) => world.reg[id(X, y)] === 1 && Geography.inTown(X, y) === town &&
            free(X, y) && openAir(X, y) && (!i || movementClear(X - 1, y, X, y)))) return [x, y];
        }
      }
      return null;
    }
    const road = straightRoad('Town square', 1) || straightRoad('Quay Street', 1);
    const arena = straightRoad('Cargo apron', 0);
    if (!road || !arena) throw Error('Missing a clear town road or an outdoor combat approach');
    return { far, outside, inside, threshold, route, wall, road, arena, stallAisle:[stable.x+6,stable.y+3] };
  });
}

async function clickStableKeeper(page) {
  const keeper = page.locator('#world-contact');
  await expect(keeper).toHaveText('Stable keeper');
  await expect(keeper).toBeEnabled();
  expect(await page.evaluate(() => {
    const target = Scene.debug().interactionTarget;
    const pursuer = Scene.find(actor => !actor.dead &&
      (actor.combat?.phase === 'chase' || actor.chase > 0 || actor.engaged));
    return {
      reachable: target?.kind === 'stablekeep' && Number.isFinite(Scene.interactionDistance(target)),
      pursuit: pursuer ? { id: pursuer.id, name: pursuer.name } : null,
    };
  })).toEqual({ reachable: true, pursuit: null });
  await keeper.click();
}

async function approachStable(page, fixture) {
  await stage(page, fixture.far);
  await page.evaluate(route => {
    // Keep ambient combat out of the purchase fixture. The later arena
    // encounter has its own spawned opponent and tests the real combat rules.
    for (const actor of Scene.ents()) {
      if (actor.kind !== 'mon' || actor.dev || actor.dead ||
          !route.some(([x,y]) => Math.hypot(x-actor.x,y-actor.y) <= LiveCombat.RULES.trackRange)) continue;
      actor.agg = 0;
      Scene.endChase(actor);
    }
  }, [fixture.far, ...fixture.route]);
  await drivePath(page, fixture.route, false);
  expect(await position(page)).toEqual(fixture.route.at(-1));
  await expect.poll(() => page.evaluate(() => Scene.outdoors())).toBe(false);
  await clickStableKeeper(page);
  await expect(registeredPage(page,'services.stable')).toContainText('Bay riding horse');
  if (await named(page, 'coachok').isVisible()) await named(page, 'coachok').click();
}

async function buyHorse(page,breed='bay') {
  const stable = registeredPage(page,'services.stable');
  const offer = registeredPage(page,'shop.offer');
  await registeredAction(stable,'inspect',breed).click();
  await expect(offer.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label', /650 gold$/);
  const name = await offer.getByRole('heading').innerText();
  const before = await horse(page);
  const buy = registeredAction(offer,'confirm');
  await buy.evaluate(button => {
    button.click();
    button.click();
  });
  await expect(offer.getByRole('status')).toHaveText('Bought '+name+' for 650 gold.');
  await expect(buy).toHaveCount(0);
  await expect.poll(() => horse(page)).toMatchObject({owned:true,gold:before.gold-650});
  await offer.getByRole('button',{name:'Back',exact:true}).click();
  await expect(registeredAction(stable,'inspect',breed)).toHaveCount(0);
  await closeRegisteredPage(stable);
}

function paintedMount(breed) {
  const {P,draw}=Scene.debug();
  const vectors=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
  const [x,y]=Scene.projectHeading(...vectors[P.d8||0]);
  const direction=(Math.round(Math.atan2(-x,y)/(Math.PI/4))+8)%8;
  const rider=P.spr?.idle8?.[direction]?.[0];
  if(!rider)return false;
  const expected=MountView.frame(rider,{direction,breed});
  if(!expected||expected.pendingParts)return false;
  const g=document.querySelector('#stage canvas.game').getContext('2d'),original=g.drawImage;
  let matched=false;
  g.drawImage=function(im,...args){if(im===expected)matched=true;return original.call(this,im,...args);};
  try{draw();}finally{g.drawImage=original;}
  return matched;
}

async function joystickRun(page, dx, dy, milliseconds) {
  const stick = page.locator('.movement-joystick'), box = await stick.boundingBox();
  if (!box) throw Error('The movement joystick has no bounds');
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  try {
    const [sx,sy]=await page.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),[dx,dy]);
    await page.mouse.move(x + sx * box.width * .42, y + sy * box.height * .42);
    await expect(stick).toHaveAttribute('data-mode', 'run');
    return await page.evaluate(ms => new Promise((resolve, reject) => {
      const { P } = Scene.debug(), start = Scene.tacticalTime(), x = P.fx, y = P.fy;
      const deadline = performance.now() + 10000;
      function tick() {
        const elapsed = Scene.tacticalTime() - start;
        if (elapsed >= ms) resolve({ speed: Math.hypot(P.fx - x, P.fy - y) * 1000 / elapsed, x: P.fx, y: P.fy });
        else if (performance.now() > deadline) reject(new Error('The scene stopped advancing while running'));
        else requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }), milliseconds);
  } finally { await page.mouse.up(); }
}

test('mounts · the stable sells one horse, outdoor riding is faster and obstacles and combat stay safe', async ({ page }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page);
  await openDev(page);
  await page.evaluate(() => {
    Dev.resources({ gold: 1450 });
    __bw.S.seen.shop = 1;
  });
  await ready(page);
  const fixture = await stableFixture(page);
  await approachStable(page, fixture);
  await buyHorse(page);
  await expect.poll(()=>page.evaluate(()=>{
    const {world,draw}=Scene.debug(),stable=world.blds.find(b=>b.measured?.id===11);
    const solidRails=stable.stalls.every(([x,y])=>[x,x+1].every(col=>world.solid[(stable.y+y)*world.w+stable.x+col]));
    const horseOptions={breed:Mounts.regionalBreed(1),saddled:true};
    const horses=[1,3].map(direction=>MountView.standing(direction,horseOptions));
    const g=document.querySelector('#stage canvas.game').getContext('2d'),original=g.drawImage,seen=new Set();
    g.drawImage=function(im,...args){if(horses.includes(im))seen.add(im);return original.call(this,im,...args);};
    try{draw();}finally{g.drawImage=original;}
    return {solidRails,paintedHorses:seen.size};
  })).toEqual({solidRails:true,paintedHorses:2});
  expect(await horse(page)).toEqual({ owned: true, mounted: false, gold: 800 });
  await clickStableKeeper(page);
  const stable = registeredPage(page,'services.stable');
  await expect(registeredAction(stable,'inspect','bay')).toHaveCount(0);
  expect(await horse(page)).toEqual({ owned: true, mounted: false, gold: 800 });
  await closeRegisteredPage(stable);
  await toggleHorse(page, 'Mount horse');
  expect(await horse(page)).toMatchObject({ owned: true, mounted: false });
  await stage(page,fixture.stallAisle);
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page,info,'tallyport-occupied-stalls');

  await stageSafeRoad(page, fixture.road);
  const running = await joystickRun(page, 1, 0, 500);
  // The reference run covers 2.183366 tiles per 21-frame source cycle at 30 FPS.
  expect(running.speed).toBeCloseTo(2.183366 * 30 / 21, 1);
  await stageSafeRoad(page, fixture.road);
  await toggleHorse(page, 'Mount horse');
  expect(await horse(page)).toMatchObject({ owned: true, mounted: true });
  const riding = await joystickRun(page, 1, 0, 500);
  expect(riding.speed / running.speed).toBeCloseTo(1.7, 1);
  await waitForMountSheet(page);
  await page.waitForFunction(() => Scene.debug().P.spr?.idle8);
  await expect.poll(()=>page.evaluate(paintedMount)).toBe(true);
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page, info, 'horse-mounted-east');
  await page.evaluate(() => { Scene.debug().P.d8 = 0; Scene.debug().draw(); });
  await screenshot(page, info, 'horse-mounted-south');
  await page.evaluate(() => { Scene.debug().P.d8 = 5; Scene.debug().draw(); });
  await screenshot(page, info, 'horse-mounted-northeast');

  const [wallX, wallY] = fixture.wall;
  await stage(page, [wallX, wallY + 2]);
  const blocked = await joystickRun(page, 0, -1, 550);
  expect(blocked.y).toBeLessThan(wallY + 1);
  expect(blocked.y).toBeGreaterThan(wallY + .5);
  expect(await horse(page)).toMatchObject({ owned: true, mounted: true });

  await stage(page, fixture.far);
  await drivePath(page, [fixture.outside, fixture.threshold, fixture.inside], false);
  expect(await position(page)).toEqual(fixture.inside);
  await expect.poll(() => horse(page)).toMatchObject({ owned: true, mounted: false });

  await stageSafeRoad(page, fixture.road);
  await page.evaluate(()=>Dev.grant({weapon:'magery'}));
  await toggleHorse(page, 'Mount horse');
  expect(await horse(page)).toMatchObject({ owned: true, mounted: true });
  await stage(page, [fixture.arena[0] + 2, fixture.arena[1]]);
  expect(await horse(page)).toMatchObject({ owned: true, mounted: true });
  const encounter = await page.evaluate(() => {
    const [id] = Dev.spawn({ monster: 'b102' });
    const [x, y] = Scene.pos();
    const entity = Scene.find(e => e.id === id);
    return { id,
      approach: Math.abs(entity.x - x) + Math.abs(entity.y - y) > 1 ? [[entity.x, y]] : [] };
  });
  await drivePath(page, encounter.approach, false);
  await page.locator(`#combat-nameplates [data-creature-id="${encounter.id}"]`).click();
  await expect(page.locator('#combat-bar')).toBeVisible();
  await expect(page.locator('#combat-bar [data-id="basic.magery"]')).toBeEnabled();
  await openRequiredBasic(page,page.locator('#combat-bar [data-id="basic.magery"]'));
  await expect(registeredPage(page,'combat').locator('textarea')).toBeVisible();
  expect(await horse(page)).toMatchObject({ owned: true, mounted: false });
  await submitCombatQuery(page,'SELECT 0 AS unrelated_mounts_check');
  await expect.poll(() => page.evaluate(id => ({
    outdoors: Scene.outdoors(),
    phase: Scene.find(e => e.id === id)?.combat?.phase,
    result: __bw.F?.st,
  }), encounter.id)).toEqual({outdoors: true, phase: 'chase', result: 'after'});
  await page.locator('#combat-result').getByRole('button',{name:'Details',exact:true}).click({trial:true});
  await toggleHorse(page, 'Mount horse');
  await expect(page.locator('#toast')).toContainText('You can mount outdoors after leaving danger.');
  expect(await horse(page)).toMatchObject({ owned: true, mounted: false });
  expect(errors).toEqual([]);
});

test('water locomotion · native movement dismounts once and restores footing at the bank', async ({page})=>{
  test.setTimeout(90000);
  const errors=observeErrors(page);
  await openDev(page);
  await ready(page);
  const {road}=await stableFixture(page);
  await stageSafeRoad(page,road);
  const water=[road[0]+1,road[1]];
  await page.evaluate(([wx,wy])=>{
    // Supply one deep cell on a measured, unobstructed route. The map in
    // the pinned build predates the combined hydrology provider.
    const facts=typeof Hydrology==='undefined'?null:Hydrology;
    const baseSample=facts?.sample;
    const isDeep=(x,y)=>Math.floor(x)===wx&&Math.floor(y)===wy;
    const fixtureSample=(m,x,y,out={})=>{
      if(!isDeep(x,y)&&baseSample)return baseSample(m,x,y,out);
      const wet=isDeep(x,y);
      return Object.assign(out,{kind:wet?'lake':'dry',depth:wet?'deep':'dry',
        underlyingWater:wet,ice:'open',hazard:null,deck:false});
    };
    if(facts){
      facts.sample=fixtureSample;
    }else{
      globalThis.Hydrology={sample:fixtureSample,
        currentAt:(m,x,y,out={})=>Object.assign(out,{x:0,y:0}),
        iceAt:()=> 'open',navigationAt:()=>null};
    }
    __bw.S.horse={owned:true,mounted:true,breed:Mounts.regionalBreed(1)};
  },water);
  await drivePath(page,[water]);
  await expect.poll(()=>page.evaluate(()=>({
    swimming:Scene.isSwimming(),footing:__bw.S.waterFooting,
    owned:__bw.S.horse.owned,mounted:__bw.S.horse.mounted
  }))).toEqual({swimming:true,footing:'swim',owned:true,mounted:false});
  await drivePath(page,[road]);
  await expect.poll(()=>page.evaluate(()=>({
    swimming:Scene.isSwimming(),footing:__bw.S.waterFooting
  }))).toEqual({swimming:false,footing:null});
  expect(errors).toEqual([]);
});

test('water journey · mounted lake entry, stamina, re-entry and dry corpse recovery', async ({page},info)=>{
  test.setTimeout(180000);
  const errors=observeErrors(page), account=fixtureAccount();
  const home=account.worlds[0];
  home.cur=home.main=0;
  home.slots[0]=fixtureCharacter({name:'Lake Traveler',hp:68,gold:300,region:4,tabs:{hero:1},seen:{hero:1}});
  await page.addInitScript(account=>{
    if(!localStorage.getItem('brasswake.acct.v10'))localStorage.setItem('brasswake.acct.v10',JSON.stringify(account));
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
  },account);
  await page.goto('/index.html?visual_test=1');
  await slot(page,0).click();
  await ready(page);
  const crossing=await page.evaluate(()=>{
    const {world:m}=Scene.debug(), dock=Geography.lakeLaunch;
    const candidates=[];
    for(let y=dock.y-60;y<=dock.y+60;y++)for(let x=dock.x-60;x<=dock.x+60;x++){
      const i=y*m.w+x;
      if(!BoatRoutes.dry(m,x,y)||m.occ.has(i)||m.o[i]||!m.seen[i])continue;
      for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const water=[];
        for(let k=1;k<=6;k++){
          const nx=x+dx*k,ny=y+dy*k,i=ny*m.w+nx;
          const s=Hydrology.sample(m,nx+.5,ny+.5);
          if(s.kind!=='lake'||s.bodyId!=='central-lake'||s.deck||m.o[i]||m.occ.has(i)||m.boatObstacles?.has(i))break;
          water.push([nx,ny]);
          if(s.depth==='deep'&&k>=2){
            candidates.push({bank:[x,y],water,distance:Math.hypot(x-dock.x,y-dock.y)});
            break;
          }
        }
      }
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    if(!candidates.length)throw Error('No open Central Lake crossing near the public launch');
    return candidates[0];
  });
  await stage(page,crossing.bank);
  await page.evaluate(()=>{
    __bw.S.horse={owned:true,mounted:true,breed:Mounts.regionalBreed(4)};
    __bw.S.stamina=Progression.maxStamina(__bw.S);
  });
  await drivePath(page,crossing.water,false);
  const facts=()=>page.evaluate(()=>({swim:Scene.isSwimming(),at:Scene.pos(),status:__bw.S.waterFooting,
    stamina:__bw.S.stamina,hp:__bw.S.hp,owned:__bw.S.horse.owned,mounted:__bw.S.horse.mounted}));
  await expect.poll(facts).toMatchObject({swim:true,at:crossing.water.at(-1),status:'swim',owned:true,mounted:false});
  const first=await facts();
  await expect.poll(async()=>(await facts()).stamina,{timeout:8000}).toBeLessThan(first.stamina-.2);
  await screenshot(page,info,'central-lake-entry');
  const viewport=page.viewportSize();
  if(viewport && viewport.width<1000){
    await page.setViewportSize({width:390,height:720});
    await screenshot(page,info,'central-lake-entry-portrait');
    await page.setViewportSize(viewport);
  }
  await openSettings(page);
  const paused=await facts();
  await page.waitForTimeout(350);
  expect(await facts()).toEqual(paused);
  await sessionAction(page,'saves').click();
  await sessionAction(page,'save').click();
  const stored=await page.evaluate(()=>{
    const a=JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    return a.worlds[a.world].slots[0];
  });
  expect(stored.waterFooting).toBe('swim');
  await page.reload();
  await slot(page,0).click();
  await ready(page);
  await expect.poll(facts).toMatchObject({swim:true,at:stored.pos,status:'swim',owned:true,mounted:false,hp:stored.hp});
  expect((await facts()).stamina).toBeLessThanOrEqual(stored.stamina+.01);
  await drivePath(page,[...crossing.water.slice(0,-1).reverse(),crossing.bank],false);
  await expect.poll(facts).toMatchObject({swim:false,at:crossing.bank,status:null,mounted:false});
  const landedStamina=await page.evaluate(()=>{
    const s=__bw.S;
    s.stamina=Progression.maxStamina(s)-2;
    return s.stamina;
  });
  await expect.poll(async()=>(await facts()).stamina).toBeGreaterThan(landedStamina+.2);
  await drivePath(page,crossing.water,false);
  await expect.poll(facts).toMatchObject({swim:true,at:crossing.water.at(-1),status:'swim'});

  const before=await page.evaluate(()=>{
    const s=__bw.S, m=Scene.debug().world;
    const region=s.region, t=Scene.towns()[region], from=Scene.safePosition([t[0]-13,t[1]+10],region);
    const bank=Scene.dryRecoveryBank(undefined,region);
    const reachable=bank&&m.cartography.navigator.route(from,bank,[],35000);
    return {bank,reachable:!!reachable,falls:s.stats.falls||0};
  });
  expect(before.bank).toBeTruthy();
  expect(before.reachable).toBe(true);
  await page.evaluate(()=>{__bw.S.stamina=0;__bw.S.hp=.1;});
  await expect.poll(()=>page.evaluate(()=>{
    const s=__bw.S,b=s.remains,m=Scene.debug().world;
    return {swim:Scene.isSwimming(),falls:s.stats.falls,deathPending:!!s.deathPending,
      bank:b&&[b.x,b.y],dry:b&&BoatRoutes.dry(m,b.x,b.y),health:s.hp};
  }),{timeout:12000}).toMatchObject({swim:false,falls:before.falls+1,deathPending:false,bank:before.bank,dry:true});
  await stage(page,before.bank);
  await page.evaluate(()=>{
    const body=Scene.find(e=>e.mine);
    if(!body||!Number.isFinite(Scene.debug().interactionDistance(body)))throw Error('Dry recovered body is out of reach');
    __bw.HOST.interact(body);
  });
  await registeredPage(page,'loot').getByRole('button',{name:'Take all',exact:true}).click();
  await expect.poll(()=>page.evaluate(()=>({gold:__bw.S.gold,body:__bw.S.remains})))
    .toEqual({gold:300,body:null});
  expect(errors).toEqual([]);
});

test('mounts · a purchased horse survives device reload and import in its original world and slot', async ({ page },info) => {
  test.setTimeout(240000);
  const settleRequests=waitForWorldRequests(page);
  const errors = observeErrors(page), account = fixtureAccount();
  const character = name => fixtureCharacter({
    name, hp: 80, gold: 700, tabs: { hero: 1 }, seen: { hero: 1, shop: 1 },
  });
  for (const world of account.worlds.slice(0, 2)) world.cur = world.main = 0;
  account.worlds[0].slots[0] = character('Rider');
  account.worlds[0].slots[1] = character('Townsmith');
  account.worlds[1].slots[0] = character('Other Rider');
  await page.addInitScript(value => {
    // Use the device mute preference so navigation leaves no audio preload to cancel.
    localStorage.setItem('brasswake.sound',JSON.stringify({mu:0,fx:0}));
    if (!localStorage.getItem('brasswake.acct.v10')) localStorage.setItem('brasswake.acct.v10', JSON.stringify(value));
  }, JSON.parse(JSON.stringify(account)));
  await page.goto('/index.html?visual_test=1');
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await slot(page, 0).click();
  await ready(page);
  const fixture = await stableFixture(page);
  await approachStable(page, fixture);
  const breed = 'cinder-draft';
  const stable = registeredPage(page,'services.stable');
  await expect(stable.locator('button[data-menu-action="inspect"]')).toHaveCount(11);
  await expect(registeredAction(stable,'inspect',breed)).toBeVisible();
  await buyHorse(page,breed);
  // The open street leaves the purchased coat visible from head to hooves.
  await stageSafeRoad(page, [fixture.road[0]+4,fixture.road[1]]);
  await toggleHorse(page, 'Mount horse');
  await page.evaluate(()=>{Scene.debug().P.d8=6;Scene.debug().draw();});
  await waitForMountSheet(page,breed);
  await expect.poll(()=>page.evaluate(paintedMount,breed)).toBe(true);
  await expect(page.locator('#toast > div')).toHaveCount(0);
  await screenshot(page,info,'purchased-cinder-draft');
  await openSettings(page);
  await sessionAction(page,'saves').click();
  await sessionAction(page,'save').click();
  await sessionAction(page,'backup').click();
  await sessionAction(page,'copyPage').click();
  const code = await sessionField(page,'code').inputValue();
  const saved = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  expect(saved.worlds[0].slots[0].horse).toEqual({ owned: true, mounted: true, breed });
  expect(saved.worlds[0].slots[1].horse?.owned).not.toBe(true);
  expect(saved.worlds[1].slots[0].horse?.owned).not.toBe(true);

  await page.evaluate(()=>Scene.pause());
  await settleRequests();
  await page.reload();
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  await slot(page, 0).click();
  await ready(page);
  expect(await horse(page)).toEqual({ owned: true, mounted: true, gold: 50, breed });
  await toggleHorse(page, 'Dismount');
  await openSettings(page);
  await sessionAction(page,'saves').click();
  await sessionAction(page,'import').click();
  await sessionField(page,'code').fill(code);
  await sessionAction(page,'load').click();
  await expect(sessionPage(page,'settings.saves.import')).toBeHidden();
  // The model changes before input is released. Settings is inert during entry.
  await waitForSavedCharacter(page);
  expect(await page.evaluate(()=>[__bw.A.world,__bw.A.cur,__bw.S.uid])).toEqual([0,0,saved.worlds[0].slots[0].uid]);
  expect(await horse(page)).toEqual({ owned: true, mounted: true, gold: 50, breed });

  const returnToSlots = () => returnToCharacters(page);
  const enterSlot = async index => {
    await slot(page,index).click({noWaitAfter:true});
    await waitForSavedCharacter(page);
    expect(await page.evaluate(()=>__bw.A.cur)).toBe(index);
  };
  await returnToSlots();
  await expect(slot(page, 1)).toContainText('Townsmith');
  await enterSlot(1);
  expect(await horse(page)).toEqual({ owned: false, mounted: false, gold: 700 });
  await returnToSlots();
  await chooseWorld(page,1);
  await expect(slot(page, 0)).toContainText('Other Rider');
  await enterSlot(0);
  expect(await horse(page)).toEqual({ owned: false, mounted: false, gold: 700 });
  await returnToSlots();
  await chooseWorld(page,0);
  await expect(slot(page, 0)).toContainText('Rider');
  await enterSlot(0);
  expect(await horse(page)).toEqual({ owned: true, mounted: true, gold: 50, breed });

  await ready(page);
  const entrance = await page.evaluate(() => {
    const { world } = Scene.debug();
    const stairs = Scene.find(e => e.r === 1 && e.kind === 'stairs');
    const approach = [[1, 0], [0, 1], [-1, 0], [0, -1]]
      .map(([dx, dy]) => [stairs.x + dx, stairs.y + dy])
      .find(([x, y]) => {
        const k = y * world.w + x;
        return !world.solid[k] && !world.occ.has(k) && world.t[k] !== 4;
      });
    if (!approach) throw new Error('Missing safe dungeon approach');
    return { approach, name: stairs.name };
  });
  await stage(page, entrance.approach);
  await expect(page.locator('#world-contact')).toContainText(entrance.name);
  expect(await horse(page)).toMatchObject({ owned: true, mounted: true });
  await page.evaluate(() => {
    // Capture the very first saved dungeon state before a later frame or
    // movement save could hide a still-mounted first write.
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      const result=original.call(this,key,value);
      if(key==='brasswake.acct.v10'){
        const account=JSON.parse(value),world=account.worlds[account.world],slot=world.slots[world.cur];
        if(slot?.dungeon){
          window.__firstMountedDungeonSave={horse:slot.horse,dungeon:slot.dungeon};
          Storage.prototype.setItem=original;
        }
      }
      return result;
    };
  });
  await page.locator('#world-contact').click();
  expect(await page.evaluate(() => window.__firstMountedDungeonSave)).toMatchObject({
    horse: { owned: true, mounted: false, breed },
    dungeon: { r: 1, f: 0 },
  });
  expect(errors).toEqual([]);
});

require('./movement-sprites');
