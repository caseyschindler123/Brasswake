  const RoofWeather=(()=>{
    const cache=new Map(),budget=2*1024*1024;
    const grains=new Map();
    let stamp,stampPixels;
    let bytes=0;
    function plan(region,x,y,{historic=false}={}){
      const chance=hash(x,y,1701+region*37);
      const civic=region===8&&!historic;
      const condition=chance<(civic?.34:.13)?'new':chance<(civic?.46:.26)?'repaired':
        chance<(civic?.92:.58)?'maintained':'weathered';
      return {region,x,y,condition};
    }
    function grain(name){
      if(grains.has(name))return grains.get(name);
      const source=img('g/'+name+'.webp');
      if(!source.ok||!source.im.naturalWidth)return null;
      const size=96,c=mk(size,size),g=c.getContext('2d',{willReadFrequently:true});
      g.drawImage(source.im,0,0,size,size);
      const material={size,pixels:g.getImageData(0,0,size,size).data};
      grains.set(name,material);
      return material;
    }
    function texturedPatch(g,project,u,v,w,h,seed,material,ice,shade){
      const width=48,height=32;
      if(!stamp){
        stamp=mk(width,height);
        stampPixels=stamp.getContext('2d').createImageData(width,height);
      }
      const {pixels,size}=material,rgba=stampPixels.data;
      const wrap=n=>((Math.floor(n)%size)+size)%size;
      const exposure=ice?(shade>.15?-13:5):(shade>.15?-7:6);
      for(let row=0,i=0;row<height;row++)for(let col=0;col<width;col++,i+=4){
        const x=(col+.5)*2/width-1,y=(row+.5)*2/height-1;
        const sx=wrap((u+x*w)*56+seed*.37),sy=wrap((v+y*h)*56+seed*.61);
        const p=(sy*size+sx)*4,r=pixels[p],green=pixels[p+1],b=pixels[p+2];
        const light=(r+2*green+b)/4;
        const contour=Math.hypot(x,y)+.069*Math.sin(x*16+y*8+seed)+.053*Math.sin(y*21-x*9+seed*.37);
        const cover=Math.max(0,Math.min(1,(1-contour)*3.1+(light-(ice?194:92))/170));
        const tone=(light-(ice?194:92))*(ice?.63:.41),blue=ice?4:0;
        rgba[i]=(ice?185:75)+exposure+tone+(ice?0:(r-green)*.33);
        rgba[i+1]=(ice?197:98)+exposure+tone;
        rgba[i+2]=(ice?200:51)+exposure+tone+blue;
        rgba[i+3]=cover*(ice?213:179);
      }
      const ctx=stamp.getContext('2d');
      ctx.putImageData(stampPixels,0,0);
      const [px,py]=project(u,v),east=project(u+w,v),south=project(u,v+h);
      g.save();g.transform(east[0]-px,east[1]-py,south[0]-px,south[1]-py,px,py);
      g.imageSmoothingEnabled=true;g.drawImage(stamp,-1,-1,2,2);g.restore();
    }
    function paint(g,project,length,span,roof,{face=0,edge=1,shade=0,smoke=[],shelter=true}={}){
      if(length<.78||span<.22)return;
      const {region,x,y,condition}=roof;
      const value=n=>hash(x,y,1901+region*101+face*197+n);
      const gutter=f=>span*(edge?1-f:f);
      const polygon=(points,tone)=>{
        g.beginPath();regionalPath(g,points.map(p=>project(...p)));g.fillStyle=tone;g.fill();
      };
      const block=(u,v,w,h,tone)=>polygon([[u,v],[u+w,v],[u+w,v+h],[u,v+h]],tone);
      const patch=(u,v,w,h,index,base,glint,material=null,ice=false)=>{
        if(material){
          texturedPatch(g,project,u,v,w,h,(x*17+y*11+index)*13,material,ice,shade);
          return;
        }
        const [px,py]=project(u,v),east=project(u+w,v),south=project(u,v+h);
        g.save();g.transform(east[0]-px,east[1]-py,south[0]-px,south[1]-py,px,py);
        const brush=g.createRadialGradient(0,0,.22,0,0,1.06);
        brush.addColorStop(0,base);brush.addColorStop(.42,base);
        brush.addColorStop(1,base.slice(0,7)+'00');
        g.beginPath();
        for(let k=0;k<14;k++){
          const angle=k*Math.PI/7,r=.77+value(index+k)*.28,x=Math.cos(angle)*r,y=Math.sin(angle)*r;
          if(k)g.lineTo(x,y);else g.moveTo(x,y);
        }
        g.closePath();g.fillStyle=brush;g.fill();g.restore();
        for(let k=0;k<9;k++){
          const a=u+(value(index+22+k)-.5)*w*1.37,b=v+(value(index+35+k)-.5)*h*1.24;
          const width=.018+value(index+48+k)*.061,height=.01+value(index+59+k)*.029;
          polygon([[a-width,b],[a,b-height],[a+width,b-height*.34],[a+width*.56,b+height],[a-width*.55,b+height]],glint);
        }
      };
      const long=length*(.21+value(1)*.58);
      if(condition==='repaired'&&value(2)>.27){
        const course=Math.min(.17,span*.29),tile=Math.min(.19,length*.16);
        const v=gutter(.35+value(3)*.21);
        const tint=region===5?'#92725780':region===7?'#b3b6b36d':'#d1a57273';
        for(let row=0;row<2;row++)for(let column=0;column<3+(row===0);column++){
          const u=long-tile*2+column*tile+row*tile*.43,at=v+row*course;
          block(u,at,tile-.012,course-.014,tint);
          block(u,at+course-.034,tile-.014,.026,'#27253255');
          if((column+row+face)%3===0)block(u+.017,at+.012,tile*.57,.022,'#efdeb79c');
        }
      }
      for(const [u,v] of smoke){
        const length=Math.min(span*.74,.47+value(10)*.48),end=(edge?1:-1)*length;
        for(let i=0;i<3;i++){
          const drift=(value(12+i)-.50)*.26,p=u+drift,w=.12+value(16+i)*.22;
          polygon([[u-.10,v],[u+.14,v],[p+w,v+end*.89],[p+.03,v+end],[p-w,v+end*.66]],
            region===5?'#27272656':'#292b2b42');
        }
      }
      if(condition==='new'&&region!==7)return;
      const aged=condition==='weathered';
      const weather=region===7?'ice':region===5?'cinder':region===1&&value(31)<.42?'salt':
        region===2||region===3&&value(32)<.75||shade>.16&&value(32)<.60?'moss':'dirt';
      const ice=weather==='ice',moss=weather==='moss';
      if(!shelter&&(ice||moss))return;
      const material=ice?grain('snow'):moss?grain('marsh'):null;
      const [base,fleck]={
        ice:['#b6c4c0bb','#e0e7df85'],cinder:['#372a25a2','#786a5799'],salt:['#b4b39478','#d6d1ad83'],
        moss:['#3f502890','#829054b8'],dirt:['#4c413666','#79695083'],
      }[weather];
      if(weather==='ice'){
        // Snow holds along a stretch of sheltered eave and thins down to
        // exposed shingles. Vary the drift across the roof so it breaks up
        // naturally at ridges and bays instead of repeating isolated plates.
        const leeward=shade>.15,run=Math.min(length*.64,leeward?3.6:1.9);
        const start=Math.max(.11,Math.min(length-run-.08,long-run*.53));
        const count=leeward?6:4;
        for(let i=0;i<count;i++){
          const n=51+i*77,u=start+run*((i+.38+value(n)*.29)/count);
          const v=gutter(.07+value(n+1)*.20),w=run/count*(.95+value(n+2)*.69);
          const depth=Math.min(span*.24,.14+value(n+3)*.29);
          patch(u,v,w,depth,n+5,base,fleck,material,true);
        }
        if(leeward&&length>3&&value(24)>.26)
          patch(long,gutter(.86),Math.min(run*.52,1.15),Math.min(span*.13,.18),97,base,fleck,material,true);
      }
      const clusters=weather==='ice'?(aged?2:1):aged?2+Math.floor(value(33)*2):value(34)<.70?1:0;
      for(let i=0;i<clusters;i++){
        const n=i*73+80;
        const u=i===0?long:Math.max(.15,Math.min(length-.15,length*(.11+value(n)*.77)));
        const v=gutter((weather==='ice'?.15:.08)+value(n+1)*.19);
        const w=Math.min(length*(.17+value(n+2)*.12),.34+value(n+3)*.58)*(weather==='ice'?1.45:1);
        const h=Math.min(span*.28,.12+value(n+4)*.24)*(weather==='ice'?1.48:1);
        patch(u,v,w,h,n+7,base,fleck,material,ice);
        if(weather==='moss'&&region===2&&value(n+19)>.32){
          for(let j=0;j<5;j++){
            const root=u+(value(n+22+j)-.5)*w*.66,base=v+(value(n+27+j)-.5)*h*.60;
            const lean=(value(n+34+j)-.5)*.26,tip=.10+value(n+43+j)*.14;
            polygon([[root-.023,base],[root,base-.035],[root+lean,base-.029,tip],[root+.021,base+.016]],
              j%2?'#a0a369a8':'#506536c4');
          }
        }
        if(weather==='moss'&&aged&&value(n+12)>.35){
          const direction=edge?1:-1,tip=Math.min(span*.24,.34);
          polygon([[u-.04,v],[u+.035,v],[u+.085,v+tip*direction*.5],
            [u-.02,v+tip*direction],[u+.02,v+tip*direction*.47]],base);
          patch(u+.08,v+tip*direction*.57,w*.26,h*.56,n+33,base,fleck,material);
        }
      }
      for(let i=0;i<(aged?3:condition==='new'?0:1);i++){
        const n=420+i*11,u=length*(.09+value(n)*.82),v=gutter(.17+value(n+1)*.53);
        const end=gutter(.02+value(n+2)*.18),w=.04+value(n+3)*.12,drift=(value(n+4)-.5)*.14;
        polygon([[u-w*.28,v],[u+w*.31,v],[u+w,end*.45+v*.55],[u+drift,end],
          [u-w,end*.65+v*.35]],weather==='ice'?'#a7b1b260':'#41352d55');
      }
    }
    function quad(g,pr,corners,roof,options){
      const [a,b,c,d]=corners,distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
      const length=(distance(a,b)+distance(d,c))*.5,span=(distance(a,d)+distance(b,c))*.5;
      if(length<.78||span<.22)return;
      const mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
      const project=(u,v,lift=0)=>{
        const [x,y,z]=mix(mix(a,b,u/length),mix(d,c,u/length),v/span);
        return pr(x,y,z+lift);
      };
      g.save();g.beginPath();regionalPath(g,corners.map(p=>pr(...p)));g.clip();
      paint(g,project,length,span,roof,options);
      g.restore();
    }
    function cachedQuad(g,pr,corners,roof,options){
      if(roof.condition==='new'&&roof.region!==7&&!options.smoke?.length)return;
      const {region,x,y}=roof;
      const textured=region===7?!!grain('snow'):region!==5&&!!grain('marsh');
      const key=[region,x,y,roof.condition,options.face,options.edge,textured,corners.flat()].join('/');
      let layer=cache.get(key);
      const [ax,ay,az]=corners[0];
      if(!layer){
        const local=(x,y,z)=>[T*((x-ax)-(y-ay)),T*((x-ax)+(y-ay))*.5-(z-az)*TALLY_METRE];
        const points=corners.map(p=>local(...p));
        const left=Math.floor(Math.min(...points.map(p=>p[0])))-1,top=Math.floor(Math.min(...points.map(p=>p[1])))-1;
        const w=Math.ceil(Math.max(...points.map(p=>p[0])))-left+1,h=Math.ceil(Math.max(...points.map(p=>p[1])))-top+1;
        const size=w*h*16;
        if(size>budget)return quad(g,pr,corners,roof,options);
        while(bytes+size>budget&&cache.size){
          const oldest=cache.keys().next().value;bytes-=cache.get(oldest).bytes;cache.delete(oldest);
        }
        const image=mk(w*2,h*2),ctx=image.getContext('2d');
        ctx.scale(2,2);ctx.translate(-left,-top);
        quad(ctx,local,corners,roof,options);
        layer={image,left,top,w,h,bytes:size};bytes+=size;
      }
      cache.delete(key);cache.set(key,layer);
      const [sx,sy]=pr(ax,ay,az);
      const scale=(pr(ax+1,ay,az)[0]-sx)/T;
      g.drawImage(layer.image,sx+layer.left*scale,sy+layer.top*scale,layer.w*scale,layer.h*scale);
    }
    return {plan,paint,quad,cachedQuad,stats:()=>({bytes,budget,surfaces:[...cache.values()].map(v=>v.image)})};
  })();
