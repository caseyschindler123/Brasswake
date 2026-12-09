/* Synthetic training cards with ties, blanks and known boundary cases. */
const PracticeBankData = (() => {
  const TODAY = '2026-06-30';
  const CITIES = { Tallyport: 'Coast', Saltmere: 'Coast', Greywater: 'Coast', Emberfall: 'Midlands', Thornwick: 'Midlands', Highmoor: 'North', Frostgate: 'North' };
  const CATS = ['Arms', 'Armor', 'Potions', 'Provisions', 'Reagents', 'Tools'];
  const TIERS = ['Bronze', 'Silver', 'Gold'];
  const SPOTTERS = [3, 4, 5, 6, 7];

  const PARTNERS = [
    [1, 'Partner A', 'Coach', null, '2012-03-14', 9800],
    [2, 'Partner B', 'Coach', 1, '2014-09-01', 6400],
    [3, 'Partner C', 'Spotter', 2, '2016-05-20', 4100],
    [4, 'Partner D', 'Spotter', 2, '2018-02-11', 3900],
    [5, 'Partner E', 'Spotter', 2, '2019-11-04', 3850],
    [6, 'Partner F', 'Spotter', 2, '2022-06-27', 3300],
    [7, 'Partner G', 'Spotter', 2, '2025-08-18', 2900],
    [8, 'Partner H', 'Pupil', 1, '2013-07-30', 5600],
    [9, 'Partner I', 'Pupil', 8, '2024-01-15', 2400],
    [10, 'Partner J', 'Pupil', 1, '2015-04-02', 6100],
    [11, 'Partner K', 'Pupil', 10, '2021-10-12', 2800],
    [12, 'Partner L', 'Pupil', 8, '2017-12-05', 4300]
  ];
  const STATIONS = [
    [1, 'Bench A', 'Dwarrowdeep', 45, 4],
    [2, 'Bench B', 'Dwarrowdeep', 60, 3],
    [3, 'North Looms', 'Sylvanreach', 30, 5],
    [4, 'Stone Loop', 'Sunspire', 21, 4],
    [5, 'High Tower Rack', 'Sunspire', 28, 2],
    [6, 'Long Rail', 'Ashlands', 35, 3],
    [7, 'Lower Bench', 'Coastlands', 7, 5],
    [8, 'North Mills', 'Northmarch', 14, 4]
  ];

  const WEIGHTS = [
    ['Iron Shortsword', 'Arms', 1, 14], ['Steel Longsword', 'Arms', 1, 38], ['Ashwood Longbow', 'Arms', 3, 22], ['Iron Hand Axe', 'Arms', 1, 11],
    ['Bodkin Arrow Sheaf', 'Arms', 3, 4], ['Boar Spear', 'Arms', 1, 16], ['Steel Dagger', 'Arms', 1, 9], ['Dwarven Warhammer', 'Arms', 2, 55],
    ['Leather Jerkin', 'Armor', 6, 18], ['Iron Helm', 'Armor', 1, 21], ['Chain Hauberk', 'Armor', 1, 72], ['Steel Buckler', 'Armor', 1, 26],
    ['Padded Gambeson', 'Armor', 3, 15], ['Iron Greaves', 'Armor', 1, 24], ['Wool Travel Cloak', 'Armor', 3, 8], ['Kite Shield', 'Armor', 6, 31],
    ['Healing Draught', 'Potions', 4, 6], ['Greater Healing Draught', 'Potions', 4, 19], ['Antidote Vial', 'Potions', 4, 7], ['Stamina Tonic', 'Potions', 4, 5],
    ['Night-Eye Elixir', 'Potions', 5, 13], ['Frostward Philter', 'Potions', 5, 17], ['Fever Cordial', 'Potions', 4, 4], ['Sleeping Draught', 'Potions', 5, 9],
    ['Hardtack Crate', 'Provisions', 8, 3], ['Salt Pork Barrel', 'Provisions', 7, 12], ['Dried Apple Sack', 'Provisions', 8, 5], ['Week Rations', 'Provisions', 8, 7],
    ['Ale Keg', 'Provisions', 7, 10], ['Lamp Oil Flask', 'Provisions', 7, 2], ['Smoked Cheese Wheel', 'Provisions', 8, 6], ['Tea Brick', 'Provisions', 8, 4],
    ['Moonpetal Bundle', 'Reagents', 4, 8], ['Sulfur Pouch', 'Reagents', 2, 3], ['Quicksilver Phial', 'Reagents', 2, 27], ['Iron Filings Jar', 'Reagents', 2, 2],
    ['Ghostcap Spores', 'Reagents', 4, 15], ['Amber Resin', 'Reagents', 3, 11], ['Saltpeter Sack', 'Reagents', 2, 6], ['Wyrmscale Dust', 'Reagents', 2, 64],
    ['Iron Crowbar', 'Tools', 1, 5], ['Hemp Rope Coil', 'Tools', 3, 3], ['Tinderbox', 'Tools', 7, 2], ['Steel Lockpicks', 'Tools', 1, 12],
    ['Canvas Tent', 'Tools', 3, 20], ['Iron Lantern', 'Tools', 1, 7], ['Surveyor Chain', 'Tools', 2, 14], ['Whetstone', 'Tools', 2, 1]
  ];
  const UNUSED = [8, 22, 40, 47];
  const RETIRED = [22, 40, 31];
  const COURSES = [
    ['Low Beam', 'Tallyport'], ['Tallyport Lane 2', 'Tallyport'], ['Tallyport Lane 3', 'Tallyport'], ['Tallyport Lane 4', 'Tallyport'],
    ['Tallyport Lane 5', 'Tallyport'], ['Tallyport Lane 6', 'Tallyport'], ['The Saltmere Lane 7', 'Saltmere'], ['Saltmere Lane 8', 'Saltmere'],
    ['Saltmere Lane 9', 'Saltmere'], ['Saltmere Lane 10', 'Saltmere'], ['Saltmere Lane 11', 'Saltmere'], ['Greywater Lane 12', 'Greywater'],
    ['The Greywater Lane 13', 'Greywater'], ['Greywater Lane 14', 'Greywater'], ['Greywater Lane 15', 'Greywater'], ['Greywater Lane 16', 'Greywater'],
    ['Emberfall Lane 17', 'Emberfall'], ['Emberfall Lane 18', 'Emberfall'], ['The Emberfall Lane 19', 'Emberfall'], ['Emberfall Lane 20', 'Emberfall'],
    ['Emberfall Lane 21', 'Emberfall'], ['Emberfall Lane 22', 'Emberfall'], ['Thornwick Lane 23', 'Thornwick'], ['Thornwick Lane 24', 'Thornwick'],
    ['The Thornwick Lane 25', 'Thornwick'], ['Thornwick Lane 26', 'Thornwick'], ['Thornwick Lane 27', 'Thornwick'], ['Highmoor Lane 28', 'Highmoor'],
    ['Highmoor Lane 29', 'Highmoor'], ['Highmoor Lane 30', 'Highmoor'], ['The Highmoor Lane 31', 'Highmoor'], ['Frostgate Lane 32', 'Frostgate'],
    ['Frostgate Lane 33', 'Frostgate'], ['Frostgate Lane 34', 'Frostgate'], ['Frostgate Lane 35', 'Frostgate'], ['Frostgate Lane 36', 'Frostgate']
  ];
  const NO_RUNS = [16, 27, 36];
  const NO_SPOTTER = [6, 16, 24, 33];

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const D0 = Date.UTC(2025, 0, 1) / 864e5;
  const iso = d => new Date(d * 864e5).toISOString().slice(0, 10);
  const dnum = s => Date.parse(s + 'T00:00:00Z') / 864e5;

  function create() {
    const r = rng(20260630), ri = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)];
    const T = { partners: PARTNERS.map(e => e.slice()), stations: STATIONS.map(v => v.slice()), courses: [], weights: [], runs: [], run_steps: [], measurements: [], setups: [], setup_steps: [] };
    const today = dnum(TODAY);

    COURSES.forEach(([name, city], i) => {
      const id = i + 1, tier = TIERS[[0, 0, 0, 1, 1, 1, 1, 2, 2][ri(0, 8)]];
      const limit = (tier === 'Gold' ? ri(12, 24) : tier === 'Silver' ? ri(5, 12) : ri(1, 5)) * 500;
      const joined = NO_RUNS.includes(id) ? iso(today - ri(3, 25)) : iso(dnum('2019-01-01') + ri(0, 2300));
      T.courses.push([id, name, city, CITIES[city], tier, limit, joined, NO_SPOTTER.includes(id) ? null : pick(SPOTTERS.slice(0, 4))]);
    });
    T.courses[1][7] = 7; T.courses[18][7] = 7; T.courses[29][7] = 7;

    const repetitions = []; for (let i = 0; i < WEIGHTS.length; i++) repetitions.push(7 + i * 9 + ri(0, 6));
    for (let i = repetitions.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [repetitions[i], repetitions[j]] = [repetitions[j], repetitions[i]]; }
    const seenPrice = new Set();
    WEIGHTS.forEach(([name, cat, station, base], i) => {
      const id = i + 1, baseWeight = Math.round((base + r() * base * 0.2) * 100) / 100;
      let targetWeight = Math.round(baseWeight * (1.3 + r() * 0.8) * 5) / 5; while (seenPrice.has(targetWeight)) targetWeight = Math.round((targetWeight + 0.2) * 5) / 5; seenPrice.add(targetWeight);
      let reps = repetitions[i]; const targetReps = ri(4, 16) * 10;
      if (id === 18 || id === 35) reps = 0;
      T.weights.push([id, name, cat, baseWeight, targetWeight, reps, targetReps, station, RETIRED.includes(id) ? 1 : 0]);
    });

    const available = T.weights.filter(it => !UNUSED.includes(it[0]));
    const coursesByTier = []; T.courses.forEach(c => { if (NO_RUNS.includes(c[0])) return; const w = c[4] === 'Gold' ? 5 : c[4] === 'Silver' ? 3 : 1; for (let k = 0; k < w + ri(0, 2); k++) coursesByTier.push(c); });
    let runId = 1000, measureId = 5000, sparse = 0; const START_DAY = dnum('2025-08-18'), r2 = rng(4242);
    const span = today - 2 - D0;
    const days = []; for (let k = 0; k < 330; k++) days.push(D0 + 4 + Math.floor(Math.pow(r(), 0.8) * (span - 4))); days.sort((a, b) => a - b);
    days.forEach(d => {
      const c = pick(coursesByTier), id = ++runId, age = today - d;
      let rep = c[7] || pick(SPOTTERS); if (rep === 7 && d < START_DAY) rep = 3;
      let status = age <= 14 ? (r() < 0.85 ? 'Open' : 'Passed') : age <= 32 ? (r() < 0.35 ? 'Open' : 'Passed') : 'Passed';
      if (r() < 0.06) status = 'Cancelled';
      T.runs.push([id, c[0], iso(d), status, rep]);
      const n = ri(1, 5), used = new Set(); let total = 0;
      for (let ln = 1; ln <= n; ln++) {
        let it = pick(available); while (used.has(it[0])) it = pick(available); used.add(it[0]);
        const qty = it[4] > 60 ? ri(1, 6) : it[4] > 20 ? ri(2, 14) : ri(5, 40);
        const slack = c[4] === 'Gold' ? pick([0, 0.05, 0.1, 0.1, 0.15]) : c[4] === 'Silver' ? pick([0, 0, 0.05, 0.1]) : pick([0, 0, 0, 0.05]);
        T.run_steps.push([id, ln, it[0], qty, it[4], slack]);
        total += Math.round(qty * it[4] * (1 - slack) * 100);
      }
      const sparseCourse = c[0] === 2 && d >= START_DAY;
      if (status === 'Passed' && r() >= 0.965) { if (sparse++ % 5 && !sparseCourse) { const measuredDay = d + 1 + Math.floor(r2() * 5), finishDay = measuredDay + 4 + Math.floor(r2() * 40), load = total / 100, settled = measuredDay + 30 < today && finishDay <= today; T.measurements.push([6000 + sparse, id, c[0], iso(measuredDay), iso(measuredDay + 30), load, settled ? load : 0, settled ? iso(finishDay) : null]); } }
      else if (status === 'Passed') {
        const measuredDay = d + ri(1, 5), reviewDay = measuredDay + 30, load = total / 100;
        let settled = null, settledLoad = 0;
        const longSettle = c[0] % 7 === 3;
        if (reviewDay < today) { if (r() < (longSettle ? 0.6 : 0.9)) { settled = measuredDay + (longSettle ? ri(25, 70) : ri(4, 44)); if (settled > today) settled = null; } }
        else if (r() < 0.3) { settled = measuredDay + ri(3, 20); if (settled > today) settled = null; }
        if (settled) settledLoad = load; else if (r() < 0.12) settledLoad = Math.round(load * pick([0.25, 0.5]) * 100) / 100;
        ++measureId; if (!sparseCourse) T.measurements.push([measureId, id, c[0], iso(measuredDay), iso(reviewDay), load, settledLoad, settled ? iso(settled) : null]);
      }
    });

    let setupId = 700;
    for (let k = 0; k < 52; k++) {
      const v = pick(T.stations), d = D0 + ri(0, span - 3), exp = d + v[3];
      let status = 'Open', rec = null;
      if (r() < 0.05) status = 'Cancelled';
      else if (exp < today - 18 || (exp < today && r() < 0.5)) { const late = v[4] >= 5 ? ri(-4, 2) : v[4] >= 4 ? ri(-3, 9) : ri(-2, 24); rec = Math.min(exp + late, today - 1); status = 'Cleared'; }
      const id = ++setupId; T.setups.push([id, v[0], iso(d), iso(exp), rec ? iso(rec) : null, status]);
      const mine = T.weights.filter(it => it[7] === v[0]), n = Math.min(mine.length, ri(2, 4)), used = new Set();
      for (let ln = 1; ln <= n; ln++) { let it = pick(mine); while (used.has(it[0])) it = pick(mine); used.add(it[0]); T.setup_steps.push([id, ln, it[0], ri(2, 20) * 10, it[3]]); }
    }
    T.setups.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[0] - b[0]);
    const remap = {}; T.setups.forEach((p, i) => { remap[p[0]] = 701 + i; p[0] = 701 + i; });
    T.setup_steps.forEach(l => { l[0] = remap[l[0]]; }); T.setup_steps.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return T;
  }
  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PracticeBankData;
