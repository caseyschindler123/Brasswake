  /* Permanent expedition readings share the scene's ordinary foot and reach rules. */
  function placePilgrimageSites(m, reachable) {
    const contacts = m.pilgrimageSites = new Map();
    const index = (x,y) => y*m.w+x;
    const open = (x,y,r) => x>0 && x<m.w-1 && y>0 && y<m.h-1 &&
      (!r || m.reg[index(x,y)]===r) && reachable[index(x,y)] && !m.pilgrimageSiteCells?.has(index(x,y)) && !m.solid[index(x,y)] &&
      !m.occ.has(index(x,y)) && ![4,9].includes(m.t[index(x,y)]) &&
      !m.props.some(prop => prop.x===x && prop.y===y);
    const unavailable = (x,y) => contacts.size && [...contacts.values()].some(entity => entity.x===x && entity.y===y);
    function available(anchor, r, radius, options = {}) {
      const [x,y]=anchor;
      for(let ring=0;ring<=radius;ring++)for(let dy=-ring;dy<=ring;dy++)for(let dx=-ring;dx<=ring;dx++){
        if(Math.max(Math.abs(dx),Math.abs(dy))!==ring)continue;
        if(open(x+dx,y+dy,r) && !unavailable(x+dx,y+dy) && options.accept?.(x+dx,y+dy)!==false)
          return [x+dx,y+dy];
      }
      return null;
    }
    function contact(id, pos, r, name, sub, ok, extras = {}) {
      if(!pos)return;
      const [x,y]=pos;
      m.keep[index(x,y)]=1;
      const entity=addEnt(m,{id,x,y,r,kind:'pilgrimage-site',name,sub,ok,solid:0,...extras});
      contacts.set(id,entity);
    }

    const shrine=m.sites.find(site=>site.id==='p5-shrine' && site.pk==='shrine');
    const building=shrine && m.blds.find(item=>item.r===shrine.r && item.slot==='shrine' &&
      shrine.x>=item.x && shrine.x<item.x+item.w && shrine.y===item.y+item.h-1);
    if(building) {
      const center=Math.floor(building.x+building.w/2);
      const rear=available([center,building.y-1],shrine.r,2,{
        accept:(x,y)=>y<building.y && x>=building.x-1 && x<=building.x+building.w &&
          open(x,y-1,shrine.r),
      });
      if(rear) {
        const landing=[rear[0],rear[1]-1];
        m.keep[index(...landing)]=1;
        contact('pw-site-hinge',rear,shrine.r,'Rear bench','Look closer','bench',
          {landing,source:'f11',faces:'rear-wall',siteId:shrine.id});
      }
    }

    const archive=m.kellArchive?.terrace;
    if(archive){
      const beam=available([archive[0]+1,archive[1]],6,3);
      contact('pw-site-beam',beam,6,'Carved beam','Copy the shelter beam','pi_sign',{source:'f02-copy'});
      const page=available([archive[0]-1,archive[1]],6,3);
      contact('pw-site-archive',page,6,'Archive bench','Look at the loose page','bench',{source:'f04-copy'});
    }

    const board=m.ents.find(entity=>entity.r===4 && entity.kind==='board');
    const at=board?[board.x+1,board.y]:TOWN[4];
    const tracing=available(at,4,5,{accept:(x,y)=>m.townPublic[index(x,y)]===4});
    contact('pw-site-orders',tracing,4,'Training noticeboard','Read the copies','board',
      {sources:['f05-copy','f07-copy']});
  }

  function pilgrimageSite(id, requireReach = true) {
    if(!world || map!==world || P?.venueFloor || P?.venueSteps)return null;
    const entity=world.pilgrimageSites?.get(id);
    if(!entity || !visibleTarget(entity))return null;
    if(requireReach && !Number.isFinite(interactionDistance(entity)))return null;
    if(requireReach && entity.faces==='rear-wall' && P.fy>entity.fy+.45)return null;
    return entity;
  }

  function pilgrimageReturn(id) {
    const site=world?.pilgrimageSites?.get(id);
    if(!site?.landing)return null;
    const [x,y]=site.landing;
    const index=y*world.w+x;
    if(world.solid[index] || world.occ.has(index) || [4,9].includes(world.t[index]))return null;
    return [x,y];
  }

  // Fit once on the completed surface. No public waypoint or travel edge.
  function placePilgrimagePortal(m, reachable) {
    const shrine=m.sites.find(s=>s.id==='p5-shrine');
    const [cx,cy]=shrine?[shrine.x,shrine.y]:TOWN[5];
    const occupied=new Set([...m.props,...m.ents].map(e=>e.y*m.w+e.x));
    const savedHomes=host.pilgrimageHomes?.();
    const homes=Array.isArray(savedHomes)?savedHomes:[];
    const free=(x,y)=>{
      const i=y*m.w+x;
      return wildSurfaceGround(m,5,x,y,reachable) && !m.keep[i] && !m.occ.has(i) &&
        !m.pilgrimageCells.has(i) && !m.rockAudit?.rangeCells?.has(i) &&
        !m.campSpawnCells?.has(i) && !m.fixedCampCells?.has(i) && !occupied.has(i);
    };
    const fit=(x,y)=>{
      if (!free(x,y) || homes.some(h=>h && x>=h.x-3 && y>=h.y-3 && x<=h.x+h.w+2 && y<=h.y+h.h+2)) return false;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++) {
        if (!free(x+dx,y+dy) || !landmarkStepClear(m,x,y,x+dx,y+dy) ||
            !landmarkStepClear(m,x+dx,y+dy,x,y))return false;
      }
      return true;
    };
    for(let ring=0;ring<=Math.max(m.w,m.h);ring++){
      const probe=(dx,dy)=>{
        const x=cx+19+dx, y=cy-17+dy;
        if (!fit(x,y))return false;
        for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++)m.keep[(y+j)*m.w+x+i]=1;
        const entity=addEnt(m,{kind:'pilgrimage-site',id:'pw-portal',portal:true,x,y,r:5,
          name:'The arch',sub:'Look closer',solid:0});
        m.pilgrimageSites.set(entity.id,entity);
        m.pilgrimagePortal=entity;
        return true;
      };
      for(let k=-ring;k<=ring;k++)if(probe(k,-ring)||probe(k,ring)||probe(-ring,k)||probe(ring,k))return;
    }
  }

  function stepPilgrimagePortal(fromX,fromY) {
    const e=map===world && world.pilgrimagePortal;
    if (!e || P.venueFloor || P.venueSteps || P.swim || P.boatId || pilgrimageBout || pilgrimageWatch) return false;
    const inside=(x,y)=>Math.abs(x-e.x)<.5 && Math.abs(y-e.y)<.5;
    return !inside(fromX,fromY) && inside(P.fx,P.fy) && host.portal?.(e);
  }

  let pilgrimageArch;
  function pilgrimagePortalArt() {
    if(pilgrimageArch)return pilgrimageArch;
    const c=mk(54,62), g=c.getContext('2d');
    const oval=(x,y,w,h,fill)=>{
      g.fillStyle=fill;g.beginPath();g.ellipse(x,y,w,h,0,0,2*Math.PI);g.fill();
    };
    oval(27,55,24,6,'#161b21a8');
    oval(27,31,21,28,'#373937');
    oval(27,29,20,27,'#776c52');
    oval(27,30,17,25,'#191b21');
    const haze=g.createRadialGradient(27,31,4,27,31,24);
    haze.addColorStop(0,'#07151b');haze.addColorStop(.74,'#19434b');haze.addColorStop(1,'#d89946');
    oval(27,30,15,23,haze);
    g.strokeStyle='#e7af5b';g.lineWidth=1;
    g.beginPath();g.ellipse(27,30,15,23,0,0,Math.PI*2);g.stroke();
    for(let i=0;i<16;i++) {
      const t=i*Math.PI/8;
      oval(27+18*Math.cos(t),30+26*Math.sin(t),i%4?1:2,i%4?1:2,i%4?'#c0ac7a':'#fff3b4');
    }
    g.beginPath();g.moveTo(27,21);g.quadraticCurveTo(28,29,34,30);
    g.quadraticCurveTo(28,31,27,39);g.quadraticCurveTo(26,31,20,30);
    g.quadraticCurveTo(26,29,27,21);g.stroke();
    return pilgrimageArch={c,ax:27,ay:55};
  }
