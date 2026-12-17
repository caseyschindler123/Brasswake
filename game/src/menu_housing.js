/* Estate and furnishing views. Gameplay, workspace mounting and route intents are injected. */
const MenuHousing = (() => {
  const architect = 'estate.architect';
  const quote = 'estate.quote';
  const placement = 'estate.placement';
  const action = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const select = action('quoteestate', 'Review price', 'secondary', quote);
  const inspect = action('estate-details', 'Details');
  const buy = action('confirmestate', 'Buy blueprint', 'primary');
  const rotate = action('furnishrotate', 'Rotate');
  const place = action('estate-place', 'Place here', 'primary');
  const adjustments = [
    action('furnish-target', 'Placement surface'), action('furnish-nudge', 'Move preview'),
    action('furnish-quantity', 'Adjust quantity')
  ];
  const rejected = reason => ({ status: 'rejected', reason });
  const matchingSession = (entry, snapshot) => snapshot &&
    ['worldId', 'characterId', 'sessionId'].every(key =>
      typeof entry[key] === 'string' && entry[key].length && entry[key] === snapshot[key]);
  const button = (spec, targetId, enabled = true, reason, label = spec.label) =>
    ({ id: spec.id, label, role: spec.role, command: spec.command, targetId, enabled, reason });

  function paymentSummary(payment) {
    // The game formats the two quoted amounts with estateMoney.
    const split = /^([\d,]+) gold from your purse · ([\d,]+) gold from your bank$/.exec(payment);
    if (!split) return { summary: payment };
    const sources = [['Purse', split[1]], ['Bank', split[2]]].filter(([, amount]) => amount !== '0');
    return {
      summary: sources.map(([label, amount]) => label + ' ' + amount).join(' · '),
      description: sources.map(([label, amount]) => amount + ' gold from your ' + label.toLowerCase()).join(', ')
    };
  }
  function mountQuantity(root, onInput) {
    const doc = root.ownerDocument;
    const field = doc.createElement('div');
    field.className = 'registered-furnishing-controls';
    const label = doc.createElement('label');
    label.textContent = 'Quantity ';
    const input = doc.createElement('input');
    input.type = 'number';
    input.min = '1';
    input.step = '1';
    input.addEventListener('input', () => onInput(input.valueAsNumber));
    label.append(input);
    const status = doc.createElement('span');
    status.setAttribute('role', 'status');
    field.append(label, status);
    root.append(field);
    return ({ quantity, max, reason, quantityValid }) => {
      input.max = String(max);
      if (Number.isFinite(quantity) && input.valueAsNumber !== quantity) input.value = String(quantity);
      if (quantityValid) input.removeAttribute('aria-invalid');
      else input.setAttribute('aria-invalid', 'true');
      const message = (quantityValid ? quantity + ' of ' + max : max + ' available') +
        ' · ' + (reason || 'Ready to place');
      if (status.textContent !== message) status.textContent = message;
    };
  }

  function create(host) {
    function session(entry) {
      const live = entry && host.housingContext(entry);
      return matchingSession(entry, live) ? live : null;
    }

    function current(entry) {
      const live = session(entry);
      return live?.available ? live : null;
    }

    function view(entry) {
      const live = current(entry);
      if (!live) return { message: 'This estate option is no longer available.' };
      const balance = Number.isFinite(live.balance) ? { amount: live.balance, label: 'Available' } : undefined;

      if (entry.pageId === architect) {
        const selected = live.stock.find(item => item.id === entry.detailsId);
        const stock = selected ? [selected] : live.stock;
        const shortfall = selected?.affordable === false && balance ? selected.price - balance.amount : 0;
        return {
          title: live.title,
          listKind: 'catalogue',
          itemLabel: 'Blueprint',
          priceLabel: 'Price',
          balance,
          summary: balance ? undefined : live.summary,
          rows: stock.map(item => ({
            id: item.id, label: item.label, icon: item.icon, note: item.dimensions, price: item.price,
            enabled: item.affordable, reason: item.affordable ? undefined : 'Not enough gold.',
            actionId: select.id, detailsActionId: selected ? undefined : inspect.id
          })),
          details: shortfall > 0 ? shortfall.toLocaleString('en-US') + ' more gold needed' :
            selected ? live.details ?? selected.details : undefined
        };
      }

      if (entry.pageId === quote) {
        if (!live.quote || live.quote.token !== entry.quoteToken) return { message: 'Review a new quote.' };
        const terms = live.quote;
        const payment = paymentSummary(terms.payment);
        const confirm = button(buy, terms.token, Boolean(terms.confirmable), terms.reason || 'Review a new quote.');
        if (payment.description) confirm.accessibleLabel = buy.label + ' · ' + payment.description;
        return {
          title: terms.title, summary: terms.details, detailIcon: terms.icon,
          balance,
          dock: {
            summary: payment.summary,
            amount: Number.isFinite(terms.price) ? { amount: terms.price, sign: '−' } : undefined,
            actions: [confirm]
          }
        };
      }

      if (entry.pageId === placement) {
        const draft = live.placement;
        return {
          title: draft.title,
          message: draft.reason === draft.summary ? undefined : draft.reason,
          workspace: draft.workspace, workspaceLabel: draft.workspaceLabel,
          actions: draft.kind === 'furnishing' ? [button(rotate, live.sessionId), ...(draft.controls ?? [])] : [],
          dock: {
            summary: draft.quantityField ? undefined : draft.summary,
            actions: [button(place, draft.quoteId, Boolean(draft.confirmable), draft.reason || 'Choose a valid placement.', draft.confirmLabel)]
          }
        };
      }

      return { message: 'This estate option is no longer available.' };
    }

    function dispatch(actionId, targetId, entry) {
      const live = current(entry);
      if (!live) return rejected('This estate option is no longer available.');
      if (entry.pageId === architect) {
        const item = live.stock.find(row => row.id === targetId);
        if (entry.detailsId && entry.detailsId !== targetId) return rejected('Choose a blueprint from the stock list.');
        if (actionId === inspect.id && item && !entry.detailsId) return host.showBlueprintDetails(entry, item.id);
        if (actionId === select.id && item?.affordable) {
          const terms = host.quoteBlueprint(entry, item.id);
          return terms ? host.openHousing(quote, { ...entry, pageId: quote, quoteToken: terms.token }) :
            rejected('Review a new quote.');
        }
      }
      if (entry.pageId === quote && actionId === buy.id && live.quote?.confirmable &&
        live.quote.token === entry.quoteToken && live.quote.token === targetId) {
        return host.buyBlueprint(entry, targetId);
      }
      if (entry.pageId === placement && actionId === rotate.id &&
        live.placement.kind === 'furnishing' && targetId === live.sessionId) {
        return host.rotateFurnishing(entry);
      }
      if (entry.pageId === placement && live.placement.kind === 'furnishing' &&
          adjustments.some(action => action.id === actionId) &&
          live.placement.controls?.some(control => control.id === actionId &&
            control.targetId === targetId && control.enabled !== false)) {
        return host.configureFurnishing(entry, actionId, targetId);
      }
      if (entry.pageId === placement && actionId === place.id && live.placement.confirmable &&
        typeof targetId === 'string' && targetId.length && live.placement.quoteId === targetId) {
        return host.confirmPlacement(entry, targetId);
      }
      return rejected('This action is no longer available.');
    }

    function guard(entry) {
      const live = session(entry);
      if (!live?.placement) return { status: 'allow' };
      return {
        status: 'confirm',
        reason: 'Discard this placement preview?',
        discard: () => session(entry)?.placement
          ? host.cancelPlacement(entry)
          : rejected('This preview has already ended.')
      };
    }

    function page(id, family, title, entryPoints, actions, states, fixtures, slots, exitPolicy) {
      return {
        id, owner: 'I', family, title, entryPoints, actions, states, fixtures, slots, exitPolicy,
        sections: [], inputMode: slots.includes('workspace') ? 'workspace' : 'menu',
        availability: entry => entry?.pageId === id && Boolean(current(entry)), provider: view
      };
    }

    const sceneExit = { close: 'scene' };
    const pages = [
      page(architect, 'merchant', 'Architect', ['architect'], [select, inspect],
        ['stock', 'unaffordable', 'unavailable'], ['architect-regional-stock'], ['details'], sceneExit),
      page(quote, 'merchant', 'Blueprint quote', ['quoteestate'], [buy],
        ['quoted', 'stale', 'unaffordable'], ['architect-split-payment'], ['dock'], sceneExit),
      page(placement, 'activity', 'Placement preview', ['placedeed', 'furnishselect'], [rotate, place, ...adjustments],
        ['valid', 'invalid', 'unaffordable', 'stale'], ['estate-site-preview', 'furnishing-preview'],
        ['dock', 'workspace'], { close: 'guarded', guard })
    ];

    return { pages, view, dispatch };
  }

  return { create, mountQuantity };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuHousing;
