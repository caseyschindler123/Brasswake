/* Field and taming views and custody adapters. Call mutations within the live save host. */
const FieldKits = (() => {
  const kits = {field:'hoe', taming:'crook'};
  const bookIds = {field:'plants', taming:'creatures'};
  const managed = key => /^(seed:|crop:|specimen:)/.test(key);
  const toolItem = (kitId, tool) => ({...tool, kitId, group:'tools'});
  const refKey = ref => JSON.stringify(ref);
  const change = (context, kind, fields) => {
    const quote = context.inventory.quote(context, {kind,...fields});
    return quote.ok && context.inventory.apply(context, quote).ok;
  };
  function grant(context, tool) {
    return change(context, 'grant', {kitId:context.kitId, tool:toolItem(context.kitId,tool)});
  }
  function foodRefs(context, key) {
    const {actor,worldId,inventory,stock,catalog} = context;
    const legacy = key.startsWith('crop:') ? {store:'farmGoods',id:key} :
      key === 'food:meat' ? {store:'meat',id:'meat'} : {store:'food',id:key.slice(5)};
    const row = inventory.resolve(context, legacy);
    const offers = row?.count ? [{...row, ref:row.ref||legacy, name:context.foodInfo(key).name}] : [];
    if (!stock || !catalog || !['food:fish','food:marshpike'].includes(key)) return offers;
    for (const item of stock(actor, worldId)) {
      const fish = catalog(item.id);
      if (!fish || fish.legendary || fish.band >= 3 || fish.use === 'Collector' ||
          item.pending || item.boatId || item.charter || item.consignment || item.packedFor ||
          context.pendingCatchId === item.catchId ||
          key === 'food:marshpike' && !['fish-marsh-pike','fish.marsh-pike'].includes(item.id)) continue;
      const ref = {store:'catch', id:item.catchId, owner:actor.uid, worldId};
      const resolved = inventory.resolve(context,ref);
      if (resolved && (!inventory.eligibleOffering || inventory.eligibleOffering(resolved))) {
        offers.push({ref:resolved.ref||ref,item,count:1,name:fish.name});
      }
    }
    return offers;
  }
  function consume(context, key, ref) {
    const row = foodRefs(context,key).find(offer => refKey(offer.ref) === refKey(ref));
    return Boolean(row && change(context,'consume',{ref:row.ref,count:1}));
  }
  function addHarvest(context, goods) {
    const rows = goods.filter(([,count]) => count > 0);
    const kit = context.inventory.view(context.actor,context.worldId,'field');
    const addedStacks = rows.filter(([id]) => !context.actor.farmGoods?.[id]).length;
    const units = Object.values(context.actor.farmGoods||{}).reduce((sum,count)=>sum+count,0);
    if (!kit.tier || units+rows.reduce((sum,[,count])=>sum+count,0)>100 ||
        addedStacks + Object.keys(context.actor.farmGoods||{}).filter(managed).length >
        kit.limits.supplies || rows.some(([id,count]) => context.inventory.capacity(context,
          {kitId:'field',group:'supplies'}, {id,kitId:'field',group:'supplies'}) < count)) return false;
    for (const [id,count] of rows) {
      if (!change(context,'add',{ref:{store:'farmGoods',id},item:{id,kitId:'field',group:'supplies'},count}))
        throw new Error('Field storage changed after checking the harvest.');
    }
    return true;
  }
  function getKitView(kitId, context) {
    if (!Object.hasOwn(kits,kitId)) return null;
    const {actor,worldId,farm,inventory,foodInfo,goodInfo,stable} = context;
    const view = inventory.view(actor,worldId,kitId);
    const tools = view.rows.filter(row => row.ref.store === 'tools').map(row => ({
      id:refKey(row.ref), name:row.item.name, count:row.count, icon:row.item.fieldTool ?? row.item.icon,
      action:{id:'field-select-tool',label:'Equip',ref:refKey(row.ref)}
    }));
    const selected = view.selection?.tool;
    const setup = tools.filter(row => selected && JSON.parse(row.id).id === selected.id);
    const supplies = kitId === 'field' ? Object.entries(actor.farmGoods||{}).filter(([key]) => managed(key))
      .map(([id,count]) => ({id,count,name:goodInfo(id)?.name||id,icon:context.goodIcon?.(id)})) :
      context.foodKeys.flatMap(key => foodRefs(context,key).map(row => ({
        id:key+':'+refKey(row.ref),name:row.name,count:row.count, icon:context.offeringIcon?.(row.ref,row.item),
        description:'Offering · '+foodInfo(key).name
      })));
    return {id:kitId,tier:view.tier,setup:{id:'active-tool',label:'Active tool',items:setup},
      groups:[{id:'tools',label:'Tools',items:tools},
        {id:'supplies',label:kitId==='field'?'Seeds and specimens':'Offerings',items:supplies,
          ...(kitId==='field'?{capacity:{used:supplies.length,max:view.limits.supplies}}:{})},
        ...(kitId==='taming'?[{id:'stable',label:stable.label,mode:'list',items:stable.animals}]:[])],
      actions:context.practiceAvailable&&kitId==='taming'?[{id:'field-cat-practice',label:'Practise with the Dock Cat'}]:[],
      book:{owned:!!farm.books?.[bookIds[kitId]],price:100,seller:'Field bookseller',
        ...(kitId==='taming'?{freeEntryId:'a11'}:{})}};
  }
  function action(kitId, context, op, ref) {
    if (!Object.hasOwn(kits,kitId)) return false;
    if (op==='field-cat-practice' && kitId==='taming') return context.practice();
    if (op!=='field-select-tool') return false;
    const rows = context.inventory.view(context.actor,context.worldId,kitId).rows;
    const row = rows.find(row => row.ref.store==='tools' && refKey(row.ref)===ref);
    return Boolean(row && context.inventory.select(context,kitId,'tool',row.ref).ok);
  }
  return {getKitView,action,grant,foodRefs,consume,addHarvest,refKey};
})();
if (typeof module !== 'undefined') module.exports = FieldKits;
