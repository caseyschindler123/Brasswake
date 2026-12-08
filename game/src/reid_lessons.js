/* Personal lesson receipts are saved with the current character in their world. */
const ReidLessons = (() => {
  const titles = { oats: 'Gather wild oats', fishing: 'Cast from the pier', water: 'Water the teaching bed', tonic: 'Brew a Healing Draught' };
  const state = actor => actor?.reidLessons?.v === 1 ? actor.reidLessons : {};
  const write = actor => {
    if (state(actor).v !== 1) actor.reidLessons = { v: 1 };
    return actor.reidLessons;
  };
  function captureHistoricPier(actor) {
    if(state(actor).pierHistoryChecked===true)return;
    const progress=write(actor);
    if(actor.fishd?.['f1-pier']?.n>0)progress.cast=true;
    progress.pierHistoryChecked=true;
  }
  const ownsRod = actor => actor?.fishingRod?.id === 'starter-rod';
  const hasEquippedRod = actor => ownsRod(actor) && actor.fishingRod.equipped === true;
  function issueRod(actor) {
    if (ownsRod(actor)) return false;
    actor.fishingRod = { id: 'starter-rod', equipped: false };
    return true;
  }
  function equipRod(actor, equipped) {
    if (!ownsRod(actor)) return false;
    actor.fishingRod.equipped = equipped;
    return true;
  }
  const completed = (actor, id) => id === 'fishing' ? state(actor).fishing === true : !!state(actor)[id];
  function select(actor, id) {
    write(actor).active = Object.hasOwn(titles, id) && !completed(actor, id) ? id : null;
  }
  function record(actor, event) {
    if (!actor || !event) return false;
    const current = state(actor);
    let field, value = true;
    switch (event.type) {
      case 'pier-cast':
        if (event.siteId !== 'f1-pier') return false;
        field = 'cast';
        break;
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
      case 'cat':
        field = 'cat';
        break;
      default:
        return false;
    }
    const changed = !current[field];
    if (changed) write(actor)[field] = value;
    syncFishing(actor);
    if (completed(actor, state(actor).active)) write(actor).active = null;
    return changed;
  }
  function syncFishing(actor) {
    if (state(actor).active !== 'fishing' || !hasEquippedRod(actor)) return;
    if (state(actor).cast) {
      write(actor).fishing = true;
      write(actor).active = null;
    }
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
  function careTask(farm,actor) {
    const rows=bed(actor).map(({row,crop})=>[row,farm.crops[crop.id].name,farm.chore(crop).kind]);
    const cols=['bed','crop','care'];
    const script='CREATE TABLE farm_records (bed INTEGER, crop TEXT, care TEXT); INSERT INTO farm_records VALUES '+
      rows.map(([row,crop,care])=>"("+row+",'"+crop+"','"+care+"')").join(',');
    return {id:'reid-teaching-bed',r:1,kind:'read',practice:false,kw:['SELECT','FROM'],tables:['farm_records'],
      ask:'Copy the care sheet. Show the bed, crop and care columns from farm_records.',
      ret:'bed, crop, care',sql:'SELECT bed, crop, care FROM farm_records',careSheet:{cols,rows,script}};
  }
  function workshopTask(recipe,material) {
    const cols=['recipe','ingredient','quantity'];
    const rows=[[recipe.name,material,recipe.mats]];
    const literal=value=>"'"+value.replaceAll("'","''")+"'";
    const readScript='CREATE TABLE workshop_recipe (recipe TEXT, ingredient TEXT, quantity INTEGER); '+
      'INSERT INTO workshop_recipe VALUES ('+literal(recipe.name)+','+literal(material)+','+recipe.mats+');';
    return {id:'reid-healing-draught',r:1,kind:'read',kw:['SELECT','FROM'],tables:['workshop_recipe'],schemaOnly:true,
      ask:'Show the ingredient and quantity columns from workshop_recipe.',
      tip:'Use SELECT for the two columns and FROM for the workshop table.',
      ret:'ingredient, quantity',sql:'SELECT ingredient, quantity FROM workshop_recipe',readScript,pattern:{cols,rows}};
  }
  return { careTask, workshopTask, titles, state, captureHistoricPier, select, record, completed, ownsRod, issueRod, equipRod, hasEquippedRod, syncFishing, bed };
})();
if (typeof module !== 'undefined') module.exports = ReidLessons;
