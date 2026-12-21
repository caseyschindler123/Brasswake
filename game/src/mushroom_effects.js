/* Personal mushroom effects, specimen knowledge and migration. */
const VisionEffects = (() => {
  const catalog = Object.freeze(Object.fromEntries([
    ['liberty-cap', 'Liberty Cap', 60, '10% bonus to eligible XP, within the shared bonus limit.'],
    ['wavy-cap', 'Wavy Cap', 30, 'A temporary vision accompanies the permanent Fishing mastery unlock.'],
    ['dreamveil', 'Dreamveil', 30, 'Highlights nearby forage.', 'white-stag-bell'],
    ['ghostcap', 'Ghostcap', 30, 'Improves stealth.'],
    ['starspore', 'Starspore', 30, 'Reveals traces of nearby animals.'],
    ['dragons-eye', 'Dragon’s Eye', 30, 'Improves mana recovery.'],
  ].map(([id, name, minutes, detail, motif]) =>
    [id, Object.freeze({id, name, durationMs: minutes * 60000, detail, motif})])));
  const info = id => Object.hasOwn(catalog, id) ? catalog[id] : null;
  function active(actor) {
    const effect = actor?.visionEffect;
    const row = info(effect?.id);
    const legacy = effect?.source === 'legacy-study';
    const duration = legacy ? 300000 : row?.durationMs;
    return row && (!legacy || row.id === 'liberty-cap') && duration === effect.durationMs &&
      Number.isFinite(effect.remainingMs) && effect.remainingMs > 0 && effect.remainingMs <= duration ? effect : null;
  }
  function migrate(actor, now) {
    if (!actor || !Object.hasOwn(actor, 'ecologyStudyUntil')) return false;
    const remainingMs = Math.min(300000, actor.ecologyStudyUntil - now);
    if (!active(actor) && Number.isFinite(remainingMs) && remainingMs > 0) {
      actor.visionEffect = {id:'liberty-cap', source:'legacy-study', durationMs:300000, remainingMs};
    }
    delete actor.ecologyStudyUntil;
    return true;
  }
  function restriction(actor, id, now) {
    if (!info(id)) return 'That specimen has no vision.';
    const effect = active(actor);
    if (effect) return 'A vision is already active for ' + Math.ceil(effect.remainingMs / 60000) + ' more min.';
    if (id === 'liberty-cap' && actor.boost > now) return 'You already have an active study bonus.';
    return null;
  }
  function start(actor, id, now) {
    if (restriction(actor, id, now)) return false;
    const {durationMs, motif} = info(id);
    actor.visionEffect = {id, remainingMs:durationMs, durationMs, source:'specimen'};
    if (motif) actor.visionExperiences = {...actor.visionExperiences, [motif]:true};
    return true;
  }
  function advance(actor, ms) {
    const effect = active(actor);
    if (!effect || !Number.isFinite(ms) || ms <= 0) return false;
    effect.remainingMs -= ms;
    if (effect.remainingMs > 0) return false;
    delete actor.visionEffect;
    return true;
  }
  function identify(actor, specimenKey) {
    if (typeof specimenKey !== 'string' || !specimenKey.startsWith('specimen:fungus-')) return false;
    const id = specimenKey.slice('specimen:fungus-'.length);
    if (!info(id) || !(actor?.farmGoods?.[specimenKey] > 0)) return false;
    actor.visionKnowledge = {...actor.visionKnowledge, [id]:true};
    return true;
  }
  const identified = (actor, id) => !!info(id) && actor?.visionKnowledge?.[id] === true;
  const experienced = (actor, motif) => motif === 'white-stag-bell' && actor?.visionExperiences?.[motif] === true;
  return {info, active, migrate, restriction, start, advance, identify, identified, experienced};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = VisionEffects;
