/* Scratch data for dojo forms. No practice task queries a game or sandbox database. */
const PracticeBank = (() => {
  const seedBank = typeof PracticeBankData === 'undefined' ? require('./practice_bank_data.js') : PracticeBankData;
  const definitions = {
    sales_staff: "CREATE TABLE sales_staff (staff_id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, manager_id INTEGER, hire_date TEXT NOT NULL, monthly_salary REAL NOT NULL);",
    customer_accounts: "CREATE TABLE customer_accounts (account_id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, region TEXT NOT NULL, tier TEXT NOT NULL, credit_limit REAL NOT NULL, opened_date TEXT NOT NULL, rep_id INTEGER);",
    suppliers: "CREATE TABLE suppliers (supplier_id INTEGER PRIMARY KEY, name TEXT NOT NULL, market TEXT NOT NULL, lead_time_days INTEGER NOT NULL, rating INTEGER NOT NULL);",
    inventory_items: "CREATE TABLE inventory_items (item_id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, unit_cost REAL NOT NULL, unit_price REAL NOT NULL, stock_qty INTEGER NOT NULL, reorder_point INTEGER NOT NULL, supplier_id INTEGER NOT NULL, discontinued INTEGER NOT NULL DEFAULT 0);",
    sales_orders: "CREATE TABLE sales_orders (order_id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL, order_date TEXT NOT NULL, status TEXT NOT NULL, rep_id INTEGER NOT NULL);",
    sales_order_lines: "CREATE TABLE sales_order_lines (order_id INTEGER NOT NULL, line_no INTEGER NOT NULL, item_id INTEGER NOT NULL, qty INTEGER NOT NULL, unit_price REAL NOT NULL, discount REAL NOT NULL DEFAULT 0, PRIMARY KEY (order_id, line_no));",
    billing_invoices: "CREATE TABLE billing_invoices (invoice_id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, account_id INTEGER NOT NULL, invoice_date TEXT NOT NULL, due_date TEXT NOT NULL, amount REAL NOT NULL, amount_paid REAL NOT NULL DEFAULT 0, paid_date TEXT);",
    purchase_orders: "CREATE TABLE purchase_orders (purchase_id INTEGER PRIMARY KEY, supplier_id INTEGER NOT NULL, order_date TEXT NOT NULL, expected_date TEXT NOT NULL, received_date TEXT, status TEXT NOT NULL);",
    purchase_order_lines: "CREATE TABLE purchase_order_lines (purchase_id INTEGER NOT NULL, line_no INTEGER NOT NULL, item_id INTEGER NOT NULL, qty INTEGER NOT NULL, unit_cost REAL NOT NULL, PRIMARY KEY (purchase_id, line_no));"
  };
  const quote = value => value == null ? 'NULL' : typeof value === 'number' ? String(value) : "'" + value.replace(/'/g, "''") + "'";
  const setupFor = (table, rows) => definitions[table] +
    (rows.length ? '\nINSERT INTO '+table+' VALUES '+rows.map(row => '('+row.map(quote).join(',')+')').join(',')+';' : '');
  const data = seedBank.create();
  const scripts = Object.fromEntries(Object.entries(data).map(([table,rows]) => [table, setupFor(table,rows)]));
  const tableNames = Object.keys(scripts);
  const columns = Object.fromEntries(Object.entries(definitions).map(([table, statement]) => [
    table, [...statement.matchAll(/(?:\(|, )([a-z_]+) (?:TEXT|INTEGER|REAL)\b/g)].map(match => match[1]),
  ]));
  const referenced = (statement, candidates) => candidates.filter(table => new RegExp('\\b'+table+'\\b','i').test(statement));

  function attach(task) {
    if (!task || task.practiceSetup || task.readScript || task.curriculum) return task;
    const sources = referenced([task.sql, task.check, task.setup].join(' '), tableNames);
    const local = [...(task.setup || '').matchAll(/\bCREATE TABLE (\w+)\b/gi)].map(match => match[1]);
    const tables = [...new Set([...sources, ...local])];
    const localColumns = Object.fromEntries(local.map(table => {
      const info = new RegExp('CREATE TABLE '+table+'\\s*\\(([^;]+)', 'i').exec(task.setup)?.[1] || '';
      return [table, [...info.matchAll(/(?:^|,\s*)([a-z_]+)\s+(?:TEXT|INTEGER|REAL)\b/gi)].map(match => match[1])];
    }));
    const script = sources.map(table => scripts[table]).concat(task.setup || []).join('\n');
    return {...task, bankForm:true,
      tables, columns:{...Object.fromEntries(sources.map(table => [table,columns[table]])),...localColumns},
      practiceSetup:script || 'PRAGMA foreign_keys = ON;', schemaOnly:true};
  }

  function example(body, code, output) {
    const sample = attach({sql:code});
    return {body, code, example:output, practiceSetup:sample.practiceSetup, bankForm:true};
  }

  return { attach, example, tableNames };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PracticeBank;
