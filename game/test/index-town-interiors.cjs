// Assemble the local gallery and compare the captured floor inventories.
// node test/index-town-interiors.cjs <gallery directory> <baseline audit directory>
const fs=require('node:fs');
const path=require('node:path');
const [, , directory, baselineDir]=process.argv;
if(!directory||!baselineDir)throw Error('Expected gallery and baseline directories');
const key=f=>`${f.id}:${f.floor}`;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const towns=['','Tallyport','Brackwater','Haverly','Four Fords','Cinderwick','Kell','Highwatch','Aldermoot'];
function reports(folder,type){
  const files=fs.readdirSync(folder).filter(f=>new RegExp(`^${type}-[1-8-]+\\.json$`).test(f));
  const entries=files.map(file=>JSON.parse(fs.readFileSync(path.join(folder,file),'utf8')));
  return {floors:new Map(entries.flatMap(entry=>entry.results).map(f=>[key(f),f])),errors:entries.flatMap(entry=>entry.errors)};
}

const baseline=reports(baselineDir,'audit');
const audit=reports(directory,'audit');
const phone=reports(directory,'phone');
const desktop=reports(directory,'desktop');
const matrix=[];
for(const [id,before] of baseline.floors){
  const after=audit.floors.get(id);
  const photos={phone:phone.floors.get(id)?.png,desktop:desktop.floors.get(id)?.png,overview:desktop.floors.get(id)?.overview};
  if(!after||after.error){
    matrix.push({id,r:before.r,building:before.building,floor:before.floor,error:after?.error||'Floor absent from candidate audit',photos});
    continue;
  }
  const reserved=new Set(after.reserved);
  const routes=before.routes.map(prior=>{
    const visit=after.routes.find(r=>String(r.start)===String(prior.start));
    const reached=new Set(visit?.cells||[]),old=new Set(prior.cells);
    const lost=prior.cells.filter(i=>!reached.has(i));
    return {start:prior.start,before:old.size,after:reached.size,
      newlyReserved:lost.filter(i=>reserved.has(i)),disconnected:lost.filter(i=>!reserved.has(i)),
      gained:[...reached].filter(i=>!old.has(i))};
  });
  const stationLosses=before.stations.filter(station=>station.reachable&&
    !after.stations.some(s=>s.name===station.name&&s.x===station.x&&s.y===station.y&&s.reachable));
  const fittings=[...after.pieces,...after.tables,...after.measured];
  const props=[...fittings,...after.storage].flatMap(p=>p.props||[]);
  matrix.push({...after,id,photos,routeComparison:routes,stationLosses,
    counts:{modular:fittings.filter(p=>p.id).length+Number(after.slot==='architect'),supportedProps:props.filter(p=>p.supported).length,
      cases:fittings.filter(p=>p.wall&&p.id).length,rugs:after.rugs.length,wallDetails:after.wallDetails?.length||0},
    unsupported:props.filter(p=>!p.supported),unverifiedWallContact:fittings.filter(p=>p.wallContact===false)});
}
matrix.sort((a,b)=>a.r-b.r||a.building.localeCompare(b.building)||a.floor-b.floor);
const summary={floors:matrix.length,phone:matrix.filter(f=>f.photos.phone).length,desktop:matrix.filter(f=>f.photos.desktop).length,
  auditErrors:matrix.filter(f=>f.error).length,outside:matrix.filter(f=>f.inside===false).map(f=>f.id),
  disconnected:matrix.filter(f=>f.routeComparison?.some(r=>r.disconnected.length)).map(f=>f.id),
  stationLosses:matrix.filter(f=>f.stationLosses?.length).map(f=>f.id),
  unsupported:matrix.filter(f=>f.unsupported?.length).map(f=>f.id),
  wallContactFailures:matrix.filter(f=>f.unverifiedWallContact?.length).map(f=>f.id),
  pageErrors:[...baseline.errors,...audit.errors,...phone.errors,...desktop.errors]};
fs.writeFileSync(path.join(directory,'coverage.json'),JSON.stringify({summary,floors:matrix},null,2));
const csv=[['Town','Building','Floor','Scene','Purpose','Routes','Disconnects','Station losses','Modular fittings','Supported props','Wall cases','Rugs','Wall details','Omitted or substituted']];
for(const f of matrix)csv.push([towns[f.r],f.building,f.floor,f.id,f.purpose,f.routes?.length,
  f.routeComparison?.reduce((sum,r)=>sum+r.disconnected.length,0),f.stationLosses?.length,f.counts?.modular,
  f.counts?.supportedProps,f.counts?.cases,f.counts?.rugs,f.counts?.wallDetails,
  [...(f.omitted||[]).map(o=>`${o.piece} (${o.reason})${o.substitute?` → ${o.substitute}`:''}`),
    ...(f.measured||[]).filter(o=>o.substitute).map(o=>`${o.name} → ${o.substitute}`)].join(' | ')]);
fs.writeFileSync(path.join(directory,'coverage.csv'),csv.map(row=>row.map(value=>`"${String(value??'').replaceAll('"','""')}"`).join(',')).join('\n')+'\n');
const figure=(f,profile)=>f.photos[profile]?`<a href="${escape(f.photos[profile])}"><img loading="lazy" src="${escape(f.photos[profile])}" alt="${escape(f.name)} ${profile}"></a>`:
  `<span>${profile} capture pending</span>`;
const sections=towns.slice(1).map((name,i)=>{
  const floors=matrix.filter(f=>f.r===i+1);
  return `<section id="town-${i+1}"><h2>${name} · ${floors.length} floors</h2><div class="rooms">${floors.map(f=>
    `<article><h3>${escape(f.building)} · ${f.floor<0?'Cellar':f.floor?'Upper floor':'Ground floor'}</h3><p>${escape(f.purpose||f.name)}</p><p><code>${escape(f.id)}</code></p><div class="views">${figure(f,'phone')}${figure(f,'desktop')}</div>${f.photos.overview?`<p><a href="${escape(f.photos.overview)}">Wide desktop overview</a></p>`:''}</article>`).join('')}</div></section>`;
}).join('');
const navigation=towns.slice(1).map((name,i)=>`<a href="#town-${i+1}">${name}</a>`).join('');
fs.writeFileSync(path.join(directory,'index.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Brasswake town interiors</title>
<style>body{margin:0;background:#171b1c;color:#eee1cc;font:16px system-ui,sans-serif}main{max-width:1450px;margin:auto;padding:30px}h1,h2,h3{font-family:Georgia,serif}nav{display:flex;gap:1rem;flex-wrap:wrap}a{color:#e4c790}.rooms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,34rem),1fr));gap:1rem}article{border:1px solid #514836;border-radius:6px;padding:1rem;background:#212627}article h3{margin-top:0}.views{display:grid;grid-template-columns:1fr 2fr;gap:8px;align-items:start}img{width:100%;height:auto}code{font-size:.78em;color:#ebce96}section{scroll-margin-top:1em}</style>
<main><h1>Brasswake town interiors</h1><p>${summary.floors} public and stock-residence floors. Phone captures use 390 × 720 emulation at gameplay zoom. Desktop captures use 1280 × 800.</p><p><a href="coverage.csv">Coverage matrix</a> · <a href="coverage.json">Route and placement evidence</a></p><nav>${navigation}</nav>${sections}</main></html>`);
console.log(JSON.stringify(summary,null,2));
