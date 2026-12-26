'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {validate,links}=require('../docs.cjs');
const paths=['game/src/calendar.js','game/src/competition.js'];
const scope={paths,live:'a'.repeat(40),inputs:'b'.repeat(64)};
const before='Enter on the first day of a season.';
const after='Enter on days two, five and eight.';
const record={live:scope.live,inputs:scope.inputs,changes:[{
  paths,guide:'02_GAMEPLAY.md',before,after,why:'The grounds now follow the seasonal calendar.'
}]};
const log='\n## Decision log\n- 2026-12-25. Change the official entry days.';
function verify(review=record,old=before,next=after+log){
  validate(scope,review,(_,previous)=>previous?old:next);
}
test('Replacement, addition, retirement and restoration each require concrete rule evidence',()=>{
  verify();
  const add=structuredClone(record);
  add.changes[0].before='';
  verify(add,'',after+log);
  const retire=structuredClone(record);
  retire.changes[0].after='';
  verify(retire,before,'## Registration\n'+log);
  const repair=structuredClone(record);
  repair.changes[0].after=before;
  repair.changes[0].why='Restore the existing entry date after a calendar conversion error.';
  verify(repair,before,before);
  assert.throws(()=>verify(repair,before,after),/Current rule/);
  assert.throws(()=>verify(retire,before,before+log),/Obsolete/);
});
test('Block stale evidence, unrelated edits, missing paths and claims buried in plans or history',()=>{
  for(const change of [
    r=>r.live='c'.repeat(40), r=>r.inputs='c'.repeat(64), r=>r.changes[0].paths.pop(),
    r=>r.changes[0].paths.push('game/src/other.js'), r=>r.changes[0].guide='plans/plan.md',
    r=>r.changes[0].guide='RELEASE_HISTORY.md',r=>r.changes[0].why='TODO'
  ]){
    const r=structuredClone(record);change(r);
    assert.throws(()=>verify(r));
  }
  assert.throws(()=>verify(record,before,before+'\n'+after+log),/Obsolete/);
  assert.throws(()=>verify(record,before,after),/dated decision/);
  assert.throws(()=>verify(record,before,log+'\n'+after),/Current rule/);
  assert.throws(()=>verify(record,before,'## 13. Planned, not built\n'+after+log),/Current rule/);
  assert.throws(()=>verify(record,before,'### Seasonal entry (planned)\n'+after+log),/Current rule/);
  assert.throws(()=>verify(record,before,'- **Planned entry update.** '+after+log),/Current rule/);
  assert.throws(()=>verify(record,before,'Planned locally. '+after+log),/Current rule/);
  assert.throws(()=>validate(scope,record,(f,old)=>old||f.endsWith('WORLD_ROUTES.md')?before:after+log),/Obsolete/);
  assert.throws(()=>verify(record,before,'<!-- '+after+' -->'+log),/Current rule/);
  assert.throws(()=>verify(record,before,'A shop now carries herbs.'+log),/Current rule/);
  verify(record,before,after+log+'\nPreviously '+before);
});
test('Check links in historical plans, fit records and instructions outside game/docs',()=>{
  for(const source of ['game/docs/plans/old.md','game/docs/character-assets/measurements/fit.md','arttools/WHEN_ART_ARRIVES.md']){
    assert.throws(()=>links(new Set([source]),()=>'[missing](gone.md)'),/gone.md/);
  }
});
test('An existing guide cannot silently link to a removed page or heading',()=>{
  const source='game/docs/README.md';
  const pages=new Set([source,'game/docs/guide.md']);
  const run=to=>links(pages,f=>f===source?'[guide]('+to+')':'## An entry window');
  run('guide.md#an-entry-window');
  assert.throws(()=>run('guide.md#old-route'),/old-route/);
  assert.throws(()=>run('retired.md'),/retired.md/);
});
test('Review and delivery both require documentation before their expensive or publishing jobs',()=>{
  const yaml=require('yaml');
  for(const [name,job] of [['examine','pin'],['deliver','prepare']]){
    const file=path.resolve(__dirname,'../../../.github/workflows/'+name+'.yml');
    const jobs=yaml.parse(fs.readFileSync(file,'utf8')).jobs;
    const step=jobs[job].steps.find(s=>s.run?.includes('node game/qa/docs.cjs verify "$BW_BASE"'));
    assert(step&&!step['continue-on-error']);
    if(job==='pin')assert.equal(step.if,"steps.mode.outputs.mode == 'release'");
    else assert(!step.if);
    assert.equal(jobs[job==='pin'?'play':'publish'].needs,job);
  }
});
