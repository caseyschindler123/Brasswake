// Schedule providers and staging rules are supplied by the integrated world.
const WorldTransitions = (() => {
  function between(world, fromMs, toMs, sources) {
    const seen = new Set();
    const events = sources.flatMap(source => source(world, fromMs, toMs)).filter(event =>
      typeof event?.id === 'string' && event.id.length > 0 && Number.isSafeInteger(event.atMs));
    return events.sort((a, b) => a.atMs - b.atMs || a.id.localeCompare(b.id)).filter(event => {
      if (event.atMs <= fromMs || event.atMs > toMs || seen.has(event.id) ||
          Object.hasOwn(world.calendar.claimed, event.id)) return false;
      seen.add(event.id);
      return true;
    });
  }
  function stage(world, events, apply) {
    for (const event of events) {
      if (Object.hasOwn(world.calendar.claimed, event.id)) continue;
      world.calendar.elapsedMs = event.atMs;
      if (apply(world, event) === false) return false;
      world.calendar.claimed[event.id] = event.atMs;
    }
    return true;
  }
  return { between, stage };
})();
if (typeof module !== 'undefined') module.exports = WorldTransitions;
