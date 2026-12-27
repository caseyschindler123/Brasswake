const IlvaStory = (() => {
  const regions = [1, 2, 3, 4, 5, 6, 7, 8];
  const requiredMemories = 3;

  function stage(slot) {
    if (slot.ending) return 'complete';
    if (!slot.letter) return 'letter';
    if (!slot.archive && !slot.tabs?.[8]) return 'archive';
    if (!regions.every(r => slot.boss?.[r])) return 'trials';
    if (memories(slot).length < requiredMemories) return 'work';
    return 'ready';
  }

  function observe(slot, region, main) {
    if (!main || !regions.includes(region) || slot.ending || slot.ilvaWork?.[region]) return false;
    const order = memories(slot);
    (slot.ilvaWork ||= {})[region] = 1;
    slot.ilvaWorkOrder = [...order, region];
    return true;
  }

  function memories(slot) {
    const known = regions.filter(r => slot.ilvaWork?.[r]);
    const order = Array.isArray(slot.ilvaWorkOrder) ? slot.ilvaWorkOrder.filter(r => known.includes(r)) : [];
    return [...new Set([...order, ...known])];
  }

  function normalize(slot, saved) {
    const known = regions.filter(r => saved?.ilvaWork?.[r] === 1 ||
      !saved?.ilvaRevision && (saved?.dj?.[r]?.ranked || saved?.tw?.t12));
    slot.ilvaRevision = 1;
    slot.ilvaWork = Object.fromEntries(known.map(r => [r, 1]));
    slot.ilvaWorkOrder = memories(slot);
    return slot;
  }

  // Earlier saves keep their vault finds, marks, and recorded ending choice.
  function claim(slot, region, main) {
    if (!main || !regions.includes(region) || slot.tabs?.[region]) return false;
    (slot.tabs ||= {})[region] = 1;
    if (region === 8) slot.archive = 1;
    return true;
  }

  function choose(slot, choice, main) {
    if (!main || stage(slot) !== 'ready' || !['stay', 'home'].includes(choice)) return false;
    slot.ending = choice;
    return true;
  }

  return { stage, claim, choose, observe, memories, normalize, requiredMemories };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = IlvaStory;
