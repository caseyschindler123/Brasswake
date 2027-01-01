/* Merchant transactions run against the currently registered contact. */
const MenuShopHost = (() => {
  const failed = reason => ({ status: 'rejected', changes: [], receipt: null, nextFocusId: null, reason });
  const committed = (changes, receipt) => ({ status: 'committed', changes, receipt, nextFocusId: null, reason: null });
  const allowed = {
    'shop.travel': ['peddler'], 'shop.special-sales': ['stallkeep', 'peddler'], 'shop.resident': ['resident', 'townfolk'],
    'shop.specialist': ['specialist'], 'shop.workshop-supplies': ['stallkeep', 'shopkeep'],
    'shop.circle-pages': ['odalys', 'npc'],
    'field.supplies': ['farmmarket', 'farmnursery'],
    'services.bank': ['banker'], 'services.stable': ['stablekeep']
  };

  function create(game) {
    const commerce = typeof module !== 'undefined' && module.exports ?
      require('./profession_merchant_view.js') : ProfessionMerchantView;
    const bank = typeof module !== 'undefined' && module.exports ? require('./menu_bank.js') : MenuBank;
    const catalogueSource = game.catalogueSource ?? (game.catalogues && commerce.createCatalogueSource(game.catalogues));
    let contact;
    const consumed = new Set();
    // Retail catalogues supply stock and individual reviews to the common stall.
    const retail = id => ['shop.specialist','shop.resident','shop.travel'].includes(id);
    function bindContact(vendor, fields) {
      contact = { vendor, fields, actor: game.actor() };
      consumed.clear();
    }

    const catalog = live => catalogueSource ? commerce.catalogue(catalogueSource, live) : game.catalog?.(live);
    function context(entry) {
      const { pageId, sourcePageId, sourceSection, section } = entry;
      const root = sourcePageId ?? pageId;
      const actor = game.actor(), vendor = game.vendor(), scope = game.scope();
      if (!contact || actor !== contact.actor || vendor !== contact.vendor ||
        !['contactId', 'npcId'].every(key => entry[key] === contact.fields[key]) ||
        !['actorId', 'worldId', 'sessionId'].every(key => scope[key] != null && scope[key] === entry[key]) ||
        !game.canUse(vendor, root) ||
        !(allowed[root]?.includes(vendor?.kind) || game.allowsPage?.(vendor,root) || root === 'shop.resident' && game.residentTrade?.(vendor))) {
        return failed('This service is no longer available.');
      }
      const live = { actor, vendor, root, section: sourceSection ?? section, entry };
      const title = game.tradeTitle?.(vendor) ?? vendor.name;
      const balance = { label: 'Purse', amount: actor.gold };
      let catalogData;
      if (root === 'services.stable') {
        catalogData = stable(live);
      } else if (root === 'services.bank' && live.section !== 'protect') {
        const custody = game.bankCustody;
        const bankContext = { actor, worldId: scope.worldId, world: game.bankWorld?.() };
        const weight = game.bankLoad?.(actor);
        const describe = side => bank.rows(bankContext, side, custody).map(row => ({
          ...row, label: row.label ?? row.item?.name ?? row.ref?.name ?? row.ref?.id ?? row.ref?.key ?? row.id,
          icon: row.icon ?? row.item?.icon ?? row.item?.ic,
          ...(row.id.startsWith('gear:') ? game.gearFacts?.(row.item) : game.bankDescribe?.(row)),
          reason: row.reason || (side==='bag' && game.bankLock?.(row)) || null,
          quote: bank.quote(row)
        }));
        const sides = {bag:describe('bag'), bank:describe('bank')};
        return { ...live, title: 'Bank', offers: [], services: [],
          bank: { rows:sides[live.section], sides, gold: actor.bank.gold, cash: actor.gold,
            weight, portrait:game.bankPortrait,
              positions:(side,visible=bank.onCounter(side,sides[side])) => bank.positions(actor.bank,side,visible),
            preview(side,line) {
              if(!weight || !line.count)return;
              const draft=structuredClone(game.bankSnapshot?.(actor) ?? actor);
              const world={atlas:structuredClone(bankContext.world?.atlas)};
              const result=bank.transfer({actor:draft,worldId:scope.worldId,world},side,[line],custody,game.bankSlots);
                const row=sides[side].find(item=>item.id===line.id);
                if(!result.ok){
                  const restricted=row?.item?.kitId && actor.professionInventory?.kits?.[row.item.kitId]?.banked;
                  return {reason:restricted?'Withdraw the kit first.':result.reason==='capacity'?
                    'Make room in the equipment slots first.':result.reason};
                }
                if(side==='bag' && row?.equippedSlot)game.normalizeBankEquipment?.(draft);
                const projected=game.bankLoad(draft);
                if(side==='bank' && row?.ref){
                  const restored=bank.rows({actor:draft,worldId:scope.worldId,world},'bag',custody);
                  const kitId=restored.find(item=>item.id===line.id)?.kitId;
                  const kit=sides.bag.find(item=>item.ref?.store==='kits'&&item.ref.id===kitId);
                  projected.destination=kit?.label??'Bag';
                }
                return projected;
            },
            used: bank.slotsUsed(actor.bank, bankContext.world?.atlas, actor.uid), limit: game.bankSlots ?? 60 } };
      } else if (root === 'services.bank') {
        catalogData = bankProtection(live);
      } else {
        catalogData = catalog(live);
      }
      if (!catalogData) return failed('This service is unavailable.');
      if (game.tradeDay && root!=='services.stable' && root!=='services.bank') {
        const day=game.tradeDay();
        for (const offer of catalogData.offers) offer.terms=[day,vendor.r,vendor.tradeTown,vendor.tradeRole,offer.terms];
      }
      return { ...live, title, balance, ...catalogData };
    }

    const stableRegion = vendor => vendor.blackwakeResident || vendor.blackwakeService === 'stable' ? 0 : vendor.r;
    const stableTime = () => game.now?.() ?? Date.now();

    function stable({ actor, vendor }) {
      const mounts = game.mounts, now = stableTime(), region = stableRegion(vendor);
      const current = mounts.normalize(actor.horse), {collection, mounted} = current;
      const visit = mounts.market(now);
      const minutes = Math.ceil((visit.endsAt-now)/60000);
      const left = Math.floor(minutes/60)+'h '+minutes%60+'m left';
      const owned = h => collection.some(saved => mounts.same(saved,h));
      const speed = h => h.multiplier.toFixed(2)+'× on roads';
      const stock = mounts.stock(region,now);
      const rows = [...stock, ...collection.filter(h => mounts.valid(h) &&
        !stock.some(s=>mounts.same(s,h))).map(mounts.describe)];
      const report = [game.regionName(visit.region),visit.label,visit.price.toLocaleString('en-US')+' gold',
        speed(visit),left,owned(visit) && 'Owned'].filter(Boolean).join(' · ');
      const rideHere = mounted || game.canMount?.();
      return {
        title:'Stablekeeper', note:report+(current.owned && !rideHere ? '. Outdoors, open Character → Statistics to mount.' : ''),
        offers: rows.map(horse => {
          const saved = owned(horse), active = mounts.same(horse,current);
          const payment=saved?null:game.townTrade?.payment(actor,horse.price);
          const status = active ? 'Active' : saved ? 'Boarded' : horse.endsAt ? 'Visiting' : 'Local';
          return {
            id:horse.grade+'-'+horse.breed, label:horse.label, icon:'horse-'+horse.breed,
            horse, region, operation:saved?'select':'buy', price:saved?null:horse.price,
            payment,terms:[region,saved?null:horse.endsAt,payment], note:status+' · '+speed(horse),
            intent:saved?'Make active':'Buy', destination:saved?'Free boarding':'Your stable',
            details:[speed(horse)+' at a gallop.','1.70× off road. Walks at running speed.',
              !saved && horse.endsAt && left+'.',saved?'Switch horses here for free.':'Boarding and switching are free.',payment?.summary].filter(Boolean).join(' '),
            reason:active?'Already active.':!saved && (payment?!payment.affordable:actor.gold < horse.price)?'You need '+horse.price+' gold.':null
          };
        }),
        services: current.owned && rideHere ? [{id:'mount', label:mounted?'Dismount':'Mount horse'}] : []
      };
    }

    function bankProtection({ actor }) {
      const cost = game.blessCost ?? 1500, funds = actor.gold + actor.bank.gold;
      const offers = [{ id: 'bless-deed', label: 'Bless deed', icon: 'deed', price: cost,
        count: actor.blessd ?? 0, reason: funds < cost ? 'You need more gold.' : null }];
      const equipped = new Set(Object.values(actor.eq ?? {}));
      const statusRows = [];
      let total = 0;
      for (const item of actor.inv) {
        if (!equipped.has(item.id)) continue;
        if (item.unique || item.bless || item.advancement) {
          statusRows.push({ id: 'protected:' + item.id, label: item.name, icon: item.ic,
            note: item.unique || item.bless ? 'Protected' : 'Advancement gear' });
          continue;
        }
        const fee = game.insuranceFee?.(item);
        if (item.ins) total += fee ?? 0;
        offers.push({ id: 'insure:' + item.id, label: item.name, icon: item.ic, price: null,
          intent: item.ins ? 'Drop insurance' : 'Insure', terms: [Boolean(item.ins), fee],
          note: (item.ins ? 'Insured' : 'Unprotected') + (fee ? ' · ' + fee + ' gold per fall' : ''), details: fee ? fee + ' bank gold per fall' : undefined });
        if (actor.blessd) offers.push({ id: 'bless:' + item.id, label: 'Bless ' + item.name, icon: item.ic,
          price: null, intent: 'Bless', details: 'Uses one bless deed.' });
      }
      return { title: 'Protection', balance: { label: 'Available', amount: funds }, offers, statusRows, services: [],
        note: 'Unprotected worn gear stays on your body when you fall. Insurance costs ' + total +
          ' gold per fall, paid from your bank account.' };
    }

    function protect(actor, offer) {
      if (offer.id === 'bless-deed') {
        const cash = Math.min(actor.gold, offer.price);
        actor.gold -= cash;
        actor.bank.gold -= offer.price - cash;
        actor.blessd = (actor.blessd ?? 0) + 1;
        return committed(['gold', 'bank.gold', 'blessd'], { item: offer.id, amount: offer.price });
      }
      const boundary = offer.id.indexOf(':');
      const operation = offer.id.slice(0, boundary), id = offer.id.slice(boundary + 1);
      const item = actor.inv.find(item => item.id === id);
      if (!item) return failed('This item is unavailable.');
      if (operation === 'bless') {
        actor.blessd--;
        item.bless = 1;
        delete item.ins;
      } else if (operation === 'insure') item.ins = item.ins ? 0 : 1;
      else return failed('This operation is unavailable.');
      return committed(['gear', 'blessd'], { item: id, operation });
    }
    function current(entry) {
      const active = game.navigation().current();
      return active?.instanceId === entry.instanceId && active.section === entry.section;
    }

    async function transact(entry, operation) {
      let result;
      const persist = entry.offerId?.startsWith('exchange:') && game.commitMarket ? game.commitMarket :
        (entry.sourcePageId ?? entry.pageId) === 'shop.special-sales' && game.commitSale ?
        game.commitSale : game.commit;
      const saved = await persist(() => {
        if (!current(entry)) {
          result = failed('This transaction is no longer active.');
          return result.reason;
        }
        const live = context(entry);
        result = live.reason ? live : operation(live);
        return result.status === 'committed' ? true : result.reason;
      });
      return saved === true ? result : result?.status === 'rejected' ? result :
        failed(typeof saved === 'string' ? saved : 'The save could not be written.');
    }

    async function confirmOffer(entry, quoteTerms,toBank=false) {
      const result = await transact(entry, live => {
        if (consumed.has(entry.instanceId)) return failed('This offer was already purchased.');
        const offer = live.offers.find(item => item.id === entry.offerId);
        if (!offer || quoteTerms(offer) !== entry.quote) return failed('The offer changed. Review the current terms.');
        if (offer.reason) return failed(offer.reason);
        if(toBank && (!offer.salePreview || offer.sign!=='+' || offer.destination!=='Purse'))
          return failed('Review the sale destination.');
        if (live.root === 'services.stable') {
          const choosing = offer.operation === 'select';
          const mount = choosing ? game.mounts.select(live.actor.horse, offer.horse) :
            game.mounts.buy(live.actor.horse, offer.payment?offer.price:live.actor.gold, stableRegion(live.vendor), offer.horse, stableTime());
          if (!mount.ok) return failed('The horse is unavailable.');
          live.actor.horse = mount.state;
          if (choosing) return committed(['horse'], {item:offer.id, switched:true});
          if(offer.payment){
            if(!game.townTrade.pay(live.actor,offer.payment))return failed('Review your funds.');
          } else live.actor.gold = mount.gold;
          return committed(['horse', 'gold','bank.gold'], { item: offer.id, amount: offer.price });
        }
        if (live.root === 'services.bank' && live.section === 'protect') return protect(live.actor, offer);
        const before=live.actor.gold;
        const applied=catalogueSource ? commerce.applyCatalogue(catalogueSource,live,offer) : game.applyOffer(live,offer);
        if(!toBank || applied?.status!=='committed')return applied;
        if(!game.townTrade.bankProceeds(live.actor,before,offer.price))return failed('Review the sale amount.');
        return committed([...applied.changes,'bank.gold'],{...applied.receipt,sold:true,
          message:'Banked '+offer.price+' gold for '+offer.label+'.'});
      });
      if (result.status === 'committed') consumed.add(entry.instanceId);
      return result;
    }

    function arrangeBank(entry, side, point) {
      return transact(entry, live => {
        if (point.kit && point.organize && side==='bag' && live.bank?.sides.bag.some(row=>row.ref?.store==='kits'&&row.ref.id===point.kit)) {
          if(live.actor.kitLayouts)delete live.actor.kitLayouts['bank-'+point.kit];
          return committed(['bank.layout'],{arranged:side});
        }
        if (!live.bank || !['bag','bank'].includes(side) ||
            !bank.position(live.actor.bank,side,live.bank.sides[side],point)) return failed('Review the current items.');
        return committed(['bank.layout'],{arranged:side});
      });
    }

    async function moveBank(entry, selection, side = entry.section, point) {
      let equippedSlot;
      const result = await transact(entry, live => {
        if (!live.bank || live.root !== 'services.bank') return failed('Open the bank first.');
        const { actor } = live;
        const reason=selection.map(line=>live.bank.sides[side]?.find(row=>row.id===line.id)?.reason).find(Boolean);
        if(reason)return failed(reason);
        const source = game.bankSnapshot?.(actor) ?? actor;
        const draft = structuredClone(source);
        const world = game.bankWorld?.();
        const draftWorld = structuredClone(world);
        const chosen = bank.transfer({ actor: draft, worldId: entry.worldId, world: draftWorld },
          side, selection, game.bankCustody,
          game.bankSlots, game.guideStep?.() === 'bank');
        if (!chosen.ok) return failed(chosen.reason);
        equippedSlot=selection.map(line=>live.bank.sides[side].find(row=>row.id===line.id)?.equippedSlot).find(Boolean);
        if(equippedSlot)game.normalizeBankEquipment?.(draft);
        if (point) {
          const destination = side === 'bank' ? 'bag' : 'bank';
          const rows = bank.rows({actor:draft,worldId:entry.worldId,world:draftWorld},destination,game.bankCustody);
          // Restored kit contents can receive new IDs. Never undo a valid transfer for a cosmetic position.
          bank.position(draft.bank,destination,rows,point);
        }
        const changed = Object.keys({ ...source, ...draft }).filter(key =>
          JSON.stringify(source[key]) !== JSON.stringify(draft[key]));
        for (const key of changed) {
          if (Object.hasOwn(draft, key)) actor[key] = draft[key];
          else delete actor[key];
        }
        if (world && JSON.stringify(world.atlas) !== JSON.stringify(draftWorld.atlas)) {
          world.atlas = draftWorld.atlas;
          changed.push('world.atlas');
        }
        return committed(changed, chosen.receipt);
      });
      if (result.receipt?.advance) game.afterBankDeposit?.();
      if (result.status==='committed' && equippedSlot)game.afterBankEquip?.(equippedSlot);
      return result;
    }

    return {
      bindContact, context, confirmOffer, moveBank, arrangeBank, form: game.form, gearFacts: game.gearFacts,
      open(vendor, pageId, fields) {
        if (!allowed[pageId] || vendor !== game.vendor() || game.prepareCatalogue?.(vendor, pageId) === false) {
          return failed('This service is unavailable.');
        }
        bindContact(vendor, fields);
        if (retail(pageId)) return game.openRetail(vendor,pageId,fields,false);
        return game.navigation().open({ ...game.scope(), ...fields, pageId });
      },
      push(vendor, pageId, fields) {
        if (!allowed[pageId] || vendor !== game.vendor() || !game.canUse(vendor, pageId)) {
          return failed('This service is unavailable.');
        }
        bindContact(vendor, fields);
        if (retail(pageId)) return game.openRetail(vendor,pageId,fields,true);
        return game.navigation().push({ ...game.scope(), ...fields, pageId });
      },
      openOffer(entry, target) {
        return game.navigation().push({ ...game.scope(), ...contact.fields, ...target });
      },
      finishOffer(entry, result) {
        if (!current(entry)) return;
        game.afterPurchase?.(context(entry).root, result);
      },
      performService(entry, id) {
        const live = context(entry);
        if (live.reason || !current(entry)) return failed(live.reason ?? 'This service is no longer active.');
        if (!live.services.some(service=>service.id===id && service.enabled!==false)) return failed('This service is unavailable.');
        if (live.root === 'services.stable' && id === 'mount') return game.toggleMount();
        return game.performService(live, id);
      }
    };
  }

  return { create, committed, failed };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuShopHost;
