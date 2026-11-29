/* Regional masks and paired travel records for the 25 redesigned floors. */
const DungeonExpeditions = (() => {
  const plans = Object.assign({},
    typeof DungeonPlansMarsh === 'undefined' ? require('./dungeon_plans_marsh.js') : DungeonPlansMarsh,
    typeof DungeonPlansForge === 'undefined' ? require('./dungeon_plans_forge.js') : DungeonPlansForge,
    typeof DungeonPlansHalls === 'undefined' ? require('./dungeon_plans_halls.js') : DungeonPlansHalls);
  const SCALE = 4, DRY = 1, CROSSING = 4;
  const travel = {
    2: [['sluice', 'Culvert gate', 'Pass through the grate'], ['service', 'Wheel-house service door', 'Use the service door'], ['overflow', 'Overflow arch', 'Follow the overflow passage']],
    3: [['crypt', 'Burial mound door', 'Pass through the crypt door'], ['procession', 'Processional stair', 'Take the processional stair'], ['screen', 'Bronze funerary screen', 'Pass through the bronze screen']],
    4: [['roots', 'Split elm mouth', 'Pass through the split roots'], ['trunk', 'Hollow trunk', 'Follow the hollow trunk'], ['throat', 'Wyrm-scored passage', 'Follow the limestone throat']],
    5: [['freight', 'Foundry freight door', 'Use the freight door'], ['lift', 'Chain freight lift', 'Ride the freight lift'], ['hatch', 'Riveted inspection hatch', 'Use the inspection hatch'], ['crucible', 'Crucible lift', 'Ride the crucible lift']],
    6: [['fissure', 'Shale fissure', 'Pass through the fissure'], ['rungs', 'Survey chimney', 'Use the iron rungs'], ['quartz', 'Split quartz arch', 'Take the wet steps'], ['ring', 'Brass-ringed cleft', 'Follow the shale cleft']],
    7: [['snowshed', 'Snow-shed door', 'Pass through the snow shed'], ['winch', 'Bucket stair', 'Take the bucket stair'], ['windbreak', 'Windbreak gate', 'Pass through the windbreak'], ['storm', 'Timber storm door', 'Use the storm door']],
    8: [['bronze', 'Bronze records door', 'Use the records door'], ['records', 'Staff records grille', 'Take the staff stair'], ['permit', 'Wire-glass permit door', 'Pass through the permit door'], ['charter', 'Charter-vault door', 'Use the charter door']]
  };
  const plan = (r, f) => plans[r]?.[f];
  const records = {
    2: ['Lockkeeper’s work list', {work:['bank','status','mark']}, "CREATE TABLE work(bank,status,mark); INSERT INTO work VALUES ('west','closed','Split pole'),('east','ready','Net post'),('east','inspection due','Three notches');", "SELECT mark FROM work WHERE bank='east' AND status='inspection due'", 'Find the east-bank crossing whose inspection is due.', 'Three notches', 'The crossing is marked with three notches. Look for the same mark beside the cache route.'],
    3: ['Burial roll', {burials:['company','grave']}, "CREATE TABLE burials(company,grave); INSERT INTO burials VALUES ('Stag','S1'),('Stag','S2'),('Bear','B1'),('Bear','B2'),('Bear','B3');", 'SELECT company, COUNT(*) FROM burials GROUP BY company', 'Both companies were allotted three graves. Count the recorded graves per company to see which is missing one.', 'Stag', 'The Stag company has two recorded graves. Look for a stag carving by the unmarked grave.'],
    4: ['Runner’s sightings', {sightings:['trail','creature'],markers:['trail','mark']}, "CREATE TABLE sightings(trail,creature); INSERT INTO sightings VALUES (1,'crawler'),(2,'none'),(3,'widow'); CREATE TABLE markers(trail,mark); INSERT INTO markers VALUES (1,'Blue reed'),(2,'Double knot'),(3,'Long thread');", "SELECT mark FROM sightings JOIN markers USING(trail) WHERE creature='none'", 'Join sightings to markers to find the trail with no creatures reported.', 'Double knot', 'A double knot marks the quieter route. Follow the matching thread.'],
    5: ['Damper maintenance ledger', {service:['damper','serviced','mark']}, "CREATE TABLE service(damper,serviced,mark); INSERT INTO service VALUES ('main','200-04-02','Red plate'),('return',NULL,'Copper notch'),('exhaust','200-04-08','White plate');", "SELECT damper, COALESCE(serviced,'unserviced') AS last_service, mark FROM service", 'Show each damper and its mark. Use COALESCE to identify the one with no service date.', 'Copper notch', 'The return damper has no service date. Find the copper notch beside its control.'],
    6: ['Expedition observations', {outward:['peg','mark'],returns:['peg']}, "CREATE TABLE outward(peg,mark); INSERT INTO outward VALUES (1,'Twin quartz'),(2,'Empty lamp hook'),(3,'Square peg'); CREATE TABLE returns(peg); INSERT INTO returns VALUES (1),(3);", 'SELECT mark FROM outward WHERE NOT EXISTS (SELECT 1 FROM returns WHERE returns.peg=outward.peg)', 'Find the outward survey marker with no return reading.', 'Empty lamp hook', 'The survey stopped at an empty lamp hook. Look for it on the dry approach.'],
    7: ['Cistern inspections', {checks:['span','visit','reading']}, "CREATE TABLE checks(span,visit,reading); INSERT INTO checks VALUES ('Bell post',1,4),('Bell post',2,1),('Double-cut post',1,5),('Double-cut post',2,5);", 'SELECT span, reading, LAG(reading) OVER (PARTITION BY span ORDER BY visit) AS previous FROM checks', 'Use LAG to compare visits on each span. Look for the span with two readings of five.', 'Double-cut post', 'The span marked with a double cut has two readings of five. Check its maintenance crossing.'],
    8: ['Split shelf catalogue', {returns:['mark','room'],charters:['mark','room']}, "CREATE TABLE returns(mark,room); INSERT INTO returns VALUES ('Green mark','Reading hall'),('Red mark','Permit desk'); CREATE TABLE charters(mark,room); INSERT INTO charters VALUES ('Red mark','Permit desk'),('Copper diamond','Service shelves');", 'SELECT mark,room FROM returns UNION SELECT mark,room FROM charters', 'Combine both catalogues with UNION to recover the service shelves’ mark.', 'Copper diamond', 'The copper diamond identifies the service shelves. Look for that device in the passage.']
  };
  function recordFor(r) {
    const item=records[r];
    if(!item)return null;
    const [title,cols,script,sql,ask,value,clue]=item;
    return {title,cols,script,value,clue,task:{kind:'read',learningPrepared:true,ask,sql,
      ret:'The record’s rows',tables:Object.keys(cols),kw:['SELECT'],tip:ask}};
  }
  const size = p => [p.map[0].length * SCALE, p.map.length * SCALE];
  const passable = t => t === DRY || t === CROSSING;
  const marker = (p, key) => {
    const y = p.map.findIndex(row => row.includes(key));
    if (y < 0) return undefined;
    return [p.map[y].indexOf(key) * SCALE + 2, y * SCALE + 2];
  };
  function connection(r, index, face) {
    const [style, label, action] = travel[r][index];
    return { pair: 'r' + r + '-opening-' + index, index, style, label, action, face, surface: index === 0 };
  }
  const surface = r => travel[r] ? connection(r, 0, 'front') : null;
  function travelAt(r, f, side, names) {
    const upper = side === 'up', index = upper ? f : f + 1;
    const markerKey = upper ? 'A' : 'B';
    const [x, cy] = marker(plan(r, f), markerKey);
    const portal = connection(r, index, upper ? 'back' : 'front');
    const to = upper ? f - 1 : f + 1;
    const arrival = to < 0 ? null : marker(plan(r, to), upper ? 'B' : 'A');
    const name = to < 0 ? 'Exit to the surface' : portal.label + ' to ' + names[to];
    return { id: 'r' + r + 'f' + f + '-' + side, kind: 'dtravel', x, y: cy - 2,
      r, f, name, room: markerKey, to, arrival, portal };
  }

  function compile(p) {
    const [w,h] = size(p), tiles = new Uint8Array(w*h), cover = [];
    const glyphs = {'#':0, X:0, '~':2, '!':3, '=':CROSSING};
    const known = /^[#.X~!=ABclgvsq1-9y]+$/;
    p.map.forEach((row, my) => {
      if (row.length * SCALE !== w || !known.test(row)) throw Error('Invalid authored dungeon row ' + row);
      [...row].forEach((ch, mx) => {
        const x = mx*SCALE, y = my*SCALE, t = glyphs[ch] ?? DRY;
        for (let dy=0; dy<SCALE; dy++) tiles.fill(t, (y+dy)*w+x, (y+dy)*w+x+SCALE);
        if (ch === 'X') cover.push({x,y,w:SCALE,h:SCALE});
      });
    });
    const rooms = ['A', ...p.stations.map((_,i)=>String(i+1)), 'B','z'].map((id,i) => {
      const [cx,cy] = marker(p,id === 'z' ? 'c' : id);
      const name = id === 'A' ? p.entryName || 'Arrival' : id === 'B' ? p.endName || 'Far landing'
        : id === 'z' ? p.cacheName || 'Cache alcove' : p.stations[i-1];
      return {id,name,cx,cy,x:cx-2,y:cy-2,w:SCALE,h:SCALE,cells:[]};
    });
    const roomIndex = new Int16Array(w*h).fill(-1);
    // Fill named areas across connected dry cells, so labels track the actual floor.
    const pending = rooms.map((room,i)=>{
      const cell=room.cy*w+room.cx;
      roomIndex[cell]=i;
      return cell;
    });
    for (let n=0; n<pending.length; n++) {
      const cell=pending[n], x=cell%w, i=roomIndex[cell];
      rooms[i].cells.push(cell);
      for (const next of [x>0?cell-1:-1,x<w-1?cell+1:-1,cell-w,cell+w]) {
        if (roomIndex[next]!==-1 || !passable(tiles[next])) continue;
        roomIndex[next]=i;
        pending.push(next);
      }
    }
    return {w,h,tiles,cover,rooms,roomIndex,opaque:Uint8Array.from(tiles,t=>+(t===0)),
      revision:4, expedition:p, entry:marker(p,'A'), landingAdded:[]};
  }

  function build(spec, dungeon, templates) {
    const {r,f} = spec, p=plan(r,f), m=compile(p), {rooms,w,tiles,roomIndex}=m;
    const names=dungeon.floors.map(item=>item.name);
    const final=f===names.length-1;
    const entities=[travelAt(r,f,'up',names)];
    if (!final) entities.push(travelAt(r,f,'down',names));
    const taken=new Set([m.entry,marker(p,'B'),...entities.map(e=>[e.x,e.y])].map(([x,y])=>y*w+x));
    const occupied=(x,y)=>taken.has(y*w+x);
    const byKind={dgate:'g',dlever:'v',dsecret:'s',dcache:'c',dlore:'l',keeper:'B'};
    const namesByKind={dgate:p.gateName,dlever:p.leverName,dsecret:p.secretName,dcache:p.cacheName,dlore:p.noteName};
    const add=(e,point,extra={})=>{
      const [x,y]=point;
      taken.add(y*w+x);
      entities.push({...e,x,y,room:rooms[roomIndex[y*w+x]]?.id,...extra});
    };
    const gate=marker(p,'g');
    const corner=(point)=>[point[0]-2,point[1]-2];
    const [gx,gy]=corner(gate);
    const at=(x,y)=>p.map[y]?.[x];
    const openGlyph=ch=>ch!==undefined&&!'#X~!'.includes(ch);
    const eastWest=Number(openGlyph(at(gx/SCALE-1,gy/SCALE)))+Number(openGlyph(at(gx/SCALE+1,gy/SCALE)));
    const northSouth=Number(openGlyph(at(gx/SCALE,gy/SCALE-1)))+Number(openGlyph(at(gx/SCALE,gy/SCALE+1)));
    const gateAxis=eastWest>=northSouth?'vertical':'horizontal';
    const gateCells=Array.from({length:SCALE},(_,i)=>gateAxis==='vertical'?[gate[0],gy+i]:[gx+i,gate[1]]);
    for (const [x,y] of gateCells) taken.add(y*w+x);
    const ordinary=templates.filter(e=>e.kind==='dmon'&&!e.lieutenant);
    const stations=rooms.filter(room=>/^[1-9]$/.test(room.id));
    const reserve=(point)=>{if(point)taken.add(point[1]*w+point[0]);};
    for (const ch of ['g','v','s','c','l','q']) reserve(marker(p,ch));
    const options=(source, allowed)=>allowed.filter(cell=>{
      const x=cell%w,y=Math.floor(cell/w);
      return tiles[cell]===DRY&&!occupied(x,y)&&Math.abs(x-m.entry[0])+Math.abs(y-m.entry[1])>7
        &&!entities.some(e=>e.kind==='dtravel'&&Math.abs(e.x-x)+Math.abs(e.y-y)<4);
    }).sort((a,b)=>dist(a,source)-dist(b,source)||a-b);
    const dist=(cell,[x,y])=>(cell%w-x)**2+(Math.floor(cell/w)-y)**2;
    const choose=(point,room)=>{
      const cell=options(point,room.cells)[0] ?? options(point,stations.flatMap(R=>R.cells))[0];
      if(cell===undefined)throw Error('No safe authored position in '+r+'/'+f);
      return [cell%w,Math.floor(cell/w)];
    };
    const terminal=marker(p,'B'), end=rooms.at(-2);
    const landmark=p.props.find(prop=>prop[2]==='dn_signature');
    const rewardSide=landmark ? Math.sign(terminal[0]-(landmark[0]*SCALE+2))||1 : 1;
    for (const e of templates) {
      if (e.kind==='dtravel'||e.kind==='dmon') continue;
      if(e.kind==='chest'||e.kind==='ltable'){
        const chest=e.kind==='chest';
        add(e,choose([terminal[0]+rewardSide*(chest?5:7),terminal[1]+(chest?-2:3)],end));
        continue;
      }
      const point=byKind[e.kind]&&marker(p,byKind[e.kind]);
      if(!point)continue;
      const extra={name:namesByKind[e.kind]||e.name};
      if(e.kind==='dgate') Object.assign(extra,{cells:gateCells,gateAxis});
      if(e.kind==='dsecret') {extra.cells=[];extra.discoveryOnly=true;extra.text=p.secretText || 'Look for the matching mark beside the cache.';}
      if(marker(p,'q')&&e.kind===(r===5?'dlever':'dsecret'))extra.clueMark=true;
      if(e.kind==='dcache') extra.room='z';
      if(e.kind==='dlore') extra.text=p.note||e.text;
      if(e.kind==='dlever'&&p.leverText)extra.text=p.leverText;
      add(e,point,extra);
    }
    const record=marker(p,'q');
    if(record)add({kind:'dlore',id:'r'+r+'f'+f+'-record',r,f,name:recordFor(r).title,record:r},record);
    const spread=[[-3,0],[3,0],[0,3],[0,-3],[-3,3],[3,-3]];
    ordinary.forEach((e,i)=>{
      const station=stations[i%stations.length], [dx,dy]=spread[Math.floor(i/stations.length)%spread.length];
      add(e,choose([station.cx+dx,station.cy+dy],station),{room:station.id});
    });
    for(const e of templates.filter(e=>e.lieutenant)){
      const station=stations.at(-1);
      add(e,choose([station.cx,station.cy],station),{room:station.id});
    }
    return {...m,entities,theme:dungeon.theme,dungeon:dungeon.name,name:spec.name,r,f};
  }
  return {plan,size,build,surface,recordFor};
})();
if(typeof module!=='undefined')module.exports=DungeonExpeditions;
