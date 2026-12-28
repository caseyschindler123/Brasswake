  // Households use the outdoor projection without changing world cells or the town chart.
  const householdStyles = [
    {wall:'#c4ac87',roof:'#a34e32',trim:'#553523',pitch:.72,form:'gable',tile:8},
    {wall:'#9caa9c',roof:'#51696b',trim:'#383e33',pitch:.53,form:'saltbox',tile:10},
    {wall:'#b6ac93',roof:'#88704e',trim:'#5c402a',pitch:.48,form:'cross',tile:10},
    {wall:'#c79b68',roof:'#a48547',trim:'#67452d',pitch:.55,form:'jerkin',tile:11},
    {wall:'#65534b',roof:'#464745',trim:'#45413d',pitch:.44,form:'shed',tile:9},
    {wall:'#a29c84',roof:'#626a77',trim:'#534b42',pitch:.50,form:'hip',tile:9},
    {wall:'#bb9063',roof:'#755740',trim:'#503d2d',pitch:1.34,form:'gable',tile:10},
    {wall:'#b5b4a3',roof:'#73555b',trim:'#555044',pitch:.61,form:'twin',tile:9},
  ];
  // The listed widths partition the roof plate. Each bay is supported by the
  // existing envelope, so the massing never takes a tile out of an occupied floor.
  const householdRoofBays = [
    [[1],[.62,.38],[.52,.48],[.25,.50,.25]],
    [[1],[.72,.28],[.36,.64],[.28,.45,.27]],
    [[1],[.69,.31],[.58,.42],[.32,.42,.26]],
    [[1],[.42,.58],[.26,.74],[.24,.52,.24]],
    [[1],[.60,.40],[.35,.65],[.31,.38,.31]],
    [[1],[.66,.34],[.56,.44],[.28,.48,.24]],
    [[1],[.52,.48],[.37,.63],[.26,.48,.26]],
    [[1],[.68,.32],[.22,.78],[.23,.54,.23]],
  ];
  const householdCondition = [
    [0,2,1,0],[3,1,2,3],[2,1,3,1],[1,2,0,1],
    [2,3,1,2],[1,2,1,3],[0,3,2,1],[0,1,0,1],
  ];
  const householdCatalogWalls='estates/catalog-walls.webp';
  const householdCatalogInterior='estates/catalog-interiors.webp';
  const householdWallCells={1:0,3:1,16:2,6:3,17:3};
  const householdFittingCells={f4_bed:0,f4_rtable:1,f4_stool:2,f4_chest:3,f4_shelf:4,f4_bench:5};
  function householdCatalogCell(path,index,columns,size){
    const source=img(path);
    if(index==null||!source.ok||!source.im.naturalWidth)return null;
    return cut(path,index%columns*size,Math.floor(index/columns)*size,size,size);
  }
  function householdRoofWeather(g,pr,vertices,condition,phase,climate,chimney){
    // The miniature uses only its baked base. Grounded deposits use the parcel.
    if(pr!==tallyView?.project)return;
    let [a,b,c,d]=vertices;
    const shaded=a[2]+b[2]<c[2]+d[2];
    if(shaded)[a,b,c,d]=[d,c,b,a];
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]),run=Math.hypot(d[0]-a[0],d[1]-a[1]);
    const roof=RoofWeather.plan(climate.region,Math.floor(Math.min(...vertices.map(p=>p[0]))),
      Math.floor(Math.min(...vertices.map(p=>p[1]))));
    roof.condition=BakedRoof.householdCondition(condition);
    const smoke=[];
    if(chimney&&Math.abs(b[0]-a[0])>.08&&Math.abs(d[1]-a[1])>.08){
      const u=(chimney[0]-a[0])/(b[0]-a[0]),v=(chimney[1]-a[1])/(d[1]-a[1]);
      if(u>0&&u<1&&v>0&&v<1)smoke.push([u*span,v*run]);
    }
    const [p,q,r]=[a,b,d].map(vertex=>pr(...vertex));
    const dx=q[0]-p[0],dy=q[1]-p[1],breadth=Math.hypot(dx,dy);
    const projectedSpan=Math.abs(dx*(r[1]-p[1])-dy*(r[0]-p[0]))/Math.max(1,breadth);
    // On a foreshortened back slope, a snow patch projects as a white seam.
    // Accumulate only on faces with usable visible depth.
    if(climate.snow&&projectedSpan<Math.max(8,run*14))return;
    RoofWeather.cachedQuad(g,pr,[a,b,c,d],roof,{face:phase,edge:1,shade:shaded?.22:.05,smoke,
      bakedBase:true,snowy:climate.snow,wet:climate.wet});
  }
  function householdMeasuredCover(g,pr,vertices,plan,condition,style,shade,finish,x,y,axis=0){
    const across=1-axis,[a,b,c,d]=vertices;
    const top=householdMix(a,b,.5),bottom=householdMix(d,c,.5);
    const run=Math.abs(bottom[across]-top[across]);
    const developed=Math.hypot(run,(bottom[2]-top[2])/TallyportPlan.tileMetres);
    const density=run>.001?developed/run:1;
    const origin=[x,y], [width,depth]=BakedRoof.metres(plan.style);
    const phase=plan.style*.167+condition*.251;
    const repeat=vertices.map(p=>[(p[axis]-origin[axis])*1.5/width+phase,
      (p[across]-origin[across])*1.5/depth*density+phase*.61]);
    const points=vertices.map(p=>pr(...p));
    let art=BakedRoof.field(plan.style,BakedRoof.householdCondition(condition));
    if(art){
      const [p,q,,r]=points,u=q[0]-p[0],v=q[1]-p[1],span=Math.hypot(u,v);
      const measureX=span/Math.max(.05,Math.abs(repeat[1][0]-repeat[0][0]));
      const measureY=Math.abs(u*(r[1]-p[1])-v*(r[0]-p[0]))/
        Math.max(.01,span*Math.abs(repeat[3][1]-repeat[0][1]));
      art=BakedRoof.filtered(art,measureX,measureY);
    }
    const uv=repeat.map(([u,v])=>[u*(art?.width??256),v*(art?.height??256)]);
    householdContinuous(g,points,uv,style.roof,null,shade,finish,art);
  }
  function householdEave(g,pr,a,b,style,depth,endGrain=false){
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const panels=Math.max(1,Math.round(span/2.3));
    for(let i=0;i<panels;i++){
      const p=householdMix(a,b,i/panels),q=householdMix(a,b,(i+1)/panels);
      const bevel=depth+((i*7+panels*3)%5-2)*.017;
      const [x,y,z]=p,[u,v,w]=q;
      const board=[pr(x,y,z+.013),pr(u,v,w+.013),pr(u,v,w-bevel),pr(x,y,z-bevel)];
      householdPanel(g,board,style.trim,15,endGrain?-.33:-.25,{variation:i+panels});
      const lip=[pr(x,y,z-.025),pr(u,v,w-.025),pr(u,v,w-.077),pr(x,y,z-.077)];
      householdPolygon(g,lip,'#d6b88e24');
      const fascia=[pr(x,y,z-bevel+.06),pr(u,v,w-bevel+.06),board[2],board[3]];
      householdPolygon(g,fascia,'#241c1980');
    }
  }
  function householdGable(g,pr,vertices,style,region,variation){
    const [a,b,c]=vertices.map(p=>pr(...p));
    const plank=region===3?16:region===7?17:region-1;
    householdPanel(g,[a,b,c],style.wall,plank,-.29,{variation,repeat:2});
    if(![3,7].includes(region))return;
    const [p,q,r]=vertices;
    const mid=householdMix(p,q,.5),half=.067,span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    const lo=householdMix(p,q,.5-half/span),hi=householdMix(p,q,.5+half/span);
    householdPanel(g,householdWall(pr,lo,hi,mid[2]+.07,r[2]-.16),style.trim,15,-.26);
    for(const [start,stop] of [[p,r],[q,r]])householdEave(g,pr,start,stop,style,.20,true);
  }
  function householdStyleRoof(g,pr,{x,y,w,h},eaves,plan,style,finish,wallFinish,panel,partIndex,climate) {
    const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
    const bays=householdRoofBays[plan.style-1][tier];
    const condition=householdCondition[plan.style-1][tier];
    const over=[.40,.47,.47,.39,.27,.32,.76,.34][plan.style-1];
    const north=y-over,south=y+h+over;
    const pitch=Math.min(h,w)*style.pitch*.48;
    const anchoredRoof=(vertices,shade,condition,phase,chimney)=>{
      householdMeasuredCover(g,pr,vertices,plan,condition,style,shade,finish,x,y);
      householdRoofWeather(g,pr,vertices,condition,phase,climate,chimney);
    };
    let join=x-over;
    bays.forEach((fraction,index)=>{
      const next=index===bays.length-1?x+w+over:join+w*fraction;
      const west=join-(index?.10:0),east=next+(index===bays.length-1?0:.11);
      const primary=fraction===Math.max(...bays);
      const base=eaves+(primary?0:.08);
      const height=pitch*(primary?1:plan.style===2?.47:plan.style===3?.48:.61);
      const split=style.form==='saltbox'?.67:style.form==='shed'?.31:.5;
      const ridge=north+(south-north)*split;
      const hip=[6,8].includes(plan.style)?Math.min(1.05,(east-west)*.24):style.form==='jerkin'?.38:0;
      const left=west+hip,right=east-hip;
      const b=pr(east,north,base),c=pr(east,south,base),r=pr(right,ridge,base+height);
      const phase=plan.style*23+tier*11+index*19+partIndex*47;
      const chimney=primary&&index===bays.indexOf(Math.max(...bays))
        ?[west+(east-west)*.49,ridge+(south-ridge)*.22]:null;
      if(plan.style===5){
        const monitors=primary?(tier>=2?2:1):1;
        for(let m=0;m<monitors;m++){
          const y0=north+(south-north)*m/monitors, y1=north+(south-north)*(m+1)/monitors;
          const high=base+height*(primary?.86:.52), hood=high+.16;
          anchoredRoof([[west,y0,base],[east,y0,base],[east,y1,high],[west,y1,high]],-.21,condition,phase+m*37,chimney);
          householdBrick(g,pr,[west,y1],[east,y1],base,high,phase+m);
          householdPanel(g,[pr(east,y0,base),pr(east,y1,base),pr(east,y1,high)],
            style.trim,13,-.26,{variation:phase+m});
          const slats=Math.max(1,Math.floor((east-west)/.9));
          for(let j=0;j<slats;j++){
            const x0=west+(east-west)*(j+.22)/slats,x1=west+(east-west)*(j+.79)/slats;
            householdPolygon(g,householdWall(pr,[x0,y1+.013],[x1,y1+.013],high-.31,high-.11),'#262d31');
          }
          panel(householdBox(pr,west-.035,y1-.10,east-west+.07,.34,hood),-.22,phase+m);
          householdPanel(g,householdWall(pr,[west,y1+.24],[east,y1+.24],high-.035,hood),style.trim,13,-.31);
        }
      }else if(plan.style===6&&!primary){
        const terrace=base+.19;
        householdTerraceFloor(g,pr,west,north,east-west,south-north,terrace,plan.style);
        for(const [a,b] of [[[west,south],[east,south]],[[east,north],[east,south]]]){
          householdContinuousWall(g,pr,a,b,base-.025,terrace,a,'#777266',5,-.25);
        }
        const left=west+.085,right=east-.085,top=north+.085,bottom=south-.085;
        const side=index===0?left:right;
        householdDeckGuard(g,pr,[left,top],[right,top],[0,1],terrace,plan.style);
        householdDeckGuard(g,pr,[side,top],[side,bottom],[index===0?1:-1,0],terrace,plan.style);
        householdDeckGuard(g,pr,[left,bottom],[right,bottom],[0,-1],terrace,plan.style);
      }else{
        anchoredRoof([[west,north,base],[east,north,base],[right,ridge,base+height],[left,ridge,base+height]],-.25,condition,phase+17);
        anchoredRoof([[left,ridge,base+height],[right,ridge,base+height],[east,south,base],[west,south,base]],-.02,condition,phase+41,chimney);
        if(hip)panel([b,c,r],-.20,phase+7,condition);
        else householdGable(g,pr,[[east,north,base],[east,south,base],[right,ridge,base+height]],
          style,plan.style,phase);
      }
      // Construct the eave under the actual roof edge. Short fascia boards
      // break the silhouette subtly without moving the roof or fitted doorway.
      householdEave(g,pr,[west,south,base],[east,south,base],style,plan.style===7?.34:.24);
      if(hip||plan.style===5||plan.style===6&& !primary){
        householdEave(g,pr,[east,north,base],[east,south,base],style,.22,true);
      }else{
        householdEave(g,pr,[east,north,base],[right,ridge,base+height],style,.24,true);
        householdEave(g,pr,[right,ridge,base+height],[east,south,base],style,.24,true);
      }
      if(primary&&[1,3,7].includes(plan.style)&&tier>0){
        const middle=west+(east-west)*.57,half=Math.min(1.07,(east-west)*.29);
        const edge=plan.style===7?.29:.12;
        const yTip=south+edge,yJoin=ridge+(south-ridge)*.42,peak=base+height*.58;
        householdMeasuredCover(g,pr,[[middle-half,yTip,base],[middle-half,south,base],
          [middle,yJoin,peak],[middle,yTip,peak]],plan,condition,style,-.11,finish,x,y,1);
        householdMeasuredCover(g,pr,[[middle,yTip,peak],[middle,yJoin,peak],
          [middle+half,south,base],[middle+half,yTip,base]],plan,condition,style,-.24,finish,x,y,1);
        householdGable(g,pr,[[middle-half,yTip,base],[middle+half,yTip,base],[middle,yTip,peak]],style,plan.style,phase+11);
      }
      if(primary&&plan.style===8&&tier>=1){
        const cx=west+(east-west)*.50, cy=ridge-.21, width=Math.min(1.4,(east-west)*.53);
        const bottom=base+height-.67,top=bottom+(tier===3?1.48:1.12),deep=.71;
        householdPanel(g,householdWall(pr,[cx-width/2,cy+deep],[cx+width/2,cy+deep],bottom,top),
          style.wall,13,-.11,{variation:phase});
        householdPanel(g,householdWall(pr,[cx+width/2,cy],[cx+width/2,cy+deep],bottom,top),
          style.wall,13,-.29,{variation:phase+4});
        const crown=pr(cx,cy+deep/2,top+.58);
        const rim=householdBox(pr,cx-width/2-.08,cy-.09,width+.16,deep+.17,top);
        for(const i of [0,1,2,3])panel([rim[i],rim[(i+1)%4],crown],i===2?-.08:-.25,phase+i);
      }
      if(primary&&index===bays.indexOf(Math.max(...bays))){
        const cx=west+(east-west)*.49,cy=ridge+(south-ridge)*.22;
        const flue=plan.style===5?.71:.51;
        const heel=plan.style===5?base+height*.45:base+height*(1-(cy-ridge)/(south-ridge))-.15;
        const crown=heel+(plan.style===5?2.10+.18*tier:.91);
        householdPanel(g,householdWall(pr,[cx,cy+.40],[cx+flue,cy+.40],heel,crown),
          style.wall,plan.style-1,-.21,{variation:phase});
        householdPanel(g,householdWall(pr,[cx+flue,cy],[cx+flue,cy+.40],heel,crown),
          style.wall,plan.style-1,-.38,{variation:phase+4});
        if(plan.style===5){
          householdBrick(g,pr,[cx,cy+.41],[cx+flue,cy+.41],heel,crown,phase+7);
          householdBrick(g,pr,[cx+flue+.007,cy],[cx+flue+.007,cy+.41],heel,crown,phase+8,-.13);
        }
        householdPanel(g,householdBox(pr,cx-.055,cy-.055,flue+.11,.51,crown),style.trim,13,-.28);
        householdPolygon(g,householdBox(pr,cx+.08,cy+.07,flue-.16,.26,crown+.012),'#251e1a');
      }
      join=next;
    });
  }
  function householdAnnexRoof(g,pr,{x,y,w,h},eaves,plan,style,variant,climate,finish){
    const barn=plan.style===3;
    const base=eaves-.03,rear=y-.16,front=y+h+(barn?.40:.23),east=x+w+.17,west=x-.17;
    const crest=base+Math.max(.48,Math.min(w,h)*(barn?(variant===1?.77:.61):style.pitch*.63));
    const ridge=(east+west)/2;
    const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
    const condition=householdCondition[plan.style-1][tier]??3;
    const westSlope=[[west,rear,base],[ridge,rear,crest],[ridge,front,crest],[west,front,base]];
    const eastSlope=[[ridge,rear,crest],[east,rear,base],[east,front,base],[ridge,front,crest]];
    householdMeasuredCover(g,pr,[westSlope[0],westSlope[3],westSlope[2],westSlope[1]],plan,condition,style,-.16,finish,x,y,1);
    householdMeasuredCover(g,pr,[eastSlope[0],eastSlope[3],eastSlope[2],eastSlope[1]],plan,condition,style,-.26,finish,x,y,1);
    householdRoofWeather(g,pr,[westSlope[1],westSlope[2],westSlope[3],westSlope[0]],condition,21+variant*47+tier*13,climate);
    householdRoofWeather(g,pr,[eastSlope[0],eastSlope[3],eastSlope[2],eastSlope[1]],condition,37+variant*47+tier*13,climate);
    householdGable(g,pr,[[west,front,base],[east,front,base],[ridge,front,crest]],style,plan.style,variant);
    if(barn){
      const gableY=front+.013,span=east-west;
      const left=[ridge-span*.20,gableY],right=[ridge+span*.20,gableY];
      householdPanel(g,householdWall(pr,left,right,base+.14,base+.47),style.trim,15,-.23);
    }
    householdEave(g,pr,[east,rear,base],[east,front,base],style,.25,true);
    householdEave(g,pr,[west,front,base],[east,front,base],style,.24);
  }
  function householdPolygon(g,points,fill,stroke) {
    g.beginPath();
    for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);
    g.closePath();
    if(fill){g.fillStyle=fill;g.fill();}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=.65;g.stroke();}
  }
  const householdMaterialSwatches=new Map();
  function householdSwatch(tile){
    const atlas=img('estates/household-materials.png');
    if(!atlas.ok)return null;
    const packed=householdCatalogCell(householdCatalogWalls,householdWallCells[tile],2,192);
    if(packed)return packed;
    if(tile>15)tile=15;
    if(householdMaterialSwatches.has(tile))return householdMaterialSwatches.get(tile);
    const size=Math.round(atlas.im.naturalWidth/4), stride=size-28, overlap=13, off=6;
    const source=mk(size,size), guide=source.getContext('2d',{willReadFrequently:true});
    guide.drawImage(atlas.im,(tile%4)*size,Math.floor(tile/4)*size,size,size,0,0,size,size);
    const input=guide.getImageData(0,0,size,size).data;
    const swatch=mk(stride,stride), brush=swatch.getContext('2d'), output=brush.createImageData(stride,stride);
    for(let y=0;y<stride;y++)for(let x=0;x<stride;x++){
      const tx=Math.max(0,1-x/overlap),ty=Math.max(0,1-y/overlap);
      const p=((y+off)*size+x+off)*4;
      const q=tx?p+stride*4:p,r=ty?p+stride*size*4:p,t=ty?q+stride*size*4:q;
      const i=(y*stride+x)*4;
      for(let c=0;c<3;c++)output.data[i+c]=input[p+c]*(1-tx)*(1-ty)+input[q+c]*tx*(1-ty)+
        input[r+c]*(1-tx)*ty+input[t+c]*tx*ty;
      output.data[i+3]=255;
    }
    brush.putImageData(output,0,0);
    householdMaterialSwatches.set(tile,swatch);
    return swatch;
  }
  function householdContinuous(g,points,uv,color,tile,shade,finish,art=null){
    householdPolygon(g,points,color);
    const swatch=art||(tile==null?null:householdSwatch(tile));
    if(swatch){
      const [p,q]=points,s=points.at(-1);
      const [[u,v],[uq,vq]]=uv,[us,vs]=uv.at(-1);
      const du=uq-u,dv=vq-v,eu=us-u,ev=vs-v,det=du*ev-dv*eu;
      if(Math.abs(det)>.00001){
        const x=q[0]-p[0],y=q[1]-p[1],wx=s[0]-p[0],wy=s[1]-p[1];
        const a=(x*ev-wx*dv)/det,b=(y*ev-wy*dv)/det,c=(wx*du-x*eu)/det,d=(wy*du-y*eu)/det;
        const pattern=g.createPattern(swatch,'repeat');
        g.save();g.clip();if(art)g.imageSmoothingEnabled=true;
        g.transform(a,b,c,d,p[0]-a*u-c*v,p[1]-b*u-d*v);
        const xs=uv.map(p=>p[0]),ys=uv.map(p=>p[1]);
        g.fillStyle=pattern;
        g.fillRect(Math.min(...xs)-1,Math.min(...ys)-1,Math.max(...xs)-Math.min(...xs)+2,
          Math.max(...ys)-Math.min(...ys)+2);
        g.restore();
      }
    }
    if(shade)householdPolygon(g,points,shade>0?'rgba(255,233,192,'+shade+')':'rgba(25,17,21,'+-shade+')');
    if(finish){g.save();g.globalAlpha*=.36;householdPolygon(g,points,finish);g.restore();}
  }
  function householdContinuousWall(g,pr,a,b,low,high,anchor,style,tile,shade,finish){
    const scale=Object.hasOwn(householdWallCells,tile)?96:48;
    const u=Math.hypot(a[0]-anchor[0],a[1]-anchor[1])*scale;
    const v=Math.hypot(b[0]-anchor[0],b[1]-anchor[1])*scale;
    const uv=[[u,-low*scale],[v,-low*scale],[v,-high*scale],[u,-high*scale]];
    householdContinuous(g,householdWall(pr,a,b,low,high),uv,style,tile,shade,finish);
  }
  function householdDeckFinish(g,pr,x,y,w,h,z,color,shade,tile=13,density=58){
    const uv=[[x*density,y*density],[(x+w)*density,y*density],
      [(x+w)*density,(y+h)*density],[x*density,(y+h)*density]];
    householdContinuous(g,householdBox(pr,x,y,w,h,z),uv,color,tile,shade);
  }
  const householdGuardStyles=[
    {post:'#74604a',rail:'#4e4237',tile:15},
    {post:'#665746',rail:'#5b4e3e',tile:15},
    {post:'#967955',rail:'#6d5439',tile:15},
    {post:'#9e8667',rail:'#46443c',tile:13,base:.27},
    {post:'#53433d',rail:'#343738',tile:4,base:.23},
    {post:'#726d62',rail:'#655d51',tile:5,base:.63},
    {post:'#846448',rail:'#604933',tile:15},
    {post:'#af9e83',rail:'#504b43',tile:13,base:.30},
  ];
  function householdDeckGuard(g,pr,a,b,inward,z,region){
    const style=householdGuardStyles[region-1];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(length<.10)return;
    const [ix,iy]=inward, shift=(p,d)=>[p[0]+ix*d,p[1]+iy*d];
    const along=(d,n=0)=>shift(householdMix(a,b,d/length),n);
    const surface=(p,q,depth,height)=>[pr(...p,height),pr(...q,height),
      pr(...shift(q,depth),height),pr(...shift(p,depth),height)];
    const band=(p,q,depth,low,high,color,tile,shade)=>{
      const face=ix+iy>0?depth:0;
      householdContinuousWall(g,pr,shift(p,face),shift(q,face),low,high,a,color,tile,shade);
      householdContinuousWall(g,pr,q,shift(q,depth),low,high,q,color,tile,shade-.14);
      householdPolygon(g,surface(p,q,depth,high),color);
      householdPolygon(g,surface(p,q,depth,high),'#f2d9a827');
    };
    const shade=ix?-.23:-.10;
    if(style.base){
      const top=z+style.base;
      band(a,b,.15,z,top-.05,style.post,style.tile,shade);
      band(shift(a,-.025),shift(b,-.025),.20,top-.05,top,style.post,style.tile,shade+.045);
    }
    const solid=region===6;
    const height=z+(solid?.76:.92);
    const count=Math.max(1,Math.ceil(length/(solid?1.62:1.47)));
    if(!solid){
      const rail=style.tile===15?15:null;
      const bottom=z+(style.base||.23)+.055;
      const high=height-.16;
      band(along(0,.058),along(length,.058),.055,bottom,bottom+.047,style.rail,rail,shade);
      const upright=Math.max(2,Math.ceil(length/(style.tile===15?.36:.285)));
      for(let i=1;i<upright;i++){
        const d=length*i/upright,half=style.tile===15?.030:.019;
        band(along(d-half,.068),along(d+half,.068),.043,bottom,high,style.rail,rail,shade-.06);
      }
      band(along(0,.036),along(length,.036),.096,high-.04,high+.025,style.rail,rail,shade);
    }
    const width=solid?.20:style.tile===15?.115:.18;
    for(let i=0;i<=count;i++){
      const center=length*i/count;
      const left=Math.max(0,center-width/2),right=Math.min(length,center+width/2);
      const p=along(left,.007),q=along(right,.007);
      band(p,q,.145,z+.01,height-.063,style.post,style.tile,shade-.025);
      band(shift(p,-.022),shift(q,-.022),.187,height-.063,height,style.post,style.tile,shade+.025);
    }
  }
  function householdTerraceFloor(g,pr,x,y,w,h,z,region){
    const timber=[1,2,3,7].includes(region);
    const color=timber?'#857257':region===6?'#827e70':'#a39175';
    householdDeckFinish(g,pr,x,y,w,h,z,color,-.12,timber?15:13,timber?64:87);
    if(region===6)householdPolygon(g,householdBox(pr,x,y,w,h,z),'#52585e63');
    const band=.13;
    const bottom=householdBox(pr,x,y+h-band,w,band,z+.001);
    const side=householdBox(pr,x,y,band,h-band,z+.001);
    householdPolygon(g,bottom,'#3e2e2334');
    householdPolygon(g,side,'#3e2e2328');
  }
  function householdTerraceEdges(tx,ty,w,h,front){
    const right=tx+w,bottom=ty+h;
    return front?[[[tx,bottom],[right,bottom],[0,-1]]]:
      [[[tx,ty],[right,ty],[0,1]],[[tx,ty],[tx,bottom],[1,0]]];
  }
  const householdAldermootFloors=new Map();
  function householdAldermootPaving(g,w,h,center,floor){
    // Store a dressed limestone backing per floor treatment. The cutaway and
    // apertures apply their own geometry clips to this same dry surface.
    const reach=center==null?0:floor?1.65:2.30;
    const key=[w,h,center,reach].join('/');
    const saved=householdAldermootFloors.get(key);
    if(saved){g.drawImage(saved,0,0,w,h);return;}
    const stone='#b2a18a';
    if(!householdSwatch(13)){g.fillStyle=stone;g.fillRect(0,0,w,h);return;}
    const canvas=document.createElement('canvas');
    const scale=24;
    canvas.width=Math.ceil(w*scale);canvas.height=Math.ceil(h*scale);
    const buffer=canvas.getContext('2d');
    buffer.scale(scale,scale);
    householdPavingCourses(buffer,w,h,stone);
    if(reach){
      const start=floor?2.3:1.8, end=h-1.1, left=center-reach/2;
      buffer.fillStyle='#86705737';buffer.fillRect(left,start,reach,end-start);
      buffer.strokeStyle='#79685481';buffer.lineWidth=.041;
      buffer.strokeRect(left,start,reach,end-start);
    }
    if(householdAldermootFloors.size>=6)householdAldermootFloors.delete(householdAldermootFloors.keys().next().value);
    householdAldermootFloors.set(key,canvas);
    g.drawImage(canvas,0,0,w,h);
  }
  function householdPavingCourses(g,w,h,stone){
    householdDeckFinish(g,(x,y)=>[x,y],0,0,w,h,0,stone,-.19);
    g.fillStyle='#ae9d8790';g.fillRect(0,0,w,h);
    const row=.65, length=1.31;
    for(let j=0;j*row<h;j++){
      const y=j*row;
      for(let i=-1;i*length<w;i++){
        const x=i*length+((j%2)*.54);
        const shade=[.02,.05,-.035,.09,-.065,.03][((19+i*3+j*5)%6+6)%6];
        g.fillStyle=shade>0?'rgba(255,231,191,'+shade+')':'rgba(50,40,36,'+-shade+')';
        g.fillRect(x,y,length-.021,row-.018);
        g.fillStyle='#685d514b';
        g.fillRect(x,y+row-.023,length,.023);
        g.fillRect(x+length-.023,y,.023,row);
      }
    }
  }
  async function householdSeamProof(canvas,scale,brick=false){
    if(!await img('estates/household-materials.png').p)return null;
    const g=canvas.getContext('2d'), w=canvas.width,h=canvas.height/2;
    const pr=(x,y,z)=>[8+x*26*scale, h-10+(x+y)*5*scale-z*19*scale];
    const a=[0,0],b=[7,0];
    const paint=brick?(p,q)=>householdBrick(g,pr,p,q,0,2.6,0)
      :(p,q)=>householdContinuousWall(g,pr,p,q,0,2.6,a,'#ad9983',7,0);
    paint(a,b);
    const whole=g.getImageData(0,0,w,h).data;
    g.save();g.translate(0,h);
    paint(a,[3.19,0]);paint([3.11,0],b);
    g.restore();
    const fragments=g.getImageData(0,h,w,h).data;
    let max=0,total=0,missing=0,samples=0;
    for(let x=Math.floor(pr(3,0,0)[0]);x<pr(3.3,0,0)[0];x++){
      const from=Math.max(0,Math.floor(pr(3.3,0,2.4)[1]));
      const to=Math.min(h-1,Math.floor(pr(3,0,.22)[1]));
      for(let y=from;y<to;y++){
        const i=(y*w+x)*4;
        for(let c=0;c<3;c++){
          const difference=Math.abs(whole[i+c]-fragments[i+c]);
          max=Math.max(max,difference);total+=difference;
        }
        if(whole[i+3]===255&&fragments[i+3]<253)missing++;
        samples++;
      }
    }
    return {max,mean:total/(samples*3),missing,samples};
  }
  function householdPanel(g,points,color,tile,shade=0,{repeat=1,variation=0,finish,condition=1}={}) {
    const material=householdCatalogCell(householdCatalogWalls,householdWallCells[tile],2,192);
    if(material&&points.length>=3){
      const [p,q]=points,r=points.at(-1),u=Math.hypot(q[0]-p[0],q[1]-p[1])*4,
        v=Math.hypot(r[0]-p[0],r[1]-p[1])*5;
      const uv=points.length===4?[[0,0],[u,0],[u,v],[0,v]]:[[0,0],[u,0],[u*.5,v]];
      householdContinuous(g,points,uv,color,tile,shade,finish,material);
      return;
    }
    if(tile>15)tile=15;
    const atlas=img('estates/household-materials.png');
    householdPolygon(g,points,color);
    if(atlas.ok&&tile!=null&&points.length>=3){
      const [p,q]=points, s=points.at(-1), size=atlas.im.naturalWidth/4;
      g.save();
      g.clip();
      const [a,b]=q.map((v,i)=>v-p[i]), [c,d]=s.map((v,i)=>v-p[i]);
      g.transform(a,b,c,d,...p);
      const pad=4+(variation%5)*1.4, sample=size-19;
      const sx=(tile%4)*size+pad,sy=Math.floor(tile/4)*size+(12-pad);
      let fromX=0, fromY=0, toX=repeat, toY=repeat;
      const det=a*d-b*c;
      if(points.length===4&&Math.abs(det)>.01){
        // A hipped roof is a trapezoid. Tile across its full clipped surface,
        // including the part beyond the affine unit square at the wider eave.
        const [x,y]=points[2].map((v,i)=>v-p[i]);
        const u=clamp((d*x-c*y)/det,-2,3),v=clamp((a*y-b*x)/det,-2,3);
        fromX=Math.min(0,Math.floor(u*repeat));toX=Math.max(repeat,Math.ceil(u*repeat));
        fromY=Math.min(0,Math.floor(v*repeat));toY=Math.max(repeat,Math.ceil(v*repeat));
      }
      for(let row=fromY;row<toY;row++)for(let col=fromX;col<toX;col++){
        const phase=((col*31+row*43+variation*17)%9+9)%9;
        g.drawImage(atlas.im,sx+phase/2,sy+(8-phase)/2,sample,sample,col/repeat,row/repeat,1.002/repeat,1.002/repeat);
        if(condition===3&&phase<3||condition===2&&phase===7){
          g.fillStyle=condition===3?'#352e2630':'#dbc1a12a';
          g.fillRect(col/repeat,row/repeat,1.002/repeat,1.002/repeat);
        }
      }
      g.restore();
    }
    if(shade)householdPolygon(g,points,shade>0?'rgba(255,233,192,'+shade+')':'rgba(25,17,21,'+-shade+')');
    if(finish){g.save();g.globalAlpha=.36;householdPolygon(g,points,finish);g.restore();}
  }
  const householdBox = (pr,x,y,w,h,z) => [pr(x,y,z),pr(x+w,y,z),pr(x+w,y+h,z),pr(x,y+h,z)];
  function householdWall(pr,a,b,low,high) {
    return [pr(...a,low),pr(...b,low),pr(...b,high),pr(...a,high)];
  }
  const householdMix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  function householdBrick(g,pr,a,b,lo,hi,phase,shade=0) {
    const face=householdWall(pr,a,b,lo,hi);
    householdPanel(g,face,'#504742',null,shade-.04);
    const axis=Math.abs(b[0]-a[0])>=Math.abs(b[1]-a[1])?0:1;
    const min=Math.min(a[axis],b[axis]),max=Math.max(a[axis],b[axis]);
    const span=b[axis]-a[axis],width=.42,height=.18;
    if(Math.abs(span)<.001)return;
    const pigments=['#63544b','#69574e','#655752','#594c46','#715b4e','#5d514a','#685c55','#775e50'];
    for(let row=Math.floor(lo/height);row*height<hi;row++){
      const z=Math.max(lo,row*height+.011),top=Math.min(hi,(row+1)*height-.011);
      if(top<=z)continue;
      const shift=(row%2)*width/2;
      for(let column=Math.floor((min-shift)/width);column*width+shift<max;column++){
        const left=Math.max(min,column*width+shift+.013);
        const right=Math.min(max,(column+1)*width+shift-.013);
        if(right<=left)continue;
        const p=householdMix(a,b,(left-a[axis])/span),q=householdMix(a,b,(right-a[axis])/span);
        // Sample the whole brick in structure space, including across a depth cut.
        const hash=Math.imul(row+phase,1597334677)^Math.imul(column,3812015801);
        const color=pigments[(hash^(hash>>>16))&7];
        householdPolygon(g,householdWall(pr,p,q,z,top),color);
      }
    }
    // A single continuous wash gives the brick and mortar fired surface
    // variation without stamping another masonry bond over each depth slice.
    const scale=66, offset=a[1-axis]*11;
    const u=a[axis]*scale+offset,v=b[axis]*scale+offset;
    g.save();
    g.globalAlpha*=.42;
    g.globalCompositeOperation='soft-light';
    householdContinuous(g,face,[[u,-lo*scale],[v,-lo*scale],[v,-hi*scale],[u,-hi*scale]],null,4,0);
    g.restore();
    if(shade)householdPolygon(g,face,'rgba(16,14,16,'+Math.abs(shade)+')');
  }
  const householdWindowRooms=new WeakMap();
  const householdApertureCache=new Map();
  const HOUSEHOLD_WINDOW_BYTES=3*1024*1024;
  let householdApertureBytes=0;
  const householdWindowMetrics=()=>({
    samples:tallyView?.householdWindows?.samples||[],shutters:tallyView?.householdWindows?.shutters||[],
    roofs:tallyView?.householdWindows?.roofs||[],bytes:householdApertureBytes,entries:householdApertureCache.size,
  });
  function householdWindowFrame(){
    return tallyView.householdWindows||={homes:new Map(),samples:[],shutters:[],roofs:[]};
  }
  function householdActorHome(e){
    if(!world||map!==world)return null;
    if(e.venueFloor?.type==='estate')return e.venueFloor.building;
    const cell=Math.round(e.fy)*world.w+Math.round(e.fx);
    const b=world.estates?.building.get(cell);
    return b?.walkInEstate&&buildingContains(b,e.fx,e.fy,false)?b:null;
  }
  function householdWindowReach(e){
    const owner=householdActorHome(e);
    const viewer=householdActorHome(P);
    if(owner===viewer||e.kind==='myhome')return true;
    const home=owner||viewer;
    if(owner&&viewer||!home?.doorMotion?.[0]?.open||home.doorMotion[0].amount<.55)return false;
    const {sill,left,right}=householdSill(home),dy=e.fy-P.fy;
    if(Math.abs(dy)<.001)return false;
    const cross=(sill-P.fy-.5)/dy;
    const x=P.fx+.5+(e.fx-P.fx)*cross;
    return cross>0&&cross<1&&x>=left&&x<=right;
  }
  function householdWindowActor(e,list,start,b){
    if(!b||e.hidden||e.furnishingAnchor||!e.npcLook&&!e.spr?.doll)return;
    const frame=tallyView.householdWindows?.homes.get(b);
    if(!frame||frame.inside)return;
    for(let i=start;i<list.length;i++){
      const layer=list[i];
      if(!layer[1])continue;
      frame.actors.push({layer,floor:e.venueFloor?.floor||0,depth:e.fx+e.fy+1});
      layer.householdWindowOnly=true;
    }
  }
  function householdFurniture(g,preferred,fallback,w,h,x,y){
    const image=householdCatalogCell(householdCatalogInterior,householdFittingCells[preferred],3,128);
    if(!image){g.drawImage(fallback,x-w/2,y-h,w,h);return;}
    const size=Math.max(w,h)*1.10;
    g.drawImage(image,x-size/2,y-size*.974,size,size);
  }
  function householdRoomFittings(room){
    const view=worldView(room);
    if(householdWindowRooms.has(view))return householdWindowRooms.get(view);
    const furniture=[],partitions=[],rugs=[];
    for(const item of view.furniture){
      if(item.piece?.endsWith('_rug'))continue;
      const w=lw(item.image), h=lh(item.image);
      furniture.push({image:item.image,piece:item.piece,w,h,x:(item.x+w/2)/T,y:item.sortY/T});
    }
    for(const {p,x,y} of room.furniture||[]){
      if(!p.endsWith('_rug'))continue;
      const image=worldPiece(p)||worldPiece('f1_rug');
      if(image)rugs.push({image,x,y,w:lw(image)/T,h:lh(image)/T});
    }
    for(let y=1;y<room.h-1;y++)for(let x=1;x<room.w-1;x++){
      if(room.plan.tiles[y*room.w+x]===Buildings.WALL)partitions.push([x,y]);
    }
    const result={floor:view.floor,furniture,partitions,rugs};
    householdWindowRooms.set(view,result);
    return result;
  }
  function householdRoomThroughWindow(g,pr,data,polygon,key){
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
    const left=Math.min(...xs),top=Math.min(...ys);
    const width=Math.ceil(Math.max(...xs)-left)+1,height=Math.ceil(Math.max(...ys)-top)+1;
    if(!data.preview&&(left>vw||top>vh||left+width<0||top+height<0))return;
    const ox=Math.round(cam.x*K)/K,oy=Math.round(cam.y*K)/K;
    const live=data.frame.actors.some(actor=>{
      if(actor.floor!==data.floor)return false;
      const {layer}=actor,[,image,x,y,,scale]=layer;
      const w=lw(image)*(scale||1),h=layer.drawnHeight??lh(image)*(scale||1);
      return x-ox<left+width&&x-ox+w>left&&y-oy<top+height&&y-oy+h>top;
    });
    let sample;
    if(live||data.preview){
      sample=householdPaintWindowRoom(g,pr,data,polygon);
    }else{
      const zoomKey=tallyView.weight.toFixed(4);
      const {b,floor,side}=data;
      const id=[b.home.id,b.home.blueprint,b.home.householdLayout,b.x,b.y,b.w,b.h,floor,side,key,artVer,zoomKey].join('/');
      let cached=householdApertureCache.get(id);
      if(cached){
        householdApertureCache.delete(id);householdApertureCache.set(id,cached);
      }else{
        const scale=2,image=mk(width*scale,height*scale),brush=image.getContext('2d');
        brush.scale(scale,scale);brush.translate(-left,-top);
        sample=householdPaintWindowRoom(brush,pr,data,polygon);
        cached={image,width,height,bytes:image.width*image.height*4,furnishings:sample.furnishings};
        householdApertureCache.set(id,cached);householdApertureBytes+=cached.bytes;
        while(householdApertureBytes>HOUSEHOLD_WINDOW_BYTES&&householdApertureCache.size>1){
          const old=householdApertureCache.keys().next().value;
          householdApertureBytes-=householdApertureCache.get(old).bytes;
          householdApertureCache.delete(old);
        }
      }
      g.drawImage(cached.image,left,top,cached.width,cached.height);
      sample={actors:0,centered:0,upperBody:0,furnishings:cached.furnishings};
    }
    if(!data.preview&&environmentLight.night>.02)
      householdPolygon(g,polygon,`rgba(255,181,89,${environmentLight.night*.26})`);
    if(data.frame.metrics.length<300)data.frame.metrics.push({id:data.b.home.id,floor:data.floor,
      side:data.side,light:data.light,...sample,bounds:[left,top,left+width,top+height],opening:polygon});
  }
  function householdPaintWindowRoom(g,pr,data,polygon){
    const {b,floor,base,grade,style}=data;
    const room=data.preview?householdPreviewWindowRoom(b,floor)
      :floor?venueRoom(b.estateStairs[floor-1]).blds[0]:b;
    const cached=householdRoomFittings(room),{x,y,w,h}=b;
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
    const bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
    const overlaps=(l,t,r,b)=>r>bounds[0]&&b>bounds[1]&&l<bounds[2]&&t<bounds[3];
    const draw=[], project=(u,v,z=0)=>pr(x+u,y+v,base+z);
    g.save();
    householdPolygon(g,polygon,'#413126');g.clip();
    // Cached floor and rugs are registered to the same floor plane as the cutaway.
    const origin=project(0,0),east=project(1,0),south=project(0,1);
    g.save();
    householdPolygon(g,grade.map(p=>pr(...p,base)));g.clip();
    g.transform(east[0]-origin[0],east[1]-origin[1],south[0]-origin[0],south[1]-origin[1],...origin);
    if(data.region===8){
      const {left,right}=householdSill(b);
      const aisle=b.home?.blueprint==='8-castle'?(left+right)/2-x:null;
      householdAldermootPaving(g,w,h,aisle,floor);
    }else g.drawImage(cached.floor,0,0,w,h);
    for(const item of cached.rugs)g.drawImage(item.image,item.x-item.w/2,item.y-item.h,item.w,item.h);
    g.restore();
    for(const item of cached.furniture){
      const [px,py]=project(item.x,item.y);
      if(overlaps(px-item.w/2,py-item.h,px+item.w/2,py))
        draw.push([item.x+item.y,()=>householdFurniture(g,item.piece,item.image,item.w,item.h,px,py)]);
    }
    let placed=0;
    if(!data.preview)householdLayers(b.home,floor,(piece,geo)=>{
      const [px,py]=project(geo.x,geo.y,geo.z*1.5);
      if(!overlaps(px-44,py-48,px+44,py+8))return;
      placed++;
      draw.push([piece.shape==='rug'?-1:geo.sortX+geo.sortY+geo.z*.005,()=>{
        g.save();householdPiecePaint(g,b.home,piece,geo,project);g.restore();
      }]);
    },false);
    for(const [u,v] of cached.partitions){
      // The two exposed faces of the same wall tile occlude moving figures.
      for(const [a,c] of [[[u,v+1],[u+1,v+1]],[[u+1,v],[u+1,v+1]]]){
        const points=householdWall(project,a,c,0,2.3);
        const [px,py]=points[0], [qx,qy]=points[2];
        if(overlaps(Math.min(px,qx),Math.min(py,qy),Math.max(px,qx),Math.max(py,qy)))
          draw.push([(a[0]+a[1]+c[0]+c[1])/2,()=>householdPanel(g,points,style.wall,data.region-1,-.29)]);
      }
    }
    let seenActors=0,centered=0,upperBody=0;
    const ox=Math.round(cam.x*K)/K,oy=Math.round(cam.y*K)/K;
    for(const actor of data.frame.actors){
      if(actor.floor!==floor)continue;
      const [,image,ax,ay,flip,scale,,alpha]=actor.layer;
      const px=ax-ox,py=ay-oy,aw=lw(image)*(scale||1),ah=actor.layer.drawnHeight??lh(image)*(scale||1);
      if(!overlaps(px,py,px+aw,py+ah))continue;
      seenActors++;
      if(tallyPointInFace(px+aw*.5,py+ah*.42,polygon))centered++;
      if(image.height>image.width*.85&&typeof image.getContext==='function'){
        const bounds=actorBounds(image);
        const middle=px+aw*(flip?1-(bounds.left+bounds.right)/(2*image.width):(bounds.left+bounds.right)/(2*image.width));
        const head=py+ah*(bounds.top+(bounds.bottom-bounds.top)*.16)/image.height;
        const torso=py+ah*(bounds.top+(bounds.bottom-bounds.top)*.43)/image.height;
        if(tallyPointInFace(middle,head,polygon)||tallyPointInFace(middle,torso,polygon))upperBody++;
      }
      draw.push([actor.depth-x-y,()=>{
        g.save();g.globalAlpha*=alpha??1;
        if(flip){g.translate(px+aw,py);g.scale(-1,1);g.drawImage(image,0,0,aw,ah);}
        else g.drawImage(image,px,py,aw,ah);
        g.restore();
      }]);
    }
    draw.sort((a,b)=>a[0]-b[0]);
    for(const [,paint] of draw)paint();
    householdPolygon(g,polygon,'#33231532');
    g.restore();
    return {actors:seenActors,centered,upperBody,furnishings:cached.furniture.length+placed};
  }
  const castleLight = {
    lancet:{inset:.27,height:1.22,sill:.93},
    paired:{inset:.12,height:1.48,sill:.67},
    gallery:{inset:.14,height:1.05,sill:.89},
  };
  // The state hall has paired bays on the south and a shorter east arcade.
  // The private storey above returns to slender lights with solid stone piers.
  const castleUpperLights = {
    south:[
      ['lancet','paired','paired',null,'gallery','gallery',null,'paired','lancet'],
      ['lancet',null,'lancet','paired',null,'paired','lancet',null,'lancet'],
    ],
    east:[
      [null,'lancet','paired','paired','paired',null,'gallery'],
      ['lancet','lancet',null,'paired',null,'lancet','lancet'],
    ],
  };
  function householdShutter(g,pr,origin,widthAxis,heightAxis,trim,variation,mount,report){
    const [u,v]=[widthAxis,heightAxis];
    const cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const length=Math.hypot(...cross);
    if(length<.001)return;
    const wood=mount==='rain'?.105:.115;
    const normal=cross.map(n=>n/length*wood);
    const vertex=(a,b,d)=>pr(...origin.map((n,i)=>n+a*u[i]+b*v[i]+d*normal[i]));
    const area=points=>points.reduce((sum,p,i)=>{
      const q=points[(i+1)%points.length];
      return sum+p[0]*q[1]-p[1]*q[0];
    },0)/2;
    const board=(a,b,c,d,side)=>[vertex(a,b,side),vertex(c,b,side),vertex(c,d,side),vertex(a,d,side)];
    const surface=(coords)=>coords.map(p=>vertex(...p));
    const bevel=.962;
    const front=board(0,0,1,bevel,.5),back=board(0,0,1,bevel,-.5).reverse();
    const painted=area(front)>0, face=painted?front:back, side=painted?.5:-.5;
    householdPanel(g,face,trim,15,painted?-.13:-.29,{variation:variation+(painted?0:11)});
    // Rails and diagonal bracing live on the face of the leaf, including its underside.
    for(const y of [.18,.73]){
      householdPolygon(g,board(.065,y,.935,y+.073,side),'#32251c78');
      householdPolygon(g,board(.065,y+.065,.935,y+.081,side),'#bb9b775e');
    }
    householdPolygon(g,surface([[.16,.24,side],[.24,.24,side],[.86,.73,side],[.78,.73,side]]),
      painted?'#30241964':'#281d16a1');
    const edges=[
      {top:true,coords:[[0,1,-.32],[0,1,.32],[1,1,.32],[1,1,-.32]]},
      {top:true,coords:[[0,1,.32],[0,bevel,.5],[1,bevel,.5],[1,1,.32]]},
      {top:true,coords:[[0,bevel,-.5],[0,1,-.32],[1,1,-.32],[1,bevel,-.5]]},
      {coords:[[0,0,-.5],[1,0,-.5],[1,0,.5],[0,0,.5]]},
      {coords:[[0,0,-.5],[0,0,.5],[0,bevel,.5],[0,1,.32],[0,1,-.32],[0,bevel,-.5]]},
      {coords:[[1,0,-.5],[1,bevel,-.5],[1,1,-.32],[1,1,.32],[1,bevel,.5],[1,0,.5]]},
    ];
    let edgeWidth=0;
    for(const {top,coords} of edges){
      const polygon=surface(coords),visible=area(polygon);
      if(visible<=0)continue;
      const a=polygon[0],b=polygon[1],c=polygon[2];
      const long=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1]),Math.hypot(c[0]-b[0],c[1]-b[1]));
      edgeWidth=Math.max(edgeWidth,visible/long);
      householdPanel(g,polygon,top?'#927456':'#544132',15,top?-.12:-.42,{variation});
      if(top)householdPolygon(g,polygon,'#b6976c33');
    }
    // Pins sit at the registered hinge edge, with a dark barrel and worn cap.
    const pinAxis=mount==='rain'?1:0;
    for(const y of [.23,.76]){
      const at=(t,d)=>vertex(pinAxis?y+t:0,pinAxis?1:y+t,d);
      const d=side*1.16;
      g.save();g.lineCap='round';
      g.beginPath();g.moveTo(...at(-.043,d));g.lineTo(...at(.043,d));
      g.strokeStyle='#39312a';g.lineWidth=2.15;g.stroke();
      g.beginPath();g.moveTo(...at(.005,d+side*.22));g.lineTo(...at(.038,d+side*.22));
      g.strokeStyle='#a59679';g.lineWidth=.72;g.stroke();
      g.restore();
    }
    if(report&&!report.preview&&report.frame.shutters.length<240){
      const corners=[...front,...back,...surface(edges[0].coords)],xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
      const bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
      if(bounds[0]<vw&&bounds[1]<vh&&bounds[2]>0&&bounds[3]>0)
        report.frame.shutters.push({id:report.b.home.id,side:report.side,floor:report.floor,mount,
          large:!!(report.large||report.light==='paired'),painted,edgeWidth,
          faceWidth:Math.abs(area(front))/Math.max(1,Math.hypot(front[3][0]-front[0][0],front[3][1]-front[0][1])),bounds});
    }
  }
  function householdFrontageWindow(p,q,horizontal,x,y,w,h,level,plan){
    const axis=horizontal?0:1,origin=horizontal?x:y,length=horizontal?w:h;
    const layout=plan.style===1?
      [[.19,.78],[.31,.69],[.22,.56,.84]]:
      [[.20,.76],[.34,.72],[.25,.59,.85]];
    const [a,b]=[p[axis],q[axis]],span=Math.abs(a-b);
    if(span<.91)return null;
    const mark=layout[level].map(place=>origin+place*length)
      .find(center=>center>=Math.min(a,b)&&center<Math.max(a,b));
    if(mark==null)return null;
    const half=Math.min(.72,span*.36);
    const center=clamp(mark,Math.min(a,b)+half+.025,Math.max(a,b)-half-.025);
    const t=(center-a)/(b-a),u=half/span;
    return [householdMix(p,q,t-u),householdMix(p,q,t+u)];
  }
  function householdWindowMode(plan,face,bay,floor,salt,light,large){
    if(light&&['lancet','gallery'].includes(light)||plan.style===8&&(floor===0||large))return 'open';
    if(['1-homestead','4-cottage','7-cottage'].includes(plan.id))return 'closed';
    const pattern=(face*3+bay*7+floor*5+salt)%17;
    if(pattern<3||large&&pattern===4)return 'closed';
    if(plan.style===2)return 'open';
    if(pattern<7)return 'partly';
    return 'open';
  }
  function householdWindow(g,pr,a,b,z,style,variation,region,castle,data){
    const light=data?.light;
    const tall=data?.height??castleLight[light]?.height??
      (data?.large?1.67:region===5?1.27:region===7?1.20:region===8?1.13:region===2?.82:region===3?.89:1);
    const material=castle||[4,5,6,8].includes(region)?13:15;
    const arch=region===8||region===4&&variation%3===0;
    const profile=light==='lancet'
      ?[[0,0],[1,0],[1,.59],[.87,.80],[.67,.98],[.5,1.09],[.33,.98],[.13,.80],[0,.59]]
      :arch?[[0,0],[1,0],[1,.67],[.91,.85],[.72,.99],[.5,1.05],[.28,.99],[.09,.85],[0,.67]]
      :[[0,0],[1,0],[1,1],[0,1]];
    const east=Math.abs(b[0]-a[0])<Math.abs(b[1]-a[1]);
    const offset=(p,d)=>[p[0]+(east?d:0),p[1]+(east?0:d)];
    const anchor=(u,v,depth=0)=>[...offset(householdMix(a,b,u),depth),z+v*tall];
    const point=(...args)=>pr(...anchor(...args));
    const vector=(p,q)=>q.map((n,i)=>n-p[i]);
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const frame=profile.map(([u,v])=>point(u,v));
    const inset=profile.map(([u,v])=>point(.09+.82*u,.08+.83*v,-.115));
    const masonry=light==='paired'||light==='gallery';
    householdPanel(g,frame,masonry?'#a5967d':style.trim,material,-.20,{variation});
    const mode=data?.mode||(data?.large||light?'open':variation%19===0&&data?.canClose?'closed':
      variation%7===0?'partly':'open');
    if(data?.frame&&mode!=='closed')householdRoomThroughWindow(g,pr,data,inset,data.key);
    else householdPolygon(g,inset,'#32281e');
    const p=point(-.04,.07),q=point(1.04,.07),l=point(-.04,.07,.15),r=point(1.04,.07,.15);
    householdPanel(g,[p,q,r,l],style.wall,material,.10,{variation});
    householdPanel(g,[l,r,point(1.04,-.03,.15),point(-.04,-.03,.15)],style.trim,material,-.27);
    const leaf=(hinge,farthest,up,mount)=>{
      householdShutter(g,pr,hinge,vector(hinge,farthest),vector(hinge,up),style.trim,variation,mount,data?.frame?data:null);
    };
    // Project the shutter shadow onto the jambs. The inset is subtracted so
    // the caster cannot stain the room or the moving figures seen through it.
    const shadow=(corners)=>{
      g.save();g.beginPath();
      const surround=[point(-.77,-.55),point(1.77,-.55),point(1.77,1.25),point(-.77,1.25)];
      for(const polygon of [surround,inset]){
        polygon.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();
      }
      g.clip('evenodd');
      householdPolygon(g,corners.map(([u,v])=>point(u+.052,v-.057,.004)),'#251b1553');
      g.restore();
    };
    if(mode==='closed'||!data?.frame){
      for(const [i,j] of [[.034,.494],[.966,.506]]){
        shadow([[i,.025],[j,.025],[j,.93],[i,.93]]);
        leaf(anchor(i,.027,.081),anchor(j,.027,.081),anchor(i,.94,.081),'closed');
      }
    }else if(light==='lancet'||light==='gallery'){
      g.save();householdPolygon(g,inset);g.clip();
      const bars=light==='gallery'?[.34,.66]:[.5];
      for(const u of bars)householdPolygon(g,
        [point(u-.02,0,-.095),point(u+.02,0,-.095),point(u+.02,1,-.095),point(u-.02,1,-.095)],'#423d36df');
      g.restore();
    }else if(region===2){
      shadow([[.02,.91],[.98,.91],[.94,.60],[.06,.60]]);
      leaf(anchor(.04,.71,.37),anchor(.96,.71,.37),anchor(.04,.99,.045),'rain');
    }else{
      const width=(data.large||light==='paired')?.48:.45;
      for(const hinge of [.036,.964]){
        const right=hinge>.5,partly=right&&mode==='partly';
        const angle=partly?.77:right?.67:.71;
        const direction=right&&!partly?1:-1;
        const finish=hinge+direction*width*Math.cos(angle);
        const depth=span*width*Math.sin(angle);
        shadow([[hinge,.055],[finish,.055-depth*.17],[finish,.91-depth*.17],[hinge,.93]]);
        leaf(anchor(hinge,.051,.062),anchor(finish,.051,depth+.062),anchor(hinge,.94,.062),partly?'partly':'open');
      }
      if(light==='paired'){
        g.save();householdPolygon(g,inset);g.clip();
        householdPanel(g,[point(.46,.045,-.09),point(.54,.045,-.09),point(.54,1,-.09),point(.46,1,-.09)],
          '#9f8e75',13,-.12,{variation});
        g.restore();
      }else if([7,8].includes(region)&&variation%3===0){
        g.save();householdPolygon(g,inset);g.clip();
        householdPolygon(g,[point(.48,.06,-.095),point(.52,.06,-.095),point(.52,.91,-.095),point(.48,.91,-.095)],'#4a4540bb');
        householdPolygon(g,[point(.09,.47,-.095),point(.91,.47,-.095),point(.91,.50,-.095),point(.09,.50,-.095)],'#4a4540bb');
        g.restore();
      }
    }
  }
  function householdCastleRoof(g,pr,box,z,style,finish,plan,climate,roofFinish) {
    const {x,y,w,h}=box, east=x+w,south=y+h;
    const stone=(points,shade,variation,repeat=1)=>householdPanel(g,points,style.wall,7,shade,{variation,repeat,finish});
    const northWest=[x,y],northEast=[east,y],southEast=[east,south],southWest=[x,south];
    const ledge=(a,b,high,side,low=high-.59)=>{
      const run=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const bays=Math.max(1,Math.round(run/.96)), fy=side%2===0?.12:0, fx=side%2===1?.12:0;
      for(let i=0;i<bays;i++){
        const p=householdMix(a,b,i/bays), q=householdMix(a,b,(i+1)/bays), merlon=householdMix(p,q,.59);
        const shade=side===1||side===3?-.31:-.12;
        stone(householdWall(pr,p,q,low,high),shade,i+side);
        stone(householdWall(pr,p,merlon,high,high+.55),shade-.02,i+2*side);
        const cap=[pr(...p,high+.55),pr(...merlon,high+.55),
          pr(merlon[0]-fx,merlon[1]-fy,high+.55),pr(p[0]-fx,p[1]-fy,high+.55)];
        stone(cap,.11,i);
      }
    };
    const tower=(a,b,width,height)=>{
      const top=z+height, endX=a+width,endY=b+width;
      const far=[a,b],right=[endX,b],front=[endX,endY],left=[a,endY];
      stone(householdBox(pr,a,b,width,width,top-.38),-.26,2,2);
      ledge(far,right,top,0);
      ledge(far,left,top,3);
      stone(householdWall(pr,left,front,z-.93,top),-.12,2,2);
      stone(householdWall(pr,right,front,z-.93,top),-.32,4,2);

      ledge(left,front,top,2,top-.28);
      ledge(right,front,top,1,top-.28);
    };
    const hall=(a,b,width,depth,eave,pitch,repeat)=>{
      const endX=a+width, endY=b+depth, ridge=b+depth*.49;
      stone(householdWall(pr,[a,endY],[endX,endY],z,eave),-.04,1,repeat);
      stone(householdWall(pr,[endX,b],[endX,endY],z,eave),-.24,4,repeat);
      const north=[[a,b,eave],[endX,b,eave],[endX,ridge,eave+pitch],[a,ridge,eave+pitch]];
      const south=[[a,ridge,eave+pitch],[endX,ridge,eave+pitch],[endX,endY,eave],[a,endY,eave]];
      householdMeasuredCover(g,pr,north,plan,1,style,-.31,roofFinish,x,y);
      householdMeasuredCover(g,pr,south,plan,1,style,-.05,roofFinish,x,y);
      householdRoofWeather(g,pr,north,1,repeat*23,climate);
      householdRoofWeather(g,pr,south,1,repeat*31,climate);
      stone([pr(endX,b,eave),pr(endX,endY,eave),pr(endX,ridge,eave+pitch)],-.23,3,2);
      householdPolygon(g,householdBox(pr,a-.04,ridge-.08,width+.08,.16,eave+pitch+.045),'#575156');
    };
    householdPanel(g,householdBox(pr,x,y,w,h,z),style.wall,13,-.33,{repeat:5});
    ledge(northWest,northEast,z+.55,0,z);
    ledge(northWest,southWest,z+.55,3,z);
    tower(x,y,2.16,2.25);
    tower(east-2.29,y,2.29,2.52);
    hall(x+2.35,y+2.07,w-5.05,h*.49,z+.68,2.24,5);
    hall(x+w*.355,y+h*.52,w*.35,h*.30,z+.43,1.34,3);
    ledge(southWest,southEast,z+.55,2,z);
    ledge(northEast,southEast,z+.55,1,z);
    tower(x,south-2.29,2.29,2.09);
    tower(east-2.52,south-2.52,2.52,2.67);
  }
  function householdFacadeDetail(g,pr,p,q,base,style,plan,index) {
    const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(span<.55)return;
    const east=Math.abs(q[1]-p[1])>Math.abs(q[0]-p[0]);
    const projectEdge=(a,amount)=>[a[0]+(east?amount:0),a[1]+(east?0:amount)];
    const pier=['#846450','#634d3a','#7c6241','#957a62','#514c43','#716b5d','#73523e','#c1ad8f'][plan.style-1];
    const masonry=[4,5,6,8].includes(plan.style);
    const floorBand=plan.style===2?.32:plan.style===6?.23:.14;
    const phase=index*13+plan.style;
    const cap=projectEdge(p,.11),capEnd=projectEdge(q,.11);
    householdPanel(g,householdWall(pr,cap,capEnd,base+.04,base+floorBand),pier,masonry?13:15,-.25,{variation:phase});
    householdPanel(g,[pr(...p,base+floorBand),pr(...q,base+floorBand),
      pr(...capEnd,base+floorBand),pr(...cap,base+floorBand)],pier,masonry?13:15,.04,{variation:phase});
    if(index%2===0){
      const r=householdMix(p,q,.10),s=householdMix(p,q,.21);
      const u=projectEdge(r,.10),v=projectEdge(s,.10);
      const height=plan.style===5?.98:2.29;
      householdPanel(g,householdWall(pr,r,u,base+floorBand,base+height),pier,masonry?13:15,-.30);
      householdPanel(g,householdWall(pr,u,v,base+floorBand,base+height),pier,masonry?13:15,-.16,{variation:phase});
    }
    if(plan.style===1||plan.style===7){
      const a=projectEdge(p,.033),b=projectEdge(q,.033);
      householdPanel(g,householdWall(pr,a,b,base+2.26,base+2.39),pier,15,-.24,{variation:phase});
    }
    if([2,3,7].includes(plan.style)&&span>1.25&&index%2===0){
      const a=projectEdge(householdMix(p,q,.19),.018),b=projectEdge(householdMix(p,q,.48),.018);
      householdPanel(g,[pr(...a,base+1.86),pr(...b,base+2.28),
        pr(...b,base+2.39),pr(...a,base+1.98)],pier,15,-.25,{variation:phase});
    }
  }
  function householdReveal(g,paint,focus,points,alpha=1) {
    if(!focus){g.save();g.globalAlpha*=alpha;paint(g);g.restore();return;}
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
    const {x,y,r,transparency}=focus;
    const radius=Math.min(r,24);
    if(x+radius<Math.min(...xs)||x-radius>Math.max(...xs)||
       y+radius<Math.min(...ys)||y-radius>Math.max(...ys)){
      g.save();g.globalAlpha*=alpha;paint(g);g.restore();return;
    }
    const rings=[1,.87,.74,.61,0];
    const outline=portion=>{
      g.moveTo(x+radius*portion,y);
      g.ellipse(x,y,radius*portion,revealBelowWaist(radius)*portion,0,0,Math.PI);
      g.arc(x,y,radius*portion,Math.PI,Math.PI*2);
    };
    for(let j=0;j<rings.length;j++){
      g.save();
      g.beginPath();
      if(j===0)g.rect(Math.min(...xs)-2,Math.min(...ys)-2,
        Math.max(...xs)-Math.min(...xs)+4,Math.max(...ys)-Math.min(...ys)+4);
      else outline(rings[j-1]);
      if(rings[j])outline(rings[j]);
      g.clip('evenodd');
      g.globalAlpha*=alpha*(1-transparency*j/(rings.length-1));
      paint(g);
      g.restore();
    }
  }
  function householdRoofClimate(x,y,region){
    const at=world?y*world.w+x:-1;
    const local=region??world?.reg[at];
    const biome=region==null?world?.b[at]:null;
    const legacySnow=local===7||biome===7||biome===10,wet=local===2||biome===2;
    const actual=local||1;
    const snow=environmentCalendar ? RoofWeather.snowLevel(actual)>0 : legacySnow;
    return {snow,wet,region:environmentCalendar?actual:legacySnow?7:wet?2:actual};
  }
  function householdShell(b,list,{preview=false,projection=null}={}) {
    const pr=projection||tallyView.project, {x,y,w,h,home}=b;
    const plan=Estates.plan(home.blueprint),style=householdStyles[plan.style-1];
    const shutterSalt=Array.from(home.deedUid||plan.id).reduce((n,c)=>(n+c.charCodeAt(0))%17,0);
    const wallFinish=home.wall&&home.wall!==Content.PAINT.wall[0][1]?home.wall:null;
    const climate=householdRoofClimate(x,y,projection?plan.style:null);
    const roofFinish=home.roof&&home.roof!==Content.PAINT.roof[0][1]?home.roof:null;
    const upper=!preview&&revealedVenue()?.building===b?revealedVenue():null;
    const entry=b.plan?.doors[0];
    const crossing=b.walkInEstate&&entry&&P.x===x+entry.x&&P.y===y+entry.y;
    const occupied=!preview&&(upper||crossing||b.plan&&buildingContainsPlayer(b));
    if(!preview&&b.plan)venueDoors(b,[],true);
    const access=b.householdEntry||Estates.entryProfile(plan);
    const gradeZ=access.deck;
    const floor=upper?.floor||0, z=upper?tallyElevation(upper):gradeZ;
    const room=upper?venueRoom(upper).blds[0]:b;
    const windowFrame=!preview&&b.walkInEstate?householdWindowFrame():null;
    const windowHome=windowFrame?{building:b,inside:occupied,actors:[],metrics:windowFrame.samples,shutters:windowFrame.shutters}
      :preview?{building:b,inside:false,actors:[],metrics:[]}:null;
    const roofClimate={snow:climate.snow,wet:climate.wet};
    if(windowFrame){
      windowFrame.homes.set(b,windowHome);
      windowFrame.roofs.push({id:home.id,blueprint:home.blueprint,...roofClimate});
    }else if(preview&&!projection){
      householdWindowFrame().roofs.push({id:'site-preview',blueprint:home.blueprint,...roofClimate});
    }
    const rise=(plan.floors-1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
    const story=2.45, eaves=gradeZ+rise+story;
    const massing=b.householdStructure||Estates.structure(plan,w,h);
    const roofDeck=massing.at(-1);
    const onTerrace=(deck,px,py)=>{
      const u=clamp(px-x,0,w),v=clamp(py-y,0,h);
      return deck.terraces.some(t=>u>=t.x-.018&&u<=t.x+t.w+.018&&v>=t.y-.018&&v<=t.y+t.h+.018);
    };
    const trace=b.foundation?.points||[[0,0],[w,0],[w,h],[0,h]];
    const grade=trace.map(([a,c])=>[x+a,y+c]);
    const {sill,left,right}=householdSill(b);
    const minDepth=x+y-.5, maxDepth=x+y+w+h+.03;
    const deckOrder=upper?200:0;
    const add=(depth,paint,offset=deckOrder)=>{
      const layer=[depth+offset,null,g=>{
        if(preview){g.save();if(!projection)g.globalAlpha=.67;}
        paint(g);
        if(preview)g.restore();
      }];
      if(!preview)layer.tallyFacade=b;
      list.push(layer);
    };
    for(let level=1;level<massing.length;level++){
      if(occupied&&level>=floor)break;
      const terraceZ=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE;
      for(const t of massing[level].terraces){
        const tx=x+t.x,ty=y+t.y,right=tx+t.w,bottom=ty+t.h;
        add(maxDepth-.08+level*.012,g=>{
          const height=level===massing.length-1?story:VENUE_STOREY_HEIGHT/TALLY_METRE;
          const lintel=terraceZ+height;
          householdTerraceFloor(g,pr,tx,ty,t.w,t.h,terraceZ,plan.style);
          const front=bottom>=y+h-.02;
          // Near returns hide the deck along their foot and hold up the roof.
          const returns=front?[[[tx,ty],[right,ty]],[[tx,ty],[tx,bottom]],[[right,ty],[right,bottom]]]
            : [[[tx,bottom],[right,bottom]],[[right,ty],[right,bottom]]];
          for(const [a,b] of returns){
            if(plan.style===5)householdBrick(g,pr,a,b,terraceZ,lintel,5,-.24);
            else householdContinuousWall(g,pr,a,b,terraceZ,lintel,a,style.wall,plan.style-1,-.25,wallFinish);
            if(!occupied&&front&&a[1]===ty&&b[1]===ty&&t.w>2.5){
              const centers=t.w>4?[.26,.74]:[.5];
              const ornate=plan.style===8, tall=ornate?Math.min(1.56,height-.58):Math.min(1.06,height-.56);
              for(const [i,center] of centers.entries()){
                const half=Math.min(.19,(ornate?.73:.57)/t.w);
                const data=windowHome&&{b:windowHome.building,floor:level,base:terraceZ,
                  grade,style,region:plan.style,side:'south',frame:windowHome,key:'court-'+level+'-'+i,
                  preview,large:ornate,height:tall,mode:householdWindowMode(plan,5,i,level,shutterSalt,null,ornate)};
                householdWindow(g,pr,householdMix(a,b,center-half),householdMix(a,b,center+half),
                  terraceZ+.48,style,11+i,plan.style,plan.tier==='castle',data||{height:tall});
              }
            }
          }
          for(const [a,b,inward] of householdTerraceEdges(tx,ty,t.w,t.h,front)){
            householdDeckGuard(g,pr,a,b,inward,terraceZ,plan.style);
          }
        },0);
      }
    }
    if(gradeZ){
      for(const [a,c] of grade.map((a,i)=>[a,grade[(i+1)%grade.length]])){
        const run=Math.hypot(c[0]-a[0],c[1]-a[1]);
        if(run<1.1)continue;
        const next=Math.max(1,Math.round(run/1.8));
        add((a[0]+a[1]+c[0]+c[1])/2,g=>{
          householdPanel(g,householdWall(pr,a,c,gradeZ-.13,gradeZ),'#675044',15,-.34);
          for(let i=0;i<=next;i++){
            const p=householdMix(a,c,i/next);
            if(Math.abs(p[1]-sill)<.14&&p[0]>left-.17&&p[0]<right+.17)continue;
            householdPanel(g,householdWall(pr,[p[0]-.076,p[1]],[p[0]+.076,p[1]],0,gradeZ),
              '#574538',15,-.23);
            householdPanel(g,householdWall(pr,[p[0]+.076,p[1]],[p[0]+.076,p[1]-.11],0,gradeZ),
              '#574538',15,-.43);
          }
        },0);
      }
    }
    if(occupied||b.doorMotion?.[0]?.open){
      const view=worldView(room);
      add(minDepth, g=>{
        g.save();
        householdPolygon(g,grade.map(p=>pr(...p,z)));
        if(upper){
          const [left,right]=venueStairEdges(upper);
          const opening=householdBox(pr,left+.5,upper.stair.y,right-left,1,z);
          householdPolygon(g,opening,'#2f2622');
          householdPolygon(g,grade.map(p=>pr(...p,z)));
          for(const [i,p] of opening.entries())i?g.lineTo(...p):g.moveTo(...p);
          g.closePath();
          g.clip('evenodd');
        }else g.clip();
        const [origin,east,,south]=householdBox(pr,x,y,w,h,z);
        g.transform((east[0]-origin[0])/w,(east[1]-origin[1])/w,
          (south[0]-origin[0])/h,(south[1]-origin[1])/h,...origin);
        if(plan.style===8)householdAldermootPaving(g,w,h,plan.tier==='castle'?(left+right)/2-x:null,floor);
        else g.drawImage(view.floor,0,0,w,h);
        const edge=plan.style===8?'#77645566':plan.style===6?'#353c4166':'#49312155';
        g.strokeStyle=edge;g.lineWidth=.055;
        g.strokeRect(.18,.18,w-.36,h-.36);
        if(plan.style===8||plan.style===6){
          g.strokeStyle='#e0c8a360';g.lineWidth=.035;
          g.strokeRect(.29,.29,w-.58,h-.58);
        }
        if(floor){
          for(const t of massing[floor].terraces){
            householdTerraceFloor(g,(x,y)=>[x,y],t.x,t.y,t.w,t.h,0,plan.style);
          }
        }
        for(const {p,x:cx,y:feet} of room.furniture||[]){
          if(!p.endsWith('_rug'))continue;
          const art=worldPiece(p)||worldPiece('f1_rug');
          if(!art)continue;
          const width=lw(art)/T, depth=lh(art)/T;
          g.drawImage(art,cx-width/2,feet-depth,width,depth);
        }
        if(!floor){
          const lamp=g.createLinearGradient(0,sill-y,0,sill-y-1.45);
          lamp.addColorStop(0,'#f4d9a36e');lamp.addColorStop(1,'#f4d9a300');
          g.fillStyle=lamp;
          g.beginPath();
          g.moveTo(left-x,sill-y);g.lineTo(right-x,sill-y);
          g.lineTo(right-x+.22,sill-y-1.45);g.lineTo(left-x-.22,sill-y-1.45);
          g.closePath();g.fill();
        }
        g.restore();
      });
    }
    for(let i=0;i<grade.length;i++){
      const a=grade[i], end=grade[(i+1)%grade.length];
      const length=Math.hypot(end[0]-a[0],end[1]-a[1]);
      if(length<.01)continue;
      const horizontal=Math.abs(end[0]-a[0])>=Math.abs(end[1]-a[1]);
      const midX=(a[0]+end[0])/2,midY=(a[1]+end[1])/2;
      // The registered entry has two steep bevels. Both belong to the front
      // face even if one segment is more vertical in tile space.
      const entryReturn=midX>=left-.27&&midX<=right+.27&&Math.abs(midY-sill)<.42;
      const near=entryReturn||(horizontal?midY>y+h/2:midX>x+w/2);
      const steps=Math.ceil(length/(occupied?2.6:2));
      const cuts=new Set(Array.from({length:steps+1},(_,n)=>n/steps));
      for(const t of massing.flatMap(deck=>deck.terraces)){
        for(const [axis,limits] of [[0,[x+t.x,x+t.x+t.w]],[1,[y+t.y,y+t.y+t.h]]]){
          const span=end[axis]-a[axis];
          if(Math.abs(span)<.001)continue;
          for(const limit of limits){
            const u=(limit-a[axis])/span;
            if(u>.001&&u<.999)cuts.add(u);
          }
        }
      }
      const points=[...cuts].sort((a,b)=>a-b);
      for(let j=1;j<points.length;j++){
        const p=householdMix(a,end,points[j-1]),q=householdMix(a,end,points[j]);
        if(Math.hypot(q[0]-p[0],q[1]-p[1])<.01)continue;
        const midpoint=householdMix(p,q,.5);
        const exposedLevel=level=>onTerrace(massing[level],...midpoint);
        const upperTerrace=exposedLevel(plan.floors-1);
        const south=Math.abs(p[1]-q[1])<.1&&Math.abs(p[1]-sill)<.35;
        const start=Math.min(p[0],q[0]), stop=Math.max(p[0],q[0]);
        const aperture=south&&floor===0&&stop>left&&start<right;
        const depth=(p[0]+q[0]+p[1]+q[1])/2;
        const top=occupied?z+(exposedLevel(floor)?0:roomWallHeight(story,near,true)):eaves;
        if(upper&&near){
          add(depth,g=>{
            for(let level=0;level<floor;level++){
              const lo=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE,hi=gradeZ+(level+1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
              if(!exposedLevel(level))householdPanel(g,householdWall(pr,p,q,lo,hi),
                style.wall,plan.style-1,-.23,{variation:i*7+j*3+level,finish:wallFinish});
            }
          },0);
        }
        const paintWall=g=>{
          const shade=Math.abs(q[0]-p[0])>.15?-.03:-.24;
          const wall=(l,r,bottom,ceiling)=>{
            const options={variation:i*7+j*3,finish:wallFinish};
            const brick=plan.style===5;
            const storey=VENUE_STOREY_HEIGHT/TALLY_METRE;
            if(!occupied&&plan.floors>1){
              for(let base=bottom;base<ceiling;base+=storey){
                const level=Math.min(plan.floors-1,Math.floor((base-gradeZ)/storey+.01));
                if(exposedLevel(level))continue;
                const end=Math.min(ceiling,base+storey);
                const variation=options.variation+level;
                if(brick)householdBrick(g,pr,l,r,base,end,i,shade);
                else if(plan.style===3){
                  const plinth=Math.min(end,base+(level===0?.56:.22));
                  householdContinuousWall(g,pr,l,r,base,plinth,a,style.wall,2,shade-.12,wallFinish);
                  householdContinuousWall(g,pr,l,r,plinth,end,a,style.wall,0,shade,wallFinish);
                }else householdContinuousWall(g,pr,l,r,base,end,a,style.wall,plan.style-1,shade,wallFinish);
              }
            }else if(brick)householdBrick(g,pr,l,r,bottom,ceiling,i,shade);
            else householdContinuousWall(g,pr,l,r,bottom,ceiling,a,style.wall,plan.style-1,shade,wallFinish);
            if(occupied){
              const dx=r[0]-l[0],dy=r[1]-l[1],span=Math.hypot(dx,dy);
              if(span<.001)return;
              const direction=(x+w/2-l[0])*(-dy)+(y+h/2-l[1])*dx;
              const inset=(direction<0?-1:1)*regionalWallThickness/span;
              const inner=([u,v])=>pr(u-dy*inset,v+dx*inset,ceiling);
              householdPolygon(g,[pr(...l,ceiling),pr(...r,ceiling),inner(r),inner(l)],style.trim);
            }
          };
          if(aperture){
            const low=[start,p[1]], high=[stop,p[1]];
            if(start<left)wall(low,[left,p[1]],z,top);
            if(stop>right)wall([right,p[1]],high,z,top);
            if(top>z+2.08)wall([Math.max(start,left),p[1]],[Math.min(stop,right),p[1]],z+2.08,top);
          }else{
            const lap=.04/Math.hypot(q[0]-p[0],q[1]-p[1]);
            wall(j===1?p:householdMix(p,q,-lap),j===points.length-1?q:householdMix(p,q,1+lap),z,top);
            if(!occupied&&near&&!entryReturn&&length>2){
              for(let level=0;level<plan.floors;level++){
                const planned=(plan.style===1||plan.style===2)&&plan.floors>1;
                const placement=planned?householdFrontageWindow(p,q,horizontal,x,y,w,h,level,plan):null;
                if(exposedLevel(level)||planned&&!placement||!planned&&plan.tier!=='castle'&&j%2!==0)continue;
                const base=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE;
                const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
                const side=horizontal?'south':'east';
                let light,swing=(j%3-1)*.052;
                if(plan.tier==='castle'&&level){
                  const rhythm=castleUpperLights[side][level-1];
                  const along=(points[j]+points[j-1])*.5;
                  light=rhythm[Math.floor(along*rhythm.length)];
                  if(!light||span<.80)continue;
                  swing=light==='paired'?(j%2===0?.055:-.055):0;
                }
                const large=!light&&plan.floors>1&&(planned&&plan.style===1||span>1.15&&((j+2*level)%4===2||plan.style===8));
                const narrow=castleLight[light]?.inset??(large?.082:plan.tier==='castle'?.30:plan.style===3?.09:plan.style===7?.31:[5,8].includes(plan.style)?.16:.22);
                const [f,t]=placement||[householdMix(p,q,narrow+swing),householdMix(p,q,1-narrow+swing)];
                const sill=castleLight[light]?.sill??(large?.59:plan.style===5?.72:plan.style===8?.85:.91+((j+i)%3)*.10);
                const mode=householdWindowMode(plan,i,j,level,shutterSalt,light,large);
                const data=windowHome&&(preview||!level||b.estateStairs?.[level-1])
                  ?{b,floor:level,base,grade,style,region:plan.style,side,
                    frame:windowHome,key:[i,j].join('/'),preview,large,light,mode}:null;
                householdWindow(g,pr,f,t,base+sill,style,j+2*i+3*level+plan.style,plan.style,plan.tier==='castle',data);
              }
            }
          }
          if(!occupied&&near&&!aperture&&plan.tier!=='castle'){
            for(let level=0;level<plan.floors;level++){
              if(exposedLevel(level))continue;
              householdFacadeDetail(g,pr,p,q,gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE,style,plan,j);
            }
          }
          if(!upperTerrace||occupied){
            g.beginPath();g.moveTo(...pr(...p,top));g.lineTo(...pr(...q,top));
            g.strokeStyle=style.trim;g.lineWidth=.7;g.stroke();
          }
        };
        if(top===z)continue;
        add(depth,g=>{
          const focus=preview?null:tallyView.focus;
          const foreground=!occupied&&focus&&depth>focus.depth;
          householdReveal(g,paintWall,foreground?focus:null,householdWall(pr,p,q,z,top));
        });
      }
    }
    if(!floor){
      const a=[left,sill],c=[right,sill],depth=(left+right)/2+sill;
      add(depth-.015,g=>{
        if(access.treads){
          const tread=access.run/access.treads,lift=gradeZ/access.treads;
          for(let i=0;i<access.treads;i++){
            const rear=sill+i*tread,front=rear+tread, high=gradeZ-i*lift;
            householdPanel(g,householdBox(pr,left-.07,rear,right-left+.14,tread,high),'#876850',15,-.14,{variation:i*7});
            householdPanel(g,householdWall(pr,[left-.07,front],[right+.07,front],high-lift,high),
              '#584136',15,-.38,{variation:i*7+2});
          }
        }else{
          householdPanel(g,[pr(...a),pr(...c),pr(right,sill+.21),pr(left,sill+.21)],'#af9879',13,.10);
          householdPolygon(g,[pr(left,sill+.15),pr(right,sill+.15),pr(right,sill+.21),pr(left,sill+.21)],'#d8bc8d80');
        }
      });
      const height=roomWallHeight(2.08,true,occupied);
      const amount=b.doorMotion?.[0]?.amount??(occupied?1:0),angle=amount*Math.PI*.49;
      const end=[left+(right-left)*Math.cos(angle),sill-(right-left)*Math.sin(angle)];
      const leafDepth=(a[0]+a[1]+end[0]+end[1])/2;
      const leaf=householdWall(pr,a,end,gradeZ,gradeZ+height);
      const focus=preview||occupied?null:tallyView.focus;
      add(leafDepth,g=>{
        const paint=g=>{
          householdPanel(g,leaf,style.trim,15,-.36);
          if(!occupied)TallyportArchitecture.doorLatch(g,pr,a,end,gradeZ);
        };
        householdReveal(g,paint,focus&&leafDepth>focus.depth?focus:null,leaf);
      });
      const opening=[pr(...a,gradeZ+height),pr(...c,gradeZ+height),pr(...c,gradeZ),pr(...a,gradeZ)];
      if(!occupied)add(depth+.005,g=>{
        const foreground=focus&&depth>focus.depth?focus:null;
        householdReveal(g,g=>TallyportArchitecture.innerDoorTrim(g,opening),foreground,opening);
        if(foreground&&entry&&!revealedVenue())TallyportArchitecture.innerDoorTrim(g,opening,foreground,Math.min(foreground.r,24));
      });
      for(const p of [a,c]){
        const half=p===a?-.085:.085;
        const q=[p[0]+half,p[1]],face=householdWall(pr,p,q,gradeZ,gradeZ+height+.08);
        add(p[0]+p[1]+.004,g=>{
          householdReveal(g,g=>{
            householdPanel(g,face,style.trim,plan.style===6||plan.style===8?13:15,-.14);
            householdPanel(g,householdWall(pr,p,[p[0],p[1]-.11],gradeZ,gradeZ+height+.08),style.wall,plan.style-1,-.31);
          },focus&&p[0]+p[1]>focus.depth?focus:null,face);
        });
      }
    }
    if(!occupied&&!floor&&[2,3,4,7,8].includes(plan.style)){
      const stretch=plan.style===3?Math.min(2.3,w*.17):plan.style===2?.97:plan.style===4?.66:plan.style===8?.37:.43;
      const a=left-stretch,c=right+stretch,z=gradeZ+2.30,lip=sill+([2,3,4,7].includes(plan.style)?.91:.62);
      const stone=[4,8].includes(plan.style), material=stone?13:15;
      add((a+c)/2+sill+.008,g=>{
        const archWall=hostG=>{
          const supports=plan.style===3?[a+.13,left-.12,right+.12,c-.13]:[left-.12,right+.12];
          for(const px of supports){
            const fa=[px-.085,sill+.035],fb=[px+.085,sill+.035],tip=[px+.085,sill+.20];
            householdPanel(hostG,householdWall(pr,fa,fb,gradeZ,gradeZ+2.27),
              stone?'#b3a18a':style.trim,material,-.12,{variation:plan.style});
            householdPanel(hostG,householdWall(pr,fb,tip,gradeZ,gradeZ+2.27),style.trim,material,-.42);
            for(const level of [.13,2.10])
              householdPanel(hostG,householdWall(pr,[px-.12,sill+.041],[px+.12,sill+.041],gradeZ+level,gradeZ+level+.12),
                style.wall,material,-.08);
          }
          if(stone){
            const wide=right-left+.30, center=(left+right)/2;
            for(let i=0;i<9;i++){
              const a=Math.PI*i/9,b=Math.PI*(i+1)/9;
              const arch=(ang,out)=>pr(center+Math.cos(ang)*(wide/2+out),sill+.055,1.72+Math.sin(ang)*(.53+out));
              householdPanel(hostG,[arch(a,0),arch(b,0),arch(b,.17),arch(a,.17)],
                '#ae9978',13,i%2===0?-.13:-.21,{variation:i});
            }
          }
        };
        const focus=preview?null:tallyView.focus;
        householdReveal(g,archWall,focus,householdWall(pr,[left-.27,sill],[right+.27,sill],gradeZ,gradeZ+2.46));
      });
      add((a+c)/2+lip,g=>{
        const truss=[pr(a,sill-.11,z+.46),pr(c,sill-.11,z+.46),pr(c,lip,z),pr(a,lip,z)];
        householdPanel(g,truss,style.roof,style.tile,-.16,{variation:plan.style+10,repeat:2});
        householdPanel(g,householdWall(pr,[a,lip],[c,lip],z-.22,z),style.trim,material,-.34);
        for(const px of [a+.11,c-.11]){
          householdPanel(g,[pr(px,sill,gradeZ+1.53),pr(px,lip,z-.19),pr(px,lip,z-.11),pr(px,sill,gradeZ+1.81)],
            style.trim,material,-.29);
        }
      });
    }
    if(occupied){
      for(const t of massing[floor].terraces){
        const front=t.y+t.h>=h-.02;
        for(const [a,b,inward] of householdTerraceEdges(x+t.x,y+t.y,t.w,t.h,front)){
          const depth=(a[0]+a[1]+b[0]+b[1])/2;
          add(depth,g=>householdDeckGuard(g,pr,a,b,inward,z,plan.style));
        }
      }
      const view=worldView(room);
      for(const item of view.furniture){
        if(item.piece?.endsWith('_rug'))continue;
        const gx=x+(item.x+lw(item.image)/2)/T,gy=y+item.sortY/T;
        add(gx+gy,g=>{
          const [sx,sy]=pr(gx,gy,z);
          householdFurniture(g,item.piece,item.image,lw(item.image),lh(item.image),sx,sy);
        });
      }
      const tiles=room.plan.tiles;
      for(let yy=1;yy<h-1;yy++)for(let xx=1;xx<w-1;xx++){
        if(tiles[yy*w+xx]!==Buildings.WALL)continue;
        const index=yy*w+xx,side=step=>tiles[index+step]===Buildings.WALL;
        const ew=side(-1)||side(1),ns=side(-w)||side(w),top=z+CUTAWAY_DIVIDER;
        add(x+y+xx+yy+1,g=>{
          const panel=(a,c,w,d)=>{
            const shell=householdBox(pr,a,c,w,d,top);
            householdPanel(g,householdWall(pr,[a,c+d],[a+w,c+d],z,top),style.wall,plan.style-1,-.18);
            householdPanel(g,householdWall(pr,[a+w,c],[a+w,c+d],z,top),style.wall,plan.style-1,-.31);
            householdPolygon(g,shell,style.trim);
          };
          if(ew||!ns)panel(x+xx,y+yy+.435,1,.13);
          if(ns)panel(x+xx+.435,y+yy,.13,1);
        });
      }
      for(const flight of b.estateStairs||[]){
        if((upper||null)!==flight&& (upper||null)!==flight.parent)continue;
        const [left,right]=venueStairEdges(flight);
        const above=upper===flight, sx=left+.5, sy=flight.stair.y,width=right-left;
        const material=[4,6,8].includes(plan.style)||plan.tier==='castle'?13:15;
        const run=1,rise=VENUE_STOREY_HEIGHT/TALLY_METRE;
        const start=above?z-rise:z,steps=12;
        add(sx+sy,g=>{
          g.save();
          if(above){
            const hole=householdBox(pr,sx,sy,width,run,z);
            householdPolygon(g,hole);g.clip();
          }
          for(let j=steps-1;j>=0;j--){
            const tread=run/steps, y=sy+run-(j+1)*tread, level=start+(j+1)*rise/steps;
            householdPanel(g,householdWall(pr,[sx,y+tread],[sx+width,y+tread],level-rise/steps,level),style.trim,material,-.38,{variation:j});
            householdPanel(g,householdBox(pr,sx,y,width,tread+.02,level),style.trim,material,j>steps-3?-.03:-.11,{variation:j*7});
            householdPolygon(g,householdBox(pr,sx,y+tread,width,.024,level+.01),'#cfb68d41');
          }
          const rail=householdWall(pr,[sx,sy+run],[sx,sy],start+.73,start+.82);
          rail[1]=pr(sx,sy,start+rise+.73);
          rail[2]=pr(sx,sy,start+rise+.82);
          householdPanel(g,rail,style.trim,material,-.28);
          for(const j of [0,4,8,12]){
            const y=sy+run-j*run/steps,level=start+j*rise/steps;
            householdPanel(g,householdWall(pr,[sx-.045,y],[sx+.035,y],level,level+.79),style.trim,material,-.30);
          }
          g.restore();
        });
      }
      return;
    }
    add(maxDepth,g=>{

      const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
      const condition=householdCondition[plan.style-1][tier]??1;
      const panel=(points,shade,variation=0)=>{
        const focus=preview?null:tallyView.focus;
        g.save();householdPolygon(g,points);g.clip();
        if(!preview&&focus&&focus.depth<maxDepth&&tallyPointInFace(focus.x,focus.y,points))g.globalAlpha=.42;
        const [a,b]=points,c=points.at(-1),[width,height]=BakedRoof.metres(plan.style);
        const measured=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1])*1.5/T;
        regionalFace(g,BakedRoof.field(plan.style,BakedRoof.householdCondition(condition)),a,b,c,style.roof,-shade,
          [Math.max(.1,measured(a,b)/width),Math.max(.1,measured(a,c)/height)],[variation*.091,0]);
        if(roofFinish){g.globalAlpha*=.36;householdPolygon(g,points,roofFinish);}
        g.restore();
      };
      const parts=roofDeck.covered.map(t=>({x:x+t.x,y:y+t.y,w:t.w,h:t.h}));
      for(const [i,part] of parts.entries()){
        if(plan.tier==='castle'&&i===0)householdCastleRoof(g,pr,part,eaves,style,wallFinish,plan,climate,roofFinish);
        else if(plan.style===3&&i>0)householdAnnexRoof(g,pr,part,eaves,plan,style,i,climate,roofFinish);
        else if(i===0||part.w>3&&part.h>3)householdStyleRoof(g,pr,part,eaves,plan,style,roofFinish,wallFinish,panel,i,climate);
        else householdAnnexRoof(g,pr,part,eaves,plan,style,i,climate,roofFinish);
      }
    });
  }
  const householdPreviewRooms=new Map();
  function householdPreviewWindowRoom(b,floor){
    const legacy=!b.home.furnishings||b.home.furnishings.legacyFit;
    const key=[b.home.blueprint,b.w,b.h,floor,legacy].join('/');
    if(!householdPreviewRooms.has(key)){
      const design=Estates.plan(b.home.blueprint), mock={w:b.w,h:b.h,x:0,y:0,r:design.style,
        estateStyle:design.style,home:{...b.home,w:b.w,h:b.h,householdLayout:1},foundation:b.foundation};
      const room=estateUpper({building:mock,id:'preview-'+key,floor,landing:[1,1],stair:{x:1,y:1}}).blds[0];
      householdPreviewRooms.set(key,room);
      if(householdPreviewRooms.size>16)householdPreviewRooms.delete(householdPreviewRooms.keys().next().value);
    }
    return householdPreviewRooms.get(key);
  }
  function householdFoundation(id) {
    const trace=EstateArt.walkIn?.[id]?.trace;
    return trace?LandmarkFootprints.compileTrace(trace):null;
  }
  function householdSill(b){
    const edge=b.foundation?.edges.find(edge=>edge.door);
    if(!edge){
      const left=b.x+estateDoorOffset(b.home)+.11;
      return {sill:b.y+b.h,left,right:left+.78};
    }
    return {sill:b.y+(edge.a[1]+edge.b[1])/2,
      left:b.x+Math.min(edge.a[0],edge.b[0]),right:b.x+Math.max(edge.a[0],edge.b[0])};
  }
  function householdGroundElevation(actor){
    if(!actor||!world||map!==world)return 0;
    const px=actor.fx+.5,py=actor.fy+.5;
    for(const b of world.blds){
      const entry=b.householdEntry;
      if(!entry?.deck||px<b.x||px>b.x+b.w||py<b.y||py>b.y+b.h+entry.run)continue;
      const {sill,left,right}=householdSill(b);
      if(px>=left-.11&&px<=right+.11&&py>=sill&&py<=sill+entry.run)
        return entry.deck*clamp(1-(py-sill)/entry.run,0,1);
      if(py<sill&&buildingContains(b,actor.fx,actor.fy,false))return entry.deck;
    }
    return 0;
  }
  async function householdThumb(canvas,id) {
    const plan=Estates.plan(id);
    if(!plan)return false;
    await Promise.all([img('estates/household-materials.png').p,img(householdCatalogWalls).p,img(BakedRoof.file(plan.style)).p]);
    const {w,h}=plan;
    const style=householdStyles[plan.style-1];
    const roofHeight=plan.tier==='castle'?4:Math.min(w,h)*style.pitch*.48+1.4;
    const height=(plan.floors-1)*VENUE_STOREY_HEIGHT/TALLY_METRE+2.45+roofHeight;
    const unit=Math.min((canvas.width-16)/(w+h+.8),(canvas.height-12)/((w+h)/2+height*TALLY_METRE/T));
    const project=(x,y,z=0)=>[canvas.width/2+unit*(x-y-(w-h)/2),
      canvas.height-7+unit*((x+y-w-h)/2-z*TALLY_METRE/T)];
    const layers=[];
    householdShell({x:0,y:0,w,h,home:{blueprint:id,w,layout:2,furnishings:HousingFurnishings.newHouse()},foundation:householdFoundation(id)},layers,
      {preview:true,projection:project});
    layers.sort((a,b)=>a[0]-b[0]);
    const g=canvas.getContext('2d');
    g.clearRect(0,0,canvas.width,canvas.height);
    for(const [,,paint] of layers)paint(g);
    return true;
  }
  function householdCropLayers(e,list,left,top) {
    const pr=tallyView.project;
    const nursery=e.kind==='farmnursery';
    const scale=nursery ? .24 : .23;
    let bounds;
    const seasonalCrop=environmentCropImage(e,e.obj.c);
    // Follow the two soil grooves, leaving a visible strip between the rows.
    const offsets=nursery?[[.20,.35],[.50,.48],[.80,.61]]:
      e.crop==='pear'?[[.5,.5]]:[[.27,.39],[.73,.61]];
    for(const [i,[a,b]] of offsets.entries()){
      const image=nursery&&i===1?FarmArt.render('oats',0):seasonalCrop;
      const salt=((e.x*11+e.y*7+i*13)%11-5)/100;
      const x=e.x+a+salt,y=e.y+b-salt/2,[px,py]=pr(x,y);
      const size=scale*(1+salt*2.6);
      const w=image.width*size,h=image.height*size;
      const ox=px-FarmArt.anchor[0]*size,oy=py-FarmArt.anchor[1]*size;
      list.push([x+y,null,g=>{
        g.save();g.imageSmoothingEnabled=true;
        if((e.x+e.y+i)%2===0){g.translate(px*2,0);g.scale(-1,1);}
        g.drawImage(image,ox,oy,w,h);g.restore();
      }]);
      if(!bounds)bounds={left:ox,topY:oy,right:ox+w,bottom:oy+h};
      else {
        bounds.left=Math.min(bounds.left,ox);bounds.topY=Math.min(bounds.topY,oy);
        bounds.right=Math.max(bounds.right,ox+w);bounds.bottom=Math.max(bounds.bottom,oy+h);
      }
    }
    e.rendered={left:left+bounds.left,topY:top+bounds.topY,right:left+bounds.right,
      bottom:top+bounds.bottom,headX:left+(bounds.left+bounds.right)/2};
  }
  function householdRail(list,a,b,posts) {
    const pr=tallyView.project, depth=(a[0]+b[0]+a[1]+b[1])/2;
    const end=b;
    list.push([depth,null,g=>{
      const wear=Math.abs(Math.round(a[0]*13+b[1]*17))%9;
      for(const z of [.24,.60,.92]){
        householdPanel(g,householdWall(pr,a,end,z,z+.15),'#80614a',15,-.23,{variation:wear});
        const p=[a[0],a[1]-.035],q=[end[0],end[1]-.035];
        householdPolygon(g,[pr(...a,z+.11),pr(...end,z+.11),pr(...q,z+.11),pr(...p,z+.11)],'#ad8b62');
      }
    }]);
    for(const point of [a,b]){
      const key=point.join(',');
      if(posts.has(key))continue;
      posts.add(key);
      list.push([point[0]+point[1]+.001,null,g=>{
        const [x,y]=point, top=1.27;
        householdPanel(g,householdWall(pr,[x-.055,y+.055],[x+.055,y+.055],0,top),'#987052',15,-.2);
        householdPolygon(g,householdBox(pr,x-.065,y-.065,.13,.13,top),'#b59873','#523b29');
      }]);
    }
  }
  function householdYardLayers(list,m,x0,y0,x1,y1) {
    const state=m.estates;
    if(!state)return;
    const visible=([x,y])=>x>=x0-3&&x<=x1+3&&y>=y0-3&&y<=y1+3;
    const posts=new Set(), rails=new Set();
    for(const {x,y} of state.stalls.values()){
      if(!visible([x,y]))continue;
      const pr=tallyView.project;
      list.push([x+y+.01,null,g=>{
        householdPanel(g,householdBox(pr,x+.09,y+.06,1.82,2.81,.012),'#a59158',14,-.07,
          {repeat:2,variation:(x*13+y*11)%31});
        householdPanel(g,householdBox(pr,x+.52,y+.12,.93,.27,.025),'#493525',15,-.30);
      }]);
      // Three sides enclose the bedding. The fourth faces the management cell.
      const pieces=[...Array.from({length:2},(_,i)=>[[x+i,y],[x+i+1,y]])];
      for(const side of [x,x+2])for(let i=0;i<3;i++)pieces.push([[side,y+i],[side,y+i+1]]);
      for(const [a,b] of pieces){
        const key=[a.join(','),b.join(',')].sort().join('|');
        if(rails.has(key))continue;
        rails.add(key);
        householdRail(list,a,b,posts);
      }
      // Half a front rail keeps the entrance readable and sorts over the animal.
      householdRail(list,[x+1,y+3],[x+2,y+3],posts);
    }
  }
  function householdPreview(g,ghost) {
    const pr=tallyView.project, quote=ghost.quote, layers=[];
    for(const key of quote?.cells||[]){
      const [x,y]=Estates.xy(key);
      householdPolygon(g,householdBox(pr,x,y,1,1,0),'#6da25d33');
    }
    if(quote?.entrance){
      const [x,y]=Estates.xy(quote.entrance);
      householdPolygon(g,householdBox(pr,x+.27,y+.28,.46,.44,0),'#ecc88f80');
    }
    for(const {key} of quote?.objects||[]){
      householdPolygon(g,householdBox(pr,...Estates.xy(key),1,1,0),'#d6a24d80');
    }
    for(const {key} of quote?.errors||[]){
      if(key)householdPolygon(g,householdBox(pr,...Estates.xy(key),1,1,0),'#d8433970');
    }
    if(ghost.blueprint){
      const furnishings=ghost.home?ghost.home.furnishings:HousingFurnishings.newHouse();
      const home={blueprint:ghost.blueprint.id,w:ghost.w,layout:2,furnishings};
      householdShell({...ghost,home,foundation:householdFoundation(home.blueprint)},layers,{preview:true});
    }else if(ghost.kind==='stall'||ghost.kind==='plot'){
      householdPanel(g,householdBox(pr,ghost.x,ghost.y,ghost.w,ghost.h,0),'#745241',14,-.22);
    }
    layers.sort((a,b)=>a[0]-b[0]);
    for(const [, ,paint] of layers)paint(g);
  }
