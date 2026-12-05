'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {runBattle}=require('./engine.cjs');
const {entity}=require('./catalog.cjs');
const {wilson}=require('./study-grades.cjs');
const [folder,output,repeat='64',first='716831']=process.argv.slice(2);
const repeats=Number(repeat),seed=Number(first);
assert(folder&&output&&Number.isSafeInteger(repeats)&&repeats>=1&&Number.isSafeInteger(seed),
  'Usage: node creature-earned.cjs <checkpoint-dir> <output.json> [repeats] [first-seed]');
const opponents={3:'dungeon:3:l15',5:'camp:L5a:ashwing-dragon',7:'dungeon:7:glacier-seer'};
const rows=[],sources=[];
const median=values=>values.toSorted((a,b)=>a-b)[Math.floor((values.length-1)/2)];
for(const discipline of ['magery','swords','archery']){
  const file=path.join(folder,'release-'+discipline+'-saves.jsonl');
  const input=fs.readFileSync(file);
  sources.push({file:path.basename(file),hash:createHash('sha256').update(input).digest('hex')});
  const saves=input.toString().trim().split(/\r?\n/).map(JSON.parse);
  for(const [r,id] of Object.entries(opponents)){
    const target=entity(id);
    const cohort=saves.filter(save=>save.r===Number(r)&&save.stage==='ready');
    assert(cohort.length,'Missing earned checkpoints for '+discipline+' in '+r);
    for(const heal of ['none','bandage','draught']){
      const counts={win:0,death:0,escape:0,timeout:0};
      const active=[],health=[];
      let hits=0,damage=0,heals=0,queries=0;
      for(const [i,save] of cohort.entries()){
        const state=structuredClone(save.state);
        state.bandages=4;state.tonics=3;
        const starter=state.inv.find(item=>item.id===state.eq.weapon);
        assert.equal(starter?.w,discipline);
        for(let j=0;j<repeats;j++){
          const result=runBattle({state,entity:target,seed:seed+i*repeats+j,start:'normal',heal,healThreshold:.5,
            wrongRate:.1,querySeconds:20,tactics:'stand'});
          counts[result.status]++;
          damage+=result.damageTaken;hits+=result.hits;heals+=result.heals;queries+=result.queries;
          active.push(result.activeSeconds);health.push(result.state.hp);
        }
      }
      const starts=cohort.length*repeats;
      rows.push({r:Number(r),opponent:target.name,discipline,heal,starts,counts,interval:wilson(counts.death,starts),
        cohort:cohort.map(s=>({seed:s.seed,skill:s.state.sk[discipline],hp:s.state.hp,mana:s.state.mana})),
        medianSkill:median(cohort.map(s=>s.state.sk[discipline])),medianActive:median(active),medianEndingHp:median(health),
        meanDamage:damage/starts,meanLandedLoss:hits?damage/hits:null,meanHeals:heals/starts,meanQueries:queries/starts});
    }
  }
}
fs.writeFileSync(output,JSON.stringify({seed,repeats,sources,assumptions:[
  'Use every ready campaign checkpoint for the selected region and discipline, with earned HP, mana, attributes, skills and kit. Standardize available healing to four bandages and three draughts.',
  'Each checkpoint repeats against the same native opponent with the same seeds for each healing policy. Intervals describe these repeated fights on the saved builds.'
],rows},null,1)+'\n');
console.table(rows.filter(r=>r.heal==='none').map(r=>({region:r.r,build:r.discipline,skill:r.medianSkill,
  deaths:r.counts.death,starts:r.starts,medianHp:r.medianEndingHp})));
