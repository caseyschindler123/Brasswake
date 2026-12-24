'use strict';
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {actions,create}=require('./rules');
const plans=require('./proposals.json');
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const policies=['script','random','novelty','proposal'];
function validate(domain,path) {
  assert(Object.hasOwn(actions,domain) && Array.isArray(path) && path.length>0 && path.length<=24 &&
    path.every(a=>actions[domain].includes(a)),'Unknown or unbounded proposal.');
}
function checkPlans(input) {
  assert.deepEqual(Object.keys(input).sort(),Object.keys(actions).sort());
  for (const [domain,paths] of Object.entries(input)) {
    assert(Array.isArray(paths) && paths.length>0 && paths.length<=16);
    for (const path of paths) validate(domain,path);
  }
}
function random(seed) {
  let state=seed;
  return n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state*n/4294967296);};
}
function play(domain,seed,path,load) {
  validate(domain,path);
  assert(Number.isSafeInteger(seed) && seed>=0 && seed<=0xffffffff);
  const normal=create(domain,seed,load), interrupted=create(domain,seed,load);
  const trace=[],edges=[];
  let last='start',before=null;
  for(const action of path) {
    trace.push(action);
    try {
      if (action!=='reload') before=normal(action);
      const after=interrupted(action);
      if (before) {
        if(JSON.stringify(before)!==JSON.stringify(after))
          return {trace,edges,finding:'reload-divergence'};
      }
      // Preserve distinct transitions, not high-cardinality rewards or timestamps.
      const next=JSON.stringify(after.map(v=>typeof v==='number'?Math.sign(v):v));
      edges.push(last+'>'+action+'>'+next);
      last=next;
    } catch(e) {
      if(!e.finding) throw e;
      return {trace,edges,finding:e.finding};
    }
  }
  return {trace,edges,state:digest(before)};
}
// This is counterexample reduction in disposable simulations. No Playwright
// execution or release evidence is reused or retried here.
function reduce(domain,seed,result,load) {
  let path=result.trace;
  for(let i=path.length-1;i>=0 && path.length>1;i--){
    const next=path.filter((_,j)=>i!==j);
    if(play(domain,seed,next,load).finding===result.finding) path=next;
  }
  return path;
}
function search({domain,seed,policy,episodes,load,proposals=plans,deadline=Infinity}) {
  assert(policies.includes(policy) && Number.isSafeInteger(episodes) && episodes>0 && episodes<=4096);
  checkPlans(proposals);
  const choose=random(seed), alphabet=actions[domain],seen=new Set(),corpus=[[]];
  let completed=0,steps=0;
  for(let i=0;i<episodes;i++){
    if(performance.now()>=deadline) break;
    let path;
    if(policy==='script') path=alphabet.slice();
    if(policy==='proposal') path=proposals[domain][i%proposals[domain].length];
    if(policy==='random'||policy==='novelty'){
      path=policy==='novelty'?corpus[choose(corpus.length)].slice(0,10):[];
      while(path.length<12) path.push(alphabet[choose(alphabet.length)]);
    }
    const episodeSeed=(seed+i)>>>0;
    const result=play(domain,episodeSeed,path,load);
    steps+=result.trace.length;
    completed++;
    result.edges.forEach((edge,j)=>{
      if(!seen.has(edge) && policy==='novelty' && corpus.length<128) corpus.push(path.slice(0,j+1));
      seen.add(edge);
    });
    if(result.finding) {
      const minimal=reduce(domain,episodeSeed,result,load);
      const replay=play(domain,episodeSeed,minimal,load);
      return {domain,policy,completed,steps,edges:seen.size,finding:result.finding,seed:episodeSeed,
        path:result.trace,minimal,reproduced:replay.finding===result.finding};
    }
  }
  return {domain,policy,completed,steps,edges:seen.size,incomplete:completed!==episodes};
}
module.exports={search,play,reduce,checkPlans,policies,digest,plans};
