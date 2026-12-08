const BoatRoutes = (() => {
  const catalog=typeof PersonalBoats==='undefined'?require('./personal_boats'):PersonalBoats;
  const steps=[[0,1],[1,0],[0,-1],[-1,0]];
  const inside=(m,x,y)=>x>0&&y>0&&x<m.w-1&&y<m.h-1;
  const cell=(m,x,y)=>y*m.w+x;
  const wet=(m,x,y)=>inside(m,x,y)&&m.t[cell(m,x,y)]===4&&!m.regionalWaterUnder?.has(cell(m,x,y))
    &&m.surface?.[cell(m,x,y)]!==6&&!m.o?.[cell(m,x,y)]
    &&m.pal[m.b[cell(m,x,y)]]?.liquid!=='lava';
  const ocean=(m,x,y)=>wet(m,x,y)&&m.b[cell(m,x,y)]===0;
  const hullWet=(m,x,y)=>ocean(m,x,y)&&!m.boatObstacles?.has(cell(m,x,y));
  const dry=(m,x,y)=>inside(m,x,y)&&m.t[cell(m,x,y)]!==4&&!m.solid[cell(m,x,y)]&&m.surface?.[cell(m,x,y)]!==6;
  function prepare(m) {
    m.boatObstacles=new Set();
    for(const p of m.props){
      if(!p.solid&&!p.berth&&!/ship|boat|buoy|wetrock/.test(p.kind))continue;
      const radius=/ship|boat/.test(p.kind)?6:1;
      for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
        const x=p.x+dx,y=p.y+dy;
        if(inside(m,x,y))m.boatObstacles.add(cell(m,x,y));
      }
    }
    stampShores(m);
    const starts=catalog.docks[0];
    const queue=new Int32Array(m.w*m.h),connected=new Uint8Array(queue.length);
    let tail=0;
    function visit(x,y){
      const i=cell(m,x,y);
      if(!hullWet(m,x,y)||connected[i])return;
      connected[i]=1;
      queue[tail++]=i;
    }
    visit(starts.x+starts.dx,starts.y+starts.dy);
    for(let i=0;i<tail;i++){
      const x=queue[i]%m.w,y=Math.floor(queue[i]/m.w);
      for(const [dx,dy] of steps)visit(x+dx,y+dy);
    }
    m.boatWater=connected;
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
  const passable=(m,x,y)=>inside(m,x,y)&&!!m.boatWater?.[cell(m,x,y)];
  const clear=(m,x,y,fleet,id)=>passable(m,x,y)&&!fleet.some(b=>b.id!==id&&b.x===x&&b.y===y);
  function landings(m,x,y) {
    return steps.map(([dx,dy])=>[x+dx,y+dy]).filter(([lx,ly])=>dry(m,lx,ly));
  }
  function berths(m,dock) {
    const out=[];
    for(const offset of [0,1,-1,2,-2,3,-3,4,-4]){
      const x=dock.x+offset*dock.dy,y=dock.y+offset*dock.dx;
      const bx=x+dock.dx,by=y+dock.dy;
      if(dry(m,x,y)&&passable(m,bx,by)&&passable(m,bx+dock.dx,by+dock.dy))out.push([bx,by,x,y]);
    }
    const extra={6:[684,463,684,462],7:[630,101,631,101]}[dock.region];
    if(extra&&dry(m,...extra.slice(2))&&passable(m,...extra.slice(0,2)))out.push(extra);
    return out;
  }
  function habitat(x,y) {
    return catalog.waters.find(s=>Math.hypot(x-s.x,y-s.y)<=s.radius);
  }
  function fishableWater(m,actor,target) {
    if(!m||!actor||!target||m.ship||m.dungeon||m.venue)return null;
    const {x,y}=target;
    if(!Number.isInteger(x)||!Number.isInteger(y)||!wet(m,x,y)||Math.hypot(actor.x-x,actor.y-y)>1.5)return null;
    const boatId=actor.boatId;
    if(boatId?!passable(m,actor.x,actor.y):!dry(m,actor.x,actor.y))return null;
    if(actor.x!==x&&actor.y!==y&&![ [actor.x,y],[x,actor.y] ].some(([cx,cy])=>wet(m,cx,cy)))return null;
    const site=habitat(x,y),region=site?.region||m.reg[cell(m,x,y)];
    const habitatKey=site?.id==='highwatch-outer-shelf'?'offshore-rocks':site?.id;
    return {region,groundId:site?.id||target.fid||'water:'+region+':'+Math.floor(x/12)+':'+Math.floor(y/12),
      habitat:habitatKey||(region===1&&ocean(m,x,y)&&x>=230&&x<=294&&y>=910&&y<=981?'salt-harbor':ocean(m,x,y)?'coast':'inland'),access:boatId?'boat':'shore',
      waterTile:[x,y],stance:[actor.x,actor.y],...(boatId?{boatId}:{})};
  }
  return {prepare,passable,clear,dry,landings,berths,fishableWater};
})();
if(typeof module!=='undefined')module.exports=BoatRoutes;
