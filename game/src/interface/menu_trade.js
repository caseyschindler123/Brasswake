/* Provider reads are side-effect free. The host runs prepare inside its save transaction. */
const MenuTrade = (() => {
  const positive = n => Number.isSafeInteger(n) && n > 0;
  const nonnegative = n => Number.isSafeInteger(n) && n >= 0;
  const reject = (reason, nextFocusId = null) => ({
    status: 'rejected', changes: [], receipt: null, nextFocusId, reason
  });
  const sameScope = (a, b) => a && b &&
    ['actor', 'world', 'session', 'vendor', 'direction', 'wallet', 'inventory'].every(key => a[key] === b[key]);

  const priceKey = offer => offer.priceDivisor === undefined ? offer.price :
    offer.price + '/' + offer.priceDivisor;

  function lineCost(offer, quantity) {
    const divisor = offer.priceDivisor ?? 1;
    const numerator = quantity * offer.price;
    return positive(divisor) && nonnegative(numerator) ? Math.ceil(numerator / divisor) : NaN;
  }

  function quote(context, offers, selections, reviewed = null) {
    if (context.reason) return reject(context.reason);
    if (!['buy', 'sell'].includes(context.direction) || !nonnegative(context.balance)) {
      return reject('The wallet is unavailable.');
    }
    if (!selections.length) return reject('Choose at least one item.');
    const byId = new Map(offers.map(offer => [offer.id, offer]));
    if (byId.size !== offers.length) return reject('The merchant list changed.');
    const seen = new Set(), totals = new Map(), lines = [];
    let total = 0, units = 0;
    for (const { id, quantity } of selections) {
      const offer = byId.get(id);
      const label = offer?.label ?? id;
      const fail = reason => reject(label + ' · ' + reason, id);
      if (!offer || offer.enabled === false) return fail(offer?.reason ?? 'No longer available.');
      if (seen.has(id) || !positive(quantity) || !positive(offer.max) || quantity > offer.max) {
        return fail('Quantity exceeds the available limit.');
      }
      seen.add(id);
      if (!nonnegative(offer.price) || reviewed && reviewed.get(id) !== priceKey(offer)) {
        return fail('Review the current unit price.');
      }
      const cost = lineCost(offer, quantity);
      total += cost;
      units += quantity;
      if (!nonnegative(total) || !nonnegative(units)) return fail('The order total is too large.');
      for (const [pool, cost] of Object.entries(offer.costs ?? {})) {
        const used = (totals.get(pool) ?? 0) + quantity * cost;
        if (!nonnegative(cost) || !nonnegative(used) ||
          !nonnegative(context.limits?.[pool]) || used > context.limits[pool]) {
          return fail(context.limitReasons?.[pool] ?? 'The basket exceeds a shared limit.');
        }
        totals.set(pool, used);
      }
      lines.push({ id, label, quantity, price: offer.price,
        ...(offer.priceDivisor === undefined ? {} : { total: cost }) });
    }
    const balance = context.balance + (context.direction === 'buy' ? -total : total);
    if (!nonnegative(balance)) return reject(context.direction === 'buy' ?
      'The wallet cannot cover this basket.' : 'The wallet cannot hold the proceeds.', lines.at(-1).id);
    return { status: 'quoted', lines, total, units, balance };
  }

  function create(provider, scope) {
    const selections = new Map();
    let pending = false, focus = null, message = '', receipt = null, reviewedDay, revision = 0;
    const entries = () => [...selections].map(([id, line]) => ({ id, label: line.label, quantity: line.quantity }));

    function read() {
      const context = provider.readContext();
      const valid = sameScope(scope, context);
      const offers = valid ? provider.listOffers(context) : [];
      return { context, offers, reason: valid ? context.reason : 'The trading context changed.' };
    }

    function change(action, id) {
      if (pending) return reject('A transaction is pending.');
      if (action === 'focus') {
        focus = id;
        return { status: 'updated', changes: [], receipt, nextFocusId: focus, reason: null };
      }
      if (action === 'clear') {
        selections.clear();
        focus = null;
      } else {
        const { context, offers, reason } = read();
        if (reason) return reject(reason);
        const offer = offers.find(row => row.id === id);
        const old = selections.get(id);
        if (!selections.size) reviewedDay = context.day;
        if (action === 'review' && (!old || !offer || old.price === priceKey(offer))) {
          return reject('There is no changed price to review.', id);
        }
        if (action === 'toggle' && old) selections.delete(id);
        else {
          if (!offer || offer.enabled === false || !positive(offer.max)) {
            return reject(offer?.reason ?? 'This item is unavailable.', id);
          }
          const quantity = old?.quantity ?? 0;
          const next = action === 'max' ? maxQuantity(context, offers, offer) :
            action === 'increase' ? quantity + 1 : action === 'decrease' ? quantity - 1 : action === 'review' ? quantity : 1;
          if (action === 'max' && !next) return reject('The basket has no room for this item.', id);
          if (next > offer.max) return reject('Quantity exceeds the available limit.', id);
          if (next > 0) selections.set(id, {
            quantity: next, label: offer.label, price: action === 'review' || !old ? priceKey(offer) : old.price
          });
          else selections.delete(id);
        }
        focus = id;
      }
      revision++;
      message = '';
      receipt = null;
      return { status: 'updated', changes: [], receipt, nextFocusId: focus, reason: null };
    }

    function maxQuantity(context, offers, offer) {
      const others = entries().filter(line => line.id !== offer.id);
      let lo = 0, hi = offer.max;
      while (lo < hi) {
        const quantity = lo + Math.ceil((hi - lo) / 2);
        const next = quote(context, offers, [...others, { id: offer.id, quantity }]);
        if (next.status === 'quoted') lo = quantity;
        else hi = quantity - 1;
      }
      return lo;
    }

    function canAdd(context, offers, selected, offer) {
      return !selections.has(offer.id) &&
        quote(context, offers, [...selected, { id: offer.id, quantity: 1 }]).status === 'quoted';
    }

    function selectAll(predicate = () => true) {
      const { context, offers, reason } = read();
      if (pending || reason) return reject(reason ?? 'A transaction is pending.');
      for (const offer of offers) {
        if (predicate(offer) && canAdd(context, offers, entries(), offer)) change('toggle', offer.id);
      }
      return { status: 'updated', changes: [], receipt, nextFocusId: focus, reason: null };
    }

    async function submit(activeEntry) {
      if (pending) return reject('A transaction is pending.');
      if (!selections.size) return reject('Choose at least one item.');
      const selected = entries();
      const reviewed = new Map([...selections].map(([id, line]) => [id, line.price]));
      pending = true;
      let prepared = false, decision = null;
      try {
        const saved = await provider.commit(() => {
          if (prepared) return reject('This transaction was already prepared.');
          prepared = true;
          const { context, offers, reason } = read();
          decision = reason ? reject(reason) : quoteDraft(context, offers, selected, reviewed);
          return decision;
        }, activeEntry);
        if (saved?.status !== 'committed' || decision?.status !== 'quoted') {
          const failure = (decision?.status === 'rejected' ? decision : null) ??
            reject(saved?.reason ?? 'The transaction could not be saved.');
          message = failure.reason;
          focus = failure.nextFocusId ?? focus;
          return failure;
        }
        selections.clear();
        revision++;
        const direction = scope.direction === 'buy' ? 'Bought' : 'Sold';
        receipt = { ...decision, direction, payer: saved.payer, recipient: saved.recipient,
          destination: saved.destination, advanceGuide: saved.advanceGuide, fees: saved.fees ?? 0 };
        message = direction + ' ' + decision.units + ' for ' + decision.total + ' gold.';
        return { status: 'committed', changes: saved.changes ?? [], receipt, nextFocusId: focus, reason: null };
      } catch {
        message = 'The transaction could not be saved.';
        return reject(message, focus);
      } finally {
        pending = false;
      }
    }

    function quoteDraft(context, offers, selected, reviewed) {
      if (context.day !== reviewedDay) return reject('The workday changed. Clear and choose your goods again.');
      return quote(context, offers, selected, reviewed);
    }

    function snapshot() {
      const { context, offers, reason } = read();
      const selected = entries();
      const reviewed = new Map([...selections].map(([id, line]) => [id, line.price]));
      const current = selected.length ? (reason ? reject(reason) : quoteDraft(context, offers, selected, reviewed)) : null;
      const focusedOffer = offers.find(item => item.id === focus);
      return { context, offers, selected, current, focus, message, receipt, pending, reason,
        maximum: focusedOffer?.enabled && !focusedOffer.singleUnit ? maxQuantity(context, offers, focusedOffer) : 0,
        canSelectMore: !reason && !pending && offers.length > 1 &&
          offers.some(offer => canAdd(context, offers, selected, offer)),
        priceChanged: offers.some(offer => offer.id === focus && selections.has(focus) &&
          selections.get(focus).price !== priceKey(offer)) };
    }

    return { change, selectAll, submit, snapshot, isPending: () => pending, revision: () => revision, hasDraft: () => pending || selections.size > 0 };
  }

  // A filter belongs to a visit, including the trip back from an offer.
  // Only exchange purchases represent another seller's original item.
  function stockFilters() {
    const selected = new Map();
    const choices = [['all','All'], ['shop','Shop Stock'], ['traded','Traded Goods']];
    const pending = 'Finish or clear your basket before viewing traded goods.';
    return {
      view(entry, model, basket = false) {
        const source = selected.get(entry.instanceId) ?? 'all';
        const rows = source === 'all' ? model.rows : model.rows.filter(row =>
          source === 'traded' ? row.traded : !row.traded && !row.forSale);
        return { ...model, rows,
          message: !rows.length && source !== 'all' ?
            (source === 'traded' ? 'No traded goods available.' : 'No shop stock available.') : model.message,
          actions: [...choices.map(([targetId,label]) => ({
            id:'stock-filter', targetId, label, pressed:source === targetId,
            ...(targetId === 'traded' && basket ? {enabled:false, reason:pending} : {})
          })), ...model.actions.filter(action => source !== 'traded' || action.id !== 'select-all')]
        };
      },
      set(entry, target, basket = false) {
        if (!choices.some(([key]) => key === target)) return reject('Unknown stock filter.');
        if (basket && target === 'traded') return reject(pending);
        selected.set(entry.instanceId, target);
        return {status:'updated'};
      },
      discard(entry) { selected.delete(entry.instanceId); }
    };
  }

  return { create, quote, reject, lineCost, stockFilters };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuTrade;
