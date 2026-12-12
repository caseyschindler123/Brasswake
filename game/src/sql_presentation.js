/* Shared practice screen data. Rendering and focus stay with the activity shell. */
const SqlPresentation = (() => {
  const curriculum = typeof ProfessionCurriculum === 'undefined' ? require('./profession_curriculum') : ProfessionCurriculum;

  function practiceRows(circles, contexts = []) {
    return circles.map(({circle, concepts}) => ({
      circle, rows: concepts.map(({id, title, introduced, ready}) => ({
        id, title, introduced, ready,
        actions: [
          ...(!introduced ? [{id: 'lesson', label: 'Learn'}] : []),
          {id: 'practice', label: 'Practice'}
        ],
        contexts: contexts.filter(context => !context.concepts || context.concepts.includes(id))
          .map(({id, label}) => ({id, label}))
      }))
    }));
  }

  function sandbox(task, draft = {}) {
    if (!task) return null;
    const names = Array.isArray(task.tables) ? task.tables : [];
    return {
      prompt: task.ask || task.objective?.text || '',
      title: task.title || 'SQL practice', action: 'Run', editorLabel: 'SQL query',
      mode: task.kind === 'dml' || task.kind === 'ddl' ? 'write' : 'read',
      tables: names.map(name => ({name, columns: [...(task.columns?.[name] || [])]})),
      draft: {sql: draft.sql ?? '', start: draft.start ?? 0, end: draft.end ?? 0,
        scrollTop: draft.scrollTop ?? 0, scrollLeft: draft.scrollLeft ?? 0}
    };
  }

  // Both the schema button and the table-list route provide the selected name
  // and task. The caller keeps the same editor model when closing the browser.
  function table(task, name, {SQL, previewNative} = {}) {
    if (!task?.tables?.includes(name)) return null;
    const preview = task.curriculum ? curriculum.preview(task, name, SQL) : previewNative?.(task, name);
    return {name, columns: [...(preview?.cols || task.columns?.[name] || [])],
      rows: (preview?.rows || []).map(row => [...row]), error: preview?.err || null};
  }

  function result(grade, {outcome, rewards = [], explanation} = {}) {
    if (!grade) return null;
    const partial = ['partial', 'close'].includes(grade.grade) || grade.verdict === 'partial';
    const sql = grade.err ? {icon: '×', tone: 'error', label: 'SQL error'} :
      grade.ok ? {icon: '✓', tone: 'correct', label: 'Correct query'} :
      partial ? {icon: '◐', tone: 'partial', label: 'Partly correct query'} :
      {icon: '×', tone: 'wrong', label: 'Incorrect query'};
    const work = ['success', 'failure'].includes(outcome?.result) ? {
      result: outcome.result, label: outcome.label || (outcome.result === 'success' ? 'Work succeeded' : 'Work failed'),
      chance: outcome.chance, costs: {...outcome.costs}
    } : null;
    return {sql, work, rewards: [...rewards], message: explanation || grade.msg || grade.err || null};
  }

  return {practiceRows, sandbox, table, result};
})();
if (typeof module !== 'undefined') module.exports = SqlPresentation;
