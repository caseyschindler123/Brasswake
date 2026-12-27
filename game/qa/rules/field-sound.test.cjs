'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {sourcePath}=require('../source.cjs');
const Field=require('../../src/audio/field_sound');
const Hydrology=require('../../src/hydrology');
const Files=require('../../src/audio/effect_files');
const clips=new Function(fs.readFileSync(sourcePath('field_clips'),'utf8')+';return FieldClips')();
const point={x:10,y:10,d:0};
test('coastal playback survives a same-frame water effect and rejects stale or off-shore calls',()=>{
  const {observeShower}=require('../journey/coast-sound.cjs');
  const state={}, fx={lastSample:'field_curlew_1',serial:1};
  const host={sound(name,detail){
    if (detail.play) {fx.lastSample=detail.play;fx.serial++;}
    return name;
  }};
  observeShower(host,()=>fx,state);
  const shower={h:{shore:point},weather:{kind:'rain'}};
  host.sound('field',shower);
  host.sound('field',{...shower,h:{},play:'field_oystercatcher_1'});
  host.sound('field',{...shower,weather:{kind:'sun'},play:'field_curlew_1'});
  host.sound('field',{...shower,play:'field_rain_water'});
  assert.equal(state.shoreCall,null);
  assert.equal(host.sound('field',{...shower,play:'field_oystercatcher_2'}),'field');
  host.sound('water',{play:'s_ambient_ocean'});
  assert.equal(fx.lastSample,'s_ambient_ocean');
  assert.equal(state.shoreCall,'field_oystercatcher_2');
});
const context=(over={})=>({x:10,y:10,region:4,season:'spring',phase:'dawn',light:.8,
  h:{wood:point},time:0,snow:0,weather:{kind:'clear',intensity:0},...over});
const ids=s=>Field.eligible(s).map(([id])=>id);
test('local terrain controls cover and excludes ice, lava, mushroom caps and cleared trees',()=>{
  const m={w:23,h:23,t:[],o:[],b:[],pal:[{}, {liquid:'lava'}],landscape:{trees:new Map(),buildingCells:new Set()},
    hydrology:{ice:new Map()},estates:{treeClearance:new Set()}};
  const i=10*m.w+10;
  const at=(x=10)=>Field.habitat(m,x,10,false,Hydrology);
  m.t[i]=4;m.b[i]=0;
  assert.ok(at().shore&&at().water);
  m.b[i]=2;assert.ok(at().reeds&&!at().shore);
  m.hydrology.ice.set(i,'stable');assert.ok(!at().water&&!at().reeds);
  m.hydrology.ice.clear();m.b[i]=1;assert.ok(at().lava&&!at().water);
  m.t[i]=0;m.o[i]=2;m.landscape.trees.set(i,{r:6,species:0});
  assert.ok(!at().wood);
  m.landscape.trees.set(i,{r:7,species:0});
  assert.ok(at().pine&&!at().leaves);
  m.landscape.trees.set(i,{r:4,species:0});
  assert.ok(at().leaves && !at().pine);
  assert.ok(Field.falloff(Math.sqrt(at(14).wood.d))>Field.falloff(Math.sqrt(at(14.5).wood.d)));
  assert.ok(!at(19).wood);
  m.estates.treeClearance.add(i);assert.ok(!at().wood);
});
test('calls respect each daylight phase, nesting season, rain and local habitat',()=>{
  const s=context({region:2,h:{reeds:point},light:.1});
  assert.deepEqual(ids(s),[]);
  s.light=.65;
  assert.deepEqual(ids(s),['reed_warbler']);
  for (const change of [{region:3},{h:{}},{season:'winter'},{phase:'night'},{shelter:true},
    {weather:{kind:'rain',intensity:.6}},{weather:{kind:'ash',intensity:.2}}]) {
    assert.deepEqual(ids({...s,...change}),[]);
  }
  const pine=context({region:7,h:{pine:point},phase:'day'});
  assert.deepEqual(ids(pine),['coal_tit']);
  assert.deepEqual(ids({...pine,season:'winter'}),['coal_tit_winter']);
  assert.deepEqual(ids({...pine,phase:'dusk'}),[]);
  assert.deepEqual(ids(context({region:6,phase:'night',season:'winter'})),['tawny_owl']);
  assert.deepEqual(ids(context({region:3,h:{edge:point},season:'summer',phase:'dusk'})),['nightjar']);
  assert.equal(new Set(Field.birds.flatMap(b=>b[1])).size,8);
});
test('a singer exhausts its phrases, keeps its cooldown and cannot follow a late download indoors',()=>{
  const s=context({region:2,h:{reeds:point}}), actual=[];
  const run=Field.calls(clips,()=>0);
  const play=id=>{actual.push(id);return true;};
  run(s,0,play);run(s,5,()=>false);
  run({...s,shelter:true},5.2,play);
  assert.deepEqual(actual,[]);
  for(let i=6;i<=96;i++)run(s,i,play);
  assert.deepEqual(actual,['field_reed_warbler_1','field_reed_warbler_2','field_reed_warbler_3']);
  for(let i=97;i<=144;i++)run(s,i,play);
  assert.equal(actual.length,4);
  assert.notEqual(actual[3],actual[2]);
  const many=Field.calls(clips,()=>0), dawn=[];
  for(let i=0;i<45;i++)many(context(),i,id=>{dawn.push(id);return true;});
  assert.equal(new Set(dawn.map(n=>n.slice(0,-2))).size,3);
});
test('rain follows shelter and water. Wind needs nearby vegetation and respects winter',()=>{
  const state=context({weather:{kind:'rain',intensity:.6},h:{}});
  const gain=(h,rest={})=>Field.weatherMix({...state,h,...rest});
  assert.equal(gain({}).field_rain,.6);
  assert.equal(gain({water:point}).field_rain_water,.6);
  assert.equal(gain({leaves:point}).field_rain_leaves,.6);
  assert.ok(gain({leaves:point},{shelter:true}).field_rain_leaves<.15);
  const cold={weather:{kind:'wind',intensity:.6},season:'winter',snow:1};
  assert.deepEqual(gain({leaves:point},cold),{});
  assert.ok(gain({pine:point},cold).field_wind_snow>0);
  assert.ok(gain({reeds:point},cold).field_wind_reeds>0);
  assert.ok(gain({leaves:point},{...cold,season:'spring'}).field_wind_leaves>0);
});
test('every phrase has a reachable owner, distinct audio, attribution and a packed hash',()=>{
  const {sources,clips:catalog}=require('../../../arttools/music/field.json');
  const notice=fs.readFileSync(require.resolve('../../art/field/credits.txt'),'utf8');
  const packed=require('../../../arttools/packed_manifest.json');
  const names=new Set(Field.birds.map(b=>b[0]));
  const hashes=new Set();
  assert.deepEqual(Object.keys(clips).sort(),Object.keys(catalog).sort());
  for(const [id,v] of Object.entries(catalog)){
    const src=sources[v.source];
    for(const value of [src.url,src.recordist,src.licenseUrl,src.title,id])assert.ok(value&&notice.includes(value));
    const file=Files.path(id);
    const bytes=fs.readFileSync(require.resolve('../../'+file));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),v.sha256);
    assert.equal(packed.find(p=>p.path===file).sha256,v.sha256);
    assert.equal(clips[id],v.seconds);
    assert.ok(!hashes.has(v.sha256));hashes.add(v.sha256);
    if (v.crossfade) assert.ok(v.seconds>5 && v.seconds<8);
    else {assert.ok(names.has(v.source));assert.ok(v.seconds<5);}
  }
  for (const name of names) assert.ok(clips['field_'+name+'_1'],name);
});
test('only the 57 bird phrases use foreground isolation and the credits describe the edit',()=>{
  const {clips:catalog,changes}=require('../../../arttools/music/field.json');
  const notice=fs.readFileSync(require.resolve('../../art/field/credits.txt'),'utf8');
  assert.ok(notice.includes(changes) && changes.includes('time and frequency masks'));
  const birds=Object.entries(catalog).filter(([id])=>/_\d+$/.test(id));
  assert.equal(birds.length,57);
  for (const [id,clip] of birds) {
    const {isolation,highpass,seconds}=clip;
    assert.ok(isolation && !clip.crossfade,id);
    const [lo,hi,width]=isolation.band;
    assert.ok(highpass>0 && highpass<=lo && lo<hi && hi<11025 && width>0,id);
    assert.ok(Number.isFinite(isolation.foregroundDb) && isolation.foregroundDb<0,id);
    if (isolation.window) {
      const [start,end,fade]=isolation.window;
      assert.ok(start<end && start<seconds && end>0 && fade>0,id);
    }
  }
  const weather=Object.values(catalog).filter(clip=>clip.crossfade);
  assert.equal(weather.length,7);
  assert.ok(weather.every(clip=>!clip.isolation));
});

test('compressed voices decode exactly. Damage fails closed',async()=>{
  const raw=fs.readFileSync(require.resolve('../../art/fx/s_call_a22.wav'));
  const bytes=require('node:zlib').deflateSync(raw);
  assert.deepEqual(Buffer.from(await Files.bytes('s_call_a22',new Response(bytes))),raw);
  await assert.rejects(Files.bytes('s_call_a22',new Response(bytes.slice(0,10))));
});
