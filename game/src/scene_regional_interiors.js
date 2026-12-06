  // Atlas indices 20–27 are regional trade workstations. Frame and floor
  // selections are independent so the same work can happen in a different room.
  const regionalTrade = [0,9,20,21,22,23,24,25,26];
  const regionalInteriorsByUse = {
    bank: [['desk','cabinet'],'chart','runner'],
    casino: [['settle','chest'],'painting',null],
    civic: [['trade','bench','cabinet'],'chart','runner'],
    palace: [['desk','cabinet','bench'],'painting','runner'],
    guild: [['trade','desk','bench'],'chart','runner'],
    tavern: [['dining','hearth','settle'],'painting','rug'],
    inn: [['dining','hearth','settle','tea'],'painting','runner'],
    work: [['trade','cargo'],'chart',null],
    shop: [['cabinet','trade'],'chart',null],
    healer: [['cabinet','settle'],'painting','rug'],
    dojo: [['bench','cabinet'],'chart',null],
    stable: [['cargo','bench'],'chart',null],
    cartographer: [['chartTable','cabinet'],'chart','rug'],
    architect: [['trade','cabinet'],'chart','runner'],
    temple: [['bench','cabinet'],'painting','runner'],
    warehouse: [['cargo','desk','cabinet'],'chart',null],
    house: [['bed','chest'],'painting','rug'],
    cottage: [['chest','settle'],'painting',null],
  };
  const regionalUpperByUse = {
    tavern: [['bed','chest','tea'],'painting','rug'],
    healer: [['cabinet','bench','chest'],'painting','runner'],
    bank: [['cabinet','vault','desk'],'chart','runner'],
    dojo: [['cabinet','desk','bench'],'chart','runner'],
    casino: [['settle','cabinet'],'painting','runner'],
  };
  const regionalCivicUpper = [null,null,
    [['trade','cargo','bench'],'chart',null],
    [['trade','desk','cabinet'],'chart','runner'],
    [['bed','chest','bench'],'painting','rug'],
    [['trade','vault','desk'],'chart',null],
    [['cabinet','desk','bench'],'chart','runner'],
    [['trade','hearth','desk'],'chart','rug'],
    [['desk','cabinet','vault'],'chart','runner'],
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
    const image=key==='trade'?regionalTrade[b.r]:key==='cabinet'&&[3,4,6].includes(b.r)?4:art;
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
    const seed=Math.floor(hash(b.x,b.y,(venue?.floor||0)+915)*0x1000000);
    const roomWide=w*h>=95 || ['tavern','inn'].includes(b.slot)&&w*h>=48;
    const tight=w<6||h<5;
    for(const [ordinal,key] of uses.entries()) {
      if(ordinal>=(tight?1:roomWide?3:2))break;
      const piece=regionalInteriorPiece(key,b);
      const before=starts.map(reach), access=before.map(seen=>staff.filter(at=>approaches(seen,at)));
      const choices=[];
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
        const i=cell(x,y);
        if(!open(x,y)||forbidden.has(i)||!before.some(seen=>seen.has(i))||
          m.doorApproaches?.has(i)||m.venueStairs?.has(i)||m.venueGroundLandings?.has(i)||
          starts.some(([sx,sy])=>sx===x&&sy===y)||
          roof.partitions.some(p=>p.x===x&&p.y===y))continue;
        // Work surfaces sit near the longest interior wall, while shared
        // tables can take an open corner if there is a working approach.
        const edge=Math.min(x,w-1-x,y,h-1-y);
        if (key==='hearth')continue;
        const priority=['dining','tea','chartTable'].includes(key) ? Math.abs(edge-2)*.8 : edge*1.5;
        const neighbor=lots.length ? Math.min(...lots.map(f=>Math.hypot(f.x-x-.5,f.y-y-.52))) : 0;
        const clustering=ordinal ? Math.abs(neighbor-1.9)*.48 : 0;
        choices.push({x,y,i,score:priority+clustering+hash(x,y,seed+ordinal*31)*1.7});
      }
      choices.sort((a,c)=>a.score-c.score);
      for(const {x,y,i} of choices){
        m.solid[i]=1;
        const after=starts.map(reach);
        if(after.every((seen,n)=>seen.size===before[n].size-Number(before[n].has(i))&&
          access[n].every(at=>approaches(seen,at))&&lots.every(p=>!before[n].has(p.approach)||seen.has(p.approach)))){
          const approach=chartSteps.map(([dx,dy])=>cell(x+dx,y+dy)).find(k=>after.some(seen=>seen.has(k)));
          lots.push({...piece,x:x+.5,y:y+.52,approach,cell:i});
          break;
        }
        m.solid[i]=0;
      }
    }
    if(uses.includes('hearth')){
      // A wall hearth may occupy the shallow perimeter strip that is
      // already solid. Its firebox opens to the interior aisle.
      for(const bay of roof.bays){
        if(bay.front||bay.door||bay.normal[1]>-.94||bay.length<.84)continue;
        const [x,y]=regionalMix(bay.a,bay.b,.5), back=y+.38;
        if(floor(Math.floor(x),Math.floor(back))&&!m.solid[cell(Math.floor(x),Math.floor(back))])continue;
        if(!floor(Math.floor(x),Math.floor(back+.77)))continue;
        const hearth=regionalInteriorPiece('hearth',b);
        lots.push({...hearth,x,y:back,wall:bay});
        break;
      }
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
      wallStorage=roof.bays.find(s=>!s.front&&!s.door&&s.length>=.74);
    }
    const center=lots.find(p=>/dining|tea|desk|bed|chartTable/.test(p.key))||replacement;
    const seats=new Set();
    if(venue){
      for(const e of m.ents)if(e.venueSeated)seats.add((e.y-b.y)*w+e.x-b.x);
    }else for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(m.occ.get(cell(x,y))?.venueSeated)seats.add(y*w+x);
    }
    room.interiorDressing={
      frame, rug:rug&&(center||lots[0]), rugKind:rug, pieces:lots, replacement,
      seed, uses, seats, wallStorage,
    };
  }
