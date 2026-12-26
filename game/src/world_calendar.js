// World time is expressed in played milliseconds. Only this clock jumps during sleep.
const WorldCalendar = (() => {
  const MINUTE = 60_000;
  const DAY = 90 * MINUTE;
  const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
  const DAYLIGHT = [50, 60, 45, 35];
  const PHASES = ['dawn', 'day', 'dusk', 'night'];
  const MAX_TIME = Number.MAX_SAFE_INTEGER - DAY * 40;
  const integer = (n, limit) => Number.isSafeInteger(n) && n >= 0 && n <= limit;
  function normalize(record, seed = 0) {
    const saved = record?.v === 1 ? record : {};
    return {
      v: 1,
      elapsedMs: integer(saved.elapsedMs, MAX_TIME) ? saved.elapsedMs : phaseStart(0, 'dawn'),
      seed: integer(saved.seed, 0xffffffff) ? saved.seed : seed,
      sleepDebtMs: integer(saved.sleepDebtMs, 2 * DAY) ? saved.sleepDebtMs : 0,
      lastSleepDay: integer(saved.lastSleepDay, Math.floor(MAX_TIME / DAY)) ? saved.lastSleepDay : null,
      claimed: Object.fromEntries(Object.entries(saved.claimed || {}).filter(([id, at]) =>
        id.length > 0 && integer(at, MAX_TIME))),
      revision: integer(saved.revision, MAX_TIME) ? saved.revision : 0
    };
  }
  // Interpolate between seasonal midpoints. Noon stays at the center of daylight.
  function boundaries(at) {
    const position = at / DAY / 10 - 0.5;
    const before = Math.floor(position);
    const a = (before % 4 + 4) % 4;
    const daylight = (DAYLIGHT[a] + (DAYLIGHT[(a + 1) % 4] - DAYLIGHT[a]) *
      (position - before)) * MINUTE;
    const sunrise = (DAY - daylight) / 2;
    const sunset = (DAY + daylight) / 2;
    return [sunrise - 10 * MINUTE, sunrise, sunset, sunset + 10 * MINUTE].map(Math.round);
  }
  function snapshot(calendar) {
    const elapsedMs = integer(calendar?.elapsedMs, MAX_TIME) ? calendar.elapsedMs : phaseStart(0, 'dawn');
    const absoluteDay = Math.floor(elapsedMs / DAY);
    const local = elapsedMs % DAY;
    const times = boundaries(elapsedMs);
    const phase = local >= times[3] || local < times[0] ? 'night' :
      local >= times[2] ? 'dusk' : local >= times[1] ? 'day' : 'dawn';
    return {
      elapsedMs, absoluteDay, year: Math.floor(absoluteDay / 40) + 1,
      day: absoluteDay % 10 + 1, season: SEASONS[Math.floor(absoluteDay / 10) % 4],
      phase, fraction: local / DAY, minuteOfDay: Math.floor(local / (DAY / 1440)),
      sleepDebtMs: calendar?.sleepDebtMs ?? 0, lastSleepDay: calendar?.lastSleepDay ?? null
    };
  }
  // Find the exact crossing even as the local phase boundaries drift.
  function phaseStart(absoluteDay, phase) {
    const index = PHASES.indexOf(phase);
    if (index < 0 || !integer(absoluteDay, Math.floor(MAX_TIME / DAY) - 2)) return null;
    const base = absoluteDay * DAY;
    let lower = 0, upper = DAY - 1;
    while (lower < upper) {
      const middle = Math.floor((lower + upper) / 2);
      if (middle < boundaries(base + middle)[index]) lower = middle + 1;
      else upper = middle;
    }
    return base + lower;
  }
  function nextPhase(calendar, phase) {
    const current = snapshot(calendar);
    const today = phaseStart(current.absoluteDay, phase);
    if (today === null) return null;
    return today > current.elapsedMs ? today : phaseStart(current.absoluteDay + 1, phase);
  }
  function advance(calendar, elapsedMs, eligibleMs = 0) {
    if (!integer(elapsedMs, DAY) || !integer(eligibleMs, elapsedMs)) throw new RangeError('Invalid foreground duration');
    calendar.elapsedMs = Math.min(MAX_TIME, calendar.elapsedMs + elapsedMs);
    calendar.sleepDebtMs = Math.max(0, calendar.sleepDebtMs - eligibleMs);
    return calendar;
  }
  function sleepPreview(calendar, choice) {
    const before = snapshot(calendar);
    const atMs = typeof choice==='string' ? nextPhase(calendar, choice) :
      integer(choice,24) && choice>0 ? before.elapsedMs + choice*(DAY/24) : null;
    if (atMs === null || atMs>MAX_TIME) return { ok: false, reason: 'That wake time is unavailable.' };
    const skipMs = atMs - before.elapsedMs;
    const sameDay = before.lastSleepDay === before.absoluteDay;
    const reason = sameDay ? 'You already slept today.' :
      before.sleepDebtMs > 0 ? 'Play a little longer before sleeping again.' : '';
    return {
      ok: !reason, reason, before, wake: snapshot({ elapsedMs: atMs }), skipMs,
      nextDebtMs: Math.max(45 * MINUTE, skipMs),
      nextSleepDay: Math.max(before.absoluteDay + 1, Math.floor(atMs / DAY))
    };
  }
  function sleepCommit(calendar, preview) {
    if (!preview.ok || calendar.elapsedMs !== preview.before.elapsedMs) return false;
    calendar.lastSleepDay = preview.before.absoluteDay;
    calendar.sleepDebtMs = preview.nextDebtMs;
    calendar.elapsedMs = preview.wake.elapsedMs;
    calendar.revision++;
    return true;
  }
  function fresh(seed) {
    return normalize({ v: 1, elapsedMs: phaseStart(0, 'dawn') }, seed);
  }
  return { MINUTE, DAY, fresh, normalize, snapshot, advance, phaseStart, nextPhase, sleepPreview, sleepCommit };
})();
if (typeof module !== 'undefined') module.exports = WorldCalendar;
