/* One world owns the Ledger. Readiness evidence remains in Learning. */
const LearningHistory = (() => {
  const VERSION = 1;
  const HISTORY_LIMIT = 256;
  const DAILY_LIMIT = 90;
  const ACTOR_LIMIT = 32;
  const kinds = ['learned', 'practiced', 'attempt', 'demonstration'];
  const verdicts = ['correct', 'partial', 'wrong', 'error'];
  const counts = () => ({
    learned: 0, practiced: 0, applied: 0, attempts: 0, correct: 0, partial: 0,
    wrong: 0, error: 0, assisted: 0, assistedCorrect: 0, repaired: 0,
    demonstrations: 0, rpgFailed: 0, alternative: 0,
  });
  const fresh = () => ({ v: VERSION, startedAt: null, concepts: {}, history: [], actors: [], daily: {}, monthly: {} });
  const word = (value, max = 72) => typeof value === 'string' && value.length > 0 && value.length <= max
    && /^[A-Za-z0-9_.:@-]+$/.test(value) && !['__proto__', 'prototype', 'constructor'].includes(value);

  function normalize(state) {
    if (!state || state.v !== VERSION) return fresh();
    const { startedAt, concepts, history, actors, daily, monthly } = state;
    return {
      v: VERSION,
      startedAt: Number.isFinite(startedAt) ? startedAt : null,
      concepts: concepts && typeof concepts === 'object' && !Array.isArray(concepts) ? concepts : {},
      history: Array.isArray(history) ? history.slice(-HISTORY_LIMIT) : [],
      actors: Array.isArray(actors) ? actors.slice(-ACTOR_LIMIT) : [],
      daily: daily && typeof daily === 'object' && !Array.isArray(daily) ? daily : {},
      monthly: monthly && typeof monthly === 'object' && !Array.isArray(monthly) ? monthly : {},
    };
  }

  function update(totals, event, focus) {
    if (event.kind === 'learned' || event.kind === 'practiced') {
      totals[event.kind]++;
      return;
    }
    if (event.kind === 'demonstration') {
      totals.demonstrations++;
      return;
    }
    totals.attempts++;
    totals[event.verdict]++;
    if (event.assisted) {
      totals.assisted++;
      if (event.verdict === 'correct') totals.assistedCorrect++;
    }
    if (event.retry) totals.repaired++;
    if (event.rpg === 'failure') totals.rpgFailed++;
    if (event.verdict === 'correct' && !focus) totals.alternative++;
    if (event.verdict === 'correct' && focus && event.role === 'ordinary' && !event.assisted && !event.alreadyApplied) totals.applied++;
  }
  function actorKey(state, id) {
    if (state.actors.includes(id)) return id;
    if (state.actors.length >= ACTOR_LIMIT) return 'archived';
    state.actors.push(id);
    return id;
  }
  function shiftDays(state) {
    const days = Object.keys(state.daily).sort();
    while (days.length > DAILY_LIMIT) {
      const id = days.shift();
      const month = state.monthly[id.slice(0, 7)] ||= {};
      for (const [concept, values] of Object.entries(state.daily[id])) {
        const target = month[concept] ||= counts();
        for (const field of Object.keys(target)) target[field] += values[field] || 0;
      }
      delete state.daily[id];
    }
  }

  function record(state, event) {
    if (!state || !word(event.id, 120) || !word(event.actor) || !word(event.profession) || !word(event.activity)
      || !Number.isFinite(event.at) || event.at < 0 || !kinds.includes(event.kind)
      || (event.kind === 'attempt' && !verdicts.includes(event.verdict))) return false;
    if (state.history.some(row => row.id === event.id)) return false;
    const targets = [...new Set((event.targets || []).filter(id => word(id)))].slice(0, 44);
    const demonstrated = targets.filter(id => event.demonstrated?.includes(id));
    if (!targets.length) return false;
    state.startedAt ??= event.at;
    const actor = actorKey(state, event.actor);
    const bounded = { ...event, actor, targets, demonstrated };
    if (typeof event.sql === 'string') {
      bounded.sql = event.sql.slice(0, 600);
      bounded.sqlTruncated = event.sql.length > bounded.sql.length;
    } else delete bounded.sql;
    const dayId = new Date(event.at).toISOString().slice(0, 10);
    const day = state.daily[dayId] ||= {};
    for (const id of targets) {
      const summary = state.concepts[id] ||= { totals: counts(), professions: {}, actors: {}, activities: {} };
      const evidence = demonstrated.includes(id);
      for (const totals of [
        summary.totals, summary.professions[event.profession] ||= counts(), summary.actors[actor] ||= counts(),
        summary.activities[event.activity] ||= counts(), day[id] ||= counts(),
      ]) update(totals, event, evidence);
    }
    state.history.push(bounded);
    if (state.history.length > HISTORY_LIMIT) state.history.shift();
    shiftDays(state);
    return true;
  }

  function concept(state, id) {
    return state?.concepts?.[id] || { totals: counts(), professions: {}, actors: {}, activities: {} };
  }

  function resolveRpg(state, presentation, attempt, result) {
    if (!['success','failure'].includes(result)) return false;
    const prefix=presentation+':'+attempt+':';
    let changed=false;
    for (const row of state.history) {
      if(row.kind!=='attempt'||row.rpg||!row.id.startsWith(prefix))continue;
      row.rpg=result;
      changed=true;
      if(result!=='failure')continue;
      const dayId=new Date(row.at).toISOString().slice(0,10);
      for(const id of row.targets){
        const book=state.concepts[id];
        const period=state.daily[dayId]||state.monthly[dayId.slice(0,7)];
        for(const total of [book?.totals,book?.professions[row.profession],book?.actors[row.actor],book?.activities[row.activity],period?.[id]])if(total)total.rpgFailed++;
      }
    }
    return changed;
  }

  return Object.freeze({ fresh, normalize, record, concept, resolveRpg });
})();

if (typeof module !== 'undefined') module.exports = LearningHistory;
