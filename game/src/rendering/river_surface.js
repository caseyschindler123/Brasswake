// Visual water layers use final collision and water profiles. They do not
// change current in the boat controller or add fishing targets.
const RiverSurface=(()=>{
  function axes(points){
    let start=0;
    return points.slice(1).map(([x1,y1],i)=>{
      const [x,y]=points[i],length=Math.hypot(x1-x,y1-y);
      const section={x,y,length,start,dx:(x1-x)/length,dy:(y1-y)/length};
      start+=length;
      return section;
    });
  }
  function closest(sections,x,y){
    let best;
    for(const section of sections){
      const {x:u,y:v,dx,dy,length,start}=section;
      const along=Math.max(0,Math.min(length,(x-u)*dx+(y-v)*dy));
      const a=u+along*dx,b=v+along*dy;
      const distance=Math.hypot(x-a,y-b);
      if(!best||distance<best.distance)best={x:a,y:b,dx,dy,distance,along:start+along,
        lateral:(x-a)*-dy+(y-b)*dx};
    }
    return best;
  }
  function bounds(points,pad){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    return [Math.floor(Math.min(...xs)-pad),Math.floor(Math.min(...ys)-pad),
      Math.ceil(Math.max(...xs)+pad),Math.ceil(Math.max(...ys)+pad)];
  }
  function water(map,x,y){
    const u=Math.floor(x),v=Math.floor(y),i=v*map.w+u;
    return u>=0&&u<map.w&&v>=0&&v<map.h&&map.t[i]===4&&
      !map.bridgeWater?.has(i)&&!map.regionalWaterUnder?.has(i)&&!map.harbourHullWater?.has(i);
  }
  function sampleBox(map,box,visit){
    const [x0,y0,x1,y1]=box;
    for(let y=Math.max(0,y0);y<Math.min(map.h,y1);y++)for(let x=Math.max(0,x0);x<Math.min(map.w,x1);x++)
      if(water(map,x,y))visit(x+.5,y+.5,y*map.w+x);
  }
  function plume(map,delta,silt){
    const sections=axes(delta.plume),total=sections.at(-1).start+sections.at(-1).length;
    const box=bounds(delta.plume,delta.spread);
    sampleBox(map,box,(x,y,i)=>{
      if(map.b[i]!==0&&!map.freshwater.has(i))return;
      const {along,lateral,distance}=closest(sections,x,y),progress=along/total;
      if(progress<=0||progress>=1)return;
      const width=2+delta.spread*(progress*.85);
      const drift=Math.sin(along*.31)*.65+Math.sin(along*.66+.8)*.28;
      const a=(lateral+width*.23+drift)/(width*.55),b=(lateral-width*.23+drift)/(width*.44);
      const left=Math.exp(-a*a),right=Math.exp(-b*b);
      const edge=Math.max(0,1-distance/(width*1.25));
      const fade=Math.sin(Math.PI*progress)**.75*(1-progress*.56);
      const alpha=Math.round(108*fade*edge*(left*.67+right*.56));
      if(alpha)silt.set(i,Math.max(silt.get(i)||0,alpha));
    });
    return box;
  }
  function registerCurrent(map,site,profileAt,currents,rough){
    const sections=axes(site.line);
    const same=(x,y)=>{
      if(!water(map,x,y)||!map.freshwater.has(Math.floor(y)*map.w+Math.floor(x)))return false;
      return profileAt(Math.floor(x),Math.floor(y))?.name===site.reach+
        (site.reach==='Four Fords'?' Outlet':' Inflow');
    };
    const box=bounds(site.line,site.width*.65),laneWidths=new Map();
    const last=sections.at(-1),reachLength=last.start+last.length;
    sampleBox(map,box,(x,y,i)=>{
      if(!same(x,y))return;
      const from=closest(sections,x,y);
      if(from.distance>site.width*.45||!same(from.x,from.y))return;
      if(from.along<=0||from.along>=reachLength)return;
      let foamStrength=0;
      if(rough){
        const lane=Math.round(from.along);
        let span=laneWidths.get(lane);
        if(span===undefined){
          span=0;
          for(const side of [-1,1]){
            for(let step=.5;step<=site.width;step+=.5){
              if(!water(map,from.x-from.dy*step*side,from.y+from.dx*step*side))break;
              span+=.5;
            }
          }
          laneWidths.set(lane,span);
        }
        if(span<4||span>site.width) return;
        const end=Math.min(1,from.along/7,(reachLength-from.along)/11);
        const center=Math.max(0,1-(from.distance/(site.width*.45))**2);
        foamStrength=end*end*(3-2*end)*center;
      }
      currents.set(i,{dx:from.dx,dy:from.dy,rough,foamStrength});
    });
    return box;
  }
  function prepare(map,atlas,profileAt){
    const silt=new Map(),currents=new Map(),waves=new Map();
    const plumeBoxes=atlas.riverDeltas.map(delta=>plume(map,delta,silt));
    const waveBoxes=atlas.riverDeltas.map(delta=>bounds(delta.plume,delta.spread+5));
    for(const [x0,y0,x1,y1] of waveBoxes){
      for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
        let fresh=0,total=0;
        for(let v=y-4;v<=y+4;v++)for(let u=x-4;u<=x+4;u++){
          if(!water(map,u,v))continue;
          const weight=(5-Math.abs(u-x))*(5-Math.abs(v-y));
          total+=weight;
          if(map.b[v*map.w+u]===12)fresh+=weight;
        }
        // A dry stencil cell borrows the nearby wave palette. The dry
        // material is painted over it using the normal shoreline mask.
        if(total)waves.set(y*map.w+x,fresh/total);
      }
    }
    if(!map.hydrology){
      for(const bar of atlas.riverBars)registerCurrent(map,bar,profileAt,currents,false);
      for(const rapid of atlas.riverRapids)registerCurrent(map,rapid,profileAt,currents,true);
    }
    const bars=new Set();
    for(const cells of map.riverSandbars?.values()??[]){
      for(const i of cells)bars.add(i);
    }
    const supports=new Set();
    for(const bridge of map.raisedBridges??[]){
      if(!bridge.supports)continue;
      for(const [i,,wet] of bridge.steps){
        if(wet&&map.bridgeWater?.get(i)===bridge.supports.foot-bridge.supports.depth)supports.add(i);
      }
    }
    return {silt,plumeBoxes,waves,waveBoxes,currents,supports,bars};
  }
  const lakeWater=Object.freeze({kind:'lake',reach:'Central Lake',downstream:[0,0],riverboatOnly:false});
  const seaWater=Object.freeze({kind:'sea',reach:null,downstream:[0,0],riverboatOnly:false});
  function navigation(map,atlas,profileAt){
    const result=new Map(),stations=new Map(),lines=new Map();
    for(const [reach,points] of atlas.rivers)lines.set(reach,axes(points));
    lines.set('Four Fords',[...lines.get('Four Fords'),...axes(atlas.tributary),
      ...axes(atlas.tallyport),...axes(atlas.estuary)]);
    for(const delta of atlas.riverDeltas){
      const [entry]=axes(delta.seam);
      stations.set(delta.reach,{entry,plume:axes(delta.plume)});
    }
    const reachByName=new Map([
      ['Kell Inflow','Kell'],['Kell Delta','Kell'],
      ['Haverly Inflow','Haverly'],['Haverly Delta','Haverly'],
      ['Four Fords Outlet','Four Fords'],['Tallyport River','Four Fords'],['Tallyport Estuary','Four Fords'],
    ]);
    for(const i of map.freshwater){
      if(map.t[i]!==4&&!map.bridgeWater?.has(i))continue;
      const x=i%map.w,y=Math.floor(i/map.w),profile=profileAt(x,y);
      if(!profile)continue;
      if(profile.name===lakeWater.reach){result.set(i,lakeWater);continue;}
      const reach=reachByName.get(profile.name),station=stations.get(reach);
      if(!station)continue;
      const {entry,plume:outlet}=station;
      const from=closest(lines.get(reach),x+.5,y+.5);
      const nearSea=(x+.5-entry.x)*entry.dx+(y+.5-entry.y)*entry.dy>=0&&
        Math.hypot(x+.5-entry.x,y+.5-entry.y)<62;
      const mouth=nearSea||atlas.riverDeltas.some(delta=>delta.name===profile.name);
      const {dx,dy}=mouth?closest(outlet,x+.5,y+.5):from;
      result.set(i,{kind:mouth?'mouth':'river',reach,
        downstream:[dx,dy],riverboatOnly:!mouth});
    }
    for(const [i,flow] of result){
      if(!flow.riverboatOnly)continue;
      const nearby=[i-1,i+1,i-map.w,i+map.w].map(cell=>result.get(cell)?.kind);
      if(nearby.includes('lake'))flow.transition='lake';
      else if(nearby.includes('mouth'))flow.transition='mouth';
    }
    return result;
  }
  function waterway(map,x,y){
    const u=Math.floor(x),v=Math.floor(y);
    if(u<0||v<0||u>=map.w||v>=map.h)return null;
    const i=v*map.w+u;
    if(map.t[i]!==4&&!map.bridgeWater?.has(i))return null;
    return map.riverNavigation?.get(i)||(map.b[i]===0?seaWater:null);
  }
  function sample(values,w,x,y,fallback){
    const x0=Math.floor(x-.5),y0=Math.floor(y-.5),u=x-.5-x0,v=y-.5-y0;
    const i=y0*w+x0,a=values.get(i),b=values.get(i+1),c=values.get(i+w),d=values.get(i+w+1);
    if(a===undefined&&b===undefined&&c===undefined&&d===undefined)return fallback;
    const edge=fallback??a??b??c??d;
    const north=(a??edge)*(1-u)+(b??edge)*u;
    const south=(c??edge)*(1-u)+(d??edge)*u;
    return north*(1-v)+south*v;
  }
  const siltAlpha=(map,x,y)=>water(map,x,y)?sample(map.riverSurface.silt,map.w,x,y,0):0;
  const waveMix=(map,x,y)=>sample(map.riverSurface.waves,map.w,x,y,undefined);
  // Water rasters are world-aligned. No camera position enters the masks,
  // texture coordinates or debris simulation.
  const span=8, resolution=5, size=span*resolution+2, halo=span+4, margin=2;
  const maxChunks=90, maxMasksPerFrame=8, maxUpdatesPerFrame=8, maxDebris=24;
  const updateMs=1000/12, period=64, wrap=period-1;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
  const edgeWeight=p=>p===0||p===size-1 ? .25 : p===1||p===size-2 ? .75 : 1;
  const reducedPreference=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
  function stats(map) {
    const motion=map.riverSurface?.motion;
    if(!motion)return null;
    // Excludes browser-specific overhead and fixed-size object records.
    let bytes=motion.chunks.size*halo*2+(motion.atlas?3*period*period:0)+(motion.raster?size*size*4:0);
    for(const chunk of motion.chunks.values()){
      if(chunk.field)bytes+=size*size*10;
      if(chunk.canvas)bytes+=size*size*4;
    }
    return {...motion.stats,chunks:motion.chunks.size,bytes,particles:motion.particles.length};
  }
  function state() {
    return {chunks:new Map(), particles:[], cursor:0, tick:-1, atlas:null, raster:null,
      stats:{misses:0,evictions:0,updates:0,maxUpdates:0}};
  }
  function atlas(hash) {
    // Three periodic textures share the same world coordinates. The crest
    // and foam layers occupy a progressively smaller fraction of the water.
    const textures=Array.from({length:3},()=>new Uint8Array(period*period));
    for(let y=0;y<period;y++)for(let x=0;x<period;x++){
      const a=x*Math.PI*2/period,b=y*Math.PI*2/period;
      const ripple=(Math.sin(9*a+5*b+.9*Math.sin(3*a-2*b))+Math.sin(5*a-8*b+.8*Math.sin(2*a+b)))*.5;
      const crest=Math.sin(11*a+8*b+Math.sin(2*a-3*b));
      const breakup=.6*Math.sin(7*a-5*b)+.4*Math.sin(9*a+2*b);
      const fleck=smooth((crest-.35)/.62)*smooth((breakup+.20)/.78);
      const i=y*period+x;
      textures[0][i]=Math.round(44*smooth((ripple+.20)/1.1));
      textures[1][i]=Math.round(142*fleck);
      textures[2][i]=Math.round(255*fleck*(.36+.64*hash(x,y,39)));
    }
    return textures;
  }
  const hydrology=map=>map.hydrology&&typeof Hydrology!=='undefined'?Hydrology:null;
  function liquid(map,x,y,hydro) {
    const u=Math.floor(x),v=Math.floor(y);
    if(u<0||u>=map.w||v<0||v>=map.h)return false;
    const i=v*map.w+u;
    // The market leaves are painted above the channel and may move every
    // frame. Cache the underlying water at every leaf angle.
    const underLeaves=map.marketDrawbridge?.cells.has(i)&&map.bridgeWater?.has(i);
    return (underLeaves||water(map,x,y))&&!map.waterRockCells?.has(i)&&!map.waterSupportCells?.has(i)&&
      map.pal?.[map.b[i]]?.liquid!=='lava'&&hydro?.iceAt(map,x,y)!=='stable';
  }
  function vector(map,x,y,out,hydro) {
    if(hydro)return hydro.currentAt(map,x,y,out);
    const old=map.riverSurface?.currents.get(Math.floor(y)*map.w+Math.floor(x));
    const flow=waterway(map,x,y)?.downstream;
    const speed=old?.rough ? .42+1.38*old.foamStrength : .42;
    out.x=speed*(old?.dx??flow?.[0]??0);
    out.y=speed*(old?.dy??flow?.[1]??0);
    return out;
  }
  function iceRows(map,x,y,hydro,previous) {
    const rows=new Uint16Array(halo);
    for(let v=0;v<halo;v++)for(let u=0;u<halo;u++){
      if(hydro.iceAt(map,x+u-margin,y+v-margin)==='stable')rows[v]|=1<<u;
    }
    return previous?.every((row,i)=>row===rows[i])?previous:rows;
  }
  function obstruction(map,x,y) {
    if(x<0||x>=map.w||y<0||y>=map.h)return false;
    const i=y*map.w+x;
    return !!(map.waterSupportCells?.has(i)||map.riverSurface.supports?.has(i)||
      map.waterRockCells?.has(i)||map.riverSurface.bars?.has(i));
  }
  function splitWake(map,x,y,vx,vy,speed,out) {
    const ux=vx/speed,uy=vy/speed;
    const upstreamX=x-ux,upstreamY=y-uy;
    const left=obstruction(map,Math.floor(upstreamX-uy*.65),Math.floor(upstreamY+ux*.65));
    const right=obstruction(map,Math.floor(upstreamX+uy*.65),Math.floor(upstreamY-ux*.65));
    const center=obstruction(map,Math.floor(upstreamX),Math.floor(upstreamY));
    const spread=(right-left)*.33*speed;
    const lee=center ? .62 : 1;
    out.x=vx*lee-uy*spread;
    out.y=vy*lee+ux*spread;
    return left!==right ? .22 : center ? .08 : 0;
  }
  function field(map,x,y,hydro) {
    const open=new Uint8Array(halo*halo);
    const vx=new Float32Array(open.length),vy=new Float32Array(open.length);
    const disturbance=new Float32Array(open.length);
    const out={x:0,y:0},surfaceSample={};
    let wet=false, cadence=6;
    for(let v=0;v<halo;v++)for(let u=0;u<halo;u++){
      const wx=x+u-margin+.5,wy=y+v-margin+.5,i=v*halo+u;
      if(!liquid(map,wx,wy,hydro))continue;
      open[i]=1;
      if(u>=margin&&v>=margin&&u<span+margin&&v<span+margin)wet=true;
      vector(map,wx,wy,out,hydro);
      const speed=Math.hypot(out.x,out.y);
      // Select more of the existing riffle and foam sheet in open swell.
      // This changes neither physical drift nor the calm refresh cadence.
      if(!speed&&map.hydrology?.swell){
        const band=hydro?.exposure?.(map,wx-.5,wy-.5)??0;
        if(band>=2)disturbance[i]=band===2?.12:band===3?.36:.62;
      }
      if(speed>.85)cadence=1;
      else if(speed>.16)cadence=Math.min(cadence,3);
      if(speed>.15){
        // Wake deflection affects texture only. Debris samples physical
        // current directly, just as the boat controller does.
        disturbance[i]=splitWake(map,wx,wy,out.x,out.y,speed,out);
        if(hydro&&speed>1.2&&hydro.sample(map,wx,wy,surfaceSample).hazard==='rapids')
          disturbance[i]+=.14;
      }
      vx[i]=out.x;vy[i]=out.y;
    }
    if(!wet)return null;
    const alpha=new Uint8Array(size*size);
    const dx=new Float32Array(alpha.length),dy=new Float32Array(alpha.length);
    const strength=new Uint8Array(alpha.length);
    for(let v=0;v<size;v++)for(let u=0;u<size;u++){
      const x=(u-.5)/resolution,y=(v-.5)/resolution;
      const tx=Math.floor(x),ty=Math.floor(y),cell=(ty+margin)*halo+tx+margin;
      if(!open[cell])continue;
      const ax=x-tx,ay=y-ty,i=v*size+u;
      const drain=Math.min(open[cell-1]?1:ax,open[cell+1]?1:1-ax,
        open[cell-halo]?1:ay,open[cell+halo]?1:1-ay);
      // Adjacent rasters share two texels. Their complementary alpha
      // weights soften both subpixel filtering and staggered animation.
      alpha[i]=Math.round(255*smooth((drain-.10)/.78)*edgeWeight(u)*edgeWeight(v));
      // Interpolate across tile centers even when the water identity changes.
      // Sample open neighbors only so a dry cell cannot reverse bank motion.
      const sx=ax<.5?-1:1,sy=ay<.5?-halo:halo;
      const wx=Math.abs(ax-.5),wy=Math.abs(ay-.5);
      let sum=0,rough=0;
      for(let k=0;k<4;k++){
        const near=cell+(k&1?sx:0)+(k&2?sy:0);
        if(!open[near])continue;
        const weight=(k&1?wx:1-wx)*(k&2?wy:1-wy);
        dx[i]+=vx[near]*weight;dy[i]+=vy[near]*weight;
        rough+=disturbance[near]*weight;sum+=weight;
      }
      dx[i]/=sum;dy[i]/=sum;
      strength[i]=Math.round(255*Math.min(1,rough/sum+smooth((Math.hypot(dx[i],dy[i])-.45)/1.3)));
    }
    return {alpha,dx,dy,strength,cadence};
  }
  function invalidate(map,x0,y0,x1,y1) {
    const motion=map.riverSurface?.motion;
    if(!motion)return;
    for(const [key,chunk] of motion.chunks){
      if(chunk.x<=x1+margin&&chunk.y<=y1+margin&&chunk.x+span+margin>x0&&chunk.y+span+margin>y0)
        discard(motion,key,chunk);
    }
  }
  function discard(motion,key,chunk) {
    motion.chunks.delete(key);
    if(chunk.canvas){chunk.canvas.width=0;chunk.canvas.height=0;}
  }
  function rasterize(motion,chunk,tick,light,reduced,hash) {
    motion.atlas??=atlas(hash);
    if(!chunk.canvas){
      chunk.canvas=document.createElement('canvas');
      chunk.canvas.width=chunk.canvas.height=size;
      chunk.context=chunk.canvas.getContext('2d');
    }
    const image=motion.raster??=chunk.context.createImageData(size,size);
    const data=image.data,{alpha,dx,dy,strength}=chunk.field;
    const [calm,riffles,foam]=motion.atlas;
    const age=reduced?0:(tick%96)*updateMs/1000, blend=smooth((age-5)/3);
    for(let v=0,i=0;v<size;v++)for(let u=0;u<size;u++,i++){
      if(!alpha[i]){data[i*4+3]=0;continue;}
      const px=chunk.x*resolution+u-1,py=chunk.y*resolution+v-1;
      const fast=strength[i]/255, flowing=Math.abs(dx[i])+Math.abs(dy[i])>.025;
      const sx=(flowing?dx[i]:.12)*resolution,sy=(flowing?dy[i]:.07)*resolution;
      const a=((Math.floor(py-age*sy)&wrap)*period)+(Math.floor(px-age*sx)&wrap);
      let value=calm[a]+riffles[a]*fast+(reduced?0:foam[a]*fast*fast);
      if(blend){
        const b=((Math.floor(py-(age-8)*sy)&wrap)*period)+(Math.floor(px-(age-8)*sx)&wrap);
        value+=(calm[b]+riffles[b]*fast+(reduced?0:foam[b]*fast*fast)-value)*blend;
      }
      const at=i*4;
      data[at]=189+fast*42;data[at+1]=224+fast*23;data[at+2]=218+fast*23;
      data[at+3]=Math.min(165,value*(.39+.40*fast)*alpha[i]/255*light);
    }
    chunk.context.putImageData(image,0,0);
    chunk.tick=tick;chunk.light=light;chunk.reduced=reduced;
  }
  function advanceDebris(motion,map,tick,x0,y0,x1,y1,hydro,hash) {
    const previous=motion.tick;
    if(tick===previous)return;
    const elapsed=(tick-previous)*updateMs/1000;
    const out={x:0,y:0};
    const step=elapsed<=.25?elapsed:0;
    for(let i=motion.particles.length-1;i>=0;i--){
      const p=motion.particles[i];
      vector(map,p.x,p.y,out,hydro);
      p.vx=out.x;p.vy=out.y;
      p.x+=out.x*step;p.y+=out.y*step;
      if(tick-p.born>=72||elapsed>.25||p.x<x0-2||p.y<y0-2||p.x>x1+2||p.y>y1+2||
        !liquid(map,p.x,p.y,hydro))motion.particles.splice(i,1);
    }
    // One candidate per update. Advect surviving leaves with the same
    // world velocities as hulls. Fade them in and out over their lifetime.
    if(tick%4||motion.particles.length>=maxDebris)return;
    const x=x0+hash(tick,0,834)*(x1-x0+1),y=y0+hash(tick,0,935)*(y1-y0+1);
    if(!liquid(map,x,y,hydro))return;
    vector(map,x,y,out,hydro);
    if(Math.abs(out.x)+Math.abs(out.y)<.12)return;
    motion.particles.push({x,y,vx:out.x,vy:out.y,born:tick,leaf:hash(tick,1,4)>.4});
  }
  function paint(g,map,x0,y0,x1,y1,ox,oy,time,tile,hash,settings,night=0,surface=null) {
    if(!map.riverSurface)return;
    const motion=map.riverSurface.motion??=state();
    const hydro=hydrology(map),revision=map.hydrology?.iceRevision??0;
    const reduced=!!(settings?.reducedEffects||settings?.quality==='low'||reducedPreference?.matches);
    const tick=Math.floor(time/updateMs);
    const light=1-Math.round(night*4)*.06;
    let masks=0,updates=0;
    g.save();
    g.imageSmoothingEnabled=true;
    const left=Math.floor(x0/span)*span, top=Math.floor(y0/span)*span;
    const columns=1+Math.floor((x1-left)/span), rows=1+Math.floor((y1-top)/span);
    const count=columns*rows, start=motion.cursor%count;
    for(let j=0;j<count;j++){
      const cursor=(start+j)%count;
      const x=left+cursor%columns*span,y=top+Math.floor(cursor/columns)*span;
      // Include the ripple raster's extra pixel on every edge.
      if(surface&&!surface.intersects(x-1,y-1,span+2))continue;
      const key=y*map.w+x;
      let chunk=motion.chunks.get(key);
      if(chunk&&chunk.revision!==revision){
        const rows=hydro?iceRows(map,x,y,hydro,chunk.ice):null;
        if(rows!==chunk.ice){discard(motion,key,chunk);chunk=null;}
        else chunk.revision=revision;
      }
      if(!chunk){
        if(masks>=maxMasksPerFrame)continue;
        masks++;
        const material=field(map,x,y,hydro);
        chunk={x,y,field:material,revision,ice:hydro?iceRows(map,x,y,hydro):null};
        motion.stats.misses++;
      }else motion.chunks.delete(key);
      motion.chunks.set(key,chunk);
      if(!chunk.field)continue;
      // Calm ripples move less than a raster pixel between these refreshes.
      // Keep one common phase per cadence, including across chunk boundaries.
      const {cadence}=chunk.field;
      const renderTick=reduced?0:tick-tick%cadence;
      if(updates<maxUpdatesPerFrame&&(renderTick!==chunk.tick||chunk.reduced!==reduced||chunk.light!==light)){
        rasterize(motion,chunk,renderTick,light,reduced,hash);updates++;
        if(updates===maxUpdatesPerFrame)motion.cursor=cursor+1;
      }
      if(chunk.canvas){
        const pixel=tile/resolution;
        g.drawImage(chunk.canvas,x*tile-ox-pixel,y*tile-oy-pixel,size*pixel,size*pixel);
      }
    }
    while(motion.chunks.size>maxChunks){
      const [key,chunk]=motion.chunks.entries().next().value;
      discard(motion,key,chunk);motion.stats.evictions++;
    }
    if(reduced)motion.particles.length=0;
    else{
      advanceDebris(motion,map,tick,x0,y0,x1,y1,hydro,hash);
      for(const p of motion.particles){
        const life=tick-p.born;
        g.globalAlpha=.7*Math.min(1,life/8,(72-life)/12)*light;
        g.fillStyle=p.leaf?'#b0a161':'#73634b';
        g.fillRect(p.x*tile-ox,p.y*tile-oy,p.leaf?3:4,p.leaf?2:1);
      }
    }
    g.restore();
    motion.tick=tick;
    motion.stats.updates+=updates;
    motion.stats.maxUpdates=Math.max(motion.stats.maxUpdates,updates);
  }
  return {prepare,navigation,waterway,siltAlpha,waveMix,paint,invalidate,stats};
})();
if(typeof module!=='undefined')module.exports=RiverSurface;
