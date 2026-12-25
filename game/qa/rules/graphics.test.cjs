'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Fish = require('../../src/fishing_catalog');
const horses = require('../../src/horse_catalog');
const { characterAsset } = require('../../character-package.cjs');

const art = process.env.BW_GAME_ASSETS || path.join(__dirname, '../../art');
// The browser's generated character pack and its lookup API share lexical bindings.
const source = ['character_data', 'character_bank'].map(name =>
  fs.readFileSync(path.join(__dirname, '../../src', name + '.js'), 'utf8')).join('\n');
const { bank, keys } = vm.runInNewContext(source + '\n({bank: CharacterBank, keys: Object.keys(CharacterData.routes)})');

test('character and catch art resolves to packaged files with exact spelling', t => {
  const files = new Set();
  for (const folder of ['characters', 'fishing']) {
    for (const file of fs.readdirSync(path.join(art, folder), { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue;
      const relative = path.relative(art, path.join(file.parentPath, file.name)).split(path.sep).join('/');
      files.add('art/' + relative);
    }
  }
  const check = url => {
    assert.ok(files.has(url), 'missing art file ' + url);
    assert.ok(characterAsset(url), 'excluded from build ' + url);
  };
  assert.ok(keys.length > 1000);
  for (const key of keys) check(bank.url(key));
  assert.ok(Fish.species.length >= 75);
  assert.equal(new Set(Fish.species.map(f => f.id)).size, Fish.species.length);
  for (const fish of Fish.species) {
    assert.equal(Fish.get(fish.id).name, fish.name);
    check(Fish.catchImage(fish.id));
  }
  t.diagnostic(keys.length + ' character routes and ' + Fish.species.length + ' species');
});

test('all breeds expose idle, walk, gallop and valid saddle and bridle registration', () => {
  const rows = bank.data('mounts');
  assert.ok(Object.keys(horses).length >= 10);
  for (const key of Object.keys(horses)) {
    for (const gait of ['idle', 'walk', 'gallop']) {
      const matching = rows.filter(row => row.key === key && row.gait === gait);
      assert.ok(matching.length, key + '/' + gait);
      for (const row of matching) {
        assert.equal(row.angles.join(','), 'S,SE,E,NE,N,NW,W,SW');
        assert.equal(row.frames, gait === 'idle' ? 1 : 32);
        assert.ok(row.ms > 0 && row.width > 0 && row.height > 0);
      }
    }
  }
  const registrations = bank.data('folio/mounts/banks.json').reg;
  assert.equal(registrations.length, 5);
  for (const facing of registrations) {
    assert.equal(facing.length, 17);
    for (const frame of facing) {
      assert.equal(frame.length, 4);
      assert.ok(frame.every((value, index) => Number.isFinite(value) && value >= 0 && value < (index % 2 ? 152 : 168)));
    }
  }
});
