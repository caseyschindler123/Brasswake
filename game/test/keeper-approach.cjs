'use strict';

// A second policy for the same earned saves: deliberately clear each close encounter
// on a short walking route. Patrol movement and simultaneous pulls need a browser run.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const Dungeons = require('../src/dungeons');
const Live = require('../src/live_combat');
const Actor = require('../src/actor_rig');
const Progression = require('../src/progression');

function approach(region) {
  const floor = Dungeons.build(region, 0);
  const keeper = floor.entities.find(e => e.storyKeeper);
  const index = (x,y) => y * floor.w + x;
  const blocked = new Set();
  const opaque = new Set();
  for (const site of floor.entities) {
    if (site.tutorial || site.kind === 'dmon') continue;
    blocked.add(index(site.x, site.y));
    if (['dgate','dsecret'].includes(site.kind)) {
      for (const [x,y] of site.cells || []) {
        blocked.add(index(x,y));
        opaque.add(index(x,y));
      }
    }
  }
  const start = index(...floor.entry), parents = new Map([[start,null]]), queue = [start];
  let end;
  for (let i=0; i<queue.length; i++) {
    const current = queue[i], x = current % floor.w, y = Math.floor(current / floor.w);
    if (Math.abs(x-keeper.x) + Math.abs(y-keeper.y) === 1) { end=current; break; }
    for (const [nx,ny] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]) {
      if (nx<0 || ny<0 || nx>=floor.w || ny>=floor.h) continue;
      const next = index(nx,ny);
      if (parents.has(next) || blocked.has(next) || ![1,4].includes(floor.tiles[next])) continue;
      parents.set(next,current);
      queue.push(next);
    }
  }
  assert.ok(end !== undefined, 'Unopened entrance path to '+keeper.name);
  const path = [];
  for (let cell=end; cell!==null; cell=parents.get(cell)) path.push([cell%floor.w,Math.floor(cell/floor.w)]);
  path.reverse();
  const encounters = [];
  for (const source of floor.entities.filter(e => e.kind==='dmon' && !e.tutorial && Dungeons.combatProfile(e).hostile)) {
    const step = path.findIndex(([x,y]) => Math.hypot(x-source.x,y-source.y)<=Live.RULES.closeNoticeRange &&
      Live.clearLine(x,y,source.x,source.y,(a,b) => floor.opaque[index(a,b)] || opaque.has(index(a,b))));
    if (step>=0) encounters.push({step,source});
  }
  encounters.sort((a,b) => a.step-b.step);
  encounters.push({step:path.length-1,source:keeper});
  return {region,steps:path.length-1,encounters};
}

function traverse(sample, seed) {
  const {runBattle} = require('./balance/engine.cjs');
  const route = approach(sample.region);
  let state = structuredClone(sample.state), step = 0, seconds = 0, heals = 0, keeperHP = null;
  for (const [i, {step:next,source}] of route.encounters.entries()) {
    // Native walking heals per five tiles when free of pursuit. A cleared pack
    // drops pursuit in this sequential policy. No restock, passive mana, or free refill.
    const ticks = Math.floor(next/5)-Math.floor(step/5);
    state.hp=Math.min(Progression.maxHp(state),state.hp+ticks*(1+Math.floor((state.sk.healing||0)/40)));
    const walkTime=(next-step)/Actor.speed(false);
    state.stamina=Math.min(Progression.maxStamina(state),state.stamina+walkTime*Live.RULES.staminaRecovery);
    seconds+=walkTime;
    step=next;
    if(source.storyKeeper) keeperHP=state.hp;
    const species=Dungeons.species[source.species];
    const entity={...source,kind:source.storyKeeper?'keeper':'mon',floor:0,
      inst:{dungeon:1,tpl:species.tpl,art:species.art||species.id,role:source.role||species.role,elite:!!source.lieutenant}};
    const generation=(state.combatLives?.['d:'+source.id]?.generation??-1)+1;
    const result=runBattle({state,entity,generation,seed:(seed+Math.imul(i+1,7919))>>>0,start:'normal',
      tactics:['archery','magery'].includes(sample.discipline)?'kite':'stand',heal:'draught',healThreshold:.5,
      wrongRate:.1,querySeconds:20});
    seconds+=result.sqlSeconds+result.activeSeconds;
    heals+=result.heals;
    state=result.state;
    if(result.status!=='win')return {outcome:result.status,stage:source.name,keeperHP,heals,seconds};
  }
  return {outcome:'win',keeperHP,heals,seconds};
}
module.exports={approach,traverse};
if(require.main===module){
  const [input,output]=process.argv.slice(2);
  if(!input){for(const r of [1,2])console.log(JSON.stringify(approach(r),null,2));}
  else{
    const samples=fs.readFileSync(input,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
    const rows=samples.filter(s=>s.stage==='ready').map((s,i)=>({region:s.r,discipline:s.discipline,seed:s.seed,
      ...traverse({...s,region:s.r},(359993+Math.imul(i+1,104729))>>>0)}));
    assert.ok(rows.length,'No readiness snapshots in input file');
    fs.writeFileSync(output,JSON.stringify(rows)+'\n');
  }
}
