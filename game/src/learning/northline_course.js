/* Business-only content. Selection and evidence live in Learning, settlement
   belongs to the activity. Cases are versioned independently of player saves. */
const NorthlineCourse = (() => {
  const company = typeof Northline === 'undefined' ? require('./northline.js') : Northline;
  const q = company.quote;
  // Keep the three regional teachers. Each family belongs to one teacher.
  const teachers = [
    [['Reading a record', '0a select', '0b select']],
    [['Queues and missing values', '1a filter', '1b null'], ['Combining conditions', '1c boolean'], ['Sorting and limits', '1d sort limit']],
    [['Lists and ranges', '2a in between'], ['Text and distinct values', '2b like distinct text'], ['Calculations and dates', '2c arithmetic alias', '2d date']],
    [['Measuring and labeling rows', '3a agg', '3c case'], ['Groups and averages', '3d safe-math rounding'], ['Filtering groups', '3b group having']],
    [['Keys and aliases', '4a join relation-alias'], ['Unmatched rows and repeated keys', '4b outer', '4c join group'], ['Two roles for one table', '4d self']],
    [['Values from a subquery', '5a sub'], ['Checking for matches', '5b exists'], ['Summaries and comparisons', '5c derived', '5d correlated']],
    [['Named steps', '6a cte'], ['Combining sources', '6b union'], ['Reconciliation and exceptions', '6c cte join', '6d coalesce']],
    [['Partitions and ranking', '7a window partition', '7b rank'], ['Adjacent observations', '7c lag'], ['Running and moving totals', '7d frame']],
    [['Keys and constraints', '8a create constraints'], ['Safe changes', '8b insert delete', '8c update transaction'], ['Reports and access paths', '8d view', '8e index']]
  ];
  const families = [];
  const curriculum = teachers.map((groups,circle) => groups.map(([title,...definitions],i) => {
    const skills = new Set();
    for (const def of definitions) {
      const [id,...concepts] = def.split(' ');
      families.push({id, circle, concepts, title, specialist:circle ? circle+'.'+i : 'intro'});
      for (const skill of concepts) skills.add(skill);
    }
    return [title,...skills];
  }));
  // Teach grouping before filtering groups, with separate practice bouts.
  curriculum[3][1].push('group');
  curriculum[3][2] = ['Filtering groups','having'];
  const forms = [];
  function add(family, context, variant, names, ask, ret, sql, opts={}) {
    const group = families.find(f=>f.id===family);
    const r = group?.circle ?? Number(family);
    const id = 'northline.1.'+family+'.'+context+'.'+variant;
    const tables = [...new Set(names)];
    const columns = Object.fromEntries(tables.map(t=>[t,company.columns[t]]));
    const {sample=true, setup='', extra={}, transfer:reserved=false, ...details}=opts;
    // Keep alternate methods available to study, reserving distinct cases
    // from both sides of the business for transfer and delayed checks.
    const transfer=reserved && (r>=9 || r===0 || family==='1b' || family==='1a' ||
      ['sales','purchases','shipments','receipts'].includes(context));
    const script = held => (tables.length ? company.setup(tables,{sample,held})+'\n' : '') + setup +
      (held ? opts.probe || '' : '');
    const fixture = company.version + (sample ? '.sample' : '.full');
    const tip = tables.map(t=>company.guide[t].row+' in '+q(t)).join('. ');
    forms.push({
      id, revision:1, family, r, context, variant, transfer, fixture, northline:true, bankForm:true, schemaOnly:true,
      title:group?.title || 'Northline reporting project', specialist:group?.specialist,
      kind:'read', tables:[...tables,...Object.keys(extra)], columns:{...columns,...extra},
      ask,
      sql, ret, tip, kw:['SELECT','FROM'], length:sql.length>210 ? 'project' : 'short',
      practiceSetup:script(false), checkSetup:script(true), ...details
    });
  }

  // A header identifies a posted document. A line also needs a line number.
  const streams = [
    ['sales','Sales Invoice Header','Sales Invoice Line','Sell-to Customer No.','Unit Price','sales invoice'],
    ['purchases','Purch. Inv. Header','Purch. Inv. Line','Buy-from Vendor No.','Direct Unit Cost','purchase invoice'],
    ['shipments','Sales Shipment Header','Sales Shipment Line','Sell-to Customer No.',null,'shipment'],
    ['receipts','Purch. Rcpt. Header','Purch. Rcpt. Line','Buy-from Vendor No.',null,'receipt'],
    ['credits','Sales Cr.Memo Header','Sales Cr.Memo Line','Sell-to Customer No.','Unit Price','sales credit memo'],
    ['returns','Purch. Cr. Memo Hdr.','Purch. Cr. Memo Line','Buy-from Vendor No.','Direct Unit Cost','purchase credit memo'],
    ['orders','Sales Header','Sales Line','Sell-to Customer No.','Unit Price','sales order'],
    ['procurement','Purchase Header','Purchase Line','Buy-from Vendor No.','Direct Unit Cost','purchase order']
  ];
  const master = [
    ['Customer','Name','City','customer names','name and city of each customer'],
    ['Vendor','City','Name','vendor city names','city and name of each vendor'],
    ['Item','Description','Unit Price','item descriptions','description and unit price of each item'],
    ['Location','Code','Name','location codes','code and name of each location'],
    ['G/L Account','Name','Account Category','G/L account names','name and category of each G/L account'],
    ['Dimension','Name','Code','dimension names','name and code of each dimension'],
    ['Dimension Value','Code','Name','dimension value codes','code and name of each dimension value'],
    ['Sales Header','No.','Shipment Date','sales order numbers','order number and shipment date for each sales order'],
    ['Purchase Header','No.','Order Date','purchase order numbers','order number and order date for each purchase order'],
    ['Sales Invoice Header','Due Date','No.','sales invoice due dates','due date and invoice number for each sales invoice'],
    ['Purch. Inv. Header','No.','Vendor Invoice No.','internal purchase invoice numbers','internal invoice number and vendor invoice number for each purchase invoice']
  ];
  master.forEach(([table,a,b,values,pair],i)=>{
    const context = 'export'+i, transfer=i>=9, t=q(table);
    const key=company.guide[table].key;
    const unique=key.length===1 && key[0]===a;
    add('0a',context,'field',[table],`List all ${values}${unique?'':', including duplicates'}.`,a,'SELECT '+q(a)+' FROM '+t,{transfer});
    add('0a',context,'pair',[table],`Show the ${pair}.`,a+', '+b,
      'SELECT '+q(a)+', '+q(b)+' FROM '+t,{transfer});
    add('0b',context,'whole',[table],`Show every row and column in the ${table} table without listing the columns one by one.`,'all columns',
      'SELECT * FROM '+t,{transfer,must:['wildcard']});
    if (i<9) add('0b',context,'qualified',[table],`Show every row and column in the ${table} table. Name the source table when asking for all its columns.`,'all columns',
      'SELECT '+t+'.* FROM '+t,{transfer:false,must:['qualified']});
  });

  for (const side of ['customer','vendor']) {
    const ledger=side==='customer' ? 'Cust. Ledger Entry' : 'Vendor Ledger Entry';
    const t=q(ledger), owner=side==='customer'?'[Customer No.]':'[Vendor No.]';
    const due = [
      ['[Document No.]','document number'],
      [owner+', [Entry No.]',side+' number and entry number'],
      ['[Posting Date], [Document No.]','posting date and document number'],
      ['[Entry No.], [Document Type]','entry number and document type'],
      [owner+', [Posting Date]',side+' number and posting date'],
      ['[Entry No.], '+owner+', [Posting Date]','entry number, '+side+' number and posting date']
    ];
    due.forEach(([cols,output],i)=>{
      const missing = (i%2===0)!==(side==='customer');
      const suffix = missing?' IS NULL':' IS NOT NULL';
      add('1b',side,'due'+i,[ledger],`Show the ${output} for each ${side} ledger entry ${missing?'without':'with'} a due date.`,cols,
        'SELECT '+cols+' FROM '+t+' WHERE [Due Date]'+suffix,{transfer:i>=4,tip:'Compare a missing date with IS NULL. Empty strings and missing values are different.'});
    });
    add('1d',side,'overdue',[ledger],`List the ${side} number, document number and due date for the first 5 open ${side} invoices due before 2026-12-31. An open invoice has document type ‘Invoice’ and an Open value of 1. Sort by due date, then entry number, both ascending.`,
      owner+', Document No., Due Date','SELECT '+owner+', [Document No.], [Due Date] FROM '+t+" WHERE [Document Type]='Invoice' AND [Open]=1 AND [Due Date]<'2026-12-31' ORDER BY [Due Date], [Entry No.] LIMIT 5",{sample:false,order:[2,1,0]});
  }

  streams.forEach(([context,header,line,party,price,noun],i)=>{
    const account=party==='Sell-to Customer No.'?'sell-to customer number':'buy-from vendor number';
    const h=q(header), l=q(line), who=q(party), pending=i>=6, dt=pending?'[Order Date]':'[Posting Date]';
    const site=i%2?'SEA':'PDX', other=i%2?'PDX':'SEA', desc=i%2?' DESC':'', dir=desc?'highest':'lowest';
    const key='[Document No.], [Line No.]', pair=key+', Quantity';
    const minimum=(i===4||i===5)?1:3;
    const match='h.[No.]=l.[Document No.]'+(pending?' AND h.[Document Type]=l.[Document Type]':'');
    const focus = pending ? ' Match both document type and document number.' : '';
    const numeric=price?q(price):'Quantity';
    const measure=price?price.toLowerCase():'quantity';
    const date=pending?'order date':'posting date';
    const required = {'3d':'nullif','4d':'self','5c':'derived','5d':'correlated','6d':'coalesce','7d':'frame'};
    const reg = (family,variant,from,ask,ret,sql,opts={})=>{
      const method=required[family];
      const must=method?[...opts.must||[],method]:opts.must;
      add(family,context,variant,from,ask,ret,sql,{...opts,must});
    };
    const transfer={transfer:true};
    const top=i%2?4:3;
    reg('1a','site',[line],`List the document and line numbers for ${noun} lines at ‘${site}’.`,key,
      `SELECT ${key} FROM ${l} WHERE [Location Code]='${site}'`);
    reg('1a','boundary',[line],`Show the document number, line number and quantity for each ${noun} line with at least ${minimum} ${minimum===1?'unit':'units'}.`,pair,
      `SELECT ${pair} FROM ${l} WHERE Quantity>=${minimum}`,{transfer:i>=4});
    reg('1c','combined',[line],`List the document and line numbers for ${noun} lines at ‘${site}’ with a positive quantity.`,key,
      `SELECT ${key} FROM ${l} WHERE [Location Code]='${site}' AND Quantity>0`);
    reg('1c','either',[line],`List the document and line numbers for ${noun} lines at ‘${site}’ or for item ‘IT0001’. Include a line only once if both conditions apply.`,key,
      `SELECT ${key} FROM ${l} WHERE [Location Code]='${site}' OR [No.]='IT0001'`,transfer);
    reg('1d','queue',[line],`Show the document number, line number and quantity for the ${top} ${noun} lines with the ${dir} quantities. Break ties by document number, then line number, both ascending.`,pair,
      `SELECT ${pair} FROM ${l} ORDER BY Quantity${desc}, ${key} LIMIT ${top}`,{order:[2,0,1]});
    reg('1d','ranked',[header],`Show the document number and ${date} for the ${top} most recent ${noun}s. Sort by ${date}, newest first. For the same date, show higher document numbers first.`,'No., '+dt,
      `SELECT [No.], ${dt} FROM ${h} ORDER BY ${dt} DESC, [No.] DESC LIMIT ${top}`,{order:[1,0],transfer:true});
    const itemList=i===5?['IT0006','IT0008','IT0009']:['IT0001','IT0004','IT0007'];
    reg('2a','list',[line],`List the document number, line number and item number for ${noun} lines with item ‘${itemList[0]}’, ‘${itemList[1]}’ or ‘${itemList[2]}’.`,key+', No.',
      `SELECT ${key}, [No.] FROM ${l} WHERE [No.] IN ('${itemList.join("','")}')`);
    reg('2a','range',[line],`Show the document number, line number and quantity for ${noun} lines with 1 to 30 units, inclusive.`,pair,
      `SELECT ${pair} FROM ${l} WHERE Quantity BETWEEN 1 AND 30`);
    reg('2a','exclude',[line],`List distinct item numbers from ${noun} lines with 1 to 40 units, inclusive. Exclude ‘IT0002’ and ‘IT0005’.`,'No.',
      `SELECT DISTINCT [No.] FROM ${l} WHERE Quantity BETWEEN 1 AND 40 AND [No.] NOT IN ('IT0002','IT0005')`,transfer);
    reg('2b','prefix',[line],`List distinct item numbers that start with ‘IT000’ on ${noun} lines. Show them in lowercase.`,'item number',
      `SELECT DISTINCT LOWER([No.]) FROM ${l} WHERE [No.] LIKE 'IT000%'`);
    reg('2b','suffix',[line],`For ${noun}s whose document number ends in 1, list each location code once in lowercase.`,'location code',
      `SELECT DISTINCT LOWER([Location Code]) FROM ${l} WHERE [Document No.] LIKE '%1'`,transfer);
    reg('2c','packed',[line],`For each ${noun} line, show the document number, line number and twice the quantity. Name the last column double_units.`,key+', double_units',
      `SELECT ${key}, Quantity*2 AS double_units FROM ${l}`,{labels:[null,null,'double_units']});
    if (price) reg('2c','amount',[line],`For each ${noun} line at ‘${site}’, show the document number, line number and line value. Multiply ${pending?'outstanding ':''}quantity by ${measure} and name the result value_usd.`,
      key+', value_usd',`SELECT ${key}, ${pending?'[Outstanding Quantity]':'Quantity'}*${q(price)} AS value_usd FROM ${l} WHERE [Location Code]='${site}'`,
      {labels:[null,null,'value_usd'],transfer:true});
    const period=pending?`List the months with at least one ${noun}, based on order date.`:`List the months when ${noun}s were posted.`;
    reg('2d','period',[header],`${period} Show each month once as YYYY-MM.`,'month',
      `SELECT DISTINCT strftime('%Y-%m', ${dt}) FROM ${h}`);
    reg('2d','review',[header],`Show each ${noun} number and the date 7 days after its ${date}.`,'No., review date',
      `SELECT [No.], date(${dt}, '+7 days') FROM ${h}`,transfer);
    reg('3a','volume',[line],`Show the number of ${noun} lines at ‘${site}’ and their total quantity in one row.`,'count, units',
      `SELECT COUNT(*), SUM(Quantity) FROM ${l} WHERE [Location Code]='${site}'`);
    reg('3a','bounds',[line],`Show the lowest and highest ${measure} across all ${noun} lines, in that order.`,'minimum, maximum',
      `SELECT MIN(${numeric}), MAX(${numeric}) FROM ${l}`,transfer);
    reg('3b','totals',[line],`Show the location code and total quantity for ${noun} lines at each location.`,'Location Code, units',
      `SELECT [Location Code], SUM(Quantity) FROM ${l} GROUP BY [Location Code]`,{specialist:'3.1',title:'Groups and averages'});
    reg('3b','threshold',[line],`Show the location code and total quantity for ${noun} lines at each location. Include only locations with a total of at least 3 units.`,'Location Code, units',
      `SELECT [Location Code], SUM(Quantity) FROM ${l} GROUP BY [Location Code] HAVING SUM(Quantity)>=3`,{must:['having']});
    if (!pending) reg('3b','coverage',[line],`Show the item number and line count for each item that appears on at least 2 ${noun} lines.`,'No., count',
      `SELECT [No.], COUNT(*) FROM ${l} GROUP BY [No.] HAVING COUNT(*)>=2`,transfer);
    reg('3c','label',[line],`For each ${noun} line, show the document number, line number and a location label. Use the label ‘Portland’ for ‘PDX’ and ‘Other’ everywhere else.`,key+', label',
      `SELECT ${key}, CASE WHEN [Location Code]='PDX' THEN 'Portland' ELSE 'Other' END FROM ${l}`,{must:['casewhen']});
    reg('3c','count',[line],`For every location on a ${noun} line, show the location code and count of lines for item ‘IT0001’. Show a count of 0 if no line at that location matches.`,'Location Code, count',
      `SELECT [Location Code], SUM(CASE WHEN [No.]='IT0001' THEN 1 ELSE 0 END) FROM ${l} GROUP BY [Location Code]`,{must:['casewhen'],transfer:true});
    reg('3d','mean',[line],`For each location, show its code and the average units per ${noun}. Divide total units by the distinct document count and round to 1 decimal place. Treat a count of zero as missing before dividing.`,'Location Code, units per document',
      `SELECT [Location Code], ROUND(1.0*SUM(Quantity)/NULLIF(COUNT(DISTINCT [Document No.]),0),1) FROM ${l} GROUP BY [Location Code]`);
    reg('3d','share',[line],`What percentage of all ${noun} units are at ‘${site}’? Round to 2 decimal places. Treat a total of zero as missing before dividing.`,'percentage',
      `SELECT ROUND(100.0*SUM(CASE WHEN [Location Code]='${site}' THEN Quantity ELSE 0 END)/NULLIF(SUM(Quantity),0),2) FROM ${l}`,transfer);
    reg('4a','describe',[line,'Item'],`Show the document number, line number and item description for each ${noun} line. Match each line to its item by number. Give each table a short name.`,
      key+', Description',`SELECT l.[Document No.], l.[Line No.], i.Description FROM ${l} l JOIN Item i ON i.[No.]=l.[No.]`,{must:['join']});
    reg('4a','header',[header,line],`For each ${noun} line, show the document number, line number and ${account} from the header. Give each table a short name.${focus}`,key+', '+who,
      `SELECT l.[Document No.], l.[Line No.], h.${who} FROM ${h} h JOIN ${l} l ON ${match}`,transfer);
    reg('4b','missing',[line,'Item'],`Match the full item list to ${noun} lines, keeping items without a match. List only the unmatched item numbers.`,'No.',
      `SELECT i.[No.] FROM Item i LEFT JOIN ${l} l ON l.[No.]=i.[No.] WHERE l.[Document No.] IS NULL`,{must:['leftjoin']});
    reg('4b','keep',[line,'Item'],`Show each item number and its count of ${noun} lines at ‘${site}’. Match lines to the full item list so items with no matches still show a count of 0.`,'No., count',
      `SELECT i.[No.], COUNT(l.[Line No.]) FROM Item i LEFT JOIN ${l} l ON i.[No.]=l.[No.] AND l.[Location Code]='${site}' GROUP BY i.[No.]`,{must:['leftjoin'],transfer:true});
    reg('4c','line-count',[line,header],`Group ${noun} lines by ${account}. Show the account number, count of distinct documents and total quantity.${focus}`,who+', documents, units',
      `SELECT h.${who}, COUNT(DISTINCT h.[No.]), SUM(l.Quantity) FROM ${h} h JOIN ${l} l ON ${match} GROUP BY h.${who}`);
    reg('4c','sites',[line,'Location'],`Show each location name and the number of distinct ${noun}s with lines there. Include locations with zero matches.`,'Name, documents',
      `SELECT s.Name, COUNT(DISTINCT l.[Document No.]) FROM Location s LEFT JOIN ${l} l ON s.Code=l.[Location Code] GROUP BY s.Code,s.Name`,transfer);
    if (i===6) reg('4d','pairs',[header],'Match sales orders to other orders in the same table by order date. Show each pair of order numbers once, smaller number first.','first number, second number',
      `SELECT a.[No.], b.[No.] FROM ${h} a JOIN ${h} b ON a.[Order Date]=b.[Order Date] AND a.[No.]<b.[No.]`);
    else reg('4d','pairs',[header],`Match ${noun}s to others in the same table by ${account}. Show each pair of document numbers once, smaller number first.`,'first number, second number',
      `SELECT a.[No.], b.[No.] FROM ${h} a JOIN ${h} b ON a.${who}=b.${who} AND a.[No.]<b.[No.]`);
    if (!pending) reg('4d','stores',[line],`Match ${noun} lines at ‘PDX’ to lines in the same table at ‘SEA’ by item number. List each matching item number once.`,'No.',
      `SELECT DISTINCT a.[No.] FROM ${l} a JOIN ${l} b ON a.[No.]=b.[No.] WHERE a.[Location Code]='PDX' AND b.[Location Code]='SEA'`,transfer);

    reg('5a','compare',[line],`Find the average ${measure} across all ${noun} lines in an inner query. List the document and line numbers of lines above that average.`,key,
      `SELECT ${key} FROM ${l} WHERE ${numeric}>(SELECT AVG(${numeric}) FROM ${l})`,{must:['subquery']});
    reg('5a','peak',[line],`Find the highest quantity on a single ${noun} line across all locations. Show the document and line numbers for every line with that quantity.`,key,
      `SELECT ${key} FROM ${l} WHERE Quantity=(SELECT MAX(Quantity) FROM ${l})`,transfer);
    reg('5b','absent',[line,'Item'],`For each item, check whether any ${noun} lines at ‘${site}’ include it. List the item number and description only if none do.`,'No., Description',
      `SELECT i.[No.], i.Description FROM Item i WHERE NOT EXISTS (SELECT 1 FROM ${l} l WHERE l.[No.]=i.[No.] AND l.[Location Code]='${site}')`,{must:['exists']});
    reg('5b','present',[header,line],`Check each ${noun} for a line at ‘${other}’. List its document number once if you find a match.${focus}`,'No.',
      `SELECT h.[No.] FROM ${h} h WHERE EXISTS (SELECT 1 FROM ${l} l WHERE ${match} AND l.[Location Code]='${other}')`,{must:['exists'],transfer:true});
    reg('5c','per-item',[line],`Build a table of total ${noun} quantities by item in an inner query. Show the average of these totals, excluding items with no lines.`,'average',
      `SELECT AVG(units) FROM (SELECT [No.], SUM(Quantity) AS units FROM ${l} GROUP BY [No.]) t`);
    reg('5c','largest',[line],`Build a table of line counts by ${noun} in an inner query. Show only the largest count.`,'maximum count',
      `SELECT MAX(n) FROM (SELECT [Document No.], COUNT(*) AS n FROM ${l} GROUP BY [Document No.]) t`,transfer);
    reg('5d','by-site',[line],`Find the ${noun} lines with the highest quantity at each location. For each line, check its location’s maximum in an inner query. Show the document and line numbers, including all ties.`,key,
      `SELECT a.[Document No.], a.[Line No.] FROM ${l} a WHERE Quantity=(SELECT MAX(b.Quantity) FROM ${l} b WHERE b.[Location Code]=a.[Location Code])`);
    reg('5d','first',[header],`For each ${noun}, look up the account’s earliest ${date} in an inner query. Show the ${account} and document number for every ${noun} on that date, including ties.`,who+', No.',
      `SELECT a.${who}, a.[No.] FROM ${h} a WHERE a.${dt}=(SELECT MIN(b.${dt}) FROM ${h} b WHERE b.${who}=a.${who})`,transfer);
    reg('6a','summary',[line],`In a named step, total ${noun} quantities by location. Return only the largest total.`,'units',
      `WITH totals AS (SELECT [Location Code], SUM(Quantity) AS units FROM ${l} GROUP BY [Location Code]) SELECT MAX(units) FROM totals`,{must:['cte']});
    if (![1,3,6,7].includes(i)) reg('6a','average',[line],`In a named step, count ${noun} lines per item. List the item numbers with more lines than average. Calculate the average only across items with lines.`,'No.',
      `WITH c AS (SELECT [No.], COUNT(*) AS n FROM ${l} GROUP BY [No.]) SELECT [No.] FROM c WHERE n>(SELECT AVG(n) FROM c)`,{must:['cte'],transfer:true});
    const peer=streams[(i+1)%streams.length], peerName=peer[2], b=q(peerName);
    reg('6b','set',[line,peerName],`Combine the lists of item numbers from ${noun} and ${peer[5]} lines. Show each item number once.`,'No.',
      `SELECT [No.] FROM ${l} UNION SELECT [No.] FROM ${b}`,{must:['union']});
    reg('6b','stack',[line,peerName],`Combine the item number and quantity from every ${noun} and ${peer[5]} line into one list. Keep duplicates and preserve the sign of each quantity.`,'No., Quantity',
      `SELECT [No.], Quantity FROM ${l} UNION ALL SELECT [No.], Quantity FROM ${b}`,transfer);
    function reconcile(by,metric,held) {
      const request=metric==='COUNT(*)'
        ? `Count ${noun} lines and ${peer[5]} lines by location in separate named steps. Include only locations with both. Show the location code, ${noun} line count and ${peer[5]} line count.`
        : `Total ${noun} and ${peer[5]} quantities by item in separate named steps. Include only items on both lists. Show the item number, total ${noun} quantity and total ${peer[5]} quantity.`;
      reg('6c',held?'counts':'units',[line,peerName],request,by+', first total, second total',
        `WITH a AS (SELECT ${by}, ${metric} AS n FROM ${l} GROUP BY ${by}), b AS (SELECT ${by}, ${metric} AS n FROM ${b} GROUP BY ${by}) SELECT a.${by}, a.n, b.n FROM a JOIN b ON a.${by}=b.${by}`,{must:['cte'],transfer:held,length:'short',
          tip:'Each side needs one row per shared key before joining. Equal quantities on different rows still count.'});
    }
    reconcile('[No.]','SUM(Quantity)',false);
    reconcile('[Location Code]','COUNT(*)',true);
    reg('6d','fallback',['Item',line],`Show every item number and its total ${noun} quantity. Replace missing totals with 0.`,'No., units',
      `SELECT i.[No.], COALESCE(SUM(l.Quantity),0) FROM Item i LEFT JOIN ${l} l ON l.[No.]=i.[No.] GROUP BY i.[No.]`);
    reg('6d','exception',['Item',line],`List every item number and the lowest ${noun} number for that item at ‘${site}’. Replace missing document numbers with ‘None’.`,'No., document',
      `SELECT i.[No.], COALESCE(MIN(l.[Document No.]),'None') FROM Item i LEFT JOIN ${l} l ON l.[No.]=i.[No.] AND l.[Location Code]='${site}' GROUP BY i.[No.]`,transfer);
    const order=`PARTITION BY [Location Code] ORDER BY ${key}`;
    reg('7a','subtotal',[line],`For each ${noun} line, show the document number, line number and total quantity for its location. Keep a separate row for each line.`,key+', site units',
      `SELECT ${key}, SUM(Quantity) OVER (PARTITION BY [Location Code]) FROM ${l}`,{must:['window']});
    reg('7a','sequence',[line],`Show the document number, line number and position of each ${noun} line at its location. Number the lines from 1 at each location, in ascending order by document number and then line number.`,key+', position',
      `SELECT ${key}, ROW_NUMBER() OVER (${order}) FROM ${l}`,{must:['window','row_number']});
    reg('7a','latest',[header],`Number each account’s ${noun}s from 1 by ${date}, newest first. For ties, put higher document numbers first. Show the ${account} and document number for the first ${noun} in each account.`,who+', No.',
      `SELECT ${who}, [No.] FROM (SELECT ${who}, [No.], ROW_NUMBER() OVER (PARTITION BY ${who} ORDER BY ${dt} DESC, [No.] DESC) AS n FROM ${h}) t WHERE n=1`,{must:['window','row_number'],transfer:true});
    reg('7b','ties',[line],`Rank ${noun} lines by quantity, highest first. Give ties the same rank, leaving gaps. Show the document number, line number and rank.`,key+', rank',
      `SELECT ${key}, RANK() OVER (ORDER BY Quantity DESC) FROM ${l}`,{must:['window']});
    reg('7b','dense',[line],`Rank ${noun} lines at each location by ${measure}, highest first. Give ties the same rank without gaps. Show the document number, line number and rank.`,key+', rank',
      `SELECT ${key}, DENSE_RANK() OVER (PARTITION BY [Location Code] ORDER BY ${numeric} DESC) FROM ${l}`,{must:['window'],transfer:true});
    for (const held of [false,true]) {
      const offset = held?'LEAD':'LAG', direction = held?'next':'prior';
      reg('7c',direction,[line],`For each ${noun} line, show its document number, line number and the ${direction} line’s quantity at that location. Order lines by document number then line number, both ascending. Leave the quantity missing if there is no ${direction} line.`,key+', '+direction,
        `SELECT ${key}, ${offset}(Quantity) OVER (${order}) FROM ${l}`,{must:['window'],transfer:held});
      const fn=held?'SUM':'AVG', bound=held?'UNBOUNDED':'2', metric=held?'running total of units through that line':'average quantity for that line and up to 2 preceding lines';
      reg('7d',held?'running':'moving',[line],`For each ${noun} line, show the document number, line number and ${metric} at that location. Define the range by rows, in ascending order by document number then line number.`,key+', value',
        `SELECT ${key}, ${fn}(Quantity) OVER (${order} ROWS BETWEEN ${bound} PRECEDING AND CURRENT ROW) FROM ${l}`,{must:['window'],transfer:held});
    }
  });

  // Reporting work stays in local staging. No write targets a posted record.
  streams.forEach(([context])=>{
    const name=context+'_review', columns=['id','doc','units','status'];
    const extra={[name]:columns};
    const setup=`CREATE TABLE ${name}(id INTEGER PRIMARY KEY,doc TEXT NOT NULL,units INTEGER NOT NULL,status TEXT NOT NULL);
INSERT INTO ${name} VALUES (1,'A',3,'new'),(2,'A',1,'closed'),(3,'B',4,'new'),(4,'B',2,'new');`;
    const probe=`INSERT INTO ${name} VALUES (5,'A',5,'new'),(6,'B',1,'closed');`;
    const check=`SELECT * FROM ${name} ORDER BY id`;
    const stage=(family,variant,ask,sql,opts={})=>add(family,context,variant,[],
      ask,name,sql,{kind:'dml',setup,probe,check,extra,tip:'Preview the affected IDs and verify that other rows stay unchanged.',...opts});
    for(const held of [false,true]){
      const part=held?'doc':'id', code=held?'TEXT':'INTEGER';
      const draft=context+(held?'_queue':'_draft');
      const rule=held?'units>=0':'units>0';
      add('8a',context,held?'unique':'required',[],
        `Create a practice table named ${draft} with two required columns. First, make ${part} ${held?'a text':'an integer'} primary key. Next, add an integer column named units. Have the table accept only ${held?'nonnegative':'positive'} whole numbers for units.`,draft,
        `CREATE TABLE ${draft}(${part} ${code} NOT NULL PRIMARY KEY, units INTEGER NOT NULL CHECK(typeof(units)='integer' AND ${rule}))`,
        {kind:'dml',setup:'PRAGMA foreign_keys=ON;',probe:'CREATE TABLE archived(id INTEGER PRIMARY KEY); INSERT INTO archived VALUES (1);',check:`SELECT name,type,[notnull],pk FROM pragma_table_info('${draft}') ORDER BY cid`,transfer:held,tip:'Check storage with typeof. An INTEGER declaration alone permits fractions.'});
      if (held) stage('8b','replace',`In the ${name} practice table, delete ID 4. Then insert IDs 8 and 9 for document ‘C’, each with 3 units and status ‘new’.`,
        `DELETE FROM ${name} WHERE id=4; INSERT INTO ${name} VALUES (8,'C',3,'new'),(9,'C',3,'new')`,{transfer:true});
      else stage('8b','add',`In the ${name} practice table, insert ID 8 for document ‘C’ with 1 unit and status ‘new’. Then delete only ID 2.`,
        `INSERT INTO ${name} VALUES (8,'C',1,'new'); DELETE FROM ${name} WHERE id=2`);
      if (held) stage('8c','adjust',`In the ${name} practice table, double the units for document ‘B’ where the status is ‘new’. Do this in one transaction and commit it.`,
        `BEGIN; UPDATE ${name} SET units=units*2 WHERE doc='B' AND status='new'; COMMIT`,{transfer:true});
      else stage('8c','close',`In the ${name} practice table, add 2 units to ID 1 and set its status to ‘closed’. Make both changes in one transaction and commit it.`,
        `BEGIN; UPDATE ${name} SET units=units+2,status='closed' WHERE id=1; COMMIT`);
      const filter=held?"status='closed' AND units>0":"status='new'";
      stage('8d',held?'closed':'new',`Using the ${name} practice table, create a view named queue showing id and doc. Include only rows with ${held?'status ‘closed’ and more than 0 units':'status ‘new’'}.`,
        `CREATE VIEW queue AS SELECT id,doc FROM ${name} WHERE ${filter}`,{transfer:held,check:'SELECT id,doc FROM queue ORDER BY id'});
      const keys = held?'doc, status, id':'status, units, id';
      stage('8e',held?'document':'review',`On the ${name} practice table, create a nonunique index named lookup. Index ${keys} in that order, all ascending.`,
        `CREATE INDEX lookup ON ${name}(${keys})`,{transfer:held,check:"SELECT name FROM pragma_index_info('lookup') ORDER BY seqno",
          tip:'An equality filter can use the leading key. Every added index also adds maintenance when rows change.'});
    }
  });
  for(const [context,ledger] of [['collections','Cust. Ledger Entry'],['payables','Vendor Ledger Entry']]){
    add('8c',context,'rehearse',[ledger],
      `In the followup practice table for ${context}, find the entry with the earliest due date. Break ties by lowest entry number. Set its status to ‘reviewed’ in a transaction and roll it back. In a new transaction, set the same entry to ‘assigned’ and commit.`,
      'followup',
      "BEGIN; UPDATE followup SET status='reviewed' WHERE entry=(SELECT entry FROM followup ORDER BY due,entry LIMIT 1); ROLLBACK; BEGIN; UPDATE followup SET status='assigned' WHERE entry=(SELECT entry FROM followup ORDER BY due,entry LIMIT 1); COMMIT;",
      {kind:'dml',sample:false,extra:{followup:['entry','due','status']},
        setup:`CREATE TABLE followup AS SELECT [Entry No.] AS entry,[Due Date] AS due,'new' AS status FROM ${q(ledger)} WHERE [Document Type]='Invoice' AND [Open]=1 AND [Due Date] IS NOT NULL;`,
        check:'SELECT * FROM followup ORDER BY entry',tip:'Use the ordered selection twice. The first ROLLBACK must leave the staging rows unchanged.'});
  }

  // Full-snapshot projects, with fixed report cutoffs and independent control totals.
  add('2c','report','case3',["Sales Line"],
    "For sales order lines at ‘SEA’ with type ‘Item’ and a positive outstanding quantity, show the document number, line number, item number and outstanding quantity times unit price. Sort by value descending, then by document and line number ascending.",
    'Document No., Line No., item_no, outstanding_usd',
    `SELECT [Document No.], [Line No.], [No.] AS item_no,
       [Outstanding Quantity]*[Unit Price] AS outstanding_usd
FROM [Sales Line]
WHERE [Document Type]='Order' AND [Location Code]='SEA'
  AND [Type]='Item' AND [Outstanding Quantity]>0
ORDER BY outstanding_usd DESC, [Document No.], [Line No.]`,
    {sample:false, length:'project', order:[3,0,1],tip:"Use the listed price without a discount. The orders are still unposted."});
  add('3b','report','case4',["Item Ledger Entry"],
    "Total the signed quantities posted through 2026 for each item and location with inventory movements. Keep totals below 10 units, including zero and negative totals. Show the item number, location code and total units. Sort by units, item number and location code, all ascending.",
    'Item No., Location Code, units',
    `SELECT [Item No.], [Location Code], SUM(Quantity) AS units
FROM [Item Ledger Entry]
WHERE [Posting Date]<'2027-01-01'
GROUP BY [Item No.], [Location Code]
HAVING SUM(Quantity)<10
ORDER BY units, [Item No.], [Location Code]`,
    {sample:false, length:'project', order:[2,0,1],tip:"Each quantity is signed. A summarized table of movements cannot show a combination with no movements."});
  add('4b','report','case5',["Item","Sales Invoice Header","Sales Invoice Line"],
    "For each unblocked item, show the item number, description and units sold on invoices posted during December 2026. Count only lines of type ‘Item’. Include items with zero sales and ignore credits. Sort by item number ascending.",
    'No., Description, units',
    `SELECT i.[No.], i.Description,
       SUM(CASE WHEN h.[Posting Date]>='2026-12-01' AND h.[Posting Date]<'2027-01-01'
                THEN l.Quantity ELSE 0 END) AS units
FROM Item i
LEFT JOIN [Sales Invoice Line] l ON l.[Type]='Item' AND l.[No.]=i.[No.]
LEFT JOIN [Sales Invoice Header] h ON h.[No.]=l.[Document No.]
WHERE i.Blocked=0
GROUP BY i.[No.],i.Description
ORDER BY i.[No.]`,
    {sample:false, length:'project', order:[0],tip:"The two outer joins retain products with no lines. Test the posting date inside the conditional sum so an active item with no December sales still appears."});
  add('4c','report','case6',["Vendor","Vendor Ledger Entry","Detailed Vendor Ledg. Entry"],
    "Find vendor invoices with an unpaid balance at the end of 2026. Sum signed amounts from detail entries posted through that date. For negative totals, show the vendor name, document number, due date and amount owed as a positive number. Sort by due date then entry number, both ascending.",
    'Name, Document No., Due Date, owed_usd',
    `SELECT v.Name, e.[Document No.], e.[Due Date], -SUM(d.[Amount (LCY)]) AS owed_usd
FROM [Vendor Ledger Entry] e
JOIN Vendor v ON e.[Vendor No.]=v.[No.]
JOIN [Detailed Vendor Ledg. Entry] d ON d.[Vendor Ledger Entry No.]=e.[Entry No.]
WHERE e.[Document Type]='Invoice' AND d.[Posting Date]<'2027-01-01'
GROUP BY e.[Entry No.], v.Name, e.[Document No.], e.[Due Date]
HAVING SUM(d.[Amount (LCY)])<0
ORDER BY e.[Due Date],e.[Entry No.]`,
    {sample:false, length:'project', order:[2,1],tip:"Group details by vendor ledger entry so an unapplied payment on another entry cannot reduce the invoice balance."});
  add('5b','report','case7',["Customer","Sales Invoice Header"],
    "List the number and name of each customer who was never the sell-to customer on a sales invoice posted in 2026. Sort by customer number ascending.",
    'No., Name',
    `SELECT c.[No.],c.Name
FROM Customer c
WHERE NOT EXISTS (
  SELECT 1 FROM [Sales Invoice Header] h
  WHERE h.[Sell-to Customer No.]=c.[No.]
    AND h.[Posting Date]>='2026-01-01' AND h.[Posting Date]<'2027-01-01'
)
ORDER BY c.[No.]`,
    {sample:false, length:'project', order:[0],tip:"Test Sell-to Customer No. as requested. Compare with Bill-to Customer No. to see the role difference."});
  add('6a','report','case8',["Customer","Cust. Ledger Entry","Detailed Cust. Ledg. Entry"],
    "Calculate each customer’s receivables balance from signed detail amounts posted through September 2026. Show the customer number, name and balance. Omit zero balances. Sort by balance descending, then customer number ascending.",
    'No., Name, due_usd',
    `WITH balances AS (
  SELECT e.[Customer No.] AS customer, SUM(d.[Amount (LCY)]) AS due_usd
  FROM [Cust. Ledger Entry] e
  JOIN [Detailed Cust. Ledg. Entry] d ON d.[Cust. Ledger Entry No.]=e.[Entry No.]
  WHERE d.[Posting Date]<'2026-10-01'
  GROUP BY e.[Customer No.]
)
SELECT c.[No.],c.Name,b.due_usd
FROM balances b JOIN Customer c ON b.customer=c.[No.]
WHERE b.due_usd<>0
ORDER BY b.due_usd DESC,c.[No.]`,
    {sample:false, length:'project', order:[2,0],tip:"Sum the signed change history through the cutoff. Filtering by the current Open flag loses invoices that were paid later. The exercise assumes only the application types in this extract."});
  add('6c','report','case9',["Item Ledger Entry","Value Entry"],
    "Show each location code, net units moved and total actual inventory cost. Include movements and costs posted through 2026, keeping their signs. Count each movement once and use zero for missing costs. Sort by location code ascending.",
    'Location Code, units, inventory_usd',
    `WITH cost AS (
  SELECT [Item Ledger Entry No.] AS movement,
         SUM([Cost Amount (Actual)]) AS usd
  FROM [Value Entry]
  WHERE [Posting Date]<'2027-01-01'
  GROUP BY [Item Ledger Entry No.]
)
SELECT i.[Location Code], SUM(i.Quantity) AS units,
       SUM(COALESCE(c.usd,0)) AS inventory_usd
FROM [Item Ledger Entry] i
LEFT JOIN cost c ON i.[Entry No.]=c.movement
WHERE i.[Posting Date]<'2027-01-01'
GROUP BY i.[Location Code]
ORDER BY i.[Location Code]`,
    {sample:false, length:'project', order:[0],tip:"Total the costs for each movement before joining. A movement with several cost entries still counts only once."});
  add('6d','report','case10',["G/L Entry","Dimension Set Entry"],
    "Show the region code and net sales for account ‘4000’ in 2026. Group by the ‘REGION’ dimension, labeling missing regions ‘Unassigned’. Reverse the sign of the ledger total. Sort by region ascending.",
    'region, net_sales_usd',
    `SELECT COALESCE(d.[Dimension Value Code],'Unassigned') AS region,
       -SUM(g.Amount) AS net_sales_usd
FROM [G/L Entry] g
LEFT JOIN [Dimension Set Entry] d
  ON d.[Dimension Set ID]=g.[Dimension Set ID] AND d.[Dimension Code]='REGION'
WHERE g.[G/L Account No.]='4000' AND g.[Posting Date]>='2026-01-01'
  AND g.[Posting Date]<'2027-01-01'
GROUP BY COALESCE(d.[Dimension Value Code],'Unassigned') ORDER BY region`,
    {sample:false, length:'project', order:[0],tip:"Restrict to one dimension code before summing. A set has multiple members and a raw join would duplicate entries. Use a separate grouped lookup if two codes are requested."});
  add('7c','report','case11',["Sales Invoice Header","Sales Invoice Line","Sales Cr.Memo Header","Sales Cr.Memo Line"],
    "For each posting month, subtract sales credit memo amounts from sales invoice amounts. Include only lines of type ‘Item’. Show the month (YYYY-MM), net sales and change from the previous month with activity. Leave the change missing for the first month. Sort by month ascending.",
    'month, net, change_usd',
    `WITH activity AS (
  SELECT h.[Posting Date] AS dt,l.Amount AS usd
  FROM [Sales Invoice Header] h
  JOIN [Sales Invoice Line] l ON l.[Document No.]=h.[No.]
  WHERE l.[Type]='Item'
  UNION ALL
  SELECT h.[Posting Date],-l.Amount
  FROM [Sales Cr.Memo Header] h
  JOIN [Sales Cr.Memo Line] l ON l.[Document No.]=h.[No.]
  WHERE l.[Type]='Item'
), months AS (
  SELECT substr(dt,1,7) AS month,SUM(usd) AS net FROM activity GROUP BY substr(dt,1,7)
)
SELECT month,net,net-LAG(net) OVER (ORDER BY month) AS change_usd
FROM months ORDER BY month`,
    {sample:false, length:'project', order:[0],tip:"Credit memo amounts are positive. Subtract them once and keep identical sales on separate lines with UNION ALL."});
  add('9','report','case13',["G/L Account","G/L Entry","Detailed Cust. Ledg. Entry","Detailed Vendor Ledg. Entry","Value Entry"],
    "Reconcile receivables (‘1100’), payables (‘2000’) and actual inventory cost (‘1200’) at year-end 2026. Show the account number, name, signed subledger total, G/L total and difference. Calculate the difference as the subledger total minus the G/L total. Sort by account number ascending.",
    'No., Name, amount, gl_amount, difference',
    `WITH subsidiary AS (
  SELECT '1100' AS acct, SUM([Amount (LCY)]) AS amount FROM [Detailed Cust. Ledg. Entry]
  UNION ALL SELECT '2000', SUM([Amount (LCY)]) FROM [Detailed Vendor Ledg. Entry]
  UNION ALL SELECT '1200', SUM([Cost Amount (Actual)]) FROM [Value Entry]
), gl AS (
  SELECT [G/L Account No.] AS acct,SUM(Amount) AS amount
  FROM [G/L Entry] GROUP BY [G/L Account No.]
)
SELECT a.[No.],a.Name,s.amount,gl.amount AS gl_amount,s.amount-gl.amount AS difference
FROM subsidiary s JOIN [G/L Account] a ON a.[No.]=s.acct
JOIN gl ON s.acct=gl.acct
ORDER BY a.[No.]`,
    {sample:false, length:'project', order:[0],tip:"Total detailed customer entries, detailed vendor entries and actual costs from Value Entry separately before comparing each with the G/L."});
  add('10','report','case14',["G/L Entry","Value Entry","G/L - Item Ledger Relation"],
    "Find value entries where the linked postings to account ‘1200’ are missing or sum to a different amount than the actual cost. Show the value entry number, actual cost and signed posting total. Leave the total missing if there are no postings. Sort by entry number ascending.",
    'Entry No., actual cost, posted cost',
    `WITH posted AS (
  SELECT r.[Value Entry No.] AS value_id, SUM(g.Amount) AS posted_cost
  FROM [G/L - Item Ledger Relation] r JOIN [G/L Entry] g ON r.[G/L Entry No.]=g.[Entry No.]
  WHERE g.[G/L Account No.]='1200'
  GROUP BY r.[Value Entry No.]
)
SELECT v.[Entry No.],v.[Cost Amount (Actual)],p.posted_cost
FROM [Value Entry] v LEFT JOIN posted p ON v.[Entry No.]=p.value_id
WHERE p.value_id IS NULL OR p.posted_cost<>v.[Cost Amount (Actual)]
ORDER BY v.[Entry No.]`,
    {sample:false, length:'project', order:[0],tip:"The case maps direct postings to their inventory-side account. Test for missing links as well as mismatched totals. Summarized journals in other systems require allocation-aware reconciliation. A clean result has zero rows."});

  add('10','review','staging',['Value Entry','G/L - Item Ledger Relation','G/L Entry'],
    'In the practice database, create a table named review. Its columns in order are value_id (integer primary key), actual (required numeric amount) and posted (optional numeric amount). Insert the value entry number, actual cost and signed posting total for each entry whose linked postings to account ‘1200’ are missing or differ in total from its actual cost. Leave the total missing if there are no postings. Commit the inserts in one transaction and leave the source tables unchanged.',
    'value_id, actual, posted',
    'CREATE TABLE review(value_id INTEGER PRIMARY KEY, actual NUMERIC NOT NULL, posted NUMERIC); BEGIN; INSERT INTO review '+
      forms.find(f=>f.variant==='case14').sql+'; COMMIT;',
    {sample:false,kind:'dml',length:'project',check:'SELECT * FROM review ORDER BY value_id',
      setup:"DELETE FROM [G/L Entry] WHERE [G/L Account No.]<>'1200'; DELETE FROM [G/L - Item Ledger Relation] WHERE [Value Entry No.]=1;",
      tip:'A missing link can hide an otherwise valid cost. Stage each exception for review before recommending a correction.'});
  // Capstones compare reporting units across sources. Keep the whole parent
  // and all lines, even where a document has more than one line.
  streams.forEach(([context,header,line,party,price,noun],i)=>{
    const account=party==='Sell-to Customer No.'?'sell-to customer number':'buy-from vendor number';
    const h=q(header), l=q(line), who=q(party), pending=i>=6;
    const match='h.[No.]=l.[Document No.]'+(pending?' AND h.[Document Type]=l.[Document Type]':'');
    const transfer=pending;
    const report='WITH documents AS (SELECT h.'+who+' AS account, h.[No.] AS document, SUM(l.Quantity) AS units FROM '+h+' h JOIN '+l+' l ON '+match+' GROUP BY h.'+who+', h.[No.])';
    add('9',context,'concentration',[header,line],
      `For each ${account}, find the ${noun}s with the largest total quantity, including ties. Show the account number, document number and total units. Sort by account number then document number, both ascending.${pending?' Match both document type and document number.':''}`,
      'account, document, units',
      report+' SELECT account, document, units FROM (SELECT *, DENSE_RANK() OVER (PARTITION BY account ORDER BY units DESC) AS place FROM documents) ranked WHERE place=1 ORDER BY account, document',
      {sample:false,order:[0,1],length:'project',transfer,
        tip:'Compute a total per document before comparing documents. Decide which ranking function keeps ties.'});
    add('10',context,'publish',[header,line],
      `In the practice database, create a view named volume with columns account, documents and units. Group ${noun}s with lines by ${account}. Show the account number, document count and total quantity.${pending?' Match both document type and document number.':''} Leave the source tables unchanged.`,
      'account, documents, units',
      'CREATE VIEW volume AS '+report+' SELECT account, COUNT(*) AS documents, SUM(units) AS units FROM documents GROUP BY account',
      {sample:false,length:'project',transfer,kind:'dml',check:'SELECT account, documents, units FROM volume ORDER BY account',
        tip:'Compare the sum of units to the unjoined lines. Check the document count against the headers with activity.'});
  });
  return {company, forms, families, curriculum};
})();
if (typeof module !== 'undefined') module.exports = NorthlineCourse;
