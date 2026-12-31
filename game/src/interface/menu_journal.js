
/* The Journal owns task tracking, story records and discoveries. */
const MenuJournal = (() => {
  const sections = [['active', 'Active'], ['completed', 'Completed'], ['story', 'Unusual Findings'], ['discoveries', 'Discoveries']]
    .map(([id, label]) => ({ id, label, actionId: 'journal.section' }));
  const directories = ['journal', 'journal.active', 'journal.tasks'];
  const ownerNote = 'I saw this pattern in my dreams.\nWhat does it mean? Where is the end?\nI marked the way out last night. Why is it gone?';
  const reject = reason => ({ status: 'rejected', changes: [], reason });
  const action = (id, label, role, destination) => ({ id, label, role, command: id,
    ...(destination ? { destination } : {}) });

  function create(host) {
    let revealTask;
    function records(entry) {
      const source = entry.params?.sourceSection ?? entry.section ?? 'active';
      if (source === 'story' || source === 'discoveries') return host.readJournal(source, entry);
      const { rows, selected } = host.readTasks();
      const completed = source === 'completed';
      const groups = new Map();
      for (const task of rows.filter(task => task.status === (completed ? 'complete' : 'active'))) {
        const group = completed ? 'Completed' : task.taskId === selected?.taskId ? 'Tracking' : task.group || 'First day';
        if (!groups.has(group)) groups.set(group, []);
        groups.get(group).push({ ...task, group });
      }
      return [...(groups.get('Tracking') ?? []),
        ...[...groups].filter(([group]) => group !== 'Tracking').flatMap(([,tasks]) => tasks)].map(task => ({
        id: task.taskId, label: task.action, group: task.group,
        selected: task.taskId === selected?.taskId,
        note: task.progress && task.progress.label + ' · ' + task.progress.current + '/' + task.progress.total,
        details: task.details, cancelNote: task.cancelNote,
        trackable: task.status !== 'complete',
        destination: task.destination
      }));
    }

    const tracking = record => ({ id: record.selected ? 'journal.untrack' : 'journal.track',
      label: record.selected ? 'Untrack' : 'Track', targetId: record.id,
      accessibleLabel: (record.selected ? 'Untrack ' : 'Track ') + record.label });

    function view(entry = {}) {
      const available = records(entry);
      const reveal = revealTask && revealTask.entry === entry.instanceId ? revealTask.id : undefined;
      if (reveal) revealTask = undefined;
      if (entry.pageId === 'journal.detail') {
        const record = available.find(candidate => candidate.id === entry.params?.recordId);
        if (!record) return { message: 'This journal entry is unavailable.' };
        if (record.cancelNote && host.cancelReview?.(entry) === record.id) {
          return { title: 'Cancel quest?', summary: record.label, details: record.cancelNote,
            dock: {actions: [
              {id:'journal.keep', label:'Keep quest', targetId:record.id},
              {id:'journal.confirm', label:'Cancel quest', targetId:record.id}
            ]} };
        }
        const actions = record.trackable ? [{
          id: record.selected ? 'journal.untrack' : 'journal.track',
          label: record.selected ? 'Untrack' : 'Track', targetId: record.id
        }] : [];
        if (record.destination) actions.push({ id: 'journal.follow', label: 'Go to task', targetId: record.id });
        if (record.cancelNote) actions.push({id:'journal.cancel', label:'Cancel quest', targetId:record.id});
        return { title: record.label, summary: record.note, details: record.details, detailIcon: record.icon, drawings: record.drawings,
          dock: actions.length ? { actions } : undefined };
      }
      const section = entry.section ?? 'active';
      const drawing = section === 'story' ? available.find(row => row.id === 'field-tracing')?.drawings?.[0] : null;
      return {
        section, listKind: 'catalogue',
        note: section === 'story' ? ownerNote : undefined,
        drawings: section === 'story' ? [drawing ?? {tracing:true,path:'',description:'A faint circular mark on the paper.'}] : undefined,
        collapsibleGroups: available.some(row => row.trackable != null),
        rows: available.filter(record => section !== 'story' || record.id !== 'field-front').map(record => ({
          id: record.id, label: record.label, note: record.note, group: record.group, selected: record.selected,
          icon: record.icon, actionId: 'journal.inspect', groupOpen: record.id === reveal, inlineActions: record.trackable ? [tracking(record)] : undefined
        })),
        message: available.length || section === 'story' ? undefined :
          section === 'active' ? 'No active quests.' : section === 'completed' ? 'No completed quests.' : 'No maps or marks found yet.'
      };
    }

    function dispatch(id, target, entry) {
      if (!host.available(entry)) return reject('This Journal is unavailable.');
      const record = records(entry).find(row => row.id === target);
      if (!record) return reject('This journal entry has changed.');
      if (id === 'journal.inspect' && directories.includes(entry.pageId)) {
        if (entry.section==='story' && host.markRead?.(record.id)===false)
          return reject('Could not save your place. Try again.');
        return host.route({ type: 'push', pageId: 'journal.detail',
          params: { sourceSection: entry.section ?? 'active', recordId: record.id } }, entry);
      }
      const detail = entry.pageId === 'journal.detail' && entry.params?.recordId === target;
      if (!detail && !directories.includes(entry.pageId)) return reject('Open the entry first.');
      if (detail && record.cancelNote) {
        if (host.cancelReview(entry) === target) {
          if (id === 'journal.keep') return host.reviewCancel(null, entry);
          if (id === 'journal.confirm') return host.cancelTask(target, entry);
          return reject('Review the quest first.');
        }
        if (id === 'journal.cancel') return host.reviewCancel(target, entry);
      }
      if (detail && id === 'journal.follow' && record.destination) {
        return host.execute({ type: 'journal.follow', ref: record.destination, taskId: target }, entry);
      }
      if (!record.trackable || id !== (record.selected ? 'journal.untrack' : 'journal.track')) {
        return reject('This task has changed.');
      }
      if (!detail) revealTask = {entry:entry.instanceId,id:target};
      const result = host.trackTask(id === 'journal.track' ? target : false, entry, target);
      if (result?.status !== 'ok') revealTask = undefined;
      return result;
    }

    const base = {
      owner: 'F', family: 'directory', availability: entry => host.available(entry), provider: view,
      inputMode: 'menu', exitPolicy: { close: 'scene' },
      states: ['active', 'complete', 'empty'], fixtures: ['journal.tracking', 'journal.empty']
    };
    const read = action('journal.inspect', 'Read', 'secondary', 'journal.detail');
    const tabs = action('journal.section', 'Section', 'section');
    const controls = [action('journal.track', 'Track', 'secondary'), action('journal.untrack', 'Untrack', 'secondary')];
    return { view, dispatch, pages: [
      ...directories.map(id => ({
        ...base, id, title: 'Quests',
        entryPoints: id === 'journal' ? ['journal', 'hud.journal'] :
          id === 'journal.active' ? ['journal.active', 'hud.trackedTask'] : ['journal.tasks'],
        sections, slots: ['details'], actions: [tabs, read, ...controls]
      })),
      { ...base, id: 'journal.detail', title: 'Journal entry', entryPoints: ['journal.inspect', 'page', 'ltable'],
        sections: [], slots: ['details', 'dock'], actions: [
          action('journal.track', 'Track', 'primary'), action('journal.untrack', 'Untrack', 'secondary'),
          action('journal.follow', 'Go to task', 'secondary'),
          action('journal.cancel','Cancel quest','secondary'), action('journal.keep','Keep quest','primary'),
          action('journal.confirm','Cancel quest','secondary')
        ] }
    ] };
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuJournal;
