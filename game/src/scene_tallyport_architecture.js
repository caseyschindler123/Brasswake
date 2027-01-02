  // Waist-high obstacles show where a step will stop. Keep the visibility
  // circle above the waist and taper its lower half to the player's shoes.
  const LOW_OBSTACLE_HEIGHT=1.15;
  // The active floor keeps its full rear elevation. Foreground walls and
  // partitions retain a solid cap at the same feet as their exterior faces.
  const CUTAWAY_SILL=.48, CUTAWAY_DIVIDER=.64;
  function roomWallHeight(height,front,inside){
    return inside&&front?Math.min(height,CUTAWAY_SILL):height;
  }
  function revealBelowWaist(radius){return Math.min(radius,.9*TALLY_METRE);}

  // Project physical faces independently: ground distance is in tiles, elevation in metres.
  // Keep opacity queries on the CPU after building a static raster.
  function buildingOpacity(pixels) {
    const opacity = new Uint8Array(Math.ceil(pixels.length / 32));
    for (let i = 0; i < pixels.length / 4; i++) {
      if (pixels[i * 4 + 3] > 100) opacity[i >> 3] |= 1 << (i & 7);
    }
    return opacity;
  }
  function buildingOpaqueAt(opacity, pixel) {
    return (opacity[pixel >> 3] & (1 << (pixel & 7))) !== 0;
  }
  const tallyInteriorSprites = new Map();
  const TALLY_INTERIOR_ATLAS = 'venues/tallyport-furnishings.png';
  function tallyInteriorSprite(index) {
    const offset=index>=36?index-36:index>=20?index-20:index;
    const atlas=index>=36?'venues/regional-civic-furnishings.png':
      index>=20?'venues/regional-furnishings.png':TALLY_INTERIOR_ATLAS;
    const asset=img(atlas);
    if (!asset.ok) return null;
    if (!tallyInteriorSprites.has(index)) {
      const image = mk(96, 96);
      image.hr = 1;
      image.sm = 1;
      image.getContext('2d').drawImage(asset.im, offset % 4 * 96, Math.floor(offset / 4) * 96, 96, 96, 0, 0, 96, 96);
      tallyInteriorSprites.set(index, image);
    }
    return tallyInteriorSprites.get(index);
  }

  // These are the screen-space silhouettes after the town camera turns the actor.
  // The apron and near arm fall in front of the legs. Preserve the transparent
  // pixels of the painted arm rails when separating the foreground.
  const tallyChairParts = new Map();
  function tallyChair(direction) {
    if (tallyChairParts.has(direction)) return tallyChairParts.get(direction);
    const rear = direction >= 3 && direction <= 5;
    const index = rear ? 1 : direction === 0 ? 0 : direction < 3 ? 3 : 2;
    const image = tallyInteriorSprite(index);
    if (!image) return null;
    const foreground = mk(96,96);
    foreground.hr = 1;
    foreground.sm = 1;
    const ctx = foreground.getContext('2d');
    const rails = index === 0 ? [[0,39,21,38],[75,39,21,38],[18,67,60,8]] :
      index === 2 ? [[23,57,73,18]] : [[0,57,73,18]];
    if (rear) ctx.drawImage(image,0,0);
    else for (const [x,y,w,h] of rails) ctx.drawImage(image,x,y,w,h,x,y,w,h);
    const seat = {image, foreground, rear, anchor: index === 2 ? .44 : index === 3 ? .56 : .50};
    tallyChairParts.set(direction,seat);
    return seat;
  }

  const TallyportArchitecture = (() => {
    const cache = new Map(), swatches = new Map(), doorStates = new WeakMap();
    const roomKeys = new WeakMap();
    const shellBudget = (typeof fieldLab !== 'undefined' && fieldLab?.smallCache ? 8 : 32) * 1024 * 1024, shellScale = 2;
    let bytes = 0, lastInterior = null, revealLayer, hits = 0, builds = 0, shellBuilds = 0;
    // Account for the scratch canvas used to rasterize the faded layer.
    const bufferBytes=()=>revealLayer?revealLayer.width*revealLayer.height*4:0;
    function trimShells(){
      while(bytes+bufferBytes()>shellBudget&&cache.size){
        const [old,v]=cache.entries().next().value;cache.delete(old);bytes-=v.bytes;
      }
    }
    function stats(totalsOnly) {
      // Lab samples must count exteriors as well as room parts without
      // retaining or copying the full debug inventory.
      if(totalsOnly===true)return {bytes,budgetBytes:shellBudget,builds:builds+shellBuilds};
      const entries=Array.from(cache);
      const surfaces=entries.flatMap(([,item])=>[item.canvas,...(item.previews||[]).map(p=>p.canvas)]);
      const opacityBytes=entries.reduce((sum,[,item])=>sum+(item.opacity?.byteLength||0),0);
      return {bytes,opacityBytes,temporaryBytes:bufferBytes(),budgetBytes:shellBudget,canvases:surfaces.length,lastInterior,hits,builds,surfaces,
        shells:entries.filter(([,item])=>item.previews).map(([id,item])=>({id,...item}))};
    }
    const rgb = (r,g,b,a) => 'rgba('+[r,g,b,a].join(',')+')';
    const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
    const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
    const depth = p => p[0]+p[1];
    const heightOf = (b,l) => l.name==='Ground'?0:l.name==='Cellar'?-l.height-.25:b.levels.find(f=>f.name==='Ground').height+.25;
    function sample(file,box) {
      const key=file+':'+box.join(',');
      if(swatches.has(key))return swatches.get(key);
      const loaded=img(file);
      if(!loaded.ok)return null;
      const c=mk(box[2],box[3]);
      c.getContext('2d').drawImage(loaded.im,...box,0,0,c.width,c.height);
      swatches.set(key,c);
      return c;
    }
    const bank=(x,y,w,h)=>sample('landmarks/bank-1.webp',[x,y,w,h]);
    const drum=(x,y,w,h)=>sample('landmarks/dojo-1.webp',[x,y,w,h]);
    const arch=n=>architecturePiece(1,n);
    function path(g,points) {
      g.beginPath();
      points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
      g.closePath();
    }
    // A full painted coupon can wrap a surface, or repeat at the specified architectural pitch.
    function surface(g,art,o,u,v,repeat,shade=0,base) {
      const ax=u[0]-o[0],ay=u[1]-o[1],bx=v[0]-o[0],by=v[1]-o[1];
      if(Math.abs(ax*by-ay*bx)<.006)return;
      g.save();
      g.transform(ax,ay,bx,by,o[0],o[1]);
      if(base){g.fillStyle=base;g.fillRect(0,0,1,1);}
      if(art){
        if(repeat){
          const pattern=g.createPattern(art,'repeat'),wx=art.width*repeat[0],hy=art.height*repeat[1];
          g.save();g.scale(1/wx,1/hy);g.fillStyle=pattern;g.fillRect(0,0,wx,hy);g.restore();
        }else g.drawImage(art,0,0,1,1);
      }
      if(shade){g.fillStyle=shade>0?rgb(36,28,23,shade):rgb(255,240,204,-shade);g.fillRect(0,0,1,1);}
      g.restore();
    }
    function floorFace(g,pr,art,x,y,w,h,z,shade=0) {
      surface(g,art,pr(x,y,z),pr(x+w,y,z),pr(x,y+h,z),[w/2,h/2],shade,'#8e7960');
    }
    function face(g,pr,art,a,b,lo,hi,repeat,shade=0,base) {
      surface(g,art,pr(...a,hi),pr(...b,hi),pr(...a,lo),repeat,shade,base);
    }
    function clip(g,points,fn){g.save();path(g,points);g.clip();fn();g.restore();}
    function outline(b,facade) {
      const surveyed=facade?.foundation?.points;
      if(surveyed?.length){
        const area=surveyed.reduce((s,p,i)=>{const n=surveyed[(i+1)%surveyed.length];return s+p[0]*n[1]-n[0]*p[1];},0);
        return area>0?surveyed:surveyed.slice().reverse();
      }
      return MeasuredFloor.outline(b,b.levels.find(level=>level.name==='Ground'));
    }
    function spans(points) {
      return points.map((a,i)=>{const b=points[(i+1)%points.length],len=distance(a,b);
        return {a,b,len,front:b[1]-a[1]-(b[0]-a[0])>1e-5};}).filter(s=>s.len>.002);
    }
    function inward(a,b) {
      const len=distance(a,b);
      return [(a[1]-b[1])/len,(b[0]-a[0])/len];
    }
    const shift=(p,n,d)=>[p[0]+n[0]*d,p[1]+n[1]*d];
    // Offset adjacent lines to their intersection. The same corner is reused by both bays,
    // including concave court corners and the curved segments around the training hall.
    function wallSections(b,points) {
      const width=regionalWallThickness;
      const inner=points.map((p,i)=>{
        const l=inward(points[(i+points.length-1)%points.length],p),r=inward(p,points[(i+1)%points.length]);
        const n=[l[0]+r[0],l[1]+r[1]],m=width/(1+l[0]*r[0]+l[1]*r[1]);
        return shift(p,n,m);
      });
      return spans(points).flatMap(s=>{
        const i=points.indexOf(s.a),innerA=inner[i],innerB=inner[(i+1)%points.length];
        return bays(b,s).map(part=>({...part,ia:mix(innerA,innerB,distance(s.a,part.a)/s.len),
          ib:mix(innerA,innerB,distance(s.a,part.b)/s.len)}));
      });
    }
    function capQuad(g,pr,art,pts,z) {
      const p=pts.map(q=>pr(...q,z));
      path(g,p);g.fillStyle='#aa8963';g.fill();
      if(!art)return;
      const w=art.width,h=art.height;
      triangle(g,art,[[0,0],[w,0],[w,h]],[p[0],p[1],p[2]]);
      triangle(g,art,[[0,0],[w,h],[0,h]],[p[0],p[2],p[3]]);
    }
    function post(g,pr,wood,x,y,width,lo,hi) {
      const r=width/2,corners=[[x-r,y-r],[x+r,y-r],[x+r,y+r],[x-r,y+r]];
      face(g,pr,wood,corners[1],corners[2],lo,hi,null,.20);
      face(g,pr,wood,corners[2],corners[3],lo,hi,null,.03);
      capQuad(g,pr,wood,corners,hi);
    }
    function wallEnds(g,pr,s,lo,hi,art,startHeight=0,endHeight=0) {
      for(const [a,b,joined] of [[s.b,s.ib,endHeight],[s.ia,s.a,startHeight]])
        if(hi>lo+joined+.001&&b[1]-a[1]>b[0]-a[0])face(g,pr,art,a,b,lo+joined,hi,null,.22,'#816546');
    }
    function dividerSections(partitions) {
      const ends=new Map(),key=p=>p[0].toFixed(5)+','+p[1].toFixed(5);
      for(const [i,{a,b}] of partitions.entries())for(const p of [a,b]){
        const joints=ends.get(key(p))||[];joints.push({i,n:inward(a,b)});ends.set(key(p),joints);
      }
      return partitions.map(({a,b},i)=>{
        const n=inward(a,b),along=[n[1],-n[0]],half=.07;
        // A shared corner or a branch meets the neighbouring return. Unshared ends at
        // doorways finish exactly at the survey's clear opening.
        const joints=p=>ends.get(key(p)).filter(j=>j.i!==i);
        const recess=p=>joints(p).some(j=>Math.abs(j.n[0]*n[0]+j.n[1]*n[1])<.05)?half:0;
        const start=shift(a,along,-recess(a)),end=shift(b,along,recess(b));
        return {a:shift(start,n,-half),b:shift(end,n,-half),ia:shift(start,n,half),ib:shift(end,n,half),
          mid:mix(a,b,.5),front:b[1]-a[1]>b[0]-a[0],start:joints(a).map(j=>j.i),end:joints(b).map(j=>j.i)};
      });
    }
    const geometryCache=new WeakMap();
    function levelGeometry(b,level) {
      let geo=geometryCache.get(level);
      if(!geo){
        const compiled=MeasuredFloor.compile(b,level,'paint-'+b.id),points=compiled.foundation.points;
        geo={points,walls:wallSections(b,points),dividers:dividerSections(compiled.partitions),flight:compiled.flight};
        geometryCache.set(level,geo);
      }
      return geo;
    }
    function recessedWindow(g,pr,b,a,e,n,lo,hi,hostLo,hostHi,shade,awning=false) {
      const stone=b.id===1,round=b.id===3,depth=.14;
      const jamb=stone?bank(18,318,23,48):arch('post_inner'),trim=stone?arch('foundation'):arch('cornice');
      const backA=shift(a,n,depth),backE=shift(e,n,depth),inner=.07;
      const glass=round?drum(118,520,54,114):b.id===5?sample('architecture/region-1.webp',[383,62,26,78]):bank(61,199,31,39);
      if(b.id===5){
        const middle=mix(backA,backE,.5);
        face(g,pr,glass,backA,middle,lo,hi,null,shade+.18,'#344653');
        face(g,pr,glass,middle,backE,lo,hi,null,shade+.23,'#344653');
        face(g,pr,jamb,mix(backA,backE,.478),mix(backA,backE,.522),lo,hi,null,.13);
      }else face(g,pr,glass,backA,backE,lo,hi,null,shade+.10,'#344653');
      face(g,pr,jamb,a,backA,lo,hi,null,.23);face(g,pr,jamb,backE,e,lo,hi,null,.21);
      capQuad(g,pr,trim,[a,e,backE,backA],hi);
      const wing=.075/distance(a,e),outA=mix(a,e,-wing),outE=mix(a,e,1+wing);
      for(const t of [[-wing,inner],[1-inner,1+wing]])
        face(g,pr,jamb,mix(a,e,t[0]),mix(a,e,t[1]),lo-.055,hi+.055,null,shade);
      face(g,pr,trim,outA,outE,hi,Math.min(hostHi,hi+.11),null,shade);
      const sillA=shift(outA,n,-.105),sillE=shift(outE,n,-.105);
      face(g,pr,trim,sillA,sillE,Math.max(hostLo,lo-.105),lo,null,shade);
      capQuad(g,pr,trim,[sillA,sillE,backE,backA],lo);
      if(awning){
        const fabric=sample('landmarks/casino-1.webp',[483,242,77,32]),frontA=shift(outA,n,-.31),frontE=shift(outE,n,-.31);
        surface(g,fabric,pr(...outA,hi+.24),pr(...outE,hi+.24),pr(...frontA,hi+.05));
        face(g,pr,fabric,frontA,frontE,hi-.08,hi+.05,null,shade);
      }
    }
    function axis(b,side,k) {return side==='S'?[k,b.h]:[b.w,k];}
    function bays(b,s) {
      const dx=s.b[0]-s.a[0],dy=s.b[1]-s.a[1],side=Math.abs(dy)<.0001&&Math.abs(s.a[1]-b.h)<.001?'S':
        Math.abs(dx)<.0001&&Math.abs(s.a[0]-b.w)<.001?'E':null;
      const i=side==='S'?0:1,lo=side?Math.min(s.a[i],s.b[i]):0,hi=side?Math.max(s.a[i],s.b[i]):0;
      const stops=[0,1];
      for(let k=1;k<Math.ceil(s.len/1.4);k++)stops.push(k/Math.ceil(s.len/1.4));
      if(side)for(const d of b.doors.filter(d=>d.side===side)){
        const width=d.widthTiles,center=d.k+d.span/2;
        for(const n of [center-width/2,center+width/2])if(n>lo&&n<hi)stops.push((n-s.a[i])/(s.b[i]-s.a[i]));
      }
      stops.sort((a,b)=>a-b);const out=[];
      for(let j=1;j<stops.length;j++){if(stops[j]-stops[j-1]<.00001)continue;
        const a=mix(s.a,s.b,stops[j-1]),e=mix(s.a,s.b,stops[j]),mid=(a[i]+e[i])/2;
        const door=side&&b.doors.find(d=>d.side===side&&Math.abs(mid-d.k-d.span/2)<d.widthTiles/2-.000001);
        out.push({a,b:e,door,side,front:s.front,mid:mix(a,e,.5)});
      }return out;
    }
    function darkSide(a,b){const len=distance(a,b);return Math.max(0,(b[1]-a[1])/len)*.15;}
    function windowOpening(b,s,a,e,lo,hi,frame){
      const index=Math.floor((s.mid[0]+s.mid[1])*1.17+b.id);
      const broad=b.id===1||b.id===5;
      if(lo<0||frame||hi-lo<=1.72||distance(s.a,s.b)<=.74||
        !(index%3===0||broad&&index%3!==1))return null;
      return {a:mix(a,e,broad?.14:.23),e:mix(a,e,broad?.86:.77),normal:inward(e,a),
        sill:lo+(b.id===1?.61:.84),head:Math.min(hi-.22,lo+(b.id===1?2.33:2.02)),
        mode:townWindowMode(1,b.x,b.y,index,Math.round(lo),{publicRoom:b.id<12})};
    }
    function rearRoomWindowFaces(b,project){
      const level=b.levels.find(l=>l.name==='Ground');
      return levelGeometry(b,level).walls.flatMap(s=>{
        if(s.front)return [];
        const opening=windowOpening(b,s,s.ib,s.ia,0,level.height,s.door);
        if(!opening||opening.mode==='closed')return [];
        const {a,e,sill,head}=opening;
        const at=(p,z)=>project(b.x+p[0],b.y+p[1],z);
        return [[at(a,head),at(e,head),at(e,sill),at(a,sill)]];
      });
    }
    function windowSegments(b,floor){
      const level=b.levels.find(l=>l.name===(floor===0?'Ground':'Upper'));
      if(!level||floor<0||floor>1)return [];
      const lo=heightOf(b,level),hi=lo+level.height;
      const {walls,points}=levelGeometry(b,level);
      const drum=floor===1&&b.id===3;
      const sections=drum?[...walls.filter(s=>!s.front),...drumBays(b,points)]:walls;
      return sections.flatMap(s=>{
        const opening=drum&&s.front?roundWindow(b,s,lo+.02,hi):
          windowOpening(b,s,s.front?s.a:s.ib,s.front?s.b:s.ia,lo,hi,!floor&&s.door);
        return opening?[[opening.a,opening.e]]:[];
      });
    }
    function paintWall(g,pr,b,s,bottom,height,upper,interior,cutHeight,before=height,after=height,sealed=false){
      const lo=bottom,hi=bottom+Math.min(height,cutHeight??height),h=hi-lo;
      if(h<=.015)return;
      const index=Math.floor((s.mid[0]+s.mid[1])*1.17+b.id),wide=distance(s.a,s.b);
      const frame=s.door&&!upper,opening=frame?s.door.heightMetres:0;
      if(frame&&hi<=lo+opening)return;
      const low=lo+opening,visible=hi-low;
      const strong=b.id===1,round=b.id===3;
      let material,pitch=1.9;
      if(round){material=drum(176,524,36,148);pitch=.59;}
      else if(strong){material=upper?bank(19,196,72,74):bank(14,315,28,57);pitch=1.8;}
      else{const closed=hi>lo+height-.01;
        material=arch(upper?'upper_plain':closed?'wall_plain':'foundation');}
      const a=s.front?s.a:s.ib,e=s.front?s.b:s.ia,n=inward(a,e),shade=darkSide(a,e);
      const cap=round?drum(276,132,61,9):strong?bank(23,375,81,12):arch('cornice');
      wallEnds(g,pr,s,lo,hi,strong?arch('foundation'):arch('side_wall'),Math.max(opening,before),Math.max(opening,after));
      const window=windowOpening(b,s,a,e,lo,hi,frame);
      g.save();
      if(window){
        const {a:glassA,e:glassE,sill,head}=window;
        g.beginPath();
        for(const [start,end,z0,z1] of [[a,e,low,hi],[glassA,glassE,sill,head]]){
          const panel=[pr(...start,z1),pr(...end,z1),pr(...end,z0),pr(...start,z0)];
          g.moveTo(...panel[0]);for(const p of panel.slice(1))g.lineTo(...p);g.closePath();
        }
        g.clip('evenodd');
      }
      regionalContinuousWall(g,pr,material,a,e,low,hi,round?'#945a33':strong?'#a99170':'#e1ceac',shade,pitch,round?2.6:2.4);
      if(!interior&&!upper&&!frame&&wide>.82&&index%5===2){
        const trimHeight=Math.min(.27,hi-low);
        const patch=[pr(...a,low),pr(...e,low),pr(...e,low+trimHeight*.7),
          pr(...mix(a,e,.66),low+trimHeight),pr(...mix(a,e,.30),low+trimHeight*.68),pr(...a,low+trimHeight*.85)];
        path(g,patch);g.fillStyle=b.id>=16?'rgba(76,75,58,.20)':'rgba(126,97,67,.10)';g.fill();
      }
      g.restore();
      if(window){
        if(sealed)recessedWindow(g,pr,b,window.a,window.e,n,window.sill,window.head,lo,hi,shade);
        if(lo>=0)townShutter(g,pr,{r:1},{...window,normal:[-n[0],-n[1]]});
        else recessedWindow(g,pr,b,window.a,window.e,n,window.sill,window.head,lo,hi,shade);
      }
      if(!frame&&!upper&&h>.25&&!round){
        const stone=strong?bank(22,371,107,20):arch('foundation');
        regionalContinuousWall(g,pr,stone,a,e,lo,lo+Math.min(.22,h*.35),'#97856c',shade,2,.22);
      }
      if(round||interior||hi<lo+height-.01){
        face(g,pr,cap,a,e,Math.max(low,hi-.12),hi,null,shade);
      }
      capQuad(g,pr,cap,[s.a,s.b,s.ib,s.ia],hi);
    }
    function roofHalf(g,pr,art,o,u,v,shade,[width,depth],phase){
      const along=Math.hypot(u[0]-o[0],u[1]-o[1])*1.5;
      const slope=Math.hypot((v[0]-o[0])*1.5,(v[1]-o[1])*1.5,v[2]-o[2]);
      regionalFace(g,art,pr(...o),pr(...u),pr(...v),'#766252',shade,[along/width,slope/depth],phase);
      return slope/depth;
    }
    function gabledRoof(g,pr,b,x,y,w,h,z){
      const cross=h>w,along=cross?h:w,across=cross?w:h,pitch=b.id===1?.58:.52,rise=across*pitch/2;
      const over=.15+.055*hash(b.x+x,b.y+y,585);
      const at=(long,short,high)=>cross?[x+short,y+long,high]:[x+long,y+short,high];
      const warehouse=b.id===16||b.id===17;
      const slate=[1,2,7,14,17].includes(b.id), timber=b.id===16;
      const family=slate?6:timber?2:1;
      const weather=RoofWeather.plan(1,b.x+x,b.y+y);
      const art=BakedRoof.field(family,weather.condition),measure=BakedRoof.metres(family);
      const phase=hash(b.x+x,b.y+y,583)*.79;
      const ridge=z+rise;
      // The end-wall gables have the same timber and plaster as the wall below them.
      for(const end of [0,along]){
        const left=at(end,0,z),right=at(end,across,z),top=at(end,across/2,ridge);
        clip(g,[pr(...left),pr(...top),pr(...right)],()=>{
          surface(g,arch('upper_plain'),pr(...at(end,0,ridge)),pr(...at(end,across,ridge)),pr(...left),[across/2,1],end===along?.12:0,'#d8bd94');
        });
      }
      const L=-over,H=along+over;
      const lap=roofHalf(g,pr,art,at(L,-over,z-.06),at(H,-over,z-.06),at(L,across/2,ridge),warehouse?.25:.19,measure,[phase,0]);
      roofHalf(g,pr,art,at(L,across/2,ridge),at(H,across/2,ridge),at(L,across+over,z-.06),warehouse?.19:cross?.14:.09,measure,[phase,lap]);
      const fascia= b.id===1?bank(168,186,84,8):arch('eave_front');
      for(const [i,[start,end,a,c]] of [[-over,across/2,z-.06,ridge],[across/2,across+over,ridge,z-.06]].entries()){
        const corners=[at(L,start,a),at(H,start,a),at(H,end,c),at(L,end,c)];
        RoofWeather.quad(g,pr,corners,weather,{face:i,edge:i,shade:i?.13:.23,bakedBase:true});
      }
      const p=at(L,across+over,z-.06),q=at(H,across+over,z-.06);
      face(g,pr,fascia,p.slice(0,2),q.slice(0,2),z-.245,z-.06,[along/1.7,1],cross?.12:0);
      for(const run of [[-over,across/2,z-.06,ridge],[across/2,across+over,ridge,z-.06]]){
        const [a,c,low,high]=run,start=at(H,a,low),end=at(H,c,high);
        regionalFace(g,fascia,pr(...start),pr(...end),pr(...at(H,a,low-.17)),'#66503c',.21);
      }
      const c=at(L,across/2,ridge),d=at(H,across/2,ridge);
      face(g,pr,b.id===1?bank(126,24,87,8):arch('ridge_run'),c.slice(0,2),d.slice(0,2),ridge-.055,ridge+.075,[along/1.6,1]);
      return ridge;
    }
    function triangle(g,art,uv,p) {
      if(!art)return;
      const [[x,y],[x1,y1],[x2,y2]]=uv,ux=x1-x,uy=y1-y,vx=x2-x,vy=y2-y,det=ux*vy-uy*vx;
      if(Math.abs(det)<1e-5)return;
      const [a,b,c]=p,ex=b[0]-a[0],ey=b[1]-a[1],fx=c[0]-a[0],fy=c[1]-a[1];
      const xx=(ex*vy-fx*uy)/det,xy=(ey*vy-fy*uy)/det,yx=(fx*ux-ex*vx)/det,yy=(fy*ux-ey*vx)/det;
      clip(g,p,()=>{g.transform(xx,xy,yx,yy,a[0]-xx*x-yx*y,a[1]-xy*x-yy*y);g.drawImage(art,0,0);});
    }
    const scaleRim=(b,points,scale)=>points.map(a=>mix([b.w/2,b.h/2],a,scale));
    function drumRoof(g,pr,b,pts,h) {
      const center=[b.w/2,b.h/2],weather=RoofWeather.plan(1,b.x,b.y);
      const art=BakedRoof.field(6,weather.condition),[width,depth]=BakedRoof.metres(6);
      clip(g,pts.map(p=>pr(...p,h)),()=>{
        regionalFace(g,art,pr(0,0,h),pr(b.w,0,h),pr(0,b.h,h),'#6e6863',.13,
          [b.w*1.5/width,b.h*1.5/depth],[hash(b.x,b.y,715),0]);
      });
      for(let i=0;i<pts.length;i++){
        const a=pts[i],e=pts[(i+1)%pts.length];
        if(i%3===1)RoofWeather.quad(g,pr,[[...a,h],[...e,h],
          [...mix(center,e,.60),h],[...mix(center,a,.60),h]],weather,{face:i,edge:0,shade:.2,bakedBase:true});
      }
    }
    function roundWindow(b,part,lo,hi){
      if(distance(part.a,part.b)<=.85||hi-lo<1.67)return null;
      const a=mix(part.a,part.b,.23),e=mix(part.a,part.b,.77),normal=inward(e,a);
      const bay=Math.round((part.a[0]+part.a[1])*7);
      return {a,e,sill:lo+.86,head:Math.min(hi-.26,lo+1.94),normal,
        mode:townWindowMode(1,b.x,b.y,bay,Math.round(lo),{publicRoom:true})};
    }
    function drumBays(b,points){
      return spans(points).filter(s=>s.front).flatMap(s=>bays({...b,doors:[]},s));
    }
    function roundCrown(g,pr,b,points,z,roofHeight) {
      const upper=b.levels.find(l=>l.name==='Upper'),drumEdge=MeasuredFloor.outline(b,upper);
      const band=(pts,lo,hi,material,windows=false)=>{
        for(const part of drumBays(b,pts)){
          const shade=darkSide(part.a,part.b),window=windows&&roundWindow(b,part,lo,hi);
          const wall=(a,e,z,top)=>regionalContinuousWall(g,pr,material,a,e,z,top,'#875d3a',shade,.73,2.6);
          if(window){
            const {a,e,sill,head}=window;
            wall(part.a,a,lo,hi);wall(e,part.b,lo,hi);
            wall(a,e,lo,sill);wall(a,e,head,hi);
            townShutter(g,pr,{r:1},window);
          }else wall(part.a,part.b,lo,hi);
        }
      };
      const brass=drum(273,129,81,21),wood=drum(240,169,78,55);
      const shoulder=scaleRim(b,points,1.025),upperEave=scaleRim(b,drumEdge,1.025);
      const lantern=scaleRim(b,points,.46),lanternEave=scaleRim(b,lantern,1.03);
      band(shoulder,z-.19,z+.018,brass);drumRoof(g,pr,b,shoulder,z+.018);
      band(drumEdge,z+.02,roofHeight,wood,true);band(upperEave,roofHeight-.14,roofHeight+.08,brass);drumRoof(g,pr,b,upperEave,roofHeight+.08);
      band(lantern,roofHeight+.09,roofHeight+1.25,wood);band(lanternEave,roofHeight+1.12,roofHeight+1.30,brass);drumRoof(g,pr,b,lanternEave,roofHeight+1.30);
    }
    const business=['','bank','guild','dojo','civic','casino','tavern','work','shop','healer','cartographer','stable'];
    function doorFace(b,d,pr,cut=false){
      const mid=d.k+d.span/2,width=d.widthTiles,low=0,high=roomWallHeight(d.heightMetres,true,cut);
      let a=axis(b,d.side,mid-width/2),e=axis(b,d.side,mid+width/2);
      // A viewer on the east face sees positive south running right-to-left.
      if(d.side==='E')[a,e]=[e,a];
      const polygon=[pr(...a,high),pr(...e,high),pr(...e,low),pr(...a,low)];
      return {a,e,low,high,polygon};
    }
    function doorWithinReveal(polygon,focus,radius=focus.r){
      const [a,b,c,d]=polygon,{x,y}=focus;
      return radius>0&&focus.transparency>0&&
        x+radius>=Math.min(a[0],b[0],c[0],d[0])&&x-radius<=Math.max(a[0],b[0],c[0],d[0])&&
        y+radius>=Math.min(a[1],b[1])&&y-radius<=Math.max(c[1],d[1]);
    }
    // Trace the inside of the same opening used by the door and its room preview.
    // Keep the sill on the floor plane, with no painted line across the walk.
    function innerDoorTrim(g,polygon,focus=null,radius=focus?.r) {
      const [leftTop,rightTop,rightFoot,leftFoot]=polygon;
      if(focus&&!doorWithinReveal(polygon,focus,radius))return;
      g.save();
      path(g,polygon);
      if(focus){
        g.moveTo(focus.x+6,focus.y);
        g.ellipse(focus.x,focus.y,6,13,0,0,Math.PI*2);
        g.clip('evenodd');
        // The even-odd hole can extend beyond the door.
        path(g,polygon);
      }
      g.clip();
      const inset=(p,q,foot)=>mix(mix(p,q,.065),foot,.023);
      g.beginPath();
      g.moveTo(...mix(leftFoot,rightFoot,.065));
      g.lineTo(...inset(leftTop,rightTop,leftFoot));
      g.lineTo(...inset(rightTop,leftTop,rightFoot));
      g.lineTo(...mix(rightFoot,leftFoot,.065));
      g.lineJoin='round';
      if(focus){
        const {x,y,transparency}=focus;
        const fade=(colour,alpha)=>{
          const edge=g.createRadialGradient(x,y,radius*.60,x,y,radius);
          edge.addColorStop(0,`rgba(${colour},${alpha*transparency})`);
          edge.addColorStop(1,`rgba(${colour},0)`);
          return edge;
        };
        g.strokeStyle=fade('14,29,21',1);
        g.lineWidth=3.8;
        g.stroke();
        g.strokeStyle=fade('156,207,144',.98);
        g.lineWidth=1.65;
        g.stroke();
      }else{
        g.strokeStyle='rgba(22,15,11,.83)';
        g.lineWidth=3.6;
        g.stroke();
        g.strokeStyle='rgba(217,188,140,.60)';
        g.lineWidth=1.05;
        g.stroke();
      }
      g.restore();
    }
    function doorLatch(g,pr,hinge,end,grade=0){
      face(g,pr,null,mix(hinge,end,.76),mix(hinge,end,.92),grade+.77,grade+.95,null,0,'#211b16');
      face(g,pr,null,mix(hinge,end,.78),mix(hinge,end,.91),grade+.83,grade+.90,null,0,'#c4a777');
    }
    function thresholdFrame(g,pr,a,e,high,normal,focus,key,r=1) {
      const stage=architecturePiece(r,'foundation'),grain=architecturePiece(r,'post_inner');
      const extend=(p,n)=>[p[0]+n*normal[0],p[1]+n*normal[1]];
      const pts=[pr(...a),pr(...e),pr(...a,high),pr(...e,high)];
      const min=Math.min(...pts.map(p=>p[0])),max=Math.max(...pts.map(p=>p[0]));
      const top=Math.min(...pts.map(p=>p[1])),bottom=Math.max(...pts.map(p=>p[1]));
      const glow=q=>{
        surface(q,stage,pr(...extend(a,-.03),.028),pr(...extend(e,-.03),.028),
          pr(...extend(a,.19),.028),null,-.23,'#b5a482');
        surface(q,null,pr(...extend(a,.11),.03),pr(...extend(e,.11),.03),
          pr(...extend(a,.18),.03),null,0,'#ded0a28c');
        for(const [p,far] of [[a,e],[e,a]]){
          face(q,pr,grain,p,extend(p,-.11),.02,high,null,-.04,'#aa8d67');
          face(q,pr,grain,p,mix(p,far,.027),.04,high,null,-.10,'#aa8d67');
        }
      };
      if(focus&&key>focus.depth&&focus.x+5>=min&&focus.x-5<=max&&focus.y+12>=top&&focus.y-12<=bottom){
        // Preserve the frame beyond the actor's silhouette, with the sill in grade.
        g.save();g.beginPath();g.rect(min-9,top-4,max-min+18,bottom-top+12);
        g.moveTo(focus.x+6,focus.y);g.ellipse(focus.x,focus.y,6,13,0,0,Math.PI*2);g.clip('evenodd');
        glow(g);g.restore();
      }else glow(g);
    }
    function eastDoorLeaf(g,pr,a,e,high,reverse){
      // Use the uninterrupted brown timber from the dojo wall. The inner
      // post artwork includes pale infill that reads as plaster across a leaf.
      const wood=drum(176,524,36,148),seam='rgba(43,24,16,.64)';
      face(g,pr,wood,a,e,.015,high,null,.14,'#69432a');
      for(const u of [.23,.47,.72]){
        face(g,pr,null,mix(a,e,u),mix(a,e,u+.023),.09,high-.08,null,0,seam);
      }
      for(const z of [.18,high-.25]){
        const start=mix(a,e,.05),end=mix(a,e,.95);
        surface(g,wood,pr(...start,z+.11),pr(...start,z),pr(...end,z+.11),null,.40,'#533420');
      }
      const handle=reverse?.27:.73;
      face(g,pr,null,mix(a,e,handle-.075),mix(a,e,handle+.075),.88,1.07,null,0,'#3b3227');
      face(g,pr,null,mix(a,e,handle-.024),mix(a,e,handle+.033),.94,1.03,null,0,'#c3a062');
    }
    function door(g,pr,b,d,open,cut=false) {
      const {a,e,high,polygon}=doorFace(b,d,pr,cut);
      const direction=[e[0]-a[0],e[1]-a[1]],length=distance(a,e),normal=d.side==='S'?[0,1]:[1,0];
      const offset=(p,dist)=>[p[0]+normal[0]*dist,p[1]+normal[1]*dist];
      const insideA=offset(a,-regionalWallThickness),insideB=offset(e,-regionalWallThickness),shade=d.side==='E'?.18:0;
      const hingeA=offset(a,-.025),hingeB=offset(e,-.025);
      const worn=b.id===3?'cornice':'foundation';
      // The sill belongs to the floor plane. Lay it in before the leaf so
      // the raised back edge cannot paint over the bottom of a closed door.
      surface(g,arch(worn),pr(...insideA,.018),pr(...insideB,.018),pr(...offset(a,.11),.018),null,b.id===3?-.09:.04);
      face(g,pr,arch('side_wall'),a,insideA,0,high,null,.24);
      face(g,pr,arch('side_wall'),insideB,e,0,high,null,.2);
      const swing=(p,q,ang)=>[p[0]+(q[0]-p[0])*Math.cos(ang)-normal[0]*distance(q,p)*Math.sin(ang),
        p[1]+(q[1]-p[1])*Math.cos(ang)-normal[1]*distance(q,p)*Math.sin(ang)];
      const leaf=b.id===3?drum(275,531,74,167):b.id===1?bank(245,296,41,93):arch('door');
      const angle=open*Math.PI*.46,center=mix(hingeA,hingeB,.5);
      const panel=(a,e,reverse=false)=>{
        if(cut)face(g,pr,leaf,a,e,.015,high-.04,null,shade,'#69432a');
        else if(d.side==='E'&&b.id!==3)eastDoorLeaf(g,pr,a,e,high,reverse);
        else{
          face(g,pr,leaf,a,e,.015,high,null,shade);
          doorLatch(g,pr,reverse?e:a,reverse?a:e);
        }
      };
      const drawLeaves=()=>{
        if(d.span===2){
          panel(hingeA,swing(hingeA,center,angle));
          panel(swing(hingeB,center,angle),hingeB,true);
        }else if(d.side==='S'){
          // A south-face single leaf folds behind the eastern jamb. The east-face
          // equivalent folds behind its southern jamb, clearing the street sightline.
          panel(swing(hingeB,hingeA,angle),hingeB,true);
        }else panel(hingeA,swing(hingeA,hingeB,angle));
      };
      if(cut){drawLeaves();return;}
      clip(g,polygon,drawLeaves);
      const trim=arch('post_front');
      for(const [p,polarity] of [[a,-1],[e,1]]){
        const outer=[p[0]+direction[0]/length*.09*polarity,p[1]+direction[1]/length*.09*polarity];
        face(g,pr,trim,outer,p,0,high+.16,null,shade);
      }
      const lintel=b.id===3?drum(240,447,147,65):b.id===1?bank(222,273,85,15):arch('cornice');
      face(g,pr,lintel,a,e,high,high+(b.id===3?.48:.16),null,shade);
      capQuad(g,pr,trim,[a,e,insideB,insideA],high);
      innerDoorTrim(g,polygon);
      if(b.id===5){
        const cardCrest=sample('landmarks/casino-1.webp',[324,167,66,47]);
        face(g,pr,cardCrest,mix(a,e,-.16),mix(a,e,1.16),high+.15,high+.56,null,shade);
      }
    }
    function signPanel(b,d,anchor,normal,pr,paired=false){
      const tangent=[normal[1],-normal[0]],wallTop=b.levels[0].height;
      const rail=wallTop-.23,hi=rail-.145,lo=hi-ServicePlaces.metres;
      const reach=.16+(paired?2:1)*ServicePlaces.metres/TallyportPlan.tileMetres;
      const a=shift(anchor,normal,.16),e=shift(anchor,normal,reach);
      const backA=shift(a,tangent,.108),backE=shift(e,tangent,.108);
      const front=pr(...a,hi)[0]>pr(...e,hi)[0]?[backE,backA]:[a,e];
      const polygon=[pr(...front[0],hi),pr(...front[1],hi),pr(...front[1],lo),pr(...front[0],lo)];
      const key=b.x+b.y+depth(mix(...front,.5));
      return {a,e,backA,backE,front,polygon,key,lo,hi,rail,anchor,normal,tangent,side:d.side};
    }
    const signMounts=new WeakMap();
    function signGeometry(b,pr,trade,paired){
      const d=b.doors[0],type=trade||business[b.id]||(b.id===18?'civic':null);
      if(!type||!d)return null;
      if(b.signWallOffset!=null){
        const normal=d.side==='S'?[0,1]:[1,0];
        return {...signPanel(b,d,axis(b,d.side,b.signWallOffset),normal,pr,paired),type};
      }
      let mount=signMounts.get(b);
      if(!mount){
        const level=b.levels.find(l=>l.name==='Ground'),walls=levelGeometry(b,level).walls;
        const project=(x,y,z)=>[16*(x-y),8*(x+y)-13.064*z];
        const windows=walls.filter(w=>w.front).map(w=>windowOpening(b,w,w.a,w.b,0,level.height,w.door)).filter(Boolean);
        const frame=poly=>[Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),
          Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))];
        const openings=b.doors.map(entry=>frame(doorFace(b,entry,project).polygon));
        for(const w of windows)openings.push(frame([project(...w.a,w.sill),project(...w.e,w.sill),
          project(...w.a,w.head),project(...w.e,w.head)]));
        const start=d.k+(d.span-d.widthTiles)/2,axisIndex=d.side==='S'?0:1;
        let best=Infinity;
        for(const offset of [.16,.33,.55,.78,1.05,1.3,1.65]){
          const k=start-offset;
          const wall=walls.find(w=>w.side===d.side&&!w.door&&
            k>Math.min(w.a[axisIndex],w.b[axisIndex])+.025&&k<Math.max(w.a[axisIndex],w.b[axisIndex])-.025);
          if(!wall)continue;
          const anchor=axis(b,d.side,k),normal=inward(wall.b,wall.a);
          const window=windowOpening(b,wall,wall.a,wall.b,0,level.height,false);
          if(window&&k>Math.min(window.a[axisIndex],window.e[axisIndex])-.04&&
            k<Math.max(window.a[axisIndex],window.e[axisIndex])+.04)continue;
          const [x,y,r,bot]=frame(signPanel(b,d,anchor,normal,project,paired).polygon);
          const overlap=openings.reduce((sum,[l,t,rr,bb])=>sum+
            Math.max(0,Math.min(r,rr)-Math.max(x,l))*Math.max(0,Math.min(bot,bb)-Math.max(y,t)),0);
          if(overlap<best){best=overlap;mount={anchor,normal};}
          if(best===0)break;
        }
        mount ||= {anchor:axis(b,d.side,start-.16),normal:d.side==='S'?[0,1]:[1,0]};
        signMounts.set(b,mount);
      }
      return {...signPanel(b,d,mount.anchor,mount.normal,pr,paired),type};
    }
    function sign(g,pr,s){
      const {a,e,backA,backE,front,lo,hi,rail,anchor,normal,tangent,type}=s;
      const wood=architecturePiece(s.region||1,'post_inner'),iron='#41332a';
      const mount=shift(anchor,normal,-.015),tip=shift(e,normal,.075),strap=shift(anchor,normal,.032);
      const left=shift(strap,tangent,-.035),right=shift(strap,tangent,.155);
      face(g,pr,null,left,right,rail-.45,rail+.058,null,0,'#36302a');
      face(g,pr,wood,mount,tip,rail-.091,rail,null,.17,'#61432e');
      capQuad(g,pr,wood,[mount,tip,shift(tip,tangent,.111),shift(mount,tangent,.111)],rail);
      const brace=shift(anchor,normal,.29);
      regionalFace(g,wood,pr(...strap,rail-.37),pr(...brace,rail-.065),
        pr(...strap,rail-.445),'#503a2b',.20);
      const back=front[0]===backE?[e,a]:[backA,backE];
      const outline=[[0,0],[1,0],[1,1],[0,1]];
      const edge=(p,q,[u,v])=>pr(...mix(p,q,u),hi-(hi-lo)*v);
      for(let i=0;i<outline.length;i++){
        const p=outline[i],q=outline[(i+1)%outline.length];
        harbourFill(g,[edge(...front,p),edge(...front,q),edge(...back,q),edge(...back,p)],
          i%3===0?'#a48355':'#67482d');
      }
      for(const at of [mix(a,e,.17),mix(a,e,.83)]){
        face(g,pr,null,at,shift(at,normal,.045),hi-.037,rail-.065,null,0,iron);
        harbourLine(g,[pr(...shift(at,normal,.012),hi+.025),pr(...shift(at,normal,.012),rail-.074)],'#af9470',.56);
      }
      if(s.highlight){g.save();g.shadowColor='#ffce55';g.shadowBlur=12;}
      face(g,pr,serviceSign(type,s.region||1,s.types?.[1]),...front,lo,hi);
      if(s.highlight)g.restore();
    }
    function facadeDecor(g,pr,b,top){
      if(b.id===1){
        const d=b.doors[0],k=d.k+.5;
        const l=[k-1.08,b.h+.12],r=[k+1.08,b.h+.12],peak=[k,b.h+.12];
        const verts=[pr(...l,top-.03),pr(...peak,top+1.20),pr(...r,top-.03)];
        // Gabled crest is the actual bank's gold scales, fitted to the cross-gable face.
        clip(g,verts,()=>face(g,pr,bank(187,106,156,89),l,r,top-.03,top+1.20));
        for(const end of [l,r]){
          const a=pr(...end,top),bb=pr(...peak,top+1.20),v=pr(end[0],end[1]-.96,top+.47);
          surface(g,bank(140,48,64,40),a,bb,v,[1.3,.8],end===l?.17:0);
        }
      }
      if([1,2,6,7,9,12,13,14,15].includes(b.id))chimney(g,pr,b,top);
    }
    function chimney(g,pr,b,top) {
      const cx=b.w*.69,cy=b.h*.56,pitch=b.id===1?.58:.52,cross=b.h>b.w;
      const roofZ=(x,y)=>top+pitch*Math.min(cross?x:y,cross?b.w-x:b.h-y);
      const rect=(w,h)=>[[cx-w/2,cy-h/2],[cx+w/2,cy-h/2],[cx+w/2,cy+h/2],[cx-w/2,cy+h/2]];
      const base=rect(.64,.50),flashing=rect(.83,.70),coping=rect(.74,.60),mouth=rect(.39,.26);
      const z=Math.max(...base.map(p=>roofZ(...p)))+.96;
      const stone=sample('architecture/region-1.webp',[307,590,81,76]),metal=bank(140,48,64,40),rim=bank(20,373,81,13);
      surface(g,metal,pr(...flashing[0],roofZ(...flashing[0])+.03),pr(...flashing[1],roofZ(...flashing[1])+.03),
        pr(...flashing[3],roofZ(...flashing[3])+.03));
      for(const [i,j,shade] of [[1,2,.25],[2,3,.045]]){
        const a=base[i],e=base[j];
        clip(g,[pr(...a,z),pr(...e,z),pr(...e,roofZ(...e)),pr(...a,roofZ(...a))],
          ()=>face(g,pr,stone,a,e,z-1.8,z,null,shade));
        face(g,pr,rim,coping[i],coping[j],z-.05,z+.15,null,shade);
      }
      capQuad(g,pr,rim,coping,z+.15);
      path(g,mouth.map(p=>pr(...p,z+.151)));g.fillStyle='#28231f';g.fill();
    }
    function exterior(g,pr,b,points) {
      const levels=b.levels.filter(l=>l.name!=='Cellar'),wall=wallSections(b,points).filter(s=>s.front);
      let top=0;
      for(const [i,l] of levels.entries()){
        if(b.id!==3||i===0)for(const s of wall)paintWall(g,pr,b,s,top,l.height,i>0,false);
        if(b.id===3&&i===0)for(const s of wall)face(g,pr,drum(273,129,81,21),s.a,s.b,top+l.height-.16,top+l.height,null,darkSide(s.a,s.b));
        if(i<levels.length-1)for(const s of wall)face(g,pr,b.id===3?drum(273,129,81,21):arch('cornice'),s.a,s.b,top+l.height,top+l.height+.25,null,darkSide(s.a,s.b));
        top+=l.height+(i<levels.length-1?.25:0);
      }
      if(b.id===3)roundCrown(g,pr,b,points,levels[0].height+.25,top);
      else{
        const court=levels[0].rooms.find(q=>q.n==='Open court');
        if(court){
          gabledRoof(g,pr,b,court.w,0,b.w-court.w,b.h,top);
          gabledRoof(g,pr,b,0,court.h,court.w,b.h-court.h,top-.10);
        }else gabledRoof(g,pr,b,0,0,b.w,b.h,top);
        facadeDecor(g,pr,b,top);
      }
    }
    // Cache only the sealed shell. Animated leaves and all occupied rooms are live.
    // The street view uses the same room layers, physical floor and light as the
    // occupied view. Only paint surfaces on the far side of each surveyed opening.
    function doorwayRooms(pr,b,points,facade){
      const level=b.levels.find(l=>l.name==='Ground'),layers=[];
      const flat=typeof fieldLab!=='undefined'&&fieldLab?.flatRooms;
      if(!flat)occupiedRoom(b,level,facade,points,pr,(key,paint)=>layers.push([key,paint]),null,true);
      layers.sort((a,e)=>a[0]-e[0]);
      const previews=b.doors.map(d=>{
        const {polygon}=doorFace(b,d,pr),limit=b.x+b.y+depth(axis(b,d.side,d.k+d.span/2));
        const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
        const x=Math.floor(Math.min(...xs)),y=Math.floor(Math.min(...ys));
        const w=Math.ceil(Math.max(...xs))-x,h=Math.ceil(Math.max(...ys))-y;
        const canvas=mk(w*shellScale,h*shellScale),g=canvas.getContext('2d');
        g.scale(shellScale,shellScale);g.translate(-x,-y);
        clip(g,polygon,()=>{
          g.fillStyle='#5e4834';g.fillRect(x,y,w,h);
          for(const [key,paint] of layers){if(key>=limit)break;paint(g);}
        });
        return {canvas,x,y,w,h,polygon};
      });
      const complete=flat||!!worldPiece('floor1')&&img(TALLY_INTERIOR_ATLAS).ok&&level.fit.every(([name])=>!fixtures[name]||!!fittingArt(fixtures[name][0]));
      return {previews,complete};
    }
    // Two concurrent decodes across all towns. Transfer each into its local shell.
    // A missed or failed file leaves the modular exterior playable.
    const paintings=new Map(), requests=[], seenPaintings=new Set();
    let pending=0,evictions=0,paintBuilds=0;
    function paintedStats(){
      let bytes=0;
      for(const p of paintings.values())if(p.im)bytes+=4*p.im.width*p.im.height;
      return {bytes,loaded:seenPaintings.size,evictions,builds:paintBuilds,pending:pending+requests.length,
        failed:[...paintings].filter(([,p])=>p.failed).map(([id])=>id)};
    }
    function pumpPaintings(){
      while(pending<2&&requests.length){
        const id=requests.shift(),entry=paintings.get(id),im=new Image();
        ++pending;im.decoding='async';
        im.src=typeof id==='number'?'art/landmarks/tally-'+id+'.webp':'art/places/'+id+'.webp';
        im.decode().then(()=>{
          seenPaintings.add(id);entry.im=im;
          // Drop unused decodes when the player has left the district.
          while(paintedStats().bytes>6*1024*1024){
            const old=[...paintings].find(([k,p])=>p.im&&k!==id);
            if(!old)break;
            paintings.delete(old[0]);evictions++;
          }
        },()=>{entry.failed=true;}).finally(()=>{pending--;pumpPaintings();});
      }
    }
    function painting(id,take=false){
      if(!paintings.has(id)){paintings.set(id,{});requests.push(id);pumpPaintings();}
      const image=paintings.get(id).im;
      if(image&&take)paintings.delete(id);
      return image;
    }
    function shell(b,points,facade){
      const key=b.id,stored=cache.get(key);
      const snow=RoofWeather.ready()?RoofWeather.snowLevel(1):0;
      const painted=stored?.painted&&stored.snow===snow?stored.canvas:painting(key);
      if(!painted&&stored?.painted)return stored;
      if(stored&&(!painted||stored.painted)&&stored.snow===snow&&(stored.version===artVer||stored.complete)){cache.delete(key);cache.set(key,stored);return stored;}
      if(stored){bytes-=stored.bytes;cache.delete(key);}
      const scale=shellScale,px=b.h*16+6,py=20+Math.ceil((b.levels.filter(l=>l.name!=='Cellar').reduce((sum,l)=>sum+l.height+.25,0)+4)*14),w=(b.w+b.h)*16+14,h=py+(b.w+b.h)*8+12;
      const canvas=mk(Math.ceil(w*scale),Math.ceil(h*scale)),g=canvas.getContext('2d');
      g.scale(scale,scale);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      const pr=(x,y,z=0)=>[px+(x-y)*16,py+(x+y)*8-z*(16*Math.sqrt(1.5)/1.5)];
      const {previews,complete:furnished}=doorwayRooms(pr,b,points,facade);
      if(painted){
        g.drawImage(painted,0,0,w,h);
        if(snow&&painted!==stored?.canvas){
          const eaves=b.levels.reduce((h,l)=>l.name==='Cellar'?h:h+l.height+.25,-.25);
          RoofWeather.paintedSnow(g,pr,b,eaves,1);
        }
        paintings.delete(key);paintBuilds++;
      }else exterior(g,pr,b,points);
      g.save();g.globalCompositeOperation='destination-out';
      g.fillStyle='#000';
      for(const {polygon} of previews){path(g,polygon);g.fill();}
      g.restore();
      const complete=furnished&&IMG['architecture/region-1.webp']?.ok&&IMG['landmarks/bank-1.webp']?.ok&&
        (b.id!==3||IMG['landmarks/dojo-1.webp']?.ok)&&(b.id!==5||IMG['landmarks/casino-1.webp']?.ok);
      const size=c=>c.width*c.height*4;
      const opacity=buildingOpacity(g.getImageData(0,0,canvas.width,canvas.height).data);
      const item={canvas,opacity,previews,px,py,w,h,snow,version:artVer,painted:!!painted,
        complete:painted?furnished:complete,bytes:size(canvas)+opacity.byteLength+
        previews.reduce((sum,p)=>sum+size(p.canvas),0)};
      cache.set(key,item);bytes+=item.bytes;shellBuilds++;
      trimShells();
      return item;
    }
    // Fade each obstruction as a unit so its plaster, trim and windows agree.
    function reveal(g,draw,focus,box){
      if(!focus||!box||!g.getTransform||g.canvas.width<2){draw(g);return;}
      const {x,y,r,transparency}=focus;
      const m=g.getTransform(),scale=m.a;
      // Use the same obstruction raster at every opacity and radius setting.
      // Include the maximum Settings radius and two pixels for antialiasing.
      const pad=2,reach=Math.max(64,r)+pad;
      if(x+reach<=box[0]||x-reach>=box[2]||y+reach<=box[1]||y-reach>=box[3]){draw(g);return;}
      const centerX=x*scale+m.e,centerY=y*scale+m.f,radius=r*scale;
      const x0=Math.max(0,Math.floor((box[0]-pad)*scale+m.e));
      const y0=Math.max(0,Math.floor((box[1]-pad)*scale+m.f));
      const x1=Math.min(g.canvas.width,Math.ceil((box[2]+pad)*scale+m.e));
      const y1=Math.min(g.canvas.height,Math.ceil((box[3]+pad)*scale+m.f));
      const w=x1-x0,h=y1-y0;
      if(w<=0||h<=0){draw(g);return;}
      revealLayer ||= mk(1,1);
      if(revealLayer.width<w||revealLayer.height<h){
        if(revealLayer.width<w)revealLayer.width=w;
        if(revealLayer.height<h)revealLayer.height=h;
        trimShells();
      }
      const q=revealLayer.getContext('2d'),cx=centerX-x0,cy=centerY-y0;
      // Paint the whole visible bay once. An inverse clip on the live canvas
      // can change texture sampling even past the edge of the reveal.
      q.clearRect(0,0,w,h);
      q.save();
      q.beginPath();q.rect(0,0,w,h);q.clip();
      q.setTransform(m.a,m.b,m.c,m.d,m.e-x0,m.f-y0);
      q.imageSmoothingEnabled=g.imageSmoothingEnabled;
      q.imageSmoothingQuality=g.imageSmoothingQuality;
      draw(q);
      q.restore();
      if(transparency&&cx+radius>0&&cx-radius<w&&cy+radius>0&&cy-radius<h){
        const brush=q.createRadialGradient(cx,cy,radius*.60,cx,cy,radius);
        brush.addColorStop(0,'rgba(0,0,0,'+transparency+')');brush.addColorStop(1,'transparent');
        q.save();
        q.globalCompositeOperation='destination-out';
        q.fillStyle=brush;
        const below=revealBelowWaist(r)/r,split=Math.round(cy);
        if(split>0)q.fillRect(0,0,w,split);
        if(split<h){
          q.setTransform(1,0,0,below,0,split*(1-below));
          q.fillRect(0,split,w,(h-split)/below);
        }
        q.restore();
      }
      g.save();g.setTransform(1,0,0,1,0,0);
      g.drawImage(revealLayer,0,0,w,h,x0,y0,w,h);g.restore();
    }
    function shellOverlap(item,origin,scale,edges,focus,base){
      if(!focus)return false;
      const {x,y,depth:hero}=focus,n=shellScale;
      const px=(x-origin[0])/scale+item.px,py=(y-origin[1])/scale+item.py;
      const x0=Math.max(0,Math.floor((px-4)*n)),x1=Math.min(item.canvas.width,Math.ceil((px+4)*n));
      const y0=Math.max(0,Math.floor((py-9)*n)),y1=Math.min(item.canvas.height,Math.ceil((py+9)*n));
      if(x0>=x1||y0>=y1)return false;
      const key=[x0,x1,y0,y1,hero].join(',');
      if(item.probe?.key===key)return item.probe.hit;
      const depthAt=sourceX=>MeasuredFloor.frontDepth(edges,(sourceX/n-item.px)/16)+base-.04;
      let hit=false;
      if(Math.max(depthAt(x0),depthAt(x1),depthAt((x0+x1)/2))>hero){
        const width=item.canvas.width;
        for(let col=x0;col<x1&&!hit;col++)if(depthAt(col+.5)>hero){
          for(let row=y0;row<y1;row++)if(buildingOpaqueAt(item.opacity,row*width+col)){hit=true;break;}
        }
      }
      item.probe={key,hit};return hit;
    }
    function drawShell(b,points,pr,add,focus,facade,order,companion,stripBounds){
      const item=shell(b,points,facade),origin=pr(0,0,0),scale=(pr(1,0,0)[0]-origin[0])/16,edges=spans(points).filter(s=>s.front);
      const unit=shellScale,cols=Math.ceil(item.w/16),base=b.x+b.y;
      // Tamsin rounds the next corner first. A different roof can hide
      // her while leaving the player's sightline completely clear.
      const subject=shellOverlap(item,origin,scale,edges,focus,base)?focus:
        companion&&shellOverlap(item,origin,scale,edges,companion,base)?companion:null;
      const top=origin[1]-item.py*scale,height=item.h*scale;
      // Keep each source cut intact. Wider blits can sample a different
      // texel at a 2x to 3x midpoint, even on the same camera grid.
      for(let i=0;i<cols;i++){
        const x=i*16,w=Math.min(16,item.w-x),dx=(x+w/2-item.px)/16;
        const left=origin[0]+(x-item.px)*scale,width=w*scale;
        if(stripBounds&&(left+width<stripBounds.left||left>stripBounds.right||
          top+height<stripBounds.top||top>stripBounds.bottom))continue;
        const d=MeasuredFloor.frontDepth(edges,Math.max(-b.h+.01,Math.min(b.w-.01,dx)));
        if(!Number.isFinite(d)&&Math.abs(dx)>.5+Math.max(b.w,b.h))continue;
        const key=order(base+(Number.isFinite(d)?d:b.w+b.h)-.04,(x-item.px)/16,(x+w-item.px)/16);
        const draw=g=>g.drawImage(item.canvas,x*unit,0,w*unit,item.canvas.height,left,top,width,height);
        if(subject&&key>subject.depth){
          const box=[left,top,left+width,top+height];
          add(key,g=>reveal(g,draw,subject,box));
        }else add(key,draw);
      }
      return {item,origin,scale};
    }
    // Source files are painted in a raised frontal view. Register the lip separating
    // the upper surface from the vertical face before projecting either plane.
    // [source key, height (m), front lip as fraction of source height, native long axis, support]
    const fixtures={
      'Teller counter':['f1_bankctr',1.15,.37,'x','case'], 'Writing desk':['fittings_9',.90,.56,'x','table'],
      'Audit desk':['fittings_9',.90,.56,'x','table'],'Deed shelves':['fittings_8',1.8,.13,'x','case'],
      'Strongboxes':['f1_strongbox',.76,.32,'x','case'],'Roll cabinet':['map_cabinet',1.6,.19,'x','case'],
      'Meeting table':['f1_ltable',.83,.54,'x','table'],'Training dummy':['dj_dummy',1.72,0,'x','upright'],
      'Equipment rack':['dj_rack',1.65,.13,'x','upright'],'Study desks':['fittings_9',.85,.57,'x','table'],
      'Cargo scale':['f1_counter',.99,.5,'x','table'],'Exchange counter':['f1_bankctr',1.05,.38,'x','case'],
      'Chart table':['chart_counter',1.02,.53,'x','table'],'Poker table':['venue_poker',.87,.55,'x','table'],
      'Wheel':['venue_wheel',.96,.60,'x','table'],'Blackjack table':['venue_blackjack',.87,.56,'x','table'],
      'Tap bench':['f1_bar',1,.41,'x','case'],'Kitchen range':['f1_hearth',1.62,.26,'x','case'],
      'Bunks':['f1_bed',.62,.82,'y','case'],'Guest bed':['f1_bed',.62,.82,'y','case'],
      'Anvil':['fittings_2',1.02,.22,'x','upright'],'Tool rack':['fittings_1',1.6,.12,'x','upright'],
      'Sales counter':['f1_counter',1.0,.48,'x','case'],'Stock shelves':['f1_shelf',1.65,.13,'x','case'],
      'Dispensary cabinet':['f1_cupboard',1.68,.17,'x','case'],'Ward bed':['f1_bed',.60,.82,'y','case'],
      'Roll rack':['scroll_rack',1.45,.18,'x','case'],'West manger':['venue_trough',.76,.36,'x','case'],
      'Center manger':['venue_trough',.76,.36,'x','case'],'East manger':['venue_trough',.76,.36,'x','case'],
      'Saddle rack':['fittings_14',1.5,.19,'x','upright'],'Net frame':['pi_fishrack',1.51,.13,'x','upright'],
      'Chart desk':['fittings_9',.85,.57,'x','table'],'Wick rack':['scroll_rack',1.35,.18,'x','case'],
      'Bed':['f1_bed',.62,.82,'y','case'],'Rope rack':['dock_1',.73,.72,'x','rope'],
      'Tally desk':['fittings_9',.88,.57,'x','table'],'Bonded crates':['dock_2',1.54,.28,'x','upright'],
      'Barrel cradle':['f1_kegs',.96,.48,'x','case'],'Dispatch desk':['fittings_9',.90,.57,'x','table'],
      'Ledger shelves':['fittings_8',1.8,.13,'x','case'],'Permits counter':['f1_bankctr',1.08,.38,'x','case'],
      'Patron seat':['venue_seat',.49,.32,'x','table'],'Square bench':['f1_bench',.49,.40,'x','table'],
      'Work bench':['f1_ltable',.90,.54,'x','table'],
      'Drafting counter':['f1_counter',1.08,.48,'x','case'],
      'Drafting desk':['fittings_9',.90,.57,'x','table'],
      'Plan cabinet':['map_cabinet',1.57,.16,'x','case'],
      'Waiting bench':['f1_bench',.52,.40,'x','table'],
      'Document shelves':['fittings_8',1.76,.13,'x','case'],
      'Temple lectern':['chart_counter',1.13,.53,'x','table'],
      'Reception counter':['f1_bankctr',1.11,.37,'x','case'],
      'Council table':['f8_ltable',.86,.54,'x','table'],
      'Council chair':['venue_seat',.92,.32,'x','table'],
      'Chest':['f1_chest',.66,.39,'x','case']
    };
    function fittingArt(name){
      if(name.startsWith('venue_'))return venuePiece(name)?.c;
      if(name.startsWith('dj_')||name.startsWith('pi_'))return artProp(name,1)?.c;
      return worldPiece(name);
    }
    const imageSections=new WeakMap();
    function section(im,fraction,top){
      let stored=imageSections.get(im);if(!stored){stored=new Map();imageSections.set(im,stored);}
      const cutY=Math.max(1,Math.min(im.height-1,Math.round(im.height*fraction))),key=top?cutY:-cutY;
      if(!stored.has(key)){const y=top?0:cutY,c=mk(im.width,top?cutY:im.height-cutY);
        c.getContext('2d').drawImage(im,0,y,im.width,c.height,0,0,im.width,c.height);stored.set(key,c);}
      return stored.get(key);
    }
    function grandAtlasDesk(g,pr,x,y,w,d,z){
      const wood=drum(176,524,36,148),hi=z+.99;
      const p=[x,y],q=[x+w,y],r=[x+w,y+d],s=[x,y+d],rim=.075;
      for(const [u,v] of [[.08,.08],[.84,.08],[.08,.84],[.84,.84]])
        post(g,pr,wood,x+u*w,y+v*d,.14,z,hi-.09);
      face(g,pr,wood,q,r,hi-.15,hi,null,.24);
      face(g,pr,wood,s,r,hi-.15,hi,null,.08);
      capQuad(g,pr,wood,[p,q,r,s],hi);
      const art=worldPiece('grand_atlas');
      if(!art)return;
      const frame=[[x+rim,y+rim],[x+w-rim,y+rim],[x+w-rim,y+d-rim],[x+rim,y+d-rim]].map(v=>pr(...v,hi+.004));
      // Rectify the painted parchment from the original trapezoid onto
      // the horizontal tabletop. The painted legs are replaced by the
      // physical desk above, so they cannot skew with the map.
      triangle(g,art,[[25,3],[262,3],[282,112]],[frame[0],frame[1],frame[2]]);
      triangle(g,art,[[25,3],[282,112],[6,112]],[frame[0],frame[2],frame[3]]);
    }

    const furnitureSettings = {
      'drafting-desk': [['navigation-chart',-.21,0],['desk-compass',.48,-.13]],
      'reading-table': [['book-open',-.19,.05],['cup',.29,.09]],
      'dining-table': [['meal',-.22,.03],['cup',.18,-.15],['plate',.37,.12]],
    };
    const furnishingMetres = 1.5;
    function furnishingObject(g,pr,id,pose,z,settings=[]) {
      const geometry=BW_FURNISHINGS,definition=geometry.get(id);
      const ground=([x,y])=>[x,y];
      const [a,b,c,d]=geometry.footprint(id,pose).map(ground);
      const wood=drum(176,524,36,148);
      if(!wood)return;
      if(definition.art==='bookcase'){
        const art=pose.caseStock==='scrolls'?worldPiece('scroll_rack'):
          tallyInteriorSprite(pose.caseStock==='ledgers'?19:pose.caseStock==='folios'?4:42);
        const floor=(pose.z??0)*furnishingMetres,height=1.64;
        if(!art)return;
        // The side and cap carry the depth from the painted front to the wall.
        face(g,pr,wood,a,d,z+floor,z+floor+height,null,.28);
        face(g,pr,wood,b,c,z+floor,z+floor+height,null,.28);
        capQuad(g,pr,wood,[a,b,c,d],z+floor+height);
        face(g,pr,art,d,c,z+floor,z+floor+height);
        return;
      }
      const top=geometry.surface(id,pose,'top').height*furnishingMetres;
      const [[left,back],,[right,front]]=definition.outline;
      for(const u of [left+.09,right-.16])for(const v of [back+.07,front-.15]){
        const points=[[u,v],[u+.08,v],[u+.08,v+.08],[u,v+.08]].map(p=>ground(geometry.transform(pose,p)));
        for(let i=0;i<4;i++)face(g,pr,wood,points[i],points[(i+1)%4],z,z+top-.075,null,i%2?.26:.09);
      }
      for(const [i,[from,to]] of [[a,b],[b,c],[c,d],[d,a]].entries())
        face(g,pr,wood,from,to,z+top-.13,z+top,null,i%2?.24:.08);
      capQuad(g,pr,wood,[a,b,c,d],z+top);
      furnishingProps(g,pr,id,pose,z,settings);
    }

    function furnishingProps(g,pr,id,pose,z,settings) {
      const geometry=BW_FURNISHINGS;
      const project=([x,y,height])=>pr(x,y,z+height*furnishingMetres);
      for(const [prop,x,y] of settings){
        const at=geometry.placeProp(id,pose,'top',prop,{x,y});
        if(!at)continue;
        const [p,q,r,s]=geometry.footprint(prop,at).map(project);
        if(prop==='map'||prop==='navigation-chart'){
          const map=worldPiece('grand_atlas');
          if(map){
            triangle(g,map,[[25,3],[262,3],[282,112]],[p,q,r]);
            triangle(g,map,[[25,3],[282,112],[6,112]],[p,r,s]);
          }
          continue;
        }
        const cartographyProp=['desk-compass','ink-parchment','study-lantern','rolled-chart'].includes(prop);
        const art=cartographyProp?worldPiece(geometry.get(prop).art):prop==='cup'?sample('venues/fittings.webp',[373,350,22,23]):
          prop==='plate'?sample('venues/fittings.webp',[364,370,26,15]):
          prop==='meal'?sample('venues/fittings.webp',[342,352,25,27]):
          venuePiece(geometry.get(prop).art)?.c;
        if(!art)continue;
        if(prop==='plate')surface(g,art,p,q,s);
        else{
          const [sx,sy]=project(geometry.contact(prop,at));
          const unit=Math.abs(pr(1,0,z)[0]-pr(0,0,z)[0]);
          const [[left],[right]]=geometry.get(prop).outline;
          const width=cartographyProp?unit*(right-left)*1.19:
            prop==='cup'?unit*.24:unit*(prop==='meal'?.46:.54);
          const height=width*art.height/art.width;
          g.drawImage(art,sx-width/2,sy-height*(cartographyProp?.96:.82),width,height);
        }
      }
    }

    function furnishingBase([name,x,y,w,h]){
      const margin=w<1?.03:.09;
      return [x+margin,y+margin,w-2*margin,h-2*margin];
    }

    function furnishing(g,pr,f,z){
      const [name,x,y,w,h]=f,entry=fixtures[name];
      if(!entry)return;
      const [key,height,lip,native,support]=entry,art=name==='Anvil'?sample('world/interiors.webp',[488,194,38,49]):fittingArt(key);
      if(!art)return;
      const turn=(w<h)!==(native==='y'),margin=w<1?.03:.09,ww=w-margin*2,hh=h-margin*2;
      const pos=(u,v)=>turn?[x+margin+v*ww,y+margin+(1-u)*hh]:[x+margin+u*ww,y+margin+v*hh];
      const xy=(u,v,high)=>pr(...pos(u,v),z+high);
      const shadow=[xy(.04,.05,.02),xy(.98,.05,.02),xy(.98,.99,.02),xy(.04,.99,.02)];
      path(g,shadow);g.fillStyle='rgba(49,38,27,.16)';g.fill();
      if(support==='upright'){
        const timber=drum(176,524,36,148);
        if(name==='Bonded crates'){
          const boards=sample('world/harbor.webp',[599,1003,20,19]);
          for(const [u,v,size,stack] of [[.03,.12,.52,0],[.49,.29,.45,0],[.15,.19,.41,.67]]){
            const lo=z+stack,hi=lo+.71;
            face(g,pr,boards,pos(u+size,v),pos(u+size,v+size),lo,hi,null,.24);
            face(g,pr,boards,pos(u,v+size),pos(u+size,v+size),lo,hi,null,.04);
            capQuad(g,pr,boards,[pos(u,v),pos(u+size,v),pos(u+size,v+size),pos(u,v+size)],hi);
          }
          return;
        }
        // Wall racks and free-standing equipment have feet and two returns. Their
        // ironwork, tools and straps remain on the painted front.
        for(const u of [.06,.88]){
          const end=pos(u+.07,.65);
          face(g,pr,timber,pos(u+.07,.20),end,z,z+height*.91,null,.2);
          capQuad(g,pr,timber,[pos(u,.2),pos(u+.07,.2),end,pos(u,.65)],z+height*.91);
          face(g,pr,timber,pos(u,.15),pos(u,.85),z,z+.10);
        }
        surface(g,art,xy(0,.65,height),xy(1,.65,height),xy(0,.65,0),null,turn?.10:0);
        return;
      }
      const body=section(art,lip,false),top=section(art,lip,true),edge=turn?0:1;
      const wood=drum(176,524,36,148);
      if(name==='Council table'){
        for(const [u,v] of [[.06,.14],[.87,.14],[.06,.75],[.87,.75]]){
          face(g,pr,wood,pos(u,v+.11),pos(u+.07,v+.11),z,z+height-.12,null,.1);
          face(g,pr,wood,pos(u+.07,v),pos(u+.07,v+.11),z,z+height-.12,null,.26);
        }
        face(g,pr,wood,pos(1,0),pos(1,1),z+height-.13,z+height,null,.28);
        face(g,pr,wood,pos(0,1),pos(1,1),z+height-.13,z+height,null,.1);
        capQuad(g,pr,wood,[pos(0,0),pos(1,0),pos(1,1),pos(0,1)],z+height);
        for(const [u,v,key] of [[.24,.32,'ink_parchment'],[.62,.52,'rolled_maps']]){
          const papers=fittingArt(key);
          if(papers)surface(g,papers,xy(u,v,height+.01),xy(u+.16,v,height+.01),xy(u,v+.32,height+.01));
        }
        return;
      }
      if(support==='table'){
        face(g,pr,body,pos(0,.07),pos(1,.07),z,z+height,null,.12);
        face(g,pr,wood,pos(edge,0),pos(edge,1),z+height-.14,z+height,null,.19);
      }else face(g,pr,wood,pos(edge,0),pos(edge,1),z+.04,z+height,[1,1],.17);
      face(g,pr,body,pos(0,1),pos(1,1),z,z+height,null,turn?.12:0);
      surface(g,top,xy(0,0,height),xy(1,0,height),xy(0,1,height));
      if(support==='rope')surface(g,art,xy(.06,0,height+.015),xy(.94,0,height+.015),xy(.06,1,height+.015));
      if(name==='Cargo scale'){
        const scales=sample('world/interiors.webp',[602,583,35,27]);
        surface(g,scales,xy(.24,.60,height+.66),xy(.73,.60,height+.66),xy(.24,.60,height+.01));
      }
    }
    function streetFitting(g,pr,kind,x,y,w,h) {
      if(kind==='shipFountain'){
        const art=img('landmarks/ship-fountain.webp',false,false);
        if(!art.ok)return false;
        const [cx,cy]=pr(x+w/2,y+h/2),width=TallyportPlan.fountain.diameter*16*Math.SQRT2;
        const height=width*art.im.height/art.im.width;
        g.drawImage(art.im,cx-width/2,cy+width/4-height,width,height);
        return true;
      }
      if(kind==='bench'||kind==='workbench'){
        furnishing(g,pr,[kind==='bench'?'Square bench':'Work bench',x,y,w,h],0);
        if(kind==='workbench')surface(g,venuePiece('venue_tools')?.c,pr(x+.20*w,y+.17*h,.92),
          pr(x+.83*w,y+.17*h,.92),pr(x+.20*w,y+.77*h,.92));
        return true;
      }
      if(kind!=='stall')return false;
      const fabric=sample('world/harbor.webp',[561,743,68,15]),valance=sample('world/harbor.webp',[552,764,85,8]);
      const goods=sample('world/harbor.webp',[559,788,73,13]),wood=drum(176,524,36,148);
      const x1=x+w,y1=y+h,rear=2.52,front=2.19;
      post(g,pr,wood,x+.07,y+.10,.09,0,rear);post(g,pr,wood,x1-.07,y+.10,.09,0,rear);
      furnishing(g,pr,['Work bench',x,y+.25*h,w,h*.72],0);
      surface(g,goods,pr(x+.13,y+.32*h,.93),pr(x1-.13,y+.32*h,.93),pr(x+.13,y1-.10,.93));
      post(g,pr,wood,x+.07,y1-.08,.09,0,front);post(g,pr,wood,x1-.07,y1-.08,.09,0,front);
      surface(g,fabric,pr(x-.09,y-.08,rear),pr(x1+.09,y-.08,rear),pr(x-.09,y1+.12,front),[Math.max(1,w),1]);
      face(g,pr,valance,[x-.09,y1+.12],[x1+.09,y1+.12],front-.20,front,[Math.max(1,w),1]);
      return true;
    }
    function waterfrontFixture(pr,add,kind,x,y,boardArt){
      const wood=arch('post_inner'),stone=arch('foundation'),iron='#53473c';
      const place=(u,v,z=0)=>pr(x+u,y+v,z);
      const layer=(u,v,paint)=>add(x+y+u+v,g=>paint(g));
      const box=(g,u,v,w,h,lo,hi,material=wood)=>{
        const p=[[u,v],[u+w,v],[u+w,v+h],[u,v+h]];
        face(g,place,material,p[1],p[2],lo,hi,null,.24,'#70563e');
        face(g,place,material,p[3],p[2],lo,hi,null,.08,'#98734e');
        capQuad(g,place,material,p,hi);
      };
      const ladder=(g,u,v,lo,hi)=>{
        for(const j of [0,.34])box(g,u+j,v,.062,.075,lo,hi);
        for(let z=lo+.17;z<hi-.07;z+=.24)box(g,u+.04,v+.03,.34,.068,z,z+.047);
      };
      if(kind==='lookout'){
        for(const [u,v] of [[-.44,-.40],[.39,-.40],[-.44,.34],[.39,.34]])
          layer(u,v,g=>box(g,u,v,.10,.10,0,3.48));
        layer(-.17,.24,g=>{
          box(g,-.56,-.51,1.10,1.02,2.18,2.36);
          box(g,-.50,.43,1,.065,2.72,2.80);
          box(g,.44,-.39,.065,.82,2.72,2.80);
        });
        layer(.17,.43,g=>ladder(g,-.11,.45,0,2.53));
        layer(.22,.22,g=>{
          const roof=arch('roof_surface');
          surface(g,roof,place(-.64,-.59,3.38),place(.60,-.59,3.38),place(-.64,0,3.91),null,.14,'#884a32');
          surface(g,roof,place(-.64,0,3.91),place(.60,0,3.91),place(-.64,.58,3.38),null,.05,'#a06143');
          box(g,-.64,.53,1.24,.055,3.32,3.4);
        });
        return {width:1.25,height:3.91};
      }
      if(kind==='board'){
        layer(.15,.12,g=>{
          for(const u of [-.47,.38])box(g,u,.01,.09,.09,0,1.71);
          box(g,-.52,.014,1,.13,.88,1.64);
          face(g,place,boardArt,[-.48,.15],[.44,.15],.92,1.60,null,.06,'#a0825b');
          box(g,-.56,-.02,1.08,.20,1.63,1.72);
        });
        return {width:1.10,height:1.72};
      }
      if(kind==='dock_5'){
        layer(-.11,-.05,g=>box(g,-.46,-.41,.77,.74,0,.42,stone));
        layer(.12,.02,g=>{
          box(g,-.16,-.19,.19,.18,.42,2.65);
          box(g,-.87,-.18,1.09,.16,2.54,2.70);
          face(g,place,wood,[-.16,-.01],[-.65,-.01],2.18,2.31,null,.18);
          face(g,place,null,[-.791,-.10],[-.76,-.10],1.12,2.55,null,0,iron);
          box(g,-.82,-.12,.10,.08,1.09,1.24,stone);
        });
        return null;
      }
      layer(.29,.13,g=>ladder(g,-.13,.21,-1.1,.10));
      return null;
    }
    // All public and household flights run north to the higher deck. Keep the
    // timber behind a climber, but let the near balustrade cross the boots.
    function stairLayers(pr,add,origin,{x,y,w,h},floorZ,rise,above,wood,tread,climbing){
      const bottom=above?floorZ-rise:floorZ,top=bottom+rise;
      const left=x+.045,right=x+w-.045,end=y+h;
      const steps=h>1?Math.round(rise/.17):12,run=h/steps,lift=rise/steps;
      const ox=origin?.x||0,oy=origin?.y||0;
      const depth=ox+oy+right+end-.10;
      const front=P&&(P.fy+.5>=oy+end||P.fx+.5>=ox+x+w);
      const foot=climbing||front?P.fx+P.fy+1:Infinity;
      const beam=(g,xx,y1,y2,z1,z2,size,thick)=>{
        const a=pr(xx,y1,z1),b=pr(xx,y2,z2);
        regionalFace(g,wood,a,b,pr(xx,y1,z1-thick),'#634631',.30);
        regionalFace(g,wood,a,b,pr(xx-size,y1,z1),'#bc9761',-.12);
      };
      const rail=(g,xx)=>{
        const low=above?top:bottom;
        const bays=h>1?4:2;
        for(let i=0;i<=bays;i++){
          const t=i/bays,yy=y+h*t,z=top+(low-top)*t;
          const size=i===0||i===bays?.108:.062;
          regionalBox(g,pr,wood,xx-size/2,yy-size/2,size,size,z-.025,z+.79,'#775334');
          if(i===0||i===bays)regionalBox(g,pr,wood,xx-.069,yy-.069,.138,.138,z+.79,z+.86,'#b58551');
        }
        beam(g,xx+.045,y,end,top+.80,low+.80,.09,.09);
      };
      // The flush landing stays under the boots on both sides of the lip.
      // Clip the descending flight below the slab and retain the whole guard.
      const deck=Math.min(depth-.10,foot-.001);
      add(above?ox+oy+x+y-.45:deck,g=>
        regionalCap(g,pr,tread,left,y-.35,right-left,.35,top,'#ae8559',.08));
      add(deck,g=>{
        if(above){
          regionalCap(g,pr,wood,x-.055,y-.07,w+.11,h+.14,top,'#553922',.27);
          g.save();g.beginPath();
          regionalPath(g,[[x,y],[x+w,y],[x+w,end],[x,end]].map(p=>pr(...p,top)));g.clip();
          g.fillStyle='#261b17';g.fill();
          regionalWall(g,pr,wood,[x,y],[x,end],top-1.25,top,'#5a402f',.58);
          regionalWall(g,pr,wood,[x,y],[x+w,y],top-.32,top,'#5a402f',.40);
        }else{
          regionalCap(g,pr,tread,left,end,right-left,.34,bottom,'#9a7044',.13);
          rail(g,left);
        }
        for(let i=0;i<steps;i++){
          const north=y+run*i,south=north+run,z=top-lift*i;
          const shade=above?Math.min(.72,.13+1.45*i/steps):0;
          regionalWall(g,pr,wood,[right,north],[right,south],z-lift-.12,z,'#735234',.27+shade*.65);
          regionalWall(g,pr,wood,[left,south],[right,south],z-lift,z,'#7e5533',.28+shade*.75);
          regionalCap(g,pr,tread,left,north,right-left,run,z,'#bb9060',shade);
          regionalCap(g,pr,null,left,south-.028,right-left,.03,z+.006,'#edc88d',.12+shade);
        }
        beam(g,right+.02,y,end,top-.03,bottom-.03,.065,.19);
        if(above){
          g.restore();
          rail(g,left);
          regionalCap(g,pr,wood,x-.055,end-.07,w+.11,.14,top+.015,'#745139',-.04);
        }
      });
      add(climbing?foot+.01:Math.min(depth,foot-.0005),g=>rail(g,right));
    }
    function stallLayers(b,facade,pr,add,z){
      if(b.id!==11||!facade?.stalls)return;
      for(const [i,[sx,sy]] of facade.stalls.entries()){
        const gate=venuePiece('venue_stall_gate')?.c,back=venuePiece('venue_stall_back')?.c;
        const y=sy+.86;
        add(b.x+b.y+sx+sy+.12,g=>face(g,pr,back,[sx,sy-.55],[sx+2,sy-.55],z,z+1.58));
        const display=Mounts.stall(1,i);
        const horse=display && MountView.standing(i===0?1:3,{breed:display.breed,saddled:true,prize:display.grade==='prize'});
        if(horse)add(b.x+b.y+sx+sy+1.38,g=>{
          const a=pr(sx+1,sy+.38,z),scale=Math.abs(a[1]-pr(sx+1,sy+.38,z+1.66)[1])/(horse.originY*.71);
          g.drawImage(horse,a[0]-horse.originX*scale,a[1]-horse.originY*scale,horse.width*scale,horse.height*scale);
        });
        add(b.x+b.y+sx+y+1.05,g=>face(g,pr,gate,[sx,y],[sx+2,y],z,z+.92));
      }
    }
    function wallCovers(b,pr,a,e,lo,hi,focus){
      if(!focus)return false;
      const p=pr(...a,lo),q=pr(...e,lo),height=p[1]-pr(...a,hi)[1];
      const [left,right]=p[0]<q[0]?[p[0],q[0]]:[q[0],p[0]];
      for(const x of [focus.x,focus.x-3,focus.x+3]){
        if(x<left-.3||x>right+.3)continue;
        const t=right-left<.01?.5:clamp((x-p[0])/(q[0]-p[0]),0,1);
        const y=p[1]+(q[1]-p[1])*t;
        if(b.x+b.y+depth(mix(a,e,t))>focus.depth&&focus.y+9>=y-height&&focus.y-9<=y)return true;
      }
      return false;
    }
    function behindInside(b,s,focus){
      if(s.front||!focus)return false;
      const n=inward(s.a,s.b);
      return (focus.worldX-b.x-s.a[0])*n[0]+(focus.worldY-b.y-s.a[1])*n[1]>=0;
    }
    function wallOrder(b,pr,s,lo,hi,focus,key,rear){
      if(!focus)return key;
      const a=s.front?s.a:s.ib,e=s.front?s.b:s.ia,p=pr(...a,lo),q=pr(...e,lo);
      const t=Math.abs(q[0]-p[0])<.01?.5:clamp((focus.x-p[0])/(q[0]-p[0]),0,1);
      const foot=p[1]+(q[1]-p[1])*t,head=foot-p[1]+pr(...a,hi)[1];
      if(Math.abs(focus.x-p[0]-(q[0]-p[0])*t)>7||focus.y+14<head||focus.y-14>foot)return key;
      if(rear)return Math.min(key,focus.depth-.002);
      // At a corner the midpoint of a bay can lie in front even while its
      // face at the hero's shoulder is behind. Resolve the actual sightline.
      const localDepth=b.x+b.y+depth(mix(a,e,t));
      return localDepth>focus.depth?Math.max(key,focus.depth+.002):Math.min(key,focus.depth-.002);
    }
    function wallBox(pr,s,lo,hi){
      const vertices=[s.a,s.b,s.ia||s.a,s.ib||s.b].flatMap(p=>[pr(...p,lo),pr(...p,hi)]);
      const x=vertices.map(p=>p[0]),y=vertices.map(p=>p[1]);
      return [Math.min(...x)-8,Math.min(...y)-8,Math.max(...x)+8,Math.max(...y)+8];
    }
    // A doorway or window already owns the finished crop. Keep the occupied
    // room's 2x sampling grid, but paint only the portion of each part that
    // can reach that crop. Leave a filter margin at the new cut edges.
    function apertureParts(pr){
      const [ox,oy]=pr(0,0),scale=(pr(1,0)[0]-ox)/16;
      return (part,box,paint)=>g=>{
        const m=g.getTransform?.();
        if(!(scale>0)||!m||m.b||m.c||m.a<=0||m.d<=0){paint(g);return;}
        const pad=5;
        const x=Math.max(Math.floor((box[0]-ox)/scale),Math.floor((-m.e/m.a-ox)/scale)-pad);
        const y=Math.max(Math.floor((box[1]-oy)/scale),Math.floor((-m.f/m.d-oy)/scale)-pad);
        const w=Math.min(Math.ceil((box[2]-ox)/scale),Math.ceil(((g.canvas.width-m.e)/m.a-ox)/scale)+pad)-x;
        const h=Math.min(Math.ceil((box[3]-oy)/scale),Math.ceil(((g.canvas.height-m.f)/m.d-oy)/scale)+pad)-y;
        if(w<=0||h<=0)return;
        const c=mk(w*shellScale,h*shellScale);
        try{
          const p=c.getContext('2d');
          if(!p||p.isContextLost?.()){paint(g);return;}
          const stride=shellScale/scale;
          p.setTransform(stride,0,0,stride,-ox*stride-x*shellScale,-oy*stride-y*shellScale);
          p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';
          paint(p);
          g.drawImage(c,ox+x*scale,oy+y*scale,w*scale,h*scale);
        }finally{
          c.width=c.height=0;
        }
      };
    }
    function roomCache(facade,lev,geo,pr,interior){
      if(!facade)return null;
      const [ox,oy]=pr(0,0),[u,v]=pr(1,0),[a,b]=pr(0,1),scale=(u-ox)/16;
      if(Math.abs(a-ox+16*scale)>.01||Math.abs(v-oy-8*scale)>.01||
        Math.abs(b-oy-8*scale)>.01||scale<=0)return null;
      let levels=roomKeys.get(facade);
      if(!levels){levels=new Map();roomKeys.set(facade,levels);}
      let state=levels.get(lev);
      if(!state||state.furniture!==geo?.furniture){
        if(state)for(const key of state.keys.values()){
          const item=cache.get(key);if(item){bytes-=item.bytes;cache.delete(key);}
        }
        state={furniture:geo?.furniture,keys:new Map()};levels.set(lev,state);
      }
      return (part,box,paint)=>g=>{
        let key=state.keys.get(part);
        if(!key){key={};state.keys.set(part,key);}
        let item=cache.get(key);
        if(item&&item.version===artVer){hits++;cache.delete(key);cache.set(key,item);}
        else{
          const x=Math.floor((box[0]-ox)/scale),y=Math.floor((box[1]-oy)/scale);
          const w=Math.ceil((box[2]-ox)/scale)-x,h=Math.ceil((box[3]-oy)/scale)-y;
          const stride=shellScale/scale,cost=w*h*shellScale**2*4;
          if(cost+bufferBytes()>shellBudget){paint(g);return;}
          if(item){bytes-=item.bytes;cache.delete(key);}
          const canvas=mk(w*shellScale,h*shellScale),p=canvas.getContext('2d');
          p.setTransform(stride,0,0,stride,-ox*stride-x*shellScale,-oy*stride-y*shellScale);
          p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';
          const painted=paint(p);
          item={x,y,w,h,canvas,bytes:cost,version:artVer,painted};
          cache.set(key,item);bytes+=cost;builds++;trimShells();
        }
        if(interior&&part==='floor'){
          interior.floorLayer=item.canvas;
          interior.paintedTrainingMats=item.painted;
        }
        g.drawImage(item.canvas,ox+item.x*scale,oy+item.y*scale,item.w*scale,item.h*scale);
      };
    }
    const trainingMats=new WeakMap();
    function trainingMatArt(){
      const art=worldPiece('f1_rug');
      if(!art)return null;
      let mat=trainingMats.get(art);
      if(!mat){
        mat=mk(art.width,art.height*2);
        const ctx=mat.getContext('2d');
        ctx.drawImage(art,0,0);ctx.drawImage(art,0,art.height);
        trainingMats.set(art,mat);
      }
      return mat;
    }
    function floorMat(g,pr,x,y,z) {
      const mat=trainingMatArt();
      if(mat)surface(g,mat,pr(x-1.16,y-3.24,z+.02),pr(x+1.16,y-3.24,z+.02),pr(x-1.16,y,z+.02));
      return !!mat;
    }
    function gallery(g,pr,b,well,z,ground) {
      const {x,y,w,h}=well,rect=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
      clip(g,rect.map(p=>pr(...p,z)),()=>{
        floorFace(g,pr,worldPiece('floor1'),-1,-1,b.w+2,b.h+2,0,.40);
        for(const f of ground)if(f.p==='venue_training_mat')floorMat(g,pr,f.x,f.y,0);
        for(const [a,e] of [[rect[0],rect[1]],[rect[0],rect[3]]])
          face(g,pr,arch('eave_front'),a,e,z-.25,z,[distance(a,e)/2,1],.18);
      });
    }
    function galleryRails(b,well,pr,add,z) {
      const {x,y,w,h}=well,rect=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],wood=drum(167,531,22,133);
      for(const [i,a] of rect.entries()){
        const end=rect[(i+1)%4],count=Math.ceil(distance(a,end));
        for(let n=0;n<count;n++){
          const p=mix(a,end,n/count),q=mix(a,end,(n+1)/count),mid=mix(p,q,.5);
          add(b.x+b.y+depth(mid),g=>{
            post(g,pr,wood,p[0],p[1],.09,z,z+.75);
            face(g,pr,arch('cornice'),p,q,z+.70,z+.79,null,.08);
          });
        }
      }
    }
    function mapChartBays(facade) {
      const b=facade.measured,level=facade.measuredLevel;
      const bays=levelGeometry(b,level).walls.filter(s=>!s.front&&!s.door&&
        !windowOpening(b,s,s.ib,s.ia,0,level.height,false));
      // Use the public map gallery where possible. The back storeroom
      // walls are separated from visitors by partitions.
      const gallery=bays.filter(s=>s.mid[1]>=2.25);
      return (gallery.length?gallery:bays).map(wall=>({wall,a:wall.ib,e:wall.ia}));
    }

    const wallMounts = new WeakMap();
    const measuredActivityDetails={
      '3:Ground':['study-chart',3,1], '4:Ground':['compass',2,1], '5:Ground':['sconce',7,0],
      '9:Upper':['sconce',2,0], '11:Ground':['tack',3,0], '12:Ground':['maritime',2,0],
      '14:Ground':['sconce',2,0], '15:Ground':['maritime',0,2],
    };
    function roomMounts(b, lev, walls, z) {
      if (wallMounts.has(lev)) return wallMounts.get(lev);
      const tallFits = lev.fit.filter(([label]) => {
        const index = diagonalFittings[label]?.[0];
        return index === 4 || index === 5 || index === 14 || index === 19;
      });
      const available = walls.filter(s => !s.front && !s.door && distance(s.ia,s.ib) >= .60 &&
        !windowOpening(b,s,s.ib,s.ia,z,z+lev.height,false) &&
        !tallFits.some(([,x,y,w,h]) => s.mid[0] >= x-.2 && s.mid[0] <= x+w+.2 &&
          s.mid[1] >= y-.25 && s.mid[1] <= y+h+.25));
      const mounted = new Map();
      const requests = [...(lev.mount&&b.id!==10 ? [lev.mount] : []),
        ...(lev.dressing?.lamps || []).map(([x,y])=>['sconce',x,y])];
      if(b.id===4&&lev.name==='Upper')requests.unshift(['compass',8.2,0]);
      const activity=measuredActivityDetails[b.id+':'+lev.name];
      if(activity)requests.unshift(activity);
      for (const [kind,x,y] of requests) {
        let best = Infinity, wall = null;
        for (const s of available) {
          if (mounted.has(s)) continue;
          const span = distance(s.ia,s.ib);
          const score = Math.hypot(s.mid[0]-x,s.mid[1]-y) + (kind === 'sconce' ? 0 : Math.max(0,1.1-span)*3);
          if (score < best) { wall = s; best = score; }
        }
        if(wall)mounted.set(wall,kind);
        else if(kind==='sconce'){
          const apron=walls.find(s=>!s.front&&!s.door&&distance(s.ia,s.ib)>=.60&&!mounted.has(s));
          if(apron)mounted.set(apron,'low-sconce');
        }
      }
      wallMounts.set(lev,mounted);
      return mounted;
    }

    function paintWallMount(g, pr, s, kind, z) {
      const lamp = kind.endsWith('sconce'),low=kind==='low-sconce',compass=kind==='compass',tack=kind==='tack';
      const art=compass?worldPiece('compass_sign'):tallyInteriorSprite(tack?40:lamp?16:/map|chart/.test(kind)?7:6);
      if (!art) return;
      const half = Math.min(.46,(lamp ? .13 : compass?.28:.58)/distance(s.ia,s.ib));
      const a = mix(s.ib,s.ia,.5-half), e = mix(s.ib,s.ia,.5+half);
      if (lamp) {
        const height=z+(low?.51:1.96);
        const [x,y] = pr(...mix(a,e,.5),height);
        const radius = Math.max(2,Math.abs(pr(s.mid[0]+.42,s.mid[1],height)[0]-x));
        const light = g.createRadialGradient(x,y,0,x,y,radius);
        light.addColorStop(0,'#ffc56c55');
        light.addColorStop(1,'#ffc56c00');
        g.fillStyle=light;
        g.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
      const top=z+(low?.79:lamp?2.11:2.13),bottom=z+(low?.27:lamp?1.59:compass?1.53:tack?.84:1.19);
      surface(g,art,pr(...a,top),pr(...e,top),pr(...a,bottom));
    }

    const diagonalFittings = {
      'Deed shelves': [4, 2.42, 2.19],
      'Reference shelf': [4, 1.65, 1.96],
      'Kitchen range': [5, 1.30, 1.62],
      'Fireplace': [5, 1.25, 1.52],
      'Chart table': [8, 2.85, 1.60, true],
      'Pilots’ desk': [8, 1.88, 1.35, true],
      'Splicing bench': [9, 1.55, 1.32],
      'Supper table': [10, 1.82, 1.30, true],
      'Settle': [11, 1.58, 1.18],
      'Waiting bench': [11, 1.64, 1.18],
      'Archive desk': [12, 1.74, 1.49, true],
      'Writing desk': [12, 1.74, 1.49, true],
      'Audit desk': [12, 1.74, 1.49, true],
      'Clerks’ desk': [12, 1.74, 1.49, true],
      'Instrument bench': [8, 1.68, 1.28],
      'Tally desk': [12, 1.74, 1.49, true],
      'Packing desk': [9, 1.74, 1.38],
      'Dispatch desk': [12, 1.74, 1.49, true],
      'Harbourmaster’s desk': [12, 1.78, 1.52, true],
      'Guest desk': [12, 1.16, 1.24],
      'Tea table': [13, 1.26, 1.17],
      'Guest bed': [14, 2.23, 2.62],
      'Sea chest': [15, .86, .86],
      'Chart chest': [15, 1.18, 1.00],
      'Strongboxes': [17, 1.54, 1.20],
      'Vault chests': [17, 1.65, 1.16],
      'Deed crates': [17, 1.54, 1.19],
      'Pantry stores': [18, 1.62, 1.28],
      'Cargo supplies': [18, 1.92, 1.63],
      'Ledger cabinet': [19, 1.58, 2.02],
      'Ledger shelves': [19, 1.76, 2.12],
    };

    function paintedFitting(g, pr, fit, z) {
      const [name,x,y,w,h] = fit;
      const [index,width,height] = diagonalFittings[name];
      const sprite = tallyInteriorSprite(index);
      if (!sprite) return;
      const [ox] = pr(0,0,z), [step] = pr(1,0,z);
      const unit = Math.abs(step-ox);
      const [sx,sy] = pr(x+w/2, y+h*.73, z);
      // The shelf and masonry face the aisle along the north wall. Project
      // their fronts along that wall's slope. Table and bench art already
      // contains its own diagonal perspective.
      if (index === 4 || index === 5) {
        const [eastX,eastY] = pr(x+w/2+1,y+h*.73,z);
        g.save();
        g.transform(1,(eastY-sy)/(eastX-sx || 1),0,1,sx,sy);
        g.drawImage(sprite,-width*unit/2,-height*unit,width*unit,height*unit);
        g.restore();
      } else g.drawImage(sprite,sx-width*unit/2,sy-height*unit,width*unit,height*unit);
    }

    const measuredFurnishings = new WeakMap();
    function measuredFurnishingPlan(b,lev) {
      if(measuredFurnishings.has(lev))return measuredFurnishings.get(lev);
      const {walls}=levelGeometry(b,lev),z=heightOf(b,lev);
      const bays=walls.filter(wall=>!wall.door&&!wall.front&&
        !windowOpening(b,wall,wall.ib,wall.ia,z,z+lev.height,wall.door));
      const used=new Set(), plan=new Map();
      for(const [i,f] of lev.fit.entries()){
        if(f[5])continue;
        const [label,x,y,w,h]=f, target=[x+w/2,y+h/2];
        if(/shel(?:f|ves)|(?:roll|ledger|dispensary) (?:rack|cabinet)/i.test(label)){
          const stock=/roll/i.test(label)?'scrolls':/ledger|deed|dispensary/i.test(label)?'ledgers':'books';
          const cases=bays.filter(wall=>!used.has(wall)).flatMap(wall=>{
            const normal=inward(wall.a,wall.b);
            for(const id of ['wall-bookcase','narrow-bookcase']){
              const pose=BW_FURNISHINGS.againstWall(id,wall.ia,wall.ib,normal,target);
              if(pose&&BW_FURNISHINGS.footprint(id,pose).every(([px,py])=>
                px>=x-.035&&px<=x+w+.035&&py>=y-.035&&py<=y+h+.035))
                return [{id,pose:{...pose,caseStock:stock},wall,label}];
            }
            return [];
          }).sort((a,b)=>Math.hypot(a.pose.x-target[0],a.pose.y-target[1])-Math.hypot(b.pose.x-target[0],b.pose.y-target[1]));
          const chosen=cases[0];
          if(chosen)used.add(chosen.wall);
          plan.set(f,chosen||{label,substitute:'Chest',reason:'No opaque wall meets the surveyed reservation'});
          continue;
        }
        if(!/desk|table|splicing bench|packing|instrument bench/i.test(label)||/poker|blackjack/i.test(label))continue;
        const purpose=/chart/.test(label.toLowerCase())?'chart':/supper/i.test(label)?'dining':/tea/i.test(label)?'tea':
          /study|meeting/i.test(label)?'study':/instrument|splicing|packing/i.test(label)?'work':'records';
        const pilot=b.id===4&&lev.name==='Upper';
        const turn=w<h?1:0;
        const id=pilot?'drafting-desk':Math.max(w,h)<1.5||Math.min(w,h)<.74?'compact-table':
          purpose==='chart'?'drafting-desk':purpose==='dining'?'dining-table':purpose==='study'?'reading-table':'work-table';
        const pose={x:target[0],y:target[1],turn};
        const settings=pilot&&label==='Instrument bench'?[['desk-compass',.04,.04]]:
          pilot&&label==='Pilots’ desk'?[['ink-parchment',-.15,.08]]:
          furnishingSettingsFor(purpose,id,b.id+i);
        plan.set(f,{label,id,pose,settings,purpose,chair:purpose!=='work'&&purpose!=='tea'});
      }
      measuredFurnishings.set(lev,plan);
      return plan;
    }

    function occupiedRoom(b,lev,facade,points,pr,add,player,preview=false,focus=null,lessonCut=false) {
      const active=facade&&lev.name!=='Ground'?(preview?world.venues.get(facade.plan.id):revealedVenue()):null;
      const room=active?.building===facade&&active?venueRoom(active):null;
      const z=heightOf(b,lev),geo=facade?.measuredLevel===lev?facade:room?.blds[0];
      const measured=levelGeometry(b,lev),partitions=measured.dividers,flight=geo?.measuredStair||measured.flight;
      const climbing=flight&&!preview&&!!P?.venueSteps&&P.venueSteps.building===facade;
      const base=b.x+b.y,walls=measured.walls;
      const apron=lev.name==='Cellar'?worldPiece('plaza'):worldPiece('floor1');
      const mats=(geo?.furniture||[]).filter(f=>f.p==='venue_training_mat');
      const interior=preview?null:{id:b.id,level:lev.name,partitions:partitions.length,
        fittings:lev.fit.length,floorPainted:!!apron,paintedTrainingMats:0};
      if(interior)lastInterior=interior;
      const legacy=typeof fieldLab!=='undefined'&&fieldLab?.legacyRooms;
      const cached=preview&&!legacy?apertureParts(pr):roomCache(facade,lev,geo,pr,interior);
      const reuse=(part,box,paint)=>cached?cached(part,box,paint):paint;
      const floorBox=wallBox(pr,{a:[0,0],b:[b.w,0],ia:[0,b.h],ib:[b.w,b.h]},z,z);
      if(b.id===3&&lev.name==='Upper'){
        const shoulder=scaleRim(b,points,1.025);
        add(base-2.1,g=>{
          g.save();g.beginPath();
          for(const ring of [shoulder,measured.points]){
            const edge=ring.map(p=>pr(...p,z));
            g.moveTo(...edge[0]);for(const next of edge.slice(1))g.lineTo(...next);g.closePath();
          }
          g.clip('evenodd');drumRoof(g,pr,b,shoulder,z);g.restore();
        });
      }
      add(base-2,reuse('floor',floorBox,g=>{
        let paintedTrainingMats=0;
        clip(g,measured.points.map(p=>pr(...p,z)),()=>{
          floorFace(g,pr,apron,0,0,b.w,b.h,z,lev.name==='Cellar'?.17:0);
          if(lev.name==='Ground'&&g.createLinearGradient)for(const d of b.doors){
            const {a,e}=doorFace(b,d,pr),n=d.side==='S'?[0,-1]:[-1,0];
            const farA=shift(a,n,2.2),farE=shift(e,n,2.2),start=pr(...mix(a,e,.5),z),end=pr(...mix(farA,farE,.5),z);
            const light=g.createLinearGradient(...start,...end);
            light.addColorStop(0,'rgba(255,224,151,.32)');light.addColorStop(1,'rgba(255,225,162,0)');
            path(g,[a,e,farE,farA].map(p=>pr(...p,z)));g.fillStyle=light;g.fill();
          }
          for (const [x,y,w,h] of lev.dressing?.rugs || []) {
            const rug = worldPiece('f1_rug');
            if (rug) surface(g,rug,pr(x,y,z+.012),pr(x+w,y,z+.012),pr(x,y+h,z+.012),null,.12);
          }
          for (const [name,x,y,w,h] of lev.fit) {
            if (name !== 'Kitchen range' && name !== 'Fireplace') continue;
            const [sx,sy] = pr(x+w/2,y+h+.38,z), [right] = pr(x+w/2+1,y+h+.38,z);
            const radius = Math.max(1,Math.abs(right-sx)*2);
            const spill = g.createRadialGradient(sx,sy,0,sx,sy,radius);
            spill.addColorStop(0,'#ff9e4166');
            spill.addColorStop(1,'#ff9e4100');
            g.fillStyle = spill;
            g.fillRect(sx-radius,sy-radius,radius*2,radius*2);
          }
          for(const f of mats)if(floorMat(g,pr,f.x,f.y,z))paintedTrainingMats++;
          if(room?.galleryWell)gallery(g,pr,b,room.galleryWell,z,facade.furniture);
        });
        if(interior)interior.paintedTrainingMats=paintedTrainingMats;
        return paintedTrainingMats;
      }));
      if(room?.galleryWell)galleryRails(b,room.galleryWell,pr,add,z);
      if(z>0){
        const below=b.levels.find(l=>l.name==='Ground'),beam=b.id===3?drum(273,129,81,21):arch('cornice');
        const lower=levelGeometry(b,below).walls.filter(s=>s.front);
        const blocks=focus&&lower.some(s=>wallCovers(b,pr,s.a,s.b,s.door?.heightMetres||0,z,focus));
        for(const s of lower){
          const key=wallOrder(b,pr,s,0,z,focus,base+depth(s.mid)-.055,false);
          const box=wallBox(pr,s,0,z),draw=reuse(s,box,g=>{
            // The inactive floor has no room raster behind its glass.
            paintWall(g,pr,b,s,0,below.height,false,false,undefined,below.height,below.height,true);
            face(g,pr,beam,s.a,s.b,below.height,z,null,darkSide(s.a,s.b));
          });
          add(key,blocks&&key>focus.depth?g=>reveal(g,draw,focus,box):draw);
        }
        for(const d of b.doors)add(base+depth(axis(b,d.side,d.k+d.span/2))+.02,g=>door(g,pr,b,d,0));
      }
      const plane=s=>{
        const n=inward(s.a,s.b);
        return [Math.abs(n[0]).toFixed(3),Math.abs(n[1]).toFixed(3),Math.abs(n[0]*s.a[0]+n[1]*s.a[1]).toFixed(3)].join(',');
      };
      function obstructedPlanes(sections,height,outer){
        const planes=new Set();
        if(focus)for(const s of sections){
          if(height(s)<=LOW_OBSTACLE_HEIGHT||outer&&behindInside(b,s,focus))continue;
          const lo=outer&&s.door&&lev.name==='Ground'?z+s.door.heightMetres:z;
          const a=s.front?s.a:s.ib,e=s.front?s.b:s.ia;
          if(wallCovers(b,pr,a,e,lo,z+height(s),focus))planes.add(outer&&b.id===3?'drum':plane(s));
        }
        return planes;
      }
      function wallLayer(s,key,h,hiddenPlanes,draw,outer=false){
        const rear=outer&&behindInside(b,s,focus);
        key=wallOrder(b,pr,s,z,z+h,focus,key,rear);
        // A curved bay or court return can miss the hero's sightline
        // while its end still crosses the far guard. Check the full span.
        if(climbing&&focus&&Math.abs(Math.max(s.a[0],s.b[0])-flight.x)<=.5&&
          Math.max(s.a[1],s.b[1])>=flight.y-.5&&Math.min(s.a[1],s.b[1])<=flight.y+flight.h+.5)
          key=Math.min(key,focus.depth-.002);
        const box=wallBox(pr,s,z,z+h);
        // Street previews need separate rasters even at full-height rear
        // corners. Lowering the neighbouring wall exposes their end faces.
        // Each section owns a stable, unique start point.
        draw=reuse(preview?s:s.a,box,draw);
        if(h<=LOW_OBSTACLE_HEIGHT||!focus||rear||key<=focus.depth||!(hiddenPlanes.has('drum')||hiddenPlanes.has(plane(s)))){add(key,draw);return;}
        add(key,g=>reveal(g,draw,focus,box));
      }
      const elevation=s=>roomWallHeight(lev.height,s.front,!preview);
      const outerPlanes=obstructedPlanes(walls,elevation,true);
      const mounts = roomMounts(b,lev,walls,z);
      const chart=lev.name==='Ground'&&facade?.regionChartMount;
      if(chart&&!preview)placeMapWallChartTarget(pr,z,chart);
      for(const [i,s] of walls.entries()){
        if(lessonCut&&s.front)continue;
        const h=elevation(s);
        wallLayer(s,base+depth(s.mid)-.015,h,outerPlanes,g=>{
          paintWall(g,pr,b,s,z,lev.height,lev.name!=='Ground',true,h,
            elevation(walls.at(i-1)),elevation(walls[(i+1)%walls.length]));
          const kind = mounts.get(s);
          if (kind) paintWallMount(g,pr,s,kind,z);
          if (chart?.wall===s) paintMapWallChart(g,pr,z,chart);
        },true);
      }
      // The flight has an open timber guard on the practice-hall side. Its posts
      // follow the surveyed barrier and stop on each side of the actual doorway.
      const stairGuard=s=>b.id===3&&Math.abs(s.mid[0]-2)<.01&&s.mid[1]>=1&&s.mid[1]<=5.5;
      const dividerHeight=s=>stairGuard(s)?.93:b.id===11&&s.mid[1]<=4?1.02:preview?lev.height-.18:CUTAWAY_DIVIDER;
      const dividerPlanes=obstructedPlanes(partitions,dividerHeight,false);
      for(const s of (lessonCut ? [] : partitions)){
        const stall=b.id===11&&s.mid[1]<=4,h=dividerHeight(s);
        wallLayer(s,base+depth(s.mid)-.012,h,dividerPlanes,g=>{
          if(stairGuard(s)){
            const wood=drum(176,524,36,148),a=mix(s.a,s.ia,.5),e=mix(s.b,s.ib,.5);
            for(const p of [a,e])post(g,pr,wood,p[0],p[1],.11,z,z+h);
            face(g,pr,wood,a,e,z+.39,z+.46,null,.12);
            face(g,pr,wood,a,e,z+h-.10,z+h,null,.10);
            capQuad(g,pr,arch('cornice'),[s.a,s.b,s.ib,s.ia],z+h);
            return;
          }
          const art=stall?venuePiece('venue_stall_gate')?.c:arch('upper_plain');
          const a=s.front?s.a:s.ib,e=s.front?s.b:s.ia,cap=arch('cornice');
          const joined=ids=>Math.max(0,...ids.map(i=>dividerHeight(partitions[i])));
          wallEnds(g,pr,s,z,z+h,arch('side_wall'),joined(s.start),joined(s.end));
          face(g,pr,art,a,e,z,z+h,[Math.max(.13,distance(a,e)),1],.09,stall?null:'#cbb89b');
          face(g,pr,cap,a,e,z+h-.075,z+h,null,.1);
          capQuad(g,pr,cap,[s.a,s.b,s.ib,s.ia],z+h);
        });
      }
      const fitted=measuredFurnishingPlan(b,lev);
      for(const f of lev.fit) {
        const [label,x,y,w,h]=f;
        if(f[5]){
          const {depth,paint,box,tall}=shopPiece({art:f[5],x:x+.09,y:y+.09,w:w-.18,h:h-.18},pr,z);
          const key=base+depth,draw=reuse(f,box,paint);
          add(key,tall&&focus&&key>focus.depth?g=>reveal(g,draw,focus,box):draw);
          continue;
        }
        if(label==='Training dummy'&&facade)continue; // The training target is the live, interactive dummy at this fitting.
        const key=base+x+y+(w+h)*.54,high=z+(fixtures[label]?.[1]||diagonalFittings[label]?.[2]||1);
        const setup=fitted.get(f);
        if(setup){
          const bounds=wallBox(pr,{a:[x,y],b:[x+w,y],ia:[x,y+h],ib:[x+w,y+h]},z,z+(setup.wall?1.7:1.4));
          if(setup.substitute){
            add(key,reuse(f,bounds,g=>furnishing(g,pr,['Chest',x,y,Math.min(w,.95),Math.min(h,.65)],z)));
            continue;
          }
          const {id,pose,settings}=setup;
          add(setup.wall?base+pose.x+pose.y+.05:key,reuse(f,bounds,g=>furnishingObject(g,pr,id,pose,z,settings)));
          if(setup.chair){
            const [cx,cy]=BW_FURNISHINGS.transform(pose,[-.08,Math.min(.65,Math.min(w,h)*.41)]);
            const [px,py]=pr(cx,cy,z);
            const unit=Math.abs(pr(1,0,z)[0]-pr(0,0,z)[0]);
            const facing=pose.turn?NpcAppearance.direction(1,0):NpcAppearance.direction(0,-1);
            const seat=tallyChair(tallyFacing(facing));
            if(seat)add(base+cx+cy+.1,g=>g.drawImage(seat.image,px-unit*.34,py-unit*.95,unit*.68,unit*.95));
          }
          continue;
        }
        if (diagonalFittings[label]) {
          const [sx,sy] = pr(x+w/2,y+h*.73,z);
          const unit = Math.abs(pr(1,0,z)[0]-pr(0,0,z)[0]);
          const [index,width,height,chair] = diagonalFittings[label];
          const faceOverhang = index === 4 || index === 5 ? width*unit/4 : 0;
          const box = [sx-width*unit/2-2,sy-height*unit-faceOverhang-2,sx+width*unit/2+2,sy+faceOverhang+2];
          const draw = reuse(f,box,g=>paintedFitting(g,pr,f,z));
          // Sprite extents include the footprint. Only tall shelving,
          // cabinets and masonry in this atlas can obscure the torso.
          const covers = [4,5,19].includes(index) && focus && key > focus.depth && Math.hypot((box[0]+box[2])/2-focus.x,
            (box[1]+box[3])/2-focus.y) < Math.max(box[2]-box[0],box[3]-box[1]);
          add(key,covers ? g=>reveal(g,draw,focus,box) : draw);
          if (chair) {
            // Tuck the chair under the front of the table within the fitting's
            // reservations. A separate depth places its back in front.
            const cx=x+w*.31,cy=y+h*.87, [px,py]=pr(cx,cy,z), seat=tallyChair(5);
            if (seat) add(base+cx+cy+.21,g=>g.drawImage(seat.image,px-unit*.34,py-unit*.95,unit*.68,unit*.95));
          }
          continue;
        }
        const a=[x+w,y],e=[x+w,y+h],c=[x,y+h];
        const box=wallBox(pr,{a,b:e,ia:c,ib:[x,y]},z,high+(label==='Cargo scale'?.66:0));
        const draw=reuse(f,box,g=>furnishing(g,pr,f,z));
        const covers=high>z+LOW_OBSTACLE_HEIGHT&&focus&&key>focus.depth&&(wallCovers(b,pr,a,e,z,high,focus)||wallCovers(b,pr,e,c,z,high,focus));
        add(key,covers?g=>reveal(g,draw,focus,box):draw);
      }
      for(const f of geo?.furniture||[]){
        if(f.overlay&&f.p!=='venue_training_mat'){
          const high=lev.name==='Ground'?1.72:.65;
          add(base+f.x+f.y+1.1,g=>{
            const art=venueProp(f.p,1).c;
            if(art)surface(g,art,pr(f.x-.32,f.y,z+high+.32),pr(f.x+.32,f.y,z+high+.32),pr(f.x-.32,f.y,z+high));
          });
        }
      }
      if(lev.name==='Ground')stallLayers(b,facade,pr,add,z);
      if(flight){
        const ground=b.levels.find(l=>l.name==='Ground'),cellar=b.levels.find(l=>l.name==='Cellar');
        // Both bank flights share a shaft. Hold the selected flight until
        // the player actually leaves it, even while backing up the steps.
        const seeDown=lev.name==='Upper'||lev.name==='Ground'&&cellar&&
          (climbing?P.venueSteps.floor===-1:player?.y<b.y+flight.y+1);
        const rise=(lev.name==='Cellar'||seeDown&&lev.name==='Ground'?cellar:ground).height+.25;
        stairLayers(pr,add,b,flight,z,rise,seeDown,drum(176,524,36,148),worldPiece('floor1'),climbing);
      }
    }
    function collect({building:b,level='Ground',occupied=false,lessonCut=false,project,add,player,companion,playerFocus,now=performance.now(),facade,visibility,stripBounds}){
      const pr=(x,y,z=0)=>project(b.x+x,b.y+y,z);
      const lev=typeof level==='object'?level:b.levels.find(l=>l.name===level)||b.levels.find(l=>l.name==='Ground');
      const points=outline(b,facade),hit={signs:[],doors:[]};
      const center=playerFocus===undefined&&player&&pr(player.x-b.x,player.y-b.y,(player.z||0)+.90);
      const focus=playerFocus!==undefined?playerFocus:center?{x:center[0],y:center[1],worldX:player.x,worldY:player.y,depth:player.x+player.y,
        r:visibility?.radius??32,transparency:visibility?.transparency??.8}:null;
      const order=MeasuredFloor.facadeOrder(b,spans(points),occupied?null:player);
      const shellView=occupied?null:drawShell(b,points,pr,add,focus,facade,order,companion,stripBounds);
      if(shellView&&facade&&!shellView.item.painted){
        const ground=b.levels.find(l=>l.name==='Ground');
        for(const l of b.levels.filter(l=>l===ground||l.name==='Upper')){
          const bottom=heightOf(b,l),venue=l===ground?null:world.venues.get(facade.plan.id);
          const room=()=>{const layers=[];occupiedRoom(b,l,facade,points,pr,(key,paint)=>layers.push([key,null,paint]),null,true);return layers;};
          const round=b.id===3&&l!==ground;
          const bays=round?drumBays(b,MeasuredFloor.outline(b,l)):levelGeometry(b,l).walls;
          for(const [i,w] of bays.entries()){
            if(!w.front)continue;
            const aperture=round?roundWindow(b,w,bottom+.02,bottom+l.height):windowOpening(b,w,w.a,w.b,bottom,bottom+l.height,w.door);
            if(!aperture)continue;
            const id='tally-window'+l.name+i;
            if(aperture.mode==='closed'){townWindowClosed(facade,id,pr,aperture);continue;}
            const view=townWindowDraw(facade,id,pr,aperture,room,venue);
            if(view.polygon.every(p=>p[0]<0)||view.polygon.every(p=>p[0]>vw))continue;
            // Skip the room raster only when its entire aperture is beyond the canvas.
            if(view.polygon.every(([,y])=>y < -2)||view.polygon.every(([,y])=>y > vh+2))continue;
            const {a,e}=aperture;
            add(order(view.limit-.053,a[0]-a[1],e[0]-e[1]),view.paint);
          }
        }
      }
      if(occupied)occupiedRoom(b,lev,facade,points,pr,add,player,false,focus,lessonCut);
      if(lessonCut)return hit;
      const s=!occupied&&signGeometry(b,pr,facade?.tradeTypes?.[0],!!facade?.tradeTypes?.[1]);
      if(s){
        if(facade?.tradeTypes){
          s.types=facade.tradeTypes;
          const target=host.walkSign?.();
          s.highlight=target&&(facade.tradeRoles.includes(target)||s.types.includes(target));
        }
        const {a,e,lo,hi,key,polygon}=s,paint=g=>sign(g,pr,s);
        const covers=focus&&key>focus.depth&&wallCovers(b,pr,a,e,lo,hi,focus);
        add(key,covers?g=>reveal(g,paint,focus,wallBox(pr,{a,b:e,ia:s.backA,ib:s.backE},lo,hi+.17)):paint);
        hit.signs.push({serviceId:facade?.serviceId,buildingId:b.id,polygon,depth:key,
          anchor:s.anchor.map((v,i)=>v+(i?b.y:b.x)),rail:s.rail,side:s.side});
      }
      if(occupied&&lev.name!=='Ground')return hit;
      for(const [i,d] of b.doors.entries()){
        const center=axis(b,d.side,d.k+d.span/2),worldMid=[b.x+center[0],b.y+center[1]];
        const near=player&&Math.hypot(player.x-worldMid[0],player.y-worldMid[1])<1.55;
        const {a,e,polygon,high}=doorFace(b,d,pr,occupied),id=facade||b;
        let states=doorStates.get(id);if(!states){states=[];doorStates.set(id,states);}
        const motion=states[i]||{time:now,amount:near?1:0},dt=Math.max(0,Math.min(.14,(now-motion.time)/1000));
        if(facade?.doorMotion?.[i])motion.amount=facade.doorMotion[i].amount;
        else motion.amount=clamp(motion.amount+(near?1:-1)*dt*6,0,1);
        motion.time=now;states[i]=motion;
        const orderDoor=delta=>order(depth(worldMid)+.055+delta,a[0]-a[1],e[0]-e[1]);
        const front=orderDoor(0);
        if(shellView){
          if(facade&&motion.amount>.08){
            const view=townWindowDraw(facade,'tally-door'+i,pr,{a,e,sill:0,head:d.heightMetres},()=>{
              const layers=[];
              occupiedRoom(b,lev,facade,points,pr,(depth,paint)=>layers.push([depth,null,paint]),null,true);
              return layers;
            });
            add(orderDoor(-.001),view.paint);
          }else{
            const {item,origin,scale}=shellView,{canvas,x,y,w,h}=item.previews[i];
            add(orderDoor(-.001),g=>g.drawImage(canvas,origin[0]+(x-item.px)*scale,origin[1]+(y-item.py)*scale,w*scale,h*scale));
          }
        }
        const covered=!occupied&&focus&&front>focus.depth&&wallCovers(b,pr,a,e,0,d.heightMetres,focus);
        const draw=g=>door(g,pr,b,d,motion.amount,occupied),box=covered&&wallBox(pr,{a,b:e},0,d.heightMetres+.5);
        add(front,covered?g=>reveal(g,draw,focus,box):draw);
        add(orderDoor(.002),g=>thresholdFrame(g,pr,a,e,high,d.side==='S'?[0,1]:[1,0],occupied?null:focus,front));
        if(covered&&!revealedVenue())add(orderDoor(.003),g=>innerDoorTrim(g,polygon,focus));
        const info={at:d.at,outside:d.out,side:d.side,serviceId:facade?.serviceId,buildingId:b.id};
        hit.doors.push({...info,polygon});
      }
      return hit;
    }
    return {collect,painting,paintedStats,streetFitting,waterfrontFixture,stats,reveal,isReveal:image=>image===revealLayer,sign,signPanel,furnishing,furnishingBase,floorMat,thresholdFrame,innerDoorTrim,doorWithinReveal,doorLatch,rearRoomWindowFaces,mapChartBays,grandAtlasDesk,furnishingObject,furnishingProps,furnitureSettings,measuredFurnishingPlan,
      stairLayers,windowSegments,measuredWallDressing:(b,lev)=>[...roomMounts(b,lev,levelGeometry(b,lev).walls,heightOf(b,lev)).values()]};
  })();
  function tallyArchitectureLayers(view){return TallyportArchitecture.collect(view);}
  function tallyStreetFitting(g,project,kind,x,y,w,h){return TallyportArchitecture.streetFitting(g,project,kind,x,y,w,h);}
