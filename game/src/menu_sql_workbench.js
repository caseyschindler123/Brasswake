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

  function editQuery(editor, value, kind) {
    let start = editor.selectionStart;
    const end = editor.selectionEnd;
    const before = editor.value.slice(0, start);
    const previous = before.at(-1) ?? '';
    if (kind === 'delete') {
      start = start === end ? Math.max(0, start - 1) : start;
    } else if (kind === 'return') {
      const line = before.split('\n').at(-1);
      value = '\n' + /^\s*/.exec(line)[0];
    } else if (kind === 'word' || kind === 'clause') {
      if (kind === 'clause' && Sql.STARTS_LINE.has(value) && before.split('\n').at(-1).trim()) {
        start -= / *$/.exec(before)[0].length;
        value = '\n' + value;
      } else if (/[A-Za-z0-9_,)'*]/.test(previous)) value = ' ' + value;
      if (!value.endsWith('(')) value += ' ';
    } else if (value === ',') {
      if (/\S $/.test(before)) start--;
      value = ', ';
    } else if (value === '*') {
      value = (/[A-Za-z0-9_,]/.test(previous) ? ' ' : '') + '* ';
    }
    editor.setRangeText(value, start, end, 'end');
  }

  function create(id, session) {
    let root, editor, highlight, feedback, references, keys, symbols, gameKeys, shortcuts, switchSymbols, commands, tables;
    let instructions, prompt, ability, shownRepair, deleteTimer, active = false;
    let highlightedText, highlightedCaret, runMessage;
    let panelOpen = false, status, draftTools;
    let helpControls, assistButton, restoreButton, explainButton, assistDetail, explanation, gapHelp;
    let modifiers = { expanded: false, symbols: false, shift: false, reference: 'commands' };
    const authoredKeys = new WeakSet();
    const scrollKey = session.motionKey ?? {};
    const commonSymbols = [[',', 'Comma'], ['*', 'Star'], ["'", 'Single quote'], ['+', 'Plus'],
      ['-', 'Minus'], ['=', 'Equals'], ['(', 'Open parenthesis'], [')', 'Close parenthesis']];
    const letterRows = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map(row => [...row]);
    const symbolRows = [[...'1234567890'], ['(', ')', '=', '<', '>', '<=', '>=', '<>', '!=', '_'], ['-', '+', '/', '%', ';', '.', '|', '||', '!']];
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
        if (active && root?.contains(button)) action(event);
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
        start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop, native: false, ...modifiers
      });
      const caret = root.ownerDocument.activeElement === editor && editor.selectionStart === editor.selectionEnd ? editor.selectionEnd : null;
      if (editor.value !== highlightedText || caret !== highlightedCaret) {
        highlightedText = editor.value;
        highlightedCaret = caret;
        highlight.innerHTML = Sql.hl(highlightedText, tableNames, caret) + '\n';
      }
      highlight.scrollTop = editor.scrollTop;
      highlight.scrollLeft = editor.scrollLeft;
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
      const previous=snapshot();
      const replacement = session.help[operation]?.(previous);
      if (replacement) {
        editor.focus({ preventScroll: true });
        clearRunMessage();
        applySnapshot(replacement);
        session.edit(editor.value);
        remember();
      }
      if(replacement)panelOpen=operation==='assist'&&previous.sql===replacement.sql&&!!session.help.state().clue;
      update();
      if(replacement?.gaps?.length&&!panelOpen)showReference('tables');
      helpControls?.parentElement?.scrollTo?.(0,0);
    }

    function toggleTools() {
      session.help.cancel?.();
      panelOpen=!panelOpen;
      updateHelp();
      helpControls.parentElement.scrollTop=0;
    }

    function useAssist() {
      const current=session.help.state();
      if(panelOpen||!current.assistLabel)toggleTools();
      else if(current.full){
        if(session.confirmReveal)return session.confirmReveal();
        session.help.preview(snapshot());
        panelOpen=true;
        updateHelp();
        helpControls.parentElement.scrollTop=0;
      }else replaceDraft('assist');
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
      if(session.help){
        const next=/⟦[^⟧]+⟧/.exec(editor.value.slice(editor.selectionEnd));
        if(advance && next && editor.selectionStart===editor.selectionEnd && editor.value.slice(editor.selectionEnd,editor.selectionEnd+next.index).trim()==='FROM' &&
            session.help.readyForTable?.(editor.value.slice(0,editor.selectionEnd))!==false){
          const start=editor.selectionEnd+next.index;
          editor.setSelectionRange(start,start+next[0].length);
        }
        session.help.changed?.(snapshot());
      }
      remember();
      panelOpen=false;
      updateHelp();
    }

    function updateHelp() {
      if (!helpControls) return;
      const state = session.help.state?.() ?? {};
      const buttons = [[assistButton, state.assistLabel], [restoreButton, state.restoreLabel],
        [explainButton, state.explainLabel]];
      for (const [button, label] of buttons) {
        button.hidden = !label;
        if (label && button.textContent !== label) button.textContent = label;
      }
      assistButton.disabled = Boolean(state.assistDisabled);
      const messages = [
        [assistDetail, [state.assistDetail, state.clue].filter(Boolean).join(' ')],
        [explanation, state.explanation],
        [gapHelp, state.gaps?.map(gap => typeof gap === 'string' ? gap : gap.label).filter(Boolean).join(' · ')]
      ];
      for (const [message, value] of messages) {
        message.hidden = !value;
        if (message.textContent !== (value ?? '')) message.textContent = value ?? '';
      }
      explainButton.setAttribute('aria-expanded', String(!explanation.hidden));
      helpControls.hidden = session.dockAssist ? !panelOpen : [...buttons, ...messages].every(([element]) => element.hidden);
      if(session.dockAssist){
        if(session.firstCast) {
          const sql=editor.value.trim();
          const next=!panelOpen&&!sql&&!commands.hidden ? commands.querySelector('button') : null;
          for(const button of commands.querySelectorAll('button'))button.classList.toggle('sql-next-key',button===next);
          references.querySelector('[data-sql-reference="tables"]').classList.toggle('sql-next-key',
            !panelOpen&&tables.hidden&&/^SELECT(?:\s+.+\s+FROM)?$/i.test(sql));
        }
        status.hidden=!state.status;
        status.textContent=state.status||'';
        status.title=state.cost||'';
        draftTools.hidden=!(state.restoreLabel||state.explainLabel)||panelOpen;
        const section=helpControls.parentElement;
        if(section)section.classList.toggle('assist-open',panelOpen);
      }
    }

    function edit(value, kind) {
      if (editor.readOnly) return;
      selectGap(kind === 'delete');
      (session.applyEdit ?? editQuery)(editor, value, kind);
      draftChanged(kind === 'word' || value === '*');
      if (kind === 'word' || kind === 'clause') editor.focus({ preventScroll: true });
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

    function rebuildKeys() {
      keys.replaceChildren();
      keys.hidden = !modifiers.expanded;
      switchSymbols.hidden = keys.hidden;
      gameKeys.title = modifiers.expanded ? 'Hide keys' : 'Show keys';
      gameKeys.setAttribute('aria-label', gameKeys.title);
      gameKeys.setAttribute('aria-expanded', String(modifiers.expanded));
      if (keys.hidden) return;
      const rows = modifiers.symbols ? symbolRows : letterRows;
      for (const [index, row] of rows.entries()) {
        const line = node('div', 'combat-query-key-row');
        if (index === 2 && !modifiers.symbols) line.append(key('⇧', event => {
          modifiers.shift = !modifiers.shift;
          const control = event.currentTarget;
          const focused = root.ownerDocument.activeElement === control;
          rebuildKeys();
          if (focused) keys.querySelector('[aria-label="Capital"]')?.focus();
          remember();
        }, 'Capital'));
        for (const value of row) {
          const character = modifiers.shift && !modifiers.symbols ? value.toUpperCase() : value;
          line.append(key(character, () => {
            edit(character, 'character');
            if (!modifiers.shift) return;
            modifiers.shift = false;
            rebuildKeys();
            remember();
          }));
        }
        if (index === 2) line.append(deleteKey('Delete'));
        keys.append(line);
      }
    }

    function showReference(name) {
      modifiers.reference = name;
      tables.hidden = name !== 'tables';
      commands.hidden = name !== 'commands';
      for (const button of references.children)
        if(button.dataset.sqlReference)button.setAttribute('aria-pressed', String(button.dataset.sqlReference === name));
      remember();
      if(session.dockAssist){
        if(panelOpen)session.help.cancel?.();
        panelOpen=false;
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
        modifiers.expanded = true;
        rebuildKeys();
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
      const repair = session.repair?.();
      const question = session.instructions?.() ?? '';
      if (prompt.textContent !== question) prompt.textContent = question;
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
        highlightedText = highlightedCaret = undefined;
        const selection = session.selection?.();
        for (const option of Object.keys(modifiers)) {
          if (selection?.[option] !== undefined) modifiers[option] = selection[option];
        }
        root = slot.ownerDocument.createElement('section');
        // Both ordinary and replayed taps reach click. Hold-to-delete repeats
        // edit directly and should not sound like several extra taps.
        root.addEventListener('click', event => {
          const control = event.target.closest('.combat-query-key');
          if (active && control && !control.disabled && !control.closest('[hidden], [inert]'))
            Sound.sfx('click','sql');
        },true);
        if (session.submitControl) authoredKeys.add(session.submitControl);
        const surface = root;
        mountedTouch.set(surface, {
          surface, identity: surface, input: 'native',
          replayTouchControl(_entry, button) {
            return active && root === surface && surface.isConnected && authoredKeys.has(button) &&
              surface.contains(button) && !button.disabled &&
              button.getAttribute('aria-disabled') !== 'true' && !button.closest('[hidden], [inert]');
          }
        });
        root.className = ['sql-workbench', session.className].filter(Boolean).join(' ');
        root.setAttribute('aria-label', session.label ?? 'SQL workbench');
        if (session.submitAction) root.dataset.sqlSubmit = session.submitAction;
        instructions = node('details', 'combat-query-instructions');
        instructions.open = true;
        prompt = node('p');
        const summary = node('summary');
        summary.append(node('span', 'combat-query-instructions-label', 'Query instructions'));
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
          const tableKey = key(name, () => edit(name, 'word'), 'Insert table ' + name);
          tableKey.className += ' sql-table-key';
          shortcuts.append(tableKey);
          for (const column of columns) shortcuts.append(key(column, () => edit(column, 'word'), 'Insert column ' + column));
          const heading=node('summary','',session.dockAssist?name:name+' · '+columns.join(', '));
          if(session.dockAssist)heading.setAttribute('aria-label', name+' · '+columns.join(', '));
          detail.append(heading,shortcuts);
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
        browser.append(tables, commands);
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
        for (const name of ['select', 'scroll', 'focus', 'blur', 'keyup', 'pointerup']) {
          editor.addEventListener(name, event => {
            if (active && event.target === editor) remember();
          });
        }
        // WebKit can place a touch caret after pointerup without sending click.
        // Wait for native selection, and never reclaim a drag, blur or newer edit.
        let gapPress;
        editor.addEventListener('pointerdown', event => {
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
        keys = node('div', 'combat-query-keys');
        keys.setAttribute('aria-label', 'Game keyboard');
        symbols = node('div', 'combat-query-symbols');
        symbols.setAttribute('aria-label', 'SQL symbols');
        switchSymbols = key('Symbols', () => {
          modifiers.symbols = !modifiers.symbols;
          modifiers.shift = false;
          switchSymbols.textContent = modifiers.symbols ? 'Letters' : 'Symbols';
          switchSymbols.setAttribute('aria-pressed', String(modifiers.symbols));
          rebuildKeys();
          remember();
        });
        switchSymbols.setAttribute('aria-pressed', String(modifiers.symbols));
        if (modifiers.symbols) switchSymbols.textContent = 'Letters';
        shortcuts = node('div', 'combat-query-common-symbols');
        shortcuts.setAttribute('role', 'group');
        shortcuts.setAttribute('aria-label', 'Common SQL symbols');
        for (const [value, label] of commonSymbols) shortcuts.append(key(value, () => edit(value, 'character'), label));
        gameKeys = iconKey('Show keys', 'M2.5 5.5h19v13h-19zM6 9h1m4 0h1m4 0h2M6 12h1m4 0h1m4 0h2M7 15h10', () => {
          modifiers.expanded = !modifiers.expanded;
          modifiers.symbols = modifiers.shift = false;
          switchSymbols.textContent = 'Symbols';
          switchSymbols.setAttribute('aria-pressed', 'false');
          rebuildKeys();
          remember();
        });
        const keyboardTools = node('div', 'combat-query-keyboard-tools');
        keyboardTools.append(switchSymbols, gameKeys);
        symbols.append(shortcuts, keyboardTools);
        const space = key('Space', () => edit(' ', 'character'));
        const enter = key('↵', () => edit('', 'return'), 'New line');
        const backspace = deleteKey('Delete last character');
        space.className += ' combat-query-space';
        enter.className += ' combat-query-return';
        backspace.className += ' combat-query-backspace';
        mode.append(backspace, enter, space);
        controls.append(symbols, keys, mode);
        if (!instructions.contains(ability)) controls.append(ability);
        root.append(references, browser, writing, controls);
        if (session.help) {
          helpControls = node('div', 'sql-workbench-help');
          const actions = node('div', 'sql-workbench-help-actions');
          assistButton = key('Assist', () => {
            if(session.confirmReveal && session.help.state().full)return session.confirmReveal();
            replaceDraft('assist');
          });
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
        if(session.dockAssist && helpControls){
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
          const dismiss=key('Back to SQL',()=>{session.help.cancel?.();panelOpen=false;updateHelp();editor.focus({preventScroll:true});});
          const actions=helpControls.querySelector('.sql-workbench-help-actions');
          actions.append(dismiss);
          if(session.openReference)actions.append(key('Reference',session.openReference));
          else {
            const basics=node('details');
            basics.append(node('summary','','SQL reference'),node('p','','SELECT chooses columns. Separate names with commas. FROM names the table. Use * for every column.'));
            helpControls.append(basics);
          }
          helpControls.setAttribute('role','region');helpControls.setAttribute('aria-label','SQL Assist');
        }
        slot.append(instructions, root);
        if (selection) {
          editor.setSelectionRange(selection.start ?? selection.selectionStart ?? 0, selection.end ?? selection.selectionEnd ?? 0);
          editor.scrollTop = selection.scroll ?? 0;
        }
        applySnapshot(session.help?.initial?.());
        showReference(modifiers.reference);
        rebuildKeys();
        update();
        if (!session.readOnly) enterScroll(root, scrollKey);
      },
      update,
      settleMotion(outcome) {
        if (active && session.motionLive?.() !== false) {
          exitScroll(root, ['success', 'partial', 'wrong'].includes(outcome) ? outcome : 'cancel');
        }
      },
      confirmAssist() {
        if(!active||!session.confirmReveal||!session.help?.state().full)return false;
        session.help.preview(snapshot());
        session.help.state();
        replaceDraft('assist');
        return !session.help.state().full;
      },
      openAssist() {
        if(!active||!session.help||!session.dockAssist)return false;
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
        root?.remove();
        root = editor = feedback = shownRepair = helpControls = undefined;
      }
    };
  }

  return { create, touchInput: surface => mountedTouch.get(surface) };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSqlWorkbench;
