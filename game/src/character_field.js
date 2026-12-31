// Direction indices belong to the scene. The painted sources start at south and turn east.
const CharacterField=(()=>{
  const headings=['S','SW','W','NW','N','NE','E','SE'];
  const source=['S','SE','E','NE','N','NW','W','SW'];
  const cloth=new Map(CharacterBank.data('cloth').map(r=>[[r.key,r.body,r.action].join('/'),r]));
  const daily=new Map(CharacterBank.data('activity').map(r=>[[r.key,r.body,r.activity].join('/'),r]));
  const combat=CharacterBank.data('combat'),rides=CharacterBank.data('mounts');
  const body=l=>l.sex==='w'?'Woman':'Man';
  const clothRow=(look,action,key=look.suit)=>cloth.get([key,body(look),action].join('/'));
  const family=suit=>({work:'tunic',courier:'tunic',embroidered:'tunic',studded:'leather',sunburst:'plate',gothic:'plate',milanese:'plate',death:'robe',hood:'robe'})[suit]||suit;
  const create=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  const context=c=>c.getContext('2d',{willReadFrequently:true});
  const clamp=(i,len)=>Math.min(len-1,Math.max(0,Math.floor(i)));
  const crop=(im,u,v,w,h,flip=false,target)=>{
    if(!im)return null;
    const c=target||create(w,h),g=context(c);
    if(flip){g.translate(w,0);g.scale(-1,1)}
    g.drawImage(im,u,v,w,h,0,0,w,h);g.resetTransform();
    return c;
  };
  function bounds(c){
    const w=c.width,h=c.height,p=context(c).getImageData(0,0,w,h).data;
    let l=w,r=0,t=h,b=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(p[(y*w+x)*4+3]<52)continue;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
    }
    return b>t?{l,r,t,b,h:b-t+1,w:r-l+1}:null;
  }
  // Separate fully composed frames from reusable, uncoloured cloth cells.
  const cache=new Map(),cells=new Map();
  // Only unshared cloth source cells enter this pool. One spare per native
  // size (turn and gait) is enough to fit a copy while the original stays
  // uncoloured. Finished frames and their shared details never come back.
  const spareCloth=new Map();
  function returnCloth(c){
    const key=c.width+'x'+c.height;
    if(spareCloth.has(key))c.width=0;
    else spareCloth.set(key,c);
  }
  function takeCloth(w,h){
    const key=w+'x'+h,c=spareCloth.get(key);
    if(!c)return create(w,h);
    spareCloth.delete(key);
    const g=context(c);
    if(!g||g.isContextLost?.())return create(w,h);
    if(g.reset)g.reset();else c.width=w;
    return c;
  }
  // The newest entry for each raster can supply pixels to another pose.
  // The index only references frames already charged to the frame budget.
  const travelRasters=new Map(),rasterKeys=new WeakMap();
  const limit=768,budgetBytes=16*1024*1024,materialLimit=32,assetLimit=48*1024*1024;
  let bytes=0,assetBytes=0;
  const fieldDensity=108/72;
  const pixels=im=>im.width*im.height;
  const size=im=>4*(pixels(im)+(im.detail?pixels(im.detail):0));
  let peakMountMs=null;
  function stats(){return {peakMountMs,motion:FieldMotion.status(),limit,budgetBytes,frames:cache.size,size:cache.size,bytes,materials:cells.size,materialLimit,assetBytes,assetLimit}}
  function keep(key,image,rasterKey){
    if(!image)return null;
    if(cache.has(key))bytes-=size(cache.get(key));
    cache.set(key,image);bytes+=size(image);
    if(rasterKey!==undefined){
      travelRasters.set(rasterKey,image);
      rasterKeys.set(image,rasterKey);
    }
    while(cache.size>limit||bytes>budgetBytes){
      const [k,old]=cache.entries().next().value;
      cache.delete(k);bytes-=size(old);
      const oldRaster=rasterKeys.get(old);
      rasterKeys.delete(old);
      if(oldRaster!==undefined&&travelRasters.get(oldRaster)===old)travelRasters.delete(oldRaster);
    }
    return image;
  }
  function rememberCell(id,c){
    cells.set(id,c);assetBytes+=size(c);
    while(cells.size>materialLimit||assetBytes>assetLimit){
      const [k,old]=cells.entries().next().value;
      cells.delete(k);assetBytes-=size(old);
      returnCloth(old);
    }
  }
  function silhouette(w,h,pixels){
    let left=w,right=0,top=h,bottom=0;
    for(let y=0;y<h;y++){
      const alpha=y*w*4+3;
      let first=0;while(first<w&&pixels[alpha+first*4]<=45)first++;
      if(first===w)continue;
      let last=w-1;while(last>first&&pixels[alpha+last*4]<=45)last--;
      left=Math.min(left,first);right=Math.max(right,last);top=Math.min(top,y);bottom=y;
    }
    return {left,right,top,bottom};
  }
  function frameMetadata(o,look,action,originX,originY,anchor){
    o.hr=o.human=1;
    o.originX=originX;o.originY=originY;o.anchor=anchor;
    o.gait=action;o.riderAppearance=look;o.paintedTwoBody=true;o.integratedHair=true;o.characterStudy=true;
    return o;
  }
  // Gameplay registration stays in the original grid. Draw the second raster
  // directly from the fitted artwork before reducing it for contacts and hit tests.
  function detail(frame,source,scale,x,y,cinema=false){
    const density=cinema?1/scale:fieldDensity;
    const image=create(Math.ceil(frame.width*density),Math.ceil(frame.height*density));
    const g=context(image);
    g.imageSmoothingQuality='high';
    // Align a native crop on source texels. Only the transparent border rounds.
    if(cinema)g.drawImage(source,Math.round(x*density),Math.round(y*density));
    else g.drawImage(source,x*density,y*density,source.width*scale*density,source.height*scale*density);
    frame.detail=image;
    frame.density=density;
  }
  function finish(c,look,action,scale,x,y,cinema=false,armed=null){
    const b=bounds(c);if(!b)return null;
    const l=Math.max(0,b.l-2),t=Math.max(0,b.t-2);
    const w=Math.min(c.width-l,b.w+4),h=Math.min(c.height-t,b.h+4);
    const o=create(Math.ceil(w*scale),Math.ceil(h*scale)),g=context(o);
    g.imageSmoothingQuality='high';g.drawImage(c,l,t,w,h,0,0,w*scale,h*scale);
    if(armed)detail(o,armed.canvas,armed.scale,armed.x-l,armed.y-t,cinema);
    else detail(o,c,scale,-l*scale,-t*scale,cinema);
    const anchor=armed?[136,look.sex==='w'?109:105]:null;
    return frameMetadata(o,look,action,(x-l)*scale,(y-t)*scale,
      [((anchor?.[1]??b.t)-t)*scale,((anchor?.[0]??x)-l)*scale,9]);
  }
  // The scene rounds the draw position to a native pixel. Crop on that
  // same grid so a changing tail or wake cannot shift the whole image.
  function registered(c,look,action,scale,x,y){
    const b=bounds(c);if(!b)return null;
    const ox=1-Math.floor((b.l-x)*scale),oy=1-Math.floor((b.t-y)*scale);
    const w=ox+Math.ceil((b.r+1-x)*scale)+1,h=oy+Math.ceil((b.b+1-y)*scale)+1;
    const o=create(w,h),g=context(o);
    g.imageSmoothingQuality='high';
    g.drawImage(c,ox-x*scale,oy-y*scale,c.width*scale,c.height*scale);
    if(look)detail(o,c,scale,ox-x*scale,oy-y*scale);
    return frameMetadata(o,look,action,ox,oy,[oy+(b.t-y)*scale,ox,9]);
  }
  const travelSuit=look=>look.cloak&&look.suit==='tunic'?look.cloak:look.suit;
  const travelFrames=action=>action==='Run'?14:12;
  function clothCell(look,action,dir,phase,suit){
    const r=clothRow(look,action,suit);if(!r)return null;

    const turn=r.layout==='turn',n=source.indexOf(dir),j=Math.min(n,8-n);
    const step=clamp(phase*r.frames,r.frames);
    const key=r.layout==='cut'?r.sequence[step]:(step+(n>4&&!turn?r.frames/2:0))%r.frames;
    const u=turn?j:key%r.cols,v=turn?+(look.sex==='w'):j*(r.layout==='cut'?1:Math.ceil(r.frames/r.cols))+Math.floor(key/r.cols);
    const id=[r.file,u,v,dir,suit].join('/');
    const cell=cells.get(id);
    if(cell){cells.delete(id);cells.set(id,cell);return cell}
    const im=CharacterBank.image('folio/cloth/'+r.file);if(!im)return null;
    const c=takeCloth(r.width,r.height),ctx=context(c);
    if(n>4){ctx.translate(r.width,0);ctx.scale(-1,1)}
    if(!CharacterBank.cloth?.draw(ctx,im,u,v,0,0))
      ctx.drawImage(im,u*r.width,v*r.height,r.width,r.height,0,0,r.width,r.height);
    ctx.resetTransform();
    if(suit==='knight'||r.file.startsWith('cape-')){
      const g=context(c),p=g.getImageData(0,0,c.width,c.height);
      CharacterSources.finish(p,c.width,c.height,r,j);g.putImageData(p,0,0);
    }
    rememberCell(id,c);
    return c;
  }
  function travel(look,action,dir,phase,cinema){
    const suit=travelSuit(look),cell=clothCell(look,action,dir,phase,suit);
    if(!cell)return null;
    const c=takeCloth(cell.width,cell.height);
    try{
      crop(cell,0,0,cell.width,cell.height,false,c);
      const turn=action==='Turn',h=turn?330:182,n=travelFrames(action),step=clamp(phase*n,n);
      if(look.cloak&&look.suit!=='tunic'&&!CharacterArmed.overcoat(c,look,action,dir,step))return null;
      const identityPhase=(step+(dir.includes('W')?n/2:0))%n;
      if(!CharacterIdentity.apply(c,look,dir,{bodyHeight:h,activity:action.toLowerCase(),phase:identityPhase,cut:suit}))return null;
      return finish(c,look,action,72/h,c.width/2,turn?358:219,cinema);
    }finally{returnCloth(c)}
  }
  function travelRasterKey(look,action,dir,phase){
    const r=clothRow(look,action,travelSuit(look));
    if(!r||!Number.isFinite(phase))return undefined;
    const n=travelFrames(action);
    // Cloth sheets can have a different number of samples from the head and cloak.
    return [look.key,action,dir,clamp(phase*r.frames,r.frames),clamp(phase*n,n)].join('|');
  }
  function activity(look,name,dir,phase,swimming=false,cinema=false){
    const r=daily.get([family(look.suit),body(look),name].join('/'));if(!r)return null;
    const {width:w,height:h,seq}=r,a=source.indexOf(dir),i=seq[clamp(phase*seq.length,seq.length)];
    const c=crop(CharacterBank.image('activity/'+r.file),Math.min(a,8-a)*w,i*h,w,h,a>4);
    if(!c)return null;
    const b=bounds(c);if(!b)return null;
    if(!CharacterIdentity.apply(c,look,dir,{bodyHeight:Math.max(b.h,230),activity:name,phase:i,
      markMantle:swimming?'water':name==='bench'?'seated':'standing'}))return null;
    if(swimming){
      // W33 paints the wake at row 232. Keep the water plane three rows
      // above it, independent of the reaching hand or the current outfit.
      const head=look.sex==='w'?49:53;
      return registered(c,look,name,72*.175/head,w/2,229);
    }
    const ref=name==='fall'||name==='recover'?290:Math.max(220,b.h);
    return finish(c,look,name,72/ref,w/2,b.b-3,cinema);
  }
  function strike(look,dir,phase,hit,drilling,cinema){
    const row=combat.rows.find(r=>r.sex===body(look)&&r.heading===dir);
    const suit=drilling?'tunic':family(look.suit);
    const sheet=combat.atlas[hit?'hit':(suit==='tunic'?'':suit+'-')+row.bank];
    const len=sheet.cells.length/2,k=hit?clamp(phase*len,len):row.frames[clamp(phase*12,12)];
    const f=sheet.cells[k+(look.sex==='w'?len:0)];
    const im=CharacterBank.image('combat/'+sheet.file);if(!im)return null;
    const c=create(560,428),g=context(c);
    g.save();g.translate(280,374);if(row.flip)g.scale(-1,1);
    g.drawImage(im,f.sx,f.sy,f.width,f.height,f.x,f.y,f.w,f.h);g.restore();
    const height=look.sex==='w'?282:300;
    if(!CharacterIdentity.apply(c,look,dir,{bodyHeight:height,activity:hit?'hit':'jab',phase:k,cut:suit,
      markMantle:'standing'}))return null;
    return finish(c,look,'jab',72/300,280,374,cinema);
  }
  function fish(look,dir,k){
    const suit=family(look.suit),cut=suit==='knight'?'plate':suit;
    const prefix=cut==='tunic'?'folio/force28/':'fishing/fish/'+cut+'/';
    const d=source.indexOf(dir),facing=source[Math.min(d,8-d)];
    const {frames,C,file}=CharacterBank.data(prefix+'motion.json')['cast-'+look.sex][facing];
    const f=frames[k],im=CharacterBank.image(prefix+file);if(!im)return null;
    const c=crop(suit==='knight'?CharacterSources.knight(im,frames,C):im,f.sx,f.sy,C,C,d>4);
    const x=q=>d>4?C-(q-f.left):q-f.left,sole=f.floor-f.top;
    if(!CharacterIdentity.apply(c,look,dir,{bodyHeight:190,activity:'cast',phase:k,cut,
      markMantle:'standing'}))return null;
    const origin=x((frames[0].foot[0]+frames[0].front[0])/2),z=72/194;
    const o=finish(c,look,'cast',z,origin,sole);
    if(!o)return null;
    const pt=([px,py])=>[o.originX+(x(px)-origin)*z,o.originY+(py-f.floor)*z];
    o.fishingPalms={rightPalm:pt([f.x,f.y])};
    o.wristAngles=dir==='S'?[-31,-21,-10,21,-19,-24,-35,-32]:dir==='N'?[12,9,5,3,11,15,17,12]:frames.map(k=>k.a);
    o.supports=[pt(f.foot),pt(f.front)];o.fishingAuthored=true;o.illustratedAction=true;
    return o;
  }
  // W32 field-shirt timing and the W33 axial corrections. The simulation
  // controls bite/reel durations. Only the artwork clock is normalised.
  function castClock({phase,time=0,duration=1500,reduced,status,outcome=status==='landed'?'land':status==='break'||status==='broken'?'break':'miss'}={}){
    const launch=[[0,0],[143,1],[290,2],[395,3],[551,4],[649,5],[803,6]];
    const land=[[5750,5],[5860,4],[5950,2],[6100,1],[6430,2],[6700,1],[7030,2],[7270,1],[7350,6],[7510,7],[8200,0]];
    const miss=[[6500,1],[6800,7],[7200,0]];
    const broken=[...land.slice(0,6),[6750,4],[6850,2],[6990,1],[7200,7],[7700,0]];
    const recovery=outcome==='miss'?miss:outcome==='break'?broken:land;
    const start=recovery[0][0],end=recovery.at(-1)[0];
    const t=phase==='waiting'?reduced?803:Math.min(time,5600):
      phase==='bite'?5600:phase==='hooked'?start:
      phase==='reel'?start+(end-start)*Math.min(1,time/Math.max(1,duration)):0;
    const seq=launch.concat(recovery),i=seq.findLastIndex(([at])=>at<=t);
    const [at,k]=seq[Math.max(i,0)],[until,next]=seq[i+1]||[at+1,k];
    return {t,at,k,until,next};
  }
  function castAxis(dir,angles,{t,at,k,until,next}){
    const sign=dir.includes('W')?-1:1,angle=i=>sign*angles[i];
    const smooth=x=>x*x*(3-2*x);
    const u=Math.min(1,Math.max(0,(t-Math.max(at,until-145))/Math.min(until-at,145)));
    let a=angle(k)+(angle(next)-angle(k))*smooth(u);
    if((dir==='E'||dir==='W')&&t>=290&&t<649){
      const knots=[[290,angle(2)],[415,-37*sign],[467,-37*sign],[551,-7*sign],[649,angle(5)]];
      const j=knots.findIndex(([time])=>time>t);
      const [t0,a0]=knots[j-1],[t1,a1]=knots[j],v=(t-t0)/(t1-t0);
      a=a0+(a1-a0)*(j===1?smooth(v):v);
    }
    const reach=dir==='S'||dir==='N'?.74:dir.length===2?.88:1;
    return [Math.sin(a*Math.PI/180)*reach,-Math.cos(a*Math.PI/180)*reach];
  }
  // Paint the original gait with a separate back layer, or use a fully
  // depth-sorted cell when hands need to cross a drawn weapon or shield.
  function painted(look,motion,dir,action,base){
    const {sample:s,cell,n,rack,far}=motion;
    const {pins}=s;
    const x=base?Math.floor(Math.min(-base.originX,s.x)):s.x;
    const y=base?Math.floor(Math.min(-base.originY,s.y)):s.y;
    const w=Math.ceil(Math.max(s.x+s.canvas.width,base?base.width-base.originX:-Infinity)-x);
    const h=Math.ceil(Math.max(s.y+s.canvas.height,base?base.height-base.originY:-Infinity)-y);
    const c=create(w,h),detail=create(Math.ceil(w*fieldDensity),Math.ceil(h*fieldDensity));
    const g=context(detail);
    const drawBase=()=>g.drawImage(base.detail,(-base.originX-x)*fieldDensity,(-base.originY-y)*fieldDensity);
    if(base&&!far)drawBase();
    g.drawImage(s.detail,(s.x-x)*fieldDensity,(s.y-y)*fieldDensity);
    if(base&&far)drawBase();
    const anchor=base?[base.anchor[0]-base.originY-y,base.anchor[1]-base.originX-x,9]:
      [pins.head[1]-6,pins.head[0],9];
    const cg=context(c);
    if(!rack)cg.drawImage(s.canvas,0,0);
    else {cg.imageSmoothingQuality='high';cg.drawImage(detail,0,0,detail.width/fieldDensity,detail.height/fieldDensity)}
    c.detail=detail;c.density=fieldDensity;
    c.weaponPose={n,cell,direction:dir,gripY:pins.grip?.[1],tipY:pins.tip?.[1],
      grip:pins.grip,tip:pins.tip,right:pins.right,left:pins.left,stowed:rack};
    c.fieldMotion=motion.mode;
    if(pins.supports)c.supports=pins.supports;
    return frameMetadata(c,look,action,-x,-y,anchor);
  }
  function cast(a,source,visual){
    const look=CharacterIdentity.resolve({...a,fishingPose:true}),dir=headings[source];
    const clock=castClock(visual),key='fish/'+look.key+'/'+dir+'/'+clock.k;
    // The active line and reel still use FishingView. The new two-hand
    // launch supplies body paint and both grip and shaft registration.
    if(['rodReady','waiting','bite','hooked','reel','done'].includes(visual.phase)){
      // Settle in the last two-handed hold. Keep that exact pose as a
      // bite starts, then take up slack with the first three lifting keys.
      let phase=visual.phase==='rodReady'||visual.phase==='done'?0:1;
      if(!visual.reduced){
        if(visual.phase==='waiting')phase=clock.t/1150;
        if(visual.phase==='hooked'&&visual.time>=100)phase=visual.time<220?0:.11;
        if(visual.phase==='reel'){
          const t=visual.time/Math.max(1,visual.duration||1500);
          phase=t<.12?.11:t<.34?.19:t<.6?.11:t<.8?.19:t<.94?.11:0;
        }
      }
      const motion=FieldMotion.fishing(look,a,source,phase);
      if(motion?.sample){
        const id='cast/'+look.key+'/'+motion.key;
        if(cache.has(id))return cache.get(id);
        const c=painted(look,motion,dir,'cast',null);
        const {right,left,grip,tip}=c?.weaponPose||{};
        if(c&&tip&&grip){
          c.fishingPalms={rightPalm:right,leftPalm:left};
          c.fishingRodAxis=[(tip[0]-grip[0])/64,(tip[1]-grip[1])/64];
          c.fishingAuthored=true;c.illustratedAction=true;
          return keep(id,c);
        }
      }
    }
    const c=cache.get(key)||keep(key,fish(look,dir,clock.k));
    if(c)c.fishingRodAxis=castAxis(dir,c.wristAngles,clock);
    return c;
  }
  function frame(a,pose,e){
    const {row,frame:k,source:d,progress,drill,cinema=false}=pose;
    const look=CharacterIdentity.resolve(a,e),dir=headings[d],moving=row>=0&&row<10;
    const action=row<0?'hold':moving?row<5?'walk':'run':'attack';
    const p=progress??k/(moving?24:12);
    const motion=FieldMotion.plan(look,a,pose,action,p);
    // Several display phases share the same painted recovery. Identity
    // and clothing use the source cell too. Dojo drills have their own art.
    let cell=k;
    if(row===20&&!drill){
      const seq=daily.get([family(look.suit),body(look),'recover'].join('/'))?.seq;
      if(seq)cell=seq[clamp(p*seq.length,seq.length)];
    }else if(action==='attack'&&!drill&&motion?.pending&&!motion.previous){
      // While the exact strip loads, the standing turn and waiting guard
      // each use one painting per bearing. The strip key changes on arrival.
      if(motion.sample&&!motion.rack||clothRow(look,'Turn',travelSuit(look))?.layout==='turn')cell=0;
    }
    const parts=[look.key,cinema,row,dir,drill,cell,moving?Math.floor(p*(row<5?12:14)):cell,
      motion?.key||(motion?.pending?'pending':'')];
    const key=parts.join('|');
    if(motion?.previous){
      parts[parts.length-1]=motion.previous;
      const prior=cache.get(parts.join('|'));
      if(prior)return prior;
    }
    const hit=cache.get(key);
    if(hit){
      // Keep a repeatedly displayed resident ahead of stale poses. A cold
      // turn can otherwise reload a whole sheet while the actor is in view.
      if(e&&!CharacterBank.legacyImages&&!cinema&&!hit.pendingParts&&(row===-1||row===23)){
        cache.delete(key);cache.set(key,hit);
      }
      return hit;
    }
    let c,rasterKey,raster;
    if(row===23||row===19||row===20&&!drill)c=activity(look,row===23?'bench':row===19?'fall':'recover',dir,p,false,cinema);
    else if(drill)c=strike(look,dir,p,drill==='drillHit',true,cinema);
    else {
      if(motion?.sample&&!motion.rack)c=painted(look,motion,dir,action,null);
      else if(action==='attack'&&!motion?.pending)c=strike(look,dir,p,false,false,cinema);
      else {
        const travelAction=!moving?'Turn':row<5?'Walk':'Run';
        if(moving&&!cinema)rasterKey=travelRasterKey(look,travelAction,dir,p);
        raster=travelRasters.get(rasterKey);
        if(raster){
          const copy=crop(raster,0,0,raster.width,raster.height);
          c=frameMetadata(copy,look,travelAction,raster.originX,raster.originY,raster.anchor.slice());
          copy.detail=raster.detail;
          copy.density=raster.density;
        }else c=travel(look,travelAction,dir,p,cinema);
        if(c&&motion?.rack){
          c=painted(look,motion,dir,action,c);
          rasterKey=undefined;raster=null;
        }
      }
    }
    if(c){
      if(motion?.pending)c.pendingParts=true;
      c.gait=PaintedCharacterView.state(a,row);c.gaitFrame=k;c.illustratedAction=row>=10;
      if(moving){
        const j=source.indexOf(dir),n=row<5?12:14,s=72/182;
        const stride=motion?.sample?.pins.soles?motion.cell:clamp(p*n,n);
        const i=(stride+(j>4?n/2:0))%n;
        const steps=CharacterBank.data('contact')[c.gait+source[Math.min(j,8-j)]][i];
        c.motionKey=i;
        // Equivalent costume and contact samples have the same painted boots.
        // Keep distinct pose metadata without reading the copied canvas again.
        if(raster&&raster.gait===c.gait&&raster.motionKey===i){
          c.paintBounds=raster.paintBounds;
          c.flight=raster.flight;
          c.feet=raster.feet.map(pair=>pair.slice());
          c.projectedFeet=raster.projectedFeet.map(pair=>pair.slice());
          c.supports=raster.supports.map(pair=>pair.slice());
          return keep(key,c,rasterKey);
        }
        // W10 uses projected heels, balls and toes. Resolve to painted
        // soles locally because the two bodies have different boot widths.
        const w=c.width,h=c.height,rgba=context(c).getImageData(0,0,w,h).data;
        // Use the same pixels for label and contact geometry.
        c.paintBounds=silhouette(w,h,rgba);
        // Ground height is local to each foot in the elevated camera.
        // A forefoot closer to the camera can project below the root plane.
        const height=CharacterBank.data('elevation')[c.gait][i];
        const run=row>=5;
        const lowest=Math.min(...height);
        c.flight=run&&lowest>=.06;
        c.projectedFeet=[];
        c.feet=steps.map((points,foot)=>{
          const [x,y]=points.reduce((a,b)=>a[1]>b[1]?a:b);
          const tx=c.originX+(x-112)*(j>4?-s:s),ty=c.originY+(y-219)*s;
          c.projectedFeet.push([tx,ty]);
          let px=tx,py=ty,best=Infinity;
          // When boots overlap, seek the nearest surviving painted edge.
          // Solve drawn contacts on the uncloaked stride while both legs
          // are visible. A flowing hem can otherwise become a false sole.
          const measured=motion?.sample?.pins.soles?.[foot];
          if(measured)[px,py]=measured;
          else for(const radius of [7,14,Math.max(w,h)]){
            for(let col=Math.max(0,Math.floor(tx)-radius);col<=Math.min(w-1,Math.ceil(tx)+radius);col++){
              for(let v=Math.min(h-1,Math.ceil(ty)+radius);v>=Math.max(0,Math.floor(ty)-radius);v--){
                if(rgba[(v*w+col)*4+3]<190)continue;
                const score=Math.abs(col+.5-tx)+Math.abs(v+.5-ty)*1.35;
                if(score<best){best=score;px=col+.5;py=v+.5}
                break;
              }
            }
            if(Number.isFinite(best))break;
          }
          const lift=height[foot]*Math.cos(Math.PI/6)*106.5*s;
          return [px,py,py+lift,height[foot]];
        });
        c.supports=c.flight?[]:c.feet.filter((pt,f)=>run?f===height.indexOf(lowest):pt[3]<=lowest+.012).map(pt=>pt.slice(0,2));
      }
    }
    return keep(key,c,rasterKey);
  }
  const mountedKeys=new WeakMap();
  // Reuse the exact fitted saddle. Tint its quilt and leather before the rider and
  // neck are composited, preserving the painted seams, hardware and edge alpha.
  const prizeSheets=new WeakMap();
  function prizeTack(sheet){
    if(prizeSheets.has(sheet))return prizeSheets.get(sheet);
    const c=create(sheet.width,sheet.height),g=context(c);
    g.drawImage(sheet,0,0);
    tintTack(c);
    prizeSheets.set(sheet,c);
    return c;
  }
  function tintTack(c,bare){
    const g=context(c);
    const image=g.getImageData(0,0,c.width,c.height),p=image.data;
    const mask=bare&&context(bare).getImageData(0,0,c.width,c.height).data;
    for(let i=0;i<p.length;i+=4){
      if(!p[i+3])continue;
      const r=p[i],green=p[i+1],blue=p[i+2];
      // Ignore compression noise between the matching Highwatch coat sheets.
      if(mask && Math.abs(mask[i]-r)+Math.abs(mask[i+1]-green)+Math.abs(mask[i+2]-blue)<60)continue;
      if(blue>r){
        p[i]=blue*1.5;
        p[i+1]=green*.46;
        p[i+2]=blue*.63;
      }else{
        p[i]=r*1.32;
        p[i+1]=.78*r+.18*green;
        p[i+2]=.38*r;
      }
    }
    g.putImageData(image,0,0);
  }
  function mount(look,breed,direction,moving,running,travel,cycle,saddled=false,prize=false){
    const gait=moving?running?'gallop':'walk':'idle',mode=look?(look.sex==='w'?'f':'m'):saddled?'tack':'wild';
    const r=rides.find(r=>r.key===breed&&r.mode===mode&&r.gait===gait);
    if(!r)return null;
    const dir=headings[direction],phase=Number.isFinite(cycle)?cycle%1:travel/(running?MountArt.stride.gallop:MountArt.stride.walk)%1,k=moving?clamp(phase*r.frames,r.frames):0;
    const id=[look?.key,breed,mode,dir,gait,k].join(':')+(prize?':prize':'');
    if(cache.has(id))return cache.get(id);
    let missing=false;
    const suit=family(look?.suit||'tunic');
    const load=file=>{
      if(file==='riders.webp'&&suit!=='tunic')file='rider-'+suit+'.webp';
      const im=CharacterBank.image((r.farm!==undefined&&!file.startsWith('rider')?'folio/mounts/':'horses/')+file);
      if(!im)missing=true;
      if(prize&&im&&(file==='tack.webp'||file==='profile-saddle.webp'))return prizeTack(im);
      return im;
    };
    const row={...r,custom:!!look,look};
    const render=CharacterSources.prepare(row,dir,load);
    // Moving Highwatch profiles have tack baked into the approved coat. Compare
    // the matched bare frame with the same rider so only visible tack changes.
    const compare=prize && moving && breed==='highwatch-black' && (dir==='E'||dir==='W') &&
      CharacterSources.prepare(row,dir,file=>load(file.replace('approved-tack','approved-wild')));
    if(missing)return null;
    const start=performance.now();
    const c=create(564,516);
    try{
      render(context(c),k);
      if(compare){
        const bare=create(c.width,c.height);
        compare(context(bare),k);
        tintTack(c,bare);
      }
    }catch(error){if(error===CharacterIdentity)return null;throw error}
    // CharacterSources paints three pixels per registered ground pixel.
    // The same 48 px/tile applies to the free coat, tack and seated rider.
    // The farm sheets use a common baseline even on the oblique views.
    const ground=r.farm===undefined?[121,129,136,127,127,127,136,129][direction]:136;
    const m=registered(c,look,gait,1/3,282,3*ground);
    peakMountMs=Math.max(peakMountMs,Math.round(performance.now()-start));
    if(m){
      m.mounted=true;
      if(look)mountedKeys.set(m,id);
    }
    return keep(id,m);
  }
  // Only the player may hold the previous pose across a sheet change.
  // Retain a cache key, never a second copy or a substitute under the new key.
  let lastRide;
  function riding(look,breed,direction,moving,running,travel,cycle,prize=false){
    const image=mount(look,breed,direction,moving,running,travel,cycle,false,prize);
    if(image){
      lastRide={key:mountedKeys.get(image),breed,prize,appearance:look.key};
      return image;
    }
    if(lastRide&&lastRide.breed===breed&&lastRide.prize===prize&&lastRide.appearance===look.key)
      return cache.get(lastRide.key)||null;
    lastRide=null;
    return null;
  }
  async function warm(a,e){
    const l=CharacterIdentity.resolve(a,e);
    // Match CharacterIdentity.head for world bearings. A named NPC uses
    // the turn sheet alone. Portraits request their own hair and dye pages.
    const paths=CharacterIdentity.paths(l);
    const keys=e&&l.named&&!CharacterBank.legacyImages?[paths[1]]:[...paths];
    for(const act of e?['Turn']:['Turn','Walk','Run']){
      const r=clothRow(l,act,l.suit==='tunic'&&l.cloak||l.suit);if(r)keys.push('folio/cloth/'+r.file);
    }
    const assets=await Promise.all(keys.map(CharacterBank.load));
    if(!e){FieldMotion.prime(l,a,true);await warmContacts(a)}
    return assets;
  }
  async function warmContacts(a){
    // Resolve the catalogue entry followed by any secondary equipment and
    // identity layers before releasing the movement controls.
    for(const row of [-1,0,5]){
      // Distance-based footfall notifications can straddle a slot boundary.
      // Keep both contacts ready when camera and world headings differ.
      const count=24;
      const slots=row<0?[0]:ActorRig.gait(row===5).contacts.flatMap(phase=>
        [-1,0,1,2].map(delta=>(Math.round(phase*count)+count+delta)%count));
      const requests=headings.flatMap((_,source)=>slots.map(frame=>({source,row,frame,contactOnly:true})));
      for(let pass=0;pass<12;pass++){
        const missing=requests.filter(pose=>!frame(a,pose));
        if(!missing.length||!CharacterBank.status().pending)break;
        await CharacterBank.wait();
      }
    }
  }
  function waterFrame(a,d,name,phase,swimming){
    const look=CharacterIdentity.resolve(a),dir=headings[d];
    const r=daily.get([family(look.suit),body(look),name].join('/'));
    if(!r)return null;
    const key=[look.key,dir,swimming?'surface':name,clamp(phase*r.seq.length,r.seq.length)].join('|');
    return cache.get(key)||keep(key,activity(look,name,dir,phase,swimming,!swimming));
  }
  function swim(a,d,t=0){
    return waterFrame(a,d,'swim',t%1,true);
  }
  function rescue(a,d,t){
    return t<2.2?waterFrame(a,d,'swim',t%1,false):waterFrame(a,d,'rescue',Math.min(.999,(t-2.2)/1.5),false);
  }
  return {stats,silhouette,warmContacts,frame,cast,fish,castClock,castAxis,warm,mount,riding,travel,activity,strike,swim,rescue};
})();
