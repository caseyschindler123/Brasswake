'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads');
const {entity}=require('./catalog.cjs');
const {makeCharacter,runBattle}=require('./engine.cjs');
const {wilson,gradeDifficulty,gradeBalance,TARGETS}=require('./study-grades.cjs');
const Dungeons=require('../../src/dungeons.js');
const {maxHp}=require('../../src/progression.js');

const [output,count='1000',first='604219',workers='6']=process.argv.slice(2);
const trials=Number(count),seed=Number(first),jobs=Number(workers);
assert(output&&Number.isSafeInteger(trials)&&trials>=1&&Number.isSafeInteger(seed)&&Number.isSafeInteger(jobs)&&jobs>=1&&jobs<=24,
  'Usage: node creature-survival.cjs <json> [trials] [first-seed] [workers]');
const stepSeed=(start,pull)=>(start+Math.imul(pull,104729))>>>0;
const nearest=(a,b)=>Math.round((a/b)*1000)/1000;
const median=values=>values.length?values.toSorted((a,b)=>a-b)[Math.floor((values.length-1)/2)]:null;
const roster={
  'Violet Imp':'b104','Reed Hexer':'dungeon:2:d22','Lich':'dungeon:3:l15','Silk Weaver':'dungeon:4:silk-weaver',
  'Bellows Drake':'dungeon:5:bellows-drake','Ashwing Dragon':'camp:L5a:ashwing-dragon',
  'Crystal Seer':'dungeon:6:d62','Frost Giant':'dungeon:7:l12','Glacier Seer':'dungeon:7:glacier-seer',
  'Cloaked Archivist':'dungeon:8:l30'
};
const build={
  magery:{discipline:'magery',kit:'robe',variant:13},
  swords:{discipline:'swords',kit:'shield',variant:1},
  archery:{discipline:'archery',kit:'leather'}
};
const policies={
  none:{heal:'none'},
  bandages:{heal:'bandage',healThreshold:.5},
  draughts:{heal:'draught',healThreshold:.5},
  'late draughts':{heal:'draught',healThreshold:.3},
  Mend:{heal:'spell',healThreshold:.5}
};
function study(name,discipline,policy,{wrongRate=.1,delta=0,skill,limit=1,offset=0}={}){
  const target=entity(roster[name]), opponent=Dungeons.combatProfile(target);
  const rating=opponent.diff;
  const skillAtStart=skill??Math.max(0,Math.min(120,rating+delta));
  const loadout=makeCharacter({...build[discipline],skill:rating,bandages:4,tonics:3,
    technique:policy==='Mend'?'magery.healing':undefined});
  loadout.sk[discipline]=skillAtStart;
  if(skillAtStart>100)loadout.pcap[discipline]=Math.ceil(skillAtStart/5)*5;
  const hp=maxHp(loadout);
  const total={wins:0,deaths:0,escapes:0,timeouts:0,kills:0,damage:0,hits:0,rolled:0,half:0,
    heals:0,healedWins:0,queries:0,active:0,wall:0};
  const outcomes=[],time=[],health=[],firstHeal=[],healAt=[],lives=[];
  for(let i=0;i<trials;i++){
    let state=loadout, end='win', tripHeals=0, tripActive=0, tripWall=0;
    for(let j=0;j<limit;j++){
      const r=runBattle({state,entity:target,seed:stepSeed(seed+offset+i,j),wrongRate,querySeconds:20,
        start:'normal',tactics:'stand',trace:true,...policies[policy]});
      total.damage+=r.damageTaken;total.heals+=r.heals;total.queries+=r.queries;
      for(const event of r.events)if(event.type==='enemy'&&event.rolledDamage>0){
        total.hits++;total.rolled+=event.rolledDamage;total.half+=Number(event.rolledDamage>=hp*.5);
      }
      if(r.heals&&!tripHeals){
        firstHeal.push(j+1);
        const event=r.events.find(event=>event.type==='heal');
        if(event)healAt.push(tripActive+event.activeSeconds);
      }
      tripHeals+=r.heals;tripActive+=r.activeSeconds;tripWall+=r.activeSeconds+r.sqlSeconds;
      state=r.state;end=r.status;
      if(end!=='win')break;
      total.kills++;
    }
    total.wins+=Number(end==='win');total.deaths+=Number(end==='death');
    total.escapes+=Number(end==='escape');total.timeouts+=Number(end==='timeout');
    if(end==='win')total.healedWins+=tripHeals;
    if(end==='death')lives.push(tripActive);
    total.active+=tripActive;total.wall+=tripWall;time.push(tripWall);health.push(state.hp);outcomes.push(end[0]);
  }
  assert.equal(total.wins+total.deaths+total.escapes+total.timeouts,trials);
  const riskInterval=wilson(total.deaths,trials),deathRate=total.deaths/trials;
  const row={name,id:target.id,discipline,policy,rating,training:opponent.trainingDifficulty,skill:skillAtStart,wrongRate,limit,
    seed:seed+offset,trials,hp,stats:total,deathRate,riskInterval,
    difficulty:gradeDifficulty({deathRate,riskInterval}),
    target:gradeBalance({riskInterval},TARGETS.challenge),
    meanHit:total.hits?nearest(total.rolled,total.hits):null,meanHeals:nearest(total.heals,trials),
    meanHealsPerWin:total.wins?nearest(total.healedWins,total.wins):null,meanQueries:nearest(total.queries,trials),
    meanDamage:nearest(total.damage,trials),medianWall:median(time),medianEndingHp:median(health),
    medianFirstHealPull:median(firstHeal),medianFirstHealActive:median(healAt),medianDeathActive:median(lives),outcomes:outcomes.join('')};
  return row;
}
const cases=[];
const add=(...args)=>cases.push(args);
for(const name of Object.keys(roster))for(const discipline of ['magery','swords'])for(const delta of [-10,0,10])
  for(const policy of ['none','bandages','draughts'])add(name,discipline,policy,{delta});
for(const name of ['Ashwing Dragon','Glacier Seer','Frost Giant','Crystal Seer']){
  for(const discipline of ['magery','swords','archery'])for(const policy of Object.keys(policies)){
    if(policy==='Mend'&&discipline!=='magery')continue;
    add(name,discipline,policy,{limit:6});
  }
  for(const discipline of ['magery','swords'])for(const wrongRate of [.25,.5,.75])
    for(const policy of ['none','draughts'])add(name,discipline,policy,{wrongRate});
}
for(const name of ['Ashwing Dragon','Glacier Seer'])for(const delta of [-10,0])for(const policy of ['none','draughts','late draughts','Mend'])
  add(name,'magery',policy,{delta,offset:21000});
for(const skill of [39,40,41,49,50,51,52,58])for(const name of ['Reed Hexer','Bellows Drake'])
  for(const policy of ['none','draughts'])add(name,'magery',policy,{skill,offset:44000});

async function runWorkers(jobs) {
  return Promise.all(Array.from({length:jobs},(_,index)=>new Promise((resolve,reject)=>{
    const worker=new Worker(__filename,{argv:process.argv.slice(2),workerData:{index,jobs}});
    worker.once('message',resolve);
    worker.once('error',reject);
    worker.once('exit',code=>{if(code)reject(new Error('Study worker exited '+code));});
  })));
}

function runShard({index,jobs}) {
  return cases.flatMap((c,i)=>i%jobs===index?[{index:i,row:study(...c)}]:[]);
}
async function main() {
  const complete=jobs===1?[runShard({index:0,jobs})]:await runWorkers(jobs);
  const rows=complete.flat().sort((a,b)=>a.index-b.index).map(item=>item.row);
  writeResults(rows);
}
function writeResults(rows) {
  for(const row of rows){
    const same=rows.find(b=>b.name===row.name&&b.discipline===row.discipline&&b.skill===row.skill&&
      b.wrongRate===row.wrongRate&&b.seed===row.seed&&b.limit===row.limit&&b.policy==='none');
    if(!same||same===row)continue;
    let extraWins=0,extraDeaths=0;
    for(let i=0;i<trials;i++){
      extraWins+=Number(same.outcomes[i]==='d'&&row.outcomes[i]==='w');
      extraDeaths+=Number(same.outcomes[i]==='w'&&row.outcomes[i]==='d');
    }
    row.paired={extraWins,extraDeaths};
}
for(const row of rows)delete row.outcomes;
fs.writeFileSync(output,JSON.stringify({
  seed,trials,querySeconds:20,targetsVersion:1,targets:TARGETS,build,policies,
  assumptions:['One fresh enemy per pull at normal weapon range. Six-pull sets carry actual wounds, mana, skills and finite supplies. No travel, resupply or between-pull regeneration.',
    'Primary skill changes while auxiliary skills, equipment and maximum HP stay at the matched preset for each creature. Wrong SQL costs actions. Mend uses the native action and answer policy.'],
  rows
},null,1)+'\n');
console.log(rows.length+' comparisons at '+trials+' paired seeds each');
}
if(isMainThread)main().catch(error=>{console.error(error);process.exitCode=1;});
else parentPort.postMessage(runShard(workerData));
