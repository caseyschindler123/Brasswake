'use strict';
// Read-only local rehearsal. Never import a private script or run a painter.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const repo = path.resolve(__dirname, '../../..');
const register = 'game/docs/character-assets/';
const digest = data => createHash('sha256').update(data).digest('hex');

function reader(root) {
  assert(root && path.isAbsolute(root), 'Supply an absolute folder');
  const absolute = path.resolve(root);
  assert.equal(fs.realpathSync.native(absolute), absolute, 'Use the physical folder');
  return (name, expected) => {
    const parts = name.split('/');
    for (const part of parts) {
      assert(part && !/[:\\\0]/.test(part) && part !== '.' && part !== '..', 'Invalid relative source');
    }
    let file = absolute;
    for (const part of parts) {
      file = path.join(file, part);
      assert(!fs.lstatSync(file).isSymbolicLink(), 'Linked input ' + name);
    }
    const info = fs.lstatSync(file);
    assert(info.isFile() && info.size, 'Missing or empty input ' + name);
    const data = fs.readFileSync(file);
    if (expected !== undefined) assert.equal(digest(data), expected, 'Unexpected bytes ' + name);
    return data;
  };
}

const git = (dir,...args) => execFileSync('git',
  ['--no-optional-locks','--no-lazy-fetch','--no-replace-objects','-C',dir,...args],
  {encoding:'utf8', maxBuffer:4*1024*1024});

// Check each file against its committed blob, even when sparse settings hide a missing directory.
function tracked() {
  const read = reader(repo);
  const tree = git(repo, 'ls-tree', '-rz', 'HEAD', '--', 'arttools', 'character-studies',
    'game/docs/character-assets', 'game/docs/reference', 'game/tools', 'game/qa/rules/reference',
    'game/docs/CREATURE_ANIMATION.md', 'game/docs/03_ART_STYLE.md', 'game/docs/ART_REVIEW_PROTOCOL.md');
  const files = tree.split('\0').filter(Boolean);
  for (const entry of files) {
    const [meta, name] = entry.split('\t');
    const [mode, type, oid] = meta.split(' ');
    assert(type === 'blob' && /^100(644|755)$/.test(mode), name);
    const data = read(name);
    const blob = bytes => createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
    if (blob(data) !== oid) {
      assert(!data.includes(0), name);
      assert.equal(blob(Buffer.from(data.toString().replace(/\r\n/g,'\n'))), oid, name);
    }
  }
  return files.length;
}

function checkBank(read) {
  const bank = JSON.parse(read(register+'character-bank.json'));
  const lock = JSON.parse(read(register+'method-lock.json'));
  const revisions = read(register+'renderer-revisions.md').toString();
  const overrides = new Map([...revisions.matchAll(/\(\.\.\/\.\.\/(src\/\w+\.js)\) \| .([a-f0-9]{64})./g)]
    .map(m => [m[1], m[2]]));
  let checks = 0;
  for (const {inputs} of Object.values(lock)) {
    for (const [file, original] of Object.entries(inputs)) {
      read('game/'+file, overrides.get(file) || original);
      checks++;
    }
  }
  assert(checks >= 14, 'Incomplete renderer lock');
  for (const [name, hash] of Object.entries(bank.files)) read('game/art/characters/'+name, hash);
  assert.deepEqual(new Set(Object.values(bank.paths)), new Set(Object.keys(bank.files)), 'Missing bank routes');
  console.log('Renderer checks',checks,'paintings',Object.keys(bank.files).length,'routes',Object.keys(bank.paths).length);
  return bank;
}

function headViews(read) {
  const views = ['doll','south','southeast','east','northeast','north'];
  const samples = {};
  for (const body of ['man','woman']) for (const tone of ['standard','light','dark']) {
    const id = body+'-'+tone;
    const text = read(register+'measurements/head-'+id+'.md').toString();
    const rows = JSON.parse(text.split('```json')[1].split('```')[0]);
    assert.deepEqual(rows.map(r=>r.view), views, id);
    for (const row of rows) {
      assert.equal(row.character,id);
      for (const point of [row.headOrigin,row.points.crown,...Object.values(row.points)]) {
        assert(point?.length === 2 && point.every(Number.isFinite), id+' '+row.view);
      }
    }
    const {headOrigin,points} = rows[0];
    samples[id] = points.crown.map((v,i)=>headOrigin[i]+v);
  }
  return samples;
}

// Keep this list paired with the private packets table in SPRITE_PRODUCTION.md.
const packets = [
  'gait-w10/README.md',
  'heads-w20/hair.md',
  'heads-w20/hair-art.json',
  'heads-w20/mantle-prompts.json',
  'heads-w20/crowns-prompts.json',
  'outfits-w21/cloth-prompts.json',
  'outfits-w21/armor-prompts.json',
  'outfits-w21/motion-prompt.json',
  'production-w26/cloth/prompts.json',
  'doll-w23/prompts.json',
  'doll-w23/armory-prompts.json',
  'handheld-w30/REVIEW.md',
  'handheld-w30/guard/prompts.md',
  'fishing-w32/README.md',
  'mounted-w25/horse-prompts.json',
  'mounted-w25/rider-prompts.json',
  'mounted-w25/tack-prompts.json',
  'library-w33/horses/README.md',
  'anatomy-a/reference.js',
  'anatomy-a/profile.json',
  'anatomy-a/motion.cjs',
  'run-j/read.cjs',
  'skeleton-walk/read.cjs'
];

function checkPrivate(bank, study, viewer, work, player) {
  // Mirror pack.cjs's exact input choices, without copying files or generating the bank.
  const studyFile = (f,sha) => study('character-studies/'+f,sha);
  const json = f => JSON.parse(studyFile(f));
  for (const file of packets) studyFile(file);
  study('game/docs/character-assets/player.cjs');
  const decisions = JSON.parse(study('game/docs/character-assets/player-evidence.json'));
  for (const [job,steps] of Object.entries(bank.sourceDecisions)) {
    for (const [step,decision] of Object.entries(steps)) {
      const source = decisions[job]?.[step];
      assert(source && source.proof?.revision === decision.revision && source.proof?.n === decision.view,
        'Missing study evidence '+job+' '+step);
    }
  }
  const approved = json('approved/inventory.json').files;
  assert.deepEqual(approved,bank.referenceFiles,'Reference inventory mismatch');
  for (const [name,sha] of Object.entries(approved)) studyFile('approved/references/'+name,sha);
  const retired = JSON.parse(study('art-archive/retired-characters/inventory.json'));
  const deny = new Set([...retired.retired,...retired.legacy].map(r=>r.sha256));
  const original = json('in-progress/inventory.json');
  const update = json('in-progress/updates.json');
  const source = json('in-progress/sources.json');
  const routes = {};
  function paint(key,name) {
    const [area,...parts] = name.split('/');
    assert(['assets','new-paintings'].includes(area), 'Unknown painting area');
    const sha = (area === 'assets' ? original : update).files[parts.join('/')];
    assert(sha && !deny.has(sha),'Unlisted or retired painting '+name);
    studyFile('in-progress/'+name,sha);
    routes[key] = sha;
  }
  for (const [key,name] of Object.entries(source.map)) paint(key,'assets/'+name);
  for (const [key,name] of Object.entries(update.route)) paint(key,name);
  const expected = Object.fromEntries(Object.entries(bank.paths).map(([id,name])=>[id,bank.files[name]]));
  assert.deepEqual(routes,expected,'Source routes differ from packed files');

  for (const [name,sha] of Object.entries(source.deps)) viewer(name,sha);
  assert.equal(JSON.parse(viewer('bearing.json')).revision,'W30-940f105eb2791a');
  viewer('folio.json');
  for (const painter of ['cloth','blade29','forward30','far30','haft29','guard30','bow30','edge29',
                         'shield29','force28','force29','range28']) viewer('folio/'+painter+'/render.js');
  viewer('folio/people/fit.js');
  const reviews = json('library-w33/review-files.json');
  for (const name of ['combat/combat.js','activity/views.json','horses/horses.js','fishing/fish/shirt.js',
      ...['plate','chain','robe','leather'].map(k=>'fishing/fish/'+k+'/motion.json')]) {
    assert(Object.hasOwn(reviews,name), 'Missing W33 reference '+name);
    work('review/'+name,reviews[name]);
  }
  for (const name of ['Soldier.glb','w23/doll-site/dist/assets.js','w26/storage/index.json',
                      'w26/review/cloth/grip.json']) player(name);
  const roster = reader(repo)('game/src/character_roster.js').toString().match(/casting\.json, SHA-256 ([a-f0-9]{64})/);
  assert(roster,'Missing casting receipt');
  studyFile('in-progress/casting.json',roster[1]);
  return {references:Object.keys(approved).length, dependencies:Object.keys(source.deps).length,
    routes:Object.keys(routes).length};
}

function main(args) {
  const read = reader(repo);
  assert(args.length === 0 || (args.length === 4 && args[0] === '--study' && args.slice(1).every(Boolean)),
    'Run without arguments or with --study STUDY W32_DIST W33_WORK');
  console.log('Tracked guides, studies and tools',tracked());
  const bank = checkBank(read);
  console.log('Six head templates, six views each. Crown on the original doll sheets',headViews(read));
  console.log('Tidegate Short Sword control views',Object.entries(bank.sourceDecisions['gear/w0'])
    .map(([step,d])=>step+' '+d.view).join(', '));
  if (!args.length) return console.log('Private study not checked. Keep original sources and decision records.');
  const [,study,viewer,work] = args;
  const inputs = [study,viewer,work,path.dirname(work)].map(reader);
  const head = git(study,'rev-parse','HEAD').trim();
  assert(head.startsWith(bank.study),'Private study HEAD differs from the bank. Preserve both revisions.');
  console.log('Private inputs checked',checkPrivate(bank,...inputs));
  console.log('Keep the complete originals. Presence checks do not validate unlisted media or replace a full replay.');
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (err) { console.error('HOLD',err.message.slice(0,240)); process.exitCode=1; }
}
module.exports = {reader,headViews,checkPrivate};
