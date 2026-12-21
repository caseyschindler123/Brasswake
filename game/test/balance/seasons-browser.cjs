'use strict';

const assert = require('node:assert/strict');
const {execFileSync, spawn} = require('node:child_process');
const {join} = require('node:path');
const {levels} = require('./seasons-study.cjs');

async function inspect(page) {
  return page.evaluate(() => {
    const {S, A, HOST} = window.__bw;
    const world = A.worlds[A.world];
    const view = CharacterLevels.view(S);
    const calendar = typeof HOST.calendar === 'function' ? HOST.calendar() : null;
    const job = world.careerContracts?.active?.[S.uid];
    return {time: performance.now(), xp: view.xp, level: view.level, cap: view.unlockedCap,
      balance: {purse: S.gold, bank: S.bank?.gold ?? 0, household: world.farm?.gold ?? 0},
      deaths: S.stats?.deaths ?? 0, skills: {...S.sk},
      products: {gear: S.inv.length, draughts: S.tonics ?? 0, 'prepared-scrolls': S.prepared ?? 0,
        furniture: Object.values(S.furniture ?? {}).reduce((sum, count) => sum + count, 0),
        'oat-bundles': S.farmGoods?.['crop:oats'] ?? 0},
      work: job ? {credited: job.credited, stage: job.stage, supplied: job.supplied} : null,
      calendar: calendar ? {season: calendar.season, phase: calendar.phase, elapsedMs: calendar.elapsedMs,
        lastSleepDay: calendar.lastSleepDay, observedSkips: [...(window.__seasonStudySkips ?? [])],
        dayMs: typeof WorldCalendar !== 'undefined' ? WorldCalendar.DAY : undefined,
        year: calendar.year, day: calendar.day} : null};
  });
}

function stepEvents(previous, current, step, serial) {
  const events = [];
  const season = previous.calendar?.season ?? 'unobserved';
  const wallElapsed = Math.max(0, Math.round(current.time) - Math.round(previous.time));
  const calendarDelta = current.calendar && previous.calendar
    ? current.calendar.elapsedMs - previous.calendar.elapsedMs : null;
  const skips = current.calendar?.observedSkips?.slice(previous.calendar?.observedSkips?.length ?? 0) ?? [];
  if (step.sleep) {
    assert(skips.length === 1 && current.calendar.lastSleepDay === skips[0].departure
      && current.calendar.elapsedMs >= skips[0].wake && step.kind === 'click', 'No committed native sleep');
  } else assert.equal(skips.length, 0, 'Unexpected sleep during another action');
  const skipped = skips[0]?.ms ?? 0;
  const elapsed = calendarDelta == null ? wallElapsed : calendarDelta - skipped;
  assert(elapsed >= 0, 'Native calendar observation moved backwards');
  const span = previous.calendar?.dayMs * 10;
  const names = ['spring', 'summer', 'autumn', 'winter'];
  function addTime(start, duration, jump, fallback) {
    while (duration > 0) {
      const seasonIndex = span ? Math.floor(start / span) : null;
      const length = span ? Math.min(duration, (seasonIndex + 1) * span - start) : duration;
      const foreground = jump ? 0 : length;
      events.push({type: 'time', season: span ? names[seasonIndex % 4] : fallback, foreground,
        productive: step.productive ? foreground : 0, danger: step.danger ? foreground : 0,
        effect: 0, skipped: jump ? length : 0});
      duration -= length;
      start += length;
    }
  }
  const start = previous.calendar?.elapsedMs ?? 0;
  if (skipped && span) {
    const departure = skips[0].wake - skipped;
    assert(departure >= start && current.calendar.elapsedMs >= skips[0].wake, 'Sleep outside observed clock interval');
    addTime(start, departure - start, false, season);
    addTime(departure, skipped, true, season);
    addTime(skips[0].wake, current.calendar.elapsedMs - skips[0].wake, false, current.calendar.season);
  } else {
    addTime(start, elapsed, false, season);
    if (skipped) addTime(start, skipped, true, current.calendar.season);
  }
  const postings = Object.keys(current.balance).map(account => ({
    account, delta: current.balance[account] - previous.balance[account]
  })).filter(({delta}) => delta);
  if (postings.length) {
    assert(step.cashCategory, 'Unclassified native cash movement in step ' + serial);
    events.push({type: 'gold', id: 'browser-gold-' + serial, season: current.calendar?.season ?? season,
      category: step.cashCategory, postings});
  }
  for (const [name, quantity] of [['accepted-xp', current.xp - previous.xp], ['deaths', current.deaths - previous.deaths]]) {
    assert(Number.isSafeInteger(quantity) && quantity >= 0, 'Native progression moved backwards');
    events.push({type: 'outcome', id: 'browser-' + name + '-' + serial, name, quantity});
  }
  for (const level of levels) if (previous.level < level && level <= current.level) {
    events.push({type: 'milestone', id: 'browser-level-' + level, name: 'level-' + level});
  }
  if (current.cap > previous.cap) events.push({type: 'outcome', id: 'browser-cap-' + serial,
    name: 'cap-levels-unlocked', quantity: current.cap - previous.cap});
  const work = (current.work?.credited ?? 0) - (previous.work?.credited ?? 0);
  if (step.noWork) assert(work <= 0, 'Idle browser step unexpectedly earned work credit');
  if (work > 0) events.push({type: 'outcome', id: 'browser-work-' + serial,
    name: 'observed-career-walk-ms', quantity: work});
  for (const [name, rank] of Object.entries(current.skills)) {
    const before = previous.skills[name] ?? 0;
    if (rank > before) events.push({type: 'outcome', id: 'browser-skill-' + name + '-' + serial,
      name: 'skill-points-' + name, quantity: rank - before});
  }
  for (const [name, count] of Object.entries(current.products ?? {})) {
    const old = previous.products?.[name] ?? count;
    if (count > old) events.push({type: 'outcome', id: 'browser-product-' + name + '-' + serial,
      name: 'product-' + name, quantity: count - old});
  }
  return events;
}

function bootFixture(folder, input) {
  const {fixtureAccount, fixtureCharacter} = require(join(folder, 'game/test/browser/progression-fixture.js'));
  const {fixture = 'new-apprentice'} = input.policy;
  assert(['new-apprentice', 'prepared-oats-sale', 'prepared-workshop', 'prepared-open-field'].includes(fixture), 'Use an authored synthetic fixture');
  const account = fixtureAccount();
  const world = account.worlds[0];
  world.main = world.cur = 0;
  const fields = {name: 'Study Apprentice', path: input.policy.path ?? 'crafter', gold: 30, seen: {hero: 1, shop: 1, bag: 1}};
  if (fixture === 'prepared-oats-sale') fields.farmGoods = {'crop:oats': 7};
  if (fixture === 'prepared-workshop') Object.assign(fields, {mats: {1: 12}, pages: {c1: 1}});
  const actor = world.slots[0] = fixtureCharacter(fields);
  if (fixture === 'prepared-workshop' && !actor.eq?.weapon) {
    // Loan a native starter weapon so a crafted weapon stays in saleable inventory.
    const {itemRuntime} = require(join(folder, 'game/test/balance/engine.cjs'));
    const weapon = itemRuntime(actor, input.seed).makeItem('common', 1, 'weapon', 'swords', {source: 'starter'});
    actor.inv = [...(actor.inv ?? []), weapon];
    actor.eq = {...actor.eq, weapon: weapon.id};
  }
  return account;
}

async function execute(page, step, helpers, initialItems) {
  if (step.kind === 'contact') {
    const target = await page.evaluate(({actorKind, region, publicCrop}) => {
      const at = Scene.pos();
      const entity = Scene.debug().world.ents.filter(row => row.kind === actorKind && row.r === region && !row.hidden &&
        (!publicCrop || row.crop === publicCrop && /^\d+:\d+$/.test(row.farmKey ?? '')))
        .sort((a, b) => Math.hypot(a.x - at[0], a.y - at[1]) - Math.hypot(b.x - at[0], b.y - at[1]))[0];
      return entity ? {id: entity.id, at: [entity.x, entity.y], name: entity.name} : null;
    }, step);
    assert(target, 'No runtime contact of kind ' + step.actorKind);
    const stats = {steps: 0, fullSurfaceJourney: true};
    if (target.id) await helpers.interact(page, target.id, stats);
    else {
      await helpers.walk(page, target.at, stats, true);
      const nearby = page.locator('#world-contact').and(page.getByRole('button', {name: target.name, exact: true}));
      if (await nearby.isVisible()) await nearby.click();
      else await helpers.clickWorld(page, target.at, step.actorKind);
    }
  } else if (step.kind === 'career-walk') {
    const origin = await page.evaluate(() => Scene.pos());
    for (let leg = 0; leg < 140; leg++) {
      const next = await page.evaluate(origin => {
        const {A, S} = window.__bw;
        const job = A.worlds[A.world].careerContracts?.active?.[S.uid];
        if (!job) throw Error('No accepted career stage');
        if (job.credited >= CareerContracts.required(job)) return null;
        const {P, movementClear, map} = Scene.debug();
        const dirs = [['ArrowLeft', -1, 0], ['ArrowRight', 1, 0], ['ArrowUp', 0, -1], ['ArrowDown', 0, 1]];
        const choices = dirs.map(([key, dx, dy]) => {
          let x = P.x, y = P.y, steps = 0;
          while (steps < 8 && movementClear(x+dx, y+dy, x, y) && !map.occ.has((y+dy)*map.w+x+dx)) {
            x += dx;
            y += dy;
            steps++;
          }
          return {key, steps, score: Math.min(3, steps)*5 - Math.max(0, Math.abs(x-origin[0])+Math.abs(y-origin[1])-8)};
        }).filter(row => row.steps).sort((a, b) => b.score - a.score);
        if (!choices.length) throw Error('No locally walkable career work leg');
        return choices[0].key;
      }, origin);
      if (!next) return;
      await page.keyboard.down(next);
      try { await page.waitForTimeout(675); } finally { await page.keyboard.up(next); }
    }
    assert.fail('Career walking did not satisfy the native stage within 140 legs');
  } else if (step.kind === 'career-open-stage') {
    const id = await page.evaluate(() => {
      const {A, S} = window.__bw;
      return A.worlds[A.world].careerContracts?.active?.[S.uid]?.id;
    });
    assert(id, 'No accepted career stage to open');
    await page.locator('[data-menu-page="profession.orders"]:visible [data-menu-action="inspect"][data-menu-target=' +
      JSON.stringify(id) + ']').click();
    await page.locator('[data-menu-page="profession.order"]:visible [data-menu-action="run"][data-menu-target=' +
      JSON.stringify(id) + ']').click();
  } else if (step.kind === 'close-public-menu') {
    const view = page.locator('#registered-menu [data-menu-page]:not([hidden]):not([inert])');
    for (let count = 0; count < 8 && await view.isVisible(); count++) {
      await view.getByRole('button', {name: 'Close', exact: true}).click();
    }
    assert(!await view.isVisible(), 'Registered menu remained open');
  } else if (step.kind === 'click') {
    const scope = page.locator(step.selector);
    const item = step.button ? scope.getByRole('button', {name: step.button, exact: true}) : scope;
    await (step.last ? item.last() : item).click();
  } else if (step.kind === 'fill') {
    await page.locator(step.selector).fill(step.text);
  } else if (step.kind === 'select-earned-item') {
    const item = await page.evaluate(before => {
      return window.__bw.S.inv.find(row => !before.includes(row.id))?.id ?? null;
    }, initialItems);
    assert(item, 'No newly earned item available for this sale');
    await page.locator('[data-menu-page="shop.stallkeeper"]:visible [data-menu-action="toggle"][data-menu-target=' +
      JSON.stringify(item) + ']').click();
  } else if (step.kind === 'sql') {
    const query = step.answer === 'reference' ? await page.evaluate(() => {
      return (window.__bw.curriculumQuestion ?? window.__bw.Q)?.task?.sql;
    }) : step.text;
    assert(typeof query === 'string' && query.trim(), 'No executable SQL answer for the current task');
    if (step.responseMs) {
      assert(Number.isSafeInteger(step.responseMs) && step.responseMs <= 60000 && step.responseMs > 0);
      await page.waitForTimeout(step.responseMs);
    }
    const registered = page.locator('[data-menu-page="profession.curriculum.query"]:visible');
    if (await registered.isVisible()) {
      await registered.getByRole('textbox', {name: 'SQL query'}).fill(query);
      await registered.getByRole('button', {name: 'Run', exact: true}).click();
    } else {
      await page.locator(step.editor ?? '#enc:visible #sql').fill(query);
      await page.locator(step.submit ?? '#enc:visible #kb [data-fn="run"]').click();
    }
  } else if (step.kind === 'wait') {
    assert(Number.isSafeInteger(step.ms) && step.ms > 0 && step.ms <= 60000);
    await page.waitForTimeout(step.ms);
  } else if (step.kind === 'walk') {
    assert(typeof step.target === 'string', 'Travel requires a public runtime entity ID');
    await helpers.walk(page, step.target, {steps: 0, fullSurfaceJourney: true}, step.adjacent !== false);
  } else {
    assert.fail('Unsupported browser step ' + step.kind);
  }
  if (step.expect) {
    await page.locator(step.expect.selector).filter(step.expect.text
      ? {hasText: step.expect.text} : {}).waitFor({state: 'visible'});
  }
}

async function play(browser, url, folder, input) {
  const steps = input.policy.steps;
  if (!Array.isArray(steps) || !steps.length) return {
    status: 'unavailable', reason: 'No browser action sequence for this case', events: []
  };
  const helpers = {...require(join(folder, 'game/test/browser/dungeon-helper.js')),
    ...require(join(folder, 'game/test/browser/first-day-helper.js'))};
  const context = await browser.newContext({viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
  try {
    const origin = new URL(url).origin;
    await context.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    await page.addInitScript(({account, seed}) => {
      localStorage.setItem('brasswake.acct.v10', JSON.stringify(account));
      localStorage.setItem('brasswake.sound', JSON.stringify({mu: 0, fx: 0}));
      let state = seed >>> 0;
      Math.random = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
      };
    }, {account: bootFixture(folder, input), seed: input.seed});
    await page.goto(url + '/index.html?visual_test=1', {waitUntil: 'domcontentloaded'});
    await page.locator('#artload').waitFor({state: 'hidden', timeout: 60000});
    await page.locator('[data-menu-action="session.play"]').first().click();
    await require(join(folder, 'game/test/browser/intro-helper.js')).waitForSavedCharacter(page);
    await page.waitForFunction(() => window.__bw?.S && Scene.pos() && !Scene.debug().map?.pending, null, {timeout: 60000});
    await helpers.dismiss(page);
    if (input.policy.fixture === 'prepared-open-field') {
      await page.evaluate(() => {
        const {S, A} = window.__bw;
        const context = {actor: S, worldId: A.world, kitId: 'field', inventory: ProfessionInventory};
        if (!FieldKits.grant(context, FarmField.tools.hoe)) throw Error('Could not prepare the public Field Satchel');
        Scene.farmRefresh();
      });
    }
    if (steps.some(step => step.sleep)) {
      const supported = await page.evaluate(() => {
        if (typeof WorldCalendar === 'undefined' || typeof WorldCalendar.sleepCommit !== 'function') return false;
        window.__seasonStudySkips = [];
        const original = WorldCalendar.sleepCommit;
        WorldCalendar.sleepCommit = function (state, preview) {
          const result = original.call(this, state, preview);
          if (result) window.__seasonStudySkips.push({
            ms: preview.skipMs, departure: preview.before.absoluteDay, wake: preview.wake.elapsedMs
          });
          return result;
        };
        return true;
      });
      if (!supported) return {status: 'unavailable', reason: 'The frozen runtime has no world sleep callback', events: []};
    }
    let last = await inspect(page);
    const opening = last;
    const initialItems = await page.evaluate(() => window.__bw.S.inv.map(item => item.id));
    const events = [];
    let failure;
    for (const [offset, step] of steps.entries()) {
      const serial = offset + 1;
      try {
        await execute(page, step, helpers, initialItems);
      } catch (error) {
        failure = {step: serial, message: String(error.message).split('\n')[0],
          surfaces: await page.evaluate(() => [...document.querySelectorAll('[data-menu-page]:not([hidden]):not([inert])')]
            .map(node => ({page: node.dataset.menuPage, actions: [...new Set([...node.querySelectorAll('[data-menu-action]')]
              .map(button => button.dataset.menuAction))]})))};
      }
      const current = await inspect(page);
      if (!failure && step.requireProduct &&
          (current.products?.[step.requireProduct] ?? 0) <= (last.products?.[step.requireProduct] ?? 0)) {
        failure = {step: serial, message: 'Native action did not add the expected product'};
      }
      const observed = stepEvents(last, current, failure && !step.sleep ? {...step, sleep: false} : step, serial);
      events.push(...observed);
      if (!failure && step.milestone) events.push({type: 'milestone', id: 'step-' + serial, name: step.milestone});
      if (step.routeLeg) {
        const {routeId, mode, direction} = step.routeLeg;
        assert(['walk', 'contact'].includes(step.kind), 'Only actual walking or contact steps can record a browser route leg');
        if (step.kind === 'contact') assert(step.expect, 'A contact leg requires the expected interaction surface');
        events.push({type: 'route', routeId, mode, direction, arrived: !failure,
          durationMs: observed.filter(event => event.type === 'time').reduce((total, item) => total + item.foreground, 0),
          reason: failure ? 'endpoint-unreachable' : undefined,
          season: current.calendar?.season ?? 'unobserved'});
      }
      last = current;
      if (failure) break;
    }
    const target = input.policy.targetLevel;
    const route = input.policy.captureRoute;
    if (route) {
      assert(!events.some(event => event.type === 'route'), 'Capture either a whole leg or an individual walk');
      const position = await page.evaluate(({region, endpoint}) => {
        const terminal = Scene.find(entity => entity.id === endpoint);
        return Scene.region() === region && !!terminal && Number.isFinite(Scene.debug().interactionDistance(terminal));
      }, route);
      if (!position && !failure) failure = {step: steps.length, message: 'Native route endpoint invalid'};
      const durationMs = events.filter(event => event.type === 'time').reduce((total, event) => total + event.foreground, 0);
      events.push({type: 'route', routeId: input.routeId, mode: route.mode, direction: route.direction,
        arrived: !failure, durationMs, season: opening.calendar?.season ?? 'unobserved',
        reason: failure ? 'endpoint-unreachable' : undefined});
    }
    const status = failure ? 'failed' : target && last.level < target ? 'censored' : 'completed';
    return {status, reason: failure ? 'Browser action failed at step ' + failure.step
      : status === 'censored' ? 'Target level not reached after declared actions' : undefined, failure,
      opening: opening.balance, closing: last.balance, events, method: 'local-browser-actions', diagnostics: {
        calendarBefore: opening.calendar, calendarAfter: last.calendar, finalLevel: last.level, failure
      }};
  } finally {
    await context.close();
  }
}

async function openBrowser(folder, modules, {rebuild = true} = {}) {
  const game = join(folder, 'game');
  process.env.NODE_PATH = modules;
  require('node:module').Module._initPaths();
  const runnerEnv = {...process.env, BW_DIST: 'dist', BW_TEST_PORT: '0'};
  for (const key of Object.keys(runnerEnv)) {
    if (key.startsWith('BW_') && !['BW_DIST', 'BW_TEST_PORT'].includes(key)) delete runnerEnv[key];
  }
  if (rebuild) execFileSync(process.execPath, ['build.js'], {cwd: game, env: runnerEnv, stdio: 'inherit'});
  const server = spawn(process.execPath, ['test/server.js'], {cwd: game, env: runnerEnv, stdio: ['ignore', 'pipe', 'inherit']});
  let browser;
  try {
    const url = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Local browser server did not start')), 10000);
      server.stdout.on('data', data => {
        const port = String(data).match(/http:\/\/localhost:(\d+)/)?.[1];
        if (port) {
          clearTimeout(timer);
          resolve('http://localhost:' + port);
        }
      });
      server.on('error', error => {clearTimeout(timer); reject(error);});
      server.on('exit', () => {clearTimeout(timer); reject(Error('Local browser server exited'));});
    });
    browser = await require(join(modules, '@playwright/test')).chromium.launch();
    return {
      bundle: join(game, 'dist/index.html'), play: input => play(browser, url, folder, input),
      async close() {try {await browser.close();} finally {server.kill();}}
    };
  } catch (error) {
    server.kill();
    await browser?.close();
    throw error;
  }
}

module.exports = {openBrowser, stepEvents};
