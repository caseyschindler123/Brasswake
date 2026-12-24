const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = name => fs.readFileSync(path.join(__dirname, '../src', name), 'utf8');

test('defeat leaves only a brief ground mark for known living creatures, never the rising burst', () => {
  const scene = source('scene_b.js');
  const start = scene.indexOf('  function corpse(e, loot)');
  const end = scene.indexOf('\n  }',start);
  assert.ok(start >= 0 && end > start);
  const runtime = vm.runInNewContext(source('effects.js') + '\n' + scene.slice(start,end+4) +
    '\n({corpse,slashes})', {
    performance, slashes: [], FX: {defeat(e){e.fallSound=true;}}, map: {w:8,occ:new Map()},
    CreatureLoot:{identity:e=>e.tpl}
  });
  for (const tpl of ['b101','b104','b102','b501','b304','b601','l16','k1','b702','b802','unknown']) {
    const count = runtime.slashes.length, e = {tpl,x:2,y:1}, loot = {gold:4};
    runtime.corpse(e,loot);
    assert.equal(e.kind,'corpse');
    assert.equal(e.fallSound,true);
    assert.equal(e.loot,loot);
    assert.equal(e.decay,300);
    const living = ['b101','b104'].includes(tpl);
    assert.equal(runtime.slashes.length,count+Number(living),tpl);
    if (living) {
      const mark = runtime.slashes.at(-1);
      assert.equal(mark.groundMark,true);
      assert.ok(mark.d > 0 && mark.d <= .35);
      assert.equal(mark.row,undefined);
    }
    runtime.corpse(e,loot);
    assert.equal(runtime.slashes.length,count+Number(living));
  }
});

function harness() {
  const scheduled = [], nodes = [], listeners = {}, storage = {};
  const param = label => ({ value: 0, setValueAtTime(v, t) { scheduled.push([label, v, t]); }, exponentialRampToValueAtTime(v, t) { scheduled.push([label, v, t]); }, setTargetAtTime() {} });
  const node = kind => { const n = { kind, connect() {}, disconnect() { n.disconnected = true; }, start() {}, stop() {}, frequency: param(kind + '.frequency'), gain: param('gain'), Q: param('Q') }; nodes.push(n); return n; };
  const ctx = { currentTime: 0, state: 'running', sampleRate: 48000, destination: {}, createGain: () => node('gain'), createOscillator: () => node('oscillator'), createBufferSource: () => node('noise'), createBiquadFilter: () => node('filter'), createDynamicsCompressor: () => ({ ...node('compressor'), threshold: {}, knee: {}, ratio: {}, attack: {}, release: {} }), createBuffer: () => ({ getChannelData: () => new Float32Array(48000) }) };
  const sandbox = { window: { AudioContext: function () { return ctx; } }, navigator: {}, document: { addEventListener(k, fn) { listeners[k] = fn; } }, localStorage: { getItem: k => storage[k] || null, setItem(k, v) { storage[k] = v; } }, setInterval: () => 1 };
  vm.createContext(sandbox); vm.runInContext(source('effects.js') + '\n' + source('audio.js') + '\nthis.effects = Effects; this.sound = Sound;', sandbox); listeners.pointerdown();
  return { ...sandbox, ctx, scheduled, nodes, storage };
}

test('spell mapping follows the eight named pages and rare variants keep the same identity', () => {
  const { effects } = harness();
  const ids = ['spark', 'frost', 'sun', 'storm', 'fire', 'crystal', 'blizzard', 'rewrite'];
  ids.forEach((id, i) => { assert.equal(effects.spell(i + 1).id, id); assert.equal(effects.spell(i + 1, true).rare, true); });
  assert.equal(effects.spell(99).id, 'rewrite'); assert.equal(effects.spell().id, 'spark');
});

test('magic families schedule distinct sounds and repeated weapon attacks vary', () => {
  const h = harness(), signatures = new Set();
  for (let c = 1; c <= 8; c++) { h.scheduled.length = 0; h.sound.sfx('cast', h.effects.spell(c)); signatures.add(JSON.stringify(h.scheduled.filter(x => x[0].includes('frequency')))); }
  assert.equal(signatures.size, 8);
  h.scheduled.length = 0; h.sound.sfx('swing'); const a = JSON.stringify(h.scheduled); h.scheduled.length = 0; h.sound.sfx('swing'); assert.notEqual(JSON.stringify(h.scheduled), a);
});

test('mute persists, world cues throttle, and finished voices disconnect', () => {
  const h = harness(); h.sound.setFx(false); const before = h.nodes.length; h.sound.sfx('cast'); assert.equal(h.nodes.length, before); assert.equal(JSON.parse(h.storage['brasswake.sound']).fx, 0);
  h.sound.setFx(true); h.sound.sfx('step', 'stone'); const first = h.nodes.length; h.sound.sfx('step', 'stone'); assert.equal(h.nodes.length, first);
  h.ctx.currentTime += .2; h.sound.sfx('step', 'stone'); assert.ok(h.nodes.length > first);
  for (const n of h.nodes.filter(n => n.onended)) { n.onended(); assert.equal(n.disconnected, true); }
  assert.deepEqual(Array.from(h.sound._check()), []);
});

test('creature families cover animals, constructs, ranged and magical enemies', () => {
  const { effects } = harness();
  for (const [name, family] of Object.entries({ 'Gull': 'bird', 'Winter Wolf': 'beast', 'Rat': 'small', 'Giant Spider': 'insect', 'Giant Leech': 'wet', 'Red Dragon': 'dragon', 'Lich': 'spirit', 'Slag Golem': 'stone', 'Brass Crossbow Automaton': 'bow', 'Marauder': 'swing' })) assert.equal(effects.creature(name), family);
});

test('timed fishing stays silent while cast and outcome fallbacks are audible', () => {
  const {sound,nodes,scheduled}=harness();
  const before=nodes.length;
  const automation=scheduled.length;
  for (const cue of ['fishBite','fishHook','fishReel']) sound.sfx(cue);
  assert.equal(nodes.length,before);
  assert.equal(scheduled.length,automation);
  for (const cue of ['fishCast','fishEmpty','fishCatch','swing']) {
    const count=nodes.length;
    sound.sfx(cue);
    assert.ok(nodes.length>count,cue);
  }
});

test('cold footstep fallback is also quiet and follows the same material hierarchy',()=>{
  const h=harness(),levels=[];
  for(const surface of ['grass','sand','snow','earth','wood','stone']){
    h.ctx.currentTime+=1;h.scheduled.length=0;h.sound.sfx('step',surface);
    levels.push(Math.max(...h.scheduled.filter(row=>row[0]==='gain').map(row=>row[1])));
  }
  const expected=[.0012,.00336,.00432,.0048,.00864,.012];
  levels.forEach((level,i)=>assert.ok(Math.abs(level-expected[i])<.00001));
});

test('a valid actor label position stays stable while new positions need extra clearance',()=>{
  const {effects}=harness();
  const prior={row:-1,column:0};
  let room=3;
  const fits=(row,column,gap)=>row===-1 ? room>=gap : row===0;
  assert.equal(effects.labelSlot([0,-1],[0],prior,fits),prior);
  room=1;
  assert.equal(effects.labelSlot([0,-1],[0],prior,fits).row,0);
  assert.equal(effects.labelSlot([0,-1],[0],prior,()=>false),null);
});

test('every animal, monster, dungeon species and boss resolves to a real call independent of display name', () => {
  const { effects } = harness();
  const c = require('../src/quests'), d = require('../src/dungeons');
  const entries = { ...c.MONSTERS, ...c.LAIRMON };
  const calls = new Set();
  for (const tpl of Object.keys(entries)) {
    const actor = { inst: { tpl }, name: 'Elite ' + tpl };
    assert.equal(effects.voiceId(actor), tpl === 'a34' ? 'a8' : tpl);
    calls.add(effects.attackSound(actor));
    assert.ok(effects.reaction(actor), tpl);
  }
  for (const { r } of c.BOSSES) {
    const actor = { kind: 'boss', r };
    assert.equal(effects.voiceId(actor), 'boss' + r);
    calls.add(effects.voiceId(actor));
  }
  assert.equal(calls.size, 120);
  for (const [species, { art, tpl }] of Object.entries(d.species)) {
    const actor = { species, inst: { art, tpl } };
    assert.ok(effects.voiceId(actor) && effects.reaction(actor), species);
    calls.add(effects.voiceId(actor));
  }
  for (const st of Object.keys(c.STOCK)) calls.add(effects.voiceId({ kind: 'stock', st }));
  const samples = JSON.parse(fs.readFileSync(path.join(__dirname, '../../arttools/music/effects.json'))).effects;
  assert.deepEqual([...calls].sort(), Object.keys(samples).filter(k => k.startsWith('s_call_')).map(k => k.slice(7)).sort());
  for (const id of calls) assert.ok(samples['s_call_' + id], id);
  assert.equal(effects.attackSound({ inst: { tpl: 'b303' } }), 'b303');
  assert.equal(effects.attackSound({ species: 'rime-mammoth', inst: { art: 'l12' } }), 'mammoth');
  assert.equal(effects.voiceId({ species: 'hart' }), 'a2');
  assert.notEqual(effects.reaction({ species: 'a2' }), effects.reaction({ species: 'b403' }));
  assert.equal(effects.attackSound({ name: 'Unregistered Archer' }), 'bow');
});

test('distant calls follow region and time and avoid cold-season insects and frogs', () => {
  const { effects } = harness();
  const ids = new Set();
  for (let r = 1; r <= 8; r++) {
    for (const phase of ['dawn', 'day', 'dusk', 'night']) {
      const warm = effects.distantCall(r, { phase, season: 'summer' });
      ids.add(warm);
      assert.equal(Number(warm) % 2, phase === 'night' || phase === 'dusk' ? 1 : 0);
      assert.ok(!['1','5'].includes(effects.distantCall(r, { phase, season: 'winter' })));
    }
  }
  assert.equal(ids.size, 8);
  assert.equal(effects.distantCall(0, {}), null);
});
