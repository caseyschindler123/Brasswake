/* SQL mastery is a world record. Character progression and graded activity outcomes stay separate. */
const SqlMastery = (() => {
  const learning = typeof Learning === 'undefined' ? require('./learning') : Learning;
  const VERSION = 1;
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
  const freshCircle = () => ({attempts: 0, recent: [], masteredAt: null, samples: []});
  const fresh = () => ({v: VERSION, circles: COUNTS.map(freshCircle), beginner: {named: [], all: []}});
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

  function normalize(value) {
    const state = fresh();
    if (value?.v !== VERSION) return state;
    for (const form of projectionForms) {
      const keys = value.beginner?.[form];
      if (Array.isArray(keys)) state.beginner[form] = [...new Set(keys.slice(0, 20).filter(validKey))].slice(0, 2);
    }
    for (const [circle, clean] of state.circles.entries()) {
      const source = value.circles?.[circle];
      if (!validCount(source?.attempts) || !Array.isArray(source.recent)) continue;
      const recent = source.recent.slice(-WINDOW).filter(bit => bit === 0 || bit === 1);
      if (recent.length !== Math.min(source.attempts, WINDOW)) continue;
      clean.recent = recent;
      clean.attempts = source.attempts;
      if (Array.isArray(source.recentFingerprints)) {
        clean.recentFingerprints = source.recentFingerprints.slice(-2).filter(key =>
          typeof key === 'string' && /^[a-f0-9]{16}$/.test(key));
      }
      if (validDate(source.masteredAt) && source.attempts >= (circle ? COUNTS[circle][4] : 10)) {
        clean.masteredAt = source.masteredAt;
      }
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

  function summary(world, circle) {
    if (!validCircle(circle)) return null;
    const state = world?.sqlMastery;
    const record = state?.circles[circle] || freshCircle();
    const attempts = record.attempts;
    const recentAttempts = record.recent.length;
    const recentCorrect = sum(record.recent);
    const base = matrix(circle, attempts, recentCorrect, recentAttempts);
    const concepts = learning.regionConcepts(circle);
    const missing = concepts.filter(id => !learning.ready(world?.learning, id));
    const beginner = circle === 0 ? Object.fromEntries(projectionForms.map(form =>
      [form, state?.beginner[form].length || 0])) : null;
    const conceptGate = !missing.length && (!beginner || projectionForms.every(form => beginner[form] >= 2));
    const mastered = record.masteredAt !== null;
    const requiredPercent = mastered ? 0 : base.requiredPercent || (conceptGate ? 0 : 20);
    const automaticPercent = 100 - requiredPercent;
    return {
      circle, attempts, recentAttempts, recentCorrect, row: base.row, column: base.column,
      // The bounded history can prove a run of at least WINDOW, never an exact longer run.
      recentStreak: recentAttempts - 1 - record.recent.lastIndexOf(0),
      streakCapped: attempts > WINDOW && !record.recent.includes(0),
      accuracy: recentAttempts ? recentCorrect * 100 / recentAttempts : null,
      started: attempts !== 0, mastered, masteredAt: record.masteredAt, conceptGate,
      conceptCount: concepts.length, readyCount: concepts.length - missing.length, missing, beginner,
      requiredPercent, automaticPercent, bonusPercent: automaticPercent / 5,
      samples: record.samples.map(point => [...point])
    };
  }

  function title(world) {
    const records = world?.sqlMastery?.circles || [];
    const firstGap = COUNTS.findIndex((_, circle) => records[circle]?.masteredAt == null);
    const prefix = firstGap === -1 ? 8 : firstGap - 1;
    const count = records.filter(circle => circle.masteredAt !== null).length;
    const earned = records.some(circle => circle.attempts > 0) ? prefix : -2;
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
    if (circle === 0 && correct) {
      const data = annotation.datasets.join('|');
      const form = learning.projectionForm(sql);
      if (form && validKey(data) && state.beginner[form].length < 2 && !state.beginner[form].includes(data)) {
        state.beginner[form].push(data);
      }
    }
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

  function award(world, circle, at) {
    const progress = summary(world, circle);
    if (!progress || progress.mastered || progress.requiredPercent || !validDate(at)) return false;
    const record = world.sqlMastery.circles[circle];
    record.masteredAt = at;
    const sample = record.samples.at(-1);
    if (sample) sample[3] = 1;
    else if (progress.attempts) record.samples.push([progress.attempts, progress.recentCorrect, progress.recentAttempts, 1]);
    return true;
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
      const required = matrix(circle, progress.attempts + answers, sum(recent), recent.length).requiredPercent ||
        (progress.conceptGate ? 0 : 20);
      if (required < progress.requiredPercent) return {answers, automaticPercent: 100 - required};
    }
    return null;
  }
  return Object.freeze({titleRequirements, nextImprovement, chance, quantity, fresh, normalize, matrix, grid, summary, title, policy, actionRoll, recordAccepted, award, validCircle});
})();

if (typeof module !== 'undefined') module.exports = SqlMastery;
