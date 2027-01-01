  function regionalTownSetup(m) {
    applyRegionalForms(m);
    fitPilgrimageLots(m);
    const index=(x,y)=>y*m.w+x;
    const parcels=new Set();
    for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){
      if(!b.plan||Buildings.contains(b.plan,x-b.x,y-b.y))parcels.add(index(x,y));
    }
    const reserved=new Set(m.props.map(o=>index(o.x,o.y)));
    for(let r=1;r<RegionalTownPlans.architects.length;r++){
      const [oldX,oldY,w,h,side,offset,walk]=RegionalTownPlans.architects[r];
      const original=r===4?lakefront.parcels['architect-4'].at:Geography.fromTownSurvey(r,oldX,oldY);
      const [x,y]=PilgrimageTownPlan.destination(r,...original);
      const changed=x!==original[0]||y!==original[1];
      const actor=m.ents.find(e=>e.kind==='architect'&&e.r===r);
      if(!actor)throw Error('Missing architect in region '+r);
      const b={x,y,w,h,r,slot:'architect',townCore:true,by:(y+h)*T-1};
      for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++){
        const i=index(xx,yy);
        if(changed&&!parcels.has(i)&&m.t[i]!==4&&!m.bridgeWater.has(i)){
          if(m.o[i]){m.o[i]=m.fo[i]=m.solid[i]=0;}
          m.townPublic[i]=0;
        }
        if(parcels.has(i)||m.solid[i]||m.townPublic[i]||m.t[i]===4||m.occ.has(i)||reserved.has(i))
          throw Error('Blocked architect parcel '+r+' at '+xx+','+yy);
        parcels.add(i);
      }
      const id='architect-'+r;
      const spec=regionalSurvey[r].buildings[id];
      worldBuilding(m,b,{id,name:actor.name+' · Architect',serviceId:'service:'+r+':architect',diagram:regionalDiagram(spec),doors:[{side,offset}]});
      regionalDetail(b,spec);
      b.furniture=spec.counter.map(([i,j])=>({p:'f'+r+'_counter',x:i+.5,y:j+.84,fit:['Drafting counter',.91,.68,1.08]}));
      for(const [i,j] of spec.counter)m.solid[index(x+i,y+j)]=1;
      m.blds.push(b);
      const prior=index(actor.x,actor.y);
      if(m.occ.get(prior)===actor)m.occ.delete(prior);
      b.architectFrom=[actor.x,actor.y];
      actor.x=actor.fx=x+1;actor.y=actor.fy=y+1;actor.venueId=id;
      m.occ.set(index(actor.x,actor.y),actor);
      const d=b.plan.doors[0];
      for(const p of [d,d.inside,d.outside])m.doorApproaches.add(index(x+p.x,y+p.y));
      for(let j=0;j<b.plan.roof.length;j++)if(b.plan.roof[j])
        m.venueRoofs.set(index(x+j%w,y+Math.floor(j/w)),b);
      m.keep[index(actor.x,actor.y)]=1;
      // Extend the existing public approach using the local walking surface.
      const newWalk=changed?[[x+d.outside.x,y+d.outside.y]]:r===4?[[x+w,y+offset],[x+w+1,y+offset],[x+w+2,y+offset],
        [x+w+2,y+offset-1],[x+w+2,y+offset-2],[x+w+2,y+offset-3],[x+w+2,y+offset-4]]:null;
      for(const [xx,yy] of newWalk||walk.map(([sx,sy])=>Geography.fromTownSurvey(r,sx,sy))){
        const i=index(xx,yy);
        if(changed&&m.o[i])m.o[i]=m.fo[i]=m.solid[i]=0;
        if(m.solid[i]||m.t[i]===4)throw Error('Blocked architect approach '+r);
        if(m.t[i]<2||m.t[i]===5)m.t[i]=r===2?6:r===3||r===7?2:3;
        m.townPublic[i]=r;m.keep[i]=1;
      }
    }

    m.regionalGround=new Map();
    for(let r=2;r<RegionalTownPlans.regions.length;r++){
      if(r===4)continue; // The old crossing has no town grading.
      const open=(x,y)=>{
        const i=index(x,y),t=m.t[i];
        return m.reg[i]===r&&t<8&&t!==4&&!m.solid[i]&&!parcels.has(i);
      };
      const doors=m.blds.filter(b=>b.r===r&&b.enter).flatMap(b=>b.plan.doors.map(d=>({x:b.x+d.outside.x,y:b.y+d.outside.y})));
      const surveyDoors=doors.map(({x,y})=>{const [sx,sy]=Geography.toTownSurvey(r,x,y);return {x:sx,y:sy};});
      const cells=RegionalTownPlans.layout(r,(x,y)=>open(...Geography.fromTownSurvey(r,x,y)),surveyDoors);
      for(const {x:sx,y:sy,tier,tile} of cells.values()){
        const [x,y]=Geography.fromTownSurvey(r,sx,sy);
        const i=index(x,y),old=m.t[i],quiet=tier==='yard'||tier==='green';
        if(old===6&&(r!==2||!Geography.land(x,y)))continue;
        if(quiet&&(reserved.has(i)||m.occ.has(i)||m.doorApproaches.has(i)))continue;
        if(quiet&&tier==='yard'&&r!==8&&m.townPublic[i]!==r)continue;
        if(quiet&&old<2&&tier==='yard')continue;
        if(!quiet){
          m.keep[i]=1;
          m.townPublic[i]=r;
        }
        m.t[i]=tile;
        if(old===6||m.surface[i]===3)m.surface[i]=0;
        if(r===8&&tile===3&&(tier==='main'||tier==='court'))m.surface[i]=3;
        m.regionalGround.set(i,tier);
      }
    }
    applyRegionalGround(m);
    layPilgrimageStreets(m);
    registerRegionalWallClearance(m);
    fitRegionalStairWidths(m);
    m.venueGroundLandings=new Set([...m.venues.values()].flatMap(v=>{
      const [x,y]=v.street;
      // The Highwatch counter and the stair beside it leave one tile to
      // enter the cellar mouth from the banking hall. Keep that turn open.
      if(v.id==='bank-7')return [index(x,y),index(x-1,y)];
      if(!v.stairEdges)return [index(x,y)];
      const side=v.stairEdges[0]<x-.5?-1:1;
      return [index(x,y),index(x+side,y),index(x+side,v.stair.y)];
    }));
    furnishRegionalRooms(m);
    m.townRoomProps=new Map();
    for(const prop of m.props){
      const owner=m.venueRoofs.get(index(prop.x,prop.y));
      if(!owner?.enter||owner.measured||owner.plan.id!==prop.venueId)continue;
      const entries=m.townRoomProps.get(owner)||[];
      entries.push(prop);m.townRoomProps.set(owner,entries);
      prop.townRoomOwned=true;
    }
    regionalWindowDuty(m);
    fitMapRoomStaff(m);
    for(const b of m.blds)fitRegionalInterior(m,b);
    fitTownQuestContacts(m);
    fitMapWallCharts(m);
  }

  // A quest contact needs a public interior stance with its own reachable prompt.
  function fitTownQuestContacts(m) {
    const cell=(x,y)=>y*m.w+x;
    const rooms=new Map(m.blds.filter(b=>b.enter).map(b=>[b.plan.id,b]));
    for(const actor of m.ents.filter(e=>e.kind==='npc'&&e.i>0&&e.r>1)){
      const room=rooms.get(actor.venueId);
      if(!room)continue;
      const contacts=m.ents.filter(e=>e!==actor&&e.r===actor.r&&e.venueId===actor.venueId);
      const clear=(x,y,nx,ny)=>landmarkStepClear(m,x,y,nx,ny);
      const approach=(seen,x,y)=>chartSteps.some(([dx,dy])=>{
        const nx=x+dx,ny=y+dy;
        return seen.has(cell(nx,ny))&&clear(nx,ny,x,y)&&!contacts.some(other=>
          Math.hypot(other.x-nx,other.y-ny)<=1&&clear(nx,ny,other.x,other.y));
      });
      const previous=cell(actor.x,actor.y);
      if(approach(venueReach(m,room),actor.x,actor.y))continue;
      if(m.occ.get(previous)===actor)m.occ.delete(previous);
      const reachable=venueReach(m,room);
      const positions=[...reachable].map(i=>[i%m.w,Math.floor(i/m.w),i])
        .filter(([x,y,i])=>i!==previous&&!m.doorApproaches.has(i)&&
          !room.furniture.some(f=>x===room.x+Math.floor(f.x)&&y===room.y+Math.floor(f.y)))
        .sort(([x,y],[a,b])=>Math.hypot(x-actor.x,y-actor.y)-Math.hypot(a-actor.x,b-actor.y));
      const next=positions.find(([x,y,i])=>{
        const seen=venueReach(m,room,i);
        return seen.size===reachable.size-1&&approach(seen,x,y);
      });
      if(next)regionalMoveOccupant(m,actor,next[0],next[1]);
      else if(actor.solid)m.occ.set(previous,actor);
    }
  }

  function fitMapRoomStaff(m) {
    for(const b of m.blds.filter(b=>b.cartographer&&!b.measured)){
      const actor=m.ents.find(e=>e.kind==='cartographer'&&e.venueId===b.plan.id);
      if(!actor)continue;
      const reached=venueReach(m,b);
      const approach=(x,y)=>chartSteps.some(([dx,dy])=>reached.has(x+dx+(y+dy)*m.w)&&
        landmarkStepClear(m,x+dx,y+dy,x,y));
      if(m.venueRoofs.get(actor.x+actor.y*m.w)===b&&approach(actor.x,actor.y))continue;
      const options=[...reached].map(i=>[i%m.w,Math.floor(i/m.w),i]).filter(([x,y,i])=>
        b.plan.tiles[(y-b.y)*b.w+x-b.x]===Buildings.FLOOR&&!m.doorApproaches.has(i)&&
        !b.furniture.some(f=>b.x+Math.floor(f.x)===x&&b.y+Math.floor(f.y)===y)&&approach(x,y))
        .sort(([x,y],[nx,ny])=>Math.hypot(x-actor.x,y-actor.y)-Math.hypot(nx-actor.x,ny-actor.y));
      const next=options.find(([, ,i])=>venueReach(m,b,i).size===reached.size-1);
      if(next)regionalMoveOccupant(m,actor,next[0],next[1]);
    }
  }

  function registerRegionalWallClearance(m) {
    const blockedSteps=m.pavedWallSteps=new Map();
    const normal={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
    for(const b of m.blds){
      if(!b.plan||b.foundation||b.regionalOutline)continue;
      const edges=[];
      const nearby=new Set();
      for(const edge of b.plan.roofEdges){
        const {x,y,side,x0,y0,x1,y1}=edge;
        if(b.plan.doors.some(d=>d.x===x&&d.y===y&&d.side===side))continue;
        const [dx,dy]=normal[side],xx=b.x+x,yy=b.y+y,i=yy*m.w+xx;
        const other=i+dx+dy*m.w,passage=regionalCourtyardPassage(b,edge);
        if(passage){
          // Reserve both sides for foot traffic before seating and furniture.
          m.doorApproaches.add(i);
          m.doorApproaches.add(other);
        }
        // The tile mask already blocks walls with a solid cell on either
        // side. Courts and shared walls can have walkable paving on both.
        if(m.solid[i]||m.solid[i+dx+dy*m.w])continue;
        const a=[x0,y0],end=[x1,y1];
        if(passage){
          edges.push({a,b:regionalMix(a,end,passage)},{a:regionalMix(a,end,1-passage),b:end});
        }else{
          edges.push({a,b:end});
          const forward=chartSteps.findIndex(([sx,sy])=>sx===dx&&sy===dy);
          const back=chartSteps.findIndex(([sx,sy])=>sx===-dx&&sy===-dy);
          blockedSteps.set(i,(blockedSteps.get(i)||0)|(1<<forward));
          blockedSteps.set(other,(blockedSteps.get(other)||0)|(1<<back));
        }
        for(let sy=-1;sy<=1;sy++)for(let sx=-1;sx<=1;sx++)nearby.add(i+sx+sy*m.w);
      }
      if(!edges.length)continue;
      b.surfaceCollision={edges,centerFeet:true};
      for(const i of nearby){
        if(!m.landmarkProximity.has(i))m.landmarkProximity.set(i,[]);
        m.landmarkProximity.get(i).push(b);
      }
    }
  }

  function fitTownNpcApproaches(m,reachable) {
    for(const e of m.ents){
      if(e.venueId||!['folk','rival','specialist'].includes(e.kind)||!e.roam&&!Geography.inTown(e.x,e.y,9))continue;
      const publicRoad=e.wander>=2;
      const canStand=(x,y,openStreet)=>{
        const i=y*m.w+x;
        if(m.pilgrimageSiteCells?.has(i)||m.reg[i]!==e.r||!chartDry(m,x,y)||m.venueRoofs.has(i)||m.doorApproaches.has(i))return false;
        if(m.occ.has(i)&&m.occ.get(i)!==e)return false;
        return !openStreet||(e.roam||m.townPublic[i])&&(publicRoad?publicNpcGround(m,e,i):[2,3,6].includes(m.t[i]));
      };
      const approach=(x,y,openStreet)=>chartSteps.some(([dx,dy])=>{
        const nx=x+dx,ny=y+dy;
        if(openStreet&&(e.roam ? nx<e.roam[0]||ny<e.roam[1]||nx>e.roam[2]||ny>e.roam[3]
          : e.wander!==3&&Math.hypot(nx-TOWN[e.r][0],ny-TOWN[e.r][1])>=26))return false;
        return canStand(nx,ny,openStreet)&&reachable[ny*m.w+nx]&&landmarkStepClear(m,nx,ny,x,y);
      });
      if(canStand(e.x,e.y,false)&&approach(e.x,e.y,publicRoad))continue;
      let at;
      // The capital's authored walking bounds include outlying lawns where
      // the next connected street can be more than twelve steps away.
      const search=e.roam?22:12;
      for(let d=1;d<=search&&!at;d++)for(let dy=-d;dy<=d&&!at;dy++){
        const dx=d-Math.abs(dy);
        for(const x of [e.x-dx,e.x+dx]){
          const y=e.y+dy;
          if(canStand(x,y,true)&&approach(x,y,publicRoad)){at=[x,y];break;}
        }
      }
      if(!at)continue;
      regionalMoveOccupant(m,e,...at);
      if(Array.isArray(e.home))e.home=at.slice();
    }
  }

  const townRoomFittings={
    architect:[['Drafting desk',.94,.76,.90],['Plan cabinet',.87,.45,1.57],['Waiting bench',.90,.46,.52]],
    civic:[['Dispatch desk',.94,.71,.90],['Document shelves',.90,.48,1.76],['Waiting bench',1.68,.49,.52]],
    temple:[['Temple lectern',.88,.54,1.13],['Waiting bench',1.73,.48,.52],['Waiting bench',1.73,.48,.52],['Document shelves',.86,.42,1.76]],
    palace:[['Reception counter',2.08,.69,1.11,6,8],['Dispatch desk',1.24,.71,.90,26,10],
      ['Writing desk',1.30,.77,.90,27,8]],
    stable:[['Saddle rack',.85,.49,1.43],['Stock shelves',.88,.46,1.58]],
    work:[['Chest',.78,.59,.66]],
    house:[['Guest bed',.72,.92,.68],['Chest',.78,.59,.66]],
    cottage:[['Guest bed',.72,.92,.68],['Chest',.78,.59,.66]]
  };
  function furnishRegionalRooms(m){
    for(const b of m.blds){
      let fittings=townRoomFittings[b.slot];
      if(!b.enter||b.home||b.measured||!fittings)continue;
      if(['house','cottage','stable'].includes(b.slot)&&b.furniture.length)continue;
      const workshopChest=b.slot==='work'?'f'+b.r+'_chest':null;
      if(workshopChest&&(b.r===1||!b.venueBench||b.furniture.some(f=>f.p===workshopChest)))continue;
      const reserved=new Set();
      const cell=(x,y)=>b.x+x+(b.y+y)*m.w;
      for(const f of b.furniture)reserved.add(cell(Math.floor(f.x),Math.floor(f.y)));
      if(b.slot==='architect'){
        reserved.add(cell(2,1));reserved.add(cell(1,2));
        if(b.regionalDesign?.talk)reserved.add(cell(...b.regionalDesign.talk));
      }
      const workers=m.ents.filter(e=>e.venueId===b.plan.id&&e.solid);
      for(const [n,[name,width,depth,height,wantX,wantY]] of fittings.entries()){
        const across=Math.ceil(width),along=Math.ceil(depth),before=venueReach(m,b);
        const x0=wantX??(n%2?b.w-2:1),y0=wantY??(n===2?b.h-2:1);
        const choices=[];
        for(let y=1;y+along<b.h;y++)for(let x=1;x+across<b.w;x++){
          const cells=[];
          for(let dy=0;dy<along;dy++)for(let dx=0;dx<across;dx++)cells.push(cell(x+dx,y+dy));
          if(cells.some(i=>!before.has(i)||reserved.has(i)||m.solid[i]||m.occ.has(i)||
            m.doorApproaches.has(i)||m.venueStairs.has(i)||m.venueGroundLandings.has(i)))continue;
          // Keep the central processional route free from the door to the dais.
          if(b.slot==='palace'&&y+along>8&&x<18&&x+across>15)continue;
          choices.push({x,y,cells,distance:Math.abs(x-x0)+Math.abs(y-y0)});
        }
        choices.sort((a,b)=>a.distance-b.distance);
        for(const {x,y,cells} of choices){
          for(const i of cells)m.solid[i]=1;
          const after=venueReach(m,b);
          const accessible=workers.every(e=>chartSteps.some(([dx,dy])=>after.has(e.x+dx+(e.y+dy)*m.w)));
          if(after.size===before.size-cells.length&&accessible){
            b.furniture.push({p:workshopChest||'catalog',fit:[name,width,depth,height],x:x+across/2,y:y+along-.075});
            for(const i of cells){
              reserved.add(i);
              reserveFloorFurniture(m,b,i);
            }
            break;
          }
          for(const i of cells)m.solid[i]=0;
        }
      }
      if(workshopChest&&!b.furniture.some(f=>f.p===workshopChest)){
        // A narrow workshop still needs storage. Place a shallow chest
        // within the rear perimeter row, clear of walkable tiles.
        const bay=regionalShape(b).bays.filter(s=>!s.door&&s.normal[1]<-.99&&s.length>=.8)
          .sort((a,c)=>a.a[1]-c.a[1]||c.a[0]+c.b[0]-a.a[0]-a.b[0])[0];
        if(bay){
          const [x,y]=regionalMix(bay.a,bay.b,.5);
          b.furniture.push({p:workshopChest,fit:['Chest',.74,.55,.64],x,y:y+.78});
        }
      }
    }
  }

  // Take the chart before later construction changes the ground. The walking
  // minimap uses local terrain, so keep this opaque snapshot as runs, not a
  // second full-world canvas. Each row can be read independently for reveals.
  const chartBandHeight=64;
  function regionalWorldMini(m,atlas) {
    const bands=[],offsets=new Uint32Array(m.h);
    const pixels=new Uint32Array(m.w*chartBandHeight),rgb=new Uint8ClampedArray(3);
    const colours=m.pal.map(b=>[b.g,b.G,b.d,b.p,b.w,b.s,'#6b5238',b.df,'#3a3a40',b.mt].map(hex));
    const northTone=[],northClimate={};
    const [red,green,blue]=colours[0][4],sea=(red<<16)|(green<<8)|blue;
    const freshwater={shallow:hex('#4e8274'),mid:hex('#396d78'),deep:hex('#2d526a')};
    for(let y0=0;y0<m.h;y0+=chartBandHeight){
      const bottom=Math.min(m.h,y0+chartBandHeight);
      for(let off=0;off<(bottom-y0)*m.w;off++){
        const i=y0*m.w+off,x=i%m.w,y=Math.floor(i/m.w);
        const privateTile=blackwakeChartCell(m,x,y,i);
        // Open sea has one unshaded colour. Keep all concealed sites,
        // inland profiles and tinted coastal cells on the full path.
        if(!privateTile&&m.t[i]===4&&m.b?.[i]===0&&!m.freshwater?.has(i)){
          pixels[off]=sea;
          continue;
        }
        const k=privateTile?.tile??m.t[i],bio=privateTile?.bio??atlas.palette(i),woods=privateTile?.woods??m.fo[i];
        const fresh=k===4&&m.freshwater?.has(i)&&Geography.freshwaterAt(x,y);
        // Basin depth follows distance from shore. Habitat boundaries
        // inside the same lake do not make straight stripes on the water.
        const depth=fresh&&fresh.bodyId==='central-lake'&&fresh.bank>=8?'deep':fresh?.depth;
        const base=fresh?freshwater[depth]:colours[bio][k];
        const local=!privateTile&&m.north&&NorthernBiomes.natural(m,i)?NorthernBiomes.tone(northTone,colours[8][k],m.north.at(x,y,northClimate),woods,k===9):base;
        const natural=!privateTile&&!fresh&&m.b?.[i]&&(k<2||k===9||k===4||k===5&&!m.surface?.[i]);
        const c=natural&&m.north?.chart?m.north.chart(x,y,m.reg[i],local,colours,k):local;
        const gain=k===9?(hash(x,y,5)<.5?.72:.95):k<2?(woods?.62:.85):1;
        // Match ImageData's clamping and half-to-even rounding before packing.
        for(let cidx=0;cidx<3;cidx++)rgb[cidx]=c[cidx]*gain;
        pixels[off]=(rgb[0]<<16)|(rgb[1]<<8)|rgb[2];
      }
      for(const b of m.blds){
        if(b.blackwake||b.y>=bottom||b.y+b.h<=y0)continue;
        const left=Math.max(0,b.x),right=Math.min(m.w,b.x+b.w);
        if(left>=right)continue;
        for(let y=Math.max(b.y,y0);y<Math.min(b.y+b.h,bottom);y++){
          const row=(y-y0)*m.w;
          if(!b.plan)pixels.fill(0x5a3a2a,row+left,row+right);
          else for(let x=left;x<right;x++){
            if(b.plan.roof[(y-b.y)*b.w+x-b.x])pixels[row+x]=0x5a3a2a;
          }
        }
      }
      // A run always fits into the pixels already consumed. Store its length
      // minus one in the high byte and keep all three color channels exact.
      let count=0;
      for(let y=y0;y<bottom;y++){
        offsets[y]=count;
        const start=(y-y0)*m.w,end=start+m.w;
        for(let i=start;i<end;){
          const colour=pixels[i],limit=Math.min(i+256,end);
          let next=i+1;
          while(next<limit&&pixels[next]===colour)next++;
          pixels[count++]=((next-i-1)<<24)|colour;
          i=next;
        }
      }
      bands.push(pixels.slice(0,count));
    }
    return {bands,offsets};
  }
