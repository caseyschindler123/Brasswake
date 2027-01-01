  /* Manual controls shared by the surface, indoor rooms and dungeon floors. */
  const MOVE_KEYS = {
    ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0]
  };
  const JOYSTICK_DIRECTIONS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let joy = null;
  const heldKeys = new Set();

  const inputAvailable = () => running && map && P && !locked && !host.fishingBlocking?.() && !(host.inputBlocked && host.inputBlocked());
  const movementKey = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const editsText = el => !!(el && (el.isContentEditable || el.closest?.('input, textarea, select')));

  function stopManualStep() {
    if (!P) return;
    const wasTraveling=P.moving||P.path.length;
    Movement.stop(P);
    if(wasTraveling)host.movementSettled?.();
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
    joy.run=false;
    joy.vector=null;
    try {
      if (joy.base.hasPointerCapture(id)) joy.base.releasePointerCapture(id);
    } catch (error) {
      // The browser may have already discarded this pointer during a system gesture.
      if(error.name!=='NotFoundError')throw error;
    }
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
    if(activeHumanPath)host.stopHumanPursuit?.();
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

  function initWorldPinch(el,tap,fishingAt,fish){
    const touches=new Map(), HOLD_MS=500, TAP_SLOP=12;
    let consumed=false,suppressClickUntil=0,suppressOverlayClickUntil=0,waterPress=null;
    // Resume may replace a lost canvas while keeping the stage and controls.
    const isCanvas=target=>target===cv||target===ov;
    const boatButton=target=>target.closest?.('.boat-controls button');
    const worldButton=target=>boatButton(target)||target.closest?.('.npc-nameplate,.creature-plate');
    // Chromium can snap a canvas touch to a nearby boat control or name.
    // Use the original touch position before the compatibility click moves it.
    const adjustedWorldTouch=e=>e.pointerType==='touch'&&worldButton(e.target)&&
      isCanvas(el.ownerDocument.elementFromPoint(e.clientX,e.clientY));
    const waterSurface=e=>isCanvas(e.target)||adjustedWorldTouch(e)||e.target.closest?.('#world-contact');

    function cancelWaterPress() {
      if(!waterPress)return;
      waterPress.cancelled=true;
      clearTimeout(waterPress.timer);
    }

    function finishWaterPress(e) {
      if(waterPress?.pointer!==e.pointerId)return false;
      const press=waterPress;
      waterPress=null;
      clearTimeout(press.timer);
      suppressClickUntil=performance.now()+500;
      if(e.type==='pointerup'&&!press.cancelled&&!press.inspected&&inputAvailable()&&
        Math.hypot(e.clientX-press.x,e.clientY-press.y)<=TAP_SLOP){
        const inspect=performance.now()-press.at>=HOLD_MS;
        if(!inspect&&press.target.inspectOnly)tap(e);
        else fish(press.target,inspect);
      }
      return true;
    }

    function armWaterPress(e) {
      if(waterPress||e.button!==0||!waterSurface(e))return;
      const target=fishingAt(e);
      if(!target)return;
      const press=waterPress={pointer:e.pointerId,target,x:e.clientX,y:e.clientY,at:performance.now()};
      if(e.pointerType!=='touch')e.target.setPointerCapture?.(e.pointerId);
      press.timer=setTimeout(()=>{
        if(waterPress!==press||press.cancelled||!inputAvailable())return;
        press.inspected=true;
        fish(press.target,true);
      },HOLD_MS);
    }
    function pair(){
      const [a,b]=touches.values(),rect=el.getBoundingClientRect();
      return {distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),
        midpoint:[(a.x+b.x)/2-rect.left,(a.y+b.y)/2-rect.top]};
    }
    const reset=()=>{cancelWaterPress();waterPress=null;touches.clear();pinch=null;consumed=false;suppressOverlayClickUntil=0;};
    el.addEventListener('pointerdown',e=>{
      const adjusted=adjustedWorldTouch(e);
      const surface=isCanvas(e.target)||adjusted;
      if(GHOST?.kind||!inputAvailable())return;
      if(e.pointerType!=='touch'){
        armWaterPress(e);
        return;
      }
      if(!adjusted&&worldButton(e.target))suppressOverlayClickUntil=0;
      if(!surface&&!e.target.closest('#world-contact,.npc-nameplate,.creature-plate'))return;
      if(adjusted&&e.cancelable)e.preventDefault();
      touches.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,
        startedAt:performance.now(),surface,moved:false});
      // Touch pointers implicitly capture their original target until release.
      if(touches.size===1&&!consumed)armWaterPress(e);
      else cancelWaterPress();
      if(touches.size===2){
        const {distance,midpoint}=pair();
        pinch={distance,scale:cameraScale,offset:midpoint.map((n,i)=>n-cameraCenter[i]-cameraShift[i])};
        consumed=true;
      }else if(touches.size>2)pinch=null;
    });
    el.addEventListener('pointermove',e=>{
      if(waterPress?.pointer===e.pointerId&&Math.hypot(e.clientX-waterPress.x,e.clientY-waterPress.y)>TAP_SLOP)
        cancelWaterPress();
      const finger=touches.get(e.pointerId);
      if(!finger)return;
      finger.x=e.clientX;finger.y=e.clientY;
      finger.moved||=Math.hypot(finger.x-finger.startX,finger.y-finger.startY)>TAP_SLOP;
      if(!pinch||touches.size!==2)return;
      const {distance,midpoint}=pair();
      cameraScale=Math.round(100*cameraLimit(pinch.scale*distance/pinch.distance))/100;
      cameraShift=midpoint.map((n,i)=>n-cameraCenter[i]-pinch.offset[i]*cameraScale/pinch.scale);
      size();
    });
    // Desktop trackpad pinches arrive as a modified wheel gesture.
    el.addEventListener('wheel',e=>{
      if(!(e.ctrlKey||e.metaKey)||GHOST?.kind||!inputAvailable()||!isCanvas(e.target))return;
      e.preventDefault();
      const rect=el.getBoundingClientRect(),mid=[e.clientX-rect.left,e.clientY-rect.top],previous=cameraScale;
      const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rect.height:1);
      cameraScale=cameraLimit(previous*Math.exp(-pixels*.009));
      cameraShift=mid.map((n,i)=>n-cameraCenter[i]-(n-cameraCenter[i]-cameraShift[i])*cameraScale/previous);
      wheelZoomUntil=performance.now()+120;size();
    },{passive:false});
    function finish(e){
      const waterHandled=finishWaterPress(e),finger=touches.get(e.pointerId);
      if(!finger)return;
      const ignored=consumed||finger.moved||performance.now()-finger.startedAt>=HOLD_MS;
      if(ignored)suppressClickUntil=performance.now()+500;
      // The synthetic click can snap to a control after the camera or an actor moves.
      if(finger.surface&&e.type==='pointerup')suppressOverlayClickUntil=performance.now()+500;
      const singleTap=e.type==='pointerup'&&!waterHandled&&!ignored&&finger.surface&&inputAvailable();
      touches.delete(e.pointerId);
      if(touches.size<2)pinch=null;
      if(!touches.size)consumed=false;
      if(singleTap)tap(e);
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(type,finish);
    // Opening inspection can make the scene inert before the same pointer is released.
    function releaseWaterOutsideScene(event) {
      if (waterPress?.pointer !== event.pointerId || event.composedPath().includes(el)) return;
      cancelWaterPress();
      finishWaterPress(event);
    }
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, releaseWaterOutsideScene, true);
    el.addEventListener('click',e=>{
      const fromTouch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents;
      const afterWorldTouch=worldButton(e.target)&&fromTouch&&performance.now()<suppressOverlayClickUntil;
      const snappedBoatClick=boatButton(e.target)&&adjustedWorldTouch(e);
      if(e.detail&&(afterWorldTouch||snappedBoatClick||performance.now()<suppressClickUntil&&
        (isCanvas(e.target)||e.target.closest('#world-contact,.npc-nameplate,.creature-plate')))){
        e.preventDefault();e.stopImmediatePropagation();
      }
    },true);
    el.addEventListener('contextmenu',e=>{
      if(waterSurface(e)&&(waterPress||performance.now()<suppressClickUntil))e.preventDefault();
    });
    window.addEventListener('blur',reset);
    window.addEventListener('pagehide',reset);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
    return pointer=>waterPress?.pointer===pointer;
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
      if (e.button !== 0 || !inputAvailable()) return;
      if (joy.pointer !== null) {
        // A second finger must never take a live stick. A new primary down
        // after the browser discarded capture can reclaim a stranded stick.
        if (!e.isPrimary || e.pointerType!==joy.type ||
            (joy.pointer!==e.pointerId && base.hasPointerCapture(joy.pointer))) return;
        stopJoystick();
      }
      e.preventDefault();
      clearSceneControls();
      joy.pointer = e.pointerId;
      joy.type=e.pointerType;
      try { base.setPointerCapture(e.pointerId); }
      catch (error) {
        stopJoystick();
        if(error.name!=='NotFoundError' && error.name!=='InvalidStateError')throw error;
        return;
      }
      moveJoystick(e);
    });
    base.addEventListener('pointermove', e => {
      if (e.pointerId === joy.pointer) moveJoystick(e);
    });
    const finishStick=e=>{if(e.pointerId===joy.pointer)stopJoystick();};
    base.addEventListener('lostpointercapture',finishStick);
    // Capture phase also sees releases retargeted to overlays or another control.
    window.addEventListener('pointerup',finishStick,true);
    window.addEventListener('pointercancel',finishStick,true);
    window.addEventListener('touchend',e=>{if(!e.touches.length&&joy.type==='touch')stopJoystick();},true);
    window.addEventListener('touchcancel',e=>{if(!e.touches.length&&joy.type==='touch')stopJoystick();},true);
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
        if(activeHumanPath)host.stopHumanPursuit?.();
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
