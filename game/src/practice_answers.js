/* Fill the active SQL editor with an answer verified against its private grader. */
const PracticeAnswers = (() => {
  const feedback = typeof module === 'undefined' ? QueryFeedback : require('./query_feedback.js');
  const readOnly = /^(SELECT|WITH)\b/i;
  const wrong = 'wrong';
  function authoredSql(sql) {
    if (typeof sql !== 'string') return '';
    const tokens = feedback.tokens(sql);
    return tokens.length ? sql.slice(tokens[0].at, tokens.at(-1).end) : '';
  }

  const readOf = source => `SELECT * FROM (\n${source}\n) AS result`;
  const lessThanAll = count => Math.min(count - 1, Math.ceil(count * .75));

  function readVariants(source, grade, rows) {
    if (grade === 'incorrect') return [`${readOf(source)} WHERE 0;`, 'SELECT NULL;'];
    if (rows > 1) return [`${readOf(source)} LIMIT ${lessThanAll(rows)};`];
    if (rows === 1) return [
      `WITH result AS (\n${source}\n)\nSELECT * FROM result\nUNION ALL\nSELECT * FROM result;`
    ];
    return [];
  }

  function atDepth(source, keyword, depth) {
    let level = 0;
    return feedback.tokens(source).filter(token => {
      if (token.text === ')') level--;
      const matched = level === depth && token.key === keyword;
      if (token.text === '(') level++;
      return matched;
    });
  }

  function omitListEntry(source, depth, end = source.length) {
    const commas = atDepth(source, ',', depth).filter(token => token.at < end).slice(-2);
    return commas.map((comma, i) => `${source.slice(0, comma.at)}${source.slice(commas[i + 1]?.at ?? end)};`).reverse();
  }

  function writeVariants(task, source, grade, rows) {
    const partial = grade === 'partial';
    const table = /^(?:UPDATE|DELETE FROM|INSERT INTO)\s+(\w+)/i.exec(source)?.[1];
    const where = table && /^(UPDATE|DELETE)\b/i.test(source) && atDepth(source, 'WHERE', 0)[0];
    if (partial && where) {
      const filter = source.slice(where.end).trim();
      const ids = `SELECT rowid FROM ${table} WHERE ${filter}`;
      return [`${source.slice(0, where.at)}WHERE rowid IN (\n  ${ids}\n  ORDER BY rowid\n  LIMIT (SELECT COUNT(*) - 1 FROM ${table} WHERE ${filter})\n);`];
    }

    const select = table && /^INSERT\b/i.test(source) && atDepth(source, 'SELECT', 0)[0];
    if (partial && select && rows > 1) {
      return [`${source.slice(0, select.at)}${readOf(source.slice(select.at))} LIMIT ${lessThanAll(rows)};`];
    }

    const values = table && /^INSERT\b/i.test(source) && atDepth(source, 'VALUES', 0)[0];
    if (partial && values) {
      return omitListEntry(source, 0);
    }

    const view = /^(CREATE VIEW\s+\w+\s+AS\s+)([\s\S]+)$/i.exec(source);
    if (view) {
      const [, header, query] = view;
      if (!partial) return [`${header}${readOf(query)} WHERE 0;`];
      return rows > 1 ? [`${header}${readOf(query)} LIMIT ${lessThanAll(rows)};`] : [];
    }

    const create = /^(CREATE TABLE\s+\w+\s*\()/i.exec(source);
    const index = /^(CREATE (?:UNIQUE )?INDEX\s+\w+\s+ON\s+\w+\s*\()/i.exec(source);
    if (partial) {
      // Omit a field or index term while keeping nested constraints intact.
      const close = (create || index) && atDepth(source, ')', 0).at(-1);
      return close ? omitListEntry(source, 1, close.at) : [];
    }
    if (create) return [`${create[0]}other_column TEXT);`];
    const update = /\bUPDATE\s+(\w+)\s+SET\s+(\w+)\s*=/i.exec(source);
    return [
      'SELECT 1;',
      ...(index ? [`${index[0]}(1));`] : []),
      ...(update && task.curriculum ? [
        `UPDATE ${update[1]} SET ${update[2]} = ${task.conceptId === 'transaction' ? 0 : "'Mira'"};`
      ] : []),
      ...(table && task.curriculum && !update ? [`DELETE FROM ${table};`] : [])
    ];
  }

  function candidate({ task, grade, gradeSql, mode = 'graded', runExample, exampleSql, onUnavailable = () => {} }) {
    const unavailable = message => { onUnavailable(message); return null; };
    if (mode === 'open') {
      if (grade !== 'example') return unavailable('This SQL activity has no answer to grade.');
      const example = authoredSql(exampleSql);
      if (!readOnly.test(example) || typeof runExample !== 'function')
        return unavailable('A read-only example is unavailable here.');
      const result = runExample(example);
      return result?.rows && result?.cols && !result.err ? exampleSql : unavailable('A read-only example is unavailable here.');
    }

    if (grade === 'partial' && mode === 'binary')
      return unavailable('This task grades answers as correct or incorrect.');
    if (!['correct', 'partial', 'incorrect'].includes(grade) || typeof gradeSql !== 'function')
      return unavailable('A graded SQL answer is unavailable here.');
    const source = authoredSql(task?.sql);
    if (!source) return unavailable('This task has no authored SQL answer.');
    const canonical = gradeSql(task, task.sql);
    if (!canonical?.ok || canonical.err) return unavailable('The authored answer could not be verified for this task.');
    if (grade === 'correct') return task.sql;

    const writing = task.kind === 'dml';
    const rows = canonical.want?.rows.length || 0;
    const variants = writing ? writeVariants(task, source, grade, rows) : readVariants(source, grade, rows);
    // The profession grader scores the postcondition result. Require changed
    // checked rows as well, so retaining the initial ledger cannot stand in for work.
    const initial = writing && task.curriculum && grade === 'partial' && variants.length ?
      gradeSql(task, 'SELECT 1;')?.got : null;
    const expected = grade === 'incorrect' ? wrong : grade;
    for (const sql of variants) {
      const outcome = gradeSql(task, sql);
      if (outcome?.err || outcome?.ok || outcome?.grade !== expected) continue;
      if (initial && JSON.stringify(initial) === JSON.stringify(outcome.got)) continue;
      return sql;
    }
    return unavailable(grade === 'partial' ?
      'No partial answer could be verified for this task.' : 'No running incorrect answer could be verified for this task.');
  }

  return { candidate };
})();
if (typeof module !== 'undefined') module.exports = PracticeAnswers;
