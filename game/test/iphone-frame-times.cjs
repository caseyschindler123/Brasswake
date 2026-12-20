// Run against one or two local game builds. Usage: node test/iphone-frame-times.cjs URL [URL] > timings.json
// Paired portrait benchmark: node test/iphone-frame-times.cjs --paired BASELINE_URL CANDIDATE_URL > timings.json
// Use full-art builds. BW_FRAME_RUNS defaults to 3; BW_FRAME_TOWNS filters destinations.
// BW_FRAME_CSV writes an optional summary. The paired benchmark keeps diagnostics disabled.
require('./browser-path');
const { webkit } = require('@playwright/test');
const os = require('node:os');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chooseCreationAppearance } = require('./browser/creation-helper');
const { skipArrival } = require('./browser/intro-helper');
const { sessionAction } = require('./browser/session-ui');
const { destinations: towns, run: runPaired } = require('./iphone-frame-paired.cjs');

async function measure(browser, url, viewport, town) {
  const page = await browser.newPage({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 3 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    if (process.env.BW_FRAME_DIAGNOSTICS === '1') {
      await page.route(/\/vendor\/game-[a-f0-9]+\.js$/, async route => {
        const response = await route.fetch();
        let body = await response.text();
        const markers = [['const elapsed=Math.max(0,(ts-last)', 'simulation'],
          ['function draw() { heroPaintImage=null;', 'drawSetup'],
          ['let budget = map !== world', 'terrain'], ['const ph = now / 520', 'groundDetails'],
          ['const list = [], measuredVisible', 'buildingSetup'], ['drawingNpcFrames = true;', 'actorSetup'],
          ['list.sort((a, c2)', 'layerPaint'], ['if (map.ship) shipOverlay(g);', 'effects'],
          ['const o = ox, z = zoom * dpr', 'overlay'], ['host.hud(contact,at);host.combatUi?.();', 'hud'],
          ['draw();raf=requestAnimationFrame(loop);', 'beforeDraw']];
        const timer = key => `window.__framePhase?.('${key}');`;
        for (const [marker, key] of markers) {
          if (!body.includes(marker)) throw Error(`Missing diagnostic marker ${key}`);
          body = body.replace(marker, (key === 'drawSetup' ? marker + timer(key) : timer(key) + marker));
        }
        body = body.replace('draw();raf=requestAnimationFrame(loop);', 'draw();' + timer('end') + 'raf=requestAnimationFrame(loop);');
        await route.fulfill({ response, body });
      });
    }
    await startGame(page, url);
    const measurement = await page.evaluate(async ({ town: [name, region, fixed, venueId], verifyPixels }) => {
      const [x, y] = fixed || Geography.fromTownSurvey(region, ...RegionalTownPlans.architects[region][6][0]);
      const phases = {};
      let priorPhase, priorTime;
      if (new URLSearchParams(location.search).has('frame_diagnostics')) window.__framePhase = name => {
        const now = performance.now();
        if (priorPhase && priorPhase !== 'end') (phases[priorPhase] ||= []).push(now - priorTime);
        priorPhase = name; priorTime = now;
      };
      const next = () => new Promise(requestAnimationFrame);
      const sample = async (done, start = performance.now(), initialFrame) => {
        const intervals = [];
        let previous = initialFrame ?? await next();
        do {
          const now = await next();
          intervals.push(now - previous);
          previous = now;
          if (previous - start > 25000) throw Error(`Timed out sampling ${name}`);
        } while (!done(intervals.length));
        const sorted = intervals.slice().sort((a, b) => a - b);
        return { elapsed: previous - start, intervals, median: sorted[Math.ceil(sorted.length / 2) - 1],
          p95: sorted[Math.ceil(sorted.length * .95) - 1], worst: sorted.at(-1),
          over50: intervals.filter(ms => ms > 50).length };
      };
      const idle = await sample(n => n >= 30);
      const frame = await next(), start = performance.now();
      const venue = venueId && Scene.venues().find(v => v.id === venueId && v.floor === 1);
      if (venueId) {
        if (!venue || !Scene.restoreVenue({ id: venue.id, r: venue.r, f: venue.floor }))
          throw Error(`Unable to enter ${venueId}`);
      } else Scene.hop(x, y);
      const arrival = await sample(() => Scene.debug().viewSettled, start, frame);
      let { P } = Scene.debug();
      const { map, movementClear } = Scene.debug();
      const available = (nx, ny) => {
        if (!venue) return !map.solid[ny * map.w + nx] && !map.occ.has(ny * map.w + nx);
        const xx = nx - venue.building.x, yy = ny - venue.building.y, room = venue.room;
        return xx >= 0 && yy >= 0 && xx < room.w && yy < room.h && !room.solid[yy * room.w + xx] &&
          !map.measuredStairs?.has(ny * map.w + nx) && (nx !== venue.stair.x || ny !== venue.stair.y);
      };
      const routeFrom = (fromX, fromY) => [[1,0], [0,1], [-1,0], [0,-1]].map(([dx, dy]) => {
        const cells = [[fromX, fromY]];
        for (let i = 1; i <= 5; i++) {
          const nx = fromX + dx * i, ny = fromY + dy * i;
          if (!available(nx, ny) || !movementClear(...cells.at(-1), nx, ny)) break;
          cells.push([nx, ny]);
        }
        return cells;
      }).sort((a, b) => b.length - a.length)[0];
      let cells = routeFrom(P.x, P.y);
      if (venue && cells.length < 3) {
        const starts = [];
        for (let iy = 0; iy < venue.room.h; iy++) for (let ix = 0; ix < venue.room.w; ix++) {
          const sx = venue.building.x + ix, sy = venue.building.y + iy;
          if (available(sx, sy)) starts.push({ ix, iy, cells: routeFrom(sx, sy), distance: Math.hypot(sx - P.x, sy - P.y) });
        }
        starts.sort((a, b) => b.cells.length - a.cells.length || a.distance - b.distance);
        const target = starts[0];
        if (target?.cells.length >= 3 && Scene.restoreVenue({ id: venue.id, r: venue.r, f: venue.floor, x: target.ix, y: target.iy })) {
          P = Scene.debug().P;
          cells = routeFrom(P.x, P.y);
          await sample(() => Scene.debug().viewSettled);
        }
      }
      if (!venue && cells.length < 3) throw Error(`No usable route in ${name}`);
      const walk = async path => {
        let distance = 0, px = P.fx, py = P.fy;
        P.path = path.slice();
        const result = await sample(() => {
          distance += Math.hypot(P.fx - px, P.fy - py);
          px = P.fx; py = P.fy;
          return P.path.length === 0;
        });
        return { ...result, distance, end: [P.fx, P.fy], endVenue: Scene.venueState()?.id };
      };
      const path = cells.slice(1).concat(cells.slice(0, -1).reverse());
      const moving = cells.length >= 3;
      const first = moving ? await walk(path) : await sample(n => n >= 60);
      const repeat = moving ? await walk(path) : await sample(n => n >= 60);
      let terrain = null;
      if (verifyPixels) {
        const { CS } = Scene.debug(), key = Math.floor(y / CS) * 1000 + Math.floor(x / CS);
        const chunk = map.chunks.get(key);
        terrain = { key, hash: null };
        if (chunk?.tx) {
          const pixels = chunk.getContext('2d').getImageData(0, 0, chunk.width, chunk.height).data;
          let hash = 2166136261;
          for (const value of pixels) hash = Math.imul(hash ^ value, 16777619);
          terrain.hash = (hash >>> 0).toString(16);
        }
      }
      const canvases = [...document.querySelectorAll('#stage > canvas')].map(c => ({
        className: c.className, backing: [c.width, c.height], css: [c.clientWidth, c.clientHeight],
      }));
      return { name, venue: venueId, moving, furnishedPieces: venue?.room.blds[0].interiorDressing?.pieces.length,
        cells, idle, arrival, first, repeat, terrain, canvases, dpr: devicePixelRatio,
        viewport: [visualViewport.width, visualViewport.height], standalone: matchMedia('(display-mode: standalone)').matches, phases };
    }, { town, verifyPixels: process.env.BW_FRAME_VERIFY_PIXELS === '1' });
    if (process.env.BW_FRAME_SCREENSHOTS) {
      const folder = process.env.BW_FRAME_SCREENSHOTS;
      await fs.mkdir(folder, { recursive: true });
      await page.screenshot({ path: path.join(folder, `${new URL(url).port}-${viewport.width}x${viewport.height}-${town[0]}.png`) });
    }
    if (errors.length) throw Error(errors.join('\n'));
    return measurement;
  } finally {
    await page.context().close();
  }
}

async function startGame(page, url) {
  const response = await page.goto(url);
  if (!response?.ok()) throw Error(`Unable to load ${url}: HTTP ${response?.status()}`);
  await page.locator('#artload').waitFor({ state: 'hidden', timeout: 60000 });
  await sessionAction(page, 'new').first().click({ timeout: 60000 });
  await chooseCreationAppearance(page, 'Frame Tester', 'warrior');
  await sessionAction(page, 'begin').click();
  await skipArrival(page, 'Frame Tester');
  await page.waitForFunction(() => Scene.debug().viewSettled, null, { timeout: 60000 });
}

async function main() {
  const urls = process.argv.slice(2);
  if (urls[0] === '--paired') {
    return runPaired(webkit, startGame, urls.slice(1));
  }
  if (!urls.length || urls.some(url => !['localhost', '127.0.0.1'].includes(new URL(url).hostname))) {
    throw Error('Pass one or more loopback URLs');
  }
  const browser = await webkit.launch();
  const results = [];
  try {
    const runs = Number(process.env.BW_FRAME_RUNS || 3);
    if (!Number.isInteger(runs) || runs < 1) throw Error('BW_FRAME_RUNS must be a positive integer');
    const destinations = process.env.BW_FRAME_PILOT_INTERIORS === '1'
      ? [['Tallyport', 1, null, 'civic-1'], ['Kell', 6, null, 'civic-6']]
      : towns.filter(([, region]) => region).map(([name, region, fixed]) => [name, region, fixed]);
    for (let run = 0; run < runs; run++) {
      const viewports = process.env.BW_FRAME_VIEW ? [process.env.BW_FRAME_VIEW.split('x').map(Number)] : [[390,844], [844,390]];
      for (const [width, height] of viewports) {
        for (const [i, town] of destinations.entries()) {
          if (process.env.BW_FRAME_TOWNS && !process.env.BW_FRAME_TOWNS.split(',').includes(town[0])) continue;
          const order = (i + run) % 2 ? urls.slice().reverse() : urls;
          for (const url of order) {
            const result = await measure(browser, url, { width, height }, town);
            results.push({ url, run, ...result });
            console.error(`${url} ${width}x${height} ${town[0]} ${result.first.p95}/${result.repeat.p95}ms`);
          }
        }
      }
    }
  } finally {
    console.log(JSON.stringify({ browser: browser.version(), host: `${os.platform()} ${os.release()} ${os.cpus()[0].model}`, results }, null, 2));
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
