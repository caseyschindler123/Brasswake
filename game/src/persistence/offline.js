/* Download state is separate from player state; rendering never replaces a focused control. */
const Offline = (() => {
  const version=document.querySelector('meta[name="brasswake-release"]').content;
  const base=new URL('./', location.href);
  const state={supported:!!(isSecureContext && navigator.serviceWorker && window.caches), checking:true, ready:false, busy:false, bytes:0, total:0, remote:null, active:null, error:''};
  let registration, started=false, checking;
  let lastStatus, verifiedBytes=0;
  const mb = bytes => (bytes/1e6).toFixed(bytes < 10e6 ? 1 : 0) + ' MB';
  const short = id => id.slice(0,8);
  function constrained() {
    const link = navigator.connection;
    return link?.saveData || link?.type === 'cellular' || ['slow-2g','2g','3g'].includes(link?.effectiveType);
  }
  function presentation() {
    const update=!!state.remote && state.remote!==state.active;
    const reopen=state.ready && state.active!==version && !update;
    const refreshOnline=!state.ready && !!state.remote && state.remote!==version;
    const notice=state.busy && state.ready?'Updating offline copy':reopen?'Update ready in Offline play':
      (state.ready && update) || refreshOnline?'Update in Offline play':'';
    const badge=['Version '+short(version),notice].filter(Boolean).join(' · ');
    const versions=['Playing '+short(version),state.ready && 'Offline '+short(state.active),
      state.remote && 'Latest '+short(state.remote)].filter(Boolean).join(' · ');
    const label=state.busy?'Downloading…':reopen?'Save and open update':state.error?'Retry download':state.ready?'Update offline copy':'Download for offline play';
    const title=state.busy?'Preparing offline copy':state.error?(state.ready?'Previous offline copy is safe':'Download incomplete'):reopen?'Update ready':state.ready?'Ready for offline play':state.checking?'Checking offline copy…':'Play anywhere';
    const note=state.error || (state.busy?`${mb(state.bytes)} of ${mb(state.total)} checked. Keep the game open.`:
      reopen?'The update will open next time you start the game. You can also save and open it now.':
      state.ready && update?'Your offline copy still works. Use Wi-Fi to download the update.':
      state.ready?'All artwork and music are saved on this device.':
      !state.supported?'Open the hosted game in Safari or Chrome to download it.':
      `Download the whole game${state.total?' · '+mb(state.total):''}, including artwork and music.`);
    return {title,note,label,reopen,refreshOnline,badge,versions,show:!state.ready||!!state.error||reopen||update};
  }
  function status() {
    const complete = state.ready && !state.busy;
    return Object.freeze({
      ...presentation(),
      disabled: !state.supported || state.checking || state.busy,
      busy: state.busy,
      bytes: complete ? verifiedBytes : state.busy ? state.bytes : 0,
      total: complete ? verifiedBytes : state.total
    });
  }

  function publishStatus(progressReport=false) {
    const p=status();
    if (progressReport || !lastStatus || Object.keys(p).some(key => p[key] !== lastStatus[key])) {
      lastStatus = p;
      window.dispatchEvent(new CustomEvent('brasswake-offline-status', { detail:p }));
    }
  }
  async function worker() {
    registration ||= await navigator.serviceWorker.register(new URL('service-worker.js',base), {scope:base.pathname, updateViaCache:'none'});
    let timer;
    try {
      const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('registration')),15000);});
      return (await Promise.race([navigator.serviceWorker.ready,timeout])).active;
    } finally {clearTimeout(timer);}
  }
  async function request(type) {
    const target=await worker();
    return new Promise((resolve,reject)=>{
      const channel=new MessageChannel(); let timer;
      const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{channel.port1.close();reject(new Error('timeout'));},60000);};
      channel.port1.onmessage=({data})=>{
        arm();
        if(data.type==='progress'){state.bytes=data.bytes;state.total=data.total;publishStatus(true);return;}
        clearTimeout(timer);channel.port1.close();data.type==='error'?reject(new Error(data.error)):resolve(data);
      };
      arm(); target.postMessage({type,version,canPrepare:true,expected:state.remote},[channel.port2]);
    });
  }
  function installed(copy) {
    state.ready=copy.ready;
    state.active=copy.version;
    verifiedBytes=copy.ready ? copy.bytes : 0;
    if(copy.bytes)state.total=copy.bytes;
  }
  async function check() {
    if(!state.supported){state.checking=false;publishStatus();return;}
    let copy;
    try {
      copy=await request('status');
      installed(copy);
    } catch(_){state.ready=false;state.active=null;}
    state.checking=false;publishStatus();
    try {
      const r=await fetch(new URL('offline-manifest.json',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok || r.redirected)throw Error('network');
      const m=await r.json();
      if(!/^[a-f0-9]{64}$/.test(m.version) || !Number.isSafeInteger(m.bytes) || m.bytes<0)throw Error('manifest');
      state.remote=m.version;
      if(!state.ready)state.total=m.bytes;
      if(copy?.ready && copy.canPrepare && state.remote!==state.active && !constrained())return download(true);
      if(state.ready && state.remote===state.active)state.error='';
    } catch(_){state.remote=null;}
    publishStatus();
  }
  function refresh(){
    if(!checking && !state.busy)checking=check().finally(()=>{checking=null;});
    return checking;
  }
  async function download(automatic=false) {
    if(!state.supported||state.busy)return;
    state.busy=true;state.error='';state.bytes=0;publishStatus();
    try {
      /* Persistence is best effort; readiness depends on verified cached files. */
      if(!automatic && navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
      const result=await request(automatic?'prepare':'download');
      installed(result);
      if(!result.deferred)state.remote=result.version;
    } catch(e){
      state.error=e.message==='quota'?'There isn’t enough device storage. Free some space, then retry.':e.message==='integrity'?'The game changed during the download. Retry when you’re connected.':'The download stopped. Reconnect and retry; saved progress is safe.';
      try {
        installed(await request('status'));
      }catch(_){}
    }
    state.busy=false;state.checking=false;publishStatus();
  }
  function init(){
    if(started)return;started=true;refresh();
    window.addEventListener('online',refresh);
    window.addEventListener('pageshow',e=>{if(e.persisted)refresh();});
    navigator.serviceWorker?.addEventListener('controllerchange',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  }
  return {init,download,refresh,status};
})();
