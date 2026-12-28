/* Household profession data and rules. Time values are foreground milliseconds. */
const FarmTamingCatalog=typeof TamingCatalog==='undefined'?require('./taming_catalog'):TamingCatalog;
const Farm = (() => {
  const markets = typeof RegionalMarkets === 'undefined' ? require('./regional_markets') : RegionalMarkets;
  const seasons = typeof FarmSeasons==='undefined'?require('./farm_seasons'):FarmSeasons;
  const ecology = typeof OutdoorEcology === 'undefined' ? require('./outdoor_ecology') : OutdoorEcology;
  const minute = 60000, day = 12 * minute;
  const crops = {
    oats: {name:'Oats', sample:'Oat bundle', gate:0, circle:1, time:12, price:4, demand:10, band:0, regions:[4,1,2,5,6,7,8], habitat:'Open verges and meadows', color:'#d6af64'},
    clover: {name:'Dusk clover', sample:'Dusk clover sprig', gate:15, circle:2, time:18, price:8, demand:3, band:1, regions:[2], habitat:'Wet banks', color:'#b5a4d0', carrier:'b205'},
    carrot: {name:'Hill carrot', sample:'Hill carrot', gate:30, circle:3, time:18, price:6, demand:6, band:0, regions:[3], habitat:'Open slopes', color:'#e88744', carrier:'a24'},
    pear: {name:'Ember pear', sample:'Ember pear', gate:45, circle:4, time:24, price:12, demand:3, band:1, regions:[5], habitat:'Dry terraces', color:'#df8959', carrier:'b503'},
    barley: {name:'Frost barley', sample:'Frost barley', gate:60, circle:5, time:24, price:14, demand:6, band:1, regions:[7], habitat:'Snow clearings', color:'#9fc8d8', carrier:'a36'},
    silverthorn: {name:'Silverthorn', sample:'Silverthorn resin', gate:75, circle:6, time:36, price:24, demand:1, band:2, regions:[6], habitat:'Crystal cavern margins', color:'#bccec2', carrier:'cave-moth', poison:[.25,18]},
    duskflower: {name:'Duskflower', sample:'Duskflower petals', gate:85, circle:7, time:48, price:36, demand:1, band:3, regions:[2], habitat:'Shaded pools', color:'#8657b3', carrier:'b204'},
    glassbell: {name:'Glassbell', sample:'Glassbell flower', gate:95, circle:8, time:48, price:40, demand:1, band:3, regions:[7], habitat:'Sheltered mountain ledges', color:'#98edec', carrier:'b702', poison:[.35,30]},
  };
  const animals = {
    pony:{name:'Pack pony', region:4, gate:0, circle:1, rarity:0, food:'oats', trust:2, chance:1, guarantee:1, sprite:'s4', speed:1.2, cargo:12, habitat:'Open fields',habitats:['ground','hedge']},
    hart:{name:'Marsh hart', region:2, gate:30, circle:3, rarity:2, food:'clover', trust:3, chance:.25, guarantee:6, sprite:'a2', speed:1.35, habitat:'Reed banks',habitats:['bank','ground','shallows']},
    ram:{name:'Hill ram', region:3, gate:45, circle:4, rarity:1, food:'carrot', trust:3, chance:.6, guarantee:3, sprite:'a17', speed:1.15, cargo:20, habitat:'Grassy slopes',habitats:['ground','rock']},
    courser:{name:'Cinder courser', region:5, gate:60, circle:5, rarity:1, food:'pear', trust:4, chance:.45, guarantee:4, sprite:'s4', speed:1.7, habitat:'Dry terraces',habitats:['ground','rock']},
    elk:{name:'Snow elk', region:7, gate:75, circle:6, rarity:2, food:'barley', trust:4, chance:.3, guarantee:5, sprite:'a35', speed:1.45, habitat:'Snow clearings',habitats:['ground','snow']},
    glasshorn:{name:'Glasshorn', region:7, gate:95, circle:8, rarity:3, food:'glassbell', trust:5, chance:.1, guarantee:12, sprite:'a6', speed:1.6, habitat:'Sheltered ledges',habitats:['rock','snow']},
    ...FarmTamingCatalog.animals,
  };
  // Surface encounters use the existing offer, SQL and stable rules, but must
  // never enter the independent farm population, pity rolls or job pools.
  const wilderness=typeof WildernessSpecies==='undefined'?require('./wilderness_species'):WildernessSpecies;
  const terrainCodes={
    open:['ground'], forest:['hedge','ground'], water:['shallows','bank'], coast:['bank','shallows'],
    rock:['rock'], desert:['ground','rock'], snow:['snow'], marsh:['bank','shallows'], road:['ground']
  };
  for(const p of Object.values(wilderness.species)){
    if(!(p.surface||p.site)||!p.ready||!p.tameable||Object.hasOwn(animals,p.id))continue;
    const habitats=[...new Set(p.habitats.flatMap(h=>terrainCodes[h]||[]))];
    // The northern shoreline is snowy. The forest in Six has its own
    // cave-mouth plate instead of the lowland hedge used in other regions.
    if(p.region===7&&p.habitats.includes('coast'))habitats.push('snow');
    if(p.region===6&&p.habitats.includes('forest')&&!habitats.includes('rock'))habitats.push('rock');
    const rarity=p.tier>=5?3:p.tier>=3?2:p.tier>=2?1:0;
    Object.defineProperty(animals,p.id,{enumerable:false,value:Object.freeze({
      name:p.name,sprite:p.sprite,region:p.region,gate:p.gate,circle:p.circle,food:p.food,rarity,
      pose:p.pose,habitat:p.habitat,habitats:Object.freeze(habitats),
      profileSize:Math.round(Math.min(45,Math.max(18,p.height*42)))
    })});
  }
  const bands=FarmTamingCatalog.bands, rarities=['Common','Uncommon','Rare','Ultra-rare'];
  const offerFoods = {
    'food:fish': {name:'Fish', source:'Catch a fish with a near-bank cast at a fishing spot or buy one from a fisher.'},
    'food:marshpike': {name:'Marsh pike', source:'At Fishing 20, cast beyond the bank in Brackwater for a Marsh pike.'},
    'food:meat': {name:'Meat', source:'Collect meat from game such as a Brown Hare, or buy a serving from a hunter.'},
  };
  const foodKey = animal => crops[animal.food] ? 'crop:'+animal.food : animal.food;
  function foodInfo(key) {
    const crop=key?.startsWith('crop:')&&crops[key.slice(5)];
    return crop ? {name:crop.sample,crop: key.slice(5),carrier:crop.carrier} : offerFoods[key];
  }
  function foodCount(actor,key) {
    if(key?.startsWith('crop:'))return actor.farmGoods?.[key]||0;
    if(key==='food:meat')return actor.meat||0;
    return offerFoods[key] ? actor.food?.[key.slice(5)]||0 : 0;
  }
  function spendFood(actor,key) {
    const count=foodCount(actor,key);
    if(count<1)return false;
    if(key.startsWith('crop:'))return change(actor.farmGoods,key,-1);
    if(key==='food:meat')actor.meat--;
    else if(count===1)delete actor.food[key.slice(5)];
    else actor.food[key.slice(5)]--;
    return true;
  }
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const whole = n => Number.isSafeInteger(n) && n>=0 ? n : 0;
  const bar = n => Math.min(100,whole(n));
  function tameAttempt(value, animal) {
    if(!record(value)||typeof value.owner!=='string'||!value.owner||!whole(value.step))return null;
    const step=whole(value.step);
    if(value.v!==1){
      return {v:1,owner:value.owner,step,rev:step,tamed:Math.min(99,Math.floor(100*whole(value.trust)/(animal.trust||3))),patience:100,plate:null};
    }
    return {v:1,owner:value.owner,step,rev:Math.max(step,whole(value.rev)),tamed:Math.min(99,bar(value.tamed)),
      patience:Math.max(1,bar(value.patience)),plate:typeof value.plate==='string'?value.plate:null,
      ...(typeof value.offeringName==='string'?{offeringName:value.offeringName.slice(0,100)}:{}),
      ...(typeof value.stall==='string'?{stall:value.stall}:{}),
      ...(value.foster===value.owner?{foster:value.foster}:{})};
  }
  const seed = id => 'seed:'+id, sample = id => 'crop:'+id;
  const good = key => typeof key === 'string' && /^(seed|crop):[a-z]+$/.test(key) && Object.hasOwn(crops,key.split(':')[1]) || !!ecology.item(key);
  const sharedStack = value => Object.fromEntries(Object.entries(stack(value)).filter(([key])=>!ecology.bound(key)));
  const stack = value => Object.fromEntries(Object.entries(record(value)?value:{}).filter(([key,n])=>good(key)&&whole(n)>0));
  const create = () => ({v:1, time:0, gold:0, serial:0, parcels:{}, workers:{}, stands:{}, patches:{}, draws:{}, sightings:{}, pity:{}, drops:{}, stable:{capacity:0,animals:{}}, books:{}, discoveries:{}, jobs:{}, seedOrders:{}, baker:{day:0,sold:0}, chests:{}});
  const validPosition=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isSafeInteger(n)&&n>=0);
  // Match the actual surface member key produced by Scene.wildLife. Reject
  // lair leaders, dungeon stand-ins and borrowed exercise or portrait IDs.
  function validWildMember(species,key,generation,pos,region){
    const p=wilderness.get(species);
    if(!(p?.surface||p?.site)||!p.ready||!p.tameable||p.id!==species||
       !Number.isSafeInteger(generation)||generation<0||!validPosition(pos)||pos.some(n=>n>=8192)||
       typeof key!=='string'||key.length>96)return false;
    const match=/^wild:([1-8]):(\d{1,4}):(\d{1,4})::([a-z][a-z0-9-]{0,39}):0:(\d{1,4})$/.exec(key);
    return !!match&&region===+match[1]&&+match[2]<8192&&+match[3]<8192&&
      (!p.site||p.regions.includes(region)&&+match[5]<p.group[1])&&wilderness.canonical(match[4])===species&&
      (match[4]===p.id||match[4]===p.sprite||/^a[0-9]+$/.test(match[4]));
  }
  function reserveWild(f,actor,member){
    if(!record(f?.sightings)||!record(member)||typeof actor?.uid!=='string'||!actor.uid||
       member.kind!=='mon'||member.lair||member.camp||member.lead||member.owned||member.dead)return null;
    const {lifeKey,generation,pos,region}=member;
    const species=wilderness.canonical(member.species);
    if(!validWildMember(species,lifeKey,generation,pos,region))return null;
    const live=actor.combatLives?.[lifeKey],shared=f.drops?.[lifeKey];
    if((live&&(live.generation!==generation||live.respawnAt))||
       shared?.generation>=generation)return null;
    const key='wild:'+species, sight=f.sightings[key];
    if(sight){
      if(sight.retreat>f.time||sight.attempt&&sight.attempt.owner!==actor.uid)return null;
      if(sight.wildKey===lifeKey){
        if(sight.wildGeneration>generation)return null;
        if(sight.wildGeneration===generation){
          sight.pos=pos.slice();
          return sight;
        }
      }
      // A new visitor can replace an unpaid preview. Only an explicit
      // release, completion or retreat may clear a paid reservation.
      if(sight.attempt)return null;
    }
    if(!Number.isSafeInteger(f.serial+1)||!Number.isSafeInteger(f.time+day))return null;
    const animal=animals[species];
    return f.sightings[key]={species,life:nextId(f),epoch:0,pos:pos.slice(),region,
      wildKey:lifeKey,wildGeneration:generation,terrain:animal.habitats[0],
      water:animal.pose==='water',until:f.time+day};
  }
  function normalize(value,homes=[]) {
    const out=create();
    if (!record(value) || value.v!==1) return out;
    for (const key of ['time','gold','serial']) out[key]=whole(value[key]);
    for (const key of Object.keys(out)) if (record(out[key])&&record(value[key])) out[key]=JSON.parse(JSON.stringify(value[key]));
    if(record(value.rural)&&record(value.rural.work)&&record(value.rural.buyers))
      out.rural=JSON.parse(JSON.stringify(value.rural));
    const sales=value.ecologySales;
    if(record(sales)&&Number.isSafeInteger(sales.day)&&sales.day>=0&&record(sales.sold)){
      const sold=Object.fromEntries(Object.entries(sales.sold)
        .filter(([key,count])=>ecology.item(key)?.use==='Trade'&&count===1));
      if(Object.keys(sold).length)out.ecologySales={day:sales.day,sold};
    }
    if(record(value.ecologyFieldAwards)){
      const awards=Object.fromEntries(Object.entries(value.ecologyFieldAwards)
        .filter(([region,window])=>/^[1-8]$/.test(region)&&Number.isSafeInteger(window)&&window>=0));
      if(Object.keys(awards).length)out.ecologyFieldAwards=awards;
    }
    out.stable.capacity=whole(out.stable.capacity);
    const physical=record(out.stable.stalls);
    if(physical)out.stable.stalls=Object.fromEntries(Object.entries(out.stable.stalls)
      .filter(([id,s])=>/^stall-\d+$/.test(id)&&typeof s?.home==='string'));
    for(const home of homes){
      if(typeof home?.id!=='string')continue;
      for(const stall of Object.values(home.stalls||{})){
        if(/^stall-\d+$/.test(stall?.id)&&Number.isSafeInteger(stall.x)&&Number.isSafeInteger(stall.y)){
          recordStall(out,stall.id,home.id);
        }
      }
    }
    if(out.stable.stalls){
      out.stable.legacyCapacity=whole(out.stable.legacyCapacity);
      out.stable.capacity=out.stable.legacyCapacity+Object.keys(out.stable.stalls).length;
    }
    out.stable.animals=Object.fromEntries(Object.entries(record(out.stable.animals)?out.stable.animals:{}).filter(([,a])=>record(a)&&Object.hasOwn(animals,a.species)).map(([id,a])=>[id,{species:a.species,name:typeof a.name==='string'&&a.name.trim()?a.name.trim().slice(0,32):animals[a.species].name,cargo:sharedStack(a.cargo),...(a.training?{training:Math.min(3,whole(a.training))}:{}),rider:typeof a.rider==='string'?a.rider:null,
      ...(Object.hasOwn(out.stable.stalls||{},a.stall)?{stall:a.stall}:{}),
      ...(typeof a.foster==='string'?{foster:a.foster}:{}),
      ...(record(a.earned)&&typeof a.earned.owner==='string'&&/^[1-8]$/.test(a.earned.region)&&
        Number.isInteger(a.earned.rank)&&a.earned.rank>=0&&a.earned.rank<=120?
        {earned:{owner:a.earned.owner,region:+a.earned.region,rank:a.earned.rank,nextTraining:whole(a.earned.nextTraining)}}:{})}]));
    for(const [home,p] of Object.entries(out.parcels)){
      if(!record(p)||!record(p.tiles)){delete out.parcels[home];continue;}
      for(const [key,t] of Object.entries(p.tiles)){
        if(!/^-?\d+,-?\d+$/.test(key)||!record(t)){delete p.tiles[key];continue;}
        t.id=tileId(home,key);
        if(!['rough','clear','tilled'].includes(t.soil))t.soil='rough';
        if(!record(t.crop)||!Object.hasOwn(crops,t.crop.id))t.crop=null;
        if(t.crop){t.crop.elapsed=whole(t.crop.elapsed);t.crop.care=whole(t.crop.care);}
      }
      p.furrows=Array.isArray(p.furrows)?p.furrows.filter(v=>Array.isArray(v)&&v.length===2&&v.every(id=>typeof id==='string')):[];
    }
    for(const [id,w] of Object.entries(out.workers)){
      if(!record(w)){delete out.workers[id];continue;}
      w.paid=whole(w.paid);w.tiles=Array.isArray(w.tiles)?w.tiles.filter(t=>typeof t==='string').slice(0,2):[];
    }
    for(const [id,s] of Object.entries(out.stands)){
      if(!/^[1-8]$/.test(id)||!record(s)){delete out.stands[id];continue;}
      for(const k of ['paid','rent','spent','cursor'])s[k]=whole(s[k]);
      s.day=Number.isSafeInteger(s.day)?s.day:-1;
      s.listings=Object.fromEntries(Object.entries(record(s.listings)?s.listings:{}).filter(([k,l])=>good(k)&&!ecology.bound(k)&&record(l)).map(([k,l])=>[k,{price:whole(l.price),stock:whole(l.stock),sold:whole(l.sold),gross:whole(l.gross),progress:Number.isFinite(l.progress)?Math.max(0,Math.min(1,l.progress)):0}]));
    }
    for(const [k,patch] of Object.entries(out.patches)){
      const match=/^ecology:([a-z]):legend:([a-z-]+)$/.exec(k);
      const dormant=match&&ecology.landLegends[match[2]]?.ground===match[1]&&
        !patch?.id&&Number.isSafeInteger(patch?.at)&&patch.at>=0;
      if(!record(patch)||!dormant&&!validPosition(patch.pos)||
          patch.id&&!Object.hasOwn(crops,patch.id)&&!ecology.species(patch.id))delete out.patches[k];
    }
    for(const [id,a] of Object.entries(out.sightings)){
      const remote=id.startsWith('wild:'), species=remote?id.slice(5):id;
      if(!record(a)||!validPosition(a.pos)||!whole(a.life)||
         (remote? a.species!==species||!validWildMember(species,a.wildKey,a.wildGeneration,a.pos,a.region)||
          a.life>out.serial||Object.hasOwn(out.stable.animals,a.life):
          !Object.prototype.propertyIsEnumerable.call(animals,id))){
        delete out.sightings[id];
        continue;
      }
      a.epoch=whole(a.epoch);
      const attempt=tameAttempt(a.attempt,animals[species]);
      if(attempt)a.attempt=attempt;
      else delete a.attempt;
    }
    for(const [id,chest] of Object.entries(out.chests))out.chests[id]=sharedStack(chest);
    return out;
  }
  const tileCount = f => Object.values(f.parcels).reduce((n,p)=>n+Object.keys(p.tiles).length,0);
  const tillPrice=100;
  const tileId = (home,key) => JSON.stringify([home,key]);
  function claimTile(f,home,key){
    if(f.gold<tillPrice||f.parcels[home]?.tiles[key])return false;
    const p=f.parcels[home]||={tiles:{},furrows:[]};
    p.tiles[key]={id:tileId(home,key),soil:'tilled',crop:null};
    f.gold-=tillPrice;
    return true;
  }
  function recordStall(f,id,home){
    const stable=f.stable;
    if(!stable.stalls)stable.legacyCapacity=whole(stable.capacity);
    (stable.stalls||={})[id]={home};
    stable.capacity=whole(stable.legacyCapacity)+Object.keys(stable.stalls).length;
  }
  function shiftParcel(f,home,dx,dy) {
    const parcel=f.parcels[home];
    if(!parcel||!dx&&!dy)return;
    const ids=new Map();
    parcel.tiles=Object.fromEntries(Object.entries(parcel.tiles).map(([key,tile])=>{
      const [x,y]=key.split(',').map(Number);
      const next=(x+dx)+','+(y+dy), id=tileId(home,next);
      ids.set(tile.id,id);
      return [next,{...tile,id}];
    }));
    const shifted=id=>ids.get(id)||id;
    parcel.furrows=parcel.furrows.map(pair=>pair.map(shifted));
    for(const worker of Object.values(f.workers))worker.tiles=worker.tiles.map(shifted);
  }
  const tiles = f => Object.values(f.parcels).flatMap(p=>Object.values(p.tiles));
  const nextId = f => ++f.serial;
  const currentDay = f => Math.floor(f.time/day);
  function replacementSeed(f,actor,region,id,skill) {
    if (!['clover','carrot','pear','barley','silverthorn'].includes(id)) return null;
    const crop=crops[id], price=seasons.seedPrice(crop);
    if (!crop.regions.includes(region)) return null;
    const records=actor.fieldJournal?.pages?.['plants:plant.'+id]?.events;
    const harvested=actor.harvestedCrops?.[id]===true ||
      Array.isArray(records) && records.some(event=>event?.kind==='harvest' && event.quantity>0);
    const reason=!(skill>=crop.gate) ? 'Requires Farming '+crop.gate+'.' :
      !harvested ? 'Harvest this crop yourself first.' :
      f.seedOrders?.[id]>=currentDay(f) ? 'Sold until the next household workday.' :
      f.gold<price ? 'Requires '+price+' household gold.' : null;
    return {price,reason};
  }
  const change = (bag,key,n) => {
    if (!good(key) || !Number.isSafeInteger(n)) return false;
    const result=(bag[key]||0)+n;
    if (!Number.isSafeInteger(result)||result<0) return false;
    if (result) bag[key]=result;
    else delete bag[key];
    return true;
  };
  const size = bag => Object.values(bag).reduce((a,b)=>a+b,0);
  function transfer(from,to,key,n,capacity=Infinity) {
    if(ecology.bound(key))return false;
    if (!whole(n)||!n||!good(key)||(from[key]||0)<n||size(to)+n>capacity||!Number.isSafeInteger((to[key]||0)+n)) return false;
    change(from,key,-n);
    change(to,key,n);
    return true;
  }
  function chores(c) {
    const half=c.time*minute/2;
    return [{at:0,kind:'Water'},{at:half,kind:'Weed'},...(c===crops.clover?[{at:half,kind:'Water'}]:[]),
      ...(c.gate>=45?[{at:c.time*minute*.75,kind:'Water'}]:[])];
  }
  const ripe = plant => plant.elapsed>=crops[plant.id].time*minute;
  const chore = plant => chores(crops[plant.id])[plant.care];
  function tend(plant, uid) {
    const due=chore(plant);
    if (!due || plant.elapsed<due.at) return false;
    plant.care++;
    if (uid) plant.carer=uid;
    return true;
  }
  function sow(f,t,bag,id,skill,environment) {
    const c=crops[id];
    const leased=t?.id?.startsWith('["lease:');
    if (!c||(!leased&&f.gold<1)||!seasons.conditions(id,t,environment).canSow||skill<c.gate||t.soil!=='tilled'||t.crop||!change(bag,seed(id),-1)) return false;
    if(!leased)f.gold--;
    t.crop={id,life:nextId(f),elapsed:0,care:0,carer:null};
    return true;
  }
  function liftDormant(tile,bag,environment,capacity) {
    const plant=tile?.crop;
    if(!plant||ripe(plant)||!seasons.conditions(plant.id,tile,environment).dormant||
      size(bag)>=capacity||!change(bag,seed(plant.id),1))return false;
    tile.crop=null;
    return true;
  }
  function harvest(id,quality,roll) {
    const c=crops[id], full=quality===1;
    if (quality<.7) return {seeds:0,samples:0,hit:c.poison&&roll<c.poison[0]?c.poison[1]:0};
    return {seeds:1+(full&&roll<[.25,.25,.1,.05][c.band]?1:0),samples:id==='oats'?(full?3:2):c.band<2&&full?2:1,hit:0};
  }
  function marketGroup(key) {
    if(ecology.item(key))return ecology.item(key).category==='fish'?'fish':'plants';
    if(key.startsWith('seed:'))return 'seeds';
    return ['crop:oats','crop:barley'].includes(key)?'grain':
      ['crop:carrot','crop:pear'].includes(key)?'vegetables':'plants';
  }
  function reference(region,key,calendar) {
    const multiplier = markets.modifier(marketGroup(key),calendar);
    if(ecology.item(key))return 4*multiplier;
    const [kind,id]=key.split(':'),c=crops[id];
    const base=kind==='seed'?(id==='oats'?1:c.price/2):c.price;
    const local=id==='oats'?(region===4?.75:region===5?1.5:1):c.regions.includes(region)?.75:1.5;
    return Math.round(base*local*multiplier*4)/4;
  }
  function demand(region,key,price,calendar) {
    if (!whole(price)||price<1||price>80||!good(key)) return 0;
    const specimen=ecology.item(key);
    if(specimen)return specimen.use==='Trade' && price<=reference(region,key,calendar) ? 1 : 0;
    const [kind,id]=key.split(':');
    return (kind==='seed'?2:crops[id].demand)*Math.max(0,Math.min(1.25,2-price/reference(region,key,calendar)));
  }
  const shelf = () => ({price:0,stock:0,progress:0,sold:0,gross:0});
  const stand = () => ({paid:0,renew:false,listings:{},rent:0,day:-1,spent:0,cursor:0});
  function rent(f,s) {
    if (f.gold<8||s.paid>f.time) return false;
    f.gold-=8;s.rent+=8;s.paid=f.time+day;s.renew=true;
    return true;
  }
  function hire(f) {
    if (f.gold<12) return false;
    f.gold-=12;
    f.workers[nextId(f)]={paid:f.time+day,tiles:[]};
    return true;
  }
  function assign(f,worker,tile) {
    const w=f.workers[worker];
    if (!w) return false;
    if (w.tiles.includes(tile)) {w.tiles=w.tiles.filter(id=>id!==tile);return true;}
    if (w.tiles.length>=2||Object.values(f.workers).some(other=>other.tiles.includes(tile))) return false;
    w.tiles.push(tile);
    return true;
  }
  const activeWorker = (f,tile) => Object.values(f.workers).some(w=>w.paid>f.time&&w.tiles.includes(tile));
  function advance(f,elapsed,mature,environment) {
    const end=f.time+whole(elapsed);
    let settled=false;
    while (f.time<end) {
      const start=f.time, quota=currentDay(f);
      const speciesSold=f.ecologySales?.day===quota?f.ecologySales.sold:{};
      for (const w of Object.values(f.workers)) if(w.paid===start){
        settled=true;
        if(w.renew!==false&&f.gold>=12){f.gold-=12;w.paid=start+day;}
        else w.paid=0;
      }
      for (const s of Object.values(f.stands)) {
        if(s.day!==quota){s.day=quota;s.spent=0;}
        if(s.paid===start&&s.renew){settled=true;if(!rent(f,s))s.renew=false;}
      }
      let dt=Math.min(end,(quota+1)*day)-start;
      for(const w of Object.values(f.workers))if(w.paid>start)dt=Math.min(dt,w.paid-start);
      const growing=[], waiting=[];
      for(const [home,p] of Object.entries(f.parcels))for(const [cell,t] of Object.entries(p.tiles)){
        const plant=t.crop;
        if(!plant||ripe(plant)||p.leaseUntil!=null&&p.leaseUntil<=start)continue;
        if(p.leaseUntil>start)dt=Math.min(dt,p.leaseUntil-start);
        const paid=activeWorker(f,t.id), irrigated=p.furrows.some(pair=>pair.includes(t.id));
        const local=seasons.conditions(plant.id,t,environment?.atPlot?.(home,t,cell));
        if(local.dormant)continue;
        let due=chore(plant);
        while(due&&plant.elapsed>=due.at&&(paid||((irrigated||local.rain)&&due.kind==='Water'))){
          if(!paid&&!irrigated&&local.rain)plant.wateredBy='rain';
          else delete plant.wateredBy;
          if(paid)plant.staffed=true;
          if(irrigated&&due.kind==='Water')plant.irrigated=true;
          tend(plant);due=chore(plant);
        }
        if(due&&plant.elapsed>=due.at){waiting.push(plant);continue;}
        dt=Math.min(dt,(due?.at??crops[plant.id].time*minute)-plant.elapsed);
        growing.push(plant);
      }
      const markets=[];
      for (const [region,s] of Object.entries(f.stands)) {
        if(s.paid<=start)continue;
        dt=Math.min(dt,s.paid-start);
        const rates=Object.entries(s.listings).map(([key,l])=>[l,l.stock&&!speciesSold[key]?demand(+region,key,l.price,environment?.calendar):0,key]).filter(([,rate])=>rate>0);
        for(const [l,rate] of rates)dt=Math.min(dt,Math.max(1,Math.ceil((1-l.progress)*day/rate-1e-8)));
        markets.push([s,rates]);
      }
      f.time+=dt;
      for(const plant of waiting)plant.careWait=Math.min(4*minute,(plant.careWait||0)+dt);
      for(const plant of growing){plant.elapsed+=dt;if(ripe(plant)&&plant.carer)mature(plant);}
      for(const [s,rates] of markets){
        for(const [l,rate] of rates)l.progress+=rate*dt/day;
        let lastBuyer=-1;
        for(let j=0;j<rates.length;j++){
          const index=(j+s.cursor)%rates.length, [l,,key]=rates[index];
          if(l.progress<1-1e-9)continue;
          l.progress=Math.max(0,l.progress-1);
          if(l.stock&&!speciesSold[key]&&s.spent+l.price<=80){
            if(ecology.item(key)){
              speciesSold[key]=1;
              if(f.ecologySales?.day!==quota)f.ecologySales={day:quota,sold:speciesSold};
            }
            settled=true;lastBuyer=index;l.stock--;l.sold++;l.gross+=l.price;s.spent+=l.price;f.gold+=l.price;
            if(!l.stock)l.progress=0;
          }
        }
        if(lastBuyer>=0)s.cursor=(lastBuyer+1)%rates.length;
      }
    }
    return settled;
  }
  function seedDrop(f,species,roll) {
    const id=Object.keys(crops).find(k=>crops[k].carrier===species);
    if (!id) return null;
    const band=crops[id].band, tries=(f.pity[id]||0)+1;
    if(roll<[.20,.10,.04,.02][band]||(band===3&&tries>=50)){
      delete f.pity[id];return seed(id);
    }
    if(band===3)f.pity[id]=tries;
    return null;
  }
  function wildCrop(region,roll,choice) {
    const band=roll<.65?0:roll<.92?1:roll<.99?2:3;
    const local=Object.keys(crops).filter(id=>crops[id].regions.includes(region));
    const exact=local.filter(id=>crops[id].band===band);
    const pool=exact.length?exact:local.filter(id=>crops[id].band===0);
    return pool[Math.floor(choice*pool.length)];
  }
  const occupied = f => Object.values(f.stable.animals).filter(a=>!a.foster).length+
    Object.values(f.sightings).filter(a=>a.attempt?.step>0&&!a.attempt.foster).length;
  function freeStalls(f) {
    const used=new Set([...Object.values(f.stable.animals).map(a=>a.stall),...Object.values(f.sightings).map(s=>s.attempt?.stall)]);
    return Object.keys(f.stable.stalls||{}).filter(id=>!used.has(id));
  }
  function stallFree(f){
    if(freeStalls(f).length)return true;
    const {stable,sightings}=f;
    const paid=stable.stalls?whole(stable.legacyCapacity):whole(stable.capacity);
    const holds=[...Object.values(stable.animals),...Object.values(sightings).filter(s=>s.attempt?.step>0).map(s=>s.attempt)];
    return holds.filter(a=>!a.foster&&(!a.stall||!Object.hasOwn(stable.stalls||{},a.stall))).length<paid;
  }
  return {seasons,minute,day,crops,animals,bands,rarities,offerFoods,foodKey,foodInfo,foodCount,spendFood,tameAttempt,reserveWild,create,normalize,seed,sample,good,stack,tileCount,tillPrice,tileId,claimTile,recordStall,shiftParcel,tiles,nextId,currentDay,replacementSeed,change,size,transfer,chores,ripe,chore,tend,sow,liftDormant,harvest,marketGroup,reference,demand,shelf,stand,rent,hire,assign,activeWorker,advance,seedDrop,wildCrop,occupied,stallFree,freeStalls};
})();
if (typeof module!=='undefined') module.exports=Farm;
