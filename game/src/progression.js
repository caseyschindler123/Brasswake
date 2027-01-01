/* Pure character progression. Real values use integer tenths for cap transactions. */
const Progression = (() => {
  const CAP = 700, STAT_CAP = 225, STAT_MIN = 10, STAT_MAX = 100;
  const skills = [
    ['farming','Farming','Raise crops and tend larger plots.'], ['harvesting','Foraging','Gather seeds and specimens from wild plants and fungi.'], ['taming','Animal Taming','Earn the trust of wild animals.'],
    ['swords', 'Swordsmanship', 'Heavy hits. Two swings an exchange.'], ['fencing', 'Fencing', 'Lighter hits. Three swings an exchange.'],
    ['axes','Axe Fighting','Heavy overhead chops and sweeping cleaves.'], ['maces','Mace Fighting','Break guards and interrupt windups.'],
    ['archery', 'Archery', 'A safer ranged opening exchange.'], ['magery', 'Magery', 'Cast attack, healing and protective spells.'],
    ['stealing', 'Stealing', 'Lift coins or one selected item or stack with a Shadows query.'], ['hiding', 'Hiding', 'Become concealed before an approach.'],
    ['smith', 'Blacksmithing', 'Make equipment at the workbench.'], ['alchemy', 'Alchemy', 'Make potions and Hint Keys.'],
    ['carpentry', 'Carpentry', 'Craft household storage, beds and shelves.'], ['healing', 'Healing', 'Bind wounds during and after combat.'],
    ['fishing', 'Fishing', 'Catch rare fish and sunken treasures.'], ['eval', 'Evaluating Intelligence', 'Strengthen attack spells and study magical defenses.'],
    ['meditation', 'Meditation', 'Recover mana by gathering your thoughts.'], ['inscription', 'Inscription', 'Craft spell scrolls and strengthen wards.'],
    ['resisting', 'Resisting Spells', 'Reduce hostile magical damage.'], ['tactics', 'Tactics', 'Strengthen physical attacks and combat maneuvers.'],
    ['anatomy', 'Anatomy', 'Study physical weaknesses and improve bandages.'], ['parrying', 'Parrying', 'Block physical attacks with an equipped shield.'],
    ['stealth', 'Stealth', 'At 10, approach from behind for a Fencing Backstab. Running reveals you.'], ['lockpicking', 'Lockpicking', 'Open and disarm optional treasure containers.'],
    ['snooping', 'Snooping', 'Inspect a traveler’s bag without being noticed. Hide or approach from behind.']
  ];
  const ids = skills.map(s => s[0]), stats = ['str', 'dex', 'int'];
  const presets = { warrior: [60, 35, 25], thief: [35, 60, 25], crafter: [45, 40, 35], mage: [25, 35, 60] };
  const affinity = { farming:['str','dex'], harvesting:['dex','int'], taming:['int','dex'], swords: ['str','dex'], axes:['str','dex'], maces:['str','dex'], fencing: ['dex','str'], archery: ['dex','str'], magery: ['int','str'], stealing: ['dex','int'], hiding: ['dex','int'], smith: ['str','dex'], alchemy: ['int','dex'], carpentry: ['str','dex'], healing: ['int','dex'], fishing: ['dex','str'], eval: ['int','str'], meditation: ['int','dex'], inscription: ['int','dex'], resisting: ['str','int'], tactics: ['str','dex'], anatomy: ['int','str'], parrying: ['dex','str'], stealth: ['dex','int'], lockpicking: ['dex','int'] };
  affinity.snooping = ['dex','int'];
  const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
  const units = n => Math.round(finite(n) * 10), value = n => n / 10;
  const mode = (s, id, stat = false) => (stat ? s.attrModes : s.skillModes)?.[id] || 'up';
  const total = s => value(ids.reduce((n,id) => n + units(s.sk[id]), 0));
  const statTotal = s => value(stats.reduce((n,id) => n + units(s.attr[id]), 0));
  const skillCap = (s, id) => s.progression?.era === 1 && typeof CharacterLevels !== 'undefined'
    ? CharacterLevels.view(s).skill?.caps[id] ?? 0
    : !['farming','harvesting','taming'].includes(id)&&[105,110,115,120].includes(s.pcap?.[id]) ? s.pcap[id] : 100;
  const target = (s,id,stat=false) => finite((stat ? s.attrTargets : s.skillTargets)?.[id], stat ? STAT_MAX : skillCap(s,id));
  const combatEntries = Object.freeze([0, 40, 53, 62, 70, 78, 85, 91, 96]);
  const combatCeilings = Object.freeze([10, 53, 62, 70, 78, 85, 91, 96, 100]);
  const huntingDisciplines = new Set(['swords','axes','maces','fencing','archery','magery']);
  function normalize(s) {
    if (s.progression?.era === 1 && typeof CharacterLevels !== 'undefined') {
      const state = CharacterLevels.view(s);
      if (!state.ok) throw new Error('Invalid character progression');
      s.hp = Math.min(maxHp(s), finite(s.hp, maxHp(s)));
      s.mana = Math.min(maxMana(s), finite(s.mana, maxMana(s)));
      s.stamina = Math.min(maxStamina(s), finite(s.stamina, maxStamina(s)));
      return s;
    }
    s.bandages = s.bandages == null ? 4 : Math.max(0,Math.min(Number.MAX_SAFE_INTEGER,Math.floor(Number(s.bandages)||0)));
    s.sk = s.sk && typeof s.sk === 'object' ? s.sk : {};
    s.pcap = Object.fromEntries(ids.filter(id => !['farming','harvesting','taming'].includes(id)&&[105,110,115,120].includes(s.pcap?.[id])).map(id => [id,s.pcap[id]]));
    s.sk = Object.fromEntries(ids.filter(id => finite(s.sk[id]) > 0).map(id => [id,value(Math.max(0, Math.min(units(skillCap(s,id)),units(s.sk[id]))))]));
    let excess = units(total(s)) - units(CAP);
    for (const id of [...ids].sort((a,b) => (s.sk[b]||0)-(s.sk[a]||0))) { if(excess<=0)break; const n=Math.min(excess,units(s.sk[id])); s.sk[id]=value(units(s.sk[id])-n); excess-=n; }
    s.sk=Object.fromEntries(Object.entries(s.sk).filter(([,v])=>v>0));
    const base = presets[s.path] || presets.warrior;
    s.attr = Object.fromEntries(stats.map((id,i) => [id,value(Math.max(units(STAT_MIN),Math.min(units(STAT_MAX),units(finite(s.attr?.[id],base[i])))))]));
    excess=units(statTotal(s))-units(STAT_CAP);
    for(const id of [...stats].sort((a,b)=>s.attr[b]-s.attr[a])) {if(excess<=0)break;const n=Math.min(excess,units(s.attr[id]-STAT_MIN));s.attr[id]=value(units(s.attr[id])-n);excess-=n;}
    for (const [key, allowed, stat] of [['skillModes',ids,false],['attrModes',stats,true]]) {
      const old=s[key]||{}; s[key]=Object.fromEntries(allowed.filter(id=>['up','down','lock'].includes(old[id])).map(id=>[id,old[id]]));
      const tk=stat?'attrTargets':'skillTargets', ts=s[tk]||{}; s[tk]=Object.fromEntries(allowed.filter(id=>Number.isFinite(ts[id])).map(id=>[id,value(Math.max(units(stat?STAT_MIN:0),Math.min(units(stat?STAT_MAX:skillCap(s,id)),units(ts[id]))))]));
    }
    s.mana=Math.max(0,Math.min(maxMana(s),finite(s.mana,maxMana(s)))); s.stamina=Math.max(0,Math.min(maxStamina(s),finite(s.stamina,maxStamina(s))));
    s.hp=Math.max(0,Math.min(maxHp(s),finite(s.hp,maxHp(s))));
    s.combatFractions=Object.fromEntries(ids.filter(id=>finite(s.combatFractions?.[id])>0&&s.combatFractions[id]<.1).map(id=>[id,s.combatFractions[id]]));
    s.progression=1; return s;
  }
  const normalizeAccount = a => {if(a&&Array.isArray(a.slots))a.slots=a.slots.map(s=>s?normalize(s):null);return a;};
  const equippedStat=(s,key)=>Array.from(new Set(Object.values(s.eq||{}))).reduce((sum,id)=>sum+Math.max(0,finite((s.inv||[]).find(it=>it.id===id)?.stats?.[key])),0);
  const maxHp = s => 50 + Math.round(s.attr.str / 2)+equippedStat(s,'vitality');
  const maxMana = s => Math.round(s.attr.int);
  const maxStamina = s => Math.round(s.attr.dex)+equippedStat(s,'endurance');
  function setMode(s,id,next,stat=false) { if(!(stat?stats:ids).includes(id)||!['up','down','lock'].includes(next))return false; (stat?s.attrModes:s.skillModes)[id]=next; return true; }
  function setTarget(s,id,n,stat=false) { if(!(stat?stats:ids).includes(id)||!Number.isFinite(n))return false; const lo=stat?STAT_MIN:0,hi=stat?STAT_MAX:skillCap(s,id),v=value(Math.max(units(lo),Math.min(units(hi),units(n)))); (stat?s.attrTargets:s.skillTargets)[id]=v;if((stat?s.attr[id]:s.sk[id]||0)>=v)(stat?s.attrModes:s.skillModes)[id]='lock';return true; }
  function available(s,id,stat=false) {
    if (s.progression?.era === 1 && typeof CharacterLevels !== 'undefined') {
      const state = CharacterLevels.view(s);
      if (!state.ok) return 0;
      const group = stat ? state.stat : state.skill;
      return Math.max(0, Math.min(group.unspent, (stat ? group.ceiling : group.caps[id]) - ((stat ? s.attr : s.sk)[id] || 0)));
    }
    if(!(stat?stats:ids).includes(id)||mode(s,id,stat)!=='up')return 0;
    const bag=stat?s.attr:s.sk, keys=stat?stats:ids, floor=stat?STAT_MIN:0, cap=stat?STAT_CAP:CAP;
    const room=units(cap)-units(stat?statTotal(s):total(s));
    const donors=keys.filter(k=>k!==id&&mode(s,k,stat)==='down').reduce((n,k)=>n+Math.max(0,units(bag[k])-units(floor)),0);
    return value(Math.max(0,Math.min(units(Math.min(stat?STAT_MAX:skillCap(s,id),target(s,id,stat)))-units(bag[id]),room+donors)));
  }
  function change(s,id,amount,stat=false) {
    if (s.progression?.era === 1) return {before: (stat ? s.attr : s.sk)[id] || 0, after: (stat ? s.attr : s.sk)[id] || 0};
    const bag=stat?s.attr:s.sk, before=finite(bag[id]), n=Math.min(Math.max(0,units(amount)),units(available(s,id,stat)));
    if(!n)return {id,before,after:before,capped:mode(s,id,stat)==='up',reason:mode(s,id,stat)==='up'?'cap':'mode',losses:[]};
    const keys=stat?stats:ids, floor=stat?STAT_MIN:0, room=units(stat?STAT_CAP:CAP)-units(stat?statTotal(s):total(s));let need=Math.max(0,n-room);const losses=[];
    for(const donor of keys.filter(k=>k!==id&&mode(s,k,stat)==='down').sort((a,b)=>(bag[b]||0)-(bag[a]||0)||keys.indexOf(a)-keys.indexOf(b))) {
      const take=Math.min(need,Math.max(0,units(bag[donor])-units(floor))); if(!take)continue;
      const old=bag[donor]||0;bag[donor]=value(units(old)-take);need-=take;losses.push({id:donor,before:old,after:bag[donor]}); if(!need)break;
    }
    bag[id]=value(units(before)+n);
    if(stat){s.hp=Math.min(s.hp,maxHp(s));s.mana=Math.min(s.mana,maxMana(s));s.stamina=Math.min(s.stamina,maxStamina(s));}
    if(Number.isFinite((stat?s.attrTargets:s.skillTargets)[id])&&bag[id]>=target(s,id,stat))(stat?s.attrModes:s.skillModes)[id]='lock';
    return {id,before,after:bag[id],losses};
  }
  function trainAttribute(s,id,quality,random=Math.random) {
    if (s.progression?.era === 1) return null;
    if(!(quality>0)||mode(s,id)!=='up'||!affinity[id])return null;
    const pair=affinity[id], first=random()<.75?pair[0]:pair[1];
    const chosen=[first,...pair.filter(k=>k!==first)].find(k=>mode(s,k,true)==='up'&&available(s,k,true)>0);
    return chosen?change(s,chosen,.2*Math.min(1,quality),true):null;
  }
  function gain(s,id,diff,quality,options={}) {
    if (s.progression?.era === 1) return null;
    if(!ids.includes(id)||!(quality>0)||mode(s,id)!=='up')return null;
    const random=options.random||Math.random,v=s.sk[id]||0,cp=skillCap(s,id),room=available(s,id);
    if(v>=options.ceiling)return {id,before:v,after:v,capped:true,losses:[]};
    if(options.attributes!==false)trainAttribute(s,id,quality,random);
    if(v>=cp||!room)return {id,before:v,after:v,capped:true,losses:[]};
    let g=baseGain(v,diff)*quality*gainBoost(options);
    g=Math.min(g,room,cp-v,finite(options.ceiling,cp)-v);const tenths=Math.floor(g*10)+(random()<(g*10)%1?1:0);
    return tenths>0?change(s,id,value(tenths)):null;
  }
  const baseGain = (v,diff) => 2.4*Math.max(.2,1-Math.abs(v-finite(diff,v))/45)*(v<30?1.6:1)
    *(v>=100?.01:Math.min(1,Math.max(.015,Math.pow((100-v)/60,2.2))));
  const gainBoost = options => (1+Math.max(0,finite(options.learn))/100)*(options.study?2:1)*(options.rest?1.25:1);
  const practiceKnots = [[-20,.95],[0,.75],[8,.5],[15,.2],[20,0]];
  const tenthScale = Array.from({length:10}, (_, i) => 6**(i/590))
    .reduce((sum, factor) => sum + factor, 0) / 10;
  function practiceMatch(skill, difficulty) {
    const gap = finite(difficulty) - finite(skill);
    let hit = 0;
    for (let i=1; i<practiceKnots.length; i++) {
      const [right, high] = practiceKnots[i];
      if (gap > right) continue;
      const [left, low] = practiceKnots[i-1];
      hit = low + (high-low)*Math.max(0, (gap-left)/(right-left));
      break;
    }
    const phase = (gap-8)/(gap<8 ? 28 : 12);
    const weight = Math.abs(phase)<1 ? Math.cos(Math.PI*phase/2)**2 : 0;
    const chance = hit>0 ? Math.min(1, .1*tenthScale*6**((40-skill)/59)*weight/hit) : 0;
    return {hit, weight, chance};
  }
  function primaryPractice(s, id, opponent, share, quality, options) {
    const before = s.sk[id] || 0;
    const difficulty = opponent.trainingDifficulty ?? opponent.diff;
    const random = options.random || Math.random;
    const result = {id,before,after:before,capped:true,losses:[]};
    if (!available(s,id) || before >= skillCap(s,id)) return result;
    if (opponent.hostile===false || !practiceMatch(before,difficulty).weight) return null;
    if (options.attributes!==false) trainAttribute(s,id,quality,random);
    const practice = options.life ? (options.life.practice ||= {}) : {};
    const work = practice[id] ||= {used:0, threshold:null, gained:false};
    let amount = Math.min(1,share)*Math.min(1,quality)*10;
    let gain = null;
    while (amount>1e-9 && (s.sk[id]||0)<100 && available(s,id)>0) {
      if (work.threshold===null) {
        const chance = Math.min(1,practiceMatch(s.sk[id]||0,difficulty).chance*gainBoost(options));
        if (!chance) break;
        work.threshold = random()/chance;
      }
      const step = Math.min(amount,1-work.used);
      const next = work.used+step;
      if (!work.gained && work.threshold<next) {
        const award = change(s,id,.1);
        if (award && award.after>award.before) {
          gain = {...award,before,losses:[...(gain?.losses||[]),...award.losses]};
        }
        work.gained = true;
      }
      amount -= step;
      work.used = next;
      if (work.used>=1-1e-9) Object.assign(work,{used:0, threshold:null, gained:false});
    }
    return gain;
  }
  function combatRate(skill, opponent, startingSkill = skill) {
    if(skill<40)return .6*baseGain(Math.min(startingSkill,39.9),opponent.diff);
    if(skill>=100)return 1/[50,60,75,100][Math.floor((skill-100)/5)];
    const circle=opponent.circle;
    return .6*(combatCeilings[circle]-combatEntries[circle])/(circle<=4?78:98);
  }
  function combatGain(s,id,opponent,share,quality,options={}) {
    if (s.progression?.era === 1) return null;
    if(!ids.includes(id)||!(share>0)||!(quality>0)||mode(s,id)!=='up')return null;
    const before=s.sk[id]||0, room=available(s,id);
    if (before<100 && huntingDisciplines.has(id) && !opponent.tutorial)
      return primaryPractice(s,id,opponent,share,quality,options);
    const ceiling=Math.min(before+room, opponent.ceiling??combatCeilings[opponent.circle]);
    if(before>=ceiling)return {id,before,after:before,capped:true,losses:[]};
    if(options.attributes!==false)trainAttribute(s,id,quality,options.random);
    const ledger=s.combatFractions ||= {};
    let earned=before+(ledger[id]||0);
    let work=share*quality*(opponent.special?2:1)*gainBoost(options);
    const milestones=[40,100,105,110,115,120];
    while(work>1e-9&&earned<ceiling-1e-9){
      const rate=combatRate(earned,opponent,options.startingSkill);
      const next=Math.min(ceiling,milestones.find(point=>point>earned));
      const step=Math.min(work,(next-earned)/rate);
      earned=Math.min(next,earned+step*rate);
      work-=step;
    }
    const gainTenths=Math.floor((earned-before+1e-9)*10);
    const remainder=earned-before-value(gainTenths);
    if(remainder>1e-9&&earned<ceiling-1e-9)ledger[id]=remainder;
    else delete ledger[id];
    return gainTenths>0?change(s,id,value(gainTenths)):null;
  }
  function usefulDamage(life, maximum, before, hit) {
    if(!(hit>0&&before>0&&maximum>0))return 0;
    if(!(life.maximum>0))life.maximum=maximum;
    const useful=Math.max(0,Math.min(before,hit,life.maximum-(life.used||0)));
    life.used=(life.used||0)+useful;
    return useful/life.maximum;
  }
  function training(s,id,n) {
    let v=s.sk[id]||0,cost=0,points=0;const room=available(s,id);
    if(!ids.includes(id))return {cost:0,to:v,add:0};
    for(let k=0;k<Math.min(5,Math.max(1,Math.floor(n)||1))&&v<45;k++) {const add=Math.min(45,Math.floor(v)+1)-v;if(points+add>room+.00001)break;cost+=Math.round(10+1.5*Math.floor(v));points+=add;v+=add;}
    return {cost,to:value(units(v)),add:value(units(points))};
  }
  const physicalFactor = (s,stance='strike') => .9+s.attr.str*.002+(s.sk.tactics||0)*.002+(s.sk.anatomy||0)*.0008;
  const spellFactor = s => .9+s.attr.int*.0015+(s.sk.eval||0)*.0025;
  const resistFactor = s => 1-Math.min(.35,(s.sk.resisting||0)*.0025);
  const parryChance = s => Math.min(.35,(s.sk.parrying||0)*.0025)*( .6+Math.min(100,s.attr.dex)*.004);
  const bandage = s => Math.round(6+(s.sk.healing||0)*.3+(s.sk.anatomy||0)*.12);
  const ward = s => Math.min(.45,.15+(s.sk.inscription||0)*.0025);
  function recover(s, safe = false, dragonsEye = false, burden = 0) {
    const before = s.mana;
    const base = Math.round(8 + (s.sk.meditation || 0) * .2 + s.attr.int * .08);
    const multiplier = safe && (s.region === 1 || s.region === 2) ? 2 : 1;
    const recovered = multiplier * base;
    const bonus = dragonsEye ? Math.min(8, Math.round(recovered * .25)) : 0;
    s.mana = Math.min(maxMana(s), before + Math.round((recovered + bonus)*(1-.88*Math.max(0,Math.min(1,burden)))));
    s.stamina = Math.min(maxStamina(s), s.stamina + 12);
    return s.mana - before;
  }
  const castCost = circle => 3+Math.max(1,Math.min(8,circle))*2;
  return {CAP,STAT_CAP,STAT_MIN,STAT_MAX,skills,ids,stats,presets,affinity,normalize,normalizeAccount,mode,total,statTotal,skillCap,target,setMode,setTarget,available,change,gain,combatGain,practiceMatch,combatRate,combatEntries,combatCeilings,usefulDamage,training,trainAttribute,maxHp,maxMana,maxStamina,physicalFactor,spellFactor,resistFactor,parryChance,bandage,ward,recover,castCost};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Progression;
