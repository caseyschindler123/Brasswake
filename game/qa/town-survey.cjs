'use strict';
// Run in a registered checkout with qa/temporary.cjs, against a managed build.
// No personal data, saved worlds or remote services. Each run opens a fresh context.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {enter}=require('./journey/player.cjs');
const {serve,dist}=require('./site.cjs');

function inspectTownSites(){
  const debug=Scene.debug(), m=debug.world;
  const at=(x,y)=>y*m.w+x;
  const routes=Scene.worldRouteAudit();
  const roads=new Set();
  for(const {area,path} of m.worldRouteLedger.values())
    for(const [x,y] of [...area,...(path||[])])roads.add(at(x,y));
  const sites=m.blds.filter(b=>b.plan && !b.home && !b.plan.id.startsWith('camp-'));
  const bounds=new Set();
  for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)bounds.add(at(x,y));
  const access=Scene.townEntranceAudit();
  // Exercise every refitted entrance, including both cart leaves, in each direction.
  for(const b of sites.filter(b=>b.measured?.seedSize||b.regionalDesign?.workshopRefit)){
    for(const d of b.plan.doors)for(let k=0;k<(d.span||1);k++)for(const sign of [-1,1]){
      const {x:dx,y:dy}=d.facing;
      const x=b.x+d.x+dy*k-sign*dx,y=b.y+d.y+dx*k-sign*dy;
      const hero={x,y,fx:x,fy:y};
      const walked=Movement.advanceOnFoot(hero,sign*dx,sign*dy,2,debug.movementTile,undefined,debug.movementClear);
      if(walked<1.99||hero.x!==x+sign*dx*2||hero.y!==y+sign*dy*2)
        throw Error('Blocked '+b.name+' '+d.use+' from '+[x,y]);
    }
    if(b.measured?.id===8&&[1,2,3].includes(m.o[at(1022,2123)]))
      throw Error('Tree covers the Provisioners customer');
    if(b.regionalDesign?.workshopRefit){
      if(m.props.some(p=>p.kind==='lamp'&&m.venueRoofs.get(at(p.x,p.y))===b))
        throw Error('Street lamp inside '+b.plan.id);
      for(const [i,covered] of b.plan.roof.entries()){
        if(!covered)continue;
        const k=at(b.x+i%b.w,b.y+Math.floor(i/b.w));
        if(m.venueRoofs.get(k)!==b||m.o[k]||m.townPublic[k]||m.t[k]===4||(m.regionalGrade.get(k)||0)!==b.regionalRise)
          throw Error('Workshop surface mismatch '+b.plan.id+' at '+i);
      }
      if(b.r===2)for(const y of [2707,2708]){
        const k=at(1614,y);
        if(!m.seen[k]||!m.regionalDecks.has(k)||m.regionalGrade.get(k)!==.45)
          throw Error('Blocked Brackwater deck turn at '+y);
      }
    }
  }
  const venues=[...m.venues.values()];
  const actors=rows=>rows.filter(e=>e.kind!=='mon'&&!e.hidden&&!e.dead);
  const marker=(e,b)=>[e.name||e.kind,e.x-b.x,e.y-b.y,e.dir,e.tradeCustomer?.map((v,i)=>v-(i?b.y:b.x))];
  const townActors=actors(m.ents);
  // Load the same lazy rooms used by real stair transitions and restored saves.
  for(const v of venues)if(sites.includes(v.building)&&!v.room){
    if(!Scene.restoreVenue({v:1,id:v.id,r:v.r,f:v.floor}))throw Error('Unloaded room '+v.id);
  }
  function floor(b,v){
    const room=v?v.room.blds[0]:b;
    const {plan,w,h,measuredLevel:level,interiorDressing:dress}=room;
    const fit=level&&debug.measuredFurnishingPlan(b.measured,level);
    const pieces=[];
    for(const f of room.furniture||[]){
      const label=f.label||f.fit?.[0]||f.p;
      const pose=fit?.get(level.fit.find(row=>row[0]===label&&row[1]===f.box?.[0]&&row[2]===f.box?.[1]))?.pose;
      pieces.push([label,pose?.x??f.x,pose?.y??f.y,pose?.turn??(f.shopArt?Number(f.box[3]>f.box[2]):f.turn),f.box]);
    }
    for(const {art,x,y,w,h} of room.shopFittings||[])pieces.push([art,x+w/2,y+h/2,Number(h>w),[x,y,w,h]]);
    for(const p of dress?.pieces||[])pieces.push([p.key||p.furnishingId,p.x,p.y,p.turn]);
    const crew=v?actors(v.room.ents):townActors.filter(e=>e.venueId===b.plan.id||
      e.x>=b.x&&e.x<b.x+w&&e.y>=b.y&&e.y<b.y+h);
    const stairs=(v?[v]:venues.filter(s=>s.building===b)).map(s=>
      [s.floor,s.stair.x-b.x,s.stair.y-b.y,...(v?s.landing:s.street).map((t,i)=>t-(i?b.y:b.x))]);
    return {name:v?v.name:'Ground',number:v?.floor||0,w,h,tiles:Array.from(plan.tiles).join(''),
      purpose:dress?.purpose,
      outline:room.regionalOutline?.points||room.foundation?.points,
      walls:room.measuredWalls?.map(({a,b})=>[a,b]),
      windows:debug.townWindowSegments?.(b,v?.floor||0),solids:debug.townSolids?.(room,v),
      rooms:level?.rooms.map(q=>q.n),pieces,stairs,crew:crew.map(e=>marker(e,b))};
  }
  // Screen up to four consecutive complete strips. A dry strip still needs
  // individual planning. Keep out of street and household reservations.
  function margin(b,dx,dy){
    for(let n=1;n<=4;n++)for(let j=0;j<(dx?b.h:b.w);j++){
      const i=at(b.x+(dx>0?b.w-1:0)+n*dx+(dx?0:j),b.y+(dy>0?b.h-1:0)+n*dy+(dy?0:j));
      if(m.t[i]===4||m.t[i]===6||m.townPublic[i]||roads.has(i)||bounds.has(i)||m.solid[i]||
         m.o[i]||m.doorApproaches.has(i)||m.occ.has(i)||m.keep[i]||m.pilgrimageCells?.has(i))return n-1;
    }
    return 4;
  }
  function building(b){
    const {x,y,w,h}=b;
    const doors=b.plan.doors.map(d=>{
      const u=x+d.outside.x,v=y+d.outside.y,i=at(u,v);
      return {side:d.side,x:d.x,y:d.y,span:d.span||1,use:d.use,out:[u,v],seen:!!m.seen[i],wet:m.t[i]===4,
        issue:access.find(row=>row.b===b&&row.d===d)?.obstacle?.plan.id||
          (access.some(row=>row.b===b&&row.d===d)?'check threshold':null)};
    });
    return {id:b.plan.id,name:b.name||b.slot,x,y,w,h,doors,
      margin:[[0,-1],[1,0],[0,1],[-1,0]].map(step=>margin(b,...step)),
      levels:[floor(b,null),...venues.filter(v=>v.building===b).map(v=>floor(b,v))]};
  }
  const towns=['Tallyport','Brackwater','Haverly','Four Fords','Cinderwick','Kell','Highwatch','Aldermoot','Blackwake'];
  function town(name,index){
    const lots=sites.filter(b=>index<9?!b.homesteadId&&(b.blackwake?9:b.r)===index+1:
      b.homesteadId===yards[index-9]).map(building);
    const x=Math.min(...lots.map(b=>b.x),index===0?905:Infinity)-6;
    const y=Math.min(...lots.map(b=>b.y))-6;
    const w=Math.max(...lots.map(b=>b.x+b.w))-x+10;
    const h=Math.max(...lots.map(b=>b.y+b.h))-y+12;
    const within=e=>e.x>=x&&e.y>=y&&e.x<x+w&&e.y<y+h;
    let terrain='';
    for(let v=y;v<y+h;v++)for(let u=x;u<x+w;u++){
      const i=at(u,v);
      terrain+=roads.has(i)?'R':m.t[i]===4?'~':m.t[i]===6?'D':m.pilgrimageCells?.has(i)?'P':
        m.townPublic[i]||m.regionalLanes.has(i)?'S':m.solid[i]||m.o[i]?'#':'.';
    }
    return {name,lots,x,y,w,h,terrain,
      street:townActors.filter(e=>within(e)&&!bounds.has(at(e.x,e.y))&&(e.tradeRole||e.venueId||e.kind==='bench'))
        .map(e=>marker(e,{x:0,y:0}))};
  }
  const yards=[...new Set(sites.map(b=>b.homesteadId).filter(Boolean))];
  return {towns:[...towns,...yards.map(id=>'Country · '+id)].map(town),routes:routes.length,failures:routes.filter(r=>r.failure).map(r=>r.id),
    unassigned:sites.filter(b=>!b.blackwake&&!(b.r>=1&&b.r<=8)).map(b=>b.plan.id),
    other:m.blds.filter(b=>!sites.includes(b)&&!b.home).map(b=>[b.r,b.name||b.slot,b.x,b.y,b.w,b.h,b.plan?.id])};
}

async function capture(){
  assert(process.env.BW_SCRATCH,'Use node qa/temporary.cjs qa/town-survey.cjs');
  const receipt=JSON.parse(fs.readFileSync(path.join(dist,'release.json')));
  const server=await serve(), browser=await chromium.launch();
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await enter({page,url:server.url,profile:'desktop'},'Survey',{pos:[1009,2117],wv:4,regionalLayout:2,
      tallyportLayout:2,gd:15,tut:3,firstDay:{version:1,stage:'done'}});
    const pos=await page.evaluate(()=>Scene.pos());
    const report=await page.evaluate(inspectTownSites);
    assert.deepEqual(errors,[]);
    assert.deepEqual(report.unassigned,[]);
    assert.ok(report.towns.every(t=>t.lots.length));
    console.table(report.towns.map(({name,lots})=>({name,lots:lots.length,
      levels:lots.reduce((n,b)=>n+b.levels.length,0),doors:lots.reduce((n,b)=>n+b.doors.length,0)})));
    console.log('Start',pos,'routes',report.routes,'failed',report.failures);
    return {...receipt,...report};
  }finally{
    await browser.close();
    server.close();
  }
}


function viewer(){
  const get=id=>document.getElementById(id);
  const surveys=JSON.parse(get('data').textContent);
  const current=surveys.at(-1);
  const town=get('town'),lot=get('lot'),level=get('level');
  const label=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const xy=(x,y)=>[x,y].map(k=>Math.round(k*100)/100).join(', ');
  function options(select,items){
    select.replaceChildren(...items.map(([value,text])=>new Option(text,value)));
  }
  const rect=(x,y,w,h,color,title='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'"><title>'+label(title)+'</title></rect>';
  const dot=(x,y,r,c,title)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"><title>'+label(title)+'</title></circle>';
  const line=([a,b],color,width)=>'<path d="M'+a+'L'+b+'" stroke="'+color+'" stroke-width="'+width+'"/>';
  const poly=(points,color)=>'<polygon points="'+points.join(' ')+'" fill="'+color+'"/>';
  const svg=(w,h,body)=>'<svg viewBox="-.5 -.5 '+(w+1)+' '+(h+1)+'">'+body+'</svg>';
  const point=(x,y,text)=>'<text x="'+x+'" y="'+y+'" font-size=".32" text-anchor="middle" dy=".11" fill="white">'+text+'</text>';
  function drawDoors(b,x,y){
    return b.doors.map(d=>{
      const horizontal=['south','north'].includes(d.side);
      return rect(x+d.x,y+d.y,horizontal?d.span:1,horizontal?1:d.span,'#217755',d.use||d.side);
    }).join('');
  }
  function map(t,b){
    const palette={'#':'#bea98d',R:'#bf773c',D:'#8a7161','~':'#83b4c4',P:'#a7a0bc',S:'#f7e1a8'};
    let body=rect(0,0,t.w,t.h,'#d3ddc5');
    for(let i=0;i<t.terrain.length;){
      let end=i+1;
      while(end%t.w&&t.terrain[end]===t.terrain[i])end++;
      const color=palette[t.terrain[i]];
      if(color)body+=rect(i%t.w,Math.floor(i/t.w),end-i,1,color);
      i=end;
    }
    for(const [n,a] of t.lots.entries()){
      const x=a.x-t.x,y=a.y-t.y;
      body+='<g data-index="'+n+'">'+rect(x,y,a.w,a.h,a===b?'#ac412b':'#475365',a.name+' · '+xy(a.x,a.y))+drawDoors(a,x,y)+'</g>';
    }
    for(const [role,x,y] of t.street)body+=dot(x-t.x+.5,y-t.y+.5,.68,'#882474',role);
    return svg(t.w,t.h,body);
  }
  function plan(b,l){
    let body='';
    for(const [i,c] of [...l.tiles].entries()){
      const x=i%l.w,y=Math.floor(i/l.w);
      if(c!=='0')body+=rect(x,y,.975,.975,c==='1'?'#899099':c==='4'?'#afc496':'#f1e0bf',xy(x,y));
    }
    if(l.outline)body+='<polygon points="'+l.outline.join(' ')+'" fill="none" stroke="#303e49" stroke-width=".08"/>';
    if(!l.number)body+=drawDoors(b,0,0);
    for(const segment of l.walls||[])body+=line(segment,'#374653',.08);
    for(const segment of l.windows||[])body+=line(segment,'#0088aa',.12);
    for(const s of l.solids||[])body+=poly(s.points,s.furnishing?'#a2622a':'#48515a');
    for(const [,x,y,u,v] of l.stairs){
      body+=rect(x,y-1,1,3,'#7187a6aa')+line([[u+.5,v+.5],[x+.5,y+.5]],'#334267',.1);
    }
    for(const [i,[name,x,y,,box]] of l.pieces.entries()){
      if(!l.solids&&box)body+=rect(...box,'#d79a61');
      body+=dot(x,y,.218,'#81461b',name)+point(x,y,i+1);
    }
    for(const [name,x,y,,target] of l.crew){
      body+=dot(x+.5,y+.5,.22,'#882474',name);
      if(target)body+=dot(target[0]+.5,target[1]+.5,.16,'#116dae','Customer');
    }
    return svg(l.w,l.h,body);
  }
  function show(){
    const index=Number(town.value);
    const selected=current.towns[index].lots[Number(lot.value)];
    const report=get('report');
    report.replaceChildren();
    for(const survey of surveys){
      const t=survey.towns[index],b=t?.lots.find(b=>b.id===selected.id);
      const l=b?.levels.find(f=>f.number===Number(level.value));
      const panel=document.createElement('article');
      report.append(panel);
      const title=(surveys.length===1?'Survey':survey===current?'After':'Before')+' · '+survey.commit.slice(0,8);
      if(!t){
        panel.innerHTML='<h2>'+label(title)+'</h2><p>Closed rural building at '+xy(selected.x,selected.y)+'</p>';
        continue;
      }
      panel.innerHTML='<h2>'+label(title)+'</h2><p>'+t.lots.length+' lots · '+t.lots.flatMap(a=>a.levels).length+
        ' floors · '+t.lots.flatMap(a=>a.doors).length+' doors · NW '+xy(t.x,t.y)+'</p>'+map(t,b);
      panel.querySelector('svg').onclick=event=>{
        const target=event.target.closest('[data-index]');
        if(!target)return;
        const found=current.towns[index].lots.findIndex(a=>a.id===t.lots[target.dataset.index].id);
        if(found>=0){lot.value=found;chooseFloor();}
      };
      if(!l){panel.innerHTML+='<p>Absent in this survey.</p>';continue;}
      const entries=b.doors.map(d=>label(d.use||d.side)+' · '+d.side[0].toUpperCase()+
        (['south','north'].includes(d.side)?d.x:d.y)+' × '+d.span+' → '+xy(...d.out)+
        (d.wet?' · wet':'')+(!d.seen?' · check route':'')+(d.issue?' · check view '+label(d.issue):''));
      const details=l.pieces.map(([name,x,y,turn],i)=>(i+1)+'. '+label(name||'Fitting')+' · '+xy(x,y)+
        (turn==null?'':' · turn '+label(turn)));
      const crew=l.crew.map(([name,x,y,dir,target])=>label(name)+' · '+xy(x,y)+(dir?' · '+label(dir):'')+
        (target?' → '+xy(...target):''));
      panel.insertAdjacentHTML('beforeend','<h3>'+label(b.name)+' · '+l.w+' × '+l.h+'</h3><p>'+label(b.id)+
        ' · NW '+xy(b.x,b.y)+'</p><p>'+(entries.join('<br>')||'Closed exterior')+'</p><p>Free strips N E S W · '+
        b.margin.join(' / ')+'</p>'+plan(b,l)+'<p>'+label(l.rooms?.join(' · ')||l.purpose||l.name)+'</p>'+
        (l.windows?'':'<p>No window or collision polygons in this build.</p>')+
        '<p>'+crew.join('<br>')+'</p><p>'+details.join('<br>')+'</p>');
    }
  }
  function chooseFloor(){
    const b=current.towns[town.value].lots[lot.value];
    options(level,b.levels.map(l=>[l.number,l.name]));
    show();
  }
  function chooseTown(){
    const t=current.towns[town.value];
    options(lot,t.lots.map((b,i)=>[i,b.name+' · '+xy(b.x,b.y)]));
    if(t.name==='Tallyport')lot.value=t.lots.findIndex(b=>b.name==='Harbour Workshop');
    chooseFloor();
  }
  options(town,current.towns.map((t,i)=>[i,t.name]));
  town.onchange=chooseTown;
  lot.onchange=chooseFloor;
  level.onchange=show;
  chooseTown();
  const lots=current.towns.flatMap(t=>t.lots), doors=lots.flatMap(b=>b.doors);
  get('summary').textContent=lots.length+' lots · '+lots.flatMap(b=>b.levels).length+' floors · '+
    doors.filter(d=>d.seen&&!d.wet).length+' of '+doors.length+' dry, connected approaches · '+
    (current.routes-current.failures.length)+' of '+current.routes+' world routes';
  get('other').textContent=current.other.map(([r,name,x,y,w,h,id])=>'R'+r+' · '+name+' · '+xy(x,y)+' · '+w+' × '+h+(id?' · '+id:'')).join('\n');
}

function render(surveys){
  const data=JSON.stringify(surveys).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Brasswake · Town survey</title>
<style>
*{box-sizing:border-box}body{background:#f6f2e8;color:#213944;max-width:1200px;margin:auto;padding:1rem;font:15px/1.55 system-ui}
h1,h2,h3{font-family:Georgia,serif;line-height:1.15;margin:.7rem 0}h1{font-size:clamp(2rem,5vw,3.4rem)}
p{margin:.65rem 0}nav{display:flex;gap:1rem;flex-wrap:wrap;margin:1.3rem 0}label{flex:1 1 170px}label:nth-child(2){flex-grow:2}
select{display:block;width:100%;font:inherit;color:inherit;border:1px solid #8f9b99;background:white;padding:.6rem}
#report{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,415px),1fr));gap:1rem;margin:1rem 0}
article{padding:1rem;background:#fffdf8;border-top:4px solid #8d5138;min-width:0;font-variant-numeric:tabular-nums}
svg{display:block;width:100%;max-height:470px;margin:auto}g[data-index]{cursor:pointer}g[data-index]:hover{stroke:#fff;stroke-width:.4}
details{padding:.5rem 0}summary{cursor:pointer;font-weight:600}pre{white-space:pre-wrap}small{color:#835239;letter-spacing:.16em}
</style></head><body><small>BRASSWAKE / SITE RECORDS</small><h1>Town survey</h1>
<p id="summary"></p><nav><label>Town<select id="town"></select></label><label>Building<select id="lot"></select></label>
<label>Floor<select id="level"></select></label></nav>
<p>North is up. Select a building on the map to inspect it. The red lot is selected. Gold marks public walks, orange marks route corridors, blue marks water, brown marks decks and violet marks tournament grounds.</p>
<details open><summary>Reading the plans</summary>
<p>Each square is one tile. World coordinates start at the northwest corner. Floor coordinates start at the lot. Doors are green, glazing and shutters cyan, stairs blue-grey and fittings amber. Purple dots mark people and service contacts. Blue dots mark reserved customer positions.</p>
<p>Numbered points are fitting anchors. Turns are quarter rotations where recorded. Staff use local tile indices. Floor plans show fitting reservations or collision polygons where available. A dry approach is a public door’s outside tile on the world reachability map. View warnings identify possible obstructions in the camera.</p>
<p>Free strips count up to four consecutive clear full-width rows or columns. The screen excludes occupied cells, structures, water, decks, streets, routes, approaches and protected terrain. Check proposed changes in play. Closed cottages have no public entrance.</p></details>
<main id="report"></main>
<details><summary>Additional country and camp footprints</summary><pre id="other"></pre></details>
<script id="data" type="application/json">${data}</script><script>(${viewer.toString()})()</script></body></html>`;
}

async function run(out,before){
  assert(out?.endsWith('.html'),'Supply a new .html file and optionally an earlier survey');
  const surveys=[];
  if(before){
    const data=fs.readFileSync(before,'utf8').match(/<script id="data" type="application\/json">(.*?)<\/script>/);
    assert(data,'Expected an earlier town survey');
    surveys.push(JSON.parse(data[1]).at(-1));
  }
  const report=await capture();
  surveys.push(report);
  assert.deepEqual(report.failures,[]);
  const lots=report.towns.flatMap(t=>t.lots);
  assert.deepEqual(lots.filter(b=>b.doors.some(d=>!d.seen||d.wet)).map(b=>b.id),[]);
  if(before){
    const beforeIds=surveys[0].towns.flatMap(t=>t.lots.map(b=>b.id)).sort();
    const additions=lots.filter(b=>b.id.startsWith('homestead:')&&!beforeIds.includes(b.id));
    for(const {x,y,w,h} of additions)
      assert.ok(surveys[0].other.some(([,,u,v,a,d])=>x===u&&y===v&&w===a&&h===d),'Missing original rural plot '+[x,y]);
    assert.deepEqual(lots.filter(b=>!additions.includes(b)).map(b=>b.id).sort(),beforeIds,'Reconcile the town inventory');
  }
  fs.writeFileSync(out,render(surveys),{flag:'wx'});
}

if(require.main===module)run(...process.argv.slice(2));
module.exports={capture,render};
