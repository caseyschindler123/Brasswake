/* Terrain edging is decoration; collision and surface ownership stay unchanged. */
const TerrainEdges=(()=>{
  const natural=new Set([0,1,5]);
  const directions=[[0,-1],[1,0],[0,1],[-1,0]];
  // Nested coverage bands blend the real material textures with source-over
  // drawing. No filters or temporary composite canvases are needed on WebKit.
  const feather=[[-.32,.08],[-.16,.2173913043],[0,.375],[.16,.6],[.32,1]];
  function blend(g,trace,fill,continuous){
    if(continuous){
      continuous();
      // Keep opaque interiors in the same direct texture pass as a chunk's base.
      const solid=trace(.5);
      if(solid){
        g.save();g.clip(solid);fill();g.restore();
      }
      return;
    }
    for(const [threshold,alpha]of feather){
      const path=trace(threshold);if(!path)continue;
      g.save();g.globalAlpha*=alpha;g.clip(path);fill();g.restore();
    }
  }
  function kind(tile,neighbor){
    if(tile===6&&neighbor>=0&&neighbor!==6)return 'timber';
    if(tile===3&&neighbor===4)return 'quay';
    return tile===3&&natural.has(neighbor)?'stone':null;
  }
  function noise(x,y,n){
    return ((Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(n,83492791))>>>0)%997/997;
  }
  function frame(x,y,size,side){
    const [dx,dy]=directions[side];
    // Along-edge coordinates run east on horizontal sides and south on vertical sides.
    const originX=(x+(dx>0?1:0))*size,originY=(y+(dy>0?1:0))*size;
    return (along,inset)=>[originX+(dx?-dx*inset:along),originY+(dy?-dy*inset:along)];
  }
  function polygon(g,points,fill){
    g.fillStyle=fill;g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.closePath();g.fill();
  }
  function strip(g,point,from,to,outside,inside,fill){
    polygon(g,[point(from,outside),point(to,outside),point(to,inside),point(from,inside)],fill);
  }
  const corners=[
    {offset:[0,0],sides:[0,3],diagonal:[-1,-1]},
    {offset:[1,0],sides:[0,1],diagonal:[1,-1]},
    {offset:[1,1],sides:[2,1],diagonal:[1,1]},
    {offset:[0,1],sides:[2,3],diagonal:[-1,1]},
  ];
  const ends=[[3,1],[0,2],[3,1],[0,2]];
  function timber(g,x,y,size,neighbors){
    const edge=neighbors.map(tile=>kind(6,tile)==='timber');
    const width=size*.13;
    for(let side=0;side<4;side++){
      if(!edge[side])continue;
      const [first,last]=ends[side],point=frame(x,y,size,side);
      const lo=edge[first]?width:0,hi=edge[last]?size-width:size;
      const water=neighbors[side]===4;
      strip(g,point,lo,hi,water?-.04*size:0,width+size*.023,'rgba(40,27,18,.55)');
      strip(g,point,lo,hi,0,width,water?'rgba(137,96,56,.70)':'rgba(157,112,65,.65)');
      strip(g,point,lo,hi,width*.70,width*.91,'rgba(230,185,119,.35)');
      for(const along of [lo+size*.095,hi-size*.095])
        strip(g,point,along,along+size*.029,width*.30,width*.55,'rgba(44,31,21,.55)');
    }
    for(const {offset:[ox,oy],sides:[a,b],diagonal:[dx,dy]} of corners){
      if(!edge[a]||!edge[b])continue;
      const point=(u,v)=>[(x+ox)*size-dx*u,(y+oy)*size-dy*v];
      polygon(g,[[0,0],[width,0],[width,width],[0,width]].map(([u,v])=>point(u,v)),'rgba(106,70,41,.83)');
      polygon(g,[[0,0],[width,width],[width,width*.82]].map(([u,v])=>point(u,v)),'rgba(224,169,110,.38)');
    }
  }
  function quayFace(g,x,y,size,side,point,art){
    const drop=size*[.055,.16,.36,.16][side];
    strip(g,point,0,size,-drop-size*.045,0,'rgba(16,35,38,.30)');
    if(art){
      const [dx,dy]=directions[side], along=dx?y:x;
      const corner=point(0,0);
      g.save();
      // The surface cap stays in plan view. Show only the foreshortened
      // masonry on the sides and the full retaining face toward the viewer.
      g.transform(dx?0:1,dx?1:0,-dx,-dy,...corner);
      for(let run=0;run<size;){
        const sourceX=(along*size+run)%art.width, span=Math.min(size-run,art.width-sourceX);
        g.drawImage(art,sourceX,0,span,art.height,run,-drop,span,drop);
        run+=span;
      }
      g.restore();
    }else strip(g,point,0,size,-drop,0,'rgba(91,84,69,.92)');
    strip(g,point,0,size,-drop,-drop*.60,'rgba(28,47,43,.28)');
  }
  function paving(g,x,y,size,neighbors,at,r,wall,projected){
    const edge=neighbors.map(tile=>kind(3,tile)), depth=size*.148;
    const mortar='rgba(57,48,39,.67)', lip=r===8?'#ddd0b4a6':r===5?'#b88d72a6':'#c5b291a6';
    const stone=r===8?'#b1a488d9':r===5?'#7c6256df':r===7?'#969a96db':'#a08f73db';
    for (let side=0;side<4;side++) {
      if(!edge[side])continue;
      const [first,last]=ends[side],point=frame(x,y,size,side);
      const lo=edge[first]?depth:0,hi=edge[last]?size-depth:size;
      if(edge[side]==='quay'&&!projected)quayFace(g,x,y,size,side,point,wall);
      strip(g,point,lo,hi,-size*.017,depth+size*.025,mortar);
      strip(g,point,lo,hi,0,depth,stone);
      strip(g,point,lo,hi,(side===0||side===3)?0:depth*.79,(side===0||side===3)?depth*.21:depth,lip);
      for(const along of [size*.29+size*.08*noise(x,y,side+12),size*.64+size*.08*noise(x,y,side+21)])
        strip(g,point,along,along+size*.018,0,depth,mortar);
    }
    for (const {offset:[ox,oy],sides:[a,b],diagonal:[dx,dy]} of corners) {
      const convex=edge[a]&&edge[b], recess=neighbors[a]===3&&neighbors[b]===3&&kind(3,at(x+dx,y+dy));
      if(!convex&&!recess)continue;
      const point=(u,v)=>[(x+ox)*size-dx*u,(y+oy)*size-dy*v];
      if(convex){
        polygon(g,[[0,0],[depth,0],[depth,depth],[0,depth]].map(([u,v])=>point(u,v)),stone);
        polygon(g,[[0,0],[depth,0],[depth,depth*.17],[depth*.2,depth*.17],[depth*.2,depth],[0,depth]].map(([u,v])=>point(u,v)),lip);
        polygon(g,[[depth*.76,depth*.76],[depth,depth*.76],[depth,depth],[depth*.76,depth]].map(([u,v])=>point(u,v)),mortar);
      }else{
        polygon(g,[[0,0],[depth,0],[depth,depth*.45],[depth*.45,depth],[0,depth]].map(([u,v])=>point(u,v)),mortar);
        polygon(g,[[0,0],[depth*.91,0],[depth*.28,depth*.88],[0,depth*.91]].map(([u,v])=>point(u,v)),stone);
      }
    }
  }
  function paint(m,g,x0,y0,count,size,wall,projected=false){
    if(m.dungeon||m.hall||m.venue||m.ship)return;
    const leaves=m.marketDrawbridge?.cells;
    const at=(x,y)=>{
      if(x<0||x>=m.w||y<0||y>=m.h)return -1;
      const i=y*m.w+x;
      return leaves?.has(i)||m.steppedBridgeWater?.has(i)||m.trestles?.has(i)||m.trestleEnds?.has(i)?4:m.t[i];
    };
    for(let y=Math.max(0,y0-1);y<Math.min(m.h,y0+count+1);y++)for(let x=Math.max(0,x0-1);x<Math.min(m.w,x0+count+1);x++){
      const i=y*m.w+x,tile=at(x,y);if(tile!==3&&tile!==6)continue;
      if(m.venueRoofs?.has(i)||m.campHull?.has(i))continue;
      const neighbors=directions.map(([dx,dy])=>at(x+dx,y+dy));
      if(tile===3)paving(g,x,y,size,neighbors,at,m.reg[i],wall,projected);
      else timber(g,x,y,size,neighbors);
    }
  }

  let maskCache;
  function paintMask(g,x0,y0,count,size,scale,opacity,fill){
    const side=(count+2)*scale, pixels=count*size;
    if(!maskCache||maskCache.side!==side||maskCache.pixels!==pixels||maskCache.size!==size||maskCache.scale!==scale){
      const canvas=Object.assign(document.createElement('canvas'),{width:pixels,height:pixels});
      const layer=canvas.getContext('2d',{willReadFrequently:true});
      const indices=new Uint16Array(pixels),weights=new Float64Array(pixels);
      const denominator=2*size;
      // Sample between stencil cell centres. Integer offsets give neighboring
      // chunks the same weight at the same world pixel on every browser.
      for(let i=0;i<pixels;i++){
        const offset=(2*i+1)*scale+(2*scale-1)*size;
        indices[i]=Math.floor(offset/denominator);
        weights[i]=(offset%denominator)/denominator;
      }
      maskCache={side,pixels,size,scale,layer,
        samples:new Uint8ClampedArray(side),rows:new Float64Array(side*pixels),indices,weights};
    }
    const {layer,samples,rows,indices,weights}=maskCache;
    if(!layer || layer.isContextLost?.() || g.isContextLost?.()){
      maskCache=null;
      throw Error('Terrain canvas is unavailable');
    }
    let low=255,high=0,left=side,top=side,right=-1,bottom=-1;
    for(let y=0;y<side;y++){
      for(let x=0;x<side;x++){
        const alpha=samples[x]=opacity(x,y);
        low=Math.min(low,alpha);
        high=Math.max(high,alpha);
        if(alpha){
          left=Math.min(left,x);right=Math.max(right,x);
          top=Math.min(top,y);bottom=y;
        }
      }
      const row=y*pixels;
      for(let x=0;x<pixels;x++){
        const i=indices[x];
        rows[row+x]=samples[i]+(samples[i+1]-samples[i])*weights[x];
      }
    }
    if(!high)return;
    if(low===255){fill(g);return;}
    // Include both stencil samples involved in interpolation at each edge.
    // There is no texture or alpha change outside this rectangle.
    const begin = min => indices.findIndex(i=>i+1>=min);
    const end = max => {
      const firstOutside = indices.findIndex(i=>i>max);
      return firstOutside<0?pixels:firstOutside;
    };
    const x0px=begin(left),x1px=end(right),y0px=begin(top),y1px=end(bottom);
    const w=x1px-x0px,h=y1px-y0px;
    if(x0px<0||y0px<0||w<=0||h<=0)return;
    // Ground textures and the chunk base are opaque. Blend their pixels in
    // the chunk itself so a dropped intermediate canvas draw cannot leave
    // only the polygonal interiors in a chunk marked ready.
    layer.save();
    layer.translate(-x0*size,-y0*size);
    fill(layer);
    layer.restore();
    const src=layer.getImageData(x0px,y0px,w,h).data;
    const chunk=g.getImageData(x0px,y0px,w,h),dst=chunk.data;
    for(let y=y0px,i=0;y<y1px;y++){
      const row=indices[y]*pixels;
      for(let x=x0px;x<x1px;x++,i+=4){
        const top=rows[row+x];
        const alpha=(top+(rows[row+pixels+x]-top)*weights[y])/255;
        if(!alpha)continue;
        for(let c=i;c<i+3;c++)dst[c]+=(src[c]-dst[c])*alpha;
      }
    }
    g.putImageData(chunk,x0px,y0px);
  }

  function shoreIntersects(m,x0,y0,count){
    if(!m.shoreField)return false;
    const left=Math.max(0,x0-2),right=Math.min(m.w,x0+count+2);
    for(let y=Math.max(0,y0-2);y<Math.min(m.h,y0+count+2);y++)
      if(m.shoreField.subarray(y*m.w+left,y*m.w+right).some(Boolean))return true;
    return false;
  }


  function paintShore(m,g,x0,y0,count,size,pattern,weight=null){
    const scale=4, pixels=count*size;
    paintMask(g,x0,y0,count,size,scale,
      (x,y)=>{
        const sx=x0-1+(x+.5)/scale, sy=y0-1+(y+.5)/scale;
        return WaterDepth.sample(m.shoreField,m.w,m.h,sx,sy)*(weight?weight(sx,sy):1);
      },
      layer=>{
        layer.fillStyle=pattern;
        layer.fillRect(x0*size,y0*size,pixels,pixels);
      });
  }

  function inlandBankIntersects(m,x0,y0,count){
    const banks=m.inlandBanks;
    if(!banks?.size)return false;
    for(let y=Math.max(0,y0-1);y<Math.min(m.h,y0+count+1);y++)
      for(let x=Math.max(0,x0-1);x<Math.min(m.w,x0+count+1);x++)
        if(banks.has(y*m.w+x))return true;
    return false;
  }

  function paintInlandBanks(m,g,x0,y0,count,size,scale,contour){
    const banks=m.inlandBanks,pixels=count*size;
    paintMask(g,x0,y0,count,size,scale,(x,y)=>{
      const level=contour(x,y);
      if(level<=-.06||level>=.38)return 0;
      const wx=x0-1+(x+.5)/scale,wy=y0-1+(y+.5)/scale;
      const u=Math.floor(wx),v=Math.floor(wy),at=v*m.w+u;
      if(v<1||v>=m.h-1||u<1||u>=m.w-1)return 0;
      if(!banks.has(at)&&!(m.t[at]===4&&
        (banks.has(at-1)||banks.has(at+1)||banks.has(at-m.w)||banks.has(at+m.w))))return 0;
      const variance=(Math.sin(wx*2.7+wy*1.9)+Math.sin(wx*6.1-wy*4.3))*.035;
      const outer=Math.max(0,Math.min(1,(.27+variance-level)/.24));
      const waterEdge=Math.min(1,(level+.06)/.08);
      return Math.round(170*waterEdge*outer);
    },layer=>{
      layer.fillStyle='#625440';
      layer.fillRect(x0*size,y0*size,pixels,pixels);
    });
  }

  function paintDeckWater(m,g,x0,y0,count,size){
    const cells=m.regionalWaterUnder;
    if(!cells?.size)return;
    let nearby=false;
    for(const i of cells){
      const x=i%m.w,y=Math.floor(i/m.w);
      if(x>=x0-1&&x<=x0+count&&y>=y0-1&&y<=y0+count){nearby=true;break;}
    }
    if(!nearby)return;
    const scale=4,pixels=count*size;
    paintMask(g,x0,y0,count,size,scale,
      (x,y)=>WaterDepth.deckShadow(m,x0-1+(x+.5)/scale,y0-1+(y+.5)/scale),
      layer=>{
        layer.fillStyle='#193b3c';
        layer.fillRect(x0*size,y0*size,pixels,pixels);
      });
  }
  // Unproject the full vertical face onto grade. Its footprint can reach dry
  // land past the first water cell at an inside corner.
  function dryOverlaps(m,...corners){
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]),dry=[];
    const bound=(n,delta)=>Math.abs(n-Math.round(n))<1e-7?Math.round(n):delta(n);
    for(let y=Math.max(0,bound(Math.min(...ys),Math.floor));y<Math.min(m.h,bound(Math.max(...ys),Math.ceil));y++)
      for(let x=Math.max(0,bound(Math.min(...xs),Math.floor));x<Math.min(m.w,bound(Math.max(...xs),Math.ceil));x++)
        if(m.t[y*m.w+x]!==4)dry.push([x,y]);
    return dry;
  }
  // Each directed edge has water to its right. Evaluate both corners from
  // world cells (including a halo) so adjacent diamonds share the same curve.
  function corner(x,y,W,size,before,after){
    const k=y*W+x;
    let p=k,q=k,u=(x-y)*6,v=(x+y)*6,du=0,dv=0;
    for(const weight of [4,1]){
      p=before.get(p)??p;q=after.get(q)??q;
      const px=p%W,py=Math.floor(p/W),qx=q%W,qy=Math.floor(q/W);
      u+=(px-py+qx-qy)*weight;v+=(px+py+qx+qy)*weight;
      du+=(qx-qy-px+py)*weight;dv+=(qx+qy-px-py)*weight*.5;
    }
    const norm=Math.hypot(du,dv)||1;
    return [u*size/16,v*size/32,-dv/norm,du/norm];
  }
  const tufts=[[12,174],[175,293],[302,474],[480,601],[605,786],[790,912],[920,1075],[1080,1240]];
  const wrack=[[10,164],[168,370],[375,599],[602,786],[795,1005],[1010,1245]];
  const lilies=[[10,280],[290,472],[482,763],[776,933],[944,1244]];
  // Keep the physical depth byte intact. A wadeable edge can be grass,
  // gravel or mud, and the same shelf may face either side of a bend.
  function inlandStyle(site,material,wooded,stretch){
    if(!site)return material===3?'mud':material===4?'rock':'grass';
    const {kind,bend,habitat,cover,substrate}=site;
    if(kind==='stream'){
      if(!site.narrow&&bend==='outer'&&(wooded||stretch>.74))return 'roots';
      return material===2||stretch<.42?'gravel':'grass';
    }
    if(kind==='river'){
      if(bend==='inner')return 'gravel';
      if(bend==='outer'&&material!==4)return 'cut';
      if(wooded&&stretch>.85)return 'cut';
      if(material===4)return 'rock';
      if(substrate==='soft-silt')return 'mud';
      return material===2||stretch<.46?'gravel':'grass';
    }
    if(habitat==='north-lake'||habitat==='cave-pool')return stretch<.72?'rock':'gravel';
    if(kind==='lake'){
      if(wooded&&stretch>.94)return 'roots';
      if(cover==='reed')return stretch<.72?'mud':'grass';
      if(cover==='weed')return stretch>.85&&!wooded?'sand':stretch<.57?'mud':'grass';
      if(material===4)return 'rock';
      if(stretch>.64&&!wooded)return 'sand';
      if(substrate==='rock')return stretch<.38?'rock':'gravel';
      return stretch<.45?'grass':'gravel';
    }
    if(kind==='mouth'||cover==='reed')return 'mud';
    return stretch<.53?'grass':'mud';
  }

  function paintBanks(m,tile,x0,y0,count,size,scale,metre,drop,bank,coast,inland,bankSite){
    if(!tile?.projected||!m.waterBed||!bank||!coast)return;
    const bed=m.waterBed,W=m.w,edges=[],before=new Map(),after=new Map(),materialAt=new Map();
    const ox=(x0-y0)*size,oy=(x0+y0)*size*.5;
    const left=Math.max(1,x0-6),right=Math.min(W-1,x0+count+6);
    for(let y=Math.max(1,y0-6);y<Math.min(m.h-1,y0+count+6);y++){
      for(let x=left;x<right;x++){
        const i=y*W+x,code=bed[i];
        if(!code||m.t[i]!==4||m.bridgeWater?.has(i)||m.regionalWaterUnder?.has(i))continue;
        for(const [dx,dy] of directions){
          const j=i+dx+dy*W;
          if((!natural.has(m.t[j])&&m.t[j]!==9)||m.surface?.[j]&&m.surface[j]!==4&&m.surface[j]!==5)continue;
          const ax=x+(1+dx+dy)/2,ay=y+(1+dy-dx)/2;
          const bx=ax-dy,by=ay+dx,start=ay*W+ax,end=by*W+bx;
          before.set(end,start);after.set(start,end);materialAt.set(start,code>>3);
          const u=(ax-ay+bx-by)*size*.5,v=(ax+ay+bx+by)*size*.25;
          if(Math.abs(u-ox)+Math.abs(2*(v-oy)-size*count)>size*count+80)continue;
          const sea=m.b[i]===0;
          let style=null,narrow=false;
          if(!sea){
            const site=bankSite?.(m,x,y,dx,dy);
            const stretch=.5+.28*Math.sin(x*.15+y*.07)+.22*Math.sin(y*.21-x*.11);
            style=inlandStyle(site,code>>3,!!m.fo?.[j],stretch);
            narrow=!!site?.narrow;
          }
          edges.push({ax,ay,bx,by,v,code,sea,style,narrow,seed:Math.imul(i,2654435761)>>>0});
        }
      }
    }
    if(!edges.length)return;
    const pen=tile.getContext('2d');
    if(!pen||pen.isContextLost?.())return;
    const half=tile.width/2;
    pen.save();
    try{
      pen.setTransform(1,0,0,1,0,0);
      pen.beginPath();pen.moveTo(half,0);pen.lineTo(tile.width,tile.height/2);
      pen.lineTo(half,tile.height);pen.lineTo(0,tile.height/2);pen.closePath();pen.clip();
      pen.imageSmoothingEnabled=true;
      // Distant faces first. Accents are placed upright after the ribbons.
      edges.sort((a,b)=>a.v-b.v);
      const stamps=[],accented=new Set();
      for(const {ax,ay,bx,by,code,sea,style,narrow,seed} of edges){
        const a=corner(ax,ay,W,size,before,after),b=corner(bx,by,W,size,before,after);
        const u=(a[0]+b[0])*.5,v=(a[1]+b[1])*.5;
        const material=code>>3,shallow=(code&7)<=3;
        const sand=material===1,mud=sea?material===3:style==='mud',cliff=material===4,ash=material===6;
        const dx=b[0]-a[0],dy=b[1]-a[1],width=Math.hypot(dx,dy);
        if(width<.001)continue;
        const nx=(a[2]+b[2])*.5,ny=(a[3]+b[3])*.5;
        const front=Math.max(0,ny),lift=metre*drop(code);
        const face=front*front,shore=1-Math.abs(ny)*.37;
        const roll=.5+.5*Math.sin(u*.052+v*.039);
        const span=6+front*(lift+2+roll*3);
        // Use the projected horizontal axis for far faces. On side banks
        // the rock and gravel follow the edge, never the screen baseline.
        const ux=dx/width,uy=dy/width;
        // Blend a few wide crops of the painted sheet. Keep each crop on the
        // same tangent. Narrow independently rotated slices make a picket
        // pattern when the bank curves away from the camera.
        const adjacent=materialAt.get(before.get(ay*W+ax))===material&&materialAt.get(by*W+bx)===material;
        function strip(sheet,y,h,top,bottom,speed,phase,alpha){
          if(alpha<.03)return;
          const extent=Math.min(54,width*(adjacent?1.71:1.46)+3);
          const mid=66+((seed>>>6)+phase+137*(ax-bx+1))%496;
          pen.setTransform(scale*ux,scale*uy,-scale*uy,scale*ux,half+(u-ox)*scale,(v-oy)*scale);
          const opacity=1-Math.pow(1-Math.min(.98,alpha),.3);
          for(const f of [1,.87,.72,.56,.39]){
            const sw=Math.min(122,extent*speed*.5)*f;
            pen.globalAlpha=opacity;
            pen.drawImage(sheet,mid-sw*.5,y/2,sw,h/2,-extent*f*.5,top,extent*f,bottom-top);
          }
        }
        // Let the water tint show through the toe. Project high faces only
        // toward the viewer. On side and near banks show the sloping apron.
        const toe=shallow?6+roll*3:3;
        if(!sea&&style!=='cut'){
          const lip=narrow?1.2+front+roll:2.6+front*3+roll*2;
          const apron=narrow?.85+.7*roll:shallow?2+3*roll:2;
          if(style==='rock'){
            strip(bank,856,202,-span-2,2,5,235,.42+.49*face);
            strip(bank,521,102,-5,3,6,112,.41*shore);
          }else if(inland){
            const row=style==='sand'?3:mud?2:style==='gravel'?1:0;
            const wet=style==='sand'?3+4*roll:apron;
            const dry=style==='sand'?-6-roll*8:-lip;
            const opacity=(mud||style==='grass'?.18+.24*roll:.45)+.27*front;
            strip(inland,120*row,120,dry,wet,narrow?4:3,80,opacity);
            // A short patch of exposed roots must join the low banks at
            // both ends. Only rivers and coasts carry a full-height cut.
            if(style==='roots')strip(bank,279,222,-lip,1,5,500,.19+.3*front);
            // Break long narrow banks with clusters of small painted stones.
            if(narrow&&(seed%5===0||style==='gravel'&&roll>.66))
              strip(bank,521,102,-2.5,1.8,5,112,.23+.44*roll);
          }
          if(!narrow&&shallow&&(style==='rock'||style==='gravel'))
            strip(bank,1080,150,-2,5,6,495,.18+.23*roll);
        }else if(sand){
          const back=-8-7*front-5*roll;
          strip(coast,279,180,back,toe,5,80,.23+.46*front);
          strip(coast,26,206,back-6,back+7,6,75,front*.47*roll);
        }else{
          const rock=sea&&(ash||cliff),gravel=sea&&material===2;
          const stone=rock?.76+.18*roll:gravel?.19+.33*roll:.03;
          strip(bank,279,222,-span-2,3,5,500,(1-stone*.66)*(.16+.56*front));
          if(rock||gravel)strip(bank,856,202,-span-3,3,5,235,stone*(.26+.74*face));
          if(!ash&&front>.1)strip(bank,35,237,-span-6,-span+7,6,60,(mud?.72:.54)*front);
          if(shallow)strip(bank,1080,150,-3,toe,6,495,.16+.29*roll);
          if(rock||gravel)strip(bank,521,102,-6,3,6,112,(.18+.45*roll)*shore);
        }
        if(sea)strip(coast,499,135,-3,shallow?7:4,6,21,cliff?.39:.61);
        // Avoid a matching pair of tufts on two sides of one tile.
        if(!shallow||narrow||style==='rock'||style==='sand'||accented.has(seed))continue;
        accented.add(seed);
        if((seed%100)<(mud?62:18)){
          const shells=sea&&(sand||ash);
          if(!sea||shells||mud){
            // Wrack is a small cluster of shells at the toe of the beach.
            const w=shells?4+seed%3:8+seed%7,offset=shells?-5:.5;
            stamps.push([shells?coast:bank,shells?wrack:tufts,seed,w,u+nx*offset,v+ny*offset,shells?660:636,shells?150:208,shells?.57:.89]);
          }
        }
        if(mud&&shallow&&!sea&&seed%5===0){
          const lx=u+nx*11,ly=v+ny*11;
          const tx=Math.floor((ly+lx/2)/size),ty=Math.floor((ly-lx/2)/size);
          const water=bed[ty*W+tx];
          if((water>>3)===3&&(water&7)<=3)
            stamps.push([coast,lilies,seed,13+seed%9,lx,ly,1071,150,.5]);
        }
      }
      pen.setTransform(scale,0,0,scale,half-ox*scale,-oy*scale);
      pen.globalAlpha=1;
      for(const [image,parts,seed,width,x,y,sy,sh,pivot] of stamps){
        const [l,r]=parts[(seed>>>16)%parts.length],height=width*sh/(r-l);
        pen.drawImage(image,l/2,sy/2,(r-l)/2,sh/2,x-width*.5,y-height*pivot,width,height);
      }
    }finally{pen.restore()}
  }
  return {inlandStyle,kind,paint,blend,paintMask,shoreIntersects,paintShore,paintBanks,inlandBankIntersects,paintInlandBanks,paintDeckWater,dryOverlaps};
})();
if(typeof module!=='undefined')module.exports=TerrainEdges;
