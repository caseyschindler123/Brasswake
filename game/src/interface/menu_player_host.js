
/* Live inputs stay with game.js. This bridge owns menu projections and frame sessions. */
const MenuPlayerHost = (() => {
  const ok = (extra = {}) => ({ status: 'ok', changes: [], ...extra });
  const rejected = reason => ({ status: 'rejected', changes: [], reason });
  const ownedPages = new Set(['bag.items', 'bag.kit', 'bag.item', 'bag.bait', 'bag.capacity', 'ledger.progress', 'ledger.circle', 'ledger.titles', 'journal', 'journal.active', 'journal.tasks', 'journal.detail', 'character', 'character.detail', 'character.review', 'character.loadout']);
  const ledgerSections = ['progress', 'lessons', 'sandbox', 'exams'];
  const commandTypes = new Set(['bag.action', 'bag.inspect', 'kit.action', 'kit.guide', 'ledger.practice', 'character.command', 'journal.follow', 'ledger.command']);

  function create(game) {
    const { ProfessionInventory, ProfessionKitView, FieldJournal, SqlMastery, Learning } = game.rules;
    const frames = new Map();
    let pending;
    const shell = () => game.shell();
    const owns = entry => ownedPages.has(entry?.pageId) || entry?.pageId?.startsWith('ledger.');
    const sameFrame = (left, right) => left && right && left.instanceId === right.instanceId &&
      left.pageId === right.pageId && left.section === right.section && left.actorId === right.actorId &&
      left.worldId === right.worldId && left.sessionId === right.sessionId;

    function available(entry) {
      const state = game.state();
      if (!state.actor || entry.actorId !== state.actor.uid || entry.worldId !== state.worldId) return false;
      if (state.boat && !state.actor.seen?.['intro.cargo'] &&
        entry.pageId === 'ledger.progress' && (entry.section ?? 'progress') !== 'progress') return false;
      if (entry.params?.kitId && !Object.hasOwn(ProfessionKitView.kits, entry.params.kitId)) return false;
      return game.available?.(entry, state) !== false;
    }

    function canAct() {
      const state = game.state();
      return state.actor && !state.actor.deathPending && !state.stale &&
        !state.ranked && !state.fighting && !state.question && !state.dungeon;
    }

    function enter(entry, contextual = false) {
      if (!canAct()) return rejected('This menu cannot open right now.');
      const current = shell().current();
      return contextual && current ? shell().push(entry) : shell().open(entry);
    }

    function frameData(entry) {
      let frame = frames.get(entry.instanceId);
      if (!frame) {
        frame = { activities: new Map(), mastery: new Map(), kitTab: undefined };
        frames.set(entry.instanceId, frame);
      }
      return frame;
    }

    function disposeFrame(entry) {
      const frame = frames.get(entry.instanceId);
      frames.delete(entry.instanceId);
      if (frame) for (const activity of frame.activities.values()) activity.dispose?.();
    }

    function workspace(kind, entry) {
      const frame = frameData(entry);
      if (frame.activities.has(kind)) return frame.activities.get(kind);
      const remembered = kind === 'mastery' && frames.get(entry.callerInstanceId)?.mastery;
      const circle = entry.params?.circle;
      const activity = kind === 'equipment' ? game.equipmentActivity(entry) :
        game.activity(kind, entry, remembered ? remembered.get(circle) : undefined);
      let mounted = false;
      let visible = false;
      const session = {
        id: 'player:' + entry.instanceId + ':' + kind,
        resume(slot) {
          if (slot) {
            if (!mounted) activity.mount(slot);
            else activity.attach(slot);
            mounted = true;
          }
          if (mounted && !visible) {
            visible = true;
            activity.resume?.();
          }
        },
        suspend(detach = false) {
          if (visible) activity.suspend?.();
          visible = false;
          if (mounted && detach) activity.detach();
        },
        refresh() {
          if (mounted && visible) {
            if (activity.refresh) activity.refresh();
            else if (kind === 'equipment') activity.resume?.();
          }
        },
        draftKey: () => activity.draftKey?.(),
        requestExit: request => activity.requestExit?.(request),
        dispose() {
          if (remembered && activity.snapshot) remembered.set(circle, activity.snapshot());
          activity.dispose?.();
        }
      };
      frame.activities.set(kind, session);
      return session;
    }

    function workspaceView(kind, entry) {
      const session = workspace(kind, entry);
      return {
        id: session.id, mount: slot => session.resume(slot),
        suspend: () => session.suspend(), resume: () => session.resume(), refresh: () => session.refresh(),
        dispose: () => session.suspend(true)
      };
    }

    function readKitSlots() {
      const { actor, worldId } = game.state();
      return Object.entries(ProfessionKitView.kits).map(([id, kit]) => {
        const tier = ProfessionInventory.view(actor, worldId, id).tier;
        const icon = tier && ['alchemy', 'crafting'].includes(id) ? 'workshop-' + id + '-' + tier : game.kitIcon?.(id);
        return { id, name: kit.name, tier, icon };
      });
    }

    function kitGroupArt(kitId, group) {
      return {
        ...group, items: (group.items ?? []).map(item => {
          const toolGroup = ['tools', 'active-tool'].includes(group.id);
          const fallback = String(item.id).startsWith('seed:') ? 'seed' :
            toolGroup && kitId === 'field' ? 'hammer' :
            toolGroup && kitId === 'taming' ? 'rod' : undefined;
          return { ...item, icon: game.kitItemIcon?.(kitId, item, group.id) ?? item.icon ?? fallback };
        })
      };
    }

    function readKit(id, entry) {
      if (!Object.hasOwn(ProfessionKitView.kits, id)) return null;
      const definition = ProfessionKitView.kits[id];
      const context = game.kitContext(id);
      const tier = ProfessionInventory.view(context.actor, context.worldId, id).tier;
      if (!tier) return { ...definition, tier, book: undefined };
      const model = game.kitAdapter(id)?.getKitView(id, context) ?? {};
      const [bookId, title, cover] = definition.book ?? [];
      const pages = bookId ? FieldJournal.leaves(context.actor)
        .filter(row => !row.read && row.book === bookId) : [];
      const limits = ProfessionInventory.view(context.actor, context.worldId, id).limits;
      const groups = (model.groups ?? []).map(group => {
        const projected = kitGroupArt(id, group);
        if (group.id === 'tools' && !group.capacity) {
          projected.capacity = { used: projected.items.length, max: limits.tools };
        }
        return projected;
      });
      const setup = (Array.isArray(model.setup) ? model.setup : model.setup ? [model.setup] : [])
        .map(group => kitGroupArt(id, group));
      if (pages.length) {
        groups.push({ id: 'pages', label: 'Loose pages', items: pages.map(row => ({
          id: 'leaf-' + row.code, name: row.entry.name, icon: 'scroll',
          actions: [{ id:'bind-page', label:'Add to Book', ref:row.code }]
        })) });
      }
      const book = bookId ? {
        id:bookId, title, owned:true, icon:'art/profession-books/' + cover + '.png'
      } : undefined;
      const bag=game.bag?.(entry);
      const stashed=(bag?.packed||[]).filter(row=>row.kitId===id);
      const stock=groups.filter(group=>['shared','supplies'].includes(group.id)).flatMap(group=>group.items);
      const slots=new Map(stock.map(item=>[item.id,item]));
      const extra=[];
      for(const row of stashed){
        const ref=JSON.stringify(['items',row.container,row.id]);
        const key=row.container==='farm'?'farmGoods/'+row.id:row.id==='tonic'?'tonics/tonics':
          'mats/'+({sigils:'sigil',hides:'hide'}[row.id]??row.id);
        const existing=id==='field'?slots.get(row.id):id==='taming'?
          stock.find(item=>item.id.startsWith('food:'+row.id+':')):slots.get(key);
        const item=existing??{id:ref,name:row.name,count:row.count,icon:row.icon};
        if(!existing)extra.push(item);
        const commands=item.actions||[];
        item.description=[item.description,row.description].filter(Boolean).join('\n');
        item.actions=[...commands,...(row.actions||[]).filter(a=>a.id!=='supply.consume'||!commands.some(c=>c.id==='workshop-drink'))
          .map(action=>({...action,packed:true})),{id:'unpack-stack',label:'Return to backpack',ref}];
        item.packed=row;
      }
      if(extra.length)groups.push({id:'stowed',label:'Packed supplies',items:extra,tabId:model.tabs?.[0]?.id});
      const tab = frames.get(entry.params?.sourceInstanceId ?? entry.instanceId)?.kitTab;
      return { ...definition, ...model, tier, setup, groups, book, activeTab: tab, gauge:bag?.kitWeights?.[id],
        placement:context.actor.kitLayouts?.[id],
        compartmentKit: ['fishing', 'field', 'taming'].includes(id) };
    }

    function readMastery() {
      const world = game.learningWorld();
      const available = game.masteryAllowed();
      const practiceReason = game.practiceReason?.() ||
        ((!game.state().ready || !canAct()) ? 'Independent practice is unavailable right now.' : undefined);
      const circles = game.masteryTopics.map((topic, circle) => {
        const household = SqlMastery.summary(world, circle);
        const learner = SqlMastery.learners(world).active;
        const study = learner ? SqlMastery.personal(world, circle) : household;
        return {
          ...household, topic, study, learner,
          concepts: Learning.CONCEPTS.filter(concept => concept.circle === circle).map(({id,title}) =>
            ({ id, title, ready: !study.missing.includes(id) }))
        };
      });
      return { available, practiceReason, circles, title: SqlMastery.title(world), titles: SqlMastery.titleRequirements };
    }

    function route(intent, entry) {
      if (!sameFrame(entry, shell().current())) return rejected('This menu has changed.');
      if (intent.type === 'section') return shell().selectSection(intent.section);
      if (intent.type === 'push') {
        if (intent.pageId === 'ledger.circle') frameData(entry);
        return shell().push({ pageId: intent.pageId, params: intent.params, ...(intent.section ? {section: intent.section} : {}) });
      }
      return rejected('Unknown menu destination.');
    }

    function refreshFocus(entry, actionId, targetId) {
      if (!sameFrame(entry, shell().current()) || !available(entry)) return;
      shell().refresh();
      frames.get(entry.instanceId)?.activities.get('equipment')?.refresh();
      game.focus?.(actionId, targetId);
    }

    function execute(intent, entry) {
      if (!commandTypes.has(intent.type) || !sameFrame(entry, shell().current()) ||
          !available(entry) || !canAct()) return rejected('This action is unavailable right now.');
      if (pending) return { status: 'busy', changes: [] };
      const actionId = intent.returnFocusAction ?? {
        'bag.inspect': 'bag.inspect', 'bag.action': 'bag.itemAction', 'kit.guide': 'bag.readGuide',
        'kit.action': entry.pageId === 'bag.item' ? 'bag.itemAction' : 'bag.kitAction',
        'ledger.practice': 'ledger.practice',
        'journal.follow': 'journal.follow', 'character.command': 'character.command', 'ledger.command': 'ledger.command'
      }[intent.type];
      const target = intent.returnFocusTarget ?? intent.returnFocusId ?? intent.bookId ??
        (intent.operation ? JSON.stringify([intent.operation, intent.ref ?? null]) : null);
      const onReturn = () => refreshFocus(entry, actionId, target);
      const marker = {};
      pending = marker;
      let result;
      const release = () => { if (pending === marker) pending = undefined; };
      const finish = value => {
        if (value === false) return rejected('This action is no longer available.');
        if (value?.status && value.status !== 'ok') return value;
        if (!value?.deferFocus && ['bag.action', 'kit.action', 'character.command', 'ledger.command'].includes(intent.type)) {
          onReturn();
        }
        return value?.status ? value : ok();
      };
      try {
        if (intent.type === 'kit.action' && !['bind-page','unpack-stack'].includes(intent.operation)) {
          const adapter = game.kitAdapter(intent.kitId);
          result = adapter?.act
            ? adapter.act({ id: intent.operation, ref: intent.ref }, game.kitContext(intent.kitId))
            : false;
        } else {
          result = game.command(intent, { entry, onReturn });
        }
        if (result?.then) {
          return Promise.resolve(result).then(finish, error => {
            game.feedback?.(error.message);
            return rejected(error.message);
          }).finally(release);
        }
        release();
        return finish(result);
      } catch (error) {
        release();
        throw error;
      }
    }

    const host = {
      available, route, execute, readMastery, readKitSlots, readKit,
      readTasks: game.tasks,
      readLedger: (pageId, params, entry) => game.ledger?.(pageId, params, entry),
      readJournal: (section, entry) => game.journalRecords?.(section, entry) ?? [],
      markRead: id => canAct() ? game.markJournalRead?.(id) : undefined,
      readCharacter: (section, entry) => game.character(section, entry),
      guardCharacter: (entry, request) => game.guardCharacter?.(entry, request),
      cancelReview: entry => frames.get(entry.instanceId)?.cancelTask,
      reviewCancel(id, entry) {
        if (!sameFrame(entry, shell().current()) || !canAct() || entry.pageId !== 'journal.detail' ||
            id && id !== entry.params?.recordId) return rejected('This quest has changed.');
        frameData(entry).cancelTask = id;
        refreshFocus(entry, id ? 'journal.keep' : 'journal.cancel', entry.params.recordId);
        return ok();
      },
      cancelTask(id, entry) {
        if (!sameFrame(entry, shell().current()) || !canAct() || !available(entry) ||
            entry.pageId !== 'journal.detail' || entry.params?.recordId !== id ||
            host.cancelReview(entry) !== id) return rejected('This quest has changed.');
        const result = game.cancelTask(id);
        if (result !== true) return rejected(typeof result === 'string' ? result : 'This quest has changed.');
        return shell().back();
      },
      trackTask(id, entry, target) {
        if (!sameFrame(entry, shell().current()) || !available(entry) || !canAct()) {
          return rejected('This task directory is unavailable.');
        }
        if (!game.selectTask(id)) return rejected('Task selection could not be saved.');
        if (entry.pageId !== 'journal.detail') {
          refreshFocus(entry, id === false ? 'journal.inspect' : 'journal.untrack', target);
          return ok();
        }
        if (id !== false) {
          const result = shell().back();
          if (result.status !== 'ok') return result;
          return shell().current()?.callerInstanceId ? shell().back() : shell().close();
        }
        refreshFocus(entry, 'journal.track', target);
        return ok();
      },
      carryView: entry => game.carryView(entry),
      readBag(entry) {
        const bag = game.bag(entry);
        const actor = game.state().actor;
        const inv = actor.inv ?? [];
        const owned = new Map(inv.map(item => [String(item.id), item]));
        const items = (bag.items ?? []).map(row => {
          const gear = row.container === 'gear' && owned.get(row.id);
          return gear ? { ...row, trophy: !!gear.trophy, instanceId: gear.id, gearSlot: gear.slot } : row;
        });
        return { ...bag, items };
      },
      workspace, workspaceView,
      equipmentWorkspace: entry => game.equipmentActivity ? workspaceView('equipment', entry) : undefined,
      guardWorkspace(entry, request) {
        const activities = frames.get(entry.instanceId)?.activities;
        if (!activities) return;
        const sessions = request.operation === 'section'
          ? [activities.get(entry.section)] : [...activities.values()];
        const decisions = sessions.map(session => session?.requestExit(request)).filter(Boolean);
        const blocked = decisions.find(decision => decision.status === 'blocked');
        if (blocked) return blocked;
        const confirmations = decisions.filter(decision => decision.status === 'confirm');
        if (confirmations.length === 1) return confirmations[0];
        if (confirmations.length) return {
          status: 'confirm', key: JSON.stringify(confirmations.map(decision => decision.key)),
          reason: confirmations.map(decision => decision.reason).join('\n')
        };
      },
      selectKitTab(id, entry) {
        if (!sameFrame(entry, shell().current())) return rejected('This kit has changed.');
        frameData(entry).kitTab = id;
        refreshFocus(entry, 'bag.kitTab', id);
        return ok();
      }
    };

    const journalModule = typeof MenuJournal === 'undefined' ? require('./menu_journal') : MenuJournal;
    const characterModule = typeof MenuCharacter === 'undefined' ? require('./menu_character') : MenuCharacter;
    const journal = { create: () => journalModule.create(host) };


    return {
      host, journal, owns, disposeFrame,
      character: game.character ? { create: () => characterModule.create(host) } : undefined,
      openCharacter: section => enter({ pageId: 'character', section }),
      openDevelopment: () => enter({ pageId: 'character', section: 'skills', params: { development: true } }),
      openLoadout: (slot, section) => enter({ pageId: 'character.loadout', section, params: { slot } }, true),
      refresh: () => shell().refresh(),
      openBag: () => enter({ pageId: 'bag.items' }),
      openKit: kitId => enter({ pageId: 'bag.kit', params: { kitId } }, true),
      openLedger: (section = 'progress') => ledgerSections.includes(section)
        ? enter({ pageId: 'ledger.progress', section }) : rejected('Unknown Ledger section.'),
      openSandboxReference(pageId) {
        const current = shell().current();
        if (!canAct() || current?.pageId !== 'ledger.progress' || current.section !== 'sandbox' ||
            !['ledger.help', 'ledger.sandbox.tables'].includes(pageId)) {
          return rejected('Open Sandbox first.');
        }
        return shell().push({ pageId, params: { source: 'sandbox' } });
      },
      openDojoLessons(regionId, specialistId) {
        if (!Number.isInteger(regionId) || regionId < 1 || regionId > 8) return rejected('Unknown monastery.');
        const pageId = specialistId ? 'ledger.lessons.specialist' : 'ledger.lessons.dojo';
        return enter({ pageId, params: { regionId, recordId: specialistId } }, true);
      },
      openExam(exam) {
        return ['800', '820'].includes(exam)
          ? enter({ pageId: 'ledger.exams.areas', params: { recordId: exam } }, true)
          : rejected('Unknown exam.');
      },
      openJournal() {
        return enter({ pageId: 'journal' }, true);
      },
      readStoryRecord(recordId) {
        if (!canAct() || !host.readJournal('story').some(record => record.id === recordId)) {
          return rejected('This Journal entry is unavailable.');
        }
        return enter({ pageId: 'journal.detail', params: { sourceSection: 'story', recordId } }, true);
      },
      openDailyDrills() {
        return enter({ pageId: 'ledger.lessons.drillList' }, true);
      },
      openTasks(taskId) {
        const pageId = taskId ? 'journal.active' : 'journal.tasks';
        const result = shell().current()?.pageId === pageId ? shell().refresh() : enter({ pageId }, true);
        if (result?.status === 'ok' && taskId) {
          game.focus?.('journal.inspect', taskId);
        }
        return result;
      }
    };
  }

  // Wrap an existing gameplay subtree without recreating its editor or listeners.
  function retainActivity(root, hooks = {}) {
    return {
      ...hooks,
      mount: slot => { slot.append(root); hooks.mount?.(root); },
      attach: slot => slot.append(root),
      detach: () => root.remove(),
      dispose: () => { hooks.dispose?.(); root.remove(); }
    };
  }

  return { create, retainActivity };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuPlayerHost;
