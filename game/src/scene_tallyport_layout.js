  // Refit the established settlement after seeded world generation. The old service,
  // expedition and household addresses stay valid and other regions keep their seed stream.
  const measuredArt = {
    'Deed shelves':'shelf','Strongboxes':'strongbox','Teller counter':'bankctr','Writing desk':'ltable',
    'Audit desk':'ltable','Roll cabinet':'cupboard','Meeting table':'ltable','Training dummy':'dj_dummy',
    'Equipment rack':'dj_rack','Study desks':'ltable','Cargo scale':'counter','Exchange counter':'counter',
    'Chart table':'chart_counter','Poker table':'venue_poker','Wheel':'venue_wheel','Blackjack table':'venue_blackjack',
    'Tap bench':'bar','Kitchen range':'hearth','Bunks':'bed','Guest bed':'bed','Anvil':'anvil','Tool rack':'shelf',
    'Sales counter':'counter','Stock shelves':'shelf','Dispensary cabinet':'cupboard','Ward bed':'bed',
    'Roll rack':'scroll_rack','West manger':'trough','Center manger':'trough','East manger':'trough',
    'Saddle rack':'shelf','Net frame':'shelf','Chart desk':'ltable','Wick rack':'shelf','Bed':'bed',
    'Rope rack':'shelf','Tally desk':'ltable','Bonded crates':'chest','Barrel cradle':'kegs',
    'Dispatch desk':'ltable','Ledger shelves':'shelf','Permits counter':'counter',
  };
  function measuredFittings(spec,level){
    const pieces=level.fit.map(([label,x,y,w,h,art])=>{
      if(art)return {p:'f1_counter',x:x+w/2,y:y+h-.1,label,box:[x,y,w,h],shopArt:art};
      const key=measuredArt[label],p=/^(venue_|dj_|chart_|scroll_)/.test(key)?key:'f1_'+key;
      return {p,x:x+w/2,y:y+h-.1,label,box:[x,y,w,h]};
    });
    const add=(p,x,y)=>pieces.push({p,x,y,overlay:true});
    if(spec.id===3&&level.name==='Ground'){
      add('venue_training_mat',5.1,4.9);add('venue_training_mat',7.55,4.9);
    }
    // The gallery desk and scrolls now include their own manuscripts.
    if(spec.id===9)add('venue_medicine',level.name==='Ground'?4.5:5.6,.75);
    return pieces;
  }
  function measuredLevel(b,spec,level,id){
    const g=MeasuredFloor.compile(spec,level,id);
    Object.assign(b,{measured:spec,measuredLevel:level,plan:g.plan,foundation:g.foundation,
      measuredWalls:g.partitions,measuredCollision:g.collision,measuredStair:g.flight,
      furniture:measuredFittings(spec,level),enter:1,modular:true});
    return g;
  }
  function measuredCells(x,y,w,h,fn){
    for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)fn(xx,yy);
  }
  function measuredStamp(m,x,y,t,surface=0){
    const i=y*m.w+x;
    if(m.t[i]===4)throw Error('Measured Tallyport ground intersects water at '+x+','+y);
    m.keep[i]=1;m.o[i]=0;if(m.fo)m.fo[i]=0;m.t[i]=t;m.solid[i]=0;m.surface[i]=surface;
    m.b[i]=m.reg[i]=1;
  }
  function measuredStairs(m,b,old){
    if(!b.measuredStair)return;
    const f=b.measuredStair,x=b.x+f.x,y=b.y+f.y+1;
    for(const level of b.measured.levels){
      if(level.name==='Ground')continue;
      const floor=level.name==='Cellar'?-1:1;
      const v=old?.floor===floor?old:{id:b.plan.id+':upper',type:b.slot,r:1,building:b,name:'Clerks’ offices'};
      Object.assign(v,{floor,stair:{x,y},street:[x,y+2*floor],landing:[x,y-2*floor],
        measuredFlight:f,measuredLevel:level,room:null});
      m.venues.set(v.id,v);
      for(let k=-1;k<=1;k++)for(let column=0;column<Math.ceil(f.w);column++){
        const i=(y+k)*m.w+x+column;
        if(!m.measuredStairs.has(i))m.measuredStairs.set(i,[]);
        m.measuredStairs.get(i).push(v);
      }
      m.venueStairs.set(y*m.w+x,old||v);
    }
  }
  function measuredSeat(m,b,want,reserved){
    const {w,h,plan,measuredCollision:shape}=b,candidates=[],open=new Set(),neighbours=new Map();
    const stair=b.measuredStair;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(stair&&x===stair.x&&y>=stair.y&&y<stair.y+stair.h)continue;
      const i=(b.y+y)*m.w+b.x+x;
      if(plan.roof[y*w+x]&&!m.solid[i]&&!m.occ.has(i)&&LandmarkFootprints.footClear(shape,x,y,x,y,Movement.radius))
        open.add(y*w+x);
    }
    for(const i of open){
      const x=i%w,y=i/w|0,ns=[];
      for(const [dx,dy] of chartSteps){const xx=x+dx,yy=y+dy,k=yy*w+xx;
        if(xx>=0&&xx<w&&yy>=0&&yy<h&&open.has(k)&&LandmarkFootprints.footClear(shape,x,y,xx,yy,Movement.radius))ns.push(k);}
      neighbours.set(i,ns);
    }
    const start=b.plan.doors.length?b.plan.doors[0].y*w+b.plan.doors[0].x:(stair.y-1)*w+stair.x;
    const reach=blocked=>{const queue=[start],seen=new Set(queue);for(let n=0;n<queue.length;n++)
      for(const next of neighbours.get(queue[n])||[])if(next!==blocked&&!seen.has(next)){seen.add(next);queue.push(next);}
      return seen;};
    const before=reach(-1);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(b.y+y)*m.w+b.x+x,score=Math.abs(x-want[0])+Math.abs(y-want[1]);
      if(!before.has(y*w+x)||y*w+x===start||reserved.has(i))continue;
      candidates.push({x,y,score});
    }
    candidates.sort((a,b)=>a.score-b.score);
    for(const {x,y} of candidates){const i=y*w+x;
      if(reach(i).size===before.size-1)return [b.x+x,b.y+y];
    }
    return null;
  }
  function measuredProtected(m,b){
    const r=new Set(),put=(x,y)=>r.add((b.y+y)*m.w+b.x+x),f=b.measuredStair;
    for(const d of b.plan.doors)for(let k=0;k<d.span;k++)for(const p of [d,d.inside,d.outside])
      put(p.x+k*d.facing.y,p.y+k*d.facing.x);
    for(const d of b.measuredLevel.links){put(d.x,d.y);put(d.x-Number(d.side==='E'),d.y-Number(d.side==='S'));}
    if(f)for(let y=f.y-1;y<=f.y+f.h;y++)put(f.x,y);
    return r;
  }
  function measuredDojoPosition(b,x,y,actor){
    const reserved=measuredProtected(world,b);
    if(P)reserved.add(P.y*world.w+P.x);
    const index=actor&&actor.y*world.w+actor.x,wasOccupant=actor&&world.occ.get(index)===actor;
    if(wasOccupant)world.occ.delete(index);
    const at=measuredSeat(world,b,[x,y],reserved);
    if(wasOccupant)world.occ.set(index,actor);
    if(!at)throw Error('No accessible practice position in '+b.name);
    return at;
  }
  function measuredSiting(m,e,at){sit(m,e,...at);e.fx=e.x;e.fy=e.y;e.tx=e.ty=null;}
  function measuredStaff(m,b,entries,reserved){
    const casino={poker:[2,3],blackjack:[11,3],wheel:[6,3]};
    // The surveyed table is a tile north and west of the generic layout.
    // Leave the east opening into the wheel bay and the southern passage clear.
    const pokerSeats=[[1,3],[0,2],[0,1],[2,0],[3,0],[3,3]];
    for(const [e,old] of entries){
      if(e.kind==='dojo'){
        const p=b.plan.doors[0].outside;measuredSiting(m,e,[b.x+p.x,b.y+p.y]);continue;
      }
      if(e.kind==='dummy'&&e.i===0){
        const f=b.measuredLevel.fit.find(([name])=>name==='Training dummy'),at=[b.x+f[1],b.y+f[2]];
        m.solid[at[1]*m.w+at[0]]=0;measuredSiting(m,e,at);continue;
      }
      const position=b.measured.id===9?(e.kind==='healer'?[3,1]:[4,4]):
        b.measured.id===8?(e.kind==='shopkeep'?[2,2]:[6,3]):
        b.measured.id===7?[2,3]:null;
      const want=position||pokerSeats[e.pokerSeat]||(e.station?casino[e.station]:e.kind==='banker'?[7,1]:e.kind==='cartographer'?[6,4]:old);
      const at=measuredSeat(m,b,want,reserved);
      if(!at)throw Error('No staff position for '+e.name+' in '+b.name);
      measuredSiting(m,e,at);e.venueId=b.plan.id;
      if(e.pokerSeat===3||e.pokerSeat===4)e.dir=e.venueActivity='f';
      if(e.venueSeated)b.furniture.push({p:'venue_seat',x:e.x-b.x+.5,y:e.y-b.y+.9});
    }
  }
  function measuredUpper(v){
    const building=v.building,{w,h}=building,level=v.measuredLevel;
    const m={w,h,r:1,venue:v,t:new Uint8Array(w*h),solid:new Uint8Array(w*h),occ:new Map(),ents:[],props:[],blds:[],reserved:new Set()};
    const b={x:0,y:0,w,h,r:1,slot:'upper',by:h*T-1,indoor:true,inside:true,fa:0,belowGround:v.floor<0,room:{fl:'floor'}};
    measuredLevel(b,building.measured,level,v.id+'-'+level.name);
    m.blds.push(b);for(let i=0;i<w*h;i++)m.solid[i]=b.plan.roof[i]?0:1;
    for(const [,x,y,fw,fh] of level.fit)measuredCells(x,y,fw,fh,(x,y)=>{
      if(b.plan.roof[y*w+x])reserveFloorFurniture(m,b,y*w+x);
    });
    if(!level.drum)b.foundation=building.foundation;
    if(v.type==='dojo'){
      const props=building.furniture.filter(p=>p.p==='venue_training_mat').map(p=>({kind:p.p,x:building.x+p.x,y:building.y+p.y}));
      const {x,y,w:width,h:depth}=level.well;
      m.galleryWell={...level.well,props};
      measuredCells(x,y,width,depth,(xx,yy)=>{m.solid[yy*w+xx]=1;});
    }
    m.entry=[v.landing[0]-building.x,v.landing[1]-building.y];
    const protectedCells=measuredProtected(m,b);
    const at=measuredSeat(m,b,[w-3,2],protectedCells);
    if(at){
      const name=v.type==='dojo'?Interiors.dojo.attendants[0]:v.type==='healer'?'Ward attendant':v.type==='tavern'?'Inn attendant':'Records clerk';
      const e=addEnt(m,{kind:'folk',r:1,x:at[0],y:at[1],name,sub:v.name,
        venueSeated:v.type==='bank',dir:'dr',
        dojoStudy:v.type==='dojo',job:v.type==='dojo'?'Monastery scribe':undefined,venueLine:v.type==='dojo'?'The study notes are here in the gallery.':'I keep the records for '+building.name+'.',
        spr:folkSprite(null,name)});
      e.x+=building.x;e.y+=building.y;e.fx=e.x;e.fy=e.y;e.venueFloor=v;
    }
    return m;
  }
  function nurseryBedVisible(x,y,x0,y0,x1,y1){
    return x>=x0-1&&x<=x1+1&&y>=y0-1&&y<=y1+1;
  }
  function paintTallyportNursery(g,left,top,x0,y0,x1,y1){
    const soil=img('estates/tilled-soil.webp'), watered=host.reidWatered?.();
    for(const {at:[x,y],row} of TallyportPlan.nursery.beds){
      if(!nurseryBedVisible(x,y,x0,y0,x1,y1))continue;
      const px=x*T-left,py=y*T-top;
      g.fillStyle='#866146';g.fillRect(px,py,T,T);
      if(soil.ok)g.drawImage(soil.im,px+1.6,py+.8,T-3.2,T-1.6);
      if(row===2){
        g.fillStyle=watered?'#24170ab3':'#e7b97733';
        g.fillRect(px+1.6,py+.8,T-3.2,T-1.6);
      }
    }
  }
  function tallyNurseryCrops(list,left,top,x0,y0,x1,y1){
    for(const {at:[x,y],row} of TallyportPlan.nursery.beds){
      if(!nurseryBedVisible(x,y,x0,y0,x1,y1))continue;
      if(row===2 && host.reidPlanting?.())continue;
      const image=FarmArt.render('oats',row===2?0:1);
      if(image)householdCropLayers({x,y,kind:'farmplot',crop:'oats',obj:{c:image}},list,left,top);
    }
  }
  function rebuildTallyport(m){
    const slots=['bank','guild','dojo','civic','casino','tavern','work','shop','healer','cartographer','stable','house','cottage','house','cottage','warehouse','warehouse','shop'];
    const used=new Set();
    const tile=(x,y)=>Geography.fromTownSurvey(1,x,y);
    const assignments=TallyportPlan.buildings.map(spec=>{
      const slot=slots[spec.id-1];
      const eligible=b=>b.r===1&&b.slot===slot&&!used.has(b);
      const b=m.blds.find(b=>eligible(b)&&b.x===spec.old[0]&&b.y===spec.old[1])||
        m.blds.find(b=>eligible(b)&&(b.name===spec.name||b.townCore));
      const [w,h]=spec.seedSize||[spec.w,spec.h];
      if(!b||b.w!==w||b.h!==h)throw Error('Missing surveyed footprint for '+spec.name);
      used.add(b);
      return {b,spec,oldX:b.x,oldY:b.y,staff:[],oldStair:m.venues.get(b.plan.id)};
    });
    const fixtureKinds={stallkeep:'Market stall',farmmarket:'Farmers’ market',
      farmnursery:'Town nursery',architect:'Architect',board:'Drill board',registrar:'Trials clerk',bench:'Workbench'};
    const fixtures=TallyportPlan.fixtures,fixtureActors=[];
    for(const e of m.ents)if(e.r===1){
      if(fixtureKinds[e.kind]){
        fixtureActors.push(e);continue;
      }
      const contact=e.kind==="npc"&&({1:{parcel:2,at:[3,3]},2:{parcel:4,at:[9,3]}})[e.i];
      const a=assignments.find(({b,spec})=>contact?spec.id===contact.parcel:
        e.venueId===b.plan.id||b.cartographer&&["cartographer","regionchart"].includes(e.kind));
      if(a)a.staff.push([e,contact?contact.at:[e.x-a.oldX,e.y-a.oldY]]);
    }
    for(const e of [...assignments.flatMap(a=>a.staff.map(([e])=>e)),...fixtureActors]){
      const i=e.y*m.w+e.x;if(m.occ.get(i)===e)m.occ.delete(i);
    }
    const changed=new Set(),claim=(x,y)=>changed.add(y*m.w+x);
    // Clear the old town surfaces without touching the regional roads outside the town.
    const ground=(x,y)=>{
      const i=y*m.w+x;if(m.t[i]===4||m.t[i]===6||m.surface[i]===1||m.t[i]===9||m.t[i]===8)return;
      claim(x,y);measuredStamp(m,x,y,0);m.townPublic[i]=0;
    };
    measuredCells(...TallyportPlan.core,ground);
    for(const [dx,dy,ex,ey] of [...townPlans[1].courts,...townPlans[1].lanes])measuredCells(TOWN[1][0]+dx,TOWN[1][1]+dy,ex-dx+1,ey-dy+1,ground);
    for(const {b} of assignments)measuredCells(b.x,b.y,b.w,b.h,ground);
    const publicCell=(x,y,t,s)=>{claim(x,y);measuredStamp(m,x,y,t,s);m.townPublic[y*m.w+x]=1;};
    for(const [,x,y,w,h,kind] of TallyportPlan.roads){
      const tile=kind==='deck'?6:kind==='lane'?2:3,surface=kind==='deck'?2:kind==='quay'||kind==='paved'?1:0;
      measuredCells(x,y,w,h,(x,y)=>publicCell(x,y,tile,surface));
    }
    for(const {path} of TallyportPlan.spurs)for(const [x,y] of path){
      if(m.townPublic[y*m.w+x]!==1)publicCell(x,y,2,0);
    }
    // Scenery belonging to the prior rooms/streets must not keep a hidden collision cell.
    for(const {spec} of assignments)measuredCells(spec.x,spec.y,spec.w,spec.h,claim);
    const garden=TallyportPlan.nursery;
    for(const [x,y] of [...garden.fence,...garden.beds.map(bed=>bed.at)])claim(x,y);
    const oldProps=m.props;
    m.props=oldProps.filter(p=>!changed.has(p.y*m.w+p.x)||p.kind.startsWith('ship_')||p.kind.startsWith('dock_'));
    m.lights=m.lights.filter(l=>!changed.has(Math.floor(l.y)*m.w+Math.floor(l.x)));
    m.measuredStairs=new Map();
    for(const [i,b] of m.landmarkCells)if(used.has(b))m.landmarkCells.delete(i);
    for(const [i,bs] of m.landmarkProximity){
      const keep=bs.filter(b=>!used.has(b));if(keep.length)m.landmarkProximity.set(i,keep);else m.landmarkProximity.delete(i);
    }
    for(const {b,spec,oldStair} of assignments){
      if(oldStair)m.venueStairs.delete(oldStair.stair.y*m.w+oldStair.stair.x);
      const ground=spec.levels.find(l=>l.name==='Ground'),id=b.plan.id;
      b.x=spec.x;b.y=spec.y;b.w=spec.w;b.h=spec.h;
      b.by=(b.y+b.h)*T-1;b.name=spec.name;b.doorMotion=null;
      measuredLevel(b,spec,ground,id);
      for(let yy=-1;yy<=b.h;yy++)for(let xx=-1;xx<=b.w;xx++){
        const x=b.x+xx,y=b.y+yy,i=y*m.w+x,near=m.landmarkProximity.get(i)||[];
        near.push(b);m.landmarkProximity.set(i,near);
        if(xx<0||yy<0||xx>=b.w||yy>=b.h)continue;
        m.landmarkCells.set(i,b);measuredStamp(m,x,y,b.plan.roof[yy*b.w+xx]?3:0);
        m.townPublic[i]=0;
      }
      for(const [,x,y,w,h] of ground.fit)measuredCells(b.x+x,b.y+y,w,h,(xx,yy)=>{
        if(b.plan.roof[(yy-b.y)*b.w+xx-b.x])reserveFloorFurniture(m,b,yy*m.w+xx);
      });
      const door=b.plan.doors[0],address=[b.x+door.outside.x,b.y+door.outside.y];
      b.room.door=door.x;b.street={at:address,joins:address.slice(),paving:3};
      if(spec.id===14){
        const [,gateX,gateY,gateWidth,gateHeight]=TallyportPlan.roads.find(([name])=>name==='Gate turn');
        const west=b.x-1,north=b.y-1;
        // The relocated lot lies just north of the town survey boundary.
        measuredCells(west,north,gateX+gateWidth-west,gateY+gateHeight-north,(x,y)=>{
          const i=y*m.w+x;
          if(m.t[i]!==4)m.publicVenueDistrict.add(i);
        });
      }
      if(spec.id===3)m.spots.dojo1=address;
      if(spec.id===10)m.spots.cartographer1=address;
      if(b.stalls){
        b.stalls=[[1,2],[5,2],[9,2]];
        for(const [x,y] of b.stalls)measuredCells(b.x+x,b.y+y,2,1,(xx,yy)=>{m.solid[yy*m.w+xx]=1;});
      }
      measuredStairs(m,b,oldStair);
    }
    // Move town workers and street furniture against the surveyed rectangles.
    for(const e of fixtureActors){
      const f=fixtures.find(([name])=>name===fixtureKinds[e.kind]);
      measuredSiting(m,e,f.slice(1));delete e.venueId;
      if(e.kind==='bench')e.measuredFitting='workbench';
      if(e.kind==='board')e.waterfrontFixture=true;
      if(e.kind==='farmnursery'){
        e.teachingGarden=true;
        e.ok='board';
        e.sub='Teaching beds and nursery jobs';
        m.teachingNursery=e;
      }
    }
    const [,sx,sy]=fixtures.find(([name])=>name==='Market stall'),[,bx,by]=fixtures.find(([name])=>name==='Square bench · west end');
    m.props.push({kind:"stall",x:sx,y:sy,r:1,solid:0,measuredBox:[sx,sy,1,1]},
      {kind:"f1_bench",x:bx,y:by,r:1,solid:1,measuredBox:[bx,by,2,1]});
    for(let x=bx;x<=bx+1;x++)m.solid[by*m.w+x]=1;
    const basin=TallyportPlan.fountain;
    m.props.push({kind:'shipFountain',x:basin.x,y:basin.y,r:1,solid:1,
      measuredBox:[basin.x-2,basin.y-2,5,5]});
    for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){
      if(u*u+v*v>5)continue;
      const i=(basin.y+v)*m.w+basin.x+u;
      m.solid[i]=1;m.townPublic[i]=0;
    }
    for(const [x,y] of [[975,2118],[987,2116]]){
      m.props.push({kind:'f1_bench',x,y,r:1,solid:1,measuredBox:[x,y,2,1]});
      m.solid[y*m.w+x]=m.solid[y*m.w+x+1]=1;
    }
    for(const [x,y] of [[975,2114],[987,2111],[982,2118],[1006,2142],[1014,2142]]){
      m.props.push({kind:'lamp',x,y,r:1,solid:0});
      m.lights.push({x:x+.5,y:y-.6,r:44,c:1});
    }
    for(const [x,y] of garden.fence){
      measuredStamp(m,x,y,0);
      m.solid[y*m.w+x]=1;
      m.props.push({kind:'pi_fence',x,y,r:1,solid:1});
    }
    for(const {at:[x,y]} of garden.beds){
      measuredStamp(m,x,y,0);
      m.solid[y*m.w+x]=1;
    }
    for(const {b,staff} of assignments)measuredStaff(m,b,staff,measuredProtected(m,b));
    const odalys=m.ents.find(e=>e.r===1&&e.kind==='npc'&&e.i===0);
    const dojo=assignments.find(({b})=>b.slot==='dojo')?.b;
    if(odalys&&dojo){
      const at=measuredSeat(m,dojo,[6,3],measuredProtected(m,dojo));
      if(!at)throw Error('No reachable position for Odalys in '+dojo.name);
      measuredSiting(m,odalys,at);
      Object.assign(odalys,{kind:'odalys',sub:'First Circle master',venueId:dojo.plan.id,wander:0});
    }
    // The seeded population remains intact. Move overlapping outdoor actors onto the nearest public street.
    for(const e of m.ents){
      if(e.r!==1||e.venueId||fixtureKinds[e.kind]||!changed.has(e.y*m.w+e.x))continue;
      const i=e.y*m.w+e.x,b=m.landmarkCells.get(i);
      if(!m.solid[i]&&!(b?.measured&&buildingContains(b,e.x,e.y))&&(!e.solid||m.occ.get(i)===e))continue;
      let at=null;
      for(let d=1;d<=36&&!at;d++)for(let dy=-d;dy<=d&&!at;dy++){
        const dx=d-Math.abs(dy);for(const xx of [e.x-dx,e.x+dx]){
          const yy=e.y+dy,ii=yy*m.w+xx;
          if(m.townPublic[ii]&&!m.solid[ii]&&!m.occ.has(ii)){at=[xx,yy];break;}
        }
      }
      if(at)measuredSiting(m,e,at);
    }
    const placeLessonActor = (anchor, details, allowDeck=false) => {
      for(let distance=1;distance<=10;distance++){
        for(let y=anchor[1]-distance;y<=anchor[1]+distance;y++){
          for(let x=anchor[0]-distance;x<=anchor[0]+distance;x++){
            if(Math.abs(x-anchor[0])+Math.abs(y-anchor[1])!==distance)continue;
            const index=y*m.w+x;
            if((m.townPublic[index]||allowDeck&&m.t[index]===6)&&!m.solid[index]&&!m.landmarkCells.has(index)&&
                !m.doorApproaches?.has(index)&&!m.ents.some(e=>e.x===x&&e.y===y)){
              m.keep[index]=1;
              return addEnt(m,{x,y,r:1,...details});
            }
          }
        }
      }
    };
    const [reidX,reidY]=garden.reid;
    const reidDetails={kind:'reidactor',lessonRole:'reid',name:'Reid Wagner',sub:'Town square',solid:0};
    const reidIndex=reidY*m.w+reidX;
    const reid=m.solid[reidIndex]||m.occ.has(reidIndex)
      ?placeLessonActor(garden.reid,reidDetails)
      :addEnt(m,{x:reidX,y:reidY,r:1,...reidDetails});
    if(reid){
      reid.lessonHome=[reid.x,reid.y];
      m.reidLessonActor=reid;
    }
    const dock=m.spots.dock;
    if(dock){
      placeLessonActor(dock,{kind:'reidtamsin',lessonRole:'tamsin',solid:0,name:'Tamsin',sub:'Deckhand, the Marigold'},true);
    }
    // Keep the cat on the public quay, clear of the boarding contact on the north apron.
    if(dock)placeLessonActor([dock[0]+4,dock[1]+5],{kind:'fieldcat',lessonRole:'dockcat',species:'a11',life:1,
      name:'Dock Cat',sub:'Inspect',solid:0,sprite:'a11'},true);
    const workshop=assignments.find(({spec})=>spec.id===7)?.b;
    if(workshop){
      const [,u,v,w,h]=workshop.measuredLevel.fit.find(f=>f[5]==='bench');
      const x=workshop.x+u+1,y=workshop.y+v;
      m.solid[y*m.w+x]=0;
      addEnt(m,{kind:'bench',lessonBench:true,x,y,r:1,name:'Workshop bench',
        fittedBench:[x-1,y,w,h],solid:1,ok:'bench',venueId:workshop.plan.id});
    }
  }
