'use strict';
const {sourcePath} = require('../source.cjs');
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const read = name => fs.readFileSync(sourcePath(name),'utf8');
const scene = read('scene_b'), game = read('game');
const ActorRig = require('../../src/actor_rig'), MountView = require('../../src/mount_view');
const MountArt = require('../../src/artmount');

test('the last creature drop is quiet and leaves no icon, while other treasure still sparkles', () => {
  const events = [], slashes = [], emptied = [];
  const FX = new Function('map','emit','slashes', scene.slice(scene.indexOf('const FX = {'),scene.indexOf('    lesson(actors='))+
    '}; return FX;')({}, name=>events.push(name), slashes);
  const finish = new Function('MenuActivityLoot','Scene','LB','gid','save','renderHud','closeSheet','lootDraw',
    game.slice(game.indexOf('function lootDone()'),game.indexOf('function tapSatchel('))+'lootDone();');
  const collect = (satchel,taken,body) => finish(require('../../src/menu_activity_loot'),{FX,emptied:e=>emptied.push(e)},{
    bodyId:body?.mine,e:{x:3,y:7,...body},satchel,L:[{taken:true},{taken}]
  },()=>null,()=>{},()=>{},()=>{},()=>{});
  collect({},false);
  assert.equal(emptied.length,0);
  assert.equal(slashes.length,0);
  collect({},true);
  assert.equal(emptied.length,1);
  assert.deepEqual(slashes,[]);
  assert.deepEqual(events,[]);
  collect({},true,{mine:true});
  collect(null,true); // Non-satchel remains
  FX.treasure(8,9); // Cache
  assert.deepEqual(events,['coins','coins']);
  assert.deepEqual(slashes.map(s=>[s.x,s.y]),[[3,6.6],[3,6.6],[8,8.6]]);
});

test('walking and running use sand across every shore, including northern shingle', () => {
  const map={w:1,t:[5],reg:[7],surface:[5]}, events=[];
  const step = new Function('map','P','emit',scene.slice(scene.indexOf('  function footfall('),
    scene.indexOf('  function onTile()'))+'return footfall;')(map,{x:0,y:0},(name,surface)=>events.push([name,surface]));
  for (const variant of [5,0,1,2,3,4]) {
    map.surface[0]=variant;
    for (const running of [false,true]) {
      step(false,running);
      assert.deepEqual(events.pop(),['step','sand']);
    }
    step(true,false);
    assert.deepEqual(events.pop(),['hoof',variant===5?'stone':'sand']);
  }
  for (const [tile,surface] of [[0,'snow'],[1,'snow'],[3,'stone'],[6,'wood'],[7,'stone']]) {
    map.t[0]=tile;
    step(false,true);
    assert.deepEqual(events.pop(),['step',surface]);
  }
});

function field() {
  const P={x:20,y:20,fx:20,fy:20}, events=[];
  const map={w:50,t:new Uint8Array(2500)};
  map.t[20*50+20]=3;
  const advance = new Function('ActorRig','MountView','MountArt','P','map','host','tallyView','emit',
    scene.slice(scene.indexOf('function advanceGait('),scene.indexOf('function onTile()'))+'return advanceGait;')(
    ActorRig,MountView,MountArt,P,map,{mounted:()=>true},{a:1,c:-1},(name,detail)=>events.push({name,detail}));
  return {P,events,advance};
}

test('four hoof contacts per mounted stride, none when stopped or out of range', () => {
  const {P,events,advance}=field();
  const ride=(actor,running=true)=>{
    const stride=running?MountArt.stride.gallop:MountArt.stride.walk;
    for(let i=0;i<32;i++)advance(actor,stride/32,running);
  };
  const npc={kind:'adventurer',mounted:true,x:18,y:20,fx:18,fy:20,tx:19,wd:.21};
  for(const change of [{mounted:false},{dead:true},{quarry:{}},{fx:48},{tx:null}])ride({...npc,...change});
  advance(npc,0,true);
  assert.equal(events.length,0);
  ride(npc);
  assert.equal(events.length,4);
  assert.ok(events.every(({name,detail})=>name==='hoof' && detail.surface==='grass' && detail.pan<0));
  const near=events[0].detail.gain;
  events.length=0;
  ride({...npc,fx:20,fy:12,x:20,y:12});
  assert.equal(events.length,4);
  assert.ok(events.every(({detail})=>detail.pan>0 && detail.gain>0 && detail.gain<near));
  events.length=0;
  ride(P);
  assert.equal(new Set(events.map(e=>e.detail.gain)).size,4,'the gallop has four different accents');
  ride(P,false);
  assert.equal(events.length,8);
  assert.ok(events.every(({name,detail})=>name==='hoof' && (detail.surface||detail)==='stone'));
});

test('actual adventurer movement fades in, crosses the listener and recedes, then stops',()=>{
  const {events,advance}=field();
  const combat=read('scene_combat');
  const move=new Function('advanceGait',combat.slice(combat.indexOf('function combatMove('),
    combat.indexOf('function offerEvasiveOpening('))+'return combatMove;')(advance);
  const horse={kind:'adventurer',mounted:true,fx:6,fy:21,x:7,y:21};
  for(let x=7;x<=34;x++){
    horse.tx=x;
    horse.ty=21;
    for(let i=0;i<16;i++)move(horse,null,1/60,4.3);
    assert.equal(horse.tx,null);
  }
  const count=events.length;
  assert.ok(count>=28 && count<=32);
  const loudest=Math.max(...events.map(e=>e.detail.gain));
  assert.ok(loudest>.6);
  assert.ok(events[0].detail.pan<-.7 && events[0].detail.gain<.05);
  assert.ok(events.at(-1).detail.pan>.7 && events.at(-1).detail.gain<.05);
  move(horse,null,1,4.3);
  assert.equal(events.length,count);
});

async function soundFixture(scene={entering:true}) {
  const nodes=[];
  const unit=()=>({connect(out){this.out=out;},disconnect(){this.out=null;}});
  const ctx={currentTime:1,state:'running',sampleRate:16000,destination:{},
    createDynamicsCompressor:()=>({...unit(),threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createGain:()=>({...unit(),gain:{value:1,setTargetAtTime(v){this.value=v;}}}),
    createStereoPanner:()=>({...unit(),pan:{value:0}}),
    createBuffer:()=>({getChannelData:()=>new Float32Array(16000)}),
    createBufferSource(){
      const n={...unit(),playbackRate:{},start(...args){this.args=args;nodes.push(this);},stop(){this.stopped=true;}};
      return n;
    },
    decodeAudioData(id,resolve){resolve({id,duration:sound.SAMPLES[id],length:3000,numberOfChannels:1});}
  };
  const fetch=async url=>({ok:true,arrayBuffer:()=>url.split('/').at(-1).slice(0,-4)});
  const sound=new Function('document','window','localStorage','navigator','fetch','setInterval','performance',read('effect_files')+read('audio')+';return Sound;')(
    {hidden:false,addEventListener(){}},{AudioContext:function(){return ctx;}},{getItem(){},setItem(){}},{},fetch,()=>1,{now:()=>ctx.currentTime*1000});
  sound.init(()=>scene);
  sound.unlock();
  return {ctx,sound,nodes};
}

test('folding cards brush the felt once, soften for fast play and respect effects mute',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  const param=()=>({peak:0,setValueAtTime(){},exponentialRampToValueAtTime(v){this.peak=Math.max(this.peak,v);}});
  const gain=ctx.createGain;
  ctx.createGain=()=>({...gain(),gain:param()});
  ctx.createBiquadFilter=()=>({...gain(),frequency:param(),Q:{}});
  sound.sfx('pokerFold');
  assert.equal(nodes.length,3);
  const bus=nodes[0].out.out.out;
  assert.ok(bus && nodes.every(n=>n.out.out.out===bus && n.stopped));
  assert.ok(nodes[0].args[0]<nodes[1].args[0] && nodes[1].args[0]<nodes[2].args[0]);
  ctx.currentTime++;
  sound.sfx('pokerFold',{fast:true});
  assert.equal(nodes.length,6);
  for(let i=0;i<3;i++)assert.ok(nodes[i+3].out.out.gain.peak<nodes[i].out.out.gain.peak);
  sound.setFx(false);
  ctx.currentTime++;
  sound.sfx('pokerFold');
  assert.equal(nodes.length,6);
});

test('poker uses one small stack for wagers and an unpitched felt tap on the same muted effects bus',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
  const gain=ctx.createGain;
  ctx.createGain=()=>({...gain(),gain:param()});
  ctx.createBiquadFilter=()=>({...gain(),frequency:param(),Q:{}});
  let oscillators=0;
  ctx.createOscillator=()=>{oscillators++;return {...ctx.createBufferSource(),frequency:param()};};
  sound.preparePoker();
  await new Promise(resolve=>setImmediate(resolve));
  for(const count of [1,4,20]){
    ctx.currentTime+=.2;
    sound.sfx('pokerChips',{count,fast:count===20});
  }
  assert.deepEqual(nodes.map(n=>n.buffer.id),Array(3).fill('s_mix_table'));
  sound.sfx('pokerCheck');
  assert.equal(nodes.length,4);
  assert.equal(nodes[3].buffer.id,'s_mix_table');
  assert.ok(nodes[3].args[1]>=nodes[0].args[2]);
  assert.ok(nodes[3].args[2]<.13);
  assert.ok(nodes[2].out.gain.value<nodes[0].out.gain.value);
  assert.equal(oscillators,0,'A felt tap should not ring');
  assert.equal(nodes[3].out.out,nodes[0].out.out);
  sound.setFx(false);
  ctx.currentTime+=.2;
  sound.sfx('pokerCheck');
  sound.sfx('pokerChips',{count:3});
  assert.equal(nodes.length,4);
});

test('SQL controls play one quiet menu click on the effects bus and respect mute',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  const key={closest:selector=>selector==='.sql-workbench'};
  sound.buttonClick(key);
  await new Promise(resolve=>setImmediate(resolve));
  ctx.currentTime+=.1;
  sound.buttonClick(key);
  sound.sfx('click','sql');
  ctx.currentTime+=.1;
  sound.buttonClick({});
  assert.deepEqual(nodes.map(n=>n.buffer.id),['s_click','s_click']);
  assert.equal(nodes[0].out.out,nodes[1].out.out);
  assert.ok(nodes[0].out.gain.value>0 && nodes[0].out.gain.value<nodes[1].out.gain.value*.25);
  sound.setFx(false);
  ctx.currentTime+=.1;
  sound.sfx('click','sql');
  assert.equal(nodes.length,2);
});

test('a passing rider pans through the effects bus without stealing the player contact',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  const passing={surface:'grass',pan:-.6,gain:.25};
  sound.sfx('hoof',passing);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(nodes.length,0,'no loud synthesized step or delayed replay on a distant cache miss');
  ctx.currentTime+=.1;
  sound.sfx('hoof',passing);
  sound.sfx('hoof','grass');
  assert.equal(nodes.length,2);
  const [rider,player]=nodes;
  assert.match(rider.buffer.id,/^s_hoof_grass_/);
  assert.equal(rider.out.out.pan.value,-.6);
  assert.equal(rider.out.out.out,player.out.out);
  assert.ok(rider.out.gain.value<player.out.gain.value*.3);
  const panner=rider.out.out;
  rider.onended();
  assert.equal(panner.out,null);
  sound.setFx(false);
  ctx.currentTime+=1;
  sound.sfx('hoof',passing);
  assert.equal(nodes.length,2);
});

test('mono devices still attenuate centered passing riders and retain both door transitions',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  delete ctx.createStereoPanner;
  const passing={surface:'wood',pan:0,gain:.2};
  sound.sfx('hoof',passing);
  await new Promise(resolve=>setImmediate(resolve));
  ctx.currentTime+=.1;
  sound.sfx('hoof',passing);
  sound.sfx('hoof',{surface:'wood',gain:1});
  assert.equal(nodes.length,2);
  assert.equal(nodes[0].out.out,nodes[1].out.out);
  assert.ok(nodes[0].out.gain.value<nodes[1].out.gain.value*.25);
  assert.equal(sound.sampleFor('door','opening'),'s_door_open');
  assert.equal(sound.sampleFor('door','closing'),'s_door_close');
});

test('approved door and hoof cuts match provenance, playback durations and the asset budget',async()=>{
  const {sound}=await soundFixture();
  const {effects}=require('../../../arttools/music/effects.json');
  const cuts=Object.entries(effects).filter(([id])=>/^s_(door|hoof)_/.test(id));
  assert.equal(cuts.length,14);
  let bytes=0;
  for(const [id,entry] of cuts){
    const pcm=fs.readFileSync(require.resolve('../../../'+entry.path));
    bytes+=pcm.length;
    assert.equal(entry.origin.kind,'cc0-foley',id);
    assert.equal(createHash('sha256').update(pcm).digest('hex'),entry.sha256);
    assert.equal(pcm.readUInt16LE(22),1);
    assert.equal(pcm.readUInt16LE(34),16);
    const rate=pcm.readUInt32LE(24), frames=pcm.readUInt32LE(40)/2;
    assert.equal(rate,entry.sampleRate);
    assert.ok(Math.abs(frames/rate-sound.SAMPLES[id])<1/rate);
    assert.ok(pcm.subarray(-Math.round(.02*rate)*2).every(v=>v===0));
    if(id.startsWith('s_hoof_'))assert.ok(frames/rate<.18);
  }
  assert.ok(bytes<=15122+14146+12*5196+90000);
});

test('a hidden quickbar cannot strand combat audio on a dormant roster or an unactivated field',async()=>{
  const scene={title:true,picker:true};
  const {sound,ctx}=await soundFixture(scene);
  await new Promise(resolve=>setImmediate(resolve));
  const layout=()=>{
    sound.prepareFoley('hit');
    sound.prepareFoley('basic.archery',true);
    sound.prepareFoley('recover');
  };
  ctx.state='suspended';
  layout();
  assert.deepEqual(sound.status().effects.queued,[]);
  scene.title=scene.picker=false;
  layout();
  assert.deepEqual(sound.status().effects.queued,[]);
  ctx.state='running';
  scene.title=scene.picker=true;
  layout();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(!sound.status().effects.cached.some(id=>id.startsWith('s_mix_')));
  scene.title=scene.picker=false;
  sound.finishEntry();
  await new Promise(resolve=>setImmediate(resolve));
  for(const id of ['s_mix_latch','s_mix_contact','s_mix_basic','s_mix_support'])
    assert.ok(sound.status().effects.cached.includes(id),id);
  assert.deepEqual(sound.status().effects.queued,[]);
});

test('the latch waits for entry, survives other effects and plays exactly one contact per manual change',async()=>{
  const scene={entering:true};
  const {sound,nodes}=await soundFixture(scene);
  assert.ok(!sound.status().effects.cached.includes('s_mix_latch'));
  scene.entering=false;
  sound.finishEntry();
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(sound.status().effects.cached.includes('s_mix_latch'));
  const {effects}=require('../../../arttools/music/effects.json');
  for(const [name,row] of Object.entries(effects)){
    if(!row.origin.clips||name==='s_mix_latch')continue;
    sound.prepareFoley(Object.keys(row.origin.clips)[0]);
    await new Promise(resolve=>setImmediate(resolve));
  }
  const cache=sound.status().effects;
  assert.equal(cache.cached.length,24);
  assert.ok(cache.cached.includes('s_mix_latch') && cache.bytes<=4194304);
  const before=nodes.length;
  assert.ok(sound.foley('unlock'));
  assert.ok(sound.foley('lock'));
  assert.equal(nodes.length,before+2);
  assert.deepEqual(nodes.slice(-2).map(node=>node.args[1]),[4325/22050,0]);
});

test('every Mix C contact has distinct verified PCM and stays in its own sample range',async()=>{
  const {ctx,sound,nodes}=await soundFixture();
  const {effects}=require('../../../arttools/music/effects.json');
  const Technique=require('../../src/techniques');
  const pending=new Set([...Technique.catalog.map(d=>d.id),'backstab',...Object.keys(Technique.weapons).map(k=>'basic.'+k)]);
  const digests=new Set();
  assert.equal(pending.size,90);
  assert.equal(sound.foley('missing'),false);
  assert.equal(sound.foley('constructor'),false);
  for(const [id,row] of Object.entries(effects)){
    if(row.origin.kind!=='recorded-mix')continue;
    const bytes=fs.readFileSync(require.resolve('../../art/fx/'+id+'.wav'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256);
    assert.equal(sound.SAMPLES[id],row.duration);
    for(const [key,{start,frames}] of Object.entries(row.origin.clips)){
      pending.delete(key);
      sound.prepareFoley(key);
      await new Promise(resolve=>setImmediate(resolve));
      assert.ok(sound.foley(key),key);
      const n=nodes.at(-1);
      assert.equal(n.buffer.id,id,key);
      assert.deepEqual(n.args,[ctx.currentTime,start/22050,frames/22050],key);
      assert.ok(n.args[1]+n.args[2]<=n.buffer.duration);
      const hash=createHash('sha256').update(bytes.subarray(44+start*2,44+2*(start+frames))).digest('hex');
      assert.ok(!digests.has(hash),key);
      digests.add(hash);
    }
  }
  assert.equal(digests.size,142);
  assert.deepEqual([...pending],[]);
  const count=nodes.length;
  sound.sfx('bow');sound.sfx('creature','bow');
  assert.equal(nodes.length,count);
  sound.prepareFoley('magery.fireball');
  await new Promise(resolve=>setImmediate(resolve));
  assert.ok(sound.foley('magery.fireball:cast',{charge:true,duration:1.65}));
  const charge=nodes.at(-1);
  assert.ok(Math.abs(charge.args[2]/charge.playbackRate.value-1.65)<.001);
  sound.stopCharge();
  assert.ok(charge.stopped);
  sound.prepareFoley('magery.blizzard');
  await new Promise(resolve=>setImmediate(resolve));
  ctx.currentTime++;
  for(let i=0;i<3;i++)sound.foley('magery.blizzard');
  assert.equal(nodes.length,count+2,'one pulse across three targets');
  ctx.currentTime++;
  sound.foley('magery.blizzard');
  assert.equal(nodes.length,count+3,'the next pulse is distinct');
  sound.setFx(false);
  sound.foley('magery.fireball');
  assert.equal(nodes.length,count+3);
});
