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

  const migrationIndex = new Map([['ice-smelt',0],['channel-herring',1],['frost-salmon',3]]);
  const canMigrate = row=>migrationIndex.has(row.key);
  function migratoryHabitat(row, water) {
    // A migrating species can enter a different surveyed habitat while
    // its run is active. Outside the window the ordinary profiles apply.
    if(water.site?.livingWaters===true && (water.site.poolId||water.site.reachId?.startsWith('stream-')))return false;
    const index=migrationIndex.get(row.key);
    return Number.isInteger(index) && active(water.calendar) &&
      runApplies(runs[index],water.calendar,water.region,water.profile.id,water.access,water.site?.reachId);
  }

  // Favored habitat by season. Only reweight eligible, ordinary catches.
  // Each row is a species group and spring, summer, autumn, winter station.
  const preferences = new Map();
  for(const [keys,...stations] of [
    ['harbor-sprat','salt-harbor','salt-shoal','salt-cove','salt-harbor'],
    ['dock-perch brass-scaled-wrasse ballan-wrasse','salt-harbor','salt-reef','salt-reef','salt-harbor'],
    ['sea-bass','estuary','sand-shore','salt-reef','salt-cove'],
    ['mud-minnow','reed-estuary','freshwater-pocket','estuary','freshwater-pocket'],
    ['reed-perch','reed-estuary','lake-weed','lake-cove','river-pool'],
    ['marsh-pike','freshwater-pocket','lake-weed','reed-estuary','lake-weed'],
    ['ghost-eel','estuary','cave-pool','silt-outlet','river-pool'],
    ['stream-dace','gravel-inflow','river-riffle','river-run','reed-pond'],
    ['golden-rudd tench','reed-pond','lake-weed','meadow-pond','lake-cove'],
    ['fell-trout brown-trout','gravel-inflow','cold-inflow','river-riffle','river-pool'],
    ['sun-carp','meadow-pond','reed-pond','lake-weed','lake-cove'],
    ['river-roach','freshwater-pocket','lake-weed','silt-outlet','river-run'],
    ['ferry-bream','silt-outlet','lake-cove','river-run','lake-basin'],
    ['great-pike','lake-weed','lake-channel','lake-rock','lake-channel'],
    ['old-whiskers','river-pool','river-pool','lake-basin','lake-basin'],
    ['ash-loach','gravel-inflow','spring-pond','river-riffle','spring-pond'],
    ['cinder-perch','spring-pond','lake-rock','lake-rock','spring-pond'],
    ['furnace-trout','spring-pond','cold-inflow','river-riffle','river-pool'],
    ['ember-koi','spring-pond','spring-pond','spring-pond','spring-pond'],
    ['blind-cavefish lantern-eel','cave-outflow','cave-pool','cave-outflow','cave-pool'],
    ['pale-loach','cave-outflow','cold-inflow','cave-outflow','cave-pool'],
    ['glimmerfin glacier-ghostfish','north-lake','lake-cold-drop','north-lake','lake-cold-drop'],
    ['ice-smelt','cold-inflow','lake-cold-drop','north-lake','north-lake'],
    ['snow-char lake-whitefish','north-lake','lake-cold-drop','north-lake','lake-cold-drop'],
    ['frost-salmon','north-lake','cold-inflow','cold-inflow','north-lake'],
    ['ink-minnow','silt-outlet','gravel-inflow','river-run','silt-outlet'],
    ['paper-carp','silt-outlet','lake-cove','silt-outlet','river-pool'],
    ['scholars-sturgeon','lake-channel','river-pool','lake-channel','lake-basin'],
    ['the-footnote','river-pool','river-pool','silt-outlet','river-pool'],
    ['three-spined-stickleback','reed-estuary','reed-pond','meadow-pond','lake-cove'],
    ['crucian-carp','meadow-pond','reed-pond','lake-cove','spring-pond'],
    ['channel-herring','salt-cove','salt-shoal','shelf-break','cold-shelf'],
    ['sand-goby','estuary','sand-shore','salt-cove','salt-cove'],
    ['common-dab','salt-cove','sand-shore','shelf-break','shelf-break'],
    ['atlantic-mackerel','salt-cove','salt-shoal','shelf-break','cold-shelf'],
    ['blue-whiting','shelf-break','cold-shelf','deep-slope','deep-slope'],
    ['porbeagle','shelf-break','cold-shelf','shelf-break','cold-shelf'],
    ['european-flounder','reed-estuary','sand-shore','silt-outlet','estuary'],
    ['thinlip-mullet','reed-estuary','reed-estuary','silt-outlet','salt-cove'],
    ['shoal-smelt','estuary','salt-cove','salt-shoal','north-estuary'],
    ['bullhead','gravel-inflow','cold-inflow','river-riffle','cave-outflow'],
    ['barbel grayling','gravel-inflow','cold-inflow','river-run','river-run'],
    ['brook-lamprey','gravel-inflow','silt-outlet','river-riffle','silt-outlet'],
    ['copper-pollock','salt-shoal','salt-reef','salt-reef','cold-shelf'],
    ['dragonet','salt-cove','sand-shore','salt-reef','salt-cove'],
    ['arctic-cisco','cold-inflow','north-estuary','cold-shelf','north-lake'],
    ['lantern-halibut','shelf-break','cold-shelf','cold-shelf','shelf-break'],
    ['black-scabbardfish','deep-slope','canyon','deep-slope','canyon'],
    ['atlantic-sailfish atlantic-blue-marlin','warm-current','warm-current','warm-current','warm-current'],
    ['blackfin-tuna','outer-bank','outer-bank','outer-bank','outer-bank'],
    ['yellowfin-tuna','outer-bank','warm-current','outer-bank','outer-bank'],
    ['common-dolphinfish','weed-line','weed-line','weed-line','weed-line'],
    ['wahoo','warm-shelf','warm-shelf','warm-shelf','warm-shelf'],
    ['north-atlantic-swordfish','canyon','canyon','canyon','canyon'],
  ])for(const key of keys.split(' '))preferences.set(key,stations);

  const seasonOrder=['spring','summer','autumn','winter'];
  const runsBySpecies=new Map();
  for(const run of runs)for(const key of run.species){
    if(!runsBySpecies.has(key))runsBySpecies.set(key,[]);
    runsBySpecies.get(key).push(run);
  }
  function preferred(key,season) {
    return preferences.get(key)?.[seasonOrder.indexOf(season)];
  }
  function concentration(row,site,habitat,calendar) {
    const home=preferred(row.key,calendar.season);
    if(!home || row.denominator || row.privateCatch)return 1;
    // Protect fixed pools from becoming artificial through-routes.
    if(site.poolId && calendar.season==='winter' && site.depth==='shallow' && site.iceHole===undefined)
      return .75;
    if(row.key==='ballan-wrasse' && habitat==='salt-reef')return isDay(calendar)?1.5:.75;
    if(row.key==='common-dolphinfish')return isDay(calendar)?1.5:.75;
    if(row.key==='lantern-eel' && habitat==='cave-outflow')return isNight(calendar)?1.5:.75;
    if(row.key==='ember-koi')return calendar.season==='autumn'?1.5:1;
    if(row.key==='brown-trout' && site.reachId==='stream-26' && calendar.season==='summer')return 1.5;
    if(row.key==='stream-dace' && site.reachId==='stream-18' && calendar.season==='spring')return 1.5;
    if(row.key==='snow-char' && habitat==='north-lake' && calendar.season==='summer')
      return site.depth==='deep'?1.5:.75;
    return home===habitat?1.5:.75;
  }
  const runStages={
    smelt:[['cold-inflow','river-pool'],['gravel-inflow','river-riffle','river-run']],
    herring:[['salt-cove'],['north-estuary','reed-estuary','estuary'],['salt-harbor']],
    salmon:[['river-pool'],['river-run','cold-inflow'],['gravel-inflow','river-riffle']],
    winter:[['cold-inflow'],['north-lake'],['lake-cold-drop']],
  };
  function activeRun(key,calendar,region,habitat,access,reach) {
    return runsBySpecies.get(key)?.find(run=>runApplies(run,calendar,region,habitat,access,reach));
  }
  function runFocus(run,calendar,region,habitat) {
    const steps=runStages[run.kind];
    if(!steps)return true;
    const day=calendar.day-runStart(run,region,calendar.year,calendar.seed);
    return steps[Math.floor(day*steps.length/run.length)].includes(habitat);
  }

  function abundance(row, context) {
    const calendar = context.calendar;
    if (!active(calendar)) return 1;
    const profile = context.profile;
    const habitat = typeof profile === 'string' ? profile : profile?.waterHabitat ?? profile?.habitat;
    const region = context.region ?? profile?.region;
    const site=context.site??profile;
    const run=activeRun(row.key??row.id,calendar,region,habitat,context.access,site?.reachId);
    if(site?.livingWaters!==true || row.denominator || row.privateCatch)return run?2:1;
    if(run)return 2*(runFocus(run,calendar,region,habitat)?1.5:.75);
    return concentration(row,site,habitat,calendar);
  }

  function locationHint(context) {
    const {site,calendar}=context;
    if(site?.livingWaters!==true || !active(calendar))return null;
    const habitat=site.waterHabitat??site.habitat;
    const run=runs.find(r=>runApplies(r,calendar,site.region,habitat,context.access,site.reachId));
    if(run&&runFocus(run,calendar,site.region,habitat))
      return {smelt:'Smelt flash at the feeder mouth.',herring:'Herring crowd this edge.',
        salmon:'Salmon pause below the gravel.',winter:'Cold-water schools are holding here.',
        offshore:'The warm-water run has reached this seam.'}[run.kind];
    if(habitat==='canyon')return isDay(calendar)?'Try the deep layer for swordfish.':'Look for swordfish near the surface.';
    if(habitat==='salt-reef'&&isDay(calendar))return 'Look for wrasse among the rocks.';
    if(habitat==='cold-inflow'&&calendar.season==='summer')return 'Trout favor the cold side of the seam.';
    if(habitat==='lake-weed'&&calendar.season==='spring')return 'Watch for pike in the weed openings.';
    if(habitat==='weed-line')return 'Try the floating weeds in daylight.';
    if(habitat==='salt-shoal'&&calendar.season==='summer')return 'Mackerel follow bait into the shallows.';
    if(habitat==='north-lake'&&calendar.season==='summer'&&site.depth==='deep')return 'Char shelter below the drop.';
    return null;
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

  return {DAY_MS, isDay, isNight, active, opportunities, eventsBetween, abundance, locationHint, preferred, canMigrate, migratoryHabitat, speciesWindow, windowHint, timeMatches, biteFactor};
})();
if (typeof module !== 'undefined') module.exports = FishingSeasons;
