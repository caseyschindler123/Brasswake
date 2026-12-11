'use strict';

// A disposable replay of earlier Fishing progression. The fixture owns measured route
// inputs. The current checkout owns the catalog, odds, prices and level thresholds.
const assert = require('node:assert/strict');
const Catalog = require('../../src/fishing_catalog');
const Cast = require('../../src/fishing_cast');
const Records = require('../../src/fishing_records');
const Levels = require('../../src/character_levels');
const Rewards = require('../../src/advancement_rewards');
const {price: skiffPrice} = require('../../src/personal_boats');
const {gradedOdds} = require('../../src/battle_rules');
const {command, digest, invest, random, round, runtimeFile} = require('./progression-release-support.cjs');
const route = require('./fishing-progression-route-fixture.json');

const ranks = [20, 45, 70, 95, 100];
const heroLevels = [2, 5, 10, 20];
const seedStart = 107329;
const seedStride = 49367;
const hour = 3600;
const sessionSeconds = 2 * hour;
const setupSeconds = 600;
const openCycleSeconds = 504;
const shoreCycleSeconds = 72;
const saleOpenSeconds = 15;
const saleEachSeconds = 4;
const configured = [
  {name: 'current shore, Fishing 0', start: 0, boat: false},
  {name: 'current shore, Fishing 10', start: 10, boat: false},
  {name: 'current fleet, Fishing 0', start: 0, boat: true},
  {name: 'current fleet, Fishing 10', start: 10, boat: true},
  {name: 'current fleet, Fishing 10, nearby water', start: 10, boat: true, roam: true},
  {name: 'counterfactual fleet, Fishing 40', start: 40, boat: true},
  {name: 'counterfactual fleet, Fishing 40, nearby water', start: 40, boat: true, roam: true}
];
const nearby = {1: [2, 3], 2: [1, 3], 3: [2, 4, 1], 4: [3, 5, 6], 6: [5, 7, 4]};

function schedule(start) {
  const actor = {uid: 'progression-study', inv: [], eq: {}, ...Levels.newProgression('crafter')};
  if (start === 10) {
    assert(command(actor, {type: 'reclaim', skills: {smith: 10}, chargeId: 'creation'}).ok);
    invest(actor, [['fishing']]);
  }
  // Model one optional allocation using the same creation point budget.
  if (start === 40) actor.sk = {fishing: 40, carpentry: 30};
  assert.equal(actor.sk.fishing || 0, start);
  const otherRanks = 70 - start;
  return Levels.table.map(level => {
    if (level.level > 50) return null;
    actor.progression.xp = level.totalXp;
    const limit = Math.min(100, level.individualSkill, level.ordinarySkills - otherRanks);
    actor.sk.fishing = limit;
    assert(Levels.view(actor).ok);
    return limit;
  });
}

function describeSite(region, [quota, profile, depth, approach, shoreAvailability], access) {
  const habitat = Catalog.habitats[profile];
  assert(habitat);
  return {region, quota, profile, depth, approach, shoreAvailability, access,
    open: access === 'boat' && Boolean(habitat.openWater) && depth === 'deep' && habitat.salinity === 'salt'};
}

const shore = Object.fromEntries(Object.entries(route.shore).map(([region, rows]) =>
  [region, rows.map(row => describeSite(Number(region), row, 'shore'))]));
const boats = Object.fromEntries(Object.entries(route.boats).map(([region, row]) =>
  [region, describeSite(Number(region), row, 'boat')]));
const travelTime = (from, to) => route.travelSeconds[from - 1][to - 1];

const candidateCache = new Map();
function candidates(context) {
  // The catalog applies these three daily windows before ordering its weighted pool.
  const hours = context.time * 24;
  const dawn = hours >= 4 && hours < 7;
  const dusk = hours >= 17 && hours < 20;
  const day = hours >= 6 && hours < 18;
  const key = [context.profile, context.depth, context.access, context.skill, dawn, dusk, day].join('/');
  if (candidateCache.has(key)) return candidateCache.get(key);
  const eligible = Catalog.eligible(context);
  const pool = eligible.filter(row => !row.denominator);
  const legend = eligible.find(row => row.denominator);
  let total = 0;
  const weighted = pool.map(row => {
    total += row.band === 2 ? 1 : row.band === 1 ? 3 : 7;
    return {row, cumulative: total};
  });
  const choose = (draw, rare) => legend && rare < 1 / legend.denominator ? legend :
    weighted.find(entry => draw * total < entry.cumulative)?.row;
  for (const draw of [.062, .39, .57, .94]) {
    assert.equal(choose(draw, .99999) ?? null, Catalog.candidate(context, {species: draw, legendary: .99999}));
  }
  const entry = {available: eligible.length > 0, choose};
  candidateCache.set(key, entry);
  return entry;
}

function simulate(policy, allocation, seed, sqlSeconds, {firstSession = null, accuracy = .9} = {}) {
  let now = setupSeconds;
  let day = 1;
  let location = 1;
  let level = 1;
  let rank = allocation[0];
  let xp = 0;
  let purse = 30;
  let spentOnBoats = 0;
  let sqlElapsed = 0;
  let saleElapsed = 0;
  let attempts = 0;
  let landed = 0;
  let held = [];
  let ordinary = 0;
  let consignments = 0;
  let dailyUses;
  const owned = new Set();
  const claimedCollectors = new Set();
  const milestones = {};
  const levelStamps = {};

  function mark() {
    for (const value of ranks) if (rank >= value) milestones[value] ??= {seconds: now, day, attempts};
    for (const value of heroLevels) if (level >= value) levelStamps[value] ??= {seconds: now, day};
  }

  function gain(amount) {
    const before = rank;
    xp = Math.min(Levels.table[49].totalXp, xp + amount);
    while (level < 50 && xp >= Levels.table[level].totalXp) level++;
    rank = allocation[level - 1];
    mark();
    if (rank !== before) now += 12;
  }

  function sell(deadline) {
    if (!held.length || now + saleOpenSeconds > deadline) return;
    now += saleOpenSeconds;
    saleElapsed += saleOpenSeconds;
    let sold = 0;
    for (const item of held) {
      if (now + saleEachSeconds > deadline) break;
      now += saleEachSeconds;
      saleElapsed += saleEachSeconds;
      purse += item.quote;
      sold++;
      if (item.consign) consignments--;
      else ordinary--;
    }
    held = held.slice(sold);
  }

  function quotaFor(site) {
    if (!site.open) return (dailyUses[site.quota] || 0) < 4 ? site.quota : null;
    const regional = Array.from({length: 9}, (_, index) => 'f' + site.region + '-' + index);
    return regional.find(quota => (dailyUses[quota] || 0) < 4);
  }

  function visit(site, deadline, draw) {
    if (!quotaFor(site) || now + site.approach * 2 + 20 > deadline) return;
    const returnBy = deadline - site.approach;
    const saleReserve = () => saleOpenSeconds + saleEachSeconds * (held.length + 1);
    now += site.approach;
    const finish = site.open ? returnBy : Math.min(now + 255, returnBy);
    const cycle = site.open ? openCycleSeconds : shoreCycleSeconds;
    const active = site.open ? 432 : 54;
    const phase = draw() * cycle;
    let generation = -1;
    let portions = 0;
    while (rank < 100 && now + saleReserve() + 8 < finish) {
      const quota = quotaFor(site);
      if (!quota) break;
      const elapsed = (now + phase) % cycle;
      const next = Math.floor((now + phase) / cycle);
      if (generation !== next) {
        generation = next;
        portions = site.open ? 12 + Math.floor(draw() * 19) : Number(draw() < site.shoreAvailability);
      }
      if (!portions || elapsed >= active) {
        const wait = cycle - elapsed + .25;
        if (now + wait + saleReserve() + 8 > finish) break;
        now += wait;
        continue;
      }
      const time = ((now - sqlElapsed - saleElapsed) % 360 + 360) % 360 / 360;
      const context = {profile: site.profile, region: site.region, skill: rank, tackle: 'plain',
        time, access: site.access, depth: site.depth};
      const pool = candidates(context);
      if (!pool.available) break;
      const fish = pool.choose(draw(), draw());
      dailyUses[quota] = (dailyUses[quota] || 0) + 1;
      portions--;
      attempts++;
      now += Cast.WAIT / 1000 + 1.5;
      if (draw() < Catalog.lossChance('plain', rank)) {
        now += 4; // Free hand-tied rig repair.
        continue;
      }
      if (!fish || draw() >= Catalog.biteChance(context)) {
        now += 1.5;
        continue;
      }
      const hook = draw() < .04 ? Cast.SWEEP : Cast.SWEEP * (1 + draw()) / 3;
      now += hook / 1000;
      if (draw() >= Cast.hookChance(rank, fish.difficulty, hook)) {
        now += 1.5;
        continue;
      }
      if (now + sqlSeconds + saleReserve() + 1.5 > finish) break;
      now += sqlSeconds + 1.5;
      sqlElapsed += sqlSeconds;
      const correct = draw() <= accuracy;
      const difficulty = (Math.max(1, fish.sqlCircle) - 1) * 12 + 8;
      const odds = gradedOdds(rank, difficulty, correct ? 'correct' : 'wrong', correct ? 1 : 0).p / 100;
      if (draw() >= odds) continue;

      const mass = Catalog.massMg(fish.id, 'plain', [draw(), draw(), draw()]);
      const collectorDraw = draw();
      draw(); // Preserve the independent lure draw in the historical baseline.
      const collector = fish.use === 'Collector' && collectorDraw < Records.collectorRate &&
        !claimedCollectors.has(site.region);
      const consign = collector || Catalog.alongside(fish.id, mass);
      const canHold = consign ? consignments < 24 : ordinary < 100;
      if (canHold) {
        if (consign) consignments++;
        else ordinary++;
        if (collector) claimedCollectors.add(site.region);
        const quote = Math.max(collector ? 34 * site.region : 0,
          Catalog.firstSaleQuote(fish.id, mass, rank, site.open ? 'pooled' : 'site'));
        held.push({quote, consign});
      }
      landed++;
      gain(Rewards.professionXP('fish', Catalog.rewardTier(site.region, rank)));
    }
    now += site.approach;
    sell(deadline);
  }

  function home() {
    if (policy.start === 40 && level < 2) return 1;
    const tier = Math.min(8, 1 + Math.floor(rank / 12));
    if (tier === 5) return 6;
    return policy.boat && tier >= 7 ? 7 : tier;
  }

  function visitSecondRegion(region, deadline, draw, reserve) {
    const transit = travelTime(location, region);
    if (now + 2 * transit + reserve >= deadline) return;
    now += transit;
    if (region === 1 && owned.has(1)) visit(boats[1], deadline - transit, draw);
    for (const site of shore[region]) if (rank < 100) visit(site, deadline - transit, draw);
    now += transit;
  }

  mark();
  const maxDates = firstSession === null ? 1800 : 1;
  for (day = 1; day <= maxDates && rank < 100; day++) {
    dailyUses = {};
    claimedCollectors.clear();
    const deadline = now + (firstSession === null ? sessionSeconds : firstSession);
    const destination = home();
    now += travelTime(location, destination);
    location = destination;
    if (policy.boat && boats[location] && !owned.has(location) && purse >= skiffPrice) {
      purse -= skiffPrice;
      spentOnBoats += skiffPrice;
      owned.add(location);
      now += 25;
    }
    const draw = random(Math.imul(seed + 1, 19463) ^ Math.imul(day + 1, 104726));
    if (owned.has(location)) visit(boats[location], deadline, draw);
    for (const site of shore[location]) if (rank < 100) visit(site, deadline, draw);
    if (location === 7 && rank >= 84 && now + 500 < deadline) visitSecondRegion(8, deadline, draw, 160);
    if (policy.roam && rank < 100) {
      for (const region of nearby[location] ?? []) visitSecondRegion(region, deadline, draw, 240);
    }
    assert(now <= deadline + 16, 'Scheduled day exceeded its horizon');

  }
  return {milestones, levelStamps, rank, xp, purse, spentOnBoats, landed};
}

function describe(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const at = quantile => sorted.length ? round(sorted[Math.ceil(quantile * sorted.length) - 1]) : null;
  return {reached: sorted.length, p05: at(.05), median: at(.5), p95: at(.95)};
}

function summarize(rows, key, thresholds) {
  return Object.fromEntries(thresholds.map(value => [value, {
    activeHours: describe(rows.map(row => row[key][value]?.seconds / hour)),
    calendarDates: describe(rows.map(row => row[key][value]?.day))
  }]));
}

const sampleCount = Number(process.argv[2] ?? 320);
assert(Number.isInteger(sampleCount) && sampleCount > 0 && sampleCount <= 2000, 'Use 1–2,000 runs.');
const runs = [];
const wallet = [];
for (const policy of configured) {
  const allocation = schedule(policy.start);
  for (const sqlSeconds of policy.start === 10 && policy.boat && !policy.roam ? [10, 20, 30] : [20]) {
    const rows = Array.from({length: sampleCount}, (_, index) =>
      simulate(policy, allocation, seedStart + seedStride * index, sqlSeconds));
    runs.push({name: policy.name, sqlSeconds, ranks: summarize(rows, 'milestones', ranks),
      levels: summarize(rows, 'levelStamps', heroLevels)});
  }
  if (!policy.boat) continue;
  for (const minutes of [20, 30, 110, 120]) {
    const rows = Array.from({length: sampleCount * 2}, (_, index) => simulate(policy, allocation,
      119971 + seedStride * index, 20, {firstSession: minutes * 60}));
    wallet.push({name: policy.name, activityMinutes: minutes, carriedGold: describe(rows.map(row => row.purse)),
      hullExpense: describe(rows.map(row => row.spentOnBoats)), landed: describe(rows.map(row => row.landed))});
  }
}

const gates = Object.fromEntries(ranks.map(rank => {
  const level = Levels.table.find(row => row.individualSkill >= rank);
  return [rank, {individualCeilingLevel: level.level, cumulativeXP: level.totalXp}];
}));
const rules = ['advancement_rewards', 'battle_rules', 'character_levels', 'fishing_cast', 'fishing_catalog', 'fishing_records', 'personal_boats'];
const source = Object.fromEntries(rules.map(name => [name, digest(runtimeFile(name))]));
console.log(JSON.stringify({fixtureRevision: route.revision, source, sampleCount, seedStart, seedStride, setupSeconds,
  sessionSeconds, sqlCorrectRate: .9, hookTimeoutRate: .04, gates, runs, wallet}, null, 2));
