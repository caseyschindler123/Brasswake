'use strict';
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {bundle, indexScripts, loadBundle, sourcePath} = require('../source.cjs');
const root = path.resolve(__dirname, '../../src');

// The worker ships separately. These study inputs and retired expedition
// definitions stay out of the playable bundle.
const separate = new Set(['service-worker.js', 'artheads.js', 'arthuman.js', 'artpaintedheads.js',
  'human_locomotion.js', 'human_motion_data.js', 'pilgrimage_expeditions_depths.js']);

function verify({scripts, styles}, files) {
  const names = Array.from(indexScripts(scripts).keys());
  assert.equal(names.at(0), 'practice_boot');
  assert.equal(names.at(-1), 'game');
  assert(names.includes('scene_a') && names.indexOf('scene_a') < names.indexOf('scene_b'));
  assert.equal(styles[0], 'style.css');
  for (const css of styles) assert.match(css, /^(?:[\w-]+\/)*[\w-]+\.css$/);
  assert.deepEqual([...scripts, ...styles].sort(), files.slice().sort());
}

test('all runtime sources are registered once with exact case and the game boots last', () => {
  const files = fs.readdirSync(root, {recursive:true, withFileTypes:true})
    .filter(entry => entry.isFile() && /\.(?:css|js)$/.test(entry.name))
    .map(entry => path.relative(root, path.join(entry.parentPath, entry.name)).split(path.sep).join('/'))
    .filter(file => !separate.has(file));
  if (bundle) return verify(bundle, files);
  // Pre-move nightlies read their ordering from the published build script.
  const code = fs.readFileSync(path.resolve(root, '../build.js'), 'utf8');
  const ordered = name => JSON.parse(code.match(new RegExp('const ' + name + ' = (\\[[^\\]]+\\])\\.map\\(r\\)'))[1].replaceAll("'", '"'));
  const scripts = [...ordered('runtime'), ...ordered('creatureArt'), ...ordered('js')];
  const styles = Array.from(code.matchAll(/r\('(\w+\.css)'\)/g), match => match[1]);
  verify({scripts, styles}, files);
});

test('a dropped, mis-cased or ambiguous module cannot pass registration', () => {
  const scripts = ['core/practice_boot.js','scene_a.js','scene_b.js','game.js'];
  const styles = ['style.css'];
  const files = [...scripts, ...styles];
  verify({scripts, styles}, files);
  assert.throws(() => verify({scripts, styles}, [...files,'world/new.js']), assert.AssertionError);
  assert.throws(() => verify({scripts, styles}, files.map(f => f.replace('core/', 'Core/'))), assert.AssertionError);
  assert.throws(() => indexScripts(['world/new.js','player/new.js']), /Duplicate script/);
  assert.throws(() => sourcePath('../game'), assert.AssertionError);
});

test('a missing manifest is only valid for a pinned flat nightly tree', t => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'bw-source-'));
  t.after(() => fs.rmSync(dir, {recursive:true, force:true}));
  const env = {MODE:'nightly', BW_BASE:'a'.repeat(40), BW_SOURCE:'a'.repeat(40)};
  assert.throws(() => loadBundle(dir, env), {code:'ENOENT'});
  fs.writeFileSync(path.join(dir, 'practice_boot.js'), '');
  assert.equal(loadBundle(dir, env), null);
  assert.throws(() => loadBundle(dir, {...env, MODE:'release'}), {code:'ENOENT'});
  assert.throws(() => loadBundle(dir, {...env, BW_SOURCE:'b'.repeat(40)}), {code:'ENOENT'});
  fs.writeFileSync(path.join(dir, 'bundle.json'), '{');
  assert.throws(() => loadBundle(dir, env), SyntaxError);
});
