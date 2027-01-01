/* Purchase and charter offers using the current dock and available berths. */
const MenuActivityBoats = (() => {
  const Boats = typeof module !== 'undefined' && module.exports ? require('./personal_boats') : PersonalBoats;
  const Charters = typeof module !== 'undefined' && module.exports ? require('./boat_charters') : BoatCharters;
  const cargoActions = [
    { id: 'boats.cargoInspect', label: 'Inspect cargo', role: 'secondary', command: 'boats.cargoInspect', destination: 'boats.cargo.item' },
    { id: 'boats.pending', label: 'Review waiting catch', role: 'primary', command: 'boats.pending', destination: 'fishing.pending' },
    { id: 'boats.charterWaypoint', label: 'Set return waypoint', role: 'secondary', command: 'boats.charterWaypoint' },
    { id: 'boats.returnCharter', label: 'Return skiff', role: 'primary', command: 'boats.returnCharter' }
  ];
  const cargoTab = { id: 'boats.cargoTab', label: 'Cargo source', role: 'section', command: 'boats.cargoTab' };

  const pages = [
    { id:'boats.fleet', title:'Boats', family:'inventory', entryPoints:['character.command'],
      states:['empty','ready','aboard'], fixtures:['boats.fleet'],
      actions:[{id:'boats.select',label:'Review boat',role:'secondary',command:'boats.select',destination:'boats.vessel'}] },
    { id:'boats.vessel', title:'Boat', family:'inventory', entryPoints:['boats.select'],
      states:['ready','blocked'], fixtures:['boats.vessel'],
      actions:[{id:'boats.embark',label:'Launch',role:'primary',command:'boats.embark'},
        {id:'boats.openHold',label:'Open hold',role:'secondary',command:'boats.openHold'}] },
    { id: 'boats.shipCrate', title: 'Cargo', family: 'fieldGuide', entryPoints: ['shipcargo'],
      states: ['lashed'], fixtures: ['boats.shipCrate'], actions: [] },
    { id: 'boats.cargo', title: 'Boat hold', family: 'inventory', entryPoints: ['boathold'],
      states: ['ready', 'empty', 'full'], fixtures: ['boats.cargo.docked'],
      sections: [{ id: 'hold', label: 'Hold', actionId: cargoTab.id }, { id: 'load', label: 'Bag', actionId: cargoTab.id }],
      actions: [cargoTab, ...cargoActions] },
    { id: 'boats.hold', title: 'Boat hold', family: 'inventory', entryPoints: ['boathold'],
      states: ['ready', 'empty', 'pending', 'chartered'], fixtures: ['boats.cargo.aboard', 'boats.cargo.charter'],
      actions: cargoActions },
    { id: 'boats.cargo.item', title: 'Cargo item', family: 'inventory', workspace: true,
      entryPoints: ['boats.cargoInspect'], states: ['ready', 'unavailable'], fixtures: ['boats.cargo.quantity'],
      actions: [{ id: 'boats.cargoCommit', label: 'Move cargo', role: 'primary', command: 'boats.cargoCommit' },
        {id:'boats.cargoBank',label:'Sell to bank',role:'secondary',command:'boats.cargoBank'}] },
    { id: 'boats.seller', title: 'Boat seller', family: 'merchant', entryPoints: ['boatseller'],
      states: ['ready', 'no-berth', 'unaffordable'], fixtures: ['boats.seller'],
      actions: [
        { id: 'boats.reviewHull', label: 'Boat details', role: 'secondary', command: 'boats.reviewHull', destination:'boats.offer' },
        { id: 'boats.reviewCharter', label: 'Skiff rental', role: 'secondary', command: 'boats.reviewCharter', destination: 'boats.charter' }
      ] },
    { id:'boats.offer', title:'Boat details', family:'merchant', workspace:true, entryPoints:['boats.reviewHull'],
      states:['ready','no-berth','unaffordable'], fixtures:['boats.offer'],
      actions:[{id:'boats.buy',label:'Buy boat',role:'primary',command:'boats.buy'}] },
    { id: 'boats.charter', title: 'Rent a skiff', family: 'merchant', entryPoints: ['boats.reviewCharter'],
      states: ['ready', 'no-berth', 'unaffordable'], fixtures: ['boats.charter'],
      actions: [{ id: 'boats.startCharter', label: 'Charter', role: 'primary', command: 'boats.startCharter' }] }
  ];

  function readOffer(pageId, { dock, hull, gold, payment, charterOffered, charterCompleted, countBerths, formatWeight }) {
    if (!dock) return null;
    const contextId = String(dock.id);
    const reason = (hull, price, fundsReason, funds=gold) => !countBerths(hull) ? 'No berth is free for this boat.'
      : funds < price ? fundsReason : undefined;
    const balance = { amount: gold, label: 'Purse' };
    if (pageId === 'boats.charter') {
      if (charterCompleted) return { contextId, balance };
      if (!charterOffered) return null;
      return { contextId, balance,
        details: 'Use the skiff for ' + Charters.limit + ' casts. Keep the proceeds and return the empty skiff to this pier.',
        actions: [{ id: 'boats.startCharter', revision: Charters.fee, target: Boats.hull,
          reason: reason(Boats.hull, Charters.fee, 'You need ' + Charters.fee + ' carried gold.'), label: 'Rent for ' + Charters.fee + ' gold' }] };
    }
    const models = [...Boats.offers(dock)].sort((a,b)=>a.price-b.price);
    if(pageId==='boats.offer'){
      const model=models.find(item=>item.id===hull);
      if(!model)return null;
      const split=payment?.(model.price);
      const blocked=!countBerths(hull)?'No berth is free for this boat.':
        (split?!split.affordable:gold<model.price)?'Not enough gold.':undefined;
      return {contextId:JSON.stringify([contextId,hull]),title:model.name,balance,
        workspaceId:JSON.stringify([contextId,hull,split]),vessel:{waters:Boats.watersFor[hull],
          capacity:formatWeight(model.capacityGrams*1000),price:model.price.toLocaleString('en-US')+' gold',split,
          caution:{canoe:'Avoid rapids and exposed seas.',riverboat:'Turn back before rough offshore water.',
            'coastal-skiff':'Keep out of the outer swell.','fishing-lugger':'Avoid the outer swell and low bridges.',
            'offshore-boat':'Needs a deep berth and room to turn.'}[hull]},
        actions:[{id:'boats.buy',target:hull,revision:split?JSON.stringify(split):model.price,
          label:'Buy for '+model.price.toLocaleString('en-US')+' gold',reason:blocked}]};
    }
    if (pageId !== 'boats.seller') return null;
    return {
      contextId, balance, listKind: 'catalogue',
      rows: models.map(model => ({label:model.name,price:model.price,icon:'vessel-'+model.id,
        accessibleLabel:model.name+' · '+model.price+' gold',
        action:{id:'boats.reviewHull',target:model.id,revision:model.id}})),
      actions: charterOffered ? [{ id: 'boats.reviewCharter', target: Boats.hull, revision: Charters.fee,
        label: 'Skiff rental · ' + Charters.fee + ' gold', reason: !countBerths(Boats.hull) ? 'No berth is free.' : undefined }] : []
    };
  }

  function offerCard(id,{vessel}){
    let root;
    return {id:'boat-offer:'+id,mount(slot){
      const element=(tag,parent,text)=>{
        const node=slot.ownerDocument.createElement(tag);
        if(text)node.textContent=text;
        parent.append(node);
        return node;
      };
      root=element('section',slot);
      root.className='boat-offer';
      element('h3',root,'Best waters');
      element('p',root,vessel.waters);
      element('small',root,vessel.caution);
      const values=element('dl',root);
      for(const [key,value] of [['Hold capacity',vessel.capacity],['Price',vessel.price]]){
        const pair=element('div',values);
        element('dt',pair,key);
        element('dd',pair,value);
      }
      if(vessel.split){
        const {cash,bank,affordable,price,purse,saved}=vessel.split;
        const line=element('footer',root);
        if(affordable){
          element('span',line,'Purse −'+cash);
          element('span',line,'Bank −'+bank);
        }else element('span',line,(price-purse-saved)+' more gold needed');
      }
    },dispose(){root?.remove();}};
  }
  // Menu row targets contain a live session and revision. Persist only the
  // lot ID and normalized coordinates, never a command or session token.
  function cargoKey(target){
    if(typeof target!=='string')return null;
    try{
      const [,action,selection]=JSON.parse(target);
      return action==='boats.cargoInspect'&&typeof selection?.id==='string'?selection.id:null;
    }catch{return null;}
  }
  function holdInventory({layoutId,label,saved},rows){
    const ids=rows.map(row=>row.id);
    const live=new Map(ids.map(id=>[cargoKey(id),id]));
    const placement=[];
    if(Array.isArray(saved))for(const point of saved){
      if(Array.isArray(point)&&live.has(point[0]))placement.push([live.get(point[0]),point[1],point[2]]);
    }
    return {layout:'grid',kitId:layoutId,
      groups:[{id:'cargo',label,rowIds:ids,loose:true,gear:[],placement}]};
  }
  return { pages, readOffer, offerCard, cargoKey, holdInventory };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityBoats;
