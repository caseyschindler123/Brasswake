
/* Character projections supplied by the progression and technique owners. */
const MenuCharacter = (() => {
  const sections = [['skills', 'Skills'], ['attributes', 'Attributes'], ['techniques', 'Techniques'],
    ['stats', 'Statistics'], ['development', 'Development']]
    .map(([id, label]) => ({ id, label, actionId: 'character.section' }));
  const loadoutSections = [['swords', 'Swords'], ['fencing', 'Fencing'], ['archery', 'Archery'],
    ['magery', 'Magery'], ['utility', 'Utility']].map(([id, label]) => ({ id, label, actionId: 'character.loadoutSection' }));
  const validSlot = value => Number.isInteger(value) && value >= 0 && value < 4;
  const ops = new Set(['points.stage', 'points.set', 'points.reset', 'points.review', 'points.confirm',
    'points.retrain', 'points.batch', 'technique.assign', 'technique.clear', 'technique.supply', 'mount.toggle']);
  const reject = reason => ({ status: 'rejected', changes: [], reason });
  const action = (id, label, role, destination) => ({ id, label, role, command: id,
    ...(destination ? { destination } : {}) });

  function create(host) {
    const pointInputs = new Map();
    const batches = new Map();
    function batchWorkspace(entry, rows) {
      const id = entry.instanceId;
      if (batches.has(id)) return batches.get(id);
      const inputs = new Map();
      const workspace = { id: 'retrain-batch-' + id, inputs,
        mount(slot) {
          const fields = slot.ownerDocument.createElement('div');
          fields.className = 'development-inputs';
          for (const row of rows.filter(row => row.points?.max > 0)) {
            const label = slot.ownerDocument.createElement('label');
            label.textContent = row.label + ' · ' + row.count;
            const input = slot.ownerDocument.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.max = String(row.points.max);
            input.step = '1';
            input.inputMode = 'numeric';
            input.value = String(row.points.staged);
            label.append(input);
            fields.append(label);
            inputs.set(row.id,input);
          }
          slot.append(fields);
        },
        dispose() { batches.delete(id); }
      };
      batches.set(id,workspace);
      return workspace;
    }
    const inlineCommands = row => (row.actions ?? []).filter(command => command.operation === 'points.stage')
      .map(command => ({ id: 'character.command', targetId: JSON.stringify([row.id,command.id]),
        label: command.ref.amount > 0 ? '+' : '−', accessibleLabel: command.label + ' · ' + row.label,
        enabled: !command.reason, reason: command.reason }));

    function pointWorkspace(entry, record) {
      if (!record?.points) return;
      const id = entry.instanceId;
      if (pointInputs.has(id)) return pointInputs.get(id);
      const point = {
        id: 'point-count-' + id,
        mount(slot) {
          const label = slot.ownerDocument.createElement('label');
          label.textContent = record.points.label;
          const input = slot.ownerDocument.createElement('input');
          input.type = 'number';
          input.min = '0';
          input.step = '1';
          input.inputMode = 'numeric';
          input.value = String(record.points.staged || 1);
          label.append(input);
          slot.append(label);
          point.input = input;
        },
        dispose() { pointInputs.delete(id); }
      };
      pointInputs.set(id, point);
      return point;
    }
    function source(entry) {
      const picker = entry.pageId === 'character.loadout';
      const section = picker ? 'techniques' : entry.params?.sourceSection ?? entry.section ?? 'skills';
      const model = host.readCharacter(section, entry);
      const record = model.rows.find(row => row.id === entry.params?.recordId);
      const rows = picker ? model.rows.filter(row => row.discipline === entry.section) : model.rows;
      return { model, record, section, picker, rows };
    }

    function commands(model, record) {
      return (record ? record.actions : model.actions) ?? [];
    }

    function view(entry) {
      const { model, record, section, picker, rows } = source(entry);
      if (entry.pageId === 'character.review') {
        return model.review ? { title: model.review.title, details: model.review.details,
          dock: { actions: [{ id: 'character.command', targetId: model.review.confirm.id,
            label: 'Confirm', primary: true, enabled: !model.review.confirm.reason,
            reason: model.review.confirm.reason }] } }
          : { message: 'These point changes are no longer available.' };
      }
      if (entry.pageId === 'character.retrainBatch') {
        return model.retraining ? { summary: model.summary, workspace: batchWorkspace(entry, rows),
          dock: { actions: [{ id: 'character.command', targetId: 'batch-reclaim', label: 'Stage changes' }] } }
          : { message: 'This retraining charge is unavailable.' };
      }
      const detail = entry.pageId === 'character.detail';
      if (detail && !record) return { message: 'This character record is no longer available.' };
      const dock = commands(model, record).filter(command => ops.has(command.operation)).map(command => ({
        id: 'character.command', targetId: command.id, label: command.label,
        enabled: !command.reason, reason: command.reason, primary: command.primary
      }));
      const pointBudget = !detail && !picker && !model.retraining ? model.pointBudget : undefined;
      if (!detail && model.retraining) dock.push({ id: 'character.batch', label: 'Reclaim from several' });
      if (!detail && model.review) dock.push({ id: 'character.review', label: 'Review changes', primary: true });
      return {
        section: detail ? undefined : picker ? entry.section : section,
        title: detail ? record.label : picker ? 'Action slot ' + (entry.params.slot + 1) :
          entry.params?.retrain ? 'Retrain points' : entry.params?.development ? 'Character development' : 'Character',
        subtitle: detail ? record.subtitle : model.subtitle,
        summary: detail ? record.summary : pointBudget ? undefined : model.summary,
        details: detail ? record.details : model.details,
        detailIcon: record?.icon,
        workspace: detail ? pointWorkspace(entry, record) : undefined,
        listKind: 'progress',
        pointBudget,
        collapsibleGroups: !!pointBudget && section === 'skills',
        rows: detail ? [] : rows.map(row => {
          const added = pointBudget ? row.points?.staged || 0 : 0;
          return {
            id: row.id, label: row.label, count: added ? row.count + added : row.count,
            note: pointBudget ? (added ? '+' + added : undefined) : row.note,
            icon: row.icon, selected: row.selected, group: row.group,
            actionId: validSlot(row.slot) ? 'character.loadout' : 'character.inspect',
            inlineActions: !picker && !model.retraining && model.inlinePoints ? inlineCommands(row) : undefined
          };
        }),
        message: picker && !rows.length ? 'No techniques learned in this discipline yet.' : model.message,
        dock: dock.length ? { actions: dock } : undefined
      };
    }

    function dispatch(id, target, entry) {
      if (!host.available(entry)) return reject('This character view is unavailable.');
      const { model, record, section, picker, rows } = source(entry);
      if (id === 'character.batch' && entry.pageId === 'character' && model.retraining)
        return host.route({ type: 'push', pageId: 'character.retrainBatch', params:{ sourceSection:section } },entry);
      if (entry.pageId === 'character.retrainBatch' && id === 'character.command' && target === 'batch-reclaim' && model.retraining) {
        const inputs = batches.get(entry.instanceId)?.inputs;
        if (!inputs?.size) return reject('No ranks can be reclaimed.');
        const values = [...inputs].map(([rank,input]) => [rank,input.valueAsNumber]);
        if (values.some(([,value]) => !Number.isSafeInteger(value) || value < 0))
          return reject('Choose whole numbers of points.');
        return host.execute({ type:'character.command', operation:'points.batch', section,
          ref:{ values:Object.fromEntries(values) } },entry);
      }
      if (id === 'character.loadoutSection' && picker && loadoutSections.some(group => group.id === target)) {
        return host.route({ type: 'section', section: target }, entry);
      }
      if (id === 'character.loadout' && entry.pageId === 'character' && section === 'techniques') {
        const slot = rows.find(row => row.id === target)?.slot;
        if (!validSlot(slot)) return reject('This action slot has changed.');
        return host.route({ type: 'push', pageId: 'character.loadout', section: model.preferredDiscipline,
          params: { slot } }, entry);
      }
      if (id === 'character.inspect' && (entry.pageId === 'character' || picker)) {
        if (!rows.some(row => row.id === target && !validSlot(row.slot))) return reject('This character record has changed.');
        return host.route({ type: 'push', pageId: 'character.detail',
          params: { sourceSection: section, recordId: target, ...(picker ? { slot: entry.params.slot } : {}) } }, entry);
      }
      if (id === 'character.review' && entry.pageId === 'character' && model.review) {
        return host.route({ type: 'push', pageId: 'character.review', params: { sourceSection: section } }, entry);
      }
      if (id !== 'character.command' || (entry.pageId === 'character.detail' && !record)) {
        return reject('This character action is unavailable.');
      }
      const offered = entry.pageId === 'character.review' ? [model.review?.confirm].filter(Boolean) : commands(model, record);
      let command = offered.find(candidate => candidate.id === target);
      if (!command && entry.pageId === 'character' && model.inlinePoints && !model.retraining) {
        command = rows.flatMap(row => (row.actions ?? []).filter(candidate =>
          candidate.operation === 'points.stage' && JSON.stringify([row.id,candidate.id]) === target))[0];
      }
      if (!command || !ops.has(command.operation) || command.reason) {
        return reject(command?.reason || 'This character action has changed.');
      }
      let ref = command.ref;
      if (command.operation === 'points.set') {
        const count = pointInputs.get(entry.instanceId)?.input?.valueAsNumber;
        if (!Number.isSafeInteger(count) || count < 0) return reject('Choose whole numbers of points.');
        ref = { ...ref, amount: count };
      }
      return host.execute({
        type: 'character.command', operation: command.operation, ref,
        section, recordId: record?.id, returnFocusId: command.id, ...(target !== command.id && {returnFocusTarget:target})
      }, entry);
    }

    const change = action('character.command', 'Change', 'secondary');
    const base = {
      owner: 'E', family: 'character', availability: entry => host.available(entry),
      provider: view, inputMode: 'menu', slots: ['details', 'dock'],
      exitPolicy: { close: 'guarded', guard: (entry, request) => host.guardCharacter(entry, request) },
      states: ['ready', 'locked', 'draft'], fixtures: ['character.progress', 'character.draft']
    };
    return { view, dispatch, pages: [
      { ...base, id: 'character', title: 'Character', entryPoints: ['hud.character', 'character.detail'],
        sections, actions: [action('character.section', 'Section', 'section'),
          action('character.inspect', 'Inspect', 'secondary', 'character.detail'),
          action('character.loadout', 'Choose action', 'secondary', 'character.loadout'),
          action('character.review', 'Review changes', 'primary', 'character.review'),
          action('character.batch', 'Reclaim from several', 'secondary', 'character.retrainBatch'), change] },
      { ...base, id: 'character.loadout', title: 'Action slots', entryPoints: ['hud.action-slot', 'character.loadout'],
        availability: entry => validSlot(entry.params?.slot) && host.available(entry),
        sections: loadoutSections, actions: [action('character.loadoutSection', 'Discipline', 'section'),
          action('character.inspect', 'Inspect', 'secondary', 'character.detail'), change] },
      { ...base, id: 'character.detail', title: 'Character details', entryPoints: ['character.inspect'],
        sections: [], actions: [change], inputMode: 'workspace', slots: ['details', 'dock', 'workspace'] },
      { ...base, id: 'character.retrainBatch', title: 'Reclaim points', entryPoints: ['character.batch'],
        sections: [], actions: [change], inputMode: 'workspace', slots: ['details', 'dock', 'workspace'] },
      { ...base, id: 'character.review', title: 'Review point changes', entryPoints: ['character.review'],
        sections: [], actions: [change] }
    ] };
  }

  function pointRecords(model, { label, detail, safe = true, previewEffects = [] }) {
    if (!model.ok) return { rows: [], message: model.reason ?? 'Point changes are unavailable.' };
    const unavailable = 'Find safety before spending points.';
    const command = (rank, step) => ({
      id: 'stage-' + rank.id + '-' + step, label: step > 0 ? 'Add point' : 'Undo point',
      operation: 'points.stage', ref: { mode: model.mode, id: rank.id, step },
      reason: !safe ? unavailable : (step > 0 ? !rank.canStage : !rank.canUndo) ? 'No points available for this change.' : undefined
    });
    return {
      summary: model.remaining + ' points available',
      rows: model.rows.map(rank => ({
        id: rank.id, label: label(rank.id), count: rank.current,
        note: rank.staged ? 'Proposed ' + rank.proposed : undefined, details: detail?.(rank.id),
        actions: [command(rank, 1), ...(rank.canUndo ? [command(rank, -1)] : [])]
      })),
      actions: model.hasDraft ? [{ id: 'reset', label: 'Clear changes', operation: 'points.reset', ref: { mode: model.mode } }] : [],
      review: model.canApply ? {
        title: 'Review point changes',
        details: [...model.rows.filter(rank => rank.staged).map(rank =>
          label(rank.id) + ' · ' + rank.current + ' → ' + rank.proposed), ...previewEffects].join('\n'),
        confirm: { id: 'confirm', operation: 'points.confirm',
          ref: { mode: model.mode, quoteToken: model.quote.quoteToken }, reason: safe ? undefined : unavailable }
      } : undefined
    };
  }

  function actionButton(document, action, { disabled, drawArt }) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = action.slot === null ? 'combat-action basic' : 'combat-action';
    button.disabled = disabled;
    button.dataset.id = action.id;
    if (action.slot !== null) {
      button.dataset.slot = String(action.slot);
      const slot = document.createElement('span');
      slot.className = 'action-slot';
      slot.setAttribute('aria-hidden', 'true');
      slot.textContent = String(action.slot + 1);
      button.append(slot);
    }
    const art = document.createElement('span');
    art.className = 'action-art';
    art.setAttribute('aria-hidden', 'true');
    if (action.id) drawArt(art);
    else art.textContent = '+';
    const label = document.createElement('span');
    label.className = 'action-label';
    label.textContent = action.name;
    const meta = document.createElement('small');
    meta.className = 'action-meta';
    button.append(art, label, meta);
    if (action.id.startsWith('basic.')) {
      const pips = document.createElement('span');
      pips.className = 'attack-pips';
      pips.setAttribute('aria-hidden', 'true');
      pips.hidden = true;
      for (let index = 0; index < 5; index++) pips.append(document.createElement('i'));
      button.append(pips);
    }
    const recovery = document.createElement('span');
    recovery.className = 'action-recovery';
    recovery.setAttribute('aria-hidden', 'true');
    recovery.append(document.createElement('i'));
    button.append(recovery);
    return button;
  }

  function contextAction(document, id) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn sm quiet';
    button.setAttribute('data-a', id === 'rankedconcede' ? id : 'combatbegin');
    if (id !== 'rankedconcede') button.dataset.id = id;
    return button;
  }

  function boostControl(document) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'combat-sql-control';
    button.setAttribute('data-a', 'combatsql');
    const face = document.createElement('span');
    face.textContent = 'SQL';
    button.append(face);
    return button;
  }

  return { create, pointRecords, actionButton, contextAction, boostControl };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuCharacter;
