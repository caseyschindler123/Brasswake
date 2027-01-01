/* Persistent field populations and result-based profession actions. */
const FarmFieldRules = typeof Farm !== 'undefined' ? Farm : require('./farm');
const FarmHabitatRules = typeof TamingHabitats !== 'undefined' ? TamingHabitats : require('./taming_habitats');
const FarmField = (() => {
  const Farm = FarmFieldRules;
  const {crops,animals}=Farm;
  const ecology=typeof OutdoorEcology==='undefined'?require('./outdoor_ecology'):OutdoorEcology;
  const seasons=typeof FarmSeasons==='undefined'?require('./farm_seasons'):FarmSeasons;
  const wildlife=typeof WildlifeSeasons==='undefined'?require('./wildlife_seasons'):WildlifeSeasons;
  const careers=typeof RuralCareers==='undefined'?require('./rural_careers'):RuralCareers;
  const forage = typeof WildForage === 'undefined' ? require('./wild_forage') : WildForage;
  const visibleLimit=3;
  const tools=Object.freeze({
    hoe:Object.freeze({id:'farm-hoe',name:'Hoe',slot:'weapon',rarity:'common',fieldTool:'hoe',stats:Object.freeze({})}),
    crook:Object.freeze({id:'taming-crook',name:'Shepherd’s crook',slot:'weapon',rarity:'common',fieldTool:'crook',stats:Object.freeze({})}),
  });
  const hasTool=(actor,id,context)=>Object.hasOwn(tools,id) && (context?.hasTool?.(id) || actor?.eq?.weapon===tools[id].id &&
    !!actor.inv?.some(item=>item.id===tools[id].id && item.fieldTool===id));
  const gradeTuning=[
    {full:34,usable:18,miss:16},
    {full:30,usable:15,miss:20},
    {full:27,usable:14,miss:22},
    {full:22,usable:11,miss:24},
  ];
  function tameBars(state, quality, rarity, boost) {
    const tuning = gradeTuning[rarity];
    const strength = quality === 1 ? tuning.full : tuning.usable;
    return {tamed:quality < .7 ? state.tamed : Math.min(100,state.tamed +
      (boost ? boost(strength,100-state.tamed) : strength)),
      patience:Math.max(0,state.patience-(quality>=.7?5:tuning.miss))};
  }
  const lessonOatsKey = '1:reid-oats';
  function relocate(f, key, patch, site, changed) {
    const pos = site(patch.pos);
    if (!pos) return null;
    if (pos[0] === patch.pos[0] && pos[1] === patch.pos[1]) return patch;
    const moved = f.patches[key] = {...patch, pos};
    changed();
    return moved;
  }
  const forageRow = id => ecology.species(id)||crops[id];
  function plant(key, patch, name, ground) {
    return {kind:'farmplant', farmKey:key, life:patch.life, pos:patch.pos,
      name, crop:patch.id, patchSize:forage.size(key,patch,forageRow(patch.id)), ...(ground ? {ecologyGround:ground} : {})};
  }
  const winterCache=new Map();
  const winterShelters={
    'ecology:f:fungus:1':'fungus-dryads-saddle',
    'ecology:q:fungus:1':'fungus-turkey-tail',
    'ecology:w:fungus:1':'fungus-turkey-tail',
    'ecology:a:fungus:1':'fungus-dryads-saddle',
  };
  function availableWinterPatches(region,calendar,named) {
    if(!forage.coldWinter(region,calendar))return null;
    const cacheKey=region+':'+named;
    const cached=winterCache.get(cacheKey);
    if(cached?.year===calendar.year)return cached.keys;
    const keys=Array.from({length:6},(_,i)=>region+':'+i);
    if(named){
      for(const [ground,route] of Object.entries(ecology.routes)){
        if(route.region!==region)continue;
        for(const category of ['fungus','plant']){
          if(ecology.land.some(row=>row.category===category&&row.grounds.includes(ground)))
            keys.push('ecology:'+ground+':'+category+':0','ecology:'+ground+':'+category+':1');
        }
      }
      for(const [id,legend] of Object.entries(ecology.landLegends)){
        if(legend.art&&ecology.routes[legend.ground].region===region)
          keys.push('ecology:'+legend.ground+':legend:'+id);
      }
    }
    const shelter=keys.find(key=>Object.hasOwn(winterShelters,key));
    const eligible=forage.winterKeys(keys,region,calendar,shelter);
    winterCache.set(cacheKey,{year:calendar.year,keys:eligible});
    return eligible;
  }
  function populate(f,region,site,roll,changed=()=>{},ecologySite,environment) {
    const calendar=environment?.calendar??environment;
    const winter=availableWinterPatches(region,calendar,Boolean(ecologySite));
    const out=[];
    for(const {x,y,hab,cropRoll} of environment?.verges||[]){
      if(winter)continue;
      const key='verge:'+region+':'+x+':'+y;
      let patch=f.patches[key];
      if(patch&&!patch.id&&patch.at>f.time)continue;
      // Regional staples and a few suitable uncommon crops. Reserve the
      // rare supply for its original territories and profession rules.
      const local=region===2&&hab==='water'||region===5&&['rock','desert'].includes(hab)||
        region===7&&hab==='snow';
      const id=patch?.id||Farm.wildCrop(region,local&&cropRoll<.27 ? .7 : 0,0);
      if(!Object.hasOwn(crops,id)||!crops[id].regions.includes(region))continue;
      const pos=site(region,id,patch?.pos,{verge:[x,y]},key,!!patch?.id);
      if(!pos)continue;
      if(!patch?.id||pos[0]!==patch.pos[0]||pos[1]!==patch.pos[1]){
        patch=f.patches[key]={id,pos,life:patch?.id?patch.life:Farm.nextId(f)};
        changed();
      }
      out.push(plant(key,patch,crops[id].name));
    }
    for(let i=0;i<6;i++){
      const key=region+':'+i;
      if(winter&&!winter.has(key))continue;
      let patch=f.patches[key];
      if(!patch || !patch.id&&patch.at<=f.time){
        const id=Farm.wildCrop(region,roll(),roll());
        const pos=site(region,id,patch?.pos,null,key,false);
        if(!pos)continue;
        f.patches[key]=patch={id,pos,life:Farm.nextId(f)};
        changed();
      }else{
        patch=relocate(f,key,patch,pos=>site(region,patch.id,pos,null,key,true),changed);
      }
      if(patch?.id)out.push(plant(key,patch,crops[patch.id].name));
    }
    for(const [ground,route] of ecologySite?Object.entries(ecology.routes):[]){
      if(route.region!==region)continue;
      for(const category of ['fungus','plant']){
        if(!ecology.land.some(row=>row.category===category&&row.grounds.includes(ground)))continue;
        for(let slot=0;slot<2;slot++){
          const key='ecology:'+ground+':'+category+':'+slot;
          let patch=f.patches[key];
          if(winter&&!winter.has(key)&&patch?.id!=='fungus-wavy-cap')continue;
          if(!patch || (!patch.id && patch.at<=f.time)){
            const pos=ecologySite(region,key,patch?.pos);
            if(!pos)continue;
            const usual=ecology.patchSpecies(ground,category,slot,!patch,roll(),roll());
            const row=winter&&Object.hasOwn(winterShelters,key)&&usual?.id!=='fungus-wavy-cap'
              ? ecology.species(winterShelters[key]) : usual;
            patch=f.patches[key]=row ? {id:row.id,pos,life:Farm.nextId(f)} : {pos,at:f.time+6*Farm.minute};
            changed();
          }else{
            patch=relocate(f,key,patch,pos=>ecologySite(region,key,pos),changed);
          }
          const row=ecology.species(patch?.id);
          if(row)out.push(plant(key,patch,row.name,ground));
        }
      }
    }
    for(const [id,legend] of Object.entries(ecology.landLegends)){
      if(!legend.art||!ecologySite||ecology.routes[legend.ground].region!==region)continue;
      const key='ecology:'+legend.ground+':legend:'+id;
      let patch=f.patches[key];
      if(winter&&!winter.has(key))continue;
      if(!patch?.id&&(!patch||patch.at<=f.time)){
        // Hold the selected life until an eligible site is available.
        const ready=patch?.ready||roll()<.08||(patch?.misses||0)>=11;
        const pos=ready&&ecologySite(region,key,patch?.pos,legend);
        f.patches[key]=patch=pos ? {id,pos,life:Farm.nextId(f)} : {
          at:f.time+(ready?Farm.minute:Farm.day),ready,misses:(patch?.misses||0)+1
        };
        changed();
      }
      if(!patch?.id)continue;
      patch=relocate(f,key,patch,pos=>ecologySite(region,key,pos,legend),changed);
      if(patch)out.push(plant(key,patch,ecology.species(id).name,legend.ground));
    }
    if(region===6 && ecologySite && environment?.fieldVisit==='dreamveil'){
      const key='ecology:q:pilgrimage:0', id='fungus-dreamveil';
      let patch=f.patches[key];
      if(!patch || !patch.id && patch.at<=f.time){
        const pos=ecologySite(region,key,patch?.pos);
        if(pos){f.patches[key]=patch={id,pos,life:Farm.nextId(f)};changed();}
      }else if(patch.id){
        patch=relocate(f,key,patch,pos=>ecologySite(region,key,pos),changed);
      }
      if(patch?.id)out.push(plant(key,patch,ecology.species(id).name,'q'));
    }
    populateAnimals(f,region,site,roll,out,changed,environment);
    return out;
  }
  function populateCave(f,region,site,roll,changed,calendar) {
    if(!site?.id||typeof site.resolve!=='function')return [];
    const out=[];
    populateAnimals(f,region,(r,id)=>site.resolve(r,id),roll,out,changed,{
      calendar,space:site.id,region,forSpecies(){return {calendar,space:'cave',region};}
    });
    return out;
  }
  function populateCaveForage(f, sites, changed=()=>{}) {
    const entities=[];
    for(const site of sites) {
      if(!['fungus','forage'].includes(site.category)||!site.caveId||!site.id||!Number.isInteger(site.x)||!Number.isInteger(site.y))continue;
      const key='cave-forage:'+site.caveId+':'+site.id;
      let patch=f.patches[key];
      if(!patch||(!patch.id&&patch.at<=f.time)){
        const pool=ecology.forRegion(site.region,'fungus').filter(row=>row.use==='Vision');
        if(!pool.length)continue;
        const life=Farm.nextId(f);
        const row=pool[Math.floor(forage.draw(key,life)*pool.length)];
        patch=f.patches[key]={id:row.id,life,pos:[site.x,site.y]};
        changed();
      }else if(patch.id&&(patch.pos[0]!==site.x||patch.pos[1]!==site.y)){
        patch=f.patches[key]={...patch,pos:[site.x,site.y]};
        changed();
      }
      const row=ecology.species(patch.id);
      if(row)entities.push({...plant(key,patch,row.name),r:site.region,caveId:site.caveId});
    }
    return entities;
  }
  function populateLessonOats(f,site,changed) {
    const key=lessonOatsKey;
    let patch=f.patches[key];
    const place=pos=>site(1,'oats',pos,'lesson',key,true);
    if(!patch || !patch.id&&patch.at<=f.time){
      const pos=place(patch?.pos);
      if(!pos)return [];
      f.patches[key]=patch={id:'oats',pos,life:Farm.nextId(f)};
      changed();
    }else{
      patch=relocate(f,key,patch,place,changed);
    }
    return patch?.id?[plant(key,patch,crops.oats.name)]:[];
  }
  function populateAnimals(f,region,site,roll,out,changed,environment) {
    const speciesEnvironment=species=>environment?.forSpecies?.(species)||environment;
    const cohort=Object.entries(animals).filter(([id,animal])=>{
      const sight=f.sightings[id], local=speciesEnvironment(id);
      const current=sight?.region||animal.region;
      return (sight?.attempt?current:wildlife.regionFor(id,animal.region,local))===region;
    });
    const ready=[];
    const guaranteed=species=>species==='courser' && region===5 && !environment?.space && environment?.fieldVisit===species;
    let used=0;
    for(const [species,a] of cohort){
      const activity=wildlife.activity(species,speciesEnvironment(species));
      const existing=f.sightings[species];
      if(!activity.eligible&&!existing?.attempt)continue;
      const draw=f.draws[species] ||= {next:0,misses:0};
      let sight=f.sightings[species];
      if(sight&&sight.until!=null&&sight.until<=f.time&&!sight.attempt&&!(sight.retreat>f.time)){
        delete f.sightings[species];sight=null;changed();
      }
      if(sight){
        if((sight.space||'world')!==(environment?.space||'world'))continue;
        if((sight.region||a.region)!==region&&!sight.attempt){
          if(sight.migrationRetry>f.time)continue;
          const spot=site(region,species);
          if(!spot){sight.migrationRetry=f.time+1000;continue;}
          const {pos,terrain,water}=Array.isArray(spot)?{pos:spot}:spot;
          Object.assign(sight,{pos,terrain,water:!!water,region});
          delete sight.migrationRetry;
          changed();
        }
        used++;
        continue;
      }
      if(draw.readyAt==null&&draw.next<=f.time){
        if(guaranteed(species)||roll()<a.chance||draw.misses+1>=a.guarantee)draw.readyAt=f.time;
        else draw.misses++;
        draw.next=f.time+Farm.day;
        changed();
      }
      if(draw.readyAt!=null&&!(draw.retry>f.time))ready.push([species,draw]);
    }
    ready.sort((a,b)=>a[1].readyAt-b[1].readyAt||a[0].localeCompare(b[0],'en'));
    for(const [species,draw] of ready){
      if(used>=visibleLimit&&!guaranteed(species))continue;
      const spot=site(region,species);
      const space=environment?.space;
      if(!spot){draw.retry=f.time+1000;continue;}
      const {pos,terrain,water}=Array.isArray(spot)?{pos:spot}:spot;
      f.sightings[species]={pos,life:Farm.nextId(f),terrain,water:!!water,...(region!==animals[species].region?{region}:{}),...(space&&space!=='world'?{space}:{}),until:f.time+Farm.day};
      f.draws[species]={next:f.time+Farm.day,misses:0};
      used++;
      changed();
    }
    for(const [species,a] of cohort){
      const sight=f.sightings[species];
      const activity=wildlife.activity(species,speciesEnvironment(species));
      if(sight&&(sight.region||a.region)===region&&(sight.space||'world')===(environment?.space||'world')&&
        (activity.eligible||sight.attempt)&&!(sight.retreat>f.time))out.push({kind:'farmwild',species,life:sight.life,pos:sight.pos,
        water:!!sight.water,paid:!!sight.attempt,young:activity.young,winterCoat:activity.winterCoat,name:a.name,sprite:a.sprite});
    }
  }
  function subject(f,page) {
    if(page.view==='plot'){
      const parcel=f.parcels[page.parcelId||page.entity.hid];
      if(page.parcelId&&parcel?.leaseUntil<=f.time)return null;
      const tile=parcel?.tiles[page.key];
      if(tile?.crop&&Farm.ripe(tile.crop))return {id:tile.crop.id,life:tile.crop.life,carer:tile.crop.carer,tile};
    }
    if(page.view==='wild'){
      const patch=f.patches[page.entity.farmKey];
      const pos=page.entity.pos;
      if(patch?.id&&patch.life===page.entity.life&&(!pos||pos[0]===patch.pos[0]&&pos[1]===patch.pos[1]))return patch;
    }
    return null;
  }
  function job(f, key) {
    return f.jobs[key]?.day===Farm.currentDay(f)?f.jobs[key].count:0;
  }
  function sightingKey(e){
    return e.wildSpecies?'wild:'+e.wildSpecies:e.species;
  }
  function tameState(f,s,page) {
    const e=page.entity;
    const a=animals[e.wildSpecies||e.species],sight=f.sightings[sightingKey(e)];
    if(e.wildSpecies&&(typeof s.uid!=='string'||!s.uid||!sight||sight.species!==e.wildSpecies||
       e.kind!=='mon'||e.terr?.lair||e.terr?.lead||e.terr?.camp||e.npcHunter||
       e.dead||e.dying!=null||sight.wildKey!==e.lifeKey||
       sight.wildGeneration!==e.lifeGeneration||f.drops[e.lifeKey]?.generation>=e.lifeGeneration))return null;
    if(!a||!sight||sight.life!==page.entity.life||sight.retreat>f.time)return null;
    const attempt=sight.attempt;
    return {animal:a,sight,attempt,food:Farm.foodKey(a),own:attempt?.owner===s.uid,
      tamed:attempt?.tamed||0,patience:attempt?.patience??100,plate:FarmHabitatRules.select(a,sight)};
  }
  function tameRequest(f,s,page,key,context) {
    const view=tameState(f,s,page);
    if(!view)return 'The animal has moved on.';
    const {animal:a,sight,attempt,food,own,plate}=view;
    if(attempt&&!own)return 'Another member of your household has begun taming this animal.';
    if((s.sk.taming||0)<a.gate)return 'Animal Taming '+a.gate+' is required.';
    if(key!==food)return 'This creature only accepts '+Farm.foodInfo(food).name.toLowerCase()+'.';
    if(!attempt&&!Farm.stallFree(f)&&!careers.fosterFree(f,s,page.entity.r))
      return 'Free a stall or rent a foster stall at the local nursery.';
    if(!attempt&&!(context?.hasOffering ? context.hasOffering(food,context.offering) : Farm.foodCount(s,food)))return 'Bring '+Farm.foodInfo(food).name.toLowerCase()+'.';
    const step=attempt?.step||0, epoch=sight.epoch||0;
    // Two worlds can issue the same life serial for the same territory. Bind
    // a wild offer before the first grade creates the paid attempt's owner.
    return {op:'offer',page,key,offering:context?.offering,life:sight.life,epoch,step,rev:attempt?.rev||0,circle:a.circle,
      ...(page.entity.wildSpecies?{issuedTo:s.uid}:{}),
      variant:sight.life+epoch+step,label:'Tame '+a.name,plate};
  }
  function sameTame(a,b) {
    return !!a&&typeof a!=='string'&&a.issuedTo===b.issuedTo&&
      a.life===b.life&&a.epoch===b.epoch&&a.step===b.step&&a.rev===b.rev;
  }
  function abandon(f,s,req) {
    if(req.page.entity.wildSpecies&&req.issuedTo!==s.uid)return false;
    const view=tameState(f,s,req.page);
    if(!view?.own||(view.sight.epoch||0)!==req.epoch||view.attempt.rev!==req.rev)return false;
    delete view.sight.attempt;
    view.sight.epoch=req.epoch+1;
    view.sight.retreat=f.time+2*Farm.minute;
    if(view.sight.until!=null)view.sight.until=Math.max(view.sight.until,view.sight.retreat+Farm.day);
    return true;
  }
  function soothe(f,s,req,context) {
    if(!sameTame(tameRequest(f,s,req.page,req.key,context),req))return false;
    const {attempt}=tameState(f,s,req.page);
    if(!attempt||attempt.patience>=100||!(context?.spendOffering ? context.spendOffering(req.key,context.offering) : Farm.spendFood(s,req.key)))return false;
    attempt.patience=Math.min(100,attempt.patience+30);
    attempt.rev++;
    return true;
  }
  function taskRequest(f,s,op,page,key,context) {
    if(op==='harvest'){
      const plant=subject(f,page);
      if(!plant)return 'This plant is no longer ready.';
      if(page.view==='wild'&&context?.swimming)return 'Reach dry footing before foraging.';
      const c=crops[plant.id]||ecology.species(plant.id);
      const environment=plant.tile&&context?.environment?.({...page.entity,cell:page.key});
      const skill=environment?.calendar?'farming':'harvesting';
      if((s.sk[skill]||0)<c.gate)return (skill==='farming'?'Farming ':'Foraging ')+c.gate+' is required.';
      if(page.view!=='wild'&&!context?.addHarvest&&Farm.size(s.farmGoods||{})>95)return 'Make room for both the sample and seeds.';
      const wild=page.view==='wild';
      const range=wild&&page.entity.farmKey!==lessonOatsKey?forage.range(page.entity.farmKey,plant,c):null;
      const action=wild?'foraging attempt':'harvest';
      const seasonBonus=plant.tile?seasons.conditions(plant.id,plant.tile,environment).bonus:0;
      const crop=crops[plant.id],result=crop&&Farm.harvest(plant.id,1,0);
      const samples=range?range[1]:(result?.samples||1)+Number(seasonBonus===1);
      const maximum=crop?[[Farm.seed(plant.id),result.seeds],[Farm.sample(plant.id),samples]]:
        [[ecology.specimen(plant.id),samples]];
      return {op,page,life:plant.life,circle:c.circle,variant:plant.life,skill,range,seasonBonus,maximum, label:(wild?'Forage ':'Harvest ')+c.name,
        risk:c.poison?`A failed ${action} can deal ${c.poison[1]} poison damage (${c.poison[0]*100}% chance). The plant is lost on failure.`:`Your submission resolves this ${action}.`};
    }
    if(op==='offer')return tameRequest(f,s,page,key,context);
    if(op==='rural-work'){
      const request=careers.work(f,s,page.entity.r,key,context?.environment?.(page.entity)?.calendar,context?.careerActive);
      return request&&page.entity.kind==='farmnursery'?{...request,key,page,op}:null;
    }
    if(op==='job'){
      const [skill,index]=key.split(':'),gate=Farm.bands[+index];
      if(!['farming','harvesting','taming'].includes(skill)||gate==null||(s.sk[skill]||0)<gate)return 'This practice is still locked.';
      const jobs=job(f,skill);
      const teaching=page?.view==='teaching'&&page.entity?.kind==='farmnursery'&&page.entity.r===1&&key==='farming:0';
      if(jobs>=2&&!teaching)return 'You have completed today’s two jobs.';
      const unpaid=jobs>=2;
      return {op,page,key,skill,gate,circle:+index+1,variant:Farm.currentDay(f)*2+jobs,unpaid,
        label:unpaid?'Unpaid teaching bed practice':'Profession practice'};
    }
    return null;
  }
  function harvestBatch(f,s,page,context) {
    const groups=new Map();
    let excluded=0;
    const tiles=f.parcels[page.entity.hid]?.tiles || {};
    for(const [key,tile] of Object.entries(tiles)){
      if(!tile.crop||!Farm.ripe(tile.crop))continue;
      const req=taskRequest(f,s,'harvest',{...page,view:'plot',key},undefined,context);
      if(!req||typeof req==='string'){excluded++;continue;}
      if(!groups.has(req.circle))groups.set(req.circle,{page,op:'harvestBatch',circle:req.circle,variant:req.variant,
        risk:'This answer applies to each plot in the group. Failed attempts lose the crop and may cause poison damage.',plots:[],
        label:'Harvest ready crops'});
      groups.get(req.circle).plots.push({key,life:req.life,seasonBonus:req.seasonBonus});
      (groups.get(req.circle).maximum ||= []).push(...req.maximum);
    }
    return {groups:[...groups.values()].sort((a,b)=>a.circle-b.circle),excluded};
  }

  // Called inside the same farm transaction as the shared SQL grade, XP
  // attribution and save. Each plot keeps its own receipt and reward draw.
  function resolveBatch(f,s,group,quality,rollFor,gain,context) {
    const results=[], seen=new Set();
    let skipped=0;
    for(const {key,life,seasonBonus} of group.plots){
      if(seen.has(key)){skipped++;continue;}
      seen.add(key);
      const page={...group.page,key,view:'plot'};
      const req=taskRequest(f,s,'harvest',page,undefined,context);
      if(!req||typeof req==='string'||req.circle!==group.circle||req.life!==life){skipped++;continue;}
      const roll=rollFor(req);
      const result=resolve(f,s,{...req,seasonBonus},quality,roll,gain,undefined,context);
      if(result)results.push({req,result});
      else skipped++;
    }
    return {results,skipped};
  }

  function workPlot(f,s,home,cell,sowing,skill,context) {
    const tile=f.parcels[home]?.tiles[cell];
    if(!hasTool(s,'hoe',context)||!tile||tile.crop)return false;
    if(sowing)return Farm.sow(f,tile,s.farmGoods||{},sowing,skill,context?.environment?.({hid:home,cell}));
    if(tile.soil!=='rough'&&tile.soil!=='clear')return false;
    tile.soil='tilled';
    return true;
  }
  function claimPlot(f,s,target,context) {
    if(!hasTool(s,'hoe',context)||target?.intent!=='claim'||target.price!==Farm.tillPrice||
        typeof target.hid!=='string'||!target.hid||Object.hasOwn(Object.prototype,target.hid)||
        typeof target.cell!=='string'||!/^-?\d+,-?\d+$/.test(target.cell)||
        !target.cell.split(',').map(Number).every(Number.isSafeInteger)||!Number.isSafeInteger(f?.gold))return false;
    return Farm.claimTile(f,target.hid,target.cell);
  }
  function workComponent(f,req) {
    if(req.op==='offer')return animals[req.page.entity.wildSpecies||req.page.entity.species]?.rarity===0?'yield':null;
    if(req.op!=='harvest')return null;
    const crop=crops[subject(f,req.page)?.id];
    return crop&&crop.band<2&&!crop.poison?'yield':null;
  }
  function resolve(f,s,req,quality,roll,gain,boost,context) {
    const live=taskRequest(f,s,req.op,req.page,req.key,context);
    if(req.op==='offer')return sameTame(live,req)?resolveTame(f,s,req,quality,gain,boost,context):null;
    if(!live||typeof live==='string'||live.life!==req.life||live.step!==req.step||live.variant!==req.variant||live.unpaid!==req.unpaid)return null;
    if(req.op==='harvest'){
      const bag=s.farmGoods ||= {};
      const plant=subject(f,req.page), specimen=ecology.species(plant.id);
      if(specimen){
        const samples=forage.quantity(req.page.entity.farmKey,plant,specimen,s.sk.harvesting||0,quality);
        if(quality>=.7&&!(context?.addHarvest ? context.addHarvest([[ecology.specimen(specimen.id),samples]]) :
          Farm.size(bag)+samples<=100&&Farm.change(bag,ecology.specimen(specimen.id),samples)))return null;
        f.patches[req.page.entity.farmKey]={pos:plant.pos,at:f.time+(specimen.legend?.art?Farm.day:6*Farm.minute)};
        if(quality<.7)return {message:'The specimen is lost.'};
        gain(s,'harvesting',specimen.gate,quality);
        return {message:'You gathered '+samples+' × '+specimen.name+'.',
          progress:{activity:'field',tier:specimen.circle,lot:plant.life,specimen:specimen.id,samples}};
      }
      const c=crops[plant.id],result=Farm.harvest(plant.id,quality,roll);
      if(result.samples&&plant.tile)result.samples+=req.seasonBonus===1?1:0;
      const {seeds,hit}=result;
      const wild=!plant.tile&&req.page.entity.farmKey!==lessonOatsKey;
      const samples=wild&&seeds?forage.quantity(req.page.entity.farmKey,plant,c,s.sk.harvesting||0,quality):
        seeds&&boost&&workComponent(f,req)?boost(result.samples,context?.addHarvest?Infinity:Math.max(result.samples,100-Farm.size(bag)-seeds)):result.samples;
      if(seeds&&(context?.addHarvest?!context.addHarvest([[Farm.seed(plant.id),seeds],[Farm.sample(plant.id),samples]]):
        Farm.size(bag)+seeds+samples>100))return null;
      const cultivated=plant.tile?.crop;
      if(plant.tile)plant.tile.crop=null;
      else f.patches[req.page.entity.farmKey]={pos:plant.pos,at:f.time+6*Farm.minute};
      let documented=false;
      if(seeds){
        (s.harvestedCrops ||= {})[plant.id]=true;
        if(!context?.addHarvest){
          Farm.change(bag,Farm.seed(plant.id),seeds);
          Farm.change(bag,Farm.sample(plant.id),samples);
        }
        if(plant.tile&&req.skill==='farming')documented=careers.recordCrop(f,s,{plant:cultivated,
          quantity:samples,region:context?.environment?.(req.page.entity)?.region,quality});
        gain(s,req.skill||'harvesting',c.gate,quality);
      }
      return {extra:samples-result.samples,documented,message:seeds?`You gathered ${seeds} seed and ${samples} ${c.sample.toLowerCase()}${samples===1?'':'s'}.`:
        'The plant is lost.'+(hit?` Poison deals ${hit} damage.`:''),hit,progress:seeds?{activity:plant.tile?'crop':'field',tier:c.circle||req.circle,carer:plant.carer||null,lot:plant.life,specimen:plant.id,samples}:null};
    }
    if(req.op==='rural-work'){
      if(quality<.7)return {message:'The employer supplies another attempt.'};
      const work=careers.complete(f,s,req,quality,context?.careerActive);
      if(!work)return null;
      gain(s,req.skill,req.gate,quality);
      return {message:work.paid?'Work complete. You earned '+work.paid+' gold.':'Work saved. Walk locally before returning for the next stage.',
        progress:{activity:'rural-work',tier:req.circle}};
    }
    if(req.op==='job'){
      if(quality<.7)return {message:'The job is unfinished. Try again with fresh materials.'};
      if(live.unpaid)return {message:'You completed unpaid practice.',practice:true};
      f.jobs[req.skill]={day:Farm.currentDay(f),count:job(f,req.skill)+1};
      gain(s,req.skill,req.gate,quality);
      return {message:'You completed the job and returned the materials.',progress:{activity:'nursery',tier:req.circle}};
    }
    return null;
  }
  function resolveTame(f,s,req,quality,gain,boost,context) {
    const member=req.page.entity;
    const species=member.wildSpecies||member.species, a=animals[species],sight=f.sightings[sightingKey(member)];
    if(!sight.attempt){
      const stall=Farm.freeStalls(f)[0];
      const foster=!Farm.stallFree(f)&&careers.fosterFree(f,s,req.page.entity.r)?s.uid:null;
      if(!Farm.stallFree(f)&&!foster)return null;
      if(!(context?.spendOffering ? context.spendOffering(req.key,req.offering) : Farm.spendFood(s,req.key)))return null;
      sight.attempt={v:1,owner:s.uid,tamed:0,patience:100,step:0,rev:0,plate:req.plate,...(req.offeringName?{offeringName:req.offeringName}:{}),...(stall?{stall}:{}),...(foster?{foster}:{})};
    }
    const attempt=sight.attempt;
    attempt.plate=req.plate;
    attempt.step++;attempt.rev++;
    const rarity=species==='hart'?1:a.rarity;
    const basic=tameBars(attempt,quality,rarity);
    const improved=boost&&workComponent(f,req)?tameBars(attempt,quality,rarity,boost):basic;
    if(quality>=.7)gain(s,'taming',a.gate,quality);
    Object.assign(attempt,improved);
    const extra=improved.tamed-basic.tamed;
    const bars={tamed:attempt.tamed,patience:attempt.patience,plate:attempt.plate};
    if(attempt.tamed===100){
      f.stable.animals[sight.life]={species,name:a.name,cargo:{},rider:null,
        ...(/^[1-8]$/.test(req.page.entity.r)?{earned:{owner:s.uid,region:req.page.entity.r,
          rank:Math.min(120,Math.floor(s.sk.taming||0)),nextTraining:f.time}}:{}),...(attempt.stall?{stall:attempt.stall}:{}),...(attempt.foster?{foster:attempt.foster}:{})};
      f.discoveries[species]=true;
      if(member.wildSpecies)delete f.sightings[sightingKey(member)];
      else retire(f,species);
      return {extra,message:a.name+' is tamed and has a place in your stable.',tamed:true,bars,progress:{activity:'tame',tier:a.circle||req.circle,lot:sight.life,animal:sight.life,specimen:species,food:attempt.offeringName||req.key}};
    }
    const next=tameRequest(f,s,req.page,req.key,context);
    if(!attempt.patience){
      abandon(f,s,next);
      return {message:'The animal spooked. The stall is free. Try again after two active minutes.',spooked:true,bars};
    }
    return {extra,message:quality>=.7?'The animal is growing calmer around you.':'The animal is startled. Your taming progress holds.',next,bars};
  }
  // Only an ordinary, still-current outdoor sighting can be challenged.
  // The same saved life backs either a tame or a defeat.
  function huntable(f,e){
    if(e?.kind!=='farmwild'||!e.farmEntity||e.dead||e.dying!=null||e.caveId||e.paid||
       e.storyVisitor||e.owner||e.species==='a11'||!animals[e.species])return false;
    const sight=f.sightings[e.species];
    return !!sight&&e.life===sight.life&&!sight.attempt&&!(sight.retreat>f.time)&&
      (!sight.space||sight.space==='world')&&!(sight.until<=f.time)&&
      sight.pos[0]===e.x&&sight.pos[1]===e.y;
  }
  function retire(f,species) {
    delete f.sightings[species];
    f.draws[species]={next:f.time+Farm.day,misses:0};
  }
  return {careers,huntable,sightingKey,populate,populateCave,populateCaveForage,populateLessonOats,lessonOatsKey,job,taskRequest,workComponent,resolve,retire,tameState,soothe,abandon,visibleLimit,
    tools,hasTool,tameBars,harvestBatch,resolveBatch,workPlot,claimPlot};
})();
if (typeof module!=='undefined') module.exports=FarmField;
