/* Deterministic presentation ecology. This module never writes physical world data. */
const Landscape = (() => {
  const CHUNK = 16, MAX_CHUNK = 110;
  const families = [null, 'Coastal oak / silver birch', 'Willow / black alder',
    'Holm oak / cypress', 'Oak / orchard apple', 'Ash / mountain rowan',
    'Giant mushroom / pale birch', 'Scots pine / mountain spruce', 'Beech / lime'];
  function hash(x,y,s=0) {
    let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,2147483647);
    n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296;
  }
  function field(x,y,s) {
    const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;
    const f=u*u*(3-2*u),g=v*v*(3-2*v);
    return (hash(a,b,s)*(1-f)+hash(a+1,b,s)*f)*(1-g)+(hash(a,b+1,s)*(1-f)+hash(a+1,b+1,s)*f)*g;
  }
  function tree(x,y,r=1,biome=r,appearance) {
    const grove=field(x/11,y/11,271),species=appearance?.species??(hash(x,y,272)<(r===4?.28:r===8?.55:.42)?1:0);
    const age=hash(x,y,273),stage=age<(grove<.38?.26:.08)?0:age<.34?1:age<.95?2:3;
    const fallbackKey='tree'+(species*4+stage),variant=hash(x,y,289);
    const key=r===6&&species===0&&stage>=2&&variant<.58
      ? variant<.31?'tree-shelfcap':'tree-inkcap'
      : fallbackKey;
    const alternate=stage===2&&(r===1||r===4||r===2&&species===1)&&variant<.48;
    return {x,y,r,species,stage,key,fallbackKey,alternate,
      scale:(.89+hash(x,y,274)*.23)*(r===6 ? .87 : appearance?.stunted ? .72 : 1),
      width:(alternate?.78:.87)+hash(x,y,275)*.21,
      flip:hash(x,y,276)<.5,grove,biome,
      snag:appearance?.snag||false, snowless:r===7};
  }
  const family=(region,biome)=>biome>=1&&biome<=8?biome:biome===9?3:biome===10?7:region||1;
  // Keep the original blocking foot. Exposed dunes rarely support a tall
  // dead trunk. Alternate broken sandstone and smaller thorny survivors.
  const duneCuts=['sc_sandstone0','sc_sandstone1','rock0','rock1','sc_cactus0','sc_cactus1','sc_cactus2','sc_thorn'];
  function treeFamily(x,y,habitat,base,moisture,north) {
    const u=hash(x,y,297);
    if(habitat==='desert'||habitat==='volcanic')
      return {region:5,species:0,stunted:true,snag:habitat==='desert'||u<.14};
    if(habitat==='ridge'||habitat==='alpine')return {region:7,stunted:habitat==='ridge'};
    if(habitat==='scrub'&&north?.border&&north.region!==3)return north;
    if(habitat==='scrub')return u<.18?{region:5,species:0,stunted:true}:{region:3,stunted:true};
    if(north)return north;
    if(habitat==='marsh'||habitat==='lake'||habitat==='river')return {region:2};
    if(habitat==='coast')return {region:base===3?3:1};
    if(habitat==='forest'||habitat==='meadow'){
      if(moisture>.67&&u<(moisture-.67)*2.5)return {region:2,species:u<.09?0:1};
      if((base===1||base===4)&&u<.28)return {region:1,species:1};
      if((base===3||base===5)&&moisture>.46)return {region:1};
      if(base===4)return {region:4,species:u>.94?1:0};
    }
    return {region:base};
  }
  function shrub(x,y,r,habitat) {
    const dry=habitat==='desert'||habitat==='scrub',cold=habitat==='ridge'||habitat==='alpine';
    const region=dry?3:cold?7:habitat==='volcanic'?5:habitat==='marsh'?2:
      r===8&&habitat!=='town'?1:family(1,r);
    const slot=region===6||region===5?1:region===8||hash(x,y,298)<.69?0:1;
    return {x,y,r:region,key:'detail'+slot,scale:.89+.15*hash(x,y,299),slot,blocking:true,
      flip:hash(x,y,300)<.5};
  }
  function flower(x,y,r,habitat) {
    if(['desert','ridge','volcanic','lake','river'].includes(habitat))return null;
    const region=habitat==='marsh'?2:habitat==='scrub'?3:habitat==='alpine'?7:family(1,r);
    const slot=region===4||region===8||region===5?3:region===6?0:1;
    return {x,y,r:region,key:'detail'+slot,scale:.44+.2*hash(x,y,301),slot,annual:true,
      flip:hash(x,y,302)<.5};
  }
  // Bands are shared by a whole drift. An individual plant never moves or rolls again.
  const SHORT_BAND=6;
  function sward(habitat,wet,edge,moisture,drift) {
    const bare=habitat==='desert'||habitat==='volcanic'||habitat==='ridge';
    const dry=bare||habitat==='scrub'||moisture<.29;
    const bank=!bare&&(habitat==='marsh'||wet&&habitat!=='coast'&&!dry);
    const mown=edge||habitat==='town'||habitat==='coast'||habitat==='alpine';
    const height=mown||bare ? SHORT_BAND : bank ? (drift>.52?28:20) : dry ? 10 :
      drift>.8 ? 22 : drift>.55 ? 16 : 11;
    const rush=bank&&height>10;
    return {r:rush?2:dry?5:1,slot:rush||dry?2:3,height};
  }
  function growth(o,s,snow=0) {
    if(!s)return 1;
    if(o.annual)return o.r===6?s.autumn+.45*s.spring:s.spring+s.summer;
    if(o.grass)return (1-.29*s.spring-.07*s.autumn-(o.r===2?.43:.55)*s.winter)*(1-.28*snow);
    if(o.slot===2&&o.r!==5)return 1-.25*s.spring-.78*s.winter;
    return 1;
  }
  // These read-only maps keep construction order independent of camera travel.
  // Cache hits leave the FIFO alone. Only a cold lookup reconstructs an object.
  function view(records,w,limit,expand) {
    const cache=new Map(),slots=[];
    let next=0;
    return {
      get size(){return records.size;},
      has(key){return records.has(key);},
      get(key){
        const record=records.get(key);
        if(record===undefined)return;
        const hit=cache.get(key);
        if(hit)return hit;
        const value=expand(w,record,key);
        if(slots.length===limit)cache.delete(slots[next]);
        slots[next]=key;next=(next+1)%limit;
        cache.set(key,value);
        return value;
      },
      keys(){return records.keys();},
      *values(){for(const k of records.keys())yield this.get(k);},
      *entries(){for(const k of records.keys())yield [k,this.get(k)];},
      [Symbol.iterator](){return this.entries();},
      forEach(fn,receiver){for(const k of records.keys())fn.call(receiver,this.get(k),k,this);}
    };
  }
  // A tree keeps the region (4 bits), biome byte, optional species + 1 (2),
  // two appearance flags and optional dune cut + 1. The cell is its map key.
  const STUNTED=1<<14,SNAG=1<<15;
  function expandTree(w,record,i) {
    const code=typeof record==='number'?record:record.code;
    const x=i%w,y=Math.floor(i/w),species=code>>>12&3;
    const t=tree(x,y,code&15,code>>>4&255,{
      species:species?species-1:undefined,stunted:!!(code&STUNTED),snag:!!(code&SNAG)});
    const cut=(code>>>16)-1;
    if(cut>=0){
      t.dryCut=duneCuts[cut];
      t.scale=(cut<2?.51:.64)+hash(x,y,331)*.34;
    }
    // Orchard paint overrides the original tree but keeps its fallback and width.
    if(typeof record!=='number'){
      const stage=hash(x,y,291)<.15?1:hash(x,y,292)<.13?3:2;
      Object.assign(t,{r:4,species:1,stage,key:'tree'+(4+stage),scale:.76+hash(x,y,293)*.12,
        alternate:stage===2&&hash(x,y,294)<.43,orchard:record.orchard,snowless:false});
    }
    return t;
  }
  // A detail stores the integer anchor relative to its *drawn* chunk. Either
  // axis can be 16 when a negative offset crosses an edge, hence five bits
  // each. Next come region (4), slot (3), flags and the unscaled grass band.
  const GROUND=1<<17,TENDED=1<<18,ANNUAL=1<<19;
  const detailX=(x,y)=>x+(hash(x,y,283)-.5)*.74,detailY=(x,y)=>y+(hash(x,y,284)-.5)*.86;
  function expandChunk(w,chunk) {
    const out=[];
    for(const code of chunk.items){
      const x=chunk.x+(code&31),y=chunk.y+(code>>>5&31),anchor=y*w+x;
      const r=code>>>10&15,slot=code>>>14&7,key='detail'+slot,annual=!!(code&ANNUAL);
      if(code&TENDED){
        out.push({x,y,r,key,slot,ground:false,tended:true,annual,scale:.7,flip:slot===0,anchor});
        continue;
      }
      const ground=!!(code&GROUND),height=code>>>20;
      const o={x:detailX(x,y),y:detailY(x,y),r,key,ground,
        scale:ground?.9+hash(x,y,285)*.55:.62+hash(x,y,285)*.48,
        flip:hash(x,y,286)<.5,slot,anchor};
      if(annual)o.annual=true;
      if(height){
        o.grass=true;o.pattern=Math.floor(hash(x,y,303)*3);
        o.height=height*(.8+hash(x,y,304)*.38);
        o.span=(height===SHORT_BAND?.45:1)*(.63+hash(x,y,305)*.49);
      }
      out.push(o);
    }
    return out;
  }
  function build(m) {
    const chunks=new Map(),trees=new Map(),trails=[],orchards=[],stats={trees:0,details:0,ground:0,gardens:0,regions:Array(9).fill(0)};
    const buildingCells=new Set(), climate={};
    const northern=m.north&&(typeof NorthernBiomes==='undefined'?require('./northern_biomes'):NorthernBiomes);
    const paintFamily=(x,y,reg,biome)=>{
      const patch=m.north?.border?.(x,y,reg);
      if(patch)return {region:patch,stunted:patch===3,border:true};
      return northern?.northern(reg)?northern.foliage(x,y,reg,biome,m.north.at(x,y,climate)):null;
    };
    for(const b of m.blds||[])for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)buildingCells.add(y*m.w+x);
    const add=(x,y,r,slot,flags,height=0)=>{
      const cx=Math.floor((flags&TENDED?x:detailX(x,y))/CHUNK);
      const cy=Math.floor((flags&TENDED?y:detailY(x,y))/CHUNK),key=cx+','+cy;
      let chunk=chunks.get(key);
      if(!chunk){chunk={x:cx*CHUNK,y:cy*CHUNK,items:[]};chunks.set(key,chunk);}
      if(chunk.items.length>=MAX_CHUNK)return;
      chunk.items.push((x-chunk.x)|((y-chunk.y)<<5)|(r<<10)|(slot<<14)|flags|(height<<20));
      stats.details++;stats.regions[r]++;
      if(flags&GROUND)stats.ground++;
      if(flags&TENDED)stats.gardens++;
    };
    const inside=(x,y)=>x>1&&y>1&&x<m.w-2&&y<m.h-2;
    const free=(x,y)=>{if(!inside(x,y))return false;const i=y*m.w+x;
      return m.t[i]<2&&!m.keep[i]&&!m.solid[i]&&!m.o[i]&&!buildingCells.has(i)&&
        !m.doorApproaches?.has(i)&&!m.rockTravelLandings?.has(i)&&!m.occ?.has(i);};
    const gardenFree=(x,y)=>{if(!inside(x,y))return false;const i=y*m.w+x;
      return !buildingCells.has(i)&&m.t[i]<2&&!m.solid[i]&&!m.o[i]&&!m.doorApproaches?.has(i)
        &&!m.rockTravelLandings?.has(i)&&!m.occ?.has(i)
        &&!(m.props||[]).some(p=>Math.hypot(p.x-x,p.y-y)<1.1)
        &&!(m.fields||[]).some(([a,b,w,h])=>x>=a&&x<a+w&&y>=b&&y<b+h);};
    for(let y=2;y<m.h-2;y++)for(let x=2;x<m.w-2;x++){
      const i=y*m.w+x,b=m.b[i],reg=m.reg[i],existingTree=m.o[i]>0&&m.o[i]<4;
      // Reject water and empty ground before consulting the sparse building,
      // door and actor maps. Every accepted plant keeps its coordinate hash.
      if(!existingTree&&m.t[i]>=2)continue;
      const u=hash(x,y,281);
      if(!existingTree&&(u>.46||!free(x,y)))continue;
      const base=family(reg,m.ecology&&b===9?reg:b);
      if(existingTree&&!buildingCells.has(i)){
        const habitat=m.ecology?.at(x,y);
        const appearance=treeFamily(x,y,habitat,base,m.ecology?.moisture(x,y)??.5,paintFamily(x,y,reg,b));
        let code=appearance.region|(b<<4)|(((appearance.species??-1)+1)<<12)|
          (appearance.stunted?STUNTED:0)|(appearance.snag?SNAG:0);
        if(habitat==='desert'&&hash(x,y,329)<.93){
          const draw=hash(x,y,330),rocky=field(x/12,y/12,332)>.51;
          const outcrop=rocky ? .21 : .04;
          const index=draw<outcrop ? Math.floor(2*draw/outcrop) :
            draw<.49 ? 2+(hash(x,y,333)<.5?0:1) : draw<.7 ? 4+Math.floor(hash(x,y,334)*3) : 7;
          code|=(index+1)<<16;
        }
        trees.set(i,code);stats.trees++;
      }
      if(existingTree)continue;
      const wet=m.t[i-m.w]===4||m.t[i+m.w]===4||m.t[i-1]===4||m.t[i+1]===4;
      const habitat=m.ecology?.at(x,y);
      const bare=habitat==='desert'||habitat==='volcanic'||habitat==='ridge';
      const drift=field((x+y*.38)/11,y/5,311);
      let nearTree=false,edge=false;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        const j=(y+dy)*m.w+x+dx,v=m.o[j];
        if(v>0&&v<4)nearTree=true;
        if(!edge&&(m.t[j]===2||m.keep[j]||m.occ?.has(j)))edge=true;
      }
      if(!nearTree&&!edge&&!bare)for(let dy=-2;dy<=2&&!nearTree;dy++)for(let dx=-2;dx<=2;dx++){
        if(Math.abs(dx)<2&&Math.abs(dy)<2)continue;
        const v=m.o[(y+dy)*m.w+x+dx];if(v>0&&v<4){nearTree=true;break;}
      }
      const margin=wet||habitat==='marsh';
      const threshold=bare ? .023 : edge ? .11 : margin ? .38 :
        nearTree ? (field(x/11,y/11,271)>.48 ? .38 : .18) :
        habitat==='scrub'||habitat==='alpine' ? .11 :
        drift>.63 ? .46 : drift>.45 ? .2 : .042;
      if(u>threshold)continue;
      const appearance=paintFamily(x,y,reg,b);
      let r=habitat==='scrub'?3:habitat==='alpine'?7:appearance?.region??base;
      const a=hash(x,y,282),ground=!edge&&!bare&&nearTree&&a<.43;
      let slot=ground?(a<.29?4:5):nearTree?(a<.57?2:a<.72?0:a<.87?1:a<.95?6:7):(a<.4?3:a<.7?0:1);
      let grass;
      if(edge||bare||!ground&&(margin||!nearTree&&a<.88||nearTree&&a>.70&&a<.83)){
        grass=sward(habitat,wet,edge,m.ecology?.moisture(x,y)??.5,drift);
        r=grass.r;slot=grass.slot;
      }
      if(r===8&&slot===0)slot=1; // Clipped box belongs to tended gardens.
      const annual=!grass&&(slot===0&&r===6||slot===3&&[4,5,8].includes(r));
      add(x,y,r,slot,(ground?GROUND:0)|(annual?ANNUAL:0),grass?.height);
    }
    // Tended clusters sit outside physical homestead footprints, away from roads and thresholds.
    const gardens=[...(m.sites||[]).filter(s=>s.kind==='home'),...(m.props||[]).filter(p=>/^tree[0-2]$/.test(p.kind)).map(p=>({...p,planted:true}))];
    for(const st of gardens)for(const [dx,dy]of st.planted?(st.gardenBeds||[[-1,-1],[1,-1]]):[[-4,0],[-4,2],[5,3],[6,3],[5,5]]){
      const x=Math.round(st.x+dx),y=Math.round(st.y+dy);if(!gardenFree(x,y))continue;
      const annual=dx<0?st.r===6:[4,5,8].includes(st.r);
      add(x,y,st.r||1,dx<0?0:3,TENDED|(annual?ANNUAL:0));
    }
    // Short worn approaches follow actual open cells to an existing road. No
    // shortcut is painted across a wall, water, trunk or an unreachable gap.
    for(const st of m.sites||[])if(st.kind==='home'||st.kind==='camp'){
      const sx=Math.round(st.x),sy=Math.round(st.y+1),start=sy*m.w+sx;
      if(!inside(sx,sy)||m.solid[start])continue;
      const parents=new Map([[start,-1]]),queue=[start];let end=-1;
      for(let head=0;head<queue.length&&head<900;head++){
        const i=queue[head],x=i%m.w,y=Math.floor(i/m.w);
        if(m.t[i]===2){end=i;break;}
        for(const [dx,dy]of [[0,1],[1,0],[-1,0],[0,-1]]){
          const nx=x+dx,ny=y+dy,j=ny*m.w+nx;
          if(!inside(nx,ny)||Math.hypot(nx-sx,ny-sy)>18||parents.has(j)||m.solid[j]||m.t[j]>2)continue;
          parents.set(j,i);queue.push(j);
        }
      }
      if(end>=0){const points=[];for(let i=end;i!==-1;i=parents.get(i))points.push([i%m.w+.5,Math.floor(i/m.w)+.75]);
        if(points.length>2&&points.length<=32)trails.push({r:st.r,points});}
    }
    // Tended fruit rows reuse real, already-blocked trunks south of suitable
    // farms. No tree, route or saved plot is physically moved or introduced.
    const orchardRoots=[];
    for(const st of m.sites||[])if(st.kind==='home'&&['farmer','beekeeper'].includes(st.role)&&[1,3,4,8].includes(st.r)){
      const rows=new Map();
      for(const [i,code]of trees){
        if(typeof code!=='number'||![1,3,4,8].includes(code&15))continue;
        const x=i%m.w,y=Math.floor(i/m.w);
        if(Math.abs(x-st.x)>23||y<st.y+4||y>st.y+27)continue;
        if(m.ecology&&!['forest','meadow','town'].includes(m.ecology.at(x,y)))continue;
        if(m.seen&&![-m.w,m.w,-1,1].some(d=>m.seen[i+d]&&!m.solid[i+d]))continue;
        const row=rows.get(y)||[];row.push([i,{x,y,code}]);rows.set(y,row);
      }
      const ranked=[...rows.values()].filter(row=>row.length>=3).sort((a,b)=>b.length-a.length||a[0][1].y-b[0][1].y);
      if(!ranked.length)continue;
      const first=ranked[0],next=ranked.find(row=>Math.abs(row[0][1].y-first[0][1].y)>=2&&Math.abs(row[0][1].y-first[0][1].y)<=6);
      const selected=[first,...(next?[next]:[])].map(row=>row.sort((a,b)=>a[1].x-b[1].x).slice(0,6));
      const orchard={id:st.id||'orchard-'+st.x+'-'+st.y,r:st.r,rows:[]};
      for(const row of selected){const points=[];
        for(const [i,t]of row){
          trees.set(i,{code:t.code,orchard:orchard.id});
          points.push([t.x,t.y]);orchardRoots.push([t.x,t.y]);
        }orchard.rows.push(points);
      }orchards.push(orchard);
    }
    const orchardClear=new Set();for(const [x,y]of orchardRoots)for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)orchardClear.add((y+dy)*m.w+x+dx);
    const trailCells=new Set(trails.flatMap(t=>t.points.map(([x,y])=>Math.floor(y)*m.w+Math.floor(x))));
    // Apply exclusions after the original density cap. Each chunk gets an
    // ordered view into one shared buffer with no live terrain dependency.
    const codes=new Uint32Array(stats.details);
    let end=0;
    for(const chunk of chunks.values()){
      const start=end;
      for(const code of chunk.items){
        const anchor=(chunk.y+(code>>>5&31))*m.w+chunk.x+(code&31);
        if(code&GROUND||!orchardClear.has(anchor)&&!trailCells.has(anchor))codes[end++]=code;
        else {stats.details--;stats.regions[code>>>10&15]--;if(code&TENDED)stats.gardens--;}
      }
      chunk.items=codes.subarray(start,end);
    }
    return {chunks:view(chunks,m.w,64,expandChunk),trees:view(trees,m.w,1024,expandTree),
      trails,orchards,stats,buildingCells};
  }
  function visible(data,x0,y0,x1,y1) {
    const out=[];if(!data)return out;
    for(let y=Math.floor(y0/CHUNK);y<=Math.floor(y1/CHUNK);y++)for(let x=Math.floor(x0/CHUNK);x<=Math.floor(x1/CHUNK);x++)
      for(const o of data.chunks.get(x+','+y)||[])if(o.x>=x0&&o.x<=x1&&o.y>=y0&&o.y<=y1)out.push(o);
    return out;
  }
  function alpha(bounds,actors) {
    let coverage=0;
    for(const a of actors){
      const overlap=Math.min(a.x-bounds.x-2,bounds.x+bounds.w-2-a.x,a.y-bounds.y-2,
        bounds.y+bounds.h-6-a.y,bounds.foot-3-a.foot);
      coverage=Math.max(coverage,Math.min(1,overlap/7));
    }
    return coverage===1?.16:1-.84*coverage*coverage*(3-2*coverage);
  }
  return {families,CHUNK,MAX_CHUNK,hash,field,family,tree,shrub,flower,growth,build,visible,alpha};
})();
if(typeof module!=='undefined')module.exports=Landscape;
