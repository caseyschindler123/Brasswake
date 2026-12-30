/* Authored ground contacts in native pixels of each packed closed facade.
   Front and rear run west to east. opening identifies the segment between jambs.
   The rear continuation is authored where hidden by the roof. */
const LandmarkFootprints = (() => {
  const scale=48;
  const traces={
    'bank-1': { w:10, h:6, grade:396, opening:2,
      front:[[10,393],[222,393],[234,392],[294,392],[306,393],[468,393]],
      rear:[[10,117],[468,117]] },
    'bank-2': { w:10, h:5, grade:329, opening:2,
      front:[[14,329],[228,329],[240,327],[302,327],[314,329],[463,329]],
      rear:[[14,127],[71,127],[74,102],[463,102]] },
    'bank-3': { w:10, h:6, grade:355, opening:2,
      front:[[5,352],[225,352],[237,353],[293,353],[305,352],[474,352]],
      rear:[[5,109],[88,109],[91,82],[474,82]] },
    'bank-4': { w:10, h:5, grade:348, opening:2,
      front:[[9,345],[222,345],[234,342],[299,342],[311,345],[469,345]],
      rear:[[9,119],[469,119]] },
    'bank-5': { w:10, h:5, grade:331, opening:2,
      front:[[8,328],[223,328],[235,325],[286,325],[298,328],[473,328]],
      rear:[[8,104],[350,104],[352,142],[473,142]] },
    'bank-6': { w:10, h:6, grade:364, opening:1,
      front:[[5,360],[233,360],[301,360],[474,360]],
      rear:[[5,107],[80,107],[84,92],[377,92],[380,106],[474,106]] },
    'bank-7': { w:10, h:5, grade:345, opening:1,
      front:[[12,338],[227,338],[305,338],[466,338]],
      rear:[[12,120],[466,120]] },
    'bank-8': { w:10, h:6, grade:380, opening:2,
      front:[[6,376],[214,376],[226,375],[309,375],[321,376],[473,376]],
      rear:[[6,100],[473,100]] },
    'casino-1': { w:14, h:7, grade:399, opening:1,
      front:[[13,394],[323,394],[405,394],[656,394]],
      rear:[[13,130],[109,130],[111,94],[656,94]] },
    'casino-2': { w:14, h:7, grade:378, opening:2,
      front:[[25,373],[311,373],[323,369],[398,369],[410,373],[648,373]],
      rear:[[25,118],[91,118],[94,85],[648,85]] },
    'casino-3': { w:14, h:7, grade:370, opening:2,
      front:[[12,366],[313,366],[325,364],[398,364],[410,366],[654,366]],
      rear:[[12,68],[654,68]] },
    'casino-4': { w:14, h:7, grade:397, opening:2,
      front:[[20,394],[308,394],[320,391],[402,391],[414,394],[650,394]],
      rear:[[20,91],[481,91],[483,130],[650,130]] },
    'casino-5': { w:14, h:7, grade:397, opening:2,
      front:[[15,393],[310,393],[322,392],[395,392],[407,393],[657,393]],
      rear:[[15,94],[497,94],[498,137],[657,137]] },
    'casino-6': { w:14, h:7, grade:411, opening:2,
      front:[[9,406],[309,406],[321,407],[403,407],[415,406],[663,406]],
      rear:[[9,141],[89,141],[92,101],[663,101]] },
    'casino-7': { w:14, h:7, grade:347, opening:2,
      front:[[24,344],[318,344],[330,342],[402,342],[414,344],[642,344]],
      rear:[[24,59],[493,59],[496,100],[642,100]] },
    'casino-8': { w:28, h:15, grade:797, opening:1,
      front:[[9,791],[660,791],[730,791],[1333,791]],
      rear:[[9,100],[1118,100],[1122,128],[1333,128]] },
    'dojo-1': { w:13, h:7, grade:709, opening:8,
      front:[[5,572],[9,600],[29,636],[57,660],[97,685],[133,696],[173,702],[253,703],[272,700],[352,700],[369,705],[445,702],[477,698],[529,684],[569,658],[597,633],[613,603],[619,574]],
      rear:[[5,488],[9,464],[29,433],[57,412],[97,390],[133,380],[173,377],[445,377],[477,379],[529,391],[597,435],[613,461],[619,487]] },
    'dojo-2': { w:13, h:7, grade:705, opening:5,
      front:[[23,648],[32,661],[88,693],[108,697],[251,697],[272,690],[351,690],[373,697],[511,697],[536,693],[590,661],[601,648]],
      rear:[[23,432],[32,418],[91,389],[530,389],[589,419],[601,433]] },
    'dojo-3': { w:13, h:7, grade:659, opening:6,
      front:[[21,563],[25,584],[33,598],[77,630],[145,649],[261,654],[279,648],[343,648],[361,654],[481,648],[537,632],[549,627],[589,597],[597,584],[603,563]],
      rear:[[21,413],[33,382],[77,355],[145,339],[481,339],[549,357],[589,383],[603,413]] },
    'dojo-4': { w:13, h:7, grade:700, opening:6,
      front:[[32,608],[40,630],[84,671],[100,678],[168,695],[256,696],[273,693],[349,693],[368,696],[460,695],[524,677],[536,672],[584,628],[591,609]],
      rear:[[32,453],[40,434],[84,398],[168,379],[460,379],[536,397],[584,436],[591,452]] },
    'dojo-5': { w:13, h:7, grade:673, opening:5,
      front:[[13,565],[17,583],[29,611],[85,661],[117,669],[289,667],[338,667],[509,669],[541,661],[593,614],[610,570]],
      rear:[[13,448],[29,408],[85,364],[117,359],[509,359],[541,364],[593,405],[610,443]] },
    'dojo-6': { w:13, h:7, grade:670, opening:6,
      front:[[8,566],[12,588],[44,632],[80,651],[116,664],[260,666],[278,663],[347,663],[504,664],[544,651],[580,631],[612,587],[617,564]],
      rear:[[8,439],[12,420],[44,382],[80,365],[116,355],[504,355],[544,365],[580,383],[612,421],[617,441]] },
    'dojo-7': { w:13, h:7, grade:719, opening:6,
      front:[[18,608],[22,636],[62,676],[74,684],[138,707],[250,709],[278,707],[344,707],[378,709],[430,710],[494,706],[562,676],[602,634],[606,606]],
      rear:[[18,480],[22,456],[62,421],[138,394],[430,394],[494,395],[562,421],[602,458],[606,482]] },
    'dojo-8': { w:13, h:7, grade:718, opening:6,
      front:[[6,624],[14,640],[26,646],[90,709],[110,714],[266,714],[282,711],[342,711],[358,714],[514,714],[534,709],[598,646],[606,643],[618,626]],
      rear:[[6,480],[14,466],[26,461],[90,406],[110,404],[534,406],[598,461],[606,463],[618,478]] },
  };
  function contains(points,x,y){
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      // Frequent foot and room queries can visit every edge in a single step.
      const a=points[j],b=points[i],ax=a[0],ay=a[1],bx=b[0],by=b[1];
      if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)inside=!inside;
    }
    return inside;
  }
  function touchesCell({a:[x,y],b:[nx,ny]},col,row){
    let start=0,end=1;
    for(const [p,delta,lo] of [[x,nx-x,col],[y,ny-y,row]]){
      if(!delta){if(p<=lo||p>=lo+1)return false;continue;}
      const t0=(lo-p)/delta,t1=(lo+1-p)/delta;
      start=Math.max(start,Math.min(t0,t1));
      end=Math.min(end,Math.max(t0,t1));
    }
    return start<end;
  }
  function compile(id){return compileTrace(traces[id]);}
  function compileTrace({front,rear,opening,w,h,grade}){
    const points=front.concat(rear.slice().reverse()).map(([x,y])=>[x/scale,h+(y-grade)/scale]);
    const edges=points.map((a,i)=>({a,b:points[(i+1)%points.length],door:i===opening,front:i<front.length-1}));
    const diagram=Array.from({length:h},(_,row)=>Array.from({length:w},(_,col)=>
      contains(points,col+.5,row+.5)||edges.some(edge=>touchesCell(edge,col,row))?'.':' ').join(''));
    return {w,h,grade,points,edges,diagram};
  }
  function pointDistance(x,y,ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy;
    const t=length?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/length)):0;
    return (x-ax-t*dx)**2+(y-ay-t*dy)**2;
  }
  // Minimum clearance of a moving circular foot, including diagonal sweeps and
  // the two endpoints of an open doorway. All inputs are in local tile units.
  function blockingEdge(shape,x,y,nx,ny,radius,sealed,release=false){
    const rr=radius*radius,dx=nx-x,dy=ny-y;
    for(const edge of shape.edges){
      const {a:[ax,ay],b:[bx,by],door}=edge;
      if(door&&!sealed)continue;
      if(Math.max(x,nx)+radius<Math.min(ax,bx)||Math.min(x,nx)-radius>Math.max(ax,bx)
        ||Math.max(y,ny)+radius<Math.min(ay,by)||Math.min(y,ny)-radius>Math.max(ay,by))continue;
      const start=pointDistance(x,y,ax,ay,bx,by);
      // A saved tile centre can already touch a wall. The nearest point's
      // supporting plane permits a tangent or outward step, never a crossing.
      if(release && start>1e-15 && start<=rr+1e-12 && (dx||dy)){
        const ux=bx-ax,uy=by-ay;
        const t=Math.max(0,Math.min(1,((x-ax)*ux+(y-ay)*uy)/(ux*ux+uy*uy||1)));
        if(dx*(x-ax-t*ux)+dy*(y-ay-t*uy)>=-1e-13)continue;
      }
      if(pointDistance(nx,ny,ax,ay,bx,by)<rr||start<rr
        ||pointDistance(ax,ay,x,y,nx,ny)<rr||pointDistance(bx,by,x,y,nx,ny)<rr)return edge;
      const ex=bx-ax,ey=by-ay,den=dx*ey-dy*ex;
      if(den){
        const t=((ax-x)*ey-(ay-y)*ex)/den,u=((ax-x)*dy-(ay-y)*dx)/den;
        if(t>=0&&t<=1&&u>=0&&u<=1)return edge;
      }
    }
    return null;
  }
  function clear(shape,x,y,nx,ny,radius,sealed=false){
    return !blockingEdge(shape,x,y,nx,ny,radius,sealed);
  }
  // The painted hero's feet are eight logical pixels from the tile's left
  // edge and fifteen from its top (a tile is sixteen logical pixels).
  function footInside(shape,x,y){return contains(shape.points,x+.5,y+(shape.centerFeet ? .5 : 15/16));}
  function footClear(shape,x,y,nx,ny,radius,sealed,release=false){
    const dy=shape.centerFeet ? .5 : 15/16;
    return !blockingEdge(shape,x+.5,y+dy,nx+.5,ny+dy,radius,sealed,release);
  }
  function footSlide(shape,x,y,nx,ny,radius,sealed){
    const offset=shape.centerFeet ? .5 : 15/16;
    const edge=blockingEdge(shape,x+.5,y+offset,nx+.5,ny+offset,radius,sealed,true);
    if(!edge)return null;
    return tangent(edge,x+.5,y+offset,nx-x,ny-y);
  }
  function tangent(edge,x,y,vx,vy){
    const [ax,ay]=edge.a,dx=edge.b[0]-ax,dy=edge.b[1]-ay;
    // Round the end of a jamb instead of following its infinite extension.
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));
    const rx=x-ax-dx*t,ry=y-ay-dy*t;
    const inward=Math.min(0,(vx*rx+vy*ry)/(rx*rx+ry*ry||1));
    return [vx-rx*inward,vy-ry*inward];
  }
  return {compile,compileTrace,contains,clear,blockingEdge,tangent,footInside,footClear,footSlide,traces};
})();
if(typeof module!=='undefined')module.exports=LandmarkFootprints;
