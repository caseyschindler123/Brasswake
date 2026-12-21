'use strict';

// Paired comparisons and two-hour sessions originated in the battle study (6813c874).
const {TARGETS, wilson, gradeDifficulty, gradeBalance, targetGrade} = require('./study-grades.cjs');

function distribution(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  function quantile(p) {
    const rank = (sorted.length - 1) * p;
    const i = Math.floor(rank);
    return sorted[i] + (rank - i) * (sorted[Math.ceil(rank)] - sorted[i]);
  }
  return { mean: values.reduce((a, b) => a + b, 0) / values.length, p50: quantile(.5), p90: quantile(.9) };
}

function checkTrial(t) {
  if (!['win', 'death', 'timeout', 'escape'].includes(t.status)) throw new Error('Unknown battle outcome ' + t.status);
  for (const field of ['activeSeconds', 'sqlSeconds', 'damageTaken', 'heals', 'queries', 'gold', 'xp']) {
    if (!Number.isFinite(t[field]) || t[field] < 0) throw new RangeError('Invalid battle field ' + field);
  }
}

function summarize(trials) {
  if (!trials.length) throw new RangeError('At least one trial is required');
  trials.forEach(checkTrial);
  const n = trials.length;
  const wins = trials.filter(t => t.status === 'win');
  const deaths = trials.filter(t => t.status === 'death').length;
  const timeouts = trials.filter(t => t.status === 'timeout').length;
  const escapes = n - wins.length - deaths - timeouts;
  const deathInterval = wilson(deaths, n);
  const durations = group => distribution(group.map(t => t.activeSeconds + t.sqlSeconds));
  const fields = Object.fromEntries(['activeSeconds', 'sqlSeconds', 'damageTaken', 'heals', 'queries', 'gold', 'xp']
    .map(k => [k, distribution(trials.map(t => t[k]))]));
  const healCountsOnWins = {};
  for (const t of wins) healCountsOnWins[t.heals] = (healCountsOnWins[t.heals] || 0) + 1;
  return {
    n, wins: wins.length, deaths, escapes, timeouts, deathRate: deaths / n, deathInterval,
    // A safety-limit timeout leaves the ultimate result unknown.
    riskInterval: { low: deathInterval.low, high: wilson(deaths + timeouts, n).high },
    ...fields, elapsedSeconds: durations(trials), elapsedOnWins: durations(wins),
    healsOnWins: distribution(wins.map(t => t.heals)), healCountsOnWins,
    goldOnWins: distribution(wins.map(t => t.gold)),
    goldDropRateOnWins: wins.length ? wins.filter(t => t.gold > 0).length / wins.length : null,
  };
}

function gradeAdvantage(baseline, advanced, { minGain } = TARGETS.advantage) {
  const n = baseline.length;
  if (!n || n !== advanced.length) throw new Error('Advantage requires equal nonempty paired trial arrays');
  if (!Number.isFinite(minGain) || minGain < 0 || minGain > 1) throw new RangeError('Invalid advantage target');
  let gained = 0, lost = 0, possibleGain = 0, possibleLoss = 0;
  for (let i = 0; i < n; i++) {
    const a = baseline[i], b = advanced[i];
    if (a.seed !== b.seed) throw new Error('Paired seeds are out of order at index ' + i);
    if (a.status !== 'win' && a.status !== 'timeout' && b.status === 'win') gained++;
    if (b.status !== 'win' && b.status !== 'timeout' && a.status === 'win') lost++;
    if (a.status !== 'win' && (b.status === 'win' || b.status === 'timeout')) possibleGain++;
    if (b.status !== 'win' && (a.status === 'win' || a.status === 'timeout')) possibleLoss++;
  }
  const z = 2.241402727604947;
  const interval = {
    low: wilson(gained, n, z).low - wilson(possibleLoss, n, z).high,
    high: wilson(possibleGain, n, z).high - wilson(lost, n, z).low,
  };
  const change = (advanced.filter(t => t.status === 'win').length - baseline.filter(t => t.status === 'win').length) / n;
  return { n, change, interval, minGain, label: targetGrade(interval, minGain, 1) };
}

// Deterministic spacing across encounter index and session seed without sharing
// adjacent RNG streams between two sessions.
function encounterSeed(seed, index) {
  let n = seed + Math.imul(index + 1, 0x9e3779b9);
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

function pairedHuntNet(baseline, candidate) {
  const n=baseline.length;
  if(!n||n!==candidate.length)throw new Error('Net comparison requires equal nonempty seed blocks');
  const values=baseline.map((session,i)=>{
    const other=candidate[i];
    if(session.seed!==other.seed)throw new Error('Paired hunt seeds are out of order at index '+i);
    return [(session.gold-session.spent)/2,(other.gold-other.spent)/2];
  });
  const total=(rows,column)=>rows.reduce((sum,row)=>sum+row[column],0);
  const control=total(values,0), observed=total(values,1);
  const deltas=[];
  for(let replicate=0;replicate<4096;replicate++){
    let delta=0;
    for(let draw=0;draw<n;draw++){
      const [a,b]=values[encounterSeed(replicate,draw)%n];
      delta+=b-a;
    }
    deltas.push(delta/n);
  }
  deltas.sort((a,b)=>a-b);
  return {n,change:(observed-control)/n,relative:control>0?(observed-control)/control:null,
    interval:{low:deltas[Math.floor(.025*deltas.length)],high:deltas[Math.floor(.975*deltas.length)]}};
}

function runHunt({ run, initialState, seed, seconds = 7200, betweenSeconds = 0 }) {
  if (!Number.isFinite(seconds) || seconds <= 0 || !Number.isFinite(betweenSeconds) || betweenSeconds < 0 ||
      !Number.isSafeInteger(seed)) throw new RangeError('Invalid hunt duration, travel delay or seed');
  const session = { seed, seconds, status: 'survived', elapsedSeconds: 0, kills: 0,
    heals: 0, gold: 0, queries: 0, xp: 0, partialBattle: false };
  let state = structuredClone(initialState);
  for (let index = 0; session.elapsedSeconds < seconds; index++) {
    const remainingSeconds = seconds - session.elapsedSeconds;
    const t = run({ state, seed: encounterSeed(seed, index), index, remainingSeconds });
    checkTrial(t);
    const elapsed = t.activeSeconds + t.sqlSeconds;
    if (!(elapsed > 0)) throw new Error('Battle must advance the session clock');
    // An uncapped runner can finish after the horizon. Its terminal reward,
    // heals and training cannot then be assigned to the measured session.
    // Battle results have microsecond precision. Accumulating many decimal
    // durations can place an exact horizon a few picoseconds to either side.
    const atHorizon = Math.abs(elapsed - remainingSeconds) <= 1e-6;
    if (elapsed > remainingSeconds && !atHorizon) {
      session.elapsedSeconds = seconds;
      session.partialBattle = true;
      break;
    }
    session.elapsedSeconds = atHorizon ? seconds : session.elapsedSeconds + elapsed;
    for (const field of ['heals', 'queries', 'xp', 'gold']) session[field] += t[field];
    if (t.status !== 'win') {
      if (t.status === 'timeout' && session.elapsedSeconds >= seconds) session.partialBattle = true;
      else session.status = t.status;
      break;
    }
    session.kills++;
    const nextStart=session.elapsedSeconds+betweenSeconds;
    session.elapsedSeconds = seconds-nextStart<=1e-6 ? seconds : nextStart;
    if (session.elapsedSeconds < seconds && t.state == null) throw new Error('Winning hunt encounter must return carry state');
    state = t.state;
  }
  return session;
}

function summarizeHunts(hunts, { minSurvival } = TARGETS.hunt) {
  if (!hunts.length || !Number.isFinite(minSurvival) || minSurvival < 0 || minSurvival > 1) throw new RangeError('Invalid hunt sample or survival target');
  const n = hunts.length, seconds = hunts[0].seconds;
  if (!hunts.every(h => h.seconds === seconds)) throw new Error('Hunt survival needs equal observation horizons');
  const count = label => hunts.filter(h => h.status === label).length;
  const survived = count('survived'), timeouts = count('timeout');
  const interval = { low: wilson(survived, n).low, high: wilson(survived + timeouts, n).high };
  return { n, seconds, survived, deaths: count('death'), escapes: count('escape'), timeouts,
    survivalRate: survived / n, interval, minSurvival, label: targetGrade(interval, minSurvival, 1),
    partialBattles: hunts.filter(h => h.partialBattle).length,
    kills: distribution(hunts.map(h => h.kills)), heals: distribution(hunts.map(h => h.heals)),
    elapsedSeconds: distribution(hunts.map(h => h.elapsedSeconds)),
    goldPerScheduledHour: hunts.reduce((s, h) => s + h.gold, 0) * 3600 / (seconds * n) };
}

module.exports = { TARGETS, wilson, summarize, gradeDifficulty, gradeBalance, gradeAdvantage, pairedHuntNet, runHunt, summarizeHunts };
