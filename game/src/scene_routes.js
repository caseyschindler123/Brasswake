  function surveyedPlank(m,plan,stream,dry) {
    const {west,east,north,before=[],after=[],trail=[]}=plan;
    const y=north+1, banks=[[west,y],[east,y]], wet=[], approach=[...before,...after,...trail];
    // Survey both rows before touching the terrain. The diagonal stream does
    // not occupy the same columns in each row. Never fill its dry corners.
    for(const row of [north,y]){
      let water=false;
      for(let x=west-1;x<=east+1;x++){
        if(x>west&&x<east&&stream(x,row)){
          water=true;
          wet.push([x,row]);
        }else approach.push([x,row]);
      }
      if(!water)return null;
    }
    // A shifted channel can place a generated tree on a surveyed approach.
    // Check the entire span before clearing anything on either bank.
    const tree=(x,y)=>{
      if(!m.livingWaters||x<=1||y<=1||x>=m.w-2||y>=m.h-2)return false;
      const i=y*m.w+x;
      return m.t[i]===0&&m.o[i]>0&&m.o[i]<4&&!m.occ.has(i)&&
        !m.venueRoofs?.has(i)&&!m.doorApproaches?.has(i);
    };
    if(approach.some(([x,row])=>(!dry(x,row)&&!tree(x,row))||m.freshwater.has(row*m.w+x)))return null;
    for(const [x,row] of approach){
      const i=row*m.w+x;
      if(m.t[i]!==3)m.t[i]=2;
      m.o[i]=m.fo[i]=m.surface[i]=m.solid[i]=0;
      m.keep[i]=1;
    }
    const walk=[...before,...WorldRoutes.axisPath([west-1,y],[east+1,y]),...after];
    return {center:[(west+east)/2,y],across:true,banks,wet,walk,plank:plan};
  }

  function surveyedRoadCrossings(m, waterAt=Geography.freshwaterAt) {
    const index=(x,y)=>y*m.w+x;
    const fits=(x,y)=>x>1&&y>1&&x<m.w-2&&y<m.h-2;
    const wet=(x,y)=>fits(x,y)&&m.freshwater.has(index(x,y));
    const dry=(x,y)=>fits(x,y)&&!m.solid[index(x,y)]&&m.t[index(x,y)]!==4&&
      !m.occ.has(index(x,y))&&!m.venueRoofs?.has(index(x,y))&&!m.doorApproaches?.has(index(x,y));
    const crossings=[];
    const failures=[];
    m.roadFordCells=new Set();
    function stream(x,y) {
      const sample=waterAt(x,y);
      return wet(x,y)&&(sample?.kind==='stream'||sample?.habitat==='stream')&&!m.bridgeWater.has(index(x,y));
    }
    for(const [id,type,points,plan] of WorldRouteAtlas.streamCrossings){
      for(const [sequence,origin] of points.entries()){
        const span=plan?surveyedPlank(m,plan,stream,dry):WorldRoutes.findSpan(origin,stream,dry,3,8);
        if(!span){
          failures.push({id,type,reason:'stream footprint pending or unavailable'});
          continue;
        }
        const crossing={id:'w4-'+type+'-'+id+'-'+sequence,route:id,type,...span};
        if(type==='plank'){
          for(const [x,y] of span.wet){
            const i=index(x,y);
            m.t[i]=6;
            m.keep[i]=1;
            m.solid[i]=0;
            m.bridgeWater.set(i,0);
          }
        }
        if(type==='ford')for(const [x,y] of span.wet)m.roadFordCells.add(index(x,y));
        crossing.walk??=WorldRoutes.axisPath(...span.banks);
        crossings.push(crossing);
      }
    }
    for(const bridge of m.raisedBridges){
      if(!bridge.routeId)continue;
      crossings.push({id:bridge.name,route:bridge.routeId,type:'river bridge',
        walk:WorldRoutes.axisPath(bridge.knots[0],bridge.knots.at(-1)),
        wet:bridge.steps.filter(([, ,wet])=>wet).map(([i])=>[i%m.w,Math.floor(i/m.w)])});
    }
    for(const [number,[,,route]] of WorldRouteAtlas.northernCrossings.entries()){
      if(!crossings.some(crossing=>crossing.id==='Northern crossing '+(number+1))){
        failures.push({id:route,type:'river bridge',reason:'northern channel footprint pending or unavailable'});
      }
    }
    m.surveyRoadCrossings=crossings;
    m.surveyCrossingFailures=failures;
  }

  function northernRoadBridgePlans(m, waterAt=Geography.freshwaterAt) {
    const plans=[];
    for(const [number,[a,b,route]] of WorldRouteAtlas.northernCrossings.entries()){
      const center=a.map((v,i)=>Math.round((v+b[i])/2));
      const north=(x,y)=>{
        const profile=waterAt(x,y);
        return m.freshwater.has(y*m.w+x)&&profile?.kind==='river'&&profile?.region>=6;
      };
      const dry=(x,y)=>x>1&&y>1&&x<m.w-2&&y<m.h-2&&m.t[y*m.w+x]!==4&&
        !m.occ.has(y*m.w+x)&&(!m.solid[y*m.w+x]||m.o[y*m.w+x]);
      const span=WorldRoutes.findSpan(center,north,dry,28,14);
      if(!span)continue;
      plans.push(['Northern crossing '+(number+1),...span.center,span.across,route===120?1:2,route]);
    }
    return plans;
  }

  function roadFordOpen(m,x,y) {
    const i=y*m.w+x;
    if(!m.roadFordCells?.has(i)||!m.hydrology||m.t[i]!==4||m.o[i]||m.boatObstacles?.has(i))return false;
    const sample=WaterLocomotion.sample(m,x,y,routeFordSample);
    return sample.kind==='stream'&&sample.ice==='open'&&sample.hazard===null&&
      WaterLocomotion.mode(sample,false)==='wade'&&WaterLocomotion.mode(sample,true)==='wade';
  }
  const routeFordSample={};

  function routeTileOpen(m,x,y) {
    return Number.isInteger(x)&&Number.isInteger(y)&&chartRouteOpen(m,x,y)&&!m.venueRoofs?.has(y*m.w+x);
  }
  function routeStepClear(m,x,y,nx,ny) {
    const blocked=(a,b)=>!routeTileOpen(m,a,b);
    if(x!==nx&&y!==ny&&(blocked(nx,y)||blocked(x,ny)))return false;
    if(!landmarkStepClear(m,x,y,nx,ny))return false;
    return x===nx||y===ny||Movement.clear((x+nx)/2,(y+ny)/2,blocked);
  }

  function fitTravelerCamps(m) {
    const campsite = new Map(), protectedCells = new Set();
    const existing = m.ents.filter(e=>e.kind==='camp');
    const unassigned = new Set(existing);
    const index=(x,y)=>y*m.w+x;
    const offsets=[[0,1],[1,0],[-1,0],[0,-1]];
    const clear=(x,y)=>routeTileOpen(m,x,y) && m.t[index(x,y)]<=3 &&
      !m.bridgeWater.has(index(x,y)) && !m.occ.has(index(x,y)) && !protectedCells.has(index(x,y));
    function apron(x,y) {
      return offsets.map(([dx,dy])=>[x+dx,y+dy]).filter(at=>clear(...at));
    }
    for (const [id,,[kind,category,legacy],survey] of WorldRouteAtlas.routes) {
      if (kind!=='camp') continue;
      const origin=survey[0];
      let fire, at;
      if (legacy) {
        const match=WorldRoutes.nearest(origin,[...unassigned].map(e=>[e.x,e.y]),48);
        if(match) fire=existing.find(e=>e.x===match[0]&&e.y===match[1]);
        if(fire && apron(fire.x,fire.y).length) {
          at=[fire.x,fire.y];
          unassigned.delete(fire);
        } else fire=null;
      }
      at ??= shorelineRing(m,origin,(x,y)=>clear(x,y)&&!m.keep[index(x,y)]&&
        m.t[index(x,y)]<2&&apron(x,y).length===4,32);
      if (!at) continue;
      const [x,y]=at, r=m.reg[index(x,y)];
      const pads=apron(x,y);
      if (!fire) {
        fire=addEnt(m,{kind:'camp',x,y,r,name:'Campfire',sub:'Rest',ok:'fire'});
        m.lights.push({x:x+.5,y:y+.5,r:38,c:2,fl:1});
        // Reuse the painted woodpile where it fits behind the fire.
        if(category==='roadside'||category==='mountain'){
          const [px,py]=[x+1,y-1],i=index(px,py);
          if(clear(px,py)&&m.t[i]<2&&!m.keep[i]){
            m.props.push({x:px,y:py,r,kind:'pi_woodpile',solid:1});
            m.solid[i]=1;
            m.keep[i]=1;
          }
        }
      }
      fire.fixedCampId='traveler-fire-'+id;
      m.spots[fire.fixedCampId]=at;
      m.keep[index(x,y)]=1;
      const perimeter=[];
      for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        const i=index(x+dx,y+dy);
        if((!dx&&!dy)||clear(x+dx,y+dy)){
          perimeter.push(i);
          protectedCells.add(i);
          m.keep[i]=1;
        }
      }
      campsite.set(id,{fire,category,pads,perimeter});
    }
    m.fixedCamps=campsite;
    m.fixedCampCells=protectedCells;
  }

  // Use the final surface and claims for both the early placement tracks
  // and the surveyed walks. Leave every crossing and both of its approaches
  // intact, including dry tiles that still look like ordinary road.
  function countryRoadBends(m,open,clear){
    const index=(x,y)=>y*m.w+x,overlaps=savedPlotGuard();
    const {tracks=[],verge,cuts}=m.roadScratch;
    const fixed=new Set(),claimed=new Set();
    for(const span of m.surveyRoadCrossings)for(const [x,y] of span.walk)fixed.add(index(x,y));
    const suitable=new Map();
    const dry=([x,y])=>{
      const i=index(x,y);
      if(x<=0||y<=0||x>=m.w-1||y>=m.h-1)return false;
      if(suitable.has(i))return suitable.get(i);
      const ok=(m.t[i]===2||m.t[i]<=1&&(!m.keep[i]||verge.has(i)))&&
        !m.o[i]&&!m.solid[i]&&!m.townPublic[i]&&!m.surface[i]&&!m.occ.has(i)&&!m.bridgeWater.has(i)&&
        !fixed.has(i)&&!m.freshwater.has(i)&&!m.regionalLanes.has(i)&&
        !m.regionalGradeCells.has(i)&&!m.regionalDecks.has(i)&&!m.doorApproaches.has(i)&&
        !m.stairApproaches.has(i)&&!m.landmarkCells.has(i)&&!m.fixedCampCells.has(i)&&
        !m.campSpawnCells.has(i)&&!m.forageParcels.has(i)&&!m.campDeck.has(i)&&
        !m.measuredStairs.has(i)&&!m.pavedWallSteps?.has(i)&&!m.marketDrawbridge?.cells.has(i)&&
        m.pal[m.b[i]].liquid!=='lava'&&!overlaps(x,y)&&
        !Geography.inTown(x,y,4)&&open(x,y);
      suitable.set(i,ok);
      return ok;
    };
    function move(prior,next,width) {
      if(!next.every(dry))return false;
      // The placement survey also stamps an east shoulder. Only reclaim
      // bare cuts we own, without clipping a branch or an older road.
      const old=new Set(),replacement=new Set();
      for(const [x,y] of prior){
        const i=index(x,y);
        if(width&&m.t[i]!==2)continue;
        if(m.t[i]!==2||!verge.has(i)||claimed.has(i))return false;
        old.add(i);
        if(m.t[i+1]===2){
          if(!verge.has(i+1)||claimed.has(i+1)||!dry([x+1,y]))return false;
          old.add(i+1);
        }
      }
      for(let k=0;k<next.length;k++){
        const [x,y]=next[k],i=index(x,y);
        replacement.add(i);
        if(!width&&k&&next[k-1][1]!==y){
          if(!dry([x+1,y]))return false;
          replacement.add(i+1);
        }
        // A diagonal must have dry footing on both sides, and meet the
        // next piece of visible ground even when there is no shoulder.
        if(k&&x!==next[k-1][0]&&y!==next[k-1][1]){
          const [a,b]=next[k-1];
          if(!dry([x,b])||!dry([a,y]))return false;
          replacement.add(index(a,y));
        }
      }
      const a=index(...prior[0]),b=index(...prior.at(-1));
      for(const i of old){
        if(replacement.has(i)||i===a+1||i===b+1)continue;
        for(const j of [i-1,i+1,i-m.w,i+m.w])if(m.t[j]===2&&!old.has(j))return false;
      }
      if(WorldRoutes.audit(next,open,clear))return false;
      if(width>1)for(const [x,y] of WorldRoutes.sweep(next,width,(u,v)=>dry([u,v]),clear))replacement.add(index(x,y));
      for(const i of old)if(i!==a+1&&i!==b+1)m.t[i]=verge.get(i);
      for(const i of replacement){m.t[i]=2;m.keep[i]=1;m.fo[i]=0;claimed.add(i);}
      return true;
    }
    function fit(path,width){
      return WorldRoutes.ease(path,(prior,next)=>move(prior,next,width),point=>{
        const i=index(...point);
        return (m.t[i]===2?verge.has(i)&&!claimed.has(i):!!width)&&dry(point);
      });
    }
    function finish(){
      for(const track of tracks)fit(track);
      if(!cuts)return;
      const branches=new Set(),bank=new Set();
      for(const [i,ground] of cuts){
        if(claimed.has(i)||fixed.has(i)||(m.t[i]!==2&&m.t[i]!==6))continue;
        const x=i%m.w,y=Math.floor(i/m.w);
        if(ground===null||ground===4||m.townPublic[i]||m.surface[i]&&ground!==5||m.bridgeWater.has(i)||m.freshwater.has(i)||
          m.regionalLanes.has(i)||m.regionalGradeCells.has(i)||m.regionalDecks.has(i)||
          m.doorApproaches.has(i)||m.stairApproaches.has(i)||m.landmarkCells.has(i)||
          m.campDeck.has(i)||m.measuredStairs.has(i)||m.pavedWallSteps?.has(i)||
          m.marketDrawbridge?.cells.has(i)||overlaps(x,y)||Geography.inTown(x,y,0))bank.add(i);
        else branches.add(i);
      }
      // Work out from the fitted roads along the original, already clear
      // footprint. When we first meet a whole landing, keep just that
      // approach, including any shared trunk. Never fill a second loop.
      const steps=[1,-1,m.w,-m.w],queue=[],from=new Map();
      function visit(i,prior){
        if(from.has(i)||!branches.has(i)&&!bank.has(i))return;
        from.set(i,prior);
        queue.push(i);
        if(!bank.delete(i))return;
        let k=prior;
        while(branches.delete(k))k=from.get(k);
        const cluster=[i];
        for(const p of cluster)for(const d of steps)if(bank.delete(p+d)){
          cluster.push(p+d);
          from.set(p+d,null);
          queue.push(p+d);
        }
      }
      // Town streets can sit between the cut and the fitted walk.
      const junction=i=>claimed.has(i)||m.townPublic[i];
      for(const i of cuts.keys())if(steps.some(d=>junction(i+d)))visit(i,null);
      for(const i of queue)for(const d of steps)visit(i+d,i);
      for(const i of branches)m.t[i]=cuts.get(i);
    }
    return {fit,claim:i=>claimed.add(i),finish};
  }

  function fitWorldRouteLedger(m) {
    const open=(x,y)=>routeTileOpen(m,x,y);
    const clear=(...args)=>routeStepClear(m,...args);
    const bends=countryRoadBends(m,open,clear);
    const cell=(x,y)=>y*m.w+x;
    // The camp predates the raised rail. Approach Lower Split Weir
    // from the foot of its west stair.
    const hunt=m.camps.find(c=>c.id==='H1');
    if(hunt&&m.roadScratch.weir){
      const path=hunt.bypasses[1];
      const first=path.findIndex(([x,y])=>x===961&&y===1960);
      const last=path.findIndex(([x,y])=>x===968&&y===1951);
      const stair=WorldRoutes.axisPath([961,1960],[961,1951]).concat(WorldRoutes.axisPath([961,1951],[968,1951]).slice(1));
      if(first>=0&&last>first&&!WorldRoutes.audit(stair,open,clear)){
        const old=path.splice(first,last-first+1,...stair);
        const keep=new Set(hunt.bypasses.flat().map(p=>cell(...p)));
        for(const p of old){
          const i=cell(...p);
          if(!keep.has(i)&&m.roadScratch.weir.has(i))m.roadScratch.cuts.set(i,m.roadScratch.weir.get(i));
        }
      }
    }
    const ledger=new Map();
    const sites=new Map(m.sites.map(site=>[site.id,site]));
    const cardinal=[[0,1],[1,0],[-1,0],[0,-1]];
    const preferred=(x,y)=>[2,3,6].includes(m.t[cell(x,y)]) || !!m.townPublic[cell(x,y)];
    const terrainCost=(x,y)=>m.b[cell(x,y)]===9 ? .18 : m.fo[cell(x,y)] ? .08 : 0;
    const approach=({x,y})=>cardinal.map(([dx,dy])=>[x+dx,y+dy]).filter(at=>open(...at));
    for(const [id,parent,[kind,arg,other],survey] of WorldRouteAtlas.routes){
      let start,end,fallback,gates;
      if(kind==='towns'){
        fallback=m.existingTravelPaths.get(arg+'-'+other);
        start=fallback?.[0] || townArrival(arg);
        end=fallback?.at(-1) || townArrival(other);
        gates=[townPoint(arg,townPlans[arg].gates[other]),townPoint(other,townPlans[other].gates[arg])];
      }else if(kind==='ferry'){
        const side=m.ferries.find(f=>f.id===arg)?.[other];
        if(side){
          fallback=m.existingTravelPaths.get(arg+':'+other);
          start=fallback?.[0] || townArrival(side.r);
          end=fallback?.at(-1) || WorldRoutes.nearest(survey.at(-1),approach({x:side.at[0],y:side.at[1]}));
        }
      }else{
        const site=kind==='site' ? sites.get(arg) : m.fixedCamps.get(id)?.fire;
        if(site){
          const land=kind==='camp'?m.fixedCamps.get(id).pads:approach(site);
          start=WorldRoutes.nearest(survey.at(-1),land);
          end=WorldRoutes.nearest(survey.at(-1),ledger.get(parent)?.path || []);
        }
      }
      // Current site approaches can differ from atlas positions after terrain fitting.
      start=start && (open(...start)?start:shorelineRing(m,start,open,12));
      end=end && (open(...end)?end:shorelineRing(m,end,open,12));
      const crossings=m.surveyRoadCrossings.filter(crossing=>crossing.route===id);
      // The lake camp uses the reachable contour around the north ridge.
      const detourLimit=id===106?130000:22000;
      const fit=(from,to,anchors)=>WorldRoutes.fit(m.w,m.h,from,to,anchors,open,clear,preferred,terrainCost,detourLimit);
      const bridgeFit=WorldRoutes.fitCrossings(start,end,survey,crossings,fit,open,clear);
      const width=kind==='towns'?3:kind==='ferry'?2:1;
      let path=bridgeFit ?? (!crossings.length&&fallback&&!WorldRoutes.audit(fallback,open,clear)?fallback:null);
      if(path){
        // An intermediate survey point can lie on the far side of a
        // fitted gate. Drop out-and-back walks without skipping a span.
        const seen=new Map(),direct=[];
        for(const p of path){
          const i=cell(...p);
          if(seen.has(i)){
            while(direct.length>seen.get(i))seen.delete(cell(...direct.pop()));
          }else{
            direct.push(p);
            seen.set(i,direct.length);
          }
        }
        if(direct.length<path.length&&crossings.every(c=>WorldRoutes.traverses(direct,c.walk)))path=direct;
        path=bends.fit(path,width);
      }
      const streetCell=(x,y)=>open(x,y)&&!m.doorApproaches?.has(cell(x,y));
      const area=path ? WorldRoutes.sweep(path,width,streetCell,clear) : [];
      for(const [x,y] of area){
        const i=cell(x,y);
        bends.claim(i);
        if(m.t[i]>1&&m.t[i]!==5 || m.keep[i]&&!m.roadScratch.verge.has(i) ||
          m.townPublic[i] || Geography.inTown(x,y,0) || m.freshwater.has(i) || m.regionalWaterUnder.has(i)) continue;
        m.t[i]=2;
        m.keep[i]=1;
        m.o[i]=0;
        m.fo[i]=0;
      }
      const distance=path?.reduce((length,point,index)=>length+(index?WorldRoutes.distance(path[index-1],point):0),0);
      ledger.set(id,{id,parent,kind,path,width,area,distance,start,end,crossings,gates});
    }
    bends.finish();
    // Retain a footpath to the two surveyed bank walks whose old town
    // links now run on the opposite side of the ponds.
    const reserved=savedPlotGuard();
    for(const [start,parent] of [[[1115,894],8],[[1600,538],90]]){
      const land=(x,y)=>{
        const i=cell(x,y);
        return open(x,y)&&!reserved(x,y)&&!m.doorApproaches.has(i)&&!m.freshwater.has(i)&&
          !m.regionalWaterUnder.has(i)&&!m.campSpawnCells.has(i)&&!m.landmarkCells.has(i)&&
          (preferred(x,y)||(m.t[i]<=1||m.t[i]===5)&&(!m.keep[i]||m.roadScratch.cuts.has(i)));
      };
      const end=WorldRoutes.nearest(start,(ledger.get(parent).path||[]).filter(p=>preferred(...p)&&land(...p)));
      const path=WorldRoutes.fit(m.w,m.h,start,end,[],land,clear,preferred,terrainCost,9000);
      if(!path||path.length>140)continue;
      for(const [x,y] of path){
        const i=cell(x,y);
        if((m.t[i]<=1||m.t[i]===5)&&!m.townPublic[i]){
          m.t[i]=2;m.keep[i]=1;m.fo[i]=0;
        }
      }
    }
    m.worldRouteLedger=ledger;
    WorldRoutes.clearWoodlandPaths(m,WorldRouteAtlas.woodlandPaths);
    if(m.livingWaters)WorldRoutes.clearWoodlandPaths(m,LivingChannels.woodlandPaths);
    delete m.existingTravelPaths;
  }

  function worldRouteAudit(m) {
    if(!m?.worldRouteLedger)return [];
    const blocked=(x,y)=>!routeTileOpen(m,x,y);
    const clear=(x,y,nx,ny)=>routeStepClear(m,x,y,nx,ny)&&
      [.25,.5,.75,1].every(f=>Movement.clear(x+(nx-x)*f,y+(ny-y)*f,blocked));
    const localRoad=Navigation.create(m.w,m.h,(x,y)=>!blocked(x,y),clear);
    const gateAt=(at,toward)=>{
      const start=shorelineRing(m,at,(x,y)=>!blocked(x,y),2);
      const path=start&&toward&&localRoad.route(start,toward,[],4200)?.path;
      return {at,stand:start,distance:path?.length?path.length-1:null,
        usable:!!path&&!WorldRoutes.audit(path,(x,y)=>!blocked(x,y),clear)};
    };
    return [...m.worldRouteLedger.values()].map(route=>{
      const gates=route.gates?.map((at,index)=>gateAt(at,index?route.end:route.start));
      const failure=WorldRoutes.audit(route.path,(x,y)=>!blocked(x,y),clear);
      const blockedShoulder=route.area.find(at=>blocked(...at));
      const bypass=route.crossings.find(crossing=>!WorldRoutes.traverses(route.path,crossing.walk));
      return {id:route.id,distance:route.distance,width:route.width,start:route.start,end:route.end,gates,
        failure:failure || (gates?.some(gate=>!gate.usable)?{reason:'disconnected gate'}:null) || (blockedShoulder ? {reason:'blocked shoulder',at:blockedShoulder}:null) ||
          (bypass ? {reason:'planned crossing bypassed',crossing:bypass.id}:null)};
    });
  }

  function fixedCampSleepSite() {
    if(map!==world||!P||P.venueFloor||P.boatId||P.swim||host.mounted?.())return null;
    const index=P.y*map.w+P.x;
    if(!map.fixedCampCells?.has(index)||map.freshwater?.has(index)||!routeTileOpen(map,P.x,P.y))return null;
    for(const camp of map.fixedCamps.values()){
      if(camp.perimeter.includes(index)&&interactionDistance(camp.fire)!==Infinity) return camp.fire.fixedCampId;
    }
    return null;
  }
