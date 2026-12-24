const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {isBuiltin} = require('node:module');
const {MODULES} = require('./ui-suites');
const {entries, names:groupNames} = require('./core-inventory');
const root = path.resolve(__dirname, '../..');
const browser = 'game/test/browser/';
const coreOwners = new Map(entries.flatMap(([,args],i)=>args.filter(arg=>arg.startsWith('test/'))
  .map(arg=>['game/'+arg,groupNames[i]])));

// Read code and filenames only. A range can be inspected without checking out its art
// or accidentally analyzing the caller's working copy in place of the requested head.
function sourceTree(ref, cwd = root) {
  const git = (args, opts = {}) => execFileSync('git', args,
    {cwd, encoding:'utf8', maxBuffer:64 * 1024 * 1024, ...opts});
  const code = new Map();
  if (!ref) {
    const files = git(['ls-files','--cached','--others','--exclude-standard','-z','--','game']).split('\0').filter(Boolean);
    for (const f of files.filter(isGraphSource)) {
      if (!fs.existsSync(path.join(cwd,f))) throw Error('Dependency source unavailable in working tree: '+f);
      code.set(f,fs.readFileSync(path.join(cwd,f),'utf8'));
    }
    return {code, paths:new Set(files)};
  }
  const rows = git(['ls-tree','-rz',ref,'--','game']).split('\0').filter(Boolean).map(row => {
    const tab = row.indexOf('\t');
    return {file:row.slice(tab+1), oid:row.slice(0,tab).split(' ')[2]};
  });
  const sources = rows.filter(row => isGraphSource(row.file));
  if (sources.length) {
    const blobs = git(['cat-file','--batch'], {encoding:null,input:sources.map(row=>row.oid+'\n').join('')});
    let offset = 0;
    for (const {file,oid} of sources) {
      const end = blobs.indexOf(10,offset);
      const [hash,type,size] = blobs.toString('ascii',offset,end).split(' ');
      if (hash !== oid || type !== 'blob' || !/^\d+$/.test(size)) throw Error('Could not read '+file);
      offset = end + 1 + Number(size);
      code.set(file,blobs.toString('utf8',end+1,offset));
      offset++;
    }
  }
  return {code, paths:new Set(rows.map(row=>row.file))};
}
function isGraphSource(file) {
  return /^game\/(?:src\/[^/]+\.js|test\/.+\.(?:js|cjs))$/.test(file);
}

// The game links scripts as global modules. These are the reviewed producer
// symbols and terminal consumers covered by the domain suites. A new consumer
// outside this map is an unknown boundary and requests the entire gate.
// A consumer which is also a listed producer is followed transitively.
const bindings = {
  poker:['Poker', 'capital_poker game practice_scenarios interiors menu_activity_games scene_regional_diagonal scene_tallyport_architecture scene_tallyport_layout scene_venues tallyport_plan'],
  capital_poker:['CapitalPoker','game practice_scenarios scene_venues'],
  casino:['House','dungeon_plans_halls game interiors regional_walks scene_cartography scene_venues tallyport_plan town_dialogue town_quests'],
  query_feedback:['QueryFeedback','game menu_activity_loot menu_sql_workbench practice_answers'],
  practice_answers:['PracticeAnswers','game'],
  sqled:['SqlEd','game menu_sql_workbench'],
  menu_sql_workbench:['MenuSqlWorkbench','game menu_activity_combat menu_activity_games pilgrimage_play'],
  effects:['Effects','audio game scene_b'],
  audio:['Sound','game'],
  npc_appearance:['NpcAppearance','game scene_b scene_regional_diagonal scene_regional_interiors scene_tallyport_architecture scene_venues'],
  landscape:['Landscape','northern_biomes scene_b scene_landscape scene_environment'],
  building_view:['BuildingView','scene_living scene_venues scene_world'],
  building_cache:['BuildingCache','scene_world'],
  terrain_edges:['TerrainEdges','scene_b scene_regional_grade scene_tallyport_harbour'],
  service_places:['ServicePlaces','cartography_screen game scene_cartography scene_services scene_tallyport_view'],
  fishing_schools:['FishingSchools','game'],
  artarchitecture:['ArchitectureArt','scene_a scene_regional_diagonal scene_world'],
  artcartography:['CartographyArt','scene_a scene_b scene_cartography scene_world'],
  artlandscape:['LandscapeArt','scene_a scene_landscape'],
};
// Register the checks for specific presentation consumers. Changes to
// these consumers themselves still follow their own scope rules.
const terminalCoverage = {
  'landscape:scene_environment': {suites: ['world-expansion'], groups: ['actors']},
  'menu_sql_workbench:game': {suites: ['first-day', 'reid-lessons', 'profession-curriculum', 'dungeons'], groups: []},
  'menu_sql_workbench:menu_activity_combat': {suites: ['live-combat'], groups: []},
  'menu_sql_workbench:pilgrimage_play': {suites: ['first-day', 'prologue', 'level-progression', 'world-buildings'], groups: ['engine', 'world']},
  'menu_sql_workbench:menu_activity_games': {suites: ['venues'], groups: ['cards']},
  'query_feedback:menu_activity_loot': {suites: ['live-combat'], groups: []},
};

// Relative runtime imports for these scoped producers are reviewed alongside
// their global bindings. New integrations need an explicit coverage decision.
const runtimeImports = {
  menu_sql_workbench:['query_feedback','sqled'],
  capital_poker:['poker'], practice_answers:['query_feedback'], landscape:['northern_biomes'],
  npc_appearance:['character_profiles','painted_character_view'], fishing_schools:['geography','personal_boats'],
};

function imports(file, source, paths) {
  const deps = new Set();
  // ui.spec is a deliberate dispatcher. Its dynamic require is constrained to
  // MODULES; each module below is treated as its own test-registration root.
  if (file === browser+'ui.spec.js') source = source.replace("for (const name of MODULES) if (selected.has(name)) require('./' + name);",'');
  if (/(?:\b(?:const|let|var)\s+\w+\s*=\s*(?:module\.)?require\b(?!\s*\()|\brequire\s*\/\*|\bmodule\s*\[\s*['"]require['"])/.test(source))
    throw Error('Indirect module loading in '+file);
  for (const match of source.matchAll(/\brequire\s*\(\s*([^)]*)\)|(?<![\w.$'"\x60])import\s*(?:\(|[{*'"]|[\w$]+\s*(?:from\s*['"]|,))/g)) {
    const spec = /^\s*(['"])([^'"]+)\1\s*$/.exec(match[1] || '');
    if (!spec) throw Error('Dynamic or unresolved import in '+file);
    const name = spec[2];
    if (isBuiltin(name) || ['@playwright/test','playwright','playwright-core/lib/utilsBundle','sql.js','../node_modules/sql.js/dist/sql-asm.js'].includes(name)) continue;
    if (!name.startsWith('.')) throw Error('Unmapped package in '+file+': '+name);
    const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), name));
    const resolved = [base,base+'.js',base+'.json',base+'/index.js'].find(f=>paths.has(f));
    if (!resolved) throw Error('Missing dependency in '+file+': '+name);
    deps.add(resolved);
  }
  return deps;
}
function graph(tree) {
  const reverse = new Map(), boundary = new Map(), names = Object.keys(bindings);
  let browserError, runtimeError;
  function link(input,consumer) {
    if (!reverse.has(input)) reverse.set(input,new Set());
    reverse.get(input).add(consumer);
  }
  for (const [file,source] of tree.code) {
    const fixture = file.startsWith(browser);
    const runtime = file.startsWith('game/src/');
    const stem=path.posix.basename(file,'.js');
    try {
      for (const input of imports(file,source,tree.paths)) {
        if (runtime && bindings[stem] && !(runtimeImports[stem]||[]).includes(path.posix.basename(input,'.js')))
          throw Error('Unreviewed dependency '+input+' in '+file);
        link(input,file);
      }
      if (runtime && bindings[stem] && /\b(?:eval\s*\(|new\s+Function\s*\(|(?:window|globalThis)\s*\[)/.test(source))
        throw Error('Dynamic runtime boundary in '+file);
    } catch (err) {
      boundary.set(file,err.message);
      if (fixture) browserError = err.message;
      if (runtime) runtimeError = err.message;
    }
    if (runtime) {
      // Settings gets preferences from the reviewed game adapter. The Sound group
      // label is display copy. Keep direct global references in this view visible.
      const references = file === 'game/src/menu_session_views.js'
        ? source.replace("{ id: 'sound', label: 'Sound' }", '{}')
        : source;
      for (const name of names) {
        const key = 'game/src/'+name+'.js';
        if (file !== key && new RegExp('\\b'+bindings[name][0]+'\\b').test(references)) link(key,file);
      }
    }
  }
  function impact(file) {
    if (browserError) throw Error(browserError);
    if (file.startsWith('game/src/') && runtimeError) throw Error(runtimeError);
    const seen = new Set(), active = new Set(), suites = new Set(), modules = new Set(), groups = new Set(), integrations = new Set();
    function walk(node) {
      if (active.has(node)) throw Error('Dependency cycle at '+node);
      if (seen.has(node)) return;
      if (boundary.has(node)) throw Error(boundary.get(node));
      if (!tree.code.has(node)) throw Error('Missing module '+node);
      active.add(node);
      const fixture = node.startsWith(browser);
      const stem = path.posix.basename(node,'.js');
      if (fixture) {
        if (MODULES.includes(stem)) suites.add(stem);
        if (stem==='story-flow.spec') suites.add('first-day');
        if (stem==='live.spec' || stem==='ui.spec') throw Error('Shared browser entry consumes '+file);
      } else if (node.startsWith('game/src/')) modules.add(stem);
      else if (coreOwners.has(node)) groups.add(coreOwners.get(node));
      for (const dest of reverse.get(node) || []) {
        // ui.spec's supplemental cartography registration is owned by cartography.
        if (node===browser+'cartography.js' && dest===browser+'ui.spec.js') continue;
        if (dest.startsWith('game/src/')) {
          const target=path.posix.basename(dest,'.js');
          if (!bindings[stem]?.[1].split(' ').includes(target)) throw Error('Unreviewed consumer '+dest+' of '+node);
          const integration = terminalCoverage[stem+':'+target];
          if (integration) {
            integrations.add(stem+' → '+target);
            for (const suite of integration.suites) suites.add(suite);
            for (const group of integration.groups) groups.add(group);
          }
          if (!bindings[target]) continue;
        }
        walk(dest);
      }
      active.delete(node);
      seen.add(node);
    }
    walk(file);
    if (file.startsWith(browser) && !suites.size) throw Error('No registered browser consumer of '+file);
    return {suites:[...suites], modules:[...modules], groups:[...groups], integrations:[...integrations]};
  }
  return {impact};
}
module.exports = {sourceTree, graph, imports, bindings, coreOwners, root};
