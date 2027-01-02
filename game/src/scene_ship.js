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
    m.paint='fleet/marigold.webp';
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Prologue.deck(x, y, phase === 'arrival')) { m.solid[y * w + x] = 0; m.t[y * w + x] = 6; }
    for (const y of Prologue.masts) m.t[y*w+9]=6;
    const settled = Prologue.toolsAvailable({phase});
    addEnt(m, { kind: 'folk', shipPerson: 'tamsin', solid: 0, name: 'Tamsin', sub: 'Deckhand, the Marigold', x: settled ? (pos&&pos[0]===10&&pos[1]===18?11:10) : 6, y: 18, r, pt: AD && AD.faces.fisher });
    addEnt(m, { kind: 'folk', shipPerson: 'captain', name: 'Bram Tull', sub: 'Captain of the Marigold', x: 10, y: 28, r, pt: AD && AD.story.captain });
    addEnt(m, { kind: 'folk', shipPerson: 'crew', name: 'Deckhand', sub: 'Crew of the Marigold', x: 6, y: 20, r });
    for (const [x,y,item] of [[6,14,'Bread'],[12,22,'Healing Potion'],[6,25,'Rope']]) addEnt(m, { kind: 'shipcargo', name: item, sub: 'Cargo', cargo: item, x, y, r, ax:x===12?-.48:0, ok: 'pi_crates', objectScale: .7 });
    m.entry = pos && Prologue.deck(...pos, phase === 'arrival') ? pos : Prologue.entry;
    return m;
  }
  function enterShip(owner, phase, pos) {
    if (map && map.ship && map.ship.owner === owner) { shipStage(phase); return; }
    worldPiece('pier');
    worldPiece('pier_edge');
    img('fleet/marigold.webp',true,false);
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
  const marigoldHullDimensions=()=>({
    length:SHIP_STATIONS.at(-1)[0]-SHIP_STATIONS[0][0],
    beam:Math.max(...SHIP_STATIONS.map(([,left,right])=>right-left))
  });
  const shipGunwaleHeight=y=>.88+.16*Math.max(0,1-(y-SHIP_STATIONS[0][0])/5,1-(SHIP_STATIONS.at(-1)[0]-y)/3);
  function shipGroundPlane(g,x,y,z,scale,across) {
    const a=shipProject(x,y,z),u=shipProject(x+1,y,z),v=shipProject(x,y+1,z);
    const [h,w]=across?[v,u]:[u,v];
    g.transform((h[0]-a[0])/scale,(h[1]-a[1])/scale,(w[0]-a[0])/scale,(w[1]-a[1])/scale,...a);
  }
  function shipBoards(g,points,kind) {
    const planks=worldPiece('pier');
    g.save();
    harbourFill(g,points,kind==='pier'?'#73523a':'#98744e');
    if(planks){
      const paint=kind==='pier'?planks:harbourDeckMaterial(planks);
      // The walkable deck's long axis is local y. Use the same painted grain
      // and tile scale as the harbour view of the Marigold.
      const a=shipProject(0,0),u=shipProject(0,3.3),v=shipProject(2.4,0);
      g.clip();
      g.transform((u[0]-a[0])/paint.width,(u[1]-a[1])/paint.width,
        (v[0]-a[0])/paint.height,(v[1]-a[1])/paint.height,...a);
      g.fillStyle=g.createPattern(paint,'repeat');
      g.fillRect(-6*paint.width,-6*paint.height,24*paint.width,24*paint.height);
    }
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
  function marigoldDeck() {
    const art=img(map.paint,false,false);
    if(!art.ok)return null;
    const paint=vesselPaint.ship_three;
    const [x,y]=shipProject(9.5,SHIP_STATIONS[0][0]);
    const rect=vesselBounds(paint,{...marigoldHullDimensions(),deck:0});
    rect.left+=x;rect.top+=y;
    return {art:art.im,rect,crop:paint.crop};
  }
  function shipHull(g) {
    const deck=marigoldDeck();
    if(!deck)return;
    const {art,rect:{left,top,width,height}}=deck;
    g.drawImage(art,left,top,width,height);
  }
  function shipDock(g,top,bottom) {
    const x=SHIP_SHORE,edge=x+SHIP_PIER_WIDTH,y=Prologue.gangplank[1];
    shipBoards(g,shipRect(x,top,SHIP_PIER_WIDTH,bottom-top).map(p=>shipProject(...p)),'pier');
    const wood=worldPiece('pier_edge');
    for(let start=Math.floor(top/2.4)*2.4;start<bottom;start+=2.4){
      const end=start+2.4;
      const face=[shipProject(edge,start),shipProject(edge,end),shipProject(edge,end,-.70),shipProject(edge,start,-.70)];
      harbourFill(g,face,'#6e5140');
      if(wood)shipQuad(g,wood,shipRect(0,0,wood.width,wood.height),face);
    }
    for(const z of [-.12,-.31,-.63])
      harbourLine(g,[shipProject(edge,top,z),shipProject(edge,bottom,z)],z===-.12?'#b0946b':'#513c2f',1.1);
    for(let row=Math.ceil(top/2.4)*2.4;row<bottom;row+=2.4){
      const foot=shipProject(edge+.10,row,-.82),cap=shipProject(edge+.10,row,.14);
      harbourLine(g,[foot,cap],'#544032',3.2);
      harbourLine(g,[[foot[0]+.55,foot[1]],[cap[0]+.55,cap[1]]],'#937953',.7);
    }
    // The first span overlaps the open gate inside the painted gunwale.
    const from=12.04;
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
  // Crops trace the same three spars, masts, and rails as the base.
  // The swimmer starts outside the far rail and comes over it in the rescue.
  const marigoldMasts=[
    [[440,315],[438,172],[345,212],[334,191],[440,140],[438,86],[555,85],[553,120],[461,165],[460,314]],
    [[787,486],[785,311],[692,349],[684,326],[781,277],[784,245],[805,245],[807,278],[892,232],[904,259],[805,305],[809,486]],
    [[1086,636],[1084,505],[1001,545],[990,523],[1083,475],[1083,442],[1103,438],[1105,470],[1188,428],[1196,458],[1107,502],[1106,634]]
  ];
  const marigoldFar=[[706,220],[1160,390],[1160,501],[706,287]];
  const marigoldNear=[[145,118],[187,191],[241,230],[262,273],[367,376],[1139,767],
    [1170,767],[1456,628],[1456,842],[145,842]];
  const marigoldGate=[
    [...marigoldNear.slice(0,5),[647,516],[562,569],[145,569]],
    [[708,545],...marigoldNear.slice(5,-1),[630,842],[630,596]]
  ];
  function shipLayers(list) {
    const deck=marigoldDeck();
    if(!deck)return;
    const {art,rect,crop}=deck;
    for(const [i,y] of Prologue.masts.entries())
      deckForeground(list,9+y+1.35,art,rect,crop,marigoldMasts[i]);
    if(map.ship.phase==='rescue')deckForeground(list,23.4,art,rect,crop,marigoldFar);
    if(shipArrived()){
      for(const rail of marigoldGate)deckForeground(list,46,art,rect,crop,rail);
    }else deckForeground(list,46,art,rect,crop,marigoldNear);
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
