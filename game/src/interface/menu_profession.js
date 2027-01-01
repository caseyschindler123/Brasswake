/* Workbench, orders and scroll offers backed by the existing game rules. */
const MenuProfession = (() => {
  const ROUTES = {
    'profession.workbench': ['Workbench', 'activity', 'bench'],
    'profession.recipe': ['Recipe', 'activity', 'bench-recipe'],
    'profession.materials': ['Materials', 'inventory', 'bench-materials'],
    'profession.enchant': ['Enchanting', 'activity', 'bench-enchantment'],
    'profession.enchant.preview': ['Enchantment', 'activity', 'bench-enchantment-preview'],
    'profession.orders': ['Work orders', 'directory', 'order-desk'],
    'profession.order': ['Order', 'directory', 'order-review'],
    'profession.scrolls': ['Scrolls and spell pages', 'fieldGuide', 'spell-pages']
  };
  const action = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const inspectRoute = Object.freeze({
    'profession.workbench': 'profession.recipe',
    'profession.orders': 'profession.order',
    'profession.enchant': 'profession.enchant.preview'
  });
  const section = (id, label) => ({ id, label, actionId: 'section' });
  const isDetail = id => ['profession.recipe','profession.order','profession.enchant.preview'].includes(id);
  const refuse = reason => ({ status: 'rejected', reason });
  const stableTerms = row => JSON.stringify([row.id, row.operation, row.terms ?? null]);
  const buttons = [
    action('select', 'Select'), action('service', 'Open service'), action('run', 'Confirm', 'primary'), action('section', 'Section', 'section'),
    action('materials', 'Materials', 'secondary', 'profession.materials'),
    action('enchant', 'Enchanting', 'secondary', 'profession.enchant'),
    action('orders', 'Work orders', 'secondary', 'profession.orders'),
    action('scrolls', 'Scrolls and spell pages', 'secondary', 'profession.scrolls'),
    action('open-kit', 'Open kit'), action('toggle-boost', 'SQL Boost')
  ];
  const navigation = {
    materials: 'profession.materials', enchant: 'profession.enchant',
    orders: 'profession.orders', scrolls: 'profession.scrolls'
  };

  function create(host) {
    const running = new Set();
    // Bind a career review to the accepted contract for the life of this
    // detail page. A new stage must be displayed before it can be started.
    let reviewed;
    const currentReview=entry=>reviewed?.instance===entry.instanceId && entry.pageId==='profession.order' ? reviewed : null;
    const pages = Object.entries(ROUTES).map(([id, [title, family, entryPoint]]) => ({
      id, owner: 'D-H', family, title, entryPoints: [entryPoint], inputMode: 'menu',
      sections: id === 'profession.workbench' ? [section('equipment', 'Equipment'), section('alchemy', 'Alchemy')] : [],
      availability: entry => !host.snapshot(entry).reason,
      actions: [...buttons, ...(inspectRoute[id] ? [action('inspect', 'Inspect', 'secondary', inspectRoute[id])] : [])],
      provider: view, states: ['ready', 'locked', 'preview', 'session-ended'], fixtures: [entryPoint + '.live'],
      slots: ['details', 'dock'], exitPolicy: { close: 'guarded', guard: entry =>
        running.has(entry.instanceId) ? { status: 'block', reason: 'Starting this activity.' } : { status: 'allow' } }
    }));
    function view(entry) {
      const live = host.snapshot(entry), page = ROUTES[entry.pageId];
      const surface = ['profession.workbench', 'profession.recipe'].includes(entry.pageId) ? 'crafting' : undefined;
      const base = { title: live.title ?? page[0], section: entry.section, balance: live.balance,
        surface, subtitle: live.subtitle, rows: [], actions: [], message: live.reason };
      if (live.reason) return base;
      if (isDetail(entry.pageId)) {
        const career=currentReview(entry);
        const recipe = live.rows.find(row => row.id === (career?.id ?? entry.params?.subject));
        if (!recipe) return { ...base, message: 'This offer is no longer available.' };
        const stage=['career-work','career-deliver'].includes(recipe.operation);
        if(stage)reviewed={instance:entry.instanceId,id:recipe.id,terms:stableTerms(recipe)};
        const stale = !stage && stableTerms(recipe) !== entry.params.terms;
        return { ...base, title: recipe.label, detailIcon: recipe.icon, details: recipe.details, note: recipe.commitment ? undefined : recipe.note,
          dock: { summary:recipe.commitment, actions: [commandAction(recipe, stale ? 'The requirements changed. Review this again.' : recipe.reason)] } };
      }
      return {
        ...base, listKind: 'catalogue', summary: live.summary, note: live.note, actionLayout: 'list',
        rows: [
          ...(live.boostAvailable || live.boostArmed ? [{
            id: 'workbench-boost', actionId: 'toggle-boost', label: 'SQL Boost', selected: live.boostArmed, note: live.boostNotice
          }] : live.boostNotice ? [{id:'workbench-boost',label:'SQL Boost',note:live.boostNotice}] : []),
          ...live.rows.map(row => {
            const review = Boolean(inspectRoute[entry.pageId]);
            const sqlBonus = live.boostArmed && !row.reason ? row.sqlRate || undefined : undefined;
            return { id: row.id, label: row.label, icon: row.icon, count: row.count, note: row.note, sqlBonus,
              accessibleLabel: sqlBonus ? row.label + ' · SQL boost +' + sqlBonus + '% success chance' : undefined,
              group: row.group, selected: row.selected, actionId: review ? 'inspect' : 'select',
              enabled: review || Boolean(row.operation && !row.reason),
              reason: row.reason ?? (row.operation || review ? undefined : 'For reference.') };
          })
        ],
        actions: [
          ...(live.kit ? [{ id: 'open-kit', targetId: live.kit.id, label: 'Open ' + live.kit.name, icon: live.kit.icon }] : []),
          ...(live.links ?? []).filter(id => navigation[id]).map(id => ({
            id, label: buttons.find(button => button.id === id).label
          })),
          ...(host.services?.(entry) ?? []).map(service => ({ ...service, id: 'service', targetId: service.id }))
        ]
      };
    }
    function commandAction(row, reason) {
      return { id: 'run', targetId: row.id, label: row.intent ?? 'Continue', enabled: !reason, reason };
    }
    async function dispatch(id, target, entry) {
      if (running.has(entry.instanceId)) return refuse('An activity is starting.');
      const live = host.snapshot(entry);
      if (live.reason) return live;
      if (id === 'service') {
        const service=host.services?.(entry).find(item=>item.id===target);
        return service&&service.enabled!==false?host.performService(entry,target):refuse(service?.reason??'This service is unavailable.');
      }
      if (id === 'open-kit' || id === 'toggle-boost') {
        return host.workbenchControl(entry, id, target);
      }
      if (navigation[id] && live.links?.includes(id)) return host.push(entry, navigation[id], {});
      const row = live.rows.find(item => item.id === target);
      if (!row) return refuse('This option is unavailable.');
      if (id === 'inspect' && inspectRoute[entry.pageId]) {
        return host.push(entry, inspectRoute[entry.pageId], {
          source: entry.pageId, section: entry.section, subject: row.id, terms: stableTerms(row)
        });
      }
      const detail = isDetail(entry.pageId);
      const review=currentReview(entry);
      if (row.reason || !row.operation || (detail ? id !== 'run' ||
        row.id !== (review?.id ?? entry.params.subject) || stableTerms(row) !== (review?.terms ?? entry.params.terms) : id !== 'select')) {
        return refuse(row.reason ?? 'Review this option again.');
      }
      running.add(entry.instanceId);
      try {
        const result=await host.execute(entry, target, stableTerms(row));
        if(row.operation==='career-accept' && result?.status==='committed') {
          const job=host.snapshot(entry).rows?.find(item=>['career-work','career-deliver'].includes(item.operation));
          if(job)reviewed={instance:entry.instanceId,id:job.id};
        }
        return result;
      } finally {
        running.delete(entry.instanceId);
      }
    }
    return { pages, view, dispatch };
  }

  function chooseMaterial(materials, selected) {
    return materials.find(material => material.id === selected) ??
      materials.reduce((best, material) => !best || material.tier > best.tier ? material : best, undefined);
  }

  function craftTerms(quote,inputs) {
    if(!Number.isFinite(quote.correctChance)||!quote.failureCosts)return;
    const loss=quote.failureCosts;
    return [quote.correctChance+'% with correct SQL',inputs,
      'Failure costs '+loss.material+' material'+(loss.material===1?'':'s')+(loss.specimen?' + Bladderwrack':'')].join(' · ');
  }
  function describe(route, data) {
    if (data.reason) return data;
    const detail = parts => parts.filter(Boolean).join(' · ');
    let rows;
    if (route === 'profession.workbench') {
      rows = (data.recipes ?? []).map(({ recipe, variant, orderId, quote, inputs, description, selection, sqlRate, icon, label, reason, intent = 'Craft', operation = 'craft' }) => ({
        id: recipe.id + (variant ? ':' + variant : ''), subject: { recipe: recipe.id, variant, ...(orderId ? { orderId } : {}) },
        icon, sqlRate, commitment:craftTerms(quote,inputs), label: label ?? recipe.name, note: detail([inputs, Number.isFinite(quote.correctChance) ?
          quote.correctChance + '% if correct' : null]), details: variant==='lesson' || craftTerms(quote,inputs) ? description : detail([description, inputs]),
        operation, intent,
        reason: reason ?? (quote.eligible ? null : 'The workbench requirements are unmet.'),
        terms: [quote.eligible, quote.correctChance, quote.successCosts, quote.failureCosts, inputs, selection]
      }));
    } else if (route === 'profession.materials') {
      rows = (data.materials ?? []).map(item => ({
        id: item.id, label: item.name, icon: item.icon, count: item.count, note: item.note, group: item.group, selected: item.selected,
        operation: item.operation, reason: item.reason, terms: item.terms
      }));
    } else if (route === 'profession.orders') {
      rows = (data.orders ?? []).map(order => ({
        id: order.id, subject: order.subject, label: order.name, icon: order.icon, note: order.progressText,
        details: detail([order.summary, order.requiredText, order.rewardText]),
        operation: order.operation, intent: order.intent, reason: order.reason,
        terms: order.terms ?? [order.activeId, order.review, order.progress?.ready, order.sponsor, order.operation]
      }));
    } else if (route === 'profession.enchant') {
      rows = (data.candidates ?? []).map(item => ({
        id: item.id, label: item.name, icon: item.icon, note: item.note, details: item.details,
        operation: item.operation, subject: item.subject, intent: item.intent, reason: item.reason, terms: item.terms
      }));
    } else {
      rows = (data.pages ?? []).map(page => ({
        id: page.id, label: page.name, icon: page.icon ?? 'scroll', count: page.count,
        note: page.note, operation: page.operation, reason: page.reason, terms: page.terms
      }));
    }
    return { title: data.title, subtitle: data.subtitle, summary: data.summary, balance: data.balance,
      links: data.links, kit: data.kit, note: data.note, boostAvailable: data.boostAvailable, boostArmed: data.boostArmed,
      boostNotice: data.boostNotice, rows };
  }
  function createHost(game) {
    let contact;
    function active(entry) {
      const live = game.scope();
      return contact && contact.actor === game.actor() &&
        ['actorId', 'worldId', 'sessionId'].every(key => live[key] != null && entry[key] === live[key]) &&
        ['contactId', 'npcId'].every(key => entry[key] === contact.fields[key]) &&
        game.allowed(entry.pageId, contact.entity);
    }
    function snapshot(entry) {
      if (!active(entry)) return refuse('Return to the profession station.');
      const root = entry.params?.source ?? entry.pageId;
      const section = entry.params?.section ?? entry.section;
      const data = game.read(root, section, contact.entity);
      return data ? (data.rows ? data : describe(root, data)) : refuse('This page is unavailable.');
    }
    const current = entry => game.navigation().current()?.instanceId === entry.instanceId;
    return {
      snapshot,
      services: game.services,
      performService: game.performService,
      workbenchControl(entry, operation, target) {
        const live = snapshot(entry);
        if (live.reason || !current(entry) || entry.pageId !== 'profession.workbench' ||
          (operation === 'open-kit' ? target !== live.kit?.id :
            operation !== 'toggle-boost' || target !== 'workbench-boost' || !live.boostAvailable && !live.boostArmed)) {
          return refuse('The workbench control is no longer available.');
        }
        return game.command(entry, operation, target, null, contact.entity);
      },
      execute(entry, id, terms) {
        const live = snapshot(entry);
        if (live.reason || !current(entry)) return refuse(live.reason ?? 'This activity is no longer active.');
        const row = live.rows.find(item => item.id === id);
        if (!row || row.reason || stableTerms(row) !== terms) return refuse(row?.reason ?? 'The requirements changed.');
        return game.command(entry, row.operation, row.subject ?? row.id, row.terms, contact.entity);
      },
      push(entry, pageId, params) {
        if (!active(entry) || !current(entry)) return refuse('Return to the profession station.');
        return game.navigation().push({ ...game.scope(), ...contact.fields, pageId, params });
      },
      open(pageId, entity, fields, section) {
        if (!ROUTES[pageId] || !game.allowed(pageId, entity)) return refuse('Return to the profession station.');
        contact = { fields, entity, actor: game.actor() };
        return game.navigation().open({ ...game.scope(), ...fields, pageId, section });
      }
    };
  }

  const orderDirections = id => ({
    granary: 'Harvest at least two fresh lots. With four household plots, stagger your planting. For a saved oats order, deliver six bundles of oats.',
    wetland: 'Gather fresh samples at three distinct sites. A saved oats order still needs three oat bundles.',
    companion: 'Place the companion, then bring it with an empty saddlebag and no rider.',
    fittings: 'Bring two unequipped pieces of equipment made for this order.',
    medical: 'Bring a Healing Potion and a Hint Key.',
    shelving: 'Bring a storage chest and study shelf.',
    wards: 'Bring two prepared scrolls.',
    watershed: 'Land three edible fish at two fishing spots. Bring the linked catches from your hold.'
  })[id] ?? 'Return to the monastery order desk when your work is complete.';

  function describeOrder(order, active, progress, minute) {
    const labels = { 'water-inspection':'Waters inspected', 'animal-observation':'Living animals observed',
      crop:'Grown lots', field:'Wild specimens', tame:'Placed animal', uncommon:'Equipment', tonic:'Healing Potion',
      scroll:'Hint Key', chest:'Storage chest', shelf:'Study shelf', spellscroll:'Prepared scrolls',
      fish:'Edible catches', theft:'Recovered goods', recovery:'Opened locks' };
    const minutes = Math.ceil(progress.remaining / minute);
    const shift = minutes ? minutes + ' active ' + (minutes === 1 ? 'minute' : 'minutes') + ' of the shift remain.' : 'Shift complete.';
    const tasks = progress.tasks.map(task => (labels[task.kind] ?? task.kind) + ' ' + Math.min(task.count,task.done) + ' / ' + task.count);
    if(order.distinctSites)tasks.push('Distinct sites ' + Math.min(order.distinctSites,progress.sites) + ' / ' + order.distinctSites);
    const produce = active.produce && 'Bring '+active.produce.count+' bundles from '+active.produce.species.join(', ')+
      '. Stored goods may fill the delivery. Fresh work still counts separately.';
    const directions = produce || (active.sponsor ? 'Use issued materials at a workbench. Completed pieces are held for delivery.' : orderDirections(order.id));
    return { shift, summary: [shift, ...tasks].join(' · '), directions,
      reason: progress.ready ? null : minutes ? 'Finish the active shift and any remaining requirements.' : 'Complete the remaining work first.' };
  }

  return { create, createHost, craftTerms, describe, chooseMaterial, describeOrder, orderDirections };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuProfession;
