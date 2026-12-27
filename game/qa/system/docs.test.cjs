'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {validate,links,sections}=require('../docs.cjs');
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
test('Current topic guides accept exact evidence and reject drafts, old rules and fabricated paths',()=>{
  const row={...record.changes[0],guide:'systems/combat.md',beforeGuide:'02_GAMEPLAY.md'};
  const run=(changes={},oldGuide=before,newGuide=after+log,stale='')=>validate(scope,
    {...record,changes:[{...row,...changes}]},(file,old)=>{
      if(old)return file==='game/docs/02_GAMEPLAY.md'?oldGuide:'';
      if(file==='game/docs/world/movement.md')return stale;
      return newGuide;
    });
  run();
  run({after:before},before,before);
  for(const guide of ['systems/sql-mastery.md','world/movement.md','story/pilgrimage.md','artwork/characters.md']){
    verify({...record,changes:[{...row,guide,beforeGuide:undefined}]});
  }
  for(const guide of ['systems/README.md','systems/draft.md','systems/../02_GAMEPLAY.md','story/plan.md',
    'world/Movement.md','artwork/study.md','reference/architecture-decisions.md']){
    assert.throws(()=>run({guide}),/owning guide/);
    assert.throws(()=>run({beforeGuide:guide}),/owning guide/);
  }
  assert.throws(()=>run({beforeGuide:'01_ARCHITECTURE.md'}),/Previous rule/);
  assert.throws(()=>run({before:''}),/beforeGuide/);
  assert.throws(()=>run({},before,'## Planned changes\n'+after+log),/Current rule/);
  assert.throws(()=>run({},before,after),/dated decision/);
  assert.throws(()=>run({},before,after+log,before),/Obsolete wording remains in world/);
  assert.throws(()=>validate(scope,record,(file,old)=>old||file.endsWith('systems/inventory.md')?before:after+log),/Obsolete/);
});
test('Every registered topic has current rules, a dated decision, code, checks and a direct index entry',()=>{
  const docs=path.resolve(__dirname,'../../docs');
  const index=fs.readFileSync(path.join(docs,'README.md'),'utf8');
  for(const folder of ['systems','world','story','artwork']){
    const files=fs.readdirSync(path.join(docs,folder)).filter(file=>file.endsWith('.md') && file!=='README.md');
    assert(files.length,'Missing topics in '+folder);
    for(const file of files){
      const guide=folder+'/'+file;
      assert(index.includes(']('+guide+')'),'Unlisted owner '+guide);
      const md=fs.readFileSync(path.join(docs,guide),'utf8');
      const {active,log}=sections(md);
      assert.match(active,/\]\(\.\.\/\.\.\/src\//,guide);
      assert.match(active,/\]\(\.\.\/\.\.\/qa\//,guide);
      assert(log.some(line=>/^- \d{4}-\d\d-\d\d\b/.test(line)),'Missing dated decision '+guide);
      verify({...record,changes:[{...record.changes[0],guide}]});
    }
  }
});
test('Check links in historical plans, fit records and instructions outside game/docs',()=>{
  for(const source of ['game/docs/plans/old.md','game/docs/character-assets/measurements/fit.md','arttools/WHEN_ART_ARRIVES.md']){
    assert.throws(()=>links(new Set([source]),()=>'[missing](gone.md)'),/gone.md/);
  }
});
test('The guide index must reach every document, even in a self-contained group',()=>{
  const pages=new Map([['game/docs/README.md',''],['game/docs/a.md','[b](b.md)'],['game/docs/b.md','[a](a.md)']]);
  const run=()=>links(new Set(pages.keys()),f=>pages.get(f));
  assert.throws(run,/Unindexed document/);
  pages.set('game/docs/README.md','[a](a.md)');
  run();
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

test('Each module and topic needs a single discoverable owner and completed plans stay out of Git',()=>{
  const {index}=require('../docs.cjs');
  const guide='systems/travel.md',home='game/docs/README.md',map='game/docs/MODULES.md';
  const docs={
    [home]:'[Map](MODULES.md)\n| [Travel](systems/travel.md) | [Modules](MODULES.md#travel) |',
    [map]:'## Core\n[Guide](01_ARCHITECTURE.md) [Check](../qa/check.cjs) [Main](../src/main.js)\n'+
      '## Travel\n[Guide](systems/travel.md) [Check](../qa/check.cjs) [Go](../src/travel.js)',
    ['game/docs/'+guide]:'[Modules](../MODULES.md#travel)\n**Code** [Go](../../src/travel.js)\n**Checks** [QA](../../qa/check.cjs)'+log,
    'game/src/main.js':'','game/src/travel.js':''
  };
  function check(change){
    const next={...docs,...change};
    index(new Set(Object.keys(next)),f=>next[f],new Set([guide]));
  }
  check();
  for(const [change,reason] of [
    [{'game/docs/plans/draft.md':''},/temporary plan/],
    [{'game/src/extra.js':''},/Unindexed/],
    [{'game/docs/story/arrival.md':''},/Unregistered/],
    [{[home]:docs[home].split('\n')[0]},/Index the topic/],
    [{[map]:docs[map]+' [Again](../src/main.js)'},/duplicate module/],
    [{[map]:docs[map].replace('systems/travel.md','01_ARCHITECTURE.md')},/duplicate map owner/],
    [{['game/docs/'+guide]:'No references'},/dated decision/]
  ])assert.throws(()=>check(change),reason);
});

test('Survey thresholds match the final approach and door even on a longer flight',()=>{
  const {threshold}=require('../../docs/atlas/review-eight-walks.cjs');
  const b={id:'house',x:2,y:4,height:.75},m={x:1,y:0,outside:{x:1,y:1}};
  const test=knots=>threshold({door:b.id,knots},b,m,.45);
  const crossing=[[3,5,.45],[3,4,.75]];
  assert(test(crossing));
  assert(test([[3,7,0],[3,6,.225],...crossing]));
  assert(!test([[2,5,.45],[2,4,.75]]));
  assert(!test([...crossing,[3,3,.8]]));
  assert(!test([[3,5,.45],[3,4,.7]]));
});
