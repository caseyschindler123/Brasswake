/* Advanced scratch forms for techniques that exceed the eight regional Circles. */
const AdvancedSQL = (() => {
  const bank = typeof PracticeBank === 'undefined' ? require('./practice_bank.js') : PracticeBank;
  function task(r, id, details) {
    return Object.freeze(bank.attach({ id: `advanced-${r}-${id}`, kind: 'read', r, variant: `advanced-${r}-${id}`, ...details }));
  }

  const pools = {
    9: Object.freeze([
      task(9, 'open-order-ledger', {
        ask: 'Find the six accounts with the most ‘Open’ orders. Count orders by account in a named step, then match each count to its account. Show account ID, name and open order count. Sort by count descending, then by account ID ascending.',
        sql: `WITH order_counts AS (
  SELECT account_id, COUNT(*) AS open_orders
  FROM sales_orders WHERE status = 'Open' GROUP BY account_id
)
SELECT c.account_id, c.name, o.open_orders
FROM order_counts o JOIN customer_accounts c ON c.account_id = o.account_id
ORDER BY o.open_orders DESC, c.account_id LIMIT 6`,
        ret: 'account_id, name, open_orders', order: [2, 0],
        must: ['cte', 'groupby', 'join'], kw: ['WITH', 'COUNT', 'GROUP BY', 'JOIN', 'ORDER BY', 'LIMIT'],
        tip: 'Count the order rows before joining. The WITH step needs to return the account ID as well as the count.'
      }),
      task(9, 'category-price-range', {
        ask: 'Find each category’s highest and lowest unit prices in a named step. Show the category and the difference between those prices, rounded to two decimal places. Sort by difference, largest first, then by category A to Z.',
        sql: 'WITH prices AS (SELECT category, MIN(unit_price) AS low, MAX(unit_price) AS high FROM inventory_items GROUP BY category) SELECT category, ROUND(high - low, 2) AS spread FROM prices ORDER BY spread DESC, category',
        ret: 'category, spread', order: [1, 0], must: ['cte','groupby'], kw: ['WITH','MIN','MAX','GROUP BY','ROUND','ORDER BY'],
        tip: 'Calculate both ends of each unit price range in the named step, then subtract in the outer query.'
      }),
      task(9, 'first-customer-order', {
        ask: 'Number each account’s orders by date, earliest first. Break ties by lower order ID. Match the first orders to their accounts. Show the account name, order ID and date for the earliest eight first orders, sorted by date and then ID ascending.',
        sql: 'WITH firsts AS (SELECT account_id, order_id, order_date, ROW_NUMBER() OVER (PARTITION BY account_id ORDER BY order_date, order_id) AS n FROM sales_orders) SELECT c.name, f.order_id, f.order_date FROM firsts f JOIN customer_accounts c ON c.account_id = f.account_id WHERE f.n = 1 ORDER BY f.order_date, f.order_id LIMIT 8',
        ret: 'name, order_id, order_date', order: [2,1], must: ['window','join'], kw: ['ROW_NUMBER','OVER','PARTITION BY','JOIN','LIMIT'],
        tip: 'Number orders for each account before limiting the final report.'
      }),
      task(9, 'stock-leaders', {
        ask: 'Number the items in each category by quantity in stock, highest first. Break ties by lower item ID. Show category, item ID, name, quantity and row number for the first two items per category. Sort by category and row number.',
        sql: `SELECT category, item_id, name, stock_qty, stock_position
FROM (
  SELECT category, item_id, name, stock_qty,
    ROW_NUMBER() OVER (PARTITION BY category ORDER BY stock_qty DESC, item_id) AS stock_position
  FROM inventory_items
)
WHERE stock_position <= 2 ORDER BY category, stock_position`,
        ret: 'category, item_id, name, stock_qty, stock_position', order: [0, 4],
        must: ['window'], kw: ['ROW_NUMBER', 'OVER', 'PARTITION BY', 'ORDER BY', 'WHERE'],
        tip: 'Compute ROW_NUMBER() in an inner query. The outer query can then filter on the row number.'
      }),
      task(9, 'regional-unpaid-bills', {
        ask: 'Total unpaid balances by account in a named step. Include only invoices where the amount billed exceeds the amount paid. Match each balance to its account. Show region, tier and total balance rounded to two decimal places for each region and tier. Sort by balance descending, then region and tier A to Z.',
        sql: `WITH unpaid AS (
  SELECT account_id, SUM(amount - amount_paid) AS balance
  FROM billing_invoices WHERE amount > amount_paid GROUP BY account_id
)
SELECT c.region, c.tier, ROUND(SUM(u.balance), 2) AS unpaid_balance
FROM unpaid u JOIN customer_accounts c ON c.account_id = u.account_id
GROUP BY c.region, c.tier ORDER BY unpaid_balance DESC, c.region, c.tier`,
        ret: 'region, tier, unpaid_balance rounded to 2 places', order: [2, 0, 1],
        must: ['cte', 'groupby', 'join'], kw: ['WITH', 'SUM', 'GROUP BY', 'JOIN', 'ROUND', 'ORDER BY'],
        tip: 'The WITH step should give one row per account. Join that result to the customer accounts table to get the region and tier, then sum again.'
      }),
      task(9, 'vendor-price-check', {
        ask: 'Find each supplier’s average unit price in an inner query. Match items priced above that average to their supplier. Show supplier name, item name and unit price for the ten most expensive matches, highest first. Break ties by lower item ID.',
        sql: `SELECT v.name AS supplier_name, i.name AS item_name, i.unit_price
FROM inventory_items i JOIN suppliers v ON v.supplier_id = i.supplier_id
WHERE i.unit_price > (
  SELECT AVG(other.unit_price) FROM inventory_items other WHERE other.supplier_id = i.supplier_id
)
ORDER BY i.unit_price DESC, i.item_id LIMIT 10`,
        ret: 'supplier_name, item_name, unit_price', order: [0, 1, 2],
        must: ['subquery', 'join'], kw: ['SELECT', 'JOIN', 'WHERE', 'AVG', 'ORDER BY', 'LIMIT'],
        tip: 'Give the two uses of items different aliases. The subquery should match its supplier ID to the outer item’s supplier ID.'
      })
    ]),
    10: Object.freeze([
      task(10, 'stock-by-price-rank', {
        ask: 'In a named step, calculate each supplier’s average unit price by category. Rank suppliers in each category by unrounded average, highest first. Ties share a rank without gaps. Match suppliers to their names. Show category, supplier name, item count, average price rounded to two decimal places and rank for ranks 1 and 2. Sort by category, rank and supplier name.',
        sql: 'WITH costs AS (SELECT supplier_id, category, COUNT(*) AS n, AVG(unit_price) AS price FROM inventory_items GROUP BY supplier_id, category), ranked AS (SELECT costs.*, DENSE_RANK() OVER (PARTITION BY category ORDER BY price DESC) AS pos FROM costs) SELECT r.category, v.name, r.n, ROUND(r.price, 2), r.pos FROM ranked r JOIN suppliers v ON v.supplier_id = r.supplier_id WHERE r.pos <= 2 ORDER BY r.category, r.pos, v.name',
        ret: 'category, name, item count, rounded average unit price, rank', order: [0,4,1], must: ['cte','groupby','window','join'], kw: ['WITH','COUNT','AVG','DENSE_RANK','OVER','JOIN'],
        tip: 'Rank one summarized row per supplier and category. Round the unit price only when displaying it.'
      }),
      task(10, 'order-sequence', {
        ask: 'For accounts with at least three orders, find the previous order date in a named step. Work in ascending order by date and then order ID for each account. Exclude the first order per account. Match orders to accounts. Show account name, order ID, date and previous date for the ten latest orders, newest first. Break ties by higher order ID.',
        sql: 'WITH history AS (SELECT account_id, order_id, order_date, COUNT(*) OVER (PARTITION BY account_id) AS n, LAG(order_date) OVER (PARTITION BY account_id ORDER BY order_date, order_id) AS prior FROM sales_orders) SELECT c.name, h.order_id, h.order_date, h.prior FROM history h JOIN customer_accounts c ON h.account_id = c.account_id WHERE h.n >= 3 AND h.prior IS NOT NULL ORDER BY h.order_date DESC, h.order_id DESC LIMIT 10',
        ret: 'name, order_id, order_date, preceding date', order: [2,1], must: ['cte','join','window'], kw: ['WITH','COUNT','LAG','OVER','PARTITION BY','JOIN'],
        tip: 'Use an unordered window count for the account’s full history and an ordered window for LAG.'
      }),
      task(10, 'regional-shippers', {
        ask: 'Match ‘Shipped’ orders to accounts. Rank accounts with shipments in each region by order count, highest first. Ties share a rank without gaps. Show region, account ID, name, shipped order count and rank for ranks 1 and 2. Sort by region, rank and account ID.',
        sql: `WITH counts AS (
  SELECT account_id, COUNT(*) AS shipped_orders
  FROM sales_orders WHERE status = 'Shipped' GROUP BY account_id
), ranks AS (
  SELECT c.region, c.account_id, c.name, n.shipped_orders,
    DENSE_RANK() OVER (PARTITION BY c.region ORDER BY n.shipped_orders DESC) AS region_rank
  FROM counts n JOIN customer_accounts c ON c.account_id = n.account_id
)
SELECT region, account_id, name, shipped_orders, region_rank
FROM ranks WHERE region_rank <= 2 ORDER BY region, region_rank, account_id`,
        ret: 'region, account_id, name, shipped_orders, region_rank', order: [0, 4, 1],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'GROUP BY', 'JOIN', 'DENSE_RANK', 'OVER', 'PARTITION BY'],
        tip: 'Count first, then rank those counts within each region. Use DENSE_RANK() without the ID inside its ORDER BY, so tied counts stay tied.'
      }),
      task(10, 'monthly-sales-change', {
        ask: 'Match ‘Shipped’ orders to their lines. For each month with shipments, show the order month (YYYY-MM), net sales and the change from the previous month with sales. Total the line values after discounts. Round both amounts to two decimal places. Leave the first change missing and sort by month, earliest first.',
        sql: `WITH months AS (
  SELECT SUBSTR(o.order_date, 1, 7) AS month,
    SUM(l.qty * l.unit_price * (1 - l.discount)) AS sales
  FROM sales_orders o JOIN sales_order_lines l ON l.order_id = o.order_id
  WHERE o.status = 'Shipped' GROUP BY SUBSTR(o.order_date, 1, 7)
)
SELECT month, ROUND(sales, 2) AS sales,
  ROUND(sales - LAG(sales) OVER (ORDER BY month), 2) AS change
FROM months ORDER BY month`,
        ret: 'month (YYYY-MM), amount, change', order: [0],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'SUBSTR', 'SUM', 'LAG', 'OVER', 'ROUND'],
        tip: 'Make one row per month before comparing. LAG(amount) can read the previous total and returns NULL for the first month.'
      }),
      task(10, 'vendor-stock-share', {
        ask: 'Match items with a discontinued flag of 0 to their suppliers. For each supplier, total the stock on hand at unit cost. Show supplier ID, name, stock value and share of all active stock value as a percentage. Round both figures to two decimal places. Show only the eight suppliers with the highest stock values, highest first. Break ties by lower supplier ID.',
        sql: `WITH station_load AS (
  SELECT supplier_id, SUM(stock_qty * unit_cost) AS base_load
  FROM inventory_items WHERE discontinued = 0 GROUP BY supplier_id
)
SELECT v.supplier_id, v.name, ROUND(s.base_load, 2) AS base_load,
  ROUND(100.0 * s.base_load / SUM(s.base_load) OVER (), 2) AS stock_percent
FROM station_load s JOIN suppliers v ON s.supplier_id = v.supplier_id
ORDER BY s.base_load DESC, v.supplier_id LIMIT 8`,
        ret: 'supplier_id, name, base_load, stock_percent', order: [2, 0],
        must: ['groupby', 'join', 'window'], kw: ['WITH', 'SUM', 'GROUP BY', 'JOIN', 'OVER', 'ROUND'],
        tip: 'SUM(base_load) OVER () can put the grand total beside every supplier’s total. Apply the top-eight limit after calculating the shares.'
      }),
      task(10, 'repeated-late-payments', {
        ask: 'In a named step, put each account’s payments in order by payment date and then invoice ID, both ascending. Match consecutive late payments to the account. Both payments must be after their due dates. Show account name, current invoice ID, payment date and previous invoice ID for the eight most recent pairs, newest first. Break ties by higher invoice ID.',
        sql: `WITH payments AS (
  SELECT account_id, invoice_id, paid_date, due_date,
    LAG(invoice_id) OVER (PARTITION BY account_id ORDER BY paid_date, invoice_id) AS previous_id,
    LAG(paid_date > due_date) OVER (PARTITION BY account_id ORDER BY paid_date, invoice_id) AS previous_late
  FROM billing_invoices WHERE paid_date IS NOT NULL
)
SELECT c.name, p.invoice_id, p.paid_date, p.previous_id
FROM payments p JOIN customer_accounts c ON c.account_id = p.account_id
WHERE p.paid_date > p.due_date AND p.previous_late = 1
ORDER BY p.paid_date DESC, p.invoice_id DESC LIMIT 8`,
        ret: 'name, invoice_id, paid_date, previous_id', order: [2, 1],
        must: ['cte', 'join', 'window'], kw: ['WITH', 'LAG', 'OVER', 'PARTITION BY', 'ORDER BY'],
        tip: 'Keep all paid invoices when calculating LAG. Filter late pairs afterwards, or you could skip an on-time invoice between them.'
      })
    ])
  };

  // The pool is stable across a resumed prompt, even if its seed is a string ID.
  const empty = Object.freeze([]);
  const learning = typeof Learning === 'undefined' ? require('./learning.js') : Learning;
  for (const circle of [9,10]) pools[circle] = Object.freeze([...learning.pool(circle), ...pools[circle]]);
  const tasks = circle => circle === 9 || circle === 10 ? pools[circle] : empty;
  function next(circle, seed = 0, presented = []) {
    const all = tasks(circle);
    const oldest = Math.min(...all.map(t=>presented.lastIndexOf(t.sql)));
    const eligible = all.filter(t=>presented.lastIndexOf(t.sql)===oldest);
    const current = eligible.filter(t=>t.northline);
    const pool = current.length ? current : eligible;
    if (!pool.length) return null;
    let hash = 2166136261;
    for (const char of String(seed)) hash = Math.imul(hash ^ char.codePointAt(0), 16777619);
    return pool[(hash >>> 0) % pool.length];
  }

  return { tasks, next };
})();
if (typeof module !== 'undefined') module.exports = AdvancedSQL;
