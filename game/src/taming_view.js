/* Taming presentation reuses the full-screen query workspace for the answer. */
const TamingView = (() => {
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
    const layer=animal.sprite==='a2'?'<img alt="" src="art/taming/marsh-hart.webp">':portrait(animal);
    return `<div class="taming-art ${pose||'idle'}" style="--tame-x:${position[0]}%;--tame-y:${position[1]}%;--tame-size:${animal.profileSize||36}%">
      ${plate?'<img class="taming-plate" alt="" src="'+TamingHabitats.url(plateId)+'">':''}
      <div class="taming-profile">${layer}</div></div>`;
  }
  function actions(req,state,stock,esc) {
    const food=esc(Farm.foodInfo(req.key).name.toLowerCase()), version=stamp(req);
    return `<div class="taming-actions"><button class="btn solid" data-a="farmnext" data-stamp="${version}"><b>Tame</b><small>Answer with SQL</small></button>
      <button class="btn" data-a="farmsoothe" data-stamp="${version}"${!state.attempt||state.patience===100||!stock?' disabled':''}><b>Soothe</b><small>1 ${food} · ${stock} left in bag</small></button></div>`;
  }
  function scene({req,state,stock,esc,region,portrait,answer,outcome}) {
    const a=state.animal, plate=TamingHabitats.plates[state.plate];
    return `<div class="taming-card">${art(a,state.plate,portrait,outcome?.spooked?'retreat':outcome?.tamed?'settled':answer?'startle':'idle')}
      <div class="taming-caption"><span>${esc(region(a.region))}</span><span>${esc(plate?.name||a.habitat)}</span></div>
      <div class="taming-panel"><div class="taming-title"><h2>${esc(a.name)}</h2><b>Taming ${a.gate} · ${rarity(a)}</b></div>
      ${bars(state)}
      ${answer||''}
      ${outcome&&!outcome.next?'<button class="btn solid" data-a="qleave">Continue</button>':
        actions(req,state,stock,esc)+(state.attempt?'':`<p class="taming-cost">Your first answer spends 1 ${esc(Farm.foodInfo(req.key).name.toLowerCase())} and reserves a stall.</p>`)}
      </div></div>`;
  }
  return {rarity,stamp,bars,scene};
})();
