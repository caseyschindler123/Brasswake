'use strict';

const assert = require('node:assert/strict');

function quantile(sorted, fraction) {
  if (!sorted.length) return null;
  const position = fraction * (sorted.length - 1);
  const lower = Math.floor(position);
  return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * (position - lower);
}

function distribution(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return {n: sorted.length, p10: quantile(sorted, .1), median: quantile(sorted, .5), p90: quantile(sorted, .9)};
}

function wilson(events, size) {
  assert(Number.isSafeInteger(events) && Number.isSafeInteger(size) && 0 <= events && events <= size);
  if (!size) return null;
  const p = events / size;
  const z = 1.959963984540054;
  const squared = z * z;
  const center = (p + squared / (2 * size)) / (1 + squared / size);
  const span = z * Math.sqrt(p * (1 - p) / size + squared / (4 * size * size)) / (1 + squared / size);
  return [events === 0 ? 0 : Math.max(0, center - span),
    events === size ? 1 : Math.min(1, center + span)];
}

function pairedInterval(pairs) {
  const clusters = new Map();
  for (const {seed, delta} of pairs) {
    assert(Number.isFinite(delta));
    if (!clusters.has(seed)) clusters.set(seed, []);
    clusters.get(seed).push(delta);
  }
  const blocks = [...clusters].sort(([a], [b]) => a - b).map(([, values]) => values);
  if (blocks.length < 2) return null;
  let state = 1729;
  const estimates = [];
  for (let i = 0; i < 2000; i++) {
    const sample = [];
    for (let j = 0; j < blocks.length; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      sample.push(...blocks[Math.floor(state / 2 ** 32 * blocks.length)]);
    }
    estimates.push(distribution(sample).median);
  }
  estimates.sort((a, b) => a - b);
  return [quantile(estimates, .025), quantile(estimates, .975)];
}

function assess(bounds, interval, complete) {
  const {min = -Infinity, max = Infinity} = bounds;
  assert(bounds.min === undefined || Number.isFinite(bounds.min), 'Invalid lower bound');
  assert(bounds.max === undefined || Number.isFinite(bounds.max), 'Invalid upper bound');
  assert(bounds.min !== undefined || bounds.max !== undefined, 'Declare at least one bound');
  assert(min <= max, 'Invalid study bounds');
  if (!complete || interval == null) return 'inconclusive';
  if (interval[0] >= min && interval[1] <= max) return 'within-bounds';
  if (interval[1] < min || interval[0] > max) return 'outside-bounds';
  return 'inconclusive';
}

function compareCases(cases, left, right, metric, bounds, minSeeds = 2) {
  const missing = [];
  const pairs = [];
  for (const testCase of cases) {
    const a = metric(left[testCase.id]);
    const b = metric(right[testCase.id]);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      missing.push(testCase.id);
      continue;
    }
    pairs.push({id: testCase.id, seed: testCase.seed, delta: b - a});
  }
  const interval = pairedInterval(pairs);
  const independentSeeds = new Set(pairs.map(pair => pair.seed)).size;
  assert(Number.isSafeInteger(minSeeds) && minSeeds >= 2, 'Expected a minimum independent sample size');
  return {
    ...distribution(pairs.map(pair => pair.delta)), interval, independentSeeds, missing, pairs,
    assessment: bounds ? assess(bounds, interval, missing.length === 0 && independentSeeds >= minSeeds) : undefined
  };
}

module.exports = {compareCases, distribution, wilson};
