/* World estate geometry and the one-time transition from abstract property. */
const Estates = (() => {
  const prices = Object.freeze({ stall:400, clearance:100 });
  const tiers = Object.freeze([
    {id:'cottage',name:'Cottage',w:5,h:5,old:[3,3],floors:1,price:4000,chest:10,shape:0},
    {id:'homestead',name:'Homestead',w:7,h:6,old:[5,4],floors:1,price:14000,chest:20,shape:4},
    {id:'great-house',name:'Great house',w:9,h:7,old:[7,5],floors:2,price:32000,chest:30,shape:7},
    {id:'manor',name:'Manor',w:12,h:9,old:[9,7],floors:3,price:60000,chest:40,shape:9},
    {id:'castle',name:'Castle',w:18,h:14,old:[14,10],floors:3,price:150000,chest:60,shape:9},
  ].map(Object.freeze));
  const names = Object.freeze(['Tallyport','Brackwater','Haverly','Four Fords','Cinderwick','Kell','Highwatch','Aldermoot']);
  const catalog = Object.freeze(names.flatMap((town,i)=>tiers.slice(0,i===7?5:4).map(tier=>
    Object.freeze({...tier,id:(i+1)+'-'+tier.id,tier:tier.id,town,style:i+1}))));
  const lookup = new Map(catalog.map(plan=>[plan.id,plan]));
  const plan = id => lookup.get(id);
  const stock = style => catalog.filter(p=>p.style===style);
  const architects=['Mara Vane','Nessa Ward','Hugh Dale','Edith Ford','Bram Voss','Anwen Flint','Runa Pine','Iona Vale'];
  const architect = style => architects[style-1] || 'Architect';
  const raisedTimberEntry=Object.freeze({deck:.48,treads:3,run:.72});
  const gradeEntry=Object.freeze({deck:0,treads:0,run:0});
  const entryProfile = plan => plan.style===2?raisedTimberEntry:gradeEntry;
  function roomLayout(plan,w,h,floor,protectedCells,obstacles=[],start=null) {
    if(plan.tier==='castle')return undefined;
    const blocked=new Set(), reserved=new Set(protectedCells.map(([x,y])=>cell(Math.floor(x),Math.floor(y))));
    const furnished=new Set(obstacles.map(([x,y])=>cell(Math.floor(x),Math.floor(y))));
    const center=Math.floor(w/2), middle=Math.floor(h/2);
    for(let y=1;y<h-1;y++)reserved.add(cell(center,y));
    const row=(y,a,b)=>Array.from({length:b-a+1},(_,i)=>[a+i,y]);
    const column=(x,a,b)=>Array.from({length:b-a+1},(_,i)=>[x,a+i]);
    const variants=[
      [...row(middle,1,center-2),...row(middle,center+2,w-2)],
      [...column(2,1,middle),...column(w-3,middle+1,h-2)],
      [...column(center-2,1,middle-1),...row(middle,1,center-2),...row(middle+1,center+2,w-2)],
      [...row(middle-1,1,center-2),...row(middle+1,center+2,w-2)],
      [...column(2,1,h-2),...column(w-3,1,h-2)],
      [...row(middle,1,center-2),...column(center-2,middle,h-2)],
      [...column(2,1,middle-1),...column(w-3,1,middle-1)],
      [...row(2,1,center-2),...row(2,center+2,w-2),...column(w-3,middle,h-2)],
    ];
    const open=(x,y)=>x>0&&x<w-1&&y>0&&y<h-1&&!blocked.has(cell(x,y))&&!furnished.has(cell(x,y));
    const entry=start||[center,h-2];
    const reachable=()=>{
      const seen=new Set([cell(...entry)]),queue=[entry];
      for(let i=0;i<queue.length;i++){
        const [x,y]=queue[i];
        for(const [dx,dy] of directions){
          const nx=x+dx,ny=y+dy,key=cell(nx,ny);
          if(open(nx,ny)&&!seen.has(key)){seen.add(key);queue.push([nx,ny]);}
        }
      }
      return seen;
    };
    const original=reachable();
    const fittingApproaches=[...furnished].map(key=>neighbors(key).filter(tile=>original.has(tile)));
    if(w===5){
      const corners=[[1,1],[3,1],[1,3],[3,3]];
      variants[plan.style-1]=[corners[(plan.style-1)%corners.length]];
    }
    for(let [x,y] of variants[plan.style-1]){
      if(floor%2)x=w-1-x;
      const key=cell(x,y);
      if(!open(x,y)||reserved.has(key))continue;
      blocked.add(key);
      const live=reachable();
      const blockedApproach=fittingApproaches.some(steps=>steps.length&&!steps.some(tile=>live.has(tile)));
      if(blockedApproach||[...original].some(tile=>!blocked.has(tile)&&!live.has(tile)))blocked.delete(key);
    }
    return Array.from({length:h},(_,y)=>Array.from({length:w},(_,x)=>blocked.has(cell(x,y))?'#':'.').join(''));
  }
  // These parts describe occupied volumes above the foundation. Terraces keep
  // the original physical deck and perimeter, including the route to stairs.
  function structure(plan,w=plan.w,h=plan.h) {
    const full={x:0,y:0,w,h};
    const levels=Array.from({length:plan.floors},()=>({covered:[full],terraces:[]}));
    if(plan.floors<2||w!==plan.w||h!==plan.h)return levels;
    const wide=plan.tier==='manor';
    const top=levels.at(-1);
    const apron=wide?(plan.style===3?3:2.3):1.65;
    if(plan.tier==='castle'||[2,4,8].includes(plan.style)||plan.style===3&&wide){
      // U-shaped keep, lodge gallery or trade court. The front apron stays
      // accessible all the way across and its outside edge remains guarded.
      const wing=plan.tier==='castle'?4.1:plan.style===3?3.25:wide?2.4:1.85;
      const farWing=[2,3].includes(plan.style)?wing+1.15:wing;
      top.covered=[{x:0,y:0,w,h:h-apron},{x:0,y:h-apron,w:wing,h:apron},
        {x:w-farWing,y:h-apron,w:farWing,h:apron}];
      top.terraces=[{x:wing,y:h-apron,w:w-wing-farWing,h:apron}];
      if(plan.floors===3){
        const recess=apron*.51, left=wing+.44, right=farWing+.44;
        levels[1]={covered:[{x:0,y:0,w,h:h-recess},{x:0,y:h-recess,w:left,h:recess},
          {x:w-right,y:h-recess,w:right,h:recess}],
        terraces:[{x:left,y:h-recess,w:w-left-right,h:recess}]};
      }
    }else{
      // L-shaped wing with a setback. The open northwest corner stays a
      // furnished loggia. The southern stair and approach keep their cover.
      const wing=wide?(plan.style===5?4.7:3.7):2.8;
      const depth=plan.style===7?1.65:apron;
      top.covered=[{x:wing,y:0,w:w-wing,h:depth},{x:0,y:depth,w,h:h-depth}];
      top.terraces=[{x:0,y:0,w:wing,h:depth}];
      if(plan.floors===3){
        const x=wing*.69,y=depth*.57;
        levels[1]={covered:[{x,y:0,w:w-x,h:y},{x:0,y,w,h:h-y}],terraces:[{x:0,y:0,w:x,h:y}]};
      }
    }
    return levels;
  }
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const cell = (x,y) => x+','+y;
  // Legacy parcels measured cell offsets from the far edge of the house.
  const plotOrigin = home => home.blueprint ? [home.x,home.y] : [home.x+home.w+2,home.y+home.h+2];
  const xy = key => key.split(',').map(Number);
  const rect = (x,y,w,h) => Array.from({length:w*h},(_,i)=>cell(x+i%w,y+Math.floor(i/w)));
  function setback(x,y,w,h) {
    const foundation=new Set(rect(x,y,w,h));
    return rect(x-1,y-1,w+2,h+2).filter(key=>!foundation.has(key));
  }
  const neighbors = key => {
    const [x,y]=xy(key);
    return directions.map(([dx,dy])=>cell(x+dx,y+dy));
  };
  function validHome(home,width,height) {
    const blueprint=plan(home.blueprint);
    const valid=key=>{
      if(typeof key!=='string'||!/^\d+,\d+$/.test(key))return false;
      const [x,y]=xy(key);
      return x>=2&&y>=2&&x<width-2&&y<height-2;
    };
    const matching = blueprint && (home.w===blueprint.w&&home.h===blueprint.h ||
      !home.layout&&home.w===blueprint.old[0]&&home.h===blueprint.old[1]);
    return !!matching&&Number.isSafeInteger(home.x)&&Number.isSafeInteger(home.y)&&
      valid(cell(home.x,home.y))&&valid(cell(home.x+home.w-1,home.y+home.h))&&
      Object.values(home.cleared||{}).every(o=>valid(o?.key)&&Number.isInteger(o.scenery)&&o.scenery>0&&o.scenery<7)&&
      Object.values(home.stalls||{}).every(s=>typeof s?.id==='string'&&Number.isSafeInteger(s.x)&&
        Number.isSafeInteger(s.y)&&rect(s.x,s.y,2,3).every(valid)&&valid(cell(s.x,s.y+3)));
  }
  function normalizeDeeds(slot) {
    if (!Array.isArray(slot.deeds)) return;
    const used = new Set();
    const reserved = new Set(slot.deeds.map(deed => deed?.uid).filter(uid => typeof uid === 'string' && uid));
    slot.deeds.forEach((deed, index) => {
      if (!deed || typeof deed !== 'object' || Array.isArray(deed)) return;
      if (typeof deed.uid !== 'string' || !deed.uid || used.has(deed.uid)) {
        let next = index;
        while (reserved.has('legacy-' + next)) next++;
        deed.uid = 'legacy-' + next;
        reserved.add(deed.uid);
      }
      used.add(deed.uid);
    });
  }
  function preservePaidEstates(world) {
    const modern = world.homes?.some(home => plan(home?.blueprint)
      || (home?.id && Number.isFinite(home.x) && Number.isFinite(home.y)))
      || world.slots?.some(slot => slot?.deeds?.some(deed => plan(deed?.blueprint)))
      || Object.keys(world.farm?.parcels||{}).length||Object.keys(world.farm?.stable?.animals||{}).length
      || world.farm?.stable?.capacity>0||Object.values(world.farm?.sightings || {}).some(sighting => sighting?.attempt);
    if (modern) world.estateVersion = 1;
    else if (world.estateVersion !== 1) {
      // Shape/material scrolls still have a working placement path.
      const deeds = world.slots.map(slot => slot?.deeds);
      resetLegacy(world, () => null);
      deeds.forEach((list, index) => { if (Array.isArray(list)) world.slots[index].deeds = list; });
    }
    for (const slot of world.slots || []) if (slot) normalizeDeeds(slot);
  }
  function resetLegacy(world, regionAt = n => n) {
    if (world.estateVersion===1) return world;
    const removed = new Set((world.homes||[]).map(h=>h?.id).filter(Boolean));
    world.estateVersion=1;
    world.homes=[];
    if (world.atlas && removed.has(world.atlas.homeId)) world.atlas.homeId=null;
    if (world.farm) {
      const f=world.farm;
      f.parcels={}; f.workers={}; f.chests={}; f.stable={capacity:0,animals:{},stalls:{}};
      for (const sight of Object.values(f.sightings||{})) if (sight) delete sight.attempt;
    }
    for (const slot of world.slots||[]) {
      if (!slot) continue;
      delete slot.deeds;
      delete slot.homes;
      if (removed.has(slot.interior?.id)||removed.has(slot.interior?.id?.replace?.(/^estate:/,''))) {
        slot.pos=regionAt(slot.region);
        slot.interior=null;
      }
      if (removed.has(slot.cartography?.waypoint?.id)) delete slot.cartography.waypoint;
    }
    return world;
  }
  return {catalog,plan,stock,architect,structure,entryProfile,roomLayout,prices,cell,xy,plotOrigin,rect,setback,neighbors,validHome,resetLegacy,normalizeDeeds,preservePaidEstates};
})();
if (typeof module!=='undefined') module.exports = Estates;
