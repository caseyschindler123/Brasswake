// Each world owns its five characters and shared household/learning rewards.
// The active-world facade is deliberately absent from serialized saves.
const CharacterWorlds = (() => {
  const version = 10, count = 3, slots = 5;
  const shared = ['cur', 'main', 'slots', 'homes', 'codex', 'paid', 'djp', 'cmds', 'learning', 'learningHistory', 'atlas', 'wv', 'landmarkSurvey', 'adventurers'];
  const learning = typeof Learning !== 'undefined' ? Learning : typeof require === 'function' ? require('./learning') : null;
  const sqlMastery = typeof SqlMastery !== 'undefined' ? SqlMastery : require('./sql_mastery');
  const calendarRules = typeof WorldCalendar !== 'undefined' ? WorldCalendar : require('./world_calendar');
  const farmRules = typeof Farm !== 'undefined' ? Farm : require('./farm');
  const record = value => value && typeof value === 'object' && !Array.isArray(value);
  const content = typeof Content !== 'undefined' ? Content : require('./quests');
  // A dated drink records a well. A marked guide destination, or a named
  // errand, can identify a returning survey even when importing on a new device.
  function legacySurvey(slots) {
    const scores = [0,0];
    function compare(id, matches) {
      if(typeof id!=='string')return;
      const match = /^p([1-8])-([0-7])$/.exec(id);
      if (!match) return;
      content.landmarkSurveys.forEach((survey,i)=>{
        if(matches(survey[+match[1]-1].kinds[+match[2]]))scores[i]++;
      });
    }
    for(const slot of slots.filter(Boolean)){
      for(const [id,claim] of Object.entries(slot.poi||{})){
        if(typeof claim==='string'&&/^\d{4}-\d{1,2}-\d{1,2}$/.test(claim))compare(id,k=>k==='well');
        else if(claim===1)compare(id,k=>!['well','graves'].includes(k));
      }
      compare(slot.cartography?.waypoint?.id,k=>k==='well'||k==='graves');
      for(const job of Object.values(slot.er?.a||{})){
        if(job?.type==='find'&&typeof job.who==='string')compare(job.at,k=>
          content.PLACES[k][0].toLowerCase().replace(/^(a|an|the) /,'')===job.who.toLowerCase().replace(/^(a|an|the) /,''));
      }
    }
    if(scores[0]!==scores[1])return scores[0]>scores[1]?1:2;
    // Only ambiguous, unversioned saves need the original region-one draw.
    let seed=1647634745;
    const kinds=['stones','statue','graves','camp','wagon','dig','cairn','hollow','well'];
    kinds.sort(()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5;});
    return kinds[2]==='graves'?2:1;
  }
  const clone = value => JSON.parse(JSON.stringify(value));
  const freshWorld = () => ({calendar:calendarRules.fresh(Math.floor(Math.random()*0x100000000)), era:1, watersRevision:2, estateVersion:1, landmarkSurvey:1, cur:-1, main:-1, slots:Array(slots).fill(null), homes:[], codex:{}, paid:{}, djp:{}, cmds:{}, sqlMastery:sqlMastery.fresh()});
  const supports = value => [6,7,8,9,version].includes(value);
  function migrationCalendar(source, index) {
    const identity = source?.slots?.find?.(slot => typeof slot?.uid === 'string')?.uid ?? '';
    let seed = (0x9e3779b1 + index) >>> 0;
    for (const letter of identity) seed = Math.imul(seed ^ letter.codePointAt(0), 16777619) >>> 0;
    return calendarRules.normalize(source?.calendar, seed);
  }
  function normalizeWorld(value, index, era) {
    const source = record(value) ? value : {}, world = freshWorld();
    world.estateVersion=source.estateVersion===1?1:0;
    if (record(source.cardRooms)) world.cardRooms = clone(source.cardRooms);
    const criminalRules = typeof CriminalLaw === 'undefined' ? require('./criminal_law') : CriminalLaw;
    world.slots = Array.from({length:slots}, (_, index) => record(source.slots?.[index])
      ? criminalRules.normalizeCharacter(clone(source.slots[index])) : null);
    // An interrupted legacy upgrade must derive the same schedule on retry.
    world.calendar = migrationCalendar({ slots:world.slots, calendar:source.calendar }, index);
    if(source.landmarkSurvey===1||source.landmarkSurvey===2)world.landmarkSurvey=source.landmarkSurvey;
    else if(world.slots.some(Boolean))world.landmarkSurvey=legacySurvey(world.slots);
    for (const key of ['codex','paid','djp','cmds']) if (record(source[key])) world[key] = clone(source[key]);
    // Older account readers retain additive character fields but drop new
    // world keys. Recover the newest bounded learning mirror without losing
    // any ordinary character/world state or changing the account envelope.
    const records = [source.learning,...world.slots.map(s=>s&&s.learningSnapshot)].filter(record);
    if(records.length){records.sort((a,b)=>(b.rev||0)-(a.rev||0));world.learning=learning?learning.normalize(records[0]):clone(records[0]);}
    if (record(source.pilgrimage)) world.pilgrimage = clone(source.pilgrimage);
    world.sqlMastery = sqlMastery.normalize(source.sqlMastery);
    if (source.learningHistory) {
      const history = typeof LearningHistory !== 'undefined' ? LearningHistory : require('./learning_history');
      world.learningHistory = history.normalize(clone(source.learningHistory));
    }
    if (source.era === 1) world.era = 1;
    if (record(source.adventurers)) {
      const rules = typeof Adventurers === 'undefined' ? require('./adventurers') : Adventurers;
      world.adventurers = rules.normalize(source.adventurers,index+1);
    }
    if (record(source.criminalLaw)) {
      world.criminalLaw = criminalRules.normalize(source.criminalLaw);
    }
    // Preserve the original escrow, serials and active-time deadlines.
    // Trading validates before use. Never reset an unreadable account.
    if (source.worldMarket!==undefined)world.worldMarket=clone(source.worldMarket);
    if (Array.isArray(source.homes)) world.homes = clone(source.homes);
    // An occupied household earns its survey stamp only after the final
    // terrain has been checked and the household transaction has committed.
    if (source.watersRevision !== 2 && (world.slots.some(Boolean) || world.homes.length))
      world.watersRevision=source.watersRevision===1?1:0;
    if (Array.isArray(source.householdRecovery)) world.householdRecovery = clone(source.householdRecovery);
    if (record(source.farm)) world.farm = farmRules.normalize(source.farm,world.homes);
    if (record(source.atlas)) world.atlas = clone(source.atlas);
    if (record(source.fishingSupply)) {
      const supply = typeof FishingSupply !== 'undefined' ? FishingSupply : require('./fishing_supply');
      const normalized = supply.normalize(source.fishingSupply);
      if (normalized) world.fishingSupply = normalized;
    }
    if (Array.isArray(source.iceHoles)) {
      world.iceHoles = [...new Set(source.iceHoles.filter(i => Number.isSafeInteger(i) && i >= 0))];
    }
    if (record(source.fishingWater)) {
      const cells=Object.entries(source.fishingWater).filter(([cell,expiry])=>
        /^\d{1,4},\d{1,4}$/.test(cell) && Number.isSafeInteger(expiry) && expiry>0);
      if(cells.length)world.fishingWater=Object.fromEntries(cells);
    }
    if (Number.isInteger(source.wv)) world.wv = source.wv;
    for (const key of ['cur','main']) if (Number.isInteger(source[key]) && source[key]>=0 && source[key]<slots && world.slots[source[key]]) world[key] = source[key];
    if(era===1)for(const [key,value] of Object.entries(source))if(!['fishingWater','fishingSupply','iceHoles'].includes(key)&&!Object.hasOwn(world,key))world[key]=clone(value);
    return world;
  }
  function facade(account) {
    for (const key of shared) Object.defineProperty(account,key,{configurable:true,enumerable:false,
      get(){return this.worlds[this.world][key];},set(value){this.worlds[this.world][key]=value;}});
    return account;
  }
  function fresh() {return facade({v:version,era:1,rev:0,at:0,world:0,worlds:Array.from({length:count},freshWorld)});}
  function normalize(value) {
    if (!record(value) || !supports(value.v)) return null;
    const account = fresh();
    for (const key of ['rev','at']) if (Number.isFinite(value[key]) && value[key]>=0) account[key]=value[key];
    if (value.v === 9 || value.v === version) {
      account.worlds = Array.from({length:count},(_,index)=>normalizeWorld(value.worlds?.[index],index,value.era));
      if (Number.isInteger(value.world) && value.world>=0 && value.world<count) account.world=value.world;
    } else account.worlds[0]=normalizeWorld(value,0);
    if (value.v === version && record(value.progressionReset)) account.progressionReset = clone(value.progressionReset);
    const snapshots=[value.examMastery,...account.worlds.flatMap(w=>w.slots.map(slot=>slot?.examMasterySnapshot))];
    const newest=snapshots.filter(s=>record(s)&&Number.isSafeInteger(s.rev)&&s.rev>=0&&record(s.history)&&record(s.points)&&record(s.towns)&&Array.isArray(s.recent)).sort((a,b)=>b.rev-a.rev)[0];
    if(newest)account.examMastery=clone(newest);
    const capital=value.capitalPoker;
    if(record(capital)&&Number.isSafeInteger(capital.weekend)&&Array.isArray(capital.results)
      && (!capital.run || record(capital.run) && Array.isArray(capital.run.entrants) && capital.run.entrants.length===60
        && typeof capital.run.owner==='string' && Number.isSafeInteger(capital.run.round)
        && capital.run.entrants.every((e,i)=>record(e)&&e.id===i&&Number.isInteger(e.chips)&&e.chips>=0&&Number.isInteger(e.table)&&e.table>=0&&e.table<10)
        && capital.run.entrants.reduce((sum,e)=>sum+e.chips,0)===120000))
      account.capitalPoker=clone(capital);
    if(value.v===version&&value.era===1)for(const [key,entry] of Object.entries(value))if(!Object.hasOwn(account,key))account[key]=clone(entry);
    return account;
  }
  function select(account,index) {
    if (!Number.isInteger(index) || index<0 || index>=count) return false;
    account.world=index;
    return true;
  }
  return {version,count,slots,freshWorld,fresh,supports,normalize,select,legacySurvey,migrationCalendar};
})();
if (typeof module !== 'undefined') module.exports = CharacterWorlds;
