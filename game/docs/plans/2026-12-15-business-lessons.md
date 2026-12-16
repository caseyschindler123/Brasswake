# Modern SQL lessons for eight regions

**Released December 15, 2026.** These examples informed the 44 interactive lessons. The [learning plan](2026-12-15-dojo-learning.md) describes the shipped flow and remaining design ideas. Each example starts with a fresh copy. Read the question before revealing the SQL. Run the example, explain the result and offer the guided change. Hide the model for the final task. Change the values for assessment, preserving the distinctions that make the answer meaningful.

## One connected store

Show one table at a time until a second is needed. A receipt number identifies a purchase. A row in orders represents one purchase, even if it contains several products. A customer number identifies a person who might buy many times. Amounts are whole US dollars. Dates use year-month-day. The same customer IDs recur in support and billing. Each employee record summarizes one shift. A team leader also has an employee record. A manager ID points to another employee. A sales lead is a potential customer.

### Seed data for review

```sql
CREATE TABLE customers(customer_id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT, city TEXT);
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
INSERT INTO leads VALUES ('Drew','Chicago'), ('Rin','Seattle');
```

## Tallyport · Online sales

### select

Support needs receipt numbers.

```sql
SELECT order_id FROM orders;
```

Each purchase has one receipt number. FROM tells SQL which table to read. SELECT chooses which fields to show.

- **Together.** Add order_total after a comma.
- **On your own.** List receipt numbers followed by purchase dates.

### sort

Which purchases came first?

```sql
SELECT order_id, order_date FROM orders ORDER BY order_date;
```

Read dates as year, month, day. The earliest is February 4. Sorting moves every value in a row together.

- **Together.** Add DESC to see the newest first. After the solo task, give 101 and 102 the same date. Try ORDER BY order_date DESC, order_id ASC. The second key puts 101 first within the tie.
- **On your own.** List receipt numbers and totals, highest total first.

### limit

Which purchase was the largest?

```sql
SELECT order_id, order_total FROM orders ORDER BY order_total DESC LIMIT 1;
```

Sort first. Keeping just the first row now gives the largest sale. The four totals are different.

- **Together.** Keep the top two.
- **On your own.** Show the two most recent receipt numbers and dates. Within a date show smaller receipt numbers first.

### distinct

Which cities do our customers live in?

```sql
SELECT DISTINCT city FROM customers;
```

Ava and Sal live in Seattle. Their shared city appears once. DISTINCT compares the whole set of fields you select.

- **Together.** Add name and count the rows you see.
- **On your own.** List the customer IDs in orders. Show each ID once, regardless of purchase count.

### arithmetic

What would each purchase cost with $5 shipping?

```sql
SELECT order_id, order_total + 5 FROM orders;
```

The expression adds five dollars to each purchase. The stored totals stay unchanged.

- **Together.** Change the fee to $8. Try subtracting $2 with order_total - 2.
- **On your own.** Show each receipt number and the price after a $10 credit.

### alias

Give the amount column a clearer report heading.

```sql
SELECT order_total AS total_usd FROM orders;
```

AS names the result column. The orders table still calls it order_total.

- **Together.** Rename the result to sale_usd.
- **On your own.** Return the receipt number as receipt and the date as purchased_on.

## Brackwater · Customer support

### filter

Which support tickets are open?

```sql
SELECT ticket_id FROM tickets WHERE status = 'Open';
```

WHERE keeps rows that pass a test. Quotes mark a text value. Pending and Open are different statuses.

- **Together.** Find closed tickets instead.
- **On your own.** Return each high-priority ticket number and subject.

### boolean

Which open tickets need urgent attention?

```sql
SELECT ticket_id FROM tickets WHERE status = 'Open' AND priority = 'High';
```

AND requires both conditions. Ticket 32 is high priority but already closed.

- **Together.** Try OR. Check why 32 and 33 now appear.
- **On your own.** Show ticket numbers for open, low-priority requests.

### in

Which tickets still need attention?

```sql
SELECT ticket_id FROM tickets WHERE status IN ('Open','Pending');
```

IN accepts any member of the list. Each ticket appears once even if a value is listed twice.

- **Together.** Remove Pending.
- **On your own.** Find high- or medium-priority ticket numbers.

### between

Which purchases qualify for the $75 through $125 promotion?

```sql
SELECT order_id FROM orders WHERE order_total BETWEEN 75 AND 125;
```

Both endpoints count. Receipts 103 and 101 qualify at the two boundaries.

- **Together.** Change the upper limit to 124. Switch to order_date BETWEEN '2026-02-04' AND '2026-02-08'. Compare the quoted dates in year-month-day order.
- **On your own.** Find receipts from February 8 through February 10 inclusive.

### like

Which subjects start with Refund?

```sql
SELECT subject FROM tickets WHERE subject LIKE 'Refund%';
```

The percent sign matches zero or more characters. Its position determines where the extra characters go.

- **Together.** Try '%timing' for endings, then '%fund%' to find a sequence anywhere.
- **On your own.** List the ticket numbers whose subjects contain tracking anywhere. SQLite LIKE ignores the case of these English letters.

### null

Which customers have no email address on file?

```sql
SELECT name FROM customers WHERE email IS NULL;
```

NULL represents missing information. An empty string is a recorded value. Use IS NULL to check for missing data.

- **Together.** Try IS NOT NULL.
- **On your own.** Show the ticket numbers with no closing date.

## Haverly · Sales analysis

### agg

How much did the store sell?

```sql
SELECT SUM(order_total) FROM orders;
```

SUM combines all four totals into one store total. Try COUNT(*) to count purchases and AVG(order_total) to find their mean.

- **Together.** Change SUM to AVG. Preview COUNT(*) for rows, MIN for the smallest amount and MAX for the largest.
- **On your own.** First count the orders. In a separate report return the lowest and highest purchase totals, in that order.

### group

What did each customer spend?

```sql
SELECT customer_id, SUM(order_total) FROM orders GROUP BY customer_id;
```

One row now represents one customer who ordered. Receipts 101 and 102 give customer 8 a total of $445. Sorting alone would still leave four rows.

- **Together.** Replace SUM(order_total) with COUNT(*).
- **On your own.** Count tickets by status. Show status then count.

### having

Who has ordered more than once?

```sql
SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) > 1;
```

WHERE tests each purchase. HAVING tests the finished group. Customer 8 has two purchases.

- **Together.** Try a threshold of two using > 2.
- **On your own.** List customer IDs and their summed purchases for totals above $400.

## Four Fords · Connecting records

### join

Put the customer name beside each receipt.

```sql
SELECT customers.name, orders.order_id FROM customers JOIN orders ON customers.customer_id = orders.customer_id;
```

The dot names a field in a particular table. ON matches the same customer ID. Ava appears twice because she placed two orders.

- **Together.** Show the purchase date instead of the receipt number.
- **On your own.** Show each ticket number and its customer's name.

### outer

Show every customer with any receipt numbers, including customers without a purchase.

```sql
SELECT customers.name, orders.order_id FROM customers LEFT JOIN orders ON customers.customer_id = orders.customer_id;
```

Keep every row from the first table. Four purchases and Kai's unmatched row give five rows. Ava has two purchases, so she still appears twice. Kai's NULL means no matching purchase here.

- **Together.** Show order_total in place of order_id.
- **On your own.** Show every customer name with each purchase date, including customers who never bought anything.

### relation-alias

Shorten a long field reference.

```sql
SELECT c.name FROM customers AS c;
```

AS c gives the table a short name within this query. The dot still points to a field within that table.

- **Together.** Add c.city.
- **On your own.** Use the alias t to report ticket number and subject.

### self

Who manages each employee?

```sql
SELECT e.name AS employee, m.name AS manager FROM employees AS e LEFT JOIN employees AS m ON e.manager_id = m.employee_id;
```

The first copy supplies the worker. The second supplies the manager. Imani has no manager on file.

- **Together.** Use an inner join and find the missing name.
- **On your own.** List each employee's name and their manager's team. Keep every employee.

## Cinderwick · Operations

### case

Which shift logs need review?

```sql
SELECT name, CASE WHEN hours = 0 THEN 'Review' ELSE 'Logged' END FROM employees;
```

CASE tests a condition for each row. ELSE supplies a label when it is false.

- **Together.** Try hours >= 4 to label shifts of at least four hours as Long. Use Short for the rest.
- **On your own.** Show receipt number and a label of Large for totals of $300 or more and Standard otherwise.

### coalesce

How can we show a useful contact label when email is missing?

```sql
SELECT name, COALESCE(email,'No email') FROM customers;
```

COALESCE takes the first available value. The original email field remains missing for Luis and Kai.

- **Together.** Use name as the fallback.
- **On your own.** Show ticket numbers with closing dates or the text Still active.

### text

Print team names in capitals.

```sql
SELECT UPPER(team) FROM employees;
```

UPPER changes the displayed letters. Preview LOWER for lowercase and LENGTH for the number of characters.

- **Together.** Try LOWER(team).
- **On your own.** Show customer names followed by the length of each name.

### rounding

Estimate a 7.25% service charge in dollars.

```sql
SELECT order_id, ROUND(order_total * 0.0725, 2) FROM orders;
```

Multiply by the rate first. The second argument rounds to two decimal places. Formatting a trailing zero is a separate display choice.

- **Together.** Round to whole dollars.
- **On your own.** Report receipt numbers and an 8.5% fee rounded to cents.

### safe-math

How many calls did each employee handle per hour?

```sql
SELECT name, 1.0 * calls / NULLIF(hours,0) FROM employees;
```

Multiplying by 1.0 keeps fractions. NULLIF returns NULL for zero hours, where a rate would be undefined.

- **Together.** Remove 1.0 and compare Noah's rate.
- **On your own.** Report invoice IDs and the paid fraction of each invoice. Keep fractions and return NULL for a zero amount.

### date

Which month does each order belong to?

```sql
SELECT order_id, strftime('%Y-%m',order_date) FROM orders;
```

%Y extracts the four-digit year and %m the two-digit month. The source date is still available.

- **Together.** Try %Y alone. Then preview date(order_date,'+7 days').
- **On your own.** List each invoice ID and the date three days after it is due.

## Kell · Accounts receivable

### sub

Which invoices exceed the average bill?

```sql
SELECT invoice_id FROM invoices WHERE amount > (SELECT AVG(amount) FROM invoices);
```

Run the inner SELECT first. Its single value is $342.50. The outer query compares each bill to that value.

- **Together.** Compare to the minimum instead.
- **On your own.** Find receipts below the average purchase total.

### exists

Which customers have an invoice?

```sql
SELECT c.name FROM customers AS c WHERE EXISTS (SELECT 1 FROM invoices AS i WHERE i.customer_id = c.customer_id);
```

The inner question can read c.customer_id from the current customer outside it. One matching invoice is enough. Ava appears once. Remove the comparison and even Kai qualifies because someone has an invoice.

- **Together.** Use NOT EXISTS to find Kai.
- **On your own.** List each customer name once per customer with an open ticket.

### correlated

Which invoice is the largest for its customer?

```sql
SELECT i.invoice_id FROM invoices AS i WHERE i.amount = (SELECT MAX(j.amount) FROM invoices AS j WHERE j.customer_id = i.customer_id);
```

The inner query reads i.customer_id from the outer row. Equal highest bills would all qualify.

- **Together.** Use MIN instead.
- **On your own.** List receipt numbers tied for each customer's most recent purchase date, including customers with only one purchase.

### derived

What is the average amount spent per buying customer?

```sql
SELECT AVG(spend) FROM (SELECT customer_id, SUM(order_total) AS spend FROM orders GROUP BY customer_id) AS totals;
```

First build three customer totals. The outer average uses those three rows. Customers with no orders are outside this report.

- **Together.** Find the largest customer total.
- **On your own.** Find the average number of invoices per invoiced customer.

### cte

What unpaid balances should the collections team see?

```sql
WITH balances AS (SELECT invoice_id, amount - paid AS due FROM invoices) SELECT invoice_id, due FROM balances WHERE due > 0;
```

WITH gives a temporary name to a result. Read the named calculation first and then check which balances remain.

- **Together.** Include paid invoices by changing the threshold to zero or more.
- **On your own.** Use a named step to list invoice numbers and balances above $500.

## Highwatch · Business intelligence

### window

Show each receipt beside total store sales.

```sql
SELECT order_id, order_total, SUM(order_total) OVER () FROM orders;
```

OVER keeps the receipt rows. Compare four rows here with the single SUM result in Haverly.

- **Together.** Try COUNT(*) OVER ().
- **On your own.** Show each invoice ID and amount beside the average invoice amount.

### rank

Who handled the most calls?

```sql
SELECT name, calls, RANK() OVER (ORDER BY calls DESC) FROM employees;
```

Noah and Rosa share second place, so Imani ranks fourth. A window's order defines the calculation. Use an outer ORDER BY to order displayed rows.

- **Together.** Compare DENSE_RANK. Preview ROW_NUMBER with employee_id as a tie breaker.
- **On your own.** Show receipt number, total and rank by total, highest value ranked first. Give ties the same rank with gaps. Display highest totals first and smaller receipt numbers first within ties.

### partition

How many calls did each employee's team handle?

```sql
SELECT name, team, SUM(calls) OVER (PARTITION BY team) FROM employees;
```

Each row stays an employee. Only that employee's team contributes to the total.

- **Together.** Find the team average.
- **On your own.** Show each receipt and the number of purchases by that customer.

### frame

What was cumulative revenue after each sale?

```sql
SELECT order_id, SUM(order_total) OVER (ORDER BY order_date, order_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM orders ORDER BY order_date, order_id;
```

The frame starts with the first sale and ends at the current one. A receipt number settles any date tie.

- **Together.** Start at 1 PRECEDING to include only this row and the preceding row.
- **On your own.** Calculate cumulative invoice amounts by due date, breaking ties by invoice ID. Include each invoice ID.

### lag

What was the preceding sale worth?

```sql
SELECT order_id, LAG(order_total) OVER (ORDER BY order_date, order_id) FROM orders ORDER BY order_date, order_id;
```

Receipt 104 comes first and has no predecessor. The next row can read its $850 total.

- **Together.** Try LEAD to look ahead one row.
- **On your own.** Show invoice ID and previous invoice amount in due-date order, breaking ties with invoice ID.

## Aldermoot · Database administration

### insert

Add a lead from Austin.

```sql
INSERT INTO leads(name,city) VALUES ('Bo','Austin');
```

Check the outcome with `SELECT name,city FROM leads`. Match each value to the column in the same position. Check that only one new row appears.

- **Together.** Add a second lead in a fresh copy.
- **On your own.** Record a lead named Jo from Boston.

### update

Close support ticket 31.

```sql
UPDATE tickets SET status = 'Closed', closed_on = '2026-02-16' WHERE ticket_id = 31;
```

Check the outcome with `SELECT ticket_id,status,closed_on FROM tickets`. Preview the same WHERE with SELECT. Check both changed fields and verify ticket 33 stays open.

- **Together.** Use a new copy to close ticket 33.
- **On your own.** Raise ticket 34 to High priority and leave other tickets alone.

### delete

Remove an expired lead.

```sql
DELETE FROM leads WHERE name = 'Drew' AND city = 'Chicago';
```

Check the outcome with `SELECT name,city FROM leads`. Preview the filter first. Here exactly one lead matches. DELETE removes the matching row with all its fields.

- **Together.** Reset the copy and preview a different filter.
- **On your own.** Remove only the Seattle lead named Rin.

### create

Set up a mailing list.

```sql
CREATE TABLE subscribers (subscriber_id INTEGER, email TEXT);
```

Check the outcome with `SELECT name,type FROM pragma_table_info('subscribers')`. A new table starts empty. INTEGER is for whole numbers and TEXT is for strings.

- **Together.** Add a city TEXT column to the definition in a fresh copy.
- **On your own.** Create a returns table with integer return_id and order_id and a text reason.

### constraints

Prevent duplicate subscriber addresses.

```sql
CREATE TABLE subscribers (subscriber_id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE);
```

Check the outcome with `SELECT name, type, [notnull], pk FROM pragma_table_info('subscribers')`. A primary key identifies each row. NOT NULL requires a value. UNIQUE rejects a repeated email. Demonstrate each rule on its own before combining them.

- **Together.** Insert a subscriber, repeat the email with a fresh ID and inspect the error. In a separate attempt try a missing email.
- **On your own.** Define stores with store_id as the integer primary key and a required unique text store_code.

### view

Save the support team's open-ticket report.

```sql
CREATE VIEW open_tickets AS SELECT ticket_id, subject FROM tickets WHERE status = 'Open';
```

Check the outcome with `SELECT * FROM open_tickets`. A view saves a query. Reading it again reflects the current source rows.

- **Together.** Close one ticket and reread the view.
- **On your own.** Create a view called unpaid showing invoice_id and the remaining balance as due for bills still owed.

### index

Support lookups by customer number.

```sql
CREATE INDEX orders_customer ON orders(customer_id);
```

Check the outcome with `SELECT name FROM pragma_index_info('orders_customer')`. An index gives the database an additional way to find matches. It does not promise a particular output order.

- **Together.** Inspect an index with customer_id first and order_date second.
- **On your own.** Create tickets_status on the status field of tickets.

### union

Which cities have customers or leads?

```sql
SELECT city FROM customers UNION SELECT city FROM leads;
```

Both inputs provide one city column. Seattle occurs in both sources and appears once. UNION ALL keeps repeated rows.

- **Together.** Compare the four cities with the six rows from UNION ALL.
- **On your own.** List every person in customers and leads by name, preserving repeats.

### transaction

Rehearse a payment correction and undo it.

```sql
BEGIN;
UPDATE invoices SET paid = 300 WHERE invoice_id = 12;
SELECT paid FROM invoices WHERE invoice_id = 12;
ROLLBACK;
```

Check the outcome with `SELECT paid FROM invoices WHERE invoice_id = 12`. Inside the transaction the payment is $300. Rolling back restores $200. COMMIT would keep the change in this copy.

- **Together.** Start over and compare COMMIT.
- **On your own.** Set the payment on invoice 13 to $50, read it back, cancel the change and confirm the original amount.

## Assessment review

Apply the following additions only to a second copy of the seed data. Change IDs and dates again when issuing an actual challenge. Run each reference answer in its own copy. These are examples for the reviewer. Grade by the complete result or database effect and accept equivalent solutions.

```sql
INSERT INTO orders VALUES (107,8,300,'2026-02-13'), (106,9,850,'2025-12-31');
INSERT INTO tickets VALUES (35,9,'Closed','Low','Tracking issue','2026-02-14'),
 (36,8,'Open','Medium','Check tracking now',NULL);
INSERT INTO invoices VALUES (19,8,0,0,'2026-12-30'), (16,7,100,25,'2026-03-04'),
 (15,6,200,140,'2026-02-01');
INSERT INTO leads VALUES ('Rin','Denver'), ('Ava','Seattle');
```

A low-priority filter alone now includes closed ticket 35. A prefix search misses a match inside a subject. A plain join can duplicate Ava. The two latest orders for customer 8 share a date. Two $850 orders share first rank and the next rank is 3. Invoice 19 has no defined paid fraction. Invoice 15 predates invoices with smaller IDs. An incomplete delete can remove a different Rin or a different Seattle lead. UNION loses a repeated name. Verify the payment both before and after cancellation.

### Reference answers

```sql
-- select
SELECT order_id,order_date FROM orders;

-- sort
SELECT order_id,order_total FROM orders ORDER BY order_total DESC;

-- limit
SELECT order_id,order_date FROM orders ORDER BY order_date DESC,order_id ASC LIMIT 2;

-- distinct
SELECT DISTINCT customer_id FROM orders;

-- arithmetic
SELECT order_id,order_total-10 FROM orders;

-- alias
SELECT order_id AS receipt,order_date AS purchased_on FROM orders;

-- filter
SELECT ticket_id,subject FROM tickets WHERE priority='High';

-- boolean
SELECT ticket_id FROM tickets WHERE status='Open' AND priority='Low';

-- in
SELECT ticket_id FROM tickets WHERE priority IN ('High','Medium');

-- between
SELECT order_id FROM orders WHERE order_date BETWEEN '2026-02-08' AND '2026-02-10';

-- like
SELECT ticket_id FROM tickets WHERE subject LIKE '%tracking%';

-- null
SELECT ticket_id FROM tickets WHERE closed_on IS NULL;

-- agg
SELECT COUNT(*) FROM orders;
SELECT MIN(order_total),MAX(order_total) FROM orders;

-- group
SELECT status,COUNT(*) FROM tickets GROUP BY status;

-- having
SELECT customer_id,SUM(order_total) FROM orders GROUP BY customer_id HAVING SUM(order_total)>400;

-- join
SELECT ticket_id,name FROM tickets JOIN customers ON tickets.customer_id=customers.customer_id;

-- outer
SELECT name,order_date FROM customers LEFT JOIN orders ON customers.customer_id=orders.customer_id;

-- relation-alias
SELECT t.ticket_id,t.subject FROM tickets AS t;

-- self
SELECT e.name,m.team FROM employees AS e LEFT JOIN employees AS m ON e.manager_id=m.employee_id;

-- case
SELECT order_id,CASE WHEN order_total>=300 THEN 'Large' ELSE 'Standard' END FROM orders;

-- coalesce
SELECT ticket_id,COALESCE(closed_on,'Still active') FROM tickets;

-- text
SELECT name,LENGTH(name) FROM customers;

-- rounding
SELECT order_id,ROUND(order_total*0.085,2) FROM orders;

-- safe-math
SELECT invoice_id,1.0*paid/NULLIF(amount,0) FROM invoices;

-- date
SELECT invoice_id,date(due_date,'+3 days') FROM invoices;

-- sub
SELECT order_id FROM orders WHERE order_total<(SELECT AVG(order_total) FROM orders);

-- exists
SELECT c.name FROM customers AS c WHERE EXISTS(SELECT 1 FROM tickets AS t WHERE t.customer_id=c.customer_id AND t.status='Open');

-- correlated
SELECT a.order_id FROM orders AS a WHERE a.order_date=(SELECT MAX(b.order_date) FROM orders AS b WHERE b.customer_id=a.customer_id);

-- derived
SELECT AVG(n) FROM (SELECT customer_id,COUNT(*) AS n FROM invoices GROUP BY customer_id);

-- cte
WITH balances AS (SELECT invoice_id,amount-paid AS due FROM invoices) SELECT invoice_id,due FROM balances WHERE due>500;

-- window
SELECT invoice_id,amount,AVG(amount) OVER () FROM invoices;

-- rank
SELECT order_id,order_total,RANK() OVER (ORDER BY order_total DESC) FROM orders ORDER BY order_total DESC,order_id;

-- partition
SELECT order_id,COUNT(*) OVER (PARTITION BY customer_id) FROM orders;

-- frame
SELECT invoice_id,SUM(amount) OVER (ORDER BY due_date,invoice_id ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) FROM invoices ORDER BY due_date,invoice_id;

-- lag
SELECT invoice_id,LAG(amount) OVER (ORDER BY due_date,invoice_id) FROM invoices ORDER BY due_date,invoice_id;

-- insert
INSERT INTO leads(name,city) VALUES ('Jo','Boston');

-- update
UPDATE tickets SET priority='High' WHERE ticket_id=34;

-- delete
DELETE FROM leads WHERE name='Rin' AND city='Seattle';

-- create
CREATE TABLE returns(return_id INTEGER,order_id INTEGER,reason TEXT);

-- constraints
CREATE TABLE stores(store_id INTEGER PRIMARY KEY,store_code TEXT NOT NULL UNIQUE);

-- view
CREATE VIEW unpaid AS SELECT invoice_id,amount-paid AS due FROM invoices WHERE amount>paid;

-- index
CREATE INDEX tickets_status ON tickets(status);

-- union
SELECT name FROM customers UNION ALL SELECT name FROM leads;

-- transaction
BEGIN;
UPDATE invoices SET paid=50 WHERE invoice_id=13;
SELECT paid FROM invoices WHERE invoice_id=13;
ROLLBACK;
SELECT paid FROM invoices WHERE invoice_id=13;
```
