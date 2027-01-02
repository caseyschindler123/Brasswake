  /* Presentation-only settlement life. Structural plans remain collision's owner. */
  const LIVING_ART = new Map();
  function livingCanvas(key, w, h, paint) {
    if (LIVING_ART.has(key)) {
      const c=LIVING_ART.get(key);LIVING_ART.delete(key);LIVING_ART.set(key,c);return c;
    }
    const c = mk(w*K,h*K); c.hr=1;
    const g=c.getContext('2d'); g.scale(K,K); paint(g);
    LIVING_ART.set(key,c);
    if(LIVING_ART.size>96)LIVING_ART.delete(LIVING_ART.keys().next().value);
    return c;
  }
  function livingRect(g,x,y,w,h,c) { g.fillStyle=c;g.fillRect(x,y,w,h); }
  function livingPoly(g,pts,c) {
    g.fillStyle=c;g.beginPath();g.moveTo(...pts[0]);
    for(const p of pts.slice(1))g.lineTo(...p);g.closePath();g.fill();
  }
  // Fitted jambs and lintels belong to BuildingView's real aperture.
  // Entrance decoration never puts a canopy in front of the moving leaf.
  function venueEntrance() {}

  function livingVisible(b,margin=64) {
    return b.x*T+b.w*T>=cam.x-margin&&b.x*T<=cam.x+vw+margin
      &&b.y*T+b.h*T>=cam.y-margin&&b.y*T<=cam.y+vh+100;
  }
  function livingDraw(g,ox0,oy0,now) {
    if(!map||map.ship)return;
    if(map.dungeonFloor){dungeonLiving(g,ox0,oy0,now);return;}
    if(map.dungeon||map.venue)return;
    // Surface thresholds meet grade; stair artwork is reserved for actual travel.
  }

  function livingLayers(list,now) {
    if(!map||map.dungeon||map.venue||map.ship)return;
    const smoke=livingCanvas('smoke',16,13,g=>{
      g.fillStyle='#cbc9bc';g.beginPath();g.ellipse(8,7,6,3.6,0,0,7);g.fill();
      g.beginPath();g.ellipse(5,5,3.5,3.5,0,0,7);g.fill();
    });
    for(const b of map.blds){
      if(!b.modular||b.indoor||!livingVisible(b)||b.fa<.01||!['house','cottage','tavern','work','healer','warehouse'].includes(b.slot))continue;
      const painted=architecturePiece(b.r,'chimney');
      if(painted){
        const view=worldView(b),candidates=[];
        for(let y=1;y<b.h-1;y++)for(let x=1;x<b.w-1;x++){
          if(!b.plan.roof[y*b.w+x])continue;
          const lx=(x+.5)*T,ly=(y+.5)*T;
          if(Math.min(...[-8,8].flatMap(dx=>[-3,3].map(dy=>view.roofLift(lx+dx,ly+dy))))<3)continue;
          candidates.push({lx,ly,d:Math.hypot(x-b.w*.55,y-b.h*.62)});
        }
        const anchor=candidates.sort((a,b)=>a.d-b.d)[0];
        if(anchor){
          const {lx,ly}=anchor,lift=view.roofLift(lx,ly);
          const chimney=livingCanvas('painted-chimney/'+artVer+'/'+b.plan.id,36,50,g=>{
            const h=14*painted.height/painted.width;g.drawImage(painted,11,40-h,14,h);
            const point=dx=>[18+dx,39-(view.roofLift(lx+dx,ly-1)-lift)];
            const a=point(-8),z=point(8);g.save();g.beginPath();g.moveTo(...a);g.lineTo(...z);
            g.lineTo(z[0],z[1]+3);g.lineTo(a[0],a[1]+3);g.closePath();g.clip();
            g.drawImage(view.roof,(lx-18)*K,(ly-lift-40)*K,36*K,50*K,0,0,36,50);g.restore();
          });
          list.push([b.by+1.4,chimney,b.x*T+lx-18,b.y*T+ly-view.wallHeight-(b.storeyLift||0)-lift-40,false,1,0,b.fa]);
        }
        continue;
      }
      const chimney=livingCanvas('chimney/'+b.r,13,25,g=>{
        const stone=b.r===7?'#a8b7c2':b.r===5?'#84736c':'#998c77';
        livingRect(g,3,4,7,21,'#4b443b');livingRect(g,3,4,4,21,stone);
        for(let y=7;y<25;y+=4)livingRect(g,3,y,7,.65,'#62594b');
        livingRect(g,1,2,11,4,stone);livingRect(g,2,1,9,2,'#423c35');
      });
      const column=Math.max(1,Math.min(b.w-2,Math.floor(b.w*.7))), row=Math.max(1,Math.floor(b.h*.38));
      if(!b.plan.roof[row*b.w+column])continue;
      const view=worldView(b),lift=view.roofLift?view.roofLift(column*T,row*T):0;
      const x=(b.x+column)*T, y=(b.y+row)*T-view.wallHeight-(b.storeyLift||0)-lift;
      list.push([b.by+1.4,chimney,x-6,y-21,false,1,0,b.fa]);
      for(let j=0;j<3;j++){
        const life=((now/4100+j/3+(b.x%13)/13)%1), sway=Math.sin(life*4+b.y)*2;
        list.push([b.by+1.5,smoke,x-7+life*12+sway,y-28-life*28,false,.5+life*.6,0,(1-life)*.3*b.fa]);
      }
    }
  }

  const LIVING_NPCS = new WeakMap();
  // Only anonymous street traffic keeps shop hours. Story, work and service
  // contacts keep their normal access, including after a calendar jump.
  function streetResident(e) {
    return e.wander>=2&&['folk','resident','traveller'].includes(e.kind)&&
      ['Townsfolk','Aldermoot','Harbour crew'].includes(e.sub)&&
      !e.venueId&&!e.venueLine&&!e.hid&&e.i===undefined&&!e.quest&&!e.companion&&
      !e.lessonRole&&!e.fieldId&&!e.venueFloor&&!e.blackwakeResident;
  }
  function streetShift(e,slot,time) {
    const {minuteOfDay:minute,sunrise,sunset}=time;
    const offset=(time.absoluteDay*13+slot*7+e.r*11)%29-14;
    if(e.sub==='Harbour crew')return minute>=sunrise-90+slot*25+offset&&minute<sunset-45+slot*35;
    const rank=slot%8;
    if(rank===0)return minute<810+offset||minute>=sunset+75+offset;
    const opening=Math.min(660,sunrise+(e.r===2?-80:e.r===8?5:-30)+rank*40);
    const closing=Math.max(790,sunset+160-((rank*3)%8)*54);
    return minute>=opening+offset&&minute<closing+offset;
  }
  function streetReserved(m,x,y){
    const cell=y*m.w+x;
    return m.doorApproaches?.has(cell)||m.stairApproaches?.has(cell)||m.venueGroundLandings?.has(cell)||
      m.venueStairs?.has(cell)||m.measuredStairs?.has(cell)||m.shopCustomers?.has(cell)||!npcWanderDestination(m,x,y);
  }
  function streetDeparture(e,slot,time){
    // Never extend a wait on a service approach or the lesson contact.
    if(streetReserved(world,e.x,e.y))return null;
    // Separate slots for the eight locals, Aldermoot's larger crowd and
    // harbour crew. A coprime stride spreads neighbouring slots over 10–90s.
    const start=e.sub==='Harbour crew'?44:e.sub==='Aldermoot'?8:0;
    return 10+((start+slot)*31+e.r*13+time.absoluteDay*7)%81;
  }
  function streetInView(e){
    if(P.venueFloor||Math.abs(e.x-P.x)+Math.abs(e.y-P.y)>36)return false;
    const [x,y]=tallyView?tallyView.project(e.fx+.5,e.fy+.5,regionalElevation(map,e.fx,e.fy)):
      [(e.fx+.5)*T-cam.x,(e.fy+.5)*T-cam.y];
    return x>=-36&&y>=-20&&x<=vw+36&&y<=vh+70;
  }
  // Sample the existing hold once a second. An idle resident turns one
  // compass point and back, without overriding a conversation or alarm.
  function streetGlance(e){
    const state=LIVING_NPCS.get(e),look=state?.glance;
    if(!look||e.t>look.at)return;
    if(e.t<=0||e.tx!=null||e.hidden||e.chase||e.engaged||e.returning||e.combat||
        e.watchId||e.venueActivity||e.livingActivity!==look.target.activity||
        e.dir!==look.dir||e.npcFacing!==look.facing||Math.hypot(e.fx-P.fx,e.fy-P.fy)<3||
        !look.turned&&!streetInView(e)){
      state.glance=null;return;
    }
    const dx=look.target.faceX-e.x,dy=look.target.faceY-e.y;
    if(look.turned){
      faceActor(e,dx,dy);
      state.glance=null;
    }else{
      const sign=state.seed%2?1:-1;
      faceActor(e,dx-sign*dy,dy+sign*dx);
      look.turned=true;look.at=e.t-2;look.dir=e.dir;look.facing=e.npcFacing;
    }
  }
  // Set an unposed actor's first heading once, after the counters and watch
  // posts are fitted. Subsequent interactions and duty own the heading.
  function streetBearing(m,e){
    if(!e.npcLook||e.dir!=='f'||e.busy||e.tx!=null||e.dead||e.venueSeated||
      e.venueActivity||e.watchEngaged||e.combat||e.lessonRole||e.pokerSeat!=null||
      e.blackwakeService||e.blackwakeResident||e.training||e.adventurer)return;
    if(e.tradeCustomer){
      faceActor(e,e.tradeCustomer[0]-e.x,e.tradeCustomer[1]-e.y);
      return;
    }
    if(!e.watchId&&!streetResident(e)&&!e.tradeRole&&!['architect','stallkeep','farmmarket','farmnursery'].includes(e.kind))return;
    const square=m.cartography?.named?.get('town'+e.r)?.at;
    if(!square)return;
    const [u,v]=square;
    let best=-Infinity,step;
    for(const [dx,dy] of D4){
      // Prefer an open stretch toward the market. At the intersection
      // itself the longest visible stretch wins.
      let score=Math.sign(u-e.x)*dx+Math.sign(v-e.y)*dy;
      for(let d=1;d<=4;d++){
        const i=(e.y+d*dy)*m.w+e.x+d*dx;
        if(m.solid[i]||m.occ.has(i)||m.townPublic?.[i]!==e.r)break;
        score++;
        if(score>best){best=score;step=[dx,dy];}
      }
    }
    if(step)faceActor(e,...step);
  }
  function stepStreetHours(dt){
    let hours=world.streetHours;
    if(hours&&(hours.next-=dt)>0)return;
    const time=host.townTime?.();
    if(!time)return;
    if(!hours){
      const groups=new Map();
      for(const e of world.ents)streetBearing(world,e);
      const people=world.ents.filter(e=>streetResident(e)&&!e.hidden).map(e=>{
        const group=e.r+'/'+e.sub,slot=groups.get(group)||0;
        groups.set(group,slot+1);
        return {e,slot};
      });
      hours=world.streetHours={people};
    }
    const now=time.absoluteDay*1440+time.minuteOfDay;
    const first=hours.minute==null;
    const reset=first||Math.abs(now-hours.minute)>30;
    hours.time=time;
    hours.minute=now;
    hours.next=1;
    for(const row of hours.people){
      const {e,slot}=row;
      if(e.busy||e.dead||e===selectedNpc||!streetResident(e))continue;
      const active=streetShift(e,slot,time);
      if(first&&active&&!e.hidden&&e.tx==null&&!e.livingActivity)
        e.t=Math.max(e.t||0,streetDeparture(e,slot,time)??0);
      if(active===!row.asleep){
        if(active&&e.t>0&&e.npcLook)streetGlance(e);
        continue;
      }
      if(e.hidden&&!row.asleep)continue;
      const i=e.y*world.w+e.x;
      // Finish a visible walk at a frontage, or cross out of view first.
      // A reload or a sleep already supplied a scene transition.
      if(!reset&&streetInView(e)&&(!e.streetDoor||e.tx!=null||Math.hypot(e.fx-P.fx,e.fy-P.fy)<3))continue;
      if(active){
        if(world.occ.has(i)||world.solid[i]||heroOverlaps(e.x,e.y)||streetReserved(world,e.x,e.y))continue;
        e.hidden=false;
        if(e.solid)world.occ.set(i,e);
        e.t=streetDeparture(e,slot,time)??1+(slot*11)%17;
      }else{
        if(world.occ.get(i)===e)world.occ.delete(i);
        const state=LIVING_NPCS.get(e);
        if(state){state.path=[];state.glance=null;}
        e.hidden=true;
        e.tx=e.ty=null;
        e.fx=e.x;e.fy=e.y;
        e.rendered=null;
      }
      row.asleep=!active;
    }
    if(host.pokerAccount)updatePokerRooms(hours.people);
  }
  function civilianAlarm(x,y){
    const hours=world?.streetHours;
    if(!hours||map!==world||!P||P.venueFloor||!Number.isFinite(x)||!Number.isFinite(y))return;
    const now=world.wildernessClock||0;
    if(hours.quietUntil>now)return;
    const distance=e=>Math.hypot(e.fx-x,e.fy-y);
    const nearby=hours.people.map(row=>row.e).filter(e=>!e.dead&&!e.hidden&&!e.busy&&
      e!==selectedNpc&&e.tx==null&&streetResident(e)&&distance(e)<=5&&clearSight(e.fx,e.fy,x,y));
    if(!nearby.length)return;
    hours.quietUntil=now+12;
    for(const e of nearby.sort((a,b)=>distance(a)-distance(b)).slice(0,2)){
      const state=LIVING_NPCS.get(e);
      const lane=state||{map,home:[e.x,e.y]};
      let best=distance(e),move;
      for(const [dx,dy] of D4){
        const nx=e.x+dx,ny=e.y+dy,d=Math.hypot(nx-x,ny-y);
        if(d<=best||!livingNpcPublic(e,lane,nx,ny,true)||!npcStepClear(e,dx,dy))continue;
        if(map.ents.some(other=>!other.hidden&&!other.dead&&(other.adventurer||other.watchId)&&
          other.x===nx&&other.y===ny))continue;
        best=d;move=[dx,dy];
      }
      if(!move)continue;
      if(state){state.path=[];state.glance=null;}
      const [dx,dy]=move;
      faceActor(e,dx,dy);
      sit(map,e,e.x+dx,e.y+dy);
      e.tx=e.x;e.ty=e.y;e.t=12;e.streetDoor=false;e.mv=null;e.livingActivity='stand aside';
    }
  }
  function publicNpcGround(m,e,i) {
    const tile=m.t[i];
    return tile===2||tile===3||tile===6&&(e.wander===3||m.regionalDecks?.has(i));
  }

  // Public surfacing can continue under a shop. A visiting forager must
  // leave the interior, customer stances and stair turns available.
  function fieldVisitorSpace(m,x,y) {
    return !m.venueRoofs?.has(y*m.w+x)&&!streetReserved(m,x,y);
  }

  function npcWanderDestination(m,x,y) {
    // Keep the lesson contact accessible even when a passerby pauses nearby.
    const nursery=m.teachingNursery;
    return !nursery||x!==nursery.x||y!==nursery.y;
  }

  function livingNpcPublic(e,state,x,y,occupied=false) {
    const m=state.map,i=y*m.w+x;
    if(x<1||y<1||x>=m.w-1||y>=m.h-1||Math.hypot(x-state.home[0],y-state.home[1])>8
      ||m.solid[i]||!publicNpcGround(m,e,i)
      ||(m.reg&&m.reg[i]!==e.r)||(m.venueRoofs&&m.venueRoofs.has(i))
      ||streetReserved(m,x,y))return false;
    if(e.roam&&(x<e.roam[0]||y<e.roam[1]||x>e.roam[2]||y>e.roam[3]))return false;
    if(occupied){
      const who=m.occ.get(i);
      if((who&&who!==e)||(P&&(P.x===x&&P.y===y||Math.hypot(x-P.fx,y-P.fy)<.9)))return false;
    }
    return true;
  }
  function livingNpcReach(e,state,occupied=false) {
    const m=state.map,start=e.y*m.w+e.x,parent=new Map([[start,-1]]),queue=[start];
    const steps=[[0,-1],[1,0],[0,1],[-1,0]];
    // The eight-tile home radius contains fewer than 225 cardinal cells.
    for(let head=0;head<queue.length&&head<225;head++){
      const i=queue[head],x=i%m.w,y=Math.floor(i/m.w);
      for(let n=0;n<4;n++){
        const [dx,dy]=steps[(n+state.seed%4)%4],xx=x+dx,yy=y+dy,next=yy*m.w+xx;
        if(parent.has(next)||!livingNpcPublic(e,state,xx,yy,occupied)||!landmarkStepClear(m,x,y,xx,yy))continue;
        parent.set(next,i);queue.push(next);
      }
    }
    return parent;
  }
  function livingNpcStops(e,state,parent) {
    const m=state.map,stops=[];
    const offer=(x,y,faceX,faceY,activity,door=false)=>{
      if(!parent.has(y*m.w+x)||Math.abs(x-state.home[0])+Math.abs(y-state.home[1])<2)return;
      if(stops.some(p=>Math.hypot(p.x-x,p.y-y)<3))return;
      stops.push({x,y,faceX,faceY,activity,door});
    };
    for(const b of m.blds){
      if(b.r!==e.r||!b.modular||Math.abs(b.x-e.x)>b.w+12||Math.abs(b.y-e.y)>b.h+12)continue;
      for(const d of b.plan.doors){
        const xx=b.x+d.outside.x,yy=b.y+d.outside.y;
        const activity=['work','warehouse'].includes(b.slot)?'unload':b.slot==='tavern'?'rest':'browse';
        const offsets=state.seed%2?[-3,-2,2,3]:[3,2,-2,-3];
        for(const offset of offsets)offer(xx+(d.facing.y?offset:0),yy+(d.facing.x?offset:0),b.x+d.x,b.y+d.y,activity,true);
      }
    }
    for(const p of m.props||[]){
      if(!/^(dock_|market_|well|bench|fountain)/.test(p.kind))continue;
      if(Math.abs(p.x-state.home[0])+Math.abs(p.y-state.home[1])>10)continue;
      for(const [dx,dy]of [[0,1],[-1,0],[1,0]])offer(Math.round(p.x)+dx,Math.round(p.y)+dy,Math.round(p.x),Math.round(p.y),p.kind.startsWith('dock_')?'unload':'browse');
    }
    // Street corners provide short delivery/rest stops where a town's public
    // frontage is farther away. Every offered stop has an actual dry route.
    if(stops.length<2){
      const cells=[...parent.keys()].filter(i=>Math.hypot(i%m.w-state.home[0],Math.floor(i/m.w)-state.home[1])>=4);
      cells.sort((a,b)=>((a*31+state.seed)%101)-((b*31+state.seed)%101));
      for(const i of cells){
        const x=i%m.w,y=Math.floor(i/m.w);
        if(stops.every(p=>Math.hypot(p.x-x,p.y-y)>=4))offer(x,y,state.home[0],state.home[1],'rest');
        if(stops.length>=2)break;
      }
    }
    return stops.slice(0,6);
  }
  function livingStreetPlan(m,e) {
    const home=Array.isArray(e.home)?e.home.slice():[e.x,e.y];
    const seed=[...(e.name||'')].reduce((n,ch)=>(n*31+ch.charCodeAt(0))>>>0,e.x*17+e.y*23);
    const state={map:m,home,seed,index:0,path:[],stops:[],failures:0,visits:0};
    if(!livingNpcPublic(e,state,e.x,e.y))return null;
    state.stops=livingNpcStops(e,state,livingNpcReach(e,state));
    if(state.stops.length<2)return null;
    state.index=seed%state.stops.length;
    return state;
  }

  // Furniture, customer stances and watch posts are now fixed. Validate
  // residents against the very same stops used at the start of a shift.
  function fitStreetHomes(m,reachable){
    const cell=(x,y)=>y*m.w+x;
    const used=new Set(m.ents.filter(e=>e.npcLook).map(e=>cell(e.x,e.y)));
    for(const guard of m.townWatch?.values()||[])for(const point of guard.watchBeat)used.add(cell(...point));
    for(const e of m.ents){
      const local=streetResident(e);
      if(!local&&!(e.kind==='folk'&&e.sub==='On the road'&&e.wander===3))continue;
      const from=cell(e.x,e.y);
      let plan;
      const ground=(x,y)=>{
        const i=cell(x,y);
        return m.reg[i]===e.r&&reachable[i]&&publicNpcGround(m,e,i)&&
          fieldVisitorSpace(m,x,y)&&chartRouteOpen(m,x,y);
      };
      const suitable=(x,y)=>{
        const i=cell(x,y);
        if((i!==from&&(used.has(i)||m.occ.has(i)))||!ground(x,y))return false;
        if(!local)return D4.some(([dx,dy])=>ground(x+dx,y+dy)&&landmarkStepClear(m,x,y,x+dx,y+dy));
        plan=livingStreetPlan(m,i===from?e:{...e,x,y,home:[x,y]});
        return !!plan;
      };
      let at=TownWatch.nearest([e.x,e.y],suitable,22);
      // A retired country detour can put the nearest verge outside the
      // town search radius. Reuse the fitted walks in the same region.
      if(!local&&!at){
        let best=Infinity;
        for(const {path} of m.worldRouteLedger.values())for(const p of path||[]){
          const d=(p[0]-e.x)**2+(p[1]-e.y)**2;
          if(d<best&&m.reg[cell(...p)]===e.r&&suitable(...p)){
            at=p;
            best=d;
          }
        }
      }
      if(!at)continue;
      if(cell(...at)!==from){
        regionalMoveOccupant(m,e,...at);
        if(Array.isArray(e.home))e.home=at.slice();
        used.add(cell(...at));
      }
      if(plan)LIVING_NPCS.set(e,plan);
    }
  }
  function streetWalkTo(e,x,y){
    const dx=x-e.x,dy=y-e.y;
    faceActor(e,dx,dy);e.mv=[dx,dy];e.livingActivity='walking';e.streetDoor=false;
    sit(map,e,x,y);e.tx=x;e.ty=y;e.t=0;
    return true;
  }
  function livingNpcStep(e,dt) {
    if(!map||map!==world||map.dungeon||map.venue||!P||!e||e.dead||e.busy||e.tx!=null
      ||!streetResident(e))return false;
    if(e.t>0)return true;
    let state=LIVING_NPCS.get(e);
    if(streetReserved(map,e.x,e.y)){
      // The opening may have changed under a waiting resident. Take one
      // legal step off it before considering any long stop.
      const lane=state||{map,home:[e.x,e.y]};
      for(const [dx,dy] of D4){
        const x=e.x+dx,y=e.y+dy;
        if(!livingNpcPublic(e,lane,x,y,true)||!npcStepClear(e,dx,dy))continue;
        if(state){state.path=[];state.glance=null;}
        return streetWalkTo(e,x,y);
      }
      e.t=.75;return true;
    }
    if(!state||state.map!==map){
      state=livingStreetPlan(map,e);
      if(!state){e.t=30+(e.x*17+e.y*23)%45;return true;}
      LIVING_NPCS.set(e,state);
    }
    const target=state.stops[state.index];
    if(e.x===target.x&&e.y===target.y){
      faceActor(e,target.faceX-e.x,target.faceY-e.y);
      e.streetDoor=target.door;
      // Keep the same range, but avoid repeating the same pause on every lap.
      const beat=state.seed+state.visits++*23;
      e.livingActivity=target.activity;e.mv=null;e.t=30+beat%61;
      if(e.npcLook)state.glance={target,at:e.t-10-beat%13,dir:e.dir,facing:e.npcFacing};
      state.index=(state.index+1)%state.stops.length;state.path=[];state.failures=0;return true;
    }
    if(!state.path.length){
      const parent=livingNpcReach(e,state,true);let i=target.y*map.w+target.x;
      if(!parent.has(i)){
        state.index=(state.index+1)%state.stops.length;e.t=1;return true;
      }
      while(parent.get(i)!==-1){state.path.unshift([i%map.w,Math.floor(i/map.w)]);i=parent.get(i);}
    }
    const [x,y]=state.path[0],dx=x-e.x,dy=y-e.y;
    if(Math.abs(dx)+Math.abs(dy)!==1||!livingNpcPublic(e,state,x,y,true)||!npcStepClear(e,dx,dy)){
      e.t=.45+Math.min(.3,Math.max(0,dt||0));state.path=[];
      if(++state.failures>=3){state.index=(state.index+1)%state.stops.length;state.failures=0;e.t=1.4;}
      return true;
    }
    state.path.shift();state.failures=0;
    return streetWalkTo(e,x,y);
  }
