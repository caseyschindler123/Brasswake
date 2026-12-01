'use strict';

// A cautious solo sweep of the authored approach. The player walks between
// stationary, intentional pulls, preserving resources and skill between them.
// The separate pack study exercises dynamic patrol overlap and retreat.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const Dungeons = require('../src/dungeons');
const Live = require('../src/live_combat');
const Actor = require('../src/actor_rig');
const Movement = require('../src/movement');
const Progression = require('../src/progression');

const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const routeCache = new Map();
const round = value => Number(value.toFixed(3));
const compareMedian = values => {
  if (!values.length) return null;
  const ordered = values.toSorted((a, b) => a - b);
  return round((ordered[Math.floor((ordered.length - 1) / 2)] + ordered[Math.floor(ordered.length / 2)]) / 2);
};

function arenaFromFloor(floor) {
  const {w,h,tiles,entities} = floor;
  const index = (x,y) => y*w+x;
  const solid = Uint8Array.from(tiles, tile => Number(tile !== Dungeons.FLOOR && tile !== Dungeons.BRIDGE));
  const opaque = floor.opaque.slice(), occ = new Map(), occupied = new Set();
  const blocks = (x,y) => x<0 || y<0 || x>=w || y>=h || !!solid[index(x,y)] || occupied.has(index(x,y));
  for (const [mx,my,kind] of floor.expedition?.props || [])
    if (kind==='dock_3') solid[index(mx*4+2,my*4+2)] = 1;
  for (const [x,y,kind] of floor.authored?.props || [])
    if (kind==='barrels' && !entities.some(e=>e.kind==='dlore' && e.x===x && e.y===y)) solid[index(x,y)] = 1;
  for (const e of entities) {
    if (e.tutorial || e.kind==='dmon' || e.kind==='keeper') continue;
    occ.set(index(e.x,e.y),e);
    if (e.kind!=='dtravel') occupied.add(index(e.x,e.y));
    if (e.kind==='dgate' || e.kind==='dsecret')
      for (const [x,y] of e.cells || []) solid[index(x,y)] = opaque[index(x,y)] = 1;
  }
  const seen = (from, foe) => Live.clearLine(...from,foe.x,foe.y,(x,y)=>x<0||y<0||x>=w||y>=h||!!opaque[index(x,y)]);
  return {w,h,solid,opaque,occ,occupied,separateActors:true,index,blocks,seen};
}

function shortest(terrain, from, finish, avoid) {
  const {blocks,index,w} = terrain;
  const blocked = (x,y) => blocks(x,y) || (avoid && x===avoid.x && y===avoid.y);
  assert(Movement.clear(...from,blocked), 'Starting tile intersects geometry at '+from);
  const start = index(...from), previous = new Map([[start,null]]), queue = [start];
  for (let cursor=0; cursor<queue.length; cursor++) {
    const cell = queue[cursor], x = cell%w, y = Math.floor(cell/w);
    if (finish(x,y)) {
      const steps = [];
      for (let i=cell; i!==null; i=previous.get(i)) steps.push([i%w,Math.floor(i/w)]);
      return steps.reverse();
    }
    for (const [dx,dy] of directions) {
      const nx=x+dx, ny=y+dy, next=index(nx,ny);
      if (blocked(nx,ny)||previous.has(next)||!Movement.clear(x+dx/2,y+dy/2,blocked)) continue;
      previous.set(next,cell);
      queue.push(next);
    }
  }
  return null;
}

function mobilityPath(floor, entrance) {
  const terrain = arenaFromFloor(floor);
  const {r,f,entities} = floor;
  const keeper = entities.find(e=>e.storyKeeper);
  const stair = keeper ? null : entities.find(e=>e.kind==='dtravel'&&e.to===f+1);
  assert(keeper||stair, 'Missing route destination '+r+'/'+f);
  const steps = shortest(terrain,entrance,keeper
    ? (x,y)=>Math.abs(x-keeper.x)+Math.abs(y-keeper.y)===1
    : (x,y)=>x===stair.x&&y===stair.y+1,keeper);
  assert(steps, 'Closed shortcut blocks the authored approach '+r+'/'+f);
  if (stair) {
    // The native sill crosses on a northbound step from the supported dry
    // landing. The next plan starts at the door's own reciprocal arrival.
    assert(!stair.support && Movement.clear(stair.x,stair.y,terrain.blocks));
    assert(Movement.clear(stair.x,stair.y+.5,terrain.blocks));
    assert.deepEqual(stair.arrival,Dungeons.build(r,f+1).entry,'Reciprocal arrival changed');
    steps.push([stair.x,stair.y]);
  }
  const encounters = [];
  for (const foe of entities.filter(e=>e.kind==='dmon'&&!e.tutorial&&!e.mastery&&Dungeons.combatProfile(e).hostile)) {
    const step = steps.findIndex(([x,y])=>Math.hypot(x-foe.x,y-foe.y)<=Live.RULES.closeNoticeRange&&
      (x!==foe.x || y!==foe.y) && terrain.seen([x,y],foe));
    if (step>=0) encounters.push({step,foe});
  }
  encounters.sort((a,b)=>a.step-b.step);
  if (keeper) encounters.push({step:steps.length-1,foe:keeper});
  return {f,terrain,steps,encounters,stair};
}

function approach(region) {
  if (routeCache.has(region)) return routeCache.get(region);
  const dungeon = Dungeons.get(region);
  assert(dungeon,'Unknown dungeon region');
  const legs = [];
  let entrance = Dungeons.build(region,0).entry;
  for (let f=0; f<=dungeon.storyFloor; f++) {
    const leg = mobilityPath(Dungeons.build(region,f),entrance);
    legs.push(leg);
    entrance = leg.stair?.arrival;
  }
  const route = {region,dungeon:dungeon.name,legs};
  routeCache.set(region,route);
  return route;
}

function enemy(source, floor) {
  const definition = Dungeons.species[source.species];
  return {...source,kind:source.storyKeeper?'keeper':'mon',floor,fx:source.x,fy:source.y,
    home:[source.x,source.y],dir:'l',solid:1,agg:!source.storyKeeper,
    inst:{dungeon:1,tpl:definition.tpl,art:definition.art||definition.id,role:source.role||definition.role,elite:!!source.lieutenant}};
}

function traverse(sample, seed) {
  const {runBattle} = require('./balance/engine.cjs');
  const route = approach(sample.region ?? sample.r);
  let state = structuredClone(sample.state);
  const initial = {hp:state.hp,mana:state.mana,tonics:state.tonics};
  const totals = {walkingSeconds:0,activeSeconds:0,sqlSeconds:0,heals:0,damage:0,queries:0,wrong:0,walked:0};
  let attempt = 0, keeper = null;
  const traversed = [], fights = [];

  function walk(steps) {
    const moved = state.mv || 0;
    const ticks = Math.floor((moved+steps)/5)-Math.floor(moved/5);
    state.mv = moved+steps;
    state.hp = Math.min(Progression.maxHp(state),state.hp+ticks*(1+Math.floor((state.sk.healing||0)/40)));
    const seconds = steps/Actor.speed(false);
    state.stamina = Math.min(Progression.maxStamina(state),state.stamina+seconds*Live.RULES.staminaRecovery);
    totals.walked += steps;
    totals.walkingSeconds += seconds;
  }

  function receipt(outcome, failure=null) {
    return {outcome,failure,initial,keeper,final:{hp:state.hp,mana:state.mana,tonics:state.tonics},traversed,fights,
      ...totals,walkingSeconds:round(totals.walkingSeconds),activeSeconds:round(totals.activeSeconds),
      sqlSeconds:round(totals.sqlSeconds),seconds:round(totals.walkingSeconds+totals.activeSeconds+totals.sqlSeconds)};
  }

  for (const leg of route.legs) {
    let step = 0;
    for (const {step:next,foe} of leg.encounters) {
      walk(next-step);
      step = next;
      const position = leg.steps[step];
      if (foe.storyKeeper) keeper = {hp:state.hp,mana:state.mana,tonics:state.tonics,skill:state.sk[sample.discipline],floor:leg.f+1};
      const result = runBattle({state,entity:enemy(foe,leg.f),seed:(seed+Math.imul(++attempt,7919))>>>0,
        elapsedStartSeconds:(sample.elapsedSeconds||0)+totals.walkingSeconds+totals.activeSeconds+totals.sqlSeconds,
        start:'normal',tactics:['archery','magery'].includes(sample.discipline)?'kite':'stand',
        heal:'draught',healThreshold:.5,wrongRate:.1,querySeconds:20,
        pull:{terrain:leg.terrain,player:position,retreatAfter:Infinity}});
      state = result.state;
      totals.activeSeconds += result.activeSeconds;
      totals.sqlSeconds += result.sqlSeconds;
      totals.heals += result.heals;
      totals.damage += result.damageTaken;
      totals.queries += result.queries;
      totals.wrong += result.wrong;
      fights.push({id:foe.id,name:foe.name,floor:leg.f+1,status:result.status,openingRange:result.openingRange,
        hpBefore:result.startingHp,hpAfter:state.hp,heals:result.heals,queries:result.queries,firstDamageAt:result.firstDamageAt});
      if (result.status!=='win') return receipt(result.status,foe.name);
      if (foe.storyKeeper) continue;
      const finalTile = result.finalPosition.map(Math.round);
      const resume = shortest(leg.terrain,finalTile,(x,y)=>x===position[0]&&y===position[1]);
      assert(resume,'Could not resume route after '+foe.id);
      walk(resume.length-1);
    }
    walk(leg.steps.length-1-step);
    if (leg.stair) traversed.push(leg.stair.id);
  }
  return receipt('win');
}

function routeReceipt(route) {
  return {region:route.region,dungeon:route.dungeon,floors:route.legs.map(leg=>({
    floor:leg.f+1,steps:leg.steps.length-1,startsAt:leg.steps[0],endsAt:leg.steps.at(-1),stair:leg.stair?.id,
    encounters:leg.encounters.map(({step,foe})=>({step,id:foe.id,name:foe.name})),
  }))};
}

function summarize(rows, byDiscipline=false) {
  const grouped = new Map();
  for(const row of rows){
    const key = [row.region,row.stage,byDiscipline&&row.discipline].join(':');
    if(!grouped.has(key)) grouped.set(key,[]);
    grouped.get(key).push(row);
  }
  return [...grouped.values()].map(group=>{
    const keepers = group.filter(row=>row.keeper), wins = group.filter(row=>row.outcome==='win');
    const n = status=>group.filter(row=>row.outcome===status).length;
    return {region:group[0].region,stage:group[0].stage,...(byDiscipline&&{discipline:group[0].discipline}),
      n:group.length,reachedKeeper:keepers.length,wins:wins.length,
      deaths:n('death'),escapes:n('escape'),timeouts:n('timeout'),
      medianKeeperHp:compareMedian(keepers.map(row=>row.keeper.hp)),
      medianKeeperMana:compareMedian(keepers.map(row=>row.keeper.mana)),
      medianKeeperDraughts:compareMedian(keepers.map(row=>row.keeper.tonics)),
      medianWinMinutes:compareMedian(wins.map(row=>row.seconds/60)),medianHeals:compareMedian(group.map(row=>row.heals))};
  });
}

module.exports = {approach,traverse,routeReceipt,summarize};
if (require.main===module) {
  const args = process.argv.slice(2);
  const historicalOrder = args.length===2&&args[0].endsWith('.jsonl');
  const [output,...inputs] = historicalOrder ? args.slice().reverse() : args;
  const routes = Array.from({length:8},(_,i)=>routeReceipt(approach(i+1)));
  if (!output) console.log(JSON.stringify(routes,null,2));
  else {
    assert(inputs.length,'Usage: node game/test/keeper-approach.cjs <report.json> <saved-checkpoints.jsonl>…');
    const receipts = inputs.map(file=>{
      const data = fs.readFileSync(file,'utf8');
      const rows = data.trim().split(/\r?\n/).map(JSON.parse);
      return {file:path.relative(process.cwd(),file),sha256:createHash('sha256').update(data).digest('hex'),rows};
    });
    const samples = receipts.flatMap(receipt=>receipt.rows.filter(sample=>sample.stage==='ready'||
      !historicalOrder&&sample.stage==='arrival'));
    assert(samples.length,'No arrival or readiness snapshots in the supplied checkpoints');
    const rows = samples.map(s=>({region:s.r,stage:s.stage,discipline:s.discipline,seed:s.seed,
      ...traverse(s,(359993+Math.imul(s.seed,104729))>>>0)}));
    const summary = summarize(rows).sort((a,b)=>a.region-b.region||a.stage.localeCompare(b.stage));
    console.table(summary);
    fs.mkdirSync(path.dirname(output),{recursive:true});
    const meta = {
      policy:'Dry shortest path through authored geometry and reciprocal stair landings. Gates start closed. Each nearby foe is intentionally pulled alone from its spawn, with native combat on that floor. Walking restores health and stamina by normal safe rates. Mana and carried draughts carry through every step. No town service, gear swaps, patrol motion or simultaneous aggro.',
      querySeconds:20,wrongRate:.1,
      inputs:receipts.map(({file,sha256,rows})=>({file,sha256,snapshots:rows.length})),
    };
    fs.writeFileSync(output,JSON.stringify({meta,routes,summary,byDiscipline:summarize(rows,true),rows})+'\n');
  }
}
