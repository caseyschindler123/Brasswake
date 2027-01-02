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

test('window cache omits only disjoint fitted shop layers',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../../src/scene_town_windows.js'),'utf8');
  const start=src.indexOf('  function townWindowLayerVisible(');
  assert.ok(start>=0);
  const visible=vm.runInNewContext(src.slice(start,src.indexOf('  function townWindowDraw(',start))+';townWindowLayerVisible');
  const fits=(box,depth=4,shop=true)=>visible(Object.assign([depth],{shopFitting:shop,tallyBox:box}),5,10,20,30,40);
  for(const box of [[0,20,9,40],[31,20,34,40],[10,0,30,19],[10,41,30,42]])assert.equal(fits(box),false);
  for(const box of [[0,20,10,40],[30,20,34,40],[10,0,30,20],[10,40,30,42],[8,18,32,42],undefined])assert.equal(fits(box),true);
  assert.equal(fits([1,2,3,4],4,false),true);
  assert.equal(fits(undefined,5),false);
});

test('only the complete painted hulls are eligible for the served package',()=>{
  const {isRetiredArt}=require('../../retired-art');
  for(const bank of ['skiff','workboats'])assert.ok(isRetiredArt('art/'+bank+'/0.png'));
  for(const name of fs.readdirSync(path.join(art,'fleet')))assert.ok(!isRetiredArt('art/fleet/'+name));
});

test('coastal first-use sheet keeps the full atlas coordinates and falls back before, after or without a load',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../../src/scene_a.js'),'utf8');
  const AD=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/artdata.js'),'utf8')+';ArtData');
  const main={},aux={naturalWidth:1600,naturalHeight:528},draws=[];
  const IMG={'mobwalk.webp':{im:main,ok:true},'mobwalk-coast.webp':{im:aux,ok:false}};
  const cut=vm.runInNewContext(src.slice(src.indexOf('  const have = name'),src.indexOf('  const lw = im'))+';cut',{
    performance,noteCreaturePaint:()=>measured++,AD,IMG,ACUT:{},mk:()=>({getContext:()=>({drawImage:(...args)=>draws.push(args)})})
  });
  let measured=0;
  const row=AD.mobs.walk,first=cut('mobwalk.webp',0,row.b102*88,100,88);
  assert.deepEqual(draws.pop().slice(0,3),[main,0,88]);
  IMG['mobwalk-coast.webp'].ok=true;
  assert.equal(cut('mobwalk.webp',0,88,100,88),first);
  assert.equal(draws.length,0,'no second canvas or repaint on late arrival');
  assert.equal(measured,1,'only a new frame is timed');
  for(const [j,k] of ['b102','b103','b104','a2','a4','a5'].entries()){
    for(let i=1;i<16;i++){
      cut('mobwalk.webp',100*i,row[k]*88,100,88);
      assert.deepEqual(draws.pop(),[aux,i*100,j*88,100,88,0,0,100,88]);
    }
  }
  cut('mobwalk.webp',0,row.b201*88,100,88);
  assert.equal(draws.pop()[0],main);
  aux.naturalHeight--;
  cut('mobwalk.webp',0,row.a2*88,100,88);
  assert.equal(draws.pop()[0],main);
  delete IMG['mobwalk-coast.webp'];
  cut('mobwalk.webp',0,row.a4*88,100,88);
  assert.equal(draws.pop()[0],main);
});

test('World creation defers unused fallback people and walk crops without changing frame indices',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../../src/scene_a.js'),'utf8');
  const between=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b,src.indexOf(a)));
  const cuts=[],made=[];
  const {artMob,hum}=vm.runInNewContext(between('function artMob(','function artDead(')+
    between('function hum(','function beast(')+'\n({artMob,hum})',{
      AD:{mobs:{at:{},big:{},walk:{boar:3},ww:100,wh:88}},MSC:{boar:.75},
      nativeCreatureStill:()=>null,dungeonMob:()=>null,Dungeons:{species:{}},
      IMG:{'mobwalk.webp':{}},have:()=>true,SPR:{},sh:()=>'',outline:c=>c,
      cut:(...args)=>{cuts.push(args);return {args}},
      mk:(w,h)=>{const fills=[];made.push(fills);return {width:w,height:h,getContext:()=>({
        beginPath(){},ellipse(){},fill(){},fillRect(){fills.push(this.fillStyle)}
      })}}
    });
  const palette={hair:'#123456',skin:'#345678',top:'#112233',legs:'#aabbcc'};
  const people=hum(palette),animal=artMob('boar');
  assert.equal(people.s.length,2);
  assert.equal(animal.b.length,4);
  assert.equal(animal.msc,.75);
  assert.equal(cuts.length,0,'no animal frame before the first use');
  assert.equal(made.length,0,'no fallback canvas during world generation');
  palette.hair='#abcdef';
  assert.equal(people.s[1],people.s[1]);
  assert.equal(made.length,1);
  assert.ok(made[0].includes('#123456'));
  assert.equal(animal.b[3],animal.b[3]);
  assert.deepEqual(cuts,[['mobwalk.webp',1500,264,100,88]]);
  for(const [i,key] of ['f','l','s','b'].entries()){
    const frames=animal[key].map(c=>c.args);
    for(let j=0;j<4;j++)assert.deepEqual(frames[j],['mobwalk.webp',(4*i+j)*100,264,100,88]);
  }
  assert.equal(cuts.length,16);
});
// The browser's generated character pack and its lookup API share lexical bindings.
const source = ['character_data', 'character_bank'].map(name =>
  fs.readFileSync(path.join(__dirname, '../../src', name + '.js'), 'utf8')).join('\n');
const { bank, keys } = vm.runInNewContext(source + '\n({bank: CharacterBank, keys: Object.keys(CharacterData.routes)})');

test('compact walk and run sheets restore native coordinates and keep scaled sources intact',async()=>{
  let state='ready',writes=[],canvas;
  class OffscreenCanvas{
    constructor(width,height){this.width=width;this.height=height;canvas=this}
    getContext(){
      if(state==='missing')return null;
      return {isContextLost:()=>state==='lost',drawImage:(src,...args)=>writes.push(args)};
    }
    transferToImageBitmap(){
      if(state==='failed')throw Error('Allocation failed');
      return {width:this.width,height:this.height};
    }
  }
  const storage=vm.runInNewContext(source+'\ncreateClothStorage()', {OffscreenCanvas,createImageBitmap(){}});
  let compact=0,cells=0,bytes=0,original=0;
  const files=new Map(bank.data('cloth').filter(r=>['Walk','Run','Turn'].includes(r.action)).map(r=>[r.file,r]));
  for(const [file,r] of files){
    writes=[];
    const cols=r.cols,rows=r.action==='Turn'?2:10;
    const im={width:r.width*cols,height:r.height*rows};
    const packed=await storage.pack(file,im);
    if(r.action==='Turn'){
      assert.equal(packed,im,'keep the original coordinates of scaled donors');
      continue;
    }
    assert.notEqual(packed,im,file);
    compact++;
    original+=im.width*im.height*4;bytes+=packed.width*packed.height*4;
    assert.equal(canvas.width,0,'temporary surface released');
    assert.equal(writes.length,cols*rows);
    for(let v=0;v<rows;v++)for(let u=0;u<cols;u++){
      const [x,y,w,h,s,t]=writes[v*cols+u],dx=x-u*r.width,dy=y-v*r.height;
      assert(dx>=0&&dy>=0&&dx+w<=r.width&&dy+h<=r.height,file);
      const g={drawImage:(...args)=>assert.deepEqual(args,[packed,s,t,w,h,dx-112,dy,w,h],file)};
      assert.equal(storage.draw(g,packed,u,v,-112,0),true);
      cells++;
    }
  }
  assert.equal(compact,69);
  assert.equal(cells,4480);
  assert(bytes<original*.51);
  const im={width:1344,height:2720};
  assert.equal(await storage.pack('unknown.webp',im),im);
  assert.equal(await storage.pack('plate-m2.webp',im),im,'source dimensions must match');
  for(state of ['missing','failed','lost']){
    assert.equal(await storage.pack('plate-m1.webp',im),im);
    assert.equal(storage.draw(null,im,0,0,0,0),false);
    assert.equal(canvas.width,0);
  }
});

test('in-flight gait copies share the bank limit and a failed compact copy keeps the original',async()=>{
  const pending=[];
  class Image{
    async decode(){
      [this.width,this.height]=this.src.endsWith('old')?[5120,5120]:[1344,2720];
    }
  }
  const routes={old:'old',one:'armor/cloth/plate-m1.webp',two:'armor/cloth/chain-m1.webp'};
  const document={createElement:()=>({getContext:()=>({drawImage(){}})})};
  const createImageBitmap=({width,height})=>new Promise((resolve,reject)=>
    pending.push({resolve:()=>resolve({width,height}),reject}));
  const fixture=vm.runInNewContext(characterRuntime('bank')+'\nCharacterBank',{
    Image,document,createImageBitmap,CharacterData:{routes}
  });
  await fixture.load('old');
  const tasks=[fixture.load('one'),fixture.load('two')];
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(pending.length,2);
  const state=fixture.status();
  assert.equal(state.evictions,1);
  assert.equal(state.reserved,8*60*(150*216+147*216));
  assert.equal(state.transientBytes,2*1344*2720*4+state.reserved);
  assert.equal(state.peakTransientBytes,5120*5120*4,'largest earlier source, not total admitted');
  assert(state.used+state.reserved<=112*1024*1024);
  pending[0].resolve();pending[1].reject(Error('No bitmap space'));
  const [packed,original]=await Promise.all(tasks);
  assert.equal(packed.width,900);
  assert.equal(original.width,1344);
  assert.equal(fixture.status().reserved,0);
  assert.equal(fixture.status().sourceBytes,4*(5120**2+2*1344*2720));
  assert.equal(fixture.status().packedSheets,1);
  assert.equal(fixture.status().transientBytes,0);
  assert.equal(fixture.status().decodeFailures,0);
});

function mountBank(bitmap){
  const calls=[],deadlines=new Set();
  const routes={cob:'mounts/mounts/stride-brine-coast-cob.webp',turn:'mounts/mounts/turn-brine-coast-cob.webp',
    rider:'mounts/rider-plate.webp',tack:'mounts/mounts/tack.webp',portrait:'large'};
  routes.alias=routes.cob;
  const bank=vm.runInNewContext(characterRuntime('bank')+'\nCharacterBank',{
    CharacterData:{routes},AbortController,createImageBitmap:bitmap,
    async fetch(src,{signal}){
      calls.push({src,signal});
      return {ok:true,blob:async()=>src};
    },
    Image:class {
      async decode(){this.width=this.height=this.src.endsWith('large')?5120:100}
    },
    setTimeout(fn,ms){assert.equal(ms,60000);deadlines.add(fn);return fn},
    clearTimeout(fn){deadlines.delete(fn)}
  });
  return {bank,calls,deadlines};
}

test('mounted crops share the two decode slots and release field-only bitmaps on eviction',async()=>{
  const released=[];
  const {bank,calls,deadlines}=mountBank(async src=>{
    const [width,height]=src.includes('stride-')?[1680,5072]:src.includes('turn-')?[1344,4068]:[2304,1152];
    return {width,height,close(){released.push(src)}};
  });
  for(const k of ['cob','alias','turn','rider','tack'])assert.equal(bank.image(k),null);
  assert.equal(calls.length,2);
  await bank.wait();
  assert.equal(deadlines.size,0);
  assert.equal(calls.length,3);
  assert.equal(bank.image('cob'),bank.image('alias'));
  assert.equal(bank.image('tack').src,'art/characters/mounts/mounts/tack.webp');
  assert.equal(bank.status().used,4*(1680*5072+1344*4068+2304*1152+100*100));
  assert.equal(bank.status().packedSheets,0);
  await bank.load('portrait');
  assert.equal(released.length,3);
  const held=await bank.compose(['cob','portrait','turn'],()=>bank.image('cob'));
  assert.equal(held.width,1680);
  assert.equal(released.length,3,'a pending composition may still own an evicted bitmap');
});

test('mounts fall back on rejection or wrong size and close late results after timeout',async()=>{
  let releases=0,finish;
  const {bank,calls,deadlines}=mountBank(async src=>{
    if(src.includes('turn-'))throw Error('unsupported');
    if(src.includes('stride-'))return {width:1,height:1,close(){releases++}};
    return new Promise(resolve=>finish=resolve);
  });
  const [stride,turn]=await Promise.all([bank.load('cob'),bank.load('turn')]);
  assert.match(stride.src,/stride-/);
  assert.match(turn.src,/turn-/);
  assert.equal(releases,1);
  const stalled=bank.load('rider');
  await new Promise(resolve=>setImmediate(resolve));
  for(const expire of deadlines)expire();
  assert.equal(await stalled,null);
  assert.equal(calls.at(-1).signal.aborted,true);
  finish({width:2304,height:1152,close(){releases++}});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(releases,2);
  assert.equal(bank.status().pending,0);
  assert.equal(bank.status().admissions,2);
  assert.equal(bank.status().decodeFailures,1);
});

test('character images evict at the 112 MiB boundary including one extra pixel',async()=>{
  // Dimensions only. No images are allocated or decoded in this check.
  class Image {
    async decode(){
      [this.width,this.height]=this.src.endsWith('dot')?[1,1]:[4096,3584];
    }
  }
  const bank=vm.runInNewContext(characterRuntime('bank')+'\nCharacterBank',{
    Image,CharacterData:{routes:{a:'a',b:'b',dot:'dot'}}
  });
  await bank.load('a');await bank.load('b');
  assert.equal(bank.status().used,112*1024*1024);
  await bank.load('dot');
  assert.equal(bank.status().evictions,1);
  assert.equal(bank.status().used,56*1024*1024+4);
});

test('character decodes share requests, leave room for visible sheets and drain after errors', async () => {
  const started = [], complete = new Map();
  const routes = {a:'a',alias:'a',b:'b',c:'c',d:'d',e:'e',f:'f'};
  let now = 0;
  class Image {
    width = 4096;
    height = 4096;
    decode() {
      const name = this.src.split('/').at(-1);
      started.push(name);
      return new Promise((resolve,reject)=>complete.set(name,ok=>ok?resolve():reject(Error('offline'))));
    }
  }
  const bank = vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/character_bank.js'),'utf8')+
    '\nCharacterBank',{Image,CharacterData:{routes},Date:{now:()=>now}});
  const a = bank.load('a'), b = bank.load('b'), c = bank.load('c'), d = bank.load('d');
  assert.equal(bank.load('alias'),a);
  assert.equal(bank.image('e'),null);
  assert.equal(bank.image('f'),null);
  const waiting = bank.wait();
  assert.deepEqual(started,['a','b']);
  assert.equal(bank.status().pending,6);
  assert.equal(bank.status().queued,4);
  complete.get('a')(true);
  assert.equal((await a).src,'art/characters/a');
  assert.equal(started[2],'e','visible work can pass a queued preload');
  complete.get('b')(false);
  assert.equal(await b,null);
  assert.equal(started[3],'c','a stream of visible misses must not starve the oldest preload');
  complete.get('c')(true); await c;
  complete.get('e')(true); await bank.load('e');
  complete.get('d')(true); complete.get('f')(true);
  await d; await waiting;
  const state = bank.status(), page = 64*1024*1024;
  assert.equal(state.pending,0);
  assert.equal(state.decoding,0);
  assert.equal(state.queued,0);
  assert.equal(state.peakDecoding,2);
  assert.equal(state.admissions,5);
  assert.equal(state.evictions,4);
  assert.equal(state.admittedBytes,5*page);
  assert.equal(state.evictedBytes,4*page);
  assert.equal(state.used,page);
  assert.equal(state.peakBytes,2*page);
  assert.equal(state.decodeFailures,1);
  assert.equal(state.readmissions,0,'aliases and failed reads do not count as reloads');
  assert.equal(await bank.load('b'),null);
  now=4001;
  const retry=bank.load('b');
  complete.get('b')(true);
  assert.ok(await retry);
  assert.equal(bank.status().failed.length,0);
  const composed=bank.compose(['a','alias','b','c'],()=>{
    assert.equal(bank.image('a'),bank.image('alias'));
    return ['a','b','c'].map(k=>bank.image(k).src);
  });
  complete.get('a')(true);
  complete.get('c')(true);
  assert.deepEqual(await composed,['art/characters/a','art/characters/b','art/characters/c']);
  assert.equal(bank.status().pending,0);
  assert.equal(bank.status().loaded,1);
  assert.equal(bank.status().readmissions,2,'only a and c were admitted twice');
  assert.equal(bank.status().readmittedBytes,2*page);
});

const characterRuntime=name=>fs.readFileSync(path.join(__dirname,'../../src/character_'+name+'.js'),'utf8');

test('named field heads use their turn sheet and retain the full portrait requirements',async()=>{
  for(const mode of ['', 'A', 'P', 'S']){
    const legacy=mode==='P'||mode==='S',routes={},starts=[],painted=[];
    class Image {
      width=768;
      height=960;
      async decode(){starts.push(this.src)}
    }
    const ctx={
      drawImage(im){if(im.src)painted.push(im.src)},
      getImageData(x,y,width,height){return {width,height,data:new Uint8ClampedArray(width*height*4).fill(255)}},
      putImageData(){},save(){},restore(){},resetTransform(){},translate(){},rotate(){},scale(){}
    };
    const {bank,identity}=vm.runInNewContext(characterRuntime('bank')+'\n'+characterRuntime('identity')+
      '\n({bank:CharacterBank,identity:CharacterIdentity})',{
      Image,CrashLab:{mode},CharacterData:{routes},CharacterRoster:{},PaintedGear:{},PaintedCharacterView:{},
      document:{createElement:()=>({getContext:()=>ctx})}
    });
    const look={sex:'m',shade:'standard',suit:'tunic',named:'old-pell-marrow',cut:'short',hat:'none',colors:['#123456']};
    const files=Array.from(identity.paths(look));
    assert.deepEqual(files,['folio/people/man-standard-short-none.webp','roster/images/turn-old-pell-marrow.webp',
      'folio/people/man-standard-bald-none.webp']);
    for(const file of files)routes[file]=file;
    const draw=heading=>identity.apply({width:12,height:12,getContext:()=>ctx},look,heading,{x:6,y:3,h:3});
    assert.equal(draw('S'),false,'the named painting is required');
    await bank.wait();
    assert.deepEqual(starts,(legacy?files:[files[1]]).map(bank.url));
    assert.equal(draw('S'),true);
    assert.deepEqual(painted,[bank.url(files[1])],'a generic face cannot stand in for a named one');
    if(!legacy){
      assert.equal(draw('Portrait'),false);
      await bank.wait();
      assert.deepEqual(starts.sort(),files.map(bank.url).sort());
    }
  }
});

test('entry warms the exact named field face and clothing, with generic hair restored for a different hat',async()=>{
  const actor={name:'Bram Tull'},appearance={combo:1};
  const identity=require('../../src/character_identity');
  const named=identity.resolve(appearance,actor);
  const files=identity.paths(named),turn=files[1],cloth='folio/cloth/work-turn.webp';
  assert.equal(turn,'roster/images/turn-bram-tull.webp');
  assert.equal(files.length,3);
  const changed={...appearance,gear:{head:null}};
  const generic=identity.resolve(changed,actor);
  assert.equal(generic.named,null);
  const code=source+'\n'+characterRuntime('field')+'\n({bank:CharacterBank,field:CharacterField})';
  function setup(mode,missing){
    const started=[];
    class Image {
      width=768;
      height=960;
      async decode(){
        started.push(this.src);
        if(this.src===bank.url(missing))throw Error('offline');
      }
    }
    const {bank,field}=vm.runInNewContext(code,{Image,CrashLab:{mode},CharacterIdentity:identity});
    return {started,bank,field};
  }
  for(const mode of ['', 'R', 'P', 'S']){
    const {started,bank,field}=setup(mode);
    const keys=mode==='P'||mode==='S'?files:[turn];
    const results=await field.warm(appearance,actor);
    assert.ok(results.every(Boolean));
    assert.deepEqual(started,[...keys,cloth].map(bank.url));
    assert.ok((await field.warm(changed,actor)).every(Boolean));
    assert.deepEqual(started,[...keys,cloth,...identity.paths(generic)].map(bank.url));
    assert.equal(bank.status().readmissions,0);
  }
  for(const missing of [turn,cloth]){
    const {field}=setup('R',missing);
    assert.ok((await field.warm(appearance,actor)).includes(null),'missing field art still blocks entry');
  }
});

test('a resident still being drawn survives pose pressure within the same cache limits',async()=>{
  for(const mode of ['', 'A', 'P', 'S']){
    const legacy=mode==='P'||mode==='S',file='folio/cloth/turn.webp';
    const context={drawImage(){},resetTransform(){},getImageData:()=>({data:new Uint8ClampedArray(12*12*4).fill(255)})};
    const {bank,field}=vm.runInNewContext(characterRuntime('bank')+'\n'+characterRuntime('field')+
      '\n({bank:CharacterBank,field:CharacterField})',{
      CrashLab:{mode},Image:class{width=12;height=12;async decode(){}},
      CharacterData:{routes:{[file]:file},data:{activity:[],cloth:[
        {key:'tunic',body:'Man',action:'Turn',layout:'turn',frames:1,width:12,height:12,file:'turn.webp'}]}},
      CharacterIdentity:{resolve:a=>a,apply:()=>true},FieldMotion:{plan(){},status(){}},
      PaintedCharacterView:{state:()=>'hold'},document:{createElement:()=>({getContext:()=>context})}
    });
    await bank.load(file);
    const draw=key=>field.frame({key,suit:'tunic',sex:'m'},{row:-1,frame:0,source:0},{});
    const first=draw(0),cold=draw(1);
    assert.ok(first&&cold);
    for(let i=2;i<768;i++)draw(i);
    assert.equal(draw(0),first);
    draw(768);
    assert.equal(draw(0)===first,!legacy);
    assert.notEqual(draw(1),cold,'unused poses rotate out');
    const stats=field.stats();
    assert.equal(stats.frames,768);
    assert.ok(stats.bytes<=16*1024*1024);
    for(let i=769;i<1538;i++)draw(i);
    assert.notEqual(draw(0),first,'a previously visible pose is never pinned');
  }
});

test('hung character images release both slots and cannot replace a later decode',async()=>{
  const timers=new Set(),late=[],aborted=[];
  class Image {
    width=32;
    height=32;
    decode(){return this.src.endsWith('next')?Promise.resolve():new Promise(resolve=>late.push(resolve));}
    removeAttribute(name){assert.equal(name,'src');aborted.push(this.src);}
  }
  const bank=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/character_bank.js'),'utf8')+
    '\nCharacterBank',{Image,CharacterData:{routes:{a:'a',b:'b',next:'next'}},
      setTimeout(fn,ms){assert.equal(ms,60000);timers.add(fn);return fn;},
      clearTimeout:fn=>timers.delete(fn)});
  const first=bank.load('a'),second=bank.load('b'),next=bank.load('next');
  assert.equal(timers.size,2);
  for(const expire of timers)expire();
  assert.equal(await first,null);
  assert.equal(await second,null);
  assert.ok(await next);
  assert.equal(timers.size,0);
  assert.equal(aborted.length,2);
  late.forEach(resolve=>resolve());
  await bank.wait();
  assert.equal(bank.status().admissions,1);
  assert.equal(bank.status().decodeFailures,2);
});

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

test('Painted counter feet meet on the front corner and follow both projected edges',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const {ShopPaint,shopPiece}=vm.runInNewContext(read('shop_paint')+read('scene_shop_fittings')+
    '\n;({ShopPaint,shopPiece})',{img:()=>({ok:true}),cut:()=>({})});
  const pr=(x,y,z)=>[16*(x-y),8*(x+y)-13*z],noop=()=>{};
  const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
  for(const art of Object.keys(ShopPaint).filter(k=>k.startsWith('desk:')||ShopPaint[k][0]>=59&&k!=='grain')){
    for(const [w,h] of [[1.8,.65],[.65,1.8]]){
      const t=[],g={save:noop,restore:noop,beginPath:noop,closePath:noop,lineTo:noop,fill:noop,
        transform(...args){t.push(args);},drawImage:noop};
      shopPiece({art,x:2,y:3,w,h},pr,1).paint(g);
      assert.equal(t.length,2);
      const [u,v]=pr(2+w,3+h,1),[, ,height,slope]=ShopPaint[art];
      for(const [a,b,c,d,e,f] of t){
        close(c,0);close(e,u);close(f+height*d,v);
        assert.equal(Math.sign(a),w>h?1:-1);
      }
      const [a,b,,d]=t[0];
      close((b+d*slope)/Math.abs(a),.5);
    }
  }
});

test('Tallyport culls distant shell strips before sorting and preserves edge probes and reveal depth',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const art=read('scene_tallyport_architecture');
  const shellSource=art.slice(art.indexOf('    function drawShell('),art.indexOf('    // Source files are painted'));
  const canvas={width:124,height:60},draws=[],samples=[];
  const noop=()=>{},g={drawImage:(_,x,y,w,h,left,top,width,height)=>draws.push([x,w,left,width])};
  const ctx={T:16,K:3,shellScale:2,TallyportPlan:{tileMetres:1.5},P:{},map:{},world:{},GUIDE:null,host:{},lessonFrame:null,
    vw:95,vh:90,zoom:2.3,cam:{x:0,y:0},spans:()=>[],MeasuredFloor:{frontDepth:()=>1},
    buildingContainsPlayer:()=>false,revealedVenue:noop,venueDoors:noop,
    regionalElevation:()=>0,householdGroundElevation:()=>0,shellOverlap:(_a,_b,_c,_d,f)=>!!f,
    reveal:(_,draw,subject)=>draws.push(subject.name),
    shell:()=>({canvas,px:6,py:6,w:62,h:30}),
    mk:()=>({getContext:()=>({setTransform:noop,clearRect:noop,save:noop,translate:noop,restore:noop,
      drawImage:(_,x,y,w)=>samples.push([x,w]),getImageData:()=>({data:[0,0,0,0]})})})};
  const {collect,tallySignCovered}=vm.runInNewContext(read('scene_tallyport_view')+shellSource+`
    function tallyArchitectureLayers({building,project,add,stripBounds}){
      drawShell(building,[],project,add,building.focus,null,(_,offset)=>(offset*16+6)/16,building.companion,stripBounds);
    }
    function collect(left=0,scale=1,focus=null,companion=null){
      tallyView={project:(x,y)=>[left+6*scale+(x-y)*16*scale,14+(x+y)*8*scale]};
      const list=[];
      tallyBuildings(list,[{x:0,y:0,w:3,h:3,measured:{x:0,y:0,w:3,h:3,levels:[],focus,companion}}],0);
      return list;
    }
    ({collect,tallySignCovered})`,ctx);
  const render=list=>{draws.length=0;for(const layer of list.sort((a,b)=>a[0]-b[0]))layer[2](g);return draws.slice();};
  const all=[[0,32,0,16],[32,32,16,16],[64,32,32,16],[96,28,48,14]];
  assert.deepEqual(render(collect()),all);
  assert.deepEqual(render([...collect(),[1.5,null,()=>draws.push('door')]]),[...all.slice(0,2),'door',...all.slice(2)]);
  const edge=collect(-36);
  assert.equal(edge.length,3);
  assert.deepEqual(render(edge),[[32,32,-20,16],[64,32,-4,16],[96,28,12,14]]);
  // A tap inside the viewport can check a sign whose centre is just outside.
  assert.equal(tallySignCovered({depth:.5},-8,16),false);
  assert.deepEqual(samples,[[96,28],[64,32],[32,32]]);
  assert.deepEqual(render(collect(80)),[[0,32,80,16],[32,32,96,16]]);
  for(const subject of ['player','companion']){
    const focus={name:subject,depth:1.5};
    assert.deepEqual(render(collect(-36,1,subject==='player'?focus:null,focus)),[[32,32,-20,16],subject,subject]);
  }
  for(const phase of [1/3,2/3]){
    const cuts=render(collect(phase));
    assert.deepEqual(cuts.map(([x,w])=>[x,w]),all.map(([x,w])=>[x,w]));
    assert.ok(cuts.every(([, ,x],i)=>Math.abs(x-16*i-phase)<1e-8));
  }
});

test('each fixed lot has one whole exterior and only the mapped regional files ship',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../../src/scene_regional_diagonal.js'),'utf8');
  const start=source.indexOf('const regionalPaintings ='),end=source.indexOf('const regionalShells =');
  assert.ok(start>0&&end>start);
  const registry=vm.runInNewContext(source.slice(start,end)+';regionalPaintings');
  const files=Object.values(registry).map(id=>id+'.webp').sort();
  assert.equal(files.length,290);
  assert.deepEqual(files,fs.readdirSync(path.join(art,'places')).sort());
  for(let id=1;id<=19;id++)assert.ok(fs.existsSync(path.join(art,'landmarks','tally-'+id+'.webp')));
  assert.ok(fs.existsSync(path.join(art,'landmarks','ship-fountain.webp')));
});

test('snow reuses the painted shell and the previous image remains visible until transfer',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../../src/scene_regional_diagonal.js'),'utf8');
  const start=source.indexOf('function regionalPainting('),end=source.indexOf('function regionalCachedRoof(');
  assert.ok(start>0&&end>start);
  let snow=0,ready=false,draws=0,deposits=0,requests=0;
  const g={drawImage(){draws++},getImageData:()=>({data:new Uint8Array(160)}),scale(){}};
  const shells=new Map(),context={T:16,TALLY_METRE:13,vw:390,vh:720,regionalShells:shells,
    regionalRoofScale:1.5,regionalBudget:1024,regionalBytes:0,regionalRoofBuilds:0,
    regionalRoofBounds:new WeakMap(),regionalRoofColumns:()=>[],buildingOpacity:()=>new Uint8Array(40),
    mk:()=>({getContext:()=>g}),TallyportArchitecture:{painting(id,take){
      requests++;assert.equal(id,'8-2');assert.equal(take,true);
      return ready?{width:1408,height:1056}:null;
    }},RoofWeather:{snowLevel:()=>snow,ready:()=>true,paintedSnow(ctx,project,b,h,r){
      deposits++;assert.equal(ctx,g);assert.equal(r,8);assert.equal(h,6.55);
      assert.ok(project(1,2,3).every(Number.isFinite));
    }}};
  const paint=vm.runInNewContext(source.slice(start,end)+';regionalPainting',context);
  const b={r:8,w:28,h:15},view=()=>paint(b,{bays:[]},()=>[180,210],0,'8-2',6.55);
  assert.equal(view(),null);
  ready=true;
  const dry=view();
  assert.ok(dry.painted);
  assert.equal(view(),dry);
  snow=4;ready=false;
  assert.equal(view(),dry);
  ready=true;
  const winter=view();
  assert.notEqual(winter,dry);
  assert.equal(view(),winter);
  assert.equal(deposits,1);
  snow=0;
  assert.notEqual(view(),winter);
  assert.equal(draws,3);
  assert.equal(requests,5);
  assert.equal(shells.size,1);
  assert.equal(context.regionalBytes,dry.bytes);
});

test('town paintings limit simultaneous decodes and keep failed art on the modular path',async()=>{
  const source=fs.readFileSync(path.join(__dirname,'../../src/scene_tallyport_architecture.js'),'utf8');
  const start=source.indexOf('    const paintings='),end=source.indexOf('    function shell(');
  assert.ok(start>0&&end>start);
  const calls=[];
  class Image {
    decode(){return new Promise((ok,fail)=>calls.push({ok,fail,src:this.src}));}
  }
  const p=vm.runInNewContext(source.slice(start,end)+';({painting,paintedStats})',{Image});
  for(const id of [1,2,3,3])assert.equal(p.painting(id),undefined);
  assert.equal(calls.length,2);
  calls[0].fail(new Error('bad file'));
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(calls.length,3);
  assert.equal(calls[2].src,'art/landmarks/tally-3.webp');
  assert.equal(p.painting(1),undefined);
  assert.equal(p.paintedStats().failed[0],1);
  calls[1].ok();calls[2].ok();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(p.painting(2));
  assert.equal(p.paintedStats().pending,0);
  assert.equal(calls.length,3);
});

test('Tallyport paints only the doorway crop until entry and preserves the room sampling grid',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const source=read('scene_tallyport_architecture');
  const exportsAt=source.indexOf('    return {collect,');
  assert.ok(exportsAt>0&&source.slice(exportsAt).includes('streetFitting,'),'locate the architecture exports');
  const code=read('world/measured_floor')+source.slice(0,exportsAt)+
    'return {doorwayRooms,occupiedRoom,apertureParts,stats};})(); TallyportArchitecture';
  const noop=()=>{},project=(x,y,z=0)=>[101.375+16*(x-y),52.875+8*(x+y)-13*z];
  function trial(fieldLab){
    const allocations=[],copies=[];
    const mk=(width,height)=>{
      const canvas={width,height};
      const m={a:1,b:0,c:0,d:1,e:0,f:0};
      const ctx={canvas,getTransform:()=>m,
        setTransform:(a,b,c,d,e,f)=>Object.assign(m,{a,b,c,d,e,f}),
        scale:(a,d)=>{m.a*=a;m.d*=d;},translate:(x,y)=>{m.e+=m.a*x;m.f+=m.d*y;},
        drawImage:(im,x,y,w,h)=>copies.push({x,y,w,h,m:im.getContext().getTransform()}),
        beginPath:noop,closePath:noop,lineTo:noop,moveTo:noop,save:noop,restore:noop,clip:noop,
        fill:noop,stroke:noop,transform:noop,fillRect:noop};
      canvas.getContext=()=>ctx;
      allocations.push({canvas,width,height});
      return canvas;
    };
    const globals={Buildings:require('../../src/world/buildings'),LandmarkFootprints:require('../../src/landmark_footprints'),
      regionalWallThickness:.13,worldPiece:noop,architecturePiece:noop,townWindowMode:()=> 'closed',townShutter:noop,
      regionalContinuousWall:noop,clamp:(n,min,max)=>Math.min(max,Math.max(min,n)),mk,artVer:3};
    if(fieldLab)globals.fieldLab=fieldLab;
    const renderer=vm.runInNewContext(code,globals);
    const level={name:'Ground',height:2.7,fit:[],links:[],rooms:[{x:0,y:0,w:6,h:4}]};
    const b={id:99,x:0,y:0,w:6,h:4,doors:[{side:'S',at:[2,3],k:2,span:1,widthTiles:.8,heightMetres:2.1}],levels:[level]};
    const facade={measuredLevel:level,furniture:[]};
    const [preview]=renderer.doorwayRooms(project,b,null,facade).previews;
    const enter=()=>{
      const layers=[];
      renderer.occupiedRoom(b,level,facade,null,project,(depth,paint)=>layers.push([depth,paint]),null);
      layers.sort((a,b)=>a[0]-b[0])[0][1](preview.canvas.getContext());
      return renderer.stats().lastInterior.floorLayer;
    };
    return {renderer,allocations,copies,preview,enter,globals};
  }
  const old=trial({legacyRooms:1}),live=trial(),flat=trial({flatRooms:1});
  assert.ok(old.renderer.stats().bytes>=352*192*4,'control must expose the former full floor allocation');
  assert.equal(live.renderer.stats().bytes,0);
  assert.equal(live.renderer.stats().builds,0);
  assert.equal(flat.allocations.length,1,'keep the doorway backing only');
  assert.equal(flat.copies.length,0);
  assert.ok(live.copies.length>0);
  for(const {x,y,w,h,m} of live.copies){
    assert.deepEqual([m.a,m.d,m.e,m.f],[2,2,-2*x,-2*y]);
    assert.ok(Number.isInteger(x-project(0,0)[0])&&Number.isInteger(y-project(0,0)[1]));
    assert.ok(w<=live.preview.w+12&&h<=live.preview.h+12);
  }
  assert.ok(live.allocations.slice(1).every(({canvas})=>!canvas.width&&!canvas.height));
  for(const {enter,preview} of [live,flat]){
    assert.ok(preview.canvas.width>0);
    const full=enter();
    assert.deepEqual([full.width,full.height],[352,192]);
    assert.equal(enter(),full,'entry must reuse the full floor');
  }
  const crop=live.renderer.apertureParts(project),target=live.preview.canvas.getContext();
  crop(null,[200,200,260,260],()=>assert.fail('offscreen part'))(target);
  assert.throws(()=>crop(null,[-100,0,300,300],()=>{throw Error('paint failure')})(target),/paint failure/);
  assert.equal(live.allocations.at(-1).canvas.width,0);
  live.globals.mk=()=>({getContext:()=>null});
  let direct;
  crop(null,[-100,0,300,300],g=>{direct=g})(target);
  assert.equal(direct,target);
});

test('closed rooms skip costume requests after posing and still remove earlier layers',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const scene=read('scene_b');
  const source=read('scene_town_windows')+'\n'+scene.slice(scene.indexOf('function npcDraw('),scene.indexOf('const DOLL_PAINT'));
  const b={x:0,y:0,enter:true,plan:{id:'keeper'}},upper={building:b,floor:1};
  const world={w:8,venueRoofs:new Map([[0,b]])},actor={fx:0,fy:0,npcLook:{}};
  let poses=0,requests=0,inside=false,revealed,estate;
  const ctx={world,map:world,artVer:1,zoom:1,vw:100,vh:100,tallyView:{project:()=>[20,20],householdWindows:{}},
    AD:{painted:{width:16,height:16}},K:1,TALLY_ADULT_SCALE:1,bars:[],selectedNpc:null,lessonFrame:null,
    buildingContainsPlayer:()=>inside,revealedVenue:()=>revealed,householdActorHome:()=>estate,
    regionalElevation:()=>0,tallyElevation:()=>0,fieldPose:(e,pose)=>pose,
    npcPose(){poses++;return {row:-1,scale:1}},npcFrame(){requests++;return null},humanFallback:()=>null};
  const {npcDraw,townWindowFrame,townWindowDraw,townWindowCapture}=vm.runInNewContext(source+
    '\n({npcDraw,townWindowFrame,townWindowDraw,townWindowCapture})',ctx);
  const open=(x,venue)=>townWindowDraw(b,'tally-door0',(u,v,z)=>[x+u,v-z],
    {a:[1,1],e:[3,1],sill:0,head:2},()=>[],venue);
  function check(expected,publicRoom=true){
    const before=poses,prev=requests;
    const list=[['street'],['prior layer']];
    actor.rendered={};
    npcDraw(actor,0,0,0,list,0);
    assert.equal(poses,before+1,'the gait and facing update still runs');
    assert.equal(requests,prev+expected);
    townWindowCapture(actor,list,1);
    assert.equal(list.length,publicRoom?1:2);
    assert.equal(actor.rendered===null,publicRoom);
  }
  townWindowFrame();
  check(0);
  open(-150);
  check(0);
  open(15);
  check(1);
  actor.venueFloor=upper;
  check(0);
  open(15,upper);
  check(1);
  townWindowFrame();
  check(0);
  revealed=upper;check(1,false);revealed=null;
  actor.venueFloor=null;
  inside=true;check(1,false);inside=false;
  estate={};check(1);estate=null;
  ctx.selectedNpc=actor;check(1);ctx.selectedNpc=null;
  ctx.bars=[{e:actor}];check(1);ctx.bars=[];
  ctx.lessonFrame={actors:[actor]};check(1);ctx.lessonFrame=null;
  actor.fx=.51;check(1,false);actor.fx=0;
  ctx.fieldLab={legacyImages:1};check(1);
  ctx.fieldLab={noWindowActors:1};open(15);check(0);
});

test('Tallyport aperture controls preserve backing, light, actor depth and regional windows',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../../src/scene_town_windows.js'),'utf8');
  function street(fieldLab,id='tally-door0'){
    const draws=[],noop=()=>{},world={w:8,venueRoofs:new Map()},b={x:0,y:0,enter:true,plan:{id:'fixture'}};
    world.venueRoofs.set(0,b);
    const ctx={map:world,world,zoom:2,vw:100,vh:100,cam:{x:0,y:0},artVer:1,
      environmentLight:{night:1},warmLight:1,environmentScreenLight:()=>draws.push('spill'),
      regionalPath:noop,lw:()=>4,lh:()=>4,buildingContainsPlayer:()=>false,revealedVenue:noop,
      mk:()=>({getContext:()=>({translate:noop,save:noop,restore:noop}),tag:'band'})};
    if(fieldLab)ctx.fieldLab=fieldLab;
    const {townWindowFrame,townWindowDraw,townWindowCapture}=vm.runInNewContext(source+';({townWindowFrame,townWindowDraw,townWindowCapture})',ctx);
    const g={save:noop,restore:noop,beginPath:noop,clip:noop,translate:noop,fillRect(){draws.push(this.fillStyle==='#66503c'?'back':'light')},
      drawImage:im=>draws.push(im.tag)};
    const project=(x,y,z)=>[10*x,15*y-5*z];
    for(let n=0;n<2;n++){
      townWindowFrame();
      const view=townWindowDraw(b,id,project,{a:[1,1],e:[3,1],sill:0,head:2},()=>{
        draws.push('build');
        return [[0,null,noop],[2,null,noop]];
      });
      const layers=[[1,{tag:'actor'},12,6]];
      townWindowCapture({fx:0,fy:0,name:'Keeper'},layers,0);
      assert.equal(layers.length,0,'the keeper must never appear on top of the roof');
      view.paint(g);
    }
    return draws;
  }
  const expected=['back','band','actor','band','light','spill'];
  assert.deepEqual(street(),['build',...expected,...expected]);
  assert.deepEqual(street({legacyRooms:1}),street());
  assert.deepEqual(street({flatRooms:1},'door0'),street());
  const empty=['back','band','light','spill'];
  assert.deepEqual(street({noWindowActors:1}),['build',...empty,...empty]);
  assert.deepEqual(street({noWindowActors:1,legacyRooms:1}),street().filter(event=>event!=='actor'));
  assert.deepEqual(street({flatRooms:1}),['back','light','spill','back','light','spill']);
});

test('Occupied walls retain the rear elevation, a low running sill, low dividers and visible moving leaves',()=>{
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const paint=[],points=[],noop=()=>{};
  const context={Buildings:require('../../src/world/buildings'),LandmarkFootprints:require('../../src/landmark_footprints'),
    regionalWallThickness:.13,worldPiece:noop,architecturePiece:noop,townWindowMode:()=> 'closed',townShutter:noop,
    regionalContinuousWall:noop,clamp:(n,min,max)=>Math.min(max,Math.max(min,n))};
  const {collect}=vm.runInNewContext(read('world/measured_floor')+read('scene_tallyport_architecture')+'\nTallyportArchitecture',context);
  const shell={id:99,x:0,y:0,w:6,h:4,doors:[{side:'S',at:[2,3],k:2,span:1,widthTiles:.8,heightMetres:2.1}],
    levels:[{name:'Ground',height:2.7,fit:[],links:[],rooms:[{x:0,y:0,w:3,h:4},{x:3,y:0,w:3,h:4}]}]};
  const g={beginPath:noop,closePath:noop,lineTo:noop,moveTo:noop,save:noop,restore:noop,clip:noop,
    fill:noop,stroke:noop,transform:noop,fillRect:noop};
  const project=(x,y,z)=>{points.push({x,y,z});return [(x-y)*16,(x+y)*8-z*13];};
  function heights(open){
    paint.length=0;
    const hits=collect({building:shell,occupied:true,now:open?200:0,project,add:(_,draw)=>paint.push(draw),
      player:open?{x:2.5,y:3.5}:{x:1,y:1}});
    assert.equal(hits.doors.length,1);
    points.length=0;
    for(const draw of paint)draw(g);
    const high=test=>Math.max(...points.filter(test).map(p=>p.z));
    assert.equal(high(({x,y})=>x<.2&&y>1&&y<3),2.7,'rear wall lost');
    assert.equal(high(({x,y})=>x>5.9&&y>1&&y<3),.48,'occupied foreground wall');
    assert.equal(high(({x,y})=>x>2.9&&x<3.1&&y>1&&y<3),.64,'occupied room divider');
    assert.equal(high(({x,y})=>x>2&&x<2.91&&y>3.5),.48,'floating door trim');
    return points.filter(p=>p.z===.015).map(p=>[p.x,p.y]);
  }
  const closed=heights(false),open=heights(true);
  assert.ok(closed.length&&open.length);
  assert.notDeepEqual(open,closed,'entering should still swing the low leaf');
});

test('Stair treads stay behind the boots and the framed opening keeps both guards above the slab',()=>{
  const {stairLayers}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_tallyport_architecture.js'),'utf8')+
    '\nTallyportArchitecture',{P:{fx:4,fy:2},regionalPath:(_,points)=>hole=points,
      regionalFace:()=>{},regionalBox:(_,pr,art,x,y,w,h,z,top)=>posts.push([x+w/2,y+h/2,z,top,clipped]),
      regionalCap:(_,pr,art,x,y,w,h,z,color,shade)=>caps.push({art,y,h,z,shade,clipped}),
      regionalWall:(_,pr,art,a,b,z,top)=>risers.push([z,top,clipped])});
  let hole,clipped;
  const posts=[],caps=[],risers=[];
  const g={save(){},restore(){clipped=false;},beginPath(){},fill(){},clip(){clipped=true;}};
  for(const above of [true,false]){
    for(const h of [1,3]){
      const layers=[],rise=2.8,foot=4+2+1;
      posts.length=caps.length=risers.length=0;
      hole=null;clipped=false;
      stairLayers((...args)=>args,(key,paint)=>layers.push([key,paint]),null,
        {x:4,y:2,w:1.28,h},above?rise:0,rise,above,'oak','tread',true);
      for(const [key,paint] of layers.sort((a,b)=>a[0]-b[0])){
        const n=caps.length,m=risers.length;
        paint(g);
        if(key>=foot)assert.deepEqual([caps.length,risers.length],[n,m],'step obscures actor');
      }
      const steps=caps.filter(c=>c.art==='tread'&&c.y>=2&&c.y<2+h);
      assert.ok(steps.length>=12);
      assert.ok(Math.abs(steps.at(-1).y+steps.at(-1).h-(2+h))<1e-8);
      assert.equal(steps[0].z,rise);
      assert.ok(steps.every((step,i)=>step.clipped===above&&(!i||step.z<steps[i-1].z)));
      if(above){
        assert.ok(steps.at(-1).shade>steps[0].shade,'no falloff below lip');
        assert.deepEqual(Array.from(hole,p=>p.join(',')),[[4,2,rise],[5.28,2,rise],[5.28,2+h,rise],[4,2+h,rise]].map(p=>p.join(',')));
      }else assert.equal(hole,null);
      for(const side of [-1,1])assert.ok(posts.some(([x,y,z,top,clip])=>
        (x-4.64)*side>.5&&Math.abs(y-2)<.001&&top>rise+.70&&!clip),'missing high newel');
    }
  }
});

test('Stair cutaway follows projected foot clearance, including a blocked landing and a reversal',()=>{
  const world={w:16,venueStairs:new Map(),solid:[],occ:new Map()};
  const P={fx:4,fy:3,venueFloor:null},Movement=require('../../src/player/movement');
  const context={P,world,map:world,Movement,T:16,TallyportPlan:{tileMetres:1.5},
    clamp:(v,l,h)=>Math.min(h,Math.max(l,v)),host:{},floorFurnitureReservation:()=>false,buildingFloorHit:()=>false};
  vm.runInNewContext(['scene_tallyport_view','scene_venues'].map(name=>
    fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8')).join('\n'),context);
  const room={w:8,h:8,blds:[{}],solid:[],occ:new Map()};
  const upper={building:{x:0,y:0},floor:1,street:[4,4],landing:[4,2],stair:{x:4,y:3},room};
  world.venueStairs.set(52,upper);
  assert.equal(context.venueStairStepClear(3.45,3,3.6,3),false,'side entry');
  assert.equal(context.venueStairStepClear(4,3.6,4,3.48),true);
  P.fy=3.48;context.moveOnStairs(4,3.6);
  assert.equal(P.venueSteps,upper);
  for(const x of [3.67,4,4.33]){
    P.fx=x;
    for(const p of [.20,.65,.85,.97,.85,.65,.20]){
      P.fy=3.5-p;
      const inside=x+(1-p)*38/16<=4.5-.06;
      assert.equal(context.revealedVenue(),inside?upper:null,'progress '+p+' at '+x);
    }
  }
  P.fx=4;P.fy=2.48;room.solid[20]=1;
  context.moveOnStairs(4,2.53);
  assert.equal(P.fy,2.53);
  assert.equal(P.venueSteps,upper);
  assert.equal(P.venueFloor,null);
  P.fy=3.51;context.moveOnStairs(4,3.45);
  assert.equal(P.venueSteps,null);
  assert.equal(P.venueFloor,null);
  const cellar={...upper,floor:-1,street:[4,2],landing:[4,4]};
  P.venueSteps=cellar;
  for(const [fy,shown] of [[2.57,null],[2.99,cellar],[2.57,null]]){
    P.fy=fy;
    assert.equal(context.revealedVenue(),shown);
  }
});

test('Regional courts and screens lower on entry without dropping the rear wall or adding shutters',()=>{
  const Buildings=require('../../src/world/buildings');
  const plan=Buildings.compile({id:'civic-2',w:12,h:12,shape:'courtyard'});
  const b={plan,w:12,h:12,x:0,y:0,r:2,enter:true,regionalRise:.9,regionalDesign:{eave:2.7,screens:[[1,6,3,6]]}};
  const walls=[],screens=[],noop=()=>{};
  const context={Buildings,P:{fx:6,fy:10},world:{},tallyView:{project:(x,y,z)=>[x,y,z]},tallyDoorFaces:[],
    buildingContainsPlayer:()=>true,venueDoors:noop,revealedVenue:noop,tallyElevation:()=>0,architecturePiece:noop,
    townShutterBounds:()=>[],townWindowMode:()=> 'open'};
  const scripts=['world/measured_floor','scene_tallyport_architecture','scene_regional_forms','scene_regional_diagonal'];
  vm.runInNewContext(scripts.map(name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8')).join('\n'),context);
  context.regionalFurniture=noop;
  context.regionalAdd=(_list,_b,_key,paint,bounds,_fade,id)=>{
    if(id?.startsWith('wall:'))paint();
    if(id?.startsWith('screen:'))screens.push(Math.max(...bounds.map(p=>p[2])));
  };
  context.regionalBay=(_g,_pr,_b,bay,base,top,_index,options)=>walls.push({bay,base,top,options});
  context.regionalBuilding(b,[]);
  assert.equal(walls.length,plan.roofEdges.length);
  assert.equal(walls.filter(w=>w.bay.court).length,16);
  assert.ok(walls.some(w=>w.bay.passage&&w.bay.court));
  for(const {bay,base,top,options} of walls){
    assert.equal(base,.9);
    assert.equal(top,base+(bay.court?.64:bay.front?.48:2.7));
    assert.equal(options.window,null);
  }
  assert.deepEqual(screens,[.9+.64]);
  assert.equal(context.tallyDoorFaces[0].polygon[0][2],.9+.48-.04);
});

test('A saved household display uses the rear plane or keeps its own partition backing',()=>{
  const panels=[],frames=[];
  const context={tallyView:{},householdStyles:[{wall:'#aaa'}],Estates:{plan:()=>({style:1})},
    BW_FURNISHINGS:{get:()=>null},kitPiece:()=>({}),householdPanel:(_,points)=>panels.push(points),
    regionalFace:(_g,_art,...points)=>frames.push(points)};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_estates.js'),'utf8'),context);
  const home={blueprint:'1-manor'};
  for(const [y,turn] of [[.5,0],[3.5,1]]){
    const transform=Object.freeze({kind:'wall',x:1.5,y,turn,floor:0});
    const piece={shape:'frame',transform};
    const geo=context.householdGeometry(piece,[piece]);
    context.householdPiecePaint({},home,piece,geo,(...p)=>p);
  }
  assert.equal(frames.length,2);
  assert.ok(frames[0].every(p=>p[1]>=0&&p[1]<.03),'Pictures must sit on the rear wall');
  assert.equal(panels.length,1);
  assert.ok([...frames[1],...panels[0]].every(p=>p[0]===1.5-.46),'Backing follows the selected face');
  assert.ok(panels[0].some(p=>p[2]===0)&&panels[0].some(p=>p[2]>frames[1][0][2]));
});

test('household displays use six painted cells, wall projection and independent fitted gear',()=>{
  const calls=[],sheet={im:{},ok:false},images=[];
  const context={tallyView:{},zoom:2,img:name=>{
    assert.equal(name,'estates/household-displays.png');
    return sheet;
  },equipmentIcon:item=>item.id,Image:class {
    constructor(){images.push(this);}
    set src(value){this.id=value;this.naturalWidth=128;}
  }};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_estates.js'),'utf8'),context);
  const g=Object.fromEntries(['drawImage','translate','transform','rotate','scale'].map(method=>
    [method,(...args)=>calls.push([method,...args])]));
  g.fillRect=()=>assert.fail('Do not draw substitute racks or stands');
  const paint=(shape,tier,turn,item)=>{
    calls.length=0;
    const key='mount-'+(shape==='rack'?'weapon':'armor')+'-'+tier;
    const piece={shape,transform:{y:.5},finish:key};
    const geo={x:1.5,y:.96,z:.86,turn,fitted:item&&{payload:{value:item}}};
    context.householdPiecePaint(g,{blueprint:'1-homestead'},piece,geo,(x,y,z)=>[2*(x-y),x+y-z]);
    return calls.filter(([method])=>method==='drawImage').map(([,image,...crop])=>[image,...crop]);
  };
  assert.deepEqual(paint('rack',0,0),[],'No substitute while the sheet is loading');
  sheet.ok=true;
  for(let tier=0;tier<3;tier++){
    for(let turn=0;turn<4;turn++){
      const plaque=paint('rack',tier,turn);
      assert.deepEqual(plaque,[[sheet.im,512*tier+16,48,480,272,-13,-8.83,26,16.2]]);
      const slope=calls.find(([method])=>method==='transform')[2];
      assert.ok(Math.abs(slope-(turn%2?-.5:.5))<1e-8,'The plaque follows its wall');
      assert.deepEqual(paint('stand',tier,turn),[[sheet.im,512*tier+64,336,384,632,-5.94,-20.75,11.88,21.85]]);
    }
  }
  const axe={slot:'weapon',stats:{},id:'axe',v:3},bow={...axe,id:'bow',v:27};
  assert.equal(paint('rack',1,0,axe)[1][0].id,'axe');
  assert.deepEqual(calls.slice(-3,-1),[['scale',1,-1],['rotate',Math.PI/4]]);
  paint('rack',1,0,axe);
  assert.equal(images.length,1,'The same item reuses its image across frames');
  assert.equal(paint('rack',1,0,bow)[1][0].id,'bow');
  assert.deepEqual(calls.slice(-3,-1),[['scale',1.61,1],['rotate',Math.PI/2]]);
  const robe={slot:'armor',stats:{},id:'robe',equipment:{baseName:'Travelling Robe'}};
  const [top,base,garment]=paint('stand',2,0,robe);
  assert.equal(top[3],160,'No hanger ends protrude through the robe');
  assert.equal(base[3],384,'Pedestal keeps its full width');
  assert.equal(garment[0].id,'robe');
  assert.ok(base[6]+base[8]>0,'Base extends down to the floor');
  assert.ok(calls.at(-2)[2]+garment[4]/2<0,'Hem leaves the base visible');
});

function sceneLoading(CharacterField,walk){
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
  const api=new Function('Image','map','CharacterField','walk',
    'const ArtData={mobs:{walk},painted:!!CharacterField,ranges:{1:true}},document={},P={},heroArt=()=>1,curReg=3,host={},size=()=>{},'+
    'householdCatalogWalls="walls",householdCatalogInterior="interior",FarmArt={preload:async()=>true},'+
    'sheets=kind=>({files:Array.from({length:8},(_,i)=>kind+(i+1))}),BakedRoof=sheets("roof"),'+
    'ArchitectureArt=sheets("city"),LandscapeArt=sheets("trees"),VenueArt={image:"venue"},'+
    'LandmarkArt=new Proxy({},{get:(_,file)=>({file})});'+
    a.slice(a.indexOf('var artVer'),a.indexOf('/* ---------- painters'))+
    b.slice(b.indexOf('function warmScene('),b.indexOf('let paintedGearLoading'))+
    'return {preloadFiles,preload,warmScene,img,rangeImg,version:()=>artVer,prop:r=>spriteArtVer(r),entity:r=>entityArtVer({r})};'
  )(Image,map,CharacterField,walk);
  return {...api,requests,held,map};
}

test('only coastal entry requests the optional sheet and a miss cannot block play or invalidate town art',async()=>{
  for(const r of [3,1]){
    const {requests,held,preload,version}=sceneLoading(null,{b102:1});
    held.add('mobwalk-coast.webp');
    await preload(r);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(requests.filter(k=>k==='mobwalk.webp').length,1);
    assert.equal(requests.filter(k=>k==='mobwalk-coast.webp').length,Number(r===1));
    if(r===1){
      const before=version();
      const [image]=held;
      image.onerror();
      await preload(r);
      assert.equal(version(),before);
      assert.equal(requests.filter(k=>k==='mobwalk-coast.webp').length,1);
    }
  }
});

test('Region preload skips the placeholder costume and both ship and field require the selected hero',async()=>{
  for(const ship of [null,{}]){
    const actual={combo:3,hairstyle:'short',gear:{cloak:'cloak-travelling'}},warm=[];
    let ready=false;
    const {map,preload,warmScene}=sceneLoading({async warm(look){
      warm.push(look);
      return [true,look!==actual||ready];
    }});
    map.ship=ship;
    await preload(3);
    assert.deepEqual(warm,[],'no speculative character before selection');
    await assert.rejects(warmScene(actual),/Character drawing could not be loaded/);
    assert.ok(map.pending);
    assert.deepEqual(warm,[actual]);
    ready=true;
    await warmScene(actual);
    assert.equal(map.pending,false);
    assert.deepEqual(warm,[actual,actual]);
  }
});

test('Cold entry bounds sheet starts, keeps required tasks concurrent and retries a failed sheet',async()=>{
  const {requests,held,preloadFiles}=sceneLoading();
  const files=Array.from({length:30},(_,i)=>'sheet'+i);
  for(const file of files)held.add(file);
  let task=false;
  const progress=[];
  const first=preloadFiles([...files,files[0]],[['fonts',async()=>task=true]],(n,total)=>progress.push([n,total]));
  assert.equal(task,true);
  assert.equal(requests.length,6);
  const active=[...held].filter(x=>typeof x==='object');
  active[0].onerror();
  await assert.rejects(first,/sheet0 could not be loaded/);
  const last=progress.length;
  held.clear();
  active.slice(1).forEach(image=>image.onload());
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requests.length,6);
  assert.equal(progress.length,last);
  await preloadFiles([...files,files[0]],[],(n,total)=>progress.push([n,total]));
  assert.deepEqual(progress.at(-1),[30,30]);
  assert.equal(requests.length,31);
  assert.equal(new Set(requests).size,30);
});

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

test('Door guides follow surveyed openings and stair arrows change direction at the landing',()=>{
  const Buildings=require('../../src/world/buildings'),TallyportPlan=require('../../src/tallyport_plan');
  const read=name=>fs.readFileSync(path.join(__dirname,'../../src',name+'.js'),'utf8');
  const measured=TallyportPlan.buildings.find(b=>b.id===4);
  const {x,y}=measured;
  const ctx={T:16,Buildings,TallyportPlan,LandmarkFootprints:require('../../src/landmark_footprints'),
    P:{fx:x+1,fy:y+measured.h},Movement:{radius:.2},floorSolidHit:()=>false,
    clamp:(k,a,b)=>Math.max(a,Math.min(k,b)),world:{venues:new Map()}};
  const {compile}=vm.runInNewContext(['world/measured_floor','scene_venues','scene_tallyport_view'].map(read).join('\n')+
    '\ntallyView={project:(x,y,z)=>[x,y,z]};MeasuredFloor',ctx);
  const room=n=>{
    const measuredLevel=measured.levels.find(l=>l.name===n);
    return {...measured,measured,measuredLevel,enter:true,...compile(measured,measuredLevel,'exchange')};
  };
  const b=room('Ground'),upper=room('Upper');
  const f=b.flight;
  const stairs={building:b,measuredFlight:f,floor:1,room:{blds:[upper]},
    street:[x+f.x,y+f.y+f.h],landing:[x+f.x,y+f.y-1]};
  ctx.world.venues.set('exchange',stairs);
  const marks=level=>{
    const lines=[],layers=[];
    ctx.passageStroke=(_,points,alpha)=>lines.push({points,alpha});
    ctx.tallyPassages(layers,[b],[],b.inside?[b]:[],level);
    for(const layer of layers)layer[2]({});
    return lines;
  };
  const doors=marks(null);
  assert.equal(doors.length,1,'only the near cargo door is marked from outside');
  const [[ax,ay],[bx,by]]=doors[0].points;
  assert.equal(ay,y+b.h);
  assert.equal(ay,by);
  assert.ok(Math.abs(Math.abs(ax-bx)-1.6)<1e-6,'double door lost its clear width');
  b.enter=false;
  assert.equal(marks(null).length,0,'sealed building');
  b.enter=true;
  ctx.P.fy+=2;
  assert.ok(marks(null)[0].alpha<doors[0].alpha,'approach should brighten');
  ctx.P.fy+=1;
  assert.equal(marks(null).length,0,'distant building');
  b.inside=true;
  const ground=marks(null),loft=marks(stairs);
  assert.equal(ground.length,b.doors.length+b.measuredLevel.links.length+1);
  assert.equal(loft.length,upper.measuredLevel.links.length+1,'street exits must disappear upstairs');
  const arrow=lines=>lines.find(line=>line.points.length===3).points;
  const up=arrow(ground),down=arrow(loft);
  assert.ok(up[1][1]<up[0][1]&&down[1][1]>down[0][1]);
  assert.ok(up[0][1]>y+f.y+f.h&&down[0][1]<y+f.y);
  assert.ok(down[0][2]>up[0][2]);
  ctx.floorSolidHit=()=>true;
  assert.equal(marks(null).length,b.doors.length+1,'blocked internal links must stay dark');
  ctx.P.venueSteps=stairs;
  assert.equal(marks(stairs).length,0,'no arrows mid-flight');
});

test('Passage guides respect raised regional and estate floors and sealed doors',()=>{
  const Buildings=require('../../src/world/buildings');
  const ctx={Buildings,T:16,TallyportPlan:{tileMetres:1.5},P:{fx:3,fy:2},Movement:{radius:.2},
    world:{venues:new Map()},clamp:(k,a,b)=>Math.max(a,Math.min(k,b)),floorSolidHit:()=>false,
    regionalShape:()=>({partitionCells:new Set(),bays:[
      {a:[0,2],b:[0,3],door:{locked:true}},
      {a:[3,5],b:[2,5],door:{}},
      {a:[1,1],b:[2,1],passage:.16}
    ]}),householdCanStand:()=>true,householdSill:()=>({left:2.2,right:2.8,sill:4.9})};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_tallyport_view.js'),'utf8')+
    '\ntallyView={project:(x,y,z)=>[x,y,z]};',ctx);
  const plan=Buildings.compile({id:'cottage',x:0,y:0,w:5,h:5,doors:['south'],
    diagram:['.....','..#..','.....','..#..','.....']});
  const house={plan,x:0,y:0,w:5,h:5,enter:true,inside:true,home:{},walkInEstate:true,householdEntry:{deck:.45}};
  const regional={plan,x:0,y:0,w:5,h:5,enter:true,inside:true,regionalRise:.75};
  function read(b){
    const marks=[],layers=[];
    ctx.passageStroke=(_,points)=>marks.push(points);
    ctx.tallyPassages(layers,[],b.home?[]:[b],[b],null);
    for(const layer of layers)layer[2]({});
    return marks;
  }
  const shop=read(regional);
  assert.equal(shop.length,2,'open door and court only');
  assert.ok(shop.every(q=>q[0][2]>.75&&q[0][0]>0));
  const home=read(house);
  assert.equal(home.length,2,'door and single clear break in the divider');
  assert.equal(home[0][0][1],4.9);
  assert.equal(home[1][0][0],2.5);
  assert.ok(home.every(q=>q[0][2]>.45&&q[0][2]<.5));
  ctx.householdCanStand=()=>false;
  assert.equal(read(house).length,1,'occupied floor cell');
  house.walkInEstate=false;
  assert.equal(read(house).length,0,'sealed legacy shell');
});

// Retain snapshots of completed frames while the private cloth and head
// caches turn over. Transparent regions must never inherit an earlier crop.
function characterSurfaces(){
  const surfaces=[];
  function createElement(){
    const c={paint:'',getContext(){
      if(!c.originalSize){
        c.originalSize=c.width+'x'+c.height;
        surfaces.push(c);
      }
      return c.absent?null:g;
    }};
    const g={
      isContextLost:()=>!!c.lost,
      reset(){assert.ok(!c.lost,'lost scratch surface was reused');c.paint=''},
      drawImage(source){c.paint+=source.paint},
      resetTransform(){},translate(){},scale(){},save(){},restore(){},rotate(){},putImageData(){},
      getImageData(x,y,width,height){
        const data=new Uint8ClampedArray(width*height*4);
        data[3]=data[data.length-1]=255;
        return {width,height,data};
      }
    };
    return c;
  }
  return {createElement,count:(w,h)=>surfaces.filter(c=>c.originalSize===w+'x'+h).length,
    invalidate(w,h,state){surfaces.findLast(c=>c.originalSize===w+'x'+h)[state]=true}};
}

test('cloth fitting reuses private surfaces without repainting completed poses',()=>{
  const document=characterSurfaces();
  const field=vm.runInNewContext(characterRuntime('field')+'\nCharacterField',{
    CharacterBank:{data:bank.data,image:file=>({paint:file})},document,FieldMotion:{status(){}},
    CharacterIdentity:{apply(c,look){c.paint+=look.mark;return !look.missing}}
  });
  const draw=(suit,mark,step,missing=false)=>field.travel({sex:'m',suit,mark,missing},'Walk','SW',step/12);
  const first=draw('tunic','A',0),base=first.paint;
  assert.equal(draw('tunic','MISSING',0,true),null);
  for(const suit of ['leather','plate','chain','tunic'])for(let i=0;i<12;i++){
    const pose=draw(suit,'B',i);
    assert.equal(pose.paint,'folio/cloth/'+suit+'-m1.webpB');
    assert.equal(pose.detail.paint,pose.paint);
  }
  assert.equal(first.paint,base);
  assert.equal(first.detail.paint,base);
  const {materials,materialLimit}=field.stats();
  assert.equal(materials,materialLimit);
  assert.ok(document.count(224,272)<=materials+1,'only one spare gait cell beyond the private material cache');
  // A new turn has its own private copy. Lose just that copy between fits.
  const turn=()=>field.travel({sex:'m',suit:'tunic',mark:'C'},'Turn','S',0);
  const original=turn();
  for(const fault of ['lost','absent']){
    document.invalidate(264,384,fault);
    assert.equal(turn().paint,original.paint);
  }
  assert.equal(document.count(264,384),4);
});

test('hair tint controls and evicted heads stay separate from borrowed face sheets',()=>{
  const document=characterSurfaces(),sheet={paint:'hair'},control={paint:'control'};
  const identity=vm.runInNewContext(characterRuntime('identity')+'\nCharacterIdentity',{
    CharacterBank:{image:k=>k.includes('-bald-')?control:sheet},CharacterRoster:{},
    PaintedCharacterView:{tintStrands(){}},PaintedGear:{},document
  });
  const face={sex:'m',shade:'standard',cut:'short',hat:'none',suit:'tunic'};
  for(let i=0;i<55;i++){
    const c=document.createElement();c.width=12;c.height=16;
    const colors=i===0?['#2e1c10']:['#000000','#'+(0x100000+i).toString(16)];
    assert.ok(identity.apply(c,{...face,colors},'S',{x:6,y:3,h:3,skinPainted:true,overlay:true}));
    assert.equal(c.paint,'hair');
  }
  assert.equal(sheet.paint,'hair');
  assert.equal(control.paint,'control');
  assert.ok(document.count(256,320)<=42,'40 heads plus isolated tint and recycling space');
});

test('discard a lost hair comparison canvas during the next tint',()=>{
  const document=characterSurfaces();
  const identity=vm.runInNewContext(characterRuntime('identity')+'\nCharacterIdentity',{
    CharacterBank:{image:()=>({paint:'face'})},CharacterRoster:{},
    PaintedCharacterView:{tintStrands(){}},PaintedGear:{},document
  });
  for(const [fault,heading] of [[null,'S'],['lost','SE'],['absent','E']]){
    if(fault)document.invalidate(256,320,fault);
    const c=document.createElement();c.width=12;c.height=16;
    const look={sex:'m',shade:'standard',cut:'short',hat:'none',suit:'tunic',colors:['#000000','#ffffff']};
    assert.ok(identity.apply(c,look,heading,{x:6,y:3,h:3,skinPainted:true,overlay:true}));
    assert.equal(c.paint,'face');
  }
  assert.equal(document.count(256,320),6);
});

test('the cloak donor clears its attachment mask between bodies and crop sizes',()=>{
  let ready=false,made=0,lost=0;
  const armed=vm.runInNewContext(characterRuntime('armed')+'\nCharacterArmed',{
    CharacterBank:{image:()=>ready?{}:null},
    document:{createElement(){
      const id=++made;
      const g={translate(){},scale(){},drawImage(){},reset(){},isContextLost:()=>id===lost,
        getImageData(x,y,width,height){
          const data=new Uint8ClampedArray(width*height*4);
          for(let k=0;k<data.length;k+=4){data[k]=100;data[k+3]=255}
          return {width,height,data};
        }};
      return {getContext:()=>g};
    }}
  });
  function fitted(width,body){
    const height=20,data=new Uint8ClampedArray(width*height*4);
    if(body)data[4*(width*10+10)+3]=255;
    const ok=armed.markMantle({width,height,data},{x:10,y:0,bodyHeight:20},
      {sex:'m',cloak:'royal'},'S','standing');
    return ok?data.filter((v,i)=>i%4===3&&v).length:null;
  }
  assert.equal(fitted(20,true),null,'missing donor stays pending');
  ready=true;
  assert.ok(fitted(20,true)>1,'connected cloth reaches beyond its single seed');
  assert.equal(fitted(16,false),0,'an empty body cannot inherit the old mask');
  assert.ok(fitted(20,true)>1);
  assert.equal(made,1,'reuse one private donor canvas');
  lost=1;
  assert.ok(fitted(20,true)>1);
  assert.equal(made,2,'replace a lost donor before fitting');
});

test('each trade receives one full square on either wall, in the same left-to-right order',()=>{
  const {signPanel}=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_tallyport_architecture.js'),'utf8')+
    '\nTallyportArchitecture',{TallyportPlan:{tileMetres:1.5},ServicePlaces:require('../../src/world/service_places')});
  const pr=(x,y,z)=>[16*(x-y),8*(x+y)-13*z];
  for(const [side,normal] of [['S',[0,1]],['E',[1,0]]])for(const paired of [false,true]){
    const face=signPanel({x:1,y:2,levels:[{height:3}]},{side},[0,0],normal,pr,paired);
    const [a,b,c]=face.polygon;
    assert.ok(Math.abs((b[0]-a[0])*1.5/16-(paired?1.92:.96))<1e-8);
    assert.ok(Math.abs((c[1]-b[1])/13-.96)<1e-8);
    assert.equal(Math.sign(b[1]-a[1]),side==='S'?-1:1);
  }
});

test('camera snap and an off-centre lesson keep the reveal on the elevated hero',()=>{
  const world={w:100,h:100},P={fx:8.2,fy:4.1},noop=()=>{},host={};
  const camera=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../src/scene_tallyport_view.js'),'utf8')+
    '\n()=>{setTallyCamera(10,5,190,180);return tallyView}',{
      world,map:world,P,host,T:16,TallyportPlan:{tileMetres:1.5},vw:380,vh:360,dpr:3,zoom:2.3,
      lessonFrame:{building:1},currentDojo:()=>1,townWindowFrame:noop,regionalRoofFrame:noop,
      onWaterLevel:()=>false,regionalElevation:(_,x)=>x===10?0:2,householdGroundElevation:()=>0,
      FieldProjection:{screen:(x,y)=>({x:x+.2,y:y-.3,logicalX:.1,logicalY:-.15})}
    });
  for(const [swim,ride,height] of [[false,false,.9],[true,false,.4],[false,true,1.4]]){
    P.swim=swim;host.mounted=()=>ride;
    const v=camera(),[x,y]=v.project(P.fx+.5,P.fy+.5,2+height);
    assert.ok(Math.abs(v.focus.x+v.snapX-x)<1e-8);
    assert.ok(Math.abs(v.focus.y+v.snapY-y)<1e-8);
  }
  host.visibilitySettings=()=>({transparency:0});
  assert.equal(camera().focus,null);
});


test('town movement catches up on a measured harbour stair outside the old town limits',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../../src/scene_b.js'),'utf8');
  const expr=src.slice(src.indexOf('    const movingInTown='),src.indexOf('    const frameMap=map,framePlayer=P'));
  const world={w:3000,townPublic:{},landmarkCells:new Map()};
  const check=(entry,elapsed=.09)=>{
    const P={x:970,y:2131,path:[{}]};
    world.landmarkCells.set(P.y*world.w+P.x,entry);
    return !!vm.runInNewContext(expr+'\n movingInTown',{map:world,world,elapsed,P,document:{hidden:false},
      inputAvailable:()=>true,Geography:{inTown:()=>false}});
  };
  assert.ok(check({measured:{id:4}}));
  assert.ok(!check({slot:'tower'}));
  assert.ok(!check(undefined));
  assert.ok(!check({measured:{id:4}},.04));
});
