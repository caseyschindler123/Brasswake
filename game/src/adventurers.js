/* Saved regional travelers. Scene owns paths and combat animation. */
const Adventurers = (() => {
  const version = 1, perRegion = 16, count = 128, capacity = 8;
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
  const home = id => 1 + Math.floor(id / perRegion);
  const band = id => {
    const slot = id % perRegion;
    return slot < 7 ? 0 : slot < 11 ? 1 : slot < 14 ? 2 : 3;
  };
  function describe(actor) {
    const slot = actor.id % perRegion, tier = band(actor.id), region = home(actor.id);
    const mage = slot % 3 === 1 || slot === 15;
    const sample = mix(actor.id + actor.life * 131);
    const given = actor.life ? replacements[(actor.life + slot + region) % 8] : first[(region + slot - 1) % 8];
    const family = surnames[slot];
    const skill = [30,55,80,100][tier] + sample % [25,25,20,21][tier];
    return { name: given + ' ' + family, region, tier, skill, mage, mounted: slot % 2 === 0,
      outfit: mage ? 2 : tier < 2 ? [1,3][slot % 2] : [4,5][slot % 2],
      gear: mage ? ['crystalStaff','book'][sample % 2] : ['sword','axe','hammer'][sample % 3],
      hp: 55 + skill * 1.8 + (mage ? 0 : 16), mana: mage ? 60 + tier * 15 : 0 };
  }
  const integer = (value, max) => Number.isSafeInteger(value) && value > 0 ? Math.min(value,max) : 0;
  const coordinate = at => Array.isArray(at) && at.length === 2 &&
    at.every(n => Number.isInteger(n) && n >= 0 && n < 4096) ? at.slice() : null;
  const amount = (value, max) => Number.isFinite(value) && value > 0 ? Math.min(value,max) : 0;
  function cargo(value) {
    if (!Array.isArray(value)) return [];
    return value.slice(0,capacity).flatMap(good => {
      if (good?.item && typeof good.item.id === 'string' && typeof good.item.name === 'string' && good.item.stats &&
          Object.values(good.item.stats).every(Number.isFinite) &&
          ['common','uncommon','rare','epic','legendary'].includes(good.item.rarity)) return [{item:good.item}];
      if (good && /^(hide|meat|[1-8])$/.test(good.key) && integer(good.n,12)) return [{key:good.key,n:integer(good.n,12)}];
      return [];
    });
  }
  function fresh(id, seed, life = 0) {
    const a = {id,seed,life, trip:0, leg:0, region:home(id), scene:0, at:null,
      wait:1+roll({id,seed,life,trip:0},91)*19, purse:8+8*home(id), bank:0, bag:[],stored:{}};
    const look = describe(a);
    a.hp = look.hp;
    a.mana = look.mana;
    return a;
  }
  function remains(actor) {
    const loot={gold:actor.purse,items:[],mats:{},hide:0,meat:0};
    for(const good of actor.bag){
      if(good.item)loot.items.push(good.item);
      else if(good.key==='hide'||good.key==='meat')loot[good.key]+=good.n;
      else loot.mats[good.key]=(loot.mats[good.key]||0)+good.n;
    }
    return loot;
  }
  function updateRemains(actor,loot) {
    actor.purse=0;
    actor.bag=[];
    receive(actor,loot);
  }
  function normalize(value, seed) {
    const prior = value?.v === version && Array.isArray(value.people) ? value.people : [];
    return { v:version, clock:amount(value?.clock,1e10), people:Array.from({length:count}, (_,id) => {
      const old = prior[id], a = fresh(id,seed,integer(old?.life,1e9));
      if (old?.id !== id) return a;
      a.trip = integer(old.trip,1e9);
      a.leg = integer(old.leg,32);
      a.scene = integer(old.scene,32);
      a.at = coordinate(old.at);
      a.region = integer(old.region,8) || home(id);
      a.wait = amount(old.wait,240);
      a.hunt = amount(old.hunt,180);
      a.carrying = !!old.carrying;
      a.returning = !!old.returning;
      a.rb = !!old.rb;
      a.purse = integer(old.purse,1e8);
      a.bank = integer(old.bank,1e8);
      a.bag = cargo(old.bag);
      for(const key of ['meat','1','2','3','4','5','6','7','8']){
        const n=integer(old.stored?.[key],1e8);
        if(n)a.stored[key]=n;
      }
      a.hp = amount(old.hp,a.hp);
      a.mana = amount(old.mana,a.mana);
      a.theft = !!old.theft;
      if (old.pursuit && typeof old.pursuit.uid === 'string') {
        const until = amount(old.pursuit.until,1e10);
        if (until > amount(value.clock,1e10)) a.pursuit = {uid:old.pursuit.uid.slice(0,128),until};
      }
      if (old.body && a.at && a.hp === 0) a.body = true;
      if (old.event && typeof old.event.kind === 'string') a.event = {kind:old.event.kind.slice(0,24), time:amount(old.event.time,1e10)};
      return a;
    })};
  }
  const scene = (r, floor) => 4 * (r - 1) + floor + 1;
  const depth = id => (id-1) % 4;
  function outing(a, neighbors) {
    const look = describe(a), slot = a.id % perRegion;
    const destination = neighbors.length && roll(a,61) < .15 ? neighbors[Math.floor(roll(a,37)*neighbors.length)] : look.region;
    const selection = roll(a,15);
    if (look.tier === 0 && (a.trip === 0 ? slot < 2 : selection < .28)) return {destination,kind:'town'};
    if (a.trip === 0 ? slot === 2 : selection < [.42,.45,.35,.20][look.tier]) return {destination,kind:'explore'};
    if (a.trip === 0 ? [4,5,7,8].includes(slot) : selection < [.55,.74,.6,.36][look.tier]) return {destination,kind:'field'};
    const chance = roll(a,27);
    const grandmaster = (look.region-1)*2 + slot-14;
    // Rotate three initial deep outings among the sixteen Grandmasters.
    const deep = a.trip === 0 ? (grandmaster*5+a.seed*3)%16<3 : chance<.36;
    const floor = look.tier === 3 && deep ? 3 : look.tier >= 2 && chance < .65 ? 2 :
      look.tier >= 1 && chance < .80 ? 1 : 0;
    return {destination,kind:'dungeon',floor};
  }
  function receive(actor, loot) {
    actor.purse += Math.max(0,Math.round(loot.gold || 0));
    const goods = Object.entries(loot.mats || {}).map(([key,n]) => ({key,n}));
    if (loot.hide) goods.push({key:'hide',n:loot.hide});
    if (loot.meat) goods.push({key:'meat',n:loot.meat});
    for (const item of loot.items || []) goods.push({item});
    actor.bag.push(...goods.slice(0,capacity-actor.bag.length));
  }
  function sell(actor, worth) {
    let gold = 0;
    actor.bag = actor.bag.filter(good => {
      const price = good.item ? worth(good.item) : good.key === 'hide' ? good.n * 3 : 0;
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
      if(good.item||good.key==='hide')return true;
      actor.stored[good.key]=(actor.stored[good.key]||0)+good.n;
      return false;
    });
    return {gold,stacks:before-actor.bag.length};
  }
  function spoil(good) {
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
  return {version,count,capacity,home,describe,normalize,fresh,scene,depth,outing,roll,receive,sell,deposit,lift,spoil,pursue,remains,updateRemains};
})();
if (typeof module !== 'undefined') module.exports = Adventurers;
