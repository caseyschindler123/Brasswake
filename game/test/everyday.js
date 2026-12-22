'use strict';
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {ALL_SUITES} = require('./ui-suites');
const {SCENES,PROFILES} = require('./scope-policy');
const config = require('./everyday-config.json');
const sample = require('./everyday-sample.json');
const initial = require('./everyday-neighbours.json');
const key = c => c.file.replace(/^game\/test\/browser\//,'') + '\n' + c.title;
const sorted = set => [...set].sort();
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const protectedFile = /^game\/src\/.*(?:save|storage|migrat|character_(?:worlds|identity|roster|profiles)|progression_(?:reset|snapshots)|world_transaction|account|persistence|session_host|practice_boot|slot)/i;
const sensitive = /\b(?:localStorage|sessionStorage|indexedDB|deviceSave|staleDevice|worldSlots|saveVersion|saveFormat|characterId|slotId|currentSlot|selectedSlot|activeSlot|selectedCharacter|currentCharacter|activeCharacter|saveKey|storageKey|loadError|saveData|saveBlob|worldId|worldKey|saveSlot|migrate\w*|upgradeSave\w*|normalizeSave\w*|loadSave\w*|writeSave\w*|readSave\w*|restoreSave\w*|importSave\w*|exportSave\w*|serialize\w*|deserialize\w*|CharacterIdentity|CharacterWorlds|PlayerStorage|SAVE_VERSION|SAVE_KEY)\b|function\s+(?:save|load|restore|backup|selectCharacter)\b/i;

function protectedChange(files, patch) {
  if (files.some(file=>protectedFile.test(file))) return 'Save storage, upgrade or character identity owner';
  if (files.some(file=>/^game\/(?:src\/.*\.(?:js|ts|mjs|html)|build\.js)$/.test(file))) {
    if (!patch?.trim() || /GIT binary patch|Binary files/.test(patch) || sensitive.test(patch) ||
        /\b(?:commitDevice|deviceSnapshot|practiceStorage|AKEY|ProgressionSnapshots|ProgressionReset|freshA|loadCur|accountFrom|normalizeAccount|importSessionSave|saveCode|readDevice|saveFile|syncA|CLOUD_META)\b/.test(patch))
      return 'Save impact detected or cannot be excluded from the source diff';
  }
}

function select(plan, {patch, map=initial, current=false, policy=config, owners:dependencies=[]}={}) {
  const files = plan.files.filter(f=>!f.endsWith('.md'));
  if (!files.length) return plan;
  const reason = policy.mode !== 'everyday' ? 'Full review policy is enabled' : protectedChange(files,patch);
  const common = { ...plan, core:true, ui:true, coreGroups:['all'], profiles:[...PROFILES],
    sceneProfiles:[...PROFILES], scenes:[...SCENES], suites:[...ALL_SUITES] };
  if (reason) return {...common,tier:'full',severity:'major',reason,reasons:[reason,...plan.reasons]};
  const owners = new Set(policy.always.map(name=>name+'.js'));
  for (const file of dependencies) owners.add(file.replace(/^game\/test\/browser\//,''));
  const neighbours = new Set();
  const reasons = ['Required core, SQL grading, save, character, backup and load-and-play coverage on every profile.'];
  if (dependencies.length) reasons.push('Complete consumer files from the fixture and journey audit: '+sorted(new Set(dependencies)).join(', '));
  let broad = !current;
  if (!current) reasons.push('Neighbour map missing or stale. Add the fixed cross-system sample.');
  const valid = map?.version === 1 && map.files && map.misses;
  for (const file of files) {
    const name = file.split('/').pop();
    const added = new Set();
    if (file.startsWith('game/test/browser/') && sample.some(c=>c.file===name)) added.add(name);
    const labels = file === 'game/src/game.js' ? name+' '+patch.split('\n').filter(l=>/^[+-][^+-]/.test(l)).join(' ') : name;
    for (const [pattern,tests] of Object.entries(policy.features))
      if (new RegExp(pattern,'i').test(labels))
        for (const test of tests.split(' ')) added.add(test+'.js');
    for (const owner of added) owners.add(owner);
    const entries = valid && Array.isArray(map.files[file]) ? map.files[file] : [];
    const missed = valid && Array.isArray(map.misses[file]) ? map.misses[file] : [];
    const shared = entries.length > policy.sharedLimit;
    if (shared || !added.size || !entries.length) broad = true;
    if (!shared) for (const id of entries) neighbours.add(id);
    for (const id of missed) neighbours.add(id);
    reasons.push(file+' → '+(sorted(added).join(', ') || 'unclassified')+' | '+entries.length+
      ' neighbours, '+missed.length+' recorded misses'+(shared ? ', high fan-out sample' : ''));
  }
  if (broad) reasons.push('Include fixed sample across major systems. Retain complete owning files and recorded misses.');
  const repair = map?.repair;
  if (repair && repair.source === plan.base) {
    assert(Number.isSafeInteger(repair.run) && repair.run > 0 && Number.isSafeInteger(repair.attempt) && repair.attempt > 0);
    assert(repair.witnesses?.length && repair.witnesses.every(id=>Object.values(map.misses).some(group=>group.includes(id))),
      'Record each nightly failure in the neighbour map.');
    for (const witness of repair.witnesses) neighbours.add(witness);
    reasons.push('Recheck reported nightly misses for run '+repair.run+' attempt '+repair.attempt);
  }
  const everyday = {owners:sorted(owners),neighbours:sorted(neighbours),broad,sampleHash:hash(sample),
    ...(repair && repair.source===plan.base ? {repair} : {})};
  return {...common, severity:'moderate',tier:'focused',reason:'Everyday checks from the verified live delta.',
    reasons, everyday};
}

// Use the same exact discovery for local planning and hosted execution. Never
// accept an empty, renamed, duplicated or skipped sample in lieu of a witness.
function filterCases(cases, rule, skips=[]) {
  if (!rule) return cases;
  assert(rule.sampleHash === hash(sample),'Changed everyday sample.');
  const byKey = new Map(cases.map(c=>[key(c),c]));
  assert.equal(byKey.size,cases.length,'Ambiguous browser titles.');
  const files = new Set(cases.map(c=>c.file));
  for (const owner of rule.owners) assert(files.has(owner),'Unknown owning test file '+owner);
  const wanted = new Set(rule.neighbours);
  if (rule.broad) for (const c of sample) wanted.add(key(c));
  for (const k of wanted) {
    const test = byKey.get(k);
    assert(test && !skips.includes(test.id),'Missing or skipped witness: '+k);
  }
  return cases.filter(c=>rule.owners.includes(c.file) || wanted.has(key(c)));
}
function matchingRepair(plan,health) {
  const repair=plan.everyday?.repair;
  return !!(repair && health && !health.healthy && health.publication && health.commit===plan.base &&
    health.failedRun===repair.run && health.failedAttempt===repair.attempt && repair.source===plan.base &&
    plan.files.includes('game/test/everyday-neighbours.json') && repair.witnesses.length &&
    repair.witnesses.every(id=>plan.everyday.neighbours.includes(id)));
}
module.exports={key,protectedChange,select,filterCases,matchingRepair};
