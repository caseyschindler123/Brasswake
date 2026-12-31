const WaterLocomotion = (() => {
  const hasQueries = () => typeof Hydrology !== 'undefined';
  const sample = (map, x, y, out) => hasQueries() && Hydrology.sample(map, x + .5, y + .5, out);
  const current = (map, x, y, out) => hasQueries() && Hydrology.currentAt(map, x + .5, y + .5, out);
  function hullIceBlocked(map, x, y) {
    if (!hasQueries()) return false;
    const ice = Hydrology.iceAt(map, x + .5, y + .5);
    return ice === 'stable' || ice === 'hole';
  }

  // Only the wet part of a fixed high bridge has a second travel level.
  function channel(map,i) {
    return !!map.steppedBridgeWater?.has(i) && !map.boatObstacles?.has(i) &&
      !map.waterSupportCells?.has(i) && !map.waterRockCells?.has(i) && !map.o[i];
  }

  function mode(surface, mounted, belowDeck=false) {
    if (!surface) return 'walk';
    if (surface.kind === 'lava') return 'blocked';
    if ((surface.deck && !belowDeck) || surface.ice === 'stable' || surface.depth === 'dry') return 'walk';
    if (surface.depth === 'shallow') return 'wade';
    if (!mounted) return 'swim';
    if (surface.hazard || surface.kind === 'mouth') return 'blocked';
    return surface.kind === 'river' ? 'ride-water' : 'swim';
  }

  // Visual depth in knee heights. Footing changes at the exact tile edge,
  // independently of the short slopes into the shallows and out to swimming.
  function immersion(x,y,levelAt,centre=1) {
    const a=Math.round(x), b=Math.round(y), dx=x-a, dy=y-b;
    const u=2*Math.abs(dx), v=2*Math.abs(dy);
    const east=a+Math.sign(dx), south=b+Math.sign(dy);
    const horizontal=u?levelAt(east,b):1, vertical=v?levelAt(a,south):1;
    const diagonal=u&&v?levelAt(east,south):1;
    // Use the same midpoint from either side of a wading tile boundary.
    const side=a=>a===0||a===1.5?a:(centre+a)/2;
    const edge=centre*(1-u)*(1-v)+side(horizontal)*u*(1-v)+side(vertical)*v*(1-u)+side(diagonal)*u*v;
    return Math.min(edge,horizontal===0?centre*(1-u):2,vertical===0?centre*(1-v):2);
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

  return { hasQueries, sample, current, hullIceBlocked, channel, mode, immersion, duration, spend, crossingFraction, steer };
})();
if (typeof module !== 'undefined') module.exports = WaterLocomotion;
