/* ===== LEARNING: SQL lessons, deliberate practice and world-owned evidence ===== */
const Learning = (() => {
  const drills = typeof LearningDrills === 'undefined' ? require('./learning_drills.js') : LearningDrills;
  const bank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  const course = typeof NorthlineCourse === 'undefined' ? require('./learning/northline_course.js') : NorthlineCourse;
  // The introductory four-row teaching view also drives Build one together.
  const examples = {
    select: {
      question:'List every order number in the orders table.',
      code:'SELECT order_id FROM orders;',
      body:'SELECT chooses a column. FROM names the table. All four orders appear in the result. Without a sorting rule, the rows can appear in any order.',
      change:['Add the order total','order_id','order_id, order_total'],
      tables:['orders'],
      practiceSetup:"CREATE TABLE orders(order_id INTEGER UNIQUE, customer_id INTEGER, order_total INTEGER, order_date TEXT); INSERT INTO orders VALUES (101,8,125,'2026-02-08'), (104,9,850,'2026-02-04'), (102,8,320,'2026-02-13'), (103,7,75,'2026-02-10');"
    }
  };
  function demo(id, names, question, code, body, change, inspect) {
    const tables = names.split('|');
    const staging = "CREATE TABLE review(id INTEGER PRIMARY KEY, doc TEXT NOT NULL, units INTEGER NOT NULL, status TEXT NOT NULL); INSERT INTO review VALUES (1,'A',3,'new'), (2,'A',1,'closed'), (3,'B',5,'new');";
    const practiceSetup = tables[0]==='review' ? staging : course.company.setup(tables,{sample:true});
    examples[id]={question,code,body,change,inspect,tables,practiceSetup};
  }
  demo('filter','Item','Which items are blocked?',
    'SELECT [No.], Description\nFROM Item\nWHERE Blocked = 1',
    'Each row is one catalog item. Blocked stores 1 for yes and 0 for no. WHERE keeps rows that pass the test.',
    ['Find unblocked items','Blocked = 1','Blocked = 0']);
  demo('null','Vendor Ledger Entry','Which entries lack a due date?',
    'SELECT [Entry No.], [Document Type] FROM [Vendor Ledger Entry] WHERE [Due Date] IS NULL',
    'NULL means there is no value. Test it with IS NULL. The brackets keep spaces and punctuation inside a single name.',
    ['Keep dated entries','IS NULL','IS NOT NULL']);
  demo('boolean','Item','Which active items cost more than $100?',
    'SELECT Description FROM Item WHERE Blocked=0 AND [Unit Cost]>100',
    'AND needs both tests to pass. OR accepts either one. Use parentheses to control which tests belong together.',
    ['Accept either condition',' AND ',' OR ']);
  demo('sort','Item','Which items have the lowest list prices?',
    'SELECT [No.], [Unit Price] FROM Item ORDER BY [Unit Price], [No.]',
    'The default order is ascending. Each item number breaks a price tie without moving the price away from its item.',
    ['Highest first','BY [Unit Price]','BY [Unit Price] DESC']);
  demo('limit','Customer','Which three customers have the highest credit limits?',
    'SELECT [No.], Name FROM Customer ORDER BY [Credit Limit (LCY)] DESC, [No.] LIMIT 3',
    'Sort before taking three. The customer number settles any tie at the cutoff. LCY means local currency, US dollars here.',
    ['Show five customers','LIMIT 3','LIMIT 5']);
  demo('in','Vendor','Which vendors are in Seattle or Portland?',
    "SELECT Name FROM Vendor WHERE City IN ('Seattle','Portland')",
    'IN checks a list of possible values. Quotation marks identify text values.',
    ['Include Boise',"'Portland'","'Portland','Boise'"]);
  demo('between','Item','Which items cost between $35 and $55, inclusive?',
    'SELECT Description, [Unit Cost] FROM Item WHERE [Unit Cost] BETWEEN 35 AND 55',
    'BETWEEN includes both endpoints. Look for items at exactly $35 and $55.',
    ['Raise the minimum to $36','35 AND','36 AND']);
  demo('like','Vendor','Which vendor names begin with C?',
    "SELECT Name FROM Vendor WHERE Name LIKE 'C%'",
    'The percent sign stands for any number of characters. An underscore stands for one character.',
    ['Find C anywhere',"'C%'","'%C%'"]);
  demo('distinct','Customer','Which cities have customer accounts?',
    'SELECT DISTINCT City FROM Customer',
    'DISTINCT compares the complete set of output columns. Adding the account number makes same-city accounts distinct again.',
    ['Add account numbers','DISTINCT City','DISTINCT City, [No.]']);
  demo('text','Item','What are the first four characters of each item description?',
    'SELECT [No.], SUBSTR(Description,1,4) FROM Item',
    'SUBSTR starts at position one and takes four characters. UPPER and LOWER change the display case.',
    ['Show uppercase letters','SUBSTR(Description,1,4)','UPPER(SUBSTR(Description,1,4))']);
  demo('arithmetic','Item','What is the difference between list price and unit cost for each item?',
    'SELECT [No.], [Unit Price] - [Unit Cost] FROM Item',
    'Each row uses its own price and cost. Parentheses make the subtraction happen before scaling the difference.',
    ['Check ten units','[Unit Price] - [Unit Cost]','([Unit Price] - [Unit Cost])*10']);
  demo('alias','Sales Line','What is the value of the outstanding quantity on each sales line at its unit price?',
    'SELECT [Document No.], [Line No.], [Outstanding Quantity]*[Unit Price] AS remaining FROM [Sales Line]',
    'AS names a result column. This order has yet to be invoiced. Its remaining amount belongs in the order book.',
    ['Specify the currency','AS remaining','AS remaining_usd']);
  demo('date','Purchase Header','When is each purchase order due to arrive, by year and month?',
    "SELECT [No.], strftime('%Y-%m',[Expected Receipt Date]) FROM [Purchase Header]",
    'SQLite extracts the year and month from an ISO date. These orders cross the year boundary.',
    ['Compare order months','Expected Receipt Date','Order Date']);
  demo('agg','Item','How many different items are listed?',
    'SELECT COUNT(*) FROM Item',
    'COUNT(*) counts rows. Other aggregate functions can return the smallest, largest, total or average value.',
    ['Find the largest price','COUNT(*)','MAX([Unit Price])']);
  demo('group','Customer','How many customer accounts are in each city?',
    'SELECT City, COUNT(*) FROM Customer GROUP BY City',
    'Each result row now stands for a city. Compare the count to the rows in the source.',
    ['Compare combined credit limits','COUNT(*)','SUM([Credit Limit (LCY)])']);
  demo('having','Sales Invoice Line','Which invoices have more than one line?',
    'SELECT [Document No.], COUNT(*) FROM [Sales Invoice Line] GROUP BY [Document No.] HAVING COUNT(*)>1',
    'WHERE filters individual lines. HAVING tests the groups after counting.',
    ['Require at least three lines','>1','>2']);
  demo('case','Item','Which items need a price review because their unit price is at least $150?',
    "SELECT Description, CASE WHEN [Unit Price]>=150 THEN 'Review' ELSE 'Standard' END FROM Item",
    'CASE takes the first true branch. ELSE covers every remaining row.',
    ['Raise the threshold','>=150','>=200']);
  demo('safe-math','Sales Line','How many units are outstanding per unit shipped?',
    'SELECT [Document No.], 1.0*[Outstanding Quantity]/NULLIF([Quantity Shipped],0) FROM [Sales Line]',
    'NULLIF changes a zero divisor to NULL. These orders have no shipments yet. Multiplying by 1.0 preserves fractions in SQLite.',
    ['Compare against total units','[Quantity Shipped]','Quantity']);
  demo('rounding','Item','What is the average item price by vendor?',
    'SELECT [Vendor No.], ROUND(AVG([Unit Price]),2) FROM Item GROUP BY [Vendor No.]',
    'Round after averaging to avoid changing the underlying values before calculation.',
    ['Show whole dollars',',2)',',0)']);
  demo('relation-alias','Item','How can we make a table name shorter?',
    'SELECT i.[No.], i.Description FROM Item AS i',
    'The alias i names the table in this statement. A period outside brackets connects the alias to a field.',
    ['Show the vendor too','i.Description','i.Description, i.[Vendor No.]']);
  demo('join','Item|Vendor','Who supplies each product?',
    'SELECT i.Description, v.Name FROM Item i JOIN Vendor v ON i.[Vendor No.]=v.[No.]',
    'Match the item’s vendor number to the vendor key. One vendor can supply several items. Joining on a descriptive label could pair unrelated rows.',
    ['Add the supplier city','v.Name','v.Name, v.City']);
  demo('outer','Item|Sales Line','How many sales order lines list each item, including items with no orders?',
    'SELECT i.[No.], COUNT(l.[Line No.]) FROM Item i LEFT JOIN [Sales Line] l ON i.[No.]=l.[No.] GROUP BY i.[No.]',
    'LEFT JOIN keeps every item. Count a field from the matching lines so an unmatched item gets zero.',
    ['Omit unmatched items','LEFT JOIN','JOIN']);
  demo('self','Item','Which pairs of products share a vendor?',
    'SELECT a.[No.], b.[No.] FROM Item a JOIN Item b ON a.[Vendor No.]=b.[Vendor No.] AND a.[No.]<b.[No.]',
    'The aliases give one table two roles. Using less than gives each pair once. Compare the row count after allowing reversed pairs.',
    ['Include reversed pairs','<b.[No.]','<>b.[No.]']);
  demo('sub','Item','Which items cost more than the average unit price?',
    'SELECT Description FROM Item WHERE [Unit Price]>(SELECT AVG([Unit Price]) FROM Item)',
    'The inner query produces one value. The outer query compares each price with that value.',
    ['Find below-average prices','>(', '<(']);
  demo('exists','Customer|Sales Header','Which customers have at least one sales order?',
    'SELECT c.Name FROM Customer c WHERE EXISTS (SELECT 1 FROM [Sales Header] h WHERE h.[Sell-to Customer No.]=c.[No.])',
    'EXISTS tests whether at least one related row qualifies. A customer with several orders still appears once.',
    ['Find customers without orders','WHERE EXISTS','WHERE NOT EXISTS']);
  demo('derived','Sales Invoice Line','What is the average invoice total?',
    'SELECT AVG(total) FROM (SELECT [Document No.], SUM(Amount) AS total FROM [Sales Invoice Line] GROUP BY [Document No.]) t',
    'Produce one total per invoice before averaging. Otherwise a three-line invoice influences the average more than a one-line invoice.',
    ['Find the largest invoice','AVG(total)','MAX(total)']);
  demo('correlated','Item','Which items have the highest unit price for each vendor, including ties?',
    'SELECT i.Description FROM Item i WHERE i.[Unit Price]=(SELECT MAX(x.[Unit Price]) FROM Item x WHERE x.[Vendor No.]=i.[Vendor No.])',
    'The inner query refers to the vendor of the outer item. Two items can tie for the maximum.',
    ['Find each minimum','MAX(','MIN(']);
  demo('cte','Sales Invoice Line','Which invoices exceed $500?',
    'WITH invoices AS (SELECT [Document No.], SUM(Amount) AS total FROM [Sales Invoice Line] GROUP BY [Document No.]) SELECT * FROM invoices WHERE total>500',
    'WITH names the first report for the rest of this statement. The second step reads one row per invoice.',
    ['Raise the threshold','>500','>1000']);
  demo('union','Customer|Vendor','Which cities have customers or vendors?',
    'SELECT City FROM Customer UNION SELECT City FROM Vendor',
    'Both queries supply a city. UNION keeps distinct cities. UNION ALL preserves repeated observations, which matters when adding sales.',
    ['Keep every occurrence',' UNION ',' UNION ALL ']);
  demo('coalesce','Vendor Ledger Entry','How can we flag missing due dates in the vendor ledger?',
    "SELECT [Entry No.], COALESCE([Due Date],'Check document type') FROM [Vendor Ledger Entry]",
    'COALESCE displays the first available value. A payment may have no due date. Keep that distinction in the underlying data.',
    ['Show the document type',"'Check document type'",'[Document Type]']);
  demo('window','Item','How does each price compare with the catalog average?',
    'SELECT Description, [Unit Price], AVG([Unit Price]) OVER () FROM Item',
    'OVER keeps each product row while calculating an average across the whole result.',
    ['Compare with the maximum','AVG(','MAX(']);
  demo('partition','Item','How can we show the vendor’s average unit price beside each item?',
    'SELECT [Vendor No.], Description, AVG([Unit Price]) OVER (PARTITION BY [Vendor No.]) FROM Item',
    'The partition restarts at each vendor. Count the products in each partition without losing their descriptions.',
    ['Count products instead','AVG([Unit Price])','COUNT(*)']);
  demo('rank','Item','How do prices rank across the catalog?',
    'SELECT Description, [Unit Price], RANK() OVER (ORDER BY [Unit Price] DESC) FROM Item ORDER BY [Unit Price] DESC, [No.]',
    'Equal prices share a rank. RANK leaves gaps after ties. The final sort breaks display ties without changing the ranks.',
    ['Remove rank gaps','RANK()','DENSE_RANK()']);
  demo('lag','Sales Invoice Line','How many units appeared on the previous line of the same invoice?',
    'SELECT [Document No.], [Line No.], Quantity, LAG(Quantity) OVER (PARTITION BY [Document No.] ORDER BY [Line No.]) FROM [Sales Invoice Line]',
    'LAG looks back one observation. The first line of each document has no predecessor and returns NULL.',
    ['Look at the next line','LAG(','LEAD(']);
  demo('frame','Sales Invoice Line','What is the running total after each line of an invoice?',
    'SELECT [Document No.], [Line No.], SUM(Amount) OVER (PARTITION BY [Document No.] ORDER BY [Line No.] ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM [Sales Invoice Line]',
    'The frame starts at the first line and ends at the current line. Check the third line after restricting the frame.',
    ['Sum the last two lines','UNBOUNDED PRECEDING','1 PRECEDING']);
  demo('create','review','How should a reporting team store comments?',
    'CREATE TABLE notes(id INTEGER PRIMARY KEY, comment TEXT)',
    'A table definition names fields, storage types and a key. Inspect the definition in this disposable copy.',
    ['Require the comment','comment TEXT','comment TEXT NOT NULL'],"SELECT name,type,[notnull],pk FROM pragma_table_info('notes')");
  demo('constraints','review','How can we prevent duplicate document assignments?',
    'CREATE TABLE assignments(id INTEGER PRIMARY KEY, doc TEXT NOT NULL UNIQUE)',
    'NOT NULL requires a value and UNIQUE rejects a second row for the same document. SQLite creates an index for this unique key.',
    ['Allow repeat assignments',' UNIQUE',''],"SELECT COUNT(*) AS unique_indexes FROM pragma_index_list('assignments') WHERE [unique]=1");
  demo('insert','review','How do we add a review?',
    "INSERT INTO review(id,doc,units,status) VALUES (4,'C',3,'new')",
    'The value order must match the named columns. Verify that the other reviews stay unchanged.',
    ['Add two reviews',"(4,'C',3,'new')","(4,'C',3,'new'), (5,'C',1,'new')"],'SELECT * FROM review');
  demo('delete','review','How do we delete all closed reviews?',
    "DELETE FROM review WHERE status='closed'",
    'Preview the matching rows first. The status check limits this cleanup to completed reviews in the staging copy.',
    ['Restrict to document B',"status='closed'","status='closed' AND doc='B'"],'SELECT * FROM review');
  demo('update','review','How do we close review 1?',
    "UPDATE review SET status='closed' WHERE id=1",
    'Preview using the same WHERE clause. Check that the intended ID changed and that the other reviews kept their values.',
    ['Close review 3 instead','id=1','id=3'],'SELECT * FROM review');
  demo('transaction','review','How do we rehearse a quantity correction?',
    'BEGIN; UPDATE review SET units=7 WHERE id=3; SELECT units FROM review WHERE id=3; ROLLBACK;',
    'Inside the transaction the revised value is seven. Rolling back restores five. Committing keeps the change only in this practice copy.',
    ['Commit in the copy','ROLLBACK','COMMIT'],'SELECT units FROM review WHERE id=3');
  demo('view','review','How do we create a view of pending reviews?',
    "CREATE VIEW pending AS SELECT id,doc FROM review WHERE status='new';",
    'A view runs its query against current data. Change a status after creating the view and watch one review disappear.',
    ['Close review 1 afterwards',";","; UPDATE review SET status='closed' WHERE id=1;"],'SELECT * FROM pending');
  demo('index','review','How can we look up reviews by document?',
    'CREATE INDEX lookup ON review(doc)',
    'An index provides an access path and adds work on writes. Leading keys matter. A small teaching sample cannot establish a speed gain.',
    ['Add status as a second key','(doc)','(doc,status)'],"SELECT name FROM pragma_index_info('lookup') ORDER BY seqno");

  // Read-only teaching copy. The editor, practice forms and evidence keep their own contracts.
  const notes = Object.create(null);
  function explain(id, goal, syntax, predict, answer, next, difference) {
    notes[id] = { goal, syntax, predict, answer, next, difference };
  }
  explain('select',
    "Show the order number for each order.",
    "Each row is one order. SELECT names the column to show. FROM names the table. The semicolon ends the statement.",
    "Will the result show the order totals too?",
    "Only order_id appears. There are four orders, so you get four rows.",
    "Show each order number followed by its total.",
    "A comma separates column names. The columns appear in the order you list them. Order 104 now has 850 beside it.");
  explain('filter',
    "List the number and description of each blocked item.",
    "Each row is one item. In Blocked, 1 means blocked and 0 means unblocked. After FROM Item, write WHERE Blocked = 1 to keep only blocked items.",
    "Will you see a Blocked column in the result?",
    "No. WHERE checks Blocked. SELECT shows the item number and description.",
    "List the number and description of each unblocked item.",
    "Changing 1 to 0 picks the 17 unblocked items. The two columns stay the same.");
  explain('null',
    "Find vendor entries with no due date.",
    "NULL means a value is missing. Write IS NULL after the column name to find rows with no value there.",
    "Would a recorded date pass this test?",
    "Only entries without a due date qualify. Comparing a value to NULL with = cannot find these entries.",
    "Find vendor entries with a recorded due date.",
    "IS NOT NULL reverses the test. Each entry now has a due date, even though the report only shows its number and document type.");
  explain('boolean',
    "List unblocked items with a unit cost above $100.",
    "Put AND between two tests to require both. Here 0 means unblocked and > means greater than.",
    "Would an unblocked item costing $100 qualify?",
    "No. The item passes the first test, but its cost must exceed $100 to pass the second.",
    "List items that are unblocked or cost more than $100.",
    "With OR, either test is enough. An unblocked item qualifies at any cost, and a costly item qualifies even when blocked.");
  explain('sort',
    "List item numbers and prices, lowest price first.",
    "Write ORDER BY after the table name. SQL sorts from low to high unless you add DESC. A second column after a comma settles ties.",
    "If two items cost the same, which comes first?",
    "The lower item number comes first. Sorting moves each number and price together.",
    "Show the highest prices first.",
    "DESC reverses the price order. The item numbers still run from low to high within a tie.");
  explain('limit',
    "Find the three customers with the highest credit limits.",
    "Sort by credit limit in descending order. Put LIMIT 3 at the end to keep the first three rows. LCY means local currency.",
    "What decides who gets the last spot in a tie?",
    "The lower customer number wins the tie. Without ORDER BY, LIMIT alone cannot tell you who has the most credit.",
    "Find the five customers with the highest credit limits.",
    "LIMIT 5 keeps two more customers. The first three stay in place because the sorting rule stayed the same.");
  explain('in',
    "List vendors in Seattle or Portland.",
    "After the column name, write IN and a list in parentheses. Put single quotes around each text value and commas between values.",
    "Does a vendor need an address in both cities?",
    "No. A match with any one value in the list is enough.",
    "Include vendors in Boise.",
    "A third value inside the parentheses adds Boise to the choices. Each vendor still contributes at most one row.");
  explain('between',
    "Show items with unit costs from $35 through $55.",
    "Write BETWEEN followed by the lower value, AND and the upper value. The range includes both ends.",
    "Does an item costing exactly $35 qualify?",
    "Yes. The test includes $35, $55 and every cost between them.",
    "Raise the minimum unit cost to $36.",
    "The new range starts at $36. Costs below $36 drop out, including $35.");
  explain('like',
    "Find vendors whose names start with C.",
    "LIKE compares text with a pattern in single quotes. A percent sign matches any number of characters, even none.",
    "Can the C come after another letter in this pattern?",
    "The C comes first in 'C%'. The rest of the name can be any length.",
    "Find vendor names containing C anywhere.",
    "The extra % lets C appear anywhere. Here SQLite also matches a lowercase c, as in Pinecrest Displays.");
  explain('distinct',
    "List each customer city once.",
    "Nine customer accounts are in Seattle. Write DISTINCT immediately after SELECT to keep one copy of each different result row.",
    "How many times will Seattle appear?",
    "Once. All nine accounts give the same result when you show only City.",
    "Show the city and account number together.",
    "Each account number differs. The nine Seattle rows now differ too, so DISTINCT keeps all nine.");
  explain('text',
    "Show the first four characters of each item description.",
    "Write SUBSTR followed by three values in parentheses. Give the text, the starting position and the number of characters. Position 1 is the first character.",
    "What does the 4 control?",
    "It sets the length of the extract. Each item number stays beside its shortened description.",
    "Show those four characters in uppercase.",
    "UPPER surrounds the whole SUBSTR expression. It changes the letters in the result and leaves the stored description alone.");
  explain('arithmetic',
    "Find the difference between unit price and unit cost for each item.",
    "Put the minus sign between the two column names after SELECT. SQL subtracts the cost from the price on the same row.",
    "Will all items share one answer?",
    "Each item gets its own difference. There is still one row per item.",
    "Find the difference for ten units of each item.",
    "Parentheses make SQL subtract first. The * outside multiplies the whole difference by ten.");
  explain('alias',
    "Show the value of the quantity still due on each sales line.",
    "Multiply outstanding quantity by unit price. Write AS and a name after that calculation to label the result column.",
    "Which heading will appear above the calculated value?",
    "The heading is remaining. The document and line numbers identify the sales line.",
    "Label the amount in US dollars.",
    "The heading changes to remaining_usd. Renaming the column leaves every amount unchanged.");
  explain('date',
    "Show the expected receipt month for each purchase order.",
    "In SQLite, strftime takes a format and a date. In '%Y-%m', %Y gives the four-digit year and %m gives the month.",
    "Could two Januarys in different years look the same here?",
    "No. The year comes first, so each January has a different label.",
    "Show the month each order was placed.",
    "The format stays the same. The date now comes from Order Date, which can be earlier than the expected receipt month.");
  explain('agg',
    "Count the items in the catalog.",
    "COUNT(*) counts rows. Write it after SELECT. Here each row represents one catalog item.",
    "Will the result have a row for every item?",
    "One number answers the question. There are 18 items in this copy.",
    "Find the highest unit price.",
    "MAX takes the column to compare inside parentheses. The highest price is $363.");
  explain('group',
    "Count the customer accounts in each city.",
    "Write GROUP BY City after the table name. That puts accounts in the same city together. COUNT(*) counts the rows in each group.",
    "Austin has eight accounts. How many result rows will they produce?",
    "One row shows Austin beside 8. Each other city also has its own count.",
    "Add up the credit limits in each city.",
    "SUM adds the amounts in its column. Austin still has one row. It now shows a combined credit limit of 123000.");
  explain('having',
    "Find invoices with more than one line.",
    "Group the lines by document number. Write HAVING after GROUP BY to test the count for each invoice.",
    "Will an invoice with exactly two lines qualify?",
    "Yes. HAVING keeps the whole group when its count exceeds one. WHERE would test individual lines before counting.",
    "Keep only invoices with at least three lines.",
    "COUNT(*) > 2 drops the two-line invoices. A three-line invoice still qualifies.");
  explain('case',
    "Label each item for price review if its unit price is at least $150.",
    "Start with CASE. Put a test after WHEN and the label to use after THEN. ELSE gives the other label. Finish with END.",
    "What label would an item priced at exactly $150 receive?",
    "It would get Review because >= includes the stated price. Every item still appears.",
    "Raise the review price to $200.",
    "Prices from $150 up to but excluding $200 now get Standard. The number of items stays the same.");
  explain('safe-math',
    "Find how many units are outstanding per unit shipped.",
    "Divide outstanding units by shipped units with /. NULLIF turns a zero divisor into NULL. Multiplying by 1.0 first lets SQLite keep fractions.",
    "What can you report if no units have shipped?",
    "The ratio is undefined, so you see NULL. Zero would suggest there are no outstanding units.",
    "Find the fraction of ordered units still outstanding.",
    "The divisor is now the quantity ordered. A line with all its units outstanding has a fraction of 1.");
  explain('rounding',
    "Show each vendor’s average item price to two decimal places.",
    "AVG finds the mean price in each group. Wrap it in ROUND and put the number of decimal places after the comma.",
    "Which happens first, averaging or rounding?",
    "SQL calculates the average before it rounds. Vendor V0001 has an average of about 123.67.",
    "Round each average to the nearest dollar.",
    "Changing 2 to 0 removes the fractional dollars. The same average rounds to 124.");
  explain('relation-alias',
    "Show the item number and description for each product.",
    "Write AS i after Item to give the table a short name. In i.Description, the period separates the table name from its column.",
    "Does the period inside [No.] do the same thing?",
    "No. The period in [No.] belongs to the column name. The period after i tells SQL where to find that column.",
    "Include the vendor number for each item.",
    "The column i.[Vendor No.] comes from Item too. You can read the number without opening the vendor table.");
  explain('join',
    "Show the supplier’s name beside each item description.",
    "Item i and Vendor v give the tables short names. JOIN connects them. ON pairs each item’s [Vendor No.] with the vendor’s [No.].",
    "The monitor arm and acoustic divider both list V0001. Which supplier will you see beside each?",
    "Look up V0001 in Vendor. Summit Components appears beside both items because each match gives one row.",
    "Include the supplier’s city.",
    "Adding v.City shows another fact from each matching vendor. The same items still match.");
  explain('outer',
    "Count the sales lines for each item, including items with no sales.",
    "Start with Item. LEFT JOIN keeps each item even when ON finds no sales line. Count the line numbers with COUNT(l.[Line No.]).",
    "What count should an item with no match get?",
    "Zero. COUNT ignores the missing line number. COUNT(*) would count the row that LEFT JOIN kept.",
    "Leave out items without sales lines.",
    "JOIN keeps only matching pairs. The two items that had a count of zero disappear.");
  explain('self',
    "List each pair of different items from the same vendor once.",
    "Give Item two names, a and b. Match their vendor numbers. Use < between the item numbers to keep the smaller number first.",
    "Can an item pair with itself?",
    "No. An item number cannot be smaller than itself. That same rule also excludes reversed pairs.",
    "Show both orders of each pair.",
    "The symbol <> means different. It still excludes an item paired with itself, but each pair now appears twice.");
  explain('sub',
    "List the items priced above the catalog average.",
    "The SELECT inside parentheses is a subquery. AVG returns one number, about 129.72. The outer WHERE compares each unit price with that number.",
    "Which qualifies, the $91 monitor arm or the $173 acoustic divider?",
    "Of these two items, only the divider costs more than the average. The outer SELECT shows its description.",
    "List items priced below the average.",
    "Changing > to < keeps the same average. The $91 monitor arm now qualifies.");
  explain('exists',
    "List customers who have placed an order.",
    "Write EXISTS before a query in parentheses. Match the order’s customer number to the current account. SELECT 1 is enough because only the presence of a row matters.",
    "Will five orders give one customer five rows?",
    "No. EXISTS asks whether any match exists. Each qualifying account contributes one row.",
    "List customers with no orders.",
    "NOT EXISTS keeps an account only when the inner query finds no matching order.");
  explain('derived',
    "Find the average invoice total.",
    "Write a query in parentheses after FROM. Inside it, sum the lines for each invoice and name that sum total. The outer query reads those totals as a table called t.",
    "Does a three-line invoice count three times in the average?",
    "No. Grouping first gives each invoice one total and the same weight in the average.",
    "Find the largest invoice total.",
    "MAX picks the largest of the same invoice totals. The inner query stays unchanged.");
  explain('correlated',
    "Find each vendor’s most expensive items, including ties.",
    "Inside the subquery, x refers to items being compared. The i outside it identifies the current item. Matching their vendor numbers makes the maximum specific to that vendor.",
    "What if two items share the highest price for a vendor?",
    "Both match the same maximum. This copy has seven qualifying items from six vendors.",
    "Find the least expensive items for each vendor.",
    "MIN changes the comparison price for each vendor. The rule for ties stays the same.");
  explain('cte',
    "Find invoices totaling more than $500.",
    "Start with WITH, a name and AS. Put the query that adds each invoice’s lines in parentheses. The next SELECT can use invoices as a table.",
    "Does the $500 test apply to each line or to the invoice total?",
    "It applies to the total. For example, invoice SI0001 qualifies with a total of $748.",
    "Find invoices totaling more than $1,000.",
    "The named query still adds the same lines. The higher threshold now excludes SI0001.");
  explain('union',
    "List every city with a customer or vendor account once.",
    "Put UNION between two SELECT statements. Their columns line up by position, so both queries need the same number of columns.",
    "How often will a city appear if both tables contain it?",
    "Once. UNION removes repeated result rows, including repeats that came from just one table.",
    "Show one city entry per account.",
    "UNION ALL keeps repeats. Now 50 customer rows and 6 vendor rows produce 56 entries.");
  explain('coalesce',
    "Flag vendor entries with a missing due date.",
    "Put the preferred value first in COALESCE. Follow it with a comma and the text to display if that value is NULL.",
    "What happens to a due date that is already present?",
    "It stays visible. COALESCE uses the first value that is not NULL.",
    "Use the document type when the date is missing.",
    "Replacing the quoted message with [Document Type] reads the fallback from each entry.");
  explain('window',
    "Show each item’s price beside the average for all items.",
    "Put OVER () after AVG to calculate across all the rows while keeping a separate row for each item.",
    "Will the average change from one item to the next?",
    "No. Each item appears beside the same average of about $129.72. Without OVER, a single average would summarize the catalog.",
    "Compare each price with the highest price.",
    "MAX reads the same set of items. Each row now shows the highest price, $363, beside its own price.");
  explain('partition',
    "Show each item beside its vendor’s average price.",
    "Inside OVER, write PARTITION BY and the vendor number column. Each average now uses only items from the same vendor.",
    "How many items contribute to the average for V0001?",
    "The three items supplied by V0001 share one average. Each keeps its own row.",
    "Show how many items each vendor supplies.",
    "COUNT(*) uses the same vendor groups. Every item now shows the size of its group.");
  explain('rank',
    "Rank items from highest price to lowest.",
    "Put ORDER BY inside OVER to tell RANK how to assign positions. The final ORDER BY controls how the report displays tied items.",
    "The $363 item ranks first. Two items tie at $231. What rank does the $182 air filter get?",
    "Fourth. Both $231 items rank second, but together they take two places. The next item ranks fourth.",
    "Keep consecutive rank numbers after a tie.",
    "DENSE_RANK counts different prices. The air filter now ranks third because only two prices are higher.");
  explain('lag',
    "Show the previous line’s quantity beside each invoice line.",
    "LAG reads the preceding row in the order inside OVER. PARTITION BY starts over at each invoice, and ORDER BY sets the line sequence.",
    "What appears on the first line of a new invoice?",
    "NULL. There is no preceding line on that invoice. The last line of the previous invoice does not carry over.",
    "Show the next line’s quantity.",
    "LEAD looks ahead instead. Now the last line of each invoice has no neighbor to show.");
  explain('frame',
    "Show the running amount after each line of an invoice.",
    "Inside OVER, ROWS BETWEEN sets the first and last rows to add. UNBOUNDED PRECEDING starts at the first line. CURRENT ROW ends at this line.",
    "Which lines contribute to the third total?",
    "Lines one through three. The sum starts over with the next invoice.",
    "Add just the current and preceding lines.",
    "1 PRECEDING starts one row back. The third total now adds only the second and third lines.");
  explain('create',
    "Create a practice table for numbered comments.",
    "After CREATE TABLE, give the table a name. Inside parentheses, list each column and its type. INTEGER holds whole numbers and TEXT holds words.",
    "Which column identifies a note?",
    "PRIMARY KEY identifies each note by id. The check lists the columns in the new table. A 1 under pk marks the key.",
    "Require a comment on every note.",
    "NOT NULL rules out a missing comment. In the check, notnull changes to 1 for comment.");
  explain('constraints',
    "Allow only one assignment per document.",
    "Put UNIQUE after the column definition to reject repeated values. NOT NULL also requires a document number.",
    "Could two different IDs refer to the same document?",
    "No. The table has a separate uniqueness rule on doc. The check counts one unique index for that rule.",
    "Allow more than one assignment per document.",
    "Removing UNIQUE drops that index. Each assignment still needs a distinct id and a document number.");
  explain('insert',
    "Add a review for three units on document C.",
    "After INSERT INTO, name the table and list the columns in parentheses. Supply the values in the same order. Single quotes mark text.",
    "Which column receives the number 3?",
    "The third value goes to units, the third column in the list. The new review has id 4.",
    "Add a second review for document C.",
    "A comma separates the two sets of values. Rows 4 and 5 share a document but have different IDs.");
  explain('delete',
    "Remove closed reviews from the practice copy.",
    "Write DELETE FROM and the table name. Use WHERE to specify the rows to remove. Leaving out WHERE removes every row.",
    "Which review will disappear?",
    "Only review 2 has status 'closed'. Reviews 1 and 3 remain in the copy.",
    "Remove only closed reviews for document B.",
    "Adding AND requires both conditions. Document B has no closed reviews, so all three rows remain.");
  explain('update',
    "Mark review 1 as closed in the practice copy.",
    "UPDATE names the table. SET gives a column its new value. WHERE limits the change to the selected rows.",
    "Will any units change?",
    "No. SET changes only status. Review 1 now shows closed, with the same document and quantity.",
    "Close review 3 instead.",
    "The example starts from the original copy. Changing the ID in WHERE closes review 3 and leaves review 1 marked 'new'.");
  explain('transaction',
    "Try changing the quantity on review 3 to seven, then undo it.",
    "BEGIN starts a transaction. A semicolon ends each statement. Read the changed quantity before using ROLLBACK to undo the change.",
    "What quantity will you see after the undo?",
    "The first check shows 7 inside the transaction. After ROLLBACK, the second check shows the original 5.",
    "Keep the correction in the practice copy.",
    "COMMIT keeps the change. Both checks show 7. The example still runs in a disposable copy.");
  explain('view',
    "Save a report that lists new reviews.",
    "After CREATE VIEW, name the view. Write AS followed by the SELECT statement that defines the report.",
    "Which reviews will the view show?",
    "Reviews 1 and 3 have status 'new'. Reading pending runs the saved query against the current rows.",
    "Close review 1 and read the view again.",
    "Review 1 no longer matches the saved condition. The view now shows only review 3.");
  explain('index',
    "Create an index for looking up reviews by document.",
    "After CREATE INDEX, give the index a name. After ON, name the table and put the lookup columns in parentheses.",
    "Which column will the index use first?",
    "The index starts with doc. The check lists the indexed columns in order. The reviews themselves stay the same.",
    "Index status within each document.",
    "The index uses doc first and status second. This can help a search that specifies both values.");

  const recap = {
    select:'List the columns after SELECT and the table after FROM. Use a comma between column names.',
    filter:'Use WHERE to choose rows. Use SELECT to choose columns.',
    null:'Use IS NULL for missing values and IS NOT NULL for recorded values.',
    boolean:'AND requires both tests to pass. OR requires at least one.',
    sort:'ORDER BY sorts the rows. Give a second column to settle ties.',
    limit:'Put LIMIT after ORDER BY to keep a specific number of rows from the sorted result.',
    in:'Use IN to test whether a value matches any entry in a list.',
    between:'BETWEEN includes the lower and upper values.',
    like:'In a LIKE pattern, % matches any number of characters.',
    distinct:'DISTINCT keeps one copy of each combination of values you show.',
    text:'SUBSTR takes the text, the starting position and the number of characters.',
    arithmetic:'Use parentheses around the part of a calculation you want SQL to do first.',
    alias:'Use AS to give a result column a heading.',
    date:'Use strftime with a format and a date to show the parts you need.',
    agg:'COUNT(*) counts rows. MAX returns the largest value in a column.',
    group:'GROUP BY gives each group its own result row.',
    having:'WHERE tests rows before grouping. HAVING tests the groups.',
    case:'CASE returns the result for the first test that passes.',
    'safe-math':'Use NULLIF with zero to return NULL when the divisor is zero.',
    rounding:'To round an average, put AVG inside ROUND.',
    'relation-alias':'Use a short table name followed by a period to identify the source of a column.',
    join:'Use ON to say which rows match. JOIN gives you a row for each matching pair.',
    outer:'LEFT JOIN keeps every row from the left table, even if there is no match.',
    self:'Give the same table two names to compare one row with another.',
    sub:'A query in parentheses can supply a single value for a comparison.',
    exists:'EXISTS checks whether the inner query finds at least one matching row.',
    derived:'A query in parentheses after FROM supplies rows for the outer query.',
    correlated:'Refer to the current outer row inside a subquery to change which rows it checks.',
    cte:'WITH gives a query a name you can use in the rest of the statement.',
    union:'UNION removes repeated rows. UNION ALL keeps them.',
    coalesce:'COALESCE returns the first value that is not NULL.',
    window:'OVER () lets you show a calculation across rows without losing the individual rows.',
    partition:'PARTITION BY starts a separate calculation for each group.',
    rank:'RANK leaves gaps after ties. DENSE_RANK keeps the ranks consecutive.',
    lag:'LAG reads an earlier row and LEAD reads a later row in the order you specify.',
    frame:'The start and end of a window frame determine which rows contribute to each total.',
    create:'CREATE TABLE defines the columns. A primary key identifies each row.',
    constraints:'UNIQUE prevents repeated values. NOT NULL requires a value.',
    insert:'List the values in the same order as the columns in INSERT INTO.',
    delete:'Check the rows with SELECT before using the same WHERE condition in DELETE.',
    update:'SET gives the new value. WHERE chooses which rows to change.',
    transaction:'ROLLBACK undoes changes in a transaction. COMMIT keeps them.',
    view:'A view saves a query and reads the current data when you use it.',
    index:'An index can help you look up rows using its leading columns.'
  };
  for(const [id,note] of Object.entries(notes))note.recap=recap[id];

  const CONCEPTS = [];
  function lesson(id, circle, title, prerequisites, commands) {
    const lesson = examples[id];
    CONCEPTS.push({ id, circle, title, prerequisites, commands, ...lesson, schemaOnly:true,
      columns:Object.fromEntries(lesson.tables.map(name=>[name,course.company.columns[name] ||
        (name==='review'?['id','doc','units','status']:['order_id','customer_id','order_total','order_date'])])),
      example:lesson.question });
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
  lesson('alias', 2, 'Naming an output column', ['arithmetic'], ['AS']);
  lesson('date', 2, 'Reporting dates and time spans', ['select'], ["strftime('%Y-%m', ", 'date(', 'julianday(']);
  lesson('agg', 3, 'Counting and measuring rows', ['select'], ['COUNT(', 'COUNT(*)', 'SUM(', 'AVG(', 'MIN(', 'MAX(']);
  lesson('group', 3, 'One result row per group', ['agg'], ['GROUP BY']);
  lesson('having', 3, 'Filtering after counting', ['group', 'filter'], ['HAVING']);
  lesson('case', 3, 'Choosing a value with CASE', ['filter'], ['CASE', 'WHEN', 'THEN', 'ELSE', 'END']);
  lesson('safe-math', 3, 'Handling zero and number types', ['arithmetic', 'null'], ['NULLIF(', 'CAST(']);
  lesson('rounding', 3, 'Rounding a calculation', ['arithmetic','group'], ['ROUND(']);
  lesson('relation-alias', 4, 'Giving tables short names', ['select'], ['AS']);
  lesson('join', 4, 'Connecting related rows', ['relation-alias'], ['JOIN', 'ON']);
  lesson('outer', 4, 'Keeping rows with no match', ['join', 'null', 'group'], ['LEFT JOIN']);
  lesson('self', 4, 'Joining two copies of a table', ['join', 'relation-alias', 'outer'], []);
  lesson('sub', 5, 'Using a query inside a query', ['filter', 'agg'], ['IN (']);
  lesson('exists', 5, 'Finding matching records', ['sub', 'relation-alias'], ['EXISTS (']);
  lesson('derived', 5, 'Reading a result as a table', ['sub', 'group', 'alias'], []);
  lesson('correlated', 5, 'Checking each outer row', ['sub', 'relation-alias', 'agg'], []);
  lesson('cte', 6, 'Naming the steps with WITH', ['derived', 'arithmetic', 'alias', 'filter'], ['WITH']);
  lesson('union', 6, 'Combining result lists', ['select', 'distinct'], ['UNION', 'UNION ALL']);
  lesson('coalesce', 6, 'Filling blanks in a report', ['null', 'outer'], ['COALESCE(']);
  lesson('window', 7, 'Calculating across related rows', ['agg'], ['OVER (']);
  lesson('partition', 7, 'Restarting a window by group', ['window', 'agg'], ['PARTITION BY']);
  lesson('rank', 7, 'Numbering and ranking rows', ['window', 'sort'], ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()']);
  lesson('lag', 7, 'Comparing with an adjacent row', ['window', 'sort', 'partition'], ['LAG(', 'LEAD(']);
  lesson('frame', 7, 'Choosing which ordered rows count', ['window', 'sort', 'agg', 'partition'], ['ROWS BETWEEN', 'UNBOUNDED PRECEDING', 'CURRENT ROW']);
  lesson('create', 8, 'Defining a table', [], ['CREATE TABLE']);
  lesson('constraints', 8, 'Setting rules for a table', ['create', 'null'], ['PRIMARY KEY', 'NOT NULL', 'UNIQUE', 'CHECK (']);
  lesson('insert', 8, 'Adding rows in a practice copy', ['create'], ['INSERT INTO', 'VALUES (']);
  lesson('delete', 8, 'Removing rows in a practice copy', ['filter'], ['DELETE FROM']);
  lesson('update', 8, 'Changing rows in a practice copy', ['filter'], ['UPDATE', 'SET']);
  lesson('transaction', 8, 'Reviewing changes together', ['update'], ['BEGIN', 'COMMIT', 'ROLLBACK']);
  lesson('view', 8, 'Saving a report as a view', ['filter'], ['CREATE VIEW']);
  lesson('index', 8, 'Creating a lookup index', ['create'], ['CREATE INDEX']);

  const byId = new Map(CONCEPTS.map(c => [c.id, c]));
  // Reading order only. Revisit ideas used by an example without marking them learned.
  const supporting = {
    self:['boolean'], exists:['correlated'], derived:['relation-alias'],
    delete:['boolean'], view:['update']
  };
  function readingList(ids) {
    const ordered=new Set();
    function visit(id) {
      const c=byId.get(id);
      if(!c || ordered.has(id))return;
      for(const prior of [...c.prerequisites,...(supporting[id] || [])])visit(prior);
      ordered.add(id);
    }
    for(const id of ids)visit(id);
    return [...ordered];
  }
  // Result screens share the prediction's position. A saved answer always
  // re-runs on a clean teaching copy and never goes through the grader.
  function studySteps(id) {
    if(!byId.has(id))return [];
    return ['source', ...(id==='join'?['lookup']:[]), 'syntax',
      ...(id==='filter'?['condition']:[]), 'predict','answer','change','compare','finish'];
  }
  function studyBookmarks(value) {
    const steps={};
    if(value?.v===1)for(const {id} of CONCEPTS){
      const step=value.steps?.[id];
      if(step&&studySteps(id).includes(step))steps[id]=step;
    }
    return {v:1,steps};
  }
  function studyCode(c,changed=false) {
    const [,find,replace]=c.change;
    return changed?c.code.replace(find,replace):c.code;
  }
  function studyData(SQL,c,part) {
    const db=new SQL.Database();
    try {
      db.run(c.practiceSetup);
      if(part==='source')return c.tables.map(name=>{
        const [record]=db.exec('SELECT * FROM '+company.quote(name));
        return {name,...record};
      });
      const result=db.exec(studyCode(c,part==='change'));
      if(c.inspect)result.push(...db.exec(c.inspect));
      return result;
    } finally { db.close(); }
  }
  function practiceReading(id, concepts=[]) {
    const covered=new Set(readingList([id]));
    return readingList(concepts).filter(key=>!covered.has(key));
  }
  const {company, curriculum, families:FAMILIES} = course;
  function specialists(circle) {
    // Keep prerequisite techniques in the examples, but introduce each only
    // once in its own region, in the same sequence as the lessons index.
    const remaining = new Set(regionConcepts(circle));
    return (curriculum[circle] || []).map(([title, ...skills], i) => ({
      id: circle ? `${circle}.${i}` : 'intro', title,
      concepts: [...remaining].filter(id => skills.includes(id) && remaining.delete(id))
    }));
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
    ['column-number', 'List the quantity in stock for each item. Keep duplicate quantities.', 'stock_qty', 'SELECT stock_qty FROM inventory_items'],
    ['customer-city', 'List the city for each customer account.', 'city', 'SELECT city FROM customer_accounts'],
    ['employee-role', 'List each employee’s role.', 'role', 'SELECT role FROM sales_staff'],
    ['whole-items', 'Show every row and column in inventory_items.', 'all columns', 'SELECT * FROM inventory_items'],
    ['whole-customers', 'Show every row and column in customer_accounts.', 'all columns', 'SELECT * FROM customer_accounts'],
    ['two-fields', 'Show each account’s name followed by its city.', 'name, city', 'SELECT name, city FROM customer_accounts'],
    ['two-reordered', 'List each employee’s hire date and name.', 'hire_date, name', 'SELECT hire_date, name FROM sales_staff'],
    ['three-fields', 'List the order number, date and status of each sales order.', 'order_id, order_date, status', 'SELECT order_id, order_date, status FROM sales_orders'],
    ['three-reordered', 'List each supplier’s market, rating and name.', 'market, rating, name', 'SELECT market, rating, name FROM suppliers'],
    ['whole-table', 'Show every row and column in sales_staff in the table’s original column order.', 'all columns', 'SELECT * FROM sales_staff'],
    ['four-reordered', 'List each item’s category, name, quantity in stock and unit price.', 'category, name, stock_qty, unit_price', 'SELECT category, name, stock_qty, unit_price FROM inventory_items']
  ]);
  questions(1, 'sort', 0, [
    ['sort-text-only', 'List supplier names from A to Z.', 'name', 'SELECT name FROM suppliers ORDER BY name', [0]],
    ['sort-text-reverse', 'Show each customer’s city and account name. Sort by name from Z to A.', 'city, name', 'SELECT city, name FROM customer_accounts ORDER BY name DESC', [1]],
    ['sort-number-up', 'List item names and unit prices, lowest price first.', 'name, unit_price', 'SELECT name, unit_price FROM inventory_items ORDER BY unit_price ASC', [1]],
    ['sort-number-down', 'Show each employee’s monthly salary and name, highest salary first.', 'monthly_salary, name', 'SELECT monthly_salary, name FROM sales_staff ORDER BY monthly_salary DESC', [0]],
    ['sort-date', 'List the order date, status and number of each sales order, newest first.', 'order_date, status, order_id', 'SELECT order_date, status, order_id FROM sales_orders ORDER BY order_date DESC', [0]],
    ['sort-mixed-keys', 'Show each supplier’s market, rating and name. Sort markets from A to Z, then ratings from highest to lowest.', 'market, rating, name', 'SELECT market, rating, name FROM suppliers ORDER BY market ASC, rating DESC', [0, 1]],
    ['sort-two-text-keys', 'Show each account’s city and name. Sort cities from Z to A and names from A to Z within each city.', 'city, name', 'SELECT city, name FROM customer_accounts ORDER BY city DESC, name', [0, 1]],
    ['sort-three-keys', 'List each item’s category, unit price, name and quantity in stock. Sort by category A to Z, then by price from highest to lowest. Break ties by name A to Z.', 'category, unit_price, name, stock_qty', 'SELECT category, unit_price, name, stock_qty FROM inventory_items ORDER BY category, unit_price DESC, name', [0, 1, 2]]
  ]);
  questions(1, 'limit', 1, [
    ['limit-name-prefix', 'Show just the first four account names in alphabetical order.', 'name', 'SELECT name FROM customer_accounts ORDER BY name LIMIT 4', [0]],
    ['limit-first-date', 'Show the name and hire date of the first employee hired.', 'name, hire_date', 'SELECT name, hire_date FROM sales_staff ORDER BY hire_date LIMIT 1', [1]],
    ['limit-short-delivery', 'List the names and lead times in days of the three suppliers with the shortest lead times. Sort by lead time, shortest first, then by name A to Z.', 'name, lead_time_days', 'SELECT name, lead_time_days FROM suppliers ORDER BY lead_time_days, name LIMIT 3', [1, 0]],
    ['limit-high-price', 'List the unit price and name of the five most expensive items. Sort by price from highest to lowest, then by name from Z to A.', 'unit_price, name', 'SELECT unit_price, name FROM inventory_items ORDER BY unit_price DESC, name DESC LIMIT 5', [0, 1]],
    ['limit-low-stock', 'Find the six items with the fewest units in stock. Show the item name, category and stock quantity. Sort by quantity, lowest first, then by name A to Z.', 'name, category, stock_qty', 'SELECT name, category, stock_qty FROM inventory_items ORDER BY stock_qty, name LIMIT 6', [2, 0]],
    ['limit-recent-orders', 'List the order date, number and status of the five most recent sales orders. Sort by date, newest first, then by order number, highest first.', 'order_date, order_id, status', 'SELECT order_date, order_id, status FROM sales_orders ORDER BY order_date DESC, order_id DESC LIMIT 5', [0, 1]],
    ['limit-category-list', 'Sort items by category A to Z, then by name Z to A. Show the name and category of the first five items.', 'name, category', 'SELECT name, category FROM inventory_items ORDER BY category, name DESC LIMIT 5', [1, 0]],
    ['limit-delivery-three-keys', 'List the names, ratings and lead times in days of the four highest-rated suppliers. Sort by rating, highest first. Break ties by shorter lead time, then by name A to Z.', 'name, rating, lead_time_days', 'SELECT name, rating, lead_time_days FROM suppliers ORDER BY rating DESC, lead_time_days, name LIMIT 4', [1, 2, 0]]
  ]);
  questions(1, 'distinct', 2, [
    ['unique-one', 'List each city in customer_accounts once.', 'city', 'SELECT DISTINCT city FROM customer_accounts'],
    ['unique-one-alpha', 'List each supplier market once, from A to Z.', 'market', 'SELECT DISTINCT market FROM suppliers ORDER BY market', [0]],
    ['unique-one-numeric', 'List each supplier rating once, highest first.', 'rating', 'SELECT DISTINCT rating FROM suppliers ORDER BY rating DESC', [0]],
    ['unique-pair', 'List each distinct combination of customer tier and city.', 'tier, city', 'SELECT DISTINCT tier, city FROM customer_accounts'],
    ['unique-pair-mixed-sort', 'List each distinct combination of purchase order status and supplier ID. Sort by status A to Z, then by supplier ID from highest to lowest.', 'status, supplier_id', 'SELECT DISTINCT status, supplier_id FROM purchase_orders ORDER BY status, supplier_id DESC', [0, 1]],
    ['unique-triple', 'List each distinct combination of customer region, city and tier.', 'region, city, tier', 'SELECT DISTINCT region, city, tier FROM customer_accounts'],
    ['unique-top-values', 'List the three highest distinct supplier ratings, highest first.', 'rating', 'SELECT DISTINCT rating FROM suppliers ORDER BY rating DESC LIMIT 3', [0]],
    ['unique-pair-prefix', 'List the first five distinct combinations of sales order date and status. Sort by date, earliest first, then by status A to Z.', 'order_date, status', 'SELECT DISTINCT order_date, status FROM sales_orders ORDER BY order_date, status LIMIT 5', [0, 1]]
  ]);
  questions(1, 'arithmetic', null, [
    ['calc-margin', 'Show each item’s name and the difference between its unit price and unit cost. Name the difference weight_difference.', 'name, weight_difference', 'SELECT name, unit_price - unit_cost AS weight_difference FROM inventory_items'],
    ['calc-stock', 'Show each item’s name and stock value, highest value first. Multiply stock_qty by unit_cost and name the result stock_value.', 'name, stock_value', 'SELECT name, stock_qty * unit_cost AS stock_value FROM inventory_items ORDER BY stock_value DESC', [1]],
    ['calc-pair', 'Show each employee’s name, monthly salary and annual salary. Multiply monthly salary by 12 and name the result annual_salary. Sort by annual salary, lowest first.', 'name, monthly_salary, annual_salary', 'SELECT name, monthly_salary, monthly_salary * 12 AS annual_salary FROM sales_staff ORDER BY annual_salary ASC', [2]],
    ['calc-remaining', 'Find the four largest invoice balances. Show the invoice ID and amount minus amount_paid as balance. Sort by balance, largest first, then by invoice ID, smallest first.', 'invoice_id, balance', 'SELECT invoice_id, amount - amount_paid AS balance FROM billing_invoices ORDER BY balance DESC, invoice_id LIMIT 4', [1, 0]],
    ['calc-reverse', 'Calculate each employee’s annual pay as monthly salary times 12 plus a bonus of 100. Show this amount as extended_total followed by the employee’s name, highest pay first.', 'extended_total, name', 'SELECT monthly_salary * 12 + 100 AS extended_total, name FROM sales_staff ORDER BY extended_total DESC', [0]],
    ['calc-two-values', 'Show each item’s name, unit price minus unit cost as weight_difference, and stock_qty times unit_cost as stock_value.', 'name, weight_difference, stock_value', 'SELECT name, unit_price - unit_cost AS weight_difference, stock_qty * unit_cost AS stock_value FROM inventory_items']
  ]);

  contracts('filter', 0, 'c201 c202');
  contracts('boolean', 0, 'c203 c209');
  questions(2, 'boolean', 0, [
    ['or-vendor', 'Show the names and ratings of suppliers with a rating of 5 or a lead time of at most 14 days.', 'name, rating', 'SELECT name, rating FROM suppliers WHERE rating = 5 OR lead_time_days <= 14'],
    ['not-delayed', 'List supplier names and lead times in days. Include only suppliers rated at least 4 whose lead time differs from 14 days.', 'name, lead_time_days', 'SELECT name, lead_time_days FROM suppliers WHERE NOT (lead_time_days = 14) AND rating >= 4'],
    ['low-stock-paired', 'List the names and quantities of items with stock above zero but below the reorder point. Show the lowest quantities first.', 'name, stock_qty', 'SELECT name, stock_qty FROM inventory_items WHERE stock_qty > 0 AND stock_qty < reorder_point ORDER BY stock_qty', [1]]
  ]);
  contracts('in', 1, 'c204');
  contracts('between', 1, 'c205 c210');
  questions(2, 'in', 1, [
    ['outside-list', 'Show the status and order number of each sales order whose status is neither ‘Cancelled’ nor ‘Open’.', 'status, order_id', "SELECT status, order_id FROM sales_orders WHERE status NOT IN ('Cancelled', 'Open')"]
  ]);
  questions(2, 'between', 1, [
    ['outside-range', 'Show the name and rating of suppliers with ratings below 3 or above 4.', 'name, rating', 'SELECT name, rating FROM suppliers WHERE rating NOT BETWEEN 3 AND 4'],
    ['range-and-kind', 'List the names and unit prices of items in ‘Tools’ priced from 3 to 30 inclusive. Sort by name A to Z.', 'name, unit_price', "SELECT name, unit_price FROM inventory_items WHERE category = 'Tools' AND unit_price BETWEEN 3 AND 30 ORDER BY name", [0]]
  ]);
  contracts('like', 2, 'c206');
  contracts('null', 2, 'c207 c208');
  questions(2, 'like', 2, [
    ['like-prefix', 'List account names that start with ‘The’ followed by a space.', 'name', "SELECT name FROM customer_accounts WHERE name LIKE 'The %'"],
    ['like-suffix', 'Show the name and market of each supplier whose name ends in ‘Packaging’ or ‘Products’.', 'name, market', "SELECT name, market FROM suppliers WHERE name LIKE '%Packaging' OR name LIKE '%Products'"]
  ]);
  questions(2, 'null', 2, [
    ['known-delivery', 'Show the purchase ID and date received for each purchase order with a recorded receipt date.', 'purchase_id, received_date', 'SELECT purchase_id, received_date FROM purchase_orders WHERE received_date IS NOT NULL'],
    ['not-assigned-pattern', 'List account names and cities for accounts with no assigned sales rep and at least one space in the account name.', 'name, city', "SELECT name, city FROM customer_accounts WHERE rep_id IS NULL AND name LIKE '% %'"]
  ]);

  contracts('agg', 0, 'c301 c302 c303 c309');
  questions(3, 'agg', 0, [
    ['filtered-extremes', 'Show the earliest and latest invoice dates among invoices with a recorded payment date.', 'oldest, newest', 'SELECT MIN(invoice_date), MAX(invoice_date) FROM billing_invoices WHERE paid_date IS NOT NULL']
  ]);
  contracts('group-count', 1, 'c304 c306');
  contracts('group-measure', 1, 'c305');
  questions(3, 'group-measure', 1, [
    ['pair-groups', 'Show the city, tier and lowest credit limit for each combination of customer city and tier.', 'city, tier, lowest', 'SELECT city, tier, MIN(credit_limit) FROM customer_accounts GROUP BY city, tier'],
    ['knowns-by-tier', 'Show each tier, its total number of accounts and the number assigned to a sales rep.', 'tier, customer_accounts, with_rep', 'SELECT tier, COUNT(*), COUNT(rep_id) FROM customer_accounts GROUP BY tier'],
    ['sum-and-order', 'Show each supplier ID in inventory_items and its total units in stock, highest total first.', 'supplier_id, units', 'SELECT supplier_id, SUM(stock_qty) FROM inventory_items GROUP BY supplier_id ORDER BY SUM(stock_qty) DESC', [1]]
  ]);
  contracts('having', 2, 'c307 c308');
  questions(3, 'having', 2, [
    ['having-range', 'List each category and its highest unit price. Include only categories where that price is at least 40.', 'category, highest', 'SELECT category, MAX(unit_price) FROM inventory_items GROUP BY category HAVING MAX(unit_price) >= 40'],
    ['having-count-gap', 'Find tiers with at least one account missing a sales rep. Show the tier, total number of accounts and number assigned to a rep.', 'tier, customer_accounts, with_rep', 'SELECT tier, COUNT(*), COUNT(rep_id) FROM customer_accounts GROUP BY tier HAVING COUNT(*) > COUNT(rep_id)'],
    ['having-total', 'List item IDs and total units ordered across sales order lines. Include only items with more than 50 units ordered.', 'item_id, units', 'SELECT item_id, SUM(qty) FROM sales_order_lines GROUP BY item_id HAVING SUM(qty) > 50']
  ]);


  contracts('order-join', 0, 'c401 c404');
  contracts('vendor-join', 0, 'c402 c403');
  contracts('revenue-join', 0, 'c405 c406');
  questions(4, 'order-join', 0, [
    ['join-purchase-id', 'List the purchase ID, supplier name and order date for each ‘Cancelled’ purchase order.', 'purchase_id, supplier, order_date', "SELECT p.purchase_id, v.name, p.order_date FROM purchase_orders p JOIN suppliers v ON p.supplier_id = v.supplier_id WHERE p.status = 'Cancelled'"]
  ]);
  contracts('missing-join', 1, 'c407 c408 c409 c411');
  questions(4, 'missing-join', 1, [
    ['join-optional-manager', 'Show each account’s name and its sales rep’s name and role. Leave both rep fields missing for unassigned accounts.', 'account, rep, role', 'SELECT c.name, e.name, e.role FROM customer_accounts c LEFT JOIN sales_staff e ON c.rep_id = e.staff_id'],
    ['join-purchase-match', 'List supplier names and purchase IDs for ‘Open’ purchase orders. Include suppliers with no open orders and leave their purchase ID missing.', 'supplier, purchase_id', "SELECT v.name, p.purchase_id FROM suppliers v LEFT JOIN purchase_orders p ON p.supplier_id = v.supplier_id AND p.status = 'Open'"]
  ]);
  contracts('self', 2, 'c410');
  questions(4, 'self', 2, [
    ['self-peer', 'Find pairs of suppliers in the same market. Show the two names followed by the market. List each pair once, with the name of the supplier with the lower ID first.', 'first supplier, second supplier, market', 'SELECT v.name, peer.name, v.market FROM suppliers v JOIN suppliers peer ON peer.market = v.market AND v.supplier_id < peer.supplier_id'],
    ['self-tie', 'Find pairs of orders placed by the same account on the same date. Return the lower order number, higher order number and shared date. List each pair once.', 'first order, second order, order_date', 'SELECT o.order_id, peer.order_id, o.order_date FROM sales_orders o JOIN sales_orders peer ON peer.account_id = o.account_id AND peer.order_date = o.order_date AND o.order_id < peer.order_id'],
    ['self-aggregate', 'Show each manager’s name and number of direct reports. Include only managers with at least one direct report.', 'coach, reports', 'SELECT m.name, COUNT(*) FROM sales_staff m JOIN sales_staff e ON m.staff_id = e.manager_id GROUP BY m.staff_id, m.name'],
    ['self-chain', 'List employees whose managers also report to someone. Show the names of the employee, their manager and that manager’s manager.', 'employee, manager, senior manager', 'SELECT e.name, m.name, lead.name FROM sales_staff e JOIN sales_staff m ON m.staff_id = e.manager_id JOIN sales_staff lead ON lead.staff_id = m.manager_id']
  ]);

  contracts('case', 0, 'c501');
  contracts('coalesce', 0, 'c502');
  questions(5, 'case', 0, [
    ['status-label', 'Show each sales order number and a label. Use ‘Sent’ for ‘Shipped’, ‘Waiting’ for ‘Open’ and ‘Void’ for ‘Cancelled’.', 'order_id, tag', "SELECT order_id, CASE status WHEN 'Shipped' THEN 'Sent' WHEN 'Open' THEN 'Waiting' ELSE 'Void' END AS tag FROM sales_orders"]
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-date', 'Show each purchase ID and the date received. Use the expected date if the receipt date is missing.', 'purchase_id, setup_date', 'SELECT purchase_id, COALESCE(received_date, expected_date) AS setup_date FROM purchase_orders'],
    ['fallback-three', 'Show each invoice number and the first available date from paid_date, due_date and invoice_date, in that order.', 'invoice_id, recorded_date', 'SELECT invoice_id, COALESCE(paid_date, due_date, invoice_date) FROM billing_invoices']
  ]);
  contracts('text-math', 1, 'c503 c504 c510')
  contracts('side-by-side', 0, 'c507')
  contracts('side-by-side', 1, 'c509');
  questions(5, 'text-math', 1, [
    ['label-length', 'Show each supplier’s name in lowercase and the number of characters in the original name, including spaces.', 'name, length', 'SELECT LOWER(name), LENGTH(name) FROM suppliers'],
    ['safe-quotient', 'Show each item’s name and unit price divided by the quantity in stock. Round to two decimal places and leave the result missing for zero stock.', 'name, per_unit', 'SELECT name, ROUND(unit_price / NULLIF(stock_qty, 0), 2) FROM inventory_items'],
    ['safe-percent', 'Show each invoice number and the percentage paid. Divide amount_paid by amount, multiply by 100 and round to one decimal place. Leave the percentage missing if the invoice amount is zero.', 'invoice_id, percent_settled', 'SELECT invoice_id, ROUND(100.0 * amount_paid / NULLIF(amount, 0), 1) FROM billing_invoices'],
    ['abbr-and-percent', 'For invoices with a payment date, show the invoice number, payment month as YYYY-MM and fraction paid. Round the fraction to two decimal places and leave the fraction missing for a zero invoice amount.', 'invoice_id, finish_month, share', 'SELECT invoice_id, SUBSTR(paid_date, 1, 7), ROUND(amount_paid / NULLIF(amount, 0), 2) FROM billing_invoices WHERE paid_date IS NOT NULL']
  ]);
  contracts('month', 2, 'c505');
  contracts('date', 2, 'c506 c508');
  questions(5, 'month', 2, [
    ['day-part', 'Show each purchase ID and the day of the month from expected_date as two digits, such as 05.', 'purchase_id, expected_day', "SELECT purchase_id, strftime('%d', expected_date) FROM purchase_orders"]
  ]);
  questions(5, 'date', 2, [
    ['date-add-week', 'Show each invoice number and the date seven days after the due date, written as YYYY-MM-DD.', 'invoice_id, reminder_date', "SELECT invoice_id, date(due_date, '+7 days') FROM billing_invoices"],
    ['date-arrival-gap', 'For each purchase order received, show the purchase ID and days from order to receipt, shortest wait first.', 'purchase_id, days', 'SELECT purchase_id, julianday(received_date) - julianday(order_date) AS days FROM purchase_orders WHERE received_date IS NOT NULL ORDER BY days', [1]]
  ]);

  contracts('scalar', 0, 'c601');
  contracts('in-subquery', 0, 'c602');
  questions(6, 'scalar', 0, [
    ['scalar-plus-column', 'Show each employee’s name and monthly salary minus the lowest monthly salary on staff. Name the difference above_lowest.', 'name, above_lowest', 'SELECT name, monthly_salary - (SELECT MIN(monthly_salary) FROM sales_staff) AS above_lowest FROM sales_staff'],
    ['scalar-latest', 'Show the purchase ID and order date for all purchase orders placed on the most recent order date.', 'purchase_id, order_date', 'SELECT purchase_id, order_date FROM purchase_orders WHERE order_date = (SELECT MAX(order_date) FROM purchase_orders)']
  ]);
  questions(6, 'in-subquery', 0, [
    ['sub-in-unshipped', 'List each supplier with at least one ‘Open’ purchase order. Show the supplier’s name and market once.', 'name, market', "SELECT name, market FROM suppliers WHERE supplier_id IN (SELECT supplier_id FROM purchase_orders WHERE status = 'Open')"],
    ['sub-not-in', 'Show the names and cities of customer accounts with no sales orders.', 'name, city', 'SELECT name, city FROM customer_accounts WHERE account_id NOT IN (SELECT account_id FROM sales_orders)']
  ]);
  contracts('exists', 1, 'c603 c604 c608');
  questions(6, 'exists', 1, [
    ['exists-two-checks', 'List each supplier with at least one inventory item and at least one ‘Cancelled’ purchase order. Show each name once per supplier.', 'name', "SELECT v.name FROM suppliers v WHERE EXISTS (SELECT 1 FROM inventory_items i WHERE i.supplier_id = v.supplier_id) AND EXISTS (SELECT 1 FROM purchase_orders p WHERE p.supplier_id = v.supplier_id AND p.status = 'Cancelled')"],
    ['correlated-line-count', 'Show each purchase ID and the number of lines on that purchase order, including zero.', 'purchase_id, lines', 'SELECT p.purchase_id, (SELECT COUNT(*) FROM purchase_order_lines l WHERE l.purchase_id = p.purchase_id) AS lines FROM purchase_orders p']
  ]);
  contracts('cte', 2, 'c605 c606 c607 c609 c610');
  questions(6, 'cte', 2, [
    ['derived-filter', 'Use the results of an inner query as a table of purchase order counts by supplier. Show the supplier ID and count for suppliers with at least five orders.', 'supplier_id, n', 'SELECT supplier_id, n FROM (SELECT supplier_id, COUNT(*) AS n FROM purchase_orders GROUP BY supplier_id) AS counts WHERE n >= 5'],
    ['derived-max-and-count', 'Use the results of an inner query as a table of customer account counts by city. Return the largest count and the number of cities with accounts.', 'max_courses, city_count', 'SELECT MAX(n), COUNT(*) FROM (SELECT city, COUNT(*) AS n FROM customer_accounts GROUP BY city) AS counts']
  ]);

  contracts('rank', 0, 'c701');
  questions(7, 'rank', 0, [
    ['rank-number-all', 'Number employees by hire date, earliest first. Break ties by lower staff ID. Show hire date, name and row number in row number order.', 'hire_date, name, sequence', 'SELECT hire_date, name, ROW_NUMBER() OVER (ORDER BY hire_date, staff_id) AS sequence FROM sales_staff ORDER BY sequence', [2], { must: ['window'] }],
    ['rank-vendor-dense', 'Rank suppliers by rating, highest first. Give ties the same rank and leave no gaps. Show name, rating and rank in rank order.', 'name, rating, rating_rank', 'SELECT name, rating, DENSE_RANK() OVER (ORDER BY rating DESC) AS rating_rank FROM suppliers ORDER BY rating_rank', [2], { must: ['window'] }],
    ['rank-vendor-pair', 'Use window functions to rank suppliers by rating, highest first. Show name, rating, rank with gaps and rank without gaps. Ties share a rank in both rankings.', 'name, rating, rank_with_gaps, rank_without_gaps', 'SELECT name, rating, RANK() OVER (ORDER BY rating DESC), DENSE_RANK() OVER (ORDER BY rating DESC) FROM suppliers', null, { must: ['window'] }],
    ['rank-two-measures', 'Use window functions to rank items separately by unit price and by quantity in stock, highest first. Show item name, price rank and stock rank. Give ties the same rank and leave no gaps.', 'name, price_rank, stock_rank', 'SELECT name, DENSE_RANK() OVER (ORDER BY unit_price DESC), DENSE_RANK() OVER (ORDER BY stock_qty DESC) FROM inventory_items', null, { must: ['window'] }]
  ]);
  contracts('partition-rank', 1, 'c702 c703 c707');
  contracts('running', 1, 'c704 c706 c709');
  questions(7, 'running', 1, [
    ['partition-running', 'Sort sales orders by order number, lowest first. Show the order number, status and running count of orders with that status.', 'order_id, status, running_count', 'SELECT order_id, status, COUNT(*) OVER (PARTITION BY status ORDER BY order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM sales_orders ORDER BY order_id', [0], { must: ['window'] }],
    ['partition-moving', 'Within each market, average each supplier’s rating with the previous supplier’s rating by ascending supplier ID. Use the first supplier’s own rating at the start. Show supplier ID, market and average.', 'supplier_id, market, moving_average', 'SELECT supplier_id, market, AVG(rating) OVER (PARTITION BY market ORDER BY supplier_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM suppliers', null, { must: ['window'] }]
  ]);
  contracts('lag', 2, 'c705');
  questions(7, 'lag', 2, [
    ['lag-date', 'Order employees by hire date and then staff ID, both ascending. Show staff ID, hire date and previous hire date. Leave the previous date missing for the first employee.', 'staff_id, hire_date, previous_hire', 'SELECT staff_id, hire_date, LAG(hire_date) OVER (ORDER BY hire_date, staff_id) FROM sales_staff', null, { must: ['window'] }],
    ['lead-rating', 'In ascending order by supplier ID, show each supplier’s ID, rating and the next supplier’s rating. Leave the next rating missing for the last supplier.', 'supplier_id, rating, next_rating', 'SELECT supplier_id, rating, LEAD(rating) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }],
    ['lag-reset', 'Compare credit limits within each region by ascending account ID. Show account ID, region and current limit minus previous limit. Leave the change missing for the first account in each region.', 'account_id, region, credit_change', 'SELECT account_id, region, credit_limit - LAG(credit_limit) OVER (PARTITION BY region ORDER BY account_id) FROM customer_accounts', null, { must: ['window'] }],
    ['lag-lead-together', 'In ascending order by supplier ID, show each supplier’s ID and the ratings immediately before and after it. Leave the previous rating missing at the start and the next rating missing at the end.', 'supplier_id, previous_rating, next_rating', 'SELECT supplier_id, LAG(rating) OVER (ORDER BY supplier_id), LEAD(rating) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }]
  ]);

  contracts('insert', 0, 'c801 c806');
  contracts('update', 0, 'c802 c803 c808');
  contracts('delete', 0, 'c804');
  questions(8, 'insert', 0, [
    ['insert-multirow', "Add two suppliers to the practice table suppliers. For ID 9, use ‘Shoreline Packaging’, market ‘Pacific’, an 8-day lead time and rating 4. For ID 10, use ‘Highroad Tools’, market ‘North’, a 12-day lead time and rating 5.", 'supplier_id, name, market, lead_time_days, rating', "INSERT INTO suppliers (supplier_id, name, market, lead_time_days, rating) VALUES (9, 'Shoreline Packaging', 'Pacific', 8, 4), (10, 'Highroad Tools', 'North', 12, 5)", null, { kind: 'dml', check: 'SELECT * FROM suppliers ORDER BY supplier_id' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-vendor', 'In the practice suppliers table, delete supplier 8.', 'supplier_id', 'DELETE FROM suppliers WHERE supplier_id = 8', null, { kind: 'dml', check: 'SELECT supplier_id FROM suppliers ORDER BY supplier_id' }],
    ['delete-unreceived', "In the practice purchase_orders table, delete ‘Cancelled’ orders with no receipt date.", 'purchase_id', "DELETE FROM purchase_orders WHERE status = 'Cancelled' AND received_date IS NULL", null, { kind: 'dml', check: 'SELECT purchase_id FROM purchase_orders ORDER BY purchase_id' }]
  ]);
  contracts('create', 1, 'c805');
  contracts('view', 1, 'c809');
  contracts('index', 1, 'c810');
  questions(8, 'create', 1, [
    ['schema-vendor-view', 'Create a practice view named rested_stations showing name and lead_time_days for suppliers with lead times of 14 days or less.', 'name, lead_time_days', 'CREATE VIEW rested_stations AS SELECT name, lead_time_days FROM suppliers WHERE lead_time_days <= 14', null, { kind: 'dml', family: 'view', check: 'SELECT name, lead_time_days FROM rested_stations ORDER BY name' }],
    ['schema-compound-index', 'Create an index named ix_weights_station on the practice table inventory_items with supplier_id first and category second.', 'seqno, name', 'CREATE INDEX ix_weights_station ON inventory_items (supplier_id, category)', null, { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_weights_station') ORDER BY seqno" }],
    ['schema-two-rules', 'Create a practice table named shipping_labels. Give it an integer primary key label_id, a required unique text column code and an optional text column note.', 'name, type, notnull, pk, unique_code', 'CREATE TABLE shipping_labels (label_id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, note TEXT)', null,
      { kind: 'dml', check: `SELECT name, type, "notnull", pk, (SELECT COUNT(*) FROM pragma_index_list('shipping_labels') l WHERE l."unique" = 1 AND (SELECT COUNT(*) FROM pragma_index_info(l.name)) = 1 AND EXISTS (SELECT 1 FROM pragma_index_info(l.name) i WHERE i.name = t.name)) AS unique_code FROM pragma_table_info('shipping_labels') t ORDER BY cid` }]
  ]);
  contracts('union', 2, 'c807');
  questions(8, 'union', 2, [
    ['union-remove-dups', 'List customer regions and supplier markets in one column. Show each value once, from A to Z.', 'place', 'SELECT region FROM customer_accounts UNION SELECT market FROM suppliers ORDER BY 1', [0], { must: ['union'] }],
    ['union-keep-dups', 'Combine sales order and purchase order statuses into one column. Keep one row per order, including duplicates.', 'status', 'SELECT status FROM sales_orders UNION ALL SELECT status FROM purchase_orders', null, { must: ['union'] }],
    ['union-three-sources', "List employee, supplier and customer account names. Follow each name with the corresponding label ‘Employee’, ‘Supplier’ or ‘Account’. Keep duplicates.", 'name, kind', "SELECT name, 'Employee' AS kind FROM sales_staff UNION ALL SELECT name, 'Supplier' FROM suppliers UNION ALL SELECT name, 'Account' FROM customer_accounts", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-cancel', 'In the practice suppliers table, set supplier 7’s rating to 1 in a transaction and roll it back. In a new transaction, set supplier 8’s rating to 5 and commit.', 'supplier_id, rating', 'BEGIN; UPDATE suppliers SET rating = 1 WHERE supplier_id = 7; ROLLBACK; BEGIN; UPDATE suppliers SET rating = 5 WHERE supplier_id = 8; COMMIT;', null,
      { kind: 'dml', check: 'SELECT supplier_id, rating FROM suppliers ORDER BY supplier_id' }],
    ['commit-write-pair', 'In the practice inventory_items table, set stock_qty to 40 for item 1 and 50 for item 2. Commit both updates in one transaction.', 'item_id, stock_qty', 'BEGIN; UPDATE inventory_items SET stock_qty = 40 WHERE item_id = 1; UPDATE inventory_items SET stock_qty = 50 WHERE item_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['commit-two-tables', 'In the practice database, set account 1’s credit limit to 2000 and supplier 1’s lead time to 10 days. Commit both updates in one transaction.', 'credit_limit, lead_time_days', 'BEGIN; UPDATE customer_accounts SET credit_limit = 2000 WHERE account_id = 1; UPDATE suppliers SET lead_time_days = 10 WHERE supplier_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT credit_limit, lead_time_days FROM customer_accounts JOIN suppliers ON supplier_id = account_id WHERE account_id = 1' }]
  ]);



  questions(2, 'in', 1, [
    ['list-with-cutoff', 'List names and lead times in days for suppliers in ‘Pacific’ or ‘North’ with lead times of 20 days or less. Show the shortest lead times first.', 'name, lead_time_days', "SELECT name, lead_time_days FROM suppliers WHERE market IN ('Pacific', 'North') AND lead_time_days <= 20 ORDER BY lead_time_days", [1]]
  ]);
  questions(5, 'month', 2, [
    ['month-invoice-value', 'Show the invoice month as YYYY-MM and total amount invoiced for each month, earliest first.', 'month, total', "SELECT strftime('%Y-%m', invoice_date) AS month, SUM(amount) FROM billing_invoices GROUP BY month ORDER BY month", [0]]
  ]);
  questions(5, 'side-by-side', 1, [
    ['vendor-label-weeks', 'Show each supplier’s name followed by ‘ / ’ and its market in uppercase, all in one column. In the next column, show lead time in weeks rounded to one decimal place.', 'label, weeks', "SELECT name || ' / ' || UPPER(market), ROUND(lead_time_days / 7.0, 1) FROM suppliers"]
  ]);
  questions(8, 'create', 1, [
    ['schema-composite-key', 'Create a practice table named shipment_packages. Make the integer columns shipment_id and package_no the primary key in that order. Add a required text column named label.', 'name, type, notnull, pk', 'CREATE TABLE shipment_packages (shipment_id INTEGER, package_no INTEGER, label TEXT NOT NULL, PRIMARY KEY (shipment_id, package_no))', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('shipment_packages') ORDER BY cid" }],
    ['schema-count-view', 'Create a practice view named items_by_supplier with each supplier’s name and item count. Name the columns supplier and item_count. Include suppliers with zero items.', 'supplier, item_count', 'CREATE VIEW items_by_supplier AS SELECT v.name AS supplier, COUNT(i.item_id) AS item_count FROM suppliers v LEFT JOIN inventory_items i ON i.supplier_id = v.supplier_id GROUP BY v.supplier_id, v.name', null,
      { kind: 'dml', family: 'view', check: 'SELECT supplier, item_count FROM items_by_supplier ORDER BY supplier' }],
    ['schema-unique-index', 'Create a unique index named uq_employee_name on the name column of the practice table sales_staff.', 'name, enforced', 'CREATE UNIQUE INDEX uq_employee_name ON sales_staff (name)', null,
      { kind: 'dml', family: 'index', check: "SELECT i.name, l.\"unique\" AS enforced FROM pragma_index_list('sales_staff') l JOIN pragma_index_info(l.name) i WHERE l.name = 'uq_employee_name'" }]
  ]);


  // Small regional pools need fresh questions after early errors or walkthroughs.
  questions(2, 'in', 1, [
    ['list-with-exclusion', 'Show the name, city and tier of each ‘Gold’ or ‘Silver’ account outside the ‘North’ region.', 'name, city, tier', "SELECT name, city, tier FROM customer_accounts WHERE tier IN ('Gold', 'Silver') AND region <> 'North'"],
    ['list-two-fields', 'Show the names and roles of employees with the role ‘Sales Rep’ or ‘Manager’ who report to employee 2 or 8.', 'name, role', "SELECT name, role FROM sales_staff WHERE role IN ('Sales Rep', 'Manager') AND manager_id IN (2, 8)"],
    ['list-either-match', 'Show each supplier’s name and market if its market is ‘East’ or ‘North’ or if its rating is 5.', 'name, market', "SELECT name, market FROM suppliers WHERE market IN ('East', 'North') OR rating = 5"]
  ]);
  questions(2, 'between', 1, [
    ['two-ranges', 'Show the name, rating and lead time in days for suppliers with ratings from 3 to 5 and lead times from 14 to 35 days. Include both endpoints of each range.', 'name, rating, lead_time_days', 'SELECT name, rating, lead_time_days FROM suppliers WHERE rating BETWEEN 3 AND 5 AND lead_time_days BETWEEN 14 AND 35'],
    ['either-range', 'Find employees earning 2000 to 3000 or 6000 to 10000 per month, inclusive. Show their names and monthly salaries.', 'name, monthly_salary', 'SELECT name, monthly_salary FROM sales_staff WHERE monthly_salary BETWEEN 2000 AND 3000 OR monthly_salary BETWEEN 6000 AND 10000']
  ]);
  questions(2, 'null', 2, [
    ['blanks-before-date', 'List invoice IDs for invoices dated before June 1, 2026 with no payment date.', 'invoice_id', "SELECT invoice_id FROM billing_invoices WHERE paid_date IS NULL AND invoice_date < '2026-06-01'"],
    ['top-level-employees', 'Show the name and role of each employee with no manager recorded.', 'name, role', 'SELECT name, role FROM sales_staff WHERE manager_id IS NULL']
  ]);
  questions(5, 'coalesce', 0, [
    ['fallback-span', 'Show each purchase ID and the number of days from order_date to received_date. If received_date is missing, use expected_date instead.', 'purchase_id, days', 'SELECT purchase_id, julianday(COALESCE(received_date, expected_date)) - julianday(order_date) FROM purchase_orders'],
    ['fallback-labeled', 'Show each employee’s name and manager ID as text. Show ‘Independent’ if the employee has no manager.', 'name, manager', "SELECT name, COALESCE(CAST(manager_id AS TEXT), 'Independent') FROM sales_staff"],
    ['fallback-total', 'Sum the account IDs of all ‘Platinum’ accounts. Return zero if there are none.', 'id_sum', "SELECT COALESCE(SUM(account_id), 0) FROM customer_accounts WHERE tier = 'Platinum'"]
  ]);
  questions(5, 'text-math', 1, [
    ['label-avg-delivery', 'For each supplier market, show the first three letters of its name in uppercase and its average lead time in weeks rounded to one decimal place.', 'label, avg_weeks', 'SELECT UPPER(SUBSTR(market, 1, 3)), ROUND(AVG(lead_time_days) / 7.0, 1) FROM suppliers GROUP BY market'],
    ['label-paid-share', 'Show each invoice number, due month as YYYY-MM and fraction paid rounded to one decimal place. Leave the fraction missing if the invoice amount is zero.', 'invoice_id, due_month, share', 'SELECT invoice_id, SUBSTR(due_date, 1, 7), ROUND(amount_paid / NULLIF(amount, 0), 1) FROM billing_invoices'],
    ['safe-stock-proportion', 'Show each item’s name and stock_qty divided by reorder_point. Round to two decimal places and leave the result missing if the reorder point is zero.', 'name, proportion', 'SELECT name, ROUND(CAST(stock_qty AS REAL) / NULLIF(reorder_point, 0), 2) FROM inventory_items']
  ]);
  questions(6, 'exists', 1, [
    ['no-received-orders', 'List the names of suppliers with no purchase orders received in June 2026.', 'name', "SELECT v.name FROM suppliers v WHERE NOT EXISTS (SELECT 1 FROM purchase_orders p WHERE p.supplier_id = v.supplier_id AND p.received_date BETWEEN '2026-06-01' AND '2026-06-30')"],
    ['has-unbilled-orders', 'List the names of sales reps with at least one ‘Shipped’ sales order that has no invoice. List each rep once.', 'name', "SELECT e.name FROM sales_staff e WHERE EXISTS (SELECT 1 FROM sales_orders o LEFT JOIN billing_invoices i ON i.order_id = o.order_id WHERE o.rep_id = e.staff_id AND o.status = 'Shipped' AND i.invoice_id IS NULL)"],
    ['has-colleague', 'List the name of each employee who shares a manager with another employee. List each employee once.', 'name', 'SELECT e.name FROM sales_staff e WHERE EXISTS (SELECT 1 FROM sales_staff other WHERE other.manager_id = e.manager_id AND other.staff_id <> e.staff_id)']
  ]);
  questions(6, 'cte', 2, [
    ['derived-subtotal', 'Use the results of an inner query as a table of total units by sales order. Show the order number and total for the three largest totals, highest first. Break ties by lower order number.', 'order_id, quantity', 'SELECT order_id, quantity FROM (SELECT order_id, SUM(qty) AS quantity FROM sales_order_lines GROUP BY order_id) totals ORDER BY quantity DESC, order_id LIMIT 3', [1, 0]],
    ['derived-ledger-join', 'Use the results of an inner query as a table of item counts by supplier. Show the supplier name and item count for suppliers with at least four items.', 'name, item_count', 'SELECT suppliers.name, totals.item_count FROM suppliers JOIN (SELECT supplier_id, COUNT(*) AS item_count FROM inventory_items GROUP BY supplier_id) AS totals ON suppliers.supplier_id = totals.supplier_id WHERE totals.item_count >= 4'],
    ['derived-margin-total', 'Use the results of an inner query as a table of the differences between unit price and unit cost for each item. Subtract cost from price. Return the sum and average of the positive differences.', 'total_difference, avg_difference', 'SELECT SUM(weight_difference), AVG(weight_difference) FROM (SELECT unit_price - unit_cost AS weight_difference FROM inventory_items) differences WHERE weight_difference > 0'],
    ['cte-two-sources', 'Count sales orders and invoices by account in separate named steps. Show account ID, order count and invoice count for accounts with both orders and invoices.', 'account_id, sales_orders, billing_invoices', 'WITH sales AS (SELECT account_id, COUNT(*) AS n FROM sales_orders GROUP BY account_id), bills AS (SELECT account_id, COUNT(*) AS n FROM billing_invoices GROUP BY account_id) SELECT sales.account_id, sales.n, bills.n FROM sales JOIN bills ON sales.account_id = bills.account_id'],
    ['cte-max-groups', 'In a named step, find the highest quantity in stock in each category. Return the largest and smallest of these category maximums.', 'largest, smallest', 'WITH category_stock AS (SELECT category, MAX(stock_qty) AS highest FROM inventory_items GROUP BY category) SELECT MAX(highest), MIN(highest) FROM category_stock']
  ]);
  questions(7, 'running', 1, [
    ['running-following', 'Total the ratings of each supplier and the next two by ascending supplier ID. Show supplier ID and total. Near the end, use the rows available.', 'supplier_id, rating_total', 'SELECT supplier_id, SUM(rating) OVER (ORDER BY supplier_id ROWS BETWEEN CURRENT ROW AND 2 FOLLOWING) FROM suppliers', null, { must: ['window'] }],
    ['running-over-two', 'Compare each employee’s monthly salary with the previous one by ascending staff ID. Show staff ID and the lower salary. For the first employee, use their own salary.', 'staff_id, min_salary', 'SELECT staff_id, MIN(monthly_salary) OVER (ORDER BY staff_id ROWS BETWEEN 1 PRECEDING AND CURRENT ROW) FROM sales_staff', null, { must: ['window'] }],
    ['running-surrounding', 'Average stock quantities across each item and its immediate neighbors by ascending item ID within its category. Show item ID and average. At each end, use only available rows.', 'item_id, avg_qty', 'SELECT item_id, AVG(stock_qty) OVER (PARTITION BY category ORDER BY item_id ROWS BETWEEN 1 PRECEDING AND 1 FOLLOWING) FROM inventory_items', null, { must: ['window'] }]
  ]);
  questions(8, 'insert', 0, [
    ['insert-from-vendors', 'In the practice table quick_replies, insert the ID and name of each supplier rated 5. Use the supplier_id and supplier_name columns.', 'supplier_id, supplier_name', 'INSERT INTO quick_replies (supplier_id, supplier_name) SELECT supplier_id, name FROM suppliers WHERE rating = 5', null,
      { kind: 'dml', setup: 'CREATE TABLE quick_replies (supplier_id INTEGER PRIMARY KEY, supplier_name TEXT)', check: 'SELECT supplier_id, supplier_name FROM quick_replies ORDER BY supplier_id' }],
    ['insert-with-default', 'Add bay 3 to the practice table loading_bays with the label ‘Outbound Freight’. Let available default to 1.', 'bay_id, label, available', "INSERT INTO loading_bays (bay_id, label) VALUES (3, 'Outbound Freight')", null,
      { kind: 'dml', setup: "CREATE TABLE loading_bays (bay_id INTEGER PRIMARY KEY, label TEXT, available INTEGER DEFAULT 1); INSERT INTO loading_bays VALUES (1, 'Inbound Freight', 0)", check: 'SELECT bay_id, label, available FROM loading_bays ORDER BY bay_id' }],
    ['insert-from-counts', 'In the practice table daily_invoice_counts, insert each invoice date and its invoice count into invoice_day and bills.', 'invoice_day, billing_invoices', 'INSERT INTO daily_invoice_counts (invoice_day, bills) SELECT invoice_date, COUNT(*) FROM billing_invoices GROUP BY invoice_date', null,
      { kind: 'dml', setup: 'CREATE TABLE daily_invoice_counts (invoice_day TEXT PRIMARY KEY, bills INTEGER)', check: 'SELECT invoice_day, bills FROM daily_invoice_counts ORDER BY invoice_day' }]
  ]);
  questions(8, 'delete', 0, [
    ['delete-threshold', 'From the practice table inventory_items, delete items with fewer than five units in stock.', 'item_id, stock_qty', 'DELETE FROM inventory_items WHERE stock_qty < 5', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['delete-either-group', 'In the practice table customer_accounts, delete accounts in the ‘Bronze’ tier or with no assigned sales rep.', 'account_id, tier, rep_id', "DELETE FROM customer_accounts WHERE tier = 'Bronze' OR rep_id IS NULL", null,
      { kind: 'dml', check: 'SELECT account_id, tier, rep_id FROM customer_accounts ORDER BY account_id' }],
    ['delete-unlinked', 'From the practice table inventory_items, delete items that have never appeared on a sales order line.', 'item_id', 'DELETE FROM inventory_items WHERE NOT EXISTS (SELECT 1 FROM sales_order_lines l WHERE l.item_id = inventory_items.item_id)', null,
      { kind: 'dml', check: 'SELECT item_id FROM inventory_items ORDER BY item_id' }]
  ]);
  questions(8, 'create', 1, [
    ['schema-two-required', 'Create a practice table named production_notes with an integer primary key note_id and two required text columns named subject and body.', 'name, type, notnull, pk', 'CREATE TABLE production_notes (note_id INTEGER PRIMARY KEY, subject TEXT NOT NULL, body TEXT NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('production_notes') ORDER BY cid" }],
    ['schema-text-key', 'Create a practice table named pallet_tags with a required text primary key tag and a required integer column named pallets.', 'name, type, notnull, pk', 'CREATE TABLE pallet_tags (tag TEXT NOT NULL PRIMARY KEY, pallets INTEGER NOT NULL)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk FROM pragma_table_info('pallet_tags') ORDER BY cid" }],
    ['schema-default', 'Create a practice table named receiving_notes with an integer primary key note_id and a required integer column priority that defaults to 1.', 'name, type, notnull, pk, default_value', 'CREATE TABLE receiving_notes (note_id INTEGER PRIMARY KEY, priority INTEGER NOT NULL DEFAULT 1)', null,
      { kind: 'dml', check: "SELECT name, type, \"notnull\", pk, dflt_value FROM pragma_table_info('receiving_notes') ORDER BY cid" }],
    ['schema-customer-view', 'Create a practice view named account_reps with each account’s name and its sales rep’s name. Name the columns account and rep. Leave the rep missing for unassigned accounts.', 'account, rep', 'CREATE VIEW account_reps AS SELECT c.name AS account, e.name AS rep FROM customer_accounts c LEFT JOIN sales_staff e ON c.rep_id = e.staff_id', null,
      { kind: 'dml', family: 'view', check: 'SELECT account, rep FROM account_reps ORDER BY account' }],
    ['schema-purchase-view', 'Create a practice view named setup_ages with each purchase ID and the number of days from order_date to expected_date. Name the calculation days_expected.', 'purchase_id, days_expected', 'CREATE VIEW setup_ages AS SELECT purchase_id, julianday(expected_date) - julianday(order_date) AS days_expected FROM purchase_orders', null,
      { kind: 'dml', family: 'view', check: 'SELECT purchase_id, days_expected FROM setup_ages ORDER BY purchase_id' }],
    ['schema-ranked-stock', 'Create a practice view named stock_rank with item name, category and quantity rank within the category. Name the rank quantity_rank. Rank the largest stock quantity first. Ties share a rank and leave gaps.', 'name, category, quantity_rank', 'CREATE VIEW stock_rank AS SELECT name, category, RANK() OVER (PARTITION BY category ORDER BY stock_qty DESC) AS quantity_rank FROM inventory_items', null,
      { kind: 'dml', family: 'view', check: 'SELECT name, category, quantity_rank FROM stock_rank ORDER BY name' }],
    ['schema-date-index', 'Create an index named ix_measure_date on the practice table billing_invoices. Index invoice_date in descending order.', 'name, descending', 'CREATE INDEX ix_measure_date ON billing_invoices (invoice_date DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_measure_date') WHERE \"key\" = 1 ORDER BY seqno" }],
    ['schema-lookup-by-delivery', 'Create an index named ix_delivery on the practice table purchase_orders with expected_date first and received_date second.', 'seqno, name', 'CREATE INDEX ix_delivery ON purchase_orders (expected_date, received_date)', null,
      { kind: 'dml', family: 'index', check: "SELECT seqno, name FROM pragma_index_info('ix_delivery') ORDER BY seqno" }],
    ['schema-priority-index', 'Create an index named ix_course_route on the practice table customer_accounts. Index region in ascending order, then credit_limit in descending order.', 'name, descending', 'CREATE INDEX ix_course_route ON customer_accounts (region ASC, credit_limit DESC)', null,
      { kind: 'dml', family: 'index', check: "SELECT name, \"desc\" FROM pragma_index_xinfo('ix_course_route') WHERE \"key\" = 1 ORDER BY seqno" }]
  ]);
  questions(8, 'union', 2, [
    ['union-date-sets', 'Combine sales order dates and expected purchase order receipt dates. List each date once, earliest first.', 'date', 'SELECT order_date FROM sales_orders UNION SELECT expected_date FROM purchase_orders ORDER BY 1', [0], { must: ['union'] }],
    ['union-two-counts', 'Combine the two counts into one report with two rows. Show ‘Account’ with the customer account count and ‘Supplier’ with the supplier count. Put the label first in each row.', 'label, count', "SELECT 'Account', COUNT(*) FROM customer_accounts UNION ALL SELECT 'Supplier', COUNT(*) FROM suppliers", null, { must: ['union'] }]
  ]);
  questions(8, 'transaction', 2, [
    ['commit-and-insert', 'In the practice database, add supplier 9, ‘Northline Logistics’, with market ‘North’, a 20-day lead time and rating 4. Change supplier 8’s lead time to 12 days. Commit both changes in one transaction.', 'supplier_id, name, market, lead_time_days, rating', "BEGIN; INSERT INTO suppliers VALUES (9, 'Northline Logistics', 'North', 20, 4); UPDATE suppliers SET lead_time_days = 12 WHERE supplier_id = 8; COMMIT;", null,
      { kind: 'dml', check: 'SELECT * FROM suppliers ORDER BY supplier_id' }],
    ['commit-remove-and-update', "In the practice table inventory_items, delete item 48 and set stock_qty to 55 for item 1. Commit both changes in one transaction.", 'item_id, stock_qty', 'BEGIN; DELETE FROM inventory_items WHERE item_id = 48; UPDATE inventory_items SET stock_qty = 55 WHERE item_id = 1; COMMIT;', null,
      { kind: 'dml', check: 'SELECT item_id, stock_qty FROM inventory_items ORDER BY item_id' }],
    ['commit-after-review', 'In the practice database, set account 1’s credit limit to 100 in a transaction and roll it back. In a new transaction, set account 2’s credit limit to 3500 and commit.', 'account_id, credit_limit', 'BEGIN; UPDATE customer_accounts SET credit_limit = 100 WHERE account_id = 1; ROLLBACK; BEGIN; UPDATE customer_accounts SET credit_limit = 3500 WHERE account_id = 2; COMMIT;', null,
      { kind: 'dml', check: 'SELECT account_id, credit_limit FROM customer_accounts ORDER BY account_id' }]
  ]);


  questions(2, 'like', 2, [
    ['like-character-gap', 'List item names that start with any single character followed by ‘ron’ and a space, such as Iron Mounting Bracket.', 'name', "SELECT name FROM inventory_items WHERE name LIKE '_ron %'"],
    ['like-two-spaces', 'Show supplier names that contain at least two spaces, from A to Z.', 'name', "SELECT name FROM suppliers WHERE name LIKE '% % %' ORDER BY name", [0]]
  ]);
  questions(3, 'having', 2, [
    ['having-comparison', 'Show the account ID and total paid for each account that has paid more than half its total amount invoiced.', 'account_id, settled', 'SELECT account_id, SUM(amount_paid) FROM billing_invoices GROUP BY account_id HAVING SUM(amount_paid) > SUM(amount) / 2']
  ]);
  questions(4, 'self', 2, [
    ['self-matching-district', 'Find pairs of accounts in the same city and tier. Show the city, tier and both names, listing the name with the lower account ID first. Show each pair once.', 'city, tier, first account, second account', 'SELECT a.city, a.tier, a.name, b.name FROM customer_accounts a JOIN customer_accounts b ON a.city = b.city AND a.tier = b.tier AND a.account_id < b.account_id']
  ]);
  questions(7, 'lag', 2, [
    ['lag-offset-default', 'Show supplier ID, rating and the rating two rows earlier by ascending supplier ID. Show 0 for the earlier rating on the first two rows.', 'supplier_id, rating, earlier_rating', 'SELECT supplier_id, rating, LAG(rating, 2, 0) OVER (ORDER BY supplier_id) FROM suppliers', null, { must: ['window'] }]
  ]);

  // Compact persisted identities carry no user SQL. Fingerprints ignore
  // changes to literal values so a new cutoff alone cannot earn extra credit.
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
  function record(state, task, { ok, assisted = false, first = true, sql, focus = null, demonstrated = null, diagnosed = [] } = {}) {
    const question = annotate(task);
    if (!state || !question) return [];
    const { fingerprint: key, family, variant, concepts, datasets } = question;
    const data = task.context || dataKey(datasets);
    if (!validLabel(family) || !validLabel(variant) || !validLabel(data)) return [];
    const last = state.recent.at(-1);
    const changed = last?.key !== key;
    if (changed) {
      state.recent.push({ key, family, variant, data });
      if (state.recent.length > RECENT_COUNT) state.recent.shift();
    }
    const earned = [];
    if (changed && first && !assisted && typeof ok === 'boolean') {
      const used = !ok ? diagnosed : demonstrated || (typeof sql === 'string' ? conceptsFor(sql) : []);
      for (const id of new Set(focus || concepts)) {
        if (!byId.has(id) || !used.includes(id)) continue;
        const evidence = state.evidence[id] ||= { attempts: [] };
        // Distinctness applies to the scored window. A fresh presentation can
        // earn evidence once the old attempt has rolled out of that window.
        if (evidence.attempts.some(attempt => attempt.key === key)) continue;
        evidence.attempts.push({ key, data, variant, ok });
        if (evidence.attempts.length > ATTEMPTS) evidence.attempts.shift();
        const successes = evidence.attempts.filter(a => a.ok);
        if (!ready(state,id) && successes.length >= 3 && new Set(successes.map(a => a.data)).size >= 2 &&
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
  function next(state, { circle, specialist = null, seed = 1, family = null, concept = null, introducedOnly = false, beginnerCreature = false, exactCircle = false, presented = [], credited = [], personalCredits = [], projectionForm: requestedProjection = null, priorityConcepts = [], transfer = false, length = null } = {}) {
    // One in four creature questions asks for every column; both forms name a single table.
    const projection = Number(seed)%4===0 ? 'whole' : 'field';
    const matches = t => (!requestedProjection || requestedProjection===projectionForm(t.sql)) &&
      (!beginnerCreature || t.variant===projection) && (!family || t.family===family) &&
      (!concept || t.concepts.includes(concept)) && (!introducedOnly || !missing(state,t.concepts).length) &&
      (!length || t.length===length);
    let tasks = pool(beginnerCreature ? 0 : circle, specialist, transfer).filter(matches);
    if (!tasks.length && !exactCircle && !specialist && circle===1) tasks = pool(0,null,transfer).filter(matches);
    if (!tasks.length) return null;
    // Prefer a fresh question for both records. If the pool is too small,
    // prioritize the active learner before applying the household exclusion.
    if (personalCredits.length) {
      const personal = tasks.filter(t=>!personalCredits.includes(t.fingerprint));
      if (personal.length) tasks = personal;
    }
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
    const profile = world.sqlMastery?.learners?.find(p=>p.name===world.sqlMastery.active);
    const personalCredits = profile?.sqlMastery.circles[circle]?.recentFingerprints || [];
    // Prefer the teacher who teaches this topic. A HAVING question may also
    // contain grouping and an aggregate, but is a poor first drill for either.
    const teacher = !options.specialist && concept && specialists(circle).find(s=>s.concepts.includes(concept));
    const choose = specialist => next(state, {...options, specialist, presented:offered, credited, personalCredits});
    let task = choose(options.specialist || teacher?.id);
    if (teacher && (!task || credited.includes(task.fingerprint) || personalCredits.includes(task.fingerprint) || offered.at(-1)===task.sql))
      task = choose(null) || task;
    if (task) {
      offered.push(task.sql);
      if (offered.length>48) offered.shift();
      practiceOffers.set(world,offered);
    }
    return task;
  }

  return { notes, studySteps, studyBookmarks, studyCode, studyData, readingList, practiceReading, CONCEPTS, FAMILIES, company, business, businessById, practice, tokens, projectionForm, specialists, regionConcepts, fresh, normalize, introduce, conceptsFor, annotate, record, ready, missing, pool, next };
})();
if (typeof module !== 'undefined') module.exports = Learning;
