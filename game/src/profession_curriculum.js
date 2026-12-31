/* ===== PROFESSION CURRICULUM: work orders and disposable SQLite assessments ===== */
const ProfessionCurriculum = (() => {
  const learning = typeof Learning === 'undefined' ? require('./learning.js') : Learning;
  const engine = typeof Engine === 'undefined' ? require('./engine.js') : Engine;

  // Two disposable training patterns per profession give the same concept different data.
  // IDs support historical presentation keys. The rows never come from gameplay state.
  // Two Northline staging feeds. The desk controls who pays for the work.
  // No activity, hero, or inventory value is a query parameter.
  const families = [
    ['outbound','dispatch_staging','dispatch_checks','warehouse','product','packed_units','rejected_units','inspector',
      ['Denver DC','Salem DC','Tacoma DC'],['Desk lamp','Monitor arm','File tray'],'Audit the Northline dispatch feed.'],
    ['inbound','receipt_staging','receipt_checks','receiving_dock','product','received_cases','damaged_cases','receiver',
      ['Dock 1','Dock 2','Dock 3'],['Task chair','Cable tray','Desk mat'],'Review the Northline supplier receipt feed.']
  ];
  const professions = [
    ['farming', 'Farming', ['farming'], 'farmnursery', 'planting and harvest'],
    ['harvesting', 'Foraging', ['harvesting'], 'farmnursery', 'common specimen survey'],
    ['taming', 'Animal taming', ['taming'], 'stallkeep', 'animal tracking and care'],
    ['fishing', 'Fishing', ['fishing'], 'farmmarket', 'casting and landing fish'],
    ['smith', 'Blacksmithing', ['smith'], 'bench', 'forge production'],
    ['alchemy', 'Alchemy', ['alchemy'], 'bench', 'draught preparation'],
    ['carpentry', 'Carpentry', ['carpentry'], 'bench', 'furniture production'],
    ['inscription', 'Inscription', ['inscription'], 'bench', 'inscribing scrolls and wards'],
    ['rogue', 'Rogue trades', ['hiding', 'stealth', 'stealing', 'lockpicking'], 'bench', 'locks and quiet approaches'],
    ['healing', 'Healing and anatomy', ['healing', 'anatomy'], 'healer', 'care and bandage inspection'],
    ['arcane', 'Arcane practice', ['magery', 'eval', 'meditation', 'resisting'], 'specialist', 'spell and ward practice'],
    ['arms', 'Arms', ['swords', 'fencing', 'archery', 'tactics', 'parrying'], 'specialist', 'arms and range practice'],
    ['cartography', 'Cartography', ['cartography'], 'cartographer', 'map and waypoint survey'],
  ].map(([id, label, skills, hostKind, fieldWork]) => ({
    id, label, skills, fieldWork,
    access: { region: 1, hostKind, fallbackHostKind: 'farmnursery', repeatable: true, campaignClear: false, ownership: false },
    datasets: families.map(([key, table, related, group, item, measure, waste, assigned, sites, items, commission], slot) => ({
      key, table, related, group, item, measure, waste, assigned, sites, items, commission, slot
    }))
  }));

  const presentations = [
    {id: 'guided', role: 'guided', independent: false},
    {id: 'practical', role: 'practical', independent: false},
    {id: 'ordinary', role: 'ordinary', independent: true}
  ];
  const variants = [
    {id: 'example', datasetSlot: 0, presentation: 'guided', activity: 'lesson', alternate: false},
    {id: 'work-order', datasetSlot: 1, presentation: 'practical', activity: 'practical-quest', alternate: true},
    {id: 'dispatch', datasetSlot: 0, presentation: 'ordinary', activity: 'commission', alternate: false},
    {id: 'audit', datasetSlot: 0, presentation: 'ordinary', activity: 'commission', alternate: true},
    {id: 'reconcile', datasetSlot: 1, presentation: 'ordinary', activity: 'commission', alternate: false},
    {id: 'review', datasetSlot: 1, presentation: 'ordinary', activity: 'commission', alternate: true}
  ];
  const activities = new Set(['lesson', 'practical-quest', 'commission', 'field', 'plant', 'harvest', 'collect',
    'offer', 'fish', 'craft', 'audit', 'treat', 'spell', 'combat', 'survey']);
  const concepts = learning.CONCEPTS;
  const conceptById = new Map(concepts.map(concept => [concept.id, concept]));
  const professionById = new Map(professions.map(profession => [profession.id, profession]));
  const catalog = () => JSON.parse(JSON.stringify({professions, concepts, presentations, variants}));
  const literal = value => value === null ? 'NULL' : typeof value === 'number' ? String(value) : "'" + value.replace(/'/g, "''") + "'";
  const rowsSql = rows => rows.map(row => '(' + row.map(literal).join(', ') + ')').join(',\n');
  const insertRows = (table, rows) => `INSERT INTO ${table} VALUES\n${rowsSql(rows)};`;
  function hash(value) {
    let h = 2166136261;
    for (const letter of String(value)) h = Math.imul(h ^ letter.charCodeAt(0), 16777619);
    return h >>> 0;
  }

  function fixture(binding, variant, seed, challenge) {
    const {key, table, related, group, item, measure, waste, assigned, sites, items, slot} = binding;
    const roll = hash([key, variant.id, seed].join(':'));
    const shift = 7 + roll % 9;
    const start = 31 + roll % 41 + variants.indexOf(variant) * 50;
    const codes = slot ? ['A7', 'A71', 'BA7', 'B8', 'B80', 'C3', 'C30', 'Z9', 'R7'] :
      ['B4', 'B44', 'AB4', 'A5', 'A50', 'C6', 'C60', 'Z1', 'R4'];
    const archive = table + '_archive';
    const intake = table + '_intake';
    const report = table + '_live_report';
    const lookup = table + '_lookup';
    const ids = Array.from({length: 9}, (_, i) => start + i);
    const amounts = (challenge ? [6, 8, 2, 8, 2, 11 + slot, 7 + slot, 6, 4] : [5, 8, 3, 8, 3, 10 + slot, 7 + slot, 5, 3]).map(value => value + shift);
    const grades = challenge ? ['standard', 'fine', 'salvage', 'fine', 'fine', 'salvage', 'standard', 'fine', 'salvage'] : ['fine', 'standard', 'salvage', 'fine', 'fine', 'salvage', 'standard', 'fine', 'salvage'];
    const groups = [0, 1, 0, 0, 1, 2, 2, 0, 1];
    const materials = challenge ? [0, 1, 1, 0, 2, 2, 2, 1, 1] : [0, 1, 2, 0, 0, 2, 2, 1, 1];
    const assignments = challenge ? ['Ash', '', '0', 'Rook', null, 'Fen', null, 'Moss', 'Ives'] : [null, '', '0', 'Rook', null, 'Fen', 'Ash', 'Moss', 'Ives'];
    const parents = challenge ? [null, null, 0, 2, 1, null, 5, 0, 6] : [null, null, 0, 1, 1, null, 5, 0, 4];
    const planned = [3, 0, null, 6, 2, 3, 4, 5, 9];
    const losses = [1, 1, 0, 2, 1, 1, 3, 2, 1];
    const schedules = challenge ? ['01-29', '02-01', '02-02', '02-02', '02-03', '02-05', '02-07', '02-07', '02-10'] : ['01-29', '01-31', '02-01', '02-01', '02-03', '02-05', '02-07', '02-07', '02-10'];
    const checks = challenge ? ['02-01', '02-03', '02-03', '02-04', null, '02-07', '02-09', '02-08', '02-12'] : ['02-01', null, '02-03', '02-04', null, '02-07', '02-09', '02-08', '02-12'];
    const mainRows = ids.map((id, i) => [
      id, sites[groups[i]], items[materials[i]], amounts[i], losses[i], planned[i], grades[i], codes[challenge && i === 0 ? 2 : challenge && i === 2 ? 0 : i],
      '  ' + codes[challenge && i === 0 ? 2 : challenge && i === 2 ? 0 : i].toLowerCase() + '  ', assignments[i], '2026-' + schedules[i],
      checks[i] && '2026-' + checks[i], parents[i] === null ? null : ids[parents[i]]
    ]);
    const confirmationRows = [
      [start + 20, ids[0], 3 + shift, '2026-02-03'], [start + 21, ids[0], 5 + shift, '2026-02-04'],
      [start + 22, ids[1], 1, '2026-02-05'], [start + 23, ids[3], 4 + shift, '2026-02-06'],
      [start + 24, ids[challenge ? 6 : 5], 7 + shift + slot, '2026-02-08'], [start + 25, ids[3], 1, '2026-02-08']
    ];
    const historyRows = [[sites[0], items[0]], [sites[2], items[2]], [sites[2], items[1]], [sites[2], items[1]]];
    const columns = ['id', group, item, measure, waste, 'planned', 'grade', 'code', 'raw_code', assigned, 'opened_on', 'inspected_on', 'parent_id'];
    const schema = `CREATE TABLE ${table} (
  id INTEGER PRIMARY KEY, ${group} TEXT NOT NULL, ${item} TEXT NOT NULL,
  ${measure} INTEGER NOT NULL CHECK (${measure} >= 0), ${waste} INTEGER NOT NULL,
  planned INTEGER, grade TEXT NOT NULL, code TEXT NOT NULL UNIQUE, raw_code TEXT NOT NULL,
  ${assigned} TEXT, opened_on TEXT NOT NULL, inspected_on TEXT,
  parent_id INTEGER REFERENCES ${table}(id)
);
CREATE TABLE ${related} (
  id INTEGER PRIMARY KEY, pattern_id INTEGER NOT NULL REFERENCES ${table}(id),
  confirmed INTEGER NOT NULL, recorded_on TEXT NOT NULL
);
CREATE TABLE ${archive} (${group} TEXT NOT NULL, ${item} TEXT NOT NULL);`;
    const data = [
      insertRows(table, mainRows), insertRows(related, confirmationRows), insertRows(archive, historyRows)
    ].join('\n');
    return {
      ...binding, table, archive, intake, report, lookup, ids, amounts, codes, shift, start,
      setup: schema + '\n' + data,
      columns: {[table]: columns, [related]: ['id', 'pattern_id', 'confirmed', 'recorded_on'], [archive]: [group, item]},
      lowDate: '2026-02-01', highDate: variant.alternate ? '2026-02-07' : '2026-02-05',
      limit: variant.alternate ? 3 : 2,
      threshold: (variant.alternate ? 5 : 7) + shift,
      top: 8 + shift, mid: 5 + shift,
      groupFloor: variant.alternate ? 21 + 4 * shift : 14 + 3 * shift,
      alternate: variant.alternate
    };
  }

  const read = (ask, ret, sql, alternative, options = {}) => ({ask, ret, sql, alternative, ...options});
  function readGoal(id, f) {
    const {table: t, related: s, archive, group: g, item: i, measure: m, waste: w, assigned: a} = f;
    const {threshold: q, top, mid, limit, groupFloor, lowDate, highDate, alternate, codes} = f;
    const sortId = alternate ? 'DESC' : 'ASC';
    const sortWords = alternate ? 'highest' : 'lowest';
    const ordered = [0, 1], descending = alternate ? 'ASC' : 'DESC';
    const reportPair = alternate ? `${g}, ${i}` : `${i}, ${g}`;
    const count = `COUNT(inspected_on) AS inspected, COUNT(*) AS total`;
    const gradeA = alternate ? 'standard' : 'fine', gradeB = 'salvage';
    const dateFrom = literal(lowDate), dateTo = literal(highDate);
    const prefix = codes[0], quality = `${m} >= ${q}`;
    const windowOrder = 'ORDER BY opened_on, id';
    const clusterOrder = `PARTITION BY ${g} ${windowOrder}`;
    const groupMeasure = `SELECT ${g}, SUM(${m}) AS total FROM ${t} GROUP BY ${g}`;
    const site = literal(f.sites[alternate ? 1 : 0]);
    const goals = {
      select: () => read(`List ${reportPair} for every row in ${t}, in that column order.`, reportPair,
        `SELECT ${reportPair} FROM ${t}`, `SELECT ${reportPair} FROM (SELECT * FROM ${t})`),
      sort: () => read(`List id and ${m} from ${t}. Sort by ${m} from highest to lowest. For ties, put the ${sortWords} id first.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} ORDER BY ${m} DESC, id ${sortId}`,
        `SELECT id, ${m} FROM ${t} ORDER BY 2 DESC, 1 ${sortId}`, {order: ordered}),
      limit: () => read(`Find the ${limit} rows in ${t} with the highest ${m}. Show id and ${m}, highest amount first. For ties, put the ${sortWords} id first.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} ORDER BY ${m} DESC, id ${sortId} LIMIT ${limit}`,
        `SELECT id, ${m} FROM (SELECT id, ${m}, ROW_NUMBER() OVER (ORDER BY ${m} DESC, id ${sortId}) AS position FROM ${t}) WHERE position <= ${limit} ORDER BY position`, {order: ordered}),
      distinct: () => read(`List each combination of ${g} and ${i} in ${t} once, in that column order.`, `${g}, ${i}`,
        `SELECT DISTINCT ${g}, ${i} FROM ${t}`, `SELECT ${g}, ${i} FROM ${t} GROUP BY ${g}, ${i}`),
      arithmetic: () => read(`For each row in ${t}, show id and the usable amount (${m} minus ${w}).`, 'id, usable',
        `SELECT id, ${m} - ${w} AS usable FROM ${t}`, `SELECT id, ${m} + (-${w}) AS usable FROM ${t}`),
      alias: () => read(`For each row in ${t}, show id and ${m} minus ${w}. Name the second column ${alternate ? 'net' : 'usable'}.`,
        `id, ${alternate ? 'net' : 'usable'}`, `SELECT id, ${m} - ${w} AS ${alternate ? 'net' : 'usable'} FROM ${t}`,
        `SELECT id, (${m} - ${w}) "${alternate ? 'net' : 'usable'}" FROM ${t}`, {checkColumns: true}),
      filter: () => read(`List id and ${m} from ${t} where ${m} is at least ${q}.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} WHERE ${quality}`, `SELECT id, ${m} FROM ${t} WHERE ${q} <= ${m}`),
      boolean: () => read(`List the IDs in ${t} where ${m} is at least ${q} and either grade is ‘${gradeA}’ or ${g} is ‘${f.sites[alternate ? 1 : 0]}’.`, 'id',
        `SELECT id FROM ${t} WHERE ${quality} AND (grade = ${literal(gradeA)} OR ${g} = ${site})`,
        `SELECT id FROM ${t} WHERE ${quality} AND grade = ${literal(gradeA)} UNION SELECT id FROM ${t} WHERE ${quality} AND ${g} = ${site}`),
      in: () => read(`List id and grade from ${t} for rows with a grade of ‘${gradeA}’ or ‘${gradeB}’.`, 'id, grade',
        `SELECT id, grade FROM ${t} WHERE grade IN (${literal(gradeA)}, ${literal(gradeB)})`,
        `SELECT id, grade FROM ${t} WHERE grade = ${literal(gradeA)} OR grade = ${literal(gradeB)}`),
      between: () => read(`List id and opened_on from ${t} for entries opened from ${lowDate} through ${highDate}, inclusive.`, 'id, opened_on',
        `SELECT id, opened_on FROM ${t} WHERE opened_on BETWEEN ${dateFrom} AND ${dateTo}`,
        `SELECT id, opened_on FROM ${t} WHERE opened_on >= ${dateFrom} AND opened_on <= ${dateTo}`),
      like: () => read(`List id and code from ${t} for codes that start with ‘${prefix}’. Include exact matches.`, 'id, code',
        `SELECT id, code FROM ${t} WHERE code LIKE '${prefix}%'`, `SELECT id, code FROM ${t} WHERE SUBSTR(code, 1, 2) = '${prefix}'`),
      null: () => read(`List the IDs in ${t} where ${a} is missing. Exclude empty strings and the text ‘0’.`, 'id',
        `SELECT id FROM ${t} WHERE ${a} IS NULL`, `SELECT id FROM ${t} WHERE TYPEOF(${a}) = 'null'`),
      agg: () => read(`Return two counts from ${t} in one row. Count entries with an inspection date first, then all entries.`, 'inspected, total',
        `SELECT ${count} FROM ${t}`, `SELECT SUM(inspected_on IS NOT NULL) AS inspected, SUM(1) AS total FROM ${t}`),
      group: () => read(`For each ${g} in ${t}, show ${g} and the total ${m}.`, `${g}, total`, groupMeasure,
        `SELECT DISTINCT ${g}, SUM(${m}) OVER (PARTITION BY ${g}) AS total FROM ${t}`),
      having: () => read(`For each ${g} in ${t}, show ${g} and the total ${m}. Include only totals of at least ${groupFloor}.`,
        `${g}, total`, `${groupMeasure} HAVING SUM(${m}) >= ${groupFloor}`,
        `SELECT ${g}, total FROM (${groupMeasure}) WHERE total >= ${groupFloor}`),
      join: () => read(`Match each ID in ${t} to the pattern_id in ${s}. For each match, list the entry ID, confirmation ID and confirmed amount.`,
        'entry_id, confirmation_id, confirmed', `SELECT o.id AS entry_id, d.id AS confirmation_id, d.confirmed FROM ${t} o JOIN ${s} d ON d.pattern_id = o.id`,
        `SELECT o.id, d.id, d.confirmed FROM ${t} o, ${s} d WHERE d.pattern_id = o.id`),
      outer: () => read(`List the IDs in ${t} that have no matching pattern_id in ${s}.`, 'id',
        `SELECT o.id FROM ${t} o LEFT JOIN ${s} d ON d.pattern_id = o.id WHERE d.id IS NULL`,
        `SELECT o.id FROM ${t} o WHERE NOT EXISTS (SELECT 1 FROM ${s} d WHERE d.pattern_id = o.id)`),
      self: () => read(`For each follow-up in ${t} with a parent, show the follow-up ID and its parent’s code. Match parent_id to id.`,
        'follow_up, parent_code', `SELECT child.id AS follow_up, parent.code AS parent_code FROM ${t} child JOIN ${t} parent ON parent.id = child.parent_id`,
        `SELECT child.id, (SELECT parent.code FROM ${t} parent WHERE parent.id = child.parent_id) FROM ${t} child WHERE child.parent_id IS NOT NULL`),
      'relation-alias': () => read(`Match each ID in ${t} to the pattern_id in ${s}. Show the entry ID, confirmation ID and ${i} from the entry. Give each table a short name and use it to identify each ID.`,
        `entry_id, confirmation_id, ${i}`, `SELECT o.id AS entry_id, d.id AS confirmation_id, o.${i} FROM ${t} AS o JOIN ${s} AS d ON d.pattern_id = o.id`,
        `SELECT ${t}.id AS entry_id, ${s}.id AS confirmation_id, ${t}.${i} FROM ${t} JOIN ${s} ON ${s}.pattern_id = ${t}.id`),
      case: () => read(`For each row in ${t}, show id and a priority based on ${m}. Use ‘urgent’ for ${top} or more, ‘next’ for at least ${mid} but less than ${top}, and ‘hold’ otherwise.`, 'id, priority',
        `SELECT id, CASE WHEN ${m} >= ${top} THEN 'urgent' WHEN ${m} >= ${mid} THEN 'next' ELSE 'hold' END AS priority FROM ${t}`,
        `SELECT id, IIF(${m} >= ${top}, 'urgent', IIF(${m} >= ${mid}, 'next', 'hold')) AS priority FROM ${t}`),
      coalesce: () => read(`List id and ${a} from ${t}. Replace missing values with ‘Unassigned’. Keep empty strings and the text ‘0’ unchanged.`, `id, ${a}`,
        `SELECT id, COALESCE(${a}, 'Unassigned') AS ${a} FROM ${t}`,
        `SELECT id, CASE WHEN ${a} IS NULL THEN 'Unassigned' ELSE ${a} END AS ${a} FROM ${t}`, {exactValues: true}),
      text: () => read(`List id and raw_code from ${t}. Trim spaces from both ends of each code and convert it to uppercase.`, 'id, clean_code',
        `SELECT id, UPPER(TRIM(raw_code)) AS clean_code FROM ${t}`,
        `SELECT id, UPPER(LTRIM(RTRIM(raw_code))) AS clean_code FROM ${t}`),
      rounding: () => read(`For each row in ${t}, show id and ${m} divided by 7. Round the result to ${alternate ? 'two decimal places' : 'one decimal place'}.`, 'id, quotient',
        `SELECT id, ROUND(${m} / 7.0, ${alternate ? 2 : 1}) AS quotient FROM ${t}`,
        `SELECT id, ROUND(CAST(${m} AS REAL) / 7, ${alternate ? 2 : 1}) AS quotient FROM ${t}`, {exactValues: true}),
      'safe-math': () => read(`For each row in ${t}, show id and the decimal ratio of ${m} to planned. Leave the ratio missing if planned is zero or missing.`, 'id, ratio',
        `SELECT id, 1.0 * ${m} / NULLIF(planned, 0) AS ratio FROM ${t}`,
        `SELECT id, (CASE WHEN planned IS NULL OR planned = 0 THEN NULL ELSE 1.0 * ${m} / planned END) AS ratio FROM ${t}`),
      date: () => read(`For each row in ${t}, show id and the number of days from opened_on to inspected_on. Leave the day count missing for entries with no inspection date.`, 'id, days',
        `SELECT id, JULIANDAY(inspected_on) - JULIANDAY(opened_on) AS days FROM ${t}`,
        `SELECT id, (UNIXEPOCH(inspected_on) - UNIXEPOCH(opened_on)) / 86400 AS days FROM ${t}`),
      sub: () => read(`List id and ${m} from ${t} for rows where ${m} exceeds the overall average.`, `id, ${m}`,
        `SELECT id, ${m} FROM ${t} WHERE ${m} > (SELECT AVG(${m}) FROM ${t})`,
        `SELECT id, ${m} FROM ${t} JOIN (SELECT AVG(${m}) AS average FROM ${t}) ON ${m} > average`),
      exists: () => read(`List each ID in ${t} once if a matching pattern_id in ${s} has a confirmed value of at least 3.`, 'id',
        `SELECT o.id FROM ${t} o WHERE EXISTS (SELECT 1 FROM ${s} d WHERE d.pattern_id = o.id AND d.confirmed >= 3)`,
        `SELECT DISTINCT o.id FROM ${t} o JOIN ${s} d ON d.pattern_id = o.id WHERE d.confirmed >= 3`),
      correlated: () => read(`List id and ${m} from ${t} for entries where ${m} exceeds the average for their ${g}.`, `id, ${m}`,
        `SELECT o.id, o.${m} FROM ${t} o WHERE o.${m} > (SELECT AVG(n.${m}) FROM ${t} n WHERE n.${g} = o.${g})`,
        `WITH means AS (SELECT ${g}, AVG(${m}) AS average FROM ${t} GROUP BY ${g}) SELECT o.id, o.${m} FROM ${t} o JOIN means USING (${g}) WHERE o.${m} > means.average`),
      derived: () => read(`Total ${m} by ${g} in ${t}. Return one number, the average of those totals.`, 'mean_total',
        `SELECT AVG(total) AS mean_total FROM (${groupMeasure})`,
        `WITH totals AS (${groupMeasure}) SELECT AVG(total) AS mean_total FROM totals`),
      cte: () => read(`For each ${g} in ${t}, show ${g} and the total usable amount. Calculate the usable amount per row as ${m} minus ${w}.`, `${g}, usable_total`,
        `WITH usable AS (SELECT ${g}, ${m} - ${w} AS amount FROM ${t}) SELECT ${g}, SUM(amount) AS usable_total FROM usable GROUP BY ${g}`,
        `SELECT ${g}, SUM(${m} - ${w}) AS usable_total FROM ${t} GROUP BY ${g}`),
      window: () => read(`List id and the running total of ${m} in ${t}. Include the current row and calculate totals in ascending order of opened_on, then id.`, 'id, running_total',
        `SELECT id, SUM(${m}) OVER (${windowOrder} ROWS UNBOUNDED PRECEDING) AS running_total FROM ${t} ${windowOrder}`,
        `SELECT a.id, (SELECT SUM(b.${m}) FROM ${t} b WHERE (b.opened_on, b.id) <= (a.opened_on, a.id)) FROM ${t} a ${windowOrder}`, {order: [0]}),
      rank: () => read(`For each row in ${t}, show id and the rank of ${m} within its ${g}. Rank the ${alternate ? 'smallest' : 'largest'} amount first. Give ties the same rank and leave gaps after ties.`, 'id, rank',
        `SELECT id, RANK() OVER (PARTITION BY ${g} ORDER BY ${m} ${descending}) AS rank FROM ${t}`,
        `SELECT a.id, 1 + (SELECT COUNT(*) FROM ${t} b WHERE b.${g} = a.${g} AND b.${m} ${alternate ? '<' : '>'} a.${m}) AS rank FROM ${t} a`),
      partition: () => read(`List id and the running total of ${m} in ${t} for each ${g}. Restart at each ${g} and include the current row. Calculate totals in ascending order of opened_on, then id.`, 'id, running_total',
        `SELECT id, SUM(${m}) OVER (${clusterOrder} ROWS UNBOUNDED PRECEDING) AS running_total FROM ${t}`,
        `SELECT a.id, (SELECT SUM(b.${m}) FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) <= (a.opened_on, a.id)) FROM ${t} a`),
      frame: () => read(`For each row in ${t}, show id and the average ${m} across that row and up to ${alternate ? 'two preceding rows' : 'one preceding row'} in the same ${g}. Use ascending order of opened_on, then id.`, 'id, trailing_average',
        `SELECT id, AVG(${m}) OVER (${clusterOrder} ROWS BETWEEN ${alternate ? 2 : 1} PRECEDING AND CURRENT ROW) AS trailing_average FROM ${t}`,
        `SELECT a.id, (SELECT AVG(v) FROM (SELECT b.${m} AS v FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) <= (a.opened_on, a.id) ORDER BY b.opened_on DESC, b.id DESC LIMIT ${alternate ? 3 : 2})) FROM ${t} a`),
      lag: () => read(`For each row in ${t}, show id and the change in ${m} since the previous row for that ${g}. Use ascending order of opened_on, then id. Leave the first change in each group missing.`, 'id, change',
        `SELECT id, ${m} - LAG(${m}) OVER (${clusterOrder}) AS change FROM ${t}`,
        `SELECT a.id, a.${m} - (SELECT b.${m} FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) < (a.opened_on, a.id) ORDER BY b.opened_on DESC, b.id DESC LIMIT 1) FROM ${t} a`),
      union: () => read(`List each combination of ${g} and ${i} that appears in ${t} or ${archive}. Include each pair only once.`, `${g}, ${i}`,
        `SELECT ${g}, ${i} FROM ${t} UNION SELECT ${g}, ${i} FROM ${archive}`,
        `SELECT DISTINCT ${g}, ${i} FROM (SELECT ${g}, ${i} FROM ${t} UNION ALL SELECT ${g}, ${i} FROM ${archive})`)
    };
    return goals[id]?.();
  }
  function writeGoal(id, f) {
    const {table: t, related: s, group: g, item: i, measure: m, assigned: a, archive, intake, report, lookup} = f;
    const {ids, start, alternate, codes, shift, sites, items} = f;
    const targetId = ids[alternate ? 4 : 7], targetCode = codes[alternate ? 4 : 7];
    const date = alternate ? '2026-02-08' : '2026-02-06';
    const lookupColumns = alternate ? `${g}, ${m} DESC` : `${i}, opened_on DESC`;
    const newId = start + 26;
    const allowedChanges = alternate ? [ids[0], ids[3]] : [ids[5], ids[6]];
    const rollbackChanges = alternate ? [ids[5], ids[6]] : [ids[0], ids[3]];
    const increase = alternate ? 3 : 2;
    const commitWhere = `id IN (${allowedChanges.join(', ')})`;
    const rollbackWhere = `id IN (${rollbackChanges.join(', ')})`;
    const change = (amount, where) => `UPDATE ${t} SET ${m} = ${m} + ${amount} WHERE ${where};`;
    const schemaCheck = name => `SELECT cid, name, type, "notnull", dflt_value, pk FROM pragma_table_info('${name}') ORDER BY cid`;
    const limit = 2 + shift;
    const intakeFields = `id INTEGER PRIMARY KEY, code TEXT NOT NULL, ${m} INTEGER NOT NULL`;
    const rules = `CREATE TABLE ${intake} (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, ${m} INTEGER NOT NULL CHECK (TYPEOF(${m}) = 'integer' AND ${m} > 0));`;
    const constraintRows = [
      {sql: `INSERT INTO ${intake} VALUES (${newId}, 'REGISTERED', ${limit})`, accepted: true},
      {sql: `INSERT INTO ${intake} VALUES (${newId}, 'OTHER', ${limit})`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 1}, 'REGISTERED', ${limit})`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 2}, 'EMPTY', 0)`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 3}, 'CREDIT', -1)`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 4}, NULL, ${limit})`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 5}, 'NO-AMOUNT', NULL)`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 6}, 'FRACTION', 1.5)`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 7}, 'TEXTUAL', 'many')`, accepted: false},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 8}, 'MINIMUM', 1)`, accepted: true},
      {sql: `INSERT INTO ${intake} VALUES (${newId + 9}, 'RUSH', ${limit * 8})`, accepted: true},
      {sql: `INSERT INTO ${intake} DEFAULT VALUES`, accepted: false}
    ];
    const goals = {
      insert: () => ({
        ask: `Add one confirmation to ${s} with id ${newId}, pattern_id ${targetId}, confirmed ${limit} and recorded_on ${date}.`,
        ret: 'id, pattern_id, confirmed, recorded_on',
        sql: `INSERT INTO ${s} (id, pattern_id, confirmed, recorded_on) VALUES (${newId}, ${targetId}, ${limit}, '${date}');`,
        alternative: `INSERT INTO ${s} (recorded_on, confirmed, pattern_id, id) SELECT '${date}', ${limit}, id, ${newId} FROM ${t} WHERE code = '${targetCode}';`,
        check: `SELECT * FROM ${s} ORDER BY id`, writable: [s]
      }),
      update: () => ({
        ask: `In ${t}, set ${a} to ‘Rowan’ wherever grade is ‘${alternate ? 'salvage' : 'fine'}’ and ${m} is at least ${f.threshold}.`,
        ret: `id, ${a}`,
        sql: `UPDATE ${t} SET ${a} = 'Rowan' WHERE grade = '${alternate ? 'salvage' : 'fine'}' AND ${m} >= ${f.threshold};`,
        alternative: `UPDATE ${t} SET ${a} = 'Rowan' WHERE id IN (SELECT id FROM ${t} WHERE grade = '${alternate ? 'salvage' : 'fine'}' AND ${f.threshold} <= ${m});`,
        check: `SELECT id, ${a} FROM ${t} ORDER BY id`, writable: [t]
      }),
      delete: () => ({
        ask: `Delete confirmations from ${s} where recorded_on is earlier than ${date}. Keep confirmations dated ${date}.`,
        ret: 'id, pattern_id, recorded_on',
        sql: `DELETE FROM ${s} WHERE recorded_on < '${date}';`,
        alternative: `DELETE FROM ${s} WHERE NOT recorded_on >= '${date}';`,
        check: `SELECT id, pattern_id, recorded_on FROM ${s} ORDER BY id`, writable: [s]
      }),
      create: () => ({
        ask: `Create an empty table named ${intake}. Make id the first column and the integer primary key. Then add two required columns, code for text and ${m} for integers.`,
        ret: 'column name, type, required, primary key',
        sql: `CREATE TABLE ${intake} (${intakeFields});`,
        alternative: `CREATE TABLE ${intake} (id INTEGER, code TEXT NOT NULL, ${m} INTEGER NOT NULL, PRIMARY KEY (id));`,
        check: schemaCheck(intake), writable: [intake], objectType: 'table'
      }),
      constraints: () => ({
        ask: `Create an empty table named ${intake}. Make id the first column and the integer primary key. Then add two required columns, code for unique text and ${m} for positive integers.`,
        ret: 'column name, type, required, primary key',
        sql: rules,
        alternative: `CREATE TABLE ${intake} (${intakeFields}, UNIQUE (code), CHECK (${m} >= 1)) STRICT;`,
        check: schemaCheck(intake), writable: [intake], objectType: 'table', constraintRows
      }),
      view: () => ({
        ask: `Create a view named ${report} that returns id, ${g} and ${m} from ${t}, in that order, where ${m} is at least ${f.threshold}.`,
        ret: `id, ${g}, ${m}`,
        sql: `CREATE VIEW ${report} AS SELECT id, ${g}, ${m} FROM ${t} WHERE ${m} >= ${f.threshold};`,
        alternative: `CREATE VIEW ${report} (id, ${g}, ${m}) AS SELECT id, ${g}, ${m} FROM ${t} WHERE ${f.threshold} <= ${m};`,
        check: `SELECT * FROM ${report} ORDER BY id`, checkColumns: true, writable: [], objectType: 'view',
        changeViewSource: `UPDATE ${t} SET ${m} = CASE id WHEN ${ids[0]} THEN ${f.threshold - 1} ELSE ${f.threshold + 4} END WHERE id IN (${ids[0]}, ${ids[2]});`
      }),
      index: () => ({
        ask: `Create a non-unique index named ${lookup} on ${t}. Index ${lookupColumns.split(',')[0]} in ascending order, then ${alternate ? m : 'opened_on'} in descending order.`,
        ret: 'sequence, column, descending, collation',
        sql: `CREATE INDEX ${lookup} ON ${t} (${lookupColumns});`,
        alternative: `CREATE INDEX "${lookup}" ON "${t}" (${lookupColumns.replace(',', ' ASC,')});`,
        check: `SELECT seqno, name, "desc", coll FROM pragma_index_xinfo('${lookup}') WHERE key = 1 ORDER BY seqno`, writable: [], objectType: 'index',
        additionalCheck: `SELECT "unique", partial FROM pragma_index_list('${t}') WHERE name = '${lookup}'`
      }),
      transaction: () => ({
        ask: `In ${t}, add ${increase} to ${m} for IDs ${allowedChanges.join(' and ')} in one transaction and commit it. In a second transaction, add ${increase * 2} to ${m} for IDs ${rollbackChanges.join(' and ')} and roll it back.`,
        ret: `id, ${m}`,
        sql: `BEGIN;\n${change(increase, commitWhere)}\nCOMMIT;\nBEGIN;\n${change(increase * 2, rollbackWhere)}\nROLLBACK;`,
        alternative: `BEGIN TRANSACTION;\n${allowedChanges.map(id => change(increase, 'id = ' + id)).join('\n')}\nEND;\nBEGIN IMMEDIATE;\n${rollbackChanges.map(id => change(increase * 2, 'id = ' + id)).join('\n')}\nROLLBACK TRANSACTION;`,
        check: `SELECT id, ${m} FROM ${t} ORDER BY id`, writable: [t],
        transaction: { trial: change(increase * 2, rollbackWhere) }
      })
    };
    return goals[id]?.();
  }

  function buildTask({conceptId, profession, activity, presentation = 'ordinary', variantId, datasetKey, seed = 0} = {}) {
    const concept = conceptById.get(conceptId), binding = professionById.get(profession);
    if (!concept || !binding) return null;
    const role = presentations.find(entry => entry.id === presentation);
    if (!role) return null;
    const offered = variants.filter(entry => entry.presentation === presentation &&
      (!datasetKey || binding.datasets[entry.datasetSlot].key === datasetKey));
    const variant = variantId ? offered.find(entry => entry.id === variantId) : offered[hash(seed) % offered.length];
    if (!variant || activity && !activities.has(activity) && !binding.skills.includes(activity)) return null;
    const dataset = binding.datasets[variant.datasetSlot];
    const data = fixture(dataset, variant, seed, false);
    const proof = fixture(dataset, variant, seed, true);
    const objective = readGoal(conceptId, data) || writeGoal(conceptId, data);
    const proofGoal = readGoal(conceptId, proof) || writeGoal(conceptId, proof);
    const writing = !!objective.check;
    const methodRequired = !role.independent;
    const lesson = presentation === 'guided' ? {
      title: concept.title, body: concept.body, code: objective.sql, example: objective.ask, prerequisites: concept.prerequisites.slice()
    } : null;
    const id = [profession, conceptId, variant.id, dataset.key, hash(seed).toString(36)].join('.');
    const sourceActivity = activity || variant.activity;

    return {
      curriculum: true, id, presentationId: id, kind: writing ? 'dml' : 'read', r: concept.circle || 1,
      circle: concept.circle || 1, masteryCircle: concept.circle, conceptId, targetConceptIds: [conceptId],
      family: conceptId, title: concept.title, ask: objective.ask,
      objective: {id: `${profession}.${conceptId}.${variant.id}`, text: objective.ask, deliverable: objective.ret, work: dataset.commission},
      ret: objective.ret, tip: methodRequired ? concept.body : '', sql: objective.sql, order: objective.order || null,
      expectedResult: {sql: objective.check || objective.sql, columns: objective.ret.split(', '), columnMetadata: !!objective.checkColumns},
      setup: data.setup, check: objective.check || null, tables: Object.keys(data.columns), columns: data.columns, kw: concept.commands.slice(),
      binding: profession, profession, datasetKey: dataset.key, variant: variant.id, variantId: variant.id,
      presentation, role: role.role, activity: sourceActivity, access: {...binding.access, route: sourceActivity === 'commission' ? 'customer-service' : 'host'},
      requiredMethod: methodRequired ? conceptId : null, assessmentMode: methodRequired ? 'required-method' : 'business-objective',
      lesson, easierExample: concept.prerequisites[0] || null,
      writePostconditions: writing ? {
        query: objective.check, writableTables: objective.writable.slice(), objectType: objective.objectType || null,
        protectedTables: Object.keys(data.columns).filter(name => !objective.writable.includes(name)),
        liveView: !!objective.changeViewSource, constraints: !!objective.constraintRows, transaction: !!objective.transaction
      } : null,
      seed,
      _alternative: objective.alternative,
      _assessment: {objective, proofGoal, proofSetup: proof.setup}
    };
  }
  // Action rolls use the regular result grader against this exercise’s rows.
  function motionForm(source, profession, seed = 0) {
    if(!source)return null;
    if(source.northline)return source;
    const task = learning.business(Math.min(10,Math.max(0,source.r ?? 1)),seed);
    return {...task,tpl:source.tpl};
  }

  const writeSteps = `
CREATE TABLE shipping_rates (id INTEGER PRIMARY KEY, label TEXT NOT NULL, rate INTEGER NOT NULL);
INSERT INTO shipping_rates VALUES
  (1,'Local',2), (2,'Regional',3), (3,'Overnight',7),
  (4,'Economy',2), (5,'Priority',5), (6,'Pickup',1);
`;
  const stepCheck = 'SELECT id, label, rate FROM shipping_rates ORDER BY id';
  const practiceWrites = {
    801: ['insert', 'Add shipping option 7 with the label ‘Standard’ and a rate of 4.',
      "INSERT INTO shipping_rates VALUES (7,'Standard',4)", stepCheck],
    802: ['update', 'Set the rate to 4 for each shipping option that costs less than 3.',
      'UPDATE shipping_rates SET rate=4 WHERE rate<3', stepCheck],
    803: ['update', 'Set the rate of shipping option 2 to 4.',
      'UPDATE shipping_rates SET rate=4 WHERE id=2', stepCheck],
    804: ['delete', 'Delete all shipping options with a rate below 3.',
      'DELETE FROM shipping_rates WHERE rate<3', stepCheck],
    805: ['constraints', 'Create a table named delivery_zones. In order, give it an integer primary key named zone_id, a required text column named carrier and a required integer column named rate.',
      'CREATE TABLE delivery_zones (zone_id INTEGER PRIMARY KEY, carrier TEXT NOT NULL, rate INTEGER NOT NULL)',
      `SELECT name,type,"notnull",pk FROM pragma_table_info('delivery_zones') ORDER BY cid`],
    806: ['insert', 'Add two shipping options. Give ID 7 the label ‘Standard’ and rate 4. Give ID 8 the label ‘Deferred’ and rate 3.',
      "INSERT INTO shipping_rates VALUES (7,'Standard',4),(8,'Deferred',3)", stepCheck],
    808: ['update', 'Set the label of shipping option 1 to ‘High Local’.',
      "UPDATE shipping_rates SET label='High Local' WHERE id=1", stepCheck],
    809: ['view', 'Create a view named low_rates that lists id, label and rate for shipping options with a rate of 3 or less.',
      'CREATE VIEW low_rates AS SELECT id,label,rate FROM shipping_rates WHERE rate<=3',
      'SELECT * FROM low_rates ORDER BY id'],
    810: ['index', 'Create an ascending index named ix_shipping_rate on the rate column in shipping_rates.',
      'CREATE INDEX ix_shipping_rate ON shipping_rates (rate)',
      `SELECT name,"desc" FROM pragma_index_xinfo('ix_shipping_rate') WHERE "key"=1 ORDER BY seqno`],
    811: ['insert', 'Duplicate each shipping option with a rate below 3. Add 10 to the ID of each copy and keep its label and rate unchanged.',
      'INSERT INTO shipping_rates SELECT id+10,label,rate FROM shipping_rates WHERE rate<3',
      'SELECT id,label,rate FROM shipping_rates WHERE id>10 ORDER BY id']
  };

  function practiceWriteForm(seed) {
    const [family, ask, sql, check] = practiceWrites[seed];
    const concept = conceptById.get(family);
    return {
      kind:'dml', r:8, title:concept.title, family, sql, check, ask, hint:concept.body, kw:concept.commands,
      practiceSetup:writeSteps, schemaOnly:true, tables:['shipping_rates'],
      columns:{shipping_rates:['id','label','rate']},
      lesson:{title:concept.title, body:concept.body, code:sql, example:ask}
    };
  }

  function practiceForm(conceptId, profession, r, seed) {
    if(!conceptById.has(conceptId)||!professionById.has(profession))return null;
    return learning.business(r, seed, {concept:conceptId});
  }
  // Preserve source locations so a method can be challenged without touching quoted
  // names, string values or comments. SQLite still parses and executes all queries.
  const TOKEN = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|\d+(?:\.\d+)?(?:e[+-]?\d+)?|[a-z_][a-z_\d]*|\|\||<>|<=|>=|!=|==|[^\s]/gi;
  function syntax(source) {
    const parts = [], opens = [];
    for (const hit of source.matchAll(TOKEN)) {
      if (hit[0].startsWith('--') || hit[0].startsWith('/*')) continue;
      const value = hit[0].toUpperCase(), token = {value, start: hit.index, end: hit.index + hit[0].length, depth: opens.length};
      if (value === '(') opens.push(parts.length);
      if (value === ')' && opens.length) {
        const open = opens.pop();
        parts[open].endIndex = parts.length;
        token.depth = opens.length;
      }
      parts.push(token);
    }
    return parts;
  }

  const expressions = new Set(['SELECT', 'FROM', 'JOIN', 'ON', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'VALUES']);
  function expressionRole(parts, index) {
    const depth = parts[index].depth;
    for (let i = index - 1; i >= 0 && parts[i].depth >= depth; i--) {
      if (parts[i].depth === depth && expressions.has(parts[i].value)) return parts[i].value;
    }
    const open = parts.findLastIndex((part, i) => i < index && part.value === '(' && part.endIndex > index);
    return open < 0 ? null : expressionRole(parts, open);
  }

  function projected(parts, index) {
    if (expressionRole(parts, index) !== 'SELECT') return false;
    return !parts.some((part, i) => i < index && part.endIndex > index &&
      ['SELECT', 'WITH'].includes(parts[i + 1]?.value) &&
      !['SELECT', 'FROM', 'JOIN', null].includes(expressionRole(parts, i)));
  }

  function hasOuterReference(parts, first, last) {
    const depth = parts[first].depth + 1, relations = new Set();
    const local = i => parts[i]?.depth === depth;
    const separators = new Set(['LEFT', 'RIGHT', 'FULL', 'INNER', 'CROSS', 'JOIN', 'ON', 'USING',
      'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'UNION', 'WINDOW', ')', ',']);
    for (let i = first + 1; i < last; i++) {
      if (!local(i) || !['FROM', 'JOIN'].includes(parts[i].value)) continue;
      const table = parts[i + 1];
      if (!table || table.value === '(') continue;
      relations.add(table.value);
      const alias = parts[i + (parts[i + 2]?.value === 'AS' ? 3 : 2)]?.value;
      if (alias && !separators.has(alias)) relations.add(alias);
    }
    for (let i = first + 1; i < last - 1; i++) {
      if (parts[i + 1].value !== '.' || relations.has(parts[i].value)) continue;
      const nested = parts.some((part, index) => index > first && index < i &&
        part.endIndex > i && ['SELECT', 'WITH'].includes(parts[index + 1]?.value));
      if (!nested) return true;
    }
    return false;
  }

  // Challenge each plausible occurrence and keep evidence only when altering one
  // changes a successful result. A decorative CTE, dead branch, comment or
  // unrelated scalar can mention the right words without earning credit.
  function methodWitnesses(source, id) {
    const parts = syntax(source), choices = [];
    const value = i => parts[i]?.value;
    const change = (start, end, replacement) => {
      if (parts[start] && parts[end]) choices.push(source.slice(0, parts[start].start) + replacement + source.slice(parts[end].end));
    };
    const boundary = (i, match) => {
      const depth = parts[i].depth;
      let next = i + 1;
      while (next < parts.length && parts[next].depth >= depth &&
        !(parts[next].depth === depth && match.has(value(next)))) next++;
      return next - 1;
    };
    const clauses = new Set(['FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'OFFSET', 'WINDOW',
      'UNION', 'EXCEPT', 'INTERSECT', 'JOIN', 'LEFT', 'RIGHT', 'FULL', 'INNER', 'CROSS', ';']);
    const functions = {
      agg: ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TOTAL', 'GROUP_CONCAT'],
      coalesce: ['COALESCE', 'IFNULL'],
      text: ['UPPER', 'LOWER', 'TRIM', 'LTRIM', 'RTRIM', 'REPLACE', 'LENGTH', 'SUBSTR', 'SUBSTRING', 'PRINTF', 'INSTR'],
      rounding: ['ROUND'],
      'safe-math': ['NULLIF', 'CAST'],
      date: ['JULIANDAY', 'DATE', 'DATETIME', 'STRFTIME', 'UNIXEPOCH'],
      rank: ['RANK', 'DENSE_RANK', 'ROW_NUMBER', 'NTILE'],
      lag: ['LAG', 'LEAD']
    };
    let betweenDepth = null;
    const caseStack = [];
    for (let i = 0; i < parts.length; i++) {
      const word = value(i), prev = value(i - 1), next = value(i + 1);
      const endOfCall = next === '(' ? parts[i + 1].endIndex : undefined;
      if (id === 'arithmetic' && ['+', '-', '/', '*', '%'].includes(word) &&
        !['SELECT', 'DISTINCT', '(', '.'].includes(prev) && next !== 'FROM') change(i, i, word === '+' ? '-' : '+');
      if (id === 'distinct' && word === 'DISTINCT' && prev === 'SELECT') change(i, i, ' ');
      if (id === 'sort' && word === 'ORDER' && next === 'BY') change(i + 2, boundary(i + 1, clauses), 'CAST(0 AS INTEGER)');
      if (id === 'limit' && word === 'LIMIT') change(i + 1, boundary(i, clauses), '0');
      if (id === 'filter' && word === 'WHERE') change(i + 1, boundary(i, clauses), '1');
      if (word === 'BETWEEN') betweenDepth = parts[i].depth;
      if (id === 'boolean' && ((word === 'AND' && betweenDepth !== parts[i].depth) || word === 'OR')) change(i, i, word === 'OR' ? 'AND' : 'OR');
      if (word === 'AND' && betweenDepth === parts[i].depth) betweenDepth = null;
      if (id === 'boolean' && word === 'NOT' && !['NULL', 'EXISTS', 'IN', 'LIKE', 'BETWEEN'].includes(next)) change(i, i, ' ');
      if (id === 'in' && word === 'IN' && next === '(') change(i, i, prev === 'NOT' ? ' ' : 'NOT IN');
      if (id === 'between' && word === 'BETWEEN' && !['ROWS', 'RANGE', 'GROUPS'].includes(prev)) change(i, i, 'NOT BETWEEN');
      if (id === 'like' && ['LIKE', 'GLOB'].includes(word)) change(i, i, 'NOT ' + word);
      if (id === 'null' && word === 'IS' && next === 'NULL') change(i, i, 'IS NOT');
      if (id === 'null' && word === 'IS' && next === 'NOT' && value(i + 2) === 'NULL') change(i, i + 1, 'IS');
      if (id === 'null' && ['ISNULL', 'NOTNULL'].includes(word)) change(i, i, word === 'ISNULL' ? 'NOTNULL' : 'ISNULL');
      if (id === 'group' && word === 'GROUP' && next === 'BY') change(i, boundary(i + 1, clauses), ' ');
      if (id === 'having' && word === 'HAVING') change(i, boundary(i, clauses), ' ');
      if (id === 'outer' && ['LEFT', 'RIGHT', 'FULL'].includes(word) && ['JOIN', 'OUTER'].includes(next)) change(i, next === 'OUTER' ? i + 1 : i, 'INNER');
      if (['join', 'self'].includes(id) && word === 'ON') change(i + 1, boundary(i, clauses), '1');
      if (['join', 'self'].includes(id) && word === 'USING' && endOfCall !== undefined) change(i, endOfCall, 'ON 1');
      if (id === 'case' && word === 'CASE') caseStack.push(i);
      if (id === 'case' && word === 'END' && caseStack.length) {
        const start = caseStack.pop();
        if (projected(parts, start)) change(start, i, 'NULL');
      }
      if (id === 'text' && word === '||') change(i, i, '+');
      if (id === 'union' && word === 'UNION' && next !== 'ALL') change(i, next === 'DISTINCT' ? i + 1 : i, 'UNION ALL');
      if (id === 'exists' && word === 'EXISTS' && endOfCall !== undefined) change(i, endOfCall, '0');
      if (word === '(' && ['SELECT', 'WITH'].includes(next) && parts[i].endIndex !== undefined) {
        const end = parts[i].endIndex;
        const scoped = id === 'cte' ? prev === 'AS' : id === 'derived' ? ['FROM', 'JOIN'].includes(prev) :
          id === 'sub' || id === 'correlated' ? prev !== 'AS' : false;
        if (scoped) {
          const body = source.slice(parts[i].end, parts[end].start);
          if (id !== 'correlated' || hasOuterReference(parts, i, end)) {
            if (prev === 'EXISTS') change(i - 1, end, '0');
            else change(i, end, '(SELECT * FROM (' + body + ') WHERE 0)');
          }
        }
      }
      if (id === 'partition' && word === 'PARTITION' && next === 'BY') change(i, boundary(i + 1, new Set(['ORDER', 'ROWS', 'RANGE', 'GROUPS'])), ' ');
      if (id === 'frame' && ['ROWS', 'RANGE', 'GROUPS'].includes(word) && ['BETWEEN', 'UNBOUNDED', 'CURRENT'].includes(next) ||
          id === 'frame' && ['ROWS', 'RANGE', 'GROUPS'].includes(word) && value(i + 2) === 'PRECEDING') {
        change(i, boundary(i, new Set()), ' ');
      }
      if (endOfCall !== undefined && (functions[id]?.includes(word) || id === 'window' && value(endOfCall + 1) === 'OVER')) {
        const over = value(endOfCall + 1) === 'OVER';
        const windowEnd = over ? parts[endOfCall + 2]?.endIndex ?? endOfCall + 2 : endOfCall;
        change(i, windowEnd, 'NULL');
      }
    }
    return choices.slice(0, 48);
  }
  function query(db, sql) {
    const iterator = db.iterateStatements(sql);
    try {
      const first = iterator.next();
      if (first.done) throw new Error('Write a query first.');
      const statement = first.value, cols = statement.getColumnNames(), rows = [];
      while (statement.step()) {
        rows.push(statement.get());
        if (rows.length > 5000) throw new Error('The query returned more than 5,000 rows.');
      }
      if (!iterator.next().done) throw new Error('Run one query at a time for this task.');
      return {cols, rows};
    } finally {
      iterator.return();
    }
  }

  function equalResult(got, want, objective) {
    const judged = engine.judge(got, want, objective.order || null);
    if (!judged.ok) return judged;
    if (objective.checkColumns && got.cols.some((name, i) => name !== want.cols[i])) {
      return {...judged, ok: false, why: 'columns', msg: 'Check the result’s column names and column order.'};
    }
    if (objective.exactValues) {
      const keys = result => result.rows.map(row => JSON.stringify(row)).sort();
      const target = keys(want);
      if (keys(got).some((key, i) => key !== target[i])) return {...judged, ok: false, why: 'values', msg: 'Check the result values and how the practice table stores them.'};
    }
    return judged;
  }

  function same(got, want) {
    return JSON.stringify(got) === JSON.stringify(want);
  }

  const readOnly = /^\s*(SELECT|WITH|VALUES)\b/i;
  function withDatabase(SQL, setup, fn) {
    const db = new SQL.Database();
    try {
      db.run('PRAGMA foreign_keys = ON');
      db.exec(setup);
      return fn(db);
    } finally {
      db.close();
    }
  }

  function readAssessment(SQL, setup, objective, sql, id) {
    return withDatabase(SQL, setup, db => {
      db.run('PRAGMA query_only = ON');
      const want = query(db, objective.sql);
      if (!readOnly.test(engine.uncomment(sql))) return {want, err: 'Read the practice table with SELECT or WITH.'};
      let got;
      try { got = query(db, sql); }
      catch (error) { return {want, err: error.message}; }
      const result = equalResult(got, want, objective);
      if (!result.ok) return {...result, want, got, demonstrated: false};
      const inspected = learning.conceptsFor(sql).includes(id);
      let demonstrated = inspected && (id === 'select' || id === 'alias');
      if (id === 'relation-alias' && inspected) {
        const structure = syntax(sql), parts = structure.map(token => token.value);
        const used = name => parts.some((word, i) => word === name && parts[i + 1] === '.' && projected(structure, i));
        const oneOf = new Set(['AS', 'JOIN', 'WHERE', 'GROUP', 'ORDER', 'ON', 'USING', 'LEFT', 'RIGHT', 'OUTER', 'LIMIT', 'WINDOW', ';', ',', ')']);
        const names = parts.flatMap((word, i) => {
          if (!['FROM', 'JOIN'].includes(word) || parts[i + 1] === '(') return [];
          const alias = parts[i + (parts[i + 2] === 'AS' ? 3 : 2)];
          return alias && !oneOf.has(alias) && alias !== parts[i + 1] && used(alias) ? [alias] : [];
        });
        demonstrated = new Set(names).size >= 2;
      }
      if (inspected || ['window', 'frame', 'null'].includes(id)) {
        demonstrated ||= methodWitnesses(sql, id).some(candidate => {
          try { return !equalResult(query(db, candidate), want, objective).ok; }
          catch (_) { return false; }
        });
      }
      return {...result, want, got, demonstrated};
    });
  }

  function snapshot(db, tables) {
    return Object.fromEntries(tables.map(table => [table, query(db, 'SELECT * FROM ' + table)]));
  }

  function checkConstraints(db, cases) {
    return cases.map(({sql, accepted}) => {
      try {
        db.run(sql);
        return accepted;
      } catch (error) {
        return !accepted && /constraint failed|datatype mismatch|cannot store/i.test(error.message);
      }
    }).every(Boolean);
  }

  const rowChanges = new Set(['INSERT', 'UPDATE', 'DELETE', 'REPLACE']);
  function executeWrites(db, script, inTransaction) {
    const statements = db.iterateStatements(script);
    const allowed = new Set(['SELECT', 'WITH', 'INSERT', 'UPDATE', 'DELETE', 'REPLACE', 'CREATE',
      'BEGIN', 'COMMIT', 'END', 'ROLLBACK']);
    let count = 0;
    const effective = [];
    try {
      for (const statement of statements) {
        const sql = statement.getSQL(), words = syntax(sql);
        if (!words.length) continue;
        const verb = words[0].value;
        if (!allowed.has(verb) || verb === 'CREATE' && !['TABLE', 'VIEW', 'INDEX', 'UNIQUE'].includes(words[1]?.value)) {
          throw new Error('Use only the statements needed for this practice copy.');
        }
        if (inTransaction) inTransaction(verb);
        while (statement.step()) { /* the assessment reads postconditions after the submitted script */ }
        count++;
        const action = verb === 'WITH' ? words.find(token => token.depth === 0 &&
          (rowChanges.has(token.value) || token.value === 'SELECT'))?.value : verb;
        if (!rowChanges.has(action) || db.getRowsModified() > 0) effective.push(sql);
      }
    } finally {
      statements.return();
    }
    if (!count) throw new Error('Write a statement first.');
    return effective.join(';\n');
  }

  function schema(db) {
    return query(db, "SELECT type, name, tbl_name FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name");
  }

  function writeAssessment(SQL, setup, objective, tables, sql, id) {
    const expected = withDatabase(SQL, setup, db => {
      const transaction = objective.transaction;
      let committed, trial;
      executeWrites(db, objective.sql);
      if (transaction) {
        committed = snapshot(db, tables);
        db.run('BEGIN');
        db.run(transaction.trial);
        trial = snapshot(db, tables);
        db.run('ROLLBACK');
      }
      const want = query(db, objective.check);
      const objects = schema(db);
      const createdTable = objective.objectType === 'table' ? objective.writable[0] : null;
      const state = snapshot(db, createdTable ? [...tables, createdTable] : tables);
      const additional = objective.additionalCheck ? query(db, objective.additionalCheck) : null;
      let afterChange = null;
      if (objective.changeViewSource) {
        db.run(objective.changeViewSource);
        afterChange = query(db, objective.check);
      }
      return {want, objects, state, additional, afterChange, createdTable, committed, trial};
    });
    return withDatabase(SQL, setup, db => {
      const transaction = objective.transaction, phases = [];
      const observe = transaction ? verb => {
        if (!['BEGIN', 'COMMIT', 'END', 'ROLLBACK'].includes(verb)) return;
        const expectedPhase = ['BEGIN', 'COMMIT', 'BEGIN', 'ROLLBACK'][phases.length];
        const phase = verb === 'END' ? 'COMMIT' : verb;
        if (phase !== expectedPhase) throw new Error('Commit the first pair of changes, then roll back the second pair.');
        if (phase === 'COMMIT' && !same(snapshot(db, tables), expected.committed)) throw new Error('Check both staged changes before committing.');
        if (phase === 'ROLLBACK' && !same(snapshot(db, tables), expected.trial)) throw new Error('Check both temporary changes before rolling back.');
        phases.push(phase);
      } : null;
      const {want} = expected;
      try {
        const committedSql = executeWrites(db, sql, observe);
        const got = query(db, objective.check);
        const result = equalResult(got, want, {...objective, order: want.cols.map((_, index) => index)});
        if (!result.ok) return {...result, want, got};
        const wrong = msg => ({ok: false, why: 'postcondition', msg, want, got});
        if (transaction && phases.length !== 4) return wrong('Complete both transactions, including the rollback.');
        if (!same(schema(db), expected.objects)) return wrong('Check which tables, views or indexes should exist after your work.');
        if (!same(snapshot(db, expected.createdTable ? [...tables, expected.createdTable] : tables), expected.state)) {
          return wrong('Some other records or columns changed. Check which rows this work order allows you to change.');
        }
        // A successful nested BEGIN shows that nothing from the submission remains open.
        db.run('BEGIN');
        db.run('ROLLBACK');
        if (objective.additionalCheck && !same(query(db, objective.additionalCheck), expected.additional)) {
          return wrong('Check the index’s uniqueness and whether it covers every row.');
        }
        if (objective.constraintRows && !checkConstraints(db, objective.constraintRows)) {
          return wrong('The table must accept valid rows and reject missing values, duplicate keys and non-positive amounts.');
        }
        if (objective.changeViewSource) {
          db.run(objective.changeViewSource);
          if (!same(query(db, objective.check), expected.afterChange)) return wrong('The view must reflect changes to the practice table.');
        }
        const demonstrated = learning.conceptsFor(committedSql).includes(id) || id === 'transaction' && phases.length === 4;
        return {...result, got, want, demonstrated};
      } catch (error) {
        return {want, err: error.message};
      }
    });
  }

  function grade(task, userSql, SQL) {
    if (!task?.curriculum || typeof SQL?.Database !== 'function') return {ok: false, err: 'The practice database is unavailable.'};
    const sql = engine.clean(userSql);
    if (!sql) return {ok: false, err: 'Write a query first.'};
    const id = task.conceptId, {objective, proofGoal, proofSetup} = task._assessment;
    const assess = (setup, goal) => task.kind === 'dml' ?
      writeAssessment(SQL, setup, goal, task.tables, sql, id) :
      readAssessment(SQL, setup, goal, sql, id);
    const visible = assess(task.setup, objective);
    const proof = visible.ok ? assess(proofSetup, proofGoal) : null;
    const resultMatch = !!(visible.ok && proof?.ok);
    const demonstrated = resultMatch && !!visible.demonstrated && !!proof.demonstrated;
    const methodMatch = !task.requiredMethod || demonstrated;
    const methodEvidence = {conceptId: id, demonstrated, required: !!task.requiredMethod, met: methodMatch};
    const details = {
      ...visible, resultMatch, methodMatch, methodEvidence, demonstratedConceptIds: demonstrated ? [id] : [],
      used: engine.skillsUsed(engine.bare(sql))
    };
    if (visible.err) return {...details, ok: false, grade: 'wrong', quality: 0};
    if (visible.ok && !resultMatch) return {
      ...details, ok: false, why: 'fixture', msg: 'This result matched one set of practice rows. Check that your statement works when the rows change.',
      grade: 'wrong', quality: 0
    };
    if (resultMatch && !methodMatch) return {
      ...details, ok: false, why: 'must', msg: 'The records match. Use the method taught in this lesson to complete the assignment.',
      grade: 'close', quality: engine.QUALITY.must
    };
    if (resultMatch) return {...details, ok: true, grade: 'correct', quality: 1};
    const share = engine.shareOf(visible.got, visible.want);
    const quality = engine.QUALITY[visible.why] || (share >= engine.QUALITY.partialMin ? Math.min(engine.QUALITY.partialMax, share) : 0);
    return {
      ...details, ok: false, share, quality,
      grade: engine.QUALITY[visible.why] ? 'close' : quality ? 'partial' : 'wrong'
    };
  }

  function preview(task, table, SQL) {
    if (!task?.curriculum || !Object.hasOwn(task.columns, table) || typeof SQL?.Database !== 'function') return null;
    return withDatabase(SQL, task.setup, db => query(db, 'SELECT * FROM ' + table + ' LIMIT 12'));
  }

  function target(task, SQL) {
    if (!task?.curriculum || typeof SQL?.Database !== 'function') return null;
    return withDatabase(SQL, task.setup, db => {
      if (task.kind === 'read') return query(db, task.sql);
      executeWrites(db, task.sql);
      return query(db, task.check);
    });
  }

  const menuAction = (id, label, primary = false) => ({
    id: 'curriculum.' + id, label, role: primary ? 'primary' : 'secondary', command: 'curriculum.' + id
  });
  const menuPage = (id, title, entryPoints, actions, workspace = false) => ({
    id, title, family: 'activity', entryPoints, actions, workspace,
    states: ['ready'], fixtures: [id]
  });
  const pages = [
    menuPage('profession.curriculum', 'SQL practice', ['curriculum'],
      [menuAction('context', 'Practice context'), menuAction('circle', 'Open circle'), menuAction('redeem', 'Submit physical work', true)], true),
    menuPage('profession.curriculum.circle', 'Circle lessons', ['curriculum.circle'], [menuAction('task', 'Start lesson')]),
    menuPage('profession.curriculum.query', 'Profession SQL', ['curriculum.task','curriculum.craft'],
      [menuAction('try', 'Try it', true), menuAction('hint', 'Show a nudge'), menuAction('run', 'Run', true), menuAction('return', 'Continue', true)], true),
    menuPage('profession.issued', 'Issued workshop order', ['ordersponsorbench'], [menuAction('craft', 'Craft')])
  ];

  function board({ contextId, professions, selection, circles, project }) {
    return {
      contextId, title:'SQL practice', details:project?.details,
      picker:professions.length > 1 ? { id:'curriculum.context', label:'Practice context', selected:selection.id } : undefined,
      actions:[
        ...(professions.length > 1 ? professions.map(({id,label}) => ({id:'curriculum.context',target:id,label})) : []),
        ...(project?.earned ? [{ id:'curriculum.redeem', target:project.key }] : [])
      ],
      rows:circles.map(({circle,label}) => ({label, action:{id:'curriculum.circle',target:circle,revision:selection.id}}))
    };
  }

  function circlePage({ contextId, title, profession, circle, rows }) {
    return { contextId, title, message:profession.label,
      rows:rows.flatMap(row => [
        ...row.actions.map(action => [action.label, action.id === 'lesson' ? 'guided' : 'ordinary']),
        ['Guided job','practical']
      ].map(([label,mode]) => ({
        label:row.title + ' · ' + label, note:row.ready ? 'Ready' : row.introduced ? 'Introduced' : undefined,
        action:{id:'curriculum.task',target:{concept:row.id,mode,circle},revision:profession.id}
      })))
    };
  }

  function issuedOrder({ contextId, title, recipes, revision }) {
    return { contextId, title, layout:'sheet', details:'Use the issued materials at the bench. The issuer pays after you finish the order.',
      rows:recipes.map(({id,label,icon,made,count,available,cost}) => ({
        icon, label:label + ' · Craft', note:made + ' / ' + count + ' complete · ' + available + ' issued materials',
        action:{id:'curriculum.craft',target:id,revision,
          reason:made >= count ? 'This recipe is complete.' : available < cost ? 'Too few issued materials remain.' : undefined}
      }))
    };
  }

  function menuQueryEvidence(id, {example,table}) {
    let root;
    return { id:'curriculum-evidence:' + id,
      mount(slot) {
        const document = slot.ownerDocument;
        root = document.createElement('section');
        if (example) {
          const title = document.createElement('h3');
          title.textContent = 'Worked example';
          const code = document.createElement('pre');
          code.dataset.lessonExample = '';
          code.textContent = example;
          root.append(title,code);
        }
        if (table?.cols && table?.rows) {
          const output = document.createElement('table');
          const heading = output.createTHead().insertRow();
          for (const column of table.cols) {
            const cell = document.createElement('th');
            cell.scope = 'col';
            cell.textContent = column;
            heading.append(cell);
          }
          const body = output.createTBody();
          for (const row of table.rows.slice(0,6)) {
            const line = body.insertRow();
            for (const value of row) line.insertCell().textContent = value == null ? 'NULL' : String(value);
          }
          root.append(output);
        }
        slot.append(root);
      },
      dispose() { root?.remove(); }
    };
  }

  return {motionForm, practiceForm, practiceWriteForm, catalog, buildTask, grade, preview, target,
    pages, board, circlePage, issuedOrder, menuQueryEvidence};
})();
if (typeof module !== 'undefined') module.exports = ProfessionCurriculum;
