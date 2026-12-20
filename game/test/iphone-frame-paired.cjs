const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const { summarize, compare, csv } = require('./iphone-frame-metrics.cjs');

const destinations = [
  ['Tallyport', 1], ['Brackwater', 2, null, [0, 1]], ['Haverly', 3, null, [-1, 0]],
  ['Four Fords', 4, [1088, 1670]], ['Cinderwick', 5, null, [-1, 0]], ['Kell', 6],
  ['Highwatch', 7], ['Aldermoot', 8], ['Countryside', 0, [1034, 2143]],
];
const profile = { viewport: { width: 390, height: 720 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };

async function open(browser, startGame, url) {
  const context = await browser.newContext({ ...profile, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && new URL(response.url()).pathname.includes('/art/')) {
        errors.push(`Artwork HTTP ${response.status()} ${response.url()}`);
      }
    });
    await page.bringToFront();
    await startGame(page, url);
    const dimensions = await page.evaluate(() => ({
      artwork: typeof ArtData !== 'undefined',
      viewport: [innerWidth, innerHeight], dpr: devicePixelRatio,
      canvases: [...document.querySelectorAll('#stage > canvas')].map(c => [c.width, c.height]),
      scripts: [...document.scripts].map(s => s.src).filter(src => /\/vendor\/game-/.test(src)),
    }));
    assert(dimensions.artwork, `Artwork unavailable at ${url}`);
    assert.deepEqual(dimensions.viewport, [390, 720]);
    assert.equal(dimensions.dpr, 3);
    await page.evaluate(() => Scene.pause());
    return { context, page, url, errors, dimensions };
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function measure(build, destination, expected) {
  const { page, url, errors, dimensions } = build;
  await page.bringToFront();
  const { cells, samples, walks } = await page.evaluate(async ({ destination, expected }) => {
    const [name, region, fixed, preferred = [1, 0]] = destination;
    const fail = message => { throw Error(`${name}: ${message}`); };
    const anchor = fixed || Geography.fromTownSurvey(region, ...RegionalTownPlans.architects[region][6][0]);
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const sample = async (done, action = () => {}) => {
      const intervals = [];
      let previous = await frame();
      const start = previous;
      action();
      do {
        const now = await frame();
        if (document.hidden) fail('Page lost visibility');
        if (now - start > 25000) fail('Frame sample timed out');
        intervals.push(now - previous);
        previous = now;
      } while (!done(intervals.length));
      return intervals;
    };
    Scene.resume();
    try {
      // First visit in this circuit. Startup and earlier destinations may share cached artwork.
      const arrival = await sample(() => Scene.debug().viewSettled, () => Scene.hop(...anchor));
      const { P, map, world, movementClear, movementTile } = Scene.debug();
      const at = () => [P.fx, P.fy];
      const same = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < 0.001);
      const place = Scene.location();
      if (map !== world || !same(at(), anchor) || Boolean(place.town) !== Boolean(region) ||
          (region && place.region !== region)) fail(`Unexpected arrival at ${at()} (${place.name})`);
      const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const clear = ([x, y], [nx, ny]) => nx >= 0 && ny >= 0 && nx < map.w && ny < map.h &&
        Geography.inTown(nx, ny) === (region || 0) && !movementTile(nx, ny) &&
        movementClear(x, y, nx, ny);
      const validRoute = cells => cells?.length === 6 && same(cells[0], anchor) &&
        cells.slice(1).every(([x, y], i) => clear(cells[i], [x, y]) &&
          Math.hypot(x - cells[i][0], y - cells[i][1]) === 1);
      const find = cells => {
        if (cells.length === 6) return cells;
        const [x, y] = cells.at(-1);
        for (const [dx, dy] of directions) {
          const next = [x + dx, y + dy];
          if (!clear([x, y], next) || cells.some(cell => same(cell, next))) continue;
          const result = find([...cells, next]);
          if (result) return result;
        }
      };
      const straight = Array.from({ length: 6 }, (_, i) => anchor.map((value, axis) => value + i * preferred[axis]));
      const cells = expected || (validRoute(straight) ? straight : find([anchor]));
      if (!validRoute(cells)) fail('No matching five-tile route');
      const idle = await sample(n => {
        if (Scene.traveling() || !same(at(), anchor)) fail('Player moved during idle');
        return n === 60;
      });
      const outbound = cells.slice(1);
      const inbound = cells.slice(0, -1).reverse();
      const walk = async () => {
        let distance = 0, previous = at(), turned = false;
        const intervals = await sample(() => {
          const current = at();
          distance += Math.hypot(current[0] - previous[0], current[1] - previous[1]);
          previous = current;
          if (Scene.traveling()) return false;
          if (turned) return true;
          if (!same(current, cells.at(-1))) fail(`Walk stopped before turnaround at ${current}`);
          turned = true;
          P.path = inbound.slice();
          return false;
        }, () => { P.path = outbound.slice(); });
        if (!turned || !same(at(), anchor) || Math.abs(distance - 10) > 0.25) {
          fail(`Walk incomplete: turnaround=${turned}, distance=${distance}, end=${at()}`);
        }
        return { intervals, distance, end: at() };
      };
      const first = await walk();
      const warm = await walk();
      return { cells, walks: [first, warm].map(({ distance, end }) => ({ distance, end })), samples: {
        'cold-arrival': arrival, idle, 'first-walk': first.intervals, 'warm-walk': warm.intervals,
      } };
    } finally {
      Scene.pause();
    }
  }, { destination, expected });
  assert.equal(errors.length, 0, errors.join('\n'));
  return { url, dimensions, cells, walks, samples: Object.fromEntries(
    Object.entries(samples).map(([phase, intervals]) => [phase, { ...summarize(intervals), intervals }])) };
}

async function run(webkit, startGame, urls) {
  if (urls.length !== 2 || urls.some(raw => {
    const url = new URL(raw);
    return url.username || url.password || !['http:', 'https:'].includes(url.protocol) ||
      !['localhost', '127.0.0.1'].includes(url.hostname);
  })) throw Error('Pass two loopback URLs: node test/iphone-frame-times.cjs --paired BASELINE_URL CANDIDATE_URL');
  const rounds = Number(process.env.BW_FRAME_RUNS || 3);
  assert(Number.isInteger(rounds) && rounds > 0, 'BW_FRAME_RUNS must be a positive integer');
  const filter = process.env.BW_FRAME_TOWNS?.split(',');
  assert(!filter || filter.every(name => destinations.some(([known]) => known === name)), 'Unknown destination');
  const selected = destinations.filter(([name]) => !filter || filter.includes(name));
  const browser = await webkit.launch();
  const pairs = [];
  const routes = new Map();
  let failure;
  try {
    for (let round = 1; round <= rounds; round++) {
      const builds = [];
      try {
        for (const side of round % 2 ? [0, 1] : [1, 0]) builds[side] = await open(browser, startGame, urls[side]);
        for (const [index, destination] of selected.entries()) {
          const order = (round + index) % 2 ? [0, 1] : [1, 0];
          const measured = [];
          for (const side of order) {
            try {
              const name = destination[0];
              measured[side] = await measure(builds[side], destination, routes.get(name));
              routes.set(name, measured[side].cells);
            } catch (error) {
              throw Error(`Round ${round}, ${destination[0]}, ${urls[side]}: ${error.message}`, { cause: error });
            }
          }
          const [baseline, candidate] = measured;
          pairs.push({ round, destination: destination[0], order, baseline, candidate,
            differences: compare(baseline, candidate) });
          console.error(`Round ${round} ${destination[0]} complete`);
        }
      } finally {
        await Promise.all(builds.map(build => build.context.close()));
      }
    }
  } catch (error) {
    failure = error.message;
    throw error;
  } finally {
    const report = { browser: browser.version(), host: `${os.platform()} ${os.release()} ${os.cpus()[0].model}`,
      profile, urls, rounds, destinations: selected.map(([name]) => name), failure, pairs };
    console.log(JSON.stringify(report, null, 2));
    await browser.close();
    if (process.env.BW_FRAME_CSV) await fs.writeFile(process.env.BW_FRAME_CSV, csv(pairs));
  }
}

module.exports = { destinations, run };
