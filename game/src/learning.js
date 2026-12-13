/* ===== LEARNING: SQL lessons, deliberate practice and world-owned evidence ===== */
const Learning = (() => {
  const drills = typeof LearningDrills === 'undefined' ? require('./learning_drills.js') : LearningDrills;
  const bank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  const CONCEPTS = [];
  function lesson(id, circle, title, prerequisites, commands, body, code, example) {
    CONCEPTS.push({ id, circle, title, prerequisites, commands, ...bank.example(body,code,example) });
  }

  lesson('select', 0, 'Reading a table', [], ['SELECT', 'FROM'],
    'Choose a table with FROM, then use SELECT to name the columns you want. The result columns stay in the order you name them. A star gives you every column.',
    'SELECT name, city FROM courses;', 'One row reads Low Beam | Tallyport. The source card keeps its other fields.');
  lesson('sort', 1, 'Sorting rows', ['select'], ['ORDER BY', 'ASC', 'DESC'],
    'Use ORDER BY when the order of the rows matters. ASC goes from low to high or A to Z. DESC reverses that direction. Add a second key to sort rows tied on the first key.',
    'SELECT realm, name FROM stations\nORDER BY realm ASC, name DESC;', 'The two Dwarrowdeep stations stay together. Bench B comes before Bench A because name uses DESC.');
  lesson('limit', 1, 'Keeping the first rows', ['sort'], ['LIMIT'],
    'LIMIT keeps the first rows of the result. Sort before taking the first few, and give tied rows a second sort key if you need to decide which ones to keep.',
    'SELECT name, rest_days FROM stations\nORDER BY rest_days ASC, name ASC\nLIMIT 2;', 'The first two stations are Lower Bench and North Mills, with rest periods of 7 and 14 days.');
  lesson('distinct', 1, 'Removing duplicate rows', ['select'], ['DISTINCT'],
    'Use DISTINCT to list each different result once. With one column it keeps one row per value. With several columns it checks their whole combination.',
    'SELECT DISTINCT city, tier FROM courses;', 'Tallyport | Gold appears once even when several course cards share it. Tallyport | Silver is a different pair.');
  lesson('arithmetic', 1, 'Calculating a value on each row', ['select'], [],
    'Use +, -, * or / to calculate from the values on a row. Parentheses group work you want done first. With two whole numbers, SQLite division drops the fractional part, so use a decimal operand when you need it.',
    'SELECT name, target_weight - base_weight FROM weights;', 'A target weight of 25 and a base weight of 18 leave a difference of 7 ounces.');
  lesson('alias', 1, 'Naming an output column', ['select'], ['AS'],
    'Put AS and a name after a result column or calculation. The name labels the result without changing the table. You can also use it as a sort key.',
    'SELECT name, practice_minutes * 12 AS twelve_sessions\nFROM partners;', 'For Partner A, 9,800 multiplied by 12 gives 117,600 under twelve_sessions.');
  lesson('filter', 2, 'Choosing rows with WHERE', ['select'], ['WHERE', '=', '<>', '<', '>', '<=', '>='],
    'WHERE tests each row and keeps it when the condition is true. Use = for equal or <> for different. Put text values in single quotes and write numbers as numbers. You can also compare two columns on the same row.',
    "SELECT name FROM courses WHERE tier = 'Gold';", 'The Gold course card stays. The Silver course card drops out.');
  lesson('boolean', 2, 'Combining conditions', ['filter'], ['AND', 'OR', 'NOT'],
    'AND requires both conditions, OR requires at least one, and NOT reverses a true or false condition. SQL applies AND before OR. Use parentheses to keep an either-or choice together.',
    "SELECT name FROM courses\nWHERE region = 'North' AND (tier = 'Gold' OR tier = 'Silver');", 'A Silver course card marked North passes. A Gold card marked Coast fails the North condition.');
  lesson('in', 2, 'Checking a list of values', ['filter'], ['IN ('],
    'IN checks whether one value matches any member of a list. NOT IN leaves those matches out. A NULL in the list can leave a nonmatching comparison unknown, so use a list of known values when excluding rows.',
    "SELECT name, city FROM courses\nWHERE city IN ('Saltmere', 'Greywater');", 'Cards labeled Saltmere or Greywater pass the test.');
  lesson('between', 2, 'Checking an inclusive range', ['filter'], ['BETWEEN'],
    'BETWEEN checks whether a value falls between a lower and upper bound, including both ends. Dates written as YYYY-MM-DD sort chronologically as text and can use the same range test.',
    'SELECT name FROM weights WHERE target_weight BETWEEN 20 AND 60;', 'Weights of 20 and 60 ounces both pass. A weight of 60.01 ounces falls outside the range.');
  lesson('like', 2, 'Searching for a pattern', ['filter'], ['LIKE'],
    'LIKE matches a text pattern. A percent sign matches any number of characters, and an underscore matches exactly one. In these SQLite records, ordinary A to Z letters match regardless of case.',
    "SELECT name FROM weights WHERE name LIKE 'Iron %';", 'Iron Shortsword fits the pattern. Steel Longsword is left out.');
  lesson('null', 2, 'Checking missing values', ['select'], ['IS NULL', 'IS NOT NULL'],
    'NULL represents a missing value. Use IS NULL to find missing entries and IS NOT NULL to keep entries with values. A blank string and a zero still count as values.',
    'SELECT name FROM courses WHERE spotter_id IS NULL;', 'A course card without an assigned spotter appears in the result.');
  lesson('agg', 3, 'Counting and measuring rows', ['select'], ['COUNT(', 'COUNT(*)', 'SUM(', 'AVG(', 'MIN(', 'MAX('],
    'An aggregate returns one measurement for several rows. COUNT(*) counts rows. COUNT(column) counts known values. SUM adds values, AVG takes their average, and MIN and MAX find the ends of the range.',
    'SELECT COUNT(*), COUNT(spotter_id) FROM courses;', 'The first count is 36 course cards. The second is 32 cards with a spotter.');
  lesson('group', 3, 'One result row per group', ['agg'], ['GROUP BY'],
    'GROUP BY puts rows with equal keys together before you calculate an aggregate. Include the grouping columns in SELECT when you need to identify which group each result describes.',
    'SELECT category, COUNT(*) FROM weights GROUP BY category;', 'The result has one row per category, including Arms | 8.');
  lesson('having', 3, 'Filtering after counting', ['group', 'filter'], ['HAVING'],
    'WHERE filters the individual rows before grouping. HAVING evaluates the result of each group. Use it when a condition depends on a count, total or other aggregate.',
    'SELECT city, COUNT(*) FROM courses\nGROUP BY city HAVING COUNT(*) >= 5;', 'A city with five courses stays on the list, and a city with four is left out.');
  lesson('join', 4, 'Connecting related rows', ['select'], ['JOIN', 'ON'],
    'JOIN combines records whose ON condition matches. Use identifiers that describe the relationship. One matching row on the right gives one result, and several matches can produce several results for the same left row.',
    'SELECT weights.name, stations.name FROM weights\nJOIN stations ON weights.station_id = stations.station_id;', 'Iron Shortsword appears beside Bench A, the station with its station_id.');
  lesson('outer', 4, 'Keeping rows with no match', ['join', 'null'], ['LEFT JOIN'],
    'A LEFT JOIN keeps a row from the left table even if the right table has no match. Right-side columns are NULL on that row. To count matches, count a known right-side identifier instead of counting all result rows.',
    'SELECT courses.name, partners.name FROM courses\nLEFT JOIN partners ON courses.spotter_id = partners.partner_id;', 'A course with no spotter still appears, with NULL for the spotter’s name.');
  lesson('self', 4, 'Joining two copies of a table', ['join', 'relation-alias'], [],
    'A self-join looks at the same table in two roles. Give each side a different table alias, then write a condition that links the right records without pairing a row with itself by accident.',
    'SELECT e.name, lead.name FROM partners e\nJOIN partners lead ON e.coach_id = lead.partner_id;', 'Partner B and Partner A appear on a row as partner and coach.');
  lesson('relation-alias', 4, 'Giving tables short names', ['select'], ['AS'],
    'Write a short name after a table name to give that table an alias. Prefix a column with the alias and a dot to show which table it comes from. Each copy of a table needs its own alias in a self-join.',
    'SELECT o.run_id, c.name FROM runs o\nJOIN courses c ON o.course_id = c.course_id;', 'The run number comes from o and the course name comes from c.');
  lesson('case', 5, 'Choosing a value with CASE', ['select'], ['CASE', 'WHEN', 'THEN', 'ELSE', 'END'],
    'CASE tests its WHEN conditions in order and returns the value of the first match. An ELSE value covers the rows with no match. Without ELSE, those rows get NULL.',
    "SELECT name, CASE WHEN repetitions = 0 THEN 'Out' ELSE 'In stock' END\nFROM weights;", 'A quantity of zero reads Out. A quantity of 12 reads In stock.');
  lesson('coalesce', 5, 'Filling blanks in a report', ['null'], ['COALESCE('],
    'COALESCE returns the first value that is present. Use it to display a substitute on the report while leaving the original records alone.',
    'SELECT name, COALESCE(spotter_id, 0) FROM courses;', 'A card with spotter_id 7 keeps 7. A blank spotter field displays 0 in the result.');
  lesson('text', 5, 'Working with text', ['select'], ['LENGTH(', 'UPPER(', 'LOWER(', 'SUBSTR(', '||'],
    'Use || to join pieces of text. UPPER and LOWER change letter case. LENGTH counts characters, and SUBSTR takes a piece starting from a position. In SQLite, the first character is at position 1.',
    "SELECT UPPER(tier), name || ' (' || city || ')' FROM courses;", 'Gold becomes GOLD. The city appears in parentheses after the course name.');
  lesson('rounding', 5, 'Rounding a calculation', ['arithmetic'], ['ROUND('],
    'ROUND(value, places) gives a number rounded to that many decimal places. Round after the calculation so you keep the full precision while working.',
    'SELECT ROUND(5.376, 2);', 'The result is 5.38.');
  lesson('safe-math', 5, 'Handling zero and number types', ['arithmetic', 'null'], ['NULLIF(', 'CAST('],
    'NULLIF(a, b) returns NULL when the values match and returns a otherwise. Use it to mark a zero divisor as missing. CAST can turn a whole number into a REAL before dividing so you keep any fraction.',
    'SELECT CAST(1 AS REAL) / NULLIF(2, 0), 1 / NULLIF(0, 0);', 'The first result is 0.5 and the second is NULL.');
  lesson('date', 5, 'Reporting dates and time spans', ['select'], ["strftime('%Y-%m', ", 'date(', 'julianday('],
    'Use strftime to extract parts such as year and month. The date function can move a date forward or back by days. Subtract two julianday values to count the days between dates.',
    "SELECT strftime('%Y-%m', '2026-06-30'),\n  date('2026-06-30', '+2 days'),\n  julianday('2026-06-30') - julianday('2026-06-25');", 'The result is 2026-06 | 2026-07-02 | 5.');
  lesson('sub', 6, 'Using a query inside a query', ['filter'], ['IN ('],
    'A subquery holds a result for the surrounding query. Use one value for a single comparison, or one column of values with IN. If you expect one value, ask for it explicitly with a calculation such as MAX or AVG.',
    'SELECT name FROM weights\nWHERE target_weight > (SELECT AVG(target_weight) FROM weights);', 'A training weight of 25 ounces stays on the list if the average is 20 ounces.');
  lesson('exists', 6, 'Finding matching records', ['sub'], ['EXISTS ('],
    'EXISTS tests whether the subquery returns any row. Use it when one match is enough. The column list inside is immaterial, so SELECT 1 is enough.',
    'SELECT name FROM weights\nWHERE EXISTS (SELECT 1 FROM run_steps\n  WHERE run_steps.weight_id = weights.weight_id);', 'A training weight used in three run steps still appears only once. One matching step is enough.');
  lesson('correlated', 6, 'Checking each outer row', ['sub', 'relation-alias'], [],
    'A correlated subquery reads a value from the outer query. Link the two results when you need to check each course on its own.',
    'SELECT c.name FROM courses c\nWHERE NOT EXISTS (SELECT 1 FROM runs o\n  WHERE o.course_id = c.course_id);', 'For each course card, the check looks for runs with the same course number. A course with zero runs stays on the list.');
  lesson('derived', 6, 'Reading a result as a table', ['sub'], [],
    'Put a SELECT in parentheses after FROM to read its result like a table. Use this when you need to measure or filter values that a first query has already calculated.',
    'SELECT AVG(n) FROM (\n  SELECT city, COUNT(*) AS n FROM courses GROUP BY city\n) AS city_counts;', 'The inner query counts courses in each city. The outer query takes the average of those city counts.');
  lesson('cte', 6, 'Naming the steps with WITH', ['select'], ['WITH'],
    'WITH gives a result a name for the rest of the statement. Later parts of the query can use that result like a table. Put a comma between named steps when you need several.',
    "WITH coast AS (SELECT name FROM courses WHERE region = 'Coast')\nSELECT COUNT(*) FROM coast;", 'The first step collects the Coast courses. The second counts that list.');
  lesson('window', 7, 'Calculating across related rows', ['select'], ['OVER ('],
    'A window calculation sees several rows while keeping a result for each individual row. OVER states which rows and order the calculation can see. Empty parentheses give it the whole result.',
    'SELECT name, practice_minutes, AVG(practice_minutes) OVER () FROM partners;', 'Partner A keeps a value of 9,800. The average for all partners appears beside it.');
  lesson('rank', 7, 'Numbering and ranking rows', ['window', 'sort'], ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()'],
    'ROW_NUMBER gives every row its own position. RANK gives tied rows the same place and leaves a gap. DENSE_RANK gives tied rows the same place and closes that gap.',
    'SELECT name, rating, RANK() OVER (ORDER BY rating DESC) FROM stations;', 'If two stations share first place, the next station is third with RANK and second with DENSE_RANK.');
  lesson('partition', 7, 'Restarting a window by group', ['window'], ['PARTITION BY'],
    'PARTITION BY sets up a separate window for each group of rows. Every original result row stays on the list. A ranking or total starts again when it moves to another group.',
    'SELECT name, category, COUNT(*) OVER (PARTITION BY category)\nFROM weights;', 'Each Arms weight carries the Arms count of 8, and each weight in another category carries that category’s count.');
  lesson('frame', 7, 'Choosing which ordered rows count', ['window', 'sort'], ['ROWS BETWEEN', 'UNBOUNDED PRECEDING', 'CURRENT ROW'],
    'A window frame chooses a range around the current row. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW includes the current row and up to two earlier rows. UNBOUNDED PRECEDING starts at the beginning.',
    'SELECT station_id, SUM(rating) OVER (ORDER BY station_id\n  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)\nFROM stations;', 'For station 2 the running sum is 7, from ratings of 4 and 3.');
  lesson('lag', 7, 'Comparing with an adjacent row', ['window', 'sort'], ['LAG(', 'LEAD('],
    'LAG reads a value from the preceding row in the window order. LEAD looks ahead. At the edge where that row does not exist, the result is NULL unless you give a different default.',
    'SELECT station_id, rating, LAG(rating) OVER (ORDER BY station_id)\nFROM stations;', 'Station 1 has no previous rating. Station 2 has a previous rating of 4.');
  lesson('insert', 8, 'Adding rows in a practice copy', [], ['INSERT INTO', 'VALUES ('],
    'INSERT adds rows to a table. Name the destination columns and put the values in that same order. In these exercises you work on a fresh practice copy of the books.',
    "INSERT INTO stations (station_id, name, realm, rest_days, rating)\nVALUES (9, 'Quay Ropeworks', 'Coastlands', 10, 4);", 'The copy gets a new station with ID 9.');
  lesson('update', 8, 'Changing rows in a practice copy', ['filter'], ['UPDATE', 'SET'],
    'UPDATE changes existing rows. SET names the columns and their new values. Use WHERE to choose which rows change, and preview that condition with SELECT before you run the update.',
    'UPDATE stations SET rest_days = 8 WHERE station_id = 7;', 'Station 7 changes from 7 rest days to 8. The other stations keep their rest periods.');
  lesson('delete', 8, 'Removing rows in a practice copy', ['filter'], ['DELETE FROM'],
    'DELETE removes rows. Use WHERE to choose the rows, and preview the same condition with SELECT. A DELETE without WHERE empties the table in your copy.',
    'DELETE FROM partners WHERE partner_id = 12;', 'The partner with ID 12 is removed from the copy. The other partners stay.');
  lesson('create', 8, 'Defining a table', [], ['CREATE TABLE'],
    'CREATE TABLE defines a new table and the names and types of its columns. It creates an empty table ready to receive rows in the copy.',
    'CREATE TABLE dock_notes (note_id INTEGER, body TEXT);', 'The new table has columns note_id and body, and starts with zero rows.');
  lesson('constraints', 8, 'Setting rules for a table', ['create', 'null'], ['PRIMARY KEY', 'NOT NULL', 'UNIQUE', 'CHECK ('],
    'A constraint requires the stored data to follow a rule. A primary key identifies each row. NOT NULL requires a value, UNIQUE rejects duplicate values, and CHECK tests a condition.',
    'CREATE TABLE dock_slots (slot_id INTEGER PRIMARY KEY,\n  name TEXT NOT NULL UNIQUE, crates INTEGER CHECK (crates >= 0));', 'A slot with a name and 3 crates can be stored. A slot with a missing name or a negative crate count is rejected.');
  lesson('view', 8, 'Saving a report as a view', ['select'], ['CREATE VIEW'],
    'A view stores a query under a name. Reading the view runs that query on the current records. Use a view when you will run the same query repeatedly.',
    "CREATE VIEW coast_courses AS\nSELECT name, city FROM courses WHERE region = 'Coast';", 'Reading coast_courses returns the Coast course names and cities.');
  lesson('index', 8, 'Creating a lookup index', [], ['CREATE INDEX'],
    'An index lets SQLite look up matching values without always scanning the whole table. Choose a column people search often. The index adds work when the table changes and leaves query results the same.',
    'CREATE INDEX idx_runs_course ON runs (course_id);', 'The practice copy now has an index for course lookups in runs.');
  lesson('union', 8, 'Combining result lists', ['select', 'distinct'], ['UNION', 'UNION ALL'],
    'UNION puts two results into one list and removes duplicate rows. UNION ALL keeps every row. Give both queries the same number of columns in matching order.',
    'SELECT city FROM courses\nUNION SELECT realm FROM stations;', 'A city with many courses appears once, alongside the station realms.');
  lesson('transaction', 8, 'Reviewing changes together', [], ['BEGIN', 'COMMIT', 'ROLLBACK'],
    'BEGIN starts a transaction. COMMIT keeps the work. ROLLBACK cancels the uncommitted changes. Read the records inside the transaction to check them before choosing to keep or cancel the work.',
    'BEGIN;\nUPDATE stations SET rating = 3 WHERE station_id = 7;\nSELECT rating FROM stations WHERE station_id = 7;\nROLLBACK;', 'The check inside the transaction reads 3. After ROLLBACK the rating is 5 again.');

  const byId = new Map(CONCEPTS.map(c => [c.id, c]));
  const curriculum = [
    [],
    [['Sorting rows', 'sort'], ['Top and bottom lists', 'limit'], ['Removing duplicates', 'distinct']],
    [['Choosing rows', 'filter', 'boolean'], ['Lists and ranges', 'in', 'between'], ['Patterns and blanks', 'like', 'null']],
    [['Measuring rows', 'agg'], ['Measuring by group', 'group'], ['Keeping groups that qualify', 'having']],
    [['Connecting records', 'join'], ['Keeping unmatched records', 'outer'], ['Two roles for one table', 'self', 'relation-alias']],
    [['Labels and fallback values', 'case', 'coalesce'], ['Text and calculations', 'text', 'rounding', 'safe-math'], ['Dates and time spans', 'date']],
    [['Values from another query', 'sub'], ['Checking related records', 'exists', 'correlated'], ['Named steps and derived results', 'derived', 'cte']],
    [['Numbering and ranking', 'window', 'rank'], ['Groups and running totals', 'partition', 'frame', 'window'], ['Comparing adjacent rows', 'lag']],
    [['Adding, changing and removing rows', 'insert', 'update', 'delete'], ['Tables, views and indexes', 'create', 'constraints', 'view', 'index'], ['Combining lists and reviewing changes', 'union', 'transaction']]
  ];
  function specialists(circle) {
    return (curriculum[circle] || []).map(([title, ...concepts], i) => ({ id: `${circle}.${i}`, title, concepts }));
  }
  const regionConcepts = circle => CONCEPTS.filter(c => c.circle === circle).map(c => c.id);

  /* Tokenize the SQL needed by the game catalog. Literal and quoted identifier
     tokens stay distinct, so names such as "order by" cannot teach a clause. */
  const TOKEN = /--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[a-z_][a-z_\d]*|\|\||<>|<=|>=|!=|==|[^\s]/gi;
  function tokens(sql) {
    const engine = typeof Engine === 'undefined' ? require('./engine.js') : Engine;
    return (engine.clean(sql).match(TOKEN) || [])
      .filter(t => !/^(--|\/\*)/.test(t))
      .map(t => /^[a-z_]/i.test(t) ? t.toUpperCase() : t);
  }
  const isIdentifier = name => !!name && /^[A-Z_"`\[]/.test(name);
  function projectionForm(sql) {
    const parts = tokens(sql), from = parts.indexOf('FROM');
    if (parts[0] !== 'SELECT' || from < 2) return null;
    let fields = [[]];
    for (const part of parts.slice(1, from)) {
      if (part === ',') fields.push([]);
      else fields.at(-1).push(part);
    }
    fields = fields.map(field => field.length === 3 && field[1] === '.' && isIdentifier(field[0]) ? field.slice(2) : field);
    if (fields.length === 1 && fields[0].length === 1 && fields[0][0] === '*') return 'all';
    return fields.every(field => field.length === 1 && isIdentifier(field[0])) ? 'named' : null;
  }
  const identifier = name => /^(["`\[])/.test(name) ? name.slice(1, -1).toUpperCase() : name;
  const columnBoundary = new Set(['FROM', 'WHERE', 'GROUP', 'HAVING', 'ORDER', 'LIMIT', 'JOIN', 'INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS', 'ON', 'USING', 'UNION', 'EXCEPT', 'INTERSECT', 'SET', 'VALUES', 'RETURNING', 'WINDOW', 'INDEXED', 'NOT', 'SELECT', 'ASC', 'DESC', 'END', 'COLLATE']);
  function inspect(sql) {
    const parts = tokens(sql), found = new Set(), tables = new Set();
    const query = parent => ({ parent, aliases: new Set(), names: new Set() });
    const frames = [{ query: query(null), between: 0 }], locations = [];
    const dataset = name => { if (isIdentifier(name)) tables.add(identifier(name).toLowerCase()); };
    const add = (...ids) => ids.forEach(id => found.add(id));
    for (let i = 0; i < parts.length; i++) {
      const t = parts[i], next = parts[i + 1], prev = parts[i - 1];
      let frame = frames.at(-1);
      if (t === '(') {
        const nested = next === 'SELECT' || next === 'WITH';
        if (nested && prev !== 'AS') add('sub');
        frame = { query: nested ? query(frame.query) : frame.query, between: 0,
          window: prev === 'OVER' || frame.window, cast: prev === 'CAST', derived: nested && ['FROM', 'JOIN'].includes(prev) };
        frames.push(frame);
      }
      if (t === ')' && frames.length > 1) {
        const closed = frames.pop();
        if (closed.derived) {
          const explicit = next === 'AS', alias = parts[i + (explicit ? 2 : 1)];
          if (isIdentifier(alias) && !columnBoundary.has(alias)) {
            frames.at(-1).query.aliases.add(identifier(alias));
            add('relation-alias');
            if (explicit) i++;
          }
        }
      }
      if ([';', 'UNION', 'EXCEPT', 'INTERSECT'].includes(t)) frame.query = query(frame.query.parent);
      locations[i] = frame.query;
      if (t === 'SELECT') { add('select'); frame.projection = true; }
      if (t === 'FROM' || t === ';' || columnBoundary.has(t) && t !== 'SELECT' && t !== 'END') frame.projection = false;
      if (t === 'ORDER' && next === 'BY' || ['ASC', 'DESC'].includes(t)) add('sort');
      if (t === 'LIMIT') add('limit');
      if (t === 'DISTINCT') add('distinct');
      if (['+', '-', '/', '%'].includes(t) ||
          (t === '*' && !['SELECT', 'DISTINCT', '(', '.'].includes(prev) && next !== 'FROM')) add('arithmetic');
      if (t === 'WHERE') add('filter');
      if (frame.window && ['ROWS', 'RANGE', 'GROUPS'].includes(t) &&
          ['BETWEEN', 'UNBOUNDED', 'CURRENT'].includes(next)) add('frame');
      if (t === 'BETWEEN') {
        frame.between++;
        if (!frame.window || !['ROWS', 'RANGE', 'GROUPS'].includes(prev)) add('between');
      }
      if (t === 'AND') {
        if (frame.between) frame.between--;
        else add('boolean');
      }
      if (t === 'OR' || (t === 'NOT' && !['NULL', 'EXISTS', 'IN', 'LIKE', 'BETWEEN', 'INDEXED'].includes(next) && prev !== 'IS')) add('boolean');
      if (t === 'IN' && next === '(') add('in');
      if (t === 'LIKE' || t === 'GLOB') add('like');
      if (t === 'NULL' && !(prev === 'NOT' && parts[i - 2] !== 'IS' && found.has('create'))) add('null');
      if (['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'TOTAL', 'GROUP_CONCAT'].includes(t) && next === '(') add('agg');
      if (t === 'GROUP' && next === 'BY') add('group');
      if (t === 'HAVING') add('having');
      if (t === 'JOIN') { add('join'); if (['LEFT', 'RIGHT', 'FULL', 'OUTER'].includes(prev)) add('outer'); }
      if (t === 'CASE') add('case');
      if (['COALESCE', 'IFNULL'].includes(t) && next === '(') add('coalesce');
      if (t === '||' || (['UPPER', 'LOWER', 'LENGTH', 'SUBSTR', 'SUBSTRING', 'TRIM', 'LTRIM', 'RTRIM', 'REPLACE', 'INSTR', 'PRINTF'].includes(t) && next === '(')) add('text');
      if (t === 'ROUND' && next === '(') add('rounding');
      if (['CAST', 'NULLIF'].includes(t) && next === '(') add('safe-math');
      if (['DATE', 'TIME', 'STRFTIME', 'JULIANDAY', 'DATETIME', 'UNIXEPOCH'].includes(t) && next === '(') add('date');
      if (t === 'EXISTS' && next === '(') add('exists');
      if (t === 'WITH') add('cte');
      if (t === 'OVER' && next === '(') add('window');
      if (['ROW_NUMBER', 'RANK', 'DENSE_RANK', 'NTILE'].includes(t) && next === '(') add('rank');
      if (t === 'PARTITION' && next === 'BY') add('partition');
      if (['LAG', 'LEAD'].includes(t) && next === '(') add('lag');
      if (t === 'INSERT' || t === 'REPLACE' && next === 'INTO') add('insert');
      if (t === 'UPDATE') { add('update'); dataset(next); if (isIdentifier(next)) frame.query.aliases.add(identifier(next)); }
      if (t === 'DELETE') add('delete');
      if (t === 'TABLE' && ['CREATE', 'TEMP', 'TEMPORARY'].includes(prev)) { add('create'); dataset(next); }
      if (t === 'VIEW' && ['CREATE', 'TEMP', 'TEMPORARY'].includes(prev)) { add('view'); dataset(next); }
      if (t === 'INDEX' && ['CREATE', 'UNIQUE'].includes(prev)) add('index');
      if ((t === 'PRIMARY' && next === 'KEY') || (t === 'NOT' && next === 'NULL' && prev !== 'IS') || t === 'UNIQUE' || t === 'CHECK' || t === 'REFERENCES') add('constraints');
      if (['UNION', 'EXCEPT', 'INTERSECT'].includes(t)) add('union');
      if (['BEGIN', 'COMMIT', 'ROLLBACK', 'SAVEPOINT', 'RELEASE'].includes(t)) add('transaction');

      if (t === 'FROM' || t === 'JOIN' || t === 'INTO') {
        if (next === '(' && t !== 'INTO') add('derived');
        if (isIdentifier(next)) {
          const relation = identifier(next), scope = frame.query;
          if (t === 'JOIN' && scope.names.has(relation)) add('self');
          scope.names.add(relation);
          scope.aliases.add(relation);
          dataset(next);
          const explicit = parts[i + 2] === 'AS', alias = parts[i + (explicit ? 3 : 2)];
          if (t !== 'INTO' && isIdentifier(alias) && !columnBoundary.has(alias)) {
            scope.aliases.add(identifier(alias));
            add('relation-alias');
            if (explicit) i += 2;
          }
        }
      }
      if (t === 'ON' && found.has('index')) dataset(next);
      if (t === 'AS' && next !== '(' && !frame.cast && parts[i - 2] !== 'VIEW') add('alias');
      // SQLite accepts a result name without AS. Look only at the end of
      // a projected expression, outside function calls and table clauses.
      if (frame.projection && isIdentifier(t) && !columnBoundary.has(t) &&
          (!next || next === ',' || next === ';' || next === ')' || columnBoundary.has(next)) &&
          (prev === ')' || isIdentifier(prev) && !columnBoundary.has(prev) && !['DISTINCT', 'ALL', 'WHEN', 'THEN', 'ELSE'].includes(prev) ||
            /^[0-9']/.test(prev || ''))) add('alias');
    }
    for (let i = 0; i < parts.length - 1; i++) {
      if (parts[i + 1] !== '.' || !isIdentifier(parts[i]) || !locations[i]) continue;
      const name = identifier(parts[i]), current = locations[i];
      if (current.aliases.has(name)) continue;
      for (let parent = current.parent; parent; parent = parent.parent) {
        if (parent.aliases.has(name)) { add('correlated'); break; }
      }
    }
    const cteNames = new Set(parts.flatMap((t, i) => (parts[i - 1] === 'WITH' || parts[i - 1] === ',') &&
      parts[i + 1] === 'AS' && parts[i + 2] === '(' ? [identifier(t).toLowerCase()] : []));
    for (const name of cteNames) tables.delete(name);
    return { concepts: CONCEPTS.filter(c => found.has(c.id)).map(c => c.id), datasets: [...tables].sort() };
  }

  const conceptsFor = sql => inspect(sql).concepts;


  // Bounty identity survives a new question. A requested family never falls
  // across to another family if its eligible pool happens to be empty.
  const bountyFamily = {
    b101: 'sort', b102: 'limit', b103: 'distinct', b104: 'arithmetic',
    b201: 'boolean', b202: 'filter', b203: 'null', b204: 'like', b205: 'between',
    b301: 'group-count', b302: 'group-measure', b303: 'having', b304: 'agg',
    b401: 'order-join', b402: 'vendor-join', b403: 'revenue-join', b404: 'missing-join',
    b501: 'case', b502: 'month', b503: 'date', b504: 'side-by-side',
    b601: 'scalar', b602: 'in-subquery', b603: 'exists', b604: 'cte',
    b701: 'rank', b702: 'running', b703: 'partition-rank', b704: 'lag',
    b801: 'update', b802: 'delete', b803: 'insert', b804: 'union'
  };
  const catalog = [];
  function questions(r, family, specialist, rows) {
    for (const [variant, ask, ret, sql, order, options] of rows) {
      catalog.push({ id: `practice.${r}.${variant}`, r, kind: 'read',
        title: specialists(r)[specialist]?.title || 'Reading the records',
        specialist: r ? `${r}.${specialist}` : 'intro',
        family, variant, ask, ret, sql, order, ...options });
    }
  }
  function contracts(family, specialist, ids) {
    for (const id of ids.split(' ')) {
      const task = drills[id];
      catalog.push({ id, ...task, specialist: `${task.r}.${specialist}`, family });
    }
  }

  questions(0, 'select', 'intro', [
    ['column-text', 'Show the name of every station.', 'name', 'SELECT name FROM stations'],
    ['column-number', 'Show the repetition counts for every weight, including quantities that occur more than once.', 'stock_qty', 'SELECT repetitions FROM weights'],
    ['customer-city', 'Show the city of every course.', 'city', 'SELECT city FROM courses'],
    ['employee-role', 'Show the role of every partner.', 'role', 'SELECT role FROM partners'],
    ['whole-items', 'Show everything in the weights table.', 'all columns', 'SELECT * FROM weights'],
    ['whole-customers', 'Show everything in the courses table.', 'all columns', 'SELECT * FROM courses'],
    ['two-fields', 'Show each course’s name followed by their city.', 'name, city', 'SELECT name, city FROM courses'],
    ['two-reordered', 'Show the first training date followed by the name for every partner.', 'start_date, name', 'SELECT start_date, name FROM partners'],
    ['three-fields', 'Show the run number, date and status for every run, in that column order.', 'run_id, run_date, status', 'SELECT run_id, run_date, status FROM runs'],
    ['three-reordered', 'Show the realm, rating and name of every station in that column order.', 'realm, rating, name', 'SELECT realm, rating, name FROM stations'],
    ['whole-table', 'Show every row and column of the partners table in its original column order.', 'all columns', 'SELECT * FROM partners'],
    ['four-reordered', 'Show each weight’s category, name, repetition counts and target weight in that column order.', 'category, name, repetitions, target_weight', 'SELECT category, name, repetitions, target_weight FROM weights']
  ]);
  questions(1, 'sort', 0, [
    ['sort-text-only', 'Show just the station names from A to Z.', 'name', 'SELECT name FROM stations ORDER BY name', [0]],
    ['sort-text-reverse', 'Show each course’s city and name, with names from Z to A.', 'city, name', 'SELECT city, name FROM courses ORDER BY name DESC', [1]],
    ['sort-number-up', 'Show the weight name and target weight with the lightest first. weights with equal target weights can come in either order.', 'name, target_weight', 'SELECT name, target_weight FROM weights ORDER BY target_weight ASC', [1]],
    ['sort-number-down', 'Show each partner’s practice minutes followed by name, with practice minutes highest first.', 'practice minutes, name', 'SELECT practice_minutes, name FROM partners ORDER BY practice_minutes DESC', [0]],
    ['sort-date', 'Show the run date, status and run number, with the newest dates first. runs on the same date can appear in any order.', 'run_date, status, run_id', 'SELECT run_date, status, run_id FROM runs ORDER BY run_date DESC', [0]],
    ['sort-mixed-keys', 'Show each station’s realm, rating and name. Sort realms from A to Z and, within a realm, put higher ratings first.', 'realm, rating, name', 'SELECT realm, rating, name FROM stations ORDER BY realm ASC, rating DESC', [0, 1]],
    ['sort-two-text-keys', 'Show each course’s city and name. Sort cities from Z to A and names from A to Z within each city.', 'city, name', 'SELECT city, name FROM courses ORDER BY city DESC, name', [0, 1]],
    ['sort-three-keys', 'Show category, target weight, name and quantity for each weight. Sort categories from A to Z, target weights from high to low within each category, then names from A to Z when both match.', 'category, target_weight, name, repetitions', 'SELECT category, target_weight, name, repetitions FROM weights ORDER BY category, target_weight DESC, name', [0, 1, 2]]
  ]);
  questions(1, 'limit', 1, [
    ['limit-name-prefix', 'Show just the first four course names in alphabetical order.', 'name', 'SELECT name FROM courses ORDER BY name LIMIT 4', [0]],
    ['limit-first-date', 'Show the name and first training date of the first training date.', 'name, start_date', 'SELECT name, start_date FROM partners ORDER BY start_date LIMIT 1', [1]],
    ['limit-short-delivery', 'Show the three shortest rest periods with the station name first. Sort shortest first, breaking ties by name from A to Z.', 'name, rest_days', 'SELECT name, rest_days FROM stations ORDER BY rest_days, name LIMIT 3', [1, 0]],
    ['limit-high-price', 'Show the target weights and names of the five heaviest weights, with target weights highest first and names from Z to A for ties.', 'target_weight, name', 'SELECT target_weight, name FROM weights ORDER BY target_weight DESC, name DESC LIMIT 5', [0, 1]],
    ['limit-low-stock', 'Show the name, category and quantity of the six weights with the fewest repetitions. Sort by quantity from low to high, then name from A to Z.', 'name, category, repetitions', 'SELECT name, category, repetitions FROM weights ORDER BY repetitions, name LIMIT 6', [2, 0]],
    ['limit-recent-orders', 'Show the dates, order numbers and statuses of the five newest runs. For the same date, put the larger run number first.', 'run_date, run_id, status', 'SELECT run_date, run_id, status FROM runs ORDER BY run_date DESC, run_id DESC LIMIT 5', [0, 1]],
    ['limit-category-list', 'Show the first five weight names and categories after sorting categories from A to Z and names from Z to A within each category.', 'name, category', 'SELECT name, category FROM weights ORDER BY category, name DESC LIMIT 5', [1, 0]],
    ['limit-delivery-three-keys', 'Show the four stations with the highest ratings. Break ties first by the shortest rest days, then by name from A to Z. Return their names, ratings and rest days in that column order.', 'name, rating, rest_days', 'SELECT name, rating, rest_days FROM stations ORDER BY rating DESC, rest_days, name LIMIT 4', [1, 2, 0]]
  ]);
  questions(1, 'distinct', 2, [
    ['unique-one', 'Show which city names occur in the course table, with each city once. Any row order is fine.', 'city', 'SELECT DISTINCT city FROM courses'],
    ['unique-one-alpha', 'Show the station realms from A to Z. Include each realm once.', 'realm', 'SELECT DISTINCT realm FROM stations ORDER BY realm', [0]],
    ['unique-one-numeric', 'Show each station rating once, highest rating first.', 'rating', 'SELECT DISTINCT rating FROM stations ORDER BY rating DESC', [0]],
    ['unique-pair', 'Show each different course tier and city combination, in that column order. Any row order is fine.', 'tier, city', 'SELECT DISTINCT tier, city FROM courses'],
    ['unique-pair-mixed-sort', 'Show each combination of setup cards status and station number once. Sort status from A to Z and station numbers from high to low within a status.', 'status, station_id', 'SELECT DISTINCT status, station_id FROM setups ORDER BY status, station_id DESC', [0, 1]],
    ['unique-triple', 'Show each different combination of region, city and tier from the course table, in that column order.', 'region, city, tier', 'SELECT DISTINCT region, city, tier FROM courses'],
    ['unique-top-values', 'Show the three highest different station ratings, highest first. Repeated ratings should take up only one row.', 'rating', 'SELECT DISTINCT rating FROM stations ORDER BY rating DESC LIMIT 3', [0]],
    ['unique-pair-prefix', 'Show the five earliest different date and status combinations from runs. For the same date, order the statuses from A to Z. Return the date followed by status.', 'run_date, status', 'SELECT DISTINCT run_date, status FROM runs ORDER BY run_date, status LIMIT 5', [0, 1]]
  ]);
  questions(1, 'arithmetic', null, [
    ['calc-margin', 'Show each weight’s name and its target weight minus its base weight. Name that result weight_difference.', 'name, weight_difference', 'SELECT name, target_weight - base_weight AS weight_difference FROM weights'],
    ['calc-stock', 'Show each weight’s name, then quantity times base weight as stock_value. Sort largest stock value first. Equal values may appear in either order.', 'name, stock_value', 'SELECT name, repetitions * base_weight AS stock_value FROM weights ORDER BY stock_value DESC', [1]],
    ['calc-pair', 'Show partner name, practice minutes and practice minutes times 12 as extended_minutes, in that order. Sort from lowest extended practice total to highest.', 'name, practice minutes, extended_minutes', 'SELECT name, practice_minutes, practice_minutes * 12 AS extended_minutes FROM partners ORDER BY extended_minutes ASC', [2]],
    ['calc-remaining', 'Show the four measurements with the greatest amount still due, sorted from largest to smallest balance. Break ties by smaller measurement number. Return measurement number and amount minus settled_load as balance.', 'measure_id, balance', 'SELECT measure_id, load - settled_load AS balance FROM measurements ORDER BY balance DESC, measure_id LIMIT 4', [1, 0]],
    ['calc-reverse', 'Show each partner’s practice minutes multiplied by 12, then add 100 minutes as extended_total, followed by their name. Put the highest amount first.', 'extended_total, name', 'SELECT practice_minutes * 12 + 100 AS extended_total, name FROM partners ORDER BY extended_total DESC', [0]],
    ['calc-two-values', 'Show each weight’s name, target weight minus base weight as weight_difference, and quantity times base weight as stock_value. Leave the rows in any order.', 'name, weight_difference, stock_value', 'SELECT name, target_weight - base_weight AS weight_difference, repetitions * base_weight AS stock_value FROM weights']
  ]);

  contracts('filter', 0, 'c201 c202');
  contracts('boolean', 0, 'c203 c209');
  questions(2, 'boolean', 0, [
    ['or-vendor', 'Show the names and ratings of stations with a rating of 5 or a rest days of at most 14 days.', 'name, rating', 'SELECT name, rating FROM stations WHERE rating = 5 OR rest_days <= 14'],
    ['not-delayed', 'Show the station names and rest days for days other than 14, keeping only stations rated at least 4.', 'name, rest_days', 'SELECT name, rest_days FROM stations WHERE NOT (rest_days = 14) AND rating >= 4'],
    ['low-stock-paired', 'List weights whose repetition count is positive and below target_reps. Return their names and repetition counts with the lowest counts first.', 'name, repetitions', 'SELECT name, repetitions FROM weights WHERE repetitions > 0 AND repetitions < target_reps ORDER BY repetitions', [1]]
  ]);
  contracts('in', 1, 'c204');
  contracts('between', 1, 'c205 c210');
  questions(2, 'in', 1, [
    ['outside-list', 'Show the status and run number of every run that is neither Cancelled nor Open.', 'status, run_id', "SELECT status, run_id FROM runs WHERE status NOT IN ('Cancelled', 'Open')"]
  ]);
  questions(2, 'between', 1, [
    ['outside-range', 'Show the name and rating of stations with ratings below 3 or above 4.', 'name, rating', 'SELECT name, rating FROM stations WHERE rating NOT BETWEEN 3 AND 4'],
    ['range-and-kind', 'Show the names and target weights of Tools weighing from 3 through 30 ounces, including the endpoints. Sort by name from A to Z.', 'name, target_weight', "SELECT name, target_weight FROM weights WHERE category = 'Tools' AND target_weight BETWEEN 3 AND 30 ORDER BY name", [0]]
  ]);
  contracts('like', 2, 'c206');
  contracts('null', 2, 'c207 c208');
  questions(2, 'like', 2, [
    ['like-prefix', 'Show just the names of courses whose names start with The followed by a space.', 'name', "SELECT name FROM courses WHERE name LIKE 'The %'"],
    ['like-suffix', 'Show names and realms for stations whose names end in Mills or Looms.', 'name, realm', "SELECT name, realm FROM stations WHERE name LIKE '%Mills' OR name LIKE '%Looms'"]
  ]);
  questions(2, 'null', 2, [
    ['known-delivery', 'Show the setup ID and completion date for setups with a known completed_date.', 'setup_id, completed_date', 'SELECT setup_id, completed_date FROM setups WHERE completed_date IS NOT NULL'],
    ['not-assigned-pattern', 'Show names and cities for courses with no assigned spotters whose names have a space in them.', 'name, city', "SELECT name, city FROM courses WHERE spotter_id IS NULL AND name LIKE '% %'"]
  ]);

  contracts('agg', 0, 'c301 c302 c303 c309');
  questions(3, 'agg', 0, [
    ['filtered-extremes', 'Return the earliest and latest measurement dates for measurements that have been settled in full.', 'oldest, newest', 'SELECT MIN(measure_date), MAX(measure_date) FROM measurements WHERE finish_date IS NOT NULL']
  ]);
  contracts('group-count', 1, 'c304 c306');
  contracts('group-measure', 1, 'c305');
  questions(3, 'group-measure', 1, [
    ['pair-groups', 'For each course city and tier combination that occurs in the table, show the city, tier and lowest load limits in that combination.', 'city, tier, lowest', 'SELECT city, tier, MIN(load_limit) FROM courses GROUP BY city, tier'],
    ['knowns-by-tier', 'For each tier, show the tier, its total course count and its count of courses with known spotters.', 'tier, courses, with_rep', 'SELECT tier, COUNT(*), COUNT(spotter_id) FROM courses GROUP BY tier'],
    ['sum-and-order', 'Show each station number in the weight table and the total units of stock it holds, largest total first. Equal totals may come in either order.', 'station_id, units', 'SELECT station_id, SUM(repetitions) FROM weights GROUP BY station_id ORDER BY SUM(repetitions) DESC', [1]]
  ]);
  contracts('having', 2, 'c307 c308');
  questions(3, 'having', 2, [
    ['having-range', 'Show the category and highest target weight in categories with a heaviest weight costing at least 40 ounces.', 'category, highest', 'SELECT category, MAX(target_weight) FROM weights GROUP BY category HAVING MAX(target_weight) >= 40'],
    ['having-count-gap', 'Show each tier with at least one course missing a spotters. Give tier, all course count, and count with a spotter.', 'tier, courses, with_rep', 'SELECT tier, COUNT(*), COUNT(spotter_id) FROM courses GROUP BY tier HAVING COUNT(*) > COUNT(spotter_id)'],
    ['having-total', 'Show weight numbers and total quantities from run_steps. Include only weights whose total quantity is greater than 50.', 'weight_id, units', 'SELECT weight_id, SUM(qty) FROM run_steps GROUP BY weight_id HAVING SUM(qty) > 50']
  ]);


  contracts('order-join', 0, 'c401 c404');
  contracts('vendor-join', 0, 'c402 c403');
  contracts('revenue-join', 0, 'c405 c406');
  questions(4, 'order-join', 0, [
    ['join-purchase-id', 'Show setup ID, station name and run date on each Cancelled setup.', 'setup_id, station, run_date', "SELECT p.setup_id, v.name, p.run_date FROM setups p JOIN stations v ON p.station_id = v.station_id WHERE p.status = 'Cancelled'"]
  ]);
  contracts('missing-join', 1, 'c407 c408 c409 c411');
  questions(4, 'missing-join', 1, [
    ['join-optional-manager', 'Show every course name, then the name and role of the assigned spotters. Leave both spotter columns NULL for unassigned courses.', 'course, spotter, role', 'SELECT c.name, e.name, e.role FROM courses c LEFT JOIN partners e ON c.spotter_id = e.partner_id'],
    ['join-purchase-match', 'Show the name and setup ID for each station and its Open setups. Keep a station with no Open setups as a row with a NULL setup ID.', 'station, setup_id', "SELECT v.name, p.setup_id FROM stations v LEFT JOIN setups p ON p.station_id = v.station_id AND p.status = 'Open'"]
  ]);
  contracts('self', 2, 'c410');
  questions(4, 'self', 2, [
    ['self-peer', 'List pairs of different stations in the same realm. Give both names and their shared realm. Put the lower station number first in each pair so it appears once.', 'first station, second station, realm', 'SELECT v.name, peer.name, v.realm FROM stations v JOIN stations peer ON peer.realm = v.realm AND v.station_id < peer.station_id'],
    ['self-tie', 'Find pairs of runs placed by the same course on the same date. Return the lower run number, higher run number and shared date. List each pair once.', 'first order, second order, run_date', 'SELECT o.run_id, peer.run_id, o.run_date FROM runs o JOIN runs peer ON peer.course_id = o.course_id AND peer.run_date = o.run_date AND o.run_id < peer.run_id'],
    ['self-aggregate', 'Show each coach’s name and the number of partners directly reporting to that coach. Include coach with at least one report.', 'coach, reports', 'SELECT m.name, COUNT(*) FROM partners m JOIN partners e ON m.partner_id = e.coach_id GROUP BY m.partner_id, m.name'],
    ['self-chain', 'Show each partner who reports to someone who also has a coach. Return the partner name, direct coach name and that coach’s coach, in that order.', 'partner, coach, senior coach', 'SELECT e.name, m.name, lead.name FROM partners e JOIN partners m ON m.partner_id = e.coach_id JOIN partners lead ON lead.partner_id = m.coach_id']
  ]);

  contracts('case', 0, 'c501');
  contracts('coalesce', 0, 'c502');
  questions(5, 'case', 0, [
    ['status-label', 'Show each run number and a tag. Use Sent for passed, Waiting for Open and Void for Cancelled.', 'run_id, tag', "SELECT run_id, CASE status WHEN 'Passed' THEN 'Sent' WHEN 'Open' THEN 'Waiting' ELSE 'Void' END AS tag FROM runs"]
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-date', 'Show each setup ID and the received date. Where the received date is missing, show the expected date instead.', 'setup_id, setup_date', 'SELECT setup_id, COALESCE(completed_date, planned_date) AS setup_date FROM setups'],
    ['fallback-three', 'Show the measurement number and the first available date in this sequence. Use finish_date first, then review_date, then measure_date.', 'measure_id, recorded_date', 'SELECT measure_id, COALESCE(finish_date, review_date, measure_date) FROM measurements']
  ]);
  contracts('text-math', 1, 'c503 c504 c510')
  contracts('side-by-side', 0, 'c507')
  contracts('side-by-side', 1, 'c509');
  questions(5, 'text-math', 1, [
    ['label-length', 'Show each station’s name in lowercase and the number of characters in the original name, including spaces.', 'name, length', 'SELECT LOWER(name), LENGTH(name) FROM stations'],
    ['safe-quotient', 'Show the weight name and target weight divided by repetition counts. Return NULL for weights with no repetitions, and round the result to two decimal places.', 'name, per_unit', 'SELECT name, ROUND(target_weight / NULLIF(repetitions, 0), 2) FROM weights'],
    ['safe-percent', 'Show each measurement number and its settled percentage. Use 100 times settled_load divided by amount, show NULL for a zero amount and round to one decimal place.', 'measure_id, percent_settled', 'SELECT measure_id, ROUND(100.0 * settled_load / NULLIF(load, 0), 1) FROM measurements'],
    ['abbr-and-percent', 'Find measurements with a known settlement date. Show each measurement number, the first seven characters of the settlement date, and its settled fraction to two decimal places. Return NULL for a zero amount.', 'measure_id, finish_month, share', 'SELECT measure_id, SUBSTR(finish_date, 1, 7), ROUND(settled_load / NULLIF(load, 0), 2) FROM measurements WHERE finish_date IS NOT NULL']
  ]);
  contracts('month', 2, 'c505');
  contracts('date', 2, 'c506 c508');
  questions(5, 'month', 2, [
    ['day-part', 'Show each setup ID and the day of its planned date as two digits, such as 05.', 'setup_id, expected_day', "SELECT setup_id, strftime('%d', planned_date) FROM setups"]
  ]);
  questions(5, 'date', 2, [
    ['date-add-week', 'Show each measurement number and the date seven days after the due date, written as YYYY-MM-DD.', 'measure_id, reminder_date', "SELECT measure_id, date(review_date, '+7 days') FROM measurements"],
    ['date-arrival-gap', 'Show setup ID and the number of days from order to arrival, using only runs with a received date. Put shorter waits first, with equal waits in any order.', 'setup_id, days', 'SELECT setup_id, julianday(completed_date) - julianday(run_date) AS days FROM setups WHERE completed_date IS NOT NULL ORDER BY days', [1]]
  ]);

  contracts('scalar', 0, 'c601');
  contracts('in-subquery', 0, 'c602');
  questions(6, 'scalar', 0, [
    ['scalar-plus-column', 'Show each partner’s name and how far their practice minutes is above the lowest practice minutes in the whole staff table. Name the difference above_lowest.', 'name, above_lowest', 'SELECT name, practice_minutes - (SELECT MIN(practice_minutes) FROM partners) AS above_lowest FROM partners'],
    ['scalar-latest', 'Show the number and run date of every setup cards on the newest recorded setup cards date. Include ties.', 'setup_id, run_date', 'SELECT setup_id, run_date FROM setups WHERE run_date = (SELECT MAX(run_date) FROM setups)']
  ]);
  questions(6, 'in-subquery', 0, [
    ['sub-in-unshipped', 'Show stations whose station number appears on at least one Open setups. Return name and realm once per station.', 'name, realm', "SELECT name, realm FROM stations WHERE station_id IN (SELECT station_id FROM setups WHERE status = 'Open')"],
    ['sub-not-in', 'Show course names and cities for courses whose numbers do not appear in the runs table. Every run has a recorded course number.', 'name, city', 'SELECT name, city FROM courses WHERE course_id NOT IN (SELECT course_id FROM runs)']
  ]);
  contracts('exists', 1, 'c603 c604 c608');
  questions(6, 'exists', 1, [
    ['exists-two-checks', 'Show the names of stations that have weights in the stock table and have at least one Cancelled setup. List each station once.', 'name', "SELECT v.name FROM stations v WHERE EXISTS (SELECT 1 FROM weights i WHERE i.station_id = v.station_id) AND EXISTS (SELECT 1 FROM setups p WHERE p.station_id = v.station_id AND p.status = 'Cancelled')"],
    ['correlated-line-count', 'Show each setup ID and its line count. Give zero for any setup cards with no lines.', 'setup_id, lines', 'SELECT p.setup_id, (SELECT COUNT(*) FROM setup_steps l WHERE l.setup_id = p.setup_id) AS lines FROM setups p']
  ]);
  contracts('cte', 2, 'c605 c606 c607 c609 c610');
  questions(6, 'cte', 2, [
    ['derived-filter', 'Show the station number and count of setup cards for stations with at least five setup cards. First count by station in a subquery in FROM, then filter those counts.', 'station_id, n', 'SELECT station_id, n FROM (SELECT station_id, COUNT(*) AS n FROM setups GROUP BY station_id) AS counts WHERE n >= 5'],
    ['derived-max-and-count', 'Find the largest course count in one city and the number of cities with a course. Count each city’s courses first using a subquery in FROM.', 'max_courses, city_count', 'SELECT MAX(n), COUNT(*) FROM (SELECT city, COUNT(*) AS n FROM courses GROUP BY city) AS counts']
  ]);

  contracts('rank', 0, 'c701');
  questions(7, 'rank', 0, [
    ['rank-number-all', 'Number the partners in hire-date order from earliest to latest, using smaller partner numbers first if dates tie. Return first training date, name and sequence number in that column order. Sort by the sequence number.', 'start_date, name, sequence', 'SELECT start_date, name, ROW_NUMBER() OVER (ORDER BY start_date, partner_id) AS sequence FROM partners ORDER BY sequence', [2], { must: ['window'] }],
    ['rank-vendor-dense', 'Show each station’s name, rating and rating rank, with the highest rating first. Give tied ratings the same rank and continue without gaps. Tied stations can appear in any order.', 'name, rating, rating_rank', 'SELECT name, rating, DENSE_RANK() OVER (ORDER BY rating DESC) AS rating_rank FROM stations ORDER BY rating_rank', [2], { must: ['window'] }],
    ['rank-vendor-pair', 'Show each station’s name and rating, then its rating rank with gaps and its rating rank without gaps. The highest rating ranks first, and equal ratings tie.', 'name, rating, rank_with_gaps, rank_without_gaps', 'SELECT name, rating, RANK() OVER (ORDER BY rating DESC), DENSE_RANK() OVER (ORDER BY rating DESC) FROM stations', null, { must: ['window'] }],
    ['rank-two-measures', 'Show each weight name and two no-gap ranks. Rank the highest unit target weight first for the first rank, and rank the highest repetition counts first for the second. Tied values share the same rank.', 'name, price_rank, stock_rank', 'SELECT name, DENSE_RANK() OVER (ORDER BY target_weight DESC), DENSE_RANK() OVER (ORDER BY repetitions DESC) FROM weights', null, { must: ['window'] }]
  ]);
  contracts('partition-rank', 1, 'c702 c703 c707');
  contracts('running', 1, 'c704 c706 c709');
  questions(7, 'running', 1, [
    ['partition-running', 'Show run number, status and the running count in that status. Start at one within each status and process runs by increasing run number. List the results by run number.', 'run_id, status, running_count', 'SELECT run_id, status, COUNT(*) OVER (PARTITION BY status ORDER BY run_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM runs ORDER BY run_id', [0], { must: ['window'] }],
    ['partition-moving', 'Show station number, realm and the average rating over that station and the preceding station in the same realm, ordered by station number. Use just the first station at the start of each realm.', 'station_id, realm, moving_average', 'SELECT station_id, realm, AVG(rating) OVER (PARTITION BY realm ORDER BY station_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM stations', null, { must: ['window'] }]
  ]);
  contracts('lag', 2, 'c705');
  questions(7, 'lag', 2, [
    ['lag-date', 'Show partner number, first training date and previous partner first training date when ordered by first training date, with lower partner numbers first on ties. Leave the first previous date NULL.', 'partner_id, start_date, previous_hire', 'SELECT partner_id, start_date, LAG(start_date) OVER (ORDER BY start_date, partner_id) FROM partners', null, { must: ['window'] }],
    ['lead-rating', 'Show each station number, rating and the next station’s rating in increasing station number order. Leave the last next rating NULL.', 'station_id, rating, next_rating', 'SELECT station_id, rating, LEAD(rating) OVER (ORDER BY station_id) FROM stations', null, { must: ['window'] }],
    ['lag-reset', 'Show course number, region and the change in load limits from the previous course in the same region, in increasing course number order. Use NULL for the first course in each region.', 'course_id, region, credit_change', 'SELECT course_id, region, load_limit - LAG(load_limit) OVER (PARTITION BY region ORDER BY course_id) FROM courses', null, { must: ['window'] }],
    ['lag-lead-together', 'Show each station number, the previous station’s rating and the next station’s rating in increasing station number order. Use NULL when a neighbor is missing.', 'station_id, previous_rating, next_rating', 'SELECT station_id, LAG(rating) OVER (ORDER BY station_id), LEAD(rating) OVER (ORDER BY station_id) FROM stations', null, { must: ['window'] }]
  ]);

  contracts('insert', 0, 'c801 c806');
  contracts('update', 0, 'c802 c803 c808');
  contracts('delete', 0, 'c804');
  questions(8, 'insert', 0, [
    ['insert-multirow', "In the practice copy, add stations 9 and 10. Use Quay Ropes, Coastlands, 8 days and rating 4 for 9. Use Highroad Tools, Northmarch, 12 days and rating 5 for 10.", 'station_id, name, realm, rest_days, rating', "INSERT INTO stations (station_id, name, realm, rest_days, rating) VALUES (9, 'Quay Ropes', 'Coastlands', 8, 4), (10, 'Highroad Tools', 'Northmarch', 12, 5)", null, { kind: 'dml', check: 'SELECT * FROM stations ORDER BY station_id' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-vendor', 'In the practice copy, remove station number 8.', 'station_id', 'DELETE FROM stations WHERE station_id = 8', null, { kind: 'dml', check: 'SELECT station_id FROM stations ORDER BY station_id' }],
    ['delete-unreceived', "In the practice copy, remove setup cards with status Cancelled and no received date.", 'po_id', "DELETE FROM setups WHERE status = 'Cancelled' AND completed_date IS NULL", null, { kind: 'dml', check: 'SELECT setup_id FROM setups ORDER BY setup_id' }]
  ]);
  contracts('create', 1, 'c805');
  contracts('view', 1, 'c809');
  contracts('index', 1, 'c810');
  questions(8, 'create', 1, [
    ['schema-vendor-view', 'In the practice copy, save a view called rested_stations with the station name and rest_days for stations with rest periods of up to 14 days.', 'name, rest_days', 'CREATE VIEW rested_stations AS SELECT name, rest_days FROM stations WHERE rest_days <= 14', null, { kind: 'dml', family: 'view', check: 'SELECT name, rest_days FROM rested_stations ORDER BY name' }],
    ['schema-compound-index', 'In the practice copy, create an index called ix_weights_station on weights. Index station_id first and category second.', 'seqno, name', 'CREATE INDEX ix_weights_station ON weights (station_id, category)', null, { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_weights_station') ORDER BY seqno" }],
    ['schema-two-rules', 'Create dock_labels in the practice copy with an INTEGER primary key label_id, a required TEXT code that cannot be repeated, and a TEXT note that can be missing.', 'name, type, notnull, pk, unique_code', 'CREATE TABLE dock_labels (label_id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, note TEXT)', null,
      { kind: 'dml', check: `SELECT name, type, "notnull", pk, (SELECT COUNT(*) FROM pragma_index_list('dock_labels') l WHERE l."unique" = 1 AND (SELECT COUNT(*) FROM pragma_index_info(l.name)) = 1 AND EXISTS (SELECT 1 FROM pragma_index_info(l.name) i WHERE i.name = t.name)) AS unique_code FROM pragma_table_info('dock_labels') t ORDER BY cid` }]
  ]);
  contracts('union', 2, 'c807');
  questions(8, 'union', 2, [
    ['union-remove-dups', 'Show course regions and station realms in one column, with every value appearing just once. Sort from A to Z.', 'place', 'SELECT region FROM courses UNION SELECT realm FROM stations ORDER BY 1', [0], { must: ['union'] }],
    ['union-keep-dups', 'Put all run and setup cards statuses into one column. Keep one result row per order, even when several statuses are the same.', 'status', 'SELECT status FROM runs UNION ALL SELECT status FROM setups', null, { must: ['union'] }],
    ['union-three-sources', "Show partner names, station names and course names in one list, each followed by a label. Use 'Partner', 'Station' and 'Course'. Keep separate entries when names happen to match.", 'name, kind', "SELECT name, 'Partner' AS kind FROM partners UNION ALL SELECT name, 'Station' FROM stations UNION ALL SELECT name, 'Course' FROM courses", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-cancel', 'In the practice copy, try changing station 7 to rating 1, then cancel that change. In a second transaction, set station 8 to rating 5 and keep that change.', 'station_id, rating', 'BEGIN; UPDATE stations SET rating = 1 WHERE station_id = 7; ROLLBACK; BEGIN; UPDATE stations SET rating = 5 WHERE station_id = 8; COMMIT;', null,
      { kind: 'dml', check: 'SELECT station_id, rating FROM stations ORDER BY station_id' }],
    ['commit-write-pair', 'In the practice copy, keep two changes together. Set weight 1 to quantity 40 and weight 2 to quantity 50.', 'weight_id, repetitions', 'BEGIN; UPDATE weights SET repetitions = 40 WHERE weight_id = 1; UPDATE weights SET repetitions = 50 WHERE weight_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT weight_id, repetitions FROM weights ORDER BY weight_id' }],
    ['commit-two-tables', 'In the practice copy, keep two changes in a single transaction. Move course 1 to load_limit 2000 and change station 1 to a rest period of 10 days.', 'load_limit, rest_days', 'BEGIN; UPDATE courses SET load_limit = 2000 WHERE course_id = 1; UPDATE stations SET rest_days = 10 WHERE station_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT load_limit, rest_days FROM courses JOIN stations ON station_id = course_id WHERE course_id = 1' }]
  ]);



  questions(2, 'in', 1, [
    ['list-with-cutoff', 'Show the names and rest days of Coastlands or Northmarch stations with rest periods of up to 20 days. Show the shortest rest first.', 'name, rest_days', "SELECT name, rest_days FROM stations WHERE realm IN ('Coastlands', 'Northmarch') AND rest_days <= 20 ORDER BY rest_days", [1]]
  ]);
  questions(5, 'month', 2, [
    ['month-invoice-value', 'Show the month and total load of measurements taken in each recorded month. Use YYYY-MM and show earlier months first.', 'month, total', "SELECT strftime('%Y-%m', measure_date) AS month, SUM(load) FROM measurements GROUP BY month ORDER BY month", [0]]
  ]);
  questions(5, 'side-by-side', 1, [
    ['vendor-label-weeks', 'Show one label per station with its name, a slash surrounded by spaces, and its realm in capitals. Beside the label show rest_days converted to weeks and rounded to one decimal place.', 'label, weeks', "SELECT name || ' / ' || UPPER(realm), ROUND(rest_days / 7.0, 1) FROM stations"]
  ]);
  questions(8, 'create', 1, [
    ['schema-composite-key', 'Create a dock_manifest table in the practice copy. Use INTEGER voyage_id and crate_no together as the primary key, with voyage_id first. Add a required TEXT label column.', 'name, type, notnull, pk', 'CREATE TABLE dock_manifest (voyage_id INTEGER, crate_no INTEGER, label TEXT NOT NULL, PRIMARY KEY (voyage_id, crate_no))', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('dock_manifest') ORDER BY cid" }],
    ['schema-count-view', 'In the practice copy, create a view named weights_by_station. Show each station’s name and the number of weights at that station. Name the output columns spotter and weights, and keep stations that holds zero weights.', 'spotter, weights', 'CREATE VIEW weights_by_station AS SELECT v.name AS station, COUNT(i.weight_id) AS weights FROM stations v LEFT JOIN weights i ON i.station_id = v.station_id GROUP BY v.station_id, v.name', null,
      { kind: 'dml', family: 'view', check: 'SELECT station, weights FROM weights_by_station ORDER BY station' }],
    ['schema-unique-index', 'In the practice copy, create a unique index named uq_employee_name on the name column of partners.', 'name, enforced', 'CREATE UNIQUE INDEX uq_employee_name ON partners (name)', null,
      { kind: 'dml', family: 'index', check: "SELECT i.name, l.\"unique\" AS enforced FROM pragma_index_list('partners') l JOIN pragma_index_info(l.name) i WHERE l.name = 'uq_employee_name'" }]
  ]);


  // Small regional pools need fresh questions after early errors or walkthroughs.
  questions(2, 'in', 1, [
    ['list-with-exclusion', 'Show names, cities and tiers for Gold and Silver courses outside the North region.', 'name, city, tier', "SELECT name, city, tier FROM courses WHERE tier IN ('Gold', 'Silver') AND region <> 'North'"],
    ['list-two-fields', 'Show partner names and roles for spotters or Coach who report to partner 2 or 8.', 'name, role', "SELECT name, role FROM partners WHERE role IN ('Spotter', 'Coach') AND coach_id IN (2, 8)"],
    ['list-either-match', 'Show station names and realms for stations in Ashlands or Northmarch, or with a rating of 5.', 'name, realm', "SELECT name, realm FROM stations WHERE realm IN ('Ashlands', 'Northmarch') OR rating = 5"]
  ]);
  questions(2, 'between', 1, [
    ['two-ranges', 'Show station name, rating and rest days for stations rated from 3 through 5 that deliver in 14 through 35 days. Include the endpoints.', 'name, rating, rest_days', 'SELECT name, rating, rest_days FROM stations WHERE rating BETWEEN 3 AND 5 AND rest_days BETWEEN 14 AND 35'],
    ['either-range', 'Show partner name and practice minutes for practice minutes in either the 2,000–3,000 range or the 6,000–10,000 range. Include the endpoints.', 'name, practice minutes', 'SELECT name, practice_minutes FROM partners WHERE practice_minutes BETWEEN 2000 AND 3000 OR practice_minutes BETWEEN 6000 AND 10000']
  ]);
  questions(2, 'null', 2, [
    ['blanks-before-date', 'Show measurement numbers for measurements dated before June 1, 2026, with no settlement date.', 'measure_id', "SELECT measure_id FROM measurements WHERE finish_date IS NULL AND measure_date < '2026-06-01'"],
    ['top-level-employees', 'Show the name and role of each partner with no coach recorded.', 'name, role', 'SELECT name, role FROM partners WHERE coach_id IS NULL']
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-span', 'Show each setup ID and the number of days from run_date to completed_date. If completed_date is missing, use planned_date instead.', 'setup_id, days', 'SELECT setup_id, julianday(COALESCE(completed_date, planned_date)) - julianday(run_date) FROM setups'],
    ['fallback-labeled', 'Show each partner’s name and their coach number as text. If there is no coach, display Independent in that column.', 'name, coach', "SELECT name, COALESCE(CAST(coach_id AS TEXT), 'Independent') FROM partners"],
    ['fallback-total', 'Give one number on one row. Add the course IDs of any course in the tier Platinum, and show zero if there are none.', 'id_sum', "SELECT COALESCE(SUM(course_id), 0) FROM courses WHERE tier = 'Platinum'"]
  ]);
  questions(5, 'text-math', 1, [
    ['label-avg-delivery', 'Show a label for each station realm made from its first three letters in uppercase. Beside it show the average rest days for that realm in weeks, rounded to one decimal place.', 'label, avg_weeks', 'SELECT UPPER(SUBSTR(realm, 1, 3)), ROUND(AVG(rest_days) / 7.0, 1) FROM stations GROUP BY realm'],
    ['label-paid-share', 'Show each measurement number, its due month as the first seven characters of review_date, and its settled fraction rounded to one decimal place. Make zero-amount measurements return a NULL share.', 'measure_id, due_month, share', 'SELECT measure_id, SUBSTR(review_date, 1, 7), ROUND(settled_load / NULLIF(load, 0), 1) FROM measurements'],
    ['safe-stock-proportion', 'Show weight names and repetitions divided by target_reps to two decimal places. Keep fractional results and use NULL when target_reps is zero.', 'name, proportion', 'SELECT name, ROUND(CAST(repetitions AS REAL) / NULLIF(target_reps, 0), 2) FROM weights']
  ]);
  questions(6, 'exists', 1, [
    ['no-received-orders', 'Show names of stations who had no setup cards received in June 2026. Check the setup cards for each station.', 'name', "SELECT v.name FROM stations v WHERE NOT EXISTS (SELECT 1 FROM setups p WHERE p.station_id = v.station_id AND p.completed_date BETWEEN '2026-06-01' AND '2026-06-30')"],
    ['has-unbilled-orders', 'Show partner names for spotters who handled a passed order with no measurement. Keep each partner once.', 'name', "SELECT e.name FROM partners e WHERE EXISTS (SELECT 1 FROM runs o LEFT JOIN measurements i ON i.run_id = o.run_id WHERE o.spotter_id = e.partner_id AND o.status = 'Passed' AND i.measure_id IS NULL)"],
    ['has-colleague', 'Show partner names for staff who share a coach with another partner. Keep each partner once.', 'name', 'SELECT e.name FROM partners e WHERE EXISTS (SELECT 1 FROM partners other WHERE other.coach_id = e.coach_id AND other.partner_id <> e.partner_id)']
  ]);
  questions(6, 'cte', 2, [
    ['derived-subtotal', 'From the run steps, calculate total quantities per order in a subquery in FROM. Show the run number and quantity for the three largest totals, largest first. Break ties by smaller run number.', 'run_id, quantity', 'SELECT run_id, quantity FROM (SELECT run_id, SUM(qty) AS quantity FROM run_steps GROUP BY run_id) totals ORDER BY quantity DESC, run_id LIMIT 3', [1, 0]],
    ['derived-ledger-join', 'Use a subquery in FROM to count weights by station. Show stations that holds at least four weights, with station name then weight count.', 'name, item_count', 'SELECT stations.name, totals.item_count FROM stations JOIN (SELECT station_id, COUNT(*) AS item_count FROM weights GROUP BY station_id) AS totals ON stations.station_id = totals.station_id WHERE totals.item_count >= 4'],
    ['derived-margin-total', 'Use a subquery in FROM to calculate each weight’s target weight minus base weight. Give the sum and average of positive differences, in that column order.', 'total_difference, avg_difference', 'SELECT SUM(weight_difference), AVG(weight_difference) FROM (SELECT target_weight - base_weight AS weight_difference FROM weights) differences WHERE weight_difference > 0'],
    ['cte-two-sources', 'Use a named WITH step for each table to count runs and measurements by course number. Show course number, order count, and measurement count for courses who appear in both steps.', 'course_id, runs, measurements', 'WITH sales AS (SELECT course_id, COUNT(*) AS n FROM runs GROUP BY course_id), bills AS (SELECT course_id, COUNT(*) AS n FROM measurements GROUP BY course_id) SELECT sales.course_id, sales.n, bills.n FROM sales JOIN bills ON sales.course_id = bills.course_id'],
    ['cte-max-groups', 'For each weight category, find its largest repetition counts. Use those category results in a named WITH step to show just the largest and smallest of those quantities.', 'largest, smallest', 'WITH category_stock AS (SELECT category, MAX(repetitions) AS highest FROM weights GROUP BY category) SELECT MAX(highest), MIN(highest) FROM category_stock']
  ]);
  questions(7, 'running', 1, [
    ['running-following', 'Show station number and total ratings from that station through two following stations in increasing station number order. At the end, use the remaining stations.', 'station_id, rating_total', 'SELECT station_id, SUM(rating) OVER (ORDER BY station_id ROWS BETWEEN CURRENT ROW AND 2 FOLLOWING) FROM stations', null, { must: ['window'] }],
    ['running-over-two', 'Show partner number and the minimum practice minutes in that row and the previous partner row by increasing partner number. The first row uses just its own practice minutes.', 'partner_id, min_salary', 'SELECT partner_id, MIN(practice_minutes) OVER (ORDER BY partner_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM partners', null, { must: ['window'] }],
    ['running-surrounding', 'Show weight number and the mean quantity from that weight and up to one weight before and after it by weight number within its category.', 'weight_id, avg_qty', 'SELECT weight_id, AVG(repetitions) OVER (PARTITION BY category ORDER BY weight_id ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) FROM weights', null, { must: ['window'] }]
  ]);
  questions(8, 'insert', 0, [
    ['insert-from-vendors', 'In the practice copy, fill the existing quick_replies table with each station ID rated 5 and its name. Use station_id first and station_name second.', 'station_id, station_name', 'INSERT INTO quick_replies (station_id, station_name) SELECT station_id, name FROM stations WHERE rating = 5', null,
      { kind: 'dml', setup: 'CREATE TABLE quick_replies (station_id INTEGER PRIMARY KEY, station_name TEXT)', check: 'SELECT station_id, station_name FROM quick_replies ORDER BY station_id' }],
    ['insert-with-default', 'In the practice copy, add berth number 3 with the label Net Mending to the dock_berths table. Let the existing default set available to 1.', 'berth_id, label, available', "INSERT INTO dock_berths (berth_id, label) VALUES (3, 'Net Mending')", null,
      { kind: 'dml', setup: "CREATE TABLE dock_berths (berth_id INTEGER PRIMARY KEY, label TEXT, available INTEGER DEFAULT 1); INSERT INTO dock_berths VALUES (1, 'Loadout', 0)", check: 'SELECT berth_id, label, available FROM dock_berths ORDER BY berth_id' }],
    ['insert-from-counts', 'In the practice copy, fill the existing daily_measurements table with each recorded measurement date and the number of measurements issued on that date.', 'measure_day, measurements', 'INSERT INTO daily_measurements (measure_day, bills) SELECT measure_date, COUNT(*) FROM measurements GROUP BY measure_date', null,
      { kind: 'dml', setup: 'CREATE TABLE daily_measurements (measure_day TEXT PRIMARY KEY, bills INTEGER)', check: 'SELECT measure_day, bills FROM daily_measurements ORDER BY measure_day' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-threshold', 'In the practice copy, remove all weights with less than five repetitions.', 'weight_id, repetitions', 'DELETE FROM weights WHERE repetitions < 5', null,
      { kind: 'dml', check: 'SELECT weight_id, repetitions FROM weights ORDER BY weight_id' }],
    ['delete-either-group', 'In the practice copy, remove every course in the Bronze tier or with no spotters assigned.', 'course_id, tier, spotter_id', "DELETE FROM courses WHERE tier = 'Bronze' OR spotter_id IS NULL", null,
      { kind: 'dml', check: 'SELECT course_id, tier, spotter_id FROM courses ORDER BY course_id' }],
    ['delete-unlinked', 'In the practice copy, remove the weights that never appear on a run step.', 'weight_id', 'DELETE FROM weights WHERE NOT EXISTS (SELECT 1 FROM run_steps l WHERE l.weight_id = weights.weight_id)', null,
      { kind: 'dml', check: 'SELECT weight_id FROM weights ORDER BY weight_id' }]
  ]);
  questions(8, 'create', 1, [
    ['schema-two-required', 'Create loom_notes in the practice copy. Add an INTEGER primary key note_id and two required TEXT columns subject and body.', 'name, type, notnull, pk', 'CREATE TABLE loom_notes (note_id INTEGER PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('loom_notes') ORDER BY cid" }],
    ['schema-text-key', 'Create dock_tags in the practice copy. Use tag as a required TEXT primary key and crates as a required INTEGER column.', 'name, type, notnull, pk', 'CREATE TABLE dock_tags (tag TEXT NOT NULL PRIMARY KEY, crates INTEGER NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('dock_tags') ORDER BY cid" }],
    ['schema-default', 'Create arrival_notes in the practice copy. Add an INTEGER primary key note_id and a required INTEGER priority column that defaults to 1.', 'name, type, notnull, pk, default_value', 'CREATE TABLE arrival_notes (note_id INTEGER PRIMARY KEY, priority INTEGER NOT NULL DEFAULT 1)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk, dflt_value FROM pragma_table_info('arrival_notes') ORDER BY cid" }],
    ['schema-customer-view', 'In the practice copy, save a view named course_spotters that gives course name and assigned partner name. Keep courses with no partner and name the columns course and spotter.', 'course, spotter', 'CREATE VIEW course_spotters AS SELECT c.name AS course, e.name AS spotter FROM courses c LEFT JOIN partners e ON c.spotter_id = e.partner_id', null,
      { kind: 'dml', family: 'view', check: 'SELECT course, spotter FROM course_spotters ORDER BY course' }],
    ['schema-purchase-view', 'In the practice copy, save a view named setup_ages that gives each setup ID and days from run_date to planned_date. Name the calculation days_expected.', 'setup_id, days_expected', 'CREATE VIEW setup_ages AS SELECT setup_id, julianday(planned_date) - julianday(run_date) AS days_expected FROM setups', null,
      { kind: 'dml', family: 'view', check: 'SELECT setup_id, days_expected FROM setup_ages ORDER BY setup_id' }],
    ['schema-ranked-stock', 'In the practice copy, save a view named stock_rank that shows weight name, category and quantity rank within each category. Highest quantity ranks first and ties share a rank with gaps. Name that column quantity_rank.', 'name, category, quantity_rank', 'CREATE VIEW stock_rank AS SELECT name, category, RANK() OVER (PARTITION BY category ORDER BY repetitions DESC) AS quantity_rank FROM weights', null,
      { kind: 'dml', family: 'view', check: 'SELECT name, category, quantity_rank FROM stock_rank ORDER BY name' }],
    ['schema-date-index', 'In the practice copy, create an index named ix_measure_date on measure_date in measurements, with newest dates first.', 'name, descending', 'CREATE INDEX ix_measure_date ON measurements (measure_date DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_measure_date') WHERE \"key\" = 1 ORDER BY seqno" }],
    ['schema-lookup-by-delivery', 'In the practice copy, create an index named ix_delivery on the planned_date in setups. Then include completed_date as its second indexed column.', 'seqno, name', 'CREATE INDEX ix_delivery ON setups (planned_date, completed_date)', null,
      { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_delivery') ORDER BY seqno" }],
    ['schema-priority-index', 'In the practice copy, create an index named ix_course_route on courses. Put region first from A to Z, then put larger load limits first.', 'name, descending', 'CREATE INDEX ix_course_route ON courses (region ASC, load_limit DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_course_route') WHERE \"key\" = 1 ORDER BY seqno" }]
  ]);
  questions(8, 'union', 2, [
    ['union-date-sets', 'Combine run_date from runs with planned_date from setups. Show every date that occurs in either table once, earliest first.', 'date', 'SELECT run_date FROM runs UNION SELECT planned_date FROM setups ORDER BY 1', [0], { must: ['union'] }],
    ['union-two-counts', 'Make a two-row list with the label Course and the count of course rows, then the label Station and the count of station rows. Column order is label followed by count. Any row order is fine.', 'label, count', "SELECT 'Course', COUNT(*) FROM courses UNION ALL SELECT 'Station', COUNT(*) FROM stations", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-insert', 'In the practice copy, make two changes in one transaction. Add a station called North Road Ropes with ID 9, realm Northmarch, rest days 20 days and rating 4. Then change station 8 to a 12-day rest days.', 'station_id, name, realm, rest_days, rating', "BEGIN; INSERT INTO stations VALUES (9, 'North Road Ropes', 'Northmarch', 20, 4); UPDATE stations SET rest_days = 12 WHERE station_id = 8; COMMIT;", null,
      { kind: 'dml', check: 'SELECT * FROM stations ORDER BY station_id' }],
    ['commit-remove-and-update', "In the practice copy, keep two changes together. Remove weight 48 and change weight 1's repetition counts to 55.", 'weight_id, repetitions', 'BEGIN; DELETE FROM weights WHERE weight_id = 48; UPDATE weights SET repetitions = 55 WHERE weight_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT weight_id, repetitions FROM weights ORDER BY weight_id' }],
    ['commit-after-review', 'In the practice copy, try setting course 1 to a load limits of 100, then cancel that change. In a new transaction, set course 2 to a load limits of 3,500 and keep it.', 'course_id, load_limit', 'BEGIN; UPDATE courses SET load_limit = 100 WHERE course_id = 1; ROLLBACK; BEGIN; UPDATE courses SET load_limit = 3500 WHERE course_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT course_id, load_limit FROM courses ORDER BY course_id' }]
  ]);


  questions(2, 'like', 2, [
    ['like-character-gap', 'Show weight names that begin with any one letter followed by ron and a space, such as Iron Helm.', 'name', "SELECT name FROM weights WHERE name LIKE '_ron %'"],
    ['like-two-spaces', 'Show station names that contain at least two spaces, from A to Z.', 'name', "SELECT name FROM stations WHERE name LIKE '% % %' ORDER BY name", [0]]
  ]);
  questions(3, 'having', 2, [
    ['having-comparison', 'Show each measurement course number and the total settled where the total settled is greater than half of the total measured for that course.', 'course_id, settled', 'SELECT course_id, SUM(settled_load) FROM measurements GROUP BY course_id HAVING SUM(settled_load) > SUM(load) / 2']
  ]);
  questions(4, 'self', 2, [
    ['self-matching-district', 'Show pairs of courses in the same city and tier. Return the city, tier and both names, with the lower course number’s name first. Keep each pair once.', 'city, tier, first course, second course', 'SELECT a.city, a.tier, a.name, b.name FROM courses a JOIN courses b ON a.city = b.city AND a.tier = b.tier AND a.course_id < b.course_id']
  ]);
  questions(7, 'lag', 2, [
    ['lag-offset-default', 'Show station number, rating and the rating two rows earlier in increasing station number order. Show 0 when there is no earlier rating two rows back.', 'station_id, rating, earlier_rating', 'SELECT station_id, rating, LAG(rating, 2, 0) OVER (ORDER BY station_id) FROM stations', null, { must: ['window'] }]
  ]);

  // Compact persisted identities carry no user SQL. Keep literals in the
  // fingerprint because changing a cutoff or label produces a different task.
  function hash(s, start = 2166136261) {
    let h = start >>> 0;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  const hex = n => n.toString(16).padStart(8, '0');
  function fingerprint(task) {
    const code = tokens(task.sql);
    while (code.at(-1) === ';') code.pop();
    const key = JSON.stringify([code, task.check ? tokens(task.check) : null, task.setup ? tokens(task.setup) : null, task.order || [], task.must || []]);
    return hex(hash(key)) + hex(hash(key, 2994388085));
  }
  // Legacy bounties change parameter values without changing the exercise's
  // shape. Preserve their operations, clause order and output layout.
  const structureTokens = new Set([
    'SELECT', 'FROM', 'AS', 'WHERE', 'ORDER', 'BY', 'ASC', 'DESC', 'LIMIT',
    'DISTINCT', 'GROUP', 'HAVING', 'JOIN', 'INNER', 'LEFT', 'OUTER', 'ON',
    'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'NULL', 'IS', 'COUNT', 'SUM',
    'AVG', 'MIN', 'MAX', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'COALESCE',
    'ROUND', 'NULLIF', 'CAST', 'LOWER', 'UPPER', 'LENGTH', 'SUBSTR', 'DATE',
    'STRFTIME', 'JULIANDAY', 'WITH', 'EXISTS', 'OVER', 'PARTITION', 'ROWS',
    'RANK', 'ROW_NUMBER', 'DENSE_RANK', 'LAG', 'LEAD', 'INSERT', 'INTO', 'VALUES',
    'UPDATE', 'SET', 'DELETE', 'CREATE', 'TABLE', 'VIEW', 'INDEX', 'UNION',
    'ALL', 'BEGIN', 'COMMIT', 'ROLLBACK', 'PRIMARY', 'KEY', 'UNIQUE', 'CHECK'
  ]);
  function structuralId(sql) {
    const parts = tokens(sql).filter(t => t !== ';');
    return 'sql-' + hex(hash(parts.map(t => structureTokens.has(t) || /^[(),.*+\-/%<>=!|]+$/.test(t) ? t :
      isIdentifier(t) ? 'column' : 'value').join(' ')));
  }
  function annotate(task) {
    if (!task || typeof task.sql !== 'string') return null;
    const { concepts, datasets } = inspect(task.sql);
    const family = task.family || bountyFamily[task.tpl || task.id] || (task.kind === 'dml' ?
      [...concepts].reverse().find(c => byId.get(c).circle === 8) : concepts.at(-1)) || 'select';
    return { kind: 'read', ...task, concepts, datasets, family, variant: task.variant || structuralId(task.sql), fingerprint: fingerprint(task) };
  }

  const RECENT_COUNT = 12, ATTEMPTS = 4, MAX_REV = 1000000000;
  const fresh = () => ({ v: 1, rev: 0, introduced: {}, evidence: {}, ready: {}, recent: [] });
  const validHash = token => typeof token === 'string' && /^[a-f0-9]{16}$/.test(token);
  const validLabel = token => typeof token === 'string' && /^[a-z0-9_.|:-]{1,180}$/i.test(token);
  function normalize(value) {
    const state = fresh();
    if (value?.v !== 1) return state;
    if (Number.isSafeInteger(value.rev)) state.rev = Math.max(0, Math.min(MAX_REV, value.rev));
    for (const { id } of CONCEPTS) {
      if (value.introduced?.[id] === true) state.introduced[id] = true;
      if (value.ready?.[id] === true) state.ready[id] = true;
      const evidence = value.evidence?.[id];
      if (!evidence) continue;
      const attempts = [];
      if (Array.isArray(evidence.attempts)) for (const row of evidence.attempts.slice(-ATTEMPTS)) {
        if (!validHash(row?.key) || !validLabel(row.data) || !validLabel(row.variant) || typeof row.ok !== 'boolean' ||
            attempts.some(prev => prev.key === row.key)) continue;
        attempts.push({ key: row.key, data: row.data, variant: row.variant, ok: row.ok });
      }
      if (attempts.length) state.evidence[id] = { attempts };
    }
    if (Array.isArray(value.recent)) {
      state.recent = value.recent.slice(-RECENT_COUNT).filter(row => validHash(row?.key) &&
        validLabel(row.family) && validLabel(row.variant) && validLabel(row.data))
        .map(({ key, family, variant, data }) => ({ key, family, variant, data }));
    }
    return state;
  }
  const ready = (state, id) => byId.has(id) && state?.ready?.[id] === true;
  const missing = (state, ids) => [...new Set(ids || [])].filter(id => byId.has(id) && state?.introduced?.[id] !== true);
  const bump = state => { state.rev = Math.min(MAX_REV, (state.rev || 0) + 1); };
  function introduce(state, ids) {
    const added = missing(state, ids);
    for (const id of added) state.introduced[id] = true;
    if (added.length) bump(state);
    return added;
  }
  const dataKey = datasets => datasets.join('|') || 'no-table';
  function record(state, task, { ok, assisted = false, first = true, sql, focus = null, demonstrated = null } = {}) {
    const question = annotate(task);
    if (!state || !question) return [];
    const { fingerprint: key, family, variant, concepts, datasets } = question;
    const data = dataKey(datasets);
    if (!validLabel(family) || !validLabel(variant) || !validLabel(data)) return [];
    const last = state.recent.at(-1);
    const changed = last?.key !== key;
    if (changed) {
      state.recent.push({ key, family, variant, data });
      if (state.recent.length > RECENT_COUNT) state.recent.shift();
    }
    const earned = [];
    if (changed && first && !assisted && typeof ok === 'boolean') {
      const used = ok && Array.isArray(demonstrated) ? demonstrated : ok && typeof sql === 'string' ? conceptsFor(sql) : concepts;
      for (const id of concepts) {
        if (Array.isArray(focus) && !focus.includes(id)) continue;
        if (ready(state, id) || !used.includes(id)) continue;
        const evidence = state.evidence[id] ||= { attempts: [] };
        // Distinctness applies to the scored window. A fresh presentation can
        // earn evidence once the old attempt has rolled out of that window.
        if (evidence.attempts.some(attempt => attempt.key === key)) continue;
        evidence.attempts.push({ key, data, variant, ok });
        if (evidence.attempts.length > ATTEMPTS) evidence.attempts.shift();
        const successes = evidence.attempts.filter(a => a.ok);
        if (successes.length >= 3 && new Set(successes.map(a => a.data)).size >= 2 &&
            new Set(successes.map(a => a.variant)).size >= 2) {
          state.ready[id] = true;
          earned.push(id);
        }
      }
    }
    if (changed) bump(state);
    return earned;
  }

  function protectViewCheck(task) {
    const view = /^CREATE VIEW ([a-z_]+) AS /i.exec(task.sql)?.[1];
    if (!view || !task.check) return task;
    const check = task.check.replace(/ ORDER BY /i,
      " WHERE EXISTS (SELECT 1 FROM sqlite_schema WHERE type = 'view' AND name = '" + view + "') ORDER BY ");
    return { ...task, check };
  }
  const authored = catalog.map(task => annotate(bank.attach(protectViewCheck(task))));
  function pool(circle, specialistId = null) {
    if (circle === 0 || specialistId === 'intro') return authored.filter(t => t.r === 0);
    return authored.filter(t => (!specialistId || t.specialist === specialistId) && (t.r === circle || (!specialistId && circle === 1 && t.r === 0)));
  }
  function next(state, { circle, specialist = null, seed = 1, family = null, concept = null, introducedOnly = false, beginnerCreature = false, exactCircle = false, presented = [], projectionForm: requestedProjection = null, priorityConcepts = [] } = {}) {
    // One in four creature questions asks for every column; both forms name a single table.
    const projection = seed % 4 === 0 ? /^SELECT \* FROM [a-z_]+$/i : /^SELECT [a-z_]+ FROM [a-z_]+$/i;
    let tasks = pool(circle, specialist).filter(t => (!exactCircle || t.r === circle) && (!requestedProjection || requestedProjection === projectionForm(t.sql)) && (!beginnerCreature || projection.test(t.sql)) && (!family || t.family === family) && (!concept || t.concepts.includes(concept)) && (!introducedOnly || !missing(state, t.concepts).length));
    if (!tasks.length) return null;
    const oldest = Math.min(...tasks.map(t=>presented.lastIndexOf(t.sql)));
    tasks = tasks.filter(t=>presented.lastIndexOf(t.sql)===oldest);
    const history = state?.recent || [];
    let available = tasks.filter(t => !history.some(x => x.key === t.fingerprint));
    if (!available.length) {
      // Once every candidate is in the history, relax the oldest exclusion first.
      const leastRecent = Math.min(...tasks.map(t => history.findLastIndex(x => x.key === t.fingerprint)));
      available = tasks.filter(t => history.findLastIndex(x => x.key === t.fingerprint) === leastRecent);
    }
    const weak = available.filter(task => task.concepts.some(id => priorityConcepts.includes(id)));
    if (weak.length) available = weak;
    const novelty = t => history.reduce((penalty, entry) => penalty + (entry.family === t.family ? 1 : 0) +
      (entry.variant === t.variant ? 4 : 0) + (entry.data === dataKey(t.datasets) ? 2 : 0), 0);
    const ranked = available.map(task => ({ task, score: novelty(task), tie: hash(`${task.fingerprint}:${seed}`) }));
    ranked.sort((a, b) => a.score - b.score || a.tie - b.tie);
    return ranked[0].task;
  }

  return { CONCEPTS, projectionForm, specialists, regionConcepts, fresh, normalize, introduce, conceptsFor, annotate, record, ready, missing, pool, next };
})();
if (typeof module !== 'undefined') module.exports = Learning;
