/* Advanced scratch forms for techniques that exceed the eight regional Circles. */
const AdvancedSQL = (() => {
  const bank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  function task(r, id, details) {
    return Object.freeze(bank.attach({ id: `advanced-${r}-${id}`, kind: 'read', r, variant: `advanced-${r}-${id}`, ...details }));
  }

  const pools = {
    9: Object.freeze([
      task(9, 'open-order-ledger', {
        ask: 'Use a named WITH step to count the open runs for each course. Join the counts to courses and show the IDs, names and open run counts of the six courses with the most. Put the highest count first and use the lower course ID to break a tie.',
        sql: `WITH run_counts AS (
  SELECT course_id, COUNT(*) AS open_runs
  FROM runs WHERE status = 'Open' GROUP BY course_id
)
SELECT c.course_id, c.name, o.open_runs
FROM run_counts o JOIN courses c ON c.course_id = o.course_id
ORDER BY o.open_runs DESC, c.course_id LIMIT 6`,
        ret: 'course_id, name, open_runs', order: [2, 0],
        must: ['cte', 'groupby', 'join'], kw: ['WITH', 'COUNT', 'GROUP BY', 'JOIN', 'ORDER BY', 'LIMIT'],
        tip: 'Count the run rows before joining. The WITH step needs to return the course ID as well as the count.'
      }),
      task(9, 'category-price-range', {
        ask: 'Use a named WITH step to get the lowest and highest target weight in each category. Show each category and the difference between those target weights, rounded to two decimal places. Put the largest difference first and sort tied categories alphabetically.',
        sql: 'WITH prices AS (SELECT category, MIN(target_weight) AS low, MAX(target_weight) AS high FROM weights GROUP BY category) SELECT category, ROUND(high - low, 2) AS spread FROM prices ORDER BY spread DESC, category',
        ret: 'category, spread', order: [1, 0], must: ['cte','groupby'], kw: ['WITH','MIN','MAX','GROUP BY','ROUND','ORDER BY'],
        tip: 'Calculate both ends of each target weight range in the named step, then subtract in the outer query.'
      }),
      task(9, 'first-customer-order', {
        ask: 'Use a window function to find the earliest run for each course, taking the lower run ID on a date tie. Show the course name, run ID and run date for the first eight such runs by date, then ID.',
        sql: 'WITH firsts AS (SELECT course_id, run_id, run_date, ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY run_date, run_id) AS n FROM runs) SELECT c.name, f.run_id, f.run_date FROM firsts f JOIN courses c ON c.course_id = f.course_id WHERE f.n = 1 ORDER BY f.run_date, f.run_id LIMIT 8',
        ret: 'name, run_id, run_date', order: [2,1], must: ['window','join'], kw: ['ROW_NUMBER','OVER','PARTITION BY','JOIN','LIMIT'],
        tip: 'Number runs for each course before limiting the final report.'
      }),
      task(9, 'stock-leaders', {
        ask: 'Number the weights within each category by repetition counts, largest first. Break ties with the lower weight ID. Use the row numbers to show only the first two weights per category, with category, weight ID, name, repetition counts and row number. Sort by category and then by row number.',
        sql: `SELECT category, weight_id, name, repetitions, stock_position
FROM (
  SELECT category, weight_id, name, repetitions,
    ROW_NUMBER() OVER (PARTITION BY category ORDER BY repetitions DESC, weight_id) AS stock_position
  FROM weights
)
WHERE stock_position <= 2 ORDER BY category, stock_position`,
        ret: 'category, weight_id, name, repetitions, stock_position', order: [0, 4],
        must: ['window'], kw: ['ROW_NUMBER', 'OVER', 'PARTITION BY', 'ORDER BY', 'WHERE'],
        tip: 'Compute ROW_NUMBER() in an inner query. The outer query can then filter on the row number.'
      }),
      task(9, 'regional-unpaid-bills', {
        ask: 'Use a named WITH step to total each course’s unsettled load, counting only measurements with load above settled_load. Join to courses and total those loads for each pair of region and course tier. Show the region, tier and unsettled load, largest load first, then sort ties by region and tier A to Z.',
        sql: `WITH unpaid AS (
  SELECT course_id, SUM(load - settled_load) AS balance
  FROM measurements WHERE load > settled_load GROUP BY course_id
)
SELECT c.region, c.tier, ROUND(SUM(u.balance), 2) AS unpaid_balance
FROM unpaid u JOIN courses c ON c.course_id = u.course_id
GROUP BY c.region, c.tier ORDER BY unpaid_balance DESC, c.region, c.tier`,
        ret: 'region, tier, unpaid_balance rounded to 2 places', order: [2, 0, 1],
        must: ['cte', 'groupby', 'join'], kw: ['WITH', 'SUM', 'GROUP BY', 'JOIN', 'ROUND', 'ORDER BY'],
        tip: 'The WITH step should give one row per course. Join that result to the courses table to get the region and tier, then sum again.'
      }),
      task(9, 'vendor-price-check', {
        ask: 'Use a subquery to find training weights above the average target weight for their own station. Join to stations and show the station name, weight name and target weight. Put the ten highest target weights first and use the lower weight ID to break a tie.',
        sql: `SELECT v.name AS station_name, i.name AS item_name, i.target_weight
FROM weights i JOIN stations v ON v.station_id = i.station_id
WHERE i.target_weight > (
  SELECT AVG(other.target_weight) FROM weights other WHERE other.station_id = i.station_id
)
ORDER BY i.target_weight DESC, i.weight_id LIMIT 10`,
        ret: 'station_name, item_name, target_weight', order: [0, 1, 2],
        must: ['subquery', 'join'], kw: ['SELECT', 'JOIN', 'WHERE', 'AVG', 'ORDER BY', 'LIMIT'],
        tip: 'Give the two uses of weights different aliases. The subquery should match its station ID to the outer weight’s station ID.'
      })
    ]),
    10: Object.freeze([
      task(10, 'stock-by-price-rank', {
        ask: 'For each station and category, count its weights and find their average target weight. Rank stations within each category by that unrounded average, with the highest target weight first and tied stations sharing a dense rank. Show the category, station name, weight count, rounded average target weight and rank for the first two ranks. Sort by category, rank and station name.',
        sql: 'WITH costs AS (SELECT station_id, category, COUNT(*) AS n, AVG(target_weight) AS price FROM weights GROUP BY station_id, category), ranked AS (SELECT costs.*, DENSE_RANK() OVER (PARTITION BY category ORDER BY price DESC) AS pos FROM costs) SELECT r.category, v.name, r.n, ROUND(r.price, 2), r.pos FROM ranked r JOIN stations v ON v.station_id = r.station_id WHERE r.pos <= 2 ORDER BY r.category, r.pos, v.name',
        ret: 'category, name, weight count, rounded average target weight, rank', order: [0,4,1], must: ['cte','groupby','window','join'], kw: ['WITH','COUNT','AVG','DENSE_RANK','OVER','JOIN'],
        tip: 'Rank one summarized row per station and category. Round the target weight only when displaying it.'
      }),
      task(10, 'order-sequence', {
        ask: 'Find courses with at least three runs. For each of their runs after the first, show the course name, run ID, its date and the preceding run date for that course. Within each course, use date and then run ID to find the preceding run. Show the ten latest rows, breaking date ties by higher run ID.',
        sql: 'WITH history AS (SELECT course_id, run_id, run_date, COUNT(*) OVER (PARTITION BY course_id) AS n, LAG(run_date) OVER (PARTITION BY course_id ORDER BY run_date, run_id) AS prior FROM runs) SELECT c.name, h.run_id, h.run_date, h.prior FROM history h JOIN courses c ON h.course_id = c.course_id WHERE h.n >= 3 AND h.prior IS NOT NULL ORDER BY h.run_date DESC, h.run_id DESC LIMIT 10',
        ret: 'name, run_id, run_date, preceding date', order: [2,1], must: ['cte','join','window'], kw: ['WITH','COUNT','LAG','OVER','PARTITION BY','JOIN'],
        tip: 'Use an unordered window count for the course’s full history and an ordered window for LAG.'
      }),
      task(10, 'regional-shippers', {
        ask: 'Count passed runs per course, then rank courses in each region by their counts. Equal counts share a rank and leave no gaps after a tie. Show the region, course ID, name, passed run count and rank for courses in the first or second rank. Sort by region, rank and course ID.',
        sql: `WITH counts AS (
  SELECT course_id, COUNT(*) AS shipped_orders
  FROM runs WHERE status = 'Passed' GROUP BY course_id
), ranks AS (
  SELECT c.region, c.course_id, c.name, n.shipped_orders,
    DENSE_RANK() OVER (PARTITION BY c.region ORDER BY n.shipped_orders DESC) AS region_rank
  FROM counts n JOIN courses c ON c.course_id = n.course_id
)
SELECT region, course_id, name, shipped_orders, region_rank
FROM ranks WHERE region_rank <= 2 ORDER BY region, region_rank, course_id`,
        ret: 'region, course_id, name, shipped_orders, region_rank', order: [0, 4, 1],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'GROUP BY', 'JOIN', 'DENSE_RANK', 'OVER', 'PARTITION BY'],
        tip: 'Count first, then rank those counts within each region. Use DENSE_RANK() without the ID inside its ORDER BY, so tied counts stay tied.'
      }),
      task(10, 'monthly-sales-change', {
        ask: 'For each month with passed runs, total the load of their steps as qty times target_weight times (1 minus slack). Show the month, its total and the difference from the previous month in the result. Round both reported amounts to two places. Leave the first difference empty and sort from the earliest month to the latest.',
        sql: `WITH months AS (
  SELECT SUBSTR(o.run_date, 1, 7) AS month,
    SUM(l.qty * l.target_weight * (1 - l.slack)) AS sales
  FROM runs o JOIN run_steps l ON l.run_id = o.run_id
  WHERE o.status = 'Passed' GROUP BY SUBSTR(o.run_date, 1, 7)
)
SELECT month, ROUND(sales, 2) AS sales,
  ROUND(sales - LAG(sales) OVER (ORDER BY month), 2) AS change
FROM months ORDER BY month`,
        ret: 'month (YYYY-MM), load, change', order: [0],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'SUBSTR', 'SUM', 'LAG', 'OVER', 'ROUND'],
        tip: 'Make one row per month before comparing. LAG(load) can read the previous total and returns NULL for the first month.'
      }),
      task(10, 'vendor-stock-share', {
        ask: 'Total the base load (repetitions times base_weight) of active weights for each station. Show the station ID, name, base load and its percentage of the total for active weights, rounded to two places. Show the eight stations with the highest base load, with the lower station ID first for ties. The percentage should use all stations with active weights.',
        sql: `WITH station_load AS (
  SELECT station_id, SUM(repetitions * base_weight) AS base_load
  FROM weights WHERE retired = 0 GROUP BY station_id
)
SELECT v.station_id, v.name, ROUND(s.base_load, 2) AS base_load,
  ROUND(100.0 * s.base_load / SUM(s.base_load) OVER (), 2) AS stock_percent
FROM station_load s JOIN stations v ON s.station_id = v.station_id
ORDER BY s.base_load DESC, v.station_id LIMIT 8`,
        ret: 'station_id, name, base_load, stock_percent', order: [2, 0],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'SUM', 'GROUP BY', 'JOIN', 'OVER', 'ROUND'],
        tip: 'SUM(base_load) OVER () can put the grand total beside every station’s total. Apply the top-eight limit after calculating the shares.'
      }),
      task(10, 'repeated-late-payments', {
        ask: 'For each course’s settled measurements, use settlement date and then measurement ID to find the preceding settled measurement. Show the course name, measurement ID, settlement date and preceding measurement ID whenever both measurements were settled after their own review dates. Show the eight most recent settled measurements first, with the higher measurement ID first on a tie.',
        sql: `WITH payments AS (
  SELECT course_id, measure_id, finish_date, review_date,
    LAG(measure_id) OVER (PARTITION BY course_id ORDER BY finish_date, measure_id) AS previous_id,
    LAG(finish_date > review_date) OVER (PARTITION BY course_id ORDER BY finish_date, measure_id) AS previous_late
  FROM measurements WHERE finish_date IS NOT NULL
)
SELECT c.name, p.measure_id, p.finish_date, p.previous_id
FROM payments p JOIN courses c ON c.course_id = p.course_id
WHERE p.finish_date > p.review_date AND p.previous_late = 1
ORDER BY p.finish_date DESC, p.measure_id DESC LIMIT 8`,
        ret: 'name, measure_id, finish_date, previous_id', order: [2, 1],
        must: ['cte', 'join', 'window'], kw: ['WITH', 'LAG', 'OVER', 'PARTITION BY', 'ORDER BY'],
        tip: 'Keep all settled measurements when calculating LAG. Filter late pairs afterwards, or you could skip an on-time measurement between them.'
      })
    ])
  };

  // The pool is stable across a resumed prompt, even if its seed is a string ID.
  const empty = Object.freeze([]);
  const tasks = circle => circle === 9 || circle === 10 ? pools[circle] : empty;
  function next(circle, seed = 0, presented = []) {
    const all = tasks(circle);
    const oldest = Math.min(...all.map(t=>presented.lastIndexOf(t.sql)));
    const pool = all.filter(t=>presented.lastIndexOf(t.sql)===oldest);
    if (!pool.length) return null;
    let hash = 2166136261;
    for (const char of String(seed)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    return pool[(hash >>> 0) % pool.length];
  }

  return { tasks, next };
})();
if (typeof module !== 'undefined') module.exports = AdvancedSQL;
