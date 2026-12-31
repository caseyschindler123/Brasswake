'use strict';
// Read the same Markdown agents use. Never create a tracked project plan.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const dir='game/docs/guides/';
const home=dir+'README.md';
const owners={
  dialogue:'story/pilgrimage',menus:'systems/menus',equipment:'systems/equipment',npcs:'world/settlements',
  creatures:'world/wilderness',buildings:'world/settlements',quests:'story/pilgrimage',assets:'ARTWORK'
};
const names=Object.keys(owners);
// Only direct template edits have an unambiguous owner. Callers such as game.js
// span several systems. Leave them for the release owner to resolve.
const patterns={
  'pilgrimage_campaign_towns.js':'dialogue','story/prologue.js':'dialogue',
  'town_dialogue.js':'dialogue','pilgrimage_campaign_text.js':'dialogue',
  'pilgrimage_campaign_scenes.js':'dialogue','story/ilva_text.js':'dialogue',
  'story/ilva_story.js':'dialogue','interface/menu_dialogue.js':'dialogue',
  'interface/menu_market.js':'menus','interface/menu_shop.js':'menus',
  'interface/menu_market_host.js':'menus','interface/menu_shop_host.js':'menus',
  'interface/menu_components.js':'menus','interface/menu_components.css':'menus',
  'interface/menu_trade.js':'menus','interface/menu_bag.js':'menus',
  'interface/menu_quickbar.js':'menus','menu_activity_loot.js':'menus','scene_estates.js':'assets',
  'interface/menu_shell.js':'menus','interface/menu_registry.js':'menus',
  'equipment_rules.js':'equipment','painted_gear.js':'assets',
  'npc_appearance.js':'npcs',
  'creatures/wilderness_population.js':'creatures','combat/creature_loot.js':'creatures',
  'landmark_footprints.js':'buildings','quests.js':'quests',
  'scene_kell.js':'npcs','wilderness_species.js':'creatures',
  'tallyport_plan.js':'buildings','town_quests.js':'quests'
};
function suggest(paths,includeDialogue=false){
  const chosen=new Map();
  for(const example of paths){
    if(!example.startsWith('game/src/'))continue;
    const guide=patterns[example.slice('game/src/'.length)];
    if(typeof guide==='string'&&!chosen.has(guide))chosen.set(guide,{guide,example,reason:''});
  }
  if(!chosen.has('dialogue')&&paths.some(p=>/^game\/src\/.*\bdialog(?:ue)?\b/i.test(p.replaceAll('_','-')))){
    chosen.set('dialogue',{guide:'dialogue',example:'game/src/town_dialogue.js',reason:''});
  }
  if(includeDialogue&&!chosen.has('dialogue'))chosen.set('dialogue',{guide:'dialogue',example:'',reason:''});
  return chosen.size?[...chosen.values()]:[{guide:'',example:'',reason:''}];
}
const headings=['Choose a starting point','Worked example','Template','Verification','Decision log'];
const file=name=>dir+name+'.md';

function template(name,md){
  assert(Object.hasOwn(owners,name),'Unknown guide '+name);
  const parts=md.split(/^## /m);
  const sections=parts.slice(1).map(s=>s.split('\n')[0].trim());
  assert.deepEqual(sections,headings,'Missing or reordered section in '+name);
  assert(parts[0].includes('](README.md)')&&parts[0].includes('](../'+owners[name]+'.md'),
    'Link the catalog and owner in '+name);
  assert(/\]\(\.\.\/\.\.\/src\//.test(parts[1]+parts[2])&&
    /\]\(\.\.\/\.\.\/qa\//.test(parts[4]),'Link an implementation and verification in '+name);
  assert(/^- \d{4}-\d\d-\d\d\. .+/m.test(parts[5]),'Missing decision in '+name);
  const blocks=[...parts[3].matchAll(/^\x60{3}text\r?\n([\s\S]*?)^\x60{3}\s*$/gm)];
  assert.equal(blocks.length,1,'Supply one reusable checklist in '+name);
  const lines=blocks[0][1].trim().split(/\r?\n/);
  assert(lines.length>=5&&lines.every(l=>/^\[ \] .+<[^>]+>/.test(l))&&new Set(lines).size===lines.length,
    'Use distinct fill-in steps in '+name);
  return lines.join('\n');
}

function examples(md){
  const text=md.split('## Choose a starting point')[1].split('## Template')[0];
  const links=[...text.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)];
  return new Set(links.map(m=>path.posix.join(dir,m[1])));
}
function catalog(files,read){
  const contents=read(home);
  assert(read('game/docs/README.md').includes('](guides/README.md)'),'Link the development guides from the main index');
  const expected=new Set([home,...names.map(file)]);
  for(const f of files)if(f.startsWith(dir)&&f.endsWith('.md'))assert(expected.delete(f),'Unregistered guide '+f);
  assert.equal(expected.size,0,'Missing guides '+[...expected].join(', '));
  for(const name of names){
    assert(contents.includes(']('+name+'.md)'),'Catalog missing '+name);
    const md=read(file(name));
    template(name,md);
    const linked=examples(md);
    for(const [source,owner] of Object.entries(patterns)){
      if(name===owner)assert(linked.has('game/src/'+source),'Refresh the example link for '+source);
    }
  }
}

// Production changes have one short choice per pattern, even if several files share it.
// The reviewer must decide suitability and confirm any user decision privately.
function choices(rows,files,read,paths=[]){
  assert(Array.isArray(rows)&&rows.length,'Select existing templates first. Ask Casey when unclear.');
  const seen=new Set();
  for(const {guide} of suggest(paths)){
    if(guide)assert(rows.some(row=>row?.guide===guide),'Review the affected '+guide+' template');
  }
  for(const {guide,example,reason} of rows){
    assert(typeof reason==='string'&&reason.trim().length>=12&&
      !/\b(?:todo|tbd|placeholder|unresolved|undecided|unclear|ask Casey|pending decision|fill in)\b/i.test(reason),'Explain the template decision');
    if(guide==='none'){
      assert(rows.length===1&&example==='','Use none alone for unrelated changes');
      continue;
    }
    assert(Object.hasOwn(owners,guide),'Choose a known guide. Ask Casey when unclear.');
    assert(typeof example==='string'&&/^(game\/(?:src|docs|tools)\/|arttools\/)[\w./-]+$/.test(example)&&
      files.has(example)&&!example.includes('..'),'Missing existing example for '+guide);
    assert(examples(read(file(guide))).has(example),'Use a reference linked by '+guide);
    assert(!seen.has(guide+':'+example),'Repeated template choice');
    seen.add(guide+':'+example);
  }
}

function print(args,read){
  if(!args.length)return 'Select the closest existing example in '+home+
    '. If unclear, ask Casey before building or releasing.\nAvailable guides: '+names.join(', ');
  return [...new Set(args)].map(name=>{
    assert(Object.hasOwn(owners,name),'Unknown guide. Choose '+names.join(', '));
    const md=read(file(name));
    const steps=template(name,md);
    return [md.split('\n')[0],file(name),md.split('## Choose a starting point')[1].split('## Worked example')[0].trim(),
      '[ ] Existing template <linked file and example>. Why it fits <reason>. Ask Casey if unclear.',steps].join('\n\n');
  }).join('\n\n');
}
module.exports={catalog,template,choices,print,names,suggest};
if(require.main===module){
  try{console.log(print(process.argv.slice(2),f=>fs.readFileSync(path.join(__dirname,'../..',f),'utf8')));}
  catch(e){console.error(e.message);process.exitCode=1;}
}
