  // Keep survey cell indices and parcel IDs tied to their original town grids.
  // Brackwater's initial dry parcels were refitted for the expanded shoreline.
  // These two shells still finish on their surveyed raised foundations.
  const brackwaterFootings = {
    'building-2-607-1026': [607,1026],
    'building-2-662-1028': [663,1028],
  };
  const regionalSurvey=RegionalWalks.map(district=>{
    if(!district)return district;
    const {r}=district;
    const point=([x,y,...rest])=>[...Geography.fromTownSurvey(r,x,y),...rest];
    const cell=i=>Geography.surveyedCell(r,i);
    const buildings=Object.fromEntries(Object.entries(district.buildings).map(([id,spec])=>{
      const [x,y]=point([spec.x,spec.y]);
      const before=point((r===2&&brackwaterFootings[id])||[spec.beforeX??spec.x,spec.y]);
      const moved=r===4&&lakefront.parcels[id];
      const workshop=PilgrimageTownPlan.workshops[id];
      if(workshop)return [id,{...spec,...workshop,before:moved?moved.at:before,workshopRefit:true}];
      return [id,moved?{...spec,x:moved.at[0],y:moved.at[1],before:moved.at}:{...spec,x,y,before}];
    }));
    if(r===4)return {...district,buildings,street:[],main:[],wet:[],heights:[],grades:[],zones:[],clear:[],joins:[]};
    return {...district,buildings,
      street:district.street.map(cell),main:district.main.map(cell),wet:district.wet.map(cell),
      heights:district.heights.map(([i,z])=>[cell(i),z]),
      grades:district.grades.map(g=>({...g,knots:g.knots.map(point)})),
      zones:district.zones.map(z=>{const [x,y]=point([z.x,z.y]);return {...z,x,y};}),
      clear:district.clear.map(point),joins:district.joins.map(([a,b,edges])=>[a,b,edges.map(point)]),
    };
  });
  function applyRegionalGround(m) {
    const grade=m.regionalGrade=new Map(), lanes=m.regionalLanes=new Map();
    const structures=m.regionalStructures=[],barriers=m.regionalBarriers=new Set();
    const gradeCells=m.regionalGradeCells=new Set();
    const wallBetween=(a,b)=>{
      gradeCells.add(a);gradeCells.add(b);barriers.add(Math.min(a,b)+":"+Math.max(a,b));
    };
    const decks=m.regionalDecks=new Set(),wet=m.regionalWet=new Set(),ward=m.regionalTownNamed=new Map();
    const at=(x,y)=>x+y*m.w;
    const parcelAt=new Map(), brackwaterLandings=new Set();
    for(const b of m.blds){
      if(b.r===2&&b.enter)for(const {outside} of b.plan?.doors||[])
        brackwaterLandings.add(at(b.x+outside.x,b.y+outside.y));
      for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
        if(!b.plan||Buildings.contains(b.plan,x,y))parcelAt.set(at(b.x+x,b.y+y),b);
      }
    }
    for(const district of regionalSurvey.slice(1)){
      const {r}=district, primary=new Set(district.main);
      if(r===8)for(let y=135;y<=265;y++)for(let x=250;x<=410;x++){
        const i=at(...Geography.fromTownSurvey(r,x,y));
        if(m.surface[i]===3)m.surface[i]=0;
      }
      for(const [i,z] of district.heights)grade.set(i,z);
      for(const [x,y,kind] of district.clear){
        const i=at(x,y);
        if(kind==='terrain'&&!m.occ.has(i)&&!parcelAt.has(i))m.solid[i]=0;
        else if(kind==='lamp'){
          const lamp=m.props.find(p=>p.kind==='lamp'&&p.x===x&&p.y===y);
          if(lamp&&!m.occ.has(i)&&!parcelAt.has(i)){lamp.x+=1;lamp.solid=0;m.solid[i]=0;}
        }
      }
      for(const i of district.street){
        if(parcelAt.has(i)||m.solid[i]||m.t[i]===4)continue;
        if(r!==1&&m.t[i]!==6)m.t[i]=r===3||r===7?2:r===2?6:3;
        m.townPublic[i]=r;m.keep[i]=1;
        const [sx,sy]=Geography.toTownSurvey(r,i%m.w,Math.floor(i/m.w));
        if(r===1&&sx>=292&&sx<=313&&sy>=947&&sy<=972)
          ward.set(i,'Tallyport Harbour');
        if(r!==1){
          const council=r===8&&sx>=328&&sx<=332&&sy>=160&&sy<=210;
          m.regionalGround.set(i,council?'main':r===8?'walk':primary.has(i)?'main':'walk');
          if(r===8)m.surface[i]=council&&(sx===328||sx===332||sy%12<2)?3:0;
        }
        if(r===2&&(grade.get(i)||0)>0)decks.add(i);
      }
      for(const i of district.wet){
        wet.add(i);
        if(decks.has(i)||parcelAt.has(i))continue;
        const landing=r===2&&brackwaterLandings.has(i);
        if(landing||m.occ.has(i)||m.townPublic[i]&&m.doorApproaches.has(i)){
          grade.set(i,.45);decks.add(i);m.t[i]=6;
          if(landing)m.solid[i]=0;
          continue;
        }
        m.t[i]=4;m.solid[i]=1;m.keep[i]=1;
      }
      for(const b of m.blds.filter(b=>b.r===r&&b.regionalRise)){
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          if(!Buildings.contains(b.plan,x,y))continue;
          const i=at(b.x+x,b.y+y);
          grade.set(i,b.regionalRise);
          if(r===2)decks.add(i);
        }
      }
      for(const flight of district.grades){
        if(r===2&&flight.door==='building-2-655-994'&&!m.blds.some(b=>b.plan?.id===flight.door))continue;
        for(let j=1;j<flight.knots.length;j++){
          const [x,y,z]=flight.knots[j-1],[nx,ny,nz]=flight.knots[j],length=Math.abs(nx-x)+Math.abs(ny-y);
          const dx=Math.sign(nx-x),dy=Math.sign(ny-y);
          let ox=dy?1:0,oy=dx?1:0;
          if(flight.door&&dy&&dx)oy=0;
          for(let step=0;step<=length;step++)for(let side=0;side<flight.width;side++){
            const i=at(x+dx*step+ox*side,y+dy*step+oy*side);
            lanes.set(i,flight);
            if(!parcelAt.has(i)||flight.door)grade.set(i,z+(nz-z)*step/length);
          }
        }
      }
      if(r===2&&[652,653,654,655,656].every(x=>m.t[at(...Geography.fromTownSurvey(r,x,1020))]===4)){
        const [x,y]=Geography.fromTownSurvey(r,654,1020);
        m.props.push({x,y,kind:'pi_rowboat',r:2,solid:0});
      }
      if(r===3){
        const nearParcel=(x,y)=>[-2,-1,0,1,2].some(dy=>[-2,-1,0,1,2].some(dx=>parcelAt.has(at(x+dx,y+dy))));
        const paths=new Set(district.street);
        for(const [a,b] of [[567,781],[571,781],[575,781],[569,783],[573,783]]){
          const [x,y]=Geography.fromTownSurvey(r,a,b);
          const i=at(x,y);
          if(paths.has(i)||m.occ.has(i)||m.solid[i]||nearParcel(x,y))continue;
          m.keep[i]=1;m.o[i]=2;m.solid[i]=1;
        }
      }
      for(const shape of district.zones){
        structures.push({...shape,r});
        for(let y=shape.y;y<shape.y+shape.h;y++)for(let x=shape.x;x<shape.x+shape.w;x++){
          const i=at(x,y);
          if(parcelAt.has(i)||m.t[i]===4||m.occ.has(i))continue;
          if(r===1&&['yard','cover'].includes(shape.type))ward.set(i,'Tallyport Harbour');
          if(shape.type==='yard'&&m.t[i]!==6&&!m.solid[i])m.t[i]=r===3||r===7?2:3;
          if(shape.type==='green'&&r===3&&!primary.has(i)&&!m.doorApproaches.has(i)&&!m.solid[i])m.t[i]=1;
          if(shape.type==='fixture'||shape.type==='rock'||shape.type==='shed'&&shape.diagram?.[y-shape.y]?.[x-shape.x]==='1'){
            m.keep[i]=1;m.solid[i]=1;
          }
        }
      }
      for(const [aId,bId,edges] of district.joins){
        const a=m.blds.find(b=>b.plan?.id===aId),b=m.blds.find(b=>b.plan?.id===bId);
        // Rehoused neighbours no longer share a party wall.
        if(!a||!b||!edges.some(([x,y])=>parcelAt.get(at(x,y))===a&&parcelAt.get(at(x+1,y))===b))continue;
        a.partySeams=edges.map(([x,y])=>[x+1,y,a,b]);
        b.partySeams=a.partySeams;
        for(const [x,y] of edges){
          const left=at(x,y),right=left+1;
          if(parcelAt.get(left)===a&&parcelAt.get(right)===b){
            m.solid[left]=m.solid[right]=0;
            wallBetween(left,right);
          }
        }
      }
      for(const b of m.blds.filter(b=>b.r===r)){
        for(const [x,y,nx,ny] of b.regionalDesign?.screens||[]){
          if(nx!==x)for(let col=x;col<nx;col++)wallBetween(at(b.x+col,b.y+y-1),at(b.x+col,b.y+y));
          else for(let row=y;row<ny;row++)wallBetween(at(b.x+x-1,b.y+row),at(b.x+x,b.y+row));
        }
      }
    }
    for(const district of m.districts||[])if(district.name==="Aldermoot Harbour"){
      const [left,top,right,bottom]=district.box;
      for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)ward.set(at(x,y),district.name);
    }
    m.bridgePassages=new Map();
    for(const bridge of m.raisedBridges||[]){
      const {knots,width,moving,bridgeTreads,supports}=bridge;
      const lane={knots,width,treads:0,raised:true,moving,bridgeTreads,supports};
      for(const [i,z,water] of bridge.steps){
        grade.set(i,z);lanes.set(i,lane);decks.add(i);
        if(water)wet.add(i);
      }
    }
    fitPlankGrades(m,wallBetween);
    // The last high stair bay on each bank has room for a transverse
    // footway. Keep the adjoining abutment and the water channel intact.
    for(const {knots,width,bridgeTreads,supports} of m.raisedBridges||[]){
      if(!bridgeTreads||!supports)continue;
      const vertical=knots[0][0]===knots.at(-1)[0],edge=knots[0][vertical?0:1];
      for(const along of [supports.banks[0]-2,supports.banks[1]+1]){
        const cell=d=>vertical?at(edge+d,along):at(along,edge+d);
        const ends=[cell(-1),cell(width)],span=Array.from({length:width},(_,d)=>cell(d));
        if(ends.some(i=>m.t[i]===4||m.solid[i]||grade.get(i)||lanes.has(i))||
          span.some(i=>lanes.get(i)?.knots!==knots||grade.get(i)<2.75||wet.has(i)))continue;
        const opening={along,vertical,ends};
        for(const i of span)m.bridgePassages.set(i,opening);
        for(const i of ends)m.keep[i]=1;
      }
    }
    for(const i of grade.keys())gradeCells.add(i);
    m.regionalWaterUnder=new Set([...wet].filter(i=>decks.has(i)));
    for(const i of m.bridgeWater?.keys()||[])m.regionalWaterUnder.add(i);
  }

  function fitPlankGrades(m,wallBetween){
    for(const crossing of m.surveyRoadCrossings||[]){
      if(!crossing.plank)continue;
      const {west,east,north}=crossing.plank;
      const bank=x=>regionalCellGrade(m,x,north);
      const a=bank(west-1),b=bank(east+1),z=Math.max(a,b)+.32;
      // Elevation samples use tile centres. The outer edge of each dry sill
      // meets the road at grade, and the inner edge meets the level deck.
      const lane=crossing.lane={plank:true,knots:[
        [west-.5,north,a],[west+.5,north,z],[east-.5,north,z],[east+.5,north,b]
      ]};
      for(let x=west-1;x<=east+1;x++){
        const end=x<west||x>east;
        for(const row of [north,north+1]){
          const i=row*m.w+x;
          m.regionalLanes.set(i,lane);
          m.regionalGrade.set(i,regionalLaneGrade(lane,x,row));
          if(end)continue;
          m.regionalDecks.add(i);
          if(m.bridgeWater.has(i))m.regionalWet.add(i);
          wallBetween(i,i+(row===north?-m.w:m.w));
        }
      }
    }
  }

  function regionalCellGrade(m,x,y){
    return m?.regionalGrade?.get(Math.round(x)+Math.round(y)*m.w)||0;
  }

  function regionalElevation(m,x,y){
    const lanes=m?.regionalLanes;
    const flight=lanes?.get(Math.round(x)+Math.round(y)*m.w);
    if(!flight){
      const z=regionalCellGrade(m,x,y);
      if(!z&&m?.waterBed)return WaterDepth.gradeAt(m,x,y);
      if(z!==.225)return z;
      const ix=Math.round(x),iy=Math.round(y),dx=x-ix,dy=y-iy;
      const horizontal=regionalCellGrade(m,ix+Math.sign(dx),iy);
      const vertical=regionalCellGrade(m,ix,iy+Math.sign(dy));
      return z+(Math.abs(dx)*(horizontal-z)+Math.abs(dy)*(vertical-z));
    }
    return regionalLaneGrade(flight,x,y);
  }

  function regionalLaneGrade(flight,x,y){
    if(flight.bridgeTreads){
      const axis=flight.knots[0][0]===flight.knots.at(-1)[0]?1:0;
      const u=axis?y:x;
      const [start,near,far,end]=flight.knots;
      const rise=Math.min((u-start[axis])/(near[axis]-start[axis]),(end[axis]-u)/(end[axis]-far[axis]));
      const step=Math.max(0,Math.min(flight.bridgeTreads,Math.floor(rise*flight.bridgeTreads+1e-8)));
      return step*near[2]/flight.bridgeTreads;
    }
    let best=Infinity,elevation=0;
    for(let i=1;i<flight.knots.length;i++){
      const [ax,ay,az]=flight.knots[i-1],[bx,by,bz]=flight.knots[i],dx=bx-ax,dy=by-ay;
      const run=dx*dx+dy*dy;
      if(!run)continue;
      const along=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/run));
      const distance=Math.hypot(x-ax-dx*along,y-ay-dy*along);
      if(distance<best){best=distance;elevation=az+(bz-az)*along;}
    }
    return elevation;
  }

  function regionalContact(player,e,m){
    const room=m.venueRoofs?.get(e.x+e.y*m.w);
    if(!room||!room.enter||!e.venueId||room.plan.id!==e.venueId)return true;
    if(buildingContains(room,player.x,player.y))return true;
    return room.plan.doors.some(d=>room.x+d.x===player.x&&room.y+d.y===player.y&&
      (room.doorMotion?.[room.plan.doors.indexOf(d)]?.amount||0)>.65);
  }

  function regionalPartitionClear(m,x,y,nx,ny){
    const barriers=m.regionalBarriers;
    if(!barriers?.size)return true;
    const a=Math.round(x)+Math.round(y)*m.w,b=Math.round(nx)+Math.round(ny)*m.w;
    // Every rail marks both endpoints, including the tournament gate edges.
    if(a===b||m.regionalGradeCells&&!m.regionalGradeCells.has(a))return true;
    return !barriers.has(Math.min(a,b)+':'+Math.max(a,b));
  }

  // The first painted riser starts halfway across its tile. A tile-only
  // height test lets a diagonal stride slip off before reaching step two.
  function bridgeFootClear(m,x,y,nx,ny,radius){
    const lane=m.regionalLanes?.get(Math.round(x)+Math.round(y)*m.w);
    if(!lane?.bridgeTreads)return true;
    const first=lane.knots[0],last=lane.knots.at(-1),vertical=first[0]===last[0];
    const along=vertical?ny:nx,low=vertical?first[1]:first[0],high=vertical?last[1]:last[0];
    if(along<=low||along>=high)return true;
    const side=vertical?x:y,next=vertical?nx:ny,edge=(vertical?first[0]:first[1])-.5;
    return next>=Math.min(side,edge+radius)&&next<=Math.max(side,edge+lane.width-radius);
  }

  function regionalGradeClear(m,x,y,nx,ny,waterLevel=false,walker=null){
    if(!regionalPartitionClear(m,x,y,nx,ny))return false;
    if(!m?.regionalGrade)return true;
    const i=Math.round(x)+Math.round(y)*m.w,j=Math.round(nx)+Math.round(ny)*m.w;
    if(walker&&!waterLevel&&m.bridgePassages){
      const below=walker.underBridge&&walker.underBridge===m.bridgePassages.get(i);
      const passage=below?walker.underBridge:m.bridgePassages.get(j);
      if(passage&&(below||passage.ends.includes(i))){
        const {along,vertical,ends}=passage;
        // A body below the stairs can only walk between the two mouths.
        return Math.abs((vertical?ny:nx)-along)<=.5-Movement.radius&&
          (m.bridgePassages.get(j)===passage||ends.includes(j));
      }
    }
    if(i===j)return true;
    if(Math.round(x)!==Math.round(nx)&&Math.round(y)!==Math.round(ny))
      return regionalGradeClear(m,x,y,nx,y,waterLevel)&&regionalGradeClear(m,nx,y,nx,ny,waterLevel)&&
        regionalGradeClear(m,x,y,x,ny,waterLevel)&&regionalGradeClear(m,x,ny,nx,ny,waterLevel);
    if(waterLevel&&(m.steppedBridgeWater?.has(i)||m.steppedBridgeWater?.has(j))){
      const wet=k=>m.t[k]===4&&!m.regionalWaterUnder?.has(k)||WaterLocomotion.channel(m,k);
      return wet(i)&&wet(j);
    }
    const lanes=m.regionalLanes,from=lanes.get(i),to=lanes.get(j);
    if(from&&from===to)return true;
    // Unrailed walks keep the old side access to the bank and water.
    // Partitions and grade restrictions on adjacent structures still apply.
    if(from?.trestle&&!to&&!m.regionalGradeCells.has(j)||
       to?.trestle&&!from&&!m.regionalGradeCells.has(i))return true;
    const difference=Math.abs(regionalCellGrade(m,x,y)-regionalCellGrade(m,nx,ny));
    if(difference<.002)return true;
    if(difference<=.226&&!from&&!to&&!m.regionalWet.has(i)&&!m.regionalWet.has(j))return true;
    return false;
  }

  function regionalRetainingFace(g,pr,art,a,b,lo,hi,color,shade,water,kell){
    const paint=()=>{
      if(kell){
        regionalContinuousWall(g,pr,art,a,b,lo,hi,color,shade+.07,3.2,1.34);
        const foot=Math.max(lo,hi-.11);
        regionalContinuousWall(g,pr,art,a,b,foot,hi,color,.22,3.2,1.34);
        harbourLine(g,[pr(...a,hi-.022),pr(...b,hi-.022)],'#c3b7a485',.77);
      }else if(water)regionalContinuousWall(g,pr,art,a,b,lo,hi,color,shade,1.7,1.8);
      else regionalWall(g,pr,art,a,b,lo,hi,color,shade);
    };
    if(!water){paint();return;}
    const p=pr(...a,hi),q=pr(...b,hi),r=pr(...b,lo),s=pr(...a,lo);
    const {unproject}=tallyView;
    const land=TerrainEdges.dryOverlaps(map,a,b,unproject(...s,hi),unproject(...r,hi));
    g.save();g.beginPath();regionalPath(g,[p,q,r,s]);g.clip();
    if(land.length){
      g.beginPath();regionalPath(g,[p,q,r,s]);
      for(const [x,y] of land){
        const z=regionalCellGrade(map,x,y);
        regionalPath(g,[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(uv=>pr(...uv,z)));
      }
      g.clip('evenodd');
    }
    paint();
    g.restore();
  }

  // Fit after seeded scenery so a change to a walk never rerolls the forest.
  function fitRoadBoardwalks(m){
    const index=(x,y)=>y*m.w+x,wet=m.roadScratch.flooded,overlaps=savedPlotGuard();
    // A walker on an existing dry approach does not change its surface.
    // Occupied deck, water and new road cells still block the entire fit.
    const available=(i,approach=false)=>(!m.occ.has(i)||
      approach&&m.t[i]===2&&m.keep[i]&&m.occ.get(i)?.kind==='folk')&&
      !m.townPublic[i]&&!m.regionalDecks.has(i)&&
      !m.bridgeWater.has(i)&&!m.regionalLanes.has(i)&&!m.regionalGradeCells.has(i)&&
      !m.campDeck.has(i)&&!m.marketDrawbridge?.cells.has(i)&&
      !overlaps(i%m.w,Math.floor(i/m.w));
    const lava=i=>m.pal[m.b[i]].liquid==='lava';
    const clear=(i,approach=false)=>!lava(i)&&available(i,approach);
    for(const i of wet)if(m.t[i]!==6||m.solid[i]||!available(i))wet.delete(i);
    m.retiredRoadbeds=new Set();
    // Previous flooded bounds, surveyed plank count and replacement centreline.
    // A changed shoreline or an occupied plot keeps its entire original road.
    const surveys=[
      // Empty replacement walks retire obsolete flooded cuts. The new
      // through routes already use other banks. Only retire complete
      // original footprints, before deck fitting and water classification.
      // Cinderwick. The two spurs and southern detour serve no stop.
      // Keep the diagonal, the ferry stand and both camp branches.
      [[491,1254,491,1254],1,[],true],
      [[378,1306,379,1306],2,[],true],
      [[366,1504,367,1592],68,[],true],
      [[387,1610,501,1610],24,[],true],
      // Highwatch ridge and riverbank
      [[1578,497,1579,530],10,[]],
      [[1374,517,1395,543],14,[]],
      [[1438,498,1441,498],3,[]],
      [[1602,570,1603,570],2,[]],
      // Aldermoot east and south
      [[1110,624,1153,636],26,[]],
      [[1024,798,1039,824],28,[]],
      [[1080,863,1081,884],29,[]],
      [[1145,912,1221,922],20,[]],
      // Highwatch to Kell
      [[1565,695,1595,780],22,[]],
      [[1606,887,1609,990],28,[]],
      // Kell and the western foothills
      [[1260,953,1332,1010],11,[]],
      [[1506,1139,1507,1141],6,[]],
      [[1524,1241,1530,1254],4,[]],
      [[1458,1282,1459,1357],48,[]],
      [[1512,1393,1513,1442],16,[]],
      [[1499,1476,1501,1476],3,[]],
      [[1350,1452,1431,1458],11,[]],
      // Central Lake and the approaches to Four Fords
      [[950,1157,951,1160],4,[]],
      [[912,1187,913,1189],4,[]],
      [[948,1453,949,1459],13,[]],
      [[1075,1750,1085,1750],11,[]],
      [[1122,1776,1140,1788],33,[]],
      [[1176,1836,1196,1836],21,[]],
      // Haverly slopes and Tallyport
      [[1326,1884,1327,1884],2,[]],
      [[1248,1938,1249,1948],21,[]],
      [[1027,2084,1027,2084],1,[]],
      // Brackwater ferry detours
      [[1451,2381,1598,2382],99,[]],
      [[1652,2333,1653,2503],75,[]],
      [[1652,2603,1653,2619],20,[]],
      // Highwatch. Take the approach around the bend on snow.
      [[1601,540,1601,540],1,[[1600,540],[1600,538],[1603,538],[1603,539],[1602,539]]],
      // Four Fords. Bring the eastern road up to the north bank.
      [[956,1674,957,1674],2,[[958,1674],[958,1666],[954,1666]]],
      // Two unnecessary wet shoulders beside continuous dry lanes.
      [[1220,587,1220,607],21,[[1220,586],[1221,586],[1221,608],[1220,608]]],
      [[1088,1723,1088,1735],13,[[1088,1722],[1089,1722],[1089,1736],[1088,1736]]],
      // Tallyport bay
      [[1098,2028,1140,2028],43,[[1097,2028],[1097,2029],[1100,2029],[1100,2030],[1108,2030],[1108,2031],[1116,2031],[1116,2032],[1139,2032],[1139,2031],[1140,2031],[1140,2030],[1141,2030],[1141,2028]]],
      // Four Fords north bank
      [[1237,1640,1279,1650],63,[[1236,1650],[1236,1643],[1237,1643],[1237,1640],[1243,1640],[1243,1639],[1278,1639]]],
      // Aldermoot south bank
      [[1096,894,1114,894],19,[[1095,894],[1095,895],[1097,895],[1097,896],[1099,896],[1099,897],[1112,897],[1112,896],[1114,896],[1114,895],[1115,895],[1115,894]]],
      // Kell narrows
      [[1613,1236,1659,1236],47,[[1612,1236],[1612,1234],[1614,1234],[1614,1233],[1617,1233],[1617,1232],[1621,1232],[1621,1231],[1626,1231],[1626,1230],[1630,1230],[1630,1229],[1657,1229],[1657,1231],[1659,1231],[1659,1233],[1659,1235],[1660,1235],[1660,1236]]],
      // Kell east bank
      [[1362,1021,1374,1026],23,[[1363,1020],[1368,1020],[1368,1021],[1371,1021],[1371,1022],[1374,1022],[1374,1024],[1375,1024],[1375,1026]]],
      // Haverly slope
      [[1350,1827,1356,1836],25,[[1351,1826],[1354,1826],[1354,1827],[1355,1827],[1355,1829],[1356,1829],[1356,1830],[1357,1830],[1357,1836]]],
      // Four Fords fishing spur
      [[926,1674,953,1674],28,[[923,1674],[923,1670],[924,1670],[924,1669],[925,1669],[925,1668],[926,1668],[926,1667],[929,1667],[929,1666],[954,1666]]],
      // Four Fords lower bend
      [[1020,1788,1039,1804],50,[[1020,1805],[1020,1803],[1031,1803],[1031,1800],[1032,1800],[1032,1798],[1033,1798],[1033,1796],[1035,1796],[1035,1794],[1036,1794],[1036,1792],[1038,1792],[1038,1791],[1039,1791],[1039,1789],[1040,1789],[1040,1788]]],
    ];
    for(const [[u,v,right,bottom],count,points,volcanic=false] of surveys){
      const old=new Set(),route=new Set();
      for(let y=v;y<=bottom;y++)for(let x=u;x<=right;x++){
        const i=index(x,y);
        if(wet.has(i)&&lava(i)===volcanic)old.add(i);
      }
      if(points.length)PilgrimageTownPlan.walk(points,(x,y)=>route.add(index(x,y)));
      else if([...old].some(i=>m.roadScratch.cuts.get(i)!==4||m.freshwater.has(i)||
        m.campSpawnCells.has(i)||m.fixedCampCells.has(i)))continue;
      if(old.size!==count||[...route].some(i=>!clear(i,true)||m.t[i]!==4&&m.solid[i]))continue;
      for(const i of old){
        if(!points.length)m.retiredRoadbeds.add(i);
        wet.delete(i);
        m.t[i]=4;m.solid[i]=1;
      }
      for(const i of route){
        // Include both bank approaches in the final connection survey.
        // A null substrate is a permanent walk, never reclaimed ground.
        m.roadScratch.cuts.set(i,null);
        if(m.t[i]===4){wet.add(i);m.t[i]=6;m.solid[i]=0;}
        else if(m.t[i]!==6)m.t[i]=2;
        m.keep[i]=1;
      }
    }
    // Surviving volcanic causeways never receive timber trestles.
    for(const i of wet)if(lava(i))wet.delete(i);
    // At the Brackwater bend the wet banks are offset by four cells.
    // Carry the reviewed two-wide deck to the far edge of the inlet.
    for(let y=2308;y<=2311;y++)for(let x=1652;x<=1653;x++){
      const i=index(x,y);
      if(m.t[i]===6&&clear(i)&&!m.solid[i])wet.add(i);
    }
    m.trestles=new Map();
    m.trestleEnds=new Map();
    const landing=i=>!m.solid[i]&&m.t[i]!==4&&clear(i);
    for(const walk of WaterDepth.roadSpans(wet,m.w,landing)){
      const {alongX,start,end,across,width}=walk;
      const xy=(s,t)=>alongX?[s,across+t]:[across+t,s];
      const lane={trestle:true,knots:[start-.5,start+2,end-2,end+.5].map((s,j)=>[...xy(s,0),j===0||j===3?0:.91])};
      for(let t=0;t<width;t++)for(let s=start-1;s<=end+1;s++){
        const [x,y]=xy(s,t),i=index(x,y);
        m.regionalLanes.set(i,lane);
        if(s<start||s>end){
          if(!wet.has(i))continue;
          // A staggered bank sometimes ends one plank beyond the ramp.
          // Finish it flat on its own lane without a tall timber wall.
          m.trestleEnds.set(i,{alongX,across:across+t,width:1,start:s});
        }else m.trestles.set(i,walk);
        m.regionalDecks.add(i);m.regionalGradeCells.add(i);
        m.regionalWet.add(i);m.regionalWaterUnder.add(i);
        m.regionalGrade.set(i,regionalLaneGrade(lane,x,y));
      }
    }
  }

  function regionalDesignLayers(list,x0,y0,x1,y1) {
    if(!map.regionalGrade)return;
    const pr=tallyView.project, grade=map.regionalGrade, lanes=map.regionalLanes;
    for(const crossing of map.surveyRoadCrossings||[]){
      if(!crossing.plank)continue;
      const {west,east,north}=crossing.plank;
      if(west<=x1&&east>=x0&&north<=y1&&north+1>=y0)plankBridgeLayers(list,pr,crossing);
    }
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=x+y*map.w, z=grade.get(i)||0, deck=map.regionalDecks.has(i);
      if(map.marketDrawbridge?.cells.has(i))continue;
      if(!z&&!deck&&!lanes.has(i))continue;
      if(map.t[i]===4)continue;
      const span=deck&&(map.trestles?.get(i)||map.trestleEnds?.get(i));
      if(span){
        if((span.alongX?y:x)===span.across)
          trestleLayers(list,pr,span,span.alongX?x:y);
        continue;
      }
      const next=lanes.get(i),raised=next?.raised;
      // Keep the natural surface of the level landing.
      if(next?.trestle&&!z)continue;
      if(next?.plank)continue;
      if(next?.bridgeTreads){
        regionalSteppedBridgeLayer(list,pr,next,x,y);
        continue;
      }
      const south=regionalCellGrade(map,x,y+1),east=regionalCellGrade(map,x+1,y);
      const eastEdge=east<z-.08&&(!next||next!==lanes.get(i+1));
      const southEdge=south<z-.08&&(!next||next!==lanes.get(i+map.w));
      if(deck&&!next&&!eastEdge&&!southEdge&&map.venueRoofs?.has(i))continue;
      const plank=deck&&!next?.moving;
      const material=plank?'#7e5939':map.reg[i]===8?'#c1ac8a':'#8a8377';
      const kell=map.reg[i]===6&&!deck;
      const key=x+y-.045;
      const h=(a,b)=>raised?regionalLaneGrade(next,a-.5,b-.5):regionalElevation(map,a-.5,b-.5);
      const paint=g=>{
        const design=next?.treads>0 ? next : null;
        const a=pr(x,y,z),b=pr(x+1,y,z),c=pr(x+1,y+1,z),d=pr(x,y+1,z);
        const wood=plank?architecturePiece(2,'post_inner'):architecturePiece(map.reg[i]||1,'foundation');
        // Use the exposed rubble courses and omit the kit's pilasters and coping.
        const retaining=kell&&wood?cut('architecture/region-6.webp',619,563,250,174):wood;
        const surfaceKey=plank?'floor2':'floor'+map.reg[i];
        const cobble=next?.moving&&img('g/cobble.webp');
        const surfaceArt=cobble?continuousMaterial(cobble.ok?cobble.im:null):
          map.reg[i]===8?regionalRoofField('paving'):continuousMaterial(worldPiece(surfaceKey));
        if(eastEdge&&!raised){
          const water=WaterDepth.surfaceWater(map,i+1);
          regionalRetainingFace(g,pr,retaining,[x+1,y],[x+1,y+1],water&&deck?z-.17:water?-.3:east,z,material,.31,water,kell);
          if(deck&&water)regionalDeckBent(g,pr,wood,[x+.88,y],[0,1],z,material);
        }
        if(southEdge&&!raised){
          const water=WaterDepth.surfaceWater(map,i+map.w);
          regionalRetainingFace(g,pr,retaining,[x,y+1],[x+1,y+1],water&&deck?z-.17:water?-.3:south,z,material,.22,water,kell);
          if(deck&&water)regionalDeckBent(g,pr,wood,[x,y+.88],[1,0],z,material);
        }
        if(design){
          const [sx,sy,lo]=design.knots[0],[ex,ey,hi]=design.knots.at(-1);
          const alongX=sx!==ex,stepCount=design.treads,run=Math.abs(ex-sx)+Math.abs(ey-sy),span=run/stepCount;
          const start=(alongX?sx:sy)+.5,end=(alongX?ex:ey)+.5,direction=Math.sign(end-start);
          const along=alongX?x:y, across=alongX?y:x;
          const surface=(u,v,h)=>alongX?pr(u,v,h):pr(v,u,h);
          const treadMaterial=deck?'#a78963':material;
          const treadArt=deck?continuousMaterial(worldPiece('floor1')):surfaceArt;
          const tread=(p,q,h,shade,tone=treadMaterial)=>{
            const repeats=kell?[(q-p)*.55,.60]:[.5,.5];
            const phase=kell?[p*.55,across*.60]:null;
            regionalFace(g,treadArt,surface(p,across,h),surface(q,across,h),surface(p,across+1,h),
              tone,shade,repeats,phase);
          };
          const lowEnd=Math.min(start,end),highEnd=Math.max(start,end);
          if(deck&&((along===Math.floor(lowEnd)&&lo<hi)||(along===Math.floor(highEnd)&&hi<lo))){
            for(const offset of [.13,.83]){
              const [ax,ay]=alongX?[along+.74,across+offset]:[across+offset,along+.74];
              regionalBox(g,pr,wood,ax,ay,.11,.11,-.29,z-.03,'#7b6549');
            }
          }
          for(const [p,q,h] of [[along,Math.min(along+1,lowEnd),direction>0?lo:hi],
            [Math.max(along,highEnd),along+1,direction>0?hi:lo]]){
            if(q>p)tread(p,q,h,kell?.08:.12,material);
          }
          for(let order=0;order<stepCount;order++){
            const j=direction>0?order:stepCount-1-order;
            const from=start+direction*j*span,to=start+direction*(j+1)*span;
            const p=Math.max(along,Math.min(from,to)),q=Math.min(along+1,Math.max(from,to));
            if(q<=p)continue;
            const low=lo+(hi-lo)*j/stepCount,h=lo+(hi-lo)*(j+1)/stepCount;
            if(to>=along&&to<along+1){
              const stepA=alongX?[to,across]:[across,to],stepB=alongX?[to,across+1]:[across+1,to];
              if(kell)regionalContinuousWall(g,pr,retaining,stepA,stepB,low,h,material,.39,3.2,1.34);
              else regionalFace(g,wood,surface(to,across,h),surface(to,across+1,h),surface(to,across,low),material,deck?.53:.40);
              harbourLine(g,[surface(to,across,h),surface(to,across+1,h)],kell?'#c6bdab96':'#ccb894b8',.65);
              harbourLine(g,[surface(to,across,low),surface(to,across+1,low)],kell?'#342e298a':'#453c30c4',.9);
            }
            tread(p,q,low,kell?.025+hash(j+sx,sy,246)*.075:deck?-.10:.02);
            if(deck)harbourFill(g,[surface(p,across,low+.003),surface(q,across,low+.003),
              surface(q,across+1,low+.003),surface(p,across+1,low+.003)],'#bc9b6e48');
          }
        }else if(next){
          regionalFace(g,surfaceArt,pr(x,y,h(x,y)),pr(x+1,y,h(x+1,y)),pr(x,y+1,h(x,y+1)),material,.05,[.5,.5],[x*.5,y*.5]);
          if(raised){
            for(const [inside,a,b] of [[lanes.get(i+1)===next,[x+1,y],[x+1,y+1]],
              [lanes.get(i+map.w)===next,[x,y+1],[x+1,y+1]]]){
              if(inside)continue;
              const topA=h(...a),topB=h(...b);
              regionalFace(g,wood,pr(...a,topA),pr(...b,topB),
                pr(...a,next.moving?0:topA-.25),material,.32,[1,.3]);
              if(!next.moving) {
                harbourLine(g,[pr(...a,topA+.43),pr(...b,topB+.43)],'#5e412b',2);
                harbourLine(g,[pr(...a,topA+.43),pr(...a,topA)],'#5e412b',2);
              }
            }
          }
        }else regionalFace(g,surfaceArt,a,b,d,material,deck?.10:.11,[.5,.5],[x*.5,y*.5]);
      };
      const shadedWater=deck&&map.regionalWet.has(i);
      const upper=next?Math.max(z,south,east)+.36:z;
      const lower=eastEdge||southEdge||next||shadedWater?Math.min(-.32,z,south,east):z;
      const bounds=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].flatMap(p=>{
        const bridgeHeight=raised?h(...p):0;
        return [pr(...p,raised?bridgeHeight+.55:upper),pr(...p,raised?bridgeHeight-.25:lower)];
      });
      const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
      const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
      if(box[2]<-4||box[0]>vw+4||box[3]<-4||box[1]>vh+4)continue;
      const reusable=!next&&!eastEdge&&!southEdge&&!shadedWater;
      const skin=reusable?'deck:'+map.reg[i]+':'+deck+':'+(x%2)+':'+(y%2):'grade:'+i;
      list.push([key,null,regionalSurfacePaint(map,skin,box,paint)]);
    }
    if(x0<=620&&x1>=618&&y0<=432&&y1>=424){
      const stone=architecturePiece(6,'foundation');
      for(let y=425;y<=431;y++){
        const z=regionalCellGrade(map,619,y);
        list.push([619.96+y,null,g=>{
          regionalBox(g,pr,stone,619.89,y,.12,.18,0,z+.71,'#716b60');
          if(y<431)harbourLine(g,[pr(619.94,y+.04,z+.67),pr(619.94,y+1.05,regionalCellGrade(map,619,y+1)+.67)],'#4e4b40',1.9);
        }]);
      }
    }
    for(const z of map.regionalStructures){
      if(z.x>x1+2||z.y>y1+2||z.x+z.w<x0-2||z.y+z.h<y0-2)continue;
      regionalStreetStructure(list,pr,z);
    }
    const bridge=map.marketDrawbridge;
    if(bridge&&bridge.east>=x0-4&&bridge.west<=x1+4&&bridge.south>=y0-4&&bridge.north<=y1+4)
      marketDrawbridgeLayers(list,pr,bridge);
  }

  // One section spans both lanes so the boards have no seam down the middle.
  // The same slopes carry the player's feet and the ends of the two stringers.
  function trestleLayers(list,pr,{alongX,start,across,width},u){
    const xy=(s,t)=>alongX?[s,across+t]:[across+t,s];
    const h=s=>regionalElevation(map,...xy(s-.5,0));
    const at=(s,t,z)=>pr(...xy(s,t),z);
    const p=(s,t,d=0)=>at(s,t,h(s)+d);
    const key=u+across-.05;
    const grain=continuousMaterial(worldPiece('floor2'));
    const timber=architecturePiece(2,'post_inner');
    const a=u+.5, rise=h(a);
    const bent=rise>.32&&(u-start)%2===1;
    const paint=g=>{
      g.save();
      // Cast a soft-edged strip on the actual channel below the walk.
      for(const [margin,shade] of [[.14,'#14232a22'],[.065,'#0d1e242a'],[0,'#15171d4a']]){
        const v=width+margin;
        harbourFill(g,[at(u,-margin,0),at(u+1,-margin,0),at(u+1,v,0),at(u,v,0)],shade);
      }
      if(bent){
        for(const v of [0,width]){
          const cap=rise+.11+.065*hash(u,across+v,32);
          const [cx,cy]=at(a,v,-.015);
          g.beginPath();g.ellipse(cx,cy,T*.205,T*.084,0,0,Math.PI*2);
          g.fillStyle='#14242a8c';g.fill();
          g.beginPath();g.ellipse(cx,cy,T*.164,T*.064,0,.1,Math.PI*.86);
          g.strokeStyle='#d6e1cb98';g.lineWidth=.44;g.stroke();
          // Iron-bound oak piles with a wet foot and a short diagonal knee.
          for(const side of [-1,1]){
            const line=[at(a,v,.06),p(a+side*.37,v,-.15)];
            harbourLine(g,line,'#3b291f',1.8);
            harbourLine(g,line,'#946740',.85);
          }
          const [wx,wy]=xy(a,v);
          regionalBox(g,pr,timber,wx-.067,wy-.067,.134,.134,-.04,cap,'#6e5034',grain);
          regionalBox(g,pr,null,wx-.068,wy-.068,.136,.136,-.04,.083,'#394139');
        }
        const [wx,wy]=xy(a-.065,-.115);
        regionalBox(g,pr,timber,wx,wy,alongX?.13:width+.23,alongX?width+.23:.13,
          rise-.255,rise-.14,'#6f4931',grain);
      }
      for(const v of [.04,width-.04]){
        regionalFace(g,grain,p(u,v,-.045),p(u+1,v,-.045),p(u,v,-.17),
          '#553a26',.36,[.6,.08],[u*.6,.24]);
        harbourLine(g,[p(u,v,-.17),p(u+1,v,-.17)],'#302317',.52);
      }
      // Each board crosses the walk. Stagger the cut ends and wear marks
      // deterministically so they stay put when a section is evicted.
      for(let j=0;j<6;j++){
        const s=u+j/6,t=u+(j+1)/6,k=u*6+j;
        const tone=hash(k,across,51),edge=width+.012+.023*hash(k,across,91);
        regionalFace(g,grain,p(s,-.02),p(s,edge),p(t,-.02),'#a67c4f',
          -.23+tone*.20,[width*.5,.084],[tone,j*.084]);
        const side=[p(s,edge),p(t,edge),p(t,edge,-.066),p(s,edge,-.066)];
        harbourFill(g,side,tone>.42?'#805437':'#6c472c');
        harbourLine(g,[p(s,-.02),p(s,edge),side[3]],'#301e159c',.47);
        harbourLine(g,[p(s+.018,.02),p(s+.018,edge-.016)],'#fae0b552',.37);
        harbourLine(g,[side[0],side[1]],'#e6bd85a8',.43);
        for(const v of [.103,width-.103]){
          const [x,y]=p((s+t)/2,v);
          g.fillStyle='#2d2119ce';g.fillRect(x-.34,y-.34,.68,.68);
        }
      }
      if(bent){
        for(const v of [0,width]){
          const [wx,wy]=xy(a,v);
          const cap=rise+.11+.065*hash(u,across+v,32);
          regionalBox(g,pr,timber,wx-.067,wy-.067,.134,.134,rise-.055,cap,'#78593a',grain);
          regionalBox(g,pr,null,wx-.071,wy-.071,.142,.142,cap-.085,cap-.047,'#413936');
          regionalCap(g,pr,grain,wx-.067,wy-.067,.134,.134,cap,'#b49363',-.19);
        }
      }
      g.restore();
    };
    const corners=[at(u,0,1),at(u,width,0),at(u+1,width,-.4),at(u+1,0,0)];
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
    const box=[Math.min(...xs)-T*.25,Math.min(...ys)-2,Math.max(...xs)+T*.25,Math.max(...ys)+2];
    if(box[2]<0||box[0]>vw||box[3]<0||box[1]>vh)return;
    list.push([key,null,regionalSurfacePaint(map,'trestle:'+u+':'+across+':'+alongX,box,paint)]);
  }

  function plankBridgeLayers(list,pr,{plank:{west,east,north},lane}){
    const south=north+2,end=east+1;
    const grain=continuousMaterial(worldPiece('floor2'));
    const timber=architecturePiece(2,'post_inner'),sill=regionalRoofField('paving');
    const h=x=>regionalLaneGrade(lane,x-.5,north);
    const p=(x,y,dz=0)=>pr(x,y,h(x)+dz);
    list.push([west+north-.05,null,g=>{
      // Shadow the two beams over the channel. Short stone seats bear on
      // the dry ends only, leaving flowing water under the whole span.
      harbourFill(g,[[west+1,north],[east,north],[east,south+.20],[west+1,south+.20]]
        .map(([x,y])=>pr(x,y,0)),'#24190e4d');
      for(const x of [west+.62,east+.03])
        regionalBox(g,pr,sill,x,north-.045,.35,2.09,h(x)-.37,h(x)-.15,'#88755f');
      for(const y of [north+.09,south-.09]){
        regionalFace(g,timber,p(west+1,y,-.05),p(east,y,-.05),p(west+1,y,-.24),
          '#644127',.42,[east-west-1,.38]);
      }
      const count=(end-west)*5;
      // One board spans both lanes, with short sloped runs on the dry ends.
      for(let j=0;j<count;j++){
        const a=west+j/5,b=west+(j+1)/5;
        const ramp=a<west+1||a>=east;
        regionalFace(g,grain,p(a,north),p(a,south),p(b,north),
          '#a77b4c',.04+(j%3)*.045+(ramp?.09:0),[1,.12],[0,j*.12]);
        harbourFill(g,[p(a,south),p(b,south),p(b,south,-.075),p(a,south,-.075)],'#725034');
        harbourLine(g,[p(a,north),p(a,south)],'#422c1daa',.52);
        for(const y of [north+.16,south-.16]){
          const [x0,y0]=p(a+.10,y);
          g.fillStyle='#412f22aa';g.fillRect(x0-.37,y0-.37,.74,.74);
        }
      }
    }]);
    // Sort the low rails by segment, so a walker can pass in front of
    // the far rail and behind the near rail at any point on the deck.
    for(const y of [north,south]){
      for(let x=west;x<=east;x++){
        list.push([x+.5+y,null,g=>{
          for(const z of [.26,.55]){
            harbourLine(g,[p(x,y,z),p(x+1,y,z)],'#58351f',1.75);
            harbourLine(g,[p(x,y,z+.045),p(x+1,y,z+.045)],'#d7ac70',.65);
          }
          for(const u of x===east?[x,end]:[x])
            regionalBox(g,pr,timber,u-.055,y-.055,.11,.11,h(u)-.055,h(u)+.63,'#7a4a28',grain);
        }]);
      }
    }
  }

  function marketDrawbridgeLayers(list,pr,{west,east,north,south,height,angle}) {
    const deck=continuousMaterial(worldPiece('floor2'));
    const stone=architecturePiece(1,'foundation');
    const flat=angle===0;
    const rise=Math.sin(angle),reach=Math.cos(angle),length=(east-west)/2;
    for(const [hinge,direction] of [[west,1],[east,-1]]) {
      // The rear bearing sits behind the closed deck. The near bearing
      // retains the foreground edge of the approach.
      for(const y of [north,south-.21]) {
        const x=hinge+(direction>0?-.31:0);
        list.push([flat&&y===north?x+y-.08:hinge+south-.08,null,g=>{
          regionalBox(g,pr,stone,x,y,.31,.21,-.12,height+.45,'#756d60');
          harbourLine(g,[pr(hinge,y+.105,height-.04),pr(hinge-direction*.29,y+.105,height-.04)],'#2b2927',2.1);
        }]);
      }
      const point=(u,y,z=0)=>pr(hinge+direction*(u*reach+z*rise),y,height+u*rise-z*reach);
      const count=Math.ceil(length/.50);
      for(let i=0;i<count;i++) {
        const a=i*length/count,b=(i+1)*length/count;
        const firstX=hinge+direction*a*reach,lastX=hinge+direction*b*reach;
        const centreX=hinge+direction*reach*(a+b)/2;
        for(let y=north;y<south;y++) {
          const y2=Math.min(south,y+1);
          const side=y===north?y:y2===south?y2:null;
          // A closed plank is ground. Its back corner sorts it behind
          // every foot on the plank, including feet arriving mid-strip.
          const depth=flat?Math.min(firstX,lastX)+y-.045:centreX+y+.44;
          list.push([depth,null,g=>{
            regionalFace(g,deck,point(a,y),point(b,y),point(a,y2),'#897052',
              i%3===0?.12:.04,[.4,.5],[a*.5,y*.5]);
            harbourLine(g,[point(a,y),point(a,y2)],'#493927a0',.74);
            if(i===count-1) {
              harbourFill(g,[point(b,y),point(b,y2),point(b,y2,.16),point(b,y,.16)],'#5c4632');
            }
            if(side!==null)
              harbourFill(g,[point(a,side),point(b,side),point(b,side,.16),point(a,side,.16)],'#5d442f');
          }]);
          if(side!==null)list.push([flat?centreX+side:depth,null,g=>{
            harbourLine(g,[point(a,side,-.42),point(b,side,-.42)],'#654932',1.65);
            if(i%2===0)harbourLine(g,[point(a,side),point(a,side,-.43)],'#604430',1.5);
          }]);
        }
      }
    }
  }

  function regionalSteppedBridgeLayer(list,pr,lane,x,y) {
    const {knots,width,bridgeTreads,supports}=lane;
    const axis=knots[0][0]===knots.at(-1)[0]?1:0;
    const along=axis?y:x,side=axis?x:y,edge=knots[0][1-axis],height=knots[1][2];
    const [low,landingStart,landingEnd,high]=knots.map(point=>point[axis]+.5);
    const [start,end]=supports.banks;
    const opening=map.bridgePassages?.has(y*map.w+x)?2.2:0;
    const point=(u,v,z)=>axis?pr(v,u,z):pr(u,v,z);
    const corners=[along,along+1].flatMap(u=>[side,side+1].flatMap(v=>[point(u,v,0),point(u,v,height+.65)]));
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
    const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
    if(box[2]<0||box[0]>vw||box[3]<0||box[1]>vh)return;
    const paint=g=>{
      const stone=regionalRoofField('paving');
      const rubble=architecturePiece(6,'foundation')?cut('architecture/region-6.webp',619,563,250,174):stone;
      const timber=continuousMaterial(worldPiece('floor2'));
      const dirt=img('g/dry.webp');
      const soil=continuousMaterial(dirt.ok?dirt.im:null);
      const groundSide=side+1;
      const front=groundSide===edge+width;
      const top=(a,b,z,art,tone,shade)=>regionalFace(g,art,point(a,side,z),point(b,side,z),
        point(a,groundSide,z),tone,shade,[(b-a)*.6,.54],[a*.6,side*.54]);
      const treadTop=(a,b,z,fullStart,fullEnd)=>{
        top(a,b,z,stone,'#938775',.09);
        bridgeTreadWear(g,point,a,b,z,side,edge,width,fullStart,fullEnd,soil);
      };
      const riser=(u,z,next)=>regionalFace(g,rubble,point(u,side,z),point(u,groundSide,z),
        point(u,side,next),'#8a8173',.29,[.5,Math.max(.18,Math.abs(z-next)*.75)]);
      const stoneSide=(a,b,z)=>{
        regionalFace(g,rubble,point(a,groundSide,z),point(b,groundSide,z),
          point(a,groundSide,opening),'#8a8173',.21,[(b-a)*.68,(z-opening)*.64],[a*.68,0]);
        if(!opening)bridgeMoss(g,a,b,z,groundSide,(u,v)=>point(u,groundSide,v));
      };
      if(opening)riser(along,opening,0);
      const nosing=(u,z)=>harbourLine(g,[point(u,side,z),point(u,groundSide,z)],'#c5b39574',.66);
      const rise=height/bridgeTreads;
      for(const [a,b,ascending] of [[low,landingStart,true],[landingEnd,high,false]]){
        if(a>=along+1||b<=along)continue;
        const tread=(b-a)/bridgeTreads;
        for(let step=0;step<bridgeTreads;step++){
          const from=a+step*tread,to=from+tread;
          const p=Math.max(along,from),q=Math.min(along+1,to);
          if(q<=p)continue;
          const z=rise*(ascending?step:bridgeTreads-1-step);
          if(front&&z>0)stoneSide(p,q,z);
          treadTop(p,q,z,from,to);
          if(!ascending&&to<=along+1&&z>0){
            riser(to,z,z-rise);
            nosing(to,z);
          }
          if(ascending&&from>=along&&step){
            riser(from,z,z-rise);
            nosing(from,z);
          }
        }
      }
      for(const [a,b,stairEdge] of [[landingStart,start,landingStart],[end,landingEnd,landingEnd]]){
        const p=Math.max(along,a),q=Math.min(along+1,b);
        if(q<=p)continue;
        if(front)stoneSide(p,q,height);
        if(p<=stairEdge&&stairEdge<=q){
          riser(stairEdge,height,height-rise);
          nosing(stairEdge,height);
        }
        treadTop(p,q,height,a,b);
      }
      const girderBottom=height-.25;
      // The masonry bank face stops below the timber seat.
      if(along+1===start){
        riser(start,girderBottom,0);
        bridgeMoss(g,side,groundSide,girderBottom,start,(v,z)=>point(start,v,z));
      }
      for(const [bank,direction] of [[start,1],[end,-1]]){
        if(direction>0?along!==bank:along+1!==bank)continue;
        const knee=bank+direction*supports.run,beamSide=side===edge?side+.14:groundSide-.14;
        const narrow=beamSide-.10,wide=beamSide+.10,foot=supports.foot,shaft=supports.depth;
        const shoulder=girderBottom+.07;
        regionalFace(g,timber,point(bank,narrow,foot),point(knee,narrow,shoulder),
          point(bank,wide,foot),'#7b5a39',.13,[1,.35]);
        regionalFace(g,timber,point(bank,wide,foot),point(knee,wide,shoulder),
          point(bank,wide,foot-shaft),'#694a30',.23,[1,.35]);
        harbourLine(g,[point(bank,wide,foot-.025),point(knee,wide,shoulder-.025)],'#906d46',.85);
      }
      const a=Math.max(along,start),b=Math.min(along+1,end);
      if(b<=a)return;
      top(a,b,height,timber,'#8b6846',.02);
      if(front)regionalFace(g,timber,point(a,groundSide,height),point(b,groundSide,height),
        point(a,groundSide,girderBottom),'#61472f',.27,[(b-a)*.62,.35],[a*.62,0]);
      for(const rail of [side===edge?side+.09:null,front?groundSide-.09:null]){
        if(rail==null)continue;
        bridgeTimberRail(g,point,timber,a,b,rail,height);
      }
    };
    const draw=regionalSurfacePaint(map,'stone-bridge:'+x+':'+y,box,paint);
    const focus=tallyView.focus;
    const reveal=focus&&x+y-.045>=focus.depth&&(P.underBridge||onWaterLevel()||
      map.regionalLanes.get(P.y*map.w+P.x)!==lane);
    list.push([x+y-.045,null,reveal?g=>TallyportArchitecture.reveal(g,draw,focus,box):draw]);
  }

  function bridgeTimberRail(g,point,timber,a,b,rail,z){
    const near=rail+.042,far=rail-.042;
    for(const [level,depth] of [[z+.56,.095],[z+.30,.065]]){
      const phase=[a*.62,rail*.32],repeats=[(b-a)*.62,.16];
      regionalFace(g,timber,point(a,near,level),point(b,near,level),
        point(a,near,level-depth),'#694c34',.23,repeats,phase);
      regionalFace(g,timber,point(a,far,level),point(b,far,level),
        point(a,near,level),'#876949',-.11,repeats,phase);
      const worn=a+(b-a)*(.18+hash(Math.round(a),Math.round(rail),48)*.36);
      harbourLine(g,[point(worn,near,level-.015),point(b-.06,near,level-.026)],'#c5a47792',.68);
    }
    const left=a+.025,right=Math.min(b,a+.13),cap=z+.605;
    regionalFace(g,timber,point(left,near+.016,cap),point(left,near+.016,z+.02),
      point(right,near+.016,cap),'#6a4e36',.13,[.56,.16],[a*.37,.2]);
    regionalFace(g,timber,point(right,far-.016,cap),point(right,far-.016,z+.02),
      point(right,near+.016,cap),'#534032',.30,[.56,.16],[a*.37,.6]);
    regionalFace(g,timber,point(left,far-.016,cap),point(right,far-.016,cap),
      point(left,near+.016,cap),'#96805d',-.09,[.2,.2]);
    for(const peg of [.535,.275])
      harbourLine(g,[point(a+.068,near+.018,z+peg),point(a+.082,near+.018,z+peg)],'#392a21',1.1);
  }

  function bridgeTreadWear(g,point,a,b,z,side,edge,width,start,end,soil){
    const seed=Math.round(start*512),length=end-start;
    const outer=side===edge?-1:side===edge+width-1?1:0;
    const u=start+length*(.22+hash(seed,side,240)*.65);
    const inset=.06+Math.pow(hash(seed,side,241),1.85)*.62;
    const v=side+(outer>0?1-inset:inset);
    const du=length*(.20+hash(seed,side,242)*.47),dv=.08+hash(seed,side,243)*.27;
    const wear=hash(seed,side,244);
    const face=[[a,side],[b,side],[b,side+1],[a,side+1]].map(([u,v])=>point(u,v,z));
    g.save();
    g.beginPath();
    regionalPath(g,face);
    g.clip();
    if(wear>.28){
      g.save();
      g.beginPath();
      const patch=Array.from({length:12},(_,k)=>{
        const angle=k*Math.PI/6,r=.48+hash(seed,side,245+k)*.63;
        return point(u+Math.cos(angle)*du*r,v+Math.sin(angle)*dv*r,z);
      });
      regionalPath(g,patch);
      g.clip();
      g.globalCompositeOperation='multiply';
      g.globalAlpha=(.046+wear*(outer?.075:.038))*(length>.5?.72:1);
      regionalFace(g,soil,point(start,side,z),point(end,side,z),point(start,side+1,z),
        '#8b744f',0,[length*1.7,1.8],[start*.9,side*.9]);
      g.restore();
    }
    for(let fleck=0;fleck<12;fleck++){
      const u0=u+du*(hash(seed,side,261+fleck)*2-1),v0=v+1.3*dv*(hash(seed,side,281+fleck)*2-1);
      const du0=.019+hash(seed,side,301+fleck)*.033,dv0=.016+hash(seed,side,321+fleck)*.035;
      harbourFill(g,[point(u0,v0,z),point(u0+du0,v0,z),point(u0+du0*.75,v0+dv0,z),point(u0,v0+dv0,z)],
        fleck%3===0?'#c3a67e28':'#57493231');
    }
    g.restore();
  }

  function bridgeMoss(g,a,b,height,seed,point){
    g.save();
    g.beginPath();
    regionalPath(g,[point(a,0),point(b,0),point(b,height),point(a,height)]);
    g.clip();
    const pitch=.46;
    const colors=['#424d2cb5','#586739c6','#687e41cf','#7d8f4b9d','#8994588c'];
    for(let col=Math.floor((a-.4)/pitch);col<=Math.floor((b+.4)/pitch);col++){
      const center=(col+.21+hash(col,seed,410)*.58)*pitch;
      for(let row=0;row<3;row++){
        const n=430+row*71;
        if(hash(col,seed,n)<[.18,.50,.63][row])continue;
        const z=[.09,.46,1.20][row]+hash(col,seed,n+1)*[.27,.74,1.57][row];
        const span=.12+hash(col,seed,n+2)*.20,depth=.13+hash(col,seed,n+3)*.23;
        if(z-depth>height||center+span<a||center-span>b)continue;
        const fringe=Array.from({length:12},(_,k)=>{
          const angle=k*Math.PI/6,r=.58+hash(col,seed,n+4+k)*.54;
          return point(center+span*r*Math.cos(angle),z+depth*r*Math.sin(angle));
        });
        harbourFill(g,fringe,'#3b4230a8');
        for(let fleck=0;fleck<19;fleck++){
          const angle=hash(col,seed,n+18+fleck)*Math.PI*2;
          const spread=Math.sqrt(hash(col,seed,n+38+fleck));
          const u=center+Math.cos(angle)*span*spread,v=z+Math.sin(angle)*depth*spread;
          const sx=.023+hash(col,seed,n+58+fleck)*.037,sy=sx*.72;
          harbourFill(g,[point(u-sx,v),point(u,v+sy),point(u+sx,v+sy*.24),point(u+sx*.55,v-sy),point(u-sx*.6,v-sy*.8)],
            colors[fleck%colors.length]);
        }
      }
    }
    g.restore();
  }

  function regionalDeckBent(g,pr,wood,[x,y],[dx,dy],z,color){
    const along=t=>[x+dx*t,y+dy*t],a=along(.17),b=along(.8);
    for(const p of [a,b])regionalBox(g,pr,wood,...p,.11,.11,-.29,z-.10,color);
    harbourLine(g,[pr(...a,-.12),pr(...b,z-.20)],'#493626',1.25);
  }

  function regionalStoneArch(list,pr,s){
    const {x,y,w,h,m,r}=s, across=s.label==='Guild arch';
    const span=across?h:w,length=across?w:h,stone=r===4?worldPiece('seawall'):architecturePiece(r,'foundation');
    const project=(u,v,z)=>across?pr(x+v,y+u,z):pr(x+u,y+v,z);
    const spring=m-.65, radius=(span-.66)/2;
    const clearTop=m+.31;
    const reveal=tallyView.focus&&P.fx+.5>x-.3&&P.fx+.5<x+w+.3&&P.fy+.5>y-.3&&P.fy+.5<y+h+.3;
    const near=regionalCellGrade(map,across?x+length-1:x,across?y:y+length-1);
    const far=regionalCellGrade(map,x,y);
    list.push([x+y+span+length-.05,null,g=>{
      g.save();if(reveal)g.globalAlpha=Math.max(.30,1-tallyView.focus.transparency);
      const inside=(d,base,t)=>project(span/2+radius*Math.cos(t),d,base+spring+.65*Math.sin(t));
      for(let i=0;i<10;i++){
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        regionalFace(g,stone,inside(0,far,a),inside(length,near,a),inside(0,far,b),'#867b6a',.27,[2,.7]);
      }
      regionalFace(g,stone,project(0,0,far+clearTop),project(span,0,far+clearTop),
        project(0,length,near+clearTop),'#958775',.01,[2,1.4]);
      g.restore();
    }]);
    for(const v of [0,length-.31]){
      const base=regionalCellGrade(map,across?x+v:x,across?y:y+v),top=base+clearTop;
      list.push([x+y+span+v+.14,null,g=>{
        g.save();if(reveal)g.globalAlpha=Math.max(.30,1-tallyView.focus.transparency);
        const arch=(u,d,a,thickness=0)=>project(u+(radius+thickness)*Math.cos(a),d,base+spring+(.65+thickness)*Math.sin(a));
        for(const u of [0,span-.36]){
          const a=project(u,v,base),b=project(u+.36,v,base),c=project(u,v,top);
          regionalFace(g,stone,c,project(u+.36,v,top),a,'#9d8b76',.15,[.5,2.3]);
          regionalFace(g,stone,c,project(u,v+.31,top),a,'#8c7e70',.24,[.5,2.3]);
          harbourFill(g,[a,b,project(u+.36,v,base+.22),project(u,v,base+.22)],'#5d5346');
        }
        const middle=span/2;
        for(let j=0;j<11;j++){
          const a=j*Math.PI/11,b=(j+1)*Math.PI/11;
          const p=arch(middle,v,a),q=arch(middle,v,b),u=arch(middle,v,a,.27),t=arch(middle,v,b,.27);
          harbourFill(g,[p,u,t,q],j%3===0?'#9e8f7d':'#b1a18b');
          harbourLine(g,[p,u],'#655850',.62);
          harbourFill(g,[p,q,arch(middle,v+.31,b),arch(middle,v+.31,a)],'#756959');
        }
        const fr=[project(0,v,top),project(span,v,top),project(span,v+.31,top),project(0,v+.31,top)];
        harbourFill(g,fr,'#a29481');
        g.restore();
      }]);
    }
  }

  function regionalStreetStructure(list,pr,s){
    const {x,y,w,h,m,r,type}=s;
    const floor=regionalCellGrade(map,x,y), wood=architecturePiece(r,'post_inner');
    const stone=architecturePiece(r,'foundation');
    const roof=regionalRoofField(r===2?'reed':r===4||r===6?'slate':r===5?'iron':r===7?'snow':'split');
    if(type==='cover'&&['Carriage arch','Guild arch','Temple arch'].includes(s.label)){
      regionalStoneArch(list,pr,s);return;
    }
    if(type==='cover'||type==='shed'){
      const z=floor+m, across=w<h;
      const timber=r===1||r===2||r===7, postWidth=timber?.22:.16;
      for(const [dx,dy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
        const a=dx>0?x:x+w-postWidth,b=dy>0?y:y+h-postWidth;
        const low=regionalCellGrade(map,a,b);
        list.push([a+b+.15,null,g=>{
          regionalBox(g,pr,r===8||r===4?stone:wood,a,b,postWidth,postWidth,low,z,
            r===8||r===4?'#9a8978':'#75543b');
          if(!timber)return;
          regionalBox(g,pr,stone,a-.018,b-.018,postWidth+.036,postWidth+.036,low,low+.21,'#817367');
          const cx=a+postWidth*.5,cy=b+postWidth*.5;
          for(const [u,v] of [[dx*.52,0],[0,dy*.52]]){
            const brace=(t,top)=>pr(cx+u*t,cy+v*t,z-.66+.48*t+(top?.13:0));
            regionalFace(g,wood,brace(0,true),brace(1,true),brace(0,false),'#644b38',.23);
            harbourLine(g,[brace(0,true),brace(1,true)],'#b389605f',.72);
          }
        }]);
      }
      const focus=tallyView.focus;
      const near=P.fx+.5>x-.45&&P.fx+.5<x+w+.45&&P.fy+.5>y-.45&&P.fy+.5<y+h+.45;
      const lap=timber?.15:0,left=x-lap,right=x+w+lap,front=y+h+lap,back=y-lap;
      const a=across?[x+w/2,back]:[left,y+h/2],b=across?[x+w/2,front]:[right,y+h/2];
      const peak=z+(type==='shed'?.9:.48);
      list.push([x+y+w+h+.017,null,g=>{
        if(near&&focus)g.save();
        if(near&&focus)g.globalAlpha=Math.max(.2,1-focus.transparency);
        regionalBox(g,pr,wood,x,y,w,h,z-(timber?.24:.18),z,'#6b5240',null);
        const l=[left,back],j=across?[right,back]:[left,front];
        if(timber){
          const lip=(p,q,lo,hi)=>{
            regionalFace(g,wood,pr(...p,lo),pr(...q,hi),pr(...p,lo-.135),'#594330',.28);
            harbourLine(g,[pr(...p,lo-.10),pr(...q,hi-.10)],'#916d48a5',.67);
          };
          if(across){
            lip([left,front],b,z,peak);lip(b,[right,front],peak,z);
            lip([right,front],[right,back],z,z);
          }else{
            lip([right,back],b,z,peak);lip(b,[right,front],peak,z);
            lip([right,front],[left,front],z,z);
          }
        }
        const repeats=[(across?h:w)*1.5/1.92,(across?w:h)*.75/1.12];
        regionalFace(g,roof,pr(...a,peak),pr(...b,peak),pr(...l,z),'#6f5646',.12,repeats);
        regionalFace(g,roof,pr(...a,peak),pr(...b,peak),pr(...j,z),'#6f5646',.19,repeats);
        if(near&&focus)g.restore();
      }]);
      if(type==='shed'&&s.diagram)for(const [row,record] of s.diagram.entries())for(const [col,cell] of [...record].entries()){
        if(cell!=='1')continue;
        const a=x+col,b=y+row;
        const doorSide=r===3&&w===3;
        const pw=row===0||row===h-1?1:doorSide?.15:.17,ph=row===0||row===h-1?.16:1;
        list.push([a+b+.03,null,g=>regionalBox(g,pr,wood,a,b,pw,ph,floor,z-.22,'#80634a')]);
      }
    }
    if(type==='rock'||type==='fixture'){
      const heights={'Twisting wheel':1.4,'Rope rack':1.1,'Beam scales':1.65,'Sample racks':1.07,
        'Basin':.53,'Lapidary bench':.85,'West baffle':1.8,'East baffle':1.55,'Rock cutting':.96};
      const model={
        'Twisting wheel':'Cargo scale','Rope rack':'Shelf','Beam scales':'Cargo scale',
        'Sample racks':'Shelf','Lapidary bench':'Work bench'
      }[s.label];
      list.push([x+y+w+h-.25,null,g=>{
        if(model){TallyportArchitecture.furnishing(g,pr,[model,x+.1,y+.1,w-.2,h-.2],floor);return;}
        regionalBox(g,pr,type==='rock'||s.label==='Basin'?stone:wood,x+.09,y+.09,w-.18,h-.18,
          floor,floor+(heights[s.label]||.7),s.label==='Basin'?'#9f9c90':'#7c6f63');
        if(s.label==='Basin')regionalCap(g,pr,null,x+.28,y+.28,w-.56,h-.56,floor+.543,'#608a86');
      }]);
    }
  }
