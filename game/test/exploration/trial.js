'use strict';
// Fixed one-expression edits to a private copy of real production modules.
// The planner sees only its legal actions and observations, never the edit.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createRequire}=require('node:module');
const {compileFunction}=require('node:vm');
const {policies,search,digest,plans}=require('./search');
const calibration=[
  ['ownership','world_transaction','if (stage(candidate, ticket) === false)','if (stage(candidate, ticket) === null)'],
  ['economy','field_journal','slot.gold-=price;','slot.gold-=price-1;'],
  ['battle','creature_loot','out.hide = n;','out.hide = 0;'],
  ['time','world_calendar','calendar.elapsedMs + elapsedMs','calendar.elapsedMs + elapsedMs-1']
];
const challenge=[
  ['ownership','world_transaction','try { write(candidate); }','try { install(candidate); write(candidate); }'],
  ['ownership','world_transaction','if (!current(ticket, owner())) return { ok: false, reason: \'stale\' };\n    try',
    'if (false) return { ok: false, reason: \'stale\' };\n    try'],
  ['ownership','world_transaction','return Object.keys(ticket.owner).every','return true || Object.keys(ticket.owner).every'],
  ['economy','regional_markets',"['buyer','product','period','price']","['buyer','product','period']"],
  ['economy','regional_markets','quantity > live.max','quantity > live.max+1'],
  ['economy','farm','if(!leased)f.gold--;','if(!leased)f.gold++;'],
  ['battle','live_combat','if (paused || !(dt > 0)) return false;','if (!(dt > 0)) return false;'],
  ['battle','character_levels','sequence <= entry.through','sequence < entry.through'],
  ['battle','creature_loot','const purse=6*circle','const purse=7*circle'],
  ['learning','profession_learning',"verdict !== 'error' && !assistedRun;","verdict !== 'error';"],
  ['time','world_calendar','absoluteDay / 10) % 4','absoluteDay / 11) % 4'],
  ['time','world_calendar','if (!preview.ok || calendar.elapsedMs !== preview.before.elapsedMs)','if (!preview.ok)']
];
function target([,name,find,replace],faulty) {
  const file=require.resolve('../../src/'+name);
  const source=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
  assert(source.split(find).length===2,'Review obsolete mutation for '+name);
  const mod={exports:{}};
  compileFunction(faulty?source.replace(find,replace):source,['require','module','exports'],{filename:file})
    (createRequire(file),mod,mod.exports);
  return id=>id===name?mod.exports:require('../../src/'+id);
}
function compare(set,episodes,seed) {
  assert(['calibration','challenge'].includes(set));
  const pairs=set==='calibration'?calibration:challenge;
  const result=[];
  for(const [i,pair] of pairs.entries()){
    for(const policy of policies) {
      const tests=[];
      for(const faulty of (i%2?[true,false]:[false,true])) {
        const start=performance.now();
        try {
          const r=search({domain:pair[0],policy,episodes,seed,load:target(pair,faulty),
            deadline:start+(set==='calibration'?60000:180000)});
          tests[Number(faulty)]={...r,ms:Math.ceil(performance.now()-start)};
        } catch(e) {
          tests[Number(faulty)]={incomplete:true,error:e.name};
        }
      }
      const [clean,changed]=tests;
      const outcome=clean.incomplete||changed.incomplete?'inconclusive':clean.finding?'false-alert':
        changed.reproduced?'detected':changed.finding?'unstable':'missed';
      result.push({pair:i+1,policy,outcome,clean,changed});
    }
  }
  const summary=Object.fromEntries(policies.map(policy=>[policy,result.filter(x=>x.policy===policy)
    .reduce((r,x)=>{r[x.outcome]=(r[x.outcome]||0)+1;return r;},{})]));
  return {set,pairs:pairs.length,fixtureDigest:digest(pairs),planDigest:digest(plans),summary,result};
}
module.exports={compare};
