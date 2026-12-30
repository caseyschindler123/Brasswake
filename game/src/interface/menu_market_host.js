/* Bridge the merchant provider to live game state and save operations. */
const MenuMarketHost = (() => {
  const trade = typeof module !== 'undefined' && module.exports ? require('./menu_trade.js') : MenuTrade;
  const FARM = new Set(['market', 'market.services.stand', 'market.services.funds']);
  const isFarm = entry => FARM.has(entry.pageId === 'market.details' ? entry.sourcePageId : entry.pageId);
  const illustratedCrops = new Set(['barley', 'carrot', 'clover', 'duskflower', 'glassbell',
    'pear', 'silverthorn']);
  function standIcon(item) {
    if (!item.key.startsWith('crop:')) return item.icon;
    const crop = item.key.slice(5);
    if (crop === 'oats') return 'oat-bundle';
    return illustratedCrops.has(crop) ? 'plant-' + crop : item.icon;
  }

  const committed = (changes, extra) => ({ status: 'committed', changes, ...extra });

  function create(game) {
    const readyShop = Array.isArray(game.shop?.providers) && typeof game.shop?.context === 'function';
    const shop = readyShop ? game.shop : game.shop && (typeof module !== 'undefined' && module.exports ?
      require('./menu_shop_host.js') : MenuShopHost).create(game.shop);
    const providers = readyShop ? [...shop.providers] : shop ? [{ create: () =>
      (typeof module !== 'undefined' && module.exports ? require('./menu_shop.js') : MenuShop).create(shop) }] : [];
    const farmModule = !shop?.farm && game.farmMenus && (typeof module !== 'undefined' && module.exports ?
      require('./menu_farm.js') : MenuFarm);
    const farm = shop?.farm ?? farmModule?.createHost(game.farmMenus);
    if (farmModule && farm) providers.push({ create: () => farmModule.create(farm) });
    const professionModule = !shop?.profession && game.professionMenus && (typeof module !== 'undefined' && module.exports ?
      require('./menu_profession.js') : MenuProfession);
    const profession = shop?.profession ?? professionModule?.createHost(game.professionMenus);
    if (professionModule && profession) providers.push({ create: () => professionModule.create(profession) });
    let contact;
    function bindContact(entity, fields, catalogue) {
      if (!fields?.contactId || !fields.npcId) throw new TypeError('Market requires a Places contact');
      contact = { entity, contactId: fields.contactId, npcId: fields.npcId, catalogue };
    }

    function merchantBuyer(entity, product, base) {
      const shared = game.sharedBuyer?.(entity);
      return {buyer:shared ?? 'merchant:'+entity.r+':'+entity.kind,product,
        time:game.productiveTime(),budget:2500,max:product==='hides'?40:24,
        base,group:product==='hides'?'hides':null,calendar:game.commerceCalendar()};
    }
    function gearBuyer(entity, item) {
      const fenced=entity.kind==='peddler'&&item.stolen;
      const base=game.worth(item);
      return merchantBuyer(entity,fenced?'fence':'gear',fenced && item.shopBasis == null ? Math.round(base*1.1) : base);
    }
    function context(entry) {
      const scope = game.currentScope(), merchant = game.merchantContext();
      const actor = game.actor(), entity = game.vendor(), vendor = contact?.npcId;
      const farm = isFarm(entry);
      const healer = (entry.sourcePageId ?? entry.pageId) === 'shop.healer';
      const travellingSale = entry.pageId === 'shop.sales' || entry.sourcePageId === 'shop.sales';
      const retail = contact?.catalogue && (entry.sourcePageId ?? entry.pageId) === 'shop.stallkeeper';
      if (!actor || !vendor || entry.npcId !== vendor || entry.contactId !== contact.contactId ||
        entity !== contact.entity || merchant.actor !== actor ||
        merchant.world !== game.world() || merchant.vendor !== entity || (!merchant.inReach && !shop?.allowsActivity?.(entity)) ||
        ['actorId', 'worldId', 'sessionId'].some(key => scope[key] == null || entry[key] !== scope[key]) ||
        (farm ? entity.kind !== 'farmmarket' : healer ? entity.kind !== 'healer' :
          !retail && !['stallkeep', 'shopkeep'].includes(entity.kind) && !(entity.kind==='specialist' && entity.tradeRole==='provisioner') &&
          !(travellingSale && (entity.kind === 'peddler' || game.saleVendor(entity))))) {
        return { reason: 'This merchant is no longer available.' };
      }
      const base = {
        ...game.places.contactFields(entry),
        ...scope, actor, world: game.world(), session: scope.sessionId, entity, vendor,
        vendorName: game.tradeTitle?.(entity) ?? (farm ? 'Baker' : entity.name || 'Stallkeeper')
      };
      if (farm) {
        const farmState = game.farmScreen.marketSnapshot(entity);
        return farmState ? { ...base, ...farmState } : { reason: 'The market is out of reach.' };
      }
      if (healer) {
        const supplies = game.healerMerchant?.(entity);
        return supplies ? { ...base, healer: supplies, bagSpace:supplies.supplies?.space, day: game.day(), balance: actor.gold } :
          { reason: 'This healer is no longer available.' };
      }
      const catalogue = retail ? shop.context({ ...entry, sourcePageId:contact.catalogue }) : null;
      if (catalogue?.reason) return catalogue;
      const itemRow = (item, price) => ({ id: item.id, label: item.name, icon: game.itemIcon?.(item), price,
        details: shop?.gearFacts?.(item)?.details });
      const equipped = new Set(Object.values(actor.eq ?? {}));
      const canSell = Boolean(game.saleVendor(entity));
      const hideBuyer = game.buyerSnapshot && typeof RegionalMarkets!=='undefined' ?
        RegionalMarkets.quote(game.buyerSnapshot(),merchantBuyer(entity,'hides',3)) : null;
      const buyerSnapshot=hideBuyer?game.buyerSnapshot():null;
      const buyerGold=hideBuyer ? RegionalMarkets.balance(buyerSnapshot,
        merchantBuyer(entity,'gear',1).buyer,game.productiveTime(),2500).gold : undefined;
      const supplies = game.supplies?.(entity);
      return { ...base, hideBuyer, buyerGold, day: game.day(), balance: actor.gold,
        supplies, catalogue, canSell, bagSpace: supplies?.space ?? Number.MAX_SAFE_INTEGER,
        stock: [],
        gear: canSell ? actor.inv.filter(item=>!game.accepts || game.accepts(entity,item)).map(item => {
          const terms=hideBuyer && gearBuyer(entity,item);
          const buyer=terms?.base>0 && item.id!==actor.firstDay?.oldWeapon ?
            RegionalMarkets.quote(buyerSnapshot,terms) : null;
          return { ...itemRow(item,buyer?.price ?? game.worth(item)), buyer,
          equipped: equipped.has(item.id), unique: item.unique, quest: item.quest,
          rarity: item.rarity, reserved: item.reserved || game.reserved?.(item), charter: item.charter };
        }) : [],
        hides: canSell && !['armorer','weaponsmith'].includes(game.tradeRole?.(entity) ?? entity.tradeRole) ?
          game.have('hide') : 0, hidePrice: hideBuyer?.price ?? 3, hideIcon: 'hide' };
    }

    function farmTransaction(change) {
      let result;
      const saved = game.farmCommit(() => {
        result = change();
        return result?.status === 'committed';
      });
      return saved === true ? result : result?.status === 'rejected' ? result :
        trade.reject(typeof saved === 'string' ? saved : 'The save could not be written.');
    }

    function contextForCommit(entry) {
      const active = game.navigation().current();
      if (active?.instanceId !== entry.instanceId || active.section !== entry.section) {
        return { reason: 'The active trade changed.' };
      }
      return context(entry);
    }

    function transaction(entry, change, useLock) {
      const apply = () => {
        const live = contextForCommit(entry);
        return live.reason ? trade.reject(live.reason) : change();
      };
      if (!useLock) return farmTransaction(apply);
      let rejected;
      return Promise.resolve(game.castTransaction(() => {
        const result = apply();
        if (result.status === 'committed') return result;
        rejected = result;
        return null;
      })).then(saved => saved ?? rejected ?? trade.reject('The save could not be written.'));
    }

    function applyFarm(_entry, order, live) {
      const result = game.farmScreen.applyMarketTrade(live.entity, order, live.direction);
      return result === true ? committed(order.lines) : trade.reject(result);
    }

    function applyCharacter(_entry, order, live) {
      const actor = live.actor;
      if (live.direction === 'buy' && (live.supplies || live.healer?.supplies)) {
        return game.buySupplies(live.entity,order) ? committed(order.lines) : trade.reject('Review your order and bag space.');
      }
      if (live.healer && live.direction === 'buy') {
        // MenuTrade has already re-quoted the basket inside the save transaction.
        for (const line of order.lines) {
          const { store } = live.healer.offers.find(offer => offer.id === line.id);
          actor[store] = (actor[store] ?? 0) + line.quantity;
        }
        actor.gold = order.balance;
        return committed(order.lines);
      }
      if (live.direction === 'buy') return trade.reject('Stock changed.');
      const ids = new Set(order.lines.filter(line => line.id !== 'hides').map(line => line.id));
      const hides = order.lines.find(line => line.id === 'hides')?.quantity ?? 0;
      if(hides && live.hideBuyer && !RegionalMarkets.charge(game.buyerState(),
        merchantBuyer(live.entity,'hides',3),hides,live.hideBuyer))return trade.reject('The buyer budget changed.');
      for(const item of actor.inv.filter(item=>ids.has(item.id))){
        const buyer=live.gear.find(row=>row.id===item.id)?.buyer;
        if(buyer&&!RegionalMarkets.charge(game.buyerState(),gearBuyer(live.entity,item),1,buyer))
          return trade.reject('The buyer budget changed.');
      }
      const firstSale = ids.has(actor.firstDay?.oldWeapon);
      const advance = game.gid() === 'sell' && ids.size > 0;
      actor.inv = actor.inv.filter(item => !ids.has(item.id));
      if (hides) actor.mats.hide = live.hides - hides;
      actor.gold = order.balance;
      if (firstSale) {
        actor.firstDay.sold = true;
        if (advance) actor.firstDay.stage = 'introduction';
      }
      // Put the legacy guide step into the same persisted change set.
      if (!actor.firstDay && advance) actor.gd++;
      return committed(order.lines, { advanceGuide: !actor.firstDay && advance });
    }

    function stand(live) {
      const snapshot = game.farmScreen.standSnapshot(live.entity);
      if (!snapshot) return { summary: 'The stand is unavailable.', rows: [], actions: [] };
      const { paid, renew, rent, seconds, budget, listings } = snapshot;
      return {
        summary: (paid ? 'Open · ' + seconds + 's left' : 'Closed') + ' · ' + rent +
          ' gold rent · ' + budget + ' gold town budget',
        rows: listings.map(item => ({
          id: item.key, label: item.label, icon: standIcon(item),
          price: item.ask || null,
          pricePlaceholder: item.ask ? undefined : '—',
          count: item.stock, note: item.held + ' held · ' + item.sold + ' sold', enabled: true
        })),
        actions: paid ? [{ id: 'renew', label: renew ? 'Stop renewal' : 'Renew when due' }] :
          [{ id: 'rent', label: 'Rent · 8 gold', enabled: live.balance >= 8, reason: 'Need 8 household gold.' }],
        listings, paid
      };
    }

    function performStand(id, target, _context, entry, values = {}) {
      const operation = id === 'reprice' ? 'price' : id;
      const run = () => {
        const live = contextForCommit(entry);
        if (live.reason) return trade.reject(live.reason);
        const result = game.farmScreen.applyStand(live.entity, operation, { ...values, key: target });
        return result === true ? committed([]) : typeof result === 'string' ?
          trade.reject(result, target) : result;
      };
      if (operation === 'estimate') return run();
      return farmTransaction(run);
    }

    function openPage(pageId, entry, extra = {}) {
      if (context(entry).reason) return trade.reject('This merchant is no longer available.');
      return game.navigation().push({ ...game.currentScope(), npcId: entry.npcId, contactId: entry.contactId, pageId, ...extra });
    }

    return {
      shop, farm, profession, providers, context, applyFarm, applyCharacter, stand, performStand, openPage,
      form: shop?.form,
      current: () => game.navigation().current(),
      finishReview(entry, result) {
        // The shell releases its command lock before navigation can go back.
        setTimeout(() => {
          const navigation = game.navigation();
          if (navigation.current()?.instanceId !== entry.instanceId) return;
          navigation.back();
          if (navigation.current()?.instanceId === entry.callerInstanceId) {
            game.afterTrade?.({ ...result, advanceGuide: result.receipt.advanceGuide });
          }
        }, 0);
      },
      wallet: live => ({ cash: live.actor.gold, bank: live.actor.bank?.gold ?? 0, household: live.balance }),
      performWallet: (entry, id, amount) => farmTransaction(() => {
        const live = contextForCommit(entry);
        if (live.reason) return trade.reject(live.reason);
        const outcome = game.farmScreen.applyMarketWallet(live.entity, id, amount);
        return outcome === true ? committed([]) : trade.reject(outcome);
      }),
      commitFarm: (entry, change) => transaction(entry, change, false),
      commitCharacter: (entry, change) => transaction(entry, change, game.supportsTimedFishing()),
      services: live => [
        ...(live.catalogue?.services ?? game.places.services(live).filter(service => !shop?.ownsMarketService?.(service.id))),
        ...(live.healer?.services ?? shop?.marketServices?.(live) ?? []),
        ...(game.careerService?.(live.entity)?[{id:'career-orders',label:'Paid work',icon:'scroll'}]:[])
      ],
      performService(id, live) {
        if(id==='career-orders')return game.careerService?.(live.entity) ?
          game.openCareerOrders(live) : trade.reject('Return to the employer.');
        if (live.catalogue?.services.some(service => service.id === id))
          return shop.performService(live.catalogue.entry,id);
        if (id === 'bind-wounds' && live.healer) {
          const entry = game.navigation().current();
          const current = entry?.section === 'services' && contextForCommit(entry);
          return current?.healer ? game.bindHealerWounds(current.entity) : trade.reject('Return to the healer.');
        }
        if (!shop?.ownsMarketService?.(id)) return game.places.performService(id, live);
        const entry = game.navigation().current();
        return entry && shop.marketService(id, entry) || trade.reject('This service is no longer available.');
      },
      selectSection: id => game.navigation().selectSection(id),
      openDetails: (offer, entry) => openPage('market.details', entry, {
        sourcePageId: entry.pageId, label: offer.label, detailIcon: offer.icon,
        detailPrice: offer.details && !offer.priceDivisor && Number.isSafeInteger(offer.price) ? offer.price : undefined,
        details: offer.details ?? (offer.price == null ? String(offer.count ?? '') :
          offer.price + ' gold' + (offer.priceUnit ? ' ' + offer.priceUnit : ''))
      }),
      afterTrade: (result, entry) => {
        const current = game.navigation().current();
        if (current?.instanceId === entry.instanceId && current.section === entry.section) {
          game.afterTrade?.({ ...result, advanceGuide: result.receipt.advanceGuide });
        }
      },
      bindContact,
      // The catalogue remains responsible for pricing and settlement of a
      // single offer. It never replaces the stall that owns the tabs.
      openRetail(entity, catalogue, fields, push) {
        bindContact(entity,fields,catalogue);
        const entry = { ...game.currentScope(), pageId:'shop.stallkeeper',
          npcId:contact.npcId, contactId:contact.contactId };
        const live = context(entry);
        if (live.reason) return trade.reject(live.reason);
        entry.section = live.supplies.rows.length || live.catalogue.offers.some(row => row.sign !== '+') ?
          'buy' : live.canSell || live.catalogue.buysHides || live.catalogue.offers.some(row=>row.sign==='+') ? 'sell' : 'services';
        return push ? game.navigation().push(entry) : game.navigation().open(entry);
      },
      inspect(id, entry) {
        const live = contextForCommit(entry);
        const offer = live.catalogue?.offers.find(item => item.id === id);
        if (!offer || entry.section !== (offer.sign === '+' ? 'sell' : 'buy'))
          return trade.reject('This offer is no longer available.');
        return shop.merchant.dispatch('inspect',id,live.catalogue.entry);
      },
      openCommerce(entry, pageId, adapter = shop) {
        const live = context(entry);
        if (!adapter || live.reason || game.navigation().current()?.instanceId !== entry.instanceId) {
          return trade.reject(live.reason ?? 'This service is no longer active.');
        }
        return adapter.push(live.entity, pageId, { contactId: entry.contactId, npcId: entry.npcId });
      },
      open(entity, pageId, section, fields) {
        if (entity !== game.vendor()) return trade.reject('This merchant is no longer available.');
        if (fields) bindContact(entity, fields);
        if (contact?.entity !== entity) return trade.reject('Speak to this person again.');
        return game.navigation().open({ ...game.currentScope(), pageId, section,
          npcId: contact.npcId, contactId: contact.contactId });
      }
    };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuMarketHost;
