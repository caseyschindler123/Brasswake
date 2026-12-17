const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const cast = vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/fishing_cast.js'),'utf8') + '\nFishingCast;');
const view = vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/fishing_view.js'),'utf8') + '\nFishingView;');
const start = Date.UTC(2026,11,8,12);
const ordinaryActive = 54_000, ordinaryCycle = 72_000;
const field = { bodyId:'lake', region:3, salinity:'fresh', depth:'mid', habitat:'lake-weed' };
const profile = (x,y) => x >= 8 && x < 16 && y >= 8 && y < 16 ? field : null;
const tiles = Array.from({length:64},(_,i)=>({...field,x:8+i%8,y:8+(i/8|0)}));

test('one small float is visible in flight and on the water, then disappears on the bite', ()=>{
  function draw(visual) {
    const fills=[], strokes=[];
    let ellipse;
    const g={
      save(){},restore(){},moveTo(){},quadraticCurveTo(){},
      beginPath(){ellipse=null;},
      ellipse(x,y,rx,ry){ellipse={x,y,rx,ry};},
      fill(){fills.push(ellipse);},
      stroke(){strokes.push(ellipse);}
    };
    view.draw(g,{candidate:{rig:'float'},...visual},[10,10],[35,22],null,null,[1,0]);
    return {fills,strokes};
  }
  assert.equal(draw({phase:'waiting',time:550}).fills.length,0,'tackle remains at the shaft through backswing');
  const flight=draw({phase:'waiting',time:600});
  const splash=draw({phase:'waiting',time:1090});
  const floating=draw({phase:'waiting',time:1900});
  for(const moment of [flight,splash,floating]){
    assert.equal(moment.fills.length,2,'The red band and base form one float with no filled spray.');
    const [float,band]=moment.fills;
    assert.equal(float.x,band.x);
    assert.ok(Math.abs(float.y-band.y)<float.ry);
    assert.ok(float.rx<1 && float.ry<1.3);
  }
  assert.equal(flight.strokes.length,0);
  assert.ok(splash.strokes.some(Boolean),'Splash uses a surface ripple.');
  assert.equal(floating.strokes.length,0,'Splash fades while the float remains.');
  const early=draw({phase:'bite',time:45,progress:.05});
  const submerged=draw({phase:'bite',time:750,progress:.25});
  assert.equal(early.fills.length,2);
  assert.equal(submerged.fills.length,0);
  assert.ok(early.fills[0].y>22,'the visible float dips before it disappears');
  assert.equal(early.strokes.length,0,'no extra water stroke when the float starts to dip');
  assert.equal(submerged.strokes.length,0,'no extra water stroke after the float submerges');
});

function fixture(kind='bite', draw=.32) {
  const actor={uid:'first'}, world={};
  let now=start, targets=[];
  while (!(targets=cast.patches(actor,0,tiles,profile,now,world)).length && now<start+ordinaryCycle) now+=1000;
  assert.ok(targets.length);
  const tile=targets[0];
  const data={ target:{x:tile.x,y:tile.y}, patch:{id:tile.patchId,cell:tile.patchCell,expires:tile.patchExpires},
    context:{bodyId:'lake',access:'shore',waterTile:[tile.x,tile.y]}, candidate:{kind,rig:'float',id:'fish-tench'},
    skill:40,difficulty:0,draw };
  return {actor,world,now,targets,tile,data};
}

test('new casts peak at 750 ms and expire at 1,500 ms',()=>{
  assert.equal(cast.WAIT,5000);
  assert.equal(cast.SWEEP,1500);
  assert.equal(cast.hookChance(40,0,750),.86);
  assert.equal(cast.hookChance(40,15,750),.71);
  assert.ok(Math.abs(cast.hookChance(40,0,375)-.33949)<.001);
  assert.equal(cast.hookChance(40,0,375),cast.hookChance(40,0,1125));
  assert.ok(cast.hookChance(40,0,0)>.02);
  assert.ok(cast.hookChance(40,0,1499)>.02);
  assert.equal(cast.hookChance(40,0,1500),0);
  assert.equal(cast.hookChance(40,0,-1),0);
});

test('new and restored casts use their own deadline and probability curve',()=>{
  for(const [recorded, window] of [[1500,1500],[1000,1000],[undefined,3000]]){
    for(const beforeExpiry of [true,false]){
      const {actor,world,now,data}=fixture('bite',0);
      const first=cast.reserve(actor,0,data,now,world);
      first.hookWindow=recorded;
      const restored=JSON.parse(JSON.stringify(actor));
      const at=now+cast.WAIT;
      const bite=cast.activate(restored,0,first.id,at);
      assert.equal(bite.deadline,at+window);
      const elapsed=window-Number(beforeExpiry);
      assert.equal(cast.resolve(restored,0,first.id,{elapsed,now:at+elapsed}).status,
        beforeExpiry?'hooked':'escaped');
    }
  }
});

test('a reserved local footprint belongs to the shared world across actors, adjacent cells and reload',()=>{
  const {actor,world,now,data,tile,targets}=fixture();
  const first=cast.reserve(actor,0,data,now,world);
  assert.ok(first);
  assert.equal(cast.reserve(actor,0,data,now,world),null);
  const reloaded=JSON.parse(JSON.stringify(world)), second={uid:'second'};
  const next=cast.patches(second,0,tiles,profile,now,reloaded);
  assert.ok(next.length<targets.length);
  assert.ok(!next.some(candidate=>String(candidate.patchCell)===String(tile.patchCell)));
  assert.equal(cast.reserve(second,0,data,now,reloaded),null);
  assert.equal(cast.get(second,0),null);
  assert.equal(cast.get(actor,1),null);
  const expired=cast.patches(second,0,tiles,profile,now+2*ordinaryCycle,reloaded);
  const later=cast.patches(second,0,tiles,profile,now+2*ordinaryCycle+12_000,reloaded);
  assert.ok(expired.length||later.length);
  assert.ok([...expired,...later].every(t=>t.patchId!==tile.patchId));
});

test('the waiting bite survives a reload and activates once for its owner',()=>{
  const {actor,world,now,data}=fixture();
  const first=cast.reserve(actor,0,data,now,world);
  assert.equal(cast.activate(actor,0,first.id,now+4999),null);
  assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5000}),null);
  const restored=JSON.parse(JSON.stringify(actor));
  assert.equal(cast.activate(restored,1,first.id,now+5000),null);
  const bite=cast.activate(restored,0,first.id,now+100_000);
  assert.equal(bite.deadline,now+101_500);
  assert.equal(cast.activate(restored,0,first.id,now+100_001),null);
  const hooked=cast.resolve(restored,0,first.id,{elapsed:500,now:now+100_500});
  assert.equal(hooked.status,'hooked');
  assert.equal(hooked.context.bodyId,'lake');
  assert.equal(cast.resolve(restored,0,first.id,{elapsed:500,now:now+100_500}),null);
  const reopened=JSON.parse(JSON.stringify(restored));
  assert.equal(cast.get(reopened,0).phase,'sql');
  assert.equal(cast.land(reopened,1,first.id,{landed:true,now:now+120_000}),null);
  assert.equal(cast.land(reopened,0,first.id,{landed:true,now:now+120_000}).status,'landed');
  assert.equal(cast.land(reopened,0,first.id,{landed:true,now:now+120_001}),null);
  assert.equal(cast.get(reopened,0),null);
});

test('reload, stale input and unattended bites lose exactly one reserve',()=>{
  for(const answer of [{reload:true,elapsed:500},{elapsed:1500},{elapsed:750,clock:1500}]){
    const {actor,world,now,data,tile}=fixture('bite',0);
    const first=cast.reserve(actor,0,data,now,world);
    cast.activate(actor,0,first.id,now+5000);
    const restored=JSON.parse(JSON.stringify(actor));
    const ended=cast.resolve(restored,0,first.id,{...answer,now:now+5000+(answer.clock||0)});
    assert.equal(ended.status,'escaped');
    assert.equal(cast.resolve(restored,0,first.id,{elapsed:500,now:now+5001}),null);
    assert.ok(!cast.patches(restored,0,tiles,profile,now+5001,world).some(t=>String(t.patchCell)===String(tile.patchCell)));
  }
});

test('a landed receipt preserves the casting boat and exact milligrams across reload',()=>{
  const {actor,world,now,data}=fixture('bite',0);
  actor.boats={active:41};
  data.context={...data.context,access:'boat',boatId:41};
  const find={version:1,roll:.03125,seed:0};
  data.candidate={...data.candidate,id:'fish-sand-goby',massMg:710,find};
  const first=cast.reserve(actor,0,data,now,world);
  assert.ok(cast.activate(actor,0,first.id,now+5000));
  assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500}).status,'hooked');
  const restored=asPlain(actor);
  restored.boats.active=42;
  assert.equal(cast.land(restored,0,first.id,{landed:true,now:now+12_000}).status,'landed');

  const saved=asPlain(restored), receipt=cast.landedReceipt(saved,0,first.id);
  assert.deepEqual(asPlain(receipt.destination),{access:'boat',owner:actor.uid,world:0,boatId:41});
  assert.equal(receipt.massMg,710);
  assert.deepEqual(asPlain(receipt.find),find);
  assert.equal(Object.isFrozen(receipt.find),true);
  assert.equal(Object.isFrozen(receipt.destination),true);
  assert.equal(cast.land(saved,0,first.id,{landed:true,now:now+13_000}),null);
  assert.equal(cast.landedReceipt(saved,1,first.id),null);
  assert.equal(cast.landedReceipt({...saved,uid:'second'},0,first.id),null);

  saved.fishingCast.last.landing.destination.owner='second';
  assert.equal(cast.landedReceipt(saved,0,first.id).destination,undefined);
  saved.fishingCast.last.landing.find.seed=0x100000000;
  assert.equal(cast.landedReceipt(saved,0,first.id).find,undefined);
  delete saved.fishingCast.last.landing.destination;
  delete saved.fishingCast.last.landing.find;
  assert.equal(cast.landedReceipt(saved,0,first.id).massMg,710);
  assert.equal(cast.landedReceipt(saved,0,first.id).destination,undefined);
  assert.equal(cast.landedReceipt(saved,0,first.id).find,undefined);
});

test('the reel restores the original landing once with no new roll or debit',()=>{
  const {actor,world,now,data}=fixture('bite',0);
  data.context={...data.context,access:'boat',boatId:41,fid:'f1-2'};
  data.candidate={...data.candidate,massMg:710,landingDraw:.05};
  const first=cast.reserve(actor,0,data,now,world);
  cast.activate(actor,0,first.id,now+5000);
  cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500});
  const saved=asPlain(actor), settledAt=now+9000;
  const result=cast.land(saved,0,first.id,{landed:true,now:settledAt});
  assert.ok(cast.rememberLanding(saved,0,{...result,text:'A tench'}));
  assert.equal(cast.rememberLanding(saved,0,result),false);
  const reopened=asPlain(saved), expiry={...world.fishingWater};
  assert.equal(cast.REEL,1500);
  assert.equal(cast.recentLanding(reopened,0,settledAt-1),null);
  const reel=cast.recentLanding(reopened,0,settledAt+750);
  assert.equal(reel.id,first.id);
  assert.equal(reel.weightMg,710);
  assert.deepEqual(asPlain(reel.target),data.target);
  assert.equal(reel.context.boatId,41);
  assert.equal(reel.text,'A tench');
  assert.equal(cast.land(reopened,0,first.id,{landed:true,now:settledAt+1500}),null);
  assert.deepEqual({...world.fishingWater},expiry);
  assert.equal(cast.recentLanding(reopened,1,settledAt+750),null);
  assert.equal(cast.recentLanding({...reopened,uid:'other'},0,settledAt+750),null);
  assert.equal(cast.recentLanding(reopened,0,settledAt+1500).id,first.id);
  assert.equal(cast.recentLanding(reopened,0,settledAt+3900),null);
  assert.equal(cast.landedReceipt(reopened,0,first.id).massMg,710);
});

test('the loaded line points toward the fish and the reel draws its end back',()=>{
  function draw(phase,time) {
    let start,end;
    const rod={image:{naturalWidth:52,naturalHeight:8},grip:[5,4],tip:[48,4]};
    const g={beginPath(){},stroke(){},ellipse(){},fill(){},quadraticCurveTo(){},moveTo(){},
      save(){},restore(){},translate(){},rotate(){},drawImage(){},
      bezierCurveTo(a,b,c,d,x,y){start=[a,b];end=[x,y];}};
    const visual={phase,time,duration:1500,progress:1,answered:true,candidate:{rig:'float'}};
    const shaft=[0,-1];
    view.draw(g,visual,[16,24],[86,35],null,rod,shaft,null,false,[12,30]);
    return {start,end};
  }
  const slack=draw('waiting',1600), loaded=draw('hooked',500);
  assert.ok(loaded.start[0]>slack.start[0]+4,'rod tip moves toward the fish');
  assert.equal(loaded.end[0],86);
  const first=draw('reel',100),middle=draw('reel',750),final=draw('reel',1350);
  assert.ok(first.end[0]>middle.end[0]&&middle.end[0]>final.end[0]&&final.end[0]>12);
  assert.notEqual(view.pilotPose({phase:'reel',time:0,duration:1500}),
    view.pilotPose({phase:'reel',time:220,duration:1500}),'support hand alternates');
});

test('a held-version pending cast keeps its draft, fixture, draw and one settlement',async()=>{
  const SQL=await require('sql.js')(), World=require('../src/world');
  const Engine=require('../src/engine');
  Engine.init(SQL,World);
  const {actor,world,now,data}=fixture('bite',0);
  const first=cast.reserve(actor,0,data,now,world);
  assert.ok(cast.activate(actor,0,first.id,now+5000));
  assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500}).status,'hooked');
  const pending=cast.get(actor,0);
  // Authored shape and reference from the held Learning catalog.
  pending.task={id:'practice.2.like-prefix', r:2, kind:'read', family:'like',
    variant:'like-prefix', specialist:'2.2', ret:'name',
    ask:'Show just the names of customers whose names start with The followed by a space.',
    sql:"SELECT name FROM customers WHERE name LIKE 'The %'"};
  pending.draft="SELECT name FROM customers WHERE SUBSTR(name,1,4)='The '";
  const restored=asPlain(actor), saved=cast.get(restored,0), task=cast.landingTask(saved);
  assert.equal(saved.draft,pending.draft);
  assert.equal(saved.candidate.landingDraw,pending.candidate.landingDraw);
  assert.equal(saved.task.heldFishing,undefined);
  assert.doesNotMatch(task.ask,/customers|names/);
  assert.equal(Engine.runRead(task.sql).rows.length,0);
  const graded=Engine.grade(task,saved.draft);
  assert.equal(graded.grade,'correct');
  assert.ok(graded.want.rows.length>1);
  assert.equal(cast.land(restored,0,first.id,{landed:true,now:now+12000,quality:graded.quality}).status,'landed');
  assert.equal(cast.land(restored,0,first.id,{landed:true,now:now+13000}),null);
  assert.equal(cast.landingTask(cast.get(restored,0)),null);
  const native={practiceSetup:'CREATE TABLE form(id)',sql:'SELECT id FROM form',id:'practice.2.like-prefix'};
  assert.equal(cast.landingTask({phase:'sql',task:native}),native);
});

test('a shore receipt carries no boat ID and unusable boat IDs never imply shore',()=>{
  for(const [access,boatId] of [['shore',42],['boat',0],['boat','41'],['boat',undefined]]){
    const {actor,world,now,data}=fixture('bite',0);
    data.context={...data.context,access,boatId};
    const first=cast.reserve(actor,0,data,now,world);
    assert.ok(cast.activate(actor,0,first.id,now+5000));
    assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500}).status,'hooked');
    assert.equal(cast.land(actor,0,first.id,{landed:true,now:now+12_000}).status,'landed');
    const {destination}=cast.landedReceipt(actor,0,first.id);
    if(access==='shore') assert.deepEqual(asPlain(destination),{access:'shore',owner:actor.uid,world:0});
    else assert.equal(destination,undefined);
    assert.equal(cast.deferLanding(actor,0,first.id),null);
  }
});

test('a pending hold decision blocks a new cast and accepts one terminal choice after reload',()=>{
  for(const choice of ['kept','released']){
    const {actor,world,now,data,targets}=fixture('bite',0);
    const spare=targets.find(tile=>String(tile.patchCell)!==String(data.patch.cell));
    assert.ok(spare);
    const next={...data,target:{x:spare.x,y:spare.y},
      patch:{id:spare.patchId,cell:spare.patchCell,expires:spare.patchExpires}};
    data.context={...data.context,access:'boat',boatId:41};
    data.candidate.massMg=710;
    const first=cast.reserve(actor,0,data,now,world);
    assert.equal(cast.deferLanding(actor,0,first.id),null);
    assert.ok(cast.activate(actor,0,first.id,now+5000));
    assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500}).status,'hooked');
    assert.equal(cast.land(actor,0,first.id,{landed:true,now:now+12_000}).status,'landed');
    assert.equal(cast.deferLanding(actor,0,first.id).massMg,710);
    assert.equal(cast.deferLanding(actor,0,first.id),null);

    const restored=asPlain(actor), restoredWorld=asPlain(world);
    const receipt=cast.pendingLanding(restored,0);
    assert.equal(receipt.castId,first.id);
    assert.equal(receipt.destination.boatId,41);
    assert.equal(cast.pendingLanding(restored,1),null);
    assert.equal(cast.pendingLanding({...restored,uid:'second'},0),null);
    assert.equal(cast.resolvePendingLanding(restored,0,undefined,choice),null);
    assert.equal(cast.resolvePendingLanding(restored,1,first.id,choice),null);
    assert.equal(cast.resolvePendingLanding(restored,0,first.id,'sell'),null);
    assert.equal(cast.reserve(restored,0,next,now+12_001,restoredWorld),null);
    assert.deepEqual(restoredWorld,asPlain(world));

    assert.equal(cast.resolvePendingLanding(restored,0,first.id,choice).massMg,710);
    const saved=asPlain(restored);
    assert.equal(cast.pendingLanding(saved,0),null);
    assert.equal(cast.resolvePendingLanding(saved,0,first.id,choice),null);
    assert.equal(cast.deferLanding(saved,0,first.id),null);
    const coin={id:'fish-find:'+first.id,kind:'coins',count:2,name:'Gold coins',ref:{store:'coinage',key:'gold'}};
    if(choice==='kept'){
      const extra=asPlain(saved);
      assert.equal(cast.deferLanding(extra,0,first.id,'extra'),null);
      assert.equal(cast.deferLanding(extra,0,first.id,'extra',{...coin,id:'another-cast'}),null);
      assert.equal(cast.deferLanding(extra,0,first.id,'extra',coin).stage,'extra');
      assert.equal(cast.pendingLanding(extra,0).stage,'extra');
      cast.pendingLanding(extra,0).extra.ref.key='edited';
      const reopened=asPlain(extra);
      assert.deepEqual(asPlain(cast.pendingLanding(reopened,0).extra),coin);
      assert.equal(cast.resolvePendingLanding(extra,0,first.id,'released'),null);
      assert.equal(cast.reserve(extra,0,next,now+12_002,restoredWorld),null);
      assert.equal(cast.resolvePendingLanding(extra,0,first.id,'released','extra').stage,'extra');
      assert.equal(cast.resolvePendingLanding(extra,0,first.id,'released','extra'),null);
      assert.equal(extra.fishingCast.last.cargoExtra,undefined);
      assert.deepEqual(asPlain(extra.fishingCast.last.cargoDisposition),{catch:'kept',extra:'released'});
    } else {
      assert.equal(cast.deferLanding(saved,0,first.id,'extra',coin),null);
    }
    assert.ok(cast.reserve(saved,0,next,now+12_002,restoredWorld));
  }
});

test('quiet casts, break-offs and surveys settle at five seconds without opening Set Hook',()=>{
  for(const [kind,status] of [['quiet','quiet'],['break','break'],['survey','hooked']]){
    const {actor,world,now,data}=fixture(kind);
    data.candidate.find={version:1,roll:0,seed:1234};
    const first=cast.reserve(actor,0,data,now,world);
    assert.equal(cast.activate(actor,0,first.id,now+5000),null);
    assert.equal(cast.resolve(actor,0,first.id,{now:now+4999}),null);
    assert.equal(cast.resolve(actor,0,first.id,{now:now+5000}).status,status);
    assert.equal(cast.resolve(actor,0,first.id,{now:now+6000}),null);
    if(kind==='survey'){
      assert.equal(cast.get(actor,0).phase,'sql');
      assert.equal(cast.land(actor,0,first.id,{landed:false,now:now+30_000}).status,'escaped');
    } else {
      assert.equal(cast.landedReceipt(actor,0,first.id),null);
    }
  }
});

test('a lost manual bite and a landed survey cannot produce a find draw',()=>{
  for(const kind of ['bite','survey']){
    const {actor,world,now,data}=fixture(kind,0);
    data.candidate.find={version:1,roll:0,seed:0xffffffff};
    const first=cast.reserve(actor,0,data,now,world);
    if(kind==='bite') assert.ok(cast.activate(actor,0,first.id,now+5000));
    assert.equal(cast.resolve(actor,0,first.id,{elapsed:500,now:now+5500}).status,'hooked');
    const landed=kind==='survey';
    assert.equal(cast.land(actor,0,first.id,{landed,now:now+12_000}).status,landed?'landed':'escaped');
    const receipt=cast.landedReceipt(actor,0,first.id);
    if(landed) assert.equal(receipt.find,undefined);
    else assert.equal(receipt,null);
  }
});

test('a device without Web Locks reserves nothing through the shared transaction API',async()=>{
  let writes=0;
  assert.equal(cast.canLock(),false);
  assert.equal(await cast.exclusive(()=>writes++),null);
  assert.equal(writes,0);
});
const asPlain = value => JSON.parse(JSON.stringify(value));
const patchDirections = [[1,0],[0,1],[-1,0],[0,-1]];
function assertConnected(points, spacing=1) {
  assert.ok(points.length);
  const byPoint = new Set(points.map(String)), queue = [points[0]];
  byPoint.delete(String(points[0]));
  for (let i=0;i<queue.length;i++) {
    const [x,y] = queue[i];
    for (const [dx,dy] of patchDirections) {
      const next = [x+dx*spacing,y+dy*spacing];
      if (byPoint.delete(String(next))) queue.push(next);
    }
  }
  assert.equal(byPoint.size,0,'every published cell has a cardinal path inside the footprint');
}

test('a normal patch grows roughly three portions along real cardinal water, respecting barriers and wet reach',()=>{
  const normal=field;
  const water=new Set(['8,9','9,9','10,9','11,9','12,9','12,10','12,11','13,11','14,11','14,12','14,13']);
  const isolated=new Set(['10,11','8,15','9,14']);
  const blocked=new Set(['11,10','12,12']);
  const profileAt=(x,y)=>water.has(String([x,y]))||isolated.has(String([x,y]))?normal:
    blocked.has(String([x,y]))?{...normal,patchReachable:false}:null;
  const candidates=[...water,...isolated,...blocked].map(key=>{
    const [x,y]=key.split(',').map(Number);
    return {...profileAt(x,y),x,y};
  });
  const actor={uid:'topology'};
  let checked=0;
  for(let n=0;n<16;n++){
    const open=cast.patches(actor,0,candidates,profileAt,start+n*ordinaryCycle+12_000,{});
    if(!open.length)continue;
    checked++;
    const first=open[0];
    assert.equal(first.patchCapacity,3);
    assert.equal(first.patchFootprint.length,3);
    assertConnected(first.patchTiles);
    assertConnected(first.patchFootprint,2);
    assert.ok(first.patchTiles.every(tile=>water.has(String(tile))));
    assert.deepEqual(asPlain(open.map(({x,y})=>[x,y]).sort()),asPlain([...first.patchTiles].sort()));
    const reverse=cast.patches(actor,0,[...candidates].reverse(),profileAt,start+n*ordinaryCycle+12_000,{});
    assert.equal(JSON.stringify(reverse[0].patchFootprint),JSON.stringify(first.patchFootprint));
    assert.equal(JSON.stringify(reverse[0].patchTiles),JSON.stringify(first.patchTiles));
  }
  assert.ok(checked>0);
});

test('each mixed 2×2 anchor has one stable publisher per generation across neighbor queries',()=>{
  const profiles=[{...field,habitat:'lake-cove'},{...field,habitat:'lake-weed'}];
  const profileAt=(x,y)=>x>=8&&x<10&&y>=8&&y<10?profiles[x-8]:null;
  const candidates=[{...profiles[0],x:8,y:8},{...profiles[1],x:9,y:8}];
  const published=new Set(), actor={uid:'same-water'};
  for(let t=start;t<start+4*ordinaryCycle;t+=1000){
    const combined=cast.patches(actor,0,candidates.concat(candidates),profileAt,t,{});
    assert.ok(combined.length<=1);
    if(!combined.length)continue;
    const first=combined[0];
    published.add(first.habitat);
    const other=cast.patches({uid:'second'},0,candidates.filter(c=>c.x!==first.x),profileAt,t,{});
    assert.equal(other.length,0);
    assert.deepEqual(asPlain(first.patchFootprint),[[8,8]]);
  }
  assert.deepEqual([...published].sort(),['lake-cove','lake-weed']);
});

test('three 13.5-second landing cycles fit one ordinary generation',()=>{
  const {actor,world,targets,data}=fixture('bite',0);
  const first=targets[0];
  const opened=first.patchExpires-ordinaryActive;
  const journeyStart=opened+10_000;
  const step=13_500, used=new Set();
  for(let i=0;i<3;i++){
    const now=journeyStart+i*step;
    const open=cast.patches(actor,0,tiles,profile,now,world);
    assert.ok(open.every(tile=>tile.patchId===first.patchId));
    assert.equal(open[0].patchCapacity,3);
    assert.equal(open[0].patchFootprint.length,3-i);
    const {x,y,patchId,patchCell,patchExpires}=open[0];
    const reservation={...data,target:{x,y},patch:{id:patchId,cell:patchCell,expires:patchExpires}};
    const pending=cast.reserve(actor,0,reservation,now,world);
    assert.ok(pending);
    assert.equal(cast.reserve({uid:'second'},0,reservation,now,world),null);
    assert.ok(cast.activate(actor,0,pending.id,now+5000));
    assert.equal(cast.resolve(actor,0,pending.id,{elapsed:500,now:now+5500}).status,'hooked');
    assert.equal(cast.land(actor,0,pending.id,{landed:true,now:now+step}).status,'landed');
    used.add(String(patchCell));
  }
  const end=journeyStart+3*step;
  assert.ok(end<first.patchExpires);
  assert.deepEqual(Object.keys(world.fishingWater).sort(),[...used].sort());
  const reloaded=JSON.parse(JSON.stringify(world));
  assert.deepEqual(asPlain(cast.patches(actor,0,tiles,profile,end,reloaded)),[]);
  assert.deepEqual(asPlain(cast.patches(actor,0,tiles,profile,opened+ordinaryCycle-1,reloaded)),[]);
  const next=cast.patches(actor,0,tiles,profile,opened+ordinaryCycle,reloaded);
  assert.ok(next.length && next.every(tile=>tile.patchId!==first.patchId));
});

test('a real 30-portion connected ocean patch has time for multiple casts and lasts through a late reservation',()=>{
  const ocean={bodyId:'sea',region:7,salinity:'salt',depth:'deep',habitat:'cold-shelf',openWater:true};
  const nativeProfile=(x,y)=>x>=32&&x<48&&y>=32&&y<48?ocean:null;
  const candidates=Array.from({length:256},(_,i)=>({...ocean,x:32+i%16,y:32+Math.floor(i/16)}));
  const actor={uid:'deep-ocean'}, other={uid:'second'}, world={};
  const cycle=504_000, cooldown=72_000, active=432_000;
  let found;
  for(let visit=0;visit<96&&!found;visit++){
    const now=start+visit*cycle+visit*24_000;
    found=cast.patches(actor,2,candidates,nativeProfile,now,world).find(water=>water.patchCapacity===30);
  }
  assert.ok(found,'a published generation has thirty distinct physical portions');
  assert.equal(found.patchFootprint.length,30);
  assertConnected(found.patchFootprint,2);
  assertConnected(found.patchTiles);
  const startAt=found.patchExpires-active;
  const target={x:found.x,y:found.y};
  const context={...found,access:'boat'};
  const data={target,context,patch:{id:found.patchId,cell:found.patchCell,expires:found.patchExpires},
    candidate:{kind:'bite',rig:'deep',id:'fish-glimmerfin'},skill:80,difficulty:7,draw:.1};
  const begun=cast.reserve(other,2,data,startAt,world);
  assert.ok(begun,'long expiry is valid from the first millisecond of its active window');
  const later=startAt+180_000;
  const remaining=cast.patches(actor,2,candidates,nativeProfile,later,world);
  assert.equal(remaining[0].patchCapacity,30);
  assert.equal(remaining[0].patchFootprint.length,29);
  const landedTile=remaining[0], late=found.patchExpires-1;
  const lateData={...data,target:{x:landedTile.x,y:landedTile.y},
    patch:{id:landedTile.patchId,cell:landedTile.patchCell,expires:landedTile.patchExpires}};
  const lateCast=cast.reserve(actor,2,lateData,late,world);
  assert.ok(lateCast,'a remaining spot may be reserved one millisecond before expiry');
  assert.equal(lateCast.context.patchFootprint,undefined);
  assert.equal(lateCast.context.patchTiles,undefined);
  assert.equal(cast.patches(actor,2,candidates,nativeProfile,found.patchExpires,world).length,0);
  const savedActor=JSON.parse(JSON.stringify(actor));
  assert.ok(cast.activate(savedActor,2,lateCast.id,late+5000));
  assert.equal(cast.resolve(savedActor,2,lateCast.id,{elapsed:500,now:late+5500}).status,'hooked');
  assert.equal(cast.land(savedActor,2,lateCast.id,{landed:true,now:late+13500}).status,'landed');
  assert.equal(cast.patches(other,2,candidates,nativeProfile,found.patchExpires+cooldown-1,world).length,0);
  const restored=JSON.parse(JSON.stringify(world));
  const reopened=cast.patches(other,2,candidates,nativeProfile,found.patchExpires+cooldown,restored);
  assert.ok(reopened.some(row=>row.patchId!==found.patchId));
  assert.equal(cast.reserve({uid:'fresh'},2,{...data,context:field},startAt,{}),null);
});


test('one footprint owns each mixed deep and shallow sea portion across both clocks',()=>{
  const deep={bodyId:'sea',region:7,salinity:'salt',depth:'deep',habitat:'cold-shelf',openWater:true};
  const shallow={...deep,depth:'shallow',habitat:'salt-cove'};
  const profileAt=(x,y)=>y>=32&&y<34?(x===32?deep:x===33?shallow:null):null;
  const candidates=[{...deep,x:32,y:32},{...shallow,x:33,y:32}];
  const published=new Set();
  for(let t=start;t<start+2*504_000;t+=6000){
    const active=cast.patches({uid:'mixed'},0,candidates,profileAt,t,{});
    assert.ok(active.length<=1);
    if(!active.length)continue;
    published.add(active[0].habitat);
    assert.deepEqual(asPlain(active[0].patchFootprint),[[32,32]]);
  }
  assert.deepEqual([...published].sort(),['cold-shelf','salt-cove']);
});

test('river daily allowances follow the fixed stretches, including the Tallyport continuation',()=>{
  const routes=[
    ['Kell',[[1408,1304,'f6-0'],[1580,1194,'f6-4'],[1770,1080,'f6-6']]],
    ['Haverly',[[1400,1500,'f3-0'],[1516,1578,'f3-4'],[1640,1710,'f3-6']]],
    ['Four Fords',[[1036,1662,'f4-0'],[971,1883,'f4-6'],[970,2008,'f4-7'],[970,2110,'f1-5']]],
  ];
  const expectIds=routes.flatMap(([,points])=>points.map(([, ,id])=>id));
  const sites=expectIds.map(id=>({id,kind:'fish',x:0,y:0}));
  for(const [reach,points] of routes) for(const [x,y,id] of points){
    const flow=()=>({kind:'river',reach});
    assert.equal(cast.riverQuota(x,y,flow,sites),id);
    assert.equal(cast.riverQuota(x,y,flow,sites.filter(site=>site.id!==id)),null);
  }
  for(const kind of ['sea','lake','mouth']){
    assert.equal(cast.riverQuota(1408,1304,()=>({reach:'Kell',kind}),sites),null);
  }
});

test('one river portion uses the same daily key across nearby habitats and access points',()=>{
  const sites=[
    {id:'f6-0',kind:'fish',x:0,y:0},
    {id:'f6-4',kind:'fish',x:0,y:0},
    {id:'f6-6',kind:'fish',x:0,y:0},
    {id:'f3-4',kind:'fish',x:0,y:0},
  ];
  // The first legal river tile assigns the whole portion, regardless of which tile is cast at.
  const flow=(x,y)=>y===1270&&x===1470
    ? {kind:'river',reach:'Kell',region:6}
    : {kind:y===1270?'mouth':'river',reach:'Haverly',region:3};
  for(const [x,y] of [[1470,1270],[1471,1270],[1470,1271],[1471,1271]]){
    assert.equal(cast.riverQuota(x,y,flow,sites),'f6-4');
  }
  const named={id:'f4-4',kind:'fish',x:1471,y:1271};
  assert.equal(cast.riverQuota(1470,1270,flow,[...sites,named]),named.id);
  const legalFlow=(x,y)=>x===named.x&&y===named.y?null:flow(x,y);
  assert.equal(cast.riverQuota(1470,1270,legalFlow,[...sites,named]),'f6-4');
  const kell=()=>({kind:'river',reach:'Kell'});
  assert.equal(cast.riverQuota(1469,1270,kell,sites),'f6-0');
  assert.equal(cast.riverQuota(1470,1270,kell,sites),'f6-4');
});

test('the registered idle, cast, hook and reel use the single natural motion clock',()=>{
  const cases=[
    [{phase:'rodReady'},'fishCast',4],
    [{phase:'waiting',time:139},'fishCast',4],
    [{phase:'waiting',time:140},'fishCast',0],
    [{phase:'waiting',time:355},'fishCast',1],
    [{phase:'waiting',time:550},'fishCast',2],
    [{phase:'waiting',time:805},'fishCast',3],
    [{phase:'waiting',time:1030},'fishCast',5],
    [{phase:'waiting',time:355,reduced:true},'fishCast',5],
    [{phase:'bite',answered:false},'fishHook',6],
    [{phase:'bite',answered:true},'fishHook',7],
    [{phase:'hooked',time:164},'fishHook',7],
    [{phase:'hooked',time:165},'fishHook',8],
    [{phase:'reel',time:205,duration:1500},'fishReel',9],
    [{phase:'reel',time:1140,duration:1500},'fishReel',10],
    [{phase:'reel',time:1330,duration:1500},'fishReel',11],
    [{phase:'reel',time:1220,duration:1500,reduced:true},'fishReel',8],
    [{phase:'done',time:450},'fishReel',4],
  ];
  for(const [visual,action,index] of cases){
    const fitted=view.authoredPose(visual);
    assert.equal(fitted.action,action);
    assert.equal(fitted.frame,index);
    assert.equal(fitted.frame,view.pilotPose(visual));
  }
});

test('the forward stroke owns line payout and the actor transfers weight over the lead foot',()=>{
  for(const time of [0,140,354,549,550,590])assert.equal(view.payout({phase:'waiting',time}),0);
  assert.ok(view.payout({phase:'waiting',time:700})>0);
  assert.equal(view.payout({phase:'waiting',time:1070}),1);
  assert.ok(view.stageMotion({phase:'waiting',time:350})[0]<0);
  assert.ok(view.stageMotion({phase:'waiting',time:350})[2]>0);
  assert.ok(view.stageMotion({phase:'waiting',time:805})[0]>0);
  assert.ok(view.stageMotion({phase:'reel',time:1500,duration:1500}).every(v=>Math.abs(v)<1e-8));
  for(const phase of ['rodReady','waiting','reel','done']){
    const [ax,ay]=view.rodAxis({phase,time:2000,duration:1500,facing:0},1);
    assert.ok(ax<-.40&&ay<-.65,'front-facing ready shaft clears the glove and gunwale');
  }
  const north={phase:'waiting',facing:4};
  const [nx,ny]=view.rodAxis({...north,time:3000},-1);
  assert.ok(Math.abs(nx+.28)<1e-10 && Math.abs(ny+.96)<1e-10);
  assert.notDeepEqual(view.rodAxis({...north,time:805},-1),[nx,ny]);
  for(const [bearing,[x,y]] of [[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]].entries()){
    assert.equal(view.screenBearing(x,y),bearing);
    const [ax,ay]=view.rodAxis({phase:'waiting',time:805,facing:bearing},1);
    assert.ok(ax*x+ay*y>0,'rod releases toward visible water in bearing '+bearing);
  }
});

test('the first world paint can restore SQL aim before the input panel opens',()=>{
  const pending={id:'mine',phase:'sql',target:{x:1250,y:1570},context:{stance:[1252,1568]},hookedAt:100};
  const viewState=view.savedHook(pending,80,true);
  assert.equal(viewState.phase,'hooked');
  assert.equal(viewState.target,pending.target);
  assert.equal(viewState.time,80);
  assert.equal(viewState.reduced,true);
  assert.equal(pending.phase,'sql');
  assert.equal(view.savedHook({...pending,phase:'waiting'},80,true),null);
});

test('the bite and held hook leave a single connected line in every bearing and tackle family',()=>{
  for(const rig of ['float','deep','jig','troll']){
    for(let facing=0;facing<8;facing++){
      const theta=facing*Math.PI/4, target=[50-34*Math.sin(theta),52+22*Math.cos(theta)];
      for(const phase of ['bite','hooked']){
        const tracks=[];
        let track;
        const g={
          save(){},restore(){},beginPath(){track=[];},stroke(){tracks.push(track);},
          moveTo(x,y){track.push([x,y]);},bezierCurveTo(...points){track.push(points);},
          quadraticCurveTo(){assert.fail('a second angular mark was drawn');},
          lineTo(){assert.fail('an angular rig mark was drawn');},
          ellipse(){assert.fail('the tackle already submerged');},
        };
        const visual={phase,time:200,progress:1,reduced:false,facing,candidate:{rig}};
        const rod={image:{naturalWidth:0},grip:[0,0],tip:[1,0]};
        view.draw(g,visual,[50,30],target,null,rod,null);
        assert.equal(tracks.length,2,'paired outline and highlight along one identical trace');
        assert.deepEqual(tracks[0],tracks[1]);
        assert.equal(tracks[0].length,2);
        const end=tracks[0][1].slice(-2);
        assert.ok(Math.abs(end[0]-target[0])<1e-9);
        assert.ok(Math.abs(end[1]-target[1]-(rig==='float'?3.4:0))<1e-9);
      }
    }
  }
});

test('a paid cast saved before the shorter sweep retains its original deadline and draw', () => {
  const {actor,world,now,data}=fixture('bite',.7);
  const reserved=cast.reserve(actor,0,data,now,world);
  delete reserved.hookWindow;
  const restored=JSON.parse(JSON.stringify(actor));
  const bite=cast.activate(restored,0,reserved.id,now+5000);
  assert.equal(bite.deadline,now+8000);
  assert.equal(cast.resolve(restored,0,bite.id,{elapsed:1500,now:now+6500}).status,'hooked');
});

test('Reid’s persisted pier bite waits for an explicit hook, then bypasses ordinary hook odds',()=>{
  const {actor,now,data}=fixture('bite',.999999);
  const candidate={...data.candidate,reidGuide:true,massMg:15_000};
  const sharedWorld={};
  assert.equal(cast.reserve(actor,0,{...data,candidate:{...candidate,kind:'quiet'}},now,sharedWorld),null);
  const first=cast.reserve(actor,0,{...data,candidate,skill:0,difficulty:200},now,sharedWorld);
  assert.equal(cast.activate(actor,0,first.id,first.readyAt-1),null);
  const at=first.readyAt+60_000;
  assert.equal(cast.activate(actor,0,first.id,at).phase,'bite');
  const restored=JSON.parse(JSON.stringify(actor));
  const resumedAt=at+3_600_000;
  assert.equal(cast.get(restored,0).deadline,undefined);
  assert.equal(cast.resolve(restored,0,first.id,{now:resumedAt,reload:true}),null);
  assert.equal(cast.resolve(restored,0,first.id,{now:resumedAt}),null);
  assert.equal(cast.get(restored,0).phase,'bite');
  const hooked=cast.resolve(restored,0,first.id,{now:resumedAt,elapsed:0});
  assert.equal(hooked.status,'hooked');
  assert.equal(hooked.guidedHook,true);
  assert.equal(hooked.elapsed,cast.SWEEP/2);
  assert.equal(cast.land(restored,0,first.id,{landed:true,now:resumedAt}).status,'landed');
  assert.equal(cast.land(restored,0,first.id,{landed:true,now:resumedAt}),null);
});

test('a restored guided cast shows a fixed perfect pointer and presents its saved landing once',async()=>{
  let time=0,frame,state,landing;
  let submissions=0,results=0,sqlOpens=0;
  const node=()=>({textContent:'',style:{},dataset:{},handlers:{},children:[],classList:{toggle(){},remove(){},add(){}},
    setAttribute(){},removeAttribute(){},addEventListener(type,listener){this.handlers[type]=listener;},
    append(...children){for(const child of children){child.parentNode=this;this.children.push(child);}},
    contains(){return false;}, focus(){}, get lastElementChild(){return this.children.at(-1);}
  });
  const slot=node(), created=[];
  const document={hidden:false,handlers:{},createElement(){const element=node();created.push(element);return element;},addEventListener(type,listener){this.handlers[type]=listener;}};
  const window={addEventListener(){}};
  const ui=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src/fishing_view.js'),'utf8')+'\nFishingView;',{
    requestAnimationFrame(fn){frame=fn;return 1;}, Date:{now:()=>start+time},
    performance:{now:()=>time,timeOrigin:start},matchMedia:()=>({matches:false}),document,window,
  });
  state={id:'guided',phase:'bite',startedAt:start-7000,activatedAt:start-2000,candidate:{kind:'bite',reidGuide:true}};
  const runtime=ui.create({
    sweepFor:()=>1500,REEL:1500,RESULT:2400,state:()=>state,available:()=>true,
    landing:()=>landing,activate:()=>assert.fail('A persisted bite must not activate again'),
    settle:async(id,answer)=>{
      assert.equal(id,'guided');
      assert.equal(answer.elapsed,750);
      assert.equal(answer.reload,false);
      submissions++;
      landing={id,status:'landed',endedAt:start+time};
      state=null;
      return landing;
    },result:()=>results++,openSql:()=>sqlOpens++,
  });
  const advance=async at=>{
    time=at;
    const next=frame;
    frame=null;
    next(time);
    await Promise.resolve();
  };
  runtime.wake();
  await advance(0);
  assert.equal(created[0].parentNode,undefined,'the cast panel stays detached until a workspace mounts it');
  const workspace=runtime.activityWorkspace('guided');
  assert.equal(workspace.requestExit().status,'blocked');
  workspace.mount(slot);
  await advance(1);
  const [panel]=slot.children;
  const [,message,track,button]=panel.children;
  assert.equal(message.textContent,'Reid · Set the hook!');
  assert.equal(button.textContent,'Set the hook');
  assert.equal(track.lastElementChild.style.left,'50%');
  assert.equal(panel.hidden,false);
  document.hidden=true;
  document.handlers.visibilitychange();
  await advance(5000);
  assert.equal(submissions,0);
  assert.equal(panel.hidden,true);
  document.hidden=false;
  document.handlers.visibilitychange();
  await advance(60_000);
  assert.equal(track.lastElementChild.style.left,'50%');
  let intercepted=false;
  slot.handlers.keydown({type:'keydown',key:' ',target:slot,timeStamp:time,
    preventDefault(){intercepted=true;},stopPropagation(){}});
  assert.equal(intercepted,true);
  button.handlers.pointerdown({button:0,timeStamp:time,preventDefault(){},stopPropagation(){}});
  await advance(60_001);
  assert.equal(submissions,1);
  assert.equal(results,0);
  await advance(61_000);
  assert.equal(results,0);
  await advance(61_501);
  await advance(61_700);
  assert.equal(results,1);
  assert.equal(sqlOpens,0);
});
