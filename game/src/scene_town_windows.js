  // Each aperture draws a clipped slice of its own interior at the wall's depth.
  // Static layers are cached in depth bands, so a moving person can pass behind furniture.
  const townWindowReview=typeof location!=='undefined'&&new URLSearchParams(location.search).has('visual_test');
  let townWindowActors=new Map(),townWindowRooms=new Set(),townApertures=[],townClosedWindows=[],townWindowVenues=new Set();
  const townWindowCache=new Map(),townWindowBudget=3*1024*1024;
  const townWindowBounds=new Map();
  let townWindowBytes=0,townWindowVersion=-1;
  function townWindowFrame() {
    townWindowBounds.clear();
    townWindowActors=new Map();townWindowRooms=new Set();townApertures=[];townClosedWindows=[];townWindowVenues=new Set();
    if(townWindowVersion!==artVer){
      townWindowCache.clear();townWindowBytes=0;townWindowVersion=artVer;
    }
  }
  // Only exterior views of public rooms divert layers from the street.
  function townWindowHost(e) {
    if(map!==world||e.kind==='roadsign')return;
    const cell=Math.round(e.fx)+Math.round(e.fy)*map.w;
    const b=e.venueFloor?.building||map.venueRoofs?.get(cell);
    if(!b?.enter||b.home||buildingContainsPlayer(b)||revealedVenue()?.building===b)return;
    return b;
  }
  function townWindowNeedsActor(b,e) {
    return townWindowRooms.has(b)&&(!e.venueFloor||townWindowVenues.has(e.venueFloor));
  }
  // Reject only complete misses. The final layer test below still handles
  // actual sprite crops, furniture, motion and depth ties.
  function townWindowMaySee(b,e,x,y,dx,dy,depth){
    const bounds=townWindowBounds.get(b);
    if(!bounds||!Number.isFinite(x+y+dx+dy+depth)||dx<0||dy<0)return true;
    for(const box of bounds){
      if(box.floor!==(e.venueFloor?.floor||0)||depth>=box.limit)continue;
      if(!(x+dx<box.x||x-dx>box.right||y+dy<box.y||y-dy>box.bottom))return true;
    }
    return false;
  }
  function townWindowCapture(e,list,start) {
    const b=townWindowHost(e);
    if(!b)return;
    const hidden=list.splice(start);
    e.rendered=null;
    if(!townWindowNeedsActor(b,e))return;
    let layers=townWindowActors.get(b);
    if(!layers)townWindowActors.set(b,layers=[]);
    for(const layer of hidden){
      layer.windowFloor=e.venueFloor?.floor||0;
      layer.windowActor=e.name;
      layers.push(layer);
    }
  }
  function townWindowMode(r,x,y,bay,floor=0,{glass=false,publicRoom=false}={}){
    const lot=hash(x,y,1709+r*17);
    const roll=hash(x+bay*7,y+floor*23,1811+r);
    if((!publicRoom&&lot<.17)||roll<(r===7?.34:.24))return 'closed';
    if(glass&&roll>.68)return 'lead';
    if(r===2&&roll>.46)return 'awning';
    return roll<.51?'ajar':'open';
  }
  function townWindowClosed(b,id,project,{a,e,sill,head}){
    if(!townWindowReview)return;
    const polygon=[project(...a,sill),project(...e,sill),project(...e,head),project(...a,head)];
    if(polygon.some(([x,y])=>x>=0&&x<=vw&&y>=0&&y<=vh))
      townClosedWindows.push({id,building:b.plan.id,pixel:polygon.map(p=>p.map(v=>v*zoom))});
  }
  function townWindowActorLayer(g,layer) {
    const [,im,px,py,flip,scale,,opacity]=layer;
    if(!im)return;
    const s=scale||1,w=lw(im)*s,h=layer.drawnHeight??lh(im)*s;
    const x=px-cam.x,y=py-cam.y;
    g.save();g.globalAlpha=opacity??1;
    g.translate(flip?x+w:x,y);
    if(flip)g.scale(-1,1);
    g.drawImage(im,0,0,w,h);g.restore();
  }
  function townWindowLayerVisible(layer,limit,x,y,right,bottom) {
    if(layer[0]>=limit)return false;
    const box=layer.shopFitting&&layer.tallyBox;
    return !box||!(box[2]<x||box[3]<y||box[0]>right||box[1]>bottom);
  }
  function townWindowDraw(b,id,project,window,createRoom,venue=null) {
    const {a,e,sill,head}=window;
    const polygon=[project(...a,sill),project(...e,sill),project(...e,head),project(...a,head)];
    const xs=polygon.map(p=>p[0]),ys=polygon.map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.ceil(Math.max(...xs)-x)+1,h=Math.ceil(Math.max(...ys)-y)+1;
    const limit=b.x+b.y+(a[0]+e[0]+a[1]+e[1])*.5;
    const key=b.plan.id+' '+id;
    const review={id,b,a,e,sill,head,mode:window.mode,normal:window.normal,pixel:polygon.map(p=>p.map(v=>v*zoom)),depth:limit,
      side:Math.abs(a[0]-e[0])<.01?'east':'south',actors:[]};
    townApertures.push(review);
    // Keep the aperture in the survey, but avoid requesting an entire
    // floor's people when even the doorway's night light is off screen.
    const margin=typeof id==='string'&&/^(tally-)?door\d+$/.test(id)?20:2;
    if(x+w < -margin||x>vw+margin||y+h < -margin||y>vh+margin)
      return {paint:()=>{},polygon,limit};
    // Only measured Tallyport openings participate in the phone comparison.
    // Capture still removes room actors from the outside street draw list.
    const measured=typeof id==='string'&&id.startsWith('tally-');
    const lab=measured&&typeof fieldLab!=='undefined'&&fieldLab;
    const flat=lab?.flatRooms,hideActors=flat||lab?.noWindowActors;
    if(!hideActors){
      townWindowRooms.add(b);
      if(venue)townWindowVenues.add(venue);
      let bounds=townWindowBounds.get(b);
      if(!bounds)townWindowBounds.set(b,bounds=[]);
      bounds.push({x,y,right:x+w,bottom:y+h,limit,floor:venue?.floor||0});
    }
    const paint=g=>{
      const left=cam.x,top=cam.y;
      const candidates=!hideActors&&townWindowActors.get(b);
      const actors=candidates&&candidates.filter(layer=>{
        const [depth,im,a,b,,s=1]=layer;
        if(!im||depth>=limit||layer.windowFloor!==(venue?.floor||0))return false;
        const u=a-left,v=b-top;
        return u<x+w&&u+lw(im)*s>x&&v<y+h&&v+(layer.drawnHeight??lh(im)*s)>y;
      });
      // Use one surface until a character actually overlaps this opening.
      // Promote once to permanent depth bands, never two copies of the room.
      let room=townWindowCache.get(key);
      if(room?.single&&actors?.length){
        townWindowBytes-=room.bytes;townWindowCache.delete(key);room=null;
      }
      if(!flat&&!room){
        const statics=createRoom().filter(layer=>townWindowLayerVisible(layer,limit,x,y,x+w,y+h));
        const single=measured&&!lab?.legacyRooms&&!actors?.length;
        const bands=new Map();
        for(const layer of statics){
          const depth=single?0:Math.floor(layer[0]*4)/4;
          if(!bands.has(depth))bands.set(depth,[]);
          bands.get(depth).push(layer);
        }
        room={bands:[],bytes:0,single};
        for(const [depth,layers] of bands){
          const canvas=mk(w,h),ctx=canvas.getContext('2d');
          ctx.translate(-x,-y);
          for(const layer of layers.sort((a,b)=>a[0]-b[0])) {
            if(single)ctx.save();
            if(layer[1])townWindowActorLayer(ctx,layer);
            else layer[2](ctx);
            if(single)ctx.restore();
          }
          room.bands.push([depth,canvas]);
          room.bytes+=w*h*4;
        }
        room.bands.sort((a,b)=>a[0]-b[0]);
        while(townWindowBytes+room.bytes>townWindowBudget&&townWindowCache.size){
          const first=townWindowCache.keys().next().value;
          townWindowBytes-=townWindowCache.get(first).bytes;townWindowCache.delete(first);
        }
        if(room.bytes<=townWindowBudget){townWindowCache.set(key,room);townWindowBytes+=room.bytes;}
      }
      let layers=flat?[]:room.bands;
      if(actors?.length){
        review.actors=[...new Set(actors.map(l=>l.windowActor))];
        layers=layers.concat(actors).sort((a,b)=>a[0]-b[0]);
      }
      g.save();g.beginPath();regionalPath(g,polygon);g.clip();
      g.fillStyle='#66503c';g.fillRect(x,y,w,h);
      for(const layer of layers){
        if(layer.length===2)g.drawImage(layer[1],x,y);
        else townWindowActorLayer(g,layer);
      }
      if(environmentLight.night > .02 && window.mode !== 'closed'){
        g.fillStyle=`rgba(255,181,89,${environmentLight.night * .26})`;
        g.fillRect(x,y,w,h);
      }
      g.restore();
      if(typeof id==='string' && /^(tally-)?door\d+$/.test(id)&&environmentLight.night>.08){
        const [left,right]=polygon;
        environmentScreenLight((left[0]+right[0])*.5,(left[1]+right[1])*.5,18,warmLight,environmentLight.night*.36);
      }
    };
    return {paint,polygon,limit};
  }
  const townShutterMix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function townShutterLeaves({a,e,normal,sill,head,mode}){
    if(mode==='lead')return [];
    const metres=TallyportPlan.tileMetres,thickness=.064/metres;
    const at=(p,d,z)=>[p[0]+normal[0]*d,p[1]+normal[1]*d,z];
    if(mode==='awning'){
      return [{
        front:[at(a,.025,head+.11),at(e,.025,head+.11),at(e,.48,head-.13),at(a,.48,head-.13)],
        offset:[-normal[0]*.018,-normal[1]*.018,-.082],awning:true,
      }];
    }
    const angle=mode==='closed'?0:mode==='ajar'?Math.PI*.75:Math.PI*.89;
    const sin=Math.sin(angle),cos=Math.cos(angle);
    const width=Math.hypot(e[0]-a[0],e[1]-a[1]),leafWidth=width*(mode==='closed'?.505:.49);
    return [[a,e],[e,a]].map(([hinge,opposite])=>{
      const [tx,ty]=opposite.map((p,i)=>(p-hinge[i])/width);
      const [nx,ny]=normal;
      const foot=at(hinge,.040,sill-.035),cap=at(hinge,.040,head+.035);
      const progress=p=>[p[0]+leafWidth*(tx*cos+nx*sin),p[1]+leafWidth*(ty*cos+ny*sin),p[2]];
      return {front:[foot,progress(foot),progress(cap),cap],
        offset:[thickness*(nx*cos-tx*sin),thickness*(ny*cos-ty*sin),0]};
    });
  }
  function townShutterVolume(g,pr,wood,leaf){
    const {front,offset,awning}=leaf;
    const shifted=(p,depth)=>p.map((v,i)=>v+offset[i]*depth);
    const bevel=awning?.045:.021/(front[3][2]-front[0][2]);
    const low=[front[0],front[1],townShutterMix(front[2],front[1],bevel),townShutterMix(front[3],front[0],bevel)];
    const vertices=[...low,...low.map(p=>shifted(p,1)),shifted(front[3],.23),shifted(front[2],.23),
      shifted(front[2],.79),shifted(front[3],.79)];
    const faces=[
      [[0,1,2,3],4,'#694931',.16],[[4,5,6,7],0,'#825e3e',.04],
      [[0,1,5,4],2,'#503926',.22],[[1,2,6,5],0,'#483224',.26],
      [[0,3,7,4],1,'#5a402c',.18],[[3,2,9,8],4,'#b18b5d',-.12],
      [[8,9,10,11],0,'#926c49',.02],[[7,11,10,6],0,'#65472e',.09],
      [[2,6,10,9],0,'#4b3424',.23],[[3,8,11,7],1,'#5a402c',.17],
    ];
    for(const [ids,opposite,colour,shade] of faces){
      const [a,b,c,d]=ids.map(i=>vertices[i]);
      const u=b.map((v,i)=>v-a[i]),v=d.map((v,i)=>v-a[i]);
      const normal=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const inward=normal.reduce((sum,n,i)=>sum+n*(vertices[opposite][i]-a[i]),0);
      const facing=normal[0]+normal[1]+normal[2]*TallyportPlan.tileMetres/Math.sqrt(1.5);
      if(facing*inward>=-1e-9)continue;
      if(ids[0]===2||ids[0]===3&&ids[1]===8){
        g.beginPath();regionalPath(g,[a,b,c,d].map(p=>pr(...p)));g.fillStyle=colour;g.fill();
      }else regionalFace(g,wood,pr(...a),pr(...b),pr(...d),colour,shade);
      const p=(s,t)=>pr(...townShutterMix(townShutterMix(a,b,s),townShutterMix(d,c,s),t));
      const line=(points,colour,width)=>{
        g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
        g.strokeStyle=colour;g.lineWidth=width;g.stroke();
      };
      if((ids[0]===0&&ids[2]===2)||ids[0]===4){
        // Reverse face has its braces inside; keep them on the rotated leaf.
        const plank=ids[0]===4?'#b0895b':'#8e6644';
        for(const t of [.18,.81]){
          const band=[p(.025,t),p(.975,t),p(.975,t+.076),p(.025,t+.076)];
          g.beginPath();regionalPath(g,band);g.fillStyle='#34261b55';g.fill();
          line([p(.06,t+.052),p(.94,t+.052)],plank,.53);
        }
        line([p(.20,.25),p(.79,.86)],'#38271866',1);
        line([p(.23,.25),p(.81,.84)],plank,.43);
      }else{
        for(const t of [.28,.66])line([p(t,.22),p(t,.82)],'#241b1466',.36);
        if(ids[0]===3||awning&&ids[0]===1)line([p(.04,.16),p(.96,.16)],'#c39a6aa0',.46);
      }
    }
  }
  function townShutterHardware(g,pr,a,b){
    const [x,y]=pr(...a),[u,v]=pr(...b);
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle='#372b22';g.lineWidth=1.1;g.stroke();
    g.beginPath();g.moveTo(x+.24,y-.2);g.lineTo(u+.24,v-.2);g.strokeStyle='#ae9270';g.lineWidth=.37;g.stroke();
  }
  function townShutterBounds(window,project){
    return window?townShutterLeaves(window).flatMap(({front,offset})=>front.flatMap(p=>[
      project(...p),project(...p.map((v,i)=>v+offset[i])),
    ])):[];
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
    if(mode==='lead'){
      regionalWall(g,pr,null,u,v,sill,head,'#c6b99138');
      const mid=regionalMix(u,v,.5),left=regionalMix(u,v,.475),right=regionalMix(u,v,.525);
      regionalWall(g,pr,null,left,right,sill,head,'#493d34');
      regionalWall(g,pr,null,u,v,(sill+head)/2-.02,(sill+head)/2+.02,'#493d34');
    }else{
      const leaves=townShutterLeaves(window);
      if(mode==='closed')regionalWall(g,pr,wood,a,e,sill,head,tone,.36);
      if(mode==='awning'){
        regionalWall(g,pr,null,l,r,head-.16,head,'#32251e45');
        for(const [start,end] of [[a,e],[e,a]]){
          const prop=regionalMix(start,end,.08);
          const foot=[...prop,head-.48],pin=[prop[0]+normal[0]*.39,prop[1]+normal[1]*.39,head-.14];
          regionalFace(g,wood,pr(foot[0],foot[1],foot[2]+.065),pr(...pin),pr(...foot),'#5e4734',.31);
          townShutterHardware(g,pr,foot,pin);
        }
      }else{
        for(const [start,end] of [[a,e],[e,a]]){
          const jamb=regionalMix(start,end,-.11);
          regionalWall(g,pr,null,start,jamb,sill,head,'#38282055');
        }
      }
      // Draw the farther leaf first where the two leaves meet in projection.
      leaves.sort((a,b)=>(a.front[0][0]+a.front[0][1])-(b.front[0][0]+b.front[0][1]));
      for(const leaf of leaves){
        townShutterVolume(g,pr,wood,leaf);
        const [a,b,,d]=leaf.front;
        for(const t of [.20,.81]){
          const end=leaf.awning?b:d;
          townShutterHardware(g,pr,townShutterMix(a,end,t-.048),townShutterMix(a,end,t+.048));
        }
      }
    }
  }
