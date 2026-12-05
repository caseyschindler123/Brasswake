/* Render the live measured floor register and record the baseline content/links.
   Run from the repository root: node game/test/dungeon-diagonal-plans.cjs [output directory] */
const fs=require('node:fs');
const path=require('node:path');
const D=require('../src/dungeons');
const Geo=require('../src/geography');
const C=require('../src/quests');

const out=path.resolve(process.argv[2]||'work/diagonal-dungeons/plans');
const names=['Upper landing','Descent','Shortcut','Control','Secret','Cache','Note','SQL record','Landmark','Wayfinding'];
const markers='ABgvsclqKk';
const palette=['#20242b','#b6ad9e','#3c6e81','#a65c3e','#c49558'];
const escape=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const adjacent=[[0,1],[-1,0],[1,0],[0,-1]];

function route(m,start,target,open=false) {
  if(!target)return [];
  const key=([x,y])=>y*m.w+x, end=key(target);
  const queue=[start], seen=new Map([[key(start),null]]);
  const destination=!open?new Set(m.entities.flatMap(e=>e.cells||[]).map(key)):new Set();
  for(const e of m.entities){
    if(['dtravel','dmon','keeper'].includes(e.kind)||open&&['dgate','dsecret'].includes(e.kind))continue;
    if(key([e.x,e.y])!==end)destination.add(key([e.x,e.y]));
  }
  for(let i=0;i<queue.length;i++){
    const at=queue[i];
    if(key(at)===end){
      const route=[];
      for(let next=at;next;next=seen.get(key(next)))route.push(next);
      return route.reverse();
    }
    for(const [dx,dy] of adjacent){
      const x=at[0]+dx,y=at[1]+dy,point=[x,y],j=key(point);
      if(x<0||y<0||x>=m.w||y>=m.h||destination.has(j)||seen.has(j)||![1,4].includes(m.tiles[j]))continue;
      seen.set(j,at);queue.push(point);
    }
  }
  return [];
}

function sees(m,start,point){
  const [x,y]=start,dx=point[0]-x,dy=point[1]-y,n=Math.ceil(Math.hypot(dx,dy)*3);
  if(n>36)return false;
  for(let j=1;j<n-1;j++){
    const i=Math.round(y+dy*j/n)*m.w+Math.round(x+dx*j/n);
    if(m.opaque[i]||m.entities.some(e=>e.cells?.some(([xx,yy])=>yy*m.w+xx===i)))return false;
  }
  return true;
}

function draw(m,diagonal,journey) {
  const S=18,unit=diagonal?8:1, shift=diagonal?m.h*unit+8:0;
  const scale=diagonal?unit:S;
  const project=(x,y,z=0)=>diagonal?[shift+scale*(x-y),30+scale*(x+y)/2-z*5.9]:[x*S,y*S];
  const poly=(points,fill)=>'<polygon points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+fill+'"/>';
  const full=(x,y,z=0)=>[[x,y],[x+1,y],[x+1,y+1],[x,y+1]].map(p=>project(...p,z));
  const width=diagonal?scale*(m.w+m.h)+16:m.w*S, height=diagonal?scale*(m.w+m.h)/2+45:m.h*S;
  const layers=[];
  for(let y=0;y<m.h;y++)for(let x=0;x<m.w;x++){
    const i=y*m.w+x,t=m.tiles[i],g=m.glyphs[i],w=diagonal&&(t===2||t===3)?-m.ledgeDepth:0;
    if(!t&&g!=='X'&&g!=='K')continue;
    if(diagonal&&!t){
      const z=g==='K'?3.8:1.2;
      layers.push([x+y,poly([project(x,y+1),project(x+1,y+1),project(x+1,y+1,z),project(x,y+1,z)],'#5d514d')+
        poly([project(x+1,y),project(x+1,y+1),project(x+1,y+1,z),project(x+1,y,z)],'#8a7770')+poly(full(x,y,z),'#998785')]);
    }else layers.push([x+y,poly(full(x,y,w),g==='+'?'#e7d4ab':palette[t])]);
  }
  const routeLine=journey.length?'<polyline fill="none" stroke="#fbe1a3" stroke-width="2" stroke-dasharray="4 3" points="'+
    journey.map(([x,y])=>project(x+.5,y+.5).join(',')).join(' ')+'"/>':'';
  let annotations='';
  for(const [i,key] of [...markers,'1','2','3','4','5','6','7','8','9'].entries())for(const [x,y] of m.marks[key]||[]){
    const point=project(x+1,y+1,diagonal&&key==='K'?3.8:0);
    const [cx,cy]=point;
    annotations+=`<g><title>${names[i]||'Encounter area '+key}</title><circle cx="${cx}" cy="${cy}" r="7" fill="#111923" stroke="#eee2c3"/><text x="${cx}" y="${cy+3}" text-anchor="middle">${key}</text></g>`;
  }
  for(const portal of m.entities.filter(e=>e.flight)){
    const {center,inward,landing}=portal.flight,[dx,dy]=inward;
    const from=project(center[0]+.5-dx,center[1]+.5-dy),to=project(landing[0]+.5,landing[1]+.5);
    annotations+=`<polyline points="${from.join(',')} ${to.join(',')}" stroke="#c9e8ec" stroke-width="3"/>`;
  }
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${diagonal?'Diagonal':'Top-down'} plan for ${escape(m.name)}"><style>text{font:9px system-ui;fill:#fff}</style>${layers.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}${routeLine}${annotations}</svg>`;
}

fs.mkdirSync(out,{recursive:true});
const cards=[],register=[];
for(const [i,surface] of C.DUNGEONS.entries()){
  const r=i+1, def=D.get(r), town=Geo.towns[r];
  let elevation=0;
  for(const {f} of def.floors){
    const m=D.build(r,f),old=D.previousBuild(r,f);
    elevation-=m.drop;
    const keeper=m.entities.find(e=>e.kind==='keeper'), terminal=keeper?[keeper.x,keeper.y]:m.down?.landing.map(Math.round);
    const journey=route(m,m.entry,terminal);
    const alternate=route(m,m.entry,terminal,true);
    const sight=[['Arrival',m.entry],...Object.entries(m.marks).filter(([k])=>/^\d$/.test(k)).map(([k,[point]])=>['Area '+k,point])]
      .map(([label,origin])=>({label,origin,visible:[...markers].filter(key=>m.marks[key]?.some(point=>sees(m,origin,point)))}));
    const slab={r,f,dungeon:def.name,surface,town,name:m.name,w:m.w,h:m.h,clearHeight:m.height,elevation,plan:m.rows,purpose:m.purpose,
      dimensionsInMetres:[m.w*1.5,m.h*1.5],wallThickness:m.thickness,ledgeDepth:m.ledgeDepth,entry:m.entry,stairFlights:m.entities.filter(e=>e.flight),
      landmarks:{signature:m.marks.K,wayfinding:m.marks.k||[]},journey,retreat:journey.slice().reverse(),openGateRoute:alternate,sight,cover:m.cover,
      roomAreas:m.rooms,entities:m.entities,previous:{w:old.w,h:old.h,entry:old.entry,entities:old.entities}};
    register.push(slab);
    const facts=m.entities.filter(e=>!['dmon'].includes(e.kind)||e.huntPocket||e.lieutenant).map(e=>`<tr><td>${escape(e.name)}</td><td>${e.x}, ${e.y}</td><td>${escape(e.id)}</td></tr>`).join('');
    cards.push(`<article><h2>${escape(def.name)} · ${f+1} · ${escape(m.name)}</h2><p>${escape(m.purpose)}</p><p>${m.w} × ${m.h} tiles · ${m.height} m clear · ${elevation.toFixed(2)} m relative to street · ${m.thickness} m wall stock</p>
      <div class="plans">${draw(m,false,journey)}${draw(m,true,journey)}</div><p>Closed route ${Math.max(0,journey.length-1)} tiles · Open route ${Math.max(0,alternate.length-1)} tiles</p>
      <p>${sight.map(s=>escape(s.label+' sees '+(s.visible.map(x=>names[markers.indexOf(x)]).join(', ')||'no marked destination'))).join(' · ')}</p>
      <details><summary>Interactions, encounters and landings</summary><table>${facts}</table></details></article>`);
  }
}
const legend=[...markers].map((c,i)=>c+' '+names[i]).join(' · ');
fs.writeFileSync(path.join(out,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Brasswake dungeon floor register</title><style>
html{color-scheme:dark}body{background:#131820;color:#ede5d1;margin:24px auto;max-width:1250px;padding:0 16px;font:16px system-ui}h1,h2{margin-bottom:6px}p{margin:8px 0}article{background:#1e2530;padding:18px;margin:20px 0;border-radius:8px}.plans{display:grid;grid-template-columns:1fr 1fr;gap:18px;align-items:center}.plans svg{width:100%;background:#141923;border-radius:5px}td{padding:4px 12px 4px 0}@media(max-width:730px){.plans{grid-template-columns:1fr}}</style><h1>Brasswake dungeon floor register</h1><p>${legend} · Digits mark encounter areas · Dashed line is the closed-gate route · Each grid square is 1.50 m.</p>${cards.join('')}</html>\n`);
fs.writeFileSync(path.join(out,'register.json'),JSON.stringify(register,null,2)+'\n');
console.log('Wrote '+register.length+' measured paired floor plans to '+out);
