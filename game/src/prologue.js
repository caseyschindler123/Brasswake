/* Saved arrival story. Old characters without this optional object stay ashore. */
const Prologue = (() => {
  const phases = ['rescue', 'name', 'home', 'recognition', 'question', 'where', 'walk', 'decktalk', 'chart', 'kit', 'hero', 'ledger', 'cargo', 'arrival', 'done'];
  const origins = [
    { id: 'sunspire', name: 'Sunspire', detail: 'A distant realm whose merchants trade glass and medicines.' },
    { id: 'sylvanreach', name: 'Sylvanreach', detail: 'A distant realm known here through its cloth merchants.' },
    { id: 'dwarrowdeep', name: 'Dwarrowdeep', detail: 'A distant realm whose foundries trade across the sea.' }
  ];
  const route = { rescue: { rescued: 'name' }, name: { named: 'home' }, home: { home: 'recognition' }, recognition: { continue: 'question' }, question: { remember: 'where' }, where: { continue: 'walk' }, walk: { spoke: 'decktalk' }, decktalk: { rest: 'chart' }, chart: { continue: 'kit' }, kit: { continue: 'hero' }, hero: { continue: 'ledger' }, ledger: { continue: 'cargo' }, cargo: { acknowledged: 'arrival' }, arrival: { land: 'done' } };
  const toolFor = {chart:'map',kit:'bag',hero:'hero',ledger:'ledger'};
  const entry = [5, 18], gangplank = [16, 18], width = 18, height = 36;
  const origin = id => origins.find(o => o.id === id) || null;
  const cleanName = value => String(value || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16);
  const masts = [10, 18, 25];
  function hull(x, y) {
    if (y < 5 || y > 29) return false;
    const [left, right] = y === 5 ? [9, 9] : y < 9 ? [8, 10] : y < 12 ? [7, 11] : y < 15 ? [6, 12] : y < 27 ? [5, 12] : [6, 12];
    return x >= left && x <= right;
  }
  const plank = (x, y) => y === gangplank[1] && x >= 13 && x <= gangplank[0];
  const atExit = (x, y) => x === gangplank[0] && y === gangplank[1];
  function deck(x, y, arrival) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return false;
    return (arrival && plank(x, y)) || (hull(x, y) && !(x === 9 && masts.includes(y)));
  }
  const fresh = () => ({ v: 1, phase: 'rescue', origin: 'sunspire', named: false, steps: 0, tools: [], pos: entry.slice() });
  function normalize(value) {
    if (!value || value.v !== 1) return null;
    const p = fresh();
    p.phase = phases.includes(value.phase) ? value.phase : 'rescue';
    p.origin = origin(value.origin) ? value.origin : 'sunspire';
    p.named = !!value.named;
    p.steps = Math.max(0, Math.min(10000, Math.floor(Number(value.steps) || 0)));
    p.tools = Array.from(new Set((Array.isArray(value.tools)?value.tools:[]).filter(t=>['world','map','bag','hero','ledger'].includes(t))));
    // A corrupted or partially imported checkpoint returns to its missing question.
    if (!['rescue', 'name', 'done'].includes(p.phase) && !p.named) p.phase = 'name';
    if (!['rescue', 'name', 'home', 'done'].includes(p.phase) && !p.origin) p.phase = 'home';
    if (Array.isArray(value.pos) && deck(value.pos[0], value.pos[1], p.phase === 'arrival')) {
      // If dock preparation was interrupted, let the player cross again.
      p.pos = p.phase === 'arrival' && atExit(...value.pos) ? [gangplank[0] - 1, gangplank[1]] : value.pos.slice(0, 2);
    }
    return p;
  }
  const active = p => !!p && p.v === 1 && p.phase !== 'done';
  function advance(value, action, input) {
    const p = normalize(value); if (!p) return null;
    const next = route[p.phase] && route[p.phase][action]; if (!next) return p;
    if (action === 'named') { if (!cleanName(input)) return p; p.named = true; }
    // A single homeland for new arrivals; established legacy origins stay intact.
    if (action === 'home' && input && !origin(input)) return p;
    if (action === 'spoke' && p.steps < 3) return p;
    if (toolFor[p.phase] && !p.tools.includes(toolFor[p.phase])) return p;
    p.phase = next;
    return p;
  }
  function moved(value, position) {
    const p = normalize(value); if (!p || !['walk', 'arrival'].includes(p.phase) || !Array.isArray(position) || !deck(...position, p.phase === 'arrival')) return p;
    if (position[0] !== p.pos[0] || position[1] !== p.pos[1]) p.steps++;
    p.pos = position.slice(); return p;
  }
  const skip = value => Object.assign(normalize(value) || fresh(), { phase: 'done' });
  function viewed(value, tab) {const p=normalize(value);if(p&&['world','map','hero','bag','ledger'].includes(tab)&&!p.tools.includes(tab))p.tools.push(tab);return p;}
  const toolsAvailable = p => !!p && phases.indexOf(p.phase)>=phases.indexOf('walk');
  const home = p => (origin(p && p.origin) || {}).name || '';
  function recognition(path, name, realm) {
    const start = `Hang on. ${name}, from ${realm}? `;
    const deeds = {
      warrior: 'The duelist? A sailor we carried last winter told us about your bouts. He said nobody had managed to beat you.',
      mage: 'The mage? A trader told me you could call fire into your hands. I thought she was trying to impress us.',
      thief: 'The lockpicker? We had a trader aboard who kept talking about you. He said there wasn’t a lock you couldn’t open.',
      crafter: 'The smith who made a blade for the king? One of our merchants saw it. He wouldn’t stop talking about the work.'
    };
    return start + (deeds[path] || 'I’ve heard your name from people who trade there.');
  }
  function beat(p, name, path) {
    const realm = home(p), who = cleanName(name) || 'stranger';
    const beats = {
      rescue: { title: 'The Brass Sea', text: 'A rope lands beside you. Tamsin leans over the rail while another sailor takes the strain. “Hold on. We’ve got you!”' },
      name: { title: 'Aboard the Marigold', text: '“Easy. I’m Tamsin. We pulled you aboard the Marigold. What should I call you?”' },
      home: { title: 'A place to call home', text: `“All right, ${who}. Where are you from?”` },
      recognition: { title: 'A familiar name', text: '“' + recognition(path, who, realm) + '”' },
      question: { title: 'An impossible journey', text: `“How the hell did you get out here? ${realm} is weeks away by ship. Were you sailing with someone?”` },
      where: { title: 'Bound for Tallyport', text: '“Yesterday?” Tamsin looks out to sea. “I’m glad we found you.”\n\n“You’re off the coast of Brasswake. We should reach Tallyport in another three days if the weather holds. Try to get some rest.”' },
      walk: { title: 'Find your feet', text: 'Push the movement stick or press the arrow keys to walk over to Tamsin. Tap her name when you get close.' },
      decktalk: { title: 'A little help ashore', text: '“You’re doing better. When we dock, I’ll introduce you to Odalys Brine. She teaches SQL. It’s how people here put power into a spell or a strike, and you’ll need it for the other skills you practice, too.”\n\n“She’ll help you get started. You don’t have to decide what you’ll do with it yet, and you can stay with us while we ask about your journey.”' },
      chart: { title: 'A map for the journey', text: '“Tap Map. I sketched the coast and marked where we’re landing. It’s a pretty shitty map, but once you’re ashore, it’ll fill in as you walk. Tap × to come back to the deck.”' },
      kit: { title: 'Your things', text: '“Tap Bag. We tucked a Healing Draught and some bandages in with your things. Tap an item to see what it does, or tap a gear slot to change what you’re wearing.”' },
      hero: { title: 'Find your strength', text: '“Open Skills. Your skills improve as you use them, and you can still learn a new trade. Once you’ve learned a technique, you can put it in one of the four slots under Techniques.”' },
      ledger: { title: 'A place to learn', text: '“Open the Ledger. You can practice queries there and go back to any lessons you’ve had. We’ll try a query against the cargo manifest before we land. Close the Ledger with × when you’re ready.”' },
      cargo: { title: 'Read the manifest', text: '“Try reading the cargo list with a query. Odalys can show you what else SQL can do when we get to Tallyport.”' },
      arrival: { title: 'Tallyport · three days later', text: 'Three days later, the Marigold ties up at Tallyport. “Come on,” Tamsin says. “Let’s find Odalys.” Walk across the gangplank onto the pier.' }
    };
    return beats[p.phase] || null;
  }
  return { phases, origins, origin, fresh, normalize, active, advance, moved, skip, viewed, toolsAvailable, toolFor, home, cleanName, recognition, beat, hull, deck, plank, atExit, entry, gangplank, masts, width, height };
})();
if (typeof module !== 'undefined') module.exports = Prologue;
