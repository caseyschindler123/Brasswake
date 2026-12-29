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
  assert.equal(names.length-replaced.length,980);
  for(const [alias,file] of Object.entries(legacy.paths)){
    assert.equal(routes[alias],characterAsset(prefix+file)?file:undefined,alias);
  }
  assert.equal(Object.keys(routes).length,1170);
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
