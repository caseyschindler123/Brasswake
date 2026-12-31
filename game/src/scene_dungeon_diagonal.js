/* Packed diagonal material planes, cut walls and measured stairs. Part of Scene. */
  const DIAGONAL_FACE_LIMIT = 8 * 1024 * 1024;
  const DIAGONAL_GROUND_CHUNKS = 35;
  const diagonalFaces = new Map();
  let diagonalFaceBytes = 0;
  let diagonalFaceEvictions = 0;
  let diagonalFaceHits = 0;
  const dungeonEdges = [[0,-1],[0,1],[-1,0],[1,0]];
  const rockQuadrants = [[-1,-1],[1,-1],[1,1],[-1,1]];
  const geologyPeriod = 10;
  const geologyIndex = n => (n%geologyPeriod+geologyPeriod)%geologyPeriod;
  const glacierSpireCut = [[1,0],[1,.79],[.83,.79],[.68,.85],[.55,.90],[.40,.85],[.27,.80],[.13,.79],[0,.74]];
  const diagonalFile = (region, part) => 'dun/diagonal/' + region + '-' + part + '.webp';
  const diagonalRock = region => [4,6,7].includes(region);
  const diagonalPortalCrown = 3.18, diagonalUpperLanding = 1.33;
  const waterLandmark = {
    1:{rim:[[.055,.045],[.945,.045],[.945,.965],[.055,.965]],top:.19,bed:-.27,anchor:.94,material:'floor',
      feet:[[.106,.976],[.901,.905]]},
    2:{rim:[[.11,.18],[.89,.18],[.89,.80],[.11,.80]],top:.11,bed:-.26,anchor:.85,material:'floor',
      cut:[[1,0],[1,.75],[.88,.81],[.76,.83],[.67,.87],[.54,.91],[.39,.87],[.22,.81],[0,.75]]},
    4:{top:-.035,bed:-.20,anchor:.98,offset:.16,rimScale:.73,material:'geology-floor'},
    5:{rim:[[.13,.17],[.87,.17],[.87,.83],[.13,.83]],top:.22,bed:-.18,anchor:1,material:'floor'},
    6:{top:.045,bed:-.23,anchor:.91,material:'wall'},
    7:{top:-.075,bed:-.25,anchor:.759,offset:.08,rimScale:.87,material:'wall',cut:glacierSpireCut}
  };
  const erodedLandmarkRim = [[.15,.27],[.39,.12],[.69,.16],[.84,.29],[.91,.52],[.82,.70],
    [.67,.83],[.43,.89],[.24,.77],[.10,.57]];

  function diagonalAscent(m,flight) {
    const [x,y]=flight.center.map(n=>n+.5),[dx,dy]=flight.inward,[sx,sy]=flight.side;
    // Align to the far side of the authored A bay. The flight ends a tile
    // sooner in a three-tile bay, so its upper landing spans the difference.
    const wall=.5-m.layout.bay;
    const side=dungeonEdges.findIndex(([ox,oy])=>ox===dx&&oy===dy);
    const faces=[-.5,.5].map(offset=>{
      const tx=Math.floor(x+sx*offset+dx*(wall-.03)),ty=Math.floor(y+sy*offset+dy*(wall-.03));
      return (ty*m.w+tx)*4+side;
    });
    return {wall,faces};
  }

  function diagonalCaption(text, x, y, width, height, ratio, obstacles, measure) {
    const gap=6*ratio,lineHeight=15*ratio,pad=7*ratio;
    const parts=text.split(' · '), variants=[[text]];
    if(parts.length>2)variants.push([parts.slice(0,-1).join(' · '),parts.at(-1)]);
    let best=null;
    for(const lines of variants){
      const w=Math.max(...lines.map(measure))+2*pad,h=17*ratio+(lines.length-1)*lineHeight;
      if(w>width-2*gap)continue;
      const clampY=value=>Math.max(gap,Math.min(height-gap-h,value));
      const preferred=clampY(y-12*ratio),heights=new Set([preferred]);
      for(const {top,bottom} of obstacles){heights.add(clampY(top-h-gap));heights.add(clampY(bottom+gap));}
      for(const top of heights){
        let lanes=[[gap,width-gap]];
        for(const block of obstacles){
          if(top+h+gap<=block.top||top-gap>=block.bottom)continue;
          lanes=lanes.flatMap(([left,right])=>{
            if(block.left-gap>=right||block.right+gap<=left)return [[left,right]];
            return [[left,block.left-gap],[block.right+gap,right]].filter(([a,b])=>b-a>=w);
          });
        }
        for(const [left,right] of lanes){
          if(right-left<w)continue;
          const cx=Math.max(left+w/2,Math.min(x,right-w/2));
          const score=Math.abs(cx-x)+2*Math.abs(top-preferred)+(lines.length-1)*24*ratio;
          if(!best||score<best.score)best={left:cx-w/2,top,width:w,height:h,lines,lineHeight,score};
        }
      }
    }
    return best;
  }

  let dungeonCaptionHUD;
  function diagonalCaptionHUD(canvas,now) {
    if(dungeonCaptionHUD?.width===canvas.width&&dungeonCaptionHUD.height===canvas.height&&now<dungeonCaptionHUD.until)
      return dungeonCaptionHUD.rects;
    const frame=canvas.getBoundingClientRect(), sx=canvas.width/frame.width,sy=canvas.height/frame.height;
    const rects=[...document.querySelectorAll('#combat-bar:not([hidden]), #nav .nav-destinations, .movement-joystick, #minimap, #placebar')]
      .map(el=>el.getBoundingClientRect()).filter(box=>box.width&&box.height)
      .map(({left,right,top,bottom})=>({left:(left-frame.left)*sx,right:(right-frame.left)*sx,
        top:(top-frame.top)*sy,bottom:(bottom-frame.top)*sy}));
    dungeonCaptionHUD={width:canvas.width,height:canvas.height,until:now+100,rects};
    return rects;
  }
  // Surveyed bank corners and exposed crests. Entries are vertex x/y,
  // atlas column and height in tiles, with spacing suited to each floor.
  const diagonalSilhouetteSites = {
    4: [
      [[18,15,1,.68],[18,18,2,.65],[18,24,0,.63],[27,12,0,.56]],
      [[18,12,2,.67],[24,15,1,.66],[21,24,0,.53]],
      [[27,18,0,.65],[33,15,2,.68],[30,24,1,.57]],
      [[24,18,1,.75],[18,18,2,.76],[24,24,0,.70],[30,9,0,.56],[26,6,2,.57]]
    ],
    6: [
      [[3,6,0,.76],[9,9,2,.57],[13,3,1,.78],[45,18,0,.70]],
      [[3,9,0,.85],[7,3,1,.71],[6,12,2,.56],[21,9,2,.59],[42,21,1,.70]],
      [[6,6,2,.61],[15,3,0,.75],[21,27,1,.66],[42,12,2,.52]],
      [[3,6,1,.72],[6,9,2,.54],[12,3,0,.84],[33,12,2,.62],[48,12,1,.73]]
    ]
  };
  const diagonalMasonry = {
    1: {joint:.66, stain:'#392f2560', trim:'#b8a48640'},
    2: {joint:.82, stain:'#42697260', trim:'#b2bdad45'},
    3: {joint:.38, stain:'#77513547', trim:'#ead0a359'},
    5: {joint:.64, stain:'#280f0d73', trim:'#cd946947'},
    8: {joint:.34, stain:'#5a322943', trim:'#dbc09848'}
  };

  // Share crest heights across both normals. Low-frequency interpolation
  // leaves long shelves intact and carries the same strata around corners.
  function diagonalCrest(m,x,y) {
    const span=6,u=x/span,v=y/span,ix=Math.floor(u),iy=Math.floor(v);
    const mix=(a,b,t)=>a+(b-a)*t;
    const smooth=t=>t*t*(3-2*t);
    const sample=(a,b)=>hash(a,b,173+m.r*17+m.f*71);
    const value=mix(mix(sample(ix,iy),sample(ix+1,iy),smooth(u-ix)),
      mix(sample(ix,iy+1),sample(ix+1,iy+1),smooth(u-ix)),smooth(v-iy));
    return Math.min(m.layout.height,Math.round((2.55+value*2.9)*4)/4);
  }

  function diagonalCrests(m) {
    if(!diagonalRock(m.r))return null;
    const width=m.w+1;
    return Float32Array.from({length:width*(m.h+1)},(_,i)=>
      diagonalCrest(m,i%width,Math.floor(i/width)));
  }

  function diagonalRidge(m,x,y,axis) {
    const phase=m.f*2.19+m.r*1.37;
    const distance=(u,v)=>Math.min(...m.layout.flights.map(({center})=>Math.hypot(u-center[0],v-center[1])));
    const rise=(u,v)=>{
      const clear=Math.max(0,Math.min(1,(distance(u,v)-1.8)/1.6));
      const rock=.55*Math.sin(u*1.02+v*.79+phase)+.39*Math.sin(u*.76-v*1.52+phase*.59)+
        .22*Math.sin(u*1.82+v*1.07-phase*.35);
      return rock*clear*clear*(3-2*clear);
    };
    const dx=1-axis,dy=axis,t=.5;
    if(distance(x+dx*t,y+dy*t)<2.0)return null;
    const a=rise(x,y),b=rise(x+dx,y+dy),mid=rise(x+dx*t,y+dy*t);
    const snap=n=>Math.round(n*8)/8;
    return {
      a:snap(a),b:snap(b),
      crown:snap(mid-(a+b)*.5),
      shelf:snap(.26+.20*Math.sin(x*.77+y*1.04+phase)+.09*Math.cos(x*1.87-y*1.11)),
      notch:snap(.12+.14*Math.cos(x*.86-y*1.23+phase))
    };
  }

  function diagonalImage(m,part) {
    if(!['floor','wall','landmark','fixture','cliff','geology','geology-alt','geology-floor','silhouette','vault','bolt'].includes(part))return null;
    const slot=img(diagonalFile(m.r,part));
    return slot.ok?slot.im:null;
  }

  const geologyPart = m => m.r===4&&m.f%2?'geology-alt':'geology';

  function diagonalTexture(m,part) {
    const modern=part==='wall'&&diagonalRock(m.r)?
      diagonalImage(m,geologyPart(m))||(m.r===6&&diagonalImage(m,'cliff'))||diagonalImage(m,part):diagonalImage(m,part);
    if(modern)return modern;
    const rc=DungeonArt.themes[m.r]?.[part==='wall'?'wall':part==='deck'?'alternate':part];
    return rc&&have(DungeonArt.image)?cut(DungeonArt.image,...rc):null;
  }

  // Bank stain and ice fractures follow the world edge through chunk cuts.
  // All paint stays on its own top plane; the existing drop mask owns depth.
  function diagonalShore(g,m,x,y,dx,dy,wet) {
    const ax=x+(dx>0?1:0),ay=y+(dy>0?1:0);
    const ice=m.r===7;
    const point=(t,offset)=>[(ax+Math.abs(dy)*t-dx*offset)*TS,
      (ay+Math.abs(dx)*t-dy*offset)*TS];
    const line=(scale,phase)=>{
      const points=[];
      for(let j=0;j<=4;j++){
        const t=j/4, u=ax+Math.abs(dy)*t,v=ay+Math.abs(dx)*t;
        const s=u*.81+v*.73;
        const profile=.51+.24*Math.sin(s*1.68+phase)+.15*Math.cos(s*3.19+m.f);
        points.push(point(t,scale*profile));
      }
      return points;
    };
    const edge=[point(0,0),point(1,0)];
    const spread=wet?(ice?.48:.66):ice?.34:.67;
    diagonalPolygon(g,[...edge,...line(spread,1).reverse()],
      wet?(ice?'#49738761':'#70675666'):(ice?'#adc8d32b':'#47342839'));
    diagonalPolygon(g,[...edge,...line(spread*.66,1).reverse()],
      wet?(ice?'#0f263966':'#172b2b68'):(ice?'#82a3b738':'#4b34295a'));
    const knot=hash(ax,ay,m.f*39+m.r);
    if(wet){
      if(!ice)return;
      if(knot<.43)return;
      // Submerged scree and broken ice sit on the water side of the edge.
      const start=.11+knot*.19, reach=.15+knot*.52;
      const stone=[point(start,.10),point(start+.16,reach*.77),point(.65,reach),
        point(.88,reach*.61),point(.94,.14),point(.61,.065)];
      diagonalPolygon(g,stone,ice?'#4c758987':'#6157438f');
      diagonalPolygon(g,[stone[1],stone[2],stone[3],point(.71,reach*.57)],
        ice?'#7c9eac57':'#89745a74');
      return;
    }
    if(knot<.32)return;
    const vein=ice?[point(.13,.05),point(.35,.19),point(.59,.091),point(.72,.32)]:
      [point(.07,.16),point(.28,.46*knot),point(.51,.27),point(.72,.16),point(.94,.07)];
    g.beginPath();g.moveTo(...vein[0]);
    if(ice)for(const p of vein.slice(1))g.lineTo(...p);
    else {
      g.bezierCurveTo(...vein[1],...vein[2],...vein[3]);g.lineTo(...vein[4]);
    }
    g.lineCap='round';g.lineJoin='round';
    g.strokeStyle=ice?'#43667694':'#39271cb8';g.lineWidth=ice?1.05:3.9*knot;
    g.stroke();
    if(!ice){
      g.strokeStyle='#c18b6479';g.lineWidth=1.6*knot;g.stroke();
      g.beginPath();g.moveTo(...vein[2]);g.lineTo(...point(.60,.48*knot));g.lineTo(...point(.75,.65*knot));
      g.strokeStyle='#4c3527af';g.lineWidth=1.9*knot;g.stroke();
    }
  }

  function diagonalBankReach(m,x,y) {
    const wave=.5+.25*Math.sin(x*.91+y*.63+m.f*2.35)+.19*Math.cos(x*1.30-y*.93-m.f);
    return .06+.48*wave;
  }

  function diagonalBankFace(m,[[ax,ay],[bx,by]]) {
    const points=Array.from({length:6},(_,i)=>{
      const t=1-i/5,x=ax+(bx-ax)*t,y=ay+(by-ay)*t;
      const depth=m.layout.ledgeDepth*(.28+diagonalBankReach(m,x,y)*1.30);
      return [x,y,-depth];
    });
    return [[ax,ay,0],[bx,by,0],...points];
  }

  function diagonalBankApron(g,m,x,y,dx,dy,clay) {
    const ax=x+(dx>0?1:0),ay=y+(dy>0?1:0),X=x*TS,Y=y*TS;
    const grade=(t,fraction)=>{
      const u=ax+Math.abs(dy)*t,v=ay+Math.abs(dx)*t;
      const reach=diagonalBankReach(m,u,v)*fraction;
      return [(u-dx*reach)*TS,(v-dy*reach)*TS];
    };
    const edge=[[ax*TS,ay*TS],[(ax+Math.abs(dy))*TS,(ay+Math.abs(dx))*TS]];
    const rim=fraction=>[1,.8,.6,.4,.2,0].map(t=>grade(t,fraction));
    diagonalPolygon(g,[...edge,...rim(1.16)],'#45606458');
    diagonalPolygon(g,[...edge,...rim(1)],'#695841a9');
    if(clay){
      g.save();g.clip();g.globalAlpha=.62;
      const u=clay.width/geologyPeriod,v=clay.height/4;
      g.drawImage(clay,geologyIndex(x+m.f*3)*u,(y+m.r)%4*v,u,v,X,Y,TS,TS);
      g.restore();
    }
    diagonalPolygon(g,[...edge,...rim(1)],'#29484a4a');
    diagonalPolygon(g,[...edge,...rim(.35)],'#26332c6b');
  }

  function diagonalIceCrossing(g,m,x,y) {
    const X=x*TS,Y=y*TS;
    const bank=dungeonEdges.find(([dx,dy])=>m.dt[(y+dy)*m.w+x+dx]===1);
    let light='#aac5d341';
    if(bank){
      const [dx,dy]=bank,edgeX=X+(dx>0?TS:0),edgeY=Y+(dy>0?TS:0);
      light=g.createLinearGradient(edgeX,edgeY,edgeX-dx*TS,edgeY-dy*TS);
      light.addColorStop(0,'#aac5d300');
      light.addColorStop(.55,'#aac5d322');
      light.addColorStop(1,'#aac5d341');
    }
    g.fillStyle=light;g.fillRect(X,Y,TS,TS);
  }

  function diagonalShoal(g,m,x,y) {
    const width=m.w+1;
    for(const [dx,dy] of [[0,0],[1,0],[1,1],[0,1]]){
      const shape=m.diagonalShoals?.get((y+dy)*width+x+dx);
      if(!shape)continue;
      const [u,v,radius]=shape, cx=(x+dx+u)*TS,cy=(y+dy+v)*TS;
      const bed=g.createRadialGradient(cx,cy,0,cx,cy,radius*TS);
      bed.addColorStop(0,'#816651a2');bed.addColorStop(.42,'#6f675473');
      bed.addColorStop(.75,'#615c4540');bed.addColorStop(1,'#615c4500');
      g.fillStyle=bed;g.fillRect(x*TS,y*TS,TS,TS);
    }
  }

  // The second floor painting has a transparent top margin. Use the same
  // solid square for ground, raised platforms and doorway stone. Leave all
  // other sheets and the alternate atlas untouched.
  function diagonalFloorCrop(m,art){
    return m.r===2&&art?.width===289&&art.height===320
      ?[0,22,289,289]:[0,0,art?.width||1,art?.height||1];
  }

  function diagonalGround(m,g,x0,y0) {
    const { theme,glyphs }=m.layout;
    const floor=diagonalTexture(m,'floor'),deck=diagonalTexture(m,'deck'),water=diagonalTexture(m,'hazard');
    const floorY=diagonalFloorCrop(m,floor)[1];
    const geology=diagonalRock(m.r)&&diagonalImage(m,m.r===4?'geology-floor':'geology');
    g.imageSmoothingEnabled=true;
    for(let y=y0;y<y0+CS;y++)for(let x=x0;x<x0+CS;x++){
      const i=y*m.w+x,t=x>=m.w||y>=m.h?0:glyphs[i]==='K'?(m.diagonalIslands.get(i)||1):m.dt[i],X=x*TS,Y=y*TS;
      const naturalCrossing=t===4&&(m.r===4||m.r===7);
      g.fillStyle=t===1||naturalCrossing?theme.floor:t===4?theme.bridge:t===2?theme.water:t===3?theme.hazard:'#161b22';
      g.fillRect(X,Y,TS,TS);
      const art=t===1||naturalCrossing?floor:t===4?([3,6].includes(m.r)?floor:deck):t===2||t===3?water:null;
      if(geology&&(t===1||naturalCrossing)){
        const u=geology.width/geologyPeriod,v=geology.height/4;
        g.drawImage(geology,geologyIndex(x+m.f*3)*u,(y+m.r)%4*v,u,v,X,Y,TS,TS);
        g.fillStyle=m.r===7?'#d0e6ef57':m.r===6?'#bab0ca26':'#aa745d2b';
        g.fillRect(X,Y,TS,TS);
        g.globalAlpha=m.r===7?.26:.32;
      }
      if(art){
        const side=Math.min(art.width,art.height)/2;
        const yOffset=art===floor?floorY:0;
        g.drawImage(art,(x&1)*side,yOffset+(y&1)*side,side,side,X,Y,TS,TS);
      }
      g.globalAlpha=1;
      if(t===1||t===4){
        const grade=['#0d12172b','#18212e39','#15142347','#180f1b50'][m.f];
        const glaze=naturalCrossing?grade:
          glyphs[i]==='+'?'#f7dcb023':t===4?'#d9af7231':
          grade;
        g.fillStyle=glaze;g.fillRect(X,Y,TS,TS);
        if(naturalCrossing&&m.r===7)diagonalIceCrossing(g,m,x,y);
        if(!m.dt[i-1]&&x>0){g.fillStyle='#10121732';g.fillRect(X,Y,4,TS);}
        if(!m.dt[i-m.w]&&y>0){g.fillStyle='#10121744';g.fillRect(X,Y,TS,5);}
        for(const [dx,dy] of dungeonEdges){
          const nx=x+dx,ny=y+dy;
          if(nx<0||nx>=m.w||ny<0||ny>=m.h||m.dt[ny*m.w+nx]!==2)continue;
          if(m.r===4||m.r===7){
            diagonalShore(g,m,x,y,dx,dy,false);
            continue;
          }
          const width=t===4?2:3+Math.round(hash(dx?x:Math.floor(x/3),dy?y:Math.floor(y/3),m.r*67+m.f)*3);
          g.fillStyle=m.r===7?'#d8e4ec39':m.r===5?'#56302555':m.r===4?'#36292346':'#4a555b3d';
          g.fillRect(dx>0?X+TS-width:X,dy>0?Y+TS-width:Y,dx?width:TS,dy?width:TS);
        }
      }
      if(t===2||t===3){
        g.fillStyle=t===3&&m.r===5?'#ff7a284f':m.r===7?'#183144ad':m.r===6?'#091e31b8':'#194e5a88';
        g.fillRect(X,Y,TS,TS);
        for(const [dx,dy] of dungeonEdges){
          if(x+dx<0||y+dy<0||x+dx>=m.w||y+dy>=m.h)continue;
          if(![1,4].includes(m.dt[i+dx+dy*m.w]))continue;
          if(m.r===4||m.r===7){
            diagonalShore(g,m,x,y,dx,dy,true);
            if(m.r===4)diagonalBankApron(g,m,x,y,dx,dy,geology);
            continue;
          }
          const ax=x+(dx>0?1:0),ay=y+(dy>0?1:0);
          const start=[X+(dx>0?TS:0),Y+(dy>0?TS:0)],end=[start[0]+Math.abs(dy)*TS,start[1]+Math.abs(dx)*TS];
          const depth=(vx,vy)=>3+hash(Math.floor(vx/2),Math.floor(vy/2),m.r*109+m.f)*5;
          const width0=depth(ax,ay),width1=depth(ax+Math.abs(dy),ay+Math.abs(dx));
          const shadow=[start,end,[end[0]-dx*width1,end[1]-dy*width1],[start[0]-dx*width0,start[1]-dy*width0]];
          diagonalPolygon(g,shadow,m.r===7?'#101c2d71':'#14202d86');
        }
        if(t===2&&m.r===4)diagonalShoal(g,m,x,y);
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

  function diagonalRoot(g,offset,span,material){
    g.save();g.translate(-offset,0);g.scale(1,span);
    const roots=[
      {path:[[.15,.93],[.82,.94],[1.20,.60],[1.68,.58],[2.29,.55],[2.00,.27],[2.93,.22],[3.59,.17],[3.22,.06],[4.78,0]],width:.12},
      {path:[[1.26,.66],[1.73,.76],[2.32,.72],[2.63,.58],[2.99,.43],[3.53,.51],[4.04,.35]],width:.065},
      {path:[[2.55,.29],[2.49,.17],[2.29,.19],[2.49,0]],width:.058},
      {path:[[1.56,.61],[1.38,.35],[.51,.37],[.30,.17]],width:.042}
    ];
    g.lineCap='round';
    const grain=g.createPattern(material,'repeat');
    grain.setTransform(new DOMMatrix([2.1/material.width,0,0,.42/material.height,.09,.08]));
    for(const {path,width} of roots){
      g.beginPath();g.moveTo(...path[0]);
      for(let i=1;i<path.length;i+=3)g.bezierCurveTo(...path.slice(i,i+3).flat());
      g.strokeStyle='#2119108a';g.lineWidth=width*1.1;g.stroke();
      g.strokeStyle=grain;g.lineWidth=width*.86;g.stroke();
      g.strokeStyle='#16131040';g.lineWidth=width*.33;g.stroke();
    }
    g.restore();
  }

  function diagonalRockRuns(m){
    const edges=[],at=new Map(),width=m.w+1;
    const open=(x,y)=>x>=0&&y>=0&&x<m.w&&y<m.h&&m.dt[y*m.w+x];
    const add=(point,edge)=>{
      if(!at.has(point))at.set(point,[]);
      at.get(point).push(edge);
    };
    for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
      const cell=y*m.w+x;
      if(m.dt[cell]||['K','X'].includes(m.layout.glyphs[cell]))continue;
      for(const [side,[dx,dy]] of dungeonEdges.entries()){
        if(!open(x+dx,y+dy)||m.layout.stairWalls.has(cell*4+side))continue;
        const a=(y+(dy>0?1:0))*width+x+(dx>0?1:0);
        const edge={id:cell*4+side,a,b:a+(dy?1:width)};
        edges.push(edge);add(edge.a,edge);add(edge.b,edge);
      }
    }
    const runs=new Map();
    const trace=(edge,start)=>{
      const runId=edge.id,origin=start,sequence=[],phase=Math.floor(hash(start%width,Math.floor(start/width),m.r*13+m.f)*geologyPeriod);
      while(edge&&!runs.has(edge.id)){
        const back=edge.b===start, to=back?edge.a:edge.b;
        const info={sample:geologyIndex(phase+sequence.length),back,runId};
        runs.set(edge.id,info);sequence.push(info);
        const links=at.get(to);
        edge=links.length===2?links.find(link=>!runs.has(link.id)):null;
        start=to;
      }
      if(m.r===4&&sequence.length>=7){
        const first=1+Math.floor(hash(phase,sequence.length,m.f*31)*Math.max(1,sequence.length-6));
        for(let i=0;i<5;i++)sequence[first+i].root=i;
      }
      if(start===origin&&sequence.length){
        const step=geologyPeriod*Math.max(1,Math.round(sequence.length/geologyPeriod))/sequence.length;
        sequence.forEach((info,i)=>{info.sample=geologyIndex(phase+i*step);info.step=step;});
      }
    };
    for(const edge of edges)for(const vertex of [edge.a,edge.b]){
      if(at.get(vertex).length!==2&&!runs.has(edge.id))trace(edge,vertex);
    }
    for(const edge of edges)if(!runs.has(edge.id))trace(edge,edge.a);
    return runs;
  }

  function diagonalFace(m,height,axis,normal,sample,end,natural,nextHeight=height,ledge=false,shoulder=0,cornerA=0,cornerB=0,run=null,joined=shoulder,ridge=null) {
    const material=diagonalTexture(m,'wall');
    const geology=natural&&material&&material===diagonalImage(m,geologyPart(m));
    const key=[m.r,m.f,height,nextHeight,axis,normal,sample,end,ledge,shoulder,cornerA,cornerB,run?.back,run?.step,run?.root,joined,
      ridge?.crown,ridge?.shelf,ridge?.notch,!!material,!!diagonalImage(m,'wall'),
      m.r===6&&!!diagonalImage(m,'cliff'),!!geology].join(':');
    if(diagonalFaces.has(key)){
      const warm=diagonalFaces.get(key);
      diagonalFaces.delete(key);diagonalFaces.set(key,warm);diagonalFaceHits++;return warm;
    }
    const edge=axis===0?[T,T/2]:[-T,T/2];
    const midHeight=(height+nextHeight)/2+(ridge?.crown||0);
    const faceHeight=Math.max(height,nextHeight,midHeight)*TALLY_METRE,ex=axis===0?0:T;
    const thickness=ledge?.12:natural?.36:.18;
    const margin=Math.ceil(T*(ridge?.82:natural&&!ledge?.55:thickness))+2;
    const resolution=natural?Math.min(K,2):K;
    const width=T+2*margin,bottom=Math.ceil(faceHeight*resolution)/resolution+6;
    const canvas=mk(Math.ceil(width*resolution),Math.ceil((bottom+T/2+5)*resolution)),p=canvas.getContext('2d');
    p.scale(resolution,resolution);
    const a=[ex+margin,bottom],b=[a[0]+edge[0],a[1]+edge[1]];
    const crestA=[a[0],a[1]-height*TALLY_METRE],crestB=[b[0],b[1]-nextHeight*TALLY_METRE];
    const sign=ledge?normal:-normal;
    const shoulderDepth=m.r===6?.085:.16;
    const recess=pt=>[pt[0]+T*shoulderDepth*sign*(axis?1:-1),pt[1]+T*shoulderDepth*.5*sign];
    const bevel=(pt,corner,bit)=>{
      if(!corner)return shoulder&bit?recess(pt):pt;
      if(!natural)return pt;
      const [x,y]=rockQuadrants[corner-1],size=T*shoulderDepth;
      return [pt[0]+size*(x-y),pt[1]+size*(x+y)/2];
    };
    const hiA=bevel(crestA,cornerA,1),hiB=bevel(crestB,cornerB,2);
    const raised=(pt,z)=>{
      const depth=natural&&!ledge?Math.min(thickness,shoulderDepth+Math.max(0,z-2)*(m.r===6?.043:.067)):thickness;
      return [pt[0]+T*depth*sign*(axis?1:-1),pt[1]+T*depth*.5*sign];
    };
    const capAt=(point,z,corner)=>{
      if(!corner)return raised(point,z);
      const [x,y]=rockQuadrants[corner-1],size=T*(m.r===6?.09:.12);
      return [point[0]+size*(x-y),point[1]+size*(x+y)/2];
    };
    const capA=capAt(hiA,height,cornerA),capB=capAt(hiB,nextHeight,cornerB);
    const insetPoint=(pt,depth)=>[pt[0]+T*depth*sign*(axis?1:-1),pt[1]+T*.5*depth*sign];
    const mid=[a[0]+edge[0]/2,a[1]+edge[1]/2-midHeight*TALLY_METRE];
    const hiMid=ridge?insetPoint(mid,Math.max(.04,shoulderDepth+ridge.notch)):null;
    const capMid=ridge?insetPoint(hiMid,Math.max(.07,ridge.shelf)):null;
    const color=m.layout.theme.alternate;
    const slice=(material?.width||1)/4, v=material?.height||1;
    const stretch=(cornerA||cornerB) ? .36 : joined ? natural?.18:.22 : 0;
    const crop=geology?[material.width/geologyPeriod*geologyIndex(sample),0,material.width/geologyPeriod,v]:
      [slice*(sample%4),sample<4?0:v*.06,slice,v*.94];
    const shade=natural
      ? normal===1?axis?'#18222e36':'#19202a28':axis?'#15202919':'#b2987a12'
      : normal===1?axis?'#151b2866':'#14172240':axis?'#1218272e':'#3a273824';
    // Keep the wall grain in a continuous vertical plane under the cut crest.
    const shoulderA=[a[0],a[1]-height*TALLY_METRE*.72],shoulderB=[b[0],b[1]-nextHeight*TALLY_METRE*.72];
    const shoulderMid=ridge?insetPoint([mid[0],mid[1]+midHeight*TALLY_METRE*.28],ridge.notch*.44):null;
    const upper=ridge?[hiA,hiMid,hiB]:[hiA,hiB];
    const lower=ridge?[shoulderA,shoulderMid,shoulderB]:[shoulderA,shoulderB];
    const rim=ridge?[capA,capMid,capB]:[capA,capB];
    // A small overlap seals subpixel antialiasing only at a shared
    // straight face. Corners still meet at the identical crest vertex.
    const overlap=natural?.07:.15;
    const bleed=(point,bit)=>joined&bit?point.map((v,i)=>v+edge[i]*(bit===1?-overlap:overlap)):point;
    diagonalPolygon(p,[bleed(hiA,1),...upper.slice(1,-1),bleed(hiB,2),
      bleed(shoulderB,2),bleed(b,2),bleed(a,1),bleed(shoulderA,1)],color);
    p.save();p.clip();
    const left=[a[0]-edge[0]*stretch,a[1]-edge[1]*stretch],
      right=[b[0]+edge[0]*stretch,b[1]+edge[1]*stretch];
    if(geology){
      // The clip owns the silhouette. The material plane keeps a constant
      // height above grade even when adjacent crests differ.
      const back=run?.back, start=back?b:a, direction=back?-1:1, cell=material.width/geologyPeriod;
      const span=TALLY_METRE*Math.max(5,m.layout.height+.15);
      p.save();
      p.imageSmoothingEnabled=true;
      p.transform(edge[0]*direction,edge[1]*direction,0,-1,...start);
      const step=run?.step||1;
      let left=-1,source=geologyIndex(sample-step);
      p.save();p.translate(0,span);p.scale(1,-1);
      while(left<2-.00001){
        const size=Math.min(2-left,(geologyPeriod-source)/step);
        p.drawImage(material,source*cell,0,size*step*cell,v,left,0,size,span);
        left+=size;source=0;
      }
      p.restore();
      p.fillStyle=shade;p.fillRect(-1,0,3,span);
      if(m.r===6){
        // Slate receives broad cool bounce while cracks retain their value.
        p.globalCompositeOperation='screen';
        p.fillStyle=axis?'#788ca637':'#9ca8ba40';p.fillRect(-1,0,3,span);
        p.globalCompositeOperation='source-over';
      }
      if(run?.root!=null)diagonalRoot(p,run.root,span,material);
      p.restore();
    }else{
      diagonalPlane(p,[[left[0],left[1]-faceHeight-2],[right[0],right[1]-faceHeight-2],right,left],
        material,crop,color,shade);
    }
    if(shoulder||ridge){
      const light=p.createLinearGradient(0,Math.min(...upper.map(point=>point[1])),
        0,Math.max(...lower.map(point=>point[1])));
      light.addColorStop(0,m.r===7?(ridge?'#afd4ec47':'#c4dfec25'):ridge?'#aab8cb34':'#c1a98c17');
      light.addColorStop(1,'#c4dfec00');
      diagonalPolygon(p,[...upper,...lower.slice().reverse()],light);
    }
    const profile=diagonalMasonry[m.r];
    const foot=(pt,fraction)=>[pt[0],pt[1]-faceHeight*fraction];
    const band=(from,to,tint)=>diagonalPolygon(p,[foot(a,to),foot(b,to),foot(b,from),foot(a,from)],tint);
    const inset=(start,stop,from,to,tint)=>{
      const along=t=>[a[0]+edge[0]*t,a[1]+edge[1]*t];
      const l=along(start),r=along(stop);
      diagonalPolygon(p,[foot(l,to),foot(r,to),foot(r,from),foot(l,from)],tint);
    };
    if(ledge){
      const fluid=m.r===4||m.r===7;
      if(fluid){
        p.save();p.transform(edge[0],edge[1],0,-faceHeight,...a);
        const submerged=p.createLinearGradient(0,0,0,1);
        submerged.addColorStop(0,m.r===7?'#0f3243af':'#152b29b3');
        submerged.addColorStop(.62,m.r===7?'#15202917':'#3b382f95');
        submerged.addColorStop(1,m.r===7?'#719bab22':'#3b3e30bc');
        p.fillStyle=submerged;p.fillRect(-1,0,3,1);
        p.restore();
      }else{
        band(0,.44,['#0d191f79','#17262e66','#49627153'][m.f%3]);
        band(.8,1,m.r===5?'#d982544f':'#a8a38643');
      }
    }else if(natural){
      p.save();p.transform(edge[0],edge[1],0,-1,...a);
      const contact=p.createLinearGradient(0,0,0,TALLY_METRE*2.1);
      contact.addColorStop(0,m.r===6?'#141c2d4c':'#0d182872');
      contact.addColorStop(1,'#141a2400');
      p.fillStyle=contact;p.fillRect(-1,0,3,TALLY_METRE*2.1);
      p.restore();
    }else if(profile&&height>1.4){
      band(0,.16,profile.stain);
      if(end||sample===2||sample===3){
        band(profile.joint,profile.joint+.042,'#16182170');
        band(profile.joint+.042,profile.joint+.07,profile.trim);
      }
      if(end){
        inset(0,.14,0,1,'#1a141750');
        inset(.14,.23,.1,.94,profile.trim);
      }
      if(!end&&sample===(m.f*3+m.r)%8){
        const low=[.26,.34,.44,.21][m.f], high=low+(m.r===8?.33:m.r===5?.19:.26);
        inset(.13,.89,low,high,'#12141965');
        inset(.17,.85,low,low+.032,profile.trim);
        if(m.r===1||m.r===5){
          for(const t of [.29,.48,.67])inset(t,t+.057,low+.04,high-.03,profile.stain);
        }
      }
    }
    p.restore();
    const top=[bleed(hiA,1),...upper.slice(1,-1),bleed(hiB,2),
      bleed(capB,2),...rim.slice(1,-1),bleed(capA,1)];
    diagonalPolygon(p,top,color);
    p.save();p.clip();
    const delta=raised([0,0],Math.max(height,nextHeight));
    const capCrop=[crop[0],crop[1],crop[2],crop[3]*.17];
    if(ridge&&geology){
      // Run-aligned grain continues through slices as the exposed cap
      // changes width. The cap path, rather than the image, cuts the rock.
      const start=run?.back?hiB:hiA,finish=run?.back?hiA:hiB;
      const cell=material.width/geologyPeriod,step=run?.step||1;
      p.transform(finish[0]-start[0],finish[1]-start[1],0,T*.44,...start);
      let left=-1,source=geologyIndex(sample-step);
      while(left<2-.00001){
        const size=Math.min(2-left,(geologyPeriod-source)/step);
        p.drawImage(material,source*cell,v*.07,size*step*cell,v*.32,left,-2,size,4);
        left+=size;source=0;
      }
      p.fillStyle=m.r===7?'#9dcbe052':'#6d819e42';p.fillRect(-1,-2,3,4);
    }else if(natural&&material){
      const xs=top.map(point=>point[0]),ys=top.map(point=>point[1]);
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
      p.imageSmoothingEnabled=true;
      p.drawImage(material,...capCrop,x,y,w,h);
      p.fillStyle=m.r===6?'#8291aa31':'#24283930';p.fillRect(x,y,w,h);
    }else{
      diagonalPlane(p,[hiA,hiB,[hiB[0]+delta[0],hiB[1]+delta[1]],[hiA[0]+delta[0],hiA[1]+delta[1]]],
        material,capCrop,color,'#22233145');
    }
    p.restore();
    if(end&&!cornerA&&m.r!==6&&m.r!==8)diagonalPlane(p,[hiA,capA,raised(a,height),a],material,[crop[0],crop[1],crop[2]*.52,crop[3]],color,
      natural?'#10162533':'#10162568');
    const item={canvas,x:a[0],y:a[1],width:canvas.width/resolution,height:canvas.height/resolution,
      masks:[[a,b,shoulderB,...upper.slice().reverse(),shoulderA],top]};
    const bytes=canvas.width*canvas.height*4;
    while(diagonalFaceBytes+bytes>DIAGONAL_FACE_LIMIT&&diagonalFaces.size){
      const first=diagonalFaces.keys().next().value,old=diagonalFaces.get(first).canvas;
      diagonalFaceBytes-=old.width*old.height*4;diagonalFaces.delete(first);diagonalFaceEvictions++;
    }
    diagonalFaces.set(key,item);diagonalFaceBytes+=bytes;
    return item;
  }

  function diagonalIslandLayer(list,m,x,y,w,h,support){
    const project=tallyView.project,wall=diagonalTexture(m,'wall'),
      top=diagonalTexture(m,support.material)||diagonalTexture(m,'floor');
    const natural=!support.rim,hot=m.r===5;
    const rim=(support.rim||erodedLandmarkRim)
      .map(([u,v],i)=>{
        const scale=support.rimScale||1;
        return [x+(.5+(u-.5)*scale)*w,y+(.5+(v-.5)*scale)*h,
          support.top+(natural?(hash(x+i,y,m.f)-.5)*.12:0)];
      });
    const raised=rim.map(coords=>project(...coords));
    const waterline=rim.map(([u,v])=>project(u+(u-x-w/2)*.04,v+(v-y-h/2)*.04,support.bed));
    const crop=[0,0,wall?.width||1,(wall?.height||1)*.37],color=m.layout.theme.alternate;
    list.push([x+y+(w+h)/2-.12,null,g=>{
      const [cx,cy]=project(x+w/2,y+h/2,0),halo=g.createRadialGradient(0,0,.1,0,0,1);
      halo.addColorStop(0,hot?'#69200a9c':'#0d2b3799');halo.addColorStop(1,'#10323c00');
      g.save();g.translate(cx,cy);g.scale(T*(w+h)*.25,T*(w+h)*.137);
      g.fillStyle=halo;g.fillRect(-1,-1,2,2);g.restore();
      for(let i=0;i<rim.length;i++){
        const j=(i+1)%rim.length, [a,b]=[rim[i],rim[j]];
        const front=b[0]-a[0]+a[1]-b[1]<0;
        if(!front)continue;
        const face=[raised[i],raised[j],waterline[j],waterline[i]];
        diagonalPolygon(g,face,color);
        g.save();g.clip();
        const edge=face[1][0]-face[0][0], rise=face[1][1]-face[0][1];
        const start=[face[0][0]-edge*.45,face[0][1]-rise*.45],end=[face[1][0]+edge*.45,face[1][1]+rise*.45];
        const fringe=[start,end,[end[0],end[1]+T],[start[0],start[1]+T]];
        diagonalPlane(g,fringe,wall,crop,color,hot?'#4b22204d':'#132d4148');
        const water=g.createLinearGradient(0,Math.min(face[0][1],face[1][1]),0,Math.max(face[2][1],face[3][1]));
        water.addColorStop(0,'#143a4e00');water.addColorStop(.42,'#143a4e20');
        water.addColorStop(1,hot?'#8c360aaf':'#143b4ddd');
        diagonalPolygon(g,face,water);
        g.restore();
        if(support.feet){
          const waterMark=[a,b].map(([u,v])=>project(u,v,-.12));
          g.beginPath();g.moveTo(...waterMark[0]);g.lineTo(...waterMark[1]);
          g.strokeStyle='#74b6ab38';g.lineWidth=.65;g.stroke();
        }
      }
      diagonalPolygon(g,raised,color);
      g.save();g.clip();
      diagonalPlane(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>project(...p,support.top)),
        top,diagonalFloorCrop(m,top),color,hot?'#36211e38':m.r===4?'#49382c79':'#41627427');
      g.restore();
    }]);
  }

  function diagonalWallLayers(list,m,x0,y0,x1,y1) {
    const view=tallyView, focus=view.focus;
    const foregroundRuns=new Set();
    const plinth=m.r===3||m.r===8?1.5:1.25, cap=diagonalTexture(m,'wall');
    const visibleFace=(x,y,axis,height)=>{
      const pad=T*.65+3;
      return x+(axis?0:T)+pad>=0&&x-(axis?T:0)-pad<=vw&&
        y+T/2+5>=0&&y-height*TALLY_METRE-9<=vh;
    };
    const plinthAt=(x,y)=>m.diagonalPlinthRims.has(y*(m.w+1)+x)?.42:plinth;
    for(const {x,y,w,h,landmark} of m.layout.cover){
      if(x+w<x0||y+h<y0||x>x1+4||y>y1+4)continue;
      if(landmark){
        const support=m.diagonalWaterSupports.get(y*m.w+x);
        if(support)diagonalIslandLayer(list,m,x,y,w,h,support);
        continue;
      }
      const points=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([px,py])=>view.project(px,py,plinthAt(px,py)));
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
          if(!visibleFace(...p,edge,z))continue;
          const lip=diagonalFace(m,z,edge,1,geologyIndex(edge?y:x),false,diagonalRock(m.r),z,true);
          const left=p[0]-lip.x,top=p[1]-lip.y;
          const bank=m.diagonalBanks?.get(i*2+dy)?.map(point=>view.project(...point));
          list.push([ax+ay+.49,null,g=>{
            const masked=edgePlan.tops.length||bank;
            if(masked){
              g.save();
              DungeonDiagonal.clipLedge(g,view.project,edgePlan);
            }
            if(bank){
              g.beginPath();g.moveTo(...bank[0]);
              for(const point of bank.slice(1))g.lineTo(...point);
              g.closePath();g.clip();
            }
            g.drawImage(lip.canvas,left,top,lip.width,lip.height);
            if(masked)g.restore();
          }]);
          continue;
        }
        if(!next)continue;
        const ax=x+(dx>0?1:0),ay=y+(dy>0?1:0),axis=dy?0:1,normal=dx||dy;
        const stairs=m.diagonalAscent.faces.includes(i*4+side)?'portal':m.layout.stairWalls.get(i*4+side);
        const natural=diagonalRock(m.r);
        const joint=glyph==='X'?plinth:m.layout.glyphs[ny*m.w+nx]==='+'?1.24:null;
        const wallHeight=(vx,vy)=>glyph==='X'?plinthAt(vx,vy):
          joint??(natural?m.diagonalCrests[vy*(m.w+1)+vx]:m.layout.height);
        const cut=height=>stairs==='rim'?.42:stairs==='portal'?Math.max(.32,height-diagonalPortalCrown):height;
        const ridge=!joint&&!stairs?m.diagonalRidges?.get(i*4+side):null;
        const height=cut(wallHeight(ax,ay))+(ridge?.a||0),nextHeight=cut(wallHeight(ax+1-axis,ay+axis))+(ridge?.b||0);
        const [px,py]=view.project(ax,ay,stairs==='portal'?diagonalPortalCrown:0);
        if(!visibleFace(px,py,axis,Math.max(height,nextHeight)+Math.max(0,ridge?.crown||0)))continue;
        const end=axis?m.dt[i-m.w]||!m.dt[i-m.w+dx]:m.dt[i-1]||!m.dt[i-1+dy*m.w];
        const along=axis?y:x, row=axis?x:y;
        const variant=hash(axis,row,121+m.f*17)<.5?0:4;
        const drift=Math.floor(hash(row,axis,101+m.f*29)*18);
        const run=natural?m.diagonalRockRuns.get(i*4+side):null;
        const sample=natural?run?.sample??geologyIndex(along+drift):along%4+variant;
        const continues=offset=>{
          const xx=x+(1-axis)*offset,yy=y+axis*offset;
          if(xx<0||yy<0||xx>=m.w||yy>=m.h)return false;
          const cell=yy*m.w+xx,neighbor=cell+dx+dy*m.w;
          return m.dt[cell]===0&&m.layout.glyphs[cell]!=='X'&&m.dt[neighbor]&&
            m.layout.glyphs[neighbor]!=='+'&&m.layout.stairWalls.get(cell*4+side)===stairs;
        };
        const joined=!joint&&(natural||m.r===8)?Number(continues(-1))+2*Number(continues(1)):0;
        const shoulder=natural&&!joint&&!stairs?joined:0;
        const corner=(vx,vy)=>(natural||m.r===8)&&!joint&&!stairs?m.diagonalRockCorners[vy*(m.w+1)+vx]:0;
        const face=diagonalFace(m,height,axis,normal,sample,!!end,natural,nextHeight,false,shoulder,
          corner(ax,ay),corner(ax+1-axis,ay+axis),run,joined,ridge);
        const left=px-face.x,top=py-face.y,box=[left,top,left+face.width,top+face.height];
        if(box[2]<0||box[3]<0||left>vw||top>vh)continue;
        const depth=ax+ay+.5;
        // Adjacent slices can sort on either side of the actor's depth
        // while still belonging to the same foreground plane. Once a
        // slice hides the actor, apply one circle across that plane.
        const group=[axis,row,normal,stairs,run?.runId].join(':');
        const foreground=focus&&depth>focus.depth;
        if(foreground&&focus.x>=box[0]-5&&focus.x<=box[2]+5&&focus.y>box[1]-8&&focus.y<box[3]+8&&
          [[0,0],[-4,0],[4,0],[0,-7],[0,7]].some(([dx,dy])=>
            face.masks.some(mask=>tallyPointInFace(focus.x-left+dx,focus.y-top+dy,mask))))foregroundRuns.add(group);
        const nearby=focus&&focus.x+focus.r>=box[0]&&focus.x-focus.r<=box[2]&&
          focus.y+focus.r>=box[1]&&focus.y-focus.r<=box[3];
        list.push([depth,null,g=>{
          const draw=q=>{
            const smoothing=q.imageSmoothingEnabled;
            if(natural)q.imageSmoothingEnabled=true;
            q.drawImage(face.canvas,left,top,face.width,face.height);
            q.imageSmoothingEnabled=smoothing;
          };
          TallyportArchitecture.reveal(g,draw,nearby&&foregroundRuns.has(group)?focus:null,box);
        }]);
      }
    }
    for(const e of m.ents){
      if((e.kind!=='dgate'&&e.kind!=='dsecret')||!e.cells?.length||
        e.x<x0-3||e.y<y0-3||e.x>x1+3||e.y>y1+3)continue;
      diagonalGateFrame(list,m,e);
    }
    diagonalSilhouetteLayers(list,m,x0,y0,x1,y1);
  }

  function diagonalDetailSites(m) {
    const wet=m.r===4;
    const landmarks=m.layout.detailSites??diagonalSilhouetteSites[m.r]?.[m.f]??[];
    return landmarks.flatMap(([x,y,column,height])=>{
      const quadrants=rockQuadrants.map(([u,v])=>m.dt[(y+Math.min(v,0))*m.w+x+Math.min(u,0)]);
      const bed=wet?2:0, open=wet?tile=>tile===1||tile===4:tile=>tile===1;
      const facing=quadrants.findIndex(open);
      const opposite=(facing+2)%4;
      const side=quadrants[opposite]===bed?opposite:quadrants.indexOf(bed);
      if(facing<0||side<0||m.layout.flights.some(flight=>Math.hypot(flight.center[0]-x,flight.center[1]-y)<2.65))return [];
      const [dx,dy]=rockQuadrants[side];
      return [{x,y,dx,dy,column,height}];
    });
  }

  function diagonalSilhouetteLayers(list,m,x0,y0,x1,y1) {
    if(!m.diagonalDetails.length)return;
    const art=diagonalImage(m,'silhouette');
    if(!art)return;
    const bank=m.r===4, width=m.w+1, cell=art.width/3;
    for(const {x,y,dx,dy,column,height,crest} of m.diagonalDetails){
      if(x<x0-3||x>x1+3||y<y0-3||y>y1+8)continue;
      const setback=bank?.14:.07,fx=x+dx*setback,fy=y+dy*setback;
      const z=bank?-m.layout.ledgeDepth*.19:m.diagonalCrests[y*width+x]+crest-.26;
      const [sx,sy]=tallyView.project(fx,fy,z);
      const h=T*height*(bank?1.65:1.58),w=h*cell/art.height,left=sx-w/2,top=sy-h;
      // A bank detail is floor dressing. Crest growth follows its solid
      // wall in depth, clear of the surveyed stair approaches.
      list.push([bank?fx+fy:x+y+.6,null,g=>{
        const smoothing=g.imageSmoothingEnabled;
        g.imageSmoothingEnabled=true;
        g.drawImage(art,column*cell,0,cell,art.height,left,top,w,h);
        g.imageSmoothingEnabled=smoothing;
      }]);
    }
  }

  function diagonalStairLayer(list,m,e,ox,oy) {
    const flight=e.flight, [sx,sy]=flight.side,[dx,dy]=flight.inward;
    const [x,y]=flight.center,up=e.to<m.f;
    const pr=tallyView.project, plane=(l,d,z)=>pr(x+.5+l*sx+d*dx,y+.5+l*sy+d*dy,z);
    const polys=[],poly=(points,color)=>polys.push([points,color]);
    const floor=diagonalTexture(m,'floor'), wall=diagonalTexture(m,'wall');
    const slate=m.r===6;
    const crop=diagonalFloorCrop(m,floor);
    const tread=(points,i)=>polys.push([points,m.layout.theme.floor,floor,
      [0,crop[1]+crop[3]*(.12+(i%5)*.123),crop[2],crop[3]*.115],
      slate?(i>4?'#9da8b830':'#a7aeb63c'):
        i>4?(up?'#e0b6811b':'#c5b39720'):(up?'#ead1ad20':'#d5bc992a')]);
    const course=(points,i,shade,clip)=>polys.push([points,m.layout.theme.wall,wall,
      [0,(wall?.height||1)*(.10+(i%6)*.123),wall?.width||1,(wall?.height||1)*.125],shade,clip]);
    const a=flight.span/2, far=flight.openingFar, near=flight.openingNear, steps=7;
    if(up){
      const door=m.diagonalAscent.wall,recess=door-.69,sill=diagonalUpperLanding,crown=diagonalPortalCrown;
      const half=1, jamb=.10;
      const across=(l,r,d,base,top)=>[plane(l,d,top),plane(r,d,top),plane(r,d,base),plane(l,d,base)];
      const opening=across(-half,half,door,0,crown);
      const roof=[plane(-half,door,crown),plane(half,door,crown),plane(half,recess,crown),plane(-half,recess,crown)];
      const landing=[plane(-a,far+.025,sill),plane(a,far+.025,sill),plane(a,recess,sill),plane(-a,recess,sill)];
      const sample=[0,0,wall?.width||1,(wall?.height||1)*.55],color=m.layout.theme.wall;
      list.push([x+y+.18,null,g=>{
        if(m.layout.height<crown+.43){
          // A low burial corridor needs a full stone hood around its upper
          // passage. Show the deep jambs, the header bed and the outer cap.
          const outer=1.24,header=crown+.49;
          for(const [l,r] of [[-outer,-half+jamb],[half-jamb,outer]]){
            diagonalPlane(g,across(l,r,door,0,crown),wall,sample,color,'#29251f42');
          }
          for(const l of [-outer,outer]){
            diagonalPlane(g,[plane(l,door,header),plane(l,recess,header),plane(l,recess,0),plane(l,door,0)],
              wall,sample,color,l<0?'#2828244b':'#29231f30');
          }
          diagonalPlane(g,across(-outer,outer,door,crown,header),wall,sample,color,'#44332823');
          diagonalPlane(g,[plane(-outer,door,header),plane(outer,door,header),
            plane(outer,recess,header),plane(-outer,recess,header)],floor,
            crop,color,'#261d242f');
        }
        g.save();diagonalPolygon(g,opening,'#090c11');g.clip();
        diagonalPlane(g,roof,wall,sample,color,'#060911bf');
        for(const l of [-half+jamb,half-jamb]){
          diagonalPlane(g,[plane(l,door,crown),plane(l,recess,crown),plane(l,recess,0),plane(l,door,0)],
            wall,sample,color,l<0?'#10151b99':'#141824c0');
        }
        g.restore();
        for(const l of [-half,half-jamb]){
          diagonalPlane(g,across(l,l+jamb,door,0,crown),wall,sample,color,'#1a192333');
        }
      }]);
      for(const l of [-a,a]){
        course([plane(l,far,sill),plane(l,door,sill),plane(l,door,0),plane(l,far,0)],3,'#181c284e');
      }
      tread(landing,6);
      const threshold=[plane(-a,door+.11,sill),plane(a,door+.11,sill),plane(a,door-.06,sill),plane(-a,door-.06,sill)];
      course(threshold,2,slate?'#66789048':'#bd9b7038');
      poly([plane(-a,door-.06,sill),plane(a,door-.06,sill),plane(a,recess,sill),plane(-a,recess,sill)],'#10131bbc');
    }
    // A recessed landing has a masonry lip, an open throat and descending treads.
    const bottom=up?0:-1.44;
    const mouth=[plane(-a,near,0),plane(a,near,0),plane(a,far,0),plane(-a,far,0)];
    course(mouth,1,up?'#18212b43':'#10151d77');
    if(up){
      // Cut stone under the ascending tread line. Leave the clear upper
      // doorway beyond the flight and retain the sill contact at grade.
      for(const l of [-a,a]){
        const floorNear=plane(l,near,0),floorFar=plane(l,far,0),riseFar=plane(l,far,1.27);
        course([plane(l,near,1.27),riseFar,floorFar,floorNear],3,
          slate?'#78869b57':'#1b202a60',[floorNear,riseFar,floorFar]);
      }
    }
    if(!up){
      // The far retaining face and lower floor remain visible on descents
      // that project the flight back under the near lip.
      course([plane(-a,far,0),plane(a,far,0),plane(a,far,bottom),plane(-a,far,bottom)],3,'#14142149');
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
      const nose=t-(slate?.035:.052), base=z-.035;
      course([plane(-a,t,z),plane(a,t,z),plane(a,t,base),plane(-a,t,base)],i,slate?'#59667c61':'#32252030');
      poly([plane(-a,t,z),plane(a,t,z),plane(a,nose,z),plane(-a,nose,z)],
        slate?'#b4bfd232':i%3===0?'#ffe2b54a':'#e0ceb136');
      const low=Math.min(z,nz),high=Math.max(z,nz);
      course([plane(-a,next,high),plane(a,next,high),plane(a,next,low),plane(-a,next,low)],i,
        slate?'#8290a456':'#14152068');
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
      for(const [points,color,art,crop,shade,clip] of polys){
        if(clip){
          g.save();diagonalPolygon(g,clip,color);g.clip();
        }
        diagonalPlane(g,points,art,crop,color,shade);
        if(clip)g.restore();
      }
      g.restore();
      const sill=[plane(-a,near,0),plane(a,near,0),plane(a,near+.13,0),plane(-a,near+.13,0)];
      diagonalPlane(g,sill,wall,[0,0,wall?.width||1,(wall?.height||1)*.11],
        m.layout.theme.bridge,e.to<0?'#f3dfbc61':'#ded0af36');
      if(!up){
        g.beginPath();g.moveTo(...mouth[1]);g.lineTo(...mouth[0]);g.lineTo(...mouth[3]);
        g.strokeStyle='#544c4540';g.lineWidth=1;g.stroke();
      }
    }]);
    const [cx,cy]=plane(0,-.12,.16);
    e.rendered={headX:ox+cx,topY:oy+cy-15,left:ox+cx-14,right:ox+cx+14,bottom:oy+cy+11};
  }

  function diagonalGatePlane(m,e){
    const [x,y]=e.cells[0],vertical=e.gateAxis==='vertical', t=tallyView.project;
    const span=m.layout.bay,base=[x+(vertical?span/2:0),y+(vertical?0:span/2)], axis=vertical?[0,1]:[1,0];
    const point=(along,z,thickness=0)=>t(base[0]+axis[0]*along*span/2+axis[1]*thickness,
      base[1]+axis[1]*along*span/2+axis[0]*thickness,z);
    return {point,depth:base[0]+base[1]};
  }

  function diagonalGateFrame(list,m,e){
    const {point,depth}=diagonalGatePlane(m,e), material=diagonalTexture(m,'wall');
    const color=m.layout.theme.bridge, w=material?.width||1,h=material?.height||1;
    list.push([depth-.02,null,g=>{
      diagonalPlane(g,[point(0,0,-.12),point(2,0,-.12),point(2,0,.12),point(0,0,.12)],
        material,[0,0,w,h*.08],color,'#dcc49c45');
    }]);
    for(const u of [0,1.88]){
      const top=1.96, v=u+.12, thickness=.12;
      const points=[point(u,top),point(v,top),point(v,0),point(u,0)];
      const side=[point(v,top),point(v,top,thickness),point(v,0,thickness),point(v,0)];
      const xs=[...points,...side].map(p=>p[0]),ys=[...points,...side].map(p=>p[1]);
      const box=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      const order=depth+u*m.layout.bay/2+.14;
      list.push([order,null,g=>{
        const paint=q=>{
          diagonalPlane(q,points,material,[0,0,w*.12,h],color,'#d8ba9341');
          diagonalPlane(q,side,material,[w*.12,0,w*.12,h],color,'#18202a59');
        };
        const focus=tallyView.focus;
        const hit=focus&&order>focus.depth&&[0,-6,6].some(y=>
          tallyPointInFace(focus.x,focus.y+y,points)||tallyPointInFace(focus.x,focus.y+y,side));
        TallyportArchitecture.reveal(g,paint,hit?focus:null,box);
      }]);
    }
  }

  function diagonalGateLayer(list,m,e,ox,oy) {
    if(e.hidden||!e.cells.length)return;
    const {point,depth}=diagonalGatePlane(m,e);
    const top=point(1,1.93),foot=point(1,0);
    e.rendered={headX:ox+top[0],topY:oy+top[1],left:ox+top[0]-T,right:ox+top[0]+T,bottom:oy+foot[1]+T/2};
    const solid=e.kind==='dsecret'||[3,4,6,7].includes(m.r);
    list.push([depth+1,null,g=>{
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
    }]);
  }

  function dressDiagonalLandforms(m) {
    m.diagonalAscent=diagonalAscent(m,m.layout.up);
    m.diagonalCrests=diagonalCrests(m);
    m.diagonalDetails=diagonalDetailSites(m);
    if(m.r===4){
      m.diagonalShoals=new Map(m.diagonalDetails.map(({x,y,dx,dy,height})=>
        [y*(m.w+1)+x,[dx*.14,dy*.14,Math.min(1.22,.90+height*.51)]]));
      m.diagonalBanks=new Map();
      for(const [id,{face}] of m.layout.ledges){
        const wet=(id>>1)+(id%2?m.w:1);
        if(m.dt[wet]===2)m.diagonalBanks.set(id,diagonalBankFace(m,face));
      }
    }
    if(m.diagonalCrests)m.diagonalRockRuns=diagonalRockRuns(m);
    if(m.r===6||m.r===7){
      m.diagonalRidges=new Map();
      for(const id of m.diagonalRockRuns.keys()){
        const cell=id>>2,[dx,dy]=dungeonEdges[id%4];
        const x=cell%m.w+Math.max(dx,0),y=Math.floor(cell/m.w)+Math.max(dy,0);
        const ridge=diagonalRidge(m,x,y,dy?0:1);
        if(ridge)m.diagonalRidges.set(id,ridge);
      }
      for(const detail of m.diagonalDetails)detail.crest=diagonalRidge(m,detail.x,detail.y,0)?.a||0;
    }
    if(m.diagonalCrests||m.r===8){
      const width=m.w+1;
      m.diagonalRockCorners=Uint8Array.from({length:width*(m.h+1)},(_,i)=>{
        const x=i%width,y=Math.floor(i/width),corners=[];
        for(const [index,[dx,dy]] of rockQuadrants.entries()){
          const cx=x+Math.min(dx,0),cy=y+Math.min(dy,0),at=cy*m.w+cx;
          if(cx>=0&&cy>=0&&cx<m.w&&cy<m.h&&!m.dt[at]&&m.layout.glyphs[at]!=='K')corners.push(index);
        }
        if(corners.length===1)return corners[0]+1;
        if(corners.length===3){
          const gap=[0,1,2,3].find(index=>!corners.includes(index));
          return (gap+2)%4+1;
        }
        return 0;
      });
    }
    m.diagonalPlinthRims=new Set();
    m.diagonalIslands=new Map();
    m.diagonalWaterSupports=new Map();
    for(const {x,y,w,h,landmark} of m.layout.cover){
      if(landmark){
        const perimeter=dungeonEdges.map(([dx,dy])=>
          Array.from({length:dx?h:w},(_,i)=>{
            const tx=x+(dx<0?-1:dx>0?w:i),ty=y+(dy<0?-1:dy>0?h:i);
            return m.dt[ty*m.w+tx];
          }));
        const support=waterLandmark[m.r],liquid=m.r===5?3:2;
        const isolated=perimeter.filter(edge=>edge.every(tile=>tile===liquid)).length;
        if(support&&isolated>=3){
          m.diagonalWaterSupports.set(y*m.w+x,support);
          for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)m.diagonalIslands.set(j*m.w+i,liquid);
        }
        continue;
      }
      const width=m.w+1;
      for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)for(const [side,[dx,dy]] of dungeonEdges.entries()){
        if(m.layout.stairWalls.get((j*m.w+i)*4+side)!=='rim')continue;
        const ax=i+(dx>0?1:0),ay=j+(dy>0?1:0);
        m.diagonalPlinthRims.add(ay*width+ax);
        m.diagonalPlinthRims.add((ay+Math.abs(dx))*width+ax+Math.abs(dy));
      }
    }
  }

  function dressDiagonalDungeon(m) {
    dressDiagonalLandforms(m);
    const {marks,bay}=m.layout,center=(bay-1)/2;
    const color=m.r===6||m.r===7?3:2;
    for(const [x,y] of marks.K||[]){
      m.props.push({x:x+center,y:y+center,kind:'diagonal_landmark',r:m.r,fade:true,
        support:m.diagonalWaterSupports.get(y*m.w+x)});
      m.lights.push({x:x+bay/2,y:y+bay/2,r:108,c:color});
    }
    for(const {x,y} of m.layout.fixtures){
      m.props.push({x,y,kind:'diagonal_fixture',r:m.r});
      m.lights.push({x:x+.5,y:y+.5,r:47,c:color});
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
    for(const part of diagonalFurnishings(m))img(diagonalFile(m.r,part));
    const repaint=()=>{for(const c of m.chunks.values()){c.width=0;c.height=0;}m.chunks.clear();};
    const material=['floor','wall',...(m.r===6?['cliff']:[]),...(m.r===4?['geology-floor']:[]),
      ...(diagonalRock(m.r)?[geologyPart(m)]:[]),...(m.diagonalDetails.length?['silhouette']:[])];
    Promise.all([img(DungeonArt.image).p,...material.map(part=>img(diagonalFile(m.r,part)).p)]).then(repaint);
  }

  function diagonalFurnishingPart(m,e) {
    if(e.kind==='chest'&&!e.tutorial)return 'vault';
    if(e.kind==='dlever'&&m.r===7)return 'bolt';
    return null;
  }

  function diagonalFurnishings(m) {
    return [...new Set(m.ents.map(e=>diagonalFurnishingPart(m,e)).filter(Boolean))];
  }

  function diagonalFurnishingLayer(list,m,e,ox,oy) {
    const part=diagonalFurnishingPart(m,e);
    if(!part)return false;
    const art=diagonalImage(m,part);
    if(!art)return false;
    const frame=part==='vault'?art.width/2:art.width;
    const offset=part==='vault'&&e.ok==='chestopen'?frame:0;
    const width=T*(part==='vault'?1.28:1.11),height=width*art.height/frame;
    const [px,py]=tallyView.project(e.fx+.5,e.fy+.5),left=px-width/2,top=py-height+.5;
    list.push([e.fx+e.fy+1,null,g=>{
      g.save();g.imageSmoothingEnabled=true;
      g.beginPath();g.ellipse(px,py-1,width*.44,2.2,-.12,0,Math.PI*2);
      g.fillStyle='#12161a56';g.fill();
      g.drawImage(art,offset,0,frame,art.height,left,top,width,height);
      g.restore();
    }]);
    e.rendered={headX:ox+px,topY:oy+top+2,left:ox+left,right:ox+left+width,bottom:oy+py};
    return true;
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
    const support=o.support;
    const offset=support?.offset||0;
    const [px,py]=tallyView.project(o.x+.5+offset,o.y+.5+offset,support?.top||0);
    const {image,w,h}=item,left=px-w/2,top=py-h*(support?.anchor||1);
    const focus=tallyView.focus,depth=o.x+o.y+1,bottom=top+h*(support?.cut?Math.max(...support.cut.map(p=>p[1])):1);
    list.push([depth,null,g=>{
      const draw=q=>{
        q.save();q.imageSmoothingEnabled=true;
        if(support?.cut){
          q.beginPath();q.moveTo(left,top);
          for(const [u,v] of support.cut)q.lineTo(left+u*w,top+v*h);
          q.closePath();q.clip();
        }
        for(const [u,v] of support?.feet||[]){
          q.beginPath();q.ellipse(left+u*w,top+v*h,w*.092,2.25,-.12,0,Math.PI*2);
          q.fillStyle='#121b18a1';q.fill();
        }
        q.drawImage(image,left,top,w,h);q.restore();
      };
      const obscures=o.fade&&focus&&depth>focus.depth&&focus.x>=left&&focus.x<=left+w&&focus.y>=top&&focus.y<=bottom;
      TallyportArchitecture.reveal(g,draw,obscures?focus:null,[left,top,left+w,bottom]);
    }]);
  }

  function diagonalCacheStats(m) {
    const chunks=m?.layout?.diagonal?[...m.chunks.values()].reduce((sum,c)=>sum+c.width*c.height*4,0):0;
    const art=m?.layout?.diagonal?['floor','wall','landmark','fixture',...(m.r===6?['cliff']:[]),
      ...(m.r===4?['geology-floor']:[]),...(diagonalRock(m.r)?[geologyPart(m)]:[]),
      ...(m.diagonalDetails.length?['silhouette']:[]),...diagonalFurnishings(m)]
      .map(part=>diagonalImage(m,part)).filter(Boolean):[];
    return {faceBytes:diagonalFaceBytes,faceLimit:DIAGONAL_FACE_LIMIT,chunks,
      faceCount:diagonalFaces.size,faceEvictions:diagonalFaceEvictions,faceHits:diagonalFaceHits,
      regionalArtBytes:art.reduce((bytes,image)=>bytes+image.width*image.height*4,0),
      budgetBytes:DIAGONAL_FACE_LIMIT+DIAGONAL_GROUND_CHUNKS*(CS*TS)**2*4};
  }
