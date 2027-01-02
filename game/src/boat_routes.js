const BoatRoutes = (() => {
  const catalog=typeof PersonalBoats==='undefined'?require('./personal_boats'):PersonalBoats;
  const hydrology=typeof Hydrology==='undefined'?require('./hydrology'):Hydrology;
  const geography=typeof Geography==='undefined'?require('./geography'):Geography;
  const steps=[[0,1],[1,0],[0,-1],[-1,0]];
  const inside=(m,x,y)=>x>0&&y>0&&x<m.w-1&&y<m.h-1;
  const cell=(m,x,y)=>y*m.w+x;
  const modelOf=hull=>catalog.classOf(hull)||catalog.skiff;
  const bridgeAt=(m,x,y)=>m.bridgeWater?.has(cell(m,x,y));
  const bridgeFits=(m,x,y,hull)=>!bridgeAt(m,x,y)||m.bridgeWater.get(cell(m,x,y))>=modelOf(hull).clearHeight;
  // Open water is still required by fishing. Only navigation can use a
  // separately registered bridge span below the pedestrian surface.
  const wet=(m,x,y)=>inside(m,x,y)&&m.t[cell(m,x,y)]===4&&!m.regionalWaterUnder?.has(cell(m,x,y))
    &&hydrology.iceAt(m,x,y)!=='stable'&&!bridgeAt(m,x,y)&&m.surface?.[cell(m,x,y)]!==6&&!m.o?.[cell(m,x,y)]
    &&m.pal[m.b[cell(m,x,y)]]?.liquid!=='lava';
  const seaWater=(m,i)=>m.b[i]===0&&!m.freshwater?.has(i);
  const lakeWater=(m,x,y,i)=>m.freshwater?.has(i)&&geography.freshwaterAt(x,y)?.bodyId==='central-lake';
  const ocean=(m,x,y)=>wet(m,x,y)&&seaWater(m,cell(m,x,y));
  const hullWet=(m,x,y)=>ocean(m,x,y)&&!m.boatObstacles?.has(cell(m,x,y));
  const dry=(m,x,y)=>inside(m,x,y)&&m.t[cell(m,x,y)]!==4&&!m.solid[cell(m,x,y)]&&m.surface?.[cell(m,x,y)]!==6;
  const landingGround=(m,x,y)=>{
    const i=cell(m,x,y);
    return dry(m,x,y)&&!bridgeAt(m,x,y)&&
      (!m.blackwake?.original.has(i)||m.blackwake.landingCells.has(i));
  };
  const riverAt=(m,x,y)=>{
    const waterway=hydrology.navigationAt(m,x,y);
    return waterway?.riverboatOnly?waterway:null;
  };
  const riverQualified=hull=>!hull||hull===catalog.riverboat.id;
  function prepare(m,queue=new Int32Array(m.w*m.h)) {
    const measuredHarbour=m.bridgeWater&&m.harbourHullWater;
    m.boatObstacles=new Set(measuredHarbour||[]);
    for(const p of m.props){
      if(!p.solid&&!p.berth&&!/ship|boat|buoy|wetrock/.test(p.kind))continue;
      if(m.bridgeWater&&p.berth){
        const {x,y,spec,water}=p.berth;
        if(water&&!(measuredHarbour&&(p.berth.measured||p.kind.startsWith('ship_')))){
          const half=spec.beam/2;
          for(let row=Math.floor(y-half);row<Math.ceil(y+half);row++){
            for(let col=Math.floor(x);col<Math.ceil(x+spec.length);col++){
              if(inside(m,col,row))m.boatObstacles.add(cell(m,col,row));
            }
          }
        }
        continue;
      }
      const radius=/ship|boat/.test(p.kind)?6:1;
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        const x=p.x+dx,y=p.y+dy;
        if(inside(m,x,y))m.boatObstacles.add(cell(m,x,y));
      }
    }
    stampShores(m);
    const connected=new Uint8Array(queue.length);
    const home=catalog.docks[0],lake=geography.lakeLaunch;
    const lakeStarts=Array.from({length:9},(_,i)=>[lake.x+i-4+lake.dx,lake.y+lake.dy]);
    const {w,h,t,b,regionalWaterUnder,bridgeWater,boatObstacles,freshwater,tallyRiver,surface,o,pal}=m;
    const lava=pal.map(p=>p?.liquid==="lava");
    function flood(starts,code){
      let tail=0;
      function visit(i){
        if(connected[i]||lava[b[i]]||boatObstacles.has(i))return;
        const clearance=bridgeWater?.get(i);
        if(clearance!==undefined){
          if(clearance<catalog.skiff.clearHeight)return;
        }else if(t[i]!==4||surface?.[i]===6||o?.[i]||regionalWaterUnder?.has(i))return;
        const fresh=freshwater?.has(i);
        const sea=b[i]===0&&!fresh;
        const x=i%w,y=Math.floor(i/w);
        const eligible=m.hydrology?sea||!!hydrology.navigationAt(m,x,y):
          bridgeWater?sea||tallyRiver?.has(i)||fresh&&lakeWater(m,x,y,i):
          code===1?sea:fresh&&lakeWater(m,x,y,i);
        if(!eligible)return;
        connected[i]=code;queue[tail++]=i;
      }
      for(const [x,y] of starts)if(inside(m,x,y))visit(y*w+x);
      for(let j=0;j<tail;j++){
        const i=queue[j],x=i%w;
        if(x>1&&!connected[i-1])visit(i-1);
        if(x<w-2&&!connected[i+1])visit(i+1);
        if(i>=w*2&&!connected[i-w])visit(i-w);
        if(i<w*(h-2)&&!connected[i+w])visit(i+w);
      }
      return tail;
    }
    const seaCount=flood([[home.x+home.dx,home.y+home.dy]],1);
    // In connected maps either fleet can sail and reload anywhere on the
    // shared water. Remember the registered home separately for repair.
    if(m.bridgeWater&&lakeStarts.some(([x,y])=>connected[cell(m,x,y)]===1)){
      for(let i=0;i<seaCount;i++)connected[queue[i]]=3;
    }
    flood(lakeStarts,2);
    m.boatWater=connected;
    if(m.hydrology){
      // Keep the charted landing ramp usable at low speed. It is shallow
      // for wading, with a surveyed path for the stern out to deeper water.
      m.launchRamps=new Set();
      for(const site of m.livingIslands?.sites||[]){
        if(!site.berth)continue;
        const [x,y]=site.landing,[a,b]=site.berth;
        const dx=a-x,dy=b-y;
        for(let step=1;step<=7;step++)for(let across=-2;across<=2;across++)
          m.launchRamps.add(cell(m,x+step*dx+across*dy,y+step*dy-across*dx));
      }
    }
  }
  function stampShores(m){
    const ferryWater=new Set((m.ferries||[]).flatMap(f=>(f.path||[]).map(([x,y])=>cell(m,x,y))));
    for(const site of catalog.waters){
      if(!site.land&&site.radius>5)continue;
      const tiles=[];
      const radius=site.land?1:0;
      const breadth=site.id==='shell-beach'?2:radius;
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-breadth;dx<=breadth;dx++){
        if(site.id==='reed-cove'&&dy===1&&dx===1)continue;
        const x=site.x+dx,y=site.y+dy,i=cell(m,x,y);
        const basin=['pier-skerry','harbour-garden'].includes(site.id);
        if(hullWet(m,x,y)&&(basin||!m.keep[i])&&!ferryWater.has(i)&&!m.occ.has(i))tiles.push([x,y,i]);
      }
      if(!tiles.some(([x,y])=>x===site.x&&y===site.y))continue;
      for(const [x,y,i] of tiles){
        m.t[i]=site.land?5:9;
        m.solid[i]=site.land?0:1;
        m.keep[i]=1;
        m.b[i]=m.reg[i]=site.region;
        m.seen[i]=site.land?1:0;
        if(site.land)m.surface[i]=site.region===5?4:site.region===6||site.region===7?5:0;
      }
    }
  }
  const iceFree=(m,x,y)=>hydrology.iceAt(m,x,y)==='open';
  // Check isolated water on demand. A change of name at a stream mouth
  // or an uncharted pond must not strand a canoe. Keep the shared fleet
  // flood unchanged and leave ice, clearance and hull tests in force.
  function basin(m,x,y,hull){
    const i=cell(m,x,y),charted=m.boatWater?.[i];
    if(charted)return charted;
    if(hull!==catalog.canoe.id||!m.livingWaters||seaWater(m,i)||m.boatObstacles?.has(i))return 0;
    return wet(m,x,y)||bridgeAt(m,x,y)&&m.freshwater?.has(i)?4:0;
  }
  const passable=(m,x,y,hull)=>inside(m,x,y)&&!!basin(m,x,y,hull)&&iceFree(m,x,y)&&
    bridgeFits(m,x,y,hull)&&(riverQualified(hull)||hull===catalog.canoe.id&&riverAt(m,x,y)?.paddling||
      !riverAt(m,x,y)&&!hydrology.poolAt?.(m,x,y)?.boat);
  const clear=(m,x,y,fleet,id,hull)=>passable(m,x,y,hull)&&!fleet.some(b=>b.id!==id&&b.x===x&&b.y===y);
  function landings(m,x,y) {
    return steps.map(([dx,dy])=>[x+dx,y+dy]).filter(([lx,ly])=>landingGround(m,lx,ly));
  }
  // Pose coordinates are on the ground plane. A saved position remains
  // the crew's boarding tile regardless of the offset of the moored hull.
  function skiffPose(boat,x=boat.x,y=boat.y,face=boat.land) {
    const angle=(boat.heading||0)*Math.PI/4+Math.PI/2;
    const pose={dx:-Math.cos(angle),dy:-Math.sin(angle),cx:x+.5,cy:y+.5,hull:boat.hull};
    if(!face)return pose;
    const sx=face[0]-boat.x,sy=face[1]-boat.y;
    if(Math.abs(sx)+Math.abs(sy)!==1)return pose;
    const shift=modelOf(boat.hull).length/2-.48;
    return {...pose,dx:sx,dy:sy,cx:pose.cx-sx*shift,cy:pose.cy-sy*shift};
  }

  const skiffStations=[[-.50,.02],[-.41,.29],[-.24,.46],[.17,.46],[.40,.40],[.50,.27]];
  const workboatStations=[[-.50,.025],[-.40,.28],[-.20,.43],[.20,.46],[.42,.43],[.50,.35]];
  const skiffWet=(m,x,y,hull)=>passable(m,x,y,hull)&&!m.harbourHullWater?.has(cell(m,x,y));
  function skiffWaterline(m,pose,waterline=skiffWet) {
    const {dx,dy,cx,cy}=pose;
    const {length,beam,id}=modelOf(pose.hull);
    const stations=id===catalog.hull?skiffStations:workboatStations;
    // The rails flare past the waterline. The tapered envelope uses the
    // maximum lower-strake breadth and the square transom.
    const w=(length*Math.abs(dx)+beam*Math.abs(dy))/2, h=(length*Math.abs(dy)+beam*Math.abs(dx))/2;
    let open=true;
    for(let y=Math.floor(cy-h);open&&y<=Math.floor(cy+h);y++){
      for(let x=Math.floor(cx-w);x<=Math.floor(cx+w);x++){
        if(!waterline(m,x,y,id)){open=false;break;}
      }
    }
    if(open)return true;
    for(let i=1;i<stations.length;i++){
      const [start,span]=stations[i-1], [end,after]=stations[i];
      for(let t=0;t<=4;t++){
        const part=t/4,u=length*(start+(end-start)*part),v=beam*(span+(after-span)*part);
        for(const side of [-v,0,v]){
          const x=Math.floor(cx+u*dx-side*dy), y=Math.floor(cy+u*dy+side*dx);
          if(!waterline(m,x,y,id))return false;
        }
      }
    }
    return true;
  }

  function hullTouchesBox({dx,dy,cx,cy,hull},west,north,east,south) {
    const {length,beam,id}=modelOf(hull);
    const extentX=(length*Math.abs(dx)+beam*Math.abs(dy))/2;
    const extentY=(length*Math.abs(dy)+beam*Math.abs(dx))/2;
    if(cx+extentX<=west||cx-extentX>=east||cy+extentY<=north||cy-extentY>=south)return false;
    const stations=id===catalog.hull?skiffStations:workboatStations;
    const edge=(side,points)=>points.map(([along,span])=>[
      cx+along*length*dx-side*span*beam*dy,cy+along*length*dy+side*span*beam*dx
    ]);
    const hullOutline=[...edge(1,stations),...edge(-1,stations.slice().reverse())];
    const box=[[west,north],[east,north],[east,south],[west,south]];
    const range=(shape,x,y)=>{
      const projected=shape.map(([u,v])=>u*x+v*y);
      return [Math.min(...projected),Math.max(...projected)];
    };
    const separates=(x,y)=>{
      const [a,b]=range(hullOutline,x,y),[c,d]=range(box,x,y);
      return b<=c||d<=a;
    };
    return !separates(1,0)&&!separates(0,1)&&!hullOutline.some(([x,y],i)=>{
      const [nx,ny]=hullOutline[(i+1)%hullOutline.length];
      return separates(ny-y,x-nx);
    });
  }

  function groundsInRiver(m,boat,x,y,heading) {
    return !riverQualified(modelOf(boat.hull).id)&&!!m.riverNavigation?.size&&
      !skiffWaterline(m,skiffPose({...boat,heading},x,y,null),(m,x,y)=>!riverAt(m,x,y)||
        boat.hull===catalog.canoe.id&&riverAt(m,x,y).paddling);
  }

  function mooredSkiff(m,boat,x=boat.x,y=boat.y,face=boat.land) {
    const stern=skiffPose(boat,x,y,face);
    if(!face||skiffWaterline(m,stern))return stern;
    const {dx,dy}=stern;
    // Put a parallel hull outside the bank if the slip ends before its bow.
    const standOff=Math.max(0,modelOf(boat.hull).beam/2-.48);
    const alongside={...stern,dx:-dy,dy:dx,cx:x+.5-dx*standOff,cy:y+.5-dy*standOff};
    if(skiffWaterline(m,alongside))return alongside;
    const reversed={...alongside,dx:dy,dy:-dx};
    if(skiffWaterline(m,reversed))return reversed;
    return skiffPose(boat,x,y,null);
  }

  function skiffOverlap(a,b) {
    const x=b.cx-a.cx,y=b.cy-a.cy;
    const radius=(p,dx,dy)=>{
      const {length,beam}=modelOf(p.hull);
      return (length*Math.abs(p.dx*dx+p.dy*dy)+beam*.92*Math.abs(p.dx*dy-p.dy*dx))/2;
    };
    return [[a.dx,a.dy],[-a.dy,a.dx],[b.dx,b.dy],[-b.dy,b.dx]].every(([dx,dy])=>
      Math.abs(x*dx+y*dy)<radius(a,dx,dy)+radius(b,dx,dy)-.001);
  }

  function sailingSkiff(m,boat,x,y,heading,fleet) {
    const pose=skiffPose({...boat,heading},x,y,null);
    const nearby=fleet.filter(other=>other.id!==boat.id&&Math.abs(other.x-x)<10&&Math.abs(other.y-y)<10)
      .map(other=>mooredSkiff(m,other));
    const fits=at=>skiffWaterline(m,at)&&!nearby.some(other=>skiffOverlap(at,other));
    if(fits(pose))return pose;
    // At a shore tile the crew can hold the skiff stern-first or parallel to
    // the bank. The save and route still use the same approach coordinate.
    const tx=Math.round(x),ty=Math.round(y);
    for(const face of landings(m,tx,ty)){
      const berth=mooredSkiff(m,{...boat,x:tx,y:ty,heading},x,y,face);
      if(fits(berth))return berth;
    }
    // The next tile offshore can still put a centred transom over the bank.
    // Carry the stern-first departure pose until that clearance opens up.
    const {length}=modelOf(boat.hull), reach=length/2+.52;
    for(const [dx,dy] of steps){
      for(let step=1;step<=Math.ceil(reach);step++){
        const fx=tx+dx*step,fy=ty+dy*step;
        if(!landingGround(m,fx,fy)){
          if(!passable(m,fx,fy,boat.hull))break;
          continue;
        }
        const distance=(fx-x)*dx+(fy-y)*dy,shift=reach-distance;
        if(shift<=0)break;
        const slip={...pose,dx,dy,cx:x+.5-dx*shift,cy:y+.5-dy*shift};
        if(fits(slip))return slip;
        break;
      }
    }
    // Inside a bend the crew can pull a short distance sideways while their
    // feet stay within the hull. Keep the bow on course where that fits.
    for(const offset of [.18,-.18,.30,-.30]){
      const along={...pose,cx:pose.cx-pose.dy*offset,cy:pose.cy+pose.dx*offset};
      if(fits(along))return along;
    }
    const backing={...pose,dx:-pose.dx,dy:-pose.dy};
    return fits(backing)?backing:null;
  }

  function skiffRouteStep(m,boat,x,y,nx,ny,heading,fleet,arrival=null) {
    // The pilot moves continuously between chart nodes. Test the turn's
    // complete one-tile leg, including leaving its current position.
    const stepX=nx-x,stepY=ny-y;
    let prior=arrival!=null&&arrival!==heading?sailingSkiff(m,boat,x,y,arrival,fleet):null;
    if(arrival!=null&&arrival!==heading&&!prior)return false;
    for(let i=0;i<=20;i++){
      const t=i/20;
      const pose=sailingSkiff(m,boat,x+stepX*t,y+stepY*t,heading,fleet);
      if(!pose||boat.trip&&!shallowCraft(boat.hull)&&!skiffWaterline(m,pose,draftFits))return false;
      // Straight travel is already sampled every twentieth of a leg. Sweep
      // a turn or a shift from a centred pose into a bank-side pose too.
      if(arrival!=null){
        if(prior&&(prior.dx!==pose.dx||prior.dy!==pose.dy||
            Math.abs(prior.cx-pose.cx)>.08||Math.abs(prior.cy-pose.cy)>.08)&&
            !sweep(m,boat,prior,pose,fleet))return false;
        prior=pose;
      }
    }
    return true;
  }

  function courseCheck(m,boat,fleet,start,goal,position=start){
    const slips=[];
    if(boat.trip&&m.livingWaters&&typeof LivingChannels!=='undefined'){
      for(const g of LivingChannels.gorges)for(const side of ['upper','lower']){
        const [x,y]=g[side+'Berth'],[u,v]=g[side];
        if([start,goal].some(p=>p[0]===x&&p[1]===y))slips.push({x,y,dx:x-u,dy:y-v});
      }
    }
    return (x,y,nx,ny,heading,arrival)=>{
      for(const s of slips){
        const a=nx-s.x,b=ny-s.y;
        if(a*a+b*b<9&&(a*s.dx+b*s.dy<0||a*s.dy!==b*s.dx))return false;
      }
      const first=x===start[0]&&y===start[1];
      const at=first?position:[x,y];
      const prior=first&&!boat.land?boat.heading:arrival??heading;
      return skiffRouteStep(m,boat,...at,nx,ny,heading,fleet,boat.trip?prior:null);
    };
  }

  function narrowing(m,boat,x,y,dx,dy,heading){
    if(!dx&&!dy)return false;
    for(let n=2;n<=6;n++){
      const u=x+n*dx,v=y+n*dy,i=cell(m,u,v);
      if(!inside(m,u,v)||m.t[i]!==4&&!bridgeAt(m,u,v))break;
      if(!m.freshwater?.has(i)&&!bridgeAt(m,u,v))continue;
      if(!passable(m,u,v,boat.hull)||!sailingSkiff(m,boat,u,v,heading,[]))return true;
    }
    return false;
  }
  // Navigation runs only when a hull moves or a player inspects a launch.
  // A chart cell alone cannot prove a hull can clear the bank, turn and return.
  const shallowCraft=hull=>hull===catalog.canoe.id||hull===catalog.riverboat.id;
  function draftFits(m,x,y,hull){
    if(!m.waterBed||shallowCraft(hull)||bridgeAt(m,x,y))return true;
    const bed=m.waterBed[cell(m,x,y)]&7;
    return !bed||bed>=(hull==='offshore-boat'?4:hull==='fishing-lugger'?3:1)||m.launchRamps?.has(cell(m,x,y));
  }
  function clearPose(m,pose,boat,fleet){
    return skiffWaterline(m,pose,(map,x,y,hull)=>skiffWet(map,x,y,hull)&&draftFits(map,x,y,hull))&&
      !fleet.some(other=>other.id!==boat.id&&!other.stowed&&Math.abs(other.x-pose.cx)<11&&
        Math.abs(other.y-pose.cy)<11&&skiffOverlap(pose,mooredSkiff(m,other)));
  }
  function sweep(m,boat,start,end,fleet){
    if(!start||!end)return false;
    const angle=Math.atan2(start.dy,start.dx);
    let turn=Math.atan2(start.dx*end.dy-start.dy*end.dx,start.dx*end.dx+start.dy*end.dy);
    // Back out of a berth rather than pivoting across the bank.
    if(Math.abs(turn)>Math.PI/2)turn-=Math.sign(turn)*Math.PI;
    const dx=end.cx-start.cx,dy=end.cy-start.cy;
    const steps=Math.ceil((Math.hypot(dx,dy)+Math.abs(turn)*modelOf(boat.hull).length/2)*6);
    for(let i=1;i<steps;i++){
      const t=i/steps,a=angle+turn*t;
      if(!clearPose(m,{hull:boat.hull,dx:Math.cos(a),dy:Math.sin(a),cx:start.cx+dx*t,cy:start.cy+dy*t},boat,fleet))return false;
    }
    return clearPose(m,end,boat,fleet);
  }
  // The true waterline can be narrower than the surveyed curve. Look a
  // fraction of a tile ahead with the actual beam. Try shallow glancing
  // angles first and never add speed or force a turn through a blocker.
  const bankAngles=[Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3].map(a=>[Math.cos(a),Math.sin(a)]);
  function deflect(m,boat,x,y,heading,flow){
    const pose=skiffPose({...boat,heading},x,y,null);
    const speed=Math.hypot(flow.x,flow.y);
    if(!speed)return;
    const scale=.32/speed,dx=flow.x,dy=flow.y;
    function open(u,v){
      pose.cx=x+.5+u*scale;pose.cy=y+.5+v*scale;
      return skiffWaterline(m,pose);
    }
    if(open(dx,dy))return;
    for(const [cos,sin] of bankAngles){
      const u=dx*cos-dy*sin,v=dy*cos+dx*sin;
      if(open(u,v)){flow.x=u;flow.y=v;return;}
    }
  }

  function navigableStep(m,boat,x,y,nx,ny,heading,fleet){
    const from=sailingSkiff(m,boat,x,y,boat.heading,fleet),to=sailingSkiff(m,boat,nx,ny,heading,fleet);
    return sweep(m,boat,from,to,fleet);
  }

  function turnRoom(m,boat,x,y,fleet){
    // Require still space for the whole turning circle, including both ends.
    const radius=Math.hypot(modelOf(boat.hull).length,modelOf(boat.hull).beam)/2;
    for(let j=-Math.ceil(radius);j<=Math.ceil(radius);j++)for(let i=-Math.ceil(radius);i<=Math.ceil(radius);i++){
      if(Math.hypot(Math.max(0,Math.abs(i)-.5),Math.max(0,Math.abs(j)-.5))>radius)continue;
      if(!skiffWet(m,x+i,y+j,boat.hull)||!draftFits(m,x+i,y+j,boat.hull))return false;
    }
    return !fleet.some(other=>other.id!==boat.id&&!other.stowed&&Math.hypot(other.x-x,other.y-y)<radius+modelOf(other.hull).length);
  }
  function danger(m,x,y,boat){
    return hydrology.danger?.(m,x,y,boat.hull)||0;
  }
  function movingWater(m,x,y,boat,switching){
    if(bridgeAt(m,x,y)||hydrology.insideGorge?.(m,x,y)||hydrology.poolAt?.(m,x,y)?.boat||danger(m,x,y,boat)>0)return true;
    if(!m.hydrology)return false;
    const flow=hydrology.currentAt(m,x+.5,y+.5);
    return Math.hypot(flow.x,flow.y)>(switching ? .15 : 1.1);
  }
  // Bounded per-hull search. Each node stores the heading reached by a
  // reversible departure. A turn circle proves stop and reverse clearance.
  const helmSteps=[[0,1,0],[1,0,6],[0,-1,4],[-1,0,2],[1,1,7],[-1,1,1],[-1,-1,3],[1,-1,5]];
  function reversible(m,boat,fleet){
    const {x,y,hull}=boat, origin=mooredSkiff(m,boat);
    if(!clearPose(m,origin,boat,fleet))return false;
    const queue=[{x,y,pose:origin}],seen=new Set([cell(m,x,y)]);
    for(let j=0;j<queue.length&&j<72;j++){
      const at=queue[j];
      if(Math.hypot(at.x-x,at.y-y)>=Math.max(3,modelOf(hull).length/2)&&turnRoom(m,boat,at.x,at.y,fleet))return true;
      for(const [dx,dy,heading] of helmSteps){
        const nx=at.x+dx,ny=at.y+dy,key=cell(m,nx,ny);
        if(dx&&dy&&(!clear(m,nx,at.y,fleet,boat.id,hull)||!clear(m,at.x,ny,fleet,boat.id,hull)))continue;
        if(seen.has(key)||!passable(m,nx,ny,hull)||danger(m,nx,ny,boat)>0)continue;
        if(m.hydrology){
          const flow=hydrology.currentAt(m,nx+.5,ny+.5);
          if(Math.hypot(flow.x,flow.y)>.8*(modelOf(hull).riverSpeed||modelOf(hull).seaSpeed||catalog.seaSpeed))continue;
        }
        const pose=sailingSkiff(m,boat,nx,ny,heading,fleet);
        if(!sweep(m,boat,at.pose,pose,fleet)||!sweep(m,boat,pose,at.pose,fleet))continue;
        seen.add(key);queue.push({x:nx,y:ny,pose});
      }
    }
    return false;
  }
  function bankLaunch(m,boat,land,fleet){
    const [lx,ly]=land;
    if(!landingGround(m,lx,ly))return {reason:'Stand on a dry, solid bank.'};
    let reason='Move to a clear water’s edge.';
    for(const [dx,dy] of steps){
      const x=lx+dx,y=ly+dy;
      if(!inside(m,x,y)||m.t[cell(m,x,y)]!==4)continue;
      if(!iceFree(m,x,y)){reason='The water is frozen.';continue;}
      if(!passable(m,x,y,boat.hull)){reason='This hull cannot use this stretch.';continue;}
      if(movingWater(m,x,y,boat,false)){reason='Find a calm bank outside bridges, rapids and gorges.';continue;}
      if(!draftFits(m,x,y,boat.hull)){reason='This hull needs a deeper berth.';continue;}
      const candidate={...boat,x,y,land,heading:dx?dx>0?6:2:dy>0?0:4};
      if(!suitableLanding(m,candidate,fleet,land)){reason='The berth is too tight or occupied.';continue;}
      if(!reversible(m,candidate,fleet)){reason='No clear passage out and back.';continue;}
      return {x,y,land,heading:candidate.heading,bodyId:m.hydrology?hydrology.sample(m,x+.5,y+.5).bodyId:undefined};
    }
    return {reason};
  }
  function swapSite(m,from,to,fleet){
    const {x,y,heading}=from;
    const others=fleet.filter(b=>b.id!==from.id&&b.id!==to.id);
    for(const boat of [from,to]){
      if(movingWater(m,x,y,boat,true))return {reason:'Switch in still water away from bridges and gorges.'};
      if(!turnRoom(m,boat,x,y,others))return {reason:'Both boats need room to turn in clear water.'};
    }
    return {x,y,heading,bodyId:from.bodyId,land:null};
  }

  function berths(m,dock,hull=catalog.hull) {
    const out=[],offsets=[0,1,-1,2,-2,3,-3,4,-4];
    if(hull!==catalog.hull)offsets.push(5,-5,6,-6,7,-7,8,-8);
    for(const offset of offsets){
      const x=dock.x+offset*dock.dy,y=dock.y+offset*dock.dx;
      const bx=x+dock.dx,by=y+dock.dy;
      if(landingGround(m,x,y)&&passable(m,bx,by,hull)&&passable(m,bx+dock.dx,by+dock.dy,hull))out.push([bx,by,x,y]);
    }
    const extra=dock.bodyId?null:{6:[684,463,684,462],7:[630,101,631,101]}[dock.region];
    if(extra&&landingGround(m,...extra.slice(2))&&passable(m,extra[0],extra[1],hull))out.push(extra);
    return out;
  }

  function suitableLanding(m,boat,fleet,face) {
    if(Math.abs(boat.x-face[0])+Math.abs(boat.y-face[1])!==1||!landingGround(m,...face))return false;
    const pose=mooredSkiff(m,boat,boat.x,boat.y,face);
    return skiffWaterline(m,pose)&&!fleet.some(other=>other.id!==boat.id&&
      Math.abs(other.x-boat.x)<10&&Math.abs(other.y-boat.y)<10&&skiffOverlap(pose,mooredSkiff(m,other)));
  }

  // A compass bearing has no path to follow. Limit the search to the beach
  // contacts in this basin. Actual steering still tests every hull movement.
  function islandBearing(m,boat,fleet,site) {
    if(!boat||!site?.landing||!passable(m,boat.x,boat.y,boat.hull))return null;
    const [a,b]=site.landing,origin=basin(m,boat.x,boat.y,boat.hull);
    const fits=(x,y)=>clear(m,x,y,fleet,boat.id,boat.hull)&&
      !!(origin&basin(m,x,y,boat.hull))&&suitableLanding(m,{...boat,x,y},fleet,site.landing);
    if(Math.abs(a-boat.x)+Math.abs(b-boat.y)===1&&fits(boat.x,boat.y))return [boat.x,boat.y];
    if(site.berth&&fits(...site.berth))return site.berth;
    for(const [dx,dy] of steps)if(fits(a+dx,b+dy))return [a+dx,b+dy];
    return null;
  }

  function availableBerths(m,dock,fleet,hull=catalog.hull) {
    if(!catalog.offers(dock).some(model=>model.id===hull))return [];
    const available=berths(m,dock,hull).filter(([x,y,a,b])=>clear(m,x,y,fleet,undefined,hull)&&
      suitableLanding(m,{x,y,hull},fleet,[a,b]));
    // Leave room between rails when working berths permit it.
    const crowded=([x,y])=>fleet.some(boat=>Math.abs(boat.x-x)+Math.abs(boat.y-y)<=1);
    return available.sort((a,b)=>Number(crowded(a))-Number(crowded(b)));
  }

  const vesselWater=(m,x,y)=>m.boatWater?.[cell(m,x,y)];
  const nativeWater=boat=>boat.bodyId==='central-lake'?2:1;
  function hullIceFree(m,boat,x=boat.x,y=boat.y,heading=boat.heading) {
    if(typeof WaterLocomotion==='undefined'||!WaterLocomotion.hasQueries())return true;
    const pose=boat.land?mooredSkiff(m,boat,x,y):skiffPose({...boat,heading},x,y,null);
    return skiffWaterline(m,pose,(m,x,y)=>iceFree(m,x,y));
  }

  function boatPosition(m,boat) {
    const hull=modelOf(boat.hull).id;
    if(boat.stowed||!passable(m,boat.x,boat.y,hull))return false;
    if(boat.trip)return catalog.validTrip(boat)&&inside(m,...boat.trip.launch)&&inside(m,...boat.trip.fallback)&&
      !!sailingSkiff(m,boat,boat.x,boat.y,boat.heading,[]);
    if(!(vesselWater(m,boat.x,boat.y)&nativeWater(boat)))return false;
    if(!hullIceFree(m,boat))return false;
    if(riverQualified(hull)||!m.riverNavigation?.size)return true;
    const pose=boat.land?mooredSkiff(m,boat):skiffPose(boat,boat.x,boat.y,null);
    return skiffWaterline(m,pose,(m,x,y)=>!riverAt(m,x,y));
  }
  function repairFleet(m,fleet) {
    // Reserve already valid hulls first; one damaged skiff cannot displace any
    // unaffected hull, including when their IDs are interleaved.
    const reserved=new Set(), recover=[],held=[];
    let changed=false;
    for(const boat of [...fleet].sort((a,b)=>a.id-b.id)){
      // Trip recovery belongs to the verified dry launch, never to the
      // berth repair that relocates old unoccupied craft to their seller.
      if(boat.stowed||boat.trip)continue;
      const code=nativeWater(boat), at=cell(m,boat.x,boat.y);
      if(boatPosition(m,boat)&&!reserved.has(at)){
        if(m.riverNavigation?.size&&boat.land&&!suitableLanding(m,boat,[],boat.land)){
          const face=landings(m,boat.x,boat.y).find(face=>suitableLanding(m,boat,held,face));
          if(!face){recover.push([boat,code]);continue;}
          boat.land=face;
          changed=true;
        }
        reserved.add(at);
        held.push(boat);
        continue;
      }
      recover.push([boat,code]);
    }
    for(const [boat,code] of recover){
      const home=code===2?geography.lakeLaunch:catalog.docks.find(d=>d.region===boat.dock)||catalog.docks[0];
      const docks=code===2?[home]:[home,...catalog.docks.filter(d=>d!==home)];
      let replacement=null;
      for(const dock of docks){
        const choices=m.riverNavigation?.size?availableBerths(m,dock,held,boat.hull):berths(m,dock,boat.hull);
        replacement=choices.find(([x,y,lx,ly])=>!reserved.has(cell(m,x,y))&&(vesselWater(m,x,y)&code)&&
          hullIceFree(m,{...boat,x,y,land:[lx,ly]}));
        if(replacement)break;
      }
      for(let r=1;!replacement&&r<=24;r++)for(let dy=-r;dy<=r&&!replacement;dy++){
        for(let dx=-r;dx<=r;dx++){
          if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;
          const x=home.x+dx,y=home.y+dy, landing=landings(m,x,y).find(face=>
            !m.riverNavigation?.size||suitableLanding(m,{...boat,x,y},held,face));
          if(passable(m,x,y,boat.hull)&&(vesselWater(m,x,y)&code)&&!reserved.has(cell(m,x,y))&&landing&&
             hullIceFree(m,{...boat,x,y,land:landing})){
            replacement=[x,y,...landing];
            break;
          }
        }
      }
      if(!replacement)continue;
      const [x,y,landX,landY]=replacement;
      reserved.add(cell(m,x,y));
      Object.assign(boat,{x,y,land:[landX,landY]});
      held.push(boat);
      changed=true;
    }
    return changed;
  }

  function habitat(x,y) {
    return catalog.waters.find(s=>Math.hypot(x-s.x,y-s.y)<=s.radius);
  }

  function inlandId(m,x,y) {
    const ids=m.fishingPoolIds||=new Map(), start=cell(m,x,y);
    if(ids.has(start))return ids.get(start);
    const stack=[[x,y]], seen=new Set([start]);
    let lowest=start;
    for(let i=0;i<stack.length;i++){
      const [lx,ly]=stack[i];
      for(const [dx,dy] of steps){
        const nx=lx+dx,ny=ly+dy,key=cell(m,nx,ny);
        if(seen.has(key)||!wet(m,nx,ny)||ocean(m,nx,ny)||m.freshwater?.has(key))continue;
        seen.add(key);
        stack.push([nx,ny]);
        lowest=Math.min(lowest,key);
      }
    }
    const label='fresh-pool:'+lowest%m.w+':'+Math.floor(lowest/m.w);
    for(const key of seen)ids.set(key,label);
    return label;
  }

  const saltProfiles={
    'pier-skerry':'salt-harbor','reed-cove':'reed-estuary','shell-beach':'sand-shore','gravel-bar':'salt-cove',
    'black-sand-islet':'sand-shore','shingle-reef':'salt-reef','offshore-rocks':'cold-shelf','harbour-garden':'salt-cove',
    'west-tallyport-shelf':'shelf-break','highwatch-outer-shelf':'deep-slope','brackwater-south-reef':'salt-reef','east-kell-reef':'salt-reef',
  };
  function shoreBrackish(x,y,region) {
    if(region!==2&&region!==7)return false;
    const [u,v]=geography.toTownSurvey(region,x,y);
    return region===2?u>=612&&u<=675&&v>=1092&&v<=1117:
      u>=627&&u<=669&&v>=83&&v<=102;
  }
  function coastalRegion(m,x,y) {
    if(m.w!==geography.size[0]||m.h!==geography.size[1])return m.reg[cell(m,x,y)];
    const radius=5;
    let best=radius*radius+1,result=m.reg[cell(m,x,y)];
    for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
      const distance=dx*dx+dy*dy;
      if(distance>=best)continue;
      const mass=geography.landmass(x+dx,y+dy);
      if(mass){best=distance;result=m.reg[cell(m,x+dx,y+dy)];}
    }
    return result;
  }

  const CAST_RANGE=5;
  const SHORE_CAST_RANGE=CAST_RANGE, BOAT_CAST_RANGE=CAST_RANGE;
  const withinCastRange=(sx,sy,x,y)=>(x-sx)**2+(y-sy)**2<=CAST_RANGE**2;
  const hydro = (m,x,y) => m?.hydrology ? hydrology.sample(m,x+.5,y+.5) : null;
  const poolAt = (m,x,y) => m.hydrology ? hydrology.poolAt?.(m,x,y) : null;
  const onIce = (m,x,y) => m?.hydrology && hydrology.iceAt(m,x,y)==='stable';
  const castLane=(m,x,y)=>wet(m,x,y)&&!onIce(m,x,y)&&!m.harbourHullWater?.has(cell(m,x,y));

  // Depth belongs to the landing tile. A line can still cross the wash.
  // Swimming depth alone never creates a deep-water species or offshore school.
  function fishingDepth(m,i,original){
    const level=m.waterBed?.[i]&7;
    if(!level)return original;
    if(level<=3)return 'shallow';
    return level===5&&original==='deep'?'deep':'mid';
  }

  function holdsFish(m,x,y,surface){
    const code=m.waterBed?.[cell(m,x,y)],level=code&7;
    if(!level)return true;
    if(level===1)return false;
    if(level>=4)return true;
    const material=code>>3, pool=surface?.kind==='pool',pond=surface?.kind==='pond';
    // A shallow ledge, reed margin or submerged cobble needs connected refuge.
    // Tiny vegetated ponds and named stream-end pools can shelter fish in the
    // pocket itself. Don't borrow depth from across land, a hull or a confluence.
    if(!pool&&material!==3&&!(level===3&&(material===2||material===4)))return false;
    let pocket=0;
    for(const [dx,dy] of steps){
      const a=x+dx,b=y+dy,other=m.waterBed[cell(m,a,b)]&7;
      if(other<2||!castLane(m,a,b))continue;
      const next=hydro(m,a,b);
      if(next?.bodyId!==surface?.bodyId||next?.kind==='stream'||next?.hazard==='rapids')continue;
      if(other>=4||pool&&next?.poolId===surface.poolId)return true;
      if(pond&&next?.kind==='pond'){
        if(level===3&&m.waterBed[cell(m,a,b)]===3*8+3)return true;
        if(++pocket>=2)return true;
      }
    }
    return false;
  }

  function castWater(m,x,y) {
    if(!m||!Number.isInteger(x)||!Number.isInteger(y)||!castLane(m,x,y))return false;
    return fishingTarget(m,x,y,hydro(m,x,y));
  }
  function fishingTarget(m,x,y,surface,pool=poolAt(m,x,y)) {
    // Test the crest before the unmeasured bed, ice hole and stream exceptions.
    if(surface?.hazard==='rapids')return false;
    if(pool)return surface.ice==='open'&&!surface.deck&&(m.waterBed?.[cell(m,x,y)]&7)!==1;
    if (surface?.ice === 'hole') return true;
    if (surface?.kind === 'stream') {
      return !!(m.livingWaters && !surface.deck && surface.ice==='open' &&
        surface.hazard!=='rapids' && LivingChannels.profile(m,x,y));
    }
    if (!holdsFish(m,x,y,surface)) return false;
    if (surface?.kind === 'pool') return !!surface.poolId;
    // Small standing pools can offer a shore cast even when their bank
    // lies inside the old nine-water-tile floor. Streams stay excluded.
    if (surface?.kind === 'pond' && steps.some(([dx,dy])=>
      castLane(m,x+dx,y+dy) && hydro(m,x+dx,y+dy)?.kind === 'pond')) return true;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(!wet(m,x+dx,y+dy))return false;
    }
    return true;
  }

  // Walk the squares crossed by the segment connecting the two tile centers.
  // A line exactly through a corner can pass if at least one side is open water.
  function clearCastLane(m,x,y,tx,ty) {
    const dx=Math.abs(tx-x),dy=Math.abs(ty-y),sx=Math.sign(tx-x),sy=Math.sign(ty-y);
    let ix=0,iy=0;
    while(ix<dx||iy<dy){
      const across=(2*ix+1)*dy,down=(2*iy+1)*dx;
      if(across===down&&!castLane(m,x+sx,y)&&!castLane(m,x,y+sy))return false;
      if(across<=down){x+=sx;ix++;}
      if(across>=down){y+=sy;iy++;}
      if(!castLane(m,x,y))return false;
    }
    return true;
  }

  function shoreCastClear(m,sx,sy,x,y) {
    if (!m || !Number.isInteger(sx) || !Number.isInteger(sy) || !castWater(m,x,y)) return false;
    return !poolAt(m,x,y)?.boat && clearFromBank(m,sx,sy,x,y,hydro(m,x,y));
  }
  function clearFromBank(m,sx,sy,x,y,target) {
    if (onIce(m,sx,sy)) {
      const stand = hydro(m,sx,sy);
      if(stand?.hazard==='rapids')return false;
      return target?.ice === 'hole' && target.bodyId === stand.bodyId && Math.abs(sx-x)+Math.abs(sy-y) === 1;
    }
    if (target?.ice === 'hole') return false;
    return dry(m,sx,sy)&&withinCastRange(sx,sy,x,y)&&hydro(m,sx,sy)?.hazard!=='rapids'&&clearCastLane(m,sx,sy,x,y);
  }

  function fishingStances(m,x,y,target) {
    for(let dy=-SHORE_CAST_RANGE;dy<=SHORE_CAST_RANGE;dy++)for(let dx=-SHORE_CAST_RANGE;dx<=SHORE_CAST_RANGE;dx++){
      const sx=x+dx,sy=y+dy;
      if(withinCastRange(sx,sy,x,y)&&passable(m,sx,sy)&&hydro(m,sx,sy)?.hazard!=='rapids'&&clearCastLane(m,sx,sy,x,y))return true;
      if((!m.seen||m.seen[cell(m,sx,sy)]||onIce(m,sx,sy))&&clearFromBank(m,sx,sy,x,y,target))return true;
    }
    return false;
  }

  function waterProfile(m,x,y) {
    if(!m||m.ship||m.dungeon||m.venue||!Number.isInteger(x)||!Number.isInteger(y)||!wet(m,x,y))return null;
    const surface = hydro(m,x,y);
    if (surface?.ice === 'stable' || surface?.kind === 'lava') return null;
    const pool=poolAt(m,x,y),i=cell(m,x,y),openWater=surface?.ice!=='hole'&&passable(m,x,y),
      patchReachable=!m.harbourHullWater?.has(i)&&fishingTarget(m,x,y,surface,pool)&&
        (openWater||(!pool?.boat&&fishingStances(m,x,y,surface)));
    // A surveyed slack pocket can shelter fish even in a one-tile stream.
    // Keep existing refuge and discovery identities where surveys meet.
    if(pool){
      const local=m.livingWaters&&LivingChannels.profile(m,x,y);
      const stream=surface.kind==='stream',cold=pool.name==='Slate Narrows'||pool.name==='White Stair'||pool.name==='North Spill';
      return {bodyId:surface.bodyId||surface.reachId,reachId:surface.reachId,region:m.reg[i]||1,
        salinity:'fresh',depth:stream?'shallow':fishingDepth(m,i,pool.boat?'deep':'mid'),
        substrate:stream?'gravel':'rock',cover:stream?'timber':'boulders',current:'slow',
        habitat:stream?'gravel-inflow':cold?'cold-inflow':'river-pool',...local,
        quietPool:pool.name,gorge:pool.boat,openWater:local?local.openWater&&openWater:openWater,patchReachable};
    }
    if(m.livingWaters && surface?.ice!=='hole'){
      const local=LivingChannels.profile(m,x,y)||LivingIslands.profile(m,x,y);
      if(local)return {...local,patchReachable,openWater:local.openWater&&openWater};
    }
    const contact = surface?.poolId ? {poolId:surface.poolId,bodyId:surface.poolId,reachId:surface.reachId} :
      surface?.reachId ? {reachId:surface.reachId} : {};
    if (surface?.ice === 'hole') contact.iceHole=i;
    if(m.freshwater?.has(i)){
      const authored=geography.freshwaterAt(x,y);
      if(authored)return {...authored,...contact,depth:fishingDepth(m,i,authored.depth),openWater,patchReachable};
    }
    const shore=m.shoreField?m.shoreField[i]>70:steps.some(([dx,dy])=>dry(m,x+dx,y+dy));
    const site=habitat(x,y), salt=ocean(m,x,y);
    const region=(salt?site?.region||coastalRegion(m,x,y):m.reg[i])||1;
    if(!salt){
      return {bodyId:inlandId(m,x,y),...contact,region,salinity:'fresh',depth:fishingDepth(m,i,shore?'shallow':'mid'),
        substrate:'soft-silt',cover:'reed',current:'still',habitat:'river-pool',openWater,patchReachable};
    }
    const brackish=site?.id==='reed-cove'||shoreBrackish(x,y,region);
    let kind=site?(saltProfiles[site.id]||site.habitat):null;
    if(!kind&&region===1){
      const [u,v]=geography.toTownSurvey(1,x,y);
      if(u>=230&&u<=294&&v>=910&&v<=981)kind='salt-harbor';
    }
    if(!kind&&brackish)kind=region===7?'north-estuary':'estuary';
    // The darker toe of a beach or ledge is still coastal habitat. In
    // Highwatch a colour-only test would put boat-only shelf fish on shore.
    const coastal=shore||(m.waterBed?.[i]&7)===4;
    if(!kind)kind=coastal?(region===5?'sand-shore':region>=6?'salt-reef':'salt-cove'):region===7?'cold-shelf':'salt-shoal';
    const deep=['cold-shelf','shelf-break','deep-slope','warm-current','outer-bank','warm-shelf','canyon'].includes(kind);
    const rocky=['salt-reef','cold-shelf','shelf-break','deep-slope','canyon'].includes(kind);
    return {bodyId:brackish?'estuary:'+region:'outer-sea',region,salinity:brackish?'brackish':'salt',
      depth:fishingDepth(m,i,shore?'shallow':deep?'deep':'mid'),substrate:rocky?'rock':brackish?'soft-silt':'sand',
      cover:kind==='weed-line'?'weed':brackish?'reed':rocky?'reef':'open',
      current:deep?'fast':brackish?'tidal':'slow',habitat:kind,openWater,patchReachable};
  }

  function castOpportunity(m,actor,target,includeDistant) {
    if(!m||!actor||!target||m.ship||m.dungeon||m.venue)return null;
    const {x,y}=target, {x:sx,y:sy,boatId,hull}=actor;
    if(!Number.isInteger(sx)||!Number.isInteger(sy)||!Number.isInteger(x)||!Number.isInteger(y))return null;
    const outOfRange=!withinCastRange(sx,sy,x,y);
    if(outOfRange&&!includeDistant)return null;
    if (actor.swimming || !castWater(m,x,y)) return null;
    const profile=waterProfile(m,x,y);
    if (!profile || !inside(m,sx,sy)) return null;
    const stand=hydro(m,sx,sy);
    if(stand?.hazard==='rapids')return null;
    if(profile.gorge && (!boatId || hull!==catalog.riverboat.id || actor.wading || actor.mounted ||
       stand?.deck || !castLane(m,sx,sy) || poolAt(m,sx,sy)?.name!==profile.quietPool))return null;
    if (actor.wading) {
      // Only a live on-foot origin opts in. Chart banks, patch discovery and
      // migration probes must keep their existing dry-shore requirements.
      if (boatId || actor.mounted || !m.hydrology || sx===x&&sy===y ||
          hydrology.iceAt(m,x,y)!=='open' || !castLane(m,sx,sy) || m.boatObstacles?.has(cell(m,sx,sy))) return null;
      if (stand.ice!=='open' || stand.footing!=='wade' || !clearCastLane(m,sx,sy,x,y)) return null;
    } else if (boatId) {
      if (profile.iceHole !== undefined || !passable(m,sx,sy,hull) || !clearCastLane(m,sx,sy,x,y)) return null;
    } else if (profile.iceHole !== undefined || onIce(m,sx,sy)) {
      if (!shoreCastClear(m,sx,sy,x,y)) return null;
    } else if (!dry(m,sx,sy) || !clearCastLane(m,sx,sy,x,y)) return null;
    const site=profile.salinity==='fresh'?null:habitat(x,y);
    const habitatKey=site?.id==='highwatch-outer-shelf'?'offshore-rocks':site?.id;
    const {region,habitat:waterHabitat,...water}=profile;
    return {region,groundId:site?.id||target.fid||'water:'+region+':'+Math.floor(x/12)+':'+Math.floor(y/12),
      habitat:habitatKey||(waterHabitat==='salt-harbor'?'salt-harbor':profile.salinity==='fresh'?'inland':'coast'),
      ...water,...(m.livingWaters?{livingWaters:true}:{}),waterHabitat,access:boatId?'boat':'shore',waterTile:[x,y],stance:[sx,sy],
      ...(boatId?{boatId}:{}),...(outOfRange?{outOfRange:true}:{})};
  }
  const fishableWater=(m,actor,target)=>castOpportunity(m,actor,target,false);
  const inspectCastOpportunity=(m,actor,target)=>castOpportunity(m,actor,target,true);
  return {bankLaunch,swapSite,courseCheck,narrowing,deflect,navigableStep,landingGround,prepare,skiffPose,skiffWaterline,hullIceFree,hullTouchesBox,mooredSkiff,sailingSkiff,skiffRouteStep,islandBearing,availableBerths,suitableLanding,passable,clear,dry,landings,berths,boatPosition,repairFleet,riverAt,groundsInRiver,waterProfile,fishableWater,inspectCastOpportunity,withinCastRange,castLane,castWater,shoreCastClear,SHORE_CAST_RANGE,BOAT_CAST_RANGE};
})();
if(typeof module!=='undefined')module.exports=BoatRoutes;
