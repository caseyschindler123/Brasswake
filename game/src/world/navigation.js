/* Cardinal surface paths. A ferry is an explicit graph edge between two dry boarding tiles. */
const Navigation = (() => {
  const distance = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  // Share at most 1 MiB of scratch space across all maps. A search owns its
  // pages until it finishes, so nested routes cannot see one another's costs.
  const pageBits=10,pageSize=1<<pageBits,pageMask=pageSize-1;
  const freePages=[];

  function create(width, height, walkable, clearStep, {diagonal = false, edgeCost, withApproach=false} = {}) {
    const size = width * height;
    const valid = at => Array.isArray(at) && Number.isInteger(at[0]) && Number.isInteger(at[1])
      && at[0] >= 0 && at[1] >= 0 && at[0] < width && at[1] < height;
    const index = at => at[1] * width + at[0];

    // Only obstacle-free distances depend solely on ordered boarding tiles.
    // Keep tile numbers because callers can move either end of an existing link.
    let boardingTiles=[],lower=[];
    function ferryDistances(endpoints){
      if(endpoints.length===boardingTiles.length&&endpoints.every((p,i)=>index(p)===boardingTiles[i]))return lower;
      boardingTiles=endpoints.map(index);
      lower=endpoints.map((p,i)=>endpoints.map((q,j)=>j===(i^1)?1:distance(p,q)));
      for (let k = 0; k < endpoints.length; k++)
        for (let i = 0; i < endpoints.length; i++)
          for (let j = 0; j < endpoints.length; j++) lower[i][j] = Math.min(lower[i][j], lower[i][k] + lower[k][j]);
      return lower;
    }

    // A northbound road shouldn't retain a separate 8 KiB page per row.
    const columns=Math.ceil(width/32);
    function address(x,y){
      return ((y>>5)*columns+(x>>5))*pageSize+((y&31)<<5)+(x&31);
    }
    function route(start,goal,ferries,limit,options){
      const job=search(start,goal,ferries,limit,options);
      job.advance();
      return job.result;
    }
    function search(start, goal, ferries = [], limit = size, { rejectEnclosedGoal = false, preferStep, trace, retry } = {}) {
      const job={expanded:0,checked:0,peakPages:0,reason:'',result:null,advance,cancel:()=>finish('cancelled')};
      const pages=new Map(),heap=[];
      if (!valid(start) || !valid(goal) || !walkable(...start) || !walkable(...goal)) {
        finish('invalid');return job;
      }
      const endpoints = [], crossings = new Map();
      for (const ferry of ferries) {
        if (![ferry.from, ferry.to].every(p => valid(p) && walkable(...p))) continue;
        for (const side of ['from', 'to']) {
          const at = ferry[side], other = ferry[side === 'from' ? 'to' : 'from'];
          endpoints.push(at);
          const id = index(at);
          if (!crossings.has(id)) crossings.set(id, []);
          crossings.get(id).push({ to: index(other), route: ferry.id, side });
        }
      }
      const bounds=ferryDistances(endpoints);
      const toGoal = endpoints.map((_, i) => Math.min(...endpoints.map((p, j) => bounds[i][j] + distance(p, goal))));
      const estimate = (x, y) => {
        let best = Math.abs(x - goal[0]) + Math.abs(y - goal[1]);
        for (let i = 0; i < endpoints.length; i++) best = Math.min(best,
          Math.abs(x - endpoints[i][0]) + Math.abs(y - endpoints[i][1]) + toGoal[i]);
        return best;
      };
      const earlier = (a, b) => a.f < b.f || (a.f === b.f &&
        (a.g > b.g || (a.g === b.g && preferStep && a.preference > b.preference)));
      function push(node) {
        let i = heap.length;
        heap.push(node);
        while (i > 0) {
          const parent = (i - 1) >> 1;
          if (!earlier(node, heap[parent])) break;
          heap[i] = heap[parent]; i = parent;
        }
        heap[i] = node;
      }
      function pop() {
        const first = heap[0], last = heap.pop();
        if (!heap.length) return first;
        let i = 0;
        while (i * 2 + 1 < heap.length) {
          let child = i * 2 + 1;
          if (child + 1 < heap.length && earlier(heap[child + 1], heap[child])) child++;
          if (!earlier(heap[child], last)) break;
          heap[i] = heap[child]; i = child;
        }
        heap[i] = last;
        return first;
      }

      // Zero cost is an untouched tile. Return only cleared pages to the pool.
      function finish(reason,result=null){
        if(job.reason)return;
        job.reason=reason;
        job.result=result;
        job.peakPages=pages.size;
        for(const page of pages.values()){
          if(freePages.length>=128)break;
          freePages.push(page.fill(0));
        }
        pages.clear();
        heap.length=0;
      }
      const startId=index(start),endId=index(goal),usedCrossing=new Map();
      function store(slot, distance, from){
        const key=slot>>pageBits,at=(slot&pageMask)*2;
        let page=pages.get(key);
        if(!page){page=freePages.pop()||new Int32Array(pageSize*2);pages.set(key,page);}
        page[at]=distance+1;page[at+1]=from;
      }
      function seenCost(slot){
        return (pages.get(slot>>pageBits)?.[(slot&pageMask)*2]||0)-1;
      }
      function parent(id){
        const slot=address(id%width,Math.floor(id/width));
        return pages.get(slot>>pageBits)[(slot&pageMask)*2+1];
      }
      // A long cardinal search can exhaust its budget outside a tiny sealed goal area.
      // Follow incoming land edges using the live checks from this same synchronous search.
      // A connection to the start, a ferry or a larger area leaves A* in charge.
      function enclosedGoal() {
        const pending = [endId];
        const visited = new Set(pending);
        for (let i = 0; i < pending.length; i++) {
          const id = pending[i];
          if (id === startId || crossings.has(id) || pending.length >= 64) return false;
          const x = id % width, y = Math.floor(id / width);
          function visitFrom(nx, ny) {
            if (nx < 0 || ny < 0 || nx >= width || ny >= height) return;
            const from = ny * width + nx;
            if (visited.has(from) || !walkable(nx, ny) || (clearStep && !clearStep(nx, ny, x, y))) return;
            visited.add(from);
            pending.push(from);
          }
          visitFrom(x - 1, y);
          visitFrom(x + 1, y);
          visitFrom(x, y - 1);
          visitFrom(x, y + 1);
        }
        return true;
      }

      // A capped search is not proof of isolation. Keep one word per
      // expansion: a 24-bit tile and four cardinal decisions (unused,
      // closed or open). Check every decision before accepting a retry.
      const cap=Math.min(size,limit);
      if(diagonal||edgeCost||preferStep||size>0x1000000||!(trace?.length>=cap))trace=retry=null;
      function agrees(word){
        const id=word>>>8,x=id%width,y=Math.floor(id/width);
        for(let side=0;side<4;side++){
          const seen=(word>>>(side*2))&3;
          if(!seen)continue;
          const nx=x+(side===0?-1:side===1?1:0),ny=y+(side===2?-1:side===3?1:0);
          if((walkable(nx,ny)&&(!clearStep||clearStep(x,y,nx,ny))?2:1)!==seen)return false;
        }
        return true;
      }
      store(address(start[0],start[1]),0,-1);
      push({ id: startId, f: estimate(...start), g: 0 });
      return job;

      function advance(budget=Infinity){
        if(job.reason)return;
        while(retry&&budget>0){
          budget--;
          if(!agrees(retry.trace[job.checked++])){retry=null;break;}
          if(rejectEnclosedGoal&&job.checked===512&&enclosedGoal())return finish('enclosed');
          if(job.checked===retry.expanded){job.reused=true;return finish(retry.reason);}
        }
        const until=job.expanded+budget;
        // Obsolete heap entries carry no expansion. Cap those pops as
        // well so a run of replaced nodes cannot monopolize a frame.
        let pops=2*budget;
        while (heap.length && job.expanded<cap && job.expanded<until && pops>0) {
          pops--;
          if(expand())return;
        }
        if(!heap.length||job.expanded>=cap)finish(heap.length?'cap':'exhausted');
      }
      function expand(){
        const node = pop(), id = node.id;
        const x = id % width, y = Math.floor(id / width);
        if(node.g!==seenCost(address(x,y)))return;
        job.expanded++;
        if (rejectEnclosedGoal && !diagonal && job.expanded === 512 && enclosedGoal()) {
          finish('enclosed');return true;
        }
        if (id === endId) {
          let boarding = null;
          const path = [];
          for (let at = id; at >= 0; at=parent(at)) {
            const edge = usedCrossing.get(at);
            if (edge) {
              boarding = { route: edge.route, side: edge.side };
              path.length = 0;
            } else path.push([at % width, Math.floor(at / width)]);
          }
          path.reverse();
          finish('found',{ path, boarding, distance: node.g });return true;
        }
        let decisions=id<<8;
        function visit(nx, ny, edge, length = 1) {
          const cost = !edge && edgeCost ? edgeCost(x,y,nx,ny,length) : length;
          if (!Number.isFinite(cost) || cost < length) return;
          const step = node.g + cost;
          const ni = ny * width + nx;
          const slot=address(nx,ny),prior=seenCost(slot);
          if(prior>=0&&prior<=step)return;
          // Sailing turns depend on the incoming bearing. Read the search's
          // existing back-link instead of keeping another heading per cell.
          const open=walkable(nx,ny)&&(edge||!clearStep||
            (withApproach?clearStep(x,y,nx,ny,parent(id)):clearStep(x,y,nx,ny)));
          if(trace&&!edge)decisions|=(open?2:1)<<(nx<x?0:nx>x?2:ny<y?4:6);
          if(!open)return;
          store(slot,step,id);
          if (edge) usedCrossing.set(ni, edge);
          else if (usedCrossing.has(ni)) usedCrossing.delete(ni);
          const candidate = { id: ni, f: step + estimate(nx, ny), g: step };
          // Only break ties. Route cost, reachability and the expansion budget stay authoritative.
          if (preferStep) candidate.preference = preferStep(x,y,nx,ny);
          push(candidate);
        }
        if (x > 0) visit(x - 1, y);
        if (x + 1 < width) visit(x + 1, y);
        if (y > 0) visit(x, y - 1);
        if (y + 1 < height) visit(x, y + 1);
        if (diagonal) for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
          const nx = x + dx, ny = y + dy;
          // Like manual piloting, do not squeeze diagonally between blocked
          // side cells. Charge two cardinal units for the Manhattan estimate.
          if (nx >= 0 && nx < width && ny >= 0 && ny < height && walkable(nx, y) && walkable(x, ny))
            visit(nx, ny, null, 2);
        }
        for (const edge of crossings.get(id) || []) visit(edge.to % width, Math.floor(edge.to / width), edge);
        if(trace)trace[job.expanded-1]=decisions;
      }
    }
    const canStep=(x,y,nx,ny)=>Math.abs(nx-x)+Math.abs(ny-y)===1&&nx>=0&&ny>=0&&nx<width&&ny<height&&
      walkable(nx,ny)&&(!clearStep||clearStep(x,y,nx,ny));
    return { route,search,canStep,walkable };
  }
  function bearing(from, to, project) {
    if (![from,to].every(point => point?.length === 2 && point.every(Number.isFinite))) return null;
    const dx=to[0]-from[0],dy=to[1]-from[1];
    return Math.hypot(dx,dy)<.05 ? null : project(dx,dy);
  }
  return { create, bearing };
})();
if (typeof module !== 'undefined') module.exports = Navigation;
