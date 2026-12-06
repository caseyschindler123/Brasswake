  /* Painted vegetation uses its own stable presentation data; collision stays authoritative. */
  const LANDSCAPE_IMAGES=new Map();
  const LANDSCAPE_TRUNKS=new WeakMap(), LANDSCAPE_SILHOUETTES=new WeakMap();
  const landscapeReduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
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
  function landscapePiece(r,key) {
    if(r===6&&key.startsWith('tree-'))return catalogSceneryPiece(key);
    if(typeof LandscapeArt==='undefined')return null;
    const name=LandscapeArt.files[r-1],rc=LandscapeArt.at[r]&&LandscapeArt.at[r][key];
    if(!name||!rc)return null;if(!IMG[name])img(name);if(!have(name))return null;
    const id=r+'/'+key;if(LANDSCAPE_IMAGES.has(id))return LANDSCAPE_IMAGES.get(id);
    const c=cut(name,...rc),anchor=LandscapeArt.anchors&&LandscapeArt.anchors[r][key];
    const s={c,ax:anchor?anchor[0]/K:lw(c)/2,ay:anchor?anchor[1]/K:lh(c)-1};LANDSCAPE_IMAGES.set(id,s);return s;
  }
  function landscapeEntry(o,foot,actors,now) {
    const s=landscapePiece(o.r,o.key)||(o.fallbackKey&&o.fallbackKey!==o.key?landscapePiece(o.r,o.fallbackKey):null);
    if(!s)return null;
    const scale=o.scale||1,w=lw(s.c)*scale*(o.width||1),h=lh(s.c)*scale;
    const originX=o.flip?w-s.ax*scale*(o.width||1):s.ax*scale*(o.width||1),originY=s.ay*scale;
    const x=o.x*T+8-originX,y=foot-originY;
    const al=actors.length&&o.key.startsWith('tree')?Landscape.alpha({x,y,w,h,foot},actors):1;
    const item=[foot,s.c,x,y,o.flip,scale,0,al,0,null,{...o,w,h,originX,originY}];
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
    const actors=[{x:P.fx*T+8,y:P.fy*T-3,foot:P.fy*T+15}];
    for(const e of map.ents)if(!e.hidden&&!e.dead&&e.fx!=null&&Math.hypot(e.fx-P.fx,e.fy-P.fy)<7&&['mon','npc','adventurer','folk','rival','guard','boss','banker','guide','shopkeep','healer','stallkeep','specialist','home','poi','stairs','page','camp','cache','chest','node','ferry','landmark','cartographer'].includes(e.kind))
      actors.push({x:e.fx*T+8,y:e.fy*T-3,foot:e.fy*T+15});
    for(const b of map.blds||[])if(b.plan)for(const d of b.plan.doors){
      const x=b.x+d.x,y=b.y+d.y;if(Math.hypot(x-P.fx,y-P.fy)<7)actors.push({x:x*T+8,y:y*T-6,foot:y*T+15});
    }
    return actors;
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
      const i=y*map.w+x,o=map.landscape.trees.get(i);if(!o||map.o[i]<1||map.o[i]>3)continue;
      const s=landscapePiece(o.r,'detail4');if(!s)continue;
      const w=lw(s.c)*(.8+o.stage*.13),h=lh(s.c)*1.4;
      g.save();g.globalAlpha=.55;g.drawImage(s.c,x*T+8-w/2-ox0,y*T+17-h/2-oy0,w,h);g.restore();
    }
    for(const o of Landscape.visible(map.landscape,x0-2,y0-2,x1+2,y1+2)){
      if(!o.ground||map.solid[o.anchor]||map.keep[o.anchor]||map.o[o.anchor]||map.estates?.building.has(o.anchor))continue;
      const s=landscapePiece(o.r,o.key);if(!s)continue;const w=lw(s.c)*o.scale,h=lh(s.c)*o.scale;
      const x=o.x*T+8-w/2-ox0,y=o.y*T+15-h-oy0;
      g.save();g.globalAlpha=o.slot===4?.7:.87;
      if(o.flip){g.translate(x+w,y);g.scale(-1,1);g.drawImage(s.c,0,0,w,h);}else g.drawImage(s.c,x,y,w,h);g.restore();
    }
  }
  function canopyOverHero(im,x,y,plant,flip,shear,focus){
    const {w,h}=plant,margin=Math.abs(shear)*h;
    if(focus.x+4<x-margin||focus.x-4>x+w+margin||focus.y+9<y||focus.y-9>y+h)return false;
    let solid=LANDSCAPE_SILHOUETTES.get(im);
    if(!solid){
      const alpha=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
      solid=new Uint8Array(Math.ceil(im.width*im.height/8));
      for(let i=0;i<alpha.length/4;i++)if(alpha[i*4+3]>100)solid[i>>3]|=1<<(i&7);
      LANDSCAPE_SILHOUETTES.set(im,solid);
    }
    for(let dy=-9;dy<=9;dy+=3)for(let dx=-3;dx<=3;dx+=2){
      const v=focus.y+dy-y,u=focus.x+dx-x-shear*(v-plant.originY);
      if(u<0||u>=w||v<0||v>=h)continue;
      const col=Math.min(im.width-1,Math.floor((flip?1-u/w:u/w)*im.width)),row=Math.floor(v/h*im.height);
      const i=row*im.width+col;if(solid[i>>3]&(1<<(i&7)))return true;
    }
    return false;
  }
  function landscapePaint(g,im,x,y,flip,al,plant,now,depth,householdCrossing=false,householdApproach=null) {
    const {w,h}=plant,shear=Landscape.wind(plant,now/1000,landscapeReduced&&landscapeReduced.matches);
    const base=tallyView?.focus;
    const actor=householdCrossing&&base?{...base,r:Math.max(base.r,35),transparency:Math.max(base.transparency,.96)}:base;
    const focus=[actor,householdApproach].find(f=>f&&depth>f.depth&&
      (householdCrossing||plant.key.startsWith('tree'))&&canopyOverHero(im,x,y,plant,flip,shear,f));
    if(focus){
      const draw=q=>landscapeBrush(q,im,x,y,flip,1,plant,shear);
      const margin=Math.abs(shear)*h+1;
      TallyportArchitecture.reveal(g,draw,focus,[x-margin,y-1,x+w+margin,y+h+1]);
    }else landscapeBrush(g,im,x,y,flip,al,plant,shear);
  }
  function landscapeBrush(g,im,x,y,flip,al,plant,shear){
    const {w,h}=plant;
    g.save();g.globalAlpha=al==null?1:al;g.translate(x,y);
    g.transform(1,0,shear,1,-shear*plant.originY,0);
    if(flip){g.translate(w,0);g.scale(-1,1);}
    g.drawImage(im,0,0,w,h);
    if(al<1){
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
  function landscapeBird(list,o,foot,now) {
    if(!o.bird||landscapeReduced&&landscapeReduced.matches)return;
    const t=(now/1000+o.phase*9)%33;if(t>14)return;
    const im=artFx2(3,t<10?2:Math.floor(now/115)%4);if(!im)return;
    const s=landscapePiece(o.r,o.key);if(!s)return;
    const flight=Math.max(0,t-10),direction=o.flip?-1:1;
    const width=o.width||1,root=o.flip?lw(s.c)-s.ax:s.ax;
    const x=o.x*T+8+((o.flip?.45:.55)*lw(s.c)-root)*o.scale*width+direction*flight*19;
    const y=foot-s.ay*o.scale+lh(s.c)*o.scale*.23-flight*7;
    list.push(landscapeRoot([foot+.1,im,x-3,y-3,direction<0,.17,0,t>13?14-t:1],o.x,o.y,foot));
  }
