/* Shared SQL workbench. Activity adapters own the query, permissions and result. */
const MenuSqlWorkbench = (() => {
  const Sql = typeof module !== 'undefined' && module.exports ? require('./sqled') : SqlEd;
  const Feedback = typeof module !== 'undefined' && module.exports ? require('./query_feedback') : QueryFeedback;

  const mountedTouch = new WeakMap();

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
    let highlightedText, highlightedCaret, viewport, viewportFrame;
    let modifiers = { expanded: false, symbols: false, shift: false, native: false, reference: 'commands' };
    const authoredKeys = new WeakSet();
    const commonSymbols = [[',', 'Comma'], ['*', 'Star'], ["'", 'Single quote']];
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
        if (modifiers.native && root.ownerDocument.activeElement === editor) event.preventDefault();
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
      session.remember?.({
        start: editor.selectionStart, end: editor.selectionEnd, scroll: editor.scrollTop, ...modifiers
      });
      const caret = root.ownerDocument.activeElement === editor ? editor.selectionEnd : null;
      if (editor.value !== highlightedText || caret !== highlightedCaret) {
        highlightedText = editor.value;
        highlightedCaret = caret;
        highlight.innerHTML = Sql.hl(highlightedText, tableNames, caret) + '\n';
      }
      highlight.scrollTop = editor.scrollTop;
      highlight.scrollLeft = editor.scrollLeft;
    }

    function revealNativeEditor() {
      if (!active || !modifiers.native || root.ownerDocument.activeElement !== editor) return;
      const win = root.ownerDocument.defaultView;
      win.cancelAnimationFrame(viewportFrame);
      viewportFrame = win.requestAnimationFrame(() => {
        if (!active || !modifiers.native || root.ownerDocument.activeElement !== editor) return;
        const body = root.closest('.menu-ui-content');
        if (!body) return;
        const panel = body.getBoundingClientRect();
        const box = editor.getBoundingClientRect();
        if (box.top < panel.top) body.scrollTop += box.top - panel.top;
        else if (box.bottom > panel.bottom) body.scrollTop += box.bottom - panel.bottom;
      });
    }

    function edit(value, kind) {
      if (editor.readOnly) return;
      (session.applyEdit ?? editQuery)(editor, value, kind);
      session.edit(editor.value);
      if (kind === 'word' || kind === 'clause') editor.focus({ preventScroll: true });
      remember();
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
      keys.hidden = !modifiers.expanded || modifiers.native;
      shortcuts.hidden = switchSymbols.hidden = modifiers.native;
      gameKeys.title = modifiers.native ? 'Return to game keys' : modifiers.expanded ? 'Hide keys' : 'Show keys';
      gameKeys.setAttribute('aria-label', gameKeys.title);
      gameKeys.setAttribute('aria-expanded', String(modifiers.expanded && !modifiers.native));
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
        button.setAttribute('aria-pressed', String(button.dataset.sqlReference === name));
      remember();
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

    function update() {
      if (!feedback) return;
      editor.readOnly = typeof session.readOnly === 'function' ? Boolean(session.readOnly()) : session.readOnly === true;
      const repair = session.repair?.();
      const question = session.instructions?.() ?? '';
      if (prompt.textContent !== question) prompt.textContent = question;
      prompt.hidden = !question;
      ability.textContent = session.ability?.() ?? '';
      ability.hidden = !ability.textContent;
      instructions.hidden = !question && (ability.hidden || !instructions.contains(ability));
      if (repair && repair === shownRepair) return;
      shownRepair = repair;
      if (repair) {
        feedback.hidden = false;
        feedback.replaceChildren((session.repairView ?? Feedback.repairView)(root.ownerDocument, repair));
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
        const surface = root;
        mountedTouch.set(surface, {
          surface, identity: surface, input: 'native',
          replayTouchControl(_entry, button) {
            return active && root === surface && surface.isConnected && authoredKeys.has(button) &&
              !(button === gameKeys && touchSwitched) && surface.contains(button) && !button.disabled &&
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
          shortcuts.append(key(name, () => edit(name, 'word'), 'Insert table ' + name));
          for (const column of columns) shortcuts.append(key(column, () => edit(column, 'word'), 'Insert column ' + column));
          detail.append(node('summary', '', name + ' · ' + columns.join(', ')), shortcuts);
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
              session.edit(editor.value);
              remember();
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
        editor.inputMode = modifiers.native ? 'text' : 'none';
        editor.value = session.draft() ?? '';
        for (const name of ['select', 'scroll', 'focus', 'blur', 'keyup', 'pointerup']) {
          editor.addEventListener(name, event => {
            if (active && event.target === editor) remember();
          });
        }
        editor.addEventListener('input', event => {
          if (!active || event.target !== editor || editor.readOnly) return;
          session.edit(editor.value);
          remember();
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
        writing.append(feedback, field);

        const controls = node('div', 'combat-query-controls');
        const mode = node('div', 'combat-query-keyboard-options');
        keys = node('div', 'combat-query-keys');
        keys.setAttribute('aria-label', 'Game keyboard');
        symbols = node('div', 'combat-query-symbols');
        symbols.setAttribute('aria-label', 'SQL symbols');
        switchSymbols = key('Symbols', () => {
          modifiers.expanded = true;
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
        let touchSwitched = false;
        function toggleGameKeys() {
          const returnToGame = modifiers.native;
          modifiers.expanded = returnToGame || !modifiers.expanded;
          modifiers.symbols = modifiers.shift = false;
          switchSymbols.textContent = 'Symbols';
          switchSymbols.setAttribute('aria-pressed', 'false');
          if (returnToGame) setNativeKeyboard(false);
          else {
            rebuildKeys();
            remember();
          }
        }
        gameKeys = iconKey('Show keys', 'M2.5 5.5h19v13h-19zM6 9h1m4 0h1m4 0h2M6 12h1m4 0h1m4 0h2M7 15h10', toggleGameKeys);
        const keyboardTools = node('div', 'combat-query-keyboard-tools');
        keyboardTools.append(switchSymbols, gameKeys);
        symbols.append(shortcuts, keyboardTools);
        const isPointerClick = event => event.pointerType === 'touch' || event.detail > 0 ||
          event.sourceCapabilities?.firesTouchEvents;
        const canOpenNative = () => active && !modifiers.native && !modifiers.expanded && !editor.readOnly &&
          root?.contains(editor) && !editor.closest('[hidden], [inert]');

        function setNativeKeyboard(native) {
          const { selectionStart, selectionEnd, selectionDirection, scrollTop } = editor;
          modifiers.native = native;
          editor.inputMode = native ? 'text' : 'none';
          editor.blur();
          editor.focus({ preventScroll: true });
          editor.setSelectionRange(selectionStart, selectionEnd, selectionDirection);
          editor.scrollTop = scrollTop;
          rebuildKeys();
          remember();
        }

        root.addEventListener('pointerdown', () => { touchSwitched = false; }, true);
        root.addEventListener('mousedown', event => {
          if (touchSwitched && event.target !== editor && isPointerClick(event)) event.preventDefault();
        }, true);
        root.addEventListener('click', event => {
          if (!touchSwitched || !isPointerClick(event)) return;
          touchSwitched = false;
          if (event.target === editor) return;
          event.preventDefault();
          event.stopPropagation();
        }, true);
        editor.addEventListener('click', () => {
          if (canOpenNative()) setNativeKeyboard(true);
        });
        function keyboardTouch(control, eligible, switchMode) {
          let press;
          control.addEventListener('pointerdown', event => {
            press = eligible() && event.pointerType === 'touch' && event.isPrimary && event.button === 0
              ? { id: event.pointerId, x: event.clientX, y: event.clientY } : undefined;
          });
          for (const name of ['pointercancel', 'lostpointercapture']) {
            control.addEventListener(name, () => { press = undefined; });
          }
          control.addEventListener('pointerup', event => {
            const start = press;
            press = undefined;
            if (!start || !eligible() || event.pointerId !== start.id ||
                Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10 ||
                !control.contains(root.ownerDocument.elementFromPoint(event.clientX, event.clientY))) return;
            // WebKit may drop the click. Change keyboard mode inside the trusted touch gesture.
            touchSwitched = true;
            switchMode();
          });
        }
        keyboardTouch(gameKeys, () => active && modifiers.native && root?.contains(gameKeys) &&
          !gameKeys.closest('[hidden], [inert]'), toggleGameKeys);
        keyboardTouch(editor, canOpenNative, () => {
          setNativeKeyboard(true);
          const field = editor, doc = root.ownerDocument;
          doc.defaultView?.requestAnimationFrame(() => {
            if (active && editor === field && modifiers.native &&
                root?.contains(field) && !root.closest('[hidden], [inert]') &&
                doc.activeElement === doc.body) {
              field.focus({ preventScroll: true });
            }
          });
        });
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
        slot.append(instructions, root);
        viewport = slot.ownerDocument.defaultView?.visualViewport;
        viewport?.addEventListener('resize', revealNativeEditor);
        if (selection) {
          editor.setSelectionRange(selection.start ?? selection.selectionStart ?? 0, selection.end ?? selection.selectionEnd ?? 0);
          editor.scrollTop = selection.scroll ?? 0;
        }
        showReference(modifiers.reference);
        rebuildKeys();
        update();
      },
      update,
      focusEditor({ revealFeedback = false } = {}) {
        update();
        if (revealFeedback) feedback?.scrollIntoView({ block: 'nearest' });
        editor?.focus({ preventScroll: true });
      },
      suspend() { stopDelete(); if (editor) remember(); active = false; },
      resume() { active = true; update(); },
      requestExit: () => ({ status: 'allow' }),
      dispose() {
        active = false;
        viewport?.removeEventListener('resize', revealNativeEditor);
        root?.ownerDocument.defaultView?.cancelAnimationFrame(viewportFrame);
        stopDelete();
        instructions?.remove();
        if (root) mountedTouch.delete(root);
        root?.remove();
        root = editor = feedback = shownRepair = undefined;
      }
    };
  }

  return { create, touchInput: surface => mountedTouch.get(surface) };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuSqlWorkbench;
