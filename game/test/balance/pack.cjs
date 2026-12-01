'use strict';

// Run from the repository root. Output is ignored under work/extra-pulls by default.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const { scenarios, profiles, reactionSeconds, querySeconds, runPull } = require('./pack-scenarios.cjs');

const root = path.resolve(__dirname, '../../..');
const round = value => Number(value.toFixed(2));
function median(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return round((sorted[middle] + sorted[Math.floor((sorted.length - 1) / 2)]) / 2);
}
const pairArms = [
  { profile: 'prepared', response: 'fight', tactics: 'stand' },
  { profile: 'injured', response: 'fight', tactics: 'stand' },
  { profile: 'injured', response: 'retreat', tactics: 'stand' },
];

function sha(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function fingerprintRuntime() {
  const dir = path.resolve(root, 'game/src');
  return sha(fs.readdirSync(dir).filter(file => file.endsWith('.js')).sort()
    .map(file => file + ':' + sha(fs.readFileSync(path.join(dir, file)))).join('\n'));
}

function outcome(fight, route) {
  const { status, reason, startingHp, startingMana, activeSeconds, sqlSeconds, damageTaken, heals, hpRestored,
    queries, wrong, actionCounts, overlapSeconds, incoming, falls, retreatAt, exit, finalPosition, state } = fight;
  assert(status !== 'death' || state.hp === 0);
  assert.equal(Object.values(incoming).reduce((total, foe) => total + foe.damage, 0), damageTaken);
  return { status, reason, startingHp, startingMana, endingHp: state.hp, endingMana: round(state.mana), activeSeconds, sqlSeconds,
    elapsedSeconds: round(activeSeconds + sqlSeconds), damageTaken, heals, hpRestored, queries, wrong,
    recoverQueries: actionCounts.recover || 0, overlapSeconds, incoming,
    primaryKilled: falls.some(fall => fall.id === route.primary.id), addKilled: falls.some(fall => fall.id === route.add.id),
    falls, retreatAt, exit, finalPosition };
}

function runPair(save, route, arms, seed) {
  const results = arms.map(arm => runPull(save, route, { ...arm, seed }));
  const { discipline, stage, seed: saveSeed } = save;
  return { route: route.key, r: route.r, discipline, stage, saveSeed, seed, arms,
    left: outcome(results[0], route), right: outcome(results[1], route) };
}

function pairsFor(save, route, seed) {
  const keeper = route.primary.storyKeeper;
  const arms = [...pairArms];
  if (keeper) arms.push({ profile: 'injured', response: 'late-retreat', tactics: 'stand' });
  if (route.r === 2 && ['archery', 'magery'].includes(save.discipline)) {
    arms.push({ profile: 'injured', response: 'fight', tactics: 'kite' });
  }
  const pairs = arms.map(arm => ({ comparison: 'extra-attacker', ...runPair(save, route,
    [{ ...arm, extra: false }, { ...arm, extra: true }], seed) }));
  if (keeper && save.discipline === 'magery') {
    const arm = { profile: 'prepared', response: 'fight', tactics: 'stand', extra: true };
    pairs.push({ comparison: 'mage-mana', ...runPair(save, route,
      [{ ...arm, manaFraction: 1 }, { ...arm, manaFraction: .5 }], seed) });
  }
  return pairs;
}

function measures(rows) {
  const n = rows.length;
  const count = predicate => rows.filter(predicate).length;
  const mean = fn => round(rows.reduce((total, row) => total + fn(row), 0) / n);
  const wins = rows.filter(row => row.status === 'win');
  return { n, wins: count(row => row.status === 'win'), deaths: count(row => row.status === 'death'),
    escapes: count(row => row.status === 'escape'), timeouts: count(row => row.status === 'timeout'),
    escalated: count(row => Object.values(row.incoming)[1]?.chasedAt != null),
    overlap: count(row => row.overlapSeconds > 0),
    bothAttackInOverlap: count(row => Object.values(row.incoming).every(e => e.overlapAttacks > 0)),
    addAttackedInOverlap: count(row => Object.values(row.incoming)[1]?.overlapAttacks > 0),
    bothKilled: count(row => row.primaryKilled && row.addKilled),
    mainKilled: count(row => row.primaryKilled),
    retreatStarted: count(row => row.retreatAt !== null),
    deathAfterRetreat: count(row => row.status === 'death' && row.retreatAt !== null),
    escapedAtDoor: count(row => row.exit !== null),
    meanDamage: mean(row => row.damageTaken), meanHeals: mean(row => row.heals),
    meanOverlapSeconds: mean(row => row.overlapSeconds),
    meanOverlapAttacks: mean(row => Object.values(row.incoming).reduce((n, foe) => n + foe.overlapAttacks, 0)),
    meanActiveSeconds: mean(row => row.activeSeconds), meanQueries: mean(row => row.queries),
    meanRecoverQueries: mean(row => row.recoverQueries), medianElapsed: median(rows.map(row => row.elapsedSeconds)),
    medianWinElapsed: median(wins.map(row => row.elapsedSeconds)) };
}

function summarize(rows, byBuildStage) {
  const groups = new Map();
  for (const row of rows) {
    const { profile, response, tactics } = row.arms[0];
    const labels = { route: row.route, comparison: row.comparison, profile, response, tactics,
      ...(byBuildStage ? { discipline: row.discipline, stage: row.stage } : {}) };
    const key = JSON.stringify(labels);
    if (!groups.has(key)) groups.set(key, { labels, rows: [] });
    groups.get(key).rows.push(row);
  }
  return [...groups.values()].map(group => {
    const { labels, rows } = group;
    const left = measures(rows.map(row => row.left));
    const right = measures(rows.map(row => row.right));
    const statusDiscordance = rows.reduce((counts, row) => {
      if (row.left.status !== row.right.status) {
        const key = row.left.status + ' -> ' + row.right.status;
        counts[key] = (counts[key] || 0) + 1;
      }
      return counts;
    }, {});
    return { ...labels, left, right, paired: {
      statusDiscordance,
      meanDamageDelta: round(rows.reduce((total, row) => total + row.right.damageTaken - row.left.damageTaken, 0) / rows.length),
      meanActiveSecondsDelta: round(rows.reduce((total, row) => total + row.right.activeSeconds - row.left.activeSeconds, 0) / rows.length),
    } };
  });
}

function routesReceipt() {
  const foe = e => ({ id: e.id, species: e.species, name: e.name, home: e.home, start: [e.x, e.y] });
  return scenarios.map(({ key, r, f, dungeon, location, player, primary, add, retreatPath, exit }) => ({
    key, r, f, dungeon, location, player, primary: foe(primary), add: foe(add), retreatPath, exit,
  }));
}

function main() {
  const { values } = parseArgs({ options: {
    saves: { type: 'string', default: 'work/two-region-campaign/clocked-saves.jsonl' },
    out: { type: 'string', default: 'work/extra-pulls' },
    seed: { type: 'string', default: '641201' },
    repeats: { type: 'string', default: '1' },
  } });
  const seed = Number(values.seed), repeats = Number(values.repeats);
  assert(Number.isSafeInteger(seed) && seed >= 0 && seed <= 0xffffffff);
  assert(Number.isSafeInteger(repeats) && repeats > 0);
  const startMs = performance.now();
  const runtimeSha256 = fingerprintRuntime();
  const savePath = path.resolve(root, values.saves), output = path.resolve(root, values.out);
  const input = fs.readFileSync(savePath);
  const saves = input.toString('utf8').trim().split(/\r?\n/).map(JSON.parse);
  const rows = [];
  for (const save of saves) {
    for (let repeat = 0; repeat < repeats; repeat++) {
      // All routes, builds, stages and policies share the same combat seed sequence.
      const battleSeed = (seed + Math.imul(save.seed, 127) + repeat) >>> 0;
      for (const route of scenarios.filter(route => route.r === save.r)) rows.push(...pairsFor(save, route, battleSeed));
    }
  }
  const examples = scenarios.flatMap(route => rows.filter(row => row.route === route.key
    && row.arms[0].response === 'late-retreat' && row.right.status === 'death'
    && row.right.retreatAt !== null).slice(0, 1)).map(row => {
    const route = scenarios.find(route => route.key === row.route);
    const save = saves.find(save => save.r === row.r && save.discipline === row.discipline
      && save.stage === row.stage && save.seed === row.saveSeed);
    const trace = runPull(save, route, { ...row.arms[1], seed: row.seed, trace: true });
    return { route: row.route, discipline: row.discipline, stage: row.stage, seed: row.seed,
      saveSeed: row.saveSeed, receipt: row.right, events: trace.events };
  });
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  const meta = { revision, runtimeSha256, sourceChangedDuringRun: runtimeSha256 !== fingerprintRuntime(),
    saves: path.relative(root, savePath), savesSha256: sha(input),
    seed, repeats, profiles, reactionSeconds: { retreat: reactionSeconds.retreat, lateRetreat: reactionSeconds['late-retreat'] },
    querySeconds, saveRows: saves.length, pairs: rows.length, runs: rows.length * 2, routes: routesReceipt() };
  const report = { meta, pooled: summarize(rows, false), byBuildStage: summarize(rows, true), examples };
  fs.mkdirSync(output, { recursive: true });
  fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify(report, null, 2) + '\n');
  fs.writeFileSync(path.join(output, 'pairs.jsonl'), rows.map(row => JSON.stringify(row)).join('\n') + '\n');
  console.log(`${meta.runs} native trials in ${round((performance.now() - startMs) / 1000)} seconds for ${meta.saveRows} saves. ${output}`);
}

if (require.main === module) main();
