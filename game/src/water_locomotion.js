const WaterLocomotion = (() => {
  const hasQueries = () => typeof Hydrology !== 'undefined';
  const sample = (map, x, y, out) => hasQueries() && Hydrology.sample(map, x + .5, y + .5, out);
  const current = (map, x, y, out) => hasQueries() && Hydrology.currentAt(map, x + .5, y + .5, out);
  function hullIceBlocked(map, x, y) {
    if (!hasQueries()) return false;
    const ice = Hydrology.iceAt(map, x + .5, y + .5);
    return ice === 'stable' || ice === 'hole';
  }

  function mode(surface, mounted) {
    if (!surface) return 'walk';
    if (surface.kind === 'lava') return 'blocked';
    if (surface.deck || surface.ice === 'stable' || surface.depth === 'dry') return 'walk';
    if (surface.depth === 'shallow') return 'wade';
    if (!mounted) return 'swim';
    if (surface.hazard || surface.kind === 'mouth') return 'blocked';
    return surface.kind === 'river' ? 'ride-water' : 'swim';
  }

  function duration(maxStamina) {
    // Provisional anchors. Recheck against earned builds after the rebalance.
    return 20 + 40 * Math.max(0, Math.min(1, (maxStamina - 20) / 80));
  }

  function spend(stamina, hp, maxStamina, maxHp, seconds, effort) {
    const rate = maxStamina / duration(maxStamina) * (effort ? 1 : .5);
    const exhausted = rate > 0 ? Math.max(0, seconds - stamina / rate) : seconds;
    return {
      stamina: Math.max(0, stamina - rate * seconds),
      hp: Math.max(0, hp - maxHp * .1 * exhausted)
    };
  }

  function crossingFraction(x, y, nx, ny, stillInStartMode) {
    // Position at a tile centre is an integer in Scene. Hydrology samples
    // the same tile with floor, after the half-tile translation above.
    const tx = Math.round(x) !== Math.round(nx) ?
      (Math.round(x) + Math.sign(nx - x) * .5 - x) / (nx - x) : 1;
    const ty = Math.round(y) !== Math.round(ny) ?
      (Math.round(y) + Math.sign(ny - y) * .5 - y) / (ny - y) : 1;
    const first = Math.min(tx,ty), last = Math.max(tx,ty);
    const middle = (tx+ty)/2;
    const boundary = last<1 && first!==last &&
      stillInStartMode?.(x+(nx-x)*middle,y+(ny-y)*middle) ? last : first;
    return Math.max(0,boundary);
  }

  function steer(dx, dy, speed, flow, guided) {
    const distance = Math.hypot(dx, dy);
    if (!distance) return [flow.x, flow.y];
    const ux = dx / distance, uy = dy / distance;
    const lateral = guided ? Math.max(-speed, Math.min(speed, flow.x * -uy + flow.y * ux)) : 0;
    const forward = Math.sqrt(Math.max(0, speed * speed - lateral * lateral));
    return [ux * forward + uy * lateral + flow.x, uy * forward - ux * lateral + flow.y];
  }

  return { hasQueries, sample, current, hullIceBlocked, mode, duration, spend, crossingFraction, steer };
})();
if (typeof module !== 'undefined') module.exports = WaterLocomotion;
