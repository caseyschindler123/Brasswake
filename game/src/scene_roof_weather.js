  const RoofWeather=(()=>{
    const file='architecture/roof-deposits.webp',cell=80,columns=8;
    const families={snow:0,moss:1,reeds:2,ivy:3},drawn={snow:0,moss:0,reeds:0,ivy:0};
    const cache=new Map(),budget=2*1024*1024;
    let bytes=0,entry;

    function atlas(){
      entry ||= img(file);
      return entry.ok&&entry.im.naturalWidth?entry.im:null;
    }
    function snowLevel(region){
      return environmentCalendar ? Math.round(environmentSnowAt(region)*5) : region===7 ? 5 : 0;
    }
    function plan(region,x,y,{historic=false,snowy,wet,baseCondition}={}){
      const chance=hash(x,y,1701+region*37);
      const civic=region===8&&!historic;
      const inherited=typeof baseCondition==='number'?['new','maintained','repaired','weathered'][baseCondition]:baseCondition;
      const condition=inherited||(chance<(civic?.34:.13)?'new':chance<(civic?.46:.26)?'repaired':
        chance<(civic?.92:.58)?'maintained':'weathered');
      const snow = snowLevel(region);
      return {region,x,y,condition,snowy:snowy??(snow>0),snow,
        wet:wet??(region===2||historic&&chance>.57||region===3&&chance>.65||region===6&&chance>.73)};
    }
    function choice(roof,face,n){
      return hash(roof.x,roof.y,1901+roof.region*101+face*197+n);
    }
    function sprite(g,image,family,index,a,b,d,shade,opacity){
      const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-a[0],vy=d[1]-a[1];
      if(Math.abs(ux*vy-uy*vx)<.03)return;
      g.save();
      g.transform(ux,uy,vx,vy,a[0],a[1]);
      g.imageSmoothingEnabled=true;
      g.globalAlpha*=opacity*(shade>.15?.84:1);
      g.drawImage(image,index*cell,families[family]*cell,cell,cell,0,0,1,1);
      g.restore();
      drawn[family]++;
    }
    function paint(g,project,length,span,roof,{face=0,edge=1,shade=0,shelter=true,snowy=roof.snowy,wet=roof.wet}={}){
      if(!shelter||length<.65||span<.18||(!snowy&&!wet))return;
      const image=atlas();
      if(!image)return;
      const value=n=>choice(roof,face,n);
      const family=snowy?'snow':'moss',weathered=roof.condition==='weathered';
      if(!snowy&&roof.region!==2&&value(2)>(weathered?.76:.40))return;
      if(!snowy&&roof.condition==='new'&&value(3)>.38)return;
      const count=length>4.7&&(snowy||weathered)?2:1;
      const position=.18+value(5)*.64,index=Math.floor(value(9)*columns);
      const near=shade>.15;
      for(let i=0;i<count;i++){
        const n=i*29;
        const breadth=Math.min(length*(i?.36:.70),(i?1.38:snowy?3.05:2.70)*(.74+value(n+12)*.48));
        const depth=Math.min(span*.97,(snowy?1.05:.60)*(.76+value(n+13)*.44));
        const origin=i?(position<.5?.77:.24):position;
        const u=Math.max(.04,Math.min(length-breadth-.04,length*origin-breadth*.5));
        const margin=Math.min(span-depth,span*(.005+value(n+14)*(snowy?.035:.075)));
        const v=edge?span-depth-margin:margin;
        const form=(index+i*(2+Math.floor(value(18)*5)))%columns;
        sprite(g,image,family,form,project(u,v,.012),project(u+breadth,v,.012),
          project(u,v+depth,.012),shade,snowy?(near?.99:.91)*(roof.snow ? .25+.15*roof.snow : 1):.87);
      }
    }
    function eave(g,pr,start,end,height,roof,{face=0,shade=0,snowy=roof.snowy,wet=roof.wet}={}){
      if(!wet||snowy)return;
      const image=atlas();
      if(!image)return;
      const [ax,ay]=start,[bx,by]=end,dx=bx-ax,dy=by-ay;
      const length=Math.hypot(dx,dy);
      if(length<.48)return;
      const value=n=>choice(roof,face,n);
      const weathered=roof.condition==='weathered',chance=value(50);
      const family=chance<(weathered?.33:.21)?'ivy':chance<(roof.region===2?.63:.43)?'reeds':null;
      if(!family||roof.condition==='new'&&chance>.25)return;
      const thickness=(family==='ivy'?.57:.27)+value(51)*(family==='ivy'?.30:.19);
      const span=Math.min(length*.82,(family==='ivy'?.52:.36)+value(52)*.23),u=(length-span)*(.22+value(53)*.56);
      const ox=family==='ivy'?dy/length*.022:-dy/length*.074;
      const oy=family==='ivy'?-dx/length*.022:dx/length*.074;
      const pos=(v,z)=>pr(ax+dx*v/length+ox,ay+dy*v/length+oy,z);
      const top=family==='ivy'?height+.025:height+thickness*.94;
      const form=Math.floor(value(56)*columns),p=pos(u,top),q=pos(u+span,top),r=pos(u,top-thickness);
      sprite(g,image,family,form,p,q,r,shade*.5,.98);
    }
    function quad(g,pr,corners,roof,options={}){
      const [a,b,c,d]=corners,distance=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
      const length=(distance(a,b)+distance(d,c))*.5,span=(distance(a,d)+distance(b,c))*.5;
      if(length<.65||span<.18)return;
      const mix=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f);
      const project=(u,v,lift=0)=>{
        const [x,y,z]=mix(mix(a,b,u/length),mix(d,c,u/length),v/span);
        return pr(x,y,z+lift);
      };
      g.save();g.beginPath();regionalPath(g,corners.map(p=>pr(...p)));g.clip();
      paint(g,project,length,span,roof,options);
      g.restore();
      const [start,end,farA,farB]=options.edge===0?[a,b,d,c]:[d,c,a,b];
      const depth=(p,q)=>p[0]+p[1]+q[0]+q[1];
      if(options.shelter!==false&&depth(start,end)>depth(farA,farB)+.08&&Math.abs(start[2]-end[2])<.05)
        eave(g,pr,start,end,(start[2]+end[2])*.5,roof,options);
    }
    function cachedQuad(g,pr,corners,roof,options={}){
      const snowy=options.snowy??roof.snowy,wet=options.wet??roof.wet;
      if((!snowy&&!wet)||options.shelter===false||!atlas())return;
      const {region,x,y,condition}=roof;
      const key=[region,x,y,condition,options.face,options.edge,options.shade,snowy,roof.snow,wet,corners.flat()].join('/');
      let layer=cache.get(key);
      const [ax,ay,az]=corners[0];
      if(!layer){
        const local=(x,y,z)=>[T*((x-ax)-(y-ay)),T*((x-ax)+(y-ay))*.5-(z-az)*TALLY_METRE];
        const points=corners.map(p=>local(...p));
        const topPad=wet&&!snowy?Math.ceil(TALLY_METRE*.46)+2:2;
        const left=Math.floor(Math.min(...points.map(p=>p[0])))-2,top=Math.floor(Math.min(...points.map(p=>p[1])))-topPad;
        const eavePadding=wet&&!snowy?Math.ceil(TALLY_METRE*.88)+2:2;
        const w=Math.ceil(Math.max(...points.map(p=>p[0])))-left+2;
        const h=Math.ceil(Math.max(...points.map(p=>p[1])))-top+eavePadding;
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
      const [sx,sy]=pr(ax,ay,az),scale=(pr(ax+1,ay,az)[0]-sx)/T;
      g.drawImage(layer.image,sx+layer.left*scale,sy+layer.top*scale,layer.w*scale,layer.h*scale);
    }
    function stats(){
      const image=atlas();
      return {bytes,budget,atlasReady:!!image,atlasBytes:image?image.naturalWidth*image.naturalHeight*4:0,
        drawn:{...drawn},surfaces:[...cache.values()].map(v=>v.image)};
    }
    // The same deposits sit just inside the two visible roof edges. Composite
    // once into the cached painting so the shell and its openings keep their alpha.
    function paintedSnow(g,project,b,top,region){
      const roof=plan(region,b.x,b.y);
      if(!roof.snow)return;
      g.save();
      g.globalCompositeOperation='source-atop';
      const z=top+.75;
      paint(g,(u,v)=>project(1+u,b.h-1.4+v,z-v*.4),b.w-2,1,roof,{face:1});
      paint(g,(u,v)=>project(b.w-1.4+v,1+u,z-v*.4),b.h-2,1,roof,{face:2,shade:.2});
      g.restore();
    }
    return {plan,paint,quad,eave,cachedQuad,paintedSnow,stats,snowLevel,ready:()=>!!atlas()};
  })();
