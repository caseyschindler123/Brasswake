/* Calendar-driven appearance and device display preferences. */
const SeasonalEnvironment = (() => {
  const key = 'brasswake.environment';
  const preferences = { brighterNights: false, reducedEffects: false };
  try {
    const saved = JSON.parse(globalThis.localStorage?.getItem(key) || '{}');
    for (const name of Object.keys(preferences)) preferences[name] = saved?.[name] === true;
  } catch {}
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let effective;
  function settings() {
    const reducedEffects = preferences.reducedEffects || !!motion?.matches;
    if (effective?.reducedEffects !== reducedEffects || effective.brighterNights !== preferences.brighterNights)
      effective = Object.freeze({ brighterNights: preferences.brighterNights, reducedEffects });
    return effective;
  }
  function setPreference(name, enabled) {
    if (!Object.hasOwn(preferences, name) || typeof enabled !== 'boolean') return false;
    try {
      const next = { ...preferences, [name]: enabled };
      globalThis.localStorage?.setItem(key, JSON.stringify(next));
      preferences[name] = enabled;
      return true;
    } catch { return false; }
  }
  const unit = n => Math.max(0, Math.min(1, n));
  function ease(n) { const t = unit(n); return t * t * (3 - 2 * t); }
  const seasonalSnow = [0, 0, 0, 0, .49, 0, .17, .83, .55];
  // Northern leaf-out lags the calendar and autumn arrives earlier. Keep
  // the date itself fixed for fishing, farming and the scheduled ice rules.
  const springLag = [0,-.4,-1.2,-.5,0,-.7,.65,1.5,.9];
  const dayMs = 5_400_000;
  function seasons(calendar,region=0) {
    const date = calendar.elapsedMs / dayMs % 40;
    const position = (date+40-(springLag[region]||0)*Math.cos(date*Math.PI/20))%40;
    const season = Math.floor(position / 10);
    const day = position % 10;
    const weights = [0, 0, 0, 0];
    const current = .5 + .5 * ease(day / 3) - .5 * ease((day - 7) / 3);
    weights[season] = current;
    weights[(season + (day < 5 ? 3 : 1)) % 4] = 1 - current;
    return { spring: weights[0], summer: weights[1], autumn: weights[2], winter: weights[3] };
  }
  function daylight(calendar, phaseStart) {
    const { absoluteDay, elapsedMs, phase } = calendar;
    if (phase === 'day') return { night: 0, tint: 0, dawn: false };
    if (phase === 'night') return { night: 1, tint: 0, dawn: false };
    const dawn = phase === 'dawn';
    const start = phaseStart(absoluteDay, phase);
    const end = dawn ? phaseStart(absoluteDay, 'day') : start + 600_000;
    const weight = ease((elapsedMs - start) / Math.max(1, end - start));
    return { night: dawn ? 1 - weight : weight, tint: Math.sin(Math.PI * weight), dawn };
  }
  // Outdoor color follows the seasonal day. Contact shadows stay with each actor.
  function sunlight(elapsed, sunrise, sunset, night, interior, weather) {
    const daylight = (1 - night) * (1 - interior);
    if (daylight <= .01 || !(sunset > sunrise)) return null;
    const hour = unit((elapsed - sunrise) / (sunset - sunrise)) * 2 - 1;
    const cover = ['rain','snow','mist','ash','cloud'].includes(weather.kind) ? unit(weather.intensity) : 0;
    const direct = daylight * (1 - .86 * cover);
    return {
      warmth: direct * hour * hour * (hour < 0 ? .058 : .083),
      morning: hour < 0
    };
  }
  function snow(calendar, weather, region, phaseStart, weights) {
    const winter = weights?.winter ?? seasons(calendar,region).winter;
    const ground = (seasonalSnow[region] || 0) * winter;
    const event = weather?.kind === 'snow' ? unit(weather.intensity || 0) : 0;
    const at = calendar.elapsedMs;
    if (region === 1 && (event || weather?.accumulation > 0)) {
      const lastDawn = phaseStart(calendar.absoluteDay, 'dawn');
      const day = calendar.absoluteDay - (at < lastDawn ? 1 : 0);
      const fall = weather.settled ?? weather;
      const start = fall.atMs ?? phaseStart(day, 'day') + 300_000;
      const end = fall.endMs ?? start + 300_000;
      const thaw = fall.thawMs ?? phaseStart(day + 1, 'dawn');
      return .24 * ease((at - start) / Math.max(1, end - start)) *
        (1 - ease((at - end) / Math.max(1, thaw - end)));
    }
    const high = region===1||region===2||region===5 ? 0 : (weather?.altitude||0)*winter*.38;
    return unit(ground + high + (weather?.accumulation||0));
  }
  return { settings, sunlight, setPreference, preference: name => preferences[name], seasons, daylight, snow };
})();
if (typeof module !== 'undefined') module.exports = SeasonalEnvironment;
