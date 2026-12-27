'use strict';
const {sourcePath} = require('../source.cjs');
const assert = require('node:assert/strict');
const test = require('node:test');
const code = require('node:fs').readFileSync(sourcePath('audio'), 'utf8');

// Exercise the real cut, generated samples and disposal paths. No actual device,
// timers, saves or network. Follow each connection all the way to the limiter.
function fixture() {
  const listeners = {}, sources = [], buses = [], writes = [];
  const document = {hidden: false, addEventListener(k, f) { listeners[k] = f; }};
  const param = () => ({
    value: 1,
    cancelScheduledValues() {},
    setValueAtTime(v) { this.value = v; },
    setTargetAtTime(v) { this.value = v; },
    linearRampToValueAtTime(v) { this.value = v; }
  });
  const node = () => ({
    connect(out) { this.out = out; },
    disconnect() { this.out = null; }
  });
  const limiter = {...node(), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}};
  const ctx = {
    sampleRate: 44100, currentTime: 0, state: 'running', destination: {},
    createDynamicsCompressor: () => limiter,
    createGain() {
      const g = {...node(), gain: param()};
      buses.push(g);
      return g;
    },
    createBuffer(c, n, rate) {
      const data = new Float32Array(n);
      return {getChannelData: () => data, sampleRate: rate, duration: n / rate, numberOfChannels: c};
    },
    createBufferSource() {
      const s = {...node(),
        start(when, offset, seconds) { Object.assign(this, {when, offset, seconds}); },
        stop() { this.stopped = true; }
      };
      sources.push(s);
      return s;
    },
    async suspend() { this.state = 'suspended'; },
    async resume() { this.state = 'running'; }
  };
  const Sound = new Function('document','window','localStorage','navigator','fetch','setInterval',
    code + ';return Sound;')(document, {AudioContext: function(){ return ctx; }},
    {getItem() {}, setItem(_,v) { writes.push(v); }}, {}, undefined, () => 1);
  Sound.init(() => ({entering: true}));
  function frame(scene, ms) { ctx.currentTime = ms / 1000; scene.tick(ms); }
  return {Sound, ctx, buses, sources, writes, limiter, frame,
    hide(value) { document.hidden = value; listeners.visibilitychange(); }};
}

test('Two denied unlocks surface only in Sound settings and a successful gesture clears the warning',async()=>{
  const {Sound,ctx}=fixture();
  ctx.state='suspended';
  const resume=ctx.resume;
  ctx.resume=async()=>{throw Error('blocked');};
  Sound.unlock();
  await Promise.resolve();
  assert.equal(Sound.warning(),'');
  Sound.unlock();
  await Promise.resolve();
  assert.match(Sound.warning(),/unavailable/);
  ctx.resume=resume;
  Sound.unlock();
  await Promise.resolve();
  assert.equal(Sound.state(),'running');
  assert.equal(Sound.warning(),'');
});

test('the hall falls quiet, holds its breath and waits for the displayed strike', () => {
  const {Sound, frame, ctx, buses, limiter, sources, writes} = fixture();
  Sound.unlock();
  const scene = Sound.beginIncident();
  const [room, music, fx] = buses;
  assert.equal(music.out, room);
  assert.equal(fx.out, room);
  assert.equal(room.out, limiter);
  frame(scene, 0);
  frame(scene, 1040);
  assert.equal(room.gain.value, 1);
  const knock = sources.at(-1);
  assert.equal(knock.out.gain.value, .7);
  assert.equal(knock.out.out, limiter);
  frame(scene, 2000);
  assert.equal(room.gain.value, 0);
  assert.ok(knock.stopped && !knock.out);
  frame(scene, 11990);
  frame(scene, 12000);
  frame(scene, 12990);
  assert.equal(Sound.status().incident.cut, true);
  assert.equal(Sound.status().incident.voice, false);
  assert.ok(sources.every(s => s.stopped && !s.out));
  frame(scene, 13000);
  const wave = sources.at(-1);
  assert.equal(wave.offset + wave.seconds, 14);
  // A slow display must not let audio run ahead into the explosion.
  ctx.currentTime += .8;
  scene.tick(13084);
  assert.equal(sources.at(-1).offset + sources.at(-1).seconds, 14);
  frame(scene, 14026);
  const strike = sources.at(-1);
  assert.equal(strike.offset, 14);
  assert.equal(strike.when, ctx.currentTime);
  assert.equal(strike.seconds, 6);
  frame(scene, 20000);
  assert.equal(Sound.status().incident, null);
  assert.equal(room.gain.value, 1);
  assert.equal(writes.length, 0);
  assert.ok(sources.every(s => s.stopped && !s.out));
});

test('the generated effect builds to impact with a silent gap and falling debris', () => {
  const {Sound, frame, sources} = fixture();
  Sound.unlock();
  const scene = Sound.beginIncident();
  frame(scene, 4000);
  const clip = sources.at(-1).buffer, data = clip.getChannelData(0);
  const energy = (a, b) => {
    const range = data.subarray(Math.round(a * clip.sampleRate), Math.round(b * clip.sampleRate));
    return Math.sqrt(range.reduce((sum,v) => sum + v*v, 0) / range.length);
  };
  assert.equal(clip.duration, 20);
  assert.equal(clip.numberOfChannels, 1);
  assert.ok(data.byteLength <= 1.3e6);
  assert.ok(data.every(v => Math.abs(v) < 1));
  assert.equal(energy(0,1), 0);
  assert.ok(energy(1.04,1.13) > .02);
  assert.ok(energy(3,3.5) > .005);
  assert.ok(energy(10,11) > energy(3,4));
  assert.equal(energy(12,13), 0);
  assert.ok(energy(13.5,13.9) > .01);
  assert.ok(energy(14,14.15) > 1.5 * energy(1.04,1.13));
  assert.ok(energy(15,16) > .01);
  assert.ok(energy(18,19.8) > .001);
  assert.equal(energy(19.99,20), 0);
  scene.stop();
});

test('late unlock, hide, mute, skip and overlapping owners never leak a cut or a voice', async () => {
  const {Sound, frame, ctx, buses, sources, writes, hide} = fixture();
  const first = Sound.beginIncident();
  frame(first, 2500);
  assert.equal(Sound.state(), 'none');
  Sound.unlock();
  frame(first, 4200);
  assert.equal(sources.at(-1).offset, 4.2);
  hide(true);
  assert.equal(ctx.state, 'suspended');
  assert.equal(Sound.status().incident.voice, false);
  frame(first, 4260);
  assert.equal(sources.length, 1);
  hide(false);
  await Promise.resolve();
  frame(first, 4400);
  assert.equal(sources.at(-1).offset, 4.4);
  Sound.setFx(false);
  assert.equal(Sound.status().incident.voice, false);
  frame(first, 5000);
  assert.equal(sources.length, 2);
  Sound.setVolume('fx', 0);
  Sound.setFx(true);
  frame(first, 5100);
  assert.equal(sources.length, 2);
  Sound.setVolume('fx', 35);
  Sound.setVolume('mu', 21);
  frame(first, 5200);
  assert.equal(sources.at(-1).out.gain.value, .35);
  const second = Sound.beginIncident();
  frame(second, 3000);
  first.stop();
  frame(first, 14000);
  assert.equal(sources.at(-1).offset, 3);
  assert.equal(buses[0].gain.value, 0);
  assert.equal(sources.filter(s => s.out).length, 1);
  Sound.setVolume('fx', 18);
  assert.equal(sources.at(-1).out.gain.value, .18);
  second.stop();
  second.stop();
  assert.equal(Sound.status().incident, null);
  assert.equal(buses[0].gain.value, 1);
  assert.equal(buses[1].gain.value, .21);
  assert.equal(buses[2].gain.value, .18);
  assert.ok(sources.every(s => s.stopped && !s.out));
  assert.equal(writes.length, 6);
});

test('an unavailable device leaves no background cut or pending samples', () => {
  const {Sound, frame, ctx, sources, buses} = fixture();
  Sound.unlock();
  const scene = Sound.beginIncident();
  ctx.createBufferSource = () => { throw new Error('lost audio device'); };
  frame(scene, 3900);
  assert.equal(Sound.status().incident, null);
  assert.equal(buses[0].gain.value, 1);
  assert.equal(buses.at(-1).out, null);
  assert.equal(sources.length, 0);
  frame(scene, 14000);
  assert.equal(Sound.status().incident, null);
});
