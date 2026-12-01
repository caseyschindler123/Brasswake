'use strict';

// Matched counterfactuals use the actual two sets each character owned.
// Hold all other skills, attributes, supplies, opponents and seeds constant.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {runBattle}=require('./balance/engine.cjs');
const {entity}=require('./balance/catalog.cjs');
const Dojo=require('../src/dojo');
const Progression=require('../src/progression');
const [input,output]=process.argv.slice(2);
const saves=fs.readFileSync(input,'utf8').trim().split(/\r?\n/).map(line=>JSON.parse(line));
const key=s=>[s.discipline,s.r,s.seed].join('/');
const arrivals=new Map(saves.filter(s=>s.stage==='arrival').map(s=>[key(s),s.state]));
const rows={};
for(const ready of saves.filter(s=>s.stage==='ready')){
  const arrival=arrivals.get(key(ready));
  assert.ok(arrival,'Missing matching regional arrival');
  const group=rows[[ready.discipline,ready.r].join('/')]||={};
  for(const arm of ['earned','arrivalGear','arrivalSkill','arrivalGearAndSkill']){
    const state=structuredClone(ready.state), d=ready.discipline;
    if(arm==='arrivalGear'||arm==='arrivalGearAndSkill'){
      state.inv=structuredClone(arrival.inv);
      state.eq=structuredClone(arrival.eq);
    }
    if(arm==='arrivalSkill'||arm==='arrivalGearAndSkill'){
      state.sk[d]=arrival.sk[d];
      (state.combatFractions||={})[d]=arrival.combatFractions?.[d]||0;
    }
    state.hp=Progression.maxHp(state);
    state.mana=Progression.maxMana(state);
    state.stamina=Progression.maxStamina(state);
    const tally=group[arm]||={starts:0,keeper:0,dojo:0,both:0};
    for(let i=0;i<8;i++){
      const seed=(Math.imul(ready.seed+97,65537)+Math.imul(i+1,7919))>>>0;
      const policy={state,seed,generation:-1,wrongRate:.1,querySeconds:20,heal:'draught',healThreshold:.5,
        start:'normal',tactics:['archery','magery'].includes(d)?'kite':'stand'};
      const r=ready.r;
      const keeper=runBattle({...policy,entity:entity('dungeon:'+r+':k'+r)}).status==='win';
      const dojo=runBattle({...policy,entity:{kind:'master',name:Dojo.MASTERS[r-1].name,
        id:'ranked-dojo:'+r,rankedOpponent:true,r}}).status==='win';
      tally.starts++;tally.keeper+=Number(keeper);tally.dojo+=Number(dojo);tally.both+=Number(keeper&&dojo);
    }
  }
}
fs.writeFileSync(output,JSON.stringify(rows,null,2)+'\n');
