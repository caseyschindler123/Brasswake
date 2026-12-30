'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const Identity = require('../../src/character_identity');
const FieldLook = require('../../src/rendering/field_look');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');
const { MATERIALS } = require('../../src/equipment_rules');
const Techniques = require('../../src/techniques');

// PaintedGear indexes the shipped item names through the browser's ArtData binding.
const src = file => fs.readFileSync(path.join(__dirname, '../../src', file + '.js'), 'utf8');
const Gear = runInNewContext(['artpaintedgear', 'artreviewedarmory', 'painted_gear'].map(src).join('\n') +
  '\nPaintedGear', { ArtData: {} });

const actor = { combo: 1, wpn: -1, shield: -1, hat: -1 };
const pose = (action, row, other = {}) => ({
  row, source: 6, intent: { action, carry: 'drawn', active: true, ...other }
});
const strike = (technique, skill) => pose('attack', 10, { technique, skill });
const resolve = (a, p = strike(), e) => FieldLook.resolve({ ...actor, ...a }, e, p);

test('known clothing height uses the first complete crown, unknown height includes the feet', () => {
  const width = 48, height = 112, pixels = new Uint8ClampedArray(width*height*4);
  const alpha = (x,y) => 4*(y*width+x)+3;
  pixels[alpha(18,1)] = 105;
  for (let x=12;x<=25;x++) pixels[alpha(x,4)] = 105;
  pixels[alpha(24,100)] = 255;
  let lowest = 0;
  const frame = {width,height,data:new Proxy(pixels,{get(p,key) {
    lowest = Math.max(lowest,Math.floor(Number(key)/(4*width)));
    return p[key];
  }})};
  const options = {bounds:[10,1,32,101],h:12};
  assert.deepEqual(Identity.measure(frame,'S',{...options,bodyHeight:100}),
    {x:18.5,y:2.8,h:12,bodyHeight:100,angle:0});
  assert.ok(lowest < 12, 'known height should only read the head');
  assert.equal(Identity.measure(frame,'S',options).bodyHeight,100);
  pixels.fill(0);
  assert.equal(Identity.measure(frame,'S',{...options,bodyHeight:100}),null);
});

test('garment tint visits only eligible rows and keeps both inclusive dye boundaries', () => {
  const width = 48, height = 110, pixels = new Uint8ClampedArray(width*height*4);
  pixels.fill(120);
  const seen = new Set();
  const frame = {width,height,data:new Proxy(pixels,{get(p,key) {
    if (key !== 'length') seen.add(Math.floor(Number(key)/(4*width)));
    return p[key];
  }})};
  const context = {getImageData:()=>frame,putImageData:result=>assert.equal(result,frame)};
  const canvas = {width,height,getContext:()=>context};
  const look = {suit:'plate',armorPalette:{shadow:'#101020',mid:'#224488',light:'#5599dd'}};
  assert.ok(Identity.finish(canvas,look,'S',{x:24,y:0,h:12,bodyHeight:100}));
  const red = row => pixels[4*width*row];
  for (const row of [12,82]) assert.equal(red(row),120);
  for (const row of [13,81]) assert.notEqual(red(row),120);
  assert.ok(!seen.has(12) && !seen.has(82), 'skip pixels outside the metal band');
});

test('the field painter keeps its longer plate finish and shorter chain finish', () => {
  const painter = src('rendering/field_painter');
  const body = painter.slice(painter.indexOf('const CharacterIdentity=(()=>{'),
    painter.indexOf('  return {paths,apply,measure,hairColors'));
  // Enter the fallback dye path without a custom travel material.
  const worker = runInNewContext(body+'return {finish}})(); CharacterIdentity', {
    PaintedCharacterView:{dyePalette:()=>({shadow:'#111122',mid:'#334488',light:'#aabbcc'})},
    travelFabric:()=>false
  });
  for (const [suit,last] of [['plate',124],['chain',81]]) {
    const width=32, height=130, pixels=new Uint8ClampedArray(width*height*4).fill(120);
    const frame={width,height,data:new Proxy(pixels,{get(p,key) {
      if (key !== 'length' && Number(key) >= (last+1)*width*4) assert.fail('read past '+suit);
      return p[key];
    }})};
    const canvas={width,height,getContext:()=>({getImageData:()=>frame,putImageData(){}})};
    assert.ok(worker.finish(canvas,{suit,metal:'steel'},'S',{x:16,y:0,h:12,bodyHeight:100}));
    assert.notEqual(pixels[last*width*4],120);
    assert.equal(pixels[(last+1)*width*4],120);
  }
});

test('field art starts at north, and the scene starts at south', () => {
  const walk = pose('walk', 2, { carry: 'stowed', active: false });
  const run = pose('run', 7);
  for (let source = 0; source < 8; source++) {
    const step = resolve({ wpn: 1 }, { ...walk, source });
    assert.equal(step.d, [4, 5, 6, 7, 0, 1, 2, 3][source]);
    assert.equal(step.mode, 'walk');
    assert.equal(step.drawn, false);
    assert.equal(step.look.item, 'w1');
    const sprint = resolve({ wpn: 1 }, { ...run, source });
    assert.equal(sprint.mode, 'run');
    assert.equal(sprint.drawn, true);
    assert.equal(sprint.d, step.d);
  }
  assert.equal(resolve({}, pose('idle', -1, { carry: 'stowed' })).drawn, false);
  for (const wpn of [1, 2, 25, 27, 29, 31]) {
    const a = { wpn, shield: 21 };
    const guard = resolve(a, pose('guard', -1));
    assert.equal(guard.mode, 'hold');
    assert.equal(guard.drawn, true);
    assert.deepEqual(guard.look, resolve(a).look);
  }
  assert.deepEqual(resolve({ wpn: 1 }, pose('guard', -1, { skill: 'magery' })).look, resolve({ wpn: 1 }).look);
  const bow = resolve({ wpn: 26 }, pose('guard', 13, { skill: 'archery' }));
  assert.equal(bow.mode, 'attack');
  assert.equal(bow.look.action, 'bow');
});

test('ordinary strokes keep the equipped weapon and off hand on all 24 current variants', () => {
  const weapons = {
    descent: [0, 1, 3, 5, 15, 28, 30], cleave: [2, 4, 6], spear: [7, 31],
    channel: [9, 10, 11, 12], wand: [13], stab: [14], thrust: [29],
    bow: [25, 26], crossbow: [27], throw: [16], polecut: [8]
  };
  const aliases = { 28: 'arming', 29: 'rapier', 30: 'falchion', 31: 'halberd' };
  for (const [action, ids] of Object.entries(weapons)) for (const v of ids) {
    const gear = Gear.resolve({ weapon: { slot: 'weapon', v }, shieldIndex: 21 });
    const { look } = resolve({ gear });
    assert.equal(look.item, aliases[v] || 'w' + v);
    assert.equal(look.action, action, look.item);
    assert.equal(look.off, 'shield-kite');
  }
  assert.equal(resolve({ wpn: 8 }, strike('basic.magery')).look.action, 'channel');
  assert.equal(resolve({ wpn: 16 }, strike('basic.fencing')).look.action, 'stab');
  assert.equal(resolve({}).look.action, 'jab');
});

test('all real attacks use a painted clip in all eight directions without changing combat identity', () => {
  const clips=new Set([...src('rendering/field_painter').matchAll(/"id": "([a-z]+\.[a-z-]+)"/g)].map(m=>m[1]));
  assert.equal(clips.size,45);
  const hands={swords:[0,1,2],axes:[3,4],maces:[5,6],fencing:[7,14,15,16,29,31],
    archery:[25,26,27],magery:[8,9,10,11,12,13],theft:[7,14,15,16,29,31]};
  const all=[...Techniques.catalog,Techniques.get('backstab'),...['swords','axes','maces','fencing','archery','magery'].map(Techniques.basic)];
  assert.equal(all.length,90);
  for(const {id,discipline} of all)for(const wpn of hands[discipline])for(let source=0;source<8;source++){
    const spec=resolve({wpn},{...strike(id,discipline),source});
    const before={...spec.look}, look=FieldLook.painted(spec.look);
    assert.ok(clips.has(look.technique),id+' / '+wpn+' / '+look.technique);
    assert.equal(spec.d,(source+4)%8);
    assert.deepEqual(spec.look,before);
    assert.equal(look.item,before.item);
    assert.equal(look.off,before.off);
    if(clips.has(before.technique))assert.equal(look.technique,before.technique);
  }
  assert.equal(FieldLook.painted(resolve({wpn:4},strike('axes.whirlwind')).look).action,'heavySweep');
  assert.equal(FieldLook.painted(resolve({wpn:5},strike('basic.maces')).look).action,'descent');
});

test('actual techniques retain their identity and select the physical variant', () => {
  const main = { swords: 1, fencing: 29, magery: 10, archery: 26, axes: 3, maces: 5 };
  const defs = [...Techniques.catalog, ...Object.keys(main).map(Techniques.basic)];
  for (const { id, discipline } of defs) {
    const wpn = main[discipline==='theft'?'fencing':discipline];
    assert.equal(resolve({ wpn }, strike(id, discipline)).look.technique, id);
  }
  for (const [id, wpn, action] of [
    ['swords.cross-cut', 1, 'sweep'], ['swords.hamstring', 4, 'heavySweep'],
    ['swords.pommel-strike', 2, 'halfThrust'], ['swords.pommel-strike', 6, 'cleave'],
    ['swords.pommel-strike', 5, 'short'], ['swords.iron-guard', 30, 'short'],
    ['fencing.drawn-point', 14, 'backhand'], ['fencing.passata', 29, 'lunge'],
    ['fencing.redouble', 31, 'spear'], ['archery.knee-shot', 27, 'crossbow'],
    ['magery.healing', 13, 'wand'], ['backstab', 14, 'stab']
  ]) {
    const { look } = resolve({ wpn }, strike(id));
    assert.equal(look.action, action, id);
    assert.equal(look.technique, id === 'backstab' ? 'fencing.backstab' : id);
  }
  for (const id of ['fencing.passata', 'swords.missing']) {
    const { look } = resolve({ wpn: 1 }, strike(id));
    assert.equal(look.item, 'w1');
    assert.equal(look.technique, '');
  }
});

test('an occupied casting hand relocates its real equipment without inventing a focus', () => {
  const cast = strike('magery.force-wave', 'magery');
  for (const [shield, off] of [[20, 'shield-wooden'], [21, 'shield-kite'], [22, 'shield-iron']]) {
    const { look, special } = resolve({ wpn: 29, shield }, cast);
    assert.deepEqual([look.item, look.action, look.off], ['none', 'spell', 'none']);
    assert.deepEqual(special, { stowItem: 'rapier', stowOff: off });
  }
  for (const [shield, item, action] of [[23, 'off-orb', 'orb'], [24, 'off-book', 'book']]) {
    const { look, special } = resolve({ wpn: 1, shield }, cast);
    assert.deepEqual([look.item, look.action, look.off], [item, action, 'none']);
    assert.deepEqual(special, { stowItem: 'w1' });
    assert.equal(resolve({ wpn: shield }).look.item, item);
    assert.equal(resolve({ wpn: 10, shield }, cast).look.off, item);
  }
  assert.equal(resolve({}, strike(null, 'magery')).look.action, 'spell');
  assert.deepEqual(resolve({ shield: 21 }, cast).special, { stowOff: 'shield-kite' });
  const brace = resolve({ gear: { weapon: 'w28', shield: 'shield-tower' } },
    pose('guard', 22, { technique: 'brace', skill: 'support' }));
  assert.equal(brace.mode, 'attack');
  assert.deepEqual([brace.look.item, brace.look.action], ['shield-tower', 'block']);
  assert.deepEqual(brace.special, { stowItem: 'arming' });
  assert.equal(resolve({ shield: 21 }).look.action, 'block');
  for (const [name, tool, action] of [['Hoe', 'hoe', 'hoe'], ['Shepherd’s Crook', 'crook', 'offer']]) {
    const weapon = Identity.item({ name, fieldTool: tool });
    const { look, special } = resolve({ gear: { weapon, shield: 'off-book' } });
    assert.equal(look.action, action);
    assert.equal(look.item, weapon.slice(5));
    assert.deepEqual(special, { stowOff: 'off-book' });
  }
});

test('the painted look follows identity, materials, named turns and cloak overrides without touching gear', () => {
  const gear = Object.freeze({ head: 'head-2', hands: 'hands-plated', cloak: 'cloak-silk',
    weapon: 'w31', shield: 'shield-tower' });
  const a = Object.freeze({ ...actor, combo: 10, armorGear: 'gear/armor-knight', gear, hairstyle: 'braid',
    hc: Object.freeze(['#3c1608', '#c4602c']), skinTone: 'dark', cloth: '#8657b3',
    armorMaterial: MATERIALS.starsteel, weaponMaterial: MATERIALS.tempered });
  const identity = Object.freeze(Identity.resolve(a));
  const viaIdentity = FieldLook.fromIdentity(identity, a, strike());
  assert.deepEqual(viaIdentity, FieldLook.resolve(a, null, strike()));
  const { look, special } = viaIdentity;
  assert.deepEqual([look.sex, look.face, look.hair, look.color, look.hat], ['w', 'Dark', 'Braid', 'Auburn', 'steel']);
  assert.deepEqual([look.suit, look.finish, look.material, look.gloves], ['knight', 'Starsteel', 'Steel', 'Plated']);
  assert.equal(special.cloak, 'silk');
  assert.equal(resolve({ cloth: '#8657b3' }).look.dye, 'Plum');
  assert.equal(resolve({ murderer: true }).special.cloak, 'mark');
  const reid = resolve({}, pose('walk', 1), { name: 'Reid Wagner' });
  assert.equal(reid.look.suit, 'courier');
  assert.equal(reid.look.hair, 'Shaggy');
  assert.deepEqual(reid.special, { named: 'reid-wagner', cloak: 'travelling' });
});

test('the fishing clock can request a clean rod cast without replacing equipped gear', () => {
  const a = { ...actor, combo: 6, wpn: 1, shield: 20, weaponMaterial: MATERIALS.iron };
  const id = Identity.resolve(a);
  const cast = FieldLook.fishing(id, { ...a, fishingPose: true }, 7);
  const { look } = cast;
  assert.deepEqual([cast.mode, cast.drawn, cast.d, look.sex], ['attack', true, 3, 'w']);
  assert.deepEqual([look.item, look.off, look.technique, look.action, look.material],
    ['rod', 'none', '', 'fish', 'Original']);
  assert.equal(cast.special, undefined);
  assert.equal(id.right, 'gear/w1');
  assert.equal(id.left, 'gear/shield-wooden');
});

test('specialized render paths, missing intent and invalid bearings cannot become ordinary attacks', () => {
  for (const p of [{}, { ...strike(), source: -1 }, { ...strike(), source: 8 },
    { ...strike(), cinema: true }, { ...strike(), drill: 'drillHit' },
    pose('attack', 19), pose('attack', 20), pose('idle', 23), pose('unknown', 10)]) {
    assert.equal(resolve({}, p), null);
  }
  assert.equal(resolve({ fishingPose: true }), null);
  assert.equal(FieldLook.resolve(null, null, strike()), null);
  assert.equal(FieldLook.fromIdentity(null, actor, strike()), null);
});

test('the same person keeps the shirt dye and hair on every carry and cast', () => {
  const base = { combo: 1, wpn: 28, shield: -1, hat: -1, cloth: '#826d8e' };
  const porter = { castId: 'extra/1/folk/world/porter', r: 1, kind: 'folk', name: 'Porter' };
  const resident = FieldLook.resolve({ ...base, gear: { weapon: 'w1', shield: 'shield-kite' }, cloth: null },
    porter, strike()).look;
  assert.deepEqual([resident.face, resident.hair, resident.color, resident.suit, resident.cloth],
    ['Dark', 'Tied', 'Auburn', 'work', '#826d8e']);
  for (const action of ['idle', 'guard', 'walk', 'run', 'attack']) {
    const result = FieldLook.resolve(base, null, pose(action, action === 'attack' ? 10 : 0));
    assert.equal(result.look.cloth, base.cloth);
  }
  const other = FieldLook.resolve({ ...base, cloth: '#8657b3' }, null, strike()).look;
  assert.equal(other.dye, resident.dye);
  assert.notEqual(other.cloth, resident.cloth);
  assert.equal(FieldLook.fishing(Identity.resolve(base), base, 2).look.cloth, base.cloth);
});

test('the shirt underneath armor does not replace its metal or leather finish', () => {
  const view = (suit, cloth = '#b23a2e', armorMaterial) =>
    FieldLook.resolve({ combo: 1, wpn: 28, shield: -1, hat: -1, armorGear: 'gear/armor-' + suit,
      cloth, armorMaterial }, null, strike()).look;
  for (const suit of ['knight', 'plate', 'gothic', 'sunburst', 'milanese', 'chain', 'leather', 'studded', 'death']) {
    const v = view(suit);
    assert.equal(v.suit, suit);
    assert.equal(v.cloth, undefined);
    assert.equal(v.dye, 'Original');
  }
  for (const [suit, name] of [['chain', 'starsteel'], ['chain', 'gilded'], ['leather', 'waxed'],
      ['studded', 'boiled'], ['robe', 'silk']]) {
    const m = MATERIALS[name], p = m.palette;
    assert.equal(view(suit, suit === 'robe' ? null : '#b23a2e', m).cloth, p.shadow + p.mid + p.light);
  }
  for (const suit of ['work', 'tunic', 'robe', 'hood', 'courier', 'embroidered']) {
    const look = view(suit, '#a92943', MATERIALS.wool);
    assert.equal(look.cloth, '#a92943');
    assert(Object.values(look).every(v => typeof v === 'string' || typeof v === 'boolean'));
  }
  for (const bad of ['wrong', '#1234567', '#ffffff#ffffff', {}, null, [], 0]) {
    assert.equal(view('tunic', bad, { palette: { shadow: 'oops', mid: null } }).cloth, undefined);
  }
});
