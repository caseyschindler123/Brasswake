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

  const validSequence = value => Number.isSafeInteger(value) && value > 0;
  const validDate = value => Number.isFinite(value) && value >= 0 && Number.isFinite(new Date(value).getTime());
  const submissionId = (actor, sequence) => `submission:${actor}:${sequence}`;
  const validIdentity = (presentation, attempt) => word(presentation, 84) && validSequence(attempt);

  function normalizeSubmissions(submissions) {
    const normalized = {};
    for (const [actor, stream] of Object.entries(submissions || {})) {
      if (!word(actor) || !validSequence(stream?.accepted)) continue;
      const pending = {};
      for (const [sequence, row] of Object.entries(stream.pending || {})) {
        if (String(Number(sequence)) !== sequence || !validSequence(Number(sequence)) ||
            Number(sequence) > stream.accepted || !validIdentity(row?.presentation, row?.attempt) ||
            !validDate(row.at) || !word(row.actor) || !word(row.profession) || !word(row.activity) ||
            !Array.isArray(row.targets) || !row.targets.length || !row.targets.every(id => word(id))) continue;
        pending[sequence] = {
          presentation: row.presentation, attempt: row.attempt, at: row.at,
          actor: row.actor, profession: row.profession, activity: row.activity, targets: [...row.targets]
        };
      }
      normalized[actor] = {accepted: stream.accepted, pending};
    }
    return normalized;
  }

  function normalize(state) {
    if (!state || state.v !== VERSION) return fresh();
    const { startedAt, concepts, history, actors, daily, monthly } = state;
    const submissions = normalizeSubmissions(state.submissions);
    return {
      v: VERSION,
      ...(Object.keys(submissions).length ? {submissions} : {}),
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
    if (event.verdict === 'correct' && focus && event.role === 'ordinary' && !event.assisted && !event.retry && !event.alreadyApplied) totals.applied++;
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
    if (!state || !event || !word(event.id, 120) || !word(event.actor) || !word(event.profession) || !word(event.activity)
      || !validDate(event.at) || !kinds.includes(event.kind)
      || (event.kind === 'attempt' && !verdicts.includes(event.verdict))) return false;
    if (state.history.some(row => row?.id === event.id)) return false;
    const targets = [...new Set((Array.isArray(event.targets) ? event.targets : []).filter(id => word(id)))].slice(0, 44);
    const demonstrated = Array.isArray(event.demonstrated) ? targets.filter(id => event.demonstrated.includes(id)) : [];
    const appliedTargets = Array.isArray(event.appliedTargets) ? targets.filter(id => event.appliedTargets.includes(id)) : [];
    if (!targets.length) return false;
    state.startedAt ??= event.at;
    const actor = actorKey(state, event.actor);
    const bounded = { ...event, actor, targets, demonstrated };
    if (event.appliedTargets) bounded.appliedTargets = appliedTargets;
    if (typeof event.sql === 'string') {
      bounded.sql = event.sql.slice(0, 600);
      bounded.sqlTruncated = event.sql.length > bounded.sql.length;
    } else delete bounded.sql;
    const dayId = new Date(event.at).toISOString().slice(0, 10);
    const day = state.daily[dayId] ||= {};
    for (const id of targets) {
      if (event.diagnosed && !demonstrated.includes(id) && !event.diagnosed.includes(id)) continue;
      const summary = state.concepts[id] ||= { totals: counts(), professions: {}, actors: {}, activities: {} };
      const evidence = demonstrated.includes(id);
      for (const totals of [
        summary.totals, summary.professions[event.profession] ||= counts(), summary.actors[actor] ||= counts(),
        summary.activities[event.activity] ||= counts(), day[id] ||= counts(),
      ]) update(totals, appliedTargets.includes(id) ? {...event, alreadyApplied: true} : event, evidence);
    }
    state.history.push(bounded);
    if (state.history.length > HISTORY_LIMIT) state.history.shift();
    shiftDays(state);
    return true;
  }

  function concept(state, id) {
    return state?.concepts?.[id] || { totals: counts(), professions: {}, actors: {}, activities: {} };
  }

  function countFailure(state, row) {
    const dayId = new Date(row.at).toISOString().slice(0, 10);
    for (const id of row.targets) {
      const book = state.concepts[id];
      // The most recent period can omit this concept even when its older
      // submission is represented by a monthly aggregate.
      const period = state.daily[dayId]?.[id] || state.monthly[dayId.slice(0, 7)]?.[id];
      for (const total of [book?.totals, book?.professions[row.profession], book?.actors[row.actor],
        book?.activities[row.activity], period]) {
        if (total) total.rpgFailed++;
      }
    }
  }

  // Assign the sequence once per accepted Run, in the same transaction as the
  // submission itself. Presentations and their numbered attempts can coexist.
  function nextSequence(state, actor) {
    if (!word(actor)) return null;
    const next = (state?.submissions?.[actor]?.accepted || 0) + 1;
    return validSequence(next) ? next : null;
  }

  function acceptSubmission(state, {presentation, attempt, sequence, event, awaitsRpg = false}) {
    if (!state || !event || !validIdentity(presentation, attempt) || !validSequence(sequence) || !word(event.actor)) {
      return {accepted: false, code: 'invalid-submission'};
    }
    const next = nextSequence(state, event.actor);
    const duplicate = state.history.some(row => row?.submissionActor ?
      row.submissionActor === event.actor && row.presentation === presentation && row.attempt === attempt :
      row?.id?.startsWith(`${presentation}:${attempt}:`) && (row.actor === event.actor || row.actor === 'archived'));
    if (sequence < next || duplicate) return {accepted: false, code: 'duplicate'};
    if (sequence !== next) return {accepted: false, code: 'submission-order'};
    const id = submissionId(event.actor, sequence);
    const accepted = record(state, {
      ...event, id, submissionActor: event.actor, presentation, attempt, kind: 'attempt', rpg: null
    });
    if (!accepted) return {accepted: false, code: 'invalid-submission'};
    const streams = state.submissions ||= {};
    const stream = streams[event.actor] ||= {accepted: 0, pending: {}};
    stream.accepted = sequence;
    if (awaitsRpg) {
      const {actor, at, activity, profession, targets} = state.history.at(-1);
      stream.pending[sequence] = {presentation, attempt, actor, at, activity, profession, targets: [...targets]};
    }
    return {accepted: true, id};
  }

  function settleSubmission(state, {actor, presentation, attempt, sequence, result}) {
    if (!word(actor) || !validIdentity(presentation, attempt) || !validSequence(sequence) ||
        !['success', 'failure', 'cancelled'].includes(result)) return false;
    const pending = state?.submissions?.[actor]?.pending;
    const receipt = pending?.[sequence];
    if (receipt?.presentation !== presentation || receipt.attempt !== attempt) return false;
    const row = state.history.find(event => event?.id === submissionId(actor, sequence));
    if (row) row.rpg = result;
    if (result === 'failure') countFailure(state, receipt);
    delete pending[sequence];
    return true;
  }

  function resolveRpg(state, presentation, attempt, result) {
    if (!['success','failure'].includes(result)) return false;
    const prefix=presentation+':'+attempt+':';
    let changed=false;
    for (const row of state.history) {
      if(row?.kind!=='attempt'||row.rpg||!row.id?.startsWith(prefix)||row.submissionActor)continue;
      row.rpg=result;
      changed=true;
      if(result==='failure')countFailure(state,row);
    }
    return changed;
  }

  return Object.freeze({ fresh, normalize, record, concept, resolveRpg, nextSequence, acceptSubmission, settleSubmission });
})();

if (typeof module !== 'undefined') module.exports = LearningHistory;
