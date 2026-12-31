/* Piers and quay walls do not turn a working harbour into a shallow beach. */
const WaterDepth = (() => {
  const coastDirections = [[-1,0],[1,0],[0,-1],[0,1]];
  const fadeWidth = 4;
  const surfaceWater=(map,i)=>map.t[i]===4||!!map.regionalWaterUnder?.has(i)||!!map.bridgeWater?.has(i);

  function coast(map, visit, loose=false) {
    const { w, h, t } = map;
    const water=i=>surfaceWater(map,i);
    const natural = i => (t[i] < 2 || t[i] === 5 || t[i] === 9) && !water(i) &&
      (!map.surface?.[i] || loose && t[i]===5 && (map.surface[i]===4||map.surface[i]===5));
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

  // One byte per tile. High bits select the bank material, low bits describe
  // the bed below the water surface. Zero keeps engineered water and the
  // unsurveyed open sea on their original navigation and fishing rules.
  const sand=1, gravel=2, marsh=3, cliff=4, turf=5, basalt=6;
  const drops=[0,.48,.64,.36,1,.72,.68];
  const drop=code=>drops[code>>3]||0;

  // Water on most sides indicates an exposed point. Count across several
  // tiles so a single stair in the raster outline cannot decide the profile.
  function exposure(map,x,y){
    if(x<4||y<4||x>=map.w-4||y>=map.h-4)return 4;
    const i=y*map.w+x,n=3*map.w;
    let count=0;
    for(const off of [-n-3,-n,-n+3,-4,4,n-3,n,n+3])if(map.t[i+off]===4)count++;
    return count;
  }

  function material(map,x,y,wet){
    const i=y*map.w+x,r=map.reg[i],salt=map.b[wet]===0;
    const rock=map.t[i]===9||map.b[i]===11;
    // Long continuous reaches, independent of chunk, load order and camera.
    const bend=Math.sin(x*.053+y*.036)+.72*Math.sin(y*.094-x*.033);
    if(salt){
      const open=exposure(map,x,y);
      if(rock||open>=5&&(r>=6||bend>.46)||open>=4&&r!==2&&bend>1.32)return cliff;
      if(r===5)return basalt;
      if(r===2)return bend<.7?marsh:sand;
      return r>=6||r===4||bend< -1.42?gravel:sand;
    }
    if(!map.freshwater.has(wet))return r===2||r===8?marsh:rock?gravel:turf;
    const p=map.hydrology.profileAt(wet%map.w,Math.floor(wet/map.w));
    if(!p)return turf;
    if(p.kind==='stream'||p.kind==='pool')return p.kind==='pool'?marsh:r===7?gravel:turf;
    if(p.cover==='reed'||p.cover==='weed'||p.substrate==='soft-silt')return marsh;
    if(p.habitat==='river-riffle'||p.habitat==='gravel-inflow')return gravel;
    // A low shingle beach around the west lake and the inside of a river
    // bend can carry a shelf even when nearby rock faces go straight down.
    if(p.habitat==='lake-rock'&&map.b[i]===9)return gravel;
    const open=exposure(map,x,y);
    if(rock||open>=5&&bend>.5&&(p.substrate==='rock'||p.habitat==='north-lake')||
        p.habitat==='river-run'&&open>=3&&open<=4&&bend>1.1)return cliff;
    if(p.habitat==='river-run'&&open>=5)return gravel;
    if(p.substrate==='rock'||p.habitat==='north-lake'||p.habitat==='cold-inflow'||bend<.05)return gravel;
    return turf;
  }

  const tint=[0,244,201,147,42,9];

  // A few existing fishing banks overlook tiny reed pockets or volcanic
  // shingle. Only sound them after the normal deeper, same-bank search fails.
  // Fit a connected, still-wadeable refuge without digging a swimming hole.
  function shelter(map,x,y,kind){
    if(kind!=='pond'&&kind!=='sea')return false;
    const {w,waterBed:bed,shoreField:field}=map,i=y*w+x;
    const old=bed[i],level=old&7;
    if(!level||level>3||map.t[i]!==4||map.o[i])return false;
    const adjacent=[];
    for(const j of [i-1,i+1,i-w,i+w]){
      if(!bed[j]||map.t[j]!==4||map.o[j]||map.b[j]!==map.b[i]||
          map.freshwater.has(i)!==map.freshwater.has(j))continue;
      adjacent.push(j);
    }
    if(kind==='sea'){
      if(!adjacent.some(j=>(bed[j]&7)>=4))return false;
      bed[i]=gravel*8+3;
    }else{
      if(!adjacent.length)return false;
      bed[i]=marsh*8+3;
      for(const j of adjacent)if((bed[j]&7)===1){
        const depth=adjacent.length===1?3:2;
        bed[j]=marsh*8+depth;
        field[j]=tint[depth];
      }
    }
    field[i]=tint[3];
    return true;
  }

  function fitBed(map,near,field){
    const {w,t,b,hydrology}=map;
    // During the stencil pass near stores the nearest bank's material.
    // Reuse it for the packed result after fitting instead of retaining
    // another full-map distance raster.
    for(let i=0;i<t.length;i++){
      if(t[i]!==4||(!near[i]&&b[i]!==12))continue;
      if(map.pal[b[i]]?.liquid==='lava'||map.bridgeWater?.has(i)||
          map.regionalWaterUnder?.has(i)||map.harbourHullWater?.has(i)){
        near[i]=0;
        continue;
      }
      const coverage=field[i];
      const p=b[i]===12&&map.freshwater.has(i)?hydrology.profileAt(i%w,Math.floor(i/w)):null;
      const ford=map.roadFordCells?.has(i);
      let bank=near[i],level=0;
      if(ford||p?.kind==='stream'||p?.kind==='pool'){
        bank=ford?gravel:p.kind==='pool'?marsh:bank||turf;
        level=ford?2:p.kind==='pool'?3:coverage>200?1:2;
      }else if(bank){
        // Coverage is a smooth Euclidean distance from the closest natural
        // edge. Submerged shelves can be wider than the visible dry slope.
        const edge=bank===marsh?55:bank===turf?119:bank===basalt?153:104;
        if(bank===cliff)level=coverage>100?4:5;
        else if(coverage>=edge)level=coverage>216?1:coverage>165?2:3;
        else level=coverage>18?4:5;
      }else continue;
      // A quay close to a fixed span can spread the bank stencil across
      // the navigable run. Continue the surveyed deep lane through the lip.
      const spans=map.steppedBridgeWater;
      if(level<4&&!ford&&p?.bank>2&&p.kind!=='stream'&&p.kind!=='pool'&&spans&&
          (spans.has(i-1)||spans.has(i+1)||spans.has(i-w)||spans.has(i+w)))level=4;
      near[i]=(bank<<3)|level;
      // Keep the dark seam on the swimming side even under a sloping ledge.
      field[i]=tint[level];
    }
    map.waterBed=near;
  }

  function layers(map,wantNear=true,wantField=true,fit=false){
    const {w,h}=map;
    const near=wantNear?new Uint8Array(w*h):null,field=wantField?new Uint8Array(w*h):null;
    const inlandBanks=map.freshwater&&wantNear&&wantField?new Set():null;
    coast(map,(x,y,edges)=>{
      if(inlandBanks&&edges.some(([dx,dy])=>{
        const i=(y+dy)*w+x+dx,b=map.b[i];
        return b!==0&&map.pal[b]?.liquid!=='lava';
      }))inlandBanks.add(y*w+x);
      if(near&&!fit)for(let yy=Math.max(0,y-2);yy<=Math.min(h-1,y+2);yy++){
        for(let xx=Math.max(0,x-2);xx<=Math.min(w-1,x+2);xx++){
          const i=yy*w+xx;
          if(surfaceWater(map,i))near[i]=1;
        }
      }
      if(field)for(const edge of edges){
        const stencil=shoreStencils[coastDirections.indexOf(edge)];
        const type=fit?material(map,x,y,(y+edge[1])*w+x+edge[0]):0;
        for(const [dx,dy,opacity] of stencil){
          const xx=x+dx,yy=y+dy;
          if(xx<0||xx>=w||yy<0||yy>=h)continue;
          const i=yy*w+xx;
          if(opacity>field[i]){
            field[i]=opacity;
            if(fit&&map.t[i]===4)near[i]=type;
          }
        }
      }
    },fit);
    if(fit)fitBed(map,near,field);
    return {near,field,inlandBanks};
  }
  // Grade is measured relative to the dry walking surface, in metres.
  // Use scene tile centres and interpolate both axes on diagonal approaches.
  // The open basin has a common level beyond the cut, independent of depth.
  function gradeAt(map,x,y){
    const bed=map.waterBed;
    if(!bed)return 0;
    const x0=Math.floor(x),y0=Math.floor(y),i=y0*map.w+x0;
    const j=i+map.w;
    if(!(bed[i]|bed[i+1]|bed[j]|bed[j+1])&&map.t[Math.round(y)*map.w+Math.round(x)]!==4)return 0;
    const z=k=>{
      if(map.t[k]!==4||map.bridgeWater?.has(k)||map.regionalWaterUnder?.has(k)||
          map.pal[map.b[k]]?.liquid==='lava')return 0;
      const code=bed[k];
      if(!code)return map.shoreField[k]||map.harbourHullWater?.has(k)?0:-.6;
      const level=code&7;
      if(level===5)return -.6;
      const d=drop(code);
      return level===4&&d<1?-(d+.6)/2:-d;
    };
    const dx=x-x0,dy=y-y0;
    return (z(i)*(1-dx)+z(i+1)*dx)*(1-dy)+(z(j)*(1-dx)+z(j+1)*dx)*dy;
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

  return { layers, drop, gradeAt, shelter, shallows, shoreField, sample, shoreFreshness, fishingPool, surfaceWater, deckShadow, roadSpans };
})();
if (typeof module !== 'undefined') module.exports = WaterDepth;
