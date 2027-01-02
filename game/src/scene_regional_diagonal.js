  // Project the existing regional parcel plans. Movement and saves continue to
  // use the same surveyed foundation, tile masks and venue records.
  const regionalMaterial = [
    null, ['#b7a48b','#63554b',.46],
    ['#81664d','#554b3d',.42], // Brackwater's timber and reed-grey roof
    ['#c8ad82','#815c41',.59], // Haverly's plaster and warm shingles
    ['#a6957e','#514e48',.44], // Four Fords' road stone and slate
    ['#906653','#4b403b',.35], // Cinderwick's brick and dark metal
    ['#938d82','#594d63',.46], // Kell's cut stone and cool slate
    ['#9ba4a5','#515d66',.65], // Highwatch's cold stone and steep roof
    ['#b5a491','#5f5850',.39]  // Aldermoot's dressed masonry
  ];
  const regionalShapes = new WeakMap();
  const regionalTextures = new WeakMap();
  const continuousMaterials = new WeakMap();
  const regionalPaintings = {
    'dojo-2':'2-0',
    'bank-2':'2-1',
    'casino-2':'2-2',
    'civic-2':'2-3',
    'building-2-629-1028':'2-4',
    'building-2-605-1015':'2-5',
    'building-2-614-1029':'2-6',
    'building-2-642-1025':'2-7',
    'building-2-619-1029':'2-8',
    'building-2-607-1026':'2-9',
    'building-2-637-1028':'2-10',
    'building-2-650-1028':'2-11',
    'building-2-662-1028':'2-12',
    'building-2-614-1000':'2-24',
    'stable-2':'2-25',
    'architect-2':'2-29',
    'dojo-3':'3-0',
    'bank-3':'3-1',
    'casino-3':'3-2',
    'civic-3':'3-3',
    'building-3-561-749':'3-4',
    'building-3-539-767':'3-5',
    'building-3-584-765':'3-6',
    'building-3-542-778':'3-7',
    'building-3-584-785':'3-8',
    'building-3-547-778':'3-9',
    'building-3-552-782':'3-10',
    'building-3-560-787':'3-11',
    'building-3-571-788':'3-12',
    'building-3-566-740':'3-24',
    'stable-3':'3-25',
    'architect-3':'3-31',
    'dojo-4':'4-0',
    'bank-4':'4-1',
    'casino-4':'4-2',
    'civic-4':'4-3',
    'building-4-343-692':'4-4',
    'building-4-337-711':'4-5',
    'building-4-363-717':'4-6',
    'building-4-373-694':'4-7',
    'building-4-336-684':'4-8',
    'building-4-334-718':'4-9',
    'building-4-331-712':'4-10',
    'building-4-344-683':'4-11',
    'building-4-366-682':'4-12',
    'building-4-351-678':'4-24',
    'stable-4':'4-25',
    'architect-4':'4-28',
    'dojo-5':'5-0',
    'bank-5':'5-1',
    'casino-5':'5-2',
    'civic-5':'5-3',
    'building-5-103-511':'5-4',
    'building-5-113-519':'5-5',
    'building-5-118-511':'5-6',
    'building-5-123-522':'5-7',
    'building-5-87-537':'5-8',
    'building-5-82-538':'5-9',
    'building-5-102-537':'5-10',
    'building-5-117-537':'5-11',
    'building-5-95-537':'5-12',
    'building-5-96-499':'5-24',
    'stable-5':'5-25',
    'architect-5':'5-27',
    'dojo-6':'6-0',
    'bank-6':'6-1',
    'casino-6':'6-2',
    'civic-6':'6-3',
    'building-6-610-427':'6-4',
    'building-6-591-442':'6-5',
    'building-6-620-440':'6-6',
    'building-6-613-440':'6-7',
    'building-6-605-412':'6-8',
    'building-6-591-412':'6-9',
    'building-6-583-413':'6-10',
    'building-6-623-413':'6-11',
    'building-6-630-413':'6-12',
    'building-6-607-447':'6-25',
    'stable-6':'6-26',
    'architect-6':'6-28',
    'dojo-7':'7-0',
    'bank-7':'7-1',
    'casino-7':'7-2',
    'civic-7':'7-3',
    'building-7-628-165':'7-4',
    'building-7-649-145':'7-5',
    'building-7-616-149':'7-6',
    'building-7-642-159':'7-7',
    'building-7-617-142':'7-8',
    'building-7-629-172':'7-9',
    'building-7-637-172':'7-10',
    'building-7-648-169':'7-11',
    'building-7-656-169':'7-12',
    'building-7-627-131':'7-25',
    'stable-7':'7-26',
    'architect-7':'7-29',
    'blackwake:tavern':'7-30',
    'blackwake:bank':'7-31',
    'blackwake:market':'7-32',
    'blackwake:healer':'7-33',
    'blackwake:smith':'7-34',
    'blackwake:guild':'7-35',
    'blackwake:broker':'7-36',
    'blackwake:stable':'7-37',
    'blackwake:builder':'7-38',
    'blackwake:cottage-1':'7-39',
    'blackwake:cottage-2':'7-40',
    'blackwake:cottage-3':'7-41',
    'dojo-8':'8-0',
    'bank-8':'8-1',
    'casino-8':'8-2',
    'building-8-313-143':'8-12',
    'building-8-373-145':'8-13',
    'building-8-307-230':'8-14',
    'building-8-262-230':'8-15',
    'stable-8':'8-75',
    'building-8-317-192':'8-3',
    'building-8-303-213':'8-4',
    'building-8-354-193':'8-5',
    'building-8-350-216':'8-6',
    'building-8-304-187':'8-7',
    'building-8-314-179':'8-8',
    'building-8-336-178':'8-9',
    'architect-8':'8-79',
    'building-8-342-179':'8-10',
    'building-8-350-225':'8-11',
    'building-8-260-145':'8-16',
    'building-8-275-145':'8-17',
    'building-8-290-145':'8-18',
    'building-8-363-145':'8-19',
    'building-8-260-158':'8-20',
    'building-8-275-158':'8-21',
    'building-8-290-158':'8-22',
    'building-8-260-184':'8-23',
    'building-8-275-184':'8-24',
    'building-8-290-184':'8-25',
    'building-8-394-184':'8-26',
    'building-8-260-204':'8-27',
    'building-8-275-204':'8-28',
    'building-8-290-204':'8-29',
    'building-8-363-204':'8-30',
    'building-8-379-204':'8-31',
    'building-8-394-204':'8-32',
    'building-8-290-229':'8-33',
    'building-8-340-229':'8-34',
    'building-8-363-229':'8-35',
    'building-8-379-229':'8-36',
    'building-8-394-229':'8-37',
    'building-8-340-248':'8-38',
    'building-8-363-248':'8-39',
    'building-8-379-248':'8-40',
    'building-8-394-248':'8-41',
    'building-8-357-156':'8-42',
    'building-8-309-167':'8-43',
    'building-8-321-167':'8-44',
    'building-8-345-167':'8-45',
    'building-8-357-167':'8-46',
    'building-8-369-167':'8-47',
    'building-8-381-167':'8-48',
    'building-8-393-167':'8-49',
    'building-8-381-178':'8-50',
    'building-8-381-189':'8-51',
    'building-8-261-255':'8-52',
    'building-8-273-255':'8-53',
    'building-8-285-255':'8-54',
    'building-8-297-255':'8-55',
    'building-8-309-255':'8-56',
    'building-8-321-255':'8-57',
    'building-8-303-143':'8-58',
    'building-8-347-143':'8-59',
    'building-8-396-143':'8-60',
    'building-8-350-151':'8-61',
    'blackwake:cottage-4':'7-42',
    'building-8-303-152':'8-62',
    'building-8-396-152':'8-63',
    'homestead:h1-0':'1-0',
    'homestead:h1-1':'1-1',
    'homestead:h1-2':'1-2',
    'homestead:h1-2:barn':'1-3',
    'homestead:h1-3':'1-4',
    'homestead:h1-4':'1-5',
    'homestead:h1-5':'1-6',
    'homestead:h1-5:stable':'1-7',
    'homestead:h1-6':'1-8',
    'p1-tower':'1-9',
    'p1-shrine':'1-10',
    'p1-ruin':'1-11',
    'camp-H1-0':'1-12',
    'camp-H1-2':'1-13',
    'camp-H1-3':'1-14',
    'camp-H1-4':'1-15',
    'camp-L1a-0':'1-16',
    'camp-L1a-3':'1-17',
    'camp-L1a-6':'1-18',
    'homestead:h2-0':'2-13',
    'homestead:h2-1':'2-14',
    'homestead:h2-2':'2-15',
    'homestead:h2-3':'2-16',
    'homestead:h2-4':'2-17',
    'homestead:h2-4:barn':'2-18',
    'homestead:h2-5':'2-19',
    'homestead:h2-6':'2-20',
    'p2-tower':'2-21',
    'p2-shrine':'2-22',
    'p2-ruin':'2-23',
    'camp-L2a-0':'2-26',
    'camp-L2a-1':'2-27',
    'camp-L2b-0':'2-28',
    'homestead:h3-0':'3-13',
    'homestead:h3-1':'3-14',
    'homestead:h3-2':'3-15',
    'homestead:h3-3':'3-16',
    'homestead:h3-4':'3-17',
    'homestead:h3-5':'3-18',
    'homestead:h3-6':'3-19',
    'homestead:h3-6:barn':'3-20',
    'p3-tower':'3-21',
    'p3-shrine':'3-22',
    'p3-ruin':'3-23',
    'camp-L3a-2':'3-26',
    'camp-L3a-3':'3-27',
    'camp-L3a-4':'3-28',
    'camp-L3a-5':'3-29',
    'camp-L3b-3':'3-30',
    'homestead:h4-0':'4-13',
    'homestead:h4-0:stable':'4-14',
    'homestead:h4-1':'4-15',
    'homestead:h4-2':'4-16',
    'homestead:h4-3':'4-17',
    'homestead:h4-4':'4-18',
    'homestead:h4-5':'4-19',
    'homestead:h4-6':'4-20',
    'p4-tower':'4-21',
    'p4-shrine':'4-22',
    'p4-ruin':'4-23',
    'camp-L4a-5':'4-26',
    'camp-L4a-6':'4-27',
    'homestead:h5-0':'5-13',
    'homestead:h5-1':'5-14',
    'homestead:h5-2':'5-15',
    'homestead:h5-2:stable':'5-16',
    'homestead:h5-3':'5-17',
    'homestead:h5-4':'5-18',
    'homestead:h5-5':'5-19',
    'homestead:h5-6':'5-20',
    'p5-tower':'5-21',
    'p5-shrine':'5-22',
    'p5-ruin':'5-23',
    'camp-L5a-1':'5-26',
    'homestead:h6-0':'6-13',
    'homestead:h6-1':'6-14',
    'homestead:h6-1:barn':'6-15',
    'homestead:h6-2':'6-16',
    'homestead:h6-3':'6-17',
    'homestead:h6-4':'6-18',
    'homestead:h6-4:stable':'6-19',
    'homestead:h6-5':'6-20',
    'homestead:h6-6':'6-21',
    'p6-tower':'6-22',
    'p6-shrine':'6-23',
    'p6-ruin':'6-24',
    'camp-L6b-3':'6-27',
    'homestead:h7-0':'7-13',
    'homestead:h7-1':'7-14',
    'homestead:h7-2':'7-15',
    'homestead:h7-3':'7-16',
    'homestead:h7-3:barn':'7-17',
    'p7-tower':'7-22',
    'p7-shrine':'7-23',
    'p7-ruin':'7-24',
    'camp-L7a-4':'7-27',
    'homestead:h7-4':'7-18',
    'homestead:h7-5':'7-19',
    'homestead:h7-6':'7-20',
    'homestead:h7-6:stable':'7-21',
    'camp-L7a-5':'7-28',
    'homestead:h8-0':'8-64',
    'homestead:h8-1':'8-65',
    'homestead:h8-2':'8-66',
    'homestead:h8-3':'8-67',
    'homestead:h8-4':'8-68',
    'homestead:h8-5':'8-69',
    'homestead:h8-5:barn':'8-70',
    'homestead:h8-6':'8-71',
    'p8-tower':'8-72',
    'p8-shrine':'8-73',
    'p8-ruin':'8-74',
    'camp-L8a-2':'8-76',
    'camp-L8a-4':'8-77',
    'camp-L8a-6':'8-78',
  };
  const regionalShells = new Map();
  const regionalRoofBounds = new WeakMap();
  const regionalBudget = (typeof fieldLab !== 'undefined' && fieldLab?.smallCache ? 4 : 16) * 1024 * 1024;
  const regionalRoofScale=1.5;
  // Keep the source scale independent of the retention experiment.
  const regionalSurfaceBudget=8*1024*1024, regionalRetention=regionalBudget/2;
  const regionalSurfaces=new Map();
  let regionalSurfaceOwners=new WeakMap(),regionalSurfaceBytes=0,regionalSurfaceVersion=-1,regionalSurfaceBuilds=0;
  function regionalSurfacePaint(owner,id,box,paint){
    if(regionalSurfaceVersion!==artVer){
      regionalSurfaceOwners=new WeakMap();regionalSurfaces.clear();
      regionalSurfaceBytes=0;regionalSurfaceVersion=artVer;
    }
    let surfaces=regionalSurfaceOwners.get(owner);
    if(!surfaces){surfaces=new Map();regionalSurfaceOwners.set(owner,surfaces);}
    const [left,top,right,bottom]=box;
    const floor=id.startsWith('floor:');
    const preferred=owner.slot==='palace'&&floor?1.25:owner.regionalGrade?1.5:2;
    // Broad public floors can lower their backing density while their cached
    // stair, wall and furniture pieces retain the detailed scale.
    const scale=floor?Math.min(preferred,Math.sqrt(regionalSurfaceBudget/(16*(right-left+2)*(bottom-top+2)))):preferred;
    const width=Math.ceil((right-left)*scale),height=Math.ceil((bottom-top)*scale),bytes=width*height*4;
    if(!bytes||bytes>regionalSurfaceBudget/4)return paint;
    let item=surfaces.get(id);
    if(item){regionalSurfaces.delete(item);regionalSurfaces.set(item,item.bytes);}
    else{
      while(regionalSurfaceBytes+bytes>regionalRetention&&regionalSurfaces.size){
        const first=regionalSurfaces.keys().next().value;
        regionalSurfaceBytes-=regionalSurfaces.get(first);regionalSurfaces.delete(first);
        first.surfaces.delete(first.id);
      }
      const image=mk(width,height),context=image.getContext('2d');
      context.scale(scale,scale);context.translate(-left,-top);
      paint(context);
      item={image,surfaces,id,bytes,w:width/scale,h:height/scale};
      surfaces.set(id,item);regionalSurfaces.set(item,bytes);regionalSurfaceBytes+=bytes;regionalSurfaceBuilds++;
    }
    // At 2x source density on the 3x canvas, every third destination pixel
    // can fall exactly between texels. Resolve ties toward the same texel
    // when WebKit composites an obstruction directly or through a reveal.
    const align=v=>scale===2&&Math.abs(v*K-Math.round(v*K))<1e-7?v+1/(64*K):v;
    const x=align(left),y=align(top);
    return g=>g.drawImage(item.image,x,y,item.w,item.h);
  }
  let regionalBytes = 0, regionalRoofBuilds=0;
  const regionalMix = (a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  function regionalPath(g,points){
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.closePath();
  }
  function regionalArea(g,pr,grid,w,h,z,well){
    const isWell=(x,y)=>well&&x>=well.x&&x<well.x+well.w&&y>=well.y&&y<well.y+well.h;
    if(!grid){regionalPath(g,[[0,0],[w,0],[w,h],[0,h]].map(p=>pr(...p,z)));return;}
    for(let y=0;y<h;y++)for(let x=0;x<w;){
      if(!grid[y*w+x]||isWell(x,y)){x++;continue;}
      const left=x++;
      while(x<w&&grid[y*w+x]&&!isWell(x,y))x++;
      regionalPath(g,[[left,y],[x,y],[x,y+1],[left,y+1]].map(p=>pr(...p,z)));
    }
  }
  function regionalFace(g,im,p,q,r,col,shade=0,repeats=[1,1],phase=null){
    const ux=q[0]-p[0],uy=q[1]-p[1],vx=r[0]-p[0],vy=r[1]-p[1];
    if(Math.abs(ux*vy-uy*vx)<.01)return;
    g.save();g.transform(ux,uy,vx,vy,...p);
    if(im&&BakedRoof.has(im)){
      const span=Math.hypot(ux,uy);
      im=BakedRoof.filtered(im,span/repeats[0],Math.abs(ux*vy-uy*vx)/span/repeats[1]);
      g.imageSmoothingEnabled=true;
    }
    if(col){g.fillStyle=col;g.fillRect(0,0,1,1);}
    if(im&&repeats[0]===1&&repeats[1]===1&&!phase)g.drawImage(im,0,0,1,1);
    else if(im){
      let pattern=regionalTextures.get(im);
      if(!pattern){pattern=g.createPattern(im,'repeat');regionalTextures.set(im,pattern);}
      if(pattern){
        const w=im.width*repeats[0],h=im.height*repeats[1];
        const x=(phase?.[0]||0)*im.width,y=(phase?.[1]||0)*im.height;
        g.save();g.scale(1/w,1/h);g.translate(-x,-y);
        g.fillStyle=pattern;g.fillRect(x,y,w,h);g.restore();
      }
    }
    if(shade){g.fillStyle=shade>0?'rgba(30,32,33,'+shade+')':'rgba(237,219,180,'+-shade+')';g.fillRect(0,0,1,1);}
    g.restore();
  }
  function continuousMaterial(im){
    if(!im)return null;
    if(continuousMaterials.has(im))return continuousMaterials.get(im);
    const w=Math.min(im.width,144),h=Math.min(im.height,144),tile=mk(w,h),g=tile.getContext('2d');
    const px=Math.min(9,Math.floor(im.width*.08)),py=Math.min(7,Math.floor(im.height*.07));
    g.drawImage(im,px,py,im.width-2*px,im.height-2*py,0,0,w,h);
    const pixels=g.getImageData(0,0,w,h),data=pixels.data;
    const blend=(i,j,alpha)=>{
      for(let c=0;c<4;c++){
        const a=data[i+c],b=data[j+c];
        data[i+c]=a+(b-a)*alpha;data[j+c]=b+(a-b)*alpha;
      }
    };
    const band=Math.min(7,Math.floor(w/4),Math.floor(h/4));
    for(let y=0;y<h;y++)for(let k=0;k<band;k++)blend((y*w+k)*4,(y*w+w-1-k)*4,.5*(1-k/band));
    for(let x=0;x<w;x++)for(let k=0;k<band;k++)blend((k*w+x)*4,((h-1-k)*w+x)*4,.5*(1-k/band));
    g.putImageData(pixels,0,0);continuousMaterials.set(im,tile);
    return tile;
  }
  function regionalContinuousWall(g,pr,im,a,b,z,top,col,shade,pitch,course){
    const {repeat,offset}=RegionalBuildingForms.wallTexture(a,b,z,top,pitch,course);
    regionalFace(g,continuousMaterial(im),pr(...a,top),pr(...b,top),pr(...a,z),col,shade,repeat,offset);
  }
  function regionalWall(g,pr,im,a,b,z,top,col,shade,repeat=1){
    regionalFace(g,im,pr(...a,top),pr(...b,top),pr(...a,z),col,shade,[repeat,1]);
  }
  function regionalCap(g,pr,im,x,y,w,h,z,col,shade=0,repeat=[1,1]){
    regionalFace(g,im,pr(x,y,z),pr(x+w,y,z),pr(x,y+h,z),col,shade,repeat);
  }
  function regionalBox(g,pr,im,x,y,w,h,z,top,col,cap=im){
    regionalWall(g,pr,im,[x+w,y],[x+w,y+h],z,top,col,.28);
    regionalWall(g,pr,im,[x+w,y+h],[x,y+h],z,top,col,.09);
    regionalCap(g,pr,cap,x,y,w,h,top,col,-.07);
  }
  function regionalShape(room){
    if(regionalShapes.has(room))return regionalShapes.get(room);
    const plan=room.plan,shape=room.foundation,{w,h}=room;
    const floor=plan?.roof, tileWalls=plan?.walls||[],doors=plan?.doors||[];
    const facesCourt=edge=>{
      // A roof edge runs clockwise, with the uncovered tile on its left.
      const x=edge.x+edge.y1-edge.y0,y=edge.y+edge.x0-edge.x1;
      return x>=0&&x<w&&y>=0&&y<h&&plan.tiles[y*w+x]===Buildings.COURT;
    };
    const edges=room.regionalOutline?.edges|| (shape?shape.edges.map(({a,b,door})=>({a:b,b:a,door:door?doors[0]:null,surveyed:door})):
      (plan?.roofEdges||[
        {x0:0,y0:0,x1:w,y1:0},{x0:w,y0:0,x1:w,y1:h},
        {x0:w,y0:h,x1:0,y1:h},{x0:0,y0:h,x1:0,y1:0}
      ]).map(e=>({a:[e.x0,e.y0],b:[e.x1,e.y1],door:doors.find(d=>d.x===e.x&&d.y===e.y&&d.side===e.side),
        court:facesCourt(e),
        passage:regionalCourtyardPassage(room,e)})));
    const perimeter=new Set(plan?.roofEdges.map(e=>e.y*w+e.x));
    const partitions=tileWalls.filter(({x,y})=>!perimeter.has(y*w+x)&&
      [[0,1],[1,0],[0,-1],[-1,0]].some(([dx,dy])=>plan.tiles[(y+dy)*w+x+dx]===Buildings.FLOOR));
    const bays=[];
    for(const edge of edges){
      const n=edge.door?1:Math.ceil(Math.hypot(edge.b[0]-edge.a[0],edge.b[1]-edge.a[1])/1.4);
      for(let i=0;i<n;i++){
        const a=regionalMix(edge.a,edge.b,i/n),b=regionalMix(edge.a,edge.b,(i+1)/n);
        const dx=b[0]-a[0],dy=b[1]-a[1];
        const length=Math.hypot(dx,dy);
        if(length<.01)continue;
        bays.push({...edge,a,b,front:dy-dx>0,normal:[dy/length,-dx/length],length});
      }
    }
    const key=(p,normal)=>[...p,...normal].map(v=>Math.round(v*1e4)).join('/');
    const starts=new Set(bays.map(bay=>key(bay.a,bay.normal))),ends=new Set(bays.map(bay=>key(bay.b,bay.normal)));
    for(const bay of bays){
      bay.joinStart=ends.has(key(bay.a,bay.normal));bay.joinEnd=starts.has(key(bay.b,bay.normal));
    }
    const partitionCells=new Set(partitions.map(({x,y})=>y*w+x));
    const result={floor,partitions,partitionCells,bays,points:room.regionalOutline?.points||shape?.points};
    regionalShapes.set(room,result);
    return result;
  }
  let councilGrain;
  function councilFloorGrain(g,pr,x,y,w,h,z,alpha){
    if(!councilGrain){
      const size=64,image=mk(size,size),ctx=image.getContext('2d'),pixels=ctx.createImageData(size,size);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const grit=hash(x,y,183),cloud=hash(Math.floor(x/4),Math.floor(y/5),184);
        const light=grit*.72+cloud*.28,i=(y*size+x)*4;
        pixels.data.set(light>.5?[237,228,211,(light-.5)*100]:[62,55,49,(.5-light)*105],i);
      }
      ctx.putImageData(pixels,0,0);
      councilGrain=image;
    }
    g.save();g.globalAlpha*=alpha;
    regionalCap(g,pr,councilGrain,x,y,w,h,z,null,0,[w*.74,h*.74]);
    g.restore();
  }
  function councilFloor(g,pr,b,room,z){
    const point=(x,y)=>pr(x,y,z);
    regionalCap(g,pr,null,0,0,room.w,room.h,z,'#a49b8d');
    const slabs=['#b7ae9e','#bbb29f','#b4ab9d','#c0b6a6','#b5aea1'];
    for(let y=0;y<room.h;y+=1.35)for(let x=-1.15*(Math.round(y/1.35)%2);x<room.w;x+=2.3){
      const k=Math.round(x*20),row=Math.round(y*20),tone=hash(k,row,186);
      regionalCap(g,pr,null,x+.014,y+.015,2.272,1.32,z,slabs[Math.floor(tone*slabs.length)]);
      if(tone<.27)continue;
      const start=.18+hash(k,row,187)*.9,tip=.17+hash(k,row,188)*.98;
      const cross=x+.82+hash(k,row,189)*.48;
      const vein=(offset,ink,width)=>{
        const a=point(x+.045,y+start+offset),b=point(cross,y+(start+tip)*.56+offset),c=point(x+2.23,y+tip+offset);
        g.beginPath();g.moveTo(...a);
        g.bezierCurveTo(...point(x+.62,y+start*.8+offset),...point(cross-.31,y+tip*.43+offset),...b);
        g.quadraticCurveTo(...point(cross+.38,y+tip*.83+offset),...c);
        g.strokeStyle=ink;g.lineWidth=width;g.stroke();
      };
      vein(.031,'#ede0c657',1.22);
      vein(0,'#82796b41',.48);
      if(tone>.64)harbourLine(g,[point(cross-.48,y+start*.66),point(cross-.10,y+tip*.76),point(cross+.66,y+tip*.72)],'#8a7c6e33',.41);
    }
    councilFloorGrain(g,pr,0,0,room.w,room.h,z,.78);
    const door=b.plan?.doors.find(door=>door.side==='south');
    if(!door||room!==b)return;
    const centre=door.x+.5,left=centre-1.22,right=centre+1.22;
    const near=door.y+.32,far=near-8.15;
    regionalCap(g,pr,null,left,far,right-left,near-far,z,'#684044');
    regionalCap(g,pr,null,left+.11,far+.11,right-left-.22,near-far-.22,z,'#8b524d');
    regionalCap(g,pr,null,left+.25,far+.24,right-left-.5,near-far-.48,z,'#784649');
    councilFloorGrain(g,pr,left,far,right-left,near-far,z,.64);
    for(const x of [left+.17,right-.17])
      harbourLine(g,[point(x,far+.19),point(x,near-.19)],'#cd9e6b',.83);
    for(const y of [far+.18,near-.18]){
      harbourLine(g,[point(left+.16,y),point(right-.16,y)],'#cd9e6b',.92);
      for(let x=left+.28;x<right-.14;x+=.15)
        harbourLine(g,[point(x,y-.043),point(x+.055,y+.045)],'#deb988a6',.60);
    }
  }
  function regionalFloor(g,pr,b,room,shape,z,well,opening){
    g.save();g.beginPath();
    if(opening){
      const {x,y,w,h}=opening;
      g.save();regionalPath(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>pr(...p,z)));
      g.fillStyle='#323132';g.fill();g.restore();g.beginPath();
    }
    if(shape.points&&!well)regionalPath(g,shape.points.map(p=>pr(...p,z)));
    else regionalArea(g,pr,shape.floor,room.w,room.h,z,well);
    if(opening){
      const {x,y,w,h}=opening;
      regionalPath(g,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>pr(...p,z)));
    }
    g.clip(opening?'evenodd':'nonzero');
    if(b.slot==='palace'){
      councilFloor(g,pr,b,room,z);
    }else{
      const stone=['bank','civic','warehouse','work'].includes(b.slot);
      const art=continuousMaterial(worldPiece('floor'+(stone?b.r:Math.min(b.r,5)))||worldPiece('floor1'));
      regionalCap(g,pr,art,0,0,room.w,room.h,z,stone?'#847b65':'#8f7251',stone?.04:.09,
        [room.w/2,room.h/2]);
    }
    const dressing=room.interiorDressing;
    if(dressing){
      const rug=worldPiece('f'+b.r+'_rug');
      if(rug)for(const {x,y,w,h} of dressing.carpets){
        regionalFace(g,rug,pr(x,y,z+.015),pr(x+w,y,z+.015),pr(x,y+h,z+.015),null,.09);
      }
      for(const {x,y,settings} of dressing.pieces){
        if(!settings?.some(([prop])=>prop==='study-lantern'))continue;
        const [sx,sy]=pr(x+.28,y+.04,z),radius=Math.abs(pr(x+1.8,y,z)[0]-pr(x,y,z)[0]);
        g.save();g.translate(sx,sy);g.scale(1,.64);
        const light=g.createRadialGradient(0,0,0,0,0,radius);
        light.addColorStop(0,'#ffd28d82');light.addColorStop(1,'#e9ad5800');
        g.fillStyle=light;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
      }
    }
    g.restore();
  }
  function regionalGalleryFloor(g,pr,b,room,shape,base,z,well,opening){
    const {x,y,w,h}=well;
    const rim=[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
    g.save();
    g.beginPath();
    regionalPath(g,rim.map(p=>pr(...p,z)));
    g.clip();
    // The lower floor is visible through the aperture at its own height.
    // Keep daylight on the upper deck and leave the well below in shadow.
    g.fillStyle='#28232a';g.fill();
    regionalFloor(g,pr,b,b,regionalShape(b),base);
    for(const {p,x,y} of b.furniture||[]){
      if(p==='venue_training_mat')TallyportArchitecture.floorMat(g,pr,x,y,base);
    }
    g.fillStyle='#21191f88';g.fill();
    const beam=architecturePiece(b.r,'foundation');
    for(const [a,e] of [[rim[0],rim[1]],[rim[0],rim[3]]]){
      regionalWall(g,pr,beam,a,e,z-.38,z,'#5f5149',.30);
      const shade=g.createLinearGradient(...pr(...a,z-.38),...pr(...a,z-1.20));
      shade.addColorStop(0,'rgba(27,19,26,.78)');shade.addColorStop(1,'rgba(27,19,26,0)');
      harbourFill(g,[pr(...a,z-.38),pr(...e,z-.38),pr(...e,z-1.20),pr(...a,z-1.20)],shade);
    }
    g.restore();
    regionalFloor(g,pr,b,room,shape,z,well,opening);
  }
  function councilBanner(g,pr,a,b,normal,z,top){
    const rod=Math.min(z+2.34,top-.17),hem=rod-1.40;
    const p=(t,h,depth=.169)=>{
      const [x,y]=regionalMix(a,b,t);
      return pr(x-normal[0]*depth,y-normal[1]*depth,h);
    };
    harbourFill(g,[p(.19,rod-.04),p(.83,rod-.04),p(.83,hem-.05),p(.51,hem-.25),p(.19,hem-.05)],'#3f2c2c55');
    harbourFill(g,[p(.23,rod,.20),p(.77,rod,.20),p(.77,hem,.23),p(.50,hem-.19,.23),p(.23,hem,.23)],'#75434a');
    for(const t of [.28,.72])harbourLine(g,[p(t,rod-.07,.201),p(t,hem+.025,.232)],'#cb9e68',.64);
    harbourLine(g,[p(.16,rod,.22),p(.84,rod,.22)],'#654a32',1.85);
    harbourLine(g,[p(.19,rod+.034,.22),p(.81,rod+.034,.22)],'#d1ac75',.60);
    const badge=rod-.63;
    harbourFill(g,[p(.50,badge+.20,.22),p(.62,badge,.22),p(.50,badge-.24,.22),p(.38,badge,.22)],'#c6a078');
    harbourFill(g,[p(.50,badge+.11,.23),p(.56,badge,.23),p(.50,badge-.13,.23),p(.44,badge,.23)],'#75434a');
  }
  function regionalBay(g,pr,b,bay,z,top,index,{occupied=false,window=null,upper=false,cut=false}={}){
    const {a,b:e,normal,length,door,front}=bay;
    const shift=(p,t)=>[p[0]-normal[0]*t,p[1]-normal[1]*t];
    const mat=regionalMaterial[b.r],shade=front?(normal[0]>.35?.21:.06):.16;
    const condition=hash(b.x,b.y,b.r+16);
    const worn=hash(b.x+index,b.y,7)<(condition>.77?.53:condition>.51?.30:condition>.23?.13:.035);
    const wall=architecturePiece(b.r,upper?'upper_plain':'wall_plain');
    const rail=architecturePiece(b.r,'cornice');
    const wallPart=(from,to,low=z,high=top)=>{
      const u=regionalMix(a,e,from===0&&bay.joinStart?-.036/length:from),
        v=regionalMix(a,e,to===1&&bay.joinEnd?1+.036/length:to);
      regionalContinuousWall(g,pr,wall,u,v,low,high,mat[0],shade);
      if(b.r===8&&['shop','house','cottage'].includes(b.slot)){
        const tints=['#8c65362a','#d7afa942','#b5b39143','#77705e34','#743e3528','#b59b572e'];
        harbourFill(g,[pr(...u,low),pr(...v,low),pr(...v,high),pr(...u,high)],tints[(b.x+b.y*3)%tints.length]);
      }
      if(worn&&!cut&&!upper&&!door&&from===0&&to===1){
        const l=regionalMix(a,e,.13),r=regionalMix(a,e,.91);
        const p=pr(...l,low+.33),q=pr(...r,low+.28),s=pr(...l,low);
        const dirt=g.createLinearGradient(...p,...s);
        dirt.addColorStop(0,'#4e443700');dirt.addColorStop(1,'#4e44375b');
        harbourFill(g,[p,q,pr(...r,low),s],dirt);
      }
      if(occupied){
        const inner=shift(u,regionalWallThickness),far=shift(v,regionalWallThickness);
        regionalContinuousWall(g,pr,wall,far,inner,low,high,mat[0],shade+.05);
        const corners=[pr(...inner,high),pr(...far,high),pr(...v,high)];
        regionalFace(g,rail,corners[0],corners[1],pr(...u,high),mat[0],-.07);
        regionalWall(g,pr,wall,u,inner,low,high,mat[0],.28);
        regionalWall(g,pr,wall,far,v,low,high,mat[0],.23);
      }
    };
    if((door||bay.passage)&&!upper){
      const trim=bay.passage||(bay.surveyed?.065:.16);
      if(cut){wallPart(0,trim);wallPart(1-trim,1);return;}
      const head=Math.min(top-.20,z+2.05);
      wallPart(0,trim);wallPart(1-trim,1);wallPart(trim,1-trim,head);
      const lo=regionalMix(a,e,trim),hi=regionalMix(a,e,1-trim);
      const post=architecturePiece(b.r,'post_inner');
      for(const [index,p] of [lo,hi].entries()){
        const offset=bay.passage&&index===0?-.046:.046;
        const t=[p[0]+(e[0]-a[0])*offset,p[1]+(e[1]-a[1])*offset];
        regionalWall(g,pr,post,p,t,z,head,'#654e39',.11);
      }
      regionalWall(g,pr,post,lo,hi,head-.10,head+.05,'#654e39',.08);
      if(bay.passage){
        const opening=[pr(...lo,head),pr(...hi,head),pr(...hi,z),pr(...lo,z)];
        TallyportArchitecture.innerDoorTrim(g,opening);
      }
      return;
    }
    if(window){
      wallPart(0,.14);wallPart(.86,1);
      wallPart(.14,.86,z,window.sill);wallPart(.14,.86,window.head,top);
      townShutter(g,pr,b,window);
    }else wallPart(0,1);
    if(!occupied&&!upper){
      const sill=architecturePiece(b.r,'foundation'),inset=Math.min(.28,(top-z)*.13);
      const outer=(p,n)=>[p[0]+normal[0]*n,p[1]+normal[1]*n];
      const pa=outer(a,.055),pe=outer(e,.055);
      regionalContinuousWall(g,pr,sill,pa,pe,z,z+inset,mat[0],shade+.14,1.55,.29);
      regionalFace(g,sill,pr(...pa,z+inset),pr(...pe,z+inset),pr(...a,z+inset),mat[0],shade+.06);
      if(front&&length>.78&&index%3===0&&(b.slot==='bank'||b.r===6||b.r===7||b.slot==='palace')){
        const u=regionalMix(a,e,.10),v=regionalMix(a,e,.25),cap=outer(u,.17),edge=outer(v,.17);
        regionalWall(g,pr,sill,cap,edge,z,top-.22,mat[0],shade+.04);
        regionalWall(g,pr,sill,edge,v,z,top-.22,mat[0],shade+.21);
      }
    }
  }
  const BakedRoof=(()=>{
    const families=[null,'tallyport','brackwater','haverly','four-fords','cinderwick','kell','highwatch','aldermoot'];
    const conditions=['new','maintained','weathered','repaired'];
    // Field dimensions in metres retain the measured scale of individual courses.
    const metres=[null,[2.04,1.17],[1.97,1.19],[2.23,1.28],[1.99,1.17],
      [2.02,1.42],[1.94,1.21],[2.18,1.27],[1.96,1.18]];
    const file=region=>'roofs/'+families[region]+'.webp';
    const fields=new WeakMap();
    function field(region,condition){
      const name=file(region),source=img(name);
      if(!source.ok||!source.im.naturalHeight)return null;
      const column=typeof condition==='number'?condition:conditions.indexOf(condition);
      const size=source.im.naturalHeight;
      const image=cut(name,Math.max(0,column)*size,0,size,size);
      if(!fields.has(image))fields.set(image,new Map());
      return image;
    }
    function filtered(image,width,height){
      // Reduce each axis independently on steep or foreshortened planes.
      const level=span=>[24,48,96,192].find(size=>size>=span*1.7)||256;
      const w=level(width),h=level(height),key=w+'x'+h;
      if(w===image.width&&h===image.height)return image;
      const variants=fields.get(image);
      if(!variants.has(key)){
        const tile=mk(w,h),context=tile.getContext('2d');
        context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
        context.drawImage(image,0,0,w,h);
        variants.set(key,tile);
      }
      return variants.get(key);
    }
    return {field,filtered,has:image=>fields.has(image),metres:region=>metres[region],
      householdCondition:column=>conditions[[0,1,3,2][column]],file,
      files:families.slice(1).map(name=>'roofs/'+name+'.webp')};
  })();

  let regionalPavingField;
  function regionalRoofField(kind){
    if(kind!=='paving'){
      const family={reed:2,slate:6,iron:5,snow:7,split:1}[kind];
      return BakedRoof.field(family,'maintained');
    }
    // Aldermoot also uses this stone pattern for walkable terraces.
    if(regionalPavingField)return regionalPavingField;
    const size=144,columns=4,rows=5,w=size/columns,h=size/rows;
    const image=mk(size,size),g=image.getContext('2d');
    g.fillStyle='#9b9080';g.fillRect(0,0,size,size);
    for(let row=0;row<rows;row++)for(let col=-1;col<columns;col++){
      const sample=(col+columns)%columns,x=(col+(row%2)*.5)*w,y=row*h;
      const variance=Math.round((hash(sample,row,311)-.53)*30);
      const paint=(shift,alpha)=>'rgba('+[163,151,130].map(v=>v+variance+shift).join(',')+','+alpha+')';
      g.fillStyle=paint(0,1);g.fillRect(x+.65,y+.55,w-1.3,h-1.1);
      g.fillStyle=paint(-24,.57);g.fillRect(x+.65,y+h-2.85,w-1.3,2.3);
      g.fillStyle=paint(21,.36);g.fillRect(x+1,y+1.1,w-2.2,1.45);
    }
    return regionalPavingField=image;
  }

  function regionalClipRoofFace(face,distance){
    const result=[];
    for(let i=0;i<face.length;i++){
      const a=face[i],b=face[(i+1)%face.length],da=distance(a),db=distance(b);
      if(da>=0)result.push(a);
      if((da>=0)!==(db>=0))result.push(regionalMix(a,b,da/(da-db)));
    }
    return result;
  }
  function regionalClipGable(g,faces,mapped,a,normal,box){
    const [left,top,right,bottom]=box;
    const ahead=p=>(p[0]-a[0])*normal[0]+(p[1]-a[1])*normal[1]-.015;
    for(const face of faces){
      const near=regionalClipRoofFace(face,ahead);
      if(near.length<3)continue;
      const points=near.map(([x,y])=>mapped(x,y));
      if(points.every(p=>p[0]<=left)||points.every(p=>p[0]>=right)||
        points.every(p=>p[1]<=top)||points.every(p=>p[1]>=bottom))continue;
      g.beginPath();g.rect(left,top,right-left,bottom-top);regionalPath(g,points);g.clip('evenodd');
    }
  }
  function regionalRoof(g,pr,b,shape,z,profile=1){
    const [wall,baseRoof,pitch]=regionalMaterial[b.r];
    const oldTown=b.r===8&&(b.regionalTrade||b.slot==='house'||b.slot==='cottage'||b.slot==='shop');
    const condition=hash(b.x,b.y,b.r+16);
    const weather=RoofWeather.plan(b.r,b.x,b.y,{historic:!!oldTown});
    const roof=baseRoof,im=BakedRoof.field(b.r,weather.condition),[fieldWidth,fieldDepth]=BakedRoof.metres(b.r);
    const phase=hash(b.x,b.y,913+b.r)*.77;
    const fascia=architecturePiece(b.r,'eave_front'),round=b.slot==='dojo'&&shape.points;
    const {w,h}=b;
    if(round){
      const points=shape.points;
      // The outer ring follows the surveyed drum. A setback second ring leaves
      // a visible lower eave even where the axial projection foreshortens it.
      const center=[w*.5,points.reduce((total,p)=>total+p[1],0)/points.length];
      const crowns=[null,null,[.79,.52,.31],[.88,.64,.29],[.81,.57,.51],[.90,.85,.42],[.77,.73,.42],[.90,.50,.26],[.83,.61,.29]];
      const tiers=crowns[b.r]||crowns[2],rise=b.r===7?2.8:b.r===3?1.58:2.17;
      const rings=[[1.04,z],...tiers.map((f,i)=>[f,z+rise*(i+1)/4]),[.03,z+rise]];
      const point=(p,j)=>{
        const wear=hash(b.x+p[0]*100,b.y+p[1]*100,1761)-.5;
        return [...regionalMix(center,p,rings[j][0]+wear*.015),rings[j][1]+wear*.058];
      };
      for(let j=0;j<rings.length-1;j++)for(let i=0;i<points.length;i++){
        const next=(i+1)%points.length;
        const corners=[point(points[i],j),point(points[next],j),point(points[next],j+1),point(points[i],j+1)];
        const projected=corners.map(p=>pr(...p));
        const [a,q,,d]=corners,run=Math.hypot(q[0]-a[0],q[1]-a[1])*1.5;
        const slope=Math.hypot((d[0]-a[0])*1.5,(d[1]-a[1])*1.5,d[2]-a[2]);
        g.save();g.beginPath();regionalPath(g,projected);g.clip();
        regionalFace(g,im,projected[0],projected[1],projected[3],roof,
          (points[next][0]-points[i][0])<0?.23:.07,[run/fieldWidth,slope/fieldDepth],
          [phase+i*.19,j*.33]);
        g.restore();
        if(j===0&&(i+b.x)%3===1)RoofWeather.quad(g,pr,corners,weather,{face:i,edge:0,shade:.22,bakedBase:true});
      }
      for(const [i,p] of points.entries()){
        const a=point(p,0),e=point(points[(i+1)%points.length],0);
        if(e[1]-a[1]<=e[0]-a[0])continue;
        regionalFace(g,fascia,pr(...a),pr(...e),pr(a[0],a[1],a[2]-.16),roof,.17);
        harbourLine(g,[pr(a[0],a[1],a[2]-.14),pr(e[0],e[1],e[2]-.14)],'#453b36a8',.62);
      }
      return;
    }
    const alongY=h>w,span=alongY?w:h,length=alongY?h:w;
    const profiles=[null,[[0,0],[.5,1],[1,0]],
      [[0,0],[.22,.34],[.50,1],[.78,.34],[1,0]],[[0,0],[.36,1],[1,0]],
      [[0,0],[.29,.76],[.71,.76],[1,0]],[[0,0],[.23,.27],[.25,.82],[.70,1],[.72,.43],[1,0]],
      [[0,0],[.26,.40],[.29,.65],[.72,1],[1,0]],[[0,0],[.18,.45],[.50,1],[.82,.45],[1,0]],
      [[0,0],[.22,.77],[.78,.77],[1,0]]];
    const profileVariant=hash(b.x,b.y,b.r*9);
    const section=b.slot==='casino'?[[0,0],[.22,.67],[.45,1],[.55,1],[.78,.67],[1,0]]:
      b.r===8&&b.regionalTrade&&profileVariant>.54?[[0,0],[.64,1],[1,0]]:profiles[b.r];
    const rise=Math.min(2.8,span*pitch*.56)*profile*(.93+profileVariant*.19);
    const p=(u,v,e)=>alongY?pr(v,u,e):pr(u,v,e);
    const t=v=>{
      const u=Math.max(0,Math.min(1,v/span)),i=section.findIndex(([n])=>n>=u);
      if(i<1)return z;
      const [a,lo]=section[i-1],[b,hi]=section[i];
      return z+rise*(lo+(hi-lo)*(u-a)/(b-a));
    };
    const mapped=(x,y)=>pr(x,y,t(alongY?x:y));
    const cuts=(lo,hi)=>[lo,...section.map(([v])=>v*span).filter(v=>v>lo&&v<hi),hi];
    const faces=[];
    if(shape.points){
      const axis=alongY?0:1;
      for(let i=1;i<section.length;i++){
        const lo=section[i-1][0]*span,hi=section[i][0]*span;
        const clipped=regionalClipRoofFace(regionalClipRoofFace(shape.points,p=>p[axis]-lo),p=>hi-p[axis]);
        if(clipped.length>=3)faces.push(clipped);
      }
    }
    else for(let y=0;y<h;y++)for(let x=0;x<w;){
      if(shape.floor&&!shape.floor[y*w+x]){x++;continue;}
      const left=x++;
      while(x<w&&(!shape.floor||shape.floor[y*w+x]))x++;
      const marks=alongY?cuts(left,x):[left,x],rows=alongY?[y,y+1]:cuts(y,y+1);
      for(let i=1;i<marks.length;i++)for(let j=1;j<rows.length;j++){
        const a=marks[i-1],c=marks[i],f=rows[j-1],q=rows[j];
        faces.push([[a,f],[c,f],[c,q],[a,q]]);
      }
    }
    g.save();g.beginPath();
    for(const face of faces)regionalPath(g,face.map(([x,y])=>mapped(x,y)));
    g.clip();
    const hearth=['house','cottage','work','healer','tavern'].includes(b.slot)?
      [[Math.floor(w*.62)+.17,Math.floor(h*.37)+.11]]:[];
    const exhaust=b.r===5&&b.slot==='civic'?[[2,2],[4.4,2.8]]:hearth.filter(([x,y])=>
      !shape.floor||!!shape.floor[Math.floor(y)*w+Math.floor(x)]);
    let developed=0;
    for(let i=1;i<section.length;i++){
      const [a,lo]=section[i-1],[c,hi]=section[i],u=a*span,v=c*span;
      const low=z+lo*rise,high=z+hi*rise,strip=v-u;
      const shade=hi>lo?-.13:hi<lo?.25:.11;
      const material=strip<.55&&Math.abs(hi-lo)>.18?architecturePiece(b.r,'upper_plain'):im;
      const slope=Math.hypot(strip,(high-low)/TallyportPlan.tileMetres);
      regionalFace(g,material,p(0,u,low),p(length,u,low),p(0,v,high),roof,shade,
        [length*1.5/fieldWidth,slope*1.5/fieldDepth],[phase,developed*1.5/fieldDepth]);
      developed+=slope;
      const smoke=exhaust.map(([x,y])=>alongY?[y,x-u]:[x,y-u]).filter(([,v])=>v>=0&&v<strip);
      RoofWeather.paint(g,(x,y,lift=0)=>p(x,u+y,t(u+y)+lift),length,strip,weather,
        {face:i,edge:Number(hi<=lo),shade,smoke,shelter:u===0||v===span,bakedBase:true});
    }
    // A concave eave turns uphill into a valley. Keep its shadow in the
    // same roof surface and let the footprint clip the tapered end.
    for(const edge of shape.bays){
      const next=shape.bays.find(other=>Math.hypot(edge.b[0]-other.a[0],edge.b[1]-other.a[1])<.0001);
      if(!next||edge.normal[0]*next.normal[1]-edge.normal[1]*next.normal[0]>=-.25)continue;
      const [x,y]=edge.b,across=alongY?x:y;
      const along=alongY?y:x,mid=span*.5;
      const end=across+(mid-across)*.7;
      if(Math.abs(end-across)<.32)continue;
      harbourFill(g,[p(along-.17,across,t(across)+.013),p(along+.17,across,t(across)+.013),
        p(along+.04,end,t(end)+.013)],'#302d2b48');
      if((b.r===2||b.r===7)&&hash(b.x+x,b.y+y,77)<.6){
        const sign=Math.sign(end-across);
        RoofWeather.paint(g,(u,v,lift=0)=>p(along+v-.14,across+u*sign,t(across+u*sign)+lift),
          Math.abs(end-across),.28,weather,{face:10+Math.floor((x+y)*3),edge:1,shade:.25,bakedBase:true});
      }
    }
    if(b.r===7&&length>3&&hash(b.x,b.y,78)>.26){
      const ridge=section.reduce((high,knot)=>knot[1]>high[1]?knot:high)[0]*span;
      RoofWeather.paint(g,(x,y,lift=0)=>p(x,ridge+y-.12,t(ridge+y-.12)+lift),
        length,.26,weather,{face:39,edge:0,shade:.30,bakedBase:true});
    }
    g.restore();
    regionalRidge(g,p,length,span*.5,t(span*.5),roof,condition,(u,v)=>{
      const x=Math.floor(alongY?v:u),y=Math.floor(alongY?u:v);
      return !shape.floor||!!shape.floor[y*w+x];
    });
    for(const {a,b:e,front,normal} of shape.bays){
      if(!front)continue;
      const ax=alongY?0:1;
      const between=section.map(([v])=>(v*span-a[ax])/(e[ax]-a[ax])).filter(v=>v>0&&v<1).sort((a,b)=>a-b);
      const lip=[a,...between.map(v=>regionalMix(a,e,v)),e];
      const outline=[pr(...a,z-.35),...lip.map(v=>mapped(...v)),pr(...e,z-.35)];
      const xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
      g.save();
      regionalClipGable(g,faces,mapped,a,normal,[Math.min(...xs)-4,Math.min(...ys)-4,
        Math.max(...xs)+4,Math.max(...ys)+4]);
      g.save();g.beginPath();regionalPath(g,[pr(...a,z-.14),...lip.map(v=>mapped(...v)),pr(...e,z-.14)]);g.clip();
      regionalWall(g,pr,architecturePiece(b.r,'upper_plain'),a,e,z-.14,z+rise+.05,wall,normal[0]>.35?.29:.14);
      g.restore();
      const shared=b.partySeams?.some(([x,y])=>Math.abs(b.x+a[0]-x)<.025&&
        Math.abs(b.x+e[0]-x)<.025&&b.y+Math.min(a[1],e[1])<y+1&&b.y+Math.max(a[1],e[1])>y);
      const returnAt=v=>{
        const lip=shared?.025:.145+.050*hash(b.x+v[0]*100,b.y+v[1]*100,1776);
        return [v[0]+normal[0]*lip,v[1]+normal[1]*lip];
      };
      regionalWall(g,pr,null,a,e,z-.31,z-.07,roof,.57);
      regionalWall(g,pr,fascia,returnAt(a),returnAt(e),z-.15,z+.045,roof,.17);
      regionalContinuousWall(g,pr,fascia,returnAt(a),returnAt(e),z-.13,z+.026,roof,.12,1.7,.21);
      for(let i=1;i<lip.length;i++){
        const p=lip[i-1],q=lip[i],left=returnAt(p),right=returnAt(q);
        const u=t(alongY?p[0]:p[1])+.022,v=t(alongY?q[0]:q[1])+.022;
        regionalFace(g,im,pr(...p,u),pr(...q,v),pr(...left,u-.026),roof,.13,
          [Math.hypot(q[0]-p[0],q[1]-p[1])*1.5/fieldWidth,.20],[phase+p[0]+p[1],0]);
        regionalFace(g,fascia,pr(...left,u-.026),pr(...right,v-.026),pr(...left,u-.146),roof,.24);
      }
      RoofWeather.eave?.(g,pr,returnAt(a),returnAt(e),z+.027,weather,
        {face:Math.floor(a[0]*3+a[1]*7),shade:.19,wet:b.r===2,bakedBase:true});
      g.restore();
    }
    if(b.r===5&&b.slot==='civic'){
      const glow=architecturePiece(b.r,'cornice');
      for(const [x,y] of [[2,2],[4.4,2.8]]){
        const base=t(alongY?x:y),up=base+2.1+(x<3?.35:0);
        regionalBox(g,pr,architecturePiece(5,'foundation'),x,y,.71,.78,base-.3,up,'#554238');
        regionalBox(g,pr,glow,x-.09,y-.09,.89,.96,up-.21,up-.08,'#4b3d35');
        regionalCap(g,pr,null,x+.08,y+.08,.55,.61,up+.003,'#332523');
      }
      for(let j=1;j<5;j++){
        const v=.25*span,u=length*(.10+j*.12),a=p(u,v,t(v)+.075),q=p(u+.5,v,t(v)+.075),c=p(u,v,t(v)-.17);
        regionalFace(g,null,a,q,c,'#ca934c',.12);
      }
    }
    if(['house','cottage','work','healer','tavern'].includes(b.slot)){
      const x=Math.floor(w*.62)+.17,y=Math.floor(h*.37)+.11;
      if(!shape.floor||shape.floor[Math.floor(y)*w+Math.floor(x)]){
        const pitchZ=t(alongY?x:y);
        regionalBox(g,pr,architecturePiece(b.r,'foundation'),x,y,.48,.52,pitchZ-.22,pitchZ+.96,wall);
        regionalBox(g,pr,fascia,x-.07,y-.07,.62,.66,pitchZ+.92,pitchZ+1.07,roof);
      }
    }
  }
  function regionalRidge(g,project,length,across,height,roof,condition,hasRoof){
    if(length<1)return;
    const width=.115,top=height+.10,pitch=.29,stone=condition<.25?'#ad9c81':'#897d69';
    for(let start=0;start<length;start+=pitch){
      const end=Math.min(length,start+pitch),u=start+.009,v=end-.012;
      if(v<=u||!hasRoof((u+v)*.5,across))continue;
      const line=(x,z)=>[project(u,x,z),project(v,x,z)];
      const near=line(across+width,height+.01),far=line(across-width,height+.01),crown=line(across,top);
      harbourFill(g,[...far,crown[1],crown[0]],stone);
      harbourFill(g,[...crown,near[1],near[0]],roof);
      harbourLine(g,crown,'#e6cdb080',.56);
    }
  }

  function regionalDoor(b,bay,project,z,top,list,hits,inside,shape,order=key=>key){
    const {a,b:e,normal,length,door}=bay, trim=bay.surveyed?.065:.16;
    const lo=regionalMix(a,e,trim),hi=regionalMix(a,e,1-trim);
    const p=(v,height)=>project(b.x+v[0],b.y+v[1],height);
    const depth=b.x+b.y+lo[0]+lo[1]+(hi[0]+hi[1]-lo[0]-lo[1])*.5+.018;
    const orderDoor=delta=>order(depth+delta,a[0]-a[1],e[0]-e[1]);
    const key=orderDoor(0);
    const cut=inside&&bay.front;
    const head=cut?top-.04:Math.min(top-.20,z+2.05)-.11;
    const polygon=[p(lo,head),p(hi,head),p(hi,z),p(lo,z)];
    const t=b.doorMotion?.[b.plan.doors.indexOf(door)]?.amount||0;
    const pivot=normal[1]>0||normal[0]<0?hi:lo,end=pivot===lo?hi:lo;
    const rotate=Math.sin(t*Math.PI*.48)*(1-trim*2)*length,width=Math.cos(t*Math.PI*.48);
    const tip=[pivot[0]+(end[0]-pivot[0])*width-normal[0]*rotate,pivot[1]+(end[1]-pivot[1])*width-normal[1]*rotate];
    const points=[p(pivot,head),p(tip,head),p(tip,z),p(pivot,z)];
    const local=(x,y,h)=>project(b.x+x,b.y+y,h);
    const paint=g=>{
      const wood=architecturePiece(b.r,'door');
      // The open leaf stays behind the fixed jamb plane.
      g.save();g.beginPath();
      if(!cut&&t>.1){regionalPath(g,polygon);g.clip();}
      regionalFace(g,wood,points[0],points[1],points[3],'#604832',normal[0]>.35?.23:.07);
      if(!cut)TallyportArchitecture.doorLatch(g,local,pivot,tip,z);
      g.restore();
      if(!cut)TallyportArchitecture.innerDoorTrim(g,polygon);
    };
    const hit={polygon,index:b.plan.doors.indexOf(door),planId:b.plan.id};
    hits.push(hit);
    regionalAdd(list,b,orderDoor(.003),g=>TallyportArchitecture.thresholdFrame(g,(x,y,h)=>local(x,y,z+h),lo,hi,head-z,normal,cut?null:tallyView.focus,key,b.r),
      [...points,...polygon]);
    if(t>.08&&!inside){
      const view=townWindowDraw(b,'door'+hit.index,local,{a:lo,e:hi,sill:z,head},
        ()=>regionalRoomLayers(b,shape,local,z));
      regionalAdd(list,b,orderDoor(-.014),view.paint,view.polygon);
    }
    regionalAdd(list,b,key,paint,[...points,...polygon],!cut,null,polygon,inside);
  }
  function regionalAdd(list,b,key,paint,points,canReveal=false,cacheId=null,opening=null,occupied=false){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const box=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
    if(box[2]<-8||box[0]>vw+8||box[3]<-8||box[1]>vh+8)return;
    if(cacheId!==null)paint=regionalSurfacePaint(b,cacheId,box,paint);
    const focus=tallyView.focus,cutaway=canReveal&&regionalOccupiedSightline(b,box,key);
    const obscures=!cutaway&&canReveal&&focus&&key>focus.depth&&(
      (focus.x+4>=box[0]&&focus.x-4<=box[2]&&focus.y+13>=box[1]&&focus.y-13<=box[3])||
      (occupied&&opening&&TallyportArchitecture.doorWithinReveal(opening,focus))
    );
    const item=[key,null,cutaway?g=>{
      g.save();g.clip(cutaway,'evenodd');paint(g);g.restore();
    }:obscures?g=>{
      TallyportArchitecture.reveal(g,paint,focus,box);
      if(opening&&!revealedVenue())TallyportArchitecture.innerDoorTrim(g,opening,focus);
    }:paint];
    item.tallyFacade=b;item.tallyBox=box;
    list.push(item);
    return item;
  }
  function regionalCacheStats(){
    return {bytes:regionalBytes,budgetBytes:regionalBudget,roofs:regionalShells,builds:regionalRoofBuilds,
      surfaces:regionalSurfaceBytes,surfaceBudget:regionalRetention,surfaceBuilds:regionalSurfaceBuilds,
      floor:(b,level=0)=>(regionalSurfaceOwners.get(b)?.get('floor:'+level+':flat')||
        regionalSurfaceOwners.get(b)?.get('floor:'+level+':open'))?.image,
      architectWorkwall:b=>['architect-worktop','architect-plan-board']
        .every(id=>regionalSurfaceOwners.get(b)?.get(id)?.image.width>0)};
  }
  function regionalRoofColumns(image,left,top,edges,scale,pixels){
    // Keep the material in one raster. Each strip uses the front edge at
    // its projected X, even where the outline turns into a court or setback.
    const front=edges.filter(({a,b})=>(b[1]-a[1])>(b[0]-a[0])).map(({a,b})=>[
      T*(a[0]-a[1]),T*(b[0]-b[1]),a[0]+a[1],b[0]+b[1]
    ]);
    const strips=[];
    const stride=8*scale;
    for(let x=0;x<image.width;x+=stride){
      const right=Math.min(image.width,x+stride);
      let low=image.height,high=0,first=right,last=x;
      for(let row=0;row<image.height;row++)for(let col=x;col<right;col++){
        if(!pixels[(row*image.width+col)*4+3])continue;
        low=Math.min(low,row);high=row+1;first=Math.min(first,col);last=Math.max(last,col+1);
      }
      if(low>=high)continue;
      const centre=left+(first+last)/(2*scale);
      let depth=-Infinity,nearest=Infinity,fixtures=-Infinity;
      for(const [a,b,start,end] of front){
        const t=Math.max(0,Math.min(1,(centre-a)/(b-a)));
        const distance=Math.abs(centre-(a+(b-a)*t));
        // Exterior wall bays have one depth at their midpoint. The eave
        // covers that bay even at the shallower end of its projected span.
        const edgeDepth=Math.max(start+(end-start)*t,(start+end)*.5);
        if(distance<=.55*T+(last-first)/(2*scale))fixtures=Math.max(fixtures,(start+end)*.5);
        if(distance<nearest-1e-6){depth=edgeDepth;nearest=distance;}
        else if(distance<=nearest+1e-6)depth=Math.max(depth,edgeDepth);
      }
      strips.push({x,right,low,high,depth:Math.max(depth,fixtures),
        box:[left+x/scale,top+low/scale,left+right/scale,top+high/scale]});
    }
    return strips;
  }
  function regionalShoulderEdges(floor,w,h){
    const edges=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(!floor[y*w+x])continue;
      if(x+1===w||!floor[y*w+x+1])edges.push({a:[x+1,y],b:[x+1,y+1]});
      if(y+1===h||!floor[(y+1)*w+x])edges.push({a:[x+1,y+1],b:[x,y+1]});
    }
    return edges;
  }
  // The painted shell shares roof storage, column sorting and the existing
  // reveal mask. A miss uses the same usable room until decode completes.
  function regionalPainting(b,shape,pr,z,id,eaves){
    const cached=regionalShells.get(b);
    const snow=RoofWeather.snowLevel(b.r);
    const deposit=snow&&RoofWeather.ready()?snow:0;
    if(cached?.painted&&cached.deposit===deposit){
      regionalShells.delete(b);regionalShells.set(b,cached);
      return cached;
    }
    const [x,y]=pr(0,0,z),left=id===19?-86:-b.h*T-8;
    if(x+left>vw+8||x+b.w*T<-16||y+(b.w+b.h)*T/2<-8||y-240>vh+8)return null;
    const source=TallyportArchitecture.painting(id,true);
    if(!source)return cached?.painted?cached:null;
    const width=source.width/2,height=source.height/2;
    const scale=width>550?1:regionalRoofScale;
    const top=id===19?-118:(b.w+b.h)*T/2+8-height;
    const image=mk(Math.round(width*scale),Math.round(height*scale));
    const g=image.getContext('2d',{willReadFrequently:true});
    g.drawImage(source,0,0,image.width,image.height);
    if(deposit){
      g.scale(scale,scale);
      RoofWeather.paintedSnow(g,(u,v,h)=>[T*(u-v)-left,T*(u+v)/2-h*TALLY_METRE-top],b,eaves,b.r);
    }
    const pixels=g.getImageData(0,0,image.width,image.height).data;
    const columns=regionalRoofColumns(image,left,top,shape.bays,scale,pixels);
    const opacity=buildingOpacity(pixels);
    const bytes=pixels.byteLength+columns.length*64+opacity.byteLength;
    const item={image,left,top,scale,columns,opacity,bytes,hit:null,painted:true,deposit};
    if(cached){regionalShells.delete(b);regionalBytes-=cached.bytes;}
    regionalRoofBounds.delete(b);
    regionalRoofBuilds++;
    retainRegionalRoof(b,item);
    return item;
  }
  function retainRegionalRoof(b,item){
    if(item.bytes>regionalBudget)return;
    while(regionalBytes+item.bytes>regionalBudget&&regionalShells.size){
      const [old,value]=regionalShells.entries().next().value;
      regionalBytes-=value.bytes;regionalShells.delete(old);
    }
    regionalShells.set(b,item);regionalBytes+=item.bytes;
  }
  function regionalCachedRoof(b,shape,pr,height,shoulder){
    // These rasters use the region's roof and architecture atlases plus deposits.
    const architecture = ArchitectureArt.at['architecture_'+b.r+'_eave_front']?.f;
    const version = Number(!!IMG[BakedRoof.file(b.r)]?.ok) +
      2 * Number(!!IMG[architecture]?.ok) + 4 * Number(RoofWeather.ready()) + 8 * RoofWeather.snowLevel(b.r);
    const cached = regionalShells.get(b);
    if(cached && cached.version!==version){
      regionalShells.delete(b);
      regionalBytes-=cached.bytes;
    }
    const origin=pr(0,0),rise=TALLY_METRE;
    const local=(x,y,z=0)=>[T*(x-y),T*(x+y)/2-rise*z];
    if(!regionalShells.has(b)){
      regionalRoofBuilds++;
      const scale=regionalRoofScale;
      const left=-b.h*T-5,w=(b.w+b.h)*T+10;
      const raster=(z,high,edges,paint)=>{
        const top=Math.floor(-(z+high)*rise)-4,h=Math.ceil((b.w+b.h)*T/2-z*rise)-top+8;
        const image=mk(Math.ceil(w*scale),Math.ceil(h*scale)),g=image.getContext('2d',{willReadFrequently:true});
        g.scale(scale,scale);g.translate(-left,-top);
        paint(g);
        const pixels=g.getImageData(0,0,image.width,image.height).data;
        return {image,left,top,scale,opacity:buildingOpacity(pixels),
          columns:regionalRoofColumns(image,left,top,edges,scale,pixels)};
      };
      const drum=b.slot==='dojo'&&shape.points;
      const center=drum&&[b.w*.5,shape.points.reduce((sum,p)=>sum+p[1],0)/shape.points.length];
      const edges=drum?shape.points.map((a,i)=>({
        a:regionalMix(center,a,1.04),b:regionalMix(center,shape.points[(i+1)%shape.points.length],1.04),
      })):shape.bays;
      const roof=raster(height,b.r===5&&b.slot==='civic'?5.25:4.25,edges,g=>regionalRoof(g,local,b,shape,height));
      let lower=null;
      if(shoulder){
        const {floor,z}=shoulder,weather=RoofWeather.plan(b.r,b.x,b.y);
        const art=BakedRoof.field(b.r,weather.condition),[width,depth]=BakedRoof.metres(b.r);
        lower=raster(z,0,regionalShoulderEdges(floor,b.w,b.h),g=>{
          g.beginPath();regionalArea(g,local,floor,b.w,b.h,z);g.clip();
          regionalCap(g,local,art,0,0,b.w,b.h,z,regionalMaterial[b.r][1],.14,[b.w*1.5/width,b.h*1.5/depth]);
          RoofWeather.paint(g,(x,y,lift=0)=>local(x,y,z+lift),b.w,b.h,weather,
            {face:11,shade:.2,bakedBase:true});
        });
      }
      const bytes=[roof,lower].reduce((sum,i)=>sum+(i?i.image.width*i.image.height*4+i.columns.length*64+i.opacity.byteLength:0),0);
      const boxes=[...roof.columns,...(lower?.columns||[])].map(s=>s.box);
      if(boxes.length)regionalRoofBounds.set(b,[
        Math.min(...boxes.map(p=>p[0])),Math.min(...boxes.map(p=>p[1])),
        Math.max(...boxes.map(p=>p[2])),Math.max(...boxes.map(p=>p[3])),
      ]);
      const result={...roof,lower,bytes,version,hit:null};
      if(bytes>regionalBudget)return {origin,item:result};
      retainRegionalRoof(b,result);
    }
    const item=regionalShells.get(b);regionalShells.delete(b);regionalShells.set(b,item);
    return {origin,item};
  }
  const regionalRoofMasks=[];
  let regionalRoofMaskIndex=0;
  function regionalRoofFrame(){
    regionalRoofMasks.length=regionalRoofMaskIndex;
    regionalRoofMaskIndex=0;
  }
  function regionalRoofMask(raster,focus,x,y,depth,b){
    // Bring back the pavement leading up to the player's feet on the far
    // side of a roof. Keep the widest part of the feather at the player.
    const scale=raster.scale,direction=Number(P.fy<b.y)-Number(P.fx<b.x);
    const reach=focus.r*.80,wide=direction?1.45:1,side=.62*focus.r*direction;
    const range=raster.columns.filter(s=>s.depth+.025>depth&&s.right/scale>x+side-focus.r*wide&&s.x/scale<x+side+focus.r*wide&&
      s.high/scale>y-focus.r-reach&&s.low/scale<y+focus.r);
    if(!range.length)return null;
    const left=range[0].x,right=range[range.length-1].right;
    const top=Math.min(...range.map(s=>s.low)),bottom=Math.max(...range.map(s=>s.high));
    const w=right-left,h=bottom-top,i=regionalRoofMaskIndex++;
    const entry=regionalRoofMasks[i]??(regionalRoofMasks[i]={image:mk(w,h)});
    const key=[left,top,w,h,x,y,side,focus.r,focus.transparency].join('/');
    const mask=entry.image;
    if(entry.roof!==raster.image||entry.key!==key){
      if(mask.width!==w)mask.width=w;
      if(mask.height!==h)mask.height=h;
      const g=mask.getContext('2d'),cx=(x+side)*scale-left,cy=y*scale-top,r=focus.r*scale;
      g.clearRect(0,0,w,h);
      g.drawImage(raster.image,left,top,w,h,0,0,w,h);
      const height=1+reach/(2*focus.r),centre=(cy-reach*scale/2)/height;
      g.save();g.scale(wide,height);
      const brush=g.createRadialGradient(cx/wide,centre,r*.72,cx/wide,centre,r);
      brush.addColorStop(0,'rgba(0,0,0,'+focus.transparency+')');
      brush.addColorStop(1,'transparent');
      g.globalCompositeOperation='destination-out';g.fillStyle=brush;g.fillRect(0,0,w/wide,h/height);
      g.restore();
      entry.roof=raster.image;entry.key=key;
    }
    return {image:mask,range:new Set(range),left,top};
  }
  function regionalRoofLayers(list,b,origin,raster,order=null){
    const {image,columns,left,top,scale}=raster;
    const [ox,oy]=origin,base=b.x+b.y;
    const screen=[ox+left,oy+top,ox+left+image.width/scale,oy+top+image.height/scale];
    const occupied=regionalOccupiedSightline(b,screen,base+b.w+b.h);
    // The room silhouette already clears the player. Keep the roof outside it solid.
    const focus=occupied?null:tallyView.focus;
    const x=focus?.x-ox-left,y=focus?.y-oy-top,depth=focus?.depth-base;
    const hitKey=focus&&[Math.floor(x*scale),Math.floor(y*scale),depth].join('/');
    if(hitKey&&raster.hit?.key!==hitKey){
      let hit=false;
      for(const strip of columns){
        if(strip.depth+.025<=depth||strip.right/scale<x-4||strip.x/scale>x+4||
          strip.high/scale<y-12||strip.low/scale>y+13)continue;
        const x0=Math.max(strip.x,Math.floor((x-4)*scale)),x1=Math.min(strip.right,Math.ceil((x+4)*scale));
        const y0=Math.max(strip.low,Math.floor((y-12)*scale)),y1=Math.min(strip.high,Math.ceil((y+13)*scale));
        if(x0>=x1||y0>=y1)continue;
        for(let row=y0;row<y1&&!hit;row++){
          for(let col=x0;col<x1;col++){
            if(buildingOpaqueAt(raster.opacity,row*image.width+col)){hit=true;break;}
          }
        }
        if(hit)break;
      }
      raster.hit={key:hitKey,hit};
    }
    const mask=focus&&raster.hit?.hit?regionalRoofMask(raster,focus,x,y,depth,b):null;
    for(const strip of columns){
      const [l,t,r,d]=strip.box,box=[ox+l,oy+t,ox+r,oy+d];
      if(box[2]<0||box[0]>vw||box[3]<0||box[1]>vh)continue;
      const key=order?order(base+strip.depth-.042,l/T,r/T):base+strip.depth+.025;
      const cutaway=occupied&&regionalOccupiedSightline(b,box,key);
      const faded=mask?.range.has(strip);
      const source=faded?mask.image:image;
      const sx=faded?strip.x-mask.left:strip.x,sy=faded?strip.low-mask.top:strip.low;
      const paint=g=>{
        // Abut at device pixels so adjacent slices cannot leave cracks or
        // double-blend a column as the camera moves.
        const screen=g.canvas===cx.canvas;
        const x=screen?layerPixel(box[0]):box[0],end=screen?layerPixel(box[2]):box[2];
        if(end<=x)return;
        if(cutaway){g.save();g.clip(cutaway,'evenodd');}
        g.drawImage(source,sx,sy,strip.right-strip.x,strip.high-strip.low,x,box[1],end-x,box[3]-box[1]);
        if(cutaway)g.restore();
      };
      const item=[key,null,paint];
      item.tallyFacade=b;item.tallyBox=box;
      list.push(item);
    }
  }
  function regionalOccupiedSightline(neighbour,box,key){
    // Freestanding city walls have no building owner.
    if(!neighbour)return null;
    if(tallyView.occupiedSightline===undefined){
      tallyView.occupiedSightline=null;
      const cell=P.y*map.w+P.x;
      const level=revealedVenue();
      const building=map===world&&(level?.building||map.venueRoofs?.get(cell)||map.landmarkCells?.get(cell));
      if(building?.enter&&!building.home&&!building.measured&&buildingContainsPlayer(building,false)){
        const room=level?.building===building?venueRoom(level).blds[0]:building;
        const shape=regionalShape(room);
        const points=shape.points||shape.bays.flatMap(bay=>[bay.a,bay.b]);
        const z=(building.regionalRise||0)+tallyElevation(level);
        const corners=points.flatMap(([x,y])=>[z,z+regionalHeight(building)].map(h=>
          tallyView.project(building.x+x,building.y+y,h))).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const half=points=>{
          const kept=[];
          for(const p of points){
            while(kept.length>1){
              const a=kept.at(-2),b=kept.at(-1);
              if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
              kept.pop();
            }
            kept.push(p);
          }
          return kept.slice(0,-1);
        };
        const outline=[...half(corners),...half(corners.reverse())];
        if(outline.length>=3){
          const [xs,ys]=[outline.map(p=>p[0]),outline.map(p=>p[1])];
          const outside=new Path2D();
          outside.rect(0,0,vw,vh);
          regionalPath(outside,outline);
          tallyView.occupiedSightline={building,outside,
            bounds:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]};
        }
      }
    }
    const sight=tallyView.occupiedSightline;
    if(!sight||sight.building===neighbour||sight.building.r!==neighbour.r)return null;
    const {building,bounds,outside}=sight;
    if(key<building.x+building.y-.30||box[2]<=bounds[0]||box[0]>=bounds[2]||
      box[3]<=bounds[1]||box[1]>=bounds[3])return null;
    return outside;
  }
  function regionalHeight(b){
    if(b.regionalDesign)return b.regionalDesign.eave;
    return ['palace','civic','dojo','casino'].includes(b.slot)?2.7:
      ['warehouse','work'].includes(b.slot)||b.stalls?3:2.4;
  }
  function regionalGalleryFrontage(b,list,pr,base,z){
    const shape=regionalShape(b);
    for(const [index,bay] of shape.bays.entries()){
      if(!bay.front)continue;
      const {a,b:e}=bay,mid=regionalMix(a,e,.5);
      const key=b.x+b.y+mid[0]+mid[1];
      // From the gallery the inactive storey must never expose terrain.
      const opening=regionalWindow(b,bay,base,z,index);
      const window=opening&&{...opening,mode:'closed'};
      const bounds=[pr(...a,base),pr(...e,base),pr(...a,z),pr(...e,z),...townShutterBounds(window,pr)];
      regionalAdd(list,b,key-.001,g=>regionalBay(g,pr,b,bay,base,z,index,{window}),bounds,
        false,'gallery-base:'+index);
      if(bay.door)regionalDoor(b,bay,tallyView.project,base,z,list,[],false,shape);
    }
  }
  function regionalBuilding(b,list){
    const active=revealedVenue(),inside=!!b.enter&&(buildingContainsPlayer(b)||active?.building===b);
    const level=active?.building===b?active:null,room=level?venueRoom(level).blds[0]:b;
    const shape=regionalShape(room),base=b.regionalRise||0,z=base+tallyElevation(level),height=regionalHeight(b);
    const pr=(x,y,h=0)=>tallyView.project(b.x+x,b.y+y,h);
    const min=b.x+b.y-.30;
    const order=MeasuredFloor.facadeOrder(b,shape.bays,inside?null:{x:P.fx+.5,y:P.fy+.5});
    const points=(shape.points||[[0,0],[b.w,0],[b.w,b.h],[0,b.h]]);
    const venue=b.plan&&world.venues?.get(b.plan.id);
    const broken=b.ruralSite?.pk==='ruin'&&!level;
    const deck=b.ruralSite?.pk==='tower';
    const upper=!!(venue?.floor>0)||!!b.storeyLift;
    const upperRoom=!inside&&venue?.floor>0?venueRoom(venue).blds[0]:null;
    const setback=upperRoom&&b.regionalUpper?regionalShape(upperRoom):null;
    const top=z+height+(!inside&&upper?height+.25:0);
    const near=b.enter&&Math.hypot(Math.max(b.x-P.fx,0,P.fx-b.x-b.w),Math.max(b.y-P.fy,0,P.fy-b.y-b.h))<3;
    const well=level&&venueRoom(level).galleryWell;
    const opening=inside&&venue&&(venue.floor<0&&!level||venue.floor>0&&level)?
      regionalStairOpening(b,venue):null;
    if(b.r===2&&base>0&&!level){
      const timber=architecturePiece(b.r,'post_inner');
      for(const bay of shape.bays.filter(bay=>bay.front)){
        const [x,y]=regionalMix(bay.a,bay.b,.48);
        regionalAdd(list,b,b.x+b.y+x+y-.018,g=>{
          regionalWall(g,pr,timber,bay.a,bay.b,base-.19,base,regionalMaterial[b.r][0],.22);
          if(!bay.door){
            const foot=regionalCellGrade(map,b.x+x+bay.normal[0]-.5,b.y+y+bay.normal[1]-.5);
            const lo=foot>0?Math.min(base-.22,foot):-.28;
            regionalBox(g,pr,timber,x-.14,y-.14,.15,.15,lo,base,'#67503d');
          }
        },[pr(...bay.a,-.3),pr(...bay.b,base)],true);
      }
    }
    if(near||inside)regionalAdd(list,b,min,g=>{
      if(well)regionalGalleryFloor(g,pr,b,room,shape,base,z,well,opening);
      else regionalFloor(g,pr,b,room,shape,z,null,opening);
    },points.map(p=>pr(...p,z)),false,'floor:'+(level?.floor||0)+':'+(opening?'open':'flat'));
    if((well||deck)&&z>base)regionalGalleryFrontage(b,list,pr,base,z);
    venueDoors(b,[],true);
    const sign=!inside&&regionalBuildingSign(b);
    const visual=sign&&regionalSignPanel(b,shape,sign,tallyView.project);
    const doors=[];
    const mounts=inside?regionalInteriorMounts(b,room,shape,z,z+height,level):null;
    const chart=!level&&b.regionChartMount;
    if(inside&&chart)placeMapWallChartTarget(pr,z,chart);
    const file=!inside&&(b.plan?.id==='architect-1'?19:regionalPaintings[b.plan?.id]);
    const painted=file&&regionalPainting(b,shape,pr,z,file,top-z);
    if(painted)regionalRoofLayers(list,b,pr(0,0,z),painted,order);
    for(const [index,bay] of shape.bays.entries()){
      if(!inside&&!bay.front&&!bay.door&&!bay.passage)continue;
      const {a,b:e}=bay, mid=regionalMix(a,e,.5);
      const orderBay=delta=>order(b.x+b.y+mid[0]+mid[1]+delta,a[0]-a[1],e[0]-e[1]);
      const key=orderBay(0);
      const front=bay.front;
      const cut=inside&&(front||bay.court);
      const wallZ=deck&&level ? z+(cut?.28:.76) :
        broken&&!cut&&!bay.door ? z+(.77+hash(b.x,b.y,index)*1.26) :
        z+(inside&&bay.court?CUTAWAY_DIVIDER:roomWallHeight(height,front,inside));
      if(painted){
        if(bay.door)regionalDoor(b,bay,tallyView.project,z,wallZ,list,doors,false,shape,order);
        continue;
      }
      const wallBounds=[a,e].flatMap(p=>[0,.55].flatMap(d=>{
        const x=p[0]+bay.normal[0]*d,y=p[1]+bay.normal[1]*d;
        return [pr(x,y,z-.12),pr(x,y,(cut?wallZ:top)+.14)];
      }));
      const candidate=!inside&&!broken?regionalWindow(b,bay,z,wallZ,index):null;
      const window=candidate&&visual&&townSignCovers(visual,pr,candidate)?null:candidate;
      if(window&&!inside&&wallBounds.some(p=>p[0]>-25&&p[0]<vw+25&&p[1]>-25&&p[1]<vh+25)){
        if(window.mode==='closed')townWindowClosed(b,index,pr,window);
        else{
          const view=townWindowDraw(b,index,pr,window,()=>regionalRoomLayers(b,shape,pr,z));
          regionalAdd(list,b,orderBay(-.006),view.paint,view.polygon);
        }
      }
      const upperWindow=upperRoom&&!deck&&!setback&&!bay.door?regionalUpperWindow(list,b,bay,index,pr,
        upperRoom,venue,base+tallyElevation(venue),top,key):null;
      wallBounds.push(...townShutterBounds(window,pr),...townShutterBounds(upperWindow,pr));
      let passage=null;
      if(bay.passage&&!level&&!cut){
        const lo=regionalMix(a,e,bay.passage),hi=regionalMix(a,e,1-bay.passage);
        const head=Math.min(wallZ-.20,z+2.05);
        passage=[pr(...lo,head),pr(...hi,head),pr(...hi,z),pr(...lo,z)];
      }
      regionalAdd(list,b,key,g=>{
        regionalBay(g,pr,b,bay,z,wallZ,index,{occupied:inside,window,upper:!!level,cut});
        const art=mounts?.get(bay);
        if(art)regionalMountedArt(g,b,pr,bay,z,art);
        if(inside&&chart?.wall===bay)paintMapWallChart(g,pr,z,chart);
        if(b.slot==='palace'&&inside&&!cut&&!window&&!bay.door&&bay.length>.9&&index%5===2)
          councilBanner(g,pr,a,e,bay.normal,z,wallZ);
        if(!inside&&upper&&!setback)regionalBay(g,pr,b,bay,base+height,deck?base+height+.76:top,index,{upper:true,window:upperWindow});
      },wallBounds,!cut&&(front||!!passage),'wall:'+index+':'+(level?.floor||0)+':'+inside+':'+wallZ+':'+(window?.mode||0)+':'+(upperWindow?.mode||0),passage,inside);
      if(bay.door&&!level)regionalDoor(b,bay,tallyView.project,z,wallZ,list,doors,inside,shape,order);
    }
    if(b.home&&!b.home.blueprint){
      // Older deeds use the doorstep action to enter a separate room. Mark that
      // existing doorstep with a closed leaf on the south facade.
      const center=estateDoorOffset(b.home)+.5;
      const lo=[center-.38,b.h],hi=[center+.38,b.h],head=base+1.98;
      const face=[pr(...lo,head),pr(...hi,head),pr(...hi,base),pr(...lo,base)];
      let wallMidpoint=center;
      for(const bay of shape.bays){
        if(bay.normal[1]>.99&&bay.b[0]<=hi[0]&&bay.a[0]>=lo[0]){
          wallMidpoint=Math.max(wallMidpoint,(bay.a[0]+bay.b[0])/2);
        }
      }
      const key=b.x+b.y+wallMidpoint+b.h+.004;
      regionalAdd(list,b,key,g=>{
        regionalFace(g,architecturePiece(b.r,'door'),face[0],face[1],face[3],'#604832',.11);
        TallyportArchitecture.doorLatch(g,pr,hi,lo,base);
        TallyportArchitecture.innerDoorTrim(g,face);
        TallyportArchitecture.thresholdFrame(g,(x,y,h)=>pr(x,y,base+h),lo,hi,head-base,[0,1],null,key,b.r);
      },face,true);
    }
    tallyDoorFaces.push(...doors);
    if(visual&&!inside){
      visual.type=sign.type;visual.types=sign.types;visual.region=b.r;
      tallySignFaces.push({...visual,facade:b,depth:visual.key,doorFaces:doors,serviceId:sign.id});
      regionalAdd(list,b,visual.key,g=>TallyportArchitecture.sign(g,tallyView.project,visual),visual.polygon);
    }
    if(inside){
      regionalPartitions(b,room,shape,pr,z,list,true);
      if(!level)regionalScreens(b,pr,z,list,true);
      regionalFurniture(b,room,z,list,level);
      if(well)regionalWell(b,list,pr,z,well);
      if(venue)regionalStairs(b,venue,list,pr,opening,z);
      return;
    }
    // Broken towers expose the stairwell. Watchtowers have a raised, open deck.
    if(broken||painted)return;
    if(deck){
      const deckZ=base+tallyElevation(venue);
      regionalAdd(list,b,min+.01,g=>regionalFloor(g,pr,b,upperRoom,shape,deckZ,null,regionalStairOpening(b,venue)),
        points.map(p=>pr(...p,deckZ)),false,'watch-deck');
      return;
    }
    if(setback){
      for(const [index,bay] of setback.bays.entries()){
        if(!bay.front)continue;
        const {a,b:e}=bay,mid=regionalMix(a,e,.5);
        const key=b.x+b.y+mid[0]+mid[1]+.04;
        const window=regionalUpperWindow(list,b,bay,index,pr,upperRoom,venue,base+tallyElevation(venue),top,key);
        regionalAdd(list,b,key,g=>regionalBay(g,pr,b,bay,base+height,top,index,{upper:true,window}),
          [pr(...a,base+height),pr(...e,base+height),pr(...a,top),pr(...e,top),...townShutterBounds(window,pr)],
          true,'setback:'+index+':'+(window?.mode||0));
      }
    }
    const shoulder=setback?{floor:shape.floor.map((cell,i)=>cell&&!setback.floor[i]?1:0),z:base+height}:null;
    const [left]=pr(0,b.h),[right]=pr(b.w,0),[,roofTop]=pr(0,0,top+5.3);
    const [,roofBottom]=pr(b.w,b.h,(shoulder?.z??top)-.35);
    if(right<-8||left>vw+8||roofBottom<-8||roofTop>vh+8)return;
    const known=regionalRoofBounds.get(b);
    if(known){
      const [ox,oy]=pr(0,0),[l,t,r,d]=known;
      if(ox+r<-2||ox+l>vw+2||oy+d<-2||oy+t>vh+2)return;
    }
    const {origin,item}=regionalCachedRoof(b,setback||shape,pr,top,shoulder);
    if(item.lower)regionalRoofLayers(list,b,origin,item.lower);
    regionalRoofLayers(list,b,origin,item);
  }
  const regionalSignMounts=new WeakMap();
  function regionalBuildingSign(b){
    return b.blackwake?blackwakeMark(b.serviceId):world.cartography?.destinations.find(d=>d.kind==='service'&&d.building===b);
  }
  function regionalSignPanel(b,shape,sign,project){
    const height=regionalHeight(b),mount=regionalSignMount(b,shape,sign,height);
    return mount&&TallyportArchitecture.signPanel({x:0,y:0,levels:[{height:(b.regionalRise||0)+height}]},
      {side:mount.side},mount.anchor,mount.normal,project,!!sign.types?.[1]);
  }
  // Local window spans for the floor survey. Match the same setback, sign
  // clearance, shutters and camera as the facade, independent of culling.
  function townWindowSegments(b,floor=0){
    if(b.measured)return TallyportArchitecture.windowSegments(b.measured,floor);
    if(b.home||!b.enter||!b.plan||floor<0||floor>1)return [];
    const venue=floor&&world.venues?.get(b.plan.id);
    if(floor&&venue?.floor!==floor)return [];
    const shape=regionalShape(venue&&b.regionalUpper?venueRoom(venue).blds[0]:b);
    const z=(b.regionalRise||0)+tallyElevation(venue),height=regionalHeight(b);
    const project=(x,y,h)=>[(x-y)*T,(x+y)*T/2-h*TALLY_METRE];
    const pr=(x,y,h)=>project(b.x+x,b.y+y,h);
    const sign=!floor&&regionalBuildingSign(b),panel=sign&&regionalSignPanel(b,shape,sign,project);
    return shape.bays.flatMap((bay,index)=>{
      const w=regionalWindow(b,bay,z,z+height,index,floor);
      return w&&w.head>w.sill&&!(panel&&townSignCovers(panel,pr,w))?[[w.a,w.e]]:[];
    });
  }
  function regionalSignMount(b,shape,sign,height){
    if(regionalSignMounts.has(b))return regionalSignMounts.get(b);
    const door=shape.bays.find(bay=>bay.door===sign.door)||shape.bays.find(bay=>bay.door);
    if(!door)return null;
    const normal=door.normal,side=normal[0]>.5?'E':'S',axis=side==='E'?1:0;
    const start=Math.min(door.a[axis],door.b[axis]),wall=door.a[1-axis];
    const options=shape.bays.map((bay,index)=>({bay,index,lo:Math.min(bay.a[axis],bay.b[axis]),
      hi:Math.max(bay.a[axis],bay.b[axis])})).filter(({bay,lo,hi})=>bay.front&&!bay.door&&
      Math.abs(bay.a[1-axis]-wall)<.025&&Math.abs(bay.b[1-axis]-wall)<.025&&
      lo+.10<Math.min(hi,start-.12)&&bay.normal[0]*normal[0]+bay.normal[1]*normal[1]>.99)
      .sort((a,b)=>b.hi-a.hi);
    let fallback;
    for(const {bay,index,lo,hi} of options){
      const target=Math.max(lo+.065,Math.min(start-.24,hi-.07));
      const local=axis?[wall,target]:[target,wall];
      const mount={side,anchor:[b.x+local[0],b.y+local[1]],normal};
      fallback ||= mount;
      const window=regionalWindow(b,bay,0,height,index);
      if(!window||target<Math.min(window.a[axis],window.e[axis])-.085||
        target>Math.max(window.a[axis],window.e[axis])+.085){
        regionalSignMounts.set(b,mount);
        return mount;
      }
      if(start-hi>1.7)break;
    }
    const target=start-.13,local=axis?[wall,target]:[target,wall];
    const mount=fallback||{side,anchor:[b.x+local[0],b.y+local[1]],normal};
    regionalSignMounts.set(b,mount);
    return mount;
  }
  function townSignCovers(sign,pr,window){
    const signRange=axis=>[Math.min(...sign.polygon.map(p=>p[axis])),Math.max(...sign.polygon.map(p=>p[axis]))];
    const opening=[pr(...window.a,window.sill),pr(...window.e,window.sill),
      pr(...window.e,window.head),pr(...window.a,window.head)];
    return [0,1].every(axis=>{
      const [lo,hi]=signRange(axis),values=opening.map(p=>p[axis]);
      return Math.min(hi,Math.max(...values))-Math.max(lo,Math.min(...values))>.6;
    });
  }
  function regionalUpperWindow(list,b,bay,index,pr,room,venue,z,top,key){
    const window=regionalWindow(b,bay,z,top,index,venue.floor);
    if(!window||window.head<=window.sill)return null;
    if(window.mode==='closed'){
      townWindowClosed(b,'upper'+index,pr,window);
      return window;
    }
    const bounds=[pr(...window.a,window.sill),pr(...window.e,window.head)];
    if(bounds.every(p=>p[0]<-24||p[0]>vw+24||p[1]<-24||p[1]>vh+24))return null;
    const view=townWindowDraw(b,'upper'+index,pr,window,()=>{
      return regionalRoomLayers(b,regionalShape(room),pr,z,room,venue);
    },venue);
    regionalAdd(list,b,key-.006,view.paint,view.polygon);
    return window;
  }

  function regionalWindow(b,bay,z,wallZ,index,floor=0){
    if(!b.enter||bay.door||!bay.front||bay.length<.76||!b.plan)return null;
    const mid=regionalMix(bay.a,bay.b,.5),{normal}=bay;
    if(b.partySeams?.some(([x,y])=>Math.abs(b.x+mid[0]-x)<.025&&b.y+mid[1]>=y&&b.y+mid[1]<=y+1))return null;
    const complexity=b.w+b.h;
    if((index+b.x)%3!==1&&!(complexity<12&&(index+b.y)%2===0))return null;
    const mode=townWindowMode(b.r,b.x,b.y,index,floor,
      {glass:b.r===7||b.r===8&&b.slot!=='house',publicRoom:['civic','work','guild'].includes(b.slot)});
    return {a:regionalMix(bay.a,bay.b,.14),e:regionalMix(bay.a,bay.b,.86),normal,
      sill:z+.83,head:Math.min(wallZ-.22,z+2.01),mode};
  }

  function regionalPartitions(b,room,shape,pr,z,list,cut){
    for(const wall of shape.partitions){
      // Keep the .73 square collision plinth visible. A narrow cap follows
      // the run of adjoining partition cells and stops at each opening.
      const x=wall.x+.13,y=wall.y+.13,top=z+(cut?CUTAWAY_DIVIDER:regionalHeight(b)*.58);
      const along=(dx,dy)=>shape.partitionCells.has((wall.y+dy)*room.w+wall.x+dx);
      regionalAdd(list,b,b.x+b.y+x+y+.69,g=>{
        const material=architecturePiece(b.r,'wall_plain'),col=regionalMaterial[b.r][0];
        regionalBox(g,pr,material,x,y,.73,.73,z,cut?z+.09:top,col);
        if(!cut)return;
        const ew=along(-1,0)||along(1,0),ns=along(0,-1)||along(0,1);
        if(ew||!ns)regionalBox(g,pr,material,x,y+.30,.73,.13,z+.09,top,col);
        if(ns)regionalBox(g,pr,material,x+.30,y,.13,.73,z+.09,top,col);
      },[pr(x,y,z),pr(x,y+.73,z),pr(x+.73,y,top),pr(x+.73,y+.73,z),pr(x,y,top)],
      false,'partition:'+x+':'+y+':'+z+':'+cut);
    }
  }
  function regionalScreens(b,pr,z,list,cut=false){
    for(const [x,y,nx,ny] of b.regionalDesign?.screens||[]){
      const h=cut?CUTAWAY_DIVIDER:1.82,w=nx-x||.1,d=ny-y||.1;
      regionalAdd(list,b,b.x+b.y+(x+y+nx+ny)*.5,g=>
        regionalBox(g,pr,architecturePiece(b.r,'wall_plain'),x,y,w,d,z,z+h,regionalMaterial[b.r][0]),
      [pr(x,y,z),pr(nx,ny,z),pr(x,y,z+h),pr(nx,ny,z+h)],!cut,'screen:'+x+':'+y+':'+z+':'+cut);
    }
  }

  function regionalRoomLayers(b,shape,pr,z,room=b,venue=null){
    const layers=[[b.x+b.y-2,null,g=>regionalFloor(g,pr,b,room,shape,z,venue&&venueRoom(venue).galleryWell)]];
    const mounts=regionalInteriorMounts(b,room,shape,z,z+regionalHeight(b),venue);
    for(const bay of shape.bays.filter(s=>!s.front)){
      const mid=regionalMix(bay.a,bay.b,.5);
      const index=shape.bays.indexOf(bay),top=z+regionalHeight(b);
      layers.push([b.x+b.y+mid[0]+mid[1],null,g=>{
        regionalBay(g,pr,b,bay,z,top,0,{occupied:true});
        const art=mounts?.get(bay);
        if(art)regionalMountedArt(g,b,pr,bay,z,art);
        if(!venue&&b.regionChartMount?.wall===bay)paintMapWallChart(g,pr,z,b.regionChartMount);
        if(b.slot==='palace'&&!bay.door&&bay.length>.9&&index%5===2)councilBanner(g,pr,bay.a,bay.b,bay.normal,z,top);
      }]);
    }
    regionalPartitions(b,room,shape,pr,z,layers,false);
    regionalFurniture(b,room,z,layers,venue);
    if(mounts?.fallback)regionalPartitionArt(b,room,pr,z,layers,mounts.fallback);
    if(!venue)regionalScreens(b,pr,z,layers);
    return layers;
  }

  const regionalFittings={
    bankctr:['Teller counter',1.55,.68,1.25], counter:['Sales counter',1.32,.61,1.10],
    ltable:['Meeting table',1.40,.80,1], rtable:['Study desks',.96,.78,1],
    bed:['Guest bed',.69,1.25,.70], cupboard:['Dispensary cabinet',.79,.49,1.75],
    shelf:['Stock shelves',.91,.45,1.74], bench:['Square bench',.98,.49,.60],
    strongbox:['Strongboxes',.77,.59,.78], bar:['Tap bench',1.36,.59,1.05],
    hearth:['Kitchen range',1.06,.67,1.68], kegs:['Barrel cradle',1.06,.71,1.03], chest:['Chest',.78,.59,.66],
    anvil:['Anvil',.71,.52,1.02], chart_counter:['Chart table',1.18,.73,1.02],
    map_cabinet:['Plan cabinet',.87,.45,1.57], scroll_rack:['Roll rack',.58,.40,1.45],
    trough:['West manger',.92,.63,.76],
    venue_poker:['Poker table',2.48,1.46,.94], venue_blackjack:['Blackjack table',1.43,.92,1],
    venue_wheel:['Wheel',1.14,1.05,1.1], venue_seat:['Patron seat',.47,.46,.55]
  };
  function registerRegionalFurnitureSolids(room,floor,add){
    const dressing=room.interiorDressing;
    function register(piece){
      if(piece.furnishingId)add(BW_FURNISHINGS.footprint(piece.furnishingId,piece));
      else if(piece.sleep)add(BW_FURNISHINGS.footprint('guest-bed',piece.sleep));
      else add(floorRectangle(piece.x-piece.span/2,piece.y-piece.depth/2,piece.span,piece.depth));
    }
    for(const piece of dressing?.pieces||[])register(piece);
    if(dressing?.replacement)register(dressing.replacement);
    for(const item of room.furniture||[]){
      if(dressing?.replacement?.source===item)continue;
      const {p,x,y}=item,kind=p.replace(/^f\d+_/,'');
      if(kind==='venue_training_mat'||kind==='venue_records')continue;
      if(kind==='stool'&&dressing?.drawingRoom&&[...dressing.legacyCases.values()].some(storage=>storage.domestic))continue;
      const storage=dressing?.legacyCases.get(item);
      const surface=dressing?.legacyTables.get(item);
      if(storage){
        if(!storage.hidden)add(floorRectangle(...TallyportArchitecture.furnishingBase(
          ['Chest',storage.x-.39,storage.y-.24,.78,.51])));
      }else if(surface){
        add(BW_FURNISHINGS.footprint(surface.id,surface));
      }else if(kind==='venue_seat'&&dressing){
        if(dressing.seats.has(Math.floor(y)*room.w+Math.floor(x)))continue;
        const pose=dressing.chairLayouts.get(item);
        add(floorRectangle((pose?.x??x)-.235,(pose?.y??y-.38)-.23,.47,.46));
      }else{
        const fit=item.fit||regionalFittings[kind];
        if(fit){
          const [name,w,d]=fit;
          add(floorRectangle(...TallyportArchitecture.furnishingBase([name,x-w/2,y-d,w,d])));
        }else if(kind==='stool'||kind==='mapmaker_stool')add(floorRectangle(x-.21,y-.30,.42,.32));
        else if(kind==='barend')add(floorRectangle(x-.32,y-.52,.64,.52));
      }
    }
  }
  function architectWorkwall(b,pr,z,list){
    const north=regionalShape(b).bays.filter(bay=>!bay.door&&bay.normal[1]<-.99);
    if(!north.length)return;
    const wall=Math.min(...north.map(bay=>bay.a[1]));
    const points=north.filter(bay=>Math.abs(bay.a[1]-wall)<.02).flatMap(bay=>[bay.a[0],bay.b[0]]);
    // The projection stops inside the non-walkable perimeter row. It leaves
    // the standing square and the route between desk, vendor and door clear.
    const left=Math.min(...points)+.59,right=Math.max(...points)-.48;
    const w=Math.min(2.33,right-left),x=left+(right-left-w)*.52,y=wall+.16;
    if(w<1.40)return;
    const table=.60,wood=architecturePiece(b.r,'post_inner'),edge=architecturePiece(b.r,'cornice');
    const key=b.x+b.y+x+w/2+y+table;
    const pose={x:x+w/2,y:y+table/2};
    regionalAdd(list,b,key,g=>{
      TallyportArchitecture.furnishingObject(g,pr,'survey-table',pose,z,
        [['map',-.24,0],['rolled-chart',.46,.06]]);
      if (b.r === 1) {
        const plan = tallyInteriorSprite(7);
        if (plan) regionalFace(g,plan,pr(x+.20,y+.05,z+2.03),
          pr(x+1.29,y+.05,z+2.03),pr(x+.20,y+.05,z+1.32));
      }
    },[pr(x,y,z+1.14),pr(x+w,y,z+1.14),pr(x,y+table,z),pr(x+w,y+table,z)],
      false,'architect-worktop');
    regionalAdd(list,b,key-.33,g=>{
      const a=[x+.04,y+.03],e=[x+w-.04,y+.03];
      regionalWall(g,pr,wood,a,e,z+1.26,z+2.27,'#5f4937',.16);
      regionalWall(g,pr,edge,a,e,z+2.22,z+2.29,'#a8865d',.05);
      const plan=worldPiece('wall_chart_'+b.r);
      const u=x+.14,v=x+w*.64,line=y+.044;
      regionalFace(g,plan,pr(u,line,z+2.15),pr(v,line,z+2.15),pr(u,line,z+1.40),'#d5b782');
      const p=(side,h)=>pr(side,line,z+h);
      const start=v+.09,end=x+w-.15;
      harbourFill(g,[p(start,2.06),p(end,2.04),p(end,1.48),p(start+.06,1.52)],'#d7c09a');
      const at=t=>start+(end-start)*t;
      harbourLine(g,[p(at(.15),1.65),p(at(.15),1.91),p(at(.76),1.91),p(at(.76),1.72),
        p(at(.52),1.72),p(at(.52),1.61),p(at(.15),1.61)],'#726654',.65);
      harbourLine(g,[p(at(.42),1.91),p(at(.42),1.76),p(at(.76),1.76)],'#897052',.52);
      for(const sx of [u+.07,start+.09])
        harbourFill(g,[p(sx,2.06),p(sx+.035,2.045),p(sx,2.03),p(sx-.035,2.045)],'#e2b672');
    },[pr(x,y,z+2.31),pr(x+w,y,z+2.31),pr(x,y,z+1.23),pr(x+w,y,z+1.23)],
      false,'architect-plan-board');
  }
  const regionalMountCache=new WeakMap();
  function regionalInteriorMounts(b,room,shape,z,top,level){
    const dressing=room.interiorDressing;
    if(!dressing)return null;
    if(regionalMountCache.has(room))return regionalMountCache.get(room);
    const mounts=new Map();
    const choices=shape.bays.flatMap((bay,index)=>{
      if(bay===b.regionChartMount?.wall||bay===dressing.wallStorage||dressing.pieces.some(p=>p.wall===bay)||bay.front||bay.court||bay.door||bay.passage||bay.length<.69||(!level&&regionalWindow(b,bay,z,top,index)))return [];
      const [x,y]=regionalMix(bay.a,bay.b,.5);
      const tall=[...dressing.pieces,dressing.replacement].filter(p=>p?.height>1.35);
      const blocked=tall.some(p=>Math.hypot(x-p.x,y-p.y)<1.38);
      const focal=dressing.focal;
      return [{bay,score:bay.length+(blocked?-2:0)+hash(index,dressing.seed,593)*.5-
        (focal?Math.hypot(x-focal.x,y-focal.y)*.17:0)}];
    }).sort((a,c)=>c.score-a.score);
    if(!b.regionChartMount&&choices.length)mounts.set(choices[0].bay,dressing.frame);
    else if(!b.regionChartMount){
      // A low frame belongs on the opaque apron below a window. It does
      // not cover the aperture, its shutter or a surveyed door.
      const apron=shape.bays.find(s=>!s.front&&!s.court&&!s.door&&s.length>=.54);
      if(apron)mounts.set(apron,dressing.frame==='chart'?'lowChart':'lowPainting');
      else if(shape.partitions.length)mounts.fallback=shape.partitions[0];
    }
    if(dressing.activityMount){
      const [x,y]=dressing.activityMount.near;
      const available=choices.filter(({bay})=>!mounts.has(bay)).map(({bay})=>{
        const [px,py]=regionalMix(bay.a,bay.b,.5);
        return {bay,distance:Math.hypot(x-px,y-py)};
      }).sort((a,b)=>a.distance-b.distance);
      const bay=available[0]?.bay||choices[0]?.bay;
      if(bay)mounts.set(bay,dressing.activityMount.kind);
    }
    if(choices[1]&&dressing.pieces.length>=2&&!mounts.has(choices[1].bay))mounts.set(choices[1].bay,'sconce');
    if(choices[2]&&dressing.pieces.length>=5&&!mounts.has(choices[2].bay))mounts.set(choices[2].bay,b.slot==='palace'?'portrait':'sconce');
    if(dressing.wallStorage)mounts.set(dressing.wallStorage,'storage');
    regionalMountCache.set(room,mounts);
    return mounts;
  }

  function regionalMountedArt(g,b,pr,bay,z,kind){
    const lamp=kind==='sconce', low=kind.startsWith('low'), chart=/chart/i.test(kind);
    const painting=b.r===8&&(b.slot!=='palace'||kind==='portrait')?35:26+b.r;
    const storage=kind==='storage';
    const art=lamp?tallyInteriorSprite(16):storage?tallyInteriorSprite(19):kind==='tack'?tallyInteriorSprite(40):
      kind==='household'?tallyInteriorSprite(painting):
      chart?worldPiece('wall_chart_'+b.r)||tallyInteriorSprite(7):tallyInteriorSprite(painting);
    if(!art)return;
    const span=Math.min(.44,(lamp?.15:.59)/bay.length);
    const inward=point=>[point[0]-bay.normal[0]*.12,point[1]-bay.normal[1]*.12];
    const a=inward(regionalMix(bay.a,bay.b,.5+span)),e=inward(regionalMix(bay.a,bay.b,.5-span));
    const top=z+(low?.76:lamp?2.17:storage?1.91:2.06), bottom=z+(low?.22:lamp?1.63:kind==='tack'?.81:storage?1.01:1.21);
    regionalFace(g,art,pr(...a,top),pr(...e,top),pr(...a,bottom),null,chart?.05:0);
  }

  function regionalPartitionArt(b,room,pr,z,list,wall){
    const {x,y}=wall, art=tallyInteriorSprite(room.interiorDressing.frame==='chart'?7:26+b.r);
    if(!art)return;
    const a=pr(x+.16,y+.875,z+1.24), e=pr(x+.84,y+.875,z+1.24), foot=pr(x+.16,y+.875,z+.64);
    regionalAdd(list,b,b.x+b.y+x+y+1.02,g=>regionalFace(g,art,a,e,foot),[a,e,foot],
      true,'interior-partition-frame:'+z);
  }

  function regionalDressingLayers(b,room,pr,z,list){
    const dressing=room.interiorDressing;
    if(!dressing)return;
    const [zero]=pr(0,0,z),[east]=pr(1,0,z),unit=Math.abs(east-zero);
    const [,base]=pr(0,0,z),[,high]=pr(0,0,z+1),metre=base-high;
    const add=(p)=>{
      if(p.furnishingId){
        const id=p.furnishingId;
        const bounds=BW_FURNISHINGS.footprint(id,p).flatMap(([x,y])=>[pr(x,y,z),pr(x,y,z+p.height)]);
        regionalAdd(list,b,b.x+b.y+p.x+p.y+.035,g=>
          TallyportArchitecture.furnishingObject(g,pr,id,p,z,p.settings),
        bounds,!!p.wall,'furnishing:'+id+':'+p.x+':'+p.y+':'+z);
        if((['reader','desk','chartTable','dining'].includes(p.key)||dressing.drawingRoom&&p.key==='tea')&&p.settings?.length){
          const cx=p.x-.08,cy=p.y+(p.key==='reader'?.49:.35);
          const facing=NpcAppearance.direction(0,-1);
          const [x,y]=pr(cx,cy,z),seat=tallyChair(tallyFacing(facing));
          if(seat)regionalAdd(list,b,b.x+b.y+cx+cy+.1,g=>
            g.drawImage(seat.image,x-unit*.30,y-metre*.94,unit*.60,metre*.94),
          [[x-unit*.3,y-metre*.94],[x+unit*.3,y]],false,'reader-chair:'+cx+':'+cy+':'+z);
        }
        return;
      }
      const image=tallyInteriorSprite(p.art);
      if(!image)return;
      if(p.sleep){
        const [x,y]=pr(p.x+.045,p.y+.55,z),w=1.59*unit,h=1.86*metre;
        regionalAdd(list,b,b.x+b.y+p.x+p.y+.47,g=>g.drawImage(image,x-w*.51,y-h,w,h),
          [[x-w*.51,y-h],[x+w*.49,y]],true,'sleeping-area:'+p.x+':'+p.y+':'+z);
        return;
      }
      const [sx,sy]=pr(p.x,p.y,z);
      if(p.key==='publicBench'){
        const label='Waiting bench',x=p.x-p.span/2,y=p.y-p.depth/2,h=p.height;
        regionalAdd(list,b,b.x+b.y+p.x+p.y,g=>
          TallyportArchitecture.furnishing(g,pr,[label,x,y,p.span,p.depth],z),
        [pr(x,y,z+h),pr(x+p.span,y,z+h),pr(x,y+p.depth,z),pr(x+p.span,y+p.depth,z)],
        false,'palace-'+label+':'+p.x+':'+p.y);
        return;
      }
      const w=p.width*unit,h=p.height*metre;
      const tilted=p.art===5, edge=tilted?w*.25:0;
      const contact=Math.max(.20,p.depth*.31)*unit;
      regionalAdd(list,b,b.x+b.y+p.x+p.y+.02,g=>{
        if(!p.wall&&!p.source){
          g.save();g.translate(sx,sy-.06*unit);g.scale(1,.43);
          const shade=g.createRadialGradient(0,0,0,0,0,contact);
          shade.addColorStop(0,'#1f160f60');shade.addColorStop(1,'#1f160f00');
          g.fillStyle=shade;g.fillRect(-contact,-contact,contact*2,contact*2);
          g.restore();
        }
        if(tilted){
          const [ex,ey]=pr(p.x+1,p.y,z);
          g.save();g.transform(1,(ey-sy)/(ex-sx||1),0,1,sx,sy);
          g.drawImage(image,-w/2,-h,w,h);g.restore();
        }else if(p.key==='dais'){
          // Mirror the painted flight to face down the south-door runner.
          g.save();g.translate(sx,0);g.scale(-1,1);
          g.drawImage(image,-w/2,sy-h,w,h);g.restore();
        }else g.drawImage(image,sx-w/2,sy-h,w,h);
        if(p.key==='dais'){
          // The raised seat rests on the painted platform deck. Its feet
          // use the actual deck line of the sprite, above the front steps.
          const seat=tallyChair(1),sw=unit*.64,sh=metre*1.24;
          if(seat)g.drawImage(seat.image,sx-sw/2,sy-h*.43-sh,sw,sh);
        }
      },[[sx-w/2,sy-h-edge],[sx+w/2,sy+Math.max(edge,contact*.45)]],p.height>1.12,'interior:'+p.key+':'+p.x+':'+p.y+':'+z);
      if(['desk','chartTable','dining'].includes(p.key)&&!p.source){
        // A chair tucked into the front of the fitting shares its blocked
        // cell. Its height is measured separately from the worktop.
        const x=p.x-.27,y=p.y+.25, [left,bottom]=pr(x,y,z),chair=tallyChair(4);
        const sw=unit*.58,sh=metre*.91;
        if(chair)regionalAdd(list,b,b.x+b.y+x+y+.13,g=>g.drawImage(chair.image,left-sw/2,bottom-sh,sw,sh),
          [[left-sw/2,bottom-sh],[left+sw/2,bottom]],false,'interior-tucked-chair:'+p.x+':'+p.y+':'+z);
      }
    };
    for(const p of dressing.pieces)add(p);
    if(dressing.replacement)add(dressing.replacement);
    for(const p of dressing.pieces){
      if(p.key!=='hearth'&&p.key!=='reader')continue;
      const [x,y]=pr(p.x,p.y+.34,z),r=unit*(p.key==='reader'?.63:.72);
      regionalAdd(list,b,b.x+b.y-.21,g=>{
        const light=g.createRadialGradient(x,y,0,x,y,r);
        light.addColorStop(0,p.key==='reader'?'#ffda8377':'#ffaa4a66');light.addColorStop(1,'#ffaa4a00');
        g.fillStyle=light;g.fillRect(x-r,y-r,2*r,2*r);
      },[[x-r,y-r],[x+r,y+r]],false,'interior-light:'+z+':'+p.x+':'+p.y);
    }
  }

  function regionalFurniture(b,room,z,list,level){
    const pr=(x,y,h=0)=>tallyView.project(b.x+x,b.y+y,h);
    const legacy=[];
    for(const part of room.shopFittings||[]){
      const {depth,paint,box,tall}=shopPiece(part,pr,z);
      const item=regionalAdd(list,b,b.x+b.y+depth,paint,[[box[0],box[1]],[box[2],box[3]]],tall);
      if(item)item.shopFitting=true;
    }
    if(!level){
      const atlas=b.atlasDisplay;
      if(atlas){
        const w=1.28,d=.89,cx=atlas.x-b.x+.5,cy=atlas.y-b.y+.5,x=cx-w/2,y=cy-d/2;
        const top=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]].map(p=>pr(...p,z+1));
        if(buildingContainsPlayer(b)&&!revealedVenue())rememberMapFixtureTarget(atlas,top);
        regionalAdd(list,b,b.x+b.y+cx+cy+.38,g=>TallyportArchitecture.grandAtlasDesk(g,pr,x,y,w,d,z),
          [...top,pr(x+w,y+d,z),pr(x,y+d,z)],false,'grand-atlas-display');
      }
      if(!room.interiorDressing)venueSurfaceLayers(b,legacy);
      if(b.stalls)venueStableLayers(b,legacy);
      if(b.slot==='architect')architectWorkwall(b,pr,z,list);
    }
    regionalDressingLayers(b,room,pr,z,list);
    const furniture=room.furniture||[];
    for(const f of furniture){
      const {p,x,y}=f,kind=p.replace(/^f\d+_/,'');
      if(room.interiorDressing?.replacement?.source===f)continue;
      if(kind==='stool'&&room.interiorDressing?.drawingRoom&&
        [...room.interiorDressing.legacyCases.values()].some(storage=>storage.domestic))continue;
      const storage=room.interiorDressing?.legacyCases.get(f);
      if(storage){
        if(!storage.hidden){
          const ox=storage.x-.39,oy=storage.y-.24;
          const top={x:storage.x,y:oy+.255};
          regionalAdd(list,b,b.x+b.y+x+y,g=>{
            TallyportArchitecture.furnishing(g,pr,['Chest',ox,oy,.78,.51],z);
            if(storage.settings)TallyportArchitecture.furnishingProps(g,pr,'low-storage-chest',top,z,storage.settings);
          },[pr(ox,oy,z+(storage.settings?.87:.68)),pr(ox+.78,oy+.51,z)],false,'storage-chest:'+x+':'+y+':'+z);
        }
        continue;
      }
      const surface=room.interiorDressing?.legacyTables.get(f);
      if(surface){
        const bounds=BW_FURNISHINGS.footprint(surface.id,surface).flatMap(([x,y])=>[pr(x,y,z),pr(x,y,z+1.16)]);
        regionalAdd(list,b,b.x+b.y+x+y-.1,g=>
          TallyportArchitecture.furnishingObject(g,pr,surface.id,surface,z,surface.settings),
        bounds,false,'surface:'+x+':'+y+':'+z);
        continue;
      }
      if(kind==='venue_seat'&&room.interiorDressing){
        const cell=Math.floor(y)*room.w+Math.floor(x);
        if(room.interiorDressing.seats.has(cell))continue;
        const placement=room.interiorDressing.chairLayouts.get(f);
        const cx=placement?.x??x,cy=placement?.y??y-.38;
        const chair=tallyChair(placement?tallyFacing(placement.heading):4);
        if(chair){
          const [sx,sy]=pr(cx,cy,z), unit=Math.abs(pr(1,0,z)[0]-pr(0,0,z)[0]);
          regionalAdd(list,b,b.x+b.y+cx+cy,g=>g.drawImage(chair.image,sx-unit*.34,sy-unit*.91,unit*.68,unit*.91),
            [[sx-unit*.34,sy-unit*.91],[sx+unit*.34,sy]],false,'interior-seat:'+x+':'+y+':'+z);
          continue;
        }
      }
      if(kind==='venue_training_mat'){
        regionalAdd(list,b,b.x+b.y-.05,g=>TallyportArchitecture.floorMat(g,pr,x,y,z),
          [pr(x-1.16,y-3.24,z),pr(x+1.16,y-3.24,z),pr(x-1.16,y,z),pr(x+1.16,y,z)]);
        continue;
      }
      const box=f.fit||regionalFittings[kind];
      if(box){
        const [name,w,d,h]=box,ox=x-w/2,oy=y-d;
        regionalAdd(list,b,b.x+b.y+x+y,g=>TallyportArchitecture.furnishing(g,pr,[name,ox,oy,w,d],z),
          [pr(ox,oy,z+h),pr(ox+w,oy,z+h),pr(ox,oy+d,z),pr(ox+w,oy+d,z)],h>LOW_OBSTACLE_HEIGHT,'fitting:'+kind+':'+x+':'+y+':'+z);
        continue;
      }
      const image=kind.startsWith('venue_')?venuePiece(kind)?.c:worldPiece(p)||worldPiece('f1_'+kind);
      if(image)legacy.push([(b.y+y)*T,image,(b.x+x)*T-lw(image)/2,(b.y+y)*T-lh(image)]);
    }
    for(const layer of legacy){
      const w=lw(layer[1])*(layer[5]||1),x=(layer[2]+w/2)/T,y=layer[0]/T;
      tallyLayer(layer,x,y,x*T,y*T,z,1);
      list.push(layer);
    }
    if(!level)for(const prop of world.townRoomProps?.get(b)||[]){
      const art=spr(prop.kind,prop.r);
      if(!art?.c)continue;
      const x=prop.x+.5,y=prop.y+.5;
      const layer=[0,art.c,x*T-art.ax,y*T-art.ay];
      tallyLayer(layer,x,y,x*T,y*T,z,1);
      list.push(layer);
    }
  }
  function regionalWell(b,list,pr,z,{x,y,w,h}){
    const iron=architecturePiece(b.r,'cornice');
    for(const [a,e] of [[[x,y],[x+w,y]],[[x+w,y],[x+w,y+h]],[[x+w,y+h],[x,y+h]],[[x,y+h],[x,y]]]){
      const depth=b.x+b.y+(a[0]+a[1]+e[0]+e[1])/2;
      regionalAdd(list,b,depth,g=>{
        regionalWall(g,pr,iron,a,e,z-.25,z,'#655448',.18);
        regionalWall(g,pr,iron,a,e,z+.67,z+.76,'#635345',.09);
        const len=Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1]));
        for(let k=0;k<=len;k++){
          const p=regionalMix(a,e,k/len),q=regionalMix(a,e,k/len+.06/len);
          regionalWall(g,pr,null,p,q,z,z+.73,'#655448',.19);
        }
      },[pr(...a,z-.25),pr(...e,z-.25),pr(...a,z+.76),pr(...e,z+.76)]);
    }
  }
  function regionalStairOpening(b,venue){
    const [left,right]=venueStairEdges(venue);
    return {x:left-b.x+.5,y:venue.stair.y-b.y,w:right-left,h:1};
  }
  function regionalStairs(b,venue,list,pr,opening,floorZ){
    const flight=opening||regionalStairOpening(b,venue),{x,y,w,h}=flight;
    const rise=Math.abs(tallyElevation(venue)),bottom=opening?floorZ-rise:floorZ;
    const bounds=[x,x+w].flatMap(xx=>[y-.35,y+h+.35].flatMap(yy=>
      [pr(xx,yy,bottom-.15),pr(xx,yy,bottom+rise+.88)]));
    TallyportArchitecture.stairLayers(pr,(key,paint)=>regionalAdd(list,b,key,paint,bounds),
      b,flight,floorZ,rise,!!opening,architecturePiece(b.r,'post_inner'),
      architecturePiece(b.r,venue.floor<0?'wall_worn':'upper_plain'),P.venueSteps===venue);
  }

  const regionalRails = new Set(['fence','gate','pi_fence','pi_palisade','wall']);
  function regionalStreetProp(list,o,x0,y0,x1,y1){
    if(o.r===7&&o.kind==='sc_boulders'&&o.rockBase==null){
      if(o.x<x0-3||o.x>x1+3||o.y<y0-3||o.y>y1+3)return true;
      const variant=(o.x+Math.round(o.y/3))%4,art=catalogSceneryPiece('rock'+variant);
      if(!art)return false;
      const x=o.x+.5+(hash(o.x,o.y,444)-.5)*.16,y=o.y+.5;
      const size=[.94,.89,.96,1][variant],z=regionalCellGrade(map,o.x,o.y);
      list.push([x+y,null,g=>{
        const [sx,sy]=tallyView.project(x,y,z);
        g.drawImage(art.c,sx-art.ax*size,sy-art.ay*size,lw(art.c)*size,lh(art.c)*size);
      }]);
      return true;
    }
    if(o.r===1||(!regionalRails.has(o.kind)&&o.kind!=='stall'))return false;
    if(o.x<x0-3||o.x>x1+3||o.y<y0-3||o.y>y1+3)return true;
    if(o.kind==='stall'){
      tallyStreetLayer(list,'stall',[o.x+.02,o.y+.04,.96,.90]);return true;
    }
    const edge=townPlans[o.r]?.edges.find(([ax,ay,bx,by,kind])=>{
      if(kind!==o.kind)return false;
      const [left,top]=townPoint(o.r,[ax,ay]),[right,bottom]=townPoint(o.r,[bx,by]);
      return o.x>=left&&o.x<=right&&o.y>=top&&o.y<=bottom;
    });
    const turn=edge?edge[0]===edge[2]:(world.o[(o.y+1)*world.w+o.x]===world.o[o.y*world.w+o.x]&&
      world.o[(o.y+1)*world.w+o.x]!==0);
    const stone=o.kind==='wall'||o.kind==='gate',closed=o.kind==='pi_palisade';
    const x=o.x+(turn?.38:.03),y=o.y+(turn?.03:.38),w=turn?.24:.94,d=turn?.94:.24;
    const pr=tallyView.project,colour=regionalMaterial[o.r][0];
    const mat=architecturePiece(o.r,stone?'foundation':'post_inner');
    const top=stone?.82:closed?1.42:.91;
    regionalAdd(list,o,x+y+(w+d)*.62,g=>{
      if(stone||closed){
        regionalBox(g,pr,mat,x,y,w,d,0,top,colour);
        if(stone)regionalBox(g,pr,architecturePiece(o.r,'cornice'),x-.04,y-.04,w+.08,d+.08,top-.08,top+.06,colour);
        return;
      }
      const a=turn?[x+w*.54,y]:[x,y+d*.54],b=turn?[x+w*.54,y+d]:[x+w,y+d*.54];
      for(const z of [.32,.69])regionalWall(g,pr,mat,a,b,z,z+.10,'#786049',.16);
      for(const p of [a,b])regionalBox(g,pr,mat,p[0]-.065,p[1]-.065,.13,.13,0,top,'#786049');
    },[pr(x,y,top),pr(x+w,y,top),pr(x,y+d,0),pr(x+w,y+d,0)],top>LOW_OBSTACLE_HEIGHT);
    return true;
  }

  function regionalCityWall(list,x0,y0,x1,y1){
    const [cx,cy]=TOWN[8],pr=tallyView.project;
    if(x1<cx-83||x0>cx+83||y1<cy-69||y0>cy+69)return;
    const paint=architecturePiece(8,'wall_worn'),coping=architecturePiece(8,'foundation');
    const block=(x,y,w,d,z,height)=>{
      regionalAdd(list,null,x+y+(w+d)*.78,g=>{
        regionalBox(g,pr,paint,x,y,w,d,z,height,'#a29378');
        regionalBox(g,pr,coping,x-.035,y-.035,w+.07,d+.07,height-.09,height+.07,'#b2a58c');
      },[pr(x,y,height),pr(x+w,y,height),pr(x,y+d,z),pr(x+w,y+d,z)],true);
    };
    for(let y=Math.max(y0-5,cy-65);y<=Math.min(y1+5,cy+65);y++){
      for(let x=Math.max(x0-5,cx-80);x<=Math.min(x1+5,cx+80);x++){
        const lineX=Math.abs(x-cx)===80,lineY=Math.abs(y-cy)===65;
        if((!lineX&&!lineY)||world.t[y*world.w+x]!==8)continue;
        const height=(lineX?y:x)%3===0?2.37:2.18;
        if(lineX)block(x+.19,y,.62,1,0,height);
        if(lineY)block(x,y+.19,1,.62,0,height);
      }
    }
    // The opening is the existing seven-cell civic avenue. Span it above
    // head height and attach the towers only to the blocking wall ends.
    if(x0<=cx+5&&x1>=cx-5&&y0<=cy+66&&y1>=cy+61){
      const y=cy+65.5;
      for(const x of [cx-4,cx+4]){
        block(x-.11,y-.56,1.22,1.12,0,3.24);
        block(x-.18,y-.63,1.36,1.26,3.22,3.55);
      }
      block(cx-3.12,y-.30,7.24,.60,2.90,3.36);
    }
  }
