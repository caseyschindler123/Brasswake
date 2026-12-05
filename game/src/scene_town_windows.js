  // Each aperture draws a clipped slice of its own interior at the wall's depth.
  // Static layers are cached in depth bands, so a moving person can pass behind furniture.
  let townWindowActors=new Map(),townWindowRooms=new Set(),townApertures=[],townWindowVenues=new Set();
  const townWindowCache=new Map(),townWindowBudget=3*1024*1024;
  let townWindowBytes=0,townWindowVersion=-1;
  function townWindowFrame() {
    townWindowActors=new Map();townWindowRooms=new Set();townApertures=[];townWindowVenues=new Set();
    if(townWindowVersion!==artVer){
      townWindowCache.clear();townWindowBytes=0;townWindowVersion=artVer;
    }
  }
  function townWindowCapture(e,list,start) {
    if(map!==world||!townWindowRooms.size)return;
    const cell=Math.round(e.fx)+Math.round(e.fy)*map.w;
    const b=e.venueFloor?.building||map.venueRoofs?.get(cell);
    if(!b||!townWindowRooms.has(b)||e.kind==='roadsign'||e.venueFloor&&!townWindowVenues.has(e.venueFloor))return;
    let layers=townWindowActors.get(b);
    if(!layers)townWindowActors.set(b,layers=[]);
    for(const layer of list.splice(start)){
      layer.windowFloor=e.venueFloor?.floor||0;
      layer.windowActor=e.name;
      layers.push(layer);
    }
    // The sprite remains visible through the aperture. Normal interaction still
    // requires venue access and must not consider this exterior paint.
    e.rendered=null;
  }
  function townWindowActorLayer(g,layer) {
    const [,im,px,py,flip,scale,,opacity]=layer;
    if(!im)return;
    const s=scale||1,w=lw(im)*s,h=layer.drawnHeight??lh(im)*s;
    const x=px-Math.round(cam.x*K)/K,y=py-Math.round(cam.y*K)/K;
    g.save();g.globalAlpha=opacity??1;
    g.translate(flip?x+w:x,y);
    if(flip)g.scale(-1,1);
    g.drawImage(im,0,0,w,h);g.restore();
  }
  function townWindowDraw(b,id,project,window,createRoom,venue=null) {
    const {a,e,sill,head}=window;
    const polygon=[project(...a,sill),project(...e,sill),project(...e,head),project(...a,head)];
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.ceil(Math.max(...xs)-x)+1,h=Math.ceil(Math.max(...ys)-y)+1;
    const limit=b.x+b.y+(a[0]+e[0]+a[1]+e[1])*.5;
    const key=b.plan.id+' '+id,wanted=townWindowCache.get(key);
    townWindowRooms.add(b);
    if(venue)townWindowVenues.add(venue);
    const review={id,b,a,e,sill,head,pixel:polygon.map(p=>p.map(v=>v*zoom)),depth:limit,
      side:Math.abs(a[0]-e[0])<.01?'east':'south',actors:[]};
    townApertures.push(review);
    const paint=g=>{
      let room=wanted||townWindowCache.get(key);
      if(!room){
        const statics=createRoom().filter(layer=>layer[0]<limit);
        const bands=new Map();
        for(const layer of statics){
          const depth=Math.floor(layer[0]*4)/4;
          if(!bands.has(depth))bands.set(depth,[]);
          bands.get(depth).push(layer);
        }
        room={bands:[],bytes:0};
        for(const [depth,layers] of bands){
          const canvas=mk(w,h),ctx=canvas.getContext('2d');
          ctx.translate(-x,-y);
          for(const layer of layers.sort((a,b)=>a[0]-b[0])) {
            if(layer[1])townWindowActorLayer(ctx,layer);
            else layer[2](ctx);
          }
          room.bands.push([depth,canvas]);
          room.bytes+=w*h*4;
        }
        while(townWindowBytes+room.bytes>townWindowBudget&&townWindowCache.size){
          const first=townWindowCache.keys().next().value;
          townWindowBytes-=townWindowCache.get(first).bytes;townWindowCache.delete(first);
        }
        if(room.bytes<=townWindowBudget){townWindowCache.set(key,room);townWindowBytes+=room.bytes;}
      }
      const left=Math.round(cam.x*K)/K,top=Math.round(cam.y*K)/K;
      const actors=(townWindowActors.get(b)||[]).filter(layer=>{
        const [depth,im,a,b,,s=1]=layer;
        if(!im||depth>=limit||layer.windowFloor!==(venue?.floor||0))return false;
        const u=a-left,v=b-top;
        return u<x+w&&u+lw(im)*s>x&&v<y+h&&v+(layer.drawnHeight??lh(im)*s)>y;
      });
      review.actors=[...new Set(actors.map(l=>l.windowActor))];
      const layers=[...room.bands,...actors];
      layers.sort((a,b)=>a[0]-b[0]);
      g.save();g.beginPath();regionalPath(g,polygon);g.clip();
      g.fillStyle='#66503c';g.fillRect(x,y,w,h);
      for(const layer of layers){
        if(layer.length===2)g.drawImage(layer[1],x,y);
        else townWindowActorLayer(g,layer);
      }
      g.restore();
    };
    return {paint,polygon,limit};
  }
  function townShutter(g,pr,b,window) {
    const {a,e,sill,head,normal}=window,wood=architecturePiece(b.r,'door');
    const stone=architecturePiece(b.r,'foundation'),tone='#634832';
    const inner=p=>[p[0]-normal[0]*.16,p[1]-normal[1]*.16];
    const outer=p=>[p[0]+normal[0]*.09,p[1]+normal[1]*.09];
    const u=inner(a),v=inner(e),l=outer(a),r=outer(e);
    regionalWall(g,pr,wood,a,u,sill,head,tone,.36);
    regionalWall(g,pr,wood,v,e,sill,head,tone,.22);
    regionalWall(g,pr,stone,l,r,sill-.085,sill,'#9a8367',.14);
    regionalFace(g,stone,pr(...l,sill),pr(...r,sill),pr(...u,sill),'#9a8367',.04);
    regionalFace(g,stone,pr(...a,head),pr(...e,head),pr(...u,head),'#826949',.22);
    const mode=window.mode;
    if(mode==='awning'){
      const spread=p=>[p[0]+normal[0]*.42,p[1]+normal[1]*.42];
      regionalFace(g,wood,pr(...a,head+.06),pr(...e,head+.06),pr(...spread(a),head-.17),tone,.18);
    }else if(mode==='lead'){
      regionalWall(g,pr,null,u,v,sill,head,'#c6b99138');
      const mid=regionalMix(u,v,.5),left=regionalMix(u,v,.475),right=regionalMix(u,v,.525);
      regionalWall(g,pr,null,left,right,sill,head,'#493d34');
      regionalWall(g,pr,null,u,v,(sill+head)/2-.02,(sill+head)/2+.02,'#493d34');
    }else{
      for(const [start,end] of [[a,e],[e,a]]){
        const free=mode==='closed'?regionalMix(start,end,.51):
          [start[0]+(start[0]-end[0])*.48+normal[0]*.04,start[1]+(start[1]-end[1])*.48+normal[1]*.04];
        regionalWall(g,pr,wood,start,free,sill-.03,head+.025,tone,.07);
      }
    }
  }
