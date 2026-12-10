const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { assertDeploymentOrder, isSHA } = require('./deployment-baseline');
const { normalizeSuites, validSelection } = require('./ui-suites');
const { encodeSelection } = require('./selection-transport');
const { CHROMIUM, loadSession, releaseSession } = require('./release-session');
const { impactPlan, parseChanges, isGame } = require('./impact-plan');
const {checkManifest} = require('./impact-assets');
const root = path.resolve(__dirname, '../..');
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function runtimePackages(lock) {
  return Object.fromEntries(Object.entries(lock.packages || {}).filter(([name, item]) => name && !item.dev)
    .sort(([a], [b]) => a.localeCompare(b)).map(([name, item]) => [name, {
      version: item.version, integrity: item.integrity, resolved: item.resolved, dependencies: item.dependencies,
    }]));
}
function packagingScripts(manifest) {
  return Object.fromEntries(['build','prebuild','postbuild','preinstall','install','postinstall','prepare'].map(k=>[k,manifest.scripts?.[k]||null]));
}
function collectDelta(base, runGit=git, head) {
  const changes=parseChanges(runGit('diff','--no-renames','--name-status','-z',base,...(head?[head]:[]),'--'));
  if (!head) {
    for (const file of runGit('ls-files','--others','--exclude-standard','-z').split('\0').filter(Boolean))
      changes.push({status:'?',file});
  }
  return checkManifest(changes,file=>runGit('show',base+':'+file),
    file=>head?runGit('show',head+':'+file):fs.readFileSync(path.join(root,file),'utf8'));
}
function collectChanges(base,coverageBase,runGit=git) {
  return [...new Set([...new Set([base,coverageBase].filter(Boolean))].flatMap(at=>collectDelta(at,runGit)).map(c=>c.file))];
}
function chooseUI(options={}) {
  const {scope='auto',event='local',files=[],changes=[],baselineAvailable=true,
    packagingChanged=false,runtimeChanged=false,publish=false,ref='refs/heads/main'}=options;
  if (!['auto','smoke','full'].includes(scope)) throw Error('Unknown verification scope: '+scope);
  if (publish && (event!=='workflow_dispatch'||scope!=='full'||ref!=='refs/heads/main'))
    throw Error('Manual publication requires explicit full verification on main.');
  if (scope==='smoke' && event!=='workflow_dispatch')
    throw Error('Smoke-only scope is restricted to non-publishing manual validation.');
  let release=options.releaseChanged??(files.some(isGame)||runtimeChanged||packagingChanged||!baselineAvailable);
  if (event==='schedule'||event==='workflow_dispatch') release=publish;
  const live=release||Boolean(options.alreadyPublished);
  if (scope==='smoke') {
    const reason='Non-publishing manual smoke validation.';
    return {...impactPlan(),ui:true,tier:'focused',suites:['smoke'],reasons:[reason],reason};
  }
  let forceReason;
  if (scope==='full'||event==='schedule') forceReason='Complete verification requested.';
  else if (!baselineAvailable) forceReason='No reliable comparison; select complete verification.';
  else if (runtimeChanged||packagingChanged) forceReason='Runtime dependency or release packaging changed.';
  return impactPlan({files,changes,forceReason,live,release,dependencyGraph:options.dependencyGraph});
}
function selection({ forceFull = false, env = process.env, runGit = git, assertOrder = assertDeploymentOrder, now = Date.now() } = {}) {
  const event = env.GITHUB_EVENT_NAME || 'local';
  const mode = event === 'push' && env.CI
    ? runGit('show', '-s', '--format=%(trailers:key=Brasswake-Mode,valueonly)', 'HEAD').trim()
    : '';
  if (mode && !['quick', 'full', 'rollback'].includes(mode)) throw Error('Unknown publication mode.');
  let scope = forceFull || ['full', 'rollback'].includes(mode) ? 'full' : env.BW_VERIFY_SCOPE || 'auto';
  const publishValue = env.BW_PUBLISH || 'false';
  if (!['true', 'false'].includes(publishValue)) throw Error('Invalid publication request.');
  const options = { event, scope, publish: publishValue === 'true', ref: env.GITHUB_REF || 'refs/heads/main' };
  const publishingEvent = event === 'push' || options.publish;
  let coverageBase;
  if ((env.CI && ['push','pull_request'].includes(event)) || options.publish) {
    coverageBase = env.BW_RELEASE_BASE;
    if (env.BW_RELEASE_VERIFIED !== 'true' || !isSHA(coverageBase))
      throw Error('A verified published baseline is required before release coverage can be selected.');
  }
  let base = env.BW_DIFF_BASE, baselineAvailable = true;
  try {
    if (!base && env.CI) throw Error('Missing comparison SHA');
    base ||= runGit('rev-parse', '--verify', 'origin/main').trim();
    if (!isSHA(base) || /^0+$/.test(base)) throw Error('Missing comparison SHA');
    runGit('cat-file', '-e', base + '^{commit}');
  } catch { base = undefined; baselineAvailable = false; }
  let files = [], changes = [], runtimeChanged = false, packagingChanged = false, releaseChanged;
  try {
    if (!base && !coverageBase) throw Error('No comparison');
    const deltas=new Map();
    const diff=at=>{
      if (!deltas.has(at)) deltas.set(at,collectDelta(at,runGit,env.CI?'HEAD':undefined));
      return deltas.get(at);
    };
    // Every range matters, even on a test-only repair. An earlier failed change
    // is still part of the release until the verified live source contains it.
    const batchLive = env.BW_BATCH_LIVE_BASE;
    for (const at of new Set([base,coverageBase,batchLive].filter(Boolean))) changes.push(...diff(at));
    files=[...new Set(changes.map(c=>c.file))].sort();
    if (coverageBase) releaseChanged=diff(coverageBase).some(c=>isGame(c.file));
    if (batchLive) releaseChanged||=diff(batchLive).some(c=>isGame(c.file));
    const readAt = (at,file) => JSON.parse(runGit('show', at + ':' + file));
    const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
    for(const at of new Set([base,coverageBase,batchLive].filter(Boolean))) {
      const before=readAt(at,'game/package.json'),current=read('game/package.json');
      const runtimeDelta = JSON.stringify(before.dependencies||{}) !== JSON.stringify(current.dependencies||{}) ||
        JSON.stringify(runtimePackages(readAt(at,'game/package-lock.json'))) !== JSON.stringify(runtimePackages(read('game/package-lock.json')));
      const packagingDelta = JSON.stringify(packagingScripts(before)) !== JSON.stringify(packagingScripts(current));
      runtimeChanged ||= runtimeDelta; packagingChanged ||= packagingDelta;
      if (at === coverageBase || at === batchLive) releaseChanged ||= runtimeDelta || packagingDelta;
    }
  } catch { baselineAvailable = false; releaseChanged = undefined; }
  const candidate = runGit('rev-parse','HEAD').trim();
  if (coverageBase && publishingEvent && releaseChanged !== false) assertOrder(coverageBase,candidate);
  const alreadyPublished = publishingEvent && coverageBase === candidate &&
    (files.some(isGame) || runtimeChanged || packagingChanged);
  let exactGraph;
  const {graph,sourceTree}=require('./impact-graph');
  const normal = { ...options, scope, files, changes, runtimeChanged, packagingChanged, baselineAvailable, releaseChanged, alreadyPublished,
    dependencyGraph:env.CI ? ()=>exactGraph ||= graph(sourceTree('HEAD')) : undefined };
  const selected = chooseUI(normal);
  if (mode === 'quick' && selected.tier === 'focused' && selected.live) {
    return {...selected,tier:'quick',mode,candidate,base,coverageBase,files};
  }
  const session = selected.release && !mode ? releaseSession({ ...options, ci:env.CI, coverageBase, candidate,
    baselineAvailable, runtimeChanged, packagingChanged, files, now }) : undefined;
  if (session === null)
    return { ...chooseUI({...normal,scope:'full'}), reason:'Session release profile did not match verified scope; complete verification selected.', base, coverageBase, files };
  if (session) {
    const { SCENES } = require('./scope-policy');
    const profile=loadSession();
    return { ...selected, tier:'session', core:true, ui:true, coreGroups:profile.coreGroups,
      suites:normalizeSuites(profile.chromiumSuites), scenes:SCENES.slice(), sceneProfiles:CHROMIUM.slice(),
      reason:profile.coreGroups.includes('all')
        ? 'Approved painted-character session: full core, focused Chromium and critical WebKit, with full hosted verification.'
        : 'Approved targeted hotfix session: affected core and browser suites, with full hosted verification.',
      sessionProfile:session, base, coverageBase, files };
  }
  return { ...selected, base, coverageBase, files, ...(mode ? { mode, candidate } : {}) };
}
function browserShards(plan) {
  if (plan.tier === 'full' || plan.tier === 'session') return [1, 2, 3, 4];
  return plan.severity === 'moderate' ? [1, 2] : [1];
}
function saveSelection(selected) {
  if (!validSelection(selected)) throw Error('Invalid verification selection.');
  fs.mkdirSync(path.join(root, 'work'), { recursive: true });
  fs.writeFileSync(path.join(root, 'work/test-selection.json'), JSON.stringify(selected, null, 2) + '\n');
  if (process.env.GITHUB_OUTPUT) {
    const outputs = { ui: selected.ui, core: selected.core, release: selected.release, live: selected.live, coverage_base: selected.coverageBase || '',
      suites: JSON.stringify(selected.suites), scenes: JSON.stringify(selected.scenes), scene_profiles: JSON.stringify(selected.sceneProfiles),
      ui_session_profile: selected.sessionProfile?.id || '',
      severity: selected.severity, profiles: JSON.stringify(selected.profiles),
      full: selected.tier === 'full',
      rollback: selected.mode === 'rollback',
      shards: JSON.stringify(browserShards(selected)),
      plan: encodeSelection(selected) };
    fs.appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(outputs).map(([k,v]) => k + '=' + v).join('\n') + '\n');
  }
}
if (require.main === module) {
  const selected = selection({ forceFull: process.argv.includes('--full') });
  if (!process.argv.includes('--dry-run')) saveSelection(selected);
  console.log(JSON.stringify(selected, null, 2));
}
module.exports = { chooseUI, selection, saveSelection, runtimePackages, packagingScripts, collectChanges, browserShards };
