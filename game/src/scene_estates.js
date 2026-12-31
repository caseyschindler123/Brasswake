  /* Houses, installations and farm squares claim only their physical sites. */
  function estateMap(m) {
    return m.estates ||= {building:new Map(),removed:new Map(),stalls:new Map(),treeClearance:new Map(),clearedTrees:new Map()};
  }
  const estateIndex = (m,key) => {
    const [x,y]=Estates.xy(key);
    return y*m.w+x;
  };
  function estateDoorOffset(h) {
    const registered=EstateArt.walkIn?.[h.blueprint];
    if(registered&&(h.layout===2||h.w===Estates.plan(h.blueprint)?.w))return registered.door;
    const fraction=EstateArt.legacyDoorFractions[h.blueprint];
    return fraction ? Math.min(h.w-1,Math.floor(h.w*fraction)) : h.w>>1;
  }
  function estatePlotOrigin(home) {
    return Estates.plotOrigin(home);
  }
  function fieldPlotMode() {
    if (map!==world || !P || P.venueFloor || P.venueSteps || P.boatId || GHOST ||
        !interactionAvailable() || !host.farmTool?.('hoe')) return null;
    return host.fieldPlotMode?.() || null;
  }
  function fieldPlotTarget(x,y,mode=fieldPlotMode(),existing=null) {
    if (!mode || !Number.isSafeInteger(x) || !Number.isSafeInteger(y)) return null;
    const cell = existing || {kind:'farmplot',x,y,fx:x,fy:y};
    if (!Number.isFinite(interactionDistance(cell))) return null;
    if (existing) {
      const intent=host.fieldPlotIntent?.(existing);
      return intent==='till' || intent==='plant' ? {x,y,entity:existing,intent} : null;
    }
    const home=mode.home && world.blds.find(building=>building.home?.id===mode.home.id)?.home;
    if (!home) return null;
    const quote=estateFits({kind:'plot',home,x,y});
    if (quote.why || !Number.isSafeInteger(mode.gold) || mode.gold<quote.price) return null;
    const [ox,oy]=estatePlotOrigin(home);
    return {x,y,hid:home.id,cell:Estates.cell(x-ox,y-oy),intent:'claim',price:quote.price};
  }
  function fieldPlotTargets(mode) {
    if (!mode) return [];
    const {reach}=InteractionRules;
    const existing=new Map();
    for(const e of world.ents){
      if(e.kind==='farmplot'&&Math.abs(e.x-P.fx)<=reach&&Math.abs(e.y-P.fy)<=reach)
        existing.set(Estates.cell(e.x,e.y),e);
    }
    const targets=[];
    for(let y=Math.ceil(P.fy-reach);y<=P.fy+reach;y++){
      for(let x=Math.ceil(P.fx-reach);x<=P.fx+reach;x++){
        const target=fieldPlotTarget(x,y,mode,existing.get(Estates.cell(x,y)));
        if (target) targets.push(target);
      }
    }
    return targets;
  }
  let fieldPlotHover=null;
  function drawFieldPlots(g) {
    const targets=fieldPlotTargets(fieldPlotMode());
    if(!targets.length)return;
    const hover=fieldPlotHover && tallyGroundTap(...fieldPlotHover).map(Math.floor);
    const elevated=(x,y)=>sceneGroundPoint(x,y,tallyView?regionalElevation(map,x-.5,y-.5):0);
    g.save();
    g.lineWidth=Math.max(.8,1.2/zoom);
    for(const {x,y} of targets){
      const active=hover?.[0]===x&&hover[1]===y;
      g.beginPath();
      const corners=[[x+.09,y+.09],[x+.91,y+.09],[x+.91,y+.91],[x+.09,y+.91]];
      g.moveTo(...elevated(...corners[0]));
      for(const corner of corners.slice(1))g.lineTo(...elevated(...corner));
      g.closePath();
      g.fillStyle=active?'#ecc88f80':'#6da25d33';
      g.strokeStyle=active?'#ffe7ad':'#b0db8e';
      g.fill();g.stroke();
    }
    g.restore();
  }
  function tapFieldPlot(wx,wy,body) {
    const mode=fieldPlotMode();
    if (!mode || body) return false;
    const x=Math.floor(wx),y=Math.floor(wy);
    const tile=world.ents.find(e=>e.kind==='farmplot'&&e.x===x&&e.y===y);
    const target=fieldPlotTarget(x,y,mode,tile);
    if(target?.entity){interactNear(target.entity);return true;}
    if(target){clearSceneControls();P.dg=null;host.workFieldPlot?.(target);return true;}
    // A failed tap on bare ground while placing a plot must not fall
    // through to a nearby actor through the ordinary contact-radius search.
    return !!mode.home && !tile;
  }
  function validateFieldClaim(x,y) {
    const target=fieldPlotTarget(x,y);
    return target?.intent==='claim' ? target : null;
  }
  function tapFieldAnimal(px,py) {
    if(!host.farmTool?.('crook'))return false;
    const x=cam.x+px/zoom,y=cam.y+py/zoom;
    let target=null, front=-Infinity;
    for(const e of sceneEntities()){
      if((e.kind!=='farmwild'&&!combatEntity(e))||!visibleTarget(e)||!e.rendered)continue;
      const r=e.rendered, left=r.leftX??r.left, right=r.rightX??r.right, bottom=r.bottomY??r.bottom;
      if(![left,right,r.topY,bottom].every(Number.isFinite)||bottom<front||x<left||x>right||y<r.topY||y>bottom)continue;
      target=e;front=bottom;
    }
    if(target?.kind!=='farmwild'||!Number.isFinite(interactionDistance(target)))return false;
    interactNear(target);
    return true;
  }
  function estateFits(g,restoring=false) {
    if(!world||map!==world&&!restoring)return {why:'inside'};
    const m=world,{kind,x,y,home,blueprint}=g;
    const house=['house','upgrade','relocate'].includes(kind);
    const moving=kind==='relocate';
    if(!Number.isSafeInteger(x)||!Number.isSafeInteger(y)||house&&!blueprint||
       !house&&(!home||kind!=='stall'&&kind!=='plot'))return {why:'ground'};

    if(moving&&!g.assetShift){
      const ax=blueprint.w-home.w,ay=blueprint.h-home.h;
      const shifts=[[0,0],[ax,0],[0,ay],[-ax,0],[0,-ay],[ax,ay],[ax,-ay],[-ax,ay],[-ax,-ay]];
      for(const sx of [0,ax,-ax,ax+1,-ax-1])for(const sy of [0,ay,-ay,ay+1,-ay-1])
        if(Math.abs(sx)>ax||Math.abs(sy)>ay)shifts.push([sx,sy]);
      let first;
      for(const assetShift of shifts){
        const quote=estateFits({...g,assetShift},restoring);
        first??=quote;
        if(!quote.why)return {...quote,assetShift};
      }
      return first;
    }

    const cells=Estates.rect(x,y,house?blueprint.w:kind==='stall'?2:1,house?blueprint.h:kind==='stall'?3:1);
    const footprint=new Set(cells), farms=host.farmParcels?.()||{};
    const [sx,sy]=g.assetShift||[0,0];
    const claims=new Set(), approaches=new Set(), translated=[];
    const own=m.blds.find(b=>b.home?.id===home?.id&&b.home)?.home;
    const paidClearance=new Set(kind==='upgrade'&&own?Object.values(own.cleared||{}).map(object=>object.key):[]);
    const houses=m.blds.flatMap(b=>b.home?[b.home]:[]);
    if(restoring&&moving&&home&&!own)houses.push(home);
    for(const h of houses){
      const isOwn=h.id===(own||home)?.id;
      if(!isOwn||!house){
        for(const key of Estates.rect(h.x,h.y,h.w,h.h))claims.add(key);
        approaches.add(Estates.cell(h.x+estateDoorOffset(h),h.y+h.h));
      }
      const [ox,oy]=estatePlotOrigin(h);
      for(const local of Object.keys(farms[h.id]?.tiles||{})){
        const [u,v]=Estates.xy(local),px=ox+u,py=oy+v;
        if(isOwn&&moving)translated.push({key:Estates.cell(px+x-h.x+sx,py+y-h.y+sy)});
        else claims.add(Estates.cell(px,py));
      }
      for(const stall of Object.values(h.stalls||{})){
        if(isOwn&&moving){
          const px=stall.x+x-h.x+sx,py=stall.y+y-h.y+sy;
          for(const key of Estates.rect(px,py,2,3))translated.push({key});
          translated.push({key:Estates.cell(px,py+3),approach:true});
        }else{
          for(const key of Estates.rect(stall.x,stall.y,2,3))claims.add(key);
          approaches.add(Estates.cell(stall.x,stall.y+3));
        }
      }
    }
    const futureHome=house?{x,y,w:blueprint.w,h:blueprint.h,blueprint:blueprint.id,layout:2}:home;
    const entrance=house?Estates.cell(x+estateDoorOffset(futureHome),y+blueprint.h)
      :kind==='stall'?Estates.cell(x,y+3):null;
    const objects=new Map();
    const errors=[];
    function read(key,{approach=false,clearance=false}={}){
      const [wx,wy]=Estates.xy(key);
      if(wx<2||wy<2||wx>=m.w-2||wy>=m.h-2)return 'edge';
      const index=wy*m.w+wx;
      if(!restoring&&m.blackwake?.housingCells.has(index)&&!host.blackwakeKnown?.())return 'ground';
      if(Geography.inTown(wx,wy,4)||m.townPublic?.[index]||
         m.districts.some(d=>wx>=d.box[0]&&wx<=d.box[2]&&wy>=d.box[1]&&wy<=d.box[3]))return 'town';
      if(claims.has(key)||!approach&&approaches.has(key))return 'occupied';
      const oldBuilding=estateMap(m).building.get(index);
      const ownFoundation=kind==='upgrade'&&!!own&&oldBuilding?.home.id===own.id;
      const ownDoor=kind==='upgrade'&&key===Estates.cell(home.x+estateDoorOffset(home),home.y+home.h);
      const marsh=m.b[index]===2&&m.gk?.[index]===1;
      const scenery=m.o[index];
      const object=scenery>0&&scenery<7?{id:key+':'+scenery,key,scenery,type:scenery<4?'tree':'rock'}:null;
      if(m.t[index]>1||marsh||m.keep[index]||m.doorApproaches?.has(index)&&!ownDoor||
         !m.seen[index]&&!object&&!ownFoundation&&!paidClearance.has(key))return 'ground';
      if(m.solid[index]&&!object&&!ownFoundation||m.occ.has(index))return 'occupied';
      if(!approach&&!clearance&&!restoring&&kind!=='plot'&&P?.x===wx&&P.y===wy)return 'you';
      if(object){
        if(kind==='plot'||approach&&!house)return 'ground';
        objects.set(object.id,object);
      }
      return null;
    }
    const probe=(key,opts,reason=null)=>{
      const found=read(key,opts);
      if(found)errors.push({key,why:reason||found});
    };
    for(const key of cells)probe(key);
    if(entrance)probe(entrance,{approach:true},'path');
    if(house&&!restoring)for(const key of Estates.setback(x,y,blueprint.w,blueprint.h)){
      if(key!==entrance)probe(key,{approach:true,clearance:true},'setback');
    }
    const occupiedAfter=new Set(cells);
    for(const {key,approach} of translated){
      if(occupiedAfter.has(key)||key===entrance)errors.push({key,why:'occupied'});
      else probe(key,{approach},approach?'path':null);
      if(!approach)occupiedAfter.add(key);
    }
    if(entrance&&!Estates.neighbors(entrance).some(key=>{
      if(occupiedAfter.has(key))return false;
      const i=estateIndex(m,key);
      return m.seen[i]&&!m.solid[i]&&m.t[i]<=1;
    }))errors.push({key:entrance,why:'path'});
    const base=kind==='stall'?Estates.prices.stall:kind==='plot'?Farm.tillPrice:
      kind==='upgrade'?blueprint.price-Estates.plan(home.blueprint).price:0;
    return {why:errors[0]?.why||null,errors,cells,entrance,objects:[...objects.values()],
      price:moving?0:base+objects.size*Estates.prices.clearance};
  }

  function shorelineEstateNeedsMove(m,h,x0=h?.x,y0=h?.y) {
    if(!h||!Number.isInteger(h.x)||!Number.isInteger(h.y)||!Number.isInteger(h.w)||!Number.isInteger(h.h))return false;
    const dx=x0-h.x,dy=y0-h.y;
    const submerged=(x,y)=>{
      x+=dx;y+=dy;
      const i=y*m.w+x;
      // Include new public foundations in the existing whole-estate recovery.
      // Move the house, stalls and crops together, using the same saved offset.
      return m.pilgrimageLotCells?.has(i)||m.pilgrimageSiteCells?.has(i)||
        m.t[i]===4||m.regionalWaterUnder?.has(i)||m.freshwater?.has(i)||
        m.freshwaterLandworks?.has(i)||!!Geography.lakeIslandAt(x,y);
    };
    for(let y=h.y-1;y<=h.y+h.h;y++)for(let x=h.x-1;x<=h.x+h.w;x++)
      if(submerged(x,y))return true;
    for(const stall of Object.values(h.stalls||{})){
      for(let y=stall.y;y<=stall.y+3;y++)for(let x=stall.x;x<stall.x+2;x++)if(submerged(x,y))return true;
    }
    const [x,y]=estatePlotOrigin(h);
    return Object.keys(host.farmParcels?.()?.[h.id]?.tiles||{}).some(key=>{
      const [dx,dy]=Estates.xy(key);
      return submerged(x+dx,y+dy);
    });
  }

  function relocateShorelineEstate(m,h) {
    const plan=Estates.plan(h.blueprint),blueprint={...plan,w:h.w,h:h.h};
    const origin=[h.x,h.y], region=h.r||Geography.region(...origin), landmass=Geography.landmass(...origin);
    let quote;
    const usable=(x,y)=>{
      if((landmass&&Geography.landmass(x,y)!==landmass)||shorelineEstateNeedsMove(m,h,x,y))return false;
      quote=estateFits({kind:'relocate',blueprint,home:h,x,y,assetShift:[0,0]},true);
      return !quote.why;
    };
    const at=shorelineRing(m,origin,(x,y)=>Geography.region(x,y)===region&&usable(x,y))
      ||shorelineRing(m,origin,usable,260);
    if(!at)return null;
    const [dx,dy]=[at[0]-h.x,at[1]-h.y];
    for(const stall of Object.values(h.stalls||{})){
      stall.x+=dx;
      stall.y+=dy;
    }
    h.cleared=Object.fromEntries(quote.objects.map(o=>[o.id,{key:o.key,scenery:o.scenery}]));
    [h.x,h.y]=at;
    return [origin,[dx,dy]];
  }

  function estateReserveFoundation(m,b) {
    const state=estateMap(m),footprint=state.building;
    const clear=(i,key)=>{
      if(!m.o[i])return;
      (b.coveredScenery||=[]).push({i,object:m.o[i],forest:m.fo[i],solid:m.solid[i]});
      m.o[i]=0;m.fo[i]=0;m.solid[i]=0;
      estateRedraw(m,key);
    };
    for(const key of Estates.rect(b.x,b.y,b.w,b.h)){
      const i=estateIndex(m,key);
      footprint.set(i,b);
      clear(i,key);
    }
    if(Estates.plan(b.home.blueprint)?.style!==2)return;
    b.treeClearance=Estates.setback(b.x,b.y,b.w,b.h).map(key=>estateIndex(m,key));
    for(const i of b.treeClearance){
      state.treeClearance.set(i,(state.treeClearance.get(i)||0)+1);
      if(m.o[i]<1||m.o[i]>3)continue;
      state.clearedTrees.set(i,{object:m.o[i],forest:m.fo[i],solid:m.solid[i]});
      m.o[i]=0;m.fo[i]=0;m.solid[i]=0;
      estateRedraw(m,Estates.cell(i%m.w,Math.floor(i/m.w)));
    }
  }
  function estateReleaseScenery(m,b) {
    const {treeClearance,clearedTrees}=estateMap(m);
    for(const i of b.treeClearance||[]){
      const count=treeClearance.get(i)-1;
      if(count){treeClearance.set(i,count);continue;}
      treeClearance.delete(i);
      const previous=clearedTrees.get(i);
      if(!previous)continue;
      clearedTrees.delete(i);
      if(estateMap(m).building.has(i))continue;
      m.o[i]=previous.object;m.fo[i]=previous.forest;m.solid[i]=previous.solid;
      estateRedraw(m,Estates.cell(i%m.w,Math.floor(i/m.w)));
    }
    for(const {i,object,forest,solid} of b.coveredScenery||[]){
      m.o[i]=object;m.fo[i]=forest;m.solid[i]=solid;
      estateRedraw(m,Estates.cell(i%m.w,Math.floor(i/m.w)));
    }
  }
  function estateRemoveScenery(m, home) {
    const state=estateMap(m);
    for(const {key,scenery} of Object.values(home.cleared||{})) {
      const i=estateIndex(m,key);
      if(m.o[i]!==scenery)continue;
      state.removed.set(i,{scenery,forest:m.fo[i],solid:m.solid[i]});
      m.o[i]=0;
      m.fo[i]=0;
      m.solid[i]=0;
      estateRedraw(m,key);
    }
  }
  function estateRedraw(m,key) {
    const [x,y]=Estates.xy(key), id=Math.floor(x/CS)+1000*Math.floor(y/CS), canvas=m.chunks.get(id);
    if(canvas){canvas.width=canvas.height=0;m.chunks.delete(id);}
  }
  function estateAddInstallations(m,h) {
    const state=estateMap(m);
    for(const stall of Object.values(h.stalls||{})){
      state.stalls.set(stall.id,{...stall,home:h.id});
      const prior=new Map();
      for(const key of Estates.rect(stall.x,stall.y,2,3)){
        const i=estateIndex(m,key);
        prior.set(i,m.solid[i]);
        m.solid[i]=1;
      }
      state.stalls.get(stall.id).prior=prior;
      addEnt(m,{kind:'estatestall',solid:0,homeId:h.id,stallId:stall.id,x:stall.x,y:stall.y+3,r:m.reg[estateIndex(m,Estates.cell(stall.x,stall.y))],
        name:'Stable stall',sub:'Tended animals'});
    }
  }
  function estateDropInstallations(m,h) {
    const state=estateMap(m);
    for(const {id} of Object.values(h.stalls||{})){
      const stall=state.stalls.get(id);
      if(stall?.home!==h.id)continue;
      state.stalls.delete(id);
      for(const [index,solid] of stall.prior)m.solid[index]=solid;
    }
    m.ents=m.ents.filter(e=>e.homeId!==h.id||e.kind!=='estatestall'&&e.kind!=='estateanimal');
  }
  function estateSyncAnimals(m) {
    if(!m?.estates)return;
    const animals=host.estateAnimals?.()||{};
    const visible=new Map(Object.entries(animals).filter(([,a])=>a.stall&&!a.rider));
    m.ents=m.ents.filter(e=>{
      if(e.kind!=='estateanimal')return true;
      const a=visible.get(e.animalId);
      if(!a||e.stallId!==a.stall)return false;
      e.name=a.name;visible.delete(e.animalId);return true;
    });
    for(const [id,a] of visible){
      const stall=m.estates.stalls.get(a.stall), species=Farm.animals[a.species];
      if(!stall||!species)continue;
      const i=stall.y*m.w+stall.x;
      addEnt(m,{kind:'estateanimal',solid:0,animalId:id,stallId:a.stall,homeId:stall.home,species:a.species,
        sprite:species.sprite,tpl:species.sprite,x:stall.x,y:stall.y+2,ax:.5,ay:-.63,dir:'s',r:m.reg[i],name:a.name,sub:'Your stable'});
    }
  }
  function estateBuilding(m,b) {
    const {home:h}=b, design=Estates.plan(h.blueprint);
    const id='estate:'+h.id;
    const door={side:'south',offset:estateDoorOffset(h)};
    const registered=EstateArt.walkIn?.[h.blueprint];
    const foundation=registered&&LandmarkFootprints.compileTrace(registered.trace);
    b.walkInEstate=true;
    b.estateStyle=design.style;
    b.householdStructure=Estates.structure(design,b.w,b.h);
    b.householdEntry=Estates.entryProfile(design);
    worldBuilding(m,b,{id:id+':0',name:h.name,estate:true,shape:'rect',doors:[door],foundation,
      diagram:estateFloorPlan(h,design,0)});
    estateFurnish(m,b,design,0);
    if(!h.furnishings||h.furnishings.legacyFit){
      const chest={x:h.x+1,y:h.y+1};
      addEnt(m,{...chest,kind:'estateinterior',action:'manage',name:'Household chest',
        solid:0,r:b.r,hid:h.id,homeId:h.id,furnishingAnchor:true});
    }
    const stairs=[];
    for(let floor=1;floor<design.floors;floor++){
      const y=h.y+h.h-3;
      const fit=estateStairFit(b,design,floor,y);
      const x=fit?.x??h.x+h.w-2-(floor-1)*2;
      const stair={x,y}, street=[x,y+1], landing=[x,y-1];
      const v={id:id+':'+floor,floor,type:'estate',name:h.name,r:h.r,building:b,
        parent:stairs.at(-1)||null,stair,street,landing,stairEdges:fit?.edges};
      stairs.push(v);
      m.venues.set(v.id,v);
      m.venueStairs.set(y*m.w+x,v);
      if(fit)m.wideVenueStairs.set(y*m.w+x-fit.side,[v]);
    }
    b.estateStairs=stairs;
    if(design.floors>1)m.solid[stairs[0].stair.y*m.w+stairs[0].stair.x]=0;
  }
  function estateStairFit(b,design,floor,y){
    const home=b.home,{w,h}=b,side=floor===1?1:-1;
    const x=side>0?w-2:1;
    const levels=[floor-1,floor];
    for(const level of levels){
      const plan=level===0?b.plan:Buildings.compile({id:b.plan.id+'-fit',w,h,
        diagram:estateFloorPlan(home,design,level),doors:[]});
      const stock=!home.furnishings||home.furnishings.legacyFit?estateFurniture(w,h,design,level):[];
      for(const yy of [y-b.y-1,y-b.y,y-b.y+1]){
        if(plan.tiles[yy*w+x+side]!==Buildings.WALL)return null;
        for(const xx of [x,x-side]){
          if(plan.tiles[yy*w+xx]!==Buildings.FLOOR||
            stock.some(([piece,fx,fy])=>piece!=='rug'&&Math.floor(fx)===xx&&Math.floor(fy)===yy)||
            householdBlocked(home,level,xx,yy))return null;
          if(b.foundation&&!LandmarkFootprints.footClear(b.foundation,xx,yy,xx,yy,Movement.radius,true))return null;
        }
      }
    }
    const wall=b.x+x+side*.5,aisle=wall-side*1.6;
    return {x:b.x+x,side,edges:[Math.min(wall,aisle),Math.max(wall,aisle)]};
  }

  function estatePartitions({w,h,tier},floor) {
    if(tier==='cottage'||tier==='castle')return undefined;
    const partition=new Set();
    if(tier==='homestead'){
      for(const y of [1,3])partition.add(3+y*w);
    }else{
      for(const x of [1,2,4,5])partition.add(x+Math.floor(h/2)*w);
      if(tier==='manor'&&floor>0)for(let y=1;y<3;y++)partition.add(6+y*w);
    }
    return Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>partition.has(y*w+x)?'#':'.').join(''));
  }
  function estateFurniture(w,h,design,floor) {
    const center=Math.floor(w/2)+.5;
    const pieces=floor>0?[
      ['bed',1.55,2.6],['bed',w-1.75,2.6],['shelf',center,1.7],
      ['rtable',center,h/2],['rug',center,h-1.8],
    ]:design.floors===1?[
      ['chest',1.5,1.8],['bed',1.55,h-1.15],['rtable',w-1.55,2.75],
      ...(w>5?[['stool',w-2.6,3.1],['rug',center,h-1.4],['shelf',w-1.7,1.65]]:[]),
    ]:[
      ['chest',1.5,1.8],['shelf',2.7,1.65],['rug',center,h-1.4],
      ['rtable',design.tier==='castle'?w-2.2:center-1.5,3],
      ['stool',design.tier==='castle'?w-3.25:center-2.5,3.15],
      ['bench',1.6,h-1.3],
    ];
    if(design.tier==='castle'&&floor===0){
      pieces.push(['rug',center,h/2],['rtable',center,3.1]);
      for(const x of [center-3,center+3])pieces.push(['bench',x,h/2],['bench',x,h/2+2]);
    }
    return pieces;
  }
  function estateFloorPlan(home,design,floor){
    if(home.householdLayout!==1)return estatePartitions(design,floor);
    const {w,h}=home;
    const fixtures=!home.furnishings||home.furnishings.legacyFit?estateFurniture(w,h,design,floor):[];
    const reserved=fixtures.map(([,x,y])=>[x,y]);
    const obstacles=fixtures.filter(([piece])=>piece!=='rug').map(([,x,y])=>[x,y]);
    reserved.push([1,1],[estateDoorOffset(home),h-2]);
    for(const x of [w-2,w-4])for(const y of [h-4,h-3,h-2])reserved.push([x,y]);
    const entry=floor?[w-2-(floor-1)*2,h-4]:[estateDoorOffset(home),h-2];
    return Estates.roomLayout(design,w,h,floor,reserved,obstacles,entry);
  }
  function estateFurnish(m,b,design,floor) {
    const {w,h}=b;
    const household=b.household||b.home;
    const fitted=(household?.furnishings&&!household.furnishings.legacyFit?[]:estateFurniture(w,h,design,floor))
      .filter(([,x,y])=>b.plan.tiles[Math.floor(y)*w+Math.floor(x)]===Buildings.FLOOR);
    b.furniture=fitted.map(([piece,x,y])=>({p:'f'+design.style+'_'+piece,x,y}));
    for(const [piece,x,y] of fitted){
      if(piece==='rug')continue;
      const i=(b.y+Math.floor(y))*m.w+b.x+Math.floor(x);
      reserveFloorFurniture(m,b,i);
    }
  }
  function registerLegacyHouseholdSolids(room,add){
    const sizes={rtable:[.83,.65],stool:[.42,.32],bench:[.93,.49],
      shelf:[.91,.45],bed:[.69,1.25],chest:[.78,.51]};
    for(const {p,x,y} of room.furniture||[]){
      const size=sizes[p.replace(/^f\d+_/,'')];
      if(!size)continue;
      const [width,depth]=size;
      add(floorRectangle(x-width/2,y-depth,width,depth));
    }
  }
  function estateUpper(v) {
    const {building:b,landing,stair}=v, {w,h,r}=b, n=w*h;
    const m={w,h,r,venue:v,t:new Uint8Array(n),solid:new Uint8Array(n),keep:new Uint8Array(n),
      o:new Uint8Array(n),b:new Uint8Array(n),reg:new Uint8Array(n),occ:new Map(),ents:[],blds:[]};
    const upper={x:0,y:0,w,h,r,slot:'upper',by:h*T-1,estateUpper:true,estateStyle:b.estateStyle,household:b.home};
    worldBuilding(m,upper,{id:v.id+'-room',doors:[],name:v.name,foundation:b.foundation,
      diagram:estateFloorPlan(b.home,Estates.plan(b.home.blueprint),v.floor)});
    upper.indoor=true;
    m.blds.push(upper);
    m.entry=[landing[0]-b.x,landing[1]-b.y];
    m.solid[(stair.y-b.y)*w+stair.x-b.x]=1;
    estateFurnish(m,upper,Estates.plan(b.home.blueprint),v.floor);
    m.solid[(landing[1]-b.y)*w+landing[0]-b.x]=0;
    return m;
  }
  function estateRoom(h,floor) {
    const blueprint=Estates.plan(h.blueprint)||(!h.blueprint?{floors:1,style:h.r}:null);
    if(!blueprint||floor<0||floor>=blueprint.floors)return null;
    const r=blueprint.style,w=h.w+4,height=h.h+4,n=w*height;
    const m={w,h:height,r,estateRoom:{id:h.id,floor,name:h.name,home:h},venue:{name:h.name},t:new Uint8Array(n).fill(1),
      b:new Uint8Array(n).fill(r),reg:new Uint8Array(n).fill(h.r),solid:new Uint8Array(n).fill(1),
      keep:new Uint8Array(n),o:new Uint8Array(n),occ:new Map(),pal:[],chunks:new Map(),ents:[],
      props:[],blds:[],lights:[],terr:[],dungeon:false};
    m.pal[r]={...BIO[r],amb:0,fx:null,liquid:'none'};
    const b={x:0,y:0,w,h:height,r,slot:'home',by:height*T-1,indoor:true,inside:true,fa:0};
    worldBuilding(m,b,{id:'estate-room-'+h.id+'-'+floor,name:h.name,shape:'rect'});
    b.indoor=true;b.inside=true;b.fa=0;b.room.fl='floor';m.blds.push(b);
    for(let j=0;j<n;j++)m.solid[j]=[Buildings.FLOOR,Buildings.COURT].includes(b.plan.tiles[j])?0:1;
    m.mini=mk(w,height);
    const mini=m.mini.getContext('2d');
    for(let y=0;y<height;y++)for(let x=0;x<w;x++){
      mini.fillStyle=m.solid[y*w+x]?'#44372e':'#a3855f';
      mini.fillRect(x,y,1,1);
    }
    const open=(x,y)=>x>0&&x<w-1&&y>0&&y<height-1&&!m.solid[y*w+x];
    const center=w>>1,bottom=height-2;
    m.entry=[center,bottom];
    const controls=[
      {kind:'estateinterior',x:center,y:bottom,action:'leave',name:floor?'Stairs down':'Exit house'},
      {kind:'estateinterior',x:w-2,y:2,action:'above',name:'Stairs up'},
      {kind:'estateinterior',x:2,y:2,action:'manage',name:floor?'Household furnishings':'Household chest'},
    ];
    for(const e of controls){
      if(e.action==='above'&&floor+1>=blueprint.floors || !open(e.x,e.y) ||
        e.action==='manage'&&h.furnishings&&!h.furnishings.legacyFit)continue;
      addEnt(m,{...e,solid:0,r,homeId:h.id,ok:e.action==='manage'?'chest':'stairs'});
    }
    const wide=blueprint.floors>1;
    const fittings=floor===2?[
      ['shelf',1.7,1.8],['shelf',w-2,1.8],['rtable',center-.6,3.4],
      ['stool',center+1.3,3.7],['rug',center+.5,bottom-1],['chest',w-2,bottom-1],
    ]:floor===1?[
      ['bed',1.6,3.4],['bed',w-2,3.5],['shelf',2.1,2.2],['chest',w-2.4,bottom-1],
      ['rug',center+.5,bottom-1],['rtable',2.4,bottom-2],['stool',3.4,bottom-2],
    ]:[
      ['chest',2.3,2.5],['rtable',w-2.5,4.5],['stool',Math.max(w-3.2,center+1),4.9],['rug',center+.5,bottom-1],
      ...(wide?[['shelf',1.8,1.9],['bench',2.2,height/2],['bench',w-2.3,height/2],
        ['rtable',center+.5,3.1],['stool',center-1.3,3.6],['stool',center+1.8,3.6]]:[['bed',1.6,4.6]]),
    ];
    if(!h.furnishings||h.furnishings.legacyFit)
      venueFit(b,fittings.filter(([,x,y])=>b.plan.tiles[Math.floor(y)*w+Math.floor(x)]===Buildings.FLOOR));
    return m;
  }
  function enterEstate(h,floor=0,at=null) {
    const building=world?.blds.find(b=>b.home?.id===h.id);
    if(building?.walkInEstate){
      const upper=floor>0?building.estateStairs[floor-1]:null;
      if(floor<0||floor>0&&!upper)return false;
      const back=homeDoor(h.id);
      const door=building.plan.doors[0].inside;
      const fallback=upper?.landing||[h.x+door.x,h.y+door.y];
      const x=h.x+(at?.[0]??-1), y=h.y+(at?.[1]??-1);
      const valid=at&&Number.isInteger(x)&&Number.isInteger(y)&&
        (upper?!venueCollision(upper,x,y).solid:Buildings.walkable(building.plan,x-h.x,y-h.y))&&
        householdCanStand(h,floor,x-h.x+.5,y-h.y+.5)&&
        !buildingFloorHit(world,upper,x,y,x,y,Movement.radius);
      go(world,...back);
      P.venueFloor=upper;
      [P.x,P.y]=[P.fx,P.fy]=valid?[x,y]:fallback;
      host.venueChanged?.();
      return true;
    }
    const m=estateRoom(h,floor);
    if(!m)return false;
    const [x,y]=at||m.entry;
    const valid=Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<m.w-1&&y<m.h-1&&
      !m.solid[y*m.w+x]&&householdCanStand(h,floor,x+.5,y+15/16)&&
      !buildingFloorHit(m,null,x,y,x,y,Movement.radius);
    go(m,...(valid?[x,y]:m.entry));
    host.venueChanged?.();
    return true;
  }
  let householdPreviewPiece=null;
  const householdShapes={
    table:[.94,.77],desk:[1.35,.76],shelf:[.9,.53],bed:[.8,1.51],
    bench:[1.45,.63],chair:[.63,.63],stool:[.54,.54],chest:[.85,.61],basket:[.55,.55],
    rug:[1.29,1.10],frame:[.77,.09],rack:[.94,.09],stand:[.68,.53],
  };
  const householdSize=piece=>householdShapes[piece.shape]||(piece.shape==='weapon'?[.94,.25]:piece.shape==='cup'?[.16,.16]:[.38,.38]);
  const householdDescriptorIds={table:'dining-table',desk:'drafting-desk',shelf:'wall-bookcase',chair:'chair',
    frame:'map',cup:'cup',food:'meal',produce:'meal',scroll:'book-open'};
  const householdDescriptor=piece=>householdDescriptorIds[piece.shape]||(!Object.hasOwn(householdShapes,piece.shape)&&(
    piece.shape==='weapon'?'display-long':['armor','shield','cloak'].includes(piece.shape)?'display-wide':
      ['key','bottle','ring','charm','relic'].includes(piece.shape)?'display-small':'display-medium'));
  function householdSurfaces(piece){
    const descriptor=BW_FURNISHINGS.get(householdDescriptor(piece));
    return descriptor?Object.keys(descriptor.surfaces):[];
  }
  function householdGeometry(piece,list){
    const tr=piece.transform;
    if(!tr||!Number.isFinite(tr.x)||!Number.isFinite(tr.y)||!Number.isInteger(tr.turn)||tr.turn<0||tr.turn>3||
      !['floor','wall','surface'].includes(tr.kind))return null;
    const id=householdDescriptor(piece);
    const [[left,back]=[],,[right,front]=[]]=BW_FURNISHINGS.get(id)?.outline||[];
    const [width,depth]=Number.isFinite(left)?[right-left,front-back]:householdSize(piece);
    let {x,y,turn}=tr,z=0,sortX=x,sortY=y;
    if(tr.kind==='surface'){
      const parent=list.find(candidate=>candidate.id===tr.parent);
      if(!parent||parent.transform.kind!=='floor')return null;
      const t=parent.transform;
      const placed=BW_FURNISHINGS.placeProp(householdDescriptor(parent),t,tr.surface,id,tr);
      if(!placed)return null;
      ({x,y,z,turn}=placed);
      sortX=t.x;sortY=t.y;
    }else if(tr.kind==='wall'){
      const [dx,dy]=[[0,1],[-1,0],[0,-1],[1,0]][tr.turn];
      x+=dx*.46;y+=dy*.46;z=.86;
    }
    const w=turn%2?depth:width,h=turn%2?width:depth;
    return {x,y,z,w,h,turn,sortX,sortY};
  }
  const householdFloor=(home,floor)=>HousingFurnishings.pieces(home).filter(piece=>piece.transform?.floor===floor)
    .concat(host.householdTrophies?.(home,floor,householdSurfaces) || []);
  const householdBlocker=piece=>piece.transform.kind==='floor'&&piece.shape!=='rug'&&
    Object.hasOwn(householdShapes,piece.shape)&&piece.shape!=='frame';
  const householdCollision=new WeakMap();
  function householdCells(geo){
    const cells=[];
    for(let y=Math.floor(geo.y-geo.h/2+.001);y<Math.ceil(geo.y+geo.h/2-.001);y++)
      for(let x=Math.floor(geo.x-geo.w/2+.001);x<Math.ceil(geo.x+geo.w/2-.001);x++)cells.push([x,y]);
    return cells;
  }
  function householdColliders(home,floor){
    let cached=householdCollision.get(home);
    if(!cached||cached.furnishings!==home.furnishings){
      cached={furnishings:home.furnishings,floors:new Map()};
      householdCollision.set(home,cached);
    }
    if(!cached.floors.has(floor)){
      const list=householdFloor(home,floor);
      const cells=new Map();
      for(const piece of list.filter(householdBlocker)){
        const geo=householdGeometry(piece,list);
        if(!geo)continue;
        const corners=floorRectangle(geo.x-geo.w/2,geo.y-geo.h/2,geo.w,geo.h);
        geo.edges=corners.map((a,i)=>({a,b:corners[(i+1)%corners.length]}));
        for(const [x,y] of householdCells(geo)){
          const key=x+':'+y;
          if(!cells.has(key))cells.set(key,[]);
          cells.get(key).push(geo);
        }
      }
      cached.floors.set(floor,cells);
    }
    return cached.floors.get(floor);
  }
  function householdBlocked(home,floor,x,y){
    return householdColliders(home,floor).has(x+':'+y);
  }
  function householdStepClear(nx,ny,fromX=nx,fromY=ny){
    const local=map.estateRoom, building=P?.venueFloor?.type==='estate'?P.venueFloor.building:
      !P?.venueFloor&&map===world?map.estates?.building.get(Math.round(ny)*map.w+Math.round(nx)):null;
    const home=local?.home||building?.home;
    if(!home)return true;
    const x=nx-(local?0:building.x)+.5,y=ny-(local?0:building.y)+(local?15/16:.5);
    return householdCanStand(home,local?.floor||P?.venueFloor?.floor||0,x,y,
      x+(fromX-nx),y+(fromY-ny));
  }
  function householdCanStand(home,floor,x,y,fromX=x,fromY=y){
    const radius=Movement.radius;
    const cells=householdColliders(home,floor);
    for(let yy=Math.floor(Math.min(y,fromY)-radius);yy<=Math.floor(Math.max(y,fromY)+radius);yy++)
      for(let xx=Math.floor(Math.min(x,fromX)-radius);xx<=Math.floor(Math.max(x,fromX)+radius);xx++)
        for(const geo of cells.get(xx+':'+yy)||[]){
          const dx=Math.max(0,Math.abs(geo.x-x)-geo.w/2);
          const dy=Math.max(0,Math.abs(geo.y-y)-geo.h/2);
          if(dx*dx+dy*dy<radius*radius)return false;
          if((x!==fromX||y!==fromY)&&
            LandmarkFootprints.blockingEdge(geo,fromX,fromY,x,y,radius,true))return false;
        }
    return true;
  }
  function householdContext(){
    const state=estateInteriorState();
    if(!state||P.venueSteps)return null;
    const b=world.blds.find(building=>building.home?.id===state.id.slice(7));
    if(!b)return null;
    const v=revealedVenue(),local=map!==world, room=local?map:v?venueRoom(v):world;
    const plan=(local||v?room.blds[0]:b).plan;
    const ox=local?0:b.x,oy=local?0:b.y;
    const protectedTiles=[];
    if(local)protectedTiles.push(...room.ents.filter(e=>e.kind==='estateinterior').map(e=>[e.x,e.y]));
    else{
      if(!v)protectedTiles.push(...b.plan.doors.map(door=>[door.inside.x,door.inside.y]));
      for(const stairs of b.estateStairs)
        if((v||null)===stairs.parent||v===stairs){
          const at=v===stairs?stairs.landing:stairs.street;
          const [left,right]=venueStairEdges(stairs);
          for(let x=Math.floor(left+.5);x<right+.5;x++){
            protectedTiles.push([x-ox,at[1]-oy],[x-ox,stairs.stair.y-oy]);
          }
        }
    }
    const tile=(x,y)=>x>=0&&y>=0&&x<plan.w&&y<plan.h?plan.tiles[y*plan.w+x]:Buildings.VOID;
    const solid=(x,y)=>room.solid[(v?y:y+oy)*room.w+(v?x:x+ox)];
    return {home:b.home,floor:state.f,plan,tile,solid,protectedTiles,ox,oy,player:[P.x-ox,P.y-oy],
      elevation:local?0:v?tallyElevation(v):b.householdEntry?.deck||0};
  }
  function householdCheck(candidate){
    const ctx=householdContext();
    if(!ctx||ctx.floor!==candidate.transform.floor)return 'Enter this floor to furnish it.';
    const {home,plan,tile,solid,player,protectedTiles}=ctx;
    const list=householdFloor(home,ctx.floor).filter(piece=>piece.id!==candidate.id);
    list.push(candidate);
    const moving=HousingFurnishings.linked(list,candidate.id);
    const hits=(a,b)=>Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.y-b.y)<(a.h+b.h)/2-.001;
    const occupied=new Set();
    for(const piece of list){
      if(!householdBlocker(piece))continue;
      const geo=householdGeometry(piece,list);
      if(geo)for(const [x,y] of householdCells(geo))occupied.add(y*plan.w+x);
    }
    for(const piece of moving){
      if(piece.transform?.kind==='fitted')continue; // Rigid attachment, inside the parent's footprint.
      if(piece.shape==='rack'&&piece.transform.kind!=='wall')return 'Choose a solid wall for the rack.';
      if(piece.shape==='stand'&&piece.transform.kind!=='floor')return 'Place the armor stand on the floor.';
      const tr=piece.transform,geo=householdGeometry(piece,list);
      if(!geo)return 'Choose an empty surface.';
      if(tr.kind==='floor'){
        if(piece.shape==='frame')return 'Choose a wall face.';
        if(householdCells(geo).some(([x,y])=>tile(x,y)!==Buildings.FLOOR||solid(x,y)||
          protectedTiles.some(([a,b])=>a===x&&b===y)))return 'Keep walls, stairs and approaches clear.';
      }else if(tr.kind==='wall'){
        const outer=tr.x<1||tr.y<1||tr.x>plan.w-1||tr.y>plan.h-1;
        const [dx,dy]=[[0,1],[-1,0],[0,-1],[1,0]][tr.turn];
        if(!['frame','lamp','rack'].includes(piece.shape)||tile(Math.floor(tr.x),Math.floor(tr.y))!==Buildings.WALL||
          tile(Math.floor(tr.x)+dx,Math.floor(tr.y)+dy)!==Buildings.FLOOR||
          outer&&(tr.face!=='north'||Math.floor(tr.x)%2===0))return 'Choose a solid wall bay.';
      }else{
        if(piece.shape==='frame')return 'Choose a wall face.';
      }
      for(const other of list){
        if(other===piece||tr.kind!==other.transform.kind)continue;
        if(tr.kind==='surface'&&(tr.parent!==other.transform.parent || tr.surface!==other.transform.surface))continue;
        if(tr.kind==='floor'&&((piece.shape==='rug')!==(other.shape==='rug')))continue;
        const next=householdGeometry(other,list);
        if(next&&hits(geo,next))return 'That space is occupied.';
      }
    }
    const open=(x,y)=>tile(x,y)!==Buildings.VOID&&tile(x,y)!==Buildings.WALL&&!solid(x,y)&&!occupied.has(y*plan.w+x);
    if(!open(...player))return 'Leave room where you’re standing.';
    const reachable=new Set(), queue=[player];
    for(let i=0;i<queue.length;i++){
      const [x,y]=queue[i],key=y*plan.w+x;
      if(!open(x,y)||reachable.has(key))continue;
      reachable.add(key);
      queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1]);
    }
    if(protectedTiles.some(([x,y])=>open(x,y)&&!reachable.has(y*plan.w+x)))return 'Keep a path to exits and stairs.';
    return '';
  }
  function householdUpdate(home){
    const b=world?.blds.find(o=>o.home?.id===home.id);
    if(b)b.home=home;
    if(map?.estateRoom?.id===home.id)map.estateRoom.home=home;
    for(const [key,cache] of householdApertureCache){
      if(!key.startsWith(home.id+'/'))continue;
      householdApertureCache.delete(key);
      householdApertureBytes-=cache.bytes;
    }
  }
  function householdReach(piece,room=householdContext()){
    if(!room||room.floor!==piece?.transform?.floor)return false;
    const geo=householdGeometry(piece,HousingFurnishings.pieces(room.home));
    if(!geo)return false;
    const [px,py]=room.player;
    return Math.hypot(px+.5-geo.x,py+.5-geo.y)<=2.15;
  }
  function householdTap(x,y,px,py){
    if(!householdPreviewPiece&&!host.householdTrophies)return false;
    const room=householdContext();
    if(!room)return false;
    if(householdPreviewPiece){
      host.householdTap?.(x-room.ox,y-room.oy);
      return true;
    }
    const {home,floor,ox,oy}=room, list=householdFloor(home,floor);
    const base=tallyView?room.elevation:venueLift()/TALLY_METRE;
    let best=null,distance=14;
    for(const piece of list){
      if(!piece.region||piece.id!=='trophy-'+piece.region)continue;
      const geo=householdGeometry(piece,list);
      if(!geo)continue;
      const [sx,sy]=sceneGroundPoint(ox+geo.x,oy+geo.y,base+geo.z*1.5);
      const d=Math.hypot(sx*zoom-px,(sy-4)*zoom-py);
      if(d<distance){distance=d;best=piece;}
    }
    if(!best)return false;
    host.travelTrophy?.(best.region);
    return true;
  }
  function householdLayers(home,floor,paint,preview=true){
    const list=householdFloor(home,floor);
    if(preview&&householdPreviewPiece?.home===home.id&&householdPreviewPiece.transform.floor===floor){
      const existing=list.findIndex(piece=>piece.id===householdPreviewPiece.id);
      if(existing>=0)list.splice(existing,1);
      list.push(householdPreviewPiece);
    }
    for(const piece of list){
      const geo=householdGeometry(piece,list);
      if(geo){
        if(piece.shape==='stand'||piece.shape==='rack')
          geo.fitted=list.find(p=>p.transform?.kind==='fitted'&&p.transform.parent===piece.id);
        paint(piece,geo);
      }
    }
  }

  const householdEquipmentImages=new WeakMap();
  function householdEquipmentImage(item){
    if(!item?.slot||!item.stats)return null;
    let equipment=householdEquipmentImages.get(item);
    if(!equipment){
      const url=equipmentIcon(item);
      if(!url)return null;
      equipment=new Image();
      equipment.src=url;
      householdEquipmentImages.set(item,equipment);
    }
    return equipment.naturalWidth?equipment:null;
  }
  // Inventory painting span and centre offsets in scene units, keyed by weapon variant.
  const rackFit={
    0:[15.3,0,1.05],3:[16.3,.55,.32],4:[17,.45,.65],6:[16.3,.45,1.05],
    14:[13.9,0,.9],15:[17,0,1.55],16:[13.6,0,.55],
    25:[16,0,1.76],26:[16,0,1.76],27:[9.55,0,.43],30:[17,0,1.55],
    standard:[16.3,0,1.05]
  };
  function householdMountPaint(g,home,piece,geo,project) {
    // This live layer repaints independently of the terrain and building caches.
    const atlas=img('estates/household-displays.png',false,false);
    const item=geo.fitted?.payload?.value;
    const equipment=householdEquipmentImage(item);
    if(!atlas.ok)return;
    const rack=piece.shape==='rack',tier=Number((piece.payload?.key||piece.finish||'0').slice(-1));
    if(!Number.isInteger(tier)||tier>2)return;
    const rear=rack&&piece.transform.y<1&&geo.turn===0&&home.blueprint&&tallyView;
    const row=rear?.015:geo.y,elevation=geo.z*1.5;
    const [x,y]=project(geo.x,row,elevation);
    g.translate(x,y);
    g.imageSmoothingEnabled=true;
    if(rack){
      // Shear both paintings onto the same wall plane as the neighboring frames.
      if(tallyView){
        const [u,v]=geo.turn%2?project(geo.x,row-1,elevation):project(geo.x+1,row,elevation);
        if(Math.abs(u-x)>.01)g.transform(1,(v-y)/(u-x),0,1,0,0);
      }
      g.translate(0,rear?2:-1);
      if(geo.turn>1)g.scale(-1,1);
      g.drawImage(atlas.im,tier*512+16,48,480,272,-13,-8.83,26,16.2);
      if(!equipment)return;
      const [size,dx,dy]=rackFit[item.v]||rackFit.standard;
      g.translate(dx,dy);
      if(item.v===3)g.scale(1,-1); // broad axe blade up
      if(item.v===27){ // crossbow is upright in the Bag
        g.scale(1.61,1);
        g.rotate(Math.PI/2);
      }else g.rotate(Math.PI/4);
      g.imageSmoothingEnabled=zoom<3.5;
      g.drawImage(equipment,-size/2,-size/2,size,size);
      return;
    }
    if(geo.turn>1)g.scale(-1,1);
    if(geo.turn%2)g.scale(.82,1);
    const robe=equipment&&/robe/i.test(item.equipment?.baseName||item.name);
    const left=tier*512+64;
    if(robe){
      // Hide the ends of the hanger under a long robe. Keep the pedestal full width.
      const split=184,offset=21.85*split/632;
      g.drawImage(atlas.im,left+112,336,160,split,-2.475,-20.75,4.95,offset);
      g.drawImage(atlas.im,left,336+split,384,632-split,-5.94,-20.75+offset,11.88,21.85-offset);
    }else g.drawImage(atlas.im,left,336,384,632,-5.94,-20.75,11.88,21.85);
    if(!equipment)return;
    const w=robe?19:16.25,h=robe?17.8:16.25;
    g.translate(0,robe?-10.95:-11.55);
    g.imageSmoothingEnabled=zoom<3.5;
    g.drawImage(equipment,-w/2,-h/2,w,h);
  }
  function householdPiecePaint(g,home,piece,geo,project){
    if(piece.shape==='stand'||piece.shape==='rack')return householdMountPaint(g,home,piece,geo,project);
    const key=({chair:'stool'})[piece.shape]||piece.shape;
    const id=householdDescriptor(piece);
    if(BW_FURNISHINGS.get(id)?.surfaces.top||id==='wall-bookcase'){
      TallyportArchitecture.furnishingObject(g,project,id,{x:geo.x,y:geo.y,z:0,turn:geo.turn},0);
      return;
    }
    const style=Estates.plan(home.blueprint)?.style||home.r;
    const fittings=piece.shape==='cup'&&img('venues/fittings.webp');
    const stone={plinth:57,'stone-bench':58,fountain:59}[piece.shape];
    const paint=stone!=null?tradePainting(stone):fittings?.ok?cut('venues/fittings.webp',373,350,22,23):
      piece.shape==='frame'?kitPiece('w_painting'):piece.shape==='lamp'?kitPiece('w_lamp'):
      householdShapes[piece.shape]&&(worldPiece('f'+style+'_'+key)||worldPiece('f1_'+key));
    const [sx,sy]=project(geo.x,geo.y,geo.z*1.5);
    if(piece.region && piece.id==='trophy-'+piece.region){
      g.translate(sx,sy);
      g.fillStyle='#38271a';g.fillRect(-4,-2,8,2);
      g.fillStyle='#c49c50';g.fillRect(-3,-2,6,1);g.fillRect(-1,-5,2,3);
      g.beginPath();
      const points=3+piece.region;
      for(let i=0;i<points;i++){
        const angle=i*Math.PI*2/points-Math.PI/2;
        g.lineTo(3.5*Math.cos(angle),-6+3.5*Math.sin(angle));
      }
      g.closePath();g.fillStyle=['','#b75d41','#739fbd','#97b581','#b184d0','#d7a156','#4b9795','#ba687b','#f0d788'][piece.region];
      g.strokeStyle='#583b1b';g.lineWidth=.65;g.fill();g.stroke();
      g.fillStyle='#fff2c0';g.fillRect(-1,-8,1.5,2);
      return;
    }
    if(paint){
      if(piece.transform.kind==='wall'&&home.blueprint&&tallyView){
        // The saved mount keeps its own short section of backing even when
        // its partition is cut down. Project the fitting onto that plane.
        // All surveyed blueprints have a straight north wall at local y=0.
        // The mounting cell centre is nearly a tile in front of that plane.
        const rear=piece.transform.y<1&&geo.turn===0;
        const {x,turn}=geo,y=rear?.015:geo.y,lower=geo.z*1.5,top=lower+.73;
        const at=(u,h)=>turn%2?project(x,y-u,h):project(x+u,y,h);
        const span=piece.shape==='frame'?.385:.19;
        if(!rear)householdPanel(g,[at(-span-.06,0),at(span+.06,0),at(span+.06,top),at(-span-.06,top)],
          householdStyles[style-1].wall,style-1,-.12,{finish:home.wall});
        regionalFace(g,paint,at(-span,top-.06),at(span,top-.06),at(-span,lower));
        return;
      }
      if(piece.shape==='rug'){
        const corners=piece.transform.turn%2?[geo.h,geo.w]:[geo.w,geo.h];
        const points=[[-1,-1],[1,-1],[-1,1]].map(([a,b])=>{
          const [x,y]=BW_FURNISHINGS.transform({x:geo.x,y:geo.y,turn:geo.turn},[a*corners[0]/2,b*corners[1]/2]);
          return project(x,y,.015);
        });
        const [[x,y],[u,v],[m,n]]=points;
        g.transform(u-x,v-y,m-x,n-y,x,y);
        g.drawImage(paint,0,0,1,1);
        return;
      }
      const width=stone!=null?(stone===57?15:27):piece.shape==='cup'?4:lw(paint)*(geo.turn%2?.82:1),height=width*lh(paint)/lw(paint);
      g.translate(sx,sy);
      if(geo.turn>1)g.scale(-1,1);
      g.drawImage(paint,-width/2,-height,width,height);
      return;
    }
    const atlas=img('icons.webp'), fallback=({weapon:'w_swords_1',ring:'ring_1',material:'mat1',
      produce:'apple',food:'loaf',frame:'scroll',trophy:'trophy'})[piece.shape];
    const icon=AD?.icons?.at[piece.icon]||AD?.icons?.at[fallback];
    const item=piece.payload?.store==='inv'?piece.payload.value:null;
    const equipment=householdEquipmentImage(item);
    const size=piece.shape==='weapon'?13:piece.shape==='cup'?7:9;
    g.translate(sx,sy-size/2);
    if(piece.shape==='weapon')g.rotate(geo.turn*Math.PI/2);
    if(equipment)g.drawImage(equipment,-size/2,-size/2,size,size);
    else if(icon&&atlas.ok){
      const cell=atlas.im.width/16;
      g.drawImage(atlas.im,icon[0]*cell,icon[1]*cell,cell,cell,-size/2,-size/2,size,size);
    }else{
      g.fillStyle=piece.shape==='frame'?'#bb995d':'#7a4c31';g.fillRect(-size/2,-size/2,size,size);
      g.strokeStyle='#32261c';g.strokeRect(-size/2,-size/2,size,size);
    }
  }
  function householdPaintLayers(list){
    const room=householdContext();
    if(!room)return;
    const {home,floor,ox,oy}=room;
    const base=tallyView?room.elevation:venueLift()/TALLY_METRE;
    const project=(x,y,z)=>sceneGroundPoint(ox+x,oy+y,base+z);
    householdLayers(home,floor,(piece,geo)=>{
      const rug=piece.shape==='rug', deck=tallyView&&floor?200:0;
      const sort=tallyView?ox+oy+deck+(rug?-.3:geo.sortX+geo.sortY+geo.z*.005):
        (oy+(rug?.1:geo.sortY))*T+(floor&&map===world?1000:0)+geo.z*.05;
      const layer=[sort,null,g=>{
        g.save();
        if(piece===householdPreviewPiece){
          const {x,y,w,h}=geo;
          const points=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([dx,dy])=>project(x+dx/2,y+dy/2,geo.z*1.5));
          householdPolygon(g,points,piece.invalid?'#c34f4377':'#8eb77577');
          g.globalAlpha=.68;
        }
        householdPiecePaint(g,home,piece,geo,project);
        g.restore();
      }];
      layer.householdFurnishing=true;
      list.push(layer);
    });
  }
  function estateInteriorState() {
    if(!P)return null;
    if(map?.estateRoom){
      const {id,floor}=map.estateRoom,back=homeDoor(id);
      return back?{v:1,id:'estate:'+id,r:curReg,f:floor,x:P.x,y:P.y,back}:null;
    }
    if(map!==world)return null;
    // Saved home positions use the original handoff, independent of the
    // camera's cutaway and which side of the flight the player stands on.
    const stair=P.venueSteps;
    const upper=stair?(venueProgress(stair)>=.55?stair:stair.parent):P.venueFloor;
    if(upper&&upper.type!=='estate')return null;
    const b=upper?.building||world.blds.find(o=>o.walkInEstate&&buildingContainsPlayer(o,false));
    if(!b)return null;
    const at=P.venueSteps?(upper===P.venueSteps?upper.landing:P.venueSteps.street):[P.x,P.y];
    return {v:1,id:'estate:'+b.home.id,r:curReg,f:upper?.floor||0,x:at[0]-b.x,y:at[1]-b.y,back:homeDoor(b.home.id),layout:2};
  }
  function leaveEstate(h) {
    const at=homeDoor(h.id);
    if(!at)return false;
    go(world,...at);
    host.venueChanged?.();
    return true;
  }
  function drawEstateCourt(g,m,ox,oy) {
    if(!m.estateCourt)return;
    const turf=img('g/meadow.webp');
    for(const [i,tile] of m.estateCourt.entries()){
      if(tile!==Buildings.COURT)continue;
      const x=i%m.w*T-ox,y=Math.floor(i/m.w)*T-oy;
      if(turf.ok)g.drawImage(turf.im,x,y,T,T);
      else {g.fillStyle='#657455';g.fillRect(x,y,T,T);}
    }
  }
  function drawEstateGround(g,m,ox,oy,x0,y0,x1,y1) {
    const soil=img('estates/tilled-soil.webp'), bedding=m.estates?.stalls.size&&img('g/dry.webp');
    if(bedding?.ok)for(const stall of m.estates.stalls.values()){
      if(stall.x+2<x0||stall.x>x1||stall.y+3<y0||stall.y>y1)continue;
      g.globalAlpha=.72;
      if(tallyView){
        g.fillStyle='#57422d';
        g.fillRect(stall.x*T-ox,stall.y*T-oy,2*T,3*T);
        for(let yy=0;yy<3;yy++)g.drawImage(bedding.im,stall.x*T-ox,(stall.y+yy)*T-oy,2*T,T);
        g.fillStyle='#5b42235e';
        g.fillRect(stall.x*T-ox,stall.y*T-oy,2*T,3*T);
      }else g.drawImage(bedding.im,stall.x*T-ox,stall.y*T-oy,2*T,3*T);
      g.globalAlpha=1;
    }
    const tilled=new Set(m.ents.filter(e=>e.kind==='farmplot'&&e.soil==='tilled').map(e=>Estates.cell(e.x,e.y)));
    for(const e of m.ents){
      if(e.kind!=='farmplot'||e.soil!=='tilled'||e.x<x0||e.x>x1||e.y<y0||e.y>y1)continue;
      const x=e.x*T-ox,y=e.y*T-oy;
      if(soil.ok)g.drawImage(soil.im,x,y,T+.25,T+.25);
      else {g.fillStyle='#5c3e2b';g.fillRect(x,y,T,T);}
      const weather=environmentCalendar&&environmentReadWeather(e.r||curReg,e.x,e.y);
      const damp=e.watered||weather?.kind==='rain'&&weather.intensity>=.25;
      if(damp){g.fillStyle='#23191040';g.fillRect(x,y,T,T);}
      if(weather&&SeasonalEnvironment.snow(environmentCalendar,weather,e.r||curReg,
          environmentPhaseStart,environmentSeasonsAt(e.r||curReg))>.12){
        g.fillStyle='#c4d3ca70';
        g.fillRect(x+1,y+1,1.4,T-2);
        g.fillRect(x+T-2,y+1,1.1,T-2);
      }
      if(tallyView){
        const north=tilled.has(Estates.cell(e.x,e.y-1)),south=tilled.has(Estates.cell(e.x,e.y+1));
        for(const fraction of [.27,.73]){
          const xx=x+T*fraction, start=y+(north?0:1.3),end=y+T-(south?0:1.3);
          const furrow=(offset,color,width)=>{
            g.strokeStyle=color;g.lineWidth=width;
            g.beginPath();g.moveTo(xx+offset,start);g.lineTo(xx+offset,end);g.stroke();
          };
          furrow(-.47,damp?'#ab825274':'#d1ab697c',.58);
          furrow(.05,'#332016b0',.75);
        }
        if(e.tending==='Weed'){
          g.fillStyle='#79814c';g.fillRect(x+T*.52,y+T*.56,1.8,1.7);
        }
      }
    }
  }
