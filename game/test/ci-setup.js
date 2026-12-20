'use strict';

const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const path = require('node:path');

// The save reader, progression comparator and extraction proof execute these
// historical modules directly. Resolve all required blobs before core starts.
function historicalInputs(groups) {
  const selected = group => groups.includes('all') || groups.includes(group);
  const files = new Map();
  function add(revision, directory, modules) {
    const list = files.get(revision) || new Set();
    for (const name of modules.split(' ')) list.add('game/' + directory + '/' + name + '.js');
    files.set(revision, list);
  }
  const v9 = '1403f1828d5f14ad82438d8054791effbcf6ba45';
  if (selected('world') || selected('quick-saves')) {
    const common = 'game geography world_progress cartography progression prologue character_worlds dungeon_progress interiors';
    const modern = common + ' tallyport_plan taming_catalog farm estates adventurers equipment_rules horse_catalog mounts character_profiles techniques';
    add(v9, 'src', modern + ' regional_walks regional_save');
    add('c09035be9f4c3a13f8d723c7f01ea135224f447b', 'src', modern);
    add('3e4601a75be8f2a2fd460410e23c62cf54276bb8', 'src', common);
    add('e6075e4d3a6c61bf7931a3fe5c6865ceb4e7c328', 'src', common);
  }
  if (selected('actors')) add(v9, 'src', 'equipment_rules wilderness_camps');
  if (selected('protocol')) {
    add('f7988d84ba8269015db0716b3b0b1e65e29e6578', 'test/browser', 'dungeons first-day');
    add('c057ec8156156c90ca3dcfb4042ebbc96b26a3c5', 'test/browser', 'dungeons dungeon-helper first-day-helper first-day journeys');
  }
  return files;
}

function git(args, input) {
  const result = spawnSync('git', args, {
    cwd:path.resolve(__dirname, '../..'), input, timeout:60000, maxBuffer:32 * 1024 * 1024,
    env:{ ...process.env, LC_ALL:'C', GIT_NO_LAZY_FETCH:'1', GIT_TERMINAL_PROMPT:'0' },
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(result.stderr.toString().trim() || 'Git history operation interrupted.');
  return result.stdout;
}

// Retry only a download with an explicit transient transport diagnosis. A
// missing object, rejected credential or corrupt local identity must stop here.
function fetchHistory(ids, command = git, warn = console.warn) {
  const input = ids.join('\n') + '\n';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return command(['-c', 'fetch.negotiationAlgorithm=noop', 'fetch', '--no-tags', '--no-write-fetch-head',
        '--no-auto-maintenance', '--recurse-submodules=no', '--stdin', 'origin'], input);
    } catch (error) {
      const transient = /^fatal: unable to access '[^'\n]+': (?:SSL connection timeout|Failed to connect to [^\n]+: Connection timed out|Could not resolve host: [\w.-]+|The requested URL returned error: (?:502|503|504))$/;
      if (attempt !== 1 || !transient.test(error.message)) throw error;
      warn('::warning::Transient history transport failure. Retrying the same pinned objects once.');
    }
  }
}

function prepareHistory(groups, command = git) {
  const objects = new Set();
  for (const [revision, files] of historicalInputs(groups)) {
    const tree = command(['ls-tree', '-r', revision, '--', ...files]).toString().trim();
    const remaining = new Set(files);
    for (const line of tree.split('\n')) {
      const match = /^100644 blob ([a-f0-9]{40})\t(.+)$/.exec(line);
      assert(match && remaining.delete(match[2]), 'Unexpected history entry for ' + revision);
      objects.add(match[1]);
    }
    assert(!remaining.size, 'Missing files at ' + revision + ' ' + [...remaining].join(', '));
  }
  if (!objects.size) return;
  const input = [...objects].join('\n') + '\n';
  const absent = command(['cat-file', '--batch-check'], input).toString().trim().split('\n')
    .filter(line => line.endsWith(' missing')).map(line => line.split(' ')[0]);
  assert(absent.every(id => objects.has(id)), 'Unexpected history object.');
  if (absent.length) fetchHistory(absent, command);
  const bytes = command(['cat-file', '--batch'], input);
  let offset = 0;
  for (const id of objects) {
    const lineEnd = bytes.indexOf(10, offset);
    const header = bytes.toString('ascii', offset, lineEnd).split(' ');
    assert(lineEnd > offset && header[0] === id && header[1] === 'blob' && /^\d+$/.test(header[2]),
      'Required historical blob unavailable ' + id);
    offset = lineEnd + 1;
    const end = offset + Number(header[2]);
    const actual = createHash('sha1').update('blob ' + header[2] + '\0').update(bytes.subarray(offset, end)).digest('hex');
    assert(actual === id && bytes[end] === 10, 'Historical blob identity mismatch ' + id);
    offset = end + 1;
  }
  assert.equal(offset, bytes.length, 'Unexpected historical data.');
  console.log('Verified %d historical objects (%d fetched) before core.', objects.size, absent.length);
}

module.exports = { historicalInputs, prepareHistory, fetchHistory };
