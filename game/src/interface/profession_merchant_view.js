const ProfessionMerchantView = (() => {
  const presentation = typeof module === 'undefined' ? InventoryPresentation : require('./inventory_presentation.js');
  const view = typeof module === 'undefined' ? ProfessionKitView : require('./profession_kit_view.js');

  function renderProductList(rows) {
    return presentation.merchantRows(rows, {label: 'Goods for sale', emptyText: 'No goods in stock.'});
  }

  function purchaseBlockers({price, gold, reason, available = true}) {
    const shortfall = Math.max(0, price - gold);
    return [
      shortfall ? `You need ${shortfall} more gold.` : '',
      reason || (available ? '' : 'This item is unavailable.')
    ].filter(Boolean);
  }

  function renderProductDetail({description, comparison, amount, gold, reason, available, priceHTML, offerId}) {
    const blockers = purchaseBlockers({price: amount, gold, reason, available});
    return `<div class="profession-merchant-detail">${description}${view.comparison(comparison)}
      ${blockers.map(blocker => `<p>${view.escape(blocker)}</p>`).join('')}
      <div class="row"><button type="button" class="btn solid" data-a="shopbuycommit" data-id="${view.escape(offerId)}"${blockers.length ? ' disabled' : ''}>
      Buy for ${priceHTML} gold</button></div></div>`;
  }

  function createOfferSession() {
    let stock = null;
    let review = null;
    let sequence = 0;
    function valid(context, session = stock) {
      return !!stock && session === stock && context.actor === stock.actor &&
        context.world === stock.world && context.vendor === stock.vendor && context.inReach;
    }
    return {
      open({actor, world, vendor}) {
        review = null;
        stock = {actor, world, vendor};
        return stock;
      },
      valid,
      invalidate() {
        stock = null;
        review = null;
      },
      review(context, product, terms) {
        if (!valid(context)) return;
        review = {id: String(++sequence), product, terms};
        return review;
      },
      consume(context, id, product, terms) {
        if (!valid(context) || review?.id !== id) return false;
        const offer = review;
        review = null;
        return offer.product === product && offer.terms === terms;
      }
    };
  }

  // Live product descriptions can travel through a menu frame. Mutation
  // closures stay with the source and are looked up again on confirmation.
  function catalogue(source, live) {
    const collection = source.read(live);
    if (!collection) return null;
    const { products, ...display } = collection;
    return { ...display, offers: products.map(product => {
      const quote = product.quote();
      const price = quote.amount;
      const comparison = quote.comparison?.map(row =>
        row.label + ' ' + row.current + ' → ' + row.candidate).join(' · ');
      return {
        id: product.id, label: product.name, icon: product.icon, count: product.stock,
        price, quantity: quote.count, destination: quote.destination, operation: product.operation,
        intent: product.intent, sign: product.sign, note: product.note, details: [product.details ?? product.note, comparison, quote.payment?.summary].filter(Boolean).join(' · '),
        weight: product.weight, equipmentComparison: product.equipmentComparison, preview: product.preview, salePreview: product.salePreview,
        reason: quote.reason || (!quote.available ? 'This offer is unavailable.' :
          !Number.isSafeInteger(price) || price < 0 ? 'Price unavailable.' :
            product.sign !== '+' && (quote.payment ? !quote.payment.affordable : price > collection.balance.amount) ? 'You need more gold.' : null),
        terms: [quote.terms ?? null, comparison ?? null, quote.payment ?? null]
      };
    }) };
  }

  function applyCatalogue(source, live, offer) {
    const product = source.read(live)?.products.find(candidate => candidate.id === offer.id);
    return product?.apply ? product.apply(product.quote()) :
      { status: 'rejected', reason: 'This offer is no longer available.' };
  }
  function countryProducts({ actor, vendor, role, saleLoad, stock, foods, material, price, give, addFood, gearReview, pages = [] }) {
    const region = vendor.r;
    const products = [];
    const fail = reason => ({ status: 'rejected', reason });
    const receipt = (id, amount) => ({ status: 'committed', changes: [id, 'gold'], receipt: { item: id, amount } });
    function add(id, name, icon, amount, grant, extra = {}) {
      products.push({ id, name, icon, stock: extra.stock, operation: id, note: extra.note,
        weight: extra.weight, equipmentComparison: extra.comparison,
        quote: () => ({ amount, available: !extra.reason, reason: extra.reason, destination: extra.destination ?? 'Bag',
          terms: extra.terms }),
        apply(quote) {
          if (!quote.available || !Number.isSafeInteger(quote.amount) || actor.gold < quote.amount) {
            return fail(quote.reason ?? 'You need more gold.');
          }
          actor.gold -= quote.amount;
          if (grant() === false) return fail('The goods are no longer available.');
          return receipt(id, quote.amount);
        }
      });
    }
    for (const id of role.sells ?? []) {
      const [name, health, icon, amount] = foods[id];
      add('food-' + id, name, icon, Math.round(amount * (1 + (region - 1) * .45)),
        () => addFood(id, 1), { note: 'Restores ' + health + ' health' });
    }
    if (role.tonic) {
      add('bandages', 'Five bandages', 'bandage', 3 * region, () => { actor.bandages = (actor.bandages ?? 0) + 5; });
      add('draught', 'Healing Potion', 'draught', 7 * region, () => { actor.tonics++; });
    }
    if (role.mats) add('material', material, 'mat' + region, 6 * region, () => {
      actor.mats[region] = (actor.mats[region] ?? 0) + 1;
    });
    if (stock?.key) add('hint-key', 'Hint Key', 'hintkey', 22 * region, () => {
      actor.hints++;
      stock.key = 0;
    }, { stock: 1 });
    for (const item of stock?.items ?? []) add(item.id, item.name, item.ic, price(item), () => {
      const index = stock.items.findIndex(current => current.id === item.id);
      if (index < 0) return false;
      stock.items.splice(index, 1);
      return Boolean(give(item));
    }, { stock: 1, ...gearReview?.(item) });
    if (role.pages) products.push(...pages);
    const hides = actor.mats?.hide ?? 0;
    if (!role.materials && role.hides && hides) {
      const amount = hides * role.hides * region;
      products.push({
        id: 'hide-lot', name: 'Hides', icon: 'hide', stock: hides, intent: 'Sell', sign: '+',
        operation: 'sell-hides', salePreview:saleLoad?()=>saleLoad({...actor,mats:{...actor.mats,hide:0}},amount):null,
        quote: () => ({ amount, count: hides, available: Number.isSafeInteger(actor.gold + amount), destination: 'Purse' }),
        apply() {
          if (actor.mats.hide !== hides || !Number.isSafeInteger(actor.gold + amount)) return fail('The offer changed.');
          actor.mats.hide = 0;
          actor.gold += amount;
          const result = receipt('hide-lot', amount);
          return { ...result, receipt: { ...result.receipt, sold: true } };
        }
      });
    }
    return products;
  }

  function skillTomeProducts(actor, techniques,trade) {
    const {tomePrice:amount,tomeRequirement:minimum} = techniques;
    return techniques.tomeIds.map(id => {
      const rank = techniques.tomeRank(actor,id);
      const has = techniques.ownsTome(actor,id);
      const reason = techniques.tomeEligibility(actor,id);
      const name = techniques.labels[id] + ' Tome';
      const requirement = id === 'theft' ? 'Stealth, Hiding, Snooping or Stealing' : techniques.labels[id];
      return {
        id:'tome:'+id, name, icon:'tome:'+id, stock:has?0:1, operation:'skill-tome',
        note:has?'In your Bag':rank<minimum?(id==='theft'?'Best rank ':'Rank ')+rank+' / '+minimum:'Blessed',
        details:'Requires rank '+minimum+' in '+requirement+'. Open the book in your Bag to review your abilities or drag a matching scroll onto it. You keep it when you fall.',
        quote:()=>({amount,payment:trade?.payment(actor,amount),available:!reason,reason,destination:'Bag',terms:[rank,has]}),
        apply(offer) {
          const blocker=techniques.tomeEligibility(actor,id);
          if(blocker || (trade&&!trade.fundPurchase(actor,amount,offer?.payment)) || !Number.isSafeInteger(actor.gold) || actor.gold<amount)
            return {status:'rejected',reason:blocker || 'You need more gold.'};
          actor.gold-=amount;
          const first=!techniques.tomeIds.some(skill=>techniques.ownsTome(actor,skill));
          if(first)actor.tomeLesson={skill:id};
          actor.tomeSkills={...actor.tomeSkills,[id]:true};
          return {status:'committed',changes:['gold','bank.gold','tomeSkills',...(first?['tomeLesson']:[])],receipt:{item:'tome:'+id,amount}};
        }
      };
    });
  }

  function fieldPageProducts({ context, inventory, journal }, region, day) {
    const kits = journal.guideKits;
    return journal.research(region, day).map(page => {
      const kitId = kits[page.book], book = journal.books[page.book];
      const id = 'study:' + page.code;
      const intent = { kind:'research', kitId, region, day, ref:{store:'fieldLeaves', id:page.code} };
      const quote = () => inventory.quote(context(kitId), intent);
      const ready = () => {
        const {actor,worldId}=context(kitId);
        return inventory.view(actor,worldId,kitId).tier > 0;
      };
      return {
        id, name:page.entry.name + ' · Field page', icon:'scroll', operation:'research',
        note:book, details:'Add this page to ' + book + ' to learn its habitat.',
        quote() {
          const live = quote(), available = live.ok || live.reason === 'funds';
          return { amount:journal.price, destination:book, terms:[day, region, page.code], available,
            reason:available ? null : !ready() ? 'Bring the matching kit.' : 'Already recorded or collected.' };
        },
        apply() {
          const live = quote();
          if (!live.ok || !inventory.apply(context(kitId),live).ok)
            return {status:'rejected',reason:live.reason==='funds'?'You need more gold.':'This page is unavailable.'};
          return {status:'committed',changes:['gold','fieldJournal','professionInventory'],
            receipt:{item:id,amount:journal.price}};
        }
      };
    });
  }
  function allowanceComparison(inventory,formatWeight,kit,tier) {
    const weight=t=>formatWeight(Math.round(inventory.allowance(kit,t)*453592.37));
    return {label:'Weight allowance',current:weight(tier-1),candidate:weight(tier)};
  }
  function kitProduct({ inventory, context, trade, kit, id, name, icon, amount, intent, comparison, tool }) {
    const quote = () => inventory.quote(context(kit), intent);
    return {
      id, name, icon, stock: 1, operation: intent.kind,
      quote() {
        const live = quote();
        return { amount, count: 1, payment:trade?.payment(context(kit).actor,amount), destination: kit, terms: [intent.kind, intent.tier, intent.ref],
          available: live.ok || live.reason === 'funds', comparison: comparison?.(),
          reason: live.ok || live.reason === 'funds' ? null :
            live.reason === 'capacity' ? 'Already carried or storage is full.' : 'Requires the starter kit and previous tier.' };
      },
      apply(offer) {
        if(trade&&!trade.fundPurchase(context(kit).actor,amount,offer?.payment))
          return {status:'rejected',reason:'Review your funds.'};
        const live = quote();
        if (!live.ok || live.cost!==amount || !inventory.apply(context(kit), live).ok) {
          return { status: 'rejected', reason: 'The kit offer changed.' };
        }
        return { status: 'committed', changes: ['professionInventory', 'gold','bank.gold'], receipt: { item: id, amount,
          ...(tool ? { equip: { kit, id: tool.id } } : {}) } };
      }
    };
  }

  function workshopProducts({ actor, worldId, inventory, workshop, context, grant, brewingOnly,trade,formatWeight }) {
    const products = [];
    for (const [kit, definition] of Object.entries(workshop.kits)) {
      if (brewingOnly && kit !== 'alchemy') continue;
      const read = () => inventory.view(actor, worldId, kit);
      const opened = read(), tier = Math.max(2, opened.tier + 1);
      if (!opened.tier && grant) {
        const tool = workshop.starterTool(kit);
        products.push({ id:kit+'-starter', name:definition.name, icon:'workshop-'+kit+'-1',
          note:'Includes '+tool.name, stock:1, operation:'starter-kit',
          quote:()=>({amount:0,available:!read().tier,destination:definition.name}),
          apply:()=>grant(kit) ? {status:'committed',changes:['professionInventory'],receipt:{item:kit,amount:0}} :
            {status:'rejected',reason:'The starter kit is unavailable.'} });
        continue;
      }
      if (tier <= 3) {
        products.push(kitProduct({ inventory, context, trade,kit, id: kit + '-tier-' + tier,
          name: (tier === 2 ? 'Journeyman’s ' : 'Master’s ') + definition.name, icon: 'workshop-' + kit + '-' + tier,
          amount: tier === 2 ? 150 : 750, intent: { kind: 'upgrade', kitId: kit, tier },
          comparison: () => [
            { label: 'Tool slots', current: read().limits.tools, candidate: tier===2?2:4 },
            allowanceComparison(inventory,formatWeight,kit,tier)
          ]
        }));
      }
      const tool = workshop.starterTool(kit);
      products.push(kitProduct({ inventory, context, kit, id: tool.id, name: tool.name, icon: tool.icon,
        amount: 12, intent: { kind: 'buy', ref: { store: 'tools', id: tool.id }, item: tool, count: 1, unitPrice: 12 },
        comparison: () => [{ label: 'Tool', current: workshop.benchTool(context(kit), kit)?.name ?? 'None equipped',
          candidate: tool.name }], tool
      }));
    }
    return products;
  }

  function fieldSupplyProducts({ actor, worldId, inventory, context, kits, field, grant,trade,formatWeight }) {
    const products = [];
    for (const [kit, key] of [['field', 'hoe'], ['taming', 'crook']]) {
      const { tier, rows } = inventory.view(actor, worldId, kit);
      const label = kits[kit].name, tool = field.tools[key];
      if (!tier) products.push({
        id: kit + '-starter', name: 'Starter ' + label, icon: key, stock: 1, operation: 'starter-kit',
        quote: () => ({ amount: 0, available: !inventory.view(actor, worldId, kit).tier, destination: label }),
        apply: () => grant(kit, tool) === true ? { status: 'committed', changes: ['professionInventory'],
          receipt: { item: kit + '-starter', amount: 0 } } : { status: 'rejected', reason: 'The starter kit is unavailable.' }
      });
      if (tier && tier < 3) products.push(kitProduct({ inventory, context, trade,kit, id: kit + '-tier-' + (tier + 1),
        name: label + ' · Tier ' + (tier + 1), icon: key, amount: tier === 1 ? 150 : 750,
        comparison:()=>[{label:'Tool slots',current:tier,candidate:tier+1},allowanceComparison(inventory,formatWeight,kit,tier+1)],
        intent: { kind: 'upgrade', kitId: kit, tier: tier + 1 } }));
      if (tier && !rows.some(row => row.ref.id === tool.id)) products.push(kitProduct({
        inventory, context, kit, id: tool.id, name: tool.name, icon: key, amount: 12,
        intent: { kind: 'buy', unitPrice: 12, count: 1, ref: { store: 'tools', id: tool.id },
          item: { ...tool, kitId: kit, group: 'tools' } }
      }));
    }
    return products;
  }
  function createCatalogueSource(domain) {
    return { read(live) {
      const { actor, root } = live;
      const purse = { label: 'Purse', amount: actor.gold };
      const services = domain.services?.(live) ?? [];
      if (root === 'shop.resident' || root === 'shop.specialist') {
        if (domain.trade) return domain.trade(live,services);
        const state = domain.country(live);
        return state ? { balance: purse, services, products: countryProducts({ ...state, actor, vendor: live.vendor }) } : null;
      }
      if (root === 'shop.circle-pages') {
        const pages = domain.circlePages(live);
        return pages ? { ...pages, balance: purse, services } : null;
      }
      if (root === 'shop.special-sales') {
        return { balance: purse, services, products: domain.specialSales(live) };
      }
      if (root === 'shop.workshop-supplies') {
        return { title: 'Workshop supplies', balance: purse, services,
          products: workshopProducts({ ...domain.workshop(live), actor }) };
      }
      if (root === 'field.supplies') {
        return { title: 'Field supplies', balance: purse, services,
          products: fieldSupplyProducts({ ...domain.field(live), actor }) };
      }
      return { balance: purse, services, products: [] };
    } };
  }
  return {createCatalogueSource, catalogue, applyCatalogue, workshopProducts, fieldSupplyProducts, countryProducts, fieldPageProducts, skillTomeProducts, renderProductList, renderProductDetail, purchaseBlockers, createOfferSession};
})();
if (typeof module !== 'undefined') module.exports = ProfessionMerchantView;
