/* Authored motion for opt-in creatures. Neutral pages use the common art loader. */
const NativeCreatureView = (() => {
  const keys = ['f','dl','l','ul','b','ur','s','dr'];
  const pages = new Map();
  const limit = 20 * 1024 * 1024;
  const frameLimit = 96;
  let nextTrim = 0;

  function discard(url,page) {
    pages.delete(url);
    page.image.removeAttribute('src');
  }

  function trim(tick) {
    if(tick<nextTrim)return;
    nextTrim=tick+2000;
    for(const [url,page] of pages)if(tick-page.used>10000)discard(url,page);
  }

  function motionPage(entry, tick) {
    let page = pages.get(entry.motion);
    if (page) {
      page.used = tick;
      return page;
    }
    const [width,height] = entry.cell;
    const columns = entry.columns || (entry.attack ? 16 : 8);
    const rows = entry.bearings?.length || 8;
    const retainedFrames = entry.columns ? 8 : frameLimit;
    const bytes = width * height * (rows * columns + (entry.columns ? Math.min(retainedFrames,rows*columns) : 0)) * 4;
    if (bytes > limit) return null;
    let loaded = [...pages.values()].reduce((sum,item) => sum+item.bytes,0);
    const canReplace = old => tick-old.used>=1000 || (entry.combatPage && !old.combatPage);
    for (const [url,old] of [...pages].filter(([,page])=>canReplace(page)).sort((a,b) => a[1].used-b[1].used)) {
      if (loaded + bytes <= limit) break;
      loaded -= old.bytes;
      discard(url,old);
    }
    if (loaded + bytes > limit) return null;
    const image = new Image();
    page = {image,bytes,used:tick,frames:new Map(),retainedFrames,combatPage:!!entry.combatPage};
    pages.set(entry.motion,page);
    image.src = 'art/'+entry.motion;
    return page;
  }

  function frameIndex(entry, moving, distance, combat) {
    // The painted atlas holds a neutral, reach, pass, opposite reach and
    // species-specific strike. Footfalls advance only with actual travel.
    if(entry.painted){
      if(combat?.windup>0)return 2;
      if(combat?.striking>0)return combat.striking>.09?4:0;
      if(!moving)return -1;
      return Math.floor(((distance||0)%entry.stride)/entry.stride*4);
    }
    if (entry.attack && combat) {
      // Special attacks keep their current presentation. The normal melee pose is a bite.
      const melee = !(combat.chargedAttack?.magic ?? combat.profile?.magic) &&
        (!combat.chargedAttack?.type || combat.chargedAttack.type === 'contact');
      if (melee && combat.windup > 0) {
        const total = combat.windupTotal || combat.profile?.windup || combat.windup;
        const progress = Math.max(0,1-combat.windup/total);
        return 8+Math.min(3,Math.floor(progress*4));
      }
      if (melee && combat.striking > 0) {
        return 12+Math.min(3,Math.floor(Math.max(0,1-combat.striking/.34)*4));
      }
    }
    if (!moving) return -1;
    const phase = ((distance || 0) % entry.stride) / entry.stride;
    return Math.min(7, Math.floor(phase*8));
  }

  function frame(entry, direction, index, tick) {
    if (index < 0) return null;
    const row = (entry.bearings || keys).indexOf(direction);
    if (row < 0) return null;
    const page = motionPage(entry,tick);
    if (!page?.image.complete || !page.image.naturalWidth) return null;
    const key = row*(entry.columns || 16)+index;
    if (page.frames.has(key)) return page.frames.get(key);
    const [w,h] = entry.cell;
    const canvas = Object.assign(document.createElement('canvas'),{width:w,height:h,hr:1});
    [canvas.originX,canvas.originY] = entry.anchor;
    canvas.getContext('2d').drawImage(page.image,index*w,row*h,w,h,0,0,w,h);
    if (page.frames.size === page.retainedFrames) page.frames.delete(page.frames.keys().next().value);
    page.frames.set(key,canvas);
    return canvas;
  }

  const shadows = new Map();
  function shadow(direction) {
    if (shadows.has(direction)) return shadows.get(direction);
    const canvas = Object.assign(document.createElement('canvas'),{width:72,height:48,hr:1,contactShadow:true});
    const angle = Math.PI/2 + keys.indexOf(direction)*Math.PI/4;
    const ctx = canvas.getContext('2d');
    ctx.translate(36,24);
    ctx.scale(1,.61);
    ctx.rotate(angle);
    ctx.scale(1,.46);
    const fill = ctx.createRadialGradient(0,0,3,0,0,32);
    fill.addColorStop(0,'rgba(12,9,7,.53)');
    fill.addColorStop(.52,'rgba(12,9,7,.42)');
    fill.addColorStop(1,'rgba(12,9,7,0)');
    ctx.fillStyle = fill;
    ctx.fillRect(-32,-32,64,64);
    shadows.set(direction,canvas);
    return canvas;
  }
  return {keys,frameIndex,frame,shadow,trim};
})();
