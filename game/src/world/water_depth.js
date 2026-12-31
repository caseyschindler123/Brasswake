/* Piers and quay walls do not turn a working harbour into a shallow beach. */
const WaterDepth = (() => {
  const coastDirections = [[-1,0],[1,0],[0,-1],[0,1]];
  const fadeWidth = 4;
  const surfaceWater=(map,i)=>map.t[i]===4||!!map.regionalWaterUnder?.has(i)||!!map.bridgeWater?.has(i);

  function coast(map, visit) {
    const { w, h, t } = map;
    const water=i=>surfaceWater(map,i);
    const natural = i => (t[i] < 2 || t[i] === 5 || t[i] === 9) && !water(i) && !map.surface?.[i];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!natural(i) || !((x && water(i-1)) || (x+1<w && water(i+1))
        || (y && water(i-w)) || (y+1<h && water(i+w)))) continue;
      const edges = coastDirections.filter(([dx,dy]) => x+dx>=0 && x+dx<w && y+dy>=0 && y+dy<h && water((y+dy)*w+x+dx));
      if (edges.length) visit(x,y,edges);
    }
  }

  const shoreStencils=coastDirections.map(([dx,dy])=>{
    const cells=[];
    for(let y=-fadeWidth;y<=fadeWidth;y++)for(let x=-fadeWidth;x<=fadeWidth;x++){
      const ox=Math.abs(x-dx*.5),oy=Math.abs(y-dy*.5);
      const d=Math.hypot(dx?ox:Math.max(0,ox-.5),dy?oy:Math.max(0,oy-.5));
      const coverage=x===0&&y===0?1:Math.max(0,1-d/fadeWidth);
      const opacity=Math.round(255*coverage*coverage*(3-2*coverage));
      if(opacity)cells.push([x,y,opacity]);
    }
    return cells;
  });

  function layers(map,wantNear=true,wantField=true){
    const {w,h}=map;
    const near=wantNear?new Uint8Array(w*h):null,field=wantField?new Uint8Array(w*h):null;
    const inlandBanks=map.freshwater&&wantNear&&wantField?new Set():null;
    coast(map,(x,y,edges)=>{
      if(inlandBanks&&edges.some(([dx,dy])=>{
        const i=(y+dy)*w+x+dx,b=map.b[i];
        return b!==0&&map.pal[b]?.liquid!=='lava';
      }))inlandBanks.add(y*w+x);
      if(near)for(let yy=Math.max(0,y-2);yy<=Math.min(h-1,y+2);yy++){
        for(let xx=Math.max(0,x-2);xx<=Math.min(w-1,x+2);xx++){
          const i=yy*w+xx;
          if(surfaceWater(map,i))near[i]=1;
        }
      }
      if(field)for(const edge of edges){
        const stencil=shoreStencils[coastDirections.indexOf(edge)];
        for(const [dx,dy,opacity] of stencil){
          const xx=x+dx,yy=y+dy;
          if(xx<0||xx>=w||yy<0||yy>=h)continue;
          const i=yy*w+xx;
          if(opacity>field[i])field[i]=opacity;
        }
      }
    });
    return {near,field,inlandBanks};
  }
  const shallows=map=>layers(map,true,false).near;
  const shoreField=map=>layers(map,false,true).field;

  function interpolate(w,h,x,y,value){
    const x0=Math.floor(x-.5),y0=Math.floor(y-.5),u=x-.5-x0,v=y-.5-y0;
    const at=(xx,yy)=>value(Math.max(0,Math.min(w-1,xx)),Math.max(0,Math.min(h-1,yy)));
    const north=at(x0,y0)*(1-u)+at(x0+1,y0)*u;
    const south=at(x0,y0+1)*(1-u)+at(x0+1,y0+1)*u;
    return north*(1-v)+south*v;
  }
  const sample=(field,w,h,x,y)=>interpolate(w,h,x,y,(u,v)=>field[v*w+u]);
  function shoreFreshness(map,x,y){
    const {w,h,freshwater}=map;
    return interpolate(w,h,x,y,(u,v)=>{
      let fresh=0,wet=0;
      // A dry sample borrows its nearest water palette. At an estuary both
      // palettes contribute. This keeps the grid out of the painted waterline.
      for(let yy=Math.max(0,v-1);yy<=Math.min(h-1,v+1);yy++){
        for(let xx=Math.max(0,u-1);xx<=Math.min(w-1,u+1);xx++){
          const i=yy*w+xx;
          if(!surfaceWater(map,i))continue;
          const weight=4>>((xx!==u)+(yy!==v));
          wet+=weight;
          if(freshwater.has(i))fresh+=weight;
        }
      }
      return wet?fresh/wet:0;
    });
  }
  function deckShadow(map,x,y){
    const {w,h,regionalWaterUnder:covered}=map,ix=Math.floor(x),iy=Math.floor(y);
    if(!covered?.size||ix<0||iy<0||ix>=w||iy>=h||!surfaceWater(map,ix+iy*w))return 0;
    const a=Math.floor(x-.5),b=Math.floor(y-.5),u=x-.5-a,v=y-.5-b;
    const at=(x,y)=>{
      const i=x+y*w;
      return Number(x>=0&&y>=0&&x<w&&y<h&&covered.has(i)&&!map.marketDrawbridge?.cells.has(i));
    };
    const north=at(a,b)*(1-u)+at(a+1,b)*u,south=at(a,b+1)*(1-u)+at(a+1,b+1)*u;
    return Math.round(48*(north*(1-v)+south*v));
  }
  // The logical fishing tile stays in casting reach. Look only through connected
  // water for a painted spot with a full tile of water around its centre.
  function fishingPool(map, x, y) {
    const wet = (a,b) => a>=0 && b>=0 && a<map.w && b<map.h && map.t[b*map.w+a]===4;
    const queue=[[x,y]], visited=new Set([y*map.w+x]);
    if(!wet(x,y))return null;
    for(let i=0;i<queue.length;i++){
      const [cx,cy]=queue[i];
      let clear=true;
      for(let sy=cy-1;sy<=cy+1;sy++)for(let sx=cx-1;sx<=cx+1;sx++)
        if(!wet(sx,sy))clear=false;
      if(clear)return {x:cx+.5,y:cy+.5};
      for(const [dx,dy] of coastDirections){
        const nx=cx+dx,ny=cy+dy,key=ny*map.w+nx;
        if(Math.hypot(nx-x,ny-y)>4 || !wet(nx,ny) || visited.has(key))continue;
        visited.add(key);
        queue.push([nx,ny]);
      }
    }
    return null;
  }

  // Only long, straight runs between usable approaches can carry a raised
  // deck. Pair parallel roadbeds before claiming singles, leaving turns flat.
  function roadSpans(wet,w,landing){
    const spans=[],claimed=new Set();
    for(const width of [2,1]){
      const candidates=[];
      for(const step of [1,w]){
        const side=step===1?w:1;
        const full=i=>wet.has(i)&&(width===1||wet.has(i+side));
        for(const i of wet){
          if(!full(i)||full(i-step))continue;
          let end=i;
          while(full(end+step))end+=step;
          // A bend or junction may itself be a wooden approach.
          let first=i;
          const usable=j=>landing(j)&&(width===1||landing(j+side));
          if(!usable(first-step))first+=step;
          if(!usable(end+step))end-=step;
          if(!usable(first-step)||!usable(end+step))continue;
          // Staggered banks can shorten the shared portion by a cell at
          // either end. Keep both lanes together if one still spans seven.
          if(end-first<6*step){
            if(width===1||end-first<4*step)continue;
            const reaches=offset=>{
              let length=1+(end-first)/step;
              for(let k=first-step;length<7&&wet.has(k+offset);k-=step)length++;
              for(let k=end+step;length<7&&wet.has(k+offset);k+=step)length++;
              return length;
            };
            if(Math.max(reaches(0),reaches(side))<7)continue;
          }
          candidates.push({first,end,step,side,length:(end-first)/step+1});
        }
      }
      for(const {first,end,step,side,length} of candidates.sort((a,b)=>b.length-a.length)){
        const cells=[];
        for(let i=first-step;i<=end+step;i+=step){
          cells.push(i);
          if(width===2)cells.push(i+side);
        }
        if(cells.some(i=>claimed.has(i)))continue;
        for(const i of cells)claimed.add(i);
        const x=first%w,y=Math.floor(first/w),alongX=step===1;
        const start=alongX?x:y;
        spans.push({alongX,start,end:start+length-1,across:alongX?y:x,width});
      }
    }
    return spans;
  }

  return { layers, shallows, shoreField, sample, shoreFreshness, fishingPool, surfaceWater, deckShadow, roadSpans };
})();
if (typeof module !== 'undefined') module.exports = WaterDepth;
