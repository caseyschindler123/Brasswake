  /* Painted vegetation uses its own stable presentation data; collision stays authoritative. */
  const LANDSCAPE_IMAGES=new Map();
  const LANDSCAPE_TRUNKS=new WeakMap(), LANDSCAPE_SILHOUETTES=new WeakMap();
  const catalogSceneryKeys=['tree-shelfcap','tree-inkcap','rock0','rock1','rock2','rock3'];
  function catalogSceneryPiece(key){
    const cell=catalogSceneryKeys.indexOf(key);
    if(cell<0)return null;
    if(LANDSCAPE_IMAGES.has(key))return LANDSCAPE_IMAGES.get(key);
    const file='landscape/catalog-scenery.webp';
    if(!img(file).ok)return null;
    const c=cut(file,(cell%3)*200,Math.floor(cell/3)*184,200,184);
    const art={c,ax:100/K,ay:172/K};
    LANDSCAPE_IMAGES.set(key,art);return art;
  }

  function landscapeBase(source,r,key) {
    const snow=r===7,beech=r===8&&/^tree[0-3]$/.test(key);
    const fruit=(r===4||r===5)&&/^tree[4-7]$/.test(key)||key==='detail1'&&r!==6&&r!==7;
    if(!snow&&!beech&&!fruit)return source;
    const out=mk(source.width,source.height), g=out.getContext('2d',{willReadFrequently:true});
    out.hr=source.hr;
    g.drawImage(source,0,0);
    const frame=g.getImageData(0,0,source.width,source.height), data=frame.data;
    for(let i=0;i<data.length;i+=4){
      if(!data[i+3])continue;
      const r=data[i],v=data[i+1],b=data[i+2], lo=Math.min(r,v,b),hi=Math.max(r,v,b);
      if(!snow){
        // Suppress fruit, petals and copper leaves outside their season.
        const warm=r-v>19&&r>v*1.19&&r>70;
        const red=r>63&&r>v*1.76&&r>b*1.63;
        const petal=key==='detail1'&&(warm&&v-b<18||lo>126&&hi-lo<85);
        if(beech?warm&&r>b*1.65&&v>b*1.45:red||petal){
          const luma=r*.36+v*.54+b*.10;
          data[i]=luma*.81;data[i+1]=luma*.95;data[i+2]=luma*.4;
        }
        continue;
      }
      const strength=Math.max(0,Math.min(1,(lo-83)/63))*Math.max(0,1-(hi-lo)/50);
      if(!strength)continue;
      // Brown bark and green needles keep their original paint. The pale,
      // nearly neutral snow changes to shaded needle tones at the same alpha.
      const luma=.25*r+.6*v+.15*b;
      data[i]=r+(32+luma*.26-r)*strength;
      data[i+1]=v+(39+luma*.33-v)*strength;
      data[i+2]=b+(27+luma*.21-b)*strength;
    }
    g.putImageData(frame,0,0);
    out.seasonPaint=source;
    return out;
  }
  function landscapePiece(r,key) {
    if(r===6&&key.startsWith('tree-'))return catalogSceneryPiece(key);
    if(typeof LandscapeArt==='undefined')return null;
    const name=LandscapeArt.files[r-1],rc=LandscapeArt.at[r]&&LandscapeArt.at[r][key];
    if(!name||!rc)return null;if(!IMG[name])img(name);if(!have(name))return null;
    const id=r+'/'+key;if(LANDSCAPE_IMAGES.has(id))return LANDSCAPE_IMAGES.get(id);
    const c=landscapeBase(cut(name,...rc),r,key),
      anchor=LandscapeArt.anchors&&LandscapeArt.anchors[r][key];
    const s={c,ax:anchor?anchor[0]/K:lw(c)/2,ay:anchor?anchor[1]/K:lh(c)-1};LANDSCAPE_IMAGES.set(id,s);return s;
  }
  // Assemble whole drifts once. All stems use the registered painted cuts,
  // including a few ripe seed heads in the foreground of the meadow.
  function landscapeDrift(o,source){
    const id='grass/'+o.r+'/'+o.pattern;
    if(LANDSCAPE_IMAGES.has(id))return LANDSCAPE_IMAGES.get(id);
    const bank=o.r===2;
    const accent=landscapePiece(bank?2:5,bank?'detail3':'detail2');
    if(!accent)return source;
    const w=bank?93:120,h=bank?81:66,c=mk(w,h),g=c.getContext('2d');
    c.hr=1;
    const count=bank?6:9;
    for(let i=0;i<count;i++){
      const u=Landscape.hash(i,o.pattern,312),v=Landscape.hash(i,o.pattern,313);
      const top=i===o.pattern+1,smaller=!top&&i%4===0;
      const cut=smaller?accent.c:source.c;
      const across=((i*5+o.pattern)%count)/(count-1)-.5;
      const x=w*(.5+across*.66+.08*(u-.5));
      const y=h*(.78+v*.13+across*.2);
      const height=Math.min(y-1,h*(top?.87:smaller?.29+u*.21:.42+.48*u));
      const width=Math.min(w*.38,height*(bank?.65:.86));
      g.save();g.translate(x,y);g.rotate((v-.5)*.32);g.scale(u>.5?-1:1,1);
      g.globalAlpha=o.r===1&&smaller?.61:1;
      g.drawImage(cut,-width*.5,-height,width,height);
      g.restore();
    }
    // Blend low outer blades back into the ground instead of cutting a
    // straight seam through the meadow at the foot of each clump.
    const fade=g.createLinearGradient(0,h*.62,0,h);
    fade.addColorStop(0,'#fff');fade.addColorStop(1,'rgba(255,255,255,0)');
    g.globalCompositeOperation='destination-in';
    g.fillStyle=fade;g.fillRect(0,0,w,h);
    const sides=g.createLinearGradient(0,0,w,0);
    sides.addColorStop(0,'rgba(255,255,255,0)');sides.addColorStop(.2,'#fff');
    sides.addColorStop(.8,'#fff');sides.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=sides;g.fillRect(0,0,w,h);
    if(!bank&&o.r===1&&o.pattern!==1){
      g.globalCompositeOperation='source-atop';
      g.fillStyle=o.pattern===0?'#34501b4d':'#ceb05229';g.fillRect(0,0,w,h);
    }
    const piece={c,ax:w/K/2,ay:h*.91/K};
    LANDSCAPE_IMAGES.set(id,piece);return piece;
  }
  // A second crown for oak, apple, birch and alder. Set back one shoulder
  // and expose gaps between leaf masses. Keep the exact painted lower fork.
  function landscapeCrown(o,source){
    const id='crown/'+o.r+'/'+o.key;
    if(LANDSCAPE_IMAGES.has(id))return LANDSCAPE_IMAGES.get(id);
    function recut(original){
      const {width:w,height:h}=original,c=mk(w,h),g=c.getContext('2d');
      c.hr=original.hr;
      for(let y=0;y<h;y++){
        const lean=Math.max(0,1-y/(h*.65));
        const shoulder=Math.min(.35,lean*lean*.65);
        g.drawImage(original,0,y,w,1,0,y,w*(1-shoulder),1);
      }
      const ctx=g.getImageData(0,0,w,h),p=ctx.data;
      for(let y=0;y<h*.62;y++)for(let x=0;x<w;x++){
        const i=4*(x+w*y);
        if(!p[i+3]||p[i]>p[i+1]+7)continue;
        const gap=Landscape.field(x/26,y/18,352+o.r*8+o.species)*.75+
          Landscape.field(x/6,y/5,357)*.25;
        p[i+3]*=clamp((gap-.22)*9,0,1);
      }
      g.putImageData(ctx,0,0);
      return c;
    }
    const c=recut(source.c);
    if(source.c.seasonPaint)c.seasonPaint=recut(source.c.seasonPaint);
    const piece={...source,c};
    LANDSCAPE_IMAGES.set(id,piece);return piece;
  }
  function plantSeasons(region){
    return typeof environmentSeasonsAt==='function'?environmentSeasonsAt(region):environmentSeasons;
  }
  function landscapeEntry(o,foot,actors,now) {
    if(o.dryCut){
      const cut=spr(o.dryCut,3);
      if(cut?.c){
        const w=lw(cut.c)*o.scale,h=lh(cut.c)*o.scale;
        const x=o.x*T+8-(o.flip?w-cut.ax*o.scale:cut.ax*o.scale),y=foot-cut.ay*o.scale;
        const alpha=actors.length?Landscape.alpha({x,y,w,h,foot},actors):1;
        return landscapeRoot([foot,cut.c,x,y,o.flip,o.scale,0,alpha],o.x,o.y,foot);
      }
    }
    let s=landscapePiece(o.r,o.key)||(o.fallbackKey&&o.fallbackKey!==o.key?landscapePiece(o.r,o.fallbackKey):null);
    if(!s)return null;
    const region=map.reg[Math.round(o.y)*map.w+Math.round(o.x)]||o.r;
    const growth=Landscape.growth(o,plantSeasons(region),o.grass?environmentSnowAt(region):0);
    if(growth<.035)return null;
    if(o.grass)s=landscapeDrift(o,s);
    else if(o.alternate)s=landscapeCrown(o,s);
    const scale=o.scale||1,wide=o.grass?o.span*(.49+.51*growth):scale*(o.width||1);
    const tall=o.grass?o.height/lh(s.c)*growth:scale*(o.annual?1:growth);
    const w=lw(s.c)*wide,h=lh(s.c)*tall;
    const originX=(o.flip?lw(s.c)-s.ax:s.ax)*wide,originY=s.ay*tall;
    const x=o.x*T+8-originX,y=foot-originY;
    const al=actors.length&&o.key.startsWith('tree')?Landscape.alpha({x,y,w,h,foot},actors):o.annual?growth:1;
    const item=[foot,s.c,x,y,o.flip,scale,0,al,0,null,{...o,region,w,h,originX,originY}];
    if(!o.ground)landscapeRoot(item,o.x,o.y,foot);
    return item;
  }
  function landscapeRoot(layer,x,y,foot) {
    layer.plantRoot=[x+.5,y+.5];
    layer.tallyAnchor=layer.plantRoot;
    layer.tallyFoot=foot;
    return layer;
  }
  function landscapeOcclusion(list,buildings,ox,oy) {
    if(!buildings.length)return;
    const plants=list.filter(layer=>layer.plantRoot);
    if(!plants.length)return;
    const firstPaint=new Map();
    for(const layer of list)if(layer.tallyFacade){
      const previous=firstPaint.get(layer.tallyFacade)??Infinity;
      firstPaint.set(layer.tallyFacade,Math.min(previous,layer[0]));
    }
    for(const b of buildings){
      const active=b.inside||revealedVenue()?.building===b;
      // In the diagonal view a northern or western trunk stands behind this
      // parcel, even when its x+y depth exceeds that of the nearest wall bay.
      if(!active&&!(tallyView&&b.modular))continue;
      const projected=!!(tallyView&&b.modular);
      const level=active&&revealedVenue()?.building===b?tallyPlayerElevation():0;
      const points=b.foundation?.points||[[0,0],[b.w,0],[b.w,b.h],[0,b.h]];
      const ground=points.map(([x,y])=>sceneGroundPoint(b.x+x,b.y+y,level));
      const xs=ground.map(p=>p[0]),ys=ground.map(p=>p[1]),left=Math.min(...xs),right=Math.max(...xs),
        top=Math.min(...ys)-(projected?(b.measured?.levels.filter(l=>l.name!=='Cellar').reduce((v,l)=>v+l.height+.25,3)??regionalHeight(b)+3)*TALLY_METRE:WALLH*T),
        bottom=Math.max(...ys);
      let floorClip;
      for(const plantLayer of plants){
        const [tx,ty]=plantLayer.plantRoot;
        const behind=tx<b.x+b.w&&ty<b.y+b.h&&(tx<b.x||ty<b.y);
        if(!active&&!behind)continue;
        const x=plantLayer[2]-ox,y=plantLayer[3]-oy,plant=plantLayer[10],
          w=plant?.w??lw(plantLayer[1])*(plantLayer[5]||1),h=plant?.h??lh(plantLayer[1])*(plantLayer[5]||1);
        if(x+w+1<left||x-1>right||y+h<top||y>bottom)continue;
        if(projected){
          const first=firstPaint.get(b);
          if(first!==undefined)plantLayer[0]=Math.min(plantLayer[0],first-.001);
        }else{
          // Legacy floors are painted with the ground pass. Leave the exposed
          // floor clear, then let the actual wall and furniture layers occlude the crown.
          if(!floorClip){
            floorClip=new Path2D();floorClip.rect(-1,-1,vw+2,vh+2);
            ground.forEach(([px,py],i)=>i?floorClip.lineTo(px,py):floorClip.moveTo(px,py));floorClip.closePath();
          }
          plantLayer.floorClip=floorClip;
          plantLayer[0]=Math.min(plantLayer[0],tallyView?b.x+b.y-3:b.y*T-1);
        }
      }
    }
  }
  function landscapeActors() {
    // Only the player can ask a foreground canopy to reveal a silhouette.
    return [{x:P.fx*T+8,y:P.fy*T-3,foot:P.fy*T+15}];
  }
  function landscapeLayers(list,now,x0,y0,x1,y1,actors) {
    if(map!==world||!map.landscape)return;
    for(const o of Landscape.visible(map.landscape,x0-4,y0-1,x1+4,y1+8)){
      if(o.ground||map.solid[o.anchor]||map.estates?.building.has(o.anchor)||(!o.tended&&map.keep[o.anchor])||map.o[o.anchor]||map.occ.has(o.anchor))continue;
      const item=landscapeEntry(o,o.y*T+15,actors,now);if(item)list.push(item);
    }
  }
  function landscapeGround(g,ox0,oy0,x0,y0,x1,y1) {
    if(map!==world||!map.landscape)return;
    const soil=gpat('trail');
    if(soil)for(const trail of map.landscape.trails){
      const points=trail.points;if(!points.some(([x,y])=>x>=x0-2&&x<=x1+2&&y>=y0-2&&y<=y1+2))continue;
      g.save();g.translate(-ox0,-oy0);g.scale(1/K,1/K);g.strokeStyle=soil;g.lineCap=g.lineJoin='round';
      for(const [width,alpha]of [[11,.045],[7,.075],[3.5,.12]]){
        g.globalAlpha=alpha;g.lineWidth=width*K;g.beginPath();g.moveTo(points[0][0]*T*K,points[0][1]*T*K);
        for(let i=1;i<points.length;i++){
          const p=points[i],next=points[i+1]||p;g.quadraticCurveTo(p[0]*T*K,p[1]*T*K,(p[0]+next[0])*T*K/2,(p[1]+next[1])*T*K/2);
        }g.stroke();
      }g.restore();
    }
    // Leaf/needle fall belongs to the supporting tree, with loose irregular edges.
    for(let y=Math.max(0,y0-2);y<=Math.min(map.h-1,y1+2);y++)for(let x=Math.max(0,x0-2);x<=Math.min(map.w-1,x1+2);x++){
      const i=y*map.w+x,kind=map.o[i];
      if(kind<1||kind>3)continue;
      const o=map.landscape.trees.get(i);if(!o)continue;
      const s=landscapePiece(o.r,'detail4');if(!s)continue;
      const w=lw(s.c)*(.8+o.stage*.13),h=lh(s.c)*1.4;
      const season=plantSeasons(map.reg[i]);
      g.save();g.globalAlpha=o.snag?.12:.34+.49*(season?.autumn||0)+.19*(season?.winter||0);
      g.drawImage(s.c,x*T+8-w/2-ox0,y*T+17-h/2-oy0,w,h);
      if(o.r===4&&o.species===1&&o.stage>=2&&season?.autumn>.15){
        const fruit=landscapePiece(4,o.key)?.c.seasonPaint;
        if(fruit){
          // A handful of painted windfalls in the tree's own litter.
          g.globalAlpha=.78*season.autumn;
          const highlights=fruit.windfalls??=landscapeWindfalls(fruit);
          for(let j=0;j<highlights.length;j++){
            const [sx,sy]=highlights[j];
            g.drawImage(fruit,sx-3,sy-3,7,7,x*T+2+Landscape.hash(x,y,j)*11-ox0,
              y*T+13+Landscape.hash(x,y,j+17)*4-oy0,2.1,2.1);
          }
        }
      }
      g.restore();
    }
    for(const o of Landscape.visible(map.landscape,x0-2,y0-2,x1+2,y1+2)){
      if(!o.ground||map.solid[o.anchor]||map.keep[o.anchor]||map.o[o.anchor]||map.occ.has(o.anchor)||map.estates?.building.has(o.anchor))continue;
      const s=landscapePiece(o.r,o.key);if(!s)continue;const w=lw(s.c)*o.scale,h=lh(s.c)*o.scale;
      const x=o.x*T+8-w/2-ox0,y=o.y*T+15-h-oy0;
      g.save();g.globalAlpha=o.slot===4?.7:.87;
      if(o.flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(s.c,0,0,w,h);}else g.drawImage(s.c,x,y,w,h);g.restore();
    }
  }
  function landscapeWindfalls(im){
    const {width:w,height:h}=im,data=im.getContext('2d').getImageData(0,0,w,h).data;
    const samples=[];
    for(let y=4;y<h*.63;y++)for(let x=4;x<w-4;x++){
      const i=(w*y+x)*4;
      if(data[i+3]>240&&data[i]>145&&data[i]>data[i+1]*2&&data[i]>data[i+2]*2){
        samples.push([x,y]);
        if(samples.length===3)return samples;
        y+=8;break;
      }
    }
    return samples;
  }

  // Rasterize the climate masks at their authored resolution and composite
  // onto one reused opaque texture layer. The two-tile stencil overlap
  // supplies the very same neighboring samples to either chunk.
  const northernGroundNames=['forest','cave','rock','snow','frozen'];
  let northernGroundRaster;
  function northernGround(g,X0,Y0,labels,side) {
    if(!labels)return;
    const pixels=CS*TS, x=X0*TS, y=Y0*TS;
    if(!northernGroundRaster){
      const mask=mk(side,side).getContext('2d');
      const layer=mk(pixels,pixels).getContext('2d');
      northernGroundRaster={mask,layer,coverage:mask.createImageData(side,side)};
    }
    const {mask,layer,coverage}=northernGroundRaster;
    const pad=2*TS, extent=side*TS/GM;
    for(let j=0;j<labels.length;j++){
      const field=labels[j];
      if(!field.some(Boolean))continue;
      for(let i=0;i<field.length;i++)coverage.data[i*4+3]=field[i];
      mask.putImageData(coverage,0,0);
      layer.save();
      layer.translate(-x,-y);
      layer.fillStyle=gpat(northernGroundNames[j]);
      layer.fillRect(x,y,pixels,pixels);
      const tint=j===0?'#243b2438':j===1?GTINT[6].w:j===2?'#263b402c':null;
      if(tint){layer.fillStyle=tint;layer.fillRect(x,y,pixels,pixels);}
      layer.restore();
      layer.save();
      layer.globalCompositeOperation='destination-in';
      layer.imageSmoothingEnabled=true;
      layer.imageSmoothingQuality='low';
      layer.drawImage(mask.canvas,-pad,-pad,extent,extent);
      layer.restore();
      g.drawImage(layer.canvas,x,y);
    }
  }
  function canopyOverHero(im,x,y,plant,flip,focus){
    const {w,h}=plant;
    if(focus.x+4<x||focus.x-4>x+w||focus.y+9<y||focus.y-9>y+h)return false;
    let solid=LANDSCAPE_SILHOUETTES.get(im);
    if(!solid){
      const alpha=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
      solid=new Uint8Array(Math.ceil(im.width*im.height/8));
      for(let i=0;i<alpha.length/4;i++)if(alpha[i*4+3]>100)solid[i>>3]|=1<<(i&7);
      LANDSCAPE_SILHOUETTES.set(im,solid);
    }
    for(let dy=-9;dy<=9;dy+=3)for(let dx=-3;dx<=3;dx+=2){
      const v=focus.y+dy-y,u=focus.x+dx-x;
      if(u<0||u>=w||v<0||v>=h)continue;
      const col=Math.min(im.width-1,Math.floor((flip?1-u/w:u/w)*im.width)),row=Math.floor(v/h*im.height);
      const i=row*im.width+col;if(solid[i>>3]&(1<<(i&7)))return true;
    }
    return false;
  }
  function landscapePaint(g,im,x,y,flip,al,plant,now,depth,householdCrossing=false) {
    if(x+plant.w < -2 || y+plant.h < -2 || x>vw+2 || y>vh+2)return;
    const winter=dormantTreeWeight(plant);
    const winterImage=winter>0 ? environmentCanopy(im,'dormant',plant) : null;
    const {w,h}=plant;
    const base=tallyView?.focus;
    const actor=householdCrossing&&base?{...base,r:Math.max(base.r,35),transparency:Math.max(base.transparency,.96)}:base;
    const canopy=winterImage&&winter>.5?winterImage:im;
    const tree=plant.key.startsWith('tree');
    const foreground=tree||plant.grass&&h>10;
    const fighter=foreground&&tallyView?.ringFocus?.find(point=>depth>point.depth&&
      canopyOverHero(canopy,x,y,plant,flip,point));
    const focus=fighter || (actor&&depth>actor.depth&&(householdCrossing||foreground)&&
      canopyOverHero(canopy,x,y,plant,flip,actor)?actor:null);
    if(focus){
      const draw=q=>landscapeBrush(q,im,x,y,flip,1,plant,winterImage,winter);
      TallyportArchitecture.reveal(g,draw,focus,[x-1,y-1,x+w+1,y+h+1]);
    }else landscapeBrush(g,im,x,y,flip,al,plant,winterImage,winter);
  }
  function landscapeBrush(g,im,x,y,flip,al,plant,winterImage,winter){
    const {w,h}=plant;
    g.save();g.globalAlpha=al==null?1:al;g.translate(x,y);
    if(flip){g.translate(w,0);g.scale(-1,1);}
    if(!winterImage||winter<1){
      g.globalAlpha=(al??1)*(winterImage?1-winter:1);
      g.drawImage(im,0,0,w,h);
      paintEnvironmentCanopy(g,im,plant,g.globalAlpha);
    }
    if(winterImage){
      g.globalAlpha=(al??1)*winter;
      g.drawImage(winterImage,0,0,w,h);
    }
    if(al<1&&plant.key.startsWith('tree')){
      const ax=(flip?w-plant.originX:plant.originX)*im.width/w,ay=plant.originY*im.height/h;
      let trunk=LANDSCAPE_TRUNKS.get(im);
      if(!trunk){
        trunk=mk(im.width,im.height);
        const mask=trunk.getContext('2d');
        mask.drawImage(im,0,0);
        mask.globalCompositeOperation='destination-in';
        mask.translate(ax,ay-8*K);
        mask.scale(13*K,24*K);
        const feather=mask.createRadialGradient(0,0,.45,0,0,1);
        feather.addColorStop(0,'#fff');
        feather.addColorStop(1,'rgba(255,255,255,0)');
        mask.fillStyle=feather;
        mask.fillRect(-1,-1,2,2);
        LANDSCAPE_TRUNKS.set(im,trunk);
      }
      g.globalAlpha=1;
      g.drawImage(trunk,0,0,w,h);
    }
    g.restore();g.globalAlpha=1;
  }
  // Regional wildlife shares the scene projection, including ascent and descent.
  const ambientBirds = {
    gull:   { color:[151,151,143], width:15.5, length:11, group:3, water:true },
    mallard:{ color:[107,110,92], width:13, length:11, group:3, water:true },
    hawk:   { color:[126,105,79], width:15.5, length:13.5, group:1 },
    raven:  { color:[70,69,66], width:14.5, length:13.5, group:1, perch:'a26' },
    pigeon: { color:[134,133,130], width:11.5, length:9.5, group:3, perch:'a37' }
  };
  const ambientRegions = [[], ['gull'], ['mallard'], ['hawk'], ['hawk','mallard'], ['raven'], [], ['raven'], ['pigeon']];
  let flies = [], birdWait = 24, butterflyWait = 18, visibleCanopies = [];
  let treeBirds = null, treeBirdWait = 16;
  const treeBirdCooldowns = new Map();

  function clearAmbientWildlife() {
    flies = [];
    visibleCanopies = [];
    treeBirds = null;
    treeBirdWait = 16+Math.random()*20;
    birdWait = 24 + Math.random()*16;
    butterflyWait = 18 + Math.random()*17;
  }

  function ambientWorldPoint(x,y,z=0) {
    return tallyView ? tallyView.unproject(x,y,z) :
      [(x+cam.x)/T,(y+cam.y+z*TALLY_METRE)/T];
  }

  function ambientCell(x,y) {
    x = Math.floor(x);
    y = Math.floor(y);
    return x>=0 && y>=0 && x<world.w && y<world.h ? y*world.w+x : -1;
  }

  function butterflyHabitat(x,y) {
    const i = ambientCell(x,y), r = world.reg[i];
    return r>=1 && r<=4 && world.t[i]<2 && !world.solid[i] &&
      !world.landscape?.buildingCells.has(i) && !world.estates?.building.has(i);
  }

  function ambientCanopy(layer,ox,oy,now,across=.5) {
    const plant = layer[10];
    if(!plant?.key.startsWith('tree') || layer.floorClip || layer[7]<.98) return null;
    const left = layer[2]-ox, top = layer[3]-oy;
    if(left+plant.w<24 || left>vw-24 || top+plant.h<24 || top>vh-24) return null;
    const image = layer[1], height = Math.ceil(image.height*.42);
    const col = Math.floor(image.width*(layer[4]?1-across:across));
    const alpha = image.getContext('2d').getImageData(col,0,1,height).data;
    let row = 0;
    while(row<height && alpha[4*row+3]<150) row++;
    if(row===height) return null;
    const rise = row/image.height*plant.h;
    const x = left+plant.w*across, y = top+rise-2;
    if(x<24 || x>vw-24 || y<24 || y>vh-24) return null;
    const [,rootY] = sceneGroundPoint(...layer.plantRoot);
    const z = (rootY-y)/TALLY_METRE;
    return { point:[...ambientWorldPoint(x,y,z),z], x, y };
  }

  function placeTreeBirds(layers,ox,oy,now,key) {
    treeBirdWait = 42+Math.random()*30;
    if(treeBirds || flies.some(f=>f.key)) return;
    for(const [id,until] of treeBirdCooldowns) if(until<=now) treeBirdCooldowns.delete(id);
    const bird = ambientBirds[key];
    if(!paintedCreatureTurns(bird.perch,1,true)) {
      treeBirdWait = 3;
      return;
    }
    const distance = ([x,y]) => Math.hypot(P.fx+.5-x,P.fy+.5-y);
    const candidates = layers.filter(layer => {
      const root = layer.plantRoot;
      if(!root || !layer[10]?.key.startsWith('tree') || treeBirdCooldowns.has(root.join(','))) return false;
      const gap = distance(root);
      return gap>=3.25 && gap<=10;
    });
    const count = bird.group===1 ? 1 : Math.random()<.55 ? 2 : 3;
    // Search a few nearby crowns. Small or clipped trees may only have one painted branch.
    const start = Math.random()*candidates.length|0;
    for(let i=0;i<Math.min(8,candidates.length);i++) {
      const layer = candidates[(start+i)%candidates.length], root = layer.plantRoot, seats = [];
      for(const across of [.5,.24,.76,.1,.9]) {
        const seat = ambientCanopy(layer,ox,oy,now,across);
        if(seat && seats.every(other=>Math.abs(seat.x-other.x)>=8)) seats.push(seat);
        if(seats.length===count) break;
      }
      if(seats.length!==count) continue;
      treeBirdCooldowns.set(root.join(','),now+120000);
      treeBirds = {
        root, region:curReg, left:36,
        members:seats.map(({point})=>({ key,point,previous:point,landed:true,heading:Math.random()*Math.PI*2,phase:Math.random() }))
      };
      return;
    }
  }

  function updateAmbientCanopies(layers,ox,oy,now) {
    const key = map===world && !P.venueFloor && !SeasonalEnvironment.settings().reducedEffects &&
      ambientRegions[curReg]?.find(name=>ambientBirds[name].perch);
    visibleCanopies = key && birdWait<=.12
      ? layers.filter(layer=>layer.plantRoot).map(layer=>ambientCanopy(layer,ox,oy,now)).filter(Boolean) : [];
    if(key && treeBirdWait<=0) placeTreeBirds(layers,ox,oy,now,key);
  }

  function stepTreeBirds(dt) {
    const group = treeBirds;
    if(!group) return;
    const [x,y] = group.root, cell = ambientCell(x,y);
    const gap = Math.hypot(P.fx+.5-x,P.fy+.5-y);
    if(gap>14 || group.region!==curReg ||
      world.landscape?.buildingCells.has(cell) || world.estates?.treeClearance.has(cell)) {
      treeBirds = null;
      return;
    }
    group.left -= dt;
    if(gap>2.3 && group.left>0) return;
    const [px,py] = sceneGroundPoint(P.fx+.5,P.fy+.5);
    const [rx,ry] = sceneGroundPoint(x,y);
    const away = Math.atan2(ry-py,rx-px);
    for(const [index,bird] of group.members.entries()) {
      const angle = away+(Math.random()-.5)*1.1+(index===0?0:index===1?-.34:.34);
      const [sx,sy] = sceneGroundPoint(...bird.point), lift = 2.5+bird.point[2];
      const distance = Math.hypot(vw,vh)+60;
      const target = ambientWorldPoint(sx+Math.cos(angle)*distance,sy+Math.sin(angle)*distance-45,lift);
      flies.push({...bird, age:index===0?0:-index*(.15+Math.random()*.1),
        route:[bird.point,[...target,lift]], duration:distance/(68+Math.random()*18), flushed:true});
    }
    treeBirds = null;
  }

  let ambientPhaseTime=0, ambientPhase;
  function ambientActivity(key,calendar=host.calendar?.()) {
    return WildlifeSeasons.activity(key,{calendar,region:curReg}).eligible;
  }
  function startAmbientBirds() {
    const roster = ambientRegions[curReg];
    const z = 1.9;
    const center = [vw*(.28+Math.random()*.44),vh*(.27+Math.random()*.46)];
    const wet = [[0,0],[-28,0],[28,0],[0,-28],[0,28]].some(([dx,dy]) =>
      world.t[ambientCell(...ambientWorldPoint(center[0]+dx,center[1]+dy,z))]===4);
    const calendar=host.calendar?.();
    const candidates = roster.filter(key => ambientActivity(key,calendar)&&(!ambientBirds[key].water||wet));
    if(!candidates.length) return;
    const key = candidates[Math.random()*candidates.length|0], bird = ambientBirds[key];
    const canopies = bird.perch && Math.random()<.25 ? visibleCanopies : [];
    const canopy = canopies[Math.random()*canopies.length|0];
    if(canopy) {
      center[0] = canopy.x;
      center[1] = canopy.y;
      paintedCreatureTurns(bird.perch,1,true);
    }
    const angle = Math.random()*Math.PI*2, dx = Math.cos(angle), dy = Math.sin(angle);
    const count = canopy ? 1 : bird.group===1 ? 1 : 2+(Math.random()<.45 ? 1 : 0);
    const edge = (x,y,vx,vy) => Math.min(
      ((vx>0?vw+64:-64)-x)/vx,((vy>0?vh+64:-64)-y)/vy);
    for(let i=0;i<count;i++) {
      const back = i*(10+Math.random()*8), side = i===0 ? 0 : (i%2?1:-1)*(5+Math.random()*8);
      const x = center[0]-dx*back-dy*side, y = center[1]-dy*back+dx*side;
      const enter = edge(center[0],center[1],-dx,-dy), exit = edge(center[0],center[1],dx,dy);
      const canopyDrop = canopy ? 28 : 0;
      const start = [...ambientWorldPoint(x-dx*enter,y-dy*enter-canopyDrop,z),z];
      const end = [...ambientWorldPoint(x+dx*exit,y+dy*exit-canopyDrop,z),z];
      const route = canopy ? [start,canopy.point,end] : [start,end];
      const speed = 57 + Math.random()*18;
      flies.push({ key, point:start, previous:start, route, leg:0, age:0, perch:canopy ? 1.7+Math.random()*1.4 : 0,
        travel:[enter/speed,exit/speed], duration:(enter+exit)/speed, phase:Math.random() });
    }
  }

  function stepAmbientWildlife(dt) {
    if(map!==world || P.venueFloor || SeasonalEnvironment.settings().reducedEffects) {
      if(flies.length || treeBirds) clearAmbientWildlife();
      return;
    }
    ambientPhaseTime-=dt;
    if(ambientPhaseTime<=0){ambientPhaseTime=.5;ambientPhase=host.calendar?.()?.phase;}
    const day = ambientPhase?ambientPhase==='day':Math.cos((clock-.78)*Math.PI*2)<.15;
    const warm = day && curReg>=1 && curReg<=4;
    if(day && treeBirdWait>0) treeBirdWait-=dt;
    stepTreeBirds(dt);
    if(ambientRegions[curReg]?.length && (birdWait-=dt)<=0) {
      birdWait = 24+Math.random()*16;
      if(!treeBirds && !flies.some(f=>f.key)) startAmbientBirds();
    }
    if(warm && (butterflyWait-=dt)<=0) {
      butterflyWait = 18+Math.random()*17;
      const [x,y] = ambientWorldPoint(vw*(.15+Math.random()*.7),vh*(.15+Math.random()*.7),.35);
      if(butterflyHabitat(x,y) && flies.filter(f=>!f.key).length<2) {
        const angle = Math.random()*Math.PI*2, point = [x,y,.35];
        flies.push({point,previous:point,angle,phase:Math.random(),age:0,duration:11+Math.random()*8,
          color:Math.random()<.5?'#f8efd3':'#f2c443'});
      }
    }
    flies = flies.filter(f => {
      f.age += dt;
      if(!f.key) {
        if(!warm || f.age>=f.duration) return false;
        const [x,y,z] = f.point;
        f.angle += Math.sin(f.age*3+f.phase*6)*dt*2;
        f.previous = f.point;
        f.point = [x+Math.cos(f.angle)*dt*.8,y+Math.sin(f.angle)*dt*.8,z];
        if(!butterflyHabitat(...f.point)) return false;
      } else if(!f.perch) {
        if(f.age<0) return true;
        if(f.age>=f.duration) return false;
        f.landed = false;
        f.previous = f.point;
        const t = f.age/f.duration;
        const progress = f.flushed ? t*(.48+.52*t) : t;
        f.point = f.route[0].map((value,i)=>value+(f.route[1][i]-value)*progress);
      } else {
        const [inbound,outbound] = f.travel, leaving = f.age-inbound-f.perch;
        if(leaving>=outbound) return false;
        const leg = f.age<inbound ? 0 : leaving<=0 ? 1 : 2;
        f.landed = leg===1;
        if(!f.landed || f.leg===0) {
          const start = f.route[leg===2?1:0], end = f.route[leg===2?2:1];
          const t = leg===2 ? leaving/outbound : Math.min(1,f.age/inbound);
          const eased = leg===2 ? t*t*(2-t) : t*(1+t-t*t);
          f.previous = f.point;
          f.point = start.map((value,i)=>value+(end[i]-value)*eased);
        }
        f.leg = leg;
      }
      const [x,y] = sceneGroundPoint(...f.point);
      return x>=-150 && x<=vw+150 && y>=-150 && y<=vh+150;
    });
  }

  const ambientFrames = new Map();
  function ambientFrame(row,frame,color) {
    const key = row+'/'+frame+'/'+color;
    if(ambientFrames.has(key)) return ambientFrames.get(key);
    const art = artFx2(row,frame);
    if(!art) return null;
    const canvas = document.createElement('canvas');
    canvas.width = art.width;
    canvas.height = art.height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(art,0,0);
    if(row===3) {
      // Shift the plumage palette while retaining the painted feather values.
      const pixels = ctx.getImageData(0,0,canvas.width,canvas.height), data = pixels.data;
      for(let i=0;i<data.length;i+=4) {
        if(!data[i+3]) continue;
        const light = .21*data[i]+.72*data[i+1]+.07*data[i+2];
        for(let c=0;c<3;c++) data[i+c] = color[c]+(light-103)*.91;
      }
      ctx.putImageData(pixels,0,0);
    } else {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = .6;
      ctx.fillStyle = color;
      ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ambientFrames.set(key,canvas);
    return canvas;
  }

  const perchBearings = ['b','ur','s','dr','f','dl','l','ul'];
  function paintAmbientWildlife(g,now) {
    if(map!==world || P.venueFloor) return;
    for(const f of treeBirds ? flies.concat(treeBirds.members) : flies) {
      const [x,y] = sceneGroundPoint(...f.point);
      if(x<-20 || y<-20 || x>vw+20 || y>vh+20) continue;
      const [px,py] = sceneGroundPoint(...f.previous);
      if(Math.hypot(x-px,y-py)>.0001) f.heading = Math.atan2(y-py,x-px)+Math.PI/2;
      const heading = f.heading||0, bird = ambientBirds[f.key];
      const bearing = perchBearings[(Math.round(heading/(Math.PI/4))+8)%8];
      const standing = f.landed && paintedCreatureTurns(bird.perch,1,true)?.[bearing]?.[0];
      g.save();
      g.translate(x,y);
      g.imageSmoothingEnabled = true;
      if(standing) {
        const width = bird.width*.9, height = width*standing.height/standing.width;
        g.drawImage(standing,-width/2,2-height,width,height);
      } else {
        g.rotate(heading);
        const beat = f.landed ? 2 : Math.floor(now/(bird?105:70)+f.phase*16)%4;
        const image = ambientFrame(bird?3:2,beat,bird?.color||f.color);
        if(!bird) g.globalAlpha = Math.min(1,f.age*2,(f.duration-f.age)*2);
        const width = bird?.width||10, length = bird?.length||10;
        if(image) g.drawImage(image,-width/2,-length/2,width,length);
      }
      g.restore();
    }
  }
