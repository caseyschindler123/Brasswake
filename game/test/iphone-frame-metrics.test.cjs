const assert = require('node:assert/strict');
const test = require('node:test');
const { summarize, compare, csv } = require('./iphone-frame-metrics.cjs');
const { run } = require('./iphone-frame-paired.cjs');

test('nearest-rank percentiles and strict stall threshold use measured time', () => {
  const intervals = [...Array(98).fill(16), 100, 101].reverse();
  assert.deepEqual(summarize(intervals), {
    frames: 100, elapsedMs: 1769, median: 16, p95: 16, p99: 100,
    stalls: 1, stallsPerMinute: 60000 / 1769,
  });
  assert.equal(intervals[0], 101);
  for (const invalid of [[], [0], [Infinity], [NaN]]) {
    assert.throws(() => summarize(invalid), /positive frame intervals/);
  }
});

test('paired benchmark rejects a hosted URL before starting WebKit', async () => {
  const browser = { launch: () => assert.fail('WebKit launched for a hosted URL') };
  await assert.rejects(run(browser, null, ['http://localhost:8781', 'https://example.test/game']),
    /Pass two loopback URLs/);
});

test('paired differences and CSV preserve phase and build identity', () => {
  const fixture = intervals => ({
    url: 'https://example.test/build,"one"',
    cells: [[1, 1], [2, 1]],
    samples: Object.fromEntries(['cold-arrival', 'idle', 'first-walk', 'warm-walk']
      .map(phase => [phase, summarize(intervals)])),
  });
  const baseline = fixture([16, 17]);
  const candidate = fixture([14, 15]);
  const differences = compare(baseline, candidate);
  assert.equal(differences['first-walk'].p99, -2);
  const lines = csv([{ round: 1, destination: 'Four Fords', baseline, candidate, differences }]).trim().split('\n');
  assert.equal(lines.length, 13);
  assert.match(lines[1], /"cold-arrival","baseline","https:\/\/example.test\/build,""one"""/);
  assert.match(lines.at(-1), /"warm-walk","difference","","0","-4","-2","-2","-2","0","0"$/);
  assert.throws(() => compare(baseline, { ...candidate, cells: [] }), /different routes/);
  delete candidate.samples['warm-walk'];
  assert.throws(() => compare(baseline, candidate), /Incomplete warm-walk/);
});
