/* Player-carried goods and temporary piles. The save host supplies a normalized
 * character draft, validates the scene and commits a successful move once. */
const CarryLoad = (() => {
  const inventory = typeof ProfessionInventory === 'undefined' ? require('./profession_inventory') : ProfessionInventory;
  const mass = typeof ItemMass === 'undefined' ? require('./item_mass') : ItemMass;
  const charters = typeof BoatCharters === 'undefined' ? require('./boat_charters') : BoatCharters;
  const catalog = typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const pound = 453592.37;
  const stopAt = limit => Math.round((Math.round(limit*2/pound)/2+40)*pound);
  const normalMg = Math.round(80*pound), stopMg = Math.round(120*pound);
  const whole = n => Number.isSafeInteger(n) && n >= 0;
  const positive = n => whole(n) && n > 0;
  const token = s => typeof s === 'string' && s.length > 0 && s.length <= 200 && !Object.hasOwn(Object.prototype,s);
  const scalar = new Set(['meat','bandages','tonics','hints','runes','blessd','gscr','prepared']);
  const mapped = new Set(['mats','food','farmGoods','scr','dyes','houseGoods','furniture','tools','supplies',
    'rigs','fishingRod','fieldLeaves']);
  function capacity(actor,tier=actor?.backpackTier) {
    const strength=Number.isFinite(actor?.attr?.str)?Math.max(0,Math.min(100,actor.attr.str)):0;
    const lbs=80+([1,2,3].includes(tier)?strength*tier/2:0);
    return {normalMg:Math.round(lbs*pound),stopMg:Math.round((lbs+40)*pound)};
  }
  function factor(mg,limit=normalMg) {
    if (mg <= limit) return 1;
    return mg >= stopAt(limit) ? 0 : 1 - .02*(mg-limit)/pound;
  }
  function context(actor) {
    const s = actor?.professionInventory;
    return s?.v === 1 && s.owner === actor.uid && token(s.owner) && whole(s.worldId)
      ? {actor,worldId:s.worldId} : null;
  }
  function fishing(c) {
    const r = c.actor.fishingRecords;
    return r?.v === 1 && r.owner === c.actor.uid ? r.worlds?.[c.worldId] : null;
  }

  // The same physical rows back the bank, the equipment view and all kit selections.
  // The item reference is for display and measurement only. Never accept it from a button.
  function describe(entry) {
    const {ref:{store,id:key},count,item} = entry;
    if (!token(key) || !positive(count)) return null;
    let ref;
    if (store === 'gold') ref={store:'coinage',key:'gold'};
    else if (store === 'inv' || store === 'pscr' || store === 'deeds') ref={store,value:item};
    else if (store === 'catch') {
      if (item?.consignment || item?.pending || item?.packedFor || item?.boatId) return null;
      ref={kind:'catch',item};
    } else if (store === 'hide') ref={store:'mats',key:'hide'};
    else if (scalar.has(store) && store === key) ref={store};
    else if (mapped.has(store)) ref={store,key};
    else return null;
    const weight=mass.measure(ref,store === 'pscr' ? 1 : count);
    const mg=store === 'pscr' && weight ? weight.mg * count : weight?.mg;
    if (!positive(mg)) return null;
    const rare=store==='gold' || ['rare','epic','legendary','unique'].includes(item?.rarity) || item?.unique ||
      ['gscr','blessd','pscr','runes'].includes(store) ||
      store === 'catch' && ['rare','legendary'].includes(catalog.get(item.id)?.value);
    const equipment=store === 'inv' || store === 'tools';
    const minutes=equipment ? (rare ? 60 : 30) :
      ['meat','catch'].includes(store) || store === 'food' && key !== 'herbs' ? 5 :
      ['farmGoods','food'].includes(store) ? 10 : 15;
    // Books, housing rights, tutorial tools and sealed pages keep their own custody.
    const bound=['fishingRod','fieldLeaves','deeds'].includes(store) ||
      item?.quest || item?.questItem || item?.bound || item?.essential;
    return {id:store+':'+key,store,key,ref,item,kitId:entry.kitId || item?.kitId,count,mg,minutes,estimated:!!weight.estimated,
      confirm:!!(rare || item?.bless || item?.blessed || item?.ins),worn:!!entry.equippedSlot,
      droppable:!bound && !entry.equippedSlot && !entry.reason};
  }
  function rows(c) {
    const result=inventory.listCarried(c);
    // Older unboxed tackle and crafted furniture have separate physical stores.
    for (const [store,items] of [['rigs',fishing(c)?.gear],['furniture',c.actor.furniture]]) {
      for (const [id,count] of Object.entries(items || {}))
        result.push({ref:{store,id,owner:c.actor.uid,worldId:c.worldId},count,
          equippedSlot:store === 'rigs' && fishing(c).equipped === id ? 'lure' : undefined});
    }
    return result;
  }
  function entries(actor) {
    const c=context(actor);
    if (!c) return [];
    return rows(c).flatMap(entry=>{
      const row=describe(entry);
      if (!row) return [];
      if (row.store === 'scr' && charters.scrollLots(actor,c.worldId,row.key).length) row.droppable=false;
      return [row];
    });
  }
  // One charge per physical stack. A kit covers its eligible contents once,
  // however many selectors or recipes refer to them. Tools always weigh in full.
  const shares={fishing:20,field:35,taming:100,alchemy:100,crafting:100};
  function charge(kit,extra=0) {
    return Math.round(Math.max(0,kit.eligibleMg+extra-kit.allowanceMg)*kit.percent/100);
  }
  function stats(actor) {
    const limits=capacity(actor), kits={}, state=context(actor)?.actor.professionInventory;
    for(const [id,percent] of Object.entries(shares)){
      const box=state?.kits?.[id], allowanceMg=box&&!box.banked?Math.round(inventory.allowance(id,box.tier)*pound):0;
      if(allowanceMg)kits[id]={allowanceMg,percent,mg:0,physicalMg:0,eligibleMg:0,toolsMg:0,excessMg:0};
    }
    let total=0;
    for(const row of entries(actor)){
      const kit=Object.hasOwn(kits,row.kitId)?kits[row.kitId]:null;
      if(!kit){total+=row.mg;continue;}
      kit.physicalMg+=row.mg;
      const eligible=row.store==='catch'||row.kitId!=='fishing' &&
        ['mats','hide','meat','food','tonics','farmGoods','bandages'].includes(row.store);
      if(!eligible)kit.toolsMg+=row.mg;
      else kit.eligibleMg+=row.kitId==='crafting' && row.key==='hide'?900000*row.count:row.mg;
    }
    for(const kit of Object.values(kits)){
      kit.excessMg=Math.max(0,kit.eligibleMg-kit.allowanceMg);
      kit.mg=kit.toolsMg+charge(kit);
      total+=kit.mg;
    }
    const mg=whole(total)?total:Number.MAX_SAFE_INTEGER;
    return {...limits,mg,kits,factor:mg>=limits.stopMg?0:factor(mg,limits.normalMg)};
  }
  function project(load,id,extraMg){
    const kit=load.kits[id];
    return load.mg+(kit?charge(kit,extraMg)-charge(kit):extraMg);
  }

  function projection(actor,load,items){
    let mg=load.mg;
    const deltas={};
    for(const {ref,count=1} of items){
      if(ref.item?.consignment)continue;
      const store=ref.store,id=ref.key??store;
      const pos=inventory.bagLocation({store,id});
      const kit=ref.kind==='catch'?'fishing':pos&&inventory.kitForBag(actor,...pos);
      const unit=mass.measureMg(ref);
      if(unit==null)return null;
      if(load.kits[kit]&&(kit!=='fishing'||ref.kind==='catch')){
        const packed=kit==='crafting'&&id==='hide'?900000:unit;
        deltas[kit]=(deltas[kit]||0)+packed*count;
      }else mg+=unit*count;
    }
    for(const [id,delta] of Object.entries(deltas))mg+=project(load,id,delta)-load.mg;
    return mg;
  }

  // Serial numbers are never reused, even after pruning the last pile.
  function state(c) {
    const s=c?.actor.carryStore;
    return s && s.owner === c.actor.uid && s.worldId === c.worldId &&
      whole(s.serial) && Array.isArray(s.piles) ? s : null;
  }
  function blank(c) {
    return {owner:c.actor.uid,worldId:c.worldId,serial:0,piles:[]};
  }
  function migrate(actor) {
    const c=context(actor);
    if (!c || (actor.carryVersion!=null && actor.carryVersion!==1) ||
        (actor.carryStore!=null && !state(c))) return false;
    actor.carryVersion=2;
    const load=stats(actor);
    if (load.mg > load.normalMg) (actor.carryStore ||= blank(c)).relief=true;
    return true;
  }
  const relief = actor => state(context(actor))?.relief === true && stats(actor).mg > capacity(actor).normalMg;
  const live = (p,i,now) => p.map === 'bank' ? i?.until === null : whole(i?.until) && i.until > now;
  function prune(actor,now) {
    const s=state(context(actor));
    if (!s || !whole(now)) return false;
    let changed=false;
    if (s.relief && !relief(actor)) { delete s.relief; changed=true; }
    for (let j=s.piles.length-1;j>=0;j--) {
      const p=s.piles[j];
      if (!Array.isArray(p?.items)) continue;
      for (let k=p.items.length-1;k>=0;k--) {
        const until=p.items[k]?.until;
        if (whole(until) && until<=now) { p.items.splice(k,1); changed=true; }
      }
      if (!p.items.length) { s.piles.splice(j,1); changed=true; }
    }
    return changed;
  }
  function visible(c,p,i,now) {
    const {payload}=i || {}, ref=payload?.ref;
    if (!live(p,i,now) || !token(i?.id) || ref?.owner !== c.actor.uid || ref.worldId !== c.worldId) return null;
    const row=describe(payload);
    return row?.droppable ? {...row,id:i.id,until:i.until} : null;
  }
  function piles(actor,map,now) {
    const c=context(actor), s=state(c);
    if (!s || !token(map) || !whole(now)) return [];
    const result=[];
    for (const p of s.piles) {
      if (p?.map !== map || !Array.isArray(p.items)) continue;
      const items=p.items.map(i=>visible(c,p,i,now)).filter(Boolean);
      if (items.length) result.push({id:p.id,map,x:p.x,y:p.y,items:structuredClone(items)});
    }
    return result;
  }
  function extraMove(c,ref,delta) {
    const table=ref.store === 'rigs' ? fishing(c)?.gear : c.actor.furniture;
    if (!table || !token(ref.id)) return false;
    const had=Object.hasOwn(table,ref.id) ? table[ref.id] : 0;
    if (!whole(had) || !whole(had+delta)) return false;
    if (had+delta) table[ref.id]=had+delta;
    else delete table[ref.id];
    return true;
  }
  const extra = store => store === 'rigs' || store === 'furniture';
  function extract(c,row,count) {
    const ref={store:row.store,id:row.key,owner:c.actor.uid,worldId:c.worldId};
    if (extra(ref.store)) return extraMove(c,ref,-count) ? {ref,count} : null;
    // A stack can be selected in several kits. Keep the selections on a split.
    const selections=[];
    for (const kit of Object.values(c.actor.professionInventory.kits || {})) {
      for (const [slot,choice] of Object.entries(kit.selection || {}))
        if (choice?.store===ref.store && choice.id===ref.id) selections.push([kit.selection,slot,choice]);
    }
    for (const [selection,slot] of selections) delete selection[slot];
    const result=inventory.extract(c,ref,count);
    if (!result.ok || count<row.count)
      for (const [selection,slot,choice] of selections) selection[slot]=choice;
    return result.ok ? result.payload : null;
  }
  function leave(actor,id,count,where,now,confirmed,bank) {
    const c=context(actor);
    if (!c || !positive(count) || !whole(now) || !token(where?.map) || !Number.isFinite(where.x) ||
        !Number.isFinite(where.y) || (where.map==='bank') !== bank) return false;
    const s=actor.carryStore == null ? blank(c) : state(c);
    if (!s || !whole(s.serial+2) || bank && !relief(actor)) return false;
    const matches=entries(actor).filter(row=>row.id === id);
    const [row]=matches;
    if (matches.length !== 1 || !row.droppable || count > row.count || (!bank && row.confirm && confirmed!==true)) return false;
    const until=bank ? null : now+row.minutes*60000;
    if (!bank && !whole(until)) return false;
    const pile=s.piles.find(p=>p?.map===where.map && p.x===where.x && p.y===where.y);
    if (pile && !Array.isArray(pile.items)) return false;
    const payload=extract(c,row,count);
    if (!payload) return false;
    actor.carryStore=s;
    const target=pile || {id:'pile-'+(++s.serial),map:where.map,x:where.x,y:where.y,items:[]};
    if (!pile) s.piles.push(target);
    target.items.push({id:'drop-'+(++s.serial),until,payload});
    prune(actor,now);
    return true;
  }
  function drop(actor,id,count,where,now,confirmed=false) {
    return leave(actor,id,count,where,now,confirmed,false);
  }
  function store(actor,id,count) {
    return leave(actor,id,count,{map:'bank',x:0,y:0},0,false,true);
  }
  function take(actor,pileId,entryId,count,now) {
    const c=context(actor), s=state(c);
    if (!s || !token(pileId) || !token(entryId) || !positive(count) || !whole(now)) return false;
    const p=s.piles.find(p=>p?.id===pileId);
    const i=Array.isArray(p?.items) && p.items.find(i=>i?.id===entryId);
    if (!i || !visible(c,p,i,now) || i.payload.count<count || !whole(s.serial+1)) return false;
    const {ref}=i.payload;
    if (extra(ref.store) ? !extraMove(c,ref,count) : !inventory.restore(c,i.payload,count).ok) return false;
    i.payload.count-=count;
    if (!i.payload.count) p.items.splice(p.items.indexOf(i),1);
    else i.id='drop-'+(++s.serial); // Invalidate the old quantity even on a partial take.
    prune(actor,now);
    return true;
  }

  return Object.freeze({normalMg,stopMg,capacity,project,projection,factor,entries,stats,drop,take,piles,prune,migrate,relief,store});
})();
if (typeof module !== 'undefined') module.exports = CarryLoad;
