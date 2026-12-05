function measureNamedWorker({id,key,atHome=false}){
  const d=Scene.debug(),worker=d.world.ents.find(e=>e.regionalDuty?.b.plan.id===id);
  if(!worker||atHome&&Math.hypot(worker.fx-worker.regionalDuty.home[0],worker.fy-worker.regionalDuty.home[1])>.12)return null;
  Scene.pause();
  try{
    d.draw();
    const canvas=document.querySelector('#stage canvas.game'),g=canvas.getContext('2d');
    const windows=d.regionalWindows().apertures.filter(w=>w.b.plan.id===id&&w.actors.includes(worker.name)&&
      !String(w.id).includes('door')&&(key==null||key===w.id));
    const ratio=d.TS/16/d.zoom, safe=(n,max)=>Math.max(0,Math.min(n,max));
    const probes=windows.map(w=>{
      const poly=w.pixel.map(([x,y])=>[x*ratio,y*ratio]);
      const x=safe(Math.floor(Math.min(...poly.map(p=>p[0])))-4,canvas.width);
      const y=safe(Math.floor(Math.min(...poly.map(p=>p[1])))-4,canvas.height);
      const right=safe(Math.ceil(Math.max(...poly.map(p=>p[0])))+4,canvas.width);
      const down=safe(Math.ceil(Math.max(...poly.map(p=>p[1])))+4,canvas.height);
      if(right-x<8||down-y<8)return null;
      const wdt=right-x,hgt=down-y,before=g.getImageData(x,y,wdt,hgt).data;
      return {w,poly,x,y,wdt,hgt,before};
    }).filter(Boolean);
    const label=d.labels.some(l=>l.e===worker),outside=Number.isFinite(d.interactionDistance(worker));
    worker.hidden=true;
    d.draw();
    let best=null;
    for(const {w,poly,x,y,wdt,hgt,before} of probes){
      const after=g.getImageData(x,y,wdt,hgt).data;
      let changed=0,outsideSolid=0,cx=0,cy=0;
      function contains(px,py){
        let cross=0;
        for(let i=0,j=poly.length-1;i<poly.length;j=i++){
          const [a,b]=poly[i],[c,d]=poly[j];
          if((b>py)!==(d>py)&&px<(c-a)*(py-b)/(d-b)+a)cross++;
        }
        return cross%2!==0;
      }
      for(let j=0;j<hgt;j++)for(let i=0;i<wdt;i++){
        const index=(j*wdt+i)*4;
        if(Math.abs(after[index]-before[index])+Math.abs(after[index+1]-before[index+1])+
          Math.abs(after[index+2]-before[index+2])<15)continue;
        const xx=x+i+.5,yy=y+j+.5;
        if(contains(xx,yy)){changed++;cx+=xx;cy+=yy;}
        else if(![-2,0,2].some(dx=>[-2,0,2].some(dy=>contains(xx+dx,yy+dy))))outsideSolid++;
      }
      if(changed>(best?.changed||0)){
        const crop=document.createElement('canvas');
        crop.width=wdt;crop.height=hgt;
        const context=crop.getContext('2d'),clip=data=>{
          context.putImageData(new ImageData(data,wdt,hgt),0,0);
          return crop.toDataURL('image/png');
        };
        best={key:w.id,side:w.side,changed,outsideSolid,centroid:[cx/changed,cy/changed],
          feet:[worker.fx,worker.fy],name:worker.name,label,outside,pixel:w.pixel,
          clips:{visible:clip(before),hidden:clip(after)}};
      }
    }
    worker.hidden=false;
    d.draw();
    return best;
  }finally{worker.hidden=false;Scene.resume();}
}
module.exports=measureNamedWorker;
