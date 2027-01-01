/* Physical profession custody. Call mutations inside the active save transaction. */
const ProfessionInventory = (() => {
  const tiers = {
    fishing: [[1,2,10,0],[2,8,30,750],[4,15,60,5000]],
    field: [[1,4,0,0],[2,8,0,150],[3,16,0,750]],
    taming: [[1,3,0,0],[2,6,0,150],[3,12,0,750]],
    alchemy: [[1,4,0,0],[2,8,0,150],[4,12,0,750]],
    crafting: [[1,4,0,0],[2,8,0,150],[4,12,0,750]],
  };
  // A shared shortcut is never a second storage location. Explicit unpacking
  // leaves a stack loose until the player packs it again.
  const allowances = {fishing:[20,50,100],field:[3,6,12],taming:[2,4,6],alchemy:[2,4,6],crafting:[6,12,20]};
  const allowance = (id,tier) => own(allowances,id)?.[tier-1] || 0;
  const bagKey = (container,id) => JSON.stringify(['items',container,String(id)]);
  function kitForBag(actor,container,id) {
    const key=String(id),marked=own(actor.bagPacked,bagKey(container,key));
    const normal=container==='farm'?'field':container!=='supplies'?undefined:
      ['hides','sigils'].includes(key)||/^[1-8]$/.test(key)?'crafting':
      key==='meat'?'taming':['tonic','bandages'].includes(key)?'alchemy':undefined;
    if(marked==='loose')return;
    const target=marked===normal || container==='farm' && (marked==='alchemy' && key.startsWith('specimen:') ||
      marked==='fishing' && key.startsWith('specimen:')) ||
      container==='supplies' && marked==='taming' && !normal && positive(own(actor.food,key)) ? marked : normal;
    const owned=own(actor.professionInventory?.kits,target);
    if(owned && !owned.banked && allowance(target,owned.tier))return target;
  }
  function bagLocation(ref) {
    const {store,id}=ref;
    if(store==='farmGoods')return ['farm',id];
    if(store==='mats')return ['supplies',id==='hide'?'hides':id==='sigil'?'sigils':id];
    if(['tonics','meat','bandages','hide','food'].includes(store))
      return ['supplies',store==='tonics'?'tonic':store==='hide'?'hides':id];
  }
  function location(actor,entry) {
    const pos=bagLocation(entry.ref);
    if(pos)entry.kitId=kitForBag(actor,...pos);
    return entry;
  }
  const books = {fishing:'fishing',plants:'field',creatures:'taming'};
  const maps = ['farmGoods','food','mats','scr'];
  const scalars = ['gold','tonics','meat','hide','bandages'];
  const slots = {fishing:['pole','lure','bait'],field:['tool'],taming:['tool','offering'],
    alchemy:['tool','ingredient'],crafting:['tool','material']};
  const fish = () => typeof FishingCatalog === 'undefined' ? require('./fishing_catalog') : FishingCatalog;
  const charts = () => typeof Cartography === 'undefined' ? require('./cartography') : Cartography;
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
    return rows.map(entry=>location(c.actor,entry));
  }
  function view(actor,worldId,kitId,sharedRefs=[]) {
    const c = {actor,worldId};
    const owned = kit(c,kitId);
    const tier = owned?.banked ? 0 : owned?.tier ?? 0;
    const [tools,rigs] = own(tiers,kitId)?.[tier-1] || [0,0];
    const supplies=kitId==='fishing'?rigs:tier?Number.MAX_SAFE_INTEGER:0;
    const catches=kitId==='fishing' && tier?Number.MAX_SAFE_INTEGER:0;
    const limits = {tools,supplies,catches}, used = {tools:0,supplies:0,catches:0};
    const rows = carriedRows(c).filter(entry => entry.kitId === kitId);
    for (const entry of rows)
      if (entry.group && !entry.item?.consignment && !(kitId==='fishing' && entry.ref.store==='farmGoods')) used[entry.group]++;
    for (const ref of sharedRefs) {
      const entry = resolve(c,ref);
      if (entry && !rows.some(other => other.ref.store === ref.store && other.ref.id === ref.id)) rows.push(entry);
    }
    const selection = Object.fromEntries(Object.entries(owned?.selection || {}).filter(([,ref]) => resolve(c,ref)));
    return {kitId,tier,allowanceLb:allowance(kitId,tier),banked:owned?.banked === true,slots:[...(own(slots,kitId) || [])],limits,used,rows,selection:structuredClone(selection)};
  }
  function capacity(c,destination,item) {
    const {kitId,group} = destination;
    if (!own(tiers,kitId) || !kit(c,kitId) || packed(c,kitId)) return 0;
    if(group==='catches' && kitId==='fishing' && !item.consignment)
      return Number(!own(stock(c),item.id) || !!item.fromHold);
    if(group==='supplies' && kitId!=='fishing'){
      const entry=resolve(c,item.ref || {store:group,id:item.id});
      return Number.MAX_SAFE_INTEGER-(entry?.count||0);
    }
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
    if (store === 'inv') return Number(item?.id === id && !existing);
    if (store === 'catch') return item?.catchId === id && carriedCatch(item) && !packed(c,'fishing') ?
      capacity(c,{kitId:'fishing',group:'catches'},{id,consignment:item.consignment}) : 0;
    if (store === 'fieldLeaves') return Number(!!journal().leaf(id) && own(c.actor.fieldJournal?.leaves,id) === undefined);
    const space = Number.MAX_SAFE_INTEGER - (existing?.count ?? 0);
    if (store === 'farmGoods') {
      const fieldRoom = kit(c,'field') && !packed(c,'field') ? capacity(c,{kitId:'field',group:'supplies'},{id,ref}) : space;
      return Math.min(fieldRoom,space);
    }
    if (store === 'tonics' && kit(c,'alchemy') && !packed(c,'alchemy')) return capacity(c,{kitId:'alchemy',group:'supplies'},{id,ref});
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
  // This projection is independent of death drops and never changes the supplied actor.
  const bankMaps = ['dyes','houseGoods'];
  const bankScalars = ['hints','runes','blessd','gscr','prepared'];
  const packed = (c,id) => kit(c,id)?.banked === true;
  const bankScope = c => c?.actor?.uid && c.worldId != null &&
    (!c.actor.professionInventory || state(c.actor,c.worldId));
  const sameRef = (a,b) => a?.store === b.store && a.id === b.id;
  const scrollKey = item => JSON.stringify(item);

  function listCarried(c) {
    if (!bankScope(c)) return [];
    const {actor} = c;
    const rows = carriedRows(c);
    for (const item of actor.inv || [])
      if (validId(item?.id)) rows.push(row(c,'inv',item.id,1,item));
    for (const store of bankMaps)
      for (const [id,count] of Object.entries(actor[store] || {}))
        if (validId(id) && positive(count)) rows.push(row(c,store,id,count));
    for (const store of bankScalars)
      if (positive(actor[store])) rows.push(row(c,store,store,actor[store]));
    for (const item of actor.deeds || [])
      if (validId(item?.uid)) rows.push(row(c,'deeds',item.uid,1,item));
    const scrolls = new Map();
    for (const item of actor.pscr || []) {
      if (!item || typeof item.id !== 'string' || !positive(item.cap)) continue;
      const id = scrollKey(item);
      if (!validId(id)) continue;
      const existing = scrolls.get(id);
      if (existing) existing.count++;
      else scrolls.set(id,row(c,'pscr',id,1,item));
    }
    rows.push(...scrolls.values());
    if (actor.fishingRod?.id === 'starter-rod' && !actor.fishingRod.banked && !kit(c,'fishing'))
      rows.push(row(c,'fishingRod','starter-rod',1,{...actor.fishingRod,name:'Starter fishing rod',ic:'rod'}));
    for (const id of Object.keys(actor.cartography?.maps || {}))
      if (charts().hasMap(actor.cartography,Number(id)))
        rows.push(row(c,'regionalMap',id,1,{id,ic:'map2'}));
    const atlas = c.world?.atlas;
    if (atlas?.owned === true && !atlas.homeId && !atlas.bankedBy && !atlas.bankEntry) {
      const entry = row(c,'atlas','grand-atlas',1,{id:'grand-atlas',name:'Grand Atlas',ic:'map2'});
      delete entry.ref.owner;
      rows.push(entry);
    }
    for (const [id,value] of Object.entries(state(actor,c.worldId)?.kits || {}))
      if (own(tiers,id)?.[value.tier-1] && !value.banked)
        rows.push(row(c,'kits',id,1,{id,tier:value.tier},id));
    const selections = Object.entries(state(actor,c.worldId)?.kits || {}).flatMap(([kitId,owned]) =>
      Object.entries(owned.selection || {}).map(([slot,ref]) => ({kitId,slot,ref})));
    return rows.map(entry => {
      const {ref} = entry;
      const equipId = ref.store === 'inv' || ref.store === 'fishingRod' ? ref.id :
        ref.store === 'tools' && entry.kitId === 'fishing' &&
          sameRef(kit(c,'fishing')?.selection?.pole,ref) ? 'starter-rod' : undefined;
      const restricted=ref.store==='catch'&&(entry.item.packedFor || entry.item.charter);
      if(restricted)entry.reason=entry.item.charter?'Complete the charter first.':'This catch is reserved for an order.';
      const equippedSlot = equipId && Object.keys(actor.eq || {}).find(slot => actor.eq[slot] === equipId);
      const assignments = selections.filter(selection => sameRef(selection.ref,ref) ||
        ref.store === 'kits' && (selection.kitId === ref.id ||
          rows.some(row => row.kitId === ref.id && sameRef(row.ref,selection.ref))));
      return {...entry,equippedSlot, ...(assignments.length && {assigned:true,assignments:structuredClone(assignments)})};
    });
  }

  function bankMove(c,entry,delta) {
    const {actor} = c, {ref,item} = entry, {store,id} = ref;
    if (store === 'pscr') {
      const scrolls = actor.pscr ||= [];
      if (delta > 0) for (let i = 0; i < delta; i++) scrolls.push(structuredClone(item));
      else for (let i = 0; i < -delta; i++) scrolls.splice(scrolls.findIndex(value => scrollKey(value) === id),1);
    } else if (store === 'deeds') {
      const deeds = actor.deeds ||= [];
      if (delta > 0) deeds.push(structuredClone(item));
      else deeds.splice(deeds.findIndex(value => value.uid === id),1);
    } else if (store === 'fieldLeaves') {
      actor.fieldJournal.leaves[id] = delta > 0 ? 0 : 2;
    } else if (store === 'fishingRod') {
      if (delta > 0) delete actor.fishingRod.banked;
      else actor.fishingRod.banked = true;
    } else if (store === 'regionalMap') {
      if (delta > 0) delete actor.cartography.bankedMaps[id];
      else (actor.cartography.bankedMaps ||= {})[id] = true;
    } else if (store === 'atlas') {
      if (delta > 0) delete c.world.atlas.bankedBy;
      else c.world.atlas.bankedBy = actor.uid;
    } else if (bankScalars.includes(store)) {
      actor[store] = (actor[store] ?? 0) + delta;
    } else moveCount(c,ref,delta,item);
  }

  function extract(c,ref,count) {
    if (!bankScope(c) || !matches(c,ref)) return fail('context');
    if (!positive(count)) return fail('quantity');
    const rows = listCarried(c);
    const entry = rows.find(entry => sameRef(entry.ref,ref));
    if (!entry || count > entry.count) return fail('quantity');
    if (entry.reason) return fail('reserved');
    if (entry.equippedSlot || entry.assigned) return fail(entry.equippedSlot ? 'equipped' : 'assigned');
    const payload = {ref:entry.ref,item:entry.item,count};
    if (ref.store === 'kits') {
      const contents = rows.filter(row => row.kitId === ref.id && row.ref.store !== 'kits');
      if (contents.some(row=>row.reason))return fail('reserved');
      if (contents.some(row => row.equippedSlot)) return fail('equipped');
      for (const row of contents) bankMove(c,row,-row.count);
      kit(c,ref.id).banked = true;
      payload.contents = contents.map(({ref,item,count}) => ({ref,item,count}));
      payload.bankSlots = 1 + contents.length;
    } else bankMove(c,entry,-count);
    if (state(c.actor,c.worldId)) bump(c);
    return {ok:true,payload};
  }

  function restoreRoom(c,ref,item) {
    const {actor} = c, {store,id} = ref;
    if (store === 'pscr') return item && scrollKey(item) === id ? Number.MAX_SAFE_INTEGER : 0;
    if (store === 'deeds') return Number(item?.uid === id && !actor.deeds?.some(deed => deed.uid === id));
    if (store === 'fieldLeaves') return Number(!!journal().leaf(id) && own(actor.fieldJournal?.leaves,id) === 2);
    if (store === 'fishingRod') return Number(id === 'starter-rod' && actor.fishingRod?.id === id &&
      actor.fishingRod.banked === true && !kit(c,'fishing'));
    if (store === 'regionalMap') return Number(charts().ownsMap(actor.cartography,Number(id)) &&
      own(actor.cartography.bankedMaps,id) === true);
    if (store === 'atlas') return Number(id === 'grand-atlas' && c.world?.atlas?.owned === true &&
      !c.world.atlas.homeId && typeof c.world.atlas.bankedBy === 'string' && !!c.world.atlas.bankedBy);
    if (bankMaps.includes(store) || bankScalars.includes(store) && id === store)
      return Number.MAX_SAFE_INTEGER - (bankMaps.includes(store) ? own(actor[store],id) ?? 0 : actor[store] ?? 0);
    if (store === 'catch') {
      if (packed(c,'fishing') || actor.fishingRecords &&
          (actor.fishingRecords.v !== 1 || actor.fishingRecords.owner !== actor.uid)) return 0;
      if (!kit(c,'fishing') && !item?.consignment) {
        const catches = Object.values(stock(c) || {}).filter(fish => carriedCatch(fish) && !fish.consignment);
        return Number(item?.catchId === id && carriedCatch(item) && !own(stock(c),id) && catches.length < 10);
      }
    }
    if (['tools','supplies'].includes(store)) {
      if (packed(c,item?.kitId)) return 0;
      const existing = resolve(c,ref);
      if (existing && JSON.stringify(existing.item) !== JSON.stringify(item)) return 0;
    }
    return room(c,ref,item);
  }

  function restore(c,payload,count) {
    const {ref,item,contents} = payload || {};
    if (!bankScope(c) || !matches(c,ref) || ref.worldId !== c.worldId ||
        (ref.store === 'atlas' ? ref.owner !== undefined : ref.owner !== c.actor.uid)) return fail('context');
    if (!positive(count) || !positive(payload.count) || count > payload.count) return fail('quantity');
    if (ref.store === 'kits') {
      if (count !== 1 || !packed(c,ref.id) || item?.tier !== kit(c,ref.id).tier ||
          !Array.isArray(contents) || contents.some(entry => !['tools','supplies','farmGoods','tonics','catch','fieldLeaves','food','meat','mats','bandages','hide']
            .includes(entry?.ref?.store))) return fail('kit');
      const draft = {...c,actor:structuredClone(c.actor)};
      delete kit(draft,ref.id).banked;
      for (const entry of contents) {
        const pos=bagLocation(entry.ref);
        if(pos) (draft.actor.bagPacked ||= {})[bagKey(...pos)]=ref.id;
        const result = restore(draft,entry,entry.count);
        if (!result.ok) return result;
      }
      const model = view(draft.actor,draft.worldId,ref.id);
      if (Object.keys(model.used).some(group => model.used[group] > model.limits[group])) return fail('capacity');
      Object.assign(c.actor,draft.actor);
    } else {
      if (count > restoreRoom(c,ref,item)) return fail('capacity');
      bankMove(c,payload,count);
    }
    if (state(c.actor,c.worldId)) bump(c);
    return {ok:true};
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
    const {kind,kitId,ref,item,count,tier,unitPrice} = intent || {};
    let cost = 0;
    if (kind === 'grant') {
      if (!own(tiers,kitId) || kit(c,kitId) || !grantItems(intent) ||
          kitId === 'fishing' && c.actor.fishingRod?.banked) return fail('grant');
      if (grantItems(intent).some(it => resolve(c,{store:it.group,id:it.id}))) return fail('duplicate');
    } else if (kind === 'upgrade') {
      const current = packed(c,kitId) ? 0 : kit(c,kitId)?.tier;
      if (!current || tier !== current+1 || !own(tiers,kitId)?.[tier-1]) return fail('tier');
      cost = tiers[kitId][tier-1][3];
    } else if (kind === 'research') {
      const code = ref?.id;
      const page = journal().leaf(code);
      if (!page || ref.store !== 'fieldLeaves' || books[page.book] !== kitId ||
          !journal().research(intent.region,intent.day).some(row=>row.code===code) ||
          !kit(c,kitId) || packed(c,kitId) || !room(c,ref) ||
          journal().page(c.actor,page.book,page.id).status !== 'unrecorded') return fail('page');
      cost = journal().price;
    } else if (['consume','buy','add'].includes(kind)) {
      if (!positive(count) || !matches(c,ref)) return fail('quantity');
      if (['gold','fieldLeaves'].includes(ref.store)) return fail('source');
      const current = resolve(c,ref);
      if (kind === 'consume') {
        if (!current || count > current.count) return fail('quantity');
        if (ref.store === 'inv' && current.item?.starterOwner) return fail('bound');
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
    const {kind,kitId,ref,item,count,tier} = fresh.intent;
    if (kind === 'grant') {
      normalize(c.actor,c.worldId).kits[kitId] = {tier:1,selection:{}};
      for (const entry of grantItems(fresh.intent)) moveCount(c,scoped(c,entry.group,entry.id),1,entry);
    } else if (kind === 'upgrade') kit(c,kitId).tier = tier;
    else if (kind === 'research') moveCount(c,ref,1);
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
    if (!owned || owned.banked || c.blocked || !own(slots,kitId)?.includes(slot)) return fail('selection');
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
    if (!page || c.blocked || page.kitId !== kitId || !kit(c,kitId) || packed(c,kitId)) return fail('book');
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
      delete gear.was;
    }
    entry.count -= taken;
    if (!entry.count) remains.entries.splice(remains.entries.indexOf(entry),1);
    bump(c);
    return {ok:true,taken,left:entry.count,entry:structuredClone(entry)};
  }
  return Object.freeze({normalize,view,resolve,capacity,room,kitForBag,bagLocation,allowance,quote,apply,select,reconcile,rememberWeapon,
    previousWeapon,eligibleOffering,receivePage,bindPage,dropCarried,recover,listCarried,extract,restore});
})();
if (typeof module !== 'undefined') module.exports = ProfessionInventory;
