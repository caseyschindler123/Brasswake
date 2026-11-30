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
    return tile===3&&natural.has(neighbor)?'stone':tile===2&&natural.has(neighbor)?'earth':null;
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
  function paving(g,x,y,size,neighbors,at,r,wall){
    const edge=neighbors.map(tile=>kind(3,tile)), depth=size*.148;
    const mortar='rgba(57,48,39,.67)', lip=r===8?'#ddd0b4a6':r===5?'#b88d72a6':'#c5b291a6';
    const stone=r===8?'#b1a488d9':r===5?'#7c6256df':r===7?'#969a96db':'#a08f73db';
    for (let side=0;side<4;side++) {
      if(!edge[side])continue;
      const [first,last]=ends[side],point=frame(x,y,size,side);
      const lo=edge[first]?depth:0,hi=edge[last]?size-depth:size;
      if(edge[side]==='quay')quayFace(g,x,y,size,side,point,wall);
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
  function wornEarth(g,x,y,size,neighbors,palette){
    g.fillStyle='rgba(229,194,132,.12)';g.fillRect(x*size,y*size,size,size);
    for(let side=0;side<4;side++){
      if(kind(2,neighbors[side])!=='earth')continue;
      const point=frame(x,y,size,side), points=[];
      const [dx,dy]=directions[side];
      for(let i=0;i<=7;i++){
        const along=size*i/7;
        const wx=(x+(dx>0?1:0))*7+(dx?0:i),wy=(y+(dy>0?1:0))*7+(dy?0:i);
        const reach=size*(.1+.16*noise(wx,wy,26));
        points.push([along,reach]);
      }
      const shoulder = (distance,fraction,color) => polygon(g,[point(0,distance),point(size,distance),
        ...points.slice().reverse().map(([along,reach])=>point(along,reach*fraction))],color);
      shoulder(-size*.042,1.42,'rgba(104,81,51,.18)');
      shoulder(-size*.06,.82,'rgba(79,74,47,.24)');
      g.save();g.globalAlpha=.33;
      shoulder(-size*.08,.55,palette?.G || '#727144');
      g.restore();
      for(let i=1;i<7;i++){
        const [along,reach]=points[i],n=noise(x*7+i,y,side+44);
        if(n<.34)continue;
        const fore=point(along,reach*.36),tip=point(along+size*.025,reach*.66+size*.025);
        g.lineWidth=Math.max(.5,size*.016);g.strokeStyle=n<.65?'rgba(70,70,38,.38)':'rgba(165,153,91,.43)';
        g.beginPath();g.moveTo(...fore);g.lineTo(...tip);g.stroke();
      }
    }
  }
  function mountainFace(g,x,y,size,neighbors,region){
    const breaks=[0,.16,.38,.61,.83,1];
    const cold=region===7||region===8;
    for(let side=0;side<directions.length;side++){
      const neighbor=neighbors[side];
      if(neighbor<0||neighbor===4||neighbor===8||neighbor===9)continue;
      const point=frame(x,y,size,side);
      const samples=breaks.map(part=>{
        const along=part*size;
        const [wx,wy]=point(along,0).map(pixel=>Math.round(pixel/size*32));
        return {along,top:size*(.16+.22*noise(wx,wy,41)),toe:size*.078*noise(wx,wy,53)};
      });
      const rim=samples.map(({along,top})=>point(along,top));
      const foot=samples.map(({along,toe})=>point(along,toe));
      const bright=side===0||side===3;
      polygon(g,foot.concat(rim.slice().reverse()),cold?'#303b42a6':'#39302bb3');
      for(let i=0;i<rim.length-1;i++){
        const here=samples[i],next=samples[i+1],rise=point((here.along+next.along)*.5,(here.top+next.top)*.40);
        polygon(g,[rim[i],rim[i+1],rise,foot[i]],bright?'#c4b9a75c':'#b3a19245');
        polygon(g,[rise,rim[i+1],foot[i+1]],'#120f0f38');
        if(noise(x,y,side*7+i+74)>.48){
          g.beginPath();g.moveTo(...rim[i+1]);g.lineTo(...rise);g.lineTo(...foot[i+1]);
          g.lineWidth=Math.max(.7,size*.019);
          g.strokeStyle='#18171954';g.stroke();
        }
      }
    }
  }
  function paint(m,g,x0,y0,count,size,wall){
    if(m.dungeon||m.hall||m.venue||m.ship)return;
    const at=(x,y)=>x>=0&&x<m.w&&y>=0&&y<m.h?m.t[y*m.w+x]:-1;
    for(let y=Math.max(0,y0-1);y<Math.min(m.h,y0+count+1);y++)for(let x=Math.max(0,x0-1);x<Math.min(m.w,x0+count+1);x++){
      const i=y*m.w+x,tile=m.t[i];if(tile!==2&&tile!==3&&tile!==6&&tile!==9)continue;
      if(m.venueRoofs?.has(i))continue;
      const neighbors=directions.map(([dx,dy])=>at(x+dx,y+dy));
      if(tile===3)paving(g,x,y,size,neighbors,at,m.reg[i],wall);
      else if(tile===2)wornEarth(g,x,y,size,neighbors,m.pal?.[m.b?.[i]]);
      else if(tile===6)timber(g,x,y,size,neighbors);
      else mountainFace(g,x,y,size,neighbors,m.reg[i]);
    }
  }

  let maskCache;
  function paintMask(g,x0,y0,count,size,scale,opacity,fill){
    const side=(count+2)*scale, pixels=count*size;
    if(!maskCache||maskCache.side!==side||maskCache.pixels!==pixels||maskCache.size!==size||maskCache.scale!==scale){
      const canvas=()=>Object.assign(document.createElement('canvas'),{width:pixels,height:pixels}).getContext('2d');
      const stencil=canvas(),layer=canvas(),indices=new Uint16Array(pixels),weights=new Float64Array(pixels);
      const denominator=2*size;
      // Sample between stencil cell centres. Integer offsets give neighboring
      // chunks the same weight at the same world pixel on every browser.
      for(let i=0;i<pixels;i++){
        const offset=(2*i+1)*scale+(2*scale-1)*size;
        indices[i]=Math.floor(offset/denominator);
        weights[i]=(offset%denominator)/denominator;
      }
      maskCache={side,pixels,size,scale,stencil,layer,image:stencil.createImageData(pixels,pixels),
        samples:new Uint8ClampedArray(side),rows:new Float64Array(side*pixels),indices,weights};
    }
    const {stencil,layer,image,samples,rows,indices,weights}=maskCache;
    for(let y=0;y<side;y++){
      for(let x=0;x<side;x++)samples[x]=opacity(x,y);
      const row=y*pixels;
      for(let x=0;x<pixels;x++){
        const i=indices[x];
        rows[row+x]=samples[i]+(samples[i+1]-samples[i])*weights[x];
      }
    }
    for(let y=0,channel=3;y<pixels;y++){
      const row=indices[y]*pixels;
      for(let x=0;x<pixels;x++,channel+=4){
        const top=rows[row+x];
        image.data[channel]=top+(rows[row+pixels+x]-top)*weights[y];
      }
    }
    stencil.putImageData(image,0,0);
    layer.clearRect(0,0,pixels,pixels);
    layer.save();
    layer.translate(-x0*size,-y0*size);
    fill(layer);
    layer.restore();
    layer.save();
    layer.globalCompositeOperation='destination-in';
    layer.drawImage(stencil.canvas,0,0);
    layer.restore();
    g.drawImage(layer.canvas,x0*size,y0*size);
  }

  function shoreIntersects(m,x0,y0,count){
    if(!m.shoreField)return false;
    const left=Math.max(0,x0-2),right=Math.min(m.w,x0+count+2);
    for(let y=Math.max(0,y0-2);y<Math.min(m.h,y0+count+2);y++)
      if(m.shoreField.subarray(y*m.w+left,y*m.w+right).some(Boolean))return true;
    return false;
  }

  function paintShore(m,g,x0,y0,count,size,pattern){
    const scale=4, pixels=count*size;
    paintMask(g,x0,y0,count,size,scale,
      (x,y)=>WaterDepth.sample(m.shoreField,m.w,m.h,x0-1+(x+.5)/scale,y0-1+(y+.5)/scale),
      layer=>{
        layer.fillStyle=pattern;
        layer.fillRect(x0*size,y0*size,pixels,pixels);
      });
  }
  return {kind,paint,blend,paintMask,shoreIntersects,paintShore};
})();
if(typeof module!=='undefined')module.exports=TerrainEdges;
