const FishingSupply = (() => {
  const CAPACITY = 4;
  const GROUND_INTERVAL = 6 * 60 * 1000;
  const CELL_INTERVAL = 2 * 60 * 1000;
  const valid = key => typeof key === 'string' && key.length > 0 && key.length <= 160;
  const count = value => Number.isSafeInteger(value) && value >= 0 ? value : 0;
  const read = (record,key) => record && Object.hasOwn(record,key) ? record[key] : undefined;
  const actorState = (world,actor) => read(world.fishingSupply?.actors,actor.uid);
  const initial = () => ({v:1, played:0, actors:{}, cells:{}});

  function normalize(source) {
    if (source?.v !== 1) return undefined;
    const result = initial();
    const pairs = obj => Object.entries(obj && typeof obj === 'object' && !Array.isArray(obj) ? obj : {});
    result.played = count(source.played);
    result.cells = Object.fromEntries(pairs(source.cells).filter(([key,due]) =>
      /^\d{1,5},\d{1,5}$/.test(key) && count(due) > result.played));
    result.actors = Object.fromEntries(pairs(source.actors).filter(([id,value]) => valid(id) && value).map(([id,value]) => {
      const played = count(value.played);
      const grounds = Object.fromEntries(pairs(value.grounds).filter(([key]) => valid(key)).map(([key,due]) =>
        [key, Array.isArray(due) ? due.filter(t => count(t) > played).sort((a,b) => a-b).slice(-CAPACITY) : []]));
      return [id,{played,sequence:count(value.sequence),grounds, migrated:value.migrated === true}];
    }));
    return result;
  }

  function own(world, actor) {
    const supply = world.fishingSupply ??= initial();
    let book = actorState(world,actor);
    if (!book) {
      book = {played:0,sequence:0,grounds:{},migrated:false};
      Object.defineProperty(supply.actors, actor.uid, {value:book, configurable:true, enumerable:true, writable:true});
    }
    return book;
  }

  function advance(world, actor, elapsedMs) {
    if (!world || !valid(actor?.uid) || !count(elapsedMs)) return;
    const book = own(world,actor);
    world.fishingSupply.played += elapsedMs;
    book.played += elapsedMs;
  }

  function debitTimes(n, at) {
    return Array.from({length:Math.min(CAPACITY,count(n))}, (_,index) => at + (index+1)*GROUND_INTERVAL);
  }

  function migrateActor(world, actor, date, successor = id => id) {
    if (!world || !valid(actor?.uid)) return;
    const book = own(world,actor);
    if (book.migrated) return;
    for (const [oldId, debit] of Object.entries(actor.fishd ?? {})) {
      if (debit?.day !== date) continue;
      const id = successor(oldId);
      if (!valid(id)) continue;
      const prior = read(book.grounds,id) ?? [];
      Object.defineProperty(book.grounds,id,{value:debitTimes(prior.length + count(debit.n), book.played),
        configurable:true, enumerable:true, writable:true});
    }
    book.migrated = true;
  }

  function left(world, actor, ground, date) {
    if (!valid(ground)) return 0;
    const book = actorState(world,actor);
    if (!book?.migrated) {
      const debit = read(actor.fishd,ground);
      return CAPACITY - (debit?.day === date ? Math.min(CAPACITY,count(debit.n)) : 0);
    }
    return CAPACITY - (read(book.grounds,ground) ?? []).filter(due => due > book.played).length;
  }

  function spend(world, actor, ground, date) {
    if (!valid(ground) || !valid(actor?.uid)) return null;
    migrateActor(world,actor,date);
    if (!left(world,actor,ground,date)) return null;
    const book = actorState(world,actor);
    const outstanding = (read(book.grounds,ground) ?? []).filter(due => due > book.played);
    outstanding.push((outstanding.at(-1) ?? book.played) + GROUND_INTERVAL);
    Object.defineProperty(book.grounds,ground,{value:outstanding, configurable:true, enumerable:true, writable:true});
    const known = actor.fishd ??= {};
    if (!Object.hasOwn(known,ground)) Object.defineProperty(known,ground,{value:{day:date,n:0},
      enumerable:true, configurable:true, writable:true});
    return {day:date,n:++book.sequence,productive:true};
  }

  function cellSpent(world, key) {
    const supply = world?.fishingSupply;
    return (read(supply?.cells,key) ?? 0) > (supply?.played ?? 0);
  }

  function reserveCell(world, key) {
    if (!/^\d{1,5},\d{1,5}$/.test(key) || cellSpent(world,key)) return false;
    const supply = world.fishingSupply ??= initial();
    for (const [id,due] of Object.entries(supply.cells)) if (due <= supply.played) delete supply.cells[id];
    supply.cells[key] = supply.played + CELL_INTERVAL;
    return true;
  }

  function migrateWorld(world, slots, date, at, successor) {
    for (const slot of slots) if (slot) migrateActor(world,slot,date,successor);
    migrateCells(world,at);
  }

  function migrateCells(world, at) {
    if (!world.fishingWater) return;
    const supply = world.fishingSupply ??= initial();
    for (const [key, expiry] of Object.entries(world.fishingWater)) {
      if (expiry > at) supply.cells[key] = Math.max(supply.cells[key] ?? 0,supply.played + (expiry-at));
    }
    delete world.fishingWater;
  }

  return {normalize, advance, left, spend, cellSpent, reserveCell, migrateActor, migrateCells, migrateWorld};
})();
if (typeof module !== 'undefined') module.exports = FishingSupply;
