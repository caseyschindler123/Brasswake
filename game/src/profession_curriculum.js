/* ===== PROFESSION CURRICULUM: work orders and disposable SQLite assessments ===== */
const ProfessionCurriculum = (() => {
  const learning = typeof Learning === 'undefined' ? require('./learning.js') : Learning;
  const engine = typeof Engine === 'undefined' ? require('./engine.js') : Engine;

  // Two disposable training patterns per profession give the same concept different data.
  // IDs support historical presentation keys. The rows never come from gameplay state.
  const professions = [
    ['farming', 'Farming', ['farming'], 'farmnursery', 'planting and harvest',
      ['planting_orders', 'produce_batches', 'quality_checks', 'warehouse', 'product', 'packed_units', 'rejected_units', 'inspector', ['Denver DC', 'Salem DC', 'Tacoma DC'], ['Cabbage', 'Lettuce', 'Beans'], 'Try the seed spacing pattern.'],
      ['harvest_receipts', 'produce_receipts', 'delivery_checks', 'receiving_dock', 'product', 'received_cases', 'damaged_cases', 'receiver', ['Dock 1', 'Dock 2', 'Dock 3'], ['Leeks', 'Radishes', 'Carrots'], 'Keep the stems from bruising as you lift them.']],
    ['harvesting', 'Foraging', ['harvesting'], 'farmnursery', 'common specimen survey',
      ['plant_surveys', 'botanical_samples', 'sample_checks', 'site', 'specimen', 'sampled_units', 'damaged_units', 'technician', ['Site A', 'Site B', 'Site C'], ['Basil', 'Mallow', 'Yarrow'], 'Cut above the leaf so another stem can grow.'],
      ['sample_deliveries', 'herb_shipments', 'receiving_checks', 'distribution_center', 'product', 'received_cases', 'rejected_cases', 'receiver', ['Denver DC', 'Salem DC', 'Tacoma DC'], ['Mint', 'Sage', 'Nettle'], 'Sort the bundles by the shape of the leaf.']],
    ['taming', 'Animal taming', ['taming'], 'stallkeep', 'animal tracking and care',
      ['wildlife_observations', 'livestock_census', 'census_checks', 'facility', 'species', 'head_count', 'unverified_head_count', 'assessor', ['North Farm', 'South Farm', 'East Farm'], ['Hen', 'Rabbit', 'Goat'], 'Approach from the side and give the animal room to feed.'],
      ['care_orders', 'feed_deliveries', 'feed_checks', 'facility', 'feed', 'delivered_bags', 'damaged_bags', 'supervisor', ['North Barn', 'South Barn', 'East Barn'], ['Oats', 'Hay', 'Feed Pellets'], 'Set the feed where the animal can reach it without crowding you.']],
    ['fishing', 'Fishing', ['fishing'], 'farmmarket', 'casting and landing fish',
      ['cast_records', 'commercial_landings', 'catch_inspections', 'port', 'species', 'landed_cases', 'rejected_cases', 'inspector', ['Seattle', 'Astoria', 'Newport'], ['Herring', 'Perch', 'Sole'], 'Hold the line clear of the edge as you cast.'],
      ['dock_receipts', 'seafood_receipts', 'seafood_checks', 'dock', 'product', 'received_cases', 'rejected_cases', 'receiver', ['Dock A', 'Dock B', 'Dock C'], ['Smelt', 'Eel', 'Mackerel'], 'Bring the fish over the edge without letting the line slack.']],
    ['smith', 'Blacksmithing', ['smith'], 'bench', 'forge production',
      ['forge_batches', 'metal_batches', 'batch_checks', 'factory', 'alloy', 'produced_units', 'rejected_units', 'operator', ['Plant A', 'Plant B', 'Plant C'], ['Iron', 'Bronze', 'Steel'], 'Hold the blank square as it meets the grinding stone.'],
      ['fitting_orders', 'component_orders', 'assembly_checks', 'line', 'component', 'produced_units', 'failed_units', 'technician', ['Line 1', 'Line 2', 'Line 3'], ['Hasp', 'Hinge', 'Rivet'], 'Set the hinge flush so it can turn without binding.']],
    ['alchemy', 'Alchemy', ['alchemy'], 'bench', 'draught preparation',
      ['draught_trials', 'lab_batches', 'stability_checks', 'lab', 'compound', 'produced_vials', 'rejected_vials', 'technician', ['Lab A', 'Lab B', 'Lab C'], ['Saline', 'Cooling Gel', 'Buffer Solution'], 'Keep the heat steady while the draught clears.'],
      ['reagent_purchases', 'lab_supply_orders', 'packing_checks', 'lab', 'reagent', 'received_units', 'damaged_units', 'receiver', ['Lab A', 'Lab B', 'Lab C'], ['Sodium Chloride', 'Mineral Oil', 'Sodium Citrate'], 'Mix the powder a pinch at a time.']],
    ['carpentry', 'Carpentry', ['carpentry'], 'bench', 'furniture production',
      ['timber_lots', 'lumber_receipts', 'lumber_checks', 'warehouse', 'lumber_type', 'received_boards', 'rejected_boards', 'inspector', ['Yard A', 'Yard B', 'Yard C'], ['Alder', 'Ash', 'Oak'], 'Brace the board before beginning the cut.'],
      ['construction_orders', 'assembly_orders', 'fit_checks', 'assembly_line', 'component', 'cut_parts', 'scrap_parts', 'operator', ['Line 1', 'Line 2', 'Line 3'], ['Shelf Rail', 'Bed Slat', 'Cabinet Door'], 'Seat both ends of the rail before testing its weight.']],
    ['inscription', 'Inscription', ['inscription'], 'bench', 'inscribing scrolls and wards',
      ['scroll_copies', 'print_jobs', 'proof_reviews', 'print_center', 'product', 'printed_sheets', 'rejected_sheets', 'operator', ['Seattle', 'Portland', 'Tacoma'], ['Brochure', 'Invoice', 'Shipping Label'], 'Hold the nib shallow enough to leave a clean stroke.'],
      ['engraving_commissions', 'custom_print_orders', 'art_checks', 'press', 'product', 'produced_units', 'rejected_units', 'technician', ['Press A', 'Press B', 'Press C'], ['Badge', 'Door Sign', 'Company Seal'], 'Lift the sheet cleanly so the wet marks stay sharp.']],
    ['rogue', 'Rogue trades', ['hiding', 'stealth', 'stealing', 'lockpicking'], 'bench', 'locks and quiet approaches',
      ['lock_audits', 'facility_audits', 'access_checks', 'entrance', 'mechanism', 'inspections', 'failed_inspections', 'auditor', ['North Lobby', 'Loading Dock', 'Office Wing'], ['Keypad', 'Card Reader', 'Deadbolt'], 'Feel for the catch as you turn the pick.'],
      ['watch_schedules', 'security_rounds', 'patrol_checks', 'zone', 'assignment', 'scheduled_rounds', 'missed_rounds', 'officer', ['Zone A', 'Zone B', 'Zone C'], ['Door Check', 'Patrol', 'Alarm Test'], 'Try the quiet approach pattern.']],
    ['healing', 'Healing and anatomy', ['healing', 'anatomy'], 'healer', 'care and bandage inspection',
      ['care_logs', 'clinical_supply_logs', 'dressing_checks', 'facility', 'product', 'supplied_units', 'discarded_units', 'technician', ['Clinic A', 'Clinic B', 'Clinic C'], ['Wrist Wrap', 'Arm Sling', 'Wound Dressing'], 'Support the arm before settling the wrap.'],
      ['bandage_lots', 'medical_supply_lots', 'packaging_checks', 'warehouse', 'product', 'packed_units', 'damaged_units', 'inspector', ['Warehouse A', 'Warehouse B', 'Warehouse C'], ['Bandage', 'Gauze Pad', 'Cotton Strip'], 'Keep the wrap even and leave space for the joint to move.']],
    ['arcane', 'Arcane practice', ['magery', 'eval', 'meditation', 'resisting'], 'specialist', 'spell and ward practice',
      ['spell_observations', 'electronics_tests', 'signal_checks', 'lab', 'component', 'observations', 'failed_observations', 'technician', ['Bench A', 'Bench B', 'Bench C'], ['Sensor', 'Relay', 'Transmitter'], 'Keep your hand steady while the ward settles.'],
      ['ward_specifications', 'device_specifications', 'device_tests', 'line', 'component', 'installations', 'failed_installations', 'engineer', ['Line A', 'Line B', 'Line C'], ['Fuse', 'Bracket', 'Copper Lead'], 'Set the chalk line where the ward meets the sill.']],
    ['arms', 'Arms', ['swords', 'fencing', 'archery', 'tactics', 'parrying'], 'specialist', 'arms and range practice',
      ['drill_exchanges', 'safety_drills', 'drill_reviews', 'site', 'drill', 'trials', 'failed_trials', 'coordinator', ['Site A', 'Site B', 'Site C'], ['Evacuation', 'Shelter', 'Alarm Test'], 'Set your feet for the next exchange.'],
      ['armory_stock', 'equipment_inventory', 'equipment_checks', 'warehouse', 'product', 'stored_sets', 'damaged_sets', 'custodian', ['North DC', 'South DC', 'East DC'], ['Gloves', 'Helmet', 'Harness'], 'Bring the guard up without locking your elbow.']],
    ['cartography', 'Cartography', ['cartography'], 'cartographer', 'map and waypoint survey',
      ['route_surveys', 'route_inspections', 'inspection_checks', 'district', 'feature', 'observations', 'failed_checks', 'surveyor', ['North District', 'Industrial District', 'Central District'], ['Milepost', 'Intersection', 'Bridge'], 'Keep the ridge and bridge aligned on the chart.'],
      ['chart_revisions', 'map_releases', 'map_checks', 'office', 'product', 'published_copies', 'recalled_copies', 'analyst', ['Portland', 'Seattle', 'Tacoma'], ['Street Map', 'Flood Map', 'Elevation Map'], 'Check the bearing against the edge of the sheet.']]
  ].map(([id, label, skills, hostKind, fieldWork, ...families]) => ({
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
  const skillAssignments = {
    hiding: 'Take cover where the watcher cannot see your hands.',
    stealth: 'Keep your step light on the approach.',
    stealing: 'Slip the piece free without scraping the hook.',
    lockpicking: 'Turn the pick as the catch gives.',
    anatomy: 'Find where the joint bears weight.',
    healing: 'Set the wrap where it supports the weight.',
    magery: 'Hold your breath steady through the cast.',
    eval: 'Feel how the cast changes when you move your hand.',
    meditation: 'Let your breathing settle.',
    resisting: 'Hold the ward until the pressure eases.',
    swords: 'Keep the sword in line through the cut.',
    fencing: 'Keep your front foot under you through the lunge.',
    archery: 'Keep the draw even until you loose.',
    tactics: 'Time the second move as your partner steps.',
    parrying: 'Turn the shield enough to guide the strike past you.'
  };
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
      select: () => read(`Show only ${reportPair}, in that column order, from ${t}. Keep every row.`, reportPair,
        `SELECT ${reportPair} FROM ${t}`, `SELECT ${reportPair} FROM (SELECT * FROM ${t})`),
      sort: () => read(`Show id and ${m} from ${t}. Put the largest ${m} first and put the ${sortWords} id first when amounts tie.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} ORDER BY ${m} DESC, id ${sortId}`,
        `SELECT id, ${m} FROM ${t} ORDER BY 2 DESC, 1 ${sortId}`, {order: ordered}),
      limit: () => read(`Dispatch exactly ${limit} entries. Show id and ${m}, beginning with the largest ${m}. Break ties with the ${sortWords} id first.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} ORDER BY ${m} DESC, id ${sortId} LIMIT ${limit}`,
        `SELECT id, ${m} FROM (SELECT id, ${m}, ROW_NUMBER() OVER (ORDER BY ${m} DESC, id ${sortId}) AS position FROM ${t}) WHERE position <= ${limit} ORDER BY position`, {order: ordered}),
      distinct: () => read(`Show each different ${g} and ${i} pair in ${t} once, in that column order.`, `${g}, ${i}`,
        `SELECT DISTINCT ${g}, ${i} FROM ${t}`, `SELECT ${g}, ${i} FROM ${t} GROUP BY ${g}, ${i}`),
      arithmetic: () => read(`Show each id and its usable amount. Subtract ${w} from ${m}.`, 'id, usable',
        `SELECT id, ${m} - ${w} AS usable FROM ${t}`, `SELECT id, ${m} + (-${w}) AS usable FROM ${t}`),
      alias: () => read(`Show id and ${m} minus ${w}. Name the second result column ${alternate ? 'net' : 'usable'}.`,
        `id, ${alternate ? 'net' : 'usable'}`, `SELECT id, ${m} - ${w} AS ${alternate ? 'net' : 'usable'} FROM ${t}`,
        `SELECT id, (${m} - ${w}) "${alternate ? 'net' : 'usable'}" FROM ${t}`, {checkColumns: true}),
      filter: () => read(`Show the id and ${m} of entries in ${t} with ${m} of at least ${q}. Include the boundary.`,
        `id, ${m}`, `SELECT id, ${m} FROM ${t} WHERE ${quality}`, `SELECT id, ${m} FROM ${t} WHERE ${q} <= ${m}`),
      boolean: () => read(`Show id for entries from ${t} with ${m} of at least ${q}. Among those, keep entries graded ${gradeA} or listed at ${f.sites[alternate ? 1 : 0]}.`, 'id',
        `SELECT id FROM ${t} WHERE ${quality} AND (grade = ${literal(gradeA)} OR ${g} = ${site})`,
        `SELECT id FROM ${t} WHERE ${quality} AND grade = ${literal(gradeA)} UNION SELECT id FROM ${t} WHERE ${quality} AND ${g} = ${site}`),
      in: () => read(`Show id and grade from ${t} for the ${gradeA} and ${gradeB} grades.`, 'id, grade',
        `SELECT id, grade FROM ${t} WHERE grade IN (${literal(gradeA)}, ${literal(gradeB)})`,
        `SELECT id, grade FROM ${t} WHERE grade = ${literal(gradeA)} OR grade = ${literal(gradeB)}`),
      between: () => read(`Show id and opened_on for entries opened from ${lowDate} through ${highDate}, including both dates.`, 'id, opened_on',
        `SELECT id, opened_on FROM ${t} WHERE opened_on BETWEEN ${dateFrom} AND ${dateTo}`,
        `SELECT id, opened_on FROM ${t} WHERE opened_on >= ${dateFrom} AND opened_on <= ${dateTo}`),
      like: () => read(`Show id and code for entries whose code starts with ${prefix}, including the exact code ${prefix}.`, 'id, code',
        `SELECT id, code FROM ${t} WHERE code LIKE '${prefix}%'`, `SELECT id, code FROM ${t} WHERE SUBSTR(code, 1, 2) = '${prefix}'`),
      null: () => read(`Show id for entries whose ${a} is missing. Keep empty strings and the text value 0 out of this result.`, 'id',
        `SELECT id FROM ${t} WHERE ${a} IS NULL`, `SELECT id FROM ${t} WHERE TYPEOF(${a}) = 'null'`),
      agg: () => read(`Count entries with an inspection date in ${t}. Show the inspected count, followed by the count of every entry.`, 'inspected, total',
        `SELECT ${count} FROM ${t}`, `SELECT SUM(inspected_on IS NOT NULL) AS inspected, SUM(1) AS total FROM ${t}`),
      group: () => read(`Show each ${g} and the sum of its ${m}. Give one row per ${g}.`, `${g}, total`, groupMeasure,
        `SELECT DISTINCT ${g}, SUM(${m}) OVER (PARTITION BY ${g}) AS total FROM ${t}`),
      having: () => read(`Show each ${g} with a total of at least ${groupFloor} in ${m}. Return ${g} and total, including a group exactly on the cutoff.`,
        `${g}, total`, `${groupMeasure} HAVING SUM(${m}) >= ${groupFloor}`,
        `SELECT ${g}, total FROM (${groupMeasure}) WHERE total >= ${groupFloor}`),
      join: () => read(`Match entries in ${t} to each confirmation in ${s} through pattern_id. Show entry id, confirmation id and confirmed. Keep one row for every match.`,
        'entry_id, confirmation_id, confirmed', `SELECT o.id AS entry_id, d.id AS confirmation_id, d.confirmed FROM ${t} o JOIN ${s} d ON d.pattern_id = o.id`,
        `SELECT o.id, d.id, d.confirmed FROM ${t} o, ${s} d WHERE d.pattern_id = o.id`),
      outer: () => read(`Find entries in ${t} with no confirmation in ${s}. Show each unmatched entry id.`, 'id',
        `SELECT o.id FROM ${t} o LEFT JOIN ${s} d ON d.pattern_id = o.id WHERE d.id IS NULL`,
        `SELECT o.id FROM ${t} o WHERE NOT EXISTS (SELECT 1 FROM ${s} d WHERE d.pattern_id = o.id)`),
      self: () => read(`Some entries in ${t} are follow-ups. For each that has a parent, show the follow-up id and the parent’s code.`,
        'follow_up, parent_code', `SELECT child.id AS follow_up, parent.code AS parent_code FROM ${t} child JOIN ${t} parent ON parent.id = child.parent_id`,
        `SELECT child.id, (SELECT parent.code FROM ${t} parent WHERE parent.id = child.parent_id) FROM ${t} child WHERE child.parent_id IS NOT NULL`),
      'relation-alias': () => read(`Match ${t} to ${s} through pattern_id. Show the entry id, the confirmation id and the entry’s ${i}. Use the relation names to tell the id columns apart.`,
        `entry_id, confirmation_id, ${i}`, `SELECT o.id AS entry_id, d.id AS confirmation_id, o.${i} FROM ${t} AS o JOIN ${s} AS d ON d.pattern_id = o.id`,
        `SELECT ${t}.id AS entry_id, ${s}.id AS confirmation_id, ${t}.${i} FROM ${t} JOIN ${s} ON ${s}.pattern_id = ${t}.id`),
      case: () => read(`Show id and its priority. Label a ${m} of ${top} or more urgent, ${mid} or more next, and everything else hold. Apply urgent first.`, 'id, priority',
        `SELECT id, CASE WHEN ${m} >= ${top} THEN 'urgent' WHEN ${m} >= ${mid} THEN 'next' ELSE 'hold' END AS priority FROM ${t}`,
        `SELECT id, IIF(${m} >= ${top}, 'urgent', IIF(${m} >= ${mid}, 'next', 'hold')) AS priority FROM ${t}`),
      coalesce: () => read(`Show id and ${a} from ${t}. Use Unassigned for a missing name. Keep the empty string and the text value 0 as written.`, `id, ${a}`,
        `SELECT id, COALESCE(${a}, 'Unassigned') AS ${a} FROM ${t}`,
        `SELECT id, CASE WHEN ${a} IS NULL THEN 'Unassigned' ELSE ${a} END AS ${a} FROM ${t}`, {exactValues: true}),
      text: () => read(`Show id followed by raw_code with leading and trailing spaces removed and letters in uppercase.`, 'id, clean_code',
        `SELECT id, UPPER(TRIM(raw_code)) AS clean_code FROM ${t}`,
        `SELECT id, UPPER(LTRIM(RTRIM(raw_code))) AS clean_code FROM ${t}`),
      rounding: () => read(`Show id and ${m} divided by seven. Round the quotient to ${alternate ? 'two decimal places' : 'one decimal place'}.`, 'id, quotient',
        `SELECT id, ROUND(${m} / 7.0, ${alternate ? 2 : 1}) AS quotient FROM ${t}`,
        `SELECT id, ROUND(CAST(${m} AS REAL) / 7, ${alternate ? 2 : 1}) AS quotient FROM ${t}`, {exactValues: true}),
      'safe-math': () => read(`Show id and ${m} divided by planned as a decimal ratio. Return NULL whenever planned is zero or missing.`, 'id, ratio',
        `SELECT id, 1.0 * ${m} / NULLIF(planned, 0) AS ratio FROM ${t}`,
        `SELECT id, (CASE WHEN planned IS NULL OR planned = 0 THEN NULL ELSE 1.0 * ${m} / planned END) AS ratio FROM ${t}`),
      date: () => read(`Show id and days from opened_on to inspected_on. Include uninspected entries with NULL for days.`, 'id, days',
        `SELECT id, JULIANDAY(inspected_on) - JULIANDAY(opened_on) AS days FROM ${t}`,
        `SELECT id, (UNIXEPOCH(inspected_on) - UNIXEPOCH(opened_on)) / 86400 AS days FROM ${t}`),
      sub: () => read(`Show id and ${m} for entries whose ${m} is above the average across the whole of ${t}.`, `id, ${m}`,
        `SELECT id, ${m} FROM ${t} WHERE ${m} > (SELECT AVG(${m}) FROM ${t})`,
        `SELECT id, ${m} FROM ${t} JOIN (SELECT AVG(${m}) AS average FROM ${t}) ON ${m} > average`),
      exists: () => read(`Show each entry id once if it has any confirmation in ${s} with confirmed of at least 3.`, 'id',
        `SELECT o.id FROM ${t} o WHERE EXISTS (SELECT 1 FROM ${s} d WHERE d.pattern_id = o.id AND d.confirmed >= 3)`,
        `SELECT DISTINCT o.id FROM ${t} o JOIN ${s} d ON d.pattern_id = o.id WHERE d.confirmed >= 3`),
      correlated: () => read(`Show id and ${m} for entries whose ${m} is above the average for their own ${g}.`, `id, ${m}`,
        `SELECT o.id, o.${m} FROM ${t} o WHERE o.${m} > (SELECT AVG(n.${m}) FROM ${t} n WHERE n.${g} = o.${g})`,
        `WITH means AS (SELECT ${g}, AVG(${m}) AS average FROM ${t} GROUP BY ${g}) SELECT o.id, o.${m} FROM ${t} o JOIN means USING (${g}) WHERE o.${m} > means.average`),
      derived: () => read(`Sum ${m} within each ${g}, then show one row containing the average of those totals. Give each ${g} equal weight.`, 'mean_total',
        `SELECT AVG(total) AS mean_total FROM (${groupMeasure})`,
        `WITH totals AS (${groupMeasure}) SELECT AVG(total) AS mean_total FROM totals`),
      cte: () => read(`Find the total usable amount for each ${g}. First subtract ${w} from ${m} on each entry. Show ${g} and usable total.`, `${g}, usable_total`,
        `WITH usable AS (SELECT ${g}, ${m} - ${w} AS amount FROM ${t}) SELECT ${g}, SUM(amount) AS usable_total FROM usable GROUP BY ${g}`,
        `SELECT ${g}, SUM(${m} - ${w}) AS usable_total FROM ${t} GROUP BY ${g}`),
      window: () => read(`Show id and the running total of ${m} across all ${t}. Count the current row. Read by opened_on, breaking same-day ties with the lowest id first.`, 'id, running_total',
        `SELECT id, SUM(${m}) OVER (${windowOrder} ROWS UNBOUNDED PRECEDING) AS running_total FROM ${t} ${windowOrder}`,
        `SELECT a.id, (SELECT SUM(b.${m}) FROM ${t} b WHERE (b.opened_on, b.id) <= (a.opened_on, a.id)) FROM ${t} a ${windowOrder}`, {order: [0]}),
      rank: () => read(`Show id and rank by ${m} within each ${g}. The ${alternate ? 'smallest' : 'largest'} amount ranks first. Give ties the same rank and skip the occupied ranks after a tie.`, 'id, rank',
        `SELECT id, RANK() OVER (PARTITION BY ${g} ORDER BY ${m} ${descending}) AS rank FROM ${t}`,
        `SELECT a.id, 1 + (SELECT COUNT(*) FROM ${t} b WHERE b.${g} = a.${g} AND b.${m} ${alternate ? '<' : '>'} a.${m}) AS rank FROM ${t} a`),
      partition: () => read(`Show id and the running total of ${m}, restarting the total in each ${g}. Within each ${g}, read by opened_on and break ties by lowest id first.`, 'id, running_total',
        `SELECT id, SUM(${m}) OVER (${clusterOrder} ROWS UNBOUNDED PRECEDING) AS running_total FROM ${t}`,
        `SELECT a.id, (SELECT SUM(b.${m}) FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) <= (a.opened_on, a.id)) FROM ${t} a`),
      frame: () => read(`Show id and the trailing average of ${m} over the current entry and up to ${alternate ? 'two previous entries' : 'one previous entry'} per ${g}. Read by opened_on then id, both ascending.`, 'id, trailing_average',
        `SELECT id, AVG(${m}) OVER (${clusterOrder} ROWS BETWEEN ${alternate ? 2 : 1} PRECEDING AND CURRENT ROW) AS trailing_average FROM ${t}`,
        `SELECT a.id, (SELECT AVG(v) FROM (SELECT b.${m} AS v FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) <= (a.opened_on, a.id) ORDER BY b.opened_on DESC, b.id DESC LIMIT ${alternate ? 3 : 2})) FROM ${t} a`),
      lag: () => read(`Show id and the change in ${m} from the previous entry at the same ${g}. Read by opened_on then id, both ascending. Give the first entry at each ${g} a NULL change.`, 'id, change',
        `SELECT id, ${m} - LAG(${m}) OVER (${clusterOrder}) AS change FROM ${t}`,
        `SELECT a.id, a.${m} - (SELECT b.${m} FROM ${t} b WHERE b.${g} = a.${g} AND (b.opened_on, b.id) < (a.opened_on, a.id) ORDER BY b.opened_on DESC, b.id DESC LIMIT 1) FROM ${t} a`),
      union: () => read(`Reconcile ${t} with ${archive}. Show ${g} and ${i}, including pairs found in either practice table. Show each pair only once.`, `${g}, ${i}`,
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
        ask: `Register the missing confirmation in ${s}. Use id ${newId}, pattern_id ${targetId}, confirmed ${limit} and recorded_on ${date}. Keep all the existing confirmations.`,
        ret: 'id, pattern_id, confirmed, recorded_on',
        sql: `INSERT INTO ${s} (id, pattern_id, confirmed, recorded_on) VALUES (${newId}, ${targetId}, ${limit}, '${date}');`,
        alternative: `INSERT INTO ${s} (recorded_on, confirmed, pattern_id, id) SELECT '${date}', ${limit}, id, ${newId} FROM ${t} WHERE code = '${targetCode}';`,
        check: `SELECT * FROM ${s} ORDER BY id`, writable: [s]
      }),
      update: () => ({
        ask: `Set ${a} to Rowan for every entry in ${t} with grade ${alternate ? 'salvage' : 'fine'} and ${m} of at least ${f.threshold}. Keep all other entries and columns as they are.`,
        ret: `id, ${a}`,
        sql: `UPDATE ${t} SET ${a} = 'Rowan' WHERE grade = '${alternate ? 'salvage' : 'fine'}' AND ${m} >= ${f.threshold};`,
        alternative: `UPDATE ${t} SET ${a} = 'Rowan' WHERE id IN (SELECT id FROM ${t} WHERE grade = '${alternate ? 'salvage' : 'fine'}' AND ${f.threshold} <= ${m});`,
        check: `SELECT id, ${a} FROM ${t} ORDER BY id`, writable: [t]
      }),
      delete: () => ({
        ask: `Remove expired confirmations from ${s} with recorded_on before ${date}. The confirmations on that date are still current.`,
        ret: 'id, pattern_id, recorded_on',
        sql: `DELETE FROM ${s} WHERE recorded_on < '${date}';`,
        alternative: `DELETE FROM ${s} WHERE NOT recorded_on >= '${date}';`,
        check: `SELECT id, pattern_id, recorded_on FROM ${s} ORDER BY id`, writable: [s]
      }),
      create: () => ({
        ask: `Create an empty table named ${intake}. Give it id as INTEGER PRIMARY KEY, code as required TEXT, and ${m} as a required INTEGER, in that order.`,
        ret: 'column name, type, required, primary key',
        sql: `CREATE TABLE ${intake} (${intakeFields});`,
        alternative: `CREATE TABLE ${intake} (id INTEGER, code TEXT NOT NULL, ${m} INTEGER NOT NULL, PRIMARY KEY (id));`,
        check: schemaCheck(intake), writable: [intake], objectType: 'table'
      }),
      constraints: () => ({
        ask: `Create ${intake} with id as INTEGER PRIMARY KEY, code as required unique TEXT, and ${m} as a required positive INTEGER, in that order. Start with an empty table. We’ll test it with a valid entry and with duplicates, blanks, and invalid amounts.`,
        ret: 'column name, type, required, primary key',
        sql: rules,
        alternative: `CREATE TABLE ${intake} (${intakeFields}, UNIQUE (code), CHECK (${m} >= 1)) STRICT;`,
        check: schemaCheck(intake), writable: [intake], objectType: 'table', constraintRows
      }),
      view: () => ({
        ask: `Create a live view named ${report} of ${t}. Show id, ${g} and ${m} for rows with ${m} of at least ${f.threshold}, in that column order. It must show new values when the source table changes.`,
        ret: `id, ${g}, ${m}`,
        sql: `CREATE VIEW ${report} AS SELECT id, ${g}, ${m} FROM ${t} WHERE ${m} >= ${f.threshold};`,
        alternative: `CREATE VIEW ${report} (id, ${g}, ${m}) AS SELECT id, ${g}, ${m} FROM ${t} WHERE ${f.threshold} <= ${m};`,
        check: `SELECT * FROM ${report} ORDER BY id`, checkColumns: true, writable: [], objectType: 'view',
        changeViewSource: `UPDATE ${t} SET ${m} = CASE id WHEN ${ids[0]} THEN ${f.threshold - 1} ELSE ${f.threshold + 4} END WHERE id IN (${ids[0]}, ${ids[2]});`
      }),
      index: () => ({
        ask: `Create a non-unique index named ${lookup} on ${t} with ${lookupColumns.split(',')[0]} ascending first and ${alternate ? m : 'opened_on'} descending next. Leave the records as they are.`,
        ret: 'sequence, column, descending, collation',
        sql: `CREATE INDEX ${lookup} ON ${t} (${lookupColumns});`,
        alternative: `CREATE INDEX "${lookup}" ON "${t}" (${lookupColumns.replace(',', ' ASC,')});`,
        check: `SELECT seqno, name, "desc", coll FROM pragma_index_xinfo('${lookup}') WHERE key = 1 ORDER BY seqno`, writable: [], objectType: 'index',
        additionalCheck: `SELECT "unique", partial FROM pragma_index_list('${t}') WHERE name = '${lookup}'`
      }),
      transaction: () => ({
        ask: `Make two corrections together in ${t}. In one transaction add ${increase} to ${m} for ids ${allowedChanges.join(' and ')}, then commit. In a second transaction add ${increase * 2} for ids ${rollbackChanges.join(' and ')}, then roll back. Leave every other value as it was.`,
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
    const opener = presentation === 'guided' ? 'Try this SQL example with practice data.' :
      presentation === 'practical' ? `Use this practice pattern for ${binding.fieldWork}.` :
      skillAssignments[sourceActivity] || dataset.commission;
    const writingNote = writing ? ' This exercise writes to a disposable copy.' : '';
    return {
      curriculum: true, id, presentationId: id, kind: writing ? 'dml' : 'read', r: concept.circle || 1,
      circle: concept.circle || 1, masteryCircle: concept.circle, conceptId, targetConceptIds: [conceptId],
      family: conceptId, title: concept.title, ask: `${opener} ${objective.ask}${writingNote}`,
      objective: {id: `${profession}.${conceptId}.${variant.id}`, text: objective.ask, deliverable: objective.ret, work: binding.fieldWork},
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
    const original = learning.annotate(source);
    if (!original) return null;
    const circle = Math.max(1, Math.min(8, original.r || 1));
    const target = [...original.concepts].reverse().find(id =>
      conceptById.get(id)?.circle === circle && (original.kind === 'dml' || circle !== 8 || id === 'union'));
    const conceptId = target || (original.kind === 'dml' ? 'update' : circle === 8 ? 'union' : 'select');
    const task = practiceForm(conceptId, profession, original.r, seed);
    if (!task) return null;
    const must = original.must?.filter(name => engine.usesMethod(engine.bare(task.sql), name));
    return {...task, must, tpl:original.tpl, family:original.family};
  }

  const writeSteps = `
CREATE TABLE shipping_rates (id INTEGER PRIMARY KEY, label TEXT NOT NULL, rate INTEGER NOT NULL);
INSERT INTO shipping_rates VALUES
  (1,'Local',2), (2,'Regional',3), (3,'Overnight',7),
  (4,'Economy',2), (5,'Priority',5), (6,'Pickup',1);
`;
  const stepCheck = 'SELECT id, label, rate FROM shipping_rates ORDER BY id';
  const practiceWrites = {
    801: ['insert', 'Add a shipping option numbered 7 named Standard, with rate 4.',
      "INSERT INTO shipping_rates VALUES (7,'Standard',4)", stepCheck],
    802: ['update', 'Set rate to 4 for every shipping option with rate below 3.',
      'UPDATE shipping_rates SET rate=4 WHERE rate<3', stepCheck],
    803: ['update', 'Set the rate of shipping option 2 to 4.',
      'UPDATE shipping_rates SET rate=4 WHERE id=2', stepCheck],
    804: ['delete', 'Remove every shipping option with rate below 3.',
      'DELETE FROM shipping_rates WHERE rate<3', stepCheck],
    805: ['constraints', 'Create delivery_zones with INTEGER zone_id as its primary key, a required TEXT carrier, and a required INTEGER rate.',
      'CREATE TABLE delivery_zones (zone_id INTEGER PRIMARY KEY, carrier TEXT NOT NULL, rate INTEGER NOT NULL)',
      `SELECT name,type,"notnull",pk FROM pragma_table_info('delivery_zones') ORDER BY cid`],
    806: ['insert', 'Add shipping option 7 Standard at rate 4, and shipping option 8 Deferred at rate 3.',
      "INSERT INTO shipping_rates VALUES (7,'Standard',4),(8,'Deferred',3)", stepCheck],
    808: ['update', 'Set the label of shipping option 1 to Local Express.',
      "UPDATE shipping_rates SET label='High Local' WHERE id=1", stepCheck],
    809: ['view', 'Create a view called low_rates. It should show id, label and rate for shipping options with rate up to 3.',
      'CREATE VIEW low_rates AS SELECT id,label,rate FROM shipping_rates WHERE rate<=3',
      'SELECT * FROM low_rates ORDER BY id'],
    810: ['index', 'Create an index called ix_shipping_rate on the rate column, lowest first.',
      'CREATE INDEX ix_shipping_rate ON shipping_rates (rate)',
      `SELECT name,"desc" FROM pragma_index_xinfo('ix_shipping_rate') WHERE "key"=1 ORDER BY seqno`],
    811: ['insert', 'Copy every shipping option with rate below 3. Add 10 to each copied id and keep the same label and rate.',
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
    const form = buildTask({conceptId, profession, seed, presentation:'guided'});
    if (!form) return null;
    const {kind, sql, check, setup, tables, columns, ret, kw, order, objective} = form;
    return {
      kind, sql, check, tables, columns, ret, kw, order, schemaOnly:true, practiceSetup:setup,
      ask:objective.text, hint:form.lesson.body, title:form.title, r, family:conceptId,
      lesson:{...form.lesson, example:objective.text}
    };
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
