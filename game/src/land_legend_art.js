/* Original rooted artwork. The world and atlas use the same transparent plate. */
const LandLegendArt = (() => {
  const cache=new Map();
  function oval(ctx,x,y,rx,ry,angle,light,dark){
    const grad=ctx.createRadialGradient(x-rx*.25,y-ry*.4,.2,x,y,Math.max(rx,ry));
    grad.addColorStop(0,light);grad.addColorStop(1,dark);
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    ctx.fillStyle=grad;ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=.7;ctx.stroke();
  }
  const species={
    tidemirror:{plant:true,light:'#b4d8bb',dark:'#143d39',tip:'#e7fbcb',spread:26},
    'lantern-sedge':{plant:true,light:'#bbaa52',dark:'#4b4c23',tip:'#ffcf6a',spread:15},
    'amber-veils':{plant:false,light:'#e8c185',dark:'#623719',tip:'#fff0c1',spread:21},
    cindershelf:{plant:false,light:'#d27252',dark:'#4c2927',tip:'#f2ba86',spread:26},
  };
  function render(id){
    if(!Object.hasOwn(species,id))return null;
    if(cache.has(id))return cache.get(id);
    const p=species[id],image=document.createElement('canvas');
    image.width=image.height=96;image.sm=true;
    const ctx=image.getContext('2d');
    oval(ctx,48,82,23,4,0,'#514330b8','#28231825');
    for(let i=0;i<7;i++){
      const f=(i-3)/3, x=48+f*p.spread, y=34+Math.abs(f)*26;
      if(p.plant){
        ctx.strokeStyle=p.dark;ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(48+f*5,82);ctx.quadraticCurveTo(48+f*10,y+16,x,y);ctx.stroke();
        oval(ctx,x,y,p.spread===26?11:4,p.spread===26?5:10,f*.6,p.tip,p.dark);
        oval(ctx,(48+x)/2+f*4,y+19,11,3,f*-.8,p.light,p.dark);
      }else{
        const shelf=id==='cindershelf';
        oval(ctx,shelf?48:x,y+16,shelf?9:3,15,f*.3,p.tip,p.dark);
        oval(ctx,x,y,shelf?16:11,shelf?4:7,f*.13,p.light,p.dark);
        oval(ctx,x,y-2,shelf?12:8,shelf?2:4,f*.13,p.tip,p.light);
      }
    }
    cache.set(id,image);return image;
  }
  return {render,anchor:[48,84]};
})();
