/* Estate management, furnishings and storage projections. Game commands own inventory changes. */
const MenuEstateStorage = (() => {
  function storageFacts({ home, bag, equipped, chestCapacity, bagCapacity, describe }) {
    const worn = new Set(Object.values(equipped ?? {}));
    const chest = home.chest ?? [];
    const row = (item, direction, reason) => ({
      ...describe(item), id: item.id, name: item.name, direction,
      group: direction === 'take' ? 'In chest' : 'In bag', reason
    });
    return {
      homeName: home.name, capacity: chest.length + ' / ' + chestCapacity + ' chest slots',
      items: [
        ...chest.map(item => row(item, 'take', bag.length >= bagCapacity ? 'Your bag is full.' : undefined)),
        ...bag.filter(item => !item.starterOwner && !worn.has(item.id))
          .map(item => row(item, 'store', chest.length >= chestCapacity ? 'The chest is full.' : undefined))
      ]
    };
  }

  function shopFacts(stock, gold) {
    return { gold, items: stock.map(item => ({
      id: item.key, name: item.name, icon: item.icon, price: item.price,
      reason: gold < item.price ? 'Not enough gold.' : undefined
    })) };
  }

  function furnishingFacts(choices, pieces) {
    return {
      items: [
        ...choices.map(choice => ({ ...choice, id: JSON.stringify(choice.source), group: 'From your bag' })),
        ...pieces.map(piece => ({ ...piece, group: 'In this room', placed: true }))
      ],
      packable: pieces
    };
  }

  function create(host) {
    const management = {
      id: 'estate.manage', title: 'Home', family: 'directory', entryPoints: ['myhome', 'manage-home'], fixtures: ['M178', 'M180'],
      states: ['owner', 'guest', 'abandon-confirmation'], slots: ['dock'],
      actions: [['storage', 'Open storage'], ['furnish', 'Furnish room'], ['recovery', 'Household recovery'],
        ['upgrade', 'Review upgrade'], ['relocate', 'Move house'], ['abandon', 'Abandon house'],
        ['confirm-abandon', 'Abandon house', 'destructive'], ['rest', 'Rest'],
        ['calendar-sleep', 'Sleep'], ['study', 'Study'],
        ['plot', 'Till a square'], ['stall', 'Place stall'], ['farm', 'Household farm'],
        ['enter', 'Enter house'], ['install-pad', 'Install teleport pad'], ['install-atlas', 'Install atlas'],
        ['trophies', 'Trophy shelf'], ['display-trophy', 'Display trophy'], ['pack-trophy', 'Pack trophy'],
        ['travel-trophy', 'Travel from trophy'], ['compare-trophies', 'Take a rubbing'], ['paint-select', 'Paint'], ['paint', 'Choose paint'],
        ['house-upgrade', 'Buy upgrade'], ['garden-pick', 'Pick garden'], ['install-fitting', 'Install furnishing']],
      project(live) {
        const commands = live.commands ?? [];
        return { title: live.name, subtitle: live.access, summary: live.confirmation?.consequence ?? live.summary,
          actionLayout: 'list', actions: live.confirmation ? [] : commands,
          dock: live.confirmation ? { actions: [{ id: 'confirm-abandon', targetId: live.confirmation.token }] } : undefined };
      }
    };

    const inventory = [
      ['estate.storage', 'Household storage', ['house-chest', 'legacy-cottage'], 'transfer', 'Transfer item', ['M179']],
      ['estate.furnish', 'Furnish room', ['house-interior', 'house-furnish'], 'place-item', 'Place item', ['M182', 'M183']],
      ['estate.recovery', 'Household recovery', ['house-recovery'], 'claim-item', 'Recover item', ['M185']],
      ['estate.shop', 'Furniture shop', ['woodworker'], 'buy-item', 'Buy item', ['M181']]
    ];
    const deed = {
      id: 'estate.deed', title: 'House deed', family: 'report', entryPoints: ['bagdeed'],
      fixtures: ['estate.deed'], states: ['available', 'locked'], slots: ['dock'],
      actions: [['preview-deed', 'Place home', 'primary']],
      project(live) {
        return { title: live.title, summary: live.dimensions, detailIcon: live.icon,
          dock: { actions: [{ id: 'preview-deed', targetId: live.id, enabled: !live.reason, reason: live.reason }] } };
      }
    };
    const fitting = {
      id: 'estate.fitting', title: 'Furnishing', family: 'report', entryPoints: ['baghousegood'],
      fixtures: ['estate.fitting'], states: ['owned'], slots: ['details'], actions: [],
      project(live) { return { title: live.title, detailIcon: live.icon, details: live.weight,
        note: 'Open Furnish inside your house to place it.' }; }
    };
    return host.bind('I', [management, deed, fitting, ...inventory.map(([id, title, entryPoints, command, label, fixtures]) => ({
      id, title, entryPoints, fixtures, family: id === 'estate.shop' ? 'merchant' : 'inventory',
      states: ['empty', 'available', 'full', 'locked'], slots: ['details', 'dock'],
      actions: [[command, label], ...(id === 'estate.furnish' ? [['household', 'Household'],
        ['choose-mount','Fit equipment'],['fit-item','Fit equipment'],['cancel-fit','Back to room']] : []),
        ['inspect', 'Inspect item'], ['pack', 'Pack furnishing'], ['move', 'Move furnishing'], ['confirm-pack', 'Pack furnishing', 'primary']],
      project(live) {
        return { title: live.title, subtitle: live.homeName, summary: live.capacity,
          listKind: id === 'estate.shop' ? 'catalogue' : 'inventory',
          balance: Number.isSafeInteger(live.gold) ? { amount: live.gold, label: 'Purse' } : undefined,
          details: live.details, detailIcon: live.detailIcon,
          rows: live.items.map(item => ({
            id: item.id, label: item.name, icon: item.icon, group: item.group, note: item.direction ? [item.direction === 'take' ? 'Take' : 'Store', item.note].filter(Boolean).join(' · ') : item.note,
            count: item.count, price: item.price, enabled: !item.reason, reason: item.reason,
            actionId: live.mount ? 'fit-item' : item.transform?.kind==='fitted' ? 'pack' :
              item.placed && id === 'estate.furnish' ? 'move' : command, detailsActionId: 'inspect'
          })),
          dock: live.packConfirmation ? { summary: live.packConfirmation.consequence,
            actions: [{ id: 'confirm-pack', targetId: live.packConfirmation.token }] } : undefined,
          actions: [
            ...(live.mount ? [{id:'cancel-fit',label:'Back to room'}] :
              id === 'estate.furnish' ? [{ id: 'household', label: 'Household' }] : []),
            ...(live.packable ?? []).filter(p=>p.shape==='rack'||p.shape==='stand').map(piece=>({
              id:'choose-mount',targetId:piece.id,label:'Fit gear to '+piece.name,
              enabled:!piece.reason,reason:piece.reason
            })),
            ...(live.packable ?? []).map(piece => ({
              id: 'pack', targetId: piece.id, label: 'Pack ' + piece.name,
              enabled: !piece.reason, reason: piece.reason
            }))
          ] };
      }
    }))]);
  }

  return { create, storageFacts, shopFacts, furnishingFacts };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuEstateStorage;
