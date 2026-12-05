  function applyRegionalGround(m) {
    const grade=m.regionalGrade=new Map(), lanes=m.regionalLanes=new Map();
    const structures=m.regionalStructures=[],barriers=m.regionalBarriers=new Set();
    const wallBetween=(a,b)=>barriers.add(Math.min(a,b)+':'+Math.max(a,b));
    const decks=m.regionalDecks=new Set(),wet=m.regionalWet=new Set(),ward=m.regionalTownNamed=new Map();
    const parcelAt=new Map();
    for(const b of m.blds)for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
      if(!b.plan||Buildings.contains(b.plan,x,y))parcelAt.set(b.x+x+(b.y+y)*m.w,b);
    }
    const at=(x,y)=>x+y*m.w;
    for(const district of RegionalWalks.slice(1)){
      const {r}=district, primary=new Set(district.main);
      if(r===8)for(let y=135;y<=265;y++)for(let x=250;x<=410;x++){
        const i=at(x,y);
        if(m.surface[i]===3)m.surface[i]=0;
      }
      for(const [i,z] of district.heights)grade.set(i,z);
      for(const [x,y,kind] of district.clear){
        const i=at(x,y);
        if(kind==='terrain'&&!m.occ.has(i)&&!parcelAt.has(i))m.solid[i]=0;
        else if(kind==='lamp'){
          const lamp=m.props.find(p=>p.kind==='lamp'&&p.x===x&&p.y===y);
          if(lamp&&!m.occ.has(i)&&!parcelAt.has(i)){lamp.x+=1;lamp.solid=0;m.solid[i]=0;}
        }
      }
      for(const i of district.street){
        if(parcelAt.has(i)||m.solid[i]||m.t[i]===4)continue;
        if(r!==1&&m.t[i]!==6)m.t[i]=r===3||r===7?2:r===2?6:3;
        m.townPublic[i]=r;m.keep[i]=1;
        if(r===1&&i%m.w>=292&&i%m.w<=313&&Math.floor(i/m.w)>=947&&Math.floor(i/m.w)<=972)
          ward.set(i,'Tallyport Harbour');
        if(r!==1){
          const council=r===8&&i%m.w>=328&&i%m.w<=332&&Math.floor(i/m.w)>=160&&Math.floor(i/m.w)<=210;
          m.regionalGround.set(i,council?'main':r===8?'walk':primary.has(i)?'main':'walk');
          if(r===8)m.surface[i]=council&&(i%m.w===328||i%m.w===332||Math.floor(i/m.w)%12<2)?3:0;
        }
        if(r===2&&(grade.get(i)||0)>0)decks.add(i);
      }
      for(const i of district.wet){
        wet.add(i);
        if(decks.has(i)||parcelAt.has(i))continue;
        if(m.occ.has(i)||m.townPublic[i]&&m.doorApproaches.has(i)){
          grade.set(i,.45);decks.add(i);m.t[i]=6;continue;
        }
        m.t[i]=4;m.solid[i]=1;m.keep[i]=1;
      }
      for(const b of m.blds.filter(b=>b.r===r&&b.regionalRise)){
        for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++){
          if(!Buildings.contains(b.plan,x,y))continue;
          const i=at(b.x+x,b.y+y);
          grade.set(i,b.regionalRise);
          if(r===2)decks.add(i);
        }
      }
      for(const flight of district.grades){
        for(let j=1;j<flight.knots.length;j++){
          const [x,y,z]=flight.knots[j-1],[nx,ny,nz]=flight.knots[j],length=Math.abs(nx-x)+Math.abs(ny-y);
          const dx=Math.sign(nx-x),dy=Math.sign(ny-y);
          let ox=dy?1:0,oy=dx?1:0;
          if(flight.door&&dy&&dx)oy=0;
          for(let step=0;step<=length;step++)for(let side=0;side<flight.width;side++){
            const i=at(x+dx*step+ox*side,y+dy*step+oy*side);
            lanes.set(i,flight);
            if(!parcelAt.has(i)||flight.door)grade.set(i,z+(nz-z)*step/length);
          }
        }
      }
      if(r===2&&[652,653,654,655,656].every(x=>m.t[at(x,1020)]===4))
        m.props.push({x:654,y:1020,kind:'pi_rowboat',r:2,solid:0});
      if(r===3){
        const nearParcel=(x,y)=>[-2,-1,0,1,2].some(dy=>[-2,-1,0,1,2].some(dx=>parcelAt.has(at(x+dx,y+dy))));
        const paths=new Set(district.street);
        for(const [x,y] of [[567,781],[571,781],[575,781],[569,783],[573,783]]){
          const i=at(x,y);
          if(paths.has(i)||m.occ.has(i)||m.solid[i]||nearParcel(x,y))continue;
          m.keep[i]=1;m.o[i]=2;m.solid[i]=1;
        }
      }
      for(const shape of district.zones){
        structures.push({...shape,r});
        for(let y=shape.y;y<shape.y+shape.h;y++)for(let x=shape.x;x<shape.x+shape.w;x++){
          const i=at(x,y);
          if(parcelAt.has(i)||m.t[i]===4||m.occ.has(i))continue;
          if(r===1&&['yard','cover'].includes(shape.type))ward.set(i,'Tallyport Harbour');
          if(shape.type==='yard'&&m.t[i]!==6&&!m.solid[i])m.t[i]=r===3||r===7?2:3;
          if(shape.type==='green'&&r===3&&!primary.has(i)&&!m.doorApproaches.has(i)&&!m.solid[i])m.t[i]=1;
          if(shape.type==='fixture'||shape.type==='rock'||shape.type==='shed'&&shape.diagram?.[y-shape.y]?.[x-shape.x]==='1'){
            m.keep[i]=1;m.solid[i]=1;
          }
        }
      }
      for(const [aId,bId,edges] of district.joins){
        const a=m.blds.find(b=>b.plan?.id===aId),b=m.blds.find(b=>b.plan?.id===bId);
        if(!a||!b)continue;
        a.partySeams=edges.map(([x,y])=>[x+1,y,a,b]);
        b.partySeams=a.partySeams;
        for(const [x,y] of edges){
          const left=at(x,y),right=left+1;
          if(parcelAt.get(left)===a&&parcelAt.get(right)===b){
            m.solid[left]=m.solid[right]=0;
            wallBetween(left,right);
          }
        }
      }
      for(const b of m.blds.filter(b=>b.r===r)){
        for(const [x,y,nx,ny] of b.regionalDesign?.screens||[]){
          if(nx!==x)for(let col=x;col<nx;col++)wallBetween(at(b.x+col,b.y+y-1),at(b.x+col,b.y+y));
          else for(let row=y;row<ny;row++)wallBetween(at(b.x+x-1,b.y+row),at(b.x+x,b.y+row));
        }
      }
    }
    m.regionalWaterUnder=new Set([...wet].filter(i=>decks.has(i)));
  }

  function regionalCellGrade(m,x,y){
    return m?.regionalGrade?.get(Math.round(x)+Math.round(y)*m.w)||0;
  }

  function regionalElevation(m,x,y){
    const lanes=m?.regionalLanes;
    const flight=lanes?.get(Math.round(x)+Math.round(y)*m.w);
    if(!flight){
      const z=regionalCellGrade(m,x,y);
      if(z!==.225)return z;
      const ix=Math.round(x),iy=Math.round(y),dx=x-ix,dy=y-iy;
      const horizontal=regionalCellGrade(m,ix+Math.sign(dx),iy);
      const vertical=regionalCellGrade(m,ix,iy+Math.sign(dy));
      return z+(Math.abs(dx)*(horizontal-z)+Math.abs(dy)*(vertical-z));
    }
    let best=Infinity,elevation=0;
    for(let i=1;i<flight.knots.length;i++){
      const [ax,ay,az]=flight.knots[i-1],[bx,by,bz]=flight.knots[i],dx=bx-ax,dy=by-ay;
      const along=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
      const distance=Math.hypot(x-ax-dx*along,y-ay-dy*along);
      if(distance<best){best=distance;elevation=az+(bz-az)*along;}
    }
    return elevation;
  }

  function regionalContact(player,e,m){
    const room=m.venueRoofs?.get(e.x+e.y*m.w);
    if(!room||!room.enter||!e.venueId||room.plan.id!==e.venueId)return true;
    if(buildingContains(room,player.x,player.y))return true;
    return room.plan.doors.some(d=>room.x+d.x===player.x&&room.y+d.y===player.y&&
      (room.doorMotion?.[room.plan.doors.indexOf(d)]?.amount||0)>.65);
  }

  function regionalPartitionClear(m,x,y,nx,ny){
    const barriers=m.regionalBarriers;
    if(!barriers?.size)return true;
    const a=Math.round(x)+Math.round(y)*m.w,b=Math.round(nx)+Math.round(ny)*m.w;
    if(a===b)return true;
    return !barriers.has(Math.min(a,b)+':'+Math.max(a,b));
  }

  function regionalGradeClear(m,x,y,nx,ny){
    if(!regionalPartitionClear(m,x,y,nx,ny))return false;
    if(!m?.regionalGrade)return true;
    const i=Math.round(x)+Math.round(y)*m.w,j=Math.round(nx)+Math.round(ny)*m.w;
    if(i===j)return true;
    if(Math.round(x)!==Math.round(nx)&&Math.round(y)!==Math.round(ny))
      return regionalGradeClear(m,x,y,nx,y)&&regionalGradeClear(m,nx,y,nx,ny)&&
        regionalGradeClear(m,x,y,x,ny)&&regionalGradeClear(m,x,ny,nx,ny);
    const lanes=m.regionalLanes,from=lanes.get(i),to=lanes.get(j);
    if(from&&from===to)return true;
    const difference=Math.abs(regionalCellGrade(m,x,y)-regionalCellGrade(m,nx,ny));
    if(difference<.002)return true;
    if(difference<=.226&&!from&&!to&&!m.regionalWet.has(i)&&!m.regionalWet.has(j))return true;
    return false;
  }

  function regionalRetainingFace(g,pr,art,a,b,lo,hi,color,shade,water,kell){
    const paint=()=>{
      if(kell){
        regionalContinuousWall(g,pr,art,a,b,lo,hi,color,shade+.07,3.2,1.34);
        const foot=Math.max(lo,hi-.11);
        regionalContinuousWall(g,pr,art,a,b,foot,hi,color,.22,3.2,1.34);
        harbourLine(g,[pr(...a,hi-.022),pr(...b,hi-.022)],'#c3b7a485',.77);
      }else if(water)regionalContinuousWall(g,pr,art,a,b,lo,hi,color,shade,1.7,1.8);
      else regionalWall(g,pr,art,a,b,lo,hi,color,shade);
    };
    if(!water){paint();return;}
    const p=pr(...a,hi),q=pr(...b,hi),r=pr(...b,lo),s=pr(...a,lo);
    const {unproject}=tallyView;
    const land=TerrainEdges.dryOverlaps(map,a,b,unproject(...s,hi),unproject(...r,hi));
    g.save();g.beginPath();regionalPath(g,[p,q,r,s]);g.clip();
    if(land.length){
      g.beginPath();regionalPath(g,[p,q,r,s]);
      for(const [x,y] of land){
        const z=regionalCellGrade(map,x,y);
        regionalPath(g,[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(uv=>pr(...uv,z)));
      }
      g.clip('evenodd');
    }
    paint();
    g.restore();
  }

  function regionalDesignLayers(list,x0,y0,x1,y1) {
    if(!map.regionalGrade)return;
    const pr=tallyView.project, grade=map.regionalGrade, lanes=map.regionalLanes;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const i=x+y*map.w, z=grade.get(i)||0, deck=map.regionalDecks.has(i);
      if(!z&&!deck&&!lanes.has(i))continue;
      if(map.t[i]===4)continue;
      const next=lanes.get(i);
      const south=regionalCellGrade(map,x,y+1),east=regionalCellGrade(map,x+1,y);
      const eastEdge=east<z-.08&&(!next||next!==lanes.get(i+1));
      const southEdge=south<z-.08&&(!next||next!==lanes.get(i+map.w));
      if(deck&&!next&&!eastEdge&&!southEdge&&map.venueRoofs?.has(i))continue;
      const material=deck?'#7e5939':map.reg[i]===8?'#c1ac8a':'#8a8377';
      const kell=map.reg[i]===6&&!deck;
      const key=x+y-.045;
      const paint=g=>{
        const design=next?.treads>0 ? next : null;
        const a=pr(x,y,z),b=pr(x+1,y,z),c=pr(x+1,y+1,z),d=pr(x,y+1,z);
        const wood=deck?architecturePiece(2,'post_inner'):architecturePiece(map.reg[i]||1,'foundation');
        // Use the exposed rubble courses and omit the kit's pilasters and coping.
        const retaining=kell&&wood?cut('architecture/region-6.webp',619,563,250,174):wood;
        const surfaceKey=deck?'floor2':map.reg[i]===8?'plaza':'floor'+map.reg[i];
        const surfaceArt=map.reg[i]===8?regionalRoofField('paving'):continuousMaterial(worldPiece(surfaceKey));
        if(eastEdge){
          const water=map.t[i+1]===4;
          regionalRetainingFace(g,pr,retaining,[x+1,y],[x+1,y+1],water&&deck?z-.17:water?-.3:east,z,material,.31,water,kell);
          if(deck&&water)regionalDeckBent(g,pr,wood,[x+.88,y],[0,1],z,material);
        }
        if(southEdge){
          const water=map.t[i+map.w]===4;
          regionalRetainingFace(g,pr,retaining,[x,y+1],[x+1,y+1],water&&deck?z-.17:water?-.3:south,z,material,.22,water,kell);
          if(deck&&water)regionalDeckBent(g,pr,wood,[x,y+.88],[1,0],z,material);
        }
        if(design){
          const [sx,sy,lo]=design.knots[0],[ex,ey,hi]=design.knots.at(-1);
          const alongX=sx!==ex,stepCount=design.treads,run=Math.abs(ex-sx)+Math.abs(ey-sy),span=run/stepCount;
          const start=(alongX?sx:sy)+.5,end=(alongX?ex:ey)+.5,direction=Math.sign(end-start);
          const along=alongX?x:y, across=alongX?y:x;
          const surface=(u,v,h)=>alongX?pr(u,v,h):pr(v,u,h);
          const treadMaterial=deck?'#a78963':material;
          const treadArt=deck?continuousMaterial(worldPiece('floor1')):surfaceArt;
          const tread=(p,q,h,shade,tone=treadMaterial)=>{
            const repeats=kell?[(q-p)*.55,.60]:[.5,.5];
            const phase=kell?[p*.55,across*.60]:null;
            regionalFace(g,treadArt,surface(p,across,h),surface(q,across,h),surface(p,across+1,h),
              tone,shade,repeats,phase);
          };
          const lowEnd=Math.min(start,end),highEnd=Math.max(start,end);
          if(deck&&((along===Math.floor(lowEnd)&&lo<hi)||(along===Math.floor(highEnd)&&hi<lo))){
            for(const offset of [.13,.83]){
              const [ax,ay]=alongX?[along+.74,across+offset]:[across+offset,along+.74];
              regionalBox(g,pr,wood,ax,ay,.11,.11,-.29,z-.03,'#7b6549');
            }
          }
          for(const [p,q,h] of [[along,Math.min(along+1,lowEnd),direction>0?lo:hi],
            [Math.max(along,highEnd),along+1,direction>0?hi:lo]]){
            if(q>p)tread(p,q,h,kell?.08:.12,material);
          }
          for(let order=0;order<stepCount;order++){
            const j=direction>0?order:stepCount-1-order;
            const from=start+direction*j*span,to=start+direction*(j+1)*span;
            const p=Math.max(along,Math.min(from,to)),q=Math.min(along+1,Math.max(from,to));
            if(q<=p)continue;
            const low=lo+(hi-lo)*j/stepCount,h=lo+(hi-lo)*(j+1)/stepCount;
            if(to>=along&&to<along+1){
              const stepA=alongX?[to,across]:[across,to],stepB=alongX?[to,across+1]:[across+1,to];
              if(kell)regionalContinuousWall(g,pr,retaining,stepA,stepB,low,h,material,.39,3.2,1.34);
              else regionalFace(g,wood,surface(to,across,h),surface(to,across+1,h),surface(to,across,low),material,deck?.53:.40);
              harbourLine(g,[surface(to,across,h),surface(to,across+1,h)],kell?'#c6bdab96':'#ccb894b8',.65);
              harbourLine(g,[surface(to,across,low),surface(to,across+1,low)],kell?'#342e298a':'#453c30c4',.9);
            }
            tread(p,q,low,kell?.025+hash(j+sx,sy,246)*.075:deck?-.10:.02);
            if(deck)harbourFill(g,[surface(p,across,low+.003),surface(q,across,low+.003),
              surface(q,across+1,low+.003),surface(p,across+1,low+.003)],'#bc9b6e48');
          }
        }else if(next){
          const h=(a,b)=>regionalElevation(map,a-.5,b-.5);
          regionalFace(g,surfaceArt,pr(x,y,h(x,y)),pr(x+1,y,h(x+1,y)),pr(x,y+1,h(x,y+1)),material,.05,[.5,.5],[x*.5,y*.5]);
        }else regionalFace(g,surfaceArt,a,b,d,material,deck?.10:.11,[.5,.5],[x*.5,y*.5]);
      };
      const shadedWater=deck&&map.regionalWet.has(i);
      const upper=next?Math.max(z,south,east)+.36:z;
      const lower=eastEdge||southEdge||next||shadedWater?Math.min(-.32,z,south,east):z;
      const bounds=[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].flatMap(p=>[pr(...p,upper),pr(...p,lower)]);
      const xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]);
      const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
      if(box[2]<-4||box[0]>vw+4||box[3]<-4||box[1]>vh+4)continue;
      const reusable=!next&&!eastEdge&&!southEdge&&!shadedWater;
      const skin=reusable?'deck:'+map.reg[i]+':'+deck+':'+(x%2)+':'+(y%2):'grade:'+i;
      list.push([key,null,regionalSurfacePaint(map,skin,box,paint)]);
    }
    if(x0<=620&&x1>=618&&y0<=432&&y1>=424){
      const stone=architecturePiece(6,'foundation');
      for(let y=425;y<=431;y++){
        const z=regionalCellGrade(map,619,y);
        list.push([619.96+y,null,g=>{
          regionalBox(g,pr,stone,619.89,y,.12,.18,0,z+.71,'#716b60');
          if(y<431)harbourLine(g,[pr(619.94,y+.04,z+.67),pr(619.94,y+1.05,regionalCellGrade(map,619,y+1)+.67)],'#4e4b40',1.9);
        }]);
      }
    }
    for(const z of map.regionalStructures){
      if(z.x>x1+2||z.y>y1+2||z.x+z.w<x0-2||z.y+z.h<y0-2)continue;
      regionalStreetStructure(list,pr,z);
    }
  }

  function regionalDeckBent(g,pr,wood,[x,y],[dx,dy],z,color){
    const along=t=>[x+dx*t,y+dy*t],a=along(.17),b=along(.8);
    for(const p of [a,b])regionalBox(g,pr,wood,...p,.11,.11,-.29,z-.10,color);
    harbourLine(g,[pr(...a,-.12),pr(...b,z-.20)],'#493626',1.25);
  }

  function regionalStoneArch(list,pr,s){
    const {x,y,w,h,m,r}=s, across=s.label==='Guild arch';
    const span=across?h:w,length=across?w:h,stone=r===4?worldPiece('seawall'):architecturePiece(r,'foundation');
    const project=(u,v,z)=>across?pr(x+v,y+u,z):pr(x+u,y+v,z);
    const spring=m-.65, radius=(span-.66)/2;
    const clearTop=m+.31;
    const reveal=tallyView.focus&&P.fx+.5>x-.3&&P.fx+.5<x+w+.3&&P.fy+.5>y-.3&&P.fy+.5<y+h+.3;
    const near=regionalCellGrade(map,across?x+length-1:x,across?y:y+length-1);
    const far=regionalCellGrade(map,x,y);
    list.push([x+y+span+length-.05,null,g=>{
      g.save();if(reveal)g.globalAlpha=Math.max(.30,1-tallyView.focus.transparency);
      const inside=(d,base,t)=>project(span/2+radius*Math.cos(t),d,base+spring+.65*Math.sin(t));
      for(let i=0;i<10;i++){
        const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
        regionalFace(g,stone,inside(0,far,a),inside(length,near,a),inside(0,far,b),'#867b6a',.27,[2,.7]);
      }
      regionalFace(g,stone,project(0,0,far+clearTop),project(span,0,far+clearTop),
        project(0,length,near+clearTop),'#958775',.01,[2,1.4]);
      g.restore();
    }]);
    for(const v of [0,length-.31]){
      const base=regionalCellGrade(map,across?x+v:x,across?y:y+v),top=base+clearTop;
      list.push([x+y+span+v+.14,null,g=>{
        g.save();if(reveal)g.globalAlpha=Math.max(.30,1-tallyView.focus.transparency);
        const arch=(u,d,a,thickness=0)=>project(u+(radius+thickness)*Math.cos(a),d,base+spring+(.65+thickness)*Math.sin(a));
        for(const u of [0,span-.36]){
          const a=project(u,v,base),b=project(u+.36,v,base),c=project(u,v,top);
          regionalFace(g,stone,c,project(u+.36,v,top),a,'#9d8b76',.15,[.5,2.3]);
          regionalFace(g,stone,c,project(u,v+.31,top),a,'#8c7e70',.24,[.5,2.3]);
          harbourFill(g,[a,b,project(u+.36,v,base+.22),project(u,v,base+.22)],'#5d5346');
        }
        const middle=span/2;
        for(let j=0;j<11;j++){
          const a=j*Math.PI/11,b=(j+1)*Math.PI/11;
          const p=arch(middle,v,a),q=arch(middle,v,b),u=arch(middle,v,a,.27),t=arch(middle,v,b,.27);
          harbourFill(g,[p,u,t,q],j%3===0?'#9e8f7d':'#b1a18b');
          harbourLine(g,[p,u],'#655850',.62);
          harbourFill(g,[p,q,arch(middle,v+.31,b),arch(middle,v+.31,a)],'#756959');
        }
        const fr=[project(0,v,top),project(span,v,top),project(span,v+.31,top),project(0,v+.31,top)];
        harbourFill(g,fr,'#a29481');
        g.restore();
      }]);
    }
  }

  function regionalStreetStructure(list,pr,s){
    const {x,y,w,h,m,r,type}=s;
    const floor=regionalCellGrade(map,x,y), wood=architecturePiece(r,'post_inner');
    const stone=architecturePiece(r,'foundation');
    const roof=regionalRoofField(r===2?'reed':r===4||r===6?'slate':r===5?'iron':r===7?'snow':'split');
    if(type==='cover'&&['Carriage arch','Guild arch','Temple arch'].includes(s.label)){
      regionalStoneArch(list,pr,s);return;
    }
    if(type==='cover'||type==='shed'){
      const z=floor+m, across=w<h;
      const timber=r===1||r===2||r===7, postWidth=timber?.22:.16;
      for(const [dx,dy] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
        const a=dx>0?x:x+w-postWidth,b=dy>0?y:y+h-postWidth;
        const low=regionalCellGrade(map,a,b);
        list.push([a+b+.15,null,g=>{
          regionalBox(g,pr,r===8||r===4?stone:wood,a,b,postWidth,postWidth,low,z,
            r===8||r===4?'#9a8978':'#75543b');
          if(!timber)return;
          regionalBox(g,pr,stone,a-.018,b-.018,postWidth+.036,postWidth+.036,low,low+.21,'#817367');
          const cx=a+postWidth*.5,cy=b+postWidth*.5;
          for(const [u,v] of [[dx*.52,0],[0,dy*.52]]){
            const brace=(t,top)=>pr(cx+u*t,cy+v*t,z-.66+.48*t+(top?.13:0));
            regionalFace(g,wood,brace(0,true),brace(1,true),brace(0,false),'#644b38',.23);
            harbourLine(g,[brace(0,true),brace(1,true)],'#b389605f',.72);
          }
        }]);
      }
      const focus=tallyView.focus;
      const near=P.fx+.5>x-.45&&P.fx+.5<x+w+.45&&P.fy+.5>y-.45&&P.fy+.5<y+h+.45;
      const lap=timber?.15:0,left=x-lap,right=x+w+lap,front=y+h+lap,back=y-lap;
      const a=across?[x+w/2,back]:[left,y+h/2],b=across?[x+w/2,front]:[right,y+h/2];
      const peak=z+(type==='shed'?.9:.48);
      list.push([x+y+w+h+.017,null,g=>{
        if(near&&focus)g.save();
        if(near&&focus)g.globalAlpha=Math.max(.2,1-focus.transparency);
        regionalBox(g,pr,wood,x,y,w,h,z-(timber?.24:.18),z,'#6b5240',null);
        const l=[left,back],j=across?[right,back]:[left,front];
        if(timber){
          const lip=(p,q,lo,hi)=>{
            regionalFace(g,wood,pr(...p,lo),pr(...q,hi),pr(...p,lo-.135),'#594330',.28);
            harbourLine(g,[pr(...p,lo-.10),pr(...q,hi-.10)],'#916d48a5',.67);
          };
          if(across){
            lip([left,front],b,z,peak);lip(b,[right,front],peak,z);
            lip([right,front],[right,back],z,z);
          }else{
            lip([right,back],b,z,peak);lip(b,[right,front],peak,z);
            lip([right,front],[left,front],z,z);
          }
        }
        const repeats=[(across?h:w)*1.5/1.92,(across?w:h)*.75/1.12];
        regionalFace(g,roof,pr(...a,peak),pr(...b,peak),pr(...l,z),'#6f5646',.12,repeats);
        regionalFace(g,roof,pr(...a,peak),pr(...b,peak),pr(...j,z),'#6f5646',.19,repeats);
        if(near&&focus)g.restore();
      }]);
      if(type==='shed'&&s.diagram)for(const [row,record] of s.diagram.entries())for(const [col,cell] of [...record].entries()){
        if(cell!=='1')continue;
        const a=x+col,b=y+row;
        const doorSide=r===3&&w===3;
        const pw=row===0||row===h-1?1:doorSide?.15:.17,ph=row===0||row===h-1?.16:1;
        list.push([a+b+.03,null,g=>regionalBox(g,pr,wood,a,b,pw,ph,floor,z-.22,'#80634a')]);
      }
    }
    if(type==='rock'||type==='fixture'){
      const heights={'Twisting wheel':1.4,'Rope rack':1.1,'Beam scales':1.65,'Sample racks':1.07,
        'Basin':.53,'Lapidary bench':.85,'West baffle':1.8,'East baffle':1.55,'Rock cutting':.96};
      const model={
        'Twisting wheel':'Cargo scale','Rope rack':'Shelf','Beam scales':'Cargo scale',
        'Sample racks':'Shelf','Lapidary bench':'Work bench'
      }[s.label];
      list.push([x+y+w+h-.25,null,g=>{
        if(model){TallyportArchitecture.furnishing(g,pr,[model,x+.1,y+.1,w-.2,h-.2],floor);return;}
        regionalBox(g,pr,type==='rock'||s.label==='Basin'?stone:wood,x+.09,y+.09,w-.18,h-.18,
          floor,floor+(heights[s.label]||.7),s.label==='Basin'?'#9f9c90':'#7c6f63');
        if(s.label==='Basin')regionalCap(g,pr,null,x+.28,y+.28,w-.56,h-.56,floor+.543,'#608a86');
      }]);
    }
  }
