'use strict';
// Paired policy simulation. Travel seconds are scenario inputs; browser traces must validate them.
const Catalog = require('../../src/fishing_catalog');
const Ecology = require('../../src/outdoor_ecology');
const Rewards = require('../../src/advancement_rewards');
const Records = require('../../src/fishing_records');
const Cast = require('../../src/fishing_cast');
const {gradedOdds} = require('../../src/battle_rules');

const pond = [1,'meadow-pond','l'];
const harbor = [1,'salt-harbor','p'];
const cove = [1,'salt-cove','c'];
const voyage = [1,'shelf-break','o'];
const nearLake = [4,'lake-cove','f'];
const farLake = [4,'lake-basin','f'];
const drop = [6,'lake-cold-drop','q'];
const north = [7,'north-lake','w'];
const shelf = [7,'cold-shelf','d'];
const rich = [8,'river-pool','a'];
const journeys = [
  {name:'starter-zero-gold', sites:[harbor,pond,cove], walk:45, rig:'plain', gold:0},
  {name:'starter-30-gold', sites:[harbor,pond,cove], walk:45, rig:'float-basic', gold:30},
  {name:'first-voyage', sites:[cove,voyage,harbor], walk:90, rig:'feather-basic', gold:30},
  {name:'stationary-exhaustion', sites:[harbor], walk:0, rig:'plain', gold:0},
  {name:'lake-route', sites:[nearLake,farLake,drop,north], walk:100, rig:'jig-standard', gold:30},
  {name:'effect-assisted-lake', sites:[nearLake,farLake,drop,north], walk:84, rig:'jig-standard', gold:30},
  {name:'multiport', sites:[harbor,cove,voyage,nearLake,farLake,drop,north,shelf,rich], walk:200, rig:'plain', gold:0},
  {name:'collector-target', sites:[shelf,rich,north,drop], walk:75, rig:'plain', gold:0, collectors:true},
  {name:'richest-repeatable', sites:[shelf,rich,north,drop,farLake,nearLake,voyage,cove,harbor], walk:60, neighborhoods:4, rig:'plain', gold:0, collectors:true},
  {name:'late-safe-shore', sites:[harbor,cove,pond,nearLake,north], walk:80, rig:'plain', gold:0},
  {name:'late-offshore', sites:[voyage,shelf,[1,'warm-current','o'],[1,'canyon','o']], walk:110, outbound:90, rig:'baitfish-advanced', gold:300},
  {name:'late-rare-rig', sites:[shelf,drop,north,farLake,nearLake,rich], walk:85, rig:'island-jig', gold:300},
];

function rng(seed) {
  return () => {
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return (seed >>> 0) / 4294967296;
  };
}
const newDifficulty = circle => (Math.max(1,circle) - 1) * 12 + 8;
function answer(circle, draw) {
  if (draw() < success[circle]) return {grade:'correct',share:1};
  const missed = draw();
  if (missed < .45) return {grade:'close',share:.85};
  if (missed < .85) return {grade:'partial',share:.5 + draw() * .5};
  return {grade:'wrong',share:0};
}
const expectedXP = region => Rewards.professionXP('fish',region);
const success = [.98,.97,.95,.94,.92,.90,.87,.85,.82];
const sqlSeconds = (circle, draw) => 9 + circle * 3 + draw() * 8;
const amount = (minimum, maximum, draw) => minimum + Math.floor(draw * (1 + maximum - minimum));
const metrics = () => ({attempts:0,fish:0,edible:0,health:0,xp:0,oldCash:0,sales:0,treasure:0,collector:0,
  lureLoss:0,lureCost:0,travel:0,patchWait:0,sqlSeconds:0,sqlAttempts:0,sqlFailures:0,sqlLandingFailures:0,correct:0,close:0,partial:0,wrong:0,empty:0,rareGearFinds:0});

function play(route, skill, seconds, roaming, seed, legacyDepth, {biteBonus = 0, bonusSalinity = null, pairedDraws = false} = {}) {
  const sessionDraw = rng(seed);
  const stats = metrics();
  let now = route.outbound || 0;
  stats.travel += now;
  const fundedRegions = new Set(), foundCaches = new Set();
  let equipped = route.rig;
  let purse = route.gold;
  let tacklePrice = Catalog.tackle(equipped)?.price ?? 0;
  if (roaming && tacklePrice) {
    stats.lureCost += tacklePrice;
    purse -= tacklePrice;
  }

  for (let address = 0; address < route.sites.length; address++) {
    const [region, profile, ground] = route.sites[address];
    const mixed = roaming === 'mixed';
    const timed = roaming === true || mixed && !(skill >= 70 && region >= 4);
    const walking = address ? route.walk : 0;
    if ((now += walking) >= seconds) break;
    stats.travel += walking;
    for (let neighborhood = 0; neighborhood < (route.neighborhoods || 1); neighborhood++) {
      if (neighborhood) { now += 24; stats.travel += 24; }
      for (let attempt = 0; attempt < 4; attempt++) {
        const draw = pairedDraws ? rng(seed ^ Math.imul(1 + address * 857 + neighborhood * 53 + attempt * 5,0x6d2b79f5)) : sessionDraw;
        let selected;
        const quarter = Math.floor(draw() * 4) / 4;
        const access = Catalog.habitats[profile].openWater ? 'boat' : 'shore';
        if (timed) {
          const patchDelay = attempt === 0 ? 12 * draw() : 4 * draw();
          now += patchDelay + 5 + 2;
          stats.patchWait += patchDelay;
          const info = {profile, region, skill, tackle:equipped, time:quarter, access};
          selected = Catalog.candidate(info,{species:draw(),legendary:draw()});
          if (!selected && equipped !== 'plain') {
            equipped = 'plain';
            selected = Catalog.candidate({...info,tackle:equipped},{species:draw(),legendary:draw()});
          }
          if (!selected || now >= seconds) continue;
          stats.attempts++;
          if (draw() < Catalog.lossChance(equipped,skill)) {
            stats.lureLoss++;
            // Losing the gifted rare variant leaves a plain rig rather than summoning a copy.
            if (equipped !== 'plain' && !Catalog.tackle(equipped).cache && purse >= tacklePrice) {
              purse -= tacklePrice;
              stats.lureCost += tacklePrice;
              now += 3;
            } else equipped = 'plain';
            continue;
          }
          const effect = !bonusSalinity || Catalog.habitats[profile].salinity === bonusSalinity ? biteBonus : 0;
          if (draw() >= Math.min(1,Catalog.biteChance(info) + effect)) { stats.empty++; continue; }
          const missesTiming = draw() < 0.04;
          const input = missesTiming ? Cast.SWEEP : Cast.SWEEP * (1 + draw()) / 3;
          now += input / 1000;
          if (draw() >= Cast.hookChance(skill,selected.difficulty,input) || now >= seconds) continue;
          const solve = sqlSeconds(selected.sqlCircle,draw);
          now += solve;
          stats.sqlSeconds += solve;
          stats.sqlAttempts++;
          const scored = answer(selected.sqlCircle,draw);
          stats[scored.grade]++;
          if (scored.grade !== 'correct') stats.sqlFailures++;
          const landingDraw = draw();
          const chance = gradedOdds(skill,newDifficulty(selected.sqlCircle),scored.grade,scored.share).p / 100;
          if (landingDraw >= chance || now >= seconds) {
            stats.sqlLandingFailures++;
            continue;
          }
          stats.fish++;
          stats.xp += expectedXP(Catalog.rewardTier(region,skill));
          const collector = selected.use === 'Collector' && draw() < Records.collectorRate && !fundedRegions.has(region);
          if (collector) {
            fundedRegions.add(region);
            stats.collector++;
          }
          const food = !collector && Records.contents(selected.id)?.heal > 0;

          stats.edible += Number(food);
          if (food) stats.health += selected.value === 'ordinary' ? 12 : 26;
          const quote = collector ? 34 * region : Catalog.saleQuote(selected.id);
          stats.sales += quote;
          purse += quote;
        } else {
          const depth = mixed ? 2 : legacyDepth ?? (route.collectors && skill >= 45 ? 1 : skill >= 70 ? 2 : skill >= 20 ? 1 : 0);
          const circle = Math.max(1, Math.min(8, depth === 0 ? region - 2 : depth === 1 ? region : region + 1));
          const solve = sqlSeconds(circle,draw);
          stats.sqlSeconds += solve;
          stats.sqlAttempts++;
          now += solve;
          if (now >= seconds) continue;
          stats.attempts++;
          const scored = answer(circle,draw);
          stats[scored.grade]++;
          if (scored.grade !== 'correct') stats.sqlFailures++;
          const odds = gradedOdds(skill + 25,circle * 10 + depth * 6,scored.grade,scored.share).p / 100;
          const roll = draw();
          const index = Ecology.fishingIndex(depth,skill,roll,{good:20,rare:45,treasure:70});
          if (draw() >= odds) { stats.empty++; continue; }
          if (!mixed || index < 0) stats.xp += expectedXP(circle);
          if (index < 0) {
            stats.treasure++;
            const find = amount(0,3,draw());
            stats.oldCash += [amount(10,25,draw()),40,26,0][find] * region;
            const family = ['cold-shelf','shelf-break'].includes(profile) ? 'offshore-wreck' :
              ['lake-rock','lake-cold-drop'].includes(profile) ? 'island-wreck' :
              ['river-run','river-pool','silt-outlet'].includes(profile) ? 'flooded-river' : null;
            if (mixed && find === 0 && family && !foundCaches.has(family)) {
              foundCaches.add(family);
              stats.rareGearFinds++;
            }
            continue;
          }
          if (mixed) continue; // The retained SQL practice path does not issue ordinary fish.
          const band = index === 3 ? 2 : index === 2 ? 1 : 0;
          const choice = Ecology.catchForGrade(region,ground,band,index,draw(),draw());
          stats.fish++;
          if (choice.use === 'Collector') {
            stats.oldCash += 34 * region;
            stats.collector++;
          } else {
            stats.sales += Catalog.saleQuote(choice.id);
            const food = ['Fish','Fine fish','Marsh pike','Cook'].includes(choice.use);
            stats.edible += Number(food);
            if (food) stats.health += ['Fine fish','Marsh pike'].includes(choice.use) ? 26 : 12;
          }
        }
      }
    }
  }
  return stats;
}

function measure(samples = 500) {
  const rows = [];
  for (const route of journeys) for (const skill of [0,20,45,70,100]) for (const minutes of [30,120]) {
    function repeat(roaming, legacyDepth) {
      const runs = Array.from({length:samples}, (_, i) =>
        play(route,skill,minutes * 60,roaming,0xf97420cf + i * 8471,legacyDepth));
      const medianEarnings = runs.map(run => run.oldCash + run.sales - run.lureCost).sort((a,b) => a-b)[Math.floor(runs.length / 2)];
      const means = Object.fromEntries(Object.keys(metrics()).map(key => [
        key, runs.reduce((sum,run) => sum + run[key],0) / samples
      ]));
      const uncertainty = Object.fromEntries(['fish','xp','health','oldCash','sales','lureCost','sqlSeconds'].map(key => {
        const variance = runs.reduce((sum,run) => sum + (run[key] - means[key]) ** 2, 0) / Math.max(1,samples - 1);
        const margin = 1.96 * Math.sqrt(variance / samples);
        return [key,[Math.max(0,means[key] - margin),means[key] + margin]];
      }));
      return {...means,medianEarnings,uncertainty};
    }
    const legacyByDepth = [0,1,2].map(depth => repeat(false,depth));
    const legacyBound = Object.fromEntries(Object.keys(metrics()).map(key =>
      [key, Math.max(...legacyByDepth.map(row => row[key]))]));
    rows.push({route:route.name,skill,minutes,legacy:repeat(false),legacyByDepth,legacyBound,roaming:repeat(true),mixed:repeat('mixed')});
  }
  return rows;
}
function rodSensitivity(samples = 2000, bonusSalinity = null) {
  const paths = ['late-safe-shore','late-offshore','late-rare-rig','richest-repeatable','lake-route','effect-assisted-lake'];
  const fields = (run,hours) => ({
    catchPercent:run.attempts ? 100 * run.fish / run.attempts : 0,
    catchesPerHour:run.fish / hours,
    grossPerHour:run.sales / hours,
    netPerHour:(run.sales - run.lureCost) / hours,
    costPerHour:run.lureCost / hours,
    lureLossPerHour:run.lureLoss / hours,
  });
  const mean = values => values.reduce((sum,value) => sum + value,0) / values.length;
  return paths.flatMap(name => [30,120].map(minutes => {
    const route = journeys.find(row => row.name === name);
    const pairs = Array.from({length:samples},(_,i) => {
      const seed = 0xf97420cf + i * 8471;
      return [
        play(route,100,minutes*60,true,seed,undefined,{pairedDraws:true}),
        play(route,100,minutes*60,true,seed,undefined,{pairedDraws:true,biteBonus:.02,bonusSalinity}),
      ].map(run => fields(run,minutes/60));
    });
    const estimates = Object.fromEntries(Object.keys(pairs[0][0]).map(key => {
      const deltas = pairs.map(([base,bonus]) => bonus[key] - base[key]);
      const delta = mean(deltas);
      const stdError = Math.sqrt(deltas.reduce((sum,n) => sum + (n-delta)**2,0) / (samples * Math.max(1,samples-1)));
      return [key,{base:mean(pairs.map(pair => pair[0][key])),bonus:mean(pairs.map(pair => pair[1][key])),
        delta, paired95:[delta - 1.96 * stdError,delta + 1.96 * stdError]}];
    }));
    return {name,minutes,rank:100,samples,startingGold:route.gold,rig:route.rig,modelTravelSeconds:route.walk,estimates};
  }));
}
if (require.main === module && process.argv.includes('--rod')) {
  const samples = Number(process.argv[2]) || 2000;
  const bonusSalinity=process.argv.includes('--freshwater')?'fresh':null;
  console.log(JSON.stringify({
    assumptions:{absoluteBiteBonus:.02,bonusSalinity,startSeed:0xf97420cf,seedStride:8471,samples,
      treatment:'Applied on bite only, before hook and SQL. Identical gear, route and starting purse.',
      meals:'Effect-assisted route shortens travel input; does not alter any RNG or settlement probability.',
      uncertainty:'95% paired Monte Carlo interval, same seeds and per-attempt draws. Route and solver model uncertainty excluded.'},
    runs:rodSensitivity(samples,bonusSalinity),
  },null,2));
} else if (require.main === module) {
  const samples = Number(process.argv[2]) || 500;
  const report = {
    assumptions:{samples, seedBase:0xf97420cf, seedStride:8471,
      solverCorrectByCircle:success, nonCorrectMix:{close:.45,partial:.40,wrong:.15},
      partialShare:'uniform(0.5,1)', landing:'independent seeded shared BattleRules.gradedOdds draw', uncertainty:'95% Monte Carlo mean interval; does not cover route, human timing or skill assumptions',
      solverSeconds:'9 + 3*circle + uniform(0,8)',
      routeTimes:'Explicit scenario inputs, not browser timings', calendarDayQuota:4, mixedPolicy:'Keep SQL treasure practice in region 4+ at Fishing 70+ and use timed catches elsewhere; shared quotas',
      coin:'Modeled market sales; legacy native cash tracked independently', hazards:'Travel exposure; deaths and combat omitted'},
    routes:journeys,
    runs:measure(samples),
  };
  console.log(JSON.stringify(report,null,2));
}
module.exports = {journeys,play,measure,rodSensitivity};
