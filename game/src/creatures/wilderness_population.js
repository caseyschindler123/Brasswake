/* Secondary territories are fitted after the survey and authored placements.
   Keep their RNG and IDs independent of authored lives and of player visits. */
const WildernessPopulation=(()=>{
  const extent=[[12,0],[-12,0],[0,12],[0,-12]];
  // Late ridge growth must leave the same four checks open as the survey.
  function reserveHomes(homes,w,reserved){
    for(const {x,y,condition} of homes){
      reserved.add(y*w+x);
      if(condition==='extensive')for(const [dx,dy] of extent)reserved.add((y+dy)*w+x+dx);
    }
  }
  function random(key){
    let s=2166136261;
    for(const c of String(key))s=Math.imul(s^c.charCodeAt(0),16777619);
    return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  }
  function habitat(m,x,y){
    const b=m.b[y*m.w+x];
    let trees=0,rock=0,road=false;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const k=(y+dy)*m.w+x+dx;
      if(m.t[k]===4&&m.pal?.[m.b[k]]?.liquid!=='lava')return m.b[k]===0?'coast':'water';
      if(m.t[k]===2)road=true;
      if(m.fo[k])trees++;
      if(m.b[k]===11||m.t[k]===9)rock++;
    }
    if(m.ecology){
      const zone=m.ecology.at(x,y);
      if(zone==='desert')return 'desert';
      if(zone==='alpine'||b===10&&m.ecology.altitude(x,y)>.48)return 'snow';
      if(zone==='ridge'||rock>6)return 'rock';
      if(zone==='forest'||trees>=4&&zone!=='scrub'&&zone!=='meadow')return 'forest';
      return road&&m.reg[y*m.w+x]===8?'road':'open';
    }
    return b===9?'desert':b===10?'snow':rock>6?'rock':trees>=4?'forest':road&&m.reg[y*m.w+x]===8?'road':'open';
  }
  // Brackwater reed beds border fresh water. They share the same bank
  // constraint as river species without making a sea inlet a swamp.
  function matches(profile,region,hab){
    return profile.habitats.includes(hab)||
      region===2&&hab==='water'&&profile.habitats.includes('marsh');
  }
  function behavior(profile){
    if(profile.behavior==='ambush')return 'ambush';
    if(profile.temperament==='predatory')return 'pack';
    if(profile.social==='flock')return 'flock';
    if(profile.protectsYoung&&profile.temperament==='defensive')
      return ['bison','musk-ox','thunderhorn'].includes(profile.id)?'circle':'defend';
    return 'flee';
  }
  // Local phenomena use the world's actual climate labels. Wind on the
  // high plains precedes thunder, and valley rain can leave morning fog.
  function suitable(t,calendar,weather){
    const {season,phase}=calendar, kind=weather?.kind;
    switch(t.condition){
      case 'rain':return kind==='rain'||kind==='mist';
      case 'summer-rain':return season==='summer'&&phase==='night'&&(kind==='rain'||kind==='mist');
      case 'storm':return kind==='wind'||kind==='rain'||weather?.wind>=.6;
      case 'fog':return phase==='dawn'&&(kind==='mist'||kind==='rain');
      case 'volcanic':return kind==='ash';
      case 'frozen-coast':return season==='winter'&&t.hab==='coast';
      case 'aurora':return season==='winter'&&phase==='night'&&kind==='clear';
      case 'heat':return season==='summer'&&phase==='day'&&kind==='clear';
      default:return true;
    }
  }
  // Entries describe potential encounters, including unoccupied ground.
  // Common species remain findable. A failed rare roll never rolls again
  // for every member of a herd.
  const weights=[1,.72,.38,.14,.045,.009,.001];
  function pick(rows,roll){
    if(!rows.length)return null;
    const total=rows.reduce((n,row)=>n+weights[row.tier],0);
    let target=roll()*Math.max(1,total);
    for(const row of rows)if((target-=weights[row.tier])<0)return row;
    return null;
  }
  // One draw per territory per world day. Phase and weather change the
  // threshold, never the draw. Crossing a region edge cannot reroll it.
  function active(t,calendar,weather){
    if(t.type!=='animal'||!calendar?.phase)return true;
    if(!suitable(t,calendar,weather))return false;
    const twilight=calendar.phase==='dawn'||calendar.phase==='dusk';
    const preferred=t.activity==='any'||t.activity===calendar.phase||
      twilight&&['twilight','day'].includes(t.activity);
    let chance=preferred ? .96:twilight ? .64:t.activity==='twilight' ? .44:.22;
    if(weather?.kind==='ash'||weather?.kind==='snow'&&t.hab!=='snow')chance*=.55;
    if(weather?.kind==='rain')chance*=t.aquatic?1.25:.75;
    return random(t.schedule+':'+calendar.absoluteDay)()<chance;
  }
  function fit(m,{seed,legal,roster,enemies}){
    const homes=[],cells=new Map(),pools=new Map();
    const cell=(x,y)=>Math.floor(x/32)+','+Math.floor(y/32);
    function reserve(t){
      const key=cell(t.x,t.y);
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(t);
    }
    for(const t of m.terr)reserve(t);
    function close(x,y,radius){
      for(let dy=-32;dy<=32;dy+=32)for(let dx=-32;dx<=32;dx+=32){
        const bucket=cells.get(cell(x+dx,y+dy));
        if(bucket?.some(t=>(t.x-x)**2+(t.y-y)**2<radius*radius))return true;
      }
      return false;
    }
    function animalsForThreat(r,hab,id){
      return roster(r,hab).find(a=>a.kind==='monster'&&a.sprite===id);
    }
    function place(x,y,roll,nearRoad,requested){
      if(x<6||y<6||x>=m.w-6||y>=m.h-6)return false;
      const i=y*m.w+x,r=m.reg[i];
      if(!r||!legal(x,y,r)||close(x,y,nearRoad?17:28))return false;
      const hab=habitat(m,x,y),key=r+':'+hab;
      if(!pools.has(key))pools.set(key,{
        animals:[...new Set([...roster(r,hab),...(r===2&&hab==='water'?roster(r,'marsh'):[])])].filter(a=>a.kind!=='monster'&&(a.pose!=='water'||hab==='water'||hab==='coast')),
        threats:enemies(r,hab)
      });
      const {animals,threats}=pools.get(key);
      const choice=roll();
      let type=requested||(choice<.4?'animal':choice<.66?'monster':'forage');
      const room=a=>a.condition!=='extensive'||extent.every(([dx,dy])=>
        x+dx>=3&&y+dy>=3&&x+dx<m.w-3&&y+dy<m.h-3&&legal(x+dx,y+dy,r)&&habitat(m,x+dx,y+dy)==='desert');
      const profile=type==='animal'&&pick(animals.filter(room),roll);
      if(type==='animal'&&!profile||type==='monster'&&!threats.length){
        if(requested)return false;
        type='forage';
      }
      const home={x,y,r,hab,type,rad:5,n:1,wilderness:true};
      if(type==='animal'){
        home.tpl=profile.id;
        home.agg=true;
        home.schedule=seed+':activity:'+r+':'+x+':'+y;
        home.activity=profile.activity;
        if(profile.condition)home.condition=profile.condition;
        if(profile.pose==='water')home.aquatic=true;
        if(profile.social==='pod'||profile.social==='school')home.wetOnly=true;
        const [min,max]=profile.group;
        home.n=min+Math.floor(roll()*(max-min+1));
        const [lo,hi]=profile.roam;
        home.range=lo+Math.floor(roll()*(hi-lo+1));
        home.mode=behavior(profile);
        home.young=profile.protectsYoung&&home.n>=3&&roll()<.4;
      }else if(type==='monster'){
        home.tpl=threats[Math.floor(roll()*threats.length)];
        home.agg=true;
        // Only form additional packs off the road. A patrol remains a
        // single combatant on a road, and authored packs are untouched.
        const hunter=animalsForThreat(r,hab,home.tpl);
        if(hunter&&hunter.social==='pack'&&!nearRoad){
          home.mode='pack';
          home.n= Math.min(3,hunter.group[0]+Math.floor(roll()*2));
          home.range=hunter.roam[0]+Math.floor(roll()*(hunter.roam[1]-hunter.roam[0]+1));
        }
      }
      if(type==='forage')home.cropRoll=random(seed+':forage:'+r+':'+x+':'+y)();
      homes.push(home);
      reserve(home);
      return true;
    }
    for(const {id,kind,path} of m.worldRouteLedger.values()){
      if(kind!=='towns')continue;
      const spacing=random(seed+':route:'+id);
      for(let j=12+Math.floor(spacing()*18);j<path.length;j+=20+Math.floor(spacing()*22)){
        const roll=random(seed+':route:'+id+':'+j);
        const [ax,ay]=path[j];
        for(let k=0;k<16;k++){
          const angle=roll()*2*Math.PI,distance=4+roll()*5;
          if(place(ax+Math.round(distance*Math.cos(angle)),ay+Math.round(distance*Math.sin(angle)),roll,true))break;
        }
      }
    }
    for(let cy=0;cy<m.h;cy+=32)for(let cx=0;cx<m.w;cx+=32){
      const roll=random(seed+':patch:'+cx+':'+cy);
      if(roll()>.105)continue;
      for(let k=0;k<4;k++){
        if(place(cx+Math.floor(roll()*32),cy+Math.floor(roll()*32),roll,false))break;
      }
    }
    // On long journeys a whole category can miss every random draw. Try
    // one more legal verge for the missing opportunity. Daily activity and
    // weather still decide whether an animal is actually there.
    for(const {id,kind,path} of m.worldRouteLedger.values()){
      if(kind!=='towns'||path.length<300)continue;
      const nearby=new Set();
      for(let j=0;j<path.length;j+=2){
        const [x,y]=path[j];
        for(const dx of [-32,0,32])for(const dy of [-32,0,32]){
          for(const t of cells.get(cell(x+dx,y+dy))||[])
            if(t.wilderness&&Math.max(Math.abs(t.x-x),Math.abs(t.y-y))<=8)nearby.add(t.type);
        }
        if(nearby.size===3)break;
      }
      for(const type of ['animal','monster','forage']){
        if(nearby.has(type))continue;
        const roll=random(seed+':gap:'+id+':'+type);
        for(let k=0;k<240;k++){
          const [ax,ay]=path[12+Math.floor(roll()*(path.length-24))];
          const angle=roll()*Math.PI*2,distance=4+roll()*4;
          if(place(ax+Math.round(distance*Math.cos(angle)),ay+Math.round(distance*Math.sin(angle)),roll,true,type))break;
        }
      }
    }
    return homes;
  }
  // Long protected approaches leave very little wild ground. Check both
  // directions after the ordinary survey so a reachable verge can still host
  // one patch. No monsters, extra groups or alterations to existing life keys.
  function townEdges(m,seed,legal){
    const reserved=[...m.terr,...m.wilderness];
    for(const {id,kind,path} of m.worldRouteLedger.values()){
      if(kind!=='towns'||path.length<100)continue;
      for(const end of [0,1]){
        const at=j=>path[end?path.length-1-j:j];
        if(m.wilderness.some(t=>{
          if(t.type==='animal')return false;
          for(let j=0;j<90;j+=3){
            const [x,y]=at(j);
            if(Math.max(Math.abs(x-t.x),Math.abs(y-t.y))<=8)return true;
          }
          return false;
        }))continue;
        const roll=random(seed+':approach:'+id+':'+end);
        let home;
        for(let j=28;j<=98&&!home;j+=2){
          const [ax,ay]=at(j),start=Math.floor(roll()*289);
          for(let k=0;k<289;k++){
            const tile=(start+k*83)%289,dx=tile%17-8,dy=Math.floor(tile/17)-8;
            if(dx*dx+dy*dy<16)continue;
            const x=ax+dx,y=ay+dy,r=m.reg[y*m.w+x];
            if(!r||!legal(x,y,r)||reserved.some(t=>(x-t.x)**2+(y-t.y)**2<15**2))continue;
            home={x,y,r,hab:habitat(m,x,y),type:'forage',rad:5,n:1,wilderness:true,
              cropRoll:random(seed+':forage:'+r+':'+x+':'+y)()};
            m.wilderness.push(home);
            reserved.push(home);
            break;
          }
        }
      }
    }
  }
  // Reuse the original survey's identity and random draws. A shifted home
  // keeps its old journal, tame offer and per-member generation keys.
  function resettle(m,catalog,legal,shore,towns,weather){
    const groups=m.roaming||m.wilderness;
    const occupied=[...m.terr,...groups],rosters=new Map();
    const room=(x,y,r)=>extent.every(([dx,dy])=>
      legal(x+dx,y+dy,r)&&habitat(m,x+dx,y+dy)==='desert');
    for(const t of groups){
      if(t.type==='forage'){t.hab=habitat(m,t.x,t.y);continue;}
      if(t.type!=='animal')continue;
      const p=catalog.get(t.tpl);
      const accepts=(r,hab)=>{
        if(!p.regions.includes(r))return false;
        if(t.resident&&p.habitats.includes('cave'))return hab===(t.aquatic?'water':'rock');
        if(!matches(p,r,hab))return false;
        if(!p.surface||r===2&&hab==='water'&&p.habitats.includes('marsh'))return true;
        const key=r+':'+hab;
        if(!rosters.has(key))rosters.set(key,catalog.forRegion(r,hab));
        return rosters.get(key).includes(p);
      };
      // A rocky ledge alone cannot sustain a bird whose visits require ash.
      const exposed=(x,y,r)=>t.condition!=='volcanic'||weather.ashPossible(r,weather.site(r,m.ecology,x,y));
      const here=habitat(m,t.x,t.y),extensive=t.condition==='extensive';
      if(accepts(t.r,here)&&exposed(t.x,t.y,t.r)&&(!t.resident||legal(t.x,t.y,t.r))&&(!t.aquatic||shore(t))&&
         (!extensive||room(t.x,t.y,t.r))){t.hab=here;continue;}
      const desert=p.habitats.length===1&&p.habitats[0]==='desert'||t.tpl==='a4'&&t.r===5;
      const roll=random(t.schedule+':range');
      // A Cinderwick fox could only use the retired sand patches. Keep
      // that region out of the destinations for northern strays, too.
      const regions=p.id==='a4'?p.regions.filter(r=>r!==5):p.regions;
      const r=desert?3:regions.includes(t.r)?t.r:regions[Math.floor(roll()*regions.length)];
      const [x0,y0]=desert?[1690,1653]:r===t.r?[t.x,t.y]:towns[r];
      function visit(x,y){
        if(x<6||y<6||x>=m.w-6||y>=m.h-6||!legal(x,y,r))return false;
        const hab=habitat(m,x,y);
        if(!accepts(r,hab)||!exposed(x,y,r)||extensive&&!room(x,y,r))return false;
        if(occupied.some(a=>a!==t&&(x-a.x)**2+(y-a.y)**2<20**2)||
           m.sites.some(a=>a.r===r&&(x-a.x)**2+(y-a.y)**2<12**2))return false;
        if(t.aquatic&&(!['water','coast'].includes(hab)||!shore({...t,x,y,r,hab})))return false;
        t.lifeOrigin=[t.x,t.y];t.lifeRegion=t.r;
        t.x=x;t.y=y;t.r=r;t.hab=hab;
        return true;
      }
      let found=false;
      for(let n=0;n<1600&&!found;n++){
        const radius=desert?168*Math.sqrt(roll()):Math.min(520,12+n*.4)*roll();
        const angle=roll()*Math.PI*2;
        found=visit(x0+Math.round(radius*Math.cos(angle)),y0+Math.round(radius*Math.sin(angle)));
      }
      if(!found){
        const start=Math.floor(roll()*m.t.length);
        for(let j=0;j<m.t.length&&!found;j++){
          const i=(start+j)%m.t.length;
          if(m.reg[i]===r&&m.t[i]<=1)found=visit(i%m.w,Math.floor(i/m.w));
        }
      }
      if(!found)m.missingWildSites.push(p.id);
    }
  }
  return {fit,townEdges,resettle,reserveHomes,random,habitat,pick,active,matches,behavior,suitable};
})();
if(typeof module!=='undefined')module.exports=WildernessPopulation;
