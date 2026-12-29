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
        if (row.kind !== 'attempt' || row.diagnosed && !row.demonstrated?.includes(conceptId) && !row.diagnosed.includes(conceptId) || !Number.isFinite(row.at) || !Number.isFinite(new Date(row.at).getTime())) continue;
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

  const engine = typeof Engine === 'undefined' ? require('./engine') : Engine;

  // Only attribute an omitted clause or changed literal when the rest of a
  // single report matches. Quoted names, values and comments are not keywords.
  function clauseError(reference, sql) {
    function split(text) {
      const parts = learning.tokens(text);
      if (parts.at(-1) === ';') parts.pop();
      if (parts.shift() !== 'SELECT' || parts.includes('SELECT') || parts.includes(';')) return null;
      const clauses = {rest:[], filter:[], limit:[]};
      let key = 'rest';
      for (const token of parts) {
        if (token === 'WHERE') key = 'filter';
        else if (token === 'LIMIT') key = 'limit';
        else if (['GROUP','HAVING','ORDER','WINDOW'].includes(token)) key = 'rest';
        clauses[key].push(token);
      }
      return clauses;
    }
    const expected = split(reference), actual = split(sql);
    if (!expected || !actual) return [];
    const changes = Object.keys(expected).filter(key=>JSON.stringify(expected[key]) !== JSON.stringify(actual[key]));
    if (changes.length !== 1 || changes[0] === 'rest') return [];
    const [key] = changes, want = expected[key], got = actual[key];
    if (!want.length) return [];
    const literal = token => /^['0-9]/.test(token);
    if (!got.length || want.length === got.length &&
        want.every((token,i)=>token === got[i] || literal(token) && literal(got[i]))) return [key];
    return [];
  }

  // A passing report proves the assessed output. Attribute only the decisions
  // the learner actually made, never every keyword in an incidental subquery.
  function evidenceFor(task, sql, result, targets) {
    const omitted = task.suppliedConceptIds || [];
    const used = new Set(learning.conceptsFor(sql));
    const code = engine.uncomment(sql).replace(/'(?:[^']|'')*'/g,'?').replace(/"[^"]*"|\[[^\]]*\]|`[^`]*`/g,'field');
    const compact = code.replace(/\s+/g,' ').trim();
    const projected = learning.projectionForm(sql);
    const named = /\bSELECT\s+(?:DISTINCT\s+)?(?:\w+\.)?\w+\s*(?:AS\s+\w+\s*)?(?:,|FROM\b)/i;
    if (!projected && !named.test(compact)) used.delete('select');
    if (!/\bIS\s+(?:NOT\s+)?NULL\b|\b(?:COALESCE|IFNULL|NULLIF)\s*\(/i.test(compact)) used.delete('null');
    let depth = 0, outside = '';
    for (const char of compact) {
      if (char === '(') depth++;
      if (depth === 0) outside += char;
      if (char === ')') depth--;
    }
    if (!/\bORDER BY\b/i.test(outside)) used.delete('sort');
    const restricts = text => /\b(?:WHERE|AND|OR|ON)\s+\(*\s*(?:\w+\.)?[a-z_]\w*\s*(?:[=<>!]+\s*[-+]?[\d?]|(?:NOT )?(?:LIKE|IN|BETWEEN)\b|IS (?:NOT )?NULL)/i.test(text);
    const filter = compact.replace(/\bWHERE\s+\(*\s*(?:1\s*=\s*1|TRUE)\s*\)*/gi,'');
    if (!/\bWHERE\b/i.test(filter)) {
      used.delete('filter');
      if (restricts(compact) && /\bJOIN\b/i.test(compact) && !task.must?.includes('where')) used.add('filter');
    }
    if (result.ok) {
      const demonstrated = targets.filter(id => used.has(id) && !omitted.includes(id));
      return {demonstrated,diagnosed:[]};
    }
    // Diagnose only an isolated error. A row mismatch on its own says
    // nothing about which part of a multi-skill query was wrong.
    let diagnosed = [];
    if (result.why === 'order') diagnosed = ['sort'];
    else if (['colcount','colorder'].includes(result.why)) diagnosed = ['select'];
    else if (result.why === 'label') diagnosed = ['alias'];
    else if (!result.err && (targets.includes('filter') || targets.includes('limit')))
      diagnosed = clauseError(task.sql,sql);
    return {demonstrated:[],diagnosed:diagnosed.filter(id => targets.includes(id) && !omitted.includes(id))};
  }

  function grade(task, sql, {SQL, gradeNative} = {}) {
    if (typeof sql !== 'string' || !sql.trim()) {
      return {ok: false, err: 'Write a query first.', verdict: 'error', demonstratedConceptIds: []};
    }
    const result = task?.curriculum ? curriculum.grade(task, sql, SQL) : gradeNative?.(task, sql);
    if (!result) return {ok: false, infrastructure:true, err: 'The practice database is unavailable.', verdict: 'error', demonstratedConceptIds: []};
    const focus = task?.targetConceptIds || learning.annotate(task)?.concepts || [];
    const {demonstrated,diagnosed} = evidenceFor(task,sql,result,focus);
    return {...result,verdict:verdictOf(result),demonstratedConceptIds:demonstrated,diagnosed};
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
    if (result.infrastructure || result.empty || typeof sql !== 'string' || !engine.statements(sql).length) {
      return {accepted:false,code:result.infrastructure ? 'unavailable' : 'empty'};
    }
    const {actorId, presentationId, attempt, sequence} = identity;
    if (task.northline && mastery.validCircle(task.r)) masteryCircle = task.r;
    const targets = [...new Set(task.targetConceptIds || learning.annotate(task)?.concepts || [])]
      .filter(id => conceptsById.has(id));
    const {demonstrated,diagnosed} = evidenceFor(task,sql,result,targets);
    const journal = world.learningHistory || history.fresh();
    const previouslyApplied = journal.history.filter(row => (row?.submissionActor === actorId &&
      row.presentation === presentationId || row?.actor === actorId && row?.id?.startsWith(presentationId + ':')) && row.role === 'ordinary' && !row.assisted && row.verdict === 'correct');
    const appliedTargets = demonstrated.filter(id => priorApplications.includes(id) ||
      previouslyApplied.some(row => row.demonstrated?.includes(id)));
    const tier = [1, 2, 3].includes(assistTier) ? assistTier : 0;
    const assistedRun = Boolean(assisted || tier || task.newTeaching || role === 'guided');
    if (task.assessment) role = 'check';
    const verdict = verdictOf(result);
    const accepted = history.acceptSubmission(journal, {
      presentation: presentationId, attempt, sequence, awaitsRpg, event: {
        actor: actorId, actorName, profession: profession || task.profession || 'adventure',
        activity: activity || task.activity || 'practice', targets, demonstrated, diagnosed, at, sql,
        verdict, role, assisted: assistedRun, ...(tier ? {assistTier:tier} : {}), retry: attempt > 1, appliedTargets
      }
    });
    if (!accepted.accepted) return accepted;
    world.learningHistory = journal;
    const state = world.learning ||= learning.fresh();
    const evidence = role === 'ordinary' && attempt === 1 && !assistedRun && !task.rehearsal &&
      !task.transfer && !task.assessment && !task.practiceOnly;
    const eligible = evidence && !masteryExcluded && mastery.validCircle(masteryCircle);
    const check = task.assessment && attempt === 1 && !masteryExcluded ?
      mastery.assess(world,task,{sql,correct:result.ok,assisted:assistedRun,at}) : {};
    const {masteryRecorded,personalRecorded,newlyReady} = task.assessment ?
      {masteryRecorded:false,personalRecorded:false,newlyReady:[]} :
      mastery.observe(world,{task,sql,circle:masteryCircle,at,correct:result.ok === true,eligible,
        assisted:assistedRun,tier,retry:attempt > 1,targets,demonstrated,diagnosed,evidence});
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
      ...accepted, verdict, demonstrated, newlyReady, introduced, masteryRecorded, personalRecorded, masteryCircle, mastered:false, ...check,
      applied: result.ok && evidence ? demonstrated.filter(id => !appliedTargets.includes(id)) : []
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
