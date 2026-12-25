const { test, expect } = require('@playwright/test');
const {prepareFishingRod}=require('./first-day-helper');
const {registeredPage,registeredAction,closeRegisteredPage}=require('./menu-helpers');
const {findShoreFish,hookNativeFish,submitHookedFish}=require('./fishing-fixture');
const fs = require('node:fs');
const path = require('node:path');
const { screenshot, observeErrors } = require('./flow');
const { drivePath } = require('./movement');
const audioSource = fs.readFileSync(path.join(__dirname, '../../src/audio.js'), 'utf8');
const effectSource = fs.readFileSync(path.join(__dirname, '../../src/effects.js'), 'utf8');

test('production audio uses generated samples and persistent independent controls', async ({ page, baseURL }, info) => {
  test.setTimeout(120000);
  const errors = observeErrors(page);
  const url = new URL('/index.html', baseURL);
  url.hostname = '127.0.0.1';
  await require('./audio-release').audioRelease(page, info, url.href);
  expect(errors).toEqual([]);
});

// These cases inject faults in individual audio requests. The production sound
// and offline tests keep their normal service worker.
const audioFaultTest = test.extend({ serviceWorkers: 'block' });

async function expectUnavailableEntrySound(page) {
  const state = await page.evaluate(() => ({
    standard: !!window.AudioContext,
    prefixed: !!window.webkitAudioContext,
    context: Sound.state(),
    playing: Sound.playing()
  }));
  expect(state).toEqual({ standard: false, prefixed: false, context: 'none', playing: null });
  await expect(page.locator('#artload')).toBeHidden();
  await expect(page.locator('#startup-sound-actions')).toBeHidden();
}

audioFaultTest('character entry holds gameplay for delayed music and effects', async ({ page, baseURL }, info) => {
  test.setTimeout(120000);
  const url = new URL('/index.html', baseURL);
  url.hostname = '127.0.0.1';
  await page.goto(url.href);
  await expect(page.locator('#artload')).toBeHidden({ timeout: 45000 });
  const { available, preferences } = await page.evaluate(() => ({
    available: !!(window.AudioContext || window.webkitAudioContext), preferences: Sound.pref()
  }));
  const holds = [/\/art\/mu\/m_wild_coast(?:_[a-z]+)?\.mp3$/, /\/art\/fx\/s_step_snow_1\.wav$/].map(pattern => ({
    pattern, requested: false, gate: Promise.withResolvers()
  }));
  if (available) {
    for (const hold of holds) await page.route(hold.pattern, async route => {
      hold.requested = true;
      await hold.gate.promise;
      await route.continue();
    });
  }
  const cover = page.locator('#artload'), app = page.locator('#app');
  try {
    await page.locator('[data-menu-page="start.world"]:visible [data-menu-action="session.new"]:not([aria-disabled="true"])').first().click();
    await require('./creation-helper').chooseCreationAppearance(page, 'Cold Audio', 'mage');
    await page.locator('[data-menu-page="start.appearance"]:visible').getByRole('button', { name: 'Begin', exact: true }).click();
    if (available) {
      await expect.poll(() => holds.every(hold => hold.requested), { timeout: 45000 }).toBe(true);
      await expect(cover).toBeVisible();
      expect(await app.evaluate(el => el.inert)).toBe(true);
      await screenshot(page, info, 'entry-audio-loading');
      holds[0].gate.resolve();
      await page.waitForFunction(() => Sound.status().cached.some(id => id.startsWith('m_wild_coast')));
      expect(await app.evaluate(el => el.inert)).toBe(true);
      holds[1].gate.resolve();
    }
    await expect(cover).toBeHidden({ timeout: 45000 });
    expect(await app.evaluate(el => el.inert)).toBe(false);
    if (available) {
      const first = await page.evaluate(() => ({ playing: Sound.playing(), effects: Sound.status().effects.cached }));
      expect(first.playing).toMatch(/^m_wild_coast(?:_|$)/);
      expect(first.effects).toEqual(expect.arrayContaining(['s_click', 's_step_snow_1']));
    } else {
      await expectUnavailableEntrySound(page);
      await expect(page.locator('#hud .hud-id b')).toHaveText('Cold Audio');
      expect(await page.evaluate(() => Sound.pref())).toEqual(preferences);
      expect(holds.map(hold => hold.requested)).toEqual([false, false]);
    }
  } finally {
    for (const hold of holds) hold.gate.resolve();
  }
});

async function expectStartupLayout(cover) {
  const problems = await cover.evaluate(root => {
    const problems = [];
    const elements = [...root.querySelectorAll('h1, #startup-status, progress, button')]
      .filter(node => node.getClientRects().length > 0);
    const bounds = root.getBoundingClientRect();
    const right = Math.min(bounds.right, window.innerWidth);
    const bottom = Math.min(bounds.bottom, window.innerHeight);
    const rects = elements.map(node => node.getBoundingClientRect());
    elements.forEach((node, index) => {
      const rect = rects[index];
      const label = node.id || node.tagName;
      if (rect.left < Math.max(0, bounds.left) || rect.top < Math.max(0, bounds.top) ||
          rect.right > right || rect.bottom > bottom) problems.push(label + ' extends past the visible cover');
      for (const other of rects.slice(index + 1)) {
        if (rect.left < other.right && rect.right > other.left && rect.top < other.bottom &&
            rect.bottom > other.top) problems.push(label + ' overlaps another element');
      }
      if (node.tagName === 'BUTTON') {
        if (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)
          problems.push(label + ' clips its label');
        const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        if (!node.contains(target)) problems.push(label + ' cannot receive a tap');
      }
    });
    return problems;
  });
  expect(problems).toEqual([]);
}

async function checkAudioEntryRecovery(page, baseURL, info, retry) {
  const { chooseCreationAppearance, openSettings, sessionAction, sessionPage } = require('./session-ui');
  const { skipArrival, waitForSavedCharacter } = require('./intro-helper');
  if (info.project.use.isMobile) await page.setViewportSize({ width: 390, height: 720 });
  const name = retry ? 'Retry Traveller' : 'Continue Crew';
  const url = new URL('/index.html', baseURL);
  url.hostname = '127.0.0.1';
  const cover = page.locator('#artload');
  await page.goto(url.href);
  await expect(cover).toBeHidden({ timeout: 45000 });
  await sessionAction(page, 'new').first().click();
  await chooseCreationAppearance(page, name, 'mage');
  await sessionAction(page, 'begin').click();
  await skipArrival(page, name);
  await openSettings(page);
  const coach = page.locator('[data-a=coachok]');
  if (await coach.isVisible()) await coach.click();
  const settings = sessionPage(page, 'settings');
  const music = settings.getByRole('slider', { name: 'Music volume' });
  const effects = settings.getByRole('slider', { name: 'Effects volume' });
  await music.press('ArrowLeft');
  await effects.press('ArrowLeft');
  await expect(music).toHaveAttribute('aria-valuetext', '44%');
  await expect(effects).toHaveAttribute('aria-valuetext', '69%');
  const preferences = await page.evaluate(() => Sound.pref());
  expect(preferences).toEqual({ mu: 1, fx: 1, muVolume: 44, fxVolume: 69 });

  await page.reload();
  await expect(cover).toBeHidden({ timeout: 45000 });
  expect(await page.evaluate(() => Sound.pref())).toEqual(preferences);
  const available = await page.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  const townMusic = /\/art\/mu\/m_tallyport(?:_day|_night)?\.mp3$/;
  const firstFailure = Promise.withResolvers();
  const resumeAfterEntry = Promise.withResolvers();
  let destination = '';
  const deliberateFailures = [], otherFailures = [], pageErrors = [];
  page.on('pageerror', error => pageErrors.push(String(error)));
  page.on('response', response => {
    if (response.status() < 400) return;
    if (response.url() === destination && response.status() === 503 &&
        response.headers()['x-brasswake-test-failure'] === 'audio-entry') deliberateFailures.push(response.url());
    else otherFailures.push({ url: response.url(), status: response.status() });
  });
  if (available) await page.route(townMusic, async route => {
    if (destination) {
      if (!retry) await resumeAfterEntry.promise;
      return route.continue();
    }
    destination = route.request().url();
    await firstFailure.promise;
    await route.fulfill({ status: 503, headers: { 'x-brasswake-test-failure': 'audio-entry' }, body: '' });
  });
  try {
    const app = page.locator('#app');
    await sessionAction(page, 'play').filter({ hasText: name }).click();
    if (available) {
      await expect.poll(() => destination, { timeout: 45000 }).toMatch(townMusic);
      await expect(cover).toBeVisible();
      expect(await app.evaluate(node => node.inert)).toBe(true);
      await expectStartupLayout(cover);
      await screenshot(page, info, 'audio-entry-loading');

      firstFailure.resolve();
      const retryButton = cover.getByRole('button', { name: 'Try sound again', exact: true });
      const continueButton = cover.getByRole('button', { name: 'Continue without waiting', exact: true });
      await expect(retryButton).toBeVisible({ timeout: 45000 });
      await expect(continueButton).toBeVisible();
      expect(deliberateFailures).toEqual([destination]);
      expect(await app.evaluate(node => node.inert)).toBe(true);
      await expectStartupLayout(cover);
      await screenshot(page, info, 'audio-entry-recovery');

      const action = retry ? retryButton : continueButton;
      if (info.project.use.hasTouch) await action.tap();
      else await action.click();
    }
    await waitForSavedCharacter(page);
    await expect(page.locator('#hud')).toContainText(name);
    const state = await page.evaluate(() => ({
      audio: Sound.status(),
      preferences: Sound.pref(),
      persisted: JSON.parse(localStorage.getItem('brasswake.sound'))
    }));
    if (available) {
      const id = path.basename(new URL(destination).pathname, '.mp3');
      if (retry) {
        expect(state.audio.playing).toBe(id);
        expect(state.audio.effects.cached).toEqual(expect.arrayContaining(['s_click', 's_step_stone_1']));
      } else {
        expect(state.audio.cached).not.toContain(id);
      }
    } else {
      await expectUnavailableEntrySound(page);
      expect(deliberateFailures).toEqual([]);
      expect(await app.evaluate(node => node.inert)).toBe(false);
    }
    expect(state.preferences).toEqual(preferences);
    expect(state.persisted).toEqual(preferences);
    expect(otherFailures).toEqual([]);
    expect(pageErrors).toEqual([]);
  } finally {
    firstFailure.resolve();
    resumeAfterEntry.resolve();
  }
}

audioFaultTest('character entry retries failed destination music through the loading screen', async ({ page, baseURL }, info) => {
  test.setTimeout(240000);
  await checkAudioEntryRecovery(page, baseURL, info, true);
});

audioFaultTest('character entry can continue after failed destination music without changing sound preferences', async ({ page, baseURL }, info) => {
  test.setTimeout(240000);
  await checkAudioEntryRecovery(page, baseURL, info, false);
});

// A real second document edits the same synthetic account. A missed event
// models a suspended first tab. No API in this test edits the live game.
audioFaultTest('deleted world stays gone when another tab continues after an audio load failure', async ({page,context,baseURL},info)=>{
  test.setTimeout(240000);
  const {sessionAction,sessionPage,chooseWorld}=require('./session-ui');
  const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
  const key='brasswake.acct.v10', account=fixtureAccount();
  account.world=1;
  for (const [i,name] of ['Keeper','Retired'].entries()) {
    const w=account.worlds[i];
    w.cur=w.main=0;
    w.slots[0]=fixtureCharacter({name});
  }
  const url=new URL('/index.html',baseURL);
  url.hostname='127.0.0.1';
  const read=p=>p.evaluate(k=>localStorage.getItem(k),key);
  const failures=[],errors=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.addInitScript(({key,account})=>{
    if (sessionStorage.getItem('seeded-owner')) return;
    sessionStorage.setItem('seeded-owner','yes');
    localStorage.setItem(key,JSON.stringify(account));
    addEventListener('storage',e=>{if(e.key===key)e.stopImmediatePropagation();},{capture:true});
  },{key,account});
  await page.goto(url.href);
  const cover=page.locator('#artload');
  await expect(cover).toBeHidden({timeout:45000});
  const play=sessionAction(page,'play').filter({hasText:'Retired'});
  await expect(play).toBeVisible();
  const audio=await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext));
  const proceed=cover.getByRole('button',{name:'Continue without waiting',exact:true});
  page.on('response',r=>{if(r.status()>=400) failures.push([r.status(),r.headers()['x-test-episode']]);});
  if (audio) {
    await page.route(/\/art\/mu\/m_tallyport(?:_day|_night)?\.mp3(?:\?.*)?$/,route=>
      route.fulfill({status:503,headers:{'x-test-episode':'missing-track'},body:''}),{times:1});
    await play.click();
    await expect(proceed).toBeVisible({timeout:60000});
    expect(await page.locator('#app').evaluate(n=>n.inert)).toBe(true);
    expect(failures).toEqual([[503,'missing-track']]);
  } else {
    expect(await page.evaluate(()=>Sound.state())).toBe('none');
    await info.attach('audio-unavailable',{body:'No Web Audio. Verify the same two-tab stale Play boundary.',contentType:'text/plain'});
  }
  const observer=await context.newPage(), editor=await context.newPage();
  try {
    editor.on('pageerror',error=>errors.push(String(error)));
    const blank=new URL('/read-only-observer',url).href;
    await observer.route(blank,r=>r.fulfill({contentType:'text/html',body:'<title>Observer</title>'}));
    await observer.goto(blank);
    await editor.goto(url.href);
    await expect(sessionAction(editor,'play')).toContainText('Retired',{timeout:45000});
    const previous=JSON.parse(await read(observer));
    await sessionAction(editor,'deleteWorld').click();
    await sessionPage(editor,'start.delete.warning').getByRole('button',{name:'Continue to verification'}).click();
    const verify=sessionPage(editor,'start.delete.verify');
    await verify.getByRole('textbox',{name:'Confirmation'}).fill('DELETE WORLD 2');
    await verify.getByRole('button',{name:'Permanently delete world'}).click();
    await expect(sessionPage(editor,'start.world').getByRole('button',{name:/New character/}).first()).toBeVisible();
    const removed=await read(editor);
    const saved=JSON.parse(removed);
    expect(saved.rev).toBeGreaterThan(previous.rev);
    expect(saved.worlds[1].slots.every(slot=>slot===null)).toBe(true);
    expect(saved.worlds[0].slots[0].uid).toBe('keeper');
    await expect.poll(()=>read(observer)).toBe(removed);
    await expect.poll(()=>read(page)).toBe(removed);
    const recovery=sessionPage(page,'settings.saves.recovery');
    // A focus/visibility check may already have canceled entry.
    const canceled=await recovery.isVisible();
    await info.attach('ownership-boundary',{contentType:'application/json',
      body:JSON.stringify({audio,trigger:canceled?'early-owner-check':audio?'continue':'stale-play'})});
    if (!canceled) {
      const stale=audio?proceed:play;
      if(info.project.use.hasTouch) await stale.tap();
      else await stale.click();
    }
    await expect(recovery.getByRole('heading',{name:'Save needs recovery'})).toBeVisible();
    await expect(play).toHaveCount(0);
    await expect(proceed).toBeHidden();
    // The persistent HUD shell is behind the recovery sheet. It must not
    // identify the deleted player or permit movement.
    await expect(page.locator('#hud')).not.toContainText('Retired');
    await expect(page.locator('[aria-label="Movement joystick"]:not([aria-disabled="true"]):visible')).toHaveCount(0);
    await expect(recovery).toContainText('The save on this device changed.');
    await expect(sessionAction(page,'play')).toHaveCount(0);
    expect(await read(page)).toBe(removed);
    expect(await read(observer)).toBe(removed);
    await page.reload();
    await expect(sessionPage(page,'start.world').getByRole('button',{name:/New character/}).first()).toBeVisible({timeout:45000});
    await expect(play).toHaveCount(0);
    await chooseWorld(page,0);
    await expect(sessionAction(page,'play')).toContainText('Keeper');
    expect(JSON.parse(await read(page)).worlds[1].slots.every(s=>s===null)).toBe(true);
    expect(failures).toEqual(audio?[[503,'missing-track']]:[]);
    expect(errors).toEqual([]);
  } finally { await editor.close(); await observer.close(); }
});

async function fixture(page) {
  await page.goto('/__visual?scene=tallyport');
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'tallyport', { timeout: 45000 });
  const f = page.frames().find(f => f.url().includes('visual_test=1'));
  await f.evaluate(() => {
    window.__sounds = []; const fn = Sound.sfx;
    Sound.sfx = (name, detail) => { __sounds.push({ name, detail }); fn(name, detail); };
    Scene.pause();
  });
  return f;
}

test('every effect and all spell variants render audio or safely handle unavailable audio', async ({ page }) => {
  const result = await page.evaluate(async ({ audioSource, effectSource }) => {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const getEffects = new Function(effectSource + '; return Effects;');
    const make = (ctx, preference) => {
      const listeners = {}, store = {};
      const Sound = new Function('Effects', 'window', 'navigator', 'document', 'localStorage', 'setInterval', audioSource + '; return Sound;')(
        getEffects(), { AudioContext: ctx ? function () { return new Proxy(ctx, { get(target, key) { if (key === 'state') return 'running'; const v = Reflect.get(target, key, target); return typeof v === 'function' ? v.bind(target) : v; } }); } : undefined }, {},
        { addEventListener(k, fn) { listeners[k] = fn; } }, { getItem: () => preference || null, setItem(k, v) { store[k] = v; } }, () => 1);
      listeners.pointerdown(); return { Sound, store };
    };
    if (!AC) { const { Sound } = make(null); for (const name of Sound.effects()) Sound.sfx(name); Sound.setFx(false); return { unavailable: true, state: Sound.state(), muted: !Sound.pref().fx }; }
    const jobs = make(null).Sound.effects().filter(name => name !== 'ambient').map(name => ({ name }));
    for (const detail of ['harbour', 'market', 'hearth', 'cave', 'drip', 'draft']) jobs.push({name:'ambient',detail});
    for (const s of getEffects().spells()) for (const rare of [false, true]) for (const name of ['cast', 'spellHit']) jobs.push({ name, detail: { ...s, rare } });
    for (const family of ['bird', 'small', 'beast', 'dragon', 'spirit', 'stone', 'insect', 'wet', 'bow', 'swing']) jobs.push({ name: 'creature', detail: family });
    const output = [];
    for (const job of [...jobs, { name: 'combat-burst', combo: true }, { name: 'cast', muted: true }]) {
      const ctx = new AC(1, 96000, 48000), { Sound, store } = make(ctx);
      if (job.muted) Sound.setFx(false);
      if (job.combo) { Sound.sfx('cast', getEffects().spell(4, true)); Sound.sfx('spellHit', getEffects().spell(5, true)); Sound.sfx('hurt'); Sound.sfx('win'); Sound.sfx('heal'); Sound.sfx('coins'); }
      else Sound.sfx(job.name, job.detail);
      const d = (await ctx.startRendering()).getChannelData(0);
      let peak = 0, energy = 0; for (const x of d) { peak = Math.max(peak, Math.abs(x)); energy += x * x; }
      if (!Number.isFinite(energy) || peak >= 1 || (job.muted ? energy !== 0 : energy === 0)) throw Error(JSON.stringify({ job, peak, energy }));
      if (job.muted && !Object.values(store).some(v => JSON.parse(v).fx === 0)) throw Error('Mute was not persisted');
      output.push({ name: job.name, id: job.detail?.id, peak });
    }
    return { count: output.length, maxPeak: Math.max(...output.map(x => x.peak)) };
  }, { audioSource, effectSource });
  if (result.unavailable) expect(result).toEqual({ unavailable: true, state: 'none', muted: true });
  else { expect(result.count).toBeGreaterThan(60); expect(result.maxPeak).toBeLessThan(1); }
});

test('all 292 effect samples decode with exact timing, headroom and responsive onsets', async ({ page }) => {
  test.setTimeout(120000);
  const f = await fixture(page);
  const result = await f.evaluate(async () => {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) return { available: false };
    const ctx = new AC(1, 1, 44100), rows = [];
    for (const [id, duration] of Object.entries(Sound.SAMPLES)) {
      const response = await fetch('art/fx/' + id + '.wav');
      if (!response.ok) throw Error(id + ': HTTP ' + response.status);
      const b = await ctx.decodeAudioData(await response.arrayBuffer());
      if (Math.abs(b.duration - duration) > 2 / 22050) throw Error(id + ': duration mismatch');
      let peak = 0, energy = 0;
      const y = b.getChannelData(0);
      for (const value of y) {
        if (!Number.isFinite(value)) throw Error(id + ': non-finite sample');
        peak = Math.max(peak, Math.abs(value)); energy += value * value;
      }
      if (!(peak > .001 && peak < .6 && energy > .0001)) throw Error(id + ': invalid energy/headroom');
      const first = y.findIndex(value => Math.abs(value) > peak * .01) / b.sampleRate;
      if (first < 0 || first >= (id.startsWith('s_ambient_') ? .15 : .06)) throw Error(id + ': late onset ' + first);
      if (y.slice(-Math.round(.015*b.sampleRate)).some(v => Math.abs(v) > .0002)) throw Error(id + ': cut-off decay');
      rows.push({ id, duration: b.duration, peak, first });
    }
    return { available: true, rows };
  });
  if (result.available) expect(result.rows).toHaveLength(292);
  else expect(await f.evaluate(() => !!(window.OfflineAudioContext || window.webkitOfflineAudioContext))).toBe(false);
});

test('creature calls, landed damage, defeat and hoof samples follow actual scene events', async ({ page }) => {
  const f = await fixture(page);
  const stock = await f.evaluate(() => {
    __sounds.length = 0;
    __bw.HOST.interact({ kind: 'stock', st: 's4' });
    return __sounds.filter(v => v.name === 'animal');
  });
  expect(stock).toEqual([{ name: 'animal', detail: 's4' }]);
  await f.getByRole('button', {name:'Settings', exact:true}).click();
  const result = await f.evaluate(async () => {
    const enemy = Scene.find(e => e.kind === 'mon' && e.inst.tpl === 'b102');
    const target = { ...enemy, inst:{...enemy.inst}, dead:0, name:'Harbor Gull', dying:undefined, terr:null };
    const hasAudio = Sound.state() !== 'none';
    if (hasAudio) {
      Sound.primeVoice('b102', 'bird');
      Sound.sfx('hoof', 'stone');
      const start = performance.now();
      while (performance.now() - start < 15000) {
        const ids = Sound.status().effects.cached;
        if (['s_call_b102','s_wound_bird','s_fall_bird'].every(k => ids.includes(k)) &&
            ids.some(k => k.startsWith('s_hoof_stone_'))) break;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
    __sounds.length = 0;
    Scene.FX.swing(target, 'me', 'swords');
    const call = Sound.status().effects.lastSample;
    Scene.FX.hit(target, 'miss'); Scene.FX.hit(target, 'guarded'); Scene.FX.hit(target, '+3');
    const before = __sounds.filter(v => v.name === 'wound').length;
    Scene.FX.swing('me', target, 'archery');
    Scene.FX.hit(target, 'âˆ’2', '#fff', false, false, true);
    const flying = __sounds.filter(v => v.name === 'wound').length;
    Scene.debug().advanceEffects(.3);
    const hurt = Sound.status().effects.lastSample;
    Scene.corpse(target, {}); Scene.corpse(target, {});
    const fall = Sound.status().effects.lastSample;
    await new Promise(resolve => setTimeout(resolve, 50));
    Sound.sfx('hoof','stone');
    return { hasAudio, call, before, flying, hurt, fall, hoof:Sound.status().effects.lastSample,
      voices:__sounds.filter(v => ['creature','wound','fall'].includes(v.name)) };
  });
  expect(result.before).toBe(0); expect(result.flying).toBe(0);
  expect(result.voices).toEqual([{name:'creature',detail:'b102'},{name:'wound',detail:'bird'},{name:'fall',detail:'bird'}]);
  if (result.hasAudio) {
    expect(result.call).toBe('s_call_b102'); expect(result.hurt).toBe('s_wound_bird');
    expect(result.fall).toBe('s_fall_bird'); expect(result.hoof).toMatch(/^s_hoof_stone_[12]$/);
  }
});

// Boot a real saved slot. The art-review fixture removes all characters and
// recreates the entire arrival on every reload, including synthetic gestures.
async function soundReader(page) {
  const {fixtureAccount,fixtureCharacter}=require('./progression-fixture');
  const {sessionAction}=require('./session-ui');
  const {waitForSavedCharacter}=require('./intro-helper');
  const account=fixtureAccount(), world=account.worlds[0];
  world.main=world.cur=0;
  world.slots[0]=fixtureCharacter({name:'Sound Reader',uid:'sound-reader',path:'mage',pos:[320,933]});
  await page.addInitScript(account=>{
    const key='brasswake.acct.v10';
    if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(account));
  },JSON.parse(JSON.stringify(account)));
  const enter=async()=>{
    await expect(page.locator('#artload')).toBeHidden({timeout:45000});
    await sessionAction(page,'play').first().click();
    await waitForSavedCharacter(page);
    expect(await page.evaluate(()=>[__bw.S.uid,Scene.region(),Scene.inShip()])).toEqual(['sound-reader',1,false]);
    await page.evaluate(()=>Scene.pause());
  };
  await page.goto('/index.html?visual_test=1');
  await enter();
  return enter;
}

test('generated effects play on the effects bus and stop independently of music', async ({ page }, info) => {
  await soundReader(page);
  const f=page;
  await f.getByRole('button', {name:'Settings', exact:true}).click();
  if (await f.locator('[data-a=coachok]').isVisible()) await f.locator('[data-a=coachok]').click();
  const settings = f.locator('#registered-menu [data-menu-page="settings"]:visible');
  await expect(settings).toBeVisible();
  const available = await f.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  if (available) {
    await f.waitForFunction(() => {
      const cached=Sound.status().effects.cached;
      return Sound.state()==='running' && !document.hidden &&
        ['s_hit','s_door_close'].every(id=>cached.includes(id));
    }, null, { timeout: 20000 });
    const musicEnabled = settings.getByRole('checkbox', {name:'Music', exact:true});
    const effectsEnabled = settings.getByRole('checkbox', {name:'Effects', exact:true});
    await musicEnabled.uncheck();
    const {before,hit,playing}=await f.evaluate(()=>{
      const before=Sound.status().effects.serial;
      Sound.sfx('hit');
      const hit=Sound.status().effects;
      Sound.sfx('door','closing');
      return {before,hit,playing:Sound.status()};
    });
    expect(hit.serial).toBe(before+1);
    expect(hit.lastSample).toBe('s_hit');
    expect(playing.effects.serial).toBe(hit.serial+1);
    expect(playing.playing).toBe(null);
    expect(playing.effects.serial).toBeGreaterThan(before);
    expect(playing.effects.lastSample).toBe('s_door_close');
    await f.waitForFunction(() => ['s_fish_cast', 's_fish_catch', 's_fish_empty'].every(id => Sound.status().effects.cached.includes(id)));
    expect(await f.evaluate(() => ['fishCast', 'fishCatch', 'fishEmpty'].map(cue => {
      Sound.sfx(cue);
      return Sound.status().effects.lastSample;
    }))).toEqual(['s_fish_cast', 's_fish_catch', 's_fish_empty']);
    expect(playing.effects.voices).toBeGreaterThan(0);
    expect(playing.effects.voices).toBeLessThanOrEqual(12);
    expect(playing.effects.bytes).toBeLessThanOrEqual(4 * 1024 * 1024);
    await effectsEnabled.uncheck();
    expect(await f.evaluate(() => Sound.status().effects.voices)).toBe(0);
    await expect(musicEnabled).not.toBeChecked();
    await musicEnabled.check();
    await f.waitForFunction(() => Sound.playing() === 'm_tallyport', null, { timeout: 20000 });
    expect(await f.evaluate(() => Sound.pref())).toEqual({ mu: 1, fx: 0, muVolume: 45, fxVolume: 70 });
  }
  await screenshot(page, info, 'generated-sound-settings');
});

test('sound controls unlock supported audio and persist effects mute across reload', async ({ page }, info) => {
  const enter=await soundReader(page);
  const f=page;
  await f.getByRole('button', {name:'Settings', exact:true}).click();
  if (await f.locator('[data-a=coachok]').isVisible()) await f.locator('[data-a=coachok]').click();
  const settings = f.locator('#registered-menu [data-menu-page="settings"]:visible');
  await expect(settings).toBeVisible();
  const effectsEnabled = settings.getByRole('checkbox', {name:'Effects', exact:true});
  await expect(effectsEnabled).toBeChecked();
  if (info.project.use.hasTouch) await effectsEnabled.tap();
  else await effectsEnabled.uncheck();
  await expect(effectsEnabled).not.toBeChecked();
  const available = await f.evaluate(() => !!(window.AudioContext || window.webkitAudioContext));
  // The accepted gesture requests AudioContext.resume asynchronously.
  if (available) await expect.poll(() => f.evaluate(() => Sound.state())).toBe('running');
  else expect(await f.evaluate(() => Sound.state())).toBe('none');
  await page.waitForLoadState('networkidle');
  await page.reload();
  await enter();
  expect(await f.evaluate(() => Sound.pref().fx)).toBe(0);
});

test('spell flight defers impact, misses fizzle, healing stays separate, and map changes clear effects', async ({ page }, info) => {
  const f = await fixture(page);
  const results = await f.evaluate(() => {
    const out = [];
    const e = Scene.find(e => e.kind === 'mon' && e.r === 1);
    for (let c = 1; c <= 8; c++) for (const rare of [false, true]) {
      Scene.debug().advanceEffects(3); __sounds.length = 0;
      Scene.FX.swing('me', e, 'spell', Effects.spell(c, rare)); Scene.FX.hit(e, '7');
      const before = { sounds: __sounds.map(x => x.name), floats: Scene.debug().effects.floats.length };
      Scene.debug().advanceEffects(.13);
      const flying = Scene.debug().effects.shots.length;
      Scene.debug().advanceEffects(.14);
      out.push({ id: Effects.spell(c).id, rare, before, flying, sounds: __sounds.map(x => x.name), phase: Scene.debug().effects.slashes.at(-1).phase });
    }
    Scene.debug().advanceEffects(3); __sounds.length = 0;
    Scene.FX.swing('me', e, 'spell', Effects.spell(5)); Scene.FX.hit(e, 'miss'); Scene.debug().advanceEffects(.3);
    const miss = { sounds: __sounds.map(x => x.name), phase: Scene.debug().effects.slashes.at(-1).phase };
    __sounds.length = 0; const p = Scene.debug().P; p.flash = 0;
    Scene.FX.heal(); Scene.FX.hit('me', '+8');
    const heal = { sounds: __sounds.map(x => x.name), flash: p.flash };
    Scene.FX.swing('me', e, 'spell', Effects.spell(8)); Scene.hop(p.x, p.y);
    const cleared = Scene.debug().effects.shots.length + Scene.debug().effects.slashes.length;
    return { out, miss, heal, cleared };
  });
  expect(new Set(results.out.map(x => x.id)).size).toBe(8);
  for (const r of results.out) { expect(r.before).toEqual({ sounds: ['cast'], floats: 0 }); expect(r.flying).toBe(1); expect(r.sounds).toEqual(['cast', 'spellHit']); expect(r.phase).toBe('impact'); }
  expect(results.miss).toEqual({ sounds: ['cast', 'miss'], phase: 'fizzle' });
  expect(results.heal).toEqual({ sounds: ['heal'], flash: 0 }); expect(results.cleared).toBe(0);
  // Review the actual renderer with all eight silhouettes at phone-readable scale.
  await f.evaluate(() => {
    Scene.pause();
    const c = document.createElement('canvas'); c.width = 390; c.height = 720;
    c.style.cssText = 'position:fixed;inset:0;width:390px;height:720px;z-index:99999'; document.body.append(c);
    const g = c.getContext('2d'); g.fillStyle = '#24332e'; g.fillRect(0, 0, 390, 720); g.fillStyle = '#f2e4c7'; g.font = '18px Georgia'; g.fillText('Spell images Â· cast / flight / impact', 14, 27);
    const names = ['Spark', 'Frost Dart', 'Sunlance', 'Chain Bolt', 'Fireball', 'Crystal Shard', 'Blizzard', 'Rewrite'];
    for (let i = 0; i < 8; i++) { const y = 72 + i * 80; g.fillStyle = '#f2e4c7'; g.font = '14px Georgia'; g.fillText(names[i] + (i % 2 ? ' Â· rare' : ''), 14, y - 8);
      ['cast', 'flight', 'impact'].forEach((phase, k) => { g.save(); g.translate(65 + k * 125, y + 22); g.scale(2, 2); Effects.drawMagic(g, Effects.spell(i + 1, i % 2), phase, phase === 'impact' ? .3 : .5); g.restore(); });
    }
  });
  await screenshot(page, info, 'magic-gallery');
});

test('game events select actual weapons, activity outcomes, transactions, and chase death cues', async ({ page }, info) => {
  const f = await fixture(page);
  const setup = await f.evaluate(() => {
    const e = Scene.find(e => e.kind === 'mon' && e.r === 1); __bw.S.sk.magery = 100; __bw.S.sk.fencing = 60; __bw.S.eq.weapon = null;
    __sounds.length = 0; Scene.FX.swing('me', e, 'hit'); const physical = __sounds.at(-1).name;
    const families = ['Rat', 'Wolf', 'Gull', 'Spider', 'Stone Golem'].map(name => { Scene.FX.swing({ name, fx:e.fx, fy:e.fy }, 'me', 'hit'); return __sounds.at(-1).detail; });
    const healer=Scene.find(actor=>actor.kind==='healer'&&actor.r===1);
    const {world}=Scene.debug();
    const approach=[[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy])=>[healer.x+dx,healer.y+dy])
      .find(([x,y])=>!world.solid[y*world.w+x]&&!world.occ.has(y*world.w+x));
    const original=Scene.pos();
    Scene.hop(...approach);
    __bw.S.gold=10;
    __bw.HOST.interact(healer);
    return {physical, families, original, healerName:healer.name, draughts:__bw.S.tonics};
  });
  const healer = registeredPage(f, 'shop.healer');
  await expect(healer.getByRole('heading', {name:setup.healerName,exact:true})).toBeVisible();
  const draught = registeredAction(healer, 'toggle', 'town-draught');
  const transaction = () => f.evaluate(() => ({
    gold:__bw.S.gold, draughts:__bw.S.tonics, sounds:__sounds.map(sound => sound.name)
  }));
  const tap = control => info.project.use.hasTouch ? control.tap() : control.click();
  await expect(draught).toBeEnabled();
  await registeredAction(healer, 'details', 'town-draught').click();
  const details = registeredPage(f, 'market.details');
  await expect(details).toContainText('Restores 30 health, in or out of a fight.');
  await details.getByRole('button', {name:'Back',exact:true}).click();
  await f.evaluate(() => { __sounds.length = 0; });
  await tap(draught);
  await tap(registeredAction(healer, 'review-purchase'));
  const review = registeredPage(f, 'shop.healer.review');
  await expect(review.locator('.menu-ui-dock-amount')).toHaveAttribute('aria-label', /10 gold/);
  await tap(registeredAction(review, 'confirm-purchase'));
  await expect(draught).toBeDisabled();
  await expect(draught).toHaveAccessibleName(/Not enough gold\./);
  const buy = await transaction();
  expect({gold:buy.gold, draughts:buy.draughts}).toEqual({gold:0, draughts:setup.draughts+1});
  expect(buy.sounds.filter(name => name === 'coins')).toEqual(['coins']);

  await f.evaluate(() => { __sounds.length = 0; });
  await draught.evaluate(button => button.click());
  expect(await transaction()).toEqual({gold:0, draughts:setup.draughts+1, sounds:[]});

  await healer.getByRole('button', {name:'Close',exact:true}).click();
  await expect(healer).toBeHidden();
  const result = await f.evaluate(original => {
    const e = Scene.find(e => e.kind === 'mon' && e.r === 1);
    Scene.hop(...original);
    __bw.S.hp = 1; e.chase = 5; __sounds.length = 0; __bw.HOST.ambush(e);
    const contactDeath = __sounds.filter(x => x.name === 'death').length, random=Math.random;
    window.__bwFast=true;
    try { Math.random=()=>.01; __bw.Combat.hit(e,__bw.Combat.enemy(e)); } finally { Math.random=random; }
    return {contactDeath, death:__sounds.filter(x => x.name === 'death').length};
  }, setup.original);
  expect(setup.physical).toBe('thrust');
  expect(setup.families).toEqual(['small', 'beast', 'bird', 'insect', 'stone']);
  expect(result.contactDeath).toBe(0);
  expect(result.death).toBe(1);
});

test('magic remains readable during an actual fight', async ({ page }, info) => {
  const f = await fixture(page);
  await f.evaluate(() => {
    const e = Scene.find(e => e.kind === 'mon' && e.r === 1 && e.inst.tpl === 'b102' && !e.inst.elite);
    Scene.warp(e.x - 3, e.y); __bw.HOST.interact(e);
  });
  await f.waitForTimeout(900);
  if (await f.locator('[data-a=coachok]').isVisible()) await f.locator('[data-a=coachok]').click();
  await f.evaluate(() => {
    Scene.pause(); const id=__bw.Combat.snapshot().target.id,e=Scene.find(e=>e.id===id);
    Scene.FX.swing('me', e, 'spell', Effects.spell(5)); Scene.FX.hit(e, '12', '#ffe9a0');
    Scene.debug().advanceEffects(.13); Scene.debug().draw();
  });
  await screenshot(page, info, 'fireball-flight');
  await f.evaluate(() => { Scene.debug().advanceEffects(.14); Scene.debug().advanceEffects(.07); Scene.debug().draw(); });
  await screenshot(page, info, 'fireball-impact');
});

test('crafting and room crossings sound while timed fishing stays quiet', async ({ page }, info) => {
  test.setTimeout(120000);
  const fishingSamples=[];
  page.on('request',request=>{
    const asset=new URL(request.url()).pathname;
    if(/\/art\/fx\/s_fish_/.test(asset))fishingSamples.push(asset);
  });
  const f = await fixture(page);
  const crafts = await f.evaluate(() => {
    const random = Math.random, crafts = [];
    __bw.S.pages.c1 = 1; __bw.S.mats[1] = 200; __bw.S.sk.smith = __bw.S.sk.alchemy = 80;
    const bench=Scene.find(entity=>entity.kind==='bench'&&entity.r===1);
    const {map,movementClear}=Scene.debug();
    const at=[[0,1],[1,0],[0,-1],[-1,0]].map(([dx,dy])=>[bench.x+dx,bench.y+dy])
      .find(([x,y])=>!map.solid[y*map.w+x]&&!map.occ.has(y*map.w+x)&&movementClear(x,y,bench.x,bench.y));
    if(!at)throw Error('No clear tile beside the workbench');
    Scene.hop(...at);
    __bw.setCE(bench);
    // Enter the real workbench service before exercising its sound actions.
    __bw.SH.bench();
    try {
      for (const [id, roll] of [['uncommon', .01], ['tonic', .01], ['tonic', .999]]) {
        const hero=__bw.S;
        const before={items:hero.inv.length,draughts:hero.tonics,material:hero.mats[1]};
        __bw.ACT.craft({ id }); document.querySelector('#sql').value = __bw.Q.task.sql;
        Math.random = () => roll; __sounds.length = 0; __bw.ACT.run();
        crafts.push({
          cues:__sounds.map(x=>x.name).filter(name=>['smith','alchemy','craftFail'].includes(name)),
          settled:__bw.Q.step==='result',items:hero.inv.length-before.items,
          draughts:hero.tonics-before.draughts,material:before.material-hero.mats[1],
        });
        Math.random = random; __bw.ACT.qleave();
      }
      return crafts;
    } finally { Math.random = random; }
  });
  const fishing = [];
  await closeRegisteredPage(registeredPage(f,'profession.workbench'));
  await prepareFishingRod(f);
  const id='fish-harbor-sprat';
  for (const [landingDraw, cue] of [[.001, 'fishCatch'], [.999, 'fishEmpty']]) {
    const target=await findShoreFish(f,{id,region:1,habitat:'salt-harbor'});
    await f.evaluate(({stance})=>Scene.hop(...stance),target);
    await f.waitForFunction(()=>Scene.debug().viewSettled&&!Scene.debug().map.pending);
    await expect.poll(()=>f.evaluate(({x,y})=>Scene.fishingPatchAt(x,y)?.patchId,target)).toBe(target.patchId);
    await f.evaluate(()=>{__sounds.length=0;});
    const landing=await hookNativeFish(f,page,target,{id,name:'Harbor Sprat',touch:info.project.use.hasTouch,landingDraw});
    const cast=await f.evaluate(()=>{
      const sounds=__sounds.map(x=>x.name);
      __sounds.length=0;
      return sounds;
    });
    await submitHookedFish(landing,await f.evaluate(()=>__bw.FI.task.sql));
    const outcomes=()=>f.evaluate(()=>__sounds.map(x=>x.name));
    await expect.poll(outcomes).toContain(cue);
    fishing.push({cast,outcome:await outcomes()});
  }
  const result = await f.evaluate(() => {
    Scene.pause();
    const { map, movementClear } = Scene.debug();
    // Keep live occupancy and collision, but prevent patrols from changing the
    // availability of the selected doorway between setup and the walking step.
    for (const e of map.ents) if (e.wander) {
      e.wander = 0; e.tx = null; e.fx = e.x; e.fy = e.y;
    }
    const open = ([x, y]) => {
      const i = y * map.w + x;
      return map.seen[i] && !map.solid[i] && !map.occ.has(i) && map.t[i] !== 4;
    };
    const taverns = map.blds.filter(b => b.enter && b.slot === 'tavern' && b.modular && b.room.fl === 'floor');
    for (const room of taverns.sort((a, b) => a.r - b.r)) {
      const world = p => [room.x + p.x, room.y + p.y];
      for (const d of room.plan.doors) {
        const [outside, door, inside] = [d.outside, d, d.inside].map(world);
        const far = [outside[0] * 2 - door[0], outside[1] * 2 - door[1]];
        const route = [far, outside, door, inside];
        if (!route.every(open) || !route.slice(1).every((at, i) => movementClear(...route[i], ...at))) continue;
        Scene.load(far, room.r);
        return { far, outside, door, inside, roomId: room.plan.id };
      }
    }
    throw new Error('No unoccupied wood-floored tavern entrance');
  });
  expect(crafts).toEqual([
    {cues:['smith'],settled:true,items:1,draughts:0,material:6},
    {cues:['alchemy'],settled:true,items:0,draughts:2,material:5},
    {cues:['craftFail'],settled:true,items:0,draughts:0,material:3},
  ]);
  for (const fish of fishing) expect(fish.cast).toContain('fishCast');
  expect(fishing[0].outcome).toContain('fishCatch'); expect(fishing[1].outcome).toContain('fishEmpty');
  const fishingCues = fishing.flatMap(row => [...row.cast, ...row.outcome]).filter(name => name.startsWith('fish'));
  expect(fishingCues).toEqual(['fishCast', 'fishCatch', 'fishCast', 'fishEmpty']);
  if (await f.evaluate(() => Sound.state() === 'running' && Sound.pref().fx)) {
    await expect.poll(() => [...new Set(fishingSamples.map(file => path.basename(file)))].sort())
      .toEqual(['s_fish_cast.wav', 's_fish_catch.wav', 's_fish_empty.wav']);
  }
  await f.waitForFunction(() => !Scene.debug().map.pending);
  const start = await f.evaluate(id => {
    Scene.debug().draw();
    const room = Scene.debug().map.blds.find(b => b.plan?.id === id);
    const before = { position: Scene.pos(), inside: room.inside };
    __sounds.length = 0;
    Scene.resume();
    return before;
  }, result.roomId);
  expect(start).toEqual({ position: result.far, inside: false });
  await f.waitForFunction(() => Scene.debug().viewSettled);
  await expect(f.locator('.movement-joystick')).toHaveAttribute('aria-disabled', 'false');
  const dx = result.door[0] - result.outside[0], dy = result.door[1] - result.outside[1];
  expect(Math.abs(dx) + Math.abs(dy)).toBe(1);
  // Contact-driven footsteps need not land on the threshold itself. Walk onto
  // the actual room floor before requiring a wood footfall.
  for (const at of [result.outside, result.door, result.inside]) {
    await drivePath(f,[at],false);
    await expect.poll(() => f.evaluate(() => Scene.pos())).toEqual(at);
    await f.waitForFunction(() => !Scene.traveling());
  }
  await f.waitForFunction(() => __sounds.some(x => x.name === 'door'), null, { timeout: 5000 });
  expect(await f.evaluate(() => Scene.pos())).toEqual(result.inside);
  const steps = await f.evaluate(() => __sounds.filter(x => x.name === 'step'));
  expect(steps.some(x => x.detail === 'wood')).toBe(true);
  expect(await f.evaluate(() => __sounds.some(x => x.name === 'door' && x.detail === 'opening'))).toBe(true);
  await f.evaluate(() => {
    // Movement has settled at the inside tile. Keep scene input active while
    // clearing the sound log between crossings.
    __sounds.length = 0;
    document.body.focus({ preventScroll: true });
  });
  await drivePath(f,[result.door,result.outside,result.far],false);
  await expect.poll(() => f.evaluate(() => Scene.pos())).toEqual(result.far);
  await f.waitForFunction(() => __sounds.some(x => x.name === 'door' && x.detail === 'closing'), null, {timeout:5000});
  await f.evaluate(() => Scene.pause());
});
