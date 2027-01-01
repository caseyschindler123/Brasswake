/* Physical bank storage and atomic transfer planning. All writes target a disposable draft. */
const MenuBank = (() => {
  const VERSION = 1;
  const whole = value => Number.isSafeInteger(value) && value >= 0;
  const invalid = reason => ({ ok: false, reason });
  const goldId = 'gold';
  const ordered = value => Array.isArray(value) ? value.map(ordered) :
    value && typeof value === 'object' ? Object.fromEntries(
      Object.keys(value).sort().map(key => [key, ordered(value[key])])) : value;
  const refId = ref => JSON.stringify(ordered(ref));
  const store = bank => bank.storage ?? { version: VERSION, revision: 0, entries: [] };
  const slotsUsed = (bank, atlas, owner) => bank.items.length +
    store(bank).entries.reduce((sum, entry) => sum + entry.slots, 0) + Number(Boolean(atlas?.bankEntry && atlas.bankEntry.owner === owner));
  const validStore = bank => {
    const record = store(bank);
    return Array.isArray(bank.items) && record.version === VERSION && whole(record.revision) &&
      Array.isArray(record.entries) && record.entries.every(entry =>
        entry && typeof entry.id === 'string' && whole(entry.count) && entry.count > 0 &&
        whole(entry.slots) && entry.slots > 0);
  };

  function rows(context, side, custody) {
    const { actor, world, worldId } = context;
    if (!actor.bank || !validStore(actor.bank)) return [];
    const deposit = side === 'bag';
    const gold = deposit ? actor.gold : actor.bank.gold;
    const equipped = new Map(Object.entries(actor.eq ?? {}).map(([slot,id])=>[id,slot]));
    const items = deposit ? actor.inv : actor.bank.items;
    const physical = deposit ? (custody?.listCarried?.(context) ?? []).filter(row =>
      row.ref?.store && !['gold', 'inv'].includes(row.ref.store)).map(row => ({
      ...row, id: 'goods:' + refId(row.ref)
    })) : [...store(actor.bank).entries, ...(world?.atlas?.bankEntry && world.atlas.bankEntry.worldId === worldId ? [world.atlas.bankEntry] : [])];
    // A kit transfer covers the actual contents, including the selected pole.
    // Include that inventory in the quote so it cannot change under the picker.
    if (deposit) for (const kit of physical.filter(row=>row.ref.store==='kits')) {
      const contents=physical.filter(row=>row.kitId===kit.ref.id && row.ref.store!=='kits');
      kit.contents=contents.map(row=>[row.id,row.count,row.item,row.equippedSlot,row.reason]);
      kit.equippedSlot=contents.find(row=>row.equippedSlot)?.equippedSlot;
      kit.reason ||= contents.find(row=>row.reason)?.reason;
      kit.slots=1+contents.length;
    }
    return [
      ...(whole(gold) && gold > 0 ? [{ id: goldId, count: gold, item: { name: 'Gold', icon: 'gold' } }] : []),
      ...items.map(item => ({ id: 'gear:' + item.id, count: 1, item,
        equippedSlot: deposit ? equipped.get(item.id) : undefined })),
      ...physical
    ];
  }

  function transfer(context, side, selection, custody, max = 60, advance = false) {
    const { actor, worldId } = context;
    if (!['bag', 'bank'].includes(side) || !Array.isArray(selection) || !selection.length ||
        !actor.bank || !validStore(actor.bank) || !whole(actor.gold) || !whole(actor.bank.gold)) {
      return invalid('This bank transfer is unavailable.');
    }
    const available = rows(context, side, custody);
    const index = new Map(available.map(row => [row.id, row]));
    if (index.size !== available.length || new Set(selection.map(line => line.id)).size !== selection.length) {
      return invalid('The selection contains duplicate items.');
    }
    const deposit = side === 'bag';
    const bank = actor.bank;
    const storage = store(bank);
    if (!whole(storage.revision + 1)) return invalid('This bank transfer is unavailable.');
    let gold = 0, items = 0;
    for (const line of selection) {
      const row = index.get(line.id);
      if (!row || !whole(line.count) || line.count === 0 || line.count > row.count ||
          (line.quote !== undefined && line.quote !== quote(row))) {
        return invalid('The selection changed. Review the current items.');
      }
      if (row.reason) return invalid(row.reason);
      if (deposit && (row.equippedSlot || row.assigned || row.contents) &&
          (!line.confirm || line.quote !== quote(row))) return invalid('Confirm this deposit first.');
    }
    for (const { id, count } of selection) {
      const row = index.get(id);
      if (deposit && row.equippedSlot) delete actor.eq[row.equippedSlot];
      if (deposit && row.assigned) {
        for (const {kitId,slot} of row.assignments) {
          if (!custody?.select?.(context,kitId,slot,null)?.ok) return invalid('This assignment cannot be removed.');
        }
      }
      if (id === goldId) {
        gold = count;
        const delta = deposit ? count : -count;
        if (!whole(actor.gold - delta) || !whole(bank.gold + delta)) {
          return invalid('The balance cannot cover this transfer.');
        }
        actor.gold -= delta;
        bank.gold += delta;
      } else if (id.startsWith('gear:')) {
        const [from, to] = deposit ? [actor.inv, bank.items] : [bank.items, actor.inv];
        const position = from.findIndex(item => item.id === row.item.id);
        if (position < 0 || to.some(item => item.id === row.item.id)) return invalid('Equipment custody changed.');
        to.push(from.splice(position, 1)[0]);
        items++;
      } else if (deposit) {
        const moved = custody?.extract?.(context, row.ref, count);
        if (!moved?.ok || moved.payload == null) return invalid(moved?.reason || 'This item cannot be stored yet.');
        const atlas = row.ref.store === 'atlas';
        const slots = atlas ? 1 : moved.payload.bankSlots ?? moved.slots ?? row.slots ?? 1;
        if (!whole(slots) || slots < 1) return invalid('Invalid storage size.');
        const entry = { id, owner: actor.uid, worldId, count, slots,
          item: row.item, label: row.label, icon: row.icon, weight: row.weight, details: row.details,
          ref: row.ref, payload: moved.payload };
        if (atlas) {
          if (context.world?.atlas?.bankedBy !== actor.uid || context.world.atlas.bankEntry) {
            return invalid('The Atlas custody changed.');
          }
          context.world.atlas.bankEntry = entry;
          items++;
          continue;
        }
        const existing = storage.entries.find(entry => entry.id === id);
        if (existing) {
          if (existing.owner !== actor.uid || existing.worldId !== worldId ||
              existing.slots !== slots || refId({ ...existing.payload, count: null }) !== refId({ ...moved.payload, count: null }) ||
              !whole(existing.count + count)) return invalid('This item conflicts with an existing bank slot.');
          existing.count += count;
          if (Object.hasOwn(existing.payload, 'count')) existing.payload.count = existing.count;
        } else {
          storage.entries.push(entry);
        }
        items++;
      } else {
        const atlas = row.ref?.store === 'atlas' && row === context.world?.atlas?.bankEntry;
        if ((!atlas && row.owner !== actor.uid) || row.worldId !== worldId) {
          return invalid('This item belongs to another character or world.');
        }
        if (row.ref?.store === 'bandages' && (actor.bandages ?? 0) + count > 999) {
          return invalid('You can carry up to 999 bandages.');
        }
        const moved = custody?.restore?.(context, row.payload, count);
        if (!moved?.ok) return invalid(moved?.reason || 'This item cannot return to your bag.');
        if (atlas) {
          if (context.world.atlas.bankedBy != null) return invalid('The Atlas custody changed.');
          delete context.world.atlas.bankEntry;
          items++;
          continue;
        }
        row.count -= count;
        if (Object.hasOwn(row.payload, 'count')) row.payload.count = row.count;
        if (!row.count) storage.entries.splice(storage.entries.indexOf(row), 1);
        items++;
      }
    }
    const next = { ...bank, storage };
    if (deposit && slotsUsed(next, context.world?.atlas, actor.uid) > max) return invalid('The bank is full.');
    storage.revision++;
    bank.storage = storage;
    // Restoring a whole kit can replace the draft actor's subobjects.
    actor.bank = bank;
    const guideAdvanced = deposit && gold > 0 && advance;
    if (guideAdvanced) actor.gd++;
    return { ok: true, receipt: { direction: deposit ? 'deposit' : 'withdraw', gold, items, advance: guideAdvanced } };
  }

  function quote(row) {
    return refId([row.id, row.count, row.item, row.payload, row.reason,
      row.kitId,row.equippedSlot,row.assignments,row.contents]);
  }

  function onCounter(side,rows) {
    if (side!=='bag')return rows;
    const kits=new Set(rows.filter(row=>row.ref?.store==='kits').map(row=>row.ref.id));
    return rows.filter(row=>row.ref?.store==='kits'||!row.equippedSlot&&!kits.has(row.kitId));
  }

  // Bank rows include worn gear and physical kit contents. Keep these two counter
  // layouts separate from the field Bag's eight pockets and quickbar bindings.
  function arrange(ids, aspect = 1) {
    const columns = Math.max(1, Math.min(ids.length, Math.ceil(Math.sqrt(ids.length * aspect))));
    const lines = Math.ceil(ids.length / columns);
    const offset = (i,n) => (i + .18) / (n - .64);
    return ids.map((id,i) => [id, offset(i % columns,columns),offset(Math.floor(i / columns),lines)]);
  }

  function positions(bank, side, rows) {
    const ids = rows.map(row => row.id);
    const saved = bank.layout?.[side];
    if (!Array.isArray(saved)) return arrange(ids);
    const inventory = typeof module !== 'undefined' && module.exports ? require('./menu_inventory.js') : MenuInventory;
    // Stable fallbacks while the player selects quantities or inspects a stack.
    let seed = 31;
    return inventory.scatter(ids, saved, () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
  }

  function position(bank, side, rows, point) {
    if (!['bag','bank'].includes(side) || !Number.isFinite(point?.aspect) || point.aspect <= 0) return false;
    rows=onCounter(side,rows);
    let layout;
    if (point.organize) layout = arrange(rows.map(row => row.id),point.aspect);
    else {
      const inventory = typeof module !== 'undefined' && module.exports ? require('./menu_inventory.js') : MenuInventory;
      layout = inventory.place(positions(bank,side,rows),point.id,point.x,point.y);
      if (!layout) return false;
    }
    bank.layout = { ...bank.layout, [side]:layout };
    return true;
  }

  return { rows, transfer, slotsUsed, quote, positions, position, onCounter };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuBank;
