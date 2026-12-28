/* Live content retains the original catalog. This compiler supplies physical
   placement, fixtures and reciprocal landings for the new floor addresses. */
const DungeonDiagonal = (() => {
  const plans = typeof DungeonDiagonalPlans === 'undefined'
    ? require('./dungeon_diagonal_plans') : DungeonDiagonalPlans;
  const revision = 6, radius = .16, thickness = .30;
  const directions = [[0,1],[1,0],[0,-1],[-1,0]];
  const wallDirections = [[0,-1],[0,1],[-1,0],[1,0]];
  const footprints = typeof LandmarkFootprints==='undefined'?require('./landmark_footprints'):LandmarkFootprints;
  // Fixture art is anchored at its front foot. Offsets locate the solid base
  // relative to that anchor, in tiles, and leave the rope, roots and ice apron open.
  const fixtureBases = [
    [.02,-.38,.42,.42], [-.28,-.28,.60,.60], [-.18,-.18,.42,.42], null,
    [-.43,.01,.64,.56], [-.27,-.27,.60,.60], [-.29,-.23,.29,.29], [-.26,-.23,.58,.52],
  ];
  const rectangles=new WeakSet();
  function fixtureBase(region,x,y){
    const base=fixtureBases[region-1];
    if(!base)return {x,y};
    const [dx,dy,w,h]=base,left=x+dx-w/2,top=y+dy-h/2;
    const points=[[left,top],[left+w,top],[left+w,top+h],[left,top+h]];
    rectangles.add(points);
    return {x,y,points,edges:points.map((a,i)=>({a,b:points[(i+1)%points.length]}))};
  }
  function fixtureClear(layout,x,y,nx,ny,clearance=radius){
    if(!layout?.fixtures?.length)return true;
    const left=Math.min(x,nx)-clearance,right=Math.max(x,nx)+clearance;
    const top=Math.min(y,ny)-clearance,bottom=Math.max(y,ny)+clearance;
    for(const fixture of layout.fixtures){
      const p=fixture.points;
      if(!p)continue;
      // Only the rectangles built above have known opposite corners.
      if(rectangles.has(p)&&(right<p[0][0]||left>p[2][0]||bottom<p[0][1]||top>p[2][1]))continue;
      if(!footprints.clear(fixture,x,y,nx,ny,clearance)||footprints.contains(p,nx,ny))return false;
    }
    return true;
  }
  const dry = code => code === 1 || code === 4;
  const terrain = {'#':0,' ':0,X:0,K:0,'~':2,'!':3,'=':4};
  const at = (m,x,y) => y < 0 || x < 0 || x >= m.w || y >= m.h ? 0 : m.tiles[y*m.w+x];

  function ledge(m,x,y,dx,dy) {
    const next=at(m,x+dx,y+dy);
    if(!dry(at(m,x,y))||next!==2&&next!==3)return null;
    const ax=x+dx,ay=y+dy,bx=ax+dy,by=ay+dx;
    const rise=m.ledgeDepth,reach=Math.ceil(rise/Math.sqrt(1.5));
    const tops=[];
    // Inverse projection of a vertical drop advances equally along both
    // world axes. A nearer path or deck owns the pixel at its walking plane.
    for(let ty=ay;ty<by+reach;ty++)for(let tx=ax;tx<bx+reach;tx++){
      if(dry(at(m,tx,ty))||tx<m.w&&ty<m.h&&m.glyphs[ty*m.w+tx]==='K')
        tops.push([[tx,ty],[tx+1,ty],[tx+1,ty+1],[tx,ty+1]]);
    }
    return {face:[[ax,ay,0],[bx,by,0],[bx,by,-rise],[ax,ay,-rise]],tops};
  }

  function clipLedge(ctx,project,{face,tops}) {
    const append=points=>{
      const [first,...rest]=points.map(point=>project(...point));
      ctx.moveTo(...first);
      for(const point of rest)ctx.lineTo(...point);
      ctx.closePath();
    };
    // The first clip limits the even-odd subtraction to the real fascia.
    // The nearer diamonds are disjoint except at shared boundary lines.
    ctx.beginPath();append(face);ctx.clip();
    if(tops.length){
      const points=face.map(p=>project(...p)),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const left=Math.min(...xs),top=Math.min(...ys);
      ctx.beginPath();ctx.rect(left-1,top-1,Math.max(...xs)-left+2,Math.max(...ys)-top+2);
      for(const diamond of tops)append(diamond);
      ctx.clip('evenodd');
    }
  }

  const floorId = (r,f) => 'r'+r+'f'+f;
  const expansionPlan = (r,f) => plans.expansion?.[r+':'+f];
  const revisionFor = r => [0,1,2,3].every(f=>expansionPlan(r,f)) ? revision+1 : revision;
  const ledgeDepthFor = r => r===7?1.45:r===5?.98:r===6?.62:.52;

  function districtFind(r,district) {
    const find=district.find;
    if(!find)return null;
    return {id:'hunt-'+r+'-'+district.id,name:find.name,slot:'relic',
      kind:'keepsake',rarity:'rare',region:r,tier:8,rate:find.rate};
  }
  const districtFinds=()=>Object.entries(plans.expansion||{}).flatMap(([key,plan])=>
    plan.districts.filter(d=>d.find).map(d=>districtFind(Number(key.split(':')[0]),d)));
  function measureExpansion(r,f,plan) {
    const {w,h,purpose,districts,entries,detailSites}=plan;
    const [_,height,drop]=plans[r-1][f];
    const bay=2, tiles=new Uint8Array(w*h), glyphs=new Array(w*h).fill(' ');
    const marks={}, cover=[];
    function stamp(glyph,[x,y,width,height]) {
      if(x<1||y<1||x+width>=w||y+height>=h)
        throw Error('Dungeon shape outside its boundary '+floorId(r,f)+' '+glyph+' '+[x,y,width,height]);
      for(let yy=y;yy<y+height;yy++)for(let xx=x;xx<x+width;xx++){
        tiles[yy*w+xx]=terrain[glyph]??1;
        glyphs[yy*w+xx]=glyph;
      }
      if(glyph==='X'||glyph==='K')cover.push({x,y,w:width,h:height,landmark:glyph==='K'});
    }
    for(const [glyph,shapes] of Object.entries(plan.shapes))
      for(const shape of shapes)stamp(glyph,shape);
    for(const [key,value] of Object.entries(plan.marks)){
      marks[key]=Array.isArray(value[0])?value:[value];
      for(const [x,y] of marks[key]){
        if('ABgh'.includes(key))stamp(key,[x,y,bay,bay]);
        else if(!dry(tiles[y*w+x]))throw Error('Dungeon stop off dry ground '+floorId(r,f)+' '+key+' '+[x,y]);
      }
    }
    marks.K=cover.filter(c=>c.landmark).map(c=>[c.x,c.y]);
    const fixtures=(marks.k||[]).map(([x,y])=>fixtureBase(r,x,y));
    return {r,f,id:floorId(r,f),purpose,height,drop,thickness,ledgeDepth:ledgeDepthFor(r),
      bay,w,h,tiles,glyphs,marks,cover,fixtures,districts,entries,detailSites};
  }

  function measure(r,f) {
    const expansion=expansionPlan(r,f);
    if(expansion)return measureExpansion(r,f,expansion);
    const [purpose,height,drop,source] = plans[r-1][f];
    const bay=[4,5,6,7].includes(r)||r===3&&f>0?3:2;
    const rows = source.trimEnd().split('\n').slice(1).map(row=>row.slice(3));
    const w = (Math.max(...rows.map(row=>row.length))+2)*bay, h = (rows.length+2)*bay;
    const tiles = new Uint8Array(w*h), glyphs = new Array(w*h).fill(' '), marks = {}, cover=[];
    rows.forEach((row,my)=>Array.from(row,(glyph,mx)=>{
      const x=(mx+1)*bay,y=(my+1)*bay,code=terrain[glyph]??1;
      for(let dy=0;dy<bay;dy++)for(let dx=0;dx<bay;dx++){
        tiles[(y+dy)*w+x+dx]=code;
        glyphs[(y+dy)*w+x+dx]=glyph;
      }
      if(/[XK]/.test(glyph))cover.push({x,y,w:bay,h:bay,landmark:glyph==='K'});
      if(/[ABgvshclqKk1-9]/.test(glyph))(marks[glyph] ||= []).push([x,y]);
    }));
    const ledgeDepth=ledgeDepthFor(r);
    const center=(bay-1)/2;
    const fixtures=(marks.k||[]).map(([x,y])=>fixtureBase(r,x+center,y+center));
    return {r,f,id:floorId(r,f),purpose,height,drop,thickness,ledgeDepth,bay,w,h,tiles,glyphs,marks,cover,rows,fixtures};
  }

  function stairs(m,which) {
    const [x,y]=m.marks[which][0];
    const candidates=directions.map(([dx,dy])=>{
      const mouth=[x+(dx>0?m.bay-1:0),y+(dy>0?m.bay-1:0)];
      const center=[mouth[0]+(dy?.5:0),mouth[1]+(dx?.5:0)];
      const landing=[center[0]+dx,center[1]+dy];
      const side=[-dy,dx];
      const available=point=>clearDisc(point,(xx,yy)=>!dry(at(m,xx,yy)));
      const samples=[-.6,0,.6].flatMap(offset=>[.45,1].map(step=>
        [center[0]+dx*step+side[0]*offset,center[1]+dy*step+side[1]*offset]));
      const back=at(m,mouth[0]-m.bay*dx,mouth[1]-m.bay*dy);
      const opening=[mouth[0]-(dx>0?1:0),mouth[1]-(dy>0?1:0),2,2];
      return {mouth,center,landing,side,opening,inward:[dx,dy],score:back===0?4:0,clear:samples.every(available)};
    }).filter(item=>item.clear).sort((a,b)=>b.score-a.score);
    const {mouth,center,landing,side,inward,opening}=candidates[0]||{};
    if(!mouth)throw Error('No stair approach '+m.r+'/'+m.f+'/'+which);
    return {mouth,center,landing,side,inward,opening,span:1.52,run:2,openingFar:-1.49,openingNear:.48,uphill:which==='A'?inward.map(v=>-v):inward,z:which==='A'?m.drop:0};
  }

  function flightCrossing(stair, from, to) {
    const [dx,dy]=stair.inward, [sx,sy]=stair.side, [x,y]=stair.center;
    const depth=([xx,yy])=>(xx-x)*dx+(yy-y)*dy;
    const d=depth(from), next=depth(to);
    if(d<=.45||next>.45)return null;
    const t=(d-.45)/(d-next);
    const offset=(from[0]+(to[0]-from[0])*t-x)*sx+(from[1]+(to[1]-from[1])*t-y)*sy;
    return Math.abs(offset)<=stair.span/2-radius+1e-8 ? offset : null;
  }

  // Local routes can reach a stair landing but do not cross its threshold.
  function sameFloorStep(flights, from, to) {
    return flights.every(flight=>flightCrossing(flight,from,to)===null);
  }

  function arrival(stair, offset=0) {
    return stair.landing.map((v,i)=>v+offset*stair.side[i]);
  }

  function flightClear(stair,from,to) {
    const [dx,dy]=stair.inward,[sx,sy]=stair.side,[x,y]=stair.center;
    const local=([xx,yy])=>[(xx-x)*dx+(yy-y)*dy,(xx-x)*sx+(yy-y)*sy];
    const [d,u]=local(to),[prior,v]=local(from), half=stair.span/2;
    const intersects=d<.45+radius&&d>stair.openingFar-radius&&Math.abs(u)<half+radius;
    if(!intersects)return true;
    // The side and rear cheek walls stop feet outside the usable flight.
    // Walking back to the landing stays available during a reversed step.
    return prior>=.45&&Math.abs(v)<=half-radius+1e-8&&Math.abs(u)<=half-radius+1e-8;
  }

  function clearDisc(point, blocked) {
    const [x,y]=point;
    for(let row=Math.round(y-radius);row<=Math.round(y+radius);row++)
      for(let col=Math.round(x-radius);col<=Math.round(x+radius);col++){
        if(blocked(col,row)&&Math.hypot(Math.max(Math.abs(x-col)-.5,0),Math.max(Math.abs(y-row)-.5,0))<radius)return false;
      }
    return true;
  }

  function gateCells(m,key) {
    return m.marks[key].flatMap(([x,y])=>Array.from({length:m.bay*m.bay},(_,i)=>
      [x+Math.floor(i/m.bay),y+i%m.bay]));
  }

  function descentApron(m,flight,walls) {
    const [cx,cy]=flight.center.map(v=>v+.5),[dx,dy]=flight.inward,[sx,sy]=flight.side;
    const halfSpan=flight.span/2;
    const aperture=[-halfSpan,halfSpan].flatMap(side=>[flight.openingFar,flight.openingNear].map(depth=>
      [cx+side*sx+depth*dx,cy+side*sy+depth*dy]));
    const widths=aperture.map(([x,y])=>x-y), depths=aperture.map(([x,y])=>x+y);
    const left=Math.min(...widths),right=Math.max(...widths);
    const near=Math.max(...depths),far=Math.min(...depths);
    for(let y=Math.max(1,Math.floor(cy)-5);y<Math.min(m.h-1,cy+6);y++){
      for(let x=Math.max(1,Math.floor(cx)-5);x<Math.min(m.w-1,cx+6);x++){
        if(at(m,x,y)!==0||m.glyphs[y*m.w+x]==='K')continue;
        // Only camera-facing edges can obscure the cut from the landing.
        for(const [side,[nx,ny]] of wallDirections.entries()){
          if(nx+ny!==-1||!dry(at(m,x+nx,y+ny)))continue;
          const midX=x+(ny?.5:0),midY=y+(nx?.5:0);
          const u=midX-midY,d=midX+midY;
          if(u+.5>left&&u-.5<right&&d>=far&&d<=near+3.25){
            const key=(y*m.w+x)*4+side;
            if(!walls.has(key))walls.set(key,'rim');
          }
        }
      }
    }
  }

  function rehouse(old) {
    const {r,f}=old, m=measure(r,f), {w,h,tiles,marks}=m;
    const up=stairs(m,'A'), down=f<3?stairs(m,'B'):null, entry=up.landing.map(Math.round);
    const stairWalls=new Map();
    for(const [flight,mode] of [[up,'lintel'],[down,'rim']]){
      if(!flight)continue;
      const [x,y,ww,hh]=flight.opening,[ix,iy]=flight.inward;
      for(let yy=y;yy<y+hh;yy++)for(let xx=x;xx<x+ww;xx++)
        for(const [side,[dx,dy]] of wallDirections.entries()){
          const wx=xx-dx,wy=yy-dy;
          if(at(m,wx,wy)!==0)continue;
          if(mode==='rim'||dx===ix&&dy===iy)stairWalls.set((wy*w+wx)*4+side,mode);
        }
    }
    if(down)descentApron(m,down,stairWalls);
    const legacySecret=old.entities.find(e=>e.kind==='dsecret');
    const gate=gateCells(m,'g'), secret=legacySecret.cells?.length?gateCells(m,'h'):[];
    const axis=cells=>{
      const [x,y]=cells[0], open=(dx,dy)=>Number(dry(at(m,x+dx,y+dy)));
      return open(-1,0)+open(m.bay,0)>=open(0,-1)+open(0,m.bay)?'vertical':'horizontal';
    };
    const goals={dgate:gate[0],dlever:marks.v[0],dsecret:marks.s[0],dcache:marks.c[0],dlore:marks.l[0],
      keeper:marks.T?.[0]||marks.B[0],chest:marks.T?.[0]||marks.B[0],ltable:marks.N?.[0]||marks.T?.[0]||marks.B[0]};
    const taken = new Set(), index=([x,y])=>y*w+x, dryCells=[];
    const openingCells = new Set();
    for(const stair of [up,down].filter(Boolean)){
      const [x,y,ww,hh]=stair.opening;
      for(let dy=0;dy<hh;dy++)for(let dx=0;dx<ww;dx++)openingCells.add(index([x+dx,y+dy]));
      for(const offset of [-.60,0,.60])openingCells.add(index(arrival(stair,offset).map(Math.round)));
    }
    for(const cell of [...gate,...secret])taken.add(index(cell));
    for(let j=0;j<tiles.length;j++)if(dry(tiles[j]))dryCells.push([j%w,Math.floor(j/w)]);
    const dist=([x,y],[xx,yy])=>(x-xx)**2+(y-yy)**2;
    const nearest=(target,filter=()=>true,prefer)=>{
      const [tx,ty]=target;
      const available=(x,y,point)=>{
        const i=y*w+x;
        return !openingCells.has(i)&&!taken.has(i)&&fixtureClear(m,x,y,x,y)&&filter(point);
      };
      // A clear, unweighted, exact anchor has no competitor. Preserve the
      // original row order for ties whenever the anchor needs a fallback.
      if(!prefer&&Number.isInteger(tx)&&Number.isInteger(ty)&&dry(at(m,tx,ty))&&available(tx,ty,target))return target;
      let best=null,cost=Infinity;
      for(const point of dryCells){
        const x=point[0],y=point[1],base=(x-tx)**2+(y-ty)**2;
        if(base>=cost)continue; // Crowd and exposure penalties are nonnegative.
        const score=prefer?base+prefer(point):base;
        if(score>=cost||!available(x,y,point))continue;
        best=point;cost=score;
      }
      if(!best)throw Error('No clear position '+r+'/'+f+' '+target);
      return best;
    };
    const stations=m.districts?.map(d=>d.anchor)||Object.entries(marks).filter(([key])=>/^\d$/.test(key)).flatMap(([,points])=>points);
    const last=marks.B[0], starter=r===1&&f===0;
    const huntingRooms=new Set(old.entities.filter(e=>e.huntPocket).map(e=>e.room));
    const terminalId=old.expedition?'B':old.route?.at(-1);
    const catalogRooms=m.districts?old.rooms.filter(room=>['A','z',terminalId].includes(room.id)):old.rooms;
    const rooms=catalogRooms.map(({id,name},i)=>{
      const terminal=id===terminalId;
      const target=id==='A'?m.marks.A[0]:id==='z'?m.marks.c[0]:terminal?last:
        stations[Math.min(stations.length-1,Math.floor((i-1)*stations.length/Math.max(1,old.rooms.length-3)))]||stations[0];
      const [cx,cy]=nearest(id==='A'?entry:target);
      return {id,name,cx,cy,cells:[],hunt:huntingRooms.has(id)};
    });
    for(const district of m.districts||[]){
      const [cx,cy]=nearest(district.anchor);
      rooms.push({id:district.id,name:district.name,cx,cy,cells:[],hunt:true});
    }
    const centers=new Set();
    for(const room of rooms){
      const [cx,cy]=nearest([room.cx,room.cy],point=>!centers.has(index(point)));
      room.cx=cx;room.cy=cy;centers.add(index([cx,cy]));
    }
    const roomIndex = new Int16Array(w*h).fill(-1);
    for(const point of dryCells){
      let chosen=-1,best=Infinity;
      for(let i=0;i<rooms.length;i++){
        const room=rooms[i],score=(point[0]-room.cx)**2+(point[1]-room.cy)**2;
        if(score<best){chosen=i;best=score;}
      }
      const j=index(point);roomIndex[j]=chosen;rooms[chosen].cells.push(j);
    }
    if(starter)for(const point of dryCells.filter(point=>dist(point,entry)<=23)){
      const j=index(point),from=rooms[roomIndex[j]];
      if(from===rooms[0]||point[0]===from.cx&&point[1]===from.cy)continue;
      from.cells.splice(from.cells.indexOf(j),1);rooms[0].cells.push(j);roomIndex[j]=0;
    }
    for(const room of rooms){
      const xs=room.cells.map(i=>i%w),ys=room.cells.map(i=>Math.floor(i/w));
      room.x=Math.min(...xs);room.y=Math.min(...ys);
      room.w=Math.max(...xs)-room.x+1;room.h=Math.max(...ys)-room.y+1;
    }
    const entities=[];
    const peaceful=[goals.dlever,goals.dsecret,goals.dlore,...[up,down].filter(Boolean).map(e=>e.landing)];
    function exposure(point,stop){
      const radius=25-dist(point,stop);
      if(radius<=0)return 0;
      const [x,y]=point,[xx,yy]=stop,n=Math.ceil(Math.hypot(x-xx,y-yy)*2);
      for(let i=1;i<n;i++)if(!at(m,Math.round(x+(xx-x)*i/n),Math.round(y+(yy-y)*i/n)))return 0;
      return radius*4;
    }
    const ordinary=old.entities.filter(e=>e.kind==='dmon'&&!e.tutorial&&!e.lieutenant&&!e.mastery);
    const staged=old.entities.filter(e=>!m.districts||!ordinary.includes(e));
    for(const source of staged){
      const e={...source}; let point;
      if(e.kind==='dtravel'){
        const stair=e.to<f?up:down;
        e.flight=stair;point=stair.mouth;
        delete e.support;
        if(e.to>=0){
          e.destinationFlight=stairs(measure(r,e.to),e.to<f?'B':'A');
          e.arrival=arrival(e.destinationFlight);
        }
      }else if(e.kind==='dgate'){point=gate[0];e.cells=gate;e.gateAxis=axis(gate);}
      else if(e.kind==='dsecret'){
        point=nearest(goals.dsecret);e.cells=secret;
        if(secret.length)e.gateAxis=axis(secret);
      }
      else if(e.tutorial){
        point=nearest([entry[0]+1,entry[1]+1],p=>roomIndex[index(p)]===0);
      }else if(e.lieutenant&&marks.L||e.mastery&&marks.M){
        point=nearest(marks[e.mastery?'M':'L'][0]);
      }else if(e.kind==='dmon'){
        const room=rooms.find(R=>R.id===e.room);
        const center=room?[room.cx,room.cy]:stations[0];
        const sequence=entities.filter(n=>n.kind==='dmon'&&n.room===e.room).length;
        const offsets=[[0,0],[-2,1],[2,1],[0,2],[3,-2]];
        const [dx,dy]=offsets[sequence%offsets.length];
        const minDistance=r===1&&f===0?64:24;
        const combat=entities.filter(n=>['dmon','keeper'].includes(n.kind)&&!n.tutorial).map(n=>[n.x,n.y]);
        const target=[center[0]+dx,center[1]+dy];
        point=nearest(target,p=>dist(p,entry)>minDistance,p=>{
          const crowd=combat.reduce((penalty,n)=>penalty+Math.max(0,10-dist(p,n))*9,0);
          return crowd+peaceful.reduce((penalty,n)=>penalty+exposure(p,n),0);
        });
      }else{
        const target=e.record?marks.q?.[0]:e.docket?marks.q?.[0]:goals[e.kind];
        // Separate the story contact from the stair label and its activation strip.
        const terminal=e.kind==='ltable'&&down;
        point=nearest(target||stations[0],p=>dist(p,entry)>3&&(!terminal||dist(p,down.center)>=16));
      }
      [e.x,e.y]=point;
      if(e.kind!=='dtravel')taken.add(index(point));
      if(e.kind==='dcache'&&!e.tutorial)e.room='z';
      entities.push(e);
    }
    if(m.districts){
      const available=ordinary.slice();
      for(const district of m.districts){
        for(const [pack,members] of district.packs.entries()){
          for(const [member,[species,x,y]] of members.entries()){
            const existing=available.findIndex(e=>e.species===species);
            const [prior]=existing<0?[]:available.splice(existing,1);
            const id=prior?.id||m.id+'-hunt-'+district.id+'-'+(pack+1)+'-'+(member+1);
            const point=[x,y], cell=index(point);
            if(taken.has(cell)||openingCells.has(cell)||!dry(at(m,x,y))||!fixtureClear(m,x,y,x,y))
              throw Error('Blocked dungeon spawn '+id+' '+point);
            taken.add(cell);
            entities.push({...prior,id,r,f,x,y,kind:'dmon',species,room:prior?.room||old.route?.[1]||'1',
              huntDistrict:district.id,pack:pack+1,territoryRange:1,
              ...(district.find?.species===species&&{districtFind:districtFind(r,district)})});
          }
        }
      }
      if(available.length)throw Error('Missing legacy dungeon encounters '+available.map(e=>e.id).join(', '));
    }
    if(m.entries){
      const cache=entities.find(e=>e.kind==='dcache'&&!e.tutorial);
      const features=[
        [m.entries.cache,'salvage','dcache','Salvage chest',0],
        [m.entries.locked,'locked-salvage','dcache','Locked salvage chest',(f+1)*20],
        [m.entries.refuge,'return','dreturn','Town return pad',0],
      ];
      for(const [point,key,kind,name,difficulty] of features){
        const [x,y]=point, cell=index(point), id=m.id+'-'+key;
        if(kind==='dcache'&&cache.x===x&&cache.y===y&&!difficulty){
          cache.repeatable=id;
          continue;
        }
        if(taken.has(cell)||openingCells.has(cell)||!dry(at(m,x,y))||!fixtureClear(m,x,y,x,y))
          throw Error('Blocked dungeon feature '+id+' '+point);
        taken.add(cell);
        entities.push({x,y,r,f,id,kind,name,difficulty,...(kind==='dcache'&&{repeatable:id})});
      }
    }
    const ledges=new Map();
    for(const [x,y] of dryCells){
      const horizontal=ledge(m,x,y,1,0),vertical=ledge(m,x,y,0,1);
      if(horizontal)ledges.set((y*w+x)*2,horizontal);
      if(vertical)ledges.set((y*w+x)*2+1,vertical);
    }
    return {...old,...m,diagonal:true,entry,up,down,flights:[up,down].filter(Boolean),entities,rooms,roomIndex,revision:revisionFor(r),stairWalls,ledges,
      opaque:Uint8Array.from(tiles,t=>+(t===0))};
  }

  return {revision,revisionFor,floorId,districtFinds,measure,stairs,flightCrossing,sameFloorStep,arrival,flightClear,clearDisc,fixtureClear,clipLedge,rehouse};
})();
if (typeof module !== 'undefined') module.exports = DungeonDiagonal;
