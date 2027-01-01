const MenuInput = (() => {
  const examRadioSelector = 'input.menu-ui-single-select-radio[type="radio"]';
  const editorSelector = 'textarea, input, select, [contenteditable]:not([contenteditable="false"])';
  const controlSelector = 'button, a[href], input, select, textarea, label, [role="button"]';
  const practiceSelector = 'button#practice-exit, button#practice-activities, button#practice-reset';
  const dismissKeys = new Set(['Escape', 'BrowserBack', 'GoBack']);
  const activateKeys = new Set(['Enter', ' ']);
  const mounted = new WeakSet();
  const replayedTouches = new WeakSet();
  const pointerTypes = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'lostpointercapture'];
  const compatibilityTypes = ['mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'touchcancel'];
  const nativeTypes = ['keydown', 'keyup', 'click', 'change', 'wheel', 'compositionstart', 'compositionend',
    ...pointerTypes, ...compatibilityTypes];

  function attach({document, host, shell, activity = () => null, placement = () => null, practiceControl = () => null}) {
    const {nativeTouchControl} = arguments[0];
    if (mounted.has(host)) throw new Error('Menu input is already attached');
    mounted.add(host);
    const window = document.defaultView;
    const pointers = new Map();
    const keys = new Map();
    const accepted = new WeakSet();
    const listeners = [];
    let composing = false;
    let lastReleased;
    let disposed = false;
    let externalSurface;
    let replayButton;
    const tapTimers = new Set();

    function stopAtBoundary(event) {
      if (accepted.has(event)) event.stopPropagation();
    }

    function fence(surface) {
      if (externalSurface === surface) return;
      if (externalSurface) {
        for (const type of nativeTypes) externalSurface.removeEventListener(type, stopAtBoundary);
      }
      externalSurface = surface;
      if (externalSurface) {
        for (const type of nativeTypes) externalSurface.addEventListener(type, stopAtBoundary);
      }
    }

    function accept(event, ctx) {
      if (ctx?.surface && !ctx.area) fence(ctx.surface);
      accepted.add(event);
    }

    function listen(target, type, handler, capture = true) {
      target.addEventListener(type, handler, {capture, passive: false});
      listeners.push(() => target.removeEventListener(type, handler, capture));
    }

    function block(event) {
      if (event.cancelable) event.preventDefault();
      event.stopImmediatePropagation();
    }

    function practiceSurface(target) {
      const button = target?.closest?.(practiceSelector);
      if (!button || practiceControl(button) !== button) return null;
      const bar = button.closest('#practice-bar');
      return bar ? {surface:button, identity:bar, input:'native'} : null;
    }

    function context(target) {
      const entry = shell.current(target);
      if (!entry) return null;
      const dialog = host.querySelector('.menu-ui-confirmation');
      const hidden = target?.closest?.('[hidden], [inert]');
      const area = dialog ? (dialog.contains(target) ? dialog : null)
        : (!hidden && host.contains(target) ? host : null);
      const practice = !dialog && !hidden && !area ? practiceSurface(target) : null;
      // The route owner supplies the current surface and a live session identity.
      const workspace = !dialog && !hidden
        ? practice ?? activity(entry) ?? (entry.pageId === 'estate.placement' ? placement(entry) : null)
        : null;
      const surface = workspace?.identity != null && workspace.surface?.contains(target) ? workspace.surface : null;
      const mode = !surface ? undefined : workspace.input === 'native' ? 'native' : 'pointer';
      return {entry, area, dialog, surface, mode, identity: surface ? workspace.identity : undefined,
        practiceButton: practice?.surface};
    }

    function sameContext(start, end) {
      return start?.entry.instanceId === end?.entry.instanceId &&
        start?.entry.section === end?.entry.section &&
        start?.entry.inputRevision === end?.entry.inputRevision &&
        start?.mode === end?.mode &&
        start?.dialog === end?.dialog && start?.area === end?.area &&
        start?.surface === end?.surface && start?.identity === end?.identity &&
        start?.practiceButton === end?.practiceButton;
    }

    const actionable = target => target?.closest?.(controlSelector);

    function contextForTarget(target) {
      const ctx = context(target);
      if (!ctx || ctx.area || ctx.dialog || ctx.surface || target?.closest?.('[hidden], [inert]')) return ctx;
      const workspace = activity(ctx.entry, target);
      const button = target?.closest?.('button');
      if (!button || workspace?.surface !== button || workspace.identity !== button ||
          workspace.input !== 'native') return ctx;
      return { ...ctx, surface: button, identity: button, mode: 'native', hudButton: button };
    }

    function rowGroupSummary(target) {
      const summary = target?.closest?.('summary.menu-ui-group-heading');
      const disclosure = summary?.parentElement;
      if (!disclosure?.matches('details.menu-ui-row-disclosure') || disclosure.firstElementChild !== summary) return null;
      const page = summary.closest('[data-menu-page]');
      return ['character', 'journal', 'journal.active', 'journal.tasks'].includes(page?.dataset.menuPage) ? summary : null;
    }

    function sqlDisclosureOwner(summary) {
      const disclosure = summary?.parentElement;
      if (!disclosure || disclosure.firstElementChild !== summary || !summary.closest('.menu-ui-workspace')) return null;
      // These settled reviews own their text directly, without a live SQL editor.
      const pageId = summary.closest('[data-menu-page]')?.dataset.menuPage;
      if ((pageId === 'ledger.lessons.reader' || pageId === 'ledger.reference') &&
          disclosure.matches('details.lesson') && disclosure.closest('.lesson-demo')) return disclosure;
      if (pageId === 'ledger.circle' && disclosure.closest('.sql-study')) return disclosure.closest('[data-registered-activity="mastery"]');
      if (disclosure.closest('.combat-query-reference')) return disclosure.closest('.sql-workbench');
      if (pageId === 'loot' && disclosure.matches('details.loot-sql-review')) return disclosure;
      if (['games.poker','fishing.pending','fishing.practice.query'].includes(pageId) &&
          disclosure.matches('.post-action-sql > details.sql-explain')) return disclosure;
      if (pageId === 'combat.details' &&
          (disclosure.matches('details.sql-worked') || disclosure.matches('details.sql-explain'))) return disclosure;
      if ((pageId === 'combat.details' || pageId === 'loot') && disclosure.matches('details.query-disclosure')) {
        return disclosure;
      }
      if (disclosure.matches('details.query-instructions')) return disclosure.closest('.battle-workspace');
      if (disclosure.matches('details.combat-query-instructions')) {
        const workbench = disclosure.nextElementSibling;
        if (workbench?.matches('.sql-workbench')) return workbench;
      }
      return null;
    }

    function disclosureSummary(target) {
      const summary = target?.closest?.('summary');
      return rowGroupSummary(target) ?? (sqlDisclosureOwner(summary) ? summary : null);
    }

    function disclosureOwner(summary) {
      return rowGroupSummary(summary) === summary && summary ? summary.parentElement : sqlDisclosureOwner(summary);
    }

    const heldControl = target => actionable(target) ?? disclosureSummary(target);
    const control = target => heldControl(target) ?? target;
    function containsPoint(control, point) {
      const rect = control.getBoundingClientRect();
      return point.clientX >= rect.left && point.clientX < rect.right &&
        point.clientY >= rect.top && point.clientY < rect.bottom;
    }
    const binding = node => node && disclosureSummary(node) === node
      ? JSON.stringify([node.textContent, node.parentElement.open])
      : node?.matches?.(examRadioSelector) ? JSON.stringify([node.name, node.value])
        : [node?.dataset?.menuAction, node?.dataset?.menuTarget, node?.dataset?.sessionChoice].join(' ');
    const matches = (gesture, target) => gesture.target === control(target) &&
      (!gesture.disclosure || gesture.disclosure === gesture.target.parentElement &&
        gesture.disclosureOwner === disclosureOwner(gesture.target)) &&
      gesture.binding === binding(gesture.target);

    const nativeArea = ctx => ctx?.mode ? ctx.mode === 'native' : Boolean(ctx?.area);
    const permitsPointer = ctx => Boolean(ctx?.area || ctx?.surface);

    function route(event, ctx, type, fields = {}) {
      const nativeDefault = nativeArea(ctx) || Boolean(ctx?.surface && type.startsWith('pointer'));
      return shell.dispatchInput({
        type, target: event.target, nativeDefault,
        editor: Boolean(event.target?.closest?.(editorSelector)),
        isComposing: composing || event.isComposing || event.keyCode === 229,
        ...fields
      });
    }

    function allow(event, ctx, outcome, surfaceOnly = false) {
      const allowed = nativeArea(ctx) || (surfaceOnly && permitsPointer(ctx));
      const admitted = outcome?.preserveDefault || (surfaceOnly && ctx?.mode === 'pointer' &&
        ['page', 'activity'].includes(outcome?.owner));
      if (!allowed || !admitted) return block(event);
      accept(event, ctx);
    }

    function keyboard(event) {
      // A field satchel is live. Movement keys still belong to the scene
      // even after a keyboard user has focused an item inside the bag.
      if (shell.fieldMovement?.(event)) return;
      const ctx = contextForTarget(event.target);
      const code = event.code || event.key;
      const held = keys.get(code);
      if (event.type === 'keyup') {
        keys.delete(code);
        if (!ctx && !held) return;
        const outcome = route(event, ctx, 'keyup', {code});
        if (held && (!held.native || !sameContext(held.ctx, ctx))) return block(event);
        if (outcome?.consumed || !nativeArea(ctx)) return block(event);
        accept(event, ctx);
        return;
      }
      if (!ctx && !held) return;
      const composingKey = composing || event.isComposing || event.keyCode === 229;
      const action = composingKey ? undefined : dismissKeys.has(event.key) ? 'dismiss'
        : activateKeys.has(event.key) && !event.target?.closest?.(editorSelector) ? 'activate' : undefined;
      if (held && !composingKey) return block(event);
      const outcome = route(event, ctx, 'keydown', {code, action, repeat: event.repeat});
      if (action) keys.set(code, {ctx, native: Boolean(nativeArea(ctx) && outcome?.preserveDefault)});
      allow(event, ctx, outcome);
    }

    function touchButton(ctx, button) {
      // A touch may finish without a native click, especially on WebKit.
      // Only the live modal's own buttons may replay while the page is inert.
      if (ctx?.dialog) return ctx.area === ctx.dialog && button?.parentElement === ctx.dialog &&
        button.matches('button.menu-ui-button');
      return Boolean(button && (ctx?.practiceButton === button ||
        (ctx?.area && ctx.mode !== 'pointer' && button.matches?.('button[data-menu-action], .menu-session-class-buttons button[data-session-choice]'))));
    }

    function focusTouchLauncher(gesture, ctx) {
      const target = gesture?.target;
      if (!gesture?.touchContact || !(touchButton(ctx, target) || ctx?.hudButton === target) || target.disabled ||
        target.getAttribute('aria-disabled') === 'true') return;
      target.focus({preventScroll: true});
    }

    function activityTouchControl(ctx, button) {
      if (!ctx?.area || ctx.dialog) return false;
      if (nativeTouchControl) return nativeTouchControl(ctx.entry, button);
      const workspace = activity(ctx.entry);
      return workspace?.input === 'native' && workspace.surface?.contains(button) &&
        workspace.replayTouchControl?.(ctx.entry, button);
    }

    function disclosureTouchControl(ctx, summary) {
      if (!ctx?.area || ctx.dialog || ctx.mode === 'pointer' || !summary?.isConnected ||
          disclosureSummary(summary) !== summary || !summary.getClientRects().length ||
          summary.closest('[hidden], [inert], [aria-disabled="true"]')) return false;
      const page = summary.closest('[data-menu-page]');
      if (page?.parentElement !== host || page.dataset.menuPage !== ctx.entry.pageId) return false;
      if (rowGroupSummary(summary) === summary) return true;
      const owner = sqlDisclosureOwner(summary);
      if (!owner?.isConnected || owner.closest('[hidden], [inert]') || !page.contains(owner)) return false;
      if (owner === summary.parentElement || summary.parentElement.matches('details.query-instructions')) return true;
      const workspace = activity(ctx.entry);
      return workspace?.input === 'native' && (workspace.surface === owner ||
        (workspace.identity === owner && workspace.surface?.contains(owner))) && workspace.identity != null;
    }

    function examTouchControl(ctx, radio) {
      if (ctx?.entry.pageId !== 'ledger.exams.practice' || !ctx.area || ctx.dialog ||
          !radio?.matches?.(examRadioSelector) || !radio.isConnected || radio.disabled ||
          radio.closest('[hidden], [inert]')) return false;
      const page = radio.closest('[data-menu-page]');
      return page?.parentElement === host && page.dataset.menuPage === ctx.entry.pageId;
    }

    function panelTouchControl(ctx, button) {
      const selector=ctx?.entry?.pageId==='character.detail'?'.rank-guide .rank-step > button':
        ctx?.entry?.pageId==='bag.guide.entry'?'.field-study[data-book="birds"] figure > button':
        ctx?.entry?.pageId==='bag.capacity'?'.carry-panel button':null;
      if (!selector || !ctx.area || ctx.dialog ||
          !button?.matches?.(selector) || !button.isConnected ||
          button.closest('[hidden], [inert]')) return false;
      const page = button.closest('[data-menu-page]');
      return page?.parentElement === host && page.dataset.menuPage === ctx.entry.pageId;
    }

    function canReplayTouch(ctx, button) {
      // The transparent space around a loose item closes just that preview.
      // WebKit can omit the click on this non-button just as it can on Leave.
      if (button === host && ctx?.area === host && ctx.entry.pageId === 'loot' && !ctx.dialog)
        return !!host.querySelector('[data-menu-page="loot"]:not([hidden],[inert]) .ground-preview');
      return touchButton(ctx, button) || ctx?.hudButton === button ||
        disclosureTouchControl(ctx, button) || activityTouchControl(ctx, button) || examTouchControl(ctx, button) || panelTouchControl(ctx, button);
    }

    function finishTouch(id, gesture) {
      // Some touch sequences end with pointerup but never emit a click. Defer
      // until native activation has had a chance to consume the gesture.
      const button = gesture.target;
      if (!canReplayTouch(gesture.ctx, button)) return;
      const timer = window.setTimeout(() => {
        tapTimers.delete(timer);
        const ctx = contextForTarget(button);
        if (pointers.get(id) !== gesture || !gesture.clickable || !canReplayTouch(ctx, button) ||
          !sameContext(gesture.ctx, ctx) || !matches(gesture, button) || button.disabled ||
          button.getAttribute('aria-disabled') === 'true') return;
        gesture.clickable = false;
        const outcome = route({target: button}, ctx, 'activate', {source: 'pointer', pointerId: id});
        if (!outcome?.preserveDefault) return;
        gesture.replayedNative = disclosureTouchControl(ctx, button) || activityTouchControl(ctx, button) || examTouchControl(ctx, button) || panelTouchControl(ctx, button);
        focusTouchLauncher(gesture, ctx);
        replayButton = button;
        try {
          button.click();
        } finally {
          replayButton = undefined;
        }
      }, 0);
      tapTimers.add(timer);
    }

    function pointer(event, type, id, point = event) {
      const ctx = contextForTarget(event.target);
      const gesture = pointers.get(id);
      if (type === 'pointerdown') {
        for (const [previous, state] of pointers) if (state.released) pointers.delete(previous);
        lastReleased = undefined;
        pointers.delete(id);
        if (!ctx) return;
        const boundedControl = nativeArea(ctx) ? heldControl(event.target) : null;
        const target = boundedControl ?? control(event.target);
        const outside = boundedControl && !containsPoint(boundedControl, point);
        const outcome = outside ? undefined : route(event, ctx, type, {pointerId: id});
        const native = Boolean((ctx.area || ctx.surface) &&
          (outcome?.preserveDefault || (ctx.surface && ['page', 'activity'].includes(outcome?.owner))));
        pointers.set(id, {
          ctx, native, target, binding: binding(target), boundedControl, outside, startedOutside: outside,
          // A stationary header button is separate from the draggable inventory.
          // Accept finger drift inside Close or Back, but never a swipe out and back in.
          itemExit: event.pointerType === 'touch' && ['bag.item','bag.kit'].includes(ctx.entry?.pageId) &&
            !ctx.dialog && target?.matches?.('button.menu-ui-chrome:is([data-menu-action="back"],[data-menu-action="close"])') &&
            containsPoint(target, point),
          disclosure: disclosureSummary(target)?.parentElement, disclosureOwner: disclosureOwner(target),
          x: point.clientX, y: point.clientY, touch: point !== event,
          touchContact: event.pointerType === 'touch' || point !== event, dragged: event.isPrimary === false
        });
        if (outside) return block(event);
        allow(event, ctx, outcome, true);
        return;
      }

      if (type === 'pointermove') {
        if (gesture?.itemExit) {
          if (!containsPoint(gesture.target, point)) gesture.dragged = true;
        } else if (gesture && Math.hypot(point.clientX - gesture.x, point.clientY - gesture.y) > 10) {
          gesture.dragged = true;
        }
        if (!ctx && (!gesture || gesture.released)) return;
        if (gesture && !sameContext(gesture.ctx, ctx)) return block(event);
        if (gesture?.outside) {
          if (nativeArea(ctx)) return accept(event, ctx);
          return block(event);
        }
        const outcome = route(event, ctx, type, {pointerId: id});
        allow(event, ctx, outcome, true);
        return;
      }

      if (!ctx && !gesture) return;
      if (type === 'lostpointercapture' && gesture?.released) return;
      const hit = type === 'pointerup'
        ? document.elementFromPoint(point.clientX, point.clientY) : null;
      if (type === 'pointerup' && gesture?.boundedControl &&
        !containsPoint(gesture.boundedControl, point)) gesture.outside = true;
      const sameTarget = Boolean(gesture && !gesture.outside && !gesture.dragged &&
        (gesture.itemExit ? containsPoint(gesture.target, point) :
          Math.hypot(point.clientX - gesture.x, point.clientY - gesture.y) <= 10) &&
        matches(gesture, hit) && sameContext(gesture.ctx, contextForTarget(hit)));
      const outcome = !gesture?.startedOutside
        ? route(event, ctx, type, {pointerId: id, sameTarget}) : undefined;
      if (gesture) {
        gesture.released = true;
        gesture.releaseTime = event.timeStamp;
        gesture.clickable = type === 'pointerup' && sameTarget;
        lastReleased = id;
      }
      // Let a captured shortcut finish on the bar. It must never fire the row's tap action.
      if (gesture && event.target?.dataset?.shortcutDrag===String(id) && type==='pointerup') {
        gesture.clickable=false;
        if (event.cancelable) event.preventDefault();
        return;
      }
      if (!gesture?.native || !sameContext(gesture.ctx, ctx) || (outcome?.consumed && !outcome.owner)) {
        return block(event);
      }
      accept(event, ctx);
      if (type === 'pointerup' && event.pointerType === 'touch' && gesture.clickable) finishTouch(id, gesture);
    }

    function settingsCompatibilityTouch(event, ctx) {
      const checkbox = event.target;
      if (!event.isTrusted || event.pointerType !== 'mouse' || ctx?.area !== host || ctx.dialog ||
          ctx.entry.pageId !== 'settings' || !checkbox.isConnected || checkbox.disabled ||
          !checkbox.matches?.('input[type="checkbox"]:is([data-session-field="mu"],[data-session-field="fx"],[data-session-field="passageGuides"])') ||
          checkbox.closest('[aria-disabled="true"]')) return false;
      const page = checkbox.closest('[data-menu-page]');
      const released = pointers.get(lastReleased);
      const elapsed = event.timeStamp - released?.releaseTime;
      return page?.parentElement === host && page.dataset.menuPage === 'settings' &&
        released?.touchContact && released.clickable && matches(released, checkbox) &&
        sameContext(released.ctx, ctx) && elapsed >= 0 && elapsed <= 750 && containsPoint(checkbox, event) &&
        Math.hypot(event.clientX - released.x, event.clientY - released.y) <= 10;
    }

    function click(event) {
      if (event.target === replayButton && !event.isTrusted) {
        replayedTouches.add(event);
        accepted.add(event);
        return;
      }
      const ctx = contextForTarget(event.target);
      const pointerClick = Boolean(event.pointerType || event.detail > 0 || event.sourceCapabilities?.firesTouchEvents);
      let id = event.pointerType && event.pointerId >= 0 ? event.pointerId : lastReleased;
      // WebKit can report a touch's trusted click with a different mouse pointer ID.
      if (pointerClick && !pointers.has(id) && settingsCompatibilityTouch(event, ctx)) id = lastReleased;
      const gesture = pointerClick && pointers.get(id);
      if (!ctx && !gesture) return;
      if (pointerClick) {
        if (gesture) gesture.touch = false;
        if (!gesture?.clickable || !matches(gesture, event.target) ||
          !sameContext(gesture.ctx, ctx)) return block(event);
        gesture.clickable = false;
      }
      const outcome = route(event, ctx, 'activate', {
        source: pointerClick ? 'pointer' : 'keyboard', pointerId: id
      });
      if (ctx?.mode === 'pointer') return block(event);
      if (outcome?.preserveDefault) focusTouchLauncher(gesture, ctx);
      allow(event, ctx, outcome);
    }

    function nativeEvent(event) {
      const ctx = contextForTarget(event.target);
      if (!ctx) return;
      const outcome = route(event, ctx, event.type);
      allow(event, ctx, outcome);
    }

    function reset() {
      for (const timer of tapTimers) window.clearTimeout(timer);
      tapTimers.clear();
      for (const gesture of pointers.values()) gesture.clickable = false;
      keys.clear();
      composing = false;
      fence(undefined);
      shell.dispatchInput({type: 'reset'});
    }

    const captureRoot = window ?? document;
    listen(captureRoot, 'keydown', keyboard);
    listen(captureRoot, 'keyup', keyboard);
    listen(captureRoot, 'click', click);
    for (const type of ['change', 'wheel', 'compositionstart', 'compositionend']) {
      listen(captureRoot, type, event => {
        if (type === 'compositionstart') composing = Boolean(contextForTarget(event.target)?.area);
        if (type === 'compositionend') composing = false;
        nativeEvent(event);
      });
    }
    if (window?.PointerEvent) {
      for (const type of pointerTypes) {
        listen(captureRoot, type, event => pointer(event, type, event.pointerId));
      }
      for (const type of compatibilityTypes) {
        listen(captureRoot, type, event => {
          const ctx = contextForTarget(event.target);
          if (event.type === 'mousedown') {
            const released = pointers.get(lastReleased);
            if (released?.replayedNative && matches(released, event.target)) return block(event);
            // A late compatibility press can steal restored focus after the touch opened or closed a page.
            if (released?.touchContact && !released.clickable &&
              !sameContext(released.ctx, ctx)) return block(event);
            const target = nativeArea(ctx) && heldControl(event.target);
            if (target && (!containsPoint(target, event) ||
              (released?.outside && matches(released, target)))) return block(event);
          }
          if (!ctx) return;
          event.stopImmediatePropagation();
        });
      }
    } else {
      for (const [suffix, type] of [['start', 'pointerdown'], ['move', 'pointermove'],
        ['end', 'pointerup'], ['cancel', 'pointercancel']]) {
        listen(captureRoot, 'touch' + suffix, event => {
          for (const touch of event.changedTouches) pointer(event, type, touch.identifier, touch);
        });
      }
      for (const [suffix, type] of [['down', 'pointerdown'], ['move', 'pointermove'], ['up', 'pointerup']]) {
        listen(captureRoot, 'mouse' + suffix, event => {
          const lastTouch = pointers.get(lastReleased);
          const recentTouch = lastTouch?.touch &&
            (event.timeStamp ?? 0) - (lastTouch.releaseTime ?? 0) < 750 &&
            Math.hypot(event.clientX - lastTouch.x, event.clientY - lastTouch.y) <= 10;
          if (event.sourceCapabilities?.firesTouchEvents ?? recentTouch) {
            if (contextForTarget(event.target)?.area) accepted.add(event);
            return;
          }
          pointer(event, type, 'mouse');
        });
      }

    }
    for (const type of nativeTypes) listen(host, type, stopAtBoundary, false);
    if (window) listen(window, 'blur', reset, false);
    listen(document, 'visibilitychange', () => {
      if (document.hidden) reset();
    }, false);

    return () => {
      if (disposed) return;
      disposed = true;
      for (const remove of listeners) remove();
      reset();
      pointers.clear();
      mounted.delete(host);
    };
  }

  return {attach, isTouchReplay: event => replayedTouches.has(event)};
})();

if (typeof module !== 'undefined') module.exports = MenuInput;
