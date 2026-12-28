// Weather is projected from the household seed, local terrain and played time.
// Forecasts, sleep and live weather all use these same half-open intervals.
const WorldWeather = (() => {
  const Clock = typeof WorldCalendar === 'undefined' ? require('./world_calendar') : WorldCalendar;
  const { DAY, MINUTE } = Clock;
  const unit = n => Math.max(0, Math.min(1, n));
  // Elapsed percentages at low elevation, spring to winter. Clear, rain,
  // falling snow. The balance is dry cloud (occasionally mist or local ash).
  const profiles = [null,
    [[49,12,0],[64,7,0],[43,15,0],[40,12,0]], // Tallyport snow has its own date
    [[38,18,0],[43,21,0],[42,16,0],[49,10,0]],
    [[60,10,0],[82,3,0],[57,12,0],[51,14,0]],
    [[47,15,1],[62,10,0],[45,14,1],[42,5,12]],
    [[52,10,0],[69,5,0],[47,12,0],[44,12,0]],
    [[35,18,2],[48,13,0],[32,19,2],[33,9,10]],
    [[40,6,10],[57,10,0],[36,7,11],[37,1,21]],
    [[48,11,3],[62,9,0],[42,14,3],[42,4,15]]
  ];
  const basin = [[83,3,0],[92,1,0],[82,3,0],[76,5,0]];
  function draw(seed, region, date, stream) {
    let n = seed ^ Math.imul(region, 0x9e3779b1) ^ Math.imul(date, 0x85ebca6b) ^ stream;
    n = Math.imul(n ^ n >>> 16, 0x7feb352d);
    n = Math.imul(n ^ n >>> 15, 0x846ca68b);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }

  // Interpolate over eight tiles. An isolated rock or tree at a habitat seam
  // cannot turn an entire storm on and off as the traveler passes it.
  function site(region, ecology, x, y) {
    const atlas = typeof Geography === 'undefined' ? require('./world_atlas') : Geography;
    const [width,height] = atlas.size;
    if (!Number.isFinite(x) || !Number.isFinite(y)) [x,y] = atlas.towns[region] || [width/2,height/2];
    const east = unit(x/width), latitude = unit(y/height);
    if (!ecology) return { east, latitude, moisture:.5, height:0, desert:0, exposure:0, wet:0, volcanic:0 };
    const left = Math.floor((x-4)/8)*8+4, top = Math.floor((y-4)/8)*8+4;
    const u = (x-left)/8, v = (y-top)/8;
    let moisture=0, heightSum=0, desert=0, exposure=0, wet=0, volcanic=0;
    for (let j=0;j<=1;j++) for (let i=0;i<=1;i++) {
      const sx=Math.min(width-1,Math.max(0,left+8*i)), sy=Math.min(height-1,Math.max(0,top+8*j));
      const weight=(i?u:1-u)*(j?v:1-v);
      if (!weight) continue;
      const habitat=ecology.habitat?.(sx,sy) ?? ecology.at(sx,sy);
      moisture+=weight*ecology.moisture(sx,sy);
      heightSum+=weight*ecology.altitude(sx,sy);
      if (habitat==='desert') desert+=weight;
      if (habitat==='volcanic') volcanic+=weight;
      if (['river','lake','marsh'].includes(habitat)) wet+=weight;
      if (['coast','ridge','alpine'].includes(habitat)) exposure+=weight;
      if (['forest','town'].includes(habitat)) exposure-=weight;
    }
    return {east,latitude,moisture,height:unit((heightSum-.30)/.70),desert:region===3?desert:0,exposure,wet,volcanic};
  }

  function ashPossible(region,local){
    return region===5&&local.volcanic>.25;
  }
  function tallySnow(seed, day) {
    const year = Math.floor(day / 40);
    if (day !== year*40 + 30 + Math.floor(draw(seed,1,year,71)*10)) return null;
    const atMs = Clock.phaseStart(day,'day') + 5*MINUTE;
    return {
      id:'weather:1:snow:'+year, kind:'snow', intensity:.24, atMs,
      endMs:atMs+5*MINUTE, thawMs:Clock.phaseStart(day+1,'dawn'),
      label:'Light snowfall in Tallyport', region:1
    };
  }
  const periods = 6, gap = MINUTE;
  // Variable boundaries leave a short break on either side of each front.
  // The same front sweeps east across the atlas, occasionally reversing.
  function boundary(seed, day, index, east) {
    if (index===0 || index===periods) return (day + index/periods)*DAY;
    const direction = draw(seed,0,day,89)<.16 ? -1 : 1;
    const shift = (draw(seed,index,day,11)-.5)*4 + direction*(east-.5)*5;
    return day*DAY + index*(DAY/periods) + Math.round(shift*MINUTE);
  }
  // The northern and southern edges of a front can differ. The cumulative
  // distribution of their weighted sum restores a uniform percentile at
  // every latitude, so the center of the map still gets extreme weather.
  function pressure(seed,i,day,latitude) {
    const a=Math.min(latitude,1-latitude), b=1-a;
    const n=draw(seed,i,day,17)*(1-latitude)+draw(seed,i,day,19)*latitude;
    if (a===0) return n;
    if (n<a) return n*n/(2*a*b);
    if (n>b) return 1-(1-n)*(1-n)/(2*a*b);
    return (n-a/2)/b;
  }
  function schedule(calendar, region, day, local=site(region)) {
    if (!profiles[region] || !Number.isSafeInteger(day) || day<0) return [];
    const seed=calendar?.seed ?? 0, season=Math.floor(day%40/10);
    const {east,moisture,height,desert,exposure,wet,volcanic}=local;
    const [clear,rain,snow]=profiles[region][season].map((n,i)=>n+(basin[season][i]-n)*desert);
    const lift=height*(1-desert);
    const moistureBias=(moisture-.5)*(1-desert);
    const precipitation=rain+snow+2*moistureBias+lift*(4+2*exposure);
    const cover=100-clear+3*moistureBias+lift*7;
    const special=region===1 && tallySnow(seed,day);
    const events=[];
    let edge=day*DAY;
    for (let i=1;i<=periods;i++) {
      const opening=Math.round(gap*(.16+.68*draw(seed,i,day,61)));
      let atMs=edge+opening;
      edge=boundary(seed,day,i,east);
      let endMs=edge-(gap-opening);
      // Calibrate elapsed time including the guaranteed clear breaks.
      const rank=pressure(seed,i,day,local.latitude)*100*(1-periods*gap/DAY);
      if (rank>=cover) continue;
      if (special && atMs<special.endMs+gap/2 && endMs>special.atMs-gap/2) {
        if (special.atMs-atMs>endMs-special.endMs) endMs=special.atMs-gap/2;
        else atMs=special.endMs+gap/2;
        if (endMs<=atMs) continue;
      }
      // Keep displayed start times on the first playable local minute.
      const minute=DAY/1440;
      atMs=Math.ceil(atMs/minute)*minute;
      if (endMs<=atMs) continue;
      const hour=((atMs+endMs)/2-day*DAY)/DAY;
      const heat=-Math.cos(2*Math.PI*hour);
      const wind=windAt(seed,day,i,local);
      const strength=draw(seed,i,day,43);
      let kind='cloud', intensity=.16+.30*strength, label='Partly cloudy', passSnow=false;
      if (rank<precipitation) {
        // A front carries one air mass. Local daylight and elevation shift
        // its freezing line. Lowland summer showers remain liquid.
        const coldShare=snow/(rain+snow);
        const cold=draw(seed,i,day,47)+.045*heat;
        const threshold=coldShare || (season===1 ? -.55 : -.22);
        const canFreeze=region!==1&&region!==2&&region!==5;
        const frozen=canFreeze&&cold<threshold+.60*lift;
        passSnow=canFreeze&&!frozen&&cold<threshold+.60;
        kind=frozen?'snow':'rain';
        label=frozen?'Snow':passSnow?'Rain · snow on high passes':'Rain';
        intensity=.20+.55*strength;
      } else if (ashPossible(region,local) && draw(seed,i,day,53)<.26*volcanic) {
        kind='ash'; label='Volcanic ash';
      } else if (hour>.1 && hour<.35 && wind<.36 && height<.4 &&
          draw(seed,i,day,59)<.10+.35*moisture+.45*wet) {
        kind='mist'; label='Mist';
        intensity=.24+.30*strength;
      }
      events.push({id:'weather:'+region+':'+day+':'+i,region,kind,label,intensity,atMs,endMs,passSnow});
    }
    if (special) events.push(special);
    return events.sort((a,b)=>a.atMs-b.atMs);
  }
  function windAt(seed,day,i,local) {
    return unit(.78*draw(seed,i,day,83)+.14*local.exposure+.13*local.height);
  }
  function forDays(calendar,region,first,last,local) {
    const events=[];
    for (let day=Math.max(first,0);day<=last;day++) events.push(...schedule(calendar,region,day,local));
    return events;
  }
  function projection(calendar,region,day,local=site(region)) {
    return {local, events:forDays(calendar,region,day-1,day,local)};
  }
  function at(calendar,region,local,prepared) {
    const elapsedMs=calendar?.elapsedMs ?? Clock.snapshot(null).elapsedMs;
    const day=Math.floor(elapsedMs/DAY), seed=calendar?.seed ?? 0;
    const sky=prepared ?? projection(calendar,region,day,local);
    let live, settled, accumulation=0;
    for (const event of sky.events) {
      if (event.atMs>elapsedMs) break;
      if (elapsedMs<event.endMs) live=event;
      if (event.thawMs && elapsedMs<event.thawMs) settled=event;
      if (event.kind==='snow' && !event.thawMs) {
        const fall=unit((elapsedMs-event.atMs)/(event.endMs-event.atMs));
        const melt=unit((elapsedMs-event.endMs)/(DAY*(.5+.4*sky.local.height-.09*sky.local.exposure)));
        accumulation+=event.intensity*.36*fall*(1-melt);
      }
    }
    let index=1;
    while (index<periods && elapsedMs>=boundary(seed,day,index,sky.local.east)) index++;
    const wind=windAt(seed,day,index,sky.local);
    return {kind:'clear',intensity:0,...live,wind,altitude:sky.local.height,
      accumulation:settled?.intensity ?? unit(accumulation),settled};
  }
  function forecast(calendar,region,days=3,local) {
    const {absoluteDay,elapsedMs}=Clock.snapshot(calendar);
    const horizon=elapsedMs+DAY*Math.max(0,Math.min(10,Math.floor(days)));
    return forDays(calendar,region,absoluteDay,Math.floor(horizon/DAY),local)
      .filter(event=>event.endMs>elapsedMs&&event.atMs<horizon);
  }
  function eventsBetween(calendar, region, fromMs, toMs, local) {
    return forDays(calendar, region, Math.floor(fromMs / DAY) - 1, Math.floor(toMs / DAY), local)
      .flatMap(event => [
        event,
        { ...event, id: event.id + ':end', kind: 'weather-end', atMs: event.endMs },
        ...(event.thawMs ? [{ ...event, id: event.id + ':thaw', kind: 'snow-thaw', atMs: event.thawMs }] : [])
      ]).filter(event => event.atMs > fromMs && event.atMs <= toMs)
      .sort((a, b) => a.atMs - b.atMs || a.id.localeCompare(b.id));
  }
  return { site, ashPossible, schedule, projection, at, forecast, eventsBetween };
})();
if (typeof module !== 'undefined') module.exports = WorldWeather;
