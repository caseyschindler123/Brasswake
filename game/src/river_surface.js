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
        const crest=(from.along+Math.sin(from.lateral*.86)*.80+1.5)%5.8;
        const band=Math.max(0,1-Math.abs(crest-1.45)/1.58);
        const end=Math.min(1,from.along/5,(reachLength-from.along)/5);
        foamStrength=Math.sqrt(band)*end*end*(3-2*end);
        if(foamStrength<.06)return;
      }
      const onBank=!same(x-from.dy,y+from.dx)||!same(x+from.dy,y-from.dx);
      currents.set(i,{dx:from.dx,dy:from.dy,rough,onBank,foamStrength});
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
    const currentBoxes=[
      ...atlas.riverBars.map(bar=>registerCurrent(map,bar,profileAt,currents,false)),
      ...atlas.riverRapids.map(rapid=>registerCurrent(map,rapid,profileAt,currents,true)),
    ];
    return {silt,plumeBoxes,waves,waveBoxes,currents,currentBoxes};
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
  let foam;
  function foamFrames(hash){
    return foam??=Array.from({length:5},(_,frame)=>{
      const tile=document.createElement('canvas');tile.width=48;tile.height=30;
      const g=tile.getContext('2d');
      for(let i=0;i<35;i++){
        const cross=(hash(i,frame,630)-.5)*23;
        const along=26-Math.abs(cross)*.65-(hash(i,frame,631)**2)*19;
        const radius=1.1+hash(i,frame,634)*2.5;
        const falloff=g.createRadialGradient(along,15+cross,0,along,15+cross,radius);
        falloff.addColorStop(0,i%3?'#e4f1e8cf':'#c9e7e1ad');
        falloff.addColorStop(1,'#e4f1e800');
        g.fillStyle=falloff;
        g.fillRect(along-radius,15+cross-radius,radius*2,radius*2);
      }
      return tile;
    });
  }
  function paint(g,map,x0,y0,x1,y1,ox,oy,time,tile,hash){
    const currents=map.riverSurface?.currents;
    if(!currents?.size||!map.riverSurface.currentBoxes.some(([left,top,right,bottom])=>
      left<=x1&&top<=y1&&x0<right&&y0<bottom))return;
    g.save();
    g.lineCap='round';
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const current=currents.get(y*map.w+x);
      if(!current)continue;
      const {dx,dy,rough,onBank,foamStrength}=current;
      const count=rough?foamStrength>.58?3:2:1;
      for(let k=0;k<count;k++){
        const seed=hash(x,y,506+k*13);
        if(seed<(rough?(k===0?.19:.43):.39))continue;
        const phase=(seed+time*(rough?.00132:.00026))%1;
        const across=(hash(x,y,639+k*3)-.5)*1.14;
        const drift=(phase-.5)*(rough?1.62:.45);
        const a=x+.5+drift*dx-across*dy,b=y+.5+drift*dy+across*dx;
        const length=rough?.19+seed*.35:.13+seed*.31;
        const c=a-dx*length,d=b-dy*length;
        if(!water(map,a,b)||!water(map,c,d)||
          !currents.has(Math.floor(b)*map.w+Math.floor(a))||
          !currents.has(Math.floor(d)*map.w+Math.floor(c)))continue;
        if(rough){
          const across=.55+seed*.34,extent=.49+seed*.39;
          if(!water(map,a-dy*across*.42,b+dx*across*.42)||
            !water(map,a+dy*across*.42,b-dx*across*.42))continue;
          g.save();
          g.globalAlpha=Math.sin(Math.PI*phase)*(.54+seed*.29)*foamStrength;
          g.transform(dx,dy,-dy,dx,a*tile-ox,b*tile-oy);
          g.drawImage(foamFrames(hash)[Math.floor(seed*5)],-tile*extent*.55,-tile*across/2,tile*extent,tile*across);
          g.restore();
          continue;
        }
        const bend=(hash(x,y,601+k*2)-.5)*(onBank?.72:.14);
        const u=c+(a-c)*.48-bend*dy,v=d+(b-d)*.48+bend*dx;
        if(!water(map,u,v))continue;
        g.strokeStyle='#c4e4dd';
        g.globalAlpha=Math.sin(Math.PI*phase)*(.12+.13*seed);
        g.lineWidth=.38;
        g.beginPath();
        g.moveTo(c*tile-ox,d*tile-oy);
        g.quadraticCurveTo(u*tile-ox,v*tile-oy,a*tile-ox,b*tile-oy);
        g.stroke();
      }
    }
    g.restore();
  }
  return {prepare,navigation,waterway,siltAlpha,waveMix,paint};
})();
if(typeof module!=='undefined')module.exports=RiverSurface;
