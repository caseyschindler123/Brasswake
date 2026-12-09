/* Original working hull, timber and rig surfaces in the elevated world camera. */
const compass = [[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]];
const diagonal = Math.SQRT1_2;
const cameraHeight = Math.sqrt(384);
const lugger = {length:4.75,beam:1.5,width:116,height:100,ox:58,oy:62};
const offshore = {length:7.35,beam:2.25,width:174,height:130,ox:87,oy:79};
const riverboat = {length:4.1,beam:1.26,width:104,height:66,ox:52,oy:38};
const standard = [
  [-.50,.025,.69],[-.46,.125,.63],[-.39,.282,.50],[-.26,.418,.434],
  [-.07,.490,.40],[.15,.500,.408],[.33,.466,.454],[.46,.390,.50],[.50,.33,.56],
];
const heavier = [
  [-.50,.02,.76],[-.46,.16,.69],[-.39,.315,.60],[-.26,.434,.557],[-.07,.491,.534],
  [.17,.50,.542],[.345,.468,.57],[.46,.412,.635],[.50,.345,.67],
];
const shallow = [
  [-.50,.11,.52],[-.46,.25,.43],[-.39,.36,.357],[-.26,.447,.33],
  [-.07,.495,.305],[.17,.50,.303],[.345,.492,.32],[.46,.447,.34],[.50,.408,.36],
];

function stationAt(stations,fraction) {
  const index=stations.findIndex(station=>station[0]>fraction);
  if(index<1)return fraction<=-.50?stations[0].slice(1):stations.at(-1).slice(1);
  const left=stations[index-1],right=stations[index];
  const prev=stations[Math.max(0,index-2)],next=stations[Math.min(stations.length-1,index+1)];
  const t=(fraction-left[0])/(right[0]-left[0]), span=right[0]-left[0];
  return [1,2].map(i=>left[i]*(1+2*t)*(1-t)**2+right[i]*t*t*(3-2*t)+
    (right[i]-prev[i])/(right[0]-prev[0])*span*t*(1-t)**2-
    (next[i]-left[i])/(next[0]-left[0])*span*t*t*(1-t));
}

function projectBoat(key,heading,timber) {
  const working=key==='offshore-boat',river=key==='riverboat';
  const m=river?riverboat:working?offshore:lugger;
  const stations=river?shallow:working?heavier:standard;
  const [x,y]=compass[heading], ratio=x&&y?diagonal:1;
  const dx=x*ratio,dy=y*ratio,fore=dx+dy,side=dx-dy;
  function project(u,v,z) {
    const gx=u*dx-v*dy,gy=u*dy+v*dx;
    return [m.ox+16*(gx-gy),m.oy+8*(gx+gy)-cameraHeight*z];
  }
  const pair=points=>points.map(([a,b])=>a.toFixed(2)+' '+b.toFixed(2)).join('L');
  const shape=points=>'M'+pair(points)+'Z';
  const face=(points,ink)=>'<path d="'+shape(points)+'" fill="'+ink+'"/>';
  const line=(points,ink,w=.35)=>'<path d="M'+pair(points)+'" fill="none" stroke="'+ink+'" stroke-width="'+w+'" stroke-linecap="round"/>';
  const station=(f,sign)=>[f,sign];
  const marks=Array.from({length:49},(_,i)=>i/48-.5);
  const perimeter=marks.map(f=>station(f,1)).concat([...marks].reverse().map(f=>station(f,-1)));
  const indices=perimeter.map(([f,s],i)=>{
    const [g,t]=perimeter[(i+1)%perimeter.length];
    const df=g-f,dv=t*stationAt(stations,g)[0]-s*stationAt(stations,f)[0];
    return -dv*m.beam*fore+df*m.length*side>1e-6;
  });
  let first=0;
  while(!indices[first]||indices[(first+perimeter.length-1)%perimeter.length])first++;
  let length=0;
  while(indices[(first+length)%perimeter.length])length++;
  const near=Array.from({length:length+1},(_,i)=>perimeter[(first+i)%perimeter.length]);
  function outer([f,s],level) {
    const [half,height]=stationAt(stations,f);
    const water=.025+.045*(2*f)**4;
    return project(f*m.length,s*half*m.beam*(.78+.22*level),water+(height-water)*level);
  }
  const rim=at=>outer(at,1);
  function inside([f,s],level) {
    const [half,height]=stationAt(stations,f);
    return project(f*m.length*(.88+.104*level),s*half*m.beam*(.69+.18*level),.013+(height-.039)*level);
  }
  const inner=at=>inside(at,1),planks=at=>inside(at,.04);
  const wrap=(edge,top,bottom)=>edge.map(top).concat([...edge].reverse().map(bottom));
  const lining=perimeter.map(inner),deck=perimeter.map(planks);
  const sideWood=wrap(near,rim,at=>outer(at,0));
  const blue=wrap(near,at=>outer(at,.56),at=>outer(at,0));
  const lip=wrap(near,rim,inner);
  const cap=wrap(perimeter,rim,inner);
  const definitions=[];
  function texture(region,kind,angle,alpha,blend='multiply') {
    const id='mat-'+definitions.length;
    const ax=Math.cos(angle),ay=Math.sin(angle),bx=-ay,by=ax;
    const u=region.map(([x,y])=>x*ax+y*ay),v=region.map(([x,y])=>x*bx+y*by);
    const u0=Math.min(...u)-1,u1=Math.max(...u)+1,v0=Math.min(...v)-1,v1=Math.max(...v)+1;
    const a=(u1-u0)/234,b=(v1-v0)/213;
    const matrix=[ax*a,ay*a,bx*b,by*b,ax*u0+bx*v0,ay*u0+by*v0].map(n=>n.toFixed(5)).join(',');
    definitions.push('<clipPath id="'+id+'"><path d="'+shape(region)+'"/></clipPath>');
    return '<g clip-path="url(#'+id+')" opacity="'+alpha+'" style="mix-blend-mode:'+blend+'"><image href="'+timber+
      '" width="234" height="213" transform="matrix('+matrix+')" filter="url(#'+kind+')"/></g>';
  }
  const end=project(m.length,0,0),start=project(0,0,0);
  const grainAngle=Math.atan2(end[1]-start[1],end[0]-start[0]);
  const boards=[];
  for(const fraction of [-.32,-.22,-.11,.01,.13,.23,.33]){
    const points=marks.filter(f=>Math.abs(fraction)<stationAt(stations,f)[0]*.69)
      .map(f=>project(f*m.length*.86,fraction*m.beam,.036));
    if(points.length>1)boards.push(line(points,'#57402b',.30));
  }
  const deckPaint=face(perimeter.map(rim),'url(#timber)')+face(lining,'url(#well)')+
    texture(lining,'grain',grainAngle,.64)+face(deck,'url(#boards)')+
    texture(deck,'grain',grainAngle,.62)+texture(deck,'wear',grainAngle,.36,'soft-light')+boards.join('');
  const shadow=[],fitters=[],nearFitters=[];
  // Ease the corners of the working fittings and leave a narrow bevel.
  function roundedCorners(corners,fraction=.095) {
    const cut=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const outline=corners.map((corner,i)=>[
      cut(corner,corners[(i+corners.length-1)%corners.length],fraction),
      corner,cut(corner,corners[(i+1)%corners.length],fraction),
    ]);
    const pt=point=>point.map(n=>n.toFixed(2)).join(' ');
    return 'M'+outline.map(([a,b,c])=>pt(a)+'Q'+pt(b)+' '+pt(c)).join('L')+'Z';
  }
  function timberBox(u,v,l,b,h,heel=.047,colour='url(#seat)',glazed=false) {
    const local=[[u,v],[u+l,v],[u+l,v+b],[u,v+b]];
    const roof=local.map(([x,y])=>project(x,y,h));
    const foot=local.map(([x,y])=>project(x,y,heel));
    const projection=local.map(([x,y])=>project(x+.023,y-.14,.04));
    shadow.push(face(projection,'#39291c'));
    let full='';
    for(const [a,b,visible] of [[0,1,side<.001],[1,2,fore>-.001],[2,3,side>-.001],[3,0,fore<.001]]){
      if(!visible)continue;
      const panel=[roof[a],roof[b],foot[b],foot[a]];
      full+='<path d="'+roundedCorners(panel,.04)+'" fill="url(#well)"/>'+texture(panel,'grain',grainAngle,.42);
      if(glazed){
        const interp=(p,q,n)=>p.map((value,i)=>value+(q[i]-value)*n);
        const window=[interp(roof[a],roof[b],.16),interp(roof[a],roof[b],.84),
          interp(foot[a],foot[b],.84),interp(foot[a],foot[b],.16)];
        window[0]=interp(window[0],window[3],.24);window[1]=interp(window[1],window[2],.24);
        window[2]=interp(window[2],window[1],.34);window[3]=interp(window[3],window[0],.34);
        full+=face(window,'#2d3229')+line([window[0],window[1]],'#79857b',.62);
      }
    }
    const top=roundedCorners(roof);
    full+='<path d="'+top+'" fill="'+colour+'"/>'+texture(roof,'grain',grainAngle,.55)+
      texture(roof,'wear',grainAngle,.53,'soft-light')+
      '<path d="'+top+'" fill="none" stroke="#a7855e" stroke-width=".31"/>';
    fitters.push(full);
    if(glazed&&(u+l*.5)*fore+(v+b*.5)*side>.1)
      nearFitters.push(face(roof,'white')+face([roof[0],roof[1],foot[1],foot[0]],'white')+
        face([roof[1],roof[2],foot[2],foot[1]],'white')+face([roof[2],roof[3],foot[3],foot[2]],'white')+
        face([roof[3],roof[0],foot[0],foot[3]],'white'));
  }
  if(river){
    const bench=(u,length,half,height)=>{
      for(const side of [-1,1])timberBox(u+length*.36,side*(half-.09)-.04,.09,.08,height-.04);
      timberBox(u,-half,length,half*2,height,height-.055);
    };
    bench(-m.length*.36,m.length*.13,m.beam*.266,.25);
    bench(-m.length*.058,m.length*.092,m.beam*.371,.26);
    bench(m.length*.303,m.length*.10,m.beam*.34,.24);
    const bowStep=[project(-1.73,-.18,.264),project(-1.47,-.27,.255),project(-1.28,-.18,.25)];
    fitters.push(line(bowStep,'#62462e',.46)+line(bowStep.map(([x,y])=>[x,y-.38]),'#bc9c73',.32));
  }else if(working){
    timberBox(m.length*.18,-m.beam*.32,m.length*.16,m.beam*.63,.31);
    timberBox(-m.length*.066,-m.beam*.32,m.length*.17,m.beam*.63,.37);
    timberBox(-m.length*.37,-m.beam*.24,m.length*.18,m.beam*.48,.91,.16,'url(#roof)',true);
  }else{
    timberBox(-m.length*.33,-m.beam*.32,m.length*.14,m.beam*.64,.28);
    timberBox(m.length*.23,-m.beam*.32,m.length*.145,m.beam*.64,.29);
    timberBox(-m.length*.16,m.beam*.11,m.length*.12,m.beam*.23,.26);
  }
  const mast=working?-m.length*.30:-m.length*.17, high=working?1.65:2.5;
  const shaft=[project(mast,0,.12),project(mast,0,high)];
  const rigLines=line([project(mast,0,high-.15),project(-m.length*.44,m.beam*.28,.52)],'#aa9269',.34)+
    line([project(mast,0,high-.15),project(m.length*.33,-m.beam*.33,.54)],'#a78d60',.34);
  const furled=[
    project(mast-.42,0,high-.37),project(mast+.83,.07,high-1.11),
    project(mast+.93,.075,high-1.02),project(mast+.55,.08,high-.78),project(mast-.46,0,high-.18),
  ];
  const rowlocks=(edge,mask=false)=>edge.filter(([f])=>f===0||Math.abs(f-.208333)<.0001).map(at=>{
    const [x,y]=rim(at);
    return line([[x-.8,y-.7],[x-.68,y+.37],[x+.62,y+.52],[x+.77,y-.65]],mask?'white':'#453d32',.62)+
      line([[x-.78,y-.73],[x-.69,y-.16]],mask?'white':'#c5b895',.33);
  }).join('');
  const pole=[project(-1.57,-.33,.14),project(1.60,-.34,.18)];
  const poleBlade=[project(1.2,-.39,.19),project(1.55,-.415,.185),project(1.7,-.374,.18),
    project(1.64,-.304,.18),project(1.43,-.296,.18),project(1.2,-.324,.19)];
  const riverRig=line(pole,'#493522',1.7)+line(pole,'#927447',.92)+face(poleBlade,'#a17b4d')+
    line([poleBlade[1],poleBlade[2],poleBlade[3]],'#c7a16e',.43);
  const rig=river?riverRig:rigLines+line(shaft,'#4f3621',2)+line(shaft,'#a78254',1.08)+
    line([shaft[0],shaft[1]],'#d0aa76',.30)+
    (working?line([project(mast-.48,-m.beam*.24,high-.19),project(mast+.44,m.beam*.20,high-.34)],'#927754',.73):
      face(furled,'url(#cloth)')+line([furled[0],furled[1]],'#625037',.92)+line([furled[3],furled[2]],'#d9b783',.39));
  const rimLight=near.map(rim),nearLower=near.map(at=>outer(at,0));
  const wear=[];
  for(let i=5;i+6<near.length;i+=9){
    const span=near.slice(i,i+4);
    wear.push(line(span.map(at=>outer(at,.27+(i%3)*.07)),'#8ea6a4',.24));
  }
  const outside=face(sideWood,'url(#timber)')+face(blue,'url(#blue)')+
    texture(sideWood,'grain',grainAngle,.56)+texture(blue,'wear',grainAngle,.65,'soft-light')+
    line(near.map(at=>outer(at,.47)),river?'#74816a':'#6a8c9b',.35)+line(near.map(at=>outer(at,.60)),'#a48864',.50)+
    wear.join('')+face(lip,'url(#rail)')+texture(lip,'grain',grainAngle,.66)+
    line(rimLight,'#c49a6d',.38)+line(nearLower,river?'#33483b':'#254858',.27);
  const gradients='<linearGradient id="timber" x1=".13" y1=".18" x2=".78" y2=".82"><stop stop-color="#b08b61"/><stop offset=".52" stop-color="#886343"/><stop offset="1" stop-color="#533e2b"/></linearGradient>'+
    '<linearGradient id="well" x2=".70" y2="1"><stop stop-color="#9c7752"/><stop offset=".49" stop-color="#6b4b33"/><stop offset="1" stop-color="#3e2e22"/></linearGradient>'+
    '<linearGradient id="boards" x1=".15" y1=".84" x2=".77" y2=".13"><stop stop-color="#795534"/><stop offset=".51" stop-color="#a58157"/><stop offset="1" stop-color="#775939"/></linearGradient>'+
    '<linearGradient id="seat" x2=".52" y2="1"><stop stop-color="#c69e72"/><stop offset=".49" stop-color="#ad8256"/><stop offset="1" stop-color="#8a6142"/></linearGradient>'+
    (river?'<linearGradient id="blue" x2=".28" y2="1"><stop stop-color="#617258"/><stop offset=".48" stop-color="#475e4b"/><stop offset="1" stop-color="#293d34"/></linearGradient>':
    '<linearGradient id="blue" x2=".28" y2="1"><stop stop-color="#4e7585"/><stop offset=".48" stop-color="#3a6177"/><stop offset="1" stop-color="#203d50"/></linearGradient>')+
    '<linearGradient id="rail" x1=".17" y1=".09" x2=".78" y2=".93"><stop stop-color="#c7a177"/><stop offset=".62" stop-color="#a0754e"/><stop offset="1" stop-color="#765437"/></linearGradient>'+
    '<linearGradient id="roof" x1=".1" y1=".82" x2=".81" y2=".14"><stop stop-color="#695d49"/><stop offset=".52" stop-color="#a39270"/><stop offset="1" stop-color="#877b62"/></linearGradient>'+
    '<linearGradient id="cloth" x2=".34" y2=".81"><stop stop-color="#d6b47f"/><stop offset=".5" stop-color="#bd935f"/><stop offset="1" stop-color="#946747"/></linearGradient>';
  const filters='<filter id="grain" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/>'+
    '<feComponentTransfer><feFuncR type="linear" slope="1.60" intercept="-.09"/><feFuncG type="linear" slope="1.60" intercept="-.09"/><feFuncB type="linear" slope="1.60" intercept="-.09"/></feComponentTransfer></filter>'+
    '<filter id="wear" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>'+
    '<feFuncR type="linear" slope="1.44" intercept=".08"/><feFuncG type="linear" slope="1.44" intercept=".08"/><feFuncB type="linear" slope="1.44" intercept=".08"/></feComponentTransfer></filter>'+
    '<filter id="under"><feGaussianBlur stdDeviation=".69"/></filter>';
  const header='<svg xmlns="http://www.w3.org/2000/svg" width="'+m.width*4+'" height="'+m.height*4+'" viewBox="0 0 '+m.width+' '+m.height+'">';
  const full=header+'<defs>'+gradients+filters+definitions.join('')+'</defs>'+deckPaint+
    '<g opacity=".74" filter="url(#under)">'+shadow.join('')+'</g>'+fitters.join('')+
    face(cap,'url(#rail)')+rig+outside+(river?rowlocks(perimeter):'')+'</svg>';
  const depth=header+face(sideWood,'white')+face(lip,'white')+line(rimLight,'white',.38)+
    nearFitters.join('')+(river?rowlocks(near,true):mast*fore>.17?
      line(shaft,'white',2)+(!working?face(furled,'white'):''):'')+'</svg>';
  return [full,depth];
}
module.exports={projectBoat};
