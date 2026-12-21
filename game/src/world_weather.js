// Weather schedules are local projections of world time and the persisted seed.
const WorldWeather = (() => {
  const Clock = typeof WorldCalendar === 'undefined' ? require('./world_calendar') : WorldCalendar;
  const { DAY, MINUTE } = Clock;
  const climates = {
    1: ['rain', 'wind'], 2: ['mist', 'rain'], 3: ['wind', 'clear'], 4: ['rain', 'snow'],
    5: ['ash', 'wind'], 6: ['mist', 'rain'], 7: ['snow', 'wind'], 8: ['rain', 'snow']
  };
  function draw(seed, region, date, stream) {
    let n = seed ^ Math.imul(region, 0x9e3779b1) ^ Math.imul(date, 0x85ebca6b) ^ stream;
    n = Math.imul(n ^ n >>> 16, 0x7feb352d);
    n = Math.imul(n ^ n >>> 15, 0x846ca68b);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  function schedule(calendar, region, absoluteDay) {
    if (!Object.hasOwn(climates, region) || !Number.isSafeInteger(absoluteDay) || absoluteDay < 0) return [];
    const seed = calendar?.seed ?? 0;
    const year = Math.floor(absoluteDay / 40);
    const winter = absoluteDay % 40 >= 30;
    const snowDay = year * 40 + 30 + Math.floor(draw(seed, 1, year, 71) * 10);
    const base = absoluteDay * DAY;
    if (region === 1 && absoluteDay === snowDay) {
      const atMs = Clock.phaseStart(absoluteDay, 'day') + 5 * MINUTE;
      return [{
        id: 'weather:1:snow:' + year, kind: 'snow', intensity: 0.24, atMs,
        endMs: atMs + 5 * MINUTE, thawMs: Clock.phaseStart(absoluteDay + 1, 'dawn'),
        label: 'Light snowfall in Tallyport', region
      }];
    }
    if (draw(seed, region, absoluteDay, 29) >= 0.42) return [];
    const [mild, cold] = climates[region];
    const kind = winter ? cold : mild === 'snow' && absoluteDay % 40 >= 10 && absoluteDay % 40 < 20 ? 'rain' : mild;
    if (kind === 'clear') return [];
    const atMs = base + Math.floor(10 + 55 * draw(seed, region, absoluteDay, 37)) * MINUTE;
    return [{
      id: 'weather:' + region + ':' + absoluteDay, kind,
      intensity: 0.2 + draw(seed, region, absoluteDay, 43) * 0.55,
      atMs, endMs: atMs + 12 * MINUTE, region
    }];
  }
  function forDays(calendar, region, first, last) {
    const events = [];
    for (let day = Math.max(first, 0); day <= last; day++) events.push(...schedule(calendar, region, day));
    return events;
  }
  function at(calendar, region) {
    const { absoluteDay, elapsedMs } = Clock.snapshot(calendar);
    const day = forDays(calendar, region, absoluteDay - 1, absoluteDay);
    const weather = day.find(event => event.atMs <= elapsedMs && elapsedMs < event.endMs);
    const settled = day.find(event => event.atMs <= elapsedMs && elapsedMs < event.thawMs);
    return { kind: 'clear', intensity: 0, ...weather, accumulation: settled ? 0.24 : 0 };
  }
  function forecast(calendar, region, days = 3) {
    const { absoluteDay, elapsedMs } = Clock.snapshot(calendar);
    return forDays(calendar, region, absoluteDay, absoluteDay + Math.max(0, Math.min(10, Math.floor(days))))
      .filter(event => event.endMs > elapsedMs);
  }
  function eventsBetween(calendar, region, fromMs, toMs) {
    return forDays(calendar, region, Math.floor(fromMs / DAY) - 1, Math.floor(toMs / DAY))
      .flatMap(event => [
        event,
        { ...event, id: event.id + ':end', kind: 'weather-end', atMs: event.endMs },
        ...(event.thawMs ? [{ ...event, id: event.id + ':thaw', kind: 'snow-thaw', atMs: event.thawMs }] : [])
      ]).filter(event => event.atMs > fromMs && event.atMs <= toMs)
      .sort((a, b) => a.atMs - b.atMs || a.id.localeCompare(b.id));
  }
  return { schedule, at, forecast, eventsBetween };
})();
if (typeof module !== 'undefined') module.exports = WorldWeather;
