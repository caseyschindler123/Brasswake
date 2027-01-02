'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{runInNewContext}=require('node:vm');
const Boats=require('../../src/personal_boats'), Cargo=require('../../src/boat_cargo'), Routes=require('../../src/boat_routes');

function basin(){
  const w=36,h=32,size=w*h;
  const m={w,h,t:new Uint8Array(size),b:new Uint8Array(size),solid:new Uint8Array(size),
    waterBed:new Uint8Array(size),boatWater:new Uint8Array(size),bridgeWater:new Map(),riverNavigation:new Map()};
  for(let y=3;y<29;y++)for(let x=6;x<31;x++)m.t[y*w+x]=4,m.boatWater[y*w+x]=1;
  return m;
}
test('sailing receives the arrival cell for each turn without keeping a second path index',()=>{
  const seen=[];
  const route=require('../../src/world/navigation').create(4,3,
    (x,y)=>!y||x===3,(x,y,u,v,prior)=>{seen.push([x,y,prior]);return true;},{withApproach:true});
  assert.deepEqual(route.route([0,0],[3,2]).path,[[0,0],[1,0],[2,0],[3,0],[3,1],[3,2]]);
  assert.deepEqual(seen,[[0,0,-1],[1,0,0],[2,0,1],[3,0,2],[3,1,3]]);
});

test('whole hull paintings track all eight poses at scale and keep boots inside the deck in port and at sea',()=>{
  const source=readFileSync(require.resolve('../../src/scene_personal_boats'),'utf8');
  const harbour=readFileSync(require.resolve('../../src/scene_tallyport_harbour'),'utf8');
  const P={fx:14,fy:13},project=(x,y)=>[(x-y)*16,(x+y)*8];
  const calls=[];
  const context={P,T:16,PersonalBoats:Boats,tallyPlayerElevation:()=>0,tallyView:{project},
    HARBOUR_VESSELS:{pi_sailboat:{length:3.9,beam:1.25}},img:path=>calls.push(path)};
  const until=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
  const api=runInNewContext(until(source,'  const paintedHullRequests','  function skiffPlacement')+
    until(source,'  const fleetHelm','  function boatLayers')+
    '({hullRegistration,skiffHeading,hullPaintPath,requestHullPaint,fleetPilotContact,placeFleetPilot})',context);
  const checkFile=file=>{
    const bytes=readFileSync(require.resolve('../../art/'+file));
    assert.equal(bytes.toString('ascii',8,12),'WEBP',file);
    assert.equal(bytes.toString('ascii',12,16),'VP8X',file);
    assert.ok(bytes[20]&16,'alpha '+file);
  };
  const clear=(v,x,y)=>{
    const u=(v.mirror?1-x/v.width:x/v.width)*100;
    const i=v.rail.findIndex(([px])=>px>=u);
    if(i<=0)return false;
    const [a,b]=v.rail[i-1],[c,d]=v.rail[i];
    return y>0&&y/v.height*100<b+(d-b)*(u-a)/(c-a);
  };
  for(const {id,length,beam} of Boats.classes){
    calls.length=0;
    api.requestHullPaint(id);api.requestHullPaint(id);
    assert.equal(calls.length,6);
    const views=new Set();
    for(let heading=0;heading<8;heading++){
      const boat={x:P.fx,y:P.fy,hull:id,heading};
      const {dx,dy}=Routes.skiffPose(boat);
      assert.equal(api.skiffHeading(dx,dy),heading);
      const v=api.hullRegistration(id,heading);
      const file=api.hullPaintPath(id,v.bearing);
      assert.ok(calls.includes(file),file);
      checkFile(file);
      views.add(file+'/'+v.mirror);
      const width=16*([1,5].includes(heading)?length*Math.SQRT2:
        [3,7].includes(heading)?beam*Math.SQRT2:length+.36*beam);
      assert.equal(v.width,Math.ceil(width));
      for(const shift of [0,length/2-.48]){
        const [cx,cy]=project(P.fx+.5-dx*shift,P.fy+.5-dy*shift);
        const [x,y]=[cx+v.left,cy+v.top];
        const move=api.fleetPilotContact(id,v,x,y);
        const layer=[5,{},...project(P.fx+.5,P.fy+.5)];
        api.placeFleetPilot([layer],0,move);
        assert.equal(layer[0],5);
        for(const boot of [-1,1])assert.ok(clear(v,layer[2]-x+boot,layer[3]-y),file+' boot '+boot);
        if(id==='offshore-boat'&&heading===7)
          assert.ok(!clear(v,v.width/2,v.height*.53),'an uncorrected pilot disappears behind the cabin');
      }
    }
    assert.equal(views.size,8);
  }
  runInNewContext(until(harbour,'  function clearHarbourSlips','    const decks=')+'}\nclearHarbourSlips()',context);
  assert.equal(calls.at(-1),'fleet/coastal-skiff-4.webp');
  assert.equal(api.hullRegistration('tender',api.skiffHeading(1,0)).mirror,false);
  for(const id of ['marigold','camp','cog','ferry','tender','crossing'])checkFile('fleet/'+id+'.webp');
});

test('Marigold deck stations and harbour waterlines share one projected keel',()=>{
  const ship=readFileSync(require.resolve('../../src/scene_ship'),'utf8');
  const harbour=readFileSync(require.resolve('../../src/scene_tallyport_harbour'),'utf8');
  const {vesselPaint,vesselBounds,dimensions}=runInNewContext(
    ship.slice(ship.indexOf('  const SHIP_STATIONS'),ship.indexOf('  const shipGunwaleHeight'))+
    harbour.slice(harbour.indexOf('  const vesselPaint'),harbour.indexOf('  const deckClips'))+
    '({vesselPaint,vesselBounds,dimensions:marigoldHullDimensions()})',{T:16,TALLY_METRE:10});
  function contact(paint,spec,[x,y]){
    const r=vesselBounds(paint,spec),[cx,cy,w,h]=paint.crop;
    const dx=(x-cx)*r.width/w;
    return [r.left+dx,r.top+(y-cy)*r.height/h+r.shear*dx];
  }
  const spec={...dimensions,deck:0};
  for(const [row,x,y] of [[10,450,310],[18,796,478],[25,1096,625]]){
    const [u,v]=contact(vesselPaint.ship_three,spec,[x,y]),along=row+.5-4.05;
    assert.ok(Math.abs(u-16*along)<2&&Math.abs(v-8*along)<2,'mast on row '+row);
  }
  for(const [kind,length,beam] of [['ship_cog',19,5],['ship_cog',17,5],['ship_ferry',13,4]]){
    const hull=vesselPaint[kind],dimensions={length,beam,deck:0};
    const [u,v]=contact(hull,dimensions,hull.stern);
    assert.ok(Math.abs(u-16*length)<.01&&Math.abs(v-8*length)<.01,'stern '+kind);
  }
});

test('a cargo gangway lands on the actual pier even across a tile of open water',()=>{
  const source=readFileSync(require.resolve('../../src/scene_tallyport_harbour'),'utf8');
  const berth=runInNewContext(
    source.slice(source.indexOf('  const HARBOUR_VESSELS='),source.indexOf('  function harbourLine'))+
    '\nharbourVesselSite');
  const m=basin(),cargo={x:16,y:22,r:1,kind:'ship_cog'};
  const dock=24;
  m.t.fill(6,dock*m.w+6,dock*m.w+31);
  m.t.fill(6,(dock+1)*m.w+6,(dock+1)*m.w+31);
  const {gangway}=berth(cargo,m);
  assert.ok(gangway);
  assert.ok(gangway.y>dock+1,'clear the painted cargo hull at the waterline');
  assert.equal(m.t[Math.floor(gangway.y)*m.w+Math.floor(gangway.x)],6);
});

test('Aldermoot ferry ramp stays visible when the stern is outside the phone viewport',()=>{
  const source=readFileSync(require.resolve('../../src/scene_tallyport_harbour'),'utf8');
  let cameraX=0;
  const project=(x,y,z=0)=>[85-cameraX+(x-829.25-y+736.5)*16,150+(x-829.25+y-736.5)*8-13*z];
  const draw=runInNewContext(
    source.slice(source.indexOf('  function harbourSternRamp'),source.indexOf('  function reserveHarbourSternRamp'))+
    source.slice(source.indexOf('  const vesselPaint'))+'\ntallyHarbourVessel',
    {T:16,TALLY_METRE:13,HARBOUR_GANGWAY_WIDTH:.76,vw:170,vh:297,layerPixel:Math.round,
      tallyView:{project},worldPiece:()=>({}),img:()=>assert.fail('offscreen ship requested')});
  const site={x:811,y:738.5,spec:{length:13,beam:4,deck:.41,masts:[[.5]]},
    gangway:{x:829.25,y:736.5,stern:true}};
  const layers=[];
  draw(layers,{kind:'ship_ferry',berth:site});
  assert.equal(layers.length,1,'gangway reaches the ferryman');
  cameraX=150;
  draw(layers,{kind:'ship_ferry',berth:site});
  assert.equal(layers.length,1,'distant gangway stays culled');
});

test('smugglers’ painted deck hides its pier edging while exposed planks retain theirs',()=>{
  const edges=require('../../src/rendering/terrain_edges');
  const m={w:3,h:3,t:new Uint8Array(9).fill(4),campHull:new Set([4])};
  m.t[4]=6;
  let fills=0;
  const g={beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){fills++}};
  edges.paint(m,g,0,0,3,16,null,true);
  assert.equal(fills,0);
  m.campHull.clear();
  edges.paint(m,g,0,0,3,16,null,true);
  assert.ok(fills>0);
});

test('painted foam trails travel, clips a bank, fades while anchored and respects reduced motion',()=>{
  const source=readFileSync(require.resolve('../../src/scene_personal_boats'),'utf8');
  const world=basin(),P={moving:true},reduced={matches:false},boat={hull:'riverboat'};
  let now=100,paints=0,clips=0;
  const transforms=[];
  const context={world,P,running:true,matchMedia:()=>reduced,T:16,tallyView:null,
    sceneGroundPoint:()=>[0,0],performance:{now:()=>now},PersonalBoats:Boats,
    img:path=>{assert.equal(path,'g/boat-wake.webp');return {ok:true,im:'wake'};},
    boatPaintLayer:(list,depth,fn)=>list.push(fn)};
  const stamp=runInNewContext(source.slice(source.indexOf('  let sternTrail;'),
    source.indexOf('  function boatLayers('))+'\n sternLayer',context);
  function draw(x,y){
    const list=[];
    stamp(list,5,boat,x,y);
    for(const fn of list)fn({save(){},restore(){},beginPath(){},rect(){},globalAlpha:1,
      clip(rule){assert.equal(rule,'evenodd');clips++;},transform(...args){transforms.push(args);},
      drawImage(image){assert.equal(image,'wake');paints++;}});
  }
  draw(7,10);
  assert.equal(paints,0);
  now+=40;draw(7.15,10);
  assert.equal(clips,1);
  assert.equal(paints,1);
  assert.ok(transforms.at(-1)[2]<0&&transforms.at(-1)[4]<0);
  now+=40;draw(7.15,10.15);
  assert.ok(transforms.at(-1)[3]<0&&transforms.at(-1)[5]<0);
  const before=paints;
  boat.anchored=true;
  for(let i=0;i<5;i++){now+=200;draw(7.15,10.15);}
  assert.ok(paints>before);
  const after=paints;
  now+=50;draw(7.15,10.15);
  reduced.matches=true;boat.anchored=false;
  now+=40;draw(7.35,10.15);
  assert.equal(paints,after);
});

test('a narrowing warns before the bow reaches a closed channel and a plotted turn needs room',()=>{
  const m=basin(),boat={hull:'riverboat',x:12,y:16,heading:6,id:1,trip:{}};
  m.freshwater=new Set([16*m.w+17]);
  assert.equal(Routes.narrowing(m,boat,12,16,1,0,6),false);
  m.boatWater[16*m.w+17]=0;
  assert.ok(Routes.narrowing(m,boat,12,16,1,0,6));
  assert.equal(Routes.narrowing(m,boat,12,16,-1,0,2),false);
  const course=Routes.courseCheck(m,boat,[boat],[12,16],[17,16]);
  assert.equal(course(12,16,13,16,6),true);
  assert.equal(course(16,16,17,16,6),false);
});

test('dealer compares the vessel, paint and price before a separate load, water and purchase page',()=>{
  const {readOffer}=require('../../src/menu_activity_boats');
  const base={dock:Boats.docks[0],gold:0,countBerths:()=>1,formatWeight:n=>(n/1000000)+' kg'};
  const list=readOffer('boats.seller',base);
  assert.deepEqual(list.rows.map(r=>r.label),['Canoe','Skiff','Riverboat','Fishing lugger','Offshore boat']);
  assert.deepEqual(list.rows.map(r=>r.price),[250,600,2400,6000,14000]);
  assert.deepEqual(readOffer('boats.seller',{...base,charterOffered:true}).actions,[]);
  assert.equal(readOffer('boats.charter',{...base,charterOffered:true}),null);
  assert.equal(require('../../src/boat_charters').start,undefined);
  for(const r of list.rows){
    assert.deepEqual(Object.keys(r).sort(),['accessibleLabel','action','icon','label','price']);
    assert.equal(r.price,Boats.classOf(r.action.target).price);
    assert.equal(r.icon,'vessel-'+r.action.target);
    assert.equal(r.action.id,'boats.reviewHull');
    assert.ok(!r.action.reason);
    const hull=r.action.target,model=Boats.classOf(hull);
    const page=readOffer('boats.offer',{...base,hull});
    const ratings=Object.fromEntries(page.vessel.waters);
    assert.equal(Object.keys(ratings).length,10);
    assert.equal(ratings['Gorge pools'],['riverboat','canoe'].includes(hull)?'good':'closed');
    assert.equal(ratings.Rapids,hull==='riverboat'?'good':hull==='canoe'?'extreme':'closed');
    assert.equal(ratings['Exposed sea'],hull==='canoe'?'risk':'good');
    assert.equal(ratings['Rough sea'],hull==='canoe'?'extreme':hull==='riverboat'?'risk':'good');
    assert.equal(ratings['Outer swell'],hull==='offshore-boat'?'good':
      ['canoe','riverboat'].includes(hull)?'extreme':'risk');
    assert.equal(page.vessel.speed,model.seaSpeed||Boats.seaSpeed);
    assert.equal(page.vessel.riverSpeed,model.riverSpeed);
    assert.ok(page.vessel.capacity===(model.capacityGrams/1000)+' kg');
    assert.equal(page.actions[0].id,'boats.buy');
    assert.ok(page.actions[0].reason);
    assert.ok(readOffer('boats.offer',{...base,hull,gold:model.price,countBerths:()=>0}).actions[0].reason);
    assert.ok(!readOffer('boats.offer',{...base,hull,gold:model.price}).actions[0].reason);
  }
  assert.equal(readOffer('boats.offer',{...base,hull:'forged'}),null);
});
test('ordinary supplies stack in a landed hold without losing a partial load or replaying a selection',()=>{
  const {actor,a}=fleet();
  const transfer=(revision,count)=>Cargo.applyTransfer(actor,2,{boatId:a.id,from:'pack',to:'hold',revision,selection:{id:'bandages',count}});
  assert.ok(transfer(0,4).ok&&transfer(1,5).ok);
  assert.equal(transfer(1,5).ok,false);
  Boats.stow(a);actor.boats.active=null;
  const hold=Cargo.view(actor,2,a.id);
  assert.equal(hold.entries.length,1);
  assert.equal(hold.entries[0].count,9);
  assert.equal(hold.usedMg,270000);
  assert.ok(Cargo.applyTransfer(actor,2,{boatId:a.id,from:'hold',to:'pack',revision:2,selection:{id:hold.entries[0].id,count:3}}).ok);
  assert.equal(actor.bandages,994);
  assert.equal(Cargo.view(actor,2,a.id).entries[0].count,6);
});

test('a remote landing permits market sale from a personal hold only once and respects ownership and stale quotes',()=>{
  const {actor,a}=fleet();
  const records=require('../../src/fishing_records');
  const item={id:'fish-dock-perch',massMg:900000,catchId:'catch-1',boatId:a.id};
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{2:{stock:{'catch-1':item}}}};
  assert.equal(Cargo.marketCatches(actor,2).length,0);
  Boats.stow(a);actor.boats.active=null;
  assert.equal(records.stock(actor,2).length,0);
  assert.equal(Cargo.marketCatches(actor,1).length,0);
  for(const field of ['pending','packedFor','charter']){
    item[field]=true;assert.equal(Cargo.marketCatches(actor,2).length,0);delete item[field];
  }
  const [sale]=Cargo.marketCatches(actor,2),before=actor.gold;
  assert.equal(Cargo.sellCatch(actor,2,{...sale,holdRevision:55}),null);
  assert.equal(Cargo.sellCatch(actor,2,sale,0,0),null);
  assert.equal(item.boatId,a.id);
  const paid=Cargo.sellCatch(actor,2,sale,0,23);
  assert.ok(paid);
  assert.equal(actor.gold,before+23);
  assert.equal(Cargo.sellCatch(actor,2,sale,0,23),null);
  assert.equal(actor.gold,before+23);
  assert.equal(Cargo.view(actor,2,a.id).usedMg,0);
  assert.equal(Cargo.view(actor,2,a.id).revision,1);
});
test('loose cargo positions bind to current lots without saving transaction targets or empty slots',()=>{
  const ui=require('../../src/menu_activity_boats');
  const row=revision=>({cargoSide:'bank',id:JSON.stringify(['session','boats.cargoInspect',{id:'cargo-8',revision},revision])});
  const key=ui.cargoKey(row(4).id);
  assert.equal(key,'cargo-8');
  assert.equal(ui.cargoKey('forged'),null);
  const model=ui.holdInventory({boatId:2,saved:{'cargo-hold-2':[[key,.25,.63],['removed',.5,.5]]}},[row(5)]);
  const [group]=model.groups;
  assert.equal(group.loose,true);
  assert.ok(!group.fillVisible&&!group.capacity);
  assert.deepEqual(group.placement,[[row(5).id,.25,.63]]);
  assert.equal(ui.holdInventory({boatId:3},[row(5)]).groups[0].placement.length,0);
});

function fleet(){
  const actor={uid:'fixture',gold:24000,bandages:1000};
  for(const [i,hull] of ['riverboat','canoe'].entries()){
    actor.boats=Boats.purchase(actor,2,Boats.docks[0],[6,8+i*3,5,8+i*3],hull);
    Boats.stow(actor.boats.fleet.at(-1));
  }
  const [a,b]=actor.boats.fleet;
  assert.ok(Boats.embark(a,{x:14,y:16,heading:6,land:[5,16],fallback:[4,16]}));
  a.land=null;actor.boats.active=a.id;
  return {actor,a,b};
}

test('Fleet retains purchase IDs, cargo, unique fish and recovery when changing hull and reloading',()=>{
  const {actor,a,b}=fleet();
  const fish={id:'fish-dock-perch',massMg:900000,catchId:'catch-1',boatId:a.id};
  actor.fishingRecords={v:1,owner:actor.uid,worlds:{2:{stock:{'catch-1':fish}}}};
  for(const boat of [a,b])assert.ok(Cargo.applyTransfer(actor,2,{boatId:boat.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:5}}).ok);
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,1),false);
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,1),true);
  a.instability=.25;a.chopTime=1.5;
  assert.ok(Boats.embark(b,{x:14,y:16,heading:6,land:null},a));
  actor.boats.active=b.id;
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,1),false);
  assert.equal(fish.boatId,b.id);
  assert.equal(Cargo.view(actor,2,a.id).usedMg,0);
  const held=Cargo.view(actor,2,b.id);
  assert.equal(held.usedMg,1200000);
  assert.equal(new Set(held.entries.map(e=>e.id)).size,2);
  assert.equal(held.entries.length,2);
  assert.equal(held.entries.find(e=>e.ref.store==='bandages').count,10);
  assert.equal(held.entries.find(e=>e.ref.kind==='catch').id,fish.catchId);
  const restored=Boats.active(JSON.parse(JSON.stringify(actor)),2);
  assert.deepEqual(restored.trip.launch,[5,16]);
  assert.deepEqual([restored.instability,restored.chopTime],[.25,1.5]);
  assert.ok(Routes.boatPosition(basin(),restored));
  for(const forged of [{owner:'wrong'},{id:15},{world:1},{revision:-1},{fallback:[5,25]}])
    assert.equal(Boats.validTrip({...restored,trip:{...restored.trip,...forged}}),false);
  assert.equal(Routes.boatPosition(basin(),{...restored,trip:{...restored.trip,launch:[40,45],fallback:[41,45]}}),false);
  assert.equal(Boats.embark(a,{x:12,y:12,heading:5},{...b,trip:null}),false);
  assert.equal(Boats.active(actor,1),undefined);
  assert.equal(Boats.active({...actor,uid:'other'},2),undefined);
  assert.equal(Routes.repairFleet(basin(),actor.boats.fleet),false);
  assert.ok(a.stowed);
});
test('Fleet refuses active or pending catches, charters, overload and stale switches without touching the holds',()=>{
  const {actor,a,b}=fleet();
  actor.fishingCast={world:2,actor:actor.uid,active:{id:'cast-1',phase:'bite',readyAt:100}};
  assert.match(Cargo.switchProblem(actor,2,a,b),/fishing/);
  actor.fishingCast.salvage={destination:{world:2,owner:actor.uid,boatId:1},entries:[{id:'salvage'}]};
  delete actor.fishingCast.active;
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,0),false);
  delete actor.fishingCast;
  b.charterId='lease';
  assert.equal(Cargo.switchCargo(actor,2,a,b,0,0),false);
  delete b.charterId;
  assert.ok(Cargo.applyTransfer(actor,2,{boatId:a.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:900}}).ok);
  const saved=structuredClone(actor);
  assert.match(Cargo.switchProblem(actor,2,a,b),/heavy/);
  assert.equal(Cargo.switchCargo(actor,2,a,b,1,0),false);
  assert.deepEqual(actor,saved);
});
test('A bank needs reversible clearance, beam, draft, free slip, open ice and overhead room',()=>{
  const m=basin(),launch=(hull,fleet=[])=>Routes.bankLaunch(m,{id:1,hull},[5,16],fleet);
  for(const model of Boats.classes)assert.equal(launch(model.id).reason,undefined,model.id);
  const i=m.w*16+6;
  assert.match(launch('canoe',[{id:5,x:6,y:16,hull:'canoe'}]).reason,/occupied/);
  m.waterBed[i]=1;
  assert.match(launch('offshore-boat').reason,/deeper/);
  assert.equal(Routes.skiffRouteStep(m,{id:1,hull:'offshore-boat',x:6,y:16,trip:{}},6,16,7,16,6,[]),false);
  assert.ok(launch('canoe').land);
  m.hydrology={ice:new Map([[i,'stable']])};
  assert.match(launch('canoe').reason,/frozen/);
  delete m.hydrology;
  m.bridgeWater.set(i,1);
  assert.equal(Routes.passable(m,6,16,'canoe'),false);
  m.bridgeWater.clear();
  m.riverNavigation.set(i,{riverboatOnly:true});
  assert.equal(Routes.passable(m,6,16,'canoe'),false);
  assert.equal(Routes.passable(m,6,16,'riverboat'),true);
  m.riverNavigation.get(i).paddling=true;
  assert.equal(Routes.passable(m,6,16,'canoe'),true);
  assert.equal(Routes.passable(m,6,16,'fishing-lugger'),false);
  m.riverNavigation.clear();
  m.boatWater.fill(0);
  m.boatWater.fill(1,i,i+6);
  assert.match(launch('canoe').reason,/passage/);
  m.livingWaters=true;
  m.b[i+20]=7;
  m.pal=[];
  m.boatObstacles=new Set([i+20]);
  assert.equal(Routes.passable(m,26,16,'canoe'),false);
  m.boatObstacles.clear();
  m.pal[7]={liquid:'lava'};
  assert.equal(Routes.passable(m,26,16,'canoe'),false);
  m.pal[7]={};
  assert.ok(Routes.passable(m,26,16,'canoe'));
  assert.equal(Routes.passable(m,26,16,'riverboat'),false);
});
test('Capsize ends a trip once, stows with cargo and uses the dry fallback if the launch is occupied',()=>{
  const {actor,a}=fleet(),m=basin();
  assert.ok(Cargo.applyTransfer(actor,2,{boatId:a.id,revision:0,from:'pack',to:'hold',
    selection:{id:'bandages',count:11}}).ok);
  const source=readFileSync(require.resolve('../../src/scene_personal_boats'),'utf8');
  let saved=0,where;
  const {recover}=runInNewContext(source.slice(source.indexOf('  function bankSafe'),source.indexOf('  function fleetOffer'))+
    '\n({recover:recoverCapsizedBoat})',{world:m,BoatRoutes:Routes,PersonalBoats:Boats,playerBlocked:x=>x===5,
      landmarkStepClear:()=>true,playerMovementClear:()=>true,ownedHull:()=>Boats.active(actor,2),boatPlace:(x,y)=>where=[x,y],
      P:{},boatGuide:null,host:{boatOccupy:id=>actor.boats.active=id,boatSave:()=>saved++}});
  assert.ok(recover(a));
  assert.equal(recover(a),false);
  assert.deepEqual(where,[4,16]);assert.equal(saved,1);
  assert.equal(Cargo.view(actor,2,a.id).usedMg,330000);
  assert.equal(actor.gold,24000);
  assert.ok(a.stowed&&!a.trip);
});

test('hands-off helms turn downstream, leave the bank and yield to controls on river and canoe water',t=>{
  const Geography=require('../../src/geography'),Hydrology=require('../../src/hydrology');
  const atlas=Geography.selectWaters(true);
  t.after(()=>Geography.selectWaters(false));
  const [w,h]=Geography.size,world={w,h,t:new Uint8Array(w*h),b:new Uint8Array(w*h),
    solid:new Uint8Array(w*h),pal:[],freshwater:new Set(),livingWaters:true,boatWater:new Uint8Array(w*h),boatObstacles:new Set()};
  Geography.forEachFreshwater((x,y)=>{
    const i=y*w+x;world.t[i]=4;world.b[i]=12;world.freshwater.add(i);
  });
  Hydrology.prepare(world,atlas);
  for(const i of world.riverNavigation.keys())world.boatWater[i]=1;
  const pool=606*w+1031;
  assert.equal(Geography.freshwaterAt(1031,606).kind,'pool');
  assert.ok(Routes.passable(world,1031,606,'canoe'));
  assert.equal(Routes.passable(world,1031,606,'riverboat'),false);
  world.hydrology.ice.set(pool,'stable');
  assert.equal(Routes.passable(world,1031,606,'canoe'),false);
  world.hydrology.ice.clear();
  for(const [a,b] of [[1318,510],[1274,690],[1031,606]]){
    assert.ok(Routes.passable(world,a,b,'canoe'));
    assert.equal(Routes.passable(world,a,b,'coastal-skiff'),false);
  }
  const source=readFileSync(require.resolve('../../src/scene_personal_boats'),'utf8');
  const WaterLocomotion=runInNewContext(readFileSync(require.resolve('../../src/player/water_locomotion'),'utf8')+'\nWaterLocomotion',{Hydrology});
  for(const [hull,x,y,head,seconds,minimum] of [
    ['riverboat',1315,510,0,780,220],['riverboat',999,2077,0,245,74],
    ['canoe',1900,808,0,165,56],['canoe',716,590,6,160,54],
    ['canoe',1826,911,7,48,16],['canoe',1023,595,6,70,11]
  ]){
    const boat={id:1,x,y,hull,heading:head,trip:{}},P={x,y,fx:x,fy:y,path:[],boatId:1};
    const context={world,P,WaterLocomotion,Hydrology,PersonalBoats:Boats,BoatRoutes:Routes,
      Movement:require('../../src/player/movement'),MarketDrawbridge:require('../../src/world/market_drawbridge'),
      document:{hidden:false},running:true,locked:false,map:world,host:{},sailingFleet:()=>[boat],
      inputAvailable:()=>true,ownedHull:()=>boat,pilotRegion(){},dirOf:()=>0,D8:()=>4,
      pilotBlocked:(u,v)=>!Routes.passable(world,u,v,hull)};
    const tick=runInNewContext(source.slice(source.indexOf('  const pilotFlow='),source.indexOf('  function waterRoute('))+'\npilotStep',context);
    boat.anchored=true;tick(.1,null);
    assert.deepEqual([P.fx,P.fy,boat.heading],[x,y,head]);
    boat.anchored=false;context.host.boatCasting=()=>true;tick(.1,null);
    assert.deepEqual([P.fx,P.fy,boat.heading],[x,y,head]);
    context.host.boatCasting=()=>false;
    let travel=0,turns=0;
    for(let i=0;i<seconds*10;i++){
      const a=P.fx,b=P.fy,h=boat.heading;
      const v=Hydrology.currentAt(world,a+.5,b+.5);
      tick(.1,null);
      const d=Math.hypot(P.fx-a,P.fy-b);
      assert.ok(d<=Math.hypot(v.x,v.y)*.1+1e-8,'no motor assist');
      travel+=d;
      if(h!==boat.heading){
        assert.ok([1,7].includes((boat.heading-h+8)%8),'one bearing per turn');
        assert.equal(P.d8,boat.heading);turns++;
      }
    }
    assert.ok(travel>minimum,hull+' at '+[x,y]+' travelled '+travel);
    assert.ok(turns>0,'follow the bend from '+[x,y]+' to '+[P.x,P.y]);
    assert.ok(Routes.sailingSkiff(world,boat,P.fx,P.fy,boat.heading,[boat]));
    if(x===1023){
      assert.equal(Geography.freshwaterAt(P.x,P.y)?.kind,'pool');
      const at=[P.fx,P.fy];tick(.1,null);
      assert.deepEqual([P.fx,P.fy],at);
    }
    if(x===1315){
      const before=P.fy;tick(.1,[0,-1]);
      assert.ok(P.fy<before);assert.equal(boat.heading,4);
    }
  }
});
