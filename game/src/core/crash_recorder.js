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
    return {start,build,standalone,rows};
  }
  function open({storage,origin,build,standalone,now,observe}) {
    const current = {start:Math.round(origin),build:build.slice(0,8),standalone,rows:[]};
    if (!valid(current)) current.build='00000000';
    let history = [], saved = false;
    function record(event) {
      try {
        if (!events.has(event)) return;
        saved = false;
        const state = observe();
        if (!phases.has(state.phase)) return;
        const row = [Math.round(now()),event,state.phase,...metrics.map(k => {
          const v=state[k];
          return typeof v==='boolean' ? Number(v) : integer(v) ? v : null;
        })];
        const rows = current.rows;
        rows.push(row);
        // Reserve space for transitions even during a long play session.
        if (rows.filter(r=>r[1]==='sample').length>6) rows.splice(rows.findIndex(r=>r[1]==='sample'),1);
        if (rows.length>18) rows.shift();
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
      return JSON.stringify({format:'Brasswake crash 1',saved,columns:['uptimeMs','event','phase',...metrics],
        sessions:[...history,current]});
    }
    return {record,report};
  }
  return {open};
})();
if(typeof module!=='undefined')module.exports=CrashRecorder;
