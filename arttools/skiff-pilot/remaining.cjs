// Original hull surfaces for the six additional camera bearings.
// Projection only changes the view of this skiff. No painted sprite is sampled.
const stations = [
  [-1.65, .015, .54], [-1.49, .191, .49], [-1.23, .344, .43],
  [-.85, .467, .38], [-.40, .519, .356], [.12, .525, .352],
  [.62, .509, .355], [1.09, .468, .372], [1.42, .405, .408], [1.65, .337, .453],
];
const views = [1, 2, 3, 5, 6, 7];
const quantize = number => Number(number.toFixed(2));
function sample(u) {
  const i = stations.findIndex(([end]) => end > u);
  if (i <= 0) return u <= stations[0][0] ? stations[0].slice(1) : stations.at(-1).slice(1);
  const a = stations[i-1], b = stations[i];
  const t = (u-a[0])/(b[0]-a[0]);
  // Join the curved stations with continuous tangents at the widest point.
  return [1,2].map((axis) => {
    const prev = stations[Math.max(0,i-2)], next = stations[Math.min(stations.length-1,i+1)];
    const weight = b[0]-a[0];
    const tangentA = (b[axis]-prev[axis])/(b[0]-prev[0])*weight;
    const tangentB = (next[axis]-a[axis])/(next[0]-a[0])*weight;
    return a[axis]*(1+2*t)*(1-t)**2+b[axis]*t*t*(3-2*t)+
      tangentA*t*(1-t)**2-tangentB*t*t*(1-t);
  });
}

function makeHeading(heading) {
  const angle = heading*Math.PI/4+Math.PI/2;
  const dx = -Math.cos(angle), dy = -Math.sin(angle);
  const fore = dx+dy, side = dx-dy;
  const waterline = (x,z) => .045+.105*Math.abs(x/1.65)**3+z*.03;
  const projectionHeight=Math.sqrt(384)/1.5;
  function point(u,v,z) {
    const x = u*dx-v*dy, y = u*dy+v*dx;
    return [quantize(38+16*(x-y)),quantize(31+8*(x+y)-projectionHeight*z)].join(' ');
  }
  const sequence = Array.from({length:61},(_,i)=>-1.65+3.3*i/60);
  const position = (u, edge) => [u,sample(u)[0]*edge];
  const rail = [...sequence.map(u=>position(u,1)), ...[...sequence].reverse().map(u=>position(u,-1))];
  const outside = ([u,v], band) => {
    const height = sample(u)[1]+.07, keel = waterline(u,height);
    const lower = band<0 ? height : keel+(height-keel)*band;
    const breadth = v*(band<0 ? 1 : .81+.19*band);
    return point(u,breadth,lower);
  };
  const inner = ([u,v])=>point(u*.985,v*.856,sample(u)[1]+.041);
  const floor = ([u,v])=>point(u*.86,v*.66,.022);
  let first = 0, count = 0;
  const exposed = rail.map(([u,v],i)=>{
    const [nextU,nextV]=rail[(i+1)%rail.length];
    return -(nextV-v)*fore+(nextU-u)*side>1e-7;
  });
  while (!exposed[first] || exposed[(first+rail.length-1)%rail.length]) first++;
  while (exposed[(first+count)%rail.length]) count++;
  const rim = Array.from({length:count+1},(_,i)=>rail[(first+i)%rail.length]);
  const outerRim = at=>outside(at,-1);
  const boundary = (top,bottom,edge=rim)=>[...edge.map(top),...[...edge].reverse().map(bottom)];
  const outline = points=>'M'+points.join('L')+'Z';
  const face = (points,fill)=>'<path fill="'+fill+'" d="'+outline(points)+'"/>';
  const stroke = (points,ink,width)=>'<path fill="none" stroke="'+ink+'" stroke-width="'+width+'" d="M'+points.join('L')+'"/>';
  const body = at=>outside(at,0);
  const blue = at=>outside(at,.48);
  const railPaint = face(boundary(outerRim,inner),'url(#cap)');
  const blueWall = face(boundary(blue,body),'url(#blue)');
  const timber = face(boundary(outerRim,blue),'url(#wood)');
  // One continuous exterior band across the exposed side and the visible end.
  const exterior = timber+blueWall+stroke(rim.map(at=>outside(at,.27)),'#6691a2',.36)+
    stroke(rim.map(at=>outside(at,.49)),'#b79a6d',.45)+
    stroke(rim.map(at=>outside(at,.64)),'#7f5234',.27)+
    stroke(rim.map(body),'#233941',.43);
  const floorPath = outline(rail.map(floor));
  const grain = [];
  for (const v of [-.30, -.19, -.10, .01, .10, .20, .30]) {
    const line = sequence.filter(u=>Math.abs(v)<sample(u)[0]*.64).map(u=>point(u*.86,v,.028));
    if(line.length>2)grain.push(stroke(line,'#624631',.27));
  }
  for (const v of [-.25,-.14,-.05,.05,.15,.25]) {
    const line = sequence.filter(u=>Math.abs(v)<sample(u)[0]*.64).map(u=>point(u*.85,v,.031));
    if(line.length>2)grain.push(stroke(line,'#b68b5c',.24));
  }
  const seat = (u,width,level) => {
    const a=u-width/2,b=u+width/2;
    const [ab]=sample(a), [bb]=sample(b);
    const bench=[[a,-ab*.85],[b,-bb*.85],[b,bb*.85],[a,ab*.85]];
    const painted=face(bench.map(([x,y])=>point(x,y,level-.07)),'#493121')+
      face(bench.map(([x,y])=>point(x,y,level)),'url(#seat)')+
      stroke([point(u,-sample(u)[0]*.8,level+.02),point(u,sample(u)[0]*.8,level+.02)],'#d2a574',.33);
    return painted;
  };
  function oar(offset,shorten){
    const lo=-1.14+shorten, hi=.72+shorten, z=.115;
    const shaft=[point(lo,offset,z),point(hi,offset+.035,z)];
    const blade=[point(lo-.21,offset-.056,z),point(lo-.29,offset-.023,z),
      point(lo-.25,offset+.080,z),point(lo,offset+.033,z),point(lo,offset-.012,z)];
    return stroke(shaft,'#4b3321',1.1)+stroke(shaft,'#ab794d',.57)+face(blade,'#aa794e')+
      stroke([point(lo-.23,offset+.01,z),point(lo,offset+.02,z)],'#d4ab75',.25);
  }
  const orderedSeats = fore>=0 ? [-.82,.87] : [.87,-.82];
  const cameraClipping = '<defs><clipPath id="floorBound"><path d="'+floorPath+'"/></clipPath>'+
    '<clipPath id="inner"><path d="'+outline(rail.map(inner))+'"/></clipPath></defs>';
  const innerWood=[.18,.35,.64].map((t,i)=>{
    const planks=rail.map(([u,v])=>point(u*(.88+.105*t),v*(.68+.18*t),.028+(sample(u)[1]+.02)*t));
    return stroke(planks,i%2?'#b98b5b':'#60442d',.26);
  }).join('');
  const interior = face(rail.map(outerRim),'#805432')+face(rail.map(inner),'url(#inside)')+
    face(rail.map(floor),'url(#floor)')+'<g clip-path="url(#floorBound)">'+grain.join('')+'</g>'+
    '<g clip-path="url(#inner)">'+oar(-.16,0)+oar(-.245,.11)+
    orderedSeats.map(u=>seat(u,.225,.267)).join('')+'</g>'+
    face(boundary(outerRim,inner,rail),'url(#cap)');
  const defaults='<svg xmlns="http://www.w3.org/2000/svg" width="456" height="336" viewBox="0 0 76 56">';
  const defs='<defs>'+
    '<linearGradient id="cap" x1=".10" y1=".05" x2=".68" y2=".94"><stop stop-color="#c49a66"/><stop offset=".50" stop-color="#b98a58"/><stop offset="1" stop-color="#8d5f3d"/></linearGradient>'+
    '<linearGradient id="inside" x2=".4" y2="1"><stop stop-color="#9a7047"/><stop offset=".58" stop-color="#704c31"/><stop offset="1" stop-color="#4b3628"/></linearGradient>'+
    '<linearGradient id="floor" x1=".1" y1=".7" x2=".8" y2=".15"><stop stop-color="#715134"/><stop offset=".51" stop-color="#9c744e"/><stop offset="1" stop-color="#825f3d"/></linearGradient>'+
    '<linearGradient id="seat" x2=".5" y2="1"><stop stop-color="#c79a69"/><stop offset="1" stop-color="#94633b"/></linearGradient>'+
    '<linearGradient id="wood" x1="0" y1="0" x2=".55" y2="1"><stop stop-color="#94653f"/><stop offset=".38" stop-color="#ad8154"/><stop offset="1" stop-color="#674330"/></linearGradient>'+
    '<linearGradient id="blue" x1=".2" y1="0" x2=".6" y2="1"><stop stop-color="#456e87"/><stop offset=".45" stop-color="#3f6379"/><stop offset="1" stop-color="#2a465c"/></linearGradient></defs>';
  const scuffs=[];
  for(let i=0;i<rim.length-12;i+=8){
    const edges=rim.slice(i+2,i+8);
    scuffs.push(stroke(edges.map(at=>outside(at,.33+(i%3)*.025)),'#7190a0',.14));
    scuffs.push(stroke(edges.map(at=>outside(at,.73+(i%5)*.028)),'#bd9565',.17));
  }
  const visible = exterior+scuffs.join('')+railPaint+
    stroke(rim.map(outerRim),'#d4b184',.35)+stroke(rim.map(inner),'#816343',.32);
  const mask = face(boundary(outerRim,body),'#fff')+
    face(boundary(outerRim,inner),'#fff')+stroke(rim.map(outerRim),'#fff',.35)+
    stroke(rim.map(inner),'#fff',.32)+stroke(rim.map(body),'#fff',.43);
  return {hull:defaults+defs+cameraClipping+interior+visible+'</svg>', mask:defaults+mask+'</svg>'};
}
module.exports = {views, makeHeading};
