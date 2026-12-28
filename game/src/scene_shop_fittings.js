  // [seller x,y, visitor x,y] in the same local cells as the measured plans.
  const harbourService={
    1:{banker:[7,2,7,4]},
    4:{bookseller:[7,4,7,6]},
    6:{innkeeper:[5,1,5,3]},
    7:{weaponsmith:[5,4,7,4],armorer:[5,1,7,1]},
    8:{provisioner:[2,2,2,4]},
    9:{healer:[3,1,3,3],apothecary:[5,1,5,3]},
    10:{cartographer:[6,4,6,5]},
    11:{stablekeeper:[8,5,8,7]},
    14:{jeweler:[1,1,1,3]},
    16:{fishmonger:[6,4,6,6],tackle:[9,4,9,6]},
    17:{carpenter:[1,2,1,4],tools:[6,2,6,4]}
  };
  function harbourCounter(m,b,role){
    const seat=harbourService[b?.measured?.id]?.[role];
    if(!seat)return null;
    const [sx,sy,cx,cy]=seat,cells=[];
    const [,x,y,w,h]=b.measuredLevel.fit.find(f=>f[5]==='desk:'+role);
    measuredCells(x,y,w,h,(u,v)=>cells.push((b.y+v)*m.w+b.x+u));
    return {room:true,x:b.x+sx,y:b.y+sy,customer:[b.x+cx,b.y+cy],desk:{cells}};
  }

  // Rectify the two painted faces. Match the painted long axis to the projected floor. Keep uprights vertical.
  // Mirroring exchanges the two floor axes, with the working face towards the aisle.
  const sharedGoods={stallkeeper:'provisioner',mapSeller:'cartographer'};
  // Front corner as a fraction of the painted width and the return edge slope.
  const fittedCorners={
    practiceRack:[.76,.61],shrine:[.78,.67],studyDesk:[.76,.69],cushion:[.73,.79],
    linenBed:[.74,.73],hearth:[.74,.66],banquet:[.72,.65],seaChart:[.73,.73],
    scrollShelf:[.83,.64],caskRack:[.75,.64],strongbox:[.75,.67],remedy:[.76,.58],
    uniform:[.77,.62],washstand:[.74,.64],lectern:[.69,.68],cargo:[.73,.59],gearChest:[.70,.63],
    forge:[.71,.61],blades:[.85,.58],armor:[.81,.61],tools:[.90,.62],
    'desk:weaponsmith':[.78,.71],'desk:armorer':[.80,.68],ingots:[.73,.6],
    'stock:provisioner':[.78,.61],bread:[.81,.66],'desk:provisioner':[.83,.62],
    packing:[.77,.72],bench:[.76,.71],preserves:[.82,.51],oven:[.67,.54]
  };
  function shopPiece({art,x,y,w,h},pr,z){
    const [tile,width,height,slope,rise]=ShopPaint[art]||ShopPaint[art.replace(/:(.+)$/,(_,key)=>':'+sharedGoods[key])];
    const [sx,sy]=pr(x+w/2,y+h/2,z),[ex,ey]=pr(x+w/2+1,y+h/2,z);
    const unit=Math.abs(ex-sx),pitch=(ey-sy)/unit,span=unit*(w+h);
    const flip=h>w?-1:1,bottom=sy+span*pitch/2;
    const corner=fittedCorners[art]||(art.startsWith('stock:')?[.79,.67]:
      art.startsWith('desk:')?[.765,.74]:null);
    const ky=(rise+pitch*(w+h))*unit/height,top=bottom-height*ky;
    // Each side meets at the nearest vertical edge. Its two feet follow
    // the two projected floor axes, even on very shallow counters.
    const split=corner?Math.round(corner[0]*width):width;
    const front=corner?unit*Math.max(w,h):span;
    const kx=front/split,dx=corner?(span-front)/(width-split):0;
    const shear=corner?pitch*kx-slope*ky:0,back=corner?corner[1]*ky-pitch*dx:0;
    const min=Math.min(0,-split*shear,(width-split)*back);
    const max=Math.max(0,-split*shear,(width-split)*back);
    const box=[sx-span/2-2,top+min-2,sx+span/2+2,bottom+max+2];
    const paint=g=>{
      const file='venues/workshop.webp';
      if(!img(file)?.ok)return;
      const sprite=cut(file,tile%8*224+2,Math.floor(tile/8)*224+2,width,height);
      g.save();
      g.beginPath();
      for(const [u,v] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])g.lineTo(...pr(u,v,z));
      g.closePath();g.fillStyle='rgba(30,14,3,.36)';g.fill();
      const px=sx+flip*(front-span/2);
      g.save();
      g.transform(flip*kx,shear,0,ky,px,top);
      g.drawImage(sprite,0,0,split,height,-split,0,split,height);
      g.restore();
      if(corner){
        g.transform(flip*dx,back,0,ky,px,top);
        g.drawImage(sprite,split,0,width-split,height,0,0,width-split,height);
      }
      g.restore();
    };
    return {depth:x+y+(w+h)*.5+.06,paint,box,tall:rise>1.15};
  }
