const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {execFileSync} = require('node:child_process');
const {impactPlan, rangePlan, parseChanges} = require('./impact-plan');
const {graph, sourceTree} = require('./impact-graph');
const {browserShards} = require('./select-tests');
const {ALL_SUITES, validSelection} = require('./ui-suites');
const {PROFILES, SCENES} = require('./scope-policy');
const plan = (...files) => impactPlan({files});
function full(p) {
  assert.equal(p.severity,'major');
  assert.equal(p.tier,'full');
  assert.deepEqual(p.coreGroups,['all']);
  assert.deepEqual(p.suites,ALL_SUITES);
  assert.deepEqual(p.profiles,PROFILES);
  assert.deepEqual(p.scenes,SCENES);
  assert.deepEqual(browserShards(p),[1,2,3,4]);
  assert.equal(validSelection(p),true);
}
test('landscape hash covers seasonal foliage and retains full fallback for other consumers',()=>{
  const file='game/src/landscape.js';
  const reviewed=plan(file);
  assert.equal(reviewed.tier,'focused');
  assert.ok(reviewed.suites.includes('world-expansion'));
  assert.ok(reviewed.coreGroups.includes('actors'));
  full(plan(file,'game/src/scene_environment.js'));
  const code=new Map([[file,'const Landscape={hash(){return 1;}};'],
    ['game/src/other-consumer.js','const variant=Landscape.hash(1,2);']]);
  const unreviewed=impactPlan({files:[file],dependencyGraph:()=>graph({code,paths:new Set(code.keys())})});
  full(unreviewed);
  assert.match(unreviewed.reason,/Unreviewed consumer game\/src\/other-consumer\.js/);
});

test('a visual change keeps one real canary and the affected views on each registered profile',()=>{
  const p = plan('game/art/architecture/region-2.webp');
  assert.equal(p.severity,'minor');
  assert.deepEqual(p.suites,['canary','scenes']);
  assert.deepEqual(p.scenes,['tallyport','interior','dungeon']);
  assert.deepEqual(p.profiles,PROFILES);
  assert.deepEqual(browserShards(p),[1]);
  assert.deepEqual(p.coreGroups,['assets','build','protocol']);
  assert.equal(validSelection(p),true);
});
test('the cosmetic override cannot discard the Reid lesson or the architectural captures',()=>{
  const art='game/art/architecture/region-2.webp', lesson='game/test/browser/reid-lessons.js';
  const mixed=plan(art,lesson);
  for (const field of ['coreGroups','suites','scenes']) {
    for (const expected of [...plan(art)[field],...plan(lesson)[field]]) assert.ok(mixed[field].includes(expected),field+' '+expected);
  }
  assert.equal(mixed.severity,'moderate');
  assert.deepEqual(browserShards(mixed),[1,2]);
  assert.deepEqual(mixed,plan(lesson,art,art));
});
test('only the Grand Atlas sheet adds its placed-prop scene to minor cartography art',()=>{
  const atlas = plan('game/art/cartography/atlas.webp');
  assert.equal(atlas.severity,'minor');
  assert.deepEqual(atlas.suites,['canary','scenes']);
  assert.deepEqual(atlas.scenes,['tallyport','grand-atlas']);
  assert.deepEqual(atlas.profiles,PROFILES);
  assert.deepEqual(browserShards(atlas),[1]);
  assert.equal(validSelection(atlas),true);
  assert.deepEqual(plan('game/art/cartography/props.webp').scenes,['tallyport']);
});
test('scoped rule follows a transitive global consumer and its registered unit and browser groups',()=>{
  const p = plan('game/src/poker.js');
  assert.equal(p.severity,'moderate');
  assert.deepEqual(p.systems,['capitalTournament','cards']);
  for (const suite of ['hosted-practice', 'playability', 'venues', 'settlements']) {
    assert.ok(p.suites.includes(suite), 'Poker activity coverage: '+suite);
  }
  assert.ok(p.suites.includes('smoke'));
  assert.ok(p.coreGroups.includes('cards'));
  assert.ok(p.coreGroups.includes('actors'),'progression-reset actually imports the tournament');
  assert.ok(!p.suites.includes('journeys'));
  assert.match(p.reason,/poker, capital_poker/);
});
test('all affected fixture registrations follow CommonJS edges, including secondary and long registrations',()=>{
  const cases=[
    ['fishing-fixture',['journeys','first-day','skill-system','reid-lessons','sound']],
    ['household-diagonal',['world-buildings']], ['riverboat-fishing',['reid-lessons']],
    ['story-flow.spec',['first-day']], ['battle-risk',['battle-risk','battle-boundaries']],
    ['farm',['journeys','first-day']],
  ];
  for (const [name,suites] of cases) {
    const p=plan('game/test/browser/'+name+'.js');
    assert.equal(p.severity,'moderate',name);
    assert.equal(p.release,false);
    for (const s of suites) assert.ok(p.suites.includes(s),name+' -> '+s);
  }
});
test('high-risk, names with partial matches, unknown tests, and release machinery run all nightly coverage',()=>{
  for (const file of ['game/src/game.js','game/src/character_worlds.js','game/src/world_expansion_save.js',
    'game/src/northern_biomes.js','game/src/other_poker.js','game/test/browser/movement.js','game/test/browser/new-game.js',
    'game/src/menu_activity_games.js','game/test/impact-plan.js','game/package.json','.github/workflows/pages.yml','arttools/new_packer.js','game/build.js'])
    full(plan('game/art/cartography/props.webp',file));
});
test('Settings sound copy keeps audio coverage and a real new global consumer still fails closed',()=>{
  const audio='game/src/audio.js', view='game/src/menu_session_views.js';
  const settings="const group = { id: 'sound', label: 'Sound' }; const volume = data.sound.muVolume;";
  const code=new Map([
    [audio,'const Sound = createAudio();'],
    ['game/src/game.js','const volume = Sound.pref().muVolume;'],
    [view,settings],
  ]);
  const choose=()=>impactPlan({files:[audio],dependencyGraph:()=>graph({code,paths:new Set(code.keys())})});
  const focused=choose();
  assert.equal(focused.tier,'focused');
  assert.deepEqual(focused.suites,['smoke','scenes','sound','music']);
  assert.ok(focused.coreGroups.includes('audio'));
  assert.equal(focused.release,true);
  assert.equal(focused.live,true);

  code.set(view,settings+' const music = Sound.pref().mu;');
  const unknown=choose();
  full(unknown);
  assert.match(unknown.reason,/Unreviewed consumer game\/src\/menu_session_views\.js/);

  code.set(view,settings);
  code.set('game/src/new-settings-provider.js','const audio = Sound.pref();');
  full(choose());
});

test('a core-only test selects its real command group',()=>{
  const p=plan('game/test/capital-poker.test.js');
  assert.equal(p.ui,false);
  assert.deepEqual(p.coreGroups,['cards']);
  assert.equal(p.release,false);
  assert.equal(validSelection(p),true);
});
test('a complete tracked-tree comparison transports the full file list and every individual reason',()=>{
  const {root}=require('./impact-graph');
  const {encodeSelection,decodeSelection}=require('./selection-transport');
  const files=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024}).split('\0').filter(Boolean);
  const p=impactPlan({files,forceReason:'Complete verification requested.'});
  assert.equal(p.reason,'Complete verification requested.');
  assert.equal(p.files.length,files.length);
  assert.ok(p.reasons.includes('Shared or unclassified change: game/src/game.js'));
  assert.deepEqual(decodeSelection(encodeSelection(p)),p);
});
test('ambiguous transitive edges, cycles, missing imports and unreviewed global consumers escalate',()=>{
  const base=sourceTree(), a='game/test/browser/fishing-fixture.js', b='game/test/browser/riverboat-fishing.js';
  const code=(file,tail)=>new Map(base.code).set(file,(base.code.get(file)||'')+'\n'+tail);
  function probe(changed, files) {
    const tree={code:files,paths:new Set([...base.paths,...files.keys()])};
    return impactPlan({files:[changed],dependencyGraph:()=>graph(tree)});
  }
  full(probe(a,code(a,"require('./riverboat-fishing')")));
  full(probe(a,code(b,'require(target)')));
  full(probe(a,code(b,"require('./not-on-disk')")));
  full(probe('game/src/poker.js',code('game/src/new-integration.js','const evaluator = Poker;')));
  full(probe('game/src/poker.js',code('game/src/poker.js',"require('./character_worlds')")));
  full(probe('game/src/poker.js',code('game/src/poker.js',"globalThis[name](0)")));
  full(probe('game/src/poker.js',code('game/src/poker.js','import(moduleName)')));
});
test('real Git range uses exact head graph, retains deleted endpoints and never reads unstaged edits',t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bw-impact-range-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'});
  git('init','--quiet');
  git('config','user.name','Brasswake scope test');git('config','user.email','test@example.invalid');
  function write(name,text) {
    const filename=path.join(dir,name);
    fs.mkdirSync(path.dirname(filename),{recursive:true});fs.writeFileSync(filename,text);
  }
  function commit(message) {
    git('add','-A');git('commit','--quiet','-m',message);return git('rev-parse','HEAD').trim();
  }
  const fixture='game/test/browser/reid-lessons.js', helper='game/test/browser/small-helper.js';
  write(fixture,"require('./small-helper');");
  write(helper,'module.exports = 1');
  const base=commit('base');
  write(helper,'module.exports = 2');
  const head=commit('rule');
  write(fixture,'require(dynamicName)');
  const p=rangePlan(base,head,{cwd:dir});
  assert.deepEqual(p.suites,['smoke','reid-lessons']);
  assert.equal(p.base,base);assert.equal(p.candidate,head);
  assert.deepEqual(p.files,[helper]);
  assert.equal(p.impactVersion,1);
  assert.equal(p.release,false);
  full(rangePlan(base,head,{cwd:dir,full:true}));
  write(fixture,"require('./other-helper');");
  fs.renameSync(path.join(dir,helper),path.join(dir,'game/test/browser/other-helper.js'));
  const renamed=commit('rename');
  full(rangePlan(head,renamed,{cwd:dir}));
  const delta=parseChanges(git('diff','--no-renames','--name-status','-z',head,renamed,'--'));
  assert.ok(delta.some(change=>change.file===helper&&change.status==='D'));
  assert.throws(()=>rangePlan('--help',head,{cwd:dir}));
});

test('real repack only narrows when every manifest change matches edited artwork and preserves registration',t=>{
  const {createHash}=require('node:crypto');
  const {manifest}=require('./impact-assets');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bw-impact-assets-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8'});
  git('init','--quiet');git('config','user.name','Scope test');git('config','user.email','test@example.invalid');
  const asset='game/art/architecture/region-1.webp';
  fs.mkdirSync(path.join(dir,'arttools'));
  fs.mkdirSync(path.join(dir,path.dirname(asset)),{recursive:true});
  const before='packed art', after='re-encoded art';
  const row=bytes=>({path:asset.slice(5),size:Buffer.byteLength(bytes),
    sha256:createHash('sha256').update(bytes).digest('hex'),dimensions:[80,80]});
  const other={...row(before),path:'art/cartography/props.webp'};
  const save=(bytes,rows)=>{
    fs.writeFileSync(path.join(dir,asset),bytes);
    fs.writeFileSync(path.join(dir,manifest),JSON.stringify(rows));
    git('add','-A');git('commit','--quiet','-m','test pack');
    return git('rev-parse','HEAD').trim();
  };
  const base=save(before,[row(before),other]), next=save(after,[row(after),other]);
  const p=rangePlan(base,next,{cwd:dir});
  assert.deepEqual(p.repacked,[asset]);assert.equal(p.severity,'minor');assert.deepEqual(p.coreGroups,['assets','build','protocol']);
  const quick={...p,release:true,live:true,mode:'quick',tier:'quick'};
  assert.equal(validSelection(quick),true);
  assert.equal(validSelection({...quick,repacked:['game/art/architecture/missing.webp']}),false);
  full(rangePlan(base,save(after,[{...row(after),dimensions:[70,80]},other]),{cwd:dir}));
  full(rangePlan(base,save(after,[row(after),{...other,sha256:'a'.repeat(64)}]),{cwd:dir}));
  full(rangePlan(base,save(after,[row(after)]),{cwd:dir}));
});

test('a new regional or decorative sheet needs a reviewed consumer mapping', () => {
  for (const file of ['game/art/landscape/region-9.webp', 'game/art/cartography/unknown.webp',
    'game/art/architecture/new-building.png']) full(plan(file));
});

test('registered SQL repair and victory feedback retain coverage without admitting new QueryFeedback consumers',()=>{
  const producer = 'game/src/query_feedback.js', games = 'game/src/menu_activity_games.js';
  const loot = 'game/src/menu_activity_loot.js', workbench = 'game/src/menu_sql_workbench.js';
  const native = 'game/src/game.js', combat = 'game/src/menu_activity_combat.js';
  const code = new Map([
    [producer,'const QueryFeedback = feedback();'],
    [workbench,"const feedback = typeof module === 'undefined' ? QueryFeedback : require('./query_feedback'); feedback.repairView();"],
    [games,"const workbench = require('./menu_sql_workbench'); workbench.create();"],
    [native,"MenuSqlWorkbench.create();"],
    [combat,"MenuSqlWorkbench.create();"],
    [loot,"const {queryDisclosure} = require('./query_feedback'); queryDisclosure();"],
  ]);
  const choose = () => impactPlan({files:[producer],dependencyGraph:()=>graph({code,paths:new Set(code.keys())})});
  const scoped = choose();
  assert.equal(scoped.tier, 'focused');
  for (const suite of ['battle-risk','first-day','playability','hosted-practice','venues','live-combat','reid-lessons','profession-curriculum','dungeons'])
    assert.ok(scoped.suites.includes(suite), suite);
  for (const group of ['engine','world','cards']) assert.ok(scoped.coreGroups.includes(group), group);
  assert.ok(scoped.reasons.includes('Reviewed runtime integration: menu_sql_workbench → menu_activity_games'));

  assert.ok(scoped.reasons.includes('Reviewed runtime integration: query_feedback → menu_activity_loot'));
  assert.ok(scoped.reasons.includes('Reviewed runtime integration: menu_sql_workbench → game'));
  for (const file of [games,loot,workbench]) full(impactPlan({files:[file]}));

  const unknown = 'game/src/other-query-menu.js';
  code.set(unknown,'QueryFeedback.repairView();');
  full(choose());
  assert.match(choose().reason,/Unreviewed consumer game\/src\/other-query-menu\.js/);
  code.set(unknown,"const feedback=require('./query_feedback'); feedback.repairView();");
  full(choose());
  assert.match(choose().reason,/Unreviewed consumer game\/src\/other-query-menu\.js/);
  code.set(unknown,"const workbench=require('./menu_sql_workbench'); workbench.create();");
  full(choose());
  assert.match(choose().reason,/Unreviewed consumer game\/src\/other-query-menu\.js of game\/src\/menu_sql_workbench\.js/);
  code.delete(unknown);
  const original = code.get(workbench);
  code.set(workbench, original + " require('./menu_activity_loot');");
  full(choose());
  assert.match(choose().reason,/Unreviewed dependency game\/src\/menu_activity_loot\.js in game\/src\/menu_sql_workbench\.js/);
});

test('production SQL feedback and editing follow the shared workbench consumers', () => {
  for (const stem of ['query_feedback', 'sqled']) {
    const result = plan('game/src/' + stem + '.js');
    assert.equal(result.tier, 'focused', result.reason);
    for (const consumer of ['game', 'menu_activity_combat', 'menu_activity_games', 'pilgrimage_play']) {
      assert.ok(result.reasons.includes('Reviewed runtime integration: menu_sql_workbench → ' + consumer), consumer);
    }
    for (const suite of ['query-feedback', 'live-combat', 'first-day', 'playability', 'reid-lessons',
      'profession-curriculum', 'dungeons', 'venues', 'prologue', 'level-progression', 'world-buildings']) {
      assert.ok(result.suites.includes(suite), suite);
    }
  }
});
