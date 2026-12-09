const test = require('node:test');
const assert = require('node:assert/strict');
const NPC = require('../src/npc_appearance');
const Content = require('../src/quests');

test('Brackwater named cast keeps its complexion away from home', () => {
  const townspeople=['Ilse Fenn','Hob Sedge','Tam Osk','Sister Calloway','Pell Rushing'].map(name=>({kind:'npc',name}));
  const students=['Fen Abbot','Lew Cattail','Tad Mossop'].map((name,i)=>({kind:'student',name,dojoStudentIndex:3+i}));
  const cast=townspeople.concat(students);
  const tones=r=>cast.map(actor=>NPC.describe({...actor,r}).skinTone);
  assert.equal(tones(2).filter(t=>t==='dark').length,7);
  assert.deepEqual(tones(2),tones(8));
  for(const [name,style] of [['Brick Dorran','bald'],['Bo Kettering','short'],['Pip Lowell','short']]){
    assert.equal(NPC.describe({kind:'npc',name}).hairstyle,style);
  }
});

test('named characters retain one look across scenes and across world rebuilds', () => {
  for(const name of ['Tamsin','Hesper Coyle','Odalys Brine']){
    assert.equal(NPC.describe({kind:'npc',name}).skinTone,'light',name);
  }
  assert.equal(NPC.describe({kind:'npc',name:'Pim Underhill'}).hairstyle,'short');
  const odalys = { kind: 'npc', name: 'Odalys Brine', r: 1, x: 28, y: 42 };
  assert.deepEqual(NPC.describe(odalys), NPC.describe({ ...odalys, kind: 'odalys', x: 6, y: 6 }));
  const looks = Content.FOLK.flat().map(([name], i) => NPC.describe({ kind: 'npc', name, r: (i / 3 | 0) + 1 }));
  assert.equal(new Set(looks.map(l => JSON.stringify(l))).size, looks.length);
  assert.ok(looks.some(l => l.combo <= 5));
  assert.ok(looks.some(l => l.combo > 5));
  assert.ok(looks.every(l => l.beard === -1 && l.hair === (l.combo > 5 ? 9 : 5)));
  assert.ok(looks.some(l => l.hat >= 0));
  assert.ok(looks.some(l => l.wkind === 'book'));
});

test('all eight architect services use distinct painted human appearances', () => {
  const names = ['Mara Vane', 'Nessa Ward', 'Hugh Dale', 'Edith Ford', 'Bram Voss', 'Anwen Flint', 'Runa Pine', 'Iona Vale'];
  const looks = names.map((name, i) => {
    const actor = { kind: 'architect', name, r: i + 1 };
    assert.ok(NPC.isHuman(actor), name);
    const look = NPC.describe(actor);
    assert.deepEqual(NPC.describe({ ...actor, x: 233, y: 567 }), look, name);
    return look;
  });
  assert.equal(new Set(looks.map(look => JSON.stringify(look))).size, names.length);
});

test('regional extras are deterministic and repeated job labels vary by placement', () => {
  const extras = Array.from({ length: 40 }, (_, i) => ({ kind: 'folk', r: 8, x: i + 1, y: 2, name: 'Porter' }));
  const looks = extras.map(NPC.describe);
  assert.deepEqual(extras.map(NPC.describe), looks);
  assert.ok(new Set(looks.map(l => JSON.stringify(l))).size >= 30);
  assert.equal(new Set(looks.map(l => l.skinTone)).size, 3);
  assert.ok(looks.every(l => (l.combo > 5 ? ['ponytail','long'] : ['shoulder','gathered']).includes(l.hairstyle)));
  assert.deepEqual([...new Set(looks.map(l => l.hairstyle))].sort(),['gathered','long','ponytail','shoulder']);
  assert.equal(new Set(looks.map(l => l.cloth)).size, 8);
  assert.equal(new Set(looks.map(l => l.hc.join(','))).size, 6);
  assert.equal(new Set(looks.map(l => (l.combo - 1) % 5)).size, 3);
  assert.notDeepEqual(NPC.describe({ kind: 'ferry', r: 1, name: 'Ferryman', route: '1-2', side: 'from' }),
    NPC.describe({ kind: 'ferry', r: 2, name: 'Ferryman', route: '1-2', side: 'to' }));
});

test('all towns retain a mix of palettes with stable island, northern and capital patterns', () => {
  const colours = { blonde: '#ecd08a', grey: '#cfcfcf', white: '#ffffff' };
  const regions = Array.from({ length: 8 }, (_, i) => i + 1);
  const residents = r => Array.from({ length: 384 }, (_, i) => NPC.describe({
    kind: 'folk', r, x: 10 + i % 24, y: 20 + Math.floor(i / 24), name: 'Resident',
  }));
  const counts = Object.fromEntries(regions.map(r => {
    const looks = residents(r);
    return [r, {
      tones: ['light', 'standard', 'dark'].map(tone => looks.filter(l => l.skinTone === tone).length),
      blonde: looks.filter(l => l.hc[1] === colours.blonde).length,
      olderHair: looks.filter(l => [colours.grey, colours.white].includes(l.hc[1])).length,
      clothing: new Set(looks.map(l => l.cloth)).size,
    }];
  }));
  for (const values of Object.values(counts)) {
    assert.ok(values.tones.every(count => count > 0));
    assert.ok(values.olderHair > 35);
    assert.equal(values.clothing, 8);
  }
  assert.ok(counts[2].tones[2] > 230);
  for (const r of [6, 7]) {
    assert.ok(counts[r].tones[0] > 195);
    assert.ok(counts[r].blonde > counts[8].blonde);
  }
  assert.ok(Math.max(...counts[8].tones) - Math.min(...counts[8].tones) < 53);
  for (const name of ['Old Pell Marrow', 'Granny Wick']) {
    const local = NPC.describe({ name, kind: 'folk', r: 2 });
    const visiting = NPC.describe({ name, kind: 'npc', r: 7 });
    assert.deepEqual(local.hc, visiting.hc);
    assert.equal(local.skin, visiting.skin);
    assert.equal(local.skinTone, visiting.skinTone);
    assert.ok([colours.grey, colours.white].includes(local.hc[1]));
  }
});

test('human rendering excludes creature spawns, guards, stock, and creatures examined in town', () => {
  for (const kind of ['mon', 'guard', 'stock', 'keeper', 'dummy', 'landmark', 'corpse']) {
    assert.equal(NPC.describe({ kind, name: 'Tamsin' }), null);
  }
  const humans = Content.BOSSES.filter(b => NPC.describe({ ...b, kind: 'boss' }));
  assert.deepEqual(humans.map(b => b.r), [1, 8]);
});

test('movement and interaction can resolve every world direction and keep a stationary direction', () => {
  assert.deepEqual([[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]]
    .map(([x, y]) => NPC.direction(x * .3, y * 2)), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.equal(NPC.direction(0, 0, 5), 5);
});

test('skin and clothing adjust only their painted areas and preserve alpha and boots', () => {
  const width = 80, pixels = new Uint8ClampedArray(width * 80 * 4);
  const put = (x, y, rgba) => pixels.set(rgba, (y * width + x) * 4);
  const get = (x, y) => Array.from(pixels.slice((y * width + x) * 4, (y * width + x) * 4 + 4));
  const skin = [225, 169, 133, 255], cloth = [223, 201, 178, 160], boot = [213, 158, 120, 255];
  put(41, 17, skin);
  put(27, 42, skin);
  put(41, 31, cloth);
  put(40, 68, boot);
  put(42, 19, [255, 80, 1, 0]);
  NPC.tintBody(pixels, width, [12, 40, 9], 1, [74, 106, 149], 4);
  assert.deepEqual(get(41, 17), [110, 69, 47, 255]);
  assert.deepEqual(get(27, 42), [110, 69, 47, 255]);
  assert.ok(get(41, 31)[2] > get(41, 31)[0]);
  assert.equal(get(41, 31)[3], 160);
  assert.deepEqual(get(40, 68), boot);
  assert.deepEqual(get(42, 19), [255, 80, 1, 0]);
});

test('the eight standing Circle masters use the existing fitted robe outfit', () => {
  assert.deepEqual(Content.FOLK.map((cast,i)=>NPC.describe({kind:'npc',name:cast[0][0],r:i+1}).combo),
    [7,7,7,2,2,2,7,2]);
  assert.equal(Content.FOLK[6][2][0],'Watch runner');
  assert.equal(NPC.describe({kind:'master',name:'Hesper Coyle',r:1}).combo,6);
});
