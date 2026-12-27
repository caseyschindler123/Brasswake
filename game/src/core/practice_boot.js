/* Detect the document route before any game module reads player storage. */
const PracticeBoot = (() => {
  const current = new URL(location.href);
  const id = current.searchParams.get('practice');
  const active = current.searchParams.has('practice');
  const memory = new Map();
  let departed = false;

  const storage = {
    getItem(key) { return active ? memory.get(key) ?? null : window.localStorage.getItem(key); },
    setItem(key, value) {
      if (!active) return window.localStorage.setItem(key, value);
      if (!departed) memory.set(key, String(value));
    }
  };

  function route(groups) {
    if (!active) return null;
    const scenario = groups.flatMap(group => group.scenarios).find(item => item.id === id);
    if (!scenario || current.hash) return null;
    const options = Object.fromEntries((scenario.options || []).map(option => [option.id, option.choices[0].id]));
    const seen = new Set();
    for (const [key, value] of current.searchParams) {
      if (seen.has(key)) return null;
      seen.add(key);
      if (key === 'practice') continue;
      if (!key.startsWith('practice.')) return null;
      const option = scenario.options?.find(entry => 'practice.' + entry.id === key);
      if (!option?.choices.some(choice => choice.id === value)) return null;
      options[option.id] = value;
    }
    return Object.freeze({scenario, id, options:Object.freeze(options)});
  }

  function url(preset, options = {}) {
    const next = new URL('index.html', current);
    if (preset) next.searchParams.set('practice', preset);
    for (const [key, value] of Object.entries(options)) next.searchParams.set('practice.' + key, value);
    return next;
  }

  if (active) {
    window.addEventListener('pagehide', () => {
      departed = true;
      memory.clear();
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted && departed) location.reload();
    });
  }

  return {active, route, url, storage, departed:() => departed};
})();
