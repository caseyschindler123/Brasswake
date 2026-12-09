/* Scratch data for dojo forms. No practice task queries a game or sandbox database. */
const PracticeBank = (() => {
  const seedBank = typeof PracticeBankData === 'undefined' ? require('./practice_bank_data.js') : PracticeBankData;
  const definitions = {
    partners: "CREATE TABLE partners (partner_id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, coach_id INTEGER, start_date TEXT NOT NULL, practice_minutes REAL NOT NULL);",
    courses: "CREATE TABLE courses (course_id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT NOT NULL, region TEXT NOT NULL, tier TEXT NOT NULL, load_limit REAL NOT NULL, opened_date TEXT NOT NULL, spotter_id INTEGER);",
    stations: "CREATE TABLE stations (station_id INTEGER PRIMARY KEY, name TEXT NOT NULL, realm TEXT NOT NULL, rest_days INTEGER NOT NULL, rating INTEGER NOT NULL);",
    weights: "CREATE TABLE weights (weight_id INTEGER PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL, base_weight REAL NOT NULL, target_weight REAL NOT NULL, repetitions INTEGER NOT NULL, target_reps INTEGER NOT NULL, station_id INTEGER NOT NULL, retired INTEGER NOT NULL DEFAULT 0);",
    runs: "CREATE TABLE runs (run_id INTEGER PRIMARY KEY, course_id INTEGER NOT NULL, run_date TEXT NOT NULL, status TEXT NOT NULL, spotter_id INTEGER NOT NULL);",
    run_steps: "CREATE TABLE run_steps (run_id INTEGER NOT NULL, line_no INTEGER NOT NULL, weight_id INTEGER NOT NULL, qty INTEGER NOT NULL, target_weight REAL NOT NULL, slack REAL NOT NULL DEFAULT 0, PRIMARY KEY (run_id, line_no));",
    measurements: "CREATE TABLE measurements (measure_id INTEGER PRIMARY KEY, run_id INTEGER NOT NULL, course_id INTEGER NOT NULL, measure_date TEXT NOT NULL, review_date TEXT NOT NULL, load REAL NOT NULL, settled_load REAL NOT NULL DEFAULT 0, finish_date TEXT);",
    setups: "CREATE TABLE setups (setup_id INTEGER PRIMARY KEY, station_id INTEGER NOT NULL, run_date TEXT NOT NULL, planned_date TEXT NOT NULL, completed_date TEXT, status TEXT NOT NULL);",
    setup_steps: "CREATE TABLE setup_steps (setup_id INTEGER NOT NULL, line_no INTEGER NOT NULL, weight_id INTEGER NOT NULL, qty INTEGER NOT NULL, base_weight REAL NOT NULL, PRIMARY KEY (setup_id, line_no));"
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
