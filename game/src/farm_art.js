/* Small authored silhouettes shared by field plants and atlas portraits. */
const FarmArt = (() => {
  const cache=new Map();
  const plants={
    oats:{nodes:[[-7,16],[-3,22],[3,25],[8,17]],head:'grain',leaves:'#8c8c49'},
    clover:{nodes:[[-6,11],[1,16],[7,10]],head:'clover',leaves:'#67856a'},
    carrot:{nodes:[[-6,12],[0,21],[6,14]],head:'fern',leaves:'#5e8049'},
    pear:{nodes:[[-7,12],[-2,21],[6,16],[9,8]],head:'pear',leaves:'#768643'},
    barley:{nodes:[[-8,14],[-3,23],[3,26],[8,17]],head:'barley',leaves:'#668381'},
    silverthorn:{nodes:[[-8,13],[-2,19],[5,23],[9,14]],head:'thorn',leaves:'#819b8d'},
    duskflower:{nodes:[[-7,15],[0,24],[8,13]],head:'flower',leaves:'#585e7a'},
    glassbell:{nodes:[[-6,14],[0,24],[7,18]],head:'bell',leaves:'#65a599'},
  };
  function ellipse(g,x,y,rx,ry,angle,color){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,rx,ry,angle,0,Math.PI*2);g.fill();
  }
  function line(g,ax,ay,bx,by,color,width){
    g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke();
  }
  function head(g,kind,x,y,color,leaves){
    if(kind==='grain'||kind==='barley'){
      for(let i=0;i<4;i++){const v=y-i*1.65;
        ellipse(g,x-1,v,1.1,2,-.55,color);ellipse(g,x+1,v-.55,1.1,2,.55,color);
        if(kind==='barley')line(g,x,v,x+(i%2?3:-3),v-4,'#d0e4dc',.45);
      }
    }else if(kind==='clover'||kind==='flower'){
      const n=kind==='clover'?6:5;
      for(let i=0;i<n;i++){
        const a=i*Math.PI*2/n;
        ellipse(g,x+Math.cos(a)*1.8,y+Math.sin(a)*1.8,2.2,1.6,a,color);
      }
      ellipse(g,x,y,.9,.9,0,kind==='clover'?'#ecddf5':'#cab1e4');
    }else if(kind==='pear'){
      ellipse(g,x,y+1.6,2.5,3.3,.2,color);ellipse(g,x-.6,y-.3,1.5,1.8,.24,color);
      ellipse(g,x-.8,y+1.1,.6,1.45,.2,'#ffd397');
    }else if(kind==='bell'){
      g.fillStyle=color;g.beginPath();g.moveTo(x-2,y);g.quadraticCurveTo(x-2.4,y+4,x-3.1,y+5);g.quadraticCurveTo(x,y+6.2,x+3.1,y+5);g.quadraticCurveTo(x+2.4,y+4,x+2,y);g.closePath();g.fill();
      ellipse(g,x,y+4.7,1.8,.55,0,'#e2ffef');
    }else {
      for(let i=0;i<4;i++){
        const v=y+i*2.1;
        ellipse(g,x-1.55,v,2.8,.65,-.6,kind==='thorn'?color:leaves);
        ellipse(g,x+1.55,v-1,2.8,.65,.6,leaves);
      }
    }
  }
  function render(id){
    if(cache.has(id))return cache.get(id);
    const plant=plants[id], crop=Farm.crops[id];
    if(!plant||!crop)return null;
    const image=document.createElement('canvas');
    image.width=image.height=96;
    const g=image.getContext('2d');g.scale(3,3);g.lineCap='round';
    ellipse(g,16,28,10,2,0,'rgba(28,23,21,.48)');
    if(id==='carrot')ellipse(g,16,25,2.5,4,.28,crop.color);
    for(const [offset,height] of plant.nodes){
      const x=16+offset,y=Math.max(4,28-height);
      line(g,16+offset*.28,28,x,y,plant.leaves,1);
      ellipse(g,(x+16)/2-2,(y+28)/2,3.2,1,-.55,plant.leaves);
      ellipse(g,(x+16)/2+2,(y+30)/2,3.5,1,.5,plant.leaves);
      head(g,plant.head,x,y,crop.color,plant.leaves);
    }
    cache.set(id,image);
    return image;
  }
  return {render};
})();
