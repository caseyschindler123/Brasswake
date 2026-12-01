'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parseArgs } = require('node:util');
const HuntCharts = require('../../src/hunt_charts.js');
const Progression = require('../../src/progression.js');
const { entity } = require('./catalog.cjs');
const { recoverBetween, runBattle } = require('./engine.cjs');
const { wilson } = require('./study-grades.cjs');

const { values, positionals } = parseArgs({ allowPositionals:true, options:{
  repeats:{ type:'string', default:'5' },
  seed:{ type:'string', default:'823421' },
} });
const [output, ...inputs] = positionals;
const repeats = Number(values.repeats), firstSeed = Number(values.seed);
assert(output && inputs.length && repeats > 0 && Number.isSafeInteger(repeats) && Number.isSafeInteger(firstSeed));
const saves = inputs.flatMap(file => fs.readFileSync(file,'utf8').trim().split(/\r?\n/).map(JSON.parse))
  .filter(row => row.stage === 'ready');
assert(saves.length, 'Expected earned ready saves');
const querySeconds = 20, horizon = 7200;
const median = values => values.toSorted((a,b) => a-b)[Math.floor(values.length/2)];
const ranged = discipline => discipline === 'magery' || discipline === 'archery';
const assets = s => (s.gold || 0) + (s.bank?.gold || 0);

function hunt(save, target, seed, error) {
  let state = structuredClone(save.state);
  const startGold = assets(state);
  const stats = { status:'survived', bankedNet:0, kills:0, queries:0, heals:0, healsCost:0, damage:0, elapsed:0 };
  const region = save.r;
  const travel = seconds => { stats.elapsed = Math.min(horizon, stats.elapsed + seconds); };
  for (let encounter=0; stats.elapsed<horizon; encounter++) {
    if (encounter % 8 === 0 || (!state.tonics && state.hp < Progression.maxHp(state)*.55)) {
      if (encounter > 0) travel(120);
      if (stats.elapsed >= horizon) break;
      const healing = state.hp < Progression.maxHp(state) ? 3*region : 0;
      const cost = healing + Math.max(0,3-state.tonics)*10*region;
      if (assets(state) < cost) { stats.status='broke'; break; }
      const purse = Math.min(state.gold,cost);
      state.gold -= purse;
      state.bank.gold -= cost-purse;
      state.hp = Progression.maxHp(state);
      state.tonics = Math.max(state.tonics,3);
      stats.healsCost += cost;
      stats.bankedNet = assets(state)-startGold;
    }
    travel(15);
    if (save.discipline==='magery' && state.mana<Progression.maxMana(state)/2 && stats.elapsed<horizon) {
      const restore = recoverBetween(state,{seed:seed+encounter,wrongRate:error,querySeconds,
        elapsedStartSeconds:save.elapsedSeconds+stats.elapsed});
      travel(restore.sqlSeconds+restore.activeSeconds);
      stats.queries += restore.queries;
    }
    if (stats.elapsed >= horizon) break;
    state.stamina = Progression.maxStamina(state);
    const fight = runBattle({state,entity:target,seed:(seed+Math.imul(encounter+1,6279283))>>>0,
      remainingSeconds:horizon-stats.elapsed,start:'normal',tactics:ranged(save.discipline)?'kite':'stand',
      heal:'draught',healThreshold:.5,wrongRate:error,querySeconds});
    travel(fight.activeSeconds+fight.sqlSeconds);
    stats.queries += fight.queries;
    stats.heals += fight.heals;
    stats.damage += fight.damageTaken;
    if (fight.status === 'timeout' && fight.reason === 'horizon') break;
    if (fight.status !== 'win') { stats.status=fight.status; break; }
    stats.kills++;
    state=fight.state;
  }
  return stats;
}

const rows = [];
for (const save of saves) {
  const target = entity(HuntCharts.camps(save.r)[0].tpl);
  for (let repeat=0; repeat<repeats; repeat++) {
    const seed = (firstSeed+Math.imul(save.seed,127)+repeat)>>>0;
    for (const error of [.1,.25]) rows.push({ region:save.r, discipline:save.discipline, sourceSeed:save.seed, seed, error,
      target:target.name, ...hunt(save,target,seed,error) });
  }
}
const byRegion = [...Map.groupBy(rows,row => row.region)];
const summary = byRegion.flatMap(([region, trials]) => [...Map.groupBy(trials,row=>row.error)].map(([error, arms]) => {
  const count = status => arms.filter(row=>row.status===status).length;
  const survived = count('survived');
  return { region, target:arms[0].target, error, n:arms.length, survived, interval:wilson(survived,arms.length),
    deaths:count('death'), broke:count('broke'), escapes:count('escape'), timeouts:count('timeout'),
    medianKills:median(arms.map(row=>row.kills)), medianDamage:median(arms.map(row=>row.damage)),
    medianHeals:median(arms.map(row=>row.heals)), medianQueries:median(arms.map(row=>row.queries)),
    meanBankedNetPerHour:Math.round(arms.reduce((total,row)=>total+row.bankedNet,0)/(2*arms.length)) };
}));
fs.writeFileSync(output,JSON.stringify({querySeconds,horizon,firstSeed,repeats,summary,rows},null,2)+'\n');
console.table(summary.map(({interval,...row})=>row));
