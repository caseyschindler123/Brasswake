/* ===== CONTENT: skills, regions, contracts, bounties, bosses, rumors, rare gear ===== */
const Content = (() => {
  const dialogue = typeof TownDialogue==='undefined'?require('./town_dialogue'):TownDialogue;
  const REGN = ['Coast', 'Midlands', 'North'];

  const SKILLS = [
    { id: 'select', name: 'Selection', what: 'SELECT, columns, aliases, DISTINCT' },
    { id: 'sort', name: 'Sorting', what: 'ORDER BY, LIMIT' },
    { id: 'filter', name: 'Filtering', what: 'WHERE, AND/OR, IN, BETWEEN, LIKE, NULL' },
    { id: 'agg', name: 'Aggregation', what: 'COUNT, SUM, AVG, MIN, MAX' },
    { id: 'group', name: 'Grouping', what: 'GROUP BY, HAVING' },
    { id: 'join', name: 'Joining', what: 'JOIN ... ON, multi-table' },
    { id: 'outer', name: 'Outer Joins', what: 'LEFT JOIN, finding what is missing' },
    { id: 'expr', name: 'Expressions', what: 'CASE, COALESCE, ROUND, text functions' },
    { id: 'date', name: 'Chronomancy', what: 'Date parts and date arithmetic' },
    { id: 'sub', name: 'Subqueries', what: 'IN (SELECT), EXISTS, derived tables, UNION' },
    { id: 'cte', name: 'CTEs', what: 'WITH ... AS, multi-step queries' },
    { id: 'window', name: 'Windows', what: 'OVER, PARTITION BY, RANK, LAG, running totals' },
    { id: 'write', name: 'Scribing', what: 'INSERT, UPDATE, DELETE, CREATE' }
  ];

  const CIRCLE = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth'];
  const REGIONS = [
    { id: 1, name: 'Tallyport', sub: 'The harbor town', teaches: 'SELECT, ORDER BY, LIMIT, DISTINCT', skills: ["select","sort"], npc: 'Odalys Brine', role: 'Circle Master', x: 78, y: 84, blurb: 'Odalys teaches the First Circle. Hesper runs the dojo and Wex keeps the harbor.', circle: CIRCLE[1] },
    { id: 2, name: 'Brackwater', sub: 'The marsh', teaches: 'WHERE, AND/OR, IN, BETWEEN, LIKE, NULL', skills: ["filter"], npc: 'Ilse Fenn', role: 'Circle Master', x: 212, y: 168, blurb: 'Boardwalks connect the houses at high water. Ilse teaches the Second Circle and Pell runs the dojo.', circle: CIRCLE[2] },
    { id: 3, name: 'Haverly', sub: 'The golden hills', teaches: 'COUNT, SUM, AVG, GROUP BY, HAVING', skills: ["agg","group"], npc: 'Maud Tallow', role: 'Circle Master', x: 96, y: 262, blurb: 'Sheep graze above the lane to the chapel. Maud teaches the Third Circle and Sela runs the dojo.', circle: CIRCLE[3] },
    { id: 4, name: 'Four Fords', sub: 'Fishing town at the lake outlet', teaches: 'JOIN, LEFT JOIN, anti-joins, self-joins', skills: ["join","outer"], npc: 'Tobin Ash', role: 'Circle Master', x: 226, y: 352, blurb: 'Fishers bring their catch to the west market. Tobin teaches the Fourth Circle at the guildhall and Gus runs the dojo.', circle: CIRCLE[4] },
    { id: 5, name: 'Cinderwick', sub: 'The volcanic forge', teaches: 'CASE, COALESCE, text, dates, safe division', skills: ["expr","date"], npc: 'Brannoch Reeve', role: 'Circle Master', x: 88, y: 446, blurb: 'The smiths work beside the old cooling channels. Brannoch teaches the Fifth Circle and Ness runs the dojo.', circle: CIRCLE[5] },
    { id: 6, name: 'Kell', sub: 'The crystal caverns', teaches: 'Subqueries, EXISTS, derived tables, CTEs', skills: ["sub","cte"], npc: 'Nym Sable', role: 'Circle Master', x: 218, y: 538, blurb: 'The houses were cut from the rock around the Crystal Vaults. Nym teaches the Sixth Circle and Aurel runs the dojo.', circle: CIRCLE[6] },
    { id: 7, name: 'Highwatch', sub: 'The snowy mountain', teaches: 'OVER, PARTITION BY, RANK, LAG, running totals', skills: ["window"], npc: 'Maren Holt', role: 'Circle Master', x: 102, y: 632, blurb: 'The tower watch shelters below the exposed ridge. Maren teaches the Seventh Circle and Signe runs the dojo.', circle: CIRCLE[7] },
    { id: 8, name: 'Aldermoot', sub: 'Marble city, seat of the council', teaches: 'INSERT, UPDATE, DELETE, CREATE, UNION', skills: ["write"], npc: 'Bryn Okoro', role: 'Circle Master', x: 206, y: 724, blurb: 'Bryn teaches the Eighth Circle. Oswin runs the dojo, and the council meets in the marble hall.', circle: CIRCLE[8] }
  ];

  /* Existing exercise IDs keep their completion and reward receipts. */
  const exercisesByCircle = {
    1: ["select", "select", "sort", "limit", "distinct", "alias", "sort", "limit", "alias"],
    2: ["filter", "filter", "boolean", "in", "between", "like", "null", "null", "boolean", "between"],
    3: ["agg", "agg", "agg", "group", "group", "group", "having", "having", "agg", "group"],
    4: ['join', 'join', 'join', 'relation-alias', 'join', 'self', 'outer', 'outer', 'self', 'join', 'relation-alias', 'join'],
    5: ["case", "coalesce", "rounding", "text", "date", "date", "case", "date", "rounding", "rounding", "case"],
    6: ['sub', 'sub', 'correlated', 'exists', 'derived', 'cte', 'cte', 'correlated', 'cte', 'cte', 'cte'],
    7: ["rank", "partition", "partition", "window", "lag", "partition", "partition", "rank", "frame", "partition"],
    8: ["insert", "update", "update", "delete", "constraints", "insert", "union", "update", "view", "index", "insert"]
  };
  let exerciseCatalog;
  function regionalExercises() {
    const curriculum = typeof ProfessionCurriculum === 'undefined' ? require('./profession_curriculum.js') : ProfessionCurriculum;
    const skills = ['arms','fishing','healing','cartography','smith','carpentry','arcane','inscription'];
    return exerciseCatalog ||= Object.entries(exercisesByCircle).flatMap(([key, concepts]) => {
      const r = +key;
      return concepts.map((concept, i) => {
        const seed = r * 100 + i + 1;
        const task = r===8 && concept!=='union' ? curriculum.practiceWriteForm(seed) : curriculum.practiceForm(concept, skills[r-1], r, seed);
        return {id:'c'+seed, ...task};
      });
    });
  }

  /* Creatures, locks, workshops and timed bouts share locally generated forms. */
  const exerciseFamilies = [
    [['sort','Set the order'], ['limit','Keep the first rows'], ['distinct','One of each'], ['arithmetic','Calculate a value']],
    [['filter','Choose matching rows'], ['between','Stay within the range'], ['null','Find the blanks'], ['like','Match a pattern'], ['boolean','Combine conditions']],
    [['group','Measure each group'], ['agg','Count and total'], ['having','Keep qualifying groups'], ['agg','Totals and extremes']],
    [['join','Match records'], ['join','Link related records'], ['join','Connect tables'], ['outer','Keep unmatched rows']],
    [['case','Choose a label'], ['date','Compare dates'], ['date','Count the days'], ['coalesce','Use the first value']],
    [['sub','Find the threshold'], ['sub','Use an inner query'], ['exists','Check for a match'], ['cte','Name the steps']],
    [['rank','Rank by reach'], ['window','Measure over steps'], ['partition','Restart for each group'], ['lag','Compare the previous step']],
    [['update','Update a record'], ['delete','Remove a record'], ['insert','Add a record'], ['union','Combine two queries']]
  ];
  const exerciseMethods = {case:'casewhen',exists:'exists',cte:'cte',outer:'leftjoin',rank:'window',window:'window',partition:'window',lag:'window',union:'union'};
  const B = exerciseFamilies.flatMap((rows, area) => rows.map(([concept, title], index) => {
    const r = area+1, id = 'b'+(r*100+index+1);
    return {id,r,title,gen(random,profession='arms'){
      const curriculum = typeof ProfessionCurriculum === 'undefined' ? require('./profession_curriculum.js') : ProfessionCurriculum;
      const task = curriculum.practiceForm(concept,profession,r,random.int(1,1000000));
      const method = exerciseMethods[concept];
      return {...task,family:undefined,tpl:id,must:method?[method]:undefined};
    }};
  }));

  /* ---------- bosses: three phases, no hints, three hearts ---------- */
  const netLineSales = 'ol.qty * ol.unit_price * (1 - ol.discount)';
  const BOSSES = [
    { r: 1, id: 'boss1', name: 'Varrick Stone', epithet: 'Examiner of Tallyport', drop: 'u_b1', intro: dialogue.towns[0].boss.intro.join(' '), win: dialogue.towns[0].boss.victory.join(' '), phases: [
      R => { const d = R.pick([['DESC', 'longest'], ['ASC', 'shortest']]); return { ask: `Show each supplier’s name, market and lead time in days. Put the ${d[1]} lead time first.`, ret: 'name, market, lead_time_days', sql: `SELECT name, market, lead_time_days FROM suppliers ORDER BY lead_time_days ${d[0]}`, order: [2] }; },
      R => { const n = R.int(4, 7); return { ask: `List the names and unit prices of the ${n} items with the lowest unit_price. Put the cheapest first.`, ret: 'name, unit_price', sql: `SELECT name, unit_price FROM inventory_items ORDER BY unit_price LIMIT ${n}`, order: [1] }; },
      R => { const n = R.int(3, 5); return { ask: `Show the ${n} sales staff with the highest monthly salaries. Return each name and 12 times monthly_salary as annual_salary, highest first.`, ret: 'name, annual_salary', sql: `SELECT name, monthly_salary * 12 AS annual_salary FROM sales_staff ORDER BY annual_salary DESC LIMIT ${n}`, order: [1] }; }] },
    { r: 2, id: 'boss2', name: 'The Marsh Wraith', epithet: 'Examiner of Brackwater', drop: 'u_b2', intro: dialogue.towns[1].boss.intro.join(' '), win: dialogue.towns[1].boss.victory.join(' '), phases: [
      R => ({ ask: "Show the purchase ID, supplier ID and expected date for each purchase order with no received_date. Skip Cancelled purchase orders.", ret: 'purchase_id, supplier_id, expected_date', sql: "SELECT purchase_id, supplier_id, expected_date FROM purchase_orders WHERE received_date IS NULL AND status <> 'Cancelled'" }),
      R => { const g = R.pick(REGN), x = R.pick([2000, 3000, 4000]); return { ask: `List the names, tiers, and credit limits of Silver or Gold customer accounts in the ${g} region with a credit_limit of at least ${x}.`, ret: 'name, tier, credit_limit', sql: `SELECT name, tier, credit_limit FROM customer_accounts WHERE region = '${g}' AND tier IN ('Silver', 'Gold') AND credit_limit >= ${x}` }; },
      R => { const p = R.pick([['Iron', 5, 40], ['Steel', 10, 80], ['a', 30, 60]]); return { ask: `List the name and unit_price of items whose name contains "${p[0]}" and whose unit price is at least ${p[1]} and at most ${p[2]}. Put the cheapest first.`, ret: 'name, unit_price', sql: `SELECT name, unit_price FROM inventory_items WHERE name LIKE '%${p[0]}%' AND unit_price BETWEEN ${p[1]} AND ${p[2]} ORDER BY unit_price`, order: [1] }; }] },
    { r: 3, id: 'boss3', name: 'The Fell Hydra', epithet: 'Examiner of Haverly', drop: 'u_b3', intro: dialogue.towns[2].boss.intro.join(' '), win: dialogue.towns[2].boss.victory.join(' '), phases: [
      R => { const yr = R.pick(['2025', '2026']), n = yr === '2025' ? R.int(8, 10) : R.int(5, 7); return { ask: `Count the orders for each account in ${yr}. Show the account ID and count for each account with at least ${n} orders that year, with the largest count first.`, ret: 'account_id, order_count', sql: `SELECT account_id, COUNT(*) FROM sales_orders WHERE order_date BETWEEN '${yr}-01-01' AND '${yr}-12-31' GROUP BY account_id HAVING COUNT(*) >= ${n} ORDER BY COUNT(*) DESC`, order: [1] }; },
      R => { const n = R.int(4, 6); return { ask: `Count each account’s invoices dated 2026-01-01 or later and add up the amounts on those invoices. Show the account ID, invoice count, and total for the ${n} customer accounts with the largest totals, highest first.`, ret: 'account_id, invoice_count, total', sql: `SELECT account_id, COUNT(*), SUM(amount) AS total FROM billing_invoices WHERE invoice_date >= '2026-01-01' GROUP BY account_id ORDER BY total DESC LIMIT ${n}`, order: [2] }; },
      R => { const d = R.pick([0.05, 0.1, 0.15]); return { ask: `Count the different items that appear on an order line with a discount of ${d} or more. Return one number.`, ret: 'count', sql: `SELECT COUNT(DISTINCT item_id) FROM sales_order_lines WHERE discount >= ${d}` }; }] },
    { r: 4, id: 'boss4', name: 'The River Kraken', epithet: 'Examiner of Four Fords', drop: 'u_b4', intro: dialogue.towns[3].boss.intro.join(' '), win: dialogue.towns[3].boss.victory.join(' '), phases: [
      R => { const o = R.pick([1015, 1017, 1079, 1188, 1190, 1242]); return { ask: `List the line number, item name, and quantity for every line of order ${o}. Sort by line_no.`, ret: 'line_no, item name, qty', sql: `SELECT ol.line_no, i.name, ol.qty FROM sales_order_lines ol JOIN inventory_items i ON i.item_id = ol.item_id WHERE ol.order_id = ${o} ORDER BY ol.line_no`, order: [0] }; },
      R => { const g = R.pick(REGN); return { ask: `For each sales rep, total the shipped orders for customers in the ${g} region. Add the line totals, calculated as qty * unit_price * (1 - discount), and show each rep’s name and amount, largest first.`, ret: 'rep name, amount', sql: `SELECT e.name, SUM(${netLineSales}) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id JOIN customer_accounts c ON c.account_id = o.account_id JOIN sales_staff e ON e.staff_id = o.rep_id WHERE o.status = 'Shipped' AND c.region = '${g}' GROUP BY e.staff_id, e.name ORDER BY net_sales DESC`, order: [1] }; },
      R => R.pick([{ ask: "List the names of customer accounts with no invoices.", ret: 'name', sql: 'SELECT c.name FROM customer_accounts c LEFT JOIN billing_invoices i ON i.account_id = c.account_id WHERE i.invoice_id IS NULL' }, { ask: "List the names of items that have never appeared on a purchase order line.", ret: 'name', sql: 'SELECT i.name FROM inventory_items i LEFT JOIN purchase_order_lines pl ON pl.item_id = i.item_id WHERE pl.item_id IS NULL' }])] },
    { r: 5, id: 'boss5', name: 'The Brass Warden', epithet: 'Examiner of Cinderwick', drop: 'u_b5', intro: dialogue.towns[4].boss.intro.join(' '), win: dialogue.towns[4].boss.victory.join(' '), phases: [
      R => { const a = R.pick([8, 10, 12]), z = R.pick([30, 40, 50]); return { ask: `Group items by unit_price. Use 'Budget' below ${a}, 'Standard' from ${a} up to but below ${z}, and 'Premium' at ${z} or more. Show each band and its item count.`, ret: 'band, item count', sql: `SELECT CASE WHEN unit_price < ${a} THEN 'Budget' WHEN unit_price < ${z} THEN 'Standard' ELSE 'Premium' END AS band, COUNT(*) FROM inventory_items GROUP BY band` }; },
      R => { const yr = R.pick(['2025', '2026']); return { ask: `Calculate monthly sales for ${yr}. Include only months with shipped orders. For each shipped order, add up the line totals using qty * unit_price * (1 - discount). Show each month as YYYY-MM and its total sales, earliest first.`, ret: 'month, amount', sql: `SELECT strftime('%Y-%m', o.order_date) AS month, SUM(${netLineSales}) FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' AND o.order_date BETWEEN '${yr}-01-01' AND '${yr}-12-31' GROUP BY month ORDER BY month`, order: [0] }; },
      R => ({ ask: "Use invoices with a paid_date to calculate how long customers in each tier took to pay on average. Show each tier and its average days from invoice_date to paid_date, rounded to one decimal place.", ret: 'tier, avg_days', sql: 'SELECT c.tier, ROUND(AVG(julianday(i.paid_date) - julianday(i.invoice_date)), 1) FROM billing_invoices i JOIN customer_accounts c ON c.account_id = i.account_id WHERE i.paid_date IS NOT NULL GROUP BY c.tier' })] },
    { r: 6, id: 'boss6', name: 'The Lich of Kell', epithet: 'Examiner of Kell', drop: 'u_b6', intro: dialogue.towns[5].boss.intro.join(' '), win: dialogue.towns[5].boss.victory.join(' '), phases: [
      R => ({ ask: "List the name, category, and unit price of each item whose unit price is higher than the average for its category.", ret: 'name, category, unit_price', sql: 'SELECT name, category, unit_price FROM inventory_items i WHERE unit_price > (SELECT AVG(unit_price) FROM inventory_items i2 WHERE i2.category = i.category)' }),
      R => { const d = R.pick(['2026-03-01', '2026-04-01', '2026-05-01']); return { ask: `List the names of customer accounts with at least one order before ${d} and none on or after that date. Sort the names A to Z.`, ret: 'name', sql: `SELECT c.name FROM customer_accounts c WHERE EXISTS (SELECT 1 FROM sales_orders o WHERE o.account_id = c.account_id) AND NOT EXISTS (SELECT 1 FROM sales_orders o WHERE o.account_id = c.account_id AND o.order_date >= '${d}') ORDER BY c.name`, order: [0] }; },
      R => ({ ask: "For each category with shipped orders, add up the line totals using qty * unit_price * (1 - discount). Show the category and total for each result above the average category total, highest first.", ret: 'category, amount', sql: `WITH r AS (SELECT i.category, SUM(${netLineSales}) AS net_sales FROM sales_order_lines ol JOIN sales_orders o ON o.order_id = ol.order_id JOIN inventory_items i ON i.item_id = ol.item_id WHERE o.status = 'Shipped' GROUP BY i.category) SELECT category, net_sales FROM r WHERE net_sales > (SELECT AVG(net_sales) FROM r) ORDER BY net_sales DESC`, order: [1] })] },
    { r: 7, id: 'boss7', name: 'The Frost Sphinx', epithet: 'Examiner of Highwatch', drop: 'u_b7', intro: dialogue.towns[6].boss.intro.join(' '), win: dialogue.towns[6].boss.victory.join(' '), phases: [
      R => R.pick([{ ask: "Use RANK() to rank customer accounts by credit_limit within each tier. Give rank 1 to the highest limit in each tier, and show the tier, account name, credit limits, and rank.", ret: 'tier, name, credit_limit, rank', sql: 'SELECT tier, name, credit_limit, RANK() OVER (PARTITION BY tier ORDER BY credit_limit DESC) FROM customer_accounts', must: ['window'] }, { ask: "Use RANK() to rank items by stock_qty within each category. Give rank 1 to the largest quantity in each category, and show the category, name, stock quantities, and rank.", ret: 'category, name, stock_qty, rank', sql: 'SELECT category, name, stock_qty, RANK() OVER (PARTITION BY category ORDER BY stock_qty DESC) FROM inventory_items', must: ['window'] }]),
      R => { const yr = R.pick(['2025', '2026']); return { ask: `Show each month of ${yr} with shipped orders, that month’s sales and the running total. Use qty * unit_price * (1 - discount) for each shipped order line. Write the months as YYYY-MM and put the earliest first.`, ret: 'month, amount, running_total', sql: `WITH m AS (SELECT strftime('%Y-%m', o.order_date) AS month, SUM(${netLineSales}) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' AND o.order_date BETWEEN '${yr}-01-01' AND '${yr}-12-31' GROUP BY month) SELECT month, net_sales, SUM(net_sales) OVER (ORDER BY month) FROM m ORDER BY month`, order: [0], must: ['window'] }; },
      R => ({ ask: "Add up each shipped order’s line totals and find the largest order for each sales rep. Use qty * unit_price * (1 - discount) for each line. Show the rep_id, order ID and total for one order per rep.", ret: 'rep_id, order_id, total', sql: `WITH t AS (SELECT o.rep_id, o.order_id, SUM(${netLineSales}) AS total FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY o.rep_id, o.order_id), r AS (SELECT t.*, ROW_NUMBER() OVER (PARTITION BY rep_id ORDER BY total DESC) AS rn FROM t) SELECT rep_id, order_id, total FROM r WHERE rn = 1`, must: ['window'] })] },
    { r: 8, id: 'boss8', name: 'The Council', epithet: 'The Eighth Trial', drop: 'u_b8', intro: dialogue.towns[7].boss.intro.join(' '), win: dialogue.towns[7].boss.victory.join(' '), phases: [
      R => ({ ask: "Find the five customer accounts with the highest outstanding balances. For each account, use only invoices with no paid_date. Add up the differences between amount and amount_paid and find the earliest due_date. Show the account name, outstanding balance and earliest due date, highest outstanding balance first.", ret: 'name, outstanding_balance, first_due_date', sql: 'SELECT c.name, SUM(i.amount - i.amount_paid) AS outstanding_balance, MIN(i.due_date) FROM billing_invoices i JOIN customer_accounts c ON c.account_id = i.account_id WHERE i.paid_date IS NULL GROUP BY c.account_id, c.name ORDER BY outstanding_balance DESC LIMIT 5', order: [1] }),
      R => ({ ask: "Find items where discontinued is 0 and stock_qty is below reorder_point. Show the item and supplier names, the difference between reorder_point and stock_qty, and the total qty on Open purchase order lines. Use zero for items with no open purchase orders. Show the largest shortfall first.", ret: 'item name, supplier name, shortfall, quantity on open orders', sql: "SELECT i.name, v.name, i.reorder_point - i.stock_qty AS shortfall, COALESCE((SELECT SUM(pl.qty) FROM purchase_order_lines pl JOIN purchase_orders p ON p.purchase_id = pl.purchase_id WHERE pl.item_id = i.item_id AND p.status = 'Open'), 0) FROM inventory_items i JOIN suppliers v ON v.supplier_id = i.supplier_id WHERE i.discontinued = 0 AND i.stock_qty < i.reorder_point ORDER BY shortfall DESC", order: [2] }),
      R => ({ ask: "Rank sales reps by their total sales on shipped orders. Add up the line totals using qty * unit_price * (1 - discount). Show the name, order count, total and rank of each rep. Put the highest total first and give it rank 1.", ret: 'rep, order_count, net_sales, rank', sql: `WITH r AS (SELECT e.name, COUNT(DISTINCT o.order_id) AS order_count, SUM(${netLineSales}) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id JOIN sales_staff e ON e.staff_id = o.rep_id WHERE o.status = 'Shipped' GROUP BY e.staff_id, e.name) SELECT name, order_count, net_sales, RANK() OVER (ORDER BY net_sales DESC) FROM r ORDER BY net_sales DESC`, order: [2] }),
      R => ({ ask: "For each month with shipped orders, add up the line totals using qty * unit_price * (1 - discount). Show the month as YYYY-MM, the total and its percentage change since the previous month in the result. Round the change to one decimal place and use NULL for the first month. Put the earliest month first.", ret: 'month, amount, pct_change', sql: `WITH m AS (SELECT strftime('%Y-%m', o.order_date) AS month, SUM(${netLineSales}) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY month) SELECT month, net_sales, ROUND(100.0 * (net_sales - LAG(net_sales) OVER (ORDER BY month)) / LAG(net_sales) OVER (ORDER BY month), 1) FROM m ORDER BY month`, order: [0] })] }
  ];

  const trialBank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  for (const examiner of BOSSES) examiner.phases = examiner.phases.map(phase => rng =>
    trialBank.attach({kind:'read', r:examiner.r, title:examiner.name, ...phase(rng)}));

  /* ---------- tavern rumors: optional, one per region ---------- */
  const RUMORS = [
    { r:1, id:'rum1', drop:'u_r1', title:'The First Marker', ask:'Show the crop and bed number for the garden bed with the lowest number.', ret:'crop, bed', sql:'SELECT crop,bed FROM farm_records ORDER BY bed LIMIT 1', order:[1] },
    { r:2, id:'rum2', drop:'u_r2', title:'The Dry Bed', ask:'Show the bed number and crop for each row where care is Water.', ret:'bed, crop', sql:"SELECT bed,crop FROM farm_records WHERE care='Water'" },
    { r:3, id:'rum3', drop:'u_r3', title:'The Biggest Bundle', ask:'Add up the units for each crop. Show each crop and its total.', ret:'crop, units', sql:'SELECT crop,SUM(units) FROM farm_records GROUP BY crop' },
    { r:4, id:'rum4', drop:'u_r4', title:'Where the Trails Meet', ask:'Match rows from farm_records and feeding_signs by site. Show the bed number and sign for each match.', ret:'bed, sign', sql:'SELECT b.bed,s.sign FROM farm_records b JOIN feeding_signs s ON b.site=s.site' },
    { r:5, id:'rum5', drop:'u_r5', title:'The Early Chore', ask:'Show the bed number and a shift label for each row. Use Early for fewer than 9 minutes and Later for 9 minutes or more.', ret:'bed, shift', sql:"SELECT bed,CASE WHEN minutes<9 THEN 'Early' ELSE 'Later' END AS shift FROM farm_records" },
    { r:6, id:'rum6', drop:'u_r6', title:'Room to Grow', ask:'Show the bed number and crop for each row with more units than the average across all rows.', ret:'bed, crop', sql:'SELECT bed,crop FROM farm_records WHERE units>(SELECT AVG(units) FROM farm_records)' },
    { r:7, id:'rum7', drop:'u_r7', title:'The Last Step', ask:'For each crop, order the beds by bed number. Show each bed number and the units from the previous bed for that crop.', ret:'bed, previous_units', sql:'SELECT bed,LAG(units) OVER(PARTITION BY crop ORDER BY bed) FROM farm_records' },
    { r:8, id:'rum8', drop:'u_r8', title:'Both Sides of the Trail', ask:'List the sites from both practice tables. Show each site only once.', ret:'site', sql:'SELECT site FROM farm_records UNION SELECT site FROM feeding_signs' }
  ];

  /* ---------- named rares ---------- */
  const U = [
    ['u_b1', "Examiner's Monocle", 'charm', 'legendary', { learn: 8, xp: 4 }, 'Varrick Stone carried this spare lens in a case behind his slate.'],
    ['u_b2', 'Wraithbane Ring', 'ring', 'legendary', { luck: 10, learn: 5 }, 'A circle woven from reeds gathered by the Examiner’s stones.'],
    ['u_b3', 'Hydra-Tooth Charm', 'tome', 'legendary', { xp: 12, gold: 8 }, 'The old counting room kept this tooth near the scale. The clerks say the Hydra gave it to them after a disputed examination.'],
    ['u_b4', 'Kraken-Hide Cloak', 'cloak', 'legendary', { learn: 12, luck: 6 }, 'Bly’s predecessor made this from a piece of hide the ferrymen found against the pilings.'],
    ['u_b5', "Warden's Mainspring", 'charm', 'legendary', { xp: 15, gold: 10 }, 'The forge fitted this spring to the Brass Warden before they widened its examination case.'],
    ['u_b6', "The Lich's Phylactery", 'ring', 'legendary', { learn: 15, xp: 10 }, 'A narrow ring turns inside a wider one. The Lich kept it beside the spare key to its desk.'],
    ['u_b7', 'Sphinx-Feather Quill', 'quill', 'legendary', { learn: 20, xp: 10, luck: 10 }, 'The watch clerk cut this nib from a feather the Sphinx left on the examination board.'],
    ['u_b8', "The Council's Seal", 'charm', 'legendary', { xp: 15, gold: 15, learn: 15, luck: 15 }, 'The Council presents this seal when it records the final mark of the Trials.'],
    ['u_r1', 'Tidewater Quill', 'quill', 'epic', { gold: 8, xp: 4 }, 'A gull feather trimmed in the Tallyport counting room. Dark ink still shows along the cut.'],
    ['u_r2', 'Fenlight Charm', 'charm', 'epic', { luck: 8 }, 'A piece of green glass from a signal lamp, set in a frame small enough to wear.'],
    ['u_r3', "Shepherd's Ring", 'ring', 'epic', { xp: 10 }, 'The band has a row of small grooves cut into it.'],
    ['u_r4', "Roadwarden's Mantle", 'cloak', 'epic', { gold: 12 }, 'A road warden wore this on the morning watch. The shoulder is patched where her bag rubbed the cloth.'],
    ['u_r5', 'Tome of True Measures', 'tome', 'epic', { learn: 10 }, 'The forge kept this book of conversions beside the scales used to weigh a buyer’s metal.'],
    ['u_r6', 'Kell Key Ring', 'ring', 'epic', { luck: 12 }, 'Small keys from an old chapel cupboard. The priest kept them after the lock was replaced.'],
    ['u_r7', 'Spire-Glass Lens', 'charm', 'epic', { learn: 12, luck: 5 }, 'The tower keepers ground this lens from a piece of the old east window.'],
    ['u_r8', "Scrivener's Mantle", 'cloak', 'epic', { xp: 12, learn: 8 }, 'The dark cloth of this mantle hides the ink stains on the cuffs.'],
    ['u_w1', 'Barnacled Inkwell', 'tome', 'rare', { gold: 6 }, 'Salt and small barnacles cover the brass around the well. It was dredged up when the pump room flooded.'],
    ['u_w2', 'Bog-Iron Signet', 'ring', 'rare', { xp: 7 }, 'The lockkeeper used this iron ring to stamp wax on the gateside record book.'],
    ['u_w3', 'Tallowlight Candle', 'charm', 'rare', { learn: 7 }, 'A candle left beside a marker in the barrows. It has been wrapped in cloth to keep its wick dry.'],
    ['u_w4', 'Waystone Quill', 'quill', 'rare', { xp: 8, luck: 4 }, 'The small stone pen comes from a marker the road crew replaced at the ford.'],
    ['u_w5', 'Cinderglass Lens', 'charm', 'epic', { luck: 10, gold: 5 }, 'This lens came from a piece of forge glass that cooled unbroken in the old works.'],
    ['u_w6', 'Gravedust Tome', 'tome', 'epic', { learn: 10, xp: 6 }, 'This book from the Crystal Vaults was cleaned and rebound. Fine white dust remains on some of the pages.'],
    ['u_w7', "Stormcaller's Cloak", 'cloak', 'epic', { luck: 12, gold: 8 }, 'The frost watch brought this heavy cloak along when it had to repair the tower instruments.'],
    ['u_w8', 'Quill of the First Scribe', 'quill', 'legendary', { xp: 14, learn: 14 }, 'The reading room catalog lists this among the oldest pens in Aldermoot. Its nib has been replaced many times.']
  ].map(([id, name, slot, rarity, stats, lore]) => ({ id, name, slot, rarity, stats, lore, unique: true }));


  // Witnesses remember the work they did with Ilva.
  const SAY = [
    ["“Ilva used to bring Corin here on cold mornings. They’d unroll the mat together before training.”","“I packed Ilva some bread for her trip north. She gave half of it to someone on the dock before she left.”","“I was on the dock when the Marigold brought Ilva in. Wenna Tull was the captain back then.”"],
    ["“Ilva held a loose board in place with her boot while I got a hammer. We wanted to fix it before the tide came in.”","“I took Ilva out to the old lockhouse. My hand cramped up on the way, so she helped me steer.”","“Ilva always waited on the boardwalk while I tied up the boat. I was still learning how to do the knots.”"],
    ["“Ilva helped me fix a gate after one of the hinges came off. She found a stone to rest the gate on while I worked.”","“Ilva came to the chapel to learn how to pronounce the old shipwright’s name.”","“Ilva came out in the rain with me to look for a lost lamb. She held the lantern low so I could see where I was stepping.”"],
    ["“I lent Ilva my walking stick when the river was high. She waited for me to come back so she could return it.”","“I offered Ilva a seat on a wagon. She waited on the far bank until the other passenger got across.”","“I took Ilva north on the ferry. She stayed seated until I’d tied up.”"],
    ["“Ilva held one end of an iron bar while I bent the other. I couldn’t see her through the smoke, so I waited until she had a firm grip.”","“I made Ilva a buckle. She wanted the strap long enough for whoever wore it to adjust the fit.”","“The bellows got stuck. Ilva waited for me to fix the hinge before she tried the handle again.”"],
    ["“Ilva wanted to know which tunnel carried the sound of a hammer farther. We tried it in both tunnels.”","“Ilva paid me to show her where the tunnels get narrow. The Sentinel’s a long way below town. Take a light and watch your step.”","“Ilva left her lantern by the chapel door on her way north. I’ve kept it there in case she comes back for it.”"],
    ["“Ilva and I took turns standing watch on the windy side of the tower. We were both there until dawn.”","“Ilva asked if I could open the shutter from either side. I’ve since fitted a second handle.”","“I lent Ilva a coat. She walked back over the ridge to return it even though I’d have been happy for her to keep it.”"],
    ["“Ilva visited the old archive here. She helped carry the blankets back upstairs before she left.”","“I saw Ilva on the archive stairs. She moved over so I could use the rail and asked me which passage was dry.”","“Ilva was planning to take the coast road home. It’s a longer trip, so I told her which inns stay open late.”"],
  ];
  const JOURNAL = [
    "“Corin left the mat rolled up by the door. I can carry it by myself now, but I still expect him to pick up the other end.” — I. Thorne",
    "“Pell held the boat steady while I climbed out. It was only when I got home that I realized I’d forgotten to thank him.” — I. Thorne",
    "“We stayed late to fix the gate. A lamb stood in the opening until we finished, then walked through on its own.” — I. Thorne",
    "“A man lent me his staff to cross the river. I tested the water with it and decided to rest on the bank for a while.” — I. Thorne",
    "“Ysolt showed me where to put my hands before we lifted the bar. It took both of us to get it back on the bench.” — I. Thorne",
    "“I counted my steps in the dark until I heard Orrin calling from around the bend. After that we took turns holding the light so the other person could work.” — I. Thorne",
    "“I sat by Calla’s window until dawn. On my way down, I stopped to let a man finish clearing the stairs. There wasn’t room for both of us to pass.” — I. Thorne",
    "“I found more blankets than we could use in the archive. I’ll leave the dry ones where the road crew can find them and take the coast road home.” — I. Thorne"
  ];
  const GOSSIP = [
    "“When you tie up a boat, leave enough room to slip a finger under the rope. It’ll tighten as the boat moves.”",
    "“My brother taught me to put my heel down first when the boards are wet. I find it easier to keep my balance that way.”",
    "“My neighbour’s son is learning SQL. Yesterday he lifted a full bucket of water with one finger.”",
    "“I try each new cut on a scrap of wood first. Last week that saved a good piece of ash.”",
    "“I saw a gilded creature by the road. I’ve heard they carry rare pages for the Book of Arms.”",
    "“I found an old chest by the fence. I’d have missed it if I’d stayed on the road.”",
    "“I met a woman carrying loose journal pages this spring. She left one under a stone by a signpost.”",
    "“There’s a keeper on the last floor of each vault. To open the chest, collect the seals on the earlier floors and defeat the keeper.”"
  ];

  /* ---------- the living world: monsters, materials, dungeons, rivals, roles, recipes ---------- */
  const MATS = { 1: 'Salt Crystal', 2: 'Bog Iron', 3: 'Fell Gold', 4: 'Waystone Chip', 5: 'Slag Glass', 6: 'Glimmer Shard', 7: 'Frost Shard', 8: 'Black Ink' };
  const MONSTERS = {
    b101: ['Wharf Rat', 'A gray rat that nests in the coils of rope along the wharf.'],
    b102: ['Harbor Gull', 'A gull that looks for scraps on the pier and follows fishing boats into the harbor.'],
    b103: ['Shore Crab', 'A red crab from the shallows. It shelters under rocks when the tide goes out.'],
    b104: ['Violet Imp', 'A small purple creature from the thicket. The farmers blame it for missing hens.'],
    b201: ['Marsh Goblin', 'A goblin that digs in the shallows for pieces of bog iron.'],
    b202: ['Bog Leech', 'A large leech from the pools between the reed beds.'],
    b203: ['Pale Mite', 'A pale mite that is hard to spot against the dry reeds.'],
    b204: ['Dusk Moth', 'A moth with eye markings on its wings. Its wings are as wide as a dinner plate.'],
    b205: ['Fen Toad', 'A large toad that nests in muddy pools.'],
    b301: ['Hill Gremlin', 'A gremlin that hides seeds and bits of metal in the hill grass.'],
    b302: ['Gold Slug', 'A heavy slug with a yellow shell. It leaves a wide trail on wet ground.'],
    b303: ['Fell Hawk', 'A hawk that nests on exposed rocks above the pastures.'],
    b304: ['Hill Wisp', 'A point of cold light drifting close to the ground.'],
    b401: ['Road Bandit', 'A robber who waits by the roads connecting the river crossings.'],
    b402: ['Peddler Shade', 'The shade of a peddler who still carries their pack.'],
    b403: ['Grey Wolf', 'A wolf that hunts along the edges of the woods.'],
    b404: ['Lantern Ghost', 'An empty lantern that drifts above the riverbank.'],
    b501: ['Slag Golem', 'A figure of hardened slag from the old forge.'],
    b502: ['Ember Moth', 'A moth with wings the color of hot ash.'],
    b503: ['Brass Beetle', 'A beetle with a brass-colored shell and a broad head.'],
    b504: ['Cinder Spider', 'A spider that strings its webs between rocks near the forge vents.'],
    b601: ['Cave Ghoul', 'A pale cave hunter that waits near the cavern passages.'],
    b602: ['Violet Shade', 'A shadow visible where the cavern light falls on crystal.'],
    b603: ['Deep Shade', 'A dense shadow from the lower caverns.'],
    b604: ['Barrow Golem', 'Clumps of moss cling to the stone shoulders of this golem.'],
    b701: ['Frost Harpy', 'A harpy from the crags above the high road.'],
    b702: ['Ice Wisp', 'A patch of light moving across the snow.'],
    b703: ['Spire Gargoyle', 'A stone figure from the tower walls.'],
    b704: ['Snow Ghost', 'A figure that casts no shadow on the snow.'],
    b801: ['Ink Ooze', 'A low pool of ink that moves over the ground.'],
    b802: ['Paper Wraith', 'Loose blank pages that move together like a single body.'],
    b803: ['Gilt Sprite', 'A small sprite flecked with gilt from the edges of the books.'],
    b804: ['Tome Golem', 'A figure made of discarded books, held together by their bindings.']
  };
  const DUNGEONS = [
    { r: 1, name: 'The Bilge Vaults', blurb: 'Floodgates divide the old harbor cellars from a court beneath them. Corin Hale, Tallyport’s champion, died down here when he went too deep on his own.' },
    { r: 2, name: 'The Sunken Sluice', blurb: 'An abandoned lockhouse opens into water channels and an old reservoir. The Reed Guardian keeps the voyages register in the gatehouse.' },
    { r: 3, name: 'The Old Barrows', blurb: 'Burial halls wind beneath the hills. The Barrow King guards the town rolls in Kings’ Passage.' },
    { r: 4, name: 'The Tanglewarren', blurb: 'The passages fork under the woods and meet again below the farmland. The Tunnel Wyrm guards the lost crew lists.' },
    { r: 5, name: 'Slagdeep', blurb: 'The old furnaces and vent tunnels descend to the crucible. The Slag Golem keeps the storm records there.' },
    { r: 6, name: 'The Crystal Vaults', blurb: 'Crystal caverns surround mirror wells and a chamber deep beneath them. The Crystal Sentinel guards the register of strangers.' },
    { r: 7, name: 'The Ice Halls', blurb: 'Passages cut by wind and cold lead to the Winter Court. The Frost Warden keeps the old reports of lights at sea.' },
    { r: 8, name: 'The Sealed Stacks', blurb: 'The old reading rooms lie beyond the Clockwork Archivist. The Aldermoot dojo also keeps a key to the upper archive.' }
  ];
  const RIVALS = [
    { r: 1, name: 'Dregan Vosk', of: 'Ironwake' },
    { r: 2, name: 'Sister Calloway', of: 'the Reedbinder Order' },
    { r: 3, name: 'Old Pell Marrow', of: 'the Nine Hills' },
    { r: 4, name: 'Jessamy Crane', of: 'the Longroad' },
    { r: 5, name: 'Master Ilgrave', of: 'Cinderwick' },
    { r: 6, name: 'The Archivist Under', of: 'nowhere anyone has heard of' },
    { r: 7, name: 'Lady Oriel Vant', of: 'the Spire Concord' },
    { r: 8, name: 'Scrivener Hale Quarto', of: 'the Chancery' }
  ];
  const ROLES = [
    { id: 'warden', name: 'Warden', perk: 'You get an extra heart in dungeons and gate fights. Monsters drop one extra material.' },
    { id: 'cutpurse', name: 'Cutpurse', perk: 'You can steal from rival duelists and creatures carrying valuables. You get one attempt and no hints, with a larger reward and +15% luck.' },
    { id: 'artificer', name: 'Artificer', perk: 'Recipes cost 30% fewer materials. Stall prices are 20% lower.' },
    { id: 'sage', name: 'Sage', perk: '+20% skill gain. The first hint on any task is free.' }
  ];
  const RECIPES = [
    { id: 'scroll', name: 'Hint Scroll', mats: 3, sigils: 0, makes: 'Use this scroll for one hint on a task that allows hints.' },
    { id: 'tonic', name: 'Healing Draught', mats: 5, sigils: 0, makes: 'Restores 30 health, in or out of a fight.' },
    { id: 'uncommon', name: 'Fine gear', mats: 6, sigils: 0, gear: true, makes: 'An uncommon item for the chosen slot.' },
    { id: 'rare', name: 'Superior gear', mats: 12, sigils: 1, gear: true, makes: 'A rare item for the chosen slot.' },
    { id: 'epic', name: 'Exquisite gear', mats: 20, sigils: 4, gear: true, makes: 'An epic item for the chosen slot.' },
    { id: 'legendary', name: 'Mythic gear', mats: 30, sigils: 12, gear: true, minR: 5, makes: 'You can make a legendary item for the chosen slot in Cinderwick or a later Circle.' }
  ];
  const FOLK = [
    [["Odalys Brine","Master of the First Circle"],["Pim Underhill","Novice"],["Wex Carrow","Harbormaster"]],
    [["Ilse Fenn","Master of the Second Circle"],["Hob Sedge","Novice"],["Tam Osk","Reedwarden"]],
    [["Maud Tallow","Master of the Third Circle"],["Abbot Fenwright","Keeper of the fell chapel"],["Tessaly Roe","Shepherd"]],
    [["Tobin Ash","Master of the Fourth Circle"],["Corwin Dale","Crossing hand"],["Bly Hobb","Wagonmaster"]],
    [["Brannoch Reeve","Master of the Fifth Circle"],["Ysolt Karn","Forgemistress"],["Sefa Lund","Forge apprentice"]],
    [["Nym Sable","Master of the Sixth Circle"],["Orrin Dusk","Crystal cutter"],["Marrow Pike","Deacon of the deep chapel"]],
    [["Maren Holt","Master of the Seventh Circle"],["Calla Vane","Tower keeper"],["Watch runner","Highwatch relief"]],
    [["Bryn Okoro","Master of the Eighth Circle"],["Lune Farrow","Junior clerk"],["Petra Voss","Council clerk"]]
  ];
  const TAVERNS = ["The Brass Anchor","The Sunken Reed","The Golden Fleece","The Waystone","The Crucible","The Glowworm","The Warm Hearth","The Blotted Page"];
  const HUES = { 1: '#5fb8c9', 2: '#8cc46a', 3: '#d3a84c', 4: '#dd9254', 5: '#e06a50', 6: '#a98be6', 7: '#7fb6f2', 8: '#ece5d0' };


  for (const item of U) {
    const circle = Number(item.id.slice(3));
    const source = item.id[2];
    item.src = source === 'b' ? 'Earn '+REGIONS[circle - 1].name+'’s mark'
      : source === 'r' ? 'Rumor in ' + REGIONS[circle - 1].name
      : 'Rare chest find in ' + DUNGEONS[circle - 1].name;
  }
  // books and pages: what you can do is what is written in your books
  const BOOKS = { arms: { name: 'Book of Arms', what: 'Strikes for sword, rapier and bow', verb: 'Strike', k: 'a' }, spell: { name: 'Spellbook', what: 'Spells, cast with Magery', verb: 'Cast', k: 's' }, shadow: { name: 'Book of Shadows', what: 'Tricks for Stealing', verb: 'Steal', k: 'h' }, craft: { name: 'Pattern Book', what: 'Patterns for the workbench', verb: 'Craft', k: 'c' } };
  const PN = { arms: [['Strike', 'Feint', 'Cleave', 'Riposte', 'Hammerblow', 'Undercut', 'Whirl', 'Final Stroke'], ['Twin Strike', 'Viper Feint', 'Reaping Cleave', 'Mirror Riposte', 'Forge Hammer', 'Deep Undercut', 'Storm Whirl', 'Kingsfall']],
    spell: [['Spark', 'Frost Dart', 'Sunlance', 'Chain Bolt', 'Fireball', 'Crystal Shard', 'Blizzard', 'Rewrite'], ['Ward Spark', 'Rime Ward', 'Sunward', 'Stormward', 'Emberward', 'Prism Ward', 'Whiteout', 'Unwrite']],
    shadow: [['Lift', 'Dip', 'Palm', 'Shadow Step', 'Distraction', 'Mirror Hand', 'Ghost Touch', 'Clean Sweep'], ['Quick Lift', 'Soft Dip', 'Sure Palm', 'Long Shadow', 'Loud Distraction', 'Second Hand', 'Cold Touch', 'Vanishing Sweep']],
    craft: [['Plain Work', 'Riveting', 'Gilding', 'Jointing', 'Tempering', 'Faceting', 'Frost-Quench', 'Inscription'], ['Fine Work', 'True Riveting', 'Bright Gilding', 'Hidden Joint', 'Master Temper', 'Perfect Facet', 'Deep Quench', 'Master Inscription']] };
  const RARE = { arms: 'You get one extra swing each round.', spell: 'The creature makes one fewer attack each round.', shadow: 'You get +15 on the stealing roll.', craft: 'You’re more likely to make an exceptional item.' };
  const PAGES = [];
  for (const b of Object.keys(BOOKS)) for (let c2 = 1; c2 <= 8; c2++) for (const rare of [0, 1]) PAGES.push({ id: BOOKS[b].k + c2 + (rare ? 'r' : ''), book: b, c: c2, rare, name: PN[b][rare][c2 - 1], price: c2 === 1 ? 10 : 40 * c2 - 20, note: rare ? RARE[b] : '',
    src: !rare ? 'Sold by ' + FOLK[c2 - 1][0][0] + ' in ' + REGIONS[c2 - 1].name : b === 'arms' ? 'Carried by armed gilded creatures around ' + REGIONS[c2 - 1].name : b === 'spell' ? (c2===1?'In the starter chest or the deeper vault chest of ':'In the vault chest at the bottom of ') + DUNGEONS[c2 - 1].name : b === 'shadow' ? 'Stolen from ' + RIVALS[c2 - 1].name + ', a rival duelist in ' + REGIONS[c2 - 1].name : 'Tavern challenge prize at ' + TAVERNS[c2 - 1] });
  const FOLKN = ['Fisher', 'Porter', 'Baker', 'Weaver', 'Farmer', 'Cooper', 'Mason', 'Herder', 'Tinker', 'Miller', 'Carter', 'Chandler'];

  // where each creature lives, and which ones come for you
  const HAB = { b101: 'coast', b102: 'coast', b103: 'coast', b104: 'forest', b201: 'water', b202: 'water', b203: 'forest', b204: 'forest', b205: 'water', b301: 'open', b302: 'open', b303: 'rock', b304: 'rock', b401: 'road', b402: 'road', b403: 'forest', b404: 'water',
    b501: 'rock', b502: 'open', b503: 'open', b504: 'rock', b601: 'rock', b602: 'water', b603: 'forest', b604: 'open', b701: 'rock', b702: 'open', b703: 'rock', b704: 'forest', b801: 'water', b802: 'road', b803: 'forest', b804: 'open' };
  const HUNT = { b104:1, b201:1, b202:1, b301:1, b304:1, b401: 1, b403: 1, b504: 1, b601: 1, b603: 1, b701: 1, b402:1, b404:1, b501:1, b602:1, b604:1, b703:1, b704:1, b801:1, b802:1, b804:1 };

  /* ---------- voices. Vendors say one line and open their wares. Masters explain. Townsfolk talk about their day. The story sits with the masters, the rivals and one witness a town. ---------- */
  Object.assign(MONSTERS, { a1: ['Rabbit', 'Harmless. Drops meat.'], a2: ['Deer', 'Runs if you get close. Drops meat and a hide.'], a3: ['Wild Boar', 'Fights back hard. Drops meat and a hide.'], a4: ['Fox', 'Quick and small. Drops a hide.'], a5: ['Pheasant', 'Harmless. Drops meat.'], a6: ['Mountain Goat', 'Lives on the rocks. Drops meat and a hide.'], a7: ['Wild Sheep', 'Harmless. Drops meat and a hide.'], a8: ['Snow Hare', 'Hard to see in snow. Drops meat.'], a09: ['Harbour Seal', 'Harmless. Drops meat and a hide.'], a10: ['Pelican', 'Harmless. Drops meat.'], a11: ['Dock Cat', 'Quick and small. Drops a hide.'], a12: ['Oystercatcher', 'Harmless. Drops meat.'], a13: ['Grey Heron', 'Harmless. Drops meat.'], a14: ['River Otter', 'Quick and small. Drops a hide.'], a15: ['Bullfrog', 'Harmless. Drops meat.'], a16: ['Mallard', 'Harmless. Drops meat.'], a17: ['Hill Ram', 'Fights back hard. Drops meat and a hide.'], a18: ['Badger', 'Fights back hard. Drops a hide.'], a19: ['Grey Partridge', 'Harmless. Drops meat.'], a20: ['Stoat', 'Quick and small. Drops a hide.'], a21: ['Hedgehog', 'Harmless. Drops meat.'], a22: ['Barn Owl', 'Harmless. Drops meat.'], a23: ['Greylag Goose', 'Harmless. Drops meat.'], a24: ['Brown Hare', 'Quick and small. Drops meat.'], a25: ['Fire Salamander', 'Harmless. Drops a hide.'], a26: ['Raven', 'Harmless. Drops meat.'], a27: ['Rock Lizard', 'Harmless. Drops a hide.'], a28: ['Mouflon', 'Fights back hard. Drops meat and a hide.'], a29: ['Horseshoe Bat', 'Harmless. Drops nothing.'], a30: ['Olm', 'Harmless. Drops nothing.'], a31: ['Cave Cricket', 'Harmless. Drops nothing.'], a32: ['Cave Mole', 'Harmless. Drops a hide.'], a33: ['Arctic Fox', 'Quick and small. Drops a hide.'], a34: ['Snow Hare', 'Harmless. Drops meat.'], a35: ['Elk', 'Fights back hard. Drops meat and a hide.'], a36: ['Ptarmigan', 'Harmless. Drops meat.'], a37: ['White Pigeon', 'Harmless. Drops meat.'], a38: ['Peacock', 'Harmless. Drops meat.'], a39: ['Swan', 'Fights back hard. Drops meat.'], a40: ['Stray Terrier', 'Fights back hard. Drops a hide.'], l17: ['Goblin Miner', 'Digs in with others. Drops materials.'], l18: ['Goblin Slinger', 'Throws from the back. Drops materials.'], l19: ['Rock Troll', 'Slow and strong. Drops materials.'], l20: ['Troll Warchief', 'Leads the hollow. Drops a rare item.'], l21: ['Winter Wolf', 'Hunts in packs. Drops a hide.'], l22: ['Snow Lynx', 'Strikes from cover. Drops a hide.'], l23: ['Yeti', 'Slow and strong. Drops a hide.'], l24: ['Great White Wolf', 'Leads the den. Drops meat and a hide.'], l25: ['Animated Armor', 'Marches on guard. Drops materials.'], l26: ['Brass Crossbow Automaton', 'Shoots from range. Drops materials.'], l27: ['Marble Sentinel', 'Slow and strong. Drops materials.'], l28: ['Brass Marshal', 'Commands the barracks. Drops materials.'], l29: ['Ink Hound', 'Runs ahead of the wardens. Drops a hide.'], l30: ['Cloaked Archivist', 'Casts from behind. Drops materials.'], l31: ['Archivist Guard', 'Holds the line. Drops materials.'], l32: ['Chief Archivist', 'Leads the wardens. Drops a rare item.'] });
  const WILD = {'1':[['a09','coast'],['a10','coast'],['a11','coast'],['a12','coast']],'2':[['a13','water'],['a14','water'],['a15','water'],['a16','water']],'3':[['a17','open'],['a18','open'],['a19','open'],['a20','open']],'4':[['a21','open'],['a22','forest'],['a23','water'],['a24','open']],'5':[['a25','rock'],['a26','rock'],['a27','rock'],['a28','rock']],'6':[['a29','rock'],['a30','water'],['a31','rock'],['a32','rock']],'7':[['a33','open'],['a34','open'],['a35','forest'],['a36','open']],'8':[['a37','road'],['a38','open'],['a39','water'],['a40','road']]};   // regional wildlife by habitat, picked in place of the common animals
  // Extra surface encounters keep their own identities. Bounties, dungeon
  // templates and regional jobs still refer to the original authored lists.
  const wildlife = typeof WildernessSpecies === 'undefined' ? require('./wilderness_species') : WildernessSpecies;
  for (const row of Object.values(wildlife.species)) {
    if (!Object.hasOwn(MONSTERS,row.id)) MONSTERS[row.id]=[row.name,row.habitat];
  }
  const TALK = {
    m: dialogue.towns.map(({circle})=>[circle.opening,circle.repeat,circle.practice,circle.onward]),
    s: dialogue.towns.map(({locals})=>locals.map(([opening])=>opening)),
    rival: [
      "“I’m Dregan Vosk, from Ironwake. After Corin died, I didn’t think Tallyport would send another fighter. Are you here for a duel?”",
      "“I’m Sister Calloway. I fight for the Reedbinder Order. I’ve got a few minutes before I’m due back at the sick house. Would you like a bout?”",
      "“I’m Pell Marrow. I’ve entered four times, and my daughter says I keep making the same mistakes. Would you practise with me?”",
      "“I’m Jessamy Crane, from the Longroad. How about a friendly duel? I’ll put some gold on it.”",
      "“Call me Ilgrave. The smiths have been arguing over who’d win a fight between us. Would you like to find out?”",
      "“They call me the Archivist Under. I’d rather keep my name to myself. Are you up for a duel?”",
      "“I’m Lady Oriel Vant. I’ve trained here since I was a child. Let’s see what you can do.”",
      "“I’m Hale Quarto, from the Chancery. I spent the morning setting up benches for the council. I’d like to get some exercise. How about a duel?”"
    ],
    again: ["“Thanks for coming back.”","“Nice to see you again.”","“Hello again! How have you been?”"],
    place: ["“There’s always work on the docks, even when bad weather closes the harbour. If you get back late, look for the light in the tavern window.”","“The boardwalks connect the houses over the water. Stay on them in town. The reed cutters know the paths farther out.”","“Most families here raise sheep or work in the counting rooms. Hawks nest on the hills outside town.”","“Wagons bring wool and food through here. Watch out for wolves and bandits beyond the fields.”","“The forge runs all day. Stay away from the vents. Spiders nest around them.”","“Most people here leave their lamps at home unless they’re going into the caves beyond the houses.”","“On clear nights the watch can see all the way to the sea from here. Take a warm coat if you’re heading into the mountains.”","“The council meets in the hall above the city. The old records are kept in the rooms underneath.”"],
    tav: ["“There’s a table by the stove. Please leave your boots on the mat if you’ve just come from the pier.”","“There’s room by the railing. Watch your step near the water.”","“The mutton’s ready. If you’d rather wait for the pie, can I bring you something to drink?”","“Could you put your pack under the bench? We’ll need room for two wagon crews soon.”","“We’ve got water if you need to cool off after work at the forge. There’s a quiet table upstairs.”","“It gets noisy down here when a shift ends. Would you like a quiet table upstairs?”","“Come in and warm up. I’ve got a pot of hot soup on the stove.”","“You can read at the table. Please leave the inkpot on the tray.”"],
    heal: ["“Have a seat. Let me see where you’re hurt.”","“Hold that cloth in place while I get a clean one.”","“Come in. There’s a bench if you need to lie down.”"],
    stall: ["“What are you looking for? I can show you what I’ve got.”","“I’ve put today’s stock on the table. I’ll buy used gear too.”","“I buy and sell gear. What can I do for you?”"],
    way: ["“Come sit by the fire. Do you need any supplies for the road?”","“I bring food up here for the workers. I can sell you a meal or a Healing Draught if you need one.”","“Would you like a Healing Draught or something to eat?”"],
    bark: ["“The baker’s looking for a missing goat. Has anyone seen it by the road?”","“I brought supper for my brother. I’m waiting for him to finish his shift.”","“How was the road on your way in? I’ll be heading out soon.”","“I’m trying to get this lamp fixed before dark. Do you have a match?”","“My cousin takes his children to watch the fights. He used to enter tournaments himself.”","“Have you had a chance to eat yet?”","“How’s your day going?”","“Take someone with you if you’re going into the vaults. It’s dangerous down there.”","“I’ve been learning SQL at the monastery. I used it to tie a knot for the first time yesterday.”","“I’m on my way to the monastery to practise. Have you been there?”"],
    marked: ["“I’ve seen other travellers with a mark like yours. You must’ve worked hard to earn it.”","“My daughter saw a tournament mark for the first time this morning. She’s been asking how to earn one.”"],
  };

  /* ---------- the living world: country people, their goods, fish, places to find, errands ---------- */
  // food: name, health restored, icon, price
  const FOOD = { meat: ['Meat', 15, 'meat', 6], fish: ['Fish', 12, 'fish', 5], bigfish: ['Fine fish', 26, 'bigfish', 14], marshpike: ['Marsh pike', 26, 'pike', 14], cheese: ['Cheese', 20, 'cheese', 9], pie: ['Meat pie', 36, 'pie', 18], honey: ['Honey', 16, 'honey', 8], cider: ['Cider', 10, 'cider', 4], loaf: ['Dark bread', 12, 'loaf', 5], eggs: ['Eggs', 10, 'eggs', 4], herbs: ['Healing herbs', 26, 'herbs', 12], apple: ['Apple', 6, 'apple', 2], chicken: ['Roast chicken', 30, 'chicken', 15] };
  FOOD.ration = ['Trail ration',15,'ration',3];
  // Prepared food cannot enter a legacy catch sale or a bring-meat errand via storage.
  for (const key of ['fish','bigfish','marshpike','meat']) {
    const [name,...effects] = FOOD[key];
    FOOD['retail-'+key] = [name+' · prepared',...effects];
  }
  // who lives out in the country: what they are called, the home they keep, what they sell, the animals about the place, and how they greet you
  const SETTLE = {
    farmer: { n: 'Farmer', slot: 'farm', sells: ['cheese', 'eggs', 'loaf', 'apple'], stock: ['s1', 's3', 's2'], say: ["“Please walk around the cabbages. Would you like some fresh eggs? I collected them this morning.”","“Are you hungry? I’ve got bread and cheese.”"] },
    shepherd: { n: 'Shepherd', slot: 'farm', sells: ['cheese', 'loaf'], gear: 1, stock: ['a7', 'a7', 's5'], say: ["“Please close the gate behind you. I don’t want the sheep getting out.”","“My dog’s bringing in the last of the flock. Can I cut you some cheese while we wait?”"] },
    miller: { n: 'Miller', slot: 'mill', sells: ['loaf', 'pie'], stock: ['s8'], say: ["“I’ve got fresh bread today if you’d like a loaf.”","“Let me wash the flour off my hands. Can I get you a pie?”"] },
    fisher: { n: 'Fisher', slot: 'shack', sells: ['fish', 'bigfish'], stock: ['s6'], say: ["“I caught these fish this morning. Would you like some?”","“I didn’t catch much, but I’ve got a few fish to sell.”"] },
    hunter: { n: 'Hunter', slot: 'cabin', sells: ['meat', 'chicken'], hides: 5, stock: ['s5'], say: ["“I got caught in the rain with the dog. Come sit by the fire if you need to dry off.”","“I’ve got meat for sale. I’ll also buy any hides you’ve brought.”"] },
    trapper: { n: 'Trapper', slot: 'lodge', sells: ['meat'], hides: 7, gear: 1, stock: [], say: ["“I’m selling hides at the end of the week. Do you have any I can buy?”","“I’ve got gear for sale, and I can pay you for hides.”"] },
    hermit: { n: 'Hermit', slot: 'hut', sells: ['herbs', 'apple'], keys: 1, stock: ['s7'], say: ["“I like the quiet out here. You’re welcome to stay for a while.”","“People come a long way to see me. I sell herbs and Hint Keys.”"] },
    herbalist: { n: 'Herbalist', slot: 'cottage2', sells: ['herbs', 'honey'], tonic: 1, stock: ['s2'], say: ["“I made fresh draughts this morning. I can show you the herbs too if you’d rather carry those.”","“Are you hurt? I’ve got some medicine for sale if you need it.”"] },
    beekeeper: { n: 'Beekeeper', slot: 'cottage2', sells: ['honey', 'cider'], stock: [], say: ["“Walk slowly near the hives so you don’t disturb the bees.”","“Would you like some honey or cider?”"] },
    woodcutter: { n: 'Woodcutter', slot: 'cabin', sells: ['apple', 'cider'], mats: 1, stock: ['s8'], say: ["“Watch out for the axe by the door. My daughter put out apples and cider for travellers.”","“You can sit by the stump if you like. Everything I’ve got for sale is in the shed.”"] },
    miner: { n: 'Miner', slot: 'mine', sells: ['loaf'], mats: 1, gear: 1, stock: ['s8'], say: ["“I still find a little ore in this hill every day. Would you like to buy some?”","“It takes a while for my eyes to adjust to daylight after a shift underground.”"] },
    tinker: { n: 'Tinker', roam: 1, sells: ['apple'], keys: 1, gear: 2, say: ["“I picked up some gear at my last stop. Would you like to see it?”","“Have a look in my pack. I’ve got an apple left too.”"] },
    minstrel: { n: 'Minstrel', roam: 1, sells: [], song: 1, say: ["“I’m taking a break from walking. Would you like to hear a song?”","“I play for the crews along this road. They often ask for songs they remember from home.”"] },
    pilgrim: { n: 'Pilgrim', roam: 1, sells: ['loaf'], say: ["“I’m walking to all eight towns. How far are you going?”","“Would you like some bread for the road? I’ve got an extra loaf.”"] },
    forager: { n: 'Forager', roam: 1, sells: ['herbs', 'apple', 'eggs'], say: ["“I keep the eggs under this cloth. How many would you like?”","“I dried these herbs yesterday. They’ll keep in your pack until you need them.”"] },
  };
  const HOMES = ['farmer', 'shepherd', 'miller', 'fisher', 'hunter', 'hermit', 'herbalist', 'beekeeper', 'woodcutter', 'miner', 'trapper'], ROAMERS = ['tinker', 'minstrel', 'pilgrim', 'forager'];
  const FIRST = 'Hobb Tansy Alder Mabb Oswin Petra Garrick Linnet Dunstan Ysolde Corwin Bryony Wat Marigold Tobias Hazel Ned Sorrel Perkin Wynne Jarvis Clover Ambrose Fern Rufus Tilda Barnaby Rowan Silas Posy Godwin Elspeth Hamo Juniper Lambert Nettie Osric Primrose Quill Tamsin'.split(' ');
  // the livestock and yard animals: tame, not for fighting
  const STOCK = { s1: 'Cow', s2: 'Hen', s3: 'Pig', s4: 'Horse', s5: 'Sheepdog', s6: 'Duck', s7: 'Crow', s8: 'Donkey', a7: 'Sheep' };
  const STOCKSAY = { s1: 'The cow goes back to eating grass.', s2: 'The hen clucks at you and wanders off.', s3: 'The pig keeps eating.', s4: 'The horse lets you pat its neck.', s5: 'The dog wags its tail and goes back to watching the sheep.', s6: 'The duck waddles away, quacking.', s7: 'The crow tilts its head at you.', s8: 'The donkey ignores you.', a7: 'The sheep stares at you.' };
  // places out in the wild. name, what tapping it says, and what it holds: gold, a key, a skill nudge, healing, a view, a tale
  const PLACES = {
    stones: ['Standing stones', 'Study', 'Someone carved a query into the tallest of these five ancient stones.', 'skill'],
    statue: ['A weathered statue', 'Read', 'The statue shows a scholar holding out one hand. Moss covers its palm.', 'key'],
    graves: ['Old graves', 'Read', 'Lichen covers most of the writing. A few words are still clear near the base of one stone.', 'tale'],
    camp: ['An abandoned camp', 'Search', 'The fire has gone cold, and one side of the tent has torn loose.', 'gold'],
    wagon: ['A broken wagon', 'Search', 'The wagon has lost a wheel. Someone searched the cargo. You can’t see under the seat from here.', 'loot'],
    dig: ['Freshly turned earth', 'Dig', 'Someone left a shovel beside a mound of loose earth.', 'loot'],
    cairn: ['A cairn', 'Search', 'Travellers tuck food between these stones for whoever comes along next.', 'food'],
    hollow: ['A hollow tree', 'Search', 'The trunk has split, leaving a dry hollow at ground level.', 'gold'],
    well: ['An old well', 'Drink', 'The well has a sturdy rope and the water is cold and clean.', 'heal'],
    tower: ['A watchtower', 'Climb', 'From the top you can see where the roads bend and which landmarks are close by.', 'view'],
    shrine: ['A wayside shrine', 'Rest', 'Travellers have left candles under the little roof that shelters the statue. There’s room to sit beside them.', 'heal'],
    ruin: ['A ruined tower', 'Search', 'Half the wall has fallen, but there’s still a way down into the cellar.', 'loot'],
  };
  // Published regional surveys. The original random-comparator sort assigned
  // different persistent IDs in Chromium and WebKit. Store both the identities
  // and the placement stream immediately after each historical draw.
  const landmarkSurveys = [
    [
      [2885730534, 'wagon camp statue graves well hollow cairn stones'],
      [2156013169, 'stones dig hollow wagon well camp graves statue'],
      [3260453400, 'camp well dig statue cairn wagon stones graves'],
      [3790752908, 'wagon dig well stones camp graves statue hollow'],
      [2178661863, 'statue graves hollow camp wagon stones dig cairn'],
      [2938557199, 'stones statue camp graves hollow cairn wagon dig'],
      [3918971631, 'hollow graves wagon dig camp cairn well stones'],
      [3443190546, 'statue stones dig wagon well camp cairn graves'],
    ],
    [
      [2885730534, 'wagon camp graves statue well hollow cairn stones'],
      [2156013169, 'stones dig hollow wagon well camp statue graves'],
      [3260453400, 'graves wagon well dig camp statue stones hollow'],
      [3795219887, 'graves statue hollow cairn wagon camp stones dig'],
      [4261053933, 'hollow dig well wagon camp graves statue stones'],
      [3436967659, 'camp stones cairn hollow well statue graves wagon'],
      [3361297089, 'hollow dig graves stones wagon camp cairn statue'],
      [2530965599, 'stones statue camp graves hollow wagon well cairn'],
    ],
  ].map(rows=>rows.map(([seed,names])=>({seed,kinds:names.split(' ')})));
  const TALES = ['"For the crew of the Brass Anchor, who went to sea on the twenty-eighth of December and did not return."', '"For a clerk of Tallyport, who kept our books for fifty years and read every name aloud."', '"For a stranger found at sea. We hoped someone would come looking and see this stone."'];
  // the water: two common fish, a good one and a rare one for each region, then what else comes up on a line
  const FISH = [['Harbor Sprat', 'Dock Perch', 'Sea Bass', 'Brass-scaled Wrasse'], ['Mud Minnow', 'Reed Perch', 'Marsh Pike', 'Ghost Eel'], ['Stream Dace', 'Golden Rudd', 'Fell Trout', 'Sun Carp'], ['River Roach', 'Ferry Bream', 'Great Pike', 'Old Whiskers'], ['Ash Loach', 'Cinder Perch', 'Furnace Trout', 'Ember Koi'], ['Blind Cavefish', 'Pale Loach', 'Lantern Eel', 'Glimmerfin'], ['Ice Smelt', 'Snow Char', 'Frost Salmon', 'Glacier Ghostfish'], ['Ink Minnow', 'Paper Carp', 'Scholar’s Sturgeon', 'The Footnote']];
  const JUNK = ['an old boot', 'a clump of weed', 'a waterlogged hat', 'a snapped oar'];
  const CASTS = [{ n: 'The near bank', d: 0, tip: 'Start with an easier query and a chance at common fish.' }, { n: 'Mid water', d: 1, tip: 'Try a query from this Circle for a chance at a better catch.' }, { n: 'The deep channel', d: 2, tip: 'Try a harder query. With enough Fishing skill you can catch rare fish or bring up sunken finds.' }];
  const FISHNEED = { good: 20, rare: 45, treasure: 70 };
  // errands: what a country person might ask, in their own words. {n} a number, {x} the thing, {who} a person, {where} a direction
  const ERR = {
    bring: ["“I’m short {n} {x}. Could you bring them to me? I’ll pay you.”","“I’ll buy {n} {x} if you can find them.”","“I need {n} {x} this week. Can you get them?”"],
    hunt: ["“The watch needs help with a hunt. They’ve listed the target as {x}. I’ll pay you for taking down {n} of them.”","“The watch sent me a hunting notice for {x}. Could you hunt {n} of them and report back to me?”","“The watch has put {x} on the hunting list. Can you take down {n} of them and come back here?”"],
    deliver: ["“Could you take this parcel to {who}? They live {where} of here and it’s a bit far for me to walk.”","“I promised {who} I’d send this parcel last week. They live {where} of here. Could you take it to them?”"],
    find: ["“I lost {x} near {who}, {where} of here. Could you look for it?”","“I’ve looked twice for {x}. I think I dropped it near {who}, {where} of here. Could you check for me?”"],
    done: ["“Thanks for taking care of that. Here’s your pay.”","“Thanks for your help. This is for you.”","“I’m glad that’s done. Here’s what I owe you.”"],
    got: ["“Did {who} send you? I’ve been waiting for this. Thanks for bringing it.”","“I’m glad that parcel arrived. Thanks for bringing it all this way.”"],
    wait: ["“Come back when you’re done. I’ll have your pay ready.”","“Let me know when you’ve finished.”"],
  };
  const LOST = ['my grandfather’s ring', 'a silver thimble', 'my good knife', 'a brass compass', 'my mother’s locket', 'the key to my strongbox'];
  // ---------- retained lair names and combat identities ----------
  // look keys l01-l16 are the lair creatures' pictures (F16-F19); until they are drawn, a stand-in is used
  const LAIRMON = { l01: 'Marauder', l02: 'Marauder Archer', l03: 'Marauder Warchief', l04: 'Smuggler', l05: 'Smuggler Captain', l06: 'Bandit Crossbowman', l07: 'Bandit Chief', l08: 'Bog Witch', l09: 'Giant Leech', l10: 'Giant Spider', l11: 'Spider Broodmother', l12: 'Frost Giant', l13: 'Wyvern', l14: 'Red Dragon', l15: 'Lich', l16: 'Skeleton Archer', l17: 'Goblin Miner', l18: 'Goblin Slinger', l19: 'Rock Troll', l20: 'Troll Warchief', l21: 'Winter Wolf', l22: 'Snow Lynx', l23: 'Yeti', l24: 'Great White Wolf', l25: 'Animated Armor', l26: 'Brass Crossbow Automaton', l27: 'Marble Sentinel', l28: 'Brass Marshal', l29: 'Ink Hound', l30: 'Cloaked Archivist', l31: 'Archivist Guard', l32: 'Chief Archivist', k1: 'The Drowned Knight', k2: 'The Reed Guardian', k3: 'The Barrow King', k4: 'The Tunnel Wyrm', k5: 'The Slag Golem', k6: 'The Crystal Sentinel', k7: 'The Frost Warden', k8: 'The Clockwork Archivist' };
  const LAIRS = [
    { id: 'L1a', r: 1, name: "Smugglers' Cove", mob: [['l04', 4], ['l06', 1]], lead: 'l05', props: ['crates', 'rowboat', 'hull', 'fire'], hab: 'shore' },
    { id: 'L2a', r: 2, name: "The Bog Witch's Circle", mob: [['l09', 3]], lead: 'l08', props: ['cauldron', 'stones', 'cage'], hab: 'any' },
    { id: 'L2b', r: 2, name: 'The Leech Pools', mob: [['l09', 5]], lead: 'l09', props: ['bones', 'stones'], hab: 'any' },
    { id: 'L3a', r: 3, name: 'The Bandit Fort', mob: [['l06', 3], ['l01', 1]], lead: 'l07', props: ['palisade', 'palisade', 'lookout', 'fire', 'rack'], hab: 'any' },
    { id: 'L3b', r: 3, name: 'Hill Raiders', mob: [['l01', 2], ['l02', 2]], lead: 'l03', props: ['ltent', 'lbanner', 'fire'], hab: 'any' },
    { id: 'L4a', r: 4, name: 'The Marauder War Camp', mob: [['l01', 4], ['l02', 3]], lead: 'l03', props: ['ltent', 'ltent', 'lbanner', 'fire', 'rack', 'cage', 'palisade'], hab: 'any' },
    { id: 'L5a', r: 5, name: 'The Dragon Roost', mob: [['l13', 3]], lead: 'l14', props: ['eggs', 'hoard', 'bones', 'bones'], hab: 'rock', boss: 1 },
    { id: 'L5b', r: 5, name: 'Wyvern Cliffs', mob: [['l13', 4]], lead: 'l13', props: ['eggs', 'bones'], hab: 'rock' },
    { id: 'L6a', r: 6, name: 'The Spider Nest', mob: [['l10', 5]], lead: 'l11', props: ['webs', 'webs', 'cocoon', 'cocoon', 'bones'], hab: 'any' },
    { id: 'L6b', r: 6, name: 'The Troll Hollow', mob: [['l17', 3], ['l18', 2], ['l19', 1]], lead: 'l20', props: ['stones', 'fire', 'bones', 'rack'], hab: 'any' },
    { id: 'L7a', r: 7, name: 'The Frost Giant Camp', mob: [['l12', 2], ['l02', 2]], lead: 'l12', props: ['gianthut', 'ice', 'ice', 'fire'], hab: 'any' },
    { id: 'L7b', r: 7, name: 'The Winter Den', mob: [['l21', 3], ['l22', 2], ['l23', 1]], lead: 'l24', props: ['ice', 'bones', 'stones'], hab: 'any' },
    { id: 'L8a', r: 8, name: 'The Brass Barracks', mob: [['l25', 3], ['l26', 2], ['l27', 1]], lead: 'l28', props: ['wallbroken', 'wallbroken', 'rack', 'lbanner'], hab: 'any' }];
  // houses a player can buy from any banker: [name, width, depth in tiles, base price, chest slots]. Art order is material * 10 + shape.
  const HOUSES = [['Cottage', 3, 2, 5000, 10], ['Porch cottage', 3, 3, 8000, 12], ['Two-storey house', 3, 3, 12000, 16], ['L-shaped house', 4, 3, 16000, 18], ['Longhouse', 5, 2, 20000, 20], ['Round tower', 2, 2, 23000, 14], ['Tower house', 4, 3, 27000, 24], ['Workshop', 4, 3, 30000, 24], ['Keep', 4, 4, 56000, 32], ['Manor', 6, 4, 80000, 40]];
  const HMAT = [['Stone', 1.5], ['Timber', 1.25], ['Log', 1]];
  const PAINT = { wall: [['Whitewash', '#ece6d6'], ['Cream', '#e6d3a3'], ['Ochre', '#c99a4a'], ['Rose', '#c98a80'], ['Brick red', '#9a4a3a'], ['Sage', '#9aab86'], ['Sky', '#9ab4c8'], ['Slate', '#7c8590'], ['Umber', '#7a5a42'], ['Charcoal', '#4a4646']], roof: [['Slate grey', '#6a6e74'], ['Clay red', '#a8523a'], ['Thatch', '#b0904e'], ['Moss green', '#5c7448'], ['Sea blue', '#3f6688'], ['Plum', '#6a4660'], ['Copper', '#4f8f80'], ['Black', '#2e2c2c'], ['Sand', '#c8b07a'], ['Rust', '#8a4a2a']] };
  /* Commands panel unlocks: a lesson (contract id, or 'intro') adds these panel labels once opened; the first correct query that uses any of them marks the lesson learned */
  const CMDS = {
    intro: ['SELECT', 'FROM'], c103: ['ORDER BY', 'ASC', 'DESC'], c104: ['LIMIT'], c105: ['DISTINCT'], c106: ['AS'],
    c201: ['WHERE'], c202: ['=', '<>', '<', '>', '<=', '>='], c203: ['AND', 'OR'], c204: ['IN ('], c205: ['BETWEEN'], c206: ['LIKE'], c207: ['IS NULL', 'IS NOT NULL'], c210: ['NOT'],
    c301: ['COUNT(', 'COUNT(*)', 'SUM(', 'AVG(', 'MIN(', 'MAX('], c304: ['GROUP BY'], c307: ['HAVING'], c401: ['JOIN', 'ON'], c407: ['LEFT JOIN'],
    c501: ['CASE', 'WHEN', 'THEN', 'ELSE', 'END'], c502: ['COALESCE(', 'NULLIF('], c503: ['ROUND('], c504: ['LENGTH(', 'UPPER(', 'LOWER(', 'SUBSTR('], c505: ["strftime('%Y-%m', ", 'date('], c506: ['julianday('], c509: ['CAST('],
    c604: ['EXISTS ('], c606: ['WITH'], c701: ['OVER ('], c702: ['PARTITION BY'], c703: ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()'], c705: ['LAG(', 'LEAD('], c709: ['ROWS BETWEEN', 'UNBOUNDED PRECEDING', 'CURRENT ROW'],
    c801: ['INSERT INTO', 'VALUES ('], c802: ['UPDATE', 'SET'], c804: ['DELETE FROM'], c805: ['CREATE TABLE'], c807: ['UNION', 'UNION ALL'], c809: ['CREATE VIEW'], c810: ['CREATE INDEX']
  };
  return { CMDS, HOUSES, HMAT, PAINT, LAIRS, LAIRMON, SKILLS, REGIONS, get CONTRACTS() { return regionalExercises(); }, BOUNTIES: B, BOSSES, RUMORS, UNIQUES: U, MATS, MONSTERS, WILD, DUNGEONS, RIVALS, ROLES, RECIPES, HUES, FOLK, TAVERNS, SAY, GOSSIP, CIRCLE, JOURNAL, BOOKS, PAGES, FOLKN, HAB, HUNT, TALK, FOOD, SETTLE, HOMES, ROAMERS, FIRST, STOCK, STOCKSAY, PLACES, landmarkSurveys, TALES, FISH, JUNK, CASTS, FISHNEED, ERR, LOST };
})();
if (typeof module !== 'undefined') module.exports = Content;
