/* Result-based battle feedback. SQL text is escaped before it enters the UI. */
const QueryFeedback = (() => {
  const RULES = Object.freeze({ shapePower: .6, shownPower: .05, snippet: 150, repairSnippet: 55, repairTokens: 6 });
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const tokens = sql => Array.from(String(sql).matchAll(/'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|[\w]+|!=|<>|<=|>=|[^\s]/g))
    .filter(m => !/^(--|\/\*)/.test(m[0]) && m[0] !== ';')
    .map(m => ({ text: m[0], at: m.index, end: m.index + m[0].length, key: /^['"]/.test(m[0]) ? m[0] : (/^\[[a-z_]\w*\]$/i.test(m[0]) ? m[0].slice(1,-1) : m[0]).toUpperCase() }));
  // Align independently changed tokens in short comparisons. Formatting and
  // harmless bracket quoting do not turn matching clauses into one big edit.
  function aligned(a,b) {
    const x=tokens(a),y=tokens(b);
    if(x.length>160||y.length>160)return difference(a,b);
    const costs=Array.from({length:x.length+1},()=>new Uint8Array(y.length+1));
    for(let i=x.length-1;i>=0;i--)for(let j=y.length-1;j>=0;j--)
      costs[i][j]=x[i].key===y[j].key?1+costs[i+1][j+1]:Math.max(costs[i+1][j],costs[i][j+1]);
    const left=[],right=[];
    const mark=(list,start,end,length)=>{
      const at=list[start]?.at??length;
      if(end>start+1&&list[end-1].key===',')end--;
      return {start:at,end:end===start?at:list[end-1].end};
    };
    for(let i=0,j=0;i<x.length||j<y.length;){
      if(i<x.length&&j<y.length&&x[i].key===y[j].key){i++;j++;continue;}
      const u=i,v=j;
      while((i<x.length||j<y.length)&&x[i]?.key!==y[j]?.key){
        if(j===y.length||i<x.length&&costs[i+1][j]>=costs[i][j+1])i++;
        else j++;
      }
      left.push(mark(x,u,i,a.length));right.push(mark(y,v,j,b.length));
    }
    const group=ranges=>({...ranges[0],ranges});
    return left.length?{yours:group(left),solution:group(right)}:difference(a,b);
  }
  // Combat only. A single verified change to a simple SELECT can earn a
  // floor even when the result has no overlap. Leave SQL mastery untouched.
  function combatGrade(task,sql,res) {
    if(res.ok||res.err||task.kind==='dml'||!['rowcount','values'].includes(res.why)||
       !res.got||!res.want||!res.want.rows.length||sql.length>8000)return res;
    const keys=s=>tokens(s).map(t=>t.key);
    const a=keys(sql),b=keys(task.sql),from=b.indexOf('FROM');
    if(a[0]!=='SELECT'||from<2||a.length>160||b.length>160||
       b.some((k,i)=>i&&['SELECT','UNION','INTERSECT','EXCEPT','JOIN','WITH'].includes(k)))return res;
    const same=(x,y)=>x.length===y.length&&x.every((k,i)=>k===y[i]);
    const credit=(quality,advice)=>({...res,quality:Math.max(quality,res.quality||0),grade:'partial',advice});
    const where=b.indexOf('WHERE'),order=b.indexOf('ORDER');
    if(where>from+1&&order<0){
      if(same(a,b.slice(0,where))&&!b.includes('LIMIT'))
        return credit(.25,'You chose the right columns and table. Add the requested filter.');
      const changes=b.map((k,i)=>k!==a[i]?i:-1).filter(i=>i>=0);
      if(a.length!==b.length||changes.length!==1||changes[0]<=where)return res;
      const i=changes[0],op=b[i];
      if((op==='OR'&&a[i]==='AND'||op==='AND'&&a[i]==='OR')&&!b.includes('BETWEEN'))
        return credit(.4,op==='OR'?'Both filters are correct. AND requires both to match. Use OR to include a row when either matches.':
          'Both filters are correct. OR accepts either match. Use AND to require both.');
      const compare=['=','<>','!=','>','>=','<','<='];
      if(compare.includes(op)&&compare.includes(a[i]))
        return credit(.4,'The filter uses the right values. Check the comparison operator and the boundary.');
    }
    const limit=b.indexOf('LIMIT');
    if(order<=from||limit!==b.length-2||b[order+1]!=='BY'||!same(a.slice(0,order+2),b.slice(0,order+2))||
       !same(a.slice(-2),b.slice(-2)))return res;
    const column=b[order+2],desc=b[order+3]==='DESC';
    const actual=a.slice(order+2,-2),expected=b.slice(order+2,limit);
    if(actual[0]!==column||!desc||actual[1]==='DESC')return res;
    const rest=actual.slice(actual[1]==='ASC'?2:1),ties=expected.slice(2);
    const lead='You chose the right columns and limit. Add DESC after '+tokens(task.sql)[order+2].text+' to select the largest values first.';
    if(same(rest,ties))return credit(.55,lead);
    if(ties[0]===','&&ties[2]===','&&same(rest,ties.slice(2))){
      const parts=tokens(task.sql);
      return credit(.5,lead+' Break ties by '+parts[order+5].text+' before '+parts[order+7].text+'.');
    }
    return res;
  }
  function difference(a, b) {
    const x = tokens(a), y = tokens(b); let start = 0, tail = 0;
    while (start < x.length && start < y.length && x[start].key === y[start].key) start++;
    while (tail < x.length - start && tail < y.length - start && x[x.length - 1 - tail].key === y[y.length - 1 - tail].key) tail++;
    const range = (t, source) => ({ start: t[start]?.at ?? (t.at(-1)?.end || source.length), end: t.length - tail > start ? t[t.length - tail - 1].end : t[start]?.at ?? (t.at(-1)?.end || source.length), count: t.length - tail - start });
    return { yours: range(x, a), solution: range(y, b) };
  }
  function repairRange(sql, error) {
    const words = tokens(sql);
    const near = /^Near "(.+)": syntax error\./i.exec(error);
    const missing = /^No such (?:column|table): (.+)\. Check/i.exec(error);
    const name = /period between the table name or alias and the star/.test(error) ? '*' :
      (near?.[1] || missing?.[1].split('.').at(-1) || '').toUpperCase();
    const candidates = name ? words.filter(t => t.text.toUpperCase() === name) : [];
    if (candidates.length === 1) return { start: candidates[0].at, end: candidates[0].end };
    const at = /^Incomplete input\./i.test(error) ? words.at(-1)?.end : sql.length;
    return { start: at ?? 0, end: at ?? 0 };
  }
  function projectionAdvice(yours, got, want) {
    // Diagnose simple SELECT lists where the token and the result prove what SQLite used.
    const words = tokens(yours), from = words.findIndex(t => t.key === 'FROM');
    if (words[0]?.key !== 'SELECT' || from < 2) return '';
    const start = ['DISTINCT', 'ALL'].includes(words[1].key) ? 2 : 1;
    const parts = [[]];
    for (const t of words.slice(start, from)) {
      if (t.text === '(' || t.text === ')' || t.text === '*') return '';
      if (t.text === ',') parts.push([]);
      else parts.at(-1).push(t.text);
    }
    if (parts.length !== got.cols.length) return '';
    const targetNames = new Set(want.cols.map(col => col.toUpperCase()));
    for (let i = 0; i < parts.length; i++) {
      const [word, alias] = parts[i];
      if (got.cols.length < want.cols.length && parts[i].length === 2 && /^\w+$/.test(word) && /^\w+$/.test(alias) &&
          got.cols[i].toUpperCase() === alias.toUpperCase() && targetNames.has(word.toUpperCase()) && targetNames.has(alias.toUpperCase()))
        return `SQLite used ${alias} as a name for ${word}. Add a comma between them to return both columns.`;
      const literal = /^(['"])([A-Za-z_]\w*)\1$/.exec(word);
      if (!literal || (literal[1] === '"' && got.cols[i] !== word)) continue;
      const simple = parts[i].length === 1 || parts[i].length === 2 || (parts[i].length === 3 && alias.toUpperCase() === 'AS');
      if (simple && got.rows.length && got.rows.every(row => row[i] === literal[2]) && want.rows.some(row => row[i] !== literal[2]))
        return `SQLite returned the text ${word} for each row. If you meant to read a column, look up its name in Tables and use the column name on its own.`;
    }
    return '';
  }
  function explain(task, yours, res, {showPower=true} = {}) {
    if (res.err) return res.err;
    if (res.ok) return '';
    if (res.advice) return res.advice;
    if (res.why === 'order') return 'You found the right rows. Change their sorting order.';
    if (res.why === 'colorder') return 'You found the right values. Put the columns in the requested order.';
    if (res.why === 'must') return res.msg;
    const advice = res.got && res.want && task.kind !== 'dml' && projectionAdvice(yours, res.got, res.want);
    if (res.why === 'colcount') {
      const { wantCols, gotCols } = res.info;
      const count = `The task needs ${wantCols} column${wantCols === 1 ? '' : 's'}. Your query returned ${gotCols}.`;
      return [count,advice,showPower && 'Query power compares complete rows. A different column count earns no power.'].filter(Boolean).join(' ');
    }
    if (advice) return advice;
    const referenceWords = new Set(tokens(task.sql).map(t => t.key));
    const limited = referenceWords.has('LIMIT');
    if (res.why === 'rowcount') {
      const extra = res.info.gotRows - res.info.wantRows;
      const count = `Your result has ${Math.abs(extra)} ${extra > 0 ? 'more' : 'fewer'} ${Math.abs(extra) === 1 ? 'row' : 'rows'} than requested.`;
      if (limited) return count + ' Check how many rows LIMIT allows' + (task.order?.length ? ' and which rows ORDER BY puts first.' : '.');
      if (referenceWords.has('DISTINCT')) return count + ' Check which columns the task asks you to make unique with DISTINCT.';
      if (extra > 0 && new Set(res.got.rows.map(row => JSON.stringify(row))).size < res.got.rows.length)
        return count + ' Some rows repeat. Check whether the task asks for those repeated rows.';
      if (tokens(yours).some(t => t.key === 'LIMIT')) return count + ' Check whether the task asks for a row limit.';
      return count;
    }
    if (limited && task.order?.length) return 'The row count matches. Check which rows ORDER BY puts first before LIMIT.';
    return 'Some result values differ. Compare the expressions and conditions.';
  }
  function prepare(task, yours, res, engine, committedError = false, options) {
    if(res.err&&!committedError)return {yours,diff:{yours:repairRange(yours,res.err)},error:res.err};
    if (res.err) return { yours, solution:task.sql, diff:{yours:repairRange(yours,res.err),solution:{start:0,end:0}}, error:res.err };
    const reference = task.sql, d = difference(yours, reference); let solution = reference, corrected = false;
    if (yours.length <= 8000 && d.yours.count <= RULES.repairTokens && d.solution.count <= RULES.repairTokens) {
      const replacement = reference.slice(d.solution.start, d.solution.end);
      const candidate = yours.slice(0, d.yours.start) + ' ' + replacement + ' ' + yours.slice(d.yours.end);
      if (engine.check(task, candidate).ok) { solution = candidate.trim(); corrected = true; }
    }
    const diff = difference(yours, solution), replacement = solution.slice(diff.solution.start, diff.solution.end).trim();
    const limitFix = corrected && /\bLIMIT\s*$/i.test(solution.slice(0, diff.solution.start)) && /^\d+$/.test(replacement) && Number(replacement) === res.info?.wantRows;
    const returned = res.got?.rows.length;
    const counts = res.got && res.want ? `${returned} row${returned === 1 ? '' : 's'} returned · ${res.want.rows.length} needed` : '';
    return { yours, solution, corrected, diff:aligned(yours,solution), message: limitFix ? `Use LIMIT ${replacement} to return the requested ${replacement} rows.` : explain(task, yours, res, options), counts };
  }
  function power(res, { shown = false, hint = 0 } = {}) {
    if (shown) return RULES.shownPower;
    const q = Number.isFinite(res.quality) ? res.quality : ({ correct: 1, close: .6, partial: .4, wrong: 0 }[res.grade] || 0);
    return hint >= 2 ? Math.min(RULES.shapePower, q) : q;
  }
  function excerpt(sql, range, full, limit = RULES.snippet) {
    const focus = range.start, half = Math.floor(limit / 2);
    const start = full || sql.length <= limit ? 0 : Math.min(Math.max(0, focus - half), sql.length - limit), end = full ? sql.length : Math.min(sql.length, start + limit);
    const lo = Math.max(start, range.start), hi = Math.min(end, range.end);
    return {
      before: (start ? '…' : '') + sql.slice(start, lo),
      token: hi > lo ? sql.slice(lo, hi) : '',
      after: sql.slice(Math.max(lo, hi), end) + (end < sql.length ? '…' : '')
    };
  }
  function code(sql, range, full, limit) {
    if(full&&range.ranges){
      let at=0,out='';
      for(const {start,end} of range.ranges){
        out+=esc(sql.slice(at,start))+(start===end?'<mark class="query-insertion"></mark>':'<mark>'+esc(sql.slice(start,end))+'</mark>');
        at=end;
      }
      return out+esc(sql.slice(at));
    }
    const { before, token, after } = excerpt(sql, range, full, limit);
    return esc(before) + (token ? '<mark>' + esc(token) + '</mark>' : '') + esc(after);
  }

  const editor = () => typeof module !== 'undefined' && module.exports ? require('./sqled') : SqlEd;
  function markedCode(document, sql, range, full, limit) {
    const pre = document.createElement('pre');
    const { before, token, after } = excerpt(sql, range ?? { start: 0, end: 0 }, full, limit);
    // Keep the exact attempt and its difference range, even when the answer wraps.
    function append(parent, fragment) {
      const parts = editor().tokens(fragment);
      for (let i=0; i<parts.length; i++) {
        const cls = editor().tokenClass(parts,i), text = parts[i][1];
        if (!cls) { parent.append(text); continue; }
        const span = document.createElement('span');
        span.className = 's-' + cls;
        span.textContent = text;
        parent.append(span);
      }
    }
    if(range?.ranges){
      let at=0;
      for(const {start,end} of range.ranges){
        append(pre,sql.slice(at,start));
        const mark=document.createElement('mark');
        if(start===end)mark.className='query-insertion';
        else append(mark,sql.slice(start,end));
        pre.append(mark);
        at=end;
      }
      append(pre,sql.slice(at));
      return pre;
    }
    append(pre,before);
    if (token) {
      const mark = document.createElement('mark');
      append(mark,token);
      pre.append(mark);
    }
    append(pre,after);
    return pre;
  }

  function queryCard(document, label, text, range, className) {
    const query = document.createElement('section');
    query.className = className;
    const heading = document.createElement('b');
    heading.textContent = label;
    query.append(heading, markedCode(document, text, range, true));
    return query;
  }

  // Format only what we display. Keep compact literals the editor tokenizes
  // as multiple words intact (for example 1e-3 and x'1234').
  function displaySolution(sql) {
    const syntax = editor();
    if (/\d[eE][+-]?\d|\b0x[0-9a-f]|\bx'/i.test(sql)) return sql;
    const formatted = syntax.format(sql);
    const signature = text => syntax.tokens(text).filter(([type]) => type !== 'ws')
      .map(([type,value]) => type === 'w' ? value.toUpperCase() : value);
    const original = signature(sql), shown = signature(formatted);
    return original.length === shown.length && original.every((v,i) => v === shown[i]) ? formatted : sql;
  }

  function solutionCard(document, model) {
    const label = model.correct ? 'Your query' : model.corrected ? 'Corrected query' : 'One correct solution';
    const text = displaySolution(model.solution);
    const mark = model.error || model.correct ? null : aligned(model.yours, text).solution;
    return queryCard(document, label, text, mark, 'query-solution');
  }

  function queryPair(document, model, solutionOnly = false) {
    const pair = document.createElement('div');
    pair.className = 'query-pair';
    if (!solutionOnly && model.yours)
      pair.append(queryCard(document, 'Your query', model.yours, model.diff?.yours, 'query-yours'));
    if (model.solution) pair.append(solutionCard(document, model));
    return pair;
  }

  function queryDisclosure(document, model, open = false) {
    const detail = document.createElement('details');
    const summary = document.createElement('summary');
    detail.className = 'query-disclosure';
    detail.open = Boolean(open);
    const updateLabel = () => {
      summary.textContent = detail.open ? 'Show less' : model.solution ? 'Full queries' : 'Full query';
    };
    detail.addEventListener('toggle', updateLabel);
    updateLabel();
    detail.append(summary, queryPair(document, model));
    return detail;
  }

  function repairView(document, model) {
    const panel = document.createElement('section');
    panel.className = 'query-feedback query-fix';
    panel.setAttribute('aria-label', 'Query feedback');
    const error = document.createElement('p');
    error.className = 'query-error';
    error.setAttribute('role', 'alert');
    error.textContent = 'One free fix. ' + model.error;
    const note = document.createElement('p');
    note.className = 'cap2';
    note.textContent = 'Another error uses your turn.';
    panel.append(error, note);
    return panel;
  }

  function html(model, { power: effect = 0, free = false, open = false, hidePower = false, note = '' } = {}) {
    const pct = Math.round(Math.max(0, Math.min(1, effect)) * 100);
    const bar = free ? '<b>One free fix</b>' : hidePower ? '' : `<div class="query-power"><b>${pct}% power</b><span>${esc(note || (pct === 100 ? 'Full strength' : pct ? 'Reduced strength' : 'No useful effect'))}</span></div><div class="query-meter" role="meter" aria-label="Query power" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>`;
    if (!model && hidePower) return '';
    if (!model) return `<section class="query-feedback query-clean">${bar}</section>`;
    const solution = !free && model.solution && displaySolution(model.solution);
    const limit = free ? RULES.repairSnippet : RULES.snippet, errorLimit = 220;
    const long = model.yours.length > limit || solution?.length > limit || model.error?.length > errorLimit;
    const error = model.error && !open && model.error.length > errorLimit ? model.error.slice(0, errorLimit) + '…' : model.error;
    const explanation = error ? `<p class="query-error">${esc(error)}</p>` : !free && model.message ? `<p class="query-explain">${esc(model.message)}</p>` : '';
    const mark = solution && !model.error ? difference(model.yours, solution).solution : model.diff.solution;
    const pair = solution ? `<div class="query-solution"><b>${model.corrected ? 'Corrected query' : 'One correct solution'}</b><pre>${code(solution, mark, open, limit)}</pre></div>` : '';
    const counts = solution && model.counts ? `<small>${esc(model.counts)}</small>` : '';
    const expand = long ? `<button class="btn sm quiet" data-a="fcompare" aria-expanded="${open}">${open ? 'Show less' : solution ? 'Full queries' : 'Full query'}</button>` : '';
    return `<section class="query-feedback${free ? ' query-fix' : ''}" aria-label="${solution ? 'Query comparison' : 'Query feedback'}">${bar}${explanation}<div class="query-pair"><div class="query-yours"><b>Your query</b><pre>${code(model.yours, model.diff.yours, open, limit)}</pre></div>${pair}</div>${counts}${expand}${free ? '<p class="cap2">Edit and try again. Another query that cannot run uses your turn.</p>' : ''}</section>`;
  }
  return { RULES, combatGrade, tokens, difference, explain, prepare, power, displaySolution, queryPair, queryDisclosure, repairView, html };
})();
if (typeof module !== 'undefined') module.exports = QueryFeedback;
