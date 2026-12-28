/* ===== LEARNING: SQL lessons, deliberate practice and world-owned evidence ===== */
const Learning = (() => {
  const drills = typeof LearningDrills === 'undefined' ? require('./learning_drills.js') : LearningDrills;
  const bank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  const course = typeof NorthlineCourse === 'undefined' ? require('./learning/northline_course.js') : NorthlineCourse;
  // The instructor's examples run on one small, disposable retail database.
  const storeSetup = `CREATE TABLE customers(customer_id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, city TEXT);
INSERT INTO customers VALUES
 (8,'Ava','ava@example.org','Seattle'), (9,'Luis',NULL,'Portland'),
 (7,'Sal','sal@example.org','Seattle'), (6,'Kai',NULL,'Denver');

CREATE TABLE orders(order_id INTEGER UNIQUE, customer_id INTEGER REFERENCES customers,
 order_total INTEGER, order_date TEXT);
INSERT INTO orders VALUES
 (101,8,125,'2026-02-08'), (104,9,850,'2026-02-04'),
 (102,8,320,'2026-02-13'), (103,7,75,'2026-02-10');

CREATE TABLE tickets(ticket_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers,
 status TEXT, priority TEXT, subject TEXT, closed_on TEXT);
INSERT INTO tickets VALUES
 (31,8,'Open','High','Refund request',NULL),
 (32,9,'Closed','High','Address change','2026-02-09'),
 (33,7,'Open','Low','Refund timing',NULL),
 (34,8,'Pending','Medium','Package tracking',NULL);

CREATE TABLE employees(employee_id INTEGER PRIMARY KEY, name TEXT, manager_id INTEGER,
 team TEXT, hours INTEGER, calls INTEGER);
INSERT INTO employees VALUES
 (1,'Imani',NULL,'Service',0,0), (2,'Noah',1,'Service',3,10),
 (3,'Jules',1,'Sales',5,12), (4,'Rosa',3,'Sales',4,10);

CREATE TABLE invoices(invoice_id INTEGER PRIMARY KEY, customer_id INTEGER REFERENCES customers,
 amount INTEGER, paid INTEGER, due_date TEXT);
INSERT INTO invoices VALUES
 (11,8,125,125,'2026-03-01'), (12,9,850,200,'2026-03-04'),
 (13,8,320,0,'2026-03-12'), (14,7,75,75,'2026-03-15');

CREATE TABLE leads(name TEXT, city TEXT);
INSERT INTO leads VALUES ('Drew','Chicago'), ('Rin','Seattle');`;
  const examples = {
    "select": {
      question: "Support needs receipt numbers.",
      code: "SELECT order_id FROM orders;",
      body: "SELECT chooses a column. FROM names the table. All four receipts are here. Without a sorting rule, they can appear in any order.",
      change: ["Add the amount","order_id","order_id, order_total"],
    },
    "sort": {
      question: "Which purchases came first?",
      code: "SELECT order_id, order_date FROM orders ORDER BY order_date;",
      body: "ORDER BY sorts the result by one column. Dates read year, month, day. February 4 comes first. Each receipt moves with its date.",
      change: ["Newest first","order_date;","order_date DESC;"],
    },
    "limit": {
      question: "Which purchase was the largest?",
      code: "SELECT order_id, order_total FROM orders ORDER BY order_total DESC LIMIT 1;",
      body: "Sort first. Keeping just the first row now gives the largest sale. The four totals are different.",
      change: ["Keep two","LIMIT 1","LIMIT 2"],
    },
    "distinct": {
      question: "Which cities do our customers live in?",
      code: "SELECT DISTINCT city FROM customers;",
      body: "Ava and Sal live in Seattle. Their shared city appears once. DISTINCT compares the whole set of fields you select.",
      change: ["Include names","DISTINCT city","DISTINCT city, name"],
    },
    "arithmetic": {
      question: "What would each purchase cost with $5 shipping?",
      code: "SELECT order_id, order_total + 5 FROM orders;",
      body: "The expression adds five dollars to each purchase. The stored totals stay unchanged.",
      change: ["Apply a $2 credit","+ 5","- 2"],
    },
    "alias": {
      question: "Give the amount column a clearer report heading.",
      code: "SELECT order_total AS total_usd FROM orders;",
      body: "AS names the result column. The orders table still calls it order_total.",
      change: ["Rename the heading","total_usd","sale_usd"],
    },
    "filter": {
      question: "Which support tickets are open?",
      code: "SELECT ticket_id FROM tickets WHERE status = 'Open';",
      body: "WHERE keeps rows that pass a test. Quotes mark a text value. Pending and Open are different statuses.",
      change: ["Find closed tickets","'Open'","'Closed'"],
    },
    "boolean": {
      question: "Which open tickets need urgent attention?",
      code: "SELECT ticket_id FROM tickets WHERE status = 'Open' AND priority = 'High';",
      body: "AND requires both conditions. Ticket 32 is high priority but already closed.",
      change: ["Match either condition"," AND "," OR "],
    },
    "in": {
      question: "Which tickets still need attention?",
      code: "SELECT ticket_id FROM tickets WHERE status IN ('Open','Pending');",
      body: "IN accepts any member of the list. Each ticket appears once even if a value is listed twice.",
      change: ["Only open tickets",",'Pending'",""],
    },
    "between": {
      question: "Which purchases qualify for the $75 through $125 promotion?",
      code: "SELECT order_id FROM orders WHERE order_total BETWEEN 75 AND 125;",
      body: "Both endpoints count. Receipts 103 and 101 qualify at the two boundaries.",
      change: ["Exclude $125","AND 125","AND 124"],
    },
    "like": {
      question: "Which subjects start with Refund?",
      code: "SELECT subject FROM tickets WHERE subject LIKE 'Refund%';",
      body: "The percent sign matches any remaining text. Its position determines where the extra characters go.",
      change: ["Match an ending","Refund%","%timing"],
    },
    "null": {
      question: "Which customers have no email address on file?",
      code: "SELECT name FROM customers WHERE email IS NULL;",
      body: "NULL represents missing information. An empty string is a recorded value. Use IS NULL to check for missing data.",
      change: ["Find recorded emails","IS NULL","IS NOT NULL"],
    },
    "agg": {
      question: "How much did the store sell?",
      code: "SELECT SUM(order_total) FROM orders;",
      body: "SUM combines all four totals into one store total. Try COUNT(*) to count purchases and AVG(order_total) to find their mean.",
      change: ["Find the mean","SUM","AVG"],
    },
    "group": {
      question: "What did each customer spend?",
      code: "SELECT customer_id, SUM(order_total) FROM orders GROUP BY customer_id;",
      body: "One row now represents one customer who ordered. Receipts 101 and 102 give customer 8 a total of $445. Sorting alone would still leave four rows.",
      change: ["Count purchases","SUM(order_total)","COUNT(*)"],
    },
    "having": {
      question: "Who has ordered more than once?",
      code: "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) > 1;",
      body: "WHERE tests each purchase. HAVING tests the finished group. Customer 8 has two purchases.",
      change: ["Require three orders","> 1","> 2"],
    },
    "join": {
      question: "Put the customer name beside each receipt.",
      code: "SELECT customers.name, orders.order_id FROM customers JOIN orders ON customers.customer_id = orders.customer_id;",
      body: "The dot names a field in a particular table. ON matches the same customer ID. Ava appears twice because she placed two orders.",
      change: ["Show purchase dates","orders.order_id","orders.order_date"],
    },
    "outer": {
      question: "Show every customer with any receipt numbers, including customers without a purchase.",
      code: "SELECT customers.name, orders.order_id FROM customers LEFT JOIN orders ON customers.customer_id = orders.customer_id;",
      body: "Keep every row from the first table. Four purchases and Kai's unmatched row give five rows. Kai's NULL means no matching purchase here.",
      change: ["Show purchase totals","orders.order_id","orders.order_total"],
    },
    "relation-alias": {
      question: "Shorten a long field reference.",
      code: "SELECT c.name FROM customers AS c;",
      body: "AS c gives the table a short name within this query. The dot still points to a field within that table.",
      change: ["Add city","c.name","c.name, c.city"],
    },
    "self": {
      question: "Who manages each employee?",
      code: "SELECT e.name AS employee, m.name AS manager FROM employees AS e LEFT JOIN employees AS m ON e.manager_id = m.employee_id;",
      body: "The first copy supplies the worker. The second supplies the manager. Imani has no manager on file.",
      change: ["Only people with managers","LEFT JOIN","JOIN"],
    },
    "case": {
      question: "Which shift logs need review?",
      code: "SELECT name, CASE WHEN hours = 0 THEN 'Review' ELSE 'Logged' END FROM employees;",
      body: "CASE tests a condition for each row. ELSE supplies a label when it is false.",
      change: ["Label shifts of four hours or more","hours = 0 THEN 'Review' ELSE 'Logged'","hours >= 4 THEN 'Long' ELSE 'Short'"],
    },
    "coalesce": {
      question: "How can we show a useful contact label when email is missing?",
      code: "SELECT name, COALESCE(email,'No email') FROM customers;",
      body: "COALESCE takes the first available value. The original email field remains missing for Luis and Kai.",
      change: ["Use the name","'No email'","name"],
    },
    "text": {
      question: "Print team names in capitals.",
      code: "SELECT UPPER(team) FROM employees;",
      body: "UPPER changes the displayed letters. Preview LOWER for lowercase and LENGTH for the number of characters.",
      change: ["Use lowercase","UPPER","LOWER"],
    },
    "rounding": {
      question: "Estimate a 7.25% service charge in dollars.",
      code: "SELECT order_id, ROUND(order_total * 0.0725, 2) FROM orders;",
      body: "Multiply by the rate first. The second argument rounds to two decimal places. Formatting a trailing zero is a separate display choice.",
      change: ["Round to dollars","0.0725, 2","0.0725, 0"],
    },
    "safe-math": {
      question: "How many calls did each employee handle per hour?",
      code: "SELECT name, 1.0 * calls / NULLIF(hours,0) FROM employees;",
      body: "Multiplying by 1.0 keeps fractions. NULLIF returns NULL for zero hours, where a rate would be undefined.",
      change: ["Try whole numbers","1.0 * ",""],
    },
    "date": {
      question: "Which month does each order belong to?",
      code: "SELECT order_id, strftime('%Y-%m',order_date) FROM orders;",
      body: "%Y extracts the four-digit year and %m the two-digit month. The source date is still available.",
      change: ["Add seven days","strftime('%Y-%m',order_date)","date(order_date,'+7 days')"],
    },
    "sub": {
      question: "Which invoices exceed the average bill?",
      code: "SELECT invoice_id FROM invoices WHERE amount > (SELECT AVG(amount) FROM invoices);",
      body: "Run the inner SELECT first. Its single value is $342.50. The outer query compares each bill to that value.",
      change: ["Compare with the smallest","AVG","MIN"],
    },
    "exists": {
      question: "Which customers have an invoice?",
      code: "SELECT c.name FROM customers AS c WHERE EXISTS (SELECT 1 FROM invoices AS i WHERE i.customer_id = c.customer_id);",
      body: "The inner question can read c.customer_id from the current customer outside it. One matching invoice is enough. Ava appears once. Remove the comparison and even Kai qualifies because someone has an invoice.",
      change: ["Find missing invoices","WHERE EXISTS","WHERE NOT EXISTS"],
    },
    "correlated": {
      question: "Which invoice is the largest for its customer?",
      code: "SELECT i.invoice_id FROM invoices AS i WHERE i.amount = (SELECT MAX(j.amount) FROM invoices AS j WHERE j.customer_id = i.customer_id);",
      body: "The inner query refers to the current outer customer. Equal highest bills would all qualify.",
      change: ["Find the smallest","MAX","MIN"],
    },
    "derived": {
      question: "What is the average amount spent per buying customer?",
      code: "SELECT AVG(spend) FROM (SELECT customer_id, SUM(order_total) AS spend FROM orders GROUP BY customer_id) AS totals;",
      body: "First build three customer totals. The outer average uses those three rows. Customers with no orders are outside this report.",
      change: ["Find the largest","AVG","MAX"],
    },
    "cte": {
      question: "What unpaid balances should the collections team see?",
      code: "WITH balances AS (SELECT invoice_id, amount - paid AS due FROM invoices) SELECT invoice_id, due FROM balances WHERE due > 0;",
      body: "WITH gives a temporary name to a result. Read the named calculation first and then check which balances remain.",
      change: ["Include paid invoices","due > 0","due >= 0"],
    },
    "window": {
      question: "Show each receipt beside total store sales.",
      code: "SELECT order_id, order_total, SUM(order_total) OVER () FROM orders;",
      body: "OVER keeps the receipt rows. Compare four rows here with the single SUM result in Haverly.",
      change: ["Count orders","SUM(order_total)","COUNT(*)"],
    },
    "rank": {
      question: "Who handled the most calls?",
      code: "SELECT name, calls, RANK() OVER (ORDER BY calls DESC) FROM employees;",
      body: "Noah and Rosa share second place, so Imani ranks fourth. A window's order defines the calculation. Use an outer ORDER BY to order displayed rows.",
      change: ["Rank without gaps","RANK()","DENSE_RANK()"],
    },
    "partition": {
      question: "How many calls did each employee's team handle?",
      code: "SELECT name, team, SUM(calls) OVER (PARTITION BY team) FROM employees;",
      body: "Each row stays an employee. Only that employee's team contributes to the total.",
      change: ["Find the team average","SUM","AVG"],
    },
    "frame": {
      question: "What was cumulative revenue after each sale?",
      code: "SELECT order_id, SUM(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM orders ORDER BY order_date, order_id;",
      body: "The frame starts with the first sale and ends at the current one. A receipt number settles any date tie.",
      change: ["Use only two rows","UNBOUNDED PRECEDING","1 PRECEDING"],
    },
    "lag": {
      question: "What was the preceding sale worth?",
      code: "SELECT order_id, LAG(order_total) OVER (ORDER BY order_date, order_id) FROM orders ORDER BY order_date, order_id;",
      body: "Receipt 104 comes first and has no predecessor. The next row can read its $850 total.",
      change: ["Look ahead","LAG","LEAD"],
    },
    "insert": {
      question: "Add a lead from Austin.",
      code: "INSERT INTO leads(name,city) VALUES ('Bo','Austin');",
      body: "Match each value to the column in the same position. Check that only one new row appears.",
      change: ["Add a second lead","('Bo','Austin')","('Bo','Austin'), ('Mia','Denver')"],
      inspect: "SELECT name,city FROM leads",
    },
    "update": {
      question: "Close support ticket 31.",
      code: "UPDATE tickets SET status = 'Closed', closed_on = '2026-02-16' WHERE ticket_id = 31;",
      body: "Preview the same WHERE with SELECT. Check both changed fields and verify ticket 33 stays open.",
      change: ["Close ticket 33","= 31","= 33"],
      inspect: "SELECT ticket_id,status,closed_on FROM tickets",
    },
    "delete": {
      question: "Remove an expired lead.",
      code: "DELETE FROM leads WHERE name = 'Drew' AND city = 'Chicago';",
      body: "Preview the filter first. Here exactly one lead matches. DELETE removes the matching row with all its fields.",
      change: ["Try a different filter","name = 'Drew' AND city = 'Chicago'","city = 'Seattle'"],
      inspect: "SELECT name,city FROM leads",
    },
    "create": {
      question: "Set up a mailing list.",
      code: "CREATE TABLE subscribers (subscriber_id INTEGER, email TEXT);",
      body: "A new table starts empty. INTEGER is for whole numbers and TEXT is for strings.",
      change: ["Add a city","email TEXT","email TEXT, city TEXT"],
      inspect: "SELECT name,type FROM pragma_table_info('subscribers')",
    },
    "constraints": {
      question: "Prevent duplicate subscriber addresses.",
      code: "CREATE TABLE subscribers (subscriber_id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE);",
      body: "A primary key identifies each row. NOT NULL requires a value. UNIQUE rejects a repeated email. Demonstrate each rule on its own before combining them.",
      change: ["Require a city too","NOT NULL UNIQUE","NOT NULL UNIQUE, city TEXT NOT NULL"],
      inspect: "SELECT name, type, [notnull], pk FROM pragma_table_info('subscribers')",
    },
    "view": {
      question: "Save the support team's open-ticket report.",
      code: "CREATE VIEW open_tickets AS SELECT ticket_id, subject FROM tickets WHERE status = 'Open';",
      body: "A view saves a query. Reading it again reflects the current source rows.",
      change: ["Close ticket 31","CREATE VIEW","UPDATE tickets SET status = 'Closed' WHERE ticket_id = 31;\nCREATE VIEW"],
      inspect: "SELECT * FROM open_tickets",
    },
    "index": {
      question: "Support lookups by customer number.",
      code: "CREATE INDEX orders_customer ON orders(customer_id);",
      body: "An index gives the database an additional way to find matches. It does not promise a particular output order.",
      change: ["Add the date","(customer_id)","(customer_id, order_date)"],
      inspect: "SELECT name FROM pragma_index_info('orders_customer')",
    },
    "union": {
      question: "Which cities have customers or leads?",
      code: "SELECT city FROM customers UNION SELECT city FROM leads;",
      body: "Both inputs provide one city column. Seattle occurs in both sources and appears once. UNION ALL keeps repeated rows.",
      change: ["Keep repeats"," UNION "," UNION ALL "],
    },
    "transaction": {
      question: "Rehearse a payment correction and undo it.",
      code: "BEGIN; UPDATE invoices SET paid = 300 WHERE invoice_id = 12; SELECT paid FROM invoices WHERE invoice_id = 12; ROLLBACK;",
      body: "Inside the transaction the payment is $300. Rolling back restores $200. COMMIT would keep the change in this copy.",
      change: ["Keep the payment","ROLLBACK","COMMIT"],
      inspect: "SELECT paid FROM invoices WHERE invoice_id = 12",
    },
  };
  const CONCEPTS = [];
  function lesson(id, circle, title, prerequisites, commands) {
    const lesson = examples[id];
    const tables = ['orders','customers','tickets','employees','invoices','leads'].filter(name =>
      new RegExp('\\b' + name + '\\b','i').test(lesson.code));
    CONCEPTS.push({ id, circle, title, prerequisites, commands, ...lesson,
      tables, practiceSetup:storeSetup, example:lesson.question });
  }

  lesson('select', 0, 'Reading a table', [], ['SELECT', 'FROM']);
  lesson('filter', 1, 'Choosing rows with WHERE', ['select'], ['WHERE', '=', '<>', '<', '>', '<=', '>=']);
  lesson('null', 1, 'Checking missing values', ['filter'], ['IS NULL', 'IS NOT NULL']);
  lesson('boolean', 1, 'Combining conditions', ['filter'], ['AND', 'OR', 'NOT']);
  lesson('sort', 1, 'Sorting rows', ['select'], ['ORDER BY', 'ASC', 'DESC']);
  lesson('limit', 1, 'Keeping the first rows', ['sort'], ['LIMIT']);
  lesson('in', 2, 'Checking a list of values', ['filter'], ['IN (']);
  lesson('between', 2, 'Checking an inclusive range', ['filter'], ['BETWEEN']);
  lesson('like', 2, 'Searching for a pattern', ['filter'], ['LIKE']);
  lesson('distinct', 2, 'Removing duplicate rows', ['select'], ['DISTINCT']);
  lesson('text', 2, 'Working with text', ['select'], ['LENGTH(', 'UPPER(', 'LOWER(', 'SUBSTR(', '||']);
  lesson('arithmetic', 2, 'Calculating a value on each row', ['select'], []);
  lesson('alias', 2, 'Naming an output column', ['select'], ['AS']);
  lesson('date', 2, 'Reporting dates and time spans', ['select'], ["strftime('%Y-%m', ", 'date(', 'julianday(']);
  lesson('agg', 3, 'Counting and measuring rows', ['select'], ['COUNT(', 'COUNT(*)', 'SUM(', 'AVG(', 'MIN(', 'MAX(']);
  lesson('group', 3, 'One result row per group', ['agg'], ['GROUP BY']);
  lesson('having', 3, 'Filtering after counting', ['group', 'filter'], ['HAVING']);
  lesson('case', 3, 'Choosing a value with CASE', ['filter'], ['CASE', 'WHEN', 'THEN', 'ELSE', 'END']);
  lesson('safe-math', 3, 'Handling zero and number types', ['arithmetic', 'null'], ['NULLIF(', 'CAST(']);
  lesson('rounding', 3, 'Rounding a calculation', ['arithmetic'], ['ROUND(']);
  lesson('join', 4, 'Connecting related rows', ['select'], ['JOIN', 'ON']);
  lesson('relation-alias', 4, 'Giving tables short names', ['select'], ['AS']);
  lesson('outer', 4, 'Keeping rows with no match', ['join', 'null'], ['LEFT JOIN']);
  lesson('self', 4, 'Joining two copies of a table', ['join', 'relation-alias', 'outer'], []);
  lesson('sub', 5, 'Using a query inside a query', ['filter', 'agg'], ['IN (']);
  lesson('exists', 5, 'Finding matching records', ['sub', 'relation-alias'], ['EXISTS (']);
  lesson('derived', 5, 'Reading a result as a table', ['sub', 'group', 'alias'], []);
  lesson('correlated', 5, 'Checking each outer row', ['sub', 'relation-alias', 'agg'], []);
  lesson('cte', 6, 'Naming the steps with WITH', ['derived', 'arithmetic', 'alias', 'filter'], ['WITH']);
  lesson('union', 6, 'Combining result lists', ['select', 'distinct'], ['UNION', 'UNION ALL']);
  lesson('coalesce', 6, 'Filling blanks in a report', ['null', 'outer'], ['COALESCE(']);
  lesson('window', 7, 'Calculating across related rows', ['agg'], ['OVER (']);
  lesson('partition', 7, 'Restarting a window by group', ['window'], ['PARTITION BY']);
  lesson('rank', 7, 'Numbering and ranking rows', ['window', 'sort'], ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()']);
  lesson('lag', 7, 'Comparing with an adjacent row', ['window', 'sort'], ['LAG(', 'LEAD(']);
  lesson('frame', 7, 'Choosing which ordered rows count', ['window', 'sort', 'agg'], ['ROWS BETWEEN', 'UNBOUNDED PRECEDING', 'CURRENT ROW']);
  lesson('create', 8, 'Defining a table', [], ['CREATE TABLE']);
  lesson('constraints', 8, 'Setting rules for a table', ['create', 'null'], ['PRIMARY KEY', 'NOT NULL', 'UNIQUE', 'CHECK (']);
  lesson('insert', 8, 'Adding rows in a practice copy', [], ['INSERT INTO', 'VALUES (']);
  lesson('delete', 8, 'Removing rows in a practice copy', ['filter'], ['DELETE FROM']);
  lesson('update', 8, 'Changing rows in a practice copy', ['filter'], ['UPDATE', 'SET']);
  lesson('transaction', 8, 'Reviewing changes together', ['update'], ['BEGIN', 'COMMIT', 'ROLLBACK']);
  lesson('view', 8, 'Saving a report as a view', ['filter'], ['CREATE VIEW']);
  lesson('index', 8, 'Creating a lookup index', [], ['CREATE INDEX']);

  const byId = new Map(CONCEPTS.map(c => [c.id, c]));
  const {company, curriculum, families:FAMILIES} = course;
  function specialists(circle) {
    return (curriculum[circle] || []).map(([title, ...concepts], i) => ({ id: circle ? `${circle}.${i}` : 'intro', title, concepts }));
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
    return { concepts: CONCEPTS.filter(c => found.has(c.id)).map(c => c.id), datasets: [...tables].map(name=>name.replace(/[^a-z0-9_.:-]+/g,'-')).sort() };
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
    ['column-text', 'Show the name of every supplier.', 'name', 'SELECT name FROM suppliers'],
    ['column-number', 'Show the stock quantities for every item, including quantities that occur more than once.', 'stock_qty', 'SELECT stock_qty FROM inventory_items'],
    ['customer-city', 'Show the city of every account.', 'city', 'SELECT city FROM customer_accounts'],
    ['employee-role', 'Show the role of every employee.', 'role', 'SELECT role FROM sales_staff'],
    ['whole-items', 'Show everything in the items table.', 'all columns', 'SELECT * FROM inventory_items'],
    ['whole-customers', 'Show everything in the customer accounts table.', 'all columns', 'SELECT * FROM customer_accounts'],
    ['two-fields', 'Show each account’s name followed by its city.', 'name, city', 'SELECT name, city FROM customer_accounts'],
    ['two-reordered', 'Show the hire date followed by the name for every employee.', 'hire_date, name', 'SELECT hire_date, name FROM sales_staff'],
    ['three-fields', 'Show the order number, date and status for every order, in that column order.', 'order_id, order_date, status', 'SELECT order_id, order_date, status FROM sales_orders'],
    ['three-reordered', 'Show the market, rating and name of every supplier in that column order.', 'market, rating, name', 'SELECT market, rating, name FROM suppliers'],
    ['whole-table', 'Show every row and column of the sales staff table in its original column order.', 'all columns', 'SELECT * FROM sales_staff'],
    ['four-reordered', 'Show each item’s category, name, stock quantities and unit price in that column order.', 'category, name, stock_qty, unit_price', 'SELECT category, name, stock_qty, unit_price FROM inventory_items']
  ]);
  questions(1, 'sort', 0, [
    ['sort-text-only', 'Show just the supplier names from A to Z.', 'name', 'SELECT name FROM suppliers ORDER BY name', [0]],
    ['sort-text-reverse', 'Show each account’s city and name, with names from Z to A.', 'city, name', 'SELECT city, name FROM customer_accounts ORDER BY name DESC', [1]],
    ['sort-number-up', 'Show the item name and unit price with the cheapest first. Items with equal unit prices can come in either order.', 'name, unit_price', 'SELECT name, unit_price FROM inventory_items ORDER BY unit_price ASC', [1]],
    ['sort-number-down', 'Show each employee’s monthly salary followed by name, with monthly salary highest first.', 'monthly_salary, name', 'SELECT monthly_salary, name FROM sales_staff ORDER BY monthly_salary DESC', [0]],
    ['sort-date', 'Show the order date, status and order number, with the newest dates first. Orders on the same date can appear in any order.', 'order_date, status, order_id', 'SELECT order_date, status, order_id FROM sales_orders ORDER BY order_date DESC', [0]],
    ['sort-mixed-keys', 'Show each supplier’s market, rating and name. Sort markets from A to Z and, within a market, put higher ratings first.', 'market, rating, name', 'SELECT market, rating, name FROM suppliers ORDER BY market ASC, rating DESC', [0, 1]],
    ['sort-two-text-keys', 'Show each account’s city and name. Sort cities from Z to A and names from A to Z within each city.', 'city, name', 'SELECT city, name FROM customer_accounts ORDER BY city DESC, name', [0, 1]],
    ['sort-three-keys', 'Show category, unit price, name and quantity for each item. Sort categories from A to Z, unit prices from high to low within each category, then names from A to Z when both match.', 'category, unit_price, name, stock_qty', 'SELECT category, unit_price, name, stock_qty FROM inventory_items ORDER BY category, unit_price DESC, name', [0, 1, 2]]
  ]);
  questions(1, 'limit', 1, [
    ['limit-name-prefix', 'Show just the first four account names in alphabetical order.', 'name', 'SELECT name FROM customer_accounts ORDER BY name LIMIT 4', [0]],
    ['limit-first-date', 'Show the name and hire date of the earliest hire.', 'name, hire_date', 'SELECT name, hire_date FROM sales_staff ORDER BY hire_date LIMIT 1', [1]],
    ['limit-short-delivery', 'Show the three shortest lead time periods with the supplier name first. Sort shortest first, breaking ties by name from A to Z.', 'name, lead_time_days', 'SELECT name, lead_time_days FROM suppliers ORDER BY lead_time_days, name LIMIT 3', [1, 0]],
    ['limit-high-price', 'Show the unit prices and names of the five priciest items, with unit prices highest first and names from Z to A for ties.', 'unit_price, name', 'SELECT unit_price, name FROM inventory_items ORDER BY unit_price DESC, name DESC LIMIT 5', [0, 1]],
    ['limit-low-stock', 'Show the name, category and quantity of the six items with the fewest stock_qty. Sort by quantity from low to high, then name from A to Z.', 'name, category, stock_qty', 'SELECT name, category, stock_qty FROM inventory_items ORDER BY stock_qty, name LIMIT 6', [2, 0]],
    ['limit-recent-orders', 'Show the dates, order numbers and statuses of the five newest orders. For the same date, put the larger order number first.', 'order_date, order_id, status', 'SELECT order_date, order_id, status FROM sales_orders ORDER BY order_date DESC, order_id DESC LIMIT 5', [0, 1]],
    ['limit-category-list', 'Show the first five item names and categories after sorting categories from A to Z and names from Z to A within each category.', 'name, category', 'SELECT name, category FROM inventory_items ORDER BY category, name DESC LIMIT 5', [1, 0]],
    ['limit-delivery-three-keys', 'Show the four suppliers with the highest ratings. Break ties first by the shortest lead time, then by name from A to Z. Return their names, ratings and lead time in that column order.', 'name, rating, lead_time_days', 'SELECT name, rating, lead_time_days FROM suppliers ORDER BY rating DESC, lead_time_days, name LIMIT 4', [1, 2, 0]]
  ]);
  questions(1, 'distinct', 2, [
    ['unique-one', 'Show which city names occur in the account table, with each city once. Any row order is fine.', 'city', 'SELECT DISTINCT city FROM customer_accounts'],
    ['unique-one-alpha', 'Show the supplier markets from A to Z. Include each market once.', 'market', 'SELECT DISTINCT market FROM suppliers ORDER BY market', [0]],
    ['unique-one-numeric', 'Show each supplier rating once, highest rating first.', 'rating', 'SELECT DISTINCT rating FROM suppliers ORDER BY rating DESC', [0]],
    ['unique-pair', 'Show each different account tier and city combination, in that column order. Any row order is fine.', 'tier, city', 'SELECT DISTINCT tier, city FROM customer_accounts'],
    ['unique-pair-mixed-sort', 'Show each combination of purchase orders status and supplier number once. Sort status from A to Z and supplier numbers from high to low within a status.', 'status, supplier_id', 'SELECT DISTINCT status, supplier_id FROM purchase_orders ORDER BY status, supplier_id DESC', [0, 1]],
    ['unique-triple', 'Show each different combination of region, city and tier from the account table, in that column order.', 'region, city, tier', 'SELECT DISTINCT region, city, tier FROM customer_accounts'],
    ['unique-top-values', 'Show the three highest different supplier ratings, highest first. Repeated ratings should take up only one row.', 'rating', 'SELECT DISTINCT rating FROM suppliers ORDER BY rating DESC LIMIT 3', [0]],
    ['unique-pair-prefix', 'Show the five earliest different date and status combinations from orders. For the same date, order the statuses from A to Z. Return the date followed by status.', 'order_date, status', 'SELECT DISTINCT order_date, status FROM sales_orders ORDER BY order_date, status LIMIT 5', [0, 1]]
  ]);
  questions(1, 'arithmetic', null, [
    ['calc-margin', 'Show each item’s name and its unit price minus its unit cost. Name that result weight_difference.', 'name, weight_difference', 'SELECT name, unit_price - unit_cost AS weight_difference FROM inventory_items'],
    ['calc-stock', 'Show each item’s name, then quantity times unit cost as stock_value. Sort largest stock value first. Equal values may appear in either order.', 'name, stock_value', 'SELECT name, stock_qty * unit_cost AS stock_value FROM inventory_items ORDER BY stock_value DESC', [1]],
    ['calc-pair', 'Show employee name, monthly salary and monthly salary times 12 as annual_salary, in that order. Sort from lowest annual salary to highest.', 'name, monthly_salary, annual_salary', 'SELECT name, monthly_salary, monthly_salary * 12 AS annual_salary FROM sales_staff ORDER BY annual_salary ASC', [2]],
    ['calc-remaining', 'Show the four invoices with the greatest amount still due, sorted from largest to smallest balance. Break ties by smaller invoice number. Return invoice number and amount minus amount_paid as balance.', 'invoice_id, balance', 'SELECT invoice_id, amount - amount_paid AS balance FROM billing_invoices ORDER BY balance DESC, invoice_id LIMIT 4', [1, 0]],
    ['calc-reverse', 'Show each employee’s monthly salary multiplied by 12, then add 100 as extended_total, followed by their name. Put the highest amount first.', 'extended_total, name', 'SELECT monthly_salary * 12 + 100 AS extended_total, name FROM sales_staff ORDER BY extended_total DESC', [0]],
    ['calc-two-values', 'Show each item’s name, unit price minus unit cost as weight_difference, and quantity times unit cost as stock_value. Leave the rows in any order.', 'name, weight_difference, stock_value', 'SELECT name, unit_price - unit_cost AS weight_difference, stock_qty * unit_cost AS stock_value FROM inventory_items']
  ]);

  contracts('filter', 0, 'c201 c202');
  contracts('boolean', 0, 'c203 c209');
  questions(2, 'boolean', 0, [
    ['or-vendor', 'Show the names and ratings of suppliers with a rating of 5 or a lead time of at most 14 days.', 'name, rating', 'SELECT name, rating FROM suppliers WHERE rating = 5 OR lead_time_days <= 14'],
    ['not-delayed', 'Show the supplier names and lead times in days for values other than 14, keeping only suppliers rated at least 4.', 'name, lead_time_days', 'SELECT name, lead_time_days FROM suppliers WHERE NOT (lead_time_days = 14) AND rating >= 4'],
    ['low-stock-paired', 'List items whose stock quantity is positive and below reorder_point. Return their names and stock quantities with the lowest counts first.', 'name, stock_qty', 'SELECT name, stock_qty FROM inventory_items WHERE stock_qty > 0 AND stock_qty < reorder_point ORDER BY stock_qty', [1]]
  ]);
  contracts('in', 1, 'c204');
  contracts('between', 1, 'c205 c210');
  questions(2, 'in', 1, [
    ['outside-list', 'Show the status and order number of every order that is neither Cancelled nor Open.', 'status, order_id', "SELECT status, order_id FROM sales_orders WHERE status NOT IN ('Cancelled', 'Open')"]
  ]);
  questions(2, 'between', 1, [
    ['outside-range', 'Show the name and rating of suppliers with ratings below 3 or above 4.', 'name, rating', 'SELECT name, rating FROM suppliers WHERE rating NOT BETWEEN 3 AND 4'],
    ['range-and-kind', 'Show the names and unit prices of Tools priced from 3 through 30, including the endpoints. Sort by name from A to Z.', 'name, unit_price', "SELECT name, unit_price FROM inventory_items WHERE category = 'Tools' AND unit_price BETWEEN 3 AND 30 ORDER BY name", [0]]
  ]);
  contracts('like', 2, 'c206');
  contracts('null', 2, 'c207 c208');
  questions(2, 'like', 2, [
    ['like-prefix', 'Show just the names of customer accounts whose names start with The followed by a space.', 'name', "SELECT name FROM customer_accounts WHERE name LIKE 'The %'"],
    ['like-suffix', 'Show names and markets for suppliers whose names end in Packaging or Products.', 'name, market', "SELECT name, market FROM suppliers WHERE name LIKE '%Packaging' OR name LIKE '%Products'"]
  ]);
  questions(2, 'null', 2, [
    ['known-delivery', 'Show the purchase ID and completion date for purchase orders with a known received_date.', 'purchase_id, received_date', 'SELECT purchase_id, received_date FROM purchase_orders WHERE received_date IS NOT NULL'],
    ['not-assigned-pattern', 'Show names and cities for customer accounts with no assigned reps whose names have a space in them.', 'name, city', "SELECT name, city FROM customer_accounts WHERE rep_id IS NULL AND name LIKE '% %'"]
  ]);

  contracts('agg', 0, 'c301 c302 c303 c309');
  questions(3, 'agg', 0, [
    ['filtered-extremes', 'Return the earliest and latest invoice dates for invoices that have been settled in full.', 'oldest, newest', 'SELECT MIN(invoice_date), MAX(invoice_date) FROM billing_invoices WHERE paid_date IS NOT NULL']
  ]);
  contracts('group-count', 1, 'c304 c306');
  contracts('group-measure', 1, 'c305');
  questions(3, 'group-measure', 1, [
    ['pair-groups', 'For each account city and tier combination that occurs in the table, show the city, tier and lowest credit limit in that combination.', 'city, tier, lowest', 'SELECT city, tier, MIN(credit_limit) FROM customer_accounts GROUP BY city, tier'],
    ['knowns-by-tier', 'For each tier, show the tier, its total account count and its count of customer accounts with known reps.', 'tier, customer_accounts, with_rep', 'SELECT tier, COUNT(*), COUNT(rep_id) FROM customer_accounts GROUP BY tier'],
    ['sum-and-order', 'Show each supplier number in the item table and the total units of stock it holds, largest total first. Equal totals may come in either order.', 'supplier_id, units', 'SELECT supplier_id, SUM(stock_qty) FROM inventory_items GROUP BY supplier_id ORDER BY SUM(stock_qty) DESC', [1]]
  ]);
  contracts('having', 2, 'c307 c308');
  questions(3, 'having', 2, [
    ['having-range', 'Show the category and highest unit price in categories with a priciest item costing at least 40 ounces.', 'category, highest', 'SELECT category, MAX(unit_price) FROM inventory_items GROUP BY category HAVING MAX(unit_price) >= 40'],
    ['having-count-gap', 'Show each tier with at least one account missing a reps. Give tier, all account count, and count with a rep.', 'tier, customer_accounts, with_rep', 'SELECT tier, COUNT(*), COUNT(rep_id) FROM customer_accounts GROUP BY tier HAVING COUNT(*) > COUNT(rep_id)'],
    ['having-total', 'Show item numbers and total quantities from sales_order_lines. Include only items whose total quantity is greater than 50.', 'item_id, units', 'SELECT item_id, SUM(qty) FROM sales_order_lines GROUP BY item_id HAVING SUM(qty) > 50']
  ]);


  contracts('order-join', 0, 'c401 c404');
  contracts('vendor-join', 0, 'c402 c403');
  contracts('revenue-join', 0, 'c405 c406');
  questions(4, 'order-join', 0, [
    ['join-purchase-id', 'Show purchase ID, supplier name and order date on each Cancelled purchase order.', 'purchase_id, supplier, order_date', "SELECT p.purchase_id, v.name, p.order_date FROM purchase_orders p JOIN suppliers v ON p.supplier_id = v.supplier_id WHERE p.status = 'Cancelled'"]
  ]);
  contracts('missing-join', 1, 'c407 c408 c409 c411');
  questions(4, 'missing-join', 1, [
    ['join-optional-manager', 'Show every account name, then the name and role of the assigned rep. Leave both rep columns NULL for unassigned customer accounts.', 'account, rep, role', 'SELECT c.name, e.name, e.role FROM customer_accounts c LEFT JOIN sales_staff e ON c.rep_id = e.staff_id'],
    ['join-purchase-match', 'Show the name and purchase ID for each supplier and its Open purchase orders. Keep a supplier with no Open purchase orders as a row with a NULL purchase ID.', 'supplier, purchase_id', "SELECT v.name, p.purchase_id FROM suppliers v LEFT JOIN purchase_orders p ON p.supplier_id = v.supplier_id AND p.status = 'Open'"]
  ]);
  contracts('self', 2, 'c410');
  questions(4, 'self', 2, [
    ['self-peer', 'List pairs of different suppliers in the same market. Give both names and their shared market. Put the lower supplier number first in each pair so it appears once.', 'first supplier, second supplier, market', 'SELECT v.name, peer.name, v.market FROM suppliers v JOIN suppliers peer ON peer.market = v.market AND v.supplier_id < peer.supplier_id'],
    ['self-tie', 'Find pairs of orders placed by the same account on the same date. Return the lower order number, higher order number and shared date. List each pair once.', 'first order, second order, order_date', 'SELECT o.order_id, peer.order_id, o.order_date FROM sales_orders o JOIN sales_orders peer ON peer.account_id = o.account_id AND peer.order_date = o.order_date AND o.order_id < peer.order_id'],
    ['self-aggregate', 'Show each manager’s name and the number of sales staff directly reporting to that manager. Include manager with at least one report.', 'coach, reports', 'SELECT m.name, COUNT(*) FROM sales_staff m JOIN sales_staff e ON m.staff_id = e.manager_id GROUP BY m.staff_id, m.name'],
    ['self-chain', 'Show each employee who reports to someone who also has a manager. Return the employee name, direct manager name and that manager’s manager, in that order.', 'employee, manager, senior manager', 'SELECT e.name, m.name, lead.name FROM sales_staff e JOIN sales_staff m ON m.staff_id = e.manager_id JOIN sales_staff lead ON lead.staff_id = m.manager_id']
  ]);

  contracts('case', 0, 'c501');
  contracts('coalesce', 0, 'c502');
  questions(5, 'case', 0, [
    ['status-label', 'Show each order number and a tag. Use Sent for shipped, Waiting for Open and Void for Cancelled.', 'order_id, tag', "SELECT order_id, CASE status WHEN 'Shipped' THEN 'Sent' WHEN 'Open' THEN 'Waiting' ELSE 'Void' END AS tag FROM sales_orders"]
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-date', 'Show each purchase ID and the received date. Where the received date is missing, show the expected date instead.', 'purchase_id, setup_date', 'SELECT purchase_id, COALESCE(received_date, expected_date) AS setup_date FROM purchase_orders'],
    ['fallback-three', 'Show the invoice number and the first available date in this sequence. Use paid_date first, then due_date, then invoice_date.', 'invoice_id, recorded_date', 'SELECT invoice_id, COALESCE(paid_date, due_date, invoice_date) FROM billing_invoices']
  ]);
  contracts('text-math', 1, 'c503 c504 c510')
  contracts('side-by-side', 0, 'c507')
  contracts('side-by-side', 1, 'c509');
  questions(5, 'text-math', 1, [
    ['label-length', 'Show each supplier’s name in lowercase and the number of characters in the original name, including spaces.', 'name, length', 'SELECT LOWER(name), LENGTH(name) FROM suppliers'],
    ['safe-quotient', 'Show the item name and unit price divided by stock quantities. Return NULL for items with no stock_qty, and round the result to two decimal places.', 'name, per_unit', 'SELECT name, ROUND(unit_price / NULLIF(stock_qty, 0), 2) FROM inventory_items'],
    ['safe-percent', 'Show each invoice number and its settled percentage. Use 100 times amount_paid divided by amount, show NULL for a zero amount and round to one decimal place.', 'invoice_id, percent_settled', 'SELECT invoice_id, ROUND(100.0 * amount_paid / NULLIF(amount, 0), 1) FROM billing_invoices'],
    ['abbr-and-percent', 'Find invoices with a known payment date. Show each invoice number, the first seven characters of the payment date, and its fraction paid to two decimal places. Return NULL for a zero amount.', 'invoice_id, finish_month, share', 'SELECT invoice_id, SUBSTR(paid_date, 1, 7), ROUND(amount_paid / NULLIF(amount, 0), 2) FROM billing_invoices WHERE paid_date IS NOT NULL']
  ]);
  contracts('month', 2, 'c505');
  contracts('date', 2, 'c506 c508');
  questions(5, 'month', 2, [
    ['day-part', 'Show each purchase ID and the day of its expected date as two digits, such as 05.', 'purchase_id, expected_day', "SELECT purchase_id, strftime('%d', expected_date) FROM purchase_orders"]
  ]);
  questions(5, 'date', 2, [
    ['date-add-week', 'Show each invoice number and the date seven days after the due date, written as YYYY-MM-DD.', 'invoice_id, reminder_date', "SELECT invoice_id, date(due_date, '+7 days') FROM billing_invoices"],
    ['date-arrival-gap', 'Show purchase ID and the number of days from order to arrival, using only orders with a received date. Put shorter waits first, with equal waits in any order.', 'purchase_id, days', 'SELECT purchase_id, julianday(received_date) - julianday(order_date) AS days FROM purchase_orders WHERE received_date IS NOT NULL ORDER BY days', [1]]
  ]);

  contracts('scalar', 0, 'c601');
  contracts('in-subquery', 0, 'c602');
  questions(6, 'scalar', 0, [
    ['scalar-plus-column', 'Show each employee’s name and how far their monthly salary is above the lowest monthly salary in the whole staff table. Name the difference above_lowest.', 'name, above_lowest', 'SELECT name, monthly_salary - (SELECT MIN(monthly_salary) FROM sales_staff) AS above_lowest FROM sales_staff'],
    ['scalar-latest', 'Show the number and order date of each purchase order on the latest order date. Include ties.', 'purchase_id, order_date', 'SELECT purchase_id, order_date FROM purchase_orders WHERE order_date = (SELECT MAX(order_date) FROM purchase_orders)']
  ]);
  questions(6, 'in-subquery', 0, [
    ['sub-in-unshipped', 'Show suppliers whose supplier number appears on at least one Open purchase orders. Return name and market once per supplier.', 'name, market', "SELECT name, market FROM suppliers WHERE supplier_id IN (SELECT supplier_id FROM purchase_orders WHERE status = 'Open')"],
    ['sub-not-in', 'Show account names and cities for customer accounts whose numbers do not appear in the orders table. Every order has a recorded account number.', 'name, city', 'SELECT name, city FROM customer_accounts WHERE account_id NOT IN (SELECT account_id FROM sales_orders)']
  ]);
  contracts('exists', 1, 'c603 c604 c608');
  questions(6, 'exists', 1, [
    ['exists-two-checks', 'Show the names of suppliers that have items in the stock table and have at least one Cancelled purchase order. List each supplier once.', 'name', "SELECT v.name FROM suppliers v WHERE EXISTS (SELECT 1 FROM inventory_items i WHERE i.supplier_id = v.supplier_id) AND EXISTS (SELECT 1 FROM purchase_orders p WHERE p.supplier_id = v.supplier_id AND p.status = 'Cancelled')"],
    ['correlated-line-count', 'Show each purchase ID and its line count. Give zero for any purchase order with no lines.', 'purchase_id, lines', 'SELECT p.purchase_id, (SELECT COUNT(*) FROM purchase_order_lines l WHERE l.purchase_id = p.purchase_id) AS lines FROM purchase_orders p']
  ]);
  contracts('cte', 2, 'c605 c606 c607 c609 c610');
  questions(6, 'cte', 2, [
    ['derived-filter', 'Show the supplier number and count of purchase orders for suppliers with at least five purchase orders. First count by supplier in a subquery in FROM, then filter those counts.', 'supplier_id, n', 'SELECT supplier_id, n FROM (SELECT supplier_id, COUNT(*) AS n FROM purchase_orders GROUP BY supplier_id) AS counts WHERE n >= 5'],
    ['derived-max-and-count', 'Use a subquery in FROM to count the customer accounts in each city. Show the highest count and the number of cities with at least one account.', 'max_courses, city_count', 'SELECT MAX(n), COUNT(*) FROM (SELECT city, COUNT(*) AS n FROM customer_accounts GROUP BY city) AS counts']
  ]);

  contracts('rank', 0, 'c701');
  questions(7, 'rank', 0, [
    ['rank-number-all', 'Number the sales staff in hire-date order from earliest to latest, using smaller employee numbers first if dates tie. Return hire date, name and sequence number in that column order. Sort by the sequence number.', 'hire_date, name, sequence', 'SELECT hire_date, name, ROW_NUMBER() OVER (ORDER BY hire_date, staff_id) AS sequence FROM sales_staff ORDER BY sequence', [2], { must: ['window'] }],
    ['rank-vendor-dense', 'Show each supplier’s name, rating and rating rank, with the highest rating first. Give tied ratings the same rank and continue without gaps. Tied suppliers can appear in any order.', 'name, rating, rating_rank', 'SELECT name, rating, DENSE_RANK() OVER (ORDER BY rating DESC) AS rating_rank FROM suppliers ORDER BY rating_rank', [2], { must: ['window'] }],
    ['rank-vendor-pair', 'Show each supplier’s name and rating, then its rating rank with gaps and its rating rank without gaps. The highest rating ranks first, and equal ratings tie.', 'name, rating, rank_with_gaps, rank_without_gaps', 'SELECT name, rating, RANK() OVER (ORDER BY rating DESC), DENSE_RANK() OVER (ORDER BY rating DESC) FROM suppliers', null, { must: ['window'] }],
    ['rank-two-measures', 'Show each item name and two no-gap ranks. Rank the highest unit unit price first for the first rank, and rank the highest stock quantities first for the second. Tied values share the same rank.', 'name, price_rank, stock_rank', 'SELECT name, DENSE_RANK() OVER (ORDER BY unit_price DESC), DENSE_RANK() OVER (ORDER BY stock_qty DESC) FROM inventory_items', null, { must: ['window'] }]
  ]);
  contracts('partition-rank', 1, 'c702 c703 c707');
  contracts('running', 1, 'c704 c706 c709');
  questions(7, 'running', 1, [
    ['partition-running', 'Show order number, status and the running count in that status. Start at one within each status and process orders by increasing order number. List the results by order number.', 'order_id, status, running_count', 'SELECT order_id, status, COUNT(*) OVER (PARTITION BY status ORDER BY order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM sales_orders ORDER BY order_id', [0], { must: ['window'] }],
    ['partition-moving', 'Show supplier number, market and the average rating over that supplier and the preceding supplier in the same market, ordered by supplier number. Use just the first supplier at the start of each market.', 'supplier_id, market, moving_average', 'SELECT supplier_id, market, AVG(rating) OVER (PARTITION BY market ORDER BY supplier_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM suppliers', null, { must: ['window'] }]
  ]);
  contracts('lag', 2, 'c705');
  questions(7, 'lag', 2, [
    ['lag-date', 'Show employee number, hire date and previous employee hire date when ordered by hire date, with lower employee numbers first on ties. Leave the first previous date NULL.', 'staff_id, hire_date, previous_hire', 'SELECT staff_id, hire_date, LAG(hire_date) OVER (ORDER BY hire_date, staff_id) FROM sales_staff', null, { must: ['window'] }],
    ['lead-rating', 'Show each supplier number, rating and the next supplier’s rating in increasing supplier number order. Leave the last next rating NULL.', 'supplier_id, rating, next_rating', 'SELECT supplier_id, rating, LEAD(rating) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }],
    ['lag-reset', 'Show account number, region and the change in credit limit from the previous account in the same region, in increasing account number order. Use NULL for the first account in each region.', 'account_id, region, credit_change', 'SELECT account_id, region, credit_limit - LAG(credit_limit) OVER (PARTITION BY region ORDER BY account_id) FROM customer_accounts', null, { must: ['window'] }],
    ['lag-lead-together', 'Show each supplier number, the previous supplier’s rating and the next supplier’s rating in increasing supplier number order. Use NULL when a neighbor is missing.', 'supplier_id, previous_rating, next_rating', 'SELECT supplier_id, LAG(rating) OVER (ORDER BY supplier_id), LEAD(rating) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }]
  ]);

  contracts('insert', 0, 'c801 c806');
  contracts('update', 0, 'c802 c803 c808');
  contracts('delete', 0, 'c804');
  questions(8, 'insert', 0, [
    ['insert-multirow', "In the practice copy, add suppliers 9 and 10. Use Shoreline Packaging, Pacific, 8 days and rating 4 for 9. Use Highroad Tools, North, 12 days and rating 5 for 10.", 'supplier_id, name, market, lead_time_days, rating', "INSERT INTO suppliers (supplier_id, name, market, lead_time_days, rating) VALUES (9, 'Shoreline Packaging', 'Pacific', 8, 4), (10, 'Highroad Tools', 'North', 12, 5)", null, { kind: 'dml', check: 'SELECT * FROM suppliers ORDER BY supplier_id' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-vendor', 'In the practice copy, remove supplier number 8.', 'supplier_id', 'DELETE FROM suppliers WHERE supplier_id = 8', null, { kind: 'dml', check: 'SELECT supplier_id FROM suppliers ORDER BY supplier_id' }],
    ['delete-unreceived', "In the practice copy, remove purchase orders with status Cancelled and no received date.", 'purchase_id', "DELETE FROM purchase_orders WHERE status = 'Cancelled' AND received_date IS NULL", null, { kind: 'dml', check: 'SELECT purchase_id FROM purchase_orders ORDER BY purchase_id' }]
  ]);
  contracts('create', 1, 'c805');
  contracts('view', 1, 'c809');
  contracts('index', 1, 'c810');
  questions(8, 'create', 1, [
    ['schema-vendor-view', 'In the practice copy, save a view called rested_stations with the supplier name and lead_time_days for suppliers with lead time periods of up to 14 days.', 'name, lead_time_days', 'CREATE VIEW rested_stations AS SELECT name, lead_time_days FROM suppliers WHERE lead_time_days <= 14', null, { kind: 'dml', family: 'view', check: 'SELECT name, lead_time_days FROM rested_stations ORDER BY name' }],
    ['schema-compound-index', 'In the practice copy, create an index called ix_weights_station on items. Index supplier_id first and category second.', 'seqno, name', 'CREATE INDEX ix_weights_station ON inventory_items (supplier_id, category)', null, { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_weights_station') ORDER BY seqno" }],
    ['schema-two-rules', 'Create shipping_labels in the practice copy with an INTEGER primary key label_id, a required TEXT code that cannot be repeated, and a TEXT note that can be missing.', 'name, type, notnull, pk, unique_code', 'CREATE TABLE shipping_labels (label_id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, note TEXT)', null,
      { kind: 'dml', check: `SELECT name, type, "notnull", pk, (SELECT COUNT(*) FROM pragma_index_list('shipping_labels') l WHERE l."unique" = 1 AND (SELECT COUNT(*) FROM pragma_index_info(l.name)) = 1 AND EXISTS (SELECT 1 FROM pragma_index_info(l.name) i WHERE i.name = t.name)) AS unique_code FROM pragma_table_info('shipping_labels') t ORDER BY cid` }]
  ]);
  contracts('union', 2, 'c807');
  questions(8, 'union', 2, [
    ['union-remove-dups', 'Show account regions and supplier markets in one column, with every value appearing just once. Sort from A to Z.', 'place', 'SELECT region FROM customer_accounts UNION SELECT market FROM suppliers ORDER BY 1', [0], { must: ['union'] }],
    ['union-keep-dups', 'Put all sales order and purchase order statuses into one column. Keep one result row per source order, even when several statuses are the same.', 'status', 'SELECT status FROM sales_orders UNION ALL SELECT status FROM purchase_orders', null, { must: ['union'] }],
    ['union-three-sources', "Show employee names, supplier names and account names in one list, each followed by a label. Use 'Employee', 'Supplier' and 'Account'. Keep separate entries when names happen to match.", 'name, kind', "SELECT name, 'Employee' AS kind FROM sales_staff UNION ALL SELECT name, 'Supplier' FROM suppliers UNION ALL SELECT name, 'Account' FROM customer_accounts", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-cancel', 'In the practice copy, try changing supplier 7 to rating 1, then cancel that change. In a second transaction, set supplier 8 to rating 5 and keep that change.', 'supplier_id, rating', 'BEGIN; UPDATE suppliers SET rating = 1 WHERE supplier_id = 7; ROLLBACK; BEGIN; UPDATE suppliers SET rating = 5 WHERE supplier_id = 8; COMMIT;', null,
      { kind: 'dml', check: 'SELECT supplier_id, rating FROM suppliers ORDER BY supplier_id' }],
    ['commit-write-pair', 'In the practice copy, keep two changes together. Set item 1 to quantity 40 and item 2 to quantity 50.', 'item_id, stock_qty', 'BEGIN; UPDATE inventory_items SET stock_qty = 40 WHERE item_id = 1; UPDATE inventory_items SET stock_qty = 50 WHERE item_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['commit-two-tables', 'In the practice copy, keep two changes in a single transaction. Move account 1 to credit_limit 2000 and change supplier 1 to a lead time period of 10 days.', 'credit_limit, lead_time_days', 'BEGIN; UPDATE customer_accounts SET credit_limit = 2000 WHERE account_id = 1; UPDATE suppliers SET lead_time_days = 10 WHERE supplier_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT credit_limit, lead_time_days FROM customer_accounts JOIN suppliers ON supplier_id = account_id WHERE account_id = 1' }]
  ]);



  questions(2, 'in', 1, [
    ['list-with-cutoff', 'Show the names and lead time of Pacific or North suppliers with lead time periods of up to 20 days. Show the shortest lead time first.', 'name, lead_time_days', "SELECT name, lead_time_days FROM suppliers WHERE market IN ('Pacific', 'North') AND lead_time_days <= 20 ORDER BY lead_time_days", [1]]
  ]);
  questions(5, 'month', 2, [
    ['month-invoice-value', 'Show the month and total amount of invoices taken in each recorded month. Use YYYY-MM and show earlier months first.', 'month, total', "SELECT strftime('%Y-%m', invoice_date) AS month, SUM(amount) FROM billing_invoices GROUP BY month ORDER BY month", [0]]
  ]);
  questions(5, 'side-by-side', 1, [
    ['vendor-label-weeks', 'Show one label per supplier with its name, a slash surrounded by spaces, and its market in capitals. Beside the label show lead_time_days converted to weeks and rounded to one decimal place.', 'label, weeks', "SELECT name || ' / ' || UPPER(market), ROUND(lead_time_days / 7.0, 1) FROM suppliers"]
  ]);
  questions(8, 'create', 1, [
    ['schema-composite-key', 'Create a shipment_packages table in the practice copy. Use INTEGER shipment_id and package_no together as the primary key, with shipment_id first. Add a required TEXT label column.', 'name, type, notnull, pk', 'CREATE TABLE shipment_packages (shipment_id INTEGER, package_no INTEGER, label TEXT NOT NULL, PRIMARY KEY (shipment_id, package_no))', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('shipment_packages') ORDER BY cid" }],
    ['schema-count-view', 'In the practice copy, create a view named items_by_supplier. Show each supplier’s name and the number of items at that supplier. Name the output columns supplier and item_count, and include suppliers with zero items.', 'supplier, item_count', 'CREATE VIEW items_by_supplier AS SELECT v.name AS supplier, COUNT(i.item_id) AS item_count FROM suppliers v LEFT JOIN inventory_items i ON i.supplier_id = v.supplier_id GROUP BY v.supplier_id, v.name', null,
      { kind: 'dml', family: 'view', check: 'SELECT supplier, item_count FROM items_by_supplier ORDER BY supplier' }],
    ['schema-unique-index', 'In the practice copy, create a unique index named uq_employee_name on the name column of sales staff.', 'name, enforced', 'CREATE UNIQUE INDEX uq_employee_name ON sales_staff (name)', null,
      { kind: 'dml', family: 'index', check: "SELECT i.name, l.\"unique\" AS enforced FROM pragma_index_list('sales_staff') l JOIN pragma_index_info(l.name) i WHERE l.name = 'uq_employee_name'" }]
  ]);


  // Small regional pools need fresh questions after early errors or walkthroughs.
  questions(2, 'in', 1, [
    ['list-with-exclusion', 'Show names, cities and tiers for Gold and Silver customer accounts outside the North region.', 'name, city, tier', "SELECT name, city, tier FROM customer_accounts WHERE tier IN ('Gold', 'Silver') AND region <> 'North'"],
    ['list-two-fields', 'Show employee names and roles for Sales Reps or Managers who report to employee 2 or 8.', 'name, role', "SELECT name, role FROM sales_staff WHERE role IN ('Sales Rep', 'Manager') AND manager_id IN (2, 8)"],
    ['list-either-match', 'Show supplier names and markets for suppliers in East or North, or with a rating of 5.', 'name, market', "SELECT name, market FROM suppliers WHERE market IN ('East', 'North') OR rating = 5"]
  ]);
  questions(2, 'between', 1, [
    ['two-ranges', 'Show supplier name, rating and lead time for suppliers rated from 3 through 5 that deliver in 14 through 35 days. Include the endpoints.', 'name, rating, lead_time_days', 'SELECT name, rating, lead_time_days FROM suppliers WHERE rating BETWEEN 3 AND 5 AND lead_time_days BETWEEN 14 AND 35'],
    ['either-range', 'Show employee name and monthly salary for monthly salary in either the 2,000–3,000 range or the 6,000–10,000 range. Include the endpoints.', 'name, monthly_salary', 'SELECT name, monthly_salary FROM sales_staff WHERE monthly_salary BETWEEN 2000 AND 3000 OR monthly_salary BETWEEN 6000 AND 10000']
  ]);
  questions(2, 'null', 2, [
    ['blanks-before-date', 'Show invoice numbers for invoices dated before June 1, 2026, with no payment date.', 'invoice_id', "SELECT invoice_id FROM billing_invoices WHERE paid_date IS NULL AND invoice_date < '2026-06-01'"],
    ['top-level-employees', 'Show the name and role of each employee with no manager recorded.', 'name, role', 'SELECT name, role FROM sales_staff WHERE manager_id IS NULL']
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-span', 'Show each purchase ID and the number of days from order_date to received_date. If received_date is missing, use expected_date instead.', 'purchase_id, days', 'SELECT purchase_id, julianday(COALESCE(received_date, expected_date)) - julianday(order_date) FROM purchase_orders'],
    ['fallback-labeled', 'Show each employee’s name and their manager number as text. If there is no manager, display Independent in that column.', 'name, manager', "SELECT name, COALESCE(CAST(manager_id AS TEXT), 'Independent') FROM sales_staff"],
    ['fallback-total', 'Give one number on one row. Add the account IDs of any account in the tier Platinum, and show zero if there are none.', 'id_sum', "SELECT COALESCE(SUM(account_id), 0) FROM customer_accounts WHERE tier = 'Platinum'"]
  ]);
  questions(5, 'text-math', 1, [
    ['label-avg-delivery', 'Show a label for each supplier market made from its first three letters in uppercase. Beside it show the average lead time for that market in weeks, rounded to one decimal place.', 'label, avg_weeks', 'SELECT UPPER(SUBSTR(market, 1, 3)), ROUND(AVG(lead_time_days) / 7.0, 1) FROM suppliers GROUP BY market'],
    ['label-paid-share', 'Show each invoice number, its due month as the first seven characters of due_date, and its fraction paid rounded to one decimal place. Make zero-amount invoices return a NULL share.', 'invoice_id, due_month, share', 'SELECT invoice_id, SUBSTR(due_date, 1, 7), ROUND(amount_paid / NULLIF(amount, 0), 1) FROM billing_invoices'],
    ['safe-stock-proportion', 'Show item names and stock_qty divided by reorder_point to two decimal places. Keep fractional results and use NULL when reorder_point is zero.', 'name, proportion', 'SELECT name, ROUND(CAST(stock_qty AS REAL) / NULLIF(reorder_point, 0), 2) FROM inventory_items']
  ]);
  questions(6, 'exists', 1, [
    ['no-received-orders', 'Show names of suppliers who had no purchase orders received in June 2026. Check the purchase orders for each supplier.', 'name', "SELECT v.name FROM suppliers v WHERE NOT EXISTS (SELECT 1 FROM purchase_orders p WHERE p.supplier_id = v.supplier_id AND p.received_date BETWEEN '2026-06-01' AND '2026-06-30')"],
    ['has-unbilled-orders', 'Show employee names for reps who handled a shipped order with no invoice. Keep each employee once.', 'name', "SELECT e.name FROM sales_staff e WHERE EXISTS (SELECT 1 FROM sales_orders o LEFT JOIN billing_invoices i ON i.order_id = o.order_id WHERE o.rep_id = e.staff_id AND o.status = 'Shipped' AND i.invoice_id IS NULL)"],
    ['has-colleague', 'Show employee names for staff who share a manager with another employee. Keep each employee once.', 'name', 'SELECT e.name FROM sales_staff e WHERE EXISTS (SELECT 1 FROM sales_staff other WHERE other.manager_id = e.manager_id AND other.staff_id <> e.staff_id)']
  ]);
  questions(6, 'cte', 2, [
    ['derived-subtotal', 'From the order lines, calculate total quantities per order in a subquery in FROM. Show the order number and quantity for the three largest totals, largest first. Break ties by smaller order number.', 'order_id, quantity', 'SELECT order_id, quantity FROM (SELECT order_id, SUM(qty) AS quantity FROM sales_order_lines GROUP BY order_id) totals ORDER BY quantity DESC, order_id LIMIT 3', [1, 0]],
    ['derived-ledger-join', 'Use a subquery in FROM to count items by supplier. Show suppliers that holds at least four items, with supplier name then item count.', 'name, item_count', 'SELECT suppliers.name, totals.item_count FROM suppliers JOIN (SELECT supplier_id, COUNT(*) AS item_count FROM inventory_items GROUP BY supplier_id) AS totals ON suppliers.supplier_id = totals.supplier_id WHERE totals.item_count >= 4'],
    ['derived-margin-total', 'Use a subquery in FROM to calculate each item’s unit price minus unit cost. Give the sum and average of positive differences, in that column order.', 'total_difference, avg_difference', 'SELECT SUM(weight_difference), AVG(weight_difference) FROM (SELECT unit_price - unit_cost AS weight_difference FROM inventory_items) differences WHERE weight_difference > 0'],
    ['cte-two-sources', 'Use a named WITH step for each table to count orders and invoices by account number. Show account number, order count, and invoice count for customer accounts who appear in both steps.', 'account_id, sales_orders, billing_invoices', 'WITH sales AS (SELECT account_id, COUNT(*) AS n FROM sales_orders GROUP BY account_id), bills AS (SELECT account_id, COUNT(*) AS n FROM billing_invoices GROUP BY account_id) SELECT sales.account_id, sales.n, bills.n FROM sales JOIN bills ON sales.account_id = bills.account_id'],
    ['cte-max-groups', 'For each item category, find its largest stock quantities. Use those category results in a named WITH step to show just the largest and smallest of those quantities.', 'largest, smallest', 'WITH category_stock AS (SELECT category, MAX(stock_qty) AS highest FROM inventory_items GROUP BY category) SELECT MAX(highest), MIN(highest) FROM category_stock']
  ]);
  questions(7, 'running', 1, [
    ['running-following', 'Show supplier number and total ratings from that supplier through two following suppliers in increasing supplier number order. At the end, use the remaining suppliers.', 'supplier_id, rating_total', 'SELECT supplier_id, SUM(rating) OVER (ORDER BY supplier_id ROWS BETWEEN CURRENT ROW AND 2 FOLLOWING) FROM suppliers', null, { must: ['window'] }],
    ['running-over-two', 'Show employee number and the minimum monthly salary in that row and the previous employee row by increasing employee number. The first row uses just its own monthly salary.', 'staff_id, min_salary', 'SELECT staff_id, MIN(monthly_salary) OVER (ORDER BY staff_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM sales_staff', null, { must: ['window'] }],
    ['running-surrounding', 'Show item number and the mean quantity from that item and up to one item before and after it by item number within its category.', 'item_id, avg_qty', 'SELECT item_id, AVG(stock_qty) OVER (PARTITION BY category ORDER BY item_id ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) FROM inventory_items', null, { must: ['window'] }]
  ]);
  questions(8, 'insert', 0, [
    ['insert-from-vendors', 'In the practice copy, fill the existing quick_replies table with each supplier ID rated 5 and its name. Use supplier_id first and supplier_name second.', 'supplier_id, supplier_name', 'INSERT INTO quick_replies (supplier_id, supplier_name) SELECT supplier_id, name FROM suppliers WHERE rating = 5', null,
      { kind: 'dml', setup: 'CREATE TABLE quick_replies (supplier_id INTEGER PRIMARY KEY, supplier_name TEXT)', check: 'SELECT supplier_id, supplier_name FROM quick_replies ORDER BY supplier_id' }],
    ['insert-with-default', 'In the practice copy, add bay number 3 with the label Outbound Freight to the loading_bays table. Let the existing default set available to 1.', 'bay_id, label, available', "INSERT INTO loading_bays (bay_id, label) VALUES (3, 'Outbound Freight')", null,
      { kind: 'dml', setup: "CREATE TABLE loading_bays (bay_id INTEGER PRIMARY KEY, label TEXT, available INTEGER DEFAULT 1); INSERT INTO loading_bays VALUES (1, 'Inbound Freight', 0)", check: 'SELECT bay_id, label, available FROM loading_bays ORDER BY bay_id' }],
    ['insert-from-counts', 'In the practice copy, fill the existing daily_invoice_counts table with each recorded invoice date and the number of invoices issued on that date.', 'invoice_day, billing_invoices', 'INSERT INTO daily_invoice_counts (invoice_day, bills) SELECT invoice_date, COUNT(*) FROM billing_invoices GROUP BY invoice_date', null,
      { kind: 'dml', setup: 'CREATE TABLE daily_invoice_counts (invoice_day TEXT PRIMARY KEY, bills INTEGER)', check: 'SELECT invoice_day, bills FROM daily_invoice_counts ORDER BY invoice_day' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-threshold', 'In the practice copy, remove all items with less than five stock_qty.', 'item_id, stock_qty', 'DELETE FROM inventory_items WHERE stock_qty < 5', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['delete-either-group', 'In the practice copy, remove every account in the Bronze tier or with no reps assigned.', 'account_id, tier, rep_id', "DELETE FROM customer_accounts WHERE tier = 'Bronze' OR rep_id IS NULL", null,
      { kind: 'dml', check: 'SELECT account_id, tier, rep_id FROM customer_accounts ORDER BY account_id' }],
    ['delete-unlinked', 'In the practice copy, delete each item that has never been ordered.', 'item_id', 'DELETE FROM inventory_items WHERE NOT EXISTS (SELECT 1 FROM sales_order_lines l WHERE l.item_id = inventory_items.item_id)', null,
      { kind: 'dml', check: 'SELECT item_id FROM inventory_items ORDER BY item_id' }]
  ]);
  questions(8, 'create', 1, [
    ['schema-two-required', 'Create production_notes in the practice copy. Add an INTEGER primary key note_id and two required TEXT columns subject and body.', 'name, type, notnull, pk', 'CREATE TABLE production_notes (note_id INTEGER PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('production_notes') ORDER BY cid" }],
    ['schema-text-key', 'Create pallet_tags in the practice copy. Use tag as a required TEXT primary key and pallets as a required INTEGER column.', 'name, type, notnull, pk', 'CREATE TABLE pallet_tags (tag TEXT NOT NULL PRIMARY KEY, pallets INTEGER NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('pallet_tags') ORDER BY cid" }],
    ['schema-default', 'Create receiving_notes in the practice copy. Add an INTEGER primary key note_id and a required INTEGER priority column that defaults to 1.', 'name, type, notnull, pk, default_value', 'CREATE TABLE receiving_notes (note_id INTEGER PRIMARY KEY, priority INTEGER NOT NULL DEFAULT 1)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk, dflt_value FROM pragma_table_info('receiving_notes') ORDER BY cid" }],
    ['schema-customer-view', 'In the practice copy, save a view named account_reps that gives account name and assigned employee name. Keep customer accounts with no employee and name the columns account and rep.', 'account, rep', 'CREATE VIEW account_reps AS SELECT c.name AS account, e.name AS rep FROM customer_accounts c LEFT JOIN sales_staff e ON c.rep_id = e.staff_id', null,
      { kind: 'dml', family: 'view', check: 'SELECT account, rep FROM account_reps ORDER BY account' }],
    ['schema-purchase-view', 'In the practice copy, save a view named setup_ages that gives each purchase ID and days from order_date to expected_date. Name the calculation days_expected.', 'purchase_id, days_expected', 'CREATE VIEW setup_ages AS SELECT purchase_id, julianday(expected_date) - julianday(order_date) AS days_expected FROM purchase_orders', null,
      { kind: 'dml', family: 'view', check: 'SELECT purchase_id, days_expected FROM setup_ages ORDER BY purchase_id' }],
    ['schema-ranked-stock', 'In the practice copy, save a view named stock_rank that shows item name, category and quantity rank within each category. Highest quantity ranks first and ties share a rank with gaps. Name that column quantity_rank.', 'name, category, quantity_rank', 'CREATE VIEW stock_rank AS SELECT name, category, RANK() OVER (PARTITION BY category ORDER BY stock_qty DESC) AS quantity_rank FROM inventory_items', null,
      { kind: 'dml', family: 'view', check: 'SELECT name, category, quantity_rank FROM stock_rank ORDER BY name' }],
    ['schema-date-index', 'In the practice copy, create an index named ix_measure_date on invoice_date in invoices, with newest dates first.', 'name, descending', 'CREATE INDEX ix_measure_date ON billing_invoices (invoice_date DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_measure_date') WHERE \"key\" = 1 ORDER BY seqno" }],
    ['schema-lookup-by-delivery', 'In the practice copy, create an index named ix_delivery on the expected_date in purchase orders. Then include received_date as its second indexed column.', 'seqno, name', 'CREATE INDEX ix_delivery ON purchase_orders (expected_date, received_date)', null,
      { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_delivery') ORDER BY seqno" }],
    ['schema-priority-index', 'In the practice copy, create an index named ix_course_route on customer accounts. Put region first from A to Z, then put larger credit limit first.', 'name, descending', 'CREATE INDEX ix_course_route ON customer_accounts (region ASC, credit_limit DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_course_route') WHERE \"key\" = 1 ORDER BY seqno" }]
  ]);
  questions(8, 'union', 2, [
    ['union-date-sets', 'Combine order_date from orders with expected_date from purchase orders. Show every date that occurs in either table once, earliest first.', 'date', 'SELECT order_date FROM sales_orders UNION SELECT expected_date FROM purchase_orders ORDER BY 1', [0], { must: ['union'] }],
    ['union-two-counts', 'Make a two-row list with the label Account and the count of account rows, then the label Supplier and the count of supplier rows. Column order is label followed by count. Any row order is fine.', 'label, count', "SELECT 'Account', COUNT(*) FROM customer_accounts UNION ALL SELECT 'Supplier', COUNT(*) FROM suppliers", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-insert', 'In the practice copy, make two changes in one transaction. Add a supplier called Northline Logistics with ID 9, market North, a lead time of 20 days and rating 4. Then change supplier 8 to a 12-day lead time.', 'supplier_id, name, market, lead_time_days, rating', "BEGIN; INSERT INTO suppliers VALUES (9, 'Northline Logistics', 'North', 20, 4); UPDATE suppliers SET lead_time_days = 12 WHERE supplier_id = 8; COMMIT;", null,
      { kind: 'dml', check: 'SELECT * FROM suppliers ORDER BY supplier_id' }],
    ['commit-remove-and-update', "In the practice copy, keep two changes together. Remove item 48 and change item 1's stock quantities to 55.", 'item_id, stock_qty', 'BEGIN; DELETE FROM inventory_items WHERE item_id = 48; UPDATE inventory_items SET stock_qty = 55 WHERE item_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['commit-after-review', 'In the practice copy, try setting account 1 to a credit limit of 100, then cancel that change. In a new transaction, set account 2 to a credit limit of 3,500 and keep it.', 'account_id, credit_limit', 'BEGIN; UPDATE customer_accounts SET credit_limit = 100 WHERE account_id = 1; ROLLBACK; BEGIN; UPDATE customer_accounts SET credit_limit = 3500 WHERE account_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT account_id, credit_limit FROM customer_accounts ORDER BY account_id' }]
  ]);


  questions(2, 'like', 2, [
    ['like-character-gap', 'Show item names that begin with any one letter followed by ron and a space, such as Iron Mounting Bracket.', 'name', "SELECT name FROM inventory_items WHERE name LIKE '_ron %'"],
    ['like-two-spaces', 'Show supplier names that contain at least two spaces, from A to Z.', 'name', "SELECT name FROM suppliers WHERE name LIKE '% % %' ORDER BY name", [0]]
  ]);
  questions(3, 'having', 2, [
    ['having-comparison', 'Show each invoice account number and the total settled where the total settled is greater than half of the total measured for that account.', 'account_id, settled', 'SELECT account_id, SUM(amount_paid) FROM billing_invoices GROUP BY account_id HAVING SUM(amount_paid) > SUM(amount) / 2']
  ]);
  questions(4, 'self', 2, [
    ['self-matching-district', 'Show pairs of customer accounts in the same city and tier. Return the city, tier and both names, with the lower account number’s name first. Keep each pair once.', 'city, tier, first account, second account', 'SELECT a.city, a.tier, a.name, b.name FROM customer_accounts a JOIN customer_accounts b ON a.city = b.city AND a.tier = b.tier AND a.account_id < b.account_id']
  ]);
  questions(7, 'lag', 2, [
    ['lag-offset-default', 'Show supplier number, rating and the rating two rows earlier in increasing supplier number order. Show 0 when there is no earlier rating two rows back.', 'supplier_id, rating, earlier_rating', 'SELECT supplier_id, rating, LAG(rating, 2, 0) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }]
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
    // Changing just a threshold or a date does not make a new demonstration.
    const stable = sql => tokens(sql).map(t=>/^['0-9]/.test(t) ? '?' : t);
    const code = stable(task.sql);
    while (code.at(-1) === ';') code.pop();
    const key = JSON.stringify([code, task.check ? stable(task.check) : null, task.setup ? stable(task.setup) : null, task.order || [], task.must || []]);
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
  const authored = course.forms.map(task => {
    const question = annotate(task);
    const targetConceptIds = question.concepts.filter(id => byId.get(id).circle<=task.r);
    const prerequisites = [...new Set(targetConceptIds.flatMap(id=>byId.get(id).prerequisites))];
    const kw = [...new Set(targetConceptIds.flatMap(id=>byId.get(id).commands))];
    return {...question, targetConceptIds, prerequisites, kw};
  });
  // Preserve exact lookups of old business IDs for interrupted activities.
  // New selection uses the shared snapshot and keeps withheld cases separate.
  const identities = new Map(authored.map(t=>[t.id,t]));
  function businessById(id) {
    if (identities.has(id)) return identities.get(id);
    const previous = catalog.find(t=>t.id===id);
    return previous ? annotate(bank.attach(protectViewCheck(previous))) : null;
  }
  function pool(circle, specialistId = null, transfer = false) {
    const level = specialistId==='intro' ? 0 : circle;
    return authored.filter(t => t.transfer===transfer && t.r===level && (!specialistId || t.specialist === specialistId));
  }
  function business(circle, seed=1, options={}) {
    return next(options.state || fresh(), {...options,circle,seed,exactCircle:true});
  }
  function next(state, { circle, specialist = null, seed = 1, family = null, concept = null, introducedOnly = false, beginnerCreature = false, exactCircle = false, presented = [], credited = [], projectionForm: requestedProjection = null, priorityConcepts = [], transfer = false, length = null } = {}) {
    // One in four creature questions asks for every column; both forms name a single table.
    const projection = Number(seed)%4===0 ? 'whole' : 'field';
    const matches = t => (!requestedProjection || requestedProjection===projectionForm(t.sql)) &&
      (!beginnerCreature || t.variant===projection) && (!family || t.family===family) &&
      (!concept || t.concepts.includes(concept)) && (!introducedOnly || !missing(state,t.concepts).length) &&
      (!length || t.length===length);
    let tasks = pool(beginnerCreature ? 0 : circle, specialist, transfer).filter(matches);
    if (!tasks.length && !exactCircle && !specialist && circle===1) tasks = pool(0,null,transfer).filter(matches);
    if (!tasks.length) return null;
    // A previously credited answer may still be ineligible for mastery.
    const eligible = tasks.filter(t=>!credited.includes(t.fingerprint));
    if (eligible.length) tasks = eligible;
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

  // Offers are session-local. Looking at a question is neither an attempt nor evidence.
  const practiceOffers = new WeakMap();
  function practice(world, state, options) {
    const { circle, concept } = options;
    const offered = practiceOffers.get(world) || [];
    const credited = world.sqlMastery?.circles?.[circle]?.recentFingerprints || [];
    // Prefer the teacher who teaches this topic. A HAVING question may also
    // contain grouping and an aggregate, but is a poor first drill for either.
    const teacher = !options.specialist && concept && specialists(circle).find(s=>s.concepts.includes(concept));
    const choose = specialist => next(state, {...options, specialist, presented:offered, credited});
    let task = choose(options.specialist || teacher?.id);
    if (teacher && (!task || credited.includes(task.fingerprint) || offered.at(-1)===task.sql))
      task = choose(null) || task;
    if (task) {
      offered.push(task.sql);
      if (offered.length>48) offered.shift();
      practiceOffers.set(world,offered);
    }
    return task;
  }

  return { CONCEPTS, FAMILIES, company, business, businessById, practice, projectionForm, specialists, regionConcepts, fresh, normalize, introduce, conceptsFor, annotate, record, ready, missing, pool, next };
})();
if (typeof module !== 'undefined') module.exports = Learning;
