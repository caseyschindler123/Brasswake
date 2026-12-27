'use strict';
const {sourcePath} = require('../source.cjs');
// Exact substitutions from the controlled defect study, D01-D05 and H01-H06.
// Each test must pass cleanly, then fail at a specific assertion. A missed
// source anchor, harness exception, timeout, skipped test or different failure
// is a failed control. No historical checkout or edited source tree is needed.
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {readFileSync} = require('node:fs');
const {registerHooks} = require('node:module');
const {pathToFileURL} = require('node:url');
const {resolve} = require('node:path');

const character = 'Destructive confirmations';
const household = 'A full household';
const clear = 'World deletion requires';
const legacy = 'Legacy world reader';
const deletion = 'deletion_rules';
const worlds = 'character_worlds';
const faults = [
  ['D01', deletion, "||String(phrase||'').trim()!==ticket.phrase", '',
    character, 'reject the wrong confirmation phrase'],
  ['D02', deletion, 'live===ticket.target', 'live?.name===ticket.target.name',
    character, 'reject a same-name replacement with a different ID'],
  ['D03', deletion, 'w.slots[ticket.index]=null', 'w.slots[0]=null',
    character, 'delete only the confirmed secondary slot'],
  ['D04', worlds, 'account.world=value.world', 'account.world=0',
    household, 'resume the selected world'],
  ['D05', worlds, 'world[key] = source[key];', 'world[key] = source.main;',
    household, 'resume the supporting character instead of the main character'],
  ['H01', deletion, 'ticket.stage!==2', 'ticket.stage>2',
    clear, 'block first-stage world deletion'],
  ['H02', deletion, 'account.worlds[ticket.worldIndex]=freshWorld()', 'account.worlds[0]=freshWorld()',
    clear, 'protect the other households when deleting world three'],
  ['H03', worlds, 'world.homes = clone(source.homes)', 'world.homes = []',
    household, 'restore the saved house and chest'],
  ['H04', worlds, 'record(source.slots?.[index])', 'index < slots-1 && record(source.slots?.[index])',
    household, 'retain all five characters'],
  ['H05', worlds, 'this.worlds[this.world][key]=value', 'this.worlds[0][key]=value',
    household, 'keep shared writes out of world one'],
  ['H06', worlds, 'else account.worlds[0]=normalizeWorld(value,0)',
    'else account.worlds[0]=normalizeWorld(value.worlds?.[0],0)',
    legacy, 'restore legacy single-world character slots']
];

function child(index, mode) {
  assert.ok(process.permission && !process.permission.has('fs.write') && !process.permission.has('child'));
  const [, name, original, replacement] = faults[index];
  const file = sourcePath(name);
  const target = pathToFileURL(file).href;
  const source = readFileSync(file, 'utf8');
  assert.equal(source.split(original).length, 2, 'source anchor must occur once');
  let loads = 0;
  registerHooks({
    load(url, context, next) {
      if (url !== target) return next(url, context);
      loads++;
      return {format:'commonjs', shortCircuit:true,
        source: mode === 'inject' ? source.replace(original, replacement) : source};
    }
  });
  require('./saves.test.cjs');
  assert.equal(loads, 1, 'target module was not loaded exactly once');
}

function run() {
  const start = Date.now();
  const env = {...process.env, BW_DEEP:'0', NODE_DISABLE_COLORS:'1'};
  for (const key of ['NODE_OPTIONS', 'NODE_TEST_CONTEXT', 'NODE_V8_COVERAGE']) delete env[key];
  for (const [index, [id, , , , title, reason]] of faults.entries()) {
    for (const mode of ['clean', 'inject']) {
      const result = spawnSync(process.execPath, [
        '--permission', '--allow-fs-read=' + resolve(__dirname, '../../src'),
        '--allow-fs-read=' + require.resolve('../source.cjs'),
        '--allow-fs-read=' + __dirname, '--test-reporter=tap', '--test-name-pattern=^' + title,
        __filename, '--child', String(index), mode
      ], {encoding:'utf8', env, windowsHide:true, timeout:15000});
      if (result.error) throw result.error;
      const injected = mode === 'inject';
      const rows = result.stdout.split(/\r?\n/);
      const valid = result.status === (injected ? 1 : 0) &&
        rows.some(row => row.startsWith((injected ? 'not ok' : 'ok') + ' 1 - ' + title)) &&
        rows.includes('# tests 1') && rows.includes('# skipped 0') &&
        (!injected || (rows.some(row => row.trim() === "code: 'ERR_ASSERTION'") &&
          rows.some(row => row.trim() === reason)));
      if (!valid) throw Error([id, mode, reason, result.stdout, result.stderr].join('\n'));
    }
    console.log(id, 'detected:', reason);
  }
  console.log(faults.length, 'paired critical controls passed in', Date.now()-start, 'ms');
}
if (process.argv[2] === '--child') child(Number(process.argv[3]), process.argv[4]);
else run();
