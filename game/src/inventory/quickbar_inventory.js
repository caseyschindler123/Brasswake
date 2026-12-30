/* Resolve native ownership every time. A binding contains no sellable or usable item. */
const QuickbarInventory = (() => {
  const ref = (kind,id) => ({kind,id});
  function fromBag(container,id,instance) {
    if (container === 'gear') return ref('weapon',instance ?? id);
    if (container === 'farm') return ref('item','farm/'+id);
    if (container === 'scroll' && id === 'study') return ref('item','gscr');
    if (container === 'supplies') return ref('item',id === 'bandages' ? id : id === 'tonic' ? 'tonics' : 'food/'+id);
    return null;
  }

  function weapon(item,book) {
    return item && !item.trophy && !item.advancement && !item.fieldTool && !item.fishingTool &&
      ((item.slot === 'weapon' && item.w) || book(item));
  }

  function resolve(actor,binding,c) {
    if (!binding) return null;
    const {kind,id} = binding;
    if (kind === 'weapon') {
      const item = actor.inv.find(candidate => candidate.id === id);
      if (!weapon(item,c.book)) return null;
      const book = c.book(item);
      return {binding, item, book, count:1, name:item.name, icon:c.gearIcon(item),
        active: actor.eq[item.slot] === item.id && (!book || !actor.eq.weapon)};
    }
    if (kind !== 'item' || typeof id !== 'string') return null;
    if (id === 'bandages' || id === 'tonics') {
      const tonic = id === 'tonics';
      const fallback = tonic ? 'draught' : 'bandage';
      return {binding,count:actor[id] || 0, name:tonic ? 'Potion' : 'Bandage',
        icon:c.supplyIcon?.(tonic ? 'tonic' : 'bandages',fallback) || fallback,
        action:tonic ? 'draught' : 'bandage', healing:true};
    }
    if (id === 'gscr') return {binding,count:actor.gscr || 0, name:'Study',icon:'scroll',op:'study'};
    const split = id.indexOf('/');
    const key = id.slice(split+1);
    switch (id.slice(0,split)) {
      case 'food': {
        if (!Object.hasOwn(c.food,key)) return null;
        const [name,healing,icon] = c.food[key];
        if (!(healing > 0)) return null;
        return {binding,op:'eat',key,name,healing,icon:c.supplyIcon?.(key,icon) || icon,count:c.foodCount(key)};
      }
      case 'farm': {
        const sample = c.sample(key);
        const crop = ['crop:oats','crop:carrot','crop:barley','crop:glassbell'].includes(key);
        const op = crop ? 'use' : sample?.use === 'Study XP' ? 'studyxp' : sample?.use === 'Vision' ? 'vision' : null;
        if (!op) return null;
        const name = sample?.name || c.crop(key);
        return {binding,op,key,name,icon:c.farmIcon(key),count:actor.farmGoods?.[key] || 0,
          healing:crop && key !== 'crop:glassbell', reason:sample && c.restriction(sample.key)};
      }
      case 'catch': {
        const item = c.stock().find(row => row.catchId === key);
        if (!item || item.packedFor || item.consignment || item.pending || item.boatId) return null;
        const contents = c.contents(item.id);
        if (!contents) return null;
        return {binding,op:'fish',key,name:c.fishName(item.id),icon:c.fishIcon(item.id) || 'fish',
          count:1,healing:contents.heal,note:c.fishNote(item)};
      }
    }
    return null;
  }

  function choices(actor,c) {
    const keys = ['bandages','tonics','gscr',...Object.keys(c.food).map(key => 'food/'+key),
      ...Object.keys(actor.farmGoods || {}).map(key => 'farm/'+key),
      ...c.stock().map(row => 'catch/'+row.catchId)];
    return [...actor.inv.map(item => ref('weapon',item.id)),...keys.map(id => ref('item',id))]
      .map(binding => resolve(actor,binding,c)).filter(option => option?.count > 0);
  }
  return Object.freeze({resolve,choices,fromBag,weapon});
})();
if (typeof module !== 'undefined' && module.exports) module.exports = QuickbarInventory;
