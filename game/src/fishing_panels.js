/* Tackle Box content for the shared profession renderer. */
const FishingPanels = (() => {
  const escrow = text => String(text).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const image = (src,name) => src ? '<img alt="'+escrow(name)+'" src="'+escrow(src)+'">' : '';
  const key = ref => ref.store+':'+ref.id;
  const slotFor = row => row.ref.store==='tools'?'pole':row.ref.store==='supplies'?'lure':'bait';
  function gear(row,context,equippedPole) {
    const {ref,item,count}=row;
    const slot=slotFor(row);
    const facts=slot==='pole'?FishingTackle.describe(ref.id):slot==='lure'?FishingTackle.describeLure(FishingCatalog.tackle(ref.id)):null;
    const name=facts?.name || item?.name || context.baitName?.(ref) || ref.id;
    const src=context.gearImage?.(slot,ref.id);
    const equipped=slot==='pole' && equippedPole===key(ref);
    return {id:key(ref),name,count,iconHTML:image(src,name),description:facts?.details?.join(' · '),
      detailsHTML:equipped?'<span class="profession-equipped">Equipped</span>':'',
      actions:equipped?[]:[{id:'fishing-select-'+slot,label:'Equip '+slot,ref:key(ref)}]};
  }
  function getKitView(kitId,context) {
    if(kitId!=='fishing')return null;
    const {actor,worldId,sharedRefs,bookOwned,formatWeight}=context;
    const view=ProfessionInventory.view(actor,worldId,kitId,sharedRefs);
    const equippedPole=context.poleEquipped && view.selection?.pole ? key(view.selection.pole) : null;
    const choices=view.rows.filter(row=>['tools','supplies','farmGoods','food'].includes(row.ref.store));
    const catches=FishingRecords.stock(actor,worldId);
    const fish=catches.map(item=>{
      const species=FishingCatalog.get(item.id);
      const quote=FishingRecords.saleQuote(actor,worldId,item);
      return {id:item.catchId,name:species?.name || item.id,iconHTML:image(FishingCatalog.catchImage(item.id),species?.name || item.id),
        description:[formatWeight(item.massMg),item.consignment?'Consignment':null,item.charter?'Charter catch':null,
          quote?.net>0?quote.net+' gold at a fish counter':null].filter(Boolean).join(' · '),
        actions:[...(context.catchActions?.(item)||[]),
          ...(item.packedFor?[]:[{id:'fishing-release',label:'Release fish',ref:item.catchId}])]};
    });
    const setup=['pole','lure','bait'].map(slot=>{
      const selected=slot==='pole'&&!equippedPole?null:view.selection?.[slot];
      const row=selected&&choices.find(entry=>key(entry.ref)===key(selected));
      return {id:'active-'+slot,label:slot[0].toUpperCase()+slot.slice(1),items:row?[gear(row,context,equippedPole)]:[],
        emptyText:slot==='bait'?'Optional':'Choose '+slot};
    });
    return {id:kitId,tier:view.tier,hint:'Reid gives you a starter Tackle Box at the Tallyport nursery.',setup,
      tabs:[{id:'setup',label:'Tackle'},{id:'catch',label:'Catch'}],
      groups:[
        {id:'poles',label:'Poles',tabId:'setup',items:choices.filter(row=>slotFor(row)==='pole').map(row=>gear(row,context,equippedPole)),
          capacity:{used:view.used.tools,max:view.limits.tools}},
        {id:'lures',label:'Lures',tabId:'setup',items:choices.filter(row=>slotFor(row)==='lure').map(row=>gear(row,context,equippedPole)),
          capacity:{used:view.used.supplies,max:view.limits.supplies}},
        {id:'bait',label:'Bait',tabId:'setup',items:choices.filter(row=>slotFor(row)==='bait').map(row=>gear(row,context,equippedPole)),
          actions:[{id:'fishing-clear-bait',label:'Fish without bait'}]},
        {id:'catch',label:'Personal catches',tabId:'catch',items:fish,capacity:{used:fish.length,max:view.limits.catches}},
      ],
      actions:[
        ...(view.selection?.bait?[{id:'fishing-clear-bait',label:'Remove bait'}]:[]),
        ...(equippedPole&&context.previousWeapon?[{id:'fishing-return-weapon',label:'Return to combat weapon'}]:[]),
      ],
      book:{owned:!!bookOwned,price:100,seller:'Bookseller'}};
  }
  function handleAction(context,op,ref) {
    const {actor,worldId,sharedRefs}=context;
    if(context.blocked)return false;
    if(op==='fishing-release'){
      const item=FishingRecords.stock(actor,worldId).find(row=>row.catchId===ref);
      return !!item && !item.packedFor && !!FishingRecords.release(actor,worldId,ref);
    }
    if(op==='fishing-clear-bait')return ProfessionInventory.select(context,'fishing','bait',null).ok;
    const match=/^fishing-select-(pole|lure|bait)$/.exec(op);
    const row=match&&ProfessionInventory.view(actor,worldId,'fishing',sharedRefs).rows.find(row=>key(row.ref)===ref);
    return !!row && slotFor(row)===match[1] && ProfessionInventory.select(context,'fishing',match[1],row.ref).ok;
  }
  return Object.freeze({getKitView,handleAction});
})();
