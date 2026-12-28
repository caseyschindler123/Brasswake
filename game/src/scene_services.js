  const SERVICE_SIGNS=new Map();
  let serviceFrame=null, serviceSample=null;

  const servicePlaques={
    dojo:['#812e32','#f4e0b9',[[.08,.04],[.92,.04],[.92,.61],[.74,.82],[.5,.98],[.26,.82],[.08,.61]]],
    bank:['#622d3c','#f2ca75',[[.05,.95],[.05,.36],[.16,.16],[.35,.04],[.65,.04],[.84,.16],[.95,.36],[.95,.95]]],
    casino:['#164d41','#f1e3c6',[[.16,.04],[.84,.04],[.96,.18],[.96,.82],[.84,.96],[.16,.96],[.04,.82],[.04,.18]]],
    cartographer:['#263d61','#f1cb78',Array.from({length:18},(_,i)=>[.5+.47*Math.cos(i*Math.PI/9),.5+.47*Math.sin(i*Math.PI/9)])],
    architect:['#246364','#fbebcc',[[.03,.42],[.50,.02],[.97,.42],[.88,.43],[.88,.96],[.12,.96],[.12,.43]]],
    healer:['#d3c4a7','#8d2e37',[[.13,.08],[.87,.08],[.99,.50],[.87,.92],[.13,.92],[.01,.50]]],
    tavern:['#9e6d39','#fae5bd',Array.from({length:16},(_,i)=>[.5+.47*Math.cos(i*Math.PI/8),.5+.45*Math.sin(i*Math.PI/8)])],
    work:['#403e38','#dc9967',[[.2,.04],[.8,.04],[.96,.50],[.8,.96],[.2,.96],[.04,.50]]],
    guild:['#393a6b','#e1d1aa',[[.04,.05],[.96,.05],[.96,.94],[.50,.73],[.04,.94]]],
    shop:['#663f28','#fff2cd',[[.06,.08],[.94,.08],[.94,.94],[.06,.94]]],
    stable:['#75523d','#f2e2c7',[[.10,.05],[.90,.05],[.96,.52],[.80,.90],[.50,.98],[.20,.90],[.04,.52]]],
    civic:['#5c466a','#e7cb80',[[.04,.13],[.16,.05],[.84,.05],[.96,.13],[.89,.22],[.89,.78],[.96,.89],[.84,.95],[.16,.95],[.04,.89],[.11,.78],[.11,.22]]]
  };
  function serviceSign(type,r,other){
    const wood=architecturePiece(r,'upper_plain'),key=type+':'+r+':'+(other||''),cached=SERVICE_SIGNS.get(key);
    if(cached&&cached.wood===wood)return cached;
    const c=mk(108,86),g=c.getContext('2d'),[field,emblem,outline]=servicePlaques[type]||servicePlaques.shop;
    c.hr=1;c.wood=wood;
    g.beginPath();
    outline.forEach(([x,y],i)=>i?g.lineTo(3+x*102,3+y*80):g.moveTo(3+x*102,3+y*80));
    g.closePath();
    g.fillStyle=field;g.fill();
    g.save();g.clip();
    if(wood){
      g.globalAlpha=.20;g.globalCompositeOperation='soft-light';g.drawImage(wood,0,0,c.width,c.height);
      g.globalAlpha=1;g.globalCompositeOperation='source-over';
    }
    g.strokeStyle='#f4d49cba';g.lineWidth=5;g.stroke();
    const sheen=g.createLinearGradient(0,0,0,c.height);
    sheen.addColorStop(0,'#f8e5b941');sheen.addColorStop(.62,'#19151600');sheen.addColorStop(1,'#201a1c46');
    g.fillStyle=sheen;g.fillRect(0,0,c.width,c.height);
    g.restore();
    const mark=other?39:type==='architect'?45:type==='bank'?45:58,y=other?23:type==='architect'?26:13,x=other?13:(c.width-mark)/2;
    if(other){g.strokeStyle=emblem;ServicePlaces.paint(g,other,55,y,mark);}
    g.strokeStyle='#17110fdc';ServicePlaces.paint(g,type,x+1,y+2,mark);
    g.strokeStyle=emblem;ServicePlaces.paint(g,type,x,y,mark);
    if(type==='bank'){
      g.fillStyle=emblem;
      g.font='bold 16px Georgia';
      g.textAlign='center';
      g.fillText(r===3?'WOOL BANK':'BANK',c.width/2,74);
    }
    if(type==='casino'){
      g.fillStyle='#dc5553';g.beginPath();g.moveTo(x+mark*.625,y+mark*.25);g.lineTo(x+mark*.75,y+mark*.416);
      g.lineTo(x+mark*.625,y+mark*.58);g.lineTo(x+mark*.5,y+mark*.416);g.closePath();g.fill();
    }
    SERVICE_SIGNS.set(key,c);
    return c;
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
      const layer=[Math.max(y+1,b.by+1.8),serviceSign(p.type,p.r,p.types?.[1]),x,top];
      layer.service=p;
      list.push(layer);
    }
    // The caller sorts this same array before drawing it.
    if(list.length>first)serviceFrame={list,map,left:Math.round(cam.x*K)/K,top:Math.round(cam.y*K)/K,zoom};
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
      o.fillStyle='#efe0b6';o.fillRect(x-size/2-1,y-size/2-1,size+2,size+2);o.strokeStyle='#27312c';ServicePlaces.paint(o,p.type,x-size/2,y-size/2,size);
    }
  }
