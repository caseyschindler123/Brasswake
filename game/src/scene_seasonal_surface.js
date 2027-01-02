  // These hooks run after the household's homes and the final surface are ready.
  let deferredFreeze = [];
  function releasedIce(index, actor) {
    return deferredFreeze.length > 0 && !!world?.hydrology &&
      SeasonalSurface.released(world, deferredFreeze, index, actor, Hydrology);
  }
  function refreshIce(household) {
    if (!world?.hydrology) return false;
    const mask = SeasonalSurface.mask(world, household, Hydrology);
    const changed = Hydrology.applyIce(world, mask);
    deferredFreeze = mask.deferred;
    if (changed) {
      if(world.cartography)world.cartography.guide=null;
      // Even a stationary angler needs fresh water profiles and cast geometry.
      fishingDisplayCache=fishingMealCache=shoreArc=rangeStroke=null;
    }
    return changed;
  }
  function stageSurface(household, restoring = false, worldId) {
    if (!world?.hydrology) return false;
    const current = world;
    SeasonalSurface.reserveCasts(current, household, Hydrology, slot => FishingCast.get(slot, worldId));
    return SeasonalSurface.stage(current, household, Hydrology, (preview, draft) => {
      // Synchronous scene queries use the proposed map without installing it.
      // On return, even on a rejected placement, the renderer keeps its old mask.
      world = preview;
      try {
        const upgrade = restoring && draft.watersRevision !== 2 && preview.livingWaters;
        const needsBank = ([x,y],record) => {
          if (Hydrology.iceAt(current,x,y) === 'stable' && Hydrology.iceAt(preview,x,y) !== 'stable') return true;
          // A formerly dry square can now be a shallow stream. Keep genuine
          // waders on their footing and protect surface returns and remains.
          if (record.prologue && Prologue.active(record.prologue)) return false;
          const i = Math.round(y)*preview.w+Math.round(x);
          if(restoring&&!record.waterFooting&&preview.retiredRoadbeds?.has(i)&&preview.t[i]===4)return true;
          if(!upgrade)return false;
          return !!preview.gorgeCliffs?.has(i) ||
            !record.waterFooting && preview.t[i]===4 && !WaterLocomotion.sample(preview,x,y,waterTest)?.deck;
        };
        const bank = (p, region) => dryRecoveryBank(p,region || Geography.region(...p));
        if (!SeasonalSurface.recover(draft, needsBank, bank)) return false;
        for (const slot of draft.slots) {
          if (!slot) continue;
          const outcome = reconcileWater(slot);
          if (!outcome.ok) return false;
          if (restoring) slot.surfaceRevision = 1;
        }
        if (restoring) draft.surfaceRevision = 1;
        return true;
      } finally {
        world = current;
      }
    });
  }
  function commitSurface(household, actor) {
    const changed = refreshIce(household);
    if (!changed || !P || map !== world || P.boatId) return false;
    P.path = [];
    if (!actor.pos || actor.pos[0] === P.x && actor.pos[1] === P.y) return false;
    clearSceneControls();
    place(...actor.pos);
    host.relocated?.();
    return true;
  }
