/* The only persistent writes from this isolated Practice document are its
   trial log and a one-use, per-tab navigation ticket. Never import a save. */
const CrashLab = (() => {
  const url = new URL(location.href);
  const active = PracticeBoot.active && url.searchParams.get('practice') === 'crash-test';
  if (!active) return Object.freeze({active:false,mode:''});

  const names = {
    A:'Tallyport baseline', B:'Simple buildings', C:'Hide NPC art', D:'Freeze NPC schedules',
    E:'Smaller building caches', F:'Simple terrain', G:'Combined changes',
    H:'Standing in town', I:'Tight circles', J:'Tournament circuit', K:'Town streets',
    L:'Wilderness', M:'Mountain approach', N:'Circuit at 115% zoom', O:'Circuit at 200% zoom',
    P:'Original rooms and images', Q:'Covered openings', R:'Current game',
    S:'Cropped rooms with original images', T:'Cropped rooms without indoor figures'
  };
  const build = document.querySelector('meta[name="brasswake-release"]')?.content || '';
  const log = CrashTrials.open({storage:()=>window.localStorage,build,now:Date.now});
  const ticket = 'brasswake.trials.next';
  const home = () => PracticeBoot.url('crash-test');
  let state = log.inspect(), mode = '', notice = '', leaving = false, continued = false;
  try {
    const raw = sessionStorage.getItem(ticket);
    if (raw) {
      sessionStorage.removeItem(ticket);
      const arm = JSON.parse(raw);
      if (arm.id && arm.id === url.searchParams.get('run') && arm.build === build &&
          Date.now() >= arm.time && Date.now()-arm.time < 120000 && !document.hidden &&
          arm.previous === fingerprint(state)) {
        state = log.claim(arm.action);
        if (state.ok && state.status === 'running'){
          mode = state.mode;
          continued = arm.automatic===true;
        }
      } else notice = 'Launch expired or results changed. Check the results before continuing.';
    }
  } catch { notice = 'This tab could not open a test. Allow browser storage and try again.'; }

  function fingerprint(s) {
    const last = s.results?.at(-1);
    return [s.build,s.revision,s.reverse,s.suite,s.status,s.mode,s.next,last?.start,last?.elapsedMs].join('/');
  }
  if (mode) {
    // This document owns a disposable world. Seed its choices before world construction.
    let seed = 123456789;
    Math.random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
    PracticeBoot.storage.setItem('brasswake.visibility',JSON.stringify({
      zoom:mode==='N'?115:mode==='O'?200:123, radius:48, transparency:51
    }));
  }
  function place(actor) {
    actor.region = 1;
    actor.pos = Scene.crashStart(mode);
  }

  let panel, message, line, clock, walk, timer, wake, startTime, lastSample, scene, observe;
  let progress = {}, metrics = {}, lastDraws = 0, quiet = 0;
  function element(parent,tag,text) {
    const item = document.createElement(tag);
    if (text != null) item.textContent = text;
    parent.append(item);
    return item;
  }
  function button(parent,label,fn) {
    const item = element(parent,'button',label);
    item.type = 'button';
    item.addEventListener('click',fn);
    return item;
  }
  function launch(action,automatic=false) {
    if (leaving || document.hidden) return;
    try {
      const id = Array.from(crypto.getRandomValues(new Uint32Array(3))).join('-');
      const next = home();
      next.searchParams.set('run',id);
      sessionStorage.setItem(ticket,JSON.stringify({id,action,automatic,time:Date.now(),build,previous:fingerprint(state)}));
      leaving = true;
      location.replace(next);
    } catch {
      leaving = false;
      message.textContent = 'Could not start another test. Check browser storage and reopen Crash testing.';
    }
  }

  // Keep the shared URL short. No account fields, timestamps, identifiers,
  // arbitrary text, original page address or raw storage in the draft.
  function draft() {
    const issue = new URL('https://github.com/caseyschindler123/Brasswake/issues/new');
    const rows = state.results.map(r => {
      const m=r.latest, p=r.peaks, prev=r.previous;
      const mib = n => n == null ? '-' : Math.round(n/1048576);
      const delta = name => prev?.[name]!=null && m[name]>=prev[name] ? m[name]-prev[name] : null;
      return [r.mode,r.status,Math.floor(r.elapsedMs/1000),m?.fps,m?.p95Ms,m?.over50,
        m?.distance==null?null:Math.round(m.distance),m?.waypoint,m?.laps,
        mib(p?.imageBytes),mib(p?.buildingBytes),mib(p?.terrainBytes),p?.visibleNpcs,m?.stalls,
        m.continued,m.loadMs,mib(m.admittedBytes),mib(m.readmittedBytes),m.evictions,m.buildingBuilds,
        mib(m.canvasAllocBytes),m.stadiumAllocs,m.decoding,m.queuedImages,
        prev?r.elapsedMs-prev.elapsedMs:null,mib(delta('admittedBytes')),mib(delta('readmittedBytes')),
        delta('evictions'),delta('buildingBuilds'),mib(delta('canvasAllocBytes'))]
        .map(v=>v??'-').join(' ');
    });
    const device = state.results.find(r=>r.latest?.width)?.latest;
    const spec = device ? [device.width,device.height,device.dpr,device.standalone].join('/') : 'unknown';
    const header = ['Brasswake trials 1 · '+state.suite+' · '+state.build,
      'Width/height/DPR/standalone '+spec,
      'Unfinished runs are possible interruptions. Memory columns are estimates in MiB.',
      '    Case status sec fps p95ms over50 tiles point laps image building terrain NPC stalls auto loadMs admitted repeat evict builds canvas pitch decoding queued lastMs +image +repeat +evict +builds +canvas'];
    issue.searchParams.set('title','Brasswake phone test '+state.build.slice(0,8));
    do {
      issue.searchParams.set('body',[...header,...rows.map(row=>'    '+row)].join('\n'));
      if(issue.href.length<1850)break;
      rows.shift();
      header[2]='Earlier attempts omitted. Interruptions unconfirmed. Estimates in MiB.';
    } while(rows.length);
    return issue.href;
  }
  function dashboard() {
    const sheet = element(panel,'section');
    element(sheet,'small','BRASSWAKE   /   '+build.slice(0,8));
    element(sheet,'h1','Crash testing');
    element(sheet,'p','A temporary hero runs through Tallyport. Your saves stay separate. Keep the game visible and the phone in one orientation.');
    message = element(sheet,'p',notice);
    message.setAttribute('role','status');
    const results = state.results || [];
    if(state.error) message.textContent = ({
      stale:'These results are from another build. Copy them before starting over.',
      storage:'Results cannot be saved. Allow browser storage to test.',
      conflict:'Another tab changed the results. Reopen Crash testing.',
      malformed:'The previous test record is unreadable. Start a new run to replace it.'
    })[state.error] || 'The test could not start. Reopen Crash testing.';
    if(results.length) {
      const last = results.at(-1);
      element(sheet,'h2','Results · '+state.build.slice(0,8));
      const summary = {interrupted:'Possible interruption. This alone cannot confirm a crash.',
        paused:'The app left the foreground. Continue to repeat this test.',
        stopped:'Stopped. Continue to repeat this test.',error:'Test could not complete. Check the connection and retry.',
        finished:'Testing complete.',inconclusive:'Both baselines finished. The crash did not reproduce.',
        complete:'Test complete.'};
      element(sheet,'p',summary[state.status]||summary[last.status]||'Review the last test before continuing.');
      const list=element(sheet,'ol');
      for(const result of results){
        const fps=result.latest?.fps;
        element(list,'li',result.mode+' · '+names[result.mode]+' · '+result.status+' · '+
          Math.floor(result.elapsedMs/1000)+'s'+(fps!=null?' · '+fps+' fps':''));
      }
      if(state.ok && state.next) {
        const rest=state.status==='inconclusive';
        button(sheet,rest?'Run comparisons anyway':'Continue · '+state.next+' '+names[state.next],
          ()=>launch(rest?'rest':'continue')).className='lab-primary';
      }
      const report=log.report();
      const box=element(sheet,'textarea');
      box.readOnly=true;
      box.setAttribute('aria-label','Full test results');
      box.value=report;
      box.hidden=true;
      button(sheet,'Copy results',async()=>{
        try {
          await navigator.clipboard.writeText(report);
          message.textContent='Results copied.';
        } catch {
          message.textContent='Select and copy the report below.';
          box.hidden=false;
          box.focus();
          box.select();
        }
      });
      const share=element(sheet,'details');
      element(share,'summary','Share publicly on GitHub');
      element(share,'p','GitHub will receive the build, screen dimensions, test outcomes and selected counters when you open the draft. Submitting publishes it under your GitHub account.');
      const link=element(share,'a','Review GitHub draft ↗');
      link.href=draft();
      link.target='_blank';
      link.rel='noopener noreferrer';
    }
    if(!['storage','conflict'].includes(state.error)){
      const picker=element(sheet,results.length?'details':'div');
      if(results.length)element(picker,'summary','Start over');
      if(results.length || state.error==='malformed')element(picker,'p','Starting a new test replaces the previous results. Copy them first.');
      button(picker,'Compare interiors',()=>launch('rooms')).className='lab-primary';
      element(picker,'p','Five 2-minute walks through town, plus loading. Results save automatically. After a restart, come back here and choose Continue.');
      button(picker,'Start automatic testing',()=>launch('start')).className='lab-primary';
      element(picker,'p','3 minutes per test. Stops after two clean baselines. If the app restarts, return here and tap Continue.');
      const more=element(picker,'details');
      element(more,'summary','Performance tests');
      element(more,'p','Compare eight one-minute runs, or pick one test. Loading time is separate.');
      button(more,'Run performance suite · H–O',()=>launch('benchmark'));
      const select=element(more,'select');
      select.setAttribute('aria-label','Individual test');
      for(const [id,name] of Object.entries(names))element(select,'option',id+' · '+name).value=id;
      button(more,'Run selected test',()=>launch('single-'+select.value));
    }
    button(sheet,'Back to characters',()=>location.replace(PracticeBoot.url()));
  }

  // Observe actual game frame callbacks. Accumulate bounded 0.1 ms buckets
  // instead of spawning a second animation loop or keeping a per-frame trace.
  const bins = new Uint32Array(10001);
  let previous, count=0, worst=0, slow=0;
  function frame(ts) {
    if(startTime==null || leaving)return;
    if(previous!=null) {
      const ms=Math.max(0,ts-previous);
      bins[Math.min(10000,Math.round(ms*10))]++;
      count++;
      worst=Math.max(worst,ms);
      if(ms>50)slow++;
    }
    previous=ts;
  }
  function percentile(q) {
    let remaining=Math.ceil(count*q);
    for(let i=0;i<bins.length;i++)if((remaining-=bins[i])<=0)return i/10;
    return 0;
  }
  function measure(ms) {
    const raw=observe();
    return {...raw,...scene.labStats(),...progress,continued:Number(continued),loadMs:Math.round(startTime),dpr:devicePixelRatio,
      standalone:Number(navigator.standalone===true||matchMedia('(display-mode: standalone)').matches),
      frameSamples:count,fps:Math.round(count*10000/Math.max(1,ms))/10,
      medianMs:percentile(.5),p95Ms:percentile(.95),worstMs:Math.round(worst*10)/10,over50:slow};
  }
  let ended=false;
  function finish(status) {
    if(ended || !mode)return;
    ended=true;
    clearInterval(timer);
    void wake?.release().catch(()=>{});
    const ms=startTime==null?0:performance.now()-startTime;
    if(state.ok)state=log.end(status,ms,metrics);
    try {walk?.stop?.();scene?.pause();}catch { /* Never block leaving a broken scene. */ }
    if(!state.ok){
      message.textContent='Results could not be saved. Return to Crash testing to check the last checkpoint.';
      return;
    }
    if(document.hidden||leaving)return;
    if(status==='complete' && state.next && state.status!=='inconclusive')launch('continue',true);
    else location.replace(home());
  }
  function tick() {
    try {
      if(ended)return;
      if(document.hidden)return finish('paused');
      if(startTime==null){
        if(performance.now()>120000)finish('error');
        return;
      }
      const ms=performance.now()-startTime;
      if(walk)progress=walk.tick();
      if(ms-lastSample<2000 && ms<state.durationMs)return;
      metrics=measure(ms);
      if(!metrics.running || (quiet=lastDraws===metrics.draws?quiet+1:0)>=3)return finish('error');
      lastDraws=metrics.draws;
      lastSample=ms;
      if(ms>=state.durationMs)return finish(count && (!walk||progress.distance>0)?'complete':'error');
      state=log.sample(ms,metrics);
      if(!state.ok)return finish('error');
      clock.value=ms;
      line.textContent=Math.ceil((state.durationMs-ms)/1000)+'s · '+metrics.fps+' fps';
    } catch(error) {console.error(error);finish('error');}
  }
  function entered(world,read,failed) {
    if(ended)return;
    if(failed)return finish('error');
    scene=world;
    observe=read;
    try {
      if(mode!=='H')walk=scene.crashRoute(mode);
      startTime=performance.now();
      lastSample=-2000;
      tick();
    } catch(error) {console.error(error);finish('error');}
  }
  function open(failed) {
    panel=element(document.body,'aside');
    panel.id='crash-lab';
    panel.setAttribute('data-document-navigation','');
    panel.setAttribute('aria-label','Crash testing');
    document.getElementById('app').inert=true;
    if(!mode)return dashboard();
    panel.className='lab-running';
    const bar=element(panel,'section');
    const info=element(bar,'div');
    element(info,'b',mode+' · '+names[mode]);
    line=element(info,'span','Loading…');
    clock=element(info,'progress');
    clock.max=state.durationMs;
    button(bar,'Stop',()=>ended?location.replace(home()):finish('stopped'));
    message=element(bar,'span');
    if(failed)return finish('error');
    timer=setInterval(tick,150);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)finish('paused');
      else if(ended&&!leaving)location.replace(home());
    });
    window.addEventListener('pagehide',()=>{leaving=true;finish('paused');});
    window.addEventListener('keydown',event=>{
      if(event.key==='Escape')finish('stopped');
      if(event.target!==panel.querySelector('button'))event.stopImmediatePropagation();
    },true);
    navigator.wakeLock?.request('screen').then(lock=>{
      if(ended)return lock.release();
      wake=lock;
    }).catch(()=>{});
  }
  return Object.freeze({active,mode,place,open,entered,frame,fail:()=>finish('error')});
})();
