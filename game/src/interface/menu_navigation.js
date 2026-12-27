const MenuNavigation = (() => {
  const scopeKeys = ['actorId', 'worldId', 'sessionId'];
  const copy = value => structuredClone(value);

  // Adapters are synchronous. Frame state contains cloneable data only.
  // Resume restores focus and scroll, including the fallback for a missing row.
  // A confirmation key identifies the protected state, so changed drafts or
  // quotes require a fresh decision even when the message stays the same.
  function create(adapters) {
    let frames = [];
    let scene;
    let pending;
    let nextId = 0;
    let revision = 0;
    let locked = false;
    const pointers = new Map();
    const keys = new Set();
    const active = () => frames.at(-1);
    const result = (status, details) => ({status, ...details});
    // A frame can resume with the same instance and section after a child or
    // confirmation. The revision lets native gestures detect that interruption.
    const current = () => active() ? copy({...active(), inputRevision: revision}) : undefined;
    const notify = (name, frame, details) => adapters[name]?.(copy(frame), details);
    const scope = () => adapters.scope();
    const sameScope = (entry, live) => scopeKeys.every(key => entry[key] === live[key]);

    function run(operation) {
      if (locked) return result('busy');
      locked = true;
      try {
        return operation();
      } finally {
        locked = false;
      }
    }

    function makeFrame(entry, caller) {
      const live = scope();
      return copy({...live, ...entry, callerId: caller?.pageId ?? entry.callerId,
        callerInstanceId: caller?.instanceId, instanceId: ++nextId});
    }

    function valid(frame, live = scope()) {
      return Boolean(frame?.pageId && sameScope(frame, live)
        && (adapters.validate?.(copy(frame), copy(live)) ?? true));
    }

    function capture(frame) {
      const view = adapters.capture?.(copy(frame));
      if (!view) return;
      for (const key of ['focusId', 'scroll', 'draftKey', 'restoration']) {
        if (Object.hasOwn(view, key)) frame[key] = copy(view[key]);
      }
    }

    function enter(frame) {
      revision++;
      frames.push(frame);
      notify('enter', frame);
      notify('show', frame);
    }

    function removeFrom(index, reason) {
      if (frames.length > index) revision++;
      while (frames.length > index) {
        const frame = frames.pop();
        notify('exit', frame, reason);
        notify('dispose', frame, reason);
      }
    }

    function restoreScene(reason, restoreFocus = true) {
      const previous = scene;
      scene = undefined;
      adapters.restoreScene?.(copy(previous), {reason, restoreFocus});
    }

    function clearPending() {
      if (!pending) return;
      const {token} = pending;
      pending = undefined;
      revision++;
      adapters.endConfirmation?.(token);
    }

    function invalidateInternal(reason) {
      if (!active()) return false;
      const live = scope();
      const changedScope = !sameScope(frames[0], live);
      const firstInvalid = changedScope ? 0 : frames.findIndex(frame => !valid(frame, live));
      if (firstInvalid < 0) return false;
      clearPending();
      removeFrom(firstInvalid, 'invalidate');
      if (active()) notify('resume', active());
      else restoreScene('invalidate', !changedScope);
      adapters.feedback?.(reason ?? (changedScope
        ? 'The active character or world changed.'
        : 'This menu is no longer available.'));
      return true;
    }

    function checkExit(request) {
      let confirmation;
      for (const frame of request.affected) {
        const decision = adapters.requestExit?.(copy(frame), copy(request.context));
        if (!decision || decision.status === 'allow') continue;
        const {status, reason, key} = decision;
        if (status !== 'confirm' || !reason) {
          adapters.feedback?.(reason ?? 'This menu cannot be left right now.');
          return result('blocked', {reason});
        }
        if (request.approved.some(approval => approval.frame === frame &&
          Object.is(approval.key, key) && approval.reason === reason)) continue;
        confirmation ??= {frame, key, reason};
      }
      if (invalidateInternal() || (request.target && !valid(request.target))) {
        return result('stale');
      }
      if (confirmation) {
        const {frame, reason} = confirmation;
        const token = ++nextId;
        pending = {request, token, ...confirmation};
        revision++;
        adapters.showConfirmation?.({token, reason, frame: copy(frame)});
        return result('confirm', {token, reason});
      }
      request.apply();
      return result('ok');
    }

    function navigate(operation, prepare) {
      return run(() => {
        if (invalidateInternal()) return result('stale');
        if (pending) return result('pending');
        return prepare((affected, apply, target) => {
          if (affected[0] && affected[0] === active()) capture(active());
          return checkExit({
            affected, apply, target, approved: [],
            context: {operation, destination: target ? copy(target) : undefined}
          });
        });
      });
    }

    function open(entry) {
      return navigate('open', request => {
        const frame = makeFrame(entry);
        if (!valid(frame)) return result('stale');
        return request([...frames].reverse(), () => {
          if (active()) removeFrom(0, 'replace');
          else scene = copy(adapters.captureScene?.());
          enter(frame);
        }, frame);
      });
    }

    function push(entry) {
      return navigate('push', () => {
        const parent = active();
        if (!parent) return result('unavailable');
        const frame = makeFrame(entry, parent);
        if (!valid(frame)) return result('stale');
        capture(parent);
        notify('suspend', parent);
        enter(frame);
        return result('ok');
      });
    }

    function selectSection(section) {
      return navigate('section', request => {
        const frame = active();
        if (!frame || frame.section === section) return result('unavailable');
        const nextSection = {section, focusId: undefined, scroll: undefined,
          draftKey: undefined, restoration: undefined};
        const destination = {...frame, ...nextSection};
        if (!valid(destination)) return result('stale');
        return request([frame], () => {
          revision++;
          const previous = copy(frame);
          Object.assign(frame, nextSection);
          notify('show', frame, {previous});
        }, destination);
      });
    }

    function leave(all) {
      const operation = all ? 'close' : 'back';
      return navigate(operation, request => {
        if (frames.length < (all ? 1 : 2)) return result('unavailable');
        const keep = all ? 0 : frames.length - 1;
        return request(frames.slice(keep).reverse(), () => {
          removeFrom(keep, operation);
          if (active()) notify('resume', active());
          else restoreScene(operation);
        }, frames[keep - 1]);
      });
    }

    function resolveExit(token, decision) {
      return run(() => {
        if (invalidateInternal() || pending?.token !== token || !pending) return result('stale');
        const {request, frame, key, reason} = pending;
        if (decision !== 'confirm' && decision !== 'cancel') return result('unavailable');
        clearPending();
        if (decision === 'cancel') return result('cancelled');
        if (request.target && !valid(request.target)) return result('stale');
        request.approved.push({frame, key, reason});
        return checkExit(request);
      });
    }

    function dismiss() {
      if (pending) return resolveExit(pending.token, 'cancel');
      return leave(frames.length <= 1);
    }

    function refresh() {
      return run(() => {
        if (invalidateInternal()) return result('stale');
        if (!active()) return result('unavailable');
        // Keep the underlying focus snapshot while the confirmation owns focus.
        if (!pending) capture(active());
        notify('refresh', active());
        return result('ok');
      });
    }

    function routeInput(event) {
      const context = {frame: current(), confirmation: pending?.token};
      for (const owner of ['modal', 'editor', 'page', 'activity', 'world']) {
        if (owner === 'editor' && !event.editor) continue;
        if (owner === 'page' && !context.frame) continue;
        if (owner === 'world' && context.frame) return {consumed: true, owner: 'page'};
        if (owner === 'editor' && event.isComposing) {
          return {consumed: true, owner, preserveDefault: true};
        }
        const handled = adapters.input?.[owner]?.(event, context);
        if (handled) return {consumed: true, owner, preserveDefault: handled.preserveDefault === true};
        if (owner === 'modal' && pending) {
          if (event.action === 'dismiss' && !event.isComposing) dismiss();
          return {consumed: true, owner};
        }
        if (owner === 'page' && event.action === 'dismiss') {
          dismiss();
          return {consumed: true, owner};
        }
      }
      if (context.frame) return {consumed: true, owner: 'page'};
      return {consumed: false};
    }

    // Shell passes normalized input, including a pointer ID for pointer
    // activation and sameTarget=false after a drag. Keyboard and assistive
    // activation use a non-pointer source, independent of the last touch.
    // Pointer release returns the owner from pointerdown for drag cleanup.
    function dispatchInput(event) {
      const {type, pointerId, code, source} = event;
      if (type === 'reset') {
        pointers.clear();
        keys.clear();
        return {consumed: false};
      }
      const invalidated = run(invalidateInternal);
      if (type === 'keyup') {
        const consumed = keys.delete(code);
        return {consumed};
      }
      if (invalidated === true || locked) return {consumed: true};
      if (type === 'keydown') {
        if (event.editor && event.isComposing) return routeInput(event);
        if (keys.has(code) || (event.repeat && event.action)) return {consumed: true};
        const outcome = routeInput(event);
        if (code && outcome.consumed && !outcome.preserveDefault && event.action) keys.add(code);
        return outcome;
      }
      if (type === 'pointerdown') {
        for (const [id, gesture] of pointers) if (gesture.released) pointers.delete(id);
        const gesture = {revision, token: pending?.token};
        const outcome = routeInput(event);
        pointers.set(pointerId, {...gesture, owner: outcome.owner, consumed: outcome.consumed});
        return outcome;
      }
      if (type === 'activate' && source === 'pointer') {
        const gesture = pointers.get(pointerId);
        pointers.delete(pointerId);
        if (!gesture?.released || gesture.cancelled || gesture.revision !== revision
          || gesture.token !== pending?.token || event.sameTarget === false) return {consumed: true};
        return routeInput(event);
      }
      if (type === 'pointerup' || type === 'pointercancel' || type === 'lostpointercapture') {
        const gesture = pointers.get(pointerId);
        if (!gesture) return {consumed: true};
        if (type === 'pointercancel' || (type === 'lostpointercapture' && !gesture.released)) {
          pointers.delete(pointerId);
          return {consumed: true, owner: gesture.owner};
        }
        if (type === 'pointerup') {
          gesture.released = true;
          gesture.cancelled = event.sameTarget === false;
        }
        return {consumed: gesture.consumed, owner: gesture.owner};
      }
      return routeInput(event);
    }

    return {
      open, push, selectSection, refresh, back: () => leave(false), close: () => leave(true),
      dismiss, resolveExit, dispatchInput, invalidate: reason => run(() => invalidateInternal(reason)),
      current
    };
  }

  return {create};
})();

if (typeof module !== 'undefined') module.exports = MenuNavigation;
