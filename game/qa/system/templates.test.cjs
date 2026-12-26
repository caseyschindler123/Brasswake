'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const {reader,headViews,checkPrivate} = require('../../tools/characters/templates.cjs');
const read = reader(path.resolve(__dirname,'../../..'));

test('face references resolve all six bearings and stop on a missing guide', () => {
  const crowns = headViews(read);
  assert.deepEqual(crowns['woman-dark'],[217,74]);
  assert.deepEqual(crowns['man-standard'],[243,49]);
  assert.throws(()=>headViews(name=>name.endsWith('/head-man-light.md')?
    Buffer.from('```json[]```'):read(name)),/man-light/);
  for (const unsafe of ['../outside','x/../../y','C:/outside','/outside']) {
    assert.throws(()=>read(unsafe),/Invalid relative source/);
  }
  assert.throws(()=>read('game/src/character_portrait.js','0'.repeat(64)),/Unexpected bytes/);
});

test('the current 300 by 450 portrait gives each body its own two palms', () => {
  // Isolate the renderer geometry with a resolved, unadorned look.
  const source = ['character_data','character_bank','character_portrait']
    .map(key=>read('game/src/'+key+'.js').toString()).join('\n');
  const {portrait,blade} = vm.runInNewContext(source+
    "\n({portrait:CharacterPortrait,blade:CharacterBank.data('folio/arms/data.json').items.w0})", {
    CharacterIdentity:{resolve:look=>look,paths:()=>['control']}
  });
  assert.deepEqual([blade.file,blade.side,blade.w,blade.h,...blade.grip],['object-w0.webp','R',96,354,48,299]);
  for (const [sex,rx,ry,lx,ly] of [['m',99,214.116,209.1,211.716],['w',102.6,217.716,200.4,217.116]]) {
    const fit = build => portrait.fitting({sex,suit:'tunic',right:'gear/w0',build},300,450).sockets;
    const {rightPalm,leftPalm} = fit(0);
    const empty = portrait.fitting({sex,suit:'tunic',build:0},300,450).sockets;
    assert.deepEqual(empty,fit(0));
    assert.deepEqual([...rightPalm.p,...leftPalm.p].map(x=>+x.toFixed(3)),[rx,ry,lx,ly]);
    const wide = fit(2);
    assert(wide.rightPalm.p[0]<rx && wide.leftPalm.p[0]>lx);
  }
});

test('private study rehearsal rejects missing viewers, retired art and drifting routes', () => {
  const bank = {referenceFiles:{guide:'approved'}, paths:{sword:'w0.webp'},
    files:{'w0.webp':'correct'}, sourceDecisions:{}};
  const data = {
    'game/docs/character-assets/player-evidence.json':{},
    'art-archive/retired-characters/inventory.json':{retired:[],legacy:[]},
    'character-studies/approved/inventory.json':{files:bank.referenceFiles},
    'character-studies/in-progress/inventory.json':{files:{'w0.webp':'correct'}},
    'character-studies/in-progress/updates.json':{route:{}},
    'character-studies/in-progress/sources.json':{map:{sword:'w0.webp'},deps:{'folio.json':'viewer'}},
    'bearing.json':{revision:'W30-940f105eb2791a'}
  };
  let absent;
  const study = (name,expected) => {
    assert.notEqual(name,absent,'missing '+name);
    if (name === 'character-studies/library-w33/review-files.json') {
      return JSON.stringify(Object.fromEntries(['combat/combat.js','activity/views.json','horses/horses.js',
        'fishing/fish/shirt.js',...['plate','chain','robe','leather'].map(k=>'fishing/fish/'+k+'/motion.json')]
        .map(file=>[file,'review'])));
    }
    if (name.startsWith('review/')) assert.equal(expected,'review');
    if (name.endsWith('assets/w0.webp')) assert.equal(expected,'correct');
    return JSON.stringify(data[name] || {});
  };
  const check = ()=>checkPrivate(bank,study,study,study,study);
  assert.deepEqual(check(),{references:1,dependencies:1,routes:1});
  for (absent of ['folio.json','Soldier.glb','w26/review/cloth/grip.json','folio/guard30/render.js']) {
    assert.throws(check,/missing/);
  }
  absent = undefined;
  bank.files['w0.webp']='changed';
  assert.throws(check,/Source routes differ/);
  data['art-archive/retired-characters/inventory.json'].legacy.push({sha256:'correct'});
  assert.throws(check,/retired painting/);
});
