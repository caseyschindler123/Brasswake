'use strict';

// Check committed trees, including deletions. Development preview uses the staged tree.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const path=require('node:path');
const links=require('./links.cjs');
const dir='game/docs/';
const review=dir+'release-review.json';
const root=path.resolve(__dirname,'../..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
const guides=new Set(['01_ARCHITECTURE','02_GAMEPLAY','03_ART_STYLE','04_WRITING_STYLE','WORLD_ROUTES',
  'MOUNTAINS_AND_CAVES','DUNGEON_DESIGN','TOWN_DESIGN','STORY_BIBLE','CREATURE_ANIMATION',
  'systems/characters','systems/inventory','systems/equipment','systems/combat','systems/economy',
  'world/living-islands','world/living-channels','systems/living-fisheries','systems/professions','systems/fishing','systems/housing','systems/sql-mastery','systems/saves',
  'systems/menus','systems/audio','systems/law','systems/card-room',
  'world/movement','world/calendar','world/wilderness','world/settlements','world/dungeons',
  'story/pilgrimage','story/arrival','story/dojos','artwork/characters','artwork/field'
].map(n=>n+'.md'));
const current=file=>file.startsWith(dir)&&(guides.has(file.slice(dir.length))||
  /^game\/docs\/character-assets\/[\w/-]+\.md$/.test(file));
function inputs(tree){
  const rows=git('ls-tree','-rz',tree,'--','game','arttools/packed_manifest.json').split('\0').filter(Boolean);
  return new Map(rows.flatMap(row=>{
    const i=row.indexOf('\t'),file=row.slice(i+1);
    if(/^game\/(?:docs\/|qa\/|tools\/|[^/]+\.md$)/.test(file))return [];
    return [[file,row.slice(0,i)]];
  }));
}
function scope(base,head){
  const old=inputs(base),next=inputs(head);
  const files=[...new Set([...old.keys(),...next.keys()])].filter(f=>old.get(f)!==next.get(f)).sort();
  const fingerprint=createHash('sha256').update(JSON.stringify(files.map(f=>[f,next.get(f)]))).digest('hex');
  const paths=[...new Set(files.map(f=>f.startsWith('game/art/')?'game/art/':f))];
  return {live:base,inputs:fingerprint,paths};
}
const normalize=text=>text.replace(/\s+/g,' ').trim();
function sections(md){
  const body=[],active=[],log=[];
  let dest=body,fenced=false,future=0;
  for(const line of md.split(/\r?\n/)){
    if(/^\s*\x60\x60\x60/.test(line)){fenced=!fenced;continue;}
    if(fenced)continue;
    const heading=/^(#{1,6})\s+(.+)/.exec(line);
    if(heading){
      const depth=heading[1].length;
      if(depth<=2)dest=/^Decision log\b/i.test(heading[2])?log:body;
      if(depth<=future)future=0;
      if(!future&&/\b(planned|future work|deferred|not yet built)\b/i.test(heading[2]))future=depth;
      continue;
    }
    if(future)continue;
    dest.push(line);
    if(dest===body&&!/(?:^[\s*\-]*planned\b|\b(?:pending (?:deployment|publication|release)|not yet (?:shipped|implemented|released))\b)/i.test(line))active.push(line);
  }
  const clean=rows=>normalize(rows.join('\n').replace(/<!--[\s\S]*?-->/g,''));
  return {body:clean(body),active:clean(active),log};
}
function validate(scope,record,read){
  assert.equal(record.live,scope.live,'Stale review. Compare with the published revision.');
  assert.equal(record.inputs,scope.inputs,'Game inputs changed. Review the new diff and refresh the draft.');
  const uncovered=new Set(scope.paths);
  assert(Array.isArray(record.changes)&&record.changes.length,'Missing documentation review');
  for(const row of record.changes){
    const {paths,guide,before,after,why}=row;
    assert(Array.isArray(paths)&&paths.length,'Name the affected files');
    for(const f of paths){
      assert(scope.paths.includes(f),'Not a changed input: '+f);
      uncovered.delete(f);
    }
    assert(typeof guide==='string' && current(dir+guide),'Use an owning guide, not a plan or release log: '+guide);
    // A rule can move from the published guide to a new owner in this review.
    const {beforeGuide=guide}=row;
    assert(typeof beforeGuide==='string' && current(dir+beforeGuide),'Use an owning guide for the previous rule: '+beforeGuide);
    assert(beforeGuide===guide||before,'beforeGuide needs the previous rule');
    const file=dir+guide;
    const next=read(file,false);
    assert(next, 'Missing current guide '+guide);
    const a=sections(read(file,true)||''),b=sections(next);
    const previous=beforeGuide===guide?a:sections(read(dir+beforeGuide,true)||'');
    for(const [key,value] of Object.entries({before,after,why})){
      assert(typeof value==='string' && (value===''||normalize(value).length>=12) &&
        !/^(?:todo|tbd|placeholder|n\/a|fill in)\b/i.test(value.trim()),guide+' needs a specific '+key);
    }
    const old=normalize(before),now=normalize(after);
    assert(why.trim()&&(old||now),'Explain the change and cite an actual rule in '+guide);
    if(old)assert(previous.body.includes(old),'Previous rule not found in live '+beforeGuide+': '+old);
    if(now)assert(b.active.includes(now),'Current rule missing from '+guide+': '+now);
    if(old===now){
      console.log('Unchanged rule, review rationale:',guide,why);
      continue;
    }
    if(old)for(const owner of new Set([guide,beforeGuide,...guides])){
      const text=owner===guide?b:sections(read(dir+owner,false)||'');
      assert(!text.body.includes(old),'Obsolete wording remains in '+owner+': '+old);
    }
    if(now)assert(!a.body.includes(now)&&!previous.body.includes(now),'Cite the new wording in '+guide+': '+now);
    assert(b.log.some(line=>/^\s*[-*] *\*{0,2}\d{4}-\d\d-\d\d\b/.test(line)&&!a.log.includes(line)&&!previous.log.includes(line)),
      'Add the dated decision to '+guide);
    console.log('Reviewed',guide,why);
  }
  assert(!uncovered.size,'Unreviewed game files: '+[...uncovered].join(', '));
}

// The map is reviewed with the same staged or committed snapshot as the guides.
function index(files,read,registered=guides){
  if(files.has('game/src/bundle.json')||files.has(dir+'guides/README.md')){
    require('./guides.cjs').catalog(files,read);
  }
  const sources=new Set(),topics=new Set();
  const focused=/^(?:systems|world|story|artwork)\//;
  for(const file of files){
    assert(!/^(?:game\/docs\/plans\/|(?:.*\/)?(?:plan|build[-_]plan|plan_living_world)\.md$)/i.test(file),
      'Use the registered temporary plan path instead of '+file);
    if(file.startsWith('game/src/'))sources.add(file.slice(9));
    if(file.startsWith(dir)&&focused.test(file.slice(dir.length))&&file.endsWith('.md')){
      const topic=file.slice(dir.length);
      assert(registered.has(topic),'Unregistered topic '+topic);
      topics.add(topic);
    }
  }
  if(!sources.size&&!files.has(dir+'README.md')&&!topics.size)return;
  const home=read(dir+'README.md'),map=read(dir+'MODULES.md');
  assert(home.includes('](MODULES.md)')&&map,'Missing source map or index');
  for(const topic of registered)if(focused.test(topic))assert(topics.has(topic),'Missing topic '+topic);
  const remaining=new Set(['01_ARCHITECTURE.md',...topics]);
  for(const block of map.split(/^## /m).slice(1)){
    const anchor=block.split('\n')[0].trim().toLowerCase().replaceAll(' ','-');
    const owners=[...block.matchAll(/\[Guide\]\(([^)]+)\)/g)];
    const topic=owners[0]?.[1];
    assert(owners.length===1&&remaining.delete(topic),'Unknown or duplicate map owner '+topic);
    assert(/\[Check\]\(\.\.\/qa\/[^)]+\)/.test(block),'Missing check for '+topic);
    const modules=[...block.matchAll(/\]\(\.\.\/src\/([^)]+)\)/g)];
    assert(modules.length,'Empty module list for '+topic);
    for(const [,file] of modules)assert(sources.delete(file),'Missing or duplicate module '+file);
    if(!topics.has(topic))continue;
    const rows=home.split('\n').filter(l=>l.startsWith('|')&&l.includes(']('+topic+')'));
    assert(rows.length===1&&rows[0].includes('](MODULES.md#'+anchor+')'),'Index the topic once with its modules '+topic);
    const text=read(dir+topic);
    assert(text.includes('](../MODULES.md#'+anchor+')')&&
      /^\*\*Code\*\*.*\]\(\.\.\/\.\.\/src\//m.test(text)&&/^\*\*Checks\*\*.*\]\(\.\.\/\.\.\/qa\//m.test(text)&&
      /^## Decision log\s*[\s\S]*?^- \d{4}-\d\d-\d\d/m.test(text),'Missing module link, code, checks or dated decision in '+topic);
  }
  assert(!remaining.size,'Missing map owner '+[...remaining].join(', '));
  assert(!sources.size,'Unindexed source '+[...sources].join(', '));
}
function check(base,head='HEAD',draft=false,report=console.log){
  assert(/^[0-9a-f]{40}$/.test(base),'Expected the live commit');
  const start=Date.now();
  const diff=scope(base,head);
  if(draft){
    const {live,inputs,paths}=diff;
    const templates=require('./guides.cjs').suggest(paths,draft==='draft-dialogue');
    const evidence=require('./dialogue-review.cjs').draft(diff,templates,f=>git('show',head+':'+f));
    console.log(JSON.stringify({live,inputs,templates,...evidence,changes:[{paths,guide:'02_GAMEPLAY.md',before:'',after:'',why:''}]},null,2));
    return;
  }
  const tree=ref=>new Set(git('ls-tree','-rz','--name-only',ref).split('\0').filter(Boolean));
  const files=tree(head);
  const prior=tree(base);
  // One batch avoids starting a process for every linked page on Windows.
  const cache=new Map();
  const docs=[...files].filter(f=>f.endsWith('.md'));
  const batch=execFileSync('git',['cat-file','--batch'],{cwd:root,maxBuffer:64*1024*1024,
    input:docs.map(f=>head+':'+f+'\n').join('')});
  let pos=0;
  for(const f of docs){
    const eol=batch.indexOf(10,pos);
    const size=Number(batch.toString('ascii',pos,eol).split(' ')[2]);
    assert(Number.isSafeInteger(size),'Missing document '+f);
    cache.set(head+':'+f,batch.toString('utf8',eol+1,eol+size+1));
    pos=eol+size+2;
  }
  const read=(file,old=false)=>{
    if(!(old?prior:files).has(file))return '';
    const key=(old?base:head)+':'+file;
    if(!cache.has(key))cache.set(key,git('show',key));
    return cache.get(key);
  };
  const coverage='game/qa/journeys.json';
  if(prior.has(coverage)||files.has(coverage)){
    assert(files.has(coverage),'Missing player coverage record');
    const previous=prior.has(coverage)?JSON.parse(read(coverage,true)):{};
    const decisions=diff.paths.length&&files.has(review)?JSON.parse(read(review)).replacements:[];
    require('./coverage.cjs').verify(previous,JSON.parse(read(coverage)),decisions);
  }
  if(diff.paths.length){
    assert(files.has(review),'Missing '+review+'. Run node game/qa/docs.cjs draft and review the production diff.');
    assert(read(review).length<=65536,'Keep the rolling review under 64 KiB.');
    const record=JSON.parse(read(review));
    if(files.has('game/src/bundle.json')){
      require('./guides.cjs').choices(record.templates,files,read,diff.paths);
      require('./dialogue-review.cjs').check(diff,record,read);
    }
    validate(diff,record,read);
  }
  assert.equal(read('game/STYLE.md'),read(dir+'04_WRITING_STYLE.md'),'Keep the writing guide and game/STYLE.md identical');
  index(files,read);
  links(files,read);
  report('Documentation checked',docs.length,'Markdown files and',diff.paths.length,'input paths in',Date.now()-start,'ms');
}
module.exports={index,check,sections,scope,validate,links};
if(require.main===module)(async()=>{
  const [mode,sha]=process.argv.slice(2);
  assert(['draft','draft-dialogue','check','verify'].includes(mode));
  const base=sha||(await require('./package.cjs').live()).commit;
  check(base,mode==='verify'?'HEAD':git('write-tree').trim(),mode.startsWith('draft')&&mode);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
