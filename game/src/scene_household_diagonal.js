  // Households use the outdoor projection without changing world cells or the town chart.
  const householdStyles = [
    {wall:'#c4ac87',roof:'#a34e32',trim:'#553523',pitch:.72,form:'gable',tile:8},
    {wall:'#9caa9c',roof:'#51696b',trim:'#383e33',pitch:.53,form:'saltbox',tile:9},
    {wall:'#b6ac93',roof:'#88704e',trim:'#5c402a',pitch:.64,form:'cross',tile:10},
    {wall:'#c79b68',roof:'#a48547',trim:'#67452d',pitch:.55,form:'jerkin',tile:11},
    {wall:'#817268',roof:'#594d47',trim:'#332925',pitch:.44,form:'shed',tile:9},
    {wall:'#a29c84',roof:'#626a77',trim:'#534b42',pitch:.50,form:'hip',tile:9},
    {wall:'#bb9063',roof:'#755740',trim:'#503d2d',pitch:.94,form:'gable',tile:10},
    {wall:'#b5b4a3',roof:'#73555b',trim:'#555044',pitch:.61,form:'twin',tile:9},
  ];
  const householdSmooth = value => {
    const t=clamp(value,0,1);
    return t*t*(3-2*t);
  };
  function householdCameraWeight() {
    if(!P||!world)return 0;
    if(map.estateRoom)return 1;
    if(map!==world)return 0;
    if(GHOST?.kind||P.venueFloor?.type==='estate'||P.venueSteps?.type==='estate')return 1;
    let weight=0;
    for(const b of world.blds){
      if(!b.home?.blueprint)continue;
      const gap=Math.max(b.x-P.fx,P.fx-b.x-b.w,b.y-P.fy,P.fy-b.y-b.h,0);
      weight=Math.max(weight,householdSmooth((44-gap)/14));
    }
    return weight;
  }
  function householdPolygon(g,points,fill,stroke) {
    g.beginPath();
    for(const [i,p] of points.entries())i?g.lineTo(...p):g.moveTo(...p);
    g.closePath();
    if(fill){g.fillStyle=fill;g.fill();}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=.65;g.stroke();}
  }
  function householdPanel(g,points,color,tile,shade=0,{repeat=1,variation=0,finish}={}) {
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
        g.drawImage(atlas.im,sx,sy,sample,sample,col/repeat,row/repeat,1.002/repeat,1.002/repeat);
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
  function householdWindow(g,pr,a,b,z,style,variation,castle=false) {
    const recess=(lo,hi,bottom,top)=>householdWall(pr,householdMix(a,b,lo),householdMix(a,b,hi),z+bottom,z+top);
    const material=castle?13:15, warm=variation%7===0;
    householdPanel(g,recess(0,1,0,.96),style.trim,material,-.19,{variation});
    householdPolygon(g,recess(.085,.915,.09,.87),'#221d1b');
    for(const [lo,hi] of [[.14,.465],[.535,.86]]){
      const pane=recess(lo,hi,.16,.79);
      const from=pane[3], to=pane[0];
      const glass=g.createLinearGradient(...from,...to);
      glass.addColorStop(0,warm?'#c69e65':'#697c83');
      glass.addColorStop(.39,warm?'#987047':'#475e69');
      glass.addColorStop(1,warm?'#5c3927':'#252f38');
      householdPolygon(g,pane,glass);
      householdPolygon(g,recess(lo+.02,hi-.02,.57,.6),warm?'#d7b88a72':'#a2babd70');
    }
    householdPanel(g,recess(.035,.965,.80,.865),style.trim,material,-.36,{variation});
    householdPanel(g,recess(-.045,1.045,-.025,.08),style.wall,material,-.06,{variation});
  }
  function householdCastleRoof(g,pr,box,z,style,finish) {
    const {x,y,w,h}=box, east=x+w,south=y+h;
    const stone=(points,shade,variation,repeat=1)=>householdPanel(g,points,style.wall,7,shade,{variation,repeat,finish});
    const slate=(points,shade,repeat)=>householdPanel(g,points,style.roof,style.tile,shade,{repeat});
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
      householdWindow(g,pr,[a+width*.31,endY],[a+width*.57,endY],z+.05,style,1,true);
      ledge(left,front,top,2,top-.28);
      ledge(right,front,top,1,top-.28);
    };
    const hall=(a,b,width,depth,eave,pitch,repeat)=>{
      const endX=a+width, endY=b+depth, ridge=b+depth*.49;
      stone(householdWall(pr,[a,endY],[endX,endY],z,eave),-.04,1,repeat);
      stone(householdWall(pr,[endX,b],[endX,endY],z,eave),-.24,4,repeat);
      slate([pr(a,b,eave),pr(endX,b,eave),pr(endX,ridge,eave+pitch),pr(a,ridge,eave+pitch)],-.31,repeat);
      slate([pr(a,ridge,eave+pitch),pr(endX,ridge,eave+pitch),pr(endX,endY,eave),pr(a,endY,eave)],-.05,repeat);
      stone([pr(endX,b,eave),pr(endX,endY,eave),pr(endX,ridge,eave+pitch)],-.23,3,2);
      slate(householdBox(pr,a-.04,ridge-.08,width+.08,.16,eave+pitch+.045),-.12,repeat);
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
  function householdShell(b,list,{preview=false}={}) {
    const pr=tallyView.project, {x,y,w,h,home}=b;
    const plan=Estates.plan(home.blueprint), style=householdStyles[plan.style-1];
    const wallFinish=home.wall!==Content.PAINT.wall[0][1]?home.wall:null;
    const roofFinish=home.roof!==Content.PAINT.roof[0][1]?home.roof:null;
    const upper=!preview&&revealedVenue()?.building===b?revealedVenue():null;
    const entry=b.plan?.doors[0];
    const crossing=b.walkInEstate&&entry&&P.x===x+entry.x&&P.y===y+entry.y;
    const occupied=!preview&&(upper||crossing||b.plan&&buildingContainsPlayer(b));
    if(!preview&&b.plan)venueDoors(b,[],true);
    const floor=upper?.floor||0, z=tallyElevation(upper);
    const room=upper?venueRoom(upper).blds[0]:b;
    const rise=(plan.floors-1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
    const story=2.45, eaves=rise+story;
    const trace=b.foundation?.points||[[0,0],[w,0],[w,h],[0,h]];
    const grade=trace.map(([a,c])=>[x+a,y+c]);
    const door=x+estateDoorOffset(home);
    const opening=b.foundation?.edges.find(edge=>edge.door);
    const sill=opening?y+(opening.a[1]+opening.b[1])/2:y+h;
    const left=opening?x+Math.min(opening.a[0],opening.b[0]):door+.11;
    const right=opening?x+Math.max(opening.a[0],opening.b[0]):door+.89;
    const minDepth=x+y-.5, maxDepth=x+y+w+h+.03;
    const deckOrder=upper?200:0;
    const add=(depth,paint,offset=deckOrder)=>list.push([depth+offset,null,g=>{
      if(preview){g.save();g.globalAlpha=.67;}
      paint(g);
      if(preview)g.restore();
    }]);
    if(occupied||b.doorMotion?.[0]?.open){
      const view=worldView(room);
      add(minDepth, g=>{
        g.save();
        householdPolygon(g,grade.map(p=>pr(...p,z)));
        if(upper){
          const opening=householdBox(pr,upper.stair.x+.14,upper.stair.y-.45,.77,1.77,z);
          householdPolygon(g,opening,'#2f2622');
          householdPolygon(g,grade.map(p=>pr(...p,z)));
          for(const [i,p] of opening.entries())i?g.lineTo(...p):g.moveTo(...p);
          g.closePath();
          g.clip('evenodd');
        }else g.clip();
        const [origin,east,,south]=householdBox(pr,x,y,w,h,z);
        g.transform((east[0]-origin[0])/w,(east[1]-origin[1])/w,
          (south[0]-origin[0])/h,(south[1]-origin[1])/h,...origin);
        g.drawImage(view.floor,0,0,w,h);
        g.restore();
      });
    }
    for(let i=0;i<grade.length;i++){
      const a=grade[i], end=grade[(i+1)%grade.length];
      const length=Math.hypot(end[0]-a[0],end[1]-a[1]);
      if(length<.01)continue;
      const horizontal=Math.abs(end[0]-a[0])>=Math.abs(end[1]-a[1]);
      const near=horizontal?(a[1]+end[1])/2>y+h/2:(a[0]+end[0])/2>x+w/2;
      const steps=Math.ceil(length/(occupied?2.6:2));
      for(let j=0;j<steps;j++){
        const p=householdMix(a,end,j/steps),q=householdMix(a,end,(j+1)/steps);
        const south=Math.abs(p[1]-q[1])<.1&&Math.abs(p[1]-sill)<.35;
        const start=Math.min(p[0],q[0]), stop=Math.max(p[0],q[0]);
        const aperture=south&&floor===0&&stop>left&&start<right;
        const depth=(p[0]+q[0]+p[1]+q[1])/2;
        const top=occupied?z+(near?.36:story):eaves;
        if(upper&&near){
          add(depth,g=>{
            for(let level=0;level<floor;level++){
              const lo=level*VENUE_STOREY_HEIGHT/TALLY_METRE,hi=(level+1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
              householdPanel(g,householdWall(pr,p,q,lo,hi),style.wall,plan.style-1,-.23,{variation:i*7+j*3+level,finish:wallFinish});
            }
          },0);
        }
        add(depth,g=>{
          const shade=Math.abs(q[0]-p[0])>.15?-.03:-.24;
          const wall=(l,r,bottom,ceiling)=>{
            const options={variation:i*7+j*3,finish:wallFinish};
            const storey=VENUE_STOREY_HEIGHT/TALLY_METRE;
            if(!occupied&&plan.floors>1){
              for(let base=bottom;base<ceiling;base+=storey){
                householdPanel(g,householdWall(pr,l,r,base,Math.min(ceiling,base+storey)),style.wall,plan.style-1,shade,{...options,variation:options.variation+Math.floor(base/storey)});
              }
            }else householdPanel(g,householdWall(pr,l,r,bottom,ceiling),style.wall,plan.style-1,shade,options);
          };
          if(aperture){
            const low=[start,p[1]], high=[stop,p[1]];
            if(start<left)wall(low,[left,p[1]],z,top);
            if(stop>right)wall([right,p[1]],high,z,top);
            if(top>z+2.08)wall([Math.max(start,left),p[1]],[Math.min(stop,right),p[1]],z+2.08,top);
          }else{
            wall(p,q,z,top);
            if(!occupied&&near&&length>2&&(j%2===0||plan.tier==='castle')){
              for(let level=0;level<plan.floors;level++){
                const base=level*VENUE_STOREY_HEIGHT/TALLY_METRE;
                const narrow=plan.tier==='castle'?.32:.23;
                const f=householdMix(p,q,narrow),t=householdMix(p,q,1-narrow);
                householdWindow(g,pr,f,t,base+.96,style,j+2*i+3*level+plan.style,plan.tier==='castle');
              }
            }
          }
          g.beginPath();g.moveTo(...pr(...p,top));g.lineTo(...pr(...q,top));
          g.strokeStyle=style.trim;g.lineWidth=occupied?1.15:1.7;g.stroke();
        });
      }
    }
    if(!floor){
      const a=[left,sill],c=[right,sill],depth=(left+right)/2+sill;
      add(depth+.001,g=>{
        householdPolygon(g,[pr(...a),pr(...c),pr(right,sill+.13),pr(left,sill+.13)],'#958678','#3d3229');
        if(occupied)return;
        const height=2.08;
        const amount=b.doorMotion?.[0]?.amount||0, angle=amount*Math.PI*.49;
        const end=[left+(right-left)*Math.cos(angle),sill-(right-left)*Math.sin(angle)];
        householdPanel(g,householdWall(pr,a,end,0,height),style.trim,15,-.36);
        for(const p of [a,c])householdPolygon(g,householdWall(pr,p,[p[0]+.055,p[1]],0,height+.05),style.trim);
      });
    }
    if(occupied){
      const view=worldView(room);
      for(const item of view.furniture){
        const gx=x+(item.x+lw(item.image)/2)/T,gy=y+item.sortY/T;
        add(gx+gy,g=>{
          const [sx,sy]=pr(gx,gy,z);
          g.drawImage(item.image,sx-lw(item.image)/2,sy-lh(item.image),lw(item.image),lh(item.image));
        });
      }
      const tiles=room.plan.tiles;
      for(let yy=1;yy<h-1;yy++)for(let xx=1;xx<w-1;xx++){
        if(tiles[yy*w+xx]!==Buildings.WALL)continue;
        const a=[x+xx,y+yy+.5],c=[x+xx+1,y+yy+.5];
        add(x+y+xx+yy+1,g=>householdPanel(g,householdWall(pr,a,c,z,z+.85),style.wall,plan.style-1,-.18));
      }
      for(const flight of b.estateStairs||[]){
        if((upper||null)!==flight&& (upper||null)!==flight.parent)continue;
        const above=upper===flight, sx=flight.stair.x+.14, sy=flight.stair.y;
        const material=[2,5,7].includes(plan.style-1)||plan.tier==='castle'?13:15;
        add(sx+sy,g=>{
          const run=1.72, rise=VENUE_STOREY_HEIGHT/TALLY_METRE;
          const start=above?z-rise:z, steps=12;
          for(let j=steps-1;j>=0;j--){
            const tread=run/steps, y=sy+1.34-(j+1)*tread, level=start+(j+1)*rise/steps;
            householdPanel(g,householdWall(pr,[sx,y+tread],[sx+.72,y+tread],level-rise/steps,level),style.trim,material,-.38,{variation:j});
            householdPanel(g,householdBox(pr,sx-.025,y,.77,tread+.02,level),style.trim,material,j>steps-3?-.03:-.11,{variation:j*7});
            householdPolygon(g,householdBox(pr,sx-.025,y+tread,.77,.024,level+.01),'#cfb68d63');
          }
          const rail=householdWall(pr,[sx,sy+1.34],[sx,sy-.38],start+.73,start+.82);
          rail[1]=pr(sx,sy-.38,start+rise+.73);
          rail[2]=pr(sx,sy-.38,start+rise+.82);
          householdPanel(g,rail,style.trim,material,-.28);
          for(const j of [0,4,8,12]){
            const y=sy+1.34-j*run/steps,level=start+j*rise/steps;
            householdPanel(g,householdWall(pr,[sx-.045,y],[sx+.035,y],level,level+.79),style.trim,material,-.30);
          }
        });
      }
      return;
    }
    add(maxDepth,g=>{
      const over=.18,x0=x-over,x1=x+w+over,y0=y-over,y1=y+h+over;
      const pitch=style.pitch*Math.min(w,h)/2;
      const ridge=y0+(y1-y0)*(style.form==='saltbox'?.67:.5);
      const hip=style.form==='hip'?Math.min(1.3,w*.18):style.form==='jerkin'?Math.min(.58,w*.09):0;
      const low=(a,b)=>pr(a,b,eaves), high=(a,b)=>pr(a,b,eaves+pitch);
      const panel=(points,shade)=>{
        const focus=tallyView.focus;
        g.save();
        if(!preview&&focus&&focus.depth<maxDepth&&tallyPointInFace(focus.x,focus.y,points))g.globalAlpha=.42;
        householdPanel(g,points,style.roof,style.tile,shade,{repeat:Math.max(2,Math.ceil(Math.min(w,h)/2)),finish:roofFinish});
        g.restore();
      };
      if(plan.tier==='castle'){
        householdCastleRoof(g,pr,{x,y,w,h},eaves,style,wallFinish);
      }else if(style.form==='shed'){
        panel([high(x0,y0),high(x1,y0),low(x1,y1),low(x0,y1)],-.2);
        householdPanel(g,[low(x1,y0),low(x1,y1),high(x1,y0)],style.trim,plan.style-1,-.31,{finish:wallFinish});
      }else{
        panel([low(x0,y0),low(x1,y0),high(x1-hip,ridge),high(x0+hip,ridge)],-.25);
        panel([high(x0+hip,ridge),high(x1-hip,ridge),low(x1,y1),low(x0,y1)],.05);
        const end=[low(x1,y0),low(x1,y1),high(x1-hip,ridge)];
        if(hip)panel(end,-.27);
        else householdPanel(g,end,style.wall,plan.style-1,-.27,{finish:wallFinish,repeat:3,variation:plan.style});
        // The diagonally projected verge follows the painted end face.
        const verge=([ax,ay],[bx,by])=>{
          g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);
          g.strokeStyle=style.trim;g.lineWidth=1.1;g.stroke();
        };
        verge(end[0],end[2]);verge(end[2],end[1]);
        if(plan.floors>=2||['cross','twin'].includes(style.form)){
          const centers=style.form==='twin'?[.28,.72]:[.28];
          for(const center of centers){
            const middle=x+w*center, width=Math.min(2.2,w*.45);
            const back=pr(middle,y+h*.54,eaves+pitch*.87), tip=pr(middle,y1+.09,eaves+pitch*.69);
            const flankA=pr(middle-width/2,y1+.09,eaves+.11),flankB=pr(middle+width/2,y1+.09,eaves+.11);
            householdPanel(g,[flankA,tip,back],style.roof,style.tile,-.16,{finish:roofFinish});
            householdPanel(g,[back,tip,flankB],style.roof,style.tile,-.30,{finish:roofFinish});
            householdPanel(g,[flankA,flankB,tip],style.wall,plan.style-1,-.14,{finish:wallFinish});
          }
        }
      }
      if(plan.tier!=='castle'){
        const cx=x+w*.72, cy=y+h*.45, base=eaves+pitch*.69, top=base+.97;
        householdPanel(g,householdWall(pr,[cx,cy+.44],[cx+.53,cy+.44],base,top),style.wall,plan.style-1,-.17);
        householdPanel(g,householdWall(pr,[cx+.53,cy],[cx+.53,cy+.44],base,top),style.wall,plan.style-1,-.29);
        householdPanel(g,householdBox(pr,cx-.07,cy-.06,.67,.56,top),style.trim,13,-.26);
        householdPolygon(g,householdBox(pr,cx+.09,cy+.07,.37,.27,top+.012),'#241b18');
      }
    });
  }
  function householdCropLayers(e,list,left,top) {
    const pr=tallyView.project, scale=[.095,.147,.191,.222][e.stage]??.222;
    const w=e.obj.c.width*scale,h=e.obj.c.height*scale;
    let bounds;
    const offsets=e.crop==='pear'?[[.5,.5]]:[[.29,.29],[.72,.29],[.29,.72],[.72,.72]];
    for(const [a,b] of offsets){
      const x=e.x+a,y=e.y+b,[px,py]=pr(x,y),ox=px-w/2,oy=py-h*7/8;
      list.push([x+y,null,g=>g.drawImage(e.obj.c,ox,oy,w,h)]);
      if(!bounds)bounds={left:ox,topY:oy,right:ox+w,bottom:oy+h};
      else {
        bounds.left=Math.min(bounds.left,ox);bounds.topY=Math.min(bounds.topY,oy);
        bounds.right=Math.max(bounds.right,ox+w);bounds.bottom=Math.max(bounds.bottom,oy+h);
      }
    }
    e.rendered={left:left+bounds.left,topY:top+bounds.topY,right:left+bounds.right,
      bottom:top+bounds.bottom,headX:left+(bounds.left+bounds.right)/2};
  }
  function householdRail(list,a,b,posts,gateSide=null) {
    const pr=tallyView.project, depth=(a[0]+b[0]+a[1]+b[1])/2;
    // Open gate leaf rests along the jamb inside the yard, clear of the path.
    const inward=[[0,1],[-1,0],[0,-1],[1,0]][gateSide];
    const end=inward?[a[0]+inward[0]*.68,a[1]+inward[1]*.68]:b;
    list.push([depth,null,g=>{
      for(const z of [.31,.67])householdPanel(g,householdWall(pr,a,end,z,z+.12),'#967553',15,-.21);
    }]);
    for(const point of [a,b]){
      const key=point.join(',');
      if(posts.has(key))continue;
      posts.add(key);
      list.push([point[0]+point[1]+.001,null,g=>{
        const [x,y]=point, top=inward?1.16:1.02;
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
    for(const [edges,gate] of [[state.fences,false],[state.gates,true]]){
      for(const edge of edges.values()){
        if(visible(Estates.xy(edge.from)))householdRail(list,...estateEdgeEnds(edge),posts,gate?edge.side:null);
      }
    }
    for(const {x,y} of state.stalls.values()){
      if(!visible([x,y]))continue;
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
  function householdHandles(bounds) {
    const [x,y,lastX,lastY]=bounds, right=lastX+1,bottom=lastY+1;
    return [[x,(y+bottom)/2],[(x+right)/2,y],[right,(y+bottom)/2],[(x+right)/2,bottom]];
  }
  function householdGrabBoundary(px,py,ghost) {
    if(!tallyView||!ghost.boundary)return;
    const i=householdHandles(ghost.boundary).findIndex(p=>{
      const [x,y]=tallyView.project(...p);
      return Math.hypot(px-x*zoom,py-y*zoom)<=25;
    });
    if(i<0)return;
    const start=tallyGroundTap(px,py);
    return {i,bounds:ghost.boundary.slice(),changed:ghost.boundaryChanged,start};
  }
  function householdMoveBoundary(px,py,ghost,grab) {
    const worldPoint=tallyGroundTap(px,py), dim=grab.i%2;
    const delta=Math.round(worldPoint[dim]-grab.start[dim]);
    const bounds=grab.bounds.slice();
    const limits=[ghost.x-1,ghost.y-1,ghost.x+ghost.w,ghost.y+ghost.h];
    bounds[grab.i]=grab.i<2?Math.min(limits[grab.i],bounds[grab.i]+delta):Math.max(limits[grab.i],bounds[grab.i]+delta);
    return bounds;
  }
  function householdPreview(g,ghost) {
    const pr=tallyView.project, quote=ghost.quote, layers=[], posts=new Set();
    for(const key of quote?.cells||[]){
      const [x,y]=Estates.xy(key);
      householdPolygon(g,householdBox(pr,x,y,1,1,0),'#6da25d33');
    }
    for(const key of quote?.route||[]){
      const [x,y]=Estates.xy(key);
      householdPolygon(g,householdBox(pr,x+.33,y+.33,.34,.34,0),'#ecc88fb3');
    }
    for(const {key} of quote?.objects||[]){
      householdPolygon(g,householdBox(pr,...Estates.xy(key),1,1,0),'#d6a24d80');
    }
    for(const {key} of quote?.errors||[]){
      if(key)householdPolygon(g,householdBox(pr,...Estates.xy(key),1,1,0),'#d8433970');
    }
    for(const edge of quote?.edges||[]){
      const [a,b]=estateEdgeEnds(edge);
      if(edge.shore){
        g.save();g.strokeStyle='#75cbd5';g.setLineDash([3,2]);
        g.beginPath();g.moveTo(...pr(...a));g.lineTo(...pr(...b));g.stroke();g.restore();
      }else householdRail(layers,a,b,posts,edge.from===quote.gate?.from&&edge.to===quote.gate?.to?edge.side:null);
    }
    if(ghost.blueprint){
      const home={blueprint:ghost.blueprint.id,w:ghost.w,layout:2};
      const trace=EstateArt.walkIn?.[home.blueprint]?.trace;
      householdShell({...ghost,home,foundation:trace?LandmarkFootprints.compileTrace(trace):null},layers,{preview:true});
    }else if(ghost.kind==='stall'||ghost.kind==='plot'){
      householdPanel(g,householdBox(pr,ghost.x,ghost.y,ghost.w,ghost.h,0),'#745241',14,-.22);
    }
    layers.sort((a,b)=>a[0]-b[0]);
    for(const [, ,paint] of layers)paint(g);
    if(ghost.boundary){
      const [x,y,east,south]=ghost.boundary;
      g.save();
      g.setLineDash([4/zoom,4/zoom]);
      householdPolygon(g,householdBox(pr,x,y,east-x+1,south-y+1,0),null,'#ffda95');
      g.restore();
      for(const p of householdHandles(ghost.boundary)){
        g.beginPath();g.arc(...pr(...p),9/zoom,0,Math.PI*2);
        g.fillStyle='#f2ce8b';g.fill();g.strokeStyle='#452d22';g.lineWidth=2/zoom;g.stroke();
      }
      for(const [key,color] of [[quote?.plotCell,'#81c978'],[quote?.stallCell,'#f3bf68']]){
        if(!key)continue;
        householdPolygon(g,householdBox(pr,...Estates.xy(key),key===quote.stallCell?2:1,key===quote.stallCell?3:1,0),null,color);
      }
    }
  }
