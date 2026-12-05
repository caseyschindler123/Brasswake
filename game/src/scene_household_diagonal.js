  // Households use the outdoor projection without changing world cells or the town chart.
  const householdStyles = [
    {wall:'#c4ac87',roof:'#a34e32',trim:'#553523',pitch:.72,form:'gable',tile:8,courses:[92,102]},
    {wall:'#9caa9c',roof:'#51696b',trim:'#383e33',pitch:.53,form:'saltbox',tile:10,courses:[90,112],roofTint:'#59676b65'},
    {wall:'#b6ac93',roof:'#88704e',trim:'#5c402a',pitch:.48,form:'cross',tile:10},
    {wall:'#c79b68',roof:'#a48547',trim:'#67452d',pitch:.55,form:'jerkin',tile:11},
    {wall:'#65534b',roof:'#464745',trim:'#45413d',pitch:.44,form:'shed',tile:9},
    {wall:'#a29c84',roof:'#626a77',trim:'#534b42',pitch:.50,form:'hip',tile:9},
    {wall:'#bb9063',roof:'#755740',trim:'#503d2d',pitch:1.34,form:'gable',tile:10,courses:[86,104]},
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
  const householdRoofPatina=[
    {earth:'#bba1798e',shade:'#513e32aa',growth:'#74865a88'}, // salt and shaded dock timber
    {earth:'#6a655095',shade:'#39463eab',growth:'#5d773587'}, // wet reed and moss
    {earth:'#a18b5790',shade:'#4c3e28a5',growth:'#77774682'}, // sun, dust and old thatch
    {earth:'#a892658a',shade:'#554837a3',growth:'#78834b86'}, // road dust and clay
    {earth:'#77716893',shade:'#302c2acb',growth:'#68635b8a'}, // iron oxidation and forge soot
    {earth:'#949a8b99',shade:'#343a42a4',growth:'#6b7a53ae'}, // damp seams on stone and slate
    {earth:'#9c95785c',shade:'#514e466f',growth:'#74775b77'}, // dry Highwatch timber away from snow
    {earth:'#9c8d7659',shade:'#51484078',growth:'#7b7c565d'}, // light runoff on maintained slate
  ];
  function householdRoofWeather(g,pr,vertices,plan,condition,phase,climate,chimney){
    let [a,b,c,d]=vertices;
    const shaded=a[2]+b[2]<c[2]+d[2];
    if(shaded)[a,b,c,d]=[d,c,b,a];
    const span=Math.hypot(b[0]-a[0],b[1]-a[1]), run=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);
    if(pr===tallyView?.project){
      const roof=RoofWeather.plan(climate.region,Math.floor(Math.min(...vertices.map(p=>p[0]))),
        Math.floor(Math.min(...vertices.map(p=>p[1]))));
      const smoke=[];
      if(chimney&&Math.abs(b[0]-a[0])>.08&&Math.abs(d[1]-a[1])>.08){
        const u=(chimney[0]-a[0])/(b[0]-a[0]),v=(chimney[1]-a[1])/(d[1]-a[1]);
        if(u>0&&u<1&&v>0&&v<1)smoke.push([u*span,v*run]);
      }
      RoofWeather.cachedQuad(g,pr,[a,b,c,d],roof,{face:phase,edge:1,shade:shaded?.22:.05,smoke});
      return;
    }
    if(condition===0&&!climate.snow)return;
    if(span<.32||run<.32)return;
    const palette=householdRoofPatina[plan.style-1];
    const seed=Math.imul(plan.style*31+phase,1597334677);
    const pick=n=>{
      const hash=Math.imul(seed^Math.imul(n,668265263),2246822519);
      return ((hash^(hash>>>15))>>>0)/4294967296;
    };
    const at=(u,v)=>pr(...householdMix(householdMix(a,b,clamp(u,.012,.988)),
      householdMix(d,c,clamp(u,.012,.988)),clamp(v,.012,.988)));
    const surface=(points,color)=>householdPolygon(g,points.map(([u,v])=>at(u,v)),color);
    const patch=(u,v,w,h,color,step)=>{
      const rim=Array.from({length:12},(_,i)=>{
        const angle=i*Math.PI/6;
        const size=.72+pick(step*19+i)*.34;
        return at(u+Math.cos(angle)*w*size,v+Math.sin(angle)*h*size);
      });
      g.beginPath();g.moveTo(...householdMix(rim.at(-1),rim[0],.5));
      for(const [i,tip] of rim.entries())g.quadraticCurveTo(...tip,...householdMix(tip,rim[(i+1)%rim.length],.5));
      g.closePath();g.fillStyle=color;g.fill();
    };
    if(condition===2){
      // Replacement courses lie across the slope. Keep their ends stepped.
      const u=.27+pick(1)*.45,v=.35+pick(2)*.38,w=Math.min(.21,.48/span),h=Math.min(.16,.34/run);
      surface([[u-w,v-h],[u+w*.57,v-h],[u+w*.57,v-h*.22],[u+w,v-h*.22],
        [u+w,v+h],[u-w*.62,v+h],[u-w*.62,v+h*.23],[u-w,v+h*.23]],palette.earth);
    }
    const heavy=condition===3;
    const u=.14+pick(3)*.69,v=(pick(6)>.57?.72:.43)+pick(4)*.21;
    const width=Math.min(.23,(heavy?.59:.40)*(.66+pick(16)*.69)/span);
    const height=Math.min(.28,(heavy?.55:.36)*(.65+pick(26)*.70)/run);
    const damp=climate.wet||plan.style===6;
    // Under the eave and along a shaded junction, not across the whole field.
    if(condition!==0){
      const pigment=damp||plan.style===1?palette.growth:palette.earth;
      patch(u,v,width*.89,height*.88,pigment,5);
      // Smaller adjoining clumps feather the perimeter and leave tile ends visible.
      for(let i=0;i<7;i++){
        const edge=.54+pick(90+i)*.68,angle=pick(100+i)*Math.PI*2;
        const fleck=.11+pick(110+i)*.24;
        patch(u+width*Math.cos(angle)*edge,v+height*Math.sin(angle)*edge,
          width*fleck,height*fleck,pigment,101+i);
      }
    }
    if(condition!==0&&(heavy||damp&&pick(6)>.63)){
      patch(u+width*.87,v+height*.32,width*.57,height*.43,palette.growth,7);
      patch(u-width*.55,v-height*.55,width*.45,height*.58,palette.earth,8);
    }
    const channel=.11+pick(9)*.78,drift=(pick(10)-.5)*.033;
    const start=heavy?.21+pick(11)*.35:.50+pick(11)*.26;
    const streak=Math.min(.074,(heavy?.23:.13)/span);
    if(condition!==0){
      // Water follows the fall of the roof, with breaks at raised course ends.
      g.save();g.globalAlpha*=.68;
      const length=.91-start;
      for(let i=0;i<3;i++){
        const at=.20+i*.29+pick(151+i)*.07;
        patch(channel+drift*at,start+length*at,streak*(.21+pick(154+i)*.32),
          length*(.11+pick(157+i)*.05),palette.shade,165+i);
      }
      g.restore();
    }
    if(condition!==0&&chimney&&Math.abs(b[0]-a[0])>.08&&Math.abs(d[1]-a[1])>.08){
      const cx=(chimney[0]-a[0])/(b[0]-a[0]),cy=(chimney[1]-a[1])/(d[1]-a[1]);
      if(cx>.03&&cx<.97&&cy>.04&&cy<.92){
        const spread=Math.min(.22,(plan.style===5?.66:.37)/span);
        patch(cx+spread*.29,cy+.13,spread,Math.min(.28,.59/run),palette.shade,12);
      }
    }
    if(climate.wet&&condition>0&&run>1.2&&pick(13)>.35){
      // Short reed tips and grass grow from the damp moss seam, with the
      // roots against the slope and only the blades lifting off it.
      const rootU=u-width*.14,rootV=v-height*.13;
      patch(rootU,rootV,width*.49,height*.37,'#657641af',14);
      for(let i=0;i<5;i++){
        const t=rootU+(pick(30+i)-.5)*width*.92,k=rootV+(pick(40+i)-.5)*height*.53;
        const root=householdMix(householdMix(a,b,t),householdMix(d,c,t),k);
        const blade=.08+pick(50+i)*.11;
        householdPolygon(g,[pr(...root),pr(root[0]+.024,root[1]-.018,root[2]+blade*.31),
          pr(root[0]+(pick(60+i)-.5)*.16,root[1]-.055,root[2]+blade)],i%2?'#8e9955b8':'#596e35d0');
      }
    }
    if(climate.snow){
      // Snow survives in the lee of ridge and wall joints. Offset the
      // scalloped crust along the slope and leave the warm roof between drifts.
      const lee=.12+pick(17)*.74,extent=Math.min(.44,(heavy?1.24:.91)*(.67+pick(24)*.63)/span);
      const depth=Math.min(.18,(heavy?.67:.42)*(.74+pick(25)*.63)/run);
      const bank=(center,width,cap,spread,downhill,step,colors)=>{
        const course=Array.from({length:13},(_,i)=>{
          const t=i/12, u=center+width*(2*t-1);
          const cover=Math.sin(Math.PI*t)**.62*(.68+pick(step+i)*.45);
          return {u,cover,head:cap+downhill*spread*pick(step+i+31)*.17};
        });
        const crest=course.map(({u,head})=>[u,head]);
        const edge=(atDepth)=>course.map(({u,head,cover})=>[u,head+downhill*spread*atDepth*cover]).reverse();
        surface([...crest,...edge(1)],colors[0]);
        surface([...crest,...edge(.69)],colors[1]);
        // Gaps and ice crumbs let individual shingle ends interrupt the bank.
        for(let i=0;i<5;i++){
          const {u,head,cover}=course[2+i*2];
          const tail=head+downhill*spread*cover*(.74+pick(step+70+i)*.42);
          const size=width*(.027+pick(step+80+i)*.023);
          surface([[u-size,tail],[u+size,tail-downhill*spread*.08],
            [u+size*.46,tail+downhill*spread*.17],[u-size*.63,tail+downhill*spread*.08]],colors[0]);
        }
      };
      const ridge=pick(18)>.33;
      const rim=ridge?.025+pick(20)*.075:.977-pick(20)*.047;
      const direction=ridge?1:-1;
      if(pick(21)>.48){
        bank(lee-extent*.19,extent*.67,rim,depth,direction,130,['#aec4c781','#e1ebe5bf']);
        bank(lee+extent*.67,extent*.27,rim+direction*depth*.22,depth*.44,direction,193,
          ['#b0c6c992','#dce9e5ab']);
      }else bank(lee,extent*.78,rim,depth*.9,direction,130,['#aec4c781','#e4eee9c6']);
      if(heavy&&pick(31)>.66)
        bank(.17+pick(32)*.63,extent*.44,ridge?.971:.043,depth*.53,-direction,243,['#b6cdd18c','#dae8e6ac']);
    }
  }
  // House and civic roofs use the same world scale. Keep the painted lap
  // shadows and sample the courses along the developed slope, not the screen.
  function householdMeasuredCover(g,pr,vertices,style,shade,finish,x,y,axis=0){
    const across=1-axis,[a,b,c,d]=vertices;
    const top=householdMix(a,b,.5),bottom=householdMix(d,c,.5);
    const run=Math.abs(bottom[across]-top[across]);
    const developed=Math.hypot(run,(bottom[2]-top[2])/TallyportPlan.tileMetres);
    const density=run>.001?developed/run:1;
    const origin=[x,y], [course,lap]=style.courses;
    const uv=vertices.map(p=>[(p[axis]-origin[axis])*course,(p[across]-origin[across])*lap*density]);
    const face=vertices.map(p=>pr(...p));
    householdContinuous(g,face,uv,style.roof,style.tile,shade);
    if(style.roofTint)householdPolygon(g,face,style.roofTint);
    if(finish){
      g.save();g.globalAlpha*=.36;householdPolygon(g,face,finish);g.restore();
    }
  }
  function householdStyleRoof(g,pr,{x,y,w,h},eaves,plan,style,finish,wallFinish,panel,partIndex,climate) {
    const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
    const bays=householdRoofBays[plan.style-1][tier];
    const condition=householdCondition[plan.style-1][tier];
    const over=[.29,.40,.33,.32,.20,.23,.64,.28][plan.style-1];
    const north=y-over,south=y+h+over;
    const pitch=Math.min(h,w)*style.pitch*.48;
    const anchoredRoof=(vertices,shade,condition,phase,chimney)=>{
      const warm=condition===0?.035:condition===3?-.035:0;
      if(style.courses)householdMeasuredCover(g,pr,vertices,style,shade+warm,finish,x,y);
      else{
        const uv=vertices.map(([u,v,z])=>[(u-x)*53,((v-y)+(z-eaves)*.29)*53]);
        householdContinuous(g,vertices.map(p=>pr(...p)),uv,style.roof,style.tile,shade+warm,finish);
      }
      householdRoofWeather(g,pr,vertices,plan,condition,phase,climate,chimney);
    };
    let west=x-over;
    bays.forEach((fraction,index)=>{
      const east=index===bays.length-1?x+w+over:west+w*fraction;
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
        householdPanel(g,householdBox(pr,west,north,east-west,south-north,terrace),style.wall,13,-.02,
          {repeat:3,variation:phase});
        for(const [a,b] of [[[west,south],[east,south]],[[east,north],[east,south]]]){
          householdPanel(g,householdWall(pr,a,b,base,terrace+.27),style.wall,13,-.25,{variation:phase});
          householdPolygon(g,householdWall(pr,a,b,terrace+.19,terrace+.27),'#776c58');
        }
      }else{
        anchoredRoof([[west,north,base],[east,north,base],[right,ridge,base+height],[left,ridge,base+height]],-.25,condition,phase+17);
        anchoredRoof([[left,ridge,base+height],[right,ridge,base+height],[east,south,base],[west,south,base]],-.02,condition,phase+41,chimney);
        if(hip)panel([b,c,r],-.20,phase+7,condition);
        else householdPanel(g,[b,c,r],style.wall,plan.style-1,-.24,{repeat:2,variation:phase,finish:wallFinish});
      }
      // Both exposed eaves have a soffit and a narrow shadow on the wall below.
      for(const [p,q] of [[[west,south],[east,south]],[[east,north],[east,south]]]){
        householdPanel(g,householdWall(pr,p,q,base-.22,base-.025),style.trim,15,-.37,{variation:phase});
      }
      if(condition===2&&primary&&plan.style!==5&&!style.courses){
        const patch=householdMix([west,south,base],[east,south,base],.38);
        const q=[patch[0]+Math.min(.52,(east-west)*.15),patch[1],patch[2]];
        const slope=height/(south-ridge);
        householdPanel(g,[pr(...patch),pr(...q),pr(q[0],q[1]-.30,q[2]+slope*.30),
          pr(patch[0],patch[1]-.30,patch[2]+slope*.30)],style.roof,style.tile,.11,{variation:phase+41,finish});
      }
      if(primary&&[1,3,7].includes(plan.style)&&tier>0){
        const middle=west+(east-west)*.57,half=Math.min(1.07,(east-west)*.29);
        const edge=plan.style===7?.29:.12;
        const yTip=south+edge,yJoin=ridge+(south-ridge)*.42,peak=base+height*.58;
        const back=pr(middle,yJoin,peak),tip=pr(middle,yTip,peak);
        const e=pr(middle-half,yTip,base),f=pr(middle+half,yTip,base);
        const l=pr(middle-half,south,base),r=pr(middle+half,south,base);
        if(style.courses){
          householdMeasuredCover(g,pr,[[middle-half,yTip,base],[middle-half,south,base],
            [middle,yJoin,peak],[middle,yTip,peak]],style,-.11,finish,x,y,1);
          householdMeasuredCover(g,pr,[[middle,yTip,peak],[middle,yJoin,peak],
            [middle+half,south,base],[middle+half,yTip,base]],style,-.24,finish,x,y,1);
        }else{
          panel([e,tip,back,l],-.11,phase+17,condition);
          panel([tip,f,r,back],-.24,phase+13,condition);
        }
        householdPanel(g,[e,f,tip],style.wall,plan.style-1,-.12,{variation:phase+11,finish:wallFinish});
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
      west=east;
    });
  }
  function householdAnnexRoof(g,pr,{x,y,w,h},eaves,plan,style,panel,variant,climate,finish){
    const barn=plan.style===3;
    const base=eaves-.03,rear=y-.16,front=y+h+(barn?.40:.23),east=x+w+.17,west=x-.17;
    const crest=base+Math.max(.48,Math.min(w,h)*(barn?(variant===1?.77:.61):style.pitch*.63));
    const ridge=(east+west)/2;
    const tip=pr(ridge,front,crest);
    const a=pr(west,front,base),b=pr(east,front,base);
    const tier=['cottage','homestead','great-house','manor'].indexOf(plan.tier);
    const condition=householdCondition[plan.style-1][tier]??3;
    const westSlope=[[west,rear,base],[ridge,rear,crest],[ridge,front,crest],[west,front,base]];
    const eastSlope=[[ridge,rear,crest],[east,rear,base],[east,front,base],[ridge,front,crest]];
    if(style.courses){
      householdMeasuredCover(g,pr,[westSlope[0],westSlope[3],westSlope[2],westSlope[1]],style,-.16,finish,x,y,1);
      householdMeasuredCover(g,pr,[eastSlope[0],eastSlope[3],eastSlope[2],eastSlope[1]],style,-.26,finish,x,y,1);
    }else{
      panel(westSlope.map(p=>pr(...p)),-.16,plan.style+11);
      panel(eastSlope.map(p=>pr(...p)),-.26,plan.style+15);
    }
    householdRoofWeather(g,pr,[westSlope[1],westSlope[2],westSlope[3],westSlope[0]],plan,condition,21+variant*47+tier*13,climate);
    householdRoofWeather(g,pr,[eastSlope[0],eastSlope[3],eastSlope[2],eastSlope[1]],plan,condition,37+variant*47+tier*13,climate);
    householdPanel(g,[a,b,tip],style.wall,barn?15:plan.style-1,-.21,{variation:plan.style});
    if(barn){
      const gableY=front+.013,span=east-west;
      const left=[ridge-span*.20,gableY],right=[ridge+span*.20,gableY];
      householdPanel(g,householdWall(pr,left,right,base+.14,base+.47),style.trim,15,-.23);
    }
    householdPanel(g,householdWall(pr,[west,front],[east,front],base-.17,base),style.trim,15,-.28);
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
  function householdContinuous(g,points,uv,color,tile,shade,finish){
    householdPolygon(g,points,color);
    const swatch=householdSwatch(tile);
    if(swatch){
      const [p,q]=points,s=points.at(-1);
      const [[u,v],[uq,vq]]=uv,[us,vs]=uv.at(-1);
      const du=uq-u,dv=vq-v,eu=us-u,ev=vs-v,det=du*ev-dv*eu;
      if(Math.abs(det)>.00001){
        const x=q[0]-p[0],y=q[1]-p[1],wx=s[0]-p[0],wy=s[1]-p[1];
        const a=(x*ev-wx*dv)/det,b=(y*ev-wy*dv)/det,c=(wx*du-x*eu)/det,d=(wy*du-y*eu)/det;
        const pattern=g.createPattern(swatch,'repeat');
        g.save();g.clip();g.transform(a,b,c,d,p[0]-a*u-c*v,p[1]-b*u-d*v);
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
    const scale=48;
    const u=Math.hypot(a[0]-anchor[0],a[1]-anchor[1])*scale;
    const v=Math.hypot(b[0]-anchor[0],b[1]-anchor[1])*scale;
    const uv=[[u,-low*scale],[v,-low*scale],[v,-high*scale],[u,-high*scale]];
    householdContinuous(g,householdWall(pr,a,b,low,high),uv,style,tile,shade,finish);
  }
  function householdDeckFinish(g,pr,x,y,w,h,z,color,shade){
    const uv=[[0,0],[w*58,0],[w*58,h*58],[0,h*58]];
    householdContinuous(g,householdBox(pr,x,y,w,h,z),uv,color,13,shade);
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
  function householdRoomFittings(room){
    const view=worldView(room);
    if(householdWindowRooms.has(view))return householdWindowRooms.get(view);
    const furniture=[],partitions=[],rugs=[];
    for(const item of view.furniture){
      if(item.piece?.endsWith('_rug'))continue;
      const w=lw(item.image), h=lh(item.image);
      furniture.push({image:item.image,w,h,x:(item.x+w/2)/T,y:item.sortY/T});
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
    g.drawImage(cached.floor,0,0,w,h);
    for(const item of cached.rugs)g.drawImage(item.image,item.x-item.w/2,item.y-item.h,item.w,item.h);
    g.restore();
    for(const item of cached.furniture){
      const [px,py]=project(item.x,item.y);
      if(overlaps(px-item.w/2,py-item.h,px+item.w/2,py))
        draw.push([item.x+item.y,()=>g.drawImage(item.image,px-item.w/2,py-item.h,item.w,item.h)]);
    }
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
    return {actors:seenActors,centered,upperBody,furnishings:cached.furniture.length};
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
  function householdWindow(g,pr,a,b,z,style,variation,region,castle,data){
    const light=data?.light;
    const tall=castleLight[light]?.height??(data?.large?1.67:region===5?1.27:region===7?1.20:region===8?1.13:region===2?.82:region===3?.89:1);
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
    const mode=data?.large||light?'open':variation%19===0&&data?.canClose?'closed':variation%7===0?'partly':'open';
    if(data&&mode!=='closed')householdRoomThroughWindow(g,pr,data,inset,data.key);
    else householdPolygon(g,inset,'#32281e');
    const p=point(-.04,.07),q=point(1.04,.07),l=point(-.04,.07,.15),r=point(1.04,.07,.15);
    householdPanel(g,[p,q,r,l],style.wall,material,.10,{variation});
    householdPanel(g,[l,r,point(1.04,-.03,.15),point(-.04,-.03,.15)],style.trim,material,-.27);
    const leaf=(hinge,farthest,up,mount)=>{
      householdShutter(g,pr,hinge,vector(hinge,farthest),vector(hinge,up),style.trim,variation,mount,data);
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
    if(mode==='closed'||!data){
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
  function householdCastleRoof(g,pr,box,z,style,finish,plan,climate) {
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

      ledge(left,front,top,2,top-.28);
      ledge(right,front,top,1,top-.28);
    };
    const hall=(a,b,width,depth,eave,pitch,repeat)=>{
      const endX=a+width, endY=b+depth, ridge=b+depth*.49;
      stone(householdWall(pr,[a,endY],[endX,endY],z,eave),-.04,1,repeat);
      stone(householdWall(pr,[endX,b],[endX,endY],z,eave),-.24,4,repeat);
      const north=[[a,b,eave],[endX,b,eave],[endX,ridge,eave+pitch],[a,ridge,eave+pitch]];
      const south=[[a,ridge,eave+pitch],[endX,ridge,eave+pitch],[endX,endY,eave],[a,endY,eave]];
      slate(north.map(p=>pr(...p)),-.31,repeat);slate(south.map(p=>pr(...p)),-.05,repeat);
      householdRoofWeather(g,pr,north,plan,1,repeat*23,climate);
      householdRoofWeather(g,pr,south,plan,1,repeat*31,climate);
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
  function householdRoofClimate(x,y,region){
    const at=world?y*world.w+x:-1;
    const local=region??world?.reg[at];
    const biome=region==null?world?.b[at]:null;
    const snow=local===7||biome===7||biome===10,wet=local===2||biome===2;
    return {snow,wet,region:snow?7:wet?2:local||1};
  }
  function householdShell(b,list,{preview=false,projection=null}={}) {
    const pr=projection||tallyView.project, {x,y,w,h,home}=b;
    const plan=Estates.plan(home.blueprint), style=householdStyles[plan.style-1];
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
    const add=(depth,paint,offset=deckOrder)=>list.push([depth+offset,null,g=>{
      if(preview){g.save();if(!projection)g.globalAlpha=.67;}
      paint(g);
      if(preview)g.restore();
    }]);
    for(let level=1;level<massing.length;level++){
      if(occupied&&level>=floor)break;
      const terraceZ=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE;
      for(const t of massing[level].terraces){
        const tx=x+t.x,ty=y+t.y,right=tx+t.w,bottom=ty+t.h;
        add(maxDepth-.08+level*.012,g=>{
          const lintel=terraceZ+VENUE_STOREY_HEIGHT/TALLY_METRE;
          const front=bottom>=y+h-.02;
          const returns=front?[[[tx,ty],[right,ty]],[[tx,ty],[tx,bottom]],[[right,ty],[right,bottom]]]
            : [[[tx,bottom],[right,bottom]],[[right,ty],[right,bottom]]];
          for(const [a,b] of returns){
            if(plan.style===5)householdBrick(g,pr,a,b,terraceZ,lintel,5,-.24);
            else householdContinuousWall(g,pr,a,b,terraceZ,lintel,a,style.wall,plan.style-1,-.25,wallFinish);
            if(!occupied&&windowHome&&front&&a[1]===ty&&b[1]===ty&&plan.style===8&&t.w>2){
              for(const [i,center] of [.26,.74].entries()){
                const half=Math.min(.19,.73/t.w);
                householdWindow(g,pr,householdMix(a,b,center-half),householdMix(a,b,center+half),
                  terraceZ+.56,style,11+i,8,plan.tier==='castle',
                  {b:windowHome.building,floor:level,base:terraceZ,grade,style,region:8,
                    side:'south',frame:windowHome,key:'court-'+level+'-'+i,preview,large:true});
              }
            }
          }
          householdDeckFinish(g,pr,tx,ty,t.w,t.h,terraceZ+.016,style.wall,-.17);
          if(front)
            householdContinuousWall(g,pr,[tx,bottom],[right,bottom],terraceZ+.02,terraceZ+.64,[tx,bottom],
              style.wall,plan.style-1,-.18,wallFinish);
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
          householdDeckFinish(g,(x,y)=>[x,y],p[0],p[1],width,end-start,0,'#b3a58c',.12);
          g.restore();
          g.strokeStyle='#826b4eaa';g.lineWidth=.064;
          g.strokeRect(...p,q[0]-p[0],q[1]-p[1]);
        }
        if(floor){
          for(const t of massing[floor].terraces){
            householdDeckFinish(g,(x,y)=>[x,y],t.x,t.y,t.w,t.h,0,style.wall,.05);
            g.strokeStyle='#816e54';g.lineWidth=.042;
            g.strokeRect(t.x+.085,t.y+.085,t.w-.17,t.h-.17);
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
        const top=occupied?z+(exposedLevel(floor)?.64:story):eaves;
        if(upper&&near){
          add(depth,g=>{
            for(let level=0;level<floor;level++){
              const lo=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE,hi=gradeZ+(level+1)*VENUE_STOREY_HEIGHT/TALLY_METRE;
              householdPanel(g,householdWall(pr,p,q,lo,exposedLevel(level)?lo+.64:hi),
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
                const end=Math.min(ceiling,base+(exposedLevel(level)?.64:storey));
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
          };
          if(aperture){
            const low=[start,p[1]], high=[stop,p[1]];
            if(start<left)wall(low,[left,p[1]],z,top);
            if(stop>right)wall([right,p[1]],high,z,top);
            if(top>z+2.08)wall([Math.max(start,left),p[1]],[Math.min(stop,right),p[1]],z+2.08,top);
          }else{
            const lap=.04/Math.hypot(q[0]-p[0],q[1]-p[1]);
            wall(j===1?p:householdMix(p,q,-lap),j===points.length-1?q:householdMix(p,q,1+lap),z,top);
            if(!occupied&&near&&!entryReturn&&length>2&&(j%2===0||plan.tier==='castle')){
              for(let level=0;level<plan.floors;level++){
                if(exposedLevel(level))continue;
                const base=gradeZ+level*VENUE_STOREY_HEIGHT/TALLY_METRE;
                const span=Math.hypot(q[0]-p[0],q[1]-p[1]);
                const side=horizontal?'south':'east';
                let light, swing=(j%3-1)*.07;
                if(plan.tier==='castle'&&level){
                  const rhythm=castleUpperLights[side][level-1];
                  const along=(points[j]+points[j-1])*.5;
                  light=rhythm[Math.floor(along*rhythm.length)];
                  if(!light||span<.80)continue;
                  swing=light==='paired'?(j%2===0?.055:-.055):0;
                }
                const large=!light&&plan.floors>1&&span>1.15&&(j%4===2||plan.style===8);
                const narrow=castleLight[light]?.inset??(large?.082:plan.tier==='castle'?.30:plan.style===3?.09:plan.style===7?.31:[5,8].includes(plan.style)?.16:.22);
                const f=householdMix(p,q,narrow+swing),t=householdMix(p,q,1-narrow+swing);
                const sill=castleLight[light]?.sill??(large?.59:plan.style===5?.72:plan.style===8?.85:.91+((j+i)%3)*.10);
                const data=windowHome&&(preview||!level||b.estateStairs?.[level-1])
                  ?{b,floor:level,base,grade,style,region:plan.style,side,
                    frame:windowHome,key:[i,j].join('/'),preview,large,light,canClose:!large&&steps>=4}:null;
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
          const coping=!occupied&&upperTerrace?gradeZ+rise+.64:top;
          g.beginPath();g.moveTo(...pr(...p,coping));g.lineTo(...pr(...q,coping));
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
      const height=2.08;
      const amount=b.doorMotion?.[0]?.amount??(occupied?1:0),angle=amount*Math.PI*.49;
      const end=[left+(right-left)*Math.cos(angle),sill-(right-left)*Math.sin(angle)];
      add((a[0]+a[1]+end[0]+end[1])/2,g=>{
        householdPanel(g,householdWall(pr,a,end,gradeZ,gradeZ+height),style.trim,15,-.36);
      });
      for(const p of [a,c]){
        const half=p===a?-.085:.085;
        const q=[p[0]+half,p[1]],face=householdWall(pr,p,q,gradeZ,gradeZ+height+.08);
        add(p[0]+p[1]+.004,g=>{
          const focus=preview?null:tallyView.focus;
          householdReveal(g,g=>{
            householdPanel(g,face,style.trim,plan.style===6||plan.style===8?13:15,-.14);
            householdPanel(g,householdWall(pr,p,[p[0],p[1]-.11],gradeZ,gradeZ+height+.08),style.wall,plan.style-1,-.31);
          },focus&&p[0]+p[1]>focus.depth?focus:null,face);
        });
      }
    }
    if(!floor&&[2,3,4,7,8].includes(plan.style)){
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
      if(!occupied)add((a+c)/2+lip,g=>{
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
      for(const t of roofDeck.terraces){
        const tx=x+t.x,ty=y+t.y,xe=tx+t.w,ys=ty+t.h;
        const edgeY=ys>=y+h-.02?ty:ys;
        const a=[tx,edgeY],b=[xe,edgeY],archCount=Math.max(1,Math.round(t.w/1.6));
        for(let i=0;i<archCount;i++){
          const p=householdMix(a,b,(i+.065)/archCount),q=householdMix(a,b,(i+.935)/archCount);
          householdPanel(g,householdWall(pr,p,q,gradeZ+rise+1.86,eaves),style.wall,plan.style-1,-.34,
            {variation:i+plan.style,finish:wallFinish});
          const jamb=householdMix(p,q,.12);
          householdPanel(g,householdWall(pr,p,jamb,gradeZ+rise+1.87,eaves),style.trim,13,-.28,{variation:i});
        }
      }
      const parts=roofDeck.covered.map(t=>({x:x+t.x,y:y+t.y,w:t.w,h:t.h}));
      for(const [i,part] of parts.entries()){
        if(plan.tier==='castle'&&i===0)householdCastleRoof(g,pr,part,eaves,style,wallFinish,plan,climate);
        else if(plan.style===3&&i>0)householdAnnexRoof(g,pr,part,eaves,plan,style,panel,i,climate,roofFinish);
        else if(i===0||part.w>3&&part.h>3)householdStyleRoof(g,pr,part,eaves,plan,style,roofFinish,wallFinish,panel,i,climate);
        else householdAnnexRoof(g,pr,part,eaves,plan,style,panel,i,climate,roofFinish);
      }
    });
  }
  const householdPreviewRooms=new Map();
  function householdPreviewWindowRoom(b,floor){
    const key=[b.home.blueprint,b.w,b.h,floor].join('/');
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
