const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Rig=require('../src/actor_rig');
const Baked=require('../src/painted_gaits');
test('creature motion pages release inactive atlases after leaving the scene',()=>{
  const requests=[], released=[];
  class TestImage {
    set src(url){this.url=url;requests.push(url);}
    removeAttribute(name){if(name==='src')released.push(this.url);}
  }
  const script=fs.readFileSync(require.resolve('../src/native_creature_view.js'),'utf8');
  const view=vm.runInNewContext(script+';NativeCreatureView',{Image:TestImage});
  const page={cell:[120,96],motion:'creatures/test-motion.webp',attack:true};
  view.frame(page,'f',0,100);
  view.trim(5000);
  assert.equal(released.length,0);
  view.frame(page,'f',1,6000);
  assert.equal(requests.length,1);
  view.trim(17000);
  assert.deepEqual(released,requests);
  view.frame(page,'f',2,18000);
  assert.equal(requests.length,2);
});
test('authored creatures cover each bearing and keep gait and combat phases inside their atlases',()=>{
  const script=['artcreaturemotion','native_creature_view'].map(name=>
    fs.readFileSync(require.resolve('../src/'+name+'.js'),'utf8')).join('\n');
  const {art,view}=vm.runInNewContext(script+';({art:NativeCreatureArt,view:NativeCreatureView})');
  assert.equal(view.keys.join(' '),'f dl l ul b ur s dr');
  assert.equal(Object.keys(art).sort().join(' '),'a2 a4 b403 d51 d71 l13 l21 l24 l29');
  for(const [id,entry] of Object.entries(art)){
    const [w,h]=entry.cell,[x,y]=entry.anchor;
    assert.ok(x>0&&x<w&&y>0&&y<h,id);
    assert.ok(w*h*8*16*4 < 8*1024*1024,id+' motion page exceeds the decoded image budget');
    assert.ok(entry.stride>0,id);
    for(let k=0;k<8;k++)assert.equal(view.frameIndex(entry,true,entry.stride*(k+.5)/8),k,id);
    assert.equal(view.frameIndex(entry,true,entry.stride),0,id+' phase wrap');
    assert.equal(view.frameIndex(entry,false,0),-1,id+' neutral');
    const winding={windup:.01,windupTotal:.6,chargedAttack:{type:'contact'}};
    assert.equal(view.frameIndex(entry,false,0,winding),entry.attack?11:-1,id);
    assert.equal(view.frameIndex(entry,false,0,{striking:.34}),entry.attack?12:-1,id);
    assert.equal(view.frameIndex(entry,false,0,{striking:.02}),entry.attack?15:-1,id);
    assert.equal(view.frameIndex(entry,false,0,{...winding,chargedAttack:{type:'cone',magic:true}}),-1,id);
  }
});
const ctx={ArtData:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../src/artbody.js'),'utf8'),ctx);
test('every body and direction retains its walking head size throughout the run',()=>{
  const body=ctx.ArtData.body;
  for(const combo of Object.keys(body.combos))for(let direction=0;direction<5;direction++){
    const widths=Array.from({length:8},(_,frame)=>Rig.headAnchor(body,combo,direction+5,frame)[2]);
    assert.equal(new Set(widths).size,1);const walk=body.combos[combo].a.slice(direction*8,(direction+1)*8).map(a=>a[2]).sort((a,b)=>a-b);
    assert.equal(widths[0],walk[4]);
  }
});
test('the complete gait advances by travelled distance regardless of render sampling',()=>{
  const stride=Rig.gait(true).stride,frames=new Set();for(let d=0;d<stride;d+=.001)frames.add(Rig.phase(d,true));
  assert.equal(frames.size,Baked.frames);assert.equal(Rig.phase(stride,true),0);assert.equal(Rig.phase(0,false),0);
});

test('run contacts retain a grounded foot and recovery frames have a real flight phase without stretching the body',()=>{
  for(const combo of Object.keys(ctx.ArtData.body.combos))for(let direction=0;direction<5;direction++){
    const poses=Array.from({length:8},(_,k)=>Rig.pose(ctx.ArtData.body,combo,direction+5,k));
    assert.equal(poses[0].lift,0);assert.equal(poses[4].lift,0);
    assert.ok(poses[2].lift>3&&poses[6].lift>3);
    assert.equal(new Set(poses.map(p=>p.headHeight)).size,1);
    assert.equal(new Set(poses.map(p=>p.anchor[2])).size,1);
    assert.equal(Rig.pose(ctx.ArtData.body,combo,direction,2).lift,0);
  }
});

test('head placement follows the actual skull rather than a body-centred run anchor',()=>{
  const w=80,h=80,p=new Uint8ClampedArray(w*h*4);
  for(let y=12;y<22;y++)for(let x=48;x<58;x++)p[(y*w+x)*4+3]=255;
  for(let y=23;y<77;y++)for(let x=30;x<51;x++)p[(y*w+x)*4+3]=255;
  const head=Rig.headProfile(p,w,h);
  assert.equal(head.top,12);assert.equal(head.center,52.5);assert.equal(head.width,10);
  const profiles=[];profiles[2*8+2]={top:13,center:42,width:9};profiles[7*8]=head;
  assert.deepEqual(Rig.pose(ctx.ArtData.body,1,7,0,profiles).anchor,[12,52.5,9]);
});
test('legacy and malformed appearance saves cannot request nonexistent atlases or skin transforms',()=>{
  const fallback={body:0,build:0,skin:1,hair:0,hc:1,beard:-1,hat:-1,wear:0,dye:0};
  const look=Rig.normalizeLook({body:99,skin:99,hair:NaN,hc:-3,beard:8,hat:'bad',wear:4,dye:null},fallback);
  assert.deepEqual(look,fallback);
  const legacy={body:1,hair:8,hc:2,beard:-1,hat:3,wear:1,dye:'frost'};
  assert.equal(Rig.normalizeLook(legacy,fallback),legacy);assert.equal(legacy.skin,1);assert.equal(legacy.dye,'frost');
  assert.equal(legacy.build,0);assert.equal(Rig.normalizeLook({...legacy,build:2},fallback).build,2);assert.equal(Rig.normalizeLook({...legacy,build:99},fallback).build,0);
});


test('base travel speed follows the chosen native walk/run cadence and shorter strides',()=>{
  assert.equal(Baked.frames,24);assert.ok(Math.abs(Baked.walk.cadence-120/(31/30))<.0001);assert.ok(Math.abs(Baked.run.cadence-120/(21/30))<.0001);
  for(const [running,expectedCadence,source] of [[false,Baked.walk.cadence,Baked.walk],[true,Baked.run.cadence,Baked.run]]){
    const gait=Rig.gait(running);assert.equal(gait.stride,source.stride);
    assert.ok(Math.abs(Rig.speed(running)/gait.stride*120-expectedCadence)<1e-12);
    assert.equal(Rig.phase(gait.stride,running),0);
    // Existing pursuit speed relative to the player survives the slower pace.
    const oldSpeed=running?4.6:2.2,pursuer=running?3.6:2;
    assert.ok(Math.abs(pursuer*Rig.paceScale(running)/Rig.speed(running)-pursuer/oldSpeed)<1e-12);
  }
});

test('contact sounds follow visible half-strides independently of frame sampling and speed boosts',()=>{
  for(const running of [false,true])for(const boost of [1,1.15]){
    let distance=0,contacts=0,elapsed=0;
    for(let i=0;i<900;i++){
      const dt=[.016,.05,.009,.033][i%4],next=distance+Rig.speed(running)*boost*dt;
      const count=Rig.contacts(distance,next,running);
      if(count){const phase=next/Rig.gait(running).stride%1;assert.ok(Rig.gait(running).contacts.some(c=>(phase-c+1)%1<=dt*Rig.gait(running).cadence*boost/120+1e-12));}
      contacts+=count;distance=next;elapsed+=dt;
    }
    assert.equal(contacts,Rig.contacts(0,distance,running));
    assert.ok(Math.abs(contacts-Rig.gait(running).cadence*boost*elapsed/60)<1);
    assert.equal(Rig.contacts(distance,distance,running),0);
    assert.equal(Rig.contacts(distance,distance-1,running),0);
    assert.equal(Rig.contacts(NaN,distance,running),0);
  }
});

test('changing pace preserves cycle phase and physical distance without phantom contacts',()=>{
  const actor={};Rig.advance(actor,.46,false);const before=Rig.distance(actor)/Rig.gait(false).stride,actual=actor.wd;
  const travel=.000001,contacts=Rig.advance(actor,travel,true),after=(Rig.distance(actor)-travel)/Rig.gait(true).stride;
  assert.ok(Math.abs(before-after)<1e-12);assert.equal(actor.wd,actual+travel);assert.equal(contacts,0);
  const still=Rig.distance(actor);assert.equal(Rig.advance(actor,0,false),0);assert.equal(Rig.distance(actor),still);
  Rig.advance(actor,.31,true);const runPhase=Rig.distance(actor)/Rig.gait(true).stride;
  Rig.advance(actor,travel,false);assert.ok(Math.abs((Rig.distance(actor)-travel)/Rig.gait(false).stride-runPhase)<1e-12);
});

test('each fitted stature keeps its own sole-contact stride through pace changes',()=>{
  const profileGaits=[{walk:{stride:1.1,cadence:116,contacts:[0,.46]},run:{stride:1.9,cadence:171,contacts:[0,.5]}}];
  const context={PaintedGaits:{...Baked,profileGaits}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/actor_rig'),'utf8')+';this.rig=ActorRig;',context);
  const rig=context.rig,actor={gaitProfile:0};
  assert.equal(rig.phase(1.1,false,24,0),0);assert.equal(rig.contacts(0,2.2,false,0),4);
  rig.advance(actor,.55,false);rig.advance(actor,.000001,true);
  assert.ok(Math.abs((rig.distance(actor)-.000001)/1.9-.5)<1e-10);
  assert.equal(rig.gait(false,99).stride,Baked.walk.stride);
});

test('every painted creature has a movement cycle and registered equipment belongs to a facing',()=>{
  const script=['artcreaturefacings','artmonsterfamilies','creature_gaits','creature_motion'].map(file=>
    fs.readFileSync(require.resolve('../src/'+file+'.js'),'utf8')).join('\n');
  const {art,gaits,motion}=vm.runInNewContext(script+';({art:{...CreatureFacingArt.at,...MonsterFamilyArt},gaits:CreatureGaits,motion:CreatureMotion})');
  assert.deepEqual(Object.keys(gaits.at).sort(),Object.keys(art).sort());
  const headings=['f','dl','l','ul','b','ur','s','dr'];
  for(const id of Object.keys(art)){
    assert.ok(motion.stride(id)>0 && Number.isFinite(motion.stride(id)),id+' movement cycle');
    const base={};
    for(const key of headings)assert.equal(motion.frame(id,key,base,0),base,id+' resting pose');
  }
  for(const [id,views] of Object.entries(gaits.pins)){
    assert.ok(art[id],id);
    for(const [key,pins] of Object.entries(views)){
      assert.ok(headings.includes(key),id+' '+key);
      for(const [x,y,r] of pins)assert.ok(x>=0 && x<=1 && y>=0 && y<=1 && r>0 && r<.5,id+' '+key);
    }
  }
});
