// Only the synthetic walk uses this key. Opening or exporting a report never
// writes, claims a test, or assumes an absent final event proves a crash.
const CrashTrials = (() => {
  const key='brasswake.trials.v1';
  const modes='ABCDEFGHIJKLMNOPQRST',comparison='PSRTQ';
  const sequence=reverse=>reverse?'QTRSP':comparison;
  const duration=mode=>comparison.includes(mode)?120000:mode>='H'?60000:180000;
  const integer=value=>Number.isSafeInteger(value)&&value>=0;
  const validBuild=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
  const endings=['complete','paused','stopped','error'];
  const counters=[
    'distance','laps','waypoint','width','height','standalone','worldW','worldH','overlayW','overlayH','dpr',
    'draws','steps','callbacks','stalls','wakes','frames','frameSamples','medianMs','p95Ms','worstMs','over50','fps','loadMs',
    'sceneBytes','scenePending','imageBytes','imagePending','stripBytes','stripPending','peakBytes','evictions',
    'admittedBytes','evictedBytes','decoding','queuedImages','peakDecoding','decodeFailures','painterClosed','worker',
    'terrainChunks','terrainBytes','terrainBuilds','buildingBytes','buildingBuilds','buildingBudget',
    'stadiumAllocs','stadiumBytes','visibleNpcs','npcTicks','canvasAllocs','canvasAllocBytes',
    'simpleBuildings','hideNpcs','freezeNpcs','smallCache','simpleTerrain','terrainFallbacks',
    'buildingFootprints','npcWarms','suppressedNpcs','readmissions','readmittedBytes',
    'legacyRooms','legacyImages','flatRooms','noWindowActors','continued'
  ];
  // Never copy arbitrary object keys, strings, exceptions, or player records.
  function readings(input) {
    const result={};
    for(const name of counters) {
      const value=input?.[name], n=typeof value==='boolean'?Number(value):value;
      if(!Number.isFinite(n)||n<0||n>Number.MAX_SAFE_INTEGER)continue;
      if(name==='standalone'&&n!==0&&n!==1)continue;
      result[name]=Number.isInteger(n)?n:Math.round(n*1000)/1000;
    }
    return Object.freeze(result);
  }
  function decisive(row) {
    return row.status==='complete'||(row.status==='interrupted'&&row.elapsedMs>0&&
      (comparison.includes(row.mode)?row.latest.distance>0:row.mode>='H'||row.latest.distance!==0));
  }
  function progress(suite,rows,reverse) {
    const row=rows.at(-1);
    if(!row)return {status:'empty',next:null};
    const {status,mode}=row;
    if(status==='running')return {status,next:null};
    if(!decisive(row))return {status,next:mode};
    if(suite==='rooms'){
      const next=sequence(reverse)[rows.filter(decisive).length];
      return next?{status,next}:{status:status==='complete'?'finished':status,next:null};
    }
    if(suite==='single'||mode==='G'||mode==='O')
      return {status:status==='complete'?'finished':status,next:null};
    if(mode==='A'&&status==='complete'){
      const repeat=rows.filter(decisive).length>1;
      return repeat?{status:'inconclusive',next:'B'}:{status,next:'A'};
    }
    return {status,next:modes[modes.indexOf(mode)+1]};
  }
  function restore(raw) {
    if(typeof raw!=='string'||!raw||raw.length>50000)return null;
    const data=JSON.parse(raw);
    if(data?.version!==1||!integer(data.revision)||!validBuild(data.build)||!['adaptive','benchmark','single','rooms'].includes(data.suite)||
      (data.reverse!==undefined&&typeof data.reverse!=='boolean')||
      !Array.isArray(data.results)||!data.results.length||data.results.length>28)return null;
    const results=[];
    for(const item of data.results){
      const {mode,status,start,elapsedMs,samples,latest,peaks}=item;
      const expected=results.length?progress(data.suite,results,data.reverse).next:
        data.suite==='rooms'?sequence(data.reverse)[0]:
        data.suite==='adaptive'?'A':data.suite==='benchmark'?'H':mode;
      if(typeof mode!=='string'||mode.length!==1||!modes.includes(mode)||mode!==expected||
        !['running','interrupted',...endings].includes(status)||!integer(start)||!integer(elapsedMs)||
        !integer(samples)||(status==='complete'&&elapsedMs<duration(mode))||
        (status==='running'&&results.length!==data.results.length-1)||
        !latest||typeof latest!=='object'||Array.isArray(latest)||!peaks||typeof peaks!=='object'||Array.isArray(peaks))return null;
      results.push(Object.freeze({mode,status:status==='running'?'interrupted':status,start,elapsedMs,samples,
        latest:readings(latest),peaks:readings(peaks),...previousSample(item.previous,elapsedMs)}));
    }
    return {revision:data.revision,build:data.build,suite:data.suite,reverse:data.reverse,results:Object.freeze(results)};
  }

  // Only the last interval is needed to distinguish a burst from steady growth.
  function previousSample(sample,ms){
    if(!integer(sample?.elapsedMs)||sample.elapsedMs>=ms)return {};
    const previous={elapsedMs:sample.elapsedMs};
    for(const name of ['admittedBytes','readmittedBytes','evictions','buildingBuilds','canvasAllocBytes','decoding','queuedImages']){
      if(integer(sample[name]))previous[name]=sample[name];
    }
    return {previous:Object.freeze(previous)};
  }

  function open({storage,build,now=Date.now}) {
    let raw, data, fault=null;
    try {
      raw=storage().getItem(key)??null;
      if(raw!==null){
        try {data=restore(raw);}catch { /* Reject incomplete records. */ }
        if(!data)fault='malformed';
      }
    } catch {fault='storage';}
    if(!validBuild(build))fault='state';

    function view(error=fault) {
      const results=data?.results||[],mode=results.at(-1)?.mode??null;
      const stale=!!data&&data.build!==build;
      const {status,next}=progress(data?.suite,results,data?.reverse);
      if(stale&&!error)error='stale';
      return {ok:!error,error,stale,build:data?.build||(validBuild(build)?build:null),suite:data?.suite??null,
        revision:data?.revision,reverse:data?.reverse,mode,durationMs:mode?duration(mode):null,status,next:error?null:next,results};
    }
    function inspect() {
      if(!fault){
        try {if((storage().getItem(key)??null)!==raw)fault='conflict';}
        catch {fault='storage';}
      }
      return view();
    }
    function write(suite,results,reverse=data?.reverse) {
      // Preserve every decisive run. Bound repeated pauses and retries even
      // when every counter is populated with a large value.
      // A replacement claim can have the same start millisecond as its owner.
      const revision=((data?.revision??0)+1)%Number.MAX_SAFE_INTEGER;
      const candidate={version:1,revision,build,suite,reverse,results};
      let text=JSON.stringify(candidate);
      while(results.length>28||text.length>49000){
        const i=results.findIndex(row=>!decisive(row));
        if(i<0||i===results.length-1)return view('state');
        results.splice(i,1);
        text=JSON.stringify(candidate);
      }
      try {
        const store=storage();
        if((store.getItem(key)??null)!==raw)return view(fault='conflict');
        store.setItem(key,text);
        const saved=store.getItem(key)??null;
        if(saved!==text)return view(fault=saved===raw?'storage':'conflict');
      } catch {return view(fault='storage');}
      raw=text;
      Object.freeze(results);
      data=candidate;
      fault=null;
      return view();
    }
    function claim(action) {
      const current=view();
      if(fault&&fault!=='malformed')return current;
      let suite,mode,rows=[],reverse=data?.reverse;
      if(action==='start'){suite='adaptive';mode='A';}
      else if(action==='benchmark'){suite='benchmark';mode='H';}
      else if(action==='rooms'){suite='rooms';reverse=reverse===false;mode=sequence(reverse)[0];}
      else if(typeof action==='string'&&/^single-[A-T]$/.test(action)){suite='single';mode=action.at(-1);}
      else {
        if(!current.ok)return current;
        if(!current.next||action!==(current.status==='inconclusive'?'rest':'continue'))return view('state');
        suite=current.suite;
        mode=current.next;
        rows=current.results.slice();
      }
      if(current.status==='running')return view('state');
      const start=now();
      if(!integer(start))return view('state');
      rows.push(Object.freeze({mode,status:'running',start,elapsedMs:0,samples:0,latest:readings(),peaks:readings()}));
      return write(suite,rows,reverse);
    }
    function update(status,elapsedMs,metrics) {
      if(fault)return view();
      const row=data?.results.at(-1);
      if(row?.status!=='running'||!Number.isFinite(elapsedMs)||elapsedMs<0)return view('state');
      const ms=Math.round(elapsedMs);
      if(!integer(ms)||ms<row.elapsedMs||(status==='complete'&&ms<duration(row.mode)))return view('state');
      const latest=metrics==null?row.latest:readings(metrics), peaks={...row.peaks};
      for(const [name,value] of Object.entries(latest))peaks[name]=Math.max(peaks[name]??0,value);
      const next=Object.freeze({...row,status,elapsedMs:ms,samples:row.samples+(status==='running'?1:0),
        latest,peaks:Object.freeze(peaks),...(row.samples&&(status==='running'||status==='complete')?
          previousSample({...row.latest,elapsedMs:row.elapsedMs},ms):{})});
      return write(data.suite,[...data.results.slice(0,-1),next]);
    }
    const sample=(elapsedMs,metrics)=>update('running',elapsedMs,metrics);
    const end=(status,elapsedMs=data?.results.at(-1)?.elapsedMs,metrics)=>
      endings.includes(status)?update(status,elapsedMs,metrics):view('state');
    const report=()=>JSON.stringify({format:'Brasswake trials 1',...inspect()});
    return {inspect,claim,sample,end,report};
  }
  return {open};
})();
if(typeof module!=='undefined')module.exports=CrashTrials;
