/* Additional dojo drills, authored on the same scratch forms as the teaching bank. */
const LearningDrills = {
  c201: {
    r: 2,
    title: "Gold Tier Only",
    ask: "List the names and cities of Gold-tier courses.",
    ret: "name, city",
    sql: "SELECT name, city FROM courses WHERE tier = 'Gold'",
    kind: "read"
  },
  c202: {
    r: 2,
    title: "Low Stock Alarm",
    ask: "Show the name, repetitions, and target_reps of each weight whose repetitions is below its target_reps.",
    ret: "name, repetitions, target_reps",
    sql: "SELECT name, repetitions, target_reps FROM weights WHERE repetitions < target_reps",
    kind: "read"
  },
  c203: {
    r: 2,
    title: "Coastal Silver",
    ask: "List the names and load limits of courses in the Coast region who are in the Silver tier.",
    ret: "name, load_limit",
    sql: "SELECT name, load_limit FROM courses WHERE tier = 'Silver' AND region = 'Coast'",
    kind: "read"
  },
  c209: {
    r: 2,
    title: "The Northern Route",
    ask: "Show the name, tier, and region of every North course who is Silver or Gold tier.",
    ret: "name, tier, region",
    sql: "SELECT name, tier, region FROM courses WHERE region = 'North' AND (tier = 'Silver' OR tier = 'Gold')",
    kind: "read"
  },
  c204: {
    r: 2,
    title: "Two Closed Ports",
    ask: "List the name and city of every course in Saltmere or Greywater.",
    ret: "name, city",
    sql: "SELECT name, city FROM courses WHERE city IN ('Saltmere', 'Greywater')",
    kind: "read"
  },
  c205: {
    r: 2,
    title: "Midweight Training Pieces",
    ask: "List the names and target weights of weights that base weight from 20 to 60 ounces, including both target weights. Put the lightest first.",
    ret: "name, target_weight",
    sql: "SELECT name, target_weight FROM weights WHERE target_weight BETWEEN 20 AND 60 ORDER BY target_weight",
    kind: "read",
    order: [1]
  },
  c210: {
    r: 2,
    title: "Spring runs",
    ask: "List the run ID, date, and status of runs from March 1 through May 31, 2026, excluding Cancelled runs. Put the earliest first.",
    ret: "run_id, run_date, status",
    sql: "SELECT run_id, run_date, status FROM runs WHERE run_date BETWEEN '2026-03-01' AND '2026-05-31' AND status <> 'Cancelled' ORDER BY run_date",
    kind: "read",
    order: [1]
  },
  c206: {
    r: 2,
    title: "The Iron Search",
    ask: "List the name and category of each weight that has Iron anywhere in its name.",
    ret: "name, category",
    sql: "SELECT name, category FROM weights WHERE name LIKE '%Iron%'",
    kind: "read"
  },
  c207: {
    r: 2,
    title: "Unassigned courses",
    ask: "List the names and cities of courses with no spotters assigned. Their spotter_id is NULL.",
    ret: "name, city",
    sql: "SELECT name, city FROM courses WHERE spotter_id IS NULL",
    kind: "read"
  },
  c208: {
    r: 2,
    title: "Past Due",
    ask: "Find measurements due before 2026-06-30 with no finish_date. Show their measurement ID, course ID, due date, and original amount, earliest due date first.",
    ret: "measure_id, course_id, review_date, amount",
    sql: "SELECT measure_id, course_id, review_date, load FROM measurements WHERE finish_date IS NULL AND review_date < '2026-06-30' ORDER BY review_date",
    kind: "read",
    order: [2]
  },
  c301: {
    r: 3,
    title: "Count the courses",
    ask: "Return one number giving the total number of courses.",
    ret: "count",
    sql: "SELECT COUNT(*) FROM courses",
    kind: "read"
  },
  c302: {
    r: 3,
    title: "Value of the Hold",
    ask: "Return the total base weight of all repetitions across the weight cards. Multiply repetitions by base_weight for each weight and add the results.",
    ret: "total",
    sql: "SELECT SUM(repetitions * base_weight) FROM weights",
    kind: "read"
  },
  c303: {
    r: 3,
    title: "Three Target Weights",
    ask: "Return the lowest, highest, and average target_weight across all weights, in that order on one row.",
    ret: "lowest, highest, average",
    sql: "SELECT MIN(target_weight), MAX(target_weight), AVG(target_weight) FROM weights",
    kind: "read"
  },
  c309: {
    r: 3,
    title: "Counting What Is Known",
    ask: "Return three numbers on one row. Count all courses, then courses with a spotters, then distinct cities across all courses.",
    ret: "courses, with_rep, cities",
    sql: "SELECT COUNT(*), COUNT(spotter_id), COUNT(DISTINCT city) FROM courses",
    kind: "read"
  },
  c304: {
    r: 3,
    title: "courses per City",
    ask: "List each city with its course count, highest count first.",
    ret: "city, courses",
    sql: "SELECT city, COUNT(*) FROM courses GROUP BY city ORDER BY COUNT(*) DESC",
    kind: "read",
    order: [1]
  },
  c306: {
    r: 3,
    title: "runs by Status",
    ask: "List each run status that appears in the order book and how many runs have that status.",
    ret: "status, runs",
    sql: "SELECT status, COUNT(*) FROM runs GROUP BY status",
    kind: "read"
  },
  c305: {
    r: 3,
    title: "Stock by Category",
    ask: "Show each weight category, its total repetitions, and its average target_weight.",
    ret: "category, units, avg_price",
    sql: "SELECT category, SUM(repetitions), AVG(target_weight) FROM weights GROUP BY category",
    kind: "read"
  },
  c307: {
    r: 3,
    title: "Regular courses",
    ask: "List each course_id with at least 14 runs and the number of runs they placed. Put the highest count first.",
    ret: "course_id, runs",
    sql: "SELECT course_id, COUNT(*) FROM runs GROUP BY course_id HAVING COUNT(*) >= 14 ORDER BY COUNT(*) DESC",
    kind: "read",
    order: [1],
    must: ["having"]
  },
  c308: {
    r: 3,
    title: "Counts of passed runs",
    ask: "Count only runs with status passed. List the spotter_id and passed count for every spotter who passed more than 50 runs.",
    ret: "spotter_id, passed",
    sql: "SELECT spotter_id, COUNT(*) FROM runs WHERE status = 'Passed' GROUP BY spotter_id HAVING COUNT(*) > 50",
    kind: "read"
  },
  c401: {
    r: 4,
    title: "runs with Names",
    ask: "List each Open run’s ID, date, and course name.",
    ret: "run_id, run_date, name",
    sql: "SELECT o.run_id, o.run_date, c.name FROM runs o JOIN courses c ON c.course_id = o.course_id WHERE o.status = 'Open'",
    kind: "read"
  },
  c404: {
    r: 4,
    title: "Three Tables",
    ask: "List the run ID, course name, and spotter’s name for each Cancelled run.",
    ret: "run_id, course name, rep name",
    sql: "SELECT o.run_id, c.name, e.name FROM runs o JOIN courses c ON c.course_id = o.course_id JOIN partners e ON e.partner_id = o.spotter_id WHERE o.status = 'Cancelled'",
    kind: "read"
  },
  c402: {
    r: 4,
    title: "Who holds the Potions",
    ask: "List the name of each weight in the Potions category alongside its station’s name and realm.",
    ret: "weight name, station name, realm",
    sql: "SELECT i.name, v.name, v.realm FROM weights i JOIN stations v ON v.station_id = i.station_id WHERE i.category = 'Potions'",
    kind: "read"
  },
  c403: {
    r: 4,
    title: "Line by Line",
    ask: "List the line number, weight name, quantity, and line total for order 1078 in line number order. Multiply qty by the target_weight on the run steps and by (1 - discount).",
    ret: "line_no, weight name, qty, line_total",
    sql: "SELECT ol.line_no, i.name, ol.qty, ol.qty * ol.target_weight * (1 - ol.slack) AS line_total FROM run_steps ol JOIN weights i ON i.weight_id = ol.weight_id WHERE ol.run_id = 1078 ORDER BY ol.line_no",
    kind: "read",
    order: [0]
  },
  c405: {
    r: 4,
    title: "load by course",
    ask: "Add up each course’s passed line totals, using qty * target_weight * (1 - discount). Give the names and load totals of the ten largest courses, highest total first.",
    ret: "name, load",
    sql: "SELECT c.name, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM courses c JOIN runs o ON o.course_id = c.course_id JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY c.course_id, c.name ORDER BY total_load DESC LIMIT 10",
    kind: "read",
    order: [1]
  },
  c406: {
    r: 4,
    title: "load by Category",
    ask: "List each weight category with its load from passed runs. Add the line totals and put the largest load first.",
    ret: "category, load",
    sql: "SELECT i.category, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM run_steps ol JOIN runs o ON o.run_id = ol.run_id JOIN weights i ON i.weight_id = ol.weight_id WHERE o.status = 'Passed' GROUP BY i.category ORDER BY total_load DESC",
    kind: "read",
    order: [1]
  },
  c407: {
    r: 4,
    title: "Everyone, Even the Quiet",
    ask: "List every course by name and show how many runs they placed. Include courses with zero runs and sort by count with the fewest first.",
    ret: "name, runs",
    sql: "SELECT c.name, COUNT(o.run_id) AS runs FROM courses c LEFT JOIN runs o ON o.course_id = c.course_id GROUP BY c.course_id, c.name ORDER BY runs",
    kind: "read",
    order: [1],
    must: ["leftjoin"]
  },
  c408: {
    r: 4,
    title: "Courses Without Runs",
    ask: "List the name and opened_date of each course with no runs.",
    ret: "name, opened_date",
    sql: "SELECT c.name, c.opened_date FROM courses c LEFT JOIN runs o ON o.course_id = c.course_id WHERE o.run_id IS NULL",
    kind: "read"
  },
  c409: {
    r: 4,
    title: "Runs Without Measurements",
    ask: "Find passed runs that have no measurement. Give their order IDs and dates, earliest first.",
    ret: "run_id, run_date",
    sql: "SELECT o.run_id, o.run_date FROM runs o LEFT JOIN measurements i ON i.run_id = o.run_id WHERE o.status = 'Passed' AND i.measure_id IS NULL ORDER BY o.run_date",
    kind: "read",
    order: [1]
  },
  c411: {
    r: 4,
    title: "stations, Goods and runs",
    ask: "List every station by name and show two counts, one for the different weights it holds and one for setup cards placed with it.",
    ret: "station, weights, setups",
    sql: "SELECT v.name, COUNT(DISTINCT i.weight_id), COUNT(DISTINCT p.setup_id) FROM stations v LEFT JOIN weights i ON i.station_id = v.station_id LEFT JOIN setups p ON p.station_id = v.station_id GROUP BY v.station_id, v.name",
    kind: "read"
  },
  c410: {
    r: 4,
    title: "coach and partners",
    ask: "List every partner’s name with their coach’s name. Keep the Guildmaster in the list with a NULL coach.",
    ret: "partner, coach",
    sql: "SELECT e.name, m.name FROM partners e LEFT JOIN partners m ON m.partner_id = e.coach_id",
    kind: "read"
  },
  c501: {
    r: 5,
    title: "Stock Labels",
    ask: "Show each weight’s name, repetitions, and a verdict. Use 'Out' for zero stock, 'Reorder' for other quantities below target_reps, and 'OK' for the rest.",
    ret: "name, repetitions, verdict",
    sql: "SELECT name, repetitions, CASE WHEN repetitions = 0 THEN 'Out' WHEN repetitions < target_reps THEN 'Reorder' ELSE 'OK' END AS verdict FROM weights",
    kind: "read",
    must: ["casewhen"]
  },
  c502: {
    r: 5,
    title: "Fill the Blank",
    ask: "List every course’s name with their spotter’s name. Show 'Unassigned' for a course with no spotter.",
    ret: "course, rep",
    sql: "SELECT c.name, COALESCE(e.name, 'Unassigned') FROM courses c LEFT JOIN partners e ON e.partner_id = c.spotter_id",
    kind: "read"
  },
  c503: {
    r: 5,
    title: "Markup Percent",
    ask: "Show the ten weight names and markup percentages with the highest markup. Calculate (target_weight - base_weight) * 100 / base_weight, round to one decimal place, and put the highest result first.",
    ret: "name, markup_pct",
    sql: "SELECT name, ROUND((target_weight - base_weight) * 100 / base_weight, 1) AS markup_pct FROM weights ORDER BY markup_pct DESC LIMIT 10",
    kind: "read",
    order: [1]
  },
  c504: {
    r: 5,
    title: "Label Maker",
    ask: "For each course in Frostgate, return a label and their tier in capitals. Format the label as name, then a space, then the city in parentheses. Use The Rime Lantern (Frostgate) as the model.",
    ret: "label, tier",
    sql: "SELECT name || ' (' || city || ')' AS label, UPPER(tier) FROM courses WHERE city = 'Frostgate'",
    kind: "read"
  },
  c510: {
    r: 5,
    title: "Low-Stock Share",
    ask: "Show each weight category and the percentage of its weights below target_reps. Round to one decimal place.",
    ret: "category, pct_low",
    sql: "SELECT category, ROUND(100.0 * SUM(CASE WHEN repetitions < target_reps THEN 1 ELSE 0 END) / COUNT(*), 1) FROM weights GROUP BY category",
    kind: "read"
  },
  c507: {
    r: 5,
    title: "Pivot with CASE",
    ask: "Show each spotter_id and count their passed, Open, and Cancelled runs. Give the three counts in separate columns in that order.",
    ret: "spotter_id, passed, open, cancelled",
    sql: "SELECT spotter_id, SUM(CASE WHEN status = 'Passed' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) FROM runs GROUP BY spotter_id",
    kind: "read"
  },
  c509: {
    r: 5,
    title: "station Punctuality",
    ask: "Use setup cards with a completed_date to find each station’s on-time percentage. Show the station name and the percentage that arrived on or before planned_date, rounded to one decimal place. Put the highest percentage first.",
    ret: "station, on_time_pct",
    sql: "SELECT v.name, ROUND(100.0 * SUM(CASE WHEN p.completed_date <= p.planned_date THEN 1 ELSE 0 END) / COUNT(*), 1) AS on_time_pct FROM setups p JOIN stations v ON v.station_id = p.station_id WHERE p.completed_date IS NOT NULL GROUP BY v.station_id, v.name ORDER BY on_time_pct DESC",
    kind: "read",
    order: [1]
  },
  c505: {
    r: 5,
    title: "Month by Month",
    ask: "Return the month and order count for each month of 2026 with runs on record. Write each month as YYYY-MM and sort earliest first.",
    ret: "month, runs",
    sql: "SELECT strftime('%Y-%m', run_date) AS month, COUNT(*) FROM runs WHERE run_date >= '2026-01-01' GROUP BY month ORDER BY month",
    kind: "read",
    order: [0]
  },
  c506: {
    r: 5,
    title: "Days to Finish",
    ask: "List the measurement ID, course ID, and days to finish for measurements that took more than 60 days to finish. Count from measure_date to finish_date and put the slowest first.",
    ret: "measure_id, course_id, days_to_pay",
    sql: "SELECT measure_id, course_id, julianday(finish_date) - julianday(measure_date) AS days_to_pay FROM measurements WHERE finish_date IS NOT NULL AND julianday(finish_date) - julianday(measure_date) > 60 ORDER BY days_to_pay DESC",
    kind: "read",
    order: [2]
  },
  c508: {
    r: 5,
    title: "Overdue measurements by Age",
    ask: "For measurements with no finish_date, compare the review_date to 2026-06-30. Label each measurement 'Current' if it is due that day or later, '1-30' or '31-60' for those numbers of days overdue, or '61+' for the rest. Show each label, the measurement count, and the total still owed (amount - settled_load).",
    ret: "bucket, measurements, open_balance",
    sql: "SELECT CASE WHEN review_date >= '2026-06-30' THEN 'Current' WHEN julianday('2026-06-30') - julianday(review_date) <= 30 THEN '1-30' WHEN julianday('2026-06-30') - julianday(review_date) <= 60 THEN '31-60' ELSE '61+' END AS bucket, COUNT(*), SUM(load - settled_load) FROM measurements WHERE finish_date IS NULL GROUP BY bucket",
    kind: "read",
    must: ["casewhen"]
  },
  c601: {
    r: 6,
    title: "Above Average",
    ask: "Show the names and target weights of weights above the average target_weight of all weights. Put the heaviest first.",
    ret: "name, target_weight",
    sql: "SELECT name, target_weight FROM weights WHERE target_weight > (SELECT AVG(target_weight) FROM weights) ORDER BY target_weight DESC",
    kind: "read",
    order: [1]
  },
  c602: {
    r: 6,
    title: "Hauberk Coach",
    ask: "List the names of courses who have ever ordered a Chain Hauberk. Sort the names A to Z.",
    ret: "name",
    sql: "SELECT name FROM courses WHERE course_id IN (SELECT o.course_id FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id JOIN weights i ON i.weight_id = ol.weight_id WHERE i.name = 'Chain Hauberk') ORDER BY name",
    kind: "read",
    order: [0]
  },
  c603: {
    r: 6,
    title: "Weights Without Runs",
    ask: "List the names and categories of weights that have never appeared on a run step.",
    ret: "name, category",
    sql: "SELECT name, category FROM weights i WHERE NOT EXISTS (SELECT 1 FROM run_steps ol WHERE ol.weight_id = i.weight_id)",
    kind: "read"
  },
  c604: {
    r: 6,
    title: "Overdue Somewhere",
    ask: "List the names of courses with at least one measurement due before 2026-06-30 whose finish_date is NULL. Sort the names A to Z.",
    ret: "name",
    sql: "SELECT c.name FROM courses c WHERE EXISTS (SELECT 1 FROM measurements i WHERE i.course_id = c.course_id AND i.finish_date IS NULL AND i.review_date < '2026-06-30') ORDER BY c.name",
    kind: "read",
    order: [0],
    must: ["exists"]
  },
  c608: {
    r: 6,
    title: "Latest Run per Course",
    ask: "For each course with a run, show the course ID, run ID, and date of their latest runs. Keep every run on their latest date.",
    ret: "course_id, run_id, run_date",
    sql: "SELECT o.course_id, o.run_id, o.run_date FROM runs o WHERE o.run_date = (SELECT MAX(o2.run_date) FROM runs o2 WHERE o2.course_id = o.course_id)",
    kind: "read"
  },
  c605: {
    r: 6,
    title: "A Table Made of a Query",
    ask: "Find the total value of each passed order by adding its line totals. Return the average and highest of those order values on a single row.",
    ret: "avg_total, max_total",
    sql: "SELECT AVG(total), MAX(total) FROM (SELECT o.run_id, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY o.run_id) t",
    kind: "read"
  },
  c606: {
    r: 6,
    title: "The Heaviest Completed Runs",
    ask: "Use a CTE of order totals to find the five largest passed runs. Show each run ID, course name, and total, largest total first.",
    ret: "run_id, course, total",
    sql: "WITH order_totals AS (SELECT o.run_id, o.course_id, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY o.run_id, o.course_id) SELECT t.run_id, c.name, t.total FROM order_totals t JOIN courses c ON c.course_id = t.course_id ORDER BY t.total DESC LIMIT 5",
    kind: "read",
    order: [2],
    must: ["cte"]
  },
  c607: {
    r: 6,
    title: "Chained CTEs",
    ask: "List courses whose passed load is higher than the average across courses with completed runs. Show the names and load totals, largest first.",
    ret: "name, load",
    sql: "WITH rev AS (SELECT c.course_id, c.name, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM courses c JOIN runs o ON o.course_id = c.course_id JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY c.course_id, c.name) SELECT name, total_load FROM rev WHERE total_load > (SELECT AVG(total_load) FROM rev) ORDER BY total_load DESC",
    kind: "read",
    order: [1],
    must: ["cte"]
  },
  c609: {
    r: 6,
    title: "Share of the Whole",
    ask: "List each weight category, its passed load, and its percentage of all passed load, rounded to one decimal place. Put the highest load first.",
    ret: "category, load, pct",
    sql: "WITH rev AS (SELECT i.category, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM run_steps ol JOIN runs o ON o.run_id = ol.run_id JOIN weights i ON i.weight_id = ol.weight_id WHERE o.status = 'Passed' GROUP BY i.category) SELECT category, total_load, ROUND(100.0 * total_load / (SELECT SUM(total_load) FROM rev), 1) FROM rev ORDER BY total_load DESC",
    kind: "read",
    order: [1]
  },
  c610: {
    r: 6,
    title: "courses Near Their load limits",
    ask: "Show the name, load_limit, and open balance of each course who owes more than 25% of their load limits. For each measurement with no finish_date, subtract settled_load from amount, then add those differences by course. Put the largest balance first.",
    ret: "name, load_limit, open_balance",
    sql: "WITH bal AS (SELECT course_id, SUM(load - settled_load) AS open_balance FROM measurements WHERE finish_date IS NULL GROUP BY course_id) SELECT c.name, c.load_limit, b.open_balance FROM courses c JOIN bal b ON b.course_id = c.course_id WHERE b.open_balance > 0.25 * c.load_limit ORDER BY b.open_balance DESC",
    kind: "read",
    order: [2]
  },
  c701: {
    r: 7,
    title: "Rank the Wares",
    ask: "List the name, target_weight, and target weight rank of each Tools weight. The highest target weight ranks first.",
    ret: "name, target_weight, price_rank",
    sql: "SELECT name, target_weight, RANK() OVER (ORDER BY target_weight DESC) FROM weights WHERE category = 'Tools'",
    kind: "read",
    must: ["window"]
  },
  c702: {
    r: 7,
    title: "Rank Within Category",
    ask: "List each weight’s category, name, target weight, and target weight rank within its own category. Give rank 1 to the heaviest weight in each category.",
    ret: "category, name, target_weight, price_rank",
    sql: "SELECT category, name, target_weight, RANK() OVER (PARTITION BY category ORDER BY target_weight DESC) FROM weights",
    kind: "read",
    must: ["window"]
  },
  c703: {
    r: 7,
    title: "Top Two per Category",
    ask: "Show the category, name, and target_weight of the two heaviest weights in each category.",
    ret: "category, name, target_weight",
    sql: "WITH r AS (SELECT category, name, target_weight, ROW_NUMBER() OVER (PARTITION BY category ORDER BY target_weight DESC) AS rn FROM weights) SELECT category, name, target_weight FROM r WHERE rn <= 2",
    kind: "read",
    must: ["window"]
  },
  c707: {
    r: 7,
    title: "One Latest Run per Course",
    ask: "Show the course ID, run ID, and date for one most recent order per course with runs. Break a tie on date using the larger run_id.",
    ret: "course_id, run_id, run_date",
    sql: "WITH r AS (SELECT course_id, run_id, run_date, ROW_NUMBER() OVER (PARTITION BY course_id ORDER BY run_date DESC, run_id DESC) AS rn FROM runs) SELECT course_id, run_id, run_date FROM r WHERE rn = 1",
    kind: "read",
    must: ["window"]
  },
  c704: {
    r: 7,
    title: "Running Total",
    ask: "For each month of 2026 with a passed order, show the month, passed load for that month, and total passed load through that month. Write each month as YYYY-MM and sort earliest first.",
    ret: "month, load, running_total",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.run_date) AS month, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' AND o.run_date >= '2026-01-01' GROUP BY month) SELECT month, total_load, SUM(total_load) OVER (ORDER BY month) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c706: {
    r: 7,
    title: "Share Within Group",
    ask: "Show each weight’s category, name, repetition counts, and percentage of the category’s repetition counts. Round the percentage to one decimal place.",
    ret: "category, name, repetitions, pct_of_category",
    sql: "SELECT category, name, repetitions, ROUND(100.0 * repetitions / SUM(repetitions) OVER (PARTITION BY category), 1) FROM weights",
    kind: "read",
    must: ["window"]
  },
  c709: {
    r: 7,
    title: "Moving Average",
    ask: "Show each recorded passed order month, its load total, and the average of that total and up to two preceding rows. Round the average to two decimal places and sort by month.",
    ret: "month, load, moving_avg",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.run_date) AS month, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY month) SELECT month, total_load, ROUND(AVG(total_load) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c705: {
    r: 7,
    title: "Month over Month",
    ask: "Show each month with passed runs, its load, and the change from the previous month in the result. Use NULL for the first month’s change and put the earliest month first.",
    ret: "month, load, change",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.run_date) AS month, SUM(ol.qty * ol.target_weight * (1 - ol.slack)) AS total_load FROM runs o JOIN run_steps ol ON ol.run_id = o.run_id WHERE o.status = 'Passed' GROUP BY month) SELECT month, total_load, total_load - LAG(total_load) OVER (ORDER BY month) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c801: {
    r: 8,
    title: "A New course",
    ask: "Add Pale Harbor holds to the practice copy as course_id 37. Set city to 'Saltmere', region to 'Coast', tier to 'Bronze', load_limit to 1500, and opened_date to '2026-06-30'. Leave spotter_id as NULL.",
    ret: null,
    sql: "INSERT INTO courses (course_id, name, city, region, tier, load_limit, opened_date, spotter_id) VALUES (37, 'Pale Harbor Supply', 'Saltmere', 'Coast', 'Bronze', 1500, '2026-06-30', NULL)",
    check: "SELECT * FROM courses WHERE course_id >= 35 ORDER BY course_id",
    kind: "dml"
  },
  c806: {
    r: 8,
    title: "Fill from a Query",
    ask: "In the existing watchlist table, add each course_id with at least one measurement due before 2026-05-01 whose finish_date is NULL. Insert one row per course with reason 'Overdue' and added_date '2026-06-30'.",
    ret: null,
    sql: "INSERT INTO watchlist (course_id, reason, added_date) SELECT DISTINCT course_id, 'Overdue', '2026-06-30' FROM measurements WHERE finish_date IS NULL AND review_date < '2026-05-01'",
    check: "SELECT * FROM watchlist ORDER BY course_id",
    kind: "dml",
    setup: "CREATE TABLE watchlist (course_id INTEGER PRIMARY KEY, reason TEXT NOT NULL, added_date TEXT)"
  },
  c802: {
    r: 8,
    title: "The target weight Rise",
    ask: "Raise target_weight by 10% for every weight in the Provisions category in the practice copy. Round the new target weights to two decimal places.",
    ret: null,
    sql: "UPDATE weights SET target_weight = ROUND(target_weight * 1.10, 2) WHERE category = 'Provisions'",
    check: "SELECT weight_id, target_weight FROM weights ORDER BY weight_id",
    kind: "dml"
  },
  c803: {
    r: 8,
    title: "Mark It settled",
    ask: "In the practice copy, mark measurement 5018 settled on 2026-06-30. Set its settled_load to its full amount.",
    ret: null,
    sql: "UPDATE measurements SET finish_date = '2026-06-30', settled_load = load WHERE measure_id = 5018",
    check: "SELECT measure_id, load, settled_load, finish_date FROM measurements ORDER BY measure_id",
    kind: "dml"
  },
  c808: {
    r: 8,
    title: "Retire Unused Weights",
    ask: "In the practice copy, set retired to 1 for every weight that has never appeared on a run step.",
    ret: null,
    sql: "UPDATE weights SET retired = 1 WHERE NOT EXISTS (SELECT 1 FROM run_steps ol WHERE ol.weight_id = weights.weight_id)",
    check: "SELECT weight_id, retired FROM weights ORDER BY weight_id",
    kind: "dml"
  },
  c804: {
    r: 8,
    title: "Remove Cancelled run steps",
    ask: "Delete the lines belonging to Cancelled runs from the practice copy.",
    ret: null,
    sql: "DELETE FROM run_steps WHERE run_id IN (SELECT run_id FROM runs WHERE status = 'Cancelled')",
    check: "SELECT run_id, COUNT(*), SUM(qty) FROM run_steps GROUP BY run_id ORDER BY run_id",
    kind: "dml"
  },
  c805: {
    r: 8,
    title: "Create a Watchlist",
    ask: "Create a watchlist table in the practice copy. Make course_id an INTEGER primary key, reason a TEXT column that cannot be NULL, and added_date a TEXT column.",
    ret: null,
    sql: "CREATE TABLE watchlist (course_id INTEGER PRIMARY KEY, reason TEXT NOT NULL, added_date TEXT)",
    check: "SELECT name, pk, \"notnull\" FROM pragma_table_info('watchlist') ORDER BY cid",
    kind: "dml"
  },
  c809: {
    r: 8,
    title: "A View of unsettled measurements",
    ask: "Create a view named open_receivables in the practice copy. Include measure_id, course_id, review_date, and amount minus settled_load in a column named balance. Keep only measurements whose finish_date is NULL.",
    ret: null,
    sql: "CREATE VIEW open_receivables AS SELECT measure_id, course_id, review_date, load - settled_load AS balance FROM measurements WHERE finish_date IS NULL",
    check: "SELECT measure_id, course_id, review_date, balance FROM open_receivables ORDER BY measure_id",
    kind: "dml"
  },
  c810: {
    r: 8,
    title: "Index the course Number",
    ask: "In the practice copy, create an index named idx_runs_course on the course_id column of runs.",
    ret: null,
    sql: "CREATE INDEX idx_runs_course ON runs (course_id)",
    check: "SELECT name FROM pragma_index_info('idx_runs_course')",
    kind: "dml"
  },
  c807: {
    r: 8,
    title: "One List from Two",
    ask: "List the names of Tallyport courses with the label 'course' and all stations with the label 'station'. Sort the combined list by name.",
    ret: "name, kind",
    sql: "SELECT name, 'Customer' AS kind FROM courses WHERE city = 'Tallyport' UNION ALL SELECT name, 'Vendor' FROM stations ORDER BY name",
    kind: "read",
    order: [0],
    must: ["union"]
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = LearningDrills;
