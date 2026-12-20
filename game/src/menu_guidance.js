/* First-day activity selection and letters. Opening a page only reads the current step. */
const MenuGuidance = (() => {
  function create(host) {
    return host.bind('G', [
      {
        id: 'dialogue.activity', title: 'Choose an activity', family: 'directory',
        entryPoints: ['guide-activity', 'reid-activity'], fixtures: ['M020'], states: ['intro', 'available', 'unavailable'],
        actions: [['activity', 'Choose activity'], ['skip', 'Skip']],
        project(live) {
          const actions = live.activities.map(activity => ({
            id: 'activity', targetId: activity.id, icon: activity.icon,
            label: activity.name + (activity.done ? ' ✓' : activity.active ? ' •' : ''),
            accessibleLabel: activity.name + (activity.done ? ', completed' : activity.active ? ', in progress' : ''),
            enabled: !activity.reason, reason: activity.reason
          }));
          if (live.skipToken) actions.push({ id: 'skip', targetId: live.skipToken });
          return { title: live.title, layout: 'sheet', surface: 'activities',
            subtitle: live.speaker?.sub, portrait: live.speaker?.portrait,
            summary: live.prompt, actionLayout: 'choices', actions };
        }
      },
      {
        id: 'journal.letter', title: 'Letter', family: 'report', entryPoints: ['guide-letter', 'letter'], fixtures: ['M021'],
        states: ['unread', 'read'], actions: [['acknowledge', 'Keep letter', 'primary'],
          ['previous', 'Previous passage'], ['continue', 'Continue', 'primary']], slots: ['dock'],
        project(live) {
          const token = live.token ?? live.acknowledgment;
          const actions = [];
          if (token && live.passage > 0) actions.push({ id: 'previous', targetId: token,
            passageControl: true, label: '↶', accessibleLabel: 'Previous passage' });
          if (token) actions.push({ id: live.last === false ? 'continue' : 'acknowledge', targetId: token });
          return { title: live.title, subtitle: live.from, portrait: live.portrait, summary: live.text,
            dock: actions.length ? { actions } : undefined };
        }
      }
    ]);
  }

  return { create };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = MenuGuidance;
