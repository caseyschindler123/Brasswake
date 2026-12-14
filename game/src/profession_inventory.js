/* Physical profession custody. Call mutations inside the active save transaction. */
const ProfessionInventory = (() => {
  const tiers = {
    fishing: [[1,2,10,0],[2,8,30,750],[4,15,60,5000]],
    field: [[1,4,0,0],[2,8,0,150],[3,16,0,750]],
    taming: [[1,3,0,0],[2,6,0,150],[3,12,0,750]],
    alchemy: [[1,4,0,0],[2,8,0,150],[4,12,0,750]],
    crafting: [[1,4,0,0],[2,8,0,150],[4,12,0,750]],
  };
  const books = {fishing:'fishing',plants:'field',creatures:'taming'};
  const maps = ['farmGoods','food','mats','scr'];
  const scalars = ['gold','tonics','meat','hide','bandages'];
  const slots = {fishing:['pole','lure','bait'],field:['tool'],taming:['tool','offering'],
    alchemy:['tool','ingredient'],crafting:['tool','material']};
  const fish = () => typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const journal = () => typeof FieldJournal === 'undefined' ? require('./field_journal') : FieldJournal;
  const own = (obj,key) => obj && Object.hasOwn(obj,key) ? obj[key] : undefined;
  const validId = id => typeof id === 'string' && id.length > 0 && id.length <= 200 &&
    !Object.hasOwn(Object.prototype,id);
  const whole = n => Number.isSafeInteger(n) && n >= 0;
  const positive = n => whole(n) && n > 0;
  const fail = reason => ({ok:false,reason});
  const state = (actor,worldId) => {
    const s = actor?.professionInventory;
    return s?.v === 1 && s.owner === actor.uid && s.worldId === worldId ? s : null;
  };
  function normalize(actor, worldId) {
    if (!actor?.uid || worldId == null) return null;
    const s = state(actor,worldId);
    if (s?.kits && s.tools && s.supplies && whole(s.revision) && whole(s.deathSerial)) return s;
    if (actor.professionInventory) return null;
    return actor.professionInventory = {v:1,owner:actor.uid,worldId,revision:0,deathSerial:0,kits:{},tools:{},supplies:{}};
  }
  const kit = (c,id) => own(state(c.actor,c.worldId)?.kits,id);
  const revision = c => state(c.actor,c.worldId)?.revision ?? 0;
  const bump = c => normalize(c.actor,c.worldId).revision++;
  const scoped = (c,store,id) => ({store,id,owner:c.actor.uid,worldId:c.worldId});
  const matches = (c,ref) => c.actor?.uid && c.worldId != null && validId(ref?.id) &&
    (ref.owner === undefined || ref.owner === c.actor.uid) &&
    (ref.worldId === undefined || ref.worldId === c.worldId);
  const stock = c => {
    const records = c.actor.fishingRecords;
    return records?.v === 1 && records.owner === c.actor.uid ?
      own(records.worlds,String(c.worldId))?.stock : undefined;
  };
  const carriedCatch = item => item && !item.boatId && !item.packedFor && !item.pending;
  const row = (c,store,id,count,item,kitId,group) =>
    ({ref:scoped(c,store,id),count,...(item && {item:structuredClone(item)}),kitId,group});
  function resolve(c,ref) {
    if (!matches(c,ref)) return null;
    const {actor} = c, {store,id} = ref;
    const s = state(actor,c.worldId);
    if (store === 'tools' || store === 'supplies') {
      const entry = own(s?.[store],id);
      return positive(entry?.count) ? row(c,store,id,entry.count,entry.item,entry.item.kitId,store) : null;
    }
    if (store === 'catch') {
      const item = own(stock(c),id);
      return carriedCatch(item) ? row(c,store,id,1,item,'fishing','catches') : null;
    }
    if (store === 'fieldLeaves') {
      const leaf = journal().leaf(id);
      return leaf && own(actor.fieldJournal?.leaves,id) === 0 ?
        row(c,store,id,1,{book:leaf.book,id,name:'Sealed field page'},books[leaf.book]) : null;
    }
    if (store === 'inv') {
      const item = actor.inv?.find(item => item.id === id);
      return item ? row(c,store,id,1,item) : null;
    }
    const count = maps.includes(store) ? own(actor[store],id) :
      scalars.includes(store) && id === store ? actor[store] : 0;
    return positive(count) ? row(c,store,id,count,null,
      store === 'farmGoods' ? 'field' : store === 'tonics' ? 'alchemy' : undefined,
      ['farmGoods','tonics'].includes(store) ? 'supplies' : undefined) : null;
  }
  function carriedRows(c) {
    const s = state(c.actor,c.worldId);
    const sources = {...Object.fromEntries(maps.map(store => [store,c.actor[store]])),
      tools:s?.tools,supplies:s?.supplies,catch:stock(c),fieldLeaves:c.actor.fieldJournal?.leaves};
    const rows = [];
    for (const [store,items] of Object.entries(sources))
      for (const id of Object.keys(items || {})) {
        const entry = resolve(c,{store,id});
        if (entry) rows.push(entry);
      }
    for (const store of scalars) {
      const entry = resolve(c,{store,id:store});
      if (entry) rows.push(entry);
    }
    return rows;
  }
  function view(actor,worldId,kitId,sharedRefs=[]) {
    const c = {actor,worldId};
    const owned = kit(c,kitId);
    const tier = owned?.tier ?? 0;
    const [tools,supplies,catches] = own(tiers,kitId)?.[tier-1] || [0,0,0];
    const limits = {tools,supplies,catches}, used = {tools:0,supplies:0,catches:0};
    const rows = carriedRows(c).filter(entry => entry.kitId === kitId);
    for (const entry of rows)
      if (entry.group && !entry.item?.consignment) used[entry.group]++;
    for (const ref of sharedRefs) {
      const entry = resolve(c,ref);
      if (entry && !rows.some(other => other.ref.store === ref.store && other.ref.id === ref.id)) rows.push(entry);
    }
    const selection = Object.fromEntries(Object.entries(owned?.selection || {}).filter(([,ref]) => resolve(c,ref)));
    return {kitId,tier,slots:[...(own(slots,kitId) || [])],limits,used,rows,selection:structuredClone(selection)};
  }
  function capacity(c,destination,item) {
    const {kitId,group} = destination;
    const model = view(c.actor,c.worldId,kitId);
    if (!Object.hasOwn(model.limits,group)) return 0;
    if (group === 'catches') {
      if (own(stock(c),item.id) && !item.fromHold) return 0;
      return item.consignment ? Number(model.rows.filter(r => r.item?.consignment).length < 24) :
        Number(model.used.catches < model.limits.catches);
    }
    const existing = resolve(c,item.ref || {store:group,id:item.id});
    if (group === 'tools') return Number(!existing && model.used.tools < model.limits.tools);
    if (!existing && model.used.supplies >= model.limits.supplies) return 0;
    return Number.MAX_SAFE_INTEGER - (existing?.count ?? 0);
  }
  function room(c,ref,item) {
    if (!matches(c,ref)) return 0;
    const {store,id} = ref, existing = resolve(c,ref);
    if (store === 'tools' || store === 'supplies') {
      if (item?.id !== id || item.group !== store || !own(tiers,item.kitId) ||
          existing && existing.kitId !== item.kitId) return 0;
      return capacity(c,{kitId:item.kitId,group:store},{id,ref});
    }
    if (store === 'inv') return Number(item?.id === id && !existing && (c.actor.inv?.length ?? 0) < 60);
    if (store === 'catch') return item?.catchId === id && carriedCatch(item) ?
      capacity(c,{kitId:'fishing',group:'catches'},{id,consignment:item.consignment}) : 0;
    if (store === 'fieldLeaves') return Number(!!journal().leaf(id) && own(c.actor.fieldJournal?.leaves,id) === undefined);
    const space = Number.MAX_SAFE_INTEGER - (existing?.count ?? 0);
    if (store === 'farmGoods') {
      const fieldRoom = kit(c,'field') ? capacity(c,{kitId:'field',group:'supplies'},{id,ref}) : space;
      return Math.max(0,Math.min(fieldRoom,100 - Object.values(c.actor.farmGoods || {}).reduce((a,b) => a+b,0)));
    }
    if (store === 'tonics' && kit(c,'alchemy')) return capacity(c,{kitId:'alchemy',group:'supplies'},{id,ref});
    return maps.includes(store) || scalars.includes(store) && id === store ? space : 0;
  }
  function moveCount(c,ref,delta,item) {
    const {actor} = c, {store,id} = ref;
    if (store === 'inv') {
      if (delta > 0) (actor.inv ||= []).push(structuredClone(item));
      else actor.inv.splice(actor.inv.findIndex(it => it.id === id),1);
    } else if (store === 'catch') {
      if (delta > 0) {
        actor.fishingRecords ||= {v:1,owner:actor.uid,worlds:{}};
        const local = actor.fishingRecords.worlds[String(c.worldId)] ||= {sequence:0,tallies:{},stock:{},sightings:{},gear:{},claimedGear:{}};
        local.stock[id] = structuredClone(item);
        const serial = Number(id.match(/^catch-(\d+)$/)?.[1]);
        if (positive(serial)) local.sequence = Math.max(local.sequence,serial);
      } else delete stock(c)[id];
    } else if (store === 'fieldLeaves') {
      if (delta > 0) journal().collectLeaf(actor,id);
      else delete actor.fieldJournal.leaves[id];
    } else if (store === 'tools' || store === 'supplies') {
      const table = normalize(actor,c.worldId)[store];
      const next = (own(table,id)?.count ?? 0) + delta;
      if (!next) delete table[id];
      else if (own(table,id)) table[id].count = next;
      else table[id] = {item:structuredClone(item),count:next};
    } else if (scalars.includes(store)) {
      actor[store] = (actor[store] ?? 0) + delta;
    } else {
      const table = actor[store] ||= {};
      const next = (own(table,id) ?? 0) + delta;
      if (next) table[id] = next;
      else delete table[id];
    }
  }
  function grantItems(intent) {
    const {kitId} = intent;
    if (kitId === 'fishing') return [
      {id:'starter-pole',kitId,group:'tools',name:'Starter pole'},
      {id:'plain',kitId,group:'supplies',name:'Plain lure'},
      {id:'spinner-basic',kitId,group:'supplies',name:'Basic spinner'},
    ];
    const tool = intent.tool;
    return validId(tool?.id) && tool.kitId === kitId && tool.group === 'tools' ? [tool] : null;
  }
  function quote(c,intent) {
    if (!c.actor?.uid || c.worldId == null || c.blocked ||
        c.actor.professionInventory && !state(c.actor,c.worldId)) return fail('context');
    const {kind,kitId,ref,item,count,tier,bookId,unitPrice} = intent || {};
    let cost = 0;
    if (kind === 'grant') {
      if (!own(tiers,kitId) || kit(c,kitId) || !grantItems(intent)) return fail('grant');
      if (grantItems(intent).some(it => resolve(c,{store:it.group,id:it.id}))) return fail('duplicate');
    } else if (kind === 'upgrade') {
      const current = kit(c,kitId)?.tier;
      if (!current || tier !== current+1 || !own(tiers,kitId)?.[tier-1]) return fail('tier');
      cost = tiers[kitId][tier-1][3];
    } else if (kind === 'book') {
      if (!own(books,bookId) || !c.farm || own(c.farm.books,bookId)) return fail('book');
      cost = 100;
    } else if (['consume','buy','add'].includes(kind)) {
      if (!positive(count) || !matches(c,ref)) return fail('quantity');
      if (['gold','fieldLeaves'].includes(ref.store)) return fail('source');
      const current = resolve(c,ref);
      if (kind === 'consume') {
        if (!current || count > current.count) return fail('quantity');
        if (ref.store === 'inv' && Object.values(c.actor.eq || {}).includes(ref.id)) return fail('equipped');
      } else if (count > room(c,ref,item)) return fail('capacity');
      if (kind === 'buy') {
        if (!whole(unitPrice) || !whole(unitPrice*count)) return fail('price');
        cost = unitPrice*count;
      }
    } else return fail('intent');
    if (cost && (!whole(c.actor.gold) || c.actor.gold < cost)) return fail('funds');
    return {ok:true,owner:c.actor.uid,worldId:c.worldId,revision:revision(c),intent:structuredClone(intent),cost};
  }
  function apply(c,preview) {
    if (preview?.ok === false) return preview;
    if (!preview?.ok || preview.owner !== c.actor?.uid || preview.worldId !== c.worldId ||
        preview.revision !== revision(c)) return fail('stale');
    const fresh = quote(c,preview.intent);
    if (!fresh.ok) return fresh;
    if (fresh.cost !== preview.cost) return fail('price');
    const {kind,kitId,ref,item,count,tier,bookId} = fresh.intent;
    if (kind === 'grant') {
      normalize(c.actor,c.worldId).kits[kitId] = {tier:1,selection:{}};
      for (const entry of grantItems(fresh.intent)) moveCount(c,scoped(c,entry.group,entry.id),1,entry);
    } else if (kind === 'upgrade') kit(c,kitId).tier = tier;
    else if (kind === 'book') (c.farm.books ||= {})[bookId] = true;
    else moveCount(c,ref,kind === 'consume' ? -count : count,item);
    if (fresh.cost) c.actor.gold -= fresh.cost;
    reconcile(c);
    bump(c);
    return {ok:true,cost:fresh.cost};
  }
  function eligibleOffering(entry) {
    if (entry?.ref.store !== 'catch') return !!entry;
    const item = entry.item;
    const species = fish().get(item.id);
    return !!species && species.value !== 'legendary' && !item.charter && !item.consignment && !item.collector;
  }
  function select(c,kitId,slot,ref) {
    const owned = kit(c,kitId);
    if (!owned || c.blocked || !own(slots,kitId)?.includes(slot)) return fail('selection');
    const entry = ref && resolve(c,ref);
    const tool = slot === 'pole' || slot === 'tool';
    if (ref && (!entry || (tool ? entry.group !== 'tools' || entry.kitId !== kitId :
      entry.group === 'tools' || slot === 'lure' && (entry.kitId !== kitId || entry.group !== 'supplies')) ||
      (slot === 'offering' && !eligibleOffering(entry)) || c.canSelect?.(kitId,slot,entry) === false)) return fail('selection');
    if (ref) owned.selection[slot] = entry.ref;
    else delete owned.selection[slot];
    bump(c);
    return {ok:true};
  }
  function reconcile(c) {
    let changed = false;
    for (const owned of Object.values(state(c.actor,c.worldId)?.kits || {}))
      for (const [slot,ref] of Object.entries(owned.selection || {}))
        if (!resolve(c,ref)) { delete owned.selection[slot]; changed = true; }
    if (changed) bump(c);
    return changed;
  }
  function rememberWeapon(c,id) {
    if (id !== null && !resolve(c,{store:'inv',id})) return fail('weapon');
    normalize(c.actor,c.worldId).previousWeapon = id;
    return {ok:true};
  }
  function previousWeapon(c) {
    const id = state(c.actor,c.worldId)?.previousWeapon;
    return resolve(c,{store:'inv',id})?.item ?? null;
  }
  function receivePage(c,{code}={}) {
    if (!room(c,scoped(c,'fieldLeaves',code))) return fail('page');
    moveCount(c,scoped(c,'fieldLeaves',code),1);
    bump(c);
    return {ok:true};
  }
  function bindPage(c,kitId,pageRef) {
    const page = pageRef?.store === 'fieldLeaves' && resolve(c,pageRef);
    if (!page || c.blocked || page.kitId !== kitId || !kit(c,kitId) ||
        !own(c.farm?.books,page.item.book)) return fail('book');
    if (c.acceptBook?.(c.actor,pageRef.id) === false) return fail('known');
    if (!(c.readLeaf || journal().readLeaf)(c.actor,pageRef.id)) return fail('page');
    bump(c);
    return {ok:true};
  }
  function dropCarried(c,body) {
    const s = normalize(c.actor,c.worldId);
    if (!s || !body || body.profession) return fail('body');
    const pending = c.pendingCatch;
    let claim;
    if (pending) {
      const id = pending.item?.catchId;
      const stored = validId(id) && own(stock(c),id);
      if (!validId(id) || stored && !stored.pending || pending.item.boatId || pending.item.packedFor ||
          typeof pending.clear !== 'function' || pending.clear() !== true) return fail('pending');
      claim = {...(stored || pending.item)};
      delete claim.pending;
      if (stored) delete stock(c)[id];
    }
    const rows = carriedRows(c);
    for (const entry of rows) moveCount(c,entry.ref,-entry.count);
    if (claim) rows.push(row(c,'catch',claim.catchId,1,claim,'fishing','catches'));
    for (const item of body.loot?.items || []) rows.push(row(c,'inv',item.id,1,item));
    if (body.loot) body.loot.items = [];
    reconcile(c);
    bump(c);
    return body.profession = {ok:true,id:++s.deathSerial,owner:c.actor.uid,worldId:c.worldId,
      entries:rows.map((entry,index) => ({...entry,id:index+1}))};
  }
  function recover(c,{body,bodyId,entryId,count}={}) {
    const remains = body?.profession;
    if (body !== c.actor.remains || !remains || remains.id !== bodyId ||
        remains.owner !== c.actor.uid || remains.worldId !== c.worldId ||
        (!whole(body.until) || body.until <= (c.now ?? Date.now()))) return fail('body');
    const entry = remains.entries.find(entry => entry.id === entryId);
    if (!entry || count !== undefined && (!positive(count) || count > entry.count)) return fail('quantity');
    const taken = Math.min(count ?? entry.count,room(c,entry.ref,entry.item));
    if (!taken) return fail('capacity');
    moveCount(c,entry.ref,taken,entry.item);
    if (entry.ref.store === 'inv') {
      const gear = c.actor.inv.find(item => item.id === entry.ref.id);
      const slot = gear.was;
      delete gear.was;
      if (slot && slot === gear.slot && !(c.actor.eq ||= {})[slot]) c.actor.eq[slot] = gear.id;
    }
    entry.count -= taken;
    if (!entry.count) remains.entries.splice(remains.entries.indexOf(entry),1);
    bump(c);
    return {ok:true,taken,left:entry.count,entry:structuredClone(entry)};
  }
  return Object.freeze({normalize,view,resolve,capacity,quote,apply,select,reconcile,rememberWeapon,
    previousWeapon,eligibleOffering,receivePage,bindPage,dropCarried,recover});
})();
if (typeof module !== 'undefined') module.exports = ProfessionInventory;
