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
    [2,3,1,2],[1,2,1,3],[0,3,2,1],[0,1,0,2],
  ];
  function householdStyleRoof(g,pr,{x,y,w,h},eaves,plan,style,finish,wallFinish,panel) {
    const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
    const bays=householdRoofBays[plan.style-1][tier];
    const condition=householdCondition[plan.style-1][tier];
    const north=y-.19,south=y+h+.20;
    const pitch=Math.min(h,w)*style.pitch*.48;
    let west=x-.19;
    bays.forEach((fraction,index)=>{
      const east=index===bays.length-1?x+w+.19:west+w*fraction;
      const primary=fraction===Math.max(...bays);
      const base=eaves+(primary?0:.08);
      const height=pitch*(primary?1:style.form==='hip'?.34:.61);
      const split=style.form==='saltbox'?.67:style.form==='shed'?.31:.5;
      const ridge=north+(south-north)*split;
      const hip=style.form==='hip'?Math.min(.85,(east-west)*.24):style.form==='jerkin'?.38:0;
      const left=west+hip,right=east-hip;
      const a=pr(west,north,base),b=pr(east,north,base),c=pr(east,south,base),d=pr(west,south,base);
      const l=pr(left,ridge,base+height),r=pr(right,ridge,base+height);
      const phase=plan.style*23+tier*11+index*19;
      const flat=style.form==='shed'&&!primary;
      if(flat){
        const e=pr(west,north,base+height*.7),f=pr(east,north,base+height*.7);
        panel([e,f,c,d],-.12,phase);
        householdPanel(g,[b,c,f],style.wall,plan.style-1,-.28,{variation:phase,finish:wallFinish});
      }else{
        panel([a,b,r,l],-.25,phase,condition);
        panel([l,r,c,d],condition===0?.035:-.035,phase+3,condition);
        if(hip)panel([b,c,r],-.20,phase+7,condition);
        else householdPanel(g,[b,c,r],style.wall,plan.style-1,-.24,{repeat:2,variation:phase,finish:wallFinish});
      }
      // Both exposed eaves have a soffit and a narrow shadow on the wall below.
      for(const [p,q] of [[[west,south],[east,south]],[[east,north],[east,south]]]){
        householdPanel(g,householdWall(pr,p,q,base-.13,base-.025),style.trim,15,-.37,{variation:phase});
      }
      if(condition===2&&primary){
        const patch=householdMix([west,south,base],[east,south,base],.38);
        const q=[patch[0]+Math.min(.52,(east-west)*.15),patch[1],patch[2]];
        const slope=height/(south-ridge);
        householdPanel(g,[pr(...patch),pr(...q),pr(q[0],q[1]-.30,q[2]+slope*.30),
          pr(patch[0],patch[1]-.30,patch[2]+slope*.30)],style.roof,style.tile,.11,{variation:phase+41,finish});
      }
      if((style.form==='cross'||style.form==='twin'||plan.style===7)&&primary){
        const middle=west+(east-west)*.62, half=Math.min(.78,(east-west)*.28);
        const tip=pr(middle,south+.04,base+height*.62), back=pr(middle,ridge,base+height*.94);
        const e=pr(middle-half,south+.04,base), f=pr(middle+half,south+.04,base);
        panel([e,tip,back],-.18,phase+17,condition);
        panel([back,tip,f],-.26,phase+13,condition);
        householdPanel(g,[e,f,tip],style.wall,plan.style-1,-.06,{variation:phase+11,finish:wallFinish});
      }
      if(primary&&index===bays.indexOf(Math.max(...bays))){
        const cx=west+(east-west)*.49,cy=ridge+(south-ridge)*.22;
        const flue=plan.style===5?.71:.51;
        const heel=base+height*(1-(cy-ridge)/(south-ridge))-.15, crown=heel+(plan.style===5?1.29:.91);
        householdPanel(g,householdWall(pr,[cx,cy+.40],[cx+flue,cy+.40],heel,crown),
          style.wall,plan.style-1,-.21,{variation:phase});
        householdPanel(g,householdWall(pr,[cx+flue,cy],[cx+flue,cy+.40],heel,crown),
          style.wall,plan.style-1,-.38,{variation:phase+4});
        householdPanel(g,householdBox(pr,cx-.055,cy-.055,flue+.11,.51,crown),style.trim,13,-.28);
        householdPolygon(g,householdBox(pr,cx+.08,cy+.07,flue-.16,.26,crown+.012),'#251e1a');
      }
      west=east;
    });
  }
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
  function householdPanel(g,points,color,tile,shade=0,{repeat=1,variation=0,finish,condition=1}={}) {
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
  function householdFacadeDetail(g,pr,p,q,base,style,plan,index) {
    const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
    if(span<.55)return;
    const east=Math.abs(q[1]-p[1])>Math.abs(q[0]-p[0]);
    const projectEdge=(a,amount)=>[a[0]+(east?amount:0),a[1]+(east?0:amount)];
    const pier=['#846450','#634d3a','#7c6241','#957a62','#765246','#716b5d','#73523e','#c1ad8f'][plan.style-1];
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
    if([1,2,3,7].includes(plan.style)&&span>1.25&&index%2===0){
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
    for(let j=0;j<rings.length;j++){
      g.save();
      g.beginPath();
      if(j===0)g.rect(Math.min(...xs)-2,Math.min(...ys)-2,
        Math.max(...xs)-Math.min(...xs)+4,Math.max(...ys)-Math.min(...ys)+4);
      else g.arc(x,y,radius*rings[j-1],0,Math.PI*2);
      if(rings[j]){
        g.moveTo(x+radius*rings[j],y);
        g.arc(x,y,radius*rings[j],0,Math.PI*2);
      }
      g.clip('evenodd');
      g.globalAlpha*=alpha*(1-transparency*j/(rings.length-1));
      paint(g);
      g.restore();
    }
  }
  function householdShell(b,list,{preview=false,projection=null}={}) {
    const pr=projection||tallyView.project, {x,y,w,h,home}=b;
    const plan=Estates.plan(home.blueprint), style=householdStyles[plan.style-1];
    const wallFinish=home.wall&&home.wall!==Content.PAINT.wall[0][1]?home.wall:null;
    const roofFinish=home.roof&&home.roof!==Content.PAINT.roof[0][1]?home.roof:null;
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
      if(preview){g.save();if(!projection)g.globalAlpha=.67;}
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
        const edge=plan.style===8?'#77645566':plan.style===6?'#353c4166':'#49312155';
        g.strokeStyle=edge;g.lineWidth=.055;
        g.strokeRect(.18,.18,w-.36,h-.36);
        if(plan.style===8||plan.style===6){
          g.strokeStyle='#e0c8a360';g.lineWidth=.035;
          g.strokeRect(.29,.29,w-.58,h-.58);
        }
        if(plan.tier==='castle'){
          const center=(left+right)/2-x, width=floor?1.65:2.30, start=floor?2.3:1.8;
          const end=h-1.1;
          const p=[center-width/2,start],q=[center+width/2,end];
          g.save();
          g.globalAlpha=.64;
          householdPanel(g,[[p[0],p[1]],[q[0],p[1]],q,[p[0],q[1]]],
            '#b3a58c',13,.12,{repeat:4,variation:floor*3+1});
          g.restore();
          g.strokeStyle='#826b4eaa';g.lineWidth=.064;
          g.strokeRect(...p,q[0]-p[0],q[1]-p[1]);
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
      for(let j=0;j<steps;j++){
        const p=householdMix(a,end,j/steps),q=householdMix(a,end,(j+1)/steps);
        const south=Math.abs(p[1]-q[1])<.1&&Math.abs(p[1]-sill)<.35;
        const start=Math.min(p[0],q[0]), stop=Math.max(p[0],q[0]);
        const aperture=south&&floor===0&&stop>left&&start<right;
        const depth=(p[0]+q[0]+p[1]+q[1])/2;
        const top=occupied?z+story:eaves;
        if(upper&&near){
          add(depth,g=>{
            for(let level=0;level<floor;level++){
              const lo=level*VENUE_STOREY_HEIGHT/TALLY_METRE,hi=(level+1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
              householdPanel(g,householdWall(pr,p,q,lo,hi),style.wall,plan.style-1,-.23,{variation:i*7+j*3+level,finish:wallFinish});
            }
          },0);
        }
        const paintWall=g=>{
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
          if(!occupied&&near&&!aperture&&plan.tier!=='castle'){
            for(let level=0;level<plan.floors;level++)
              householdFacadeDetail(g,pr,p,q,level*VENUE_STOREY_HEIGHT/TALLY_METRE,style,plan,j);
          }
          g.beginPath();g.moveTo(...pr(...p,top));g.lineTo(...pr(...q,top));
          g.strokeStyle=style.trim;g.lineWidth=.7;g.stroke();
        };
        add(depth,g=>{
          const focus=preview?null:tallyView.focus;
          const foreground=focus&&depth>focus.depth;
          const alpha=occupied&&near?.26+.33*(upper?0:(b.fa||0)):1;
          householdReveal(g,paintWall,foreground?focus:null,householdWall(pr,p,q,z,top),alpha);
        });
      }
    }
    if(!floor){
      const a=[left,sill],c=[right,sill],depth=(left+right)/2+sill;
      add(depth-.015,g=>{
        householdPanel(g,[pr(...a),pr(...c),pr(right,sill+.21),pr(left,sill+.21)],'#af9879',13,.10);
        householdPolygon(g,[pr(left,sill+.15),pr(right,sill+.15),pr(right,sill+.21),pr(left,sill+.21)],'#d8bc8d80');
      });
      const height=2.08;
      const amount=b.doorMotion?.[0]?.amount??(occupied?1:0),angle=amount*Math.PI*.49;
      const end=[left+(right-left)*Math.cos(angle),sill-(right-left)*Math.sin(angle)];
      add((a[0]+a[1]+end[0]+end[1])/2,g=>{
        householdPanel(g,householdWall(pr,a,end,0,height),style.trim,15,-.36);
      });
      for(const p of [a,c]){
        const half=p===a?-.085:.085;
        const q=[p[0]+half,p[1]],face=householdWall(pr,p,q,0,height+.08);
        add(p[0]+p[1]+.004,g=>{
          const focus=preview?null:tallyView.focus;
          householdReveal(g,g=>{
            householdPanel(g,face,style.trim,plan.style===6||plan.style===8?13:15,-.14);
            householdPanel(g,householdWall(pr,p,[p[0],p[1]-.11],0,height+.08),style.wall,plan.style-1,-.31);
          },focus&&p[0]+p[1]>focus.depth?focus:null,face);
        });
      }
    }
    if(!occupied&&[2,4,7].includes(plan.style)){
      const a=left-.19,c=right+.19,z=2.33,lip=sill+.53;
      add((a+c)/2+lip,g=>{
        householdPanel(g,[pr(a,sill-.10,z+.32),pr(c,sill-.10,z+.32),
          pr(c,lip,z),pr(a,lip,z)],style.roof,style.tile,-.18,{variation:plan.style+10});
        householdPanel(g,householdWall(pr,[a,lip],[c,lip],z-.10,z),
          style.trim,15,-.29);
      });
    }
    if(occupied){
      const view=worldView(room);
      for(const item of view.furniture){
        if(item.piece?.endsWith('_rug'))continue;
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
        const material=[4,6,8].includes(plan.style)||plan.tier==='castle'?13:15;
        const run=1.72,rise=VENUE_STOREY_HEIGHT/TALLY_METRE;
        const start=above?z-rise:z,steps=12;
        add(sx+sy,g=>{
          g.save();
          if(above){
            const hole=householdBox(pr,sx,sy-.45,.77,1.77,z);
            householdPolygon(g,hole);g.clip();
          }
          for(let j=steps-1;j>=0;j--){
            const tread=run/steps, y=sy+1.34-(j+1)*tread, level=start+(j+1)*rise/steps;
            householdPanel(g,householdWall(pr,[sx,y+tread],[sx+.72,y+tread],level-rise/steps,level),style.trim,material,-.38,{variation:j});
            householdPanel(g,householdBox(pr,sx-.025,y,.77,tread+.02,level),style.trim,material,j>steps-3?-.03:-.11,{variation:j*7});
            householdPolygon(g,householdBox(pr,sx-.025,y+tread,.77,.024,level+.01),'#cfb68d41');
          }
          const rail=householdWall(pr,[sx,sy+1.34],[sx,sy-.38],start+.73,start+.82);
          rail[1]=pr(sx,sy-.38,start+rise+.73);
          rail[2]=pr(sx,sy-.38,start+rise+.82);
          householdPanel(g,rail,style.trim,material,-.28);
          for(const j of [0,4,8,12]){
            const y=sy+1.34-j*run/steps,level=start+j*rise/steps;
            householdPanel(g,householdWall(pr,[sx-.045,y],[sx+.035,y],level,level+.79),style.trim,material,-.30);
          }
          g.restore();
        });
      }
      return;
    }
    add(maxDepth,g=>{

      const panel=(points,shade,variation=0,condition=1)=>{
        const focus=preview?null:tallyView.focus;
        g.save();
        if(!preview&&focus&&focus.depth<maxDepth&&tallyPointInFace(focus.x,focus.y,points))g.globalAlpha=.42;
        householdPanel(g,points,style.roof,style.tile,shade,{repeat:Math.max(2,Math.ceil(Math.min(w,h)/2)),
          variation,condition,finish:roofFinish});
        g.restore();
      };
      if(plan.tier==='castle')householdCastleRoof(g,pr,{x,y,w,h},eaves,style,wallFinish);
      else householdStyleRoof(g,pr,{x,y,w,h},eaves,plan,style,roofFinish,wallFinish,panel);
    });
  }
  function householdFoundation(id) {
    const trace=EstateArt.walkIn?.[id]?.trace;
    return trace?LandmarkFootprints.compileTrace(trace):null;
  }
  async function householdThumb(canvas,id) {
    const plan=Estates.plan(id);
    if(!plan)return false;
    await img('estates/household-materials.png').p;
    const {w,h}=plan;
    const style=householdStyles[plan.style-1];
    const roofHeight=plan.tier==='castle'?4:Math.min(w,h)*style.pitch*.48+1.4;
    const height=(plan.floors-1)*VENUE_STOREY_HEIGHT/TALLY_METRE+2.45+roofHeight;
    const unit=Math.min((canvas.width-16)/(w+h+.8),(canvas.height-12)/((w+h)/2+height*TALLY_METRE/T));
    const project=(x,y,z=0)=>[canvas.width/2+unit*(x-y-(w-h)/2),
      canvas.height-7+unit*((x+y-w-h)/2-z*TALLY_METRE/T)];
    const layers=[];
    householdShell({x:0,y:0,w,h,home:{blueprint:id,w,layout:2},foundation:householdFoundation(id)},layers,
      {preview:true,projection:project});
    layers.sort((a,b)=>a[0]-b[0]);
    const g=canvas.getContext('2d');
    g.clearRect(0,0,canvas.width,canvas.height);
    for(const [,,paint] of layers)paint(g);
    return true;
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
  function householdRail(list,a,b,posts,gateSide=null,stall=false) {
    const pr=tallyView.project, depth=(a[0]+b[0]+a[1]+b[1])/2;
    // Open gate leaf rests along the jamb inside the yard, clear of the path.
    const inward=[[0,1],[-1,0],[0,-1],[1,0]][gateSide];
    const end=inward?[a[0]+inward[0]*.68,a[1]+inward[1]*.68]:b;
    list.push([depth,null,g=>{
      const wear=Math.abs(Math.round(a[0]*13+b[1]*17))%9;
      for(const z of stall?[.24,.60,.92]:[.31,.67]){
        householdPanel(g,householdWall(pr,a,end,z,z+(stall?.15:.11)),stall?'#80614a':'#967553',15,-.23,{variation:wear});
        const p=[a[0],a[1]-.035],q=[end[0],end[1]-.035];
        householdPolygon(g,[pr(...a,z+.11),pr(...end,z+.11),pr(...q,z+.11),pr(...p,z+.11)],'#ad8b62');
      }
    }]);
    for(const point of [a,b]){
      const key=point.join(',');
      if(posts.has(key))continue;
      posts.add(key);
      list.push([point[0]+point[1]+.001,null,g=>{
        const [x,y]=point, top=stall?1.27:inward?1.16:1.02;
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
    for(const [edges,gate] of [[state.gates,true],[state.fences,false]]){
      for(const edge of edges.values()){
        if(visible(Estates.xy(edge.from)))householdRail(list,...estateEdgeEnds(edge),posts,gate?edge.side:null);
      }
    }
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
        householdRail(list,a,b,posts,null,true);
      }
      // Half a front rail keeps the entrance readable and sorts over the animal.
      householdRail(list,[x+1,y+3],[x+2,y+3],posts,null,true);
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
      householdShell({...ghost,home,foundation:householdFoundation(home.blueprint)},layers,{preview:true});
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
