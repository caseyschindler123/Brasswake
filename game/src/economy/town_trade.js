/* Counter stock is recomputed from a local calendar date. No random draws or saved previews. */
const TownTrade = (() => {
  const rules = typeof module === 'undefined' ? EquipmentRules : require('../equipment_rules');
  const day = (date = new Date()) => Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()) / 86400000;
  const cycle = ordinal => ((ordinal % 4) + 4) % 4;
  const regions = [
    // Pattern, rarity, finish, featured rarity, permanent and rotating weapon variants.
    ['Quayside','common','standard','uncommon', [0,14,25,8], [3,15,26,13]],
    ['Marsh','uncommon','fine','rare', [3,15,26,13], [0,16,25,8]],
    ['Downland','uncommon','standard','rare', [1,29,26,8], [5,15,25,13]],
    ['Bridge','rare','standard','rare', [5,7,27,13], [1,16,26,8]],
    ['Furnace','rare','fine','epic', [6,31,27,9], [4,7,26,13]],
    ['Cavern','rare','standard','epic', [1,29,26,13], [2,7,27,9]],
    ['Watch','rare','fine','epic', [4,7,26,8], [6,31,27,13]],
    ['Crown','rare','standard','epic', [2,31,27,9], [1,29,26,13]]
  ];
  const prices = [
    // Weapon / robe / jerkin / mail / plate / off hand / head & cloak / gloves & boots.
    // Featured weapon & coat / shield / cloak / robe. Jewel. Pack.
    [40,30,40,0,0,25,15,10,70,45,30,60,55,10],
    [75,60,75,95,0,45,30,25,135,80,55,110,95,14],
    [110,90,110,140,0,65,45,35,200,120,80,160,140,20],
    [150,120,150,190,225,90,60,45,270,160,110,215,195,25],
    [210,170,210,265,315,125,85,65,380,225,150,300,270,29],
    [275,220,275,345,415,165,110,85,495,295,200,395,360,33],
    [345,275,345,430,520,205,140,105,620,375,250,495,455,38],
    [435,350,435,545,655,260,175,130,785,470,315,625,575,43]
  ];
  const shape = {
    // Shipped fit, slot, material family, retail shape, icon, off-hand, base defence adjustment.
    robe:['Travelling Robe','armor','cloth','robe','cloak_1'],
    scholar:['Travelling Robe','armor','cloth','scholar’s robe','cloak_1'],
    jerkin:['Leather Jerkin','armor','leather','jerkin','armor_1'],
    coat:['Leather Jerkin','armor','leather','coat','armor_1',null,1],
    mail:['Chain Shirt','armor','metal','chain shirt','armor_2',null,1],
    plate:['Plate Cuirass','armor','metal','plate cuirass','armor_3',null,2],
    wooden:['Wooden Shield','shield','wood','shield','shield_1',20],
    shield:['Iron Shield','shield','metal','shield','shield_2',22],
    kite:['Kite Shield','shield','metal','kite shield','shield_3',21],
    tower:['Tower Shield','shield','metal','tower shield','shield_4'],
    orb:['Glass Orb','shield','glass','orb','hq20',23],
    book:['Spellbook','shield','leather','spellbook','hq19',24],
    cap:['Leather Cap','head','leather','cap','hq1'],
    coif:['Mail Coif','head','metal','coif','hq2'],
    helm:['Steel Helm','head','metal','helm','hq3'],
    gloves:['Leather Gloves','hands','leather','gloves','hq7'],
    boots:['Leather Boots','feet','leather','boots','hq10'],
    cloak:['Wool Cloak','cloak','cloth','cloak','hq12'],
    travel:['Travelling Cloak','cloak','cloth','travelling cloak','hq12']
  };
  const weaponNames = {9:'staff',29:'rapier',31:'halberd'};
  const weaponSkills = ['swords','fencing','archery','magery'];
  const basic = [[0,20],[14,20],[25,20],[9,20],['robe',20],['jerkin',25],['wooden',15],['orb',15],
    ['cap',10],['gloves',8],['boots',8],['cloak',10]];
  const starterGloves=Object.freeze({id:'basic-gloves',name:shape.gloves[0],price:basic.find(([code])=>code==='gloves')[1]});
  const rural = {shepherd:['cloak'],trapper:[14],miner:[0],tinker:['gloves','boots']};
  const byFamily = (family,tier) => Object.values(rules.MATERIALS).filter(material =>
    material.family === family && material.tier <= tier && !material.legacyOnly).at(-1);
  const cap = value => value.slice(0,1).toUpperCase() + value.slice(1);
  function forgeLine(region, code, amount, line, skill, {makeItem, variants}) {
    const local = line !== 'basic', featured = line === 'featured';
    const tier = local ? region : 1;
    const [pattern,grade,finish,rare] = regions[tier-1];
    const rarity = featured ? rare : local ? grade : 'common';
    const quality = featured ? 'exceptional' : local ? finish : 'standard';
    const variant = typeof code === 'number' && variants.find(row => row.v === code && row.w === skill);
    const [fit,slot,family,label,ic,off,extra] = variant ?
      [variant.n,'weapon',['archery','magery'].includes(skill)?'wood':'metal',weaponNames[code] || variant.n.toLowerCase()] :
      shape[code];
    const material = !local && (code === 9 || code === 'wooden') ? rules.MATERIALS.oak : byFamily(family,tier);
    const prefix = code === 'wooden' ? 'Wooden' : !local && ['gloves','boots','cap'].includes(code) ?
      'Leather' : cap(material.name.toLowerCase());
    const name = prefix + ' ' + label;
    const id = line + '-' + code;
    const options = {id,source:'shop',random:()=>0,luck:0,variant:variant?.v,archetype:variant?undefined:fit};
    const item = makeItem(rarity,tier,slot,skill,options);
    const state = item.equipment;
    if (material.family !== rules.materialOf(item).family || (variant && item.v !== code)) throw Error('Invalid fit for '+name);
    state.material = material.id;
    state.quality = quality;
    if (off != null) item.off = off;
    else if (slot === 'shield') delete item.off;
    if (ic) item.ic = ic;
    const key = variant ? 'dmg' : 'def';
    const gradeIndex = ['common','uncommon','rare','epic'].indexOf(rarity);
    if (code === 'orb' || code === 'book') {
      state.base.def = [2,3,5,8][gradeIndex] + Math.ceil(tier/3);
      state.base.learn = 3 + gradeIndex*2;
    }
    // Local patterns take a better base roll. Mail and plate trade weight for protection.
    if (local) state.base[key] += 1 + (extra || 0);
    if (featured) state.base[key]++;
    // Keep otherwise identical rounded bonuses distinct where patterns share a material tier.
    if ((tier===2 && line==='regional' && variant) || (tier===7 && code==='scholar')) state.base[key]++;
    if (code === 'scholar') state.base.learn++;
    const display = local ? pattern + ' · ' + name : name;
    Object.assign(item,{name:display,shopName:display,shopBasis:amount,shopPrice:amount,stats:rules.breakdown(item).total});
    return {id,name,price:amount,item,line,pattern:local?pattern:'Basic',pool:featured?(variant?'weapon':'armor'):null};
  }

  function forge(region, role, ordinal, market, factory) {
    const world = regions[region-1];
    if (!world && region !== 9) return [];
    const rows = [];
    function insert(code, amount, line, index) {
      if (!amount) return;
      const weapon = typeof code === 'number', skill = weapon && weaponSkills[index];
      const soft = ['robe','scholar','cloak','travel','gloves','boots','cap','jerkin','coat'].includes(code);
      if (Object.hasOwn(rural,role)) {
        if (!rural[role].includes(code)) return;
      } else if (role === 'clothier' ? !soft : role === 'fletcher' ? skill !== 'archery' :
        role === 'weaponsmith' ? !weapon || market && index >= 2 :
        role === 'armorer' ? weapon || market && (soft || code === 'orb' || code === 'book') : true) return;
      rows.push(forgeLine(region,code,amount,line,skill || null,factory));
    }
    basic.forEach(([code,amount],index)=>insert(code,amount,'basic',index));
    if (!world || Object.hasOwn(rural,role)) return rows;
    const dayIndex = cycle(ordinal), p = prices[region-1];
    world[4].forEach((code,index)=>insert(code,p[0],'regional',index));
    // Keep every training family available year-round without duplicating
    // a town's native blade, axe or mace. These still use the swords art.
    const native=world[4][0];
    if(native>=3&&native<=6)insert(0,p[0],'regional',0);
    if(![3,4].includes(native))insert(3,p[0],'regional',0);
    if(![5,6].includes(native))insert(5,p[0],'regional',0);
    ['robe','jerkin','mail','plate'].forEach((code,index)=>insert(code,p[index+1],'regional'));
    insert(region<4?'shield':region<7?'kite':'tower',p[5],'regional');
    insert('book',p[5],'regional');
    insert(region<4?'coif':'helm',p[6],'regional');
    insert('gloves',p[7],'regional');
    insert('boots',p[7],'regional');
    insert('cloak',p[6],'regional');
    insert(world[5][dayIndex],p[8],'featured',dayIndex);
    insert(['coat','kite','travel','scholar'][dayIndex],p[8+dayIndex],'featured');
    return rows;
  }

  function jewelry(region,ordinal) {
    if (!regions[region-1]) return [];
    const rank = Math.floor((region-1)/2);
    const cost = prices[region-1][12], labels = {gold:'Purse',learn:'Study',luck:'Fortune'};
    function jewel(slot, first, second) {
      const shape = (slot === 'ring' ? ['Garnet Ring','Sapphire Ring','Emerald Ring','Moonstone Ring'] :
        ['Sun Amulet','Star Amulet','Leaf Amulet','Moon Amulet'])[rank];
      const id = [slot,first,second].filter(Boolean).join('-');
      const name = shape + ' of ' + labels[first] + (second?' and '+labels[second]:'');
      const stats = {[first]:rank+1};
      if (second) stats[second] = 1;
      const price = second ? cost*2 : cost;
      return {id,name,price,pool:second?'jewel':null,line:second?'featured':'regional',
        item:{id,slot,name,tier:region,rarity:second?'rare':'common',stats,ic:slot+'_'+(rank+1),shopBasis:price,shopPrice:price}};
    }
    const featured = [['ring','gold','luck'],['charm','learn','gold'],['ring','luck','learn'],['charm','gold','learn']];
    return [...Object.keys(labels).flatMap(stat=>[jewel('ring',stat),jewel('charm',stat)]),jewel(...featured[cycle(ordinal)])];
  }

  const provision = ['fish','marshpike',null,'eggs','chicken','honey','pie','bigfish'];
  const meals = ['fish','marshpike','honey','eggs','meat','honey','chicken','bigfish'];
  const scale = (base,r) => Math.floor((base*(100+45*(r-1))+50)/100);
  function goods(r,role,foods,materials,market = false,country) {
    if (!Number.isInteger(r) || !regions[r-1]) return [];
    const food = id => {
      const [name,health,icon,base] = foods[id];
      return {id:'food-'+id,name,icon,price:scale(base,r),note:'Restores '+health+' health',
        parts:[{store:'food',key:['fish','bigfish','marshpike','meat'].includes(id)?'retail-'+id:id,n:1}]};
    };
    const material = {id:'material',name:materials[r],icon:'mat'+r,price:6*r,parts:[{store:'mats',key:String(r),n:1}]};
    const bandages = {id:'town-bandages',name:'Five bandages',icon:'bandage',price:3*r,parts:[{store:'bandages',n:5}]};
    const medicine = {id:'town-draught',name:'Healing Potion',icon:'draught',price:7*r,
      note:'Restores 30 health',parts:[{store:'tonics',n:1}]};
    const hint = {id:'hint-key',name:'Hint Key',icon:'hintkey',price:22*r,pool:'key',parts:[{store:'hints',n:1}]};
    const pack = {id:'daily-pack',name:'Daily pack',icon:'loaf',price:prices[r-1][13],pool:'pack',
      note:'Two dark breads and an apple',parts:[{store:'food',key:'loaf',n:2},{store:'food',key:'apple',n:1}]};
    if (country) return (country.sells || []).map(food).concat(country.keys?[hint]:[],
      country.mats?[material]:[],country.tonic?[bandages,medicine]:[]);
    switch (role) {
      case 'wayfarer':return [{...medicine,id:'tonic',price:8*r},
        {id:'ration',name:'Trail ration',icon:'ration',price:3*r,note:'Restores 15 health',
          parts:[{store:'food',key:'ration',n:1}]}];
      case 'provisioner':return ['apple','loaf','cheese','cider',provision[r-1],market && r===8?'chicken':null]
        .filter(Boolean).map(food).concat(material,pack);
      case 'stallkeeper':return [food('apple'),food('loaf'),bandages];
      case 'baker':return [food('loaf'),food('pie')];
      case 'innkeeper':return ['loaf','cider','pie',meals[r-1]].map(food);
      case 'fishmonger':return [food('fish'),food('bigfish')];
      case 'stationer':case 'tools':return [material];
      case 'carpenter':return r===8?[material]:[];
      case 'bookseller':case 'hermit':case 'tinker':return [hint];
      case 'apothecary':case 'healer':return [bandages,medicine,food('herbs')];
      default:return [];
    }
  }

  // A bit per limited offer and town. Keep previous days so clock changes cannot restock a purchase.
  const pools = {weapon:1,armor:2,jewel:4,key:8,pack:16};
  function sold(actor,town,ordinal,pool) {
    if (!pool) return false;
    const days = actor.tradeDays;
    if (!Object.hasOwn(pools,pool) || !Number.isInteger(town) || town<1 || town>9 ||
        !Number.isSafeInteger(ordinal) || (days!==undefined && (!days || Array.isArray(days) || typeof days!=='object'))) return true;
    const flags = days?.[town+'/'+ordinal] ?? 0;
    return !Number.isInteger(flags) || flags<0 || flags>31 || Boolean(flags & pools[pool]);
  }
  function record(actor,town,ordinal,lines) {
    if (!Number.isInteger(town) || town<1 || town>9 || !Number.isSafeInteger(ordinal) ||
        !lines.length || !lines.every(line=>typeof line.id==='string' && line.id &&
        Number.isSafeInteger(line.price) && line.price>=0 && Number.isSafeInteger(line.quantity) &&
        line.quantity>0 && (!line.pool || line.quantity===1 && !sold(actor,town,ordinal,line.pool)))) return false;
    const limited = lines.filter(line=>line.pool);
    if (new Set(limited.map(line=>line.pool)).size !== limited.length) return false;
    for (const line of limited) (actor.tradeDays ||= {})[town+'/'+ordinal] |= pools[line.pool];
    actor.tradeReceipt = {town,day:ordinal,lines:lines.map(({id,price,quantity,itemId})=>({id,price,quantity,itemId}))};
    return true;
  }
  function accepts(role,item) {
    if (item.unique || item.trophy || item.advancement || item.fieldTool || item.fishingTool || item.quest ||
        item.bound || item.starterOwner || item.mounted || item.consignment || item.gift || item.story || item.locked || item.ins || item.bless ||
        item.reserved || item.charter || item.shopBasis===0 || item.stolen && role!=='wayfarer') return false;
    if (role==='weaponsmith') return item.slot==='weapon';
    if (role==='armorer') return ['armor','head','hands','feet','shield','cloak'].includes(item.slot);
    return ['provisioner','stallkeeper','wayfarer'].includes(role);
  }
  // The signed offer includes both balances. A stale offer cannot silently
  // change how much comes out of the personal account.
  function payment(actor,price) {
    const purse=actor.gold,saved=actor.bank?.gold??0;
    if (![price,purse,saved].every(n=>Number.isSafeInteger(n)&&n>=0))return null;
    const cash=Math.min(purse,price),bank=price-cash;
    return {price,purse,saved,cash,bank,affordable:saved>=bank,
      summary:'Purse '+purse+' − '+cash+' · Bank '+saved+' − '+bank+' gold'};
  }
  function pay(actor,quote) {
    if (!quote?.affordable || JSON.stringify(payment(actor,quote.price))!==JSON.stringify(quote))return false;
    actor.gold-=quote.cash;
    if(quote.bank)actor.bank.gold-=quote.bank;
    return true;
  }
  // Kit and tome handlers debit the purse themselves. Move only the reviewed
  // shortfall inside their existing rollback boundary.
  function fundPurchase(actor,price,quote) {
    if(!quote?.affordable || JSON.stringify(payment(actor,price))!==JSON.stringify(quote))return false;
    if(quote.bank){
      actor.bank.gold-=quote.bank;
      actor.gold+=quote.bank;
    }
    return true;
  }
  function bankProceeds(actor,before,net) {
    if(![before,net,actor.gold,actor.bank?.gold].every(n=>Number.isSafeInteger(n)&&n>=0) ||
      actor.gold!==before+net || !Number.isSafeInteger(actor.bank.gold+net))return false;
    actor.gold=before;
    actor.bank.gold+=net;
    return true;
  }
  function backpack(actor) {
    const tier=(actor.backpackTier??0)+1;
    if(![1,2,3].includes(tier))return null;
    const price=[0,150,750,3000][tier],name=['','Trail','Expedition','Wayfarer'][tier]+' Backpack';
    return {uid:actor.uid,tier,price,name,strength:actor.attr.str,payment:payment(actor,price)};
  }
  function upgradePack(actor,offer) {
    if(!offer || JSON.stringify(backpack(actor))!==JSON.stringify(offer) || !pay(actor,offer.payment))return false;
    actor.backpackTier=offer.tier;
    return true;
  }
  function supplyRows(actor,town,ordinal,goods,space,mass,coinMg=0) {
    return goods.map(good=>{
      const used = sold(actor,town,ordinal,good.pool);
      const weight = good.parts.reduce((mg,part)=>mg + (mass.measureMg(part,part.n) ?? Infinity),0);
      const bandage = good.parts[0].store === 'bandages';
      const room = bandage ? Math.floor((999-(actor.bandages || 0))/5) : Number.MAX_SAFE_INTEGER;
      const added=Math.max(0,weight-good.price*coinMg);
      const max = used ? 0 : Math.max(0,Math.min(good.pool?1:room,added?Math.floor(space/added):room));
      const reason = used ? 'Sold today. Returns at local midnight.' :
        !max ? 'Make room in your bag.' : null;
      const note = [good.note,good.pool && !used && 'One per town each day'].filter(Boolean).join(' · ');
      return {...good,label:good.name,note,max,count:good.pool?Number(!used):undefined,
        weight,costs:{bagSpace:added},singleUnit:!!good.pool,enabled:max>0,reason};
    });
  }
  function supply(actor,town,ordinal,rows,order,space) {
    const lines = [];
    let cost = 0, load = 0;
    for (const {id,quantity,price} of order.lines) {
      const row = rows.find(candidate=>candidate.id===id);
      if (!row?.enabled || !Number.isSafeInteger(quantity) || quantity<1 || quantity>row.max ||
          row.price!==price || lines.some(line=>line.id===id)) return false;
      cost += quantity*price;
      load += quantity*row.costs.bagSpace;
      lines.push({id,quantity,price,pool:row.pool,parts:row.parts});
    }
    if (!Number.isSafeInteger(cost) || !Number.isSafeInteger(load) || load>space ||
        !Number.isSafeInteger(actor.gold) || actor.gold<cost || actor.gold-cost!==order.balance) return false;
    const updates = new Map();
    for (const line of lines) for (const {store,key,n} of line.parts) {
      const k = store+'/'+key;
      const count = (updates.get(k)?.count ?? (key?actor[store]?.[key]:actor[store]) ?? 0) + n*line.quantity;
      if (!Number.isSafeInteger(count) || count<1 || store==='bandages' && count>999) return false;
      updates.set(k,{store,key,count});
    }
    if (!record(actor,town,ordinal,lines)) return false;
    for (const {store,key,count} of updates.values()) {
      if (key) (actor[store] ||= {})[key] = count;
      else actor[store] = count;
    }
    actor.gold = order.balance;
    return true;
  }
  return Object.freeze({day,cycle,starterGloves,forge,jewelry,goods,sold,record,scale,accepts,payment,pay,fundPurchase,bankProceeds,backpack,upgradePack,supplyRows,supply});
})();
if (typeof module !== 'undefined') module.exports = TownTrade;
