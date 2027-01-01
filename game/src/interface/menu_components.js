/* Shared DOM presentation. Navigation and commands belong to the caller. */
const MenuComponents = (() => {
  const instances = new WeakMap();
  let tracingId = 0;
  const surfaces = new Set(['workbench', 'cast', 'landing', 'title', 'conversation', 'activities', 'tavern', 'inventory', 'poker-table', 'blackjack-table', 'crafting', 'exam-answers', 'loot']);

  function element(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    if (tag === 'button') node.type = 'button';
    return node;
  }

  function text(node, value) {
    const next = value == null ? '' : String(value);
    if (node.textContent !== next) node.textContent = next;
  }

  function attr(node, name, value) {
    if (value == null) node.removeAttribute(name);
    else if (node.getAttribute(name) !== String(value)) node.setAttribute(name, String(value));
  }

  function region(doc, tag, name, group) {
    const node = element(doc, tag, 'menu-ui-' + name);
    if (group) node.dataset.menuGroup = group;
    return node;
  }

  // Keep matching nodes mounted and only move nodes whose order actually changed.
  function reconcile(parent, entries, create, patch) {
    const old = new Map(Array.from(parent.children, node => [node.dataset.menuKey, node]));
    const keys = new Set();
    for (const entry of entries) {
      if (typeof entry.key !== 'string' || !entry.key || keys.has(entry.key)) {
        throw new TypeError('Menu entries require unique stable keys');
      }
      keys.add(entry.key);
    }
    entries.forEach((entry, index) => {
      const node = old.get(entry.key) ?? create(entry);
      old.delete(entry.key);
      node.dataset.menuKey = entry.key;
      patch(node, entry);
      if (node !== parent.children[index]) parent.insertBefore(node, parent.children[index] ?? null);
    });
    for (const node of old.values()) node.remove();
  }

  function bind(state, node, id, target, enabled = true) {
    state.bindings.set(node, { id, target: target ?? null, enabled });
    node.dataset.menuAction = id;
    node.dataset.menuTarget = target ?? '';
  }

  function hideAction(state, button) {
    button.hidden = true;
    state.bindings.delete(button);
    delete button.dataset.menuAction;
    delete button.dataset.menuTarget;
  }

  function setAction(state, button, action, label = button) {
    button.className = 'menu-ui-button' + (action.role ? ' menu-ui-' + action.role : '');
    if (action.passageControl && action.id === 'previous') button.className += ' menu-ui-reread';
    if (action.primary || action.role === 'primary') button.className += ' menu-ui-leather';
    button.hidden = false;
    bind(state, button, action.id, action.targetId, action.enabled !== false);
    attr(button, 'aria-label', action.accessibleLabel ?? null);
    attr(button, 'data-dialogue-next', action.nextPassage ? '' : null);
    attr(button, 'aria-disabled', action.enabled === false ? 'true' : null);
    attr(button, 'aria-pressed', typeof action.pressed === 'boolean' ? action.pressed : null);
    attr(button, 'title', action.enabled === false ? action.reason : null);
    text(label, action.label);
  }

  function render(doc, page, view, navigation = {}) {
    const root = region(doc, 'section', 'page');
    root.dataset.menuPage = page.id;
    root.dataset.menuFamily = page.family;
    const header = region(doc, 'header', 'header');
    const heading = region(doc, 'h2', 'heading');
    const headerGroup = region(doc, 'div', 'header-actions', 'header');
    const back = element(doc, 'button');
    const help = element(doc, 'button');
    const close = element(doc, 'button');
    headerGroup.append(help, close);
    const balance = region(doc, 'p', 'balance');
    const capacity = element(doc, 'button', 'menu-ui-capacity');
    header.append(back, heading, capacity, balance, headerGroup);

    const sections = region(doc, 'nav', 'sections', 'sections');
    sections.setAttribute('aria-label', 'Sections');
    const tabs = region(doc, 'div', 'tabs');
    const picker = region(doc, 'select', 'picker');
    picker.setAttribute('aria-label', 'Section');
    sections.append(tabs, picker);

    const content = region(doc, 'div', 'content');
    const introduction = region(doc, 'div', 'introduction');
    const portrait = region(doc, 'span', 'portrait');
    portrait.setAttribute('aria-hidden','true');
    const summary = region(doc, 'p', 'summary');
    introduction.append(portrait, summary);
    const columns = region(doc, 'div', 'columns');
    columns.setAttribute('aria-hidden', 'true');
    for (let index = 0; index < 2; index++) {
      const column = region(doc, 'div', 'column-headings');
      for (const name of ['item', 'count', 'price']) column.append(region(doc, 'span', 'column-' + name));
      columns.append(column);
    }
    const subtitle = region(doc, 'p', 'subtitle');
    const note = region(doc, 'p', 'note');
    const detailIcon = region(doc, 'span', 'icon menu-ui-detail-art');
    detailIcon.setAttribute('aria-hidden', 'true');
    introduction.insertBefore(detailIcon, summary);
    const detailAmount = region(doc, 'p', 'detail-amount');
    const rows = region(doc, 'ul', 'rows');
    const inventoryRoot = region(doc, 'div', 'inventory-slot');
    inventoryRoot.hidden = true;
    const details = region(doc, 'div', 'details');
    const actions = region(doc, 'div', 'actions', 'actions');
    const workspace = region(doc, 'div', 'workspace');
    const message = region(doc, 'p', 'message');
    message.setAttribute('role', 'status');
    const disclosure = region(doc, 'details', 'workspace-disclosure');
    const workspaceLabel = region(doc, 'summary', 'workspace-label');
    disclosure.append(workspaceLabel, workspace);
    content.append(subtitle, introduction, inventoryRoot, columns, rows, details, note, detailAmount, disclosure, message);
    const dock = region(doc, 'footer', 'dock');
    const total = region(doc, 'p', 'total');
    const dockActions = region(doc, 'div', 'actions', 'dock');
    const dockAmount = region(doc, 'p', 'dock-amount');
    const dockInfo = region(doc, 'div', 'dock-info');
    dockInfo.append(total, dockAmount);
    dock.append(dockInfo, dockActions);
    root.append(header, sections, content, actions, dock);

    const state = {
      root, doc, page, navigation, heading, back, help, close, sections, tabs, picker, content,
      introduction, portrait, summary, balance, rows, details, detailAmount, actions, workspace, message,
      dock, dockInfo, total, dockAmount, dockActions, columns, subtitle, note, detailIcon, disclosure, workspaceLabel,
      header, headerGroup, capacity, inventoryRoot,
      bindings: new WeakMap(),
      amounts: new WeakMap(),
      declarations: new Map(page.actions.map(action => [action.id, action])),
      rowParts: new WeakMap()
    };
    state.click = event => {
      const button = event.target.closest?.('button[data-menu-action]');
      if (state.bankPicker && !button && !state.actions.contains(event.target) &&
          !root.inert && !root.hidden) {
        state.actions.querySelector('[data-menu-action="bank-clear"]')?.click();
        return;
      }
      const binding = state.bindings.get(button);
      if (!binding?.enabled || !root.contains(button) || button.closest('[hidden]') || root.inert) return;
      event.stopPropagation();
      const chrome = button === back ? 'onBack' : button === close ? 'onClose' : button === help ? 'onHelp' : null;
      if (chrome) state.navigation[chrome]?.(button);
      else if (state.navigation.onActivate) state.navigation.onActivate(binding.id, binding.target, button);
      else state.navigation.onAction?.(binding.id, binding.target);
    };
    state.change = () => {
      const selected = picker.selectedOptions[0];
      const binding = state.bindings.get(selected);
      if (!binding || sections.hidden || root.hidden || root.inert) return;
      if (state.navigation.onActivate) state.navigation.onActivate(binding.id, binding.target, picker);
      else state.navigation.onAction?.(binding.id, binding.target);
      // Guarded section changes retain the current selection until navigation commits.
      picker.value = state.section ?? '';
    };
    state.shortLandscape = doc.defaultView?.matchMedia?.('(max-height: 480px) and (orientation: landscape)');
    state.reflowActions = () => placeActions(state);
    state.shortLandscape?.addEventListener('change', state.reflowActions);
    root.addEventListener('click', state.click);
    picker.addEventListener('change', state.change);
    instances.set(root, state);
    try {
      navigation.attachRoot?.(root);
      update(root, view);
      const Observer = doc.defaultView?.ResizeObserver;
      if (Observer) {
        state.observer = new Observer(() => {
          if (state.resizeFrame != null) return;
          // Moving choices or changing tabs can resize the page being observed.
          state.resizeFrame = doc.defaultView.requestAnimationFrame(() => {
            state.resizeFrame = undefined;
            if (!instances.has(root) || root.isConnected === false || root.hidden || root.inert) return;
            measureTabs(state);
            placeActions(state);
            if (state.bankPicker) placeBankPicker(state);
          });
        });
        state.observer.observe(sections);
        state.observer.observe(root);
        if (root.parentElement) state.observer.observe(root.parentElement);
      }
      doc.fonts?.ready.then(() => { if (instances.has(root)) measureTabs(state); });
    } catch (error) {
      dispose(root);
      throw error;
    }
    return root;
  }

  function renderSingleSelect(state, group) {
    if (!group) {
      state.singleSelect?.root.remove();
      state.singleSelect = undefined;
      return;
    }
    if (state.singleSelect?.key !== group.key) {
      state.singleSelect?.root.remove();
      const root = region(state.doc, 'fieldset', 'single-select');
      const legend = region(state.doc, 'legend', 'single-select-legend');
      text(legend, group.label);
      root.append(legend);
      state.content.insertBefore(root, state.details);
      const inputs = new Map();
      for (const option of group.options) {
        const label = region(state.doc, 'label', 'single-select-row');
        const input = region(state.doc, 'input', 'single-select-radio');
        input.type = 'radio';
        input.name = 'menu-selection-' + group.key;
        input.value = option.id;
        const copy = region(state.doc, 'span', 'single-select-label');
        text(copy, option.label);
        label.append(input, copy);
        root.append(label);
        inputs.set(option.id, input);
      }
      root.addEventListener('change', event => {
        const current = state.singleSelect;
        const input = event.target;
        if (current?.root !== root || current.inputs.get(input.value) !== input ||
          !input.checked || input.disabled || root.closest('[hidden], [inert]')) return;
        const result = state.navigation.onActivate?.(current.actionId, input.value, input);
        if (result?.status !== 'ok') {
          for (const [id, radio] of current.inputs) radio.checked = id === current.selected;
        }
      });
      state.singleSelect = { key: group.key, root, inputs };
    }
    const current = state.singleSelect;
    current.actionId = group.actionId;
    current.selected = group.selected;
    for (const option of group.options) {
      const input = current.inputs.get(option.id);
      input.disabled = option.disabled;
      input.checked = option.id === group.selected;
    }
  }

  function resolveAction(state, input) {
    const declared = state.declarations.get(input.id);
    if (!declared) throw new TypeError('Undeclared menu action ' + input.id);
    if (input.enabled === false && !input.reason?.trim()) {
      throw new TypeError('Disabled action requires a reason: ' + input.id);
    }
    return { ...declared, ...input, role: declared.role, primary: input.role === 'primary' || input.primary || declared.primary };
  }

  function stepperEntries(state, inputs) {
    const groups = new Map();
    const entries = [];
    for (const input of inputs) {
      if (input.stepper === undefined) {
        entries.push(actionEntry(state, input));
        continue;
      }
      const { id, label, value, side } = input.stepper ?? {};
      if (typeof id !== 'string' || !id.trim() || typeof label !== 'string' || !label.trim() ||
        typeof value !== 'string' || !['decrease', 'increase'].includes(side)) {
        throw new TypeError('Menu steppers require a stable ID, label, value and side');
      }
      if (!groups.has(id)) {
        const group = { key: 'stepper:' + id, label, value };
        groups.set(id, group);
        entries.push(group);
      }
      const group = groups.get(id);
      if (group.label !== label || group.value !== value || group[side]) {
        throw new TypeError('Menu stepper sides must share a label and value');
      }
      group[side] = resolveAction(state, input);
    }
    if ([...groups.values()].some(group => !group.decrease || !group.increase)) {
      throw new TypeError('Menu steppers require two actions');
    }
    return entries;
  }

  function renderSteppers(state, parent, entries) {
    reconcile(parent, entries, entry => {
      if (entry.action) return element(state.doc, 'div', 'menu-ui-action');
      const group = region(state.doc, 'div', 'stepper');
      group.setAttribute('role', 'group');
      const reading = region(state.doc, 'div', 'stepper-reading');
      const value = region(state.doc, state.bankPicker ? 'input' : 'output', 'stepper-value');
      if (state.bankPicker) {
        value.type = 'text';
        value.inputMode = 'numeric';
        value.autocomplete = 'off';
        value.maxLength = 16;
        value.setAttribute('aria-label','Quantity');
        value.addEventListener('focus', () => value.select());
        value.addEventListener('input', () => {
          const valid = state.bankPicker?.edit(value.value);
          value.setAttribute('aria-invalid',String(!valid));
          if (state.bankPicker) placeBankPicker(state);
        });
        value.addEventListener('keydown', event => {
          if (event.key === 'Enter') value.blur();
        });
      }
      value.setAttribute('aria-live', 'polite');
      reading.append(region(state.doc, 'span', 'stepper-label'), value);
      group.append(element(state.doc, 'button'), reading, element(state.doc, 'button'));
      return group;
    }, (group, { action, label, value, decrease, increase }) => {
      if (action) {
        patchAction(state, group, action);
        return;
      }
      const [left, reading, right] = group.children;
      attr(group, 'aria-label', label);
      text(reading.children[0], label);
      if (state.bankPicker) {
        const field = reading.children[1];
        if (field.value !== value) field.value = value;
        field.setAttribute('aria-invalid',String(!/^\d+$/.test(value) || +value < 1 || +value > state.bankPicker.max));
      } else text(reading.children[1], value);
      setAction(state, left, decrease);
      setAction(state, right, increase);
    });
    parent.hidden = !entries.length;
    parent.dataset.menuOverflow = 'fit';
  }

  function actionEntry(state, input) {
    const action = resolveAction(state, input);
    return { key: JSON.stringify([action.id, action.targetId ?? null]), action };
  }

  function patchAction(state, wrapper, action) {
    if (!wrapper.firstElementChild) {
      const button = element(state.doc, 'button');
      const art = region(state.doc, 'span', 'icon');
      art.setAttribute('aria-hidden', 'true');
      button.append(art, region(state.doc, 'span', 'action-label'));
      wrapper.append(button, region(state.doc, 'small', 'reason'));
    }
    const [button, reason] = wrapper.children;
    const [art, label] = button.children;
    setAction(state, button, action, label);
    paintArt(state, art, action.icon);
    text(reason, action.enabled === false && action.showReason !== false ? action.reason : '');
    reason.hidden = !reason.textContent;
  }

  function renderActions(state, parent, inputs) {
    const entries = inputs.map(input => actionEntry(state, input));
    reconcile(parent, entries, () => element(state.doc, 'div', 'menu-ui-action'),
      (wrapper, { action }) => patchAction(state, wrapper, action));
    parent.hidden = !entries.length;
    parent.dataset.menuOverflow = entries.length > 5 ? 'always' : entries.length > 3 ? 'narrow' : 'fit';
  }

  function renderSections(state, selected, suppress, counts, pointBudget, available) {
    const { page, doc, tabs, picker, sections } = state;
    const entries = page.sections.filter(section => !available || available.includes(section.id))
      .map(section => ({ ...section, key: section.id }));
    const current = selected ?? entries[0]?.id;
    if (entries.length && !entries.some(entry => entry.id === current)) {
      throw new TypeError('Unknown menu section ' + current);
    }
    reconcile(tabs, entries, () => element(doc, 'button'), (button, section) => {
      setAction(state, button, resolveAction(state, { id: section.actionId, targetId: section.id, label: section.label }));
      button.dataset.menuSection = section.id;
      attr(button, 'aria-current', section.id === current ? 'true' : null);
      const count = counts?.[section.id];
      attr(button, 'aria-description', sectionCountDescription(count));
      const remaining = pointBudget?.[section.id];
      if (remaining != null) {
        const badge = region(doc, 'small', 'point-budget', null);
        text(badge, remaining + ' available');
        // Keep the tab name stable as the draft changes.
        badge.setAttribute('aria-hidden', 'true');
        const kind = section.id === 'skills' ? 'skill' : 'attribute';
        attr(button, 'aria-description', remaining + ' ' + kind + (remaining === 1 ? ' point' : ' points') + ' available');
        badge.dataset.empty = String(!remaining);
        button.append(badge);
      }
      if (count) {
        const badge = region(doc, 'small', 'section-count', null);
        text(badge, count.used + ' / ' + count.limit);
        badge.setAttribute('aria-hidden', 'true');
        button.append(badge);
      }
    });
    reconcile(picker, entries, () => element(doc, 'option'), (option, section) => {
      option.value = section.id;
      state.bindings.set(option, { id: section.actionId, target: section.id });
      const remaining = pointBudget?.[section.id];
      text(option, section.label + (remaining == null ? '' : ' · ' + remaining + ' available'));
      attr(option, 'aria-description', sectionCountDescription(counts?.[section.id]));
    });
    if (state.section === 'skills' && current !== 'skills' && state.rows.style) state.rows.style.minBlockSize = '';
    state.section = current;
    if (entries.length) picker.value = current;
    sections.hidden = suppress || entries.length < 2;
    sections.dataset.menuOverflow = entries.length > 5 ? 'always' : entries.length > 3 ? 'narrow' : 'fit';
    measureTabs(state);
  }

  function sectionCountDescription(count) {
    return count ? count.used + ' of ' + count.limit + ' slots used' : null;
  }

  function measureTabs({ doc, sections, tabs, picker, section }) {
    if (sections.hidden || !sections.isConnected || !sections.clientWidth) return;
    const buttons = Array.from(tabs.children);
    const previous = sections.dataset.menuMeasured;
    const focusedTab = tabs.contains(doc.activeElement);
    const focusedPicker = doc.activeElement === picker;
    const landscape = doc.defaultView?.matchMedia?.('(orientation: landscape)').matches;
    const overflow = !landscape && buttons.some(button => button.clientWidth < 42 || button.scrollWidth > button.clientWidth + 1);
    sections.dataset.menuMeasured = overflow ? 'picker' : 'tabs';
    if (previous !== sections.dataset.menuMeasured) {
      if (overflow && focusedTab) picker.focus({ preventScroll: true });
      if (!overflow && focusedPicker) {
        buttons.find(button => button.dataset.menuSection === section)?.focus({ preventScroll: true });
      }
    }
  }

  function coinTier(amount) {
    return amount === 0 ? 0 : amount === 1 ? 1 : amount < 10 ? 2 : amount < 40 ? 3 : amount < 100 ? 4 : 5;
  }

  function money(state, node, spec, large = false, compactPrice = false, placeholder) {
    if (!spec && !placeholder) {
      node.hidden = true;
      return;
    }
    node.hidden = false;
    let parts = state.amounts.get(node);
    if (!parts) {
      parts = {
        label: region(state.doc, 'span', 'amount-label'),
        coin: region(state.doc, 'span', large ? 'coin menu-ui-coin-large' : 'coin'),
        value: region(state.doc, 'span', 'amount-value')
      };
      parts.coin.setAttribute('aria-hidden', 'true');
      node.append(parts.label, parts.coin, parts.value);
      state.amounts.set(node, parts);
    }
    const { amount, label, unit, sign } = spec ?? {};
    if (!spec) {
      parts.coin.hidden = true;
      text(parts.label, '');
      text(parts.value, placeholder);
      attr(node, 'aria-label', null);
      return;
    }
    const tier = coinTier(amount);
    parts.coin.dataset.menuCoin = tier;
    parts.coin.hidden = tier === 0;
    text(parts.label, label);
    const numeral = (sign ?? '') + amount.toLocaleString('en-US');
    attr(node, 'aria-label', [label, numeral + ' gold', unit].filter(Boolean).join(' '));
    const suffix = unit === 'each' ? ' each' : unit ? ' / ' + unit : '';
    text(parts.value, numeral + (compactPrice && tier ? '' : ' gold') + suffix);
  }

  function paintArt(state, slot, key, coinAmount) {
    const tier = coinAmount == null ? 0 : coinTier(coinAmount);
    const artKey = tier ? 'coin-tier-' + tier : key ?? '';
    if (slot.dataset.artKey !== artKey) {
      slot.dataset.artKey = artKey;
      slot.replaceChildren();
      if (tier) {
        const coin = region(state.doc, 'span', 'coin menu-ui-coin-large');
        coin.dataset.menuCoin = tier;
        coin.setAttribute('aria-hidden', 'true');
        slot.append(coin);
      } else if (key === 'session-champion' && slot === state.portrait) {
        const image = region(state.doc, 'img', 'report-image');
        image.src = 'art/t/J03.jpg';
        image.alt = '';
        slot.append(image);
      } else if (key && !state.navigation.inventory?.paintKitArt?.(slot, key)) {
        state.navigation.renderArt?.(slot, key);
      }
    }
    slot.hidden = !slot.firstElementChild;
  }

  function renderRows(state, view) {
    const { doc, rows, columns, rowParts } = state;
    const entries = view.rows ?? [];
    const trade = view.listKind === 'trade';
    const split = trade && entries.length > 1 && !entries.some(row => row.group);
    rows.dataset.menuListKind = view.listKind ?? 'inventory';
    if (view.tome) rows.dataset.tome = '';
    else delete rows.dataset.tome;
    rows.classList?.toggle('menu-ui-columns-split', split);
    columns.classList?.toggle('menu-ui-columns-split', split);
    rows.style?.setProperty('--menu-column-rows', Math.ceil(entries.length / 2));
    columns.hidden = !trade || !entries.length;
    for (const column of columns.children) {
      const [item, count, price] = column.children;
      text(item, view.itemLabel ?? 'Item');
      text(count, view.countLabel ?? 'Count');
      text(price, view.priceLabel ?? 'Each');
    }
    if (view.collapsibleGroups) {
      const open = state.openRowGroups ??= new Set(view.pointBudget ? ['Combat', 'Magic'] :
        entries.some(row => row.group === 'Tracking') ? ['Tracking'] : entries[0]?.group ? [entries[0].group] : []);
      for (const row of entries) if (row.groupOpen) open.add(row.group);
    }
    let group;
    const list = entries.flatMap(row => {
      const previous = group;
      group = row.group;
      const item = { ...row, key: 'row:' + row.id };
      return group && group !== previous
        ? [{ key: 'group:' + (view.collapsibleGroups ? group : row.id), groupHeading: group,
          groupDetails: row.groupDetails, disclosure: view.collapsibleGroups }, item] : [item];
    });
    if (view.masteryHeaders) list.unshift({key:'mastery-header',headings:view.masteryHeaders});
    reconcile(rows, list, entry => {
      if (entry.headings) {
        const header = region(doc, 'li', 'mastery-header');
        attr(header, 'aria-hidden', true);
        for (const title of entry.headings) header.append(element(doc, 'span', '', title));
        return header;
      }
      if (entry.groupHeading) {
        const heading = region(doc, 'li', 'row-group');
        if (entry.disclosure) {
          const disclosure = region(doc, 'details', 'row-disclosure');
          disclosure.append(region(doc, 'summary', 'group-heading'));
          disclosure.open = entry.groupHeading === 'Tracking' || !!state.openRowGroups?.has(entry.groupHeading);
          disclosure.addEventListener('toggle', () => {
            if (heading.parentNode !== rows) return;
            const open = state.openRowGroups ??= new Set();
            if (disclosure.open) open.add(entry.groupHeading);
            else open.delete(entry.groupHeading);
            // A collapsing group near the bottom would clamp scrollTop and pull its
            // heading away from the finger. Reserve only the depth still in view.
            if (state.section === 'skills' && rows.style) {
              const content = state.content;
              rows.style.minBlockSize = content.scrollTop > 0 ?
                Math.max(0,content.getBoundingClientRect().bottom-rows.getBoundingClientRect().top)+'px' : '';
            }
            for (const node of rows.children) {
              if (node.dataset.menuDisclosureGroup === entry.groupHeading) node.hidden = !disclosure.open;
            }
          });
          heading.append(disclosure);
        } else heading.append(region(doc, 'h3', 'group-heading'), region(doc, 'p', 'group-details'));
        return heading;
      }
      const li = region(doc, 'li', 'row');
      const main = element(doc, entry.actionId ? 'button' : 'div');
      const label = region(doc, 'span', 'row-label');
      const note = region(doc, 'span', 'row-note');
      const inspect = element(doc, 'button');
      const copy = region(doc, 'span', 'row-copy');
      const icon = region(doc, 'span', 'icon');
      const count = region(doc, 'span', 'count');
      const price = region(doc, 'span', 'price');
      const check = region(doc, 'span', 'check');
      check.setAttribute('aria-hidden', 'true');
      icon.setAttribute('aria-hidden', 'true');
      copy.append(label, note);
      main.append(icon, copy, count, price, check);
      li.append(main, inspect);
      rowParts.set(li, { main, icon, label, note, count, price, check, inspect, inline: null });
      return li;
    }, (li, row) => {
      if (row.headings) return;
      attr(li, 'data-point-group', view.pointBudget ? row.groupHeading ?? row.group : null);
      if (row.groupHeading) {
        const [heading, details] = li.children;
        if (row.disclosure) {
          text(heading.children[0], view.pointBudget ? row.groupHeading : row.groupHeading + ' · ' +
            entries.filter(entry => entry.group === row.groupHeading).length);
          if (entries.some(entry => entry.group === row.groupHeading && entry.groupOpen)) heading.open = true;
          return;
        }
        text(heading, row.groupHeading);
        text(details, row.groupDetails);
        details.hidden = !row.groupDetails;
        return;
      }
      const parts = rowParts.get(li);
      const { icon, label, note, count, price, check, inspect } = parts;
      let { main } = parts;
      const action = row.actionId && resolveAction(state, {
        id: row.actionId, targetId: row.id, enabled: row.enabled, reason: row.reason
      });
      const tag = action ? 'button' : 'div';
      if ((main.localName ?? main.tag) !== tag) {
        const next = element(doc, tag);
        next.append(...Array.from(main.children));
        li.insertBefore(next, main);
        main.remove();
        parts.main = main = next;
      }
      li.dataset.menuRow = row.id;
      if (row.satchelPoint) {
        const {x,y,angle,diameter,depth,hit,tx=13,ty=12} = row.satchelPoint;
        for (const [key,value] of Object.entries({
          x:x+'%', y:y+'%', angle:angle+'deg', scale:diameter/48, depth,
          hit:hit+'px', tx:tx+'px', ty:ty+'px'
        })) li.style.setProperty('--drop-'+key,String(value));
      }
      if (view.collapsibleGroups && row.group) {
        li.dataset.menuDisclosureGroup = row.group;
        li.hidden = row.group !== 'Tracking' && !state.openRowGroups?.has(row.group);
      } else {
        delete li.dataset.menuDisclosureGroup;
        li.hidden = false;
      }
      if (row.inlineActions?.length && !parts.inline) {
        parts.inline = region(doc, 'div', 'row-inline');
        li.append(parts.inline);
      }
      if (parts.inline) {
        const actions = (row.inlineActions ?? []).map(action => ({
          ...resolveAction(state, action), key: action.id + ':' + (action.targetId ?? '')
        }));
        // Journal tracking swaps the command on the same control when the row moves groups.
        if (view.collapsibleGroups && !view.pointBudget && actions.length === 1) actions[0].key = 'tracking';
        reconcile(parts.inline, actions, () => element(doc, 'button'), (button, action) => {
          setAction(state, button, action);
          if (action.skillBind) {
            button.dataset.skillBind = action.skillBind;
            const art = button.firstElementChild ?? region(doc,'span','icon');
            art.setAttribute('aria-hidden','true');
            paintArt(state,art,action.icon);
            if (!art.parentNode) button.append(art);
          }
        });
        parts.inline.hidden = !actions.length;
      }
      if (state.page.id === 'start.world') {
        li.classList.toggle('menu-ui-slot-main', row.slotRole === 'main');
        li.classList.toggle('menu-ui-slot-supporting', row.slotRole === 'supporting');
      }
      if (row.selected != null) li.dataset.menuRowSelected = String(row.selected);
      else delete li.dataset.menuRowSelected;
      const boosted = action && row.enabled !== false && Number.isFinite(row.sqlBonus) && row.sqlBonus > 0;
      main.className = 'menu-ui-row-main' + (action ? ' menu-ui-button' : '') + (boosted ? ' sql-boost-ready' : '');
      if (row.dimmed) main.className += ' menu-ui-stock-locked';
      if (boosted) main.dataset.sqlBonus = String(row.sqlBonus);
      else delete main.dataset.sqlBonus;
      if (action) bind(state, main, action.id, row.id, row.enabled !== false);
      attr(main, 'aria-disabled', action && row.enabled === false ? 'true' : null);
      attr(main, 'aria-pressed', action && row.selected != null ? Boolean(row.selected) : null);
      if (state.page.id === 'dev.practice') {
        attr(main, 'aria-expanded', action?.id === 'session.practiceGroup' && typeof row.expanded === 'boolean'
          ? row.expanded : null);
      }
      icon.className = 'menu-ui-icon' + (row.thumbnail ? ' menu-ui-thumbnail' : '');
      const artParent = row.detailsActionId ? inspect : main;
      if (icon.parentNode !== artParent) artParent.insertBefore(icon, artParent.firstElementChild ?? null);
      paintArt(state, icon, row.icon, row.coinAmount);
      text(label, row.label);
      if (row.masteryCells) {
        if (!parts.stats) {
          parts.stats = row.masteryCells.map(() => region(doc, 'span', 'mastery-stat'));
          main.append(...parts.stats);
        }
        parts.stats.forEach((cell,i) => text(cell,row.masteryCells[i]));
      }
      const reason = row.enabled === false && row.reason !== row.note ? row.reason : null;
      const quantity = row.quantity > 1 ? row.quantity + ' selected' : '';
      text(note, [row.note, row.showReason !== false ? reason : null, quantity].filter(Boolean).join(' · '));
      const counts = [row.owned == null ? null : row.owned + ' owned',
        row.available == null ? null : row.available + ' available',
        row.selectedQuantity == null ? null : row.selectedQuantity + ' selected'].filter(Boolean);
      const countLabel = counts.length ? counts.join(' · ') :
        typeof row.count === 'number' && row.price != null ? row.count + ' owned' : row.count;
      const badge = view.listKind ? row.count ?? row.owned ?? row.available : countLabel;
      text(count, view.surface === 'loot' && badge === 1 ? null : badge);
      money(state, price, row.price == null ? null : {
        amount: row.price, unit: trade && row.priceUnit === 'each' ? undefined : row.priceUnit
      }, false, true, row.pricePlaceholder);
      const unit = row.priceUnit === 'each' ? ' each' : row.priceUnit ? ' per ' + row.priceUnit : '';
      const priceLabel = row.price == null
        ? (row.pricePlaceholder ? 'No price set' : null)
        : row.price.toLocaleString('en-US') + ' gold' + unit;
      if (action) attr(main, 'aria-label', [row.accessibleLabel ?? row.label, countLabel, row.note, quantity,
        priceLabel, reason]
        .filter(value => value != null && value !== '').join(' · '));
      check.hidden = row.selected == null;
      if (!row.detailsActionId) hideAction(state, inspect);
      else {
        const detail = resolveAction(state, { id: row.detailsActionId, targetId: row.id });
        inspect.className = 'menu-ui-button menu-ui-inspect' + (icon.hidden ? ' menu-ui-inspect-empty' : '');
        inspect.hidden = false;
        bind(state, inspect, detail.id, row.id);
        const label = detail.label + ' · ' + row.label;
        attr(inspect, 'aria-label', label);
        attr(inspect, 'title', label);
      }
    });
    rows.hidden = !entries.length;
  }

  function capacityAction(view) {
    const id = view.inventory?.capacityActionId;
    return id && view.inventory.capacity && (view.actions ?? []).find(action =>
      action.id === id && action.targetId == null);
  }

  function updateInventory(state, model, rows, action) {
    const { inventoryRoot, workspace, disclosure, navigation, capacity } = state;
    inventoryRoot.hidden = !model;
    const limits = model?.capacity;
    hideAction(state, capacity);
    if (limits) {
      const usage = limits.label || limits.used + ' of ' + limits.max + ' inventory slots used';
      capacity.hidden = false;
      capacity.disabled = !action;
      const full = limits.label ? limits.used > limits.max : limits.used >= limits.max;
      text(capacity, limits.label || limits.used + '/' + limits.max + (full ? ' Full' : ' slots'));
      capacity.className = 'menu-ui-capacity' + (full ? ' menu-ui-capacity-full' : '');
      const fill = limits.max > 0 ? Math.min(1, Math.max(0, limits.used / limits.max)) : 0;
      capacity.style?.setProperty('--menu-capacity-fill', fill * 100 + '%');
      attr(capacity, 'aria-label', usage + (full && !limits.label ? '. Full' : '') + (action ? '. View capacity details' : ''));
      attr(capacity, 'aria-disabled', action?.enabled === false ? 'true' : null);
      if (action) bind(state, capacity, action.id, null, action.enabled !== false);
    }
    const assigned = new Set(model?.groups.flatMap(group => group.rowIds ?? []));
    state.inventoryRows = model ? new Map(rows.filter(row => assigned.has(row.id)).map(row => [row.id, row])) : undefined;
    if (state.inventoryLayout !== model?.layout) {
      if (state.inventory) {
        disclosure.append(workspace);
        state.inventory.dispose();
      }
      state.inventory = model && navigation.inventory.mount(inventoryRoot, {
        doll: model.layout === 'bag' ? workspace : undefined,
        paintArt(slot, key, count) {
          slot.className = 'menu-inventory-art menu-ui-icon';
          // An empty gold stack still has a well and an identifiable coin.
          const gold = key === 'gold' && Number.isSafeInteger(count) && count >= 0;
          slot.classList?.toggle('menu-ui-inventory-coin', gold);
          paintArt(state, slot, key, gold ? Math.max(1, count) : undefined);
        },
        bindSlot(button, id, target) {
          if (id==='bank-sort' && model.bank && ['bank','bag'].includes(target)) return bind(state,button,id,target,true);
          if (id==='bank-browse' && model.bank && ['worn','back','whole'].includes(target)) return bind(state,button,id,target,true);
          if (id==='bag.organize' && model.layout==='bag') return bind(state,button,id,null,true);
          const row = state.inventoryRows?.get(target);
          if (!row || id !== (row.detailsActionId ?? row.actionId)) {
            throw new TypeError('Unknown inventory action for ' + target);
          }
          const enabled = row.enabled !== false;
          bind(state, button, id, target, enabled);
          attr(button, 'aria-disabled', enabled ? null : 'true');
          attr(button, 'title', enabled ? null : row.reason);
        }
      });
      state.inventoryLayout = model?.layout;
    }
    if (!model) return rows;
    state.inventory.update(model, rows);
    for (const group of inventoryRoot.querySelectorAll?.('[data-inventory-group]') ?? []) {
      const grid = group.querySelector('.menu-inventory-grid');
      if (grid) grid.dataset.menuScrollRegion = group.dataset.inventoryGroup;
    }
    return rows.filter(row => !assigned.has(row.id));
  }

  function updateWorkspace(state, next, label) {
    const { disclosure, workspaceLabel } = state;
    disclosure.className = 'menu-ui-workspace-disclosure' + (!label ? ' menu-ui-workspace-inline' : '');
    text(workspaceLabel, label);
    workspaceLabel.hidden = !label;
    if (!label) disclosure.setAttribute('open', '');
    else if (state.mounted?.id !== next?.id) disclosure.removeAttribute('open');
    const atSummary = next?.atSummary === true;
    state.workspace.hidden = !next || atSummary;
    disclosure.hidden = !next || atSummary;
    if ((state.mounted?.id ?? null) === (next?.id ?? null)) return;
    if (state.mounted) {
      state.mounted.dispose();
      state.mounted = null;
    }
    state.workspace.replaceChildren();
    if (next) {
      state.mounted = next;
      next.mount(atSummary ? state.summary : state.workspace);
    }
  }

  // Keep the declared action and its live token when placing it in the editor.
  function placeWorkbenchActions(state, inputs) {
    const editor = state.workspace.querySelector('.sql-workbench[data-sql-submit]:not([hidden])');
    const submit = editor?.dataset.sqlSubmit;
    if (!submit || state.declarations.get(submit)?.role !== 'primary') return inputs;
    const remaining = [...inputs];
    for (const [id, selector, name] of [[submit, '.combat-query-field', 'sql-inline-run'],
      ['combat.help', '.combat-query-field', 'sql-inline-help'],
      ['combat.assist', '.combat-query-tools', 'sql-inline-assist']]) {
      const parent = editor.querySelector(selector);
      if (!parent) continue;
      const index = remaining.findIndex(action => action.id === id);
      let holder = parent.querySelector('.' + name);
      if (!holder && index >= 0) {
        holder = element(state.doc, 'div', name);
        parent.append(holder);
      }
      if (holder) renderActions(state, holder, index < 0 ? [] : remaining.splice(index, 1));
    }
    // A read-only or custom workspace can have no field. Keep its primary action last.
    const fallback = remaining.findIndex(action => action.id === submit);
    if (fallback >= 0) remaining.push(...remaining.splice(fallback, 1));
    return remaining;
  }

  function placeWorkspace(state) {
    const { workspace, content, disclosure, columns, message } = state;
    const search = workspace.children.length === 1 && workspace.firstElementChild?.type === 'search';
    const beforeList = search || Boolean(workspace.querySelector?.('.menu-session-form[data-session-layout="settings"]') ??
      workspace.querySelector?.('.menu-session-form[data-session-layout="practice"]'));
    if (beforeList === Boolean(state.workspaceBeforeList)) return;
    state.workspaceBeforeList = beforeList;
    content.insertBefore(disclosure, beforeList ? columns : message);
  }

  // The bank picker shares the menu's existing resize observer. Keep it beside
  // the source stack even when rotation changes the order of the compartments.
  function placeBankPicker({actions, content, inventoryRoot, bankPicker}) {
    const item = inventoryRoot.querySelector('[data-menu-row][aria-pressed="true"],[data-menu-action="bank-browse"][aria-pressed="true"]');
    if (!item) return;
    actions.dataset.bankItem = [bankPicker.name + (bankPicker.max > 1 ? ' × ' + bankPicker.max : ''),bankPicker.preview?.()].filter(Boolean).join('\n');
    actions.dataset.combined = String(!!bankPicker.combined);
    actions.setAttribute('aria-label',actions.dataset.bankItem);
    const bounds = content.getBoundingClientRect(), source = item.getBoundingClientRect();
    const width = actions.offsetWidth, height = actions.offsetHeight;
    const x = source.left - bounds.left, y = source.top - bounds.top;
    const above = y - height - 4, below = y + source.height + 4;
    let left = x + (source.width - width) / 2;
    let top = above >= 0 ? above : below;
    if (above < 0 && below + height > bounds.height) {
      left = x > bounds.width / 2 ? x - width - 4 : x + source.width + 4;
      top = y + (source.height - height) / 2;
    }
    actions.style.left = Math.max(0,Math.min(left,bounds.width - width)) + 'px';
    actions.style.top = Math.max(0,Math.min(top,bounds.height - height)) + 'px';
  }

  function placeActions({ root, doc, actions, content, dock, shortLandscape, hasDock, surface, layout }) {
    const inContent = ['list', 'steppers'].includes(actions.dataset.menuActionLayout);
    // Moving the choices changes a sheet's own height. Measuring it again can
    // move another action under the player's finger during a tap.
    const sheetChoices = layout === 'sheet' && actions.dataset.menuActionLayout === 'choices';
    const height = sheetChoices || surface === 'conversation' || surface === 'tavern'
      ? Math.min(root.parentNode?.clientHeight || Infinity, doc.defaultView?.visualViewport?.height || Infinity)
      : root.offsetHeight;
    // Leave a full input row and its status above the actions when the keyboard is open.
    const shortViewport = height > 0 && height <= 192;
    const scrollable = inContent || shortViewport || (shortLandscape?.matches && hasDock);
    const parent = scrollable ? content : root;
    if (actions.parentNode === parent) return;
    const active = doc.activeElement;
    const movingFocus = actions.contains(active);
    if (scrollable) content.append(actions);
    else root.insertBefore(actions, dock.parentNode === root ? dock : null);
    if (movingFocus) active.focus({ preventScroll: true });
    if (shortViewport && content.contains(active)) {
      const field = active.getBoundingClientRect();
      const viewport = content.getBoundingClientRect();
      if (field.top < viewport.top) content.scrollTop += field.top - viewport.top;
      else if (field.bottom > viewport.bottom) content.scrollTop += field.bottom - viewport.bottom;
    }
  }

  function validateView(state, view) {
    const { section, rows = [], actions = [], dock, workspace } = view;
    const journal = /^journal(?:\.|$)/.test(state.page.id);
    if (view.pointBudget && (state.page.id !== 'character' || view.listKind !== 'progress' ||
      !['skills', 'attributes'].includes(section) || !['skills', 'attributes'].every(id =>
        Number.isSafeInteger(view.pointBudget[id]) && view.pointBudget[id] >= 0))) {
      throw new TypeError('Invalid character point budget');
    }
    if (view.collapsibleGroups && !journal && !(view.pointBudget && section === 'skills')) {
      throw new TypeError('Only Journal task groups and character skill groups may collapse');
    }
    for (const row of rows) {
      if (row.inlineActions !== undefined) {
        if (!(journal || state.page.id === 'character') || !Array.isArray(row.inlineActions) ||
            row.inlineActions.length > (view.pointBudget && section === 'skills' ? 3 : 2)) throw new TypeError('Invalid inline row actions');
        for (const action of row.inlineActions) resolveAction(state,action);
      }
    }
    if (view.listKind !== undefined && !['trade', 'inventory', 'progress', 'catalogue'].includes(view.listKind)) {
      throw new TypeError('Unknown menu list kind ' + view.listKind);
    }
    if (dock?.amount?.sign != null && !['+', '−'].includes(dock.amount.sign)) {
      throw new TypeError('Invalid gold sign');
    }
    if (view.layout !== undefined && !['full','sheet','side-sheet','map-preview'].includes(view.layout)) {
      throw new TypeError('Unknown menu layout ' + view.layout);
    }
    if (view.surface !== undefined && !surfaces.has(view.surface)) {
      throw new TypeError('Unknown menu surface ' + view.surface);
    }
    if (view.sectionCounts !== undefined) {
      if (view.surface !== 'title' || !view.sectionCounts || typeof view.sectionCounts !== 'object' ||
        Array.isArray(view.sectionCounts) || Object.entries(view.sectionCounts).some(([id, count]) =>
          !state.page.sections.some(section => section.id === id) || !count ||
          !Number.isSafeInteger(count.used) || !Number.isSafeInteger(count.limit) ||
          count.used < 0 || count.used > count.limit)) {
        throw new TypeError('Invalid title section counts');
      }
    }
    if (section !== undefined && !state.page.sections.some(item => item.id === section)) {
      throw new TypeError('Unknown menu section ' + section);
    }
    const checkKeys = (entries, makeKey) => {
      const keys = entries.map(makeKey);
      if (keys.some(key => typeof key !== 'string' || !key) || new Set(keys).size !== keys.length) {
        throw new TypeError('Menu entries require unique stable keys');
      }
    };
    const group = view.singleSelect;
    if (group) {
      if (!group.key || !group.label || !state.declarations.has(group.actionId) ||
        !Array.isArray(group.options) || !group.options.length) throw new TypeError('Invalid single-select group');
      checkKeys(group.options, option => option.id);
      if (group.selected != null && !group.options.some(option => option.id === group.selected && !option.disabled)) {
        throw new TypeError('Invalid single-select value');
      }
    }
    const checkAmount = amount => {
      if (!Number.isSafeInteger(amount) || amount < 0) throw new TypeError('Invalid gold amount');
    };
    for (const spec of [view.balance, view.detailAmount, dock?.amount]) {
      if (spec != null) checkAmount(spec.amount);
    }
    const inventory = view.inventory;
    if (inventory) {
      if (!state.navigation.inventory || !['bag', 'kit', 'grid'].includes(inventory.layout) ||
        !Array.isArray(inventory.groups)) throw new TypeError('Invalid inventory presentation');
      checkKeys(inventory.groups, group => group.id);
      const capacity = [inventory.capacity, ...inventory.groups.map(group => group.capacity)];
      if (capacity.some(limits => limits && (!Number.isSafeInteger(limits.used) || limits.used < 0 ||
        !Number.isSafeInteger(limits.max) || limits.max < 0))) throw new TypeError('Invalid inventory capacity');
      const assigned = inventory.groups.flatMap(group => group.rowIds ?? []);
      checkKeys(assigned, id => id);
      const rowIds = new Map(rows.map(row => [row.id, row]));
      if (assigned.some(id => !rowIds.has(id))) throw new TypeError('Unknown inventory row');
      if (assigned.some(id => !(rowIds.get(id).detailsActionId ?? rowIds.get(id).actionId))) {
        throw new TypeError('Inventory records require a declared action');
      }
      if (inventory.layout === 'grid') {
        if ((dock?.actions?.length ?? 0) > 1) {
          throw new TypeError('Inventory grid supports a single dock action');
        }
        for (const id of assigned) {
          const row = rowIds.get(id);
          if (row.selected != null && typeof row.selected !== 'boolean') {
            throw new TypeError('Invalid inventory selection');
          }
          if (row.count != null || row.icon === 'gold') {
            if (!Number.isSafeInteger(row.count) || row.count < 0) {
              throw new TypeError('Invalid inventory count');
            }
          }
          if (row.selectedQuantity != null && (!Number.isSafeInteger(row.selectedQuantity) ||
            row.selectedQuantity < 0 || row.selectedQuantity > (row.count ?? 1))) {
            throw new TypeError('Invalid selected quantity');
          }
        }
      }
    }
    checkKeys(rows, row => {
      if (row.actionId != null) resolveAction(state, { ...row, id: row.actionId });
      if (row.detailsActionId) resolveAction(state, { id: row.detailsActionId });
      if (row.price != null) checkAmount(row.price);
      if (row.coinAmount != null) checkAmount(row.coinAmount);
      return row.id;
    });
    for (const group of [actions, dock?.actions ?? []]) {
      checkKeys(group, action => {
        resolveAction(state, action);
        return JSON.stringify([action.id, action.targetId ?? null]);
      });
    }
    if (workspace && (typeof workspace.id !== 'string' || !workspace.id ||
      typeof workspace.mount !== 'function' || typeof workspace.dispose !== 'function')) {
      throw new TypeError('Menu workspace requires a stable ID, mount and disposal');
    }
  }

  function update(root, view) {
    const state = instances.get(root);
    if (!state) throw new TypeError('Menu root is not mounted');
    for (const slot of ['details', 'dock', 'workspace']) {
      if (view[slot] != null && !state.page.slots?.includes(slot)) {
        throw new TypeError('Undeclared menu slot ' + slot);
      }
    }

    validateView(state, view);
    const primaryActions = (view.actions ?? []).filter(action =>
      action.id !== 'stock-filter' && (!view.inventory?.bank || !['bank-sort','bank-browse'].includes(action.id)));
    const steppers = view.actionLayout === 'steppers' ? stepperEntries(state, primaryActions) : null;
    const { doc, page, navigation, heading, back, help, close, content, rows } = state;
    const layout = view.layout ?? (page.family === 'merchant' ? 'sheet' : 'full');
    root.className = 'menu-ui-page menu-ui-layout-' + layout;
    if (view.overCaller) root.className += ' menu-ui-over-caller';
    attr(root, 'role', view.overCaller ? 'dialog' : null);
    attr(root, 'aria-modal', view.overCaller ? 'true' : null);
    state.layout = layout;
    state.surface = view.surface;
    attr(root, 'data-point-page', view.pointBudget ? view.section : null);
    if (view.surface) root.className += ' menu-ui-surface-' + view.surface;
    if (layout === 'sheet' && page.family === 'merchant' && page.sections.length > 1) {
      root.className += ' menu-ui-fixed-panel';
    }
    const focused = root.contains(doc.activeElement) ? doc.activeElement : null;
    const previousRow = focused?.closest?.('[data-menu-row]');
    const rowNodes = () => Array.from(root.querySelectorAll?.('[data-menu-row]') ??
      [...rows.children, ...state.inventoryRoot.children]).filter(node => node.dataset.menuRow);
    const rowIndex = rowNodes().indexOf(previousRow);
    let scroll = content.scrollTop;
    attr(root, 'aria-label', view.title ?? page.title);
    text(heading, view.title ?? page.title);
    heading.tabIndex = -1;
    root.dataset.menuDensity = view.compact ? 'compact' : 'standard';
    for (const [button, id, label, glyph, show] of [
      [back, 'back', 'Back', '←', navigation.hasParent && navigation.onBack],
      [help, 'help', 'Help', '?', navigation.onHelp],
      [close, 'close', 'Close', '', navigation.onClose]
    ]) {
      if (!show) hideAction(state, button);
      else setAction(state, button, { id, label: glyph, accessibleLabel: label, role: 'chrome' });
    }
    renderSections(state, view.section, view.inventory?.bank || view.inventory?.layout === 'bag' ||
      (state.page.id === 'ledger.progress' && view.overviewOnly === true), view.sectionCounts, view.pointBudget,
      view.availableSections);
    if (state.declarations.has('stock-filter')) {
      if (!state.stockFilters) {
        const bar = region(doc, 'div', 'stock-filters');
        bar.setAttribute('role','group');
        bar.setAttribute('aria-label','Filter stock');
        root.insertBefore(bar, content);
        state.stockFilters = bar;
      }
      const filters = (view.actions ?? []).filter(action => action.id === 'stock-filter');
      reconcile(state.stockFilters, filters.map(item => actionEntry(state,item)),
        () => element(doc,'button'), (button, {action}) => setAction(state,button,action));
      state.stockFilters.hidden = !filters.length;
      const source = filters.find(item => item.pressed)?.targetId;
      if (source !== state.stockSource) scroll = 0;
      state.stockSource = source;
    }
    const headerAction = capacityAction(view);
    const kitLayout = view.inventory?.layout === 'kit';
    const subtitleParent = kitLayout ? state.header : state.content;
    if (state.subtitle.parentNode !== subtitleParent) {
      subtitleParent.insertBefore(state.subtitle, kitLayout ? state.capacity : state.introduction);
    }
    state.subtitle.className = 'menu-ui-subtitle' + (kitLayout ? ' menu-ui-tier' : '');
    const remainingRows = updateInventory(state, view.inventory, view.rows ?? [], headerAction);
    const referenceGroup = kitLayout && remainingRows.length && view.inventory.groups.at(-1)?.id === 'catch'
      ? state.inventoryRoot.querySelector('[data-inventory-group="catch"]') : null;
    const rowsParent = referenceGroup ?? content;
    if (rows.parentNode !== rowsParent) {
      const anchor = state.details.parentNode === rowsParent ? state.details :
        state.note.parentNode === rowsParent ? state.note : null;
      rowsParent.insertBefore(rows, anchor);
    }
    renderRows(state, { ...view, rows: remainingRows });
    renderSingleSelect(state, view.singleSelect);
    // Rereading a passage and leaving a guide are separate from answering the speaker.
    const passageControls = [...(view.actions ?? []), ...(view.dock?.actions ?? [])].filter(action => action.passageControl);
    if (passageControls.length && !state.passageButtons) {
      state.passageButtons = region(doc, 'div', 'passage-buttons', 'header');
      state.header.insertBefore(state.passageButtons, state.headerGroup);
    }
    if (state.passageButtons) renderActions(state, state.passageButtons, passageControls);
    const actions = primaryActions.filter(action => action !== headerAction && !action.passageControl);
    const asList = view.actionLayout === 'list' || view.actionLayout !== 'bar' && actions.length > 5;
    state.actions.dataset.menuActionLayout = steppers ? 'steppers'
      : view.actionLayout === 'choices' ? 'choices' : asList ? 'list' : 'bar';
    state.actions.classList?.toggle('menu-ui-choices', view.actionLayout === 'choices');
    state.actions.classList?.toggle('menu-ui-steppers', Boolean(steppers));
    state.bankPicker = view.inventory?.picker;
    state.hasDock = Boolean(view.dock?.summary || view.dock?.amount || view.dock?.actions?.length);
    placeActions(state);
    if (steppers) renderSteppers(state, state.actions, steppers);
    else renderActions(state, state.actions, actions);
    const tableHeader = view.surface === 'poker-table';
    const dockInputs = (view.dock?.actions ?? []).filter(action => !action.passageControl);
    const headerIds = ['games.pokerHistory', 'games.pokerLeave'];
    if (tableHeader && !state.tableButtons) {
      state.tableMeta = region(doc, 'div', 'table-meta');
      state.tableButtons = region(doc, 'div', 'table-buttons');
      state.header.insertBefore(state.tableMeta, state.headerGroup);
      state.header.insertBefore(state.tableButtons, state.headerGroup);
    }
    if (state.tableButtons) {
      state.tableMeta.hidden = !tableHeader;
      if (tableHeader) state.tableMeta.replaceChildren(
        ...(view.tableHeader ?? []).filter(Boolean).map(item => element(doc, 'span', 'menu-ui-table-fact', item)));
      renderActions(state, state.tableButtons, tableHeader ? dockInputs.filter(action => headerIds.includes(action.id)) : []);
    }
    const workbench = view.surface === 'workbench';
    if (workbench) updateWorkspace(state, view.workspace, view.workspaceLabel);
    const dockActions = tableHeader ? dockInputs.filter(action => !headerIds.includes(action.id))
      : workbench ? placeWorkbenchActions(state, dockInputs) : dockInputs;
    renderActions(state, state.dockActions, dockActions);
    if (tableHeader) Array.from(state.dockActions.children).forEach((wrapper, index) => {
      const placement = dockActions[index].tableAction;
      wrapper.className = 'menu-ui-action' + (['fold', 'call', 'raise'].includes(placement)
        ? ' tally-' + placement : '');
    });
    else if (state.tableButtons) for (const wrapper of state.dockActions.children) wrapper.className = 'menu-ui-action';
    state.dock.classList?.toggle('menu-ui-dock-many', dockActions.length > 3);
    for (const [node, value] of [
      [state.summary, view.summary], [state.details, view.details],
      [state.message, view.message], [state.total, view.dock?.summary],
      [state.subtitle, view.subtitle], [state.note, view.note]
    ]) {
      if (node === state.summary && view.workspace?.atSummary === true) {
        node.hidden = false;
        continue;
      }
      text(node, value);
      node.hidden = !node.textContent;
    }
    state.details.querySelectorAll?.('[data-journal-drawing]').forEach(node=>node.remove());
    if (view.drawings?.length) {
      state.details.hidden=false;
      const doc=state.details.ownerDocument;
      const svgNS='http://www.w3.org/2000/svg';
      for (const {path,description,tracing} of view.drawings) {
        const illustration=doc.createElementNS(svgNS,'svg');
        illustration.setAttribute('data-journal-drawing','');
        illustration.setAttribute('role','img');
        illustration.setAttribute('aria-label',description);
        illustration.setAttribute('viewBox',tracing?'-520 -520 1040 1040':'0 0 80 52');
        illustration.setAttribute('width',tracing?'320':'144');
        illustration.setAttribute('height',tracing?'320':'94');
        if (tracing) illustration.setAttribute('class','journal-tracing');
        const stroke=doc.createElementNS(svgNS,'path');
        stroke.setAttribute('d',path);
        stroke.setAttribute('stroke','currentColor');
        stroke.setAttribute('stroke-width',tracing?'15':'1.6');
        stroke.setAttribute('stroke-linejoin','round');
        stroke.setAttribute('stroke-linecap','round');
        stroke.setAttribute('fill','none');
        if (tracing) {
          // The same faint seal is visible before the first find. The actual
          // pencil lines still come exclusively from earned household proofs.
          const seal = doc.createElementNS(svgNS,'image');
          seal.setAttribute('href','art/app/icon-512.png');
          for (const key of ['x','y']) seal.setAttribute(key,'-520');
          for (const key of ['width','height']) seal.setAttribute(key,'1040');
          seal.setAttribute('aria-hidden','true');
          // Use the gold lines as a luminance mask. This leaves the parchment
          // intact even when a browser isolates the SVG from its backdrop.
          const mask = doc.createElementNS(svgNS,'mask');
          const ink = doc.createElementNS(svgNS,'rect');
          const id = 'journal-ink-' + (++tracingId);
          mask.setAttribute('id',id);
          mask.setAttribute('maskUnits','userSpaceOnUse');
          for (const layer of [mask,ink]) {
            for (const key of ['x','y']) layer.setAttribute(key,'-520');
            for (const key of ['width','height']) layer.setAttribute(key,'1040');
          }
          mask.append(seal);
          ink.setAttribute('fill','currentColor');
          ink.setAttribute('opacity','.27');
          ink.setAttribute('mask','url(#'+id+')');
          illustration.append(mask,ink);
        }
        if (path) illustration.append(stroke);
        if (tracing) state.details.prepend(illustration);
        else state.details.append(illustration);
      }
    }
    paintArt(state, state.portrait, view.portrait);
    paintArt(state, state.detailIcon, view.detailIcon);
    state.introduction.hidden = state.summary.hidden && state.portrait.hidden && state.detailIcon.hidden;
    money(state, state.balance, view.balance, false, true);
    money(state, state.detailAmount, view.detailAmount, true);
    money(state, state.dockAmount, view.dock?.amount, false, true);
    state.dockInfo.hidden = state.total.hidden && state.dockAmount.hidden;
    state.dock.hidden = state.dockInfo.hidden && state.dockActions.hidden;
    if (!workbench) updateWorkspace(state, view.workspace, view.workspaceLabel);
    const tableSide = tableHeader ? state.workspace.querySelector('.tally-side') : null;
    const bookPage = page.id === 'bag.guide.entry' ? state.workspace.querySelector('.study-right') : null;
    const dockParent = bookPage ?? tableSide ?? root;
    const filters = page.id === 'character' && view.section === 'techniques';
    if (filters && !state.topFilters) root.insertBefore(state.dock,content);
    else if (!filters && (state.topFilters || state.dock.parentNode !== dockParent)) dockParent.append(state.dock);
    state.topFilters = filters;
    const detailParent = tableSide ?? content;
    if (state.details.parentNode !== detailParent) {
      detailParent.insertBefore(state.details, tableSide ? state.dock : state.note);
    }
    placeWorkspace(state);
    if (state.bankPicker) placeBankPicker(state);
    const visible = node => root.contains(node) && !node.closest('[hidden]');
    if (focused && (!visible(focused) || doc.activeElement !== focused)) {
      const remaining = rowNodes();
      const neighbor = remaining[Math.min(rowIndex, remaining.length - 1)];
      const nextControl = neighbor?.dataset.menuAction ? neighbor : neighbor?.firstElementChild;
      const replacement = visible(focused) ? focused : nextControl ?? heading;
      replacement.focus({ preventScroll: true });
    }
    content.scrollTop = scroll;
  }

  function dispose(root) {
    const state = instances.get(root);
    if (!state) return;
    instances.delete(root);
    root.removeEventListener('click', state.click);
    state.picker.removeEventListener('change', state.change);
    state.observer?.disconnect();
    if (state.resizeFrame != null) state.doc.defaultView.cancelAnimationFrame(state.resizeFrame);
    state.shortLandscape?.removeEventListener('change', state.reflowActions);
    state.mounted?.dispose();
    state.inventory?.dispose();
    root.remove();
  }

  function sceneLauncher(doc, { id, className, activate }) {
    const control = element(doc, 'button', 'menu-ui-scene-launcher ' + className);
    control.id = id;
    control.hidden = true;
    control.setAttribute('aria-haspopup', 'dialog');
    control.addEventListener('click', () => activate(control));
    return control;
  }

  return { render, update, dispose, coinTier, sceneLauncher };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuComponents;
