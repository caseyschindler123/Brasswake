/* World estate geometry and the one-time transition from abstract property. */
const Estates = (() => {
  const prices = Object.freeze({ land:25, stall:400, clearance:100 });
  const tiers = Object.freeze([
    {id:'cottage',name:'Cottage',w:3,h:3,lotW:7,lotH:7,floors:1,price:4000,chest:10,shape:0},
    {id:'homestead',name:'Homestead',w:5,h:4,lotW:9,lotH:8,floors:1,price:14000,chest:20,shape:4},
    {id:'great-house',name:'Great house',w:7,h:5,lotW:13,lotH:11,floors:2,price:32000,chest:30,shape:7},
    {id:'manor',name:'Manor',w:9,h:7,lotW:17,lotH:13,floors:3,price:60000,chest:40,shape:9},
    {id:'castle',name:'Castle',w:14,h:10,lotW:22,lotH:18,floors:3,price:150000,chest:60,shape:9},
  ].map(Object.freeze));
  const names = Object.freeze(['Tallyport','Brackwater','Haverly','Four Fords','Cinderwick','Kell','Highwatch','Aldermoot']);
  const catalog = Object.freeze(names.flatMap((town,i)=>tiers.slice(0,i===7?5:4).map(tier=>
    Object.freeze({...tier,id:(i+1)+'-'+tier.id,tier:tier.id,town,style:i+1}))));
  const lookup = new Map(catalog.map(plan=>[plan.id,plan]));
  const plan = id => lookup.get(id);
  const stock = style => catalog.filter(p=>p.style===style);
  const architects=['Mara Vane','Nessa Ward','Hugh Dale','Edith Ford','Bram Voss','Anwen Flint','Runa Pine','Iona Vale'];
  const architect = style => architects[style-1] || 'Architect';
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const cell = (x,y) => x+','+y;
  const xy = key => key.split(',').map(Number);
  const rect = (x,y,w,h) => Array.from({length:w*h},(_,i)=>cell(x+i%w,y+Math.floor(i/w)));
  const neighbors = key => {
    const [x,y]=xy(key);
    return directions.map(([dx,dy])=>cell(x+dx,y+dy));
  };
  function flood(start, cells) {
    const seen = new Set();
    if (!cells.has(start)) return seen;
    const queue = [start];
    seen.add(start);
    for (const key of queue) for (const next of neighbors(key)) {
      if (cells.has(next) && !seen.has(next)) { seen.add(next); queue.push(next); }
    }
    return seen;
  }
  function starter(blueprint,x,y) {
    const lotX=x-Math.floor((blueprint.lotW-blueprint.w)/2);
    const lotY=y-Math.floor((blueprint.lotH-blueprint.h)/2);
    return rect(lotX,lotY,blueprint.lotW,blueprint.lotH);
  }
  function boundary(cells) {
    return [...cells].flatMap(from=>neighbors(from).flatMap((to,side)=>cells.has(to)?[]:[{from,to,side}]));
  }
  function seedGate(door, cells, walkable, exits, preferred) {
    const reached = flood(door,walkable);
    const edges=boundary(cells).filter(e=>reached.has(e.from)&&exits(e.to));
    return edges.find(e=>e.from===preferred?.from&&e.to===preferred?.to) ||
      edges.find(e=>e.side===2 && xy(e.from)[0]===xy(door)[0]) || edges[0] || null;
  }
  function validHome(home,width,height) {
    const blueprint=plan(home.blueprint);
    const valid=key=>{
      if(typeof key!=='string'||!/^\d+,\d+$/.test(key))return false;
      const [x,y]=xy(key);
      return x>=2&&y>=2&&x<width-2&&y<height-2;
    };
    if(!blueprint||home.w!==blueprint.w||home.h!==blueprint.h||
      !valid(cell(home.x,home.y))||!valid(cell(home.x+home.w-1,home.y+home.h))||
      !Array.isArray(home.land)||home.land.length>4096||!home.land.every(valid))return false;
    const cells=new Set(home.land);
    return rect(home.x,home.y,home.w,home.h).every(key=>cells.has(key)) &&
      valid(home.gate?.from)&&cells.has(home.gate.from)&&valid(home.gate.to)&&!cells.has(home.gate.to)&&
      neighbors(home.gate.from).includes(home.gate.to)&&
      Object.values(home.cleared||{}).every(o=>valid(o?.key)&&Number.isInteger(o.scenery)&&o.scenery>0&&o.scenery<7)&&
      Object.values(home.stalls||{}).every(s=>typeof s?.id==='string'&&valid(cell(s.x,s.y))&&
        rect(s.x,s.y,2,3).every(key=>cells.has(key)));
  }
  function quote({kind,owned=[],request,footprint=[],fixed=[],door,preferred,read,exit}) {
    const prior = new Set(owned);
    const cells = new Set([...prior,...request]);
    const objects = new Map();
    const errors = [];
    if (cells.size>4096) return {why:'extent',errors,price:0,objects:[],cells:[...cells]};
    if (!cells.size || flood(cells.values().next().value,cells).size!==cells.size)
      return {why:'disconnected',errors,price:0,objects:[],cells:[...cells]};
    const building = new Set(footprint), reserved = new Set(fixed);
    const walkable = new Set();
    for (const key of cells) {
      const construction=building.has(key);
      const {why,object,impassable}=read(key,construction,prior.has(key));
      if (why || construction && reserved.has(key)) errors.push({key,why:why||'occupied'});
      if (construction && object && !why) objects.set(object.id,object);
      if (!why&&!impassable&&!construction&&!reserved.has(key)) walkable.add(key);
    }
    if (footprint.some(key=>!cells.has(key))) errors.push({why:'property'});
    const gate = errors.length ? null : seedGate(door,cells,walkable,exit,preferred);
    const added = cells.size-prior.size;
    const price = (kind==='land'?added*prices.land:kind==='stall'?prices.stall:0) + objects.size*prices.clearance;
    return {kind,why:errors[0]?.why||(!gate?'path':null),errors,cells:[...cells],
      gate,edges:boundary(cells),objects:[...objects.values()],added,price};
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
  return {catalog,plan,stock,architect,prices,cell,xy,rect,starter,boundary,neighbors,flood,quote,validHome,resetLegacy};
})();
if (typeof module!=='undefined') module.exports = Estates;
