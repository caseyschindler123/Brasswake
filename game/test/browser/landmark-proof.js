// Evaluated in the game frame. All four panels use the original packed origin
// and native pixel scale. The reference path is drawn directly from the art
// registration, independently of the compiled tile-space renderer.
async function landmarkProof({id,overlay=false}) {
  const b=Scene.debug().world.blds.find(o=>o.plan?.id===id);
  const key=b.townLandmark+'-'+b.r, trace=LandmarkFootprints.traces[key], art=LandmarkArt[key];
  const load=async file=>{const image=new Image();image.src='art/'+file;await image.decode();return image;};
  const [closed,patch]=await Promise.all([load(art.file),load(art.open)]);
  const [px,py]=art.openAt,[left,right]=trace.front.slice(trace.opening,trace.opening+2);
  const width=closed.width,height=closed.height,top=art.grade-b.h*48,view=b.view;
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
  const drawLine=(g,line)=>{g.beginPath();for(const [i,[x,y]] of line.entries())if(i)g.lineTo(x,y);else g.moveTo(x,y);};
  const outline=trace.front.concat(trace.rear.slice().reverse());
  const reference=make(width,height),g=reference.getContext('2d');
  drawLine(g,outline);g.closePath();g.fill();
  const actual=make(width,height),a=actual.getContext('2d');
  a.drawImage(view.floor,0,top);
  const ref=g.getImageData(0,0,width,height).data,runtime=a.getImageData(0,0,width,height).data;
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
    mismatched,sideError,medianContact:errors[Math.floor(errors.length*.5)],nearWorstContact:errors[Math.floor(errors.length*.95)]};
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
}
module.exports={landmarkProof};
