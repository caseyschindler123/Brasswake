// Run sequentially on a quiet host with two immutable full-art loopback builds.
// Use '-' for an untimed rehearsal of one build and BW_PACING_CASES to limit the
// run to comma-separated journey, towns or fishing cases. Save stdout as NDJSON.
// Match cast coordinates, stances and visible patches before comparing samples.
// Set BW_PACING_PROFILE_DIR on a single desktop run for separate Tallyport CPU profiles.
// Usage: node test/frame-pacing.cjs baseline-url candidate-url route.json [desktop|landscape|portrait] [rounds]
require('./browser-path');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { chromium, webkit } = require('@playwright/test');
const { chooseCreationAppearance } = require('./browser/creation-helper');
const { skipArrival } = require('./browser/intro-helper');
const { drivePath } = require('./browser/movement');
const { findShoreFish, hookNativeFish } = require('./browser/fishing-fixture');

const profiles = {
  desktop: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 },
  landscape: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
  portrait: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true },
};

function cpuTimes() {
  const times = os.cpus().map(cpu => cpu.times);
  return {
    idle: times.reduce((sum, t) => sum + t.idle, 0),
    total: times.reduce((sum, t) => sum + Object.values(t).reduce((a, b) => a + b, 0), 0),
  };
}

function summarize(frames) {
  const sorted = frames.map(frame => frame.ms).sort((a, b) => a - b);
  assert(sorted.length, 'Expected at least one delivered frame interval');
  const elapsed = sorted.reduce((sum, ms) => sum + ms, 0);
  const over50 = sorted.filter(ms => ms > 50).length;
  const over100 = sorted.filter(ms => ms > 100).length;
  return { count: sorted.length, elapsed, median: sorted[Math.ceil(sorted.length / 2) - 1],
    p95: sorted[Math.ceil(sorted.length * .95) - 1], worst: sorted.at(-1),
    over50, over100, over50PerSecond: 1000 * over50 / elapsed, over100PerSecond: 1000 * over100 / elapsed };
}

async function sample(page, action) {
  const before = cpuTimes();
  await page.evaluate(() => new Promise(resolve => {
    const player = Scene.debug().P;
    const frames = [];
    let raf, prior, x = player.fx, y = player.fy;
    function read(now) {
      if (prior !== undefined) {
        const distance = Math.hypot(player.fx - x, player.fy - y);
        x = player.fx;
        y = player.fy;
        frames.push({ ms: now - prior, x, y, distance });
      }
      prior = now;
      raf = requestAnimationFrame(read);
    }
    window.stopPacingSample = () => {
      cancelAnimationFrame(raf);
      delete window.stopPacingSample;
      return frames;
    };
    requestAnimationFrame(now => { read(now); resolve(); });
  }));
  let frames;
  try {
    await action();
  } finally {
    frames = await page.evaluate(() => window.stopPacingSample());
  }
  const after = cpuTimes();
  const moving = frames.filter(frame => frame.distance > 0);
  return { all: summarize(frames), moving: moving.length ? summarize(moving) : null, frames,
    hostBusy: 1 - (after.idle - before.idle) / (after.total - before.total),
    distance: frames.reduce((sum, frame) => sum + frame.distance, 0) };
}

async function pathWalk(page, cells) {
  assert.deepEqual(await page.evaluate(() => Scene.pos()), cells[0], 'Walk starts on the frozen cell');
  await page.evaluate(path => {
    const { P, movementClear, movementTile } = Scene.debug();
    let previous = [P.x, P.y];
    for (const cell of path) {
      if (movementTile(...cell) || !movementClear(...previous, ...cell)) {
        throw Error('Frozen walk blocked at ' + cell);
      }
      previous = cell;
    }
    P.path = path;
  }, cells.slice(1));
  await page.waitForFunction(() => !Scene.debug().P.path.length, null, { timeout: 45000 });
  assert.deepEqual(await page.evaluate(() => Scene.pos()), cells.at(-1), 'Walk reaches the frozen endpoint');
}

async function chooseRod(page, equipped, previousWeapon) {
  const current = await page.evaluate(() => ReidLessons.hasEquippedRod(__bw.S));
  if (current === equipped) return;
  if (equipped) {
    await page.evaluate(() => ReidLessons.issueRod(__bw.S));
  }
  await page.locator('#nav [data-t=bag]').click();
  const legacy = page.locator('#view [data-a=reidrod]');
  const gear = page.locator('#view [data-a=item][data-id=starter-rod]');
  await legacy.or(gear).first().waitFor();
  const sheet = page.locator('#sheet');
  if (await legacy.isVisible()) {
    await legacy.click();
    await sheet.locator('[data-a=reidequip][data-on=' + (equipped ? 'yes' : 'no') + ']').click();
  } else {
    await gear.click();
    const action = equipped ? '[data-a=equip][data-id=starter-rod]' : '[data-a=unequip][data-s=weapon]';
    await sheet.locator(action).click();
    if (!equipped && previousWeapon) {
      await page.locator('#view [data-a=item][data-id=' + JSON.stringify(previousWeapon) + ']').click();
      await sheet.locator('[data-a=equip][data-id=' + JSON.stringify(previousWeapon) + ']').click();
    }
  }
  const closeSheet = sheet.getByRole('button', { name: 'Close', exact: true }).first();
  if (await closeSheet.isVisible()) await closeSheet.click();
  await page.locator('#view [data-a=tab][data-t=world]').click();
  assert.equal(await page.evaluate(() => ReidLessons.hasEquippedRod(__bw.S)), equipped, 'Gear action changed the rod state');
}

function stepsBetween(waypoints) {
  const cells = [waypoints[0]];
  for (const [x, y] of waypoints.slice(1)) {
    let [px, py] = cells.at(-1);
    assert(px === x || py === y, 'Expected cardinal waypoints');
    while (px !== x || py !== y) {
      px += Math.sign(x - px);
      py += Math.sign(y - py);
      cells.push([px, py]);
    }
  }
  return cells;
}

async function capture(url, profileName, route, cases, fishingTime, emit) {
  const journey = stepsBetween(route.landfallToShore);
  const desktop = profileName === 'desktop';
  const browser = await (desktop ? chromium : webkit).launch(desktop ? { channel: 'msedge' } : {});
  try {
    const page = await browser.newPage(profiles[profileName]);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const releaseResponse = await page.request.get(new URL('/release.json', url).href, { timeout: 10000 });
    assert(releaseResponse.ok(), 'Expected release metadata');
    const release = await releaseResponse.json();
    await page.setContent('<main>Frame cadence</main>');
    const blankFrames = await page.evaluate(async () => {
      const next = () => new Promise((resolve, reject) => {
        const deadline = setTimeout(() => reject(Error('Blank page produced no frame')), 3000);
        requestAnimationFrame(now => { clearTimeout(deadline); resolve(now); });
      });
      let prior = await next();
      const intervals = [];
      for (let i = 0; i < 30; i++) {
        const now = await next();
        intervals.push({ ms: now - prior });
        prior = now;
      }
      return intervals;
    });
    const coldStart = performance.now();
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-a=newslot]').first().waitFor({ timeout: 60000 });
    const titleShownMs = performance.now() - coldStart;
    await page.locator('#artload').waitFor({ state: 'hidden', timeout: 60000 });
    const titleReadyMs = performance.now() - coldStart;
    await page.locator('[data-a=newslot]').first().click();
    await chooseCreationAppearance(page, 'Frame Tester', 'warrior');
    await page.locator('[data-a=begin]').click();
    const arrivalStart = performance.now();
    await skipArrival(page, 'Frame Tester');
    const arrivalReadyMs = performance.now() - arrivalStart;
    await page.waitForFunction(() => Scene.debug().viewSettled, null, { timeout: 60000 });
    assert.deepEqual(await page.evaluate(() => Scene.pos()), journey[0], 'Landfall start');
    const surfaces = await page.evaluate(() => ({
      zoom: Scene.debug().zoom, dpr: devicePixelRatio, standalone: matchMedia('(display-mode: standalone)').matches,
      viewport: [visualViewport.width, visualViewport.height],
      canvases: [...document.querySelectorAll('#stage > canvas')].map(canvas => ({
        className: canvas.className, backing: [canvas.width, canvas.height],
        css: [canvas.clientWidth, canvas.clientHeight],
      })),
    }));
    const bounds = await page.evaluate(() => Geography.city(1));
    emit({ stage: 'startup', release, browser: browser.version(), surfaces, bounds, journey,
      blank: summarize(blankFrames), titleShownMs, titleReadyMs, arrivalReadyMs });
    const measure = async (stage, action) => {
      const result = await sample(page, action);
      if (stage.startsWith('journey-')) {
        const [left, top, right, bottom] = bounds;
        const inTown = ({ x, y }) => {
          const tx = Math.round(x), ty = Math.round(y);
          return tx >= left && tx <= right && ty >= top && ty <= bottom;
        };
        const moving = result.frames.filter(frame => frame.distance > 0);
        result.withinTownBounds = summarize(moving.filter(inTown));
        result.outsideTownBounds = summarize(moving.filter(frame => !inTown(frame)));
      }
      emit({ stage, release, ...result });
    };
    const previousWeapon = await page.evaluate(() => __bw.S.eq?.weapon);
    if (cases.has('journey')) {
      for (const pass of ['first', 'repeat']) {
        if (pass === 'repeat') {
          await drivePath(page, journey.slice().reverse().slice(1), true);
          assert.deepEqual(await page.evaluate(() => Scene.pos()), journey[0], 'Native return to landfall');
        }
        await measure('journey-' + pass, async () => {
          await drivePath(page, journey.slice(1), true);
          assert.deepEqual(await page.evaluate(() => Scene.pos()), journey.at(-1), 'Native journey endpoint');
          assert(await page.evaluate(() => {
            const { P, map, world } = Scene.debug();
            return map === world && !P.boatId && !Scene.location().town;
          }), 'Journey ends outdoors on the overworld');
        });
      }
      const idle = () => page.waitForTimeout(4000);
      await measure('shore-stowed', idle);
      await chooseRod(page, true);
      const patches = () => page.evaluate(() => Scene.fishingTargets().map(({ x, y, patchId }) => ({ x, y, patchId })));
      const fishing = await patches();
      emit({ stage: 'shore-patches', release, fishing });
      await measure(fishing.length ? 'shore-equipped-active' : 'shore-equipped-no-active-patches', idle);
      emit({ stage: 'shore-patches-after', release, fishing: await patches() });
      await chooseRod(page, false, previousWeapon);
    }

    if (cases.has('towns')) for (const { name, region, survey, direction } of route.walks) {
      const cells = await page.evaluate(({ region, survey, direction }) => {
        const anchor = RegionalTownPlans.architects[region][6][0];
        if (anchor[0] !== survey[0] || anchor[1] !== survey[1]) throw Error('Architect approach changed');
        const [x, y] = Geography.fromTownSurvey(region, ...anchor);
        const out = Array.from({ length: 6 }, (_, i) => [x + i * direction, y]);
        if (!out.every(cell => Geography.inTown(...cell) === region)) throw Error('Walk leaves expected town');
        return out.concat(out.slice(0, -1).reverse());
      }, { region, survey, direction });
      emit({ stage: name + '-route', release, cells });
      await page.evaluate(start => Scene.hop(...start), cells[0]);
      assert(await page.evaluate(expected => {
        const { map, world } = Scene.debug();
        const location = Scene.location();
        return map === world && location.town && location.region === expected;
      }, region), 'Expected live town scene');
      await page.waitForFunction(() => Scene.debug().viewSettled, null, { timeout: 60000 });
      for (const pass of ['first', 'repeat']) {
        const target = process.env.BW_PACING_PROFILE_DIR;
        if (target && name === 'Tallyport') {
          const session = await page.context().newCDPSession(page);
          await session.send('Profiler.enable');
          await session.send('Profiler.start');
          try {
            await measure(name + '-diagnostic-' + pass, () => pathWalk(page, cells));
          } finally {
            const { profile } = await session.send('Profiler.stop');
            await fs.mkdir(target, { recursive: true });
            await fs.writeFile(path.join(target, pass + '.cpuprofile'), JSON.stringify(profile));
            await session.detach();
          }
        } else {
          await measure(name + '-' + pass, () => pathWalk(page, cells));
        }
      }
    }
    if (cases.has('fishing')) {
      await chooseRod(page, true);
      const fish = { id: 'fish-harbor-sprat', name: 'Harbor Sprat', touch: !desktop };
      // Keep the school generation fixed while leaving the scene on native animation frames.
      await page.evaluate(at => {
        const nativeNow = Date.now;
        Date.now = () => at;
        window.resumePacingWallClock = () => {
          const offset = at - nativeNow();
          Date.now = () => nativeNow() + offset;
          delete window.resumePacingWallClock;
        };
      }, fishingTime);
      const target = await findShoreFish(page, { id: fish.id, region: 1, habitat: 'salt-harbor' });
      await page.evaluate(stance => Scene.hop(...stance), target.stance);
      await page.waitForFunction(() => Scene.debug().viewSettled, null, { timeout: 60000 });
      await page.waitForFunction(({ x, y, patchId }) => Scene.fishingPatchAt(x,y)?.patchId === patchId,
        target, { timeout: 5000 });
      const active = () => page.evaluate(() => Scene.fishingTargets()
        .filter(row => row.patchId)
        .map(({ x, y, patchId }) => ({ x, y, patchId })));
      const visibleBefore = await active();
      assert(visibleBefore.some(({ x, y }) => x === target.x && y === target.y), 'Cast target is among reachable highlights');
      await chooseRod(page, false, previousWeapon);
      await measure('pier-stowed', () => page.waitForTimeout(4000));
      await chooseRod(page, true);
      await measure('pier-active', () => page.waitForTimeout(4000));
      const visibleAfter = await active();
      assert.deepEqual(visibleAfter, visibleBefore, 'Same schools during the timed highlight sample');
      emit({ stage: 'cast-target', release, target, visible: visibleAfter, fishingTime });
      await page.evaluate(() => window.resumePacingWallClock());
      await measure('cast-through-hook', () => hookNativeFish(page, page, target, fish));
      const cast = await page.evaluate(() => {
        const { id, task, startedAt, readyAt, hookedAt } = FishingCast.get(__bw.S, __bw.A.world);
        return { id, sql: task.sql, biteWaitMs: readyAt - startedAt, hookMs: hookedAt - readyAt };
      });
      await page.locator('#enc #sql').fill(cast.sql);
      await measure('reel', async () => {
        await page.locator('#enc #kb [data-fn=run]').click();
        const landed = await page.waitForFunction(id => {
          const result = __bw.S.fishingCast.last;
          return result?.id === id && result.status === 'landed' && result.endedAt;
        }, cast.id, { timeout: 10000 });
        await page.waitForFunction(endedAt => Date.now() >= endedAt + FishingCast.REEL,
          await landed.jsonValue(), { timeout: 10000 });
        await landed.dispose();
      });
      emit({ stage: 'cast-timing', release, biteWaitMs: cast.biteWaitMs, hookMs: cast.hookMs });
    }
    assert.deepEqual(errors, [], 'Unexpected uncaught browser errors');
  } finally {
    await browser.close();
  }
}

async function main() {
  const [left, right, routeFile, profile = 'desktop', rounds = '4'] = process.argv.slice(2);
  assert(profiles[profile] && /^[1-9][0-9]*$/.test(rounds), 'Choose a profile and positive round count');
  const urls = (right === '-' ? [left] : [left, right]).map(raw => {
    const url = new URL(raw);
    assert.equal(url.protocol, 'http:');
    assert(['localhost', '127.0.0.1'].includes(url.hostname), 'Use local builds');
    // The private fixture bridge is available on localhost.
    url.hostname = 'localhost';
    return url.href;
  });
  assert(!process.env.BW_PACING_PROFILE_DIR || profile === 'desktop' && urls.length === 1 && rounds === '1',
    'Run diagnostics separately on one desktop build for one round');
  const supported = ['journey', 'towns', 'fishing'];
  const cases = new Set(process.env.BW_PACING_CASES?.split(',') ?? supported);
  assert([...cases].every(name => supported.includes(name)), 'Choose journey, towns or fishing cases');
  const route = JSON.parse(await fs.readFile(routeFile, 'utf8'));
  const fishingTime = process.env.BW_PACING_FISH_TIME ? Date.parse(process.env.BW_PACING_FISH_TIME) : Date.now();
  assert(Number.isFinite(fishingTime), 'Use an ISO date for BW_PACING_FISH_TIME');
  for (let round = 0; round < Number(rounds); round++) {
    const order = urls.map((_, i) => i);
    if (round % 2) order.reverse();
    for (const side of order) {
      const emit = result => console.log(JSON.stringify({
        round: round + 1, side, profile, url: urls[side], host: os.cpus()[0].model, ...result,
      }));
      process.stderr.write(`Starting ${profile} round ${round + 1}, side ${side}\n`);
      await capture(urls[side], profile, route, cases, fishingTime, emit);
    }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
