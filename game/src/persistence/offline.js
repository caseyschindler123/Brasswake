/* Download state is separate from player state; rendering never replaces a focused control. */
const Offline = (() => {
  const version=document.querySelector('meta[name="brasswake-release"]').content;
  const base=new URL('./', location.href);
  const state={supported:!!(isSecureContext && navigator.serviceWorker && window.caches), checking:true, ready:false, busy:false, bytes:0, total:0, remote:null, active:null, error:''};
  let registration, started=false;
  let lastStatus, verifiedBytes=0;
  const mb = bytes => (bytes/1e6).toFixed(bytes < 10e6 ? 1 : 0) + ' MB';
  function presentation() {
    const reopen=state.ready && state.active!==version;
    const update=state.ready && state.remote && state.remote!==state.active;
    const label=state.busy?'Downloading…':reopen?'Open downloaded game':state.error?'Retry download':update?'Update offline copy':'Download for offline play';
    const title=state.busy?'Downloading offline copy':state.error?(state.ready?'Previous offline copy is safe':'Download incomplete'):state.ready?'Ready for offline play':state.checking?'Checking offline copy…':'Play anywhere';
    const note=state.error || (state.busy?`${mb(state.bytes)} of ${mb(state.total)}. Keep the game open.`:reopen?'Your download is ready. Open it to finish the update.':state.ready?'All artwork and music are saved on this device.':!state.supported?'Open the hosted game in Safari or Chrome to download it.':`Download the whole game${state.total?' · '+mb(state.total):''}, including artwork and music.`);
    return {title,note,label,reopen,show:!state.ready||!!state.error||reopen||update};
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
    const ready=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('registration')),15000))]);
    return ready.active;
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
      arm(); target.postMessage({type,version},[channel.port2]);
    });
  }
  async function refresh() {
    if(!state.supported){state.checking=false;publishStatus();return;}
    if(state.busy)return;
    try {
      const copy=await request('status'); state.ready=copy.ready; state.active=copy.version;
      verifiedBytes=copy.ready ? copy.bytes : 0;
      if(copy.bytes)state.total=copy.bytes;
    } catch(_){state.ready=false;}
    state.checking=false;publishStatus();
    try {
      const r=await fetch(new URL('offline-manifest.json',base),{cache:'no-store',signal:AbortSignal.timeout(10000)});
      if(!r.ok)throw 0;const m=await r.json();state.remote=m.version;if(!state.ready)state.total=m.bytes;
    } catch(_){}
    state.checking=false;publishStatus();
  }
  async function download() {
    if(!state.supported||state.busy)return;
    state.busy=true;state.error='';state.bytes=0;publishStatus();
    try {
      /* Persistence is best effort; readiness depends on verified cached files. */
      if(navigator.storage && navigator.storage.persist)navigator.storage.persist().catch(()=>{});
      const result=await request('download');state.ready=result.ready;state.active=result.version;state.total=result.bytes;
      verifiedBytes=result.ready ? result.bytes : 0;
    } catch(e){
      state.error=e.message==='quota'?'There isn’t enough device storage. Free some space, then retry.':e.message==='integrity'?'The game changed during the download. Retry when you’re connected.':'The download stopped. Reconnect and retry; saved progress is safe.';
      try {
        const copy=await request('status');
        state.ready=copy.ready;state.active=copy.version;
        verifiedBytes=copy.ready ? copy.bytes : 0;
      }catch(_){}
    }
    state.busy=false;state.checking=false;publishStatus();
  }
  function init(){
    if(started)return;started=true;refresh();
    window.addEventListener('online',refresh);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
  }
  return {init,download,refresh,status,reopen:()=>presentation().reopen};
})();
