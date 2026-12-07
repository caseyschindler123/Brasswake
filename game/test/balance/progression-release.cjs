'use strict';

// Reproducible release-balance traces. Writes only when run as the CLI.
const assert = require('node:assert/strict');
const {existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} = require('node:fs');
const {join, resolve, dirname} = require('node:path');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const {random, distribution, round, digest, runtimeFile, Rewards} = require('./progression-release-support.cjs');
const root = resolve(__dirname, '../../..');
const trackedLevels = [2, 5, 10, 25, 40, 42, 45, 50, 55, 60, 65, 70];

function surveyEconomy({seed = 1729, histories = 5000, rolls = 100000} = {}) {
  const sources = ['combat', 'profession'];
  const families = ['retrain', 'combined', 'mastery', 'level', 'blank'];
  const opportunities = [100, 200, 400];
  return {
    model: 'Independent outcomes conditional on delivered receipts. Real receipt supply and travel come from separate route traces.',
    policyHash: digest(runtimeFile('advancement_rewards')),
    rates: Object.fromEntries(sources.map((source, i) => [source, Array.from({length: 8}, (_, offset) => {
      const circle = offset + 1;
      const draw = random(seed + circle * 709 + i * 197);
      const counts = Object.fromEntries(families.map(family => [family, 0]));
      for (let n = 0; n < rolls; n++) counts[Rewards.roll(source, circle, draw()) || 'blank']++;
      return {circle, rolls, counts, percentages: Object.fromEntries(families.map(family => [family, round(counts[family] / rolls * 100)]))};
    })])),
    dryTail: Object.fromEntries(sources.map((source, i) => {
      const counts = Object.fromEntries(opportunities.map(count => [count, 0]));
      for (let history = 0; history < histories; history++) {
        const draw = random(seed + history * 79 + i * 24517);
        let cap = false;
        for (let receipt = 1; receipt <= opportunities.at(-1); receipt++) {
          cap ||= Rewards.roll(source, 8, draw()) === 'level';
          if (counts[receipt] !== undefined && !cap) counts[receipt]++;
        }
      }
      return [source, opportunities.map(receipts => ({receipts, histories, noLevelTome: counts[receipts],
        percent: round(counts[receipts] / histories * 100)}))];
    })),
    purchasePrices: Object.fromEntries(families.slice(0, -1).map(family => [
      family, [1, 2, 3, 4].map(tier => Rewards.price(family, tier)).filter(Boolean)
    ]))
  };
}

const hours = stamp => stamp ? stamp.seconds / 3600 : null;
const wallHours = stamp => stamp ? stamp.wallSeconds / 3600 : null;
const level = stamp => stamp?.level ?? null;

function combatSummary(runs) {
  return {
    levels: Object.fromEntries(trackedLevels.map(l => [l, distribution(runs.map(run => hours(run.milestones[l])))])),
    regions: Array.from({length: 8}, (_, index) => {
      const pick = run => run.regions[index];
      return {
        region: index + 1, arrived: runs.filter(run => pick(run)).length, won: runs.filter(run => pick(run)?.win).length,
        clocks: Object.fromEntries(['arrival', 'eligible', 'attempt', 'winBeforeXp', 'win', 'departure'].map(stamp => [
          stamp, distribution(runs.map(run => hours(pick(run)?.[stamp])))
        ])),
        levels: Object.fromEntries(['arrival', 'eligible', 'attempt', 'winBeforeXp', 'win'].map(stamp => [
          stamp, distribution(runs.map(run => level(pick(run)?.[stamp])))
        ])),
        attempts: runs.reduce((total, run) => total + (pick(run)?.attempts || 0), 0),
        failedAttempts: runs.reduce((total, run) => total + (pick(run)?.losses || 0), 0),
        preparedRematchWins: runs.filter(run => pick(run)?.preparedRematch?.status === 'win').length
      };
    }),
    signature: Object.fromEntries(['offer', 'learned', 'eligible', 'equipped', 'attempted', 'used'].map(label => [
      label, {hours: distribution(runs.map(run => hours(run.signature[label]))), level: distribution(runs.map(run => level(run.signature[label])))}
    ])),
    to50AfterCouncil: distribution(runs.map(run => run.milestones[50] && run.regions[7]?.win ?
      (run.milestones[50].seconds - run.regions[7].win.seconds) / 3600 : null)),
    deaths: distribution(runs.map(run => run.counters.deaths)),
    totalFightStarts: distribution(runs.map(run => run.counters.starts)),
    finalPurse: distribution(runs.map(run => run.final.purse)),
    paidAdvancements: distribution(runs.map(run => run.purchases.reduce((sum, row) => sum + row.price, 0))),
    receipts: runs.reduce((sum, run) => sum + run.counters.advancementReceipts, 0),
    advancementLoot: runs.reduce((sum, run) => sum + run.counters.advancementLoot, 0)
  };
}

function professionSummary(runs) {
  return {
    levels: Object.fromEntries(trackedLevels.map(l => [l, distribution(runs.map(run => wallHours(run.milestones[l])))])),
    housingHours: distribution(runs.map(run => wallHours(run.dwelling))),
    housingLevel: distribution(runs.map(run => level(run.dwelling))),
    finalLevel: distribution(runs.map(run => run.final.level)),
    finalWallet: distribution(runs.map(run => run.final.householdGold + run.final.purseGold)),
    wildPatches: distribution(runs.map(run => run.log.successfulPatches)),
    cropLots: distribution(runs.map(run => run.log.successfulLots)),
    combatKills: distribution(runs.map(run => run.log.groveOrdinaryKills)),
    professionDeliveryRate: distribution(runs.map(run => {
      const hours = run.clocks.profession / 3600;
      return hours > 0 ? run.log.ordersDelivered / hours : null;
    })),
    deliveriesPerPostQualificationHour: distribution(runs.map(run => run.orderFirstAt && run.final.wallSeconds > run.orderFirstAt.wallSeconds
      ? run.log.ordersDelivered * 3600 / (run.final.wallSeconds - run.orderFirstAt.wallSeconds) : null)),
    creditedWorkHours: distribution(runs.map(run => run.orderFirstAt ? run.orderWorkMs / 3600000 : null)),
    lateCapPurchases: distribution(runs.map(run => run.log.lateCapPurchases.reduce((sum, cap) => sum + cap.price, 0)))
  };
}

function archiveSummary(directory, config) {
  if (!directory || config.mode !== 'combat') return null;
  const earlier = join(directory, 'progression-final-combat-20261207');
  const file = join(earlier, config.style + '-standard-' + config.discipline + '-1729.meta-study.json');
  if (!existsSync(file)) return null;
  const rows = JSON.parse(readFileSync(file, 'utf8'));
  const sourceFile = join(earlier, 'run.cjs');
  const values = trackedLevels.map(level => [
    level, distribution(rows.map(row => typeof row[level] === 'number' ? row[level] : null))
  ]);
  return {
    provenance: 'Earlier model evidence from the plan. Treat this as historical context because its scheduler and combat revision differ.',
    seedStart: 1729, samples: rows.length, sha256: digest(file), adapterSha256: digest(sourceFile),
    levels: Object.fromEntries(values)
  };
}

function compareFiles(pathA, pathB) {
  const read = filename => JSON.parse(readFileSync(filename, 'utf8'));
  const candidate = read(pathA), comparator = read(pathB);
  assert.equal(candidate.mode, 'combat');
  assert.equal(comparator.mode, 'combat');
  assert.equal(candidate.sourceChangedDuringRun, false, 'Candidate source changed during measurement');
  assert.equal(comparator.sourceChangedDuringRun, false, 'Comparator source changed during measurement');
  assert.equal(candidate.source, comparator.source, 'Matched arms require the same revision and source fingerprint');
  for (const field of ['discipline', 'seed', 'samples', 'style', 'policy', 'querySeconds', 'wrongRate', 'bonuses', 'funded', 'endLevel', 'outings', 'endOutings']) {
    assert.equal(candidate.data.policy[field], comparator.data.policy[field], 'Unmatched campaign policy ' + field);
  }
  const pairs = candidate.data.runs.map((run, index) => {
    const control = comparator.data.runs[index];
    assert.equal(run.seed, control.seed);
    return [run, control];
  });
  function delta(pick) {
    return distribution(pairs.map(([a, b]) => {
      const left = pick(a), right = pick(b);
      return Number.isFinite(left) && Number.isFinite(right) ? left - right : null;
    }));
  }
  return {
    candidate: {source: candidate.data.source, fileSha256: digest(pathA)},
    comparator: {source: comparator.data.source, fileSha256: digest(pathB)},
    matchedPolicies: candidate.data.policy,
    levelHoursCandidateMinusComparator: Object.fromEntries(trackedLevels.map(level => [level, delta(run => hours(run.milestones[level]))])),
    councilHoursCandidateMinusComparator: delta(run => hours(run.regions[7]?.win)),
    firstUsefulTechniqueHoursCandidateMinusComparator: delta(run => hours(run.signature.used)),
    differenceInDeaths: delta(run => run.counters.deaths)
  };
}

function options(input) {
  const [mode, ...args] = input;
  assert(['combat', 'profession', 'economy', 'compare'].includes(mode), 'Specify combat, profession, economy or compare');
  const value = {};
  for (const token of args) {
    const parsed = /^--([a-z-]+)=(.+)$/.exec(token);
    assert(parsed && !Object.hasOwn(value, parsed[1]), 'Invalid or duplicate option: ' + token);
    value[parsed[1]] = parsed[2];
  }
  if (mode === 'compare') {
    assert(value.a && value.b, 'Comparison requires both --a and --b');
    return {mode, a: resolve(value.a), b: resolve(value.b), out: value.out};
  }
  const allowed = new Set(['out', 'archive', 'seed', 'samples', 'discipline', 'arm', 'policy', 'style', 'bonuses', 'funding', 'query-seconds', 'wrong-rate', 'outings', 'end-outings', 'end-level', 'route', 'max-hours', 'study', 'orders', 'order-route', 'order-work-scale', 'order-action-minutes', 'order-dispatch', 'granary-plots', 'seed-reserve', 'staff', 'hybrid-path', 'gear-upgrades', 'sell-surplus', 'histories', 'rolls']);
  assert(Object.keys(value).every(key => allowed.has(key)), 'Unknown balance option');
  assert(value.funding === undefined || value.funding === 'household', 'Unknown funding source');
  const config = {
    mode, out: value.out, archive: value.archive, seed: Number(value.seed ?? 1729), samples: Number(value.samples ?? 3),
    discipline: value.discipline ?? 'swords', arm: value.arm ?? 'candidate', policy: value.policy ?? 'coached',
    style: value.style ?? 'optimal', bonuses: value.bonuses ?? 'gear', funded: value.funding === 'household',
    querySeconds: Number(value['query-seconds'] ?? 20), wrongRate: Number(value['wrong-rate'] ?? .10),
    outings: Number(value.outings ?? 140), endOutings: Number(value['end-outings'] ?? 380), endLevel: Number(value['end-level'] ?? 50),
    route: value.route ?? 'financed', maxHours: Number(value['max-hours'] ?? 240),
    study: value.study === 'active', orders: value.orders === 'active', orderRoute: value['order-route'] ?? 'granary',
    orderWorkScale: Number(value['order-work-scale'] ?? 1),
    granaryPlots: Number(value['granary-plots'] ?? 0),
    orderActionMinutes: Number(value['order-action-minutes'] ?? 0), activeDispatch: value['order-dispatch'] === 'active',
    seedReserve: Number(value['seed-reserve'] ?? 0), staff: value.staff === 'active', hybridPath: value['hybrid-path'] ?? 'remote',
    gearUpgrades: value['gear-upgrades'] === 'active', sellSurplus: value['sell-surplus'] !== 'held',
    histories: Number(value.histories ?? 5000), rolls: Number(value.rolls ?? 100000)
  };
  for (const name of ['seed', 'samples', 'outings', 'endOutings', 'histories', 'rolls', 'maxHours']) {
    assert(Number.isSafeInteger(config[name]) && config[name] > 0, 'Invalid ' + name);
  }
  assert(Number.isFinite(config.querySeconds) && config.querySeconds > 0 && config.wrongRate >= 0 && config.wrongRate < 1, 'Invalid SQL timing');
  assert(['swords', 'fencing', 'archery', 'magery'].includes(config.discipline), 'Unknown discipline');
  assert(['candidate', 'previous-fencing', 'previous-camps'].includes(config.arm), 'Unknown comparison arm');
  assert(['coached', 'eligible'].includes(config.policy) && ['optimal', 'casual'].includes(config.style), 'Unknown combat policy');
  assert(['gear', 'none', 'max'].includes(config.bonuses), 'Unknown bonus policy');
  assert(['founder', 'financed', 'hybrid'].includes(config.route), 'Unknown profession path');
  assert(['granary', 'wetland'].includes(config.orderRoute), 'Unknown order path');
  assert(['remote', 'nearby'].includes(config.hybridPath), 'Unknown hybrid route');
  assert(Number.isSafeInteger(config.granaryPlots) && config.granaryPlots >= 0 && config.granaryPlots <= 4, 'Invalid dedicated granary plots');
  assert(Number.isSafeInteger(config.orderActionMinutes) && config.orderActionMinutes >= 0 && config.orderActionMinutes <= 15, 'Invalid counterfactual outcome credit');
  assert(Number.isFinite(config.orderWorkScale) && config.orderWorkScale >= 1 && config.orderWorkScale <= 8, 'Invalid counterfactual work scale');
  assert(Number.isSafeInteger(config.seedReserve) && config.seedReserve >= 0 && config.seedReserve <= 20, 'Invalid household seed facts');
  assert([50, 55, 60, 65, 70].includes(config.endLevel), 'Unknown end level');
  return config;
}

function sourceHash() {
  const folders = [join(root, 'game/src'), __dirname];
  const files = folders.flatMap((folder, index) => readdirSync(folder)
    .filter(name => index === 0 ? name.endsWith('.js') : name === 'engine.cjs' || name.startsWith('progression-release'))
    .sort().map(name => [name, digest(join(folder, name))]));
  return createHash('sha256').update(JSON.stringify(files)).digest('hex');
}

function main(argv) {
  const config = options(argv);
  const {mode, out, archive, ...runConfig} = config;
  let data, summary;
  const source = sourceHash();
  if (mode === 'combat') {
    data = require('./progression-release-combat.cjs').campaigns(runConfig);
    summary = combatSummary(data.runs);
  } else if (mode === 'profession') {
    data = require('./progression-release-professions.cjs').professions(runConfig);
    summary = professionSummary(data.runs);
  } else if (mode === 'economy') data = surveyEconomy(runConfig);
  else data = compareFiles(config.a, config.b);
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  const output = resolve(root, out || 'work/progression-release-evidence/' + mode + '.json');
  mkdirSync(dirname(output), {recursive: true});
  writeFileSync(output, JSON.stringify({mode, revision, source, sourceChangedDuringRun: sourceHash() !== source, data, summary, archive: archiveSummary(archive, config)}, null, 2) + '\n');
  console.log(output);
  if (summary) console.log(JSON.stringify(summary));
  return output;
}

module.exports = {surveyEconomy, combatSummary, professionSummary, compareFiles};
if (require.main === module) main(process.argv.slice(2));
