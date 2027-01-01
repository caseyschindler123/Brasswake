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
      actions: [{ id: 'boats.cargoCommit', label: 'Move cargo', role: 'primary', command: 'boats.cargoCommit' }] },
    { id: 'boats.seller', title: 'Boat seller', family: 'merchant', entryPoints: ['boatseller'],
      states: ['ready', 'no-berth', 'unaffordable'], fixtures: ['boats.seller'],
      actions: [
        { id: 'boats.buy', label: 'Buy boat', role: 'primary', command: 'boats.buy' },
        { id: 'boats.reviewCharter', label: 'View charter', role: 'secondary', command: 'boats.reviewCharter', destination: 'boats.charter' }
      ] },
    { id: 'boats.charter', title: 'Charter a skiff', family: 'merchant', entryPoints: ['boats.reviewCharter'],
      states: ['ready', 'no-berth', 'unaffordable'], fixtures: ['boats.charter'],
      actions: [{ id: 'boats.startCharter', label: 'Charter', role: 'primary', command: 'boats.startCharter' }] }
  ];

  function readOffer(pageId, { dock, gold, charterOffered, charterCompleted, countBerths, formatWeight }) {
    if (!dock) return null;
    const contextId = String(dock.id);
    const reason = (hull, price, fundsReason) => !countBerths(hull) ? 'No berth is free for this boat.'
      : gold < price ? fundsReason : undefined;
    const balance = { amount: gold, label: 'Purse' };
    if (pageId === 'boats.charter') {
      if (charterCompleted) return { contextId, balance };
      if (!charterOffered) return null;
      return { contextId, balance,
        details: 'Use the skiff for ' + Charters.limit + ' casts. Keep the proceeds and return the empty skiff here.',
        actions: [{ id: 'boats.startCharter', revision: Charters.fee, target: Boats.hull,
          reason: reason(Boats.hull, Charters.fee, 'You need ' + Charters.fee + ' carried gold.'), label: 'Charter for ' + Charters.fee + ' gold' }] };
    }
    if (pageId !== 'boats.seller') return null;
    const models = Boats.offers(dock);
    return {
      contextId, balance, listKind: 'catalogue',
      rows: models.map(model => {
        const type = model === Boats.riverboat ? ' · Shallow draft' : model === Boats.canoe ? ' · Quiet water' : '';
        return {
          label: model.name + type, accessibleLabel: 'Buy ' + model.name.toLowerCase() + type,
          price: model.price, note: formatWeight(model.capacityGrams * 1000) + ' cargo',
          action: { id: 'boats.buy', target: model.id, revision: model.price, reason: reason(model.id, model.price, 'Not enough gold.') }
        };
      }),
      actions: charterOffered ? [{ id: 'boats.reviewCharter', target: Boats.hull, revision: Charters.fee,
        label: 'View charter · ' + Charters.fee + ' gold', reason: !countBerths(Boats.hull) ? 'No berth is free.' : undefined }] : []
    };
  }

  return { pages, readOffer };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityBoats;
