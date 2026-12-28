  /* Private surface geometry and services. Public charts retain their original cells. */
  function fitBlackwake(m,publicReachable){
    const plan=BlackwakePlan, key=(x,y)=>y*m.w+x;
    const region=Geography.region(...plan.warningSign);
    const protectedCells=new Set();
    const hold=(x,y,radius=1)=>{
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++)
        protectedCells.add(key(x+dx,y+dy));
    };
    for(const ferry of m.ferries)for(const [x,y] of ferry.path)hold(x,y,4);
    for(const dock of PersonalBoats.launchDocks)hold(dock.x,dock.y,9);
    for(const site of PersonalBoats.waters)hold(site.x,site.y,Math.max(3,site.radius||1)+2);
    for(const e of m.ents)if(e.kind!=='mon')hold(e.x,e.y,1);
    for(const prop of m.props)if(prop.solid||prop.berth)hold(prop.x,prop.y,prop.berth?7:0);
    const original=new Map(), townCells=new Set(), ward=new Map(), landingCells=new Set(), housingCells=new Set();
    const bounds=[m.w,m.h,-1,-1];
    const blackwake={region,original,bounds,townCells,ward,landingCells,housingCells,services:new Map(),passages:[]};
    const [signX,signY]=plan.warningSign;
    const [dockX,dockY]=plan.dock;
    const naturalMouth=(x,y)=>Math.hypot(x-signX,y-signY)<=13;
    const untouched=(x,y,i)=>protectedCells.has(i)||m.freshwater?.has(i)||m.landmarkCells?.has(i)||
      m.townPublic[i]||m.doorApproaches.has(i)||m.stairApproaches.has(i)||m.occ.has(i)||
      m.keep[i]||m.t[i]===2||m.t[i]===3||m.t[i]===6;
    for(const {x,y,type} of plan.terrain.values()){
      const i=key(x,y);
      if(x<1||y<1||x>=m.w-1||y>=m.h-1||untouched(x,y,i))continue;
      const newLand=m.t[i]===4&&m.b[i]===0;
      // Existing natural ground outside the trail mouth retains its full terrain and collision.
      if(!newLand&&(!naturalMouth(x,y)||type==='cliff'||type==='town'))continue;
      if(type==='mouth'&&!newLand)continue;
      original.set(i,{tile:m.t[i],bio:m.b[i],region:m.reg[i],woods:m.fo[i]});
      bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
      bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y);
      m.t[i]=type==='cliff'?9:type==='dock'?6:type==='square'||type==='street'?3:0;
      m.b[i]=m.reg[i]=region;
      m.fo[i]=m.o[i]=0;
      m.solid[i]=type==='cliff'?1:0;
      m.keep[i]=type==='housing'?0:1;
      m.surface[i]=type==='dock'?2:type==='square'||type==='street'?3:0;
      if(type!=='cliff'&&(plan.town(x,y)||type==='dock'))townCells.add(i);
      if(type==='housing')housingCells.add(i);
      if(type==='dock'&&y===dockY)landingCells.add(i);
    }
    m.blackwake=blackwake;
    // The cove has a physical quay. Guard and campaign town predicates keep their original boundaries.
    for(const carry of [plan.dock,plan.townSquare]){
      const i=key(...carry);
      if(!townCells.has(i)||m.solid[i]||m.t[i]===4)
        throw Error('Private settlement cannot fit its required dry ground.');
    }
    const western=plan.ledge[0];
    const reachable=Navigation.create(m.w,m.h,(x,y)=>chartRouteOpen(m,x,y));
    const signSpot=TownWatch.nearest([western[0],western[1]+2],(x,y)=>{
      const i=key(x,y);
      return chartRouteOpen(m,x,y)&&!m.occ.has(i)&&m.t[i]!==2&&
        (!publicReachable||publicReachable[i])&&!!reachable.route([x,y],plan.ledge[20],[],1200);
    },12);
    if(!signSpot)throw Error('Private settlement has no warning-sign approach.');
    addEnt(m,{kind:'roadsign',x:signSpot[0],y:signSpot[1],r:region,name:'Warning sign',
      blackwakeAction:'warning',destinations:[],sightRange:2.5,solid:0,warning:plan.warning});
    const names={
      tavern:'Nessa Sable',bank:'Merrin Pyle',market:'Bram Lack',healer:'Agnes Fen',
      smith:'Livia Coyle',guild:'Kel Voss',broker:'Jory Pike',stable:'Orla Venn',builder:'Nell Goss'
    };
    for(const lot of [...plan.lots,...plan.cottages]){
      const [x,y]=lot.at;
      const house=!lot.kind;
      const b=worldGrownBuilding(m,x,y,lot.w,lot.h,lot.slot||'cottage',region,{
        id:'blackwake:'+lot.id,name:lot.name||'Cliffside cottage',closed:house,serviceId:'blackwake:'+lot.id
      });
      if(!b)throw Error('A private settlement building overlaps existing ground.');
      b.blackwake=true;
      if(lot.id==='stable'){
        b.stalls=[[1,1],[3.5,1],[6,1]];
        for(let xx=1;xx<=7;xx++)m.solid[key(b.x+xx,b.y+1)]=1;
      }
      if(house)continue;
      const door=b.plan.doors.find(d=>d.side==='south')||b.plan.doors[0];
      const outside=[b.x+door.outside.x,b.y+door.outside.y];
      const staff=TownWatch.nearest([outside[0]+1,outside[1]+1],(u,v)=>
        townCells.has(key(u,v))&&chartRouteOpen(m,u,v)&&!m.doorApproaches?.has(key(u,v)),5);
      if(!staff)throw Error('A private settlement service has no accessible staff position.');
      const role={smith:'miner',guild:'peddler',broker:'fisher'}[lot.id];
      const entity=addEnt(m,{kind:lot.kind,name:names[lot.id],r:region,role,x:staff[0],y:staff[1],
        solid:0,blackwakeResident:true,blackwakeService:lot.id,
        blackwakeAction:lot.id==='broker'?'broker':lot.id==='guild'?'guild':undefined});
      blackwake.services.set(lot.id,{at:outside,e:entity,building:b,door});
    }
    const berther=addEnt(m,{kind:'folk',name:'Anwen Carr',role:'fisher',r:region,x:dockX+1,y:dockY-1,
      blackwakeResident:true,blackwakeAction:'passage',blackwakeService:'wharf',solid:0});
    blackwake.services.set('wharf',{at:plan.dock,e:berther});
    for(const street of plan.streets)for(const [x,y] of blackwakeStreetCells(street.path,street.width))
      if(townCells.has(key(x,y)))ward.set(key(x,y),street.name);
    if(!reachable.route(signSpot,plan.townSquare,[])||
      !reachable.route(plan.townSquare,plan.dock,[]))
      throw Error('Private settlement requires an unbroken footpath and an accessible wharf.');
    m.blackwakeTraveler={home:plan.townSquare,approach:signSpot,inn:blackwake.services.get('tavern'),
      stall:blackwake.services.get('market'),bank:blackwake.services.get('bank'),dock:plan.dock,ferryLinks:[]};
  }

  function blackwakeStreetCells(path,width){
    const cells=[];
    for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1], [bx,by]=path[i];
      for(let y=Math.min(ay,by)-width;y<=Math.max(ay,by)+width;y++)
        for(let x=Math.min(ax,bx)-width;x<=Math.max(ax,bx)+width;x++)cells.push([x,y]);
    }
    return cells;
  }

  function fitBlackwakePassages(m){
    const port=m.blackwakeTraveler;
    if(!port)return;
    const [wx,wy]=BlackwakePlan.water;
    if(!BoatRoutes.passable(m,wx,wy)||!BoatRoutes.landings(m,wx,wy).some(at=>at[0]===port.dock[0]&&at[1]===port.dock[1]))
      throw Error('Private wharf is outside connected navigable water.');
    for(const dock of PersonalBoats.launchDocks.filter(site=>!site.bodyId)){
      const berth=BoatRoutes.berths(m,dock).find(([x,y,tx,ty])=>
        chartRouteOpen(m,tx,ty)&&(m.boatWater[y*m.w+x]&1));
      if(!berth)continue;
      const [boatX,boatY,x,y]=berth;
      const id='private:blackwake:'+dock.region, duration=Math.max(45,Math.round(Math.hypot(x-wx,y-wy)/5));
      const passage={id,from:port.dock,to:[x,y],fromWater:[wx,wy],toWater:[boatX,boatY],
        region:dock.region,duration};
      port.ferryLinks.push(passage);
      m.blackwake.passages.push(passage);
      const harbour=TownWatch.nearest([x,y],(a,b)=>chartRouteOpen(m,a,b)&&!m.occ.has(b*m.w+a)&&
        !m.doorApproaches.has(b*m.w+a)&&!m.ents.some(e=>e.x===a&&e.y===b),4);
      if(harbour)addEnt(m,{kind:'folk',role:'fisher',name:'Private boatman',r:dock.region,
        x:harbour[0],y:harbour[1],blackwakeAction:'passage',passageId:id,solid:0,hidden:true});
    }
    if(!port.ferryLinks.length)throw Error('Private wharf has no connected passage.');
  }

  function blackwakeAt(){
    return map===world&&P&&!P.venueFloor&&!P.venueSteps&&world.blackwake?.townCells.has(P.y*world.w+P.x)?
      world.blackwake:null;
  }
  function blackwakePlaceVisible(x,y){
    return !!host.blackwakeKnown?.()||!world?.blackwake?.original.has(y*world.w+x);
  }
  function blackwakeChartCell(m,x,y,i){
    const area=m.blackwake,b=area?.bounds;
    return b&&x>=b[0]&&y>=b[1]&&x<=b[2]&&y<=b[3]?area.original.get(i):null;
  }
  function inBlackwakeTerritory(){
    return map===world&&P&&!!world.blackwake?.original.has(P.y*world.w+P.x);
  }
  function blackwakeMark(id){
    if(typeof id!=='string'||!world?.blackwake||!host.blackwakeKnown?.())return null;
    const m=world.blackwake, service=m.services.get(id.startsWith('blackwake:')?id.slice(10):id);
    const at=service?.at||(id===BlackwakePlan.id?BlackwakePlan.townSquare:null);
    if(!at)return null;
    const marker={id,name:service?.building?.name||(service?'Smuggler’s Wharf':'Blackwake'),
      kind:service?.building?'service':service?'sailingsite':'town',r:m.region,site:at,at,x:at[0],y:at[1]};
    if(service?.building){
      marker.type=ServicePlaces.typeFor(service.building)||'shop';
      marker.types=service.building.tradeTypes;marker.roles=service.building.tradeNames;
      Object.defineProperties(marker,{building:{value:service.building},door:{value:service.door}});
    }
    return marker;
  }
  function blackwakeMarks(){
    if(!world?.blackwake||!host.blackwakeKnown?.())return [];
    return world.blackwake.markers||=[blackwakeMark('blackwake'),
      ...Array.from(world.blackwake.services.keys(),id=>blackwakeMark('blackwake:'+id))];
  }
  function blackwakePassages(entity){
    if(map!==world||!entity||!world.ents.includes(entity)||!host.blackwakeKnown?.()||
      !['broker','passage'].includes(entity.blackwakeAction))return [];
    const out=entity.blackwakeResident===true;
    return world.blackwake.passages.filter(passage=>out||passage.id===entity.passageId).map(passage=>({
      id:passage.id, region:out?passage.region:world.blackwake.region,
      name:out?host.regionName(passage.region):'Blackwake',
      duration:passage.duration, exit:out
    }));
  }
  function blackwakePassageArrival(entity,id){
    const departure=blackwakePassages(entity).find(item=>item.id===id);
    if(!departure||interactionDistance(entity)>1.35||!sight(entity))return null;
    const route=world.blackwake.passages.find(item=>item.id===id);
    const to=departure.exit?route.to:route.from;
    if(!chartRouteOpen(world,...to)||!landmarkStepClear(world,...to,...to))
      return null;
    return {...departure,at:to.slice()};
  }
  function blackwakeVoyageValid(voyage){
    if(!world?.blackwake||!host.blackwakeKnown?.()||!voyage||typeof voyage.exit!=='boolean'||
      !Array.isArray(voyage.at)||voyage.at.length!==2||!Number.isFinite(voyage.remaining)||
      voyage.remaining<0)return false;
    const route=world.blackwake.passages.find(item=>item.id===voyage.id);
    if(!route||voyage.duration!==route.duration||voyage.remaining>route.duration)return false;
    const land=voyage.exit?route.to:route.from;
    return voyage.region===(voyage.exit?route.region:world.blackwake.region)&&
      voyage.at.every((value,index)=>value===land[index]);
  }
  function updateBlackwake(){
    if(blackwakeAt()&&!host.blackwakeKnown?.())host.discoverBlackwake?.();
    if(!world?.blackwake||map!==world)return;
    const privateKnown=!!host.blackwakeKnown?.();
    if(privateKnown===world.blackwake.privateKnown)return;
    world.blackwake.privateKnown=privateKnown;
    for(const e of world.ents)if(e.passageId)e.hidden=!privateKnown;
  }

  let privateSuspicionView=null;
  function stepBlackwakeSuspicion(dt){
    const place=blackwakeAt();
    const owner=host.adventurerTarget?.();
    if(!place||!owner){
      if(privateSuspicionView)for(const [entity,witness] of privateSuspicionView.observers){
        delete entity.blackwakeSuspicion;delete entity.blackwakeSuspicionState;
        if(host.combatRunning?.())witness.value=BlackwakePlan.suspicion(witness.value,dt,witness.type,'innocent',false);
        if(!witness.value)privateSuspicionView.observers.delete(entity);
      }
      if(privateSuspicionView)privateSuspicionView.inside=false;
      return;
    }
    if(privateSuspicionView?.owner!==owner||privateSuspicionView.place!==place){
      if(privateSuspicionView)for(const entity of privateSuspicionView.observers.keys()){
        delete entity.blackwakeSuspicion;delete entity.blackwakeSuspicionState;
      }
      privateSuspicionView={place,owner,inside:false,observers:new Map(),elapsed:0,grace:0,warning:0};
    }
    const view=privateSuspicionView;
    if(!view.inside){view.inside=true;view.grace=5;}
    if(!host.combatEnabled?.()||!host.combatRunning?.()||locked||map.pending)return;
    view.grace=Math.max(0,view.grace-dt);
    view.warning=Math.max(0,view.warning-dt);
    view.elapsed+=dt;
    if(view.elapsed<.35)return;
    const seconds=view.elapsed;
    view.elapsed=0;
    const standing=host.blackwakeStatus?.()||'innocent', status=host.visibility?.();
    const visitors=[...Array.from(place.services.values(),service=>service.e),...(adventurerView?.actors.values()||[])];
    const within=e=>place.townCells.has(e.y*world.w+e.x);
    const close=e=>Math.hypot(e.fx-P.fx,e.fy-P.fy)<=7;
    const resident=e=>within(e)&&(e.blackwakeResident||e.travelerProfile?.homeSite==='blackwake'||
      ['murderer','thief','bandit','criminal'].includes(e.travelerProfile?.role));
    const visible=e=>!e.dead&&!e.dying&&!e.hidden&&resident(e)&&close(e)&&
      !status?.hidden&&clearSight(e.fx,e.fy,P.fx,P.fy)&&view.grace===0;
    const alertable=[];
    for(const e of visitors)if(visible(e)){
      const role=e.travelerProfile?.role;
      const type=role==='murderer'&&e.travelerProfile?.level===70?'notorious':
        role==='murderer'||role==='bandit'||role==='thief'?role:e.blackwakeService?'merchant':'resident';
      const witness=view.observers.get(e)||{value:0,type,alerted:false};
      view.observers.set(e,witness);
      if(type==='murderer'||type==='bandit'||type==='thief'||type==='notorious')alertable.push(e);
    }
    let engaged=alertable.filter(e=>e.chase>0||e.combat?.phase==='chase'||e.humanHostile).length;
    const engage=e=>{
      if(!e||engaged>=2||!visible(e))return false;
      const result=host.humanIntent?.(e,null,'private hostility');
      if(!result)return false;
      engaged++;
      return true;
    };
    for(const [e,witness] of view.observers){
      const couldSee=visible(e);
      witness.value=BlackwakePlan.suspicion(witness.value,seconds,witness.type,standing,couldSee);
      if(!witness.value||e.dead||e.hidden||!within(e)||!map.ents.includes(e)){
        delete e.blackwakeSuspicion;delete e.blackwakeSuspicionState;
        view.observers.delete(e);
        continue;
      }
      e.blackwakeSuspicion=witness.value;
      e.blackwakeSuspicionState=BlackwakePlan.suspicionStage(witness.value);
      if(!couldSee)continue;
      if(witness.value>=.75&&!witness.warned&&view.warning<=0){
        witness.warned=true;view.warning=5;
        host.combatMessage?.(e.name+' says, “Move along while you can.”');
      }
      if(witness.value>=1&&!witness.alerted){
        witness.alerted=engage(alertable.includes(e)?e:
          alertable.find(other=>Math.hypot(e.fx-other.fx,e.fy-other.fy)<=4));
      }
    }
  }

  function drawBlackwakeSailing(context,now){
    const voyage=host.blackwakeVoyage?.();
    if(!voyage)return;
    const {width,height}=context.canvas;
    const view=Math.min(width,height), water=context.createLinearGradient(0,0,0,height);
    water.addColorStop(0,'#244b56');water.addColorStop(.58,'#193f4e');water.addColorStop(1,'#102e3b');
    context.save();
    context.fillStyle=water;context.fillRect(0,0,width,height);
    const motion=SeasonalEnvironment.settings().reducedEffects?0:now/1000;
    const horizon=.36*height;
    context.strokeStyle='rgba(203,226,210,.18)';context.lineWidth=1.3*dpr;
    context.beginPath();
    for(let i=0;i<20;i++){
      const y=horizon+(i%6)*view/11+Math.sin(motion+i)*dpr*3;
      const x=((i*83*dpr-motion*view/18)%width+width)%width;
      const span=(12+(i*17)%42)*dpr;
      context.moveTo(x,y);context.quadraticCurveTo(x+span/2,y-span*.12,x+span,y);
    }
    context.stroke();
    const boat=worldPiece('ship_ferry')||worldPiece('ship_three');
    if(boat){
      const w=view*.52,h=w*boat.height/boat.width;
      context.drawImage(boat,(width-w)/2,horizon+view*.35-h+Math.sin(motion*1.1)*2*dpr,w,h);
    }
    const ratio=1-Math.max(0,Math.min(1,voyage.remaining/Math.max(1,voyage.duration)));
    const bar=Math.min(width*.6,260*dpr), y=horizon+view*.48;
    context.textAlign='center';context.font='600 '+18*dpr+'px Alegreya Sans, sans-serif';
    context.fillStyle='#f2e5c7';context.fillText('Sailing to '+voyage.name,width/2,y);
    context.fillStyle='#1b272b';context.fillRect((width-bar)/2,y+17*dpr,bar,3*dpr);
    context.fillStyle='#e6c886';context.fillRect((width-bar)/2,y+17*dpr,bar*ratio,3*dpr);
    context.restore();
  }
