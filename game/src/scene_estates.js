  /* Physical countryside parcels share the surface map and camera. */
  function estateMap(m) {
    return m.estates ||= {owners:new Map(),building:new Map(),gates:new Map(),fences:new Map(),shore:new Map(),shoreCorners:new Map(),
      removed:new Map(),stalls:new Map()};
  }
  const estateIndex = (m,key) => {
    const [x,y]=Estates.xy(key);
    return y*m.w+x;
  };
  const estateEdge = (a,b) => a<b ? a+'|'+b : b+'|'+a;
  function estateWater(m,key) {
    const [x,y]=Estates.xy(key);
    return x>=0&&y>=0&&x<m.w&&y<m.h&&m.t[y*m.w+x]===4;
  }
  const estateDoor = h => Estates.cell(h.x+estateDoorOffset(h),h.y+h.h);
  function estateDoorOffset(h) {
    const registered=EstateArt.walkIn?.[h.blueprint];
    if(registered&&(h.layout===2||h.w===Estates.plan(h.blueprint)?.w))return registered.door;
    const fraction=EstateArt.legacyDoorFractions[h.blueprint];
    return fraction ? Math.min(h.w-1,Math.floor(h.w*fraction)) : h.w>>1;
  }
  function estateFits(g,restoring=false) {
    if (!world || map!==world&&!restoring) return {why:'inside'};
    const m=world, state=estateMap(m), {kind,x,y,home,blueprint}=g;
    if(kind==='relocate'&&!g.assetShift){
      const ax=blueprint.w-home.w,ay=blueprint.h-home.h;
      const shifts=[[0,0],[ax,0],[0,ay],[-ax,0],[0,-ay],[ax,ay],[ax,-ay],[-ax,ay],[-ax,-ay]];
      // A formerly adjacent stall or plot may need one more tile to clear the new path.
      for(const sx of [0,ax,-ax,ax+1,-ax-1])for(const sy of [0,ay,-ay,ay+1,-ay-1])
        if(Math.abs(sx)>ax||Math.abs(sy)>ay)shifts.push([sx,sy]);
      let first;
      for(const assetShift of shifts){
        const result=estateFits({...g,assetShift},restoring);
        first??=result;
        if(!result.why)return {...result,assetShift};
      }
      return first;
    }
    let request, footprint=[], fixed=[], shaped;
    const setback=new Set();
    if (kind==='house'||kind==='upgrade'||kind==='relocate') {
      footprint=Estates.rect(x,y,blueprint.w,blueprint.h);
      if(!restoring)for(const key of Estates.setback(x,y,blueprint.w,blueprint.h))setback.add(key);
    } else if (kind==='land') {
      const [a,b]=g.origin||[x,y], width=Math.abs(a-x)+1, height=Math.abs(b-y)+1;
      if (width*height>512) return {why:'extent'};
      request=Estates.rect(Math.min(x,a),Math.min(y,b),width,height);
    } else if (kind==='stall') {
      request=[];
      footprint=Estates.rect(x,y,2,3);
    } else if (kind==='plot') {
      request=[];
      footprint=[Estates.cell(x,y)];
    } else return {why:'ground'};
    const structure = new Set();
    const ownerCell = state.owners;
    const relocating=kind==='relocate';
    const oldLand=new Set(home?.land||[]);
    const [sx,sy]=g.assetShift||[0,0];
    const [dx,dy]=home?[x-home.x+sx,y-home.y+sy]:[0,0];
    const translate=key=>{
      const [xx,yy]=Estates.xy(key);
      return Estates.cell(xx+dx,yy+dy);
    };
    const priorLand=relocating?[...oldLand].map(translate):home?.land||[];
    const formerHouse=new Set(home?Estates.rect(home.x,home.y,home.w,home.h):[]);
    if (home && kind!=='house') {
      if(kind!=='upgrade'&&!relocating)for (const key of formerHouse) structure.add(key);
      for (const stall of Object.values(home.stalls||{}))
        for (const key of Estates.rect(stall.x,stall.y,2,3)) structure.add(relocating?translate(key):key);
      if(kind==='upgrade'||relocating)for(const key of Object.keys(host.farmParcels?.()[home.id]?.tiles||{})){
        const [ox,oy]=Estates.xy(key);
        structure.add(Estates.cell(x+ox+sx,y+oy+sy));
      }
      fixed=[...structure];
    }
    if(relocating){
      const planned=new Set(priorLand);
      for(const stall of Object.values(home.stalls||{})){
        const front=translate(Estates.cell(stall.x,stall.y+3));
        if(!planned.has(front)||structure.has(front)||footprint.includes(front))return {why:'path'};
        const i=estateIndex(m,front);
        if(m.solid[i]||m.occ.has(i))return {why:'path'};
      }
    }
    const door=blueprint ? estateDoor({x,y,h:blueprint.h,w:blueprint.w,blueprint:blueprint.id}) : estateDoor(home);
    if(kind==='stall'){
      const front=Estates.cell(x,y+3), owned=new Set(home.land);
      if(!owned.has(front))return {why:'path'};
      const i=estateIndex(m,front);
      if(m.solid[i]||m.occ.has(i))return {why:'path'};
    }
    function read(key,construction,prior) {
      const [wx,wy]=Estates.xy(key);
      if(wx<2||wy<2||wx>=m.w-2||wy>=m.h-2)return {why:'edge'};
      const index=wy*m.w+wx;
      if(Geography.inTown(wx,wy,4)||m.townPublic?.[index]||m.districts.some(d=>wx>=d.box[0]&&wx<=d.box[2]&&wy>=d.box[1]&&wy<=d.box[3]))return {why:'town'};
      if(relocating&&oldLand.has(key))return {why:'occupied'};
      if (ownerCell.has(index)&&ownerCell.get(index)!==home?.id) return {why:'occupied'};
      if(prior&&!construction&&!relocating&&!setback.has(key))return {impassable:!!m.solid[index]};
      const marsh=m.b[index]===2&&m.gk?.[index]===1;
      const scenery=m.o[index];
      const object=scenery>0&&scenery<7?{id:key+':'+scenery,key,scenery,type:scenery<4?'tree':'rock'}:null;
      const built=kind==='upgrade'&&formerHouse.has(key);
      // Reachability omits solid scenery. The quote still needs a reachable gate.
      if(m.t[index]>1||marsh||m.keep[index]||m.doorApproaches?.has(index)||!m.seen[index]&&!object&&!built)return {why:'ground'};
      if(m.solid[index]&&!object&&!built||m.occ.has(index))return {why:'occupied'};
      if(construction&&!restoring&&P?.x===wx&&P.y===wy&&kind!=='plot')return {why:'you'};
      if(kind==='plot'&&object)return {why:'ground'};
      if(construction&&kind!=='house'&&key===door)return {why:'path'};
      if(relocating&&structure.has(key)&&object)return {why:'occupied'};
      return {object,impassable:!!m.solid[index]};
    }
    const exit=key=>{
      const i=estateIndex(m,key);
      return m.seen[i]&&!m.solid[i]&&!ownerCell.has(i)&&m.t[i]!==4&&!m.doorApproaches?.has(i);
    };
    if(kind==='house'||kind==='upgrade'||relocating){
      const bad=footprint.map(key=>({key,why:read(key,true,false).why})).filter(e=>e.why);
      if(bad.length)return {why:bad[0].why,errors:bad};
      const prior=new Set(priorLand);
      const readYard=key=>read(key,false,prior.has(key));
      const blocked=[...setback].filter(key=>{
        const {why,impassable,object}=readYard(key);
        return why||structure.has(key)||impassable&&!object;
      });
      if(blocked.length)return {why:'setback',errors:blocked.map(key=>({key,why:'setback'}))};
      const lot=kind==='house'&&g.boundaryChanged
        ? Estates.shapedYard(blueprint,x,y,door,readYard,[...setback],g.boundary)
        : Estates.starter(blueprint,x,y,door,readYard,priorLand,[...setback]);
      if(lot.why)return {why:lot.why};
      if(kind==='house'&&g.boundaryChanged)shaped=lot;
      if(lot.missing)return {why:'yard',missing:lot.missing};
      request=lot.cells;
    }else if(kind==='land'){
      request=Estates.expansion(home.land,request,key=>read(key,false,false));
      if(!request.length)return {why:'disconnected'};
    }
    const quote=Estates.quote({kind,owned:priorLand,request,footprint,setback,fixed,door,preferred:relocating?null:home?.gate,read,exit,
      shore:key=>estateWater(m,key),allowance:shaped?blueprint.yard:undefined});
    if(shaped){
      quote.redistributed=shaped.redistributed;
      quote.omitted=shaped.omitted;
      if(!quote.why){
        const candidate={x,y,w:blueprint.w,h:blueprint.h,blueprint:blueprint.id,layout:2,land:quote.cells,gate:quote.gate};
        const land=new Set(quote.cells), houseCells=new Set(footprint);
        const yard=quote.cells.filter(key=>!houseCells.has(key));
        const cleared=new Set(quote.objects.map(object=>object.key));
        // Use the same footprint and gate validation after accounting for the quoted clearing.
        const usable=key=>land.has(key)&&!houseCells.has(key)&&(!read(key,false,false).impassable||cleared.has(key));
        quote.plotCell=yard.find(key=>usable(key)&&key!==door);
        quote.stallCell=yard.find(key=>{
          const [a,b]=Estates.xy(key), area=Estates.rect(a,b,2,3);
          if(!area.every(usable)||area.includes(door)||!usable(Estates.cell(a,b+3)))return false;
          const walkable=new Set(yard.filter(cell=>usable(cell)&&!area.includes(cell)));
          return !!Estates.seedGate(door,land,walkable,exit,candidate.gate);
        });
      }
    }
    if(kind==='upgrade'&&!quote.why)quote.price+=blueprint.price-Estates.plan(home.blueprint).price;
    if(relocating&&!quote.why)quote.price=0;
    return quote;
  }
  function estateReserveFoundation(m,b) {
    const footprint=estateMap(m).building;
    for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
      const i=y*m.w+x;
      footprint.set(i,b);
      // Paid clearances have already been applied. An older restored foundation
      // can still cover seeded scenery. Save it for when the home is removed.
      if(!m.o[i])continue;
      (b.coveredScenery||=[]).push({i,object:m.o[i],forest:m.fo[i],solid:m.solid[i]});
      m.o[i]=0;m.fo[i]=0;m.solid[i]=0;
      estateRedraw(m,Estates.cell(x,y));
    }
  }
  function estateReleaseScenery(m,b) {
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
  function estateAddLand(m,h) {
    if (!h.land) return;
    const state=estateMap(m), cells=new Set(h.land);
    for(const key of cells)state.owners.set(estateIndex(m,key),h.id);
    for(const edge of Estates.boundary(cells)){
      const id=estateEdge(estateIndex(m,edge.from),estateIndex(m,edge.to));
      const gate=edge.from===h.gate?.from&&edge.to===h.gate?.to;
      if(estateWater(m,edge.to)){
        state.shore.set(id,{...edge,home:h.id});
        for(const [x,y] of estateEdgeEnds(edge)){
          const corner=Estates.cell(x,y);
          state.shoreCorners.set(corner,(state.shoreCorners.get(corner)||0)+1);
        }
      }else{
        (gate?state.gates:state.fences).set(id,{...edge,home:h.id});
      }
    }
    for(const stall of Object.values(h.stalls||{})){
      state.stalls.set(stall.id,{...stall,home:h.id});
      for(const key of Estates.rect(stall.x,stall.y,2,3))m.solid[estateIndex(m,key)]=1;
      addEnt(m,{kind:'estatestall',solid:0,homeId:h.id,stallId:stall.id,x:stall.x,y:stall.y+3,r:h.r,
        name:'Stable stall',sub:'Tended animals'});
    }
  }
  function estateDropLand(m,h) {
    if (!h.land) return;
    const state=estateMap(m);
    for(const key of h.land)state.owners.delete(estateIndex(m,key));
    for(const [id,edge] of state.shore)if(edge.home===h.id){
      state.shore.delete(id);
      for(const [x,y] of estateEdgeEnds(edge)){
        const corner=Estates.cell(x,y), n=state.shoreCorners.get(corner)-1;
        if(n)state.shoreCorners.set(corner,n);
        else state.shoreCorners.delete(corner);
      }
    }
    for(const edges of [state.gates,state.fences])
      for(const [id,edge] of edges)if(edge.home===h.id)edges.delete(id);
    for(const stall of Object.values(h.stalls||{})){
      state.stalls.delete(stall.id);
      for(const key of Estates.rect(stall.x,stall.y,2,3))m.solid[estateIndex(m,key)]=0;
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
  function estateCrossesFence(m,x,y,nx,ny) {
    if(!m?.estates?.fences.size)return false;
    x=Math.round(x);y=Math.round(y);nx=Math.round(nx);ny=Math.round(ny);
    if(x===nx&&y===ny)return false;
    const i=y*m.w+x,j=ny*m.w+nx;
    const blocked=(a,b)=>m.estates.fences.has(estateEdge(a,b));
    if(x===nx||y===ny)return blocked(i,j);
    const h=y*m.w+nx,v=ny*m.w+x;
    return blocked(i,h)||blocked(i,v)||blocked(h,j)||blocked(v,j);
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
    const chest={x:h.x+1,y:h.y+1};
    addEnt(m,{...chest,kind:'estateinterior',action:'manage',name:'Household chest',
      solid:0,r:b.r,hid:h.id,homeId:h.id,furnishingAnchor:true});
    const stairs=[];
    for(let floor=1;floor<design.floors;floor++){
      const x=h.x+h.w-2-(floor-1)*2, y=h.y+h.h-3;
      const stair={x,y}, street=[x,y+1], landing=[x,y-1];
      const v={id:id+':'+floor,floor,type:'estate',name:h.name,r:h.r,building:b,
        parent:stairs.at(-1)||null,stair,street,landing};
      stairs.push(v);
      m.venues.set(v.id,v);
      m.venueStairs.set(y*m.w+x,v);
    }
    b.estateStairs=stairs;
    if(design.floors>1)m.solid[stairs[0].stair.y*m.w+stairs[0].stair.x]=0;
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
    const fixtures=estateFurniture(w,h,design,floor);
    const reserved=fixtures.map(([,x,y])=>[x,y]);
    const obstacles=fixtures.filter(([piece])=>piece!=='rug').map(([,x,y])=>[x,y]);
    reserved.push([1,1],[estateDoorOffset(home),h-2]);
    for(const x of [w-2,w-4])for(const y of [h-4,h-3,h-2])reserved.push([x,y]);
    const entry=floor?[w-2-(floor-1)*2,h-4]:[estateDoorOffset(home),h-2];
    return Estates.roomLayout(design,w,h,floor,reserved,obstacles,entry);
  }
  function estateFurnish(m,b,design,floor) {
    const {w,h}=b;
    const fitted=estateFurniture(w,h,design,floor)
      .filter(([,x,y])=>b.plan.tiles[Math.floor(y)*w+Math.floor(x)]===Buildings.FLOOR);
    b.furniture=fitted.map(([piece,x,y])=>({p:'f'+design.style+'_'+piece,x,y}));
    for(const [piece,x,y] of fitted){
      if(piece==='rug')continue;
      const i=(b.y+Math.floor(y))*m.w+b.x+Math.floor(x);
      m.solid[i]=1;
    }
  }
  function estateUpper(v) {
    const {building:b,landing,stair}=v, {w,h,r}=b, n=w*h;
    const m={w,h,r,venue:v,t:new Uint8Array(n),solid:new Uint8Array(n),keep:new Uint8Array(n),
      o:new Uint8Array(n),b:new Uint8Array(n),reg:new Uint8Array(n),occ:new Map(),ents:[],blds:[]};
    const upper={x:0,y:0,w,h,r,slot:'upper',by:h*T-1,estateUpper:true,estateStyle:b.estateStyle};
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
  function estateFacadeLayers(b,list) {
    const art=EstateArt.walkIn?.[b.home.blueprint];
    const s=estateHomeSprite(b);
    if(art&&s){
      venueDoors(b,list,true);
      if(b.fa>0){
        const facade=estateHomeFinish(landmarkFacade(art,b.doorMotion?.[0]?.amount>=.45)||s.c,b.home);
        list.push([b.by+1,facade,b.x*T-s.ax,b.by+1-s.ay,false,s.k,0,b.fa]);
      }
    }else{
      venueDoors(b,list,true);
      if(s&&b.fa>0)list.push([b.by+1,s.c,b.x*T-s.ax,b.by+2-s.ay,false,s.k,0,b.fa]);
    }
  }
  function estateRoom(h,floor) {
    const blueprint=Estates.plan(h.blueprint);
    if(!blueprint||floor<0||floor>=blueprint.floors)return null;
    const r=blueprint.style,w=h.w+4,height=h.h+4,n=w*height;
    const m={w,h:height,r,estateRoom:{id:h.id,floor,name:h.name},venue:{name:h.name},t:new Uint8Array(n).fill(1),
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
      if(e.action==='above'&&floor+1>=blueprint.floors || !open(e.x,e.y))continue;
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
      ['chest',2.3,2.5],['rtable',w-2.5,4.5],['stool',w-3.2,4.9],['rug',center+.5,bottom-1],
      ...(wide?[['shelf',1.8,1.9],['bench',2.2,height/2],['bench',w-2.3,height/2],
        ['rtable',center+.5,3.1],['stool',center-1.3,3.6],['stool',center+1.8,3.6]]:[['bed',1.6,4.6]]),
    ];
    venueFit(b,fittings.filter(([,x,y])=>b.plan.tiles[Math.floor(y)*w+Math.floor(x)]===Buildings.FLOOR));
    if(court){m.estateCourt=b.plan.tiles;b.estateCourt=true;}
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
        (upper?!venueCollision(upper,x,y).solid:Buildings.walkable(building.plan,x-h.x,y-h.y));
      go(world,...back);
      P.venueFloor=upper;
      [P.x,P.y]=[P.fx,P.fy]=valid?[x,y]:fallback;
      host.venueChanged?.();
      return true;
    }
    const m=estateRoom(h,floor);
    if(!m)return false;
    const [x,y]=at||m.entry;
    const valid=Number.isInteger(x)&&Number.isInteger(y)&&x>0&&y>0&&x<m.w-1&&y<m.h-1&&!m.solid[y*m.w+x];
    go(m,...(valid?[x,y]:m.entry));
    host.venueChanged?.();
    return true;
  }
  function estateInteriorState() {
    if(!P)return null;
    if(map?.estateRoom){
      const {id,floor}=map.estateRoom,back=homeDoor(id);
      return back?{v:1,id:'estate:'+id,r:curReg,f:floor,x:P.x,y:P.y,back}:null;
    }
    if(map!==world)return null;
    const upper=revealedVenue();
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
  function estatePicture(filename) {
    if(!filename)return null;
    const path='estates/'+filename+'.webp';
    if(!IMG[path])img(path);
    return have(path)?IMG[path].im:null;
  }
  function estateHomeSprite(o) {
    const id=o.home.blueprint;
    const registered=o.home.layout===2&&EstateArt.walkIn?.[id];
    if(registered){
      const source=estatePicture(id+'-walk-in');
      if(!source)return null;
      source.hr=1;
      const c=estateHomeFinish(source,o.home);
      c.sm=1;
      return {c,k:1,ax:registered.offset/K,ay:registered.grade/K};
    }
    return null;
  }
  const estateFinishes=new WeakMap();
  function estateHomeFinish(source,home) {
    if(home.wall===PAINT_COLORS.wall&&home.roof===PAINT_COLORS.roof||!home.wall&&!home.roof)return source;
    if(!estateFinishes.has(source))estateFinishes.set(source,new Map());
    const finishes=estateFinishes.get(source), key=home.wall+'|'+home.roof;
    if(finishes.has(key)){
      const c=finishes.get(key);
      c.hr=source.hr;
      return c;
    }
    const c=mk(source.width,source.height),g=c.getContext('2d');
    g.drawImage(source,0,0);
    const im=g.getImageData(0,0,c.width,c.height),a=im.data;
    const wall=home.wall&&home.wall!==PAINT_COLORS.wall?hexRgb(home.wall):null;
    const roof=home.roof&&home.roof!==PAINT_COLORS.roof?hexRgb(home.roof):null;
    for(let i=0;i<a.length;i+=4){
      if(a[i+3]<8)continue;
      const y=Math.floor(i/4/c.width)/c.height, color=y<.46?roof:y>.57?wall:null;
      if(!color)continue;
      const light=(a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722)/255;
      if(light<.18)continue;
      for(let ch=0;ch<3;ch++)a[i+ch]=Math.round(.42*a[i+ch]+.58*Math.min(255,color[ch]*light/.55));
    }
    g.putImageData(im,0,0);
    c.hr=source.hr;
    c.sm=1;
    if(finishes.size>=3)finishes.delete(finishes.keys().next().value);
    finishes.set(key,c);
    return c;
  }
  const PAINT_COLORS={wall:Content.PAINT.wall[0][1],roof:Content.PAINT.roof[0][1]};
  function estateEdgeEnds(edge) {
    const [x,y]=Estates.xy(edge.from);
    const horizontal=edge.side===0||edge.side===2;
    const bx=x+Number(edge.side===1),by=y+Number(edge.side===2);
    return [[bx,by],[bx+Number(horizontal),by+Number(!horizontal)]];
  }
  function drawEstatePost(g,x,y) {
    const art=estatePicture('fence-post');
    if(art)g.drawImage(art,x-1.5,y-9,3,9);
  }
  function drawEstateEdge(g,edge,ox,oy,gate=false) {
    const [[x1,y1],[x2,y2]]=estateEdgeEnds(edge).map(([x,y])=>[x*T-ox,y*T-oy]);
    if(edge.shore){
      g.strokeStyle='#8be6ef';
      g.lineWidth=1.5;
      g.setLineDash([3,2]);g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);
      return;
    }
    if(gate) {
      drawEstatePost(g,x1,y1);
      drawEstatePost(g,x2,y2);
      return;
    }
    const horizontal=y1===y2;
    const art=estatePicture(horizontal?'fence-kit':'fence-side');
    if(!art)return;
    if(horizontal)g.drawImage(art,x1,y1-8,T,9);
    else g.drawImage(art,x1-2,y1-6,4,T+6);
  }
  function drawEstatePreview(g,ghost,ox,oy) {
    const quote=ghost.quote;
    g.save();
    for(const edge of quote?.edges||[])drawEstateEdge(g,edge,ox,oy,edge.from===quote.gate?.from&&edge.to===quote.gate?.to);
    for(const object of quote?.objects||[]){
      const [x,y]=Estates.xy(object.key);
      g.fillStyle='#d6a24d80';g.fillRect(x*T-ox,y*T-oy,T,T);
    }
    for(const error of quote?.errors||[]){
      if(!error.key)continue;
      const [x,y]=Estates.xy(error.key);
      g.fillStyle='#d8433970';g.fillRect(x*T-ox,y*T-oy,T,T);
    }
    if(ghost.blueprint){
      const o={...ghost,r:ghost.blueprint.style,home:{id:'preview',layout:2,blueprint:ghost.blueprint.id,shape:ghost.blueprint.shape,mat:0,w:ghost.w}};
      const sprite=estateHomeSprite(o);
      if(sprite){
        const {c,k,ax,ay}=sprite;
        g.globalAlpha=.65;
        g.drawImage(c,ghost.x*T-ox-ax,(ghost.y+ghost.h)*T-oy-ay,lw(c)*k,lh(c)*k);
      }
    }else if(ghost.kind==='stall'||ghost.kind==='plot'){
      g.globalAlpha=.62;
      const sprite=estatePicture(ghost.kind==='stall'?'stable-kit':'tilled-soil');
      if(sprite)g.drawImage(sprite,ghost.x*T-ox,ghost.y*T-oy,ghost.w*T,ghost.h*T);
    }
    g.restore();
  }
  function drawEstateGround(g,m,ox,oy,x0,y0,x1,y1) {
    if(!m.estates?.owners.size)return;
    const soil=estatePicture('tilled-soil'), bedding=m.estates.stalls.size&&img('g/dry.webp');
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
      if(soil)g.drawImage(soil,x,y,T+.25,T+.25);
      else {g.fillStyle='#5c3e2b';g.fillRect(x,y,T,T);}
      if(e.watered){g.fillStyle='#23191040';g.fillRect(x,y,T,T);}
      if(tallyView){
        const north=tilled.has(Estates.cell(e.x,e.y-1)),south=tilled.has(Estates.cell(e.x,e.y+1));
        for(const fraction of [.27,.73]){
          const xx=x+T*fraction, start=y+(north?0:1.3),end=y+T-(south?0:1.3);
          const furrow=(offset,color,width)=>{
            g.strokeStyle=color;g.lineWidth=width;
            g.beginPath();g.moveTo(xx+offset,start);g.lineTo(xx+offset,end);g.stroke();
          };
          furrow(-.47,e.watered?'#ab825274':'#d1ab697c',.58);
          furrow(.05,'#332016b0',.75);
        }
        if(e.tending==='Weed'){
          g.fillStyle='#79814c';g.fillRect(x+T*.52,y+T*.56,1.8,1.7);
        }
      }
    }
    if(tallyView)return;
    const shoreCorners=m.estates.shoreCorners;
    const terminals=new Set();
    for(const [edges,gate] of [[m.estates.fences,false],[m.estates.gates,true]]){
      for(const edge of edges.values()){
        const [x,y]=Estates.xy(edge.from);
        if(x>=x0-1&&x<=x1+1&&y>=y0-1&&y<=y1+1){
          drawEstateEdge(g,edge,ox,oy,gate);
          if(!gate)for(const [px,py] of estateEdgeEnds(edge)){
            const corner=Estates.cell(px,py);
            if(shoreCorners.has(corner)&&!terminals.has(corner)){
              drawEstatePost(g,px*T-ox,py*T-oy);
              terminals.add(corner);
            }
          }
        }
      }
    }
  }
  function appendEstateStalls(list,m,x0,y0,x1,y1) {
    if(!m.estates?.stalls.size)return;
    const art=estatePicture('stable-kit');
    if(!art)return;
    const rails=estatePicture('fence-kit');
    const k=2*T/art.width;
    for(const s of m.estates.stalls.values()){
      if(s.x+3<x0||s.x>x1+1||s.y+3<y0||s.y>y1+3)continue;
      const height=3.15*T;
      const shell=[(s.y+2)*T,art,s.x*T,(s.y+3)*T-height,false,k];
      shell.drawnHeight=height;
      list.push(shell);
      if(rails)list.push([(s.y+3)*T,rails,s.x*T,(s.y+3)*T-9,false,2*T/rails.width,0,1]);
    }
  }
