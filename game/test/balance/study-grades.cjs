'use strict';

// Version 1 encounter rules from codex/battle-balance-suite (6813c87), game/test/balance/study.cjs.
// Design hypotheses, editable without changing the rules that players encounter.
const TARGETS = Object.freeze({
  routine: Object.freeze({ minDeath: 0, maxDeath: .01 }),
  challenge: Object.freeze({ minDeath: .05, maxDeath: .25 }),
  hunt: Object.freeze({ minSurvival: .95 }),
  advantage: Object.freeze({ minGain: .05 }),
});

function wilson(events, n, z = 1.959963984540054) {
  if (!Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(events) || events < 0 || events > n) {
    throw new RangeError('Expected integer event and trial counts with at least one trial');
  }
  const p = events / n;
  const z2 = z * z;
  const center = p + z2 / (2 * n);
  const half = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  const denominator = 1 + z2 / n;
  return {
    low: events === 0 ? 0 : (center - half) / denominator,
    high: events === n ? 1 : (center + half) / denominator,
  };
}

const danger = rate => rate <= .01 ? 'routine' : rate <= .05 ? 'guarded' :
  rate <= .25 ? 'dangerous' : rate <= .5 ? 'severe' : 'deadly';

function gradeDifficulty(summary) {
  const { low, high } = summary.riskInterval;
  return { label: danger(summary.deathRate), low: danger(low), high: danger(high),
    confidence: danger(low) === danger(high) ? 'resolved' : 'crosses bands' };
}

function targetGrade(interval, low, high) {
  if (![low, high].every(Number.isFinite) || low > high) throw new RangeError('Invalid grade target interval');
  if (interval.high < low) return 'below target';
  if (interval.low > high) return 'above target';
  if (interval.low >= low && interval.high <= high) return 'within target';
  return 'uncertain';
}

function gradeBalance(summary, { minDeath, maxDeath } = TARGETS.routine) {
  if (minDeath < 0 || maxDeath > 1) throw new RangeError('Death targets must be probabilities');
  return { label: targetGrade(summary.riskInterval, minDeath, maxDeath), minDeath, maxDeath };
}

module.exports = { TARGETS, wilson, gradeDifficulty, gradeBalance, targetGrade };
