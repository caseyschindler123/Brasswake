// Resolve reusable, cropped body and gear strips without blocking the scene.
// Material, identity, camera and motion belong to the key. Actor/save IDs do not.
const FieldMotion=(()=>{
  'use strict';
  let strips=FieldStrips.open();
  const loading=new Map(),failures=new Map();
  let revision=0;
  function status(){
    return {...strips.stats(),revision,failed:[...failures.values()].map(f=>f.error)};
  }
  function wait(){return Promise.all([...loading.values()])}
  function prepare(spec,priority=false,first=0){
    const id=strips.key(spec);
    if(loading.has(id)){if(priority)strips.advance(id,priority);return loading.get(id)}
    // Reserve eight places for player turns and immediate attacks. Nearby
    // residents can otherwise fill every place with low priority gaits.
    if(failures.get(id)?.until>Date.now()||loading.size>=(priority>=3?24:16))return;
    const job=strips.prepare(spec,priority,first).then(strip=>{
      failures.delete(id);revision++;return strip;
    },e=>{
      if(failures.size>=12)failures.delete(failures.keys().next().value);
      failures.set(id,{error:String(e),until:Date.now()+8000});
    }).finally(()=>loading.delete(id));
    loading.set(id,job);
    return job;
  }
  // The original carry is a rigid layer over the fitted body. Only after a
  // confirmed failure may the field reuse that exact cached carrying cell.
  const carryCell=(spec,t)=>Math.floor(t*(spec.mode==='run'?14:spec.mode==='walk'?12:1));
  function missing(spec,t){
    if(!spec.drawn&&(strips.closed||failures.size)){
      const id=strips.key(spec);
      if(strips.closed||failures.get(id)?.until>Date.now())
        return {pending:true,previous:id+'/'+carryCell(spec,t)};
    }
    return {pending:true};
  }
  function get(spec,progress=0,player=false){
    const t=Math.max(0,Math.min(.999999,progress));
    let strip=strips.get(spec);
    if(!strip){
      const first=spec.drawn?Math.floor(t*(spec.mode==='run'?14:spec.mode==='walk'?12:0)):0;
      prepare(spec,player,first);
      strip=strips.partial(spec);
      if(!strip)return missing(spec,t);
    }
    const {clock,frames}=strip;
    let cell=0;
    if(spec.mode==='attack'){
      const ms=t*clock.duration;
      while(cell+1<frames.length&&clock.times[cell+1]<=ms)cell++;
    }else if(spec.drawn){
      cell=Math.floor(t*clock.times.length);
      if(!frames[cell])cell=strip.latest;
    }else cell=Math.floor(t*frames.length);
    return {sample:frames[cell],rack:!spec.drawn,far:spec.d>=2&&spec.d<=6,
      cell,n:spec.drawn?clock.times.length:frames.length,mode:spec.mode,key:strips.key(spec)+'/'+cell};
  }
  function rackLook({item,off,sex,material,suit}){
    // The mount depends on belt width, never the face or fabric color.
    const heavy=['plate','knight','scale','chain'].includes(suit);
    return {item,off,sex,material,suit:heavy?'plate':'tunic'};
  }
  function waiting(spec){
    const pose=get(spec);
    // Don't mark a completed guard or mount as pending in the scene cache.
    return {...pose,key:pose.key+'/waiting',pending:true};
  }
  function plan(look,a,pose,action,progress){
    if(pose.cinema||pose.drill||pose.contactOnly)return;
    const {row}=pose;
    if(row>=10&&![10,13,16,22].includes(row))return;
    const intent=pose.intent||{
      action:row===22?'guard':action==='hold'?'idle':action,
      carry:action==='attack'||a.fishingPose||look.right==='gear/rod'?'drawn':'stowed',
      technique:row===22?'brace':null,skill:row===16?'magery':null
    };
    if(intent.player&&look.key!==lastOutfit){
      lastOutfit=look.key;
      queueMicrotask(()=>{if(look.key===lastOutfit)prime(look,a)});
    }
    if(!look.right&&!look.left&&intent.action!=='attack')return;
    const spec=CharacterFieldLook.fromIdentity(look,a,{...pose,intent});
    if(!spec||spec.mode!=='attack'&&spec.look.item==='none'&&spec.look.off==='none')return;
    if(spec.look.technique)spec.look=CharacterFieldLook.painted(spec.look);
    const hold=spec.mode==='hold'&&spec.drawn;
    if(hold)spec.mode='attack';
    if(hold&&a.wkind==='magery'&&spec.look.item==='w8')spec.look.action='channel';
    if(!spec.drawn){
      spec.look=rackLook(spec.look);
      delete spec.special;
    }
    if(strips.closed)return missing(spec,Math.max(0,Math.min(.999999,progress)));
    if(hold&&!strips.get(spec)&&!strips.partial(spec))spec.readyOnly=true;
    const urgent=spec.mode==='attack'?4:spec.mode==='hold'?2:1;
    const priority=intent.prefetch?intent.action==='attack'?2:0:intent.player?urgent+2:pose.intent?urgent:0;
    const image=get(spec,hold?0:progress,priority);
    if(intent.player&&spec.drawn&&(spec.mode==='walk'||spec.mode==='run')){
      // The same joystick switches from walking to running without a turn.
      const next={...spec,mode:spec.mode==='walk'?'run':'walk'};
      if(!strips.get(next)&&!loading.has(strips.key(next))&&loading.size<5)prepare(next);
    }
    if(Number.isInteger(pose.nearby)&&!spec.drawn&&spec.mode==='hold')
      forecast(look,a,pose.nearby);
    if(image.pending&&!spec.drawn&&spec.mode!=='hold'){
      // Keep the correct loadout visible on the first moving frame.
      // The moving strap supersedes this neutral rack as soon as it is ready.
      const neutral={...spec,mode:'hold'};
      if(strips.get(neutral))return waiting(neutral);
    }
    if(image.pending&&spec.drawn&&!spec.readyOnly){
      const guard={...spec,mode:'attack'};
      if(!strips.get(guard))guard.readyOnly=true;
      if(strips.get(guard))return waiting(guard);
    }
    if(image.pending&&spec.drawn&&(hold||spec.mode==='walk'||spec.mode==='run')){
      // If the guard itself is still cold, leave this exact loadout on
      // the sling until the hands can take it. Never reuse another bearing.
      const mount={mode:'hold',d:spec.d,drawn:false,look:rackLook(spec.look)};
      if(strips.get(mount))return waiting(mount);
    }
    return image;
  }
  // Reserve only the likely bearing of a nearby equipped resident.
  // Limit background work when a town contains many different outfits.
  const nearby=new WeakMap();
  function forecast(look,a,source){
    if(loading.size>=5)return;
    const last=nearby.get(a),now=performance.now();
    if(last?.key===look.key&&(last.source===source||now-last.at<2200))return;
    nearby.set(a,{key:look.key,source,at:now});
    const skill=a.style==='cast'||a.style==='spell'?'magery':null;
    const intent={prefetch:true,action:'attack',carry:'drawn',skill};
    const spec=CharacterFieldLook.fromIdentity(look,a,{source,row:skill?16:10,intent});
    if(spec&&!strips.get(spec)){
      spec.readyOnly=true;
      if(!strips.get(spec))prepare(spec,1);
    }
  }
  let lastOutfit='';
  function prime(look,a,entry=false){
    // Never reuse a port after an invalid transfer. A new entry may open a
    // fresh painter once all rejected requests from the old one have drained.
    if(entry&&strips.closed&&!loading.size){
      strips=FieldStrips.open();
      failures.clear();
      previous='';
    }
    lastOutfit=look.key;
    if(!look.left&&!look.right)return;
    for(let d=0;d<8;d++)plan(look,a,{source:d,row:-1},'hold',0);
    // The nearest hostile can enter from either side. Keep first contact
    // warm in every bearing while the scene is becoming interactive.
    const intent={prefetch:true,action:'guard',carry:'drawn'};
    for(let d=0;d<8;d++)plan(look,a,{source:d,row:-1,intent},'hold',0);
  }
  function fishing(id,a,source,progress){
    if(strips.closed)return;
    const spec=CharacterFieldLook.fishing(id,a,source);
    return spec&&get(spec,progress,5);
  }
  let previous='';
  function anticipate(a,source,techniques){
    if(!a||!techniques){previous='';return}
    const look=CharacterIdentity.resolve(a);
    const id=[look.key,source,...techniques,a.weaponMaterial?.id,a.armorMaterial?.id].join('|');
    if(id===previous)return;
    previous=id;
    // Targeting only warms pixels. The live combat controller remains the
    // sole authority for drawing weapons or starting any action.
    // Enqueue only after the visible pose has claimed its place.
    queueMicrotask(()=>{
      if(id!==previous)return;
      for(const technique of [...techniques,null]){
        if(technique===undefined)continue;
        const intent={player:false,prefetch:true,action:'attack',carry:'drawn',technique,skill:Techniques.get(technique)?.discipline};
        plan(look,a,{row:10,source,intent},'attack',0);
      }
    });
  }
  return {status,wait,plan,prime,fishing,anticipate};
})();
