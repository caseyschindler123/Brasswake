
/* Character projections supplied by the progression and technique owners. */
const MenuCharacter = (() => {
  const sections = [['attributes', 'Attributes'], ['skills', 'Skills'], ['techniques', 'Tome'], ['sql', 'SQL'], ['ledger','Ledger'],
    ['stats', 'Statistics'], ['development', 'Development']]
    .map(([id, label]) => ({ id, label, actionId: 'character.section' }));
  const mainSections = sections.slice(0,5).filter(section=>section.id!=='techniques').map(section => section.id);
  const loadoutSections = [['item','Item'], ['weapon','Weapon'], ['skill','Skill'], ['action','Ability']]
    .map(([id, label]) => ({ id, label, actionId: 'character.loadoutSection' }));
  const validSlot = value => Number.isInteger(value) && value >= 0 && value < 8;
  const ops = new Set(['points.stage', 'points.set', 'points.reset', 'points.review', 'points.confirm',
    'points.retrain', 'points.batch', 'points.split', 'quickbar.filter', 'quickbar.bind', 'quickbar.move', 'quickbar.clear',
    'quickbar.use', 'quickbar.assign', 'mount.toggle']);
  const reject = reason => ({ status: 'rejected', changes: [], reason });
  const action = (id, label, role, destination) => ({ id, label, role, command: id,
    ...(destination ? { destination } : {}) });

  function create(host) {
    const pointInputs = new Map();
    const reviews = new Map();
    function splitWorkspace(entry, record) {
      const id = entry.instanceId;
      const { points, axes, maces } = record.split;
      if (reviews.has(id)) return reviews.get(id);
      const inputs = new Map();
      const review = { id:'weapon-review-'+id, inputs,
        mount(slot) {
          const doc = slot.ownerDocument, fields = doc.createElement('div'), left = doc.createElement('output');
          fields.className = 'development-inputs';
          const update = () => {
            const used = [...inputs.values()].reduce((total,input) => total+input.valueAsNumber,0);
            left.textContent = Number.isSafeInteger(used) && used <= points ? 'Swordsmanship · '+(points-used) : 'Choose up to '+points+' points.';
          };
          for (const [name,label,available] of [['axes','Axe Fighting',axes],['maces','Mace Fighting',maces]]) {
            if (!available) continue;
            const field = doc.createElement('label'), input = doc.createElement('input');
            field.textContent = label;
            Object.assign(input,{type:'number',min:'0',max:String(points),step:'1',value:'0',inputMode:'numeric'});
            inputs.set(name,input);
            input.addEventListener('input',update);
            field.append(input);
            fields.append(field);
          }
          update();
          fields.append(left);
          slot.append(fields);
        },
        dispose() { reviews.delete(id); }
      };
      reviews.set(id,review);
      return review;
    }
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
    function inlineCommands(row, points) {
      return (row.actions ?? []).flatMap(command => {
        const base = {id:'character.command',targetId:JSON.stringify([row.id,command.id]),
          accessibleLabel:command.label+' · '+row.label,enabled:!command.reason,reason:command.reason};
        if (command.operation === 'quickbar.bind') return [{...base,skillBind:row.id,icon:row.icon,label:''}];
        if (points && command.operation === 'points.stage')
          return [{...base,label:command.ref.amount > 0 ? '+' : '−'}];
        return [];
      });
    }

    function referenceWorkspace(record) {
      const {card,pages} = record;
      let root;
      return {id:'reference-'+record.id+JSON.stringify([card,pages]),
        mount(slot) {
          const add = (parent,tag,content) => {
            const node = slot.ownerDocument.createElement(tag);
            if (content != null) node.textContent = content;
            parent.append(node);
            return node;
          };
          root = add(slot,'div');
          root.className = 'character-reference';
          const showPages = () => {
            const active = pages.find(page=>page.active);
            add(root,'strong',active ? 'In use · '+active.name+' · '+active.circle+' Circle' : 'No pages learned');
            for (const circle of new Set(pages.map(page=>page.circle))) {
              const pair = pages.filter(page=>page.circle===circle);
              const fold = add(root,'details');
              fold.open = active ? pair.includes(active) : pair.includes(pages[0]);
              add(fold,'summary',circle+' Circle · '+pair.filter(page=>page.learned).length+'/2');
              for (const page of pair) {
                const line = add(fold,'p');
                add(line,'strong',page.name);
                add(line,'span',page.hint);
              }
            }
          };
          if (!card) return showPages();
          const facts = add(root,'dl');
          for (const [label,value] of card.facts) {
            const cell = add(facts,'div');
            add(cell,'dt',label);
            add(cell,'dd',value);
          }
          for (const {label,value,goal} of card.ranks) {
            const caption = add(root,'label',label+' · '+Number(value.toFixed(1))+' / '+goal);
            const bar = add(caption,'progress');
            bar.max = Math.max(1,goal);
            bar.value = value;
          }
          if (card.reason) add(root,'strong',card.reason);
          add(root,'p',card.source);
          add(root,'p',card.policy);
          if (pages) showPages();
        },
        dispose() { root?.remove(); }
      };
    }

    function mountRank(slot,rank) {
      const add=(parent,tag,value)=>{
        const element=slot.ownerDocument.createElement(tag);
        if(value!=null)element.textContent=value;
        parent.append(element);
        return element;
      };
      const body=add(slot,'div');
      body.className='character-reference rank-guide';
      const heading=add(body,'label',(rank.after===rank.count?rank.count:rank.count+' → '+rank.after+' staged')+' / '+rank.cap);
      const meter=add(heading,'progress');
      meter.max=Math.max(1,rank.cap);meter.value=rank.after;
      add(body,'p',rank.description);
      if(rank.facts.length){
        const facts=add(body,'div');
        facts.className='rank-effects';
        for(const [name,value,next] of rank.facts){
          const line=add(facts,'div');
          add(line,'span',name);add(line,'strong',value);
          if(rank.next&&next!=null)add(line,'small',rank.next+' point → '+next);
        }
      }
      return ()=>{
        if(!rank.moves.length)return;
        add(body,'strong',rank.after===rank.count?'Progression':'Progression with staged points');
        for(const move of rank.moves){
          const fold=add(body,'div'),summary=add(fold,'button');
          fold.className='rank-step';
          summary.type='button';
          summary.setAttribute('aria-expanded','false');
          const art=add(summary,'span');
          if(move.tome)MenuInventory.paintKitArt(art,'tome:'+move.tome);
          else MenuQuickbar.paintAction(art,MenuQuickbar.actionIcon(move.id));
          add(summary,'b',move.rank);
          add(summary,'span',move.name);
          add(summary,'small',move.status);
          const description=add(fold,'div',move.description);
          description.hidden=true;
          summary.addEventListener('click',()=>{
            description.hidden=!description.hidden;
            summary.setAttribute('aria-expanded',String(!description.hidden));
          });
        }
      };
    }

    function pointWorkspace(entry, record) {
      if (!record?.points) return;
      const id = entry.instanceId;
      const version='point-count-'+id+JSON.stringify(record.rankDetail);
      if (pointInputs.get(id)?.id===version) return pointInputs.get(id);
      const point = {
        id: version,
        mount(slot) {
          const finish=record.rankDetail&&mountRank(slot,record.rankDetail);
          const label = slot.ownerDocument.createElement('label');
          label.textContent = record.points.label;
          const input = slot.ownerDocument.createElement('input');
          input.type = 'number';
          input.min = '0';
          input.step = '1';
          input.inputMode = 'numeric';
          input.value = String(record.points.staged || 1);
          label.append(input);
          label.className='rank-allocation';
          if(!record.rankDetail || record.rankDetail.room>0 || record.points.staged){
            const guide=slot.querySelector?.('.rank-guide');
            (guide||slot).append(label);
          }
          finish?.();
          point.input = input;
        },
        dispose() { if(pointInputs.get(id)===point)pointInputs.delete(id); }
      };
      pointInputs.set(id, point);
      return point;
    }
    function source(entry) {
      const picker = entry.pageId === 'character.loadout';
      const section = picker ? 'techniques' : entry.params?.sourceSection ?? entry.section ?? 'skills';
      const model = host.readCharacter(section, entry);
      const record = model.rows.find(row => row.id === entry.params?.recordId);
      const rows = model.rows;
      return { model, record, section, picker, rows, inlinePoints: section === 'attributes' || model.inlinePoints };
    }

    function commands(model, record) {
      return (record ? record.actions : model.actions) ?? [];
    }

    function view(entry) {
      const { model, record, section, picker, rows, inlinePoints } = source(entry);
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
      const dock = commands(model, record).filter(command => ops.has(command.operation)&&
        !(record?.rankDetail&&command.reason&&['points.stage','points.set'].includes(command.operation))).map(command => ({
        id: 'character.command', targetId: command.id, label: command.label,
        enabled: !command.reason, reason: command.reason, primary: command.primary,
        pressed: command.operation === 'quickbar.filter' ? !!command.primary : undefined
      }));
      const pointBudget = !detail && !picker && !model.retraining ? model.pointBudget : undefined;
      if (!detail && model.retraining) dock.push({ id: 'character.batch', label: 'Reclaim from several' });
      if (!detail && model.review) dock.push({ id: 'character.review', label: 'Review changes', primary: true });
      return {
        section: detail ? undefined : picker ? entry.section : section,
        availableSections: detail ? undefined : picker ? entry.params.binding ? ['item'] : undefined :
          mainSections.includes(section) ? mainSections : [section],
        title: detail ? record.label : picker ? entry.params.binding ? 'Choose a slot' : 'Slot ' + (entry.params.slot + 1) :
          model.tomeTitle || (section === 'stats' ? 'Statistics' : section === 'development' ? 'Development' :
          entry.params?.retrain ? 'Retrain points' : entry.params?.development ? 'Character development' : 'Character'),
        subtitle: detail ? record.subtitle : model.subtitle,
        summary: detail ? record.summary : pointBudget ? model.overview : model.summary,
        details: detail ? record.rankDetail ? undefined : record.details : model.details,
        detailIcon: record?.icon,
        workspace: detail ? record.split ? splitWorkspace(entry,record) :
          record.card || record.pages ? referenceWorkspace(record) : pointWorkspace(entry, record) : undefined,
        listKind: model.grid ? 'catalogue' : 'progress', tome:!!model.tomeTitle && !detail,
        pointBudget,
        collapsibleGroups: !!pointBudget && section === 'skills',
        rows: detail ? [] : rows.map(row => {
          const added = pointBudget ? row.points?.staged || 0 : 0;
          const attribute = pointBudget && section === 'attributes' && row.points;
          return {
            id: row.id, label: attribute ? row.id.toUpperCase() : row.label,
            accessibleLabel: attribute ? row.label : undefined, count: added ? row.count + added : row.count,
            note: pointBudget && row.points ? (added ? '+' + added : undefined) : row.note,
            icon: pointBudget && section === 'skills' ? undefined : row.icon, selected: row.selected, group: row.group,
            actionId: picker ? 'character.loadout' : 'character.inspect',
            inlineActions: pointBudget ? inlineCommands(row,inlinePoints) : undefined
          };
        }),
        message: picker && !rows.length ? 'Nothing available in this category.' : model.message,
        dock: dock.length ? { actions: dock } : undefined
      };
    }

    function dispatch(id, target, entry) {
      if (!host.available(entry)) return reject('This character view is unavailable.');
      const { model, record, section, picker, rows, inlinePoints } = source(entry);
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
      if (id === 'character.loadout' && picker) {
        const choice = rows.find(row => row.id === target);
        if (!choice?.assignment) return reject('This slot has changed.');
        return host.execute({type:'character.command',operation:'quickbar.assign',section,ref:choice.assignment},entry);
      }
      if (id === 'character.inspect' && entry.pageId === 'character') {
        const row = rows.find(row => row.id === target);
        if (!row) return reject('This character record has changed.');
        if (row.route) return host.route({type:'push',...row.route},entry);
        return host.route({ type: 'push', pageId: 'character.detail',
          params: { sourceSection: section, recordId: target, ...(entry.params?.tomeSkill?{tomeSkill:entry.params.tomeSkill}:{}) } }, entry);
      }
      if (id === 'character.review' && entry.pageId === 'character' && model.review) {
        return host.route({ type: 'push', pageId: 'character.review', params: { sourceSection: section } }, entry);
      }
      if (id !== 'character.command' || (entry.pageId === 'character.detail' && !record)) {
        return reject('This character action is unavailable.');
      }
      const offered = entry.pageId === 'character.review' ? [model.review?.confirm].filter(Boolean) : commands(model, record);
      let command = offered.find(candidate => candidate.id === target);
      if (!command && entry.pageId === 'character' && !model.retraining && model.pointBudget) {
        command = rows.flatMap(row => (row.actions ?? []).filter(candidate =>
          (candidate.operation === 'quickbar.bind' || (inlinePoints && candidate.operation === 'points.stage')) &&
          JSON.stringify([row.id,candidate.id]) === target))[0];
      }
      if (!command || !ops.has(command.operation) || command.reason) {
        return reject(command?.reason || 'This character action has changed.');
      }
      let ref = command.ref;
      if (command.operation === 'points.split') {
        const inputs = reviews.get(entry.instanceId)?.inputs;
        if (!inputs || !record?.split) return reject('Review your weapon skills first.');
        const axes = inputs.get('axes')?.valueAsNumber ?? 0;
        const maces = inputs.get('maces')?.valueAsNumber ?? 0;
        const swords = record.split.points-axes-maces;
        if (![swords,axes,maces].every(n => Number.isSafeInteger(n) && n >= 0))
          return reject('Choose whole points within your current total.');
        ref = {swords,axes,maces};
      }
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
          action('character.review', 'Review changes', 'primary', 'character.review'),
          action('character.batch', 'Reclaim from several', 'secondary', 'character.retrainBatch'), change] },
      { ...base, id: 'character.loadout', title: 'Action slots', entryPoints: ['hud.action-slot', 'character.loadout'],
        availability: entry => (validSlot(entry.params?.slot) || !!entry.params?.binding) && host.available(entry),
        sections: loadoutSections, actions: [action('character.loadoutSection', 'Choose type', 'section'),
          action('character.loadout', 'Assign', 'secondary'), change] },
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

  return { create, pointRecords, actionButton, contextAction };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuCharacter;
