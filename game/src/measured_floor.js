// Compile surveyed module boundaries without spending a whole tile on each wall.
const MeasuredFloor = (() => {
  const same=(a,b)=>Math.abs(a-b)<1e-8;
  function outline(b,level) {
    const {w,h}=b;
    if(b.roundCorners){
      const [rx,ry]=b.roundCorners;
      const points=[];
      for(const [cx,cy,start] of [[w-rx,ry,-90],[w-rx,h-ry,0],[rx,h-ry,90],[rx,ry,180]]){
        for(let j=0;j<=8;j++){const t=(start+j*90/8)*Math.PI/180;points.push([cx+rx*Math.cos(t),cy+ry*Math.sin(t)]);}
      }
      return points;
    }
    const q=level.rooms.find(r=>r.n==='Open court');
    return q?[[q.w,0],[w,0],[w,h],[0,h],[0,q.h],[q.w,q.h]]:[[0,0],[w,0],[w,h],[0,h]];
  }
  function perimeter(b,level,points){
    const edges=[];
    for(let i=0;i<points.length;i++){
      const start=points[i],end=points[(i+1)%points.length],dx=end[0]-start[0],dy=end[1]-start[1];
      const facing=same(start[1],b.h)&&same(end[1],b.h)?'S':same(start[0],b.w)&&same(end[0],b.w)?'E':null;
      const axis=facing==='S'?0:1,cut=[0,1],doors=[];
      for(const d of b.doors){
        if(level.name!=='Ground'||d.side!==facing)continue;
        const clearance=d.widthTiles,lo=d.k+(d.span-clearance)/2,hi=lo+clearance;
        for(const n of [lo,hi]){const k=(n-start[axis])/(end[axis]-start[axis]);if(k>0&&k<1)cut.push(k);}
        doors.push([lo,hi,d]);
      }
      cut.sort((a,b)=>a-b);
      const point=t=>[start[0]+dx*t,start[1]+dy*t];
      for(let j=1;j<cut.length;j++){
        const a=point(cut[j-1]),c=point(cut[j]),mid=(a[axis]+c[axis])/2;
        const spec=doors.find(([lo,hi])=>mid>lo&&mid<hi);
        edges.push({a,b:c,door:!!spec,side:facing||undefined,front:dx<0||dy>0});
      }
    }
    return edges;
  }
  // Clip a room divider to each half-plane of the convex dojo drum. A rounded
  // shoulder can bisect a module even when its centre is inside the foundation.
  function clipDrum(segment,points){
    const {a,b}=segment,dx=b[0]-a[0],dy=b[1]-a[1];
    let lo=0,hi=1;
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[(i+1)%points.length],ex=q[0]-p[0],ey=q[1]-p[1];
      const start=ex*(a[1]-p[1])-ey*(a[0]-p[0]),slope=ex*dy-ey*dx;
      if(Math.abs(slope)<1e-10){if(start< -1e-10)return null;continue;}
      if(slope>0)lo=Math.max(lo,-start/slope);else hi=Math.min(hi,-start/slope);
      if(lo>=hi)return null;
    }
    return {a:[a[0]+lo*dx,a[1]+lo*dy],b:[a[0]+hi*dx,a[1]+hi*dy]};
  }
  function compile(b,level,id){
    const {w,h}=b,points=outline(b,level),edges=perimeter(b,level,points);
    const rooms=Array(w*h).fill(null),tiles=new Uint8Array(w*h),roof=new Uint8Array(w*h);
    for(const q of level.rooms)if(q.n!=='Open court')for(let yy=q.y;yy<q.y+q.h;yy++)for(let xx=q.x;xx<q.x+q.w;xx++){
      if(!LandmarkFootprints.contains(points,xx+.5,yy+.5))continue;
      rooms[yy*w+xx]=q;tiles[yy*w+xx]=Buildings.FLOOR;roof[yy*w+xx]=1;
    }
    const links=new Set(level.links.map(l=>l.x+','+l.y+','+l.side)),dividers=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const q=rooms[y*w+x];if(!q)continue;
      for(const [side,nx,ny] of [['E',x+1,y],['S',x,y+1]]){
        if(nx>=w||ny>=h||!rooms[ny*w+nx]||rooms[ny*w+nx]===q)continue;
        const pair=(lo,hi)=>side==='E'?{a:[nx,ny+lo],b:[nx,ny+hi]}:{a:[nx+lo,ny],b:[nx+hi,ny]};
        if(links.has(nx+','+ny+','+side)){dividers.push(pair(0,1/6),pair(5/6,1));}
        else dividers.push(pair(0,1));
      }
    }
    const partitions=b.roundCorners?dividers.map(wall=>clipDrum(wall,points)).filter(Boolean):dividers;
    const doors=level.name==='Ground'?b.doors.map(d=>{
      const x=d.at[0]-b.x,y=d.at[1]-b.y,dx=Number(d.side==='E'),dy=1-dx;
      for(let k=0;k<d.span;k++)tiles[(y+k*dx)*w+x+k*dy]=Buildings.DOOR;
      return {x,y,side:dx?'east':'south',offset:d.k,span:d.span,use:d.use,inside:{x:x-dx,y:y-dy},outside:{x:x+dx,y:y+dy},facing:{x:dx,y:dy}};
    }):[];
    const foundation={points,edges,w,h,centerFeet:true};
    const plan={id,x:b.x,y:b.y,w,h,shape:level.rooms.some(q=>q.n==='Open court')?'L':b.roundCorners?'round':'rect',doors,tiles,roof,walls:[],edges:[],roofEdges:[]};
    const stair=level.rooms.find(q=>q.n==='Stair hall'), flight=stair&&{x:stair.x,y:stair.y+(b.stairOffset??1),w:1,h:3};
    return {plan,foundation,partitions,collision:{...foundation,edges:edges.concat(partitions)},flight};
  }
  return {compile,outline};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=MeasuredFloor;
