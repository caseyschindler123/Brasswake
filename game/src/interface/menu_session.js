/* Registered startup, settings and recovery routes. The game owns all mutations. */
const MenuSession = (() => {
  const routes = {
    'start.world': ['Brasswake', 'start.title settings.characters', 'roster.empty roster.populated',
      'world play new retry soundSettings deletePicker deleteWorld saves offline practiceMode crashTesting'],
    'start.character': ['New character', 'start.new', 'creation.details', 'appearance', true],
    'start.appearance': ['Your appearance', 'start.appearance', 'creation.appearance', 'turn walk begin', true],
    'start.delete': ['Delete a character', 'start.deleteCharacter', 'delete.roster', 'deleteCharacter'],
    'start.delete.warning': ['Review deletion', 'start.deleteWarning', 'delete.character delete.world', 'backup verify cancelDelete'],
    'start.delete.verify': ['Final verification', 'start.deleteVerify', 'delete.confirmation', 'delete cancelDelete', true],
    'session.champion': ['Tallyport’s champion', 'trials.finalVictory', 'session.champion.complete', 'carryOn'],
    settings: ['Settings', 'hud.settings onboard.characterMenu start.soundSettings', 'settings.player settings.practice',
      'characters preference saves offline equipment frameReport crashReport', true],
    'settings.offline': ['Offline play', 'start.offline settings.offline', 'offline.status offline.retry', 'download offlineHelp crashReport', true],
    'settings.offline.help': ['Play offline', 'settings.offlineHelp', 'offline.instructions', ''],
    'settings.saves': ['Your saves', 'start.saves settings.saves', 'save.ready save.error save.conflict',
      'save backup import conflict'],
    'settings.saves.backup': ['Back up your save', 'settings.backup start.deleteBackup', 'save.backup', 'saveFile copyPage priorFile', true],
    'settings.saves.code': ['Save code', 'settings.saveCode', 'save.code', 'copy', true],
    'settings.saves.import': ['Load save', 'settings.load start.recoveryImport', 'save.import', 'load checkFile', true],
    'settings.saves.conflict': ['Choose a saved version', 'settings.conflict', 'save.conflict', 'cloudBackup cloudChoose'],
    'settings.saves.recovery': ['Save needs recovery', 'start.recovery', 'save.unreadable', 'rawBackup import saveFile practiceMode'],
    'dev.practice': ['Developer mode', 'dev.start', 'practice.picker', 'practiceGroup scenario practiceExit', true],
    'dev.practice.options': ['Practice options', 'dev.options', 'practice.options', 'practiceStart', true]
  };
  const direct = {
    soundSettings: 'settings',
    new: 'start.character', deletePicker: 'start.delete', saves: 'settings.saves', offline: 'settings.offline',
    offlineHelp: 'settings.offline.help', backup: 'settings.saves.backup', import: 'settings.saves.import',
    conflict: 'settings.saves.conflict', scenario: 'dev.practice.options'
  };
  const afterCommand = {
    appearance: 'start.appearance', copyPage: 'settings.saves.code',
    deleteWorld: 'start.delete.warning', deleteCharacter: 'start.delete.warning', verify: 'start.delete.verify'
  };
  const roots = new Set(['start.world', 'settings.saves.recovery', 'dev.practice']);
  const destructive = new Set(['deleteWorld', 'deleteCharacter', 'verify', 'delete', 'load', 'cloudChoose']);
  const primary = new Set(['play', 'new', 'appearance', 'begin', 'saveFile', 'copy', 'rawBackup', 'practiceStart', 'carryOn']);
  const sections = [1, 2, 3].map(n => ({ id: 'world-' + n, label: 'World ' + n, actionId: 'session.world' }));
  const deny = reason => ({ status: 'rejected', reason });

  function create(host, forms = MenuSessionForms) {
    const workspaces = new Map();
    const pending = new Set();
    function workspaceFor(entry) {
      if (!workspaces.has(entry.instanceId)) {
        const describe = () => {
          const model = host.read(entry)?.form ?? {};
          if (!model.hairstyles) return model;
          const body = workspaces.get(entry.instanceId)?.read().body ??
            model.fields.find(field => field.id === 'body')?.value;
          return { ...model, fields: model.fields.map(field => field.id === 'hairstyle'
            ? { ...field, choices: model.hairstyles[body] ?? [] } : field) };
        };
        workspaces.set(entry.instanceId, forms.create('session-' + entry.instanceId, entry, describe, host,
          (id, target, values) => dispatch(id, target, entry, values)));
      }
      return workspaces.get(entry.instanceId);
    }

    const practiceOpen = new Map();

    function practiceRows(entry, groups, filter) {
      const opened = practiceOpen.get(entry.instanceId) ?? new Set(groups.slice(0, 1).map(group => group.id));
      practiceOpen.set(entry.instanceId, opened);
      return groups.flatMap(group => {
        const rows = group.label.toLowerCase().includes(filter) ? group.rows
          : group.rows.filter(row => row.label.toLowerCase().includes(filter));
        if (!rows.length) return [];
        const expanded = Boolean(filter) || opened.has(group.id);
        return [{
          id: group.id, label: group.label, actionId: 'session.practiceGroup', expanded,
          enabled: !filter, showReason: false, reason: filter ? 'Matching groups are expanded while searching.' : undefined
        }, ...(expanded ? rows : [])];
      });
    }

    function view(entry) {
      const model = host.read(entry);
      if (!model) return { message: 'This screen is no longer available.' };
      const { form, activeWorld, practiceGroups, ...projection } = model;
      if (entry.pageId === 'start.world') projection.section = activeWorld ?? entry.section;
      if (['start.world', 'start.character', 'start.appearance'].includes(entry.pageId)) {
        projection.surface = 'title';
      }
      if (entry.pageId.startsWith('start.') || entry.pageId.startsWith('dev.') || roots.has(entry.pageId)) {
        projection.layout = 'full';
      }
      if (form) {
        projection.workspace = workspaceFor(entry);
        projection.workspace.update();
        if (entry.pageId === 'start.character') {
          const draft = projection.workspace.read();
          const valid = Boolean(draft.name?.replace(/[\u0000-\u001f\u007f]/g, '').trim() &&
            form.fields.find(field => field.id === 'path')?.choices.some(choice => choice.id && choice.id === draft.path));
          if (!valid) projection.actions = projection.actions.map(action => action.id === 'session.appearance'
            ? { ...action, enabled: false, reason: 'Enter a name and choose a class.' } : action);
        }
      }
      if (practiceGroups) {
        const filter = projection.workspace?.read().filter?.trim().toLowerCase() ?? '';
        projection.rows = practiceRows(entry, practiceGroups, filter);
        if (!projection.rows.length) projection.message = 'No matching activities.';
      }
      return projection;
    }

    function push(pageId, params, targetId, entry) {
      return host.route({ type: 'push', pageId, params, returnFocusId: targetId }, entry);
    }

    function offered(model, type, target) {
      const id = 'session.' + type;
      if (type === 'world') return !model.blocked && sections.some(section => section.id === target);
      return [...(model.actions ?? []), ...(model.rows ?? [])].some(item =>
        (item.actionId ?? item.id) === id &&
        (item.actionId ? item.id : item.targetId) === target && item.enabled !== false);
    }

    async function dispatch(id, target, entry, values = workspaces.get(entry.instanceId)?.read() ?? {}) {
      const model = host.read(entry);
      const type = id.startsWith('session.') ? id.slice('session.'.length) : '';
      if (!model || !type || !routes[entry.pageId]?.[3].split(' ').includes(type)) {
        return deny('This session action is unavailable.');
      }
      const form = workspaces.get(entry.instanceId);
      const command = { type, targetId: target || undefined, values, params: entry.params ?? {} };
      if (type === 'checkFile') {
        return model.form?.file ? host.execute(command, entry) : deny('This field is unavailable.');
      }
      if (type === 'preference') {
        const field = model.form?.fields?.find(item => item.live &&
          (item.choiceTarget ? item.choices.some(choice => choice.id === target) : item.id === target));
        if (!field || !Object.hasOwn(values, field.id)) return deny('This preference is unavailable.');
        const value = values[field.id];
        if (field.choiceTarget && value !== target) return deny('Choose a displayed unit.');
        if (field.type === 'checkbox') {
          if (typeof value !== 'boolean') return deny('Choose On or Off.');
          if (value === field.value) return { status: 'ok' };
        }
        if (field.type === 'range' && (value === '' || !Number.isFinite(Number(value)) ||
            Number(value) < field.min || Number(value) > field.max)) return deny('Choose a value within the range.');
        return host.execute(command, entry);
      }
      target ||= undefined;
      const projected = ['appearance', 'practiceGroup', 'scenario'].includes(type) ? view(entry) : model;
      if (!offered(projected, type, target)) return deny('This choice is no longer available.');
      if (type === 'practiceGroup') {
        if (!host.isCurrent(entry)) return deny('This menu changed. Open it again.');
        const opened = practiceOpen.get(entry.instanceId);
        if (opened.has(target)) opened.delete(target);
        else opened.add(target);
        host.changed(entry);
        return { status: 'ok' };
      }
      if (Object.hasOwn(direct, type)) {
        return push(direct[type], target ? { targetId: target } : {}, target, entry);
      }
      if (type === 'copy') return form?.copy() ?? deny('Save code is unavailable.');
      if (pending.has(entry.instanceId)) return { status: 'busy' };
      pending.add(entry.instanceId);
      try {
        const result = await host.execute(command, entry);
        if (result?.status !== 'ok') {
          if (result?.reason) form?.setStatus(result.reason);
          return result ?? deny('This action could not be completed.');
        }
        form?.setStatus(result.message);
        if (Object.hasOwn(afterCommand, type)) {
          return push(afterCommand[type], result.params ?? {}, target, entry);
        }
        return result;
      } finally {
        pending.delete(entry.instanceId);
      }
    }

    const pages = Object.entries(routes).map(([id, [title, entries, fixtures, names, workspace]]) => ({
      id, title, owner: 'K', provider: view, availability: host.available,
      family: id.startsWith('start.') && workspace ? 'character' : 'directory',
      entryPoints: entries.split(' '), fixtures: fixtures.split(' '), states: ['ready', 'unavailable'],
      sections: id === 'start.world' ? sections : [],
      ...(id === 'start.world' ? { defaultSection: 'world-1' } : {}),
      inputMode: workspace ? 'workspace' : 'menu',
      slots: workspace ? ['workspace'] : id === 'session.champion' ? ['details'] : [],
      exitPolicy: roots.has(id) ? {
        close: 'guarded', guard: (_, request) => ['back', 'close'].includes(request.operation)
          ? { status: 'blocked', reason: 'Choose how to continue from this screen.' } : undefined
      } : { close: 'scene' },
      actions: names.split(' ').filter(Boolean).map(type => ({
        id: 'session.' + type, command: 'session.' + type,
        label: type === 'world' ? 'World' : type.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase()),
        role: type === 'world' ? 'section' : destructive.has(type) ? 'destructive' : primary.has(type) ? 'primary' : 'secondary',
        ...((direct[type] ?? afterCommand[type]) ? { destination: direct[type] ?? afterCommand[type] } : {})
      }))
    }));
    return { pages, view, dispatch, discard(entry) {
      workspaces.delete(entry.instanceId);
      pending.delete(entry.instanceId);
      practiceOpen.delete(entry.instanceId);
    } };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSession;
