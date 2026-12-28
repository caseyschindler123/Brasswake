  function regionalDiagram(spec, upper=false) {
    const grid=upper?spec.upper:spec.grid;
    return Array.from({length:spec.h},(_,y)=>Array.from(grid.slice(y*spec.w,(y+1)*spec.w),(tile,x)=>{
      const i=y*spec.w+x;
      if(tile==='0')return ' ';
      if(tile==='4')return 'o';
      if(!upper&&tile==='1'&&x>0&&y>0&&x+1<spec.w&&y+1<spec.h&&
        [1,-1,spec.w,-spec.w].every(offset=>grid[i+offset]!=='0'))return '#';
      return '.';
    }).join(''));
  }

  function regionalCourtyardPassage(room, edge) {
    // Reedworkers enter the drying court from the south aisle. This is an
    // interior opening and stays separate from the public service door.
    return room.plan?.id==='civic-2'&&edge.x===6&&edge.y===8&&edge.side==='north' ? .16 : 0;
  }

  function regionalBevel(plan,bevel){
    const [a,b]=bevel,dx=b[0]-a[0],dy=b[1]-a[1];
    const cross=([x,y])=>dx*(y-a[1])-dy*(x-a[0]);
    const side=Math.sign(cross([plan.w/2,plan.h/2]));
    const inside=p=>cross(p)*side>=-1e-7;
    const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.0001;
    const edges=[];
    for(const e of plan.roofEdges){
      let p=[e.x0,e.y0],q=[e.x1,e.y1];
      const l=inside(p),r=inside(q);
      if(!l&&!r)continue;
      if(l!==r){
        const t=cross(p)/(cross(p)-cross(q)),cut=[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
        if(l)q=cut;else p=cut;
      }
      if(!same(p,q))edges.push({a:p,b:q,door:plan.doors.find(d=>d.x===e.x&&d.y===e.y&&d.side===e.side)});
    }
    const end=edges.find(e=>!edges.some(q=>same(e.b,q.a)));
    const start=edges.find(e=>!edges.some(q=>same(e.a,q.b)));
    if(!end||!start)return null;
    edges.push({a:end.b,b:start.a,door:undefined,bevel:true});
    const points=[],used=new Set();
    for(let e=start;e&&!used.has(e);e=edges.find(q=>same(e.b,q.a))){
      used.add(e);points.push(e.a);
    }
    if(points.length!==edges.length)return null;
    return {points,edges,centerFeet:true};
  }

  function regionalDetail(b,spec) {
    b.regionalDesign=spec;
    b.regionalRise=spec.height;
    b.regionalForm=spec.form;
    if(spec.upper)b.regionalUpper=regionalDiagram(spec,true);
  }

  function regionalMoveOccupant(m,e,x,y) {
    const old=e.x+e.y*m.w;
    if(m.occ.get(old)===e)m.occ.delete(old);
    const dx=x-e.x,dy=y-e.y;
    e.x=e.fx=x;e.y=e.fy=y;
    if(Number.isFinite(e.hx))e.hx+=dx;
    if(Number.isFinite(e.hy))e.hy+=dy;
    if(e.solid)m.occ.set(x+y*m.w,e);
  }

  function applyRegionalForms(m) {
    const parcelCells=new Map();
    for(const b of m.blds) {
      const previous=b.plan;
      if(!previous)continue;
      const spec=regionalSurvey[b.r]?.buildings[previous.id];
      if(!spec||b.home||b.measured||b.x!==spec.before[0]||b.y!==spec.before[1])continue;
      regionalDetail(b,spec);
      if(spec.surveyed)continue;

      const previousX=b.x,previousY=b.y;
      const diagram=regionalDiagram(spec);
      const plan=Buildings.compile({id:previous.id,x:spec.x,y:spec.y,w:spec.w,h:spec.h,diagram,doors:spec.doors});
      // The authoritative tile mask carries partitions and revised setbacks.
      for(const [i,tile] of plan.tiles.entries()){
        if(tile!==Number(spec.grid[i]))throw Error(previous.id+' mismatch at tile '+i);
      }
      for(let i=0;i<previous.tiles.length;i++) {
        if(!previous.tiles[i])continue;
        const cell=b.y*m.w+previousX+i%previous.w+Math.floor(i/previous.w)*m.w;
        if(m.venueRoofs.get(cell)===b)m.venueRoofs.delete(cell);
        if(m.landmarkCells?.get(cell)===b)m.landmarkCells.delete(cell);
        if(!m.occ.has(cell)){m.solid[cell]=0;m.t[cell]=regionalGroundTile(b.r);}
      }
      if(b.foundation){
        for(let yy=b.y-1;yy<=b.y+previous.h;yy++)for(let xx=previousX-1;xx<=previousX+previous.w;xx++){
          const i=xx+yy*m.w,remaining=m.landmarkProximity?.get(i)?.filter(other=>other!==b);
          if(remaining?.length)m.landmarkProximity.set(i,remaining);
          else m.landmarkProximity?.delete(i);
        }
        delete b.foundation;
      }
      if(previousX!==spec.x||previousY!==spec.y) {
        if(b.slot==='casino')b.serviceId ||= 'service:'+b.r+':casino:'+previousX+':'+previousY;
        const dx=spec.x-previousX,dy=spec.y-previousY;
        for(const e of m.ents)if(e.venueId===previous.id)regionalMoveOccupant(m,e,e.x+dx,e.y+dy);
        for(const p of m.props)if(p.venueId===previous.id){p.x+=dx;p.y+=dy;}
        b.x=spec.x;b.y=spec.y;
      }
      b.w=spec.w;b.h=spec.h;b.by=(b.y+b.h)*T-1;b.plan=plan;b.diagram=diagram;
      if(spec.bevel){
        b.regionalOutline=regionalBevel(plan,spec.bevel);
        if(b.regionalOutline){
          for(let y=b.y-1;y<=b.y+b.h;y++)for(let x=b.x-1;x<=b.x+b.w;x++){
            const i=x+y*m.w;
            const around=m.landmarkProximity.get(i)||[];
            m.landmarkProximity.set(i,[...around,b]);
            if(Buildings.contains(plan,x-b.x,y-b.y))m.landmarkCells.set(i,b);
          }
        }
      }
      const coverings=b.furniture.filter(f=>Buildings.walkable(plan,Math.floor(f.x),Math.floor(f.y)));
      b.furniture=spec.counter?coverings.filter(f=>f.p.endsWith('_floor')):coverings;
      for(const [i,j] of spec.counter||[]) {
        b.furniture.push({p:'f'+b.r+'_counter',x:i+.5,y:j+.85});
      }
      if(spec.trade){
        b.name=spec.trade;
        b.regionalTrade=true;
        const [i,j]=spec.keeper;
        const kind=spec.trade==='Map seller'?'cartographer':'shopkeep';
        addEnt(m,{kind,r:b.r,x:b.x+i,y:b.y+j,name:spec.trade,venueId:plan.id,
          id:plan.id+'-clerk',spr:folkSprite(AD?.chars.extra.stall,plan.id,{apron:'#735b52'})});
      }
      for(const [i,tile] of plan.tiles.entries()){
        if(!tile)continue;
        const x=b.x+i%b.w,y=b.y+Math.floor(i/b.w),k=x+y*m.w;
        if(spec.workshopRefit){
          m.o[k]=m.fo[k]=m.surface[k]=m.townPublic[k]=0;
        }
        m.keep[k]=1;m.reg[k]=m.b[k]=b.r;
        m.t[k]=tile===Buildings.COURT?regionalGroundTile(b.r):3;
        m.solid[k]=Number(tile===Buildings.WALL);
        if(plan.roof[i])m.venueRoofs.set(k,b);
        parcelCells.set(k,b);
      }
    }
    // Resolved after all masks so a moved lot cannot erase a neighbour's wall.
    for(const [k,b] of parcelCells)
      m.solid[k]=Number(b.plan.tiles[(Math.floor(k/m.w)-b.y)*b.w+k%m.w-b.x]===Buildings.WALL);
    for(const b of m.blds){
      const spec=b.regionalDesign;
      if(!spec||spec.surveyed)continue;
      for(const door of b.plan.doors)for(const p of [door,door.inside,door.outside])
        m.doorApproaches.add(b.x+p.x+(b.y+p.y)*m.w);
      for(const [x,y] of spec.counter||[])reserveFloorFurniture(m,b,b.x+x+(b.y+y)*m.w);
    }
    for(const e of m.ents){
      const k=e.x+e.y*m.w,b=parcelCells.get(k);
      if(!b||!e.solid||!m.solid[k]||e.venueId!==b.plan.id)continue;
      const next=venuePosition(m,b,[e.x-b.x,e.y-b.y]);
      if(next)regionalMoveOccupant(m,e,...next);
    }
    const workshops=new Set(['civic','work','warehouse','guild','stable']);
    for(const b of m.blds){
      if(!b.enter||!workshops.has(b.slot)||b.w<6)continue;
      const worker=m.ents.find(e=>e.kind==='venuefolk'&&!e.venueSeated&&e.venueId===b.plan.id);
      if(worker){
        worker.regionalDuty={b,home:[worker.x,worker.y],wait:3+b.r*.2};
        worker.wander=1;
      }
    }
  }

  function regionalWindowDuty(m){
    for(const worker of m.ents.filter(e=>e.regionalDuty&&e.r!==1)){
      const {b}=worker.regionalDuty,shape=regionalShape(b),options=[];
      const height=regionalHeight(b);
      for(const [index,bay] of shape.bays.entries()){
        const opening=regionalWindow(b,bay,0,height,index);
        if(!opening||opening.mode==='closed')continue;
        const mid=regionalMix(opening.a,opening.e,.5);
        for(const offset of [.72,1.05]){
          const x=b.x+Math.floor(mid[0]-offset),y=b.y+Math.floor(mid[1]-offset);
          const i=x+y*m.w;
          if(m.venueRoofs.get(i)!==b||m.solid[i]||m.occ.has(i)||
            m.doorApproaches.has(i)||m.venueStairs.has(i)||m.venueGroundLandings.has(i))continue;
          if(b.furniture.some(f=>b.x+Math.floor(f.x)===x&&b.y+Math.floor(f.y)===y))continue;
          if(!chartSteps.some(([dx,dy])=>m.venueRoofs.get(i+dx+dy*m.w)===b&&chartOpen(m,x+dx,y+dy)))continue;
          options.push({x,y,i,dist:Math.hypot(worker.x-x,worker.y-y)});
        }
      }
      const before=venueReach(m,b);
      const preferred=options.sort((a,b)=>a.dist-b.dist).find(p=>before.has(p.i)&&venueReach(m,b,p.i).size===before.size-1);
      if(!preferred)continue;
      regionalMoveOccupant(m,worker,preferred.x,preferred.y);
      worker.regionalDuty.home=[preferred.x,preferred.y];
    }
  }

  function regionalResidentStep(e,dt){
    const duty=e.regionalDuty,{b,home}=duty;
    if(map!==world||e.busy||Math.hypot(e.x-P.x,e.y-P.y)>12)return false;
    duty.wait-=dt;
    if(duty.wait>0)return false;
    duty.wait=28+(b.x%7)*5;
    if(world.streetHours?.time.phase==='night')return false;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const x=e.x+dx,y=e.y+dy,i=x+y*map.w;
      if(Math.hypot(x-home[0],y-home[1])>1||map.doorApproaches.has(i)||map.shopCustomers?.has(i)||
        map.venueStairs.has(i)||map.venueGroundLandings.has(i)||
        map.venueRoofs.get(i)!==b||!npcStepClear(e,dx,dy))continue;
      const before=venueReach(map,b);
      if(!before.has(i)||venueReach(map,b,i).size!==before.size-1)continue;
      faceActor(e,dx,dy);sit(map,e,x,y);e.tx=x;e.ty=y;
      return true;
    }
    return false;
  }

  function regionalGroundTile(r) {
    return r===2?6:r===8?3:2;
  }
