'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {check,checkPage}=require('../../tools/characters/field.cjs');
const {characterAsset}=require('../../character-package.cjs');
const legacy=require('../../docs/character-assets/character-bank.json');
const sheet=require('../../art/characters/field/base/m-descent.json');
const runtime=n=>fs.readFileSync(path.resolve(__dirname,'../../src',n+'.js'),'utf8');

test('field artwork covers both bodies, fourteen contacts per bearing and validated image pairs',()=>{
  assert.deepEqual(check(),{pages:60,frames:6720,bytes:14387903});
  function reject(edit,reason){
    const page=structuredClone(sheet);
    edit(page,page.records[0].frames[0]);
    assert.throws(()=>checkPage(page,'m-descent',sheet.dims),reason);
  }
  reject((p,f)=>f.rect[0]=-1,/rectangle/);
  reject((p,f)=>f.left=[0,NaN],/left pair/);
  reject((p,f)=>f.seen[1]=1,/Visibility/);
  reject(p=>p.records[0].frames.pop(),/13 !== 14/);
  reject(p=>p.records[0].code='S');
  reject(p=>p.clock.times[2]=p.clock.times[1]);
});

test('only superseded armed sheets leave the legacy bank and none is still addressable',()=>{
  const prefix='art/characters/';
  const routes=vm.runInNewContext(runtime('character_data')+'\nCharacterData.routes');
  const names=Object.keys(legacy.files);
  const replaced=names.filter(k=>!characterAsset(prefix+k));
  assert.equal(replaced.length,209);
  assert.equal(names.length-replaced.length,981);
  for(const [alias,file] of Object.entries(legacy.paths)){
    assert.equal(routes[alias],characterAsset(prefix+file)?file:undefined,alias);
  }
  assert.equal(Object.keys(routes).length,1171);
  assert(!runtime('character_field').includes('CharacterArmed.draw('));
  const source=runtime('rendering/field_painter');
  const art=JSON.parse(source.match(/^const artPaths=(\{.*\});$/m)[1]);
  const files=new Set(Object.values(routes));
  for(const entry of Object.values(art)){
    assert(entry.startsWith(prefix)&&files.has(entry.slice(prefix.length)),entry);
  }
});

test('the player and a pursuing NPC use the same painted direction and both carry states',()=>{
  const Intent=require('../../src/rendering/field_intent');
  const Look=require('../../src/rendering/field_look');
  const a={combo:1,wpn:1,shield:21,gear:{weapon:'w1',shield:'shield-kite'}};
  for(let source=0;source<8;source++){
    for(const row of [-1,0,5,10])for(const engaged of [false,true]){
      const pose={source,row};
      const player=Intent.resolve({}, {...pose,player:true,engaged});
      const npc=Intent.resolve({combat:{phase:engaged?'chase':'return'}},pose);
      const view=intent=>Look.resolve(a,null,{...pose,intent});
      assert.deepEqual(view(player),view(npc));
      assert.equal(view(npc).drawn,engaged||row===10);
      assert.equal(view(npc).d,(source+4)%8);
    }
  }
});

function fittingSources(){
  const src=runtime('rendering/field_painter'),images=[],surfaces=[];
  let bad=false;
  const canvas=(width,height)=>{
    const c={width,height,draws:[],getContext:()=>({
      drawImage(source,...args){
        assert.ok(!source.closed,'read from a released donor');
        c.draws.push([source,...args]);
      },
      getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData(){}
    })};
    surfaces.push(c);
    return c;
  };
  const bitmap=async file=>{
    const [width,height]=file.endsWith('-cut.webp')?[1136,1280]:file.endsWith('-doll.webp')?[848,768]:
      file.includes('cut-heads/')?[768,640]:
      file.endsWith('-turn.webp')?[1320,768]:file.endsWith('1.webp')?[1344,2720]:[1568,2720];
    const im={file,width:bad&&file.endsWith('-cut.webp')?1:width,height,closed:0,close(){this.closed++}};
    images.push(im);
    return im;
  };
  const context={bitmap,colorIndex:{Brown:0},document:{createElement:()=>canvas(0,0)},CutPaint:{canvas},
    CutPlate:{kit:{plates:{}},ramps:{Original:[]}}};
  const source=src.slice(src.indexOf('const Wardrobe=(()=>{'),src.indexOf('return {init,load,options,make,sheets(look)'))+
    'return {body,files,load}})();\n'+src.slice(src.indexOf('const Drape=(()=>{'),src.indexOf('return {prepare,gait,strike}'))+
    'return {prepare}})();\n({Wardrobe,Drape})';
  return {...vm.runInNewContext(source,context),images,surfaces,badSize:value=>{bad=value}};
}

test('fitted bodies reuse one turn and compact cut and hand sources across both sexes',async()=>{
  const {Wardrobe:w,images}=fittingSources();
  const body=sex=>w.body('tunic',sex,'Original','Standard','Original');
  const [m,again,f]=await Promise.all([body('m'),body('m'),body('w')]);
  assert.equal(m,again);
  assert.equal(images.length,4);
  const turn=images.find(im=>im.file.endsWith('-turn.webp'));
  assert.equal(turn.closed,0);
  for(const im of images.filter(im=>im!==turn))assert.equal(im.closed,1);
  const sources=await Promise.all([...w.files.values()]);
  const hands=sources.find(im=>im.width===160);
  assert.equal(hands.height,144);
  assert.deepEqual(hands.draws.map(draw=>draw.slice(1)),[
    [66,293,72,72,0,0,72,72],[284,285,88,72,72,0,88,72],
    [502,303,72,72,0,72,72,72],[696,299,88,72,72,72,88,72]]);
  for(const [tile,y] of [[m,0],[f,72]]){
    assert.equal(tile.draws[0][0],turn);
    assert.equal(tile.draws[0][2],y?384:0);
    const cut=tile.draws[1][0];
    assert.deepEqual(cut.draws[0].slice(1),[0,512,852,256,0,0,852,256]);
    assert.deepEqual(tile.draws[1],[cut,0,384]);
    assert.deepEqual(tile.draws[4],[hands,0,y,72,72,528,640,72,72]);
    assert.deepEqual(tile.draws[5],[hands,72,y,88,72,608,640,88,72]);
  }
  assert.equal(sources.reduce((n,c)=>n+c.width*c.height*4,0),4*(1320*768+2*852*256+160*144));
});

test('a malformed wardrobe decode releases its source and can be replaced without a second turn',async()=>{
  const {Wardrobe:w,badSize,images}=fittingSources();
  const fit=()=>w.body('tunic','m','Original','Standard','Original');
  badSize(true);
  await assert.rejects(fit(),/Wrong W26 dimensions/);
  assert.equal(images.find(im=>im.width===1).closed,1);
  badSize(false);
  assert.equal((await fit()).width,855);
  assert.equal(images.length,4);
});

test('the robe and trousers share a pending hand decode even after six other photos',async()=>{
  const {Wardrobe:w,images}=fittingSources();
  const look={sex:'m',suit:'robe',gloves:'Leather'};
  await w.load(look);
  await w.load(look);
  assert.equal(images.filter(im=>im.file==='wardrobe/tunic-doll.webp').length,1);
  assert.equal(images.length,10);
  assert.equal(w.files.size,6);
});

test('walk and run reuse compact western cloak samples while attacks keep the native source',async()=>{
  const {Drape:d,images,surfaces}=fittingSources();
  const look={sex:'w',cloak:'royal'};
  for(const mode of ['walk','run','walk','run'])await d.prepare(look,mode);
  assert.equal(images.length,2);
  for(const im of images)assert.equal(im.closed,1);
  const [walk,run]=surfaces;
  assert.deepEqual(walk.draws[0].slice(1),[28,1759,116,42,0,0,116,42]);
  assert.deepEqual(walk.draws[11].slice(1),[1148,2031,116,42,1276,0,116,42]);
  assert.deepEqual(run.draws[13].slice(1),[1372,2031,116,28,1508,0,116,28]);
  await d.prepare({sex:'m',cloak:'mark'},'run');
  assert.equal(walk.width,0,'the oldest compact page is released');
  assert.equal(surfaces.filter(c=>c.width>0).length,2);
  await d.prepare(look,'attack');
  assert.equal(surfaces.filter(c=>c.width>0).length,0);
  assert.equal(images[3].closed,0);
  await d.prepare(look,'walk');
  assert.equal(images[3].closed,1);
});

// Stall the painter after travel is ready, as on a busy first visit.
function busyField(){
  const ready=new Map(),requests=[];
  const key=s=>JSON.stringify([s.mode,s.d,s.drawn,s.look,s.special,!!s.readyOnly]);
  const kit={
    key,get:s=>ready.get(key(s)),partial:()=>null,advance(){},
    prepare(s,p){requests.push({s,p});return new Promise(()=>{})}
  };
  const motion=vm.runInNewContext(runtime('rendering/field_motion')+'\nFieldMotion',{
    FieldStrips:{open:()=>kit},CharacterFieldLook:require('../../src/rendering/field_look'),queueMicrotask
  });
  const actor={combo:1,wpn:1,shield:21,gear:{weapon:'w1',shield:'shield-kite'}};
  const identity=require('../../src/character_identity').resolve(actor);
  const pose=(action,carry,source=0,id=identity,player=true)=>motion.plan(id,actor,
    {row:action==='idle'?-1:5,source,intent:{action,carry,player}},action,.25);
  function deliver(s){
    ready.set(key(s),{clock:{times:[0]},frames:[{pins:{},kind:s.mode}]});
  }
  return {requests,pose,identity,deliver};
}

test('a cold drawn turn retains only the matching back mount until guard or gait is available',()=>{
  const {pose,identity,requests,deliver}=busyField();
  pose('idle','stowed');
  deliver(requests[0].s);
  const resting=pose('idle','stowed'),waiting=pose('run','drawn');
  assert.equal(waiting.sample?.kind,'hold');
  assert(waiting.rack&&waiting.pending);
  assert.notEqual(resting.key,waiting.key);
  assert.equal(pose('run','drawn',1).sample,undefined);
  assert.equal(pose('run','drawn',0,{...identity,right:'gear/w3'}).sample,undefined);
  const desired=requests.find(r=>r.s.mode==='run').s;
  deliver({...desired,mode:'attack',readyOnly:true});
  assert.equal(pose('run','drawn').sample.kind,'attack');
  deliver(desired);
  const moving=pose('run','drawn');
  assert.equal(moving.sample.kind,'run');
  assert(!moving.rack&&!moving.pending);
});

test('background walking requests leave space for player turns in all eight directions',()=>{
  const {pose,identity,requests}=busyField();
  for(const right of ['gear/w1','gear/w2','gear/w3'])for(let d=0;d<8;d++)
    pose('walk','stowed',d,{...identity,right},false);
  for(let d=0;d<8;d++)pose('run','drawn',d);
  assert.equal(requests.filter(r=>r.s.mode==='run'&&r.s.drawn).length,8);
  assert.equal(requests.length,24);
});

test('a failed stowed weapon keeps the fitted hero and reuses only the matching complete frame',async()=>{
  const actor={combo:1,gear:{weapon:'w1'}};
  const identity=require('../../src/character_identity');
  const look=identity.resolve(actor);
  let state='ready',identityAvailable=true,opens=0;
  const kit={
    key:JSON.stringify,partial(){},advance(){},
    get closed(){return state==='closed'},
    get(s){
      if(this.closed)throw Error('Closed');
      if(state==='ready'&&!s.drawn)return {clock:{times:[0]},frames:[{x:0,y:0,pins:{},
        canvas:{width:4,height:5},detail:{}}]};
    },
    prepare(){return Promise.reject(Error('Missing sheet'))}
  };
  const context={
    FieldStrips:{open(){
      if(++opens>1)state='ready';
      return Object.create(kit);
    }},CharacterFieldLook:require('../../src/rendering/field_look'),queueMicrotask,
    CharacterIdentity:{resolve:identity.resolve,apply:()=>identityAvailable},
    CharacterBank:{image:()=>({}),data:k=>k==='cloth'?[{key:look.suit,body:'Man',action:'Turn',
      layout:'turn',frames:1,width:12,height:12,file:'turn.webp'}]:[]},
    PaintedCharacterView:{state:()=>'hold'},
    document:{createElement:()=>({getContext:()=>({drawImage(){},resetTransform(){},scale(){},translate(){},
      getImageData:()=>({data:new Uint8ClampedArray(12*12*4).fill(255)})})})}
  };
  const {motion,field}=vm.runInNewContext(runtime('rendering/field_motion')+'\n'+runtime('character_field')+
    '\n({motion:FieldMotion,field:CharacterField})',context);
  const frame=(source=0,a=actor)=>field.frame(a,{row:-1,source,frame:0,
    intent:{action:'idle',carry:'stowed',player:true}});
  const good=frame();
  assert.equal(good.weaponPose.stowed,true);
  await motion.wait();
  state='missing';
  const cold=frame();
  assert.ok(cold.pendingParts&&!cold.weaponPose);
  await motion.wait();
  assert.equal(frame(),good,'failed strip can reuse this precise pose');
  state='closed';
  assert.equal(frame(),good);
  const other=frame(1);
  assert.ok(other.pendingParts&&!other.weaponPose);
  assert.equal(other.riderAppearance.key,look.key);
  const changed=frame(0,{...actor,gear:{weapon:'w3'}});
  assert.ok(changed.pendingParts&&!changed.weaponPose);
  assert.notEqual(changed.riderAppearance.key,good.riderAppearance.key);
  identityAvailable=false;
  assert.equal(frame(2),null,'required identity is never substituted');
  await motion.wait();
  assert.equal(opens,1,'ordinary redraws must not relaunch a closed worker');
  identityAvailable=true;
  motion.prime(look,actor,true);
  assert.equal(opens,2);
  assert.ok(frame(2).weaponPose.stowed);
});

test('a rack has only one reply even if optional brush warmup fails or receives a late interrupt',async()=>{
  const source=runtime('rendering/field_painter');
  const handler=source.slice(source.lastIndexOf('let pending=Promise.resolve();'),source.lastIndexOf('}'));
  for(const failure of ['late','read']){
    const replies=[],self={};
    const context={self,local:false,started:false,running:0,interrupted:false,pause:Symbol(),
      performance,banks:new Map(),Gait:{stats(){}},Tailor:{size(){}},
      getPanel:async()=>({kind:'rack'}),raster:async()=>({frames:[]}),
      postMessage:data=>replies.push(data),
      async warmBrushes(){
        if(failure==='read')throw Error('Readback failed');
        self.onmessage({data:{interrupt:1}});
        if(context.interrupted)throw context.pause;
        context.started=true;
      }};
    const dispatch=vm.runInNewContext(handler+'\nid=>{self.onmessage({data:{id}});return pending}',context);
    await dispatch(1);
    await dispatch(2);
    assert.deepEqual(replies.map(r=>[r.id,!!r.result]),[[1,true],[2,true]],failure);
  }
});

// Exercise the production request queue without launching a browser. The
// synthetic painter accepts a command and emits one transfer at a time.
async function queues(){
  const calls=[];
  let painter;
  const FieldStrips=vm.runInNewContext(runtime('rendering/field_strips')+'\nFieldStrips',{
    Object,URL,performance,setTimeout,clearTimeout,queueMicrotask,structuredClone,
    ImageData:class {},
    document:{baseURI:'https://example.invalid/',createElement:()=>({
      getContext:()=>({putImageData(){},drawImage(){}})
    })},
    createFieldPainter(port){
      painter=port;
      port.onmessage=({data})=>calls.push(data);
    }
  });
  const kit=FieldStrips.open(65536,true);
  const spec={d:3,mode:'run',drawn:true,look:{item:'w1',off:'shield-wooden'}};
  const urgent={...spec,mode:'attack'};
  const send=msg=>painter.postMessage(msg);
  const cell=(id,index,n,size)=>send({id,cell:{size,index,clock:{times:Array(n).fill(0)},
    frames:[{x:index,y:0,w:2,h:2,data:new ArrayBuffer(16)}]}});
  const done=(id,n,size)=>send({id,result:{size,clock:{times:Array(n).fill(0)},frames:[]}});
  await Promise.resolve();
  return {kit,calls,spec,urgent,send,cell,done};
}

test('painter observations survive rest and retain only the largest single reply estimate',async()=>{
  const {kit,spec,urgent,send}=await queues();
  assert.equal(kit.stats().lastJobAgeMs,null);
  assert.equal(kit.stats().workerPeakBytes,0);
  let id=0;
  for(const [request,type,baseBytes] of [[spec,'gait',3000],[urgent,'paint',6000],[{...spec,drawn:false},'rack',10]]){
    const task=kit.prepare(request);
    await Promise.resolve();
    assert.equal(kit.stats().lastJobType,type);
    assert.ok(Number.isInteger(kit.stats().lastJobAgeMs)&&kit.stats().lastJobAgeMs>=0);
    send({id:++id,result:{size:16,frames:[],clock:{times:[0]},images:{
      baseBytes,gait:{resident:200,cap:10000},fits:{bytes:500,limit:4000}
    }}});
    await task;
  }
  assert.equal(kit.idle(),true);
  assert.equal(kit.stats().awake,false);
  assert.equal(kit.stats().workerPeakBytes,6700);
  assert.equal(kit.stats().lastJobType,'rack');
  kit.close();
});

test('an attack interrupts a stride and resumes at the original phase with no duplicate charge',async()=>{
  const {kit,calls,spec,urgent,send,cell,done}=await queues();
  const later=kit.prepare(spec,1,2);
  await Promise.resolve();
  assert.equal(calls[0].first,2);
  cell(1,2,3,10000);
  assert.equal(kit.partial(spec).frames[2].x,2);
  assert.equal(kit.stats().partialBytes,10000);
  const first=kit.prepare(urgent,6);
  assert.equal(calls.at(-1).interrupt,1);
  send({id:1,paused:true});
  assert.equal(calls.at(-1).id,2);
  cell(2,0,1,30000);done(2,1,30000);
  assert.equal((await first).size,30000);
  assert.equal(calls.at(-1).first,2);
  assert.equal(calls.at(-1).from,1);
  cell(1,0,3,20000);cell(1,1,3,30000);done(1,3,30000);
  assert.deepEqual(Array.from((await later).frames,f=>f.x),[0,1,2]);
  assert.equal(kit.stats().bytes,60000);
  assert.equal(kit.stats().partialBytes,0);
  assert.equal(kit.stats().high,60000);
  assert.equal(kit.get({...spec,look:{off:'shield-wooden',item:'w1'}}),kit.get(spec));
  assert.equal(kit.get({...spec,drawn:false}),undefined);
  kit.close();
});

test('a paused prefix can be discarded under pressure and replayed without changing the first key',async()=>{
  const {kit,calls,spec,urgent,send,cell,done}=await queues();
  const later=kit.prepare(spec,1,1);
  await Promise.resolve();
  cell(1,1,2,30000);
  const first=kit.prepare(urgent,6);
  send({id:1,paused:true});
  cell(2,0,1,40000);done(2,1,40000);await first;
  assert.equal(calls.at(-1).first,1);
  assert.equal(calls.at(-1).from,0);
  assert.equal(kit.stats().partialBytes,0);
  cell(1,1,2,30000);cell(1,0,2,60000);done(1,2,60000);
  await later;
  assert.equal(kit.stats().evictions,1);
  assert.equal(kit.stats().bytes,60000);
  assert.equal(kit.stats().high,60000);
  kit.close();
});

test('reject impossible lookups, repeated cell transfers and truncated clocks',async()=>{
  for(const variant of ['repeated','short','size']){
    const {kit,spec,cell,done}=await queues();
    assert.throws(()=>kit.get({...spec,d:-1}),/Invalid request/);
    assert.throws(()=>kit.get({...spec,look:{item:[]}}),/Bad selection/);
    const job=kit.prepare(spec);
    await Promise.resolve();
    cell(1,0,2,10000);
    if(variant==='repeated')cell(1,0,2,20000);
    if(variant==='short')done(1,2,10000);
    if(variant==='size')cell(1,1,2,100000);
    await assert.rejects(job,/Invalid cell|Incomplete motion|Oversize strip|Invalid strip size/);
    if(variant!=='short'){
      assert.ok(kit.closed);
      assert.throws(()=>kit.get(spec),/Closed/);
    }
    assert.equal(kit.stats().bytes,0);
    assert.equal(kit.stats().partialBytes,0);
    kit.close();
  }
});

test('distant pursuers count through fog without joining the local draw list',()=>{
  const src=runtime('scene_b');
  const select=vm.runInNewContext(src.slice(src.indexOf('  function fieldActors('),src.indexOf('  function minimapBounds('))+';fieldActors');
  const foes=[{fx:100,fy:100,chase:9,npcHunter:true},{fx:90,fy:110,combat:{phase:'chase'}}];
  const intent=require('../../src/rendering/field_intent');
  const scan=()=>select(foes,[0,0,20,20],null,e=>!e.npcHunter&&intent.pursuing(e));
  assert.equal(scan().pursuit,foes[1]);
  assert.equal(scan().local.length,0);
  foes[1].combat.phase='return';foes[1].chase=1;
  assert.equal(scan().pursuit,null);
});

test('hull depth splits keep every original byte without allocating a view per pixel',()=>{
  const src=runtime('scene_personal_boats');
  const mk=(width,height)=>{
    const canvas={width,height};
    canvas.getContext=()=>({createImageData:()=>({data:new Uint8ClampedArray(width*height*4)}),
      putImageData:frame=>canvas.bytes=frame.data});
    return canvas;
  };
  const split=vm.runInNewContext(src.slice(src.indexOf('  function splitHullPaint'),src.indexOf('  const paintedSkiffs'))+
    '\nsplitHullPaint',{mk});
  const source=new Uint8ClampedArray(new ArrayBuffer(29),3,24),mask=new Uint8ClampedArray(24);
  let views=0;
  source.subarray=function(...args){views++;return Uint8ClampedArray.prototype.subarray.apply(this,args);};
  const alphas=[0,1,127,128,254,255];
  for(let i=0;i<6;i++){
    source.set([32+i,83,202,alphas[5-i]],4*i);
    mask[4*i+3]=alphas[i];
  }
  const read=data=>({getImageData:()=>({data})});
  const {back,front}=split(mk(3,2),read(source),read(mask));
  for(let i=0;i<24;i++){
    assert.equal(back.bytes[i],i<12?source[i]:0);
    assert.equal(front.bytes[i],i<12?0:source[i]);
  }
  assert.equal(views,0);
});

test('one hull placement serves a fishing survey and a direct cast always checks the current pose',()=>{
  const boats=runtime('scene_personal_boats'),field=runtime('scene_b');
  const P={x:9,y:8,fx:9.1,fy:8.4,boatId:3},world={w:32};
  const offsets=[];
  for(let x=-5;x<=5;x++)for(let y=-5;y<=5;y++)if((x||y)&&x*x+y*y<=25)offsets.push([x,y]);
  const boat={id:3,hull:'coastal-skiff',heading:0};
  let fits=0;
  const state={P,world,map:world,GHOST:null,interactionAvailable:()=>true,isSwimming:()=>false,
    ownedHull:()=>boat,PersonalBoats:require('../../src/personal_boats'),fishingShoreOffsets:offsets,
    sceneFishingOrigin:()=>P,sceneFishableWater:()=>({bodyId:1}),host:{
      fishingEnabled:()=>true,fishingPatches:items=>items.map(t=>({...t,patchExpires:Infinity,patchCell:[0,0]}))},
    skiffPlacement:(boat,x,y)=>{
      fits++;
      const angle=boat.heading*Math.PI/4;
      return {cx:x+.5,cy:y+.5,dx:Math.cos(angle),dy:Math.sin(angle)};
    }};
  const api=vm.runInNewContext([
    boats.slice(boats.indexOf('  function skiffLineExit'),boats.indexOf('  function boatLayers')),
    'let fishingTargetsCache;',
    field.slice(field.indexOf('  function fishingGeometry'),field.indexOf('  function distantFishingTargets')),
    '({localFishingTargets,fishingGeometry})'
  ].join('\n'),state);
  for(let i=0;i<8;i++){
    boat.heading=i;
    const expected=offsets.filter(([dx,dy])=>api.fishingGeometry(P.x+dx,P.y+dy,P)).length;
    fits=0;
    const rows=api.localFishingTargets(i*200);
    assert.equal(rows.length,expected);
    assert.equal(fits,1);
    api.localFishingTargets(i*200+1);
    assert.equal(fits,2);
    P.fx+=.03;
    api.fishingGeometry(P.x+1,P.y,P);
    assert.equal(fits,3);
  }
});

test('idle fishing visuals avoid a pursuit scan but keep hooks, reels and results',()=>{
  const noop=()=>{},node=()=>({setAttribute:noop,append:noop,addEventListener:noop});
  const document={createElement:node,addEventListener:noop};
  let now=100,available=true,checks=0,cast=null,ended=null;
  const view=vm.runInNewContext(runtime('interface/fishing_view')+'\nFishingView',{
    document,window:node(),matchMedia:()=>({matches:false}),requestAnimationFrame:()=>1,
    performance:{now:()=>now},Date:{now:()=>now}
  });
  const fishing=view.create({state:()=>cast,available:()=>{checks++;return available;},
    landing:()=>ended,sqlScene:()=>true,REEL:10,RESULT:20});
  assert.equal(fishing.visual(),null);
  assert.equal(checks,0);
  cast={id:'cast1',phase:'waiting',startedAt:90};
  assert.equal(fishing.visual().time,10);
  available=false;
  assert.equal(fishing.visual(),null);
  cast={id:'cast1',phase:'sql',hookedAt:92};
  assert.equal(fishing.visual().phase,'hooked');
  cast=null;ended={endedAt:99,status:'landed'};
  assert.equal(fishing.visual(),null);
  available=true;
  assert.equal(fishing.visual().phase,'reel');
  fishing.finish(ended);
  now+=11;
  assert.equal(fishing.visual().phase,'done');
  now+=10;
  assert.equal(fishing.visual(),null);
});

test('both fishing palms stay on the same rigid handle through cast and pull',()=>{
  const view=vm.runInNewContext(runtime('interface/fishing_view')+'\nFishingView');
  const grip=[10,12],support=[12,16],shaft=[-.52,-.91];
  const image={naturalWidth:554,naturalHeight:45};
  const rod={image,grip:[87,19],tip:[539,12],support};
  for(const phase of ['rodReady','waiting','bite','hooked','reel']){
    let angle,origin;
    const parts=[];
    const g=new Proxy({
      translate(x,y){origin=[x,y]},
      rotate(t){angle=t},
      drawImage(im,x,y,width){
        if(im===image)parts.push({angle,origin,x,width});
      }
    },{get:(obj,key)=>obj[key]||(()=>{})});
    view.draw(g,{phase,facing:0,time:864,progress:.3,duration:1500,candidate:{rig:'float'}},
      grip,[10,33],null,rod,shaft);
    assert.equal(parts.length,24);
    const handle=parts.find(p=>p.x<=87&&p.x+p.width>87);
    const dx=Math.cos(handle.angle),dy=Math.sin(handle.angle);
    for(const [x,y] of [grip,support]){
      const x0=x-parts[0].origin[0],y0=y-parts[0].origin[1];
      assert(Math.abs(x0*dy-y0*dx)<1e-7,'handle left palm during '+phase);
      assert(x0*dx+y0*dy>0,'butt did not reach palm during '+phase);
    }
    for(let i=1;i<parts.length;i++)
      assert(Math.cos(parts[i].angle-parts[i-1].angle)>.95,'abrupt bend during '+phase);
  }
});

test('the two-hand fishing line stays in until the painted release, preserving the old landing',()=>{
  const {payout}=vm.runInNewContext(runtime('interface/fishing_view')+'\nFishingView');
  for(const body of ['m','w']){
    const {clock}=require('../../art/characters/field/base/'+body+'-fish.json');
    const release=clock.times[clock.release]*1150/clock.duration;
    const waiting=time=>({phase:'waiting',time});
    assert.equal(payout(waiting(release),true),0);
    assert(payout(waiting(release+1),true)>0);
    assert.equal(payout(waiting(1070),true),1);
    assert(payout(waiting(650))>0);
    assert.equal(payout({...waiting(1069),reduced:true},true),0);
    assert.equal(payout({...waiting(1070),reduced:true},true),1);
    assert.equal(payout({phase:'bite'},true),1);
  }
});

test('Tamsin follows the main character across the ship, walk and later visits without changing identity',()=>{
  const api=require('../../src/character_identity');
  const slots=[{app:{body:0}},{app:{body:1}}];
  assert.equal(api.tamsinArt({main:1,cur:0,slots}),'tamsin-mariner');
  assert.equal(api.tamsinArt({main:0,cur:1,slots}),'tamsin');
  assert.equal(api.tamsinArt({main:0,slots:[{look:5}]}),'tamsin-mariner');
  assert.equal(api.tamsinArt({main:-1,slots}),'tamsin');
  for(const kind of ['guide','folk','reidtamsin']){
    for(const main of [0,1,0]){
      const tamsinArt=api.tamsinArt({main,slots});
      const cast=api.resolve({combo:6,wpn:-1},{kind,name:'Tamsin',tamsinArt});
      assert.equal(cast.id,'person/tamsin');
      assert.equal(cast.sex,main?'m':'w');
      assert.equal(cast.suit,'work');
      assert.equal(cast.named,tamsinArt);
      const key='roster/images/turn-'+tamsinArt+'.webp';
      assert.ok(api.paths(cast).includes(key));
      assert.ok(legacy.files[legacy.paths[key]]);
    }
  }
});
