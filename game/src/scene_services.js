  const SERVICE_SIGNS=new Map();
  let serviceFrame=null, serviceSample=null;

  function serviceSign(type,r,other){
    const key=type+':'+(other||''),sheet=img(ServicePlaces.sheet);
    const prior=SERVICE_SIGNS.get(key);
    if(prior&&prior.source===sheet.im&&prior.ready===sheet.ok)return prior;
    const pair=other&&ServicePlaces.cell(other);
    const c=mk(pair?224:112,112),g=c.getContext('2d');
    c.hr=1;c.source=sheet.im;c.ready=sheet.ok;
    if(sheet.ok){
      // Bake the daylight lift into the small cache once. Shared doors have
      // two complete face paintings, each the same physical size.
      g.filter='brightness(1.24) contrast(1.13) saturate(1.28)';
      const draw=(kind,x)=>{
        const [u,v]=ServicePlaces.cell(kind)||ServicePlaces.cell('shop');
        g.drawImage(sheet.im,u*112,v*112,112,112,x,0,112,112);
      };
      draw(type,0);
      if(pair)draw(other,112);
    }
    SERVICE_SIGNS.set(key,c);
    return c;
  }

  // Market boards follow the long side of the counter on the isometric plane.
  function streetPlaque(list,key,sign,cx,cy,slope){
    const width=T*ServicePlaces.metres/TallyportPlan.tileMetres*sign.width/sign.height;
    const h=TALLY_METRE*ServicePlaces.metres;
    list.push([key,null,g=>{
      g.save();
      g.translate(cx,cy);g.transform(1,slope,0,1,0,0);
      g.drawImage(sign,-width/2,-h/2,width,h);
      g.restore();
    }]);
  }

  function serviceLayers(list){
    serviceFrame=null;
    if(map!==world||!world.cartography)return;
    const first=list.length;
    for(const p of cartographyCatalogue()){
      if(p.kind!=='service')continue;
      const b=p.building,d=p.door;
      if(b.inside)continue;
      const y=(b.y+d.y)*T;
      const x=(b.x+d.x)*T+(d.side==='west'?0:d.side==='east'?T-7:d.offset===b.w-2?-20:20);
      const top=y+(d.side==='south'?T:6)-32;
      if(x+18<cam.x||x>cam.x+vw||top+17<cam.y||top>cam.y+vh)continue;
      const layer=[Math.max(y+1,b.by+1.8),serviceSign(p.type,p.r,p.types?.[1]),x,top,false,TALLY_METRE*ServicePlaces.metres/112];
      layer.service=p;
      list.push(layer);
    }
    // The caller sorts this same array before drawing it.
    if(list.length>first)serviceFrame={list,map,left:cam.x,top:cam.y,zoom};
  }

  function serviceLayerCovers(layer,x,y){
    const [,im,px,py,flip,scale,,opacity,rotation]=layer;
    if(!im||opacity<.5||rotation)return false;
    const w=lw(im)*(scale||1),h=layer.drawnHeight??lh(im)*(scale||1);
    const dx=(x-px)/w,dy=(y-py)/h;
    if(dx<0||dx>=1||dy<0||dy>=1)return false;
    serviceSample||=mk(1,1).getContext('2d',{willReadFrequently:true});
    const sx=Math.floor((flip?1-dx:dx)*im.width),sy=Math.floor(dy*im.height);
    serviceSample.clearRect(0,0,1,1);
    serviceSample.drawImage(im,Math.min(im.width-1,sx),sy,1,1,0,0,1,1);
    return serviceSample.getImageData(0,0,1,1).data[3]>160;
  }

  function inspectServiceSign(px,py,direct=true){
    const frame=serviceFrame;
    if(!frame||frame.map!==map||map!==world||!host.inspectService)return false;
    const {list,left,top,zoom:z}=frame,x=left+px/z,y=top+py/z;
    let best=null,distance=Infinity;
    for(let i=list.length-1;i>=0;i--){
      const item=list[i],p=item.service;
      if(!p||p.building.inside)continue;
      const [,sign,sx,sy]=item,w=lw(sign),h=lh(sign),dx=Math.abs(x-sx-w/2),dy=Math.abs(y-sy-h/2);
      if(dx>Math.max(44/z,w)/2||dy>Math.max(44/z,h)/2)continue;
      const face=dx<=w/2&&dy<=h/2;
      if(direct!==face)continue;
      const ax=face?x:sx+w/2,ay=face?y:sy+h/2;
      if(!face&&sameDoorTile(p,x,y))continue;
      if(list.some((layer,j)=>j>i&&(serviceLayerCovers(layer,ax,ay)||!face&&serviceLayerCovers(layer,x,y))))continue;
      const dist=Math.hypot(dx,dy);
      if(dist>=distance)continue;
      best=p;distance=dist;
      if(direct)break;
    }
    if(!best)return false;
    host.inspectService(ServicePlaces.inspect(best));
    return true;
  }

  function sameDoorTile({building:b,door:d},x,y){
    return Math.floor(x/T)===b.x+d.x&&y>=(b.y+d.y)*T-24&&y<(b.y+d.y+1)*T;
  }

  function serviceLabelY(x,y,width,z){
    if(!serviceFrame)return y;
    for(const item of serviceFrame.list){
      if(!item.service)continue;
      const [,sign,sx,sy]=item;
      const left=(sx-serviceFrame.left)*z,top=(sy-serviceFrame.top)*z;
      if(x+width/2>left&&x-width/2<left+lw(sign)*z&&y+3*dpr>top&&y-12*dpr<top+lh(sign)*z)
        y=top-4*dpr;
    }
    return y;
  }
  function discoverServices(){
    if(map!==world||!P||!world.cartography||!host.discoverService)return;
    const saved=host.services?host.services():{};
    for(const p of world.cartography.destinations)if(p.kind==='service'&&!saved[p.id]&&buildingContainsPlayer(p.building))host.discoverService(p.id);
  }
  function serviceMini(o,point,sx,sy,ms,mw,mh){
    if(map!==world||!world.cartography)return;const saved=host.services?host.services():{};
    for(const p of world.cartography.destinations){
      if(p.kind!=='service'||!saved[p.id]||p.x<sx||p.y<sy||p.x>=sx+mw||p.y>=sy+mh)continue;
      const [x,y]=point(p.x+.5,p.y+.5),size=ms*4.6;
      const sign=serviceSign(p.type,p.r,p.types?.[1]);
      const w=size*sign.width/sign.height;
      if(sign.ready)o.drawImage(sign,x-w/2,y-size/2,w,size);
    }
  }
