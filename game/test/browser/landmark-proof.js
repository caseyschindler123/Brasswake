// Evaluated in the game frame. All four panels use the original packed origin
// and native pixel scale. The reference path is drawn directly from the art
// registration, independently of the compiled tile-space renderer.
async function landmarkProof({id,overlay=false}) {
  const {world,buildingView,regionalBuildingCache}=Scene.debug();
  const b=world.blds.find(o=>o.plan?.id===id);
  const native=nativeFloorProof(b,regionalBuildingCache().floor(b));
  const key=b.townLandmark+'-'+b.r, trace=LandmarkFootprints.traces[key], art=LandmarkArt[key];
  const load=async file=>{const image=new Image();image.src='art/'+file;await image.decode();return image;};
  const [closed,patch]=await Promise.all([load(art.file),load(art.open)]);
  const [px,py]=art.openAt,[left,right]=trace.front.slice(trace.opening,trace.opening+2);
  // The original painted façade and the rebuilt parcel each have their own
  // registration. Check the old asset at its original dimensions as well.
  const width=closed.width,height=closed.height,top=art.grade-trace.h*48;
  const legacy=b.foundation?b:{...b,w:trace.w,h:trace.h,view:null,furniture:[],
    foundation:LandmarkFootprints.compile(key),plan:Buildings.compile({id:key,w:trace.w,h:trace.h,doors:[]})};
  const view=buildingView(legacy);
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const drawLine=(g,line)=>{g.beginPath();for(const [i,[x,y]] of line.entries())if(i)g.lineTo(x,y);else g.moveTo(x,y);};
  const outline=trace.front.concat(trace.rear.slice().reverse());
  // Compare clip coverage on the original floor canvas. WebKit can rasterize
  // a filled path and a clipped paint operation differently at the same edge.
  const mask=make(width,trace.h*48),g=mask.getContext('2d');
  drawLine(g,outline.map(([x,y])=>[x,y-top]));g.closePath();g.clip();
  g.fillRect(0,0,mask.width,mask.height);
  const reference=make(width,height),r=reference.getContext('2d');
  r.drawImage(mask,0,top);
  const actual=make(width,height),a=actual.getContext('2d');
  a.drawImage(view.floor,0,top);
  const ref=r.getImageData(0,0,width,height).data,runtime=a.getImageData(0,0,width,height).data;
  let mismatched=0;
  for(let i=3;i<ref.length;i+=4)if(ref[i]===0&&runtime[i]>24||ref[i]===255&&runtime[i]<231)mismatched++;
  // The lowest opaque pixel can be a projecting step, pier or post. Compare
  // the structural base separately from the handful of deeper trim pixels.
  const exterior=make(width,height),paint=exterior.getContext('2d');paint.drawImage(closed,0,0);
  const pixels=paint.getImageData(0,0,width,height).data,errors=[];
  for(let i=1;i<trace.front.length;i++){
    const [x0,y0]=trace.front[i-1],[x1,y1]=trace.front[i];
    for(let x=Math.ceil(x0+1);x<x1;x+=3){
      let y=height-1;
      // Judge the supported wooden floor above projecting stilts.
      if(key==='bank-2')y=art.grade+2;
      while(y>0&&pixels[4*(y*width+x)+3]<190)y--;
      errors.push(Math.abs(y-(y0+(y1-y0)*(x-x0)/(x1-x0))));
    }
  }
  errors.sort((a,b)=>a-b);
  let sideError=0;
  for(const [index,direction] of [[0,1],[trace.front.length-1,-1]]){
    const [x,y]=trace.front[index];
    for(const dy of [3,9,16,23]){
      let col=direction===1?0:width-1;
      while(col>=0&&col<width&&pixels[4*((y-dy)*width+col)+3]<190)col+=direction;
      sideError=Math.max(sideError,Math.abs(col-x));
    }
  }
  const facts={width:width===trace.w*48&&view.floor.width===width,grade:art.grade===trace.grade,
    aperture:left[0]===px&&Math.abs(right[0]-px-patch.width)<=1&&Math.abs(left[1]-py-patch.height)<=1,
    mismatched,native,sideError,medianContact:errors[Math.floor(errors.length*.5)],nearWorstContact:errors[Math.floor(errors.length*.95)]};
  if(!overlay)return facts;
  const c=make(width*4,height),d=c.getContext('2d');
  d.fillStyle='#464440';d.fillRect(0,0,c.width,c.height);
  d.drawImage(closed,0,0);d.drawImage(closed,width,0);
  function lines(offset){
    d.save();d.translate(offset,0);d.lineWidth=3;
    for(const [line,color] of [[trace.front,'#00e9e9'],[[trace.front.at(-1),...trace.rear.slice().reverse(),trace.front[0]],'#ffc041'],[[left,right],'#ff4a7e']]){
      drawLine(d,line);d.strokeStyle=color;d.stroke();
    }
    d.restore();
  }
  lines(width);
  for(const offset of [width*2,width*3]){
    d.drawImage(view.floor,offset,top);
    for(const e of [...view.walls,...view.furniture].sort((u,v)=>u.sortY-v.sortY)){
      d.globalAlpha=e.front?.2:1;d.drawImage(e.image,offset+3*e.x,top+3*e.y);
    }
    d.globalAlpha=1;
  }
  lines(width*3);
  return {...facts,image:c.toDataURL('image/png').split(',')[1]};

  function nativeFloorProof(building,raster){
    const shape=building.regionalOutline||building.foundation;
    const {w,h}=building;
    const outline=shape?.points||[[0,0],[w,0],[w,h],[0,h]];
    const project=(x,y)=>[16*(x-y),8*(x+y)];
    const projected=outline.map(([x,y])=>project(x,y));
    const bound=axis=>[Math.min(...projected.map(p=>p[axis]))-2,Math.max(...projected.map(p=>p[axis]))+2];
    const [[left,right],[top,bottom]]=[bound(0),bound(1)];
    const [rw,rh]=[raster.width,raster.height];
    const rgba=raster.getContext('2d').getImageData(0,0,rw,rh).data;
    const venue=world.venues.get(id),stair=venue?.floor<0?venue.stair:null;
    let painted=0,mismatched=0;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(stair&&Math.abs(building.x+x-stair.x)<=1&&Math.abs(building.y+y-stair.y)<=1)continue;
      const cx=x+.5,cy=y+.5;
      if(shape&&!LandmarkFootprints.clear(shape,cx,cy,cx,cy,.17,true))continue;
      const expected=shape?LandmarkFootprints.contains(outline,cx,cy):!!building.plan.roof[y*w+x];
      const [u,v]=project(cx,cy);
      if(u<left||u>=right||v<top||v>=bottom){if(expected)mismatched++;continue;}
      const index=Math.floor((u-left)*rw/(right-left))+rw*Math.floor((v-top)*rh/(bottom-top));
      const opaque=rgba[index*4+3]>230;
      if(opaque!==expected)mismatched++;
      if(opaque)painted++;
    }
    return {painted,mismatched};
  }
}
module.exports={landmarkProof};
