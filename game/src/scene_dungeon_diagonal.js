/* Packed diagonal material planes, cut walls and measured stairs. Part of Scene. */
  const DIAGONAL_FACE_LIMIT = 8 * 1024 * 1024;
  const DIAGONAL_GROUND_CHUNKS = 35;
  const diagonalFaces = new Map();
  let diagonalFaceBytes = 0;
  const dungeonEdges = [[0,-1],[0,1],[-1,0],[1,0]];
  const diagonalFile = (region, part) => 'dun/diagonal/' + region + '-' + part + '.webp';

  function diagonalImage(m,part) {
    if(!['floor','wall','landmark','fixture','cliff'].includes(part))return null;
    const slot=img(diagonalFile(m.r,part));
    return slot.ok?slot.im:null;
  }

  function diagonalTexture(m,part) {
    const modern=m.r===6&&part==='wall'?diagonalImage(m,'cliff')||diagonalImage(m,part):diagonalImage(m,part);
    if(modern)return modern;
    const rc=DungeonArt.themes[m.r]?.[part==='wall'?'wall':part==='deck'?'alternate':part];
    return rc&&have(DungeonArt.image)?cut(DungeonArt.image,...rc):null;
  }

  function diagonalGround(m,g,x0,y0) {
    const { theme,glyphs }=m.layout;
    const floor=diagonalTexture(m,'floor'),deck=diagonalTexture(m,'deck'),water=diagonalTexture(m,'hazard');
    g.imageSmoothingEnabled=true;
    for(let y=y0;y<y0+CS;y++)for(let x=x0;x<x0+CS;x++){
      const i=y*m.w+x,t=x>=m.w||y>=m.h?0:glyphs[i]==='K'?1:m.dt[i],X=x*TS,Y=y*TS;
      g.fillStyle=t===1?theme.floor:t===4?theme.bridge:t===2?theme.water:t===3?theme.hazard:'#161b22';
      g.fillRect(X,Y,TS,TS);
      const art=t===1?floor:t===4?([3,6,7].includes(m.r)?floor:deck):t===2||t===3?water:null;
      if(art){
        const side=Math.min(art.width,art.height)/2;
        g.drawImage(art,(x&1)*side,(y&1)*side,side,side,X,Y,TS,TS);
      }
      if(t===1||t===4){
        const glaze=glyphs[i]==='+'?'#f7dcb023':t===4?'#d9af7231':
          ['#0d12172b','#18212e39','#15142347','#180f1b50'][m.f];
        g.fillStyle=glaze;g.fillRect(X,Y,TS,TS);
        if(!m.dt[i-1]&&x>0){g.fillStyle='#10121732';g.fillRect(X,Y,4,TS);}
        if(!m.dt[i-m.w]&&y>0){g.fillStyle='#10121744';g.fillRect(X,Y,TS,5);}
      }
      if(t===2||t===3){
        g.fillStyle=t===3&&m.r===5?'#ff7a284f':m.r===7?'#183144ad':m.r===6?'#091e31b8':'#194e5a88';
        g.fillRect(X,Y,TS,TS);
        for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
          if(![1,4].includes(m.dt[i+dx+dy*m.w]))continue;
          g.fillStyle='#101625a6';g.fillRect(dx>0?X+TS-5:X,dy>0?Y+TS-5:Y,dx?5:TS,dy?5:TS);
        }
      }
    }
  }

  function diagonalRipples(g,m,x0,y0,x1,y1,ox,oy,now) {
    if(m.r===7)return;
    const slow=m.r===6?.00031:.00091;
    g.lineWidth=.65;
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      if(m.dt[y*m.w+x]!==2||hash(x,y,983)<.72)continue;
      const drift=(now*slow+hash(x,y,27))%1;
      const alpha=Math.sin(Math.PI*drift)*(m.r===6?.13:.24);
      g.strokeStyle=`rgba(171,213,222,${alpha})`;
      const px=(x+.15+drift*.62)*T-ox,py=(y+.26+.40*hash(x,y,620))*T-oy;
      g.beginPath();g.moveTo(px,py);g.lineTo(px+T*.27,py);g.stroke();
    }
  }

  function diagonalPolygon(g,points,color) {
    g.beginPath();g.moveTo(...points[0]);
    for(const point of points.slice(1))g.lineTo(...point);
    g.closePath();g.fillStyle=color;g.fill();
  }

  function diagonalPlane(g,points,art,crop,color,shade) {
    diagonalPolygon(g,points,color);
    if(!art)return;
    const [a,b,,d]=points;
    g.save();g.imageSmoothingEnabled=true;
    g.transform(b[0]-a[0],b[1]-a[1],d[0]-a[0],d[1]-a[1],a[0],a[1]);
    g.drawImage(art,...crop,0,0,1,1);
    if(shade){g.fillStyle=shade;g.fillRect(0,0,1,1);}
    g.restore();
  }

  function diagonalFace(m,height,axis,normal,sample,end,natural) {
    const material=diagonalTexture(m,'wall');
    const key=[m.r,m.f,height,axis,normal,sample,end,!!material,!!diagonalImage(m,'wall'),
      m.r===6&&!!diagonalImage(m,'cliff')].join(':');
    if(diagonalFaces.has(key)){
      const warm=diagonalFaces.get(key);
      diagonalFaces.delete(key);diagonalFaces.set(key,warm);return warm;
    }
    const edge=axis===0?[T,T/2]:[-T,T/2];
    const faceHeight=height*TALLY_METRE,ex=axis===0?0:T;
    const width=T+7,bottom=faceHeight+6, canvas=mk(Math.ceil(width*K),Math.ceil((bottom+T/2+5)*K)),p=canvas.getContext('2d');
    p.scale(K,K);
    const a=[ex+3,bottom],b=[a[0]+edge[0],a[1]+edge[1]];
    const hiA=[a[0],a[1]-faceHeight],hiB=[b[0],b[1]-faceHeight];
    const sign=-normal, cap=axis===0?[-T*.20*sign,T*.10*sign]:[T*.20*sign,T*.10*sign];
    const raised=pt=>[pt[0]+cap[0],pt[1]+cap[1]];
    const color=m.layout.theme.alternate;
    const slice=(material?.width||1)/4, v=material?.height||1;
    const crop=natural?[slice*(sample%4)*.77,v*(sample%3)*.08,slice*1.12,v*.80]:[slice*(sample%4),0,slice,v];
    const shade=normal===1?axis?'#1a1d2c64':'#14172238':axis?'#12182729':'#3a273810';
    diagonalPlane(p,[hiA,hiB,b,a],material,crop,color,shade);
    diagonalPlane(p,[hiA,hiB,raised(hiB),raised(hiA)],material,[crop[0],0,crop[2],v*.12],color,'#22233135');
    if(end)diagonalPlane(p,[hiA,raised(hiA),raised(a),a],material,[crop[0],0,slice*.17,v],color,'#10162568');
    const item={canvas,x:a[0],y:a[1],width:canvas.width/K,height:canvas.height/K,
      mask:[a,b,hiB,raised(hiB),raised(hiA),hiA]};
    const bytes=canvas.width*canvas.height*4;
    while(diagonalFaceBytes+bytes>DIAGONAL_FACE_LIMIT&&diagonalFaces.size){
      const first=diagonalFaces.keys().next().value,old=diagonalFaces.get(first).canvas;
      diagonalFaceBytes-=old.width*old.height*4;diagonalFaces.delete(first);
    }
    diagonalFaces.set(key,item);diagonalFaceBytes+=bytes;
    return item;
  }

  function diagonalWallLayers(list,m,x0,y0,x1,y1) {
    const view=tallyView, focus=view.focus;
    const plinth=m.r===3||m.r===8?1.5:1.25, cap=diagonalTexture(m,'wall');
    for(const {x,y,w,h,landmark} of m.layout.cover){
      if(landmark||x+w<x0||y+h<y0||x>x1+4||y>y1+4)continue;
      const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([px,py])=>view.project(px,py,plinth));
      const [xs,ys]=[points.map(p=>p[0]),points.map(p=>p[1])];
      const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      const depth=x+y+w+h-.06;
      list.push([depth,null,g=>{
        const paint=q=>diagonalPlane(q,points,cap,[0,0,cap?.width||1,cap?.height||1],m.layout.theme.alternate,'#211e2935');
        const hides=focus&&depth>focus.depth&&tallyPointInFace(focus.x,focus.y,points);
        TallyportArchitecture.reveal(g,paint,hides?focus:null,box);
      }]);
    }
    for(let y=Math.max(0,y0-2);y<=Math.min(m.h-1,y1+9);y++)for(let x=Math.max(0,x0-2);x<=Math.min(m.w-1,x1+9);x++){
      const i=y*m.w+x,glyph=m.layout.glyphs[i];
      const tile=m.dt[i], rim=tile===1||tile===4;
      if(!rim&&(tile||glyph==='K'))continue;
      for(const [side,[dx,dy]] of dungeonEdges.entries()){
        const nx=x+dx,ny=y+dy;
        if(nx<0||ny<0||nx>=m.w||ny>=m.h)continue;
        const next=m.dt[ny*m.w+nx];
        if(rim){
          const edgePlan=dx+dy===1&&m.layout.ledges.get(i*2+dy);
          if(!edgePlan)continue;
          const edge=dy?0:1, ax=x+dx, ay=y+dy, z=m.layout.ledgeDepth;
          const p=view.project(ax,ay,-z);
          const lip=diagonalFace(m,z,edge,1,(edge?y:x)%4,false,[4,6,7].includes(m.r));
          const left=p[0]-lip.x,top=p[1]-lip.y;
          list.push([ax+ay+.49,null,g=>{
            if(edgePlan.tops.length){
              g.save();
              DungeonDiagonal.clipLedge(g,view.project,edgePlan);
            }
            g.drawImage(lip.canvas,left,top,lip.width,lip.height);
            if(edgePlan.tops.length)g.restore();
          }]);
          continue;
        }
        if(!next)continue;
        const ax=x+(dx>0?1:0),ay=y+(dy>0?1:0),axis=dy?0:1,normal=dx||dy;
        const stairs=m.layout.stairWalls.get(i*4+side);
        const natural=[4,6,7].includes(m.r), cutHeight=natural?Math.min(m.layout.height,3.7+hash(x,y,73)*1.45):m.layout.height;
        const wallHeight=glyph==='X'?plinth:m.layout.glyphs[ny*m.w+nx]==='+'?1.24:cutHeight;
        const height=stairs==='rim'?.42:stairs==='lintel'?Math.max(.38,wallHeight-2.05):wallHeight;
        const [px,py]=view.project(ax,ay,stairs==='lintel'?2.05:0);
        const end=axis?m.dt[i-m.w]||!m.dt[i-m.w+dx]:m.dt[i-1]||!m.dt[i-1+dy*m.w];
        // Masonry courses span four consecutive bays. Fractured rock instead
        // uses stable, uneven samples and broken crests.
        const sample=natural?Math.floor(hash(x,y,135)*6):(axis?y:x)%4;
        const face=diagonalFace(m,Math.round(height*4)/4,axis,normal,sample,!!end,natural);
        const left=px-face.x,top=py-face.y,box=[left,top,left+face.width,top+face.height];
        if(box[2]<0||box[3]<0||left>vw||top>vh)continue;
        const depth=ax+ay+.5;
        list.push([depth,null,g=>{
          const draw=q=>q.drawImage(face.canvas,left,top,face.width,face.height);
          const hit=focus&&depth>focus.depth&&focus.x>=box[0]-5&&focus.x<=box[2]+5&&
            focus.y>box[1]-8&&focus.y<box[3]+8;
          const obscures=hit&&[[0,0],[-4,0],[4,0],[0,-7],[0,7]].some(([dx,dy])=>
            tallyPointInFace(focus.x-left+dx,focus.y-top+dy,face.mask));
          TallyportArchitecture.reveal(g,draw,obscures?focus:null,box);
        }]);
      }
    }
  }

  function diagonalStairLayer(list,m,e,ox,oy) {
    const flight=e.flight, [sx,sy]=flight.side,[dx,dy]=flight.inward;
    const [x,y]=flight.center,up=e.to<m.f;
    const pr=tallyView.project, plane=(l,d,z)=>pr(x+.5+l*sx+d*dx,y+.5+l*sy+d*dy,z);
    const polys=[],poly=(points,color)=>polys.push([points,color]);
    const floor=diagonalTexture(m,'floor'), wall=diagonalTexture(m,'wall');
    const tread=(points,i)=>polys.push([points,m.layout.theme.floor,floor,
      [0,(floor?.height||1)*(.12+(i%5)*.123),floor?.width||1,(floor?.height||1)*.115],
      i>4?(up?'#19171f19':'#13182052'):(up?'#35232b0b':'#171d2a39')]);
    const course=(points,i,shade)=>polys.push([points,m.layout.theme.wall,wall,
      [0,(wall?.height||1)*(.10+(i%6)*.123),wall?.width||1,(wall?.height||1)*.125],shade]);
    const a=flight.span/2, far=flight.openingFar, near=flight.openingNear, steps=7;
    // A recessed landing has a masonry lip, an open throat and descending treads.
    const bottom=up?0:-1.44;
    const mouth=[plane(-a,near,0),plane(a,near,0),plane(a,far,0),plane(-a,far,0)];
    poly(mouth,'#131922');
    if(!up){
      // The far retaining face and lower floor remain visible on descents
      // that project the flight back under the near lip.
      course([plane(-a,far,0),plane(a,far,0),plane(a,far,bottom),plane(-a,far,bottom)],3,'#14142165');
      tread([plane(-a,far,bottom),plane(a,far,bottom),
        plane(a,far+.32,bottom),plane(-a,far+.32,bottom)],6);
      for(const l of [-a,a]){
        course([plane(l,near,0),plane(l,far,0),plane(l,far,bottom),plane(l,near,bottom)],4,'#14142188');
      }
    }
    for(let i=steps-1;i>=0;i--){
      const t=near-(near-far)*i/steps,next=near-(near-far)*(i+1)/steps;
      const z=(up?1:-1)*i*.19,nz=(up?1:-1)*(i+1)*.19;
      tread([plane(-a,t,z),plane(a,t,z),plane(a,next,z),plane(-a,next,z)],i);
      const nose=t-.052, base=z-.035;
      course([plane(-a,t,z),plane(a,t,z),plane(a,t,base),plane(-a,t,base)],i,'#32252030');
      poly([plane(-a,t,z),plane(a,t,z),plane(a,nose,z),plane(-a,nose,z)],'#ffebcd29');
      const low=Math.min(z,nz),high=Math.max(z,nz);
      course([plane(-a,next,high),plane(a,next,high),plane(a,next,low),plane(-a,next,low)],i,'#1415208c');
    }
    for(const l of [-1,1]){
      course([plane(l*a,near,.21),plane(l*a,far,up?1.55:.21),plane(l*a,far,up?1.34:0),plane(l*a,near,0)],2,'#171b2352');
    }
    list.push([x+y+.78,null,g=>{
      g.save();
      if(!up){
        g.beginPath();g.moveTo(...mouth[0]);
        for(const point of mouth.slice(1))g.lineTo(...point);
        g.closePath();g.clip();
      }
      for(const [points,color,art,crop,shade] of polys)diagonalPlane(g,points,art,crop,color,shade);
      g.restore();
      if(!up){
        g.beginPath();g.moveTo(...mouth[1]);g.lineTo(...mouth[0]);g.lineTo(...mouth[3]);
        g.strokeStyle='#544c4540';g.lineWidth=1;g.stroke();
      }
    }]);
    const [cx,cy]=plane(0,-.12,.16);
    e.rendered={headX:ox+cx,topY:oy+cy-15,left:ox+cx-14,right:ox+cx+14,bottom:oy+cy+11};
  }

  function diagonalGateLayer(list,m,e,ox,oy) {
    if(e.hidden||!e.cells.length)return;
    const [x,y]=e.cells[0],vertical=e.gateAxis==='vertical', t=tallyView.project;
    const span=m.layout.bay,base=[x+(vertical?span/2:0),y+(vertical?0:span/2)], axis=vertical?[0,1]:[1,0];
    const point=(along,z)=>t(base[0]+axis[0]*along*span/2,base[1]+axis[1]*along*span/2,z);
    const top=point(1,1.93),foot=point(1,0);
    e.rendered={headX:ox+top[0],topY:oy+top[1],left:ox+top[0]-T,right:ox+top[0]+T,bottom:oy+foot[1]+T/2};
    const solid=e.kind==='dsecret'||[3,4,6,7].includes(m.r);
    list.push([base[0]+base[1]+1,null,g=>{
      const beam=(u,v,from,to,color)=>diagonalPolygon(g,[point(u,from),point(v,from),point(v,to),point(u,to)],color);
      if(solid){
        const stone=diagonalTexture(m,'wall');
        diagonalPlane(g,[point(.04,1.84),point(1.96,1.84),point(1.96,.03),point(.04,.03)],stone,
          [0,0,stone?.width||1,stone?.height||1],m.layout.theme.alternate,'#19172136');
      }
      for(let i=0;i<8;i++){
        const u=i*.245+.07;
        beam(u,u+(solid?.11:.046),.08,1.84,solid?'#24242d44':'#222c33');
        if(!solid)beam(u+.046,u+.066,.08,1.84,'#847968');
      }
      for(const z of [.16,1.03,1.8])beam(0,2,z,z+.08,m.layout.theme.bridge);
      for(const u of [0,1.88])beam(u,u+.12,0,1.95,m.layout.theme.wall);
    }]);
  }

  function dressDiagonalDungeon(m) {
    const {marks,bay}=m.layout,center=(bay-1)/2;
    for(const [key,part] of [['K','landmark'],['k','fixture']])for(const [x,y] of marks[key]||[]){
      m.props.push({x:x+center,y:y+center,kind:'diagonal_'+part,r:m.r,fade:part==='landmark'});
      m.lights.push({x:x+bay/2,y:y+bay/2,r:part==='landmark'?108:47,c:m.r===6||m.r===7?3:2});
    }
    for(let i=0;i<m.layout.glyphs.length;i++){
      if(m.layout.glyphs[i]!=='+'||(i%m.w)%2||Math.floor(i/m.w)%2)continue;
      m.lights.push({x:i%m.w+1,y:Math.floor(i/m.w)+1,r:68,c:1});
    }
    if(m.r===1&&m.f===0){
      const [x,y]=marks.h[0];
      m.props.push({x:x+1,y:y+.5,kind:'dn_bilge_coil',r:1,sc:.74});
    }
    for(const e of m.ents.filter(e=>e.flight))m.lights.push({x:e.x+.5,y:e.y+.5,r:51,c:m.r===6||m.r===7?3:2});
    const repaint=()=>{for(const c of m.chunks.values()){c.width=0;c.height=0;}m.chunks.clear();};
    const material=m.r===6?['floor','wall','cliff']:['floor','wall'];
    Promise.all([img(DungeonArt.image).p,...material.map(part=>img(diagonalFile(m.r,part)).p)]).then(repaint);
  }

  function diagonalProp(m,kind) {
    const image=diagonalImage(m,kind);
    if(!image)return null;
    const height=kind==='landmark'?(m.r===3?33:m.layout.bay===3?66:55):21;
    return {image,w:height*image.width/image.height,h:height};
  }

  function diagonalPropLayer(list,m,o,x0,y0,x1,y1) {
    if(o.x<x0-4||o.x>x1+4||o.y<y0-4||o.y>y1+8)return;
    const item=diagonalProp(m,o.kind.slice(9));
    if(!item)return;
    const [px,py]=tallyView.project(o.x+.5,o.y+.5);
    const {image,w,h}=item,left=px-w/2,top=py-h;
    const focus=tallyView.focus,depth=o.x+o.y+1;
    list.push([depth,null,g=>{
      const draw=q=>{q.save();q.imageSmoothingEnabled=true;q.drawImage(image,left,top,w,h);q.restore();};
      const obscures=o.fade&&focus&&depth>focus.depth&&focus.x>=left&&focus.x<=left+w&&focus.y>=top&&focus.y<=py;
      TallyportArchitecture.reveal(g,draw,obscures?focus:null,[left,top,left+w,py]);
    }]);
  }

  function diagonalCacheStats(m) {
    const chunks=m?.layout?.diagonal?[...m.chunks.values()].reduce((sum,c)=>sum+c.width*c.height*4,0):0;
    return {faceBytes:diagonalFaceBytes,faceLimit:DIAGONAL_FACE_LIMIT,chunks,
      budgetBytes:DIAGONAL_FACE_LIMIT+DIAGONAL_GROUND_CHUNKS*(CS*TS)**2*4};
  }
