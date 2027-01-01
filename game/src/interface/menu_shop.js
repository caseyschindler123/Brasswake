/* Registered offers, bank transfers and stable services. */
const MenuShop = (() => {
  const entries = {
    'shop.special-sales': ['Scrolls and charter goods', 'special-sales'],
    'shop.circle-pages': ['Pages for sale', 'circle-pages'],
    'shop.workshop-supplies': ['Workshop supplies', 'workshop-supplies'],
    'field.supplies': ['Field supplies', 'field-supplies'],
    'services.stable': ['Stable', 'stablekeep'],
    'services.bank': ['Bank', 'banker']
  };
  const reviewPage = 'shop.offer';
  const bankGearPage = 'bank.gear';
  const bankProtectionPage = 'bank.protection';
  const action = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const section = (id, label) => ({ id, label, actionId: 'section' });
  const common = [action('inspect', 'Inspect', 'secondary', reviewPage), action('service', 'Open service')];
  const bankSections = [section('bank', 'Bank'), section('bag', 'Bag')];
  const bankActions = [action('section', 'Section', 'section'), action('bank-select', 'Select item'),
    action('bank-focus', 'Adjust selected amount'), action('bank-sort', 'Organize'),
    action('bank-protection', 'Protection', 'secondary', bankProtectionPage),
    action('inspect-bank-gear', 'Inspect gear', 'secondary', bankGearPage),
    action('deposit', 'Deposit', 'primary'), action('withdraw', 'Withdraw', 'primary'),
    action('less', '−'), action('more', '+'), action('all', 'All'), action('amount', 'Enter amount')];
  const rejected = reason => ({ status: 'rejected', reason, changes: [], receipt: null, nextFocusId: null });
  const updated = nextFocusId => ({ status: 'updated', nextFocusId });
  const shown = (id, label, targetId = null, reason = null) => ({
    id, label, targetId, enabled: !reason, reason
  });

  function quoteTerms(offer) {
    return JSON.stringify([offer.id, offer.price, offer.quantity ?? 1, offer.destination ?? null,
      offer.terms ?? null, offer.operation ?? null, offer.sign ?? null]);
  }

  function equipmentReview(entry, offer) {
    const { weight, equipmentComparison: comparison } = offer;
    if (!weight && !comparison && !offer.preview) return;
    let root;
    return {
      id: 'merchant-equipment-' + entry.instanceId + '-' + JSON.stringify([weight, comparison]),
      mount(slot) {
        const append = (parent, tag, value) => {
          const element = slot.ownerDocument.createElement(tag);
          element.textContent = value ?? '';
          parent.append(element);
          return element;
        };
        root = append(slot, 'div');
        offer.preview?.(root);
        if (weight) append(root, 'p', weight).dataset.itemWeight = '';
        if (!comparison) return;
        const section = append(root, 'section');
        section.className = 'sec';
        section.dataset.equipmentComparison = '';
        append(section, 'h3', comparison.title);
        if (comparison.context) append(section, 'p', comparison.context).className = 'cap2';
        if (comparison.strength) append(section, 'p', comparison.strength).dataset.equipmentStrength = '';
        const table = append(section, 'table');
        table.className = 'gear-comparison';
        const headings = append(append(table, 'thead'), 'tr');
        for (const label of ['Measure', 'Current', 'Proposed', 'Change']) append(headings, 'th', label).scope = 'col';
        const body = append(table, 'tbody');
        for (const { label, current, proposed, change } of comparison.rows) {
          const row = append(body, 'tr');
          append(row, 'th', label).scope = 'row';
          for (const value of [current, proposed, change]) append(row, 'td', value);
        }
        if (comparison.note) append(section, 'p', comparison.note).className = 'cap2';
      },
      dispose() { root?.remove(); }
    };
  }

  function create(host) {
    const trade = typeof module !== 'undefined' && module.exports ? require('./menu_trade.js') : MenuTrade;
    const stock = trade.stockFilters();
    const drafts = new Map(), running = new Set(), messages = new Map(), completed = new Set();
    const consume = (entry, operation) => {
      if (running.has(entry.instanceId)) return rejected('A transaction is pending.');
      running.add(entry.instanceId);
      return Promise.resolve().then(operation).then(result => {
        if (result?.reason) messages.set(entry.instanceId, result.reason);
        return result ?? rejected('That transaction is unavailable.');
      }).finally(() => running.delete(entry.instanceId));
    };
    function guard(entry) {
      if (running.has(entry.instanceId)) return { status: 'block', reason: 'Finishing your transaction.' };
      const draft = drafts.get(entry.instanceId);
      return draft ? { status: 'confirm', reason: 'Discard this transfer?',
        key: JSON.stringify([entry.instanceId, entry.section, draft.revision, [...draft.selection.keys()]]) } : { status: 'allow' };
    }

    const pages = [
      ...Object.entries(entries).map(([id, [title, entryPoint]]) => ({
        id, title, entryPoints: [entryPoint], sections: id === 'services.bank' ? bankSections : [],
        actions: id === 'services.bank' ? bankActions :
          id === 'shop.circle-pages' ? [...common,action('stock-filter','Filter stock')] : common
      })),
      { id: bankGearPage, title: 'Bank item', entryPoints: ['bank-gear'], sections: [], actions: [] },
      { id: bankProtectionPage, title: 'Protection', entryPoints: ['bank-protection'], sections: [], actions: common },
      { id: reviewPage, title: 'Offer', entryPoints: ['merchant-offer'], sections: [],
        actions: [action('confirm', 'Confirm', 'primary'), action('service', 'Open service')] }
    ].map(page => ({
      ...page, owner: 'D-H', family: 'merchant', inputMode: page.id === reviewPage ? 'workspace' : 'menu',
      slots: page.id === reviewPage ? ['details', 'dock', 'workspace'] : ['details', 'dock'],
      states: ['ready', 'empty', 'locked', 'review', 'committed'], fixtures: [page.id + '.live'],
      availability: entry => !host.context(entry).reason, provider: view,
      exitPolicy: { close: 'guarded', guard }
    }));

    const serviceActions = (model, entry) => (model.services ?? []).map(service => ({
      ...service, id: 'service', targetId: service.id,
      enabled: service.enabled !== false && !running.has(entry.instanceId),
      reason: running.has(entry.instanceId) ? 'A transaction is pending.' : service.reason
    }));

    function view(entry) {
      const live = host.context(entry);
      const catalogue = Object.hasOwn(entries, entry.pageId) && entry.pageId !== 'services.bank';
      const base = { title: live.title ?? entries[entry.pageId]?.[0] ?? 'Offer', rows: [], actions: [],
        layout: catalogue ? 'full' : undefined, message: live.reason ?? messages.get(entry.instanceId) };
      if (live.reason) return base;
      if (entry.pageId === bankGearPage) {
        const item = bankGear(live).find(item => item.id === entry.offerId);
        return item ? { ...base, title: item.label, detailIcon: item.icon, details: item.details ?? item.weight ?? item.label } :
          { ...base, message: 'This item is no longer available.' };
      }
      if (entry.pageId === 'services.bank') return bankView(entry, live, base);
      if (entry.pageId === reviewPage) {
        if (completed.has(entry.instanceId)) return { ...base, title: entry.offerLabel, balance: live.balance };
        const offer = live.offers.find(item => item.id === entry.offerId);
        const current = offer && quoteTerms(offer) === entry.quote;
        const reason = running.has(entry.instanceId) ? 'A transaction is pending.' :
          !current ? 'The offer changed. Return to the shop to review it.' : offer.reason;
        return { ...base, title: entry.offerLabel, balance: live.balance, detailIcon: offer?.icon,
          details: offer?.details ?? offer?.note, note: offer?.destination,
          workspace: current ? equipmentReview(entry, offer) : undefined,
          dock: { amount: current && Number.isSafeInteger(offer.price) ? { amount: offer.price, sign: offer.price ? offer.sign ?? '−' : undefined } : undefined,
            actions: [shown('confirm', offer?.intent ?? 'Buy', null, reason)] } };
      }
      const display = {
        ...base, subtitle: live.subtitle, note: live.note, balance: live.balance, listKind: 'trade',
        itemLabel: 'Item', countLabel: 'Stock', priceLabel: 'Each', actionLayout: 'list',
        rows: [...live.offers.map(item => ({ id: item.id, label: item.label, icon: item.icon,
          count: item.count, price: item.price, note: item.note, actionId: 'inspect',
          traded:item.operation==='exchange' && item.sign!=='+', forSale:item.sign==='+' })), ...(live.statusRows ?? [])],
        actions: serviceActions(live, entry)
      };
      return entry.pageId==='shop.circle-pages' ? stock.view(entry,display) : display;
    }

    const bankGear = live => live.bank?.rows ?? [];
    function bankSelectionSummary(selection, separator) {
      let gold = 0, units = 0n;
      for (const { id, count } of selection) {
        if (id === 'gold') gold = count;
        else units += BigInt(count);
      }
      const items = units ? units + (units === 1n ? ' item' : ' items') : '';
      return [gold ? gold + ' gold' : '', items].filter(Boolean).join(separator);
    }

    function bankView(entry, live, base) {
      const draft = drafts.get(entry.instanceId), selection = draft?.selection ?? new Map();
      const side = draft?.side ?? 'bank';
      const current = live.bank.sides[side];
      const focus = current.find(row => row.id === draft?.focus);
      const amount = selection.get(focus?.id)?.count;
      const direction = side === 'bag' ? 'deposit' : 'withdraw';
      const groups = ['bag','bank'].map(id => ({
        id, label:id === 'bag' ? 'Bag' : 'Bank box',
        status:id === 'bag' ? live.bank.cash + ' gold' : live.bank.used + ' / ' + live.bank.limit,
        rowIds:live.bank.sides[id].map(row => id + ':' + row.id),
        positions:live.bank.positions(id).map(([key,x,y]) => [id + ':' + key,x,y])
      }));
      const rows = groups.flatMap(group => live.bank.sides[group.id].map(row => {
        const selectedQuantity = group.id === side ? selection.get(row.id)?.count : undefined;
        const unit = row.id === 'gold' ? ' gold' : '';
        const quantities = selectedQuantity == null ?
          (unit || row.count > 1 ? [row.count + unit] : []) :
          [selectedQuantity + unit + ' selected', row.count + unit + ' available'];
        return {
          id: group.id + ':' + row.id, label: row.label, icon: row.icon, count: row.count, actionId: 'bank-select',
          selected: selectedQuantity != null, selectedQuantity, enabled: !row.reason, reason: row.reason,
          accessibleLabel: [group.label, row.label, ...quantities, row.weight, row.reason].filter(Boolean).join(' · ')
        };
      }));
      const actions = groups.map(group=>shown('bank-sort','Organize '+group.label,group.id));
      if (focus && amount != null) {
        const stepper = { id: 'bank-quantity', label: focus.id === 'gold' ? 'Gold' : 'Quantity', value: String(amount) };
        if (focus.count > 1 || focus.id === 'gold') actions.push(
          { ...shown('less', '−', focus.id, amount <= 1 ? 'Minimum selected.' : null),
            accessibleLabel: 'Decrease amount', showReason: false, stepper: { ...stepper, side: 'decrease' } },
          { ...shown('more', '+', focus.id, amount >= focus.count ? 'Maximum selected.' : null),
            accessibleLabel: 'Increase amount', showReason: false, stepper: { ...stepper, side: 'increase' } },
          shown('all', 'All', focus.id),
          ...(host.form ? [shown('amount', 'Enter amount', focus.id)] : [])
        );
        if (focus.id !== 'gold') actions.push(shown('inspect-bank-gear', 'Inspect ' + focus.label, focus.id));
      }
      for (const row of current) {
        if (row.id !== focus?.id && row.count > 1 && selection.has(row.id)) {
          actions.push(shown('bank-focus', 'Adjust ' + row.label, row.id));
        }
      }
      if (!selection.size && direction === 'withdraw') actions.push(shown('bank-protection', 'Protection'));
      return {
        ...base, layout: 'full', actionLayout: actions.some(action => action.stepper) ? 'steppers' : 'list', rows, actions,
        balance: { label: 'Bank', amount: live.bank.gold },
        inventory: { layout: 'grid', bank:true, groups },
        dock: {
          summary: bankSelectionSummary(selection.values(), ' · '),
          actions: [shown(direction, direction === 'deposit' ? 'Deposit' : 'Withdraw', null,
            selection.size ? null : 'Select items first.')]
        }
      };
    }

    function bankCommand(id, target, entry, live) {
      const key = entry.instanceId;
      let draft = drafts.get(key);
      if (id === 'bank-sort') return consume(entry, () => host.arrangeBank(entry,target,{organize:true,aspect:1}));
      const side = id === 'bank-select' ? target?.split(':',1)[0] : draft?.side;
      const rowKey = id === 'bank-select' ? target?.slice(side.length+1) : target;
      const row = ['bank','bag'].includes(side) && live.bank.sides[side].find(item => item.id === rowKey);
      if (id === 'bank-protection' && !draft) {
        return host.openOffer(entry, { pageId: bankProtectionPage, sourcePageId: entry.pageId, sourceSection: 'protect' });
      }
      if (id === 'bank-select') {
        if (!row || row.reason) return rejected(row?.reason ?? 'This item is unavailable.');
        if (draft && draft.side !== side) return rejected('Finish or deselect the current transfer first.');
        if (!draft) {
          draft = { side, selection: new Map(), focus: null, revision: 0 };
          drafts.set(key, draft);
        }
        if (draft.selection.has(rowKey)) draft.selection.delete(rowKey);
        else draft.selection.set(rowKey, { id: rowKey, count: 1, quote: row.quote });
        draft.focus = draft.selection.has(rowKey) ? rowKey : [...draft.selection.keys()].at(-1);
        draft.revision++;
        if (!draft.selection.size) drafts.delete(key);
        messages.delete(key);
        return updated(target);
      }
      const direction = side === 'bag' ? 'deposit' : 'withdraw';
      if (id === direction && target == null && draft?.selection.size) {
        return consume(entry, async () => {
          const selection = [...draft.selection.values()];
          const result = await host.moveBank(entry, selection, side);
          if (result.status === 'committed') {
            drafts.delete(key);
            const summary = bankSelectionSummary(selection, ' and ');
            messages.set(key, (direction === 'deposit' ? 'Deposited ' : 'Withdrew ') + summary + '.');
          }
          return result;
        });
      }
      const selected = draft?.selection.get(target);
      if (!selected || !row || row.reason) return rejected('Select an available item.');
      if (id === 'bank-focus' && row.count > 1) {
        draft.focus = target;
        return updated();
      }
      if (id === 'inspect-bank-gear' && target !== 'gold') {
        return host.openOffer(entry, { pageId: bankGearPage, sourcePageId: entry.pageId,
          sourceSection: side, offerId: target });
      }
      const changeAmount = (count, current) => {
        if (drafts.get(key) !== draft || !current || current.reason || current.quote !== selected.quote ||
            !Number.isSafeInteger(count) || count < 1 || count > current.count) return rejected('Choose a valid amount.');
        draft.selection.set(target, { id: target, count, quote: current.quote });
        draft.revision++;
        return updated(target);
      };
      if (id === 'amount' && host.form) {
        return host.form(entry, { type: 'quantity', title: row.label + ' amount', minimum: 1, value: selected.count },
          count => changeAmount(count, host.context(entry).bank?.sides[side].find(item => item.id === target)));
      }
      if (id === 'all') return changeAmount(row.count, row);
      if (id === 'less') return changeAmount(selected.count - 1, row);
      if (id === 'more') return changeAmount(selected.count + 1, row);
      return rejected('This bank action is unavailable.');
    }

    function dispatch(id, target, entry) {
      if (running.has(entry.instanceId)) return rejected('A transaction is pending.');
      const live = host.context(entry);
      if (live.reason) return rejected(live.reason);
      if (id === 'service') {
        const service = serviceActions(live, entry).find(item => item.targetId === target);
        return service?.enabled ? host.performService(entry, target) : rejected(service?.reason ?? 'Service unavailable.');
      }
      if (id === 'stock-filter' && entry.pageId==='shop.circle-pages') return stock.set(entry,target);
      if (entry.pageId === 'services.bank') return bankCommand(id, target, entry, live);
      if (id === 'inspect' && entry.pageId !== reviewPage) {
        const offer = live.offers.find(item => item.id === target);
        return offer ? host.openOffer(entry, { pageId: reviewPage, sourcePageId: entry.sourcePageId ?? entry.pageId,
          sourceSection: entry.sourceSection ?? entry.section, offerId: offer.id, offerLabel: offer.label, quote: quoteTerms(offer) }) :
          rejected('That offer is unavailable.');
      }
      if (id === 'confirm' && entry.pageId === reviewPage) return consume(
        entry, () => host.confirmOffer(entry, quoteTerms)
      ).then(result => {
        if (result?.status !== 'committed') return result;
        const amount = result.receipt?.amount;
        const verb = entry.sourcePageId === 'shop.special-sales' || result.receipt?.sold ? 'Sold ' :
          Number.isSafeInteger(amount) ? 'Bought ' : 'Updated ';
        const receipt = result.receipt?.message ?? (verb + entry.offerLabel + (Number.isSafeInteger(amount) ? ' for ' + amount + ' gold.' : '.'));
        completed.add(entry.instanceId);
        messages.set(entry.instanceId, receipt);
        // Local retail shows this receipt on the offer itself. Its parent is
        // a market basket with independent messages in Buy and Sell.
        if (entry.callerInstanceId != null && Object.hasOwn(entries,entry.sourcePageId))
          messages.set(entry.callerInstanceId, receipt);
        host.finishOffer(entry, result);
        return { ...result, route: 'back' };
      });
      return rejected('That action is unavailable.');
    }

    function bankDrag(entry, key) {
      const live = host.context(entry);
      const side = key.split(':',1)[0];
      if (!live.bank || !['bag','bank'].includes(side)) return;
      const row = live.bank.sides[side].find(item => side + ':' + item.id === key);
      if (!row || row.reason) return;
      const draft = drafts.get(entry.instanceId);
      const line = draft?.side === side && draft.selection.get(row.id);
      const selection = line || {id:row.id,count:row.count,quote:row.quote};
      return (destination, point) => consume(entry, async () => {
        if (side === destination) return host.arrangeBank(entry,side,{...point,id:row.id});
        if (!['bag','bank'].includes(destination) || (draft && (!line || draft.selection.size !== 1)))
          return rejected('Finish or deselect the current transfer first.');
        const result = await host.moveBank(entry,[selection],side,{...point,id:row.id});
        if (result.status === 'committed') {
          drafts.delete(entry.instanceId);
          messages.set(entry.instanceId,(side === 'bag' ? 'Deposited ' : 'Withdrew ') +
            bankSelectionSummary([selection],' and ') + '.');
        }
        return result;
      });
    }

    return { pages, view, dispatch, bankDrag, discard(entry) {
      stock.discard(entry);
      drafts.delete(entry.instanceId);
      messages.delete(entry.instanceId);
      completed.delete(entry.instanceId);
    } };
  }

  function createWorkspaceHost(host) {
    const FORM = 'profession.form', ACTIVITY = 'profession.activity', HARVEST = 'field.harvest';
    const records = new Map();
    const scopeKeys = ['actorId', 'worldId', 'sessionId'];
    const shell = () => host.navigation();
    let serial = 0;
    function read(entry) {
      const record = records.get(entry.params?.request);
      const live = host.scope();
      return record?.pageId === entry.pageId && record.parent.instanceId === entry.callerInstanceId &&
        scopeKeys.every(key => live[key] != null && live[key] === record.parent[key] && live[key] === entry[key]) &&
        host.valid(record.parent, record.identity) ? record : null;
    }
    function leave(entry) {
      // The command has to settle before the shell releases its exit lock.
      setTimeout(() => {
        if (shell().current()?.instanceId !== entry.instanceId) return;
        if (entry.callerInstanceId == null) shell().close();
        else shell().back();
      }, 0);
    }
    function open(pageId, parent, options) {
      const identity = host.capture?.(parent);
      if (shell().current()?.instanceId !== parent.instanceId || !host.valid(parent, identity)) {
        return rejected('The original menu is no longer active.');
      }
      const id = ++serial;
      records.set(id, { pageId, parent, identity, ...options });
      const destination = { ...host.scope(), pageId, params: { request: id } };
      const result = pageId === HARVEST ? shell().open(destination) : shell().push(destination);
      if (result?.status !== 'ok') records.delete(id);
      return result;
    }

    function formFields(spec) {
      if (spec.type === 'order') return [
        { id: 'recipient', type: 'select', label: 'Intended recipient', choices: spec.recipients, value: spec.recipient },
        { id: 'skill', type: 'select', label: 'Scroll skill', choices: spec.skills, value: spec.skill },
        { id: 'sponsor', type: 'checkbox', label: 'Use issuer materials', value: true }
      ];
      if (spec.type === 'name') return [{ id: 'value', type: 'text', label: spec.label ?? 'Name',
        maxLength: spec.maximumLength ?? 32, value: spec.value ?? '' }];
      return [{ id: 'value', type: 'number', label: spec.label ?? 'Amount',
        min: spec.minimum ?? 1, value: spec.value ?? '' }];
    }

    function nativeForm(entry, record) {
      const inputs = new Map();
      let root, dirty = false, revision = 0;
      return {
        id: 'profession-form-' + entry.instanceId,
        mount(slot) {
          const doc = slot.ownerDocument;
          root = doc.createElement('div');
          root.className = 'menu-session-fields';
          for (const field of formFields(record.spec)) {
            const label = doc.createElement('label'), text = doc.createElement('span');
            const input = doc.createElement(field.type === 'select' ? 'select' : 'input');
            text.textContent = field.label;
            if (field.type === 'select') {
              for (const choice of field.choices ?? []) {
                const option = doc.createElement('option');
                option.value = String(choice.id);
                option.textContent = choice.label;
                input.append(option);
              }
            } else {
              input.type = field.type;
              if (field.min != null) input.min = String(field.min);
              if (field.maxLength != null) input.maxLength = field.maxLength;
              if (field.type === 'number') {
                input.step = '1';
                input.inputMode = 'numeric';
                input.addEventListener('wheel', event => {
                  if (doc.activeElement !== input || event.ctrlKey || !event.deltaY) return;
                  const scroller = slot.closest('.menu-ui-content');
                  if (!scroller) return;
                  // Wheel through the form without stepping the focused amount.
                  event.preventDefault();
                  const unit = event.deltaMode === 1 ? input.offsetHeight : event.deltaMode === 2 ? scroller.clientHeight : 1;
                  scroller.scrollTop += event.deltaY * unit;
                }, { passive: false });
              }
            }
            if (field.type === 'checkbox') input.checked = field.value;
            else if (field.value != null) input.value = String(field.value);
            const changed = () => { dirty = true; revision++; };
            input.addEventListener('input', changed);
            input.addEventListener('change', changed);
            inputs.set(field.id, input);
            label.append(text, input);
            root.append(label);
          }
          root.addEventListener('keydown', event => {
            if (event.key === 'Enter' && !event.isComposing) {
              event.preventDefault();
              event.stopPropagation();
              slot.closest('[data-menu-page]')?.querySelector('[data-menu-action="form-save"]')?.click();
            }
          });
          slot.append(root);
        },
        readValue() {
          if (record.spec.type === 'order') {
            const recipient = inputs.get('recipient')?.value, skill = inputs.get('skill')?.value;
            if (!record.spec.recipients.some(row => String(row.id) === recipient) ||
                !record.spec.skills.some(row => String(row.id) === skill)) return { reason: 'Choose a recipient and skill.' };
            return { value: { recipient, skill, sponsor: inputs.get('sponsor')?.checked === true } };
          }
          const input = inputs.get('value');
          if (record.spec.type === 'name') {
            const value = input?.value.trim();
            return value && value.length <= (record.spec.maximumLength ?? 32) ?
              { value } : { reason: 'Choose a valid name.' };
          }
          const value = input?.valueAsNumber;
          return Number.isSafeInteger(value) && value >= (record.spec.minimum ?? 1) ?
            { value } : { reason: 'Choose a valid whole number.' };
        },
        reset() { dirty = false; },
        suspend() {},
        resume() {},
        requestExit() {
          return dirty ? { status: 'confirm', key: String(revision), reason: 'Discard this entry?' } : { status: 'allow' };
        },
        dispose() { root?.remove(); inputs.clear(); }
      };
    }

    function activityWorkspace(entry, record) {
      let handle;
      return {
        id: 'profession-activity-' + entry.instanceId,
        mount(slot) { handle = host.mountActivity(slot, record, () => leave(entry)); },
        suspend() { handle?.suspend?.(); },
        resume() { handle?.resume?.(); },
        requestExit(request) { return handle?.requestExit?.(request); },
        dispose() { handle?.dispose?.(); }
      };
    }

    function view(entry) {
      const record = read(entry);
      if (!record) return { message: 'This workspace is no longer available.' };
      const form = entry.pageId === FORM;
      record.workspace ??= form ? nativeForm(entry, record) : activityWorkspace(entry, record);
      return { title: form ? record.spec.title : record.title, workspace: record.workspace,
        message: record.reason, actionLayout: form ? 'list' : undefined, actions: form ? [{
          id: 'form-save', label: record.spec.confirmLabel ?? 'Apply',
          enabled: !record.saving && !record.committed, reason: 'Finishing this action.'
        }] : undefined };
    }

    async function dispatch(id, _target, entry) {
      const record = read(entry);
      if (id !== 'form-save' || !record || record.saving || record.committed ||
        shell().current()?.instanceId !== entry.instanceId) return rejected('This form is no longer active.');
      const input = record.workspace.readValue();
      if (input.reason) return rejected(input.reason);
      record.saving = true;
      try {
        const result = await record.apply(input.value);
        if (result && !['committed', 'updated', 'ok'].includes(result.status)) return result;
        record.committed = true;
        record.workspace.reset();
        leave(entry);
        return result ?? updated();
      } finally {
        record.saving = false;
      }
    }

    const pages = [
      { id: FORM, title: 'Profession form', entryPoints: ['profession-native-form'],
        actions: [action('form-save', 'Apply', 'primary')] },
      { id: ACTIVITY, title: 'Profession activity', entryPoints: ['profession-workspace'], actions: [] },
      { id: HARVEST, title: 'Foraging', entryPoints: ['farmplant'], actions: [] }
    ].map(page => ({
      ...page, owner: 'D-H', family: 'activity', sections: [], states: ['ready', 'blocked'],
      fixtures: [page.id + '.live'], inputMode: 'workspace', slots: ['workspace', 'dock'],
      availability: entry => Boolean(read(entry)), provider: view, exitPolicy: { close: 'guarded', guard: entry =>
        read(entry)?.saving ? { status: 'block', reason: 'Finishing this action.' } : { status: 'allow' } }
    }));
    return {
      providers: [{ create: () => ({ pages, view, dispatch, discard: entry => records.delete(entry.params?.request) }) }],
      form: (entry, spec, apply) => open(FORM, entry, { spec, apply }),
      activity: (entry, run) => open(ACTIVITY, entry, { title: 'SQL work', run }),
      harvest: run => open(HARVEST, { ...host.scope(), pageId: HARVEST }, { title: 'Foraging', run }),
      isFormFor(entry) {
        const child = shell().current(), record = child?.pageId === FORM && read(child);
        return record?.parent.instanceId === entry.instanceId;
      }
    };
  }
  return { create, createWorkspaceHost };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuShop;
