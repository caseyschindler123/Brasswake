/* Additional dojo drills, authored on the same scratch forms as the teaching bank. */
const LearningDrills = {
  c201: {
    r: 2,
    title: "Gold Tier Accounts",
    ask: "List the names and cities of Gold-tier customer accounts.",
    ret: "name, city",
    sql: "SELECT name, city FROM customer_accounts WHERE tier = 'Gold'",
    kind: "read"
  },
  c202: {
    r: 2,
    title: "Low Stock Alert",
    ask: "Show the name, stock_qty, and reorder_point of each item whose stock_qty is below its reorder_point.",
    ret: "name, stock_qty, reorder_point",
    sql: "SELECT name, stock_qty, reorder_point FROM inventory_items WHERE stock_qty < reorder_point",
    kind: "read"
  },
  c203: {
    r: 2,
    title: "Coastal Silver Accounts",
    ask: "List the names and credit limit of customer accounts in the Coast region who are in the Silver tier.",
    ret: "name, credit_limit",
    sql: "SELECT name, credit_limit FROM customer_accounts WHERE tier = 'Silver' AND region = 'Coast'",
    kind: "read"
  },
  c209: {
    r: 2,
    title: "Northern Accounts",
    ask: "Show the name, tier, and region of every North account who is Silver or Gold tier.",
    ret: "name, tier, region",
    sql: "SELECT name, tier, region FROM customer_accounts WHERE region = 'North' AND (tier = 'Silver' OR tier = 'Gold')",
    kind: "read"
  },
  c204: {
    r: 2,
    title: "Orders With Selected Statuses",
    ask: "List the name and city of every account in Portland or Tacoma.",
    ret: "name, city",
    sql: "SELECT name, city FROM customer_accounts WHERE city IN ('Portland', 'Tacoma')",
    kind: "read"
  },
  c205: {
    r: 2,
    title: "Items in a Price Range",
    ask: "List the names and unit prices of items that have a unit price from 20 through 60, inclusive. Put the cheapest first.",
    ret: "name, unit_price",
    sql: "SELECT name, unit_price FROM inventory_items WHERE unit_price BETWEEN 20 AND 60 ORDER BY unit_price",
    kind: "read",
    order: [1]
  },
  c210: {
    r: 2,
    title: "Spring Sales Orders",
    ask: "List the order ID, date, and status of orders from March 1 through May 31, 2026, excluding Cancelled orders. Put the earliest first.",
    ret: "order_id, order_date, status",
    sql: "SELECT order_id, order_date, status FROM sales_orders WHERE order_date BETWEEN '2026-03-01' AND '2026-05-31' AND status <> 'Cancelled' ORDER BY order_date",
    kind: "read",
    order: [1]
  },
  c206: {
    r: 2,
    title: "Iron Items by Name",
    ask: "List the name and category of each item that has Iron anywhere in its name.",
    ret: "name, category",
    sql: "SELECT name, category FROM inventory_items WHERE name LIKE '%Iron%'",
    kind: "read"
  },
  c207: {
    r: 2,
    title: "Accounts Without Reps",
    ask: "List the names and cities of customer accounts with no reps assigned. Their rep_id is NULL.",
    ret: "name, city",
    sql: "SELECT name, city FROM customer_accounts WHERE rep_id IS NULL",
    kind: "read"
  },
  c208: {
    r: 2,
    title: "Past-Due Invoices",
    ask: "Find invoices due before 2026-06-30 with no paid_date. Show their invoice ID, account ID, due date, and original amount, earliest due date first.",
    ret: "invoice_id, account_id, due_date, amount",
    sql: "SELECT invoice_id, account_id, due_date, amount FROM billing_invoices WHERE paid_date IS NULL AND due_date < '2026-06-30' ORDER BY due_date",
    kind: "read",
    order: [2]
  },
  c301: {
    r: 3,
    title: "Count Customer Accounts",
    ask: "Return one number giving the total number of customer accounts.",
    ret: "count",
    sql: "SELECT COUNT(*) FROM customer_accounts",
    kind: "read"
  },
  c302: {
    r: 3,
    title: "Value of Stock",
    ask: "Return the total unit cost of all stock_qty across the item cards. Multiply stock_qty by unit_cost for each item and add the results.",
    ret: "total",
    sql: "SELECT SUM(stock_qty * unit_cost) FROM inventory_items",
    kind: "read"
  },
  c303: {
    r: 3,
    title: "Three Price Statistics",
    ask: "Return the lowest, highest, and average unit_price across all items, in that order on one row.",
    ret: "lowest, highest, average",
    sql: "SELECT MIN(unit_price), MAX(unit_price), AVG(unit_price) FROM inventory_items",
    kind: "read"
  },
  c309: {
    r: 3,
    title: "Count Known Reps",
    ask: "Return three numbers on one row. Count all customer accounts, then customer accounts with a reps, then distinct cities across all customer accounts.",
    ret: "customer_accounts, with_rep, cities",
    sql: "SELECT COUNT(*), COUNT(rep_id), COUNT(DISTINCT city) FROM customer_accounts",
    kind: "read"
  },
  c304: {
    r: 3,
    title: "Accounts by City",
    ask: "List each city with its account count, highest count first.",
    ret: "city, customer_accounts",
    sql: "SELECT city, COUNT(*) FROM customer_accounts GROUP BY city ORDER BY COUNT(*) DESC",
    kind: "read",
    order: [1]
  },
  c306: {
    r: 3,
    title: "Sales Orders by Status",
    ask: "List each order status that appears in the order book and how many orders have that status.",
    ret: "status, sales_orders",
    sql: "SELECT status, COUNT(*) FROM sales_orders GROUP BY status",
    kind: "read"
  },
  c305: {
    r: 3,
    title: "Stock by Category",
    ask: "Show each item category, its total stock_qty, and its average unit_price.",
    ret: "category, units, avg_price",
    sql: "SELECT category, SUM(stock_qty), AVG(unit_price) FROM inventory_items GROUP BY category",
    kind: "read"
  },
  c307: {
    r: 3,
    title: "Repeat Customers",
    ask: "List each account_id with at least 14 orders and the number of orders they placed. Put the highest count first.",
    ret: "account_id, sales_orders",
    sql: "SELECT account_id, COUNT(*) FROM sales_orders GROUP BY account_id HAVING COUNT(*) >= 14 ORDER BY COUNT(*) DESC",
    kind: "read",
    order: [1],
    must: ["having"]
  },
  c308: {
    r: 3,
    title: "Shipped Order Counts",
    ask: "Count only orders with status shipped. List the rep_id and shipped count for every rep who shipped more than 50 orders.",
    ret: "rep_id, passed",
    sql: "SELECT rep_id, COUNT(*) FROM sales_orders WHERE status = 'Shipped' GROUP BY rep_id HAVING COUNT(*) > 50",
    kind: "read"
  },
  c401: {
    r: 4,
    title: "Orders With Account Names",
    ask: "List each Open order’s ID, date, and account name.",
    ret: "order_id, order_date, name",
    sql: "SELECT o.order_id, o.order_date, c.name FROM sales_orders o JOIN customer_accounts c ON c.account_id = o.account_id WHERE o.status = 'Open'",
    kind: "read"
  },
  c404: {
    r: 4,
    title: "Order Lines With Item Names",
    ask: "List the order ID, account name, and rep’s name for each Cancelled order.",
    ret: "order_id, account name, rep name",
    sql: "SELECT o.order_id, c.name, e.name FROM sales_orders o JOIN customer_accounts c ON c.account_id = o.account_id JOIN sales_staff e ON e.staff_id = o.rep_id WHERE o.status = 'Cancelled'",
    kind: "read"
  },
  c402: {
    r: 4,
    title: "Suppliers of Cleaning Products",
    ask: "List the name of each item in the Cleaning category alongside its supplier’s name and market.",
    ret: "item name, supplier name, market",
    sql: "SELECT i.name, v.name, v.market FROM inventory_items i JOIN suppliers v ON v.supplier_id = i.supplier_id WHERE i.category = 'Cleaning'",
    kind: "read"
  },
  c403: {
    r: 4,
    title: "Order Lines in Sequence",
    ask: "List the line number, item name, quantity, and line total for order 1078 in line number order. Multiply qty by the unit_price on the order lines and by (1 - discount).",
    ret: "line_no, item name, qty, line_total",
    sql: "SELECT ol.line_no, i.name, ol.qty, ol.qty * ol.unit_price * (1 - ol.discount) AS line_total FROM sales_order_lines ol JOIN inventory_items i ON i.item_id = ol.item_id WHERE ol.order_id = 1078 ORDER BY ol.line_no",
    kind: "read",
    order: [0]
  },
  c405: {
    r: 4,
    title: "Sales by Account",
    ask: "Add up each account’s shipped line totals, using qty * unit_price * (1 - discount). Give the names and total net sales of the ten largest customer accounts, highest total first.",
    ret: "name, amount",
    sql: "SELECT c.name, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM customer_accounts c JOIN sales_orders o ON o.account_id = c.account_id JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY c.account_id, c.name ORDER BY net_sales DESC LIMIT 10",
    kind: "read",
    order: [1]
  },
  c406: {
    r: 4,
    title: "Sales by Category",
    ask: "List each item category with its amount from shipped orders. Add the line totals and put the largest amount first.",
    ret: "category, amount",
    sql: "SELECT i.category, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM sales_order_lines ol JOIN sales_orders o ON o.order_id = ol.order_id JOIN inventory_items i ON i.item_id = ol.item_id WHERE o.status = 'Shipped' GROUP BY i.category ORDER BY net_sales DESC",
    kind: "read",
    order: [1]
  },
  c407: {
    r: 4,
    title: "Accounts With and Without Orders",
    ask: "List every account by name and show how many orders they placed. Include customer accounts with zero orders and sort by count with the fewest first.",
    ret: "name, sales_orders",
    sql: "SELECT c.name, COUNT(o.order_id) AS sales_orders FROM customer_accounts c LEFT JOIN sales_orders o ON o.account_id = c.account_id GROUP BY c.account_id, c.name ORDER BY sales_orders",
    kind: "read",
    order: [1],
    must: ["leftjoin"]
  },
  c408: {
    r: 4,
    title: "Accounts Without Orders",
    ask: "List the name and opened_date of each account with no orders.",
    ret: "name, opened_date",
    sql: "SELECT c.name, c.opened_date FROM customer_accounts c LEFT JOIN sales_orders o ON o.account_id = c.account_id WHERE o.order_id IS NULL",
    kind: "read"
  },
  c409: {
    r: 4,
    title: "Orders Without Invoices",
    ask: "Find shipped orders that have no invoice. Give their order IDs and dates, earliest first.",
    ret: "order_id, order_date",
    sql: "SELECT o.order_id, o.order_date FROM sales_orders o LEFT JOIN billing_invoices i ON i.order_id = o.order_id WHERE o.status = 'Shipped' AND i.invoice_id IS NULL ORDER BY o.order_date",
    kind: "read",
    order: [1]
  },
  c411: {
    r: 4,
    title: "Suppliers, Items and Orders",
    ask: "List every supplier by name and show two counts, one for the different items it holds and one for purchase orders placed with it.",
    ret: "supplier, inventory_items, purchase_orders",
    sql: "SELECT v.name, COUNT(DISTINCT i.item_id), COUNT(DISTINCT p.purchase_id) FROM suppliers v LEFT JOIN inventory_items i ON i.supplier_id = v.supplier_id LEFT JOIN purchase_orders p ON p.supplier_id = v.supplier_id GROUP BY v.supplier_id, v.name",
    kind: "read"
  },
  c410: {
    r: 4,
    title: "Employees and Managers",
    ask: "List every employee’s name with their manager’s name. Keep the employee with no manager in the list with a NULL manager.",
    ret: "employee, manager",
    sql: "SELECT e.name, m.name FROM sales_staff e LEFT JOIN sales_staff m ON m.staff_id = e.manager_id",
    kind: "read"
  },
  c501: {
    r: 5,
    title: "Stock Labels",
    ask: "Show each item’s name, stock_qty, and a verdict. Use 'Out' for zero stock, 'Reorder' for other quantities below reorder_point, and 'OK' otherwise.",
    ret: "name, stock_qty, verdict",
    sql: "SELECT name, stock_qty, CASE WHEN stock_qty = 0 THEN 'Out' WHEN stock_qty < reorder_point THEN 'Reorder' ELSE 'OK' END AS verdict FROM inventory_items",
    kind: "read",
    must: ["casewhen"]
  },
  c502: {
    r: 5,
    title: "Fill the Blank",
    ask: "List every account’s name with their rep’s name. Show 'Unassigned' for an account with no rep.",
    ret: "account, rep",
    sql: "SELECT c.name, COALESCE(e.name, 'Unassigned') FROM customer_accounts c LEFT JOIN sales_staff e ON e.staff_id = c.rep_id",
    kind: "read"
  },
  c503: {
    r: 5,
    title: "Markup Percent",
    ask: "Show the ten item names and markup percentages with the highest markup. Calculate (unit_price - unit_cost) * 100 / unit_cost, round to one decimal place, and put the highest result first.",
    ret: "name, markup_pct",
    sql: "SELECT name, ROUND((unit_price - unit_cost) * 100 / unit_cost, 1) AS markup_pct FROM inventory_items ORDER BY markup_pct DESC LIMIT 10",
    kind: "read",
    order: [1]
  },
  c504: {
    r: 5,
    title: "Item Label",
    ask: "For each account in Duluth, return a label and their tier in capitals. Format the label as name, then a space, then the city in parentheses. Use Duluth Supply 32 (Duluth) as the model.",
    ret: "label, tier",
    sql: "SELECT name || ' (' || city || ')' AS label, UPPER(tier) FROM customer_accounts WHERE city = 'Duluth'",
    kind: "read"
  },
  c510: {
    r: 5,
    title: "Low-Stock Share",
    ask: "Show each item category and the percentage of its items below reorder_point. Round to one decimal place.",
    ret: "category, pct_low",
    sql: "SELECT category, ROUND(100.0 * SUM(CASE WHEN stock_qty < reorder_point THEN 1 ELSE 0 END) / COUNT(*), 1) FROM inventory_items GROUP BY category",
    kind: "read"
  },
  c507: {
    r: 5,
    title: "Pivot With CASE",
    ask: "Show each rep_id and count their shipped, Open, and Cancelled orders. Give the three counts in separate columns in that order.",
    ret: "rep_id, passed, open, cancelled",
    sql: "SELECT rep_id, SUM(CASE WHEN status = 'Shipped' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END), SUM(CASE WHEN status = 'Cancelled' THEN 1 ELSE 0 END) FROM sales_orders GROUP BY rep_id",
    kind: "read"
  },
  c509: {
    r: 5,
    title: "On-Time Delivery by Supplier",
    ask: "Use purchase orders with a received_date to find each supplier’s on-time percentage. Show the supplier name and the percentage that arrived on or before expected_date, rounded to one decimal place. Put the highest percentage first.",
    ret: "supplier, on_time_pct",
    sql: "SELECT v.name, ROUND(100.0 * SUM(CASE WHEN p.received_date <= p.expected_date THEN 1 ELSE 0 END) / COUNT(*), 1) AS on_time_pct FROM purchase_orders p JOIN suppliers v ON v.supplier_id = p.supplier_id WHERE p.received_date IS NOT NULL GROUP BY v.supplier_id, v.name ORDER BY on_time_pct DESC",
    kind: "read",
    order: [1]
  },
  c505: {
    r: 5,
    title: "Orders by Month",
    ask: "Return the month and order count for each month of 2026 with orders on record. Write each month as YYYY-MM and sort earliest first.",
    ret: "month, sales_orders",
    sql: "SELECT strftime('%Y-%m', order_date) AS month, COUNT(*) FROM sales_orders WHERE order_date >= '2026-01-01' GROUP BY month ORDER BY month",
    kind: "read",
    order: [0]
  },
  c506: {
    r: 5,
    title: "Days to Pay",
    ask: "List the invoice ID, account ID, and days to pay for invoices that took more than 60 days to pay. Count from invoice_date to paid_date and put the slowest first.",
    ret: "invoice_id, account_id, days_to_pay",
    sql: "SELECT invoice_id, account_id, julianday(paid_date) - julianday(invoice_date) AS days_to_pay FROM billing_invoices WHERE paid_date IS NOT NULL AND julianday(paid_date) - julianday(invoice_date) > 60 ORDER BY days_to_pay DESC",
    kind: "read",
    order: [2]
  },
  c508: {
    r: 5,
    title: "Past-Due Invoices by Age",
    ask: "For invoices with no paid_date, compare the due_date to 2026-06-30. Label each invoice 'Current' if it is due that day or later, '1-30' or '31-60' for those numbers of days overdue, or '61+' otherwise. Show each label, the invoice count, and the total still owed (amount - amount_paid).",
    ret: "bucket, billing_invoices, open_balance",
    sql: "SELECT CASE WHEN due_date >= '2026-06-30' THEN 'Current' WHEN julianday('2026-06-30') - julianday(due_date) <= 30 THEN '1-30' WHEN julianday('2026-06-30') - julianday(due_date) <= 60 THEN '31-60' ELSE '61+' END AS bucket, COUNT(*), SUM(amount - amount_paid) FROM billing_invoices WHERE paid_date IS NULL GROUP BY bucket",
    kind: "read",
    must: ["casewhen"]
  },
  c601: {
    r: 6,
    title: "Above-Average Prices",
    ask: "Show the names and unit prices of items above the average unit_price of all items. Put the priciest first.",
    ret: "name, unit_price",
    sql: "SELECT name, unit_price FROM inventory_items WHERE unit_price > (SELECT AVG(unit_price) FROM inventory_items) ORDER BY unit_price DESC",
    kind: "read",
    order: [1]
  },
  c602: {
    r: 6,
    title: "Accounts That Bought Safety Jackets",
    ask: "List the names of customer accounts who have ever ordered a Safety Jacket. Sort the names A to Z.",
    ret: "name",
    sql: "SELECT name FROM customer_accounts WHERE account_id IN (SELECT o.account_id FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id JOIN inventory_items i ON i.item_id = ol.item_id WHERE i.name = 'Safety Jacket') ORDER BY name",
    kind: "read",
    order: [0]
  },
  c603: {
    r: 6,
    title: "Items Never Sold",
    ask: "List the names and categories of items that have never appeared on an order line.",
    ret: "name, category",
    sql: "SELECT name, category FROM inventory_items i WHERE NOT EXISTS (SELECT 1 FROM sales_order_lines ol WHERE ol.item_id = i.item_id)",
    kind: "read"
  },
  c604: {
    r: 6,
    title: "Accounts With Overdue Invoices",
    ask: "List the names of customer accounts with at least one invoice due before 2026-06-30 whose paid_date is NULL. Sort the names A to Z.",
    ret: "name",
    sql: "SELECT c.name FROM customer_accounts c WHERE EXISTS (SELECT 1 FROM billing_invoices i WHERE i.account_id = c.account_id AND i.paid_date IS NULL AND i.due_date < '2026-06-30') ORDER BY c.name",
    kind: "read",
    order: [0],
    must: ["exists"]
  },
  c608: {
    r: 6,
    title: "Latest Order per Account",
    ask: "For each account with an order, show the account ID, order ID, and date of their latest orders. Keep every order on their latest date.",
    ret: "account_id, order_id, order_date",
    sql: "SELECT o.account_id, o.order_id, o.order_date FROM sales_orders o WHERE o.order_date = (SELECT MAX(o2.order_date) FROM sales_orders o2 WHERE o2.account_id = o.account_id)",
    kind: "read"
  },
  c605: {
    r: 6,
    title: "Orders by Account",
    ask: "Find the total value of each shipped order by adding its line totals. Return the average and highest of those order values on a single row.",
    ret: "avg_total, max_total",
    sql: "SELECT AVG(total), MAX(total) FROM (SELECT o.order_id, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS total FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY o.order_id) t",
    kind: "read"
  },
  c606: {
    r: 6,
    title: "Largest Shipped Orders",
    ask: "Use a CTE of order totals to find the five largest shipped orders. Show each order ID, account name, and total, largest total first.",
    ret: "order_id, account, total",
    sql: "WITH order_totals AS (SELECT o.order_id, o.account_id, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS total FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY o.order_id, o.account_id) SELECT t.order_id, c.name, t.total FROM order_totals t JOIN customer_accounts c ON c.account_id = t.account_id ORDER BY t.total DESC LIMIT 5",
    kind: "read",
    order: [2],
    must: ["cte"]
  },
  c607: {
    r: 6,
    title: "Chained CTEs",
    ask: "List customer accounts whose total shipped sales exceed than the average across customer accounts with shipped orders. Show the names and total net sales, largest first.",
    ret: "name, amount",
    sql: "WITH rev AS (SELECT c.account_id, c.name, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM customer_accounts c JOIN sales_orders o ON o.account_id = c.account_id JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY c.account_id, c.name) SELECT name, net_sales FROM rev WHERE net_sales > (SELECT AVG(net_sales) FROM rev) ORDER BY net_sales DESC",
    kind: "read",
    order: [1],
    must: ["cte"]
  },
  c609: {
    r: 6,
    title: "Share of Sales",
    ask: "For shipped orders, list each item category, its sales after line discounts and its percentage of all shipped sales, rounded to one decimal place. Put the highest amount first.",
    ret: "category, amount, pct",
    sql: "WITH rev AS (SELECT i.category, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM sales_order_lines ol JOIN sales_orders o ON o.order_id = ol.order_id JOIN inventory_items i ON i.item_id = ol.item_id WHERE o.status = 'Shipped' GROUP BY i.category) SELECT category, net_sales, ROUND(100.0 * net_sales / (SELECT SUM(net_sales) FROM rev), 1) FROM rev ORDER BY net_sales DESC",
    kind: "read",
    order: [1]
  },
  c610: {
    r: 6,
    title: "Accounts Near Their Credit Limits",
    ask: "Show the name, credit_limit, and open balance of each account that owes more than 25% of their credit limit. For each invoice with no paid_date, subtract amount_paid from amount, then add those differences by account. Put the largest balance first.",
    ret: "name, credit_limit, open_balance",
    sql: "WITH bal AS (SELECT account_id, SUM(amount - amount_paid) AS open_balance FROM billing_invoices WHERE paid_date IS NULL GROUP BY account_id) SELECT c.name, c.credit_limit, b.open_balance FROM customer_accounts c JOIN bal b ON b.account_id = c.account_id WHERE b.open_balance > 0.25 * c.credit_limit ORDER BY b.open_balance DESC",
    kind: "read",
    order: [2]
  },
  c701: {
    r: 7,
    title: "Rank Items by Price",
    ask: "List the name, unit_price, and unit price rank of each Tools item. The highest unit price ranks first.",
    ret: "name, unit_price, price_rank",
    sql: "SELECT name, unit_price, RANK() OVER (ORDER BY unit_price DESC) FROM inventory_items WHERE category = 'Tools'",
    kind: "read",
    must: ["window"]
  },
  c702: {
    r: 7,
    title: "Rank Within Category",
    ask: "List each item’s category, name, unit price, and unit price rank within its own category. Give rank 1 to the priciest item in each category.",
    ret: "category, name, unit_price, price_rank",
    sql: "SELECT category, name, unit_price, RANK() OVER (PARTITION BY category ORDER BY unit_price DESC) FROM inventory_items",
    kind: "read",
    must: ["window"]
  },
  c703: {
    r: 7,
    title: "Top Two per Category",
    ask: "Show the category, name, and unit_price of the two priciest items in each category.",
    ret: "category, name, unit_price",
    sql: "WITH r AS (SELECT category, name, unit_price, ROW_NUMBER() OVER (PARTITION BY category ORDER BY unit_price DESC) AS rn FROM inventory_items) SELECT category, name, unit_price FROM r WHERE rn <= 2",
    kind: "read",
    must: ["window"]
  },
  c707: {
    r: 7,
    title: "Latest Order per Account",
    ask: "Show the account ID, order ID, and date for one most recent order per account with orders. Break a tie on date using the larger order_id.",
    ret: "account_id, order_id, order_date",
    sql: "WITH r AS (SELECT account_id, order_id, order_date, ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY order_date DESC, order_id DESC) AS rn FROM sales_orders) SELECT account_id, order_id, order_date FROM r WHERE rn = 1",
    kind: "read",
    must: ["window"]
  },
  c704: {
    r: 7,
    title: "Running Sales Total",
    ask: "For each month of 2026 with a shipped order, show the month, net sales for that month, and total net sales through that month. Write each month as YYYY-MM and sort earliest first.",
    ret: "month, amount, running_total",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.order_date) AS month, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' AND o.order_date >= '2026-01-01' GROUP BY month) SELECT month, net_sales, SUM(net_sales) OVER (ORDER BY month) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c706: {
    r: 7,
    title: "Share Within Category",
    ask: "Show each item’s category, name, stock quantities, and percentage of the category’s stock quantities. Round the percentage to one decimal place.",
    ret: "category, name, stock_qty, pct_of_category",
    sql: "SELECT category, name, stock_qty, ROUND(100.0 * stock_qty / SUM(stock_qty) OVER (PARTITION BY category), 1) FROM inventory_items",
    kind: "read",
    must: ["window"]
  },
  c709: {
    r: 7,
    title: "Moving Average",
    ask: "Show each recorded shipped order month, its net sales, and the average of that total and up to two preceding rows. Round the average to two decimal places and sort by month.",
    ret: "month, amount, moving_avg",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.order_date) AS month, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY month) SELECT month, net_sales, ROUND(AVG(net_sales) OVER (ORDER BY month ROWS BETWEEN 2 PRECEDING AND CURRENT ROW), 2) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c705: {
    r: 7,
    title: "Month over Month",
    ask: "Show each month with shipped orders, its net sales, and the change from the previous month in the result. Use NULL for the first month’s change and put the earliest month first.",
    ret: "month, amount, change",
    sql: "WITH m AS (SELECT strftime('%Y-%m', o.order_date) AS month, SUM(ol.qty * ol.unit_price * (1 - ol.discount)) AS net_sales FROM sales_orders o JOIN sales_order_lines ol ON ol.order_id = o.order_id WHERE o.status = 'Shipped' GROUP BY month) SELECT month, net_sales, net_sales - LAG(net_sales) OVER (ORDER BY month) FROM m ORDER BY month",
    kind: "read",
    order: [0],
    must: ["window"]
  },
  c801: {
    r: 8,
    title: "Add a Customer Account",
    ask: "Add Pale Harbor Supply to the practice copy as account_id 37. Set city to 'Portland', region to 'Coast', tier to 'Bronze', credit_limit to 1500, and opened_date to '2026-06-30'. Leave rep_id as NULL.",
    ret: null,
    sql: "INSERT INTO customer_accounts (account_id, name, city, region, tier, credit_limit, opened_date, rep_id) VALUES (37, 'Pale Harbor Supply', 'Portland', 'Coast', 'Bronze', 1500, '2026-06-30', NULL)",
    check: "SELECT * FROM customer_accounts WHERE account_id >= 35 ORDER BY account_id",
    kind: "dml"
  },
  c806: {
    r: 8,
    title: "Build an Account Watchlist",
    ask: "In the existing watchlist table, add each account_id with at least one invoice due before 2026-05-01 whose paid_date is NULL. Insert one row per account with reason 'Overdue' and added_date '2026-06-30'.",
    ret: null,
    sql: "INSERT INTO watchlist (account_id, reason, added_date) SELECT DISTINCT account_id, 'Overdue', '2026-06-30' FROM billing_invoices WHERE paid_date IS NULL AND due_date < '2026-05-01'",
    check: "SELECT * FROM watchlist ORDER BY account_id",
    kind: "dml",
    setup: "CREATE TABLE watchlist (account_id INTEGER PRIMARY KEY, reason TEXT NOT NULL, added_date TEXT)"
  },
  c802: {
    r: 8,
    title: "Increase Item Prices",
    ask: "Raise unit_price by 10% for every item in the Breakroom category in the practice copy. Round the new unit prices to two decimal places.",
    ret: null,
    sql: "UPDATE inventory_items SET unit_price = ROUND(unit_price * 1.10, 2) WHERE category = 'Breakroom'",
    check: "SELECT item_id, unit_price FROM inventory_items ORDER BY item_id",
    kind: "dml"
  },
  c803: {
    r: 8,
    title: "Record an Invoice Payment",
    ask: "In the practice copy, mark invoice 5018 paid on 2026-06-30. Set its amount_paid to its full amount.",
    ret: null,
    sql: "UPDATE billing_invoices SET paid_date = '2026-06-30', amount_paid = amount WHERE invoice_id = 5018",
    check: "SELECT invoice_id, amount, amount_paid, paid_date FROM billing_invoices ORDER BY invoice_id",
    kind: "dml"
  },
  c808: {
    r: 8,
    title: "Discontinue Unsold Items",
    ask: "In the practice copy, set discontinued to 1 for every item that has never appeared on an order line.",
    ret: null,
    sql: "UPDATE inventory_items SET discontinued = 1 WHERE NOT EXISTS (SELECT 1 FROM sales_order_lines ol WHERE ol.item_id = inventory_items.item_id)",
    check: "SELECT item_id, discontinued FROM inventory_items ORDER BY item_id",
    kind: "dml"
  },
  c804: {
    r: 8,
    title: "Remove Cancelled Order Lines",
    ask: "Delete the lines belonging to Cancelled orders from the practice copy.",
    ret: null,
    sql: "DELETE FROM sales_order_lines WHERE order_id IN (SELECT order_id FROM sales_orders WHERE status = 'Cancelled')",
    check: "SELECT order_id, COUNT(*), SUM(qty) FROM sales_order_lines GROUP BY order_id ORDER BY order_id",
    kind: "dml"
  },
  c805: {
    r: 8,
    title: "Create a Watchlist",
    ask: "Create a watchlist table in the practice copy. Make account_id an INTEGER primary key, reason a TEXT column that cannot be NULL, and added_date a TEXT column.",
    ret: null,
    sql: "CREATE TABLE watchlist (account_id INTEGER PRIMARY KEY, reason TEXT NOT NULL, added_date TEXT)",
    check: "SELECT name, pk, \"notnull\" FROM pragma_table_info('watchlist') ORDER BY cid",
    kind: "dml"
  },
  c809: {
    r: 8,
    title: "Outstanding Invoice View",
    ask: "Create a view named open_receivables in the practice copy. Include invoice_id, account_id, due_date, and amount minus amount_paid in a column named balance. Keep only invoices whose paid_date is NULL.",
    ret: null,
    sql: "CREATE VIEW open_receivables AS SELECT invoice_id, account_id, due_date, amount - amount_paid AS balance FROM billing_invoices WHERE paid_date IS NULL",
    check: "SELECT invoice_id, account_id, due_date, balance FROM open_receivables ORDER BY invoice_id",
    kind: "dml"
  },
  c810: {
    r: 8,
    title: "Index the Account Number",
    ask: "In the practice copy, create an index named idx_sales_orders_account on the account_id column of orders.",
    ret: null,
    sql: "CREATE INDEX idx_sales_orders_account ON sales_orders (account_id)",
    check: "SELECT name FROM pragma_index_info('idx_sales_orders_account')",
    kind: "dml"
  },
  c807: {
    r: 8,
    title: "Combine Two Status Lists",
    ask: "List the names of Seattle customer accounts with the label 'Customer' and all suppliers with the label 'Vendor'. Sort the combined list by name.",
    ret: "name, kind",
    sql: "SELECT name, 'Customer' AS kind FROM customer_accounts WHERE city = 'Seattle' UNION ALL SELECT name, 'Vendor' FROM suppliers ORDER BY name",
    kind: "read",
    order: [0],
    must: ["union"]
  }
};

if (typeof module !== 'undefined' && module.exports) module.exports = LearningDrills;
