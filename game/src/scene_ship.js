  /* An isolated ship scene uses the normal actors, camera and manual controls. */
  let SHIP_MAP = null;
  const SHIP_WATER = new WeakMap();
  function shipWaterFrame(im) {
    if (SHIP_WATER.has(im)) return SHIP_WATER.get(im);
    const waterline = Math.round((im.originY ?? im.height) * .64);
    const c = mk(im.width, Math.max(1, waterline));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height, 0, 0, c.width, c.height); c.hr = im.hr;
    if(im.originY!=null){c.originX=im.originX;c.originY=c.height;c.anchor=im.anchor;c.human=1;}
    SHIP_WATER.set(im, c); return c;
  }
  function genShip(owner, phase, pos) {
    const w = Prologue.width, h = Prologue.height, n = w * h, r = 1;
    const m = { r, w, h, ship: { owner, phase, time: 0, rescued: false }, dungeon: true, t: new Uint8Array(n).fill(4), b: new Uint8Array(n).fill(1), reg: new Uint8Array(n).fill(1), solid: new Uint8Array(n).fill(1), o: new Uint8Array(n), keep: new Uint8Array(n), blds: [], props: [], ents: [], lights: [], pal: [], occ: new Map(), chunks: new Map(), terr: [] };
    m.pal[1] = Object.assign({}, BIO[1], { amb: 0, fx: null, liquid: 'water' });
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Prologue.deck(x, y, phase === 'arrival')) { m.solid[y * w + x] = 0; m.t[y * w + x] = 6; }
    for (const y of Prologue.masts) m.t[y*w+9]=6;
    const settled = Prologue.toolsAvailable({phase});
    addEnt(m, { kind: 'folk', shipPerson: 'tamsin', solid: 0, name: 'Tamsin', sub: 'Deckhand, the Marigold', x: settled ? (pos&&pos[0]===10&&pos[1]===18?11:10) : 6, y: 18, r, pt: AD && AD.faces.fisher });
    addEnt(m, { kind: 'folk', shipPerson: 'captain', name: 'Bram Tull', sub: 'Captain of the Marigold', x: 10, y: 28, r, pt: AD && AD.story.captain });
    addEnt(m, { kind: 'folk', shipPerson: 'crew', name: 'Deckhand', sub: 'Crew of the Marigold', x: 6, y: 20, r });
    for (const [x,y,item] of [[6,14,'Bread'],[12,22,'Healing Draught'],[6,25,'Rope']]) addEnt(m, { kind: 'shipcargo', name: item, sub: 'Cargo', cargo: item, x, y, r, ok: 'pi_crates', objectScale: .7 });
    m.entry = pos && Prologue.deck(...pos, phase === 'arrival') ? pos : Prologue.entry;
    return m;
  }
  function enterShip(owner, phase, pos) {
    if (map && map.ship && map.ship.owner === owner) { shipStage(phase); return; }
    SHIP_MAP = genShip(owner, phase, pos); go(SHIP_MAP, ...SHIP_MAP.entry); banner = null; shipStage(phase, true);
  }
  function shipStage(phase, initial) {
    if (!map || !map.ship) return;
    const s = map.ship, before = s.phase; s.phase = phase;
    if (phase === 'rescue') { if (initial) { P.x = 2; P.y = 18; P.fx = 2; P.fy = 18; P.dir = 's'; } }
    else if (before === 'rescue' || initial && !Prologue.toolsAvailable({phase})) { P.x = P.fx = 5; P.y = P.fy = 18; P.dir = 's'; }
    const t = map.ents.find(e => e.shipPerson === 'tamsin');
    if (phase === 'walk' && before !== 'walk' && t) s.route = [[7,18],[8,18],[8,17],[9,17],[10,17],[10,18]];
    if (phase !== 'walk') { s.route = null; if (t) t.tx = null; }
    if (phase === 'arrival' && before !== 'arrival') {
      for (let x=13;Prologue.plank(x,Prologue.gangplank[1]);x++) {
        const i=Prologue.gangplank[1]*map.w+x;
        map.solid[i]=0; map.t[i]=6;
      }
      fade = 1;
    }
  }
  function shipTick(dt) {
    if (!map || !map.ship) return;
    const s = map.ship; s.time += dt;
    const t = map.ents.find(e => e.shipPerson === 'tamsin');
    if (s.phase === 'rescue' && !s.rescued) {
      const u = Math.min(1, s.time / 4.2), lift = Math.max(0, (u - .2) / .8), smooth = lift * lift * (3-2*lift);
      P.fx = 2 + 3 * smooth; P.fy = 18 + Math.sin(s.time*4) * .06 * (1-lift);
      if (t) faceActor(t, -1, 0);
      if(u===1){s.rescued=true;P.x=P.fx=5;P.y=P.fy=18;if(host.shipRescued)host.shipRescued(s.owner);}
    }
    if (t && s.route && s.route.length) {
      const [x,y]=s.route[0],dx=x-t.fx,dy=y-t.fy,d=Math.hypot(dx,dy),distance=1.7*WALK_SCALE*dt;
      if(x===P.x && y===P.y)return;
      faceActor(t,dx,dy);t.tx=x;t.ty=y;advanceGait(t,Math.min(d,distance),false);t.walk=(t.walk||0)+dt*7*WALK_SCALE;
      if(d<=distance){sit(map,t,x,y);t.fx=x;t.fy=y;t.tx=null;s.route.shift();}
      else{t.fx+=dx/d*distance;t.fy+=dy/d*distance;}
    }
  }
  const SHIP_DEPTH = .85;
  const shipHeroElevation = () => -.63 * Math.max(0, Math.min(1,(5-P.fx)/3));
  const SHIP_SHORE = Prologue.gangplank[0];
  const SHIP_PIER_WIDTH = 3;
  const shipArrived = () => map.ship.phase === 'arrival';
  const shipProject = (x,y,z=0) => tallyView.project(x,y,z);
  // Each station clears the outermost walkable tile as the deck widens.
  // The extra paint at the tapered ends is outside the collision footprint.
  const SHIP_STATIONS = [
    [4.05,9.4,9.6], [4.8,8.85,10.15], [6,7.97,11.04], [7,7.92,11.08],
    [9,6.95,12.05], [12,5.95,13], [15,4.96,13], [18,4.96,13], [19,4.96,13],
    [27,4.96,13], [28,5.66,13], [30,5.96,13], [30.38,6.22,12.75]
  ];
  const shipStrakeU=y=>480+(y-SHIP_STATIONS[0][0])*14;
  const shipGunwaleHeight=y=>.88+.16*Math.max(0,1-(y-SHIP_STATIONS[0][0])/5,1-(SHIP_STATIONS.at(-1)[0]-y)/3);
  const shipTimberPatterns = new Map();
  function shipTimber(g, colour) {
    if (shipTimberPatterns.has(colour)) return shipTimberPatterns.get(colour);
    const palettes={
      deck:['#a77b4e','#ba8e5d','#b28454','#a87c50','#b58a59','#ad8154'],
      pier:['#796047','#917558','#87684c','#957554','#81674c','#9b7e5d'],
      ramp:['#967145','#ad8553','#a27c4d','#947044','#aa8352','#9c7749']
    };
    const tile=mk(72,252),paint=tile.getContext('2d'),q=rng(752);
    const colours=palettes[colour];
    for (let i=0;i<colours.length;i++) {
      const x=i*12,joint=(i*47+28)%252;
      paint.fillStyle=colours[i];paint.fillRect(x,0,12,252);
      paint.fillStyle='#493426';paint.fillRect(x,0,1,252);paint.fillRect(x,joint,12,1);
      paint.fillStyle='#f0cd9366';paint.fillRect(x+1,0,1,252);paint.fillRect(x+1,joint+1,10,1);
      for (let j=0;j<11;j++) {
        const u=x+2+q()*9,v=q()*252,h=12+q()*42;
        paint.fillStyle=j%2?'#edc38939':'#573b272f';
        paint.fillRect(u,v,1,h);
        if(v+h>252)paint.fillRect(u,0,1,v+h-252);
      }
      paint.fillStyle='#473e32';paint.fillRect(x+3,joint+4,1.5,1.5);paint.fillRect(x+9,joint+4,1.5,1.5);
    }
    const pattern=g.createPattern(tile,'repeat');
    shipTimberPatterns.set(colour,pattern);
    return pattern;
  }
  function shipGroundPlane(g,x,y,z,scale,across) {
    const a=shipProject(x,y,z),u=shipProject(x+1,y,z),v=shipProject(x,y+1,z);
    const [h,w]=across?[v,u]:[u,v];
    g.transform((h[0]-a[0])/scale,(h[1]-a[1])/scale,(w[0]-a[0])/scale,(w[1]-a[1])/scale,...a);
  }
  function shipBoards(g,points,kind) {
    g.save();
    harbourFill(g,points,'#98744e');
    g.clip();
    shipGroundPlane(g,0,0,0,TS,false);
    g.fillStyle=shipTimber(g,kind);
    g.fillRect(-64*TS,-64*TS,128*TS,128*TS);
    g.restore();
  }
  function shipWater(g,bounds,now) {
    const [left,top,right,bottom]=bounds;
    g.fillStyle='#2a657d';g.fillRect(0,0,vw,vh);
    // Same painted material and native scale as Tallyport. Scroll one
    // continuous plane with the current, anchored to the scene camera.
    const material=gpat('deep');
    if(material){
      g.save();
      shipGroundPlane(g,0,now/41000,-SHIP_DEPTH,TS,true);
      g.fillStyle=material;
      g.fillRect((top-3-now/41000)*TS,(left-3)*TS,(bottom-top+6)*TS,(right-left+6)*TS);
      g.restore();
      // A broader pass of the same painted waves breaks up the small repeat
      // without adding visible grids or drawing separate crests per tile.
      const swellScale=TS/1.67;
      g.save();
      shipGroundPlane(g,2.8,-1.6,-SHIP_DEPTH,swellScale,true);
      g.globalAlpha=.31;
      g.fillStyle=material;
      g.fillRect((top-3)*swellScale,(left-4)*swellScale,(bottom-top+6)*swellScale,(right-left+7)*swellScale);
      g.restore();
      g.fillStyle='#284c5a24';g.fillRect(0,0,vw,vh);
    }
    if(shipArrived()){
      // The reflected light fades out from the pier toward open water.
      const a=shipProject(SHIP_SHORE,18,-SHIP_DEPTH);
      const span=3.9*T;
      const light=g.createLinearGradient(a[0]+span*.5,a[1]-span,a[0]-span*.5,a[1]+span);
      light.addColorStop(0,'#69a29300');light.addColorStop(.48,'#69a29338');
      light.addColorStop(.78,'#30575544');light.addColorStop(1,'#30575500');
      g.fillStyle=light;g.fillRect(0,0,vw,vh);
    }
  }
  const shipRim = (station,side,z=0) => shipProject(station[side],station[0],z);
  function shipHull(g) {
    const stations=SHIP_STATIONS;
    const rim=side=>stations.map(s=>shipRim(s,side));
    const waterline=stations.map(([y,left,right])=>shipProject(right+.15,y,-SHIP_DEPTH));
    const shadow=stations.map(([y,left,right])=>shipProject(right+.54,y+.12,-SHIP_DEPTH));
    harbourFill(g,[...waterline,...shadow.reverse()],'#172f394a');
    const port=rim(1),starboard=rim(2);
    shipBoards(g,[...port,...starboard.slice().reverse()],'deck');
    const paint=worldPiece('ship_three');
    const bottom=([y,left,right])=>shipProject(right-(right-left)*.065,y,-SHIP_DEPTH);
    const side=[[...starboard],stations.map(bottom)];
    harbourFill(g,[...side[0],...side[1].slice().reverse()],'#694830');
    if(paint) {
      // Sample the flagship's hand-painted strakes. Map them to the full
      // length of the physical hull, keeping registration at station joins.
      for (let i=1;i<stations.length;i++) {
        const l=shipStrakeU(stations[i-1][0]),r=shipStrakeU(stations[i][0]);
        shipQuad(g,paint,shipRect(l,574,r-l,122),[
          starboard[i-1],starboard[i],side[1][i],side[1][i-1]]);
      }
    }
    harbourFill(g,[...starboard,...stations.slice().reverse().map(s=>shipRim(s,2,-.22))],'#233e63');
    harbourLine(g,starboard,'#593e2b',1.35);
    harbourLine(g,stations.map(s=>shipRim(s,2,-.22)),'#c29457',.72);
    harbourLine(g,stations.map(s=>shipRim(s,2,-.49)),'#4f372b',.95);
    harbourLine(g,side[1],'#293735',1.15);
    const stern=stations.at(-1),a=shipRim(stern,1),b=shipRim(stern,2);
    const c=shipProject(stern[2]-.4,stern[0],-SHIP_DEPTH),d=shipProject(stern[1]+.4,stern[0],-SHIP_DEPTH);
    harbourFill(g,[a,b,c,d],'#684830');
    if(paint)shipQuad(g,paint,shipRect(995,540,95,100),[a,b,c,d]);
    harbourFill(g,[a,b,shipRim(stern,2,-.24),shipRim(stern,1,-.24)],'#233e63');
    harbourLine(g,[shipRim(stern,1,-.24),shipRim(stern,2,-.24)],'#d1aa69',1.1);
    harbourLine(g,[a,b],'#4d3427',1.7);
  }
  function shipDock(g,top,bottom) {
    const x=SHIP_SHORE,edge=x+SHIP_PIER_WIDTH,y=Prologue.gangplank[1];
    shipBoards(g,shipRect(x,top,SHIP_PIER_WIDTH,bottom-top).map(p=>shipProject(...p)),'pier');
    harbourFill(g,[shipProject(edge,top),shipProject(edge,bottom),
      shipProject(edge,bottom,-.70),shipProject(edge,top,-.70)],'#6e5140');
    for(const z of [-.12,-.31,-.63])
      harbourLine(g,[shipProject(edge,top,z),shipProject(edge,bottom,z)],z===-.12?'#b0946b':'#513c2f',1.1);
    for(let row=Math.ceil(top/2.4)*2.4;row<bottom;row+=2.4){
      const foot=shipProject(edge+.10,row,-.82),cap=shipProject(edge+.10,row,.14);
      harbourLine(g,[foot,cap],'#544032',3.2);
      harbourLine(g,[[foot[0]+.55,foot[1]],[cap[0]+.55,cap[1]]],'#937953',.7);
    }
    const from=13;
    shipBoards(g,shipRect(from,y+.035,x-from,.93).map(p=>shipProject(...p)),'ramp');
    for(const side of [.04,.96]){
      const start=shipProject(from,y+side,.31),end=shipProject(x,y+side,.31);
      harbourLine(g,[start,end],'#55402c',1.9);
      harbourLine(g,[start,end],'#bd9866',.65);
      for(const post of [from+.12,from+1.49,x-.09])
        harbourLine(g,[shipProject(post,y+side),shipProject(post,y+side,.31)],'#745333',1.4);
    }
    for(const row of [y-1.65,y+2.65]){
      const base=shipProject(x+.22,row),cap=shipProject(x+.22,row,.6);
      harbourLine(g,[base,cap],'#553923',3.5);
      harbourLine(g,[[cap[0]-1.8,cap[1]+1],[cap[0]+1.8,cap[1]+1]],'#d0b17c',1.3);
    }
  }
  function shipBackdrop(g,now) {
    const corners=[[0,0],[vw,0],[0,vh],[vw,vh]].map(p=>tallyView.unproject(...p,-SHIP_DEPTH));
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
    const bounds=[Math.min(...xs)-2,Math.min(...ys)-2,Math.max(...xs)+2,Math.max(...ys)+2];
    // Wrap the drift at the art's period so long sessions stay covered.
    const water=img('g/deep.webp');
    const period=(water.im?.width||TS)/TS*41000;
    shipWater(g,bounds,now%period);
    shipHull(g);
    if(shipArrived())shipDock(g,bounds[1],bounds[3]);
  }
  function shipBulwarkLayers(list) {
    const paint=worldPiece('ship_three'),gateRow=Prologue.gangplank[1];
    function add(from,to,ix,iy,exterior,u,v,endAtGate=false){
      const lower=shipProject(...from),next=shipProject(...to);
      const h=shipGunwaleHeight(from[1]),k=shipGunwaleHeight(to[1]);
      const upper=shipProject(...from,h),top=shipProject(...to,k);
      if(Math.max(upper[0],top[0])<-3||Math.min(upper[0],top[0])>vw+3||
        Math.max(lower[1],next[1])<-3||Math.min(upper[1],top[1])>vh+3)return;
      const lip=shipProject(from[0]+ix,from[1]+iy,h),tip=shipProject(to[0]+ix,to[1]+iy,k);
      // Use the same depth coordinates as a standing actor. The outside of
      // the far rail can then cover a swimmer without covering deck crew.
      const depth=(from[0]+from[1]+to[0]+to[1])*.5;
      list.push([depth,null,g=>{
        const face=[upper,top,next,lower];
        harbourFill(g,face,exterior?'#705039':'#876346');
        if(paint)shipQuad(g,paint,shipRect(u,644,v-u,50),face);
        harbourFill(g,face,exterior?'#2f1d1648':'#36231a25');
        if(exterior){
          const seam=[shipProject(...from,.19),shipProject(...to,.19)];
          harbourFill(g,[...seam,next,lower],'#29466adf');
          harbourLine(g,seam,'#bb9056',.68);
        }
        harbourLine(g,[lower,upper],'#513823a6',1.45);
        if(endAtGate)harbourLine(g,[next,top],'#67462a',1.5);
        harbourFill(g,[upper,top,shipProject(...to,k-.08),shipProject(...from,h-.08)],'#51351ed0');
        harbourFill(g,[upper,top,tip,lip],'#b88450');
        harbourLine(g,[upper,top],'#51361f',1.5);
        harbourLine(g,[lip,tip],'#e1b87a',1);
      }]);
    }
    for(const side of [1,2])for(let i=1;i<SHIP_STATIONS.length;i++){
      const a=SHIP_STATIONS[i-1],b=SHIP_STATIONS[i],out=side===2;
      if(out&&shipArrived()&&a[0]===gateRow)continue;
      const count=Math.ceil(b[0]-a[0]);
      for(let j=0;j<count;j++){
        const at=t=>[a[side]+(b[side]-a[side])*t,a[0]+(b[0]-a[0])*t];
        const from=at(j/count),to=at((j+1)/count);
        add(from,to,out?-.14:.14,0,out,shipStrakeU(from[1]),shipStrakeU(to[1]),
          out&&to[1]===gateRow&&shipArrived());
      }
    }
    for(const [y,left,right] of [SHIP_STATIONS[0],SHIP_STATIONS.at(-1)]){
      const stern=y===SHIP_STATIONS.at(-1)[0],count=Math.ceil(right-left);
      for(let j=0;j<count;j++){
        const a=left+(right-left)*j/count,b=left+(right-left)*(j+1)/count;
        add([a,y],[b,y],0,stern?-.14:.14,stern,540+34*(a-left),540+34*(b-left));
      }
    }
  }
  function shipLayers(list) {
    shipBulwarkLayers(list);
    for (const [i,y] of Prologue.masts.entries()) {
      list.push([9+y+1.35,null,g=>{
        const height=i===1?5.9:4.6, x=9.5, cy=y+.5;
        const base=shipProject(x,cy), top=shipProject(x,cy,height);
        const port=shipProject(x-1.95,cy,height-.62),starboard=shipProject(x+1.95,cy,height-.62);
        const collar=shipRect(x-.3,cy-.29,.60,.58).map(p=>shipProject(...p,.12));
        harbourFill(g,collar,'#725237');
        harbourLine(g,[collar[2],collar[3]],'#b38a51',.75);
        // Running rigging is tied to the rail and the lower shrouds.
        for (const side of [-1,1]) for(const lead of [-.50,.63]) {
          harbourLine(g,[top,shipProject(x+side*2.7,cy+lead,.40)],'#6b523a',.65);
        }
        for(const z of [height-1.56,height-2.38]) {
          const reach=.28+(height-z)*.44;
          harbourLine(g,[shipProject(x-reach,cy+.20,z),shipProject(x+reach,cy+.20,z)],'#856c4b',.6);
        }
        harbourLine(g,[port,starboard],'#49392b',2.55);
        harbourLine(g,[base,top],'#533921',4.7);
        harbourLine(g,[[base[0]+.9,base[1]],[top[0]+.9,top[1]]],'#ba905e',1.3);
        // Lash the furled cloth to the yard at intervals.
        const cloth=[port,shipProject(x-1.43,cy,height-.78),shipProject(x,cy,height-.91),
          shipProject(x+1.43,cy,height-.79),starboard];
        harbourLine(g,cloth,'#aa9272',2.7);
        harbourLine(g,cloth,'#d4c19a',1.45);
        for(const t of [-1.33,-.83,-.25,.36,.98,1.44])
          harbourLine(g,[shipProject(x+t,cy,height-.58),shipProject(x+t,cy,height-.88)],'#7b6248',.58);
      }]);
    }
  }
  function shipOverlay(g) {
    if (map.ship.phase !== 'rescue') return;
    const t=map.ents.find(e=>e.shipPerson==='tamsin');
    if (!t) return;
    const hand=shipProject(t.fx+.25,t.fy+.51,.79);
    const ropeRow=18.52;
    const lead=shipProject(4.97,ropeRow,shipGunwaleHeight(ropeRow)+.04);
    const submerged=map.ship.time<3.7;
    const swimmer=shipProject(P.fx+.5,P.fy+.5,shipHeroElevation()+(submerged?.18:.56));
    const crew=map.ents.find(e=>e.shipPerson==='crew');
    const tail=crew&&shipProject(crew.fx+.4,crew.fy+.24,.62);
    const taut=(a,b,sag)=>{
      g.moveTo(...a);g.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+sag,...b);
    };
    g.save();
    g.beginPath();
    if(tail)taut(tail,hand,4.2);
    taut(hand,lead,1.2);
    taut(lead,swimmer,2.15);
    g.lineCap='round';
    g.lineWidth=1.45;g.strokeStyle='#654f3a';g.stroke();
    g.lineWidth=.77;g.strokeStyle='#d6ba86';g.stroke();
    if(submerged) {
      const time=map.ship.time,center=shipProject(P.fx+.53,P.fy+.5,shipHeroElevation()+.035);
      const r=3.4+Math.sin(time*4)*.57;
      for(const [scale,alpha] of [[1,.68],[1.64,.26]]){
        g.beginPath();g.ellipse(center[0],center[1],r*scale,r*.31*scale,-.09,.17,Math.PI*1.20);
        g.strokeStyle='rgba(193,221,206,'+alpha+')';g.lineWidth=.65;g.stroke();
      }
    }
    g.restore();
  }
