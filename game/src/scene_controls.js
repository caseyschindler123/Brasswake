  /* Manual controls shared by the surface, indoor rooms and dungeon floors. */
  const MOVE_KEYS = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
  };
  const JOYSTICK_DIRECTIONS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let joy = null;
  const heldKeys = new Set();

  const inputAvailable = () => running && map && P && !locked && !(host.inputBlocked && host.inputBlocked());
  const movementKey = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const editsText = el => !!(el && (el.isContentEditable || el.closest?.('input, textarea, select')));

  function stopManualStep() {
    if (!P) return;
    Movement.stop(P);
  }

  function joystickVisual(x, y, mode) {
    joy.base.style.setProperty('--joy-x', `${x}px`);
    joy.base.style.setProperty('--joy-y', `${y}px`);
    joy.base.dataset.mode = mode;
  }

  function stopJoystick() {
    if (!joy || joy.pointer === null) return;
    const id = joy.pointer;
    joy.pointer = null;
    joy.direction = null;
    if (joy.base.hasPointerCapture(id)) joy.base.releasePointerCapture(id);
    joystickVisual(0, 0, 'rest');
    stopManualStep();
  }

  function clearSceneControls() {
    stopCombatApproach();
    stopJoystick();
    heldKeys.clear();
    stopManualStep();
  }

  function moveJoystick(e) {
    const rect = joy.base.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2, y = e.clientY - rect.top - rect.height / 2;
    const distance = Math.hypot(x, y), radius = Math.min(rect.width, rect.height) / 2;
    if (distance <= radius * .22) {
      if (joy.direction) stopManualStep();
      joy.direction = null;
      joystickVisual(0, 0, 'rest');
      return;
    }
    const scale = Math.min(1, radius * .66 / distance);
    const index = (Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8;
    joy.direction = JOYSTICK_DIRECTIONS[index];
    joy.vector = [x/distance,y/distance];
    joy.run = distance > radius * .67;
    joystickVisual(x * scale, y * scale, joy.run ? 'run' : 'walk');
  }

  function initSceneControls(el) {
    const base = document.createElement('div'), thumb = document.createElement('i');
    base.id = 'movement-joystick';
    base.className = 'movement-joystick';
    base.setAttribute('role', 'group');
    base.setAttribute('aria-label', 'Movement joystick');
    base.setAttribute('aria-disabled', 'true');
    thumb.className = 'joystick-thumb';
    thumb.setAttribute('aria-hidden', 'true');
    base.append(thumb);
    el.append(base);
    joy = { base, pointer: null, direction: null, run: false, available: false };
    joystickVisual(0, 0, 'rest');
    base.addEventListener('pointerdown', e => {
      if (e.button !== 0 || joy.pointer !== null || !inputAvailable()) return;
      e.preventDefault();
      clearSceneControls();
      joy.pointer = e.pointerId;
      base.setPointerCapture(e.pointerId);
      moveJoystick(e);
    });
    base.addEventListener('pointermove', e => {
      if (e.pointerId === joy.pointer) moveJoystick(e);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      base.addEventListener(event, e => { if (e.pointerId === joy.pointer) stopJoystick(); });
    }
    window.addEventListener('blur', clearSceneControls);
    window.addEventListener('pagehide', clearSceneControls);
    window.addEventListener('resize', clearSceneControls);
    // Browser chrome can move or resize the joystick without a layout resize.
    window.visualViewport?.addEventListener('resize', clearSceneControls);
    window.visualViewport?.addEventListener('scroll', clearSceneControls);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clearSceneControls(); });
    document.addEventListener('focusin', e => {
      if (editsText(e.composedPath()[0])) clearSceneControls();
    });
    window.addEventListener('keydown', e => {
      if (!inputAvailable() || editsText(document.activeElement) || editsText(e.composedPath()[0])) return;
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
      const pressed = movementKey(e);
      if (Object.hasOwn(MOVE_KEYS, pressed)) {
        e.preventDefault();
        stopCombatApproach();
        if (!e.repeat && joy.pointer === null) heldKeys.add(pressed);
      } else if (!e.repeat && (pressed === ' ' || pressed === 'Enter') && near &&
          !e.composedPath()[0]?.closest?.('button, a[href], summary')) {
        e.preventDefault();
        act();
      }
    });
    window.addEventListener('keyup', e => {
      if (heldKeys.delete(movementKey(e)) && !heldKeys.size && P?.manual) stopManualStep();
    });
  }

  function syncSceneControls(available = !!inputAvailable()) {
    if (joy && joy.available !== available) {
      joy.available = available;
      joy.base.setAttribute('aria-disabled', String(!available));
    }
    if (!available && (heldKeys.size || joy && joy.pointer !== null || P?.path.length)) clearSceneControls();
    return available;
  }

  function manualMovement() {
    if (!syncSceneControls()) return;
    const joystick = joy && joy.pointer !== null;
    let dxScreen=0,dyScreen=0;
    for(const pressed of heldKeys){
      const [dx,dy]=MOVE_KEYS[pressed];dxScreen+=dx;dyScreen+=dy;
    }
    const keys=(dxScreen||dyScreen)?[Math.sign(dxScreen),Math.sign(dyScreen)]:null;
    const stick = joystick && joy.direction && (tallyView ? joy.vector : joy.direction);
    const direction = tallyControlDirection(joystick ? stick : keys);
    if (!direction) { if(P.manual)stopManualStep(); return null; }
    const [dx, dy] = direction;
    P.run = !!(joystick && joy.run);
    P.manual = true;
    let x = P.x + dx, y = P.y + dy;
    const clearX = dx && !playerBlocked(x, P.y), clearY = dy && !playerBlocked(P.x, y);
    if (dx && dy && (!clearX || !clearY || playerBlocked(x, y))) {
      // Slide along one open side of a corner instead of crossing it diagonally.
      if (clearX) y = P.y;
      else if (clearY) x = P.x;
    }
    if ((dx && dy && !clearX && !clearY) || playerBlocked(x, y)) {
      P.dg = null;
      P.dir = dirOf(dx, dy);
      P.d8 = D8(dx, dy);
      P.path = [];
      return direction;
    }
    P.path = [[x, y]];
    return direction;
  }
