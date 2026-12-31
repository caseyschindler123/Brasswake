// Local observations only. A missing lifecycle event cannot prove process death.
const CrashRecorder = (() => {
  const key = 'brasswake.crash.v1', maxLength = 32768;
  const events = new Set(['boot','title','entry','world','art','sound','entered','entryError',
    'sample','error','rejection','pageshow','pagehide','visible','hidden','rotate',
    'frame','paused','contextlost','contextrestored','replaced','update','practice','audio','export',
    'stall','wake','controller']);
  const phases = new Set(['startup','loading','picker','battle','poker','travel','field','paused']);
  // One legend per export keeps synchronous writes small. Never include free-form
  // strings from storage, exceptions, a URL, a worker message or the player.
  const metrics = ['hidden','width','height','running','queued','pending','fadePct',
    'callbacks','steps','draws','worldW','worldH','overlayW','overlayH','imageBytes',
    'imagePending','stripBytes','stripPending','painterClosed','worker','entryPct','prompt',
    'navigation','controlled','stalls','wakes','sceneBytes','scenePending',
    'admittedBytes','evictedBytes','peakBytes','decoding','queuedImages','peakDecoding','decodeFailures','evictions',
    'readmissions','readmittedBytes','buildingBuilds','canvasAllocs','canvasAllocBytes',
    'painterStarts','painterAwake','stripRequests','stripFailures','frameBytes','materialBytes',
    'terrainBuilds','terrainFallbacks','regionalBuilds'];
  const previousLength=metrics.indexOf('navigation')+3;
  const integer = n => Number.isSafeInteger(n) && n >= 0;
  // Keep the original 53 columns readable by an older, offline launch.
  const artColumns=['uptimeMs','workerPeakBytes','lastJobType','lastJobAgeMs','transientBytes','peakTransientBytes',
    'peakCreatureMs','peakMountMs'];
  const jobTypes=['paint','gait','rack'];
  const flag=value=>typeof value==='boolean' ? Number(value) : null;
  const bit=value=>value===0||value===1?value:null;
  const count=value=>integer(value)?value:null;
  function artwork(at,state){
    return [at,count(state.workerPeakBytes),jobTypes.indexOf(state.lastJobType)+1||null,
      count(state.lastJobAgeMs),count(state.transientBytes),count(state.peakTransientBytes),
      count(state.peakCreatureMs),count(state.peakMountMs)];
  }
  function valid(s) {
    return s && integer(s.start) && typeof s.build === 'string' && /^[a-f0-9]{8}$/.test(s.build)
      && typeof s.standalone === 'boolean' && Array.isArray(s.rows) && s.rows.length <= 18;
  }
  function sanitize(s) {
    const {start,build,standalone} = s;
    const lengths=[previousLength,metrics.indexOf('readmissions')+3,metrics.indexOf('painterStarts')+3,metrics.length+3];
    const rows = s.rows.filter(r => Array.isArray(r) && lengths.includes(r.length) &&
      integer(r[0]) && events.has(r[1]) && phases.has(r[2]) && r.slice(3).every(v => v === null || integer(v)))
      .map(r=>r.concat(Array(metrics.length+3-r.length).fill(null)));
    const session={start,build,standalone,rows};
    const life=s.lifecycle;
    if(life&&typeof life==='object'&&!Array.isArray(life)){
      const known=session.lifecycle={discarded:bit(life.discarded)};
      for(const k of ['visible','hidden'])if(integer(life[k]))known[k]=life[k];
      for(const k of ['pageshow','pagehide']){
        const pair=life[k];
        if(Array.isArray(pair)&&pair.length===2&&integer(pair[0]))known[k]=[pair[0],bit(pair[1])];
      }
    }
    if(Array.isArray(s.art)){
      // Earlier six-column samples predate the two synchronous timing peaks.
      session.art=s.art.slice(-6).filter(r=>Array.isArray(r)&&(r.length===6||r.length===artColumns.length)&&
        r.every(v=>v===null||integer(v))&&(r[2]===null||r[2]>=1&&r[2]<=jobTypes.length)&&
        rows.some(row=>row[1]==='sample'&&row[0]===r[0])).map(r=>r.length===6?r.concat(null,null):r);
    }
    return session;
  }
  function open({storage,origin,build,standalone,now,observe,discarded}) {
    const lifecycle={discarded:flag(discarded)};
    const current = {start:Math.round(origin),build:build.slice(0,8),standalone,rows:[],lifecycle};
    if (!valid(current)) current.build='00000000';
    let history = [], saved = false;
    function append(at,event) {
      const state=observe(event), phase=state.phase;
      if(!phases.has(phase))return false;
      const row=[at,event,phase,...metrics.map(k=>{
        const v=state[k];
        return typeof v==='boolean'?Number(v):count(v);
      })];
      const sample=event==='sample'&&artwork(at,state);
      const rows=current.rows;
      rows.push(row);
      if(sample){
        const samples=current.art||=[];
        samples.push(sample);
        if(samples.length>6){
          samples.shift();
          rows.splice(rows.findIndex(r=>r[1]==='sample'),1);
        }
      }
      if(rows.length>18 && rows.shift()[1]==='sample')current.art.shift();
      return true;
    }
    function record(event,persisted) {
      try {
        if (!events.has(event)) return;
        saved = false;
        const at=Math.round(now());
        if(!integer(at))return;
        if(event==='pageshow'||event==='pagehide')lifecycle[event]=[at,flag(persisted)];
        else if(event==='hidden'||event==='visible')lifecycle[event]=at;
        // A display or painter observation may fail during a transition.
        // Keep the trusted timestamp without inventing a game phase.
        let recorded=false;
        try { recorded=append(at,event); } catch { /* A lifecycle timestamp can stand alone. */ }
        if(!recorded&&!Object.hasOwn(lifecycle,event))return;
        const store = storage();
        const raw = store.getItem(key);
        let prior = [];
        if (raw && raw.length<=maxLength) {
          try { prior=JSON.parse(raw); } catch { /* replace malformed diagnostics only */ }
        }
        if (Array.isArray(prior)) history=prior.filter(s=>valid(s)&&s.start!==current.start).slice(-5).map(sanitize);
        // Keep our own output readable at the next boot, even for long counters.
        let data = JSON.stringify([...history,current]);
        while (data.length>maxLength && history.length) {
          history.shift();
          data = JSON.stringify([...history,current]);
        }
        if (data.length>maxLength) return;
        store.setItem(key,data);
        saved = true;
      } catch { /* Quota and privacy restrictions must never interrupt play. */ }
    }
    function report() {
      record('export');
      return JSON.stringify({format:'Brasswake crash 1',saved,columns:['uptimeMs','event','phase',...metrics],artColumns,
        sessions:[...history,current]});
    }
    return {record,report};
  }
  return {open};
})();
if(typeof module!=='undefined')module.exports=CrashRecorder;
