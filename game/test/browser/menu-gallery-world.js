'use strict';

const {expect} = require('@playwright/test');

async function openLane(page) {
  return page.evaluate(() => {
    const {world} = Scene.debug(), [cx, cy] = Scene.towns()[1];
    const free = (x, y) => world.seen[y * world.w + x] && !world.solid[y * world.w + x] &&
      !world.occ.has(y * world.w + x) && !world.ents.some(actor =>
        Math.abs(actor.x - x) < 1.5 && Math.abs(actor.y - y) < 1.5);
    for (let y = cy - 22; y <= cy + 22; y++) for (let x = cx - 28; x <= cx + 28; x++) {
      if ([0, 1, 2, 3, 4].every(dx => free(x + dx, y) && free(x + dx, y + 1) && free(x + dx, y + 2))) {
        Scene.hop(x, y + 2);
        return [x, y + 2];
      }
    }
    throw Error('No clear movement lane for world controls');
  });
}

const position = page => page.evaluate(() => Scene.pos());
const settled = page => page.waitForFunction(() => Scene.debug().viewSettled);
async function verifyStopped(page, point) {
  // Leave time for a wrongly retained direction to advance to the next tile.
  await page.waitForTimeout(580);
  expect(await page.evaluate(() => Scene.traveling())).toBe(false);
  expect(await position(page)).toEqual(point);
}

async function moveStick(page, stick, {cancel}) {
  const origin = await openLane(page);
  await settled(page);
  const {x, y, width, height} = await stick.boundingBox();
  const center = [x + width / 2, y + height / 2];
  if (cancel) await stick.evaluate(node => node.addEventListener('pointerdown', event => {
    node.dataset.matrixPointer = String(event.pointerId);
  }, {once: true}));
  await page.mouse.move(...center);
  await page.mouse.down();
  let stopped;
  try {
    await page.mouse.move(center[0] + Math.min(width, height) * .24, center[1]);
    await expect(stick).toHaveAttribute('data-mode', 'walk');
    await expect.poll(() => position(page)).not.toEqual(origin);
    if (cancel) {
      stopped = await stick.evaluate(node => {
        const point = Scene.pos();
        node.dispatchEvent(new PointerEvent('pointercancel', {pointerId: Number(node.dataset.matrixPointer)}));
        return point;
      });
      await expect(stick).toHaveAttribute('data-mode', 'rest');
    } else stopped = await position(page);
  } finally { await page.mouse.up(); }
  await expect(stick).toHaveAttribute('data-mode', 'rest');
  await verifyStopped(page, stopped);
}

async function moveKeys(page) {
  const origin = await openLane(page);
  await settled(page);
  await page.locator('body').evaluate(body => { body.tabIndex = -1; body.focus({preventScroll: true}); });
  const keys = ['ArrowRight', 'ArrowDown'];
  let stopped;
  try {
    for (const key of keys) await page.keyboard.down(key);
    await expect.poll(() => position(page)).not.toEqual(origin);
    stopped = await position(page);
  } finally { for (const key of keys) await page.keyboard.up(key); }
  await verifyStopped(page, stopped);
}

async function zoomWorld(page, info, pinch) {
  const origin = await openLane(page);
  await settled(page);
  const canvas = page.locator('#stage canvas.over');
  const box = await canvas.boundingBox();
  const anchor = [box.x + box.width / 2, box.y + box.height / 2];
  const {baseline, reference, initial} = await page.evaluate(() => {
    const {P, zoom} = Scene.debug(), reference = [P.fx + .5, P.fy + .5];
    return {baseline: zoom, reference, initial: Scene.projectGround(...reference)};
  });
  if (pinch) {
    const client = info.project.use.browserName === 'chromium' ? await page.context().newCDPSession(page) : null;
    if (client) {
      await client.send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
      const points = span => [-span, span].map((dx, index) => ({x: anchor[0] + dx, y: anchor[1], id: index + 1}));
      try {
        await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: points(18)});
        await client.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: points(49)});
        await expect.poll(() => page.evaluate(() => Scene.debug().zoom)).toBeGreaterThan(baseline);
      } finally {
        await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
        await client.detach();
      }
    } else {
      // WebKit supports single native taps through Playwright. Exercise the
      // same two-pointer DOM input path and report its emulation limit.
      await canvas.evaluate((node, [x, y]) => {
        function pointers(type, span) {
          [-span, span].forEach((dx, index) => node.dispatchEvent(new PointerEvent(type, {
            bubbles: true, pointerType: 'touch', pointerId: index + 1, clientX: x + dx, clientY: y,
          })));
        }
        pointers('pointerdown', 18);
        pointers('pointermove', 49);
        pointers('pointerup', 49);
      }, anchor);
    }
  } else {
    await page.mouse.move(...anchor);
    await page.keyboard.down('Control');
    try { await page.mouse.wheel(0, -120); }
    finally { await page.keyboard.up('Control'); }
  }
  await expect.poll(() => page.evaluate(() => Scene.debug().zoom)).toBeGreaterThan(baseline);
  const after = await page.evaluate(reference => ({zoom: Scene.debug().zoom,
    projected: Scene.projectGround(...reference)}), reference);
  const localAnchor = [anchor[0] - box.x, anchor[1] - box.y];
  const predicted = initial.map((px, index) => localAnchor[index] + (px - localAnchor[index]) * after.zoom / baseline);
  expect(Math.hypot(...after.projected.map((px, index) => px - predicted[index]))).toBeLessThan(5);
  await verifyStopped(page, origin);
}

async function testContact(page, registeredPage, closeRegisteredPage, touch) {
  const points = await page.evaluate(() => {
    const {world} = Scene.debug(), banker = Scene.find(actor => actor.kind === 'banker' && actor.r === 1);
    const bank = world.blds.find(building => building.plan.id === banker.venueId);
    function at(n) {
      return [[0,n],[0,-n],[n,0],[-n,0]].map(([dx,dy]) => [banker.x+dx, banker.y+dy]).find(([x,y]) =>
        x >= bank.x && y >= bank.y && x < bank.x+bank.w && y < bank.y+bank.h &&
        !world.solid[y*world.w+x] && !world.occ.has(y*world.w+x));
    }
    return {distant: at(3), close: at(1)};
  });
  async function tapBanker(at) {
    await page.evaluate(tile => Scene.hop(...tile), at);
    const projected = await page.waitForFunction(() => {
      const {viewSettled, cam, zoom} = Scene.debug();
      const body = Scene.find(actor => actor.kind === 'banker' && actor.r === 1)?.rendered;
      const bottom = body?.bottomY ?? body?.bottom;
      return viewSettled && Number.isFinite(body?.headX) && bottom > body.topY &&
        {x: (body.headX-cam.x)*zoom, y: ((body.topY+bottom)/2-cam.y)*zoom};
    });
    const position = await projected.jsonValue();
    await projected.dispose();
    const stage = page.locator('#stage');
    if (touch) await stage.tap({position});
    else await stage.click({position});
  }
  await tapBanker(points.distant);
  await expect(page.locator('#toast')).toContainText('Move closer to interact.');
  await verifyStopped(page, points.distant);
  await expect(registeredPage(page, 'services.bank')).toHaveCount(0);
  await tapBanker(points.close);
  const bank = registeredPage(page, 'services.bank');
  await expect(bank.getByRole('heading', {name: 'Bank', exact: true})).toBeVisible();
  expect(await page.evaluate(() => Scene.region())).toBe(1);
  // Canvas taps keep the normal short overlay click-through guard active.
  await page.waitForTimeout(470);
  await closeRegisteredPage(bank);
  await expect(bank).toHaveCount(0);
}

function worldCases({openGallery, registeredPage, closeRegisteredPage, writeSceneObservation}, historical) {
  return Object.entries(historical.M022.variants).map(([variant, expected]) => ({
    id: 'M022', variant,
    async run({page, info}) {
      info.setTimeout(90000);
      await openGallery(page);
      const coach = page.getByRole('button', {name: 'Got it', exact: true});
      if (await coach.isVisible()) await coach.click();
      const stick = page.getByRole('group', {name: 'Movement joystick'});
      await expect(stick).toHaveAttribute('aria-disabled', 'false');
      switch (variant) {
        case 'walk': await moveStick(page, stick, {cancel: false}); break;
        case 'cancel': await moveStick(page, stick, {cancel: true}); break;
        case 'keyboard': await moveKeys(page); break;
        case 'pinch': await zoomWorld(page, info, true); break;
        case 'trackpad': await zoomWorld(page, info, false); break;
        case 'contact': await testContact(page, registeredPage, closeRegisteredPage, info.project.use.hasTouch); break;
        default: throw Error('Unimplemented world gesture ' + variant);
      }
      await writeSceneObservation(page, info, {fixture: 'tallyport-world-controls', observation: {
        id: 'M022', variant, entry: null, caller: null, back: null, close: null, scene: 'Tallyport',
        gesture: expected.gesture, outcome: expected.outcome,
      }});
    },
  }));
}
module.exports = {worldCases};
