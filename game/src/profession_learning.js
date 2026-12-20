/* Shared SQL read models and the grading boundary for practice and live work. */
const ProfessionLearning = (() => {
  const learning = typeof Learning === 'undefined' ? require('./learning') : Learning;
  const history = typeof LearningHistory === 'undefined' ? require('./learning_history') : LearningHistory;
  const curriculum = typeof ProfessionCurriculum === 'undefined' ? require('./profession_curriculum') : ProfessionCurriculum;

  const mastery = typeof SqlMastery === 'undefined' ? require('./sql_mastery') : SqlMastery;
  const conceptsById = new Map(learning.CONCEPTS.map(concept => [concept.id, concept]));
  const verdictOf = grade => grade?.err ? 'error' : grade?.ok ? 'correct' :
    ['close', 'partial'].includes(grade?.grade) ? 'partial' : 'wrong';

  function readiness(world, conceptId) {
    if (!conceptsById.has(conceptId)) return null;
    const state = world?.learning;
    const totals = history.concept(world?.learningHistory, conceptId).totals;
    return {
      conceptId, introduced: state?.introduced?.[conceptId] === true || totals.learned > 0,
      ready: learning.ready(state, conceptId),
      attempts: (state?.evidence?.[conceptId]?.attempts || []).map(attempt => ({...attempt})),
      learned: totals.learned, practiced: totals.practiced, applied: totals.applied
    };
  }

  function catalog(world) {
    const circles = new Map();
    for (const {id, circle, title, prerequisites} of learning.CONCEPTS) {
      if (!circles.has(circle)) circles.set(circle, []);
      circles.get(circle).push({id, circle, title, prerequisites: [...prerequisites], ...readiness(world, id)});
    }
    return [...circles].sort(([a], [b]) => a - b).map(([circle, concepts]) => ({circle, concepts}));
  }

  function report(world, conceptId, {by, key} = {}) {
    const concept = conceptsById.get(conceptId);
    const dimension = {actor: 'actors', profession: 'professions', activity: 'activities'}[by];
    if (!concept || (by && typeof dimension !== 'string')) return null;
    const journal = world?.learningHistory;
    const summary = history.concept(journal, conceptId);
    const rows = (journal?.history || []).filter(row => row?.targets?.includes(conceptId));
    const filters = ['actor', 'profession', 'activity'].map(field => {
      const available = summary[field === 'activity' ? 'activities' : field + 's'];
      return {field, options: Object.keys(available || {}).map(id => ({
        id, label: (field === 'actor' && rows.findLast(row => row.actor === id)?.actorName) || id
      }))};
    });
    const selected = dimension && Object.hasOwn(summary[dimension] || {}, key) ? summary[dimension][key] : null;
    const recent = dimension ? rows.filter(row => row[by] === key) : rows;
    const daily = {};
    if (dimension) {
      for (const row of recent) {
        if (row.kind !== 'attempt' || !Number.isFinite(row.at) || !Number.isFinite(new Date(row.at).getTime())) continue;
        const day = new Date(row.at).toISOString().slice(0, 10);
        const counts = daily[day] ||= {attempts: 0, correct: 0};
        counts.attempts++;
        if (row.verdict === 'correct') counts.correct++;
      }
    }
    const series = dimension ? daily : Object.fromEntries(Object.entries(journal?.daily || {}).map(([day, counts]) =>
      [day, counts?.[conceptId]]));
    return {
      title: concept.title, conceptId, readiness: readiness(world, conceptId), filters,
      totals: {...(dimension ? selected || history.concept(null, conceptId).totals : summary.totals)},
      chartUsesRetainedSubmissions: Boolean(dimension),
      daily: Object.entries(series).sort(([a], [b]) => a.localeCompare(b))
        .filter(([, counts]) => counts?.attempts).slice(-14)
        .map(([day, {attempts, correct}]) => ({day, attempts, correct})),
      recent: recent.slice(-32).reverse().map(row => ({
        id: row.id, at: row.at, actor: row.actor, actorName: row.actorName,
        profession: row.profession, activity: row.activity, kind: row.kind,
        verdict: row.verdict, rpg: row.rpg, retry: Boolean(row.retry), assisted: Boolean(row.assisted),
        ...(row.assistTier ? {assistTier:row.assistTier} : {}),
        demonstrated: row.demonstrated?.includes(conceptId) === true, sql: row.sql, sqlTruncated: row.sqlTruncated
      }))
    };
  }

  function grade(task, sql, {SQL, gradeNative} = {}) {
    if (typeof sql !== 'string' || !sql.trim()) {
      return {ok: false, err: 'Write a query first.', verdict: 'error', demonstratedConceptIds: []};
    }
    const result = task?.curriculum ? curriculum.grade(task, sql, SQL) : gradeNative?.(task, sql);
    if (!result) return {ok: false, err: 'The practice database is unavailable.', verdict: 'error', demonstratedConceptIds: []};
    const focus = task?.targetConceptIds || learning.annotate(task)?.concepts || [];
    const demonstrated = result.ok ? result.demonstratedConceptIds || learning.conceptsFor(sql) : [];
    return {...result, verdict: verdictOf(result), demonstratedConceptIds: focus.filter(id => demonstrated.includes(id))};
  }

  const buildTask = options => curriculum.buildTask(options);
  const sameScope = (scope, identity) => scope && identity && Number.isSafeInteger(scope.worldId) &&
    scope.worldId >= 0 && scope.worldId === identity.worldId &&
    typeof scope.actorId === 'string' && scope.actorId === identity.actorId;
  const nextSequence = (world, actorId) => history.nextSequence(world?.learningHistory, actorId);

  function recordSubmission(world, {
    scope, identity, task, grade: result, sql, at, actorName, profession, activity,
    role = task?.role || 'ordinary', assisted = false, assistTier = 0, teach = false, awaitsRpg = false,
    priorApplications = [], masteryCircle = task?.r, masteryExcluded = false
  } = {}) {
    if (!world || !sameScope(scope, identity) || typeof task?.sql !== 'string' || !result) {
      return {accepted: false, code: 'invalid-submission'};
    }
    const {actorId, presentationId, attempt, sequence} = identity;
    const targets = [...new Set(task.targetConceptIds || learning.annotate(task)?.concepts || [])]
      .filter(id => conceptsById.has(id));
    const demonstrated = result.ok ? targets.filter(id => result.demonstratedConceptIds?.includes(id)) : [];
    const journal = world.learningHistory || history.fresh();
    const previouslyApplied = journal.history.filter(row => (row?.submissionActor === actorId &&
      row.presentation === presentationId || row?.actor === actorId && row?.id?.startsWith(presentationId + ':')) && row.role === 'ordinary' && !row.assisted && row.verdict === 'correct');
    const appliedTargets = demonstrated.filter(id => priorApplications.includes(id) ||
      previouslyApplied.some(row => row.demonstrated?.includes(id)));
    const tier = [1, 2, 3].includes(assistTier) ? assistTier : 0;
    const assistedRun = Boolean(assisted || tier || task.newTeaching || role === 'guided');
    const verdict = verdictOf(result);
    const accepted = history.acceptSubmission(journal, {
      presentation: presentationId, attempt, sequence, awaitsRpg, event: {
        actor: actorId, actorName, profession: profession || task.profession || 'adventure',
        activity: activity || task.activity || 'practice', targets, demonstrated, at, sql,
        verdict, role, assisted: assistedRun, ...(tier ? {assistTier:tier} : {}), retry: attempt > 1, appliedTargets
      }
    });
    if (!accepted.accepted) return accepted;
    world.learningHistory = journal;
    const qualifies = !masteryExcluded && role === 'ordinary' && attempt === 1 && verdict !== 'error' && !assistedRun;
    const masteryRecorded = qualifies && mastery.recordAccepted(world, {task, sql, circle: masteryCircle, at, correct: result.ok === true});
    const state = world.learning ||= learning.fresh();
    const newlyReady = role === 'ordinary' && attempt === 1 && verdict !== 'error' ?
      learning.record(state, task, {ok: result.ok, assisted: assistedRun, sql, focus: targets, demonstrated}) : [];
    const mastered = qualifies && mastery.award(world, masteryCircle, at);
    const introduced = teach && role === 'guided' ? learning.introduce(state, demonstrated) : [];
    for (const id of introduced) {
      if (history.concept(journal, id).totals.learned > 0) continue;
      history.record(journal, {
        id: `lesson:${actorId}:${sequence}:${id}`, actor: actorId, actorName,
        profession: profession || task.profession || 'adventure',
        activity: activity || task.activity || 'practice', kind: 'learned', targets: [id], at
      });
    }
    return {
      ...accepted, verdict, demonstrated, newlyReady, introduced, masteryRecorded, mastered, masteryCircle,
      applied: result.ok && role === 'ordinary' && !assistedRun ? demonstrated.filter(id => !appliedTargets.includes(id)) : []
    };
  }

  function resolveRpg(world, {scope, identity, result} = {}) {
    if (!sameScope(scope, identity)) return false;
    const {actorId: actor, presentationId: presentation, attempt, sequence} = identity;
    return history.settleSubmission(world?.learningHistory, {actor, presentation, attempt, sequence, result});
  }

  return {catalog, readiness, report, buildTask, grade, nextSequence, recordSubmission, resolveRpg};
})();
if (typeof module !== 'undefined') module.exports = ProfessionLearning;
