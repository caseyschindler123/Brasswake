/* Personal lesson receipts are saved with the current character in their world. */
const ReidLessons = (() => {
  const titles = Object.freeze({ oats:'Forage for wild oats', fishing:'Catch a fish at the end of the pier',
    water:'Plant and water oats at the nursery', tonic:'Brew a Healing Potion', crafting:'Build a storage chest', taming:'Befriend the Dock Cat' });
  const kits = Object.freeze({ oats:'field', water:'field', fishing:'fishing', taming:'taming', tonic:'alchemy', crafting:'crafting' });
  const state = actor => actor?.reidLessons?.v === 1 ? actor.reidLessons : {};
  const write = actor => {
    if (state(actor).v !== 1) actor.reidLessons = { v: 1 };
    return actor.reidLessons;
  };
  function captureHistoricPier(actor) {
    const current=state(actor);
    if(current.active==='fishing')current.atPier=true;
    // An old harvest receipt already proves the player gathered oats. The former buyer quiz is retired.
    if(current.gathered&&!current.oats){
      current.oats=true;
      if(current.active==='oats')select(actor,null,true);
    }
    if(current.active&&!Object.hasOwn(kits,current.active))select(actor,null);
  }
  const rod = Object.freeze({id:'starter-rod', name:'Starter fishing rod', slot:'weapon',
    rarity:'common', ic:'rod', fishingTool:true, stats:Object.freeze({})});
  const kit = actor => actor?.professionInventory?.kits?.fishing;
  function carriedPole(actor) {
    const id=kit(actor)?.selection?.pole?.id;
    const row=id&&actor.professionInventory.tools?.[id];
    if(row?.item?.kitId==='fishing'&&row.count>0)return row.item;
    return null;
  }
  const ownsRod = actor => kit(actor)?Object.values(actor.professionInventory.tools||{}).some(row=>row?.item?.kitId==='fishing'&&row.count>0):actor?.fishingRod?.id===rod.id;
  const rodBanked = actor => actor?.fishingRod?.id === rod.id && actor.fishingRod.banked === true;
  const rodItem = actor => kit(actor)?(carriedPole(actor)?{...rod,name:carriedPole(actor).name}:null):
    ownsRod(actor)&&!rodBanked(actor)?rod:null;
  const hasEquippedRod = actor => !!rodItem(actor) && actor.eq?.weapon === rod.id;
  function migrateRod(actor) {
    if (kit(actor) || actor?.fishingRod?.id !== rod.id) return;
    if (rodBanked(actor)) {
      if (actor.eq?.weapon === rod.id) delete actor.eq.weapon;
    } else if (actor.fishingRod.equipped === true) (actor.eq ??= {}).weapon = rod.id;
    delete actor.fishingRod.equipped;
  }
  function issueRod(actor) {
    if (ownsRod(actor) || rodBanked(actor) || kit(actor)?.banked) return false;
    actor.fishingRod = {id:rod.id};
    return true;
  }
  const completed = (actor, id) => id === 'fishing' ? state(actor).fishing === true : !!state(actor)[id];
  const graduated = actor => Object.keys(titles).every(id => completed(actor,id) ||
    (id==='crafting' && state(actor).departed===true));
  const departed = actor => graduated(actor) && state(actor).departed === true;
  function depart(actor) {
    if(!graduated(actor) || departed(actor))return false;
    Object.assign(write(actor),{active:null,atPier:false,departed:true});
    return true;
  }
  // Keep a manual task across optional guidance. Never overwrite a newer selection on exit.
  function select(actor, id, finished=false) {
    const progress=write(actor);
    const next=Object.hasOwn(kits,id)&&!completed(actor,id)&&!departed(actor)?id:null;
    const ownsPin=progress.active && actor.trackedTask==='lesson.'+progress.active;
    if(next){
      if(!ownsPin)progress.previousTask=actor.trackedTask;
      actor.trackedTask='lesson.'+next;
    }else{
      if(ownsPin){
        if(finished && actor.firstDay?.stage==='activity')actor.trackedTask='first-day';
        else if(progress.previousTask===undefined)delete actor.trackedTask;
        else actor.trackedTask=progress.previousTask;
      }
      delete progress.previousTask;
    }
    progress.atPier=next==='fishing'||(finished&&progress.active==='fishing');
    progress.active=next;
    return next;
  }
  function missing(actor,id,kit){
    if(id==='fishing'&&rodBanked(actor))return 'Pick up your pole at the bank.';
    if(kit.banked)return 'Collect your kit from the bank before we set out.';
    if(!kit.tier)return null;
    if(!kit.used.tools)return id==='fishing'?'Retrieve your pole or buy one at the fish counter.':
      'Your tool is missing. Check the bank or return to where you fell.';
    if(id==='fishing'&&!kit.used.supplies)return 'Buy a lure at the fish counter.';
    if(id==='fishing'&&kit.used.catches>=kit.limits.catches)return 'Free a space in Catches before fishing.';
    return null;
  }
  function sow(actor,farm){
    const progress=state(actor);
    if(progress.active!=='water'||progress.planted||progress.water)return false;
    // Nursery stock funds a single demonstration row. No parcel or household balance is created.
    const tile={soil:'tilled'};
    if(!farm.sow({gold:1,serial:0},tile,{[farm.seed('oats')]:1},'oats',0))return false;
    progress.planted=tile.crop;
    return true;
  }
  function see(actor, scene) {
    const progress = write(actor);
    progress.seen ??= {};
    if (progress.seen[scene]) return false;
    progress.seen[scene] = true;
    return true;
  }
  function accompany(actor, active) {
    write(actor).atPier = !!active;
  }
  const pierFish = {
    'harbor-sprat':['That’s a sprat! Look how small he is.'],
    'dock-perch':['You caught a dock perch! These are really good to eat.'],
    'sand-goby':['A goby! Look at his little face!'],
    'common-dab':['Oh, I love dabs! See how both eyes are on the same side of his head?'],
    'sea-bass':['You caught a sea bass right here off the pier!'],
    'brass-scaled-wrasse':['Oh, wow. That’s a brass-scaled wrasse!',
      'Look at the size of it! That’s bigger than anything I’ve caught.',
      'I’ve fished here for years and I’ve never seen one. Can I get a closer look?']
  };
  function reactToLanding(actor, receipt, now, reel) {
    const progress = state(actor);
    if (!progress.atPier || receipt?.fid !== 'f1-pier' || receipt.destination?.access !== 'shore' ||
        !Number.isFinite(now) || !Number.isFinite(receipt.at) || !Number.isFinite(reel) || reel <= 0 || now < receipt.at + reel ||
        !Number.isSafeInteger(receipt.sequence) || receipt.sequence <= (progress.lastPierReaction?.sequence || 0) ||
        typeof receipt.castId !== 'string') return null;
    progress.lastPierReaction = {castId:receipt.castId, sequence:receipt.sequence};
    const first=!progress.caughtAtPier;
    progress.caughtAtPier = true;
    const species = typeof receipt.species === 'string' ? receipt.species.replace(/^fish-/,'') : '';
    return first?['WHOA! He absolutely GORKED it!!', ...(pierFish[species]||[]),
      'Look in Catches in your Tackle Box. Eat the fish or sell it at the fish counter.']:
      ['You got one!', ...(pierFish[species] || [])];
  }
  function record(actor, event) {
    if (!actor || !event) return false;
    const current = state(actor);
    let field, value = true;
    switch (event.type) {
      case 'pier-landing': {
        const receipt=event.receipt;
        if(current.active!=='fishing'||!current.atPier||!hasEquippedRod(actor)||
           receipt?.fid!=='f1-pier'||receipt.destination?.access!=='shore'||receipt.destination.owner!==actor.uid||
           receipt.species!=='fish-harbor-sprat'||!Number.isSafeInteger(receipt.sequence)||receipt.sequence<1||
           receipt.castId!==receipt.destination.world+':'+actor.uid+':cast:'+receipt.sequence)return false;
        field='fishing';
        break;
      }
      case 'wild-harvest':
        if (current.active !== 'oats' || !['oats','plant.oats'].includes(event.speciesId) || !(event.samples > 0)) return false;
        current.gathered=event.samples;
        field = 'oats';
        break;
      case 'water':
        if(current.active!=='water'||!current.planted||event.row!==2||event.care!==1)return false;
        field='water';
        value={row:event.row,care:event.care};
        break;
      case 'crafting':
      case 'tonic':
        if (current.active !== event.type) return false;
        field = event.type;
        break;
      case 'cat-training':
        if(current.active!=='taming'||event.species!=='a11'||!current.cat||event.success!==true)return false;
        field = 'taming';
        break;
      case 'cat':
        field = 'cat';
        break;
      default:
        return false;
    }
    const changed = !current[field];
    if (changed) write(actor)[field] = value;
    if (completed(actor, state(actor).active)) select(actor,null,true);
    return changed;
  }
  function bed(actor) {
    const saved=state(actor).water;
    const damp=saved===true||saved?.row===2&&saved.care===1;
    return [
      {row:1,crop:{id:'oats',care:1,elapsed:6*60000}},
      {row:2,crop:damp?{id:'oats',care:1,elapsed:0}:state(actor).planted?{...state(actor).planted}:null,damp},
      {row:3,crop:{id:'oats',care:1,elapsed:6*60000}},
    ];
  }
  function projection(seed) {
    const course=typeof Learning==='undefined'?require('../learning'):Learning;
    return {...course.business(0,seed,{projectionForm:'named'}),learningPrepared:true};
  }
  function careTask(){return projection(19);}
  function workshopTask(seed=31){return projection(seed);}
  return { careTask, workshopTask, titles, kits, missing, sow, graduated, departed, depart, state, captureHistoricPier, select, see, accompany, reactToLanding, record, completed, ownsRod, rodBanked, issueRod, rodItem, migrateRod, hasEquippedRod, bed };
})();
if (typeof module !== 'undefined') module.exports = ReidLessons;
