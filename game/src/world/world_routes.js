/* Route fitting and audits. Geometry and movement rules come from the scene. */
const WorldRoutes = (() => {
  const distance = (a, b) => Math.hypot(b[0]-a[0], b[1]-a[1]);
  function nearest(point, candidates, limit = Infinity) {
    let best = null, bestDistance = limit;
    for (const candidate of candidates) {
      const cost = distance(point, candidate);
      if (cost < bestDistance) { best = candidate; bestDistance = cost; }
    }
    return best;
  }

  function search(width,height,start,end,open,clear,preferred,terrainCost,limit) {
    // Include the arrival heading in the cost state so a cheaper approach
    // with a worse turn cannot hide a better path through the same cell.
    const steps=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
    const heap=[], costs=new Map(), parents=new Map();
    const precedes=(a,b)=>a.priority<b.priority || (a.priority===b.priority&&a.cost>b.cost);
    function push(node){
      let i=heap.length;
      heap.push(node);
      while(i>0){
        const parent=(i-1)>>1;
        if(!precedes(node,heap[parent]))break;
        heap[i]=heap[parent];
        i=parent;
      }
      heap[i]=node;
    }
    function pop(){
      const first=heap[0],last=heap.pop();
      if(!heap.length)return first;
      let i=0;
      while(i*2+1<heap.length){
        let child=i*2+1;
        if(child+1<heap.length&&precedes(heap[child+1],heap[child]))child++;
        if(!precedes(heap[child],last))break;
        heap[i]=heap[child];
        i=child;
      }
      heap[i]=last;
      return first;
    }
    const key=(x,y,direction)=>(y*width+x)*9+direction;
    const initial=key(...start,8);
    costs.set(initial,0);
    push({x:start[0],y:start[1],direction:8,id:initial,cost:0,priority:0});
    for(let visited=0;heap.length&&visited<limit;){
      const node=pop();
      if(costs.get(node.id)!==node.cost)continue;
      visited++;
      const {x,y,direction}=node;
      if(x===end[0]&&y===end[1]){
        const path=[];
        for(let id=node.id;id!=null;id=parents.get(id)){
          const tile=Math.floor(id/9);
          path.push([tile%width,Math.floor(tile/width)]);
        }
        return path.reverse();
      }
      for(const [heading,[dx,dy]] of steps.entries()){
        const nx=x+dx,ny=y+dy;
        if(nx<0||ny<0||nx>=width||ny>=height||!open(nx,ny)||
          dx&&dy&&(!open(nx,y)||!open(x,ny)))continue;
        const turn=Math.abs(heading-direction);
        const cost=node.cost+(dx&&dy?1.414:1)*(preferred(nx,ny)?.86:1)+
          (direction===8?0:Math.min(turn,8-turn)*.065)+terrainCost(nx,ny);
        const id=key(nx,ny,heading);
        if(cost>=(costs.get(id)??Infinity)||!clear(x,y,nx,ny))continue;
        costs.set(id,cost);
        parents.set(id,node.id);
        const estimate=.86*Math.hypot(end[0]-nx,end[1]-ny);
        push({x:nx,y:ny,direction:heading,id,cost,priority:cost+estimate});
      }
    }
    return null;
  }

  function fit(width,height,start,end,survey,open,clear,preferred=()=>false,terrainCost=()=>0,detourLimit=22000) {
    const step=(x,y,nx,ny)=>clear(x,y,nx,ny)&&clear(nx,ny,x,y);
    const direct=Navigation.create(width,height,open,step,{diagonal:true});
    function section(a,b,limit) {
      return line(a,b,open,step) ||
        search(width,height,a,b,open,step,preferred,terrainCost,Math.min(640,limit)) ||
        direct.route(a,b,[],limit)?.path;
    }
    if (!start || !end || !open(...start) || !open(...end)) return null;
    if (distance(start,end)===0) return [start];
    const anchors = [start];
    for (const anchor of survey.slice(1,-1)) {
      const point=anchor.map(Math.round);
      if (open(...point) && distance(anchors.at(-1),point)>8 && distance(point,end)>8) anchors.push(point);
    }
    anchors.push(end);
    const path = [start];
    for (let index=1; index<anchors.length; index++) {
      const leg = section(anchors[index-1],anchors[index],3400);
      if (!leg) return section(start,end,detourLimit) ?? null;
      path.push(...leg.slice(1));
    }
    return path;
  }

  function line(a,b,open,clear) {
    const count=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1]));
    if(!count)return [a];
    const path=[a];
    for(let i=1;i<=count;i++){
      const point=a.map((value,axis)=>Math.round(value+(b[axis]-value)*i/count));
      if(!open(...point)||!clear(...path.at(-1),...point))return null;
      path.push(point);
    }
    return path;
  }

  function axisPath(a,b) {
    if(a[0]!==b[0]&&a[1]!==b[1])return null;
    const count=distance(a,b),dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);
    return Array.from({length:count+1},(_,index)=>[a[0]+index*dx,a[1]+index*dy]);
  }

  function station(survey,point) {
    let best=0,error=Infinity;
    for(let i=1;i<survey.length;i++){
      const a=survey[i-1],b=survey[i],dx=b[0]-a[0],dy=b[1]-a[1];
      const length=dx*dx+dy*dy;
      if(!length)continue;
      const t=Math.max(0,Math.min(1,((point[0]-a[0])*dx+(point[1]-a[1])*dy)/length));
      const cost=distance(point,[a[0]+t*dx,a[1]+t*dy]);
      if(cost<error){best=i-1+t;error=cost;}
    }
    return best;
  }

  function fitCrossings(start,end,survey,crossings,fit,open,clear) {
    if(!start||!end)return null;
    if(!crossings.length)return fit(start,end,survey);
    const spans=[];
    for(const crossing of crossings){
      const walk=crossing.walk;
      if(audit(walk,open,clear))return null;
      const a=station(survey,walk[0]),b=station(survey,walk.at(-1));
      spans.push({at:Math.min(a,b),out:Math.max(a,b),walk:a>b?walk.slice().reverse():walk});
    }
    spans.sort((a,b)=>a.at-b.at);
    const path=[start];
    let cursor=0;
    for(const span of [...spans,{at:survey.length,walk:[end]}]){
      const from=path.at(-1),to=span.walk[0];
      const interior=survey.filter((_,index)=>index>cursor&&index<span.at&&index<survey.length-1);
      const leg=fit(from,to,[from,...interior,to]);
      if(!leg)return null;
      path.push(...leg.slice(1),...span.walk.slice(1));
      cursor=span.out;
    }
    return path;
  }

  function audit(path, open, clear) {
    if (!path?.length) return {segment:0, reason:'disconnected'};
    for (let index=0; index<path.length; index++) {
      const point=path[index], previous=path[index-1];
      if (!Number.isInteger(point[0])||!Number.isInteger(point[1])||!open(...point)) {
        return {segment:index, reason:'blocked footing'};
      }
      if(previous&&Math.max(Math.abs(point[0]-previous[0]),Math.abs(point[1]-previous[1]))>1) {
        return {segment:index,reason:'gap between route cells'};
      }
      if (previous && (!clear(...previous,...point) || !clear(...point,...previous))) {
        return {segment:index, reason:'blocked traversal'};
      }
    }
    return null;
  }

  function traverses(path,walk) {
    if(!path||!walk?.length)return false;
    const same=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
    return path.some((point,index)=>same(point,walk[0])&&
      (walk.every((at,offset)=>same(path[index+offset],at))||
       walk.every((at,offset)=>same(path[index-offset],at))));
  }

  function findSpan(origin, water, dry, maxWidth, searchRadius) {
    let best=null, score=Infinity;
    for(let dy=-searchRadius;dy<=searchRadius;dy++)for(let dx=-searchRadius;dx<=searchRadius;dx++){
      const center=[origin[0]+dx,origin[1]+dy];
      if(!water(...center))continue;
      for(const across of [true,false]){
        const point=offset=>[center[0]+(across?offset:0),center[1]+(across?0:offset)];
        let left=0,right=0;
        while(left>=-maxWidth && water(...point(left)))left--;
        while(right<=maxWidth && water(...point(right)))right++;
        if(right-left-1>maxWidth || !dry(...point(left)) || !dry(...point(right)))continue;
        const cost=Math.hypot(dx,dy)+(right-left-1)*.22+Math.abs(right+left)*.1;
        if(cost>=score)continue;
        score=cost;
        best={center,across,banks:[point(left),point(right)],
          wet:Array.from({length:right-left-1},(_,i)=>point(left+i+1))};
      }
    }
    return best;
  }

  function sweep(path, width, open, clear) {
    const cells=new Map();
    const remember=(x,y)=>cells.set(x+','+y,[x,y]);
    for (const [index,[x,y]] of path.entries()) {
      remember(x,y);
      if (width===1) continue;
      if (index===0 || index===path.length-1) continue;
      const [nx,ny]=path[index+1];
      // Taper at transitions and reserve only a shoulder reachable from the tread.
      const side=nx===x ? [1,0] : [0,1];
      for (const direction of width===3 ? [-1,1] : [1]) {
        const a=x+side[0]*direction, b=y+side[1]*direction;
        if (open(a,b)&&clear(x,y,a,b)&&clear(a,b,x,y)) remember(a,b);
      }
    }
    return [...cells.values()];
  }
  function clearWoodlandPaths(m,paths) {
    for(const turns of paths)for(let k=1;k<turns.length;k++){
      for(const [x,y] of axisPath(turns[k-1],turns[k])){
        if(x<0||y<0||x>=m.w||y>=m.h)continue;
        const i=y*m.w+x;
        // Remove only the procedural tree or loose stone and its own
        // collision. Structures, cliffs, water and residents keep priority.
        if(m.t[i]>1||m.keep[i]||m.o[i]<1||m.o[i]>5||m.occ.has(i)||
          m.venueRoofs?.has(i)||m.landmarkCells?.has(i)||m.doorApproaches?.has(i))continue;
        m.o[i]=m.fo[i]=m.solid[i]=0;
      }
    }
  }
  return {distance,nearest,fit,axisPath,fitCrossings,audit,traverses,findSpan,sweep,clearWoodlandPaths};
})();
if(typeof module!=='undefined')module.exports=WorldRoutes;
