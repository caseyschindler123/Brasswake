/* Synthetic training cards with ties, blanks and known boundary cases. */
const PracticeBankData = (() => {
  const TODAY = '2026-06-30';
  const CITIES = { Seattle: 'Coast', Portland: 'Coast', Tacoma: 'Coast', Denver: 'Midlands', Omaha: 'Midlands', Minneapolis: 'North', Duluth: 'North' };
  const CATS = ['Hardware', 'Safety', 'Cleaning', 'Breakroom', 'Materials', 'Tools'];
  const TIERS = ['Bronze', 'Silver', 'Gold'];
  const SALES_REPS = [3, 4, 5, 6, 7];

  const SALES_STAFF = [
    [1, 'Alex Morgan', 'Manager', null, '2012-03-14', 9800],
    [2, 'Taylor Chen', 'Manager', 1, '2014-09-01', 6400],
    [3, 'Jordan Patel', 'Sales Rep', 2, '2016-05-20', 4100],
    [4, 'Riley Davis', 'Sales Rep', 2, '2018-02-11', 3900],
    [5, 'Casey Kim', 'Sales Rep', 2, '2019-11-04', 3850],
    [6, 'Morgan Reed', 'Sales Rep', 2, '2022-06-27', 3300],
    [7, 'Sam Rivera', 'Sales Rep', 2, '2025-08-18', 2900],
    [8, 'Avery Nguyen', 'Associate', 1, '2013-07-30', 5600],
    [9, 'Jamie Brooks', 'Associate', 8, '2024-01-15', 2400],
    [10, 'Drew Miller', 'Associate', 1, '2015-04-02', 6100],
    [11, 'Cameron Ross', 'Associate', 10, '2021-10-12', 2800],
    [12, 'Robin Shaw', 'Associate', 8, '2017-12-05', 4300]
  ];
  const SUPPLIERS = [
    [1, 'Atlas Distribution', 'West', 45, 4],
    [2, 'Harbor Wholesale', 'West', 60, 3],
    [3, 'Summit Packaging', 'Midwest', 30, 5],
    [4, 'Metro Supply', 'South', 21, 4],
    [5, 'CrossTown Industrial', 'South', 28, 2],
    [6, 'Valley Logistics', 'East', 35, 3],
    [7, 'Pacific Trade Group', 'Pacific', 7, 5],
    [8, 'Northline Products', 'North', 14, 4]
  ];

  const INVENTORY_ITEMS = [
    ['Iron Mounting Bracket', 'Hardware', 1, 14], ['Steel Shelf Rail', 'Hardware', 1, 38], ['Aluminum Cable Tray', 'Hardware', 3, 22], ['Iron Corner Brace', 'Hardware', 1, 11],
    ['Fastener Kit', 'Hardware', 3, 4], ['Anchor Bolt Set', 'Hardware', 1, 16], ['Steel Utility Blade', 'Hardware', 1, 9], ['Industrial Hinge Set', 'Hardware', 2, 55],
    ['Work Gloves', 'Safety', 6, 18], ['Hard Hat', 'Safety', 1, 21], ['Safety Jacket', 'Safety', 1, 72], ['Face Shield', 'Safety', 1, 26],
    ['High-Visibility Vest', 'Safety', 3, 15], ['Protective Boots', 'Safety', 1, 24], ['Safety Goggles', 'Safety', 3, 8], ['Ear Defenders', 'Safety', 6, 31],
    ['Hand Sanitizer', 'Cleaning', 4, 6], ['Surface Cleaner', 'Cleaning', 4, 19], ['Stain Remover', 'Cleaning', 4, 7], ['Glass Cleaner', 'Cleaning', 4, 5],
    ['Floor Degreaser', 'Cleaning', 5, 13], ['Disinfectant Spray', 'Cleaning', 5, 17], ['Dish Soap', 'Cleaning', 4, 4], ['Fabric Cleaner', 'Cleaning', 5, 9],
    ['Paper Cups', 'Breakroom', 8, 3], ['Coffee Beans', 'Breakroom', 7, 12], ['Dried Fruit', 'Breakroom', 8, 5], ['Snack Pack', 'Breakroom', 8, 7],
    ['Sparkling Water', 'Breakroom', 7, 10], ['Coffee Filters', 'Breakroom', 7, 2], ['Oat Biscuits', 'Breakroom', 8, 6], ['Black Tea', 'Breakroom', 8, 4],
    ['Cotton Roll', 'Materials', 4, 8], ['Rubber Gasket', 'Materials', 2, 3], ['Copper Foil', 'Materials', 2, 27], ['Iron Washers', 'Materials', 2, 2],
    ['Packaging Foam', 'Materials', 4, 15], ['Epoxy Resin', 'Materials', 3, 11], ['Silica Sand', 'Materials', 2, 6], ['Carbon Fiber Sheet', 'Materials', 2, 64],
    ['Iron Pry Bar', 'Tools', 1, 5], ['Rope Coil', 'Tools', 3, 3], ['Utility Lighter', 'Tools', 7, 2], ['Steel Socket Set', 'Tools', 1, 12],
    ['Canvas Tool Bag', 'Tools', 3, 20], ['LED Work Light', 'Tools', 1, 7], ['Measuring Tape', 'Tools', 2, 14], ['Sharpening Stone', 'Tools', 2, 1]
  ];
  const UNUSED = [8, 22, 40, 47];
  const DISCONTINUED = [22, 40, 31];
  const ACCOUNTS = [
    ['Beacon Office Supply', 'Seattle'], ['Seattle Supply 2', 'Seattle'], ['Seattle Supply 3', 'Seattle'], ['Seattle Supply 4', 'Seattle'],
    ['Seattle Supply 5', 'Seattle'], ['Seattle Supply 6', 'Seattle'], ['The Portland Supply 7', 'Portland'], ['Portland Supply 8', 'Portland'],
    ['Portland Supply 9', 'Portland'], ['Portland Supply 10', 'Portland'], ['Portland Supply 11', 'Portland'], ['Tacoma Supply 12', 'Tacoma'],
    ['The Tacoma Supply 13', 'Tacoma'], ['Tacoma Supply 14', 'Tacoma'], ['Tacoma Supply 15', 'Tacoma'], ['Tacoma Supply 16', 'Tacoma'],
    ['Denver Supply 17', 'Denver'], ['Denver Supply 18', 'Denver'], ['The Denver Supply 19', 'Denver'], ['Denver Supply 20', 'Denver'],
    ['Denver Supply 21', 'Denver'], ['Denver Supply 22', 'Denver'], ['Omaha Supply 23', 'Omaha'], ['Omaha Supply 24', 'Omaha'],
    ['The Omaha Supply 25', 'Omaha'], ['Omaha Supply 26', 'Omaha'], ['Omaha Supply 27', 'Omaha'], ['Minneapolis Supply 28', 'Minneapolis'],
    ['Minneapolis Supply 29', 'Minneapolis'], ['Minneapolis Supply 30', 'Minneapolis'], ['The Minneapolis Supply 31', 'Minneapolis'], ['Duluth Supply 32', 'Duluth'],
    ['Duluth Supply 33', 'Duluth'], ['Duluth Supply 34', 'Duluth'], ['Duluth Supply 35', 'Duluth'], ['Duluth Supply 36', 'Duluth']
  ];
  const NO_ORDERS = [16, 27, 36];
  const NO_REP = [6, 16, 24, 33];

  function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const D0 = Date.UTC(2025, 0, 1) / 864e5;
  const iso = d => new Date(d * 864e5).toISOString().slice(0, 10);
  const dnum = s => Date.parse(s + 'T00:00:00Z') / 864e5;

  function create() {
    const r = rng(20260630), ri = (a, b) => a + Math.floor(r() * (b - a + 1)), pick = a => a[Math.floor(r() * a.length)];
    const T = { sales_staff: SALES_STAFF.map(e => e.slice()), suppliers: SUPPLIERS.map(v => v.slice()), customer_accounts: [], inventory_items: [], sales_orders: [], sales_order_lines: [], billing_invoices: [], purchase_orders: [], purchase_order_lines: [] };
    const today = dnum(TODAY);

    ACCOUNTS.forEach(([name, city], i) => {
      const id = i + 1, tier = TIERS[[0, 0, 0, 1, 1, 1, 1, 2, 2][ri(0, 8)]];
      const limit = (tier === 'Gold' ? ri(12, 24) : tier === 'Silver' ? ri(5, 12) : ri(1, 5)) * 500;
      const joined = NO_ORDERS.includes(id) ? iso(today - ri(3, 25)) : iso(dnum('2019-01-01') + ri(0, 2300));
      T.customer_accounts.push([id, name, city, CITIES[city], tier, limit, joined, NO_REP.includes(id) ? null : pick(SALES_REPS.slice(0, 4))]);
    });
    T.customer_accounts[1][7] = 7; T.customer_accounts[18][7] = 7; T.customer_accounts[29][7] = 7;

    const stock_qty = []; for (let i = 0; i < INVENTORY_ITEMS.length; i++) stock_qty.push(7 + i * 9 + ri(0, 6));
    for (let i = stock_qty.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [stock_qty[i], stock_qty[j]] = [stock_qty[j], stock_qty[i]]; }
    const seenPrice = new Set();
    INVENTORY_ITEMS.forEach(([name, cat, station, base], i) => {
      const id = i + 1, unitCost = Math.round((base + r() * base * 0.2) * 100) / 100;
      let unitPrice = Math.round(unitCost * (1.3 + r() * 0.8) * 5) / 5; while (seenPrice.has(unitPrice)) unitPrice = Math.round((unitPrice + 0.2) * 5) / 5; seenPrice.add(unitPrice);
      let stockQty = stock_qty[i]; const reorderPoint = ri(4, 16) * 10;
      if (id === 18 || id === 35) stockQty = 0;
      T.inventory_items.push([id, name, cat, unitCost, unitPrice, stockQty, reorderPoint, station, DISCONTINUED.includes(id) ? 1 : 0]);
    });

    const available = T.inventory_items.filter(it => !UNUSED.includes(it[0]));
    const accountsByTier = []; T.customer_accounts.forEach(c => { if (NO_ORDERS.includes(c[0])) return; const w = c[4] === 'Gold' ? 5 : c[4] === 'Silver' ? 3 : 1; for (let k = 0; k < w + ri(0, 2); k++) accountsByTier.push(c); });
    let orderId = 1000, invoiceId = 5000, sparse = 0; const START_DAY = dnum('2025-08-18'), r2 = rng(4242);
    const span = today - 2 - D0;
    const days = []; for (let k = 0; k < 330; k++) days.push(D0 + 4 + Math.floor(Math.pow(r(), 0.8) * (span - 4))); days.sort((a, b) => a - b);
    days.forEach(d => {
      const c = pick(accountsByTier), id = ++orderId, age = today - d;
      let rep = c[7] || pick(SALES_REPS); if (rep === 7 && d < START_DAY) rep = 3;
      let status = age <= 14 ? (r() < 0.85 ? 'Open' : 'Shipped') : age <= 32 ? (r() < 0.35 ? 'Open' : 'Shipped') : 'Shipped';
      if (r() < 0.06) status = 'Cancelled';
      T.sales_orders.push([id, c[0], iso(d), status, rep]);
      const n = ri(1, 5), used = new Set(); let total = 0;
      for (let ln = 1; ln <= n; ln++) {
        let it = pick(available); while (used.has(it[0])) it = pick(available); used.add(it[0]);
        const qty = it[4] > 60 ? ri(1, 6) : it[4] > 20 ? ri(2, 14) : ri(5, 40);
        const discount = c[4] === 'Gold' ? pick([0, 0.05, 0.1, 0.1, 0.15]) : c[4] === 'Silver' ? pick([0, 0, 0.05, 0.1]) : pick([0, 0, 0, 0.05]);
        T.sales_order_lines.push([id, ln, it[0], qty, it[4], discount]);
        total += Math.round(qty * it[4] * (1 - discount) * 100);
      }
      const sparseAccount = c[0] === 2 && d >= START_DAY;
      if (status === 'Shipped' && r() >= 0.965) { if (sparse++ % 5 && !sparseAccount) { const measuredDay = d + 1 + Math.floor(r2() * 5), finishDay = measuredDay + 4 + Math.floor(r2() * 40), amount = total / 100, settled = measuredDay + 30 < today && finishDay <= today; T.billing_invoices.push([6000 + sparse, id, c[0], iso(measuredDay), iso(measuredDay + 30), amount, settled ? amount : 0, settled ? iso(finishDay) : null]); } }
      else if (status === 'Shipped') {
        const measuredDay = d + ri(1, 5), reviewDay = measuredDay + 30, amount = total / 100;
        let settled = null, settledLoad = 0;
        const longSettle = c[0] % 7 === 3;
        if (reviewDay < today) { if (r() < (longSettle ? 0.6 : 0.9)) { settled = measuredDay + (longSettle ? ri(25, 70) : ri(4, 44)); if (settled > today) settled = null; } }
        else if (r() < 0.3) { settled = measuredDay + ri(3, 20); if (settled > today) settled = null; }
        if (settled) settledLoad = amount; else if (r() < 0.12) settledLoad = Math.round(amount * pick([0.25, 0.5]) * 100) / 100;
        ++invoiceId; if (!sparseAccount) T.billing_invoices.push([invoiceId, id, c[0], iso(measuredDay), iso(reviewDay), amount, settledLoad, settled ? iso(settled) : null]);
      }
    });

    let purchaseId = 700;
    for (let k = 0; k < 52; k++) {
      const v = pick(T.suppliers), d = D0 + ri(0, span - 3), exp = d + v[3];
      let status = 'Open', rec = null;
      if (r() < 0.05) status = 'Cancelled';
      else if (exp < today - 18 || (exp < today && r() < 0.5)) { const late = v[4] >= 5 ? ri(-4, 2) : v[4] >= 4 ? ri(-3, 9) : ri(-2, 24); rec = Math.min(exp + late, today - 1); status = 'Received'; }
      const id = ++purchaseId; T.purchase_orders.push([id, v[0], iso(d), iso(exp), rec ? iso(rec) : null, status]);
      const mine = T.inventory_items.filter(it => it[7] === v[0]), n = Math.min(mine.length, ri(2, 4)), used = new Set();
      for (let ln = 1; ln <= n; ln++) { let it = pick(mine); while (used.has(it[0])) it = pick(mine); used.add(it[0]); T.purchase_order_lines.push([id, ln, it[0], ri(2, 20) * 10, it[3]]); }
    }
    T.purchase_orders.sort((a, b) => a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : a[0] - b[0]);
    const remap = {}; T.purchase_orders.forEach((p, i) => { remap[p[0]] = 701 + i; p[0] = 701 + i; });
    T.purchase_order_lines.forEach(l => { l[0] = remap[l[0]]; }); T.purchase_order_lines.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return T;
  }
  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = PracticeBankData;
