const FishingSeasons = (() => {
  const DAY_MS = 90 * 60 * 1000;
  const phases = new Set(['dawn', 'day', 'dusk', 'night']);
  const runs = [
    {kind:'smelt', season:'spring', first:2, length:2, phase:'night', regions:[6,7,8], species:['ice-smelt'], habitats:['cold-inflow']},
    {kind:'herring', season:'spring', first:4, length:3, regions:[1,2,6,7], species:['channel-herring'], habitats:['estuary','north-estuary','reed-estuary','salt-harbor','salt-cove']},
    {kind:'offshore', season:'summer', first:3, length:4, regions:[1,3,5,6], species:['common-dolphinfish','wahoo','yellowfin-tuna','blackfin-tuna'],
      habitats:['warm-current','warm-shelf','shelf-break','outer-bank','weed-line'], boat:true},
    {kind:'salmon', season:'autumn', first:3, length:3, regions:[6,7,8], species:['frost-salmon'], habitats:['cold-inflow']},
    {kind:'winter', season:'winter', first:2, length:6, regions:[4,6,7,8], species:['ice-smelt','snow-char','glimmerfin'], habitats:['cold-inflow','north-lake','lake-cold-drop']},
  ];
  const isDay = calendar => calendar?.phase === 'day';
  const isNight = calendar => calendar?.phase === 'night';
  const active = calendar => phases.has(calendar?.phase);

  function runStart(run, region, year, seed=0) {
    return run.first + ((region + year + (seed >>> 0)) % 2);
  }

  function inRun(run, calendar, region) {
    const start = runStart(run, region, calendar.year,calendar.seed);
    return calendar.season === run.season && calendar.day >= start && calendar.day < start + run.length;
  }

  function opportunities(calendar, region) {
    if (!active(calendar)) return [];
    return runs.filter(run => run.regions.includes(region) && calendar.season === run.season)
      .map(run => {
        const startDay = runStart(run, region, calendar.year,calendar.seed);
        return {id:['fish',run.kind,calendar.year,region].join(':'), kind:run.kind,
          startDay, endDay:startDay + run.length - 1, phase:run.phase,
          active:inRun(run,calendar,region) && (!run.phase || calendar.phase === run.phase)};
      }).filter(run => calendar.day <= run.endDay);
  }

  function eventsBetween(fromMs, toMs, phaseStart, seed=0) {
    if (!Number.isFinite(fromMs) || !Number.isFinite(toMs) || toMs <= fromMs) return [];
    const seasons = ['spring','summer','autumn','winter'];
    const result = [];
    const firstYear = Math.floor(fromMs / (40*DAY_MS))+1;
    const lastYear = Math.floor(toMs / (40*DAY_MS))+1;
    for (let year=firstYear; year<=lastYear; year++) for (const run of runs) {
      const firstSeasonDay = 40*(year-1) + 10*seasons.indexOf(run.season);
      for (const region of run.regions) {
        const day=firstSeasonDay+runStart(run,region,year,seed)-1;
        const atMs = phaseStart(day, run.phase ?? 'dawn');
        if (atMs>fromMs && atMs<=toMs) result.push({
          id:['fish',run.kind,year,region].join(':'), atMs, kind:'fishing-run', run:run.kind, region
        });
      }
    }
    return result.sort((a,b)=>a.atMs-b.atMs || a.id.localeCompare(b.id));
  }

  function runApplies(run, calendar, region, habitat, access, reach) {
    const coldOutlet = (run.kind === 'salmon' || run.kind === 'smelt') &&
      /^highwatch-.*-outlet$/.test(reach ?? '') &&
      ['river-run','river-riffle','river-pool','gravel-inflow'].includes(habitat);
    return run.regions.includes(region) && inRun(run,calendar,region) &&
      (!run.phase || run.phase === calendar.phase) && (!run.boat || access === 'boat') &&
      (run.habitats.includes(habitat) || coldOutlet);
  }

  function migratoryHabitat(row, water) {
    // A migrating species can enter a different surveyed habitat while
    // its run is active. Outside the window the ordinary profiles apply.
    const index={'ice-smelt':0,'channel-herring':1,'frost-salmon':3}[row.key];
    return Number.isInteger(index) && active(water.calendar) &&
      runApplies(runs[index],water.calendar,water.region,water.profile.id,water.access,water.site?.reachId);
  }

  function abundance(row, context) {
    const calendar = context.calendar;
    if (!active(calendar)) return 1;
    const profile = context.profile;
    const habitat = typeof profile === 'string' ? profile : profile?.waterHabitat ?? profile?.habitat;
    const region = context.region ?? profile?.region;
    return runs.some(run => runApplies(run,calendar,region,habitat,context.access,context.site?.reachId ?? profile?.reachId) &&
      run.species.includes(row.key ?? row.id)) ? 2 : 1;
  }

  function speciesWindow(row, calendar, context) {
    if (row.key === 'ghost-eel') return isNight(calendar) || context.darkWater;
    if (row.key === 'ice-smelt' && calendar.season === 'spring') {
      return migratoryHabitat(row,context);
    }
    if (row.key === 'frost-salmon' && calendar.season === 'autumn') {
      return migratoryHabitat(row,context);
    }
    return true;
  }

  function windowHint(row) {
    return {
      'ghost-eel':'Night in open water. Dark pools can stay active by day.',
      'ice-smelt':'Look for a two-night spring run in thawing tributaries and cold-water schools in winter.',
      'frost-salmon':'Follow the autumn run into cold streams.',
      'channel-herring':'Look for a three-day spring run near estuaries.',
    }[row.key];
  }

  function timeMatches(window, calendar, layer) {
    if (!window) return true;
    if (window === 'dusk') return calendar.phase === 'dusk';
    if (window === 'twilight') return calendar.phase === 'dawn' || calendar.phase === 'dusk';
    return layer === 'deep' ? calendar.phase === 'day' : calendar.phase !== 'day';
  }

  function biteFactor(calendar) {
    if (!active(calendar)) return 1;
    if (calendar.phase === 'dawn' || calendar.phase === 'dusk') return 1.15;
    if (calendar.phase === 'night') return .90;
    const hour = calendar.fraction * 24;
    return hour < 11 ? 1.05 : hour < 14 ? .95 : 1;
  }

  return {DAY_MS, isDay, isNight, active, opportunities, eventsBetween, abundance, migratoryHabitat, speciesWindow, windowHint, timeMatches, biteFactor};
})();
if (typeof module !== 'undefined') module.exports = FishingSeasons;
