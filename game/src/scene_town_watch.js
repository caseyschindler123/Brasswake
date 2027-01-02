  /* Watch actors share the physical town and mounted human renderer. */
  // The live patrol searches at most 150 cardinal nodes. An eight-step
  // bidirectional walk fits even in a completely open square (145 nodes).
  function watchPatrolTurn(m,at,spaced,open){
    const target=[at[0]+7,at[1]+3],queue=[[...at,0]],seen=new Set();
    seen.add(at[1]*m.w+at[0]);
    let best=null,score=Infinity;
    for(const [x,y,d] of queue){
      if(d===8)break;
      for(const [dx,dy] of D4){
        const u=x+dx,v=y+dy,i=v*m.w+u;
        if(u<0||v<0||u>=m.w||v>=m.h||seen.has(i)||!m.townPublic[i]||
          !chartRouteOpen(m,u,v)||!landmarkStepClear(m,x,y,u,v)||!landmarkStepClear(m,u,v,x,y))continue;
        seen.add(i);queue.push([u,v,d+1]);
        if(!open(u,v))continue;
        const cost=Math.abs(target[0]-u)+Math.abs(target[1]-v)+(spaced(u,v)?0:6);
        if(cost<score){score=cost;best=[u,v];}
      }
    }
    return best;
  }
  function placeTownWatch(m){
    const chart=m.cartography;
    const used=new Set(m.ents.map(e=>e.y*m.w+e.x));
    m.townWatch=new Map();
    for(let r=1;r<=8;r++){
      const arrival=townArrival(r);
      const centre=chart.named.get('town'+r)?.at||arrival;
      const staff=kind=>m.ents.find(e=>e.r===r&&e.kind===kind&&!e.blackwakeResident);
      const point=e=>e?[e.x,e.y]:centre;
      const dock=m.ferries.flatMap(f=>[f.from,f.to]).find(side=>side.r===r)?.at;
      const market=point(staff('stallkeep')||staff('shopkeep'));
      const bank=point(staff('banker'));
      const gates=m.ents.filter(e=>e.r===r&&e.kind==='roadsign').sort((a,b)=>
        Math.hypot(a.x-centre[0],a.y-centre[1])-Math.hypot(b.x-centre[0],b.y-centre[1]));
      const anchors=[
        [arrival[0]+5,arrival[1]],[arrival[0]-5,arrival[1]+2],point(gates[1]||gates[0]),
        bank,market,dock||point(staff('stablekeep')),
        [centre[0]+5,centre[1]+6],[centre[0]-5,centre[1]-6]
      ];
      const open=(x,y)=>{
        const cell=y*m.w+x;
        // The named square and the arrival marker can be different. Both
        // must stay clear when a character first enters or returns to town.
        if(Math.abs(x-centre[0])+Math.abs(y-centre[1])<=1||
          Math.abs(x-arrival[0])+Math.abs(y-arrival[1])<=1||
          m.shopCustomers?.has(cell)||m.venueGroundLandings?.has(cell))return false;
        return !!m.townPublic?.[cell]&&!m.doorApproaches?.has(cell)&&
          !m.stairApproaches?.has(cell)&&!m.occ.has(cell)&&!used.has(cell)&&
          !m.blackwake?.townCells.has(cell)&&chartRouteOpen(m,x,y);
      };
      const neighbors=m.ents.filter(e=>e.r===r&&e.npcLook&&!e.venueFloor).map(point);
      const spaced=(x,y)=>open(x,y)&&!neighbors.some(([u,v])=>
        Math.abs(u-x)+Math.abs(v-y)<4||Math.abs(u+v-x-y)<2&&Math.abs(u-v-x+y)<5);
      anchors.forEach((anchor,index)=>{
        const watch=TownWatch.record(r,index),at=TownWatch.nearest(anchor,spaced,5,index%4)||
          TownWatch.nearest(anchor,open,32,index%4)||
          TownWatch.nearest(centre,open,55,index%4);
        if(!at)return;
        used.add(at[1]*m.w+at[0]);
        neighbors.push(at);
        const patrol=index>=6?watchPatrolTurn(m,at,spaced,open):null;
        if(patrol)neighbors.push(patrol);
        const e=addEnt(m,{
          kind:'townwatch', role:'guard', r, name:'Guard', watchIdentity:watch.name, watchKit:host.watchKit?.(), x:at[0], y:at[1], solid:0,
          watchId:watch.id, watchPost:at, watchRegion:r, watchBeat:patrol?[at,patrol]:[at],
          watchDuty:watch.post, level:watch.level, circle:watch.circle, watchPhase:0,
          carried:'sword', outfit:4
        });
        m.townWatch.set(watch.id,e);
      });
    }
  }

  function stepTownWatch(dt){
    if(map!==world||!world.townWatch||!P||P.venueFloor||!host.combatEnabled?.()||!host.combatRunning?.())return;
    for(const e of world.townWatch.values()){
      if(e.dead||e.dying||e.watchEngaged||e.combat?.phase==='chase'||
        Math.hypot(e.fx-P.fx,e.fy-P.fy)>22)continue;
      if(e.tx!=null){combatMove(e,null,dt,ActorRig.speed(false),false);continue;}
      const goal=e.watchBeat[e.watchPhase];
      if(e.x===goal[0]&&e.y===goal[1]){
        if(e.watchBeat.length===1)continue;
        // Only idle patrol duty uses this clock. Law scans and pursuit run
        // first, even while a guard is waiting at either end of the beat.
        e.watchOffset??=(e.watchRegion*31+(e.watchDuty==='patrol relief'?90:0))%181;
        e.watchWait=(e.watchWait??0)+dt;
        if(e.watchWait>=120+e.watchOffset){
          e.watchPhase=(e.watchPhase+1)%e.watchBeat.length;
          e.watchOffset=(e.watchOffset+47)%181;
          e.watchWait=0;
        }
        continue;
      }
      e.watchPathWait=(e.watchPathWait??0)-dt;
      if(e.watchPathWait>0)continue;
      const next=LiveCombat.pathStep([e.x,e.y],goal,(x,y)=>
        !world.townPublic[y*world.w+x]||blocked(x,y,e)||heroOverlaps(x,y),{
          range:.2,maxNodes:150,edgeClear:creatureEdgeClear
        });
      if(next)combatMove(e,next,dt,ActorRig.speed(false),false);
      e.watchPathWait=.3;
    }
  }
