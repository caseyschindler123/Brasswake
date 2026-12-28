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

  // Rectify the painted long axis to the projected floor. Keep uprights vertical.
  // Mirroring exchanges the two floor axes, with the working face towards the aisle.
  const sharedGoods={stallkeeper:'provisioner',nursery:'farm',mapSeller:'cartographer',
    printer:'bookseller',stationer:'bookseller',dye:'clothier',baker:'provisioner',fletcher:'weaponsmith'};
  function shopPiece({art,x,y,w,h},pr,z){
    const [tile,width,height,slope,rise]=ShopPaint[art]||ShopPaint[art.replace(/:(.+)$/,(_,key)=>':'+sharedGoods[key])];
    const [sx,sy]=pr(x+w/2,y+h/2,z),[ex,ey]=pr(x+w/2+1,y+h/2,z);
    const unit=Math.abs(ex-sx),pitch=(ey-sy)/unit,span=unit*(w+h);
    const kx=span/width,ky=(slope?rise:rise+pitch*(w+h))*unit/(height-width*slope);
    const shear=slope?pitch*kx-slope*ky:0,flip=h>w?-1:1;
    const left=sx-span/2,bottom=sy+span*pitch/2;
    const top=bottom-height*ky-width*shear*.77;
    const box=[left-2,top+Math.min(0,shear*width)-2,left+span+2,
      Math.max(bottom,top+height*ky+Math.max(0,shear*width))+2];
    const paint=g=>{
      const file='venues/workshop.webp';
      if(!img(file)?.ok)return;
      const sprite=cut(file,tile%8*224+2,Math.floor(tile/8)*224+2,width,height);
      g.save();
      g.beginPath();
      for(const [u,v] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]])g.lineTo(...pr(u,v,z));
      g.closePath();g.fillStyle='rgba(30,14,3,.36)';g.fill();
      g.transform(flip*kx,shear,0,ky,sx-flip*span/2,top);
      g.drawImage(sprite,0,0);
      g.restore();
    };
    return {depth:x+y+(w+h)*.5+.06,paint,box,tall:rise>1.15};
  }
