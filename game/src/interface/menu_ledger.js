
/* Ledger views project the existing household mastery and SQL activity owners. */
const MenuLedger = (() => {
  const exampleLabels = Object.freeze({
    customers:'Customers', vendors:'Vendors', items:'Items', stock:'Movements', invoices:'Invoices'
  });
  const sandboxExamples = Object.freeze({
    customers: 'SELECT "No.", Name FROM Customer ORDER BY Name, "No."',
    vendors: 'SELECT * FROM Vendor',
    items: 'SELECT "No.", Description FROM Item',
    stock: 'SELECT "Item No.", SUM(Quantity) AS units FROM "Item Ledger Entry" GROUP BY "Item No."',
    invoices: 'SELECT * FROM "Sales Invoice Header"'
  });
  const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const sections = [
    ['progress', 'Progress'], ['lessons', 'Lessons'], ['sandbox', 'Sandbox'], ['exams', 'Exams']
  ].map(([id, label]) => ({ id, label, actionId: 'ledger.section' }));
  const action = (id, label, role = 'secondary', destination) => ({
    id, label, role, command: id, ...(destination ? { destination } : {})
  });
  const rejected = reason => ({ status: 'rejected', changes: [], reason });
  const circleLabel = number => 'Circle ' + numerals[number];
  const rate = record => record.automaticPercent + '% automatic';
  const bonus = record => '+' + record.bonusPercent + '% available bonus';
  const locked = 'Finish your opening lessons to begin independent mastery practice.';

  function nextStep(record) {
    if (record.recommendation) return record.recommendation;
    if (record.mastered) return 'Mastered';
    if (record.requiredPercent === 20 && !record.conceptGate) {
      return 'Complete concept coverage for 100% automatic.';
    }
    if (record.improvement) {
      const { answers, automaticPercent } = record.improvement;
      return answers + ' more correct first ' + (answers === 1 ? 'answer' : 'answers in a row') +
        ' for ' + automaticPercent + '% automatic.';
    }
    return 'Practise this Circle’s concepts.';
  }

  function conceptProgress(concept) {
    if (concept.ready) return 'Ready';
    if (!Number.isInteger(concept.correct)) return undefined;
    return Math.min(concept.correct, 3) + '/3 correct · ' + Math.min(concept.datasets, 2) +
      '/2 datasets · ' + Math.min(concept.forms, 2) + '/2 structures';
  }

  function practice(concept, reason, role, compact = false) {
    const label = 'Practice · ' + concept.title;
    return {
      id: 'ledger.practice', label: compact ? 'Practice' : label,
      accessibleLabel: [label, conceptProgress(concept)].filter(Boolean).join(' · '),
      targetId: concept.id, role, command: 'ledger.practice',
      enabled: !reason, reason
    };
  }


  function focusCircle(mastery) {
    return mastery.circles.find(record => record.circle === mastery.title.prefix + 1 && !record.mastered);
  }

  function nextConcept(record) {
    return record?.concepts.find(concept => !concept.ready) ?? record?.concepts[0];
  }

  const routes = {
    'ledger.progress.skills': { title: 'Character SQL skills', next: ['ledger.progress.skill'] },
    'ledger.progress.skill': { title: 'SQL skill details' },
    'ledger.lessons.intro': { title: 'First SQL lesson', parents: ['lessons'], workspace: 'first-sql-reference' },
    'ledger.lessons.reader': { title: 'Lesson', parents: ['lessons'], next: ['ledger.lessons.practice', 'ledger.lessons.history'] },
    'ledger.lessons.history': { title: 'Lesson history', next: ['ledger.lessons.history'] },
    'ledger.lessons.dojo': { title: 'Dojo practice', entryPoints: ['dojo.learn'], parents: ['lessons'], next: ['ledger.lessons.specialist', 'ledger.lessons.reader'] },
    'ledger.lessons.specialist': { title: 'Specialist practice', entryPoints: ['student'], next: ['ledger.lessons.reader'] },
    'ledger.lessons.practice': { title: 'Guided practice', workspace: 'guided-lesson' },
    'ledger.lessons.drillList': { title: 'Daily drills', entryPoints: ['board'], parents: ['lessons'], next: ['ledger.lessons.drill', 'ledger.lessons.feedback'] },
    'ledger.lessons.drill': { title: 'Daily drill', workspace: 'daily-drill', next: ['ledger.lessons.feedback'] },
    'ledger.lessons.feedback': { title: 'Drill feedback' },
    'ledger.sandbox.tables': { title: 'Tables', parents: ['sandbox'], next: ['ledger.sandbox.table'] },
    'ledger.sandbox.table': { title: 'Table reference', workspace: 'table-reference' },
    'ledger.exams.areas': { title: 'Exam areas', parents: ['exams'], next: ['ledger.exams.practice', 'ledger.exams.feedback'] },
    'ledger.exams.practice': { title: 'Exam practice', next: ['ledger.exams.feedback'] },
    'ledger.exams.feedback': { title: 'Exam feedback' },
    'ledger.help': { title: 'SQL help', parents: ['sandbox', 'lessons'] }
  };
  const ownerCommands = new Set(['lesson.learn', 'lesson.practice', 'lesson.dojo', 'drill.prepare', 'drill.begin',
    'lesson.watch', 'exam.start', 'exam.answer', 'exam.reference']);
  const linkId = pageId => 'open.' + pageId;
  const examSelect = action('ledger.examSelect', 'Select answer');
  const examSubmit = action('ledger.examSubmit', 'Submit answer', 'primary');
  const commandAction = action('ledger.command', 'Continue', 'primary');

  function create(host) {
    const readRoute = entry => host.readLedger?.(entry.pageId, entry.params ?? {}, entry);
    const allowed = entry => host.available(entry) && (!routes[entry.pageId] || readRoute(entry) != null);
    const workspace = (kind, entry) => {
      // The host keeps this activity's session by actor, world and route identity.
      if (host.workspaceView) return host.workspaceView(kind, entry);
      const session = host.workspace(kind, entry);
      return { id: session.id, mount: slot => session.resume(slot), dispose: () => session.suspend() };
    };

    function links(model, destinations) {
      const rows = (model.rows ?? []).filter(row => destinations.includes(row.destination));
      return rows.map(row => ({
        id: row.id, label: row.label, note: row.note, count: row.count, group: row.group,
        enabled: !row.reason, reason: row.reason, actionId: linkId(row.destination)
      }));
    }

    let examSelection;
    function examOffer(entry, model) {
      if (entry.pageId !== 'ledger.exams.practice') return null;
      const commands = (model?.commands ?? []).filter(command => command.operation === 'exam.answer');
      if (!commands.length) return null;
      const serial = commands[0].ref.serial;
      const id = JSON.stringify([entry.instanceId, entry.params?.recordId, serial]);
      const target = command => serial + ':' + command.id;
      return { id, commands, target };
    }

    function routeView(entry, route) {
      const model = readRoute(entry);
      if (!model) return { message: 'This SQL activity is unavailable.' };
      const commands = (model.commands ?? []).filter(command => ownerCommands.has(command.operation) && command.operation !== 'exam.answer');
      const actions = commands.map(command => ({
        id: commandAction.id, targetId: command.id, label: command.label,
        enabled: !command.reason, reason: command.reason, primary: command.primary
      }));
      const rows = links(model, route.next ?? []);
      const practicePicker = ['ledger.lessons.dojo', 'ledger.lessons.specialist'].includes(entry.pageId);
      const shortPicker = practicePicker && rows.length + actions.length <= 6;
      const choices = shortPicker || model.actionLayout === 'choices';
      const exam = examOffer(entry, model);
      if (exam) {
        const selected = examSelection?.group === exam.id &&
          exam.commands.find(command => !command.reason && exam.target(command) === examSelection.target);
        const reason = exam.commands[0].reason;
        return {
          title: model.title ?? route.title, subtitle: model.subtitle, summary: model.summary,
          surface: 'exam-answers',
          singleSelect: {
            key: exam.id, label: 'Choose one answer', actionId: examSelect.id,
            selected: selected ? exam.target(selected) : undefined,
            options: exam.commands.map(command => ({
              id: exam.target(command), label: command.label, disabled: Boolean(command.reason)
            }))
          },
          dock: { actions: [{ ...examSubmit, targetId: exam.id, enabled: Boolean(selected),
            reason: reason || 'Choose one answer first.', showReason: Boolean(reason) }] }
        };
      }
      if (entry.pageId === 'ledger.exams.practice') examSelection = undefined;
      return {
        title: model.title ?? route.title, subtitle: model.subtitle, summary: model.summary, details: model.details,
        ...(shortPicker ? { layout: 'sheet', surface: 'conversation' } : {}),
        listKind: 'catalogue', rows,
        workspace: route.workspace && model.workspace !== false ? workspace(route.workspace, entry) : undefined,
        actions: choices ? actions : undefined, actionLayout: choices ? 'choices' : undefined,
        dock: !choices && actions.length ? { actions } : undefined,
        message: model.message
      };
    }

    function view(entry) {
      const route = routes[entry.pageId];
      if (route) return routeView(entry, route);
      const section = entry.pageId === 'ledger.progress' ? entry.section ?? 'progress' : entry.pageId.slice(7);
      if (['lessons', 'sandbox', 'exams'].includes(section)) {
        const model = readRoute({ ...entry, params: { section } });
        const destinations = Object.entries(routes).filter(([, record]) => record.parents?.includes(section))
          .map(([id]) => id);
        return {
          section,
          surface: section === 'sandbox' && model?.editorOpen ? 'workbench' : undefined,
          workspace: section === 'sandbox' ? workspace(section, entry) : undefined,
          message: section !== 'sandbox' && !model ? 'This Ledger section is unavailable.' : undefined,
          summary: model?.summary,
          rows: model ? links(model, destinations) : undefined,
          listKind: model ? 'catalogue' : undefined,
          ...(section === 'sandbox' ? { actionLayout:'bar', actions: [
            action('ledger.tables', 'Browse tables'),
            { id:'ledger.sandboxEditor', label:model?.editorOpen === false ? 'Write SQL' : 'Hide editor',
              pressed:model?.editorOpen !== false },
            ...(model?.editorOpen === false ? Object.keys(sandboxExamples).map(id => ({
              id:'ledger.sandboxExample', targetId:id, label:exampleLabels[id], accessibleLabel:'Run ' + id
            })) : [])
          ] } : {})
        };
      }
      const mastery = host.readMastery(entry);
      if (!mastery.available && section==='progress' && sections.every(item =>
        item.id==='progress' || !host.available({ ...entry, section:item.id }))) {
        return { section, overviewOnly:true, subtitle:'Your first spell',
          summary:'Tamsin will show you how to cast a spell on deck.',
          details:'After that, open Lessons to review what you learned or Sandbox to try a spell of your own.',
          message:'Tap × to return to the deck.' };
      }
      if (!mastery.available) return { ...(section === 'progress' ? { section } : {}), message: mastery.reason || locked };
      if (section === 'titles') {
        const title = mastery.title;
        const titleProgress = title.next
          ? 'Next: ' + title.next + (title.nextThrough < 0 ? ' with one qualifying answer.' :
            ' by mastering through ' + circleLabel(title.nextThrough) + '.')
          : 'Highest household title earned.';
        return {
          summary: title.current + ' · ' + title.count + '/9 mastered. ' + titleProgress,
          details: 'Tries shows how many first answers counted for your household. Guided lessons do not count.\n' +
            'Recent shows how often you were right in your last 20 tries. Streak counts correct answers in a row. 20+ means at least 20.\n' +
            'Actions shows how many offensive actions a correct answer unlocks. Learn at a monastery, then practice here without help. Each Circle keeps its own balance.\n\n' +
            (mastery.titles ?? []).map(({ name, through }) =>
            name + ' · ' + (through < -1 ? 'Starting title' :
              through < 0 ? 'First qualifying attempt' : 'Master through ' + circleLabel(through))).join('\n')
        };
      }
      if (section === 'circle') {
        const record = mastery.circles.find(candidate => candidate.circle === entry.params?.circle);
        if (!record) return { message: 'This Circle is unavailable.' };
        const accuracy = record.recentAttempts
          ? record.recentCorrect + ' of ' + record.recentAttempts + ' · ' +
            record.accuracy.toLocaleString('en', { maximumFractionDigits: 1 }) + '%'
          : 'No qualifying answers yet';
        const intro = record.beginner;
        const concept = record.mastered ? undefined : nextConcept(record);
        const readiness = concept && conceptProgress(concept);
        return {
          title: circleLabel(record.circle) + ' · ' + record.topic,
          subtitle: record.stage ? record.stage + ' · ' + record.allowance + ' offensive actions' : rate(record) + ' · ' + bonus(record),
          summary: nextStep(record),
          details: [
            'Qualifying attempts: ' + record.attempts + ' · Recent accuracy: ' + accuracy,
            'Concepts ready: ' + record.readyCount + ' of ' + record.conceptCount,
            record.legacy && 'Your original award is permanent. You can still verify the new skills.',
            record.mastered && Number.isFinite(record.masteredAt) &&
              'Permanently mastered ' + new Date(record.masteredAt).toLocaleDateString() + '.',
            intro && ('Named columns: ' + intro.named + ' of 2 tables · Every column: ' + intro.all + ' of 2 tables')
          ].filter(Boolean).join('\n'),
          note: readiness && (concept.title + ' · ' + readiness),
          dock: record.concepts.length ? {
            actions: record.concepts.map(concept => practice(concept, mastery.practiceReason ?? concept.reason, 'primary'))
          } : undefined,
          workspaceLabel: 'Mastery calculations',
          workspace: workspace('mastery', entry)
        };
      }
      const next = focusCircle(mastery);
      const concept = nextConcept(next);
      const skills = readRoute({ ...entry, pageId: 'ledger.progress.skills', params: {} });
      const dockActions = [
        ...(concept ? [practice(concept, mastery.practiceReason ?? concept.reason, 'primary', true)] : []),
        ...(skills ? [action('ledger.skills', 'Character SQL skills')] : [])
      ];
      return {
        section: 'progress', listKind: 'progress',
        masteryHeaders: ['Circle', 'Tries', 'Recent', 'Streak', 'Actions'],
        rows: mastery.circles.map(record => {
          const status = record.mastered ? 'Mastered' : record.started ? 'In progress' : 'Unattempted';
          const accuracy = record.recentAttempts ? Math.round(record.accuracy) + '%' : '—';
          const streak = record.recentStreak + (record.streakCapped ? '+' : '');
          const power = record.allowance != null ? String(record.allowance) : record.mastered ? '100%' : record.started ? record.automaticPercent + '%' : 'New';
          return {
            id: 'circle-' + record.circle,
            label: (record.circle === 0 ? '0' : numerals[record.circle]) + ' · ' + record.topic,
            accessibleLabel: [circleLabel(record.circle), record.topic, record.attempts + ' tries',
              record.started ? accuracy + ' recent accuracy' : '', 'Streak ' + streak, record.allowance ? power+' offensive actions' : rate(record), record.stage || status].filter(Boolean).join(' · '),
            masteryCells: [String(record.attempts), accuracy, streak, power],
            actionId: 'ledger.circle'
          };
        }),
        actions: mastery.titles?.length ? [{id:'ledger.titles', label:'?', accessibleLabel:'SQL mastery and household titles', passageControl:true}] : [],
        actionLayout: 'list',
        dock: dockActions.length ? { summary: concept?.title, actions: dockActions } : undefined
      };
    }

    function dispatch(actionId, targetId, entry) {
      const page = pages.find(candidate => candidate.id === entry.pageId);
      if (!page?.actions.some(candidate => candidate.id === actionId)) return rejected('Unknown Ledger action.');
      if (!allowed(entry)) return rejected('This Ledger page is unavailable.');
      if (actionId === 'ledger.section') {
        const section = sections.find(candidate => candidate.id === targetId);
        if (!section) return rejected('Unknown Ledger section.');
        if (!allowed({ ...entry, section: section.id })) {
          return rejected('This Ledger section is unavailable.');
        }
        return host.route({ type: 'section', section: section.id }, entry);
      }
      if (actionId === 'ledger.sandboxEditor' || actionId === 'ledger.sandboxExample') {
        if (entry.pageId !== 'ledger.progress' || entry.section !== 'sandbox' ||
            actionId === 'ledger.sandboxExample' && !Object.hasOwn(sandboxExamples,targetId))
          return rejected('Open Sandbox first.');
        return host.execute({ type:'ledger.command',
          operation:actionId === 'ledger.sandboxEditor' ? 'sandbox.editor' : 'sandbox.example',
          ref:targetId, returnFocusAction:actionId, returnFocusId:targetId ?? '' },entry);
      }
      if (actionId === 'ledger.tables') {
        if (entry.section !== 'sandbox') return rejected('Open Sandbox first.');
        const tableEntry = { ...entry, pageId: 'ledger.sandbox.tables', params: {} };
        if (!readRoute(tableEntry)) return rejected('The table catalogue is unavailable.');
        return host.route({ type: 'push', pageId: tableEntry.pageId }, entry);
      }
      if (actionId.startsWith('open.')) {
        const current = routes[entry.pageId] ? readRoute(entry) : readRoute({ ...entry, params: { section: entry.section } });
        const row = current?.rows?.find(candidate => candidate.id === targetId && linkId(candidate.destination) === actionId);
        if (!row || row.reason) return rejected(row?.reason || 'This SQL activity has changed.');
        return host.route({ type: 'push', pageId: row.destination,
          params: { ...row.params, recordId: row.recordId ?? row.id } }, entry);
      }
      if (actionId === examSelect.id || actionId === examSubmit.id) {
        const exam = examOffer(entry, readRoute(entry));
        if (!exam) return rejected('This exam answer has changed.');
        const selecting = actionId === examSelect.id;
        const target = selecting ? targetId :
          exam.id === targetId && examSelection?.group === exam.id ? examSelection.target : null;
        const command = exam.commands.find(candidate => exam.target(candidate) === target);
        if (!command || command.reason) return rejected(command?.reason || 'This exam answer has changed.');
        if (selecting) {
          examSelection = { group: exam.id, target };
          return { status: 'ok' };
        }
        return host.execute({ type: 'ledger.command', operation: command.operation, ref: command.ref,
          recordId: entry.params?.recordId, returnFocusId: exam.id }, entry);
      }
      if (actionId === commandAction.id) {
        const command = readRoute(entry)?.commands?.find(candidate => candidate.id === targetId);
        if (!command || !ownerCommands.has(command.operation) || command.operation === 'exam.answer' || command.reason) {
          return rejected(command?.reason || 'This SQL action has changed.');
        }
        return host.execute({ type: 'ledger.command', operation: command.operation, ref: command.ref,
          recordId: entry.params?.recordId, returnFocusId: command.id }, entry);
      }
      if (entry.pageId === 'ledger.progress' && entry.section && entry.section !== 'progress') return rejected('Open Progress first.');
      if (actionId === 'ledger.skills') {
        const skills = { ...entry, pageId: 'ledger.progress.skills', params: {} };
        if (!readRoute(skills)) return rejected('Character SQL skills are unavailable.');
        return host.route({ type: 'push', pageId: skills.pageId }, entry);
      }
      const mastery = host.readMastery(entry);
      if (!mastery.available) return rejected(mastery.reason || locked);
      if (actionId === 'ledger.titles') {
        if (!mastery.titles?.length) return rejected('Household titles are unavailable.');
        return host.route({ type: 'push', pageId: 'ledger.titles' }, entry);
      }
      if (actionId === 'ledger.circle') {
        const record = mastery.circles.find(candidate => 'circle-' + candidate.circle === targetId);
        if (!record) return rejected('This Circle is unavailable.');
        return host.route({
          type: 'push', pageId: 'ledger.circle', params: { circle: record.circle }, returnFocusId: targetId
        }, entry);
      }
      const record = entry.pageId === 'ledger.circle'
        ? mastery.circles.find(candidate => candidate.circle === entry.params?.circle) : focusCircle(mastery);
      const concept = entry.pageId === 'ledger.circle'
        ? record?.concepts.find(candidate => candidate.id === targetId) : nextConcept(record);
      const reason = mastery.practiceReason ?? concept?.reason;
      if (!concept || concept.id !== targetId || reason) return rejected(reason || 'This practice is unavailable.');
      return host.execute({
        type: 'ledger.practice', circle: record.circle, conceptId: concept.id,
        returnFocusId: targetId
      }, entry);
    }

    const base = {
      owner: 'F', family: 'report', provider: view, availability: allowed,
      exitPolicy: { close: 'scene' },
      states: ['new', 'inProgress', 'locked', 'eligible', 'capped'],
      fixtures: ['ledger.new', 'ledger.inProgress', 'ledger.locked', 'ledger.eligible', 'ledger.capped']
    };
    const pages = [
      {
        ...base, id: 'ledger.progress', title: 'Ledger', sections,
        entryPoints: ['hud.ledger', 'guide.ledger', 'ledger.lessons', 'ledger.sandbox', 'ledger.exams'],
        actions: [action('ledger.section', 'Section', 'section'),
          action('ledger.circle', 'Circle details', 'secondary', 'ledger.circle'),
          action('ledger.practice', 'Practice', 'primary'), action('ledger.tables', 'Browse tables'),
          action('ledger.sandboxEditor', 'Write SQL'), action('ledger.sandboxExample', 'Run example'),
          action('ledger.titles', 'Household titles', 'secondary', 'ledger.titles'),
          action('ledger.skills', 'Character SQL skills', 'secondary', 'ledger.progress.skills'),
          ...Object.entries(routes).filter(([, route]) => route.parents)
            .map(([id, route]) => action(linkId(id), route.title, 'secondary', id))],
        inputMode: 'workspace', slots: ['details', 'dock', 'workspace'],
        exitPolicy: { close: 'guarded', guard: (entry, context) => host.guardWorkspace(entry, context) }
      },
      {
        ...base, id: 'ledger.titles', title: 'SQL mastery', entryPoints: ['ledger.titles'],
        sections: [], actions: [], inputMode: 'menu', slots: ['details']
      },
      {
        ...base, id: 'ledger.circle', title: 'Circle details', entryPoints: ['ledger.circle'],
        sections: [], actions: [action('ledger.practice', 'Practice', 'primary')],
        inputMode: 'workspace', slots: ['details', 'dock', 'workspace']
      }
    ];
    for (const [id, route] of Object.entries(routes)) {
      pages.push({
        ...base, id, title: route.title, entryPoints: [linkId(id), ...(route.entryPoints ?? [])], sections: [],
        family: route.workspace ? 'activity' : 'report',
        inputMode: route.workspace ? 'workspace' : 'menu',
        slots: route.workspace ? ['details', 'dock', 'workspace'] : ['details', 'dock'],
        actions: [commandAction, ...(id === 'ledger.exams.practice' ? [examSelect, examSubmit] : []), ...(route.next ?? []).map(destination =>
          action(linkId(destination), routes[destination].title, 'secondary', destination))],
        exitPolicy: route.workspace ? { close: 'guarded', guard: (entry, request) => host.guardWorkspace(entry, request) }
          : base.exitPolicy
      });
    }
    return { pages, view, dispatch };
  }

  return { create, sandboxExamples };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuLedger;
