/* Fishing presentation. Only the supplied transactions change save state. */
const FishingView = (() => {
  const hookLiftMs = 300;
  const statusText = {
    quiet:'Nothing bit.',
    break:'The line broke.',
    escaped:'The fish slipped away.',
    landed:'Fish landed.'
  };

  // Restore the saved tension/aim before the SQL panel opens on first paint.
  function savedHook(cast,time,reduced){
    return cast?.phase==='sql' ? {...cast,phase:'hooked',time:Math.max(0,time),progress:1,answered:true,reduced} : null;
  }

  function create({ sweepFor, REEL, RESULT, state, activate, settle, available, sqlScene, landing, result, openSql, resultWeight, resultReview, expired, supported = () => true }) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const panel = document.createElement('section');
    panel.className = 'fishing-cast-panel';
    panel.setAttribute('aria-label','Fishing');
    const element = (tag, className, text) => {
      const node = document.createElement(tag);
      node.className = className;
      if (text) node.textContent = text;
      return node;
    };
    const image = element('img','fishing-cast-catch');
    image.alt = '';
    image.hidden = true;
    const message = element('p','fishing-cast-message');
    message.setAttribute('aria-live','polite');
    const track = element('div','fishing-cast-track');
    track.setAttribute('role','img');
    track.setAttribute('aria-label','Hook timing. Press when the pointer reaches the center diamond.');
    const diamond = element('span','fishing-cast-diamond','◆');
    const pointer = element('span','fishing-cast-pointer');
    diamond.setAttribute('aria-hidden','true');
    pointer.setAttribute('aria-hidden','true');
    track.append(diamond,pointer);
    const button = element('button','fishing-cast-button','Set Hook');
    button.type = 'button';
    button.setAttribute('aria-disabled','true');
    const review=element('div','fishing-sql-review');
    panel.append(image,message,track,button,review);
    panel.hidden = true;

    let frame = 0, busy = false, nextRetry = 0, localWindow = null, answer = null, lastResult = null, lastHook = null, mountedId = null, presentedSql = null;
    let controllerDown = false, delivered = null;
    let workspaceSlot = null, workspaceSuspended = false;
    let reviewedResult, reviewId;

    function showReview(ended) {
      const id=ended?.id;
      if(id===reviewId)return;
      reviewId=id;
      review.innerHTML=id?resultReview?.(id)||'':'';
      reviewedResult=review.innerHTML?ended:null;
    }

    const visible = () => supported() && !document.hidden && !!available();
    const blocking = () => supported() && !!(state() || reeling(landing?.(wall())));
    const activeTime = t => typeof t === 'number' && t > Date.now() / 2 ? t - performance.timeOrigin : t;
    const wall = () => Date.now();
    const reeling = ended => ended && wall() < ended.endedAt + REEL;
    const padDown = () => gamepads().some(pad => !!pad.buttons[0]?.pressed);

    function wake() {
      if (!frame && supported()) frame = requestAnimationFrame(tick);
    }

    function show(text) {
      if (text !== message.textContent) message.textContent = text;
    }

    function controls(active,guided=false) {
      const label=guided?'Set the hook':'Set Hook';
      if(button.textContent!==label){
        button.textContent=label;
        track.setAttribute('aria-label',guided?'Perfect hook position. Set the hook when ready.':
          'Hook timing. Press when the pointer reaches the center diamond.');
      }
      track.hidden = button.hidden = !active;
      panel.classList.toggle('hooking',active);
      panel.classList.toggle('reid-lesson',active&&guided);
      track.dataset.active = String(active);
      button.setAttribute('aria-disabled', String(!active));
    }

    function mount(cast) {
      if (!workspaceSlot) return;
      if (panel.parentNode !== workspaceSlot) workspaceSlot.append(panel);
      if (mountedId !== cast?.id) {
        mountedId = cast?.id ?? null;
        panel.classList.remove('landed');
        image.hidden = true;
        image.removeAttribute('src');
      }
      panel.hidden = false;
      if (workspaceSlot && !button.hidden && !workspaceSlot.contains(document.activeElement)) button.focus({ preventScroll: true });
    }

    async function openBite(cast, time) {
      busy = true;
      const at = wall();
      localWindow = { id:cast.id, at:time, wall:at };
      try {
        const opened = await activate(cast.id, at);
        if (!opened) {
          localWindow = null;
          nextRetry = performance.now() + 500;
        } else if (cast.candidate.reidGuide === true) {
          localWindow = null;
        } else if (!visible()) {
          answer = { id:cast.id, now:Math.max(at, wall()), reload:true };
        } else {
          localWindow.at = performance.now();
          pointer.style.left = '0%';
          controls(true);
          show('A bite!');
        }
      } catch {
        localWindow = null;
        nextRetry = performance.now() + 500;
      } finally {
        busy = false;
        wake();
      }
    }

    function pickAnswer(elapsed, now, reload = false) {
      const cast = state();
      if (!cast || answer) return;
      answer = { id:cast.id, elapsed, now, reload };
      controls(false);
      wake();
    }

    function finish(ended, beforePresent) {
      if (!ended || ended.status === 'hooked') return;
      lastResult = { ...ended, shownAt:performance.now() };
      beforePresent?.();
      result?.(ended);
      wake();
    }

    async function complete(cast) {
      busy = true;
      const attempt = answer;
      try {
        const ended = await settle(cast.id, attempt);
        if (!ended) {
          nextRetry = performance.now() + 500;
          return;
        }
        answer = localWindow = null;
        if (ended.status === 'hooked') lastHook = { ...ended, phase:'hooked', shownAt:performance.now() };
        else if (!(cast.candidate.reidGuide === true && ended.status==='landed'))
          finish({ ...cast, ...ended });
      } catch {
        nextRetry = performance.now() + 500;
      } finally {
        busy = false;
        wake();
      }
    }

    function presentation(time) {
      const cast = state();
      const progress = cast?.phase !== 'bite' ? 0 : cast.candidate.reidGuide === true ? 0.5 :
        localWindow?.id === cast.id ? (time - localWindow.at) / sweepFor(cast) : 0;
      const now=wall();
      if (cast?.phase === 'sql') {
        const age=lastHook?.id===cast.id ? time-lastHook.shownAt : now-cast.hookedAt;
        return savedHook(cast,age,reduced.matches);
      }
      if(cast)return { ...cast, time:Math.max(0,now-cast.startedAt), progress:Math.min(1,Math.max(0,progress)),
        answered:answer?.id===cast.id, reduced:reduced.matches };
      const ended=landing?.(now);
      if(reeling(ended))return { ...ended, phase:'reel', time:now-ended.endedAt, duration:REEL, reduced:reduced.matches };
      return lastResult && time-lastResult.shownAt<=RESULT
        ? { ...lastResult, phase:'done', time:time-lastResult.shownAt, reduced:reduced.matches }
        : null;
    }

    function press(time) {
      const cast = state();
      if (!workspaceSlot || workspaceSuspended || cast?.phase !== 'bite' || !visible() || busy || answer) return false;
      if (cast.candidate.reidGuide === true) {
        pickAnswer(sweepFor(cast)/2,Math.max(cast.activatedAt,wall()));
        return true;
      }
      if (localWindow?.id !== cast.id) return false;
      const elapsed = time - localWindow.at;
      const now = localWindow.wall + Math.floor(elapsed);
      if (elapsed >= 0) pickAnswer(elapsed, now);
      return elapsed >= 0;
    }

    function tick(time) {
      frame = 0;
      const cast = state(), shown = visible(), down = padDown();
      const guided = cast?.candidate.reidGuide === true;
      if (answer && answer.id !== cast?.id) answer = null;
      if (localWindow && localWindow.id !== cast?.id) localWindow = null;
      if (lastResult && time - lastResult.shownAt > RESULT) lastResult = null;
      const ended=!cast&&landing?.(wall()), pulling=reeling(ended);
      if(shown && ended && !pulling && delivered!==ended.id){
        delivered=ended.id;
        result?.(ended);
      }
      const reading=!cast&&workspaceSlot&&!workspaceSuspended&&reviewedResult&&review.querySelector('details[open]');
      const feedback=!pulling&&(ended||lastResult||(reading?reviewedResult:null));
      if (!cast) { nextRetry = 0; lastHook = presentedSql = null; }
      else if (cast.phase === 'sql') {
        panel.hidden = true;
        if (shown && lastHook?.id===cast.id && time-lastHook.shownAt<hookLiftMs) {
          wake();
          return;
        }
        lastHook = null;
        if (shown && !busy && presentedSql!==cast.id && time>=nextRetry && openSql) {
          presentedSql = cast.id;
          if (openSql(cast)===false) {
            presentedSql = null;
            nextRetry = time+160;
            wake();
          }
        }
        controllerDown = down;
        return;
      } else if (cast.phase === 'bite') {
        if (!guided && (!localWindow || !shown)) pickAnswer(undefined, wall(), true);
        else if (!guided && time - localWindow.at >= sweepFor(cast)) pickAnswer(sweepFor(cast), localWindow.wall + sweepFor(cast));
        else if (down && !controllerDown && !workspaceSuspended) press(time);
      } else if (wall() >= cast.readyAt && !busy && !answer && time >= nextRetry) {
        if (cast.candidate.kind === 'bite') {
          if (shown) openBite(cast, time);
        } else pickAnswer(undefined, wall());
      }
      controllerDown = down;
      if (cast && answer && !busy && time >= nextRetry) complete(cast);

      const bite = cast?.phase === 'bite' && (guided || localWindow?.id === cast.id) && !answer && !busy;
      controls(bite,guided);
      if (!workspaceSlot || !shown || workspaceSuspended || !bite && (cast || !feedback)) {
        panel.hidden = true;
        if (!cast && !feedback) mountedId = null;
      } else {
        mount(cast || feedback);
        showReview(bite?null:feedback);
        if (bite) {
          pointer.style.left = guided ? '50%' :
            (Math.min(1, Math.max(0, (time - localWindow.at) / sweepFor(cast))) * 100) + '%';
          show(guided ? 'Reid · Set the hook!' : 'A bite!');
        } else {
          const catchResult = feedback;
          const detail = [catchResult.text || statusText[catchResult.status], resultWeight?.(catchResult),
            catchResult.personalBest && 'Personal best'].filter(Boolean).join(' · ');
          show(detail);
          if (catchResult.cutout && image.hidden) {
            image.src = catchResult.cutout;
            image.hidden = false;
            panel.classList.add('landed');
          }
        }
      }
      if (cast || lastResult || ended || busy || feedback) wake();
      else expired?.();
    }

    button.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      press(activeTime(event.timeStamp));
    });
    button.addEventListener('click', event => {
      event.stopPropagation();
      // A native keyboard or assistive activation has no pointer click count.
      if (!event.detail) press(activeTime(event.timeStamp));
    });
    function activityKey(event) {
      if (!workspaceSlot || workspaceSuspended) return false;
      const activation = event.action === 'activate' || event.key === ' ' || event.key === 'Enter';
      if (event.type !== 'keydown' || !activation || event.altKey || event.ctrlKey ||
        event.metaKey || event.isComposing || !state() || !visible() ||
        event.target?.closest?.('button, input, select, textarea, [contenteditable=true]')) return false;
      if (!event.repeat) press(activeTime(event.timeStamp ?? performance.now()));
      return true;
    }

    function workspaceKey(event) {
      if (!activityKey(event)) return;
      event.preventDefault();
      event.stopPropagation();
    }

    function leave() {
      const cast = state();
      if (cast?.phase === 'bite' && cast.candidate.reidGuide !== true)
        pickAnswer(undefined, Math.max(cast.activatedAt, wall()), true);
      if (cast && answer && !busy) complete(cast);
      wake();
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else wake(); });
    window.addEventListener('pagehide', leave);
    window.addEventListener('pageshow', wake);
    function dismiss() {
      lastResult = lastHook = null;
      mountedId = presentedSql = null;
      showReview(null);
      panel.hidden = true;
    }
    function activityWorkspace(castId) {
      let slot;
      return {
        id: 'fishing.cast:' + castId,
        mount(element) {
          slot = workspaceSlot = element;
          slot.addEventListener('keydown',workspaceKey);
          workspaceSuspended = false;
          if (!panel.hidden) element.append(panel);
          wake();
        },
        suspend() {
          // The cast clock continues while the caller is covered.
          workspaceSuspended = true;
          panel.hidden = true;
        },
        resume() { workspaceSuspended = false; wake(); },
        requestExit() {
          return state()?.id === castId
            ? { status: 'blocked', reason: 'Finish this cast before closing Fishing.' }
            : { status: 'allow' };
        },
        dispose() {
          slot?.removeEventListener('keydown',workspaceKey);
          if (workspaceSlot !== slot) return;
          workspaceSlot = null;
          workspaceSuspended = false;
          panel.remove();
          showReview(null);
          wake();
        }
      };
    }

    return { wake, blocking, visible, activityWorkspace, activityKey,
      currentResult: () => lastResult ?? landing?.(wall()) ??
        (reviewedResult&&review.querySelector('details[open]')?reviewedResult:null), visual:() => visible() || state()?.phase==='sql' && sqlScene?.()
      ? presentation(performance.now()) : null, leave, dismiss, finish };
  }


  function stroke(g, color, weight, path) {
    g.beginPath();
    path(g);
    g.strokeStyle = color;
    g.lineWidth = weight;
    g.lineCap = g.lineJoin = 'round';
    g.stroke();
  }

  function ellipse(g, x, y, w, h, color) {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    g.fill();
  }

  const mix = (a, b, u) => a + (b - a) * u;
  const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const ease = u => u * u * (3 - 2 * u);

  function authoredPose(visual) {
    if(!visual)return null;
    const {phase}=visual;
    const action=phase==='bite'||phase==='hooked'?'fishHook':
      phase==='reel'||phase==='done'?'fishReel':'fishCast';
    return {action,frame:pilotPose(visual)};
  }

  // Time indices are shared by the measured pilot and its cast, loaded and recovery cels.
  function pilotPose({phase,time,answered,reduced,duration}){
    if(phase==='waiting'){
      if(reduced)return 5;
      if(time<140)return 4;
      if(time<355)return 0;
      if(time<550)return 1;
      if(time<805)return 2;
      return time<1030?3:5;
    }
    if(phase==='bite')return answered?7:6;
    if(phase==='hooked')return time<165?7:8;
    if(phase==='reel'){
      if(reduced)return 8;
      if(time>=duration-170)return 11;
      if(time>=duration-360)return 10;
      return Math.floor(time/205)%2?9:8;
    }
    if(phase==='done')return time<450?5:4;
    return 4;
  }

  function stageMotion({phase,time=0,duration=1500,reduced=false}) {
    const ms=Math.max(0,Math.round(time/35)*35);
    if(reduced)return [0,0,0];
    const keys=[[0,0,0,0],[160,-.55,.08,.35],[350,-1,.5,1],[540,-.65,1,0],
      [660,.5,1,0],[805,1,1,0],[1030,.74,1,0],[1260,.54,.87,0]];
    if(phase==='rodReady'||phase==='done')return [0,0,0];
    if(phase==='reel'){
      const t=Math.max(0,Math.min(1,(ms-duration+380)/380)), u=t*t*(3-2*t);
      return [.54*(1-u),.87*(1-u),.55*Math.sin(t*Math.PI)];
    }
    if(phase!=='waiting')return [.54,.87,0];
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];
      if(ms<=b[0]){
        const t=Math.max(0,(ms-a[0])/(b[0]-a[0])),u=t*t*(3-2*t);
        return a.slice(1).map((x,j)=>x+(b[j+1]-x)*u);
      }
    }
    return keys.at(-1).slice(1);
  }

  function screenBearing(dx,dy,fallback=0){
    return dx||dy?(Math.round(Math.atan2(-dx,dy)/(Math.PI/4))+8)%8:fallback;
  }

  function payout({phase,time=0,reduced},paired=false){
    if(phase!=='waiting')return 1;
    // The two-hand release is key nine on the 1150 ms field clock.
    const release=paired?1081/1736*1150:590;
    return reduced?Number(time>=1070):ease(span(time,release,1070));
  }

  const carryAxes=[[-.61,-.78],[-.91,-.41],[-.85,-.53],[-.81,-.58],
    [.46,-.88],[.84,-.54],[.99,-.14],[.86,-.50]];

  function rodAxis(visual,side){
    const {phase,time,answered,reduced,duration}=visual;
    if(phase==='rodCarry')return carryAxes[visual.facing]||[side,-.64];
    const swing=[[0,-51],[140,-43],[355,11],[500,22],[550,20],[685,-37],[805,-69],[1010,-69],[1250,-60]];
    let angle=phase==='waiting'?-60:phase==='bite'?answered?-45:-60:
      phase==='hooked'?mix(-49,-29,ease(span(time,0,250))):-51;
    if(phase==='waiting'&&!reduced){
      angle=swing.at(-1)[1];
      for(let i=1;i<swing.length;i++){
        const [t,end]=swing[i],[from,start]=swing[i-1];
        if(time<=t){angle=mix(start,end,ease(span(time,from,t)));break;}
      }
    }
    if(phase==='reel')angle=reduced?-34:mix(-34,-51,ease(span(time,duration-260,duration)))+
      Math.sin(time*Math.PI/205)*4;
    const radians=angle*Math.PI/180;
    const forward=-Math.sin(radians), up=-Math.cos(radians);
    // The approved northeast portrait is the side projection. Foreshorten
    // front/rear casts and retain a small offset beside the right glove.
    const bearing=visual.facing;
    if(bearing===0){
      // Hold the pole up beside the right gauntlet. The tip dips toward the
      // forward water only on release; it rises again as the line settles.
      const ready=[-.55,-.82];
      if(phase==='waiting'&&!reduced){
        const keys=[[0,...ready],[140,-.46,-.86],[355,-.23,-.98],[550,-.16,-1],
          [640,-.15,-.71],[710,-.18,-.32],[770,-.12,.20],[835,.04,.66],
          [915,.04,.60],[1110,...ready]];
        for(let i=1;i<keys.length;i++){
          const a=keys[i-1],b=keys[i];
          if(time<=b[0]){
            const u=ease(span(time,a[0],b[0]));
            return [mix(a[1],b[1],u),mix(a[2],b[2],u)];
          }
        }
      }
      if(phase==='hooked'||phase==='bite'&&answered)return [-.45,-.93];
      if(phase==='reel'&&!reduced){
        const pulse=Math.sin(time*Math.PI/205)*(1-ease(span(time,duration-300,duration)));
        return [ready[0]-.06*pulse,ready[1]+.08*pulse];
      }
      return ready;
    }
    if(bearing===4){
      const x=.24*forward, y=up*.68-.90*forward;
      if(phase!=='waiting'||time<1030)return [x,y];
      const blend=ease(span(time,1030,1270));
      const ax=mix(x,-.28,blend),ay=mix(y,-.96,blend),n=Math.hypot(ax,ay);
      return [ax/n,ay/n];
    }
    const lateral=[1,2,3].includes(bearing)?-1:[5,6,7].includes(bearing)?1:side;
    return [lateral*forward,up+([1,7].includes(bearing)?.70*forward:0)];
  }

  function rings(g, x, y, t) {
    if (t < 0 || t >= 1) return;
    for (const lag of [0, .20]) {
      const u = t - lag;
      if (u < 0) continue;
      stroke(g, 'rgba(184,220,213,' + (1 - t) * .48 + ')', .65, p => {
        p.ellipse(x, y, 2 + 11 * u, .8 + 4 * u, 0, 0, Math.PI * 2);
      });
    }
  }

  const PATCH_PIXELS = 14, FEATHER = .52, MASK_CACHE_LIMIT = 24;
  const patchMaskCache = new Map();
  const tileKey = (x,y) => x + ',' + y;

  function patchOutline(tiles, occupied) {
    const edges=[];
    for (const {x,y} of tiles) {
      if (!occupied.has(tileKey(x-1,y))) edges.push([x,y,x,y+1]);
      if (!occupied.has(tileKey(x+1,y))) edges.push([x+1,y,x+1,y+1]);
      if (!occupied.has(tileKey(x,y-1))) edges.push([x,y,x+1,y]);
      if (!occupied.has(tileKey(x,y+1))) edges.push([x,y+1,x+1,y+1]);
    }
    return edges;
  }

  function outlineDistance(x,y,edges) {
    let closest=Infinity;
    for (const [ax,ay,bx,by] of edges) {
      const dx=x-Math.max(ax,Math.min(bx,x)), dy=y-Math.max(ay,Math.min(by,y));
      closest=Math.min(closest,dx*dx+dy*dy);
    }
    return Math.sqrt(closest);
  }

  function fishingMask(tiles, selected) {
    const occupied=new Set(tiles.map(tile=>tileKey(tile.x,tile.y)));
    const keys=[...occupied].sort();
    const cacheKey=keys.join(';')+'@'+(selected?tileKey(selected.x,selected.y):'');
    const cached=patchMaskCache.get(cacheKey);
    if (cached) {
      patchMaskCache.delete(cacheKey);
      patchMaskCache.set(cacheKey,cached);
      return cached;
    }

    const x0=Math.min(...tiles.map(tile=>tile.x)), y0=Math.min(...tiles.map(tile=>tile.y));
    const x1=Math.max(...tiles.map(tile=>tile.x))+1, y1=Math.max(...tiles.map(tile=>tile.y))+1;
    const canvas=document.createElement('canvas');
    canvas.width=(x1-x0)*PATCH_PIXELS;
    canvas.height=(y1-y0)*PATCH_PIXELS;
    const g=canvas.getContext('2d');
    const field=g.createImageData(canvas.width,canvas.height);
    const edges=patchOutline(tiles,occupied);
    for (let py=0;py<canvas.height;py++) for (let px=0;px<canvas.width;px++) {
      const x=x0+(px+.5)/PATCH_PIXELS, y=y0+(py+.5)/PATCH_PIXELS;
      if (!occupied.has(tileKey(Math.floor(x),Math.floor(y)))) continue;
      const drift=Math.sin(x*2.2+y*1.4)*.045+Math.sin(x*.8-y*2.1)*.03;
      const feather=ease(span(outlineDistance(x,y,edges),.07,FEATHER+drift));
      const focus=selected?1-span(Math.hypot(x-selected.x-.5,y-selected.y-.5),0,.86):0;
      const shade=1+Math.sin(x*.92+y*.8)*.08;
      const i=(py*canvas.width+px)*4;
      field.data[i]=89+focus*40;
      field.data[i+1]=205+focus*23;
      field.data[i+2]=89+focus*19;
      field.data[i+3]=Math.round((109*shade+41*focus)*feather);
    }
    g.putImageData(field,0,0);
    const result={canvas,x0,y0};
    patchMaskCache.set(cacheKey,result);
    if (patchMaskCache.size>MASK_CACHE_LIMIT) patchMaskCache.delete(patchMaskCache.keys().next().value);
    return result;
  }

  function patchField(g,tiles,project,selected=null) {
    if (!tiles.length) return;
    const {canvas,x0,y0}=fishingMask(tiles,selected);
    const [x,y]=project(x0,y0), [sx,sy]=project(x0+1,y0), [tx,ty]=project(x0,y0+1);
    g.save();
    g.imageSmoothingEnabled=true;
    g.transform((sx-x)/PATCH_PIXELS,(sy-y)/PATCH_PIXELS,(tx-x)/PATCH_PIXELS,(ty-y)/PATCH_PIXELS,x,y);
    g.drawImage(canvas,0,0);
    g.restore();
  }


  function floatOffset(visual, wet) {
    if (!wet) return 0;
    if (visual.phase === 'hooked') return 3.4;
    if (visual.phase === 'reel') return 0;
    if (visual.phase === 'bite') return span(visual.progress, 0, .18) * 3.4;
    return visual.reduced ? 0 : Math.sin(visual.time / 210) * .55;
  }

  function tackle(g, x, y, visual, flight) {
    const rig = visual.candidate.rig || 'float';
    const wet = flight >= 1;
    const bite = visual.phase === 'bite' || visual.phase === 'hooked';
    if (bite && visual.progress >= .18) return;
    if (wet && visual.phase === 'waiting' && !visual.reduced)
      rings(g, x, y, (visual.time - 1070) / 720);
    if (rig === 'float') {
      const floatY = y + floatOffset(visual, wet);
      ellipse(g, x, floatY, .78, 1.15, '#ead6a5');
      ellipse(g, x, floatY - .54, .63, .49, '#be5d47');
    } else if (!wet) ellipse(g, x, y, 1.2, .9, '#f6e4ac');
    else stroke(g, '#d8eee1ac', .75, p => p.ellipse(x, y, 2.7, 1, 0, 0, Math.PI * 2));
  }

  function paintedRod(g, rod, base, mid, tip, rigidAxis=null) {
    const [gx, gy] = rod.grip, [tx, ty] = rod.tip;
    const { image } = rod, axis = tx - gx;
    if (axis <= 0 || !image.naturalWidth) return;
    const pixelScale = Math.hypot(tip[0]-base[0], tip[1]-base[1]) / axis;
    const paintScale = Math.max(.075, pixelScale);
    // The butt, reel seat and first guide form one straight lever through the
    // palm. Under load, most of the bend belongs to the outer half of the blank.
    const point = u => {
      if(rigidAxis){
        const flex=Math.max(0,(u-.48)/.52),bend=flex*flex;
        return base.map((v,i)=>v+rigidAxis[i]*u+(tip[i]-v-rigidAxis[i])*bend);
      }
      return [
      (1-u)**2*base[0]+2*(1-u)*u*mid[0]+u*u*tip[0],
      (1-u)**2*base[1]+2*(1-u)*u*mid[1]+u*u*tip[1]
    ];
    };
    // Retain the painted grain, wraps and reel while the shaft follows a continuous bend.
    const strips = 24, width = image.naturalWidth, height = image.naturalHeight;
    g.save();
    g.imageSmoothingEnabled = true;
    for (let i=0;i<strips;i++) {
      const start = Math.floor(i*width/strips), end = Math.floor((i+1)*width/strips);
      if (end<=start) continue;
      const u=(start-gx)/axis, v=(end-gx)/axis, p=point(u), q=point(v);
      const dx=q[0]-p[0],dy=q[1]-p[1],renderWidth=Math.hypot(dx,dy);
      if (renderWidth<=.02) continue;
      g.save();
      g.translate(...p);
      g.rotate(Math.atan2(dy,dx));
      g.drawImage(image,start,0,end-start,height,0,-mix(gy,ty,(u+v)/2)*paintScale,renderWidth+.09,height*paintScale);
      g.restore();
    }
    g.restore();
  }

  // Use both hands for the rigid handle. The projected tip already includes
  // the bend of the pole. Only its free end should move under line tension.
  function twoHandRod(rod,grip,shaft){
    if(!rod?.support||!grip||!shaft)return;
    const dx=grip[0]-rod.support[0],dy=grip[1]-rod.support[1];
    const span=Math.hypot(dx,dy);
    if(span<.001)return;
    // Keep the end of the butt just beyond the rear palm at every angle.
    const reach=Math.max(Math.hypot(...shaft)*29,span*(rod.tip[0]-rod.grip[0])/(rod.grip[0]-5));
    return [dx*reach/span,dy*reach/span];
  }

  function draw(g, visual, grip, target, fingers, rod, shaft, lineExit=null, frontOnly=false, from=null) {
    const rigid=twoHandRod(rod,grip,shaft);
    const {phase,status,time,reduced,duration} = visual;
    if (phase==='rodReady'||phase==='rodCarry') {
      if(!frontOnly&&rod&&grip){
        const [ax,ay]=shaft||rodAxis(visual,1), [gx,gy]=grip;
        paintedRod(g,rod,grip,[gx+ax*14,gy+ay*14],[gx+ax*27,gy+ay*27],rigid);
        fingers?.();
      }
      return;
    }
    const [x,y]=target;
    if (phase==='done' && time>740) return;
    if (!grip) {
      if(!frontOnly && phase!=='done' && phase!=='reel' && payout(visual)===1)tackle(g,x,y,visual,1);
      return;
    }
    const [gx,gy]=grip, side=Math.sign(x-gx)||1;
    const bite=phase==='bite', hooked=phase==='hooked', reeling=phase==='reel';
    const tension=hooked||reeling?1:bite?span(visual.progress,0,.055):0;
    const loading=!rigid&&phase==='waiting'&&!reduced?ease(span(time,140,470))*(1-ease(span(time,550,790))):0;
    let [ax,ay]=shaft||rodAxis(visual,side);
    const front=visual.facing===0;
    if(!rigid&&front&&phase==='waiting'&&!reduced){
      const alignment=ease(span(time,710,835))*(1-ease(span(time,915,1110)));
      // Preserve foreshortening and sight the forward guide toward the float.
      const reach=Math.hypot(x-gx,y-gy)||1;
      ax=mix(ax,(x-gx)/reach*.66,alignment);
      ay=mix(ay,(y-gy)/reach*.66,alignment);
    }
    const tx=gx+ax*29-(front?.8:side*10)*loading;
    const ty=gy+ay*29+(front?-5:4)*loading;
    const distance=Math.hypot(x-tx,y-ty)||1;
    let tipX=tx+(x-tx)/distance*9*tension, tipY=ty+(y-ty)/distance*9*tension;
    if(rigid){
      // Limit flex relative to the visible length, especially when looking
      // along the pole. A fixed screen offset could fold a short tip back.
      const ex=gx+rigid[0],ey=gy+rigid[1];
      const flex=Math.min(1,.18*Math.hypot(...rigid)/(Math.hypot(tipX-ex,tipY-ey)||1));
      tipX=mix(ex,tipX,flex);tipY=mix(ey,tipY,flex);
    }
    const midX=gx+ax*14+(tipX-tx)*.17, midY=gy+ay*14+(tipY-ty)*.17;
    const air=payout(visual,!!rigid);
    const pull=phase==='done'?reduced?1:ease(span(time,0,660)):0;
    let travel=air*(1-pull);
    let endX=mix(tipX,x,travel), endY=mix(tipY,y,travel)-Math.sin(air*Math.PI)*12;
    if(reeling){
      const [fromX,fromY]=from||grip;
      const near=lineExit==null?.42:Math.min(.97,lineExit+.08);
      const reelEnd=reduced?1:ease(span(time,duration-290,duration));
      travel=(1-(1-near)*(reduced?1:ease(span(time,0,duration-180))))*(1-reelEnd);
      endX=mix(mix(fromX,x,travel),tipX,reelEnd);
      endY=mix(mix(fromY,y,travel),tipY,reelEnd)-Math.sin(reelEnd*Math.PI)*5;
    }
    const sink=visual.candidate.rig==='deep'||visual.candidate.rig==='jig';
    const slack=sink?1.8:Math.min(6,3.4+Math.hypot(endX-tipX,endY-tipY)*.06);
    const splashAge=Math.max(0,time-1070);
    const settle=reduced||!splashAge?0:Math.sin(splashAge/85)*Math.exp(-splashAge/430)*1.7;
    const sag=phase==='done'?3.5*(1-pull):air*mix(slack+settle,.18,tension);
    const lineEndY=endY+((visual.candidate.rig||'float')==='float'?floatOffset(visual,air>=1):0);
    let curve=[[tipX,tipY],[mix(tipX,endX,.30),mix(tipY,lineEndY,.32)+sag*.5],
      [mix(tipX,endX,.70),mix(tipY,lineEndY,.74)+sag],[endX,lineEndY]];
    const split=lineExit==null||!travel?1:Math.min(1,lineExit/travel);
    if(frontOnly&&(split>=1||!rod||status==='break'&&time>=140))return;
    if (split<1) {
      // Split the existing arc exactly at the hull crossing.
      const between=(a,b)=>[mix(a[0],b[0],split),mix(a[1],b[1],split)];
      const [a,b,c,d]=curve,ab=between(a,b),bc=between(b,c),cd=between(c,d);
      const midA=between(ab,bc),midB=between(bc,cd),join=between(midA,midB);
      curve=frontOnly?[join,midB,cd,d]:[a,ab,midA,join];
    }
    const line=p=>{
      p.moveTo(...curve[0]);
      p.bezierCurveTo(...curve[1],...curve[2],...curve[3]);
    };
    g.save();
    if (phase==='done') g.globalAlpha=1-span(time,380,740);
    if (rod) {
      if(air>0&&(status!=='break'||time<140)){
        stroke(g,'#132c3580',.74,line);
        stroke(g,'#d3e4dc84',.38,line);
      }
      if(frontOnly){g.restore();return;}
      // The side and rear fittings keep the originally painted angle at the
      // palm and the same tip. Only the outer blank flexes between the two.
      const handle=front?[ax*29,ay*29]:[(midX-gx)*29/14,(midY-gy)*29/14];
      paintedRod(g,rod,grip,[midX,midY],[tipX,tipY],rigid||handle);
      fingers?.();
    }
    if(reeling && travel>.12){
      const wet=span(time,0,duration-160);
      if(!reduced)rings(g,endX,endY,(wet*3)%1);
      tackle(g,endX,endY,visual,1);
    }else if(air>0&&(!status||status==='hooked'||status==='quiet'&&pull<.98)){
      tackle(g,endX,endY,visual,air);
    }
    g.restore();
  }

  function gamepads() {
    try { return Array.from(navigator.getGamepads?.() || []).filter(Boolean); }
    catch { return []; }
  }

  return { create, savedHook, authoredPose, pilotPose, stageMotion, screenBearing, payout, rodAxis, patchField, draw, gamepads };
})();