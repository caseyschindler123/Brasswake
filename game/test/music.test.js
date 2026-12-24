const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const source = fs.readFileSync(path.join(__dirname, '../src/audio.js'), 'utf8');

function fixture({ cachedDuration, preferences, audio = true, autoUnlock = true, audioState = 'running', stallDecode = false } = {}) {
  const listeners = {}, windowListeners = {}, calls = [], fxCalls = [], sources = [], effectNodes = [], gains = [], timers = new Map();
  const delays = new Map();
  const store = preferences ? { 'brasswake.sound': JSON.stringify(preferences) } : {};
  let interval, context = { region: 1 }, timerId = 0, clock = 0;
  const param = () => ({ value: 1, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; },
    exponentialRampToValueAtTime(v) { this.value = v; }, setTargetAtTime(v) { this.value = v; }, cancelScheduledValues() {} });
  const node = () => ({ connect(target) { this.target = target; }, disconnect() {}, gain: param(), frequency: param(), Q: param() });
  const ctx = { currentTime: 0, sampleRate: 100, state: audioState, destination: {},
    createGain() { const n = node(); gains.push(n.gain); return n; }, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }),
    createDynamicsCompressor: () => ({ ...node(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createBiquadFilter: node,
    createOscillator() { const n = { ...node(), start() {}, stop() {} }; effectNodes.push(n); return n; },
    createBufferSource() { const n = { ...node(), playbackRate: param(), start(t, off) { n.offset = off; n.started = true; }, stop() { n.stopped = true; } }; sources.push(n); return n; },
    decodeAudioData(ab, done, fail) { if (stallDecode) return; if (ab.invalid) return fail(new Error('decode')); const duration = ab.duration || 240; done({ duration, length: Math.round(duration * 44100), numberOfChannels: 1 }); },
    suspend() { ctx.state = 'suspended'; return Promise.resolve(); }, resume() { ctx.state = 'running'; return Promise.resolve(); } };
  const document = { hidden: false, addEventListener(k, fn) { listeners[k] = fn; } };
  const Sound = new Function('window', 'navigator', 'document', 'localStorage', 'setInterval', 'setTimeout', 'clearTimeout', 'fetch', 'AbortController', 'performance', source + '; return Sound;')(
    { AudioContext: audio ? function () { return ctx; } : undefined, addEventListener(k, fn) { windowListeners[k] = fn; } }, {}, document,
    { getItem: k => store[k] ?? null, setItem(k, v) { store[k] = v; } }, fn => { interval = fn; return 1; },
    (fn, ms) => { timers.set(++timerId, fn); delays.set(timerId, ms); return timerId; },
    id => { timers.delete(id); delays.delete(id); },
    (url, options) => new Promise((resolve, reject) => {
      const effect = url.includes('/fx/');
      const call = { url, done: false, resolve: (duration = 240, invalid = false) => { call.done = true; const actual = cachedDuration != null && options.cache !== 'no-cache' ? cachedDuration : duration; resolve({ ok: true, arrayBuffer: () => Promise.resolve({ duration: actual, invalid }) }); }, reject };
      options.signal.addEventListener('abort', () => {call.aborted=true;call.done=true;reject(new Error('aborted'));}); (effect ? fxCalls : calls).push(call);
    }), AbortController, {now:()=>clock});
  Sound.init(() => context); if (autoUnlock) listeners.pointerdown();
  const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
  const complete = async (duration) => { calls.at(-1).resolve(duration); await settle(); };
  const completeEffect = async id => { const call = fxCalls.find(c => !c.done && c.url.endsWith('/' + id + '.wav')); assert.ok(call, id); call.resolve(Sound.SAMPLES[id]); await settle(); };
  const drainEffects = async () => { for (let n = 0; n < 100; n++) { const waiting = fxCalls.filter(c => !c.done); if (!waiting.length) break; for (const c of waiting) { const id = path.basename(c.url, '.wav'); c.resolve(Sound.SAMPLES[id]); } await settle(); } };
  return { Sound, ctx, calls, fxCalls, sources, effectNodes, store, document, listeners, windowListeners, timers, settle, complete, completeEffect, drainEffects,
    musicGain: gains[1], effectsGain: gains[2],
    tickEntry: (ms = 50, delay = 50) => {
      clock += ms;
      for (const [id, fn] of [...timers]) {
        if (delays.get(id) !== delay) continue;
        timers.delete(id); delays.delete(id); fn();
      }
    },
    tick: () => interval(), set: s => { context = s; interval(); }, advanceInput: ms => {clock+=ms;} };
}

test('character entry waits for destination music and first contact samples', async () => {
  const f = fixture();
  f.set({ title: true });
  const context = { region: 1, phase: 'day', minuteOfDay: 740, town: true };
  let result;
  const entry = f.Sound.prepareEntry(context).then(value => { result = value; });
  await f.settle();
  const destination = f.calls.find(c => c.url.endsWith('/m_tallyport_day.mp3'));
  assert.ok(destination);
  destination.resolve();
  await f.settle();
  assert.equal(result, undefined, 'music alone cannot uncover the scene');
  assert.equal(f.Sound.playing(), null, 'preloading does not start the destination while in the roster');
  await f.drainEffects();
  f.tickEntry();
  await entry;
  assert.equal(result, 'ready');
  f.set(context);
  f.Sound.finishEntry();
  assert.equal(f.Sound.playing(), 'm_tallyport_day');
  f.Sound.sfx('step', 'stone');
  assert.match(f.Sound.status().effects.lastSample, /^s_step_stone_/);
});

test('an idle picker primes the original action sounds only after a real gesture settles', async () => {
  const f = fixture({autoUnlock:false});
  f.set({title:true,picker:true});
  f.listeners.pointerdown({isTrusted:false});
  f.advanceInput(1600); f.tick();
  await f.drainEffects();
  assert.deepEqual(f.Sound.status().effects.cached,['s_click']);
  f.listeners.pointerdown({isTrusted:true});
  f.advanceInput(400); f.tick();
  assert.deepEqual(f.Sound.status().effects.loading,[]);
  f.advanceInput(400); f.tick();
  await f.drainEffects();
  const fx=f.Sound.status().effects;
  for (const id of ['s_hit','s_hurt','s_bow','s_door_close']) assert.ok(fx.cached.includes(id),id);
  assert.deepEqual(fx.loading,[]);
  assert.deepEqual(fx.queued,[]);
});

test('Play finishes only the two active picker effects before world construction', async () => {
  const f = fixture({autoUnlock:false});
  f.set({title:true,picker:true});
  f.listeners.pointerdown({isTrusted:true});
  await f.completeEffect('s_click');
  f.advanceInput(800); f.tick();
  assert.deepEqual(f.Sound.status().effects.loading,['s_door_open','s_door_close']);
  f.set({title:true,picker:false});
  let done = false;
  const wait = Promise.resolve(f.Sound.finishPickerWarmup()).then(()=>{done=true;});
  await f.completeEffect('s_door_close');
  assert.equal(done,false);
  assert.deepEqual(f.Sound.status().effects.queued,[]);
  await f.completeEffect('s_door_open');
  await wait;
  assert.equal(f.fxCalls.length,3);
  assert.ok(f.fxCalls.every(c=>!c.aborted));
  f.advanceInput(22000);
  const entry=f.Sound.prepareEntry({region:1,town:true,phase:'day',minuteOfDay:740});
  await f.complete(); await f.drainEffects(); f.tickEntry();
  assert.equal(await entry,'ready');
  assert.equal(f.fxCalls.length,16);
  assert.ok(f.fxCalls.every(c=>!c.aborted));
});

test('picker handoff honors mute, hiding and the existing request limit without starting more loads', async () => {
  for (const stop of ['mute','hidden','deadline']) {
    const f=fixture({autoUnlock:false});
    f.set({title:true,picker:true});
    f.listeners.pointerdown({isTrusted:true});
    await f.completeEffect('s_click');
    f.advanceInput(800); f.tick();
    const done=f.Sound.finishPickerWarmup();
    f.set({title:true,picker:false});
    if (stop==='mute') f.Sound.setFx(false);
    if (stop==='hidden') { f.document.hidden=true; f.listeners.visibilitychange(); }
    if (stop==='deadline') f.tickEntry(8000,8000);
    await done;
    assert.equal(f.fxCalls.length,3);
    assert.ok(f.fxCalls.slice(1).every(call=>call.aborted));
    assert.deepEqual(f.Sound.status().effects.loading,[]);
    assert.deepEqual(f.Sound.status().effects.queued,[]);
    assert.equal(f.Sound.finishPickerWarmup(),undefined,'no extra work on an idle or empty picker');
  }
});

test('leaving the picker prevents stale idle work and stops refilling its optional queue', async () => {
  const f = fixture({autoUnlock:false});
  f.set({title:true,picker:true});
  f.listeners.pointerdown({isTrusted:true});
  await f.completeEffect('s_click');
  f.set({title:true,picker:false});
  f.advanceInput(1200); f.tick();
  assert.equal(f.fxCalls.length,1);
  f.set({title:true,picker:true});
  f.listeners.pointerdown({isTrusted:true});
  f.advanceInput(1000); f.tick();
  assert.equal(f.Sound.status().effects.loading.length,2);
  assert.ok(f.Sound.status().effects.queued.length>0);
  f.set({title:true,picker:false});
  await f.drainEffects();
  assert.equal(f.fxCalls.length,3);
  assert.ok(f.fxCalls.every(c=>!c.aborted));
  assert.deepEqual(f.Sound.status().effects.queued,[]);
});

test('a delayed resume, mute or hidden picker cannot schedule stale foreground work', async () => {
  for (const change of ['entry','mute','hide']) {
    const f=fixture({autoUnlock:false,audioState:'suspended'});
    f.set({title:true,picker:true});
    f.listeners.pointerdown({isTrusted:true});
    if(change==='entry') f.set({title:true,picker:false});
    if(change==='mute') f.Sound.setFx(false);
    if(change==='hide'){f.document.hidden=true;f.listeners.visibilitychange();}
    f.advanceInput(9000);
    await f.settle(); f.tick();
    assert.ok(f.fxCalls.every(c=>c.url.endsWith('/s_click.wav')),change);
    assert.deepEqual(f.Sound.status().effects.queued,[]);
  }
});

test('Play warms only the menu click before building the world and prepares the full scene before entry', async () => {
  const f = fixture({autoUnlock:false});
  f.set({title:true});
  f.listeners.pointerdown();
  await f.completeEffect('s_click');
  assert.deepEqual(f.fxCalls.map(c=>path.basename(c.url)),['s_click.wav']);
  assert.deepEqual(f.Sound.status().effects.queued,[]);
  f.advanceInput(9000);
  const town = {region:1,town:true,phase:'day',minuteOfDay:740};
  const entry = f.Sound.prepareEntry(town);
  await f.complete();
  await f.drainEffects();
  f.tickEntry();
  assert.equal(await entry,'ready');
  const pack = f.Sound.status().effects.cached;
  assert.equal(pack.length,16);
  assert.ok(pack.includes('s_door_close'));
  for (const id of ['s_click','s_swing','s_step_stone_1','s_step_soil_1','s_hoof_grass_1'])
    assert.ok(pack.includes(id),id);
  f.set(town);
  f.Sound.finishEntry();
  await f.drainEffects();
  assert.ok(f.Sound.status().effects.cached.includes('s_fish_cast'));
  assert.ok(f.fxCalls.every(c=>!c.aborted));
});

async function pendingStoneAtEntry() {
  const f = fixture({autoUnlock:false});
  // A character switch can still inherit an in-flight warmup from the world.
  f.set({region:1,town:true});
  f.listeners.pointerdown();
  await f.completeEffect('s_click');
  await f.completeEffect('s_door_open');
  f.set({title:true});
  const stone = f.fxCalls.find(c => c.url.endsWith('/s_step_stone_1.wav'));
  assert.ok(stone && !stone.done);
  return {f,stone};
}

test('overdue title effects cannot put the restored character into sound recovery', async () => {
  const {f,stone} = await pendingStoneAtEntry();
  // A busy surface build can delay both the decode callback and the old timer.
  const oldTimers = [...f.timers];
  f.advanceInput(18400);
  const entry = f.Sound.prepareEntry({region:1,town:true});
  for (const [id,fire] of oldTimers) if (f.timers.delete(id)) fire();
  await f.settle();
  assert.ok(stone.aborted);
  assert.ok(f.calls[0].aborted);
  f.tickEntry();
  await f.settle();
  assert.equal(f.calls.filter(c=>c.url===f.calls[0].url).length,2);
  assert.ok(f.Sound.status().effects.loading.length <= 2);
  await f.complete();
  await f.drainEffects();
  f.tickEntry();
  await f.settle();
  await f.drainEffects();
  f.tickEntry();
  assert.equal(await entry,'ready');
  assert.equal(f.fxCalls.filter(c=>c.url===stone.url).length,2);
  assert.ok(f.Sound.status().effects.cached.includes('s_step_stone_1'));
});

test('in-budget title effects stay shared and a failed stone sample still requires recovery', async () => {
  const {f,stone} = await pendingStoneAtEntry();
  f.advanceInput(7999);
  const entry = f.Sound.prepareEntry({region:1,town:true});
  assert.ok(!stone.aborted);
  assert.ok(!f.calls[0].aborted);
  stone.done = true;
  stone.reject(new Error('unavailable'));
  await f.settle();
  f.tickEntry();
  assert.equal(await entry,'retry');
  assert.equal(f.fxCalls.filter(c=>c.url===stone.url).length,1);
});

async function retryWithFullEffects() {
  const f = fixture({autoUnlock:false});
  const town = {region:1, town:true, phase:'day', minuteOfDay:740};
  f.set({title:true});
  f.listeners.pointerdown();
  await f.drainEffects();
  const destination = () => f.calls.filter(c => c.url.endsWith('/m_tallyport_day.mp3')).at(-1);
  const first = f.Sound.prepareEntry(town);
  destination().reject(new Error('503'));
  await f.settle();
  await f.drainEffects();
  f.tickEntry();
  assert.equal(await first, 'retry');
  f.listeners.pointerdown();
  f.Sound.sfx('click');
  const second = f.Sound.prepareEntry(town);
  destination().resolve();
  await f.settle();
  await f.drainEffects();
  f.tickEntry();
  assert.equal(await second, 'ready');
  f.Sound.cancelEntryAudio(); // The cover closes before the game calls finishEntry.
  f.set(town);
  return f;
}

async function warmHarbour(f) {
  f.Sound.primeVoice('a2','deer');
  f.Sound.primeVoice('a7','goat');
  f.Sound.sfx('ambient','harbour');
  // A mute immediately followed by unmute releases canceled load slots in finally.
  await f.settle();
  await f.drainEffects();
  const fx = f.Sound.status().effects;
  assert.ok(fx.cached.length <= 24 && fx.bytes <= 4 * 1024 * 1024);
  assert.ok(fx.cached.includes('s_call_a2') && fx.cached.includes('s_ambient_harbour'));
  return fx.cached;
}

test('character entry keeps first contacts ready through nearby voice warming after a retry', async () => {
  const f = await retryWithFullEffects();
  f.Sound.finishEntry(true);
  f.advanceInput(1000);
  const cached = await warmHarbour(f);
  for (const id of ['s_click','s_step_stone_1','s_door_open','s_swing','s_hit','s_hoof_snow_1'])
    assert.ok(cached.includes(id), id + ' must survive the first ambient and nearby loads');
  f.Sound.sfx('click');
  assert.equal(f.Sound.status().effects.lastSample, 's_click');
  f.Sound.sfx('step','stone');
  assert.equal(f.Sound.status().effects.lastSample, 's_step_stone_1');
  f.Sound.sfx('hit');
  f.Sound.sfx('door','closing');
  assert.equal(f.Sound.status().effects.lastSample,'s_door_close');
});

test('normal effect eviction resumes on expiry, continue, cancellation, mute or hiding', async () => {
  for (const route of ['expiry','continue','cancel','mute','hide']) {
    const f = await retryWithFullEffects();
    f.Sound.finishEntry(route !== 'continue');
    if (route === 'expiry') f.advanceInput(3001);
    if (route === 'cancel') f.Sound.cancelEntryAudio();
    if (route === 'mute') { f.Sound.setFx(false); f.Sound.setFx(true); }
    if (route === 'hide') {
      f.document.hidden = true; f.listeners.visibilitychange();
      f.document.hidden = false; f.listeners.visibilitychange(); await f.settle();
    }
    assert.ok(!(await warmHarbour(f)).includes('s_step_stone_1'), route);
  }
});

test('character entry audio keeps blocked gestures and stalls recoverable', async () => {
  const context = { region: 1, town: true, phase: 'night' };
  const blocked = fixture({ autoUnlock: false, audioState: 'suspended' });
  const pending = blocked.Sound.prepareEntry(context);
  await blocked.complete();
  await blocked.drainEffects();
  blocked.tickEntry(10000);
  assert.equal(await pending, 'gesture');
  blocked.listeners.pointerdown();
  assert.equal(await blocked.Sound.prepareEntry(context), 'ready', 'genuine unlock reuses prepared audio');

  const stalled = fixture({ autoUnlock: false, stallDecode: true });
  const attempt = stalled.Sound.prepareEntry(context);
  const first = stalled.calls[0];
  first.resolve();
  await stalled.settle();
  stalled.tickEntry(8000, 8000);
  await stalled.settle();
  stalled.tickEntry();
  assert.equal(await attempt, 'retry');
  assert.equal(stalled.Sound.status().loading.length, 0, 'a stalled decoder releases the music slot');
  const retry = stalled.Sound.prepareEntry(context);
  assert.equal(stalled.calls.length, 2, 'retry starts a fresh request');
  stalled.Sound.cancelEntryAudio();
  stalled.tickEntry();
  assert.equal(await retry, 'canceled');
  assert.equal(stalled.calls[1].aborted, true);
});

test('character entry audio bypasses muted or unsupported channels and isolates an obsolete request', async () => {
  const context = { region: 1, town: true };
  for (const opts of [{ audio: false }, { preferences: { mu: 0, fx: 1, fxVolume: 0 } }]) {
    const f = fixture(opts);
    assert.equal(await f.Sound.prepareEntry(context), 'ready');
    assert.equal(f.calls.length + f.fxCalls.length, 0);
  }
  const f = fixture({ autoUnlock: false, preferences: { fx: 0 } });
  let current = true;
  const old = f.Sound.prepareEntry(context, () => current);
  f.set(context);
  current = false;
  f.Sound.cancelEntryAudio();
  f.tickEntry();
  assert.equal(await old, 'canceled');
  await f.settle();
  assert.equal(f.calls[0].aborted, true);
  assert.equal(f.fxCalls.length, 0);
  const next = { region: 1, town: false, season: 'winter' };
  const newer = f.Sound.prepareEntry(next);
  await f.complete();
  f.tickEntry();
  assert.equal(await newer, 'ready');
  f.set(next);
  f.Sound.finishEntry();
  assert.equal(f.Sound.playing(), f.Sound.trackFor(next));
});

function entryHarness(picker) {
  const game = fs.readFileSync(path.join(__dirname, '../src/game.js'), 'utf8');
  const start = game.indexOf('  function entryStillCurrent(request)');
  const end = game.indexOf("  $('#startup-retry').addEventListener", start);
  assert.ok(start >= 0 && end > start);
  let resolveAudio, preparations = 0, restores = 0, finishes = 0, unlocks = 0;
  let attempts = 0, recoveries = 0, replaced = false, prepared;
  const controls = new Map();
  const control = name => {
    if (!controls.has(name)) controls.set(name, {
      hidden: true, addEventListener(type, callback) { this[type] = callback; }, focus() {}
    });
    return controls.get(name);
  };
  const Scene = { prepareSurface: async () => true, warmScene: async () => {} };
  const Sound = {
    finishPickerWarmup: () => picker,
    prepareEntry() { attempts++; return new Promise(resolve => { resolveAudio = resolve; }); },
    finishEntry(ready) { prepared = ready; unlocks++; }, cancelEntryAudio() {}, unlock() {}
  };
  const request = { owner: {}, account: {world: 0}, world: 0,
    restoreScene() { restores++; }, finish() { finishes++; } };
  const { runEntry, inputBlocked } = new Function(
    'entry', 'Scene', 'Sound', '$', 'preparation', 'staleDevice', 'recover',
    "const S = entry.owner, A = entry.account, loadError = false, resetSceneForEntry = false; " +
    "let startupPending = false, sceneUp = true, ready; " +
    "const paintEntry = () => {}, syncStartupInput = () => {}, afterPaint = async () => {}, app = () => {}, " +
    "sceneSoundContext = () => ({ region: 1 }), cancelEntry = () => { entry = null; startupPending = false; }, " +
    "title = () => { cancelEntry(); recover(); };\n" +
    game.slice(start, end) + '\nreturn { runEntry, inputBlocked: () => startupPending };'
  )(request, Scene, Sound, control, () => { preparations++; return { promise: Promise.resolve() }; },
    () => replaced, () => { recoveries++; });
  return {
    run: () => runEntry(request), inputBlocked, control,
    replaceWorld() { replaced = true; }, respond(result) { resolveAudio(result); },
    counts: () => ({preparations, restores, finishes, unlocks, attempts, recoveries, prepared})
  };
}

test('picker handoff precedes world work and rechecks ownership while covered', async () => {
  for (const replaced of [false,true]) {
    let release;
    const h=entryHarness(new Promise(resolve=>{ release=resolve; }));
    const running=h.run();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(h.inputBlocked(),true);
    assert.equal(h.counts().preparations,0,'world work must not strand a pending picker response');
    if (replaced) h.replaceWorld();
    release();
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(h.counts().preparations,replaced?0:1);
    if (!replaced) h.respond('ready');
    await running;
    assert.equal(h.counts().finishes,replaced?0:1);
    assert.equal(h.counts().recoveries,replaced?1:0);
  }
});

test('character entry keeps input locked after scene warmup and supports retry or continue', async () => {
  const {run, inputBlocked, control, respond, counts} = entryHarness();
  const entry = run();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(inputBlocked(), true, 'warm visuals alone cannot release input');
  assert.equal(counts().finishes, 0);
  respond('retry');
  await entry;
  assert.equal(inputBlocked(), true);
  assert.equal(counts().finishes, 0);
  control('#startup-sound-retry').click();
  respond('retry');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(inputBlocked(), true);
  control('#startup-sound-continue').click();
  assert.equal(counts().preparations, 1, 'sound retry does not re-enter the save or scene preparation path');
  assert.equal(counts().restores, 1);
  assert.equal(inputBlocked(), false);
  assert.equal(counts().finishes, 1);
  assert.equal(counts().unlocks, 1);
  assert.equal(counts().prepared, false);
  const next = entryHarness();
  const pending = next.run();
  await new Promise(resolve => setImmediate(resolve));
  next.respond('ready');
  await pending;
  assert.equal(next.counts().prepared, true);
});

test('a stale world cannot enter through audio completion, retry or continue', async () => {
  for (const route of ['ready', 'retry', 'continue']) {
    const h = entryHarness();
    const waiting = h.run();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(h.inputBlocked(), true);
    if (route === 'ready') {
      h.replaceWorld();
      h.respond('ready');
      await waiting;
    } else {
      h.respond('retry');
      await waiting;
      h.replaceWorld();
      h.control('#startup-sound-' + route).click();
    }
    assert.equal(h.counts().finishes, 0, route + ' cannot release the old character');
    assert.equal(h.counts().unlocks, 0, route + ' cannot start stale audio');
    assert.equal(h.counts().attempts, 1, route + ' cannot request another old track');
    assert.equal(h.counts().recoveries, 1, route + ' returns to recovery');
  }
});

test('UI click cooldown advances even when a running device audio clock is stalled',async()=>{
  const f=fixture();await f.completeEffect('s_click');
  f.Sound.sfx('click');const first=f.Sound.status().effects.serial;
  f.advanceInput(24);f.Sound.sfx('click');assert.equal(f.Sound.status().effects.serial,first,'duplicate input remains throttled');
  f.advanceInput(2);f.Sound.sfx('click');assert.equal(f.Sound.status().effects.serial,first+1);
  f.advanceInput(100);f.Sound.sfx('click');assert.equal(f.Sound.status().effects.serial,first+2);
  assert.equal(f.ctx.currentTime,0,'actual device audio time never advanced');
});

test('loaded footfalls use the louder gains and keep grass below dirt, wood and paving',async()=>{
  const f=fixture();await f.complete();await f.drainEffects();
  for(const [surface,level] of [['grass',.048],['sand',.1176],['snow',.1512],['earth',.168],['wood',.3024],['stone',.42]]){
    f.ctx.currentTime+=1;f.Sound.sfx('step',surface);await f.drainEffects();
    f.ctx.currentTime+=1;f.Sound.sfx('step',surface);
    const voice=f.sources.at(-1);
    assert.ok(voice.started);
    assert.ok(voice.target.gain.value>=level*.94&&voice.target.gain.value<=level*1.06,surface);
  }
});

test('channel levels apply to the running mix and preserve choices through mute and reload', async () => {
  const f = fixture({ preferences: { mu: 1, fx: 0 } });
  assert.deepEqual(f.Sound.pref(), { mu: 1, fx: 0, muVolume: 45, fxVolume: 70 });
  assert.equal(f.musicGain.value, .45);
  assert.equal(f.effectsGain.value, 0);
  await f.complete();
  const track = f.sources.at(-1);
  f.Sound.setVolume('mu', 34);
  f.Sound.setVolume('fx', 83);
  assert.equal(f.musicGain.value, .34);
  assert.equal(f.effectsGain.value, 0);
  assert.equal(f.sources.at(-1), track);
  f.Sound.setFx(true);
  assert.equal(f.effectsGain.value, .83);
  f.Sound.setVolume('mu', 0);
  assert.equal(f.Sound.playing(), null);
  assert.equal(f.musicGain.value, 0);
  assert.equal(f.Sound.pref().mu, 1);
  f.Sound.setVolume('mu', 28);
  assert.equal(f.Sound.playing(), 'm_tallyport');
  f.Sound.setMu(false);
  const saved = JSON.parse(f.store['brasswake.sound']);
  const reloaded = fixture({ preferences: saved });
  assert.deepEqual(reloaded.Sound.pref(), { mu: 0, fx: 1, muVolume: 28, fxVolume: 83 });
  assert.equal(reloaded.musicGain.value, 0);
  assert.equal(reloaded.effectsGain.value, .83);
  reloaded.Sound.setMu(true);
  assert.equal(reloaded.musicGain.value, .28);
});

test('saved and adjusted volume percentages are normalized', () => {
  const f = fixture({ preferences: { muVolume: 'invalid', fxVolume: 132 } });
  assert.deepEqual(f.Sound.pref(), { mu: 1, fx: 1, muVolume: 45, fxVolume: 100 });
  f.Sound.setVolume('mu', -2);
  f.Sound.setVolume('fx', 62.6);
  f.Sound.setVolume('fx', NaN);
  assert.deepEqual(f.Sound.pref(), { mu: 1, fx: 1, muVolume: 0, fxVolume: 63 });
});

test('actual scene contacts distinguish grass from paths and retain indoor surface precedence',()=>{
  const scene=fs.readFileSync(path.join(__dirname,'../src/scene_b.js'),'utf8');
  const body=scene.match(/  function footfall\(riding\) \{[\s\S]*?\n  \}/)[0];
  const contact=new Function('map','P','buildingContainsPlayer','emit','riding',body+';footfall(riding);');
  for(const [tile,extra,room,expected] of [
    [0,{},null,'grass'],[1,{},null,'grass'],[2,{},null,'earth'],[5,{},null,'sand'],
    [0,{reg:[7]},null,'snow'],[1,{reg:[7]},null,'snow'],[2,{reg:[7]},null,'earth'],[3,{reg:[7]},null,'stone'],
    [0,{reg:[5]},null,'earth'],[1,{reg:[6]},null,'earth'],[5,{surface:[5]},null,'stone'],
    [3,{},null,'stone'],[7,{},null,'stone'],[6,{},null,'wood'],
    [0,{dungeon:true},null,'stone'],[0,{hall:true,reg:undefined},null,'wood'],
    [0,{},'flag','stone'],[3,{},'floor','wood']]){
    const heard=[],map={w:1,t:[tile],reg:[1],...extra,blds:room?[{enter:true,room:{fl:room}}]:[]};
    contact(map,{x:0,y:0},()=>true,(name,surface)=>heard.push([name,surface]));
    assert.deepEqual(heard,[['step',expected]]);
    contact(map,{x:0,y:0},()=>true,(name,surface)=>heard.push([name,surface]),true);
    assert.deepEqual(heard[1],['hoof',expected]);
  }
});

test('all regions and contextual priorities select a distinct playable soundtrack entry', () => {
  const { Sound } = fixture(), selected = new Set();
  for (let r = 1; r <= 8; r++) {
    for (const c of [{ region: r, town: true }, { region: r, dun: r }, { region: r, town: false }]) {
      const id = Sound.trackFor(c); assert.ok(Sound.MUSIC[id], JSON.stringify(c)); selected.add(id);
    }
  }
  for (const venue of ['tavern', 'dojo', 'cards']) { assert.equal(Sound.trackFor({ region: 2, venue }), 'm_' + venue); selected.add(Sound.trackFor({ region: 2, venue })); }
  for (const c of [{ title: true }, { fight: true, boss: true }]) selected.add(Sound.trackFor(c));
  assert.equal(selected.size, 25);
  assert.equal(Sound.trackFor({ title: true, fight: true, dun: 4 }), 'm_title');
  assert.equal(Sound.trackFor({ fight: true, boss: true, dun: 4, venue: 'dojo' }), 'm_examiner');
  assert.equal(Sound.trackFor({ fight: true, dun: 4 }), 'm_tanglewarren');
  assert.equal(Sound.trackFor({ fight: true, region: 1, town: false }), 'm_wild_coast');
  assert.equal(Sound.trackFor({ fight: true, region: 1, venue: 'dojo' }), 'm_dojo');
  assert.equal(Sound.trackFor({ dun: 4, venue: 'tavern' }), 'm_tanglewarren');
  assert.equal(Sound.trackFor(null), null); assert.equal(Sound.trackFor({ region: 9 }), null);
  assert.equal(Object.keys(Sound.MUSIC).length, 56);
});

test('venue tracks play and return to the retained town position', async () => {
  const f = fixture(); await f.complete();
  f.ctx.currentTime = 8;
  for (const venue of ['tavern', 'dojo', 'cards']) {
    f.ctx.currentTime += 6; f.set({ region: 1, town: true, venue });
    await f.complete(); assert.equal(f.Sound.playing(), 'm_' + venue);
  }
  f.set({ region: 1, town: true }); await f.complete();
  assert.equal(f.Sound.playing(), 'm_tallyport');
  assert.equal(f.sources.at(-1).offset, 14);
});

test('town arrival time and regional seasons address exactly 40 distinct one-shot themes', () => {
  const { Sound } = fixture(), themes = new Set();
  for (let region = 1; region <= 8; region++) {
    const morning = Sound.trackFor({ region, phase: 'dawn' });
    assert.equal(Sound.trackFor({ region, phase: 'day', minuteOfDay: 659 }), morning);
    assert.equal(Sound.trackFor({ region, phase: 'day', minuteOfDay: 660 }), morning + '_day');
    for (const phase of ['dusk', 'night']) assert.equal(Sound.trackFor({ region, phase }), morning + '_night');
    for (const suffix of ['', '_day', '_night']) themes.add(morning + suffix);
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      const id = Sound.trackFor({ region, season, town: false });
      assert.equal(id, Sound.trackFor({ region: region % 2 ? region + 1 : region - 1, season, town: false }));
      themes.add(id);
    }
  }
  assert.equal(themes.size, 40);
  for (const id of themes) assert.equal(Sound.MUSIC[id].loop, false, id);
});

test('a short trip across a change of phase resumes the unfinished town recording', async () => {
  const f = fixture(); await f.complete();
  f.ctx.currentTime = 9; f.set({ region: 1, town: false });
  f.ctx.currentTime = 14; f.tick(); await f.complete();
  f.ctx.currentTime = 23; f.set({ region: 1, phase: 'night' });
  f.ctx.currentTime = 28; f.tick();
  assert.equal(f.Sound.playing(), 'm_tallyport');
  assert.equal(f.sources.at(-1).offset, 14);
  assert.equal(f.calls.length, 2);
});

test('a completed visit stays quiet until a new arrival after 20 continuous minutes away', async () => {
  const f = fixture(); await f.complete();
  const night = { region: 1, phase: 'night' }, coast = { region: 1, town: false, season: 'winter' };
  const first = f.sources.at(-1);
  f.set(night); assert.equal(f.Sound.playing(), 'm_tallyport');
  first.onended(); f.ctx.currentTime = 3600; f.tick();
  assert.equal(f.Sound.playing(), null); assert.equal(f.calls.length, 1);
  f.set(coast); f.ctx.currentTime += 5; f.tick(); await f.complete();
  assert.equal(f.Sound.playing(), 'm_wild_coast_winter');
  f.sources.at(-1).onended();
  f.ctx.currentTime += 1194; f.set(night); f.ctx.currentTime += 5; f.tick();
  assert.equal(f.Sound.playing(), null); assert.equal(f.calls.length, 2);
  f.set(coast); f.ctx.currentTime += 5; f.tick();
  assert.equal(f.Sound.playing(), null);
  f.ctx.currentTime += 1195; f.set(night); f.ctx.currentTime += 5; f.tick(); await f.complete();
  assert.equal(f.Sound.playing(), 'm_tallyport_night');
  f.set({ dun: 4 }); await f.complete(); f.sources.at(-1).onended();
  f.ctx.currentTime += 2400; f.tick(); assert.equal(f.Sound.playing(), null);
});

test('crossing and recrossing town and wilderness boundaries requires five continuous seconds', async () => {
  const f = fixture(); await f.complete();
  const town = { region: 1, town: true }, coast = { region: 2, town: false }, fields = { region: 3, town: false };
  f.set(coast);
  f.ctx.currentTime = 4; f.set(town);
  f.ctx.currentTime = 5; f.set(coast);
  f.ctx.currentTime = 9.9; f.tick();
  assert.equal(f.calls.length, 1);
  f.ctx.currentTime = 10; f.tick();
  assert.match(f.calls.at(-1).url, /m_wild_coast.mp3$/);
  assert.equal(f.Sound.playing(), 'm_tallyport');

  f.set(town); await f.complete();
  assert.equal(f.Sound.playing(), 'm_tallyport');
  assert.equal(f.sources.length, 1);
  f.set(coast); f.ctx.currentTime = 15; f.tick();
  assert.equal(f.Sound.playing(), 'm_wild_coast');

  f.set(fields);
  f.ctx.currentTime = 19; f.set(coast);
  f.ctx.currentTime = 20; f.set(fields);
  f.ctx.currentTime = 24.9; f.tick();
  assert.equal(f.calls.length, 2);
  f.ctx.currentTime = 25; f.tick(); await f.complete();
  assert.equal(f.Sound.playing(), 'm_wild_fields');
  f.set({ ...fields, region: 4 });
  f.ctx.currentTime = 30; f.tick();
  assert.equal(f.calls.length, 3);
  assert.equal(f.Sound.playing(), 'm_wild_fields');
});

test('focus and visibility reset an unfinished surface transition', async () => {
  const f = fixture(); await f.complete();
  f.set({ region: 1, town: false });
  f.ctx.currentTime = 3; f.windowListeners.blur();
  f.ctx.currentTime = 11; f.windowListeners.focus();
  f.ctx.currentTime = 15.9; f.tick();
  assert.equal(f.calls.length, 1);
  assert.equal(f.Sound.playing(), 'm_tallyport');

  f.document.hidden = true; f.listeners.visibilitychange();
  assert.equal(f.Sound.playing(), null);
  f.set({ region: 3, town: false });
  assert.equal(f.calls.length, 1);
  f.document.hidden = false; f.listeners.visibilitychange(); await f.settle();
  assert.match(f.calls.at(-1).url, /m_wild_fields.mp3$/); await f.complete();
  assert.equal(f.Sound.playing(), 'm_wild_fields');
});

test('boss music and cues supersede an outstanding surface download', async () => {
  const f = fixture(); await f.complete();
  f.set({ region: 1, town: false }); f.ctx.currentTime = 5; f.tick();
  assert.equal(f.Sound.status().pending, 'm_wild_coast');
  f.set({ region: 1, town: false, fight: true, boss: true }); await f.settle();
  assert.equal(f.Sound.status().pending, 'm_examiner'); await f.complete();
  assert.equal(f.Sound.playing(), 'm_examiner');
  f.set({ region: 1 }); assert.equal(f.Sound.playing(), 'm_tallyport');
  f.set({ region: 1, town: false }); f.ctx.currentTime = 10; f.tick();
  assert.equal(f.Sound.status().pending, 'm_wild_coast');
  f.Sound.sfx('win'); f.tick(); await f.settle();
  assert.equal(f.Sound.status().pending, 'm_victory'); await f.complete();
  assert.equal(f.Sound.playing(), 'm_victory');
});

test('priority music uses a bounded second slot and late background completion preserves its owner',async()=>{
  const f=fixture();await f.complete();f.set({region:1,town:false});f.ctx.currentTime=5;f.tick();
  const surface=f.calls.at(-1);f.set({region:1,town:false,fight:true,boss:true});const combat=f.calls.at(-1);
  assert.match(combat.url,/m_examiner.mp3$/);assert.equal(surface.aborted,undefined);
  assert.equal(f.Sound.status().loading.length,2);assert.equal(f.Sound.status().loadLimit,2);
  f.set({region:1,town:false});f.Sound.sfx('win');f.tick();
  assert.equal(f.calls.length,3,'a third request waits for a slot');
  surface.resolve();await f.settle();const victory=f.calls.at(-1);assert.match(victory.url,/m_victory.wav$/);
  assert.equal(f.Sound.status().loading.length,2);assert.equal(f.Sound.status().pending,'m_victory');
  combat.resolve();await f.settle();assert.equal(f.Sound.status().pending,'m_victory','late combat completion cannot clear the newer request');
  assert.notEqual(f.Sound.playing(),'m_examiner','an obsolete decoded theme never interrupts the cue');
  victory.resolve();await f.settle();assert.equal(f.Sound.playing(),'m_victory');assert.deepEqual(f.Sound.status().loading,[]);
  assert.ok(f.calls.every(c=>!c.aborted),'healthy transitions do not cancel network requests');
});

test('local ambience respects effects settings, visibility and the shared cooldown', async () => {
  const f = fixture(); await f.complete();
  f.Sound.setMu(false);
  f.Sound.sfx('ambient', 'hearth');
  assert.equal(f.sources.length, 4);
  f.ctx.currentTime = 6.9; f.Sound.sfx('ambient', 'drip');
  assert.equal(f.effectNodes.length, 0);
  f.ctx.currentTime = 7; f.Sound.sfx('ambient', 'drip');
  assert.equal(f.effectNodes.length, 2);
  f.ctx.currentTime = 14; f.Sound.setFx(false); f.Sound.sfx('ambient', 'market');
  assert.equal(f.sources.length, 4);
  f.Sound.setFx(true); f.document.hidden = true; f.Sound.sfx('ambient', 'market');
  assert.equal(f.sources.length, 4);
  f.document.hidden = false; f.Sound.sfx('ambient', 'market');
  assert.equal(f.sources.length, 6);
});

test('one load in flight, no duplicate handlers, and late responses use the latest context', async () => {
  const f = fixture();
  for (let i = 0; i < 10; i++) f.tick();
  assert.equal(f.calls.length, 1);
  f.set({ dun: 1 }); for (let i = 0; i < 10; i++) f.tick();
  assert.equal(f.calls.length, 1);
  await f.complete(); assert.equal(f.sources.length, 0); assert.equal(f.calls.length, 2);
  assert.match(f.calls[1].url, /m_bilge.mp3$/); await f.complete();
  assert.equal(f.Sound.playing(), 'm_bilge'); assert.equal(f.sources.length, 1);
  f.tick(); await f.settle(); assert.equal(f.sources.length, 1);
});

test('mute invalidates an outstanding request, persists, and stops further loading', async () => {
  const f = fixture(); f.Sound.setMu(false); await f.complete();
  assert.equal(f.Sound.playing(), null); assert.equal(f.sources.length, 0);
  f.set({ dun: 1 }); assert.equal(f.calls.length, 1);
  assert.equal(JSON.parse(f.store['brasswake.sound']).mu, 0);
  f.Sound.setMu(true); assert.equal(f.calls.length, 2); await f.complete();
  assert.equal(f.Sound.playing(), 'm_bilge');
});

test('ordinary combat leaves current playback running and boss combat resumes stored ambience', async () => {
  const f = fixture(); await f.complete(); f.ctx.currentTime = 20;
  const area = f.sources.at(-1);
  f.set({ region: 1, fight: true });
  assert.equal(f.Sound.playing(), 'm_tallyport');
  assert.equal(f.calls.length, 1);
  assert.equal(f.sources.at(-1), area);
  assert.equal(area.stopped, undefined);
  f.set({ region: 1, fight: true, boss: true });
  await f.complete();
  assert.equal(f.Sound.playing(), 'm_examiner');
  f.ctx.currentTime = 28; f.set({ region: 1 });
  assert.equal(f.Sound.playing(), 'm_tallyport'); assert.equal(f.sources.at(-1).offset, 20);
  f.set({ dun: 1 }); await f.complete(); assert.ok(f.Sound.status().cached.length <= 2);
  assert.equal(f.Sound.playing(), 'm_bilge');
});

test('musical victory cue respects music independently of effects and returns to ambience', async () => {
  const f = fixture(); await f.complete(); f.Sound.setFx(false); f.ctx.currentTime = 12;
  f.Sound.sfx('win'); f.tick(); await f.complete(f.Sound.MUSIC.m_victory.b - .0000005);
  assert.match(f.calls.at(-1).url, /m_victory\.wav$/);
  assert.equal(f.Sound.playing(), 'm_victory'); const cue = f.sources.at(-1); assert.equal(cue.loop, false);
  f.ctx.currentTime = 20; cue.onended(); assert.equal(f.Sound.playing(), 'm_tallyport');
  assert.equal(f.sources.at(-1).offset, 12);
  f.Sound.setMu(false); f.Sound.sfx('death'); f.tick(); assert.equal(f.Sound.status().cue, null);
});

test('new combat cancels a cue and late cue loads expire instead of playing out of context', async () => {
  const f = fixture(); await f.complete(); f.Sound.setFx(false);
  f.Sound.sfx('win'); f.tick(); f.ctx.currentTime = 6; await f.complete();
  assert.equal(f.Sound.playing(), 'm_tallyport');
  f.Sound.sfx('death'); f.tick(); await f.complete(); assert.equal(f.Sound.playing(), 'm_death'); assert.match(f.calls.at(-1).url, /m_death\.wav$/);
  f.set({ fight: true, boss: true }); await f.complete(); assert.equal(f.Sound.playing(), 'm_examiner');
});

test('music and effect jingles do not overlap; effects-only feedback remains available', async () => {
  const f = fixture(); await f.complete(); f.Sound.sfx('win');
  assert.equal(f.Sound.status().cue, 'm_victory'); assert.equal(f.effectNodes.length, 0);
  f.Sound.setMu(false); f.Sound.sfx('win'); assert.equal(f.effectNodes.length, 6);
  f.Sound.setFx(false); f.Sound.sfx('death'); assert.equal(f.effectNodes.length, 6);
});

test('failed, timed out, and invalid audio loads retry with backoff without stale music', async () => {
  const f = fixture(); await f.complete(); f.set({ dun: 1 }); f.calls.at(-1).reject(new Error('offline')); await f.settle();
  assert.equal(f.Sound.playing(), null); for (let i = 0; i < 20; i++) f.tick(); assert.equal(f.calls.length, 2);
  f.ctx.currentTime = 11; f.tick(); assert.equal(f.calls.length, 3); await f.complete(1); assert.equal(f.Sound.playing(), null);
  f.ctx.currentTime = 22; f.tick(); [...f.timers.values()].at(-1)(); await f.settle(); assert.equal(f.Sound.status().pending, null);
  f.ctx.currentTime = 33; f.tick(); await f.complete(); assert.equal(f.Sound.playing(), 'm_bilge');
});

test('hidden tabs stop music, suppress requests, and safely resume current ambience', async () => {
  const f = fixture(); await f.complete(); f.document.hidden = true; f.listeners.visibilitychange();
  assert.equal(f.Sound.playing(), null); assert.equal(f.ctx.state, 'suspended');
  f.set({ dun: 1 }); assert.equal(f.calls.length, 1);
  f.document.hidden = false; f.listeners.visibilitychange(); await f.settle(); await f.complete();
  assert.equal(f.Sound.playing(), 'm_bilge');
});

test('every soundtrack entry has a committed audio file and valid bounded metadata', () => {
  const { Sound } = fixture();
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../../arttools/music/soundtrack.json'), 'utf8'));
  assert.equal(Object.keys(catalog.tracks).length, 56);
  assert.deepEqual(catalog.retained, []);
  for (const [id, meta] of Object.entries(Sound.MUSIC)) {
    assert.ok(meta.a >= 0 && meta.b > meta.a && meta.v > 0 && meta.v <= 1);
    assert.ok(meta.b < 200, id);
    const cue = ['m_death', 'm_victory'].includes(id);
    const bytes = fs.readFileSync(path.join(__dirname, '../art/mu', id + (cue ? '.wav' : '.mp3')));
    assert.ok(bytes.length > 1000, id);
    if (cue) {
      assert.equal(bytes.subarray(0, 4).toString(), 'RIFF', id);
      assert.equal(bytes.subarray(8, 12).toString(), 'WAVE', id);
    } else assert.ok(bytes.subarray(0, 3).toString() === 'ID3' || (bytes[0] === 255 && (bytes[1] & 224) === 224), id);
    const entry = catalog.tracks[id];
    assert.ok(entry, id);
    if (entry) {
      for (const field of ['a', 'b', 'v', 'loop']) assert.equal(meta[field], entry[field], id + ': ' + field);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, id);
      if (entry.midi) {
        const midi = fs.readFileSync(path.join(__dirname, '../..', entry.midi));
        assert.equal(midi.subarray(0, 4).toString(), 'MThd');
        assert.equal(createHash('sha256').update(midi).digest('hex'), entry.origin.midiSHA256);
      }
    }
  }
  assert.equal(Sound.MUSIC.m_victory.loop, false); assert.equal(Sound.MUSIC.m_death.loop, false);
});

test('unavailable audio and inaccessible device preferences safely preserve silent play', () => {
  const listeners = {};
  const Sound = new Function('window', 'document', 'localStorage', 'setInterval', source + '; return Sound;')({},
    { addEventListener(k, fn) { listeners[k] = fn; } },
    { getItem() { throw Error('storage blocked'); }, setItem() { throw Error('storage blocked'); } }, () => 1);
  Sound.init(() => ({ title: true })); listeners.pointerdown(); Sound.sfx('win'); Sound.sfx('death'); Sound.setMu(false); Sound.setFx(false);
  assert.equal(Sound.state(), 'none'); assert.equal(Sound.playing(), null); assert.deepEqual(Sound.pref(), { mu: 0, fx: 0, muVolume: 45, fxVolume: 70 });
});

test('the archived Suno themes retain their source recordings and playback metadata', () => {
  const read = name => JSON.parse(fs.readFileSync(path.join(__dirname, '../../arttools/music', name), 'utf8'));
  const { tracks } = read('history/soundtrack-before-seasonal-2026-12-22.json');
  const history = read('history/soundtrack-2026-11-22.json').tracks;
  const baseline = read('history/soundtrack-before-suno-2026-11-26.json').tracks;
  const restored = ['m_tallyport','m_brackwater','m_haverly','m_four_fords','m_cinderwick',
    'm_kell','m_highwatch','m_aldermoot','m_bilge','m_sunken_sluice','m_combat'];
  const originals = {
    m_tallyport: 'e8b72f694913e7c466104b13028f8281270e8ac8d26cf1de122e1b8e7fd28bfb',
    m_bilge: 'f762b09c3b813119e03c341fb5f6cf3cdd3aaa030a3baa51c60a414ae2579e84',
    m_combat: '85f298d9a93427b687bb0b1948418e1449482fddc464a89bc8103aefde95e353',
  };
  assert.deepEqual(Object.keys(tracks).filter(id => tracks[id].origin.kind === 'user-supplied-suno').sort(), restored.sort());
  for (const [id, entry] of Object.entries(tracks)) {
    if (!restored.includes(id)) assert.deepEqual(entry, baseline[id], id);
    else if (history[id]) assert.deepEqual(entry, history[id], id);
    else {
      assert.equal(entry.origin.sourceCommit, 'ec29131', id);
      assert.equal(entry.origin.sourcePath, 'game/art/mu/' + id + '.mp3', id);
      assert.equal(entry.origin.sourceSHA256, originals[id], id);
      assert.ok(entry.origin.selection.startSeconds >= entry.origin.formerLoop.a, id);
      assert.ok(entry.origin.selection.endSeconds <= entry.origin.formerLoop.b, id);
    }
  }
  const { Sound } = fixture();
  assert.equal(Sound.trackFor({ fight: true, region: 1 }), 'm_tallyport');
  assert.equal(Sound.trackFor({ fight: true, boss: true }), 'm_examiner');
});

test('a cold effect responds immediately and a completed load never replays an old event', async () => {
  const f = fixture(); await f.complete();
  f.Sound.sfx('door', 'opening');
  const count = f.sources.length;
  assert.ok(f.effectNodes.length > 0, 'fallback responds before fetch finishes');
  await f.completeEffect('s_door_open');
  assert.equal(f.sources.length, count, 'no delayed duplicate after download');
  f.ctx.currentTime = 1; f.Sound.sfx('door', 'opening');
  assert.equal(f.Sound.status().effects.lastSample, 's_door_open');
  const voice = f.sources.at(-1); assert.equal(voice.buffer.duration, f.Sound.SAMPLES.s_door_open);
  assert.equal(f.Sound.status().effects.voices, 1);
  voice.onended(); assert.equal(f.Sound.status().effects.voices, 0);
});

test('a new player revalidates old HTTP-cached music and effects before decoding them', async () => {
  // Model a fresh browser cache containing an obsolete one-second export.
  // Without revalidation it cannot satisfy either the new loop or click cue.
  const f = fixture({ cachedDuration: 1 }); await f.complete();
  assert.equal(f.Sound.playing(), 'm_tallyport');
  await f.completeEffect('s_click'); f.Sound.sfx('click');
  assert.equal(f.Sound.status().effects.lastSample, 's_click');
  assert.equal(f.sources.at(-1).buffer.duration, f.Sound.SAMPLES.s_click);
});

test('sample mute and visibility cancel loading and stop active voices without late playback', async () => {
  const f = fixture(); await f.complete(); await f.completeEffect('s_click');
  f.Sound.sfx('click'); const voice = f.sources.at(-1);
  assert.equal(f.Sound.status().effects.voices, 1);
  f.Sound.setFx(false); await f.settle();
  assert.equal(voice.stopped, true); assert.equal(f.Sound.status().effects.voices, 0);
  assert.equal(f.Sound.status().effects.loading.length, 0);
  const count = f.sources.length;
  f.Sound.sfx('hit'); assert.equal(f.sources.length, count);
  f.Sound.setFx(true); await f.drainEffects(); f.ctx.currentTime = 1; f.Sound.sfx('hit');
  assert.equal(f.Sound.status().effects.lastSample, 's_hit');
  f.document.hidden = true; f.listeners.visibilitychange(); await f.settle();
  assert.equal(f.Sound.status().effects.voices, 0);
  assert.equal(f.Sound.status().effects.loading.length, 0);
  f.Sound.sfx('hit'); assert.equal(f.Sound.status().effects.voices, 0);
});

test('invalid effect decodes back off, retry safely and keep immediate fallback feedback', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects();
  f.Sound.sfx('cast', { id: 'spark' });
  const request = f.fxCalls.at(-1); assert.match(request.url, /s_cast_spark/);
  request.resolve(f.Sound.SAMPLES.s_cast_spark, true); await f.settle();
  assert.ok(!f.Sound.status().effects.cached.includes('s_cast_spark'));
  const count = f.fxCalls.length, nodes = f.effectNodes.length;
  f.Sound.sfx('cast', { id: 'spark' });
  assert.equal(f.fxCalls.length, count); assert.ok(f.effectNodes.length > nodes);
  f.ctx.currentTime = 11; f.Sound.sfx('cast', { id: 'spark' }); await f.completeEffect('s_cast_spark');
  const serial = f.Sound.status().effects.serial;
  f.Sound.sfx('cast', { id: 'spark', rare: true });
  assert.equal(f.Sound.status().effects.serial, serial + 1);
});

test('fishing plays the cast and results on the effects bus while timed inputs remain silent', async () => {
  const f = fixture();
  await f.complete();
  await f.drainEffects();
  f.Sound.sfx('hit');
  assert.equal(f.Sound.status().effects.lastSample, 's_hit');
  const status = f.Sound.status(), calls = f.fxCalls.length;
  const buffers = f.sources.length, oscillators = f.effectNodes.length, music = f.calls.length;
  assert.equal(f.Sound.sampleFor('fishCast'), 's_fish_cast');
  assert.equal(f.Sound.sampleFor('fishCatch'), 's_fish_catch');
  assert.equal(f.Sound.sampleFor('fishEmpty'), 's_fish_empty');
  for (const cue of ['fishBite', 'fishHook', 'fishReel']) {
    f.ctx.currentTime += 8;
    f.Sound.sfx(cue);
    await f.settle();
    assert.deepEqual(f.Sound.status(), status, cue);
    assert.equal(f.fxCalls.length, calls, cue);
    assert.equal(f.sources.length, buffers, cue);
    assert.equal(f.effectNodes.length, oscillators, cue);
    assert.equal(f.calls.length, music, cue);
  }
  f.Sound.sfx('click');
  assert.equal(f.Sound.status().effects.lastSample, 's_click');
  assert.equal(f.Sound.status().effects.serial, status.effects.serial + 1);
  f.Sound.setMu(false);
  for (const cue of ['fishCast', 'fishCatch', 'fishEmpty']) {
    const serial = f.Sound.status().effects.serial;
    f.Sound.sfx(cue);
    assert.equal(f.Sound.status().effects.lastSample, f.Sound.sampleFor(cue), cue);
    assert.equal(f.Sound.status().effects.serial, serial + 1);
  }
  f.Sound.setFx(false);
  const muted = f.Sound.status().effects;
  for (const cue of ['fishCast', 'fishCatch', 'fishEmpty']) f.Sound.sfx(cue);
  assert.deepEqual(f.Sound.status().effects, muted);
  assert.equal(muted.voices, 0);
});

test('effect inventory, load concurrency, LRU memory and rapid voice counts stay bounded', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects();
  const catalog = JSON.parse(fs.readFileSync(path.join(__dirname, '../../arttools/music/effects.json')));
  assert.equal(Object.keys(f.Sound.SAMPLES).length, 292);
  for (const [id, entry] of Object.entries(catalog.effects)) {
    assert.equal(f.Sound.SAMPLES[id], entry.duration);
    const bytes = fs.readFileSync(path.join(__dirname, '../..', entry.path));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), entry.sha256, id);
    const [name, detail] = entry.hook.split(':');
    if (name === 'step' || name === 'hoof') continue;
    const value = ['cast', 'spellHit'].includes(name) ? { id: detail } : detail;
    assert.equal(f.Sound.sampleFor(name, value), id);
    f.ctx.currentTime += 8; f.Sound.sfx(name, value);
    assert.ok(f.Sound.status().effects.loading.length <= 2);
    assert.ok(f.Sound.status().effects.queued.length <= 16);
    await f.drainEffects(); f.ctx.currentTime += 8; f.Sound.sfx(name, value);
    const state = f.Sound.status().effects;
    assert.ok(state.cached.length <= 24); assert.ok(state.bytes <= 4 * 1024 * 1024);
    assert.ok(state.voices <= 12); assert.ok(state.synthVoices <= 32);
  }
  assert.equal(f.Sound.sampleFor('door', 'closing'), 's_door_close');
  assert.equal(f.Sound.sampleFor('creature', 'bow'), 's_bow');
  assert.equal(f.Sound.sampleFor('creature', 'swing'), 's_swing');
});

test('context changes stop old environmental samples even with music muted', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects(); f.Sound.setMu(false);
  f.set({ region: 1, town: true });
  f.Sound.sfx('ambient', 'hearth'); await f.completeEffect('s_ambient_hearth');
  f.ctx.currentTime = 8; f.Sound.sfx('ambient', 'hearth');
  const voice = f.sources.at(-1); assert.equal(f.Sound.status().effects.lastSample, 's_ambient_hearth');
  f.set({ region: 1, town: false });
  assert.equal(voice.stopped, true); assert.equal(f.Sound.status().effects.voices, 0);
  f.ctx.currentTime = 16; f.Sound.sfx('ambient', 'hearth'); const next = f.sources.at(-1);
  f.set({ region: 2, venue: 'cards' });
  assert.equal(next.stopped, true); assert.equal(f.Sound.status().effects.voices, 0);
});

test('effects-only victory can reuse the generated musical cue without synthesis or a second download', async () => {
  const f = fixture(); await f.complete(); f.Sound.sfx('win'); f.tick(); await f.complete(f.Sound.MUSIC.m_victory.b);
  f.Sound.setMu(false); const count = f.calls.length, synth = f.effectNodes.length;
  f.Sound.sfx('win');
  assert.equal(f.Sound.status().effects.lastSample, 'm_victory');
  assert.equal(f.effectNodes.length, synth); assert.equal(f.calls.length, count);
});

test('mounted contacts alternate hoof takes on all six surfaces without changing walking samples', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects();
  for (const surface of ['grass', 'earth', 'sand', 'snow', 'stone', 'wood']) {
    const material = surface === 'earth' ? 'soil' : surface;
    const ids = Array.from({length: 3}, () => f.Sound.sampleFor('hoof', surface));
    assert.deepEqual(ids, [1,2,1].map(n => 's_hoof_' + material + '_' + n));
    for (let i = 0; i < 3; i++) {
      f.ctx.currentTime += .05; f.Sound.sfx('hoof', surface); await f.drainEffects();
    }
    assert.ok(f.Sound.status().effects.lastSample.startsWith('s_hoof_' + material + '_'));
    assert.match(f.Sound.sampleFor('step', surface), /^s_step_/);
  }
});

test('nearby creature voices are preloaded, independently muted and never fire from a stale fetch', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects();
  f.Sound.primeVoice('a2', 'deer'); f.Sound.sfx('creature', 'a2');
  await f.drainEffects();
  assert.equal(f.Sound.status().effects.serial, 0);
  for (const [event, detail, id] of [['creature','a2','s_call_a2'],['wound','deer','s_wound_deer'],['fall','deer','s_fall_deer']]) {
    f.Sound.sfx(event, detail); assert.equal(f.Sound.status().effects.lastSample, id);
  }
  f.Sound.setFx(false);
  f.Sound.primeVoice('a7','goat'); f.Sound.sfx('animal','a7');
  assert.equal(f.Sound.status().effects.voices, 0);
  assert.equal(f.Sound.status().effects.loading.length, 0);
  assert.equal(f.Sound.playing(), 'm_tallyport');
});

test('distant wildlife requires quiet wilderness and stops on combat or a context change', async () => {
  const f = fixture(); await f.complete(); await f.drainEffects();
  f.Sound.primeVoice('far_0'); await f.drainEffects();
  const wild = { region:1, town:false };
  f.set(wild); f.Sound.sfx('wildlife','0');
  assert.equal(f.Sound.status().effects.serial, 0);
  f.Sound.setMu(false);
  for (const s of [{region:1,town:true},{dun:1},{...wild,fight:true},{...wild,venue:'dojo'}]) {
    f.set(s); f.Sound.sfx('wildlife','0'); assert.equal(f.Sound.status().effects.serial, 0);
  }
  f.set(wild); f.Sound.sfx('wildlife','0');
  assert.equal(f.Sound.status().effects.lastSample, 's_far_0');
  f.set({...wild,fight:true}); assert.equal(f.Sound.status().effects.voices, 0);
  f.ctx.currentTime += 44; f.set(wild); f.Sound.sfx('wildlife','0');
  assert.equal(f.Sound.status().effects.serial, 1);
  f.ctx.currentTime += 2; f.Sound.sfx('wildlife','0');
  assert.equal(f.Sound.status().effects.serial, 2);
});
