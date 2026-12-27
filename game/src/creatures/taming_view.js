/* Taming presentation reuses the full-screen query workspace for the answer. */
const TamingView = (() => {
  const contacts=new Map();
  const rarity=animal=>Farm.rarities[animal.rarity??(animal.chance===1?0:animal.chance>=.45?1:animal.chance>=.25?2:3)];
  const stamp=req=>[req.life,req.epoch,req.step,req.rev].join(':');
  function bars({tamed=0,patience=100}) {
    return `<div class="taming-bars">${meter('Tamed',tamed,tamed+'%')}${meter('Patience',patience,patience+' / 100')}</div>`;
  }
  function meter(name,value,text) {
    return `<div class="taming-meter ${name.toLowerCase()}"><div><b>${name}</b><span>${text}</span></div><div class="taming-track" role="meter" aria-label="${name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${value}"><i style="width:${value}%"></i></div></div>`;
  }
  function art(animal,plateId,portrait,pose) {
    const plate=TamingHabitats.plates[plateId], position=plate?.[animal.pose||'ground']||[55,85];
    const layer=animal.sprite==='a2'?'<img alt="" src="art/f/F12_2.webp">':portrait(animal);
    return `<div class="taming-art ${pose||'idle'}" style="--tame-x:${position[0]}%;--tame-y:${position[1]}%;--tame-size:${animal.profileSize||36}%">
      ${plate?`<img class="taming-plate" alt="" src="${TamingHabitats.url(plateId)}" style="--plate-origin:${plate.framing||'50% 50%'};--plate-zoom:${plate.zoom||1}">`:''}
      <div class="taming-profile ${animal.pose||'ground'}">${layer}</div></div>`;
  }
  function contactPixels(context,width,height) {
    const pixels=context.getImageData(0,0,width,height).data;
    let foot=height-1;
    for(;foot>=0;foot--){
      let solid=0;
      for(let x=0;x<width;x++)if(pixels[4*(foot*width+x)+3]>=160&&++solid===2)break;
      if(solid===2)break;
    }
    if(foot<0)return null;
    // Use the lowest opaque part of the animal, excluding transparent atlas
    // padding and the soft shadow some source portraits already contain.
    let min=width,max=-1;
    for(let y=Math.max(0,foot-Math.ceil(height*.08));y<=foot;y++){
      for(let x=0;x<width;x++){
        if(pixels[4*(y*width+x)+3]<160)continue;
        min=Math.min(min,x);max=Math.max(max,x);
      }
    }
    return {feet:100*(foot+1)/height, center:50*(min+max+1)/width,
      shadow:Math.min(76,Math.max(22,100*(max-min+1)/width+12))};
  }
  async function fitGround(root) {
    const profile=root.querySelector('.taming-profile:is(.ground,.perch)');
    if(!profile)return;
    const image=profile.querySelector('img'),svg=profile.querySelector('svg');
    const clip=svg?.viewBox.baseVal;
    const src=image?.getAttribute('src')||svg?.querySelector('image')?.getAttribute('href');
    if(!src)return;
    const key=clip?[src,clip.x,clip.y,clip.width,clip.height].join(':'):src;
    let contact=contacts.get(key);
    if(!contact){
      const decoded=image||new Image();
      if(!image)decoded.src=src;
      try{await decoded.decode();}catch{return;}
      const {x,y,width,height}=clip||{x:0,y:0,width:decoded.naturalWidth,height:decoded.naturalHeight};
      if(!width||!height)return;
      const canvas=document.createElement('canvas');
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      context.drawImage(decoded,x,y,width,height,0,0,width,height);
      contact=contactPixels(context,width,height);
      if(!contact)return;
      contacts.set(key,contact);
      if(contacts.size>48)contacts.delete(contacts.keys().next().value);
    }
    if(!profile.isConnected)return;
    profile.style.setProperty('--tame-contact',contact.feet+'%');
    profile.style.setProperty('--tame-shadow-x',contact.center+'%');
    profile.style.setProperty('--tame-shadow-width',contact.shadow+'%');
    profile.dataset.contact='fitted';
  }
  function actions(req,state,stock,esc,offerings) {
    const version=stamp(req);
    const soothe=(label,ref='')=>`<button class="btn" data-a="farmsoothe" data-stamp="${version}" data-ref="${esc(ref)}"${!state.attempt||state.patience===100||!stock?' disabled':''}><b>Soothe</b><small>${esc(label)}</small></button>`;
    const soothing=req.practice?soothe('Reid’s practice serving'):
      offerings?.length?offerings.map(row=>soothe('1 '+row.name,JSON.stringify(row.ref))).join(''):soothe('1 '+Farm.foodInfo(req.key).name);
    return `<div class="taming-actions"><button class="btn solid" data-a="farmnext" data-stamp="${version}"><b>Tame</b><small>Answer with SQL</small></button>
      ${soothing}</div>`;
  }
  function scene({req,state,stock,offerings,esc,region,portrait,answer,outcome}) {
    const a=state.animal, plate=TamingHabitats.plates[state.plate];
    const terminal=outcome&&!outcome.next;
    const pose=outcome?.spooked?'retreat':outcome?.startled?'startle':state.attempt||outcome?'idle':'approach';
    return `<div class="taming-card">${art(a,state.plate,portrait,pose)}
      <div class="taming-caption"><span>${esc(region(a.region))}</span><span>${esc(plate?.name||a.habitat)}</span></div>
      <div class="taming-panel"><div class="taming-title"><h2>${esc(a.name)}</h2><b>Taming ${a.gate} · ${rarity(a)}</b></div>
      ${bars(state)}
      ${terminal?answer+'<button class="btn solid" data-a="qleave">Continue</button>':
        actions(req,state,stock,esc,offerings)+(state.attempt?'':req.practice?'<p class="taming-cost">Reid supplies the fish for this practice. Use Soothe when the cat is startled.</p>':`<p class="taming-cost">Your first answer spends 1 ${esc(Farm.foodInfo(req.key).name.toLowerCase())} and reserves a stall.</p>`)+(answer||'')}
      </div></div>`;
  }
  return {rarity,stamp,bars,art,scene,fitGround};
})();
