/* SQL mastery is a world record. Character progression and graded activity outcomes stay separate. */
const SqlMastery = (() => {
  const learning = typeof Learning === 'undefined' ? require('./learning') : Learning;
  const VERSION = 2;
  const ACCURACY_CUTS = [0, 60, 70, 80, 90, 95];
  const BEGINNER = [
    [100, 100, 95, 90, 80], [100, 90, 80, 70, 60], [100, 85, 70, 55, 40],
    [100, 80, 65, 45, 20], [100, 80, 60, 40, 0], [100, 75, 50, 30, 0]
  ];
  const GENERAL = [
    [100, 100, 95, 90, 85, 80], [100, 95, 85, 75, 65, 60], [100, 90, 75, 60, 50, 40],
    [100, 85, 65, 50, 35, 20], [100, 80, 60, 40, 25, 0], [100, 75, 50, 30, 0, 0]
  ];
  const COUNTS = [[0, 3, 5, 8, 10], ...[5, 6, 5, 6, 7, 7, 8, 10].map(step =>
    Array.from({length: 6}, (_, index) => index * step))];
  const TITLES = [
    [-2, 'Untrained'], [-1, 'Novice'], [0, 'Apprentice'], [2, 'Journeyman'],
    [4, 'Adept'], [6, 'Expert'], [7, 'Sage'], [8, 'Master of the Ledger']
  ];
  const SAMPLE_LIMIT = 96;
  const WINDOW = 20;
  const validCircle = circle => Number.isInteger(circle) && circle >= 0 && circle < COUNTS.length;
  const validCount = value => Number.isSafeInteger(value) && value >= 0;
  const validDate = value => validCount(value) && Number.isFinite(new Date(value).getTime());
  const validKey = value => typeof value === 'string' && /^[a-z0-9_.|:-]{1,180}$/i.test(value);
  const projectionForms = ['named', 'all'];
  const freshCircle = () => ({attempts: 0, recent: [], masteredAt: null, samples: [], stage:0});
  const fresh = () => ({v: VERSION, families:{}, active:'', learners:[], exercises:0, circles: COUNTS.map(freshCircle), beginner: {named: [], all: []}});
  const sum = bits => bits.reduce((total, bit) => total + bit, 0);

  function matrix(circle, attempts, correct, answers) {
    if (!validCircle(circle)) return null;
    const column = COUNTS[circle].findLastIndex(cut => attempts >= cut);
    const row = answers ? ACCURACY_CUTS.findLastIndex(cut => correct * 100 >= cut * answers) : 0;
    return {row, column, requiredPercent: (circle ? GENERAL : BEGINNER)[row][column]};
  }

  function grid(circle) {
    if (!validCircle(circle)) return [];
    return (circle ? GENERAL : BEGINNER).map((row, rowIndex) => row.map((requiredPercent, column) => ({
      row: rowIndex, column, requiredPercent, automaticPercent: 100 - requiredPercent,
      bonusPercent: (100 - requiredPercent) / 5,
      minAttempts: COUNTS[circle][column], maxAttempts: (COUNTS[circle][column + 1] ?? Infinity) - 1,
      minAccuracy: ACCURACY_CUTS[rowIndex], nextAccuracy: ACCURACY_CUTS[rowIndex + 1] ?? null
    })));
  }

  const DAY = 86400000, GAP = 12, MAX_LEARNERS = 8;
  const beforeTransfer = required => required || 20;
  const validName = name => typeof name === 'string' && /^[\p{L}\d][\p{L}\d ._-]{0,23}$/u.test(name);
  const familyList = () => learning.FAMILIES || learning.CONCEPTS.map(({id,circle}) => ({id,circle,concepts:[id]}));
  const stages = ['Learning', 'Practicing', 'Developing', 'Proficient', 'Ready for a check', 'Mastered', 'Retention verified'];
  const allowances = [5, 10, 15, 60, 60, 120, 120];

  function normalize(value, household = true) {
    const state = fresh();
    if (!household) state.personal = true;
    if (value?.v !== VERSION && value?.v !== 1) return state;
    const old = value.v === 1;
    if (!old && household) {
      for (const profile of Array.isArray(value.learners) ? value.learners.slice(0, MAX_LEARNERS) : []) {
        if (!validName(profile?.name) || state.learners.some(other => other.name === profile.name)) continue;
        state.learners.push({name:profile.name,learning:learning.normalize(profile.learning),
          sqlMastery:normalize(profile.sqlMastery,false)});
      }
      if (state.learners.some(profile => profile.name === value.active)) state.active = value.active;
    }
    if (validCount(value.exercises)) state.exercises = value.exercises;
    if (Array.isArray(value.help)) state.help = value.help.slice(-20).filter(row =>
      validCircle(row?.circle) && validDate(row.at) && [0,1,2,3].includes(row.tier) && validKey(row.focus))
      .map(({circle,at,tier,focus}) => ({circle,at,tier,focus}));
    for (const family of familyList()) {
      const rows = value.families?.[family.id];
      if (!Array.isArray(rows)) continue;
      const clean = state.families[family.id] = [];
      for (const row of rows.slice(-4)) {
        if (!/^[a-f0-9]{16}$/.test(row?.key) || !validKey(row.data) || !validKey(row.variant) ||
            typeof row.ok !== 'boolean' || clean.some(other => other.key === row.key)) continue;
        clean.push({key:row.key,data:row.data,variant:row.variant,ok:row.ok});
      }
    }
    for (const form of projectionForms) {
      const keys = value.beginner?.[form];
      if (Array.isArray(keys)) state.beginner[form] = [...new Set(keys.slice(0, 20).filter(validKey))].slice(0, 2);
    }
    for (const [circle, clean] of state.circles.entries()) {
      const source = value.circles?.[circle];
      if (!validCount(source?.attempts) || !Array.isArray(source.recent)) continue;
      const recent = source.recent.slice(-WINDOW).filter(bit => bit === 0 || bit === 1);
      if (recent.length !== Math.min(source.attempts, WINDOW)) continue;
      const legacy = old ? source : source.legacy;
      if (validCount(legacy?.attempts) && legacy.attempts && Array.isArray(legacy.recent)) {
        clean.legacy = {attempts:legacy.attempts,recent:legacy.recent.slice(-WINDOW).filter(bit => bit === 0 || bit === 1)};
      }
      if (validDate(source.masteredAt) && (!old || source.attempts >= (circle ? COUNTS[circle][4] : 10))) {
        clean.masteredAt = source.masteredAt;
        if (old || source.grandfathered === true) clean.grandfathered = true;
      }
      // Earlier records have no presentation-to-Circle mapping. Their rate and
      // award remain valid for work. Only the new course can issue personal proof.
      if (old) continue;
      clean.recent = recent;
      clean.attempts = source.attempts;
      if (Array.isArray(source.recentFingerprints)) {
        clean.recentFingerprints = source.recentFingerprints.slice(-2).filter(key =>
          typeof key === 'string' && /^[a-f0-9]{16}$/.test(key));
      }
      if (validCount(source.stage) && source.stage <= 4) clean.stage = source.stage;
      if (validCount(source.round)) clean.round = source.round;
      if (validDate(source.readyAt) && validCount(source.readyCount) && source.readyCount <= state.exercises) {
        clean.readyAt = source.readyAt;
        clean.readyCount = source.readyCount;
      }
      if (validDate(source.retentionAt) && clean.masteredAt !== null) clean.retentionAt = source.retentionAt;
      if (validDate(source.changeAt) && clean.retentionAt != null) clean.changeAt = source.changeAt;
      if (source.step === 1) clean.step = 1;
      if (validCount(source.interpretation) && source.interpretation <= 2) clean.interpretation = source.interpretation;
      if (validKey(source.focus)) clean.focus = source.focus;
      if (['help','reveal','error','success','check'].includes(source.support)) clean.support = source.support;
      let last = 0;
      for (const point of Array.isArray(source.samples) ? source.samples.slice(-SAMPLE_LIMIT) : []) {
        if (!Array.isArray(point)) continue;
        const [attempts, correct, answers, event] = point;
        if (!validCount(attempts) || attempts <= last || attempts > clean.attempts || !validCount(correct) ||
            correct > answers || answers !== Math.min(attempts, WINDOW)) continue;
        clean.samples.push([attempts, correct, answers, event === 1 && clean.masteredAt !== null ? 1 : 0]);
        last = attempts;
      }
    }
    return state;
  }

  function learners(world) {
    return {active:world?.sqlMastery?.active || '', names:(world?.sqlMastery?.learners || []).map(p => p.name)};
  }
  function selectLearner(world, name) {
    if (!world || typeof name !== 'string') return false;
    name = name.trim();
    const state = world.sqlMastery ||= fresh();
    if (name && !state.learners.some(p => p.name === name)) {
      if (!validName(name) || state.learners.length >= MAX_LEARNERS) return false;
      state.learners.push({name, learning:learning.fresh(), sqlMastery:{...fresh(),personal:true}});
    }
    state.active = name;
    return true;
  }
  const selected = world => world?.sqlMastery?.learners?.find(p => p.name === world.sqlMastery.active);
  const personal = (world, circle, at) => summary(selected(world) || world, circle, at);

  function familyStatus(state, family, evidence) {
    const wins = (state?.families?.[family.id] || []).filter(row => row.ok);
    const contexts = new Set(wins.map(row => row.data)).size;
    const variants = new Set(wins.map(row => row.variant)).size;
    const absent = family.concepts.filter(id => !evidence?.[id]?.attempts?.some(row => row.ok));
    const covered = contexts >= 2 && variants >= 2 && !absent.length;
    return {id:family.id, contexts, variants, successes:wins.length, absent,
      covered, ready:covered && wins.length >= 3};
  }

  function checkState(state, record, at, ready) {
    const step = record.step || 0;
    const complete = record.changeAt != null || record.grandfathered || record.masteredAt != null && !state.personal;
    const kind = record.masteredAt == null ? 'transfer' : record.retentionAt == null ? 'retention' : 'change';
    const remaining = record.readyAt == null ? GAP : Math.max(0, GAP - (state.exercises - record.readyCount));
    const dueAt = kind === 'transfer' ? (record.readyAt == null ? null :
      (Math.floor(record.readyAt / DAY) + 1) * DAY) : record.masteredAt + DAY * (kind === 'retention' ? 7 : 30);
    const available = !complete && (step === 1 || (kind === 'transfer' ?
      (record.stage === 4 || ready && record.readyAt != null && (remaining === 0 || at >= dueAt)) : at >= dueAt));
    const label = complete ? 'Complete' : step ? 'Verify the report' :
      kind === 'retention' ? 'Retention check' : kind === 'change' ? 'Changed request' : 'Transfer check';
    return {kind, available, label, step, wait:available || kind !== 'transfer' ? 0 : remaining, dueAt:complete ? null : dueAt};
  }

  function summary(world, circle, at = Date.now()) {
    if (!validCircle(circle)) return null;
    const state = world?.sqlMastery || fresh();
    const record = state.circles[circle] || freshCircle();
    const attempts = record.attempts;
    const recentAttempts = record.recent.length;
    const recentCorrect = sum(record.recent);
    const base = matrix(circle, attempts, recentCorrect, recentAttempts);
    const concepts = learning.regionConcepts(circle);
    const families = familyList().filter(family => family.circle === circle);
    const details = families.map(family => familyStatus(state, family, world?.learning?.evidence));
    const gaps = details.filter(row => !row.ready);
    const missing = [...new Set(gaps.flatMap(gap => {
      const members = families.find(family => family.id === gap.id).concepts;
      const local = members.filter(id => concepts.includes(id));
      const unmet = local.filter(id => gap.absent.includes(id));
      return unmet.length ? unmet : local;
    }))];
    const beginner = circle === 0 ? Object.fromEntries(projectionForms.map(form =>
      [form, state.beginner[form].length])) : null;
    const forms = !beginner || projectionForms.every(form => beginner[form] >= 2);
    const conceptGate = forms && gaps.length === 0 && families.length > 0;
    const minimum = circle ? 12 : 6;
    const proficient = attempts >= minimum && recentCorrect * 100 >= recentAttempts * 80 && forms &&
      details.length > 0 && details.every(row => row.covered);
    const ready = proficient && conceptGate && recentCorrect * 100 >= recentAttempts * 85;
    const mastered = record.masteredAt !== null;
    const check = checkState(state,record,at,ready);
    const earned = Math.max(record.stage || 0, proficient ? 3 : attempts >= (circle ? 6 : 3) ? 2 :
      attempts >= (circle ? 3 : 1) ? 1 : 0);
    const level = mastered ? record.changeAt != null ? 6 : 5 : check.available || ready ? 4 : earned;
    const legacy = record.legacy;
    const workRate = legacy ? matrix(circle,legacy.attempts,sum(legacy.recent),legacy.recent.length).requiredPercent : 100;
    const requiredPercent = mastered ? 0 : Math.min(beforeTransfer(workRate), beforeTransfer(base.requiredPercent));
    const automaticPercent = 100 - requiredPercent;
    const recommendation = {
      help:'Start with the example, then write the missing condition independently.',
      reveal:'Compare the worked answer with your attempt. Change one condition and try a fresh example.',
      error:'Test a boundary case or a missing value before trying the next example.',
      success:'Try the same decision on another reporting table.',
      check:'Practice the missed decision before trying a new check.'
    }[record.support] || 'Choose a topic below to practice independently.';
    return {
      circle, attempts, recentAttempts, recentCorrect, row:base.row, column:base.column,
      recentStreak: recentAttempts - 1 - record.recent.lastIndexOf(0),
      streakCapped: attempts > WINDOW && !record.recent.includes(0),
      accuracy: recentAttempts ? recentCorrect * 100 / recentAttempts : null,
      started: attempts !== 0 || !!legacy, mastered, masteredAt: record.masteredAt, conceptGate,
      conceptCount: concepts.length, readyCount: concepts.length - missing.length, missing, beginner,
      requiredPercent, automaticPercent, bonusPercent: automaticPercent / 5,
      samples: record.samples.map(point => [...point]),
      legacy:!!record.grandfathered, legacyAttempts:legacy?.attempts || 0, legacyRecent:legacy?.recent || [],
      stage:stages[level], allowance:allowances[level], gaps, recommendation, focus:record.focus || missing[0],
      ready, check, earned
    };
  }

  // This view is shared by the Ledger and monastery teachers. Old lesson
  // achievements stay in learning.ready, independently of current practice gaps.
  function studyTopics(world, ids) {
    const wanted = new Set(ids);
    const circles = new Set(learning.CONCEPTS.filter(c => wanted.has(c.id)).map(c => c.circle));
    const gaps = new Set([...circles].flatMap(circle => personal(world,circle)?.missing || []));
    const missing = [...wanted].filter(id => gaps.has(id));
    return {missing, count:wanted.size, covered:wanted.size-missing.length, name:selected(world)?.name || 'Household'};
  }

  function workGrid(progress) {
    const cells = grid(progress.circle);
    // Project the current household award, including permanent and migrated
    // benefits. Other cells show the standard bands for this mastery stage.
    for (const row of cells) for (const cell of row) {
      const current = progress.started && cell.row === progress.row && cell.column === progress.column;
      if (current) {
        const {requiredPercent,automaticPercent,bonusPercent} = progress;
        Object.assign(cell,{requiredPercent,automaticPercent,bonusPercent});
      } else if (!progress.mastered && cell.requiredPercent === 0) {
        cell.requiredPercent = beforeTransfer(cell.requiredPercent);
        cell.automaticPercent = 100 - cell.requiredPercent;
        cell.bonusPercent = cell.automaticPercent / 5;
      }
    }
    return cells;
  }

  function title(world) {
    const records = world?.sqlMastery?.circles || [];
    const firstGap = COUNTS.findIndex((_, circle) => records[circle]?.masteredAt == null);
    const prefix = firstGap === -1 ? 8 : firstGap - 1;
    const count = records.filter(circle => circle.masteredAt !== null).length;
    const earned = records.some(circle => circle.attempts > 0 || circle.legacy || circle.masteredAt != null) ? prefix : -2;
    const index = TITLES.findLastIndex(([requires]) => requires <= earned);
    const [nextThrough, next] = TITLES[index + 1] || [];
    return {current: TITLES[index][1], count, prefix, next, nextThrough};
  }

  function actionRoll(receipt) {
    if (typeof receipt !== 'string' || !receipt) throw new TypeError('SQL action needs a stable receipt.');
    let hash = 2166136261;
    for (let i = 0; i < receipt.length; i++) hash = Math.imul(hash ^ receipt.charCodeAt(i), 16777619);
    hash ^= hash >>> 16;
    hash = Math.imul(hash, 0x85ebca6b);
    hash ^= hash >>> 13;
    return (hash >>> 0) / 4294967296;
  }

  function policy(contract, progress, {armed = false, roll} = {}) {
    const {circle, receipt, kind, component = null, voluntaryOnly = false} = contract;
    const decision = {circle, receipt, kind, component, reason: 'unassessed', required: false, prompt: false,
      bonusPercent: 0, consumesArm: false};
    if (kind === 'unassessed') return decision;
    if (kind !== 'ordinary' || !validCircle(circle)) {
      return {...decision, reason: 'authored', prompt: true, required: true};
    }
    if (progress?.circle !== circle || typeof receipt !== 'string' || !receipt) {
      throw new TypeError('Ordinary SQL needs its tested Circle and a stable action receipt.');
    }
    const rate = voluntaryOnly ? 0 : progress.requiredPercent;
    let required = rate === 100;
    if (rate > 0 && rate < 100) {
      const draw = typeof roll === 'function' ? roll() : roll;
      if (!Number.isFinite(draw) || draw < 0 || draw >= 1) throw new RangeError('A non-endpoint SQL decision needs a draw in [0, 1).');
      required = draw < rate / 100;
    }
    const bonusPercent = component ? progress.bonusPercent : 0;
    const voluntary = armed && bonusPercent > 0;
    const prompt = required || voluntary;
    return {...decision, reason: required ? 'required' : voluntary ? 'voluntary' : 'automatic',
      required, prompt, bonusPercent: prompt ? bonusPercent : 0, consumesArm: voluntary};
  }

  function recordAccepted(world, {task, sql, circle, at, correct}) {
    if (!validCircle(circle) || !validDate(at)) return false;
    const annotation = learning.annotate(task);
    const state = world.sqlMastery ||= fresh();
    const record = state.circles[circle];
    if (!annotation || !validCount(record.attempts + 1)) return false;
    const questions = record.recentFingerprints ||= [];
    if (questions.includes(annotation.fingerprint)) return false;
    questions.push(annotation.fingerprint);
    if (questions.length > 2) questions.shift();
    record.attempts++;
    record.recent.push(correct ? 1 : 0);
    if (record.recent.length > WINDOW) record.recent.shift();
    record.samples.push([record.attempts, sum(record.recent), record.recent.length, 0]);
    if (record.samples.length > SAMPLE_LIMIT) {
      const end = record.samples.length - 1;
      // Preserve the endpoints and award marker. Where possible compact a point
      // whose immediate neighbors tell the same direction of travel.
      let candidate = record.samples.findIndex((point, i, samples) => {
        if (i < 1 || i >= end - WINDOW || point[3]) return false;
        const before = samples[i - 1], after = samples[i + 1];
        const left = point[1] * before[2] - before[1] * point[2];
        const right = after[1] * point[2] - point[1] * after[2];
        return left * right >= 0;
      });
      if (candidate === -1) candidate = record.samples.findIndex((point, i) => i > 0 && !point[3]);
      record.samples.splice(candidate, 1);
    }
    return true;
  }

  function chance(base, bonusPercent, cap) {
    return Math.min(cap, base * (1 + Math.min(20, Math.max(0, bonusPercent)) / 100));
  }

  function quantity(amount, bonusPercent, roll, cap = Infinity) {
    const extra = amount * Math.min(20, Math.max(0, bonusPercent)) / 100;
    return Math.min(cap, amount + Math.floor(extra) + Number(roll < extra % 1));
  }

  function refresh(profile, at) {
    for (const [circle, record] of profile.sqlMastery.circles.entries()) {
      if (record.masteredAt != null || record.stage === 4) continue;
      const progress = summary(profile,circle,at);
      record.stage = progress.earned;
      if (progress.ready && record.readyAt == null) {
        record.readyAt = at;
        record.readyCount = profile.sqlMastery.exercises;
      }
      if (progress.check.available) record.stage = 4;
    }
  }

  function observe(world, {task, sql, circle, at, correct, eligible, assisted, tier, retry,
      targets, demonstrated, diagnosed, evidence}) {
    let masteryRecorded = false, personalRecorded = false, newlyReady = [];
    for (const profile of [world, selected(world)].filter(Boolean)) {
      const state = profile.sqlMastery ||= fresh();
      const record = state.circles[circle];
      if (record) {
        record.support = tier === 3 ? 'reveal' : assisted ? 'help' : correct ? 'success' : 'error';
        record.focus = diagnosed[0] || targets[0];
        if (assisted && !retry) {
          const help = state.help ||= [];
          help.push({circle,at,tier,focus:record.focus});
          if (help.length > 20) help.shift();
        }
      }
      if (retry || !eligible && !evidence) continue;
      // A later attempt might cause an already-due invitation to appear. Keep
      // the invitation even if that answer changes the rolling accuracy.
      refresh(profile, at);
      const counted = eligible && recordAccepted(profile,{task,sql,circle,at,correct});
      if (counted) state.exercises++;
      if (profile === world) masteryRecorded = counted;
      else personalRecorded = counted;
      if (eligible && !counted || !evidence) continue;
      const learned = learning.record(profile.learning ||= learning.fresh(), task, {ok:correct,
        sql,focus:targets,demonstrated,diagnosed});
      if (profile === world) newlyReady = learned;
      const question = learning.annotate(task);
      const data = task.context || question.datasets.join('|') || 'no-table';
      if (!validKey(data) || !validKey(question.variant)) continue;
      const decisions = correct ? demonstrated : diagnosed;
      const projection = learning.projectionForm(sql);
      for (const family of familyList()) {
        if (!family.concepts.some(id => decisions.includes(id))) continue;
        if (family.id === '0a' && projection !== 'named' || family.id === '0b' && projection !== 'all') continue;
        if (['4c','6c'].includes(family.id) && !family.concepts.every(id => targets.includes(id))) continue;
        const rows = state.families[family.id] ||= [];
        if (rows.some(row => row.key === question.fingerprint)) continue;
        rows.push({key:question.fingerprint,data,variant:question.variant,ok:correct});
        if (rows.length > 4) rows.shift();
      }
      if (correct && demonstrated.includes('select')) {
        const form = projection;
        if (form && state.beginner[form].length < 2 && !state.beginner[form].includes(data)) {
          state.beginner[form].push(data);
        }
      }
      refresh(profile, at);
    }
    return {masteryRecorded, personalRecorded, newlyReady};
  }

  // These interpretation and explanation questions are scored independently
  // from executing each SQL submission. All options stay outside task SQL.
  const checks = [
    [['What does a primary key identify?', 'One record', 'Every row with the same description'],
      ['Why list columns explicitly in a recurring export?', 'The report keeps its shape if a column is added', 'It makes duplicate rows impossible']],
    [['What happens to a row when its WHERE condition evaluates to NULL?', 'The row is omitted', 'The row always passes'],
      ['Why end an ORDER BY list with a unique key?', 'It fixes the order among ties', 'It removes ties from the report']],
    [['Does BETWEEN include the upper endpoint?', 'Yes', 'No'],
      ['Why can DISTINCT undercount transactions?', 'Different transactions may have the same displayed values', 'It adds duplicate transactions']],
    [['Does COUNT(amount) include rows where amount is NULL?', 'No', 'Yes'],
      ['Why filter groups with HAVING?', 'HAVING tests the totals after grouping', 'WHERE can only test text']],
    [['How many rows does an inner join return for one invoice with three matching lines?', 'Three', 'One'],
      ['Why total the lines by invoice before joining them to invoice headers?', 'It prevents counting the header once per line', 'It removes all unpaid invoices']],
    [['What does EXISTS test?', 'Whether at least one row qualifies', 'Whether all projected values are non-null'],
      ['Why correlate a subquery?', 'To evaluate a condition for the current outer row', 'To remove all duplicates']],
    [['Which operation keeps duplicates from both inputs?', 'UNION ALL', 'UNION'],
      ['Why check what a missing amount means before replacing it with zero?', 'Missing can mean unknown', 'A missing value always means zero']],
    [['Does a windowed SUM combine each group into one output row?', 'No', 'Yes'],
      ['Why use a ROWS frame for a running total when sort values can tie?', 'To apply the frame one row at a time, even for tied values', 'To force an output sort']],
    [['What does ROLLBACK do in an open transaction?', 'Undoes uncommitted changes', 'Commits the earlier statements'],
      ['Why check rows that an update should have left unchanged?', 'A missing condition can affect unrelated rows', 'A commit verifies the business requirement']]
  ];

  // A partially correct explanation earns one point if both reports and
  // interpretation are correct. Unanswered explanations never pass.
  const partialReasons = [
    'It documents which fields matter', 'It adds another comparison', 'It can reduce the number of rows',
    'It can refer to aggregate functions', 'It changes the level of detail', 'It refers to the outer query',
    'It changes the data shown', 'It affects the rows used by the calculation', 'It provides a second check'
  ];

  function checkTask(world, circle, at = Date.now()) {
    const profile = selected(world) || world;
    const progress = summary(profile,circle,at);
    const check = progress?.check;
    if (!check?.available) return null;
    const record = profile.sqlMastery.circles[circle];
    const tasks = learning.pool(circle, null, true).filter(t => t.transfer && t.r === circle);
    if (tasks.length < 2) return null;
    const round = record.round || 0, step = check.step;
    const task = tasks[(round + step) % tasks.length];
    const [question,right,wrong] = checks[circle][step];
    const flip = actionRoll(task.id + '.' + step) < .5;
    const options = flip ? [wrong,right] : [right,wrong];
    if (step) options.splice(Math.floor(actionRoll('why.' + task.id) * 3),0,partialReasons[circle]);
    const letter = option => 'ABC'[options.indexOf(option)];
    const ask = [task.ask, question, ...options.map(option => letter(option) + ') ' + option),
      'End your SQL with -- choice: followed by the letter of the best answer.'].join('\n');
    const assessment = {kind:check.kind,step,round,learner:profile.name || '',answer:letter(right),
      partial:step ? letter(partialReasons[circle]) : null};
    return {...task,ask,assessment,tip:'',learningPrepared:true};
  }

  function pass(profile, circle, at) {
    const record = profile.sqlMastery.circles[circle];
    if (record.masteredAt !== null) return false;
    record.masteredAt = at;
    const sample = record.samples.at(-1);
    if (sample) sample[3] = 1;
    return true;
  }

  function assess(world, task, {sql, correct, assisted, at}) {
    const current = checkTask(world, task.r, at);
    const profile = selected(world) || world;
    if (!current || current.id !== task.id || JSON.stringify(current.assessment) !== JSON.stringify(task.assessment)) {
      return {checkMessage:'This check has expired. Return to the Ledger.'};
    }
    const {step,kind,answer} = current.assessment;
    const record = profile.sqlMastery.circles[task.r];
    const choice = /--\s*choice\s*:\s*([abc])\s*$/i.exec(sql)?.[1]?.toUpperCase();
    const rationale = choice === answer ? 2 : choice === current.assessment.partial ? 1 : 0;
    const production = step || correct && !assisted ? 2 : 0;
    const interpretation = step ? record.interpretation || 0 : rationale;
    if (!step && production === 2 && interpretation === 2) {
      record.interpretation = interpretation;
      record.step = 1;
      return {checkMessage:'Production and interpretation passed. Return to the Ledger for the independent cross-check.'};
    }
    record.step = 0;
    record.round = (record.round || 0) + (step ? 2 : 1);
    const verification = step && correct && !assisted ? 2 : 0;
    const explanation = step ? rationale : 0;
    const score = interpretation + production + verification + explanation;
    const result = {score,interpretation,production,verification,explanation};
    if (score < 7 || production !== 2 || verification !== 2) {
      record.support = 'check';
      record.focus = task.targetConceptIds?.[0] || task.concepts?.[0];
      const reason = assisted ? 'Use an independent answer' : !correct ? 'Review your SQL' :
        !choice ? 'Include your choice in a final SQL comment' : 'Review the concept question';
      return {result,checkMessage:reason + '. Try a fresh check from the Ledger.'};
    }
    let mastered = false;
    if (kind === 'transfer') {
      mastered = pass(world,task.r,at);
      if (profile !== world) pass(profile,task.r,at);
    } else if (kind === 'retention') record.retentionAt = at;
    else record.changeAt = at;
    return {result,mastered,checkMessage:score + '/8. ' + (kind === 'transfer' ? 'Circle mastered.' :
      kind === 'retention' ? 'Retention check passed.' : 'Changed request passed. Retention verified.')};
  }

  const titleRequirements = TITLES.map(([through, name]) => Object.freeze({through, name}));
  function nextImprovement(world, circle) {
    const progress = summary(world, circle);
    if (!progress || progress.mastered) return null;
    const recent = (world?.sqlMastery?.circles[circle]?.recent || []).slice();
    const cutoff = COUNTS[circle].at(-1) + WINDOW;
    for (let answers = 1; answers <= cutoff; answers++) {
      recent.push(1);
      if (recent.length > WINDOW) recent.shift();
      const required = beforeTransfer(matrix(circle, progress.attempts + answers, sum(recent), recent.length).requiredPercent);
      if (required < progress.requiredPercent) return {answers, automaticPercent: 100 - required};
    }
    return null;
  }
  return Object.freeze({titleRequirements, nextImprovement, chance, quantity, fresh, normalize, matrix, grid, workGrid, studyTopics, summary, title, policy, actionRoll, observe, assess, validCircle, learners, selectLearner, personal, checkTask});
})();

if (typeof module !== 'undefined') module.exports = SqlMastery;
