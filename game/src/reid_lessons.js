/* Personal lesson receipts are saved with the current character in their world. */
const ReidLessons = (() => {
  const titles = { oats: 'Forage for wild oats', fishing: 'Catch a fish at the end of the pier', water: 'Water the teaching bed', tonic: 'Brew a Healing Draught', taming: 'Befriend the Dock Cat' };
  const state = actor => actor?.reidLessons?.v === 1 ? actor.reidLessons : {};
  const write = actor => {
    if (state(actor).v !== 1) actor.reidLessons = { v: 1 };
    return actor.reidLessons;
  };
  function captureHistoricPier(actor) {
    const current=state(actor);
    if(current.active==='fishing')current.atPier=true;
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
  const graduated = actor => Object.keys(titles).every(id => completed(actor,id));
  const departed = actor => graduated(actor) && state(actor).departed === true;
  function depart(actor) {
    if(!graduated(actor) || departed(actor))return false;
    Object.assign(write(actor),{active:null,atPier:false,departed:true});
    return true;
  }
  function select(actor, id) {
    write(actor).active = Object.hasOwn(titles, id) && !completed(actor, id) ? id : null;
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
    'harbor-sprat':['A little sprat! He’s tiny, but he’s perfect.'],
    'dock-perch':['A dock perch! That’s a proper fish. That’s dinner!'],
    'sand-goby':['A goby! Look at his little face!'],
    'common-dab':['A dab! Look, he’s totally flat, and both his eyes are on one side. I love him.'],
    'sea-bass':['A SEA BASS? Off the pier, on your first lesson? Are you kidding me?'],
    'brass-scaled-wrasse':['Dude. That’s a brass-scaled wrasse.',
      'DUDE. That is AWESOME. That’s bigger than anything I’ve ever caught!',
      'I’ve been fishing off this pier for years and I’ve never even seen one. Dude, that is awesome. Wait till people hear about this!']
  };
  function reactToLanding(actor, receipt, now, reel) {
    const progress = state(actor);
    if (!progress.atPier || receipt?.fid !== 'f1-pier' || receipt.destination?.access !== 'shore' ||
        !Number.isFinite(now) || !Number.isFinite(receipt.at) || !Number.isFinite(reel) || reel <= 0 || now < receipt.at + reel ||
        !Number.isSafeInteger(receipt.sequence) || receipt.sequence <= (progress.lastPierReaction?.sequence || 0) ||
        typeof receipt.castId !== 'string') return null;
    progress.lastPierReaction = {castId:receipt.castId, sequence:receipt.sequence};
    progress.caughtAtPier = true;
    const species = typeof receipt.species === 'string' ? receipt.species.replace(/^fish-/,'') : '';
    return ['Whooooooa, he absolutely GORKED it!', ...(pierFish[species] || [])];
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
        field = 'gathered';
        value = event.samples;
        break;
      case 'oats-buyer':
        if (current.active !== 'oats' || !current.gathered) return false;
        field = 'oats';
        break;
      case 'water':
        if(current.active!=='water'||event.row!==2||event.care!==1)return false;
        field='water';
        value={row:event.row,care:event.care};
        break;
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
    if (completed(actor, state(actor).active)) write(actor).active = null;
    return changed;
  }
  function bed(actor) {
    const saved=state(actor).water;
    const damp=saved===true||saved?.row===2&&saved.care===1;
    return [
      {row:1,crop:{id:'oats',care:1,elapsed:6*60000}},
      {row:2,crop:{id:'oats',care:damp?1:0,elapsed:0},damp},
      {row:3,crop:{id:'oats',care:1,elapsed:6*60000}},
    ];
  }
  function careTask() {
    const cols=['batch_id','supplier','pack_size'];
    const rows=[[1,'Acme','Small'],[2,'Apex','Large'],[3,'Metro','Small']];
    const script="CREATE TABLE seed_batches (batch_id INTEGER, supplier TEXT, pack_size TEXT); "+
      "INSERT INTO seed_batches VALUES (1,'Acme','Small'),(2,'Apex','Large'),(3,'Metro','Small');";
    return {id:'reid-teaching-bed',r:1,kind:'read',practice:false,kw:['SELECT','FROM'],tables:['seed_batches'],
      ask:'Show batch_id, supplier and pack_size from seed_batches.',
      ret:'batch_id, supplier, pack_size',sql:'SELECT batch_id, supplier, pack_size FROM seed_batches',careSheet:{script},
      patterns:{seed_batches:{cols,rows}}};
  }
  function workshopTask() {
    const cols=['supplier','product','quantity'];
    const rows=[['Acme','Saline',3],['Apex','Gauze',2]];
    const readScript="CREATE TABLE clinic_supplies (supplier TEXT, product TEXT, quantity INTEGER); "+
      "INSERT INTO clinic_supplies VALUES ('Acme','Saline',3),('Apex','Gauze',2);";
    return {id:'reid-healing-draught',r:1,kind:'read',kw:['SELECT','FROM'],tables:['clinic_supplies'],schemaOnly:true,
      ask:'Show the product and quantity columns from clinic_supplies.',
      tip:'Use SELECT for the two columns and FROM for the table.',
      ret:'product, quantity',sql:'SELECT product, quantity FROM clinic_supplies',readScript,pattern:{cols,rows}};
  }
  return { careTask, workshopTask, titles, graduated, departed, depart, state, captureHistoricPier, select, see, accompany, reactToLanding, record, completed, ownsRod, rodBanked, issueRod, rodItem, migrateRod, hasEquippedRod, bed };
})();
if (typeof module !== 'undefined') module.exports = ReidLessons;
