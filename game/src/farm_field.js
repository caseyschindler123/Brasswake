/* Persistent field populations and result-based profession actions. */
const FarmFieldRules = typeof Farm !== 'undefined' ? Farm : require('./farm');
const FarmField = (() => {
  const Farm = FarmFieldRules;
  const {crops,animals}=Farm;
  function populate(f,region,site,roll) {
    const out=[];
    for(let i=0;i<6;i++){
      const key=region+':'+i;
      let patch=f.patches[key];
      if(!patch || !patch.id&&patch.at<=f.time){
        const id=Farm.wildCrop(region,roll(),roll());
        const pos=site(region,id,patch?.pos);
        if(pos)f.patches[key]=patch={id,pos,life:Farm.nextId(f)};
      }
      if(patch?.id)out.push({kind:'farmplant',farmKey:key,life:patch.life,pos:patch.pos,name:crops[patch.id].name,crop:patch.id});
    }
    for(const [species,a] of Object.entries(animals)){
      if(a.region!==region)continue;
      const draw=f.draws[species] ||= {next:0,misses:0};
      let sight=f.sightings[species];
      if(!sight && draw.next<=f.time){
        const lucky=roll()<a.chance||draw.misses+1>=a.guarantee;
        if(lucky) {
          const pos=site(region,species);
          if(pos){f.sightings[species]=sight={pos,life:Farm.nextId(f)};draw.misses=0;}
        } else draw.misses++;
        draw.next=f.time+Farm.day;
      }
      if(sight&&!(sight.retreat>f.time))out.push({kind:'farmwild',species,life:sight.life,pos:sight.pos,name:a.name,sprite:a.sprite});
    }
    return out;
  }
  function subject(f,page) {
    if(page.view==='plot'){
      const tile=f.parcels[page.entity.hid]?.tiles[page.key];
      if(tile?.crop&&Farm.ripe(tile.crop))return {id:tile.crop.id,life:tile.crop.life,tile};
    }
    if(page.view==='wild'){
      const patch=f.patches[page.entity.farmKey];
      if(patch?.id&&patch.life===page.entity.life)return patch;
    }
    return null;
  }
  function job(f, key) {
    return f.jobs[key]?.day===Farm.currentDay(f)?f.jobs[key].count:0;
  }
  function taskRequest(f,s,op,page,key) {
    if(op==='harvest'){
      const plant=subject(f,page);
      if(!plant)return 'This plant is no longer ready.';
      const c=crops[plant.id];
      if((s.sk.harvesting||0)<c.gate)return 'Harvesting '+c.gate+' is required.';
      if(Farm.size(s.farmGoods||{})>95)return 'Make room for both the sample and seeds.';
      return {op,page,life:plant.life,circle:c.circle,variant:plant.life, label:'Harvest '+c.name,
        risk:c.poison?`A failed harvest can deal ${c.poison[1]} poison damage (${c.poison[0]*100}% chance). The plant is lost on failure.`:'Your submission resolves this harvest.'};
    }
    if(op==='offer'){
      const a=animals[page.entity.species], sight=f.sightings[page.entity.species], attempt=sight?.attempt;
      if(!sight||sight.life!==page.entity.life||sight.retreat>f.time)return 'The animal has moved on.';
      if(attempt&&attempt.owner!==s.uid)return 'Another member of your household has begun taming this animal.';
      if((s.sk.taming||0)<a.gate)return 'Animal Taming '+a.gate+' is required.';
      const food=Farm.sample(a.food);
      if(key!==food)return 'This creature only accepts '+crops[a.food].sample.toLowerCase()+'.';
      if(!attempt&&!Farm.stallFree(f))return 'Add or free a stall before offering food.';
      if(!attempt&&!(s.farmGoods?.[food]>0))return 'Bring the required food first.';
      const step=attempt?.step||0;
      return {op,page,key,life:sight.life,circle:a.circle,step,variant:sight.life+step,label:'Tame '+a.name,
        risk:`Trust ${attempt?.trust||0}/${a.trust}. Question ${step+1} of 3. ${attempt?'Your offering is already paid.':'The first submission spends one offering.'}`};
    }
    if(op==='job'){
      const [skill,index]=key.split(':'),gate=Farm.bands[+index];
      if(!['farming','harvesting','taming'].includes(skill)||gate==null||(s.sk[skill]||0)<gate)return 'This practice is still locked.';
      if(job(f,skill)>=2)return 'You have completed today’s two jobs.';
      return {op,page,key,skill,gate,circle:+index+1,variant:Farm.currentDay(f)*2+job(f,skill),label:'Profession practice'};
    }
    return null;
  }
  function resolve(f,s,req,quality,roll,gain) {
    const live=taskRequest(f,s,req.op,req.page,req.key);
    if(!live||typeof live==='string'||live.life!==req.life||live.step!==req.step||live.variant!==req.variant)return null;
    const bag=s.farmGoods ||= {};
    if(req.op==='harvest'){
      const plant=subject(f,req.page),c=crops[plant.id],result=Farm.harvest(plant.id,quality,roll);
      const {seeds,samples,hit}=result;
      if(plant.tile)plant.tile.crop=null;
      else f.patches[req.page.entity.farmKey]={pos:plant.pos,at:f.time+6*Farm.minute};
      if(seeds){
        Farm.change(bag,Farm.seed(plant.id),seeds);
        Farm.change(bag,Farm.sample(plant.id),samples);
        gain(s,'harvesting',c.gate,quality);
      }
      return {message:seeds?`You gathered ${seeds} seed and ${samples} ${c.sample.toLowerCase()}${samples===1?'':'s'}.`:
        'The plant is lost.'+(hit?` Poison deals ${hit} damage.`:''),hit};
    }
    if(req.op==='job'){
      if(quality<.7)return {message:'The job is unfinished. Try again with fresh materials.'};
      f.jobs[req.skill]={day:Farm.currentDay(f),count:job(f,req.skill)+1};
      gain(s,req.skill,req.gate,quality);
      return {message:'You completed the job and returned the materials.'};
    }
    const species=req.page.entity.species, a=animals[species],sight=f.sightings[species];
    if(!sight.attempt){
      Farm.change(bag,req.key,-1);
      sight.attempt={owner:s.uid,trust:0,step:0};
    }
    const attempt=sight.attempt;
    attempt.step++;
    if(quality>=.7){
      gain(s,'taming',a.gate,quality);
      attempt.trust+=quality===1?2:1;
    }
    if(attempt.trust>=a.trust){
      f.stable.animals[sight.life]={species,name:a.name,cargo:{},rider:null};
      f.discoveries[species]=true;
      retire(f,species);
      return {message:a.name+' trusts you and has a place in your stable.',tamed:true};
    }
    if(quality<.7||attempt.step>=3){
      delete sight.attempt;
      sight.retreat=f.time+2*Farm.minute;
      return {message:'The animal retreats. Bring another offering when it returns.'};
    }
    return {message:`Trust ${attempt.trust}/${a.trust}. The animal is still listening.`,next:{...req,step:attempt.step,variant:sight.life+attempt.step}};
  }
  function retire(f,species) {
    delete f.sightings[species];
    f.draws[species]={next:f.time+Farm.day,misses:0};
  }
  return {populate,taskRequest,resolve,retire};
})();
if (typeof module!=='undefined') module.exports=FarmField;
