  /* Surface architecture and harbours. Geometry is shared by movement, roofs and room art. */
  const WORLD_SURFACE = ['', 'quay', 'pier', 'plaza', 'black_sand', 'shingle', 'tidal', 'meadow', 'beach'];
  const WORLD_BUILDING_CACHE = BuildingCache.create((typeof fieldLab !== 'undefined' && fieldLab?.smallCache ? 8 : 32) * 1024 * 1024);
  // Original packed dimensions define the extra row of solid cells behind legacy buildings.
  // Their rendering now comes from the measured modular architecture.
  const LEGACY_TOWN_DIMENSIONS = {
    "1": {"guild":[372,378],"tavern":[318,326],"shop":[270,212],"healer":[270,234],"work":[318,306],"cottage":[250,240],"house":[270,280],"hall":[372,335],"casino":[372,331]},
    "2": {"guild":[372,339],"tavern":[318,330],"work":[318,303],"shop":[270,221],"cottage":[250,265],"house":[270,283],"hall":[372,318],"healer":[270,256],"casino":[372,325]},
    "3": {"guild":[372,358],"tavern":[318,310],"work":[318,285],"shop":[270,235],"cottage":[250,268],"house":[270,276],"hall":[372,341],"healer":[270,281],"casino":[372,332]},
    "4": {"guild":[372,331],"tavern":[318,319],"work":[318,291],"shop":[270,217],"cottage":[250,241],"house":[270,268],"hall":[372,338],"healer":[270,285],"casino":[372,339]},
    "5": {"guild":[372,365],"tavern":[318,329],"work":[318,297],"shop":[270,241],"cottage":[250,272],"house":[270,277],"hall":[372,346],"healer":[270,288],"casino":[372,396]},
    "6": {"guild":[372,314],"tavern":[318,293],"work":[318,321],"shop":[270,233],"cottage":[250,265],"house":[270,286],"hall":[372,337],"healer":[270,277],"casino":[372,329]},
    "7": {"guild":[372,401],"tavern":[318,346],"work":[318,286],"shop":[270,233],"cottage":[250,279],"house":[270,284],"hall":[372,353],"healer":[270,287],"casino":[372,339]},
    "8": {"guild":[372,380],"tavern":[318,345],"work":[318,262],"shop":[270,240],"cottage":[250,250],"house":[270,313],"hall":[372,353],"healer":[270,259],"casino":[372,378]}
  };
  const LEGACY_COUNTRYSIDE_DIMENSIONS = {
    "farm": [290,257],
    "barn": [300,257],
    "mill": [250,285],
    "cottage2": [240,215],
    "shack": [240,218],
    "cabin": [260,232],
    "hut": [230,192],
    "way": [300,266],
    "tower": [176,252],
    "ruin": [230,236],
    "shrine": [160,183],
    "stable": [310,227],
    "adobe": [260,219],
    "lodge": [280,255],
    "stilt": [230,224],
    "mine": [290,254]
  };
  const LEGACY_HOME_DIMENSIONS = [
    [240,260],[250,255],[260,281],[290,236],[320,208],[180,395],[300,246],[300,283],[330,412],[380,331],
    [240,243],[250,226],[260,311],[290,239],[320,181],[180,423],[300,339],[300,274],[330,329],[380,326],
    [240,258],[250,270],[260,278],[290,254],[320,206],[180,376],[300,248],[300,281],[330,401],[380,304]
  ];
  function legacyRearRows(o) {
    const rural = LEGACY_COUNTRYSIDE_DIMENSIONS[o.slot];
    const town = LEGACY_TOWN_DIMENSIONS[o.r];
    const dims = o.home
      ? LEGACY_HOME_DIMENSIONS[o.home.mat * 10 + o.home.shape]
      : rural || town?.[o.slot] || town?.[{work:'shop',house:'healer'}[o.slot]];
    if (!dims) {
      if (!o.home) return 0;
      const {c,k=1}=homeSpr(o);
      return Math.max(0,Math.floor(lh(c)*k/T-o.h-.9));
    }
    const [width,height] = dims;
    const scale = o.home || rural ? Math.min(1,(o.w+.7)*T*K/width) : 1;
    return Math.max(0,Math.floor(height/(K*T)*scale-o.h-.9));
  }
  function architecturePiece(r,name) { return worldPiece('architecture_'+r+'_'+name); }
  function architectureHome(o) {
    const home=o.home,r=home.blueprint?Estates.plan(home.blueprint).style:home.natural?o.r:([7,1,2][home.mat||0]||7);
    if(!architecturePiece(r,'wall_plain')||!architecturePiece(r,'door')||!architecturePiece(r,'roof_surface'))return null;
    const floors=home.shape===5?3:[2,6,8,9].includes(home.shape)?2:1,extra=(floors-1)*38,head=40+extra;
    const tinted=new Map(),piece=key=>{
      if(tinted.has(key))return tinted.get(key);
      const source=worldPiece(key);if(!source)return null;
      const roof=/_(roof_surface|ridge_run|ridge_joint|ridge_end|eave_front|eave_left|eave_right|eave_corner_left|eave_corner_right)$/.test(key);
      const wall=/_(wall_plain|wall_window|wall_worn|post_front|post_inner|side_wall|side_upper|upper_plain|upper_window|foundation)$/.test(key);
      if(home.natural||!roof&&!wall)return source;
      const c=mk(source.width,source.height),g=c.getContext('2d');c.hr=1;g.drawImage(source,0,0);
      const pixels=g.getImageData(0,0,c.width,c.height),a=pixels.data,colour=hexRgb(roof?(home.roof||'#95533a'):(home.wall||'#e0c9ab'));
      for(let i=0;i<a.length;i+=4){
        if(a[i+3]<8)continue;
        const max=Math.max(a[i],a[i+1],a[i+2]),min=Math.min(a[i],a[i+1],a[i+2]),sat=max?(max-min)/max:0,L=(max+min)/510;
        if(roof?L>.85&&sat<.15:sat>.45||L<.35)continue;
        const light=L/(roof?.5:.8);for(let channel=0;channel<3;channel++)a[i+channel]=Math.min(255,colour[channel]*light);
      }
      g.putImageData(pixels,0,0);tinted.set(key,c);return c;
    };
    const plan=Buildings.facade({id:'owned-'+home.id,w:o.w,h:o.h,shape:home.shape===3?'L':'rect'});
    const view=BuildingView.create(plan,{piece,r,painted:true,storeyLift:floors>1?38:0});
    const c=mk((o.w*T+8)*K,(o.h*T+head+4)*K),g=c.getContext('2d');c.hr=1;g.scale(K,K);
    if(home.shape===5){g.beginPath();g.roundRect(4,0,o.w*T,o.h*T+head,[o.w*T/2,o.w*T/2,6,6]);g.clip();}
    for(const wall of view.walls.concat(view.upperWalls).sort((a,b)=>a.sortY-b.sortY))
      g.drawImage(wall.image,4+wall.x,head+wall.y,lw(wall.image),lh(wall.image));
    if(floors===3)for(const wall of view.upperWalls)g.drawImage(wall.image,4+wall.x,head+wall.y-38,lw(wall.image),lh(wall.image));
    g.drawImage(view.roof,4,0,o.w*T,o.h*T);
    const center=4+(home.blueprint?estateDoorOffset(home):o.w>>1)*T+T/2,foot=head+o.h*T,frame=architecturePiece(r,'wall_door'),door=architecturePiece(r,'door');
    if(frame)g.drawImage(frame,center-11,foot-40,22,40);
    if(door)g.drawImage(door,center-8,foot-33,16,33);
    // These temporary layers have been flattened into the cached house sprite.
    for(const layer of [view.floor,view.roof,...view.walls.map(w=>w.image),...view.upperWalls.map(w=>w.image)])layer.width=layer.height=0;
    return {c,k:1,ax:4,ay:head+o.h*T,architecture:true,architectureRegion:r};
  }
  function architectureScenery(o) {
    if(!architecturePiece(o.r,'wall_plain')||!architecturePiece(o.r,'roof_surface'))return null;
    const shape=o.slot==='tower'?5:o.slot==='manor'?9:0;
    const view=WORLD_BUILDING_CACHE.get(o,artVer,()=>{
      const facade=architectureHome({...o,home:{id:'scenery-'+o.x+'-'+o.y,mat:o.r-1,shape,natural:true}});
      return {floor:facade.c,roof:facade.c,walls:[],furniture:[],facade};
    });
    return view.facade;
  }
  function worldPiece(key) {
    const a = (typeof ArchitectureArt !== 'undefined' && ArchitectureArt.at[key]) || (typeof WorldArt !== 'undefined' && WorldArt.at[key]) || (typeof CartographyArt !== 'undefined' && CartographyArt.at[key]);
    if (!a) return null;
    if (!IMG[a.f]) img(a.f);
    return have(a.f) ? cut(a.f, ...a.r) : null;
  }
  function worldProp(kind) {
    const c = worldPiece(kind);
    return c ? { c, ax: lw(c) / 2, ay: lh(c) } : null;
  }
  function buildingContains(o, x, y, roofOnly = true) {
    const outline=o.regionalOutline||o.foundation;
    if(outline)return LandmarkFootprints.footInside(outline,x-o.x,y-o.y);
    return o.modular ? Buildings.contains(o.plan, Math.floor(x - o.x), Math.floor(y - o.y), roofOnly)
      : x >= o.x && x < o.x + o.w && y >= o.y && y < o.y + o.h;
  }
  function buildingContainsPlayer(b,roofOnly=true){
    const continuous=b.regionalOutline||b.foundation;
    return buildingContains(b,continuous?P.fx:P.x,continuous?P.fy:P.y,roofOnly);
  }
  const floorSolids = new WeakMap();
  const regionalWallThickness = .13;

  function floorRectangle(x,y,w,h){
    return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  }

  function reserveFloorFurniture(map,room,index){
    map.solid[index]=1;
    (room.furnitureReservations??=new Set()).add(index);
  }

  function floorFurnitureReservation(m,floor,x,y){
    if(x<0||y<0||x>=m.w||y>=m.h)return false;
    const i=y*m.w+x;
    if(m.estateRoom)return m.blds[0].furnitureReservations?.has(i)||false;
    const building=floor?.building||m.venueRoofs?.get(i)||m.estates?.building.get(i);
    if(!building)return false;
    if(!floor)return building.furnitureReservations?.has(y*m.w+x)||false;
    const room=venueRoom(floor).blds[0],xx=x-building.x,yy=y-building.y;
    return xx>=0&&xx<room.w&&yy>=0&&yy<room.h&&room.furnitureReservations?.has(yy*room.w+xx);
  }

  function floorSolidIndex(room, floor){
    if(floorSolids.has(room))return floorSolids.get(room);
    const index=new Map();
    function add(points,furnishing=false){
      const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length]}));
      const solid={points,edges,furnishing};
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      for(let y=Math.floor(Math.min(...ys));y<=Math.floor(Math.max(...ys));y++)
        for(let x=Math.floor(Math.min(...xs));x<=Math.floor(Math.max(...xs));x++){
          const key=x+':'+y;
          if(!index.has(key))index.set(key,[]);
          index.get(key).push(solid);
        }
    }
    if(room.household||room.home||room.slot==='home'){
      registerLegacyHouseholdSolids(room,points=>add(points,true));
    }else if(room.r>1||room.ruralSite||floor?.building?.ruralSite||room.homesteadId||room.slot==='architect'){
      const shape=regionalShape(room);
      for(const partition of shape.partitions)
        add(floorRectangle(partition.x+.13,partition.y+.13,.73,.73));
      for(const bay of shape.bays){
        const trim=bay.passage||(bay.door&&(bay.surveyed?.065:.16));
        const spans=trim?[[0,trim],[1-trim,1]]:[[0,1]];
        for(const [lo,hi] of spans){
          const a=regionalMix(bay.a,bay.b,lo),b=regionalMix(bay.a,bay.b,hi);
          const inner=([x,y])=>[x-bay.normal[0]*regionalWallThickness,y-bay.normal[1]*regionalWallThickness];
          add([a,b,inner(b),inner(a)]);
        }
      }
      registerRegionalFurnitureSolids(room,floor,points=>add(points,true));
    }else if(room.measuredLevel){
      const fixtures=TallyportArchitecture.measuredFurnishingPlan(room.measured,room.measuredLevel);
      for(const f of room.measuredLevel.fit){
        const [label,x,y,w,h]=f,setup=fixtures.get(f);
        if(/rug|mat|wall art/i.test(label)||label==='Training dummy')continue;
        if(setup?.id)add(BW_FURNISHINGS.footprint(setup.id,setup.pose),true);
        else add(floorRectangle(...TallyportArchitecture.furnishingBase(
          setup?.substitute?['Chest',x,y,Math.min(w,.95),Math.min(h,.65)]:f)),true);
      }
    }
    for(const {x,y,w,h} of room.shopFittings||[])add(floorRectangle(x,y,w,h),true);
    floorSolids.set(room,index);
    return index;
  }

  // Floor coordinates match the renderer. Actor coordinates are converted
  // by the caller so the query can also serve stair landings and restoration.
  function floorSolidHit(room,floor,x,y,nx,ny,radius,contact=false,opening=null,manual=false){
    const index=floorSolidIndex(room,floor);
    // A flight step can overrun the far lip. The arrival check owns the
    // destination floor, while structural edges still check the whole sweep.
    const onFlight=opening&&Math.min(x,nx)>=opening.x+radius&&
      Math.max(x,nx)<=opening.x+opening.w-radius&&y>=opening.y&&y<=opening.y+opening.h;
    for(let row=Math.floor(Math.min(y,ny)-radius);row<=Math.floor(Math.max(y,ny)+radius);row++)
      for(let col=Math.floor(Math.min(x,nx)-radius);col<=Math.floor(Math.max(x,nx)+radius);col++){
        const solids=index.get(col+':'+row);
        if(!solids)continue;
        for(const solid of solids){
          // Conversations and fixed service targets retain their authored
          // interaction reach across a table or counter.
          if((onFlight||contact)&&solid.furnishing)continue;
          const edge=LandmarkFootprints.blockingEdge(solid,x,y,nx,ny,radius,true,manual);
          if(edge)return manual?LandmarkFootprints.tangent(edge,x,y,nx-x,ny-y):edge;
          if(LandmarkFootprints.contains(solid.points,nx,ny))return manual?[0,0]:solid.edges[0];
        }
      }
    return null;
  }

  function buildingFloorHit(m,floor,x,y,nx,ny,radius,contact=false,flight=null,manual=false){
    if(m.estateRoom)return floorSolidHit(m.blds[0],null,x+.5,y+15/16,nx+.5,ny+15/16,radius,contact,null,manual);
    if(m!==world)return null;
    function hit(building){
      const room=floor?venueRoom(floor).blds[0]:building;
      // During a regional flight the other deck can carry furniture over
      // the hero. Only the directed flight inside the painted mouth uses it.
      const opening=flight?.building===building&&!flight.measuredFlight&&flight.type!=='estate'?
        regionalStairOpening(building,flight):null;
      return floorSolidHit(room,floor,x-building.x+.5,y-building.y+.5,
        nx-building.x+.5,ny-building.y+.5,radius,contact,opening,manual);
    }
    if(floor)return hit(floor.building);
    const buildingAt=(x,y)=>{
      const i=Math.round(y)*m.w+Math.round(x);
      return m.venueRoofs?.get(i)||m.estates?.building.get(i);
    };
    const from=buildingAt(x,y),to=buildingAt(nx,ny);
    const originHit=from?.enter?hit(from):null;
    return originHit||(to!==from&&to?.enter?hit(to):null);
  }

  function landmarkStepClear(m,x,y,nx,ny,sealed=false,waterLevel=false,manual=false){
    if(!sealed&&!regionalGradeClear(m,x,y,nx,ny,waterLevel,manual?P:null))return false;
    if(Math.max(Math.abs(nx-x),Math.abs(ny-y))>2&&
      !surfaceEntranceClear(m,x,y,nx,ny,Movement.radius))return false;
    const nearby=m?.landmarkProximity?.get(Math.round(ny)*m.w+Math.round(nx));
    if(!nearby)return true;
    for(const b of nearby){
      const upper=sealed&&P?.venueFloor?.building===b?venueRoom(P.venueFloor).blds[0]:null;
      const shape=upper?upper.measuredCollision||upper.regionalOutline||upper.foundation:
        b.measuredCollision||b.regionalOutline||b.foundation||(!sealed&&(b.harbourCargoCollision||b.surfaceCollision));
      if(!shape)continue;
      if((b.harbourCargoCollision||b.surfaceEntranceCollision)&&LandmarkFootprints.footInside(shape,nx-b.x,ny-b.y))return false;
      if(!LandmarkFootprints.footClear(shape,x-b.x,y-b.y,nx-b.x,ny-b.y,Movement.radius,sealed,manual))return false;
    }
    return true;
  }
  function landmarkStepSlide(m,x,y,nx,ny,sealed){
    const nearby=m?.landmarkProximity?.get(Math.round(ny)*m.w+Math.round(nx));
    if(!nearby)return null;
    for(const b of nearby){
      const upper=sealed&&P?.venueFloor?.building===b?venueRoom(P.venueFloor).blds[0]:null;
      const shape=upper?upper.measuredCollision||upper.regionalOutline||upper.foundation:
        b.measuredCollision||b.regionalOutline||b.foundation||(!sealed&&(b.harbourCargoCollision||b.surfaceCollision));
      if(!shape)continue;
      const slide=LandmarkFootprints.footSlide(shape,x-b.x,y-b.y,nx-b.x,ny-b.y,Movement.radius,sealed);
      if(slide)return slide;
    }
    return null;
  }
  function buildingContactClear(x,y,nx,ny){
    if(buildingFloorHit(world,P.venueFloor,x,y,nx,ny,.015,true))return false;
    const dx=nx-x,dy=ny-y,segments=Math.max(1,Math.ceil(Math.hypot(dx,dy)*2));
    const checked=new Set(),floor=P.venueFloor;
    for(let i=0;i<=segments;i++){
      const cx=Math.round(x+dx*i/segments),cy=Math.round(y+dy*i/segments);
      for(const b of world.landmarkProximity.get(cy*world.w+cx)||[]){
        if(checked.has(b))continue;
        checked.add(b);
        if(floor&&b!==floor.building)continue;
        const shape=floor?(b.measured?venueRoom(floor).blds[0].measuredCollision:null)
          :b.measuredCollision||b.regionalOutline||b.foundation||b.surfaceCollision;
        if(shape&&!LandmarkFootprints.footClear(shape,x-b.x,y-b.y,nx-b.x,ny-b.y,.015,!!floor))return false;
      }
    }
    return true;
  }
  function worldBuilding(m, o, options = {}) {
    const closed = !!options.closed, shape = options.shape || 'rect';
    o.modular = true;
    o.plan = options.plan || worldBuildingPlan(o, options);
    o.diagram = options.diagram;
    // Surface actors use the same tile-center anchor as the diagonal renderer.
    if(options.foundation){
      // A venue floor can inherit the surface's already normalized footprint.
      const foundation=options.foundation;
      o.foundation=m.venue&&foundation.centerFeet===true?foundation:{...foundation,centerFeet:true};
    }
    if(o.foundation&&!m.venue){
      // Bounded tile lookup shared by path searches, physical movement and save recovery.
      m.landmarkCells ||= new Map();
      m.landmarkProximity ||= new Map();
      for(let y=o.y-1;y<=o.y+o.h;y++)for(let x=o.x-1;x<=o.x+o.w;x++){
        const i=y*m.w+x;
        if(x>=o.x&&x<o.x+o.w&&y>=o.y&&y<o.y+o.h)m.landmarkCells.set(i,o);
        if(!m.landmarkProximity.has(i))m.landmarkProximity.set(i,[]);
        m.landmarkProximity.get(i).push(o);
      }
    }
    o.name = options.name || o.name || o.slot;
    if(options.serviceId)o.serviceId=options.serviceId;
    o.enter = closed ? 0 : 1;
    o.fa = 1;
    o.furniture = [];
    const room = ROOMS[o.slot], desired = room ? room.keep : [Math.max(1, o.w - 3), 1];
    let keeper = null;
    for (let radius = 0; radius < Math.max(o.w, o.h) && !keeper; radius++) {
      for (let y = 1; y < o.h - 1 && !keeper; y++) for (let x = 1; x < o.w - 1; x++) {
        if (Math.abs(x - desired[0]) + Math.abs(y - desired[1]) === radius && Buildings.walkable(o.plan, x, y)) { keeper = [x, y]; break; }
      }
    }
    o.room = { fl: o.r === 8 || o.slot === 'bank' ? 'flag' : 'floor', keep: keeper || [1, 1],
      door: o.plan.doors.length ? o.plan.doors[0].x : Math.floor(o.w / 2), fur: [] };
    for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) {
      const i = (o.y + y) * m.w + o.x + x, tile = o.plan.tiles[y * o.w + x];
      if(options.estate){
        m.solid[i] = tile === Buildings.WALL ? 1 : 0;
        continue;
      }
      m.keep[i] = 1; m.o[i] = 0; m.b[i] = o.r; m.reg[i] = o.r;
      if(options.foundation){
        if(m.t[i]===8||m.t[i]===9)m.t[i]=0;
      }else m.t[i] = tile === Buildings.COURT ? 0 : 3;
      m.solid[i] = tile === Buildings.WALL || (closed && tile !== Buildings.VOID) ? 1 : 0;
    }
    const add = (p, x, y) => {
      if (!Buildings.walkable(o.plan, Math.floor(x), Math.floor(y))) return;
      o.furniture.push({ p: 'f' + o.r + '_' + p, x, y });
    };
    if (room) for (const f of room.fur) add(f.p, f.x, f.y);
    else {
      add(o.slot === 'warehouse' ? 'kegs' : 'shelf', 1.5, 1);
      add(o.slot === 'house' || o.slot === 'cottage' ? 'bed' : 'counter', o.w - 2.5, 1);
      if (o.w >= 8 && o.h >= 7) { add('rtable', 2.5, o.h - 3); add('stool', 3.5, o.h - 3); }
      if (shape === 'courtyard') add('bench', 2, Math.floor(o.h / 2));
    }
    return o;
  }
  function worldBuildingPlan(o,options){
    return Buildings.compile({id:options.id||'building-'+o.r+'-'+Geography.toTownSurvey(o.r,o.x,o.y).join('-'),
      x:o.x,y:o.y,w:o.w,h:o.h,shape:options.shape||'rect',diagram:options.diagram,
      doors:options.closed?[]:options.doors||['south']});
  }

  function townEntrancePoints(b,d){
    const x=(b.x+d.x)*T+(d.side==='east'?T:d.side==='west'?0:T/2);
    const y=(b.y+d.y)*T+(d.side==='south'?T:0);
    let doorX=x,sill=y,lintel=y-29;
    if(b.foundation&&!b.measured){
      const edge=b.foundation.edges.find(e=>e.door);
      doorX=(b.x+(edge.a[0]+edge.b[0])/2)*T;
      sill=(b.y+(edge.a[1]+edge.b[1])/2)*T;
      const art=LandmarkArt[(b.townLandmark||b.slot)+'-'+b.r];
      lintel=b.by+1+(art.openAt[1]-art.grade)/K+3;
    }
    const opening=[lintel,(lintel+sill)/2,sill-4].flatMap(y=>[[doorX-3,y],[doorX,y],[doorX+3,y]]);
    const landing=[(b.x+d.outside.x+.5)*T,(b.y+d.outside.y)*T+13];
    return {depth:y+(d.facing.x?T:0),points:opening.concat([landing])};
  }

  function townBuildingCovers(b,x,y){
    const column=Math.floor(x/T-b.x);
    if(column<0||column>=b.w||y>b.by+1)return false;
    if(b.foundation&&!b.measured){
      const kind=b.townLandmark||b.slot, art=LandmarkArt[kind+'-'+b.r],height=art.grade/K;
      const rise=b.by+1-y;
      // The tiered roof narrows toward the top. The lower painted walls still
      // extend above the north edge of the collision footprint.
      const inset=kind==='dojo'?Math.max(1,Math.floor(4*(rise/height)**2*T)/4):1;
      return rise<=height&&x>=b.x*T+inset&&x<=(b.x+b.w)*T-inset;
    }
    const lift=40+(b.storeyLift ?? (['tavern','healer','civic','palace'].includes(b.slot)?38:0));
    const first=Math.max(0,Math.floor(y/T-b.y)),last=Math.min(b.h-1,Math.floor((y+lift)/T-b.y));
    for(let row=first;row<=last;row++)if(b.plan.roof[row*b.w+column])return true;
    return false;
  }

  function townEntranceBlocker(b,d,buildings){
    const {depth,points}=townEntrancePoints(b,d);
    return buildings.find(o=>o!==b&&o.plan&&o.by+1>depth&&points.some(([x,y])=>townBuildingCovers(o,x,y)));
  }

  function townBuildingFits(b,buildings){
    const nearby=buildings.filter(o=>o.plan&&o.r===b.r&&o.x<b.x+b.w+2&&o.x+o.w>b.x-2
      &&o.y+o.h>b.y-18&&o.y<b.y+b.h+18);
    return b.plan.doors.every(d=>!townEntranceBlocker(b,d,nearby))
      &&nearby.every(o=>o.plan.doors.every(d=>!townEntranceBlocker(o,d,[b])));
  }

  function townEntrances(m){
    const buildings=m.blds.filter(b=>b.townCore||b.townLandmark||b.stalls||b.cartographer||b.civic
      ||Geography.inTown(b.x,b.y,8)||m.districts.some(({box})=>b.x>=box[0]&&b.x<=box[2]&&b.y>=box[1]&&b.y<=box[3]));
    const blocked=[];
    for(const b of buildings)for(const d of b.plan?.doors||[]){
      if(b.measured){
        // Measured façades use world-space portals. Sweep each leaf and inspect
        // both approaches in the registered coordinate system.
        for(let k=0;k<d.span;k++){
          const x=d.x+k*d.facing.y,y=d.y+k*d.facing.x,dx=d.facing.x,dy=d.facing.y;
          const open=(xx,yy)=>{
            const i=(b.y+yy)*m.w+b.x+xx,e=m.occ.get(i);
            return !m.solid[i]&&(!e||e.wander||e.kind==='dojo');
          };
          const clear=(xx,yy)=>LandmarkFootprints.footClear(b.measuredCollision,x,y,xx,yy,Movement.radius);
          // A cart may turn along the interior wall beside a work surface.
          const canEnter=[[-dx,-dy],[dy,dx],[-dy,-dx]].some(([sx,sy])=>{
            const xx=x+sx,yy=y+sy;
            return xx>=0&&yy>=0&&xx<b.w&&yy<b.h&&b.plan.roof[yy*b.w+xx]&&open(xx,yy)&&clear(xx,yy);
          });
          const blockedBay=!open(x,y)||!open(x+dx,y+dy)||!clear(x+dx,y+dy)||!canEnter;
          if(blockedBay){blocked.push({b,d,obstacle:null});break;}
        }
        continue;
      }
      const obstacle=townEntranceBlocker(b,d,buildings),at=(b.y+d.outside.y)*m.w+b.x+d.outside.x;
      if(obstacle||m.solid[at]||[d,d.outside,d.inside].some(p=>{const e=m.occ.get((b.y+p.y)*m.w+b.x+p.x);return e&&!e.wander;}))blocked.push({b,d,obstacle});
    }
    return blocked;
  }

  function townRepairEntrances(m){
    for(const {b,d} of townEntrances(m)){
      if(b.foundation)continue;
      const current=b.plan.doors.findIndex(door=>door.side===d.side&&door.offset===d.offset);
      if(current<0)continue;
      const specs=b.plan.doors.map(({side,offset})=>({side,offset}));
      const offsets=Array.from({length:b.w-2},(_,i)=>i+1).sort((a,c)=>Math.abs(a-d.offset)-Math.abs(c-d.offset));
      for(const offset of offsets){
        specs[current]={side:'south',offset};
        let plan;
        try{plan=worldBuildingPlan(b,{id:b.plan.id,shape:b.plan.shape,diagram:b.diagram,doors:specs});}
        catch(error){if(!error.message.startsWith('No straight wall'))throw error;continue;}
        const next=plan.doors[current],at=p=>(b.y+p.y)*m.w+b.x+p.x;
        if(!m.seen[at(next.outside)]||!chartOpen(m,b.x+next.outside.x,b.y+next.outside.y)
          ||m.solid[at(next.inside)]||m.occ.has(at(next.inside))||m.occ.has(at(next))||m.occ.has(at(d))
          ||townEntranceBlocker(b,next,m.blds))continue;
        m.solid[at(d)]=1;
        m.solid[at(next)]=0;
        b.plan=plan;
        b.doorMotion=null;
        venueStreet(m,b);
        break;
      }
    }
  }
  function worldView(o) {
    const visualRegion=o.estateStyle||o.r;
    const meadow=o.walkInEstate&&o.plan.shape==='courtyard'&&img('g/meadow.webp');
    return WORLD_BUILDING_CACHE.get(o, artVer, () => BuildingView.create(o.plan, { piece: key => key==='estate_courtyard'&&meadow?.ok ? meadow.im : key.startsWith('venue_') ? venueProp(key,visualRegion).c : worldPiece(o.pokerGallery&&key==='floor8'?'floor1':key), r: visualRegion,
        roofFamily: o.roofFamily || (o.r === 2 || o.r === 4 ? 3 : o.r === 5 || o.r === 8 ? 4 : o.r === 6 || o.r === 7 ? 2 : 1),
        furniture: o.furniture, painted: true, foundation:o.measured?null:o.foundation, landmark:o.townLandmark, estate:o.walkInEstate||o.estateUpper,
        storeyLift: o.storeyLift || 0, belowGround: o.belowGround }));
  }
  function worldBuildingFloor(o, g, ox0, oy0, dt) {
    if (o.enter) roomFade(o, dt);
    const paintedFacade=o.townLandmark||o.walkInEstate;
    if(paintedFacade && (o.fa===1 || revealedVenue()?.building===o))return;
    const v = worldView(o);
    if(paintedFacade)g.globalAlpha=1-o.fa;
    g.drawImage(v.floor, o.x * T - ox0, o.y * T - oy0, o.w * T, o.h * T);
    if(paintedFacade)g.globalAlpha=1;
  }
  const openLandmarkFacades = new Map();

  function landmarkFacade(design, open) {
    const closed=img(design.file);
    if(!closed.ok)return null;
    closed.im.hr=1;
    closed.im.sm=1;
    if(!open||!design.open)return closed.im;
    const patch=img(design.open);
    if(!patch.ok)return closed.im;
    if(openLandmarkFacades.has(design))return openLandmarkFacades.get(design);
    // Only a nearby door can open. Bound the decoded full-size composites.
    if(openLandmarkFacades.size===3)openLandmarkFacades.delete(openLandmarkFacades.keys().next().value);
    const image=mk(closed.im.naturalWidth,closed.im.naturalHeight),g=image.getContext('2d');
    image.hr=1;
    image.sm=1;
    g.drawImage(closed.im,0,0);
    g.drawImage(patch.im,...design.openAt);
    openLandmarkFacades.set(design,image);
    return image;
  }
  function worldBuildingLayers(o, list) {
    if(revealedVenue()?.building===o){venueStairLayers(o,list);return;}
    const inside = o.inside, bx = o.x * T, by = o.y * T;
    const design=o.townLandmark&&LandmarkArt[o.townLandmark+'-'+o.r];
    if(design){
      venueDoors(o,list,true);
      const facade=o.fa>0&&landmarkFacade(design,o.doorMotion?.[0]?.amount>=.45);
      if(facade)list.push([o.by+1,facade,bx,o.by+1-design.grade/K,false,1,0,o.fa]);
      if(o.fa>=1)return;
    }
    const v=worldView(o);
    for (const a of v.walls.concat(v.furniture)) {
      list.push([by + a.sortY, a.image, bx + a.x, by + a.y, false, 1, 0,
        (inside && a.front ? .16 : 1)*(design?1-o.fa:1)]);
    }
    if (!design && o.fa > 0) list.push([o.by + 1, v.roof, bx, by - v.wallHeight - (o.storeyLift || 0), false, 1, 0, o.fa]);
    if(tallyView&&map.estateRoom?.floor===0&&o.indoor){
      const door=o.plan.doors.find(d=>d.side==='south');
      if(door){
        // The old room uses a doorstep action one tile inside the registered
        // south opening. Keep its frame legible through the faded frontage.
        const center=o.x+door.x+.5,sill=o.y+door.y+1,head=2.05;
        const left=[center-.5,sill],right=[center+.5,sill],depth=center+sill;
        const {project,focus}=tallyView;
        const opening=[project(...left,head),project(...right,head),project(...right),project(...left)];
        list.push([depth,null,g=>{
          TallyportArchitecture.thresholdFrame(g,project,left,right,head,[0,1],focus,depth,o.r);
          TallyportArchitecture.innerDoorTrim(g,opening);
          if(focus&&depth>focus.depth)TallyportArchitecture.innerDoorTrim(g,opening,focus);
        }]);
      }
    }
    if(!design)venueDoors(o,list);
    venueStairLayers(o,list);
  }
  function worldHeroSort(by) {
    if (map !== world || !P) return by;
    const nearby=world.landmarkProximity?.get(P.y*world.w+P.x);
    if(nearby)for(const b of nearby){
      const x=P.fx-b.x+.5,y=P.fy-b.y+15/16;
      for(const {a,b:end,front} of b.foundation?.edges||[]){
        if(!front||x<a[0]||x>end[0])continue;
        const contact=a[1]+(x-a[0])*(end[1]-a[1])/(end[0]-a[0]);
        if(y>=contact)by=Math.max(by,b.by+1.1);
        break;
      }
    }
    const court = world.blds.find(o => o.modular && o.plan.shape === 'courtyard'
      && buildingContainsPlayer(o,false) && !buildingContainsPlayer(o));
    return court ? Math.max(by, court.by + 2) : by;
  }
  // Composite the existing painted road materials once per cached ground
  // chunk. Coordinates stay in the same world space as the ground patterns.
  function harbourWalkSurface(g,x0,y0){
    if(x0>1025||y0>2182||x0+CS<953||y0+CS<2080)return;
    g.save();
    g.lineJoin=g.lineCap='round';
    for(const {width,material,points,bounds:[l,t,r,b]} of TallyportPlan.walks){
      if(r<x0||b<y0||l>x0+CS||t>y0+CS)continue;
      const paving=gpat(material);
      if(!paving)continue;
      const px=v=>(v+.5)*TS;
      g.beginPath();
      g.moveTo(px(points[0][0]),px(points[0][1]));
      for(let i=1;i<points.length-1;i++){
        const [x,y]=points[i],[u,v]=points[i+1];
        g.quadraticCurveTo(px(x),px(y),px((x+u)/2),px((y+v)/2));
      }
      const last=points[points.length-1];
      g.lineTo(px(last[0]),px(last[1]));
      g.strokeStyle=paving;
      g.lineWidth=TS*(width+.28);g.globalAlpha=.38;g.stroke();
      g.lineWidth=TS*width;g.globalAlpha=1;g.stroke();
    }
    const {x,y}=TallyportPlan.fountain;
    if(x0<x+5&&x0+CS>x-5&&y0<y+5&&y0+CS>y-5){
      for(const [radius,width,material] of [[3.1,1.45,'quay'],[3.12,.32,'cobble']]){
        const paving=gpat(material);if(!paving)continue;
        g.strokeStyle=paving;g.lineWidth=TS*width;
        g.beginPath();g.arc((x+.5)*TS,(y+.5)*TS,radius*TS,0,Math.PI*2);g.stroke();
      }
    }
    g.restore();
  }
  function worldPaintSurface(m, g, x0, y0) {
    if (!m.surface) return;
    for (let y = y0; y < Math.min(m.h, y0 + CS); y++) for (let x = x0; x < Math.min(m.w, x0 + CS); x++) {
      const surface=m.surface[y*m.w+x];
      if(surface>=4)continue; // Loose shore materials already fade into the ground.
      if(surface===2&&m.campHull?.has(y*m.w+x))continue;
      const key=WORLD_SURFACE[surface],pattern=key&&gpat(key);
      if(!pattern)continue;
      g.fillStyle=pattern;
      g.fillRect(x*TS,y*TS,TS,TS);
    }
    if(m===world&&m.measuredStairs)harbourWalkSurface(g,x0,y0);
    if(m.regionalGround)return; // The diagonal grade pass owns the complete elevation face.
    const edge = worldPiece('pier_edge');
    if (edge) for (let y = y0; y < Math.min(m.h - 1, y0 + CS); y++) for (let x = x0; x < Math.min(m.w, x0 + CS); x++) {
      if (m.surface[y * m.w + x] !== 2 || m.t[(y + 1) * m.w + x] !== 4) continue;
      if (m.measuredStairs && m.townPublic[y*m.w+x]===1 && m.reg[y*m.w+x]===1) continue;
      const sx = x * TS % edge.width;
      const first = Math.min(TS, edge.width - sx);
      g.drawImage(edge, sx, 0, first, edge.height, x * TS, (y + 1) * TS - 8, first, edge.height);
      if (first < TS) g.drawImage(edge, 0, 0, TS - first, edge.height, x * TS + first, (y + 1) * TS - 8, TS - first, edge.height);
    }
  }
  function worldStamp(m, x0, y0, x1, y1, r, tile, surface = 0) {
    for (let y = Math.max(0, y0); y <= Math.min(m.h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(m.w - 1, x1); x++) {
      const i = y * m.w + x; m.t[i] = tile; m.b[i] = tile === 4 ? 0 : r;
      m.reg[i] = r; m.solid[i] = tile === 4 ? 1 : 0; m.o[i] = 0;
      m.keep[i] = 1; m.surface[i] = surface;
    }
  }


  function namedFreshwater(m,x,y){
    const island=Geography.lakeIslandAt(x,y);
    if(island)return {id:'island:'+island.name,name:island.name,water:true};
    for(const [dx,dy] of [[0,0],[1,0],[0,1],[-1,0],[0,-1]]){
      const i=(y+dy)*m.w+x+dx;
      if(m.t[i]!==4||!m.freshwater?.has(i))continue;
      const part=Geography.freshwaterAt(x+dx,y+dy);
      if(!part)continue;
      const cove=part.habitat==='lake-cove';
      return {id:cove?'lake-south-cove':part.name,name:cove?'South Cove':part.name,water:true};
    }
    return null;
  }
  function worldRiverCrossings(m) {
    const index=(x,y)=>y*m.w+x;
    // The survey adds the architects after freshwater. Reserve their approach
    // tiles here before grades are assigned to neighbouring bridge ramps.
    const futureApproaches=new Set();
    for(let r=1;r<RegionalTownPlans.architects.length;r++){
      const [sx,sy,w,h,side,offset,walk]=RegionalTownPlans.architects[r];
      const [ox,oy]=Geography.fromTownSurvey(r,sx,sy);
      const [x,y]=PilgrimageTownPlan.destination(r,ox,oy);
      if(x!==ox||y!==oy){
        futureApproaches.add(side==='east'?index(x+w,y+offset):index(x+offset,y+h));
      }else for(const [u,v] of walk)futureApproaches.add(index(...Geography.fromTownSurvey(r,u,v)));
    }
    for(const [x,y,w,h] of [...Object.values(lakefront.protectedLots),...Object.values(lakefront.parcels).map(p=>[...p.at,...p.span])])
      for(let yy=y;yy<=y+h;yy++)for(let xx=x;xx<x+w;xx++)futureApproaches.add(index(xx,yy));
    const parcel=(x,y)=>m.venueRoofs?.has(index(x,y))||m.doorApproaches?.has(index(x,y))||futureApproaches.has(index(x,y));
    const plans=WorldAtlas.townBridges.map(([name,x0,y0,x1,y1])=>
      [name,Math.round((x0+x1)/2),y0,true,y1-y0+1]);
    plans.push(...WorldAtlas.countryBridges.map(plan=>[...plan,2]));
    for(const [name,[x,y],[nx,ny]] of [...lakefront.crossings,...WorldAtlas.splitWeirCrossings]){
      plans.push([name,Math.round((x+nx)/2),Math.round((y+ny)/2),y===ny,2]);
    }
    plans.push(...northernRoadBridgePlans(m));
    m.raisedBridges=[];
    for(const [name,x,y,across,width,routeId] of plans){
      const point=(along,side=0)=>across?[x+along,y+side]:[x+side,y+along];
      const cell=(along,side)=>index(...point(along,side));
      let left=Infinity,right=-Infinity;
      for(let d=-18;d<=18;d++)for(let side=0;side<width;side++){
        if(!m.freshwater.has(cell(d,side)))continue;
        left=Math.min(left,d);right=Math.max(right,d);
      }
      if(left===Infinity)throw Error("No surveyed water at "+name);
      const moving=name==='Market bridge';
      // At the port the placement road already covers the pond on
      // the east bank. Carry the deck past it to a dry stair landing.
      const covered=i=>name==='Kell harbour bridge'&&m.roadScratch.flooded.has(i);
      const bridgeTreads=moving?0:16;
      // Bridge-water clearance describes the available sailing route. The
      // Market leaves separately control entry at the helm.
      const headroom=3.5,deckHeight=moving?.68:headroom+.25,run=moving?3:6;
      const wet=along=>{
        for(let side=0;side<width;side++){
          const i=cell(along,side);
          if(m.t[i]===4||covered(i))return true;
        }
        return false;
      };
      if(!moving){
        // Older side channels are also water. Set the stairs back beyond any
        // pool that would otherwise surround the foot of a flight.
        for(const direction of [-1,1]){
          let end=direction<0?left:right;
          for(let d=1;d<=run+1;d++){
            const next=end+direction*d;
            if(!wet(next))continue;
            if(Math.abs(next)>48)throw Error('No dry stair approach for '+name);
            end=next;d=0;
          }
          if(direction<0)left=end;
          else right=end;
        }
      }
      const landingOffset=moving?1:1.25;
      const levelWest=left-landingOffset,levelEast=right+landingOffset;
      const slopeRun=run-(moving?1:0);
      // Seat the hinges on the banks so the raised leaf thickness clears the water.
      const bridge=moving?MarketDrawbridge.create(x+left-.19,x+right+1.19,y+.22,y+width-.22,deckHeight):null;
      if(bridge)m.marketDrawbridge=bridge;
      const knots=[[left-run,0],[levelWest,deckHeight],[levelEast,deckHeight],[right+run,0]]
        .map(([along,z])=>[...point(along),z]);
      const steps=[];
      const along=across?x:y;
      const supports=bridgeTreads?{banks:[along+left,along+right+1],run:.90,foot:2.25,depth:.22}:null;
      const crossing={name,knots,width,steps,moving,bridgeTreads,supports,routeId};
      for(let side=0;side<width;side++)for(let d=left-run;d<=right+run;d++){
        const [xx,yy]=point(d,side),i=index(xx,yy);
        if(parcel(xx,yy))continue;
        const fraction=Math.min(1,(d-left+run)/slopeRun,(right+run-d)/slopeRun);
        const water=m.freshwater.has(i)||(!moving&&m.t[i]===4)||covered(i);
        m.t[i]=water?6:moving?3:2;
        m.surface[i]=0;
        m.keep[i]=1;m.solid[i]=0;m.o[i]=0;m.fo[i]=0;
        if(water){
          const atBrace=supports&&(d===left||d===right);
          m.bridgeWater.set(i,atBrace?supports.foot-supports.depth:headroom);
        }
        if(bridge&&d>=left&&d<=right)bridge.cells.add(i);
        if(bridgeTreads&&water)(m.steppedBridgeWater??=new Set()).add(i);
        steps.push([i,bridgeTreads?regionalLaneGrade(crossing,xx,yy):fraction*deckHeight,water]);
      }
      m.raisedBridges.push(crossing);
    }
  }

  function fitBridgeCaches(m) {
    const decks=new Set(m.raisedBridges.flatMap(bridge=>bridge.steps.map(([i])=>i)));
    for(const cache of m.ents){
      if(cache.kind!=='cache'||!decks.has(cache.y*m.w+cache.x))continue;
      const bank=shorelineRing(m,[cache.x,cache.y],(x,y)=>{
        const i=y*m.w+x;
        return m.reg[i]===cache.r&&m.seen[i]&&m.t[i]<2&&!m.keep[i]&&!m.solid[i]&&!m.occ.has(i);
      },12);
      if(!bank)continue;
      sit(m,cache,...bank);
      m.keep[bank[0]+bank[1]*m.w]=1;
    }
  }

  function worldFreshwater(m) {
    const flooded=m.freshwater=new Set(),landworks=m.freshwaterLandworks=new Set();
    m.bridgeWater=new Map();
    m.riverSandbars=new Map();
    const landmarks=[];
    Geography.forEachFreshwater((x,y,water)=>{
      const i=y*m.w+x;
      if(water.outlet)m.tallyRiver.add(i);
      flooded.add(i);
      m.t[i]=4;
      m.b[i]=12;
      m.solid[i]=1;
      m.o[i]=m.fo[i]=0;
      m.keep[i]=1;
      m.surface[i]=0;
    });
    for(const [id,cells] of Geography.riverBars()){
      const dry=[];
      for(const i of cells){
        if(m.t[i]===4||m.keep[i]||m.occ.has(i))continue;
        m.t[i]=5;m.surface[i]=0;m.o[i]=0;m.fo[i]=0;m.solid[i]=0;m.keep[i]=1;
        if(m.b[i]===9)m.b[i]=m.reg[i];
        landworks.add(i);
        dry.push(i);
      }
      m.riverSandbars.set(id,dry);
    }
    worldRiverCrossings(m);
    const isFlooded=(x,y)=>flooded.has(y*m.w+x);
    const propDry=p=>!isFlooded(p.x,p.y);
    m.props=m.props.filter(propDry);

    const lockLand=(x,y,k,surface=0,reserved=false)=>{
      if(isFlooded(x,y))return;
      const i=y*m.w+x;
      worldStamp(m,x,y,x,y,Geography.region(x,y),k,surface);
      if(reserved)landworks.add(i);
      m.fo[i]=0;
    };
    // A short public land approach connects the launch to the south bank.
    for(const i of flooded){
      const x=i%m.w,y=Math.floor(i/m.w),part=Geography.freshwaterAt(x,y);
      for(const [dx,dy] of D4){
        const tx=x+dx,ty=y+dy,j=ty*m.w+tx;
        if(!Geography.land(tx,ty)||m.t[j]>1||m.keep[j]||m.solid[j]||m.o[j])continue;
        lockLand(tx,ty,5,part.substrate==="rock"?5:0);
      }
    }
    // Working piers end on the margin of the basin, outside the bridge and
    // river channel. Hull routing treats the deck perimeter as shore.
    for(const [name,start,y,end] of lakefront.piers){
      const dir=Math.sign(end-start);
      if(isFlooded(start,y)||!isFlooded(end,y))throw Error('Unusable waterfront span for '+name);
      for(let x=start;x!==end+dir;x+=dir){
        const i=y*m.w+x;
        if(m.bridgeWater.has(i)||m.solid[i]&&m.occ.has(i))throw Error('Obstructed waterfront span for '+name);
        worldStamp(m,x,y,x,y,4,6,2);
        flooded.delete(i);landworks.add(i);
      }
      landmarks.push({id:'pier:'+name.toLowerCase().replaceAll(' ','-'),kind:'waterside',name,x:end,y,r:4});
    }
    const launch=Geography.lakeLaunch;
    for(let x=launch.x-6;x<=launch.x+6;x++)for(let y=launch.y;y<=launch.y+3;y++){
      const i=y*m.w+x;
      if(y===launch.y&&isFlooded(x,y)){
        m.t[i]=6;m.b[i]=launch.region;m.solid[i]=0;m.surface[i]=2;m.keep[i]=1;
        flooded.delete(i);landworks.add(i);
      }else lockLand(x,y,2,0,true);
    }
    for(let y=launch.y-12;y<=launch.y+1;y++)for(let x=launch.x-20;x<=launch.x+20;x++){
      const i=y*m.w+x;
      if(m.keep[i]||m.solid[i]&&!m.o[i]||m.occ.has(i))continue;
      if([[1,0],[0,1],[-1,0],[0,-1]].some(([dx,dy])=>Geography.freshwaterAt(x+dx,y+dy)?.habitat==='lake-cove'))
        lockLand(x,y,5,0,true);
    }
    // Steam pools elsewhere on Cinderwick remain hot. A gravel rim and an
    // approach from the established road make this isolated cold spring usable.
    const [springX,springY]=Geography.fromTownSurvey(5,132,537);
    for(let y=springY;y<=springY+24;y++)for(let x=springX;x<=springX+26;x++){
      const i=y*m.w+x;
      if(m.t[i]!==4||m.pal[m.b[i]].liquid!=='lava')continue;
      if([[1,0],[0,1],[-1,0],[0,-1]].some(([dx,dy])=>Geography.freshwaterAt(x+dx,y+dy)?.habitat==='spring-pond'))
        lockLand(x,y,5,4,true);
    }
    for(let x=springX;x<=springX+3;x++)lockLand(x,springY+11,2,0,true);
    for(const island of Geography.lakeIslands){
      const [ix,iy]=island.at;
      for(let y=iy-18;y<=iy+18;y++)for(let x=ix-18;x<=ix+18;x++){
        if(Geography.lakeIslandAt(x,y)!==island)continue;
        if(island.terrain==='rock')lockLand(x,y,5,5);
        else if(Geography.freshwaterAt(x-1,y)||Geography.freshwaterAt(x+1,y)||
                Geography.freshwaterAt(x,y-1)||Geography.freshwaterAt(x,y+1))lockLand(x,y,5);
        else lockLand(x,y,1);
      }
      landmarks.push({id:'water:'+island.name.toLowerCase().replaceAll(' ','-'),
        kind:'sailingsite',name:island.name,x:ix,y:iy,r:island.region});
    }

    // The native world already placed everything outside these surveyed shapes.
    // Move any drowned hunting anchor to comparable reachable ground, with the
    // same encounter identity, and leave all clear anchors exactly in place.
    m.seen=worldReach(m);
    fitBridgeCaches(m);
    for(const t of m.terr){
      const published=t.starterGulls&&WorldAtlas.huntDestinations.get('hunt:1:b102')?.center;
      if(published&&chartDry(m,...published)){
        [t.x,t.y]=published;
        continue;
      }
      if(!isFlooded(t.x,t.y))continue;
      const [x,y]=shorelineRing(m,[t.x,t.y],(x,y)=>{
        const i=y*m.w+x;
        return m.t[i]<2&&!m.solid[i]&&!m.keep[i]&&m.seen[i]&&m.reg[i]===t.r;
      })||[t.x,t.y];
      [t.x,t.y]=[x,y];
    }
    for(const island of Geography.lakeIslands){
      const [ix,iy]=island.at;
      for(let y=iy-18;y<=iy+18;y++)for(let x=ix-18;x<=ix+18;x++)
        if(Geography.lakeIslandAt(x,y)===island)m.seen[y*m.w+x]=1;
    }

    // Register marked freshwater destinations at a bank when footsteps reach
    // them. The island destinations can be routed to by skiff on the chart.
    const wetProfile=(x,y)=>isFlooded(x,y)&&m.t[y*m.w+x]===4&&Geography.freshwaterAt(x,y);
    for(const part of Geography.freshwaterBodies){
      const [cx,cy]=part.points[0];
      const at=shorelineRing(m,[cx,cy],(x,y)=>{
        const i=y*m.w+x;
        return m.seen[i]&&!m.solid[i]&&m.t[i]!==4&&[[0,1],[0,-1],[1,0],[-1,0]].some(([dx,dy])=>
          wetProfile(x+dx,y+dy)?.name===part.name);
      },30);
      if(at)landmarks.push({id:'water:'+part.name.toLowerCase().replaceAll(' ','-'),
        kind:'waterside',name:part.name,x:at[0],y:at[1],r:part.region});
    }
    m.waterLandmarks=landmarks;

    // Reuse the existing water plants and keep the public ramp and deep channel clear.
    if(AD?.places)Geography.forEachFreshwater((x,y,{cover,bank,region})=>{
      if(bank>3||!['reed','weed'].includes(cover)||!wetProfile(x,y)||
         Math.hypot(x-launch.x,y-launch.y)<7||hash(x,y,127)<.945)return;
      const kind=bank===1&&cover==='reed'?'reeds':'lilies';
      if(AD.places[kind])m.props.push({x,y,kind:'pi_'+kind,r:region,solid:0});
    });
  }

  function shorelineRing(m,origin,usable,radius=180) {
    if(!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isFinite))return null;
    const [x0,y0]=origin.map(Math.round);
    for(let d=0;d<=radius;d++)for(let dy=-d;dy<=d;dy++){
      const step=Math.abs(dy)===d?1:2*d;
      for(let dx=-d;dx<=d;dx+=step){
        const x=x0+dx,y=y0+dy;
        if(x>=2&&y>=2&&x<m.w-2&&y<m.h-2&&usable(x,y))return [x,y];
      }
    }
    return null;
  }
  function worldPrepareGround(m) {
    m.surface = new Uint8Array(m.w * m.h);
    for (let i = 0; i < m.t.length; i++) if (m.t[i] === 5) {
      if (m.reg[i] === 5) m.surface[i] = 4;
      else if (m.reg[i] === 6 || m.reg[i] === 7) m.surface[i] = 5;
    }
    m.districts = [];
    for (let r = 1; r <= 8; r++) {
      if(r===4){
        // Grade the occupied envelopes individually. The fields, old crossing,
        // water approaches and private homestead retain their own terrain.
        for(const {at:[x,y],span:[w,h]} of Object.values(lakefront.parcels))
          for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
            if(Geography.inlandWater(xx,yy))throw Error('Wet foundation at '+xx+','+yy);
            worldStamp(m,xx,yy,xx,yy,r,0);
          }
        continue;
      }
      const a = Geography.city(r);
      worldStamp(m, ...a.slice(0, 2), ...a.slice(2), r, r === 8 ? 3 : 0, r === 8 ? 3 : 0);
    }
    const survey=(r,x0,y0,x1,y1,tile,surface)=>worldStamp(m,
      ...Geography.fromTownSurvey(r,x0,y0),...Geography.fromTownSurvey(r,x1,y1),r,tile,surface);
    // Keep both working basins connected to the sea in the expanded coast.
    survey(1,210,908,291,984,4);
    survey(1,292,908,299,984,3,1);
    for(const y of [931,950,972])survey(1,238,y,294,y+2,6,2);
    survey(1,278,931,294,941,6,2);
    survey(1,299,929,320,932,2);
    m.districts.push(...lakefront.districts.map(([name,box])=>({name,r:4,box})));
    m.spots.dock=Geography.fromTownSurvey(1,288,931);
    m.spots.pierfish=Geography.fromTownSurvey(1,236,932);
    m.districts.push({name:"Tallyport Harbour",r:1,box:[...Geography.fromTownSurvey(1,238,908),...Geography.fromTownSurvey(1,302,985)]});
    const gradeTownParcel=(x,y,w,h)=>{
      for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
        const i=yy*m.w+xx;
        if(m.t[i]===4&&m.b[i]!==0&&Geography.land(xx,yy))worldStamp(m,xx,yy,xx,yy,1,0);
      }
    };
    for(const b of TallyportPlan.buildings)gradeTownParcel(b.x,b.y,b.w,b.h);
    for(const [,x,y,w,h,kind] of TallyportPlan.roads)if(kind!=="deck")gradeTownParcel(x,y,w,h);
    for(const spur of TallyportPlan.spurs)for(const [x,y] of spur.path)gradeTownParcel(x,y,1,1);
    const capital=(x0,y0,x1,y1,tile,surface)=>worldStamp(m,x0,y0,x1,y1,8,tile,surface);
    capital(833,709,839,713,3,1);
    capital(831,717,839,725,3,1);
    capital(840,709,845,751,3,1);
    capital(829,735,841,737,6,2);
    capital(830,747,841,749,6,2);
    capital(845,734,851,738,3,1);
  }
  function worldRoad(m, a, b, rect, tile = 2, provisional = false) {
    const n = m.w * m.h;
    if (!m.roadScratch) m.roadScratch = { prev: new Int32Array(n), queue: new Int32Array(n) };
    const {prev,queue}=m.roadScratch;
    const sx = Math.round(a[0]), sy = Math.round(a[1]), tx = Math.round(b[0]), ty = Math.round(b[1]);
    const start = sy * m.w + sx, goal = ty * m.w + tx, mass = Geography.landmass(sx, sy);
    if (!mass || mass !== Geography.landmass(tx, ty)) return false;
    let head = 0, tail = 0; queue[tail++] = start; prev[start] = -1;
    const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    while (head < tail && !prev[goal]) {
      const at = queue[head++], x = at % m.w, y = Math.floor(at / m.w);
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy, i = ny * m.w + nx;
        if (nx < 2 || ny < 2 || nx >= m.w - 2 || ny >= m.h - 2 || prev[i]
          || Geography.landmass(nx, ny) !== mass || (m.solid[i] && m.keep[i] && !m.o[i] && i !== goal)
          || m.roadParcels?.has(i)) continue;
        prev[i] = at + 1; queue[tail++] = i;
      }
    }
    if(!prev[goal]){
      for(let i=0;i<tail;i++)prev[queue[i]]=0;
      return false;
    }
    // Tile 6 also marks dry marsh paths and docks. Remember just flooded roadbeds.
    const flooded=m.roadScratch.flooded??=new Set();
    // Keep the placement survey intact through seeded population. Remember
    // its dry cuts separately so the final fitting can retire a bare elbow
    // without disturbing pre-existing paving, protected lots or wet ground.
    const track=tile===2&&!provisional?[]:null;
    // Town links and ferry links will get a final alignment. A launch,
    // bypass or service lane using the same footprint owns it permanently.
    const cuts=m.roadScratch.cuts??=new Map();
    function remember(i){
      if(!provisional)cuts.delete(i);
      else if(m.t[i]<=1||m.t[i]===9||m.t[i]===5||m.t[i]===4)cuts.set(i,m.t[i]===9?0:m.t[i]);
    }
    const verge=m.roadScratch.verge??=new Map();
    for (let at = goal; at !== start;) {
      const x = at % m.w, y = Math.floor(at / m.w);
      remember(at);
      if(tile===2){
        track?.push([x,y]);
        for(let v=at-m.w;v<=at+m.w;v+=m.w)for(let i=v-1;i<=v+1;i++){
          // rect grades loose rock to earth. Never put a cliff back.
          if(!m.keep[i]&&(m.t[i]<=1||m.t[i]===9))verge.set(i,m.t[i]===9?0:m.t[i]);
        }
      }
      if(m.t[at]===4)flooded.add(at);
      rect(x, y, x, y, tile, 1);
      const prior=prev[at]-1, dy=tile===6&&Math.abs(prior-at)===1?1:0, dx=1-dy;
      const edge=at+dx+dy*m.w;
      if (Geography.landmass(x+dx,y+dy)===mass && !m.solid[edge] && !m.roadParcels?.has(edge)){
        remember(edge);
        if(m.t[edge]===4)flooded.add(edge);
        rect(x+dx,y+dy,x+dx,y+dy,tile,0);
      }
      at = prior;
    }
    remember(start);
    if(m.t[start]===4)flooded.add(start);
    rect(sx,sy,sx,sy,tile,1);
    if(track?.length>=6){
      track.push([sx,sy]);
      (m.roadScratch.tracks??=[]).push(track);
    }
    for(let i=0;i<tail;i++)prev[queue[i]]=0;
    return true;
  }
  function worldLakefrontWalks(m,rect,put,lamp) {
    const [left,top,right,bottom]=lakefront.bounds;
    const dry=(x,y)=>{
      const i=y*m.w+x;
      return Geography.land(x,y)&&!Geography.inlandWater(x,y)&&!m.roadParcels.has(i)&&!m.occ.has(i)
        &&(!m.solid[i]||m.o[i])&&m.surface[i]!==2;
    };
    const walk=Navigation.create(right-left+1,bottom-top+1,(x,y)=>dry(left+x,top+y));
    const local=([x,y])=>[x-left,y-top];
    m.shoreSurvey=new Set();
    for(const lane of lakefront.shoreWalks)for(let step=1;step<lane.length;step++){
      const route=walk.route(local(lane[step-1]),local(lane[step]));
      if(!route)throw Error('No dry waterfront walk at '+lane[step].join(','));
      for(const [x,y] of route.path){
        const xx=left+x,yy=top+y;
        m.shoreSurvey.add(yy*m.w+xx);
        rect(xx,yy,xx,yy,3,0);
        m.townPublic[yy*m.w+xx]=4;
      }
    }
    for(const [x,y,kind] of lakefront.pierWorks){
      if(!dry(x,y)||m.townPublic[y*m.w+x])continue;
      rect(x,y,x,y,5,0);
      put(x,y,kind,4);
    }
    for(const [x,y] of [[1093,1603],[1111,1614],[1144,1612],[1153,1607]])
      if(dry(x,y)&&!m.townPublic[y*m.w+x])lamp(x,y,4);
  }

  // Fit only after the launch, piers and seeded scenery are in place.
  // Keep the old dry survey traversable even where it becomes grass.
  function fitLakePromenades(m){
    const overlaps=savedPlotGuard(),lane={plank:true,knots:[[1085,1606,0],[1153,1606,0]]};
    const runs=new Set(),index=(x,y)=>y*m.w+x;
    for(const points of lakefront.promenades)PilgrimageTownPlan.walk(points,(x,y)=>runs.add(index(x,y)));
    for(const [,x,y,end] of lakefront.piers)PilgrimageTownPlan.walk([[x,y],[end,y]],(u,v)=>runs.add(index(u,v)));
    const previous=m.shoreSurvey;
    delete m.shoreSurvey;
    // A returning household can have a claim on a former bank. Keep its
    // original walk intact if the new alignment cannot be fitted safely.
    for(const i of runs)if(m.t[i]===4||m.solid[i]&&!m.o[i]||m.occ.has(i)||m.regionalLanes.has(i)||
      overlaps(i%m.w,Math.floor(i/m.w)))return;
    for(const i of previous)if(m.t[i]===3&&!runs.has(i)){
      m.t[i]=0;m.townPublic[i]=0;
    }
    for(const i of runs){
      m.t[i]=6;m.surface[i]=2;m.o[i]=m.fo[i]=m.solid[i]=0;
      m.townPublic[i]=4;m.keep[i]=1;
      m.regionalLanes.set(i,lane);
    }
    // Retain the working pier edges on the shore. The lane supplies a
    // constant foot height even beside the graded water bed.
    m.lakePromenade=runs;
    fitLakeMoorings(m);
  }

  function worldReach(m) {
    // The final reach pass replaces the temporary island flags. Flood only
    // from surveyed landing steps, leaving rock-enclosed cells inaccessible.
    const starts=[1,2,5].map(townArrival);
    for(const {landing} of m.livingIslands?.sites||[]){
      if(BoatRoutes.dry(m,...landing))starts.push(landing);
    }
    return reach(m,starts);
  }

  function fitRegionalTravelRoads(m){
    const index=(x,y)=>y*m.w+x;
    const outside=(x,y)=>chartRouteOpen(m,x,y)&&!m.venueRoofs.has(index(x,y));
    const street=(x,y)=>outside(x,y)&&(m.townPublic[index(x,y)]||[2,3,6].includes(m.t[index(x,y)]));
    const clear=(x,y,nx,ny)=>landmarkStepClear(m,x,y,nx,ny);
    const streets=Navigation.create(m.w,m.h,street,clear);
    const land=Navigation.create(m.w,m.h,outside,clear);
    const nearbyRoad=at=>shorelineRing(m,at,street,18)||shorelineRing(m,at,outside,18);
    function paint(path,left=0,top=0,provisional=false){
      for(const [u,v] of path){
        const x=u+left,y=v+top,i=index(x,y);
        if(!provisional)m.roadScratch.cuts.delete(i);
        if(street(x,y))continue;
        if(provisional&&(m.t[i]<=1||m.t[i]===5))m.roadScratch.cuts.set(i,m.t[i]);
        m.t[i]=2;m.keep[i]=1;m.o[i]=0;m.fo[i]=0;
      }
    }
    function joinNearby(from,to,provisional=false){
      if(!from||!to||streets.route(from,to,[],6000))return;
      let path;
      for(const pad of [12,36,96]){
        const left=Math.max(1,Math.min(from[0],to[0])-pad),top=Math.max(1,Math.min(from[1],to[1])-pad);
        const right=Math.min(m.w-2,Math.max(from[0],to[0])+pad),bottom=Math.min(m.h-2,Math.max(from[1],to[1])+pad);
        const local=Navigation.create(right-left+1,bottom-top+1,(x,y)=>outside(x+left,y+top),
          (x,y,nx,ny)=>clear(x+left,y+top,nx+left,ny+top));
        path=local.route([from[0]-left,from[1]-top],[to[0]-left,to[1]-top])?.path;
        if(!path)continue;
        paint(path,left,top,provisional);
        return;
      }
    }
    m.existingTravelPaths=new Map();
    function ensureRoad(from,to,label){
      const streetPath=from&&to&&streets.route(from,to);
      if(streetPath)return streetPath.path;
      const trail=from&&to&&land.route(from,to);
      if(!trail)throw Error('No continuous dry road for '+label);
      paint(trail.path,0,0,true);
      return trail.path;
    }
    function joinFixedBridgeBank(bridge,tip,dx,dy){
      const [x,y]=tip;
      const width=bridge.width;
      const camp=m.fixedCamps?.get(bridge.routeId);
      const towardCamp=camp&&(camp.fire.x-x)*dx+(camp.fire.y-y)*dy>=0;
      const pads=towardCamp ? new Set(camp.pads.map(p=>index(...p))) : null;
      const starts=Array.from({length:width},(_,side)=>[x+side*Math.abs(dy),y+side*Math.abs(dx)])
        .filter(p=>outside(...p));
      const queue=starts.slice(),prior=new Map(starts.map(p=>[index(...p),null]));
      for(let head=0;head<queue.length;head++){
        const at=queue[head],[u,v]=at;
        const distance=Math.abs(u-x)+Math.abs(v-y);
        if(pads ? pads.has(index(u,v)) : distance>=3&&street(u,v)){
          const path=[];
          for(let p=at;p;p=prior.get(index(...p)))path.push(p);
          paint(path);
          return;
        }
        for(const [sx,sy] of chartSteps){
          const nx=u+sx,ny=v+sy,id=index(nx,ny);
          if(prior.has(id)||Math.abs(nx-x)+Math.abs(ny-y)>96||(nx-x)*dx+(ny-y)*dy<0||
            m.regionalDecks.has(id)||m.t[id]===6||!outside(nx,ny)||!clear(u,v,nx,ny))continue;
          prior.set(id,at);queue.push([nx,ny]);
        }
      }
      throw Error('No dry road from '+bridge.name+' at '+x+','+y);
    }
    // The initial roads guide settlement placement. Water and final building
    // grades can cut short sections, so fit those joins against final collision.
    for(const [a,b,waypoints] of WorldAtlas.roads){
      const junctions=[townArrival(a),...waypoints,townArrival(b)].map(nearbyRoad);
      for(let i=1;i<junctions.length;i++)joinNearby(junctions[i-1],junctions[i],true);
    }
    for(const bridge of m.raisedBridges){
      const tips=[bridge.knots[0],bridge.knots.at(-1)];
      if(bridge.name==='Kell harbour bridge'){
        // Lead the north road around the rail to the foot of the stair.
        const [x,y]=tips[0];
        const turn=WorldRoutes.axisPath([1524,y-1],[x,y-1]);
        if(!WorldRoutes.audit([...turn,[x,y]],outside,clear))paint(turn);
      }
      for(const [i,[x,y]] of tips.entries()){
        const [ax,ay]=tips[1-i],dx=Math.sign(x-ax),dy=Math.sign(y-ay);
        if(!bridge.moving){
          joinFixedBridgeBank(bridge,[x,y],dx,dy);
          continue;
        }
        const anchor=shorelineRing(m,[x+4*dx,y+4*dy],(u,v)=>street(u,v)&&
          !m.regionalDecks.has(index(u,v))&&((u-x)*dx+(v-y)*dy)>=0,36);
        if(anchor)joinNearby(nearbyRoad([x,y]),anchor);
      }
    }
    for(const [a,b] of WorldAtlas.roads){
      m.existingTravelPaths.set(a+'-'+b,ensureRoad(nearbyRoad(townArrival(a)),nearbyRoad(townArrival(b)),a+'–'+b));
    }
    for(const b of m.blds.filter(b=>b.r===4&&b.townLandmark)){
      const {outside}=b.plan.doors[0];
      ensureRoad(townArrival(4),[b.x+outside.x,b.y+outside.y],'Four Fords '+b.townLandmark);
    }
    for(const ferry of m.ferries)for(const side of [ferry.from,ferry.to]){
      const approaches=chartSteps.map(([dx,dy])=>[side.at[0]+dx,side.at[1]+dy]).filter(p=>outside(...p));
      const terminal=approaches.find(p=>street(...p))||approaches[0];
      const key=ferry.id+':'+(side===ferry.from?'from':'to');
      m.existingTravelPaths.set(key,ensureRoad(nearbyRoad(townArrival(side.r)),terminal,ferry.id));
    }
  }
  // Test the terrain before construction paints the parcel. The extra tile keeps
  // the visible shoreline outside the foundation and its street landing.
  function dryBuildingParcel(m,x,y,w,h,publicLanding=false){
    if(x<1||y<1||x+w>=m.w||y+h>=m.h)return false;
    for(let yy=y-1;yy<=y+h;yy++)for(let xx=x-1;xx<=x+w;xx++){
      const i=yy*m.w+xx,tile=m.t[i];
      const margin=xx<x||xx>=x+w||yy<y||yy>=y+h;
      if(tile===4 || (tile===6 && !(publicLanding && margin && m.townPublic[i])))return false;
    }
    return true;
  }
  function worldGrownBuilding(m, x, y, w, h, slot, r, options = {}) {
    if (!dryBuildingParcel(m,x,y,w,h)) return null;
    if(m.townForecourts?.some(a=>venueOverlapsForecourt(a,x,y,w,h)))return null;
    if(m.townPublic)for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)
      if(m.townPublic[yy*m.w+xx])return null;
    if (m.blds.some(b => x < b.x + b.w + 2 && x + w + 2 > b.x && y < b.y + b.h + 2 && y + h + 2 > b.y)) return null;
    if (m.ents.some(e => e.x >= x - 1 && e.x <= x + w && e.y >= y - 1 && e.y <= y + h)) return null;
    const o = { x, y, w, h, slot, r, by: (y + h) * T - 1 };
    const plan = worldBuildingPlan(o,options);
    if(!townBuildingFits({...o,plan},m.blds))return null;
    worldBuilding(m, o, {...options,plan}); m.blds.push(o);
    return o;
  }
  function worldGrowCapital(m, EE, put, lamp) {
    const [cx, cy] = TOWN[8], r = 8;
    const districts = [
      ['Council Terrace', [-24, -64, 26, -29]], ['Temple & Gardens', [27, -64, 79, -29]],
      ['Grand Market', [-27, -27, 27, 23]], ['Merchants’ Quarter', [-79, -64, -29, 5]],
      ['Aldermoot Harbour', [-125, -30, -78, 28]], ['Residential Wards', [-79, 24, 79, 64]]
    ];
    for (const [name, a] of districts) m.districts.push({ name, r, box: [cx + a[0], cy + a[1], cx + a[2], cy + a[3]] });
    const stamp = (x0, y0, x1, y1, tile = 3) => worldStamp(m, cx + x0, cy + y0, cx + x1, cy + y1, r, tile, tile === 3 ? 3 : 0);
    for (const x of [-76, -31, -1, 29, 76]) stamp(x, -63, x + 2, 63);
    for (const y of [-61, -29, 21, 61]) stamp(-77, y, 77, y + 2);
    const palace = worldGrownBuilding(m, cx - 17, cy - 57, 32, 17, 'palace', r,
      { name: 'Council Palace' });
    if (palace) m.spots.palace = [palace.x + palace.plan.doors[0].outside.x, palace.y + palace.plan.doors[0].outside.y];
    worldGrownBuilding(m, cx + 43, cy - 55, 21, 16, 'temple', r,
      { name: 'Temple & Gardens' });
    worldGrownBuilding(m, cx - 23, cy + 30, 17, 15, 'inn', r,
      { name: 'The Capital Inn', shape: 'courtyard' });
    worldGrownBuilding(m, cx - 68, cy + 30, 16, 12, 'warehouse', r,
      { name: 'Merchants’ Warehouse', shape: 'L' });
    let serial = 0;
    const rows = [-55, -42, -16, 4, 29, 48], cols = [-70, -55, -40, -23, -7, 10, 33, 49, 64];
    for (const dy of rows) for (const dx of cols) {
      if (dx > -29 && dx < 29 && dy > -28 && dy < 24) continue;
      const w = 8 + (serial % 3), h = 8 + (serial % 2), shape = serial % 5 === 0 ? 'L' : 'rect';
      const o = worldGrownBuilding(m, cx + dx, cy + dy, w, h, serial % 4 === 0 ? 'shop' : 'house', r,
        { name: serial % 4 === 0 ? 'City Workshop' : 'Aldermoot Townhouse', shape });
      if (o) serial++;
    }
    // A second line of narrow houses makes blocks, rather than isolated buildings in a field.
    for (let y = cy - 55; y < cy + 56 && m.blds.filter(b => b.r === 8).length < 68; y += 11) {
      for (let x = cx - 69; x < cx + 70; x += 12) {
        if (Math.abs(x - cx) < 29 && y > cy - 28 && y < cy + 24) continue;
        worldGrownBuilding(m, x, y, 7, 7, 'house', r, { name: 'Aldermoot Townhouse' });
      }
    }
    // Fill a few remaining parcels with narrow houses while retaining the main avenues.
    let cityCount = m.blds.filter(b => b.r === 8).length;
    for (let y = cy - 58; y < cy + 57 && cityCount < 64; y++) for (let x = cx - 73; x < cx + 70 && cityCount < 64; x++) {
      const w = cityCount % 2 ? 5 : 6, h = cityCount % 2 ? 6 : 5;
      if ([-76,-31,-1,29,76].some(dx => x <= cx + dx + 3 && x + w >= cx + dx - 1)
        || [-61,-29,21,61].some(dy => y <= cy + dy + 3 && y + h >= cy + dy - 1)) continue;
      if (worldGrownBuilding(m, x, y, w, h, 'house', r,
        { name: 'Aldermoot Townhouse' })) cityCount++;
    }
    // The wall remains a physical boundary; all road and harbour gates are actual gaps.
    const gate = (x, y) => Math.abs(x - cx) <= 3 || Math.abs(y - cy) <= 3
      || (x <= cx - 78 && Math.abs(y - (cy + 49)) <= 3);
    for (let y = cy - 65; y <= cy + 65; y++) for (let x = cx - 80; x <= cx + 80; x++) {
      if (x !== cx - 80 && x !== cx + 80 && y !== cy - 65 && y !== cy + 65) continue;
      if (gate(x, y)) continue;
      const i = y * m.w + x; m.t[i] = 8; m.solid[i] = 1; m.keep[i] = 1; m.surface[i] = 0;
    }
    for (const [dx, dy] of [[-79, -64], [78, -64], [-79, 64], [78, 64]]) put(cx + dx, cy + dy, 'pillar', r);
    // Reserve the walk between the city walls on either side of the gate.
    m.keep[(cy + 65) * m.w + cx] = 1;
    for(const [dx,dy] of [[80,-4],[80,4],[-80,45],[-80,53]])
      put(cx+dx,cy+dy,'pillar',r);
    // The temple opens onto a small planted court between the built street blocks.
    const clear = (x, y) => !m.solid[y * m.w + x] && !m.occ.has(y * m.w + x)
      && !m.blds.some(b => x >= b.x - 1 && x <= b.x + b.w && y >= b.y - 1 && y <= b.y + b.h);
    for (let y = cy - 37; y <= cy - 30; y++) for (let x = cx + 38; x <= cx + 70; x++) {
      if (!clear(x, y) || y === cy - 33) continue;
      worldStamp(m, x, y, x, y, r, 0);
    }
    // Side lanes and the western approach beside the fifth tree take the old beds.
    const templeTrees = [
      [39, [[1, -1], [1, 1]]], [45], [51], [57], [63, [[-2, -1], [1, -1]]], [69, [[-2, -1], [1, -1]]],
    ];
    for (const [dx, gardenBeds] of templeTrees) {
      if (clear(cx + dx, cy - 35)) put(cx + dx, cy - 35, 'tree0', r, { gardenBeds });
    }
    for (let y = cy - 59; y < cy + 60; y += 12) { lamp(cx - 3, y, r); lamp(cx + 4, y, r); }
    const roles = ['Weaponsmith', 'Armourer', 'Fletcher', 'Bookseller', 'Apothecary', 'Baker',
      'Fishmonger', 'Clothier', 'Carpenter', 'Stonemason', 'Jeweller', 'Provisioner'];
    m.specialists = [];
    for (let i = 0; i < roles.length; i++) {
      // Fit both rows inside the square, leaving the central avenue, the
      // south road and a sightline past the provisioner's east wall.
      const x = cx + [-18,-12,-6,2,8,14][i%6], y = cy + (i < 6 ? 13 : 19);
      worldStamp(m, x - 1, y - 1, x + 2, y + 1, r, 3, 3);
      put(x, y - 1, 'market_' + i, r, { solid: 0, sc: .8 });
      const e = EE('specialist', x + 1, y + 1, r, { name: roles[i], sub: 'Grand Market', specialty: i,
        spr: folkSprite(AD && AD.chars.extra.stall, roles[i], { top: i % 2 ? '#334e75' : '#846b37' }) });
      m.specialists.push(e);
    }
    const pedestrians = ['Market visitor', 'City resident', 'Messenger', 'Merchant', 'Dockworker', 'City watch'];
    let residents = 0;
    for (let y = cy - 58; y < cy + 60; y += 9) for (const x of [cx - 30, cx + 30, cx + 1]) {
      if (!clear(x, y) || residents >= 36) continue;
      const name = pedestrians[residents % pedestrians.length];
      EE('folk', x, y, r, { name, sub: 'Aldermoot', wander: 2, t: (residents % 5) * .4,
        roam: [cx - 78, cy - 63, cx + 78, cy + 63],
        spr: folkSprite(AD && AD.chars.extra.stall, 'city-' + residents,
          { top: ['#404c68','#765a41','#597057','#74565c'][residents % 4], hat: '#4b4236' }) });
      residents++;
    }
  }
  const harbourBuildings = [
    [300,953,13,9,'warehouse',{id:'building-1-302-953',name:'Marigold Stores',shape:'L'}],
    [320,970,12,9,'warehouse',{id:'building-1-302-970',name:'Harbour Warehouse'}],
    [284,989,11,8,'shop',{id:'building-1-277-988',serviceId:'service:1:shop:277:988',name:'Harbour Office'}],
  ].map(([x,y,...lot])=>[...Geography.fromTownSurvey(1,x,y),...lot]);

  function worldHarbourDecor(m, put, EE, road) {
    const prop = (x,y,key,r,scale=1,options={}) =>
      put(...Geography.fromTownSurvey(r,x,y),key,r,{solid:0,sc:scale,...options});
    prop(273, 930, 'ship_three', 1, 1.25); prop(262, 949, 'ship_cog', 1, 1.1);
    prop(282, 971, 'ship_ferry', 1, 1.1);
    put(837,710,"land_lighthouse",8,{solid:0,sc:.85});
    for(let i=0;i<12;i++){
      prop(294+(i%2)*3,914+i*5,'dock_'+i,1,.7,{waterfrontFixture:i===5||i===7});
    }
    for(let i=0;i<6;i++)put(843,712+i*6,'dock_'+i,8,{solid:0,sc:.7});
    // Surveyed dry lots beside the basin retain the historic building IDs.
    for (const [x,y,w,h,slot,options] of harbourBuildings) {
      if(!worldGrownBuilding(m,x,y,w,h,slot,1,options))throw Error('No dry front entrance for '+options.name);
      for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)m.roadParcels.add(yy*m.w+xx);
    }
    m.spots.marigold = m.spots.dock.slice();
    EE('landmark', ...Geography.fromTownSurvey(1,292,931), 1, { name: 'The Marigold', sub: 'Merchant ship', place: 'marigold', ok: 'sign' });
    for (const [i, x, y] of [[0, 291, 937], [1, 284, 938]]) EE('folk', ...Geography.fromTownSurvey(1,x,y), 1, {
      name: i ? 'Dockworker' : 'Porter', sub: 'Harbour crew', wander: 3, t: 1 + i,
      roam:[...Geography.fromTownSurvey(1,279,932),...Geography.fromTownSurvey(1,293,940)], spr: folkSprite(AD && AD.chars.extra.stall, 'harbour-crew-' + i,
        { top: i ? '#5a675c' : '#725c42', hat: '#514833' }) });
    m.ferries = Geography.ferries.map(route => ({ id: route.id,
      from: { r: route.from.region, at: route.from.tile.slice() },
      to: { r: route.to.region, at: route.to.tile.slice() } }));
    m.ferries[0].from.at = Geography.fromTownSurvey(1,289,973);
    m.ferries[3].to.at=[829,736];
    for (const route of m.ferries) for (const [side, end] of [['from', route.from], ['to', route.to]]) {
      if ((end.r === 1 && route.id === 'tallyport-brackwater') || end.r === 8) {
        // These two landings are part of the authored working harbours.
      } else {
        const planned=end.at,mass=end.r===2||end.r===5?end.r:1;
        const found=shorelineRing(m,planned,(x,y)=>Geography.landmass(x,y)===mass,24);
        if(!found)throw Error("No shore at ferry landing "+route.id);
        const [x,y]=found;let best=null;
        for (let d = 1; d <= 18 && !best; d++) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          if (!Geography.land(x + dx * d, y + dy * d)) { best = [dx, dy, d]; break; }
        }
        if (!best) throw new Error('No water at ferry landing ' + route.id);
        const [dx, dy, distance] = best, length = distance + 5;
        for (let step = 0; step <= length; step++) worldStamp(m, x + dx * step, y + dy * step,
          x + dx * step + (dy ? 1 : 0), y + dy * step + (dx ? 1 : 0), end.r, 6, 2);
        end.at = [x + dx * (length - 1), y + dy * (length - 1)];
        const town = townPlans[end.r];
        const approach = townPoint(end.r, town.ferry?.[route.id] || town.harbour);
        if (!road([x,y],approach,end.r===2?6:2,true)) throw new Error('No town road for ferry ' + route.id + ' in ' + end.r);
        const scale = .8, half = 6 * scale; let berth = null, score = Infinity;
        for (let by = end.at[1] - 8; by <= end.at[1] + 8; by++) for (let bx = end.at[0] - 18; bx <= end.at[0] + 18; bx++) {
          const left = Math.floor(bx + .5 - half), right = Math.ceil(bx + .5 + half) - 1;
          let water = true, alongside = false;
          for (let x = left; x <= right; x++) if (m.t[by * m.w + x] !== 4 || m.b[by * m.w + x] !== 0) { water = false; break; }
          if (!water) continue;
          for (let x = left - 1; x <= right + 1 && !alongside; x++) for (const y of [by - 1, by, by + 1])
            if (m.t[y * m.w + x] === 6) alongside = true;
          const distance = Math.abs(bx + half - end.at[0]) + 2 * Math.abs(by + 1 - end.at[1]);
          if (alongside && distance < score) { berth = [bx, by]; score = distance; }
        }
        if (!berth) throw new Error('No wet ferry berth at ' + route.id);
        put(...berth,'ship_ferry',end.r,{solid:0,sc:scale});
      }
      if (end.r === 1 || end.r === 8) {
        const quay=end.r===1?Geography.fromTownSurvey(1,299,973):[848,736];
        if(!road(quay,end.r===8?townPoint(8,[-80,0]):townPoint(1,townPlans[1].harbour))) throw new Error('No public harbour road in ' + end.r);
      }
      worldStamp(m, end.at[0], end.at[1], end.at[0] + 1, end.at[1] + 1, end.r, 6, 2);
      EE('ferry', end.at[0], end.at[1], end.r, { name: 'Ferryman', sub: 'Free crossing', route: route.id, side,
        spr: folkSprite(AD && AD.chars.extra.tavern, 'ferry-' + route.id + side, { top: '#35546b', hat: '#494032' }) });
    }
    // Chart the crossing through actual open water; never draw a ferry across a headland.
    const {prev:previous,queue}=m.roadScratch;
    const water = (x, y) => x > 0 && y > 0 && x < m.w - 1 && y < m.h - 1
      && m.t[y * m.w + x] === 4 && m.b[y * m.w + x] === 0;
    const offshore = p => {
      for (let d = 1; d < 30; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++)
        if ((Math.abs(dx) === d || Math.abs(dy) === d) && water(p[0] + dx, p[1] + dy)) return [p[0] + dx, p[1] + dy];
      return null;
    };
    for (const route of m.ferries) {
      const a = offshore(route.from.at), b = offshore(route.to.at); if (!a || !b) continue;
      previous.fill(0); const start = a[1] * m.w + a[0], end = b[1] * m.w + b[0];
      let head = 0, tail = 0; queue[tail++] = start; previous[start] = -1;
      while (head < tail && !previous[end]) {
        const at = queue[head++], x = at % m.w, y = Math.floor(at / m.w);
        for (const [dx, dy] of [[1,0],[0,1],[-1,0],[0,-1]]) {
          const nx = x + dx, ny = y + dy, i = ny * m.w + nx;
          if (!water(nx, ny) || previous[i]) continue;
          previous[i] = at + 1; queue[tail++] = i;
        }
      }
      if (!previous[end]) throw new Error('No sea passage for ' + route.id);
      const points = [];
      for (let at = end; at !== start; at = previous[at] - 1) points.push([at % m.w, Math.floor(at / m.w)]);
      points.push(a); points.reverse();
      route.path = points.filter((p, i) => !i || i === points.length - 1
        || p[0] - points[i-1][0] !== points[i+1][0] - p[0] || p[1] - points[i-1][1] !== points[i+1][1] - p[1]);
    }
    previous.fill(0);
    for(const {region,x,y,dx,dy} of PersonalBoats.docks.slice(1,7)){
      const ra=[x-3*dx,y-3*dy];
      if(!road(ra,townArrival(region)))throw Error("No path to boat launch in region "+region);
      for(let along=0;along<=4;along++)for(let across=-4;across<=4;across++){
        const xx=x-dx*along+dy*across,yy=y-dy*along+dx*across;
        worldStamp(m,xx,yy,xx,yy,region,3,1);
      }
    }
    m.spots.ferries = m.ferries;
  }
