  // Atlas indices 20–27 are regional trade workstations. Frame and floor
  // selections are independent so the same work can happen in a different room.
  const regionalTrade = [0,9,20,21,22,23,24,25,26];
  const regionalInteriorsByUse = {
    bank: [['desk','cabinet','vault','bench'],'chart','runner'],
    casino: [['settle','chest'],'painting',null],
    civic: [['trade','bench','cabinet','reader','mapChest'],'chart','runner'],
    palace: [['dais','publicBench','publicBench','publicBench','publicBench',
      'council','reader','mapChest','archive'],'painting','runner'],
    guild: [['trade','desk','bench','cabinet','mapChest'],'chart','runner'],
    tavern: [['dining','hearth','settle'],'painting','rug'],
    inn: [['dining','hearth','settle','tea'],'painting','runner'],
    work: [['trade','cargo','bench','chest'],'chart',null],
    shop: [['cabinet','trade','chest'],'chart',null],
    healer: [['cabinet','settle','desk','chest'],'painting','rug'],
    dojo: [['bench','cabinet','gear','chest'],'chart',null],
    stable: [['cargo','bench','gear','chest'],'chart',null],
    cartographer: [['chartTable','cabinet'],'chart','rug'],
    architect: [['trade','cabinet'],'chart','runner'],
    temple: [['bench','cabinet','bench','reader'],'painting','runner'],
    warehouse: [['cargo','desk','cabinet','cargo','bench'],'chart',null],
    house: [['bed','chest'],'painting','rug'],
    cottage: [['chest','settle'],'painting',null],
  };
  const regionalUpperByUse = {
    tavern: [['bed','chest','tea'],'painting','rug'],
    healer: [['cabinet','bench','chest'],'painting','runner'],
    bank: [['vaultStack','reader','archive','vault','mapChest'],'chart','runner'],
    dojo: [['cabinet','desk','bench'],'chart','runner'],
    casino: [['settle','cabinet'],'painting','runner'],
  };
  const regionalCivicUpper = [null,null,
    [['trade','cargo','bench','trade','chest'],'chart',null],
    [['trade','desk','archive','cargo','mapChest'],'chart','runner'],
    [['bed','chest','bench','bed','gear'],'painting','rug'],
    [['trade','vault','desk','trade','vaultStack'],'chart',null],
    [['reader','archive','archive','archive','reader','cart','mapChest'],'chart','runner'],
    [['trade','gear','mapChest','reader','hearth','gear','bench'],'chart','rug'],
    [['reader','archive','vault','mapChest','archive','desk'],'chart','runner'],
  ];
  const regionalHomeDesigns = [
    [['chest','tea'],'painting','rug'], [['settle','cabinet'],'chart',null],
    [['bed','chest'],'painting','runner'], [['tea','bench'],'painting',null],
    [['cabinet','chest'],'chart','rug'], [['settle','hearth'],'painting',null],
    [['bed','bench'],'painting',null], [['trade','chest'],'chart',null],
  ];
  const regionalCityShops = {
    Stationer: [['desk','cabinet'],'chart','runner'],
    'Print shop': [['bookbinder','cabinet'],'chart',null],
    'Dye merchant': [['cargo','trade'],'painting',null],
    'Linen shop': [['trade','chest'],'painting','runner'],
    Bookbinder: [['bookbinder','cabinet'],'painting',null],
    'Map seller': [['chartTable','cabinet'],'chart','runner'],
    'Aldermoot Map Room': [['chartTable','cabinet','desk'],'chart','rug'],
  };
  // Image index, horizontal painted scale in tiles, visible height in
  // metres, width and depth of physical furniture in tiles.
  const regionalInteriorPieces = {
    desk:[12,1.35,1.24,.82,.72], cabinet:[19,.85,1.62,.77,.47],
    trade:[0,1.34,1.28,.85,.74], bookbinder:[27,1.34,1.28,.85,.74],
    dining:[10,1.46,1.21,.86,.78], tea:[13,1.14,1.07,.82,.77],
    chartTable:[8,1.43,1.30,.88,.79], bed:[14,1.24,1.66,.82,.89],
    bench:[11,1.13,.97,.85,.56], settle:[11,1.13,1.02,.85,.56],
    chest:[15,.69,.72,.63,.53], cargo:[18,1.02,1.05,.85,.68],
    vault:[17,1.08,.95,.82,.63], hearth:[5,1.0,1.40,.88,.70],
    dais:[36,3.02,2.78,2.56,1.15], council:[37,2.55,1.66,1.86,.94],
    publicBench:[11,1.93,.70,1.86,.60],
    reader:[38,1.83,1.38,1.65,.86], mapChest:[39,1.09,1.08,.85,.68],
    gear:[40,1.10,1.56,.76,.65], vaultStack:[41,1.48,1.10,.91,.82],
    archive:[42,1.02,1.40,.83,.56], cart:[43,.87,1.08,.64,.55],
  };

  // These reference points describe where the intentional clusters belong.
  // The fitter can slide a piece within the same room to keep a route clear.
  const regionalFeatureAnchors = {
    'civic-6:1': [[4,2],[2.5,.13],[3.5,.13],[7.5,.13],[6,10],[7,3],[2,9]],
    'civic-7:1': [[5,8],[1,3],[7,8],[4,8],null,[6,10],[3,7]],
    'bank-3:-1': [[3,1],[3,3],[5,1],[7,4],[8,3]],
    'building-8-313-143:0': [[15,8],[12,10],[19,10],[12,12],[19,12],
      [25,6],[26,4],[27,10],[26,2]],
  };

  function regionalInteriorDesign(b, venue) {
    if (venue) return regionalUpperByUse[venue.type] || regionalCivicUpper[b.r];
    if (regionalCityShops[b.name]) return regionalCityShops[b.name];
    if (b.name === 'City Workshop') {
      const crafts = ['bookbinder','trade','desk','cargo','chartTable','cabinet'];
      return [[crafts[Math.floor(hash(b.x,b.y,73)*crafts.length)],'chest'],'chart',null];
    }
    if (b.slot === 'house'||b.slot === 'cottage') return regionalHomeDesigns[Math.floor(hash(b.x,b.y,41)*regionalHomeDesigns.length)];
    return regionalInteriorsByUse[b.cartographer?'cartographer':b.slot] || regionalInteriorsByUse.shop;
  }

  function regionalInteriorPiece(key, b) {
    const [art, width, height, span, depth] = regionalInteriorPieces[key];
    const image=key==='trade'?regionalTrade[b.r]:key==='cabinet'&&[3,4,6].includes(b.r)?42:art;
    return {key, art:image, width, height, span, depth};
  }

  function fitRegionalInterior(m, b, room=b, venue=null) {
    if (b.r===1 || !b.enter || b.home || b.measured || room.interiorDressing) return;
    const [uses,frame,rug] = regionalInteriorDesign(b,venue);
    const {w,h} = room;
    const cell=(x,y)=>(room.y+y)*m.w+room.x+x;
    const forbidden=new Set((room.furniture||[]).map(f=>cell(Math.floor(f.x),Math.floor(f.y))));
    for(const p of m.reserved||[]) forbidden.add(p);
    const starts = venue ? [m.entry] : room.plan.doors.map(d=>[d.inside.x,d.inside.y]);
    const floor=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&room.plan.tiles[y*w+x]===Buildings.FLOOR;
    const open=(x,y)=>floor(x,y)&&!m.solid[cell(x,y)]&&!m.occ.has(cell(x,y));
    const step=(x,y,nx,ny)=>venue ?
      (!room.foundation||LandmarkFootprints.footClear(room.foundation,x,y,nx,ny,Movement.radius,true)) :
      landmarkStepClear(m,b.x+x,b.y+y,b.x+nx,b.y+ny);
    function reach(start) {
      const work=[start], seen=new Set([cell(...start)]);
      for(const [x,y] of work)for(const [dx,dy] of chartSteps){
        const nx=x+dx,ny=y+dy,i=cell(nx,ny);
        if(seen.has(i)||!open(nx,ny)||!step(x,y,nx,ny))continue;
        seen.add(i);work.push([nx,ny]);
      }
      return seen;
    }
    const staff=venue ? m.ents.map(e=>[e.x-b.x,e.y-b.y]) : [];
    if(!venue)for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(floor(x,y)&&m.occ.get(cell(x,y))?.solid)staff.push([x,y]);
    }
    const approaches=(seen,[x,y])=>chartSteps.some(([dx,dy])=>seen.has(cell(x+dx,y+dy))&&step(x+dx,y+dy,x,y));
    const roof=regionalShape(room), lots=[];
    const archivePilot=b.plan.id==='civic-6'&&venue?.floor===1;
    const tavernPilot=b.r===4&&b.slot==='tavern'&&!venue;
    const isPilot=archivePilot||tavernPilot;
    const opaqueBays=archivePilot?roof.bays.filter(bay=>!bay.front&&!bay.door&&!bay.passage):[];
    function addArchiveCase(piece,target,caseStock){
      const id='wall-bookcase',seen=starts.map(reach);
      const candidates=opaqueBays.map(wall=>{
        const inward=wall.normal.map(value=>-value);
        const face=p=>p.map((value,i)=>value+.13*inward[i]);
        const pose=BW_FURNISHINGS.againstWall(id,face(wall.a),face(wall.b),inward,target||[4,1]);
        if(!pose||lots.some(p=>Math.hypot(p.x-pose.x,p.y-pose.y)<.97))return null;
        const profile=BW_FURNISHINGS.footprint(id,pose);
        // Use the wall strip itself so the new case consumes no walking cell.
        if(profile.some(([x,y])=>open(Math.floor(x),Math.floor(y))))return null;
        const access=[.44,.77,1.08,1.38].map(d=>cell(Math.floor(pose.x+d*inward[0]),Math.floor(pose.y+d*inward[1])));
        const approach=access.find(i=>seen.some(route=>route.has(i)));
        return approach==null?null:{...piece,...pose,wall,approach,cells:[],furnishingId:id,caseStock};
      }).filter(Boolean);
      const [x,y]=target||[4,1];
      candidates.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
      if(candidates.length)lots.push(candidates[0]);
    }
    const seed=Math.floor(hash(b.x,b.y,(venue?.floor||0)+915)*0x1000000);
    const anchors=regionalFeatureAnchors[b.plan.id+':'+(venue?.floor||0)];
    const residence=b.slot==='house'||b.slot==='cottage';
    const roomWide=w*h>=85 || ['tavern','inn'].includes(b.slot)&&w*h>=48;
    const tight=w<6||h<5;
    const requested=residence&&!tight&&w*h>=48 ?
      [...new Set([...uses,seed%3===0?'reader':'tea','chest','bench'])] : uses;
    const limit=anchors?requested.length:tight?1:roomWide||residence&&w*h>=48?5:venue?.floor<0?4:3;
    for(const [ordinal,key] of requested.entries()) {
      if(ordinal>=limit)break;
      if(key==='hearth'||b.slot==='palace'&&!venue&&key==='archive')continue;
      const piece=regionalInteriorPiece(key,b);
      const target=anchors?.[ordinal];
      if(archivePilot&&key==='archive'){
        addArchiveCase(piece,target,['folios','books','scrolls'][ordinal-1]);
        continue;
      }
      const furnishingId=archivePilot&&key==='reader'?'reading-table':
        tavernPilot&&key==='dining'?'dining-table':null;
      if(furnishingId){
        const [[left],[right]]=BW_FURNISHINGS.get(furnishingId).outline;
        piece.span=right-left;
      }
      const across=Math.ceil(piece.span),along=Math.ceil(piece.depth);
      const fixed=target&&b.slot==='palace'&&(key==='dais'||key==='publicBench');
      const before=starts.map(reach), access=before.map(seen=>staff.filter(at=>approaches(seen,at)));
      const choices=[];
      for(let y=1;y+along<h;y++)for(let x=1;x+across<w;x++){
        if(fixed&&(x!==target[0]||y!==target[1]))continue;
        const cells=[];
        for(let yy=y;yy<y+along;yy++)for(let xx=x;xx<x+across;xx++)cells.push([xx,yy,cell(xx,yy)]);
        if(cells.some(([xx,yy,i])=>!open(xx,yy)||forbidden.has(i)||!before.some(seen=>seen.has(i))||
          m.doorApproaches?.has(i)||m.venueStairs?.has(i)||m.venueGroundLandings?.has(i)||
          starts.some(([sx,sy])=>sx===xx&&sy===yy)||
          b.slot==='palace'&&xx>=15&&xx<=17&&yy>=(key==='dais'?10:8)||
          roof.partitions.some(p=>p.x===xx&&p.y===yy)))continue;
        const cx=x+across*.5,cy=y+along*.5;
        // The visible volume needs floor underneath it. Narrow upper
        // galleries, voids and the backs of partitions do not support a
        // sprite that is wider than its focus tile.
        const pad=piece.width>1.2?.10:.035;
        const outline=roof.points;
        if(outline&&[-1,1].some(dx=>[-1,1].some(dy=>!LandmarkFootprints.contains(outline,
          cx+dx*(piece.span/2+pad),cy+dy*(piece.depth/2+pad)))))continue;
        const clearance=key==='archive'||key==='cabinet'||key==='gear'?.22:.12;
        if(roof.partitions.some(p=>Math.abs(cx-p.x-.5)<piece.span/2+.365+clearance&&
          Math.abs(cy-p.y-.5)<piece.depth/2+.365+clearance))continue;
        const wideFace=key==='archive'||key==='cabinet'||key==='gear';
        const wall=wideFace&&roof.bays.some(s=>!s.front&&!s.door&&s.normal[1]<-.94&&
          cx>=Math.min(s.a[0],s.b[0])-.1&&cx<=Math.max(s.a[0],s.b[0])+.1&&cy-s.a[1]<2);
        const edge=Math.min(x,w-across-x,y,h-along-y);
        const priority=target ? Math.hypot(x-target[0],y-target[1])*2.7 :
          ['dining','tea','chartTable','reader'].includes(key)?Math.abs(edge-2)*.8:edge;
        const neighbor=lots.length?Math.min(...lots.map(f=>Math.hypot(f.x-cx,f.y-cy))):0;
        const clustering=ordinal?Math.abs(neighbor-2.05)*.6:0;
        choices.push({cx,cy,cells,score:priority+clustering+hash(x,y,seed+ordinal*31)*.9-(wall?.7:0)});
      }
      choices.sort((a,c)=>a.score-c.score);
      for(const {cx,cy,cells} of choices){
        const indices=cells.map(row=>row[2]);
        for(const i of indices)m.solid[i]=1;
        const after=starts.map(reach);
        const approach=cells.flatMap(([x,y])=>chartSteps
          .filter(([dx,dy])=>step(x+dx,y+dy,x,y))
          .map(([dx,dy])=>cell(x+dx,y+dy))).find(k=>after.some(seen=>seen.has(k)));
        if(approach!=null&&after.every((seen,n)=>seen.size===before[n].size-indices.filter(i=>before[n].has(i)).length&&
          access[n].every(at=>approaches(seen,at))&&lots.every(p=>!before[n].has(p.approach)||seen.has(p.approach)))){
          const copying=archivePilot&&key==='reader'&&ordinal===4;
          lots.push({...piece,x:cx,y:cy+.035,approach,cell:indices[0],cells:indices,furnishingId,copying});
          break;
        }
        for(const i of indices)m.solid[i]=0;
      }
    }
    if(uses.includes('hearth')){
      // A wall hearth may occupy the shallow perimeter strip that is
      // already solid. Its firebox opens to the interior aisle.
      for(const bay of roof.bays){
        if(bay.front||bay.door||bay.passage||bay.normal[1]>-.94||bay.length<.84)continue;
        const [x,y]=regionalMix(bay.a,bay.b,.5), back=y+.38;
        if(floor(Math.floor(x),Math.floor(back))&&!m.solid[cell(Math.floor(x),Math.floor(back))])continue;
        if(!floor(Math.floor(x),Math.floor(back+.77)))continue;
        const hearth=regionalInteriorPiece('hearth',b);
        lots.push({...hearth,x,y:back,wall:bay});
        break;
      }
    }
    if(b.slot==='palace'&&!venue){
      const shelves=roof.bays.filter(s=>!s.door&&s.normal[1]<-.94&&s.a[1]<1&&s.length>=.98)
        .map(wall=>({wall,at:regionalMix(wall.a,wall.b,.5)}))
        .filter(({at:[x,y]})=>x>=23&&mapSolidAtPerimeter(x,y)&&floor(Math.floor(x),Math.floor(y+1.2)))
        .sort((a,b)=>Math.abs(a.at[0]-27.5)-Math.abs(b.at[0]-27.5))[0];
      if(shelves)lots.push({...regionalInteriorPiece('archive',b),x:shelves.at[0],y:shelves.at[1]+.65,
        span:Math.min(1.34,shelves.wall.length-.1),depth:.46,wall:shelves.wall,wallFormat:'document case'});
    }
    function mapSolidAtPerimeter(x,y){
      return !floor(Math.floor(x),Math.floor(y+.44))||!!m.solid[cell(Math.floor(x),Math.floor(y+.44))];
    }

    // Compact houses often have no spare blocking cell. Dress their existing
    // pieces in place and use the wall for the focal artwork.
    const existing=(room.furniture||[]).find(f=>/(?:_shelf|_bed|_chest|_hearth|_ltable|_cupboard|_rtable)$/.test(f.p)||
      /Guest bed|Chest|shelves|Drafting desk/.test(f.fit?.[0]||''));
    let replacement=null, wallStorage=null;
    if(existing&&(tight||!lots.length)){
      const form=existing.fit?.[0]||existing.p;
      const key=/bed/i.test(form)?'bed':/_hearth/.test(form)?'hearth':
        /shelf|shelves|cupboard/.test(form)?'cabinet':/chest/i.test(form)?'chest':'desk';
      const piece=regionalInteriorPiece(key,b);
      const capacity=existing.fit?.[1]||piece.span;
      replacement={source:existing,...piece,width:Math.min(piece.width,capacity*1.46),x:existing.x,y:existing.y-.25};
    }else if(!lots.length){
      // The smallest cottage has no free furniture square. Shelving hangs
      // on its own wall bay and leaves the interior walking mask intact.
      wallStorage=roof.bays.find(s=>!s.front&&!s.door&&!s.passage&&s.length>=.74);
    }
    const center=lots.find(p=>/dais|reader|dining|tea|desk|bed|chartTable/.test(p.key))||replacement||lots[0];
    const carpets=[];
    const supportsCarpet=(x,y,w,h)=>{
      const well=m.galleryWell;
      for(let yy=Math.floor(y);yy<Math.ceil(y+h);yy++)for(let xx=Math.floor(x);xx<Math.ceil(x+w);xx++){
        const i=cell(xx,yy);
        if(!floor(xx,yy)||roof.partitions.some(p=>p.x===xx&&p.y===yy)||
          well&&xx>=well.x&&xx<well.x+well.w&&yy>=well.y&&yy<well.y+well.h||
          m.venueStairs?.has(i)||starts.some(([sx,sy])=>sx===xx&&sy===yy))return false;
      }
      return true;
    };
    const cover=(at,w,h)=>{
      if(!at)return;
      for(const offset of [.6,1.15,0,-.7]){
        const x=at.x-w/2,y=at.y-h/2+offset;
        if(!supportsCarpet(x,y,w,h)||carpets.some(q=>Math.abs(q.x-x)<(q.w+w)*.4&&Math.abs(q.y-y)<(q.h+h)*.4))continue;
        carpets.push({x,y,w,h});
        break;
      }
    };
    if(rug&&isPilot){
      if(tavernPilot){
        const table=room.furniture?.find(f=>f.p==='f4_ltable');
        if(table){
          cover({x:table.x+.5,y:table.y-.75},1.86,2.6);
          if(!carpets.length)cover({x:table.x+.5,y:table.y-.75},1.86,1.8);
        }
      }
      for(const p of lots.filter(p=>p.key==='reader'&&p.furnishingId)){
        const count=carpets.length;
        cover(p,3.05,2.6);
        if(carpets.length===count)cover(p,2.25,1.8);
      }
    }else if(rug){
      if(anchors){
        // The palace already has a correctly projected ceremonial runner.
        // Keep its audience floor unified and dress only the clerk group.
        if(b.slot!=='palace')cover(center,1.85,rug==='runner'?2.45:1.55);
        const secondary=lots.filter(p=>p!==center&&['reader','council','trade','bench'].includes(p.key));
        for(const p of secondary.slice(0,b.slot==='palace'?1:2))cover(p,1.45,1.18);
      }else cover(center,rug==='runner'?1.36:1.55,rug==='runner'?1.9:1.04);
    }
    const seats=new Set();
    if(venue){
      for(const e of m.ents)if(e.venueSeated)seats.add((e.y-b.y)*w+e.x-b.x);
    }else for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(m.occ.get(cell(x,y))?.venueSeated)seats.add(y*w+x);
    }
    const chairLayouts=new Map();
    const tables=(room.furniture||[]).filter(f=>f.p==='venue_poker'||f.p==='venue_blackjack'||f.p==='venue_wheel');
    for(const chair of room.furniture||[]){
      if(chair.p!=='venue_seat'||!tables.length)continue;
      const x=chair.x,y=chair.y-.38;
      const nearest=tables.reduce((best,t)=>Math.hypot(t.x-x,t.y-.68-y)<Math.hypot(best.x-x,best.y-.68-y)?t:best);
      const dx=nearest.x-x,dy=nearest.y-.68-y,distance=Math.hypot(dx,dy);
      const tuck=venue?.type==='casino'&&distance ? Math.min(.30,distance*.12)/distance : 0;
      chairLayouts.set(chair,{x:x+dx*tuck,y:y+dy*tuck,heading:NpcAppearance.direction(dx,dy)});
    }
    room.interiorDressing={
      frame, rugKind:rug, carpets, focal:center, pieces:lots, replacement,
      seed, uses:requested, seats, chairLayouts, wallStorage, archivePilot, tavernPilot,
    };
  }
