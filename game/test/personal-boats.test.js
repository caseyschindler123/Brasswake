const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const Boats = require('../src/personal_boats');
const Routes = require('../src/boat_routes');
const ChannelAudit = require('./boat-channel-audit');
const Geography = require('../src/geography');
const Movement = require('../src/movement');
const Navigation = require('../src/navigation');
const MarketDrawbridge = require('../src/market_drawbridge');

function riverFixture() {
  const w=24,h=24,size=w*h,tile=(x,y)=>y*w+x;
  const world={w,h,t:new Uint8Array(size),solid:new Uint8Array(size).fill(1),
    b:new Uint8Array(size).fill(1),reg:new Uint8Array(size).fill(1),
    boatWater:new Uint8Array(size),riverNavigation:new Map()};
  const river={kind:'river',reach:'Test river',downstream:[1,0],riverboatOnly:true};
  for(let y=2;y<20;y++)for(let x=2;x<22;x++){
    const i=tile(x,y);
    world.t[i]=4;
    world.boatWater[i]=3;
    if(x>=14)world.riverNavigation.set(i,river);
  }
  return {world,tile};
}

test('a synthetic touch click cannot open Hold after the same gesture started sailing',()=>{
  const source=readFileSync(require.resolve('../src/scene_controls'),'utf8');
  const canvas={closest:()=>null}, hold={closest:selector=>selector==='.boat-controls button'?hold:null};
  const listeners=new Map();
  let hit=canvas, worldTaps=0;
  const stage={ownerDocument:{elementFromPoint:()=>hit},addEventListener:(name,fn)=>{
    const list=listeners.get(name)||[];
    list.push(fn);listeners.set(name,list);
  }};
  const context={GHOST:null,pinch:null,running:true,map:{},P:{},locked:false,host:{},performance:{now:()=>100},
    window:{addEventListener(){}},document:{addEventListener(){}}};
  const init=runInNewContext(source+'\ninitWorldPinch;',context);
  init(stage,canvas,{},()=>worldTaps++,()=>null,()=>{});
  const send=(type,target)=>{
    const event={type,target,button:0,pointerId:1,pointerType:'touch',clientX:290,clientY:452,detail:1,
      preventDefault(){this.prevented=true;},stopImmediatePropagation(){}};
    for(const fn of listeners.get(type))fn(event);
    return event;
  };
  send('pointerdown',canvas);
  send('pointerup',canvas);
  assert.equal(worldTaps,1);
  hit=hold;
  assert.equal(send('click',hold).prevented,true,'The click snapped onto Hold after camera movement');
  send('pointerdown',hold);
  send('pointerup',hold);
  assert.equal(send('click',hold).prevented,undefined,'A new touch on Hold works normally');
  assert.equal(worldTaps,1);
});

function nativePilot(world,boat,P,host,inputAvailable=()=>true,Hydrology) {
  const source=readFileSync(require.resolve('../src/scene_personal_boats'),'utf8');
  const water=readFileSync(require.resolve('../src/water_locomotion'),'utf8');
  return runInNewContext(water+'\n'+source+'\n({pilotStep,sailTo});',{
    P,world,map:world,curReg:1,running:true,locked:false,document:{hidden:false},
    Movement,Navigation,MarketDrawbridge,BoatRoutes:Routes,PersonalBoats:Boats,Hydrology,
    host:{boatFleet:()=>[boat],...host},inputAvailable,dirOf:()=> 's',
    D8:(dx,dy)=>[[3,4,5],[2,0,6],[1,0,7]][Math.sign(dy)+1][Math.sign(dx)+1],
  });
}

test('physical current drives the native riverboat loop at different foreground step sizes',()=>{
  function travel(dt, manual, anchored=false) {
    const {world}=riverFixture();
    const boat={id:1,hull:'riverboat',x:16,y:7,heading:manual?.[0]===-1?2:6,anchored};
    const P={x:16,y:7,fx:16,fy:7,boatId:1,path:[]};
    const Hydrology={currentAt:(_,x,y,out)=>Object.assign(out,{x:1.8,y:0})};
    const {pilotStep}=nativePilot(world,boat,P,{},()=>true,Hydrology);
    for(let i=0;i<.5/dt;i++)pilotStep(dt,manual);
    return P.fx-16;
  }
  for(const dt of [1/20,1/60]){
    assert.ok(Math.abs(travel(dt,[1,0])-2.8)<1e-9);
    assert.ok(Math.abs(travel(dt,[-1,0])+1)<1e-9);
    assert.ok(Math.abs(travel(dt,null)-.9)<1e-9);
    assert.equal(travel(dt,null,true),0);
  }
});

test('a plotted riverboat waits at a closed drawbridge and resumes without replotting',()=>{
  const {world}=riverFixture();
  const bridge=world.marketDrawbridge=MarketDrawbridge.create(13,19,10.25,12.75,.68);
  const boat={id:1,hull:'riverboat',x:16,y:7,heading:0};
  const P={x:16,y:7,fx:16,fy:7,boatId:boat.id,path:[]};
  const {sailTo,pilotStep}=nativePilot(world,boat,P,{});
  sailTo(16,15);
  assert.ok(P.path.length>0);
  for(let i=0;i<35;i++){
    MarketDrawbridge.step(bridge,.05,true,false);
    pilotStep(.05);
  }
  assert.equal(bridge.angle,0);
  assert.ok(P.fy>7&&P.fy<7.75);
  assert.ok(P.path.length>0);
  assert.equal(P.moving,false);
  for(let i=0;i<40;i++){
    MarketDrawbridge.step(bridge,.05,false,false);
    pilotStep(.05);
  }
  assert.ok(MarketDrawbridge.open(bridge));
  assert.ok(P.fy>8.6&&P.path.length>0);
});

test('only the riverboat crosses the river threshold under the ordinary steering loop',()=>{
  const {world}=riverFixture();
  for(const model of Boats.classes){
    const boat={id:1,x:8,y:10,hull:model.id,heading:6,hold:{waterproof:true}};
    const P={x:8,y:10,fx:8,fy:10,boatId:1,path:[]};
    const messages=[];
    const {pilotStep:pilot}=nativePilot(world,boat,P,{boatMessage:message=>messages.push(message)});
    for(let i=0;i<100;i++)pilot(.025,[1,0]);
    if(model===Boats.riverboat){
      assert.ok(boat.x>14);
      assert.deepEqual(messages,[]);
    }else{
      assert.ok(boat.x>8&&boat.x<14,model.name+' can approach the threshold and stops on the sea side');
      assert.deepEqual(messages,['Your hull touches bottom.'],model.name);
      const grounded=P.fx;
      for(let i=0;i<30;i++)pilot(.025,[-1,0]);
      assert.ok(P.fx<grounded-2,model.name+' can immediately reverse to wet water');
      assert.deepEqual(messages,['Your hull touches bottom.'],model.name+' reports one grounding');
    }
    assert.equal(boat.hold.waterproof,true);
  }
});

test('neutral water discovery never exempts a classless legacy boat from skiff restrictions',()=>{
  const {world}=riverFixture();
  assert.equal(Routes.passable(world,15,10),true);
  assert.equal(Routes.boatPosition(world,{x:15,y:10}),false);
});

test('a historical river mooring recovers to a real wet berth without editing other boats or paid cargo',()=>{
  const dock=Boats.docks[0],w=dock.x+40,h=dock.y+40,size=w*h,tile=(x,y)=>y*w+x;
  const world={w,h,t:new Uint8Array(size),solid:new Uint8Array(size),boatWater:new Uint8Array(size),riverNavigation:new Map()};
  for(let y=dock.y-21;y<dock.y;y++)for(let x=dock.x-12;x<=dock.x+14;x++){
    const at=tile(x,y);
    world.t[at]=4;
    world.boatWater[at]=3;
    if(y<dock.y-10)world.riverNavigation.set(at,{kind:'river',reach:'Test river',riverboatOnly:true,downstream:[0,1]});
  }
  const identity={owner:'c19',world:2,hull:'offshore-boat',dock:dock.region,heading:0};
  const before={...identity,id:2,x:dock.x+8,y:dock.y-1,land:[dock.x+8,dock.y]};
  const boat={...identity,id:1,x:dock.x,y:dock.y-13,land:null,
    hold:{revision:7,entries:[{massMg:198010,id:'caught-at-the-bend'}]}};
  const slot={uid:identity.owner,boats:{serial:2,active:1,fleet:[boat,structuredClone(before)]},
    fishingCast:{world:2,active:{id:'paid-cast',phase:'sql',context:{boatId:1,waterTile:[dock.x,dock.y-12]}}}};
  const preserved={hold:structuredClone(boat.hold),cast:structuredClone(slot.fishingCast)};
  assert.equal(Routes.boatPosition(world,boat),false);
  assert.equal(Routes.repairFleet(world,Boats.boats(slot,2)),true);
  assert.equal(Routes.boatPosition(world,boat),true);
  assert.equal(Routes.suitableLanding(world,boat,slot.boats.fleet,boat.land),true);
  assert.equal(Boats.active(slot,2),boat);
  assert.deepEqual(boat.hold,preserved.hold);
  assert.deepEqual(slot.fishingCast,preserved.cast);
  assert.deepEqual(slot.boats.fleet[1],before);
  assert.equal(Routes.repairFleet(world,Boats.boats(slot,2)),false);
});

test('river drift works during the bite wait, holds at anchor and yields to upstream input',()=>{
  const {world}=riverFixture();
  const boat={id:1,x:15,y:10,hull:Boats.riverboat.id,heading:2};
  const P={x:15,y:10,fx:15,fy:10,boatId:1,path:[]};
  let fishing=true,modal=false;
  const {pilotStep:pilot}=nativePilot(world,boat,P,{inputBlocked:()=>modal},()=>!fishing&&!modal);
  for(let i=0;i<100;i++)pilot(.02);
  assert.ok(Math.abs(P.fx-15.84)<1e-8);
  assert.equal(boat.heading,2);
  boat.anchored=true;
  const snapshot=JSON.parse(JSON.stringify(boat)),held=P.fx;
  for(let i=0;i<100;i++)pilot(.02);
  assert.equal(P.fx,held);
  assert.equal(snapshot.anchored,true);
  boat.anchored=false;
  modal=true;
  for(let i=0;i<100;i++)pilot(.02);
  assert.equal(P.fx,held);
  modal=false;fishing=false;
  for(let i=0;i<25;i++)pilot(.02,[-1,0]);
  assert.ok(P.fx<held-1.8);
  assert.equal(boat.heading,2);
});

test('a plotted helm keeps the validated hull pose when starting off centre', () => {
  const w=17,h=21,size=w*h;
  const world={w,h,t:new Uint8Array(size),solid:new Uint8Array(size).fill(1),
    b:new Uint8Array(size).fill(1),reg:new Uint8Array(size).fill(1),boatWater:new Uint8Array(size)};
  for(let y=1;y<h-1;y++)for(let x=6;x<=8;x++){
    world.t[y*w+x]=4;
    world.boatWater[y*w+x]=3;
  }
  const boat={id:1,x:7,y:10,hull:'offshore-boat',heading:4};
  const P={x:7,y:10,fx:7.14,fy:10,boatId:boat.id,path:[]};
  assert.ok(Routes.skiffRouteStep(world,boat,P.fx,P.fy,7,9,4,[]));
  assert.equal(Routes.skiffRouteStep(world,boat,P.fx,P.fy,7,9,3,[]),false);
  const {pilotStep,sailTo}=nativePilot(world,boat,P,{});

  sailTo(7,9);

  for(let frame=0;frame<24;frame++)pilotStep(.02);

  assert.equal(boat.heading,4);
  assert.deepEqual([P.x,P.y],[7,9]);
  assert.equal(P.path.length,0);
});

test('two purchases survive save round trip and are scoped to one owner and world', () => {
  const actor={uid:'c17',gold:1200}, dock=Boats.docks[0];
  assert.deepEqual(Boats.boats(actor,0),[]);
  assert.equal(Boats.price,600);
  actor.boats=Boats.purchase(actor,0,dock,[240,949,240,950]);
  actor.gold-=Boats.price;
  actor.boats.active=1;
  actor.boats=Boats.purchase(actor,0,dock,[239,949,239,950]);
  actor.gold-=Boats.price;
  const saved=JSON.parse(JSON.stringify(actor));
  assert.deepEqual(Boats.boats(saved,0).map(({id,x,y})=>[id,x,y]),[[1,240,949],[2,239,949]]);
  assert.equal(Boats.active(saved,0).id,1);
  assert.deepEqual(Boats.boats(saved,1),[]);
  assert.deepEqual(Boats.boats({...saved,uid:'c18'},0),[]);
  assert.equal(Boats.purchase(saved,0,dock,[241,949,241,950]),null);
});

test('offshore casting has a full wet ring and a clear shore or hull route', () => {
  const w=11,h=11,n=w*h, i=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n).fill(1),pal:[{}, {liquid:'lava'}],o:new Uint8Array(n),surface:new Uint8Array(n),
    boatWater:new Uint8Array(n),regionalWaterUnder:new Set(),harbourHullWater:new Set(),shoreField:new Uint8Array(n).fill(90)};
  const target={x:4,y:4,fid:'estuary'};
  for(let y=3;y<=5;y++)for(let x=3;x<=5;x++){
    map.t[i(x,y)]=4;
    map.solid[i(x,y)]=1;
    map.boatWater[i(x,y)]=1;
  }
  assert.deepEqual(Routes.fishableWater(map,{x:4,y:6},target),{
    region:1,groundId:'estuary',habitat:'coast',access:'shore',waterTile:[4,4],stance:[4,6],
    bodyId:'outer-sea',salinity:'salt',depth:'shallow',substrate:'sand',cover:'open',current:'slow',
    openWater:true,patchReachable:true,waterHabitat:'salt-cove'});
  assert.equal(Routes.fishableWater(map,{x:3,y:4,boatId:9},target).boatId,9);
  assert.equal(Routes.fishableWater(map,{x:4,y:6},{x:4,y:5}),null);
  assert.equal(Routes.fishableWater(map,{x:4,y:7},target),null,'island between the rod and target');
  map.t[i(4,6)]=4;
  assert.equal(Routes.fishableWater(map,{x:4,y:7},target).access,'shore');
  assert.equal(Routes.fishableWater(map,{x:4,y:8},target),null,'the extra dry tile blocks the cast lane');
  assert.equal(Routes.shoreCastClear(map,2,2,4,4),false,'line cannot cross a dry corner');
  map.t[i(2,3)]=4;
  assert.equal(Routes.shoreCastClear(map,2,2,4,4),true);
  map.harbourHullWater.add(i(2,3));
  assert.equal(Routes.shoreCastClear(map,2,2,4,4),false);
  map.harbourHullWater.add(i(4,4));
  assert.equal(Routes.castWater(map,4,4),false,'moored structure covers target');
  map.harbourHullWater.clear();
  map.regionalWaterUnder.add(i(3,3));
  assert.equal(Routes.castWater(map,4,4),false,'covered diagonal shore fails the ring');
  map.regionalWaterUnder.clear();
  map.surface[i(4,4)]=6;
  assert.equal(Routes.castWater(map,4,4),false);
  map.surface[i(4,4)]=0;
  map.b[i(3,3)]=1;
  assert.equal(Routes.castWater(map,4,4),false,'lava fails the wet ring');
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,false);
  assert.equal(Routes.clear(map,4,4,[{id:9,x:4,y:4}],10),false);
});

test('a five-tile cast is inclusive for a dry bank and every hull',()=>{
  const w=19,h=15,n=w*h, i=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n).fill(1),pal:[{}],o:new Uint8Array(n),surface:new Uint8Array(n),
    boatWater:new Uint8Array(n),regionalWaterUnder:new Set(),harbourHullWater:new Set()};
  for(let y=0;y<10;y++)for(let x=0;x<w;x++){
    map.t[i(x,y)]=4;map.solid[i(x,y)]=1;map.boatWater[i(x,y)]=1;
  }
  assert.equal(Routes.SHORE_CAST_RANGE,5);
  assert.equal(Routes.BOAT_CAST_RANGE,5);
  const origins=[{x:7,y:10},...Boats.classes.map(hull=>({x:7,y:9,boatId:17,hull:hull.id}))];
  for(const origin of origins){
    for(const [dx,dy] of [[0,-5],[3,-4]]){
      const target={x:origin.x+dx,y:origin.y+dy};
      const water=Routes.fishableWater(map,origin,target);
      assert.deepEqual(water.stance,[origin.x,origin.y]);
      assert.deepEqual(water.waterTile,[target.x,target.y]);
      assert.equal(water.boatId,origin.boatId);
      assert.equal(water.outOfRange,undefined);
    }
    for(const [dx,dy] of [[0,-6],[4,-4]]){
      const target={x:origin.x+dx,y:origin.y+dy};
      assert.equal(Routes.fishableWater(map,origin,target),null);
      assert.equal(Routes.inspectCastOpportunity(map,origin,target).outOfRange,true);
    }
    assert.equal(Routes.inspectCastOpportunity(map,origin,{x:-1,y:4}),null);
    map.harbourHullWater.add(i(7,6));
    assert.equal(Routes.inspectCastOpportunity(map,origin,{x:7,y:3}),null,'an obstruction is not a distant cast');
    map.harbourHullWater.clear();
    assert.equal(Routes.inspectCastOpportunity(map,origin,{x:7,y:9}),null,'bank buffer remains');
  }
});

test('shoreline recovery preserves valid positions, hull identities, and separate lake/sea registries', () => {
  const [w,h]=require('../src/geography').size, n=w*h;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),boatWater:new Uint8Array(n)};
  const wet=(x,y,code)=>{
    const i=y*w+x;
    map.t[i]=4;
    map.boatWater[i]=code;
  };
  const dock=Boats.docks[0],lake=Geography.lakeLaunch;
  const sx=dock.x,sy=dock.y-1,lx=lake.x,ly=lake.y-1;
  for(const x of [sx-2,sx-1,sx,sx+1]){wet(x,sy,1);wet(x,sy-1,1);}
  wet(lx,ly,2);wet(lx,ly-1,2);
  const coastal={id:1,owner:'c17',world:0,hull:Boats.hull,dock:1,x:lx,y:ly,heading:3};
  const intact={...coastal,id:2,x:sx,y:sy,heading:1,land:[sx,sy+1]};
  const inland={...coastal,id:3,bodyId:'central-lake',x:sx,y:sy};
  const fleet=[coastal,intact,inland], originalIntact=JSON.stringify(intact);
  assert.equal(Routes.repairFleet(map,fleet),true);
  assert.deepEqual(coastal,{id:1,owner:'c17',world:0,hull:Boats.hull,dock:1,x:sx-1,y:sy,heading:3,land:[sx-1,sy+1]});
  assert.deepEqual([inland.x,inland.y], [lx,ly]);
  assert.equal(inland.bodyId,'central-lake');
  assert.equal(JSON.stringify(intact),originalIntact);
  const restored=JSON.parse(JSON.stringify(fleet));
  assert.equal(Routes.repairFleet(map,restored),false);
  assert.deepEqual(restored,fleet);
});

test('water reach requires a navigable boat or a visible safe bank or plank approach', () => {
  const w=9,h=9,n=w*h, i=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n).fill(4),solid:new Uint8Array(n).fill(1),
    b:new Uint8Array(n),reg:new Uint8Array(n).fill(1),seen:new Uint8Array(n),
    pal:[{}, {liquid:'lava'}],o:new Uint8Array(n),surface:new Uint8Array(n),
    boatWater:new Uint8Array(n),regionalWaterUnder:new Set()};
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,false);
  map.t[i(6,4)]=5;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,false,'solid is not a bank');
  map.solid[i(6,4)]=0;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,false,'isolated dry terrain is not seen');
  map.seen[i(6,4)]=1;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,true,'ordinary shallow bank stance qualifies');
  map.t[i(6,4)]=6;
  map.surface[i(6,4)]=2;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,true,'ordinary planks can be a bank stance');
  map.surface[i(6,4)]=6;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,false,'tidal surface is not a bank');
  map.boatWater[i(3,4)]=1;
  assert.equal(Routes.waterProfile(map,4,4).patchReachable,true,'adjacent legal boat stance qualifies');
  map.b[i(4,4)]=1;
  assert.equal(Routes.waterProfile(map,4,4),null,'lava is never part of the footprint');
});


test('a working skiff fits a one-tile axle passage and moors clear of the dock', () => {
  const w=12,h=12,n=w*h,cell=(x,y)=>y*w+x;
  const m={w,h,t:new Uint8Array(n),solid:new Uint8Array(n).fill(1),boatWater:new Uint8Array(n)};
  const wet=(x,y)=>{m.t[cell(x,y)]=4;m.boatWater[cell(x,y)]=1;};
  for(let y=2;y<=9;y++)wet(5,y);
  const boat={id:1,x:5,y:6,heading:0};

  assert.ok(Routes.sailingSkiff(m,boat,5,6,0,[]),'1.45 m waterline clears a 1.5 m passage');
  assert.equal(Routes.sailingSkiff(m,boat,5,6,6,[]),null,'crosswise hull cannot reach through the bank');
  assert.equal(Routes.sailingSkiff(m,boat,5,6,0,[{...boat,id:2,y:8}]),null,'the bow cannot sail through another skiff');

  for(let x=4;x<=6;x++){
    m.t[cell(x,10)]=6;
    m.solid[cell(x,10)]=0;
    for(let y=2;y<10;y++)wet(x,y);
  }
  const docked={...boat,y:9,land:[5,10]};
  const along={...docked,id:2,x:6,land:[6,10]};
  const moored=Routes.mooredSkiff(m,docked);
  assert.deepEqual([moored.dx,moored.dy],[0,1]);
  assert.ok(moored.cy+Boats.skiff.length/2<10,'stern clears the edge of the pier');
  assert.ok(Routes.skiffWaterline(m,moored));
  assert.ok(Routes.skiffWaterline(m,Routes.mooredSkiff(m,along)));
  assert.ok(Routes.sailingSkiff(m,docked,5,9,4,[along]),'adjacent boats can depart independently');
  assert.ok(Routes.skiffRouteStep(m,docked,5,8,5,7,4,[along]),
    'the stern can leave the exact dock boundary during continuous piloting');
  assert.deepEqual(docked.land,[5,10]);
});

function bridgeFixture(height) {
  const w=40,h=19,n=w*h, tile=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n).fill(1),pal:[{liquid:'water'}],o:new Uint8Array(n),surface:new Uint8Array(n),
    boatWater:new Uint8Array(n),bridgeWater:new Map()};
  for(let y=5;y<=11;y++)for(let x=2;x<=37;x++){
    const at=tile(x,y), bridge=x===19||x===20;
    map.t[at]=bridge?6:4;
    map.boatWater[at]=3;
    if(bridge)map.bridgeWater.set(at,height);
  }
  const fixture={id:'test-mouth',
    lake:{id:'lake',water:[2,8],land:[1,8],dock:4,bodyId:'central-lake'},
    sea:{id:'sea',water:[37,8],land:[38,8],dock:1},
    checkpoints:[
      {id:'approach',water:[15,8]},
      {id:'raised-dock-road',water:[19,8],bridge:Array.from({length:9},(_,i)=>[19,i+4])},
      {id:'mouth',water:[25,8]},
    ],
  };
  return {map,fixture};
}

test('three full hulls pass both ways under a raised street and reload at either mooring', () => {
  const {map,fixture}=bridgeFixture(3.5);
  const result=ChannelAudit.inspect(map,fixture);
  assert.deepEqual(result.bridges,[{id:'raised-dock-road',covered:true,deck:true,boatWater:true,fishing:false}]);
  assert.ok(result.pass,JSON.stringify(result.voyages.map(voyage=>({
    hull:voyage.hull,
    paths:voyage.directions.map(direction=>({
      from:direction.from, path:direction.legs.map(leg=>!!leg.path), departure:direction.departure, arrival:direction.arrival,
    })),
  }))));
  assert.equal(Routes.dry(map,19,8),true,'a walker can stand on the bridge');
  assert.ok(!Routes.landings(map,18,8).some(at=>at[0]===19&&at[1]===8),'a skipper cannot land on the deck from below');
  assert.equal(Routes.fishableWater(map,{x:18,y:8,boatId:1},{x:19,y:8}),null);
});

test('a low span controls the whole hull using its measured rig clearance', () => {
  const {map}=bridgeFixture(2.25);
  const [skiff,lugger,offshore]=Boats.classes;
  assert.ok(Routes.clear(map,19,8,[],1,skiff.id));
  assert.ok(Routes.clear(map,19,8,[],1,offshore.id));
  assert.equal(Routes.clear(map,19,8,[],1,lugger.id),false);
  const boat={id:1,x:15,y:8,heading:6,hull:lugger.id};
  assert.ok(Routes.passable(map,17,8,lugger.id),'the pilot is still outside the bridge');
  assert.equal(Routes.sailingSkiff(map,boat,17,8,6,[]),null,'the rig hits the low span before the pilot reaches it');
  assert.equal(Routes.boatPosition(map,{...boat,x:19}),false,'a saved rig cannot resume inside the bridge');
  const {map:tooLow}=bridgeFixture(1.49);
  for(const hull of Boats.classes)assert.equal(Routes.passable(tooLow,19,8,hull.id),false);
});

test('the prepared grid joins the two home waters only while a continuous navigable channel exists', () => {
  const [w,h]=Geography.size,n=w*h, tile=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n),pal:[{liquid:'water'}, {liquid:'water'}],o:new Uint8Array(n),
    keep:new Uint8Array(n),seen:new Uint8Array(n),surface:new Uint8Array(n),occ:new Map(),
    bridgeWater:new Map(),freshwater:new Set(),props:[],tallyRiver:new Set()};
  const [dock]=Boats.docks,launch=Geography.lakeLaunch;
  const sx=dock.x,sy=dock.y-1,lx=launch.x,ly=launch.y-1;
  for(let x=sx;x<=lx;x++)map.t[tile(x,sy)]=4;
  for(let y=ly;y<sy;y++)map.t[tile(lx,y)]=4;
  const crossing=tile(sx+20,sy),lake=tile(lx,ly);
  map.t[crossing]=6;
  map.bridgeWater.set(crossing,3.5);
  map.b[lake]=1;
  map.freshwater.add(lake);
  Routes.prepare(map);
  assert.equal(map.boatWater[tile(sx,sy)],3);
  assert.equal(map.boatWater[lake],3);
  const loaded=JSON.parse(JSON.stringify([
    {id:1,hull:Boats.hull,owner:'c17',world:0,dock:4,bodyId:'central-lake',x:sx,y:sy,heading:6},
    {id:2,hull:Boats.hull,owner:'c17',world:0,dock:1,x:lx,y:ly,heading:2},
  ]));
  const before=JSON.stringify(loaded);
  assert.equal(Routes.repairFleet(map,loaded),false);
  assert.equal(JSON.stringify(loaded),before,'same hulls, origins and positions survive reload');
  map.bridgeWater.set(crossing,1);
  Routes.prepare(map);
  assert.equal(map.boatWater[tile(sx,sy)],1);
  assert.equal(map.boatWater[lake],2);
  assert.equal(map.boatWater[crossing],0);
  assert.ok(loaded.every(boat=>!Routes.boatPosition(map,boat)));
});

test('an offshore boat can chart the same oblique channel that fits its manual steering', () => {
  const w=82,h=44,n=w*h;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n).fill(1),boatWater:new Uint8Array(n)};
  for(let x=6;x<70;x++){
    const y=Math.round(30-(x-10)*20/55);
    for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
      if(dx*dx+dy*dy>16)continue;
      const at=(y+dy)*w+x+dx;
      map.t[at]=4;
      map.boatWater[at]=3;
    }
  }
  const hull='offshore-boat', boat={id:1,hull};
  const open=(x,y)=>Routes.passable(map,x,y,hull);
  const step=(x,y,nx,ny)=>{
    const heading=[[3,4,5],[2,0,6],[1,0,7]][Math.sign(ny-y)+1][Math.sign(nx-x)+1];
    return Routes.skiffRouteStep(map,boat,x,y,nx,ny,heading,[]);
  };
  const cardinal=Navigation.create(w,h,open,step);
  const pilot=Navigation.create(w,h,open,step,{diagonal:true});
  for(const [start,end] of [[[10,30],[65,10]],[[65,10],[10,30]]]){
    assert.equal(cardinal.route(start,end),null);
    const course=pilot.route(start,end)?.path;
    assert.ok(course);
    assert.ok(course.slice(1).some(([x,y],i)=>x!==course[i][0]&&y!==course[i][1]));
    assert.ok(course.slice(1).every((at,i)=>step(...course[i],...at)));
  }
});

test('the Aldermoot survey requires separate berths, dry gate access and open-sea hull routes', () => {
  const w=900,h=790,n=w*h, tile=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),b:new Uint8Array(n),solid:new Uint8Array(n),
    boatWater:new Uint8Array(n),props:[],blds:[],sites:[],ents:[]};
  const dock=Boats.docks.find(entry=>entry.region===8);
  for(let y=730;y<=746;y++)for(let x=780;x<=838;x++){
    map.t[tile(x,y)]=4;
    map.boatWater[tile(x,y)]=1;
  }
  const ferry={x:790,y:734,spec:{length:8,beam:3}};
  const merchant={x:801,y:745,spec:{length:12,beam:4}};
  map.props.push({x:790,y:734,r:8,kind:'ship_ferry',berth:ferry},
    {x:801,y:745,r:8,kind:'ship_cog',berth:merchant},{x:850,y:745,r:8,kind:'pi_lookout'});
  map.ents.push({kind:'boatseller',r:8,x:dock.x,y:dock.y,dockId:dock.id});
  const survey={gate:[850,746],quay:[847,744],lighthouse:[850,745],ocean:[782,740],maxWalkTiles:8};
  map.t[tile(...survey.quay)]=3;
  const movement={open:(x,y)=>Routes.dry(map,x,y),step:()=>true};
  const result=ChannelAudit.inspectAldermoot(map,survey,movement);
  assert.ok(result.pass,JSON.stringify(result));
  assert.equal(result.walkLength,5);
  assert.deepEqual(result.reach.map(entry=>entry.hull),Boats.classes.map(boat=>boat.id));
  Object.assign(merchant,{x:791,y:734});
  assert.equal(ChannelAudit.inspectAldermoot(map,survey,movement).pass,false);
});

test('expanded harbours protect measured moorings without blocking water between them', () => {
  const [w,h]=Geography.size,n=w*h,tile=(x,y)=>y*w+x;
  const map={w,h,t:new Uint8Array(n),solid:new Uint8Array(n),b:new Uint8Array(n),
    reg:new Uint8Array(n),pal:[{liquid:'water'}],o:new Uint8Array(n),surface:new Uint8Array(n),
    keep:new Uint8Array(n),seen:new Uint8Array(n),occ:new Map(),bridgeWater:new Map(),
    props:[]};
  const [ox,oy]=Geography.fromTownSurvey(1,0,0);
  for(let y=943;y<=955;y++)for(let x=238;x<=277;x++)map.t[tile(ox+x,oy+y)]=4;
  for(const y of [943,955]){
    const berth={x:ox+254.5,y:oy+y+.5,spec:{length:4.75,beam:1.5},water:true};
    map.props.push({x:ox+257,y:oy+y,kind:'pi_rowboat',berth});
  }
  Routes.prepare(map);
  assert.equal(Routes.passable(map,ox+257,oy+943),false,'the moored hull still blocks water it occupies');
  assert.ok(Routes.passable(map,ox+266,oy+949),'the water between the two moorings stays connected');
  assert.ok(Routes.skiffRouteStep(map,{id:1,hull:'offshore-boat'},ox+255,oy+949,ox+256,oy+949,6,[]));
  delete map.bridgeWater;
  Routes.prepare(map);
  assert.equal(Routes.passable(map,ox+266,oy+949),false,'unexpanded maps retain their established route bounds');
});
