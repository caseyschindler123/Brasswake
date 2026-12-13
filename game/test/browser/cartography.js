const { fixtureAccount, fixtureCharacter } = require('./progression-fixture');
const Cartography = require('../../src/cartography');
const { addAtlasCottage } = require('./atlas-fixture');
const { test, expect } = require('@playwright/test');
const { PNG } = require('playwright-core/lib/utilsBundle');
const { observeErrors, screenshot } = require('./flow');
const { drivePath } = require('./movement');
const { waitForSavedCharacter } = require('./intro-helper');

const nav = (frame, tab) => frame.locator(tab==='map'?'#minimap':tab==='world'?'#view .pclose':`#nav [data-t=${tab}]`);
const action = (frame, name, scope = '') => frame.locator(`${scope} [data-a=${name}]`.trim());
const position = frame => frame.evaluate(() => Scene.pos());

async function adventure(page,{movingTraffic=false}={}) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  const frame = page.frames().find(f => f.url().includes('visual_test=1'));
  await frame.evaluate(() => Sound.setMu(false));
  if (!movingTraffic) await pausePatrols(frame);
  return frame;
}

async function pausePatrols(frame) {
  await frame.evaluate(() => {
    // Leave actors in the real collision map while holding unrelated patrols still.
    for (const actor of Scene.ents()) if (actor.wander) {
      actor.wander = 0;
      actor.tx = null;
      actor.fx = actor.x;
      actor.fy = actor.y;
    }
  });
}

async function openCartographer(page, name, { supporting, waypoint = null, fields = {} } = {}) {
  const account = fixtureAccount();
  const actor = (name, waypoint) => fixtureCharacter({
    name, look:4, pos:[320,933], tabs:{bag:1,hero:1,map:1,ledger:1},
    cartography: {...Cartography.create(), waypoint}, ...fields,
  });
  account.cur = account.main = 0;
  account.slots[0] = actor(name, waypoint);
  if (supporting) account.slots[1] = actor(supporting, null);
  await page.addInitScript(account => {
    localStorage.setItem('brasswake.sound', JSON.stringify({mu:0,fx:0}));
    if (!localStorage.getItem('brasswake.acct.v10')) localStorage.setItem('brasswake.acct.v10', JSON.stringify(account));
  }, JSON.parse(JSON.stringify(account)));
  await page.goto('/index.html?visual_test=1', {waitUntil:'domcontentloaded'});
  await page.locator('#title [data-a=playslot][data-i="0"]').click();
  await waitForSavedCharacter(page);
  return page.mainFrame();
}

async function dismissCoach(frame) {
  const coach = action(frame, 'coachok');
  if (await coach.isVisible()) await coach.click();
}

test('cartography free hunt advice previews an equipped weapon and marks a real camp', async ({page}, info) => {
  const errors = observeErrors(page), frame = await adventure(page);
  for (const r of [1,2]) {
    await standBy(frame,'cartographer',{r},true);
    const before = await frame.evaluate(() => {
      __bw.S.cartography.waypoint = {id:'town8'};
      const {explored,maps} = __bw.CMap.snapshot();
      return {gold:__bw.S.gold,explored,maps};
    });
    await action(frame,'cmaphunt','#sheet').click();
    await expect(frame.locator('#sheet h2')).toHaveText('Where can I hunt?');
    const mixed=r===1?['hunt:1:H1']:['hunt:2:L2a'];
    await expect(frame.locator(`#sheet [data-a=cmaphuntwaypoint][data-id="${mixed[0]}"]`)).toBeVisible();
    if(r===1)await expect(frame.locator('#sheet [data-a=cmaphuntwaypoint][data-id="hunt:1:L1a"]')).toHaveCount(0);
    await expect(frame.locator('#sheet')).toContainText(r===1?'Wharf Rat':'Marsh Goblin');
    await expect(frame.locator('#sheet')).toContainText(r===1?'Floor I · Combat Circle I':'Floor I · Combat Circle II');
    const discipline = frame.locator('#sheet #hunt-discipline');
    await expect(discipline.locator('option:checked')).toContainText('Equipped');
    await discipline.selectOption('fencing');
    await expect(discipline).toHaveValue('fencing');
    expect(await frame.evaluate(()=>__bw.S.cartography.waypoint)).toEqual({id:'town8'});
    await screenshot(page,info,r===1?'hunt-advice-tallyport':'hunt-advice-brackwater');
    const camp = r===1?'hunt:1:b101':'hunt:2:b201';
    await frame.locator(`#sheet [data-a=cmaphuntwaypoint][data-id="${camp}"]`).click();
    await expect(frame.locator('#sheet')).toBeHidden();
    const after = await frame.evaluate(id=>{
      const {explored,maps,waypoint} = __bw.CMap.snapshot(), route = Scene.cartographyRoute(id), m = Scene.debug().world;
      const t = m.terr.find(t=>route?.target.hunt.campId?t.camp===route.target.hunt.campId:t.x===route?.target.site[0]&&t.y===route?.target.site[1]&&t.tpl===route.target.hunt.tpl);
      return {gold:__bw.S.gold,explored,maps,waypoint,realTerritory:!!t,dry:route?.path.every(([x,y])=>!m.solid[y*m.w+x]&&m.t[y*m.w+x]!==4)};
    },camp);
    expect(after).toEqual({...before,waypoint:{id:camp},realTerritory:true,dry:true});
    await standBy(frame,'cartographer',{r},true);
    await action(frame,'cmaphunt','#sheet').click();
    await frame.locator(`#sheet [data-a=cmaphuntwaypoint][data-id="${mixed[0]}"]`).click();
    await expect(frame.locator('#sheet')).toBeHidden();
    const expanded=await frame.evaluate(id=>{
      const route=Scene.cartographyRoute(id),world=Scene.debug().world;
      const actual=world.camps.find(c=>c.id===route?.target.hunt?.campId);
      return {selected:__bw.CMap.snapshot().waypoint?.id,arrival:route?.path.at(-1),entry:actual?.entry,dry:route?.path.every(([x,y])=>!world.solid[y*world.w+x])};
    },mixed[0]);
    expect(expanded).toMatchObject({selected:mixed[0],entry:expect.any(Array),dry:true});
    expect(expanded.arrival).toEqual(expanded.entry);
  }
  expect(errors).toEqual([]);
});

test('cartography marks the Cove entrance it recommends to a prepared level 5 hunter',async({page},info)=>{
  const errors=observeErrors(page), frame=await adventure(page);
  await standBy(frame,'cartographer',{r:1},true);
  await frame.evaluate(()=>{
    const character=__bw.S;
    Object.assign(character,CharacterLevels.newProgression('warrior'));
    const sword={id:'hunt-fixture-sword',name:'Iron Short Sword',slot:'weapon',w:'swords',tier:1,rarity:'common',stats:{dmg:16}};
    character.inv.push(sword);
    character.eq.weapon=sword.id;
    character.progression.xp=CharacterLevels.table[4].totalXp;
    character.sk.swords=50;
    character.hp=Progression.maxHp(character);
    character.bandages=4;
  });
  await action(frame,'cmaphunt','#sheet').click();
  const sheet=frame.locator('#sheet');
  await expect(sheet).toContainText('Try a single Sentry at the edge of Smugglers’ Cove');
  await screenshot(page,info,'hunt-advice-prepared-cove');
  const entrance='hunt:1:L1a';
  const marker='[data-a=cmaphuntwaypoint][data-id="'+entrance+'"]';
  const mark=sheet.locator(marker);
  const card=sheet.locator('section:has('+marker+')');
  await expect(card).toContainText('Suitable with care');
  await expect(card).not.toContainText('Return challenge');
  await mark.click();
  await expect(sheet).toBeHidden();
  expect(await frame.evaluate(id=>({
    selected:__bw.CMap.snapshot().waypoint.id,
    camp:Scene.cartographyRoute(id)?.target.hunt.campId
  }),entrance)).toEqual({selected:entrance,camp:'L1a'});
  expect(errors).toEqual([]);
});

test('cartography gives reachable hunts in all later towns and identifies optional mastery',async({page},info)=>{
  const errors=observeErrors(page), frame=await adventure(page);
  const circles=['II–III','III–IV','IV','V','VI','VII'];
  for(let r=3;r<=8;r++){
    await standBy(frame,'cartographer',{r},true);
    await action(frame,'cmaphunt','#sheet').click();
    const buttons=action(frame,'cmaphuntwaypoint','#sheet');
    await expect(buttons).toHaveCount(3);
    await expect(frame.locator('#sheet')).toContainText('Floor I · Combat Circle '+circles[r-3]);
    const camp=await buttons.first().getAttribute('data-id');
    expect(camp).toMatch(new RegExp('^hunt:'+r+':'));
    if(r===5||r===8)await screenshot(page,info,'hunt-advice-region-'+r);
    await buttons.first().click();
    await expect(frame.locator('#sheet')).toBeHidden();
    expect(await frame.evaluate(id=>{
      const world=Scene.debug().world, known=world.cartography.named.get(id);
      const town=world.cartography.named.get('town'+known?.r)?.at;
      const route=Scene.cartographyRoute(id, town), target=route?.target;
      if(!target)return {from:town,destination:known?.at};
      if(target?.hunt?.campId){
        const camp=world.camps.find(c=>c.id===target.hunt.campId);
        return camp&&camp.entry.join()===target.at.join()&&target.hunt.species.every(id=>
          world.terr.some(group=>group.camp===camp.id&&group.species===id&&group.n>0));
      }
      return target?.hunt && world.terr.some(t=>t.tpl===target.hunt.tpl&&t.x===target.site[0]&&t.y===target.site[1]) &&
        Math.hypot(target.at[0]-target.site[0],target.at[1]-target.site[1]) >= target.hunt.radius+3;
    },camp),camp).toBe(true);
  }
  await frame.evaluate(()=>{
    __bw.S.gd=-1;
    __bw.DP.enter(8,false);
    __bw.DP.floor(3);
    const e=Scene.find(e=>e.id==='r8-mastery-notice');
    Scene.hop(e.x,e.y+1);
    __bw.HOST.interact(e);
  });
  await expect(frame.locator('#say')).toContainText('Recommended fighting skill 118–120');
  await screenshot(page,info,'aldermoot-optional-mastery-notice');
  expect(errors).toEqual([]);
});

test('cartography dungeon danger signs identify the destination on both stair faces', async ({page}, info) => {
  const errors = observeErrors(page), frame = await adventure(page);
  const signText = await frame.evaluateHandle(() => {
    const pen = document.querySelector('canvas.over').getContext('2d'), draw = pen.fillText;
    const signs = new Set();
    pen.fillText = function (text,...args) {
      if (text.includes('Combat Circle') || /^(?:Down|Up) to Floor /.test(text)) signs.add(text);
      return draw.call(this,text,...args);
    };
    return signs;
  });
  async function expectSign(caption) {
    await expect.poll(()=>signText.evaluate((signs,text)=>signs.has(text),caption)).toBe(true);
  }
  await standBy(frame,'stairs',{r:2});
  await expectSign('Floor I · Combat Circle II');
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'hunt-sign-sluice-entrance');
  await frame.evaluate(() => {
    __bw.S.gd = -1;
    __bw.DP.enter(2,false);
    const door = Scene.find(e=>e.kind==='dtravel'&&e.to===1);
    for(const e of Scene.ents())if(e.kind==='mon'||e.kind==='keeper'||e.kind==='guard')e.agg=e.wander=0;
    const {center,inward}=door.flight;
    Scene.hop(...center.map((value,axis)=>Math.round(value+2*inward[axis])));
  });
  await expectSign('Floor II · Combat Circle III–IV');
  expect(await signText.evaluate(signs=>signs.has('Down to Floor 2'))).toBe(false);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'hunt-sign-sluice-descent');
  await signText.evaluate(signs=>signs.clear());
  await frame.evaluate(() => __bw.DP.travel(Scene.find(e=>e.kind==='dtravel'&&e.to===1).id));
  await expectSign('Floor I · Combat Circle II');
  expect(await signText.evaluate(signs=>signs.has('Up to Floor 1'))).toBe(false);
  await frame.waitForFunction(()=>Scene.debug().viewSettled);
  await screenshot(page,info,'hunt-sign-sluice-ascent');
  await openTab(frame,'map');
  await expect(frame.locator('#view')).toContainText('Combat Circle III–IV');
  expect(errors).toEqual([]);
});

test('cartography · the Tallyport Map Room sign and doorway work from the street', async ({ page }, info) => {
  const errors=observeErrors(page);
  const frame=await adventure(page);
  const approach=await frame.evaluate(()=>{
    const {world}=Scene.debug();
    const authoredDojo=TallyportPlan.buildings.find(b=>b.id===3);
    const authoredRoom=TallyportPlan.buildings.find(b=>b.id===10);
    const dojo=world.blds.find(b=>b.r===1&&b.townLandmark==='dojo');
    const room=[...world.cartography.named.values()].find(p=>
      p.r===1&&p.type==='cartographer'&&p.building.measured?.id===authoredRoom.id);
    if(!room||room.name!==authoredRoom.name)throw Error('Missing the authored Tallyport Map Room');
    const door=room.door;
    const steps=[door.outside,door,door.inside].map(p=>[room.building.x+p.x,room.building.y+p.y]);
    const [x,y]=steps[0],i=y*world.w+x;
    const dry=world.t[i]!==4&&!world.bridgeWater.has(i)&&!Scene.debug().movementTile(x,y);
    Scene.hop(x,y);
    return {id:room.id,dojo:[dojo.x,dojo.y],authoredDojo:[authoredDojo.x,authoredDojo.y],
      room:[room.building.x,room.building.y],authoredRoom:[authoredRoom.x,authoredRoom.y],
      steps,dry,street:room.building.street?.joins};
  });
  expect(approach.dojo).toEqual(approach.authoredDojo);
  expect(approach.room).toEqual(approach.authoredRoom);
  expect(approach.street).toBeTruthy();
  expect(approach.dry).toBe(true);
  const {id}=approach;
  await frame.waitForFunction(id=>Scene.debug().viewSettled&&Scene.measuredSign(id),id);
  expect(await position(frame)).toEqual(approach.steps[0]);
  const target=await frame.evaluate(id=>{
    const poly=Scene.measuredSign(id);
    return {x:poly.reduce((sum,p)=>sum+p[0],0)/4,y:poly.reduce((sum,p)=>sum+p[1],0)/4};
  },id);
  const canvas=frame.locator('#stage');
  if(info.project.use.hasTouch)await canvas.tap({position:target});
  else await canvas.click({position:target});
  await expect(frame.getByRole('heading',{name:'Tallyport Map Room',exact:true})).toBeVisible();
  await frame.getByRole('button',{name:'Done',exact:true}).click();
  await drivePath(frame,approach.steps,false);
  expect(await position(frame)).toEqual(approach.steps.at(-1));
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(false);
  await drivePath(frame,approach.steps.slice(0,2).reverse(),false);
  expect(await frame.evaluate(()=>Scene.outdoors())).toBe(true);
  await screenshot(page,info,'tallyport-map-room-street');
  expect(errors).toEqual([]);
});

async function openTab(frame, tab) {
  await nav(frame, tab).click();
  await dismissCoach(frame);
}

async function closeSheet(frame) {
  await frame.locator('.sheet-x').click();
  await expect(frame.locator('#sheet')).toBeHidden();
}

function prepareMapReopen(page) {
  // Observe from entry so a previously fired networkidle event cannot hide live requests.
  const pending = new Set();
  const started = request => pending.add(request);
  const finished = request => pending.delete(request);
  page.on('request', started);
  page.on('requestfinished', finished);
  page.on('requestfailed', finished);
  return async (slot = 0) => {
    const began = performance.now();
    const timings = {};
    let phase = 'pause-world';
    try {
      const active = page.frames().find(frame => frame.url().includes('visual_test=1'));
      expect(active, 'Active map character document').toBeTruthy();
      const settings = action(active, 'charactersettings', '#nav');
      if (await settings.getAttribute('aria-current') !== 'page') await settings.click();
      phase = 'settle-outgoing-resources';
      const drain = performance.now();
      await expect.poll(() => active.evaluate(() => {
        const effects = Sound.status().effects;
        return {loading:effects.loading.length, queued:effects.queued.length, fonts:document.fonts.status};
      }), {message:'Outgoing character audio and fonts finish before reopening'}).toEqual({loading:0, queued:0, fonts:'loaded'});
      await expect.poll(() => pending.size, {message:'Outgoing page requests have finished'}).toBe(0);
      timings.drainMs = Math.round(performance.now()-drain);
      phase = 'open-picker';
      await page.goto('/index.html?visual_test=1', {waitUntil:'domcontentloaded'});
      await expect(page.locator('#artload')).toBeHidden({timeout:45000});
      await expect(page.locator('#st-load')).toBeHidden({timeout:45000});
      phase = 'open-saved-slot';
      await page.locator(`[data-a=playslot][data-i="${slot}"]`).click();
      await waitForSavedCharacter(page);
      phase = 'ready';
    } finally {
      page.off('request', started);
      page.off('requestfinished', finished);
      page.off('requestfailed', finished);
      await test.info().attach('cartography-reopen', {
        body: JSON.stringify({phase, elapsedMs:Math.round(performance.now()-began), ...timings,
          pendingResourceTypes:[...pending].map(request=>request.resourceType()).sort()}),
        contentType:'application/json'
      });
    }
  };
}

async function standBy(frame, kind, fields = {}, interact = false) {
  const result = await frame.evaluate(({ kind, fields, interact }) => {
    const e = Scene.find(e => e.kind === kind && Object.entries(fields).every(([key, value]) => e[key] === value));
    if (!e) throw Error('Missing fixture entity ' + kind + JSON.stringify(fields));
    const { world } = Scene.debug();
    const at = [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [e.x + dx, e.y + dy])
      .find(([x, y]) => {
        const tile = y * world.w + x;
        return world.reg[tile] === e.r && !world.solid[tile] && !world.occ.has(tile) && world.t[tile] !== 4;
      });
    if (!at) throw Error('No clear cardinal approach to ' + e.name);
    Scene.hop(...at);
    if (interact) __bw.HOST.interact(e);
    return { at, live: Scene.pos() };
  }, { kind, fields, interact });
  expect(result.live).toEqual(result.at);
  return result.at;
}

async function nativeStep(frame, target) {
  const from = await position(frame);
  const dx = target[0] - from[0], dy = target[1] - from[1];
  expect(Math.abs(dx) + Math.abs(dy), `Cardinal step from ${from} to ${target}`).toBe(1);
  const [sx,sy]=await frame.evaluate(([dx,dy])=>Scene.projectHeading(dx,dy),[dx,dy]);
  const keys=[];
  if(Math.abs(sx)>.3)keys.push(sx>0?'ArrowRight':'ArrowLeft');
  if(Math.abs(sy)>.3)keys.push(sy>0?'ArrowDown':'ArrowUp');
  await frame.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({ preventScroll: true }); });
  const keyboard = frame.page().keyboard;
  for(const key of keys)await keyboard.down(key);
  try {
    await frame.waitForFunction(({target,dx,dy}) => {
      const p=Scene.debug().P;
      return (dx?(p.fx-target[0])*dx>=0:Math.round(p.fx)===target[0]) &&
        (dy?(p.fy-target[1])*dy>=0:Math.round(p.fy)===target[1]);
    }, {target,dx,dy}, { timeout: 5000 });
  } finally {
    for(const key of keys)await keyboard.up(key);
  }
  await expect.poll(() => position(frame)).toEqual(target);
  await frame.waitForFunction(() => !Scene.traveling());
}

async function fogWalk(frame) {
  await pausePatrols(frame);
  return frame.evaluate(() => {
    const {world, movementTile, movementClear} = Scene.debug();
    const start = Scene.pos(), {mask} = __bw.CMap.visual(), region = Scene.region();
    const index = (x, y) => y * world.w + x;
    const dry = (x, y) => {
      if (x < 0 || x >= world.w || y < 0 || y >= world.h) return false;
      const i = index(x, y);
      return world.reg[i] === region && world.seen[i] && world.t[i] !== 4 &&
        !world.bridgeWater.has(i) && !world.solid[i];
    };
    // Keep the five-tile walk, with room to turn around occupied market lanes.
    const steps = 5, reach = Cartography.radius + Cartography.cellSize;
    const directions = [[0, 1], [-1, 0], [1, 0], [0, -1]];
    const queue = [{at:start, route:[]}], visited = new Set([index(...start)]);
    for (let head = 0; head < queue.length; head++) {
      const {at, route} = queue[head], [x, y] = at;
      if (route.length === steps) {
        const predicted = mask.slice();
        for (const tile of route) Cartography.reveal(predicted, ...tile);
        for (let sy = y - reach; sy <= y + reach; sy++) for (let sx = x - reach; sx <= x + reach; sx++) {
          if (dry(sx, sy) && !Cartography.exploredAt(mask, sx, sy) && Cartography.exploredAt(predicted, sx, sy)) {
            return {start, route, newlyRevealed:[sx,sy], far:Scene.towns()[8], expectedFog:Cartography.encode(predicted)};
          }
        }
        continue;
      }
      for (const [dx, dy] of directions) {
        const nx = x + dx, ny = y + dy, i = index(nx, ny);
        if (visited.has(i) || !dry(nx, ny) || world.occ.has(i) ||
          movementTile(nx, ny) || !movementClear(x, y, nx, ny)) continue;
        visited.add(i);
        queue.push({at:[nx,ny], route:[...route,[nx,ny]]});
      }
    }
    throw Error('No five-tile foot route toward unexplored land from '+start+' in region '+region);
  });
}

async function expectWalkedFog(frame, expectedFog) {
  expect(await frame.evaluate(() => Cartography.encode(__bw.CMap.visual().mask))).toEqual(expectedFog);
}

async function driveCheckedTiles(frame, start, route, run = false) {
  // Record every tile inside the scene while native joystick input follows
  // the prepared route.
  const trail = await frame.evaluateHandle(() => {
    const visited = [];
    function record() {
      const [x,y] = Scene.pos(), previous = visited.at(-1);
      if (!previous || x !== previous[0] || y !== previous[1]) visited.push([x,y]);
    }
    let animation;
    function tick() {
      record();
      animation = requestAnimationFrame(tick);
    }
    tick();
    return () => {
      cancelAnimationFrame(animation);
      record();
      return visited;
    };
  });
  await drivePath(frame, route, run);
  const visited = await trail.evaluate(finish => finish());
  await trail.dispose();
  expect(visited).toEqual([start, ...route]);
  expect(await position(frame)).toEqual(route.at(-1));
}

async function mapSamples(frame, points) {
  const image = frame.locator('#view .cmap-frame img');
  await expect(image).toBeVisible();
  const chart = await image.evaluate(async image => {
    await image.decode();
    return { src: image.currentSrc, size: Scene.size, width: image.naturalWidth, height: image.naturalHeight };
  });
  expect([chart.width, chart.height]).toEqual(chart.size);
  expect(chart.src).toMatch(/^data:image\/png;base64,/);
  // Check the displayed raster itself. WebKit can return an empty readback from
  // a second world-sized canvas even when this decoded PNG is fully opaque.
  const pixels = PNG.sync.read(Buffer.from(chart.src.split(',')[1], 'base64'));
  expect([pixels.width, pixels.height]).toEqual(chart.size);
  return points.map(([x,y]) => {
    expect(x >= 0 && y >= 0 && x < pixels.width && y < pixels.height).toBe(true);
    const index = 4 * (y * pixels.width + x);
    return Array.from(pixels.data.subarray(index,index+4));
  });
}

async function showWorldMap(frame) {
  await openTab(frame, 'map');
  const world = frame.locator('[data-a=cmapview][data-mode=world]');
  if (await world.getAttribute('aria-pressed') !== 'true') await world.click();
}

const black = [0, 0, 0, 255];

test('cartography · personal map puts Town, Region and World beside a full-height chart', async ({page},info)=>{
  const frame=await adventure(page),errors=observeErrors(page);
  await frame.evaluate(()=>{
    Object.assign(__bw.S.cartography.maps, {1:true,2:true});
    for(const site of Scene.cartographyCatalogue().filter(site=>site.r===1&&site.kind==='service'))
      (__bw.S.services||={})[site.id]=true;
  });
  await openTab(frame,'map');
  const map=frame.getByRole('region',{name:'Personal map'}),nav=map.getByRole('navigation',{name:'Map views'});
  const close=frame.locator('#view').getByRole('button',{name:'Close',exact:true});
  await expect(nav.getByRole('button',{name:'Region',exact:true})).toHaveAttribute('aria-pressed','true');
  for(const [name,alt] of [['Town','Tallyport town chart'],['World','Chart of Brasswake'],['Region','Tallyport regional chart']]) {
    const button=nav.getByRole('button',{name,exact:true});
    await button.focus();
    await button.press('Enter');
    await expect(button).toBeFocused();
    await expect(nav.locator('button[aria-pressed=true]')).toHaveCount(1);
    await expect(map.getByRole('heading')).toHaveCount(0);
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(map.getByRole('img',{name:alt,exact:true})).toBeVisible();
    const metric=await map.getByRole('img',{name:alt,exact:true}).evaluate(img=>{
      const {a,b,c,d}=new DOMMatrix(getComputedStyle(img).transform);
      return {east:Math.hypot(a,b),south:Math.hypot(c,d),dot:a*c+b*d,northX:-c};
    });
    expect(metric.east).toBeCloseTo(1,5);
    expect(metric.south).toBeCloseTo(1,5);
    expect(metric.dot).toBeCloseTo(0,5);
    expect(metric.northX).toBeGreaterThan(.6);
    const layout=await map.evaluate(map=>{
      const panel=map.closest('#view').getBoundingClientRect(),chart=map.querySelector('.cmap-frame').getBoundingClientRect();
      const rail=map.querySelector('nav').getBoundingClientRect();
      return {inset:chart.top-panel.top,bottom:panel.bottom-chart.bottom,railGap:chart.left-rail.right,
        visible:chart.height/panel.height,overflow:map.scrollWidth-map.clientWidth};
    });
    expect(layout.inset).toBeLessThan(20);
    expect(layout.bottom).toBeGreaterThanOrEqual(-1);
    expect(layout.railGap).toBeGreaterThanOrEqual(5);
    expect(layout.overflow).toBeLessThanOrEqual(1);
    expect(layout.visible).toBeGreaterThan(.72);
    if(name==='World') {
      await expect(nav.locator('.cmap-place')).toHaveCount(0);
      const labelsAboveMarks=await map.locator('.cmap-town').evaluateAll(pins=>pins.every(pin=>{
        const label=pin.querySelector('span').getBoundingClientRect();
        return pin.contains(document.elementFromPoint(label.x+label.width/2,label.y+label.height/2));
      }));
      expect(labelsAboveMarks).toBe(true);
    }
    await screenshot(page,info,'personal-map-'+name.toLowerCase());
  }
  await frame.locator('#view select[data-cmap-region]').selectOption('2');
  await expect(map.getByRole('img',{name:'Brackwater regional chart'})).toBeVisible();
  await expect.poll(()=>frame.locator('#view').evaluate(node=>node.scrollTop)).toBe(0);
  if(info.project.use.hasTouch) {
    await page.setViewportSize({width:390,height:720});
    await expect(map.getByRole('img',{name:'Brackwater regional chart'})).toBeVisible();
    await close.tap({trial:true});
    await screenshot(page,info,'personal-map-portrait');
    await page.setViewportSize({width:844,height:390});
  } else {
    await page.setViewportSize({width:390,height:720});
    const compact=await map.evaluate(map=>{
      const panel=map.closest('#view');
      const right=Math.max(...[...map.querySelectorAll('nav button')].map(button=>button.getBoundingClientRect().right));
      return {overflow:panel.scrollWidth-panel.clientWidth,rail:right,
        chart:map.querySelector('.cmap-frame').getBoundingClientRect().left};
    });
    expect(compact.overflow).toBeLessThanOrEqual(1);
    expect(compact.chart).toBeGreaterThan(compact.rail);
    await screenshot(page,info,'personal-map-narrow');
  }
  await close.click();
  await expect(frame.locator('#minimap')).toBeVisible();
  await expect(frame.locator('#view')).toBeHidden();
  expect(errors).toEqual([]);
});

test('cartography · zoomed markers set waypoints and the destination directory filters and sorts', async ({page}, info) => {
  const frame=await adventure(page), errors=observeErrors(page);
  // The art fixture can load on Reid beside the nursery. Walk onto Quay Street before charting the route.
  const street=await frame.evaluate(()=>Geography.fromTownSurvey(1,321,931));
  await drivePath(frame,[street],false);
  await expect.poll(()=>position(frame)).toEqual(street);
  const id=await frame.evaluate(()=>{
    __bw.S.cartography.maps[1]=true;
    const dojo=Scene.cartographyCatalogue().find(site=>site.r===1&&site.type==='dojo');
    (__bw.S.services||={})[dojo.id]=true;
    return dojo.id;
  });
  if(!info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  await openTab(frame,'map');
  await frame.getByRole('button',{name:'Town',exact:true}).click();
  const chart=frame.locator('#view .cmap-frame'), viewport=chart.locator('.cmap-viewport');
  const image=chart.locator('img'), originalWidth=(await image.boundingBox()).width;
  await chart.getByRole('button',{name:'Zoom in'}).click();
  await expect(chart).toHaveClass(/cmap-expanded/);
  const windowSize=await frame.evaluate(()=>[innerWidth,innerHeight]);
  const expanded=await chart.boundingBox();
  expect(expanded.width).toBeCloseTo(windowSize[0],0);
  expect(expanded.height).toBeCloseTo(windowSize[1],0);
  const firstZoom=(await image.boundingBox()).width;
  expect(firstZoom).toBeGreaterThanOrEqual(originalWidth);
  const zoomIn = chart.getByRole('button',{name:'Zoom in'});
  for(let i=0;i<3;i++) await zoomIn.click();
  await expect(zoomIn).toBeDisabled();
  expect((await image.boundingBox()).width).toBeGreaterThan(firstZoom);
  await expect.poll(()=>viewport.evaluate(n=>n.scrollLeft)).toBeGreaterThan(0);
  const dojo=chart.locator(`.cmap-service[data-id="${id}"]`);
  await expect(dojo).toHaveCount(1);
  await dojo.scrollIntoViewIfNeeded();
  if(info.project.use.hasTouch)await dojo.tap();else await dojo.click();
  const card=chart.locator('.cmap-popover');
  await expect(card).toContainText(await dojo.getAttribute('aria-label'));
  const besidePin = () => chart.evaluate(el => {
    const pin = el.querySelector('[data-a=cmapmark][aria-expanded=true]').getBoundingClientRect();
    const box = el.querySelector('.cmap-popover').getBoundingClientRect();
    const xGap = Math.max(pin.left-box.right, box.left-pin.right, 0);
    const yGap = Math.max(pin.top-box.bottom, box.top-pin.bottom, 0);
    return Math.hypot(xGap, yGap);
  });
  await expect.poll(besidePin).toBeLessThanOrEqual(8);
  await viewport.evaluate(el => {
    const pin = el.querySelector('[aria-expanded=true]').getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    el.scrollBy(pin.x > rect.x + rect.width / 2 ? 25 : -25, 0);
  });
  await expect.poll(besidePin).toBeLessThanOrEqual(8);
  await expect(card.getByRole('button',{name:'Set waypoint',exact:true})).toBeInViewport({ratio:1});
  await card.getByRole('button',{name:'Set waypoint',exact:true}).click();
  const waypoint=card.getByRole('button',{name:'Clear waypoint',exact:true});
  await expect(waypoint).toHaveAttribute('aria-pressed','true');
  await expect(dojo).toHaveClass(/waypoint/);
  expect(await frame.evaluate(()=>__bw.S.cartography.waypoint?.id)).toBe(id);
  await screenshot(page,info,'map-zoom-and-waypoint');
  await waypoint.click();
  await expect(card.getByRole('button',{name:'Set waypoint',exact:true})).toHaveAttribute('aria-pressed','false');
  expect(await frame.evaluate(()=>__bw.S.cartography.waypoint)).toBeNull();
  await chart.getByRole('button',{name:'Done',exact:true}).click();
  const search=frame.getByRole('searchbox',{name:'Search destinations'}), sort=frame.getByLabel('Sort destinations');
  const rows=frame.locator('.cmap-directory li:not([hidden])');
  await search.fill('dojo');
  await expect(rows).toHaveCount(1);
  await search.fill('zz-no-match');
  await expect(frame.getByText('No destinations match.')).toBeVisible();
  await search.fill('');
  // The Cartography unit test covers complete ordering, ties and all search labels.
  const displayed = await rows.evaluateAll(results=>results.map(row=>({name:row.dataset.name,type:row.dataset.type})));
  expect(displayed.length).toBeGreaterThan(2);
  await sort.selectOption('reverse');
  await expect(rows.first()).toHaveAttribute('data-name',displayed.at(-1).name);
  await expect(rows.last()).toHaveAttribute('data-name',displayed[0].name);
  await sort.selectOption('type');
  const types=[...new Set(displayed.map(row=>row.type))].sort((a,b)=>a.localeCompare(b));
  expect(types.length).toBeGreaterThan(1);
  await expect(rows.first()).toHaveAttribute('data-type',types[0]);
  await expect(rows.last()).toHaveAttribute('data-type',types.at(-1));
  await screenshot(page,info,'map-destination-directory');
  if(!info.project.use.hasTouch){
    await page.setViewportSize({width:1280,height:800});
    await zoomIn.click();
    await dojo.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
    await expect.poll(besidePin).toBeLessThanOrEqual(8);
    await screenshot(page,info,'map-zoom-and-waypoint-desktop');
    await chart.getByRole('button',{name:'Done',exact:true}).click();
  }
  const recorded=await frame.evaluate(()=>{
    const publicIds=new Set(Scene.cartographyCatalogue().map(site=>site.id));
    const spot=Scene.sites().find(site=>site.r===1&&site.kind==='poi'&&!publicIds.has(site.id));
    if(!spot)throw Error('Missing a recorded landmark fixture');
    (__bw.S.poi||={})[spot.id]=1;
    return spot.id;
  });
  await frame.getByRole('button',{name:'Region',exact:true}).click();
  const recordedWaypoint=frame.locator(`.cmap-directory [data-a=cmapwaypoint][data-id="${recorded}"]`);
  await recordedWaypoint.click();
  await frame.locator('#view .pclose').click();
  const route=await frame.evaluate(()=>__bw.CMap.guide());
  expect(route).toMatchObject({target:{id:recorded},at:[expect.any(Number),expect.any(Number)]});
  expect(errors).toEqual([]);
});

test('cartography · local charts resolve roof outlines and protect undiscovered ground', async ({ page }, info) => {
  const errors=observeErrors(page), frame=await adventure(page);
  const sample=await frame.evaluate(()=>{
    const dojo=Scene.debug().world.blds.find(b=>b.r===1&&b.townLandmark==='dojo');
    const bounds=[dojo.x,dojo.y,dojo.x+dojo.w,dojo.y+dojo.h];
    const mask=Cartography.createMask();
    const hidden=Scene.townChart(bounds,mask,{},0);
    const surveyed=Scene.townChart(bounds,mask,{1:true},0);
    Cartography.reveal(mask,dojo.x+6,dojo.y+4);
    const explored=Scene.townChart(bounds,mask,{},1);
    const {mask:actual}=__bw.CMap.visual();
    for(const [x,y] of [[320,930],[305,933],[335,920]])Cartography.reveal(actual,x,y);
    __bw.S.cartography.maps[1]=true;
    for(const s of Scene.cartographyCatalogue().filter(s=>s.kind==='service'&&s.r===1)) {
      (__bw.S.services||={})[s.id]=true;
    }
    return {hidden,surveyed,explored,w:dojo.w,h:dojo.h};
  });
  const png=url=>PNG.sync.read(Buffer.from(url.split(',')[1],'base64'));
  const hidden=png(sample.hidden),surveyed=png(sample.surveyed),explored=png(sample.explored);
  expect(hidden.width/sample.w).toBeGreaterThanOrEqual(8);
  expect(hidden.height/sample.h).toBe(hidden.width/sample.w);
  // Sample the northern corner outside the dojo's curved footprint and the roof centre.
  const rgb=(image,x,y)=>[...image.data.subarray(4*(y*image.width+x),4*(y*image.width+x)+3)];
  expect(rgb(hidden,1,1)).toEqual([0,0,0]);
  const cx=Math.floor(hidden.width/2),cy=Math.floor(hidden.height/2);
  expect(rgb(hidden,cx,cy)).toEqual([0,0,0]);
  expect(rgb(explored,1,1)).not.toEqual(rgb(explored,cx,cy));
  expect(rgb(surveyed,cx,cy)).not.toEqual([0,0,0]);
  expect(rgb(surveyed,cx,cy).reduce((a,b)=>a+b)).toBeLessThan(rgb(explored,cx,cy).reduce((a,b)=>a+b));
  const mini=await frame.evaluate(()=>{
    const canvas=document.querySelector('#minimap canvas'),ctx=canvas.getContext('2d'),scale=canvas.width/44;
    const {drawImage,arc,fillRect}=ctx,marks=[];
    let ground,hero;
    ctx.drawImage=function(...args){ground=this.getTransform();return drawImage.apply(this,args);};
    ctx.arc=function(x,y,r,...args){if(Math.abs(r-scale*1.55)<.001)hero=[x,y];return arc.call(this,x,y,r,...args);};
    ctx.fillRect=function(x,y,w,h){if(this.fillStyle==='#efe0b6')marks.push([x+w/2,y+h/2]);return fillRect.call(this,x,y,w,h);};
    try{Scene.debug().draw();}finally{ctx.drawImage=drawImage;ctx.arc=arc;ctx.fillRect=fillRect;}
    const {P}=Scene.debug();
    const project=(x,y)=>new DOMPoint(x+.5,y+.5).matrixTransform(ground);
    const player=project(P.fx,P.fy),sites=Scene.cartographyCatalogue().filter(s=>s.kind==='service');
    const visible=sites.map(s=>project(s.x,s.y)).filter(p=>p.x>4&&p.x<canvas.width-4&&p.y>4&&p.y<canvas.height-4);
    return {axes:[ground.a,ground.b,ground.c,ground.d].map(n=>n/scale),heroError:Math.hypot(hero[0]-player.x,hero[1]-player.y),
      serviceErrors:visible.map(p=>Math.min(...marks.map(([x,y])=>Math.hypot(x-p.x,y-p.y))))};
  });
  mini.axes.forEach((n,i)=>expect(n).toBeCloseTo([1,1,-1,1][i]*Math.SQRT1_2,5));
  expect(mini.heroError).toBeLessThan(.01);
  expect(mini.serviceErrors.length).toBeGreaterThan(2);
  for(const error of mini.serviceErrors)expect(error).toBeLessThan(.01);
  await frame.locator('#minimap').screenshot({path:info.outputPath('detailed-minimap.png')});
  await openTab(frame,'map');
  await frame.getByRole('button',{name:'Town',exact:true}).click();
  const chart=frame.locator('.cmap-frame');
  await expect(chart.locator('.cmap-service svg').first()).toBeVisible();
  const orientation=await chart.evaluate(chart=>{
    const layer=chart.querySelector('.cmap-layer').getBoundingClientRect(),sites=Scene.cartographyCatalogue();
    const marks=[...chart.querySelectorAll('.cmap-service')].map(button=>{
      const site=sites.find(site=>site.id===button.dataset.id);
      return {x:parseFloat(button.style.left)*layer.width/100,y:parseFloat(button.style.top)*layer.height/100,
        world:[site.x,site.y]};
    });
    return marks.slice(1).map(p=>{
      const screen=[p.x-marks[0].x,p.y-marks[0].y],world=p.world.map((n,i)=>n-marks[0].world[i]);
      const flat=[world[0]-world[1],world[0]+world[1]].map(n=>n*Math.SQRT1_2);
      return {agreement:(screen[0]*flat[0]+screen[1]*flat[1])/(Math.hypot(...screen)*Math.hypot(...flat)),
        scale:Math.hypot(...screen)/Math.hypot(...flat)};
    });
  });
  expect(orientation.length).toBeGreaterThan(2);
  for(const {agreement,scale} of orientation){
    expect(agreement).toBeCloseTo(1,3);
    expect(scale/orientation[0].scale).toBeCloseTo(1,2);
  }
  await expect(chart.locator('.cmap-north')).toBeVisible();
  await chart.screenshot({path:info.outputPath('detailed-town-chart.png')});
  if(info.project.use.hasTouch) {
    await page.setViewportSize({width:390,height:720});
    await expect(chart.locator('.cmap-service svg').first()).toBeVisible();
    await chart.getByRole('button',{name:'Zoom in'}).tap({trial:true});
    await screenshot(page,info,'town-chart-portrait');
  }
  expect(errors).toEqual([]);
});

test('cartography · the dungeon map reveals surveyed stairs and routes on the current floor', async ({page},info)=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const detail=await frame.evaluate(()=>{
    const m=Scene.debug().map,stairs=m.ents.find(e=>e.kind==='dtravel'&&m.discovered[e.y*m.w+e.x]);
    if(!stairs)throw Error('Missing surveyed entrance');
    return {factor:m.mini.width/m.w,unseen:m.discovered.indexOf(0),width:m.w,x:stairs.x,y:stairs.y,src:m.mini.toDataURL()};
  });
  const png=PNG.sync.read(Buffer.from(detail.src.split(',')[1],'base64'));
  expect(detail.factor).toBeGreaterThanOrEqual(4);
  const pixel=(x,y)=>[...png.data.subarray(4*(y*png.width+x),4*(y*png.width+x)+3)].join(',');
  const px=detail.unseen%detail.width,py=Math.floor(detail.unseen/detail.width);
  expect(pixel(px*detail.factor,py*detail.factor)).toBe('9,13,19');
  const inks=new Set();
  for(let yy=0;yy<detail.factor;yy++)for(let xx=0;xx<detail.factor;xx++)inks.add(pixel(detail.x*detail.factor+xx,detail.y*detail.factor+yy));
  expect(inks.size).toBeGreaterThan(2);
  const markers=await frame.evaluate(()=>{
    const {map,draw}=Scene.debug(),mini=document.querySelector('#minimap canvas');
    const entities=map.ents,discovered=map.discovered.slice();
    const tile=e=>e.y*map.w+e.x;
    const raster=()=>{ draw(); return mini.toDataURL(); };
    const hidden=raster();
    try {
      // Compare the real rotated minimap with and without unsurveyed entities.
      // Keep the terrain raster fixed to isolate the live marker layer.
      map.ents=entities.filter(e=>discovered[tile(e)]);
      const absent=raster();
      map.ents=entities;
      for(const e of entities)map.discovered[tile(e)]=1;
      return {hidden,absent,revealed:raster()};
    } finally {
      map.ents=entities;
      map.discovered.set(discovered);
      draw();
    }
  });
  expect(markers.hidden===markers.absent,'Unsurveyed entities leave no pixels on the minimap').toBe(true);
  expect(markers.revealed===markers.absent,'Surveying those tiles adds visible markers').toBe(false);
  await frame.locator('#minimap').screenshot({path:info.outputPath('detailed-dungeon-minimap.png')});
  if(!info.project.use.hasTouch)await page.setViewportSize({width:390,height:720});
  const stairs=await frame.evaluate(()=>{
    const m=Scene.dungeonChart(), e=m.ents.find(e=>e.kind==='dtravel'&&m.discovered[e.y*m.w+e.x]);
    const open=(x,y)=>m.discovered[y*m.w+x]&&!m.solid[y*m.w+x]&&!m.occ.has(y*m.w+x);
    const nav=Navigation.create(m.w,m.h,open);
    const starts=Array.from(m.discovered.entries()).filter(([i,seen])=>seen&&open(i%m.w,Math.floor(i/m.w)));
    const ends=(InteractionRules.faces(e)||[[e.x,e.y]]).flatMap(([x,y])=>[[x+1,y],[x-1,y],[x,y+1],[x,y-1]]);
    const start=starts.map(([i])=>[i%m.w,Math.floor(i/m.w)]).find(at=>
      Math.abs(e.x-at[0])+Math.abs(e.y-at[1])>=5&&ends.some(goal=>nav.route(at,goal)));
    if(!start)throw Error('No surveyed route to '+e.name);
    for(const actor of m.ents){actor.agg=0;actor.wander=0;}
    Scene.hop(...start);
    return {id:e.id,name:e.name};
  });
  await openTab(frame,'map');
  const chart=frame.locator('.dungeon-map'), pin=chart.locator(`[data-a=cmapmark][data-id="${stairs.id}"]`);
  await chart.getByRole('button',{name:'Zoom in'}).click();
  await expect(chart).toHaveAttribute('data-zoom','1');
  await pin.scrollIntoViewIfNeeded();
  if(info.project.use.hasTouch)await pin.tap();else await pin.click();
  const card=chart.getByRole('group',{name:'Selected map place'});
  await expect(card).toContainText(stairs.name);
  await card.getByRole('button',{name:'Set waypoint'}).click();
  await expect(pin).toHaveClass(/waypoint/);
  await screenshot(page,info,'zoomed-dungeon-floor-waypoint');
  await chart.getByRole('button',{name:'Done',exact:true}).click();
  await frame.getByRole('button',{name:'Return to dungeon'}).click();
  const step=await frame.evaluate(()=>{
    const step=Scene.dungeonChartGuide(), floor=Scene.dungeonChart();
    return {step, known:step?.at && !!floor.discovered[step.at[1]*floor.w+step.at[0]], surface:__bw.S.cartography.waypoint};
  });
  expect(step).toMatchObject({step:{id:stairs.id,name:stairs.name,at:[expect.any(Number),expect.any(Number)]},known:true,surface:null});
});

test('cartography routes from the Archive arrival without taking the ascent',async({page})=>{
  await page.goto('/__visual?scene=dungeon');
  await expect(page.locator('body')).toHaveAttribute('data-ready','dungeon',{timeout:45000});
  const frame=page.frames().find(f=>f.url().includes('visual_test=1'));
  const arrival=await frame.evaluate(()=>{
    __bw.DP.exit();
    __bw.DP.enter(8);
    __bw.DP.floor(2);
    const m=Scene.dungeonChart();
    for(const e of m.ents)if(['mon','keeper','guard'].includes(e.kind))Object.assign(e,{agg:0,wander:0,chase:0,alert:0});
    m.discovered.fill(1);
    const start=m.layout.up.landing.map(Math.round);
    Scene.hop(...start);
    return {start,lever:m.ents.find(e=>e.kind==='dlever').id};
  });
  await openTab(frame,'map');
  const chart=frame.locator('.dungeon-map');
  await chart.locator('[data-a=cmapmark][data-id="'+arrival.lever+'"]').click();
  await chart.getByRole('button',{name:'Set waypoint'}).click();
  await frame.getByRole('button',{name:'Return to dungeon'}).click();
  const route=await frame.evaluate(()=>{
    const floor=Scene.dungeonChart(), step=Scene.dungeonChartGuide();
    if(!step?.at)return {step};
    const start=Scene.pos();
    const goal=floor.chartRoute.path.at(-1);
    const lever=floor.ents.find(e=>e.id===step.id);
    return {step,start,adjacent:Math.max(...step.at.map((v,i)=>Math.abs(v-start[i])))===1,
      sameFloor:DungeonDiagonal.sameFloorStep(floor.layout.flights,start,step.at),
      reachesLever:Math.abs(goal[0]-lever.x)+Math.abs(goal[1]-lever.y)===1};
  });
  expect(route).toMatchObject({step:{id:arrival.lever,at:[expect.any(Number),expect.any(Number)]},
    start:arrival.start,adjacent:true,sameFloor:true,reachesLever:true});
  await drivePath(frame,[route.step.at],false);
  expect(await frame.evaluate(()=>({floor:__bw.DG.f,position:Scene.pos()}))).toEqual({floor:2,position:route.step.at});
});

test('cartography · stepping into a surface tile charts it before the next footstep', async ({page}) => {
  const frame=await openCartographer(page, 'Quarterdeck Cartographer');
  await pausePatrols(frame);
  const witness=await frame.evaluate(()=>{
    const {world,movementTile,movementClear}=Scene.debug();
    const mask=__bw.CMap.visual().mask, [cx,cy]=Scene.pos();
    for(let y=cy-4;y<=cy+4;y++)for(let x=cx-4;x<=cx+4;x++){
      if(movementTile(x,y)||!movementClear(x,y,x,y)||world.t[y*world.w+x]===4)continue;
      for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]]){
        const tx=x+dx,ty=y+dy;
        if(movementTile(tx,ty)||!movementClear(x,y,tx,ty)||world.t[ty*world.w+tx]===4)continue;
        const from=mask.slice();
        Cartography.reveal(from,x,y);
        const expected=from.slice();
        if(Cartography.reveal(expected,tx,ty))return {start:[x,y],end:[tx,ty],stop:[x+.58*dx,y+.58*dy],
          before:Cartography.encode(from),after:Cartography.encode(expected)};
      }
    }
    throw Error('No clear surface tile expands the chart within one short step');
  });
  await frame.evaluate(start=>Scene.hop(...start),witness.start);
  await expect.poll(()=>position(frame)).toEqual(witness.start);
  await expectWalkedFog(frame,witness.before);
  const count=await frame.evaluate(()=>__bw.S.mv||0);
  await drivePath(frame,[witness.stop],false);
  expect(await position(frame)).toEqual(witness.end);
  expect(await frame.evaluate(()=>__bw.S.mv||0)).toBe(count);
  await expectWalkedFog(frame,witness.after);
});

test('cartography · walking reveals the actual fog raster and persists by character', async ({ page }, info) => {
  const reopen = prepareMapReopen(page);
  const waypoint = {id:'stairs1'};
  const errors = observeErrors(page), frame = await openCartographer(page, 'Harbour Cartographer',
    {supporting:'Supporting Cartographer', waypoint});
  const {start, route, newlyRevealed, far, expectedFog} = await fogWalk(frame);
  await showWorldMap(frame);
  const [local, before, remote] = await mapSamples(frame, [start, newlyRevealed, far]);
  expect(local).not.toEqual(black);
  expect(local[3]).toBe(255);
  expect(before).toEqual(black);
  expect(remote).toEqual(black);
  const exploredPointInView = await frame.locator('#view .cmap-frame img').evaluate((image, [x, y]) => {
    const layer=image.parentElement.getBoundingClientRect(),panel=document.querySelector('#view').getBoundingClientRect();
    const css=getComputedStyle(image),matrix=css.transform==='none'?new DOMMatrix():new DOMMatrix(css.transform);
    const tile=new DOMPoint((x+.5)*parseFloat(css.width)/image.naturalWidth,(y+.5)*parseFloat(css.height)/image.naturalHeight).matrixTransform(matrix);
    const screenX=layer.left+(parseFloat(css.left)||0)+tile.x;
    const screenY=layer.top+(parseFloat(css.top)||0)+tile.y;
    return screenX >= panel.left && screenX <= panel.right && screenY >= panel.top && screenY <= panel.bottom;
  }, start);
  expect(exploredPointInView, 'The world chart initially shows the explored ground around the player').toBe(true);
  await screenshot(page, info, 'cartography-fog');
  await openTab(frame, 'world');
  await driveCheckedTiles(frame, start, route, true);
  await expectWalkedFog(frame, expectedFog);
  await showWorldMap(frame);
  const [revealed, stillRemote] = await mapSamples(frame, [newlyRevealed, far]);
  expect(revealed).not.toEqual(black);
  expect(revealed[3]).toBe(255);
  expect(stillRemote).toEqual(black);

  await action(frame, 'charactersettings', '#nav').click();
  await action(frame, 'export').click();
  const code = await frame.locator('#savebox').inputValue();
  const exported = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  const world = exported.worlds[exported.world], walked = world.slots[world.cur];
  expect(walked.pos).toEqual(route.at(-1));
  expect(walked.cartography.explored.length).toBeGreaterThan(0);
  expect(walked.cartography.waypoint).toEqual(waypoint);
  await closeSheet(frame);

  await reopen(world.cur);
  await expect(page.locator('#hud')).toContainText('Harbour Cartographer');
  expect(await position(page)).toEqual(walked.pos);
  expect(await page.evaluate(() => __bw.CMap.snapshot().waypoint)).toEqual(waypoint);
  await showWorldMap(page);
  expect(await mapSamples(page, [newlyRevealed, far])).toEqual([revealed, black]);
  const support = world.slots[1];
  expect(support.name).toBe('Supporting Cartographer');
  expect(Cartography.exploredAt(Cartography.decode(support.cartography.explored), ...newlyRevealed)).toBe(false);
  expect(errors).toEqual([]);
});

test('cartography · eight real shops have reachable keepers and road signs read their approaches', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await adventure(page,{movingTraffic:true});
  const posts = await frame.evaluate(async () => {
    await Scene.preload(2);
    const { heights, variant } = Scene.townCatalogAudit().roadPost;
    const canvases = new Set();
    for (let mask=1; mask<16; mask++) {
      const directions = [0,1,2,3].filter(heading => mask & (1 << heading));
      canvases.add(variant(2,directions)?.c.toDataURL());
    }
    return { distinct:canvases.size, missing:canvases.has(undefined), north:heights[3], east:heights[1] };
  });
  expect(posts.distinct).toBe(15);
  expect(posts.missing).toBe(false);
  expect(posts.north).toBeLessThan(posts.east);
  const result = await frame.evaluate(() => {
    const { world: m } = Scene.debug(), cardinal = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    // A mobile actor can reserve this square. Both the real route planner and
    // the arrival validator must still accept the exact registered ground.
    const dry = (x,y) => {
      const i=y*m.w+x, at=[x,y];
      if(m.solid[i]||m.t[i]===4||!m.cartography.navigator.route(at,at,[],1))return false;
      const safe=Scene.safePosition(at,m.reg[i]);
      return safe[0]===x&&safe[1]===y;
    };
    const regions = Array.from({ length: 8 }, (_, n) => n + 1);
    const shops = regions.map(r => {
      const b = m.blds.find(b => b.r === r && b.cartographer);
      const keeper = m.ents.find(e => e.r === r && e.kind === 'cartographer');
      const chart = m.ents.find(e => e.r === r && e.kind === 'regionchart');
      if (!b || !keeper || !chart) return { r, missing: true };
      const approach = Scene.spots()['cartographer' + r];
      const doors = b.plan.doors.some(d => [d.outside, d, d.inside].every(p => dry(b.x + p.x, b.y + p.y)));
      const route = new Set([approach.join()]), queue = [approach];
      for (let i = 0; i < queue.length; i++) for (const [dx, dy] of cardinal) {
        const x = queue[i][0] + dx, y = queue[i][1] + dy, id = [x, y].join();
        if (x < b.x || x >= b.x + b.w || y < b.y || y >= b.y + b.h || route.has(id) || !dry(x, y)) continue;
        route.add(id);
        queue.push([x, y]);
      }
      return { r, doors, linked: keeper.x >= b.x && keeper.x < b.x + b.w && keeper.y >= b.y && keeper.y < b.y + b.h,
        accessible: cardinal.some(([x, y]) => route.has([keeper.x + x, keeper.y + y].join())),
        chart: chart.name, sign: Scene.cartographyCatalogue().some(p => p.kind === 'service'
          && p.type === 'cartographer' && p.building === b && p.door === b.plan.doors[0]) };
    });
    const sign = m.ents.find(e => e.kind === 'roadsign' && e.r === 1 && Scene.cartographySign(e).length >= 2);
    const labels = sign && Scene.cartographySign(sign).filter(arm => arm.direction !== 'Here').map(arm => {
      const target=m.cartography.named.get(arm.id).at;
      const approach=m.cartography.navigator.route([sign.x,sign.y],target,m.cartography.ferryLinks);
      const [x,y]=arm.arrow, tile=m.t[y*m.w+x];
      const dx=x-sign.x, dy=y-sign.y;
      const bearing=Math.abs(dx)>Math.abs(dy) ? (dx>0?'East':'West') : (dy>0?'South':'North');
      return {name:arm.name,direction:arm.direction,
        consistent:!!approach && dry(x,y) && [2,3,6].includes(tile) && bearing===arm.direction &&
          Number.isFinite(arm.angle) && Math.hypot(dx,dy)>=2};
    });
    const sites = Scene.cartographyCatalogue();
    const validDestination = site => {
      const [x,y]=site.at,i=y*m.w+x;
      if(dry(x,y))return true;
      // A hunt pin can keep its recorded location while current traffic
      // blocks the approach. The real waypoint must still route to dry ground
      // in that region. All registered approaches must remain structurally dry.
      if(site.kind!=='hunt'||m.solid[i]||m.t[i]===4||!m.occ.has(i))return false;
      const start=cardinal.map(([dx,dy])=>[x+dx,y+dy]).find(at=>dry(...at));
      const route=start&&Scene.cartographyRoute(site.id,start);
      return !!route?.adjusted&&route.target.r===site.r&&dry(...route.target.at);
    };
    const hunt=sites.find(d=>d.id==='hunt:5:L5a');
    if(!hunt)throw Error('Missing Dragon Roost hunt destination');
    const [hx,hy]=hunt.at,key=hy*m.w+hx;
    const previous=m.occ.get(key),animal=m.ents.find(e=>e.kind==='mon'&&e.wander);
    const keeper=m.ents.find(e=>e.kind==='cartographer'&&!e.wander);
    if(!animal||!keeper)throw Error('Missing mobile animal or staffed map shop in the live world');
    let moving,fixed,fixedRerouted;
    try{
      m.occ.set(key,animal);
      moving=dry(hx,hy);
      m.occ.set(key,keeper);
      fixed=dry(hx,hy);
      fixedRerouted=validDestination(hunt);
    }finally{if(previous)m.occ.set(key,previous);else m.occ.delete(key);}
    return { shops, traffic:{moving,fixed,fixedRerouted}, sign: sign && { r: sign.r, name: sign.name, x: sign.x, y: sign.y }, labels,
      missingGateways: regions.filter(r => !['town', 'stairs'].every(kind => sites.some(d => d.r === r && d.kind === kind)) ||
        !['shop', 'civic'].every(prefix => sites.some(d => d.r === r && d.id === prefix + r))),
      leaks: sites.filter(d => !Cartography.isPublicDestination(d) || d.secret || /^(dlore|dsecret|lair|home)/.test(d.id)),
      blocked: sites.filter(d => !validDestination(d)).map(d => d.id) };
  });
  expect(result.shops).toHaveLength(8);
  for (const shop of result.shops) {
    expect(shop, `Region ${shop.r}`).toMatchObject({ doors: true, linked: true, accessible: true, sign: true });
    expect(shop.chart).toContain('wall chart');
  }
  expect(result.missingGateways).toEqual([]);
  expect(result.leaks).toEqual([]);
  expect(result.blocked).toEqual([]);
  expect(result.traffic).toEqual({moving:true,fixed:false,fixedRerouted:true});
  expect(result.labels.length).toBeGreaterThan(0);
  for (const label of result.labels) expect(label.consistent, label.name).toBe(true);
  await standBy(frame, 'roadsign', result.sign, true);
  await expect(frame.locator('#sheet h2')).toHaveText(result.sign.name);
  for (const label of result.labels) await expect(frame.locator('#sheet li').filter({ hasText: label.name })).toContainText(label.direction);
  await screenshot(page, info, 'cartography-road-sign');
  expect(errors).toEqual([]);
});

test('cartography · the eight interactive charts have reachable wall planes and open from their art', async ({page})=>{
  test.setTimeout(120000);
  const errors=observeErrors(page),frame=await adventure(page);
  for(let r=1;r<=8;r++){
    const title=await frame.evaluate(r=>{
      const e=Scene.find(o=>o.r===r&&o.kind==='regionchart');
      const mount=e?.mapWallChart?.regionChartMount;
      if(mount?.chart!==e||e.solid)throw Error('No interactive wall mount in region '+r);
      Scene.hop(e.x,e.y);
      return e.name;
    },r);
    await frame.waitForFunction(r=>{
      const e=Scene.find(o=>o.r===r&&o.kind==='regionchart');
      return Scene.debug().viewSettled&&e?.rendered?.polygon?.length===4&&
        Number.isFinite(Scene.debug().interactionDistance(e));
    },r,{timeout:40000});
    const position=await frame.evaluate(r=>{
      const e=Scene.find(o=>o.r===r&&o.kind==='regionchart'),{zoom}=Scene.debug();
      return {x:e.rendered.polygon.reduce((n,p)=>n+p[0],0)*zoom/4,
        y:e.rendered.polygon.reduce((n,p)=>n+p[1],0)*zoom/4};
    },r);
    await frame.locator('#stage').click({position});
    await expect(frame.locator('#sheet h2')).toHaveText(title);
    await frame.evaluate(()=>__bw.ACT.closesheet());
    await expect(frame.locator('#sheet')).toBeHidden();
  }
  await standBy(frame,'atlasdisplay',{r:8});
  await frame.waitForFunction(()=>{
    const e=Scene.find(e=>e.kind==='atlasdisplay');
    return Scene.debug().viewSettled&&e?.rendered?.polygon?.length===4&&
      Number.isFinite(Scene.debug().interactionDistance(e));
  });
  const atlas=await frame.evaluate(()=>{
    const {polygon:p}=Scene.find(e=>e.kind==='atlasdisplay').rendered,{zoom}=Scene.debug();
    return {x:p.reduce((n,q)=>n+q[0],0)*zoom/4,y:p.reduce((n,q)=>n+q[1],0)*zoom/4,
      diagonal:Math.abs(p[1][1]-p[0][1])>4&&Math.abs(p[3][1]-p[0][1])>4};
  });
  expect(atlas.diagonal).toBe(true);
  await frame.locator('#stage').click({position:{x:atlas.x,y:atlas.y}});
  await expect(frame.locator('#say .say-name b')).toHaveText('Grand Atlas of Brasswake');
  await expect(frame.locator('#say')).toBeVisible();
  expect(errors).toEqual([]);
});

test('cartography · consulting the shop chart sets a safe waypoint without spending or revealing', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await openCartographer(page, 'Chart Reader');
  await pausePatrols(frame);
  await standBy(frame, 'cartographer', { r: 1 }, true);
  await expect(frame.locator('#sheet h2')).toHaveText('Cartographer');
  const before = await frame.evaluate(() => {
    const { S, A } = __bw;
    const {world} = Scene.debug();
    const dock = PersonalBoats.launchDocks.find(dock => dock.region === 1 && !dock.bodyId);
    const fleet = [];
    function moor(id, owner) {
      const berth = BoatRoutes.availableBerths(world, dock, fleet)[0];
      if (!berth) throw Error('No free Tallyport berth for chart boat ' + id);
      const [x,y,a,b] = berth;
      fleet.push({world:A.world,hull:'coastal-skiff',dock:1,x,y,heading:0,land:[a,b],id,owner});
    }
    moor(41, S.uid);
    moor(42, S.uid + '-other-character');
    S.boats = {serial:42,active:null,fleet};
    return {gold:S.gold,explored:__bw.CMap.snapshot().explored,journal:S.fieldJournal??null};
  });
  await action(frame, 'cmapchart', '#sheet').click();
  await expect(frame.locator('#sheet h2')).toHaveText('Tallyport wall chart');
  await expect(frame.locator('#sheet .cmap-frame img')).toBeVisible();
  await expect(frame.locator('#sheet')).toContainText('on foot, by ferry, or under sail');
  await expect(action(frame, 'cmaptravel', '#sheet')).toHaveCount(0);
  await expect(action(frame, 'cmapatlastravel', '#sheet')).toHaveCount(0);
  const obscured = await frame.locator('#sheet .cmap-destinations li').evaluateAll(rows => rows.flatMap(row => {
    const label = row.querySelector('b'), button = row.querySelector('button').getBoundingClientRect();
    const text = document.createRange();
    text.selectNodeContents(label);
    const overlaps = [...text.getClientRects()].some(rect => rect.left < button.right && rect.right > button.left &&
      rect.top < button.bottom && rect.bottom > button.top);
    return overlaps ? [label.textContent] : [];
  }));
  expect(obscured, 'Waypoint buttons leave destination names readable').toEqual([]);
  const originalDestinations = await frame.evaluate(() => Scene.cartographyCatalogue().filter(d => d.r === 1).map(d => d.id));
  const advertisedWaters = [
    'boat-dock:1',
    'water:meadow-pond', 'water:tallyport-river', 'water:tallyport-estuary',
    'camp-water:H1', 'camp-water:L1a',
    'pier-skerry', 'west-tallyport-shelf',
    'western-warm-current', 'western-outer-bank', 'western-weed-line', 'western-warm-shelf', 'western-canyon',
  ];
  const chartWaypoints = action(frame, 'cmapwaypoint', '#sheet');
  const listed = await chartWaypoints.evaluateAll(buttons => buttons.map(b => b.dataset.id));
  expect(listed).toEqual([...originalDestinations, ...advertisedWaters]);
  const ticket = await chartWaypoints.first().getAttribute('data-ticket');
  await frame.evaluate(ticket => {
    for (const id of ['personal-boat:41','personal-boat:42','reed-cove']) __bw.ACT.cmapwaypoint({id,ticket});
  },ticket);
  expect(await frame.evaluate(() => __bw.CMap.snapshot().waypoint)).toBeNull();
  await screenshot(page, info, 'cartography-free-shop-chart');
  await frame.locator('#sheet [data-a=cmapwaypoint][data-id="pier-skerry"]').click();
  await expect(frame.locator('#sheet')).toBeHidden();
  expect(await frame.evaluate(() => {
    const { explored, maps, waypoint } = __bw.CMap.snapshot();
    return {gold:__bw.S.gold,journal:__bw.S.fieldJournal??null,explored,maps,waypoint};
  })).toEqual({...before,maps:{},waypoint:{id:'pier-skerry'}});

  await standBy(frame, 'cartographer', { r: 1 }, true);
  await action(frame, 'cmapchart', '#sheet').click();
  await frame.locator('#sheet [data-a=cmapwaypoint][data-id=stairs1]').click();
  await expect(frame.locator('#sheet')).toBeHidden();
  const active = await frame.evaluate(() => {
    const m = Scene.debug().world, route = Scene.cartographyRoute('stairs1'), guide = __bw.CMap.guide();
    const state = __bw.CMap.snapshot();
    return { gold: __bw.S.gold, explored: state.explored, maps: state.maps, target: state.waypoint,
      journal: __bw.S.fieldJournal??null,
      dry: route.path.every(([x, y]) => !m.solid[y * m.w + x] && m.t[y * m.w + x] !== 4),
      end: route.path.at(-1), destination: route.target.at, next: route.path[1], guide };
  });
  expect(active).toMatchObject({ ...before, maps: {}, target: { id: 'stairs1' }, dry: true, end: active.destination });
  expect(active.guide.name).toContain('Bilge Vaults');
  expect(active.guide.distance).toBeGreaterThan(3);
  await drivePath(frame, [active.next], false);
  await expect.poll(() => position(frame)).toEqual(active.next);
  await frame.waitForFunction(() => !Scene.traveling());
  expect(await frame.evaluate(() => __bw.CMap.guide().distance)).toBeLessThan(active.guide.distance);
  await screenshot(page, info, 'cartography-ground-waypoint');
  await openTab(frame, 'map');
  await expect(frame.locator('#view [data-a=cmapmark][data-id="personal-boat:41"]')).toHaveCount(1);
  await expect(frame.locator('#view [data-id="personal-boat:42"]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('cartography · buying a map charges once and only permits local regional travel', async ({ page }) => {
  const reopen = prepareMapReopen(page);
  const errors = observeErrors(page), frame = await openCartographer(page, 'Survey Reader');
  await pausePatrols(frame);
  await frame.evaluate(() => { __bw.S.gold = 599; });
  const original = await standBy(frame, 'cartographer', { r: 1 }, true);
  const buy = action(frame, 'cmapbuy', '#sheet');
  await expect(buy).toBeDisabled();
  const poor = await buy.evaluate(button => ({ ...button.dataset }));
  await frame.evaluate(ticket => __bw.ACT.cmapbuy(ticket), poor);
  expect(await frame.evaluate(() => __bw.S.gold)).toBe(599);
  await closeSheet(frame);

  await frame.evaluate(() => { __bw.S.gold = 1000; });
  await standBy(frame, 'cartographer', { r: 1 }, true);
  await expect(buy).toContainText('600 gold');
  const ticket = await buy.evaluate(button => ({ ...button.dataset }));
  await buy.click();
  await expect(frame.locator('#sheet')).toContainText('Map owned by this character');
  await frame.evaluate(ticket => __bw.ACT.cmapbuy(ticket), ticket);
  expect(await frame.evaluate(() => ({ gold: __bw.S.gold, maps: __bw.S.cartography.maps })))
    .toEqual({ gold: 400, maps: { 1: true } });
  await closeSheet(frame);
  // Ownership of a second region is deliberately present. It still grants no travel from here.
  await frame.evaluate(() => { __bw.S.cartography.maps[2] = true; });
  await openTab(frame, 'bag');
  const bag=frame.locator('#view .bag-items');
  await expect(bag.locator('button.cell[data-a=bagregionalmap][data-k="1"]')).toHaveAccessibleName('Tallyport map');
  await expect(bag.locator('button.cell[data-a=bagregionalmap][data-k="3"]')).toHaveCount(0);
  await bag.locator('button.cell[data-a=bagregionalmap][data-k="2"]').click();
  await expect(frame.locator('#sheet h2')).toHaveText('Brackwater map');
  await frame.getByRole('button',{name:'Read map',exact:true}).click();
  await expect(frame.locator('#view .cmap-place')).toHaveText('Brackwater');
  await expect(action(frame, 'cmaptravel', '#view')).toHaveCount(0);
  await frame.evaluate(() => __bw.ACT.cmaptravel({ id: 'stairs2' }));
  expect(await position(frame)).toEqual(original);

  await frame.locator('#view [data-cmap-region]').selectOption('1');
  const arrival = await frame.evaluate(() => Scene.cartographyCatalogue().find(d => d.id === 'stairs1').at);
  await frame.locator('#view [data-a=cmaptravel][data-id=stairs1]').click();
  await expect.poll(() => position(frame)).toEqual(arrival);
  expect(await frame.evaluate(() => {
    const stored = JSON.parse(localStorage.getItem('brasswake.acct.v10'));
    const world = stored.worlds[stored.world], s = world.slots[world.cur];
    return { at: s.pos, region: s.region, gold: s.gold, owns: s.cartography.maps[1], surface: !Scene.inDungeon() };
  })).toEqual({ at: arrival, region: 1, gold: 400, owns: true, surface: true });
  await reopen();
  expect(await page.evaluate(() => ({ at: Scene.pos(), gold: __bw.S.gold, owns: __bw.S.cartography.maps[1] })))
    .toEqual({ at: arrival, gold: 400, owns: true });
  expect(errors).toEqual([]);
});

async function installAtlasCottage(frame, home) {
  const outside = await standBy(frame, 'myhome', { hid: home.id }, true);
  await expect(frame.locator('#sheet h2').first()).toHaveText(home.name);
  await action(frame, 'cmapinstall', '#sheet').click();
  await expect(frame.locator('#sheet')).toBeHidden();
  expect(await frame.evaluate(() => ({ home: __bw.A.atlas.homeId, entities: Scene.ents().filter(e => e.kind === 'homeatlas').length })))
    .toEqual({ home: home.id, entities: 1 });
  return outside;
}

async function enterAtlasCottage(frame, home) {
  const entrance = await frame.evaluate(id => {
    const b = Scene.debug().world.blds.find(b => b.home?.id === id);
    const x = b.x + b.room.door;
    return { door: [x, b.y + b.h], path: [[x, b.y + b.h - 1], [x, b.y + b.h - 2], [x, b.y + 1]] };
  }, home.id);
  await frame.evaluate(([x, y]) => Scene.hop(x, y), entrance.door);
  expect(await position(frame)).toEqual(entrance.door);
  await driveCheckedTiles(frame, entrance.door, entrance.path);
  expect(await frame.evaluate(home => Scene.cartographyInsideHome(home), home)).toBe(true);
  return entrance.path.at(-1);
}

test('cartography · the Grand Atlas is a single installed household feature gated per character', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await openCartographer(page, 'Atlas Reader',
    {supporting:'Supporting Atlas Reader'});
  await pausePatrols(frame);
  await frame.evaluate(() => {
    __bw.S.gold = 31500;
    for (let r = 1; r <= 7; r++) __bw.S.cartography.maps[r] = true;
  });
  await standBy(frame, 'cartographer', { r: 1 }, true);
  await expect(action(frame, 'cmapbuyatlas', '#sheet')).toHaveCount(0);
  await closeSheet(frame);
  await standBy(frame, 'cartographer', { r: 8 }, true);
  const buy = action(frame, 'cmapbuyatlas', '#sheet');
  await expect(buy).toBeDisabled();
  await expect(frame.locator('#sheet')).toContainText('Collect all eight regional maps');
  const early = await buy.evaluate(button => ({ ...button.dataset }));
  await frame.evaluate(ticket => __bw.ACT.cmapbuyatlas(ticket), early);
  expect(await frame.evaluate(() => __bw.S.gold)).toBe(31500);
  await closeSheet(frame);
  await frame.evaluate(() => { __bw.S.cartography.maps[8] = true; });
  await standBy(frame, 'cartographer', { r: 8 }, true);
  await expect(buy).toHaveText('Buy atlas · 30,000 gold');
  const buyTicket = await buy.evaluate(button => ({ ...button.dataset }));
  await buy.click();
  await expect(frame.locator('#sheet')).toContainText('Your household owns the atlas');
  await frame.evaluate(ticket => __bw.ACT.cmapbuyatlas(ticket), buyTicket);
  expect(await frame.evaluate(() => ({ gold: __bw.S.gold, owned: __bw.A.atlas.owned, installed: __bw.A.atlas.homeId,
    entity: !!Scene.find(e => e.kind === 'homeatlas') }))).toEqual({ gold: 1500, owned: true, installed: null, entity: false });
  await closeSheet(frame);
  await openTab(frame, 'bag');
  const atlasItem=frame.locator('#view .bag-items button.cell[data-a=baggrandatlas]');
  await expect(atlasItem).toHaveCount(1);
  await atlasItem.click();
  await expect(frame.locator('#sheet h2')).toHaveText('Grand Atlas of Brasswake');
  await expect(frame.locator('#sheet')).toContainText('Unplaced household chart table');
  await expect(action(frame,'cmapatlastravel','#sheet')).toHaveCount(0);
  await screenshot(page,info,'bag-unplaced-grand-atlas');
  await closeSheet(frame);
  await openTab(frame, 'world');

  const home = await addAtlasCottage(frame);
  const outside = await installAtlasCottage(frame, home);
  await openTab(frame, 'bag');
  await expect(atlasItem).toHaveCount(0);
  await expect(frame.locator('#view [data-atlas-custody]')).toHaveText('Grand Atlas of Brasswake · Installed at '+home.name);
  await screenshot(page,info,'bag-installed-atlas-custody');
  await openTab(frame, 'world');
  await openTab(frame, 'map');
  await expect(action(frame, 'cmapatlastravel', '#view')).toHaveCount(0);
  await frame.evaluate(() => __bw.ACT.cmapatlastravel({ id: 'town8' }));
  expect(await position(frame)).toEqual(outside);
  await openTab(frame, 'world');

  const atlasInterior = await enterAtlasCottage(frame, home);
  await expect(frame.locator('#toast [role=status]')).toHaveCount(0);
  await screenshot(page, info, 'cartography-atlas-installed');
  await frame.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind === 'homeatlas')));
  await expect(frame.locator('#sheet h2')).toHaveText('Grand Atlas of Brasswake');
  await frame.locator('#sheet [data-cmap-region]').selectOption('8');
  const travel = frame.locator('#sheet [data-a=cmapatlastravel][data-id=town8]');
  const atlasTicket = await travel.evaluate(button => ({ ...button.dataset }));
  const standing = await position(frame);

  // A still-open ticket cannot authorize travel from the yard or with missing character maps.
  await frame.evaluate(({ outside, atlasTicket }) => { Scene.hop(...outside); __bw.ACT.cmapatlastravel(atlasTicket); }, { outside, atlasTicket });
  expect(await position(frame)).toEqual(outside);
  await frame.evaluate(({ standing, atlasTicket }) => {
    Scene.hop(...standing);
    delete __bw.S.cartography.maps[8];
    __bw.ACT.cmapatlastravel(atlasTicket);
  }, { standing, atlasTicket });
  expect(await position(frame)).toEqual(standing);
  await frame.evaluate(() => { __bw.S.cartography.maps[8] = true; });
  await travel.click();
  const target = await frame.evaluate(() => Scene.cartographyCatalogue().find(d => d.id === 'town8').at);
  await expect.poll(() => position(frame)).toEqual(target);
  await frame.evaluate(ticket => __bw.ACT.cmapatlastravel({ ...ticket, id: 'town2' }), atlasTicket);
  expect(await position(frame)).toEqual(target);

  await action(page, 'charactersettings', '#nav').click();
  await action(page, 'reset').click();
  await page.getByRole('button', { name: /Supporting Atlas Reader/ }).click();
  await waitForSavedCharacter(page);
  await page.evaluate(({ tile, home }) => {
    Scene.hop(...tile);
    if (!Scene.cartographyInsideHome(home)) throw Error('Supporting character is outside the installed house');
    __bw.HOST.interact(Scene.find(e => e.kind === 'homeatlas'));
  }, { tile: atlasInterior, home });
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(page.locator('#toast')).toContainText('Collect all eight');
  expect(errors).toEqual([]);
});

test('cartography · a waypoint leads to a real ferry and completes after the island foot leg', async ({ page }, info) => {
  const errors = observeErrors(page), frame = await adventure(page);
  // Start charting from Quay Street after leaving the nursery contact tile.
  const street = await frame.evaluate(() => Geography.fromTownSurvey(1,321,931));
  await drivePath(frame,[street],false);
  await expect.poll(() => position(frame)).toEqual(street);
  const setup = await frame.evaluate(() => {
    __bw.S.cartography.maps[2] = true;
    const route = Scene.cartographyRoute('town2');
    if (!route?.boarding || route.path.length < 5) throw Error('No usable initial ferry route');
    const approach = route.path.slice(-4);
    Scene.hop(...approach[0]);
    return { approach, crossing: route.boarding };
  });
  expect(await position(frame)).toEqual(setup.approach[0]);
  await openTab(frame, 'map');
  await frame.locator('#view [data-cmap-region]').selectOption('2');
  await frame.locator('#view [data-a=cmapwaypoint][data-id=town2]').click();
  await openTab(frame, 'world');
  expect(await frame.evaluate(() => __bw.CMap.guide().boarding)).toEqual(setup.crossing);
  for (const tile of setup.approach.slice(1)) await nativeStep(frame, tile);
  const board = await frame.evaluate(({ route, side }) => {
    const e = Scene.find(e => e.kind === 'ferry' && e.route === route && e.side === side);
    const { cam, zoom } = Scene.debug();
    const [x,y]=Scene.projectGround(e.x+.5,e.y+.5);
    return {guide:__bw.CMap.guide(), tile:[e.x,e.y], screen:{x,y:y-4*zoom}};
  }, setup.crossing);
  expect(board.guide).toMatchObject({ at: board.tile, distance: 0, name: 'Board the ferry to Brackwater' });
  await expect(frame.locator('#toast [role=status]')).toHaveCount(0);
  await screenshot(page, info, 'cartography-ferry-waypoint');
  await frame.locator('#stage').click({ position: board.screen });
  const crossing = action(frame, 'ferryboard', '#say');
  await expect(crossing).toHaveText('Board for Brackwater');
  await crossing.click();
  await expect.poll(() => frame.evaluate(() => Scene.region())).toBe(2);
  const after = await frame.evaluate(() => ({ guide: __bw.CMap.guide(), state: __bw.S.cartography.waypoint }));
  expect(after.state).toEqual({ id: 'town2' });
  expect(after.guide.name).toBe('Brackwater');
  expect(after.guide.boarding).toBeFalsy();
  expect(after.guide.distance).toBeGreaterThan(0);
  const final = await frame.evaluate(() => {
    const { path } = Scene.cartographyRoute('town2');
    Scene.hop(...path.at(-2));
    return path.slice(-2);
  });
  expect(await position(frame)).toEqual(final[0]);
  await nativeStep(frame, final[1]);
  await expect.poll(() => frame.evaluate(() => __bw.S.cartography.waypoint)).toBeNull();
  expect(await frame.evaluate(() => __bw.CMap.guide())).toBeNull();
  expect(errors).toEqual([]);
});

test('cartography · the Map Room waypoint stays visible and turns in place on the walk outside',async({page},info)=>{
  const errors=observeErrors(page),frame=await adventure(page);
  await standBy(frame,'cartographer',{r:1},true);
  await action(frame,'cmapchart','#sheet').click();
  await frame.locator('#sheet [data-a=cmapwaypoint][data-id=stairs1]').click();
  await expect(frame.locator('#sheet')).toBeHidden();
  const path=await frame.evaluate(()=>{
    const {world}=Scene.debug(),room=world.blds.find(b=>b.cartographer && b.r===1);
    const path=Scene.cartographyRoute('stairs1').path;
    const exit=path.findIndex(([x,y])=>x<room.x || x>=room.x+room.w || y<room.y || y>=room.y+room.h);
    if(exit<1)throw Error('Route must start inside the Map Room and leave it');
    // Scope arrow position, angle and label to a single completed overlay pass.
    const ctx=document.querySelector('#stage canvas.over').getContext('2d');
    const previous={fill:ctx.fill,fillText:ctx.fillText,clearRect:ctx.clearRect},samples=[];
    let sample;
    ctx.clearRect=function(...args){
      const p=Scene.debug().P;
      sample={at:[p.fx,p.fy],time:performance.now()};
      samples.push(sample);
      return previous.clearRect.call(this,...args);
    };
    ctx.fill=function(...args){
      if(sample && this.fillStyle==='#a5e5f4'){
        const m=this.getTransform(),scale=Math.hypot(m.a,m.b);
        sample.arrow={x:m.e/scale,y:m.f/scale,angle:Math.atan2(m.b,m.a)};
        const step=__bw.CMap.guide();
        if(step?.at){
          const origin=Scene.projectGround(sample.at[0]+.5,sample.at[1]+.5);
          const target=Scene.projectGround(step.at[0]+.5,step.at[1]+.5);
          sample.aim=Math.atan2(target[1]-origin[1],target[0]-origin[0]);
        }
      }
      return previous.fill.call(this,...args);
    };
    ctx.fillText=function(text,x,y,...args){
      if(sample && this.fillStyle==='#d1eff3')sample.label=String(text);
      return previous.fillText.call(this,text,x,y,...args);
    };
    window.waypointTrace={samples,restore(){Object.assign(ctx,previous);}};
    return path.slice(0,exit+4);
  });
  async function captureGuide(name){
    await screenshot(page,info,name);
    const {x,y}=await frame.evaluate(()=>waypointTrace.samples.findLast(s=>s.arrow).arrow);
    const bounds=await frame.locator('#stage canvas.over').boundingBox();
    const image=PNG.sync.read(await page.screenshot({clip:{
      x:Math.round(bounds.x+x)-10,y:Math.round(bounds.y+y)-10,width:21,height:21
    }}));
    let cyan=0;
    for(let i=0;i<image.data.length;i+=4){
      const [r,g,b]=image.data.subarray(i,i+3);
      if(Math.abs(r-165)<8 && Math.abs(g-229)<8 && Math.abs(b-244)<8)cyan++;
    }
    expect(cyan,'Cyan compass ink remains visible above the composited game HUD').toBeGreaterThan(5);
  }
  await frame.waitForFunction(()=>waypointTrace.samples.some(s=>s.arrow && s.label));
  await captureGuide('waypoint-inside-map-room');
  try{
    await drivePath(frame,path,false);
    await expect.poll(()=>position(frame)).toEqual(path.at(-1));
    expect(await frame.evaluate(()=>Scene.outdoors())).toBe(true);
    await captureGuide('waypoint-outside-map-room');
    const samples=await frame.evaluate(()=>waypointTrace.samples.filter(s=>s.time>waypointTrace.samples.find(s=>s.arrow).time));
    const arrows=samples.map(s=>s.arrow).filter(Boolean);
    const range=values=>Math.max(...values)-Math.min(...values);
    expect(arrows.length).toBeGreaterThan(12);
    expect(samples.every(s=>s.arrow && s.label?.includes('Bilge Vaults')),'Every drawn movement frame retains the waypoint and name').toBe(true);
    const drift=Math.hypot(range(arrows.map(a=>a.x)),range(arrows.map(a=>a.y)));
    expect(drift,'Compass anchor drift in CSS pixels across the Map Room door and corners').toBeLessThan(1);
    const arc=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
    const turns=samples.slice(1).filter((s,i)=>{
      const last=samples[i];
      return s.time-last.time<250 && Math.abs(arc(s.aim,last.arrow.angle))>.25;
    });
    expect(turns.length,'Route needs a real turn').toBeGreaterThan(1);
    expect(turns.some(s=>Math.abs(arc(s.arrow.angle,s.aim))>.07),'The needle paints intermediate headings').toBe(true);
    for(const s of turns){
      const previous=samples[samples.indexOf(s)-1].arrow.angle;
      expect(Math.abs(arc(s.aim,s.arrow.angle))).toBeLessThanOrEqual(Math.abs(arc(s.aim,previous))+.02);
      expect(arc(s.arrow.angle,previous)*arc(s.aim,previous)).toBeGreaterThanOrEqual(-.02);
    }
    const traffic=await frame.evaluate(()=>{
      const {world}=Scene.debug(),path=Scene.cartographyRoute('stairs1').path;
      const [x,y]=path[1],cell=y*world.w+x,cache=world.cartography.guide;
      // Simulate the one-frame reservation a walking resident makes when crossing a path.
      if(world.occ.has(cell))throw Error('Route fixture must start clear');
      world.occ.set(cell,{kind:'resident',wander:2,tx:x,ty:y});
      try{
        const g=__bw.CMap.guide();
        return {same:cache===world.cartography.guide,ready:!!g?.at && !g.waiting};
      }finally{world.occ.delete(cell);}
    });
    expect(traffic).toEqual({same:true,ready:true});
    await frame.evaluate(()=>{
      const {world}=Scene.debug(),[x,y]=Scene.pos();
      const ring=[[x+1,y],[x-1,y],[x,y+1],[x,y-1]].map(([i,j])=>j*world.w+i);
      const saved=ring.map(i=>world.solid[i]);
      ring.forEach(i=>{world.solid[i]=1;});
      waypointTrace.reopen=()=>ring.forEach((i,n)=>{world.solid[i]=saved[n];});
    });
    await frame.waitForFunction(()=>waypointTrace.samples.at(-1)?.label?.includes('Finding route') && waypointTrace.samples.at(-1)?.arrow);
    expect(await frame.evaluate(()=>__bw.S.cartography.waypoint)).toEqual({id:'stairs1'});
    await captureGuide('waypoint-waiting-for-route');
    await frame.evaluate(()=>waypointTrace.reopen());
    await frame.waitForFunction(()=>waypointTrace.samples.at(-1)?.label?.includes('tiles') && waypointTrace.samples.at(-1)?.arrow);
    if(info.project.name==='phone-chromium'){
      await page.setViewportSize({width:390,height:720});
      await expect.poll(()=>frame.locator('#app').boundingBox()).toEqual({x:0,y:0,width:390,height:720});
      await frame.evaluate(()=>{waypointTrace.samples.length=0;});
      await frame.waitForFunction(()=>waypointTrace.samples.at(-1)?.arrow && waypointTrace.samples.at(-1)?.label?.includes('tiles'));
      expect(await frame.evaluate(()=>__bw.S.cartography.waypoint)).toEqual({id:'stairs1'});
      await captureGuide('waypoint-portrait-rotation');
      await page.setViewportSize({width:844,height:390});
      await expect.poll(()=>frame.locator('#app').boundingBox()).toEqual({x:0,y:0,width:844,height:390});
      expect(await frame.evaluate(()=>__bw.S.cartography.waypoint)).toEqual({id:'stairs1'});
    }
  }finally{await frame.evaluate(()=>{waypointTrace.reopen?.();waypointTrace.restore();});}
  expect(errors).toEqual([]);
});

// Import in an active game separately from the saved-slot reload. Each case
// keeps the ordinary cold-start budget and exercises a different save entry.
async function verifyInWorldBackup(page) {
  const waypoint = {id:'stairs1'};
  const errors = observeErrors(page), frame = await openCartographer(page, 'Backup Cartographer',
    {waypoint, supporting:'Supporting Backup Reader'});
  const {start, route, newlyRevealed, far, expectedFog} = await fogWalk(frame);
  await driveCheckedTiles(frame, start, route, true);
  await expectWalkedFog(frame, expectedFog);
  const savedAt = route.at(-1);
  await showWorldMap(frame);
  const [known, dark] = await mapSamples(frame, [newlyRevealed, far]);
  expect(known).not.toEqual(black);
  expect(known[3]).toBe(255);
  expect(dark).toEqual(black);

  await action(frame, 'charactersettings', '#nav').click();
  await action(frame, 'export').click();
  const code = await frame.locator('#savebox').inputValue();
  const exported = JSON.parse(Buffer.from(code, 'base64').toString('utf8'));
  const world = exported.worlds[exported.world], saved = world.slots[world.cur];
  expect(saved.pos).toEqual(savedAt);
  expect(saved.cartography.waypoint).toEqual(waypoint);
  expect(saved.cartography.explored.length).toBeGreaterThan(0);
  await closeSheet(frame);

  await openTab(frame, 'world');
  await openTab(frame, 'map');
  await action(frame, 'cmapclear', '#view').click();
  expect(await frame.evaluate(() => __bw.CMap.snapshot().waypoint)).toBeNull();
  await frame.evaluate(start => Scene.hop(...start), start);
  expect(await position(frame)).toEqual(start);

  await action(frame, 'charactersettings', '#nav').click();
  await action(frame, 'import', '#view').click();
  await frame.locator('#savebox').fill(code);
  await action(frame, 'doimport', '#sheet').click();
  await waitForSavedCharacter(page);
  await expect(frame.locator('#toast')).toContainText('Game loaded');
  await expect(frame.locator('#hud')).toContainText('Backup Cartographer');
  expect(await position(frame)).toEqual(savedAt);
  const restored = await frame.evaluate(() => __bw.CMap.snapshot());
  expect(restored.explored).toEqual(saved.cartography.explored);
  expect(restored.waypoint).toEqual(waypoint);
  await openTab(frame, 'world');
  await showWorldMap(frame);
  expect(await mapSamples(frame, [newlyRevealed, far])).toEqual([known, black]);

  // Use the normal character picker after import to verify personal fog.
  await action(page, 'charactersettings', '#nav').click();
  await action(page, 'reset').click();
  await page.getByRole('button', {name:/Supporting Backup Reader/}).click();
  await waitForSavedCharacter(page);
  expect(await position(page)).toEqual(start);
  expect(await page.evaluate(() => __bw.CMap.snapshot().waypoint)).toBeNull();
  await showWorldMap(page);
  expect(await mapSamples(page, [newlyRevealed])).toEqual([black]);
  expect(errors).toEqual([]);
}
module.exports = { verifyInWorldBackup };

test('cartography · a purchased and installed Grand Atlas restores through a saved slot', async ({ page }) => {
  // Budget for two saved-character loads plus the Atlas purchase, installation, and travel.
  test.setTimeout(90000);
  const reopen = prepareMapReopen(page);
  const errors = observeErrors(page), frame = await openCartographer(page, 'Atlas Save Reader');
  await pausePatrols(frame);
  await frame.evaluate(() => {
    __bw.S.gold = 31500;
    for (let r = 1; r <= 8; r++) __bw.S.cartography.maps[r] = true;
  });
  await standBy(frame, 'cartographer', { r: 8 }, true);
  const buy = action(frame, 'cmapbuyatlas', '#sheet');
  await expect(buy).toHaveText('Buy atlas · 30,000 gold');
  await buy.click();
  await expect(frame.locator('#sheet')).toContainText('Your household owns the atlas');
  await closeSheet(frame);

  const home = await addAtlasCottage(frame);
  await installAtlasCottage(frame, home);
  await enterAtlasCottage(frame, home);
  await frame.evaluate(() => __bw.HOST.interact(Scene.find(e => e.kind === 'homeatlas')));
  await expect(frame.locator('#sheet h2')).toHaveText('Grand Atlas of Brasswake');
  await frame.locator('#sheet [data-cmap-region]').selectOption('8');
  const travel = frame.locator('#sheet [data-a=cmapatlastravel][data-id=town8]');
  await travel.click();
  const target = await frame.evaluate(() => Scene.cartographyCatalogue().find(d => d.id === 'town8').at);
  await expect.poll(() => position(frame)).toEqual(target);

  await reopen();
  expect(await page.evaluate(() => ({ at: Scene.pos(), house: __bw.A.atlas.homeId, gold: __bw.S.gold, restored: !!Scene.find(e => e.kind === 'homeatlas') })))
    .toEqual({ at: target, house: home.id, gold: 1500, restored: true });
  await expect(page.locator('#hud')).toContainText('Atlas Save Reader');
  expect(errors).toEqual([]);
});

test('cartography · Ledger selection updates the play objective without changing the map waypoint',async({page},info)=>{
  test.setTimeout(120000);
  const errors=observeErrors(page);
  const phone=info.project.name.startsWith('phone');
  const press=locator=>phone?locator.tap():locator.click();
  const f=await openCartographer(page,'Ledger reader',{supporting:'Ledger scout',waypoint:{id:'stairs1'}});
  await dismissCoach(f);
  const hud=f.locator('#tracked-task');
  const original=await f.evaluate(()=>JSON.stringify(__bw.S.cartography?.waypoint));
  async function openTasks(){await press(f.getByRole('button',{name:'Journal',exact:true}));await press(f.getByRole('button',{name:'View tasks',exact:true}));}
  await openTasks();
  const group=f.locator('.task-group').filter({has:f.locator('summary',{hasText:'Town work'})});
  await expect(f.locator('#view')).not.toContainText(require('../../src/town_quests').forTown(8).title);
  await press(group.locator('summary'));
  const button=group.locator('button[data-a=tracktask]').first();
  const id=await button.getAttribute('data-id');
  const action=await button.locator('..').locator('b').innerText();
  await press(button);
  await expect(hud).toHaveAccessibleName('Current task. '+action+' · 0/3');
  await expect(hud.locator('.tracked-action')).toHaveText('Speak to Wex Carrow');
  expect(await f.evaluate(()=>__bw.S.trackedTask)).toBe(id);
  expect(await f.evaluate(()=>__bw.A.slots[1].trackedTask)).toBeUndefined();
  expect(await f.evaluate(()=>JSON.stringify(__bw.S.cartography?.waypoint))).toBe(original);
  const saved=await f.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.acct.v10')));
  expect(JSON.stringify(saved)).toContain('"trackedTask":"'+id+'"');
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#title [data-a=playslot][data-i="0"]').click();
  await waitForSavedCharacter(page);
  await expect(hud).toHaveAccessibleName('Current task. '+action+' · 0/3');
  await expect(hud.locator('.tracked-action')).toHaveText('Speak to Wex Carrow');
  const sizes=phone?[[390,720],[844,390],[720,320]]:[[1280,800]];
  const hitTargets={};
  for(const [i,[width,height]] of sizes.entries()){
    await page.setViewportSize({width,height});
    const centerHit=()=>hud.evaluate(e=>{
      const r=e.getBoundingClientRect();
      const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      return {target:hit ? (hit.id || hit.className || hit.tagName) : null, button:hit?.closest('button')?.id || null};
    });
    await expect.poll(centerHit).toMatchObject({button:'tracked-task'});
    hitTargets[width+'x'+height]=await centerHit();
    await expect.poll(()=>f.locator('#nav [data-t="bag"]').evaluate(e=>{
      const r=e.getBoundingClientRect();
      return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    })).toBe(true);
    await screenshot(page,info,'tracked-world-'+width+'x'+height);
    await openTasks();
    await expect(f.locator('.task-group[open]').first()).toContainText(action);
    if(i+1<sizes.length)await press(f.locator('#view .pclose'));
  }
  await info.attach('tracked-objective-center-hits',{body:JSON.stringify(hitTargets),contentType:'application/json'});
  await press(f.locator('#view .pclose'));
  await press(hud);
  const trackedRow=f.locator('#view [data-task-id="'+id+'"]');
  await expect(trackedRow).toContainText(action);
  await expect(trackedRow).toBeFocused();
  await press(trackedRow.getByRole('button',{name:'Untrack',exact:true}));
  await expect(trackedRow.getByRole('button',{name:'Track',exact:true})).toBeVisible();
  expect(await f.evaluate(()=>({tracked:__bw.S.trackedTask,waypoint:JSON.stringify(__bw.S.cartography?.waypoint)})))
    .toEqual({tracked:false,waypoint:original});
  const ranks=f.locator('.task-group').filter({has:f.locator('summary',{hasText:'Ranked bouts'})});
  await press(ranks.locator('summary'));
  await press(ranks.locator('[data-a=tracktask][data-id="dojo-return"]'));
  const entry=await f.evaluate(()=>{
    const room=Scene.debug().world.blds.find(b=>b.r===1 && b.townLandmark==='dojo'),door=room.plan.doors[0];
    const at=p=>[room.x+p.x,room.y+p.y];
    Scene.hop(...at(door.outside));
    return {inside:at(door.inside),target:Scene.taskDestination({kind:'master',region:1})};
  });
  expect(entry.target).toEqual(entry.inside);
  await require('./dungeon-helper').walk(f,entry.inside,{steps:0,fixture:false},false);
  await expect.poll(()=>f.evaluate(()=>Scene.inHall())).toBe(1);
  expect(await f.evaluate(()=>{
    const master=Scene.find(e=>e.kind==='master'&&e.r===1);
    return JSON.stringify(Scene.taskDestination({kind:'master',region:1}))===JSON.stringify([master.x,master.y]);
  })).toBe(true);
  expect(await f.evaluate(()=>{
    const s=__bw.S;
    s.firstDay={version:1,stage:'done',dojoReturn:true,gulls:3};
    s.dj[1]={...s.dj[1],ranked:true};
    __bw.save();__bw.render();
    return s.trackedTask;
  })).toBe('dojo-return');
  await expect(hud).toContainText('1/8');
  await openTasks();
  await expect(f.locator('.task-group[open]').first()).toContainText('Challenge the master');
  const sponsors=f.locator('.task-group').filter({has:f.locator('summary',{hasText:'Trials'})});
  await press(sponsors.locator('summary'));
  for(const id of ['sponsor.hesper','sponsor.varrick'])
    await expect(sponsors.locator('[data-id="'+id+'"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('cartography · first-day count and pending speaker follow the same saved task',async({page},info)=>{
  test.setTimeout(120000);
  const f=await openCartographer(page,'Gull reader');
  const press=locator=>info.project.use.hasTouch?locator.tap():locator.click();
  await dismissCoach(f);
  const controls=await f.evaluate(()=>{
    const s=__bw.S,day=FirstDay.begin(s);
    s.gd=4;day.stage='hunt';day.gulls=0;day.directions=true;
    s.trackedTask='first-day';__bw.save();__bw.render();
    const tamsin=Scene.guideEnt()||Scene.find(e=>e.lessonRole==='tamsin');
    return {found:!!tamsin,pending:__bw.HOST.mark(tamsin)};
  });
  expect(controls).toEqual({found:true,pending:null});
  const hud=f.locator('#tracked-task');
  await expect(hud).toContainText('0/3');
  for(const count of [1,2,3]){
    const awarded=await f.evaluate(()=>{
      const gull=Scene.find(e=>FirstDay.gull(e));
      if(!gull)return false;
      const life={};
      const credited=FirstDay.victory(__bw.S,gull,life);
      const repeated=FirstDay.victory(__bw.S,gull,life);
      __bw.save();
      return credited&&!repeated;
    });
    expect(awarded).toBe(true);
    await expect(hud.locator('.tracked-progress')).toHaveText(count===3?'✓ 3/3':count+'/3');
  }
  await expect(hud).toContainText('Talk to Tamsin');
  await expect(hud).toContainText('✓ 3/3');
  await expect(f.locator('#say')).toBeVisible();
  await press(f.getByRole('button',{name:'Close conversation'}));
  await press(f.getByRole('button',{name:'Journal',exact:true}));
  await press(f.getByRole('button',{name:'View tasks',exact:true}));
  const selected=f.locator('.task-group').filter({has:f.locator('summary',{hasText:'Tracking'})});
  await expect(selected).toContainText('Harbor Gulls · ✓ 3/3');
  expect(await f.evaluate(()=>__bw.HOST.mark(Scene.guideEnt()||Scene.find(e=>e.lessonRole==='tamsin'))?.[0])).toBe('…');
  await screenshot(page,info,'completed-gull-step');
  await press(f.locator('#view .pclose'));
  await f.evaluate(()=>{
    const guide=Scene.guideEnt();
    if(!guide)throw Error('Missing the moving guide');
    __bw.HOST.interact(guide);
  });
  const reward=f.locator('#say [data-a=firstdayadvance]').filter({hasText:'Take the weapon and bread'});
  await expect(reward).toBeVisible();
  await press(reward);
  await expect(hud).toContainText('Equip the weapon');
  const equip=f.getByRole('button',{name:'Open my bag',exact:true});
  await expect(equip).toBeVisible();
  await press(equip);
  expect(await f.evaluate(()=>__bw.HOST.mark(Scene.guideEnt()))).toBeNull();
});

test('cartography · an overlapping pair keeps separate named conversation choices',async({page},info)=>{
  const f=await openCartographer(page,'Dock reader');
  await dismissCoach(f);
  const press=locator=>info.project.use.hasTouch?locator.tap():locator.click();
  const pair=await f.evaluate(()=>{
    const reid=Scene.find(e=>e.lessonRole==='reid'),tamsin=Scene.find(e=>e.lessonRole==='tamsin');
    if(!reid || !tamsin)throw Error('Missing dock contacts');
    // Arrange the intermittent overlap while retaining both real actor identities and interactions.
    reid.wander=0;reid.tx=null;
    Object.assign(tamsin,{x:reid.x,y:reid.y,fx:reid.x,fy:reid.y,wander:0,tx:null,venueId:reid.venueId});
    const m=Scene.debug().map;
    const near=[[0,1],[1,0],[-1,0],[0,-1]].map(([dx,dy])=>[reid.x+dx,reid.y+dy]).find(([x,y])=>!m.solid[y*m.w+x]&&m.t[y*m.w+x]!==4);
    Scene.hop(...near);
    return {reid:reid.name,tamsin:tamsin.name};
  });
  await f.waitForFunction(()=>Scene.debug().viewSettled);
  const feet=await f.evaluate(()=>{
    const e=Scene.find(e=>e.lessonRole==='reid');
    return Scene.projectGround(e.fx+.5,e.fy+.2);
  });
  const stage=f.locator('#stage'),position={x:feet[0],y:feet[1]};
  if(info.project.use.hasTouch)await stage.tap({position});else await stage.click({position});
  const choices=f.locator('#sheet-body');
  await expect(choices).toContainText('Talk to whom?');
  await expect(choices.getByRole('button',{name:pair.tamsin,exact:true})).toBeVisible();
  await press(choices.getByRole('button',{name:pair.reid,exact:true}));
  await expect(f.locator('#say')).toContainText(pair.reid);
});

test('cartography · collect a persisted corpse underneath Tamsin by tapping its feet',async({page},info)=>{
  const key='1:harbor-rat:0',x=1023,y=2075;
  const body={x,y,r:1,name:'Wharf Rat, dead',inst:{tpl:'b101',elite:false},
    loot:{meat:1,items:[],scrolls:[],mats:{}},until:Date.now()+300000};
  const f=await openCartographer(page,'Wharf reader',{fields:{pos:[x,y+1],surfaceBodies:{[key]:body}}});
  await dismissCoach(f);
  const point=await f.evaluate(key=>{
    const corpse=Scene.find(e=>e.bodyKey===key);
    if(!corpse)throw Error('Saved corpse was not restored');
    const guide=Scene.guidePut(corpse.x,corpse.y);
    if(guide.x!==corpse.x||guide.y!==corpse.y)throw Error('Fixture requires a shared reachable tile');
    return [corpse.x+.5,corpse.y+.2];
  },key);
  await f.waitForFunction(()=>Scene.debug().viewSettled);
  const feet=await f.evaluate(p=>Scene.projectGround(...p),point);
  const options={position:{x:feet[0],y:feet[1]}};
  const stage=f.locator('#stage'),collect=f.locator('[data-a=lootall]');
  if(info.project.use.hasTouch)await stage.tap(options);else await stage.click(options);
  await expect(collect).toBeVisible();
  if(info.project.use.hasTouch)await collect.tap();else await collect.click();
  expect(await f.evaluate(key=>!!__bw.S.surfaceBodies?.[key]?.loot?.meat,key)).toBe(false);
});
