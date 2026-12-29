// Every path resolves through the same measured study receipt. No lookup by file age.
const CharacterBank=(()=>{
  const ready=new Map(), active=new Map(), failed=new Map();
  const budget=112*1024*1024;
  let used=0,revision=0;
  const path=k=>CharacterData.routes[k];
  const url=k=>path(k)?'art/characters/'+path(k):null;
  function load(key){
    const p=path(key);
    if(!p){failed.set(key,Infinity);return Promise.resolve(null)}
    if(ready.has(p))return Promise.resolve(ready.get(p));
    if(active.has(p))return active.get(p);
    if(failed.get(key)>Date.now())return Promise.resolve(null);
    const im=new Image();
    im.decoding='async';
    im.src=url(key);
    const task=im.decode().then(()=>{
      const bytes=im.width*im.height*4;
      while(ready.size&&used+bytes>budget){
        const [id,old]=ready.entries().next().value;
        used-=old.width*old.height*4;
        ready.delete(id);
      }
      used+=bytes;
      ready.set(p,im);
      failed.delete(key);
      revision++;
      return im;
    }).catch(()=>{failed.set(key,Date.now()+4000);return null}).finally(()=>active.delete(p));
    active.set(p,task);
    return task;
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
    load(key);return null;
  }
  const motions=()=>typeof FieldMotion==='undefined'?null:FieldMotion;
  return {url,image,load,compose,data:key=>CharacterData.data[key==='bearing'?'bearing.json':key],
    wait:()=>Promise.all([...active.values(),motions()?.wait()]),
    status:()=>({pending:active.size+(motions()?.status().pending||0),loaded:ready.size,used,revision:revision+(motions()?.status().revision||0),failed:[...failed.keys()]})};
})();
