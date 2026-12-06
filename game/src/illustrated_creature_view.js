/* Painted poses use the simulation's distance and attack clocks. */
const IllustratedCreatureView = (() => {
  const bindings = Object.freeze({'weir-hydra':'boss3','iron-mantis':'b506'});
  const directions = ['f','dl','l','ul','b','ur','s','dr'];

  function identity(actor) {
    if (actor.kind === 'boss') return 'boss' + actor.r;
    return actor.inst?.art || actor.inst?.lk || actor.inst?.tpl || actor.sprite || actor.tpl;
  }

  function artFor(actor, species) {
    const id = identity(actor);
    const specific = actor.species;
    if (specific && IllustratedCreatureArt[specific]) return IllustratedCreatureArt[specific];
    const base = species[id]?.art || id;
    return IllustratedCreatureArt[base] || null;
  }

  function action(entry, moving, distance, combat) {
    if (combat?.windup > 0 && entry.attack) {
      const time = combat.windupTotal || combat.profile?.windup || combat.windup;
      const progress = 1 - combat.windup/time;
      return ['attack',Math.min(entry.release-1,Math.floor(Math.max(0,progress)*entry.release))];
    }
    if (combat?.striking > 0 && combat.artReleased !== false && entry.attack) {
      const progress = Math.max(0,1-combat.striking/.34);
      const count = entry.attack.columns-entry.release;
      return ['attack',entry.release+Math.min(count-1,Math.floor(progress*count))];
    }
    if (!moving) return ['walk',0];
    const progress = Math.max(0,distance)%entry.stride/entry.stride;
    return ['walk',Math.min(entry.walk.columns-1,Math.floor(progress*entry.walk.columns))];
  }

  function sample(entry, facing, moving, distance, combat, tick) {
    const direction = directions[facing];
    const [kind,index] = action(entry,moving,distance,combat);
    const page = entry[kind];
    if (kind === 'walk' && !entry.walk.bearings.includes(direction)) return null;
    const image = NativeCreatureView.frame(page,direction,index,tick);
    return image || (kind==='attack' ? NativeCreatureView.frame(entry.walk,direction,0,tick) : null);
  }

  function binding(actor) {
    return ['mon','keeper','guard'].includes(actor.kind) ? bindings[actor.species] : undefined;
  }

  return {action,artFor,binding,directions,identity,sample};
})();
