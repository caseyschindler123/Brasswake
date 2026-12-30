/* A quote concerns one portable item. No house, fixture, learned rank or
   discovery flag contributes value. Static prices are trial demand ceilings. */
const MarketAppraisal = (() => {
  const equipment = typeof module === 'undefined' ? EquipmentRules : require('../equipment_rules');
  const advancement = typeof module === 'undefined' ? AdvancementRewards : require('../advancement_rewards');
  const levels = typeof module === 'undefined' ? CharacterLevels : require('../character_levels');
  const magic = equipment.ENCHANTMENTS;
  const positive = n => Number.isSafeInteger(n) && n>0;
  const prohibited = ['unique','quest','bless','ins','reserved','charter','bound','fieldTool','fishingTool',
    'stolen','starter','starterOwner','story','locked','mounted','consignment','gift','personal','consumed',
    'retraining','remaining','charges','charge','award','earned','correction'];
  const armor = ['armor','shield','head','hands','feet','cloak'];
  const models = {
    // Reference bid at the measured median main stat, before condition.
    weapon:[[1095,51],[700,52],[1075,51],[410,49],[875,51],[645,65],[675,51],null],
    armor:[[350,33],[360,25],null,[1730,24],null,null,[1730,25],null],
    trophy:[5880,5325,5695,5995,5100,7250,6105,5615],
  };
  const districts = new Map([
    ['Leviathan’s Copper Tag',90],['Lowward Bronze Lock Pin',75],['Overflow Scale Tag',80],
    ['Black Bronze Banner Rivet',85],['Reliquary Bell Clapper',80],['Hooked Root Spur',75],
    ['Grove Lantern Loop',80],['Furnace Heart Rivet',75],['Cold Cast Maker’s Mark',80],
    ['Dark Seam Veilstone',70],['Refraction Facet',75],['Winter Court Company Seal',70],
    ['Frozen Cascade Lens',70],['Lead Warden’s Register Clip',70],['Blind Press Die',80]
  ]);
  const scrollBids = {retrain:[500],combined:[10340],mastery:[8970,18075,27295,36640],
    level:[39050,58770,78635,98335]};
  const rareBids = new Map([['swords.kingsfall',1970],['fencing.mirror-riposte',1095],
    ['archery.gale-shot',2905],['magery.unwrite',2750]]);
  function clean(item) {
    return !!item && typeof item.id==='string' && !!item.id && !!item.name && !prohibited.some(key=>item[key]) &&
      (!Object.hasOwn(item,'shopBasis') || positive(item.shopBasis)) && !item.id.startsWith('reid-study-') &&
      item.id!==levels.CORRECTION_ID && !item.id.startsWith('earned-cap:');
  }
  function intact(item) {
    const a=item.advancement;
    if (!a || item.slot!=='advancement' || !positive(a.tier) ||
      !Object.hasOwn(scrollBids,a.kind) || !scrollBids[a.kind][a.tier-1] ||
      Object.keys(a).some(k=>!['tier','kind','skill','cap'].includes(k))) return false;
    const ref=advancement.item(a.kind,{id:item.id,tier:a.tier,skill:a.skill});
    return !!ref && a.cap===ref.advancement.cap && item.tier===ref.tier &&
      (a.kind==='mastery' ? levels.skillEligible(a.skill) : a.skill===undefined);
  }
  // Use the catalogue's exact find identity, never an item's display name alone.
  function inventory(item,find) {
    if(!clean(item))return null;
    let channel;
    if(item.huntFind && (!find || find.id!==item.huntFind || find.slot!==item.slot))return null;
    if(item.advancement){
      if(!intact(item))return null;
      channel='scroll';
    } else if(item.slot==='relic'){
      if(!item.trophy || !find || item.name!==find.name || !['keepsake','trophy'].includes(find.kind))return null;
      channel='collectible';
    } else if(!item.trophy && (item.slot==='weapon'||armor.includes(item.slot)) && item.equipment && item.stats) {
      channel=item.slot==='weapon'?'weapon':'armor';
    } else return null;
    return {channel,store:'inv',key:item.id,item,name:item.name,...(find&&{find})};
  }
  function scroll(page) {
    if(!page || !page.id || !page.name || !positive(page.c))return null;
    const bid=page.technique ? rareBids.get(page.technique) || Math.min(450,25+35*page.c) :
      Math.max(1,Math.min(20*page.c,Math.floor((page.price||40*page.c)*.75)));
    return {channel:'scroll',store:'scr',key:page.id,name:page.name+' scroll',bid,
      technique:!!page.technique,description:page.src};
  }
  const loose = store => store==='gscr'||store==='prepared' ?
    {channel:'scroll',store,key:store,bid:store==='gscr'?75:8,
      name:store==='gscr'?'Scroll of Study':'Prepared scroll'} : null;
  const monastic = lot => lot.channel==='scroll' && (lot.store==='inv'||lot.technique);
  function serves(lot,role) {
    if(lot.channel==='collectible')return role==='jeweler';
    if(lot.channel==='scroll')return role==='bookseller' || role==='monastery' && monastic(lot);
    if(lot.channel==='weapon')return role==='weaponsmith'||role==='fletcher'&&lot.item.w==='archery';
    if(lot.channel==='armor')return role==='armorer'||role==='clothier'&&
      ['cloth','leather'].includes(equipment.materialOf(lot.item)?.family);
    return false;
  }
  const condition = item => positive(item?.maxDurability) && Number.isFinite(item.durability) ?
    Math.max(0,Math.min(1,item.durability/item.maxDurability)) : 1;
  function equipmentQuote(lot,rows,ordinary) {
    const {item,find,channel}=lot;
    const main=channel==='weapon'?'dmg':'def', stat=item.stats[main];
    const e=item.equipment.enchantment;
    const enchanted=!!e && !!magic[e.id] && !!equipment.breakdown(item).magic[magic[e.id].stat];
    if(!positive(stat) || !positive(ordinary) || e && !enchanted)return null;
    const comparable=rows.filter(row=>row.item.slot===item.slot &&
      (channel!=='weapon'||row.item.w===item.w||row.line==='featured'));
    const regional=comparable.find(row=>row.line==='regional' &&
      (item.slot!=='armor'||equipment.materialOf(row.item)?.family===equipment.materialOf(item)?.family)) ||
      comparable.find(row=>row.line==='regional') || comparable[0];
    const featured=comparable.find(row=>row.line==='featured');
    const substitute=featured || regional;
    if(!substitute || !positive(substitute.item.stats[main]))return null;
    const ratio=stat/substitute.item.stats[main];
    const usual=regional.item.stats[main];
    const extra=enchanted && magic[e.id].stat!==main;
    const useful=extra ? Math.min(.75,e.level*(e.id==='slaying'?.09:.13)) : 0;
    const strength=ratio+useful;
    const fit=stat/usual+useful;
    const tier=regional.item.tier;
    const model=find&&models[channel][find.region-1];
    let bid,order=false;
    if(model && enchanted && find.enchantment===e.id){
      const [ref,median]=model;
      const value=ref*stat/median*(1+(e.level-4)*.08);
      // Named prices already compare with the best regional substitute. A
      // stronger replacement lowers the ceiling, even on a named drop.
      const baseline=channel==='weapon'?74:40;
      bid=Math.round(value*Math.min(1,baseline/substitute.item.stats[main]));
    } else {
      const ceiling=Math.round(substitute.price*Math.min(1.6,strength)*.82);
      // Early feature prices can be below ordinary resale for useful
      // enchanted drops. Stock competitively priced ones at appraisal.
      if(!find && (!enchanted && stat<=usual || strength<.53 || ceiling<ordinary)){
        if(!enchanted || fit<.85 || tier>2 || ordinary>=substitute.price*1.35)return null;
        bid=ordinary;
      }else bid=Math.min(ceiling,Math.round(ordinary*(1.06+Math.max(0,strength-.8)+useful)));
      order=!!find;
    }
    bid=Math.max(0,Math.round(bid*condition(item)));
    const comparison=[regional,featured].filter(Boolean).map(row=>
      (row.line==='featured'?'Featured · ':'Local · ')+row.name+' · +'+row.item.stats[main]+'% '+
      (main==='dmg'?'damage':'defence')+' · '+row.price+' gold').join('\n');
    // Turnover follows the permanent substitute. Late markets move more
    // quickly, while an early offer remains open at least thirty minutes.
    const interest=fit+(tier>=6?.2:0);
    const demand=order?3:interest>=1.25&&tier>1?0:interest>=1?1:interest>=.7?2:3;
    return {bid,demand,order,comparison,magic:enchanted?magic[e.id].name+' '+e.level:null};
  }
  function price(lot,rows=[],ordinary=0) {
    if(!lot)return null;
    const {item,channel,find}=lot;
    let result;
    if(channel==='scroll'){
      const a=item?.advancement;
      const bid=a?scrollBids[a.kind]?.[a.tier-1]:lot.bid;
      result={bid,demand:a||bid>=1000?3:lot.technique?1:2,order:!!a};
    }else if(channel==='collectible'){
      const bid=find.kind==='trophy'?models.trophy[find.region-1]:districts.get(find.name)||5;
      result={bid,demand:3,order:true};
    }else result=equipmentQuote(lot,rows,ordinary);
    if(!positive(result?.bid))return null;
    const basis=item?.shopBasis ?? lot.basis;
    const bid=basis===undefined?result.bid:Math.min(result.bid,Math.floor(.75*basis));
    if(!positive(bid))return null;
    const ask=Math.round(bid*1.2);
    return {...result,bid,ask,order:result.order||ask>4000};
  }
  return {clean,inventory,scroll,loose,serves,condition,price,monastic};
})();
if(typeof module!=='undefined')module.exports=MarketAppraisal;
