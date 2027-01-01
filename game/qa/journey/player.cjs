'use strict';

const assert = require('node:assert/strict');

async function open(ctx, scenario, options = {}) {
  const {page,url,log} = ctx;
  const target = new URL(url);
  if (scenario) {
    target.searchParams.set('practice', scenario);
    for (const [key, value] of Object.entries(options)) target.searchParams.set('practice.' + key, value);
  }
  const then = Date.now();
  await page.goto(target.href, {waitUntil: 'domcontentloaded'});
  // Direct links need a trusted gesture to start Web Audio. This corner
  // belongs to the loading screen or the practice label after a fast load.
  if (scenario) {
    if (ctx.profile.startsWith('phone')) await page.touchscreen.tap(8,8);
    else await page.mouse.click(8,8);
  }
  await page.locator('#artload').waitFor({state: 'hidden', timeout:60000});
  await page.locator(scenario ? '#practice-bar' : '[data-menu-action="session.new"]').first().waitFor();
  if (scenario) assert.equal(await page.evaluate(() => localStorage.getItem('brasswake.acct.v10')), null);
  log((scenario || 'roster') + ' ready ' + (Date.now() - then) + 'ms');
}

function controls({page, profile}) {
  const phone = profile.startsWith('phone');
  const button = name => page.getByRole('button', {name, exact: true});
  const use = async target => {
    const control = typeof target === 'string' ? page.locator(target) : target;
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    assert.ok(box && box.width >= 16 && box.height >= 16, 'Unusable control ' + control);
    if (phone) await control.tap();
    else await control.click();
  };
  const see = async (selector, pattern) => {
    const area = page.locator(selector).filter({hasText: pattern});
    await area.waitFor();
    return area;
  };
  return {button, use, see};
}

async function checkpoint({page, capture}, label) {
  // A moving SQL scroll can otherwise hide most of the controls in evidence.
  await page.locator('.sql-scroll-opening, .sql-scroll-motion').first().waitFor({state:'hidden'});
  const issue = await page.evaluate(() => {
    const {scrollWidth, clientWidth} = document.documentElement;
    if (scrollWidth > clientWidth + 2) return 'Page has horizontal scrolling: ' + scrollWidth + ' > ' + clientWidth;
    if (!document.querySelector('#save-warning').hidden) return 'Save failed';
    // A shared writer inside a small sheet is still unusable. Check the actual
    // outer surface at every captured SQL activity, including future callers.
    for (const field of document.querySelectorAll('.sql-workbench .combat-query-text:not([readonly])')) {
      if (!field.getClientRects().length || field.closest('[hidden], [inert]')) continue;
      const host = field.closest('.menu-ui-page, [data-story-scene]') || field.closest('.sql-lesson-surface');
      if (!host) return 'Editable SQL has no full-screen host';
      const available = document.querySelector('#app').getBoundingClientRect();
      const practice = document.querySelector('#practice-bar')?.getBoundingClientRect().height || 0;
      const rect = host.getBoundingClientRect();
      if (rect.width < available.width - 2 || rect.height < available.height - practice - 2)
        return 'SQL host is inset inside the activity at '+rect.width+' × '+rect.height;
    }
    const buttons = [...document.querySelectorAll('button:not(:disabled)')];
    const visible = buttons.filter(button => {
      const {x,y,width,height} = button.getBoundingClientRect();
      if (width < 16 || height < 16 || x < 0 || x + width > innerWidth + 1 || y < 0 || y + height > innerHeight + 1) return false;
      return button.contains(document.elementFromPoint(x + width / 2, y + height / 2));
    });
    return visible.length ? null : 'No unobstructed button in viewport';
  });
  assert.equal(issue, null, label + ': ' + issue);
  await capture(label);
}

// Read the backing image, not the minimap or static loading screen.
async function scene(page, timeout = 7000) {
  const canvas = page.locator('#stage > canvas.game');
  await canvas.waitFor();
  await page.waitForFunction(source => {
    const sample = document.createElement('canvas');
    sample.width = 48;
    sample.height = 48;
    const pen = sample.getContext('2d');
    pen.drawImage(source, 0, 0, 48, 48);
    const {data} = pen.getImageData(0, 0, 48, 48);
    const pixels = new Uint32Array(data.buffer);
    const {width, height} = source.getBoundingClientRect();
    return width > 240 && height > 180 && new Set(pixels).size > 32;
  }, await canvas.elementHandle(), {timeout}).catch(error => {
    if (error.name !== 'TimeoutError') throw error;
    throw new Error('Blank or collapsed game scene', {cause:error});
  });
}

async function frames({page, log, hosted}, fault = false) {
  // Use timings as observations. Assert liveness and reject repeated callbacks.
  const result = await page.evaluate(({inspect, fault}) => new Promise(resolve => {
    const times = [];
    // Count a callback twice only when it runs twice in one native frame.
    // Skip instrumentation entirely on the published site.
    const native = window.requestAnimationFrame;
    const seen = new WeakMap();
    let repeats = 0;
    if (inspect) {
      window.requestAnimationFrame = callback => native.call(window, t => {
        if (seen.get(callback) === t) repeats++;
        seen.set(callback,t);
        callback.call(window,t);
      });
    }
    const duplicate = () => {};
    const alarm = setTimeout(() => resolve(null), 10000);
    function sample(t) {
      times.push(t);
      if (times.length < 17) {
        if (fault) {
          requestAnimationFrame(duplicate);
          requestAnimationFrame(duplicate);
        }
        return requestAnimationFrame(sample);
      }
      if (inspect) window.requestAnimationFrame = native;
      clearTimeout(alarm);
      const deltas = times.slice(1).map((t, i) => Math.round(t - times[i])).sort((a,b) => a-b);
      resolve({medianMs: deltas[8], maxMs: deltas.at(-1), repeats});
    }
    requestAnimationFrame(sample);
  }), {inspect: !hosted, fault});
  assert.ok(result, 'Did not see 16 browser frames in 10 seconds');
  log('frame spacing ' + JSON.stringify(result));
  assert.ok(result.repeats < 8, 'Repeated animation callbacks in the same frame');
}

// Some Windows WebKit builds have no Web Audio API. Choose mute through
// Settings on those engines only. Keep the enabled path on capable browsers.
async function muteUnsupported(ctx) {
  const {page,log}=ctx;
  if(await page.evaluate(()=>!!(window.AudioContext||window.webkitAudioContext)))return false;
  if(await page.evaluate(()=>!Sound.pref().mu&&!Sound.pref().fx))return true;
  const {use,button}=controls(ctx);
  log('No Web Audio API. Choosing mute in the roster settings.');
  await use(button('Sound settings'));
  for(const key of ['mu','fx']){
    const field=page.locator('[data-session-field="'+key+'"]:visible');
    if(await field.isChecked())await use(field);
    await page.waitForFunction(key=>!Sound.pref()[key],key);
  }
  await use(button('Back'));
  const pref=await page.evaluate(()=>JSON.parse(localStorage.getItem('brasswake.sound')));
  assert.deepEqual([pref.mu,pref.fx],[0,0]);
  return true;
}

async function enter(ctx, tag, supplies) {
  const {account, key} = require('../continuity/data.cjs');
  const {page,url} = ctx;
  const {use} = controls(ctx);
  assert.equal(new URL(url).hostname, 'localhost');
  await page.emulateMedia({reducedMotion:'reduce'});
  const roster = account();
  Object.assign(roster.worlds[0].slots[0], {name:tag, ...supplies});
  await page.addInitScript(({origin,key,raw}) => {
    if (window !== top || location.origin !== origin || sessionStorage.shoreActor) return;
    if (localStorage.length) throw Error('Expected disposable empty origin');
    sessionStorage.shoreActor = 'seeded';
    localStorage.setItem(key,raw);
  }, {origin:new URL(url).origin,key,raw:JSON.stringify(roster)});

  const play = async () => {
    await page.locator('#artload').waitFor({state:'hidden', timeout:60000});
    await muteUnsupported(ctx);
    await use('[data-menu-action="session.play"][data-menu-target="c90000"]:visible');
    await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
    await page.waitForFunction(() => Scene.debug().viewSettled);
    assert.deepEqual(await page.evaluate(() => [__bw.A.world,__bw.S.uid,__bw.S.name]), [0,'c90000',tag]);
    await scene(page);
  };
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await play();
  return play;
}

// The scripted exit can interrupt a detached face, a gear texture or
// the worker itself even after an action has reached storage. Ambient
// effects may start while the last character sheets are decoding.
async function settleFieldArt(page,departing=false) {
  const settled=await page.waitForFunction(leaving=>{
    const art=CharacterBank.status(),motion=FieldMotion.status();
    const last=window.qaFieldArt;
    const {loading,queued}=Sound.status().effects;
    const ready=!art.pending && !motion.pending && !loading.length && !queued.length;
    const frames=ready ? (last?.revision===art.revision ? last.frames+1 : 1) : 0;
    window.qaFieldArt={revision:art.revision,frames};
    if(frames<5)return false;
    delete window.qaFieldArt;
    // An NPC can enter the camera between this frame and page.reload().
    // Freeze only the outgoing field, in the same turn as the last check.
    // The browser still delivers the real pagehide and storage events.
    if(leaving)Scene.pause();
    return {frames,art,motion,loading,queued,paused:leaving&&!Scene.crashState().running};
  },departing,{polling:'raf'});
  const {frames,art,motion,loading,queued,paused}=await settled.jsonValue();
  if(departing)assert.equal(paused,true);
  assert.equal(frames,5);
  assert.deepEqual(loading,[]);
  assert.deepEqual(queued,[]);
  assert.equal(art.pending,0);
  assert.equal(motion.pending,0);
  assert.deepEqual(art.failed,[]);
  assert.deepEqual(motion.failed,[]);
  await settled.dispose();
  return art.revision;
}

async function reloadField(page,log) {
  const revision=await settleFieldArt(page,true);
  log?.('Reload with character and outfit queues settled at revision '+revision);
  await page.reload({waitUntil:'domcontentloaded'});
}

module.exports = {enter, open, controls, checkpoint, scene, frames, settleFieldArt, reloadField, muteUnsupported};
