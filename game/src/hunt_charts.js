/* Local hunting advice and dungeon danger labels for the playable Dev slice. */
const HuntCharts = (() => {
  const dungeons = typeof Dungeons !== 'undefined' ? Dungeons : require('./dungeons.js');
  const progression = typeof Progression !== 'undefined' ? Progression : require('./progression.js');
  const learning = typeof Learning !== 'undefined' ? Learning : require('./learning.js');
  const techniques = typeof Techniques !== 'undefined' ? Techniques : require('./techniques.js');
  const numerals = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
  const disciplines = { swords: 'Swords', fencing: 'Fencing', archery: 'Archery', magery: 'Magery' };
  const localCamps = {
    1: [
      { tpl: 'b101', role: 'Steady coin', reason: 'Take the rats one at a time and return to town to bank your earnings.' },
      { tpl: 'b102', role: 'First practice', reason: 'The gulls are a gentle start while you learn to land your basic attack.' },
      { tpl: 'b104', role: 'Dangerous quarry', reason: 'Try the thicket when you’re ready to fight a caster and leave under pressure.' }
    ],
    2: [
      { tpl: 'b201', role: 'Steady coin', reason: 'Bank the goblins’ coin between trips. Draw one to the edge of the camp.' },
      { tpl: 'b203', role: 'Field practice', reason: 'The mites are a quieter alternative when the goblins are gathering.' }
    ]
  };
  const camps = r => localCamps[r] || [];
  const enabled = r => Object.hasOwn(localCamps, r);
  const labels = (low, high = low) => `Combat Circle ${numerals[low]}${low === high ? '' : '–' + numerals[high]}`;
  const floorName = f => `Floor ${numerals[f + 1]}`;
  const profiles = new Map();
  const keepers = new Map();

  function floorInfo(r, f, layout) {
    if (!enabled(r) || !dungeons.floor(r, f)) return null;
    const id = `${r}:${f}`;
    if (profiles.has(id)) return profiles.get(id);
    layout ||= dungeons.build(r, f);
    const quarry = [...new Map(layout.entities.filter(e => e.kind === 'dmon' && !e.lieutenant &&
      !e.tutorial && (!layout.route || layout.route.includes(e.room)))
      .map(e => [e.species, { name: e.name, ...dungeons.combatProfile(e) }])).values()].filter(e => e.hostile);
    if (!quarry.length) return null;
    const low = Math.min(...quarry.map(q => q.circle)), high = Math.max(...quarry.map(q => q.circle));
    const mastery = f === 3 ? 'Recommended skill 100–105' : '';
    const info = { quarry, low, high, circle: labels(low, high), mastery,
      caption: [floorName(f), labels(low, high), mastery].filter(Boolean).join(' · ') };
    profiles.set(id, info);
    return info;
  }

  function profile(s, input, chosen) {
    const equipped = Object.hasOwn(disciplines, input.weapon) ? input.weapon : 'swords';
    const discipline = Object.hasOwn(disciplines, chosen) ? chosen : equipped;
    const skill = s.sk[discipline] || 0, cap = progression.skillCap(s, discipline);
    const available = techniques.catalog.filter(t => t.discipline === discipline &&
      s.techniques?.learned?.[t.id] && techniques.skillProgress(s, t).met);
    return { discipline, equipped, skill, cap, learning: input.learning,
      canTrain: progression.available(s, discipline) > 0, techniques: available,
      mark: [8, 7, 6, 5, 4, 3, 2, 1].find(r => s.boss?.[r]) || 0,
      supplied: (s.bandages || 0) + (s.tonics || 0) > 0 };
  }

  function guidance(p, quarry) {
    const circle = Math.max(...quarry.map(q => q.circle));
    const concepts = [...new Set(quarry.flatMap(q => learning.regionConcepts(q.sql)))];
    const ceiling = Math.max(...quarry.map(q => q.ceiling ?? progression.combatCeilings[q.circle]));
    return {
      risk: p.skill < (circle ? progression.combatEntries[circle] - 8 : 0) ? 'High for this skill' : 'Manageable one at a time',
      practice: p.canTrain && p.skill < ceiling ? `Quarry can train ${disciplines[p.discipline]} to ${ceiling}.` : '',
      sql: learning.missing(p.learning, concepts).length ? 'Some SQL concepts here may be new to you.' :
        concepts.some(id => !learning.ready(p.learning, id)) ? 'You can review this Circle’s SQL at the dojo before going.' : ''
    };
  }

  function keeperAdvice(r) {
    if (keepers.has(r)) return keepers.get(r);
    const dungeon = dungeons.get(r), f = dungeon.storyFloor;
    const keeper = dungeons.build(r, f).entities.find(e => e.storyKeeper);
    const threshold = keeper && dungeons.combatProfile(keeper).trial?.opposed;
    const advice = keeper ? `${keeper.name} guards ${floorName(f)}.${threshold ? ` Try the keeper around ${threshold} skill with good gear.` : ''}` : '';
    keepers.set(r, advice);
    return advice;
  }

  return { camps, enabled, disciplines, numerals, labels, floorInfo, profile, guidance, keeperAdvice };
})();

if (typeof module !== 'undefined') module.exports = HuntCharts;
