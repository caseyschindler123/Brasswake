const FishingIce = (() => {
  function canAuger(map, actor, target, sample, occupied) {
    if (!actor || actor.boatId || actor.swimming || actor.mounted ||
        !Number.isInteger(target?.x) || !Number.isInteger(target?.y)) return false;
    const x = Math.floor(actor.x), y = Math.floor(actor.y);
    if (Math.abs(x-target.x)+Math.abs(y-target.y) !== 1) return false;
    const stand = sample(map,x,y), water = sample(map,target.x,target.y);
    return stand.ice === 'stable' && water.ice === 'stable' && !water.deck &&
      !!water.bodyId && stand.bodyId === water.bodyId && ['pond','lake'].includes(water.kind) &&
      !occupied(target.x,target.y);
  }

  function holeIndex(map, x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < map.w && y >= 0 && y < map.h
      ? y*map.w+x : null;
  }

  function addHole(world, index) {
    if (!Number.isSafeInteger(index) || index < 0 || world.iceHoles?.includes(index)) return false;
    world.iceHoles = [...(world.iceHoles ?? []),index];
    return true;
  }

  return {canAuger, holeIndex, addHole};
})();
if (typeof module !== 'undefined') module.exports = FishingIce;
