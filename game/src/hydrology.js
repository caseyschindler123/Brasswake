const Hydrology = (() => {
  const passages=typeof WaterPassages==='undefined'?require('./world/water_passages'):WaterPassages;
  const geography=()=>typeof Geography==='undefined'?require('./geography'):Geography;
  const cell=(map,x,y)=>{
    x=Math.floor(x); y=Math.floor(y);
    return x>=0&&y>=0&&x<map.w&&y<map.h?y*map.w+x:-1;
  };
  const open='open', stable='stable', hole='hole';
  const iceAt=(map,x,y)=>map.hydrology?.ice?.get(cell(map,x,y))||open;
  // All surveyed legacy IDs are retained in this revision. Keep explicit
  // entries here if a later atlas edit retires one of those waters.
  const successors=new Map();
  const successor=id=>successors.get(id)??id;
  const names={
    'Central Lake':'lake',
    'Kell Inflow':'kell','Kell Delta':'kell',
    'Haverly Inflow':'haverly','Haverly Delta':'haverly',
    'Four Fords Outlet':'four-fords','Tallyport River':'tallyport','Tallyport Estuary':'estuary',
  };

  function lineIndex(points) {
    const segments=[], buckets=new Map(), size=16;
    let station=0;
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[nx,ny]=points[i];
      const dx=nx-x,dy=ny-y,length=Math.hypot(dx,dy);
      if(!length)continue;
      const segment={x,y,dx,dy,length,station};
      segments.push(segment);
      station+=length;
      for(let row=Math.floor((Math.min(y,ny)-14)/size);row<=Math.floor((Math.max(y,ny)+14)/size);row++)
        for(let col=Math.floor((Math.min(x,nx)-14)/size);col<=Math.floor((Math.max(x,nx)+14)/size);col++){
          const index=row*512+col;
          if(!buckets.has(index))buckets.set(index,[]);
          buckets.get(index).push(segment);
        }
    }
    return {segments,buckets,length:station,size};
  }
  function nearest(line,x,y) {
    if(!line)return null;
    const {size}=line;
    const choices=line.buckets.get(Math.floor(y/size)*512+Math.floor(x/size))||line.segments;
    let best=Infinity,result=null;
    for(const s of choices){
      const t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(y-s.y)*s.dy)/(s.length*s.length)));
      const d=(x-s.x-t*s.dx)**2+(y-s.y-t*s.dy)**2;
      if(d>=best)continue;
      best=d;
      result={station:s.station+t*s.length,segment:s,t};
    }
    return result;
  }
  function along(line,station) {
    let low=0,high=line.segments.length-1;
    while(low<high){
      const mid=(low+high)>>1,s=line.segments[mid];
      if(station<=s.station+s.length)high=mid;
      else low=mid+1;
    }
    const s=line.segments[low],t=Math.max(0,Math.min(1,(station-s.station)/s.length));
    return [s.x+t*s.dx,s.y+t*s.dy];
  }
  const smooth=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);};

  function facts(map,x,y) {
    const i=cell(map,x,y);
    if(i<0)return null;
    const deck=!!(map.bridgeWater?.has(i)||map.regionalWaterUnder?.has(i));
    if(!deck&&map.t[i]!==4)return null;
    if(map.pal?.[map.b[i]]?.liquid==='lava')return {kind:'lava',deck:false};
    const profile=map.hydrology&&map.freshwater?.has(i)?
      map.hydrology.profileAt(Math.floor(x),Math.floor(y)):null;
    if(!profile){
      return {kind:map.b?.[i]===0?'sea':'pond',deck,bodyId:map.b?.[i]===0?'sea':null};
    }
    const key=profile.reachId||names[profile.name];
    const reach=map.hydrology.lines.get(key);
    const waterKind=profile.kind||(!reach?profile.habitat==='north-lake'||key==='lake'?'lake':'pond':'river');
    const coastal=map.hydrology.mouths.get(key);
    const mouth=key==='estuary'||profile.salinity==='brackish'||
      coastal&&(x-coastal.x)*coastal.dx+(y-coastal.y)*coastal.dy>=0&&Math.hypot(x-coastal.x,y-coastal.y)<62||
      key==='highwatch-trunk'&&y>=1368;
    return {...profile,kind:mouth?'mouth':waterKind,reachId:reach?key:null,deck};
  }

  // The bank faces away from the water along (dx,dy). The chord across
  // a bend points towards its inside. Compare it with the bank normal,
  // rather than assigning erosion by heading or by an arbitrary tile.
  function bankSite(map,x,y,dx,dy) {
    const p=facts(map,x,y);
    if(!p)return null;
    if(p.bodyId==='aldermoot-river')p.kind='river';
    if(p.kind!=='stream'&&p.kind!=='river')return p;
    if(p.kind==='stream'){
      p.narrow=true;
      for(let n=1;n<=4;n++){
        const i=cell(map,x-n*dx,y-n*dy);
        if(i<0||map.t[i]!==4)return p;
      }
      p.narrow=false;
    }
    const reach=map.hydrology?.lines.get(p.reachId);
    if(!reach?.segments.length)return p;
    const at=nearest(reach,x+.5,y+.5).station;
    const step=Math.min(p.kind==='stream'?6:13,at,reach.length-at);
    if(step<2)return p;
    const [u,v]=along(reach,at),[a,b]=along(reach,at-step),[c,d]=along(reach,at+step);
    const bend=((a+c-2*u)*dx+(b+d-2*v)*dy)/step;
    p.bend=bend<-.12?'outer':bend>.12?'inner':null;
    return p;
  }

  // A wide channel should sound no louder than a narrow one at the same
  // distance. Measure the nearest cell of each kind, including under bridges.
  function soundMix(map,x,y) {
    const radius=9, mix={stream:0,river:0,ocean:0};
    for(let j=Math.max(0,Math.ceil(y-radius));j<=Math.min(map.h-1,y+radius);j++){
      for(let i=Math.max(0,Math.ceil(x-radius));i<=Math.min(map.w-1,x+radius);i++){
        const distance=Math.hypot(i-x,j-y);
        if(distance>=radius)continue;
        const water=facts(map,i,j);
        if(!water||iceAt(map,i,j)==='stable')continue;
        const gain=smooth((radius-distance)/(radius-1));
        if(water.kind==='stream')mix.stream=Math.max(mix.stream,gain);
        else if(water.kind==='sea')mix.ocean=Math.max(mix.ocean,gain);
        // The navigation model also has a freshwater mouth at Central Lake.
        else if(water.kind==='mouth'&&water.salinity==='brackish'){
          mix.river=Math.max(mix.river,gain*Math.SQRT1_2);
          mix.ocean=Math.max(mix.ocean,gain*Math.SQRT1_2);
        }else if(water.kind==='river'||water.kind==='mouth'||water.bodyId==='aldermoot-river'){
          mix.river=Math.max(mix.river,gain);
        }
      }
    }
    // Bound the combined power at a confluence without amplifying distant water.
    const scale=Math.max(1,Math.hypot(mix.stream,mix.river,mix.ocean));
    for(const kind of Object.keys(mix))mix[kind]/=scale;
    return mix;
  }

  function poolAt(map,x,y){
    if(!map.hydrology?.lines||!map.freshwater?.has(cell(map,x,y)))return null;
    const water=facts(map,x,y),reach=map.hydrology.lines.get(water?.reachId);
    if(!reach?.pools||water.deck)return null;
    const at=nearest(reach,x+.5,y+.5)?.station;
    return reach.pools.find(p=>Math.abs(p.center-at)<=p.radius)||null;
  }
  // The launch restriction follows the fitted river, including the moving
  // water between crest and pool. Adjacent folds have their own stations.
  function insideGorge(map,x,y){
    if(!map.hydrology?.lines||!map.freshwater?.has(cell(map,x,y)))return false;
    const reach=map.hydrology.lines.get(facts(map,x,y)?.reachId);
    if(!reach?.gates)return false;
    const at=nearest(reach,Math.floor(x)+.5,Math.floor(y)+.5)?.station;
    return reach.gates.some(([a,b])=>at>a&&at<b);
  }
  function exposure(map,x,y){
    const i=cell(map,x,y);
    if(i<0||map.b[i]!==0||map.t[i]!==4||map.freshwater?.has(i)||!map.hydrology)return 0;
    return passages.band(map.hydrology.swell??=passages.seaChart(map),x,y);
  }
  function danger(map,x,y,hull){
    const v=currentAt(map,x+.5,y+.5);
    return passages.risk(hull,exposure(map,x,y),Math.hypot(v.x,v.y));
  }

  // Use absolute world positions and retain a single line identity across
  // bends so proximity to adjacent water does not select a different reach.
  function currentAt(map,x,y,out={}) {
    out.x=0; out.y=0;
    const water=facts(map,x,y),state=map.hydrology;
    if(!water||!state)return out;
    const {reachId}=water;
    const reach=state.lines.get(reachId);
    const sample=nearest(reach,x,y);
    if(!sample)return out;
    const {station}=sample;
    const tangent=Math.min(4,reach.length/4);
    if(!tangent)return out;
    const [ax,ay]=along(reach,station-tangent),[bx,by]=along(reach,station+tangent);
    const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy);
    if(!length)return out;
    let speed=water.kind==='pool'?.2:.42;
    if(water.kind==='river'||water.kind==='mouth'){
      const progress=station/reach.length;
      speed-=.22*(1-smooth(Math.abs(progress-.23)/.09));
      speed+=.33*(1-smooth(Math.abs(progress-.68)/.07));
    }
    if(reach.pools){
      for(const p of reach.pools){
        const distance=Math.abs(station-p.center);
        if(distance<p.radius+6){
          const calm=.11+.1*distance/p.radius;
          speed=Math.min(speed,calm+(speed-calm)*smooth((distance-p.radius)/6));
        }
      }
    }
    const rapids=state.rapids.get(reachId);
    if(rapids)for(const crest of rapids){
      const width=water.kind==='stream'?9:20;
      const distance=Math.abs(station-crest);
      if(distance<width)speed+=((water.kind==='stream'?1.38:1.8)-speed)*(1-smooth(distance/width));
    }
    if(reachId==='highwatch-trunk')speed*=1-smooth((station-reach.length+34)/34);
    if(reachId==='estuary')speed*=1-smooth((station-reach.length+28)/28);
    out.x=dx/length*speed;out.y=dy/length*speed;
    return out;
  }

  // For a loose hull only. Course points mark tile centres in pilot
  // coordinates. Use the same reach and keep the measured current speed.
  function drift(map,x,y,flow,short){
    const water=facts(map,x+.5,y+.5);
    const line=map.hydrology?.lines?.get(water?.reachId);
    if(!line?.segments.length)return;
    const {station}=nearest(line,x,y);
    // A stream fans out and loses its current inside a terminal pool.
    // Ease to rest there without pulling a paddler back from the far bank.
    if(water.kind==='pool'){
      const [a,b]=along(line,line.length);
      const dx=a-x,dy=b-y,d=Math.hypot(dx,dy);
      const k=dx*flow.x+dy*flow.y>0?Math.hypot(flow.x,flow.y)/Math.max(1,d):0;
      flow.x=dx*k;flow.y=dy*k;
      return;
    }
    const [u,v]=along(line,station+(short?1.15:2));
    const dx=u-x,dy=v-y,distance=Math.hypot(dx,dy);
    // Do not pull a boat back to the last point of a reach.
    if(distance<.2||dx*flow.x+dy*flow.y<=0)return;
    const k=Math.hypot(flow.x,flow.y)/distance;
    flow.x=dx*k;flow.y=dy*k;
  }

  function sample(map,x,y,out={}) {
    const water=facts(map,x,y),kind=water?.kind??'dry';
    const underlyingWater=kind!=='dry'&&kind!=='lava';
    const ice=iceAt(map,x,y);
    const velocity=map.hydrology?.scratch??{};
    if(water?.reachId)currentAt(map,x,y,velocity);
    const hazard=kind==='mouth'?'mouth':water?.reachId&&Math.hypot(velocity.x,velocity.y)>1.2?'rapids':null;
    const bed=underlyingWater?map.waterBed?.[cell(map,x,y)]&7:0;
    const shallow=kind==='stream'||(bed?bed<=3:water?.bank<=2);
    return Object.assign(out,{kind,bodyId:water?.bodyId??null,reachId:water?.reachId??null,
      poolId:water?.poolId??null,depth:underlyingWater?(shallow?'shallow':'deep'):'dry',
      bankDistance:water?.bank??null,hazard,deck:!!water?.deck,underlyingWater,ice,
      footing:water?.deck||ice===stable||kind==='dry'?'dry':kind==='lava'?'blocked':shallow?'wade':'swim'});
  }

  function navigationAt(map,x,y) {
    const i=cell(map,x,y);
    if(i<0)return null;
    if(!map.hydrology)return map.riverNavigation?.get(i)||null;
    if(map.hydrology.ice.has(i))return null;
    const channel=map.riverNavigation?.get(i);
    if(channel){
      const clearance=map.bridgeWater?.get(i)??Infinity;
      return clearance===channel.clearance?channel:{...channel,clearance};
    }
    return (map.t[i]===4&&map.b[i]===0&&map.pal?.[0]?.liquid!=='lava'?map.hydrology.sea:null);
  }

  function prepare(map,atlas,profileAt=geography().freshwaterAt) {
    const g=geography();
    const lines=new Map(atlas.rivers.map(([name,points])=>[name.toLowerCase().replaceAll(' ','-'),lineIndex(points)]));
    lines.set('tallyport',lineIndex(atlas.tallyport));
    lines.set('estuary',lineIndex(atlas.estuary));
    for(const part of [...g.northReaches,g.westTarnOutlet,...g.streamReaches]){
      const id=part.reachId||part.bodyId;
      lines.set(id,lineIndex(g.streamCourse(id)?.points||part.points));
    }
    const mouths=new Map(atlas.riverDeltas.map(delta=>{
      const [[x,y],[nx,ny]]=delta.seam;
      return [delta.id,{x,y,dx:nx-x,dy:ny-y}];
    }));
    const rapids=new Map();
    for(const rapid of atlas.riverRapids){
      const id=rapid.reach.toLowerCase().replaceAll(' ','-');
      const peak=rapid.line[Math.floor(rapid.line.length/2)];
      rapids.set(id,[nearest(lines.get(id),...peak).station]);
    }
    if(map.livingWaters){
      const channels=typeof LivingChannels==='undefined'?require('./world/living_channels'):LivingChannels;
      for(const {reach,upperBerth,lowerBerth} of channels.gorges){
        const line=lines.get(reach);
        if(!line?.segments.length)continue;
        const station=([x,y])=>nearest(line,x+.5,y+.5).station;
        const a=station(upperBerth),b=station(lowerBerth);
        // Preserve a short turning and landing notch at each end.
        (line.gates??=[]).push([Math.min(a,b)+4,Math.max(a,b)-4]);
      }
      for(const site of passages.sites){
        const line=lines.get(site.reach);
        if(!line?.segments.length)continue;
        const crest=nearest(line,site.x,site.y).station;
        const center=nearest(line,site.px,site.py).station;
        const peaks=rapids.get(site.reach)||[];
        if(!peaks.some(p=>Math.abs(crest-p)<6))peaks.push(crest);
        rapids.set(site.reach,peaks);
        const radius=Math.max(2,Math.min(site.length/2,Math.abs(crest-center)-(site.reach.startsWith('stream-')?7:14)));
        const waterTile=station=>{
          const [x,y]=along(line,station);
          let best=Infinity,at;
          for(let v=Math.round(y)-3;v<=Math.round(y)+3;v++)for(let u=Math.round(x)-3;u<=Math.round(x)+3;u++){
            const d=(u+.5-x)**2+(v+.5-y)**2;
            if(d>=best||map.t[cell(map,u,v)]!==4||map.bridgeWater?.has(cell(map,u,v)))continue;
            const f=profileAt(u,v);
            if((f?.reachId||names[f?.name])===site.reach){at=[u,v];best=d;}
          }
          return at||[x,y];
        };
        const [x,y]=waterTile(center),[cx,cy]=waterTile(crest);
        (line.pools??=[]).push({...site,center,crest,radius,x:Math.round(cx),y:Math.round(cy),px:Math.round(x),py:Math.round(y)});
      }
    }
    const sea=Object.freeze({kind:'sea',reach:'Sea',reachId:null,riverboatOnly:false,
      clearance:Infinity,transition:null,downstream:[0,0]});
    const state=map.hydrology={lines,mouths,rapids,profileAt,sea,drainage:g.drainage(),ice:new Map(),iceRevision:0,scratch:{}};
    const nav=map.riverNavigation=new Map();
    for(const i of map.freshwater??[]){
      const x=i%map.w,y=Math.floor(i/map.w),water=facts(map,x,y);
      if(!water)continue;
      const {kind,reachId,bodyId,bank}=water;
      const lake=kind==='lake'&&bodyId==='central-lake';
      const northern=reachId==='highwatch-trunk';
      if(!lake&&kind!=='mouth'&&(kind!=='river'||!reachId||northern&&y<505||
        reachId==='highwatch-north-lake-outlet'||reachId==='highwatch-east-tarn-outlet'))continue;
      const v=currentAt(map,x+.5,y+.5,state.scratch);
      const length=Math.hypot(v.x,v.y);
      const reach=water.name==='Tallyport River'||reachId==='estuary'?'Four Fords':
        water.name?.endsWith(' Inflow')?water.name.split(' ')[0]:
        water.name==='Four Fords Outlet'?'Four Fords':water.name;
      nav.set(i,{kind,reach,reachId,riverboatOnly:!lake&&(kind!=='mouth'||northern),
        paddling:!!map.livingWaters,
        clearance:map.bridgeWater?.get(i)??Infinity,transition:null,
        downstream:length?[v.x/length,v.y/length]:[0,0],bank});
    }
    for(const [i,span] of nav){
      if(!span.riverboatOnly)continue;
      const adjacent=[i-map.w,i+map.w];
      if(i%map.w)adjacent.push(i-1);
      if(i%map.w<map.w-1)adjacent.push(i+1);
      const kinds=adjacent.map(index=>nav.get(index)?.kind);
      span.transition=kinds.includes('lake')?'lake':kinds.includes('mouth')?'mouth':null;
    }
    return state;
  }

  function applyIce(map,{frozenBodyIds=[],holes=[],keepOpen=[]}={}) {
    const state=map.hydrology;
    if(!state)return false;
    const frozen=new Set(frozenBodyIds),drilled=new Set(holes),openCells=new Set(keepOpen),next=new Map();
    if(frozen.size)for(const i of map.freshwater??[]){
      if(openCells.has(i))continue;
      const water=facts(map,i%map.w,Math.floor(i/map.w));
      if(!water||water.deck||!frozen.has(water.bodyId)||![4,6,7,8].includes(water.region))continue;
      if(water.kind!=='pond'&&(water.kind!=='lake'||water.bodyId==='central-lake'))continue;
      next.set(i,drilled.has(i)?hole:stable);
    }
    let changed=next.size!==state.ice.size;
    if(!changed)for(const [i,status] of next){
      if(state.ice.get(i)!==status){changed=true;break;}
    }
    if(changed){state.ice=next;state.iceRevision++;}
    return changed;
  }
  return {prepare,bankSite,sample,soundMix,currentAt,drift,navigationAt,iceAt,applyIce,successor,poolAt,insideGorge,exposure,danger};
})();
if (typeof module !== 'undefined') module.exports=Hydrology;
