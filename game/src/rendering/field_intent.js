/* Presentation only. The combat controller owns engagement and recovery.
   A cue is attached to the current scene player or the NPC's transient
   attack token. Never copy it onto the character or its saved loadout. */
const FieldIntent = (() => {
  const cues = new WeakMap();

  function remember(token, definition, kind) {
    const skill = definition?.discipline || (kind === 'spell' ? 'magery' :
      ['swords', 'fencing', 'archery'].includes(kind) ? kind : null);
    cues.set(token, { technique: definition?.id || null, skill });
  }

  function pursuing(actor) {
    if (!actor || actor.dead || actor.pilgrimageSpectator || actor.returning ||
        actor.combat?.phase === 'return' || actor.combat?.hp <= 0) return false;
    return actor.combat?.phase === 'chase' || !!actor.engaged || actor.chase > 0;
  }

  function resolve(actor, pose) {
    const { row, cinema, drill, player = false, guard = false } = pose;
    const travel = row >= 0 && row < 10;
    const strike = row === 10 || row === 13 || row === 16;
    if (!actor || actor.dead || actor.falling || actor.swim || actor.mounted ||
        cinema || drill || actor.dojoDrill || (!travel && !strike && row !== -1)) return null;

    const active = strike || guard || (player ? !!pose.engaged : pursuing(actor) || !!actor.watchEngaged);
    const cue = strike && !guard && !pose.windup ? cues.get(player ? actor : actor.attack) : null;
    const action = guard || cue?.technique === 'brace' ? 'guard' :
      strike ? 'attack' : travel ? row < 5 ? 'walk' : 'run' : active ? 'guard' : 'idle';
    const progress = Number.isFinite(pose.progress) ? Math.max(0, Math.min(.999999, pose.progress)) : 0;
    return { player, active, carry: active ? 'drawn' : 'stowed', action,
      technique: cue?.technique || null, skill: cue?.skill || pose.skill || (row === 16 ? 'magery' : null), progress };
  }

  return { remember, pursuing, resolve };
})();
if (typeof module !== 'undefined') module.exports = FieldIntent;
