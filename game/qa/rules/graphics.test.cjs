'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Fish = require('../../src/fishing_catalog');
const horses = require('../../src/horse_catalog');
const { characterAsset } = require('../../character-package.cjs');

const art = process.env.BW_GAME_ASSETS || path.join(__dirname, '../../art');
// The browser's generated character pack and its lookup API share lexical bindings.
const source = ['character_data', 'character_bank'].map(name =>
  fs.readFileSync(path.join(__dirname, '../../src', name + '.js'), 'utf8')).join('\n');
const { bank, keys } = vm.runInNewContext(source + '\n({bank: CharacterBank, keys: Object.keys(CharacterData.routes)})');

test('character and catch art resolves to packaged files with exact spelling', t => {
  const files = new Set();
  for (const folder of ['characters', 'fishing']) {
    for (const file of fs.readdirSync(path.join(art, folder), { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue;
      const relative = path.relative(art, path.join(file.parentPath, file.name)).split(path.sep).join('/');
      files.add('art/' + relative);
    }
  }
  const check = url => {
    assert.ok(files.has(url), 'missing art file ' + url);
    assert.ok(characterAsset(url), 'excluded from build ' + url);
  };
  assert.ok(keys.length > 1000);
  for (const key of keys) check(bank.url(key));
  assert.ok(Fish.species.length >= 75);
  assert.equal(new Set(Fish.species.map(f => f.id)).size, Fish.species.length);
  for (const fish of Fish.species) {
    assert.equal(Fish.get(fish.id).name, fish.name);
    check(Fish.catchImage(fish.id));
  }
  t.diagnostic(keys.length + ' character routes and ' + Fish.species.length + ' species');
});

test('all breeds expose idle, walk, gallop and valid saddle and bridle registration', () => {
  const rows = bank.data('mounts');
  assert.ok(Object.keys(horses).length >= 10);
  for (const key of Object.keys(horses)) {
    for (const gait of ['idle', 'walk', 'gallop']) {
      const matching = rows.filter(row => row.key === key && row.gait === gait);
      assert.ok(matching.length, key + '/' + gait);
      for (const row of matching) {
        assert.equal(row.angles.join(','), 'S,SE,E,NE,N,NW,W,SW');
        assert.equal(row.frames, gait === 'idle' ? 1 : 32);
        assert.ok(row.ms > 0 && row.width > 0 && row.height > 0);
      }
    }
  }
  const registrations = bank.data('folio/mounts/banks.json').reg;
  assert.equal(registrations.length, 5);
  for (const facing of registrations) {
    assert.equal(facing.length, 17);
    for (const frame of facing) {
      assert.equal(frame.length, 4);
      assert.ok(frame.every((value, index) => Number.isFinite(value) && value >= 0 && value < (index % 2 ? 152 : 168)));
    }
  }
});

test('shipped mount gait sheets and their registration data retain reviewed digests', () => {
  const baseline = require('./reference/mounts.json');
  const hash = value => require('node:crypto').createHash('sha256').update(value).digest('hex');
  assert.equal(Object.keys(baseline.files).length,8);
  assert.equal(Object.keys(baseline.metadata).length,4);
  for (const [file,expected] of Object.entries(baseline.files)) {
    assert.equal(hash(fs.readFileSync(path.join(art,file))), expected, file);
  }
  for (const [key,expected] of Object.entries(baseline.metadata)) {
    assert.equal(hash(JSON.stringify(bank.data(key))), expected, key);
  }
});

test('reference body retains the licensed 47-bone skeleton and 176 weighted fit landmarks', () => {
  // This checks reference integrity only. It does not measure the rendered characters.
  const body = require('./reference/character-fit-landmarks.json');
  assert.equal(body.license,'CC0-1.0');
  assert.equal(body.bones.length,47);
  assert.equal(body.height,1.8);
  assert.equal(body.vertices.length,176*3);
  assert.equal(body.normals.length,body.vertices.length);
  assert.equal(body.skin.length,176*8);
  for (let i=0;i<body.skin.length;i+=8) {
    let total = 0;
    for (let j=i;j<i+8;j+=2) {
      assert.ok(body.bones[body.skin[j]]);
      const weight = body.skin[j+1];
      assert.ok(weight>=0 && weight<=1);
      total += weight;
    }
    assert.ok(Math.abs(total-1)<1e-6);
  }
});

function sceneLoading(){
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const a=read('scene_a'), b=read('scene_b');
  const requests=[],held=new Set(),map={ents:[],pending:true};
  class Image {
    set src(url){
      const name=url.slice(4);
      requests.push(name);
      this.naturalWidth=10;
      if(held.has(name))held.delete(name),held.add(this);
      else queueMicrotask(()=>this.onload());
    }
  }
  const api=new Function('Image','map',
    'const ArtData={mobs:{},ranges:{1:true}},document={},P={},heroArt=()=>1,curReg=3,host={},size=()=>{},'+
    'householdCatalogWalls="walls",householdCatalogInterior="interior",FarmArt={preload:async()=>true},'+
    'sheets=kind=>({files:Array.from({length:8},(_,i)=>kind+(i+1))}),BakedRoof=sheets("roof"),'+
    'ArchitectureArt=sheets("city"),LandscapeArt=sheets("trees"),VenueArt={image:"venue"},'+
    'LandmarkArt=new Proxy({},{get:(_,file)=>({file})});'+
    a.slice(a.indexOf('var artVer'),a.indexOf('/* ---------- painters'))+
    b.slice(b.indexOf('function warmScene('),b.indexOf('let paintedGearLoading'))+
    'return {preload,warmScene,img,rangeImg,version:()=>artVer,prop:r=>spriteArtVer(r),entity:r=>entityArtVer({r})};'
  )(Image,map);
  return {...api,requests,held,map};
}

test('Surface sheets overlap entry, block the field on failure, and retry without refetching shared sheets', async()=>{
  const {requests,held,map,preload,warmScene}=sceneLoading();
  held.add('city2');
  let done=false;
  const loading=preload(3).then(()=>{done=true;});
  await new Promise(resolve=>setImmediate(resolve));
  const first=done;
  const surface=warmScene();
  await new Promise(resolve=>setImmediate(resolve));
  const blocked=map.pending;
  const [file]=held;
  // Drain a legacy blocking preload too, so a regression fails immediately.
  if(!first)file.onload();
  else file.onerror();
  await loading;
  if(!first)await surface;
  assert.ok(first,'distant cities must not stall world construction');
  assert.ok(blocked);
  await assert.rejects(surface,/could not be loaded/);
  assert.ok(map.pending);
  await warmScene();
  assert.equal(map.pending,false);
  for(const kind of ['trees','roof','city']){
    for(const r of [1,3])assert.ok(requests.indexOf(kind+r)<requests.indexOf('city2'));
    for(let r=1;r<=8;r++)assert.equal(requests.filter(x=>x===kind+r).length,kind+r==='city2'?2:1);
  }
});

test('Distant props, mountains and creature sheets leave architecture caches intact',async()=>{
  const s=sceneLoading(), before=s.version();
  s.rangeImg(1);
  await s.img('mt/U01.webp').p;
  assert.equal(s.version(),before);
  const props=s.prop(1), local=s.prop(3);
  await s.img('o3.webp').p;
  assert.equal(s.version(),before);
  assert.equal(s.prop(1),props);
  assert.notEqual(s.prop(3),local);
  const actor=s.entity(3);
  await s.img('wolf.webp',false,'creature').p;
  assert.equal(s.version(),before);
  assert.notEqual(s.entity(3),actor);
  await s.img('city1').p;
  assert.notEqual(s.version(),before);
});

test('The ship can enter while distant sheets load and the landing waits for them', async()=>{
  const {held,map,preload,warmScene}=sceneLoading();
  map.ship={};
  held.add('city2');
  let ship=false;
  const entry=preload(3).then(()=>warmScene()).then(()=>{ship=true;});
  await new Promise(resolve=>setImmediate(resolve));
  const afloat=ship;
  map.ship=null;
  map.pending=true;
  const landing=warmScene();
  await new Promise(resolve=>setImmediate(resolve));
  const waiting=map.pending;
  const [file]=held;
  file.onload();
  await Promise.all([landing,entry]);
  assert.ok(afloat);
  assert.ok(waiting);
  assert.equal(map.pending,false);
});

test('Progress updates leave the roster alone until preparation changes status',async()=>{
  const game=fs.readFileSync(path.join(__dirname,'../../src/game.js'),'utf8');
  let paints=0;
  const prepare=new Function('Scene','registeredSession',
    'const bootEngine=async()=>{},entry=null;'+
    game.slice(game.indexOf('const worldAssets='),game.indexOf('function cancelEntry('))+
    'return preparation;')({async preload(region,update){for(let n=0;n<=100;n++)update(n,100);}},
    {isStartOpen:()=>true,refresh(){paints++;}});
  const work=prepare(3);
  await work.promise;
  assert.equal(work.progress,80);
  assert.ok(work.done);
  assert.equal(paints,1);
  assert.equal(prepare(3),work);
});
