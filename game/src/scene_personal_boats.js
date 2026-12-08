  const boatFleet=()=>host.boatFleet?.()||[];
  const piloting=()=>map===world&&P?.boatId;
  const ownedHull=()=>boatFleet().find(boat=>boat.id===piloting());
  const pilotBlocked=(x,y)=>!BoatRoutes.clear(world,x,y,boatFleet(),piloting());
  let boatNavigator,boatGuide,boatControls;

  function boatPlace(x,y,id) {
    clearSceneControls();
    P.x=P.fx=x;
    P.y=P.fy=y;
    P.boatId=id;
    P.boatOwner=id?ownedHull():null;
    if(Number.isFinite(curReg))pilotRegion(x,y);
    near=null;
    P.footDistance=0;
    host.revealSurface?.(x,y);
  }

  function pilotRegion(x,y){
    const at=y*world.w+x, region=world.reg[at]||curReg;
    curB=world.b[at]||region;
    if(region!==curReg){
      curReg=region;
      need(region);
      host.entered(region);
    }
  }

  function placeBoatSellers(m){
    const art=AD?.chars.extra.stall;
    for(const dock of PersonalBoats.docks){
      const faces=BoatRoutes.berths(m,dock);
      const reserved=new Set(faces.map(([, ,x,y])=>y*m.w+x));
      const candidates=[[dock.x-dock.dx,dock.y-dock.dy],[dock.x+dock.dy,dock.y+dock.dx],
        [dock.x-dock.dy,dock.y-dock.dx],[dock.x,dock.y]];
      const free=([x,y])=>BoatRoutes.dry(m,x,y)&&m.seen[y*m.w+x]&&!m.occ.has(y*m.w+x)&&
        landmarkStepClear(m,x,y,x,y)&&regionalGradeClear(m,dock.x,dock.y,x,y);
      const at=candidates.find(at=>free(at)&&!reserved.has(at[1]*m.w+at[0]))||candidates.find(free);
      if(!at)continue;
      const [x,y]=at;
      addEnt(m,{kind:'boatseller',role:'fisher',name:'Boat seller',job:'Coastal skiffs',
        sub:'Buy a skiff',x,y,r:dock.region,solid:0,ak:art,spr:folkSprite(art,'boat-seller-'+dock.region)});
    }
  }

  function nearbyBoatSeller(region) {
    if(map!==world||!P||P.boatId||P.venueFloor)return null;
    return map.ents.find(e=>e.kind==='boatseller'&&(!region||e.r===region)&&
      Math.abs(e.x-P.x)<=2&&Math.abs(e.y-P.y)<=2&&Number.isFinite(interactionDistance(e)));
  }

  function tapBoatSeller(px,py) {
    const seller=nearbyBoatSeller();
    if(!seller)return false;
    const [x,y]=projectGround(seller.fx+.5,seller.fy+.5);
    if(Math.abs(px-x)>15||py<y-42||py>y+8)return false;
    interactNear(seller);
    return true;
  }

  function boatDock(region) {
    return nearbyBoatSeller(region)&&PersonalBoats.docks.find(d=>d.region===region);
  }

  function boatFace(x,y) {
    return BoatRoutes.landings(world,x,y).find(([a,b])=>!playerBlocked(a,b)&&
      playerMovementClear(a,b,a,b)&&landmarkStepClear(world,a,b,a,b));
  }

  function boardBoat(id) {
    if(map!==world||!P||P.boatId||!inputAvailable()||host.mounted?.()||P.venueFloor)return false;
    const boat=boatFleet().find(b=>b.id===id);
    if(!boat||!BoatRoutes.passable(world,boat.x,boat.y)||
      !BoatRoutes.landings(world,boat.x,boat.y).some(([x,y])=>x===P.x&&y===P.y))return false;
    host.boatOccupy(id);
    boat.land=[P.x,P.y];
    P.d8=boat.heading;
    boatPlace(boat.x,boat.y,id);
    return true;
  }

  function landBoat() {
    const boat=ownedHull(),face=boat&&boatFace(boat.x,boat.y);
    if(!face||!inputAvailable())return false;
    boat.land=face;
    host.boatOccupy(null);
    boatPlace(...face,null);
    return true;
  }

  function pilotStep(dt,manual) {
    const boat=ownedHull();
    if(!boat)return;
    const target=P.path[0];
    let dx=manual?.[0]??(target?target[0]-P.fx:0);
    let dy=manual?.[1]??(target?target[1]-P.fy:0);
    const distance=Math.hypot(dx,dy);
    if(!inputAvailable()||distance<.0001){P.moving=false;if(target&&distance<.0001)P.path.shift();return;}
    if(manual)P.path=[];
    const speed=4.4*dt;
    const diagonal=(x,y,nx,ny)=>Math.round(x)===Math.round(nx)||Math.round(y)===Math.round(ny)||
      (!pilotBlocked(Math.round(nx),Math.round(y))&&!pilotBlocked(Math.round(x),Math.round(ny)));
    P.moving=Movement.advance(P,dx,dy,manual?speed:Math.min(speed,distance),pilotBlocked,(x,y)=>{
      boat.x=x;
      boat.y=y;
      boat.land=null;
      pilotRegion(x,y);
      host.revealSurface?.(x,y);
      host.boatMoved?.();
    },diagonal)>.00001;
    if(P.moving){
      boat.heading=P.d8=D8(dx,dy);
      P.dir=dirOf(dx,dy);
    }else P.path=[];
  }

  function waterRoute(start,goal) {
    boatNavigator ||= Navigation.create(world.w,world.h,(x,y)=>!pilotBlocked(x,y));
    return boatNavigator.route(start,goal)?.path;
  }

  function sailTo(x,y) {
    if(!piloting())return;
    P.path=waterRoute([P.x,P.y],[x,y])?.slice(1)||[];
  }

  function ownedBoatSites() {
    if(!world)return [];
    const docks=PersonalBoats.docks.map(d=>({id:'boat-dock:'+d.region,kind:'boatdock',name:host.regionName(d.region)+' boat seller',r:d.region,x:d.x,y:d.y}));
    for(const site of PersonalBoats.waters){
      const name=site.id.split('-').map(part=>part[0].toUpperCase()+part.slice(1)).join(' ');
      docks.push({id:site.id,kind:'sailingsite',name,r:site.region,x:site.x,y:site.y});
    }
    const places=boatFleet().map(boat=>{
      const approach=boat.land||BoatRoutes.landings(world,boat.x,boat.y)[0];
      const shoreRegion=approach&&world.reg[approach[1]*world.w+approach[0]];
      const waterRegion=BoatRoutes.fishableWater(world,{x:boat.x,y:boat.y,boatId:boat.id},boat)?.region;
      return {id:'personal-boat:'+boat.id,kind:'personalboat',name:PersonalBoats.label(boat),
        boatId:boat.id,x:boat.x,y:boat.y,r:shoreRegion||waterRegion||boat.dock,approach};
    });
    return docks.concat(places);
  }

  function pilotGuide(site) {
    const key=[piloting(),site.id,site.x,site.y].join(':');
    const start=[P.x,P.y];
    const index=at=>at[1]*world.w+at[0];
    let cursor=boatGuide?.key===key?boatGuide.indices.get(index(start)):null;
    if(cursor==null){
      if(boatGuide?.key===key&&boatGuide.failed===index(start))return null;
      const goals=site.boatId===piloting()||!site.boatId&&!pilotBlocked(site.x,site.y)?[[site.x,site.y]]:
        [[site.x+1,site.y],[site.x-1,site.y],[site.x,site.y+1],[site.x,site.y-1]];
      let path;
      for(const goal of goals){
        if(pilotBlocked(...goal))continue;
        path=waterRoute(start,goal);
        if(path)break;
      }
      boatGuide={key,path,indices:new Map(path?.map((at,i)=>[index(at),i])),failed:path?null:index(start)};
      if(!path)return null;
      cursor=0;
    }
    const remaining=boatGuide.path.length-1-cursor;
    return {at:boatGuide.path[Math.min(cursor+1,boatGuide.path.length-1)],name:site.name,distance:remaining,arrived:!remaining};
  }

  function sceneFishableWater(target) {
    if(P?.boatId&&!ownedHull()||P?.venueFloor||P?.venueSteps||map===world&&world.blds.some(b=>b.enter&&buildingContainsPlayer(b)))return null;
    const context=BoatRoutes.fishableWater(map,P,target);
    return context&&{...context,worldId:host.boatWorld()};
  }

  function updateBoatControls() {
    if(!boatControls)return;
    const buttons=[];
    if(map===world&&interactionAvailable()&&!P.venueFloor&&!host.boatIntro?.()){
      if(piloting()){
        if(boatFace(P.x,P.y))buttons.push(['Land',()=>{if(landBoat())host.boatSave();}]);
        if(sceneFishableWater(P))buttons.push(['Cast',()=>host.boatCast({x:P.x,y:P.y})]);
      }else{
        for(const boat of boatFleet()){
          if(BoatRoutes.landings(world,boat.x,boat.y).some(([x,y])=>x===P.x&&y===P.y))
            buttons.push(['Board '+PersonalBoats.label(boat),()=>{if(boardBoat(boat.id))host.boatSave();}]);
        }
        const seller=nearbyBoatSeller();
        if(seller)buttons.push(['Buy a skiff',()=>interactNear(seller)]);
        if(PersonalBoats.waters.some(site=>site.land&&Math.hypot(site.x-P.x,site.y-P.y)<2)){
          const water=[[0,-1],[1,0],[0,1],[-1,0]].map(([dx,dy])=>({x:P.x+dx,y:P.y+dy})).find(sceneFishableWater);
          if(water)buttons.push(['Cast',()=>host.boatCast(water)]);
        }
      }
    }
    const key=buttons.map(([name])=>name).join('|');
    if(boatControls.dataset.options===key&&boatControls.dataset.tile===(P?.x+':'+P?.y))return;
    boatControls.dataset.tile=P?.x+':'+P?.y;
    boatControls.dataset.options=key;
    boatControls.replaceChildren(...buttons.map(([name,act])=>{
      const button=document.createElement('button');
      button.type='button';
      button.className='btn sm';
      button.textContent=name;
      button.addEventListener('click',act);
      return button;
    }));
  }

  function boatPaintLayer(list,depth,draw) {
    const layer=[depth,null,draw];
    layer.boat=true;
    list.push(layer);
  }

  function skiffGunwale(g,project,spec) {
    const middle=spec.length/2;
    const side=project(middle,1)[1]>=project(middle,-1)[1]?1:-1;
    const start=spec.stations[0][0], span=spec.stations.at(-1)[0]-start;
    const points=spec.stations.map(([u,,,breadth])=>{
      const f=(u-start)/span;
      const beam=side*spec.beam*breadth/2;
      const rim=spec.deck+.17*((1-f)**5+f**6);
      return [f*spec.length,beam,rim];
    });
    const top=points.map(([u,beam,rim])=>project(u,beam,rim+.16));
    const bottom=points.map(([u,beam,rim])=>project(u,beam*.97,rim+.08)).reverse();
    harbourFill(g,[...top,...bottom],'#735435');
    harbourLine(g,top,'#c09a66',.65);
  }

  function boatLayers(list,left,top,heroDepth) {
    if(map!==world)return;
    for(const site of PersonalBoats.waters){
      if(Math.abs(site.x-P.fx)>22||Math.abs(site.y-P.fy)>22)continue;
      const tile=site.y*world.w+site.x;
      if(world.t[tile]===4)continue;
      const rockX=site.id==='pier-skerry'?site.x+.7:site.x;
      const decorations=site.id==='reed-cove'
        ? [['pi_reeds',site.x-.9,site.y-.7],['pi_reeds',site.x+.5,site.y+.9]]
        : site.id==='shell-beach'?[]
        : [['rock0',rockX,site.y]];
      for(const [kind,gx,gy] of decorations){
        const native=spr(kind,site.region);
        if(!native?.c)continue;
        const [x,y]=tallyEffectPoint(gx,gy,0,left,top), scale=kind==='rock0'?.62:.78;
        boatPaintLayer(list,gx+gy,g=>g.drawImage(native.c,x-native.ax*scale,y-native.ay*scale,
          lw(native.c)*scale,lh(native.c)*scale));
      }
    }
    for(const boat of boatFleet()){
      const aboard=boat.id===piloting(),x=aboard?P.fx:boat.x,y=aboard?P.fy:boat.y;
      if(Math.abs(x-P.fx)>30||Math.abs(y-P.fy)>30)continue;
      const art=worldPiece('dock_13'), wood=worldPiece('pier_edge'), planks=worldPiece('pier');
      if(!art||!wood||!planks)continue;
      const angle=(boat.heading||0)*Math.PI/4+Math.PI/2;
      let dx=Math.cos(angle),dy=Math.sin(angle),cx=x+.5,cy=y+.5;
      const face=boat.land;
      if(face&&(!aboard||!P.moving)){
        const sx=face[0]-boat.x,sy=face[1]-boat.y;
        if(Math.abs(sx)+Math.abs(sy)===1&&BoatRoutes.passable(world,boat.x-sx,boat.y-sy)){
          // Moor stern-first in the slip so two neighbouring skiffs sit side by side.
          dx=sx;
          dy=sy;
          cx-=sx*.55;
          cy-=sy*.55;
        }
      }
      const spec={...HARBOUR_VESSELS.pi_rowboat,deck:-.08}, scale=.66;
      const site={spec,water:true};
      const project=(u,v,z=0)=>{
        const xx=cx+((u-spec.length/2)*dx-v*dy)*scale;
        const yy=cy+((u-spec.length/2)*dy+v*dx)*scale;
        const deck=z*scale;
        return tallyView?tallyView.project(xx,yy,deck):[xx*T-left,yy*T-top-deck*TALLY_METRE];
      };
      const depth=tallyView?x+y+1:heroDepth;
      boatPaintLayer(list,aboard?depth-.01:tallyView?x+y+1:y*T+15,
        g=>paintHarbourVessel(g,site,project,art,wood,planks,'pi_rowboat'));
      if(aboard)boatPaintLayer(list,depth+.01,g=>skiffGunwale(g,project,spec));
    }
  }
