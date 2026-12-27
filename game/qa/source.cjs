'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../src');

// A nightly run can pair current checks with the published flat source tree.
// Never fall back to a different file for a broken or missing manifest entry.
function loadBundle(dir, env) {
  const manifest = path.join(dir, 'bundle.json');
  if (env.MODE === 'nightly' && /^[a-f0-9]{40}$/.test(env.BW_SOURCE) &&
      env.BW_SOURCE === env.BW_BASE && !fs.existsSync(manifest) &&
      fs.existsSync(path.join(dir, 'practice_boot.js'))) return null;
  return JSON.parse(fs.readFileSync(manifest, 'utf8'));
}

function indexScripts(scripts) {
  const index = new Map();
  for (const file of scripts) {
    assert.match(file, /^(?:[\w-]+\/)*[\w-]+\.js$/);
    const name = path.basename(file, '.js');
    assert(!index.has(name), 'Duplicate script name: ' + name);
    index.set(name, file);
  }
  return index;
}

const bundle = loadBundle(root, process.env);
const index = bundle && indexScripts(bundle.scripts);
function sourcePath(name) {
  assert.match(name, /^[\w-]+$/);
  if (index) assert(index.has(name), 'Unregistered script: ' + name);
  return path.join(root, index ? index.get(name) : name + '.js');
}

module.exports = {bundle, indexScripts, loadBundle, sourcePath};
