/* Local, non-executing SQL help. The caller owns prompt identity, entitlement and saving. */
const SqlAssist = (() => {
  const VERSION = 1;
  const RATES = [{ xp: 100, damage: 100 }, { xp: 85, damage: 95 }, { xp: 70, damage: 90 }, { xp: 55, damage: 85 }];
  const offeredReferences = new WeakMap();
  const COPIES = ['original', 'assisted'];
  const GAP_OPEN = '⟦', GAP_CLOSE = '⟧';
  const clamp = (value, max) => Number.isFinite(value) ? Math.min(max, Math.max(0, Math.trunc(value))) : 0;
  const empty = () => ({ sql: '', start: 0, end: 0, direction: 'none', scrollTop: 0, scrollLeft: 0 });
  function normalize(value) {
    const sql = typeof value?.sql === 'string' ? value.sql : '';
    const start = clamp(value?.start, sql.length);
    return {
      sql, start, end: Math.max(start, clamp(value?.end ?? start, sql.length)),
      direction: ['forward', 'backward'].includes(value?.direction) ? value.direction : 'none',
      scrollTop: clamp(value?.scrollTop, Number.MAX_SAFE_INTEGER),
      scrollLeft: clamp(value?.scrollLeft, Number.MAX_SAFE_INTEGER)
    };
  }

  function create(scope) {
    if (typeof scope !== 'string' || !scope) throw new TypeError('SQL Assist needs a prompt scope.');
    return { version: VERSION, scope, revision: 0, tier: 0, active: 'original', original: empty(), assisted: empty(), clue: '' };
  }

  function restore(saved, scope) {
    const initial = create(scope);
    if (saved?.version !== VERSION || saved.scope !== scope) return initial;
    const tier = clamp(saved.tier, 3);
    return {
      ...initial, tier,
      revision: clamp(saved.revision, Number.MAX_SAFE_INTEGER - 2),
      active: tier && COPIES.includes(saved.active) ? saved.active : 'original',
      original: normalize(saved.original), assisted: tier ? normalize(saved.assisted) : empty(),
      clue: tier && typeof saved.clue === 'string' ? saved.clue : ''
    };
  }

  function storedDraft(saved, scope) {
    return saved?.drafts?.[scope] ?? (saved?.scope === scope ? saved : null);
  }

  function storeDraft(saved, state) {
    const existing = saved?.drafts ?? (saved?.version === VERSION && saved.scope ? { [saved.scope]: saved } : {});
    return { drafts: { ...existing, [state.scope]: state } };
  }

  function update(state, input) {
    const next = normalize(input);
    const previous = state[state.active];
    if (Object.keys(next).every(key => next[key] === previous[key])) return state;
    return { ...state, revision: state.revision + 1, [state.active]: next };
  }

  function toggle(state) {
    if (!state.tier) return state;
    const active = state.active === 'original' ? 'assisted' : 'original';
    return { ...state, active, revision: state.revision + 1 };
  }

  function gaps(sql) {
    return Array.from(sql.matchAll(/⟦([^⟦⟧\r\n]+)⟧/g), match => ({
      label: match[1], start: match.index, end: match.index + match[0].length
    }));
  }

  function draft(state) {
    const current = state[state.active];
    return { ...current, gaps: gaps(current.sql) };
  }

  const blocked = state => /[⟦⟧]/.test(state[state.active].sql);

  // Scan SQLite token boundaries. This deliberately does not decide whether a draft
  // is valid or equivalent. Comments, literals and nested clauses cannot become
  // top-level template anchors.
  function tokenize(source, { partial = false } = {}) {
    const pattern = /\s+|⟦[^⟦⟧\r\n]+⟧|--[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|[xX]'(?:[^']|'')*'|'(?:[^']|'')*'|"(?:[^"]|"")*"|`(?:[^`]|``)*`|\[[^\]]*\]|[A-Za-z_\u0080-\uFFFF][\w$\u0080-\uFFFF]*|(?:0[xX][0-9a-fA-F]+|\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|->>|->|==|!=|<>|<=|>=|\|\||<<|>>|[(),.;*+=<>/%&|~?:@$-]/gy;
    const tokens = [];
    let depth = 0, comments = false;
    while (pattern.lastIndex < source.length) {
      const match = pattern.exec(source);
      if (!match) return null;
      const text = match[0];
      if (/^\s/.test(text)) continue;
      if (text.startsWith('--') || text.startsWith('/*')) {
        if (text.startsWith('/*') && !text.endsWith('*/')) return null;
        comments = true;
        continue;
      }
      if (text === ')') depth--;
      if (depth < 0) return null;
      tokens.push({ text, key: /^[a-z_]\w*$/i.test(text) ? text.toUpperCase() : text, at: match.index, end: pattern.lastIndex, depth });
      if (text === '(') depth++;
    }
    return depth && !partial ? null : { tokens, comments };
  }

  const PRIMARY = {
    SELECT: 'columns', FROM: 'table', WHERE: 'condition', HAVING: 'group condition',
    'GROUP BY': 'grouping columns', 'ORDER BY': 'sort order', LIMIT: 'row limit',
    OFFSET: 'row offset', JOIN: 'joined table', ON: 'join condition', USING: 'shared columns',
    SET: 'changes', VALUES: 'new values', WITH: 'named query', UPDATE: 'table',
    'INSERT INTO': 'table and columns', 'DELETE FROM': 'table', 'CREATE TABLE': 'table definition',
    'CREATE VIEW': 'view name', 'CREATE INDEX': 'index name', 'CREATE UNIQUE INDEX': 'index name',
    'UNION': 'other query', INTERSECT: 'other query', EXCEPT: 'other query'
  };
  const important = ['columns', 'condition', 'join condition', 'named query', 'new values', 'changes', 'table definition', 'other query'];
  const pairs = new Set(['GROUP BY', 'ORDER BY', 'INSERT INTO', 'DELETE FROM', 'CREATE TABLE', 'CREATE VIEW', 'CREATE INDEX']);
  const joinWords = new Set(['LEFT', 'RIGHT', 'FULL', 'OUTER', 'INNER', 'CROSS', 'NATURAL']);
  const ddl = new Set(['CREATE TABLE', 'CREATE VIEW', 'CREATE INDEX', 'CREATE UNIQUE INDEX']);

  function sections(source, scan) {
    const tokens = scan?.tokens.filter(token => token.depth === 0);
    if (!tokens?.length || tokens.slice(0, -1).some(token => token.key === ';')) return null;
    const end = tokens.at(-1).key === ';' ? tokens.at(-1).at : source.length;
    const anchors = [];
    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      const next = tokens[i + 1], third = tokens[i + 2];
      const pair = token.key + ' ' + next?.key;
      let key = token.key, last = token;
      if (pairs.has(pair)) {
        key = pair;
        last = next;
        i++;
      } else if (pair === 'CREATE UNIQUE' && third?.key === 'INDEX') {
        key = 'CREATE UNIQUE INDEX';
        last = third;
        i += 2;
      } else if (joinWords.has(key)) {
        let j = i + 1;
        while (joinWords.has(tokens[j]?.key)) j++;
        if (tokens[j]?.key !== 'JOIN') continue;
        key = 'JOIN';
        last = tokens[j];
        i = j;
      } else if (key === 'SELECT' && (next?.key === 'DISTINCT' || next?.key === 'ALL')) {
        last = next;
        i++;
      } else if (key === 'UNION' && next?.key === 'ALL') {
        last = next;
        i++;
      }
      if (key === 'ON' && anchors[0] && ddl.has(anchors[0].key)) {
        anchors.push({ key: 'ON INDEX', at: token.at, end: last.end });
      } else if (Object.hasOwn(PRIMARY, key)) {
        anchors.push({ key, at: token.at, end: last.end });
      }
    }
    if (anchors[0]?.at !== tokens[0].at) return null;
    return anchors.map((anchor, i) => {
      const endAt = anchors[i + 1]?.at ?? end;
      const text = source.slice(anchor.end, endAt).trim();
      return {
        key: anchor.key, intro: source.slice(anchor.at, anchor.end),
        label: PRIMARY[anchor.key] || 'indexed table and columns', text,
        start: anchor.end, end: endAt
      };
    });
  }

  function transaction(source, scan) {
    const tokens = scan?.tokens;
    if (tokens?.[0]?.key !== 'BEGIN') return null;
    const ranges = [];
    let first = 0;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].depth || (tokens[i].key !== ';' && i !== tokens.length - 1)) continue;
      const last = tokens[i].key === ';' ? tokens[i - 1] : tokens[i];
      if (last && tokens[first] && last.end >= tokens[first].at) {
        const key = tokens[first].key;
        const text = source.slice(tokens[first].at, last.end);
        ranges.push({ key, text, control: ['BEGIN', 'COMMIT', 'END', 'ROLLBACK'].includes(key) });
      }
      first = i + 1;
    }
    return ranges.length >= 2 ? ranges : null;
  }

  const mark = label => GAP_OPEN + label + GAP_CLOSE;

  function numberLabels(parts) {
    const seen = new Map();
    return parts.map(part => {
      const ordinal = (seen.get(part.label) || 0) + 1;
      seen.set(part.label, ordinal);
      return { ...part, marker: mark(part.label + (ordinal === 1 ? '' : ' ' + ordinal)) };
    });
  }

  function teachingChoice(parts, tokens) {
    const hasWindow = tokens.some((token, i) => token.key === 'OVER' && tokens[i + 1]?.key === '(');
    const keys = hasWindow && parts[0].key !== 'WITH'
      ? ['SELECT']
      : ['WITH', 'ON', 'USING', 'HAVING', 'VALUES', 'SET', 'WHERE', 'GROUP BY', 'ORDER BY', 'LIMIT', 'SELECT'];
    for (const key of keys) {
      const part = parts.find(choice => choice.key === key);
      if (part) return part;
    }
    return parts[0];
  }

  function guide(reference) {
    const scan = tokenize(reference);
    const script = transaction(reference, scan);
    if (script) {
      const edits = numberLabels(script.filter(part => !part.control).map(part => ({ ...part, label: 'change statement' })));
      if (!edits.length) return null;
      let edit = 0;
      const partial = show => script.map(part => {
        if (part.control) return part.text;
        const entry = edits[edit++];
        return show && edit === 1 && edits.length > 1 ? entry.text : entry.marker;
      }).join(';\n') + ';';
      const first = partial(false);
      edit = 0;
      return {
        first, second: partial(true), clue: 'BEGIN groups changes. COMMIT keeps a group, and ROLLBACK undoes its uncommitted changes.'
      };
    }

    const all = sections(reference, scan);
    // Empty compound introducers (UNION ALL SELECT ...) are structural words.
    const choices = all?.filter(part => part.text && !['UNION', 'INTERSECT', 'EXCEPT'].includes(part.key));
    if (!choices?.length) {
      const head = scan?.tokens[0];
      if (!head || !/^[A-Z]+$/.test(head.key)) return null;
      return {
        first: head.text + ' ' + mark('statement body'), second: head.text + ' ' + mark('statement body'),
        clue: 'Use the prompt and the table definitions to fill in the rest of the statement.'
      };
    }
    const parts = numberLabels(all);
    const candidates = parts.filter(part => choices.some(choice => choice.start === part.start));
    const primary = teachingChoice(candidates, scan.tokens);
    const structural = candidates.filter(part => part !== primary);
    // Keep the main exercise open through both guided reveals.
    const weight = part => (part.key === 'FROM' ? -3 : part.key === 'JOIN' ? -2 : important.includes(part.label) ? 1 : 0);
    const revealOrder = structural.toSorted((a, b) => weight(a) - weight(b));
    const firstCount = Math.min(Math.floor(candidates.length / 2), Math.max(0, structural.length - 1));
    const secondCount = Math.min(Math.ceil(candidates.length * .75), structural.length);
    revealOrder.slice(0, secondCount).forEach((part,i) => { part.visibleAt = i < firstCount ? 1 : 2; });
    const render = tier => parts.map(part => part.intro +
      (part.text ? ' ' + (part.visibleAt <= tier ? part.text : part.marker) : '')).join(' ');
    const next = revealOrder[firstCount];
    return {
      parts, first: render(1), second: render(2),
      clue: next ? next.intro + ' ' + next.text : (
        clauseHelp[primary.key] || 'Choose the columns or expressions that the prompt asks you to return.'
      )
    };
  }

  function writtenClue(sql) {
    const scan = tokenize(sql, { partial: true });
    if (!scan || scan.comments || scan.tokens.some(token => token.key === ';')) return '';
    const last = scan.tokens.at(-1);
    if (!last) return '';
    if (last.text === ',' && last.depth === 0) return 'Add another column or expression after the comma.';
    if (last.key === 'FROM') return 'Add a table name after FROM. You can look it up in Tables.';
    if (last.key === 'WHERE' || (last.depth === 0 && ['=', '!=', '<>', '>', '<', '<=', '>='].includes(last.key)))
      return 'Finish the condition so SQLite can decide which rows to keep.';
    return '';
  }

  const isGap = token => token?.text.startsWith(GAP_OPEN);
  const identifier = token => token && /^(?:[a-z_]\w*|"[^"]+"|\[[^\]]+\]|`[^`]+`)$/i.test(token.text);

  const nameKey = token => identifier(token) && !/^[a-z_]\w*$/i.test(token.text)
    ? token.text.slice(1,-1).toUpperCase() : token.key;

  // Keep both positions for 'c.name'. When adding a column, include its
  // qualifier. When fixing a spelling, change the column name alone.
  function comparable(tokens, qualifier) {
    const fields = [];
    for (let i=0; i<tokens.length; i++) {
      const start = tokens[i].at;
      if (qualifier && nameKey(tokens[i]) === qualifier && tokens[i+1]?.key === '.' && tokens[i+2]) i+=2;
      fields.push({...tokens[i], start, key:nameKey(tokens[i])});
    }
    return fields;
  }

  function repairBody(tokens, body, qualifier, marker, clause) {
    const have = comparable(tokens, qualifier), want = comparable(tokenize(body).tokens, qualifier);
    let i = 0;
    while (i < have.length && i < want.length && have[i].key === want[i].key) i++;
    if (i === want.length) return;
    if (i === have.length) {
      const comma = want[i].key === ',';
      const next = want[i + Number(comma)];
      if (!next) return;
      const end = tokens.at(-1).end;
      return {start:end, end, text:(comma ? ', ' : ' ') + (marker || body.slice(next.start))};
    }

    // A lone constant cannot stand in for a requested set of fields. Keep
    // surrounding comments and leave constant answers and expressions alone.
    const literal = token => Number.isFinite(Number(token.text)) || token.text.startsWith("'");
    if (clause === 'SELECT' && tokens.length === 1 && literal(tokens[0]) &&
        (want.some(token => token.key === ',' && token.depth === 0) ||
         want.length === 1 && (want[0].key === '*' || identifier(want[0])))) {
      return {start:tokens[0].at, end:tokens[0].end, text:marker || body};
    }

    // Find an isolated hole or typo with matching neighbours on both sides.
    let a = have.length - 1, b = want.length - 1;
    while (a >= i && b >= i && have[a].key === want[b].key) { a--; b--; }
    if (b < i) return;
    const columns = list => list.every((token,n) => n % 2 ? token.key === ',' : identifier(token) || isGap(token));
    if (a < i && want[b].key === ',' && columns(want) && columns(have)) {
      const at = have[i].start;
      return {start:at, end:at, text:(marker || body.slice(want[i].start,want[b].at)) + ', '};
    }
    if (a !== i) return;
    const token = have[i];
    // Sort keys may be aliases. Leave them and equivalent numeric spellings
    // alone, even if the reference uses the underlying column or an integer.
    const differentValue = /^'.*'$/s.test(token.text) && /^'.*'$/s.test(want[i].text) ||
      [token,want[i]].every(t => Number.isFinite(Number(t.text))) && Number(token.text) !== Number(want[i].text);
    const typo = b === i && (clause === 'SELECT' && columns(want) && columns(have) ||
      i === 2 && have.length === 3 && /^[<>=!]+$/.test(have[1].key) && differentValue);
    if (!isGap(token) && !typo) return;
    const start = token.start === token.at ? want[i].start : want[i].at;
    return {start:token.at, end:token.end, text:marker || body.slice(start,want[b].end)};
  }

  function binding(tokens) {
    const [table, second, third] = tokens;
    const name = second?.key === 'AS' ? third : second;
    if ((!identifier(table) && !isGap(table)) || (second && !identifier(name)) || tokens.length > (second?.key === 'AS' ? 3 : 2)) return null;
    return {table, name:name ?? table};
  }

  // Patch the guided copy at token boundaries. Only insert text already visible
  // at this tier. The reference is a teaching example, not an equivalence test.
  function extendDraft(sql, template, tier) {
    const example = tier === 1 ? template.first : template.second;
    if (!sql.trim() || sql === template.first) return example;
    const scan = tokenize(sql);
    if (!scan) return null;
    if (!scan.tokens.length) return sql + '\n' + example;
    const written = sections(sql, scan);
    const target = template.parts;
    if (written?.[0]?.key !== 'SELECT' || target?.[0]?.key !== 'SELECT' ||
        new Set(target.map(part => part.key)).size !== target.length ||
        scan.tokens.some(token => token.depth && token.key === 'SELECT')) return null;

    // Align a subsequence of the same clauses. Skip unfamiliar shapes rather
    // than mixing two different ways of answering a question.
    const matches = new Map();
    const aliases = new Map();
    let index = 0;
    for (const part of target) {
      const actual = written[index];
      if (actual?.key !== part.key) continue;
      index++;
      const tokens = scan.tokens.filter(token => token.at >= actual.start && token.end <= actual.end);
      matches.set(part, {actual, tokens});
      if (!['FROM','JOIN'].includes(part.key) || !tokens.length || (tokens.length === 1 && isGap(tokens[0]))) continue;
      const expected = binding(tokenize(part.text).tokens), entered = binding(tokens);
      if (!expected || !entered) return null;
      aliases.set(nameKey(expected.name), entered.name === entered.table && nameKey(expected.table) !== nameKey(entered.table)
        ? expected.table : entered.name);
    }
    if (index !== written.length) return null;
    const single = !target.some(part => part.key === 'JOIN');
    const qualifier = single && aliases.size && nameKey(aliases.values().next().value);
    const edits = [];
    const insert = (at, text) => edits.push({start:at, end:at, text:' ' + text});
    let end;
    for (const part of target) {
      const table = part.key === 'FROM' || part.key === 'JOIN';
      const visible = part.visibleAt <= tier;
      // Rebind only qualified tokens, never a string literal or a comment.
      let body = part.text;
      const expected = tokenize(body).tokens;
      for (let i = expected.length - 2; i >= 0; i--) {
        const token = expected[i], alias = aliases.get(nameKey(token));
        if (alias && expected[i + 1].key === '.') {
          body = body.slice(0, token.at) + alias.text + body.slice(token.end);
        }
      }
      const replacement = visible ? body : part.marker;
      const match = matches.get(part);
      if (!match) {
        insert(end, part.intro + ' ' + replacement);
        continue;
      }
      const {actual, tokens} = match;
      end = tokens.at(-1)?.end ?? actual.start;
      if (part.key === 'SELECT' && /DISTINCT$/i.test(part.intro) && /^SELECT$/i.test(actual.intro))
        insert(actual.start, 'DISTINCT');
      if (!tokens.length) {
        insert(end, replacement);
        continue;
      }
      if (table && (tokens.length > 1 || !isGap(tokens[0]))) {
        if (nameKey(tokens[0]) !== nameKey(expected[0]))
          edits.push({start:tokens[0].at, end:tokens[0].end, text:visible ? expected[0].text : part.marker});
        continue;
      }
      const edit = repairBody(tokens, body, qualifier, !visible && part.marker, part.key);
      if (edit) edits.push(edit);
    }
    // Equal offsets occur when the last written clause also has an open field.
    // Apply edits backwards so the new field precedes any appended clauses.
    for (const edit of edits.reverse()) sql = sql.slice(0,edit.start) + edit.text + sql.slice(edit.end);
    return sql;
  }

  // The same policy drives the visible price and settlement, including
  // carried batch credits whose XP owner is a different object.
  function isPractice(session) {
    return !!session && (['firstpractice','intro','learning'].includes(session.kind) ||
      session.mode==='practice' || session.teachingRow!=null || !!session.reidBench ||
      !!session.guidedWork || (session.kind==='farm' && !!(session.req?.practice||session.req?.unpaid)));
  }
  function workTier(session) {
    if(!session || session.workDecision?.reason==='voluntary' || isPractice(session))return 0;
    return [1,2,3].includes(session.assistTier)?session.assistTier:0;
  }
  function offersHelp(session,task) {
    if(!session||!task?.sql||task.sandbox||task.sparPreview||session.kind==='cargo'||
      session.ent?.rankedOpponent||session.kind==='contract'||session.mode==='duel'||session.mode==='watch'||
      session.opponent?.trial||session.shown||session.orderId||session.sponsor||session.inspection)return false;
    // Ordinary field prompts disable the old paid Hint Key. Preserve that
    // restriction without silently withdrawing the shared Assist option.
    if(session.noHint)return session.kind==='farm'&&session.req?.op!=='masterystudy'&&
      (!!session.workDecision?.prompt || isPractice(session));
    return true;
  }
  // Move to the table only after all requested columns have been entered.
  // Count outer commas, never commas inside a string, function or subquery.
  function readyForTable(reference, prefix) {
    const projection=sections(reference,tokenize(reference))?.find(part=>part.key==='SELECT');
    const requested=tokenize(projection?.text||'')?.tokens.filter(t=>!t.depth&&t.key===',').length || 0;
    const entered=tokenize(prefix)?.tokens.filter(t=>!t.depth);
    return !!entered?.length && !['SELECT',',','DISTINCT','ALL'].includes(entered.at(-1).key) &&
      entered.filter(t=>t.key===',').length>=requested;
  }

  function multipleColumns(sql) {
    const parsed=tokenize(sql);
    if(!parsed)return false;
    let list=false;
    for(const token of parsed.tokens){
      if(token.depth!==0)continue;
      if(token.key==='SELECT')list=true;
      else if(token.key==='FROM')list=false;
      else if(list&&token.key===',')return true;
    }
    return false;
  }

  function consequence(tier,options={}) {
    const mode=options.mode||'combat';
    const rated=!options.free&&mode!=='voluntary'&&mode!=='practice'&&mode!=='support';
    const rates=rated?RATES[tier]||RATES[0]:RATES[0];
    return {xp:rates.xp,damage:mode==='combat'||mode==='basic'?rates.damage:100};
  }
  function offer(state, reference, options) {
    if (state.tier >= 3 || typeof reference !== 'string' || !reference.trim() || /[⟦⟧]/.test(reference)) return null;
    const template = guide(reference);
    if (!template) return null;
    const tier = state.tier + 1, full = tier === 3;
    const free = !!options.free, mode = options.mode || 'combat';
    const effectiveTier = Math.max(tier, options.minimumTier ?? 0);
    const rates = consequence(effectiveTier,options), damage=rates.damage;
    const cost = free || mode === 'practice' ? 'Free.'
      : mode === 'voluntary' ? 'No bonus or mastery for this attempt.'
      : mode === 'support' ? 'Normal support effect. No SQL mastery.'
      : mode === 'basic' ? (effectiveTier === 3 ? '1 action · ' : '') + damage + '% damage · '+rates.xp+'% kill XP · No mastery'
      : mode === 'counter' ? rates.xp + '% of eligible kill XP on counter hits. No SQL mastery.'
      : mode === 'work' ? rates.xp + '% of eligible XP. No bonus or mastery.'
      : rates.xp + '% of eligible kill XP and ' + damage + '% damage. No mastery.';
    const clue = state.tier === 0 ? writtenClue(state.original.sql) : '';
    const label = full ? 'Reveal the full solution' : tier === 1
      ? clue ? 'Get a clue and open a guided copy' : 'Open a guided example'
      : state.assisted.sql === template.first && template.first !== template.second
        ? 'Reveal another part of the example' : 'Show a clue for the next part';
    return { tier, full, label, cost, xp: rates.xp, damage, revision: state.revision, scope: state.scope };
  }

  function preview(state, reference, options = {}) {
    const next = offer(state, reference, options);
    if (next) offeredReferences.set(next, reference);
    return next;
  }

  function reveal(state, reference, expected, options = {}) {
    const current = offer(state, reference, options);
    if (!current || !expected || offeredReferences.get(expected) !== reference ||
        Object.keys(current).some(key => current[key] !== expected[key]) ||
        (current.full && options.confirmFull !== true)) return null;

    let sql = reference, clue = '';
    if (!current.full) {
      const template = guide(reference);
      const active = state[state.active].sql;
      const guided = extendDraft(active, template, current.tier);
      sql = guided ?? active;
      clue = writtenClue(active);
      if (!clue && sql === active) clue = current.tier === 2 ? template.clue :
        'Check the requested columns, source and conditions. Your SQL is still here.';
    }
    const assisted = sql === state[state.active].sql ? state[state.active] : normalize({ sql, ...gaps(sql)[0] });
    return { ...state, assisted, clue, active: 'assisted', tier: current.tier, revision: state.revision + 1 };
  }

  const TABLE_MEANING = {
    purchases: 'one purchase per row', orders: 'one order per row', sales_orders: 'one order per row',
    customers: 'one customer per row', customer_accounts: 'one account per row',
    inventory_items: 'one item per row', suppliers: 'one supplier per row', sales_staff: 'one staff member per row'
  };
  const FIELD_MEANING = {
    order_id: 'order number', receipt_no: 'receipt number', receipt_id: 'receipt number',
    order_date: 'order date', order_total: 'order total', purchase_date: 'purchase date', stock_qty: 'quantity in stock'
  };

  const clauseHelp = {
    WITH: 'WITH names an intermediate query for use later in the statement.',
    JOIN: 'JOIN matches rows from another table.',
    ON: 'ON sets the condition for matching rows in a join.',
    USING: 'USING matches rows on the named columns shared by the tables.',
    WHERE: 'WHERE keeps rows that meet the condition.',
    'GROUP BY': 'GROUP BY collects rows that share the listed values.',
    HAVING: 'HAVING keeps groups that meet the condition.',
    'ORDER BY': 'ORDER BY sets the order of the returned rows.',
    LIMIT: 'LIMIT caps the number of rows returned.',
    OFFSET: 'OFFSET skips rows before returning the rest.',
    UNION: 'UNION combines the results of the two queries.',
    INTERSECT: 'INTERSECT keeps rows found in both results.',
    EXCEPT: 'EXCEPT removes rows also found in the second result.',
    'INSERT INTO': 'INSERT INTO names the table that receives new rows.',
    VALUES: 'VALUES gives SQLite the values for the new rows.',
    UPDATE: 'UPDATE names the table whose rows can change.',
    SET: 'SET gives the new values for the listed columns.',
    'DELETE FROM': 'DELETE FROM removes rows from the named table.',
    'CREATE TABLE': 'CREATE TABLE names the new table and defines its columns and constraints.',
    'CREATE VIEW': 'CREATE VIEW names a query so it can be used later like a table.',
    'CREATE INDEX': 'CREATE INDEX defines an index over the listed expressions.',
    'CREATE UNIQUE INDEX': 'CREATE UNIQUE INDEX requires indexed non-null values to be unique.',
    'ON INDEX': 'ON names the indexed table and lists the indexed expressions.'
  };

  function clauseText(part, tokens) {
    const text = part.text;
    let summary = clauseHelp[part.key] || 'Check this part of the statement against the prompt.';
    if (part.key === 'SELECT') {
      const columns = text.split(',').map(column => column.trim());
      const plain = columns.every(column => /^[a-z_]\w*(?:\s*\.\s*[a-z_]\w*)?$/i.test(column));
      if (text === '*') summary = 'SELECT * keeps every column from the source.';
      else if (plain && columns.length === 1) {
        const column = columns[0];
        const name = column.split('.').at(-1).trim().toLowerCase();
        const meaning = Object.hasOwn(FIELD_MEANING, name) && FIELD_MEANING[name];
        summary = 'SELECT ' + column + ' keeps only ' + (meaning ? 'the ' + meaning : 'that') + ' column.';
      } else if (plain) {
        summary = 'SELECT returns ' + columns.join(', ') + ' in that order. The commas separate the names.';
      } else summary = 'SELECT sets the columns and expressions to return.';
      if (/\bDISTINCT$/i.test(part.intro)) summary += ' DISTINCT removes repeated result rows.';
    } else if (part.key === 'FROM') {
      const name = /^[a-z_]\w*$/i.test(text) ? text.toLowerCase() : '';
      summary = name ? 'FROM ' + text + ' reads rows from the ' + text + ' table.' : 'FROM names the source of the rows.';
      if (Object.hasOwn(TABLE_MEANING, name)) summary += ' The table has ' + TABLE_MEANING[name] + '.';
    } else if (part.key === 'JOIN' && /\bLEFT\b/i.test(part.intro)) {
      summary = 'LEFT JOIN keeps rows from the left side even when no row on the right matches.';
    } else if (part.key === 'UNION' && /\bALL\b/i.test(part.intro)) {
      summary = 'UNION ALL appends rows from both queries and keeps repeats.';
    }
    const window = tokens.some((token, i) => token.key === 'OVER' && tokens[i + 1]?.key === '(' &&
      token.at >= part.start && token.at < part.end);
    return { summary, window };
  }

  const PROCESS_ORDER = ['WITH', 'FROM', 'JOIN', 'ON', 'USING', 'WHERE', 'GROUP BY', 'HAVING', 'SELECT',
    'UNION', 'INTERSECT', 'EXCEPT', 'ORDER BY', 'LIMIT', 'OFFSET'];

  function describe(sql) {
    const scan = tokenize(sql);
    if (!scan) return [];
    const script = transaction(sql, scan);
    if (script) return script.map(part => ({
      BEGIN: 'BEGIN starts a group of changes.',
      COMMIT: 'COMMIT keeps the changes made in that group.',
      END: 'END keeps the changes made in that group.',
      ROLLBACK: 'ROLLBACK undoes uncommitted changes in that group.'
    })[part.key] || 'Inside the transaction, the ' + part.key + ' statement makes a change.');
    const parts = sections(sql, scan);
    if (!parts?.length) return [];
    // Each branch of a compound query has its own clause order. Leave complex
    // branches in source order and describe only verified top-level structure.
    const simple = parts[0].key === 'SELECT' && !parts.some(part => ['UNION', 'INTERSECT', 'EXCEPT', 'WITH'].includes(part.key));
    const ordered = simple ? parts.toSorted((a, b) => PROCESS_ORDER.indexOf(a.key) - PROCESS_ORDER.indexOf(b.key)) : parts;
    const lines = [];
    for (const part of ordered) {
      if (!part.text && !['UNION', 'INTERSECT', 'EXCEPT'].includes(part.key)) continue;
      const info = clauseText(part, scan.tokens);
      lines.push(info.summary);
      if (part.key === 'WHERE' && part.text.length <= 120 && !/[()]/.test(part.text)) lines.push('Your condition is ' + part.text + '.');
      if (info.window) lines.push('OVER defines the rows a window function can use. An ORDER BY inside OVER sets window order. An outer ORDER BY sets result order.');
    }
    return lines;
  }

  function gradeReason(grade, writes) {
    if (grade.err) return grade.err;
    if (grade.ok) return writes ? 'The practice database passes the requested check.' : 'Your result matches the request.';
    const got = grade.got, want = grade.want;
    if (writes) return grade.msg || 'The practice database differs from the requested state after your statements.';
    if (grade.why === 'must') return grade.msg || 'The result matches. This exercise also requires a particular SQL technique.';
    if (grade.why === 'order') return 'You returned the right rows. Check the order requested in the question.';
    if (grade.why === 'colorder') return 'You returned the right values. Check the column order after SELECT.';
    if (got?.cols && want?.cols && (grade.why === 'colcount' || grade.why === 'values')) {
      const missing = want.cols.filter(name => !got.cols.includes(name));
      const extra = got.cols.filter(name => !want.cols.includes(name));
      if (missing.length === 1 && extra.length === 1 &&
          Object.hasOwn(FIELD_MEANING, missing[0]) && Object.hasOwn(FIELD_MEANING, extra[0])) {
        return 'Your result has ' + extra[0] + '. The request calls for ' +
          FIELD_MEANING[missing[0]] + '. Check the columns after SELECT.';
      }
    }
    if (grade.why === 'rowcount' && Array.isArray(got?.rows) && Array.isArray(want?.rows)) {
      const count = Math.abs(got.rows.length - want.rows.length);
      return 'Your query returned ' + count + (got.rows.length > want.rows.length ? ' more ' : ' fewer ') +
        (count === 1 ? 'row' : 'rows') + ' than requested.';
    }
    return grade.msg || 'Compare the returned values with the question.';
  }

  function describeRepair(sql, error) {
    const missing = /^No such table: ([a-z_]\w*)\./i.exec(error)?.[1];
    if (!missing) return [];
    const source = sections(sql, tokenize(sql))?.find(part => part.key === 'FROM');
    if (source?.text.toLowerCase() !== missing.toLowerCase()) return [];
    return ['FROM ' + source.text + ' asks SQLite to read a table with that exact name.'];
  }

  function explain(sql, { columns, rows, error, grade, writes = false, reference, final = false, tier = 0 } = {}) {
    columns ??= grade?.got?.cols;
    rows ??= grade?.got?.rows;
    error ??= grade?.err;
    const count = Array.isArray(rows) ? rows.length : Number.isSafeInteger(rows) && rows >= 0 ? rows : null;
    const names = Array.isArray(columns) && columns.every(name => typeof name === 'string') ? columns : [];
    let summary = error ? String(error) : '';
    if (!summary && count !== null) summary = (writes ? 'The check after your changes returned ' : 'SQLite returned ') +
      count + (count === 1 ? ' row' : ' rows') +
      (names.length ? ' with ' + (names.length === 1 ? 'the column ' : 'the columns ') + names.join(', ') : '') + '.';
    const steps = typeof sql !== 'string' ? [] : error ? describeRepair(sql, error) : describe(sql);
    const worked = (final || tier === 3) && typeof reference === 'string' && reference.trim()
      ? { sql: reference, steps: describe(reference) }
      : null;
    return grade ? { summary, steps, worked, reason: gradeReason(grade, writes) } : { summary, steps, worked };
  }

  return { isPractice, workTier, offersHelp, readyForTable, multipleColumns, create, restore, storedDraft, storeDraft, update, toggle, draft, blocked, consequence, preview, reveal, explain };
})();

if (typeof module !== 'undefined') module.exports = SqlAssist;
