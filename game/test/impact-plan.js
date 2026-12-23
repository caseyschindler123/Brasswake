const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {sourceTree, graph, coreOwners, root} = require('./impact-graph');
const {manifest, checkManifest} = require('./impact-assets');
const {ALL_SUITES, normalizeSuites} = require('./ui-suites');
const {PROFILES, SCENES} = require('./scope-policy');

const impactVersion = 1;
const domains = {
  architecture: {minor:true, scenes:['tallyport','interior','dungeon']},
  cartographyArt: {minor:true, scenes:['tallyport']},
  landscapeArt: {minor:true, scenes:['tallyport']},
  landscape: {core:['world'], suites:['smoke','scenes','npc-appearance','living-world','world-buildings','cartography']},
  worldViews: {core:['world'], suites:['smoke','scenes','living-world','world-buildings','venues','cartography']},
  audio: {core:['audio'], suites:['smoke','scenes','sound','music']},
  effects: {core:['effects'], suites:['smoke','scenes','sound','battle-risk']},
  cards: {core:['cards'], suites:['smoke','scenes','playability','venues','settlements']},
  capitalTournament: {core:['cards'], suites:['playability','venues','settlements','hosted-practice']},
  sql: {core:['engine','world'], suites:['smoke','scenes','query-feedback','playability','battle-risk','battle-boundaries','first-day','hosted-practice']},
  appearance: {core:['actors'], suites:['smoke','scenes','npc-appearance','worlds','arming','prologue','painted-release']},
  fishingSchools: {core:['actors','world'], suites:['smoke','skill-system','reid-lessons','journeys','cartography','world-travel']},
};
const modules = {
  artarchitecture:'architecture', artcartography:'cartographyArt', artlandscape:'landscapeArt',
  landscape:'landscape', scene_landscape:'landscape', building_view:'worldViews', building_cache:'worldViews',
  terrain_edges:'worldViews', service_places:'worldViews', scene_living:'worldViews',
  audio:'audio', effects:'effects', poker:'cards', casino:'cards', capital_poker:'capitalTournament',
  query_feedback:'sql', practice_answers:'sql', sqled:'sql', npc_appearance:'appearance', fishing_schools:'fishingSchools',
};
// Dependency changes can follow the reviewed workbench consumers. Direct edits
// to the shared editor itself still require the full gate.
const transitiveModules = {menu_sql_workbench:'sql'};
const assets = [
  [/^game\/art\/architecture\/(?:region-[1-8]|roof-deposits)\.webp$/i,'architecture'],
  [/^game\/art\/cartography\/(?:atlas|boards|props|regional)\.webp$/i,'cartographyArt'],
  [/^game\/art\/landscape\/(?:region-[1-8]|catalog-scenery)\.webp$/i,'landscapeArt'],
  [/^game\/art\/(?:mu|fx)\/[^/]+\.(?:mp3|wav|ogg)$/i,'audio'],
];
const registeredFixtures = /^game\/test\/browser\/[\w.-]+\.js$/;
// These helpers control boot, saved state or shared input across multiple domains.
const highRiskFixture = /\/(?:flow|movement|intro-helper|creation-helper|progression-fixture|offline-flow|battle-release|dungeons|ui\.spec|live\.spec)\.js$/;
const isGame = file => /^game\/(?:src|art|vendor)\//.test(file) || file === 'game/build.js';
const unique = arr => [...new Set(arr)].sort();
const allProfiles = () => PROFILES.slice();
// Compare complete committed files. Only the two private palette values and
// bounded table spacing may vary. No selector, rule, asset or behavior edits.
function tableStyleOnly(before, after) {
  const table = /^(\.roulette-table \{\n  --roulette-rule: )#[0-9a-f]{6}(;\n  --roulette-ink: )#[0-9a-f]{6}(;\n  display: grid;\n  gap: )[2-6]px (?:[6-9]|10)px;/m;
  const strip = css => css.replace(table,'$1color$2color$3space;');
  return before !== after && table.test(before) && table.test(after) && strip(before) === strip(after);
}
let workingGraph;
const defaultGraph = () => workingGraph ||= graph(sourceTree());

function impactPlan({files=[], changes=[], dependencyGraph=defaultGraph, forceReason, release, live} = {}) {
  files = unique([...files,...changes.map(change=>change.file)]);
  release ??= files.some(isGame);
  live ??= release;
  const systems = new Set(), reasons = new Set(), fullReasons = new Set();
  const coreGroups = new Set(), suites = new Set(), scenes = new Set();
  const indexes=changes.filter(change=>change.file===manifest);
  const repacked=indexes.length && indexes.every(change=>change.status==='M' && Array.isArray(change.repacked) &&
    change.repacked.length && change.repacked.every(f=>files.includes(f) && assets.some(([pattern])=>pattern.test(f))))
    ? unique(indexes.flatMap(change=>change.repacked)) : [];
  let severity = 'minor', browser = false;
  function major(reason) {
    severity = 'major';
    fullReasons.add(reason);
    reasons.add(reason);
  }
  function domain(name) {
    const policy = domains[name];
    if (!policy) throw Error('Unmapped domain '+name);
    systems.add(name);
    browser = true;
    if (!policy.minor && severity !== 'major') severity = 'moderate';
    for (const group of ['assets','build','protocol',...policy.core || []]) coreGroups.add(group);
    for (const suite of policy.suites || ['canary','scenes']) suites.add(suite);
    if (policy.scenes) policy.scenes.forEach(scene=>scenes.add(scene));
    else if (policy.suites?.includes('scenes')) SCENES.forEach(scene=>scenes.add(scene));
  }
  if (forceReason) major(forceReason);
  for (const {file,status} of changes) {
    if (!['A','M','?'].includes(status)) major('Removed, renamed, or uncertain path ('+status+'): '+file);
  }
  for (const file of files) {
    if (file===manifest && repacked.length) {
      reasons.add('Packed index changed only the sizes and hashes of the reviewed assets.');
      continue;
    }
    if (/\.md$/i.test(file) && !isGame(file)) { systems.add('documentation'); continue; }
    const asset = assets.find(([pattern])=>pattern.test(file));
    if (asset) {
      domain(asset[1]);
      if (file.toLowerCase()==='game/art/cartography/atlas.webp') scenes.add('grand-atlas');
      reasons.add('Decorative or audio asset: '+asset[1]);
      continue;
    }
    const stem = path.posix.basename(file,'.js');
    const source = file === 'game/src/'+stem+'.js' && Object.hasOwn(modules,stem);
    const fixture = registeredFixtures.test(file);
    if (source || (fixture && !highRiskFixture.test(file))) {
      try {
        const uses = dependencyGraph().impact(file);
        for (const id of uses.modules) domain(modules[id] ?? transitiveModules[id]);
        for (const group of uses.groups) coreGroups.add(group);
        if (fixture) {
          systems.add('browser-fixtures');
          browser = true;
          if (severity !== 'major') severity = 'moderate';
          suites.add('smoke');
          coreGroups.add('build');
          coreGroups.add('protocol');
          // The first-day module's long journeys live under their own registration.
          if (stem==='first-day') suites.add('journeys');
        }
        for (const suite of uses.suites) suites.add(suite);
        reasons.add(file+' → '+[...uses.modules,...uses.suites].join(', '));
        for (const edge of uses.integrations ?? []) reasons.add('Reviewed runtime integration: '+edge);
      } catch (err) { systems.add('unresolved-dependencies'); major(err.message); }
      continue;
    }
    const group = coreOwners.get(file);
    if (group && group !== 'protocol') {
      coreGroups.add(group);
      systems.add('core-tests');
      reasons.add(file+' → '+group);
      continue;
    }
    systems.add(fixture?'shared-browser':isGame(file)?'shared-game':'tooling-or-unmapped');
    major('Shared or unclassified change: '+file);
  }
  const messages = unique(reasons);
  if (severity === 'major') {
    const reason = forceReason || unique(fullReasons)[0];
    return {impactVersion, severity, systems:unique(systems), reasons:messages,
      reason, tier:'full', ui:true, core:true, release, live,
      coreGroups:['all'], suites:ALL_SUITES.slice(), profiles:allProfiles(), scenes:SCENES.slice(), sceneProfiles:allProfiles(), files};
  }
  if (browser && !suites.has('smoke')) suites.add('canary');
  if (!messages.length) messages.push(files.length?'Documentation only.':'No changed paths.');
  const reason=messages.length>3 ? messages[0]+' ('+messages.length+' scope records)' : messages.join(' | ');
  return {impactVersion, severity, systems:unique(systems), reasons:messages, reason,
    tier:browser?'focused':'none', ui:browser, core:coreGroups.size>0, release, live,
    coreGroups:coreGroups.size?unique(coreGroups):['protocol'], suites:suites.size?normalizeSuites([...suites]):[],
    profiles:allProfiles(), scenes:[...scenes], sceneProfiles:allProfiles(), files,...(repacked.length?{repacked}:{})};
}

function parseChanges(output) {
  const parts = output.split('\0');
  if (parts.pop() !== '' || parts.length%2) throw Error('Invalid Git name-status records.');
  const changes = [];
  for (let i=0;i<parts.length;i+=2) {
    if (!/^[AMDTUXB]$/.test(parts[i]) || !parts[i+1]) throw Error('Invalid Git change status.');
    changes.push({status:parts[i],file:parts[i+1]});
  }
  return changes;
}
function rangePlan(base,head,{cwd=root,full=false}={}) {
  const git = (...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:64*1024*1024,stdio:['ignore','pipe','pipe']});
  // Resolve only object IDs; never pass caller-controlled Git options or revision ranges.
  if (![base,head].every(sha=>/^[a-f0-9]{7,40}$/.test(sha||''))) throw Error('Use two Git commit IDs for --base and --head.');
  base = git('rev-parse','--verify',base+'^{commit}').trim();
  head = git('rev-parse','--verify',head+'^{commit}').trim();
  const changes = parseChanges(git('diff','--no-renames','--name-status','-z',base,head,'--'));
  checkManifest(changes,file=>git('show',base+':'+file),file=>git('show',head+':'+file));
  const runtime = changes.filter(c=>!c.file.endsWith('.md') || isGame(c.file));
  const policyFile = 'game/test/everyday-config.json';
  if (!full && runtime.length && git('ls-tree',head,'--',policyFile).trim()) {
    const policy = JSON.parse(git('show',head+':'+policyFile));
    const mapPath = 'game/test/everyday-neighbours.json';
    const map = git('ls-tree',head,'--',mapPath).trim() ? JSON.parse(git('show',head+':'+mapPath))
      : {version:1,source:null,files:{},misses:{}};
    if (map.version !== 1 || !map.files || !map.misses) throw Error('Unrecognized neighbour map schema.');
    const patch = git('diff','--no-renames','--no-ext-diff','--unified=5',base,head,'--','game/src/*.js',
      'game/src/*.ts','game/src/*.mjs','game/src/*.html','game/build.js');
    let tree;
    const plan = impactPlan({changes,dependencyGraph:()=>tree ||= graph(sourceTree(head,cwd)),release:false,live:false});
    const audit = require('./browser-fixture-audit').auditRange(base,head,cwd);
    const owners = [...audit.families.flatMap(f=>f.cases.map(c=>c.file)),
      ...[...audit.controls,...audit.fixtures].flatMap(f=>f.casesIn)];
    const read=(side,file)=>{
      const ref=side==='base'?base:head;
      return git('ls-tree',ref,'--',file).trim()?git('show',ref+':'+file):'';
    };
    const selection = require('./everyday').select({...plan,base},{patch,map,policy,owners,read,current:map.source===base});
    return {...selection,base,candidate:head};
  }
  const css = 'game/src/menu_roulette.css';
  if (!full && runtime.length === 1 && runtime[0].file === css && runtime[0].status === 'M' &&
      [base,head].every(sha=>git('ls-tree',sha,'--',css).startsWith('100644 blob ')) &&
      tableStyleOnly(git('show',base+':'+css),git('show',head+':'+css))) {
    const reason = 'Only the roulette table palette or bounded gap changed. Exercise the three dealers and all table controls.';
    return {impactVersion, severity:'minor', systems:['roulette-presentation'], reasons:[reason], reason,
      tier:'focused', ui:true, core:true, release:false, live:false, base, candidate:head,
      coreGroups:['assets','build','cards','protocol'], profiles:allProfiles(), sceneProfiles:allProfiles(),
      scenes:[], suites:normalizeSuites(['canary','settlements']), files:unique(changes.map(c=>c.file))};
  }
  let exactGraph;
  const plan = impactPlan({changes,dependencyGraph:()=>exactGraph ||= graph(sourceTree(head,cwd)),
    forceReason:full?'Complete verification requested.':undefined,release:false,live:false});
  return {...plan,base,candidate:head};
}
if (require.main === module) {
  const args=process.argv.slice(2);
  if (args[0]!=='--base'||args[2]!=='--head'||!(args.length===4 || (args.length===5 && args[4]==='--full')))
    throw Error('Usage: node test/impact-plan.js --base <SHA> --head <SHA> [--full]');
  console.log(JSON.stringify(rangePlan(args[1],args[3],{full:args.length===5}),null,2));
}
module.exports={impactVersion,impactPlan,rangePlan,parseChanges,isGame,tableStyleOnly};
