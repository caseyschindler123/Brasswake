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
    action('bank-clear', 'Cancel transfer'), action('bank-sort', 'Organize'),
    action('bank-browse','View contents'),
    action('bank-protection', 'Protection', 'secondary', bankProtectionPage),
    action('inspect-bank-gear', 'Inspect gear', 'secondary', bankGearPage),
    action('deposit', 'Deposit', 'primary'), action('withdraw', 'Withdraw', 'primary'),
    action('less', '−'), action('more', '+'), action('all', 'All')];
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
    const openBags = new Map();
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
        key: JSON.stringify([entry.instanceId, entry.section, draft.revision, draft.line.id]) } : { status: 'allow' };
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
        actions: [action('confirm', 'Confirm', 'primary'),action('confirm-bank','Sell to bank'), action('service', 'Open service')] }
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
        const kind=item?.ref?.store==='catch'?'Catch':item?.kitId==='fishing' && item.ref.store==='supplies'?'Lure':
          item?.ref?.store==='supplies' && item.item?.kitId==='fishing'?'Lure':null;
        const slots=[...new Set([item?.equippedSlot,...(item?.assignments??[]).map(a=>a.slot)].filter(Boolean))];
        return item ? { ...base, title: item.label, detailIcon: item.icon, details: [
          [kind,'Quantity '+item.count].filter(Boolean).join(' · '),item.details??item.weight,
          slots.length?'Assigned to '+slots.join(', '):null,item.reason].filter(Boolean).join('\n') } :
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
          details: offer?.details ?? offer?.note, note: current && !reason && offer.salePreview ? offer.salePreview() : offer?.destination,
          workspace: current ? equipmentReview(entry, offer) : undefined,
          dock: { amount: current && Number.isSafeInteger(offer.price) ? { amount: offer.price, sign: offer.price ? offer.sign ?? '−' : undefined } : undefined,
            actions: offer?.salePreview ? [shown('confirm',offer.intent+' · Purse',null,reason),
              shown('confirm-bank',offer.intent+' · Bank',null,reason)] : [shown('confirm', offer?.intent ?? 'Buy', null, reason)] } };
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

    function bagPanel(entry,bank) {
      const bag=bank.sides.bag;
      const kits=new Map(bag.filter(row=>row.ref?.store==='kits').map(row=>[row.ref.id,row]));
      const key=openBags.get(entry.instanceId);
      const kit=kits.get(key),worn=key==='worn';
      const contents=bag.filter(row=>kit ? row.kitId===key && row!==kit :
        worn ? !!row.equippedSlot && row.ref?.store!=='kits' :
        row.ref?.store==='kits'|| !row.equippedSlot && !kits.has(row.kitId));
      return {contents,kit,worn};
    }

    function bankView(entry, live, base) {
      const {contents,kit,worn}=bagPanel(entry,live.bank);
      const nested=!!kit||worn;
      const visible={bank:live.bank.sides.bank,bag:contents};
      const draft = drafts.get(entry.instanceId);
      const side = draft?.side ?? 'bank';
      const focus = draft && live.bank.sides[side].find(row => row.id === draft.line.id);
      const direction = side === 'bag' ? 'deposit' : 'withdraw';
      const groups = ['bag','bank'].map(id => ({
        id, label:id==='bank'?'Bank box':kit?.label ?? (worn?'Equipped':'Bag'),
        status:id === 'bag' ? (nested?'':live.bank.cash + ' gold') : live.bank.used + ' / ' + live.bank.limit,
        rowIds:visible[id].map(row => id + ':' + row.id),
        positions:id==='bag'&&nested ? [] : live.bank.positions(id,visible[id]).map(([key,x,y]) => [id + ':' + key,x,y])
      }));
      Object.assign(groups[0],{nested,kitId:kit?.ref.id,portrait:live.bank.portrait,
        gauge:live.bank.weight?.kits?.[kit?.ref.id],whole:!!kit && focus===kit,
        empty:!contents.length && (worn?'Nothing equipped.':kit?'No items in this kit.':'')});
      if(kit) Object.assign(groups[0],{loose:true,placement:live.actor?.kitLayouts?.['bank-'+kit.ref.id],
        gear:contents.filter(row=>row.ref?.store==='tools'||kit.ref.id==='fishing'&&row.ref?.store==='supplies')
          .map(row=>'bag:'+row.id)});
      const rows = groups.flatMap(group => visible[group.id].map(row => {
        const selectedQuantity = group.id === side && row === focus ? draft.line.count : undefined;
        const unit = row.id === 'gold' ? ' gold' : '';
        const quantities = selectedQuantity == null ?
          (unit || row.count > 1 ? [row.count + unit] : []) :
          [selectedQuantity + unit + ' selected', row.count + unit + ' available'];
        return {
          id: group.id + ':' + row.id, label: row.label, icon: row.icon, count: row.count, actionId: 'bank-select',
          selected: selectedQuantity != null, selectedQuantity, enabled: true,
          slotLabel:worn&&group.id==='bag'?row.equippedSlot:undefined,
          ...(row.ref?.store==='kits'?{packKind:'profession',packId:row.ref.id,
            kitWeight:group.id==='bag'?live.bank.weight?.kits?.[row.ref.id]?.total:undefined}:{}),
          accessibleLabel: [group.label, row.label, row.equippedSlot,...quantities, row.weight, row.reason].filter(Boolean).join(' · ')
        };
      }));
      const actions = groups.map(group=>shown('bank-sort','Organize '+group.label,group.id));
      actions.push(shown('bank-browse',nested?'Back to Bag':'Equipped items',nested?'back':'worn'));
      if(kit) actions.push(shown('bank-browse','Deposit whole kit','whole'));
      // An edit belongs to one entry and its original quote. Only a registered
      // transfer or a drop can update the actor and the bank.
      let picker;
      if (focus) {
        const editable = focus.count > 1 || focus.id === 'gold';
        const whole = side==='bag' && focus===kit;
        const unassign = side==='bag' && (focus.equippedSlot || focus.assigned);
        const required = whole ? focus.slots : 0;
        const free = live.bank.limit-live.bank.used;
        const warning = focus.reason || (required>free ? 'Needs '+required+' bank slots. '+free+' free.' : '');
        let lastLine,lastPreview;
        const preview=()=>{
          if(warning)return warning;
          if(lastLine===draft.line)return lastPreview;
          lastLine=draft.line;
          if(!draft.line.count)return lastPreview='Choose a valid amount.';
          const projected=live.bank.preview?.(side,draft.line);
          const slots=focus.assignments?.map(a=>a.slot)??[];
          return lastPreview=[whole && required+' slots',projected?.destination && draft.line.count+' to '+projected.destination,
            ...[...new Set([focus.equippedSlot,...slots])].filter(Boolean),
            projected?.reason??projected?.summary].filter(Boolean).join(' · ');
        };
        picker = {
          key: side + ':' + focus.id, name: focus.label, max: focus.count,
          preview, combined:!!(unassign||whole),
          value: draft.input,
          edit(value) {
            if (!editable || draft !== drafts.get(entry.instanceId) || running.has(entry.instanceId)) return false;
            const count = /^\d+$/.test(value) ? Number(value) : 0;
            const valid = Number.isSafeInteger(count) && count >= 1 && count <= focus.count;
            draft.input = value;
            draft.line = {...draft.line, count: valid ? count : 0};
            draft.revision++;
            return valid;
          }
        };
        if (editable) {
          const stepper = { id:'bank-quantity', label:'Quantity', value:draft.input };
          actions.push(
            { ...shown('less','−',focus.id), accessibleLabel:'Decrease amount', stepper:{...stepper,side:'decrease'} },
            { ...shown('more','+',focus.id), accessibleLabel:'Increase amount', stepper:{...stepper,side:'increase'} },
            shown('all','All',focus.id)
          );
        }
        actions.push(shown('bank-clear','Cancel'));
        if (focus.id !== 'gold') actions.push(shown('inspect-bank-gear','Inspect',focus.id));
        const label=unassign ? (focus.equippedSlot?'Unequip':'Unassign')+' and deposit'+(whole?' kit':'') :
          whole?'Deposit whole kit':direction === 'deposit' ? 'Deposit' : 'Withdraw';
        actions.push(shown(direction,label,null,warning||null));
      } else {
        actions.push({...shown('bank-protection','Protection'), passageControl:true});
      }
      return {
        ...base, layout: 'full', actionLayout: picker ? 'steppers' : 'list', rows, actions,
        balance: { label: 'Bank', amount: live.bank.gold },
        inventory: { layout: 'grid', bank:true, groups, picker }
      };
    }

    function bankCommand(id, target, entry, live) {
      const key = entry.instanceId;
      const draft = drafts.get(key);
      const panel=bagPanel(entry,live.bank);
      if(id==='bank-browse'){
        if(target==='whole' && panel.kit){
          const row=panel.kit;
          drafts.set(key,{side:'bag',line:{id:row.id,count:1,quote:row.quote,confirm:true},input:'1',revision:0});
        } else if(target==='worn'||target==='back'){
          drafts.delete(key);
          if(target==='worn')openBags.set(key,'worn');
          else openBags.delete(key);
        } else return rejected('Open the kit first.');
        messages.delete(key);
        return updated();
      }
      if (id === 'bank-clear') {
        drafts.delete(key);
        messages.delete(key);
        return updated();
      }
      if (id === 'bank-sort') return consume(entry, () => host.arrangeBank(entry,target,
        {organize:true,aspect:1,kit:target==='bag'?panel.kit?.ref.id:undefined}));
      const side = id === 'bank-select' ? target?.split(':',1)[0] : draft?.side;
      const rowKey = id === 'bank-select' ? target?.slice(side.length+1) : target;
      const row = ['bank','bag'].includes(side) && live.bank.sides[side].find(item => item.id === rowKey);
      if (id === 'bank-protection' && !draft) {
        return host.openOffer(entry, { pageId: bankProtectionPage, sourcePageId: entry.pageId, sourceSection: 'protect' });
      }
      if (id === 'bank-select') {
        if (!row || side==='bag' && !panel.contents.includes(row)) return rejected('This item is unavailable.');
        if(side==='bag' && row.ref?.store==='kits'){
          openBags.set(key,row.ref.id);
          drafts.delete(key);
          messages.delete(key);
          return updated();
        }
        if (draft?.side === side && draft.line.id === rowKey) drafts.delete(key);
        else drafts.set(key,{side, line:{id:rowKey,count:1,quote:row.quote,confirm:true},input:'1',revision:0});
        messages.delete(key);
        return updated(target);
      }
      const direction = side === 'bag' ? 'deposit' : 'withdraw';
      if (id === direction && target == null && draft) {
        if (!draft.line.count) return rejected('Choose a valid amount.');
        return consume(entry, async () => {
          const selection = [draft.line];
          const result = await host.moveBank(entry, selection, side);
          if (result.status === 'committed') {
            drafts.delete(key);
            if(side==='bag' && panel.kit?.id===draft.line.id)openBags.delete(key);
            const summary = bankSelectionSummary(selection, ' and ');
            messages.set(key, (direction === 'deposit' ? 'Deposited ' : 'Withdrew ') + summary + '.');
          }
          return result;
        });
      }
      const selected = draft?.line;
      if (!selected || selected.id !== target || !row || row.quote !== selected.quote)
        return rejected('Select an available item.');
      if (id === 'inspect-bank-gear' && target !== 'gold') {
        return host.openOffer(entry, { pageId: bankGearPage, sourcePageId: entry.pageId,
          sourceSection: side, offerId: target });
      }
      if (['all','less','more'].includes(id)) {
        const count = id === 'all' ? row.count :
          Math.max(1, Math.min(row.count, selected.count + (id === 'more' ? 1 : -1)));
        draft.line = {...selected,count};
        draft.input = String(count);
        draft.revision++;
        return updated();
      }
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
      if ((id === 'confirm'||id==='confirm-bank') && entry.pageId === reviewPage) return consume(
        entry, () => host.confirmOffer(entry, quoteTerms,id==='confirm-bank')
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
      const kitIcon=side==='bag' && row?.ref?.store==='kits';
      if (!row || row.reason && !kitIcon || side==='bag' && (!kitIcon&&(row.equippedSlot||row.assigned) ||
        !bagPanel(entry,live.bank).contents.includes(row))) return;
      const draft = drafts.get(entry.instanceId);
      const line = draft?.side === side && draft.line.id === row.id ? draft.line : null;
      const selection = line || {id:row.id,count:row.count,quote:row.quote};
      return (destination, point) => consume(entry, async () => {
        if (side === destination) return host.arrangeBank(entry,side,{...point,id:row.id});
        if (kitIcon) return rejected('Open the kit and select Whole kit to deposit it.');
        if (!['bag','bank'].includes(destination) || (line && (drafts.get(entry.instanceId)?.line !== line || !line.count)))
          return rejected('Review the current transfer.');
        // A heavy withdrawal must show its effect before it can strand the player.
        if(side==='bank' && live.bank.preview?.(side,selection)?.over){
          drafts.set(entry.instanceId,{side,line:selection,input:String(selection.count),revision:0});
          messages.delete(entry.instanceId);
          return updated(key);
        }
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
      openBags.delete(entry.instanceId);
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
