/* Shared SQL workbench. Activity adapters own the query, permissions and result. */
const MenuSqlWorkbench = (() => {
  const Sql = typeof module !== 'undefined' && module.exports ? require('./sqled') : SqlEd;
  const Feedback = typeof module !== 'undefined' && module.exports ? require('./query_feedback') : QueryFeedback;

  const mountedTouch = new WeakMap();
  const scrollByDocument = new WeakMap();

  function scrollSurface(root) {
    return root.closest('.sql-lesson-surface, .menu-ui-surface-workbench, .battle-workspace') ?? root;
  }

  function playScroll(surface, outcome, state) {
    const doc = surface.ownerDocument;
    const win = doc.defaultView;
    const reduced = win?.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!doc.body || !reduced || reduced.matches || doc.hidden ||
        !surface.isConnected || surface.closest('[hidden], [inert]')) return;
    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const layer = doc.createElement('div');
    layer.className = 'sql-scroll-motion';
    layer.dataset.scrollMotion = outcome;
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    Object.assign(layer.style, {
      left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px'
    });
    for (let edge = 0; edge < 2; edge++) {
      const seam = doc.createElement('span');
      seam.className = 'sql-scroll-seam';
      for (let stone = 0; stone < 3; stone++) seam.append(doc.createElement('i'));
      layer.append(seam);
    }
    let timeout;
    const viewport = win.visualViewport;
    const observer = outcome === 'open' && win.MutationObserver ? new win.MutationObserver(() => {
      const root = state.entry?.root.deref();
      if (!root?.isConnected || root.closest('[hidden], [inert]')) stop();
    }) : null;
    const stop = () => {
      if (state.stop !== stop) return;
      state.stop = null;
      layer.remove();
      if (outcome === 'open') surface.classList.remove('sql-scroll-opening');
      observer?.disconnect();
      win.clearTimeout(timeout);
      win.removeEventListener('resize', stop);
      win.removeEventListener('scroll', stop);
      win.removeEventListener('pagehide', stop);
      viewport?.removeEventListener('resize', stop);
      viewport?.removeEventListener('scroll', stop);
      reduced.removeEventListener('change', stop);
      doc.removeEventListener('visibilitychange', stop);
      doc.removeEventListener('pointerdown', stop, true);
      doc.removeEventListener('keydown', stop, true);
    };
    state.stop = stop;
    win.addEventListener('resize', stop);
    win.addEventListener('scroll', stop, { passive: true });
    win.addEventListener('pagehide', stop);
    viewport?.addEventListener('resize', stop);
    viewport?.addEventListener('scroll', stop);
    reduced.addEventListener('change', stop);
    doc.addEventListener('visibilitychange', stop);
    doc.addEventListener('pointerdown', stop, true);
    doc.addEventListener('keydown', stop, true);
    layer.addEventListener('animationend', event => {
      if (event.target === layer && !event.pseudoElement) stop();
    });
    timeout = win.setTimeout(stop, outcome === 'open' ? 550 : 700);
    observer?.observe(doc.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] });
    if (outcome === 'open') surface.classList.add('sql-scroll-opening');
    doc.body.append(layer);
  }

  function enterScroll(root, key, reveal = true) {
    const doc = root.ownerDocument;
    if (!doc.defaultView?.matchMedia) return;
    let state = scrollByDocument.get(doc);
    if (!state) scrollByDocument.set(doc, state = {});
    const surface = scrollSurface(root);
    if (state.entry?.root.deref() === root) return;
    const entry = { root: new WeakRef(root), surface: new WeakRef(surface), key: new WeakRef(key) };
    // The renderer can replace a writer during a repaint or move between SQL modes.
    const previous = state.entry?.root.deref();
    const switching = state.exiting || (state.entry &&
      (state.entry.key.deref() === key || (previous?.isConnected && !previous.closest('[hidden], [inert]'))));
    state.stop?.();
    state.entry = entry;
    if (reveal) queueMicrotask(() => {
      if (!switching && state.entry === entry && root.isConnected &&
          !root.closest('[hidden], [inert]')) playScroll(surface, 'open', state);
    });
  }

  function interruptScroll(root) {
    const state = root && scrollByDocument.get(root.ownerDocument);
    if (!root || state?.entry?.root.deref() !== root) return;
    state.stop?.();
    state.entry = null;
  }

  function exitScroll(root, outcome) {
    const state = root && scrollByDocument.get(root.ownerDocument);
    const entry = state?.entry;
    if (!entry || entry.root.deref() !== root) return;
    state.stop?.();
    state.entry = null;
    state.exiting = entry;
    // Measure before the renderer removes or hides the workbench. The layer
    // contains only ornament and never retains editor controls, text or drafts.
    const surface = entry.surface.deref();
    if (surface) playScroll(surface, outcome, state);
    queueMicrotask(() => {
      if (state.exiting === entry) state.exiting = null;
    });
  }

  const months = 'January February March April May June July August September October November December'.split(' ');
  const dates = new RegExp('^(' + months.join('|') + ') (\\d{1,2}),? (\\d{4})$');
  const digits = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
  const quote = value => "'" + value.replaceAll('’', "'").replaceAll("'", "''") + "'";

  // Parse only the wording on screen. Neither the answer nor the source rows are needed.
  function promptValues(question) {
    const found = [];
    const returns = question.search(/\nReturn [\w, ]+(?: · sorted as asked)?\.?($|\n)/);
    if (returns > 0) question = question.slice(0,returns);
    const pattern = /(?<!\w)'(?:''|[^'\n])*'|“[^”\n]+”|‘[^’\n]+’|"(?:[^"\n]|"")+"|\b[A-Z][a-z]+ \d{1,2},? \d{4}\b|\b\d{4}-\d{2}-\d{2}\b|(?<!\w)[-−]?\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*\b/g;
    for (const match of question.matchAll(pattern)) {
      const label = match[0], start = match.index, end = start + label.length;
      const before = question.slice(Math.max(0, start - 44), start);
      const alias = /\b(?:as|called|named|labelled|labeled|name (?:it|(?:the|that|this) (?:(?:first|second|third) )?(?:result column|result|value|column)))\s+$/i.test(before);
      const date = dates.exec(label);
      const cardinal = digits.indexOf(label);
      let sql;
      if (date) sql = quote(date[3] + '-' + String(months.indexOf(date[1])+1).padStart(2, '0') + '-' + date[2].padStart(2, '0'));
      else if (/^\d{4}-/.test(label)) sql = quote(label);
      else if (/^[-−]?\d/.test(label)) sql = label.replace('−','-');
      else if (/^['"“‘]/.test(label)) {
        const content = label.slice(1,-1).replaceAll("''", "'").replaceAll('""','"');
        sql = alias ? '"' + content.replaceAll('"','""') + '"' : quote(content);
      } else if (/^[A-Z][a-z]+$/.test(label) && /\b(?:named|called)\s+$/i.test(before)) sql = quote(label);
      else if (label.includes('_') || (alias && /^(?:$|[,.;)]| (?:and|or) )/.test(question.slice(end)) &&
          !/^(?:a|an|the|it|text|integer|real|null|as|well|many|of|if|each|two|three|YYYY|asked|shown|needed|before|follows)$/i.test(label))) sql = label;
      else if (cardinal > 1) sql = String(cardinal);
      else if (/^[A-Z][a-z]+$/.test(label) && /\b(?:is|are|either|neither|or|nor|of|display|equals?|with|in|graded|listed at)\s+$/.test(before) &&
          !/^(?:Circle|Order|From|Select|Return|Sort|Show|Count|Use|Group|Where|Tables|Commands|Assist)$/.test(label)) {
        const suffix = /^ (?:[A-Z][a-z]*|DC|\d+)\b/.exec(question.slice(end))?.[0] || '';
        found.push({start, end:end + suffix.length, label:label + suffix, sql:quote(label + suffix)});
        pattern.lastIndex += suffix.length;
        continue;
      }
      if (sql) found.push({start, end, label, sql});
    }
    return found;
  }

  function aliases(sql) {
    const tokens = Sql.tokens(sql).filter(([kind]) => kind !== 'ws' && kind !== 'cm');
    const names = new Map(), casts = [];
    for (const [i, [kind, name]] of tokens.entries()) {
      const previous = tokens[i-1]?.[1].toUpperCase();
      if (name === '(') casts.push(previous === 'CAST');
      if (name === ')') casts.pop();
      if (previous !== 'AS' || casts.at(-1) || !['id','w'].includes(kind)) continue;
      if (kind === 'id' && (name.length < 2 || name.at(-1) !== (name[0] === '[' ? ']' : name[0]))) continue;
      if (!names.has(name.toLowerCase())) names.set(name.toLowerCase(), name);
    }
    return [...names.values()];
  }

  // Leave unfinished literals, identifiers and comments entirely under the player's control.
  function inText(token) {
    if (!token) return false;
    const [type, value] = token;
    if (type === 'cm') return value.startsWith('--') || !value.endsWith('*/');
    if (type !== 'str' && type !== 'id') return false;
    if (value[0] === '[') return !value.endsWith(']');
    return !value.endsWith(value[0]) || value.split(value[0]).length % 2 === 0;
  }

  function capitalize(editor, before, delimiter) {
    if (!/[ (,\n)]/.test(delimiter)) return;
    const last = Sql.tokens(before).at(-1);
    if (last?.[0] !== 'w') return;
    const word = last[1].toLowerCase();
    if (Sql.UPWORD.has(word) || (delimiter === '(' && Sql.FN.has(word))) {
      const end = before.length;
      if (last[1] !== word.toUpperCase())
        editor.setRangeText(word.toUpperCase(), end - word.length, end, 'preserve');
    }
  }

  const operators = /^(?:[-+=*/%<>]|<=|>=|!=|==|<>|\|\|)$/;
  const unaryPrefix = /(?:^|[(,=<>!+*/%-]|\b(?:SELECT|WHERE|WHEN|THEN|ELSE|BETWEEN|AND|OR|LIMIT|OFFSET))\s*$/i;
  function editQuery(editor, value, kind) {
    let start = editor.selectionStart;
    const end = editor.selectionEnd;
    const put = text => editor.setRangeText(text, start, end, 'end');
    if (kind === 'delete') {
      if (start === end) start = Math.max(0,start - 1);
      return put('');
    }
    let before = editor.value.slice(0,start);
    const after = editor.value.slice(end);
    if (inText(Sql.tokens(before).at(-1))) return put(kind === 'return' ? '\n' : value);
    const line = before.split('\n').at(-1);
    const indent = /^\s*/.exec(line)[0];
    if (start === end) capitalize(editor, before, kind === 'return' ? '\n' : kind === 'clause' ? ' ' : value);
    if (kind === 'return') return put('\n' + indent + (/^\s*(WHERE|HAVING|ON|JOIN|LEFT JOIN)\b/i.test(line) ? '  ' : ''));
    const trimLeft = () => {
      const spaces = /\S( +)$/.exec(before)?.[1].length ?? 0;
      start -= spaces;
      before = before.slice(0,start);
    };
    const left = () => before && !/[\s.(]$/.test(before) ? ' ' : '';
    const right = after && /^[\s,);.]/.test(after) ? '' : ' ';
    if (kind === 'clause' && start === end && Sql.STARTS_LINE.has(value) && line.trim()) {
      trimLeft();
      return put('\n' + indent.replace(/  $/,'') + value + (value.endsWith('(') ? '' : right));
    }
    if (/^[,;.)]$/.test(value)) {
      trimLeft();
      return put(value + (value === ',' || value === ')' && /^\w/.test(after) ? right : ''));
    }
    if (value === '(') {
      const fn = /([a-z_]\w*) *$/i.exec(before)?.[1].toLowerCase();
      if (Sql.FN.has(fn)) trimLeft();
      return put((Sql.FN.has(fn) ? '' : left()) + '(');
    }
    if (operators.test(value)) {
      if (value === '*' && /(?:[.(]|\bSELECT)\s*$/i.test(before)) {
        if (/[.(] *$/.test(before)) trimLeft();
        return put(left() + '*' + (before.endsWith('(') ? '' : right));
      }
      if (/^[+-]$/.test(value) && unaryPrefix.test(before)) return put(left() + value);
      if ((/[<>!=] *$/.test(before) && value === '=') || (/< *$/.test(before) && value === '>')) {
        trimLeft();
        return put(value + right);
      }
      return put(left() + value + right);
    }
    if (value === "'") return put(left() + value);
    if (kind === 'word' || kind === 'clause') {
      const signed = /[+-]$/.test(before) && unaryPrefix.test(before.slice(0,-1));
      return put((signed ? '' : left()) + value + (/[(\s]$/.test(value) ? '' : right));
    }
    put(value);
  }

  function create(id, session) {
    let root, editor, highlight, feedback, references, symbols, keyboard, shortcuts, commands, tables;
    let instructions, prompt, ability, shownRepair, deleteTimer, active = false;
    let highlightedText, highlightedCaret, highlightedRange, runMessage, recentSymbol;
    let aliasKeys, aliasNames, questionText, questionReadOnly, extraSymbols;
    let panelOpen = false, previewing = false, status, draftTools;
    let helpControls, assistButton, restoreButton, explainButton, assistDetail, explanation, gapHelp, dismiss;
    const modifiers = { reference: 'commands' };
    const authoredKeys = new WeakSet();
    const scrollKey = session.motionKey ?? {};
    const dockAssist = !!session.help?.assist;
    const commonSymbols = [[',', 'Comma'], ['*', 'Star'], ["'", 'Single quote'], ['+', 'Plus'],
      ['-', 'Minus'], ['=', 'Equals'], ['(', 'Open parenthesis'], [')', 'Close parenthesis']];
    const moreSymbols = ['<', '>', '<=', '>=', '<>', '!=', '/', '%', '.', ';', '||', '_'];
    const sourceTables = session.columns ?? {};
    const otherTables = session.otherTables ?? {};
    const commandsList = Array.from(session.commands ?? []);
    const groups = Array.isArray(commandsList[0]) ? commandsList : [['', commandsList]];
    const tableNames = new Set([...Object.keys(sourceTables), ...Object.keys(otherTables)]);

    function node(tag, className, text) {
      const element = root.ownerDocument.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    }

    function key(text, action, label) {
      const button = node('button', 'combat-query-key', text);
      button.type = 'button';
      authoredKeys.add(button);
      if (label) button.setAttribute('aria-label', label);
      button.addEventListener('pointerdown', event => {
        if (event.button === 0 && root.ownerDocument.activeElement === editor) event.preventDefault();
      });
      button.addEventListener('click', event => {
        if (active && (root?.contains(button) || instructions?.contains(button))) action(event);
      });
      return button;
    }

    function iconKey(label, path, action) {
      const button = key(null, action, label);
      button.className += ' combat-query-icon-key';
      button.title = label;
      const svg = root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      const strokes = root.ownerDocument.createElementNS(svg.namespaceURI, 'path');
      strokes.setAttribute('d', path);
      svg.append(strokes);
      button.append(svg);
      return button;
    }

    function referenceKey(name, label, path) {
      const button = iconKey(label, path, () => showReference(name));
      button.dataset.sqlReference = name;
      return button;
    }

    function remember() {
      if(active && editor && !editor.readOnly) session.help?.remember?.(snapshot());
      session.remember?.({
        start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop, native: editor.inputMode === 'text', ...modifiers
      });
      const caret = root.ownerDocument.activeElement === editor && editor.selectionStart === editor.selectionEnd ? editor.selectionEnd : null;
      const range = editor.selectionStart !== editor.selectionEnd ? { start:editor.selectionStart, end:editor.selectionEnd } : null;
      const key = range && range.start + ':' + range.end;
      if (editor.value !== highlightedText || caret !== highlightedCaret || key !== highlightedRange) {
        if (editor.value !== highlightedText) updateAliases();
        highlightedText = editor.value;
        highlightedCaret = caret;
        highlightedRange = key;
        highlight.innerHTML = Sql.hl(highlightedText, tableNames, caret, range) + '\n';
      }
      highlight.scrollTop = editor.scrollTop;
      highlight.scrollLeft = editor.scrollLeft;
    }

    function updateAliases() {
      const names = aliases(editor.value);
      if (names.length === aliasNames?.length && names.every((name,i) => name === aliasNames[i])) return;
      aliasNames = names;
      aliasKeys.hidden = !names.length;
      aliasKeys.replaceChildren(...names.map(name => {
        const button = key(name, () => edit(name, 'word'), 'Insert alias ' + name);
        button.classList.add('sql-alias-key');
        return button;
      }));
    }

    function renderQuestion(question) {
      if (questionText === question && questionReadOnly === editor.readOnly) return;
      questionText = question;
      questionReadOnly = editor.readOnly;
      prompt.replaceChildren();
      let offset = 0;
      for (const { start, end, label, sql } of editor.readOnly ? [] : promptValues(question)) {
        const button = key(label, () => edit(sql, 'word'), 'Insert ' + label);
        button.classList.add('sql-value-key');
        prompt.append(question.slice(offset, start));
        // Keep trailing punctuation with its tappable value on narrow screens.
        const punctuation = /^[.,?!]+/.exec(question.slice(end))?.[0] || '';
        if (punctuation) {
          const phrase = node('span', 'sql-value-phrase');
          phrase.append(button, punctuation);
          prompt.append(phrase);
        } else prompt.append(button);
        offset = end + punctuation.length;
      }
      prompt.append(question.slice(offset));
    }

    function snapshot() {
      return {
        sql: editor.value, start: editor.selectionStart, end: editor.selectionEnd,
        scrollTop: editor.scrollTop, scrollLeft: editor.scrollLeft, direction: editor.selectionDirection
      };
    }

    function applySnapshot(draft) {
      if (typeof draft?.sql !== 'string') return;
      editor.value = draft.sql;
      editor.setSelectionRange(draft.start ?? draft.sql.length, draft.end ?? draft.start ?? draft.sql.length, draft.direction);
      editor.scrollTop = draft.scrollTop ?? 0;
      editor.scrollLeft = draft.scrollLeft ?? 0;
    }

    function replaceDraft(operation) {
      recentSymbol = null;
      const previous=snapshot();
      const replacement = session.help[operation]?.(previous);
      if (replacement) {
        editor.focus({ preventScroll: true });
        clearRunMessage();
        applySnapshot(replacement);
        session.edit(editor.value);
        remember();
      }
      if (replacement) {
        previewing = false;
        panelOpen = operation === 'assist' && previous.sql === replacement.sql && !!session.help.state().clue;
      }
      update();
      if (replacement?.gaps?.length && !panelOpen) showReference('tables');
      helpControls?.parentElement?.scrollTo?.(0,0);
    }

    function toggleTools() {
      session.help.cancel?.();
      previewing = false;
      panelOpen = !panelOpen;
      updateHelp();
      helpControls.parentElement.scrollTop = 0;
    }

    function useAssist() {
      if (editor.readOnly || session.canEdit?.() === false) return false;
      if (previewing || !session.help.state().assistLabel) toggleTools();
      else {
        session.help.preview(snapshot());
        panelOpen = previewing = true;
        updateHelp();
        helpControls.parentElement.scrollTop = 0;
      }
      return true;
    }

    // Keep the full token selected even when touch selection puts the caret inside it.
    function selectGap(backspace = false) {
      if (!active || !session.help || editor.readOnly) return;
      let start = editor.selectionStart, end = editor.selectionEnd;
      for (const gap of editor.value.matchAll(/⟦[^⟦⟧]*⟧/g)) {
        const after = gap.index + gap[0].length;
        const inside = start === end
          ? start >= gap.index && start <= after && (!backspace || start > gap.index)
          : start < after && end > gap.index;
        if (inside) {
          start = Math.min(start, gap.index);
          end = Math.max(end, after);
        }
      }
      if (start !== editor.selectionStart || end !== editor.selectionEnd) editor.setSelectionRange(start, end);
    }

    function clearRunMessage() {
      if (!runMessage || runMessage.hidden) return;
      runMessage.hidden = true;
      editor.setAttribute('aria-invalid', 'false');
    }

    function validateDraft() {
      if (editor.readOnly) return;
      const gap = /⟦([^⟦⟧]*)⟧|[⟦⟧]/.exec(editor.value);
      if (!gap && editor.value.trim()) return;
      const field = gap?.[1] ?? '';
      const text = !gap ? 'Write a query first.' :
        /^table( [0-9]+)?$/.test(field) ? 'Choose a table.' :
        /^columns?( [0-9]+)?$/.test(field) ? 'Choose your columns.' :
        gap[1] == null ? 'Remove the extra bracket.' : 'Fill the selected gap.';
      if (gap && /^(table|columns?)( [0-9]+)?$/.test(field)) showReference('tables');
      editor.focus({ preventScroll: true });
      if (gap) editor.setSelectionRange(gap.index, gap.index + gap[0].length);
      remember();
      editor.setAttribute('aria-invalid', 'true');
      runMessage.hidden = false;
      runMessage.textContent = text;
      return text;
    }

    function draftChanged(advance = false) {
      clearRunMessage();
      session.edit(editor.value);
      if (session.help) {
        const caret = editor.selectionEnd;
        const next = /⟦([^⟧]+)⟧/.exec(editor.value.slice(caret));
        // Stay in open-ended expressions. A projection can contain multiple names and
        // calculations, so let the activity check for a complete column list first.
        if (advance && next && editor.selectionStart === caret) {
          const prefix = editor.value.slice(0, caret);
          const between = editor.value.slice(caret, caret + next.index).trim();
          const projectionDone = between === 'FROM' && session.help.readyForTable?.(prefix) !== false;
          if (projectionDone || /^(?:WHERE|LIMIT|OFFSET|GROUP BY|ORDER BY|JOIN|ON)$/.test(between) &&
              /\b(?:FROM|JOIN)\s+[\w."[\]\x60]+\s*$/i.test(prefix)) {
            const start = caret + next.index;
            editor.setSelectionRange(start, start + next[0].length);
          }
        }
        session.help.changed?.(snapshot());
      }
      remember();
      previewing = panelOpen = false;
      updateHelp();
    }

    function updateHelp() {
      if (!helpControls) return;
      const state = session.help.state?.() ?? {};
      if (!state.assistLabel) previewing = false;
      const buttons = [[assistButton, state.assistLabel], [restoreButton, previewing ? '' : state.restoreLabel],
        [explainButton, previewing ? '' : state.explainLabel]];
      for (const [button, label] of buttons) {
        button.hidden = !label;
        if (label && button.textContent !== label) button.textContent = label;
      }
      assistButton.disabled = Boolean(state.assistDisabled);
      const messages = [
        [assistDetail, previewing ? state.assistDetail || state.cost : state.clue],
        [explanation, state.explanation],
        [gapHelp, state.gaps?.map(gap => typeof gap === 'string' ? gap : gap.label).filter(Boolean).join(' · ')]
      ];
      for (const [message, value] of messages) {
        message.hidden = !value;
        if (message.textContent !== (value ?? '')) message.textContent = value ?? '';
      }
      explainButton.setAttribute('aria-expanded', String(!explanation.hidden));
      helpControls.hidden = dockAssist ? !panelOpen : [...buttons, ...messages].every(([element]) => element.hidden);
      if (dockAssist) {
        if(session.firstCast) {
          const sql=editor.value.trim();
          const next=!panelOpen&&!sql&&!commands.hidden ? commands.querySelector('button') : null;
          for(const button of commands.querySelectorAll('button'))button.classList.toggle('sql-next-key',button===next);
          references.querySelector('[data-sql-reference="tables"]').classList.toggle('sql-next-key',
            !panelOpen&&tables.hidden&&/^SELECT(?:\s+.+\s+FROM)?$/i.test(sql));
        }
        root.dataset.assistTier = String(state.tier || 0);
        dismiss.textContent = previewing ? 'Cancel' : 'Back to SQL';
        status.hidden=!state.status;
        status.textContent=state.status||'';
        status.title=state.cost||'';
        draftTools.hidden=!(state.restoreLabel||state.explainLabel)||panelOpen;
        const section=helpControls.parentElement;
        if(section)section.classList.toggle('assist-open',panelOpen);
      }
    }

    function edit(value, kind) {
      if (editor.readOnly || session.canEdit?.() === false) return;
      selectGap(kind === 'delete');
      const previous = snapshot();
      // A single backspace undoes an immediately preceding operator including its spaces.
      if (kind === 'delete' && recentSymbol?.text === previous.sql && previous.start === previous.end &&
          recentSymbol.end === previous.end) applySnapshot(recentSymbol.previous);
      else editQuery(editor, value, kind);
      recentSymbol = operators.test(value) || /^[(),]$/.test(value)
        ? { text:editor.value, previous, end:editor.selectionEnd } : null;
      draftChanged(kind === 'word' || value === '*' || value === ')');
      editor.focus({ preventScroll: true });
    }

    function stopDelete() {
      clearTimeout(deleteTimer);
    }

    function deleteKey(label) {
      let repeated = false;
      const button = key('⌫', event => {
        if (!event.detail || !repeated) edit('', 'delete');
        repeated = false;
      }, label);
      button.addEventListener('pointerdown', event => {
        if (!active || !root?.contains(button) || event.button !== 0) return;
        repeated = false;
        stopDelete();
        function repeat() {
          repeated = true;
          edit('', 'delete');
          deleteTimer = setTimeout(repeat, 75);
        }
        deleteTimer = setTimeout(repeat, 400);
      });
      for (const event of ['pointerup', 'pointerleave', 'pointercancel', 'lostpointercapture', 'blur'])
        button.addEventListener(event, stopDelete);
      return button;
    }

    function setKeyboard(enabled, draft = snapshot()) {
      if (editor.readOnly) return;
      // Focus with the new mode in the original tap, never in a timer or replay.
      if (editor.ownerDocument.activeElement === editor) editor.blur();
      editor.inputMode = enabled ? 'text' : 'none';
      editor.setAttribute('virtualkeyboardpolicy', enabled ? 'auto' : 'manual');
      keyboard.title = enabled ? 'Hide keyboard' : 'Show keyboard';
      keyboard.setAttribute('aria-label',keyboard.title);
      keyboard.setAttribute('aria-pressed', String(enabled));
      editor.focus({ preventScroll:true });
      editor.setSelectionRange(draft.start, draft.end, draft.direction);
      editor.scrollTop = draft.scrollTop;
      editor.scrollLeft = draft.scrollLeft;
      remember();
      editor.scrollIntoView({ block:'nearest' });
    }

    function showReference(name) {
      modifiers.reference = name;
      tables.hidden = name !== 'tables';
      commands.hidden = name !== 'commands';
      for (const button of references.children)
        if(button.dataset.sqlReference)button.setAttribute('aria-pressed', String(button.dataset.sqlReference === name));
      remember();
      if (dockAssist) {
        if(panelOpen) session.help.cancel?.();
        panelOpen = previewing = false;
        updateHelp();
      }
    }

    function preview(sample) {
      const table = node('table', 'combat-query-preview');
      const head = table.createTHead().insertRow();
      for (const column of sample.cols) {
        const th = node('th', '', column);
        th.scope = 'col';
        head.append(th);
      }
      const body = table.createTBody();
      for (const row of sample.rows) {
        const line = body.insertRow();
        for (const value of row) line.insertCell().textContent = value == null ? 'NULL' : String(value);
      }
      return table;
    }

    function editRepair() {
      if (!active || !shownRepair || editor.readOnly) return;
      if (root.ownerDocument.defaultView.matchMedia('(pointer: coarse)').matches) {
        instructions.open = false;
      }
      editor.focus({preventScroll:true});
      const range = shownRepair.diff?.yours;
      if (range && editor.value === shownRepair.yours) editor.setSelectionRange(range.start, range.end);
      remember();
      editor.scrollIntoView({block:'nearest'});
    }

    function update() {
      if (!feedback) return;
      editor.readOnly = typeof session.readOnly === 'function' ? Boolean(session.readOnly()) : session.readOnly === true;
      keyboard.disabled = editor.readOnly;
      const repair = session.repair?.();
      const question = session.instructions?.() ?? '';
      renderQuestion(question);
      prompt.hidden = !question;
      ability.textContent = session.ability?.() ?? '';
      if (session.sqlMode) ability.dataset.sqlMode = session.sqlMode();
      ability.hidden = !ability.textContent;
      instructions.hidden = !question && (ability.hidden || !instructions.contains(ability));
      updateHelp();
      if (repair && repair === shownRepair) return;
      shownRepair = repair;
      if (repair) {
        feedback.hidden = false;
        const notice = (session.repairView ?? Feedback.repairView)(root.ownerDocument, repair);
        notice.append(key('Edit SQL',editRepair));
        feedback.replaceChildren(notice);
        return;
      }
      const error = session.error?.();
      const result = session.result?.();
      feedback.hidden = !(error || result);
      feedback.replaceChildren();
      if (error) {
        const message = node('p', '', error);
        message.setAttribute('role', 'alert');
        feedback.append(message);
      } else if (result) {
        const label = session.resultLabel ?? 'Correct query';
        const results = node('section');
        results.setAttribute('aria-label', label);
        results.append(node('p', '', label), preview(result));
        feedback.append(results);
      }
    }

    return {
      id,
      mount(slot) {
        active = true;
        highlightedText = highlightedCaret = highlightedRange = questionText = aliasNames = recentSymbol = undefined;
        const selection = session.selection?.();
        for (const option of Object.keys(modifiers)) {
          if (selection?.[option] !== undefined) modifiers[option] = selection[option];
        }
        root = slot.ownerDocument.createElement('section');
        // Both ordinary and replayed taps reach click. Hold-to-delete repeats
        // edit directly and should not sound like several extra taps.
        const playClick = event => {
          const control = event.target.closest('.combat-query-key');
          if (active && control && !control.disabled && !control.closest('[hidden], [inert]'))
            Sound.sfx('click','sql');
        };
        root.addEventListener('click', playClick, true);
        if (session.submitControl) authoredKeys.add(session.submitControl);
        const surface = root;
        mountedTouch.set(surface, {
          surface: slot, identity: surface, input: 'native',
          replayTouchControl(_entry, button) {
            return active && root === surface && surface.isConnected && authoredKeys.has(button) &&
              (surface.contains(button) || instructions.contains(button)) && !button.disabled &&
              button.getAttribute('aria-disabled') !== 'true' && !button.closest('[hidden], [inert]');
          }
        });
        root.className = ['sql-workbench', session.className].filter(Boolean).join(' ');
        root.setAttribute('aria-label', session.label ?? 'SQL workbench');
        if (session.submitAction) root.dataset.sqlSubmit = session.submitAction;
        instructions = node('details', 'combat-query-instructions');
        instructions.open = true;
        prompt = node('p');
        prompt.dataset.raw = '';
        const summary = node('summary');
        summary.setAttribute('aria-label', 'Toggle instructions');
        instructions.addEventListener('click', playClick, true);
        mountedTouch.set(instructions, mountedTouch.get(surface));
        ability = node('span', 'combat-query-ability');
        if (slot.closest('.menu-ui-surface-workbench')) summary.append(ability);
        instructions.append(summary, prompt);

        references = node('nav', 'combat-query-tools');
        references.setAttribute('aria-label', 'Query reference tools');
        references.append(
          referenceKey('commands', 'Commands', 'M4 6l6 5-6 5m9 1h7'),
          referenceKey('tables', 'Tables', 'M3 4h18v16H3zM3 9h18M3 14h18M9 4v16m6-16v16')
        );
        const browser = node('div', 'combat-query-reference');
        tables = node('section');
        tables.setAttribute('aria-label', 'Tables and columns');
        function tableFields(name, columns, open = false) {
          const detail = node('details');
          detail.open = open;
          const shortcuts = node('div', 'combat-query-shortcuts');
          const dataset = typeof Learning !== 'undefined' && Learning.company;
          const guide = dataset?.guide?.[name];
          const identifier = value => guide ? dataset.quote(value) :
            /^[a-z_]\w*$/i.test(value) ? value : '"' + value.replaceAll('"','""') + '"';
          const tableKey = key(name, () => edit(identifier(name), 'word'), 'Insert table ' + name);
          tableKey.className += ' sql-table-key';
          shortcuts.append(tableKey);
          for (const column of columns) shortcuts.append(key(column, () => edit(identifier(column), 'word'), 'Insert column ' + column));
          const heading = node('summary', '', name);
          heading.setAttribute('aria-label', name+' · '+columns.join(', '));
          detail.append(heading, shortcuts);
          if (guide) {
            const notes = node('details');
            notes.append(node('summary', '', 'Table details'),
              node('p', 'cap2', 'Business Central · '+guide.id+' · '+guide.row+' · Key '+guide.key.join(', ')));
            detail.append(notes);
          }
          let loaded = false;
          function showRows() {
            if (!detail.open || loaded) return;
            loaded = true;
            const sample = session.preview?.(name);
            if (sample?.cols && sample?.rows) detail.append(preview(sample));
          }
          detail.addEventListener('toggle', () => {
            if (active && root?.contains(detail)) showRows();
          });
          showRows();
          return detail;
        }
        for (const [name, columns] of Object.entries(sourceTables))
          tables.append(tableFields(name, columns, tables.childElementCount === 0));
        if (Object.keys(otherTables).length) {
          const other = node('details');
          other.append(node('summary', '', 'Other tables'));
          for (const [name, columns] of Object.entries(otherTables)) other.append(tableFields(name, columns));
          tables.append(other);
        }
        if (!tables.childElementCount) tables.append(node('p', '', 'This action has no source tables.'));
        commands = node('section');
        commands.setAttribute('aria-label', 'SQL commands');
        if(session.help?.columnCue)commands.append(node('p','sql-column-cue',session.help.columnCue));
        for (const [group, tokens] of groups) {
          const shortcuts = node('div', 'combat-query-shortcuts');
          for (const token of tokens) shortcuts.append(key(token, () => edit(token, 'clause')));
          if (group) commands.append(node('h3', '', group));
          if (tokens.length) commands.append(shortcuts);
        }
        if (!commands.childElementCount)
          commands.append(node('p', '', 'Commands appear here as lessons teach them. You can always type a query.'));
        aliasKeys = node('div', 'combat-query-shortcuts sql-alias-keys');
        aliasKeys.setAttribute('role','group');
        aliasKeys.setAttribute('aria-label','Your aliases');
        aliasKeys.hidden = true;
        browser.append(aliasKeys, tables, commands);
        if (session.example) {
          const example = node('details', 'sql-workbench-example');
          example.append(node('summary', '', 'Worked example'), node('pre', '', session.example.sql),
            key('Use example query', () => {
              if (editor.readOnly) return;
              editor.value = session.example.sql;
              draftChanged();
              editor.focus();
            }));
          const sample = session.example.read?.();
          if (sample?.cols && sample?.rows) example.append(preview(sample));
          browser.append(example);
        }

        const writing = node('div', 'combat-query-writing');
        feedback = node('div', 'activity-sql-feedback');
        feedback.setAttribute('aria-live', 'polite');
        feedback.hidden = true;
        highlight = node('pre', 'combat-query-highlight');
        highlight.setAttribute('aria-hidden', 'true');
        editor = node('textarea', 'combat-query-text');
        editor.setAttribute('aria-label', 'SQL query');
        editor.placeholder = 'Your query';
        editor.spellcheck = false;
        editor.autocapitalize = 'off';
        editor.autocomplete = 'off';
        editor.setAttribute('autocorrect', 'off');
        editor.inputMode = 'none';
        editor.setAttribute('virtualkeyboardpolicy', 'manual');
        editor.value = session.draft() ?? '';
        for (const name of ['select', 'selectionchange', 'scroll', 'focus', 'blur', 'keyup', 'pointerup']) {
          editor.addEventListener(name, event => {
            if (active && event.target === editor) remember();
          });
        }
        // WebKit can place a touch caret after pointerup without sending click.
        // Wait for native selection, and never reclaim a drag, blur or newer edit.
        let gapPress;
        editor.addEventListener('pointerdown', event => {
          recentSymbol = null;
          gapPress = event.isPrimary && event.button === 0 && session.help && editor.value.includes('⟦')
            ? { id: event.pointerId, x: event.clientX, y: event.clientY, draft: editor.value } : null;
        });
        editor.addEventListener('pointercancel', () => { gapPress = null; });
        editor.addEventListener('pointerup', event => {
          const press = gapPress;
          if (!press || press.id !== event.pointerId ||
              Math.hypot(event.clientX - press.x, event.clientY - press.y) > 8) return;
          const field = editor;
          field.ownerDocument.defaultView.requestAnimationFrame(() => {
            if (active && field === editor && press === gapPress && field.value === press.draft &&
                field.ownerDocument.activeElement === field && field.selectionStart === field.selectionEnd) {
              selectGap();
              remember();
            }
          });
        });
        editor.addEventListener('click', () => {
          selectGap();
          if (active) remember();
        });
        editor.addEventListener('beforeinput', event => {
          if (!event.isComposing && /^(insert|delete)/.test(event.inputType))
            selectGap(event.inputType === 'deleteContentBackward');
        });
        editor.addEventListener('input', event => {
          if (!active || event.target !== editor || editor.readOnly) return;
          recentSymbol = null;
          if (!event.isComposing && event.inputType === 'insertText' && event.data?.length === 1 &&
              editor.selectionStart === editor.selectionEnd)
            capitalize(editor, editor.value.slice(0,editor.selectionStart - 1), event.data);
          draftChanged();
        });
        editor.addEventListener('keydown', event => {
          if (!active || event.target !== editor || event.defaultPrevented || event.isComposing || event.repeat ||
              event.key !== 'Enter' || !(event.ctrlKey || event.metaKey)) return;
          const page = root.closest('.menu-ui-page');
          if (!page || page.closest('[hidden], [inert]')) return;
          if (!session.submitAction) return;
          const submit = [...page.querySelectorAll('button[data-menu-action]:not(:disabled)')]
            .find(button => button.dataset.menuAction === session.submitAction &&
              button.getAttribute('aria-disabled') !== 'true' && !button.closest('[hidden], [inert]'));
          if (!submit) return;
          event.preventDefault();
          submit.click();
        });
        const field = node('div', 'combat-query-field activity-sql-editor');
        field.append(highlight, editor);
        runMessage = node('div', 'sql-run-message');
        runMessage.setAttribute('role', 'alert');
        runMessage.hidden = true;
        writing.append(feedback, runMessage, field);

        const controls = node('div', 'combat-query-controls');
        const mode = node('div', 'combat-query-keyboard-options');
        symbols = node('div', 'combat-query-symbols');
        symbols.setAttribute('aria-label', 'SQL symbols');
        shortcuts = node('div', 'combat-query-common-symbols');
        shortcuts.setAttribute('role', 'group');
        shortcuts.setAttribute('aria-label', 'Common SQL symbols');
        for (const [value, label] of commonSymbols) shortcuts.append(key(value, () => edit(value, 'character'), label));
        extraSymbols = node('div', 'sql-extra-symbols');
        extraSymbols.setAttribute('role','group');
        extraSymbols.setAttribute('aria-label','More SQL symbols');
        extraSymbols.hidden = true;
        for (const value of moreSymbols) extraSymbols.append(key(value, () => edit(value,'character')));
        const switchSymbols = key('Symbols', () => {
          extraSymbols.hidden = !extraSymbols.hidden;
          shortcuts.hidden = !extraSymbols.hidden;
          switchSymbols.setAttribute('aria-pressed', String(!extraSymbols.hidden));
        });
        switchSymbols.setAttribute('aria-pressed', 'false');
        keyboard = iconKey('Show keyboard', 'M2.5 5.5h19v13h-19zM6 9h1m4 0h1m4 0h2M6 12h1m4 0h1m4 0h2M7 15h10',
          event => {
            // Mouse, external keyboards and assistive activation still use click.
            if (touchKey && (event.detail || event.pointerType === 'touch')) return;
            setKeyboard(editor.inputMode !== 'text');
          });
        // Focus during the original touch in both mounted menus and standalone
        // lessons. Exclude this key from the menu's deferred click replay.
        authoredKeys.delete(keyboard);
        let touchKey;
        keyboard.addEventListener('pointerdown', event => {
          touchKey = null;
          if (event.pointerType !== 'touch' || !event.isPrimary || !active || !editor ||
              editor.readOnly || keyboard.disabled || keyboard.closest('[hidden], [inert]')) return;
          event.preventDefault();
          touchKey = {id:event.pointerId, x:event.clientX, y:event.clientY};
          // A caret placed with inputmode=none can keep its keyboard-less session
          // if blur and focus happen together. End it on press, before release.
          if (editor.inputMode === 'none' && editor.ownerDocument.activeElement === editor) {
            touchKey.draft = snapshot();
            editor.blur();
          }
        });
        keyboard.addEventListener('pointermove', event => {
          if (touchKey?.id === event.pointerId &&
              Math.hypot(event.clientX - touchKey.x, event.clientY - touchKey.y) > 10) touchKey.cancelled = true;
        });
        function finishKeyboardPress(event) {
          if (!touchKey || touchKey.id !== event.pointerId) return;
          const {draft, cancelled, x, y} = touchKey;
          // Keep only a marker to suppress this touch's compatibility click.
          touchKey = {};
          if (!active || !root?.contains(keyboard) || !keyboard.isConnected || keyboard.disabled ||
              editor.readOnly || keyboard.closest('[hidden], [inert]')) return;
          const doc = root.ownerDocument;
          if (draft && (editor.value !== draft.sql || doc.activeElement !== doc.body)) return;
          if (cancelled || event.type === 'pointercancel' || Math.hypot(event.clientX-x,event.clientY-y) > 10 ||
              !keyboard.contains(doc.elementFromPoint(event.clientX,event.clientY))) {
            if (draft) setKeyboard(false, draft);
            return;
          }
          setKeyboard(editor.inputMode !== 'text', draft);
        }
        keyboard.addEventListener('pointercancel', finishKeyboardPress);
        keyboard.addEventListener('pointerup', finishKeyboardPress);
        keyboard.setAttribute('aria-pressed','false');
        const keyboardTools = node('div', 'combat-query-keyboard-tools');
        keyboardTools.append(switchSymbols, keyboard);
        symbols.append(shortcuts, extraSymbols, keyboardTools);
        const space = key('Space', () => edit(' ', 'character'));
        const enter = key('↵', () => edit('', 'return'), 'New line');
        const backspace = deleteKey('Delete last character');
        space.className += ' combat-query-space';
        enter.className += ' combat-query-return';
        backspace.className += ' combat-query-backspace';
        mode.append(backspace, enter, space);
        controls.append(symbols, mode);
        if (!instructions.contains(ability)) controls.append(ability);
        root.append(references, browser, writing, controls);
        if (session.help) {
          helpControls = node('div', 'sql-workbench-help');
          const actions = node('div', 'sql-workbench-help-actions');
          assistButton = key('Assist', () => previewing ? replaceDraft('assist') : useAssist());
          restoreButton = key('Restore my SQL', () => replaceDraft('restore'));
          explainButton = key('Explain SQL', () => {
            session.help.explain?.(snapshot());
            updateHelp();
          });
          assistDetail = node('p');
          gapHelp = node('p');
          explanation = node('p');
          gapHelp.setAttribute('aria-live', 'polite');
          explanation.setAttribute('aria-live', 'polite');
          actions.append(assistButton, restoreButton, explainButton);
          helpControls.append(actions, assistDetail, gapHelp, explanation);
          browser.prepend(helpControls);
        }
        if(dockAssist && helpControls){
          status=node('span','sql-assist-status');
          status.setAttribute('aria-live','polite');
          summary.append(status);
          draftTools=key('Drafts',toggleTools,'Drafts and SQL help');
          draftTools.classList.add('sql-draft-tools');
          browser.prepend(draftTools);
          if(session.submitAction!=='combat.submit'){
            const assist=key('Assist',useAssist);
            assist.classList.add('sql-assist-key');
            references.append(assist);
          }
          dismiss = key('Back to SQL', () => {
            toggleTools();
            editor.focus({preventScroll:true});
          });
          const actions=helpControls.querySelector('.sql-workbench-help-actions');
          actions.append(dismiss);
          helpControls.setAttribute('role','region');helpControls.setAttribute('aria-label','SQL Assist');
        }
        slot.append(instructions, root);
        if (selection) {
          editor.setSelectionRange(selection.start ?? selection.selectionStart ?? 0, selection.end ?? selection.selectionEnd ?? 0);
          editor.scrollTop = selection.scroll ?? 0;
        }
        applySnapshot(session.help?.initial?.());
        showReference(modifiers.reference);
        update();
        if (!session.readOnly) enterScroll(root, scrollKey);
      },
      update,
      settleMotion(outcome) {
        if (active && session.motionLive?.() !== false) {
          exitScroll(root, ['success', 'partial', 'wrong'].includes(outcome) ? outcome : 'cancel');
        }
      },
      openAssist() {
        if(!active||!session.help||!dockAssist)return false;
        return useAssist();
      },
      submissionIssue: action => active && action === session.submitAction ? validateDraft() : undefined,
      beforeRun: () => active && !validateDraft() && session.help?.beforeRun?.(snapshot()) !== false,
      focusEditor({ revealFeedback = false } = {}) {
        update();
        if (revealFeedback && shownRepair) return editRepair();
        if (revealFeedback) feedback?.scrollIntoView({ block: 'nearest' });
        editor?.focus({ preventScroll: true });
      },
      suspend() { stopDelete(); if (editor) remember(); interruptScroll(root); active = false; },
      resume() {
        active = true;
        update();
        if (!session.readOnly && root) enterScroll(root, scrollKey, false);
      },
      requestExit: () => ({ status: 'allow' }),
      dispose() {
        if (active) exitScroll(root, 'cancel');
        active = false;
        stopDelete();
        instructions?.remove();
        if (root) mountedTouch.delete(root);
        if (instructions) mountedTouch.delete(instructions);
        root?.remove();
        root = editor = feedback = shownRepair = helpControls = undefined;
      }
    };
  }

  return { create, editQuery, promptValues, aliases, touchInput: surface => mountedTouch.get(surface) };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSqlWorkbench;
