/* Saved regional travelers. Scene owns paths and combat animation. */
const Adventurers = (() => {
  const version = 2, perRegion = 16, lawfulCount = 128, count = 216, capacity = 8;
  const thieves = ['Ada Finchtail','Jory Slip','Mina Broom','Tern Willow','Iven Moth','Nova Baint',
    'Fen Dusk','Vara Reel','Noll Amber','Kiva Brown','Merrit Voss','Robin Pennant','Mora Wick',
    'Tavin Reedfoot','Seren Bellwater','Jessa Goldfinch'];
  const bandits = ['Darius Flint','Tess Vale','Barden Grays','Edda Coast','Kion Lorn','Merla Brake',
    'Cairn Wells','Elwin Stark','Vera Firth','Raven Locke','Nerin Drove','Hild Storm',
    'Caro Flintwood','Halden Scarp','Edren Ridge','Marra Sleet'];
  const hunters = ['Orla Hemp','Tran Stonebridge','Linsett Day','Rowe Ashdown','Della Tusk',
    'Marn Wrenwood','Kellin Port','Corven Watch'];
  const murderers = [
    ['Pate Jackal',6], ['Iona Fen',8], ['Kestrel Knot',10],
    ['Mab Rivet',12], ['Sedge Miller',14], ['Nessa Hollow',16], ['Taron Crowl',19], ['Sable Wynn',20],
    ['Alba Scree',21], ['Tamsel Hook',23], ['Cera Halfmoon',25], ['Pell Aster',26], ['Otto Grin',28], ['Varin Grey',29], ['Fia Flintlock',30],
    ['Garn Silt',31], ['Elowen Hush',33], ['Torr Valebreak',34], ['Kelda Blackfin',35], ['Mord Slate',36], ['Rook Tanner',38], ['Anwen Coil',38], ['Lysa Copper',39], ['Ivan Crowe',40],
    ['Brynn Soot',41], ['Finch Stonehand',42], ['Ren Briar',43], ['Greta Bracken',44], ['Oren Scar',45], ['Cedar Frost',46], ['Vessa Tin',47], ['Vane Starling',49], ['Ilan Redford',50],
    ['Meris Skell',51], ['Brea Mask',53], ['Lennox Harp',54], ['Jeven Pinn',56], ['Silas Crow',57], ['Wyllow Hart',59], ['Daren Spoke',60],
    ['Rena Tarn',61], ['Garrick Vane',62], ['Harrow Rusk',64], ['Vilda Pikehall',67], ['Taran Ember',69],
    ['The Red Widow',70], ['The Glass Captain',70], ['Ember Jack',70],
  ];
  const dispositions = ['fearless','brave','pragmatic','cautious','cowardly'];
  const temperaments = ['honorable','duelist','opportunist','highwayman','delver','bloodthirsty','bully'];
  const altruism = ['heroic','helpful','indifferent','selfish','cowardly'];
  const first = ['Nell', 'Bess', 'Kit', 'Dara', 'Iris', 'Aven', 'Flint', 'Moss'];
  const surnames = ['Reed','Pike','Ward','Vale','Hale','Gorse','Rook','Penn','Bell','Stone','Moor','Wren','Thatch','Holt','Brook','Ash'];
  const replacements = ['Ada','Rowan','Merrin','Della','Finn','Lark','Edwin','Tess'];
  const mix = value => {
    value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
    value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
    return (value ^ (value >>> 16)) >>> 0;
  };
  function roll(actor, salt) {
    return mix(Math.imul(actor.id + 1, 8191) + Math.imul(actor.trip + 1, 65521)
      + Math.imul(actor.life + actor.seed * 5, 257) + salt) / 4294967296;
  }
  const home = id => id < lawfulCount ? 1 + Math.floor(id / perRegion) :
    id < 144 ? 1 + (id - 128) % 8 :
    id < 160 ? 1 + (id - 144) % 8 :
    id < 208 ? Math.max(1, Math.ceil(murderers[id - 160][1] * 8 / 70)) : id - 207;
  const roleOf = id => id < lawfulCount ? 'adventurer' : id < 144 ? 'thief' :
    id < 160 ? 'bandit' : id < 208 ? 'murderer' : 'hunter';
  const murdererNames = Object.freeze(murderers.map(([name])=>name));
  const murdererProfile = id => Number.isInteger(id) && murdererNames[id-160] ? criminalProfile(id,'murderer') : null;
  const band = id => {
    const slot = id % perRegion;
    return slot < 7 ? 0 : slot < 11 ? 1 : slot < 14 ? 2 : 3;
  };
  function describe(actor) {
    const id = actor.id, role = roleOf(id);
    if (role !== 'adventurer') return criminalProfile(id, role);
    const life = actor.identityLife ?? actor.life;
    const slot = id % perRegion, tier = band(id), region = home(id);
    const mage = slot % 3 === 1 || slot === 15;
    const sample = mix(id + life * 131);
    const given = life ? replacements[(life + slot + region) % 8] : first[(region + slot - 1) % 8];
    const family = surnames[slot];
    const skill = [30,55,80,100][tier] + sample % [25,25,20,21][tier];
    const courage = id * 37 % lawfulCount;
    return { name: given + ' ' + family, region, tier, skill, mage, mounted: slot % 2 === 0, role,
      level: Math.min(70, Math.round((region - 1) * 5 + (skill - 28) * .38 + 1)),
      circle: Math.min(8, Math.max(1, Math.round((region + tier * 2) / 2))),
      disposition:dispositions[courage < 13 ? 0 : courage < 45 ? 1 : courage < 90 ? 2 : courage < 115 ? 3 : 4],
      altruism:altruism[mix(id + 2421) % altruism.length], homeSite:region,
      outfit: mage ? 2 : tier < 2 ? [1,3][slot % 2] : [4,5][slot % 2],
      gear: mage ? ['crystalStaff','book'][sample % 2] : ['sword','axe','hammer'][sample % 3],
      hp: 55 + skill * 1.8 + (mage ? 0 : 16), mana: mage ? 60 + tier * 15 : 0 };
  }
  function criminalProfile(id, role) {
    const region = home(id);
    const murderer = role === 'murderer';
    const index = murderer ? id - 160 : role === 'thief' ? id - 128 : role === 'bandit' ? id - 144 : id - 208;
    const level = murderer ? murderers[index][1] : role === 'thief' ? 4 + index * 4 :
      role === 'bandit' ? (index === 0 ? 36 : 8 + index * 4) : 22 + index * 6;
    const name = murderer ? murderers[index][0] : ({thief:thieves, bandit:bandits, hunter:hunters})[role][index];
    const circle = name === 'Silas Crow' ? 6 : Math.min(8, Math.ceil(level * 8 / 70));
    const tier = level >= 56 ? 3 : level >= 40 ? 2 : level >= 23 ? 1 : 0;
    const skill = Math.round(30 + level * 90 / 70);
    const mage = index % 4 === 1;
    const archetype = name === 'The Red Widow' ? 'honorable' : name === 'Garrick Vane' ? 'duelist' :
      name === 'Rook Tanner' ? 'bully' : name === 'Silas Crow' ? 'bloodthirsty' : temperaments[index % temperaments.length];
    const favorite = name === 'Garrick Vane' ? 7 : name === 'The Red Widow' ? 8 :
      Math.max(1, region - (index % 4 === 3 ? 1 : 0));
    const secondary = favorite === 1 ? 2 : favorite - 1;
    const floor = Math.max(favorite === 1 ? 1 : 0, tier);
    return {name, role, level, circle, region, tier, skill, mage, mounted:index % 2 === 0,
      homeSite:murderer ? 'blackwake' : region, archetype,
      disposition:dispositions[index % dispositions.length], altruism:'selfish',
      greed:.15+(index*7%15)*.05,
      habits:{favorite,secondary,wilderness:region,floor,homeBias:.42 + (index % 11) * .028},
      outfit:mage ? 2 : tier < 2 ? 3 : tier === 2 ? 4 : 5,
      gear:mage ? (index % 2 ? 'crystalStaff' : 'book') : ['sword','axe','hammer'][index % 3],
      hp:55 + skill * 1.8 + (mage ? 0 : 16), mana:mage ? 60 + tier * 15 : 0};
  }
  const integer = (value, max) => Number.isSafeInteger(value) && value > 0 ? Math.min(value,max) : 0;
  const coordinate = at => Array.isArray(at) && at.length === 2 &&
    at.every(n => Number.isInteger(n) && n >= 0 && n < 4096) ? at.slice() : null;
  const amount = (value, max) => Number.isFinite(value) && value > 0 ? Math.min(value,max) : 0;
  function cargo(value) {
    if (!Array.isArray(value)) return [];
    return value.slice(0,capacity).flatMap(good => {
      if (typeof good?.page==='string' && /^tech:[\w.-]{1,80}$/.test(good.page))
        return [{page:good.page,...(typeof good.source==='string'&&{source:good.source})}];
      if (good?.item && typeof good.item.id === 'string' && typeof good.item.name === 'string' && good.item.stats &&
          Object.values(good.item.stats).every(Number.isFinite) &&
          ['common','uncommon','rare','epic','legendary'].includes(good.item.rarity)) return [{item:good.item}];
      if (good && /^(hide|meat|tonics|bandages|[1-8])$/.test(good.key) && integer(good.n,12)) return [{key:good.key,n:integer(good.n,12)}];
      return [];
    });
  }
  function fresh(id, seed, life = 0) {
    const a = {id,seed,life,identityLife:life,identityRegion:home(id),trip:0,leg:0,region:home(id),scene:0,at:null,
      wait:1+roll({id,seed,life,trip:0},91)*19, purse:8+8*home(id), bank:0, bag:[],stored:{}};
    const look = describe(a);
    a.hp = look.hp;
    a.mana = look.mana;
    return a;
  }
  function remains(actor) {
    return inventoryLoot(actor.corpse || actor);
  }
  function inventoryLoot(actor) {
    const loot={gold:actor.purse,items:[],mats:{},hide:0,meat:0};
    for(const good of actor.bag){
      if(good.page)(loot.scrolls||=[]).push(good.page);
      else if(good.item)loot.items.push(good.item);
      else if(['hide','meat','tonics','bandages'].includes(good.key))loot[good.key]=(loot[good.key]||0)+good.n;
      else loot.mats[good.key]=(loot.mats[good.key]||0)+good.n;
    }
    return loot;
  }
  function updateRemains(actor,loot) {
    if (!actor.corpse) return;
    actor.corpse.purse=0;
    actor.corpse.bag=[];
    receive(actor.corpse,loot);
  }
  function die(actor, visible) {
    if (actor.corpse || actor.event?.kind === 'death' && actor.hp === 0) return false;
    actor.hp=0;
    delete actor.action;
    delete actor.combat;
    delete actor.quarry;
    actor.wait=600;
    actor.corpse={purse:actor.purse, bag:actor.bag, seconds:180};
    actor.purse=0;
    actor.bag=[];
    actor.body=!!visible;
    actor.pursuit=null;
    delete actor.voyage;
    return true;
  }
  function respawn(actor) {
    const {hp,mana}=describe(actor);
    return {...fresh(actor.id,actor.seed,actor.life+1),hp,mana,...(actor.casing?{casing:actor.casing}:{}),identityLife:actor.identityLife ?? actor.life,
      identityRegion:actor.identityRegion || actor.region,
      ...(actor.roleMemory ? {roleMemory:actor.roleMemory} : {}), purse:0,bank:actor.bank,stored:actor.stored,
      trip:actor.trip+1};
  }
  function normalize(value, seed) {
    const prior = [1,version].includes(value?.v) && Array.isArray(value.people) ? value.people : [];
    const clock=amount(value?.clock,1e10);
    const dungeonCooldown={};
    let voyages=0;
    for(let region=1;region<=8;region++){
      const until=amount(value?.dungeonCooldown?.[region],1e10);
      if(until>clock)dungeonCooldown[region]=until;
    }
    const roster={v:version,clock,dungeonCooldown,people:Array.from({length:count}, (_,id) => {
      const old = prior[id], a = fresh(id,seed,integer(old?.life,1e9));
      if (old?.id !== id) return a;
      a.identityLife = value.v === version && Number.isSafeInteger(old.identityLife) ? integer(old.identityLife,1e9) : a.life;
      a.trip = integer(old.trip,1e9);
      a.leg = integer(old.leg,32);
      a.scene = integer(old.scene,32);
      a.at = coordinate(old.at);
      a.region = integer(old.region,8) || home(id);
      a.identityRegion=integer(old.identityRegion,8)||a.region;
      a.wait = amount(old.wait,600);
      if(old.lodged===true&&a.at&&!a.scene&&!a.leg&&!old.voyage&&!old.landing&&!old.returning&&
        !old.hunt&&!old.pursuit&&old.hp>0)a.lodged=true;
      if (old.awaySince!=null&&Number.isFinite(old.awaySince)&&old.awaySince<=clock) a.awaySince=Math.max(0,old.awaySince);
      if (old.homeRest>0) a.homeRest=amount(old.homeRest,3600);
      a.hunt = amount(old.hunt,3600);
      if(a.hunt){
        a.search = amount(old.search,180);
        a.site = integer(old.site,15);
      }
      a.carrying = !!old.carrying;
      a.returning = !!old.returning;
      a.rb = !!old.rb;
      if(a.rb && !a.scene) a.landing=coordinate(old.landing);
      a.purse = integer(old.purse,1e8);
      a.bank = integer(old.bank,1e8);
      a.bag = cargo(old.bag);
      for(const key of ['meat','tonics','bandages','1','2','3','4','5','6','7','8']){
        const n=integer(old.stored?.[key],1e8);
        if(n)a.stored[key]=n;
      }
      const look=describe(a);
      a.hp = amount(old.hp,look.hp);
      a.mana = amount(old.mana,look.mana);
      const voyage=old.voyage;
      if (voyages<4 && a.hp && !a.scene && roleOf(id)==='murderer' && typeof voyage?.link==='string' &&
        /^private:blackwake:[1-8]$/.test(voyage.link) &&
        ['at','board','start','to','landing'].every(key=>coordinate(voyage[key]))) {
        a.voyage={link:voyage.link,at:coordinate(voyage.at),board:coordinate(voyage.board),
          start:coordinate(voyage.start),to:coordinate(voyage.to),landing:coordinate(voyage.landing),
          heading:integer(voyage.heading,7),progress:amount(voyage.progress,.99),
          retry:amount(voyage.retry,3),failures:integer(voyage.failures,12)};
        voyages++;
      }
      a.theft = !!old.theft;
      if(old.layLow>clock)a.layLow=amount(old.layLow,clock+1800);
      if(old.casing && roleOf(id)==='thief' && Number.isSafeInteger(old.casing.day) && old.casing.day>=0){
        a.casing={day:old.casing.day,count:integer(old.casing.count,5),
          next:amount(old.casing.next,clock+1800),
          targets:(Array.isArray(old.casing.targets)?old.casing.targets:[]).filter(k=>typeof k==='string'&&/^[np]:[\w.-]{1,128}$/.test(k)).slice(0,5)};
      }
      if (old.pursuit && typeof old.pursuit.uid === 'string') {
        const until = amount(old.pursuit.until,1e10);
        if (until > amount(value.clock,1e10)) a.pursuit = {uid:old.pursuit.uid.slice(0,128),until};
      }
      if (old.body && a.at && a.hp === 0) a.body = true;
      if (!a.hp && old.corpse && a.body) a.corpse={purse:integer(old.corpse.purse,1e8),
        bag:cargo(old.corpse.bag),seconds:amount(old.corpse.seconds,180)};
      if (!a.hp && value.v === 1) {
        if (a.body) a.corpse={purse:a.purse,bag:a.bag,seconds:Math.min(180,a.wait)};
        a.purse=0;
        a.bag=[];
        a.event={kind:'death',time:clock};
      }
      if (typeof old.roleMemory?.killer==='string' && old.roleMemory.until>clock) {
        a.roleMemory={killer:old.roleMemory.killer.slice(0,128),until:amount(old.roleMemory.until,1e10)};
      }
      const encounters=Array.isArray(old.targetMemory)?old.targetMemory:[old.targetMemory];
      const recent=encounters.filter(entry=>typeof entry?.person==='string'&&entry.until>clock)
        .slice(-4).map(entry=>({person:entry.person.slice(0,128),until:amount(entry.until,1e10)}));
      if(recent.length)a.targetMemory=recent;
      if (id<lawfulCount)for(const field of ['witnessMemory','crimeMemory'])if(Array.isArray(old[field])){
        a[field]=old[field].filter(lead=>Number.isSafeInteger(lead?.id)&&lead.id>0&&
          /^(p|n|w):[\w.-]{1,128}$/.test(lead.target?.id)&&Number.isSafeInteger(lead.target.life)&&
          lead.target.life>=0&&lead.target.life<=1e9&&Number.isFinite(lead.at)&&lead.at>=0&&
          Number.isInteger(lead.region)&&lead.region>=1&&lead.region<=8&&typeof lead.place==='string')
          .slice(-3).map(lead=>({id:lead.id,target:{id:lead.target.id,life:lead.target.life},at:lead.at,
            region:lead.region,place:lead.place.slice(0,95),detail:typeof lead.detail==='string'?lead.detail.slice(0,99):''}));
      }
      if (old.event && typeof old.event.kind === 'string') a.event = {kind:old.event.kind.slice(0,24), time:amount(old.event.time,1e10)};
      if(a.hp){
        if(old.combat){
          const tactics=typeof TravelerTactics==='undefined'?require('./combat/traveler_tactics'):TravelerTactics;
          tactics.restore(a,old,clock);
        }
        if(old.quarry){
          const hunts=typeof TravelerQuarry==='undefined'?require('./combat/traveler_quarry'):TravelerQuarry;
          hunts.restore(a,old,clock);
        }
      }
      return a;
    })};
    if(prior.length && value.encounters){
      const duels=typeof TravelerEncounters==='undefined'?require('./combat/traveler_encounters'):TravelerEncounters;
      duels.restore(roster,value);
    }
    return roster;
  }
  const scene = (r, floor) => 4 * (r - 1) + floor + 1;
  const depth = id => (id-1) % 4;
  const dungeon = id => 1 + Math.floor((id-1)/4);
  const criminal = role => ['thief','bandit','murderer'].includes(role);
  const limits = [[1,1,1],[1,1,2],[2,1,2],[2,2,3]];
  function canEnter(roster, actor, destination) {
    const role=roleOf(actor.id), region=dungeon(destination);
    if(!criminal(role)||region===1&&depth(destination)===0)return true;
    const alreadyInside=actor.scene && dungeon(actor.scene)===region && !(region===1&&depth(actor.scene)===0);
    if(!alreadyInside&&roster.dungeonCooldown[region]>roster.clock)return false;
    const caps=limits[Math.floor((region-1)/2)];
    const inside=roster.people.filter(other=>other!==actor&&other.hp>0&&other.scene&&
      dungeon(other.scene)===region&&!(region===1&&depth(other.scene)===0)&&criminal(roleOf(other.id)));
    if(inside.some(other=>other.scene===destination)||inside.length>=caps[2])return false;
    if(role==='bandit')return true;
    return inside.filter(other=>roleOf(other.id)===role).length < caps[role==='murderer'?0:1];
  }
  function recordExit(roster,actor,from) {
    if(!from||!criminal(roleOf(actor.id)))return;
    const region=dungeon(from);
    if(region===1&&depth(from)===0)return;
    roster.dungeonCooldown[region]=roster.clock+90;
  }
  const attackOdds = [
    [0,0,5,75,95],
    [0,5,25,80,90],
    [5,20,65,85,80],
    [25,55,80,90,65],
    [65,90,65,90,30],
    [60,85,40,75,5],
    [35,60,5,50,0],
    [10,25,0,20,0],
  ];
  const murderProtected=(typeof CriminalLaw==='undefined'?require('./criminal_law'):CriminalLaw).murderProtected;
  function murderChance(profile,targetLevel) {
    if(murderProtected(targetLevel))return 0;
    const difference=targetLevel-profile.level;
    if(profile.name==='The Red Widow'&&difference < -15)return 0;
    if(profile.name==='Garrick Vane'&&targetLevel<50)return 0;
    const row=difference<=-30?0:difference<=-20?1:difference<=-10?2:difference<=-5?3:
      difference<=4?4:difference<=9?5:difference<=19?6:7;
    const column={honorable:0,duelist:1,bloodthirsty:3,bully:4}[profile.archetype] ?? 2;
    return attackOdds[row][column]/100;
  }
  function fightThreshold(profile,opponentLevel) {
    const difference=opponentLevel-profile.level;
    const baseline=difference<=-15?.1:difference<=-5?.2:difference<=4?.3:difference<=14?.5:1;
    if(profile.disposition==='fearless')return 0;
    const modifier={brave:-.15,cautious:.2,cowardly:.7}[profile.disposition] || 0;
    return Math.max(0,Math.min(1,baseline+modifier));
  }
  const rescueChance = value => ({heroic:.95,helpful:.65,indifferent:.25,selfish:.05,cowardly:0}[value] || 0);
  const huntingMinutes = [[15,25],[20,35],[25,45],[30,60]];
  function huntSeconds(a, tier) {
    const [low,high]=huntingMinutes[tier];
    return 60*(low+roll(a,50)*(high-low));
  }
  // Opposed accuracy and answer quality are independent. This never touches
  // player questions, SQL state or simulation time.
  function attackPower(look,difficulty,random=Math.random) {
    const quality=random() + (look.tier-1)*.07 + Math.max(-.15,Math.min(.1,(look.skill-difficulty)/200));
    return quality<.05?0:quality<.10?.30:quality<.20?.60:quality<.35?.85:1;
  }
  function huntRank(profile) {
    return Math.max(profile.diff,profile.combat?.rank||0,profile.dangerSkill||0);
  }
  function huntDamage(look,profile,casting,random=Math.random) {
    const rank=huntRank(profile);
    if(random()>=Math.max(.35,Math.min(.95,.50+.02*(look.skill-rank))))return 0;
    return Math.round((11+look.skill*.22)*(casting?1.3:1)*attackPower(look,rank,random));
  }
  function outing(a, neighbors) {
    const look = describe(a), slot = a.id % perRegion;
    if (look.role !== 'adventurer') return criminalOuting(a, look);
    const destination = neighbors.length && roll(a,61) < .15 ? neighbors[Math.floor(roll(a,37)*neighbors.length)] : look.region;
    const selection = roll(a,15);
    if (look.tier === 0 && (a.trip === 0 ? slot < 2 : selection < .06)) return {destination,kind:'town'};
    if (a.trip === 0 ? slot === 2 : selection < .10) return {destination,kind:'explore'};
    if (a.trip === 0 ? [4,5,7,8].includes(slot) : selection < [.46,.40,.32,.16][look.tier]) return {destination,kind:'field'};
    const chance = roll(a,27);
    const floor = look.tier===3 ? (chance<.8?3:chance<.90?2:chance<.96?1:0) :
      look.tier===2 && chance<.85 ? 2 : look.tier>=1 && chance<.92 ? 1 : 0;
    return {destination,kind:'dungeon',floor};
  }
  const weights = [40,25,20,14,1];
  function chooseDestination(candidates, random) {
    const used=new Set();
    const options=candidates.map(entries=>entries.filter(site=>{
      const key=`${site.kind}:${site.destination}:${site.floor ?? ''}`;
      if(used.has(key))return false;
      used.add(key);
      return true;
    }));
    const weighted=options.flatMap((band,i)=>band.map(site=>({site,weight:weights[i]/band.length})));
    let draw=random*weighted.reduce((sum,entry)=>sum+entry.weight,0);
    for(const {site,weight} of weighted) {
      draw-=weight;
      if(draw<0)return site;
    }
    return weighted.at(-1)?.site || null;
  }
  function criminalOuting(a, look) {
    const {role,region,habits}=look;
    const chance=roll(a,15);
    if(role==='thief'){
      // Pick a familiar route for this trip, including the trip restored from a save.
      const floor=region===1?1:Math.min(2,Math.floor(look.level/24));
      if(chance<.25)return {destination:region,kind:'dungeon',floor,intent:'theft'};
      if(chance<.40)return {destination:region,kind:'road',intent:'theft'};
      if(chance<.75)return {destination:region,kind:'home',homeActivity:chance<.55?'tavern':'shop'};
      return {destination:region,kind:'town',intent:'theft'};
    }
    if(role==='bandit')return {destination:region,kind:'road',intent:'extort'};
    if(role==='hunter')return {destination:region,kind:'explore',intent:'warrant'};
    if(a.homeRest>0||chance<habits.homeBias)return {destination:region,kind:'home',
      homeActivity:['tavern','home','shop','fish','social','equip'][(a.id+a.trip)%6]};
    if(chance<habits.homeBias+.135)return {destination:region,kind:'explore'};
    const at=(destination,extra=0)=>({kind:'dungeon',destination,
      floor:Math.max(destination===1?1:0,Math.min(3,habits.floor-extra))});
    const range=Array.from({length:8},(_,i)=>i+1);
    const site=chooseDestination([
      [at(habits.favorite)], [at(habits.secondary)], [{kind:'field',destination:habits.wilderness}],
      range.filter(r=>Math.abs(r-region)<=1).map(r=>at(r,1)),
      range.filter(r=>Math.abs(r-region)>1).map(r=>at(r,Math.max(1,region-r))),
    ],roll(a,371));
    return {...site,intent:roll(a,716)<.48?'huntPeople':'huntMonsters'};
  }
  function receive(actor, loot) {
    actor.purse += Math.max(0,Math.round(loot.gold || 0));
    const left={};
    for(const item of loot.items||[]){
      if(actor.bag.length<capacity)actor.bag.push({item});
      else (left.items??=[]).push(item);
    }
    const goods=Object.entries(loot.mats||{});
    for(const key of ['hide','meat','tonics','bandages'])if(loot[key])goods.push([key,loot[key]]);
    for(const [key,n] of goods){
      let remaining=integer(n,capacity*12);
      for(const slot of actor.bag){
        if(slot.key!==key||slot.n>=12)continue;
        const add=Math.min(remaining,12-slot.n);
        slot.n+=add;
        remaining-=add;
      }
      while(remaining&&actor.bag.length<capacity){
        const add=Math.min(remaining,12);
        actor.bag.push({key,n:add});
        remaining-=add;
      }
      if(remaining){
        if(loot.mats?.[key])(left.mats??={})[key]=remaining;
        else left[key]=remaining;
      }
    }
    if(loot.dyes)left.dyes=loot.dyes;
    for(const page of loot.scrolls||[]){
      if((loot.scrollOrigin || !Number.isInteger(actor.id)) && /^tech:[\w.-]{1,80}$/.test(page) &&
          actor.bag.length<capacity)actor.bag.push({page,...(loot.scrollOrigin&&{source:loot.scrollOrigin})});
      else (left.scrolls||=[]).push(page);
    }
    if(left.scrolls&&loot.scrollOrigin)left.scrollOrigin=loot.scrollOrigin;
    return left;
  }
  function sell(actor, worth, settle) {
    let gold = 0;
    actor.bag = actor.bag.filter(good => {
      if(good.item?.stolen)return true;
      const ordinary = good.item ? worth(good.item) : good.key === 'hide' ? good.n * 3 : 0;
      // An accepted consignment is zero now. Only null falls through to
      // ordinary appraisal. Never issue both payments for the same item.
      const result = (good.item||good.page) ? settle?.(good,ordinary) : null;
      if(result===0)return false;
      const price = result??ordinary;
      gold += price;
      return !price;
    });
    actor.purse += gold;
    return gold;
  }
  function deposit(actor) {
    const gold = Math.max(0, actor.purse - 8);
    actor.purse -= gold;
    actor.bank += gold;
    const before=actor.bag.length;
    actor.bag=actor.bag.filter(good=>{
      if(good.item||good.page||good.key==='hide')return true;
      actor.stored[good.key]=(actor.stored[good.key]||0)+good.n;
      return false;
    });
    return {gold,stacks:before-actor.bag.length};
  }
  function spoil(good) {
    if(good?.page)return {scrolls:[good.page]};
    if(['tonics','bandages'].includes(good.key))return {[good.key]:good.n};
    return good?.item ? {items:[good.item]} : good?.key === 'meat' ? {meat:good.n} : good?.key === 'hide' ? {hide:good.n} :
      good ? {mats:{[good.key]:good.n}} : {};
  }
  function lift(a, good) {
    if (a.theft || a.hp <= 0 || (good && !a.bag.includes(good))) return null;
    const gold = good ? Math.ceil(a.purse / 2) : a.purse;
    a.purse -= gold;
    if (good) a.bag.splice(a.bag.indexOf(good),1);
    a.theft = true;
    return {gold,...spoil(good)};
  }
  function pursue(a, uid, clock) {
    a.pursuit = {uid,until:clock+150};
  }
  return {version,count,lawfulCount,capacity,home,describe,normalize,fresh,scene,depth,outing,chooseDestination,canEnter,recordExit,
    murdererNames,murdererProfile,murderChance,fightThreshold,rescueChance,
    roll,huntSeconds,huntRank,attackPower,huntDamage,receive,sell,deposit,lift,spoil,pursue,remains,updateRemains,die,respawn};
})();
if (typeof module !== 'undefined') module.exports = Adventurers;
