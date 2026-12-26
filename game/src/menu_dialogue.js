/* Structured dialogue and service directory views. Game actions are checked at dispatch. */
const MenuDialogue = (() => {
  function replies(options) {
    const prepared = new Map();
    for (const option of options ?? []) {
      if (!option || option.a === 'closesheet' || !option.t) continue;
      const id = JSON.stringify([option.a, option.d ?? null, option.t]);
      if (prepared.has(id)) continue;
      const accessibleLabel = typeof option.accessibleLabel === 'string' && option.accessibleLabel.trim()
        ? option.accessibleLabel : undefined;
      prepared.set(id, { id, label: option.t, icon: option.ic,
        ...(accessibleLabel ? { accessibleLabel } : {}),
        reason: option.off ? option.n || 'This reply is unavailable.' : undefined,
        note: option.off ? undefined : option.n, payload: option });
    }
    return [...prepared.values()];
  }

  function vendorChoices(goods) {
    return replies(goods.map(good => ({
      t: good.price && !good.off ? good.name + ' · ' + good.price : good.name,
      a: good.a, d: good.d, ic: good.ic, off: good.off || !good.a, accessibleLabel: good.accessibleLabel,
      n: good.meta ?? (good.pill === 'complete' ? 'Completed.' : undefined)
    })));
  }

  // Only authored, non-optional speech can be read through. A lone offer
  // (even one with a separate Close control) is still a decision.
  function scripted(live) {
    if (!live?.paced || !live.read || live.replies?.length!==1 ||
        (live.passage ?? 0)!==live.passages.length-1) return null;
    const [only]=live.replies;
    return only.payload?.scripted && !only.reason ? only : null;
  }

  function scrollPassage(body) {
    if (body.scrollHeight - body.clientHeight - body.scrollTop <= 1) return false;
    body.scrollTop += Math.max(24, body.clientHeight - 24);
    return true;
  }

  // A second tap at the reading position must not select a newly exposed
  // choice. Remember the pointer for touch controls replayed as button.click().
  function protectChoices(root) {
    let pointer, last;
    root.addEventListener('pointerdown',event=>{
      const target=event.target.closest?.('button,.menu-dialogue-speech');
      pointer=target ? {target,x:event.clientX,y:event.clientY} : null;
    },true);
    root.addEventListener('keydown',event=>{
      pointer=null;
      if (event.repeat && ['Enter',' '].includes(event.key) && event.target.closest?.('.conversation-panel button')) {
        event.preventDefault();
      }
    },true);
    root.addEventListener('click',event=>{
      if (!event.target.closest) return;
      const target=event.target.closest('button') || event.target;
      const point=event.detail ? {x:event.clientX,y:event.clientY} : pointer?.target===target ? pointer : null;
      pointer=null;
      if (!point) return;
      const reading=target.closest('[data-dialogue-next],[data-dialogue-read],.menu-dialogue-speech');
      if (reading) {
        last={x:point.x,y:point.y,at:performance.now()};
        return;
      }
      if (!last || performance.now()-last.at>320 || Math.hypot(point.x-last.x,point.y-last.y)>24) return;
      if (!target.matches('button') || !target.closest('.conversation-panel,[data-menu-page],.tt-box')) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },true);
  }

  function speechWorkspace({ line, turn, read, entry, command, player }) {
    let body, motion, active = false, timer, count = 0;
    const characters = Array.from(line);
    const call = action => command(action, turn, entry);

    function stop() {
      if (timer != null) body.ownerDocument.defaultView.clearInterval(timer);
      timer = undefined;
    }

    function finish() {
      if (!active) return;
      stop();
      count = characters.length;
      body.textContent = line;
      call('readPassage');
    }

    function resume() {
      if (active || !body) return;
      active = true;
      if (read) return;
      if (motion?.matches || count >= characters.length) {
        body.ownerDocument.defaultView.queueMicrotask(() => { if (active) finish(); });
        return;
      }
      // Count elapsed active time so a delayed phone timer cannot stretch a
      // passage. A resumed conversation starts its own clock at the saved letter.
      const clock=body.ownerDocument.defaultView.performance;
      const start=clock?.now(), from=count;
      timer = body.ownerDocument.defaultView.setInterval(() => {
        if (!active) return;
        const due=clock ? from+2*Math.floor((clock.now()-start)/18) : 0;
        count = Math.min(characters.length, Math.max(count + 2, due));
        if (count === characters.length || motion?.matches) finish();
        else body.textContent = characters.slice(0, count).join('');
      }, 18);
    }

    function suspend() {
      active = false;
      stop();
    }

    function activate(event) {
      // Browser click counts span successive passages at the same coordinates.
      // The live passage owns this tap. protectChoices guards new decisions.
      if (!active || !body.isConnected) return;
      if (event.type === 'keydown') {
        if (event.repeat || !['Enter', ' '].includes(event.key)) return;
        event.preventDefault();
      }
      const selection = body.ownerDocument.defaultView.getSelection?.();
      if (selection?.toString() && body.contains(selection.anchorNode)) return;
      if (read && scrollPassage(body)) return;
      call('speechBody');
    }

    return {
      id: 'speech-' + turn + (read ? '-read' : '-revealing'),
      atSummary: true,
      mount(node) {
        body = node;
        motion = body.ownerDocument.defaultView.matchMedia?.('(prefers-reduced-motion: reduce)');
        body.classList.add('menu-dialogue-speech');
        body.tabIndex = 0;
        body.setAttribute('role', 'button');
        body.setAttribute('aria-label', 'Conversation text');
        body.setAttribute('aria-description', player ? line+'\nYou\n'+player : line);
        body.textContent = read ? line : '';
        if (player) {
          const name=body.ownerDocument.createElement('b');
          name.className='dialogue-speaker';
          name.textContent='You';
          const text=body.ownerDocument.createElement('span');
          text.dataset.dialogueYou='';
          text.textContent=player;
          body.append(name,text);
        }
        body.scrollTop = 0;
        body.addEventListener('click', activate);
        body.addEventListener('keydown', activate);
        resume();
      },
      suspend,
      resume,
      dispose() {
        suspend();
        if (!body) return;
        body.removeEventListener('click', activate);
        body.removeEventListener('keydown', activate);
        body.classList.remove('menu-dialogue-speech');
        body.removeAttribute('tabindex');
        body.removeAttribute('role');
        body.removeAttribute('aria-label');
        body.removeAttribute('aria-description');
        body = undefined;
      }
    };
  }

  function create(host) {
    const declarations = [
      ['dialogue.story', 'Conversation', ['shipfolk', 'tamsin', 'reid', 'folk', 'venuefolk', 'guide', 'banker', 'odalys', 'dummy', 'guard', 'rnote'], ['M009', 'M010', 'M011', 'M012', 'M013', 'M014', 'M015', 'M016', 'M017', 'M018', 'M019']],
      ['dialogue.resident', 'Household', ['home', 'resident', 'errand'], ['M121', 'M122', 'M123']],
      ['services.town', 'Town services', ['tavern', 'camp', 'bench',
        'boatseller', 'shopkeep', 'farmnursery', 'specialist', 'master', 'student', 'odalys'], ['M113']],
      ['town.harbor', 'Harbor tower', ['lookout'], ['M116']],
      ['town.rivals', 'Town challenges', ['registrar', 'adventurer', 'rival', 'boss', 'master'], ['M118', 'M119', 'M120']]
    ];

    return host.bind('G', declarations.map(([id, title, entryPoints, fixtures]) => {
      const serviceList = id === 'services.town';
      return {
        id, title, entryPoints, fixtures, family: 'directory', states: ['first', 'repeat', 'unavailable'], slots: ['dock', 'workspace'],
        actions: [['reply', 'Choose reply'], ['previous', 'Previous passage'], ['continue', 'Continue'],
          ['service', 'Open service'], ['finish', 'Finish conversation']],
        project(live, entry) {
          const lines = live.passages ?? [];
          const passage = live.passage ?? 0;
          const actions = passage > 0 ? [{ id: 'previous', targetId: live.turnId,
            passageControl: true, label: '↶', accessibleLabel: 'Previous passage' }] : [];
          const notes = [live.note];
          const player = scripted(live);
          const next = {label:'▾',accessibleLabel:'Next passage',nextPassage:true};
          if (live.earlyReply) actions.push({id:'reply',targetId:live.earlyReply.id,
            label:live.earlyReply.label,accessibleLabel:live.earlyReply.accessibleLabel,passageControl:true});
          if (passage < lines.length - 1) actions.push({ id: 'continue', targetId: live.turnId, ...next });
          else if (!live.paced || live.read) {
            for (const option of live.replies ?? []) {
              if (option===player) {
                actions.push({id:'reply',targetId:option.id,...next});
                continue;
              }
              if (option.payload?.a === 'gskip' && !option.payload.d?.choice) {
                actions.push({ id: 'reply', targetId: option.id, label: 'Skip guide',
                  accessibleLabel: option.label, passageControl: true,
                  enabled: !option.reason, reason: option.reason });
                continue;
              }
              if (option.note) notes.push(option.label + ' · ' + option.note);
              actions.push({ id: 'reply', targetId: option.id, label: option.label, icon: option.icon,
                ...(option.accessibleLabel ? { accessibleLabel: option.accessibleLabel } : {}),
                enabled: !option.reason, reason: option.reason });
            }
            if (live.finishToken) actions.push({ id: 'finish', targetId: live.finishToken });
            if (serviceList) {
              for (const service of host.services(entry)) {
                actions.push({ id: 'service', targetId: service.id, label: service.label,
                  icon: service.icon, enabled: service.enabled, reason: service.reason });
              }
            }
          }
          const list = serviceList || live.contactList;
          const speech = !list && lines.length > 0;
          const replies = actions.filter(action => !action.passageControl);
          const docked = speech && replies.length > 0 && replies.length <= 2 &&
            actions.every(action => action.enabled !== false);
          const workspace = speech && live.paced && lines[passage] != null
            ? speechWorkspace({ line: lines[passage], turn: live.turnId, read: live.read, entry,
              command: host.command, player:player?.label })
            : undefined;
          return { title: live.speaker?.name ?? title, subtitle: live.speaker?.sub, workspace,
            layout: speech ? 'sheet' : undefined, surface: live.surface, portrait: live.speaker?.portrait,
            summary: lines[passage], note: notes.filter(Boolean).join(' / ') || undefined,
            actionLayout: list ? 'list' : 'choices',
            ...(docked ? { dock: { actions } } : { actions }) };
        },
        run(id, target, entry, live) {
          if (id === 'service') return host.performService(target, entry);
          return host.command(id, target, entry, live);
        }
      };
    }));
  }

  return { create, replies, vendorChoices, speechWorkspace, scripted, scrollPassage, protectChoices };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuDialogue;
