// One painter per game. Cropped cells count toward the budget as they arrive.
const FieldStrips=(()=>{
 'use strict';
 function painter(force){
  const here=new URL('./',document.baseURI).href;
  let url=null;
  function release(){if(url)URL.revokeObjectURL(url);url=null}
  let worker=null,callback=null,request=null,local=null,stopped=false;
  const port={
   method:'worker',
   interrupt(id){if(callback)callback({interrupt:id})},
   postMessage(msg){request=msg;if(callback)callback(msg)},
   terminate(){stopped=true;release();callback=null;if(worker)worker.terminate();if(local){local.stopped=true;local.onmessage=null}local=null;request=null}
  };
  function send(data){
   if(stopped)return;
   if(data.cell&&request){
    request={...request,from:request.from+1,size:data.cell.size}
   }else request=null;
   port.onmessage({data})
  }
  function fallback(){
   if(stopped)return;
   release();if(worker)worker.terminate();worker=null;
   port.method='page';
   function launch(){
    if(stopped)return;
    try{
     local={postMessage:send};
     createFieldPainter(local,here,true,typeof createClothStorage==='function'?createClothStorage():null);
     callback=data=>local.onmessage({data});
     if(request)callback(request)
    }catch(e){port.onerror(e)}
   }
   launch()
  }
  if(force||typeof Worker!=='function'||typeof OffscreenCanvas!=='function'||typeof createImageBitmap!=='function')queueMicrotask(fallback);
  else{
   try{
    const body='('+createFieldPainter.toString()+')(globalThis,'+JSON.stringify(here)+',false,('+createClothStorage.toString()+')())';
    url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));
    worker=new Worker(url)
   }catch{queueMicrotask(fallback);return port}
   worker.onerror=e=>{e.preventDefault();fallback()};
   worker.onmessageerror=e=>port.onmessageerror(e);
   worker.onmessage=({data})=>data.unsupported?fallback():send(data);
   callback=v=>worker.postMessage(v)
  }
  return port
 }
 function open(limit=16*1024*1024,forcePage=false){
  if(!Number.isSafeInteger(limit)||limit<65536||limit>64*1024*1024)throw RangeError('Cache size');
  let worker=null,timer=0,method=null,starts=0;
  let workerPeakBytes=0,lastJobType=null,dispatched=0;
  const jobs=new Map(),cache=new Map();
  let id=0,active=null,closed=false,bytes=0,partialBytes=0,high=0,hits=0,evictions=0;
  function key(spec){
   if(!spec||!spec.look||Object.getPrototypeOf(spec.look)!==Object.prototype||!Number.isInteger(spec.d)||
    spec.d<0||spec.d>=8||!['attack','run','walk','hold'].includes(spec.mode)||
    (spec.mode!=='attack'&&typeof spec.drawn!=='boolean'))throw Error('Invalid request');
   const look=Object.entries(spec.look).sort(([a],[b])=>a<b?-1:a>b?1:0);
   if(look.some(([k,v])=>!['string','boolean'].includes(typeof v)))throw Error('Bad selection');
   return JSON.stringify([spec.mode,spec.d,spec.mode==='attack'?null:spec.drawn,look,spec.special,!!spec.readyOnly])
  }
  function evict(){
   const current=cache.keys().next().value;
   if(current===undefined)return;
   bytes-=cache.get(current).size;cache.delete(current);evictions++
  }
  function reserve(cost,current){
   if(!Number.isSafeInteger(cost)||cost<=0||cost>limit)throw Error('Invalid strip size');
   while(cache.size&&bytes+partialBytes+cost>limit)evict();
   // Drop a paused prefix only under pressure. It can be painted again
   // from its recorded first key without changing the animation clock.
   if(bytes+partialBytes+cost>limit)for(const job of jobs.values()){
    if(job===current||!job.partial)continue;
    partialBytes-=job.size;
    job.partial=null;job.size=job.count=0;
    if(bytes+partialBytes+cost<=limit)break
   }
   if(bytes+partialBytes+cost>limit)throw Error('Oversize strip');
   high=Math.max(high,bytes+partialBytes+cost)
  }
  function convert(out){
   const started=performance.now();
   if(!(out.size<=limit))throw Error('Strip larger than cache');
   const frames=out.frames.map(({w,h,x,y,data,pins})=>{
    const detail=document.createElement('canvas');detail.width=w;detail.height=h;
    detail.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data),w,h),0,0);
    const canvas=document.createElement('canvas');
    canvas.width=Math.ceil(w/1.5);canvas.height=Math.ceil(h/1.5);
    const g=canvas.getContext('2d',{willReadFrequently:true});
    g.imageSmoothingQuality='high';g.drawImage(detail,0,0,w/1.5,h/1.5);
    return {canvas,detail,pins,x,y}
   });
   const clock=out.clock;
   return {frames,clock,size:out.size,images:out.images,timing:{...out.timing,receive:performance.now()-started}}
  }
  function pump(){
   if(closed||active||!jobs.size)return;
   clearTimeout(timer);
   if(!worker)attach();
   // Higher priority for actions already on screen. Retain FIFO within
   // each priority so one animated actor cannot starve a second actor.
   for(const item of jobs.values())if(!active||active.priority<item.priority)active=item;
   active.yielding=false;
   lastJobType=active.spec.mode==='attack'?'paint':active.spec.drawn?'gait':'rack';
   dispatched=performance.now();
   worker.postMessage({id:active.id,spec:active.spec,first:active.first,from:active.count||0,size:active.size||0})
  }
  function stop(err=Error('Closed')){
   if(closed)return;
   closed=true;rest();
   for(const v of jobs.values())v.reject(err);
   jobs.clear();cache.clear();bytes=partialBytes=0;active=null
  }
  function rest(){
   clearTimeout(timer);
   if(worker){method=worker.method;worker.terminate();worker=null}
  }
  function attach(){
   worker=painter(forcePage);starts++;
   worker.onerror=e=>stop(Error('Painter failed. '+e.message));
   worker.onmessageerror=()=>stop(Error('Invalid transfer'));
   worker.onmessage=({data})=>{
    if(!active||data.id!==active.id)return stop(Error('Out of order transfer'));
    const j=active;
    // Consume each painted cell once, keeping active poses accessible
    // during a cold attack without forcing a synchronous strip build.
    if(data.paused){
     active=null;pump();return
    }
    if(data.cell){
     let part;
     try{
      const delta=data.cell.size-(j.size||0);
      reserve(delta,j);
      part=convert(data.cell);
      j.size=data.cell.size;partialBytes+=delta
     }catch(e){return stop(e)}
     if(!j.partial)j.partial={frames:[],clock:part.clock};
     const i=data.cell.index;
     if(!Number.isInteger(i)||i<0||i>=part.clock.times.length||j.partial.frames[i])return stop(Error('Invalid cell'));
     j.partial.frames[i]=part.frames[0];
     j.partial.latest=i;
     j.count=(j.count||0)+1;
     return
    }
    active=null;jobs.delete(j.key);
    partialBytes-=j.size||0;
    try{
     if(data.error)throw Error(data.error+' '+data.stack);
     reserve(data.result.size,j);
     const strip=convert(data.result);
     // A reply describes three simultaneous painter stores. Keep no new
     // references to the worker or its images when the worker goes to sleep.
     const images=strip.images;
     if(images){
      const total=images.baseBytes+images.gait?.resident+images.fits?.bytes;
      if(Number.isSafeInteger(total))workerPeakBytes=Math.max(workerPeakBytes,total)
     }
     if(j.partial){
      if(j.count!==strip.clock.times.length)throw Error('Incomplete motion');
      strip.frames=j.partial.frames
     }
     bytes+=strip.size;
     cache.set(j.key,strip);j.resolve(strip)
    }catch(e){j.reject(e)}
    if(jobs.size)pump();else timer=setTimeout(rest,15000)
   };
  }
  function get(spec){
   if(closed)throw Error('Closed');
   const k=key(spec),s=cache.get(k);
   if(s){cache.delete(k);cache.set(k,s);hits++}
   return s
  }
  function partial(spec){
   return jobs.get(key(spec))?.partial
  }
  function advance(k,priority){
   const j=jobs.get(k);
   if(j){
    j.priority=Math.max(j.priority,priority);
    if(priority)j.seen=performance.now();
   }
   // A completed cue may still be filling its recovery poses. Give
   // the next visible request precedence over these last samples.
   if(j&&priority>0&&active&&j!==active&&active.priority>0&&performance.now()-active.seen>160)active.priority=0;
   if(active&&j&&j!==active&&!active.yielding&&(j.priority>=3||active.priority===0&&j.priority>=2)&&j.priority>active.priority){
    active.yielding=true;worker.interrupt(active.id)
   }
  }
  function prepare(spec,priority=0,first=0){
   try{
    const hit=get(spec);if(hit)return Promise.resolve(hit);
    const k=key(spec);
    if(jobs.has(k))return jobs.get(k).promise;
    if(jobs.size>=24)return Promise.reject(Error('Painter queue full'));
    const job={id:++id,key:k,first,priority:+priority,spec:structuredClone(spec)};
    if(!worker)attach();
    job.promise=new Promise((resolve,reject)=>{job.resolve=resolve;job.reject=reject});
    jobs.set(k,job);advance(k,+priority);
    pump();return job.promise
   }catch(e){return Promise.reject(e)}
  }
  return {get,key,prepare,partial,advance,get closed(){return closed},
   idle(){if(jobs.size)return false;rest();return true},close:()=>stop(),stats:()=>({method:worker?.method||method,starts,workerPeakBytes,lastJobType,
    lastJobAgeMs:lastJobType?Math.round(performance.now()-dispatched):null,awake:!!worker,limit,bytes,partialBytes,high,hits,evictions,ready:cache.size,pending:jobs.size,requested:id,closed})}
 }
 return {open}
})();
