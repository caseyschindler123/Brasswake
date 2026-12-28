/* Live-game adapters for the town, market services and estate providers. */
const MenuPlacesHost = (() => {
  const Services = typeof module !== 'undefined' && module.exports ? require('./menu_services') : MenuServices;
  const Housing = typeof module !== 'undefined' && module.exports ? require('./menu_housing') : MenuHousing;
  const rejected = reason => ({ status: 'rejected', reason });
  const placementPage = 'estate.placement';

  function bindArea(adapter, owner, specs) {
    const byId = new Map(specs.map(spec => [spec.id, spec]));
    function read(entry) {
      if (!entry || !byId.has(entry.pageId)) return null;
      const scope = adapter.scope();
      if (!scope || !['actorId', 'worldId', 'sessionId'].every(key =>
        scope[key] != null && entry[key] === scope[key])) return null;
      const state = adapter.read(entry);
      return state?.available === true ? state : null;
    }

    function view(entry) {
      const state = read(entry);
      if (!state) return { message: 'This option is no longer available.' };
      return byId.get(entry.pageId).project(state, entry);
    }

    function dispatch(id, target, entry) {
      const state = read(entry);
      if (!state) return rejected('This option is no longer available.');
      const spec = byId.get(entry.pageId);
      if (!spec.actions.some(([actionId]) => actionId === id)) return rejected('Unknown action.');
      const rendered = spec.project(state, entry);
      const control = [...(rendered.actions ?? []), ...(rendered.dock?.actions ?? [])]
        .find(action => action.id === id && (action.targetId ?? null) === target);
      const row = rendered.rows?.find(item => item.id === target &&
        (item.actionId === id || item.detailsActionId === id));
      if (!control && !row) return rejected('This option is no longer available.');
      if (control?.enabled === false || (row?.actionId === id && row.enabled === false)) {
        return rejected(control?.reason ?? row?.reason ?? 'This option is no longer available.');
      }
      if (spec.run) return spec.run(id, target, entry, state);
      return adapter.commands[id]?.(entry, target, state) ?? rejected('This option is no longer available.');
    }

    const pages = specs.map(spec => ({
      id: spec.id, owner, family: spec.family, title: spec.title,
      entryPoints: spec.entryPoints, sections: [], availability: entry => Boolean(read(entry)), provider: view,
      actions: spec.actions.map(([id, label, role = 'secondary']) => ({ id, label, role, command: id })),
      slots: spec.slots ?? [], inputMode: spec.slots?.includes('workspace') ? 'workspace' : 'menu',
      exitPolicy: { close: 'scene' }, states: spec.states,
      fixtures: spec.fixtures
    }));
    return { pages, view, dispatch, discard: adapter.discard };
  }

  function create(game) {
    let sequence = 0;
    let contact;
    let preview;
    const nextId = prefix => prefix + '-' + ++sequence;

    function beginContact(vendor, caller) {
      // A reply from the same live contact must leave the parent conversation valid.
      const existing = caller && liveContact(caller);
      if (existing && existing.vendor === vendor) return { contactId: existing.id, npcId: existing.npcId };
      const { actor, world } = game.current();
      contact = { vendor, actor, world, id: nextId('contact'), npcId: nextId('npc') };
      return { contactId: contact.id, npcId: contact.npcId };
    }

    function contactFields(entry) {
      return { contactId: entry?.contactId, npcId: entry?.npcId, instanceId: entry?.instanceId };
    }

    function liveContact(entry) {
      const { actor, world, vendor } = game.current();
      if (!contact || !actor || !vendor || contact.actor !== actor || contact.world !== world ||
          contact.vendor !== vendor || contact.id !== entry?.contactId || contact.npcId !== entry.npcId ||
          !game.entities().includes(vendor)) return null;
      return contact;
    }

    function serviceContext(entry) {
      const live = liveContact(entry);
      if (!live) return null;
      const { vendor, actor, world, town } = live;
      const facts = game.serviceFacts(vendor);
      return {
        ...facts, ...contactFields(entry),
        characterId: String(actor.uid), worldId: String(world), actorId: live.npcId,
        actorName: town?.title ?? vendor.name, actorRole: vendor.sub, kind: vendor.kind, region: vendor.r,
        dialogue: town?.dialogue, talkOptions: town?.options.map(option => ({ id: option.id, label: option.label }))
      };
    }

    function runService(command, context, subject) {
      const live = liveContact(context);
      const active = game.route().current();
      if (!live || active?.instanceId !== context.instanceId ||
          active?.contactId !== live.id) return rejected('Speak to this person again.');
      const option = command === 'town-talk' ? live.town?.options.find(row => row.id === subject) : undefined;
      if (command === 'town-talk' && !option) return rejected('This reply is no longer available.');
      const direct = game.rollout?.dialogue?.service?.(command, subject, option?.payload);
      if (direct) return direct;

      const caller = { ...contactFields(active), instanceId: active.instanceId,
        pageId: active.pageId, section: active.section };
      let used = false;
      let dispatched = false;
      const resume = () => {
        const facts = serviceContext(caller);
        if (used || !facts?.reachable) return rejected('The original menu is no longer available.');
        const result = game.legacy.resume(caller);
        if (result?.status === 'ok') used = true;
        return result;
      };
      return game.legacy.open(caller, resume, () => {
        const current = serviceContext(caller);
        if (dispatched || !current?.reachable || !current.serviceOpen) return rejected('This option is no longer available.');
        const eligible = Services.collect(current).some(({ action }) =>
          action.id === command && JSON.stringify(JSON.parse(action.targetId).at(-1)) === JSON.stringify(subject));
        if (!eligible) return rejected('This option is no longer available.');
        dispatched = true;
        return game.legacy.runService(command, subject, option?.payload);
      });
    }

    const serviceProvider = Services.create({ serviceContext, runService });

    function services(context) {
      return serviceProvider.collect(serviceContext(context)).map(({ sectionId, action }) => ({
        id: action.targetId, label: action.label, icon: action.icon, sectionId,
        enabled: action.enabled, reason: action.reason,
        prominent: sectionId === 'quest'
      }));
    }

    function performService(id, context) {
      const live = serviceContext(context);
      return live ? serviceProvider.activate(live, id) : rejected('This service is no longer available.');
    }

    function openContact(fields) {
      const live = liveContact(fields);
      const pageId = { farmmarket: 'market', stallkeep: 'shop.stallkeeper',
        architect: 'estate.architect' }[live?.vendor.kind];
      if (!pageId || !game.canOpenContact(live.vendor, pageId)) return false;
      const entry = { ...fields, pageId, ...(pageId === 'market' ? { section: 'sell' } : {}) };
      return game.route().open(entry).status === 'ok';
    }

    function openTown(vendor, dialogue, options) {
      if (vendor !== contact?.vendor) return false;
      contact.town = { title: vendor.name, dialogue: Array.isArray(dialogue) ? dialogue.join(' ') : dialogue, options };
      return game.route().open({ pageId: 'dialogue.town', contactId: contact.id, npcId: contact.npcId }).status === 'ok';
    }

    function housingEntry(entry) {
      const { actor, world } = game.current();
      if (!entry || !actor) return entry;
      return { ...entry, characterId: String(actor.uid), worldId: String(world),
        sessionId: entry.pageId === placementPage ? entry.placementId : entry.contactId };
    }

    function activePreview(entry) {
      const { actor, world } = game.current();
      return preview && preview.id === entry?.placementId && preview.actor === actor &&
        preview.world === world && game.estate.preview()?.identity === preview.identity ? preview : null;
    }

    function release(record) {
      if (record.released) return;
      record.released = true;
      try {
        record.workspace.dispose?.();
      } finally {
        if (preview === record) preview = undefined;
        const { actor, world } = game.current();
        if (record.actor === actor && record.world === world &&
            game.estate.preview()?.identity === record.identity) game.estate.cancel(record.identity);
      }
    }

    function housingContext(entry) {
      if (!entry) return null;
      const key = housingEntry(entry);
      if (entry.pageId === placementPage) {
        const record = activePreview(entry);
        if (!record) return null;
        const state = game.estate.preview();
        return { ...key, available: state.available, placement: {
          ...state, workspace: record.mounted
        } };
      }
      const live = liveContact(entry);
      if (live?.vendor.kind !== 'architect' && live?.vendor.tradeRole !== 'stonemason') return null;
      return { ...key, ...game.estate.architect(live.vendor, entry) };
    }

    const housingProvider = Housing.create({
      housingContext,
      showBlueprintDetails: (entry, detailsId) => {
        const live = liveContact(entry);
        return live && game.estate.showDetails(live.vendor, detailsId, entry);
      },
      quoteBlueprint: (entry, id) => game.estate.issueQuote(id),
      openHousing: (pageId, { contactId, npcId, quoteToken }) => game.route().push({
        pageId, contactId, npcId, quoteToken
      }),
      buyBlueprint: (entry, token) => game.estate.confirmQuote(token),
      rotateFurnishing: entry => game.estate.rotate(activePreview(entry)?.identity),
      configureFurnishing: (entry, id, target) => {
        const live = activePreview(entry);
        return live && game.rollout?.estate?.configurePlacement?.(live.identity, id, target) ||
          rejected('This preview is unavailable.');
      },
      confirmPlacement: (entry, quoteId) => game.estate.confirm(activePreview(entry)?.identity, quoteId),
      cancelPlacement: entry => {
        const record = activePreview(entry);
        if (record) release(record);
      }
    });

    function openPlacement() {
      const state = game.estate.preview();
      const { actor, world } = game.current();
      if (!actor || !state?.available || !state.identity) return rejected('Placement is unavailable.');
      if (preview?.identity === state.identity && preview.actor === actor && preview.world === world) {
        return game.route().refresh();
      }
      const route = game.route();
      if (preview && route.current()?.placementId === preview.id) route.invalidate();
      const id = nextId('placement');
      const workspace = game.estate.workspace(state.identity);
      const record = { id, actor, world, workspace, identity: state.identity };
      record.mounted = {
        id,
        mount: element => workspace.mount(element),
        dispose: () => release(record),
        suspend: () => workspace.suspend?.(),
        resume: () => workspace.resume?.()
      };
      preview = record;
      const entry = { pageId: placementPage, placementId: id };
      const result = route.current() ? route.push(entry) : route.open(entry);
      if (result.status !== 'ok') release(record);
      return result;
    }

    const town = {
      pages: serviceProvider.pages,
      view: entry => serviceProvider.view(serviceContext(entry)),
      dispatch: (id, target, entry) => serviceProvider.dispatch(id, target, serviceContext(entry))
    };
    town.pages = town.pages.map(page => ({
      ...page, provider: town.view, availability: entry => page.availability(serviceContext(entry))
    }));

    const housing = {
      view: entry => housingProvider.view(housingEntry(entry)),
      dispatch: (id, target, entry) => housingProvider.dispatch(id, target, housingEntry(entry))
    };
    housing.pages = housingProvider.pages.map(page => ({
      ...page, provider: housing.view,
      availability: entry => page.availability(housingEntry(entry)),
      ...(page.id === placementPage ? { exitPolicy: {
        close: 'guarded',
        guard(entry) {
          if (!activePreview(entry)) return { status: 'allow' };
          const { quoteId } = game.estate.preview();
          return { status: 'confirm', key: JSON.stringify([entry.placementId, quoteId]),
            reason: 'Discard this placement preview?' };
        }
      } } : {})
    }));

    const providers = [{ create: () => town }, { create: () => housing }];
    const rolloutPages = new Set();
    if (game.rollout) {
      const modules = typeof module !== 'undefined' && module.exports
        ? [require('./menu_dialogue'), require('./menu_guidance'), require('./menu_travel'), require('./menu_estate_storage')]
        : [MenuDialogue, MenuGuidance, MenuTravel, MenuEstateStorage];
      for (const [index, area] of ['dialogue', 'guidance', 'travel', 'estate'].entries()) {
        const adapter = game.rollout[area];
        if (!adapter) continue;
        const binding = modules[index].create({
          bind: (owner, specs) => bindArea(adapter, owner, specs),
          services, performService,
          command: (id, target, entry, state) => adapter.commands[id]?.(entry, target, state) ??
            rejected('This option is no longer available.')
        });
        providers.push({ create: () => binding });
        for (const page of binding.pages) rolloutPages.add(page.id);
      }
    }

    function openArea(pageId, fields = {}) {
      const route = game.route();
      const entry = { ...fields, pageId };
      if (!rolloutPages.has(pageId)) {
        return rejected('Unknown place menu.');
      }
      return route.current() ? route.push(entry) : route.open(entry);
    }

    return {
      host: { services, performService, contactFields },
      providers,
      beginContact, openContact, openTown, openPlacement, openArea, supportsArea: pageId => rolloutPages.has(pageId),
      services, performService, contactFields
    };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuPlacesHost;
