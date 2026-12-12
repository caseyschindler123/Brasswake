const {chooseCreationAppearance}=require('./creation-helper');
const { test, expect } = require('@playwright/test');
const { observeErrors, playerFlow, screenshot } = require('./flow');
const { drivePath } = require('./movement');
const { MODULES, suitesFromEnvironment } = require('../ui-suites');
const selected = new Set(suitesFromEnvironment());
// Register the supplemental backup case ahead of the existing native shards.
if (selected.has('cartography')) test('cartography · in-world backup restore recovers fog and a waypoint', async ({ page }) => {
  await require('./cartography').verifyInWorldBackup(page);
});
for (const name of MODULES) if (selected.has(name)) require('./' + name);
if (selected.has('profession-curriculum')) require('./shared-sql-progression');
if (selected.has('first-day')) require('./shared-field-gameplay');

if(selected.has('canary'))test('release canary: boot, real SQL and device persistence',async({page})=>{
  // Allow both existing 45-second entry windows and the actions between them.
  test.setTimeout(120000);
  const errors=observeErrors(page),pending=new Set();
  let lastRequest=Date.now();
  page.on('request',request=>{pending.add(request);lastRequest=Date.now();});
  const finished=request=>{pending.delete(request);lastRequest=Date.now();};
  page.on('requestfinished',finished);
  page.on('requestfailed',finished);
  await page.goto('/index.html?visual_test=1');expect(await page.evaluate(()=>typeof window.Dev)).toBe('undefined');
  await expect(page.locator('#artload')).toBeHidden({timeout:45000});
  await page.locator('[data-a=newslot]').first().click();await chooseCreationAppearance(page,'Canary',"warrior");await page.locator('[data-a=begin]').click();
  await require('./intro-helper').skipArrival(page,'Canary');
  const position = () => page.evaluate(() => Scene.pos());
  const destination = await page.evaluate(() => {
    const [x, y] = Scene.pos(), { map } = Scene.debug();
    return [[x, y+1], [x-1, y], [x+1, y], [x, y-1]].find(([a, b]) => {
      const index = b * map.w + a;
      return a >= 0 && b >= 0 && a < map.w && b < map.h && !map.solid[index] && !map.occ.has(index);
    });
  });
  expect(destination, 'A safe tile next to the arrival point').toBeTruthy();
  await drivePath(page, [destination], false);
  await expect.poll(position).toEqual(destination);
  await page.locator('#nav [data-t=ledger]').click();const coach=page.locator('[data-a=coachok]');if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=lsub][data-s=sandbox]').click();await page.getByRole('button',{name:'Write SQL'}).click();await page.locator('#view #sql').fill('SELECT 42 AS canary');await page.locator('[data-a=conrun]').click();
  await expect(page.locator('#con-out td').first()).toHaveText('42');
  await page.locator('#nav [data-t=hero]').click();if(await coach.isVisible())await coach.click();
  await page.locator('[data-a=charactersettings]').click();await page.locator('[data-a=savenow]').click();
  await expect.poll(()=>pending.size===0&&Date.now()-lastRequest>=500).toBe(true);
  await page.reload();
  const slot = page.locator('[data-a=playslot]').first();
  await expect(slot).toContainText('Canary');
  await expect(page.locator('#title')).toBeVisible();
  await slot.click();
  // The picker stays visible before loading starts, even if the cover is still hidden.
  const restored = await page.waitForFunction(() => {
    const retry = document.querySelector('#picker-load [data-a=retryentry]:not([hidden]), #startup-retry:not([hidden])');
    if (retry) return { ready: false, error: retry.parentElement.querySelector('[role=status]')?.textContent };
    if (document.querySelector('#title')?.hidden && document.querySelector('#artload')?.hidden) return { ready: true };
    return false;
  }, undefined, { timeout: 45000, polling: 100 });
  expect(await restored.jsonValue(), 'Saved character finishes loading without a retry').toEqual({ ready: true });
  await expect(page.locator('#hud')).toContainText('Canary');
  await expect.poll(position).toEqual(destination);
  expect(errors).toEqual([]);
});

// Local tests use the installed SQL engine and local game fonts. The live test
// deliberately uses the real hosted dependencies without these substitutions.
test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({ contentType: 'text/css', body: '' }));
});

if (selected.has('smoke')) test('a player can create, query, navigate, export, import, and reload', async ({ page }, info) => {
  const errors = observeErrors(page);
  await page.waitForLoadState('networkidle');
  await page.goto('/index.html?visual_test=1');
  await playerFlow(page, info);
  expect(errors).toEqual([]);
});

const { SCENES } = require('../scope-policy');
const scenes = selected.has('scenes') ? process.env.BW_SCENES?JSON.parse(process.env.BW_SCENES):SCENES : selected.has('smoke') ? ['title', 'tallyport'] : [];
if(!Array.isArray(scenes)||scenes.some(s=>!SCENES.includes(s)))throw Error('Invalid scene selection');
if(selected.has('scenes')&&!scenes.length)throw Error('Selected scenes cannot be empty');
for (const scene of scenes) {
  test('visual scene: ' + scene, async ({ page }, info) => {
    const errors = observeErrors(page);
    const fixture = scene === 'grand-atlas' ? 'tallyport' : scene;
    await page.goto('/__visual?scene=' + fixture);
    await expect(page.locator('body')).toHaveAttribute('data-ready', fixture, { timeout: 45000 });
    const frame = page.frames().find(frame => frame.url().includes('visual_test=1'));
    expect(frame).toBeTruthy();
    await expect(frame.locator('#artload')).toBeHidden();
    const brokenImages = await frame.locator('img').evaluateAll(images =>
      images.filter(image => !image.complete || !image.naturalWidth).map(image => image.src));
    expect(brokenImages).toEqual([]);
    const layout = await frame.evaluate(() => ({ width: innerWidth, height: innerHeight,
      scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight }));
    expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width);
    expect(layout.scrollHeight).toBeLessThanOrEqual(layout.height);
    if (scene === 'title') await expect(frame.locator('#title h1')).toHaveText('Brasswake');
    else await expect(frame.locator('#stage canvas.game').first()).toBeAttached();
    if (scene === 'fight') await expect(frame.locator('#fight')).toBeVisible();
    if (scene === 'bag') {
      const bag = frame.getByRole('button', { name: 'Bag', exact: true });
      await expect(bag).toHaveAttribute('aria-current', 'page');
      await expect(frame.locator('#coach')).toBeHidden();
      await frame.locator('#view').getByRole('button', { name: 'Close', exact: true }).click();
      await expect(frame.locator('#stage')).toBeVisible();
      await expect(frame.locator('#coach')).toBeHidden();
      await bag.click();
      await expect(frame.locator('#view')).toBeVisible();
    }
    if (scene === 'paperdoll') await expect(frame.locator('#view .bag-worn canvas')).toBeVisible();
    if (scene === 'dungeon') expect(await frame.evaluate(() => Scene.inDungeon())).toBeTruthy();
    if (scene === 'dojo') expect(await frame.evaluate(() => Scene.inHall())).toBeTruthy();
    if (scene === 'grand-atlas') {
      const { addAtlasCottage } = require('./atlas-fixture');
      const home = await addAtlasCottage(frame);
      const inside = await frame.evaluate(home => {
        __bw.A.atlas = { owned: true, homeId: home.id };
        __bw.CMap.restore();
        const atlas = Scene.find(entity => entity.kind === 'homeatlas' && entity.hid === home.id);
        if (!atlas) throw Error('The installed Grand Atlas was not restored');
        Scene.load([atlas.x, atlas.y + 1], home.r);
        return Scene.cartographyInsideHome(home);
      }, home);
      expect(inside, 'Player has entered Atlas Cottage').toBe(true);
      const worldCanvas = frame.locator('#stage canvas.game').first();
      await expect(worldCanvas).toBeVisible();
      await frame.waitForFunction(() => Scene.debug().viewSettled &&
        !!Scene.find(entity => entity.kind === 'homeatlas')?.obj?.c);
      const painted = await frame.evaluate(async () => {
        const table = Scene.find(entity => entity.kind === 'homeatlas');
        const crop = table.obj.c;
        const screen = document.querySelector('#stage canvas.game');
        const pixels = crop.getContext('2d').getImageData(0, 0, crop.width, crop.height).data;
        const colors = new Set();
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] > 127)
          colors.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]);
        const proto = CanvasRenderingContext2D.prototype;
        const draw = proto.drawImage;
        const onStage = await new Promise(resolve => {
          const finish = value => { clearTimeout(deadline); proto.drawImage = draw; resolve(value); };
          const deadline = setTimeout(() => finish(false), 4000);
          proto.drawImage = function(image, ...args) {
            const result = draw.call(this, image, ...args);
            if (this.canvas === screen && image === crop) finish(true);
            return result;
          };
        });
        return { asset: CartographyArt.at[table.ok]?.f, onStage, colors: colors.size };
      });
      expect(painted.asset).toBe('cartography/atlas.webp');
      expect(painted.onStage, 'Installed Atlas crop painted to the visible world canvas').toBe(true);
      expect(painted.colors, 'Atlas crop has readable opaque artwork').toBeGreaterThan(32);
    }
    await screenshot(page, info, scene);
    if (scene === 'interior') {
      const id = await frame.evaluate(() => {
        const room = Scene.debug().world.blds.find(b => b.slot === 'palace' && b.r === 8);
        const door = room?.plan.doors.find(d => d.side === 'south') || room?.plan.doors[0];
        if (!door) throw Error('Missing Aldermoot palace entrance');
        Scene.load([room.x + door.inside.x, room.y + door.inside.y], room.r);
        return room.plan.id;
      });
      await frame.waitForFunction(id => {
        const { world, regionalBuildingCache, viewSettled } = Scene.debug();
        const room = world.blds.find(b => b.plan?.id === id);
        return viewSettled && Scene.region() === 8 && room?.inside && room.fa === 0 &&
          regionalBuildingCache().floor(room)?.width > 0;
      }, id);
      await screenshot(page, info, 'aldermoot-public-interior');
    }
    expect(errors).toEqual([]);
  });
}
