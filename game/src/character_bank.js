// Keep only the registered W26 gait pixels after decode. The field painter
// installs this same factory in its worker. No actor or canvas crosses threads.
function createClothStorage(){
  // Scaled turn donors retain their original sampling grid. Never trim them.
  // Union of the nonzero alpha bounds across each sheet's native cells,
  // padded by two pixels within the cell. See the renderer input register.
  const layouts=new Map(),placed=new WeakMap();
  for(const [x,y,w,h,names] of [
    [0,36,193,209,'mark-m2'],
    [0,37,191,208,'cape-m2'],
    [2,36,191,208,'royal-m2'],
    [12,52,175,193,'cape-w2'],
    [15,53,174,192,'mark-w2'],
    [20,52,167,192,'royal-w2'],
    [23,37,169,207,'death-m2'],
    [25,36,166,209,'plate-m2'],
    [25,36,170,207,'chain-m2 courier-m2 embroidered-m2 gothic-m2 leather-m2 milanese-m2 studded-m2 sunburst-m2 tunic-m2 work-m2'],
    [25,37,166,208,'robe-m2'],
    [26,38,164,207,'hood-m2'],
    [29,52,153,197,'mist-w1'],
    [29,53,153,196,'cape-w1'],
    [30,35,165,215,'cape-m1'],
    [31,34,163,216,'royal-m1'],
    [37,35,158,215,'mark-m1'],
    [40,52,145,198,'royal-w1'],
    [43,53,138,196,'mark-w1'],
    [46,53,140,192,'death-w2'],
    [47,33,150,216,'plate-m1'],
    [47,35,150,215,'robe-m1'],
    [47,51,139,193,'plate-w2'],
    [48,53,139,192,'robe-w2'],
    [49,33,147,216,'chain-m1 courier-m1 embroidered-m1 gothic-m1 leather-m1 milanese-m1 studded-m1 sunburst-m1 tunic-m1 work-m1'],
    [50,50,137,193,'chain-w2 courier-w2 embroidered-w2 gothic-w2 leather-w2 milanese-w2 studded-w2 sunburst-w2 tunic-w2 work-w2'],
    [50,51,136,194,'hood-w2'],
    [51,33,147,217,'hood-m1'],
    [52,35,146,214,'death-m1'],
    [54,51,134,198,'robe-w1'],
    [56,51,127,198,'chain-w1 courier-w1 embroidered-w1 gothic-w1 leather-w1 milanese-w1 studded-w1 sunburst-w1 tunic-w1 work-w1'],
    [56,52,131,197,'death-w1 plate-w1'],
    [57,52,127,199,'hood-w1'],
  ]){
    for(const name of names.split(' ')){
      layouts.set(name+'.webp',{x,y,w,h,cols:name.endsWith('1')?6:7});
    }
  }
  async function pack(file,source,reserve){
    const layout=layouts.get(file);
    if(!layout||typeof createImageBitmap!=='function')return source;
    const {x,y,w,h,cols}=layout,cw=224,ch=272,rows=10;
    if(source.width!==cw*cols||source.height!==ch*rows)return source;
    let sheet;
    try{
      if(typeof OffscreenCanvas==='function')sheet=new OffscreenCanvas(w*cols,h*rows);
      else{
        sheet=document.createElement('canvas');
        sheet.width=w*cols;sheet.height=h*rows;
      }
      // The page fallback can own both the canvas and a copy. Transferring
      // an offscreen bitmap transfers its existing pixels instead.
      reserve?.(w*cols*h*rows*(sheet.transferToImageBitmap?4:8));
      const g=sheet.getContext('2d',{willReadFrequently:true});
      if(!g||g.isContextLost?.())return source;
      g.imageSmoothingEnabled=false;
      for(let v=0;v<rows;v++)for(let u=0;u<cols;u++)
        g.drawImage(source,u*cw+x,v*ch+y,w,h,u*w,v*h,w,h);
      if(g.isContextLost?.())return source;
      const bitmap=sheet.transferToImageBitmap?sheet.transferToImageBitmap():await createImageBitmap(sheet);
      if(bitmap.width!==w*cols||bitmap.height!==h*rows||g.isContextLost?.()){
        bitmap.close();return source;
      }
      placed.set(bitmap,layout);
      return bitmap;
    }catch{
      // The original, already decoded image is sufficient on older devices
      // or when the browser cannot allocate another drawing surface.
      return source;
    }finally{if(sheet)sheet.width=0}
  }
  function draw(g,im,u,v,dx,dy){
    const box=placed.get(im);
    if(!box)return false;
    const {x,y,w,h}=box;
    g.drawImage(im,u*w,v*h,w,h,dx+x,dy+y,w,h);
    return true;
  }
  return {pack,draw};
}

// Every path resolves through the same measured study receipt. No lookup by file age.
const CharacterBank=(()=>{
  const cloth=createClothStorage();
  const ready=new Map(), active=new Map(), failed=new Map();
  const budget=112*1024*1024,decodeLimit=2;
  const legacyImages=typeof CrashLab!=='undefined'&&['P','S'].includes(CrashLab.mode);
  const waiting=new Map(),visible=new Set();
  // Asynchronous load/compose callers can still hold a source after eviction.
  const borrowedMounts=new Set();
  // Paths are from the fixed pack. Never retain an evicted image for diagnostics.
  const admitted=new Set();
  let readmissions=0,readmittedBytes=0;
  let used=0,revision=0,decoding=0,servedVisible=false,reserved=0;
  let packedSheets=0,sourceBytes=0;
  let decodedBytes=0,peakTransientBytes=0;
  let admittedBytes=0,evictedBytes=0,evictions=0,peakBytes=0,peakDecoding=0,decodeFailures=0;
  const path=k=>CharacterData.routes[k];
  const url=k=>path(k)?'art/characters/'+path(k):null;
  function request(key,urgent){
    const p=path(key);
    if(!p){failed.set(key,Infinity);return Promise.resolve(null)}
    if(!urgent&&p.startsWith('mounts/'))borrowedMounts.add(p);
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
  function makeRoom(bytes){
    while(ready.size&&used+reserved+bytes>budget){
      const [id,old]=ready.entries().next().value;
      const size=old.width*old.height*4;
      evictions++;evictedBytes+=size;used-=size;
      ready.delete(id);
      if(id.startsWith('mounts/')&&!borrowedMounts.delete(id))old.close?.();
    }
  }
  // These registered sources are always copied at native resolution before
  // scaling. Direct fractional draws (notably tack) need the HTML image path.
  function mountSize(p){
    if(p.startsWith('mounts/mounts/stride-'))return [1680,5072];
    if(p.startsWith('mounts/mounts/turn-'))return [1344,4068];
    if(p==='mounts/mounts/riders.webp'||p.startsWith('mounts/rider-'))return [2304,1152];
  }
  async function decode(key,p){
    let timer,expired=false,space=0,source=0;
    function observe(){
      peakTransientBytes=Math.max(peakTransientBytes,decodedBytes+reserved);
      peakBytes=Math.max(peakBytes,used+reserved+source);
    }
    function release(){
      reserved-=space;space=0;
      decodedBytes-=source;source=0;
    }
    try{
      let im,controller;
      async function prepare(){
        const size=mountSize(p);
        if(size&&typeof createImageBitmap==='function'&&typeof fetch==='function'&&typeof AbortController==='function'){
          try{
            controller=new AbortController();
            const response=await fetch(url(key),{signal:controller.signal});
            if(response.ok&&!expired){
              const blob=await response.blob();
              if(expired)return;
              const bitmap=await createImageBitmap(blob);
              if(expired||bitmap.width!==size[0]||bitmap.height!==size[1])bitmap.close();
              else im=bitmap;
            }
          }catch{ /* The normal image decoder can still load this sheet. */ }
        }
        if(expired)return;
        if(!im){
          im=new Image();
          im.decoding='async';
          im.src=url(key);
          await im.decode();
        }
        if(expired)return im;
        source=im.width*im.height*4;
        decodedBytes+=source;
        observe();
        if(!/^(armor|clothing)\/cloth\//.test(p))return im;
        return cloth.pack(p.split('/').pop(),im,bytes=>{
          space=bytes;reserved+=bytes;
          makeRoom(0);
          observe();
        });
      }
      // One deadline spans both paths, in the same two decode slots.
      const decoded=prepare();
      let image;
      if(typeof setTimeout==='function'){
        image=await Promise.race([decoded,new Promise((_,reject)=>{
          timer=setTimeout(()=>{
            expired=true;
            reject(Error('Character image timed out'));
            controller?.abort();
            im?.removeAttribute?.('src');
          },60000);
        })]);
      }else image=await decoded;
      const bytes=image.width*image.height*4;
      release();
      makeRoom(bytes);
      sourceBytes+=im.width*im.height*4;
      if(image!==im)packedSheets++;
      used+=bytes;admittedBytes+=bytes;
      if(admitted.has(p)){readmissions++;readmittedBytes+=bytes}
      else admitted.add(p);
      ready.set(p,image);
      failed.delete(key);
      revision++;
      return image;
    }catch{
      borrowedMounts.delete(p);
      decodeFailures++;
      failed.set(key,Date.now()+4000);
      return null;
    }finally{
      release();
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
    return {pending:active.size+(motion?.pending||0),loaded:ready.size,used,reserved,sourceBytes,packedSheets,
      revision:revision+(motion?.revision||0),failed:[...failed.keys()],
      admissions:revision,evictions,admittedBytes,evictedBytes,peakBytes,readmissions,readmittedBytes,
      transientBytes:decodedBytes+reserved,peakTransientBytes,
      decoding,queued:waiting.size,peakDecoding,decodeFailures};
  }
  return {url,image,load,compose,legacyImages,cloth,data:key=>CharacterData.data[key==='bearing'?'bearing.json':key],
    wait:()=>Promise.all([...active.values(),motions()?.wait()]),status};
})();
