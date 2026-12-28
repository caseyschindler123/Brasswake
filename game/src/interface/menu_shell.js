/* Adapter between registered pages, mounted DOM and the navigation stack. */
const MenuShell = (() => {
  const scrollSelector = '.menu-ui-content';
  const actionSelector = 'button[data-menu-action], select.menu-ui-picker';
  const rowSelector = '[data-menu-row]';
  const scopeKeys = ['actorId', 'worldId', 'sessionId'];
  const normalizedCopy = value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  function visibleCopy(...values) {
    return values.flatMap(value => {
      const text = normalizedCopy(value);
      return [text, ...text.split(' · ')];
    });
  }

  function create({
    document, host, registry, components, navigation, scope,
    providers = [], providerHost = host, resolveContext = () => ({}),
    execute, captureScene, suspendLegacy, nativeCallerSuspended, restoreScene, renderArt,
    decorateView = view => view, feedback = () => {}, input = {},
    playActivation, inventory = typeof MenuInventory === 'undefined' ? undefined : MenuInventory
  }) {
    const owners = new Map();
    for (const provider of providers) {
      const binding = provider.create(providerHost);
      for (const page of binding.pages) {
        registry.register(page);
        owners.set(page.id, binding);
      }
    }
    registry.validate();

    const mounted = new Map();
    const failed = new Set();
    let confirmation;
    let executing = false;
    const pending = new Set();
    let router;
    let launchingControl;
    let sceneControl;

    const pageFor = entry => registry.get(entry.pageId);
    const sectionFor = (page, section) => section ?? page?.defaultSection ?? page?.sections[0]?.id;
    const entryWithSection = entry => ({ ...entry, section: sectionFor(pageFor(entry), entry.section) });

    function contextFor(entry) {
      const page = pageFor(entry);
      if (!page || (page.sections.length && !page.sections.some(section => section.id === entry.section))
        || (!page.sections.length && entry.section !== undefined)) return null;
      const context = resolveContext(entry, page);
      return context != null && page.availability(entry, context) ? context : null;
    }

    function read(entry, context) {
      const page = pageFor(entry);
      const owner = owners.get(entry.pageId);
      const view = owner ? owner.view(entry) : page.provider(entry, context);
      if (!view || typeof view !== 'object') throw new TypeError('Menu provider must return view data');
      const shown = { ...decorateView(view, entry), section: entry.section };
      const existing = visibleCopy(shown.summary, shown.details, shown.note, shown.dock?.summary);
      if (shown.message && existing.includes(normalizedCopy(shown.message))) delete shown.message;
      return shown;
    }

    function available(record, source) {
      return source && record.root?.contains(source) && !source.closest('[hidden], [inert]');
    }

    function audibleControl(source) {
      return playActivation && source && !source.disabled &&
        source.getAttribute('aria-disabled') !== 'true' && !source.closest('[hidden], [inert]');
    }

    function activationSound(source, result) {
      if (!source) return result;
      const finish = outcome => {
        if (['ok', 'confirm', 'cancelled'].includes(outcome?.status)) playActivation(source);
        return outcome;
      };
      return typeof result?.then === 'function' ? result.then(finish) : finish(result);
    }

    function visible(record, source) {
      if (!available(record, source)) return false;
      const style = document.defaultView?.getComputedStyle(source);
      return style?.visibility !== 'hidden' && (source.getClientRects?.().length ?? 1) > 0;
    }

    function scrollRegions(root) {
      return Array.from(root.querySelectorAll('[data-menu-scroll-region]'));
    }

    function restoreRegions(root, positions = {}) {
      for (const region of scrollRegions(root)) {
        const key = region.dataset.menuScrollRegion;
        if (!Object.hasOwn(positions, key)) continue;
        const top = positions[key];
        region.scrollTop = top;
        // The HUD inset returns in a mutation observer after Back. Until then
        // the taller grid can clamp its last row. Retry only that stale offset.
        const applied = region.scrollTop;
        if (applied < top) queueMicrotask(() => {
          if (!root.hidden && !root.inert && host.contains(root) && root.contains(region) &&
              region.dataset.menuScrollRegion === key && region.scrollTop === applied) region.scrollTop = top;
        });
      }
    }

    function takeSnapshot(record) {
      if (!record?.root) return {};
      const active = document.activeElement;
      const control = [record.activating, launchingControl, active, record.lastLauncher].find(node => available(record, node));
      const row = control?.closest(rowSelector);
      const picker = record.root.querySelector('.menu-ui-picker');
      const binding = control && control === picker
        ? Array.from(record.root.querySelectorAll(actionSelector)).find(button =>
          button.dataset.menuSection === picker.value)
        : control;
      const focusId = binding?.dataset.menuAction
        ? [binding.dataset.menuAction, binding.dataset.menuTarget ?? ''] : undefined;
      return {
        node: control,
        focusId,
        scroll: record.root.querySelector(scrollSelector)?.scrollTop ?? 0,
        regions: Object.fromEntries(scrollRegions(record.root).map(region =>
          [region.dataset.menuScrollRegion, region.scrollTop])),
        draftKey: record.view?.draftKey,
        rowIndex: row ? Array.from(record.root.querySelectorAll(rowSelector)).indexOf(row) : -1
      };
    }

    function restore(record, snapshot = {}) {
      const root = record.root;
      if (!root) return;
      const { node, focusId, rowIndex, scroll, regions } = snapshot;
      const controls = Array.from(root.querySelectorAll(actionSelector));
      const matched = focusId && controls.find(control =>
        control.dataset.menuAction === focusId[0] && (control.dataset.menuTarget ?? '') === focusId[1]);
      const picker = root.querySelector('.menu-ui-picker');
      const matchingPicker = matched?.dataset.menuSection === picker?.value && visible(record, picker) ? picker : null;
      const rows = root.querySelectorAll(rowSelector);
      const row = rowIndex >= 0 ? rows[Math.min(rowIndex, rows.length - 1)] : null;
      const neighbor = row?.dataset.menuAction ? row : row?.querySelector(actionSelector);
      const destination = [node, matched, matchingPicker, neighbor].find(control => visible(record, control)) ??
        root.querySelector('h2');
      destination?.focus({ preventScroll: true });
      const content = root.querySelector(scrollSelector);
      if (content && scroll !== undefined) content.scrollTop = scroll;
      restoreRegions(root, regions);
    }

    function save(record, section) {
      const snapshot = takeSnapshot(record);
      record.sections.set(section, snapshot);
      return snapshot;
    }

    function presentationFields(snapshot) {
      const { focusId, scroll, draftKey, rowIndex, regions } = snapshot;
      return { focusId, scroll, draftKey, restoration: { rowIndex, regions } };
    }

    function capture(entry) {
      return presentationFields(save(mounted.get(entry.instanceId), entry.section));
    }

    function capturePresentation(entry) {
      const current = router.current();
      if (!entry || !current || ['instanceId', 'pageId', 'section', ...scopeKeys].some(key =>
        entry[key] !== current[key])) return undefined;
      const live = scope();
      const record = mounted.get(current.instanceId);
      if (!record?.root || !available(record, record.root) || scopeKeys.some(key => current[key] !== live[key]) ||
        contextFor(current) === null) return undefined;
      return structuredClone(presentationFields(takeSnapshot(record)));
    }

    function setActive(record, active) {
      if (!record?.root) return;
      record.root.hidden = !active;
      record.root.inert = !active;
      if (record.backdrop) record.backdrop.hidden = !active;
    }

    function dispatch(id, target, instanceId, section) {
      if (confirmation || executing || pending.has(instanceId)) return { status: 'busy' };
      if (router.invalidate()) return { status: 'stale' };
      const current = router.current();
      if (current?.instanceId !== instanceId || current.section !== section) return { status: 'stale' };
      const entry = { ...current, draftKey: mounted.get(instanceId)?.view?.draftKey ?? current.draftKey };
      const page = pageFor(entry);
      const declared = page.actions.find(action => action.id === id);
      if (!declared) return { status: 'unavailable' };
      if (declared.role === 'section') {
        if (!page.sections.some(item => item.id === target && item.actionId === id)) return { status: 'unavailable' };
        try {
          const result = owners.get(page.id)?.dispatchSection?.(target, entry);
          return result ?? transition('selectSection', target);
        } catch (error) {
          const failedSection = rejection(error);
          feedback(failedSection.reason);
          return failedSection;
        }
      }
      let view;
      try {
        const context = contextFor(entry);
        if (context === null) return { status: 'stale' };
        view = read(entry, context);
      } catch (error) {
        feedback(error.message);
        return { status: 'unavailable' };
      }
      const matchesAction = action => action.id === id && (action.targetId ?? null) === target;
      const bound = [...(view.actions ?? []), ...(view.dock?.actions ?? [])].find(matchesAction) ??
        view.rows?.flatMap(row => row.inlineActions ?? []).find(matchesAction);
      const row = view.rows?.find(item => item.id === target &&
        (item.actionId === id || item.detailsActionId === id));
      const selection = view.singleSelect?.actionId === id &&
        view.singleSelect.options.some(option => option.id === target && !option.disabled);
      if (!bound && !row && !selection) return { status: 'stale' };
      if (bound?.enabled === false || (row?.actionId === id && row.enabled === false)) {
        const reason = bound?.reason ?? row?.reason;
        feedback(reason);
        return { status: 'blocked', reason };
      }
      const issue = mounted.get(instanceId)?.workspace?.submissionIssue?.(id);
      if (issue) return { status: 'blocked', reason: issue };
      const owner = owners.get(entry.pageId);
      let result;
      executing = true;
      try {
        result = owner ? owner.dispatch(id, target, entry) : execute?.(declared, target, entry);
      } catch (error) {
        result = rejection(error);
      } finally {
        executing = false;
      }
      if (typeof result?.then !== 'function') return settle(entry, result);
      pending.add(instanceId);
      // The provider can expose its pending view immediately after dispatch.
      const completion = Promise.resolve(result).catch(rejection).then(outcome => {
        pending.delete(instanceId);
        return settle(entry, outcome);
      });
      if (isCurrent(entry) && !nativeCallerSuspended?.(entry)) transition('refresh');
      return completion;
    }

    function rejection(error) {
      return { status: 'rejected', reason: error?.message || 'This action could not be completed.' };
    }

    function isCurrent(entry) {
      const current = router.current();
      return current?.instanceId === entry.instanceId && current.section === entry.section;
    }

    function settle(entry, result) {
      // The native encounter can make an ancestor temporarily unavailable.
      // The host revalidates its saved caller when that encounter closes.
      if (!isCurrent(entry) || nativeCallerSuspended?.(entry) || router.invalidate()) return result;
      transition('refresh');
      if (!isCurrent(entry)) return result;
      if (result?.reason) feedback(result.reason);
      if (result?.nextFocusId && !confirmation) {
        const record = mounted.get(entry.instanceId);
        const focus = Array.from(record.root.querySelectorAll(actionSelector)).find(control =>
          available(record, control) && control.dataset.menuTarget === result.nextFocusId);
        focus?.focus({ preventScroll: true });
      }
      return result;
    }

    function describeDock(record, view) {
      const dock = record.root.querySelector('.menu-ui-dock');
      if (!dock) return;
      const existing = visibleCopy(view.summary, view.details, view.note, view.message, view.dock?.summary);
      const reasonLine = (view.dock?.actions ?? []).find(action => action.enabled === false && action.showReason !== false &&
        action.reason && !existing.includes(normalizedCopy(action.reason)))?.reason;
      for (const control of dock.querySelectorAll('button[aria-disabled="true"]')) {
        const reason = control.getAttribute('title');
        if (reason) control.setAttribute('aria-description', reason);
      }
      for (const control of dock.querySelectorAll('button[aria-description]:not([aria-disabled="true"])')) {
        control.removeAttribute('aria-description');
      }
      if (!record.dockReason && reasonLine) {
        record.dockReason = document.createElement('p');
        record.dockReason.className = 'menu-ui-dock-reason';
        record.dockReason.setAttribute('role', 'status');
        dock.append(record.dockReason);
      }
      if (record.dockReason) {
        record.dockReason.textContent = reasonLine ?? '';
        record.dockReason.hidden = !reasonLine;
      }
    }

    function show(entry, details, refreshing = false) {
      const record = mounted.get(entry.instanceId);
      const previous = details?.previous;
      if (previous && previous.section !== entry.section) {
        save(record, previous.section);
        if (record.confirmDiscard) {
          owners.get(previous.pageId)?.discard?.(previous, { reason: 'section', approved: true });
        }
        record.confirmDiscard = false;
      }
      const remembered = record.sections.get(entry.section);
      const restored = remembered && !refreshing ? { ...entry, draftKey: remembered.draftKey } : entry;
      try {
        const view = read(restored, contextFor(restored));
        // Keep the real suspended page visible but inert. A deeper page suspends both.
        record.backdrop = view.overCaller ? mounted.get(entry.callerInstanceId)?.root : null;
        if (record.backdrop) record.backdrop.hidden = false;
        record.controls.hasParent = entry.callerInstanceId != null && !record.backdrop;
        // Keep callbacks specific to the section that produced the controls.
        const { instanceId, section } = entry;
        record.controls.onActivate = (id, target, source) => {
          const previous = record.activating;
          if (available(record, source)) {
            record.activating = source;
            record.lastLauncher = source;
          }
          const audible = available(record, source) && audibleControl(source);
          try {
            return activationSound(audible ? source : null, dispatch(id, target, instanceId, section));
          } finally {
            record.activating = previous;
          }
        };
        // Preserve compatibility with minimal renderers that do not pass a launcher.
        record.controls.onAction = record.controls.onActivate;
        if (record.root) {
          const positions = refreshing ? takeSnapshot(record).regions : undefined;
          components.update(record.root, view);
          if (positions) restoreRegions(record.root, positions);
        } else {
          record.root = components.render(document, pageFor(entry), view, record.controls);
          if (!host.contains(record.root)) host.append(record.root);
        }
        describeDock(record, view);
        const workspace = view.workspace;
        record.workspace = record.workspace?.id === workspace?.id ? record.workspace : workspace;
        record.view = view;
        if (!refreshing) restore(record, remembered ?? {
          focusId: entry.focusId,
          scroll: entry.scroll ?? 0,
          rowIndex: entry.restoration?.rowIndex,
          regions: entry.restoration?.regions
        });
      } catch (error) {
        // A failed provider/renderer must never leave its controls actionable.
        failed.add(entry.instanceId);
        setActive(record, false);
        feedback(error.message);
      }
    }

    function guard(entry, request) {
      const record = mounted.get(entry.instanceId);
      record.confirmDiscard = false;
      if (pending.has(entry.instanceId)) return { status: 'blocked', reason: 'A command is still pending.' };
      const results = [
        () => pageFor(entry).exitPolicy.guard?.(entry, request),
        () => mounted.get(entry.instanceId)?.workspace?.requestExit?.(request)
      ];
      const confirmations = [];
      for (const evaluate of results) {
        const decision = evaluate();
        if (decision == null || decision.status === 'allow') continue;
        if (decision.status !== 'confirm' || !decision.reason || decision.key == null) {
          return { status: 'blocked', reason: decision.reason };
        }
        confirmations.push(decision);
      }
      if (!confirmations.length) return { status: 'allow' };
      record.confirmDiscard = true;
      return {
        status: 'confirm',
        key: JSON.stringify(confirmations.map(({ key }) => key)),
        reason: confirmations.map(({ reason }) => reason).join('\n')
      };
    }

    function showConfirmation({ token, reason }) {
      const active = router.current();
      const record = mounted.get(active.instanceId);
      const snapshot = takeSnapshot(record);
      const box = document.createElement('section');
      box.className = 'menu-ui-confirmation';
      box.setAttribute('role', 'alertdialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', reason);
      const copy = document.createElement('p');
      copy.textContent = reason;
      box.append(copy);
      for (const [label, decision] of [['Cancel', 'cancel'], ['Leave', 'confirm']]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'menu-ui-button' + (decision === 'confirm' ? ' menu-ui-primary' : '');
        button.textContent = label;
        button.addEventListener('click', () => {
          const audible = confirmation?.token === token && audibleControl(button);
          activationSound(audible ? button : null, transition('resolveExit', token, decision));
        });
        box.append(button);
      }
      confirmation = { token, box, record, snapshot };
      record.root.inert = true;
      host.append(box);
      box.querySelector('button').focus();
    }

    function endConfirmation(token) {
      if (confirmation?.token !== token) return;
      const { box, record, snapshot } = confirmation;
      confirmation = undefined;
      box.remove();
      record.root.inert = false;
      restore(record, snapshot);
    }

    // The browser bridge supplies normalized events and applies the returned
    // consumption decision before a native control callback or legacy handler.
    const inputAdapters = { ...input, modal: (event, context) => {
      if (!confirmation) return input.modal?.(event, context);
      if (event.action === 'dismiss' && !event.isComposing) return false;
      return { preserveDefault: confirmation.box.contains(event.target) && event.nativeDefault === true };
    } };
    router = navigation.create({
      scope,
      validate: entry => !failed.has(entry.instanceId) && contextFor(entry) !== null,
      capture,
      captureScene() {
        const source = launchingControl ?? document.activeElement;
        sceneControl = source && !host.contains(source) ? source : undefined;
        const scene = captureScene?.(sceneControl);
        suspendLegacy?.(scene);
        return scene;
      },
      restoreScene(saved, options) {
        const source = sceneControl;
        sceneControl = undefined;
        restoreScene?.(saved, options);
        const focused = document.activeElement;
        const needsFocus = !focused || focused === document.body || focused.isConnected === false ||
          host.contains(focused);
        if (options?.restoreFocus && needsFocus && source && source.isConnected !== false &&
          !source.closest?.('[hidden], [inert]')) source.focus?.({ preventScroll: true });
      },
      feedback,
      enter(entry) {
        mounted.set(entry.instanceId, {
          sections: new Map(),
          controls: {
            renderArt,
            inventory,
            attachRoot: root => host.append(root),
            onBack: source => navigateFromControl(entry, source, 'back'),
            onClose: source => navigateFromControl(entry, source, 'close')
          }
        });
      },
      show,
      refresh: entry => show(entry, undefined, true),
      suspend(entry) {
        const record = mounted.get(entry.instanceId);
        record.workspace?.suspend?.();
        setActive(record, false);
      },
      resume(entry) {
        const record = mounted.get(entry.instanceId);
        setActive(record, true);
        record.workspace?.resume?.();
        show(entry);
      },
      dispose(entry, reason) {
        const record = mounted.get(entry.instanceId);
        mounted.delete(entry.instanceId);
        pending.delete(entry.instanceId);
        try {
          owners.get(entry.pageId)?.discard?.(entry, {
            reason, approved: reason !== 'invalidate' && Boolean(record?.confirmDiscard)
          });
        } finally {
          if (record?.root) components.dispose(record.root);
        }
      },
      requestExit: guard,
      showConfirmation,
      endConfirmation,
      input: inputAdapters
    });

    function navigateFromControl(entry, source, method) {
      if (router.current()?.instanceId !== entry.instanceId) return;
      const record = mounted.get(entry.instanceId);
      if (method === 'close' && entry.callerInstanceId && record?.view?.returnOnClose) method = 'back';
      const audible = available(record, source) && audibleControl(source);
      return activationSound(audible ? source : null, transition(method));
    }

    function transition(method, ...args) {
      const result = router[method](...args);
      if (failed.size) {
        let count;
        do {
          count = failed.size;
          router.invalidate();
        } while (failed.size > count);
        failed.clear();
        return { status: 'stale' };
      }
      return result;
    }

    return {
      withLauncher(source, operation) {
        const previous = launchingControl;
        launchingControl = source ?? previous;
        try {
          return operation();
        } finally {
          launchingControl = previous;
        }
      },
      open: entry => transition('open', entryWithSection(entry)),
      push: entry => transition('push', entryWithSection(entry)),
      selectSection: section => transition('selectSection', section),
      refresh: () => transition('refresh'),
      back: () => transition('back'),
      close: () => transition('close'),
      dismiss: () => transition('dismiss'),
      resolveExit: (token, decision) => transition('resolveExit', token, decision),
      dispatchInput: event => transition('dispatchInput', event),
      invalidate: reason => transition('invalidate', reason),
      capturePresentation,
      current: () => router.current()
    };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuShell;
