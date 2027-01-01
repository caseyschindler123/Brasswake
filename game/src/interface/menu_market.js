/* Farmers' Market and compatible stallkeeper pages. All game access is injected. */
const MenuMarket = (() => {
  const Trade = typeof module !== 'undefined' && module.exports ? require('./menu_trade.js') : MenuTrade;
  const MARKET = 'market', SHOP = 'shop.stallkeeper', STAND = 'market.services.stand';
  const SALE = 'shop.sales', REVIEW = 'market.sale-review';
  const HEALER = 'shop.healer', SUPPLIES = 'shop.healer.review';
  const commonGear = offer => offer.rarity === 'common';
  const FUNDS = 'market.services.funds';
  const OATS = 'oats', SEED = 'oat-seed';
  const section = (id, label) => ({ id, label, actionId: 'section' });
  const action = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const common = [
    action('section', 'Section', 'section'), action('toggle', 'Select'),
    action('details', 'Details'), action('increase', '+'), action('decrease', '−'),
    action('max', 'Max'), action('review', 'Review price'), action('select-all', 'Select eligible'),
    action('review-sale', 'Review sale', 'primary', REVIEW), action('clear', 'Clear'), action('submit', 'Confirm', 'primary'), action('service', 'Open service')
  ];
  const standActions = ['rent', 'renew', 'stock', 'reprice', 'withdraw', 'estimate'];
  const walletOps = { cashin: 'Deposit cash', bankin: 'Deposit from bank',
    cashout: 'Withdraw to bag', bankout: 'Withdraw to bank' };
  const serviceIcons = {
    'market.field-supplies': 'seed', 'market.practice': 'scroll',
    'shop.scroll-sales': 'scroll'
  };
  const walletControls = ['wallet-amount', 'wallet-more', 'wallet-less', 'wallet-apply', 'wallet-cancel'];
  const standControls = ['units-amount', 'ask-amount', 'units-down', 'units-up', 'ask-down', 'ask-up', 'stand-apply', 'stand-cancel'];
  const signed = (id, label, icon, price, max, count, extra = {}) => ({
    id, label, icon, price, max, count, enabled: max > 0,
    reason: max > 0 ? null : 'No units available.', ...extra
  });

  const quantityLabel = (count, noun) => count + ' ' + noun + (count === 1 ? '' : 's');

  function singleGood({ id, label, quantity }) {
    const noun = id === OATS ? 'oat bundle' : id === SEED ? 'oat seed' : id === 'hides' ? 'hide' : null;
    if (noun) return quantityLabel(quantity, noun);
    if (!label) return quantityLabel(quantity, 'unit');
    return quantity > 1 ? label + ' × ' + quantity : label;
  }

  function receiptMessage(receipt) {
    const goods = receipt.lines.length === 1 ? singleGood(receipt.lines[0]) :
      quantityLabel(receipt.units, receipt.units === receipt.lines.length ? 'item' : 'unit');
    if (receipt.direction === 'Sold' && receipt.payer === 'Baker' && receipt.recipient === 'Household wallet') {
      return 'Baker paid your household ' + receipt.total + ' gold for ' + goods + '.';
    }
    return receipt.direction + ' ' + goods + ' for ' + receipt.total + ' gold.';
  }

  function create(host) {
    const drafts = new Map(), standEdits = new Map(), stock = Trade.stockFilters();
    function state(entry) {
      const key = entry.instanceId;
      if (!Number.isSafeInteger(key)) throw new TypeError('Market requires a navigation instance ID');
      if (!drafts.has(key)) drafts.set(key, new Map());
      return drafts.get(key);
    }

    const pageOf = entry => entry.pageId;
    const sectionOf = entry => entry.section ?? ([MARKET, SALE].includes(pageOf(entry)) ? 'sell' : 'buy');
    function read(entry, direction) {
      const live = host.context(entry);
      return { ...live, direction,
        wallet: pageOf(entry) === MARKET ? 'household' : 'character',
        inventory: pageOf(entry) === MARKET ? 'farmGoods' : 'bag' };
    }

    function marketOffers(context) {
      const { direction, oats, allowance, farmSpace } = context;
      if (direction === 'buy') return [signed(SEED, 'Oat seed', context.seedIcon, 3, farmSpace,
        context.seeds, { priceUnit: 'each', costs: { farmSpace: 1 }, reason: farmSpace ? null : 'The farm bag is full.' })];
      if(context.buyer?.offers.length)return context.buyer.offers.map(item=>
        signed(item.id,item.label,item.icon,item.price,item.max,item.count,{
          costs:{buyerGold:item.price},priceUnit:'each',
          note:item.max?'Buyer can take '+item.max+' at this price.':undefined,
          reason:item.max?null:'The buyer has filled this order.'
        }));
      return [signed(OATS, 'Oat bundle', context.oatsIcon, 2, Math.min(oats, allowance),
        oats, {
          note: oats && allowance ? 'Sell up to ' + Math.min(oats, allowance) + ' today' : undefined,
          priceUnit: 'each', costs: { allowance: 1 },
          reason: !allowance ? 'The baker has filled today’s oat order.' :
            !oats ? 'You have no oat bundles.' : null
        })];
    }

    function shopOffers(context) {
      if (context.direction === 'buy') {
        if (context.supplies) return context.supplies.rows;
        return context.stock.map(item => signed(item.id, item.label, item.icon, item.price,
          context.bagSpace > 0 ? 1 : 0, 1, {
            details: item.details, singleUnit: true, costs: { bagSpace: 1 }, reason: context.bagSpace > 0 ? null : 'Your bag is full.'
          }));
      }
      const gear = context.gear.filter(item => !item.equipped && !item.unique &&
        !item.reserved && !item.quest && !item.charter);
      const offers = gear.map(item => signed(item.id, item.label, item.icon, item.price, item.buyer?.max===0?0:1, 1, {
        details: item.details, singleUnit: true, rarity: item.rarity,
        costs:item.buyer?{buyerGold:item.price}:undefined,
        reason:item.buyer?.max===0?'The buyer has filled this order.':null
      }));
      if (context.hides > 0) offers.push(signed('hides', 'Hides', context.hideIcon,
        context.hidePrice, Math.min(context.hides,context.hideBuyer?.max ?? context.hides), context.hides, { priceUnit: 'each', costs:context.hideBuyer?{buyerGold:context.hidePrice}:undefined }));
      return offers;
    }

    function provider(entry, direction) {
      const market = pageOf(entry) === MARKET;
      function readContext() {
        const context = read(entry, direction);
        if (context.reason) return context;
        return { ...context, limits: market ? { farmSpace: context.farmSpace, allowance: context.allowance, buyerGold:context.buyer?.gold } :
          { bagSpace: context.bagSpace, buyerGold:context.buyerGold }, limitReasons: {
          farmSpace: 'The basket exceeds farm bag capacity.', allowance: 'The baker’s daily limit changed.',
          bagSpace: 'The basket exceeds your bag capacity.'
        } };
      }
      return {
        readContext,
        listOffers: context => context.reason ? [] : market ? marketOffers(context) : context.healer?.offers ?? shopOffers(context),
        commit: (prepare, active = entry) => (market ? host.commitFarm : host.commitCharacter)(active, () => {
          const order = prepare();
          if (order.status !== 'quoted') return order;
          const live = readContext();
          const applied = market ? host.applyFarm(entry, order, live) : host.applyCharacter(entry, order, live, active?.saleToBank===true);
          if (applied?.status !== 'committed') return applied ?? Trade.reject('The trade could not be applied.');
          const vendor = live.vendorName;
          const wallet = market ? 'Household wallet' : active?.saleToBank ? 'Bank' : 'Carried gold';
          return { ...applied, payer: direction === 'buy' ? wallet : vendor,
            recipient: direction === 'buy' ? vendor : wallet,
            destination: direction === 'buy' ? (market ? 'Farm bag' : 'Bag') : vendor };
        })
      };
    }

    function basket(entry) {
      const direction = sectionOf(entry);
      const draft = state(entry);
      if (!draft.has(direction)) {
        const source = provider(entry, direction);
        draft.set(direction, Trade.create(source, source.readContext()));
      }
      return draft.get(direction);
    }

    function reviewTrade(entry) {
      const buying = pageOf(entry) === SUPPLIES;
      const trade = drafts.get(entry.callerInstanceId)?.get(buying ? 'buy' : 'sell');
      return trade?.revision() === (buying ? entry.purchaseRevision : entry.saleRevision) ? trade : null;
    }

    const needsReview = (page, direction) => direction === 'sell' && [SHOP, SALE].includes(page);
    const isReview = page => page === REVIEW || page === SUPPLIES;

    function guard(entry) {
      if (isReview(pageOf(entry))) return reviewTrade(entry)?.isPending() ?
        { status: 'block', reason: 'Finishing your trade.' } : { status: 'allow' };
      const trade = drafts.get(entry.instanceId)?.get(sectionOf(entry));
      if (trade?.isPending()) return { status: 'block', reason: 'Finishing your trade.' };
      const edit = standEdits.get(entry.instanceId);
      if (trade?.hasDraft() || edit?.operation) return {
        status: 'confirm', reason: edit?.operation ? (entry.pageId === STAND ? 'Discard stand changes?' : 'Discard this transfer?') : 'Discard your basket?',
        key: [entry.instanceId, sectionOf(entry), trade?.revision() ?? edit.revision].join(':')
      };
      return { status: 'allow' };
    }

    const sections = [section('buy', 'Buy'), section('sell', 'Sell'), section('services', 'Services')];
    const states = ['ready', 'empty', 'selected', 'disabled', 'stale', 'receipt'];
    const pages = [
      { id: MARKET, title: 'Farmers’ Market', entryPoints: ['farmmarket'],
        sections, fixtures: ['M147', 'M148', 'P07', 'market-eight-goods'],
        actions: [...common, action('stand', 'Market stand', 'secondary', STAND),
          action('funds', 'Household funds', 'secondary', FUNDS)] },
      { id: FUNDS, title: 'Household funds', entryPoints: ['market-funds'], sections: [],
        fixtures: ['household-transfer'], actions: [
          ...Object.entries(walletOps).map(([id, label]) => action(id, label)),
          ...walletControls.map(id => action(id, id))
        ] },
      { id: SHOP, title: 'Stallkeeper', entryPoints: ['stallkeep','shopkeep','specialist','resident-trade','peddler'],
        sections, fixtures: ['P06', 'mixed-purchase', 'mixed-sale'],
        actions: [...common,action('stock-filter','Filter stock'),action('inspect','Inspect','secondary','shop.offer')] },
      { id: HEALER, title: 'Healer', entryPoints: ['healer'],
        sections: sections.filter(item => item.id !== 'sell'), fixtures: ['M112', 'healer-mixed-purchase'],
        actions: [...common, action('review-purchase', 'Review purchase', 'primary', SUPPLIES)] },
      { id: SUPPLIES, title: 'Review purchase', sections: [], entryPoints: ['healer-purchase-review'],
        fixtures: ['itemized-healer-purchase'], actions: [action('confirm-purchase', 'Buy', 'primary')] },
      { id: SALE, title: 'Sell goods', entryPoints: ['travelling-merchant-sell'], sections: [],
        fixtures: ['travel-mixed-sale'], actions: common },
      { id: STAND, title: 'Market stand', entryPoints: ['farmmarket-stand'], sections: [],
        fixtures: ['M172', 'stand-stock'], actions: [
          ...standActions.map(id => action(id, id === 'reprice' ? 'Reprice' : id[0].toUpperCase() + id.slice(1))),
          action('details', 'Details'), ...standControls.map(id => action(id, id))
        ] },
      { id: REVIEW, title: 'Review sale', sections: [], entryPoints: ['market-sale-review'],
        fixtures: ['itemized-sale'], actions: [action('confirm-sale', 'Sell', 'primary'),action('bank-sale','Sell to bank')] },
      { id: 'market.details', title: 'Details', entryPoints: ['market-details'], sections: [],
        fixtures: ['market-item-details'], actions: [] }
    ].map(page => ({
      ...page, owner: 'D-H', family: 'merchant', inputMode: 'menu', states,
      slots: ['details', 'dock'], availability: entry => !host.context(entry).reason,
      provider: view, exitPolicy: { close: 'guarded', guard }
    }));

    function services(context) {
      return host.services(context).filter((service, index, all) =>
        all.findIndex(item => item.id === service.id) === index);
    }

    function standView(entry, context) {
      const { summary, rows, actions, listings = [], paid } = host.stand(context);
      const edit = standEdits.get(entry.instanceId);
      const listing = listings.find(item => item.key === edit?.key);
      const controls = actions.filter(item => standActions.includes(item.id));
      const editing = Boolean(listing && edit.operation);
      const adjustments = [];
      const pair = (id, label, value, downLabel, upLabel, minimumReason) => {
        const stepper = { id, label, value };
        adjustments.push(
          { id: id + '-down', label: '−', accessibleLabel: downLabel, enabled: edit[id] > 1,
            reason: minimumReason, showReason: false, stepper: { ...stepper, side: 'decrease' } },
          { id: id + '-up', label: '+', accessibleLabel: upLabel,
            stepper: { ...stepper, side: 'increase' } }
        );
        if (host.form) adjustments.push({ id: id + '-amount', label: 'Enter ' + label.toLowerCase() });
      };
      const detail = listing && (listing.sold + ' sold · ' + listing.gross + ' gold earned · Local rate ' + listing.reference +
        ' gold' + (listing.forecast == null ? '' : ' · About ' + listing.forecast.toFixed(1) + ' units per day at ' + listing.ask + ' gold'));
      if (listing && !edit.operation) {
        for (const [id, label, enabled] of [
          ['stock', 'Stock', paid && listing.held > 0 && listing.tradeable],
          ['reprice', 'Reprice', listing.ask > 0],
          ['withdraw', 'Withdraw', listing.stock > 0],
          ['estimate', 'Preview ask', true]
        ]) {
          controls.push({ id, label, targetId: listing.key, enabled: Boolean(enabled),
            reason: 'Check the listing, stock and lease.' });
        }
      }
      if (editing) {
        if (['stock', 'withdraw'].includes(edit.operation)) {
          pair('units', 'Units', String(edit.units), 'Fewer units', 'More units', 'Minimum one unit.');
        }
        if (edit.operation !== 'withdraw' && (edit.operation !== 'stock' || !listing.ask)) {
          pair('ask', 'Ask', edit.ask + ' gold', 'Lower ask', 'Raise ask', 'Minimum one gold.');
        }
      }
      const visibleRows = editing ? rows.filter(row => row.id === listing.key) : rows;
      return {
        title: 'Market stand', summary, listKind: 'trade', itemLabel: 'Item', countLabel: 'Listed', priceLabel: 'Ask',
        balance: { label: 'Household', amount: context.balance }, actionLayout: editing ? 'steppers' : 'list',
        rows: visibleRows.map(row => ({ ...row, selected: edit?.key === row.id, actionId: 'details' })),
        actions: editing ? adjustments : edit?.operation ? [] : controls,
        dock: editing ? { actions: [
          { id: 'stand-cancel', label: 'Cancel' },
          { id: 'stand-apply', label: edit.operation === 'estimate' ? 'Preview' : 'Apply', primary: true }
        ] } : undefined,
        details: detail,
        message: edit?.message
      };
    }

    function standDispatch(id, target, entry, context) {
      const view = standView(entry, context);
      const edit = standEdits.get(entry.instanceId);
      if (id === 'details' && view.rows.some(row => row.id === target)) {
        if (edit?.operation) return Trade.reject('Finish or cancel the current stand action.');
        standEdits.set(entry.instanceId, { key: target, revision: edit?.revision ?? 0 });
        return { status: 'updated', nextFocusId: target };
      }
      if (![...view.actions, ...(view.dock?.actions ?? [])].some(item => item.id === id && (item.targetId ?? null) === target && item.enabled !== false)) {
        return Trade.reject('This stand action is unavailable.');
      }
      if (id === 'rent' || id === 'renew') return host.performStand(id, target, context, entry);
      if (standActions.includes(id)) {
        const listing = host.stand(context).listings?.find(item => item.key === target);
        if (!listing) return host.performStand(id, target, context, entry);
        standEdits.set(entry.instanceId, { key: target, operation: id, units: 1,
          ask: listing.ask || Math.max(1, Math.round(listing.reference)), revision: (edit?.revision ?? 0) + 1 });
      } else if (id === 'units-amount' || id === 'ask-amount') {
        const field = id === 'units-amount' ? 'units' : 'ask';
        return editAmount(entry, edit, field, field === 'units' ? 'Units' : 'Asking price');
      } else if (id === 'stand-apply') {
        const result = host.performStand(edit.operation, edit.key, context, entry, edit);
        if (result.status === 'rejected') {
          edit.message = result.reason;
          return result;
        }
        standEdits.set(entry.instanceId, { key: edit.key, revision: edit.revision,
          message: result.forecast == null ? 'Stand updated.' : 'About ' + result.forecast.toFixed(1) + ' units per day.' });
      } else if (id === 'stand-cancel') {
        standEdits.set(entry.instanceId, { key: edit.key, revision: edit.revision });
      } else if (standControls.includes(id)) {
        const field = id.startsWith('units') ? 'units' : 'ask';
        edit[field] = Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, edit[field] + (id.endsWith('up') ? 1 : -1)));
        edit.revision++;
        return { status: 'updated' };
      }
      return { status: 'updated', nextFocusId: target ?? edit?.key };
    }
    function editAmount(entry, edit, field, label) {
      const revision = edit.revision;
      return host.form(entry, { type: 'quantity', title: 'Enter ' + label.toLowerCase(), label,
        minimum: 1, value: edit[field], confirmLabel: 'Use amount' }, value => {
        if (standEdits.get(entry.instanceId) !== edit || edit.revision !== revision ||
          host.context(entry).reason) return Trade.reject('This edit is no longer available.');
        if (!Number.isSafeInteger(value) || value < 1) return Trade.reject('Enter a positive whole number.');
        edit[field] = value;
        edit.revision++;
        return { status: 'updated' };
      });
    }

    function walletView(entry, context) {
      if (!host.wallet) return {};
      const { cash, bank, household } = host.wallet(context);
      const edit = standEdits.get(entry.instanceId);
      const balance = { label: 'Household', amount: household };
      const note = 'Purse ' + cash + ' gold · Bank ' + bank + ' gold';
      if (!edit?.operation) return { balance, note, actionLayout: 'list', message: edit?.message,
        actions: Object.entries(walletOps).map(([id, label]) => ({ id, label, icon: 'coin' })) };
      return { balance, note, message: edit.message, details: walletOps[edit.operation],
        actions: host.form ? [{ id: 'wallet-amount', label: 'Enter amount' }] : [],
        dock: { summary: edit.units + ' gold', actions: [
          { id: 'wallet-less', label: 'Less gold', enabled: edit.units > 1, reason: 'Minimum one gold.' },
          { id: 'wallet-more', label: 'More gold' }, { id: 'wallet-apply', label: 'Transfer', primary: true },
          { id: 'wallet-cancel', label: 'Cancel' }
        ] } };
    }

    function walletDispatch(id, entry, context) {
      const { actions, dock } = walletView(entry, context);
      if (![...(actions ?? []), ...(dock?.actions ?? [])].some(item => item.id === id && item.enabled !== false)) {
        return Trade.reject('This household transfer is unavailable.');
      }
      const edit = standEdits.get(entry.instanceId);
      if (Object.hasOwn(walletOps, id)) {
        standEdits.set(entry.instanceId, { operation: id, units: 1, revision: (edit?.revision ?? 0) + 1 });
      } else if (id === 'wallet-cancel') {
        standEdits.set(entry.instanceId, { revision: edit.revision });
      } else if (id === 'wallet-amount') {
        return editAmount(entry, edit, 'units', 'Gold amount');
      } else if (id === 'wallet-apply') {
        const result = host.performWallet(entry, edit.operation, edit.units);
        if (result.status === 'rejected') edit.message = result.reason;
        else standEdits.set(entry.instanceId, { revision: edit.revision, message: 'Household funds updated.' });
        return result;
      } else {
        edit.units = Math.max(1, Math.min(Number.MAX_SAFE_INTEGER, edit.units + (id === 'wallet-more' ? 1 : -1)));
        edit.revision++;
      }
      return { status: 'updated' };
    }

    function view(entry) {
      const page = pages.find(item => item.id === pageOf(entry));
      const section = sectionOf(entry);
      const full = page.id !== 'market.details' && page.id !== FUNDS;
      const base = { title: page.title, rows: [], actions: [], layout: full ? 'full' : undefined };
      const context = read(entry, section);
      if (context.reason) return { ...base, section: page.sections.length ? section : undefined, message: context.reason };
      if (page.id === 'market.details') return { ...base, title: entry.label, detailIcon: entry.detailIcon,
        details: entry.details, detailAmount: Number.isSafeInteger(entry.detailPrice) ? { amount: entry.detailPrice } : undefined };
      if (isReview(page.id)) {
        const buying = page.id === SUPPLIES;
        const model = reviewTrade(entry)?.snapshot();
        const quote = model?.current;
        const valid = quote?.status === 'quoted';
        const reason = model?.pending ? (buying ? 'Saving your purchase.' : 'Saving your sale.') :
          valid ? undefined : quote?.reason ?? 'Go back and review your selection.';
        return { ...base, subtitle: context.vendorName, listKind: 'trade',
          countLabel: 'Units', priceLabel: buying ? 'Cost' : 'Proceeds',
          rows: valid ? quote.lines.map(line => {
            const offer = model.offers.find(item => item.id === line.id);
            return { id: line.id, label: line.label, count: line.quantity,
              price: line.total ?? line.quantity * line.price, icon: offer?.icon };
          }) : [],
          message: model?.message || (valid ? buying ? 'Purse after purchase · '+quote.balance+' gold' :
            host.salePreview?.(context.actor,quote) : quote?.reason ?? 'Go back and review your selection.'),
          dock: { amount: valid ? { amount: quote.total, sign: buying ? '−' : '+' } : undefined,
            actions: [{ id: buying ? 'confirm-purchase' : 'confirm-sale', label: buying ? 'Buy' : host.salePreview?'Sell · Purse':'Sell',
              enabled: !reason, reason },...(!buying&&host.salePreview?[{id:'bank-sale',label:'Sell · Bank',enabled:!reason,reason}]:[])] }
        };
      }
      if (page.id === STAND) return { ...base, ...standView(entry, context) };
      if (page.id === FUNDS) return { ...base, ...walletView(entry, context) };
      const balance = { label: page.id === MARKET ? 'Household' : 'Purse', amount: context.balance };
      const title = [HEALER,SHOP,SALE].includes(page.id) ? context.vendorName || page.title : page.title;
      const serviceAction = service => ({
        ...service, icon: service.icon ?? serviceIcons[service.id], id: 'service', targetId: service.id
      });
      const options = services(context);
      const tasks = options.filter(service => service.sectionId !== 'sell');
      const sellers = options.filter(service => service.sectionId === 'sell');
      const catalogue = context.catalogue;
      const offers = catalogue?.offers ?? [];
      if (page.id === SHOP) {
        // Show the sections the vendor supports even if the player has no
        // eligible goods. A one-section stall has no redundant tab strip.
        base.availableSections = sections.filter(({id}) => id === section || (
          id === 'buy' ? (context.supplies?.rows ?? context.stock).length || offers.some(item => item.sign !== '+') :
          id === 'sell' ? context.canSell !== false || catalogue?.buysHides || sellers.length || offers.some(item=>item.sign==='+') :
          tasks.length
        )).map(({id}) => id);
        base.note = catalogue?.note;
      }
      if (section === 'services') return { ...base, title, balance, section, actionLayout: 'list', actions: [
        ...(page.id === MARKET ? [{ id: 'stand', label: 'Market stand', icon: 'seed' }] : []),
        ...(page.id === MARKET && host.wallet ? [{ id: 'funds', label: 'Household funds', icon: 'coin' }] : []),
        ...tasks.map(serviceAction)
      ] };
      const model = basket(entry).snapshot();
      const missing = model.selected.filter(line => !model.offers.some(offer => offer.id === line.id));
      const quantities = new Map(model.selected.map(line => [line.id, line.quantity]));
      const current = model.current;
      const focused = model.focus;
      const selected = quantities.get(focused);
      const offer = model.offers.find(item => item.id === focused);
      const valid = current?.status === 'quoted';
      const review = needsReview(page.id, section);
      const purchase = page.id === HEALER;
      const canSelect = purchase ? false : review ? model.offers.some(item => commonGear(item) && item.enabled && !quantities.has(item.id)) :
        model.canSelectMore;
      const verb = purchase ? 'Review' : review ? selected && !offer?.singleUnit ? 'Review' : 'Review sale' :
        section === 'buy' ? 'Buy' : 'Sell';
      const dailyLimit = page.id === MARKET && section === 'sell' && focused === OATS &&
        selected >= context.allowance;
      const shortcuts = tasks.filter(service => service.prominent);
      const individual = offers.filter(item => section === (item.sign === '+' ? 'sell' : 'buy'));
      if (section === 'sell') shortcuts.push(...sellers);
      const display = {
        ...base, title, section: page.sections.length ? section : undefined, balance, compact: true, listKind: 'trade',
        itemLabel: 'Item', countLabel: page.id === SHOP && section === 'buy' ? 'Stock' : purchase ? 'Qty' : 'In bag',
        priceLabel: purchase ? 'Cost' : section === 'sell' && catalogue?.buysHides ? 'Lot total' : 'Each',
        actionLayout: canSelect || shortcuts.length ? 'list' : undefined,
        rows: [...model.offers, ...missing.map(line => ({
          id: line.id, label: line.label, note: 'No longer available', enabled: false
        }))].map(item => ({
          id: item.id, label: item.label, icon: item.icon,
          count: purchase && quantities.has(item.id) ? String(quantities.get(item.id)) : item.count,
          quantity: purchase || item.singleUnit || item.id === OATS && item.id === focused ? undefined : quantities.get(item.id),
          note: item.id === OATS && item.id === focused && selected && item.note ?
            'Limit ' + context.allowance + ' today' : item.note,
          price: purchase && item.price != null ?
            Trade.lineCost(item, quantities.get(item.id) ?? 1) : item.price,
          selected: quantities.has(item.id),
          enabled: quantities.has(item.id) || item.enabled, reason: item.reason,
          actionId: 'toggle', detailsActionId: item.price == null ? null : 'details'
        })).concat(individual.map(item => ({
          id:item.id, label:item.label, icon:item.icon, count:item.count,
          price:item.price, note:item.note, actionId:'inspect',
          traded:item.operation==='exchange' && item.sign!=='+',
          dimmed:item.operation==='skill-tome' && !!item.reason
        }))),
        actions: [...shortcuts.map(serviceAction),
          ...(canSelect ? [{ id: 'select-all', label: review ? 'Select common' : 'Select eligible' }] : [])],
        message: model.receipt ? receiptMessage(model.receipt) : model.message || current?.reason ||
          (valid&&page.id===SHOP&&section==='buy'?'Purse after purchase · '+current.balance+' gold':null) ||
          (!model.offers.length && !individual.length && !sellers.length ? 'No goods available.' : null),
        dock: current && {
          summary: model.selected.length === 1 && model.selected[0].quantity > 1 ?
            singleGood(model.selected[0]) : model.selected.length + ' selected',
          amount: valid ? { amount: current.total, sign: section === 'sell' ? '+' : '−' } : undefined,
          actions: [
            ...(selected && offer?.enabled && !offer.singleUnit ? [
              { id: 'decrease', targetId: focused, label: '−' },
              { id: 'increase', targetId: focused, label: '+', enabled: selected < model.maximum,
                showReason: false, reason: dailyLimit ? 'Daily limit reached' : 'Maximum selected' },
              { id: 'max', targetId: focused, label: 'Max' }
            ] : []),
            ...(selected && offer?.enabled && model.priceChanged ?
              [{ id: 'review', targetId: focused, label: 'Review price' }] : []),
            { id: 'clear', label: 'Clear' },
            { id: purchase ? 'review-purchase' : review ? 'review-sale' : 'submit', label: verb,
              accessibleLabel: purchase ? 'Review purchase' : review ? 'Review sale' : undefined, enabled: valid && !model.pending,
              showReason: false, reason: model.pending ? 'A transaction is pending.' : current.reason }
          ]
        }
      };
      return page.id === SHOP && section === 'buy' && catalogue?.tradesGoods ?
        stock.view(entry,display,model.selected.length > 0) : display;
    }

    function dispatch(id, targetId, entry) {
      if (drafts.get(entry.instanceId)?.get(sectionOf(entry))?.isPending()) {
        return Trade.reject('A transaction is pending.');
      }
      const current = pageOf(entry), direction = sectionOf(entry);
      const context = read(entry, direction);
      if (context.reason) return Trade.reject(context.reason);
      if (isReview(current)) {
        const trade = reviewTrade(entry);
        const bank=id==='bank-sale' && current===REVIEW && !!host.salePreview;
        if ((!bank && id !== (current === SUPPLIES ? 'confirm-purchase' : 'confirm-sale')) || !trade ||
            host.current()?.instanceId !== entry.instanceId) {
          return Trade.reject('This trade review is no longer active.');
        }
        return trade.submit(bank?{...entry,saleToBank:true}:entry).then(result => {
          if (result.status === 'committed') (host.finishReview ?? host.finishSale)?.(entry, result);
          return result;
        });
      }
      if (current === STAND) return standDispatch(id, targetId, entry, context);
      if (id === 'section' && pages.find(page => page.id === current)?.sections.some(section => section.id === targetId)) {
        return host.selectSection(targetId, entry, guard(entry).status === 'confirm');
      }
      if (current === FUNDS) return walletDispatch(id, entry, context);
      if (id === 'funds' && current === MARKET && direction === 'services' && host.wallet) {
        return host.openPage(FUNDS, entry);
      }
      if (id === 'stand' && current === MARKET && direction === 'services') {
        return host.openPage(STAND, entry);
      }
      if (id === 'service') {
        const service = services(context).find(item => item.id === targetId &&
          (direction === (item.sectionId === 'sell' ? 'sell' : 'services') || item.prominent));
        return service && service.enabled !== false ? host.performService(targetId, context) :
          Trade.reject(service?.reason ?? 'This service is unavailable.');
      }
      if (!['buy', 'sell'].includes(direction)) return Trade.reject('Choose Buy or Sell.');
      if (id === 'stock-filter' && current === SHOP && direction === 'buy' && context.catalogue?.tradesGoods)
        return stock.set(entry,targetId,basket(entry).hasDraft());
      if (id === 'inspect' && current === SHOP) return host.inspect(targetId,entry);
      if (current === HEALER && direction !== 'buy') return Trade.reject('This healer does not buy goods.');
      const trade = basket(entry);
      if (id === 'review-purchase' && current === HEALER && trade.snapshot().current?.status === 'quoted') {
        return host.openPage(SUPPLIES, entry, { sourcePageId: current, purchaseRevision: trade.revision() });
      }
      const review = needsReview(current, direction);
      if (id === 'review-sale' && review && trade.snapshot().current?.status === 'quoted') {
        return host.openPage(REVIEW, entry, { sourcePageId: current, saleRevision: trade.revision() });
      }
      if (id === 'submit' && !review && current !== HEALER) return trade.submit().then(result => {
        if (result.status === 'committed') host.afterTrade?.(result, entry);
        return result;
      });
      if (id === 'select-all') return trade.selectAll(review ? commonGear : undefined);
      if (['toggle', 'clear', 'increase', 'decrease', 'max', 'review'].includes(id)) return trade.change(id, targetId);
      if (id === 'details') {
        const offer = trade.snapshot().offers.find(item => item.id === targetId);
        if (offer) {
          trade.change('focus', targetId);
          return host.openDetails(offer, entry);
        }
      }
      return Trade.reject('This action is unavailable.');
    }

    return { pages, view, dispatch, discard(entry) {
      stock.discard(entry);
      standEdits.delete(entry.instanceId);
      drafts.delete(entry.instanceId);
    } };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuMarket;
