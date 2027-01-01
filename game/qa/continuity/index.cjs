'use strict';
const assert = require('node:assert/strict');
const {settleFieldArt,reloadField,muteUnsupported} = require('../journey/player.cjs');
const {key, history, account, preserved, duringFight} = require('./data.cjs');

// The runner supplies a new disposable browser context per case. Seed once on
// the first navigation only. A reload must exercise what the game persisted.
async function boot({page, url}, raw = JSON.stringify(account())) {
  await page.addInitScript(({origin, key, raw}) => {
    if (window === top && location.origin === origin && !sessionStorage.qaSeeded) {
      if (localStorage.length) throw Error('Expected an empty, isolated QA origin');
      localStorage.setItem(key, raw);
      sessionStorage.qaSeeded = '1';
    }
  }, {origin: new URL(url).origin, key, raw});
  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await ready(page);
}
async function ready(page) {
  await page.locator('#app:not(.starting)').waitFor();
}
const act = (page, action, target) => page.locator(
  '[data-menu-action="session.' + action + '"]' + (target ? '[data-menu-target="' + target + '"]' : '') + ':visible');
const read = (page, k = key) => page.evaluate(k => localStorage.getItem(k), k);
const saved = async page => JSON.parse(await read(page));
async function backup(page, raw) {
  const copies = JSON.parse(await read(page, history));
  const bundle = await page.locator('script[src*="vendor/game-"]').getAttribute('src');
  const build = bundle.match(/game-([a-f0-9]{64})\.js/)[1];
  assert.equal(copies.build, build);
  assert.equal(copies.copies.length, 1);
  assert.equal(copies.copies[0].raw, raw, 'first-write backup must preserve original bytes');
}
async function downloaded(page, action) {
  const [file] = await Promise.all([page.waitForEvent('download'), act(page, action).click()]);
  const chunks = [];
  for await (const chunk of await file.createReadStream()) chunks.push(chunk);
  return Buffer.concat(chunks);
}
async function pressLoad(page, file) {
  await page.locator('input[type=file]:visible').setInputFiles({name:'save.txt', mimeType:'text/plain', buffer:file});
  await page.getByText('Save file ready.', {exact:false}).waitFor();
  await act(page, 'load').click();
}
const play = (page, id) => act(page, 'play', id);
async function selected(page, uid) {
  await play(page, uid).waitFor();
  assert.equal(await play(page, uid).getAttribute('aria-pressed'), 'true');
}
// A roster click starts a bounded queue of effect downloads. Let real loads
// complete before deliberately navigating away from a running scene.
async function effectsSettled(page) {
  await page.waitForFunction(() => {
    const {effects} = Sound.status();
    return effects.loading.length === 0 && effects.queued.length === 0;
  });
}
// Trigger the actual delayed reveal from an active field. Observe the native
// timeout without shortening it or calling its callback ourselves. The other
// tab commits a weapon while the map in the first tab is still dirty.
async function staleCartographyAutosave({page, context, url, log}) {
  log('Challenge: stale cartography autosave versus a newer sword and spent bandage');
  // Stop live NPC settlements from writing unrelated world state while the owner loads.
  // The old tab's real cartography timer will still fire against the newer save.
  await page.evaluate(()=>Scene.pause());
  const owner = await context.newPage();
  try {
    await owner.bringToFront();
    assert.ok(await page.evaluate(()=>__bw.save()),'The old tab hands off its last authoritative save');
    await owner.goto(url, {waitUntil:'domcontentloaded'});
    await ready(owner);
    try { await selected(owner, 'c90006'); } catch(error) {
      const state=await owner.evaluate(key=>{
        const raw=JSON.parse(localStorage.getItem(key));
        return {world:raw.world,slots:raw.worlds.map(w=>w.cur), title:!document.querySelector('#title').hidden,
          controls:Array.from(document.querySelectorAll('[data-menu-action="session.play"]'),e=>e.dataset.menuTarget),
          warning:!document.querySelector('#save-warning').hidden,active:globalThis.__bw?.S?.uid};
      },key);
      throw new Error('The second tab did not select the saved character '+JSON.stringify(state),{cause:error});
    }
    const queued = await page.evaluate(() => {
      const schedule = window.setTimeout;
      let count = 0;
      try {
        window.setTimeout = (callback, ms, ...args) => {
          count++;
          return schedule(() => {
            callback(...args);
            window.qaMapSaved = true;
          }, ms);
        };
        return __bw.CMap.moved(100, 100) && __bw.CMap.hasPendingReveal() && count === 1;
      } finally {
        window.setTimeout = schedule;
      }
    });
    assert.ok(queued, 'the active field must have a pending map save');
    assert.ok(await owner.evaluate(() => {
      if (__bw.S.uid !== 'c90006') return false;
      const sword = __bw.makeItem('common', 1, 'weapon', 'swords', {id:'i90123', source:'starter'});
      __bw.S.inv.push(sword);
      return __bw.save();
    }));
    const committed = await read(owner);
    await page.waitForFunction(() => window.qaMapSaved);
    assert.ok(await page.evaluate(() => __bw.CMap.hasPendingReveal()), 'stale tab consumed the pending map');
    assert.equal(await read(owner), committed, 'delayed cartography overwrote the new inventory');
    await Promise.all([effectsSettled(page),effectsSettled(owner)]);
    await Promise.all([page.waitForLoadState('networkidle'),owner.waitForLoadState('networkidle')]);
  } finally {
    await owner.close();
  }
}
async function entry(env) {
  const {page, profile, capture} = env;
  const expected = account();
  // The player selects Rowan. The inactive main character was on a dry
  // meadow before the stream changed, with the old surface check complete.
  const old=expected.worlds[1];
  old.watersRevision=0;
  old.surfaceRevision=1;
  old.wv=4;
  Object.assign(old.slots[0],{pos:[946,1986],region:1,wv:4,surfaceRevision:1});
  old.slots[4].surfaceRevision=1;
  // The same opponent can be playing in one world and on a break in another.
  const id='p:regular-1';
  expected.worlds[0].cardRooms={[id]:{bb:2,stack:146,day:0,mood:{tilt:8}}};
  expected.worlds[1].cardRooms={[id]:{bb:2,stack:0,day:0,table:10,bought:144,reserve:0,
    trip:1,rest:12,mood:{tilt:37,memory:[{id:'you',cue:'pressure',age:1}]}}};
  const original=JSON.stringify(expected);
  await boot(env,original);
  await muteUnsupported(env);
  await act(page, 'world', 'world-2').click();
  await play(page, 'c90001').waitFor();
  const actor = page.getByRole('button', {name:/Rowan.*Supporting character/});
  await (profile.startsWith('phone') ? actor.tap() : actor.click());
  await page.locator('#nav .settings-gear:visible').waitFor({timeout: 65000});
  assert.match(await page.locator('#hud').innerText(), /16\s*\/\s*52/, 'Rowan of world two has 16 XP');
  await page.locator('#combat-bar [data-slot="4"][data-id="bandage"]').click();
  await page.waitForFunction(k => JSON.parse(localStorage.getItem(k)).worlds[1].slots[4].bandages === 7, key);
  expected.world = 1;
  expected.worlds[1].cur = 4;
  expected.worlds[1].slots[4].bandages--;
  const current = await saved(page);
  preserved(current, expected);
  assert.equal(current.worlds[1].watersRevision,2);
  const recovered=current.worlds[1].slots[0].pos;
  assert.notDeepEqual(recovered,[946,1986]);
  assert.ok(Math.hypot(recovered[0]-946,recovered[1]-1986)<8,'recover on a nearby bank');
  if(!env.hosted){
    const water=await page.evaluate(([x,y])=>{
      const {world}=Scene.debug();
      return [world.livingWaters,world.livingIslands.sites.length,world.t[1986*world.w+946],BoatRoutes.dry(world,x,y)];
    },recovered);
    assert.deepEqual(water,[true,24,4,true]);
  }
  assert.ok(current.worlds[1].slots[4].hp > 50);
  await backup(page, original);
  await capture('supporting-character-healed');
  await effectsSettled(page);
  const compete = profile === 'desktop-chromium' && !env.hosted;
  if (compete) await staleCartographyAutosave(env);
  await reloadField(page,env.log);
  await ready(page);
  await selected(page, 'c90006');
  await act(page, 'saves').click();
  await act(page, 'save').click();
  const restored = await saved(page);
  assert.ok(restored.rev > current.rev);
  preserved(restored, expected);
  assert.equal(restored.worlds[1].watersRevision,2);
  assert.deepEqual(restored.worlds[1].slots[0].pos,recovered,'opening twice keeps the recovered position');
  assert.deepEqual(restored.worlds.map(w=>w.cardRooms),expected.worlds.map(w=>w.cardRooms));
  if (compete) {
    const owners = restored.worlds.flatMap(w => w.slots.flatMap(s =>
      s ? s.inv.filter(item => item.id === 'i90123' && item.w === 'swords').map(() => s.uid) : []));
    assert.deepEqual(owners, ['c90006'], 'only the correct world and character kept the sword');
  }
  for (const world of restored.worlds) for (const slot of world.slots.filter(Boolean)) {
    assert.equal(slot.dyes.pearl, 1, 'one-time dye conversion, including inactive characters');
    assert.ok(!Object.hasOwn(slot, 'dyeU'));
  }
  assert.deepEqual(restored.worlds.map(w => w.calendar.seed), current.worlds.map(w => w.calendar.seed));
  await backup(page, original);
}

// World selection starts a series of art requests. A service worker can
// still be fetching a sheet after the page first reports network idle.
function watchWorldArt(context) {
  const pending = new Set();
  let lastChange = Date.now();
  function start(request) {
    if (!new URL(request.url()).pathname.includes('/art/')) return;
    pending.add(request);
    lastChange = Date.now();
  }
  function end(request) {
    if (pending.delete(request)) lastChange = Date.now();
  }
  context.on('request', start).on('requestfinished', end).on('requestfailed', end);
  return async page => {
    try {
      while (pending.size || Date.now() - lastChange < 500) {
        await page.waitForTimeout(100);
      }
    } finally {
      context.off('request', start).off('requestfinished', end).off('requestfailed', end);
    }
  };
}

async function restore(env) {
  const {page} = env;
  const artSettled = watchWorldArt(env.context);
  const before = duringFight();
  before.worlds[0].cur = -1;
  const checkEncounter=save=>{
    const r=save.worlds[0].adventurers, source=before.worlds[0].adventurers;
    assert.equal(r.clock,source.clock);
    assert.deepEqual(r.encounters[0].members.map(m=>m.id),[7,175]);
    assert.equal(r.people[7].mana,source.people[7].mana);
    assert.equal(r.people[7].combat.ready,source.people[7].combat.ready);
    assert.equal(r.people[7].action,undefined,'A restored projectile cannot fire a second time');
    assert.equal(r.people[175].hp,source.people[175].hp);
    assert.equal(save.worlds[2].adventurers?.encounters,undefined);
  };
  const raw = JSON.stringify(before, null, 1);
  await boot(env, raw);
  await act(page, 'world', 'world-3').click();
  await selected(page, 'c90002');
  await act(page, 'saves').click();
  await act(page, 'backup').click();
  const file = await downloaded(page, 'priorFile');
  assert.equal(Buffer.from(file.toString(), 'base64').toString(), raw);
  await page.locator('[data-menu-action="back"]:visible').click();
  await act(page, 'import').click();
  const altered = await saved(page);
  assert.equal(altered.world, 2);
  await pressLoad(page, file);
  await play(page, 'c90000').waitFor();
  const restored = await saved(page);
  preserved(restored, before);
  checkEncounter(restored);
  assert.ok(restored.rev > altered.rev);
  await effectsSettled(page);
  await artSettled(page);
  await page.reload({waitUntil:'domcontentloaded'});
  await ready(page);
  await play(page, 'c90000').waitFor();
  preserved(await saved(page), before);
  checkEncounter(await saved(page));
}

async function stale(env) {
  const {page, context, url} = env;
  await boot(env);
  const owner = await context.newPage();
  try {
    await owner.goto(url, {waitUntil:'domcontentloaded'});
    await ready(owner);
    await act(owner, 'world', 'world-3').click();
    await selected(owner, 'c90002');
    await effectsSettled(owner);
    const current = await read(owner);
    assert.equal(JSON.parse(current).world, 2);
    await page.getByText(/save on this device changed/i).waitFor();
    // Export from the displaced tab exercises the save path without authority.
    const old = await downloaded(page, 'saveFile');
    preserved(JSON.parse(Buffer.from(old.toString(),'base64').toString()), account());
    await Promise.all([effectsSettled(page), effectsSettled(owner)]);
    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    await selected(page, 'c90002');
    await effectsSettled(owner);
    assert.equal(await read(owner), current, 'stale export or pagehide overwrote the newer world');
  } finally {
    await owner.close();
  }
}

async function activeFieldTakeover(env) {
  const {page,context,url}=env;
  const initial=account(), visitor=initial.worlds[0].slots[0], other=initial.worlds[1].slots[4];
  visitor.gd=-1;
  visitor.metRedWidow=true;
  visitor.dungeon={r:1,f:0,tutorial:false};
  await boot(env,JSON.stringify(initial));
  await play(page,visitor.uid).click();
  await page.waitForFunction(()=>Scene.inDungeonMap() && Scene.debug().viewSettled);
  await effectsSettled(page);

  const owner=await context.newPage();
  try {
    await owner.goto(url,{waitUntil:'domcontentloaded'});
    await ready(owner);
    await act(owner,'world','world-2').click();
    const rowan=owner.getByRole('button',{name:/Rowan.*Supporting character/});
    await rowan.click();
    await owner.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
    const inventory=await owner.evaluate(()=>{
      __bw.S.inv.push(__bw.makeItem('common',1,'weapon','swords',{id:'i90432',source:'starter'}));
      if(!__bw.save())throw Error('The new tab could not commit its inventory.');
      return structuredClone(__bw.S.inv);
    });
    await owner.locator('#combat-bar [data-slot="4"][data-id="bandage"]').click();
    await owner.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).worlds[1].slots[4].bandages===count,
      {key,count:other.bandages-1});
    await page.locator('#save-warning:visible').waitFor();
    assert.equal(await page.evaluate(()=>Scene.inDungeonMap()),true,'The displaced player still has an open field scene.');
    assert.equal(await page.evaluate(()=>__bw.save()),false,'The displaced scene cannot write over the newer inventory.');
    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    // Another field save after reload legitimately retires even the new roster.
    // Exercise that conflict explicitly before testing a stable handoff.
    const before=await saved(page);
    assert.ok(await owner.evaluate(()=>__bw.save()),'The active field can still save.');
    await page.getByText(/save on this device changed/i).waitFor();
    assert.equal(await play(page,other.uid).count(),0,'Competing writes retire stale roster actions.');
    const current=await saved(page);
    assert.ok(current.rev>before.rev);
    assert.deepEqual(current.worlds[1].slots[4].inv,inventory);
    assert.equal(current.worlds[1].slots[4].bandages,other.bandages-1);
    await env.capture('competing-field-save');
    await effectsSettled(owner);
    await settleFieldArt(owner,true);
    await owner.close();

    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    await selected(page,other.uid);
    await env.capture('authoritative-roster');
    const result=await saved(page);
    assert.equal(result.world,1);
    assert.equal(result.worlds[1].slots[4].bandages,other.bandages-1);
    assert.deepEqual(result.worlds[1].slots[4].inv,inventory,'The newer slot keeps its unrelated inventory.');
    assert.equal(result.worlds[0].slots[0].uid,visitor.uid);
  } finally {
    if(!owner.isClosed())await owner.close();
  }
}

async function denyWrite(page, blocked) {
  await page.evaluate(blocked => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === blocked) throw new DOMException('QA storage full', 'QuotaExceededError');
      return set.call(this, name, value);
    };
  }, blocked);
}

async function interrupted(env) {
  const {page} = env;
  const raw = JSON.stringify(account());
  await boot(env, raw);
  for (const destination of [history, key]) {
    await denyWrite(page, destination);
    await act(page, 'saves').click();
    await act(page, 'save').click();
    await page.locator('#save-warning:visible').waitFor();
    assert.equal(await read(page), raw);
    if (destination === history) assert.equal(await read(page, history), null);
    else await backup(page, raw);
    await effectsSettled(page);
    // Failure persists through pagehide. Reload discards the one-document fault.
    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    await selected(page, 'c90000');
    assert.equal(await read(page), raw);
  }
  await act(page, 'saves').click();
  await act(page, 'save').click();
  const result = await saved(page);
  assert.ok(result.rev > account().rev);
  preserved(result, account());
  await backup(page, raw);
}

async function recover(env) {
  const {page} = env;
  const broken = JSON.stringify(account()).slice(0, -7);
  await boot(env, broken);
  const download = await downloaded(page, 'rawBackup');
  assert.equal(download.toString(), broken);
  assert.equal(await read(page), broken);
  await act(page, 'import').click();
  const replacement = account();
  replacement.worlds[0].cur = -1;
  const encode = a => Buffer.from(Buffer.from(JSON.stringify(a)).toString('base64'));
  const invalid = structuredClone(replacement);
  invalid.worlds[2].slots[4].progression.xp = -1;
  await pressLoad(page, encode(invalid));
  await page.getByText(/valid save from the current progression version/).first().waitFor();
  assert.equal(await read(page), broken);
  await pressLoad(page, encode(replacement));
  await play(page, 'c90000').waitFor();
  preserved(await saved(page), replacement);
  await backup(page, broken);
}

async function failedDelete(env) {
  const {page} = env;
  await boot(env);
  await act(page, 'deletePicker').click();
  await act(page, 'deleteCharacter','c90005').click();
  await act(page, 'verify').click();
  const prior = await read(page);
  await page.getByLabel('Confirmation',{exact:true}).fill('Rowan');
  await denyWrite(page, key);
  await act(page, 'delete').click();
  await page.getByText(/Could not save the deletion/).first().waitFor();
  assert.equal(await read(page), prior);
  await effectsSettled(page);
  await page.reload({waitUntil:'domcontentloaded'});
  await ready(page);
  await play(page,'c90005').waitFor();
  preserved(await saved(page), account());
}

async function phoneLab(env) {
  const {page,capture} = env;
  await boot(env);
  const raw = await read(page);
  const lab = page.locator('#crash-lab');
  const control = name => lab.getByRole('button',{name,exact:true});
  await capture('lab-roster');
  await effectsSettled(page);
  await act(page,'crashTesting').click();
  await control('Start automatic testing').waitFor();
  await capture('lab-dashboard');
  assert.equal(await read(page,'brasswake.trials.v1'),null);
  await control('Start automatic testing').click();
  await page.waitForFunction(()=>{
    const run=JSON.parse(localStorage.getItem('brasswake.trials.v1'))?.results.at(-1);
    return run?.latest.distance>0 && run.latest.frameSamples>0;
  },null,{timeout:65000});
  await capture('lab-walk');
  // Stop navigates directly. Only after the real moving sample, hold the
  // camera still while outstanding outfits finish. Unlike pausing the scene,
  // the normal interaction lock keeps frames and the lab watchdog running.
  const position=await page.evaluate(()=>{
    Scene.FX.lock(true);
    return Scene.pos();
  });
  await settleFieldArt(page);
  assert.deepEqual(await page.evaluate(()=>[Scene.pos(),Scene.crashState().running]),[position,true]);
  await control('Stop').click();
  await control('Copy results').waitFor();
  const report=JSON.parse(await lab.locator('textarea').inputValue());
  assert.equal(report.status,'stopped');
  assert.equal(report.next,'A');
  assert.equal(report.results[0].latest.simpleBuildings,0);
  assert.equal(report.results[0].latest.freezeNpcs,0);
  const link=new URL(await lab.locator('a').getAttribute('href'));
  assert.equal(link.origin,'https://github.com');
  assert.equal(link.pathname,'/caseyschindler123/Brasswake/issues/new');
  assert.ok(link.href.length<1850 && link.searchParams.get('body').includes(report.build));
  for(const text of [link.href,JSON.stringify(report)])assert.doesNotMatch(text,/c9000|Rowan|deviceSave|brasswake\.save/);
  await page.reload();
  await control('Copy results').waitFor();
  assert.equal(await lab.locator('progress').count(),0);
  await capture('lab-results');
  await control('Back to characters').click();
  await act(page,'crashTesting').waitFor();
  assert.equal(await read(page),raw);
  assert.equal(await read(page,history),null);
}

async function practice(env) {
  const {page, url} = env;
  const raw = JSON.stringify(account());
  // Reproduce a device that keeps audio suspended until a real gesture.
  // Do not intercept game input, media responses or any player data.
  await page.addInitScript(()=>{
    if(!new URLSearchParams(location.search).has('practice'))return;
    const type=window.AudioContext||window.webkitAudioContext;
    if(!type)return;
    const resume=type.prototype.resume;
    type.prototype.resume=function(...args){
      if(!window.qaAllowAudio)return Promise.reject(new Error('Gesture required'));
      return resume.apply(this,args);
    };
    document.addEventListener('pointerdown',()=>{window.qaAllowAudio=true;},true);
  });
  await boot({...env, url:url+'?practice=shore'}, raw);
  // A direct link must work before any trusted gesture, including on WebKit.
  await page.locator('#app.practice-running').waitFor({timeout:65000});
  assert.equal(await page.locator('#startup-sound:visible, #startup-back:visible').count(),0);
  assert.equal(await read(page), raw);
  await effectsSettled(page);
  await settleFieldArt(page,true);
  await page.locator('#practice-exit').click();
  await page.waitForURL(url + 'index.html');
  await ready(page);
  await selected(page,'c90000');
  assert.equal(await read(page), raw);
  assert.equal(await read(page, history), null);
}

// The cold-start journeys below cover the entire pack. Use real shipped HTML,
// SQL and runtime here, with a small manifest so this isolates the transition.
async function installedUpdate(env) {
  const {page,profile,capture}=env;
  const pack=await (await fetch(env.url+'offline-manifest.json')).json();
  pack.files=pack.files.filter(f=>!f.url.startsWith('art/'));
  pack.bytes=pack.files.reduce((n,f)=>n+f.bytes,0);
  const server=await require('../site.cjs').serve(0,undefined,pack);
  const before=account();
  before.world=1;
  before.worlds[1].cur=4;
  const use=button=>profile.startsWith('phone') ? button.tap() : button.click();
  const current=pack.version.slice(0,8);
  try {
    await boot({...env,url:server.url},JSON.stringify(before));
    await page.waitForFunction(()=>!Offline.status().disabled);
    await page.waitForFunction(id=>Offline.status().versions.endsWith('Latest '+id),current);
    // Exercise a worker-controlled online navigation before installing anything.
    // The ordinary local server returns no-cache. The verified worker reply
    // must retain the original route while keeping the document out of cache.
    await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
    const route=server.url+'index.html?qa=history';
    const response=await page.goto(route,{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    assert.equal(response.headers()['cache-control'],'no-store');
    assert.equal(page.url(),route);
    await ready(page);
    assert.equal(await page.locator('meta[name=brasswake-release]').getAttribute('content'),pack.version);
    await selected(page,'c90006');
    preserved(await saved(page),before);
    await page.waitForFunction(()=>!Offline.status().disabled);
    const old=await page.evaluate(async pack=>{
      await navigator.serviceWorker.ready;
      const prefix='brasswake-offline-v1:'+new URL('./',location.href).pathname+':';
      const meta=await caches.open(prefix+'meta');
      if(await meta.match('__offline_active'))throw Error('First download was not opt-in');
      const hash=async text=>Array.from(new Uint8Array(await crypto.subtle.digest(
        'SHA-256',new TextEncoder().encode(text))),b=>b.toString(16).padStart(2,'0')).join('');
      const previous=await hash('older version');
      const cache=await caches.open(prefix+previous);
      // Seed a complete older installation. The changed shell identifies the
      // previous release while the trusted game runtime can drive both copies.
      for(const f of pack.files){
        let response=await fetch(f.url);
        if(f.url==='index.html'){
          const text=(await response.text()).replace(pack.version,previous);
          f.sha256=await hash(text);
          response=new Response(text,{headers:{'Content-Type':'text/html; charset=utf-8'}});
        }
        await cache.put(f.url,response);
      }
      await cache.put('__offline_complete__',new Response(JSON.stringify({...pack,version:previous})));
      await meta.put('__offline_active',new Response(JSON.stringify(previous)));
      return previous.slice(0,8);
    },pack);
    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    await selected(page,'c90006');
    await page.getByText('Version '+old+' · Update ready in Offline play',{exact:true}).waitFor();
    await capture('update-roster');
    await use(act(page,'offline'));
    await page.getByText('Playing '+old+' · Offline '+current+' · Latest '+current,{exact:true}).waitFor();
    await capture('update-ready');
    const open=page.getByRole('button',{name:'Save and open update'});
    await page.evaluate(key=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k===key)throw new DOMException('Full','QuotaExceededError');
        return write.call(this,k,v);
      };
      window.restoreDeviceWrite=()=>{Storage.prototype.setItem=write;};
    },key);
    await use(open);
    await page.getByText('Back up your save before reopening.').first().waitFor();
    await page.evaluate(()=>window.restoreDeviceWrite());
    await use(open);
    await page.waitForFunction(id=>document.querySelector('meta[name=brasswake-release]')?.content===id,pack.version);
    await ready(page);
    await selected(page,'c90006');
    preserved(await saved(page),before);
    await use(play(page,'c90006'));
    const settings=page.locator('#nav .settings-gear:visible');
    await settings.waitFor({timeout:65000});
    assert.match(await page.locator('#hud').innerText(),/16\s*\/\s*52/);
    await use(settings);
    await page.getByText('Version '+current,{exact:true}).waitFor();
    await capture('updated-settings');
    await effectsSettled(page);
  } finally {server.close();}
}

async function offline(env) {
  const {page, url, restart, allowFailure, log, profile, context} = env;
  const phone = profile === 'phone-webkit';
  await boot(env);
  await selected(page, 'c90000');
  const before = account();
  const version = await page.locator('meta[name="brasswake-release"]').getAttribute('content');
  assert.match(version, /^[a-f0-9]{64}$/);
  const short = version.slice(0,8);
  await page.getByText('Version ' + short, {exact:true}).waitFor();
  await page.waitForFunction(() => !Offline.status().disabled);
  await act(page, 'offline').click();
  await page.getByRole('button', {name:'Download for offline play'}).click();
  const terminal = page.locator('[data-session-offline-status]:visible').filter({hasText:/Ready for offline play|Download incomplete/});
  await terminal.waitFor({timeout: 280000});
  assert.equal(await terminal.textContent(), 'Ready for offline play');
  await page.getByText('Playing ' + short + ' · Offline ' + short + ' · Latest ' + short, {exact:true}).waitFor();
  await effectsSettled(page);
  log(phone ? 'Offline copy complete, disconnecting WebKit' : 'Offline copy complete, relaunching temporary browser profile');
  if (phone) await context.setOffline(true);
  // Only this uncached update check should fail after disconnection. Playwright
  // WebKit reports its offline transport failure as an internal error on Windows.
  allowFailure((u, error) => String(u) === url + 'offline-manifest.json' &&
    (phone ? /offline|Internet connection|^WebKit encountered an internal error$/i.test(error)
      : error === 'net::ERR_INTERNET_DISCONNECTED'));
  const cold = phone ? page : (await restart({offline:true})).page;
  // Observe failure of the network-only manifest check before navigating
  // again. Otherwise the reload itself can cancel an outstanding request.
  const disconnectedLoad = async navigate => {
    const [response] = await Promise.all([
      navigate(),
      cold.waitForEvent('requestfailed', r => r.url() === url + 'offline-manifest.json')
    ]);
    return response;
  };
  const shell = await disconnectedLoad(() => cold.goto(url + '?qa=cold', {waitUntil:'domcontentloaded'}));
  assert.ok(shell.ok());
  if (phone) assert.ok(await cold.evaluate(() => !!navigator.serviceWorker.controller));
  else assert.ok(shell.fromServiceWorker(), 'must open an uncached URL from the installed worker');
  await ready(cold);
  assert.equal(await cold.evaluate(() => navigator.onLine), false);
  assert.equal(await cold.locator('meta[name="brasswake-release"]').getAttribute('content'), version);
  await selected(cold, 'c90000');
  preserved(await saved(cold), before);
  await act(cold, 'world', 'world-2').click();
  await selected(cold, 'c90001');
  await cold.waitForFunction(() => typeof window.initSqlJs === 'function');
  await cold.getByText(/Preparing world/).waitFor({state:'hidden'});
  // The trusted world click starts delayed picker audio. The load queue
  // can still be empty before the first tick. Verify doors, hooves and water
  // from the installed copy, even on devices without Web Audio.
  const audio=await cold.evaluate(async ()=>{
    const hooves=['stone','wood','soil','snow','sand','grass'].flatMap(s=>['s_hoof_'+s+'_1','s_hoof_'+s+'_2']);
    for(const name of ['s_door_open','s_door_close','s_ambient_stream','s_ambient_river','s_ambient_ocean',...hooves]){
      const response=await fetch('art/fx/'+name+'.wav',{cache:'no-cache'});
      const bytes=await response.arrayBuffer();
      if(!response.ok || bytes.byteLength<=44 || new DataView(bytes).getUint32(0)!==0x52494646)
        throw Error('Missing offline sound '+name);
    }
    for (const name of Object.keys(FieldClips)) {
      const response=await fetch(EffectFiles.path(name),{cache:'no-cache'});
      if (!response.ok || (await response.arrayBuffer()).byteLength<1024) throw Error('Missing offline field recording '+name);
    }
    const notice=await fetch('art/field/credits.txt',{cache:'no-cache'});
    const credits=await notice.text();
    if (!notice.ok || !Object.keys(FieldClips).every(id=>credits.includes(id))) throw Error('Missing offline field credits');
    for (const id of ['s_call_a22','s_ambient_cave','s_ambient_market']) {
      const pcm=await EffectFiles.bytes(id,await fetch(EffectFiles.path(id),{cache:'no-cache'}));
      if (new DataView(pcm).getUint32(0)!==0x52494646) throw Error('Unreadable offline sound '+id);
    }
    return Sound.state();
  });
  if(audio==='running'){
    await cold.waitForFunction(()=>['s_door_open','s_door_close','s_fish_empty']
      .every(id=>Sound.status().effects.cached.includes(id)));
  }
  await cold.waitForFunction(()=>!CharacterBank.status().pending && Array.from(document.images).every(i=>i.complete));
  await effectsSettled(cold);
  log('Offline door, hoof, water, field and compressed creature effects verified before refresh, audio context '+audio);
  await disconnectedLoad(() => cold.reload({waitUntil:'domcontentloaded'}));
  await ready(cold);
  await selected(cold, 'c90001');
  before.world = 1;
  preserved(await saved(cold), before);
  await backup(cold, JSON.stringify(account()));
  await act(cold, 'offline').click();
  await cold.getByText('Ready for offline play',{exact:true}).waitFor();
  await cold.getByText('Playing ' + short + ' · Offline ' + short, {exact:true}).waitFor();
}

// A newer write may already have been overwritten when this document handles
// its storage event. Identical current bytes cannot restore write authority.
async function displaced(env) {
  const {context, page, url} = env;
  await boot(env);
  const other = await context.newPage();
  try {
    await other.goto(url + 'release.json');
    const prior = await read(page);
    await other.evaluate(k => {
      const text = localStorage.getItem(k);
      const next = JSON.parse(text);
      next.world = 2;
      next.rev++;
      localStorage.setItem(k, JSON.stringify(next));
      localStorage.setItem(k, text);
    }, key);
    await page.getByText(/save on this device changed/i).waitFor();
    await page.reload({waitUntil:'domcontentloaded'});
    await ready(page);
    await selected(page,'c90000');
    assert.equal(await read(page), prior);
    assert.equal(await read(page, history), null);
  } finally {
    await other.close();
  }
}

// Hold the replacement until the store has accepted it. Check both memory
// (current exported progress) and disk after a deliberately refused import.
async function failedImport(env) {
  const {page} = env;
  const raw = JSON.stringify(account());
  await boot(env, raw);
  await act(page, 'saves').click();
  await act(page, 'import').click();
  const next = account();
  next.world = 1;
  next.worlds[1].slots[4].gold += 100;
  await denyWrite(page, key);
  await pressLoad(page, Buffer.from(Buffer.from(JSON.stringify(next)).toString('base64')));
  await page.getByText(/Could not write the replacement save/).first().waitFor();
  assert.equal(await read(page), raw);
  await backup(page, raw);
  await page.locator('[data-menu-action="back"]:visible').click();
  await page.getByRole('button', {name:'Leave', exact:true}).click();
  await act(page, 'backup').click();
  const file = await downloaded(page, 'saveFile');
  preserved(JSON.parse(Buffer.from(file.toString(),'base64').toString()), account());
  assert.equal(await read(page), raw);
}

// Chromium can queue storage notifications from the departing document
// for the next one. Deliver its real writes after startup, in order.
async function lateDeparture(env) {
  const {page}=env;
  await page.addInitScript(k=>{
    const put=Storage.prototype.setItem, notices=[];
    let leaving=false;
    window.addEventListener('pagehide',()=>{leaving=true;},true);
    Storage.prototype.setItem=function(name,value){
      const capture=leaving && this===localStorage && name===k;
      const oldValue=capture ? this.getItem(name) : null;
      put.apply(this,arguments);
      if(capture){
        notices.push({oldValue,newValue:String(value)});
        sessionStorage.setItem('qa-departure',JSON.stringify(notices));
      }
    };
  },key);
  const resume=await require('../journey/player.cjs').enter(env,'Rin',{});
  await effectsSettled(page);
  await reloadField(page,env.log);
  await ready(page);
  const savedBytes=await read(page);
  const result=await page.evaluate(k=>{
    const notices=JSON.parse(sessionStorage.getItem('qa-departure'));
    sessionStorage.removeItem('qa-departure');
    const latest=notices.at(-1).newValue===localStorage.getItem(k);
    for(const notice of notices) window.dispatchEvent(new StorageEvent('storage',
      {...notice,key:k,storageArea:localStorage,url:location.href}));
    return {writes:notices.length, latest, recovery:document.body.innerText.includes('Save needs recovery')};
  },key);
  assert.deepEqual(result,{writes:1,latest:true,recovery:false});
  assert.equal(await read(page),savedBytes);
  await selected(page,'c90000');
  await resume();
}

async function arrivalRecovery(env) {
  const {page,profile,capture}=env;
  const use=button=>profile.startsWith('phone')?button.tap():button.click();
  await boot(env);
  const before=await read(page,'brasswake.sound');
  const retry=page.locator('#startup-sound');
  // With no playback API, entry must stay covered. Cancel the first actor
  // and select another without letting the old request finish in its place.
  await page.evaluate(()=>{
    const keys=['AudioContext','webkitAudioContext'];
    const original=keys.map(key=>Object.getOwnPropertyDescriptor(window,key));
    for(const key of keys)Object.defineProperty(window,key,{value:undefined,configurable:true});
    window.restoreAudio=()=>keys.forEach((key,i)=>{
      if(original[i])Object.defineProperty(window,key,original[i]);
      else delete window[key];
    });
  });
  const first=play(page,'c90005');
  if(profile==='desktop-chromium')await first.press('Enter');
  else await use(first);
  await retry.waitFor({timeout:65000});
  assert.equal(await retry.innerText(),'Retry');
  assert.match(await page.locator('#startup-status').innerText(),/Sound settings/);
  assert.match(await page.evaluate(()=>Sound.warning()),/does not support sound/);
  assert.ok(await page.locator('#app').evaluate(el=>el.inert));
  await capture('sound-unsupported');
  await use(page.locator('#startup-back'));
  await selected(page,'c90005');
  assert.equal(await read(page,'brasswake.sound'),before);
  await page.evaluate(()=>restoreAudio());
  const muted=await muteUnsupported(env);
  const expected=muted?await read(page,'brasswake.sound'):before;
  const supported=await page.evaluate(()=>{
    if(!window.AudioContext&&!window.webkitAudioContext)return false;
    const get=window.fetch;
    window.missingHits=window.deniedStarts=0;
    window.fetch=async (url,...args)=>{
      if(url==='art/fx/s_hit.wav'){
        if(++window.missingHits<=2)throw Error('Synthetic unavailable hit');
        if(window.missingHits===3)await new Promise(resolve=>{window.releaseHit=resolve;});
      }
      return get(url,...args);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop&&this.buffer?.duration>20&&Sound.status().wanted!=='m_title'&&!window.allowMusic){
        window.deniedStarts++;
        throw Error('Synthetic destination start failure');
      }
      return start.apply(this,args);
    };
    return true;
  });
  await use(play(page,'c90000'));
  if(supported){
    // Two failed requests and a third held open. No click to restart loading.
    await page.waitForFunction(()=>!!window.releaseHit,null,{timeout:65000});
    assert.equal(await page.evaluate(()=>missingHits),3);
    assert.ok(await page.locator('#artload').isVisible());
    assert.ok(await page.locator('#app').evaluate(el=>el.inert));
    assert.equal(await page.locator('#startup-silent').count(),0);
    await page.evaluate(()=>releaseHit());
    await page.waitForFunction(()=>deniedStarts>0);
    await retry.waitFor();
    assert.equal(await retry.innerText(),'Retry');
    assert.ok(await page.locator('#app').evaluate(el=>el.inert));
    await capture('sound-unavailable');
    // Interruption after decode. Keep the real context and its decoded data.
    // Only a trusted recovery action may unblock resume().
    await page.evaluate(()=>{
      const type=window.AudioContext||window.webkitAudioContext;
      const resume=type.prototype.resume;
      const descriptor=Object.getOwnPropertyDescriptor(BaseAudioContext.prototype,'state');
      Object.defineProperty(BaseAudioContext.prototype,'state',{configurable:true,get:()=> 'suspended'});
      type.prototype.resume=function(){
        if(!window.allowResume)return Promise.reject(Error('Gesture required'));
        Object.defineProperty(BaseAudioContext.prototype,'state',descriptor);
        type.prototype.resume=resume;
        return resume.call(this);
      };
    });
    await page.getByRole('button',{name:'Tap to enter',exact:true}).waitFor();
    assert.ok(await page.locator('#app').evaluate(el=>el.inert));
    assert.ok(await retry.evaluate(el=>document.activeElement===el));
    await capture('sound-activation');
    await retry.evaluate(button=>button.addEventListener('click',event=>{window.allowResume=event.isTrusted;},{capture:true,once:true}));
    if(profile==='desktop-chromium')await retry.press('Enter');
    else await use(retry);
    await page.getByRole('button',{name:'Retry',exact:true}).waitFor();
    if(profile==='desktop-chromium')await page.evaluate(()=>{window.allowMusic=true;});
    else{
      await retry.evaluate(button=>button.addEventListener('click',()=>{window.allowMusic=true;},{capture:true,once:true}));
      await use(retry);
    }
    await page.locator('#artload').waitFor({state:'hidden'});
    const audio=await page.evaluate(()=>({state:Sound.state(),track:Sound.playing(),hit:Sound.status().effects.cached.includes('s_hit')}));
    assert.equal(audio.state,'running');
    assert.ok(audio.track&&audio.track!=='m_title'&&audio.hit);
    assert.equal(await read(page,'brasswake.sound'),before);
    const world=(await saved(page)).worlds[0];
    assert.equal(world.slots[world.cur].uid,'c90000');
  }else assert.ok(muted);
  await page.locator('#nav .settings-gear:visible').waitFor({timeout:65000});
  const canvas=page.locator('#stage canvas.game');
  await canvas.dispatchEvent('contextlost');
  const resume=page.getByRole('button',{name:'Resume',exact:true});
  await resume.waitFor();
  await capture('drawing-paused');
  await canvas.dispatchEvent('contextrestored');
  await use(resume);
  await page.locator('#artload').waitFor({state:'hidden'});
  await page.waitForFunction(()=>Scene.viewSettled()&&!document.querySelector('#app').inert);
  await require('../journey/player.cjs').scene(page);
  await capture('drawing-resumed');
  // Mimic an outstanding handle that never calls back. Keep unrelated
  // browser animation and the independent recorder running.
  const priorWakes=await page.evaluate(()=>{
    const schedule=window.requestAnimationFrame;
    window.requestAnimationFrame=function(callback){
      if(callback.name!=='loop')return schedule.call(window,callback);
      window.requestAnimationFrame=schedule;
      window.lateSceneFrame=callback;
      return schedule.call(window,()=>{});
    };
    return Scene.crashState().wakes;
  });
  await page.waitForFunction(n=>window.lateSceneFrame&&Scene.crashState().wakes>n,priorWakes);
  const after=await page.evaluate(()=>{
    const before=Scene.crashState();
    window.lateSceneFrame(performance.now());
    const state=Scene.crashState();
    return {before,state};
  });
  assert.equal(after.before.callbacks,after.state.callbacks,'Discarded callback advanced the world');
  assert.ok(after.state.running&&after.state.queued&&after.state.sceneBytes>0);
  await page.waitForFunction(n=>Scene.crashState().draws>n+2,after.state.draws);
  assert.equal(await resume.isVisible(),false);
  await effectsSettled(page);
  await reloadField(page,env.log);
  await ready(page);
  await selected(page,'c90000');
  const records=JSON.parse(await read(page,'brasswake.diagnostics'));
  assert.ok(records.length<=12 && records.some(e=>e.kind==='paused'));
  assert.equal(await read(page,'brasswake.sound'),expected);
  await effectsSettled(page);

  // The picker must offer the preceding failed display even without entering the world.
  const original=await read(page);
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{
      if(!window.allowReportCopy)throw Error('Clipboard denied');
      window.copiedCrash=value;
    }}});
  });
  await use(act(page,'offline'));
  await use(act(page,'crashReport'));
  const fallback=page.locator('textarea[data-session-field="crashReport"]:visible');
  await fallback.waitFor();
  const report=JSON.parse(await fallback.inputValue());
  assert.equal(report.saved,true);
  assert.ok(report.sessions.length>=2);
  const prior=report.sessions.at(-2);
  assert.equal(prior.lifecycle.pageshow[1],0,'Fresh document after entry');
  assert.ok(prior.lifecycle.pagehide[0]>=prior.lifecycle.pageshow[0],'Trusted departure retained across reload');
  assert.ok(prior.art.length>0&&prior.art.length<=6);
  assert.deepEqual(prior.art.map(r=>r[0]),prior.rows.filter(r=>r[1]==='sample').map(r=>r[0]));
  assert.ok(prior.rows.some(r=>r[1]==='stall'));
  assert.ok(prior.rows.some(r=>r[1]==='wake'&&r[report.columns.indexOf('wakes')]>0));
  assert.ok(prior.rows.some(r=>r[1]==='paused'&&r[report.columns.indexOf('draws')]>0));
  assert.ok(report.sessions.at(-1).rows.some(r=>r[1]==='boot'));
  assert.equal(await fallback.evaluate(el=>el.readOnly),true);
  await capture('previous-crash');
  await page.evaluate(()=>window.allowReportCopy=true);
  await use(act(page,'crashReport'));
  await page.waitForFunction(()=>!!window.copiedCrash);
  await fallback.waitFor({state:'hidden'});
  assert.equal(JSON.parse(await page.evaluate(()=>window.copiedCrash)).sessions.at(-2).start,prior.start);
  assert.equal(await read(page),original,'Crash report touched the save');
}

module.exports = [
  {name:'arrival-recovery',localOnly:true,run:arrivalRecovery},
  {name:'late-departure-notices',profiles:['phone-chromium'],localOnly:true,timeout:150000,run:lateDeparture},
  {name:'world-slot-resume', hosted:true, run:entry},
  {name:'restore-before-update', hosted:true, run:restore},
  {name:'stale-tab-export', hosted:true, run:stale},
  {name:'active-field-tab-takeover', profiles:['desktop-chromium'], localOnly:true, timeout:150000, run:activeFieldTakeover},
  {name:'interrupted-first-write', localOnly:true, run:interrupted},
  {name:'recover-corrupt-device', localOnly:true, run:recover},
  {name:'failed-delete-is-atomic', localOnly:true, deep:true, run:failedDelete},
  {name:'practice-isolation', localOnly:true, deep:true, run:practice},
  {name:'phone-lab', localOnly:true, deep:true, run:phoneLab},
  {name:'offline-installed-update', localOnly:true, run:installedUpdate},
  {name:'offline-cold-restart', profiles:['desktop-chromium'], localOnly:true,
    persistent:true, timeout:360000, run:offline},
  {name:'overwritten-storage-event', localOnly:true, deep:true, run:displaced},
  {name:'failed-import-is-atomic', localOnly:true, deep:true, run:failedImport},
  {name:'offline-phone-refresh', profiles:['phone-webkit'], localOnly:true, deep:true,
    timeout:360000, run:offline}
];

// Exercise the same ambiguity on cold device load and during import over a valid roster.
async function identityConflict(env) {
  const {page}=env;
  const damaged=account();
  damaged.worlds[0].slots[4].uid=damaged.worlds[0].slots[0].uid;
  const raw=JSON.stringify(damaged);
  await boot(env,raw);
  assert.equal(Buffer.from((await downloaded(page,'rawBackup')).toString(),'base64').toString(),raw);
  assert.equal(await read(page),raw);
  assert.equal(await act(page,'play').count(),0);
  await effectsSettled(page);
  const valid=JSON.stringify(account());
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[key,valid]);
  await page.reload({waitUntil:'domcontentloaded'});
  await ready(page);
  await play(page,'c90000').waitFor();
  await act(page,'saves').click();
  await act(page,'import').click();
  const before=await read(page);
  await pressLoad(page,Buffer.from(Buffer.from(raw).toString('base64')));
  await page.getByText(/valid save from the current progression version/).first().waitFor();
  assert.equal(await read(page),before);
}
module.exports.push({name:'duplicate-identity-recovery',localOnly:true,run:identityConflict});
