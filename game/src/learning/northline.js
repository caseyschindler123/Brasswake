/* The same snapshot backs exercises, field pickers, previews and the sandbox.
   Each compact exercise names the sample as its scope. Posted invoice headers
   and lines share a document boundary even when the last document has ties. */
const Northline = (() => {
  const data = typeof NorthlineData === 'undefined' ? require('./northline_data.js') : NorthlineData;
  const tables = Object.keys(data);
  const guide = Object.fromEntries(tables.map(name => [name, data[name].guide]));
  const columns = Object.fromEntries(tables.map(name => [name, Object.keys(guide[name].fields)]));
  const quote = name => '[' + name + ']';
  const version = 'northline-20261231-v1';
  const samples = {
    'Sales Invoice Header': '[No.]', 'Sales Invoice Line': '[Document No.]',
    'Sales Shipment Header': '[No.]', 'Sales Shipment Line': '[Document No.]',
    'Purch. Inv. Header': '[No.]', 'Purch. Inv. Line': '[Document No.]',
    'Purch. Rcpt. Header': '[No.]', 'Purch. Rcpt. Line': '[Document No.]'
  };
  // Hidden checks use a different slice, including ties, missing dates and
  // records whose apparent dependencies on the example data no longer hold.
  const changes = {
    Location: "INSERT INTO Location VALUES ('SFO','Bay distribution center');",
    Customer: "INSERT INTO Customer VALUES ('C9000','Cedar & Co','Seattle','15D','WEST',0);",
    Vendor: "INSERT INTO Vendor VALUES ('V9000','City Office Systems','Seattle','15D','WEST');",
    Item: "INSERT INTO Item VALUES ('IT9000','Monitor cable','Inventory','BOX','V0001','FIFO',11,0,15,0);",
    'G/L Account': "INSERT INTO [G/L Account] VALUES ('4100','Service sales','Posting','Income Statement','Income');",
    Dimension: "INSERT INTO Dimension VALUES ('TEAM','Team');",
    'Dimension Value': "INSERT INTO [Dimension Value] VALUES ('TEAM','ONLINE','Online',5);",
    'Sales Line': "UPDATE [Sales Line] SET [Outstanding Quantity]=0, [Quantity Shipped]=Quantity WHERE [Document No.]='SO0702';",
    'Purchase Line': "UPDATE [Purchase Line] SET [Outstanding Quantity]=0, [Quantity Received]=Quantity WHERE [Document No.]='PO0702';",
    'Cust. Ledger Entry': "INSERT INTO [Cust. Ledger Entry] VALUES (90001,'C0001','2026-01-01','Invoice','SI9001',NULL,1,''),(90002,'C0001','2026-01-01','Invoice','SI9002','2026-01-31',1,'');",
    'Vendor Ledger Entry': "INSERT INTO [Vendor Ledger Entry] VALUES (90003,'V0001','2026-01-01','Invoice','PI9001',NULL,1,''),(90004,'V0001','2026-01-01','Invoice','PI9002','2026-01-31',1,'');"
  };
  const scripts = new Map();
  function script(name, sample, held) {
    if (!tables.includes(name)) throw new Error('Unknown Northline table');
    const key = [name, sample, held].join('|');
    if (scripts.has(key)) return scripts.get(key);
    const {schema, records} = data[name];
    const field = samples[name];
    const start = sample && held && records.length > 12 ? 6 : 0;
    const end = sample ? start + 6 : records.length;
    const values = records.slice(start, end).join(',');
    let sql = schema + '\nINSERT INTO ' + quote(name) + ' VALUES ' + values + ';';
    if (sample && field) {
      // A posted sales document can have three lines. Up to 24 complete documents.
      const first = start ? 25 : 1, last = first + 23;
      sql = schema + '\nINSERT INTO ' + quote(name) + ' VALUES ' + records.slice(0,12).join(',') +
        '; DELETE FROM ' + quote(name) + ' WHERE CAST(substr(' + field + ',3) AS INTEGER) NOT BETWEEN ' + first + ' AND ' + last + ';';
    }
    if (held) {
      if (changes[name]) sql += '\n' + changes[name];
      else if (field && start===0) sql += '\nDELETE FROM ' + quote(name) + ' WHERE rowid=2;';
      else if (!field && !start) sql += '\nDELETE FROM ' + quote(name) + ' WHERE rowid=2;';
      else if (!sample) sql += '\nDELETE FROM ' + quote(name) + ' WHERE rowid%17=0;';
    }
    scripts.set(key, sql);
    return sql;
  }
  function setup(names = tables, {sample = false, held = false} = {}) {
    if (!Array.isArray(names) || !names.length) throw new Error('Missing Northline fixture');
    return [...new Set(names)].map(name => script(name, sample, held)).join('\n');
  }
  return {tables, columns, guide, quote, setup, version};
})();
if (typeof module !== 'undefined') module.exports = Northline;
