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
  const shipOpening = (x,y) => shipArrived() && Prologue.plank(x,y);
  const shipProject = (x,y,z=0) => tallyView.project(x,y,z);
  function shipEdges() {
    const edges=[];
    for (let y=5;y<30;y++) for (let x=5;x<13;x++) {
      if (!Prologue.hull(x,y)) continue;
      for (const [dx,dy,a,b] of [
        [-1,0,[x,y],[x,y+1]], [1,0,[x+1,y+1],[x+1,y]],
        [0,-1,[x+1,y],[x,y]], [0,1,[x,y+1],[x+1,y]]
      ]) if (!Prologue.hull(x+dx,y+dy)) edges.push({x,y,dx,dy,a,b});
    }
    return edges;
  }
  const SHIP_EDGES = shipEdges();
  function shipSurface(g, material, x,y,w,d,z) {
    const points=[shipProject(x,y,z),shipProject(x+w,y,z),shipProject(x+w,y+d,z),shipProject(x,y+d,z)];
    harbourFill(g,points,'#a57b50');
    if (material) shipQuad(g,material,shipRect(0,0,material.width,material.height),points);
  }
  function shipSide(g,wood,a,b,drop,hull=false) {
    const top=[shipProject(...a),shipProject(...b)];
    const points=[...top,shipProject(...b,-drop),shipProject(...a,-drop)];
    harbourFill(g,points,'#5f3825');
    if (wood) shipQuad(g,wood,shipRect(0,0,wood.width,wood.height),points);
    if (hull) {
      harbourFill(g,points,'#593723b8');
      for (const z of [-.18,-.40,-.62]) {
        harbourLine(g,[shipProject(...a,z),shipProject(...b,z)],'#39261e',1.2);
        harbourLine(g,[shipProject(...a,z-.045),shipProject(...b,z-.045)],'#9b7148',.55);
      }
    }
    harbourLine(g,top,'#4c3020',1.3);
    harbourLine(g,[shipProject(...a,-drop+.14),shipProject(...b,-drop+.14)],'#a97e46',.7);
  }
  function shipBackdrop(g,now) {
    const {project,unproject}=tallyView;
    const corners=[[0,0],[vw,0],[0,vh],[vw,vh]].map(p=>unproject(...p,-SHIP_DEPTH));
    const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
    g.fillStyle='#20536a';g.fillRect(0,0,vw,vh);
    // Low-contrast bands and broken crests lie on the water plane.
    for (let y=Math.floor(Math.min(...ys))-2;y<Math.max(...ys)+2;y++) {
      for (let x=Math.floor(Math.min(...xs))-2;x<Math.max(...xs)+2;x++) {
        const r=((x*137+y*67)**2%991)/991;
        const swell=Math.sin(now/1700+x*.7+y*.43);
        const a=project(x+r*.8,y+r*.7+swell*.11,-SHIP_DEPTH);
        const b=project(x+r*.8+.14+r*.45,y+r*.7+swell*.11,-SHIP_DEPTH);
        harbourLine(g,[a,b],r>.78?'#497987':r>.46?'#316379':'#214c63',r>.78?1:.65);
      }
    }
    const pier=worldPiece('pier'),edge=worldPiece('pier_edge');
    const deck= pier && harbourDeckMaterial(pier);
    for (let y=5;y<30;y++) {
      const row=Array.from({length:8},(_,i)=>i+5).filter(x=>Prologue.hull(x,y));
      shipSurface(g,deck,row[0],y,row.length,1,0);
    }
    for (const {x,y,a,b,dx,dy} of SHIP_EDGES) {
      if ((dx>0||dy>0) && !shipOpening(x+dx,y+dy)) shipSide(g,edge,a,b,SHIP_DEPTH,true);
    }
    if (shipArrived()) {
      for (let y=Math.floor(Math.min(...ys))-1;y<Math.max(...ys)+2;y++) {
        const farEdge=SHIP_SHORE+SHIP_PIER_WIDTH;
        shipSurface(g,pier,SHIP_SHORE,y,SHIP_PIER_WIDTH,1,0);
        shipSide(g,edge,[farEdge,y],[farEdge,y+1],.70);
      }
      const y=Prologue.gangplank[1];
      for (const row of [y-1.65,y+2.65]) {
        const base=project(SHIP_SHORE+.22,row), cap=project(SHIP_SHORE+.22,row,.6);
        harbourLine(g,[base,cap],'#553923',4);
        harbourLine(g,[[base[0]+.8,base[1]],[cap[0]+.8,cap[1]]],'#b38959',1);
        harbourLine(g,[[cap[0]-2,cap[1]+1],[cap[0]+2,cap[1]+1]],'#d0b17c',1.3);
      }
      for (let x=13;x<SHIP_SHORE;x+=.5) shipSurface(g,deck,x,y+.03,Math.min(.5,SHIP_SHORE-x),.94,0);
      for (const side of [.03,.97]) harbourLine(g,[project(13,y+side,.16),project(SHIP_SHORE,y+side,.16)],'#674727',1.8);
    }
  }
  function shipLayers(list) {
    for (const {x,y,dx,dy,a,b} of SHIP_EDGES) {
      if (shipOpening(x+dx,y+dy)) continue;
      list.push([x+y+(dx+dy>0?1.72:.24),null,g=>{
        const cap=[shipProject(...a,.39),shipProject(...b,.39)];
        harbourLine(g,cap,'#503624',2.3);
        harbourLine(g,cap,'#bc9561',.9);
        const post=shipProject((a[0]+b[0])/2,(a[1]+b[1])/2,.39);
        harbourLine(g,[post,shipProject((a[0]+b[0])/2,(a[1]+b[1])/2)],'#765235',1.65);
      }]);
    }
    for (const [i,y] of Prologue.masts.entries()) {
      list.push([9+y+1.35,null,g=>{
        const height=i===1?4.5:3.4, x=9.5, cy=y+.5;
        const base=shipProject(x,cy), top=shipProject(x,cy,height);
        const port=shipProject(x-1.8,cy,height-.32),starboard=shipProject(x+1.8,cy,height-.32);
        harbourFill(g,[port,starboard,shipProject(x+1.54,cy,height-.74),shipProject(x-1.5,cy,height-.74)],'#c6b396');
        for (const t of [-1.1,0,.9]) harbourLine(g,[shipProject(x+t,cy,height-.34),shipProject(x+t,cy,height-.72)],'#9f896a',.55);
        harbourLine(g,[port,starboard],'#735238',1.8);
        harbourLine(g,[base,top],'#5b3821',5);
        harbourLine(g,[[base[0]+1,base[1]],[top[0]+1,top[1]]],'#bd9460',1.3);
        for (const side of [-1,1]) harbourLine(g,[top,shipProject(x+side*2.65,cy+.7,.4)],'#95774f',.65);
      }]);
    }
  }
  function shipOverlay(g) {
    if (map.ship.phase !== 'rescue') return;
    const t=map.ents.find(e=>e.shipPerson==='tamsin');
    if (!t) return;
    const hand=shipProject(t.fx+.24,t.fy+.5,.66);
    const swimmer=shipProject(P.fx+.5,P.fy+.5,shipHeroElevation()+(map.ship.time<3.7?.16:.58));
    harbourLine(g,[hand,[(hand[0]+swimmer[0])/2,(hand[1]+swimmer[1])/2+3],swimmer],'#e2c28b',1.25);
    if (map.ship.time<3.7) {
      const {time}=map.ship, r=.23+Math.sin(time*4)*.05;
      const ring=Array.from({length:13},(_,i)=>{
        const angle=i*Math.PI/6;
        return shipProject(P.fx+.5+r*Math.cos(angle),P.fy+.5+r*Math.sin(angle),shipHeroElevation()+.04);
      });
      harbourLine(g,ring,'#a5ccd0',.85);
    }
  }
