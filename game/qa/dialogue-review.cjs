'use strict';
// The release owner checks the private report. Public aliases distinguish roles,
// but cannot authenticate an agent or judge the writing.
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const coverage='game/docs/STORY_COVERAGE.md';
const context=['04_WRITING_STYLE.md','CHARACTER_PERSONALITIES.md','STORY_BIBLE.md',
  'WRITING_EXAMPLES.md','pilgrimage/CONTINUITY.md'].map(f=>'game/docs/'+f);
function revision(diff,read){
  const digest=createHash('sha256').update(JSON.stringify([diff.live,diff.inputs]));
  for(const file of context)digest.update(JSON.stringify([file,read(file)]));
  return digest.digest('hex');
}
function required(diff,templates){
  if(templates.some(t=>t.guide==='dialogue'))return 'review';
  // New scripts and shared hosts can contain conversations outside known modules.
  if(diff.paths.some(p=>/\.(?:[cm]?[jt]sx?|json|html?|txt|csv|ya?ml)$/i.test(p)))return 'screen';
  return 'none';
}
function draft(diff,templates,read){
  switch(required(diff,templates)){
    case 'none':return {};
    case 'screen':return {dialogue:{revision:revision(diff,read),unaffected:''}};
    case 'review':return {dialogue:{revision:revision(diff,read),writers:[],reviewer:'',
      verdict:'',authority:'',coverage:'',reading:'',play:''}};
  }
}
function detail(s,label){
  assert(typeof s==='string'&&s.trim().length>=12&&
    !/\b(?:todo|tbd|placeholder|unresolved|undecided|unclear|pending|fill in)\b|<[^>]+>/i.test(s),
    'Complete dialogue '+label);
}
function check(diff,record,read){
  const kind=required(diff,record.templates);
  const r=record.dialogue;
  if(kind==='none'&&r===undefined)return;
  assert(r&&typeof r==='object'&&!Array.isArray(r),'Check dialogue impact before release');
  if(kind!=='review'){
    assert.deepEqual(Object.keys(r).sort(),['revision','unaffected'],'Choose the dialogue template and request an independent reading');
    assert.equal(r.revision,revision(diff,read),'Recheck dialogue impact on the new revision');
    detail(r.unaffected,'impact explanation');
    return;
  }
  assert(!Object.hasOwn(r,'unaffected'),'A dialogue template requires independent review');
  assert.equal(r.revision,revision(diff,read),'Stale dialogue review. Have the reader check the final revision.');
  assert(Array.isArray(r.writers)&&r.writers.length,'Identify the dialogue writers');
  const roles=[...r.writers,r.reviewer];
  for(const role of roles)assert(typeof role==='string'&&/^[a-z][a-z0-9-]{1,31}$/.test(role)&&
    !/^(?:none|tbd|todo|unknown|pending)$/.test(role),'Use short lowercase role aliases');
  assert.equal(new Set(roles).size,roles.length,'The independent reader cannot be a writer');
  assert.equal(r.verdict,'approved','Resolve findings and get independent approval');
  assert(['routine','confirmed'].includes(r.authority),'Resolve narrative authority with Casey');
  detail(r.reading,'reading and findings');
  detail(r.play,'play evidence');
  assert.notEqual(r.play.trim(),r.reading.trim(),'Separate play and independent reading');
  detail(r.coverage,'coverage entry');
  const normalize=s=>s.replace(/\s+/g,' ').trim();
  const quote=normalize(r.coverage);
  assert(normalize(read(coverage)).includes(quote)&&!normalize(read(coverage,true)).includes(quote),
    'Cite new scene and route evidence in '+coverage);
}
module.exports={draft,check};
