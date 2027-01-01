'use strict';
const {sourcePath} = require('../source.cjs');
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const Hydrology = require('../../src/hydrology');
const {characterAsset} = require('../../character-package.cjs');
const root = path.resolve(__dirname,'../../..');
const source = name => fs.readFileSync(sourcePath(name),'utf8');
const kinds = ['stream','river','ocean'];

function coast() {
  const w=40, h=36, profiles=new Map();
  const map={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),freshwater:new Set(),
    bridgeWater:new Map(),pal:[{}, {liquid:'lava'}],blds:[],
    hydrology:{ice:new Map(),lines:new Map([['tallyport',{}]]),mouths:new Map(),
      profileAt:(x,y)=>profiles.get(y*w+x)}};
  function wet(x,y,profile) {
    const i=y*w+x;
    map.t[i]=4;
    if(profile){map.freshwater.add(i);profiles.set(i,profile);}
    return i;
  }
  return {map,wet};
}

test('measure fractional bank distance across terrain and at confluences',()=>{
  const {map,wet}=coast();
  const mix=(x,y=15)=>Hydrology.soundMix(map,x,y);
  const silent={stream:0,river:0,ocean:0};
  wet(14,14,{name:'Central Lake'});
  wet(16,15,{kind:'pond'});
  map.b[wet(15,15)]=1;
  assert.deepEqual(mix(15),silent);
  const i=wet(10,15,{kind:'stream',habitat:'river-run'});
  assert.deepEqual(mix(11),{...silent,stream:1});
  assert.ok(mix(13).stream>mix(13.25).stream&&mix(13.25).stream>0);
  assert.deepEqual(mix(25),silent);
  map.hydrology.ice.set(i,'stable');
  assert.deepEqual(mix(10),silent);
  map.hydrology.ice.clear();
  map.t[i]=6;map.bridgeWater.set(i,3);
  assert.equal(mix(10).stream,1);
  wet(12,15,{name:'Tallyport River'});
  wet(13,15);
  const overlap=mix(12);
  assert.ok(kinds.every(k=>overlap[k]>0));
  assert.ok(Math.hypot(...Object.values(overlap))<=1+1e-10);
  const shore=wet(35,28);
  assert.deepEqual(mix(35,28),{...silent,ocean:1});
  map.t[shore]=0;
  wet(35,28,{kind:'river',salinity:'brackish'});
  assert.ok(mix(35,28).river>0&&mix(35,28).ocean>0);
  assert.deepEqual(mix(0,0),silent);
});

test('Highwatch River enters Central Lake without bringing the ocean inland',()=>{
  const geography=require('../../src/geography');
  const atlas=require('../../src/world_atlas');
  const [w,h]=geography.size;
  const map={w,h,t:[],b:[],freshwater:new Set()};
  Hydrology.prepare(map,atlas);
  const x=1139,y=1375;
  for(let j=y-9;j<=y+9;j++)for(let i=x-9;i<=x+9;i++){
    if(!geography.freshwaterAt(i,j))continue;
    map.t[j*w+i]=4;map.b[j*w+i]=1;map.freshwater.add(j*w+i);
  }
  assert.equal(Hydrology.sample(map,x,y).kind,'lake');
  const mix=Hydrology.soundMix(map,x,y);
  assert.ok(mix.river>0);
  assert.equal(mix.ocean,0);
});

test('Tallyport uses real water proximity without a periodic harbour plop, preserving dungeon drips',()=>{
  const text=source('scene_b');
  const {map,wet}=coast();
  wet(14,15);
  const calls=[], P={fx:14,fy:15};
  const show=new Function('map','P','emit','Hydrology',`
    let world=map, lastPlace='', ambientWait=0, waterWait=0, locked=false, document={hidden:false}, banner;
    let place, environmentRoom=false;
    const nearbySounds=()=>{},fieldPresentation=()=>{},locationFacts=()=>place;
    ${text.slice(text.indexOf('  function placePresentation('),text.indexOf('  function updateLocationLabel('))}
    return p=>{place=p;placePresentation(18);};`)(map,P,(...a)=>calls.push(a),Hydrology);
  show({town:true,region:1});
  assert.ok(!calls.some(([k,v])=>k==='ambient'&&v==='harbour'));
  assert.ok(calls.some(([k,v])=>k==='water'&&v.ocean>0));
  P.fx=36;
  show({town:true,region:1});
  assert.equal(calls.filter(([k])=>k==='water').at(-1)[1].ocean,0);
  map.dungeon=true;map.r=2;
  show({town:false,region:2});
  assert.deepEqual(calls.at(-1),['ambient','drip']);
});

test('approved PCM loops match the runtime, packed and offline inventories within budget',()=>{
  const catalog=require('../../../arttools/music/effects.json').effects;
  const packed=require('../../../arttools/packed_manifest.json');
  const samples=JSON.parse(source('audio').match(/const SAMPLES = (\{[\s\S]*?\});/)[1]);
  assert.ok(!samples.s_ambient_harbour&&!catalog.s_ambient_harbour);
  assert.ok(!fs.existsSync(path.join(root,'game/art/fx/s_ambient_harbour.wav')));
  assert.ok(!packed.some(r=>r.path==='art/fx/s_ambient_harbour.wav'));
  let bytes=0;
  for(const kind of kinds){
    const id='s_ambient_'+kind, entry=catalog[id], file='art/fx/'+id+'.wav';
    assert.equal(entry.path,'game/'+file);
    assert.ok(characterAsset(file));
    const data=fs.readFileSync(path.join(root,entry.path));
    const sha256=createHash('sha256').update(data).digest('hex');
    assert.equal(sha256,entry.sha256);
    assert.deepEqual(packed.find(r=>r.path===file),{path:file,size:data.length,sha256});
    bytes+=data.length;
    assert.equal(data.readUInt16LE(22),1);
    assert.equal(data.readUInt16LE(34),16);
    const pcm=new Int16Array(data.buffer,data.byteOffset+44,(data.length-44)/2);
    assert.equal(pcm.length/data.readUInt32LE(24),samples[id]);
    assert.equal(samples[id],entry.duration);
    assert.ok(Math.abs(pcm[0]-pcm.at(-1))<128);
    assert.ok(pcm.some(v=>Math.abs(v)>300));
  }
  assert.ok(bytes<=380000);
});

function mixer(holdVoices,gate,settings={mu:0},api='available'){
  const decoding=new Map();
  // Deflate streams settle on a later turn. Observe the real decode callback,
  // then let the production promise chain commit the buffer to the cache.
  const decoded=id=>new Promise(resolve=>decoding.set(id,()=>setImmediate(resolve)));
  let tick;
  const nodes=[],requests=[],listeners={},state={region:1,town:true};
  const document={hidden:false,addEventListener:(k,f)=>{listeners[k]=f;}};
  const node=()=>({connect(out){this.out=out;},disconnect(){this.out=null;}});
  const ctx={currentTime:0,state:'running',sampleRate:48000,destination:{},
    createDynamicsCompressor:()=>({...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createGain:()=>({...node(),gain:{value:1,ramps:[],setTargetAtTime(...args){this.ramps.push(args);},
      setValueAtTime(){},linearRampToValueAtTime(){}}}),
    createBuffer:(_,n)=>({getChannelData:()=>new Float32Array(n)}),
    createBufferSource(){
      const n={...node(),start(at,offset){this.initial=this.out.gain.value;this.offset=offset;},stop(){this.stopped=true;}};
      nodes.push(n);return n;
    },
    decodeAudioData(id,ready){
      if (id instanceof ArrayBuffer) id=Buffer.from(id).toString();
      const duration=Sound.MUSIC[id]?.b || Sound.SAMPLES[id] || field[id]+(/_\d+$/.test(id)?0:.6);
      ready({duration,length:Math.round(duration*this.sampleRate),numberOfChannels:1,id});
      decoding.get(id)?.();
      decoding.delete(id);
    },
    async suspend(){this.state='suspended';}
  };
  const fetch=async url=>{
    const id=path.parse(url).name;requests.push(id);
    if (holdVoices && url.endsWith('.bin')) await holdVoices;
    if (gate) await gate(id);
    if(url.endsWith('.bin'))return new Response(require('node:zlib').deflateSync(id));
    return {ok:true,arrayBuffer:()=>id};
  };
  const field=new Function(source('field_clips')+';return FieldClips')();
  const window=api==='absent'?{}:{AudioContext:function(){
    if(api==='denied')throw Error('Device unavailable');
    return ctx;
  }};
  const Sound=new Function('document','window','navigator','localStorage','setInterval','fetch',
    ['effect_files','field_clips','field_sound','audio'].map(source).join('\n')+';return Sound;')(document,window,{},
    {getItem:()=>JSON.stringify(settings),setItem(){}},f=>{tick=f;return 1;},fetch);
  state.entering=true;
  Sound.init(()=>state.entering?{entering:true}:state);Sound.unlock();state.entering=false;
  return {Sound,nodes,requests,state,decoded,ctx,advance(t){ctx.currentTime+=t;tick();},
    hide(){document.hidden=true;listeners.visibilitychange();},
    show(){document.hidden=false;listeners.visibilitychange();},
    mix(amount){Sound.sfx('water',amount);}};
}
const loaded=()=>new Promise(resolve=>setImmediate(resolve));

test('arrival retries missing recordings once and distinguishes blocked playback from mute',async()=>{
  let count=0;
  const {Sound,state,ctx,requests}=mixer(null,id=>{
    if(id==='m_tallyport' && !count++)throw Error('transient');
  },{});
  assert.equal(await Sound.prepareArrival(state,()=>({crowd:.5})),null);
  assert.equal(count,2);
  assert.equal(requests.filter(id=>id==='s_door_open').length,1);
  ctx.state='suspended';
  assert.equal(Sound.entryIssue(),'activation');
  ctx.resume=async()=>{ctx.state='running';};
  await Sound.unlock();
  assert.equal(Sound.entryIssue(),null);
  Sound.finishEntry();
  assert.equal(Sound.playing(),'m_tallyport');
  const silent=mixer(null,null,{mu:0,fxVolume:0});
  silent.ctx.state='suspended';
  assert.equal(await silent.Sound.prepareArrival(state),null);
  assert.deepEqual(silent.requests,[]);
});

test('an unavailable track, action or bed blocks play until repaired without changing preferences',async()=>{
  for(const fault of ['m_tallyport','s_hit','s_ambient_ocean']){
    let missing=true;
    const {Sound,state,requests}=mixer(null,id=>{if(missing&&id===fault)throw Error('missing');},{});
    const mix=()=>({water:{ocean:.7}});
    const levels=Sound.pref();
    assert.equal(await Sound.prepareArrival(state,mix),'missing');
    assert.equal(requests.filter(id=>id===fault).length,2);
    assert.equal(Sound.startArrival(state,mix),'missing');
    assert.equal(Sound.playing(),null);
    missing=false;
    assert.equal(await Sound.prepareArrival(state,mix),null);
    assert.equal(Sound.startArrival(state,mix),null);
    assert.equal(Sound.playing(),'m_tallyport');
    assert.deepEqual(Sound.pref(),levels);
    assert.equal(requests.filter(id=>id==='s_click').length,1);
  }
});

test('steady progress across many requests has no aggregate deadline',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {Sound,state,requests}=mixer(null,()=>new Promise(resolve=>setTimeout(resolve,1500)));
  const pending=Sound.prepareArrival(state);
  await loaded();
  for(let n=0;n<12;n++){
    t.mock.timers.tick(1500);
    await loaded();
  }
  assert.equal(await pending,null);
  assert.equal(requests.length,23);
  assert.equal(new Set(requests).size,23);
});

test('a slower follow-up request can finish after the original stall interval',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {Sound,state,requests}=mixer(null,()=>new Promise(resolve=>setTimeout(resolve,10000)),{fx:0});
  const first=Sound.prepareArrival(state);
  for(let i=0;i<2;i++){
    t.mock.timers.tick(8000);
    await loaded();
  }
  assert.equal(await first,'missing');
  const retry=Sound.prepareArrival(state,null,true);
  t.mock.timers.tick(10000);
  await loaded();
  assert.equal(await retry,null);
  assert.equal(requests.length,3);
});

test('missing Web Audio or an unavailable device blocks enabled sound only',async()=>{
  for(const [api,issue] of [['absent','unsupported'],['denied','missing']]){
    const {Sound,state}=mixer(null,null,{},api);
    assert.equal(await Sound.prepareArrival(state),issue);
    assert.equal(Sound.startArrival(state),issue);
    if(api==='absent')assert.match(Sound.warning(),/does not support sound/);
    for(const [settings,required] of [[{mu:0},true],[{fx:0},true],[{mu:0,fx:0},false],[{muVolume:0,fxVolume:0},false]]){
      const other=mixer(null,null,settings,api);
      assert.equal(await other.Sound.prepareArrival(state),required?issue:null);
      assert.equal(other.Sound.startArrival(state),required?issue:null);
      assert.deepEqual(other.requests,[]);
    }
  }
});

test('the entry gesture starts the same suspended mixer synchronously and releases its temporary source',async()=>{
  const {Sound,state,ctx,nodes}=mixer(null,null,{fx:0});
  ctx.state='suspended';
  let attempts=0;
  ctx.resume=async()=>{attempts++;};
  Sound.activateEntry();
  assert.equal(attempts,1);
  assert.equal(nodes.length,1);
  assert.equal(nodes[0].initial,1);
  assert.equal(await Sound.prepareArrival(state),'activation');
  Sound.activateEntry();
  assert.ok(nodes[0].stopped&&!nodes[0].out);
  assert.equal(nodes.filter(n=>n.out).length,1);
  Sound.cancelEntryAudio();
  assert.ok(nodes.every(n=>n.stopped&&!n.out));
  const muted=mixer(null,null,{muVolume:0,fx:0});
  muted.ctx.state='suspended';
  muted.ctx.resume=async()=>{attempts++;};
  muted.Sound.activateEntry();
  assert.equal(attempts,2);
  assert.deepEqual(muted.nodes,[]);
});

test('interrupting the mixer as an entry loop starts releases partial playback',async()=>{
  const {Sound,state,ctx,nodes}=mixer();
  const mix=()=>({water:{ocean:.7}});
  assert.equal(await Sound.prepareArrival(state,mix),null);
  const create=ctx.createBufferSource;
  ctx.createBufferSource=()=>{
    const node=create(),start=node.start;
    node.start=function(...args){start.apply(this,args);ctx.state='suspended';};
    return node;
  };
  assert.equal(Sound.startArrival(state,mix),'activation');
  Sound.cancelEntryAudio();
  assert.equal(Sound.status().effects.voices,0);
  assert.ok(nodes[0].stopped&&!nodes[0].out);
});

test('entry starts timed destination audio after scene art and respects a canceled character',async()=>{
  const game=source('game');
  const start=game.indexOf('  async function runEntry(');
  const body=game.slice(start,game.indexOf("  $('#startup-sound').addEventListener",start));
  for(const cancel of [false,true]){
    const steps=[];
    let warmed,finishWarm;
    const painting=new Promise(resolve=>warmed=resolve);
    const art=new Promise(resolve=>finishWarm=resolve);
    const scene={warmScene(){steps.push('warm');warmed();return art;}};
    const request={finish(){steps.push('finish');}};
    const state={current:true};
    const run=new Function('entry','Scene','steps','state',`
      const S={},CrashLab={},crashLog=null,app=()=>null,afterPaint=()=>Promise.resolve(),
        preparation=()=>({promise:Promise.resolve()}),syncStartupInput=()=>{},paintEntry=()=>{},
        entryStillCurrent=r=>r===entry&&state.current,boatActive=()=>true,sceneUp=true,sceneOwner=S,
        resetSceneForEntry=false,recoveryPaused=false,$=()=>({}),cancelEntry=()=>{},
        Sound={finishPickerWarmup:async()=>{},finishEntry:()=>{}},
        prepareSound=async()=>steps.push('audio'),resolveSound=async()=>steps.push('verify');
      let ready=false,startupPending=false;
      ${body}
      return runEntry;
    `)(request,scene,steps,state);
    const entered=run(request);
    await painting;
    const during=steps.slice();
    state.current=!cancel;
    finishWarm();
    await entered;
    assert.deepEqual(during,['warm'],'art must not consume the first recording deadline');
    assert.deepEqual(steps,cancel?['warm']:['warm','audio','verify','finish']);
  }
});

test('a late activation or returning from the background releases the cover without another tap',async()=>{
  const game=source('game');
  const gate=game.slice(game.indexOf('  async function waitForSound('),game.indexOf('  async function runEntry('));
  for(const kind of ['activated','hidden','cancel']){
    const {Sound,state,ctx,hide,show}=mixer(null,null,{fx:0});
    const request={}, button={focus(){}}, document=new EventTarget();
    let entry=request,draws=0;
    Sound.init(()=>state,null,()=>entry?.activated?.());
    await Sound.prepareArrival(state);
    ctx.state='suspended';
    ctx.resume=async()=>{throw Error('Activation not yet available');};
    const resolve=new Function('Sound','Scene','sceneSoundContext','entryStillCurrent','$','document','window','getEntry',
      'const PracticeBoot={active:false}, recordFault=()=>{},paintEntry=()=>{};let entry=getEntry();'+gate+';return resolveSound;')(
      Sound,{paintArrival(){draws++;}},()=>state,r=>r===entry,()=>button,document,new EventTarget(),()=>entry);
    const pending=resolve(request);
    await loaded();
    assert.equal(button.textContent,'Tap to enter');
    assert.equal(draws,0);
    if(kind==='cancel'){
      entry=null;
      request.choice('cancel');
      Sound.cancelEntryAudio();
    }else if(kind==='hidden'){
      document.hidden=true;
      hide();
      document.dispatchEvent(new Event('visibilitychange'));
      await loaded();
      assert.equal(draws,0);
      ctx.resume=async()=>{ctx.state='running';};
      document.hidden=false;
      show();
      document.dispatchEvent(new Event('visibilitychange'));
    }else{
      ctx.state='running';
      ctx.onstatechange();
    }
    await pending;
    assert.equal(draws,kind==='cancel'?0:1);
    assert.equal(Sound.playing(),kind==='cancel'?null:'m_tallyport');
    assert.equal(request.choice,null);
  }
});

test('successful decode cannot hide a failed music or loop start, including a changed destination',async()=>{
  for(const fail of ['m_tallyport','s_ambient_ocean']){
    const {Sound,state,nodes,ctx,requests}=mixer(null,null,{});
    const mix=()=>({water:{ocean:.6},crowd:.5});
    assert.equal(await Sound.prepareArrival(state,mix),null);
    const create=ctx.createBufferSource;
    ctx.createBufferSource=()=>{
      const node=create(),start=node.start;
      node.start=function(...args){
        if(this.buffer.id===fail)throw Error('synthetic start failure');
        start.apply(this,args);
      };
      return node;
    };
    assert.equal(Sound.startArrival(state,mix),'playback');
    assert.equal(nodes.find(n=>n.buffer.id===fail).out,null);
    assert.equal(Sound.status().effects.voices,0);
    ctx.createBufferSource=create;
    assert.equal(Sound.startArrival({...state,region:2},mix),'missing');
    assert.equal(Sound.startArrival(state,mix),null);
    assert.equal(Sound.playing(),'m_tallyport');
    assert.equal(Sound.status().effects.voices,2);
    assert.equal(requests.filter(id=>id==='s_ambient_market').length,1);
    Sound.finishEntry(mix);
    assert.equal(Sound.status().effects.voices,2);
  }
});

test('ambient start failures release their voices and leave the next observation usable',async()=>{
  const {Sound,state,ctx,mix}=mixer();
  await Sound.prepareEntry(state,()=>({water:{ocean:.8}}));
  Sound.finishEntry();
  const source=ctx.createBufferSource;
  ctx.createBufferSource=()=>({...source(),start(){throw Error('interrupted');}});
  assert.doesNotThrow(()=>mix({ocean:.8}));
  assert.equal(Sound.status().effects.voices,0);
  ctx.createBufferSource=source;
  mix({ocean:.8});
  assert.equal(Sound.status().effects.voices,1);
});

test('entry waits for the last destination recording before starting the live mix',async()=>{
  let release;
  const hold=new Promise(resolve=>{release=resolve;});
  const {Sound,nodes,state}=mixer(null,id=>id==='s_ambient_ocean'?hold:null);
  const mix=()=>({water:{ocean:1},crowd:.5});
  let done=false;
  const waiting=Promise.resolve(Sound.prepareEntry(state,mix)).then(()=>{done=true;});
  await loaded();
  assert.equal(done,false);
  assert.equal(nodes.length,0);
  release();
  await waiting;
  assert.ok(Sound.status().effects.cached.includes('s_door_close'));
  assert.ok(Sound.status().effects.cached.includes('s_fish_empty'));
  Sound.finishEntry(mix);
  assert.deepEqual(nodes.filter(n=>n.loop).map(n=>n.buffer.id).sort(),['s_ambient_market','s_ambient_ocean']);
});

test('a stalled decoder cannot hold entry indefinitely or start late audio',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const {Sound,state,requests,ctx}=mixer(null,null,{fx:0});
  const callbacks=[];
  ctx.decodeAudioData=(id,done)=>callbacks.push(done);
  const pending=Sound.prepareArrival(state);
  await loaded();
  for(let n=0;n<2;n++){
    t.mock.timers.tick(8000);
    await loaded();
  }
  assert.equal(await pending,'missing');
  assert.equal(requests.length,2);
  Sound.cancelEntryAudio();
  for(const done of callbacks)done({duration:70});
  await loaded();
  assert.equal(Sound.playing(),null);
  assert.deepEqual(Sound.status().cached,[]);
});

test('decode rejection and disabled playback leave a usable retry',async()=>{
  const {Sound,state,ctx}=mixer(null,null,{fx:0});
  const decode=ctx.decodeAudioData;
  ctx.decodeAudioData=(_,ok,fail)=>fail(Error('bad data'));
  assert.equal(await Sound.prepareArrival(state),'missing');
  ctx.decodeAudioData=decode;
  ctx.state='suspended';
  ctx.resume=async()=>{throw Error('blocked');};
  await Sound.unlock();
  assert.equal(await Sound.prepareArrival(state),'activation');
  ctx.resume=async()=>{ctx.state='running';};
  await Sound.unlock();
  assert.equal(Sound.entryIssue(),null);
  Sound.finishEntry();
  assert.equal(Sound.playing(),'m_tallyport');
});

test('a device interruption resumes from a running game without another entry',async()=>{
  const {Sound,state,ctx}=mixer(null,null,{fx:0});
  await Sound.prepareArrival(state);
  Sound.finishEntry();
  ctx.resume=async()=>{ctx.state='running';};
  ctx.state='interrupted';
  ctx.onstatechange();
  await loaded();
  assert.equal(Sound.state(),'running');
  assert.equal(Sound.playing(),'m_tallyport');
});

test('market uses the long recording at a varied offset and fades at a lower gain',async()=>{
  const {Sound,nodes,state}=mixer();
  const mix=()=>({crowd:1});
  await Sound.prepareEntry(state,mix);
  Sound.finishEntry(mix);
  const n=nodes.find(v=>v.buffer.id==='s_ambient_market');
  assert.ok(n.loop && n.buffer.duration>=10 && !n.loopStart && !n.loopEnd);
  assert.ok(n.offset>=0 && n.offset<n.buffer.duration);
  assert.equal(n.out.gain.ramps.at(-1)[0],.24);
  Sound.sfx('crowd',.5);
  assert.equal(n.out.gain.ramps.at(-1)[0],.12);
  Sound.sfx('crowd',0);
  assert.equal(n.out.gain.ramps.at(-1)[0],0);
});

test('enabled music waits for decode, disabled channels need no requests, and a later gesture can start play',async()=>{
  for (const settings of [{mu:0,fxVolume:0},{muVolume:0,fx:0},{muVolume:12,fx:0}]) {
    const {Sound,state,ctx,requests}=mixer(null,null,settings);
    const track=Sound.trackFor(state), decode=ctx.decodeAudioData.bind(ctx);
    let finish;
    ctx.decodeAudioData=(id,ready)=>{finish=()=>decode(id,ready);};
    ctx.state='suspended';
    let done=false;
    const wait=Sound.prepareEntry(state,()=>assert.fail('FX disabled')).then(()=>{done=true;});
    await loaded();
    if (settings.muVolume===12) {
      assert.equal(done,false);
      assert.deepEqual(requests,[track]);
      finish();
    } else assert.deepEqual(requests,[]);
    await wait;
    Sound.finishEntry();
    assert.equal(Sound.playing(),null);
    ctx.state='running';
    Sound.unlock();
    assert.equal(Sound.playing(),settings.muVolume===12?track:null);
    for (const [k,v] of Object.entries(settings)) assert.equal(Sound.pref()[k],v);
  }
});

test('failed and cancelled entry sounds cannot trap play or start stale loops',async()=>{
  const mix=()=>({water:{stream:.6,river:.7,ocean:1},crowd:.7,field:{h:{leaves:{d:0}},region:1,
    time:9,season:'spring',weather:{kind:'rain',intensity:1,wind:0},snow:0}});
  const {Sound,state,nodes,requests}=mixer(null,id=>{
    if (id==='s_step_stone_1') throw Error('missing sample');
  });
  await Sound.prepareEntry(state,mix);
  assert.equal(requests.filter(id=>id==='s_step_stone_1').length,1);
  assert.ok(requests.includes('field_rain_leaves'));
  assert.ok(Sound.status().effects.bytes<=4*1024*1024);
  Sound.finishEntry(mix);
  assert.equal(nodes.filter(n=>n.loop).length,5);
  const other=mixer(null,()=>new Promise(()=>{}));
  const waiting=other.Sound.prepareEntry(state,mix);
  other.Sound.cancelEntryAudio();
  await waiting;
  assert.deepEqual(other.Sound.status().effects.queued,[]);
  assert.equal(other.nodes.length,0);

  const missing=mixer(null,id=>{if (id.startsWith('m_')) throw Error('missing theme');},{mu:1});
  await missing.Sound.prepareEntry(state,mix);
  missing.Sound.finishEntry(()=>({}));
  assert.equal(missing.Sound.playing(),null);
  assert.equal(missing.nodes.length,0);
  assert.ok(missing.Sound.status().effects.cached.includes('s_step_sand_1'));
  assert.equal(missing.requests.filter(id=>id.startsWith('m_')).length,1);
});

test('water fades smoothly, survives town boundaries and releases stale voices without replaying late loads',async()=>{
  const {Sound,nodes,requests,state,advance,mix}=mixer();
  mix({river:1});mix({river:1});
  await loaded();
  assert.deepEqual(requests,['s_ambient_river']);
  mix({});
  assert.equal(nodes.length,0);
  mix({river:.25});
  const n=nodes[0], ramps=n.out.gain.ramps;
  assert.equal(n.loop,true);assert.equal(n.initial,0);
  state.town=false;advance(.2);mix({river:1});
  assert.ok(ramps[1][0]>ramps[0][0]&&ramps[1][0]<.5);
  mix({});
  assert.equal(ramps.at(-1)[0],0);
  assert.ok(ramps.every(r=>r[2]>=.2));
  advance(.6);mix({river:.5});
  assert.equal(nodes.length,1);
  assert.ok(!n.stopped);
  advance(3);
  assert.equal(ramps.at(-1)[0],0);
  advance(3);
  assert.ok(n.stopped&&!n.out);
  assert.equal(Sound.status().effects.voices,0);
});

test('a passing rustle fades to silence and releases the tree loop between gusts',async()=>{
  const {Sound,nodes,ctx}=mixer();
  const patch={region:4,season:'spring',phase:'day',x:5,y:5,h:{leaves:{d:0}},snow:0,
    weather:{kind:'clear',intensity:0,wind:.45}};
  const observe=time=>{ctx.currentTime=time;Sound.sfx('field',{...patch,time});};
  for(let i=0;i<120;i++){
    observe(i/5);
    await loaded();
  }
  const trees=nodes.filter(n=>n.buffer.id==='field_wind_leaves');
  assert.equal(trees.length,1);
  const [tree]=trees;
  assert.equal(tree.initial,0);
  assert.ok(tree.stopped);
  assert.equal(tree.out,null);
});

test('weather cannot replay after leaving cover and fades out on stale updates or combat',async()=>{
  const {Sound,nodes,state,advance,hide}=mixer();
  const patch={region:4,season:'spring',phase:'day',x:5,y:5,h:{leaves:{d:0}},time:0,snow:0,
    weather:{kind:'rain',intensity:.6}};
  const observe=()=>Sound.sfx('field',patch);
  observe();await loaded();
  Sound.sfx('field',null);
  assert.equal(nodes.length,0,'late loading played a stale location');
  observe();
  const rain=nodes.find(n=>n.buffer.id==='field_rain_leaves');
  assert.ok(rain.loop && rain.loopStart>0 && rain.loopEnd<rain.buffer.duration);
  assert.equal(rain.initial,0);
  const ramps=rain.out.gain.ramps, outside=ramps.at(-1)[0];
  assert.ok(outside>0 && outside<.25);
  patch.shelter=true;observe();
  assert.ok(ramps.at(-1)[0]>0 && ramps.at(-1)[0]<outside*.25);
  state.fight=true;advance(.4);
  assert.equal(ramps.at(-1)[0],0);
  state.fight=false;observe();
  assert.ok(ramps.at(-1)[0]>0);
  advance(1.2);assert.equal(ramps.at(-1)[0],0);
  advance(2);assert.ok(rain.stopped);
  observe();hide();assert.equal(Sound.status().effects.voices,0);
});

test('a loon is a single positioned recording that fades with distance and stays quiet after shelter',async()=>{
  const {Sound,nodes,ctx,state,hide}=mixer();
  state.region=4;
  const point={x:10,y:10,d:0};
  const patch={region:4,season:'spring',phase:'dawn',x:10,y:10,h:{lake:point},time:0,snow:0,
    weather:{kind:'clear',wind:0,intensity:0}};
  const observe=()=>Sound.sfx('field',patch);
  ctx.createStereoPanner=()=>({pan:{ramps:[],setTargetAtTime(...args){this.ramps.push(args);}},
    connect(out){this.out=out;},disconnect(){this.out=null;}});
  observe();
  ctx.currentTime=12;observe();await loaded();
  assert.equal(nodes.length,0);
  observe();
  const n=nodes[0];
  assert.match(n.buffer.id,/^field_loon_[1-4]$/);
  assert.ok(!n.loop);
  assert.equal(n.initial,0);
  const gain=n.out.gain.ramps,pan=n.out.out.pan.ramps,near=gain.at(-1)[0];
  patch.x+=4;point.d=16;observe();
  assert.ok(gain.at(-1)[0]>0 && gain.at(-1)[0]<near);
  assert.ok(pan.at(-1)[0]<0);
  patch.shelter=true;observe();
  assert.equal(gain.at(-1)[0],0);
  patch.shelter=false;observe();
  assert.equal(gain.at(-1)[0],0);
  hide();
  assert.ok(n.stopped);
});

test('two pending voice downloads leave hits audible without replaying them later',async()=>{
  const {promise,resolve}=Promise.withResolvers();
  const {Sound,ctx,decoded}=mixer(promise);
  let tones=0;
  const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
  ctx.createOscillator=()=>({frequency:param(),connect(){},start(){tones++;},stop(){}});
  const gain=ctx.createGain;
  ctx.createGain=()=>({...gain(),gain:param()});
  ctx.createBiquadFilter=()=>({Q:{},frequency:param(),connect(){}});
  const calls=Object.keys(Sound.SAMPLES).filter(id=>id.startsWith('s_call_')).slice(0,2);
  const done=Promise.all([...calls,'s_hit'].map(decoded));
  for(const id of calls) Sound.primeVoice(id.slice(7));
  Sound.sfx('hit');
  assert.deepEqual(Sound.status().effects.loading,calls);
  assert.deepEqual(Sound.status().effects.queued,['s_hit']);
  assert.equal(tones,1);
  assert.equal(Sound.status().effects.voices,0);
  resolve();
  await done;
  assert.ok(Sound.status().effects.cached.includes('s_hit'));
  assert.equal(Sound.status().effects.voices,0);
  Sound.sfx('hit');
  assert.equal(tones,1);
  assert.equal(Sound.status().effects.voices,1);
  assert.equal(Sound.status().effects.lastSample,'s_hit');
});

test('active loops survive effect churn, yield to scene changes and obey mute and hidden tabs',async()=>{
  const {Sound,state,nodes,requests,advance,mix,hide,decoded}=mixer();
  const all={river:.5,stream:.5,ocean:.5};
  mix(all);await loaded();mix(all);
  assert.equal(nodes.length,3);
  for(const id of Object.keys(Sound.SAMPLES).filter(id=>id.startsWith('s_call_')).slice(0,30)){
    const done=decoded(id);
    Sound.primeVoice(id.slice(7));
    await done;
    assert.ok(Sound.status().effects.cached.includes(id),id);
    mix(all);
  }
  assert.equal(requests.filter(id=>id.startsWith('s_ambient_')).length,3);
  assert.ok(Sound.status().effects.bytes<=4194304);
  const hitReady=decoded('s_hit');
  Sound.sfx('hit');await hitReady;
  assert.ok(Sound.status().effects.cached.includes('s_hit'));
  for(let i=0;i<15;i++){advance(.04);Sound.sfx('hit');mix(all);}
  assert.equal(Sound.status().effects.voices,12);
  assert.ok(nodes.slice(0,3).every(n=>!n.stopped));
  assert.equal(nodes.at(-1).buffer.id,'s_hit');
  state.venue='tavern';advance(.4);
  assert.ok(nodes.slice(0,3).every(n=>n.out.gain.ramps.at(-1)[0]===0));
  state.venue=null;mix(all);Sound.setVolume('fx',0);mix(all);
  assert.equal(Sound.status().effects.voices,0);
  Sound.setVolume('fx',70);await loaded();mix(all);await loaded();mix(all);
  assert.equal(Sound.status().effects.voices,3);
  hide();
  assert.equal(Sound.status().effects.voices,0);
});
