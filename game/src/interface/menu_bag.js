
/* Bag views backed by the live inventory and profession adapters. */
const MenuBag = (() => {
  const action = (id, label, command, role = 'secondary', destination) => ({
    id, label, command, role, ...(destination ? { destination } : {})
  });
  const rejected = reason => ({ status: 'rejected', changes: [], reason });
  const key = (...parts) => JSON.stringify(parts);
  const itemIcon = item => item.id === 'crop:oats' ? 'oat-bundle' : item.icon;

  function equipmentWorkspace(instanceId, model) {
    let root;
    return {
      id: 'bag-equipment-' + instanceId + '-' + JSON.stringify(model),
      mount(slot) {
        const add = (parent, tag, text) => {
          const node = slot.ownerDocument.createElement(tag);
          if (text != null) node.textContent = text;
          parent.append(node);
          return node;
        };
        root = add(slot, 'div');
        const { breakdown, comparison } = model;
        if (breakdown.length) {
          const fold = add(root, 'details');
          fold.className = 'sec';
          fold.dataset.equipmentBreakdown = '';
          add(fold, 'summary', 'Bonus breakdown');
          const values = add(fold, 'dl');
          values.className = 'kv';
          for (const { label, value } of breakdown) {
            add(values, 'dt', label);
            add(values, 'dd', value);
          }
        }
        if (comparison) {
          const { key, title, context, strength, rows, note } = comparison;
          const section = add(root, 'section');
          section.className = 'sec';
          section.setAttribute('data-equipment-' + key, '');
          add(section, 'h3', title);
          if (context) add(section, 'p', context).className = 'cap2';
          if (strength) add(section, 'p', strength).dataset.equipmentStrength = '';
          const table = add(section, 'table');
          table.className = 'gear-comparison';
          const headings = add(add(table, 'thead'), 'tr');
          for (const label of ['Measure', 'Current', 'Proposed', 'Change']) add(headings, 'th', label).scope = 'col';
          const body = add(table, 'tbody');
          for (const { label, current, proposed, change } of rows) {
            const line = add(body, 'tr');
            add(line, 'th', label).scope = 'row';
            for (const value of [current, proposed, change]) add(line, 'td', value);
          }
          if (note) add(section, 'p', note).className = 'cap2';
        }
      },
      dispose() { root?.remove(); }
    };
  }

  function create(host) {
    // Keep selection local to this Bag. Never retain the item or its commands.
    let inspected;
    // Bag item rows use container and id from the live inventory, including fixed slots and stacks.
    function items(entry) {
      const bag = host.readBag(entry);
      const group = entry.section === 'equipment' ? 'equipment' : 'items';
      return {
        summary: bag.capacityText ?? bag.summary,
        positions: bag.positions,
        capacity: bag.capacity,
        capacityBreakdown: bag.capacityBreakdown,
        atlasHome: bag.atlasHome,
        trackedItemId: bag.trackedItemId,
        rows: (bag[group] ?? []).map(item => ({
          ...item, rowId: key(group, item.container, item.id)
        }))
      };
    }

    function kit(entry) {
      const model = host.readKit(entry.params?.kitId, entry);
      if (!model) return null;
      const activeTab = model.tabs?.find(tab => tab.id === model.activeTab)?.id ?? model.tabs?.[0]?.id;
      const setup = Array.isArray(model.setup) ? model.setup : model.setup ? [model.setup] : [];
      const stock = (model.groups ?? []).filter(group => model.compartmentKit || !group.tabId || group.tabId === activeTab);
      const stockIds = new Set(stock.flatMap(group => (group.items ?? []).map(item => item.id)));
      const activeIds = new Set(setup.flatMap(group => (group.items ?? []).map(item => item.id)));
      const groups = [...setup.map(group => ({
        ...group, items: (group.items ?? []).filter(item => !stockIds.has(item.id))
      })), ...stock];
      const rows = groups.flatMap(group => (group.items ?? []).map(item => ({
        ...item, rowId: key(group.id, item.id), group: group.label, groupId: group.id,
        selected: item.selected ?? (activeIds.has(item.id) || undefined)
      })));
      const compartments = groups.filter(group => group.mode !== 'list' && (group.capacity || group.items?.length || group.id === 'bait'))
        .map(group => ({
          id: group.id, label: group.id === 'catch' ? 'Catches' : group.label,
          rowIds: rows.filter(item => item.groupId === group.id).map(item => item.rowId),
          capacity: group.capacity,
          emptyWells: group.id === 'bait' ? 1 : undefined,
          status: group.id === 'bait' ? (group.items?.some(item => activeIds.has(item.id)) ? 'Shared' : 'Optional') : undefined
        }));
      return { ...model, rows, activeTab, compartments };
    }

    function detail(entry) {
      const { kitId, sourceSection, rowId } = entry.params ?? {};
      const model = kitId ? kit(entry) : items({ ...entry, section: sourceSection });
      return { model, item: model?.rows.find(row => row.rowId === rowId) };
    }

    function commands(actions = [], actionId) {
      const firstAvailable = actions.findIndex(action => !action.reason);
      return actions.map(({ id, label, ref, reason, icon }, index) => ({
        id: actionId, label, targetId: key(id, ref ?? null), enabled: !reason, reason,
        ...(icon ? { icon } : {}),
        role: 'secondary', primary: index === firstAvailable, command: actionId
      }));
    }

    function itemCommands(item) {
      return item?.actions ?? (item?.action ? [item.action] : []);
    }

    function row(item) {
      return {
        id: item.rowId, label: item.name, group: item.group, icon: itemIcon(item),
        count: item.count, selected: item.selected, note: item.note,
        gearSlot: item.gearSlot, instanceId: item.instanceId, packKind: ['profession','tome'].includes(item.container) ? item.container : undefined, packId:item.id,
        enabled: !item.reason, reason: item.reason, actionId: 'bag.inspect',
        detailsActionId: itemIcon(item) && !item.reason ? 'bag.inspect' : undefined
      };
    }

    function preview(item) {
      if (!item) return;
      const name = item.name + (item.count > 1 ? ' ×' + item.count : '');
      const summary = {
        purse: 'Spend gold at shops and stalls.',
        deed: 'Review this property and its building requirements.',
        furnishing: 'Review this furnishing for your home.',
        map: 'Open this regional map.'
      }[item.container];
      const detail = item.preview || summary || item.description?.split('\n')[0] ||
        ({ atlas: 'Browse the Grand Atlas.', rare: 'Review named rare items.',
          finds: 'Review your dungeon finds.', recovery: 'Review recovered household items.' })[item.id];
      return { name, detail };
    }

    function view(entry) {
      switch (entry.pageId === 'bag.items' ? entry.section : entry.pageId) {
        case 'kits':
          return {
            section: 'kits', listKind: 'catalogue', itemLabel: 'Kit', countLabel: 'Status',
            rows: host.readKitSlots(entry).map(slot => ({
              id: slot.id, label: slot.name, count: slot.tier ? 'Tier ' + slot.tier : 'Unowned',
              icon: slot.icon, actionId: 'bag.openKit',
              detailsActionId: slot.icon ? 'bag.openKit' : undefined
            }))
          };
        case 'bag.kit': {
          const model = kit(entry);
          if (!model) return { message: 'This kit is no longer available.' };
          const book = model.book;
          const actions = (model.compartmentKit ? [] : model.tabs ?? []).map(tab => ({
            id: 'bag.kitTab', targetId: tab.id, label: tab.label,
            accessibleLabel: tab.label + (tab.id === model.activeTab ? ' · Selected' : '')
          }));
          const fishing = entry.params?.kitId === 'fishing' && model.tier;
          const bait = fishing && model.compartments.find(group => group.id === 'bait');
          const selectedBait = bait && model.rows.find(item => item.groupId === 'bait' && item.selected);
          const rows = model.rows.filter(item => !bait || item.groupId !== 'bait').map(row);
          if (bait) rows.push({
            id: 'shared-bait', label: selectedBait?.name ?? 'Choose shared bait',
            icon: selectedBait && itemIcon(selectedBait), count: selectedBait?.count,
            selected: selectedBait ? true : undefined, actionId: 'bag.chooseBait'
          });
          const groups = model.compartments.map(group => group === bait
            ? { ...group, rowIds: ['shared-bait'] } : group);
          const canRead = book && (book.owned || book.freeEntryId);
          if (book) rows.push({
            id: book.id, label: book.title, group: 'Guide', icon: book.icon ?? 'scroll',
            ...(canRead ? { actionId: 'bag.readGuide' } :
              { note: book.price + ' gold at ' + (book.seller || 'a field bookseller') })
          });
          const commandsForKit = commands(model.actions, 'bag.kitAction');
          return {
            title: model.name, subtitle: model.tier ? 'Blessed · Tier ' + model.tier : 'Unowned',
            listKind: 'inventory', itemLabel: 'Item', countLabel: 'In kit',
            inventory: model.tier ? { layout: 'kit', groups } : undefined,
            rows, actions, actionLayout: 'list',
            dock: commandsForKit.length ? { actions: commandsForKit } : undefined,
            message: model.tier ? (rows.length ? undefined : 'This kit is empty.') : model.hint
          };
        }
        case 'bag.capacity':
          return host.carryView(entry);
        case 'bag.bait': {
          const model = kit(entry);
          const rows = (model?.rows ?? []).filter(item => item.groupId === 'bait').map(row);
          return { listKind: 'inventory', itemLabel: 'Bait', countLabel: 'Available',
            rows, message: rows.length ? undefined : 'No shared bait is available.' };
        }
        case 'bag.item': {
          const { item } = detail(entry);
          if (!item) return { message: 'This item is no longer available.' };
          if (entry.params?.insuranceHelp) return {
            title: 'Equipment insurance',
            details: 'Insurance protects this gear when you fall. The fee comes from your bank each time you fall. Review the fee for this item before insuring it.'
          };
          const comparison = (item.comparison ?? []).map(stat =>
            stat.label + ' · ' + (stat.current ?? '—') + ' → ' + (stat.candidate ?? '—'));
          const offered = itemCommands(item);
          const itemActions = commands(offered, 'bag.itemAction');
          const insuranceHelp = !entry.params?.review && offered.some(command => command.id === 'gear.insurance');
          if (item.dropId && !entry.params?.review) itemActions.push({ id: 'bag.drop', label: 'Drop' });
          if (insuranceHelp) itemActions.push({ id: 'bag.insuranceHelp', label: 'How insurance works' });
          return {
            title: item.name, detailIcon: itemIcon(item),
            subtitle: item.group,
            summary: item.count == null ? undefined : typeof item.count === 'number'
              ? 'Quantity ' + item.count : String(item.count),
            details: [item.description, ...comparison].filter(Boolean).join('\n'),
            workspace: item.equipment ? equipmentWorkspace(entry.instanceId, item.equipment) : undefined,
            workspaceLabel: item.equipment ? 'Equipment details' : undefined,
            dock: itemActions.length ? { actions: itemActions } : undefined
          };
        }
        default: {
          const equipment = entry.section === 'equipment';
          const workspace = equipment ? host.equipmentWorkspace?.(entry) : undefined;
          const data = items(entry);
          if (workspace) return { section: 'equipment', balance: data.balance, workspace };
          if (!equipment) {

            const gear = data.rows.filter(item => item.container === 'gear' && !item.trophy);
            const supplies = data.rows.filter(item => item.container !== 'gear' || item.trophy);
            const trackedRowId = data.trackedItemId == null ? undefined :
              gear.find(item => item.id === String(data.trackedItemId))?.rowId;
            const selected = inspected?.instance === entry.instanceId &&
              data.rows.find(item => item.rowId === inspected.id && !item.reason);
            if (!selected) inspected = undefined;
            return {
              surface: 'inventory', balance: data.balance, summary: data.capacity ? undefined : data.summary,
              actions: data.capacity ? [{ id: 'bag.capacity', label: 'Inventory capacity' }, {id:'bag.organize',label:'Organize'}] : [],
              inventory: { layout: 'bag', positions: data.positions, capacity: data.capacity, capacityActionId: 'bag.capacity', atlasHome: data.atlasHome, trackedRowId,
                inspectedRowId: inspected?.id, preview: preview(selected), groups: [
                { id: 'items', label: 'Bag contents', rowIds: data.rows.map(item => item.rowId) }
              ] },
              workspace: host.equipmentWorkspace?.(entry),
              rows: [...gear.map(row), ...supplies.map(row)],
              message: data.rows.length ? undefined : 'No items here.'
            };
          }
          return {
            section: entry.section === 'equipment' ? 'equipment' : 'items',
            listKind: 'inventory', itemLabel: 'Item', countLabel: equipment ? 'Status' : 'In bag',
            summary: data.summary, balance: data.balance, rows: data.rows.map(row),
            message: data.rows.length ? undefined : 'No items here.'
          };
        }
      }
    }

    function dispatch(actionId, targetId, entry) {
      const page = pages.find(candidate => candidate.id === entry.pageId);
      if (!page?.actions.some(candidate => candidate.id === actionId)) return rejected('Unknown Bag action.');
      if (!host.available(entry)) return rejected('This Bag is unavailable.');
      if (actionId === 'bag.openKit' && entry.pageId === 'bag.items' && entry.section !== 'equipment') {
        if (!host.readKitSlots(entry).some(slot => slot.id === targetId)) return rejected('This kit is no longer available.');
        return host.route({
          type: 'push', pageId: 'bag.kit', params: { kitId: targetId }, returnFocusId: targetId
        }, entry);
      }
      const kitId = entry.params?.kitId;
      if (actionId === 'bag.drop') {
        const { item } = detail(entry);
        if (!item?.dropId || entry.params?.review || targetId != null) return rejected('This item cannot be dropped.');
        return host.route({ type: 'push', pageId: 'bag.capacity', params: { dropId: item.dropId } }, entry);
      }
      if (actionId==='bag.organize' && entry.pageId==='bag.items')
        return host.execute({type:'bag.action',operation:'bag.organize'},entry);
      if (actionId === 'bag.capacity') {
        if (entry.pageId !== 'bag.items' || targetId != null || !items(entry).capacity) {
          return rejected('Inventory capacity is unavailable.');
        }
        return host.route({ type: 'push', pageId: 'bag.capacity' }, entry);
      }
      if (actionId === 'bag.chooseBait') {
        const model = kitId === 'fishing' && kit(entry);
        if (!model?.tier || !model.compartments.some(group => group.id === 'bait')) {
          return rejected('Shared bait is unavailable.');
        }
        return host.route({ type: 'push', pageId: 'bag.bait', params: { kitId } }, entry);
      }
      if (actionId === 'bag.openKit') return rejected('Open Bag first.');
      if (actionId === 'bag.kitTab') {
        if (!kit(entry)?.tabs?.some(tab => tab.id === targetId)) return rejected('This kit section is unavailable.');
        return host.selectKitTab(targetId, entry);
      }
      if (actionId === 'bag.inspect') {
        const model = kitId ? kit(entry) : items(entry);
        const item = model?.rows.find(row => row.rowId === targetId);
        if (!item || item.reason) return rejected(item?.reason || 'This item is no longer available.');
        if (!kitId && entry.pageId === 'bag.items' && item.container === 'profession')
          return dispatch('bag.openKit',item.id,entry);
        if (!kitId && entry.pageId === 'bag.items' && item.container === 'tome')
          return host.route({type:'push',pageId:'character',section:'techniques',
            params:{tomeSkill:item.id},returnFocusId:item.rowId},entry);
        if (entry.pageId === 'bag.items' && !kitId && entry.section !== 'equipment' &&
            (inspected?.instance !== entry.instanceId || inspected?.id !== item.rowId)) {
          inspected = { instance: entry.instanceId, id: item.rowId };
          return { status: 'ok', nextFocusId: item.rowId };
        }
        if (item.inspect) {
          return host.execute({
            type: 'bag.inspect', operation: item.inspect.id, ref: item.inspect.ref,
            itemId: item.id, container: item.container, returnFocusId: item.rowId
          }, entry);
        }
        return host.route({
          type: 'push', pageId: 'bag.item', returnFocusId: item.rowId,
          params: { kitId, sourceSection: entry.section, sourceInstanceId: entry.instanceId, rowId: item.rowId }
        }, entry);
      }
      if (entry.params?.insuranceHelp) return rejected('Go back to use this item.');
      if (actionId === 'bag.insuranceHelp') {
        const { item } = detail(entry);
        if (entry.params?.review || targetId != null || !itemCommands(item).some(command => command.id === 'gear.insurance')) {
          return rejected('Insurance is unavailable for this item.');
        }
        return host.route({ type: 'push', pageId: 'bag.item', params: { ...entry.params, insuranceHelp: true } }, entry);
      }
      if (actionId === 'bag.readGuide') {
        const book = kit(entry)?.book;
        if (!book || book.id !== targetId || !(book.owned || book.freeEntryId)) return rejected('This guide is unavailable.');
        return host.execute({
          type: 'kit.guide', kitId, bookId: book.id, entryId: book.owned ? undefined : book.freeEntryId
        }, entry);
      }
      const { item, model } = actionId === 'bag.itemAction' ? detail(entry) : { model: kit(entry) };
      const offered = item ? itemCommands(item) : actionId === 'bag.kitAction' ? model?.actions : [];
      const operation = offered?.find(candidate => key(candidate.id, candidate.ref ?? null) === targetId);
      if (!operation || operation.reason || item?.reason) {
        return rejected(operation?.reason || item?.reason || 'This action is no longer available.');
      }
      return host.execute({
        type: kitId ? 'kit.action' : 'bag.action', kitId,
        operation: operation.id, ref: operation.ref, itemId: item?.id, container: item?.container
      }, entry);
    }

    const base = {
      owner: 'E', family: 'inventory', provider: view, inputMode: 'menu',
      availability: entry => host.available(entry), exitPolicy: { close: 'scene' },
      states: ['ready', 'empty', 'locked', 'full', 'stale'],
      fixtures: ['bag.full', 'bag.empty', 'bag.field', 'bag.locked']
    };
    const inspect = action('bag.inspect', 'Details', 'bag.inspect', 'secondary', 'bag.item');
    const pages = [
      { ...base, id: 'bag.items', title: 'Bag', entryPoints: ['hud.bag', 'guide.bag', 'bag.equipment', 'bag.kits'],
        sections: [], inputMode: 'workspace', slots: ['workspace'], actions: [
          inspect, action('bag.organize','Organize','bag.organize'), action('bag.openKit', 'Open kit', 'bag.openKit', 'secondary', 'bag.kit'),
          action('bag.capacity', 'Inventory capacity', 'bag.capacity', 'secondary', 'bag.capacity')] },
      { ...base, id: 'bag.capacity', title: 'Carried weight', entryPoints: ['bag.capacity', 'bag.drop'], sections: [],
        inputMode: 'workspace', slots: ['workspace'], actions: [] },
      { ...base, id: 'bag.kit', title: 'Kit', entryPoints: ['bag.kit', 'npc.kit'], sections: [], slots: ['dock'],
        actions: [inspect, action('bag.kitAction', 'Use kit', 'bag.kitAction'),
          action('bag.readGuide', 'Read guide', 'bag.readGuide'), action('bag.kitTab', 'Kit section', 'bag.kitTab'),
          action('bag.chooseBait', 'Choose shared bait', 'bag.chooseBait', 'secondary', 'bag.bait')] },
      { ...base, id: 'bag.bait', title: 'Shared bait', entryPoints: ['bag.chooseBait'], sections: [],
        slots: [], actions: [inspect] },
      { ...base, id: 'bag.item', title: 'Item', entryPoints: ['bag.inspect'], sections: [],
        inputMode: 'workspace', slots: ['details', 'dock', 'workspace'],
        actions: [action('bag.drop', 'Drop', 'bag.drop', 'secondary', 'bag.capacity'), action('bag.itemAction', 'Use item', 'bag.itemAction'),
          action('bag.insuranceHelp', 'How insurance works', 'bag.insuranceHelp', 'secondary', 'bag.item')] }
    ];
    return { pages, view, dispatch };
  }

  return { create, equipmentWorkspace };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuBag;
