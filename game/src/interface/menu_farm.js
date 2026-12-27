/* Farm entries render live domain plans. Command bindings stay in the provider. */
const MenuFarm = (() => {
  const routes = {
    'farm': ['home', 'Household farm', 'farm-home'],
    'farm.plot': ['plot', 'Plot', 'farmplot'],
    'farm.funds': ['funds', 'Household funds', 'farm-funds'],
    'farm.deliveries': ['deliveries', 'Crop deliveries', 'farmmarket'],
    'farm.workers': ['workers', 'Farmhands', 'farm-workers'],
    'farm.storage': ['chest', 'Farm chest', 'farm-storage'],
    'farm.stable': ['stable', 'Farm stable', 'estatestall'],
    'farm.animal': ['animal', 'Farm animal', 'estateanimal'],
    'farm.cargo': ['cargo', 'Animal cargo', 'farm-cargo'],
    'field.lesson': ['lesson', 'Field lesson', 'farm-lesson'],
    'field.teaching': ['practice', 'Nursery practice', 'farmnursery'],
    'field.guide': ['guide', 'Field guide', 'farm-guide'],
    'field.reports': ['reports', 'Field reports', 'farm-reports'],
    'field.taming': ['tame', 'Taming', 'farmwild']
  };
  const rejection = reason => ({ status: 'rejected', reason, changes: [], receipt: null, nextFocusId: null });
  const ids = Object.fromEntries(Object.entries(routes).map(([id, [view]]) => [view, id]));
  const commands = [
    { id: 'open-farm', label: 'Open', role: 'secondary', command: 'open-farm' },
    { id: 'farm-command', label: 'Choose', role: 'secondary', command: 'farm-command' },
    { id: 'farm-apply', label: 'Confirm', role: 'primary', command: 'farm-apply' },
    { id: 'farm-cancel', label: 'Cancel', role: 'secondary', command: 'farm-cancel' },
    { id: 'farm-service', label: 'Open service', role: 'secondary', command: 'farm-service' }
  ];

  function create(host) {
    const drafts = new Map(), pending = new Set(), messages = new Map();
    const context = entry => {
      const live = host.context(entry);
      if (live.reason) return live;
      const [view] = routes[entry.pageId];
      const model = host.describe({ ...live, view, params: entry.params ?? {} });
      return model ? { ...live, view, model } : rejection('This farm page is unavailable.');
    };
    const pageId = view => ids[view];
    function guard(entry) {
      if (pending.has(entry.instanceId)) return { status: 'block', reason: 'Finishing this action.' };
      const draft = drafts.get(entry.instanceId);
      return draft ? { status: 'confirm', reason: 'Discard this choice?', key: draft.id } : { status: 'allow' };
    }
    function visible(binding) {
      return {
        id: binding.destination ? 'open-farm' : 'farm-command', targetId: binding.id, label: binding.label,
        icon: binding.icon, enabled: !binding.reason, reason: binding.reason
      };
    }
    const pages = Object.entries(routes).map(([id, [mode, title, variant]]) => ({
      id, owner: 'D-H', title, entryPoints: mode === 'lesson' ? [variant, 'fieldcat'] : [variant], sections: [],
      family: ['guide', 'lesson'].includes(mode) ? 'fieldGuide' :
        mode === 'reports' ? 'report' : ['chest', 'cargo'].includes(mode) ? 'inventory' : 'activity',
      inputMode: 'menu', slots: ['details', 'dock'], actions: commands,
      states: ['ready', 'locked', 'empty', 'interrupted'], fixtures: [variant + '.live'],
      availability: entry => !context(entry).reason, provider: view, exitPolicy: { close: 'guarded', guard }
    }));
    function view(entry) {
      const live = context(entry), draft = drafts.get(entry.instanceId);
      if (live.reason) return { message: live.reason, rows: [], actions: [] };
      const { title, summary, details, note, icon, balance, rows = [], actions = [] } = live.model;
      return {
        title, summary, details, note, detailIcon: icon, balance, listKind: 'inventory', actionLayout: 'list',
        message: messages.get(entry.instanceId),
        rows: rows.map(row => ({ ...row, actionId: row.destination ? 'open-farm' : 'farm-command',
          enabled: !row.reason })),
        actions: [...actions.map(visible), ...(host.services?.(entry) ?? []).map(service => ({
          ...service, id: 'farm-service', targetId: service.id
        }))],
        dock: draft && { summary: draft.label, actions: [
          { id: 'farm-cancel', label: 'Cancel' }, { id: 'farm-apply', label: 'Confirm', enabled: !pending.has(entry.instanceId),
            reason: 'Finishing this action.' }
        ] }
      };
    }
    function dispatch(id, target, entry) {
      if (pending.has(entry.instanceId)) return rejection('Finishing this action.');
      const draft = drafts.get(entry.instanceId);
      if (id === 'farm-cancel' && draft) {
        drafts.delete(entry.instanceId);
        return { status: 'updated' };
      }
      const live = context(entry);
      if (live.reason) return live;
      if (id === 'farm-service') {
        const service = host.services?.(entry).find(item => item.id === target);
        return service && service.enabled !== false ? host.performService(entry,target) :
          rejection(service?.reason ?? 'This service is unavailable.');
      }
      const binding = [...(live.model.rows ?? []), ...(live.model.actions ?? [])]
        .find(item => item.id === (id === 'farm-apply' ? draft?.id : target));
      if (!binding || binding.reason) return rejection(binding?.reason ?? 'This action is unavailable.');
      if (id === 'open-farm' && binding.destination) {
        const page = pageId(binding.destination.view);
        return page ? host.push(entry, page, binding.destination.params ?? {}) : rejection('This page is unavailable.');
      }
      if (id !== 'farm-command' && id !== 'farm-apply' || !binding.command) return rejection('This action is unavailable.');
      if (id !== 'farm-apply' && binding.confirm) {
        drafts.set(entry.instanceId, binding);
        return { status: 'updated' };
      }
      if (id === 'farm-apply' && (!draft || !binding.confirm ||
        JSON.stringify(draft.command) !== JSON.stringify(binding.command))) {
        return rejection('This choice changed. Review it again.');
      }
      pending.add(entry.instanceId);
      return Promise.resolve().then(() => host.execute(entry, live.view, binding)).then(result => {
        if (result?.reason) messages.set(entry.instanceId, result.reason);
        else messages.delete(entry.instanceId);
        if (result?.status !== 'rejected') drafts.delete(entry.instanceId);
        return result;
      }).finally(() => pending.delete(entry.instanceId));
    }
    return { pages, view, dispatch, discard(entry) {
      drafts.delete(entry.instanceId);
      messages.delete(entry.instanceId);
    } };
  }

  function createHost(game) {
    let contact;
    const screen = game.screen;
    function context(entry) {
      const live = game.scope();
      if (!contact || contact.actor !== game.actor() || !game.canUse(contact.entity, entry) ||
        !['actorId', 'worldId', 'sessionId'].every(key => live[key] != null && live[key] === entry[key]) ||
        !['contactId', 'npcId'].every(key => contact.fields[key] === entry[key])) {
        return rejection('This farm contact is no longer available.');
      }
      return { entity: contact.entity };
    }
    const navigation = () => game.navigation();
    function current(entry) {
      return navigation().current()?.instanceId === entry.instanceId && !context(entry).reason;
    }
    function leaveWhenIdle(entry, destination = 'close') {
      setTimeout(() => {
        if (navigation().current()?.instanceId === entry.instanceId) navigation()[destination]();
      }, 0);
    }
    function finish(entry, view, binding, value) {
      if (!current(entry) && !game.isFormFor?.(entry)) return rejection('This farm action is no longer active.');
      const { entity } = context(entry);
      const result = screen.registeredCommand(entity, view, entry.params ?? {}, binding.command, value);
      if (typeof result === 'string') return rejection(result);
      if (result === true) {
        game.refreshField?.();
        if (binding.command.op === 'ride' || binding.command.op === 'endTame') leaveWhenIdle(entry);
        if (binding.command.op === 'release') leaveWhenIdle(entry, 'back');
        return { status: 'committed', nextFocusId: binding.id };
      }
      if (result?.command?.kind === 'seed-ready') {
        game.feedback?.(result.message);
        leaveWhenIdle(entry);
        return { status: 'updated' };
      }
      if (!result?.command) return rejection('This action is unavailable.');
      const activity = game.activity(entry, result.command, result.frame);
      if (result.command.kind === 'placement' && activity?.route === 'close') leaveWhenIdle(entry);
      return activity;
    }
    function enter(entity, view, fields, params, method) {
      const pageId = ids[view];
      if (!pageId || !game.canUse(entity, { pageId, params })) return rejection('This farm page is unavailable.');
      contact = { actor: game.actor(), entity, fields };
      return navigation()[method]({ ...game.scope(), ...fields, pageId, params });
    }
    return {
      context,
      services: game.services,
      performService: game.performService,
      describe: ({ entity, view, params }) => screen.registeredFarm(entity, view, params),
      push(entry, pageId, params) {
        if (!current(entry)) return rejection('This farm page is no longer active.');
        return navigation().push({ ...game.scope(), ...contact.fields, pageId, params });
      },
      execute(entry, view, binding) {
        if (!current(entry)) return rejection('This farm action is no longer active.');
        if (binding.command.kind !== 'form') return finish(entry, view, binding);
        return game.form(entry, {
          title: binding.label, type: binding.command.form, minimum: 1, maximumLength: 32,
          label: view === 'funds' ? 'Gold' : binding.command.form === 'name' ? 'Name' : 'Units',
          confirmLabel: binding.label
        }, value => finish(entry, view, binding, value));
      },
      open: (entity, view, fields, params = {}) => enter(entity, view, fields, params, 'open'),
      openChild: (entity, view, fields, params = {}) => enter(entity, view, fields, params, 'push')
    };
  }
  return { create, createHost, routes };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuFarm;
