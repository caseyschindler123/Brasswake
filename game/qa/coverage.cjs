'use strict';
const assert=require('node:assert/strict');
const {profiles,cases,select}=require('./browser.cjs');

// Include all modes independently. Moving a regular check to the extended
// suite or a hosted check to localhost is a loss of coverage too.
function inventory(list=cases()){
  const rows={};
  for(const device of profiles){
    for(const [name,scope] of Object.entries({regular:{},full:{deep:true},public:{hosted:true}})){
      const key=device+'/'+name;
      rows[key]=select(list,device,scope).map(c=>c.name).sort();
    }
  }
  return rows;
}
function verify(previous,current,decisions=[]){
  const losses=[];
  for(const [group,names] of Object.entries(previous)){
    for(const name of names)if(!current[group]?.includes(name))losses.push(group+'/'+name);
  }
  const replacements=new Set();
  for(const row of decisions){
    assert(losses.includes(row.removed)&&!replacements.has(row.removed),'Unexpected coverage exception');
    const [profile,mode]=row.removed.split('/');
    assert(current[profile+'/'+mode]?.includes(row.replacement),'Missing replacement in same profile and mode');
    assert(typeof row.decision==='string'&&/^\d{4}-\d\d-\d\d .{24,}$/.test(row.decision),
      'Document the explicit decision and the replacement behavior');
    replacements.add(row.removed);
  }
  for(const loss of losses)assert(replacements.has(loss),'Lost player coverage since live: '+loss);
}
module.exports={inventory,verify};
if(require.main===module)process.stdout.write(JSON.stringify(inventory(),null,2)+'\n');
