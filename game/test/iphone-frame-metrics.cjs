function summarize(intervals) {
  if (!intervals.length || intervals.some(ms => !Number.isFinite(ms) || ms <= 0)) {
    throw Error('Expected positive frame intervals');
  }
  const sorted = intervals.slice().sort((a, b) => a - b);
  const percentile = q => sorted[Math.ceil(q * sorted.length) - 1];
  const elapsedMs = intervals.reduce((sum, ms) => sum + ms, 0);
  const stalls = intervals.filter(ms => ms > 100).length;
  return {
    frames: intervals.length, elapsedMs, median: percentile(0.5), p95: percentile(0.95),
    p99: percentile(0.99), stalls, stallsPerMinute: 60000 * stalls / elapsedMs,
  };
}

const phases = ['cold-arrival', 'idle', 'first-walk', 'warm-walk'];
const metrics = ['frames', 'elapsedMs', 'median', 'p95', 'p99', 'stalls', 'stallsPerMinute'];

function compare(baseline, candidate) {
  if (JSON.stringify(baseline.cells) !== JSON.stringify(candidate.cells)) {
    throw Error('Paired builds followed different routes');
  }
  return Object.fromEntries(phases.map(phase => [phase, Object.fromEntries(metrics.map(metric => {
    const before = baseline.samples[phase]?.[metric];
    const after = candidate.samples[phase]?.[metric];
    if (!Number.isFinite(before) || !Number.isFinite(after)) throw Error(`Incomplete ${phase} sample`);
    return [metric, after - before];
  }))]));
}

function csv(pairs) {
  const quote = value => '"' + String(value).replaceAll('"', '""') + '"';
  const header = ['round', 'destination', 'phase', 'build', 'url', ...metrics];
  const rows = pairs.flatMap(pair => phases.flatMap(phase => [
    ['baseline', pair.baseline.url, pair.baseline.samples[phase]],
    ['candidate', pair.candidate.url, pair.candidate.samples[phase]],
    ['difference', '', pair.differences[phase]],
  ].map(([build, url, sample]) =>
    [pair.round, pair.destination, phase, build, url, ...metrics.map(metric => sample[metric])])));
  return [header, ...rows].map(row => row.map(quote).join(',')).join('\n') + '\n';
}

module.exports = { summarize, compare, csv };
