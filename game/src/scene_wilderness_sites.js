// Inside Scene. Add one possible home per species without placing any
// actors in a homestead, camp or dungeon. The ordinary wildlife lifecycle
// owns spawning, sleep, generation, offer reservations and retirement.
function fitWildernessSites(m,seed,options={}){
  const catalog=options.catalog||WildernessSpecies;
  const survey=!!options.survey;
  const population=options.population||WildernessPopulation;
  const legal=options.legal||wildernessGround,shore=options.shore||shoreHabitat;
  const reserved=[...m.terr,...m.wilderness];
  m.missingWildSites=[];
  const byRegion=new Map();
  // A narrow beach can lie well outside the settled part of a region.
  // Index its actual dry edge once if the local survey misses a species.
  let edges;
  function banks(r){
    if(!edges){
      edges=Array.from({length:9},()=>[]);
      for(let i=m.w;i<m.t.length-m.w;i++){
        if((m.t[i]>1&&!(m.t[i]===5&&m.reg[i]===1))||!m.reg[i]||!edges[m.reg[i]])continue;
        if(m.t[i-1]===4||m.t[i+1]===4||m.t[i-m.w]===4||m.t[i+m.w]===4)
          edges[m.reg[i]].push(i);
      }
    }
    return edges[r];
  }
  function anchors(r){
    if(!byRegion.has(r)){
      const sites=m.sites.filter(s=>s.r===r);
      const homes=reserved.filter(t=>t.r===r);
      byRegion.set(r,{sites,homes});
    }
    return byRegion.get(r);
  }
  function fit(p,r){
    const {sites,homes}=anchors(r);
    const bank=p.habitats.some(h=>h==='water'||h==='coast'||h==='marsh');
    const preferred=bank?'fish':p.site==='pasture'?'home':p.site?'lair':null;
    const nearby=preferred?sites.filter(s=>s.kind===preferred):homes.filter(t=>population.matches(p,r,t.hab));
    const survey=[...sites,...homes];
    if(!survey.length)return null;
    const schedule=seed+':site:'+p.id+':'+r,roll=population.random(schedule);
    const between=([a,b])=>a+Math.floor(roll()*(b-a+1));
    const n=between(p.group),range=between(p.roam);
    const aquatic=p.pose==='water';
    const wetOnly=p.social==='school'||p.social==='pod'||
      ['flood-eel','keelbreaker','l09','reedback-leech','sluice-maw','s6'].includes(p.id);
    // Search first near the relevant local structures, then along the
    // regional survey. Never relax the habitat or protection checks.
    function* candidates(){
      for(let i=0;i<1800;i++){
        const local=i<300&&nearby.length;
        const pool=local?nearby:survey;
        const center=pool[Math.floor(roll()*pool.length)];
        const angle=roll()*2*Math.PI,distance=14+roll()*(local?42:160);
        yield [center.x+Math.round(Math.cos(angle)*distance),center.y+Math.round(Math.sin(angle)*distance)];
      }
      if(bank){
        const edge=banks(r),offset=Math.floor(roll()*edge.length);
        for(let i=0;i<edge.length;i++){
          const cell=edge[(i+offset)%edge.length];
          yield [cell%m.w,Math.floor(cell/m.w)];
        }
      }else{
        // Rare strips such as high ledges and old roads may have no survey
        // anchor nearby. Visit each dry candidate at most once, from a
        // seeded offset. The ordinary habitat and protection tests still apply.
        const start=Math.floor(roll()*m.t.length);
        for(let j=0;j<m.t.length;j++){
          const i=(start+j)%m.t.length;
          if(m.reg[i]===r&&m.t[i]<=1)yield [i%m.w,Math.floor(i/m.w)];
        }
      }
    }
    for(const [x,y] of candidates()){
      if(x<6||y<6||x>=m.w-6||y>=m.h-6||m.reg[y*m.w+x]!==r||!legal(m,x,y,r))continue;
      const hab=population.habitat(m,x,y);
      if(!population.matches(p,r,hab)||aquatic&&!['coast','water'].includes(hab))continue;
      if(p.surface&&!(catalog.forRegion(r,hab,survey).includes(p)||
          r===2&&hab==='water'&&p.habitats.includes('marsh')))continue;
      if(p.condition==='extensive'&&![[12,0],[-12,0],[0,12],[0,-12]].every(([dx,dy])=>
          legal(m,x+dx,y+dy,r)&&population.habitat(m,x+dx,y+dy)==='desert'))continue;
      if(reserved.some(t=>(x-t.x)**2+(y-t.y)**2<20**2)||
         sites.some(s=>(x-s.x)**2+(y-s.y)**2<12**2))continue;
      const t={x,y,r,hab,type:'animal',rad:5,n,wilderness:true,wildSite:true,tpl:p.id,
        range,activity:p.activity,schedule,aquatic,wetOnly,agg:true,
        mode:population.behavior(p),young:p.protectsYoung&&n>=3&&roll()<.4};
      if(p.condition)t.condition=p.condition;
      if(aquatic&&!shore(m,t))continue;
      // Stable stagger per home. A rare animal ranging outside its den
      // has fewer available days than a roaming flock near a pasture.
      t.visitPeriod=[1,2,3,4,6,9,14][p.tier];
      t.visitOffset=Math.floor(roll()*t.visitPeriod);
      return t;
    }
    return null;
  }
  // Preserve the main survey's choice and the earlier site identities. A
  // failed shore is not a usable home and cannot stand in for a sighting.
  const placed=new Set(m.wilderness.filter(t=>t.type==='animal'&&(!t.aquatic||shore(m,t)))
    .map(t=>catalog.canonical(t.tpl)));
  const rows=Object.values(catalog.species);
  for(const p of [...rows.filter(p=>p.site),...rows.filter(p=>p.surface&&p.kind!=='monster')]){
    if(placed.has(p.id)||!p.ready||!p.tameable)continue;
    let home;
    for(const r of survey?p.surveyRegions:p.regions){
      home=fit(p,r);
      if(home)break;
    }
    if(!home){m.missingWildSites.push(p.id);continue;}
    m.wilderness.push(home);
    reserved.push(home);
  }
}
function wildSiteActive(t,calendar){
  return ((calendar?.absoluteDay??0)+t.visitOffset)%t.visitPeriod===0;
}
if(typeof module!=='undefined')module.exports={fitWildernessSites,wildSiteActive};
