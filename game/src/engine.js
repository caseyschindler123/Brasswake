/* ===== ENGINE: run SQL, judge answers, detect which skills a query used ===== */
const Engine = (() => {
  let SQL = null, base = null, heldFishingBase = null, seedWorld = null, ro = null, sandbox = null;
  const ROWCAP = 5000;

  let company, sandboxBase, companyRead, reportingAtlas;
  const formSnapshots = new Map();
  function init(sqlLib, world) {
    formSnapshots.clear();
    SQL = sqlLib; seedWorld = world; heldFishingBase = null; const db = world.build(SQL); base = db.export(); db.close();
    ro?.close();
    ro = new SQL.Database(base); ro.run('PRAGMA query_only = ON');
    company = (typeof Learning === 'undefined' ? require('./learning') : Learning).company;
    companyRead?.close();
    companyRead = reportingAtlas = null;
    if (company) {
      companyRead = formDb(company.setup(company.tables));
      sandboxBase = companyRead.export();
      companyRead.run('PRAGMA query_only = ON');
    } else sandboxBase = base;
    resetSandbox();
  }
  const clone = () => new SQL.Database(base);
  function heldFishingDb() {
    if (!heldFishingBase) {
      const db = seedWorld.buildHeldFishing(SQL);
      try { heldFishingBase = db.export(); }
      finally { db.close(); }
    }
    return new SQL.Database(heldFishingBase);
  }
  function resetSandbox() { if (sandbox) sandbox.close(); sandbox = new SQL.Database(sandboxBase); }

  // phones love to "fix" punctuation; undo it before SQLite sees it
  function clean(sql) {
    return String(sql || '').replace(/[‘’‛′]/g, "'").replace(/[“”″]/g, '"')
      .replace(/ /g, ' ').replace(/—/g, '--').replace(/–/g, '-').replace(/…/g, '...').trim();
  }
  // Match quoted SQL before comments: '--' inside a value is ordinary text.
  const MASKED = /'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/g;
  // strip literals, quoted identifiers and comments for technique detection
  function bare(sql) {
    return clean(sql).replace(MASKED, ' ').replace(/\s+/g, ' ').trim().toUpperCase();
  }
  // Rule-specific validators see code without comments; quoted contents stay.
  const uncomment = sql => clean(sql).replace(MASKED, part => /^(--|\/\*)/.test(part) ? ' ' : part);
  function statements(sql) {
    const out = []; let cur = '', q = null;
    const source = uncomment(sql);
    for (let i = 0; i < source.length; i++) {
      const ch = source[i];
      if (q) { cur += ch; if (ch === q) { if (q !== ']' && source[i + 1] === q) cur += source[++i]; else q = null; } }
      else if (ch === "'" || ch === '"' || ch === '`' || ch === '[') { q = ch === '[' ? ']' : ch; cur += ch; }
      else if (ch === ';') { if (cur.trim()) out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim()); return out;
  }
  // Only diagnose a missing dot for a simple list whose name matches the
  // source table or its alias. A different name may be unfinished arithmetic.
  const identifier = /(?:[a-z_]\w*|\[[^\]]+\]|"(?:""|[^"])+"|\x60(?:\x60\x60|[^\x60])+\x60)/.source;
  const missingPeriod = new RegExp('^SELECT\\s+(' + identifier + ')\\s*\\*\\s*FROM\\s+(?:' +
    identifier + '\\s+(?:AS\\s+)?)?\\1$', 'i');
  function friendly(e, statement = '') {
    const m = String(e && e.message || e);
    if (/^near "FROM": syntax error$/i.test(m) && missingPeriod.test(statement))
      return 'Put a period between the table name or alias and the star (*) to get all columns.';
    if (m === 'ROWCAP') return `The query stopped after returning more than ${ROWCAP.toLocaleString()} rows. Check how many rows the task asks for.`;
    let tip = '';
    if (/^no such column:/i.test(m)) tip = ' Check the spelling and column names in Tables.';
    else if (/^no such table:/i.test(m)) tip = ' Check the table name in Tables.';
    else if (/^near .+: syntax error$/i.test(m)) tip = ' Check the spelling there and look just before it for a missing comma or keyword.';
    else if (/^incomplete input$/i.test(m)) tip = ' Check the end of the query for an unfinished clause or a missing closing mark.';
    else if (/ambiguous column/i.test(m)) tip = ' Two tables share that name. Prefix it: o.customer_id.';
    else if (/misuse of aggregate/i.test(m)) tip = ' Aggregates go in HAVING, not WHERE.';
    else if (/misuse of window/i.test(m)) tip = ' Compute the window in a CTE, then filter outside it.';
    else if (/readonly|read-only|query_only/i.test(m)) tip = ' This practice table is read-only. Use SELECT.';
    return m.charAt(0).toUpperCase() + m.slice(1) + '.' + tip;
  }
  function select(db, sql) {
    const st = db.prepare(sql);
    try { const cols = st.getColumnNames(), rows = []; while (st.step()) { rows.push(st.get()); if (rows.length > ROWCAP) throw new Error('ROWCAP'); } return { cols, rows }; }
    finally { st.free(); }
  }
  function runRead(sql) {
    const ss = statements(sql);
    if (!ss.length) return { err: 'Write a query first.' };
    if (ss.length > 1) return { err: 'One statement at a time.' };
    if (/^\s*(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER|REPLACE|PRAGMA|ATTACH|BEGIN|COMMIT|ROLLBACK)\b/i.test(ss[0].replace(/^\s*(--[^\n]*\n\s*)*/, ''))) return { err: 'Read-only task. Start with SELECT or WITH.' };
    try { return select(ro, ss[0]); } catch (e) { return { err: friendly(e, ss[0]) }; }
  }
  // free play: anything goes, against a private practice database
  // SQLite leaves changes() at the previous DML count after CREATE TABLE AS.
  // Count the new table, including temporary and quoted names, only on creation.
  function sandboxWrite(statement) {
    if (!/^CREATE\s+(?:TEMP(?:ORARY)?\s+)?TABLE\b/i.test(statement)) {
      sandbox.run(statement);
      return /^(?:INSERT|REPLACE|UPDATE|DELETE)\b/i.test(statement) ? sandbox.getRowsModified() : 0;
    }
    const tables = () => select(sandbox,
      "SELECT 'main',name FROM main.sqlite_schema WHERE type='table' UNION ALL "+
      "SELECT 'temp',name FROM temp.sqlite_schema WHERE type='table'").rows
      .map(([schema,name])=>schema+'."'+name.replaceAll('"','""')+'"');
    const before = new Set(tables());
    sandbox.run(statement);
    const created = tables().find(table=>!before.has(table));
    return created ? select(sandbox,'SELECT COUNT(*) FROM '+created).rows[0][0] : 0;
  }
  function runSandbox(sql) {
    const ss = statements(sql); if (!ss.length) return { err: 'Write a query first.' };
    let last = null, changed = 0;
    for (const s of ss) {
      if (/^(ATTACH|DETACH|VACUUM|PRAGMA)\b/.test(bare(s))) return {err:'Use a query or edit your practice tables.'};
      try {
        if (/^\s*(SELECT|WITH|VALUES|EXPLAIN)\b/i.test(s)) last = select(sandbox, s);
        else { changed += sandboxWrite(s); last = null; }
      } catch (e) { return { err: friendly(e, s) }; }
    }
    return last || { cols: [], rows: [], note: `Done. ${changed} row${changed === 1 ? '' : 's'} changed in your sandbox copy.` };
  }

  function cellEq(a, b) {
    return a === b || (typeof a === 'number' && typeof b === 'number' &&
      Math.abs(a - b) < 1e-9);
  }
  const key = row => JSON.stringify(row.map(v => typeof v === 'number' ? Math.round(v * 1e9) / 1e9 : v));
  const rowEq = (a, b) => a.length === b.length && a.every((v, i) => cellEq(v, b[i]));

  // compare a result with the target. order = column indexes whose sequence must match (null = any order)
  function judge(got, want, order) {
    const info = { gotRows: got.rows.length, wantRows: want.rows.length, gotCols: got.cols.length, wantCols: want.cols.length };
    if (got.cols.length !== want.cols.length)
      return { ok: false, why: 'colcount', info, msg: `Target: ${want.cols.length} column${want.cols.length === 1 ? '' : 's'} (${want.cols.join(', ')}). Yours: ${got.cols.length}.` };
    if (got.rows.length !== want.rows.length)
      return { ok: false, why: 'rowcount', info, msg: `The task needs ${want.rows.length} row${want.rows.length === 1 ? '' : 's'}. Your query returned ${got.rows.length}.` };
    const g = got.rows.slice().sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0), w = want.rows.slice().sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    for (let i = 0; i < w.length; i++) if (!rowEq(g[i], w[i])) {
      // right values in the wrong column order?
      const gs = got.rows.map(r => r.slice().map(String).sort().join('|')).sort().join('#'), ws = want.rows.map(r => r.slice().map(String).sort().join('|')).sort().join('#');
      if (gs === ws) return { ok: false, why: 'colorder', info, msg: `Right values, wrong column order. Target: ${want.cols.join(', ')}.` };
      return { ok: false, why: 'values', info, msg: 'Right shape. Some values differ.', diff: { yours: g[i], target: w[i] } };
    }
    if (order && order.length) {
      for (let i = 0; i < want.rows.length; i++) for (const c of order) if (!cellEq(got.rows[i][c], want.rows[i][c]))
        return { ok: false, why: 'order', info, msg: `Right rows, wrong order. Row ${i + 1} should have ${want.cols[c]} = ${want.rows[i][c]}.` };
    }
    return { ok: true, info };
  }

  function readTask(task,sql) {
    const script = task.readScript || task.practiceSetup;
    if(!script&&!task.heldFishing)return runRead(sql);
    const db=task.heldFishing ? readOnly(heldFishingDb()) : task.bankForm ? readOnly(formDb(script)) : scratch(script);
    try{return db.read(sql);}
    finally{db.close();}
  }

  // A form database contains only the exercise setup. Legacy detached exercises use the shared practice bank.
  function formDb(script) {
    const saved = formSnapshots.get(script);
    if (saved) {
      formSnapshots.delete(script);
      formSnapshots.set(script, saved);
      return new SQL.Database(saved);
    }
    const db = new SQL.Database();
    try {
      db.run(script);
      const bytes = db.export();
      formSnapshots.set(script, bytes);
      if (formSnapshots.size > 16) formSnapshots.delete(formSnapshots.keys().next().value);
      return db;
    } catch (error) {
      db.close();
      throw error;
    }
  }
  const taskDb = task => task.heldFishing ? heldFishingDb() : task.bankForm ? formDb(task.practiceSetup) : task.practiceSetup ? new SQL.Database() : clone();
  const taskSetup = task => task.bankForm ? null : task.practiceSetup || task.setup;

  // task: {sql, order, must?, kind?:'dml', setup?, check?}
  function target(task) {
    if (task.kind === 'dml') { const d = taskDb(task); try { if (taskSetup(task)) d.run(taskSetup(task)); d.run(task.sql); return select(d, task.check); } finally { d.close(); } }
    if(task.readScript || task.practiceSetup || task.heldFishing){
      const result=readTask(task,task.sql);
      if(result.err)throw Error(result.err);
      return result;
    }
    return select(ro, task.sql);
  }
  const quote = name => '"' + name.replace(/"/g, '""') + '"';

  // Check the entire disposable copy. A narrowly projected report alone cannot
  // detect an extra update, an omitted filter or a table replacing a view.
  function snapshot(db) {
    return select(db, "SELECT type, name, tbl_name FROM sqlite_schema WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name")
      .rows.map(([type, name, table]) => {
        const q = quote(name);
        if (type === 'index') return [type, name, table, select(db, 'PRAGMA index_xinfo(' + q + ')').rows];
        if (type !== 'table' && type !== 'view') return [type, name, table];
        const fields = select(db, 'PRAGMA table_info(' + q + ')').rows;
        const indexes = select(db, 'PRAGMA index_list(' + q + ')').rows.map(([,index, unique, origin, partial]) =>
          [unique, origin, partial, select(db, 'PRAGMA index_xinfo(' + quote(index) + ')').rows]);
        const rows = select(db, 'SELECT * FROM ' + q).rows.map(row => JSON.stringify(row)).sort();
        return [type, name, fields, indexes, rows];
      });
  }

  // A schema check needs to exercise constraints as well as read their metadata.
  function probeConstraints(db, table) {
    const q = quote(table);
    const cols = select(db, 'PRAGMA table_info(' + q + ')').rows;
    const row = cols.map(([, , type], i) => /INT|REAL|NUM|DEC/i.test(type) ? i + 1 : 'sample' + i);
    const tryRow = values => {
      db.run('SAVEPOINT test_row');
      try {
        db.run('INSERT INTO ' + q + ' VALUES (' + values.map(() => '?').join(',') + ')', values);
        return db.getRowsModified() === 1;
      } catch (_) { return false; }
      finally { db.run('ROLLBACK TO test_row; RELEASE test_row'); }
    };
    const probes = [tryRow(row)];
    for (let i = 0; i < cols.length; i++) {
      for (const value of [null, 0, -1, 1.5, '']) {
        const proposed = row.slice();
        proposed[i] = value;
        probes.push(tryRow(proposed));
      }
    }
    return probes;
  }

  function writeProof(task, sql) {
    const db = taskDb(task);
    let initial, got, bytes;
    const proof = [];
    try {
      if (taskSetup(task)) db.run(taskSetup(task));
      const tables = () => select(db, "SELECT name FROM sqlite_schema WHERE type='table' ORDER BY name").rows.flat();
      const before = tables();
      try { initial = select(db, task.check); } catch (_) { initial = null; }
      for (const statement of statements(sql)) {
        const op = bare(statement).match(/^(BEGIN|COMMIT|END|ROLLBACK|CREATE\s+(?:TABLE|INDEX|UNIQUE INDEX|VIEW)|INSERT|UPDATE|DELETE|SELECT|WITH)\b/)?.[1];
        if (!op) throw Error('Use only the statements requested for this exercise');
        if (op === 'SELECT') { select(db, statement); continue; }
        if (op === 'ROLLBACK') proof.push(snapshot(db));
        db.run(statement);
        proof.push(op === 'END' ? 'COMMIT' : op);
        if (/^(INSERT|UPDATE|DELETE)$/.test(op)) proof.push(db.getRowsModified());
      }
      // Export silently abandons an unclosed transaction. Check before exporting.
      db.run('BEGIN; ROLLBACK');
      got = select(db, task.check);
      proof.push(snapshot(db));
      for (const name of tables()) if (!before.includes(name)) proof.push(probeConstraints(db, name));
      bytes = db.export();
    } finally { db.close(); }
    const reopened = new SQL.Database(bytes);
    try { proof.push(snapshot(reopened)); } finally { reopened.close(); }
    return {got, initial, proof: JSON.stringify(proof)};
  }

  function checkOne(task, userSql) {
    const b = bare(userSql);
    if (task.kind === 'dml') {
      if (!statements(userSql).length) return { ok: false, empty: true, err: 'Write a statement first.' };
      const expected = writeProof(task, task.sql);
      const want = expected.got;
      let actual;
      try { actual = writeProof(task, userSql); }
      catch (e) { return { ok: false, err: friendly(e), want }; }
      const {got, initial} = actual;
      const v = judge(got, want, null);
      if (!v.ok) v.msg = 'The practice database does not match the target afterwards.';
      else if (actual.proof !== expected.proof) Object.assign(v, {ok:false, why:'state',
        msg:'Check the transaction, rows affected, unchanged records and schema constraints.'});
      return Object.assign(v, { got, want, initialShare: shareOf(initial, want), used: skillsUsed(b) });
    }
    const want = target(task);
    const got = readTask(task,userSql);
    if (got.err) return { ok: false, err: got.err, want };
    const v = judge(got, want, task.order || null);
    if (v.ok && task.labels?.some((label, i) => label && label.toLowerCase() !== got.cols[i]?.toLowerCase())) {
      Object.assign(v,{ok:false, why:'label', msg:'Use the requested output column names.'});
    }
    if (v.ok && task.must) for (const m of task.must) if (!usesMethod(b, m, userSql)) {
      v.ok = false; v.why = 'must'; v.msg = 'Rows are right, but this one needs ' + (MUST[m]?.label || m) + '.'; break;
    }
    return Object.assign(v, { got, want, used: skillsUsed(b) });
  }

  function check(task, userSql) {
    if (!statements(userSql).length) return {ok:false, empty:true, err:'Write a query first.'};
    try {
      if (task.northline && (!task.practiceSetup || !task.checkSetup || task.checkSetup === task.practiceSetup)) {
        throw Error('Missing independent fixture');
      }
      const visible = checkOne(task, userSql);
      if (visible.ok && task.checkSetup) {
        const unseen = checkOne({...task, readScript:null, bankForm:true, practiceSetup:task.checkSetup}, userSql);
        if (!unseen.ok) return {...visible,ok:false,why:'counterexample',
          msg:'The result changes on another sample. Check boundaries, duplicate rows and missing values.'};
      }
      return visible;
    } catch (_) {
      return {ok:false, infrastructure:true, err:'The exercise data could not be loaded. Your attempt is still available.'};
    }
  }

  // how much of the target a result holds: matching rows over the larger of the two row counts
  function shareOf(got, want) {
    if (!got || !want || got.cols.length !== want.cols.length || !want.rows.length) return 0;
    const m = new Map(); for (const r of want.rows) { const k = key(r); m.set(k, (m.get(k) || 0) + 1); }
    let hit = 0; for (const r of got.rows) { const k = key(r), n = m.get(k); if (n) { hit++; m.set(k, n - 1); } }
    return hit / Math.max(want.rows.length, got.rows.length);
  }
  const QUALITY = Object.freeze({ order: .85, colorder: .75, must: .7, partialMin: .5, partialMax: .9 });
  // Power describes useful task progress, not textual similarity or a probability of correctness.
  function grade(task, userSql) {
    const v = check(task, userSql); if (v.err) return v;
    v.share = v.ok ? 1 : ['counterexample', 'state'].includes(v.why) ? 0 : shareOf(v.got, v.want);
    const progress = task.kind === 'dml' ? Math.max(0, (v.share - v.initialShare) / Math.max(1e-9, 1 - v.initialShare)) : v.share;
    v.grade = v.ok ? 'correct' : QUALITY[v.why] ? 'close' : progress >= QUALITY.partialMin ? 'partial' : 'wrong';
    v.quality = v.ok ? 1 : QUALITY[v.why] || (v.grade === 'partial' ? Math.min(QUALITY.partialMax, progress) : 0);
    return v;
  }
  const MUST = {
    wildcard:{re:/\bSELECT\s+(?:\w*\s*\.\s*)?\*\s+FROM\b/,label:'* to select every column at once'},
    qualified:{re:/\bSELECT\s+\w*\s*\.\s*\*\s+FROM\b/,label:'the table name or alias followed by .* to select all its columns'},
    coalesce:{re:/\bCOALESCE\s*\(/,label:'COALESCE'}, nullif:{re:/\bNULLIF\s*\(/,label:'NULLIF'},
    correlated:{label:'a correlated subquery'}, derived:{label:'a derived table'}, self:{label:'a self join'},
    where: { re:/\bWHERE\b(?!\s*\(*\s*(?:1\s*=\s*1|TRUE)\s*\)*\s*(?:;|$|ORDER BY|GROUP BY|LIMIT))/, label:'a meaningful WHERE' }, frame:{re:/\bROWS\s+(BETWEEN|UNBOUNDED|\d+)/,label:'a ROWS frame'},
    row_number: {re:/\bROW_NUMBER\s*\(/,label:'ROW_NUMBER'}, rank:{re:/\bRANK\s*\(/,label:'RANK'},
    cte: { re: /^\s*WITH\b/, label: 'a CTE (WITH ... AS)' }, leftjoin: { re: /\bLEFT\s+(OUTER\s+)?JOIN\b/, label: 'LEFT JOIN' },
    window: { re: /\bOVER\s*\(/, label: 'a window function (OVER)' }, casewhen: { re: /\bCASE\b/, label: 'CASE WHEN' },
    exists: { re: /\bEXISTS\b/, label: 'EXISTS' }, union: { re: /\bUNION\b/, label: 'UNION' }, having: { re: /\bHAVING\b/, label: 'HAVING' },
    join: { re: /\bJOIN\b/, label: 'JOIN' }, subquery: { re: /\(\s*SELECT\b/, label: 'a subquery' }, groupby: { re: /\bGROUP\s+BY\b/, label: 'GROUP BY' }
  };
  function usesMethod(bareSql, name, sql = bareSql) {
    if (['correlated','derived','self'].includes(name)) {
      const learning = typeof Learning === 'undefined' ? require('./learning') : Learning;
      return learning.conceptsFor(sql).includes(name);
    }
    return !!MUST[name]?.re?.test(bareSql);
  }
  function skillsUsed(b) {
    const u = [], has = re => re.test(b);
    if (has(/\bSELECT\b/)) u.push('select');
    if (has(/\bORDER\s+BY\b|\bLIMIT\b/)) u.push('sort');
    if (has(/\bWHERE\b/)) u.push('filter');
    if (has(/\b(COUNT|SUM|AVG|MIN|MAX|TOTAL|GROUP_CONCAT)\s*\(/)) u.push('agg');
    if (has(/\bGROUP\s+BY\b|\bHAVING\b/)) u.push('group');
    if (has(/\bJOIN\b/)) u.push('join');
    if (has(/\b(LEFT|RIGHT|FULL)\s+(OUTER\s+)?JOIN\b/)) u.push('outer');
    if (has(/\bCASE\b|\b(COALESCE|IFNULL|NULLIF|ROUND|CAST|UPPER|LOWER|SUBSTR|LENGTH|REPLACE|TRIM|ABS|IIF)\s*\(|\|\|/)) u.push('expr');
    if (has(/\b(STRFTIME|JULIANDAY|DATE|DATETIME)\s*\(/)) u.push('date');
    if (has(/^\s*WITH\b/)) u.push('cte');
    if (/\(\s*SELECT\b|\bEXISTS\b|\b(UNION|INTERSECT|EXCEPT)\b/.test(b.replace(/\bAS\s*\(\s*SELECT\b/g, 'AS CTE'))) u.push('sub');
    if (has(/\bOVER\s*\(/)) u.push('window');
    if (has(/^\s*(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\b/) || has(/;\s*(INSERT|UPDATE|DELETE|CREATE|DROP|ALTER)\b/)) u.push('write');
    return u;
  }
  function atlas() {
    // The reporting extract is immutable until init. The sandbox is separate.
    reportingAtlas ??= company.tables.map(name => {
      const guide = company.guide[name], table = quote(name);
      const cols = select(companyRead, 'PRAGMA table_info(' + table + ')').rows
        .map(([,name,type,,,pk]) => ({name,type,pk}));
      return { name, note: 'Table ' + guide.id + ' · ' + guide.row + ' · Key ' + guide.key, cols,
        count: select(companyRead, 'SELECT COUNT(*) FROM ' + table).rows[0][0] };
    });
    return reportingAtlas.map(table => ({...table, cols:table.cols.map(column => ({...column}))}));
  }
  const peek = (name, n = 4) => company?.tables.includes(name)
    ? select(companyRead, 'SELECT * FROM ' + quote(name) + ' LIMIT ' + Math.max(1, n | 0)) : null;
  // a small throwaway database built from a script, for games that deal their own tables
  function scratch(script) {
    const d = new SQL.Database();
    try { d.exec(script); return readOnly(d); }
    catch (error) { d.close(); throw error; }
  }
  function readOnly(d) {
    d.run('PRAGMA query_only = ON');
    return { read(sql) { const ss = statements(sql); if (!ss.length) return { err: 'Write a query first.' }; if (ss.length > 1) return { err: 'One statement at a time.' }; if (!/^\s*(SELECT|WITH)\b/i.test(ss[0])) return { err: 'Start with SELECT or WITH.' }; try { return select(d, ss[0]); } catch (e) { return { err: friendly(e, ss[0]) }; } }, close() { d.close(); } };
  }
  return { init, scratch, readTask, check, grade, shareOf, QUALITY, target, runRead, runSandbox, resetSandbox, skillsUsed, usesMethod, bare, clean, uncomment, statements, atlas, peek, judge, ready: () => !!ro };
})();
if (typeof module !== 'undefined') module.exports = Engine;
