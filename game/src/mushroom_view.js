/* Cached silhouettes and bounded world-only mushroom feedback. */
const MushroomView = (() => {
  const palette = {
    dreamveil:['#a58ac6','#654973','#c8b9d0'],
    ghostcap:['#a3d9e8','#4e8295','#c5d3dd'],
    starspore:['#515364','#252a3c','#c9c5ad'],
    'dragons-eye':['#a94b37','#61352d','#eda358'],
    'liberty-cap':['#b784bc'],
    'wavy-cap':['#bfa685'],
  };
  const forms = {
    dreamveil:[17,11,-.22], ghostcap:[16,9,.16],
    starspore:[20,8,-.05], 'dragons-eye':[19,11,.08],
  };
  const cache=new Map();
  function specimen(key) {
    const id=typeof key==='string'&&key.startsWith('fungus-')&&key.slice(7);
    if(!Object.hasOwn(forms,id))return null;
    if(cache.has(id))return cache.get(id);
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    canvas.sm=true;
    const ctx=canvas.getContext('2d');
    const [width,height,tilt]=forms[id], [cap,shade,stem]=palette[id];
    ctx.fillStyle=shade;
    ctx.beginPath();
    ctx.ellipse(48,76,15,4,0,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle=stem;
    ctx.beginPath();
    ctx.moveTo(45,76);
    ctx.quadraticCurveTo(46,64,44,52);
    ctx.lineTo(50,52);
    ctx.quadraticCurveTo(49,66,53,76);
    ctx.fill();
    ctx.fillStyle=shade;
    ctx.beginPath();
    ctx.ellipse(47,53,width,height*.5,tilt,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle=cap;
    ctx.beginPath();
    ctx.ellipse(47,49,width,height,tilt,Math.PI,Math.PI*2);
    ctx.lineTo(47+width,53);
    ctx.quadraticCurveTo(47,57,47-width,50);
    ctx.fill();
    ctx.fillStyle=stem;
    for(let i=0;i<(id==='starspore'?7:3);i++){
      const x=47+(i-3)*4;
      ctx.fillRect(x,43+(i%3)*2,id==='dragons-eye'?4:2,2);
    }
    cache.set(id,canvas);
    return canvas;
  }
  const fade = effect => Math.min(1,effect.remainingMs/4000);
  function mark(ctx,effect,x,y,reduced,time) {
    const color=effect.id==='dreamveil'?'#e0caec':'#f6dda6';
    ctx.save();
    ctx.globalAlpha=fade(effect)*(reduced ? .85 : .73+Math.sin(time/420)*.09);
    ctx.strokeStyle=color;
    ctx.lineWidth=1.2;
    ctx.beginPath();
    if(effect.id==='dreamveil')ctx.ellipse(x,y,7,3,0,0,Math.PI*2);
    else {
      ctx.ellipse(x-4,y+2,1.3,2.3,.35,0,Math.PI*2);
      ctx.moveTo(x+3,y);
      ctx.ellipse(x+2,y-2,1.3,2.3,.35,0,Math.PI*2);
    }
    ctx.stroke();
    ctx.restore();
  }
  function aura(ctx,effect,x,y,time) {
    const color=palette[effect.id]?.[0];
    if(!color)return;
    ctx.save();
    ctx.fillStyle=color;
    ctx.globalAlpha=fade(effect)*.36;
    for(let i=0;i<4;i++){
      const angle=time/1900+i*Math.PI/2;
      ctx.fillRect(x+Math.cos(angle)*19,y-6+Math.sin(angle)*8,1.5,1.5);
    }
    ctx.restore();
  }
  return {specimen,mark,aura};
})();
if (typeof module!=='undefined'&&module.exports) module.exports=MushroomView;
