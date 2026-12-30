// Every path resolves through the same measured study receipt. No lookup by file age.
const CharacterBank=(()=>{
  const ready=new Map(), active=new Map(), failed=new Map();
  const budget=112*1024*1024,decodeLimit=2;
  const legacyImages=typeof CrashLab!=='undefined'&&['P','S'].includes(CrashLab.mode);
  const waiting=new Map(),visible=new Set();
  // Paths are from the fixed pack. Never retain an evicted image for diagnostics.
  const admitted=new Set();
  let readmissions=0,readmittedBytes=0;
  let used=0,revision=0,decoding=0,servedVisible=false;
  let admittedBytes=0,evictedBytes=0,evictions=0,peakBytes=0,peakDecoding=0,decodeFailures=0;
  const path=k=>CharacterData.routes[k];
  const url=k=>path(k)?'art/characters/'+path(k):null;
  function request(key,urgent){
    const p=path(key);
    if(!p){failed.set(key,Infinity);return Promise.resolve(null)}
    if(ready.has(p))return Promise.resolve(ready.get(p));
    if(active.has(p)){
      if(urgent&&waiting.has(p))visible.add(p);
      return active.get(p);
    }
    if(failed.get(key)>Date.now())return Promise.resolve(null);
    const task=new Promise(resolve=>waiting.set(p,{key,resolve}));
    active.set(p,task);
    if(urgent)visible.add(p);
    pump();
    return task;
  }
  const load=key=>request(key,false);
  // Start both fetch and decode inside a slot. Alternate visible demand with
  // the oldest request so a moving camera cannot starve entry or a portrait.
  function pump(){
    while(decoding<decodeLimit&&waiting.size){
      servedVisible=!servedVisible&&visible.size>0;
      const p=(servedVisible?visible:waiting).keys().next().value;
      const {key,resolve}=waiting.get(p);
      waiting.delete(p);
      visible.delete(p);
      decoding++;
      peakDecoding=Math.max(peakDecoding,decoding);
      decode(key,p).then(im=>{
        decoding--;
        active.delete(p);
        resolve(im);
        pump();
      });
    }
  }
  async function decode(key,p){
    let timer;
    try{
      const im=new Image();
      im.decoding='async';
      im.src=url(key);
      // A stalled iOS decode must not occupy one of the two slots forever.
      // A late completion cannot enter the bank after timeout or retry.
      const decoded=im.decode();
      if(typeof setTimeout==='function'){
        await Promise.race([decoded,new Promise((_,reject)=>{
          timer=setTimeout(()=>{
            reject(Error('Character image timed out'));
            im.removeAttribute('src');
          },60000);
        })]);
      }else await decoded;
      const bytes=im.width*im.height*4;
      peakBytes=Math.max(peakBytes,used+bytes);
      while(ready.size&&used+bytes>budget){
        const [id,old]=ready.entries().next().value;
        const size=old.width*old.height*4;
        evictions++;evictedBytes+=size;used-=size;
        ready.delete(id);
      }
      used+=bytes;admittedBytes+=bytes;
      if(admitted.has(p)){readmissions++;readmittedBytes+=bytes}
      else admitted.add(p);
      ready.set(p,im);
      failed.delete(key);
      revision++;
      return im;
    }catch{
      decodeFailures++;
      failed.set(key,Date.now()+4000);
      return null;
    }finally{
      if(timer!==undefined)clearTimeout(timer);
    }
  }
  // Keep the decoded set available for one synchronous composition even
  // if a later sheet evicts an earlier one while the request is in flight.
  let drawing;
  async function compose(keys,draw){
    const resolved=await Promise.all(keys.map(load));
    const previous=drawing;
    try{
      drawing=new Map(keys.map((k,i)=>[path(k),resolved[i]]));
      return draw();
    }finally{drawing=previous}
  }
  function image(key){
    const p=path(key),im=ready.get(p);
    if(drawing?.has(p))return drawing.get(p);
    if(im){ready.delete(p);ready.set(p,im);return im}
    request(key,true);return null;
  }
  const motions=()=>typeof FieldMotion==='undefined'?null:FieldMotion;
  function status(){
    const motion=motions()?.status();
    return {pending:active.size+(motion?.pending||0),loaded:ready.size,used,
      revision:revision+(motion?.revision||0),failed:[...failed.keys()],
      admissions:revision,evictions,admittedBytes,evictedBytes,peakBytes,readmissions,readmittedBytes,
      decoding,queued:waiting.size,peakDecoding,decodeFailures};
  }
  return {url,image,load,compose,legacyImages,data:key=>CharacterData.data[key==='bearing'?'bearing.json':key],
    wait:()=>Promise.all([...active.values(),motions()?.wait()]),status};
})();
