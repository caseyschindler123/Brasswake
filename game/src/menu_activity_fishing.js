/* Fishing records from the same journal used by the field guide. */
const MenuActivityFishing = (() => {
  const Catalog = typeof module !== 'undefined' && module.exports ? require('./fishing_catalog') : FishingCatalog;
  const Records = typeof module !== 'undefined' && module.exports ? require('./fishing_records') : FishingRecords;
  const filters = [
    ['all', 'All waters'], ['caught', 'Caught'], ['fresh', 'Freshwater'],
    ['brackish', 'Brackish'], ['salt', 'Saltwater']
  ];
  const pages = [{
    id: 'fishing.counter', title: 'Fish market', family: 'merchant', entryPoints: ['fishcounteroffer'],
    states: ['catch', 'rigs', 'empty', 'pending'], fixtures: ['fishing.market'],
    sections: [
      { id: 'catch', label: 'Catch', actionId: 'fishing.counterSection' },
      { id: 'rigs', label: 'Tackle', actionId: 'fishing.counterSection' }
    ],
    actions: [
      { id: 'fishing.counterSection', label: 'Market section', role: 'section', command: 'fishing.counterSection' },
      { id: 'fishing.reviewCatch', label: 'Review catch', role: 'secondary', command: 'fishing.reviewCatch', destination: 'fishing.counter.item' },
      { id: 'fishing.sellLegacyCatch', label: 'Sell one', role: 'primary', command: 'fishing.sellLegacyCatch', destination:'fishing.counter.item' },
      { id: 'fishing.reviewTackle', label: 'Review tackle', role: 'secondary', command: 'fishing.reviewTackle', destination: 'fishing.counter.tackle' },
      { id: 'fishing.reviewPending', label: 'Review waiting catch', role: 'primary', command: 'fishing.reviewPending', destination: 'fishing.pending' }
    ]
  }, {
    id: 'fishing.counter.item', title: 'Catch', family: 'merchant', entryPoints: ['fishing.reviewCatch','fishing.sellLegacyCatch'],
    states: ['ready', 'packed', 'unavailable'], fixtures: ['fishing.market.catch'],
    actions: [
      { id: 'fishing.counterSell', label: 'Sell', role: 'primary', command: 'fishing.counterSell' },
      { id: 'fishing.counterSellBank', label: 'Sell to bank', role: 'secondary', command: 'fishing.counterSellBank' },
      { id: 'fishing.counterEat', label: 'Eat', role: 'secondary', command: 'fishing.counterEat' },
      { id: 'fishing.counterPack', label: 'Pack', role: 'secondary', command: 'fishing.counterPack' },
      { id: 'fishing.counterUnpack', label: 'Unpack', role: 'secondary', command: 'fishing.counterUnpack' },
      { id: 'fishing.counterRelease', label: 'Release', role: 'destructive', command: 'fishing.counterRelease' }
    ]
  }, {
    id: 'fishing.counter.tackle', title: 'Fishing supplies', family: 'merchant', entryPoints: ['fishing.reviewTackle'],
    states: ['ready', 'unavailable', 'purchased'], fixtures: ['fishing.market.tackle'],
    actions: [
      { id: 'fishing.buyTackle', label: 'Confirm purchase', role: 'primary', command: 'fishing.buyTackle' },
      { id: 'fishing.equipPurchased', label: 'Equip now', role: 'primary', command: 'fishing.equipPurchased' }
    ]
  }, {
    id: 'fishing.water', title: 'Fish this water', family: 'fieldGuide', entryPoints: ['fishing.inspectWater'],
    states: ['ready', 'empty', 'reid'], fixtures: ['fishing.water', 'fishing.reid'],
    actions: [
      { id: 'fishing.waterTackle', label: 'Tackle Box', role: 'secondary', command: 'fishing.waterTackle' },
      { id: 'fishing.waterBoost', label: 'SQL Boost', role: 'secondary', command: 'fishing.waterBoost' },
      { id: 'fishing.waterPractice', label: 'SQL practice and salvage', role: 'secondary',
        command: 'fishing.waterPractice', destination: 'fishing.practice' },
      { id: 'fishing.waterOrder', label: 'Inspect for your order', role: 'secondary', command: 'fishing.waterOrder' }
    ]
  }, {
    id: 'fishing.practice', title: 'SQL practice and salvage', family: 'directory', entryPoints: ['fish', 'fishing.waterPractice'],
    states: ['ready', 'empty'], fixtures: ['fishing.practice'],
    actions: [
      { id: 'fishing.practiceCast', label: 'Practice cast', role: 'primary', command: 'fishing.practiceCast' },
      { id: 'fishing.waterTackle', label: 'Tackle Box', role: 'secondary', command: 'fishing.waterTackle' }
    ]
  }, {
    id:'fishing.practice.query', title:'Fishing practice', family:'activity', workspace:true, guarded:true,
    entryPoints:['fishing.practiceCast'], states:['ready', 'repair', 'saving', 'result'], fixtures:['fishing.salvage'],
    actions:[
      { id:'fishing.submitPractice', label:'Run', role:'primary', command:'fishing.submitPractice' },
      { id:'fishing.practiceHelp', label:'SQL help', role:'secondary', command:'fishing.practiceHelp' },
      { id:'fishing.repeatPractice', label:'Cast again', role:'primary', command:'fishing.repeatPractice' },
      { id:'fishing.leavePractice', label:'Leave the water', role:'secondary', command:'fishing.leavePractice' },
      { id:'fishing.reviewPending', label:'Review waiting catch', role:'secondary',
        command:'fishing.reviewPending', destination:'fishing.pending' }
    ]
  }, {
    id: 'fishing.landing', title: 'Land fish', family: 'activity', workspace: true, guarded: true,
    entryPoints: ['fishing.hooked'], states: ['ready', 'repair', 'busy'], fixtures: ['fishing.landing'],
    actions: [
      { id: 'fishing.land', label: 'Run', role: 'primary', command: 'fishing.land' },
      { id: 'fishing.releaseHook', label: 'Release fish', role: 'secondary', command: 'fishing.releaseHook' }
    ]
  }, {
    id: 'fishing.pending', title: 'Waiting catch', family: 'inventory', workspace: true, entryPoints: ['fishing.pending', 'boats.pending'],
    states: ['ready', 'full', 'unreachable'], fixtures: ['fishing.pending.shore', 'fishing.pending.boat'],
    actions: [
      { id: 'fishing.keepPending', label: 'Keep', role: 'primary', command: 'fishing.keepPending' },
      { id: 'fishing.releasePending', label: 'Release', role: 'secondary', command: 'fishing.releasePending' },
      { id: 'fishing.replacePending', label: 'Replace fish', role: 'secondary', command: 'fishing.replacePending' },
      { id: 'fishing.makeRoom', label: 'Release to make room', role: 'secondary', command: 'fishing.makeRoom' }
    ]
  }, {
    id: 'fishing.cast', title: 'Fishing', family: 'activity', workspace: true, entryPoints: ['fishing.cast'],
    states: ['waiting', 'bite', 'hooked', 'result'], fixtures: ['fishing.cast', 'fishing.reid'],
    actions: [{ id: 'fishing.reviewPending', label: 'Review waiting catch', role: 'primary',
      command: 'fishing.reviewPending', destination: 'fishing.pending' }]
  }, {
    id: 'fishing.records', title: 'Fishing records', family: 'report', entryPoints: ['fishing.records'],
    states: ['ready', 'empty'], fixtures: ['fishing.records'],
    actions: [{ id: 'fishing.filter', label: 'Filter catches', role: 'secondary', command: 'fishing.filter' }]
  }];

  // A named lesson belongs to the station even as nearby schools come and go.
  // Open water and Reid's lesson keep their original patch identity.
  function waterContext(target, water, station) {
    const anchor = !water.reidGuide && station?.fid ? { station: station.fid } : water.patchId;
    return JSON.stringify([target.x, target.y, water.boatId, water.bodyId, anchor]);
  }

  function readRecords({ actor, worldId, contextId, formatWeight, filter = 'caught' }) {
    if (!actor || contextId == null) return null;
    const rows = Records.report(actor, worldId, filter).map(record => ({
      label: Catalog.get(record.id).name,
      note: record.landed + ' landed' + (record.best ? ' · Best ' + formatWeight(record.best.mg) : '')
    }));
    return {
      contextId, rows, message: rows.length ? undefined : 'No catches recorded here.',
      actions: filters.filter(([id]) => id !== filter).map(([id, label]) => ({
        id: 'fishing.filter', target: id, label, revision: filter
      }))
    };
  }

  function readCast({ cast, result, pending }) {
    const id = cast?.id ?? result?.id;
    if (id == null) return null;
    return { contextId: id, workspaceId: id, surface: 'cast',
      actions: pending?.castId === id ? [{ id: 'fishing.reviewPending', revision: pending.stage }] : [],
      message: cast?.phase === 'bite' ? undefined : cast?.phase === 'sql' ? 'Fish hooked.' : cast ? 'Waiting for a bite.' : undefined };
  }

  function readLanding({ contextId, workspaceId, title, details, revision, survey, busy }) {
    if (contextId == null || workspaceId == null) return null;
    const reason = busy ? 'The landing query is being saved.' : undefined;
    return { contextId, workspaceId, surface: 'workbench', title, details,
      actions: [{ id: 'fishing.land', revision, label: 'Run', reason },
        { id: 'fishing.releaseHook', revision, label: survey ? 'Observe and release' : 'Release fish', reason }] };
  }

  function readPending({ contextId, title, revision, details, replace, releases, selected, keepReason, releaseLabel }) {
    if (contextId == null) return null;
    const rows = (releases ?? []).map(item => ({
      label: item.label, note: item.weight, selected: selected.includes(item.id),
      action: { id: 'fishing.makeRoom', target: item.id, revision }
    }));
    const actions = replace ? replace.map(item => ({ id: 'fishing.replacePending', target: item.id,
      revision, label: 'Replace ' + item.label + ' · ' + item.weight })) : [
      { id: 'fishing.keepPending', revision, reason: keepReason }
    ];
    return { contextId, title, details, rows,
      actions: [...actions, { id: 'fishing.releasePending', revision, label: releaseLabel }] };
  }

  return { pages, waterContext, readRecords, readCast, readLanding, readPending };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuActivityFishing;
