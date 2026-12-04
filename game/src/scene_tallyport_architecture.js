  // Project physical faces independently: ground distance is in tiles, elevation in metres.
  const TallyportArchitecture = (() => {
    const cache = new Map(), swatches = new Map(), doorStates = new WeakMap(), cuts = new WeakMap();
    const shellBudget = 32 * 1024 * 1024, shellScale = 2;
    let bytes = 0, lastInterior = null;
    function stats() {
      return {bytes,budgetBytes:shellBudget,canvases:cache.size,lastInterior,
        shells:Array.from(cache,([id,item])=>({id,canvas:item.canvas}))};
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
    function paintWall(g,pr,b,s,bottom,height,upper,interior,cutHeight){
      const lo=bottom,hi=bottom+Math.min(height,cutHeight??height),h=hi-lo;
      if(h<=.015)return;
      const shade=darkSide(s.a,s.b),index=Math.floor((s.mid[0]+s.mid[1])*1.17+b.id),wide=distance(s.a,s.b);
      const frame=s.door&&!upper,opening=frame?s.door.heightMetres:0;
      if(frame&&hi<=lo+opening)return;
      const low=lo+opening,visible=hi-low;
      const strong=b.id===1,round=b.id===3;
      let material,repeat;
      if(round){material=drum(176,524,36,148);repeat=[Math.max(.25,wide*1.7),1];}
      else if(strong){material=upper?bank(19,196,72,74):bank(14,315,28,57);repeat=[Math.max(1,wide/1.8),Math.max(1,visible/1.4)];}
      else{const closed=hi>lo+height-.01;
        material=arch(upper?'upper_plain':closed?(index%5===2?'wall_worn':'wall_plain'):'foundation');}
      face(g,pr,material,s.a,s.b,low,hi,repeat,shade,round?'#945a33':strong?'#a99170':'#e1ceac');
      if(!frame&&h>1.7&&wide>.72&&(index%3===0||strong&&!upper&&index%3!==1)){
        const a=mix(s.a,s.b,strong?.08:.22),e=mix(s.a,s.b,strong?.92:.78);
        const glass=round?drum(116,514,62,129):strong&&!upper?bank(40,280,76,91):bank(59,197,38,52);
        face(g,pr,glass,a,e,lo+(strong?.35:.82),Math.min(hi-.14,lo+(strong?2.48:2.02)),null,shade);
      }
      if(!frame&&!upper&&h>.25&&!round){
        const stone=strong?bank(22,371,107,20):arch('foundation');
        face(g,pr,stone,s.a,s.b,lo,lo+Math.min(.22,h*.35),[Math.max(.35,wide/2),1],shade);
      }
      if(round||interior||hi<lo+height-.01){
        const cap=round?drum(29,463,94,26):arch('cornice');
        face(g,pr,cap,s.a,s.b,Math.max(low,hi-.12),hi,null,shade);
      }
    }
    function roofHalf(g,pr,art,o,u,v,along,across,shade){surface(g,art,pr(...o),pr(...u),pr(...v),[along/1.4,across/1.15],shade,'#995936');}
    function gabledRoof(g,pr,b,x,y,w,h,z){
      const cross=h>w,along=cross?h:w,across=cross?w:h,pitch=b.id===1?.58:.52,over=.13,rise=across*pitch/2;
      const at=(long,short,high)=>cross?[x+short,y+long,high]:[x+long,y+short,high];
      const slate=b.id===1||b.id===2,warehouse=b.id===16||b.id===17;
      const art=slate?bank(140,48,64,40):b.id===5?sample('landmarks/casino-1.webp',[202,60,62,41]):arch('roof_surface');
      const ridge=z+rise;
      // The end-wall gables have the same timber and plaster as the wall below them.
      for(const end of [0,along]){
        const left=at(end,0,z),right=at(end,across,z),top=at(end,across/2,ridge);
        clip(g,[pr(...left),pr(...top),pr(...right)],()=>{
          surface(g,arch('upper_plain'),pr(...at(end,0,ridge)),pr(...at(end,across,ridge)),pr(...left),[across/2,1],end===along?.12:0,'#d8bd94');
        });
      }
      const L=-over,H=along+over;
      roofHalf(g,pr,art,at(L,-over,z-.06),at(H,-over,z-.06),at(L,across/2,ridge),along,across/2,warehouse?.29:.19);
      roofHalf(g,pr,art,at(L,across/2,ridge),at(H,across/2,ridge),at(L,across+over,z-.06),along,across/2,warehouse?.16:cross?.12:0);
      const fascia= b.id===1?bank(168,186,84,8):arch('eave_front');
      const p=at(L,across+over,z-.06),q=at(H,across+over,z-.06);
      face(g,pr,fascia,p.slice(0,2),q.slice(0,2),z-.22,z-.06,[along/1.7,1],cross?.12:0);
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
    function roundCrown(g,pr,b,points,z,roofHeight) {
      const center=[b.w/2,b.h/2],top=drum(154,1,315,134);
      const ring=scale=>points.map(a=>mix(center,a,scale));
      const cap=(scale,h)=>{
        const pts=ring(scale),c=pr(...center,h);
        for(let i=0;i<pts.length;i++){
          const a=pts[i],e=pts[(i+1)%pts.length];
          const tex=q=>{const angle=Math.atan2((q[1]-center[1])/b.h,(q[0]-center[0])/b.w);return [157+149*Math.cos(angle),65+58*Math.sin(angle)];};
          triangle(g,top,[[157,65],tex(a),tex(e)],[c,pr(...a,h),pr(...e,h)]);
        }
      };
      const band=(scale,lo,hi,material,windows=false)=>{
        for(const s of spans(ring(scale)).filter(s=>s.front))for(const part of bays({...b,doors:[]},s)){
          const shade=darkSide(part.a,part.b);
          face(g,pr,material,part.a,part.b,lo,hi,[Math.max(.25,distance(part.a,part.b)),1],shade,'#875d3a');
          if(windows&&distance(part.a,part.b)>.85)face(g,pr,drum(193,154,46,84),mix(part.a,part.b,.22),mix(part.a,part.b,.78),lo+.14,hi-.13,null,shade);
        }
      };
      const brass=drum(273,129,81,21),wood=drum(240,169,78,55);
      // The upper floor extends out as a roof gallery around the smaller timber drum.
      // Its ring deck stays on the measured perimeter and the drum reads from either street.
      band(1.035,z-.16,z+.12,brass);cap(1.035,z+.12);
      band(.76,z+.14,roofHeight,wood,true);band(.77,roofHeight-.14,roofHeight+.08,brass);cap(.77,roofHeight+.08);
      band(.48,roofHeight+.09,roofHeight+1.25,wood,true);band(.49,roofHeight+1.12,roofHeight+1.30,brass);cap(.49,roofHeight+1.30);
    }
    const business=['','bank','guild','dojo','civic','casino','tavern','work','shop','healer','cartographer','stable'];
    function doorFace(b,d,pr,sign=false){
      const k=d.k+d.span/2,limit=d.side==='S'?b.w:b.h,signBay=d.k+d.span<limit?d.k+d.span:d.k-1;
      const mid=sign?signBay+.5:k,width=sign?.77:d.widthTiles;
      const low=sign?1.12:0,high=sign?2.03:d.heightMetres;
      let a=axis(b,d.side,mid-width/2),e=axis(b,d.side,mid+width/2);
      // A viewer on the east face sees positive south running right-to-left.
      if(d.side==='E')[a,e]=[e,a];
      const polygon=[pr(...a,high),pr(...e,high),pr(...e,low),pr(...a,low)];
      return {a,e,low,high,polygon};
    }
    function door(g,pr,b,d,open) {
      const {a,e,high}=doorFace(b,d,pr);
      const direction=[e[0]-a[0],e[1]-a[1]],length=distance(a,e),normal=d.side==='S'?[0,1]:[1,0];
      const offset=(p,dist)=>[p[0]+normal[0]*dist,p[1]+normal[1]*dist];
      const insideA=offset(a,-.2),insideB=offset(e,-.2),shade=d.side==='E'?.18:0;
      face(g,pr,null,a,e,0,high,null,0,'#271e18');
      face(g,pr,arch('side_wall'),a,insideA,0,high,null,.24);
      face(g,pr,arch('side_wall'),insideB,e,0,high,null,.2);
      const swing=(p,q,ang)=>[p[0]+(q[0]-p[0])*Math.cos(ang)-normal[0]*distance(q,p)*Math.sin(ang),
        p[1]+(q[1]-p[1])*Math.cos(ang)-normal[1]*distance(q,p)*Math.sin(ang)];
      const leaf=b.id===3?drum(275,531,74,167):b.id===1?bank(245,296,41,93):arch('door');
      const angle=open*Math.PI*.46,center=mix(a,e,.5);
      if(d.span===2){
        face(g,pr,leaf,a,swing(a,center,angle),.015,high,null,shade);
        face(g,pr,leaf,swing(e,center,angle),e,.015,high,null,shade);
      }else face(g,pr,leaf,a,swing(a,e,angle),.015,high,null,shade);
      const trim=arch('post_front');
      for(const [p,polarity] of [[a,-1],[e,1]]){
        const outer=[p[0]+direction[0]/length*.09*polarity,p[1]+direction[1]/length*.09*polarity];
        face(g,pr,trim,outer,p,0,high+.16,null,shade);
      }
      const lintel=b.id===3?drum(240,447,147,65):b.id===1?bank(222,273,85,15):arch('cornice');
      face(g,pr,lintel,a,e,high,high+(b.id===3?.48:.16),null,shade);
      surface(g,arch('foundation'),pr(...insideA,.018),pr(...insideB,.018),pr(...offset(a,.11),.018),null,.04);
    }
    function sign(g,pr,b){
      const d=b.doors[0],type=business[b.id]||(b.id===18?'civic':b.id>=16?'shop':null);
      if(!type)return;
      const {a,e,low,high}=doorFace(b,d,pr,true);
      face(g,pr,serviceSign(type,1),a,e,low,high,null,d.side==='E'?.08:0);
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
      if([1,2,6,7,9,12,13,14,15].includes(b.id)){
        const piece=arch('chimney'),x=b.w*.7,y=b.h*.40;
        if(piece){const p=pr(x,y,top+.52*b.h/2),o=pr(x+.88,y,top+.52*b.h/2);
          const w=Math.abs(o[0]-p[0]),h=w*piece.height/piece.width;
          g.drawImage(piece,p[0]-w/2,p[1]-h,w,h);
        }
      }
    }
    function exterior(g,pr,b,points) {
      const levels=b.levels.filter(l=>l.name!=='Cellar'),wall=spans(points).filter(s=>s.front).flatMap(s=>bays(b,s));
      let top=0;
      for(const [i,l] of levels.entries()){
        if(b.id!==3||i===0)for(const s of wall)paintWall(g,pr,b,s,top,l.height,i>0,false);
        if(b.id===3&&i===0)for(const s of wall)face(g,pr,drum(273,129,81,21),s.a,s.b,top+l.height-.16,top+l.height,null,darkSide(s.a,s.b));
        if(b.id===5&&i===0)for(const s of wall)if(!s.door&&distance(s.a,s.b)>.75){
          face(g,pr,sample('landmarks/casino-1.webp',[465,240,158,129]),s.a,s.b,top+.18,top+l.height-.12,null,darkSide(s.a,s.b));
        }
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
      sign(g,pr,b);
    }
    // Cache only the sealed shell. Animated leaves and all occupied rooms are live.
    function shell(b,points){
      const key=b.id,stored=cache.get(key);
      if(stored&&(stored.version===artVer||stored.complete)){cache.delete(key);cache.set(key,stored);return stored;}
      if(stored){bytes-=stored.bytes;cache.delete(key);}
      const scale=shellScale,px=b.h*16+6,py=20+Math.ceil((b.levels.filter(l=>l.name!=='Cellar').reduce((sum,l)=>sum+l.height+.25,0)+4)*14),w=(b.w+b.h)*16+14,h=py+(b.w+b.h)*8+12;
      const canvas=mk(Math.ceil(w*scale),Math.ceil(h*scale)),g=canvas.getContext('2d');
      g.scale(scale,scale);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
      const pr=(x,y,z=0)=>[px+(x-y)*16,py+(x+y)*8-z*(16*Math.sqrt(1.5)/1.5)];
      exterior(g,pr,b,points);
      const complete=IMG['architecture/region-1.webp']?.ok&&IMG['landmarks/bank-1.webp']?.ok&&
        (b.id!==3||IMG['landmarks/dojo-1.webp']?.ok)&&(b.id!==5||IMG['landmarks/casino-1.webp']?.ok);
      const item={canvas,px,py,w,h,version:artVer,complete,bytes:canvas.width*canvas.height*4};
      cache.set(key,item);bytes+=item.bytes;
      while(bytes>shellBudget&&cache.size>1){const [old,v]=cache.entries().next().value;cache.delete(old);bytes-=v.bytes;}
      return item;
    }
    function frontDepth(points,dx){
      let front=-Infinity;
      for(const s of points){const a=s.a[0]-s.a[1],b=s.b[0]-s.b[1];
        if(dx<Math.min(a,b)-.0001||dx>Math.max(a,b)+.0001)continue;
        if(Math.abs(a-b)<.00001){front=Math.max(front,depth(s.a),depth(s.b));continue;}
        front=Math.max(front,depth(mix(s.a,s.b,(dx-a)/(b-a))));
      }return front;
    }
    function drawShell(b,points,pr,add,player){
      const item=shell(b,points),origin=pr(0,0,0),scale=(pr(1,0,0)[0]-origin[0])/16,edges=spans(points).filter(s=>s.front);
      const unit=shellScale,cols=Math.ceil(item.w/16),base=b.x+b.y;
      const focus=player&&pr(player.x-b.x,player.y-b.y,(player.z||0)+.91);
      const rx=13*scale,ry=20*scale;
      for(let i=0;i<cols;i++){
        const x=i*16,w=Math.min(16,item.w-x),dx=(x+w/2-item.px)/16;
        const d=frontDepth(edges,Math.max(-b.h+.01,Math.min(b.w-.01,dx)));
        if(!Number.isFinite(d)&&Math.abs(dx)>.5+Math.max(b.w,b.h))continue;
        const depth=base+(Number.isFinite(d)?d:b.w+b.h)-.04;
        add(depth,g=>{
          const left=origin[0]+(x-item.px)*scale,top=origin[1]-item.py*scale,width=w*scale+.015,height=item.h*scale;
          const draw=()=>g.drawImage(item.canvas,x*unit,0,w*unit,item.canvas.height,left,top,width,height);
          if(!focus||depth<=player.x+player.y||focus[0]+rx<left||focus[0]-rx>left+width||
              focus[1]+ry<top||focus[1]-ry>top+height){draw();return;}
          // Feather just the silhouette of the passer-by. Each annulus uses the
          // original image once, so nearby roof tiles retain all of their paint.
          let previous=0;
          for(const [radius,opacity] of [[.66,.10],[.79,.28],[.90,.56],[1,.81],[0,1]]){
            g.save();g.beginPath();
            if(radius)g.ellipse(...focus,rx*radius,ry*radius,0,0,Math.PI*2);
            else g.rect(left-1,top-1,width+2,height+2);
            if(previous){g.moveTo(focus[0]+rx*previous,focus[1]);g.ellipse(...focus,rx*previous,ry*previous,0,0,Math.PI*2);}
            g.clip('evenodd');g.globalAlpha*=opacity;draw();g.restore();previous=radius;
          }
        });
      }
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
      'Work bench':['f1_ltable',.90,.54,'x','table']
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
        // A rack has an upright painted profile running the full length of its stand.
        surface(g,art,xy(0,.65,height),xy(1,.65,height),xy(0,.65,0),null,turn?.10:0);
        return;
      }
      const body=section(art,lip,false),top=section(art,lip,true),edge=turn?0:1;
      const wood=drum(176,524,36,148);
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
      const post=(u,v,top)=>face(g,pr,wood,[u-.045,v],[u+.045,v],0,top);
      post(x+.07,y+.10,rear);post(x1-.07,y+.10,rear);
      furnishing(g,pr,['Work bench',x,y+.25*h,w,h*.72],0);
      surface(g,goods,pr(x+.13,y+.32*h,.93),pr(x1-.13,y+.32*h,.93),pr(x+.13,y1-.10,.93));
      post(x+.07,y1-.08,front);post(x1-.07,y1-.08,front);
      surface(g,fabric,pr(x-.09,y-.08,rear),pr(x1+.09,y-.08,rear),pr(x-.09,y1+.12,front),[Math.max(1,w),1]);
      face(g,pr,valance,[x-.09,y1+.12],[x1+.09,y1+.12],front-.20,front,[Math.max(1,w),1]);
      return true;
    }
    function stair(g,pr,f,z0,rise,descending){
      const {x,y,w,h}=f,tread=worldPiece('floor1'),riser=arch('cornice'),trim=drum(167,531,22,133);
      const steps=Math.max(12,Math.round(rise/.18)),lo=descending?z0-rise:z0;
      // North is always the high landing, including the bank's ground-to-cellar stair.
      for(let k=0;k<steps;k++){
        const north=y+k*h/steps,south=y+(k+1)*h/steps,z=lo+rise*(1-k/steps);
        face(g,pr,riser,[x,south],[x+w,south],z-rise/steps,z,null,.14);
        floorFace(g,pr,tread,x,north,w,h/steps,z);
        face(g,pr,trim,[x+w,north],[x+w,south],Math.max(lo,z-.21),z,null,.12);
      }
      for(const xx of [x+.03,x+w-.03]){
        const a=pr(xx,y,lo+rise+.78),b=pr(xx,y+h,lo+.78),c=pr(xx,y,lo+rise+.87);
        surface(g,trim,a,b,c,null,.06);
        for(const k of [0,.5,1]){const yy=y+h*k,zz=lo+rise*(1-k);
          face(g,pr,trim,[xx-.045,yy],[xx+.045,yy],zz,zz+.84);}
      }
    }
    function stallLayers(b,facade,pr,add,z){
      if(b.id!==11||!facade?.stalls)return;
      for(const [i,[sx,sy]] of facade.stalls.entries()){
        const gate=venuePiece('venue_stall_gate')?.c,back=venuePiece('venue_stall_back')?.c;
        const y=sy+.86;
        add(b.x+b.y+sx+sy+.12,g=>face(g,pr,back,[sx,sy-.55],[sx+2,sy-.55],z,z+1.58));
        const horse=i===1?null:MountView.standing(i===0?1:3,{breed:Mounts.regionalBreed(1),saddled:true});
        if(horse)add(b.x+b.y+sx+sy+1.38,g=>{
          const a=pr(sx+1,sy+.38,z),scale=Math.abs(a[1]-pr(sx+1,sy+.38,z+1.66)[1])/(horse.originY*.71);
          g.drawImage(horse,a[0]-horse.originX*scale,a[1]-horse.originY*scale,horse.width*scale,horse.height*scale);
        });
        add(b.x+b.y+sx+y+1.05,g=>face(g,pr,gate,[sx,y],[sx+2,y],z,z+.92));
      }
    }
    function shouldLower(facade,key,pr,s,player,b,z,h,now){
      if(!player)return false;
      const feet=pr(player.x-b.x,player.y-b.y,z),mid=pr(...s.mid,z),top=pr(...s.mid,z+h);
      const step=Math.abs(pr(1,0,0)[0]-pr(0,0,0)[0]);
      const inFront=depth(s.mid)+b.x+b.y>=player.x+player.y-.33;
      const covered=inFront&&Math.abs(feet[0]-mid[0])<step*2.3&&feet[1]>=top[1]-step*1.05&&feet[1]<=mid[1]+step*.4;
      if(!facade)return covered;
      let clocks=cuts.get(facade);if(!clocks){clocks=new Map();cuts.set(facade,clocks);}
      if(covered)clocks.set(key,now+200);
      return covered||(clocks.get(key)||0)>now;
    }
    function floorMat(g,pr,x,y,z) {
      const art=worldPiece('f1_rug');
      for(const end of [y-1.62,y])
        surface(g,art,pr(x-1.16,end-1.62,z+.02),pr(x+1.16,end-1.62,z+.02),pr(x-1.16,end,z+.02));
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
            face(g,pr,wood,[p[0]-.045,p[1]],[p[0]+.045,p[1]],z,z+.75);
            face(g,pr,arch('cornice'),p,q,z+.70,z+.79,null,.08);
          });
        }
      }
    }
    function occupiedRoom(b,lev,facade,points,pr,add,player,now) {
      const active=facade&&lev.name!=='Ground'?revealedVenue():null;
      const room=active?.building===facade&&active?venueRoom(active):null;
      const z=heightOf(b,lev),geo=facade?.measuredLevel===lev?facade:room?.blds[0];
      const measured=geo?null:MeasuredFloor.compile(b,lev,'draw-'+b.id);
      const partitions=geo?.measuredWalls||measured.partitions,flight=geo?.measuredStair||measured?.flight;
      const base=b.x+b.y,walls=spans(points).flatMap(s=>bays(b,s));
      const apron=lev.name==='Cellar'?worldPiece('plaza'):worldPiece('floor1');
      add(base-2,g=>clip(g,points.map(p=>pr(...p,z)),()=>{
        floorFace(g,pr,apron,0,0,b.w,b.h,z,lev.name==='Cellar'?.17:0);
        for(const f of geo?.furniture||[])if(f.p==='venue_training_mat')floorMat(g,pr,f.x,f.y,z);
        if(room?.galleryWell)gallery(g,pr,b,room.galleryWell,z,facade.furniture);
        lastInterior={id:b.id,level:lev.name,partitions:partitions.length,fittings:lev.fit.length,floorPainted:!!apron};
      }));
      if(room?.galleryWell)galleryRails(b,room.galleryWell,pr,add,z);
      if(z>0){
        const below=b.levels.find(l=>l.name==='Ground'),beam=b.id===3?drum(273,129,81,21):arch('cornice');
        for(const s of walls.filter(s=>s.front))
          add(base+depth(s.mid)-.055,g=>{
            paintWall(g,pr,b,s,0,below.height,false,false);
            face(g,pr,beam,s.a,s.b,below.height,z,null,darkSide(s.a,s.b));
          });
        for(const [i,d] of b.doors.entries())add(base+depth(axis(b,d.side,d.k+d.span/2))+.02,g=>{
          door(g,pr,b,d,0);if(!i)sign(g,pr,b);
        });
      }
      for(const [i,s] of walls.entries()){
        const lowered=shouldLower(facade,'outer'+i,pr,s,player,b,z,lev.height,now);
        add(base+depth(s.mid)-.015,g=>paintWall(g,pr,b,s,z,lev.height,lev.name!=='Ground',true,lowered?.46:lev.height));
      }
      for(const [i,p] of partitions.entries()){
        const s={...p,mid:mix(p.a,p.b,.5)},low=shouldLower(facade,'inside'+i,pr,s,player,b,z,lev.height-.18,now);
        const stall=b.id===11&&s.mid[1]<=4,h=low?.40:stall?1.02:lev.height-.18;
        add(base+depth(s.mid)-.012,g=>{
          const art=stall?venuePiece('venue_stall_gate')?.c:arch('upper_plain');
          face(g,pr,art,s.a,s.b,z,z+h,[Math.max(.13,distance(s.a,s.b)),1],.09,stall?null:'#cbb89b');
          face(g,pr,arch('cornice'),s.a,s.b,z+h-.075,z+h,null,.1);
        });
      }
      for(const f of lev.fit) {
        const [label,x,y,w,h]=f;
        if(label==='Training dummy'&&facade)continue; // The training target is the live, interactive dummy at this fitting.
        add(base+x+y+(w+h)*.54,g=>furnishing(g,pr,f,z));
      }
      for(const f of geo?.furniture||[]){
        if(f.p==='venue_seat'){
          const fit=['Patron seat',f.x-.35,f.y-.6,.7,.6];add(base+f.x+f.y-.35,g=>furnishing(g,pr,fit,z));
        }
        if(f.overlay&&f.p!=='venue_training_mat'){
          const high=f.p==='venue_records'?.90:lev.name==='Ground'?1.72:.65;
          add(base+f.x+f.y+1.1,g=>{
            const art=venueProp(f.p,1).c;
            if(art)surface(g,art,pr(f.x-.32,f.y,z+high+.32),pr(f.x+.32,f.y,z+high+.32),pr(f.x-.32,f.y,z+high));
          });
        }
      }
      if(lev.name==='Ground')stallLayers(b,facade,pr,add,z);
      if(flight){
        const ground=b.levels.find(l=>l.name==='Ground'),cellar=b.levels.find(l=>l.name==='Cellar');
        const seeDown=lev.name==='Upper'||lev.name==='Ground'&&cellar&&(P?.venueSteps?.floor===-1||player?.y<b.y+flight.y+1);
        const rise=(lev.name==='Cellar'||seeDown&&lev.name==='Ground'?cellar:ground).height+.25;
        const key=base+flight.x+flight.y+.40;
        add(key,g=>{if(seeDown)clip(g,[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>pr(flight.x+x*flight.w,flight.y+y*flight.h,z)),()=>stair(g,pr,flight,z,rise,true));
          else stair(g,pr,flight,z,rise,false);});
      }
    }
    function collect({building:b,level='Ground',occupied=false,project,add,player,now=performance.now(),facade}){
      const pr=(x,y,z=0)=>project(b.x+x,b.y+y,z);
      const lev=typeof level==='object'?level:b.levels.find(l=>l.name===level)||b.levels.find(l=>l.name==='Ground');
      const points=outline(b,facade),hit={signs:[],doors:[]};
      if(occupied)occupiedRoom(b,lev,facade,points,pr,add,player,now);
      else drawShell(b,points,pr,add,player);
      if(occupied&&lev.name!=='Ground')return hit;
      for(const [i,d] of b.doors.entries()){
        const center=axis(b,d.side,d.k+d.span/2),worldMid=[b.x+center[0],b.y+center[1]];
        const near=player&&Math.hypot(player.x-worldMid[0],player.y-worldMid[1])<1.55;
        const {a,e,polygon}=doorFace(b,d,pr),id=facade||b;
        let states=doorStates.get(id);if(!states){states=[];doorStates.set(id,states);}
        const motion=states[i]||{time:now,amount:near?1:0},dt=Math.max(0,Math.min(.14,(now-motion.time)/1000));
        if(facade?.doorMotion?.[i])motion.amount=facade.doorMotion[i].amount;
        else motion.amount=clamp(motion.amount+(near?1:-1)*dt*6,0,1);
        motion.time=now;states[i]=motion;
        const front=depth(worldMid)+.055;
        const lowered=occupied&&shouldLower(facade,'door'+i,pr,{a,b:e,mid:center},player,b,0,2.4,now);
        if(!lowered)add(front,g=>door(g,pr,b,d,motion.amount));
        const info={at:d.at,outside:d.out,side:d.side,serviceId:facade?.serviceId,buildingId:b.id};
        hit.doors.push({...info,polygon});
        if(i===0&&(business[b.id]||b.id>=16)){
          if(occupied&&!lowered)add(front+.015,g=>sign(g,pr,b));
          if(!lowered)hit.signs.push({...info,polygon:doorFace(b,d,pr,true).polygon});
        }
      }
      return hit;
    }
    return {collect,streetFitting,stats};
  })();
  function tallyArchitectureLayers(view){return TallyportArchitecture.collect(view);}
  function tallyStreetFitting(g,project,kind,x,y,w,h){return TallyportArchitecture.streetFitting(g,project,kind,x,y,w,h);}
