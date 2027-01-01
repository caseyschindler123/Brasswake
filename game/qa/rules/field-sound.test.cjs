'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {sourcePath}=require('../source.cjs');
const Field=require('../../src/audio/field_sound');
const Hydrology=require('../../src/hydrology');
const Files=require('../../src/audio/effect_files');
const publishedEffectBytes=require('../../effect-budget.cjs');
test('effects share a strict 10 MiB budget with field audio and credits, excluding music',()=>{
  const mib=1024*1024;
  const inventory=credits=>[
    {url:'art/fx/s_ambient_market.bin',bytes:5*mib},
    {url:'art/fx/s_door_open.wav',bytes:mib},
    {url:'art/field/field_rain.mp3',bytes:4*mib-100},
    {url:'art/field/credits.txt',bytes:credits},
    {url:'art/mu/theme.mp3',bytes:mib}
  ];
  assert.equal(publishedEffectBytes(inventory(99)),10*mib-1);
  for(const bytes of [100,101])assert.throws(()=>publishedEffectBytes(inventory(bytes)),/under 10 MiB/);
});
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
    else {
      const name=id.slice(6,id.lastIndexOf('_'));
      const aliases={loon_b:'loon',loon_c:'loon',crow_b:'crow',raven_low:'raven',redwing_b:'redwing',redwing_c:'redwing'};
      assert.ok(names.has(name));
      assert.equal(aliases[v.source]||v.source,name);
      assert.ok(v.seconds<5);
    }
  }
  for (const name of names) assert.ok(clips['field_'+name+'_1'],name);
});
test('only the 76 bird phrases use foreground isolation and the credits describe the edit',()=>{
  const {clips:catalog,changes}=require('../../../arttools/music/field.json');
  const notice=fs.readFileSync(require.resolve('../../art/field/credits.txt'),'utf8');
  assert.ok(notice.includes(changes) && changes.includes('time and frequency masks'));
  const birds=Object.entries(catalog).filter(([id])=>/_\d+$/.test(id));
  assert.equal(birds.length,76);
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

test('compressed voices, cave and market decode exactly. Damage fails closed',async()=>{
  for (const id of ['s_call_a22','s_ambient_cave','s_ambient_market']) {
    const raw=fs.readFileSync(require.resolve('../../art/fx/'+id+'.wav'));
    const bytes=require('node:zlib').deflateSync(raw);
    assert.ok(Buffer.from(await Files.bytes(id,new Response(bytes))).equals(raw),id);
    await assert.rejects(Files.bytes(id,new Response(bytes.slice(0,10))));
  }
});

test('a large open lake, reed margin, farm, cliff and dry basin give different local voices',()=>{
  const i=10*23+10,ice=new Map();
  let zone='lake',profile={bodyId:'central-lake',habitat:'lake-rock'};
  const m={w:23,h:23,t:[],o:[],b:[],pal:[],ecology:{at:()=>zone},freshwater:new Set([i]),
    fields:[[14,10,2,2]],hydrology:{ice,profileAt:()=>profile}};
  m.t[i]=4;m.b[i]=12;
  const hear=(region,extra={})=>ids(context({region,h:Field.habitat(m,10,10,false,Hydrology),...extra}));
  assert.ok(hear(4).includes('loon'));
  assert.ok(hear(4).includes('crow'));
  assert.ok(hear(7,{phase:'night'}).includes('loon'));
  for (const change of [{season:'winter'},{shelter:true},{weather:{kind:'rain',intensity:.2},phase:'night'}])
    assert.ok(!hear(4,change).includes('loon'));
  for (const state of ['stable','hole']){
    ice.set(i,state);assert.ok(!hear(4).includes('loon'));
  }
  ice.clear();profile={bodyId:'central-lake',habitat:'silt-outlet',cover:'reed'};
  assert.ok(!hear(4).includes('loon'));
  assert.ok(hear(4).includes('redwing'));
  m.freshwater.clear();m.b[i]=0;zone='coast';
  assert.ok(!hear(1).includes('redwing'));
  zone='marsh';m.t[i+1]=1;
  const reeds={...m,props:[{kind:'pi_reeds',x:11,y:10}]};
  const marsh=context({region:2,h:Field.habitat(reeds,10,10,false,Hydrology)});
  assert.ok(ids(marsh).includes('redwing'));
  assert.ok(!ids({...marsh,phase:'night'}).includes('redwing'));
  assert.ok(!ids({...marsh,season:'winter'}).includes('redwing'));
  m.t[i]=9;zone='ridge';
  for (const region of [6,7,8]) assert.ok(hear(region,{phase:'day'}).includes('raven'));
  assert.ok(!hear(6,{phase:'night'}).includes('raven'));
  m.t[i]=1;zone='desert';
  assert.ok(hear(3,{phase:'day'}).includes('hawk'));
  assert.ok(!hear(3).includes('hawk') && !hear(6,{phase:'day'}).includes('hawk'));
  zone='forest';
  assert.ok(!hear(3,{phase:'day'}).includes('hawk'));
});

test('ordinary tree wind has brief soft swells with long gaps, unlike high wind',()=>{
  const mix=(wind,time)=>Field.weatherMix(context({h:{leaves:point,pine:point},time,
    weather:{kind:'clear',intensity:0,wind}}));
  const starts=[];
  let previous=0,active=0,peak=0;
  for(let i=0;i<1200;i++){
    const m=mix(.45,i/5),v=m.field_wind_leaves||0;
    assert.equal(v,m.field_wind_pines||0);
    if(v && !previous)starts.push(i/5);
    assert.ok(Math.abs(v-previous)<.1,'gust must fade');
    if(v)active++;
    previous=v;
    peak=Math.max(peak,v);
    assert.ok(mix(.85,i/5).field_wind_pines>0);
  }
  assert.ok(starts.length>=8 && starts.length<=12);
  assert.ok(active>100 && active<260);
  assert.ok(peak>.05 && peak<.2);
  const gaps=starts.slice(1).map((t,i)=>t-starts[i]);
  assert.ok(Math.min(...gaps)>14 && Math.max(...gaps)-Math.min(...gaps)>3);
});

test('wind has its own level and shelter, ash and storms suppress birds',()=>{
  const s=context({h:{wood:point,leaves:point}});
  const gust=wind=>({...s,weather:{kind:'cloudy',intensity:.8,wind}});
  assert.deepEqual(Field.weatherMix(gust(0)),{});
  assert.deepEqual(Field.weatherMix(gust(.7)),{});
  const strong=Field.weatherMix(gust(.75)).field_wind_leaves;
  assert.ok(strong>.14 && strong<=.21+1e-9);
  assert.ok(ids(gust(.35)).length);
  assert.deepEqual(ids(gust(.85)),[]);
  for (const kind of ['rain','snow','ash']) assert.deepEqual(ids({...s,weather:{kind,intensity:.7}}),[]);
});

test('only live trees and actual rushes rustle on an otherwise bare marsh bank',()=>{
  const m={w:32,h:32,t:[],o:[],b:[],pal:[],ecology:{at:()=>'marsh'},
    landscape:{trees:new Map(),buildingCells:new Set(),chunks:new Map()}};
  const i=10*m.w+10,plants=[],Landscape=require('../../src/rendering/landscape');
  m.landscape.chunks.set('0,0',plants);
  m.t[i]=0;m.t[i+1]=4;m.b[i+1]=2;
  m.o[i-1]=1;m.landscape.trees.set(i-1,{r:5,snag:true});
  const at=()=>Field.habitat(m,10,10,false,Hydrology,Landscape);
  assert.ok(!at().wood && !at().reeds && !at().margin);
  plants.push({x:10,y:10,anchor:i,grass:true,r:2});
  assert.ok(at().reeds && at().margin);
  plants[0].r=1;
  assert.ok(!at().reeds && !at().margin);
});

test('persistent singers reclaim a perch after a pause but each flyover is independent',()=>{
  const other={x:14,y:10,d:16};
  const first=context({region:3,h:{wood:point,sites:{wood:[point,other]}}});
  const run=Field.calls(clips,()=>0),heard=[];
  const step=(state,t)=>run(state,t,(id,p)=>!!heard.push({id,...p}));
  step(first,0);step(first,5);
  step({...first,h:{}},9);
  step({...first,h:{wood:other,sites:{wood:[other,point]}}},44);
  assert.equal(heard.length,2);
  assert.equal(heard[1].session,heard[0].session);
  assert.equal(heard[1].x,point.x);
  step({...first,season:'winter',region:3},100);
  assert.equal(heard.length,2);
  step(first,220);
  assert.notEqual(heard.at(-1).session,heard[0].session);
  const fly=context({region:3,phase:'day',h:{dry:point}}),over=listen(fly,0);
  over.at(245);
  assert.equal(over.heard.length,2);
  assert.notEqual(over.heard[0].session,over.heard[1].session);
  assert.ok(ids(context({h:{thicket:point}})).includes('nightingale'));
});
test('a heard area persists by species and owner, independently of sightings, filters and routes',()=>{
  const journal=require('../../src/field_journal');
  journal.installBirds(Field.birds);
  assert.equal(Object.keys(journal.birdCatalog).length,27);
  const slot={uid:'birder'},data=journal.atlas(slot,0);
  const one={x:35,y:20,region:1,season:'spring',phase:'dawn',date:'Year 1, day 2'};
  assert.ok(journal.hear(data,'curlew',one));
  assert.ok(journal.hear(data,'curlew_flight',{...one,x:39,season:'autumn'}));
  assert.equal(data.heard.curlew.length,1);
  assert.equal(data.heard.curlew[0].count,2);
  assert.equal(data.heard.curlew[0].first.season,'spring');
  assert.equal(data.heard.curlew[0].last.season,'autumn');
  assert.equal(data.heard.curlew[0].x,24);
  assert.equal(slot.fieldJournal,undefined);
  data.pins=['birds:curlew','birds:curlew','birds:raven','plants:bad',null];
  data.all=['fishing','secrets'];
  data.filters=['birds:curlew'];
  const clone=()=>JSON.parse(JSON.stringify(slot));
  const restored=journal.atlas(clone(),0);
  assert.deepEqual(restored.pins,['birds:curlew']);
  assert.deepEqual(restored.all,['fishing']);
  assert.deepEqual(restored.filters,['birds:curlew']);
  assert.deepEqual(journal.atlas(clone(),1).pins,[]);
  assert.deepEqual(journal.atlas({...clone(),uid:'other'},0).heard,{});
  const stale=clone();
  stale.habitatMap.grid='old';
  assert.deepEqual(journal.atlas(stale,0).heard,{});
  assert.equal(journal.hear(data,'unknown',one),false);
  for(let i=0;i<200;i++)journal.hear(data,'coal_tit_winter',{...one,x:i*24});
  assert.equal(data.heard.coal_tit.length,48);
  assert.ok(JSON.stringify(data).length<12000);
});
function listen(s,r=.99) {
  const run=Field.calls(clips,()=>r),heard=[],warmed=[];
  function at(t,state=s,loaded=true) {
    run(state,t,(clip,p)=>loaded && !!heard.push({clip,...p}),id=>warmed.push(id));
  }
  at(0);at(12);
  return {at,heard,warmed};
}
test('loon bouts stay fixed, spend later opportunities and stop at a changing shore',()=>{
  const other={x:14,y:10,d:16},h={lake:point,sites:{lake:[point,other]}};
  const s=context({h}),{heard,at}=listen(s);
  const moved={...s,x:11,h:{...h,lake:other}};
  for(let t=13;t<=70;t++)at(t,moved);
  assert.equal(heard.length,3);
  const [a,b,answer]=heard;
  assert.equal(a.x,b.x);
  assert.equal(a.y,b.y);
  assert.notEqual(a.x,answer.x);
  assert.ok(answer.level<a.level);
  assert.ok(b.at-a.at>=5 && b.at-a.at<=15 && answer.at-b.at>=5 && answer.at-b.at<=15);
  assert.equal(new Set(heard.map(n=>n.clip)).size,3);
  at(71,context());
  assert.equal(heard.length,3);
  at(132);
  assert.equal(heard.length,4);
  assert.equal(new Set(heard.map(n=>n.clip)).size,4);
  for (const change of [{h:{lake:other,sites:{lake:[other]}}},{shelter:true},{weather:{kind:'ash',intensity:.2}}]){
    const interrupted=listen(s);
    interrupted.at(13,{...s,...change});interrupted.at(27);
    assert.equal(interrupted.heard.length,1);
  }
});
test('crows and ravens keep their natural groups and can answer only from separate sites',()=>{
  for(const [id,key,region] of [['crow','working',4],['raven','north',7]]){
    const site={x:14,y:10,d:16};
    const s=context({region,phase:'day',h:{[key]:point,sites:{[key]:[point,site]}}});
    const {at,heard}=listen(s);
    for(let t=13;t<35;t++)at(t);
    assert.equal(heard.length,2);
    assert.match(heard[0].clip,new RegExp('^field_'+id+'_[1-4]$'));
    assert.equal(heard[1].clip,'field_'+id+'_5');
    assert.notEqual(heard[0].x,heard[1].x);
    const single=listen({...s,h:{[key]:point}});
    for(let t=13;t<35;t++)single.at(t);
    assert.equal(single.heard.length,1);
  }
});
test('the owl hoot starts together at one location with the original 4.23 second spacing',()=>{
  const s=context({region:6,phase:'night',season:'winter'});
  const {at,heard,warmed}=listen(s);
  assert.deepEqual(warmed,['field_tawny_owl_2']);
  at(15.9);assert.equal(heard.length,1);
  at(16.1);
  assert.deepEqual(heard.map(a=>a.clip),['field_tawny_owl_1','field_tawny_owl_2']);
  assert.equal(heard[1].at,heard[0].at+4.23);
  assert.equal(heard[0].x,heard[1].x);
  const cancelled=listen(s);
  cancelled.at(13,null);cancelled.at(16.23);
  assert.equal(cancelled.heard.length,1);
});

test('a long dawn varies the wails and spaces the sequences. Dry basin hawks stay rare',()=>{
  function track(s) {
    let n=12;
    const run=Field.calls(clips,()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296));
    const heard=[];
    for (let tick=0;tick<6000;tick++)
      run(s,tick/5,(clip,p)=>!!heard.push({clip,...p}));
    return heard;
  }
  const calls=track(context({h:{lake:point}})),lengths=[];
  let start=-Infinity,previous;
  for (const call of calls) {
    if (!previous || call.at-previous.at>15) {
      if (previous) assert.ok(call.at-start>=60 && call.at-start<121);
      start=call.at;
      lengths.push(1);
    } else {
      assert.ok(call.at-previous.at>=5);
      lengths[lengths.length-1]++;
    }
    assert.notEqual(call.clip,previous?.clip);
    previous=call;
  }
  assert.deepEqual(new Set(lengths),new Set([1,2,3]));
  const hawks=track(context({region:3,phase:'day',h:{dry:point}}));
  assert.equal(new Set(hawks.map(c=>c.clip)).size,3);
  for (let i=1;i<hawks.length;i++) assert.ok(hawks[i].at-hawks[i-1].at>=220);
});
