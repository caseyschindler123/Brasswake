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
  const fungusProfiles={
    oyster:['shelf','#e2d1a8'], 'shaggy-inkcap':['inkcap','#e5daca'],
    chanterelle:['flared','#eda94d'], hedgehog:['cap','#e3b781'],
    'lions-mane':['shelf','#f4dfb3'], 'hen-of-the-woods':['shelf','#ac8062'],
    'black-trumpet':['flared','#79716b'], morel:['morel','#a2774f'],
    'liberty-cap':['inkcap','#cfaa72'], 'wavy-cap':['flared','#985b3d'],
    'velvet-shank':['cap','#d7883d'], 'wood-blewit':['cap','#aba6d5'],
    'turkey-tail':['shelf','#c1936b'], 'dryads-saddle':['shelf','#d6af74'],
    'birch-polypore':['shelf','#d6caa6'], 'artists-conk':['shelf','#a67757'],
    'saffron-milkcap':['flared','#d88142'], 'penny-bun':['cap','#aa7246'],
    'cauliflower-fungus':['coral','#e3d5a5'], 'scarlet-elfcup':['cup','#df533a'],
    'fairy-ring-champignon':['cap','#d8b99b'], parasol:['cap','#c8a17f'],
    'sulphur-tuft':['cap','#e2cf65'], 'violet-webcap':['inkcap','#ad82c1'],
  };
  const forageProfiles={
    blackberry:['berries','#41244e'], bilberry:['berries','#7183bd'],
    crowberry:['berries','#422b59'], juniper:['berries','#6585a0'],
    hazelnut:['berries','#9a603d'], sorrel:['rosette','#81af68'],
    'wood-sorrel':['rosette','#a0b96c'], 'sea-beet':['rosette','#6caa77'],
    'sea-kale':['rosette','#85a6a6'], 'wild-garlic':['sprigs','#e1d7ac'],
    'wild-mint':['sprigs','#83aa72'], 'water-mint':['sprigs','#aa8aa7'],
    'bog-myrtle':['sprigs','#abb26d'], nettle:['sprigs','#709a60'],
    flax:['sprigs','#91a7d7'], madder:['sprigs','#b6715d'], weld:['reeds','#d0b663'],
    woad:['sprigs','#d3b450'], reedmace:['reeds','#9a6950'],
    'rock-samphire':['wrack','#76a489'], 'sea-lettuce':['wrack','#a1c350'],
    dulse:['wrack','#a34c56'], bladderwrack:['wrack','#8d8342'],
    'sea-aster':['sprigs','#b6a8c8'],
  };
  function fieldFungus(g,form,color){
    if(form==='shelf'){
      line(g,5,26,27,23,'#654733',5);
      line(g,5,24,27,21,'#9b7751',1.5);
      for(const [x,y,width] of [[9,22,4],[14,18,6],[21,16,5],[24,22,4]]){
        ellipse(g,x,y+1,width,2.9,-.22,'#765849');
        ellipse(g,x,y,width,2.2,-.22,color);
        ellipse(g,x-1,y-.7,width*.63,.65,-.22,'#f6dbad');
      }
      return;
    }
    const clusters=form==='inkcap'?[[10,17,2.8],[17,7,3.5],[23,16,2.4]]:
      form==='cap'?[[9,19,4],[17,12,6],[24,20,4]]:[[9,19,4],[17,13,5],[23,20,3]];
    for(const [x,y,width] of clusters){
      line(g,x,27,x,y,'#ded0a5',form==='inkcap'?1:2);
      if(form==='morel'){
        ellipse(g,x,y,width*.65,5,-.12,color);
        for(const [dx,dy] of [[-1,-2],[1,-1],[-1,1],[1,2]])
          ellipse(g,x+dx,y+dy,.6,.8,0,'#624b34');
      }else if(form==='inkcap'){
        ellipse(g,x,y,width,4,.15,color);
        ellipse(g,x,y+2.7,width*.95,1.4,.1,'#4e3b3b');
      }else if(form==='coral'){
        for(const [dx,dy] of [[-3,0],[-1,-2],[1,1],[3,-2]])
          ellipse(g,x+dx,y+dy,2.5,2.6,.3,color);
      }else{
        ellipse(g,x,y+1,width,form==='cap'?2:2.8,-.07,'#755040');
        ellipse(g,x,y-1,width,form==='cap'?3.3:2.1,-.07,color);
        if(form==='flared'||form==='cup')ellipse(g,x,y-1,width*.56,1.3,-.07,'#583f39');
      }
    }
  }
  function fieldForage(g,form,color){
    if(form==='wrack'||form==='rosette'){
      for(const [x,y,angle] of [[9,22,-.75],[22,21,.7],[17,17,.12],[12,25,-.9]]){
        ellipse(g,x,y,form==='wrack'?3:4,form==='wrack'?6.3:8,angle,color);
        line(g,16,28,x,y,'#c7bc7f',.6);
        if(form==='wrack')ellipse(g,x+1,y-2,1.3,1.4,0,color);
      }
      return;
    }
    for(const [x,y] of [[8,17],[15,9],[22,14],[25,21]]){
      line(g,16,28,x,y,'#657c4e',1.5);
      if(form==='reeds'){
        ellipse(g,x,y,1.45,4,0,color);
        ellipse(g,x-3,(27+y)/2,1,4.5,-.6,'#9c9c57');
      }else{
        ellipse(g,(16+x)/2-2,(25+y)/2,3.8,1.7,.5,'#6d9b55');
        ellipse(g,(16+x)/2+2,(25+y)/2,3.8,1.6,-.5,'#82a75b');
        if(form==='berries'){
          for(const [dx,dy] of [[0,0],[-1.6,1.7],[1.5,2]])ellipse(g,x+dx,y+dy,1.6,1.6,0,color);
          ellipse(g,x-.6,y-.55,.55,.5,0,'#e0b8b9');
        }else{
          ellipse(g,x,y,2.25,1.8,.2,color);
          ellipse(g,x+.75,y-1.4,1.3,1,0,color);
        }
      }
    }
  }
  function renderSpecimen(row){
    const profile=(row.category==='fungus'?fungusProfiles:forageProfiles)[row.key];
    if(!profile)return null;
    const image=document.createElement('canvas');
    image.width=image.height=96;
    const g=image.getContext('2d');g.scale(3,3);g.lineCap='round';
    ellipse(g,16,28,10,2,0,'rgba(28,23,21,.48)');
    const [form,color]=profile;
    if(row.category==='fungus')fieldFungus(g,form,color);
    else fieldForage(g,form,color);
    cache.set(row.id,image);
    return image;
  }
  function render(id){
    if(cache.has(id))return cache.get(id);
    const specimen=OutdoorEcology.species(id);
    if(specimen&&!specimen.native)return renderSpecimen(specimen);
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
