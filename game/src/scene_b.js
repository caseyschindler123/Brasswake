
  /* ===== mainland and island regions, ground painted in chunks as you walk ===== */
  const [WW, WH] = Geography.size, CS = 8, TOWN = Geography.towns;
  let visualNorth=null;
  const climateSample={};
  let world = null, curReg = 1, curB = 1, curT = null, tcheck = 0, inset = 0, locked = false, ambNow = 0, anims = [], floats = [], slashes = [], shots = [], bars = [];
  let viewportInsets={top:0,right:0,bottom:0,left:0},viewportFocus=null, lessonFrame=null;
  let miniCanvas, miniContext, locationLabel, locationName, pursuitBadge, locationLeft=84;
  const miniMarkerColors={mon:'#e06a50',guard:'#e06a50',boss:'#ff5a3a',stairs:'#a98be6',chest:'#a98be6',corpse:'#f3c95a',camp:'#ff9a4a',architect:'#e8d79a'};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  Object.assign(ART, { s1: ['wolf', '#8a5a3a'], s2: ['bird', '#b0703a'], s3: ['wolf', '#e0a0a0'], s5: ['wolf', '#2a2a2a'], s6: ['bird', '#f0f0f0'], s7: ['bird', '#1a1a1a'], s8: ['wolf', '#8a8a8a'], a1: ['rat', '#9a7a5a'], a2: ['wolf', '#b08a5a'], a3: ['wolf', '#4a3a32'], a4: ['wolf', '#c9703a'], a5: ['bird', '#8a5a3a'], a6: ['wolf', '#d8d4c8'], a7: ['wolf', '#e6e0d0'], a8: ['rat', '#f0f0f0'] });
  // new kinds of thing fall back to the nearest older picture until their own art is packed
  const XP = { pi_cabbage: 'flowers', pi_wheat: 'flowers', pi_hay: 'crate', pi_trough: 'crate', pi_fence: 'crate', pi_nets: 'board', pi_fishbarrel: 'crate', pi_traps: 'crate', pi_hides: 'board', pi_woodpile: 'crate', pi_beehives: 'crate', pi_cart: 'crate', pi_cairn: 'rock1', pi_well: 'well', pi_stones: 'pillar', pi_statue: 'pillar', pi_graves: 'bones', pi_camp: 'crate', pi_wagon: 'crate', pi_dig: 'bones', pi_hollow: 'rock0', pi_sign: 'sign', pi_palisade: 'crate', pi_lookout: 'pillar', pi_rack: 'board', pi_cage: 'crate', pi_bones: 'bones', pi_eggs: 'rock1', pi_hoard: 'crate', pi_webs: 'bones', pi_cocoon: 'rock1', pi_cauldron: 'well', pi_gianthut: 'crate', pi_ice: 'rock0', pi_altar: 'pillar', pi_wallbroken: 'rock0', pi_fire: 'fire', pi_hull: 'board', pi_tpad: 'pillar', pi_pedestal: 'pillar', pi_pedestal0: 'pillar', pi_banner: 'sign', pi_lbanner: 'sign', pi_crates: 'crate', pi_rowboat: 'board', pi_tent: 'crate', pi_ltent: 'crate', pi_chest: 'crate', pi_bed: 'board', pi_trophy: 'pillar' };
  // Props track shared artwork and their own regional pack.
  const SC = {};
  /* ---------- the paper doll: recoloured outfits, head layers, and equipment ---------- */
  // D8 order is S, SW, W, NW, N, NE, E, SE. Only head/legacy sheets use mirrored five-view sources.
  const DSRC = [[0, 0], [1, 1], [2, 1], [3, 1], [4, 0], [3, 0], [2, 0], [1, 0]];
  // Visible character slots share a bounded set of fitted sprite descriptors.
  const fittedSprites = new Map();
  const PAINTED_ASSETS = new Map(), PAINTED_ASSET_LIMIT = 48 * 1024 * 1024;
  const PAINTED_LOADING = new Set();
  let paintedAssetBytes = 0;
  function paintedAsset(file) {
    // Character frames request their own sources and only cache complete frames.
    // Atlas loading and eviction do not invalidate the static town rasters.
    const entry = img(file, false, false);
    if (!entry.ok && !PAINTED_LOADING.has(file)) {
      PAINTED_LOADING.add(file);
      entry.p.then(ok => {
        PAINTED_LOADING.delete(file);
        if (ok) paintedAsset(file);
      });
    }
    if (entry.ok) {
      const size = PAINTED_ASSETS.get(file) ?? entry.im.width * entry.im.height * 4;
      if (PAINTED_ASSETS.has(file)) PAINTED_ASSETS.delete(file);
      else paintedAssetBytes += size;
      PAINTED_ASSETS.set(file, size);
      while (paintedAssetBytes > PAINTED_ASSET_LIMIT && PAINTED_ASSETS.size > 1) {
        const [old, bytes] = PAINTED_ASSETS.entries().next().value;
        PAINTED_ASSETS.delete(old);
        delete IMG[old];
        paintedAssetBytes -= bytes;
      }
    }
    return entry;
  }
  const paintedProfile=a=>a?Math.floor((a.combo-1)/5)*3+(Number.isInteger(a.build)&&a.build>=0&&a.build<3?a.build:0):undefined;
  function paintedBody(a){const index=CharacterProfiles.index(a),base=AD.painted?.combos[index],profile=base?.sex*3+base?.build;return AD.painted?.slots?.[profile]?.armor?.[a.armorGear]||base;}
  function fittedBodyLook(appearance){
    if (!PaintedIdentity.file(appearance)) return appearance;
    return {...appearance,hairstyle:appearance.combo>5?'ponytail':'short'};
  }
  function actorSourceFiles(a){
    if(!AD?.painted||!a)return [];
    const states=['idle','walk','run'],body=paintedBody(a);
    const files=AD.twoBodyMovement?PaintedTwoBody.sourceFiles(AD.twoBodyMovement,fittedBodyLook(a),states):states.map(state=>body?.states[state]?.file);
    if(a.wpn>=0){
      const row={swing:10,thrust:13,cast:16}[a.style] || 10;
      const state=PaintedCharacterView.state(a,row);
      for(let direction=0;direction<8;direction++){
        const proof=illustratedHumanPose(a,state,direction,0);
        if(proof)files.push(proof.file);
      }
    }
    const identity = PaintedIdentity.file(a);
    if (identity) files.push(identity);
    else if (AD.fittedHair?.entries[a.hairstyle]) files.push(AD.fittedHair.file);
    for(const slot of PaintedCharacterView.slotSources(a)){
      if(PaintedCape.isFitted(slot))files.push(PaintedCape.textureFile(a.gear?.cloak));
      else if(AD.twoBodyMovement&&metalSlot(a,slot)){
        const armored={...fittedBodyLook(a),combo:a.combo>5?10:5,armorGear:null};
        files.push(...PaintedTwoBody.sourceFiles(AD.twoBodyMovement,armored,states));
      }else for(const state of states)files.push(paintedSlotBank(slot).states[state]?.file);
    }
    return files;
  }
  function prepareFishingAppearance(appearance){
    if(!appearance||!AD)return;
    for(let d=0;d<8;d++)CharacterField.cast(appearance,d,{phase:'rodReady'});
  }

  function warmScene(appearance,progress){
    if(!AD||!map||!P)return Promise.resolve();
    size();
    const scene=map,player=P;
    const files=[...packs(curReg),scene.paint];
    const rod=host.fishingRodArt?.();
    if(rod?.file)files.push(rod.file);
    const tasks=[];
    // The ship does not draw the surface. Landing runs its own guarded entry.
    if(!scene.ship)tasks.push(['Regional artwork',requireRegionArt]);
    const request=(a,e)=>tasks.push(['Character drawing',()=>CharacterField.warm(a,e).then(results=>results.every(Boolean))]);
    if(appearance)request(appearance);
    const lab=typeof fieldLab==='undefined'?null:fieldLab;
    if(!lab?.hideNpcs)for(const e of map.ents)if(!e.hidden&&e.npcLook&&Math.abs(e.fx-P.fx)<vw/(2*T)+5&&Math.abs(e.fy-P.fy)<vh/(2*T)+5){
      if(lab)lab.npcWarms++;
      request(e.npcLook,e.pokerActor||e);
    }
    return preloadFiles(files,tasks,progress).then(()=>{
      if(map!==scene||P!==player)return;
      player.spr=heroArt();
      scene.pending=false;
    });
  }
  let paintedGearLoading=false;
  function paintedGearReady(){if(!PaintedGear.ready()&&!paintedGearLoading){paintedGearLoading=true;PaintedGear.preload().then(ok=>{paintedGearLoading=false;if(ok)artVer++;});}return PaintedGear.ready();}
  function dollReady(a) {
    return Boolean(AD?.painted && a && PaintedTwoBody.supports(a));
  }
  const EQUIPMENT_IMAGES=new Map();
  function equipmentImage(material){
    const source=IMG['hb/wx.webp'].im;if(!material)return source;
    const key=material.id+':'+artVer;let canvas=EQUIPMENT_IMAGES.get(key);
    if(canvas)return canvas;
    canvas=EquipmentView.tintCanvas(source,material.palette,material.family,{protectSkin:material.family==='metal'});canvas.bwEquipment=true;
    EQUIPMENT_IMAGES.set(key,canvas);if(EQUIPMENT_IMAGES.size>3)EQUIPMENT_IMAGES.delete(EQUIPMENT_IMAGES.keys().next().value);return canvas;
  }
  const EQUIPMENT_ICONS=new Map();
  function equipmentIcon(item){
    if(typeof CharacterPortrait!=='undefined')return CharacterPortrait.equipmentIcon(item);
    const material=EquipmentRules.materialOf(item);if(!material)return null;
    const key=[item.ic,item.v,material.id,artVer].join(':');if(EQUIPMENT_ICONS.has(key))return EQUIPMENT_ICONS.get(key);
    if(item.slot==='weapon'&&item.v!=null&&AD.body.wx[item.v]&&have('hb/wx.webp')){const W=AD.body.wx[item.v],c=mk(64,64),g=c.getContext('2d'),scale=54/Math.max(W[2],W[3]);g.drawImage(equipmentImage(material),W[0],W[1],W[2],W[3],32-W[2]*scale/2,32-W[3]*scale/2,W[2]*scale,W[3]*scale);const url=c.toDataURL();EQUIPMENT_ICONS.set(key,url);if(EQUIPMENT_ICONS.size>128)EQUIPMENT_ICONS.delete(EQUIPMENT_ICONS.keys().next().value);return url;}
    const separate=/^(dz|hq)\d/.test(item.ic||''),file=separate?'i/'+item.ic+'.webp':'icons.webp',entry=img(file);if(!entry.ok)return null;
    const size=entry.im.width/16,at=AD.icons.at[item.ic],options=separate?{}:at?{area:[at[0]*size,at[1]*size,size,size]}:null;if(!options)return null;
    const url=EquipmentView.tintCanvas(entry.im,material.palette,material.family,{...options,protectSkin:false}).toDataURL();EQUIPMENT_ICONS.set(key,url);if(EQUIPMENT_ICONS.size>128)EQUIPMENT_ICONS.delete(EQUIPMENT_ICONS.keys().next().value);return url;
  }
  const PAINTED_PIXELS=new Map(),PAINTED_PIXEL_LIMIT=32;
  function paintedPixels(file,frame){
    const key=[file,...frame.r,...frame.m].join("|");
    if(PAINTED_PIXELS.has(key)){
      const cached=PAINTED_PIXELS.get(key);
      PAINTED_PIXELS.delete(key);PAINTED_PIXELS.set(key,cached);
      return cached;
    }
    const c=mk(frame.r[2],frame.r[3]),g=c.getContext('2d',{willReadFrequently:true});
    g.drawImage(IMG[file].im,...frame.r,0,0,c.width,c.height);
    const color=g.getImageData(0,0,c.width,c.height).data;
    g.clearRect(0,0,c.width,c.height);
    g.drawImage(IMG[file].im,...frame.m,0,0,c.width,c.height);
    const mask=g.getImageData(0,0,c.width,c.height).data;
    c.width=c.height=0;
    const packed=AD.bodyMaterials?.[file]?.[frame.r[0]+","+frame.r[1]];
    const materials=frame.illustratedAction
      ? PaintedCharacterView.actionMaterialOwners(mask)
      : PaintedCharacterView.decodeMaterials(packed,color.length/4);
    const pixels={color,mask,materials};
    PAINTED_PIXELS.set(key,pixels);
    if(PAINTED_PIXELS.size>PAINTED_PIXEL_LIMIT)PAINTED_PIXELS.delete(PAINTED_PIXELS.keys().next().value);
    return pixels;
  }
  function paintedSlotBank(slot){return slot.bank||AD.painted.combos[slot.index];}
  const CAPE_TEXTURES=new Map();
  function fittedCapeTexture(a,mantle=false) {
    const material=a.cloakMaterial;
    const cloak=a.gear?.cloak,file=PaintedCape.textureFile(cloak);
    const key=JSON.stringify([cloak,a.cloth,material?.palette,mantle]);
    if(CAPE_TEXTURES.has(key))return CAPE_TEXTURES.get(key);
    const look={...a,cloth:material?.palette||file!==PaintedCape.file?null:a.cloth,armorMaterial:material};
    const source=mantle?PaintedCape.mantleFrame(cloak):PaintedCape.textureFrame(cloak);
    const image=paintedLayer(file,source,look,10);
    if(CAPE_TEXTURES.size>=12)CAPE_TEXTURES.delete(CAPE_TEXTURES.keys().next().value);
    CAPE_TEXTURES.set(key,image);
    return image;
  }
  function paintedLayerLook(a,layer){return layer.material?{...a,armorMaterial:layer.material,metal:null}:a;}
  function fittedHairAsset(a) {
    return AD.fittedHair?.entries[a.hairstyle] ? paintedAsset(AD.fittedHair.file) : null;
  }
  function paintFittedStrands(data, mask, a, face, paper, keepTail) {
    const bank = AD.fittedHair?.entries[a.hairstyle];
    if (!face || !bank) return;
    const direction = face.direction;
    const heading = paper ? 'paper' : ['S','SE','E','NE','N','NE','E','SE'][direction];
    const fit = bank[heading];
    const source = fittedHairAsset(a);
    if (!fit || !source?.ok) return;
    const canvas = mk(data.width, data.height);
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(face.x, face.y);
    ctx.rotate(face.angle || 0);
    if (!paper && direction >= 1 && direction <= 3) ctx.scale(-1, 1);
    const width = face.width;
    ctx.drawImage(source.im, ...fit.rect, fit.offset[0]*width, fit.offset[1]*width, fit.span*width, fit.height*width);
    const strands=ctx.getImageData(0,0,canvas.width,canvas.height);
    if (keepTail && a.hairstyle === 'braid') {
      const tail=ctx.createImageData(canvas.width,canvas.height);
      PaintedCharacterView.replaceHair(data.data,strands.data,mask,a,face,tail.data);
      ctx.putImageData(tail,0,0);
      return canvas;
    }
    PaintedCharacterView.replaceHair(data.data,strands.data,mask,a,face);
    canvas.width=canvas.height=0;
  }
  function paintedLayer(file,frame,a,only,face,paper=false,keepTail=false,identity=null){
    const raw=paintedPixels(file,frame),c=mk(frame.r[2],frame.r[3]),g=c.getContext('2d'),data=g.createImageData(c.width,c.height);
    data.data.set(raw.color);
    PaintedCharacterView.tintPixels(data.data,raw.mask,a,!identity,face,only==null?raw.materials:null);
    let shoulders;
    if (only == null && face && identity) {
      shoulders=PaintedIdentity.shoulderMask(frame.shoulders?.[0],c.width,c.height);
      const removable=PaintedIdentity.shoulderMask(frame.shoulders?.[1],c.width,c.height);
      PaintedIdentity.clearBakedHead(data.data,raw.mask,face,identity,raw.materials,shoulders,removable);
      if(frame.illustratedAction)clearActionCrownFlecks(data,face);
    } else if (only == null) {
      const tail=paintFittedStrands(data,raw.mask,a,face,paper,keepTail);
      if(tail)c.fittedTail=tail;
      PaintedCharacterView.compressHair(data.data,raw.mask,face,PaintedGear.crownFit(a));
    }
    if(only!=null)for(let i=0;i<data.data.length;i+=4)
      if(PaintedCharacterView.component(raw.mask,i)!==only)data.data[i+3]=0;
    g.putImageData(data,0,0);
    const result=frame.mirror?flipC(c):c;
    if(shoulders)result.shoulderMask=shoulders;
    if(frame.mirror)c.width=c.height=0;
    return result;
  }
  function clearActionCrownFlecks(image,face){
    const {width,height,data}=image;
    const left=Math.max(0,Math.floor(face.x-face.width));
    const right=Math.min(width,Math.ceil(face.x+face.width));
    const top=Math.max(0,Math.floor(face.y-face.width*.7));
    const bottom=Math.min(height,Math.ceil(face.y+face.width*.35));
    const checked=new Set();
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const start=y*width+x;
      if(!data[start*4+3]||checked.has(start))continue;
      const connected=[start];
      checked.add(start);
      let reachesBody=false;
      for(let index=0;index<connected.length;index++){
        const pixel=connected[index], px=pixel%width;
        for(const neighbor of [px>0?pixel-1:-1,px<width-1?pixel+1:-1,pixel-width,pixel+width]){
          if(neighbor>=0&&neighbor<width*height&&data[neighbor*4+3]&&!checked.has(neighbor)){
            if(Math.floor(neighbor/width)>=bottom){reachesBody=true;continue;}
            checked.add(neighbor);
            connected.push(neighbor);
          }
        }
      }
      if(!reachesBody&&connected.length<=8)for(const pixel of connected)data[pixel*4+3]=0;
    }
  }
  const shoulderPaths=new WeakMap();
  function shoulderClip(pose,frame,mask,canvas){
    if(!mask)return null;
    let paths=shoulderPaths.get(pose);
    if(!paths){paths=new Map();shoulderPaths.set(pose,paths);}
    const scale=frame.bodyScale||1;
    if(paths.has(scale))return paths.get(scale);
    const front=new Path2D(),[x,y]=pose.offset,[,,width,height]=pose.r;
    const [left,top,w,h]=pose.shoulders[0];
    const start=Math.max(0,Math.ceil(pose.head[0]+pose.head[2]*1.08-y));
    const end=Math.min(height,Math.ceil(start+pose.head[2]*.64));
    for(let row=top;row<top+h;row++){
      const mix=bodyWidthMix(row,start,end);
      const rowScale=1+(scale-1)*mix;
      const origin=x+(frame.head[1]-pose.head[1])*(1-mix)+(x-frame.origin[0])*(scale-1)*mix;
      for(let col=left;col<left+w;){
        if(!mask[row*width+col]){col++;continue;}
        const first=col++;
        while(col<left+w && mask[row*width+col])col++;
        front.rect(origin+(pose.mirror?width-col:first)*rowScale,y+row,(col-first)*rowScale,1);
      }
    }
    const other=new Path2D(front);other.rect(0,0,canvas.width,canvas.height);
    const result={front,other};paths.set(scale,result);return result;
  }
  function bodyWidthMix(row,start,end){
    if(row<start)return 0;
    if(row>=end)return 1;
    const fraction=(row-start)/Math.max(1,end-start);
    return fraction*fraction*(3-2*fraction);
  }
  // A standing coif or hood spreads over the collar. While running, the torso
  // can turn away from that skirt. Keep a pixel of cloth beyond its silhouette.
  const drapePaths=new WeakMap();
  function movingDrapeClip(pose,frame,raw,canvas){
    if(!pose.shoulders||!frame.identity)return null;
    const scale=frame.bodyScale||1, fit=frame.identity;
    const neck=Math.round(fit.top+(fit.source.neckTop-fit.source.crown[1])*fit.scale);
    let paths=drapePaths.get(pose);
    if(!paths){paths=new Map();drapePaths.set(pose,paths);}
    const key=scale+'|'+neck;
    if(paths.has(key))return paths.get(key);
    const [x,y]=pose.offset,[,,w,h]=pose.r,path=new Path2D();
    const start=Math.ceil(pose.head[0]+pose.head[2]*1.08-y);
    const end=Math.ceil(start+pose.head[2]*.64);
    path.rect(0,0,canvas.width,neck);
    for(let row=Math.max(0,neck-y);row<h;row++){
      const mix=bodyWidthMix(row,start,end),sx=1+(scale-1)*mix;
      const origin=x+(frame.head[1]-pose.head[1])*(1-mix)+(x-frame.origin[0])*(scale-1)*mix;
      const visible=col=>raw[4*(row*w+col)+3]>40||
        (row>0&&raw[4*((row-1)*w+col)+3]>40)||(row+1<h&&raw[4*((row+1)*w+col)+3]>40);
      for(let col=0;col<w;){
        if(!visible(col)){col++;continue;}
        const first=col++;while(col<w&&visible(col))col++;
        path.rect(origin+(pose.mirror?w-col:first)*sx-1,row+y,(col-first)*sx+2,1);
      }
    }
    paths.set(key,path);return path;
  }
  function drawFittedBody(g,frame,paint){
    g.save();
    if(frame.bodyScale){
      g.translate(frame.bodyRoot,0);g.scale(frame.bodyScale,1);g.translate(-frame.bodyRoot,0);
    }
    paint();
    g.restore();
  }
  function drawIntegratedFigure(g,image,pose,fit,x,y){
    if(!fit.bodyScale){g.drawImage(image,x,y);return;}
    const start=Math.max(0,Math.ceil(pose.head[0]+pose.head[2]*1.08-y));
    const end=Math.min(image.height,Math.ceil(start+pose.head[2]*.64));
    const width=image.width,headShift=fit.head[1]-pose.head[1];
    const bodyX=fit.bodyRoot+(x-fit.bodyRoot)*fit.bodyScale;
    const headRows=Math.min(start,image.height);
    if(headRows)g.drawImage(image,0,0,width,headRows,x+headShift,y,width,headRows);
    for(let row=start;row<end;row++){
      const fraction=(row-start)/Math.max(1,end-start);
      const t=fraction*fraction*(3-2*fraction);
      const left=x+headShift+(bodyX-x-headShift)*t;
      g.drawImage(image,0,row,width,1,left,y+row,width*(1+(fit.bodyScale-1)*t),1);
    }
    if(end<image.height)g.drawImage(image,0,end,width,image.height-end,bodyX,y+end,width*fit.bodyScale,image.height-end);
  }
  function paintedSlot(g,image,source,body,id,offset,canvasOrigin=[0,0]) {
    if(!body.fittedBody||!source.sockets){g.drawImage(image,...offset);return;}
    if(id===10){
      const old=source.sockets.collar.p,fit=body.sockets.collar.p;
      g.drawImage(image,offset[0]+fit[0]-old[0],offset[1]+fit[1]-old[1]);return;
    }
    const attachment=id===8?'Palm':'Foot';
    const left='left'+attachment,right='right'+attachment;
    const l=source.sockets[left]?.p,r=source.sockets[right]?.p;
    const fittedLeft=body.sockets[left]?.p,fittedRight=body.sockets[right]?.p;
    if(!l||!r||!fittedLeft||!fittedRight)return;
    const [mx,my]=[(l[0]+r[0])/2,(l[1]+r[1])/2];
    const distance=Math.hypot(l[0]-r[0],l[1]-r[1]);
    if(distance<.5){
      g.drawImage(image,offset[0]+fittedRight[0]-r[0],offset[1]+fittedRight[1]-r[1]);return;
    }
    for(const [[x,y],fit] of [[l,fittedLeft],[r,fittedRight]]){
      const dx=fit[0]-x,dy=fit[1]-y,nx=(x-mx)/distance*2,ny=(y-my)/distance*2;
      const extent=640,tx=mx+dx-canvasOrigin[0],ty=my+dy-canvasOrigin[1];
      g.save();g.beginPath();
      g.moveTo(tx-ny*extent,ty+nx*extent);g.lineTo(tx+ny*extent,ty-nx*extent);
      g.lineTo(tx+(ny+nx)*extent,ty+(ny-nx)*extent);
      g.lineTo(tx+(nx-ny)*extent,ty+(ny+nx)*extent);
      g.closePath();g.clip();
      g.drawImage(image,offset[0]+dx,offset[1]+dy);g.restore();
    }
  }
  function fitPaintedSlot(bodyImage,body,slotImage,slot,id,offset){
    const g=bodyImage.getContext('2d');
    g.save();g.globalCompositeOperation='source-atop';
    const x=body.offset?.[0]||0,y=body.offset?.[1]||0;
    paintedSlot(g,slotImage,slot,body,id,[offset[0]-x,offset[1]-y],body.illustratedAction?[x,y]:undefined);
    g.restore();
  }
  function integratedFace(frame,direction){
    if(!frame.integratedHair)return null;
    const [top,cx,width]=frame.head,[x,y]=frame.offset||[0,0],[,,rowWidth]=frame.r;
    const localX=frame.mirror?rowWidth-(cx-x):cx-x;
    const point = socket => socket?.p && [frame.mirror ? rowWidth - (socket.p[0] - x) : socket.p[0] - x, socket.p[1] - y];
    const sockets = frame.sockets;
    const palms = [sockets?.leftPalm, sockets?.rightPalm].filter(socket => socket?.p && socket.visible !== false).map(point);
    return {x:localX,y:top-y,width,direction:frame.mirror?(8-direction)%8:direction,rowWidth,angle:frame.angle,
      palms, collar:point(sockets?.collar), torso:point(sockets?.torso)};
  }
  function actionGarment(a,file,frame,figure,painted,finish){
    const [,,w,h]=frame.r,crop=mk(w,h),g=crop.getContext('2d'),image=g.createImageData(w,h);
    const {color,mask}=paintedPixels(file,frame),pixels=image.data;
    const [dx,dy]=frame.offset,[x,y]=figure.offset,[,,aw,ah]=figure.r;
    for(let i=0,p=0;i<pixels.length;i+=4,p++){
      const kind=Math.round(mask[i]/24);
      if(!color[i+3]||!kind||kind===4||kind===10)continue;
      const fx=dx+p%w-x,fy=dy+Math.floor(p/w)-y;
      const j=(fy*aw+fx)*4;
      const overlaps=fx>=0&&fx<aw&&fy>=0&&fy<ah&&painted.color[j+3]>96;
      if(overlaps&&painted.mask[j]===240)continue;
      const sameMaterial=overlaps && Math.round(painted.mask[j]/24)===kind;
      const texture=(a.enemyFinish ? (sameMaterial?.54:0) : (overlaps?.70:0));
      for(let c=0;c<3;c++)pixels[i+c]=color[i+c]*(1-texture)+(texture?painted.color[j+c]*texture:0);
      pixels[i+3]=color[i+3];
    }
    PaintedCharacterView.paintAction(pixels,mask,finish,a.enemyFinish);
    PaintedCharacterView.tintPixels(pixels,mask,{...a, skinTone:'standard'});
    g.putImageData(image,0,0);
    return crop;
  }
  const fittedExtremities='painted-two-body/fitted-extremities.webp';
  const metalSlot=(a,slot)=>slot.id===8?['hands-gilded','hands-plated','dojo-5'].includes(a.gear?.hands):
    slot.id===9&&['feet-gilded','feet-steel'].includes(a.gear?.feet);
  function registeredSlot(a,slot) {
    return AD.wornFits?.[[PaintedTwoBody.outfit(a),a.combo>5?1:0,slot.slot].join('-')];
  }
  function drawRegisteredPaper(g,a,layer) {
    const part=registeredSlot(a,layer), image=layer.entry.im;
    const [,,w,h]=part.q, surface=mk(w,h), q=surface.getContext('2d');
    q.drawImage(image,...part.q,0,0,w,h);
    const key=a.gear?.[layer.slot];
    const material=layer.material||(key?.includes('gilded')?EquipmentRules.MATERIALS.gilded:null);
    if(material?.palette){
      const color=q.getImageData(0,0,w,h),mask=q.createImageData(w,h);
      for(let i=0;i<mask.data.length;i+=4){
        if(!color.data[i+3]||color.data[i]-color.data[i+2]>48)continue;
        mask.data[i]=72;mask.data[i+2]=layer.id*24;mask.data[i+3]=255;
      }
      const source=color.data.slice();
      PaintedCharacterView.tintPixels(color.data,mask.data,{combo:5,armorMaterial:material});
      for(let i=0;i<color.data.length;i+=4)for(let c=0;c<3;c++)color.data[i+c]=source[i+c]*.56+color.data[i+c]*.44;
      q.putImageData(color,0,0);
    }
    if(layer.id===8){
      g.save();g.globalCompositeOperation='destination-out';
      g.drawImage(image,part.q[0],part.q[1]+image.height/2,w,h,...part.p,w,h);
      g.restore();
    }
    g.drawImage(surface,...part.p);
    surface.width=surface.height=0;
  }
  function fitMovingMetal(bodyImage,body,raw,source,a,layer) {
    const id=layer.id,mask=raw.mask,from=paintedPixels(layer.file,source);
    const hands=id===8, equip=a.gear[layer.slot], gilded=equip.includes('gilded');
    const palette=layer.material?.palette||EquipmentRules.MATERIALS[gilded?'gilded':'steel'].palette;
    const stops=[palette.shadow,palette.mid,palette.light].map(value=>[1,3,5].map(i=>parseInt(value.slice(i,i+2),16)));
    const point=hands?'Palm':'Foot';
    const anchors=['right','left'].map(side=>body.sockets[side+point]).filter(socket=>socket?.p&&(!hands||socket.visible!==false)).map(socket=>socket.p);
    const [bx,by]=body.offset,[sx,sy]=source.offset,weight=gilded?.73:.46;
    const w=bodyImage.width,sw=source.r[2],sh=source.r[3],ctx=bodyImage.getContext('2d');
    const picture=ctx.getImageData(0,0,w,bodyImage.height),paint=picture.data;
    const sampleRange=hands?body.head[2]*.60:body.head[2]*1.28;
    for(let y=0;y<bodyImage.height;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4,j=(y*w+(body.mirror?w-1-x:x))*4;
      if(paint[i+3]<12)continue;
      const part=PaintedCharacterView.component(mask,j),material=Math.round(mask[j]/24);
      const X=x+bx+.5,Y=y+by+.5;
      const close=anchors.some(p=>{
        const dx=X-p[0],dy=Y-p[1]+(hands?0:sampleRange*.21);
        return (dx/(hands?sampleRange:sampleRange*.80))**2+(dy/sampleRange)**2<1;
      });
      // These are projected owner/coverage pixels on the actual painted pose.
      // Include the lifted foot even when its toe sits above the old horizontal foot band.
      if(part!==id&&!(close&&(hands?material===4:(material===6||material===5))))continue;
      if(hands&&!close)continue;
      let lx=Math.floor(X-sx),ly=Math.floor(Y-sy);
      if(source.mirror)lx=sw-1-lx;
      const at=(ly*sw+lx)*4;
      const sourcePart=lx>=0&&lx<sw&&ly>=0&&ly<sh&&from.color[at+3]>=128&&PaintedCharacterView.component(from.mask,at)===id;
      const related=sourcePart?from.color:raw.color,ri=sourcePart?at:j;
      const luminance=related[ri]*.299+related[ri+1]*.587+related[ri+2]*.114;
      const t=Math.min(1,Math.max(0,(luminance-18)/178))*2,low=Math.min(1,Math.floor(t)),blend=t-low;
      for(let c=0;c<3;c++){
        const metal=stops[low][c]+(stops[low+1][c]-stops[low][c])*blend;
        const steel=sourcePart&&Math.round(from.mask[at]/24)===3?from.color[at+c]:luminance*.96+15;
        paint[i+c]=metal*weight+steel*(1-weight);
      }
    }
    ctx.putImageData(picture,0,0);
  }
  function illustratedHumanPose(appearance, state, direction, frame, drill) {
    const unarmed=state==='swing' && appearance.wpn<0 && !appearance.gear?.weapon;
    const action=drill || (unarmed?'unarmed':state);
    // The player's projectile releases when FX.swing starts. NPCs show the
    // earlier windup slots while the combat controller is preparing the shot.
    const releases=['bow','crossbow','cast'].includes(state);
    const sourceFrame = releases && appearance.key?.startsWith('hero:') && !appearance.actionWindup
      ? 6 + Math.min(5, frame) : frame;
    return PaintedTwoBody.illustratedAction(AD.illustratedHumanActions, appearance, action, direction, sourceFrame);
  }

  function paintedFrame(a,row,k,sr,fitIndex=0,drill=null){
    const H=AD.painted,art=AD.twoBodyMovement,state=PaintedCharacterView.state(a,row);
    const fishingPose=a.fishingPose&&state==='cast';
    const drawn=fishingPose ? drill&&PaintedTwoBody.illustratedAction(AD.illustratedHumanActions,a,drill,sr,k)
      : illustratedHumanPose(a,state,sr,k,drill);
    const bodyLook=fittedBodyLook(a),action=drawn||!fishingPose&&PaintedTwoBody.actionSource(art,bodyLook,state,sr,k);
    const body=paintedBody(action?{...a,build:0}:a),bank=body.states[state];
    const source=PaintedCharacterView.sourceDirection(sr,H),poses=bank.frames[source],legacy=poses[k%poses.length];
    let authored=drawn || (fishingPose?{...legacy,file:bank.file}:action?PaintedTwoBody.actionPose(action,legacy)
      :PaintedTwoBody.motion(art,bodyLook,state,sr,fitIndex,legacy));
    if(!authored)return null;
    if(fishingPose&&drawn){
      // Head identity follows the same outfit, hair bank and heading as idle.
      // The fitted cels supply arm and sleeve paint, not a separate face scale.
      const standing=paintedBody(a).states.idle.frames[source][0];
      const idle=PaintedTwoBody.motion(art,bodyLook,'idle',sr,0,standing);
      if(idle){
        const [top,center]=idle.head;
        authored={...authored,head:idle.head,headSeat:idle.headSeat,sockets:{...authored.sockets,
          head:{...authored.sockets.head,p:[center,top]},collar:idle.sockets.collar}};
      }
    }
    const file=authored.file,outfit=PaintedTwoBody.outfit(a),garment=action&&!drawn&&(outfit!=='tunic'||a.enemyFinish);
    const identityFile = PaintedIdentity.file(a);
    const identityImage = identityFile ? paintedAsset(identityFile) : null;
    const hair = identityImage ? null : fittedHairAsset(a);
    if (identityImage && !identityImage.ok || hair && !hair.ok) return null;
    if(!paintedAsset(file).ok||garment&&!paintedAsset(bank.file).ok){
      if(state==='idle')return null;
      const waiting=paintedFrame(a,-1,0,sr);
      if(waiting)waiting.pendingParts=true;
      return waiting;
    }
    const layers=PaintedCharacterView.slotSources(a).map(slot=>{
      if(PaintedCape.isFitted(slot))return {...slot,fullCape:true,ready:paintedAsset(PaintedCape.textureFile(a.gear?.cloak)).ok};
      if(metalSlot(a,slot)&&!action){
        const armored={...bodyLook,combo:(a.combo>5?10:5),armorGear:null};
        const plate=PaintedTwoBody.motion(art,armored,state,sr,fitIndex,legacy);
        if(plate)return {...slot,fittedMetal:true,file:plate.file,frame:plate,ready:paintedAsset(plate.file).ok};
      }
      const b=paintedSlotBank(slot).states[state];
      return {...slot,file:b.file,frame:b.frames[source][k%b.frames[source].length],ready:paintedAsset(b.file).ok};
    });
    const readyLayers=layers.filter(l=>l.ready);
    const pose=authored,frame={...PaintedTwoBody.widen(pose,a.build,art.origin[0])};
    if(a.enemyFinish&&!drawn)frame.sockets=PaintedCharacterView.enemyHands(frame,state);
    const headFit=frame.headSeat?{...frame,head:[frame.head[0]+frame.headSeat,...frame.head.slice(1)]}:frame;
    // Front-quarter portraits apply their standing crown-to-collar correction
    // during fishing too. This state belongs only to the face fit.
    const identity=PaintedIdentity.fit(a,fishingPose&&drawn?{...headFit,gaitState:'idle'}:headFit,sr,false,identityImage?.im);
    if(identity) frame.identity=identity;
    frame.carryPose=CharacterPoses.carryPose(a,false,sr,state);
    const finish=ArtActionFinishes[outfit],rear=[3,4,5].includes(sr);
    const keepTail=rear&&(garment||readyLayers.some(layer=>layer.id===10));
    const raw=paintedPixels(file,pose),bodyImage=paintedLayer(file,pose,a,null,integratedFace(pose,sr),false,keepTail,identity);
    const actionClothes=garment?actionGarment(a,bank.file,legacy,pose,raw,finish):null;
    const c=mk(H.width,H.height),g=c.getContext('2d',{willReadFrequently:true}),gearOptions={direction:sr,state,phase:k/Math.max(1,poses.length-1)};
    PaintedGear.drawWorld(g,a,frame,{...gearOptions,layer:'back'});
    for(const layer of readyLayers.filter(l=>l.id!==10)){
      if(layer.fittedMetal){fitMovingMetal(bodyImage,pose,raw,layer.frame,a,layer);continue;}
      const image=paintedLayer(layer.file,layer.frame,paintedLayerLook(a,layer),layer.id);
      fitPaintedSlot(bodyImage,pose,image,layer.frame,layer.id,layer.frame.offset);image.width=image.height=0;
    }
    const drawLayer=layer=>{
      if(layer.fullCape){PaintedCape.draw(g,fittedCapeTexture(a),pose,sr,state,gearOptions.phase,false,a.gear?.cloak);return;}
      const image=paintedLayer(layer.file,layer.frame,paintedLayerLook(a,layer),layer.id);
      paintedSlot(g,image,layer.frame,pose,layer.id,layer.frame.offset);image.width=image.height=0;
    };
    const drawBody=()=>{
      drawIntegratedFigure(g,bodyImage,pose,frame,...pose.offset);
      if(actionClothes)drawIntegratedFigure(g,actionClothes,pose,frame,...legacy.offset);
    };
    const drawCloak=()=>drawFittedBody(g,frame,()=>readyLayers.filter(l=>l.id===10).forEach(drawLayer));
    const solidCape=readyLayers.some(layer=>layer.fullCape);
    if(!rear&&!solidCape)drawCloak();
    if(identity) PaintedIdentity.drawFace(g,identity,a,gearOptions.phase,true);
    const overlap=shoulderClip(pose,frame,bodyImage.shoulderMask,c);
    if(overlap){
      g.save();g.clip(overlap.front);
      PaintedIdentity.drawFace(g,identity,a,gearOptions.phase);
      g.restore();
    }
    drawBody();
    if(frame.carryPose?.image)CharacterPoses.drawCarry(g,frame.carryPose,frame);
    if(solidCape&&!rear)drawFittedBody(g,frame,()=>PaintedCape.drawMantle(g,fittedCapeTexture(a,true),pose,sr,false));
    if(rear)drawCloak();
    const tail=bodyImage.fittedTail;
    if(tail){
      drawIntegratedFigure(g,tail,pose,frame,...pose.offset);
      tail.width=tail.height=0;
    }
    if(identity){
      g.save();if(overlap)g.clip(overlap.other,'evenodd');
      PaintedIdentity.drawFace(g,identity,a,gearOptions.phase);g.restore();
    }
    const draped=a.gear?.head==='head-1'||a.gear?.head==='head-3';
    PaintedGear.drawWorld(g,a,frame,{...gearOptions,layer:'front',shoulderClip:overlap?.other,
      drapeClip:draped?movingDrapeClip(pose,frame,raw.color,c):null});
    // Finger paint partly covers the handle; a shield keeps its solid front.
    const gripping=new Set();
    if(a.wpn>=0){
      gripping.add(a.wpn===25||a.wpn===26?frame.archeryGrip||'leftPalm':'rightPalm');
      if(drawn&&['crossbow','swingtwo','thrusttwo','book'].includes(state))gripping.add('leftPalm');
    }
    if(!frame.carryPose?.image&&['off-orb','off-book'].includes(a.gear?.shield))gripping.add('leftPalm');
    for(const side of gripping){
      const socket=frame.sockets?.[side];
      if(!socket||socket.visible===false)continue;
      g.save();
      g.beginPath();
      g.arc(...socket.p,2.1,0,Math.PI*2);
      g.clip();
      drawBody();
      g.restore();
    }
    if(!rear&&solidCape){
      g.save();g.globalCompositeOperation='destination-over';drawCloak();g.restore();
    }
    const bounds=actorBounds(c),left=Math.max(0,bounds.left-1),top=Math.max(0,bounds.top-1),out=mk(bounds.right-left+2,bounds.bottom-top+2);out.getContext('2d').drawImage(c,-left,-top);out.hr=out.human=1;
    // This is an integer-aligned crop of the finished painting. Preserve its measured
    // silhouette for drawing and hit testing without reading back the cropped canvas.
    if(bounds.right>=bounds.left&&bounds.bottom>=bounds.top)ACTOR_BOUNDS.set(out,{
      left:bounds.left-left,right:bounds.right-left,top:bounds.top-top,bottom:bounds.bottom-top
    });
    const origin=frame.origin||H.origin;out.originX=origin[0]-left;out.originY=origin[1]-top;out.anchor=[frame.head[0]-top,frame.head[1]-left,frame.head[2]];out.gait=state;out.gaitFrame=k;out.paintedTwoBody=true;out.integratedHair=pose.integratedHair;out.supports=(frame.supports||[]).map(([x,y])=>[x-left,y-top]);out.flight=frame.flight;out.feet=(frame.feet||[]).map(([x,y,floor,height])=>[x-left,y-top,floor-top,height]);
    if(a.fx){const [,,w,h]=frame.r,m=mk(w,h),mg=m.getContext('2d'),md=mg.createImageData(w,h);for(let i=0;i<raw.mask.length;i+=4)if(raw.materials?.[i/4] ? raw.materials[i/4]===1 : Math.round(raw.mask[i]/24)===1){const v=Math.round((raw.color[i]+raw.color[i+1]+raw.color[i+2])/3);md.data[i]=md.data[i+1]=md.data[i+2]=v;md.data[i+3]=raw.color[i+3];}mg.putImageData(md,0,0);out.mask=mk(out.width,out.height);const effect=out.mask.getContext('2d');effect.translate(-left,-top);drawFittedBody(effect,frame,()=>{effect.translate(frame.offset[0],frame.offset[1]);if(frame.mirror){effect.translate(m.width,0);effect.scale(-1,1);}effect.drawImage(m,0,0);});out.mask.hr=1;m.width=m.height=0;}
    out.fishingPalms={};
    for(const side of ['rightPalm','leftPalm']){
      const socket=frame.sockets?.[side];
      if(socket?.p&&socket.visible!==false)out.fishingPalms[side]=[socket.p[0]-left,socket.p[1]-top];
    }
    if(state==='walk'||state==='run'){
      const carry=frame.sockets?.rightPalm;
      if(carry?.p)out.fishingCarry={p:[carry.p[0]-left,carry.p[1]-top],visible:!!carry.visible};
    }
    if(fishingPose&&drawn){
      out.fishingAuthored=true;
      out.fishingRodAxis=frame.sockets?.rightPalm?.axis;
    }
    out.illustratedAction=Boolean(drawn);
    out.riderAppearance=a;out.riderIdentity=identity;
    out.pendingParts=layers.some(l=>!l.ready)||Boolean(frame.carryPose&&!frame.carryPose.image);
    if(actionClothes)actionClothes.width=actionClothes.height=0;
    c.width=c.height=bodyImage.width=bodyImage.height=0;return out;
  }
  const FXC = mk(80, 80);
  function dollFx(g, fx, m, X, Y, w, h, flip, t) {
    const c = FXC, q = c.getContext('2d'); if (c.width !== m.width || c.height !== m.height) { c.width = m.width; c.height = m.height; }
    q.globalCompositeOperation = 'copy'; q.drawImage(m, 0, 0); q.globalCompositeOperation = 'multiply';
    if (fx.k === 'iri') { const u = t / 30, L = fx.soft ? 82 : 62, gr = q.createLinearGradient(0, 0, m.width, m.height); gr.addColorStop(0, `hsl(${u % 360},90%,${L}%)`); gr.addColorStop(.5, `hsl(${(u + 120) % 360},90%,${L}%)`); gr.addColorStop(1, `hsl(${(u + 240) % 360},90%,${L}%)`); q.fillStyle = gr; } else q.fillStyle = fx.c;
    q.fillRect(0, 0, m.width, m.height); q.globalCompositeOperation = 'destination-in'; q.drawImage(m, 0, 0); q.globalCompositeOperation = 'source-over';
    g.save(); if (fx.k === 'glow') { g.shadowColor = fx.c; g.shadowBlur = (7 + 3 * Math.sin(t / 280)) * K; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .65 + .15 * Math.sin(t / 280); } else g.globalAlpha = fx.soft ? .45 : .72;
    if (flip) { g.translate(X + w, Y); g.scale(-1, 1); g.drawImage(c, 0, 0, w, h); } else g.drawImage(c, X, Y, w, h); g.restore();
  }
  const flipC = c => { const o = mk(c.width, c.height), g = o.getContext('2d'); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); o.hr = 1; if (c.mask) o.mask = flipC(c.mask); if(c.human)o.human=1;if(c.originX!=null){o.originX=c.width-c.originX;o.originY=c.originY;o.anchor=[c.anchor[0],c.width-c.anchor[1],c.anchor[2]];o.gait=c.gait;o.gaitFrame=c.gaitFrame;o.supports=(c.supports||[]).map(([x,y])=>[c.width-x,y]);o.flight=c.flight;o.feet=(c.feet||[]).map(([x,y,floor,height])=>[c.width-x,y,floor,height]);} return o; };
  // Native crop origin, right palm and boot contacts of the approved robed shore pilot.
  const rodPilotCels=[
    ["fishing-body-pilot-frame-0.png",[14,65],[27.65,9.13],[[2.9,62.27],[26.19,61.36]]],
    ["fishing-body-pilot-frame-1.png",[17,65],[21,3.3],[[5.9,62.27],[29.74,61.54]]],
    ["fishing-body-pilot-frame-2.png",[26,66],[2.34,9.03],[[13.08,63.27],[37.1,62.54]]],
    ["fishing-body-pilot-frame-3.png",[28,64],[2.16,17.77],[[15.44,61.27],[39.1,60.18]]],
    ["fishing-continuity-frame-0.png",[16,64],[2.2,23.6],[[5.04,61.56],[27.98,60.55]]],
    ["fishing-continuity-frame-1.png",[16,64],[1.18,27.05],[[4.63,61.56],[28.38,60.55]]],
    ["fishing-continuity-frame-2.png",[17,64],[1.37,22.18],[[5.02,61.56],[30.19,60.55]]],
    ["fishing-continuity-frame-3.png",[22,65],[3.12,9.78],[[10.83,62.77],[34.38,61.55]]],
    ["fishing-continuity-frame-4.png",[18,64],[1.96,8.38],[[7.04,61.36],[29.98,60.55]]],
    ["fishing-continuity-frame-5.png",[17,64],[1.78,18.93],[[5.83,61.56],[29.38,60.55]]],
    ["fishing-continuity-frame-6.png",[19,64],[2.76,20.76],[[7.83,61.56],[31.18,60.35]]],
    ["fishing-continuity-frame-7.png",[16,64],[1.59,23.2],[[5.04,61.56],[28.18,60.35]]]
  ];
  const rodPilotFrames=new Map();
  const hasRodPilot=a=>a?.combo===7&&a.build===0&&a.skin===2&&a.hairstyle==='ponytail'&&
    !a.cloth&&!a.gear?.head&&!a.gear?.cloak&&!a.gear?.hands&&!a.gear?.feet;

  const stepSources=new WeakMap();
  function steppedFishingFit(source,visual,bearing) {
    const [lean,stride,lift]=FishingView.stageMotion(visual);
    if((!lean&&!stride&&!lift)||!source.fishingPalms?.rightPalm)return source;
    let cached=stepSources.get(source);
    if(!cached){
      const ctx=source.getContext('2d',{willReadFrequently:true});
      const {data}=ctx.getImageData(0,0,source.width,source.height);
      cached={pixels:new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4),cels:new Map()};
      stepSources.set(source,cached);
    }
    const key=[bearing,Math.round(lean*45),Math.round(stride*45),Math.round(lift*45)].join('/');
    if(cached.cels.has(key))return cached.cels.get(key);
    const w=source.width,h=source.height,pad=15,up=7;
    const width=w+2*pad,height=h+2*up;
    const canvas=mk(width,height),g=canvas.getContext('2d'),out=g.createImageData(width,height);
    const result=new Uint32Array(out.data.buffer,out.data.byteOffset,out.data.byteLength/4);
    const step=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t);};
    const feet=source.supports||[],hip=source.originX||w*.47;
    const sign=[0,-1,-1,-1,0,1,1,1][bearing];
    const leadSide=sign||(bearing===4?1:-1);
    const depth=[1,.6,0,-.35,-1,-.35,0,.6][bearing];
    const frontalTransfer=bearing===0?4.5*lean:0;
    function move(x,y){
      const level=y/h,leg=step(.55,.92,level),leading=step(-4,3,(x-hip)*leadSide);
      const back=step(.72,.97,level)*(1-leading);
      return [sign*(lean*(5.3-1.65*step(.20,.68,level))*(1-leg)+leg*leading*10*stride+
        Math.sin(Math.PI*leg)*leading*2.2*lift),
        (Math.abs(lean)*1.2+frontalTransfer)*(1-leg) + depth*6*leg*leading*stride - leg*leading*6.8*lift-back*Math.max(0,lean)*1.4];
    }
    const pixels=cached.pixels;
    for(let Y=0;Y<height;Y++){
      const targetY=Y-up,dst=Y*width;
      // Above the leg blend, movement is a uniform horizontal shift along this row.
      if((targetY+Math.max(0,-frontalTransfer))/h<=.55){
        let x=0,y=targetY;
        for(let i=0;i<8;i++){const [dx,dy]=move(0,y);x=(x-dx)/2;y=(y+targetY-dy)/2;}
        const shift=Math.round(x),iy=Math.round(y);
        // Keep the original rounding for a value within floating-point error of a pixel edge.
        if(Math.abs(x-shift)<.5-1e-9){
          if(iy>=0&&iy<h){
            const start=Math.max(0,pad-shift),end=Math.min(width,pad-shift+w);
            const src=iy*w+start-pad+shift;
            if(end>start)result.set(pixels.subarray(src,src+end-start),dst+start);
          }
          continue;
        }
      }
      for(let X=0;X<width;X++){
        const targetX=X-pad;
        let x=targetX,y=targetY;
        for(let i=0;i<8;i++){const [dx,dy]=move(x,y);x=(x+targetX-dx)/2;y=(y+targetY-dy)/2;}
        const ix=Math.round(x),iy=Math.round(y);
        if(ix>=0&&ix<w&&iy>=0&&iy<h)result[dst+X]=pixels[iy*w+ix];
      }
    }
    g.putImageData(out,0,0);
    const mapped=([x,y])=>{const [dx,dy]=move(x,y);return [x+dx+pad,y+dy+up];};
    canvas.hr=canvas.human=canvas.fishingAuthored=true;
    canvas.originX=source.originX+pad;canvas.originY=source.originY+up;
    if(source.anchor){
      const [top,center,width]=source.anchor;
      const [x,y]=mapped([center,top]);
      canvas.anchor=[y,x,width];
    }
    canvas.supports=feet.map(mapped);
    canvas.fishingPalms=Object.fromEntries(Object.entries(source.fishingPalms).map(([hand,point])=>[hand,mapped(point)]));
    if(cached.cels.size>=32)cached.cels.delete(cached.cels.keys().next().value);
    return cached.cels.set(key,canvas).get(key);
  }

  function rodPilotFrame(visual) {
    const index=FishingView.pilotPose(visual);
    if(rodPilotFrames.has(index))return rodPilotFrames.get(index);
    const [file,origin,palm,supports]=rodPilotCels[index];
    const source=img('fishing/rod-pilot/'+file,false,false);
    if(!source?.ok)return null;
    const sprite=mk(source.im.naturalWidth,source.im.naturalHeight);
    sprite.getContext('2d').drawImage(source.im,0,0);
    sprite.hr=sprite.human=1;
    [sprite.originX,sprite.originY]=origin;
    sprite.supports=supports;
    sprite.fishingPalms={rightPalm:palm};
    sprite.fishingAuthored=true;
    rodPilotFrames.set(index,sprite);
    return sprite;
  }

  function dollSprite(a) {
    const key = JSON.stringify(a), cached = fittedSprites.get(key);
    if (cached) {
      fittedSprites.delete(key);
      fittedSprites.set(key,cached);
      return cached;
    }
    if (!dollReady(a)) return null;
    const s={art:1,doll:1,fx:a.fx},look={...a,key:'hero:'+key};
    const lazy=(row,n,sources=AD.painted?.directions===8?Array.from({length:8},(_,i)=>[i,0]):DSRC)=>sources.map(([source,flip])=>{const frames=Array(n);for(let frame=0;frame<n;frame++)Object.defineProperty(frames,frame,{get(){const c=npcFrame(look,{row:AD.painted?.directions===8?row:row<0?-1:row<10?row+source:row,frame,source});return flip?mirroredHuman(c):c;},enumerable:true});return frames;});
    const count=AD.painted.frames;s.w8=lazy(0,count);s.r8=lazy(5,count);s.idle8=lazy(-1,1);
    // This doll is also used by portraits and menus. Resolve carry only for
    // a live draw, never while constructing or reusing the cached appearance.
    const live=(pose,context)=>context?fieldPose(P,pose,context):pose;
    if(AD.painted?.directions===8&&PaintedTwoBody.supports(a)){
      s.idleFrame=(source,context)=>npcFrame(look,live({row:-1,source,frame:0},context));
      s.moveFrame=(source,frame,running,progress,context)=>npcFrame(look,live({row:running?5:0,source,frame,progress},context));
    }
    const ar={swing:10,thrust:13,cast:16}[a.style]||10,attacks=lazy(ar,AD.painted?.actions||4,AD.painted?.directions===8?[[0,0],[6,0],[4,0],[2,0]]:[[0,0],[2,0],[4,0],[2,1]]);[s.af,s.as,s.ab,s.al]=attacks;
    s.attackFrame=(source,t,context)=>npcFrame(look,live({row:ar,frame:clamp(Math.floor(t*12),0,11),source,progress:t},context));
    if(AD.painted){s.attack8=lazy(ar,AD.painted.actions||4);s.recoil8=lazy(20,AD.painted.actions||4);s.block8=lazy(22,AD.painted.actions||4);s.fall8=lazy(19,AD.painted.actions||4);s.seated8=lazy(23,1);}
    if(AD.painted?.directions===8){
      const rodLook={...look,key:look.key+':fishing',wpn:-1,wkind:null,gear:{...look.gear,weapon:null,shield:null},fishingPose:true};
      s.fishingFrame=(source,visual)=>CharacterField.cast(rodLook,source,visual);
    }
    if(a.wkind==='bow' && a.wpn!==27 && a.gear?.weapon){
      const readied={...look,key:look.key+':draw',actionWindup:true};
      s.bowFrame=(source,frame,context)=>npcFrame(readied,live({row:ar,source,frame},context));
    }
    s.f=s.idle8[0];s.s=s.idle8[6];s.l=s.idle8[2];s.b=s.idle8[4];s.fall=lazy(19,AD.painted?.actions||4,[[0,0]])[0];fittedSprites.set(key,s);
    if (fittedSprites.size>3) fittedSprites.delete(fittedSprites.keys().next().value);
    return s;
  }
  // NPCs compose only visible frames; native eight-view equipment preserves handedness.
  const NPC_FRAMES = new Map(), npcRetired = [];
  const NPC_FRAME_LIMIT = 768, NPC_FRAME_BUDGET = 16 * 1024 * 1024;
  let npcFrameBytes = 0;
  // Include the lazily generated outline and reserve space for legacy mirrors.
  const npcFrameCost = frame => (AD.painted?.directions === 8 ? 4 : 8) * (
    frame.width * frame.height + (frame.width + 8) * (frame.height + 8) +
    (frame.mask ? frame.mask.width * frame.mask.height : 0));
  const HUMAN_MIRRORS=new WeakMap();
  function mirroredHuman(c){let mirror=HUMAN_MIRRORS.get(c);if(!mirror){mirror=flipC(c);HUMAN_MIRRORS.set(c,mirror);}return mirror;}
  let drawingNpcFrames = false;
  const FACING_D8 = { f: 0, dl: 1, l: 2, ul: 3, b: 4, ur: 5, s: 6, dr: 7 };

  function preparedBow(sprite, player, moving, now, context) {
    const fight = !moving && !(player.atk>0) && sprite.bowFrame && host.bowPreparation?.();
    if (!fight) {
      player.bowPreparation=null;
      return null;
    }
    if (player.bowPreparation?.fight!==fight) player.bowPreparation={fight,start:now};
    const bearing=npcFacingTarget(player,fight.ent,player.d8);
    const direction=tallyView?tallyFacing(bearing):bearing;
    const phase=Math.min(5,Math.max(0,Math.floor((now-player.bowPreparation.start)/55)));
    const image=sprite.bowFrame(direction,phase,context&&{...context,guard:true,skill:'archery',progress:phase/12});
    return image?.illustratedAction ? image : null;
  }
  function npcPose(e, projected=false, now=performance.now()) {
    const moving = e.tx != null;
    const fixedSeat = e.venueSeated && projected &&
      (e.venueFloor?.building.enter || world.venueRoofs.get(e.y*world.w+e.x)?.enter ||
        world.landmarkCells.get(e.y*world.w+e.x)?.measured);
    const still = fixedSeat ? FACING_D8[e.venueActivity || e.dir] ?? 0 :
      venueIdleFacing(e,e.npcFacing ?? FACING_D8[e.dir] ?? 0);
    const usualAction = e.react?.until > now ? e.react : e.attack?.until > now ? e.attack : null;
    const drill = !usualAction && dojoDrillPose(e,now);
    const action = usualAction || drill;
    const windup = e.combat?.windup > 0 && (e.chase||e.npcHunter);
    let physical = still;
    if (action?.facing != null) physical = action.facing;
    else if (windup) {
      const aim=(e.pilgrimageOpponent||e.pilgrimageSpectator)&&e.combat.aim;
      physical = aim ? NpcAppearance.direction(aim[0]-e.fx,aim[1]-e.fy,still) : npcFacingTarget(e, P, still);
    }
    else if (moving) physical = NpcAppearance.direction(e.tx - e.fx, e.ty - e.fy, still);
    if (moving || windup) e.npcFacing = physical;
    const direction=projected?tallyFacing(physical):physical;
    e.gaitProfile=paintedProfile(e.npcLook);
    const [source, flip] = AD.painted?.directions===8?[direction,0]:DSRC[direction];
    const distance=ActorRig.distance(e)/(AD.painted?e.npcLook?.height||1:1);
    let row = !moving?-1:(AD.painted?.directions===8?0:source)+(moving&&e.npcRun?5:0),
      frame = moving ? ActorRig.phase(distance,!!e.npcRun,AD.painted?.frames||8,e.gaitProfile) : 0;
    let scale = AD.painted?e.npcLook.height||1:1, lean = 0;
    if (AD.painted) {
      const frames = AD.painted.actions || 4;
      if (e.dead) {
        frame = clamp(Math.floor((now - (e.fallenAt || 0)) / 450 * frames), 0, frames - 1);
        return {direction, row:19, frame, source, flip, scale, lean};
      }
      if (action) {
        frame = drill?.frame ?? clamp(Math.floor((1 - (action.until - now) / action.duration) * frames), 0, frames - 1);
        return {direction, row:action.row, frame, source, flip, scale, lean, drill:drill?.painting,
          progress:drill?undefined:clamp(1-(action.until-now)/action.duration,0,.999999)};
      }
      if (e.venueSeated && !moving) row = 23;
    }
    if (AD.painted && windup) {
      row=(e.combat.chargedAttack?.magic??e.combat.profile.magic) ? 16 : HUMAN_ATTACK_ROWS[e.npcLook.style] ?? 10;
      const total=e.combat.windupTotal||e.combat.profile.windup;
      frame=Math.max(0,Math.floor((1-e.combat.windup/total)*((AD.painted.actions||4)/2)));
      return {direction,row,frame,source,flip,scale,lean,windup:true,
        progress:clamp((1-e.combat.windup/total)/2,0,.5)};
    }
    return { direction, row, frame, source, flip, scale, lean,
      progress: moving ? ActorRig.strideProgress(distance,!!e.npcRun,e.gaitProfile) : undefined };
  }
  function fieldPose(actor,pose,context){
    if(typeof FieldIntent==='undefined'||actor.pokerActor||lessonFrame?.actors.includes(actor)||
       map?.ship&&!['walk','arrival'].includes(map.ship.phase))return pose;
    const intent=FieldIntent.resolve(actor,{...pose,...context});
    return intent?{...pose,intent}:pose;
  }
  function npcFrame(a,pose,actor) {
    // On the Marigold only walking the deck and leaving are free play.
    const scripted=map?.ship && !['walk','arrival'].includes(map.ship.phase);
    return CharacterField.frame(a,scripted?{...pose,cinema:true}:pose,actor?.pokerActor||actor);
  }
  function retireNpcFrames(){
    while (NPC_FRAMES.size > 1 && (NPC_FRAMES.size > NPC_FRAME_LIMIT || npcFrameBytes > NPC_FRAME_BUDGET)) {
      const oldest = NPC_FRAMES.keys().next().value, canvas = NPC_FRAMES.get(oldest);
      NPC_FRAMES.delete(oldest);
      npcFrameBytes -= npcFrameCost(canvas);
      if (drawingNpcFrames) npcRetired.push(canvas);
      else releaseHumanFrame(canvas);
    }
  }
  function releaseHumanFrame(canvas) {
    const release = image => {
      const edge = ACTOR_EDGES.get(image);
      if (edge) edge.width = edge.height = 0;
      if (image.mask) image.mask.width = image.mask.height = 0;
      image.width = image.height = 0;
    };
    const mirror = HUMAN_MIRRORS.get(canvas);
    if (mirror) release(mirror);
    release(canvas);
  }
  // A world owns even its offscreen NPCs. Keep fallback rasters for people
  // being painted, without pinning one extra costume for every actor visited.
  const lastHumanFrame=new Map();
  function humanFallback(actor,murderer,image){
    // Request the current carry every draw. A cold turn can return null
    // while loading, in which case the last complete image bridges the gap.
    // Show provisional parts once, without caching them as the fallback.
    let pose=lastHumanFrame.get(actor);
    if(image?.pendingParts){
      if(pose&&pose.murderer===murderer)pose.visible=true;
      return image;
    }
    if(image){
      if(!pose)lastHumanFrame.set(actor,pose={});
      pose.image=image;
      pose.murderer=murderer;
    }
    if(!pose||pose.murderer!==murderer)return null;
    pose.visible=true;
    return pose.image;
  }
  function retireHumanFallbacks(){
    for(const [actor,pose] of lastHumanFrame){
      if(!pose.visible)lastHumanFrame.delete(actor);
      else pose.visible=false;
    }
  }
  // Depth-sort both arcs below the actor so legs occlude the far edge.
  let npcRingImage;
  function npcSelectionRing(){
    if(npcRingImage)return npcRingImage;
    const c=mk(16*K,8*K);c.hr=1;
    const g=c.getContext('2d');g.scale(K,K);
    g.beginPath();g.ellipse(8,4,7,2.8,0,0,Math.PI*2);
    g.strokeStyle='#583610';g.lineWidth=1.25;g.stroke();
    g.strokeStyle='#ffe391';g.lineWidth=.72;g.stroke();
    return npcRingImage=c;
  }
  function npcDraw(e, bx, by, sort, list, now) {
    let pose = npcPose(e,!!tallyView,now);
    // The world-space camera rectangle includes the corners outside a diamond view.
    // Test the entire uncropped costume cell before requesting an animated pose.
    if(tallyView&&AD.painted&&!e.mounted&&e!==selectedNpc&&!bars.some(b=>b.e===e)){
      const grade=map===world?regionalElevation(map,e.fx,e.fy):0;
      const estate=tallyView.householdWindows?householdActorHome(e):null;
      const elevation=e.venueFloor?tallyElevation(e.venueFloor):estate?.householdEntry?.deck||0;
      const groundX=e.pool?.x??(e.fx+(e.ax||0)+.5),groundY=e.pool?.y??(e.fy+(e.ay||0)+.5);
      const [x,y]=tallyView.project(groundX,groundY,grade+elevation);
      const {width,height}=AD.painted,scale=pose.scale*TALLY_ADULT_SCALE/K,margin=12;
      const art=AD.twoBodyMovement, shift=(e.ox||0)*TALLY_ADULT_SCALE;
      const registered=art?.origin && (pose.row<10||pose.row===23);
      if(registered){
        // Registered idle and movement share an origin. The whole backing
        // cell includes held gear and hair, even before we know its crop.
        const [ox,oy]=art.origin, left=(pose.flip?width-ox:ox)*scale;
        if(x+shift-left+width*scale+margin<0||x+shift-left-margin>vw||
          y+(height-oy)*scale+margin<0||y-oy*scale-margin>vh)return false;
      }else{
        const dx=width*scale+Math.abs(shift)+margin,dy=height*scale+margin;
        if(x+dx<0||x-dx>vw||y+dy<0||y-dy>vh)return false;
      }
      // Keep the pose update above and the real layer capture below. Avoid
      // requesting a costume when every opening onto this floor is hidden.
      if(!estate&&!lessonFrame&&!(typeof fieldLab!=='undefined'&&fieldLab?.legacyImages)){
        const room=townWindowHost(e);
        if(room&&!townWindowNeedsActor(room,e))return false;
        // Match tallyActorLayers' support and earliest possible depth. Attacks,
        // drawn guards and displaced poses keep their full projection path.
        if(room&&registered&&!e.pool&&!e.patchSize&&!e.dojoDrill&&!e.watchEngaged&&!FieldIntent.pursuing(e)){
          const [ox,oy]=art.origin;
          // Cover either facing, the ground shadow and any wider previous
          // frame that can bridge a pending costume or equipment change.
          const prior=lastHumanFrame.get(e)?.image;
          const px=prior?.originX??(prior?.width||0)/2,py=prior?.originY??prior?.height??0;
          const dx=Math.max(ox,width-ox,px,(prior?.width||0)-px)*scale+Math.abs(shift)+margin;
          const dy=Math.max(oy,height-oy,py,(prior?.height||0)-py)*scale+margin;
          if(!townWindowMaySee(room,e,x,y,dx,dy,groundX+groundY))return false;
        }
      }
    }
    pose=fieldPose(e,pose);
    if(pose.intent?.action==='idle'&&Math.abs(e.fx-P.fx)<=4&&Math.abs(e.fy-P.fy)<=4){
      const bearing=npcFacingTarget(e,P,pose.direction);
      pose.nearby=tallyView?tallyFacing(bearing):bearing;
    }
    const storyLook = lessonFrame?.actors.includes(e) && e.npcLook.wpn < 0 ?
      { ...e.npcLook, wpn:1, wkind:'sword', key:e.npcLook.key+':lesson-sword' } : e.npcLook;
    const murderer = e.humanStanding === 'murderer' || e.travelerProfile?.role === 'murderer';
    const look = murderer ? {...storyLook, murderer:true, key:storyLook.key+':death-robe'} : storyLook;
    const riding = e.mounted && !e.dead && !e.quarry;
    const horse = riding && CharacterField.mount(CharacterIdentity.resolve(look,e),Mounts.regionalBreed(e.r),pose.direction,e.tx!=null,true,e.wd||0);
    // This is a spectator's line only. It has no cast, catch or timer in
    // the player's fishing system. Use a single existing two-hand hold.
    const angling=e.travelerActivity==='fish'&&e.travelerFocus?.fid&&pose.row===-1&&!riding&&!e.busy&&!e.chase;
    const line=angling&&{phase:'waiting',time:2500,reduced:true,candidate:{rig:'float'},
      facing:pose.direction,target:e.travelerFocus};
    const hold=line&&CharacterField.cast(look,pose.source,line);
    const sourceImage = hold||!horse && npcFrame(look, riding ? {...pose,row:-1,frame:0,progress:undefined} : pose,e);
    const image=humanFallback(e,murderer,horse||sourceImage);
    if (!image) return false;
    const { scale, flip, lean } = pose;
    const bounds=actorBounds(image),anchor=image.anchor;
    const px=bx-(image.originX==null?image.width/2:flip?image.width-image.originX:image.originX)/K*scale+(e.ox||0)+lean,py=by-(image.originY??image.height)/K*scale+1;
    e.rendered={headX:px+(flip?image.width-anchor[1]:anchor[1])*scale/K,headY:py+anchor[0]*scale/K,
      topY:py+bounds.top*scale/K,
      leftX:px+(flip?image.width-bounds.right:bounds.left)*scale/K,
      rightX:px+(flip?image.width-bounds.left:bounds.right)*scale/K,bottomY:py+bounds.bottom*scale/K};
    if (!horse) list.push([sort-1,humanShadow(),bx-6,by-1]);
    if(e===selectedNpc&&!locked&&!lessonFrame)list.push([sort-.5,npcSelectionRing(),bx-8,by-3.5]);
    list.push([sort, image, px, py, flip, scale, e.flash > 0 ? 1 : 0]);
    if(hold&&image===hold)list.at(-1).angler=line;
    return true;
  }
  const DOLL_PAINT = new WeakMap();
  const PAINTED_DOLLS=new Map();
  function paintedDollFitting(a,legacy=paintedBody(a)?.doll){
    return PaintedTwoBody.doll(AD.twoBodyMovement,fittedBodyLook(a),legacy);
  }
  function visibleDollFitting(a){
    const source=paintedDollFitting(a);
    if(!source)return null;
    return {...PaintedTwoBody.widen(source,a.build,150),
      embeddedHead:source.integratedHair};
  }
  function solidPaperPalms(image,sockets){
    const g=image.getContext('2d');
    for(const hand of [sockets.rightPalm,sockets.leftPalm]){
      if(!hand?.p)continue;
      const [cx,cy]=hand.p,x=Math.floor(cx)-9,y=Math.floor(cy)-10;
      const patch=g.getImageData(x,y,19,25);
      for(let py=0;py<patch.height;py++)for(let px=0;px<patch.width;px++){
        const i=(py*patch.width+px)*4+3;
        const inside=((x+px+.5-cx)/9)**2+((y+py+.5-cy-2)/12)**2<1;
        // Opaque fingers cover a held item. Keep the transparent contour.
        if(inside&&patch.data[i]>=232)patch.data[i]=255;
      }
      g.putImageData(patch,x,y);
    }
  }
  function drawGripPart(g,part){
    g.drawImage(part.image,...part.rect,...part.offset,...part.size);
  }
  function drawPaintedDoll(cv,a){
    const body=paintedBody(a),legacy=body?.doll;if(!legacy)return false;
    const layers=PaintedCharacterView.slotSources(a).map(slot=>({...slot,pd:paintedSlotBank(slot).doll,
      registered:metalSlot(a,slot)&&!!registeredSlot(a,slot),fullCape:PaintedCape.isFitted(slot),
      entry:paintedAsset(PaintedCape.isFitted(slot)?PaintedCape.textureFile(a.gear?.cloak):metalSlot(a,slot)&&registeredSlot(a,slot)?fittedExtremities:paintedSlotBank(slot).doll.file)}));
    const pd=paintedDollFitting(a,legacy);
    const entry=paintedAsset(pd.file),fitted={...PaintedTwoBody.widen(pd,a.build,150)};
    const handFit=PaperHand.fit(a,fitted);
    const handAtlas=handFit?paintedAsset(AD.paperHand.file):null;
    const profileFile=PaintedIdentity.file(a);
    const hair=profileFile ? paintedAsset(profileFile) : fittedHairAsset(a);
    if(!entry.ok||handAtlas&&!handAtlas.ok||hair&&!hair.ok||layers.some(l=>!l.entry.ok)||!PaintedGear.ready()){
      if(DOLL_PAINT.get(cv)?.a===a)return false;const request={a};DOLL_PAINT.set(cv,request);
      Promise.all([entry.p,...(handAtlas?[handAtlas.p]:[]),...(hair?[hair.p]:[]),...layers.map(l=>l.entry.p),PaintedGear.preload()]).then(ok=>{if(ok.every(Boolean)&&cv.isConnected&&DOLL_PAINT.get(cv)===request){DOLL_PAINT.delete(cv);drawPaintedDoll(cv,a);}});return false;
    }
    const identity=profileFile ? PaintedIdentity.fit(a,fitted,0,true,hair?.im) : null;
    if(identity) fitted.identity=identity;
    fitted.carryPose=CharacterPoses.carryPose(a,true,0,"idle");
    if(fitted.carryPose&&!fitted.carryPose.image){
      if(DOLL_PAINT.get(cv)?.a===a)return false;
      const request={a};DOLL_PAINT.set(cv,request);
      CharacterPoses.whenReady(fitted.carryPose.name).then(ok=>{
        if(ok&&cv.isConnected&&DOLL_PAINT.get(cv)===request){DOLL_PAINT.delete(cv);drawPaintedDoll(cv,a);}
      });
      return false;
    }
    const grip=handFit||PaintedIdentity.paperGrip(a,identity);
    if(grip){
      fitted.paperGrip=grip;
      fitted.sockets={...fitted.sockets,[grip.side]:{...fitted.sockets[grip.side],p:grip.p}};
    }
    DOLL_PAINT.delete(cv);const key=[pd.file,CharacterProfiles.index(a),a.hairstyle,a.cloth,a.skin,a.skinTone,a.hc,a.metal,a.armorMaterial?.id,a.handMaterial?.id,a.footMaterial?.id,a.cloakMaterial?.id,a.gear?.hands,a.gear?.feet,a.gear?.cloak,PaintedGear.crownFit(a)?.depth,!!a.fx,a.build,handFit?handFit.side+'-fitted':grip?.side,fitted.carryPose?.platePaper].join('|');let image=PAINTED_DOLLS.get(key);
    if(!image){
      image=mk(300,450);image.painted=1;const q=image.getContext('2d'),frame=pd,base=paintedLayer(pd.file,frame,a,null,integratedFace(frame,0),true,false,identity);
      for(const layer of layers){
        if(layer.fullCape){PaintedCape.draw(q,fittedCapeTexture(a),pd,0,'idle',0,true,a.gear?.cloak);continue;}
        const bodyCtx=base.getContext('2d'),handSide=handFit?.registered.mirror?150:0;
        // The curved grip supplies its own glove. Keep the hanging glove on
        // the free hand only, including gauntlets wider than the resting skin.
        const rest=handFit&&layer.id===8?bodyCtx.getImageData(handSide,160,150,130):null;
        if(layer.registered)drawRegisteredPaper(bodyCtx,a,layer);
        else{
          const im=paintedLayer(layer.pd.file,frame,paintedLayerLook(a,layer),layer.id);
          if(layer.id!==10)fitPaintedSlot(base,pd,im,layer.pd,layer.id,[0,0]);
          else paintedSlot(q,im,layer.pd,pd,layer.id,[0,0]);
          im.width=im.height=0;
        }
        if(rest)bodyCtx.putImageData(rest,handSide,160);
      }
      const fingers=handFit?PaperHand.apply(base,handAtlas.im,handFit):null;
      if(fitted.carryPose?.platePaper)CharacterPoses.erasePlateOrbRest(base.getContext('2d'),fitted.carryPose);
      q.drawImage(base,0,0);
      if(layers.some(layer=>layer.fullCape))PaintedCape.drawMantle(q,fittedCapeTexture(a,true),pd,0,true);
      base.width=base.height=0;
      if(a.fx){const raw=paintedPixels(pd.file,frame),m=mk(300,450),mg=m.getContext('2d'),d=mg.createImageData(300,450);for(let i=0;i<d.data.length;i+=4)if(raw.materials?.[i/4] ? raw.materials[i/4]===1 : Math.round(raw.mask[i]/24)===1){const v=Math.round((raw.color[i]+raw.color[i+1]+raw.color[i+2])/3);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=raw.color[i+3];}mg.putImageData(d,0,0);image.mask=m;}
      if(handFit&&image.mask)PaperHand.fitClothEffect(image.mask,handAtlas.im,handFit);
      if(fitted.bodyScale){
        const surface=mk(300,450),g=surface.getContext('2d');
        drawIntegratedFigure(g,image,pd,fitted,0,0);
        if(image.mask){
          surface.mask=mk(300,450);
          const m=surface.mask.getContext('2d');
          drawIntegratedFigure(m,image.mask,pd,fitted,0,0);
          image.mask.width=image.mask.height=0;
        }
        image.width=image.height=0;
        image=surface;
      }
      solidPaperPalms(image,fitted.sockets);
      if(grip&&!handFit){
        const body=image.getContext('2d');
        body.save();body.globalCompositeOperation='destination-out';
        drawGripPart(body,grip.pieces[0]);body.restore();
        drawGripPart(body,grip.pieces[1]);
      }
      image.gripFingers=fingers;
      PAINTED_DOLLS.set(key,image);if(PAINTED_DOLLS.size>24)PAINTED_DOLLS.delete(PAINTED_DOLLS.keys().next().value);
    }
    const g=cv.getContext('2d'),scale=Math.min(cv.width/300,cv.height/450);g.clearRect(0,0,cv.width,cv.height);g.save();g.translate((cv.width-300*scale)/2,(cv.height-450*scale)/2);g.scale(scale,scale);
    PaintedGear.drawPaper(g,a,fitted,{layer:'back'});
    g.drawImage(image,0,0);
    if(fitted.carryPose)CharacterPoses.drawCarry(g,fitted.carryPose,fitted);
    if(identity) PaintedIdentity.drawFace(g,identity,a);
    if(a.fx&&image.mask)dollFx(g,a.fx,image.mask,0,0,300,450,false,performance.now());
    const coverHandle=handFit?ctx=>{
      // Wide axe and bow heads can cross the face. Long side hair lies behind
      // the forward hand and blade, so only restore the central facial area.
      if(identity){
        const [top,x,width]=fitted.head;
        ctx.save();ctx.beginPath();ctx.ellipse(x,top+width*.73,width*.39,width*.64,0,0,Math.PI*2);ctx.clip();
        PaintedIdentity.drawFace(ctx,identity,a);ctx.restore();
      }
      drawGripPart(ctx,image.gripFingers);
    }:null;
    PaintedGear.drawPaper(g,a,fitted,{layer:'front',afterPrimary:coverHandle});
    if(grip&&!handFit)drawGripPart(g,grip.pieces[2]);
    for(const side of (a.wpn>=0?[a.wpn===25||a.wpn===26?'leftPalm':'rightPalm']:[]).concat(!fitted.carryPose?.image&&(a.gear?.shield==='off-orb'||a.gear?.shield==='off-book')?['leftPalm']:[])){
      const palm=fitted.sockets?.[side]?.p;
      if(!palm || grip?.side===side)continue;
      g.save();g.beginPath();g.ellipse(palm[0],palm[1]+2,9,12,0,0,Math.PI*2);g.clip();
      g.drawImage(image,0,0);
      g.restore();
    }
    g.restore();return true;
  }
  const HUMAN_PORTRAITS=new Map();
  function humanPortrait(look,actor){return CharacterPortrait.humanPortrait(look,actor);}
  function drawDoll(cv,a){return !!a && CharacterPortrait.drawDoll(cv,a);}
  function previewHuman(canvas,a,direction,movingTime,allowFallback){
    const facing=(direction||0)%8, moving=Number.isFinite(movingTime);
    const front=!moving&&facing===0;
    const ready=CharacterPortrait.previewHuman(canvas,a,facing,movingTime,allowFallback);
    if(ready||front)return ready;
    const sprite=dollSprite(a);if(!sprite)return false;
    const distance=moving?movingTime/1000*ActorRig.speed(false):0,frame=moving?ActorRig.phase(distance,false,AD.painted?.frames||8,paintedProfile(a)):2;
    const image=!moving&&sprite.idle8?sprite.idle8[facing][0]:sprite.moveFrame&&moving
      ? sprite.moveFrame(facing,frame,false,ActorRig.strideProgress(distance,false,paintedProfile(a)))
      : sprite.w8[facing][frame],g=canvas.getContext('2d');
    if(!image || image.pendingParts)return false;
    g.clearRect(0,0,canvas.width,canvas.height);
    g.imageSmoothingQuality='high';
    const size=Math.min(canvas.width,canvas.height);
    const scale=Math.min(size/105,(canvas.width-size*.16)/image.width,(canvas.height-size*.16)/image.height);
    const width=image.width*scale,height=image.height*scale;
    g.drawImage(image,(canvas.width-width)/2,canvas.height-size*.08-height,width,height);
    return front?'fallback':'ready';
  }
  const ACTOR_BOUNDS=new WeakMap(),ACTOR_EDGES=new WeakMap();
  let HUMAN_SHADOW;
  function humanShadow(){if(HUMAN_SHADOW)return HUMAN_SHADOW;const c=mk(36,10);c.hr=1;const g=c.getContext('2d');g.fillStyle='rgba(13,19,15,.32)';g.beginPath();g.ellipse(18,5,17,4,0,0,Math.PI*2);g.fill();return HUMAN_SHADOW=c;}
  function actorBounds(image){
    if(image.paintBounds)return image.paintBounds;
    const raster=image.detail||image;
    let bounds=ACTOR_BOUNDS.get(raster);if(bounds)return bounds;
    const w=image.width,h=image.height,pixels=image.getContext('2d').getImageData(0,0,w,h).data;
    bounds=CharacterField.silhouette(w,h,pixels);ACTOR_BOUNDS.set(raster,bounds);return bounds;
  }
  // In the oblique town projection, the long axis of a diagonal profile
  // recedes into the ground plane while the legs and posts remain upright.
  const projectedProfiles = new WeakMap();
  function noteCreaturePaint(start){
    peakCreatureMs=Math.max(peakCreatureMs,Math.round(performance.now()-start));
  }
  function projectCreatureProfile(image, slope) {
    let poses = projectedProfiles.get(image);
    if (!poses) projectedProfiles.set(image, poses = new Map());
    if (poses.has(slope)) return poses.get(slope);
    const start=performance.now();
    const pad = Math.ceil(image.width * Math.abs(slope) / 2);
    const canvas = mk(image.width,image.height + 2 * pad);
    const ctx = canvas.getContext('2d');
    const center = image.width / 2;
    ctx.translate(center,pad);
    ctx.transform(.82,slope,0,1,0,0);
    ctx.drawImage(image,-center,0);
    canvas.hr = image.hr;
    canvas.originX = center;
    canvas.originY = image.height + pad;
    poses.set(slope,canvas);
    noteCreaturePaint(start);
    return canvas;
  }
  const CREATURE_SCALES=new WeakMap();
  const CREATURE_MIN_HEIGHT=14;
  function readableCreatureScale(sprite, scale, animal) {
    const ratio=animal?.wildSize||1;
    // Painted wildlife is calibrated against a 64-pixel standing traveler.
    // The long bodies are already measured along their principal axis.
    if(sprite.native?.painted){
      const height=WildernessSpecies.get(animal?.inst?.tpl||animal?.species)?.height||.5;
      return scale*Math.max(ratio,.5/height);
    }
    if(CREATURE_SCALES.has(sprite))return Math.max(scale*ratio,CREATURE_SCALES.get(sprite));
    const start=performance.now();
    const frames=new Set([sprite.f,sprite.dl,sprite.l,sprite.ul,sprite.b,sprite.ur,sprite.s,sprite.dr].flat().filter(Boolean));
    const heights=[...frames].map(frame=>{
      const {top,bottom}=actorBounds(frame);
      return (bottom-top+1)/(frame.hr?K:1);
    }).filter(n=>n>0);
    const floor=heights.length?CREATURE_MIN_HEIGHT/Math.min(...heights):scale;
    CREATURE_SCALES.set(sprite,floor);
    noteCreaturePaint(start);
    return Math.max(scale*ratio,floor);
  }
  function actorEdge(image){
    const raster=image.detail||image;
    let edge=ACTOR_EDGES.get(raster);if(edge)return edge;
    const matte=mk(image.width,image.height),q=matte.getContext('2d');q.drawImage(image,0,0);q.globalCompositeOperation='source-in';q.fillStyle='#18201f';q.fillRect(0,0,image.width,image.height);
    edge=mk(image.width+8,image.height+8);const g=edge.getContext('2d');g.globalAlpha=.38;
    // Less than one CSS pixel on the phone, with soft coverage at the edge.
    // Ground shadows carry most of the separation from detailed backdrops.
    for(const [x,y]of [[-1,0],[1,0],[0,-1],[0,1]])g.drawImage(matte,4+x,4+y);
    ACTOR_EDGES.set(raster,edge);return edge;
  }
  let lastPlace='',placeUntil=0,ambientWait=8,waterWait=0;
  function locationFacts(){
    if(!map||!P||map.ship)return null;
    if(map.estateRoom){
      const {id,name,floor}=map.estateRoom;
      return {id:'estate:'+id+':'+floor,name,town:false,region:curReg,estate:true,floor};
    }
    if(map.cave)return {id:'cave:'+map.cave.id,name:'Cave',town:false,region:map.r,cave:true};
    if(map.dungeon&&!map.hall)return {id:'dungeon:'+map.r,name:host.dungeonName(Dungeons.mapRegion(map)),town:false,region:map.r};
    const privateTown=blackwakeAt();
    if(privateTown)return {id:'town:blackwake',name:'Blackwake',town:true,region:privateTown.region,privateTown:true};
    const c=musicContext(),ward=map.regionalTownNamed?.get(P.x+P.y*map.w);
    if(ward)return {id:'town:'+c.region,name:ward,town:true,region:c.region,camp:false};
    const water=map===world&&!c.town&&namedFreshwater(map,P.x,P.y);
    if(water)return {...water,town:false,region:c.region};
    let camp,nearest=Infinity;
    if(!c.town)for(const site of map.camps||[]){
      if(site.r!==c.region&&!site.extent)continue;
      const dx=Math.abs(P.fx-site.x),dy=Math.abs(P.fy-site.y),distance=Math.hypot(dx,dy);
      const within=site.bounds?P.x>=site.bounds[0]&&P.x<=site.bounds[2]&&P.y>=site.bounds[1]&&P.y<=site.bounds[3]&&
        site.pockets.some(p=>Math.hypot(P.fx-p.at[0],P.fy-p.at[1])<27||p.groups.some(g=>Math.hypot(P.fx-g.at[0],P.fy-g.at[1])<12)):
        site.extent?dx<=site.extent[0]/2&&dy<=site.extent[1]/2:
        site.exits.length?Math.max(dx,dy)<=site.radius:distance<10;
      if(within&&distance<nearest){camp=site;nearest=distance;}
    }
    return {id:camp?'camp:'+camp.id:(c.town?'town:':'wild:')+c.region,name:camp?camp.name:c.town?host.regionName(c.region):'Wilderness',town:c.town,region:c.region,camp:!!camp};
  }
  let voiceWait = 0;
  const greeted = new WeakSet();
  function nearbySounds(dt, place, measure = false) {
    if (!measure) {
      if (!host.primeVoice || (voiceWait -= dt) > 0) return;
      voiceWait = .75;
    }
    const near = [];
    const inTown = map === world && place.town && !P.venueFloor && !P.venueSteps;
    let fighting = false, people = 0, closest = 0;
    for (const e of map.ents) {
      if (e.dead || e.dying || e.hidden || e.npcHunter) continue;
      if (!Number.isFinite(e.fx) || !Number.isFinite(e.fy)) continue;
      if (Math.abs(e.fx - P.fx) > 12 || Math.abs(e.fy - P.fy) > 12) { if (!measure) greeted.delete(e); continue; }
      const d = Math.hypot(e.fx - P.fx, e.fy - P.fy);
      if (e.chase > 0 || e.combat?.phase === 'chase') fighting = true;
      if (d > 9) { if (!measure) greeted.delete(e); continue; }
      if (inTown && e.npcLook && !e.venueFloor && !e.inst && !e.agg && sight(e)) {
        const weight = Math.min(1, (9 - d) / 6);
        people += weight;
        closest = Math.max(closest, weight);
      }
      if (measure || !['mon','guard','keeper','boss','farmwild','stock','estateanimal','fieldcat'].includes(e.kind)) continue;
      const id = Effects.voiceId(e);
      if (id) near.push({ e, id, d });
    }
    // Ignore the strongest single voice. The second person approaching
    // from the edge of hearing should contribute only a whisper.
    const crowd = fighting ? 0 : Math.min(1, (people - closest) / 4);
    if (measure) return crowd;
    emit('crowd', crowd);
    const nearby = near.sort((a, b) => a.d - b.d).slice(0, 4);
    for (const row of nearby) row.ready = host.primeVoice(row.id, Effects.reaction(row.e));
    if (fighting || map !== world || P.venueFloor || place.estate || place.camp) return;
    for (const {e, id, d, ready} of nearby) {
      if (!ready || d >= 4.5 || !e.rendered || greeted.has(e) || !sight(e)) continue;
      if (!['farmwild','estateanimal','fieldcat'].includes(e.kind) && !(e.kind === 'mon' && PREY[id])) continue;
      // Ambient birds follow daylight and habitat. Stock interactions and
      // combat still use the individual actor's voice.
      if (Effects.reaction(e)==='bird' || ['s2','s6','s7'].includes(id)) continue;
      greeted.add(e);
      emit('animal', id);
      break;
    }
  }
  function fieldPresentation(place, inside = false) {
    const calendar=environmentCalendar;
    if (!calendar || map!==world || place.estate || SeasonalEnvironment.settings().reducedEffects ||
        host.activePursuit?.()) return null;
    const {region,town}=place, {fx:x,fy:y}=P;
    const h=FieldSound.habitat(map,x,y,town,Hydrology);
    return {region,x,y,h,season:calendar.season,phase:calendar.phase,
      owner:host.birdOwner?.(),heard:host.birdHeard,familiar:host.familiarBird,
      light:1-environmentLight.night,weather:environmentAt(region),snow:environmentSnowAt(region),
      time:calendar.elapsedMs/1000,shelter:!!(inside||environmentExposure()||P.venueSteps)};
  }
  function placePresentation(dt){
    const place=locationFacts();if(!place)return;
    if(locked||document.hidden)return;
    nearbySounds(dt, place);
    if((waterWait-=dt)<=0){
      waterWait=.2;
      emit('field',fieldPresentation(place));
      emit('water',waterPresentation());
    }
    if((ambientWait-=dt)<=0){ambientWait=10+Math.random()*7;
      const ambient=roomPresentation(place);
      if(ambient)emit('ambient',ambient);
    }
  }
  function waterPresentation(inside = environmentRoom){
    const outside=map===world&&!P.venueFloor&&!P.venueSteps&&!inside;
    return outside?Hydrology.soundMix(map,P.fx,P.fy):null;
  }
  function roomPresentation(place){
    if(place.town || !(map.cave || map.dungeon || place.estate))return null;
    return map.cave?'cave':map.dungeon&&!map.hall?(map.r===1||map.r===2?'drip':map.r===7?'draft':'cave'):'draft';
  }
  // Sample the restored location without firing a greeting or moving any timers.
  function entryAmbience(){
    const place=locationFacts();if(!place)return null;
    environmentFrame(0);
    // The first roof fade has not yet updated environmentRoom.
    const inside=map===world && map.blds.some(b=>b.enter && buildingContainsPlayer(b));
    return {crowd:nearbySounds(0,place,true),water:waterPresentation(inside),
      field:fieldPresentation(place,inside),ambient:roomPresentation(place)};
  }
  function updateLocationLabel(checkBadge=true){
    const place=locked?null:locationFacts();
    const now=performance.now();
    // Floors, shops and private rooms inherit the surrounding geography.
    // Keep the pursuit warning independent of the short arrival label.
    if(place && (!place.estate||!lastPlace)){
      // Some public buildings (e.g. Brackwater's inn on stilts) reach
      // outside the street boundary. Both storeys belong to the same town.
      const cell=map===world&&P.y*world.w+P.x;
      const nearby=cell!==false&&(world.venueRoofs?.get(cell)||world.landmarkCells?.get(cell));
      const room=map===world&&(P.venueFloor?.building||P.venueSteps?.building||
        (nearby?.enter&&buildingContainsPlayer(nearby)&&nearby));
    const town=place.estate?place.region:!place.privateTown&&!room?.homesteadId&&room?.r;
      const id=town?'town:'+town:place.id;
      const name=town?host.regionName(town):place.name;
      if(id!==lastPlace){
        lastPlace=id;
        placeUntil=now+10000;
        locationName.textContent=name;
      }
    }
    const visible=!!place&&now<placeUntil;
    const chasing=!!place&&checkBadge&&!!host.activePursuit?.();
    if(locationName.hidden===visible)locationName.hidden=!visible;
    if(pursuitBadge.hidden===chasing)pursuitBadge.hidden=!chasing;
    if(locationLabel.hidden===(visible||chasing))locationLabel.hidden=!visible&&!chasing;
    const opacity=visible&&placeUntil-now<700?String((placeUntil-now)/700):'';
    if(locationName.style.opacity!==opacity)locationName.style.opacity=opacity;
  }
  function resetWorld(){
    pilgrimageBout=pilgrimageWatch=pilgrimageAmbient=null;
    boatGuide=null;
    pause();clearSceneControls();
    if(world?.chunks)ProjectedTerrain.release(world.chunks);
    for(const m of new Set([world,map]))if(m&&m.chunks){for(const c of m.chunks.values())c.width=c.height=0;m.chunks.clear();}
    if(world?.mini)world.mini.width=world.mini.height=0;
    if(adventurerView?.seaPlans?.size)cancelTravelerSeaPlans(adventurerView);
    adventurerView=roadDirections=null;
    fishingDisplayCache=fishingTargetsCache=fishingIceProbe=fishingMealCache=null;
    shoreArc=rangeHeading=rangeStroke=null;
    lastHumanFrame.clear();
    fieldCaptions.clear();
    for(const view of ridgeWindows.keys())dropRidgeWindow(view);
    ridgeRetryAt=0;
    terrainRetryAfter=0;
    world=null;map=null;P=null;lastPlace='';selectedNpc=null;near=null;labelTargets=[];GUIDE=null;GHOST=null;
    parts=[];flies=[];anims=[];floats=[];slashes=[];shots=[];bars=[];
  }
  function heroArt() {
    const appearance=host.app?.();
    return appearance ? dollSprite(appearance) : null;
  }
  function spr(kind, r) { if(kind.startsWith('camp_')){
    const id=kind.slice(5), dimensions=WildernessArt[id], file='camp/'+id.toLowerCase()+'.webp';
    if(!IMG[file])img(file);
    return artRect(file,[0,0,...dimensions]);
  } if(kind.startsWith('venue_')) { const art=venueProp(kind,r); return art.c ? art : null; } if ((typeof WorldArt !== 'undefined' && WorldArt.at[kind]) || (typeof CartographyArt !== 'undefined' && CartographyArt.at[kind])) return worldProp(kind); const key = kind + '|' + r, c = SC[key]; if (c && c.v === spriteArtVer(r)) return c.s; let s = artProp(kind, r); if (!s && XP[kind]) s = spr(XP[kind], r); else if (!s && kind.slice(0, 3) !== 'sc_' && kind.slice(0, 3) !== 'pi_' && kind.slice(0, 3) !== 'dj_') { const pk = { rock0: 'rock', rock1: 'rock', bush: 'rock', pillar: 'lamp', sign: 'board', fire: 'torch' }[kind] || kind; s = pk === 'flowers' || pk === 'bones' ? null : prop(pk, world ? world.pal[r] : map.pal[r], r, host.hue(r)); } SC[key] = { v: spriteArtVer(r), s }; return s; }
  function bldSpr(o) { if(!o.home){const painted=architectureScenery(o);if(painted)return painted;} if (o.v === artVer && o.s) return o.s; o.v = artVer; if (o.home) return o.s = homeSpr(o); if (!o.p) o.p = building(o.w, o.h, world.pal[o.r], o.r * 100 + o.x, o.sign); return o.s = o.p; }
  /* ---------- walk-in rooms: an enterable building fades out and its room is drawn in the same footprint ---------- */
  // Furniture per room, in tiles from the building's top-left. p: kit piece, x: centre column (may be fractional), y: row it stands on, s: tiles it blocks.
  const ROOMS = {
    tavern: { door: 3, fl: 'floor', wall: [['window', 1.3], ['banner', 4.4], ['lamp', 5.5]], rug: [3, 4.6],
      fur: [{ p: 'kegs', x: 1.5, y: 1, s: [[1, 1], [2, 1]] }, { p: 'hearth', x: 3, y: 1, s: [[3, 1]] }, { p: 'shelf', x: 5, y: 1, s: [[5, 1]] },
        { p: 'bar', x: 4.25, y: 3, s: [[4, 3]] }, { p: 'barend', x: 5.3, y: 3, s: [[5, 3]] }, { p: 'rtable', x: 1, y: 3, s: [[1, 3]] }, { p: 'stool', x: 2, y: 3 },
        { p: 'stool', x: 1, y: 4 }, { p: 'ltable', x: 1.5, y: 5, s: [[1, 5], [2, 5]] }], keep: [5, 2] },
    shop: { door: 3, fl: 'floor', wall: [['widewin', 2.5], ['pots', 4.2]], rug: null,
      fur: [{ p: 'shelf', x: 1, y: 1, s: [[1, 1]] }, { p: 'cupboard', x: 4, y: 1, s: [[4, 1]] }, { p: 'counter', x: 1.5, y: 2, s: [[1, 2], [2, 2]] }, { p: 'chest', x: 4, y: 3, s: [[4, 3]] }], keep: [2, 1] },
    bank: { door: 3, fl: 'flag', wall: [['window', 2.2], ['painting', 3.6], ['lamp', 4.6]], rug: [2.6, 3.6],
      fur: [{ p: 'cupboard', x: 1, y: 1, s: [[1, 1]] }, { p: 'strongbox', x: 4, y: 1, s: [[4, 1]] }, { p: 'bankctr', x: 1.5, y: 2, s: [[1, 2], [2, 2]] }, { p: 'chest', x: 4, y: 4, s: [[4, 4]] }], keep: [2, 1] } };
  // Called from town building: open the room's floor, keep its walls solid, block the furniture.
  function setRoom(m, o) { const R = ROOMS[o.slot]; if (!R) return; o.enter = 1; o.fa = 1; o.room = R; const at = (x, y) => (o.y + y) * m.w + o.x + x;
    for (let y = 1; y < o.h - 1; y++) for (let x = 1; x < o.w - 1; x++) m.solid[at(x, y)] = 0; m.solid[at(R.door, o.h - 1)] = 0;
    for (const f of R.fur) for (const [x, y] of f.s || []) m.solid[at(x, y)] = 1; }
  const kitPiece = n => { const rc = AD && AD.kit && AD.kit.k1[n]; return rc && have('kit/k1.webp') ? cut('kit/k1.webp', rc[0], rc[1], rc[2], rc[3]) : null; };
  // Tile a hi-res texture across a hi-res canvas region.
  function fillTex(c, tex, x0, y0, w, h, alignBottom) { const g2 = c.getContext('2d'); g2.save(); g2.beginPath(); g2.rect(x0, y0, w, h); g2.clip(); const oy = alignBottom ? y0 + h - Math.ceil(h / tex.height) * tex.height : y0; for (let y = oy; y < y0 + h; y += tex.height) for (let x = x0; x < x0 + w; x += tex.width) g2.drawImage(tex, x, y); g2.restore(); }
  let roomT = 0; const WALLH = 2.5;   // the back wall face, in tiles, standing on the room's top row
  function roomArt(o) { if (o.ra && o.ra.v === artVer) return o.ra; if (!have('kit/k1.webp')) { if (AD && AD.kit) img('kit/k1.webp'); return null; } const R = o.room, W = o.w * T * K, H = o.h * T * K;
    const fl = mk(W, H); fillTex(fl, kitPiece('t_' + R.fl), 0, 0, W, H); if (R.rug) { const rg = kitPiece('f_rug'); fl.getContext('2d').drawImage(rg, R.rug[0] * T * K + T * K / 2 - rg.width / 2, R.rug[1] * T * K - rg.height / 2); } fl.hr = 1;
    const wh = WALLH * T * K, wl = mk(W, wh), wg = wl.getContext('2d'); fillTex(wl, kitPiece('t_wall'), 0, 0, W, wh, true);
    const sg = wg.createLinearGradient(0, wh - T * K * .5, 0, wh); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.28)'); wg.fillStyle = sg; wg.fillRect(0, 0, W, wh);
    for (const [n, x] of R.wall) { const pc = kitPiece('w_' + n); if (pc) wg.drawImage(pc, x * T * K - pc.width / 2, wh - T * K * .55 - pc.height); }
    wl.hr = 1;
    const sw = 6 * K, sd = mk(sw, (o.h + WALLH - 1) * T * K); fillTex(sd, kitPiece('t_stone'), 0, 0, sd.width, sd.height); sd.hr = 1;
    const fh = 6 * K, fr = mk(W, fh); fillTex(fr, kitPiece('t_stone'), 0, 0, W, fh); fr.getContext('2d').clearRect(R.door * T * K, 0, T * K, fh); fr.hr = 1;
    return o.ra = { v: artVer, fl, wl, sd, fr }; }
  // Fade the building in or out as the hero crosses its footprint.
  function roomFade(o, dt) { if(o.indoor){o.inside=true;o.fa=0;return 0;} const inside = !!(P && (map === world || o.indoor) && buildingContainsPlayer(o)); if (!o.modular && o.inside != null && inside !== o.inside) emit('door', inside ? 'opening' : 'closing'); o.inside = inside; if(inside)environmentRoom=true; o.fa += ((inside ? 0 : 1) - o.fa) * Math.min(1, dt * 7); if (Math.abs(o.fa - (inside ? 0 : 1)) < .01) o.fa = inside ? 0 : 1; return o.fa; }
  function dress(e) {
    e.sv = entityArtVer(e);
    if (e.wk || e.ak) {
      if (e.hop && e.spr && !e.spr.l) e.spr.one = 1;
    } else if (e.kind === 'mon' || e.kind === 'guard' && e.inst?.dungeon || e.kind === 'keeper' ||
      e.kind==='corpse'&&(Dungeons.species[e.inst?.art]?.rating||WildernessMotionArt[e.inst?.tpl])) {
      e.spr = monSprite(e.inst?.art || e.inst?.lk || e.inst?.tpl || 'k'+e.r,true);
    } else if (e.kind === 'stock' || e.kind === 'guard') {
      e.spr = pastureHorse(e) ? null : monSprite(e.tpl,true);
    } else if (e.kind === 'boss') e.spr = bossSprite(e.r,true);
    if(e.kind==='farmplant'||(e.kind==='farmnursery'&&!e.teachingGarden&&!e.tradeRole)||e.kind==='farmplot'&&e.crop){
      const nursery=e.kind==='farmnursery';
      const legend=OutdoorEcology.species(e.crop)?.legend?.art;
      const c=legend?LandLegendArt.render(legend):MushroomView.specimen(e.crop)||FarmArt.render(nursery?'oats':e.crop,nursery?1:e.stage);
      e.obj=c?{c,ax:FarmArt.anchor[0],ay:FarmArt.anchor[1]}:null;
      e.objectScale=e.ecologyGround ? .25 : .29;
    }else if(e.kind==='farmwild'||e.kind==='fieldcat'||e.kind==='estateanimal')e.spr=pastureHorse(e)?null:monSprite(e.sprite,true);
    else if (e.kind === 'roadsign') e.obj = roadSignArt(e) || spr('road_sign',e.r);
    else if(e.kind==='stairs')e.obj=dungeonTravelArt(e)||spr(e.ok,e.r); else if (e.ok) e.obj = spr(e.ok, e.r); else if (e.kind === 'dlever') e.obj = dungeonArt('control',e.r); else if(e.kind==='dsecret')e.obj=dungeonClueArt(e,'landmark'); else if(e.kind==='dlore')e.obj=dungeonArt('lore',e.r); }
  // rings spreading on the water where the fish are

  const need = r => { if (AD && r >= 1 && r <= 8) packs(r).forEach(name=>img(name)); };
  const sit = (m, e, x, y) => { if (e.solid) { const o = e.y * m.w + e.x; if (m.occ.get(o) === e) m.occ.delete(o); m.occ.set(y * m.w + x, e); } e.x = x; e.y = y; };
  const addEnt = (m, e) => {
    e.fx = e.x; e.fy = e.y;
    if (e.dir == null) e.dir = 'f';
    if (e.solid == null) e.solid = 1;
    if(e.name==='Tamsin'||e.kind==='guide')e.tamsinArt=host.tamsinArt?.();
    const look = e.presentationLook || NpcAppearance.describe(['reid','tamsin'].includes(e.lessonRole)?{...e,kind:'folk'}:e);
    // Keep the original appearance seed when a street extra changes locations.
    if(streetResident(e))e.pokerOrigin={kind:e.kind,r:e.r,name:e.name,x:e.x,y:e.y};
    if (look) e.npcLook = { ...look, key: JSON.stringify(look) };
    m.ents.push(e);
    if (e.solid) m.occ.set(e.y * m.w + e.x, e);
    return e;
  };

  // Each packed rock painting has a 32 Ãƒâ€” 32 silhouette sampled from its alpha channel.
  // A bit marks a band where the mean opacity is at least 144/255.
  const ROCK_PROFILE_SIZE=32;
  const ROCK_PROFILES = {
    range1: [
      0x00010000,0x00010000,0x00038000,0x0007c000,0x000fe000,0x011ff280,0x03bfff80,0x03ffffc0,
      0x07ffffe0,0x0ffffff0,0x1ffffff8,0x3ffffffc,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x7ffffffe,
      0x7fffffff,0x7fffffff,0xfffffffe,0x7ffffffe,0x7ffffffe,0x3ffffffe,0x3ffffffc,0x3ffffffc,
      0x7ffffffe,0x7ffffffe,0x3ffffff8,0x3ffffff8,0x1fffffb8,0x00ffbf80,0x00fd8f00,0x00080600
    ],
    range2: [
      0x00000020,0x08000020,0x0e000060,0x0f0001f0,0x0f000bf0,0x1f800ff8,0x1fd01ff8,0x3ff43ffc,
      0x7ffe3ffc,0x7ffe3ffe,0xfffe7ffe,0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff,
      0xffffffff,0xffffffff,0xffffffff,0xffffffff,0x7fffffff,0x7ffffffe,0x7ffffffe,0xfffffffe,
      0xffffffff,0xfffffffc,0xfffffffe,0xffffe7fe,0xdff8e5fe,0x1760c0fe,0x06000038,0x00000000
    ],
    range3: [
      0x00000000,0x00010000,0x00038000,0x00038000,0x0007c000,0x0007c000,0x000ff000,0x001ff000,
      0x003ff800,0x007fff80,0x00ffff80,0x07ffffc0,0x07fffff0,0x0ffffff0,0x1ffffff8,0x3ffffffc,
      0x3ffffffe,0x7fffffff,0xffffffff,0xfffffffe,0xfffffffe,0x7ffffffe,0x7ffffffe,0x7fffffff,
      0xfffffffc,0x7ffffffc,0x7ffffff8,0x3fffffe0,0x07ffffe0,0x01ffffc0,0x003ffc00,0x00019800
    ],
    range4: [
      0x00000200,0x00000200,0x00100700,0x00380f80,0x003c3f80,0x007f7fe0,0x01fffff0,0x07fffff8,
      0x07fffffe,0x1ffffffe,0x3ffffffe,0x7fffffff,0x7ffffffe,0x7fffffff,0x7fffffff,0xffffffff,
      0x7ffffffe,0x7fffffff,0xffffffff,0xfffffffe,0x7ffffffe,0xfffffffe,0xfffffffe,0x7ffffffe,
      0x3ffffffc,0x2ffffefc,0x1fffff6a,0x1dbfff80,0x1d3ff780,0x007ff800,0x001f3800,0x00010000
    ],
    range5: [
      0x00000000,0x00018000,0x0003c000,0x002ff800,0x007ffe00,0x01ffff00,0x07ffffc0,0x0fffffe0,
      0x0ffffff0,0x3ffffffe,0x7ffffffc,0x7ffffffe,0x7fffffff,0xfffffffe,0x7ffffffc,0x7ffffffc,
      0x7ffffffe,0xfffffffe,0x7ffffffe,0x7fffffff,0x7ffffffe,0xfffffffc,0x1ffffffe,0x3fffffff,
      0x7ffffffe,0x1ffffffe,0x3ffffff0,0x3ffffff8,0x17fffff8,0x07ffff80,0x00df9f80,0x00180400
    ],
    range6: [
      0x00400000,0x00e00030,0x00f00470,0x03fc0ff8,0x0ffffffc,0x3ffffffe,0x7fffffff,0x7fffffff,
      0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xffffffff,0xfffffffe,0xfffffffe,0x7ffffffe,
      0xfffffffe,0xffffffff,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x1ffffffe,0x1fffffff,
      0x3ffffffc,0x1ffffff8,0x1ffffff8,0x03feff30,0x0238ff00,0x00307c00,0x00207800,0x00002000
    ],
    range7: [
      0x00000000,0x00200000,0x00200000,0x00380000,0x007c2000,0x007ef000,0x00fffa00,0x01ffff00,
      0x03ffffc0,0x0fffffe0,0x07ffffe0,0x07fffff8,0x0ffffffc,0x1ffffffe,0x3ffffffc,0x7ffffffc,
      0x7ffffff8,0x3ffffff8,0x7ffffffe,0x3ffffffe,0x3ffffff8,0x7ffffffc,0x5ffffffc,0x3ffffff8,
      0x7fffff38,0x0fbfff80,0x031fff20,0x003f1f00,0x007e1800,0x000d0400,0x00000000,0x00000000
    ],
    range8: [
      0x00018000,0x00038000,0x0007c000,0x000fe100,0x001fe380,0x077fffc0,0x07ffffc0,0x0fffffe0,
      0x1ffffff0,0x3ffffff8,0x7ffffff8,0xfffffff0,0x7ffffff8,0x7ffffffc,0x7ffffffe,0x7fffffff,
      0x7ffffffe,0x7ffffffe,0x7ffffffe,0xfffffffe,0x7ffffffc,0x3ffffffe,0x3fffffff,0x3ffffffc,
      0x7ffffffc,0x7ffffffc,0x7fffffe0,0x0ffffc60,0x01fff800,0x00dff000,0x000fe000,0x00008000
    ],
    range9: [
      0x00004000,0x00006000,0x0019e000,0x007df880,0x007ffd80,0x007fff80,0x00ffffc0,0x01ffffd0,
      0x05fffff0,0x0ffffff8,0x0ffffff8,0x0bfffffc,0x1ffffffe,0x3ffffffe,0x7ffffffe,0x7ffffffe,
      0xfffffffe,0xfffffffe,0x7ffffffe,0xfffffffe,0x7ffffffc,0x3ffffffc,0x3ffffffe,0x3ffffffe,
      0x3ffffffc,0x3ffffffc,0x3f7ffff0,0x3f7ffff0,0x007f7fe0,0x007e7fc0,0x00703c00,0x00200000
    ],
    range10: [
      0x00020000,0x00060000,0x001f3000,0x003ff000,0x003ff980,0x00fffff0,0x03fffff8,0x0ffffffc,
      0x1ffffffe,0x3ffffffe,0x3ffffffe,0xfffffffe,0x7fffffff,0x3ffffffe,0x7fffffff,0x3ffffffe,
      0x7fffffff,0xfffffffc,0xfffffffe,0x7ffffffe,0x3ffffffe,0x7ffffff0,0xfffffff8,0xfffffffc,
      0x6ffffffe,0x3ffffffe,0x7ffffffe,0x3bfefffc,0x07fcfff8,0x01fc27f0,0x01f805f0,0x00400040
    ],
    peak0: [
      0x00010000,0x00030000,0x00038000,0x000fc000,0x000fc000,0x001fc000,0x001ff000,0x003ff000,
      0x003ff800,0x003ffc00,0x00fffc00,0x00fffe00,0x00fffe00,0x01fffe00,0x01ffff00,0x03ffff80,
      0x03ffffe0,0x03ffffe0,0x07fffff8,0x07fffff8,0x0ffffffc,0x1ffffffc,0x1ffffffe,0x3ffffffe,
      0x7fffffff,0xfffffffe,0x7ffffffe,0x7ffffff0,0x1ffffff0,0x0ffffff0,0x0ffff800,0x00630000
    ],
    peak1: [
      0x00004000,0x0000e000,0x0001e000,0x0001e000,0x0003f000,0x000ff000,0x001ffc00,0x003ffc00,
      0x003ffe00,0x003ffe00,0x007fff00,0x00ffff00,0x03ffff00,0x03ffff80,0x07ffff80,0x07ffffc0,
      0x07ffffc0,0x0fffffe0,0x0ffffff0,0x1ffffff8,0x1ffffff8,0x1ffffffc,0x3ffffffc,0x7ffffffe,
      0xfffffffc,0xfffffffe,0xfffffffe,0x7fffffff,0x3ffffffc,0x0ffffff0,0x03ffffe0,0x000001c0
    ],
    peak2: [
      0x00000000,0x00180000,0x00180000,0x00180000,0x001c0000,0x003e0000,0x003f0000,0x003f0000,
      0x003f8000,0x007f8000,0x007f8000,0x007fe000,0x007fe000,0x00ffe000,0x01fff000,0x01fff400,
      0x03fffe00,0x03fffe80,0x03ffff80,0x07ffffc0,0x0fffffc0,0x0fffffc0,0x0fffffe0,0x1fffffe0,
      0x1ffffff8,0x3ffffffc,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x043ffffc,0x0017ffc0,0x00018000
    ],
    snowpeak0: [
      0x00010000,0x0003c000,0x0003e000,0x0003f000,0x0007f000,0x001ff000,0x001ff800,0x003ffc00,
      0x007ffe00,0x00fffe00,0x00ffff00,0x01ffff80,0x07ffffc0,0x07ffffc0,0x0ffffff0,0x1ffffff0,
      0x3ffffff0,0x7ffffff8,0x7ffffffc,0x7ffffffc,0x7ffffffe,0xfffffffe,0x3ffffffc,0x3ffffffe,
      0x7fffffff,0x7ffffffe,0x1ffffffc,0x0fffffe0,0x03ffffc0,0x01fffe00,0x01fff800,0x00308000
    ],
    snowpeak1: [
      0x00080000,0x000c0000,0x001e0000,0x003f0000,0x003fc000,0x007fe000,0x007ff000,0x00fff900,
      0x00fffb00,0x01ffff80,0x03ffffc0,0x03ffffc0,0x07ffffe0,0x0ffffff0,0x0ffffff0,0x0ffffff0,
      0x1ffffff8,0x1ffffff8,0x1ffffffc,0x3ffffffc,0x7ffffffc,0xfffffffe,0x7ffffffe,0x3fffffff,
      0x7ffffffe,0x1ffffffc,0x07fffff8,0x07ffff80,0x07ffff80,0x007ffe00,0x003fc000,0x000c0000
    ],
    ridge0: [
      0x06000000,0x0f000000,0x0fc00000,0x0fe00000,0x1ff80000,0x3ffe0000,0x7fff0000,0x7fffe000,
      0x7ffffe00,0x7fffff00,0x7fffffc0,0x7fffffe0,0x7ffffff0,0xfffffff8,0x7ffffffc,0x3ffffffe,
      0x0ffffffe,0x1fffffff,0x0ffffffe,0x0ffffff8,0x03fffff8,0x03fffffc,0x03fffffc,0x01ffffe0,
      0x00ffffe0,0x000fffe0,0x000fffc0,0x0003ff00,0x0003ff00,0x00007800,0x00007000,0x00006000
    ],
    ridge1: [
      0x00200000,0x00fc0000,0x03fe0000,0x1ffe0000,0x1fff8000,0x1fffc000,0x1fffe000,0x1fffe000,
      0x3ffff800,0x7ffffc00,0x7ffffe00,0x7ffffff0,0xfffffff0,0xfffffff0,0x7ffffff0,0x3ffffffc,
      0x7ffffffe,0x7fffffff,0x7fffffff,0x3ffffffe,0x3fffffff,0x2ffffffc,0x07fffff8,0x07fffffe,
      0x07fffffe,0x07fffffc,0x03fffff0,0x00ffffe0,0x007fffe0,0x007ffc00,0x001fe000,0x0001c000
    ],
    cliff: [
      0x000001f0,0x00003ffc,0x0007fffc,0x003ffffc,0x01fffffc,0x1ffffffc,0x7ffffffc,0x7ffffffe,
      0x7ffffffe,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x7ffffffe,0x7ffffffe,0xfffffffe,0xfffffffe,
      0xfffffffe,0xfffffffc,0x7ffffffe,0x7fffffff,0x7ffffffe,0x7ffffffe,0x7ffffff8,0x7ffffffc,
      0x7ffffff0,0x7ffffff0,0x7fffffe0,0x7fffffc0,0x7fffff00,0x7ffff000,0x7ffd8000,0x18c80000
    ],
    arch: [
      0x00000700,0x00003fe0,0x007e7ff0,0x00fffff0,0x0ffffff8,0x1ffffff8,0x1ffffff8,0x1ffffff0,
      0x3ffffff0,0x7ffffff0,0xfff83ff0,0xfff00ff8,0x7fe00ff8,0x7fc00ff8,0x7fc007f8,0x7fe007f8,
      0x7fe00ff8,0x7fe00ffc,0x7fe00ffc,0x7ff00ffc,0x7ff00ffe,0x7ff00ffe,0x7ff81ffe,0x7ffc3fff,
      0x7ffc7fff,0x7ffc7fff,0xfffc1ffe,0xfff00ff8,0x7ff00fd8,0x7fc00780,0x7fc00000,0x06000000
    ],
    boulders: [
      0x00300000,0x00fe0000,0x00ff8000,0x01ffe000,0x01ffe000,0x03fff000,0x03fff800,0x03fffc00,
      0x0ffffe00,0x0ffffe00,0x1fffff80,0x3fffffe0,0x3fffffe0,0x3fffffe0,0x3ffffff8,0x3ffffff8,
      0x3ffffffc,0x7ffffffe,0x3ffffffe,0x1ffffffe,0x1fffffff,0x7ffffffc,0x7ffffffe,0xfffffffe,
      0x7ffffff8,0x3ffffff0,0x7ffffff0,0x3fffffe0,0x3fffffc0,0x00fffe00,0x007ffe00,0x002c0000
    ],
  };
  const ROCK_HEIGHTS=[1.4,1.35,1.3,1.25,1.2,1.15,1.1,1.05];
  const TALL_SCENERY=/^(?:peak[0-2]|snowpeak[01]|ridge[01])$/;
  function rockSilhouette(m,{left,bottom,width,profile,flip},height,clearance=false){
    const top=bottom-height,cells=[];
    const covers=(column,v)=>v>=0&&v<1&&((profile[Math.floor(v*ROCK_PROFILE_SIZE)]>>>column)&1);
    for(let y=Math.max(0,Math.floor(top));y<Math.min(m.h,Math.ceil(bottom));y++){
      for(let x=Math.max(0,Math.floor(left));x<Math.min(m.w,Math.ceil(left+width));x++){
        if(clearance){
          const first=Math.max(0,Math.floor((x-left)/width*ROCK_PROFILE_SIZE));
          const last=Math.min(ROCK_PROFILE_SIZE-1,Math.ceil((x+1-left)/width*ROCK_PROFILE_SIZE)-1);
          const row=Math.max(0,Math.floor((y-top)/height*ROCK_PROFILE_SIZE));
          const end=Math.min(ROCK_PROFILE_SIZE-1,Math.ceil((y+1-top)/height*ROCK_PROFILE_SIZE)-1);
          let hit=false;
          for(let yy=row;yy<=end&&!hit;yy++)for(let xx=first;xx<=last;xx++){
            const bit=flip?ROCK_PROFILE_SIZE-1-xx:xx;
            if((profile[yy]>>>bit)&1){hit=true;break;}
          }
          if(hit)cells.push(y*m.w+x);
          continue;
        }
        for(const side of [.2,.5,.8]){
          const u=(x+side-left)/width;
          if(u<0||u>=1)continue;
          const column=Math.floor(u*ROCK_PROFILE_SIZE),bit=flip?ROCK_PROFILE_SIZE-1-column:column;
          if(covers(bit,(y+.5-top)/height)||covers(bit,(y+15/16-top)/height)){
            cells.push(y*m.w+x);
            break;
          }
        }
      }
    }
    return cells;
  }
  function protectedRockCell(m,i,reserved){
    return m.keep[i]||m.townPublic[i]||reserved.has(i)||m.occ.has(i)||[2,3,6,7,8].includes(m.t[i]);
  }
  function rockReservedCells(m){
    const cells=new Set(m.doorApproaches);
    const fixed=[...m.sites,...m.ents,...m.props.filter(prop=>prop.solid)];
    const points=Object.values(m.spots).filter(point=>Number.isInteger(point[0])&&Number.isInteger(point[1]));
    for(const [x,y] of [...points,...fixed.map(o=>[o.x,o.y])]){
      if(!Number.isInteger(x)||!Number.isInteger(y))continue;
      cells.add(y*m.w+x);
      for(const [dx,dy] of D4)cells.add((y+dy)*m.w+x+dx);
    }
    return cells;
  }
  function stampRock(m,cells,newSolids,paintedSolids){
    let stamped=false;
    for(const i of cells){
      if(m.keep[i]||m.solid[i])continue;
      m.solid[i]=1;
      newSolids?.add(i);
      paintedSolids?.add(i);
      stamped=true;
    }
    return stamped;
  }
  function rockPassages(m,{x,y,w,h}){
    const groups=new Uint16Array(w*h),queue=new Uint16Array(w*h);
    let group=0;
    for(let cell=0;cell<groups.length;cell++){
      if(groups[cell]||m.solid[(y+Math.floor(cell/w))*m.w+x+cell%w])continue;
      let head=0,tail=1;queue[0]=cell;groups[cell]=++group;
      while(head<tail){
        const at=queue[head++],cx=at%w,cy=Math.floor(at/w);
        for(const [dx,dy] of D4){
          const tx=cx+dx,ty=cy+dy,next=ty*w+tx;
          if(tx<0||tx>=w||ty<0||ty>=h||groups[next]||m.solid[(y+ty)*m.w+x+tx])continue;
          queue[tail++]=next;groups[next]=group;
        }
      }
    }
    return groups;
  }
  function fitRockHeights(m,mountains,newSolids,fixedRocks,reserved,paintedSolids){
    if(!mountains.length)return;
    const fixed=m.solid.slice(),owners=new Uint8Array(m.solid.length);
    // Preserve collision from buildings, water and the original, unscaled scenery.
    for(const i of newSolids)if(!m.keep[i]&&!fixedRocks.has(i))fixed[i]=0;
    for(const rock of mountains)for(const i of rock.cells)owners[i]++;
    for(const rock of mountains){
      // Allow local detours and require each existing passage to stay connected.
      const margin=4,x=Math.max(0,Math.floor(rock.left)-margin),y=Math.max(0,Math.floor(rock.bottom-rock.height*ROCK_HEIGHTS[0])-margin);
      const w=Math.min(m.w,Math.ceil(rock.left+rock.width)+margin)-x,h=Math.min(m.h,Math.ceil(rock.bottom)+margin)-y;
      const box={x,y,w,h},before=rockPassages(m,box),old=new Set(rock.cells);
      for(const factor of ROCK_HEIGHTS){
        const height=rock.height*factor;
        const cells=rockSilhouette(m,rock,height),next=new Set(cells);
        const added=cells.filter(i=>!old.has(i));
        if(rockSilhouette(m,rock,height,true).some(i=>protectedRockCell(m,i,reserved)))continue;
        const removed=rock.cells.filter(i=>!next.has(i));
        const opened=removed.filter(i=>m.solid[i]&&owners[i]===1&&!fixed[i]);
        const closed=added.filter(i=>!m.solid[i]);
        for(const i of opened)m.solid[i]=0;
        for(const i of closed)m.solid[i]=1;
        const after=rockPassages(m,box),mapped=new Uint16Array(before.length+1);
        const continuous=before.every((group,i)=>{
          if(!group||!after[i])return true;
          if(!mapped[group])mapped[group]=after[i];
          return mapped[group]===after[i];
        });
        if(!continuous){
          for(const i of opened)m.solid[i]=1;
          for(const i of closed)m.solid[i]=0;
          continue;
        }
        for(const i of removed)owners[i]--;
        for(const i of added)owners[i]++;
        for(const i of opened)paintedSolids.delete(i);
        for(const i of closed)paintedSolids.add(i);
        rock.cells=cells;
        if(rock.range)rock.art.h=height;
        else rock.art.raisedHeight=height;
        break;
      }
    }
  }

  // Keep render geometry out of save data. Resolve it lazily, after
  // permanent roads, entrances and cave landings have been fitted.
  const rockFootings=new WeakMap(),rockShapes=new Map(),rockCrests=new WeakMap();
  const rangeStone=[.34,.42,.32,.25];
  const visibleRockRelief=new Map();
  const rockReliefPatches=new Map(),freeRockPatches=[];
  const {side:rockPatchSide,pixels:rockPatchPixels,detail:rockPatchFine,
    gutter:rockPatchGutter,minDetail:rockPatchMinDetail}=MountainTerrain.reliefPatch;
  const rockPatchBinPad=rockPatchSide/(2*rockPatchMinDetail);
  let rockPatchPlan=MountainTerrain.reliefCache(0),nextRockPatchPlan=rockPatchPlan;
  let rockPatchBacking=rockPatchPlan.detail+2*rockPatchGutter;
  let rockPatchWidth=0,rockPatchHeight=0,rockPatchResized=0;
  let rockPatchScratch=null,rockPatchCoarse=null,rockPatchImage=null;
  let rockPatchStarted=0,rockPatchCold=0,rockPatchWarm=0,rockPatchPending=0,rockPatchDemand=0;
  let tallyPatchDemand=0,lastTallyPatchDemand=0,tallyPatchStableFrames=0;
  let rockPaddedBlits=0,rockDetailPasses=0,rockStoneFaceDraws=0,rockAuthoredPatches=0;
  let rockPatchClip=null;
  let rockPatchUnmeasured=false;
  let rockReliefFrame=0,rockReliefTriangles=0;
  let rockReliefCold=0,rockReliefWarm=0,rockReliefTextureDraws=0;
  // Fit the solid back slopes after named destinations and wildlife are
  // placed. Anchors remain independent for the world survey and save keys.
  function fitRidges(m,rocks,reserved){
    const stamps=[],w=m.w,overlaps=savedPlotGuard();
    for(const {art,range,left,width,bottom,height} of rocks){
      if(art.kind==='sc_arch'){
        // Reserve the whole aperture, including daylight between the legs.
        for(let y=Math.floor(bottom-height)-1;y<=bottom+1;y++)
          for(let x=Math.floor(left)-1;x<=left+width+1;x++)reserved.add(y*w+x);
      }
      if(!range&&!TALL_SCENERY.test(art.kind.slice(3)))continue;
      const cells=rockFootings.get(art).filter(i=>m.solid[i]);
      if(!cells.length)continue;
      const r=art.r||m.reg[(art.y-1)*w+art.x+Math.floor(art.w/2)]||1;
      art.joinedRidge=true;
      stamps.push({cells,r});
    }
    // Don't bury a generated encounter, resource, portal or arrival that
    // was placed after the original scenery pass.
    WildernessPopulation.reserveHomes(m.roaming,w,reserved);
    for(const anchors of [m.sites,m.terr,m.ents]){
      for(const {x,y} of anchors)reserved.add(y*w+x);
    }
    // routeStepClear needs both orthogonal neighbours for each diagonal,
    // including unpaved corners outside the surveyed road width.
    for(const {path} of m.worldRouteLedger.values()){
      for(let j=1;j<(path?.length||0);j++){
        const [x,y]=path[j-1],[u,v]=path[j];
        if(x===u||y===v)continue;
        reserved.add(x+v*w);
        reserved.add(u+y*w);
      }
    }
    const ridges=[];
    if(m.rockAudit)m.rockAudit.ridges=[];
    const open=i=>!m.solid[i]&&m.t[i]!==4;
    const free=i=>i>w&&i<m.t.length-w&&i%w>0&&i%w<w-1&&open(i)&&!m.o[i]&&
      [0,1,5,9].includes(m.t[i])&&!protectedRockCell(m,i,reserved)&&!m.rockTravelLandings.has(i)&&
      !m.regionalGradeCells.has(i)&&!m.regionalLanes.has(i)&&!m.pavedWallSteps?.has(i)&&
      !m.forageParcels.has(i)&&!m.pilgrimageCells?.has(i)&&!m.pilgrimageSiteCells?.has(i)&&
      !m.campDeck.has(i)&&!m.campSpawnCells.has(i)&&!m.fixedCampCells.has(i)&&
      !m.landmarkCells?.has(i)&&!m.measuredStairs.has(i)&&!overlaps(i%w,Math.floor(i/w));
    for(const {base,x,y,w:width,h,r} of MountainTerrain.ridgeGroups(stamps,w)){
      const added=m.rockAudit?[]:null;
      MountainTerrain.thickenRidge(base,w,free,open,i=>{
        m.solid[i]=1;
        m.forageReach[i]=0;
        added?.push(i);
      });
      const art={r,kind:'sc_ridge0',x:x-1,y,w:width+1,h:h+1,rockBase:y,joinedRidge:true};
      rockFootings.set(art,Uint32Array.from(base).sort());
      ridges.push(art);
      if(added)m.rockAudit.ridges.push({art,added});
    }
    // Gorge slopes already follow the fitted shoulders. Never thicken one
    // into a recovery ledge, boat lane or the swept edge of a route.
    for(const {base,x,y,w:width,h,r} of MountainTerrain.ridgeGroups(LivingChannels.gorgeStamps(m),w)){
      const art={r,kind:'sc_ridge0',x:x-1,y,w:width+1,h:h+1,rockBase:y,joinedRidge:true};
      rockFootings.set(art,Uint32Array.from(base).sort());
      ridges.push(art);
    }
    // Offshore trails already follow the surveyed rock footprint.
    for(const {art,cells} of m.livingIslands?.ridges||[]){
      rockFootings.set(art,cells);
      ridges.push(art);
    }
    m.ridgeIndex=MountainTerrain.indexRanges(ridges);
  }

  function ridgeLayers(list,x0,y0,x1,y1){
    const {project}=tallyView;
    // The highest crest rises six tiles above its anchor. Cull by the
    // indexed ground bounds before allocating a footing or drawing paths.
    const margin=8;
    for(const art of MountainTerrain.visibleRanges(world.ridgeIndex,x0-1,y0-1,x1+margin,y1+margin)){
      if(art.x+art.w<x0-1||art.y<y0-1||art.x>x1+margin||art.y-art.h>y1+margin)continue;
      const shape=rockFooting(art);
      if(!shape)continue;
      const [x,y]=project((shape.back+shape.lo-1)/2,(shape.back-shape.lo+1)/2,0);
      const width=(shape.hi-shape.lo+2)*T,height=(shape.front-shape.back)*T/2;
      const rise=MountainTerrain.reliefStyles[art.r].rise;
      if(x>vw+10||x+width< -10||y-rise>vh+10||y+height< -10)continue;
      // A stable key for the entire rock group. Neither the player nor
      // the order in which adjacent prop anchors enter view moves a peak.
      list.push([shape.back-.01,null,g=>{
        const view=rockReliefView(shape);
        paintReliefSkin(g,x,y,width,height,view);
      }]);
    }
  }

  function rockFooting(art) {
    const stamped=rockFootings.get(art);
    if(!stamped)return null;
    if(rockShapes.has(stamped))return rockShapes.get(stamped);
    const cells=stamped.filter(i=>world.solid[i]);
    const shape=MountainTerrain.contact(cells,world.w);
    if(!shape)return null;
    // Each rectangle stays inside opaque stone on the packed source.
    // The arch has daylight in its middle and peak2 has a narrow spire.
    shape.stone=art.kind==='sc_arch'?[.71,.25,.12,.15]:
      art.kind==='sc_peak2'?[.40,.56,.20,.14]:rangeStone;
    shape.material=art.kind?MountainTerrain.regions[art.r].art[0]:art.k;
    shape.art=art;
    // Keep the authored aperture on the arch. Every other fitted rock
    // gets the same terrain treatment, including isolated peaks and cliffs.
    if(art.kind!=='sc_arch'){
      const x=art.x+Math.floor((art.w||0)/2),y=art.y-Number(!art.kind);
      shape.reliefRegion=art.r||world.reg[y*world.w+x]||1;
    }
    const path=new Path2D();
    for(let j=0;j<cells.length;j++){
      const i=cells[j],x=i%world.w,y=Math.floor(i/world.w);
      let span=1;
      while(j+1<cells.length&&cells[j+1]===i+span&&x+span<world.w){j++;span++;}
      const u=(x-y-shape.lo+1)*T,v=(x+y-shape.back)*T/2;
      path.moveTo(u,v);path.lineTo(u+span*T,v+span*T/2);
      path.lineTo(u+(span-1)*T,v+(span+1)*T/2);path.lineTo(u-T,v+T/2);
      path.closePath();
    }
    // Follow exposed tile edges with irregular pieces of the local rock.
    // Keep rear ledges below the crest. Group neighbouring edges so that
    // each small patch uses one continuous, near-native texture sample.
    const ledges=new Map(),lip=shape.reliefRegion?null:new Path2D();
    for(const i of shape.reliefRegion?[]:cells){
      const x=i%world.w,y=Math.floor(i/world.w);
      let exposed=false;
      for(const [dx,dy] of D4){
        if(world.solid[i+dx+dy*world.w])continue;
        exposed=true;
        const col=x-y+(dx-dy)*.5,depth=x+y+1+(dx+dy)*.5;
        const near=depth>=MountainTerrain.frontDepth(shape,col);
        const u=(col-shape.lo+1)*T,v=(depth-shape.back)*T/2;
        const key=(Math.floor(u/64)*256+Math.floor(v/32))*2+Number(near);
        let ledge=ledges.get(key);
        if(!ledge){
          ledge={near,path:new Path2D(),x:Math.floor(u/64)*64-10,y:Math.floor(v/32)*32-22,
            a:hash(x,y,73),b:hash(x,y,32)};
          ledges.set(key,ledge);
        }
        const edge=ledge.path;
        const slope=(dy-dx)*(dx+dy)*.5;
        // Consecutive ledges meet at the same sample, including at turns.
        // Break the toe by less than the swept foot's clearance.
        for(let k=-8;k<=8;k+=2){
          const offset=hash(u+k,v+k*slope,127);
          const foot=v+k*slope+.25+offset*1.55;
          if(k===-8){edge.moveTo(u+k,foot);lip.moveTo(u+k,foot);}
          else {edge.lineTo(u+k,foot);lip.lineTo(u+k,foot);}
        }
        for(let k=8;k>=-8;k-=4){
          const rise=3+hash(u+k,v+k*slope,63)*6;
          edge.lineTo(u+k*(1-rise/16),v+k*slope-rise);
        }
        edge.closePath();
      }
      // The raised ledge and its outline can project past the tile edge.
      // Keep them inside the footing wherever the neighboring ground is a route.
      if(exposed&&!shape.travelEdge)shape.travelEdge=rockNearRoad(world,x,y,3);
    }
    shape.ledges=[...ledges.values()];
    shape.lip=lip;
    shape.path=path;
    if(shape.reliefRegion)shape.reliefCells=cells;
    if(rockShapes.size>=96)rockShapes.delete(rockShapes.keys().next().value);
    rockShapes.set(stamped,shape);
    return shape;
  }

  const rockRoad=t=>t===2||t===3||t===6||t===7||t===8;
  const rockTravelCell=(m,i)=>rockRoad(m.t[i])||m.rockTravelLandings?.has(i);
  function rockNearRoad(m,x,y,margin) {
    // Cover the ledge height and the projection of nearby raised road decks.
    for(let b=Math.max(y-margin,0);b<=Math.min(y+margin,m.h-1);b++){
      for(let a=Math.max(x-margin,0);a<=Math.min(x+margin,m.w-1);a++){
        if(rockTravelCell(m,b*m.w+a))return true;
      }
    }
    return false;
  }

  function rockPublicElevation(m,x,y) {
    if(x<0||x>=m.w||y<0||y>=m.h)return null;
    const cell=y*m.w+x;
    if(!rockTravelCell(m,cell))return null;
    return regionalElevation(m,x,y)*TALLY_METRE;
  }

  function rockCrest(shape,h,rx,ry) {
    if(rockCrests.has(shape.art))return rockCrests.get(shape.art);
    const grade=regionalElevation(world,rx-.5,ry-.5)*TALLY_METRE;
    const crest=MountainTerrain.fitCrest(shape,T,h,(x,y)=>{
      const elevation=rockPublicElevation(world,x,y);
      return elevation==null?null:elevation-grade;
    });
    rockCrests.set(shape.art,crest);
    return crest;
  }

  function rockReliefClearance(shape,style) {
    // Project open route diamonds into a few-pixel-wide strip. Merge
    // vertically overlapping intervals before making the clip, including
    // on graded roads. The wall can rise wherever the strip is clear.
    const step=4,pad=1.65,width=(shape.hi-shape.lo+2)*T;
    const height=(shape.front-shape.back)*T/2;
    const columns=Array.from({length:Math.ceil(width/step)},()=>[]);
    const rows=new Map(),lines=new Map();
    let left=world.w,right=0,top=world.h,bottom=0;
    const mark=(map,k,v)=>{
      const limits=map.get(k);
      if(limits){limits[0]=Math.min(limits[0],v);limits[1]=Math.max(limits[1],v);}
      else map.set(k,[v,v]);
    };
    for(const cell of shape.reliefCells){
      const x=cell%world.w,y=Math.floor(cell/world.w);
      left=Math.min(left,x);right=Math.max(right,x);
      top=Math.min(top,y);bottom=Math.max(bottom,y);
      mark(rows,y,x);mark(lines,x,y);
    }
    const rock=shape.art,rx=rock.kind?rock.x+.5:rock.x+rock.w/2;
    const ry=rock.kind?rock.rockBase:rock.y;
    const grade=regionalElevation(world,rx-.5,ry-.5)*TALLY_METRE;
    const reach=Math.ceil(style.rise/T)+4;
    const between=(v,bounds)=>bounds&&v>bounds[0]&&v<bounds[1];
    let hits=0;
    for(let y=Math.max(0,top-reach);y<=Math.min(world.h-1,bottom+3);y++){
      for(let x=Math.max(0,left-reach);x<=Math.min(world.w-1,right+3);x++){
        const i=y*world.w+x;
        if(world.solid[i])continue;
        const gap=world.forageReach?.[i]&&(between(x,rows.get(y))||between(y,lines.get(x)));
        if(!gap&&!rockTravelCell(world,i))continue;
        const u=(x-y-shape.lo+1)*T,v=(x+y+1-shape.back)*T/2+grade;
        const first=Math.max(0,Math.floor((u-T-pad)/step));
        const last=Math.min(columns.length-1,Math.floor((u+T+pad)/step));
        if(last<first)continue;
        const z=regionalElevation(world,x,y)*TALLY_METRE;
        let low=z,high=z;
        if(z||world.regionalLanes?.has(i)||world.regionalGrade?.has(i)){
          for(const dx of [-.5,.5])for(const dy of [-.5,.5]){
            const height=regionalElevation(world,x+dx,y+dy)*TALLY_METRE;
            low=Math.min(low,height);high=Math.max(high,height);
          }
        }
        for(let j=first;j<=last;j++){
          const side=Math.max(0,j*step-u,u-(j+1)*step);
          const half=Math.max(0,T-side)/2+pad;
          const upper=v-half-high,lower=v+half-low;
          if(lower< -style.rise||upper>height)continue;
          columns[j].push([upper,lower]);
          hits++;
        }
      }
    }
    if(!hits)return null;
    const clip=new Path2D();
    for(let j=0;j<columns.length;j++){
      const merged=[],x=j*step,w=Math.min(step,width-x);
      for(const [a,b] of columns[j].sort((p,q)=>p[0]-q[0])){
        if(merged.length&&a<=merged.at(-1)[1]){
          const last=merged.at(-1);
          last[1]=Math.max(last[1],b);
        }else merged.push([a,b]);
      }
      columns[j]=merged;
      let y=-style.rise-2;
      for(const [a,b] of merged){
        if(a>y)clip.rect(x,y,w,a-y);
        y=Math.max(y,b);
      }
      if(y<height+2)clip.rect(x,y,w,height+2-y);
    }
    const weathered=shape.reliefRegion===1||shape.reliefRegion===7;
    const edgeVariation=u=>{
      const across=(u+(shape.lo-1)*T)/24;
      const i=Math.floor(across),t=across-i;
      const a=hash(i,shape.back,271),b=hash(i+1,shape.back,271);
      return a+(b-a)*t*t*(3-2*t);
    };
    const stripRoom=(j,v)=>{
      let room=Infinity;
      for(const [a,b] of columns[j]){
        if(a>v)break;
        room=Math.min(room,Math.max(0,v-b-pad));
      }
      return room;
    };
    const easeRise=(rise,room,taper)=>{
      if(room===0)return 0;
      const ease=Math.min(room,taper);
      const onset=room-ease;
      if(rise<=onset)return rise;
      return onset+ease*(1-Math.exp(-(rise-onset)/ease));
    };
    const neighborRise=(j,v,rise,local,taper,setback)=>{
      let result=local;
      for(const [a,b] of columns[j]){
        if(a>=v)break;
        const room=Math.max(0,v-b-pad)+setback;
        const reduced=easeRise(rise,room,taper);
        if(reduced>=local)continue;
        // Blend in the adjacent strip's effect beyond its upper edge.
        // Entering an adjacent strip should not cut a ledge into this one.
        const t=Math.min(1,(v-a)/step);
        result=Math.min(result,local+(reduced-local)*t*t*(3-2*t));
      }
      return result;
    };
    const limit=(x,y,rise)=>{
      const u=(x-y-shape.lo+1)*T,v=(x+y-shape.back)*T/2;
      const j=Math.max(0,Math.min(columns.length-1,Math.floor(u/step)));
      const taper=8+2*Math.cos((x+y)*.65)+(weathered?7*edgeVariation(u):0);
      const local=easeRise(rise,stripRoom(j,v),taper);
      if(!weathered||local===0)return local;
      // The adjacent strips can lower a shoulder before it reaches the
      // route. Keep the center strip's cap and the protected intervals.
      const left=j>0?neighborRise(j-1,v,rise,local,taper,1+Math.max(0,u-j*step)):local;
      const right=j+1<columns.length?neighborRise(j+1,v,rise,local,taper,1+Math.max(0,(j+1)*step-u)):local;
      return Math.min(left,right);
    };
    const room=(x,y)=>{
      const j=Math.floor(x/step);
      return j>=0&&j<columns.length&&!columns[j].some(([a,b])=>y>=a&&y<=b);
    };
    const roomForStone=(x,y,w,h)=>{
      const last=Math.floor((x+w)/step);
      for(let j=Math.floor(x/step);j<=last;j++){
        if(!columns[j]||columns[j].some(([a,b])=>y<=b&&y+h>=a))return false;
      }
      return true;
    };
    const coverage=(x,y)=>{
      const j=Math.floor(x/step);
      if(j<0||j>=columns.length)return 0;
      // Only the rock side of an interval can feather. The travel mask
      // itself stays fully transparent, including at either edge.
      const margin=weathered?3.2+4*edgeVariation(x):2.6;
      const reach=Math.ceil(margin/step);
      let fade=margin;
      for(let k=Math.max(0,j-reach);k<=Math.min(j+reach,columns.length-1);k++){
        const dx=Math.max(0,k*step-x,x-(k+1)*step);
        for(const [a,b] of columns[k]){
          if(k===j&&y>=a&&y<=b)return 0;
          const dy=Math.max(0,a-y,y-b);
          fade=Math.min(fade,dx+dy);
        }
      }
      const f=fade/margin;
      return f*f*(3-2*f);
    };
    return {clip,limit,room,roomForStone,coverage,strips:columns.length,
      intervals:columns.reduce((n,spans)=>n+spans.length,0)};
  }

  function rockReliefView(shape) {
    let view=visibleRockRelief.get(shape);
    if(!view){
      const style=MountainTerrain.reliefStyles[shape.reliefRegion];
      const clearance=rockReliefClearance(shape,style);
      const worldX=(shape.lo-1)*T,worldY=shape.back*T/2;
      const patchWidth=Math.ceil((shape.hi-shape.lo+2)*T/rockPatchSide);
      view={shape,style,clearance,patchWidth,worldX,worldY,region:shape.reliefRegion,slots:new Map()};
      visibleRockRelief.set(shape,view);
    }
    view.frame=rockReliefFrame;
    return view;
  }

  function rockReliefPaths(view) {
    const cached=view.mesh||view.transient;
    if(cached){rockReliefWarm++;return cached;}
    const {shape,style,clearance,patchWidth,worldX,worldY}=view;
    const skin=new Path2D(),shoulder=new Path2D();
    const project=([x,y,z])=>[(x-y)*T-worldX,(x+y)*T/2-worldY-z];
    const add=(path,vertices)=>{
      if(vertices.length<3)return;
      const points=vertices.map(project);
      const area=points.reduce((sum,[x,y],i)=>{
        const [a,b]=points[(i+1)%points.length];
        return sum+x*b-y*a;
      },0);
      if(area<0)points.reverse();
      path.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
      path.closePath();
    };
    const inset=(points,threshold)=>{
      const out=[];
      for(let i=0;i<points.length;i++){
        const a=points[i],b=points[(i+1)%points.length];
        const inside=a[3]>=threshold,next=b[3]>=threshold;
        if(inside)out.push(a);
        if(inside===next)continue;
        const f=(threshold-a[3])/(b[3]-a[3]);
        out.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2]),threshold]);
      }
      return out;
    };
    let triangles=0;
    const length=shape.reliefCells.length,vertices=new Float32Array(length*(length<=24?32:8)*18);
    const bins=new Map();
    MountainTerrain.reliefMesh(shape.reliefCells,world.w,shape.reliefRegion,T,(a,b,c)=>{
      const points=[a,b,c];
      const offset=triangles++*18,projected=points.map(p=>MountainTerrain.reliefVertex(p,shape,T));
      for(let j=0;j<projected.length;j++)vertices.set(projected[j],offset+j*6);
      const left=Math.floor((Math.min(...projected.map(p=>p[0]))-rockPatchBinPad)/rockPatchSide);
      const right=Math.floor((Math.max(...projected.map(p=>p[0]))+rockPatchBinPad)/rockPatchSide);
      const top=Math.floor((Math.min(...projected.map(p=>p[1]))-rockPatchBinPad)/rockPatchSide);
      const bottom=Math.floor((Math.max(...projected.map(p=>p[1]))+rockPatchBinPad)/rockPatchSide);
      for(let y=top;y<=bottom;y++)for(let x=Math.max(0,left);x<=Math.min(right,patchWidth-1);x++){
        const key=y*patchWidth+x;
        let indices=bins.get(key);
        if(!indices)bins.set(key,indices=[]);
        indices.push(offset);
      }
      add(skin,points);
      const toe=inset(points,.28);
      add(shoulder,toe);
    },clearance?.limit);
    const detail=rockStoneFaceDetail(view,vertices,triangles,bins,inset);
    const entry={skin,shoulder,triangles,vertices,bins,detail};
    // Charge geometry only for the active view. Oversized or additional
    // pieces remain drawable and are released at the end of this draw.
    if(rockReliefTriangles+triangles<=18000){
      view.mesh=entry;
      rockReliefTriangles+=triangles;
    }else view.transient=entry;
    rockReliefCold++;
    return entry;
  }

  // Interior face crops. The limestone pieces are coordinates in sc.webp.
  // The snowy pieces are portions of individual faces in U04.
  const limestoneFaces=[[664,349,114,72],[720,341,79,65],[239,634,100,135],
    [48,643,114,73],[83,654,87,72]];
  // Broader native sections of the two low ridge paintings and the cliff.
  // Opaque rock edges retain their original relief and mineral detail.
  const limestoneLedges=[[629,328,175,120],[28,631,175,128],
    [235,630,115,147],[655,348,149,106],[46,646,148,117]];
  const snowFaces=[[271,141,86,112],[366,177,94,109],[562,293,92,119],
    [683,265,93,107],[752,209,89,122],[476,341,93,111]];

  function rockFaceBands(w,h,phase,ice) {
    const bands=ice?[[1,.18],[.71,.49]]:[[1,.16],[.78,.43]];
    return bands.map(([scale,opacity],band)=>{
      const contour=[];
      for(let i=0;i<8;i++){
        const angle=(i+.3*hash(i,phase,462))*Math.PI/4;
        const radius=.36+.13*hash(i,phase,469);
        const lean=(hash(phase,band,472)-.5)*band*.051;
        contour.push([(Math.cos(angle)*radius*scale+lean)*w,Math.sin(angle)*radius*h*scale]);
      }
      const path=new Path2D();
      const last=contour.at(-1);
      path.moveTo((last[0]+contour[0][0])*.5,(last[1]+contour[0][1])*.5);
      for(let i=0;i<contour.length;i++){
        const [x,y]=contour[i],[a,b]=contour[(i+1)%contour.length];
        path.quadraticCurveTo(x,y,(x+a)*.5,(y+b)*.5);
      }
      path.closePath();
      return {path,opacity};
    });
  }

  function limestoneLedgeBands(w,h,phase) {
    // Fractured shoulders have long tilted tops and abrupt broken ends.
    // Never use the rounded material swatch for these native ledges.
    const corners=[[-.49,.07],[-.40,-.22],[-.21,-.35],[-.03,-.26],
      [.18,-.43],[.35,-.30],[.49,-.12],[.37,.26],[.17,.44],
      [-.06,.32],[-.24,.45],[-.42,.28]];
    return [[1,.18],[.80,.63]].map(([scale,opacity],band)=>{
      const outline=corners.map(([a,b],i)=>{
        const dx=(hash(i,phase,624)-.5)*.09;
        const dy=(hash(i,phase,635)-.5)*.11;
        return [(a+dx)*w*scale,((b+dy)*scale-band*.023)*h];
      });
      const path=new Path2D(),last=outline.at(-1);
      path.moveTo((last[0]+outline[0][0])*.5,(last[1]+outline[0][1])*.5);
      for(let i=0;i<outline.length;i++){
        const [x,y]=outline[i],[a,b]=outline[(i+1)%outline.length];
        path.quadraticCurveTo(x,y,(x+a)*.5,(y+b)*.5);
      }
      path.closePath();
      return {path,opacity};
    });
  }

  function limestoneFront(view,x) {
    const depth=MountainTerrain.frontDepth(view.shape,x/T+view.shape.lo-1);
    return Number.isFinite(depth)?(depth-view.shape.back)*T/2:NaN;
  }

  function bakeLimestoneFace(g,view,x,y,detail) {
    const source=img('sc.webp');
    if(!source.ok)return false;
    const sharp=detail>rockPatchFine;
    const scale=detail/rockPatchSide,pitch=sharp?45:76,w=sharp?67:142,h=sharp?71:160;
    // Lay several overlapping interior faces along the real shoulder.
    // They are world-stable; the raster patch edge is only a sampling crop.
    const first=Math.floor((view.worldX+x-w/2-15)/pitch);
    const last=Math.floor((view.worldX+x+rockPatchSide+w/2+15)/pitch);
    let painted=false;
    g.save();
    g.globalCompositeOperation='source-atop';
    g.imageSmoothingEnabled=true;
    g.translate(rockPatchGutter-x*scale,rockPatchGutter-y*scale);
    g.scale(scale,scale);
    for(let column=first;column<=last;column++){
      const offset=(hash(column,view.shape.back,525)-.5)*22;
      const center=(column+.5)*pitch+offset-view.worldX;
      const bound=(view.shape.hi-view.shape.lo+2)*T;
      const sample=Math.max(T,Math.min(bound-T,center));
      const front=limestoneFront(view,sample);
      if(!Number.isFinite(front))continue;
      const west=limestoneFront(view,sample-16),east=limestoneFront(view,sample+16);
      const slope=Number.isFinite(west+east)?Math.min(.46,Math.max(-.46,(east-west)/32)):0;
      const rows=sharp?3:1;
      for(let row=0;row<rows;row++){
        const top=front-h*(.84+row*.64)+(hash(column,row+view.shape.back,537)-.5)*row*11;
        if(top>y+rockPatchSide+20||top+h<y-20)continue;
        const id=Math.floor(hash(column,view.shape.back+row,532)*limestoneFaces.length);
        const [sx,sy,sw,sh]=limestoneFaces[id];
        g.save();
        g.translate(center+(row%2)*pitch*.46,top+h*.5);
        g.transform(1,slope*.68,0,1,0,0);
        // Keep RGB inside the existing feathered rock alpha. The finer
        // backing uses smaller overlapping pieces near their native scale.
        const phase=(column*41+row*79+view.shape.back)|0;
        for(const {path,opacity} of rockFaceBands(w,h,phase,false)){
          g.clip(path);
          g.globalAlpha=opacity*(sharp?.52:.31);
          g.drawImage(source.im,sx,sy,sw,sh,-w/2,-h/2,w,h);
        }
        g.restore();
        painted=true;
      }
    }
    g.restore();
    return painted;
  }

  function rockStoneFaceDetail(view,vertices,triangles,bins,inset) {
    const {shape,worldX,worldY,region,clearance,patchWidth}=view;
    if(!usesNativeRockDetail(region)||shape.reliefCells.length<=24)return null;
    const width=(shape.hi-shape.lo+2)*T;
    const ice=region===7,faces=(ice?snowFaces:limestoneLedges).length;
    // Tally ledges follow consistent world columns instead of picking a
    // few positions per range; a camera crossing a wide ridge keeps seeing
    // native stone without changing any ledge's source or location.
    const first=Math.floor(hash(worldX,worldY,441)*faces);
    const pitch=96;
    const phase=Math.floor(hash(worldX,worldY,647)*pitch);
    const start=Math.floor((worldX+phase)/pitch);
    const slots=ice?2:Math.max(1,Math.ceil((worldX+width+phase)/pitch)-start);
    const panels=Array.from({length:slots},(_,i)=>{
      const seed=471+i*11;
      const target=ice?width*((i?.66:.34)+(hash(worldX,worldY,seed)-.5)*.12):
        (i+start+.5)*pitch-phase-worldX+(hash(i+start,worldY,seed)-.5)*12;
      const crop=ice?(first+i*(1+Math.floor(hash(worldX,worldY,seed+2)*(faces-1))))%faces:(first+i*2)%faces;
      const w=(ice?41:65)+(ice?10:13)*hash(worldX,worldY,seed+3);
      const h=w*(ice?1.05+.38*hash(worldX,worldY,seed+4):.65+.19*hash(worldX,worldY,seed+4));
      const angle=(hash(worldX,worldY,seed+6)-.5)*(ice?.32:.31);
      const c=Math.cos(angle),s=Math.abs(Math.sin(angle));
      const reachX=(w*c+h*s)*.49,reachY=(h*c+w*s)*.49;
      const contourSeed=(Math.imul(worldX,37)+worldY+i*511)|0;
      return {target,crop,w,h,angle,phase:contourSeed,reachX,reachY,score:Infinity,x:0,y:0,fit:1};
    });
    for(let at=0;at<triangles*18;at+=18){
      const d=(vertices[at+3]+vertices[at+9]+vertices[at+15])/3;
      if(d<(ice?.68:.43))continue;
      const x=(vertices[at]+vertices[at+6]+vertices[at+12])/3;
      const y=(vertices[at+1]+vertices[at+7]+vertices[at+13])/3;
      const panel=panels[ice?Number(x>=width*.5):Math.floor((worldX+x+phase)/pitch)-start];
      if(!panel)continue;
      const front=ice?y:limestoneFront(view,x);
      const distance=Number.isFinite(front)?Math.abs(front-panel.h*.43-y):100;
      const offset=Math.abs(x-panel.target)-Math.min(2,d)*(ice?13:6)+(ice?0:distance*1.25);
      if(offset-23>=panel.score)continue;
      // Stay outside the broader terrain fade as well as the travel mask.
      for(const fit of [1,.83,.70]){
        const score=offset-23*fit;
        if(score>=panel.score)break;
        const edgeGuard=ice?1:.64;
        const rx=panel.reachX*fit*edgeGuard+8,ry=panel.reachY*fit*edgeGuard+8;
        if(clearance&&!clearance.roomForStone(x-rx,y-ry,2*rx,2*ry))continue;
        panel.x=x;
        panel.y=y;
        panel.fit=fit;
        panel.score=score;
        break;
      }
    }
    const placed=panels.filter(panel=>Number.isFinite(panel.score)).map(({x,y,w,h,angle,crop,phase,fit})=>{
      w*=fit;
      h*=fit;
      return {x,y,w,h,angle,crop,bands:ice?rockFaceBands(w,h,phase,true):limestoneLedgeBands(w,h,phase)};
    });
    if(!placed.length)return null;
    // Collect just the mesh triangles under a possible panel. The narrow
    // depth mask cannot tint transparent rubble or paint a shape's outline.
    const candidates=new Set();
    for(const {x,y,w,h} of placed){
      const reach=Math.max(w,h)*.61;
      for(let row=Math.floor((y-reach)/rockPatchSide);row<=Math.floor((y+reach)/rockPatchSide);row++){
        for(let col=Math.max(0,Math.floor((x-reach)/rockPatchSide));col<=Math.min(patchWidth-1,Math.floor((x+reach)/rockPatchSide));col++){
          for(const at of bins.get(row*patchWidth+col)||[])candidates.add(at);
        }
      }
    }
    const mask=new Path2D();
    for(const at of candidates){
      const points=[0,6,12].map(k=>[vertices[at+k],vertices[at+k+1],0,vertices[at+k+3]]);
      const inside=inset(points,ice?.64:.47);
      if(inside.length<3)continue;
      const area=inside.reduce((sum,[x,y],i)=>{
        const [a,b]=inside[(i+1)%inside.length];
        return sum+x*b-y*a;
      },0);
      if(area<0)inside.reverse();
      mask.moveTo(inside[0][0],inside[0][1]);
      for(let i=1;i<inside.length;i++)mask.lineTo(inside[i][0],inside[i][1]);
      mask.closePath();
    }
    return {mask,panels:placed};
  }

  function rockReliefScree(shape,project,clearance) {
    const shadow=new Path2D(),face=new Path2D(),light=new Path2D(),stones=[];
    const fragment=(path,points)=>{
      path.moveTo(...points[0]);
      for(let i=1;i<points.length;i++)path.lineTo(...points[i]);
      path.closePath();
    };
    const count=shape.reliefCells.length,w=world.w,chance=Math.min(.9,135/count);
    const limestone=shape.reliefRegion===1;
    const rockAtlas=limestone||shape.reliefRegion===7?AD?.obj?.[shape.reliefRegion]:null;
    for(const cell of shape.reliefCells){
      const x=cell%w,y=Math.floor(cell/w);
      for(const [dx,dy] of D4){
        if(world.solid[cell+dx+dy*w])continue;
        const seed=193+dx*11+dy*19;
        // Only the front edge needs dressing. Small groups tucked into
        // the existing footing soften the toe and carry the local stone.
        if(rockAtlas&&count>24&&dx+dy>0&&hash(x,y,seed+81)<(limestone?.33:.24)){
          const size=(limestone?8.2:6.4)+hash(x,y,seed+78)*4.2;
          const along=hash(x,y,seed+84)*.27-.135;
          const style=Number(hash(x,y,seed+87)>.5);
          const [u,v]=project([x+.5+dx*.24-dy*along,y+.5+dy*.24+dx*along,0]);
          for(let k=0;k<2;k++){
            const crop=rockAtlas[k===style?'rock1':'rock0'];
            if(!crop)continue;
            const sw=k?size*.53:size,sh=sw*crop[3]/crop[2];
            let left=u-sw*.5+(k?.42*size*(dx-dy):0),top=v-sh+(k?size*.115:0);
            if(limestone){
              // Pin the limestone groups close to the toe, where they
              // are visible beneath the raised face. Keep both bases
              // inside this tile and try slightly uphill beside the road.
              const tangent=along+(k?.205:0)*(style?1:-1);
              const [mx,my]=project([x+.5+dx*.37-dy*tangent,y+.5+dy*.37+dx*tangent,0]);
              left=mx-sw*.5;top=my-sh;
              if(clearance&&!clearance.roomForStone(left,top,sw,sh)){
                const [ix,iy]=project([x+.5+dx*.22-dy*tangent,y+.5+dy*.22+dx*tangent,0]);
                left=ix-sw*.5;top=iy-sh;
              }
            }
            // The entire sprite, including the painted base shadow, has
            // to clear the road and the open side of an interior gap.
            if(clearance&&!clearance.roomForStone(left,top,sw,sh))continue;
            stones.push({crop,left,top,w:sw,h:sh});
          }
        }
        if(hash(x,y,seed)>chance)continue;
        const small=j=>j===0&&hash(x,y,seed+51)<.32;
        for(let j=0;j<3;j++){
          const n=k=>hash(x*3+j,y,seed+k*37);
          const along=.08+.84*n(1),inward=.08+n(2)*.25;
          const a=x+.5+dx*(.5-inward)-dy*(along-.5);
          const b=y+.5+dy*(.5-inward)+dx*(along-.5);
          const [u,v]=project([a,b,0]);
          const radius=.65+(small(j)?6.6:3.2)*n(3)**1.8,high=radius*(.61+n(4)*.55);
          if(clearance&&!clearance.roomForStone(u-radius*1.2,v-high,2.4*radius,high+radius*.5))continue;
          const cut=(n(5)-.5)*radius*.7;
          fragment(shadow,[[u-radius*1.2,v],[u+radius*.5,v-1],[u+radius*1.2,v+1],[u,v+radius*.45]]);
          fragment(face,[[u-radius,v],[u-radius*.53,v-high*.67],[u+cut,v-high],
            [u+radius*.79,v-high*.28],[u+radius,v],[u+radius*.36,v+high*.3]]);
          fragment(light,[[u-radius*.9,v],[u-radius*.46,v-high*.6],[u+cut,v-high],
            [u+radius*.65,v-high*.32],[u+cut,v-high*.34]]);
        }
      }
    }
    return {shadow,face,light,stones};
  }

  function rockPatchFor(view,x,y) {
    const key=y*view.patchWidth+x;
    let slot=view.slots.get(key);
    if(!slot)view.slots.set(key,slot={});
    if(slot.hasStone===false)return false;
    let mesh=view.mesh||view.transient;
    if(slot.hasStone==null){
      if(!mesh){
        if(rockReliefCold>=2){rockPatchUnmeasured=true;return null;}
        mesh=rockReliefPaths(view);
      }
      slot.hasStone=mesh.bins.has(key);
      if(!slot.hasStone)return false;
    }
    if(slot.requested!==rockReliefFrame){
      slot.requested=rockReliefFrame;
      rockPatchDemand++;
      if(view.region===1)tallyPatchDemand++;
    }
    const cached=rockReliefPatches.get(slot);
    if(cached){
      cached.frame=rockReliefFrame;
      rockPatchWarm++;
      if(cached.authored)rockAuthoredPatches++;
      return cached;
    }
    // At most four cold patches, and stop after a small measured slice.
    // A warm camera only blits existing patches.
    if(rockPatchCold>=4||rockPatchCold&&performance.now()-rockPatchStarted>5)return null;
    if(!view.mesh&&!view.transient&&rockReliefCold>=2)return null;
    let canvas=freeRockPatches.pop();
    if(!canvas&&rockReliefPatches.size<rockPatchPlan.capacity)canvas=mk(rockPatchBacking,rockPatchBacking);
    if(!canvas)return null;
    if(!rockPatchCold)rockPatchStarted=performance.now();
    mesh||=rockReliefPaths(view);
    rockPatchCold++;
    const g=canvas.getContext('2d');
    const maxSolve=rockPatchPixels+2;
    rockPatchScratch||=MountainTerrain.reliefScratch(maxSolve);
    rockPatchCoarse||=new Uint8ClampedArray(maxSolve**2*4);
    rockPatchImage||=g.createImageData(rockPatchBacking,rockPatchBacking);
    const detail=rockPatchPlan.detail,pixels=Math.min(detail,rockPatchPixels);
    const step=rockPatchSide/pixels,solve=pixels+2;
    const ox=x*rockPatchSide,oy=y*rockPatchSide,clearance=view.clearance?.coverage;
    MountainTerrain.paintReliefPatch(rockPatchCoarse,rockPatchScratch,mesh.vertices,mesh.bins.get(key),
      view.region,view.worldX,view.worldY,ox-step,oy-step,solve,solve*step,clearance);
    MountainTerrain.finishReliefPatch(rockPatchImage.data,rockPatchCoarse,view.region,
      view.worldX,view.worldY,ox,oy,detail,pixels,rockPatchSide,clearance);
    g.putImageData(rockPatchImage,0,0);
    const authored=view.region===1&&bakeLimestoneFace(g,view,ox,oy,detail);
    if(!usesNativeRockDetail(view.region))overlayRockGrain(g,view,ox,oy);
    const entry={canvas,frame:rockReliefFrame,created:rockReliefFrame,authored};
    rockReliefPatches.set(slot,entry);
    if(authored)rockAuthoredPatches++;
    return entry;
  }

  const reliefDetailMaterial=[null,'rock','rock','shingle','rock','volcanic','rock','frozen','rock'];
  const usesNativeRockDetail=region=>region===1||region===7;
  function overlayRockGrain(g,view,x,y) {
    const pattern=GPAT[reliefDetailMaterial[view.region]]||GPAT.rock;
    if(!pattern)return;
    // Use a little of the existing sharp ground material at native grain.
    // This is baked once into the patch's alpha. Warm drawing stays a blit.
    const density=rockPatchPlan.detail/rockPatchSide;
    const ox=(view.worldX+x)*density-rockPatchGutter,oy=(view.worldY+y)*density-rockPatchGutter;
    const sx=.68,sy=1.04;
    g.save();
    g.globalCompositeOperation='source-atop';
    g.globalAlpha=view.region===7?.135:.16;
    g.translate(-ox,-oy);
    g.scale(sx,sy);
    g.fillStyle=pattern;
    g.fillRect(ox/sx,oy/sy,rockPatchBacking/sx,rockPatchBacking/sy);
    g.restore();
  }

  function paintNativeRockDetail(g,view,left,top,right,bottom,ready,pending) {
    const mesh=view.mesh||view.transient;
    if(!mesh||world.rockAudit?.hideNativeRockDetail)return;
    const groundOnly=world.rockAudit?.useGroundRockDetail;
    const pattern=groundOnly?gpat(reliefDetailMaterial[view.region]):null;
    let image,crops,panels;
    if(groundOnly){
      if(!pattern)return;
    }else{
      if(!mesh.detail)return;
      panels=mesh.detail.panels.filter(({x,y,w,h})=>{
        const reach=Math.max(w,h)*.61;
        return x+reach>=left&&x-reach<=right&&y+reach>=top&&y-reach<=bottom;
      });
      if(!panels.length)return;
      if(view.region===7){
        image=rangeImg(4);
        crops=snowFaces;
      }else{
        const source=img('sc.webp');
        if(source.ok)image=source.im;
        crops=limestoneLedges;
      }
      if(!image)return;
    }
    g.save();
    if(pending.length){
      // Keep detail on the settled faces while new patches fade in.
      const settled=new Path2D();
      for(const [,x,y,alpha] of ready)if(alpha===1)settled.rect(x,y,rockPatchSide,rockPatchSide);
      g.clip(settled);
    }
    g.clip(groundOnly?mesh.shoulder:mesh.detail.mask);
    if(view.clearance)g.clip(view.clearance.clip);
    g.globalCompositeOperation=groundOnly||view.region===7?'soft-light':'source-over';
    if(groundOnly){
      const scale=view.region===7?.36:.32;
      g.globalAlpha=view.region===7?.42:.36;
      g.translate(-view.worldX,-view.worldY);
      g.scale(scale,scale);
      g.fillStyle=pattern;
      g.fillRect((left+view.worldX)/scale,(top+view.worldY)/scale,(right-left)/scale,(bottom-top)/scale);
    }else{
      for(const {x,y,w,h,angle,crop,bands} of panels){
        const [sx,sy,sw,sh]=crops[crop];
        g.save();
        g.translate(x,y);
        g.rotate(angle);
        // The curved, offset bands use one continuous source placement
        // and taper the opacity into the surrounding procedural shoulder.
        for(const {path,opacity} of bands){
          g.clip(path);
          g.globalAlpha=opacity;
          g.drawImage(image,sx,sy,sw,sh,-w/2,-h/2,w,h);
          rockStoneFaceDraws++;
        }
        g.restore();
      }
    }
    g.restore();
    rockDetailPasses++;
  }

  const ridgeSheets=new Map();
  // Color treatments are optional. If a phone refuses another canvas,
  // keep the original stone and hold off further allocations for this pass.
  let ridgeRetryAt=0;
  function ridgePen(cache,key,w,h){
    if(performance.now()<ridgeRetryAt)return null;
    let canvas;
    try{
      canvas=mk(w,h);
      const p=canvas.getContext('2d');
      if(p&&!p.isContextLost?.()){
        canvas.addEventListener('contextlost',()=>{
          if(cache.get(key)!==canvas)return;
          cache.delete(key);
          canvas.width=canvas.height=0;
          ridgeRetryAt=performance.now()+500;
        },{once:true});
        return p;
      }
    }catch(error){
      if(!['InvalidStateError','OperationError','QuotaExceededError'].includes(error.name))throw error;
    }
    if(canvas)canvas.width=canvas.height=0;
    ridgeRetryAt=performance.now()+500;
    return null;
  }
  function ridgeSheet(region) {
    const source=img('sc.webp');
    if(!source.ok)return null;
    if(region!==5&&region!==7)return source.im;
    if(ridgeSheets.has(region))return ridgeSheets.get(region);
    const ice=region===7;
    const p=ridgePen(ridgeSheets,region,820,806);
    if(!p)return source.im;
    const sheet=p.canvas;
    p.drawImage(source.im,0,0);
    const data=p.getImageData(0,0,sheet.width,sheet.height),d=data.data;
    for(let i=0;i<d.length;i+=4){
      if(!d[i+3])continue;
      const l=.32*d[i]+.52*d[i+1]+.16*d[i+2];
      if(ice){
        const frost=i/4>=604*sheet.width||i/4%sheet.width>=603;
        const snow=Math.max(0,Math.min(1,(l-(frost?112:146))/76));
        d[i]=.86*l-8+30*snow;
        d[i+1]=.94*l+1+19*snow;
        d[i+2]=.99*l+17+8*snow;
        if(frost&&l>126){d[i]+=26*snow;d[i+1]+=23*snow;d[i+2]+=22*snow;}
      }else{
        d[i]=l*.64+5;d[i+1]=l*.57+3;d[i+2]=l*.56+8;
      }
    }
    p.putImageData(data,0,0);
    ridgeSheets.set(region,sheet);
    return sheet;
  }

  // Tint only the cuts a region actually uses. Moss follows exposed tops
  // and damp feet. Preserve the cool clefts in the pale marble.
  const localStoneCuts=new Map();
  function drawStone(g,sheet,region,name,x,y,w,h) {
    const cut=AD.scen[name];
    const ochre=region===3&&name.startsWith('ridge');
    if(!ochre&&region!==2&&region!==6&&region!==8){
      g.drawImage(sheet,...cut,x,y,w,h);
      return;
    }
    const key=region+'/'+name;
    let face=localStoneCuts.get(key);
    if(!face){
      const [sx,sy,width,height]=cut;
      const p=ridgePen(localStoneCuts,key,width,height);
      if(!p){g.drawImage(sheet,...cut,x,y,w,h);return;}
      face=p.canvas;
      p.drawImage(sheet,sx,sy,width,height,0,0,width,height);
      const image=p.getImageData(0,0,width,height),d=image.data;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const l=d[i]*.32+d[i+1]*.52+d[i+2]*.16;
        const grass=d[i+1]>d[i+2]+27;
        const u=i/4%width,v=Math.floor(i/4/width);
        if(region===2){
          const wet=Math.max(0,v/height-.54)*1.1;
          const moss=grass||Math.sin(u*.041+v*.026)+Math.cos(v*.078)+l/130>1.92;
          const base=l*(.78-wet*.64);
          d[i]=base+(moss?3:1);d[i+1]=base+(moss?17:3);d[i+2]=base*(moss?.46:.8)+6;
        }else if(ochre){
          d[i]=l*1.18+16;d[i+1]=l*.92+7;d[i+2]=l*.66+5;
        }else if(region===6){
          d[i]=l*.63+3;d[i+1]=l*.64+(grass?17:4);d[i+2]=l*.76+(grass?-16:15);
        }else if(!grass){
          const seam=u*.05+v*.028+.35*Math.sin(u*.043-v*.031)+.06*Math.cos(v*.24);
          const tone=l*1.04+Math.min(50,l*.49)-25*Math.max(0,1-18*Math.abs(Math.sin(seam)));
          d[i]=tone+6;d[i+1]=tone;d[i+2]=tone*.88+12;
        }
      }
      p.putImageData(image,0,0);
      localStoneCuts.set(key,face);
    }
    g.drawImage(face,x,y,w,h);
  }

  // Fractured basalt shafts. Keep top and both visible planes in the same
  // 2:1 projection. Share the painted grain between the faces of a shaft.
  function basaltJoint(g,sheet,x,y,w,h,seed) {
    g.save();g.translate(x,y);
    const n=k=>hash(seed,k,123),skew=(n(4)-.5)*w*.64;
    const z=-h+w*.18;
    g.transform(1,(n(7)-.5)*.47,0,1,0,0);
    const path=points=>{
      const p=new Path2D();
      for(const [u,v] of points)p.lineTo(u,v);
      p.closePath();
      return p;
    };
    const a=[-.5*w,z],b=[(-.26+n(2)*.16)*w,z+w*.15],
      c=[(.1+n(3)*.19)*w,z+w*.16],e=[.5*w,z-w*.015];
    const d=[.49*w+skew,-w*.13],f=[c[0]+skew,0],l=[b[0]+skew,-.8],q=[-.53*w+skew,-w*.12];
    const chip=[e[0]-1,e[1]+1.5+n(33)*2];
    const block=path([a,b,c,e,chip,[e[0]-.4,chip[1]+.6],d,f,l,q,[a[0]+.75,z*.76]]);
    const sx=229+n(6)*64;
    g.save();g.clip(block);
    g.drawImage(sheet,sx,641+n(5)*19,53,119,-w*.7,-h,w*1.4,h);
    g.fillStyle='#16121a57';
    g.fill(path([c,[c[0]-w*.12,z+5],[f[0]-w*.29,-w*.23],f]));
    g.fillStyle='#edb79038';g.fill(path([a,b,l,q]));
    g.fillStyle='#130e21a6';g.fill(path([c,e,d,f]));
    const shadow=g.createLinearGradient(0,z,0,0);
    shadow.addColorStop(0,'#201b2500');shadow.addColorStop(.55,'#160d1d40');shadow.addColorStop(1,'#110d17ed');
    g.fillStyle=shadow;g.fill(block);
    for(let j=0;j<3;j++){
      const at=z*(.18+.28*j+.14*n(30+j));
      const slope=w*(n(42+j)-.5)*.37;
      const x0=(n(47+j)-.5)*w*.63;
      if(n(89+j)>.72)continue;
      g.beginPath();g.moveTo(-w*.52,at-slope);
      for(let k=1;k<=10;k++){
        const t=k*.1,xx=(t-.5)*w;
        g.lineTo(xx,at+(2*t-1)*slope+n(55+j*11+k)*1.5+(xx>x0?1.1:0));
      }
      g.lineWidth=.62;g.strokeStyle='#150e19bb';g.stroke();
      if(n(49+j)>.75){
        g.translate(0,-.56);g.lineWidth=.38;g.strokeStyle='#ff8c42c4';g.stroke();g.translate(0,.56);
      }
    }
    g.strokeStyle='#14101da8';g.lineWidth=.62;g.stroke(block);
    g.restore();
    const cap=path([a,[-w*.22,z-w*.16],[w*.19,z-w*.17],e,c,b]);
    g.save();g.clip(cap);
    g.drawImage(sheet,sx,696,52,29,-w*.5,z-w*.2,w,w*.4);
    g.fillStyle=n(1)<.24?'#cb6e3859':'#d2b59f4b';g.fill(cap);
    g.fillStyle='#251823a3';
    g.fill(path([b,[0,z-.07*w],[w*.21,z-w*.12],[0,z],c,[w*.03,z+.015*w]]));
    g.restore();
    g.strokeStyle='#231924bd';g.lineWidth=.55;g.stroke(cap);
    g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);
    g.strokeStyle='#ffd29c9c';g.lineWidth=.55;g.stroke();
    g.restore();
  }

  // The hill silhouettes and shading live only in memory. Reuse the
  // painted ground samples at field scale, with two profiles per surface.
  const foothillCuts=new Map();
  function foothill(region,variant) {
    const id=region*2+variant;
    if(foothillCuts.has(id))return foothillCuts.get(id);
    const ice=region===7,fire=region===5;
    const pattern=gpat(MountainTerrain.profiles[region].ground);
    if(!pattern)return null;
    const w=224,h=96,p=ridgePen(foothillCuts,id,w,h);
    if(!p)return null;
    const c=p.canvas;
    p.fillStyle=pattern;p.translate(-variant*w,0);p.fillRect(variant*w,0,w,h);
    const field=p.getImageData(0,0,w,h),pixels=field.data;
    const clamp=v=>Math.max(0,Math.min(1,v));
    for(let i=0;i<w;i++){
      const u=i/w,across=u*2-1;
      const ridge=Math.sin(Math.PI*u);
      const bend=variant?.13*Math.sin(u*8+.5):-.16*Math.sin(u*7);
      const summit=.65-.42*ridge+bend+.018*Math.sin(31*u);
      const foot=.76+.21*ridge+.046*Math.cos(14*u);
      for(let j=0;j<h;j++){
        const k=(j*w+i)*4,v=j/h;
        const grit=hash(i,j,77)-.5;
        const cut=v-summit+.04*grit+.018*Math.sin(51*u+4*v);
        const slope=cut/(foot-summit+.06);
        const hollow=.5+.5*Math.cos(15*u+v*3+variant*4);
        const light=1.22-.47*slope-.21*across-.18*hollow+(ice?.035:.12)*grit;
        const tint=fire?22:ice?-8:18;
        pixels[k]=pixels[k]*light+tint;
        pixels[k+1]=pixels[k+1]*light+(fire?10:ice?6:0);
        pixels[k+2]=pixels[k+2]*light+(ice?23:fire?5:6);
        pixels[k+3]=255*clamp((ice?13:26)*cut)*clamp((foot-v+grit*.12)*4.8)*clamp(ridge*3);
      }
    }
    p.putImageData(field,0,0);
    foothillCuts.set(id,c);
    return c;
  }

  function paintFoothill(g,sheet,region,w,h,seed) {
    const bank=foothill(region,seed%2);
    if(!bank)return;
    g.imageSmoothingEnabled=true;
    g.imageSmoothingQuality='high';
    g.drawImage(bank,-w/2,-h,w,h*1.19);
    const fire=region===5;
    const stone=region===3?'ridge1':seed%3?'ridge0':'boulders';
    const size=w*(.19+.18*hash(seed,0,4));
    drawStone(g,sheet,region,stone,-.34*w,-.45*h,size,h*.43);
    if(w<40)return;
    const place=(key,u,v,size)=>{
      const plant=landscapePiece(region,key);
      if(!plant)return;
      const scale=Math.min(1,w*size/lw(plant.c),h*(1-v)/lh(plant.c));
      g.drawImage(plant.c,w*u-plant.ax*scale,-v*h-plant.ay*scale,lw(plant.c)*scale,lh(plant.c)*scale);
    };
    if(region===2){
      place('detail2',.13,.19,.32);place('detail3',-.06,.09,.27);
    }else if(region===3){
      place(seed%2?'detail0':'detail3',.19,.14,.21);
    }else if(region===6){
      place(seed%4?'detail1':'detail0',.18,.23,.31);place('detail2',-.08,.13,.25);
    }else{
      if(!fire&&seed%3!==1)place(region===7?'tree4':'tree0',.13,.26,.43);
      place(fire?'detail2':seed%3?'detail0':'detail3',.21,.12,.25);
      if(seed%4===0)place(fire?'detail1':'detail3',-.1,.22,.18);
    }
  }

  function paintRidge(g,view,L,A,R,B) {
    const {region,worldX,worldY,clearance,shape}=view;
    if(!MountainTerrain.profiles[region])return false;
    const sheet=ridgeSheet(region);
    if(!sheet)return false;
    const ice=region===7,fire=region===5;
    const faces=view.courses??=MountainTerrain.ridgeCourses(region,shape.reliefCells,world.w,T,shape.art.joinedRidge);
    g.save();
    if(clearance)g.clip(clearance.clip);
    g.translate(-worldX,-worldY);
    for(const face of faces){
      let {x,y,w,h,seed,row}=face;
      const skirt=row===-3?h*.2:3;
      if(x+w<worldX+L||x-w>worldX+R||y-h>worldY+B||y+skirt<worldY+A)continue;
      if(clearance){
        while(w>4&&!clearance.roomForStone(x-worldX-w*.5,y-worldY-h,w,h)){w*=.84;h*=.84;}
        if(w<=4)continue;
      }
      if(row===-3){
        g.save();g.translate(x,y);
        if(seed&256)g.scale(-1,1);
        paintFoothill(g,sheet,region,w,h,seed);
        g.restore();
        continue;
      }
      const apron=row<0;
      let name=MountainTerrain.ridgePiece(region,row,w,h,seed);
      if(shape.art.joinedRidge&&region===1&&name==='cliff'&&seed%5!==1)name=seed%2?'peak0':'ridge0';
      if(region===2||region===4){
        h=Math.min(h,w*(region===2?.38:.49));
        w=Math.min(w,h*3.2);
      }else if(region===3){
        w=Math.min(w,h*2.25);
        h=Math.min(h,w*(name==='sandstone0'?.82:1.12));
      }else if(region===6&&!apron){
        w=Math.min(w,h*1.38);
        h=Math.min(h,w*(name.startsWith('peak')?1.72:1.04));
      }else if(region===8){
        w=Math.min(w,h*1.88);
        h=Math.min(h,w*.92);
      }else{
        if(!fire&&name==='cliff')w=Math.min(w,h*.99);
        else if(!fire&&name==='boulders')w=Math.min(w,h*1.25);
        if((apron||!fire)&&name.startsWith('ridge')){
          h=Math.min(h,w*.84);
          w=Math.min(w,h*1.82);
        }
        if(!fire&&name.startsWith('peak'))h=Math.min(h,w*.88);
        if(name.startsWith('snowpeak'))w=Math.min(w,h*1.42);
      }
      g.save();
      g.translate(x,y);
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      if(region===6&&!apron)g.transform(1,0,-.11-.17*hash(seed,2,53),1,0,0);
      if(seed&256)g.scale(-1,1);
      if(!fire)g.transform(1,(hash(seed,13,86)-.5)*.12,0,1,0,0);
      const shadow=g.createRadialGradient(0,0,0,0,0,1);
      shadow.addColorStop(0,'#100d11db');shadow.addColorStop(.66,'#160f164a');shadow.addColorStop(1,'#130d1300');
      g.save();g.translate(0,-h*.16);g.scale(w*.64,Math.min(w*.25,h*.28));
      g.fillStyle=shadow;g.fillRect(-1,-1,2,2);g.restore();
      if(!apron&&fire&&w>7&&h>w*.85)basaltJoint(g,sheet,0,0,w,h,seed);
      else {
        drawStone(g,sheet,region,name,-w/2,-h,w,h);
        if(row>0&&!fire&&w>25&&hash(seed,1,82)<(ice?.16:.29)){
          const brush=landscapePiece(region,hash(seed,5,8)>.5?'detail0':'detail3');
          if(brush){
            const scale=Math.min(.8,w*.48/lw(brush.c));
            g.drawImage(brush.c,-brush.ax*scale+w*(hash(seed,7,74)-.5)*.42,-brush.ay*scale-h*.12,lw(brush.c)*scale,lh(brush.c)*scale);
          }
        }
      }
      g.restore();
    }
    g.restore();
    return true;
  }

  // Paint only a local window of a formation, at the same resolution as
  // the field. Its small margin lets the camera and reveal move without
  // reapplying hundreds of shadows, shears and tinted cuts on every frame.
  const ridgeWindows=new Map();
  function dropRidgeWindow(view){
    const canvas=ridgeWindows.get(view);
    if(!canvas)return;
    ridgeWindows.delete(view);
    canvas.width=canvas.height=0;
  }

  function drawRidgeWindow(g,view,L,A,R,B){
    if(!ridgeSheet(view.region))return false;
    const vegetation=typeof LandscapeArt!=='undefined'&&have(LandscapeArt.files[view.region-1]);
    const edge=10;
    let canvas=ridgeWindows.get(view);
    if(canvas&&(canvas.x+edge>L||canvas.y+edge>A||canvas.x+canvas.width/K-edge<R||canvas.y+canvas.height/K-edge<B||
        canvas.version!==gVer||canvas.vegetation!==vegetation)){
      dropRidgeWindow(view);
      canvas=null;
    }
    if(!canvas){
      const x=Math.floor(L)-32,y=Math.floor(A)-32;
      const w=Math.ceil(R)+32-x,h=Math.ceil(B)+32-y;
      const limit=(Math.min(vw,vh)*zoom<=560?8:14)*1024*1024;
      let bytes=w*h*K*K*4;
      for(const other of ridgeWindows.values())bytes+=other.width*other.height*4;
      // An unusually crowded or oversized view still gets full detail.
      const p=bytes<=limit&&ridgePen(ridgeWindows,view,w*K,h*K);
      if(!p)return paintRidge(g,view,L,A,R,B);
      canvas=p.canvas;
      p.setTransform(K,0,0,K,-x*K,-y*K);
      const painted=paintRidge(p,view,x,y,x+w,y+h);
      if(!painted||p.isContextLost?.()||ridgeRetryAt>performance.now()){
        canvas.width=canvas.height=0;
        return paintRidge(g,view,L,A,R,B);
      }
      // Leave room beyond a formation's edge for projecting tips and
      // contact shadows, including during the small foreground reveal.
      Object.assign(canvas,{x,y,version:gVer,vegetation});
      ridgeWindows.set(view,canvas);
    }
    g.drawImage(canvas,canvas.x,canvas.y,canvas.width/K,canvas.height/K);
    return true;
  }

  function paintReliefSkin(g,left,top,width,height,view) {
    const {style,clearance}=view;
    const m=g.getTransform();
    // The reveal pass uses a smaller canvas and an offset transform. Only
    // visit the patches visible on that backing buffer.
    const L=Math.max(0,-left,-m.e/m.a-left),R=Math.min(width,vw-left,(g.canvas.width-m.e)/m.a-left);
    const A=Math.max(-style.rise,-top,-m.f/m.d-top),B=Math.min(height,vh-top,(g.canvas.height-m.f)/m.d-top);
    if(R<=L||B<=A)return;
    g.save();g.translate(left,top);
    const painted=drawRidgeWindow(g,view,L,A,R,B);
    g.restore();
    if(painted)return;
    const pending=[],ready=[];
    for(let y=Math.floor(A/rockPatchSide);y<Math.ceil(B/rockPatchSide);y++){
      for(let x=Math.floor(L/rockPatchSide);x<Math.ceil(R/rockPatchSide);x++){
        const patch=rockPatchFor(view,x,y);
        if(patch){
          const alpha=Math.min(1,(rockReliefFrame-patch.created+1)/2);
          ready.push([patch.canvas,x*rockPatchSide,y*rockPatchSide,alpha]);
          if(alpha<1)pending.push([x*rockPatchSide,y*rockPatchSide]);
        }else if(patch===null)pending.push([x*rockPatchSide,y*rockPatchSide]);
      }
    }
    g.save();
    g.translate(left,top);
    if(pending.length){
      rockPatchPending+=pending.length;
      const missing=new Path2D();
      for(const [x,y] of pending)missing.rect(x,y,rockPatchSide,rockPatchSide);
      g.save();g.clip(missing);
      if(clearance)g.clip(clearance.clip);
      const mesh=view.mesh||view.transient;
      if(mesh){
        g.fillStyle=style.dark;g.globalAlpha=.2;g.fill(mesh.skin);
        g.fillStyle=style.color;g.globalAlpha=.85;g.fill(mesh.shoulder);
      }else{
        g.fillStyle=style.color;g.globalAlpha=.61;g.fill(view.shape.path);
      }
      g.restore();
    }
    const detail=rockPatchPlan.detail;
    if(clearance&&detail<rockPatchPixels)g.clip(clearance.clip);
    g.imageSmoothingEnabled=true;
    const nativeDetail=usesNativeRockDetail(view.region);
    const padded=nativeDetail&&world.rockAudit?.padRockPatchSource;
    const step=rockPatchSide/detail,border=step*rockPatchGutter,span=rockPatchSide+2*border;
    const offsetX=(Math.round(m.e+left*m.a)-m.e)/m.a-left;
    const offsetY=(Math.round(m.f+top*m.d)-m.f)/m.d-top;
    if(padded&&!rockPatchClip){
      rockPatchClip=new Path2D();
      rockPatchClip.rect(0,0,rockPatchSide,rockPatchSide);
    }
    for(const [canvas,x,y,alpha] of ready){
      g.globalAlpha=alpha;
      if(padded){
        // Clip in destination space so the scaled image still samples the
        // gutter. Snap adjacent clips to the same device-pixel boundary.
        g.save();
        g.translate(x+offsetX,y+offsetY);
        g.clip(rockPatchClip);
        g.drawImage(canvas,-border-offsetX,-border-offsetY,span,span);
        g.restore();
        rockPaddedBlits++;
      }else{
        g.drawImage(canvas,rockPatchGutter,rockPatchGutter,detail,detail,
          x,y,rockPatchSide,rockPatchSide);
      }
      rockReliefTextureDraws++;
    }

    const highDensityTally=view.region===1&&detail>rockPatchFine;
    if(nativeDetail&&!highDensityTally&&ready.some(patch=>patch[3]===1))paintNativeRockDetail(g,view,L,A,R,B,ready,pending);

    g.restore();
  }

  function finishRockRelief() {
    for(const [shape,entry] of visibleRockRelief){
      entry.transient=null;
      if(entry.frame===rockReliefFrame)continue;
      dropRidgeWindow(entry);
      visibleRockRelief.delete(shape);
      rockReliefTriangles-=entry.mesh?.triangles||0;
    }
    for(const [patch,entry] of rockReliefPatches){
      if(entry.frame>=rockReliefFrame-1)continue;
      rockReliefPatches.delete(patch);
      if(freeRockPatches.length<4)freeRockPatches.push(entry.canvas);
      else entry.canvas.width=entry.canvas.height=0;
    }
    // Wait until all visible meshes have reported demand. Otherwise each
    // newly discovered shape can trigger another full cache rebuild.
    if(rockPatchUnmeasured){tallyPatchStableFrames=0;return;}
    const tallyOnly=tallyPatchDemand>0&&tallyPatchDemand===rockPatchDemand;
    if(tallyOnly&&!P?.moving&&tallyPatchDemand===lastTallyPatchDemand)tallyPatchStableFrames++;
    else tallyPatchStableFrames=0;
    lastTallyPatchDemand=tallyOnly?tallyPatchDemand:0;
    if(rockPatchDemand>rockPatchPlan.capacity){
      nextRockPatchPlan=MountainTerrain.reliefCache(rockPatchDemand);
    }else if(tallyPatchStableFrames>=4&&rockPatchPlan.detail<=rockPatchFine){
      // A settled, sparse Tallyport view can spend the same backing
      // allowance on sharper authored texture, with room for a few more patches.
      const sharp=MountainTerrain.reliefCache(tallyPatchDemand+3,160);
      if(sharp.detail>=rockPatchFine+16)nextRockPatchPlan=sharp;
    }else if(!rockPatchDemand&&!rockPatchPending&&rockPatchPlan.detail>rockPatchFine){
      nextRockPatchPlan=MountainTerrain.reliefCache(0);
    }else if(!rockPatchPending&&(!rockPatchDemand||rockPatchResized&&rockReliefFrame-rockPatchResized>=12)){
      // Recover fine detail away from relief or after a settled viewport
      // change. Avoid rebuilding the cache repeatedly while panning or zooming.
      rockPatchResized=0;
      if(rockPatchPlan.detail<rockPatchFine){
        const improved=MountainTerrain.reliefCache(rockPatchDemand+(rockPatchDemand?4:0));
        if(improved.detail>rockPatchPlan.detail)nextRockPatchPlan=improved;
      }
    }
  }

  function beginRockRelief() {
    rockReliefFrame++;
    rockReliefCold=rockReliefWarm=rockReliefTextureDraws=0;
    rockPaddedBlits=rockDetailPasses=rockStoneFaceDraws=rockAuthoredPatches=0;
    rockPatchCold=rockPatchWarm=rockPatchPending=rockPatchDemand=tallyPatchDemand=0;
    rockPatchUnmeasured=false;
    if(vw!==rockPatchWidth||vh!==rockPatchHeight){
      rockPatchWidth=vw;rockPatchHeight=vh;rockPatchResized=rockReliefFrame;
      tallyPatchStableFrames=0;
    }
    if(nextRockPatchPlan.detail===rockPatchPlan.detail)return;
    for(const {canvas} of rockReliefPatches.values())canvas.width=canvas.height=0;
    for(const canvas of freeRockPatches)canvas.width=canvas.height=0;
    rockReliefPatches.clear();
    freeRockPatches.length=0;
    rockPatchImage=null;
    rockPatchPlan=nextRockPatchPlan;
    rockPatchBacking=rockPatchPlan.detail+2*rockPatchGutter;
  }

  function paintRockArch(g,art,im,x,y,w,h) {
    // Sample the frost sheet directly for both the raised face and the
    // ground contact. Keep the original opening if the tint is unavailable.
    const cut=art.kind==='sc_arch'&&art.r===7&&AD.scen?.arch;
    const sheet=cut&&ridgeSheet(7);
    if(sheet&&cut[0]+cut[2]<=sheet.width&&cut[1]+cut[3]<=sheet.height){
      g.drawImage(sheet,...cut,x,y,w,h);
    }else g.drawImage(im,x,y,w,h);
  }

  function paintRock(g,layer,im,X,Y,w,h,flip) {
    const shape=layer.footing;
    if(!shape)return;
    if(shape.art.k!=null&&world.rockAudit?.maskedRange===shape.art.k)return;
    const [rx,ry]=layer.rockContact;
    const left=X+w/2+(shape.lo-1-rx+ry)*T,top=Y+h+(shape.back-rx-ry)*T/2;
    const width=(shape.hi-shape.lo+2)*T,height=(shape.front-shape.back)*T/2;
    const localStyle=MountainTerrain.reliefStyles[shape.reliefRegion];
    if(localStyle){
      const rise=layer.rockFloor?0:localStyle.rise;
      if(left>vw+1||left+width< -1||top-rise>vh+1||top+height< -1)return;
    }else if(left>vw+16||left+width< -16||top>vh+h+16||top+height< -8)return;
    const audit=world.rockAudit;
    if(shape.art.k!=null&&audit?.rangeDraws)audit.rangeDraws.set(shape.art.k,(audit.rangeDraws.get(shape.art.k)||0)+1);
    if(layer.rockFloor&&localStyle){
      // The ridge kit supplies its own talus and contact shadows.
      if(ridgeSheet(shape.reliefRegion))return;
      const view=rockReliefView(shape);
      const {worldX,worldY,clearance}=view;
      const project=([x,y,z])=>[(x-y)*T-worldX,(x+y)*T/2-worldY-z];
      const scree=view.scree??=rockReliefScree(shape,project,clearance);
      g.save();g.translate(left,top);
      g.clip(shape.path);
      if(clearance&&shape.art.kind==='sc_boulders')g.clip(clearance.clip);
      g.fillStyle='#18181872';g.fill(scree.shadow);
      g.fillStyle=localStyle.dark;g.fill(scree.face);
      g.fillStyle=localStyle.light;g.globalAlpha=.78;g.fill(scree.light);
      if(shape.art.kind==='sc_boulders'){
        const [x,y,w,h]=shape.stone;
        g.save();g.globalAlpha=.17;
        g.drawImage(im,x*im.width,y*im.height,w*im.width,h*im.height,0,0,width,height);
        g.restore();
      }
      const atlas='o'+shape.reliefRegion+'.webp';
      if(scree.stones.length&&have(atlas)){
        g.globalAlpha=.87;
        g.imageSmoothingEnabled=true;
        for(const stone of scree.stones){
          const {crop,left:x,top:y,w,h}=stone;
          if(left+x+w<0||left+x>vw||top+y+h<0||top+y>vh)continue;
          g.drawImage(IMG[atlas].im,...crop,x,y,w,h);
        }
      }
      g.restore();
      return;
    }
    const stone=rangeImg(shape.material)||im;
    const crop=stone===im?shape.stone:rangeStone;
    if(layer.rockFloor){
      // Project both ground axes. Give partially sampled edge tiles
      // stone from the same painting beneath its transparent margins.
      g.save();
      g.translate(left,top);
      g.strokeStyle='rgba(17,12,11,.32)';
      g.lineWidth=2;
      g.lineJoin='round';
      if(shape.travelEdge)g.clip(shape.path);
      g.stroke(shape.lip);
      if(!shape.travelEdge)g.clip(shape.path);
      g.imageSmoothingEnabled=true;
      const [sx,sy,sw,sh]=crop;
      g.drawImage(stone,stone.width*sx,stone.height*sy,stone.width*sw,stone.height*sh,0,0,width,height);
      g.translate(X+w/2-left,Y+h-top);
      g.transform(1,.5,-1,.5,0,0);
      if(flip)g.scale(-1,1);
      // Blend the green scenery atlas into the local snow or volcanic
      // ground. The upright painting retains its full native contrast.
      if(stone!==im&&(shape.material===4||shape.material===7))g.globalAlpha=.24;
      paintRockArch(g,shape.art,im,-w/2,-h,w,h);
      g.restore();
      rockLedges(g,shape,stone,crop,left,top,false,shape.travelEdge);
      return;
    }

    if(shape.reliefRegion){
      const view=rockReliefView(shape),{rise}=view.style;
      const draw=q=>paintReliefSkin(q,left,top,width,height,view);
      const focus=tallyView.focus;
      if(focus&&layer[0]>focus.depth)
        revealRock(g,draw,focus,[left-2,top-rise-2,left+width+2,top+height+2]);
      else draw(g);
      return;
    }

    // An upright crest can stand above, but never in front of, its
    // surveyed toe. Clip it at the actual near edge on each diagonal.
    const lift=height+h*.45;
    const crest=rockCrest(shape,h,rx,ry);
    const fitted=!crest||crest.top>-.45*h||crest.width<width*.93-1e-6;
    const draw=q=>{
      if(crest){
        q.save();
        q.translate(left,top);
        q.clip(shape.face);
        q.imageSmoothingEnabled=true;
        if(flip){q.translate(2*crest.left+crest.width,0);q.scale(-1,1);}
        paintRockArch(q,shape.art,im,crest.left,crest.top,crest.width,crest.height);
        q.restore();
      }
      rockLedges(q,shape,stone,crop,left,top,true,fitted||shape.travelEdge);
    };
    if(!shape.face){
      const face=shape.face=new Path2D();
      // Ease steep drops into the neighbouring face instead of cutting
      // a vertical line through a painted peak at the end of a column.
      const line=[];
      for(let x=0;x<=width;x+=2){
        const depth=MountainTerrain.frontDepth(shape,shape.lo-1+x/T);
        line.push(Number.isFinite(depth)?(depth-shape.back)*T/2:-lift);
      }
      for(let i=1;i<line.length;i++)line[i]=Math.min(line[i],line[i-1]+3);
      for(let i=line.length-2;i>=0;i--)line[i]=Math.min(line[i],line[i+1]+3);
      face.moveTo(0,-lift);
      for(let i=0;i<line.length;i++){
        face.lineTo(i*2,Math.max(-lift,line[i]-hash(i,shape.lo,71)*2));
      }
      face.lineTo(width,-lift);face.closePath();
    }
    const focus=tallyView.focus;
    if(focus&&layer[0]>focus.depth)
      revealRock(g,draw,focus,[left-16,top+height-lift-16,left+width+16,top+height+4]);
    else draw(g);
  }

  function revealRock(g,draw,focus,box) {
    const transform=g.getTransform();
    const {a:scale,b,c,d,e:offsetX,f:offsetY}=transform;
    if(b||c||d!==scale||scale<=0){
      TallyportArchitecture.reveal(g,draw,focus,box);
      return;
    }
    const pad=2;
    const reach=focus.r+pad;
    const patch=[
      Math.max(box[0],focus.x-reach),Math.max(box[1],focus.y-reach),
      Math.min(box[2],focus.x+reach),Math.min(box[3],focus.y+reach)
    ];
    if(patch[0]>=patch[2]||patch[1]>=patch[3]){
      draw(g);
      return;
    }
    // Use the same integer backing-pixel bounds as the shared reveal.
    // Outside its small crop the crest paints directly onto the scene.
    const {width,height}=g.canvas;
    const x0=Math.max(0,Math.floor((patch[0]-pad)*scale+offsetX));
    const y0=Math.max(0,Math.floor((patch[1]-pad)*scale+offsetY));
    const x1=Math.min(width,Math.ceil((patch[2]+pad)*scale+offsetX));
    const y1=Math.min(height,Math.ceil((patch[3]+pad)*scale+offsetY));
    if(x0>=x1||y0>=y1){
      draw(g);
      return;
    }
    // A small face is cheaper to composite once than to paint twice.
    const fullWidth=Math.min(width,Math.ceil((box[2]+pad)*scale+offsetX))-
      Math.max(0,Math.floor((box[0]-pad)*scale+offsetX));
    const fullHeight=Math.min(height,Math.ceil((box[3]+pad)*scale+offsetY))-
      Math.max(0,Math.floor((box[1]-pad)*scale+offsetY));
    if(2*(x1-x0)*(y1-y0)>=fullWidth*fullHeight){
      TallyportArchitecture.reveal(g,draw,focus,box);
      return;
    }
    const outside=new Path2D();
    outside.rect(0,0,width,height);
    outside.rect(x0,y0,x1-x0,y1-y0);
    g.save();
    g.setTransform(1,0,0,1,0,0);
    g.clip(outside,'evenodd');
    g.setTransform(transform);
    draw(g);
    g.restore();
    TallyportArchitecture.reveal(g,draw,focus,patch);
  }

  function rockLedges(g,shape,im,crop,left,top,front,clipToFooting) {
    const [sx,sy,sw,sh]=crop;
    if(clipToFooting){
      g.save();
      g.translate(left,top);
      g.clip(shape.path);
      g.translate(-left,-top);
    }
    for(const {near,path,x,y,a,b} of shape.ledges){
      if(near!==front||left+x>vw||left+x+84<0||top+y>vh||top+y+62<0)continue;
      const w=Math.min(im.width*sw,84*K),h=Math.min(im.height*sh,62*K);
      g.save();
      g.translate(left,top);
      g.clip(path);
      g.imageSmoothingEnabled=true;
      // Let the grain of the full-size painting carry through the lip.
      // At the snowy edge use the shadowed stone, not a bright snow cap.
      g.globalAlpha=front?.72:.52;
      g.drawImage(im,im.width*sx+(im.width*sw-w)*a,im.height*sy+(im.height*sh-h)*b,w,h,x,y,84,62);
      g.fillStyle='rgba(20,16,18,.32)';
      g.fillRect(x,y,84,62);
      g.restore();
    }
    if(clipToFooting)g.restore();
  }

  function clearProtectedRockOverlaps(m,rocks,paintedSolids,reserved){
    const props=new Set(m.props),removed=new Set(),kept=new Set();
    const protectedCell=i=>m.t[i]===4||protectedRockCell(m,i,reserved);
    const visible=rocks.filter(rock=>{
      const height=rock.range?rock.art.h:rock.art.raisedHeight??rock.height;
      const blocked=(!rock.range&&!props.has(rock.art))||
        rockSilhouette(m,rock,height,true).some(protectedCell);
      if(blocked){removed.add(rock.art);return false;}
      for(const i of rock.cells)kept.add(i);
      if(rock.anchor!=null)kept.add(rock.anchor);
      return true;
    });
    if(removed.size){
      // An invalid painting must release its own collision. Other rock
      // silhouettes and protected terrain or structures retain theirs.
      for(const i of paintedSolids)if(!kept.has(i)&&!protectedCell(i))m.solid[i]=0;
      m.props=m.props.filter(art=>!removed.has(art));
      m.ranges=m.ranges.filter(art=>!removed.has(art));
    }
    return visible;
  }

  function smugglersFlagship(m,reachable) {
    const decks=m.campDeck=new Set(),cell=(x,y)=>y*m.w+x;
    const left=1281,right=1295,top=2270,bottom=2277;
    const gangways=[[1271,2280],[1274,2271]];
    const ferryLanes=m.ferries.flatMap(f=>f.path.slice(1).map(([x,y],i)=>[...f.path[i],x,y]));
    const clearSea=(x,y)=>{
      const i=cell(x,y);
      if(m.t[i]!==4||m.b[i]!==0||m.keep[i]||m.occ.has(i))return false;
      return !ferryLanes.some(([ax,ay,bx,by])=>{
        const dx=bx-ax,dy=by-ay,p=((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1);
        const t=clamp(p,0,1);
        return Math.hypot(x-ax-dx*t,y-ay-dy*t)<2;
      });
    };
    const footprint=[];
    for(let y=top;y<=bottom;y++){
      const inset=y===top||y===bottom?2:y===top+1||y===bottom-1?1:0;
      for(let x=left+inset;x<=right-inset;x++){
        if(!clearSea(x,y))throw Error('Flagship hull overlaps occupied water at '+x+','+y);
        footprint.push([x,y]);
      }
    }
    // Both timber runs retain independent landings around the stern.
    const planks=[];
    const approaches=[];
    for(const [shore,y] of gangways){
      let land=shore;
      for(;land>=shore-7;land--){
        const i=cell(land,y);
        if(reachable[i]&&m.reg[i]===1&&chartRouteOpen(m,land,y)&&m.t[i]!==4)break;
      }
      if(land<shore-7)throw Error('No dry flagship gangway landing at row '+y);
      for(let x=land+1;x<=left+3;x++){
        if(!clearSea(x,y)&&!footprint.some(p=>p[0]===x&&p[1]===y))
          throw Error('Obstructed flagship gangway at '+x+','+y);
        planks.push([x,y]);
      }
      if(y>bottom)for(let row=bottom;row<=y;row++){
        if(!clearSea(left+3,row)&&!footprint.some(p=>p[0]===left+3&&p[1]===row))
          throw Error('No clear turn into the flagship deck');
        planks.push([left+3,row]);
      }
      approaches.push([land,y]);
    }
    for(const [x,y] of [...footprint,...planks]){
      worldStamp(m,x,y,x,y,1,6,2);
      decks.add(cell(x,y));
    }
    // Keep the walkable grid and both gangways. Only the vessel replaces
    // its own stamped pier material with a complete painted deck.
    m.campHull=new Set(footprint.map(([x,y])=>cell(x,y)));
    // The moored vessel's rails sit against the painted timber hull and leave
    // both stern gangways and the central fighting deck open.
    for(const [x,y] of [[1285,2270],[1291,2270],[1293,2277],[1289,2277],[1283,2271]]){
      const inset=y===bottom?-1:y===top?.87:.36;
      m.props.push({x,y,r:1,kind:'pi_crates',solid:1,campInset:inset,sc:.77});
      m.solid[cell(x,y)]=1;
    }
    const visibleShip={x:1288,y:2273,r:1,kind:'ship_cog',solid:0,sc:.8,playableDeck:true,
      outerHull:{length:right-left+1,beam:bottom-top+1}};
    const source=HARBOUR_VESSELS.ship_cog;
    visibleShip.berth={x:left+.2,y:(top+bottom)/2+.5,spec:{...source,
      length:right-left+.6,beam:6.6,deck:.12},water:false,gangway:null};
    const {x,y,spec}=visibleShip.berth, mastRow=Math.floor(y);
    for(const [fraction] of spec.masts)m.solid[cell(Math.floor(x+fraction*spec.length),mastRow)]=1;
    const hatch=[x+spec.length*.43+.05,y-spec.beam*.16+.05,
      spec.length*.082-.1,spec.beam*.32-.1];
    for(const [sx,sy] of footprint)if(sx+.5>=hatch[0]&&sx+.5<hatch[0]+hatch[2]&&
      sy+.5>=hatch[1]&&sy+.5<hatch[1]+hatch[3])m.solid[cell(sx,sy)]=1;
    m.props.push(visibleShip);
    return {approaches,footprint,deckCenter:[1290,2274],cache:[1284,2274]};
  }

  function placeWildernessCamps(m,reachable) {
    const cell=(x,y)=>y*m.w+x;
    const road=t=>[2,3,6,7,8].includes(t);
    const occupied=new Set(m.props.filter(p=>p.solid).map(p=>cell(p.x,p.y)));
    const sites=WorldAtlas.relocate.camps;
    const flagship=smugglersFlagship(m,reachable);
    m.campSpawnCells=new Set();
    m.camps=[];
    m.lairs=[];
    for(const [id,plan] of Object.entries(WildernessCamps.sites)){
      const name=plan.name, r=Number(id[1]);
      const {proposed:[surveyX,surveyY],span:extent}=sites[id];
      const [w,h]=extent,left=surveyX-Math.floor(w/2),top=surveyY-Math.floor(h/2);
      const right=left+w-1,bottom=top+h-1;
      const bounds=[left,top,right,bottom];
      const inside=(x,y,pad=0)=>x>=left+pad&&x<=right-pad&&y>=top+pad&&y<=bottom-pad;
      const local=([x,y])=>[x-left,y-top];
      const absolute=([x,y])=>[x+left,y+top];
      const dry=(x,y)=>inside(x,y)&&(reachable[cell(x,y)]||m.campDeck.has(cell(x,y)))&&
        chartRouteOpen(m,x,y)&&!m.venueRoofs?.has(cell(x,y));
      const lot=(x,y)=>{
        const i=cell(x,y);
        return dry(x,y)&&m.reg[i]===r&&!m.keep[i]&&!road(m.t[i])&&!m.occ.has(i)&&!occupied.has(i)&&
          !Geography.inTown(x,y,8)&&!Geography.inlandWater(x,y);
      };
      const nav=Navigation.create(w,h,(x,y)=>dry(x+left,y+top),
        (x,y,nx,ny)=>landmarkStepClear(m,x+left,y+top,nx+left,ny+top));
      const route=(a,b)=>nav.route(local(a),local(b))?.path.map(absolute);
      const closest=(p,check,range=20)=>shorelineRing(m,p,(x,y)=>inside(x,y)&&check(x,y),range);
      const entry=closest(plan.entry,(x,y)=>dry(x,y)&&m.reg[cell(x,y)]===r&&!m.occ.has(cell(x,y)));
      if(!entry)throw Error('No dry approach to '+id);
      const exits=[];
      const bypasses=[];
      for(const wanted of plan.exits){
        let path;
        const exit=closest(wanted,(x,y)=>{
          if(!dry(x,y)||m.reg[cell(x,y)]!==r||m.occ.has(cell(x,y))||
            [entry,...exits].some(p=>Math.hypot(x-p[0],y-p[1])<13))return false;
          path=route(entry,[x,y]);
          return Boolean(path);
        },27);
        if(!exit)throw Error('No independent exit at '+id+' near '+wanted.join(','));
        exits.push(exit);
        bypasses.push(path);
      }
      const bypass=new Set(bypasses.flat().map(p=>cell(...p)));
      function distanceFromBypass(x,y,clearance){
        for(let dy=-clearance;dy<=clearance;dy++)for(let dx=-clearance;dx<=clearance;dx++)
          if(dx*dx+dy*dy<=clearance**2&&bypass.has(cell(x+dx,y+dy)))return false;
        return true;
      }
      const structures=[];
      const fixtures=[];
      const pockets=[];
      const caches=[];
      const groups=[];
      const spawnCells=m.campSpawnCells;
      const spacing=(x,y)=>groups.every(g=>Math.hypot(g.x-x,g.y-y)>=12.5);
      function mark(prop){
        m.props.push(prop);
        const i=cell(prop.x,prop.y);
        occupied.add(i);
        if(prop.solid){m.solid[i]=1;m.keep[i]=1;}
      }
      function signatureAt([x,y]){
        const base=plan.base.flatMap(([a,b,dy])=>Array.from({length:b-a+1},(_,i)=>[x+a+i,y+dy]));
        for(const [sx,sy] of base){m.solid[cell(sx,sy)]=m.keep[cell(sx,sy)]=1;}
        const signature={x,y,r,kind:'camp_'+id,sc:plan.width*T*K/WildernessArt[id][0],solid:1};
        m.props.push(signature);
        occupied.add(cell(x,y));
        return {signature,base};
      }
      const preferred=plan.districts[plan.landmark].slice(1,3);
      const signaturePoint=closest(preferred,(x,y)=>distanceFromBypass(x,y,5)&&
        plan.base.every(([a,b,dy])=>Array.from({length:b-a+1},(_,i)=>lot(x+a+i,y+dy)).every(Boolean)),32);
      if(!signaturePoint)throw Error('No landmark footing for '+id);
      const {signature,base}=signatureAt(signaturePoint);
      function putLot(label,style,origin){
        const area=WildernessCamps.forms[style].lot;
        if(!area)return;
        const [bw,bh,slot]=area;
        const buildable=(x,y)=>{
          if(!inside(x,y)||!distanceFromBypass(x,y,1)||Geography.inlandWater(x,y))return false;
          const i=cell(x,y);
          const tile=m.t[i];
          return m.reg[i]===r&&(tile<2||tile===5)&&!m.keep[i]&&!m.occ.has(i)&&
            !spawnCells.has(i)&&!occupied.has(i)&&(!m.solid[i]||m.o[i]>0);
        };
        const at=closest([origin[0]-Math.floor(bw/2),origin[1]-Math.floor(bh/2)],(x,y)=>{
          for(let yy=y-1;yy<=y+bh;yy++)for(let xx=x-1;xx<=x+bw;xx++){
            if(!buildable(xx,yy))return false;
          }
          return dry(x+Math.floor(bw/2),y+bh);
        },15);
        if(!at)return;
        const [x,y]=at;
        const building={x,y,w:bw,h:bh,r,slot,by:(y+bh)*T-1,camp:id};
        worldBuilding(m,building,{id:'camp-'+id+'-'+pockets.length,name:label,doors:['south']});
        m.blds.push(building);
        structures.push({id:building.plan.id,label,at,span:[bw,bh]});
      }
      function putFixtures(style,origin){
        const layout=[[-2,-1],[2,-2],[-3,3],[3,3]];
        for(const [i,kind] of WildernessCamps.forms[style].props.entries()){
          const [x,y]=origin,[dx,dy]=layout[i],at=closest([x+dx,y+dy],(xx,yy)=>
            lot(xx,yy)&&distanceFromBypass(xx,yy,1),8);
          if(!at)continue;
          const prop={x:at[0],y:at[1],kind:kind==='stall'||kind==='crate'?kind:'pi_'+kind,r,solid:0};
          mark(prop);
          fixtures.push({kind,at});
          if(kind==='fire')m.lights.push({x:at[0]+.5,y:at[1],r:44,c:2,fl:1});
        }
      }
      for(const [i,[label,px,py,style,packs]] of plan.districts.entries()){
        const origin=closest([px,py],(x,y)=>lot(x,y)&&distanceFromBypass(x,y,4)&&
          pockets.every(p=>Math.hypot(p.at[0]-x,p.at[1]-y)>=10),31);
        if(!origin)throw Error('No dry '+label+' at '+id);
        putLot(label,style,origin);
        putFixtures(style,origin);
        const [ox,oy]=origin, district={label,at:origin,intended:[px,py],style,groups:[]};
        let packIndex=0;
        for(const [tpl,n,repeats=1,leaderCircle] of packs)for(let k=0;k<repeats;k++){
          const angle=(i*2+packIndex++)*2.39996;
          const target=[Math.round(ox+Math.cos(angle)*7),Math.round(oy+Math.sin(angle)*7)];
          let spawn=[];
          const onShip=id==='L1a'&&tpl==='l05';
          const interior=(x,y)=>dry(x,y)&&m.campDeck.has(cell(x,y))&&!m.occ.has(cell(x,y));
          const home=closest(onShip?flagship.deckCenter:target,(x,y)=>{
            if(onShip){
              spawn=[[x,y],...D4.map(([dx,dy])=>[x+dx,y+dy])].filter(p=>interior(...p));
              return interior(x,y)&&spawn.length>=n+1&&Boolean(route(entry,[x,y]));
            }
            if(!lot(x,y)||!spacing(x,y)||!distanceFromBypass(x,y,10)||
              Math.hypot(x-ox,y-oy)>34||!D4.some(([dx,dy])=>lot(x+dx,y+dy)))return false;
            spawn=[[x,y],...D4.map(([dx,dy])=>[x+dx,y+dy])]
              .filter(p=>lot(...p)&&!spawnCells.has(cell(...p)));
            return spawn.length>=n+1&&Boolean(route(entry,[x,y]));
          },33);
          if(!home)throw Error('No separated '+tpl+' pack in '+id+' '+label);
          for(const p of spawn)spawnCells.add(cell(...p));
          const group={tpl,n,x:home[0],y:home[1],spots:spawn,c:leaderCircle,lead:!!leaderCircle,pocket:label};
          groups.push(group);
          district.groups.push({tpl,n,at:home,leader:group.lead});
        }
        pockets.push(district);
        if(plan.caches.includes(i)){
          const aboard=id==='L1a'&&i===plan.landmark;
          const spot=closest(aboard?flagship.cache:[ox+3,oy+3],(x,y)=>{
            const usable=aboard?dry(x,y)&&m.campDeck.has(cell(x,y))&&!m.occ.has(cell(x,y)):lot(x,y);
            if(!usable||!distanceFromBypass(x,y,3)||spawnCells.has(cell(x,y)))return false;
            return D4.some(([dx,dy])=>dry(x+dx,y+dy)&&!spawnCells.has(cell(x+dx,y+dy))&&
              route(entry,[x+dx,y+dy]));
          },13);
          if(!spot)throw Error('No reachable cache in '+id+' '+label);
          const cid='camp:'+id+':'+i;
          addEnt(m,{kind:'cache',x:spot[0],y:spot[1],r,name:'An old chest',sub:'Open',cid,
            camp:id,ok:host.cacheOpen(cid)?'chestopen':'chest'});
          caches.push({id:cid,at:spot,district:label});
        }
      }
      const slots=new Map();
      for(const group of groups){
        const {tpl,n,lead,c}=group,registered=Dungeons.species[tpl];
        const spec=registered?.rating?registered:null;
        const key=tpl+':'+Number(lead),slotOffset=slots.get(key)||0;
        slots.set(key,slotOffset+n);
        const circle=c??r, legacy=/^l\d/.test(tpl);
        const available=legacy?host.tpls(circle):null;
        const encounter=spec?.tpl||(legacy?available[(group.x+group.y)%available.length]:tpl);
        m.terr.push({...group,r,c:spec?.circle??circle,tpl:encounter,lk:legacy?tpl:undefined,species:spec?.id,
          camp:id,lair:id==='H1'?undefined:id,agg:legacy||Boolean(spec)||host.hunts(tpl),rad:2,stray:1,name,
          lifeOrigin:[id,0],slotOffset});
      }
      for(const path of bypasses)for(const [step,[x,y]] of path.entries()){
        const i=cell(x,y);
        if(m.solid[i]||m.keep[i]||m.t[i]===4||road(m.t[i]))continue;
        const boardwalk=id==='L2a'&&step>=path.length-12;
        if(id==='H1')(m.roadScratch.weir??=new Map()).set(i,m.t[i]);
        m.t[i]=boardwalk?6:2;
        m.surface[i]=boardwalk?2:0;
        m.keep[i]=1;
        m.o[i]=0;
      }
      const site={id,r,name,kind:'lair',x:entry[0],y:entry[1],ground:id==='H1'};
      m.sites.push(site);
      if(id!=='H1')m.lairs.push(site);
      m.camps.push({id,r,name,x:surveyX,y:surveyY,entry,exits,bypasses,bounds,extent,radius:Math.floor(Math.min(w,h)/2),
        base,signature,pockets,structures,fixtures,loot:caches,groups,water:plan.water,
        ...(id==='L1a'?{flagship}:{})});
    }
  }

  function registerCampLandings(m){
    const hulls={'H1':[977,1949],'L1a':[1270,2284]};
    for(const camp of m.camps.filter(c=>c.water)){
      const near=hulls[camp.id];
      let proof;
      shorelineRing(m,near,(x,y)=>{
        const i=y*m.w+x;
        if(m.reg[i]!==camp.r||m.t[i]!==4||!BoatRoutes.passable(m,x,y,camp.water))return false;
        if(camp.id==='H1'&&Geography.freshwaterAt(x,y)?.bodyId!=='central-lake')return false;
        if(camp.id==='L1a'&&m.b[i]!==0)return false;
        for(const land of BoatRoutes.landings(m,x,y)){
          const j=land[1]*m.w+land[0];
          if(m.campDeck.has(j)||!m.forageReach[j]||m.occ.has(j)||
            !BoatRoutes.suitableLanding(m,{id:1,hull:camp.water,x,y,land},[],land))continue;
          proof={water:[x,y],land,hull:camp.water};
          return true;
        }
        return false;
      },42);
      if(!proof)throw Error('No usable water approach to '+camp.id);
      camp.waterAccess=proof;
      m.keep[proof.land[1]*m.w+proof.land[0]]=1;
      const name=camp.id==='H1'?'Split Weir landing':'Smugglers’ quay';
      m.waterLandmarks.push({id:'camp-water:'+camp.id,kind:'waterside',name,x:proof.land[0],y:proof.land[1],r:camp.r});
    }
  }

  // Keep the hot cell loop outside the yielding world builder. Noise is a
  // pure coordinate lookup. Only sample layers that can affect this tile.
  function generateTerrainRow(m,y,landCells,N,townBounds,protectedTerrain,lakeThreshold,puddleThreshold){
    const near=TOWN.map((p,r)=>p&&[r,p[0],(y-p[1])**2]).filter(p=>p&&p[2]<26*26);
    const cityRow=townBounds.filter(([,top,,bottom])=>y>=top-12&&y<=bottom+12);
    const protectedRow=protectedTerrain.filter(([,top,,bottom])=>y>=top&&y<=bottom);
    for(let x=0;x<WW;x++){
      const i=y*WW+x,r=m.reg[i],land=landCells[x];
      if(!land){m.t[i]=4;continue;}
      if(land===2){m.t[i]=5;m.b[i]=r;continue;}
      let d2=26*26;
      for(const [other,u,dy2] of near)if(other!==r)d2=Math.min(d2,(x-u)**2+dy2);
      const dx=x-TOWN[r][0],dy=y-TOWN[r][1];
      const town=cityRow.length&&cityRow.some(([left,,right])=>x>=left-12&&x<=right+12);
      const home=town?1:Math.abs(dx)<48&&Math.abs(dy)<48?clamp((48-Math.hypot(dx,dy))/16,0,1):0;
      const border=1-Math.sqrt(d2)/26,cold=r===7;
      const em=N[4](x/38,y/38)*.6+N[5](x/12,y/12)*.4+border*.2-home*.6;
      if(em>.7){m.t[i]=9;m.b[i]=cold?10:r;continue;}
      const baselineWater=home>0||protectedRow.length&&protectedRow.some(([left,,right])=>x>=left&&x<=right);
      const standingCutoff=baselineWater?(cold?.84:.76):lakeThreshold[r];
      const puddleCutoff=baselineWater?.72:puddleThreshold[r];
      const lz=N[8](x/27,y/27)-home*.5;
      const wet=home<.7&&(BIO[r].liquid==='pools'||BIO[r].liquid==='lava');
      const nz=wet?N[1](x/6,y/6):0;
      let k,b=r;
      if(lz>standingCutoff)k=4;
      else if(!cold&&lz>.73)k=5;
      else if(wet&&nz>puddleCutoff)k=4;
      else if(wet&&nz>puddleCutoff-.05)k=5;
      else{
        k=N[0](x/6,y/6)>.57?1:0;
        if(em>.62)b=cold?10:11;
        else if(r!==2&&r!==6&&!cold&&N[6](x/50,y/50)-home>.62)b=9;
      }
      m.t[i]=k;m.b[i]=b;
    }
  }

  function* generateWorld() {
    // Build the destination survey before checking any inherited positions.
    const livingWaters=true;
    const waterAtlas=Geography.selectWaters(livingWaters);
    const n = WW * WH, m = { livingWaters, w: WW, h: WH, t: new Uint8Array(n), b: new Uint8Array(n), reg: new Uint8Array(n), solid: new Uint8Array(n), o: new Uint8Array(n), keep: new Uint8Array(n), blds: [], props: [], ents: [], lights: [], pal: [], dungeon: false, occ: new Map(), terr: [], chunks: new Map(), spots: {} };
    const X2 = { dw: '#8f8a80', df: '#77736c', mt: '#8d8a84' };
    m.pal[0] = Object.assign({}, BIO[1], X2); for (let r = 1; r <= 8; r++) m.pal[r] = Object.assign({}, BIO[r], X2, r === 5 ? { mt: '#5e5450' } : r === 7 ? { mt: '#aab4bc', cap: 1 } : r === 3 ? { mt: '#a08a6a' } : null);
    m.pal[9] = Object.assign({}, BIO[3], X2, { g: '#dcc58a', G: '#cfb574', s: '#e6d6a0', tree: 'none', liquid: 'none', amb: 0, fx: null, ar: 3, mt: '#b89a6a' });      // desert
    m.pal[10] = Object.assign({}, BIO[7], X2, { ar: 7, mt: '#aab4bc', cap: 1 });                                                                                     // snowfield
    m.pal[11] = Object.assign({}, BIO[4], X2, { g: '#8f9478', G: '#84896c', tree: 'scrub', fx: null, amb: 0 });                                                       // stony foothills
    m.pal[12]=Object.assign({},BIO[1],X2,{w:'#386778'}); // Inland freshwater.
    const N = []; for (let i = 0; i < 10; i++) N.push(noise(11 + i)); const q = rng(4242), ix = (x, y) => y * WW + x, inb = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH;
    const T1=TOWN[1];
    m.tallyRiver=new Set();
    const landCells=new Uint8Array(WW);
    const lakeThreshold=[0,.805,.762,.811,.787,.76,.84,.90,.87];
    const puddleThreshold=[0,.72,.722,.72,.72,.72,.805,.85,.815];
    const townBounds=TOWN.slice(1).map((_,i)=>Geography.city(i+1));
    const protectedTerrain=Object.values(WorldAtlas.relocate.camps).filter(site=>site.span).map(site=>{
      const [x,y]=site.proposed,[w,h]=site.span;
      return [x-Math.floor(w/2)-6,y-Math.floor(h/2)-6,x+Math.ceil(w/2)+6,y+Math.ceil(h/2)+6];
    });
    for(let y=0;y<WH;y++){
      if(y%128===0)yield .23*y/WH;
      Geography.terrainRow(y,m.reg,landCells);
      generateTerrainRow(m,y,landCells,N,townBounds,protectedTerrain,lakeThreshold,puddleThreshold);
    }
    yield .23;
    worldPrepareGround(m);
    // Reserve authored banks and water before placement. Bridge fitting still
    // commits the final deck and its separate under-deck water later.
    Geography.forEachFreshwater((x,y,water)=>{
      if(!water.kind) return;
      const i=ix(x,y);
      m.t[i]=4;m.b[i]=12;
    });
    m.townPublic = new Uint8Array(n);
    const rect = (x0, y0, x1, y1, k, pad = 1) => { for (let y = y0 - pad; y <= y1 + pad; y++) for (let x = x0 - pad; x <= x1 + pad; x++) if (inb(x, y)) { const i = ix(x, y); m.keep[i] = 1; if (m.t[i] === 9) { m.solid[i] = 0; m.t[i] = 0; if (m.b[i] !== 10) m.b[i] = 11; } if (m.o[i]) { m.o[i] = 0; m.solid[i] = 0; } if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { if (m.t[i] === 4) { m.solid[i] = 0; m.t[i] = 6; } else if (!(k === 2 && (m.t[i] === 3 || m.t[i] === 6))) m.t[i] = k; } } };
    const road = (a, b2, tile, provisional) => worldRoad(m, a, b2, rect, tile, provisional);
    const protectedEntrances=new Set();
    m.townForecourts=[];
    const put = (x, y, kind, r, o) => { if(protectedEntrances.has(ix(x,y)))return; m.props.push(Object.assign({ x, y, kind, r, solid: 1 }, o)); m.keep[ix(x, y)] = 1; if (!o || o.solid !== 0) m.solid[ix(x, y)] = 1; };
    const lamp = (x, y, r) => { if (m.t[ix(x, y)] === 4 || m.solid[ix(x, y)]) return; put(x, y, 'lamp', r); m.lights.push({ x: x + .5, y: y - .6, r: 44, c: 1 }); };
    const LEGS = WorldAtlas.roads;
    const XA = AD ? AD.chars.extra : {}, pool = AD ? Object.keys(AD.chars.npc) : [], names = r => host.townsfolk(r);
    const EE = (kind, x, y, r, o) => addEnt(m, Object.assign({ kind, x, y, r }, o));
    for (let r = 1; r <= 8; r++) {
      const [cx, cy] = TOWN[r], E = (kind, x, y, o) => EE(kind, x, y, r, o);
      for (let y = cy - 21; y <= cy + 14; y++) for (let x = cx - 26; x <= cx + 26; x++) if (inb(x, y)) { const i = ix(x, y); if (m.t[i] === 4 && m.b[i] !== 0) m.t[i] = 0; if (m.b[i] > 8) m.b[i] = r; }
      const town = townPlans[r];
      townPublicGround(m, r, rect);
      const next = r < 8 ? Geography.regionAnchors[r + 1] : [cx, cy - 60];
      const horizontal = Math.abs(next[0] - cx) > Math.abs(next[1] - cy);
      const ex = r===4?1097:cx+(horizontal?Math.sign(next[0]-cx)*31:6);
      const ey = r===4?1647:cy+(horizontal?-6:Math.sign(next[1]-cy)*25);
      // Keep the former court as a public square and legacy route anchor.
      rect(ex - 3, ey - 3, ex + 3, ey + 3, 3, 0);
      for(let y=ey-3;y<=ey+3;y++)for(let x=ex-3;x<=ex+3;x++)m.townPublic[ix(x,y)]=r;
      const overlapsBuilding=(x,y,w,h,pad=1)=>m.blds.some(b=>x<b.x+b.w+pad&&x+w+pad>b.x&&y<b.y+b.h+pad&&y+h+pad>b.y)
        || m.townForecourts.some(a=>venueOverlapsForecourt(a,x,y,w,h))
        || (r===1&&harbourBuildings.some(([px,py,pw,ph])=>x<px+pw+3&&x+w+3>px&&y<py+ph+3&&y+h+3>py));
      const hasApproach=(x,y,w,h)=>{
        const yy=y+h, xx=x+Math.floor(w/2);
        if(!dryBuildingParcel(m,x,y,w,h)||overlapsBuilding(x,y,w,h)||m.solid[ix(xx,yy)]&&!m.o[ix(xx,yy)])return false;
        for(let ty=y;ty<y+h;ty++)for(let tx=x;tx<x+w;tx++){
          const i=ix(tx,ty);
          if(m.reg[i]!==r||m.townPublic[i]||m.t[i]===2||(m.t[i]===3&&(r!==8||venueCapitalAvenue(tx,ty)))||(m.solid[i]&&!m.o[i]&&m.t[i]!==9))return false;
        }
        return true;
      };
      const findParcel=(w,h,preferred,alternatives=[],fits=()=>true)=>{
        const available=(dx,dy)=>hasApproach(cx+dx,cy+dy,w,h)&&fits(cx+dx,cy+dy);
        const first=[preferred,...alternatives].find(([dx,dy])=>available(dx,dy));
        if(first)return [cx+first[0],cy+first[1]];
        const [dx,dy]=preferred;
        for(let radius=1;radius<=45;radius++)for(let y=dy-radius;y<=dy+radius;y++)for(const x of [...new Set([dx-(radius-Math.abs(y-dy)),dx+(radius-Math.abs(y-dy))])]){
          if(available(x,y))return [cx+x,cy+y];
        }
        return null;
      };
      const bld = (x, y, w, h, slot, sign, options) => {
        const address=Geography.toTownSurvey(r,x,y);
        const moved=r===4&&Object.entries(lakefront.parcels).find(([,parcel])=>parcel.at[0]===x&&parcel.at[1]===y);
        const legacyId=moved?.[0]||'building-'+r+'-'+address.join('-');
        const service=['guild','tavern','work','shop','healer'].includes(slot);
        const serviceId=moved?.[1]?.serviceId || (service?'service:'+r+':'+slot+':'+address.join(':'):null);
        const parts=options||{id:legacyId};
        const leavesFrontsClear=(x,y)=>{
          const candidate={x,y,w,h,slot,r,by:(y+h)*T-1};
          candidate.plan=worldBuildingPlan(candidate,parts);
          return townBuildingFits(candidate,m.blds);
        };
        if(!options&&!moved&&(!hasApproach(x,y,w,h)||!leavesFrontsClear(x,y))){
          const parcel=findParcel(w,h,[x-cx,y-cy],[],leavesFrontsClear);if(!parcel)return;[x,y]=parcel;
        }
        if(!dryBuildingParcel(m,x,y,w,h,!!options||!!moved)){
          if(moved)throw Error('Wet lakefront parcel '+legacyId);
          return;
        }
        if(moved&&(overlapsBuilding(x,y,w,h,0)||!leavesFrontsClear(x,y)))
          throw Error('Obstructed lakefront parcel '+legacyId);
        if(!options?.foundation)rect(x,y,x+w-1,y+h-1,2,1);
        const ob={x,y,w,h,slot,sign,r,by:(y+h)*T-1,townCore:true,serviceId};m.blds.push(ob);
        worldBuilding(m,ob,parts);
        for(const d of ob.plan.doors)for(let run=0;run<=2;run++)protectedEntrances.add(ix(x+d.x+d.facing.x*run,y+d.y+d.facing.y*run));
        m.lights.push({x:x+.9,y:y+h-.6,r:20,c:1},{x:x+w-.9,y:y+h-.6,r:20,c:1});
        return ob;
      };
      for(const slot of ['dojo','bank','casino']){
        const {w,h,diagram,foundation}=Interiors.landmarkPlan(slot,r);
        const [x,y]=townPoint(r, town.lots[slot]);
        const b=bld(x,y,w,h,slot,null,{id:slot+'-'+r,doors:['south'],diagram,foundation});
        if(!b)throw new Error('No dry landmark parcel for '+slot+' in '+host.regionName(r));
        b.townLandmark=slot;
        const forecourt={x:b.x,y:b.y+b.h,w:b.w,h:5,r};
        m.townForecourts.push(forecourt);
        for(let y=forecourt.y;y<forecourt.y+forecourt.h;y++)for(let x=forecourt.x;x<forecourt.x+forecourt.w;x++){
          const i=ix(x,y);
          protectedEntrances.add(i);
          if(m.townPublic[i]||m.t[i]===4||m.t[i]===6||m.solid[i])continue;
          rect(x,y,x,y,2,0);
        }
        if(r===4){
          const {outside}=b.plan.doors[0], i=ix(b.x+outside.x,b.y+outside.y);
          if(!m.solid[i]&&m.t[i]!==4)m.townPublic[i]=r;
        }
        if(slot==='dojo'&&r!==4)b.serviceId='service:'+r+':dojo:'+Geography.toTownSurvey(r,cx+11,cy-19).join(':');
        if(slot==='bank'&&r!==4)b.serviceId='service:'+r+':bank:'+Geography.toTownSurvey(r,cx+10,cy+3).join(':');
        if(slot==='dojo'){
          const {outside}=b.plan.doors[0], door=[b.x+outside.x,b.y+outside.y];
          E('dojo',...door,{name:'Monastery',sub:'Walk through the doorway',venueId:b.plan.id,solid:0});
          m.spots['dojo'+r]=door;
        }
      }
      if(town.lots.civic){
        const [x,y]=townPoint(r,town.lots.civic), {w,h}=Interiors.civic[r];
        const hall=bld(x,y,w,h,'civic',null,venueCivicOptions(r));
        if(!hall)throw new Error('No dry civic parcel in '+host.regionName(r));
      }
      for(const [slot,at,w,h,sign] of [
        ['guild',town.services.guild,7,5,'#c9a23a'], ['tavern',town.services.tavern,7,7,'#8a3a2a'],
        ['work',town.services.work,6,4,'#8f949c'], ['shop',town.services.shop,6,5],
        ['healer',town.services.healer,7,5],
      ]) bld(...townPoint(r,at),w,h,slot,sign);
      town.homes.forEach((at,i)=>bld(...townPoint(r,at),5,4,i%2?'cottage':'house'));
      for (const [dx, dy] of [[-8, -5], [8, -5], [-8, 6], [8, 6], [-15, -1], [15, -1], [-21, 2], [21, 2], [-1, -13], [2, 13], [-12, 12], [12, 12]]) lamp(cx + dx, cy + dy, r);
      if (r === 1) for (const [x, y] of [[cx - 24, cy - 1], [cx - 25, cy + 5], [cx - 26, cy + 5]]) if (m.t[ix(x, y)] !== 4 && !m.solid[ix(x, y)]) put(x, y, 'crate', r);
      const folk = host.folk(r), FP = r===4?[[1085,1607],[1084,1689],[1087,1689]]:
        [[cx - 6, cy - 5], [cx + 6, cy - 5], [cx + 13, cy - 1]];
      folk.forEach((f, i) => { const ak = AD && AD.chars.folk[r][i]; E('npc', FP[i][0], FP[i][1], { i, name: f[0], sub: f[1], ak, pt: portOf(r, i), spr: folkSprite(ak, f[0]) }); });
      const inRm = (slot, dx, dy) => { const o = m.blds.find(b => b.r === r && b.slot === slot && b.enter); return o ? [o.x + o.room.keep[0], o.y + o.room.keep[1]] : [dx, dy]; }, tp = inRm('tavern', cx - 13, cy - 1);
      E('tavern', tp[0], tp[1], { name: 'Tavern keeper', sub: host.tavern(r), ak: XA.tavern, pt: 'G09_1', spr: folkSprite(XA.tavern, 'tav' + r, { apron: '#8a7a5a' }) });
      const [mx,my]=townPoint(r,town.market);
      E('stallkeep', mx+1, my+1, { name: 'Stallkeeper', sub: 'Buys and sells', ak: XA.stall, pt: 'G09_2', spr: folkSprite(XA.stall, 'stall' + r) });
      // Keep the original apron clear so moving a counter doesn't alter the
      // sequence of wilderness scenery rolls. The awning follows its keeper.
      const apron=ix(...townPoint(r,town.marketApron||town.market));
      if(!protectedEntrances.has(apron))m.keep[apron]=1;
      const farmMarket=[[mx-1,my+1],[mx,my+2],[mx+2,my+2],[mx-2,my]].find(([x,y])=>!m.solid[ix(x,y)]&&!m.occ.has(ix(x,y))&&!m.doorApproaches?.has(ix(x,y)));
      if(farmMarket)E('farmmarket',...farmMarket,{name:'Farmers’ market',sub:'Seed, bakers and market stands',solid:0,ok:'pi_cart'});
      // Keep the nursery north of the lakeside trees and west of the Watch arcade.
      const pitch=r===4?[mx+4,my-1]:r===7?[mx-4,my+2]:[mx+3,my+2];
      const nursery=[pitch,[mx+3,my+3],[mx-3,my+2],[mx-3,my+3]]
        .find(([x,y])=>!m.solid[ix(x,y)]&&!m.occ.has(ix(x,y))&&!m.doorApproaches?.has(ix(x,y)));
      if(nursery)E('farmnursery',...nursery,{name:'Town nursery',sub:'Supplied profession work',solid:0,ok:'pi_cabbage'});
      const hk = pool.length ? pool[(r * 5 + 3) % pool.length] : null, hp = m.t[ix(cx - 13, cy + 9)] === 4 || m.solid[ix(cx - 13, cy + 9)] ? [cx - 5, cy + 4] : [cx - 13, cy + 9]; E('healer', hp[0], hp[1], { name: 'Healer', sub: 'Mends and sells potions', ak: hk, spr: folkSprite(hk, 'heal' + r, { top: '#e6e0d0', apron: '#b04a3a' }) });
      { const bk = pool.length ? pool[(r * 3 + 5) % pool.length] : null, bin = inRm('bank', -1, -1), bp = bin[0] > 0 ? bin : [[cx + 12, cy + 9], [cx + 11, cy + 9], [cx + 13, cy + 9], [cx + 12, cy + 10]].find(([x, y]) => !m.solid[ix(x, y)] && m.t[ix(x, y)] !== 4 && !m.occ.has(ix(x, y))) || [cx + 8, cy + 8];
        { const sp = inRm('shop', -1, -1); if (sp[0] > 0) E('shopkeep', sp[0], sp[1], { name: 'Shopkeeper', sub: 'Buys and sells', ak: XA.stall, spr: folkSprite(XA.stall, 'shop' + r, { apron: '#6a5a3a' }) }); }
        E('banker', bp[0], bp[1], { name: 'Banker', sub: 'Your gold and goods, kept safe', ak: (AD && AD.chars.banker && AD.chars.banker[r]) || bk, pt: AD && AD.bankers ? AD.bankers[r] : undefined, spr: folkSprite(bk, 'bank' + r, { top: '#2e4a3a', hat: '#22302a' }) }); }
      E('board', cx - 5, cy - 3, { name: 'Notice board', sub: 'Daily drills', ok: 'board' }); E('bench', cx + 14, cy - 1, { name: 'Workbench', sub: 'Crafting', ok: 'bench' });
      const architectSquare=(x,y)=>[2,3].includes(m.t[ix(x,y)])&&!m.solid[ix(x,y)]&&
        !m.occ.has(ix(x,y))&&!m.doorApproaches?.has(ix(x,y));
      let architectAt;
      for(let d=4;d<=24&&!architectAt;d++)for(let v=-d;v<=d&&!architectAt;v++)
        for(const [x,y] of [[cx+v,cy-d],[cx+d,cy+v],[cx+v,cy+d],[cx-d,cy+v]]){
          if(architectSquare(x,y)&&chartSteps.filter(([dx,dy])=>architectSquare(x+dx,y+dy)).length>=2){
            architectAt=[x,y];break;
          }
        }
      if (architectAt) {
        const ak=pool[(r+4)%pool.length];
        E('architect',...architectAt,{name:Estates.architect(r),sub:'Local house blueprints',ak,
          spr:folkSprite(ak,'architect'+r,{top:'#794f3b',apron:'#aa9572'})});
      }
      { const ck = (AD && AD.chars.croup && AD.chars.croup[r]) || (pool.length ? pool[(r * 7 + 1) % pool.length] : null), cp = m.solid[ix(cx + 8, cy - 4)] || m.occ.has(ix(cx + 8, cy - 4)) ? [cx + 7, cy - 4] : [cx + 8, cy - 4]; E('casino', cp[0], cp[1], { name: 'Floor Manager', sub: 'The card room', ak: ck, pt: AD && AD.casino ? 'G' + (r <= 4 ? 12 : 13) + '_' + ((r - 1) % 4 + 1) : undefined, spr: folkSprite(ck, 'croup' + r, { top: '#5a2a6a', hat: '#2a1a30' }) }); }
      const rk = AD && AD.chars.rival[r];
      const rivalAt=r===4?[1099,1668]:[cx+2,cy+2];
      E('rival', ...rivalAt, { name: host.rivalName(r), sub: 'Candidate', ak: rk, pt: r === 6 ? 'G06_3' : 'G0' + r + '_4', wk: 'R' + r, spr: folkSprite(rk, 'rival' + r, { cloak: '#3a2a3a', hat: '#2a2228' }), wander: 1, home: rivalAt, range: 5, t: 2 });
      let placed = 0; for (let k = 0; k < 60 && placed < 8; k++) { const x = cx - 22 + (q() * 45 | 0), y = cy - 16 + (q() * 28 | 0), i = ix(x, y), tt = m.t[i]; if ((tt !== 2 && tt !== 3) || m.solid[i] || m.occ.has(i)) continue; const ak = pool.length ? pool[(r * 7 + placed * 3 + 1) % pool.length] : null, nm = names(r)[placed % 12]; E('folk', x, y, { name: nm, sub: 'Townsfolk', ak, wk: 'K' + String(host.folkIdx(nm) + 1).padStart(2, '0'), spr: folkSprite(ak, nm + r), wander: 2, t: q() * 3 }); placed++; }
      road([ex, ey + 3], townArrival(r));
      m.spots['boss' + r] = [ex, ey];
    }
    worldGrowCapital(m, EE, put, lamp);
    m.roadParcels=new Set();
    for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)m.roadParcels.add(ix(x,y));
    const reservedLakefrontLots=[...Object.values(lakefront.protectedLots),
      ...Object.values(lakefront.parcels).map(p=>[...p.at,...p.span])];
    for(const [x,y,w,h] of reservedLakefrontLots)
      for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)m.roadParcels.add(ix(xx,yy));
    for(const [a,b2,waypoints] of LEGS){
      const points=[townPoint(a,townPlans[a].gates[b2]),...waypoints.filter(p=>!Geography.inTown(p[0],p[1],9)),townPoint(b2,townPlans[b2].gates[a])];
      for(let j=1;j<points.length;j++)if(!road(points[j-1],points[j],2,true))
        throw Error("No regional road between "+a+" and "+b2+" at "+points[j].join(","));
    }
    worldLakefrontWalks(m,rect,put,lamp);
    const weirBypass=[[939,1920],[920,1920],[920,1960],[963,1960],[963,1950]];
    for(let i=1;i<weirBypass.length;i++)if(!road(weirBypass[i-1],weirBypass[i],2,i===weirBypass.length-1))
      throw Error('No public bypass on the west bank of Split Weir');
    const branch=lakefront.westRoad;
    for(let i=1;i<branch.length;i++)if(!road(branch[i-1],branch[i]))
      throw Error('No west woodland approach from Four Fords');
    yield 0.32;
    worldHarbourDecor(m, put, EE, road);
    delete m.roadParcels;
    for(let r=1;r<=8;r++)townEdges(m,r,put);
    // Keep rock reserved through site generation so existing deterministic placements stay put.
    // Trees, rocks and flowers depend on the ground.
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) { const i = ix(x, y), tt = m.t[i]; if (tt === 4 || tt === 8 || tt === 9) { m.solid[i] = 1; continue; } if (m.keep[i] || tt > 1) continue; const b = m.b[i], bio = m.pal[b], u = q();
      if (b === 9) { if (u < .022) { m.o[i] = 4 + (x & 1); m.solid[i] = 1; } else if (u < .028) m.o[i] = 10; else if (u < .036) { m.o[i] = 6; m.solid[i] = 1; } continue; }
      if (b === 11) { if (u < .07) { m.o[i] = 4 + (x & 1); m.solid[i] = 1; } else if (u < .1) { m.o[i] = 1 + ((x * 7 + y * 3) % 3); m.solid[i] = 1; } else if (u < .12) { m.o[i] = 6; m.solid[i] = 1; } continue; }
      const fz = N[7](x / 32, y / 32), thr = (bio.tree === 'dead' ? .86 : .77) - (fz > .6 ? .2 : fz < .32 ? -.12 : 0);
      if (N[2](x / 3.2, y / 3.2) + u * .22 > thr) { m.o[i] = 1 + ((x * 7 + y * 3) % 3); m.solid[i] = 1; } else { const v = q(); if (v < .012) { m.o[i] = 4 + (x & 1); m.solid[i] = 1; } else if (v < .03) { m.o[i] = 6; m.solid[i] = 1; } else if (v < (fz < .32 ? .14 : .05)) m.o[i] = 7; } }
    for (const e of m.ents) { const i = ix(e.x, e.y); if (m.o[i]) { m.o[i] = 0; m.solid[i] = 0; } m.keep[i] = 1; }
    // space the trees, rocks and bushes: none stands beside or corner to corner with another, or against water, rock or a wall. A path can then never be closed by them.
    m.fo = new Uint8Array(n); { const hard = i => m.solid[i] || m.t[i] === 4 || m.t[i] === 9 || m.t[i] === 8, list = [];
      for (let i = 0; i < n; i++) if (m.o[i] && m.o[i] < 7 && m.solid[i]) { if (m.o[i] < 4) m.fo[i] = 1; list.push(i, m.o[i]); m.solid[i] = 0; m.o[i] = 0; }
      for (let k = 0; k < list.length; k += 2) { const i = list[k], x = i % WW, y = (i / WW) | 0; let fits = x > 0 && y > 0 && x < WW - 1 && y < WH - 1; for (let dy = -1; dy <= 1 && fits; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && hard(i + dy * WW + dx)) { fits = false; break; } if (fits) { m.o[i] = list[k + 1]; m.solid[i] = 1; } } }
    m.seen = worldReach(m);
    yield 0.39;
    // what a place is like, sampled around it: used to put each creature where it belongs
    const probe = (x, y) => { const c = { sea: 0, water: 0, rock: 0, forest: 0, road: 0 }; for (let dy = -6; dy <= 6; dy += 2) for (let dx = -6; dx <= 6; dx += 2) { if (!inb(x + dx, y + dy)) continue; const i = ix(x + dx, y + dy), tt = m.t[i]; if (tt === 4) c[m.b[i] === 0 ? 'sea' : 'water']++; else if (tt === 9) c.rock++; else if (tt === 2) c.road++; if (m.fo[i]) c.forest++; } return c; };
    const fit = { coast: c => c.sea * 3, water: c => c.water * 3 + c.sea, rock: c => c.rock * 3, forest: c => c.forest * 2 - c.road, road: c => Math.min(c.road, 6) * 3 - c.rock, open: c => 20 - c.forest * 2 - c.rock * 3 - c.water * 3 - c.sea * 3 - c.road };
    const WORD = { coast: ['Strand', 'Rocks', 'Shallows'], water: ['Mere', 'Pools', 'Fen'], rock: ['Crags', 'Heights', 'Scree'], forest: ['Wood', 'Thicket', 'Grove'], road: ['Reach', 'Mile', 'Crossing'], open: ['Downs', 'Field', 'Flats'] };
    // Protect each surveyed stadium just as we protect houses. Relocate a
    // conflicting cache locally without rerolling its id or later encounters.
    const cacheExclusions=new Set();
    if(m.livingWaters)for(let r=1;r<=8;r++){
      const {x,y,w,h}=PilgrimageCompetitionGrounds.surveyed(r).parcel;
      for(let v=y-1;v<=y+h;v++)for(let u=x-1;u<=x+w;u++)cacheExclusions.add(ix(u,v));
    }
    for(const [id,[x,y]] of WorldAtlas.ruralDestinations){
      if(!id.startsWith('h'))continue;
      for(let yy=y-4;yy<=y+5;yy++)for(let xx=x-3;xx<=x+9;xx++)
        cacheExclusions.add(ix(xx,yy));
    }
    const free = (x, y) => !Geography.inTown(x, y, 4) && inb(x, y) && x > 12 && y > 12 && x < WW - 13 && y < WH - 13 && m.t[ix(x, y)] < 2 && !Geography.inlandWater(x,y) && !m.keep[ix(x, y)] && !m.solid[ix(x, y)] && m.seen[ix(x, y)];
    for (let r = 1; r <= 8; r++) {
      const [cx, cy] = TOWN[r], taken = [], used = {}, far = (x, y, d) => taken.every(p => Math.hypot(p[0] - x, p[1] - y) >= d);
      const find = (score, dmin, dmax, gap0) => { for (const gap of [gap0, gap0 * .55, 6]) { let best = null, bs = -1e9; for (let k = 0; k < 400; k++) { const a = q() * 6.283, d = dmin + q() * (dmax - dmin), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9); if (!free(x, y) || m.reg[ix(x, y)] !== r || !far(x, y, gap)) continue; const s = score(probe(x, y)) + q() * 2; if (s > bs) { bs = s; best = [x, y]; } } if (best) { taken.push(best); return best; } } return null; };
      // Keep this survey in the site-spacing sequence. The actual entrance is
      // fitted after houses, waterfronts and the public roads are settled.
      if(!shorelineRing(m,WorldAtlas.expedition[r-1],(x,y)=>free(x,y)&&m.reg[ix(x,y)]===r,24))
        find(c=>c.rock*2-c.road,50,90,24);
      // Retain the old survey's draws and spacing without leaving a post or pickup.
      find(c => 10 - c.road * 2, 60, 120, 30);
      for (let pass = 0; pass < 2; pass++) for (const tpl of host.tpls(r)) { const h = host.habitat(tpl);
        const fixed=pass===0&&r!==4&&tpl!=='b102'&&WorldAtlas.huntDestinations.get('hunt:'+r+':'+tpl)?.center;
        const fixedCell=fixed&&ix(...fixed);
        if(fixed&&m.o[fixedCell]&&!m.keep[fixedCell]&&m.t[fixedCell]<2&&
          !Geography.inlandWater(...fixed)){
          m.o[fixedCell]=0;m.solid[fixedCell]=0;
        }
        const legal=fixed&&m.reg[fixedCell]===r&&m.t[fixedCell]<2&&!m.keep[fixedCell]&&
          !m.solid[fixedCell]&&!m.occ.has(fixedCell)&&
          !Geography.inlandWater(...fixed);
        const generated=legal&&free(...fixed)?null:find(fit[h],38,132,30);
        const c=legal?fixed:generated;
        if(c===fixed&&!generated)taken.push(c); if (!c) continue; const w = WORD[h][(used[h] = (used[h] || 0) + 1) % 3]; m.terr.push({ r, tpl, x: c[0], y: c[1], n: 5, rad: 11, hab: h, agg: host.hunts(tpl), name: host.monName({ tpl }).split(' ').pop() + ' ' + w }); }
      for (let k = 0; k < 5; k++) {
        const suggested=find(co=>8-co.road*3+co.forest,60,132,26);
        if(!suggested)continue;
        const c=cacheExclusions.has(ix(...suggested))?shorelineRing(m,suggested,
          (x,y)=>free(x,y)&&m.reg[ix(x,y)]===r&&!cacheExclusions.has(ix(x,y))&&!m.occ.has(ix(x,y)),14):suggested;
        if(!c)continue;
        EE('cache', c[0], c[1], r, { name: 'An old chest', sub: 'Open', cid: r + '-' + k, ok: host.cacheOpen(r + '-' + k) ? 'chestopen' : 'chest' }); }
    }
    for (let r = 1; r <= 8; r++) { const [cx, cy] = TOWN[r], spots = []; for (let k = 0, tries = 0; k < 14 && tries < 4000; tries++) { const a = q() * 6.283, d = 30 + q() * 110, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9); if (!free(x, y) || m.reg[ix(x, y)] !== r || spots.some(p => Math.hypot(p[0] - x, p[1] - y) < 16) || m.terr.some(t => t.r === r && Math.hypot(t.x - x, t.y - y) < 14)) continue; spots.push([x, y]); const b = m.b[ix(x, y)], pc = probe(x, y), cls = pc.sea + pc.water > 3 ? (pc.sea > pc.water ? 'coast' : 'water') : pc.rock > 4 ? 'rock' : pc.forest > 9 ? 'forest' : 'open', wl = k % 2 ? host.wild(r, cls) : [], tpl = wl.length ? wl[(x + y + k) % wl.length] : b === 10 ? 'a8' : b === 11 || pc.rock > 4 ? 'a6' : b === 9 ? 'a4' : pc.forest > 9 ? (k % 2 ? 'a2' : 'a3') : ['a1', 'a5', 'a7', 'a4'][k % 4]; m.terr.push({ r, tpl, x, y, n: 3, rad: 6 }); k++; } }
    const gullQuay=WorldAtlas.huntDestinations.get('hunt:1:b102');
    // Existing saves identify these three lives by their original territory.
    m.terr.push({r:1,tpl:'b102',starterGulls:true,x:gullQuay.center[0],y:gullQuay.center[1],
      lifeOrigin:[994,2129],n:3,rad:2,hab:'open',name:gullQuay.name});
    // the road has people on it, and a fire at the middle of every long leg
    LEGS.slice(0, 7).forEach(([a, b2], lj) => [1 / 3, 2 / 3].forEach((fr, fi) => { const li = lj * 2 + fi, mx = Math.round(TOWN[a][0] + (TOWN[b2][0] - TOWN[a][0]) * fr), my = Math.round(TOWN[a][1] + (TOWN[b2][1] - TOWN[a][1]) * fr); let c = null; for (let d = 0; d < 40 && !c; d++) for (let k = 0; k < 16; k++) { const x = mx + Math.round(Math.cos(k * .39) * d), y = my + Math.round(Math.sin(k * .39) * d); if (inb(x, y) && m.t[ix(x, y)] === 2 && !m.solid[ix(x, y)]) { c = [x, y]; break; } } if (!c) return;
      const r = m.reg[ix(c[0], c[1])] || a; let s = null; for (const [dx, dy] of [[3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, -3]]) { const x = c[0] + dx, y = c[1] + dy; if (inb(x, y) && m.t[ix(x, y)] < 2 && !m.solid[ix(x, y)] && !m.occ.has(ix(x, y))) { s = [x, y]; break; } } if (!s) return;
      if (m.o[ix(s[0], s[1])]) m.o[ix(s[0], s[1])] = 0; EE('camp', s[0], s[1], r, { name: 'Campfire', sub: 'Rest', ok: 'fire' }); m.lights.push({ x: s[0] + .5, y: s[1], r: 46, c: 2, fl: 1 }); m.keep[ix(s[0], s[1])] = 1; m.spots['camp' + li] = s;
      const pk = pool.length ? pool[(li * 5 + 2) % pool.length] : null, px2 = s[0] + (m.solid[ix(s[0] + 1, s[1])] ? -1 : 1); if (inb(px2, s[1]) && !m.solid[ix(px2, s[1])] && m.t[ix(px2, s[1])] !== 4) EE('peddler', px2, s[1], r, { name: 'Wayfarer', sub: 'Trades on the road', ak: pk, spr: folkSprite(pk, 'way' + li, { cloak: '#5a4a3a', hat: '#3a3228' }) }); }));
    let rw = 0; for (let k = 0; k < 12000 && rw < 44; k++) { const x = 14 + (q() * (WW - 28) | 0), y = 14 + (q() * (WH - 28) | 0), i = ix(x, y), r = m.reg[i]; if (m.t[i] !== 2 || m.solid[i] || m.occ.has(i) || Math.hypot(x - TOWN[r][0], y - TOWN[r][1]) < 34) continue; const ak = pool.length ? pool[(rw * 3 + 5) % pool.length] : null, nm = ['Carter', 'Pilgrim', 'Peddler', 'Courier', 'Drover', 'Tinker'][rw % 6]; EE('folk', x, y, r, { name: nm, sub: 'On the road', ak, wk: 'K' + String((rw % 12) + 1).padStart(2, '0'), spr: folkSprite(ak, nm + rw), wander: 3, t: q() * 3 }); rw++; }
    // Working harbours and ferry piers were authored before population placement.
    m.seen = worldReach(m);
    // ---- the living world: homesteads, places to find, fishing water, wanderers, strays. Its own random stream, so nothing placed before it ever moves. ----
    m.sites = []; m.fields = [];
    { let sd = 90210; const g = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, gi = k => Math.floor(g() * k), HAS = k => !!(AD && AD.mobs.at[k]);
      const CF = (AD && AD.chars.country) || {}, FACE = (AD && AD.faces) || {};
      const SFB = { s1: 'a7', s2: 'a5', s3: 'a3', s6: 'a5', s8: 'a6' }, stockTpl = t => t === 's4' || HAS(t) || t[0] === 'a' ? t : SFB[t];   // until the farm animals are drawn, the nearest wild one stands in
      const openT = i => m.t[i] < 2 || m.t[i] === 5;
      const clearAt = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { if (x < 14 || y < 14 || x > WW - 15 || y > WH - 15) return false; const i = ix(x, y); if (!openT(i) || Geography.inlandWater(x,y) || m.keep[i] || m.occ.has(i) || (m.solid[i] ? !m.o[i] : !m.seen[i])) return false; } return true; };   // trees may be cleared; open ground must be reachable
      const claim = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = ix(x, y); m.keep[i] = 1; if (m.o[i]) { m.o[i] = 0; m.solid[i] = 0; } } };
      const placed = [];
      const surveyedLot=(id,r,dx,dy,w,h)=>{
        const at=WorldAtlas.ruralDestinations.get(id);
        if(!at)return null;
        const [x,y]=[at[0]-dx,at[1]-dy];
        if(m.reg[ix(x,y)]!==r)return null;
        if(!clearAt(x-1,y-1,w+2,h+2)){
          // Incidental stones or shrubs in the setback do not move a
          // surveyed parcel with an otherwise clear occupied footprint.
          if(!clearAt(x,y,w,h))return null;
        }
        const lot=[x,y];
        placed.push(lot);
        return lot;
      };
      const spot = (r, w, h, dmin, dmax, gap, want, required = false, accept = null) => {
        const [cx, cy] = Geography.regionAnchors[r]; let best = null, bs = -1e9;
        const fits = (x, y, separation) => inb(x, y) && m.reg[ix(x, y)] === r
          && clearAt(x - 1, y - 1, w + 2, h + 2)
          && !placed.some(p => Math.hypot(p[0] - x, p[1] - y) < separation);
        for (let k = 0; k < 300; k++) {
          const a = g() * 6.283, d = dmin + g() * (dmax - dmin), x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9);
          if (!fits(x, y, gap)) continue;
          if (!want) { best = [x, y]; break; }
          const score = want(probe(x + (w >> 1), y + (h >> 1))) + g();
          if (score > bs) { bs = score; best = [x, y]; }
          if (k > 90 && best) break;
        }
        // Check the published anchor as well as the parcel origin. Recover a
        // cross-border choice without consuming the following sites' random stream.
        if (accept && best && !accept(...best)) best = null;
        // Required saved-world identities cannot disappear when an island has less flat ground.
        if (!best && required) for (const separation of [gap * .4, 2, 0]) {
          for (let d = dmin; d <= dmax + 40 && !best; d++) for (let offset = -d; offset <= d && !best; offset++) {
            for (const [x, y] of [[cx + offset, cy - d], [cx + offset, cy + d], [cx - d, cy + offset], [cx + d, cy + offset]])
              if (fits(x, y, separation) && (!accept || accept(x, y))) { best = [x, y]; break; }
          }
          if (best) break;
        }
        if (!best && required) throw new Error('No reachable plot for required region ' + r + ' site');
        if (best) placed.push(best);
        return best;
      };
      const house = (x, y, w, h, slot, r) => { for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.solid[ix(xx, yy)] = 1; const ob = { x, y, w, h, slot, sign: '#7a5a3a', r, by: (y + h) * T - 1 }; if (w >= 4 && h >= 4) worldBuilding(m, ob); m.blds.push(ob); m.lights.push({ x: x + w / 2, y: y + h - .6, r: 22, c: 1 }); };
      const prop = (x, y, kind, r, solid) => { const i = ix(x, y); if (m.solid[i] || m.occ.has(i)) return; m.props.push({ x, y, kind, r, solid: solid ? 1 : 0 }); if (solid) m.solid[i] = 1; };
      const YARD = { farmer: [['pi_wheat', 0], ['pi_cabbage', 0], ['pi_wheat', 0], ['pi_hay', 1], ['pi_trough', 1]], shepherd: [['pi_hay', 1], ['pi_trough', 1], ['pi_fence', 1], ['pi_fence', 1]], miller: [['pi_wheat', 0], ['pi_wheat', 0], ['pi_cart', 1], ['pi_hay', 1]], fisher: [['pi_nets', 1], ['pi_fishbarrel', 1], ['pi_traps', 1]], hunter: [['pi_hides', 1], ['pi_woodpile', 1]], trapper: [['pi_hides', 1], ['pi_hides', 1], ['pi_woodpile', 1]], hermit: [['pi_cairn', 1], ['pi_cabbage', 0]], herbalist: [['pi_cabbage', 0], ['pi_cabbage', 0], ['pi_beehives', 1]], beekeeper: [['pi_beehives', 1], ['pi_beehives', 1], ['pi_cabbage', 0]], woodcutter: [['pi_woodpile', 1], ['pi_woodpile', 1], ['pi_cart', 1]], miner: [['pi_cart', 1], ['crate', 1], ['pi_woodpile', 1]] };
      const YPOS = [[6, 5], [7, 5], [8, 5], [9, 3], [6, 3], [8, 3]];
      for (let r = 1; r <= 8; r++) {
        const tp = host.tpls(r), [cx, cy] = Geography.regionAnchors[r];
        host.homeRoles(r).forEach((role, k) => {   // seven homesteads: a house, its owner at the door, a yard, and the animals about the place
          const R = host.settler(role), want = role === 'fisher' ? c => c.water * 2 + c.sea * 2 - c.rock : role === 'miner' ? c => c.rock * 2 - c.water : role === 'woodcutter' || role === 'hunter' || role === 'hermit' ? c => c.forest - c.water : c => 12 - c.forest - c.rock * 2 - c.water * 2 - c.sea * 2;
          const protectedLot=lakefront.protectedLots['h'+r+'-'+k];
          const p = protectedLot?.slice(0,2) || surveyedLot('h'+r+'-'+k,r,2,3,11,8) || spot(r, 11, 8, 34, 136, 28, want, true); if (!p) return; const x = p[0], y = p[1], b = m.b[ix(x + 2, y + 2)], slot = b === 9 ? 'adobe' : b === 10 ? 'lodge' : r === 2 && role !== 'miller' ? 'stilt' : R.slot, hid = 'h' + r + '-' + k, nm = host.settlerName(hid, role);
          claim(x, y, 11, 8); house(x + 1, y, 4, 3, slot, r); if (role === 'farmer') house(x + 6, y, 4, 3, 'barn', r); else if (role === 'shepherd') house(x + 6, y, 4, 3, 'stable', r);
          const ak = CF[role === 'fisher' && k % 2 ? 'fisher2' : role] || (pool.length ? pool[(r * 11 + k * 7 + 3) % pool.length] : null); EE('home', x + 2, y + 3, r, { name: nm, sub: R.n, hid, role, ak, pt: FACE[role], spr: folkSprite(ak, nm) });
          (YARD[role] || []).forEach((q2, j) => prop(x + YPOS[j][0], y + YPOS[j][1], q2[0], r, q2[1]));
          if (b !== 9 && b !== 10 && b !== 5 && b !== 6) { if (role === 'farmer' || role === 'miller') m.fields.push([x + 5, y + 4, 5, 3]); else if (role === 'herbalist' || role === 'beekeeper' || role === 'hermit') m.fields.push([x + 5, y + 4, 4, 2]); }   // a ploughed patch under the crops
          R.stock.forEach((t0, j) => { const t = stockTpl(t0), sx = x + 4 + j * 2, sy = y + 6; if (!t || m.solid[ix(sx, sy)] || m.occ.has(ix(sx, sy))) return; EE('stock', sx, sy, r, { name: host.stockName(t0), tpl: t, st: t0, spr: t0==='s4'?null:monSprite(t), wander: 1, home: [x + 5, y + 5], range: 4, yard: [x, y + 4, x + 10, y + 7], t: g() * 3 }); });
          m.sites.push({ id: hid, kind: 'home', role, name: nm, x: x + 2, y: y + 3, r });
        });
        // places to find: eight small ones, and a tower, a shrine and a ruin
        const {kinds,seed}=host.landmarkSurvey(r);
        sd=seed;
        kinds.forEach((pk, k) => { const protectedLot=lakefront.protectedLots['p'+r+'-'+k];
          const p = protectedLot?.slice(0,2) || surveyedLot('p'+r+'-'+k,r,1,1,3,3) || spot(r, 3, 3, 28, 140, 20, pk === 'hollow' ? c => c.forest : null, true); if (!p) return; const P0 = host.place(pk), pid = 'p' + r + '-' + k; claim(p[0], p[1], 3, 3); EE('poi', p[0] + 1, p[1] + 1, r, { name: P0[0], sub: P0[1], pk, pid, ok: 'pi_' + pk }); m.sites.push({ id: pid, kind: 'poi', pk, name: P0[0], x: p[0] + 1, y: p[1] + 1, r }); });
        [['tower', 3, 4], ['shrine', 3, 3], ['ruin', 4, 3]].forEach(([pk, w, h]) => {
          const p = surveyedLot('p'+r+'-'+pk,r,1+(w>>1),h,w+2,h+2) || spot(r, w + 2, h + 2, 40, 138, 26, pk === 'tower' ? c => c.rock - c.forest : null, true);
          if (!p) return;
          const id='p'+r+'-'+pk, name=host.place(pk)[0];
          claim(p[0],p[1],w+2,h+2);
          house(p[0]+1,p[1],w,h,pk,r);
          const site={id,kind:'poi',pk,name,x:p[0]+1+(w>>1),y:p[1]+h,r};
          m.blds.at(-1).ruralSite=site;
          m.sites.push(site);
        });
        // fishing water: a patch of shallows with reachable ground beside it
        let fs=0;
        for(;fs<9;fs++){
          const fid='f'+r+'-'+fs, destination=WorldAtlas.fishingDestinations.get(fid);
          if(!destination)break;
          const [x,y]=destination.water;
          if(m.occ.has(ix(x,y)))break;
          EE('fish',x,y,r,{name:'Fishing water',sub:'Fish',fid});
          m.sites.push({id:fid,kind:'fish',name:'Fishing water',x,y,r});
        }
        for (let k = 0; k < 1400 && fs < 9; k++) { const a = g() * 6.283, d = 18 + g() * 124, x0 = Math.round(cx + Math.cos(a) * d), y0 = Math.round(cy + Math.sin(a) * d * .9), dv = D4[gi(4)]; if (!inb(x0, y0) || m.reg[ix(x0, y0)] !== r || m.t[ix(x0, y0)] === 4 || m.solid[ix(x0, y0)] || !m.seen[ix(x0, y0)]) continue;
          let x = x0, y = y0, hit = false; for (let s2 = 0; s2 < 9; s2++) { const nx = x + dv[0], ny = y + dv[1]; if (!inb(nx, ny) || nx < 3 || ny < 3 || nx > WW - 4 || ny > WH - 4) break; if (m.t[ix(nx, ny)] === 4) { hit = !m.solid[ix(x, y)] && m.seen[ix(x, y)] && !m.occ.has(ix(nx, ny)); x = nx; y = ny; break; } if (m.solid[ix(nx, ny)]) break; x = nx; y = ny; }
          if (!hit || m.sites.some(s2 => s2.kind === 'fish' && Math.hypot(s2.x - x, s2.y - y) < 16)) continue; const fid = 'f' + r + '-' + fs; EE('fish', x, y, r, { name: 'Fishing water', sub: 'Fish', fid }); m.sites.push({ id: fid, kind: 'fish', name: 'Fishing water', x, y, r }); fs++; }
        // people on foot away from the roads
        host.roamRoles(r).forEach((role, k) => { for (let tries = 0; tries < 200; tries++) { const a = g() * 6.283, d = 24 + g() * 110, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9); if (!free(x, y) || m.occ.has(ix(x, y)) || m.reg[ix(x, y)] !== r) continue; const hid = 'w' + r + '-' + k, nm = host.settlerName(hid, role), ak = CF[role] || (pool.length ? pool[(r * 5 + k * 13 + 1) % pool.length] : null);
          const fixed=WorldAtlas.ruralDestinations.get(hid);
          const f=fixed&&ix(...fixed);
          const preservesHome=fixed&&!m.occ.has(f)&&m.reg[f]===r&&m.t[f]<2&&!m.keep[f]&&
            !Geography.inlandWater(...fixed)&&(!m.solid[f]||m.o[f]);
          if(preservesHome&&m.o[f]){m.o[f]=0;m.solid[f]=0;}
          const [hx,hy]=preservesHome?fixed:[x,y];
          EE('home', hx, hy, r, { name: nm, sub: host.settler(role).n, hid, role, ak, pt: FACE[role], hop: CF[role] ? 1 : 0, wk: CF[role] ? null : 'K' + String(((r * 3 + k * 5) % 12) + 1).padStart(2, '0'), spr: folkSprite(ak, nm), wander: 1, home: [hx, hy], range: 12, t: g() * 3 }); m.sites.push({ id: hid, kind: 'roam', role, name: nm, x:hx, y:hy, r }); break; } });   // a drawn tinker looks like a tinker; without a walk sheet of his own he bobs along
        // lone creatures off their grounds, and more wild animals
        for (let k = 0, tries = 0; k < 26 && tries < 3000; tries++) { const a = g() * 6.283, d = 26 + g() * 116, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9); if (!free(x, y) || m.reg[ix(x, y)] !== r || m.sites.some(s2 => Math.hypot(s2.x - x, s2.y - y) < 9)) continue; const tpl = tp[gi(tp.length)]; m.terr.push({ r, tpl, x, y, n: 1, rad: 5, hab: host.habitat(tpl), agg: host.hunts(tpl), stray: 1 }); k++; }
        for (let k = 0, tries = 0; k < 10 && tries < 2000; tries++) { const a = g() * 6.283, d = 26 + g() * 116, x = Math.round(cx + Math.cos(a) * d), y = Math.round(cy + Math.sin(a) * d * .9); if (!free(x, y) || m.reg[ix(x, y)] !== r) continue; const b = m.b[ix(x, y)], pc = probe(x, y), tpl = b === 10 ? 'a8' : b === 11 || pc.rock > 4 ? 'a6' : b === 9 ? 'a4' : pc.forest > 9 ? (k % 2 ? 'a2' : 'a3') : ['a1', 'a5', 'a7', 'a4', 'a2'][k % 5]; m.terr.push({ r, tpl, x, y, n: 3 + gi(2), rad: 7, stray: 1 }); k++; }
      }
    }
    cartographyShops(m);
    venueSetup(m);
    // Open flat rock after site placement. Raised art stamps its measured silhouette.
    for(let i=0;i<n;i++)if(m.t[i]===9&&!m.keep[i])m.solid[i]=0;
    m.saddle = MountainTerrain.saddle(m);
    for (const [x, y, radius] of m.saddle?.path || []) {
      for (let dy = -radius; dy <= radius; dy++) {
        const i = ix(x, y + dy);
        if ([0, 1, 5, 9].includes(m.t[i])) m.keep[i] = 1;
      }
    }
    const mountains=[],stationaryRocks=[],mountainSolids=new Set(),fixedRocks=new Set(),paintedSolids=new Set();
    const rockReserved=rockReservedCells(m);
    // Keep separate rocky paintings from overlapping at their original packed size.
    const survey = MountainTerrain.plan(m);
    let surveyed = survey.next();
    while (!surveyed.done) {
      yield .40 + surveyed.value * .01;
      surveyed = survey.next();
    }
    const { ids: formationIds, formations } = surveyed.value;
    m.rockFormations = formations.slice(1);
    let cov = null; m.ranges = [];
    if (AD && AD.ranges) { const RG = AD.ranges, hasR = k => !!RG[k]; cov = new Uint8Array(n);
      const widths = MountainTerrain.widths;
      // A complete range needs an unbroken first row. Skip gaps in the
      // seven width passes without changing the order of eligible starts.
      const minWidth=Math.min(...widths),spans=[];
      for(let y=3;y<WH-3;y++){
        const row=spans[y]=[],line=y*WW;
        for(let x=3;x<WW-3;){
          if(m.t[line+x]!==9){x++;continue;}
          const left=x++;
          while(x<WW-3&&m.t[line+x]===9)x++;
          if(x-left>=minWidth)row.push([left,x]);
        }
      }
      for (const [pass,w] of widths.entries()) for (let y = 3; y < WH - 3; y++) {
        if((y-3)%384===0)yield .4+.05*(pass+y/WH)/widths.length;
        for(const [left,end] of spans[y])for(let x=left;x+w<=end&&x+w<WW-3;x++){
          const i=ix(x,y);
          if(cov[i]||cov[i+w-1])continue;
          const region = m.reg[ix(x + (w >> 1), y)], formation = formations[formationIds[i]];
          const set = MountainTerrain.artFor(region, w, formation).filter(hasR);
          if (!set.length) continue;
          const k = set[Math.floor(hash(x, y, 71) * set.length)], sw = w;
          const hh = sw * RG[k][1] / RG[k][0], d = Math.max(2, Math.ceil(hh - .4));
          if (y + d >= WH - 3) continue;
          let ok = m.t[ix(x, y + d - 1)] === 9 && m.t[ix(x + w - 1, y + d - 1)] === 9; for (let yy = y; yy < y + d && ok; yy++) for (let xx = x; xx < x + w; xx++) { const j = ix(xx, yy); if (m.t[j] !== 9 || m.keep[j] || cov[j]) { ok = false; break; } } if (!ok) continue;
          const range={x,y:y+d,w:sw,h:hh,k,flip:hash(x,y,72)<.5?1:0};
          const rock={art:range,left:x,bottom:range.y,width:sw,height:hh,profile:ROCK_PROFILES['range'+k],flip:range.flip,range:true};
          if(rockSilhouette(m,rock,hh,true).some(i=>protectedRockCell(m,i,rockReserved)))continue;
          for (let yy = y; yy < y + d; yy++) for (let xx = x; xx < x + w; xx++) cov[ix(xx, yy)] = 1;
          rock.cells=rockSilhouette(m,rock,hh);
          stampRock(m,rock.cells,mountainSolids,paintedSolids);
          mountains.push(rock);
          m.ranges.push(range);
        }
      }
    }
    // mountain and desert scenery, placed only once its art is in the pack. It uses its own random stream, so nothing else in the world moves.
    if (AD && AD.scen) { let sd = 77123; const g = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, SN = AD.scen, pkc = new Uint8Array(n);
      const add = (x, y, k, solid, sc) => {
        if (!SN[k]) return;
        const i=ix(x,y),rock=m.t[i]===9;
        const art={x,y,kind:'sc_'+k,r:m.reg[i]||1,solid:rock||solid?1:0,sc:sc||0};
        if(rock){
          const scale=sc||1,profile=ROCK_PROFILES[k],width=SN[k][2]*scale/(K*T),height=SN[k][3]*scale/(K*T);
          const shape={art,left:x+.5-width/2,bottom:y+(15+scale)/T,width,height,profile};
          const cells=profile?rockSilhouette(m,shape,height):[];
          if(profile&&rockSilhouette(m,shape,height,true).some(i=>protectedRockCell(m,i,rockReserved)))return;
          if(profile)art.rockBase=shape.bottom;
          const grows=TALL_SCENERY.test(k);
          if(!stampRock(m,cells,grows?mountainSolids:undefined,paintedSolids)){
            if(profile){
              shape.anchor=i;
              if(!m.solid[i])paintedSolids.add(i);
            }
            m.solid[i]=1;fixedRocks.add(i);
          }
          if(grows)mountains.push({...shape,cells});
          else if(profile)stationaryRocks.push({...shape,cells});
          if(!grows)for(const at of cells)fixedRocks.add(at);
        }else if(solid)m.solid[i]=1;
        m.props.push(art);
      };
      const LOW = ['ridge0', 'ridge1', 'cliff', 'boulders', 'pine', 'arch', 'boulders'], DES = ['cactus0', 'cactus1', 'cactus2', 'sandstone0', 'sandstone1', 'palm0', 'palm1', 'dune', 'thorn', 'dbones', 'pot', 'oasis'];
      for (let y = 8; y < WH - 8; y += 3) {
        if((y-8)%192===0)yield .45+.05*y/WH;
        for (let x = 8; x < WW - 8; x += 3) { const xx = x + (g() * 3 | 0), yy = y + (g() * 3 | 0), i = ix(xx, yy), u = g(), v = g(); if (m.keep[i]) continue;
          if (m.t[i] === 9) { if ((cov && cov[i]) || m.solid[i]) continue; let inner = true; for (let dy = -2; dy <= 2 && inner; dy += 2) for (let dx = -2; dx <= 2; dx += 2) if (m.t[ix(xx + dx, yy + dy)] !== 9) { inner = false; break; }
            if (pkc[i]) continue;
            const formation = formations[formationIds[i]];
            const peakChance = MountainTerrain.regions[m.reg[i] || 1].peaks;
            inner = inner && formation?.category === 'range';
            if (inner ? u < peakChance : u < (formation?.category === 'outcrop' ? .24 : .28)) {
              const k = formation?.category === 'outcrop' ? 'boulders' : inner ? (m.b[i] === 10 || m.reg[i] === 7 ? 'snowpeak' + (v * 2 | 0) : 'peak' + (v * 3 | 0)) : LOW[v * LOW.length | 0]; if (!inner || !SN[k]) { add(xx, yy, k); continue; }
              let sc = 0, x0 = 0, x1 = 0, y0 = 0; for (const s0 of [2.2, 1.7, 1.3]) { const wt = Math.ceil(SN[k][2] / 3 / 16 * s0), ht = Math.ceil(SN[k][3] / 3 / 16 * s0); x0 = xx - (wt >> 1); x1 = x0 + wt - 1; y0 = yy - ht + 1; let ok = x0 > 2 && y0 > 2 && x1 < WW - 3; for (let ty = y0; ty <= yy && ok; ty++) for (let tx = x0; tx <= x1; tx++) { const j = ix(tx, ty); if (m.t[j] !== 9 || (cov && cov[j]) || pkc[j]) { ok = false; break; } } if (ok) { sc = s0; break; } }
              if (!sc) { add(xx, yy, k); continue; } for (let ty = y0; ty <= yy; ty++) for (let tx = x0; tx <= x1; tx++) pkc[ix(tx, ty)] = 1; add(xx, yy, k, 0, sc); } }
          else if (m.b[i] === 9 && m.t[i] !== 2 && m.t[i] !== 3 && m.t[i] !== 4 && !m.solid[i] && !m.o[i] && !m.occ.has(i) && u < .05) { const k = DES[v * (v < .55 ? 7 : DES.length) | 0]; add(xx, yy, k, /cactus|sandstone|palm/.test(k)); }
        }
      }
    }
    // If the pack has no full ranges, the chunk renderer draws peaks at these anchors.
    if(!m.ranges.length)for(let i=0;i<n;i++){
      if(m.t[i]===9&&!m.keep[i]&&hash(i%WW,Math.floor(i/WW),91)<=.64)m.solid[i]=1;
    }
    // small things that only exist as drawn art: set about the farms, waters and camps once the pack has them. Their own random stream again.
    if (AD && AD.places) { let sd = 4411; const g = () => { sd = (Math.imul(sd, 1664525) + 1013904223) >>> 0; return sd / 4294967296; }, PL = AD.places;
      const propCells=new Set();
      for(const {x,y} of m.props)if(Number.isInteger(x)&&Number.isInteger(y)&&inb(x,y))propCells.add(ix(x,y));
      const deco = (x, y, k, r, solid, wet) => { if (!PL[k] || !inb(x, y) || x < 3 || y < 3 || x > WW - 4 || y > WH - 4) return false; const i = ix(x, y); if (m.occ.has(i) || propCells.has(i)) return false; if (wet ? m.t[i] !== 4 : (m.solid[i] || m.t[i] > 5 || m.t[i] === 2 || m.t[i] === 3 || m.t[i] === 4)) return false;
        if (solid) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && m.solid[ix(x + dx, y + dy)]) return false; m.solid[i] = 1; }   // a solid thing only where it cannot close a gap
        m.props.push({ x, y, kind: 'pi_' + k, r, solid: solid ? 1 : 0 }); propCells.add(i); return true; };
      for (const st of m.sites) { const r = st.r, b = m.b[ix(st.x, st.y)];
        if (st.kind === 'home') { const x = st.x - 2, y = st.y - 3; if (st.role === 'farmer') { deco(x + 9, y + 5, 'scarecrow', r, 0); deco(x + 10, y + 3, 'coop', r, 1); deco(x + 10, y + 6, 'haystack', r, 1); } else if (st.role === 'shepherd') { for (let k = 0; k < 4; k++) deco(x + 5 + k, y + 7, k === 2 ? 'gate' : 'fence', r, 0); deco(x + 10, y + 5, 'haystack', r, 1); }
          else if (st.role === 'fisher') { deco(x + 9, y + 5, 'fishrack', r, 1); deco(x + 6, y + 6, 'rowboat', r, 0); } else if (st.role === 'miller') deco(x + 10, y + 5, 'haystack', r, 1); else if (st.role === 'miner') deco(x + 9, y + 5, 'crates', r, 1); else if (st.role === 'hunter' || st.role === 'trapper') deco(x + 9, y + 5, 'pot', r, 0);
          deco(x + 5, y + 3, 'lantern', r, 0); }
        else if (st.kind === 'roam') { deco(st.x - 1, st.y - 1, 'tent', r, 1); deco(st.x + 1, st.y - 1, 'pot', r, 0); deco(st.x + 1, st.y + 1, 'bedroll', r, 0); const ex = { tinker: ['rug', 'crates'], minstrel: ['stool', 'banner'], pilgrim: ['lantern'], forager: ['hides'] }[st.role] || []; ex.forEach((k, j) => deco(st.x - 2 + j * 4, st.y + 1, k, r, 0)); }
        else if (st.kind === 'fish') { const lava = m.pal[b] && m.pal[b].liquid === 'lava', cold = b === 7 || b === 10; let nW = 0, nL = 0;
          for (let k = 0; k < 40 && (nW < 4 || nL < 2); k++) { const x = st.x + Math.round((g() - .5) * 7), y = st.y + Math.round((g() - .5) * 7), u = g(); if (!inb(x, y) || (x === st.x && y === st.y)) continue; const i = ix(x, y);
            if (m.t[i] === 4 && nW < 4 && !lava) { let shore = false; for (const [dx, dy] of D4) if (m.t[ix(x + dx, y + dy)] !== 4) shore = true; if (deco(x, y, cold ? 'wetrock' : shore ? (u < .7 ? 'reeds' : 'wetrock') : (u < .6 ? 'lilies' : u < .8 ? 'buoy' : 'wetrock'), r, 0, 1)) nW++; }
            else if (m.t[i] !== 4 && nL < 2 && deco(x, y, nL ? 'driftwood' : (u < .4 ? 'rowboat' : u < .7 ? 'traps' : 'driftwood'), r, 0)) nL++; } }
        else if (st.kind === 'poi' && st.pk === 'ruin') { deco(st.x - 3, st.y, 'ruinwall', r, 1); deco(st.x + 3, st.y + 1, 'ruinwall', r, 1); } }
      const dk = m.spots.dock; if (dk) { deco(dk[0] - 7, dk[1] - 3, 'sailboat', 1, 0, 1); deco(dk[0] - 9, dk[1] + 4, 'sailboat', 1, 0, 1); deco(dk[0] - 6, dk[1] + 3, 'buoy', 1, 0, 1); deco(dk[0] - 11, dk[1] - 1, 'buoy', 1, 0, 1); } }
    if (AD) for (const o of m.blds) {
      if (o.enter || o.modular) continue;
      const ext=legacyRearRows(o);
      for (let yy = o.y - 1; yy >= o.y - ext; yy--) for (let xx = o.x; xx < o.x + o.w; xx++) { if (!inb(xx, yy)) continue; const i = ix(xx, yy); if (m.solid[i] || m.t[i] === 4 || m.occ.has(i) || m.ents.some(e => e.x === xx && e.y === yy)) continue; m.solid[i] = 1; } }
    // Scatter can place an obstacle in the skiff seller's departure lane.
    // Keep the same random stream and reserve the water for a full hull.
    const launch=PersonalBoats.docks[0];
    m.props=m.props.filter(p=>!((p.kind==='pi_buoy'||p.kind==='pi_wetrock')&&
      Math.abs(p.x-launch.x)<=6&&p.y<launch.y&&p.y>=launch.y-7));
    clearHarbourSlips(m);
    // the guided first day: a lookout at the foot of Tallyport's pier, and a cast off its end. Added last so nothing else moves.
    { const dk = m.spots.dock, px = dk[0] + 3, py = dk[1], ok = (x, y) => inb(x, y) && m.t[ix(x, y)] !== 4 && !m.solid[ix(x, y)] && !m.occ.has(ix(x, y)) && m.seen[ix(x, y)];
      let tw = null; for (const [dx, dy] of [[2, -2], [3, -2], [2, -3], [3, 2], [2, 3], [4, -2], [4, 2]]) if (ok(px + dx, py + dy)) { tw = [px + dx, py + dy]; break; }
      if (tw) { EE('lookout', tw[0], tw[1], 1, { name: 'Harbor tower', sub: 'Climb', ok: 'pi_lookout' }); m.spots.tower = tw; }
      const fx = m.spots.pierfish[0]; if (inb(fx, py + 1) && m.t[ix(fx, py + 1)] === 4 && !m.occ.has(ix(fx, py))) { EE('fish', fx, py + 1, 1, { name: 'End of the pier', sub: 'Fish', fid: 'f1-pier' }); m.sites.push({ id: 'f1-pier', kind: 'fish', name: 'End of the pier', x: fx, y: py + 1, r: 1 }); m.spots.pierfish = [fx, py + 1]; } }
    yield 0.54;
    worldFreshwater(m);
    registerHarbourCargo(m);
    yield 0.56;
    // Keep scenery and settlement placement stable, then release the low
    // shrub bases before computing the final travel and discovery routes.
    for(let i=0;i<n;i++)if(m.o[i]===6)m.solid[i]=0;
    const reachable = chartReachable(m);
    fitNamedFishingWaters(m,reachable);
    yield 0.6;
    if(new URLSearchParams(location.search).get('rock_audit')==='1')
      m.rockBefore={solid:m.solid.slice(),seen:worldReach(m)};
    fitRockHeights(m,mountains,mountainSolids,fixedRocks,rockReserved,paintedSolids);
    const rocks=[...mountains,...stationaryRocks];
    for(const rock of rocks)stampRock(m,rock.cells,undefined,paintedSolids);
    const fittedRock=m.rockBefore?{solid:m.solid.slice(),seen:worldReach(m)}:null;
    yield 0.64;
    placeWildernessCamps(m,mountains.length?chartReachable(m):reachable);
    yield 0.67;
    surveyedRoadCrossings(m);
    regionalTownSetup(m);
    fitTravelerCamps(m);
    fitRegionalTravelRoads(m);
    // Preserve the established camp surveys and road fitting before removing scenery that overlaps them.
    const visibleRocks=clearProtectedRockOverlaps(m,rocks,paintedSolids,rockReserved);
    for(const rock of visibleRocks){
      const cells=rock.anchor==null||rock.cells.includes(rock.anchor)?rock.cells:[...rock.cells,rock.anchor];
      rockFootings.set(rock.art,Uint32Array.from(cells));
    }
    fitRoadBoardwalks(m);
    fitLakePromenades(m);
    m.rangeIndex = MountainTerrain.indexRanges(m.ranges);
    if(fittedRock){
      const counts={surfaces:0,collisionGaps:0,obstructions:0,bridges:0};
      const rangeCells=new Set();
      for(const rock of visibleRocks){
        const height=rock.range?rock.art.h:rock.art.raisedHeight??rock.height;
        const footprint=rockSilhouette(m,rock,height);
        counts.surfaces++;
        counts.collisionGaps+=footprint.filter(i=>!m.solid[i]).length;
        if(rock.range)for(const i of footprint)rangeCells.add(i);
        for(const i of rockSilhouette(m,rock,height,true)){
          if(protectedRockCell(m,i,rockReserved))counts.obstructions++;
          if(m.t[i]===6)counts.bridges++;
        }
      }
      m.rockAudit={...counts,rangeCells,...fittedRock,footing:rockFooting,
        reliefStats:()=>({cold:rockReliefCold,warm:rockReliefWarm,textureDraws:rockReliefTextureDraws,
          paddedBlits:rockPaddedBlits,detailPasses:rockDetailPasses,stoneFaceDraws:rockStoneFaceDraws,
          authoredPatches:rockAuthoredPatches,
          ridgeBytes:[...ridgeWindows.values()].reduce((n,c)=>n+c.width*c.height*4,0),
          cachedShapes:visibleRockRelief.size,cachedTriangles:rockReliefTriangles,
          vertexBytes:[...visibleRockRelief.values()].reduce((n,entry)=>n+(entry.mesh?.vertices.byteLength||0),0),
          patchCold:rockPatchCold,patchWarm:rockPatchWarm,patchPending:rockPatchPending,
          patchDemand:rockPatchDemand,patchCapacity:rockPatchPlan.capacity,patchDetail:rockPatchPlan.detail,
          canvasBytes:(rockReliefPatches.size+freeRockPatches.length)*rockPatchBacking**2*4,
          archBytes:0, // The arch shares the ridge sheet. Keep its old capacity reserve.
          scratchBytes:rockPatchScratch?Object.values(rockPatchScratch).reduce((n,buffer)=>n+buffer.byteLength,0)+
            (rockPatchImage?.data.byteLength||0)+rockPatchCoarse.byteLength:0,
          clearanceIntervals:[...visibleRockRelief.values()].reduce((n,entry)=>n+(entry.clearance?.intervals||0),0)}),
        reliefClearance:shape=>shape.reliefRegion&&rockReliefClearance(shape,MountainTerrain.reliefStyles[shape.reliefRegion]),
        placements:visibleRocks.map(rock=>({
        art:rock.art,cells:rockFootings.get(rock.art),range:!!rock.range
      }))};
    }
    yield 0.72;
    fitRuralLandmarks(m);
    {
      const reserved=new Set(rockReserved),overlaps=savedPlotGuard();
      // The final ledger is fitted later. Keep the surveyed town and
      // ferry approaches including both corners of each diagonal.
      for(const path of m.existingTravelPaths.values()){
        for(let j=0;j<(path?.length||0);j++){
          const [x,y]=path[j],[u,v]=path[j-1]||path[j];
          reserved.add(ix(x,y));reserved.add(ix(u,y));reserved.add(ix(x,v));
        }
      }
      for(const [x,y,r] of m.saddle?.path||[])for(let d=-r;d<=r;d++)reserved.add(ix(x,y+d));
      LivingChannels.fitGorges(m,waterAtlas,i=>protectedRockCell(m,i,reserved)||
        m.regionalGradeCells.has(i)||m.regionalLanes.has(i)||m.pavedWallSteps?.has(i)||
        m.campDeck.has(i)||m.campSpawnCells.has(i)||m.fixedCampCells.has(i)||
        m.landmarkCells?.has(i)||m.measuredStairs.has(i)||overlaps(i%WW,Math.floor(i/WW)));
    }
    fitSurfaceEntrances(m,EE,lamp,visibleRocks);
    const fittedReachable=chartReachable(m);
    fitTownNpcApproaches(m,fittedReachable);
    placeKellArchive(m,fittedReachable);
    placePilgrimageSites(m,fittedReachable);
    placeFieldGuideCat(m,fittedReachable);
    m.forageReach = fittedReachable;
    const fittedSaddle = MountainTerrain.saddle(m, fittedReachable);
    if (fittedSaddle || m.saddle?.path.some(([x,y])=>!fittedReachable[ix(x,y)] || m.solid[ix(x,y)]))
      m.saddle = fittedSaddle;
    m.forageParcels = new Set();
    for(const b of m.blds)for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++)
      m.forageParcels.add(ix(x,y));
    // Mobile creatures can share a bank. Fixed resource nodes wait for the survey below.
    for (const t of m.terr) for (let slot = 0; slot < t.n; slot++) {
      const life=wildLife(t,slot);
      if(life.delay||!spawnMon(m,t,slot,life))
        (m.respawn ||= []).push({t:life.delay||1,node:false,terr:t,slot});
    }
    for (const [bodyKey,body] of host.wildBodies?.()||[]) {
      const {x,y,inst}=body;
      if(!inst||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=m.w||y>=m.h)continue;
      addEnt(m,{...body,bodyKey,kind:'corpse',dead:1,solid:0,sub:'Body',spr:monSprite(inst.art||inst.lk||inst.tpl),decay:(body.until-Date.now())/1000});
    }
    yield 0.83;
    m.landmarkPropCells=new Set(m.props.filter(p=>p.solid && m.landmarkCells?.has(p.y*m.w+p.x)).map(p=>p.y*m.w+p.x));
    yield 0.9;
    fitBlackwake(m,fittedReachable);
    LivingIslands.prepare(m);
    const freshProfile=(x,y)=>{
      const island=LivingIslands.profile(m,x,y);
      return island?.bodyId==='cairn-lake'?island:Geography.freshwaterAt(x,y);
    };
    Hydrology.prepare(m,waterAtlas,freshProfile);
    m.hydrology.swell=WaterPassages.seaChart(m);
    BoatRoutes.prepare(m,m.roadScratch.queue);
    fitBlackwakePassages(m);
    registerCampLandings(m);
    const shore=WaterDepth.layers(m,true,true,true);
    m.shoreField=shore.field;
    m.inlandBanks=shore.inlandBanks;
    LivingChannels.fitBed(m);
    LivingIslands.fitBed(m);
    WaterPassages.fitPools(m,Hydrology);
    yield 0.92;
    fitNamedFishingWaters(m,fittedReachable);
    // Initial gathering sites must respect the same reserved banks as respawns.
    for (const t of m.terr) if (!t.stray) spawnNode(m, t);
    fitWorldRouteLedger(m);
    const atlas=HabitatAtlas.create(m,Geography,Landscape);
    m.north=NorthernBiomes.create(m.w,m.h,Geography.regionAnchors,atlas);
    m.chartSource=regionalWorldMini(m,atlas);
    fitTradeCounters(m,fittedReachable);
    cartographySetup(m,fittedReachable);
    delete m.roadScratch;
    placeBoatSellers(m);
    for(const e of m.ents)if(e.kind==='boatseller'){e.tradeIdentity=e.name;e.name='Boat Seller';}
    // Fit the cave mouth and both dry pads against completed hydrology and
    // final permanent travel collision, including bridge and camp approaches.
    fitCaveEntrances(m);
    installPilgrimageGrounds(m,fittedReachable);
    placePilgrimagePortal(m,fittedReachable);
    cartographyPilgrimage(m);
    placeTownWatch(m);
    fitStreetHomes(m,fittedReachable);
    m.rockTravelLandings=new Set([...m.doorApproaches,...m.stairApproaches]);
    // The fitted ledger can keep an approach on its existing material.
    // Include the unpaved cells without duplicating the painted roads.
    for(const {path,area} of m.worldRouteLedger.values()){
      for(const points of [path,area])for(const [x,y] of points||[]){
        const cell=ix(x,y);
        if(!rockRoad(m.t[cell]))m.rockTravelLandings.add(cell);
      }
    }
    for(const cave of m.caves.values())for(const end of cave.endpoints){
      for(const [x,y] of [end.approach,end.returnPad,end.recoveryPad])m.rockTravelLandings.add(ix(x,y));
    }
    for(const [x,y,radius] of m.saddle?.path||[])for(let dy=-radius;dy<=radius;dy++){
      const cell=ix(x,y+dy);
      if(fittedReachable[cell]&&!m.solid[cell])m.rockTravelLandings.add(cell);
    }
    for(const pitch of m.pilgrimageGrounds.values()){
      for(const [x,y] of [pitch.gate,pitch.board,pitch.approach,pitch.railView,pitch.watchView].filter(Boolean))
        m.rockTravelLandings.add(ix(x,y));
    }
    m.riverSurface=RiverSurface.prepare(m,waterAtlas,freshProfile);
    yield 0.96;
    groundKinds(m);
    yield 0.98;
    fitWilderness(m,atlas);
    fitRidges(m,visibleRocks,rockReserved);
    HabitatAtlas.dress(m);
    m.landscape=Landscape.build(m);
    return m;
  }
  function genWorld(){
    const builder=generateWorld();
    let step=builder.next();
    while(!step.done)step=builder.next();
    return step.value;
  }
  async function prepareSurface(stillCurrent,progress){
    if(world)return true;
    const builder=generateWorld();
    try{
      // Group tiny progress steps within a short slice. A fast empty
      // survey row shouldn't incur a full browser timer delay on its own.
      let resume=performance.now(),step=builder.next();
      for(;!step.done;step=builder.next()){
        if(performance.now()-resume<8)continue;
        progress(step.value);
        if(globalThis.scheduler?.yield)await scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        if(!stillCurrent())return false;
        resume=performance.now();
      }
      if(!stillCurrent())return false;
      world=step.value;
      return true;
    }finally{
      builder.return();
    }
  }
  function reach(m, starts) {
    const {w,h,solid}=m,seen=new Uint8Array(w*h);
    const queue = m.roadScratch?.queue || new Int32Array(seen.length);
    let head = 0, tail = 0;
    for (const [x, y] of starts) {
      const i = y*w+x;
      if (seen[i]) continue;
      seen[i] = 1;
      queue[tail++] = i;
    }
    function visit(i){
      if(seen[i]||solid[i])return;
      seen[i]=1;queue[tail++]=i;
    }
    while (head < tail) {
      const i=queue[head++],x=i%w;
      if(i<w*(h-1))visit(i+w);
      if(x<w-1)visit(i+1);
      if(i>=w)visit(i-w);
      if(x>0)visit(i-1);
    }
    return seen;
  }
  function freeNear(m, t, rad, suitable) {
    for (let i = 0; i < 60; i++) {
      const x = t.x + Math.round((Math.random() * 2 - 1) * rad);
      const y = t.y + Math.round((Math.random() * 2 - 1) * rad);
      const k = y * m.w + x;
      if (x < 2 || y < 2 || x >= m.w - 2 || y >= m.h - 2 || !m.seen[k] || m.solid[k] ||
          m.keep[k] || m.t[k] > 1 || m.occ.has(k) || m.doorApproaches?.has(k)) continue;
      if (P && Math.hypot(x - P.x, y - P.y) < 5) continue;
      if (suitable && !suitable(x,y)) continue;
      return [x, y];
    }
    return null;
  }
  function campSpawn(m,t,suitable){
    const spots=t.spots.filter(([x,y])=>{
      const i=y*m.w+x;
      if(m.solid[i]||m.occ.has(i)||suitable&&!suitable(x,y))return false;
      return !(P&&map===m&&Math.abs(x-P.fx)*T<vw/2+T&&Math.abs(y-P.fy)*T<vh/2+T);
    });
    return spots.length?spots[Math.floor(Math.random()*spots.length)]:null;
  }
  function wildLife(t,slot) {
    const [x,y]=t.lifeOrigin||[t.x,t.y];
    const lifeKey=['wild',t.lifeRegion??t.r,x,y,t.lair||'',t.species||t.lk||t.tpl,+!!t.lead,slot+(t.slotOffset||0)].join(':');
    return {lifeKey,...(host.surfaceLife?.(lifeKey)||{generation:0,delay:0})};
  }
  function spawnMon(m,t,slot,life=wildLife(t,slot)) {
    if(life.delay)return false;
    const human=NpcAppearance.isHuman({kind:'mon',species:t.species,tpl:t.tpl,inst:{lk:t.lk}});
    const range=t.starterGulls||t.camp?2:(t.rad||7)+2;
    const patrol=human?(x,y)=>D4.some(([dx,dy])=>{
      const nx=x+dx,ny=y+dy,i=ny*m.w+nx;
      return chartDry(m,nx,ny)&&(!m.keep[i]||t.camp&&m.campDeck?.has(i))&&!m.doorApproaches?.has(i)&&
        Math.hypot(nx-t.x,ny-t.y)<=range&&landmarkStepClear(m,x,y,nx,ny);
    }):null;
    let p;
    if(t.wilderness)p=wildernessSpawn(m,t,slot,life);
    else if(t.starterGulls){
      // Each life has its own part of the open quay. A blocked slot waits
      // for its usual respawn retry instead of moving behind a building.
      const [dx,dy]=[[-2,-1],[1,-2],[2,1]][slot];
      const home=[t.x+dx,t.y+dy];
      const dry=(x,y)=>{
        const i=y*m.w+x;
        return m.forageReach[i]&&!m.solid[i]&&m.t[i]!==4&&!m.doorApproaches?.has(i);
      };
      const [x,y]=home,cell=y*m.w+x;
      if(dry(x,y)&&!m.occ.has(cell)&&(!P||map!==m||Math.hypot(x-P.fx,y-P.fy)>=2)&&
        D4.some(([dx,dy])=>dry(x+dx,y+dy)&&landmarkStepClear(m,x,y,x+dx,y+dy)&&
          landmarkStepClear(m,x+dx,y+dy,x,y)))p=home;
    }else p=t.camp?campSpawn(m,t,patrol):freeNear(m,t,t.rad||7,(x,y)=>
      !m.campSpawnCells?.has(y*m.w+x)&&!m.fixedCampCells?.has(y*m.w+x)&&
      !m.pilgrimageSiteCells?.has(y*m.w+x)&&!m.pilgrimageCells?.has(y*m.w+x)&&(!patrol||patrol(x,y)));
    if(!p)return false;
    const inst=t.wilderness&&!t.resident?{tpl:t.tpl,elite:false,wilderness:t.type==='animal'}:host.spawn(t.tpl);
    if(t.starterGulls)inst.elite=false;
    if(t.species)Object.assign(inst,{art:t.species,nm:Dungeons.species[t.species].name,c:t.c,lair:t.lair,elite:false});
    else if(t.lair)Object.assign(inst,{lk:t.lk,nm:host.lairName(t.lk),c:t.c,lair:t.lair,lead:t.lead,elite:!!t.lead});
    const member=addEnt(m,{kind:'mon',x:p[0],y:p[1],r:t.r,species:t.species,inst,terr:t,slot,lifeKey:life.lifeKey,lifeGeneration:life.generation,
      pocketsEmpty:!!life.pocketsEmpty,agg:t.agg&&Dungeons.combatProfile({inst,r:t.r}).hostile,name:host.monName(inst),
      spr:monSprite(inst.art||inst.lk||inst.tpl),big:t.lead&&['l14','l12','l11'].includes(t.lk),wander:1,
      home:t.starterGulls?p:[t.x,t.y],range,alert:0,
      t:t.wilderness?WildernessPopulation.random(life.lifeKey)()*3:Math.random()*3});
    if(t.wilderness)attachWildMember(m,t,member);
    return true;
  }
  function spawnNode(m,t) {
    const radius=(t.rad||7)+4;
    const saved=new Set(Object.values(host.farmPatches?.()||{}).map(patch=>patch.pos?.join(',')));
    saved.add(reidOatVerge.join(','));
    const suitable=m.forageReach?(x,y)=>wildSurfaceGround(m,t.r,x,y)&&!saved.has(x+','+y)&&!m.pilgrimageSiteCells?.has(y*m.w+x)&&!m.pilgrimageCells?.has(y*m.w+x):undefined;
    const p=freeNear(m,t,radius,suitable)||suitable&&forageSearch([t.x,t.y],radius+8,(x,y)=>{
      const cell=y*m.w+x;
      return suitable(x,y)&&m.t[cell]<=1&&!m.keep[cell]&&!m.occ.has(cell)&&
        (!P||Math.hypot(x-P.x,y-P.y)>=5);
    });
    if(!p)return false;
    addEnt(m,{kind:'node',x:p[0],y:p[1],r:t.r,terr:t,name:host.matName(t.r),sub:'Gather',ok:'node'});
    return true;
  }
  function advanceRespawns(dt) {
    if (!map.respawn) return;
    map.respawn = map.respawn.filter(o => {
      o.t -= dt;
      if (o.t > 0) return true;
      if (o.node ? spawnNode(map, o.terr) : spawnMon(map, o.terr,o.slot)) return false;
      // A crowded area or an unlucky bounded search must not lose its slot.
      o.t = o.terr?.wilderness?15:1;
      return true;
    });
  }

  /* ---------- a monastery: one painted room, 14 x 21 tiles. The back wall takes the top four rows, the door is in the middle of the bottom. ---------- */

  /* ---------- ground, painted a chunk at a time ---------- */
  const PATS = {}; let patCtx = null;
  const colOf = (b, k) => [b.g, b.G, b.d, b.p, b.w, b.s, '#8a6a45', b.df, b.dw, b.mt][k] || '#555555';
  const pat = (col, k, seed) => PATS[col + k] || (PATS[col + k] = (patCtx || (patCtx = mk(2, 2).getContext('2d'))).createPattern(tex(col, k, seed), 'repeat'));
  const RANK = [5, 6, 3, 1, 0, 2, 1, 1, 9];
  /* ---------- painted ground. Every tile has a kind (meadow, trail, shallow water...). Soft kinds are laid one over another through masks whose
     edges wander, so a shore or a path never follows the tile grid; paving and planks stay square. Used once the textures are in the pack. ---------- */
  const GCL = [], GIX = {}, GRANK = { deep: 0, lakeWater:0, shallow: 1, lava: 1, beach: 3, black_sand: 3, shingle: 3, tidal: 3, desert: 4, marsh: 4, trail: 5, rock: 6, volcanic: 6, cave: 6, frozen: 6, snow: 6, dry: 6, meadow: 6, lush: 7, forest: 8, field: 9, cobble: 20, plaza: 20, marble: 20, planks: 20, none: 30 };
  const gcl = (name, tint, mt) => { const key = name + '|' + (tint || '') + (mt ? '|m' : ''); let i = GIX[key]; if (i == null) { i = GIX[key] = GCL.length; GCL.push({ name, tint: tint || '', mt: !!mt, rank: GRANK[name] + (mt ? .5 : 0), hard: GRANK[name] === 20 }); } return i; };
  //            open ground, tall grass, under trees, among the mountains, sand
  const GB = { 1: ['meadow', 'lush', 'forest', 'rock', 'beach'], 2: ['lush', 'marsh', 'forest', 'rock', 'marsh'], 3: ['dry', 'meadow', 'forest', 'rock', 'beach'], 4: ['meadow', 'lush', 'forest', 'rock', 'beach'], 5: ['volcanic', 'volcanic', 'volcanic', 'volcanic', 'rock'], 6: ['cave', 'cave', 'cave', 'rock', 'rock'],
    7: ['snow', 'frozen', 'snow', 'frozen', 'frozen'], 8: ['dry', 'forest', 'forest', 'rock', 'beach'], 9: ['desert', 'desert', 'desert', 'desert', 'desert'], 10: ['snow', 'frozen', 'snow', 'frozen', 'frozen'], 11: ['dry', 'meadow', 'forest', 'rock', 'beach'] };
  const MD = 'rgba(34,40,30,.42)', GTINT = { 1: { m: MD }, 2: { w: 'rgba(52,84,56,.3)', m: MD }, 3: { m: 'rgba(120,84,44,.42)' }, 4: { m: MD }, 5: { m: 'rgba(0,0,0,.4)' }, 6: { w: 'rgba(18,26,66,.42)', m: 'rgba(20,24,50,.45)' }, 7: { w: 'rgba(214,236,248,.3)', m: 'rgba(70,92,120,.3)' }, 8: { w: 'rgba(30,60,70,.18)', g: 'rgba(200,110,40,.13)', m: MD }, 9: { m: 'rgba(130,60,30,.34)' }, 10: { w: 'rgba(214,236,248,.3)', m: 'rgba(70,92,120,.3)' }, 11: { g: 'rgba(120,124,120,.2)', m: MD } };
  // every tile's soft kind: 0 open ground, 1 tall grass, 2 under trees, 3 among the mountains, 4 sand, 5 trail, 6 shallow water, 7 deep water, 8 ploughed. Paving and planks keep a kind for what lies under them.
  function groundKinds(m) {
    const n=m.w*m.h,W=m.w,gk=m.gk=new Uint8Array(n),gc=m.gc=new Uint8Array(n);
    const {waterBed,inlandBanks}=m;
    const none=gcl('none');
    for(let i=0;i<n;i++){
      const k=m.t[i],b=m.b[i],water=WaterDepth.surfaceWater(m,i);
      gc[i]=water?none:k===3?gcl(b===8?(m.surface?.[i]===3||!m.regionalGround?'marble':'plaza'):'cobble'):
        k===6?gcl('planks'):none;
      const level=waterBed[i]&7;
      gk[i]=water?(level&&level<=3?6:7):k===3&&m.surface?.[i]===1?7:k===5?(inlandBanks?.has(i)?0:4):k===2?5:k===9?3:k===6?7:
        k<2?(m.fo&&m.fo[i]?2:k):0;
    }
    // Regional shore artwork belongs to the soft material pass. Roads can replace an older shore cell.
    if(m.surface)for(let i=0;i<n;i++)if(m.t[i]===5&&m.surface[i]>=4&&m.surface[i]<=6&&!m.regionalWaterUnder?.has(i))gk[i]=m.surface[i]+5;
    if(m.riverSandbars)for(const cells of m.riverSandbars.values())for(const i of cells)if(m.t[i]===5)gk[i]=13;
    for (const f of m.fields || []) for (let y = f[1]; y < f[1] + f[3]; y++) for (let x = f[0]; x < f[0] + f[2]; x++) { const i = y * W + x; if (m.t[i] < 2) gk[i] = 8; }
    if(m.regionalGround)for(const [i,tier] of m.regionalGround)if(tier==='green'&&m.t[i]===1)gk[i]=12;
    // The gk water pass already runs beneath timber decks. Hide only the
    // hard, square planks in cells owned by the fighting ship.
    if(m.campHull)for(const i of m.campHull)gc[i]=none;
    m.gct = new Int16Array(m.pal.length * 16).fill(-1);
  }
  function gclass(m, b, k) { b = b || 1; let c = m.gct[b * 16 + k]; if (c >= 0) return c; const G = GB[b] || GB[1], TN = GTINT[b] || {}, lava = m.pal[b].liquid === 'lava';
    c = k >= 9 ? gcl(WORLD_SURFACE[k-5]) : k === 6 || k === 7 ? (lava ? gcl('lava') : b===12 ? gcl('lakeWater') : gcl(k === 6 ? 'shallow' : 'deep', TN.w)) : k === 4 ? gcl(G[4], TN.g) : k === 5 ? gcl('trail') : k === 3 ? gcl(G[3], TN.m, 1) : k === 8 ? gcl('field') : gcl(G[k], TN.g); return m.gct[b * 16 + k] = c; }
  const vn = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const GM = 4, MASKED_GROUND_MATERIALS = new Set(['dry','meadow','lush','forest','rock','beach','trail','black_sand','shingle','tidal','desert','marsh','snow','frozen','cave','volcanic']);
  function paintHighwatchPavingSnow(g,x,y,dx,dy){
    const X=x*TS,Y=y*TS;
    for(let j=0;j<5;j++){
      const distance=(j+.24+hash(x*5+j,y,371+dx+dy*2)*.54)*TS/5;
      const inward=TS*(.025+hash(x,y*5+j,378)*.12);
      const px=X+(dx?(dx>0?TS-inward:inward):distance);
      const py=Y+(dy?(dy>0?TS-inward:inward):distance);
      const radius=TS*(.15+hash(x*5+j,y,383)*.15);
      const fade=g.createRadialGradient(px,py,0,px,py,radius);
      fade.addColorStop(0,'#e7ecebb8');
      fade.addColorStop(.42,'#e2e9eb77');
      fade.addColorStop(1,'#e2e9eb00');
      g.fillStyle=fade;
      const left=Math.max(X,px-radius),top=Math.max(Y,py-radius);
      g.fillRect(left,top,Math.min(X+TS,px+radius)-left,Math.min(Y+TS,py+radius)-top);
    }
  }
  let kellPavingBlend;
  function paintKellPavingEdge(g,x,y,dx,dy,material){
    const texture=gpat(material.name);
    if(!texture)return;
    if(!kellPavingBlend){
      // Each paving edge immediately uploads its mask and reuses both buffers.
      const mask=mk(16,16).getContext('2d',{willReadFrequently:true});
      const raster=mk(TS,TS).getContext('2d',{willReadFrequently:true});
      kellPavingBlend={mask,raster,coverage:mask.createImageData(16,16)};
    }
    const {mask,raster,coverage}=kellPavingBlend,size=coverage.width;
    for(let v=0;v<size;v++)for(let u=0;u<size;u++){
      const sx=(u+.5)/size,sy=(v+.5)/size;
      const depth=dx?(dx>0?1-sx:sx):(dy>0?1-sy:sy);
      const field=vn((x+sx)*2.4,(y+sy)*2.4,384)*.65+vn((x+sx)*6.8,(y+sy)*6.8,388)*.35;
      const opacity=Math.max(0,Math.min(1,(.18+field*.68-depth)/.26));
      coverage.data[4*(v*size+u)+3]=Math.round(255*opacity*opacity*(3-2*opacity));
    }
    mask.putImageData(coverage,0,0);
    const X=x*TS,Y=y*TS;
    raster.clearRect(0,0,TS,TS);
    raster.save();
    raster.translate(-X,-Y);
    raster.fillStyle=texture;
    raster.fillRect(X,Y,TS,TS);
    if(material.tint){raster.fillStyle=material.tint;raster.fillRect(X,Y,TS,TS);}
    raster.restore();
    raster.save();
    raster.globalCompositeOperation='destination-in';
    raster.drawImage(mask.canvas,0,0,TS,TS);
    raster.restore();
    g.drawImage(raster.canvas,X,Y);
  }
  function paintAldermootPavers(g,x,y){
    const rowHeight=TS*.225, pitch=TS*.36, tone=['#a29986','#aba18e','#9d9586','#b0a591'];
    g.save();g.beginPath();g.rect(x,y,TS,TS);g.clip();
    g.fillStyle='#94897870';g.fillRect(x,y,TS,TS);
    for(let row=Math.floor(y/rowHeight);row*rowHeight<y+TS;row++){
      const top=row*rowHeight,offset=(row%2)*pitch*.5;
      for(let col=Math.floor((x-offset)/pitch)-1;offset+col*pitch<x+TS;col++){
        const edge=n=>offset+n*pitch+(hash(n,row,543)-.5)*pitch*.31;
        const left=edge(col),right=edge(col+1),width=right-left-1.1;
        g.globalAlpha=.76;
        g.fillStyle=tone[Math.floor(hash(col,row,546)*tone.length)];
        g.fillRect(left+.55,top+.6,width,rowHeight-1.2);
        g.globalAlpha=.23;
        g.fillStyle='#c6bba7';g.fillRect(left+.6,top+1,width,.65);
      }
    }
    g.restore();
  }

  const calmWaters=new Map();
  function calmWater(kind) {
    if(calmWaters.has(kind))return calmWaters.get(kind);
    const sea=gpat(kind);
    if(!sea)return null;
    const cut=WorldArt.at[kind]?.r;
    const source=cut?null:img('g/'+kind+'.webp').im;
    const w=cut?.[2]||source.naturalWidth,h=cut?.[3]||source.naturalHeight;
    const canvas=mk(w,h), layer=canvas.getContext('2d');
    layer.fillStyle=kind==='shallow'?'#719487':'#315c63';
    layer.fillRect(0,0,w,h);
    layer.globalAlpha=.16;
    layer.fillStyle=sea;
    layer.fillRect(0,0,w,h);
    const pattern=layer.createPattern(canvas,'repeat');
    calmWaters.set(kind,pattern);
    return pattern;
  }
  // Field and chart use the same ecological overrides. The four low
  // bits are the ground kind used by gclass. Avoid a per-sample object.
  function resolveGround(m,i,j){
    let ground=m.gk[i]===6?7:m.gk[i];
    let palette=ground===7?m.b[i]:(m.b[j]===12?m.b[i]:m.b[j]||m.b[i]);
    if(m.ecology&&ground<5){
      const cell=ground<3&&m.t[j]<2?j:i;
      palette=m.ecology.palette(cell)||palette;
      const border=m.north?.border(cell%m.w,Math.floor(cell/m.w),m.reg[cell]);
      if(ground<3){
        const zone=m.ecology.habitat(cell%m.w,Math.floor(cell/m.w));
        if(border&&zone!=='river'&&zone!=='lake'&&zone!=='marsh'&&zone!=='coast'&&zone!=='desert'){
          ground=m.fo[cell]?2:border===4?1:border===3?0:m.t[cell];
        }else if(zone==='forest')ground=2;
        else if(zone==='marsh'||zone==='meadow'&&palette===3)ground=1;
        else if(zone==='scrub')ground=0;
      }
    }
    return (palette<<4)|ground;
  }
  function chartGround(m,i){
    // The chart records a tile's material before the painted edge feather.
    const sample=resolveGround(m,i,i),k=sample&15,b=sample>>4;
    return k>=9?WORLD_SURFACE[k-5]:k===8?'field':(GB[b]||GB[1])[k];
  }
  function paintGround(m, g, X0, Y0) {
    // returns false, having drawn nothing, if any texture this chunk needs has not arrived
    const W = m.w, H = m.h, N = CS + 4, S = N * GM, raw = new Int16Array(S * S), seen = {}, cls = [], ti = (x, y) => Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x));
    let northern=null;
    const climate={};
    // the kind of ground is read a little off true, so edges wander; which country it belongs to is read much further off, so one land runs into the next in long tongues instead of along a line
    for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { const wx = (X0 - 2) * GM + px, wy = (Y0 - 2) * GM + py, A = GM * .22, B = GM * .1, C = GM * 2.8;   // edges wander at most about half a tile from where the ground is blocked
      const dx = (vn(wx / (GM * 2.3), wy / (GM * 2.3), 11) - .5) * 2 * A + (vn(wx / (GM * .9), wy / (GM * .9), 12) - .5) * 2 * B, dy = (vn(wx / (GM * 2.3), wy / (GM * 2.3), 13) - .5) * 2 * A + (vn(wx / (GM * .9), wy / (GM * .9), 14) - .5) * 2 * B;
      const i = ti(Math.floor((wx + .5 + dx) / GM), Math.floor((wy + .5 + dy) / GM)), j = ti(Math.floor((wx + .5 + dx * 1.5 + (vn(wx / (GM * 6), wy / (GM * 6), 15) - .5) * 2 * C) / GM), Math.floor((wy + .5 + dy * 1.5 + (vn(wx / (GM * 6), wy / (GM * 6), 16) - .5) * 2 * C) / GM));
      const sample=resolveGround(m,i,j);
      let ground=sample&15,palette=sample>>4;

      if(m.north&&ground<5&&NorthernBiomes.natural(m,i)){
        const profile=m.north.at((wx+.5)/GM,(wy+.5)/GM,climate);
        const {highwatch:h,kell:k,evergreen:e,snow:d}=profile;
        const pureHigh=h>=.999&&d>=.999&&(palette===7||palette===10);
        const pureKell=k>=.999&&palette===6;
        if(!pureHigh&&!pureKell&&(h+k>.001||e>.14)){
          const j=py*S+px;
          northern??=northernGroundNames.map(()=>new Uint8ClampedArray(S*S));
          palette=h+k>.02?8:palette;
          northern[0][j]=255*e*.76;
          northern[1][j]=255*Math.min(1,k/Math.max(.01,1-d));
          northern[2][j]=255*Math.min(1,h*1.1)*(1-d);
          northern[ground===1||ground>=3?4:3][j]=255*d;
        }
      }

      const c = gclass(m, palette, ground), o = Math.round(GCL[c].rank * 2) * 64 + c; raw[py * S + px] = o; if (!seen[o]) { seen[o] = 1; cls.push(o); } }
    const hard = {}; for (let y = Y0; y < Y0 + CS; y++) for (let x = X0; x < X0 + CS; x++) { if (x >= W || y >= H) continue; const i=y*W+x,c=m.gc[i]; if (GCL[c].hard) hard[c] = 1;
      const surface=m.surface?.[i];
      if(surface>=1 && surface<=3 && !gpat(WORLD_SURFACE[surface]))return false;
    }

    cls.sort((a,b)=>a-b);
    const fillOf=o=>{
      const {name}=GCL[o&63];
      if(name==='lakeWater')return calmWater('deep');
      return name==='lava'?pat(colOf(m.pal[5],4),4,84):gpat(name);
    };
    for(const o of cls)if(!fillOf(o))return false;
    if(northern?.some((mask,i)=>mask.some(Boolean)&&!gpat(northernGroundNames[i])))return false;
    for(const c in hard)if(!gpat(GCL[c].name))return false;
    const shoreline=GCL[cls[0]&63].rank===0&&TerrainEdges.shoreIntersects(m,X0,Y0,CS);
    const freshShore=shoreline&&cls.some(o=>GCL[o&63].name==='lakeWater');
    const saltShore=shoreline&&cls.some(o=>GCL[o&63].name==='deep');
    const calmShallow=freshShore&&calmWater('shallow'), saltShallow=saltShore&&gpat('shallow');
    const waveSeam=GCL[cls[0]&63].rank===0&&m.riverSurface?.waveBoxes.some(([left,top,right,bottom])=>
      left<X0+CS+1&&top<Y0+CS+1&&X0-1<right&&Y0-1<bottom);
    // Shore textures must already be available when a chunk enters the cache.
    if(freshShore&&!calmShallow||saltShore&&!saltShallow||waveSeam&&(!gpat('deep')||!calmWater('deep')))return false;
    // Blur the material coverage. Natural ground uses the same
    // continuous mask on both sides of a chunk join.
    const x0 = X0 * TS, y0 = Y0 * TS, full = CS * TS, step = TS / GM, ox = (X0 - 2) * TS + step / 2, oy = (Y0 - 2) * TS + step / 2, RB = 2, A = new Float32Array(S * S), Tm = new Float32Array(S * S), F = new Float32Array(S * S);
    const field = o => { for (let i = 0; i < S * S; i++) A[i] = raw[i] >= o ? 1 : 0;
      for (let y = 0; y < S; y++) { let acc = 0; const r0 = y * S; for (let x = 0; x < RB; x++) acc += A[r0 + x]; for (let x = 0; x < S; x++) { if (x + RB < S) acc += A[r0 + x + RB]; if (x - RB - 1 >= 0) acc -= A[r0 + x - RB - 1]; Tm[r0 + x] = acc; } }
      for (let x = 0; x < S; x++) { let acc = 0; for (let y = 0; y < RB; y++) acc += Tm[y * S + x]; for (let y = 0; y < S; y++) { if (y + RB < S) acc += Tm[(y + RB) * S + x]; if (y - RB - 1 >= 0) acc -= Tm[(y - RB - 1) * S + x]; F[y * S + x] = acc / ((2 * RB + 1) * (2 * RB + 1)) - .5; } } };
    const trace = (threshold=0) => { const P = new Path2D(); let any = false, n = 0;
      for (let y = 0; y < S - 1; y++) { let run = -1;
        for (let x = 0; x <= S - 1; x++) { const a = x < S - 1 ? F[y * S + x] - threshold : -1, b = x < S - 1 ? F[y * S + x + 1] - threshold : -1, c = x < S - 1 ? F[(y + 1) * S + x + 1] - threshold : -1, d = x < S - 1 ? F[(y + 1) * S + x] - threshold : -1, all = a >= 0 && b >= 0 && c >= 0 && d >= 0;
          if (all) { if (run < 0) run = x; continue; } if (run >= 0) { P.rect(ox + run * step, oy + y * step, (x - run) * step, step); any = true; n++; run = -1; } if (x === S - 1 || !(a >= 0 || b >= 0 || c >= 0 || d >= 0)) continue;
          const cx = [x, x + 1, x + 1, x], cy = [y, y, y + 1, y + 1], v = [a, b, c, d], pts = [];
          for (let k = 0; k < 4; k++) { const k2 = (k + 1) & 3; if (v[k] >= 0) pts.push(cx[k], cy[k]); if ((v[k] >= 0) !== (v[k2] >= 0)) { const t = v[k] / (v[k] - v[k2]); pts.push(cx[k] + (cx[k2] - cx[k]) * t, cy[k] + (cy[k2] - cy[k]) * t); } }
          if (pts.length < 6) continue; P.moveTo(ox + pts[0] * step, oy + pts[1] * step); for (let k = 2; k < pts.length; k += 2) P.lineTo(ox + pts[k] * step, oy + pts[k + 1] * step); P.closePath(); any = true; n++; } }
      return any ? P : null; };

    let coastPending=shoreline||waveSeam, bankContour=null;
    const inlandBank=shoreline&&TerrainEdges.inlandBankIntersects(m,X0,Y0,CS);
    const coast=()=>{
      if(!coastPending)return;
      coastPending=false;
      if(waveSeam){
        const sample=(x,y)=>RiverSurface.waveMix(m,X0-1+(x+.5)/GM,Y0-1+(y+.5)/GM);
        const waves=(pattern,opacity)=>TerrainEdges.paintMask(g,X0,Y0,CS,TS,GM,(x,y)=>opacity(sample(x,y)),layer=>{
          layer.fillStyle=pattern;
          layer.fillRect(x0,y0,full,full);
        });
        waves(gpat('deep'),fresh=>fresh===undefined?0:255);
        waves(calmWater('deep'),fresh=>255*(fresh??0));
      }
      const freshAt=(x,y)=>(waveSeam?RiverSurface.waveMix(m,x,y):undefined)??WaterDepth.shoreFreshness(m,x,y);
      if(saltShallow)TerrainEdges.paintShore(m,g,X0,Y0,CS,TS,saltShallow,freshShore?(x,y)=>1-freshAt(x,y):null);
      if(calmShallow)TerrainEdges.paintShore(m,g,X0,Y0,CS,TS,calmShallow,saltShore?freshAt:null);
    };
    cls.forEach((o, k) => { const C = GCL[o & 63], fs = fillOf(o);
      if(C.rank>0)coast();
      const fill=(target=g)=>{
        target.fillStyle=fs;
        target.fillRect(x0,y0,full,full);
        if(C.tint){
          target.fillStyle=C.tint;
          target.fillRect(x0,y0,full,full);
        }
      };
      if(!k){fill();return;}
      field(o);
      if(inlandBank&&C.rank>=3&&!bankContour)bankContour=F.slice();
      const continuous=MASKED_GROUND_MATERIALS.has(C.name)
        ? ()=>TerrainEdges.paintMask(g,X0,Y0,CS,TS,GM,(x,y)=>{
          // The shared stencil uses one tile of padding. The field has two.
          const coverage=Math.max(0,Math.min(1,F[(y+GM)*S+x+GM]+.5));
          return 255*coverage*coverage*(3-2*coverage);
        },fill)
        : null;
      TerrainEdges.blend(g,trace,fill,continuous);
    });
    coast();
    if(bankContour)TerrainEdges.paintInlandBanks(m,g,X0,Y0,CS,TS,GM,(x,y)=>bankContour[(y+GM)*S+x+GM]);
    if(m.riverSurface?.plumeBoxes.some(([left,top,right,bottom])=>
      left<X0+CS&&top<Y0+CS&&X0<right&&Y0<bottom)){
      TerrainEdges.paintMask(g,X0,Y0,CS,TS,GM,(x,y)=>{
        const land=bankContour?.[(y+GM)*S+x+GM]??-.5;
        const wx=X0-1+(x+.5)/GM,wy=Y0-1+(y+.5)/GM;
        return RiverSurface.siltAlpha(m,wx,wy)*clamp(-land*5,0,1);
      },layer=>{
        layer.fillStyle='#b59866';
        layer.fillRect(x0,y0,full,full);
      });
    }
    // Reuse the material blur scratch array after the coast and plume passes.
    // Ground ranks are packed in half steps above six bits of material ID.
    if(northern)NorthernBiomes.featherFloor(northern[0],S,Tm,raw,GRANK.beach*128);
    northernGround(g,X0,Y0,northern,S);
    // broad light and shade, so a repeating texture never reads as a repeat
    for (let ly = Math.floor((Y0 - 6) / 6); ly <= Math.floor((Y0 + CS + 6) / 6); ly++) for (let lx = Math.floor((X0 - 6) / 6); lx <= Math.floor((X0 + CS + 6) / 6); lx++) { const h1 = hash(lx, ly, 61), px = (lx * 6 + hash(lx, ly, 62) * 6) * TS, py = (ly * 6 + hash(lx, ly, 63) * 6) * TS, r = (3 + hash(lx, ly, 64) * 2.6) * TS, a = .05 + hash(lx, ly, 65) * .06, gr = g.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, h1 < .5 ? `rgba(16,28,12,${a})` : `rgba(255,248,206,${a})`); gr.addColorStop(1, h1 < .5 ? 'rgba(16,28,12,0)' : 'rgba(255,248,206,0)'); g.fillStyle = gr; g.fillRect(x0, y0, full, full); }
    TerrainEdges.paintDeckWater(m,g,X0,Y0,CS,TS);
    // paving and planks: square, with the ground beside them creeping over their edges
    for (let y = Y0 - 1; y <= Y0 + CS; y++) for (let x = X0 - 1; x <= X0 + CS; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const c = m.gc[y * W + x], C = GCL[c]; if (!C.hard) continue; const X = x * TS, Y = y * TS, q = rng(x * 7919 + y * 104729 + 7); g.fillStyle = gpat(C.name); g.fillRect(X, Y, TS, TS);
      if(C.name==='plaza')paintAldermootPavers(g,X,Y);
      if (C.name === 'planks') { if (y + 1 < H && m.t[(y + 1) * W + x] === 4) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X, Y + TS - 4, TS, 4); } continue; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const ni = ny * W + nx;
        const region=m.reg?.[y*W+x];
        if(C.name==='cobble'&&m.reg[ni]===region&&m.t[ni]<=2&&(region===6||region===7)){
          if(region===7)paintHighwatchPavingSnow(g,x,y,dx,dy);
          else paintKellPavingEdge(g,x,y,dx,dy,GCL[gclass(m,m.b[ni],m.gk[ni])]);
          continue;
        }
        if (m.t[ni] > 1) continue; const nc = GCL[gclass(m, m.b[ni], m.gk[ni])]; g.fillStyle = gpat(nc.name) || '#000'; for (let i = 0; i < 6; i++) { const a = (i + q()) / 6 * TS, r1 = 3 + q() * 7; g.beginPath(); g.ellipse(X + (dx ? (dx > 0 ? TS : 0) : a), Y + (dy ? (dy > 0 ? TS : 0) : a), dx ? r1 : r1 * 1.3, dy ? r1 : r1 * 1.3, 0, 0, 7); g.fill(); } } }
    return true;
  }
  function paintMissingWorldGround(m, g, cX, cY, ox, oy, paints) {
    const x0 = cX * CS, y0 = cY * CS;
    const x1 = Math.min(x0 + CS, m.w), y1 = Math.min(y0 + CS, m.h);
    const northClimate={}, northTone=[];
    const fillAt = i => {
      const t = m.t[i], biome = m.ecology?.palette(i)??m.b[i], palette = m.pal[biome], surface = m.surface?.[i];
      if (surface >= 1 && surface <= 3) {
        return paints[surface] ??= gpat(WORLD_SURFACE[surface]) || colOf(palette, 6);
      }
      if(m.north&&NorthernBiomes.natural(m,i)){
        const base=paints['n'+t]??=hex(colOf(m.pal[8],t));
        const c=NorthernBiomes.tone(northTone,base,m.north.at(i%m.w,Math.floor(i/m.w),northClimate),m.fo?.[i],t===9);
        return 'rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')';
      }
      if (!WaterDepth.surfaceWater(m, i)) return paints[biome * 16 + t + 16] ??= colOf(palette, t);
      if (palette.liquid === 'lava') return paints[biome * 16 + 20] ??= colOf(palette, 4);
      const shallow = m.gk[i] === 6;
      if (biome === 12) {
        return shallow ? (paints.lakeShallow ??= calmWater('shallow') || '#719487')
          : (paints.lakeDeep ??= calmWater('deep') || '#315c63');
      }
      return shallow ? (paints.shallow ??= gpat('shallow') || '#5a9297')
        : (paints.deep ??= gpat('deep') || '#306477');
    };
    const firstFill = fillAt(y0 * m.w + x0);
    let uniform = true;
    for (let y = y0; y < y1 && uniform; y++) {
      for (let x = x0; x < x1; x++) {
        if (fillAt(y * m.w + x) !== firstFill) { uniform = false; break; }
      }
    }
    // Anchor the temporary water texture in the same world pixels as paintChunk.
    g.save();
    g.translate(-ox, -oy);
    g.scale(1 / K, 1 / K);
    if (uniform) {
      g.fillStyle = firstFill;
      g.fillRect(x0 * TS, y0 * TS, (x1 - x0) * TS, (y1 - y0) * TS);
    } else {
      for (let y = y0; y < y1; y++) {
        let start = x0, fill = fillAt(y * m.w + x0);
        for (let x = x0 + 1; x <= x1; x++) {
          const next = x === x1 ? null : fillAt(y * m.w + x);
          if (next === fill) continue;
          g.fillStyle = fill;
          g.fillRect(start * TS, y * TS, (x - start) * TS, TS);
          start = x;
          fill = next;
        }
      }
    }
    g.restore();
  }
  function paintChunk(m, cX, cY, surface, limit) {
    const size = CS * TS;
    const padding = m === world ? 2 : 0;
    const source=padding?ProjectedTerrain.source(size+padding,mk,m.chunks):null;
    if(padding&&!source)return null;
    const c=source?source.raw:mk(size,size);
    const g=source?source.pen:c.getContext('2d');
    const X0 = cX * CS, Y0 = cY * CS, bid = (x, y) => m.b[y * m.w + x];
    const tk=(x,y)=>{
      if(x<0||y<0||x>=m.w||y>=m.h)return -1;
      const i=y*m.w+x;
      return WaterDepth.surfaceWater(m,i)?4:m.t[i];
    };
    const R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(x, y, w, h); }, El = (x, y, rx, ry, k) => { g.fillStyle = k; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); }, rr = (x, y, w, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); g.fill(); };
    if (padding) {
      g.save();
      g.beginPath();
      g.rect(0, 0, size, size);
      g.clip();
    }
    g.fillStyle = m.cave ? '#15151b' : '#20303a'; g.fillRect(0, 0, size, size); g.translate(-X0 * TS, -Y0 * TS);
    if (m.cave) {
      c.tx = Number(paintCaveChunk(m,g,X0,Y0));
      c.gv = gVer;
      return c;
    }
    let tx = false;
    if (!m.dungeon && m.gc && AD && AD.ground) {
      g.save();
      try { tx = paintGround(m, g, X0, Y0); }
      catch { c.retryAt = performance.now() + 1000; }
      g.restore();
    }
    c.tx = tx ? 1 : 0; c.gv = gVer;
    if (m.dungeonFloor) { dungeonPaint(m,g,X0,Y0); tx=true; }
    if (!tx) for (let y = Y0 - 1; y <= Y0 + CS; y++) for (let x = X0 - 1; x <= X0 + CS; x++) { const k = tk(x, y); if (k < 0) continue; const bi = bid(x, y); g.fillStyle = pat(colOf(m.pal[bi], k), k, bi * 16 + k); g.fillRect(x * TS, y * TS, TS, TS); }
    if (!tx) for (let y = Y0 - 1; y <= Y0 + CS; y++) for (let x = X0 - 1; x <= X0 + CS; x++) { const k = tk(x, y); if (k < 0 || k >= 6) continue; const me = bid(x, y), q = rng(x * 7919 + y * 104729 + 7), lava = m.pal[me].liquid === 'lava';
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = tk(x + dx, y + dy); if (n < 0 || n >= 6) continue; const nb = bid(x + dx, y + dy); if (n === k ? (nb <= me || k === 4) : RANK[n] <= RANK[k]) continue;
        if (k === 4 && n !== 4) { g.fillStyle = lava ? 'rgba(40,10,0,.4)' : 'rgba(10,30,45,.3)'; for (let i = 0; i < 5; i++) { const a = (i + q()) / 5 * TS; g.beginPath(); g.ellipse(x * TS + (dx ? (dx > 0 ? TS - 3 : 3) : a), y * TS + (dy ? (dy > 0 ? TS - 3 : 3) : a), dx ? 8 : 11, dy ? 8 : 11, 0, 0, 7); g.fill(); } }
        g.fillStyle = pat(colOf(m.pal[nb], n), n, nb * 16 + n); for (let i = 0; i < 6; i++) { const a = (i + q()) / 6 * TS, r1 = (4 + q() * 8) * (k < 2 ? 2 : 1); g.beginPath(); g.ellipse(x * TS + (dx ? (dx > 0 ? TS : 0) : a), y * TS + (dy ? (dy > 0 ? TS : 0) : a), dx ? r1 : r1 * 1.3, dy ? r1 : r1 * 1.3, 0, 0, 7); g.fill(); }
        if (k === 4 && n !== 4) { g.strokeStyle = lava ? 'rgba(255,220,120,.5)' : 'rgba(255,255,255,.4)'; g.lineWidth = 1.5; g.beginPath(); const o = 14; if (dx) { const X = x * TS + (dx > 0 ? TS - o : o); g.moveTo(X, y * TS + 4); g.quadraticCurveTo(X + (q() - .5) * 8, y * TS + TS / 2, X, y * TS + TS - 4); } else { const Y = y * TS + (dy > 0 ? TS - o : o); g.moveTo(x * TS + 4, Y); g.quadraticCurveTo(x * TS + TS / 2, Y + (q() - .5) * 8, x * TS + TS - 4, Y); } g.stroke(); }
      } }
    g.lineCap = 'round';
    if (!m.dungeonFloor) for (let y = Y0 - 1; y <= Y0 + CS; y++) for (let x = X0 - 1; x <= X0 + CS; x++) { const k = tk(x, y); if (k < 0 || (tx && k !== 7 && k !== 8)) continue; const X = x * TS, Y = y * TS, q = rng(x * 31337 + y * 7477 + 13), b = m.pal[bid(x, y)], base = colOf(b, k);
      if (k < 2) { const lush = b.tree !== 'dead' && b.tree !== 'shroom';
        for (let i = 0, nT = k ? 7 : 3; i < nT; i++) { const px = X + 4 + q() * (TS - 8), py = Y + 9 + q() * (TS - 11), hg = (k ? 9 : 5) + q() * 5; for (let j = -1; j <= 1; j++) { g.strokeStyle = sh(base, j ? .78 : 1.22); g.lineWidth = 1.6; g.beginPath(); g.moveTo(px + j * 2, py); g.quadraticCurveTo(px + j * 3, py - hg * .6, px + j * 5 + (q() - .5) * 2, py - hg); g.stroke(); } }
        if (lush && q() < .13) { const fc = ['#fff6d8', '#f6d24a', '#e88aa8', '#b9a0f0'][q() * 4 | 0]; for (let i = 0; i < 3; i++) { const px = X + 6 + q() * (TS - 12), py = Y + 6 + q() * (TS - 12); El(px, py, 2.2, 2.2, fc); El(px, py, .9, .9, '#c98a1a'); } } }
      else if (k === 2 || k === 5) { for (let i = 0; i < (k === 2 ? 2 : 1); i++) if (q() < .6) { const px = X + 5 + q() * (TS - 10), py = Y + 5 + q() * (TS - 10), r1 = 1.5 + q() * 2.5; El(px + .8, py + 1, r1, r1 * .7, 'rgba(0,0,0,.25)'); El(px, py, r1, r1 * .7, sh(base, 1.25)); } }
      else if (k === 3) { R(X, Y, TS, TS, 'rgba(40,34,26,.3)'); for (let r2 = 0; r2 < 3; r2++) for (let c2 = 0; c2 < 3; c2++) { const f = .9 + hash(x * 3 + c2, y * 3 + r2, 3) * .22, sx = X + c2 * 16 + 1, sy = Y + r2 * 16 + 1; g.fillStyle = sh(base, f); rr(sx, sy, 14, 14, 4); g.fillStyle = 'rgba(255,255,255,.16)'; rr(sx + 1.5, sy + 1.5, 9, 4, 2); } }
      else if (k === 6) { for (let i = 0; i < 4; i++) { R(X, Y + i * 12, TS, 10.5, sh('#9a7850', .9 + hash(x, y * 4 + i, 5) * .2)); R(X, Y + i * 12 + 10.5, TS, 1.5, '#4a3622'); R(X + 6 + hash(x, i, 9) * 30, Y + i * 12 + 3, 2, 2, '#4a3622'); } }
      else if (k === 7) { R(X, Y, TS, TS, 'rgba(0,0,0,.28)'); for (let r2 = 0; r2 < 2; r2++) for (let c2 = 0; c2 < 2; c2++) { g.fillStyle = sh(base, .92 + hash(x * 2 + c2, y * 2 + r2, 7) * .18); rr(X + c2 * 24 + 1, Y + r2 * 24 + 1, 22, 22, 3); g.fillStyle = 'rgba(255,255,255,.08)'; rr(X + c2 * 24 + 2, Y + r2 * 24 + 2, 20, 5, 2); } }
      else if (k === 8) { const below = tk(x, y + 1); if (below >= 0 && below !== 8) { g.save(); g.beginPath(); g.rect(X, Y, TS, TS); g.clip(); R(X, Y, TS, TS, sh(base, .55)); for (let r2 = 0; r2 < 4; r2++) for (let c2 = -1; c2 < 3; c2++) { g.fillStyle = sh(base, .88 + hash(x * 2 + c2, y * 4 + r2, 8) * .24); rr(X + c2 * 24 + (r2 % 2) * 12 + 1, Y + r2 * 12 + 1, 22, 10, 2); } R(X, Y, TS, 4, sh(base, 1.35)); R(X, Y + TS - 3, TS, 3, 'rgba(0,0,0,.3)'); g.restore(); } else R(X, Y, TS, TS, sh(base, .42)); }
    }
    if (!tx) for (const f of m.fields || []) { if (f[0] > X0 + CS || f[0] + f[2] < X0 || f[1] > Y0 + CS || f[1] + f[3] < Y0) continue; g.fillStyle = '#6e4e30'; rr(f[0] * TS + 3, f[1] * TS + 3, f[2] * TS - 6, f[3] * TS - 6, 10); for (let yy = f[1] * TS + 10; yy < (f[1] + f[3]) * TS - 6; yy += 12) { R(f[0] * TS + 8, yy, f[2] * TS - 16, 4, '#57391f'); R(f[0] * TS + 8, yy + 4, f[2] * TS - 16, 2, '#86633f'); } }   // a ploughed field
    // mountains: painted peaks, the ones in front drawn last. Left out once whole ranges are in the pack.
    if (!(m.ranges && m.ranges.length)) for (let y = Y0 - 1; y <= Y0 + CS + 3; y++) for (let x = X0 - 2; x <= X0 + CS + 1; x++) { if (tk(x, y) !== 9) continue; const h1 = hash(x, y, 91); if (h1 > .64) continue; const deep = tk(x, y - 1) === 9 && tk(x, y - 2) === 9 && tk(x, y - 3) === 9, b = m.pal[bid(x, y)], base = b.mt || '#8d8a84';
      const px = x * TS + TS / 2 + (hash(x, y, 92) - .5) * 22, by = y * TS + TS - 3, w = (deep ? 70 : 44) + h1 * 34, hh = (deep ? 84 : 34) + hash(x, y, 93) * (deep ? 52 : 18), sk = (hash(x, y, 94) - .5) * w * .18;
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(px + 6, by, w * .56, 7, 0, 0, 7); g.fill();
      g.fillStyle = sh(base, .6); g.beginPath(); g.moveTo(px + sk, by - hh); g.lineTo(px + w / 2, by); g.lineTo(px - w * .06, by); g.fill();
      g.fillStyle = sh(base, 1.1); g.beginPath(); g.moveTo(px + sk, by - hh); g.lineTo(px - w / 2, by); g.lineTo(px - w * .06, by); g.lineTo(px + w * .05 + sk * .5, by - hh * .42); g.fill();
      g.fillStyle = sh(base, .82); g.beginPath(); g.moveTo(px - w * .22, by - hh * .3); g.lineTo(px - w * .1, by - hh * .12); g.lineTo(px - w * .3, by); g.lineTo(px - w * .38, by - hh * .1); g.fill();
      g.strokeStyle = sh(base, 1.4); g.lineWidth = 1.6; g.beginPath(); g.moveTo(px + sk, by - hh); g.lineTo(px - w * .25, by - hh * .46); g.stroke();
      if (b.cap || hh > 124) { const c0 = by - hh, ch = hh * .34; g.fillStyle = '#f6f9fa'; g.beginPath(); g.moveTo(px + sk, c0); g.lineTo(px + sk - w * .19, c0 + ch); g.lineTo(px + sk - w * .08, c0 + ch * .78); g.lineTo(px + sk, c0 + ch * 1.05); g.lineTo(px + sk + w * .08, c0 + ch * .74); g.lineTo(px + sk + w * .17, c0 + ch); g.fill(); g.fillStyle = 'rgba(120,140,160,.35)'; g.beginPath(); g.moveTo(px + sk, c0); g.lineTo(px + sk + w * .17, c0 + ch); g.lineTo(px + sk + w * .08, c0 + ch * .74); g.lineTo(px + sk, c0 + ch * 1.05); g.fill(); } }
    worldPaintSurface(m, g, X0, Y0);
    TerrainEdges.paint(m,g,X0,Y0,CS,TS,m===world?null:worldPiece('seawall'),m===world);
    if (padding) {
      // Neighboring projected quads are antialiased separately. Extend the last
      // texels beneath the next chunk so the backdrop cannot show at the join.
      g.restore();
      g.imageSmoothingEnabled = false;
      g.drawImage(c, size - 1, 0, 1, size, size, 0, padding, size);
      g.drawImage(c, 0, size - 1, c.width, 1, 0, size, c.width, padding);
      const reuse=surface&&limit?{limit,visible:id=>surface.intersects(id%1000*CS,Math.floor(id/1000)*CS,CS)}:null;
      const tile=ProjectedTerrain.project(c,mk,m.chunks,cY*1000+cX,g,reuse);
      if(tile?.projected&&m.waterBed&&have('g/shore-bank.webp')&&have('g/shore-coast.webp'))
        TerrainEdges.paintBanks(m,tile,X0,Y0,CS,T,K,TALLY_METRE,WaterDepth.drop,
          IMG['g/shore-bank.webp'].im,IMG['g/shore-coast.webp'].im,
          have('g/shore-inland.webp')?IMG['g/shore-inland.webp'].im:null,Hydrology.bankSite);
      return tile;
    }
    return c;
  }
  let terrainRetryAfter=0;
  function cacheChunk(m,x,y,surface,limit){
    const key=y*1000+x,old=m.chunks.get(key);
    if(surface&&performance.now()<terrainRetryAfter)return old;
    const tile=paintChunk(m,x,y,surface,limit);
    if(!tile){
      // A phone can refuse even the source square. Keep usable detail,
      // free one offscreen tile and use the ordinary temporary ground pass.
      terrainRetryAfter=performance.now()+500;
      for(const [id,stale] of m.chunks){
        if(surface.intersects(id%1000*CS,Math.floor(id/1000)*CS,CS))continue;
        stale.width=stale.height=0;
        m.chunks.delete(id);
        break;
      }
      return old;
    }
    if(old)old.width=old.height=0;
    m.chunks.set(key,tile);
    if(surface&&typeof canvasTotals!=='undefined')canvasTotals.terrainBuilds++;
    return tile;
  }

  // Twice the backing area per projected chunk. Keep the previous pixel
  // budget for ordinary views, and never evict the visible set.
  function terrainLimit(visible){
    return Math.max(visible,Math.min(vw,vh)*zoom<=560?14:35);
  }
  // Reserve the single detail slot for the closest visible gap. Only warm
  // the next row in the direction of travel if all visible ground is ready.
  function prepareTerrain(surface,x0,y0,x1,y1,limit) {
    const dir=P.path.length&&DIRV[P.dir];
    let best=Infinity,next=null,count=0;
    const ahead=[];
    // Look just beyond the edge. A whole eight-tile lead can evict the
    // ground behind the player and redraw it on a short change of direction.
    const lead=2,margin=dir?1:0;
    for(let y=Math.max(0,Math.floor(y0/CS)-margin);y<=Math.floor(y1/CS)+margin&&y*CS<map.h;y++){
      for(let x=Math.max(0,Math.floor(x0/CS)-margin);x<=Math.floor(x1/CS)+margin&&x*CS<map.w;x++){
        const col=x*CS,row=y*CS,on=surface.intersects(col,row,CS);
        if(on){
          count++;
          if(map.chunks.has(y*1000+x))continue;
        }else if(!dir||next||!surface.intersects(col-dir[0]*lead,row-dir[1]*lead,CS))continue;
        const dist=(col+CS/2-P.fx)**2+(row+CS/2-P.fy)**2;
        if(!on)ahead.push({x,y,dist});
        else if(dist<best){best=dist;next={x,y,on};}
      }
    }
    if(!next&&ahead.length&&count<limit){
      // Include cache hits in the ranking. Otherwise every spare frame can
      // repaint a different invisible chunk that another one just evicted.
      ahead.sort((a,b)=>a.dist-b.dist);
      for(let i=0;i<Math.min(ahead.length,limit-count);i++){
        const {x,y}=ahead[i],key=y*1000+x,chunk=map.chunks.get(key);
        if(!chunk){next??={x,y,on:false};continue;}
        map.chunks.delete(key);
        map.chunks.set(key,chunk);
      }
    }
    return {next,count};
  }
  function trim(limit = 70) {
    while (map.chunks.size > limit) {
      const [key, canvas] = map.chunks.entries().next().value;
      map.chunks.delete(key);
      canvas.width = canvas.height = 0;
    }
  }

  /* ---------- movement and interaction ---------- */
  const actorFootprint = e => !!(e && !e.streetCounter && (e.npcLook || combatEntity(e) || e.kind==='stock'));
  const blocked = (x,y,ignore)=>{
    if(x<0||y<0||x>=map.w||y>=map.h)return true;
    const i=y*map.w+x;
    if(map===world && (pilgrimageGroundCover(map,x,y) || ignore?.pilgrimageOpponent &&
      pilgrimageBout && PilgrimageCompetitionGrounds.blocked(pilgrimageBout.pitch,x,y)))return true;
    if(map.solid[i]||!DungeonDiagonal.fixtureClear(map.layout,x,y,x,y))return true;
    const e=map.occ.get(i);
    return !!e&&e!==ignore;
  };
  function playerBlocked(x,y,continuous=false) {
    if(x<0||y<0||x>=map.w||y>=map.h)return true;
    if(pilgrimageGroundPlayerBlocked(x,y))return true;
    const index=y*map.w+x;
    const housing=map.estateRoom;
    const household=P?.venueFloor?.type==='estate'?P.venueFloor.building:
      !P?.venueFloor&&map===world?map.estates?.building.get(index):null;
    if(!continuous&&(housing&&householdBlocked(housing.home,housing.floor,x,y)||
      household?.home&&householdBlocked(household.home,P?.venueFloor?.floor||0,x-household.x,y-household.y)))return true;
    const shell=continuous && map.landmarkCells?.get(index);
    const coarseWall=shell && shell.plan.tiles[(y-shell.y)*shell.w+x-shell.x]===Buildings.WALL;
    if(map===world&&P?.venueFloor&&shell===P.venueFloor.building&&coarseWall&&!P.venueSteps)return false;
    const venue=venueBlocks(x,y,continuous);
    if(venue!==null)return venue;
    const occupant=map.occ.get(index);
    const doorway=occupant?.kind==='stairs'||occupant?.kind==='dtravel';
    const waterClear = continuous && map === world && !P?.venueFloor && !P?.venueSteps &&
      map.t[index] === 4 && WaterLocomotion.hasQueries() &&
      waterMode(x,y,!!host.mounted?.(),waterTest) !== 'blocked' && openFooting(x,y,waterTest);
    return !!(map.solid[index]&&!waterClear&&!floorFurnitureReservation(map,null,x,y)&&
      (!coarseWall||map.landmarkPropCells?.has(index))) ||
      (!!occupant&&!doorway&&!actorFootprint(occupant));
  }
  const playerMovementTile=(x,y)=>playerBlocked(x,y,true);
  const playerMovementClear=(x,y,nx,ny)=>
    (!map.marketDrawbridge||P?.venueFloor||MarketDrawbridge.walkClear(map.marketDrawbridge,x,y,nx,ny,Movement.radius))&&
    (!map.layout?.diagonal||map.layout.flights.every(stair=>DungeonDiagonal.flightClear(stair,[x,y],[nx,ny])))&&
    DungeonDiagonal.fixtureClear(map.layout,x,y,nx,ny)&&
    venueStairStepClear(x,y,nx,ny)&&
    (map!==world||P?.venueFloor||P?.underBridge||onWaterLevel()||bridgeFootClear(map,x,y,nx,ny,Movement.radius))&&
    landmarkStepClear(map,x,y,nx,ny,!!P?.venueFloor,map===world&&onWaterLevel(),true)&&householdStepClear(nx,ny,x,y)&&
    !buildingFloorHit(map,P?.venueFloor,x,y,nx,ny,Movement.radius,false,P?.venueSteps,true);
  function playerPathClear(nx,ny){
    return !playerBlocked(nx,ny)&&Movement.segmentClear(P.fx,P.fy,nx,ny,playerMovementTile)&&
      playerMovementClear(P.fx,P.fy,nx,ny);
  }
  function playerMovementSlide(x,y,nx,ny){
    return buildingFloorHit(map,P.venueFloor,x,y,nx,ny,Movement.radius,false,P.venueSteps,true) ||
      landmarkStepSlide(map,x,y,nx,ny,!!P.venueFloor);
  }
  function sceneRoster(){
    if(map!==world)return {all:map.ents};
    if(P?.venueFloor)return {all:venueRoom(P.venueFloor).ents};
    const id=currentDojo()?.plan.id;
    return {all:map.ents,allowed:e=>e.kind==='dojo'||!e.venueId?.startsWith('dojo-')||e.venueId===id};
  }
  function sceneEntities(){
    const {all,allowed}=sceneRoster();
    return allowed?all.filter(allowed):all;
  }
  function findSceneEntity(predicate){
    const {all,allowed}=sceneRoster();
    return allowed?all.find(e=>allowed(e)&&predicate(e)):all.find(predicate);
  }
  const chasingPlayer=e=>!e.npcHunter&&FieldIntent.pursuing(e);
  let labelTargets = [];
  const visibleTarget = e => e.kind!=='fish' && !host.lessonActorHidden?.(e) && !P?.venueSteps && (P?.venueFloor||null)===(e.venueFloor||null) && !e.hidden && e.dying == null && !venueHiddenEntity(e) && householdWindowReach(e);
  const viewSettled = () => !!map && !map.pending && !banner && fade===0;
  const interactionAvailable = () => inputAvailable() && fade <= .3;
  let npcLabelLayer, selectedNpc=null;
  const npcLabels = new Map();
  let murdererTauntLabel, murdererTaunt=null;
  const humanNameplate = e => !!e.adventurer || e.kind === 'townwatch' || e.storyVisitor;
  const npcIdentity = e => !e.dead && !e.empty && (!combatEntity(e) || humanNameplate(e)) &&
    (NpcAppearance.isHuman(e) || e.lessonRole==='reid' || e.lessonRole==='tamsin');
  const npcJob = e => e.job || (e.shipPerson || ['npc','home','guide','master','odalys'].includes(e.kind) ? e.sub : null) ||
    ({student:'Student', adventurer:e.sub||'Adventurer'}[e.kind]);
  const humanBadges = {
    innocent: ['', 'Innocent'],
    criminal: ['†', 'Criminal'],
    wanted: ['⚖', 'Wanted'],
    murderer: ['☠', 'Murderer'],
    guard: ['⛨', 'Town guard']
  };
  const circleNumbers = ['0','I','II','III','IV','V','VI','VII','VIII','IX','X'];
  const circleReadiness = (circle, dojoWin) =>
    !dojoWin?'neutral':circle<dojoWin?'below':circle===dojoWin?'equal':'above';
  function activateNpcPlate(e,label) {
    const plate=npcLabels.get(e);
    if(plate?.label!==label||!label.isConnected||label.style.visibility==='hidden'||
      !interactionAvailable()||!sceneEntities().includes(e)||!npcIdentity(e)||!visibleTarget(e))return;
    // A spoken invitation is already an explicit action. A plain name selects first.
    if(plate.calling||(plate.selected&&selectedNpc===e)){
      if(Number.isFinite(interactionDistance(e)))selectedNpc=null;
      return interactNear(e);
    }
    stopCombatApproach();
    selectedNpc=e;
    if(e.humanFleeing && host.combatEnabled?.())host.combatSelect?.(e,false);
    else host.selectContact?.(e);
  }
  const fieldCaptions=FieldCaptions.create(mk);
  function renderNpcLabel(e, x, y, selected = false, calling = false, mark = null) {
    const human = humanNameplate(e) || e.blackwakeResident || e.kind === 'tavern'
      ? host.humanPlate?.(e) : null;
    let plate = npcLabels.get(e);
    if (!plate) {
      const label = document.createElement('button');
      label.type = 'button';
      label.className = 'npc-nameplate';
      if(e.watchId)label.dataset.watch=e.watchId;
      label.setAttribute('aria-label', e.name);
      label.addEventListener('click', () => activateNpcPlate(e,label));
      const name = document.createElement('b'), title=document.createElement('small');
      name.textContent = e.name;
      title.hidden=true;
      const circle = document.createElement('span'), badge = document.createElement('span'),
        level = document.createElement('span'), clue = document.createElement('span'),
        suspicion = document.createElement('span'), health = document.createElement('span');
      circle.className = 'creature-circle';
      badge.className = 'human-status-badge';
      level.className = 'human-level';
      clue.className = 'human-clue';
      suspicion.className = 'human-suspicion';
      health.className = 'creature-health';
      for (const part of [circle,badge,level,clue,suspicion,health]) {
        part.hidden = true;
        part.setAttribute('aria-hidden','true');
      }
      label.append(circle,name,badge,level,title,clue,suspicion,health);
      npcLabelLayer.append(label);
      plate = {label,name,title,circle,badge,level,clue,suspicion,health};
      npcLabels.set(e, plate);
    }
    const glyph=mark?.[0]||'',color=mark?.[1]||'';
    const standing = human?.standing;
    const numeral = human ? circleNumbers[human.circle] : '';
    const readiness = human ? circleReadiness(human.circle,host.dojoWin?.()) : '';
    const humanKey = [standing,numeral,readiness,human?.level,!!human?.clue].join('/');
    const suspicion = Number.isFinite(e.blackwakeSuspicion) ? Math.round(e.blackwakeSuspicion*100) :
      Number.isFinite(human?.suspicion) ? Math.round(human.suspicion) : null;
    if(plate.suspicionValue!==suspicion){
      plate.suspicionValue = suspicion;
      plate.suspicion.hidden = suspicion === null;
      if (suspicion !== null) plate.suspicion.style.setProperty('--suspicion',suspicion+'%');
    }
    if(plate.pokerId!==e.pokerId||plate.calling!==calling||plate.selected!==selected||plate.glyph!==glyph||plate.color!==color||
        plate.humanKey!==humanKey){
      if(plate.pokerId!==e.pokerId){
        plate.pokerId=e.pokerId;
        plate.name.textContent=e.name;
      }
      plate.humanKey=humanKey;
      const [badge,description] = Object.hasOwn(humanBadges,standing) ? humanBadges[standing] : [];
      plate.circle.textContent = numeral || '';
      plate.circle.hidden = !numeral;
      plate.circle.dataset.readiness = readiness;
      plate.badge.textContent = badge || '';
      plate.badge.hidden = !badge;
      plate.level.textContent = human?.level ? ' · Lv '+human.level : '';
      plate.level.hidden = !human?.level;
      plate.clue.hidden = !human?.clue;
      plate.label.dataset.standing = standing || '';
      if(glyph||plate.glyph){
        plate.name.setAttribute('data-mark',glyph);
        plate.name.style.setProperty('--mark-color',color);
      }
      plate.glyph=glyph;
      plate.color=color;
      plate.calling=calling;
      plate.selected=selected;
      plate.label.classList.toggle('dojo-call',calling);
      plate.label.setAttribute('aria-pressed',String(selected));
      const job=humanNameplate(e) ? null : npcJob(e);
      const subtitle=calling?'Over here!':selected&&job&&job!==e.name?job:'';
      plate.title.textContent=subtitle;
      plate.title.hidden=!subtitle;
      plate.label.setAttribute('aria-label',[e.name,description,numeral && 'Circle '+numeral,
        human?.level && 'Level '+human.level,human?.clue && 'Has bounty information'].filter(Boolean).join(', '));
      plate.help = calling?'Over here! Walk over and tap Odalys.':
        selected?(subtitle?subtitle+'. ':'')+'Tap again to interact.':'Select character.';
      plate.label.setAttribute('aria-description',plate.help);
      plate.label.classList.remove('job-above');
      plate.width=plate.label.offsetWidth;
      plate.height=plate.label.offsetHeight;
      plate.nameWidth=plate.name.offsetWidth+10;
      plate.nameHeight=Math.max(24,plate.name.offsetHeight+8);
    }
    const help = suspicion === null ? plate.help : plate.help + ' Suspicion ' + suspicion + ' percent.';
    if (human && combatEntity(e)) combatLabels(plate.label,plate.health,e,selected,help);
    else {
      plate.health.hidden = true;
      if(plate.label.getAttribute('aria-description')!==help)plate.label.setAttribute('aria-description',help);
    }
    plate.x=x;plate.y=y;
  }

  function showMurdererTaunt(speaker,line) {
    const now=performance.now();
    if(!viewSettled() || !interactionAvailable() || murdererTaunt?.until>now || !npcLabels.has(speaker))return false;
    murdererTaunt={speaker,line,until:now+6500};
    return true;
  }

  function placeMurdererTaunt(drawn,width) {
    if(!murdererTaunt)return;
    const {speaker,line,until}=murdererTaunt;
    if(performance.now()>=until || speaker.dead || !map.ents.includes(speaker)){
      murdererTaunt=null;
      murdererTauntLabel.textContent='';
      return;
    }
    // Retain the last visible line through brief occlusion, without tracking a hidden speaker.
    if(!drawn.has(speaker))return;
    const plate=npcLabels.get(speaker);
    const text=speaker.name+' · “'+line+'”';
    if(murdererTauntLabel.textContent!==text)murdererTauntLabel.textContent=text;
    const half=murdererTauntLabel.offsetWidth/2, height=murdererTauntLabel.offsetHeight;
    const above=plate.y-plate.height-height-6;
    const x=clamp(plate.x,half+6,width-half-6);
    const y=above>=6?above:clamp(plate.y+6,6,ov.height/dpr-height-6);
    FieldProjection.place(murdererTauntLabel,x,y,'top',tallyView?.screen);
  }

  function placeNpcLabels(drawn, status, fixtureAt, signs) {
    let obstructed=false;
    const width=ov.width/dpr;
    for(const speaker of drawn){
      const plate=npcLabels.get(speaker);
      const {label,width:w,height:h}=plate;
      // Other names never displace the head anchor. Keep the painted shop
      // face clear of both the name and the invisible edges of its button.
      const x=clamp(plate.x,w/2+3,width-w/2-3);
      let bottom=plate.y;
      if(signs)for(const sign of signs){
        if(x+w/2>sign.left-3&&x-w/2<sign.right+3&&bottom>sign.top&&bottom-h<sign.bottom&&sign.top>=h+3)
          bottom=sign.top-3;
      }
      const top=bottom-h,left=x-w/2,right=x+w/2;
      // Keep the text and hit box together at the projected head. A whole
      // CSS pixel can span several of the world canvas's motion steps.
      FieldProjection.place(label,x,bottom,'bottom',tallyView?.screen);
      label.style.zIndex=plate.calling?'3':plate.selected?'2':speaker===GUIDE?'1':'0';
      // Keep existing fixture and combat taps reachable under visible text.
      const overlaps=(left,right,top)=>(status&&left<status.right&&right>status.left&&top<status.bottom&&bottom>status.top)||
        labelTargets.some(t=>left<t.x+t.width/2&&right>t.x-t.width/2&&
          top<(t.plate?t.y+13:(t.band?.bottom??t.y+3))&&
          bottom>(t.plate?t.y-13:(t.band?.top??t.y-12)));
      // A long job title can expand over a fixture after the first tap.
      // Keep the second tap on the original name and the fixture reachable.
      let covered=overlaps(left,right,top);
      const above=covered && plate.selected && !plate.calling && !plate.title.hidden &&
        !overlaps(x-plate.nameWidth/2,x+plate.nameWidth/2,bottom-plate.nameHeight);
      label.classList.toggle('job-above',above);
      if(above)covered=false;
      label.style.pointerEvents=covered?'none':'';
      if(!covered && fixtureAt && fixtureAt.x>=left-2 && fixtureAt.x<=right+2 &&
          fixtureAt.y>=top-2 && fixtureAt.y<=bottom+2)obstructed=true;
    }
    placeMurdererTaunt(drawn,width);
    return obstructed;
  }

  function discoveryGlimmer(o,x,y,now,loot) {
    const wave=SeasonalEnvironment.settings().reducedEffects?1:.78+.22*Math.sin(now/380+x*.05);
    o.save();o.translate(x,y);o.scale(dpr,dpr);
    const glow=o.createRadialGradient(0,0,0,0,0,9);
    glow.addColorStop(0,loot?'#ffca47':'#fff5ad');glow.addColorStop(1,'#ffdf7100');
    o.fillStyle=glow;o.globalAlpha=wave*.8;o.fillRect(-9,-9,18,18);
    o.globalAlpha=wave;o.lineWidth=1.4;o.strokeStyle='#714010';
    o.fillStyle=loot?'#ffce59':'#fffbd2';
    o.beginPath();o.moveTo(0,-6);o.lineTo(1.5,-1.4);o.lineTo(5,0);o.lineTo(1.5,1.4);
    o.lineTo(0,6);o.lineTo(-1.5,1.4);o.lineTo(-5,0);o.lineTo(-1.5,-1.4);
    o.closePath();o.stroke();o.fill();o.restore();
  }
  function drawTaskBearing(ctx, marker, scale, cameraX, cameraY) {
    if (!marker) return;
    let [sx,sy] = marker.heading;
    const [px,py] = tallyEffectPoint(P.fx,P.fy,12,cameraX,cameraY);
    const x=px-(tallyView?.snapX??0), y=py-(tallyView?.snapY??0);
    let radius=42*dpr, size=dpr;
    if(marker.to && Math.hypot(marker.to[0]-P.fx,marker.to[1]-P.fy)<8){
      const [tx,ty]=tallyEffectPoint(...marker.to,12,cameraX,cameraY);
      const span=Math.hypot(tx-x,ty-y);
      if(span*scale<6*dpr)return;
      sx=(tx-x)/span;sy=(ty-y)/span;
      radius=Math.min(radius,span*scale*.56);
      size=Math.min(size,span*scale/32);
    }
    ctx.save();
    ctx.translate(x*scale + sx*radius, y*scale + sy*radius);
    ctx.scale(size/dpr,size/dpr);
    ctx.rotate(Math.atan2(sy,sx));
    ctx.beginPath();
    ctx.moveTo(12*dpr,0);
    ctx.lineTo(-8*dpr,-7*dpr);
    ctx.lineTo(-4*dpr,0);
    ctx.lineTo(-8*dpr,7*dpr);
    ctx.closePath();
    ctx.strokeStyle='rgba(20,12,4,.9)';
    ctx.lineWidth=3*dpr;
    ctx.stroke();
    ctx.fillStyle='#f2c94c';
    ctx.fill();
    ctx.restore();
  }

  const interactionReach=e=>InteractionRules.interactionReach(e,npcIdentity(e));
  function interactionDistance(e,extended=true) {
    if (!visibleTarget(e) || e.empty || e.entrance&&(P.fx-e.fx+P.fy-e.fy)<0) return Infinity;
    if(e.ruralSite && !insideRuralLandmark(e))return Infinity;
    if(map===world&&!P.venueFloor&&!regionalContact(P,e,map))return Infinity;
    const clearContact=map===world?buildingContactClear:map.layout?.diagonal?
      (x,y,nx,ny)=>DungeonDiagonal.fixtureClear(map.layout,x,y,nx,ny,.015):null;
    return InteractionRules.distance(P,e,map,P.venueFloor?(x,y)=>venueCollision(P.venueFloor,x,y):null,
      extended?interactionReach(e):InteractionRules.reachFor(e,true),clearContact);
  }
  function farmOfferReach(e){
    return visibleTarget(e)&&!e.tameFlight&&InteractionRules.distance(P,e,map,null,1.5,map===world?buildingContactClear:null)!==Infinity;
  }

  function contextTarget() {
    if (!interactionAvailable()) return null;
    let target = null, closest = Infinity;
    const {all,allowed}=sceneRoster();
    for (const e of all) {
      // The widest contact is a four-tile animal plus two for a support.
      if(Math.abs(e.fx-P.fx)>6||Math.abs(e.fy-P.fy)>6)continue;
      if(e.kind==='dojo'||e.kind==='fish'||(allowed&&!allowed(e)))continue;
      const range = interactionReach(e) +
        (e.support || e.kind === 'dgate' ? 2 : 0);
      if (Math.abs(e.fx - P.fx) > range || Math.abs(e.fy - P.fy) > range) continue;
      const distance = interactionDistance(e);
      // A clear approach to a staffed counter takes precedence over a
      // nearby apprentice or workbench only on its reserved customer tile.
      if(Number.isFinite(distance)&&e.shopDesk&&P.x===e.tradeCustomer[0]&&P.y===e.tradeCustomer[1])return e;
      if (distance < closest) { target = e; closest = distance; }
    }
    return target;
  }

  let tapPixel;
  function hitObject(e,x,y) {
    if(tallyView&&e.rendered?.polygon)
      return tallyPointInFace(x-cam.x,y-cam.y,e.rendered.polygon);
    if(e.entrance){
      const sprite=e.obj, painted=e.rendered;
      return !!sprite&&!!painted&&DungeonSurfaceEntrances.tap(e.entrance.site,
        (x-painted.left-sprite.ax)/T,(y-painted.top-sprite.ay+1)/T);
    }
    const sprite=e.obj;
    if(!sprite?.c)return false;
    const scale=e.objectScale||1;
    const baseX=(e.fx+(e.ax||0))*T+8, baseY=(e.fy+(e.ay||0))*T+16-(e.venueFloor?.floor||0)*VENUE_STOREY_HEIGHT;
    const u=tallyView&&e.rendered?(x-e.rendered.left)/scale:(x-baseX)/scale+sprite.ax;
    const skew=tallyView&&e.rendered?(e.tallyShear||0)*(x-e.rendered.headX):0;
    const v=tallyView&&e.rendered?(y-e.rendered.topY-skew)/scale:(y-baseY)/scale+sprite.ay;
    const w=lw(sprite.c),h=lh(sprite.c);
    if(u<0||v<0||u>=w||v>=h)return false;
    // Several fixtures have large transparent margins around a narrow painted shape.
    tapPixel ||= mk(1,1).getContext('2d',{willReadFrequently:true});
    const sx=sprite.flip?sprite.c.width-1-Math.floor(u*sprite.c.width/w):Math.floor(u*sprite.c.width/w),sy=Math.floor(v*sprite.c.height/h);
    tapPixel.clearRect(0,0,1,1);
    tapPixel.drawImage(sprite.c,sx,sy,1,1,0,0,1,1);
    return tapPixel.getImageData(0,0,1,1).data[3]>32;
  }
  // A loose item has no collision footprint. Use the exact projection for its hit area.
  const groundButtons=new Map();
  const groundKey=pile=>JSON.stringify([pile.world,pile.owner,pile.map,pile.id]);
  const groundMarker=pile=>groundButtons.get(groundKey(pile));
  function syncGroundButtons(targets) {
    if(!targets.length && !groundButtons.size)return;
    for(const [key,button] of groundButtons)if(!targets.some(t=>t.key===key)){
      button.remove();groundButtons.delete(key);
    }
    for(const {key,pile,x,y,reachable} of targets){
      let button=groundButtons.get(key);
      if(!button){
        button=document.createElement('button');
        button.type='button';
        button.className='ground-loot';
        button.setAttribute('aria-label','Pick up dropped items');
        button.addEventListener('click',()=>{
          if(!interactionAvailable() || GHOST?.kind || !button.isConnected || button.inert)return;
          selectedNpc=null;
          stopCombatApproach();
          host.openGround(pile);
        });
        groundButtons.set(key,button);
        wrap.append(button);
      }
      // Leave the painted icon attached across frames and changes in reach.
      if(button.groundIcon!==pile.icon){
        button.groundIcon=pile.icon;
        button.innerHTML=host.groundArt(pile.icon);
      }
      if(button.inert===reachable)button.inert=!reachable;
      FieldProjection.place(button,x,y,'center',tallyView?.screen);
    }
  }
  function groundReach(pile){
    if(!P || !map)return false;
    return Number.isFinite(interactionDistance({kind:'drop',x:pile.x,y:pile.y,fx:pile.x,fy:pile.y,venueFloor:P.venueFloor}));
  }
  function drawGroundItems(z){
    const targets=[];
    for(const pile of host.groundPiles?.()||[]){
      if(!Number.isFinite(pile.x)||!Number.isFinite(pile.y)||Math.hypot(P.fx-pile.x,P.fy-pile.y)>12)continue;
      const level=map===world&&!P.venueFloor?regionalElevation(map,pile.x,pile.y):tallyPlayerElevation();
      const [gx,gy]=sceneGroundPoint(pile.x+.5,pile.y+.5,level);
      const x=gx*z,y=gy*z+5*dpr;
      if(x<0||y<0||x>ov.width||y>ov.height)continue;
      const reachable=!GHOST?.kind&&groundReach(pile);
      targets.push({key:groundKey(pile),pile,x:x/dpr,y:y/dpr,reachable});
    }
    syncGroundButtons(targets);
  }
  function tapAt(px, py, body=null) {
    if (!interactionAvailable()) return;
    selectedNpc=null;
    stopCombatApproach();
    const [wx,wy]=tallyGroundTap(px,py);
    if(isSwimming()&&waterTap(wx,wy))return;
    if(castInScene(fishingTargetAtPoint(px,py,body)))return;
    // A tall fixture can project its caption over navigable water. Keep
    // the explicit caption tap distinct from a request to enter the water.
    const label=labelTargets.findLast(t=>!t.plate && Math.abs(px-t.x)<=t.width/2 &&
      py>=(t.band?.top??t.y-12) && py<=(t.band?.bottom??t.y+3) && visibleTarget(t.e))?.e;
    if(!body&&!(label&&Number.isFinite(interactionDistance(label)))&&waterTap(wx,wy))return;
    if(piloting()){sailTo(Math.floor(wx),Math.floor(wy));return;}
    if(tapBoatSeller(px,py))return;
    if(householdTap(wx,wy,px,py))return;
    if (GHOST) {
      if(GHOST.kind==='upgrade')return;
      const targeted=GHOST.kind==='plot';
      const x=Math.floor(wx-(targeted?0:GHOST.w/2)),y=Math.floor(wy-(targeted?0:GHOST.h/2));
      if(GHOST.targetX===x&&GHOST.targetY===y)return;
      GHOST.targetX=x;GHOST.targetY=y;
      GHOST.x=x;GHOST.y=y;
      if(GHOST.kind){GHOST.quote=estateFits(GHOST);GHOST.why=GHOST.quote.why;}
      else GHOST.why = homeFits(GHOST.x, GHOST.y, GHOST.w, GHOST.h);
      if (host.ghostMoved) host.ghostMoved(GHOST);
      return;
    }
    // A named fixture control already identifies the intended target, even
    // when nearby people's feet or painted bodies overlap its ground point.
    if(body && !npcIdentity(body))return interactNear(body);
    // A fixture caption can overlap the head of a nearby person.
    if(label && combatEntity(label) && host.combatEnabled?.() && sight(label))return combatTarget(label);
    if(label && Number.isFinite(interactionDistance(label)))return interactNear(label);
    // A person's visible torso can project onto a nearer sign's ground cell.
    // Resolve painted people before comparing fixture distances, retaining the
    // same chooser when their bodies or nearby feet overlap.
    const hitPerson=e=>{
      const r=e.rendered,x=cam.x+px/zoom,y=cam.y+py/zoom;
      return npcIdentity(e) && !e.obj && r && x>=(r.leftX??r.left) && x<=(r.rightX??r.right) &&
        y>=r.topY && y<=(r.bottomY??r.bottom);
    };
    const contacts=sceneEntities().filter(e=>(Math.hypot(e.fx+.5-wx,e.fy+.2-wy)<.75 || hitPerson(e)) &&
      (e===GUIDE || npcIdentity(e) || e.kind==='corpse'&&!e.empty) && visibleTarget(e) && Number.isFinite(interactionDistance(e)));
    const corpse=contacts.find(e=>e.kind==='corpse');
    if(corpse && contacts.length>1)return interactNear(corpse);
    if(contacts.length>1){
      const scene=map, player=P, floor=P.venueFloor;
      const current=()=>map===scene&&P===player&&P.venueFloor===floor&&!P.venueSteps;
      host.chooseTaskContact(contacts,{
        current,
        reachable:entity=>current()&&sceneEntities().includes(entity)&&Number.isFinite(interactionDistance(entity)),
        interact:interactNear
      });
      return;
    }
    const person=contacts.find(hitPerson);
    if(person)return interactNear(person);
    if(body===GUIDE && GUIDE)return interactNear(GUIDE);
    if (tallyInspectSign(px, py)) return;
    if(tallyView){
      const x=cam.x+px/zoom,y=cam.y+py/zoom;
      const fixture=sceneEntities().find(e=>(e.mapWallChart||e.atlasDesk)&&e.rendered?.polygon&&
        hitObject(e,x,y)&&Number.isFinite(interactionDistance(e)));
      if(fixture)return interactNear(fixture);
    }
    if(body) {
      return interactNear(body);
    }
    if(tapVenueStair(px,py))return;
    if(tapFieldAnimal(px,py))return;
    if(tapFieldPlot(wx,wy,body))return;
    let best = null, closest = 1.1;
    for (const e of sceneEntities()) {
      if (!visibleTarget(e))continue;
      const painted=hitObject(e,cam.x+px/zoom,cam.y+py/zoom);
      if(e.entrance&&!painted)continue;
      if (!painted && (Math.abs((e.pool?.x??e.fx)-wx)>4 || Math.abs((e.pool?.y??e.fy)-wy)>4))continue;
      let d = e.pool ? Math.hypot(e.pool.x-wx,e.pool.y-wy)
        : Math.hypot(e.fx + .5 - wx, e.fy + (e.big ? -.2 : .2) - wy);
      if(painted)d=Math.min(d,.7);
      if (e.rendered && !e.obj) {
        const r=e.rendered, y=cam.y+py/zoom, x=cam.x+px/zoom;
        if(x>=(r.leftX??r.left) && x<=(r.rightX??r.right) && y>=r.topY && y<=(r.bottomY??r.bottom))
          d=Math.min(d,.55);
      }
      for (const [x, y] of InteractionRules.faces(e) || []) d = Math.min(d, Math.hypot(x + .5 - wx, y + .5 - wy));
      if (d < closest) { closest = d; best = e; }
    }
    if(best&&combatEntity(best)&&host.combatEnabled?.()&&sight(best))return combatTarget(best);
    if (!label && !best && tallyInspectSign(px, py, false)) return;
    // A distant label can overlap the visible body of a reachable fixture.
    if (best && (!label || Number.isFinite(interactionDistance(best)))) interactNear(best);
    else if (label) interactNear(label);
  }
  function interactNear(e) {
    if(isSwimming())return;
    if(host.combatEnabled?.()&&combatEntity(e)&&!humanNameplate(e)&&e.kind!=='boss'&&sight(e))return combatTarget(e);
    if (!interactionAvailable() || !sceneEntities().includes(e) || !visibleTarget(e) || e.empty) return;
    if(e.kind==='farmwild'&&host.combatEnabled?.()&&sight(e)&&
      (e.tameFlight||!Number.isFinite(interactionDistance(e)))){
      host.selectContact?.(e);
      return;
    }
    if (interactionDistance(e) === Infinity) { if(e.entrance)return;host.selectContact?.(e); if (host.moveCloser) host.moveCloser(); return; }
    selectedNpc=null;
    if(host.beforeInteract)host.beforeInteract(e);
    clearSceneControls();
    P.dg = null;
    const dx = e.fx - P.fx, dy = e.fy - P.fy;
    P.dir = Math.abs(dx) >= Math.abs(dy) ? dirOf(dx, 0) : dirOf(0, dy);
    P.d8 = D8(dx, dy);
    if (e.kind === 'mon' || e.kind === 'rival') e.unseen = !e.alert;
    if (e.kind === 'adventurer') e.unseen = !!e.quarry || behind(e);
    if (e.kind !== 'adventurer' && e.npcLook && e.tx == null && !(host.visibility&&host.visibility().hidden)) e.npcFacing = NpcAppearance.direction(P.fx - e.fx, P.fy - e.fy, e.npcFacing);
    host.interact(e);
  }
  const setOf = t => { const o = {}; t.split(' ').forEach(k => { o[k] = 1; }); return o; }, PREY = setOf('a1 a2 a4 a5 a6 a7 a8'), FLY = setOf('b102 b204 b303 b304 b402 b404 b502 b602 b603 b701 b702 b704 b802 b803'), SLOW = setOf('b202 b302 b801 b501 b604 b804');
  const D8 = (dx, dy) => [[3, 4, 5], [2, 0, 6], [1, 0, 7]][Math.sign(dy) + 1][Math.sign(dx) + 1] ?? 0;   // 0 S, 1 SW, 2 W, 3 NW, 4 N, 5 NE, 6 E, 7 SE
  const WALK = ActorRig.speed(false), RUN = ActorRig.speed(true), WALK_SCALE=ActorRig.paceScale(false), RUN_SCALE=ActorRig.paceScale(true), DIRV = { f: [0,1], dl: [-1,1], l: [-1,0], ul: [-1,-1], b: [0,-1], ur: [1,-1], s: [1,0], dr: [1,1] }, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], dirOf = (dx, dy) => dx > 0 ? 's' : dx < 0 ? 'l' : dy > 0 ? 'f' : 'b';
  const ACTOR_STEPS = [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
  const heroOverlaps=(x,y)=>!!P&&!revealedVenue()&&Math.abs(P.fx-x)<.5+Movement.radius&&Math.abs(P.fy-y)<.5+Movement.radius;
  const creatureEdgeClear=(x,y,nx,ny)=>
    (!map.marketDrawbridge||MarketDrawbridge.walkClear(map.marketDrawbridge,x,y,nx,ny,Movement.radius))&&
    landmarkStepClear(map,x,y,nx,ny)&&
    DungeonDiagonal.fixtureClear(map.layout,x,y,nx,ny);
  function npcStepClear(e,dx,dy) {
    const nx=e.x+dx, ny=e.y+dy;
    if(map.estates?.building.has(ny*map.w+nx))return false;
    const obstructed=(x,y,ignore)=>{
      if(floorFurnitureReservation(map,e.venueFloor,x,y)){
        const occupant=map.occ.get(y*map.w+x);
        return !!occupant&&occupant!==ignore;
      }
      return blocked(x,y,ignore);
    };
    if (obstructed(nx,ny,e)||heroOverlaps(nx,ny)) return false;
    if (dx && dy && (obstructed(nx,e.y)||obstructed(e.x,ny)||heroOverlaps(nx,e.y)||heroOverlaps(e.x,ny))) return false;
    return creatureEdgeClear(e.x,e.y,nx,ny)&&
      !buildingFloorHit(map,e.venueFloor,e.x,e.y,nx,ny,Movement.radius);
  }
  function faceActor(e,dx,dy) {
    e.dir = LiveCombat.heading(dx,dy,e.dir);
    if (e.npcLook) e.npcFacing = FACING_D8[e.dir];
  }
  function towardsSteps(dx,dy) {
    const x = Math.sign(dx), y = Math.sign(dy);
    const axes = Math.abs(dx) >= Math.abs(dy) ? [[x,0],[0,y]] : [[0,y],[x,0]];
    return x && y ? [[x,y],...axes] : axes;
  }
  function clearSight(ax,ay,bx,by) {
    return surfaceEntranceClear(map,ax,ay,bx,by,.015)&&LiveCombat.clearLine(ax,ay,bx,by,combatOpaque);
  }
  const CHASE_SECONDS=20,CHASE_LEAD=1.3,CHASE_LEASH=8,HIDE_OBSERVATION=6.5;
  const hostile = e => ['mon','rival','boss','guard','keeper'].includes(e.kind);
  const behind = e => !!(e&&P)&&Backstab.rear(P.fx-e.fx,P.fy-e.fy,e.npcLook?npcPose(e).direction:(FACING_D8[e.dir]??0));
  const sight = e => !!(e&&P)&&!P.venueFloor&&!P.venueSteps&&
    !map.estates?.building.has(P.y*map.w+P.x)&&clearSight(e.fx,e.fy,P.fx,P.fy);
  const observed = () => !!(map&&P)&&map.ents.some(e=>hostile(e)&&!e.dead&&!e.dying&&(e.alert>0||e.chase>0)&&Math.hypot(e.fx-P.fx,e.fy-P.fy)<HIDE_OBSERVATION&&sight(e));
  function endChase(e) {
    if(!e)return;e.chase=0;e.alert=0;e.hunt=false;e.wait=0;e.engaged=false;e.forced=false;e.battleRound=0;e.lastSeen=null;
    if(e.combat)Object.assign(e.combat,LiveCombat.enemy(),{queries:0,hp:e.combat.max});
    if(e.pursuitAnchor&&!e.dead&&['boss','guard','keeper'].includes(e.kind))e.returning=e.x!==e.pursuitAnchor[0]||e.y!==e.pursuitAnchor[1];
  }
  function pursue(e,secs=CHASE_SECONDS) {
    if(!e)return;e.pursuitAnchor=e.pursuitAnchor||[e.x,e.y];e.returning=false;e.engaged=true;e.lastSeen=sight(e)?[P.x,P.y]:[e.x,e.y];e.chase=secs;e.wait=CHASE_LEAD;e.calm=0;e.alert=8;e.busy=0;e.t=0;
  }
  let tacticalClock=0;
  let directedStep=false;
  function step(dt) {
    directedStep=false;
    lastSwimSeconds = 0;
    if (!map.pending) fade = Math.max(0, fade - dt * 2.2);
    if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
    if(host.combatEnabled?.()&&(locked||map.pending||document.hidden||!host.combatRunning?.())){syncSceneControls(false);if(host.combatResolving?.()){if(P.atk>0)P.atk-=dt;advanceEffects(dt);}return;}
    if (map.ship) shipTick(dt);
    if(inputAvailable()&&!map.pending&&!document.hidden)tacticalClock+=dt*1000;
    if (!host.calendar) clock = (clock + dt / 600) % 1;
    for (const a of anims) { a.t += dt; a.f(Math.min(1, a.t / a.d)); if (a.t >= a.d && a.end) a.end(); } anims = anims.filter(a => a.t < a.d);
    if (P.atk > 0) P.atk -= dt; advanceEffects(dt);
    const freezeNpcs=fieldLab?.freezeNpcs;
    if(!freezeNpcs)updatePilgrimageWatch(dt);
    if(pilgrimageWatch){syncSceneControls(false);return;}
    updateBlackwake();
    placePresentation(dt);if(host.mountSafety)host.mountSafety();
    if(map.marketDrawbridge)marketBridgeTick(dt);
    if(stepCombatApproach(dt))return;
    const fromX=P.fx,fromY=P.fy;
    const manual = manualMovement();
    directedStep=!!(manual||P.path.length);
    if(piloting()){pilotStep(dt,manual);if(!freezeNpcs)guideStep(dt);updateBoatControls();return;}
    updateBoatControls();
    const revealWaterTile = map === world ? (x,y) => host.revealSurface?.(x,y) : undefined;
    const movingActor = P;
    if(surfaceWaterStep(dt,manual,revealWaterTile)) {
      if(P !== movingActor || host.swimDown?.() || crossDungeonDoor(fromX,fromY))return;
    } else if(manual) {
      const actor=P,[dx,dy]=manual;
      P.d8=D8(dx,dy);P.dir=dirOf(dx,dy);P.dg=null;
      const chartTile=map===world?(x,y)=>{
        if(!P.venueFloor&&!P.venueSteps&&!estateInteriorState())host.revealSurface?.(x,y);
      }:undefined;
      const distance=Movement.advanceOnFoot(P,dx,dy,(host.travelSpeed?host.travelSpeed(P.run,P.run?RUN*(host.runMul?host.runMul():1):WALK):P.run?RUN*(host.runMul?host.runMul():1):WALK)*dt,playerMovementTile,chartTile,playerMovementClear,playerMovementSlide,moveOnStairs);
      if(P===actor){if(crossDungeonDoor(fromX,fromY))return;P.moving=distance>.00001;advanceGait(P,distance,P.run);P.walk+=distance*(P.run?13/4.6:9/2.2);if(distance<.00001)P.path=[];
        if(distance>0&&host.manualMotion)host.manualMotion(distance,P.run);
        // Tile ownership updates at cell boundaries; footsteps/resources use
        // actual distance so rocking across one boundary cannot farm steps.
        P.footDistance=(P.footDistance||0)+distance;discoverServices();if(host.mountSafety)host.mountSafety();
        if(P.footDistance>=1){P.footDistance-=1;onTile();}
      }
    } else if (P.path.length) {
      const [nx, ny] = P.path[0];
      if (!playerPathClear(nx,ny)) stopManualStep();
      else {
        const dx = nx - P.fx, dy = ny - P.fy, d = Math.hypot(dx, dy);
        const speed = (activeHumanPath ? 1.08 : 1) * (host.travelSpeed?host.travelSpeed(P.run,P.run?RUN*(host.runMul?host.runMul():1):WALK):P.run?RUN*(host.runMul?host.runMul():1):WALK), distance = speed * dt;
        const sx = nx - P.x, sy = ny - P.y;
        P.dg = sx && sy ? (sy > 0 ? 'd' : 'u') + (sx > 0 ? 'r' : 'l') : null;
        P.d8 = D8(sx, sy);
        P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 's' : 'l') : (dy > 0 ? 'f' : 'b');
        const travelled=Math.min(distance,d);
        P.walk += travelled * (P.run ? 13/4.6 : 9/2.2);
        if (d <= distance) { P.fx = P.x = nx; P.fy = P.y = ny; P.path.shift(); }
        else { P.fx += dx / d * distance; P.fy += dy / d * distance; }
        if(crossDungeonDoor(fromX,fromY))return;
        moveOnStairs(fromX,fromY);
        advanceGait(P,travelled,P.run);
        if(d<=distance)onTile();
      }
    } else P.walk = 0;
    if (stepPilgrimagePortal(fromX,fromY))return;
    if (map.ship?.phase === 'arrival' && !map.ship.landing && Prologue.atExit(P.x,P.y)) {
      map.ship.landing = true;
      host.shipLanded?.(map.ship.owner);
      return;
    }
    updateDojo();
    if(!freezeNpcs){
      guideStep(dt);
      reidLessonStep(dt);
      if(map===world&&!locked)stepDockCat(dt);
    }
    combatStep(dt);
    if(!freezeNpcs){
      if(fieldLab)fieldLab.npcTicks++;
      if(map===world&&!locked)stepStreetHours(dt);
      stepAdventurers(dt);
      stepTownWatch(dt);
      stepWidowVisit(dt);
      stepBlackwakeSuspicion(dt);
    }
    if(map===world&&!locked){
      map.wildernessClock=(map.wildernessClock||0)+dt;
      updateWildActivity(map,dt);
    }
    for (const e of map.ents) {
      if(e.hidden || e.dungeonPursuit || e.pilgrimageSpectator || e.pilgrimageOpponent || e.kind==='adventurer' || e.watchId)continue;
      if(typeof fieldLab!=='undefined'&&fieldLab?.freezeNpcs&&(e.npcLook||e.regionalDuty||e.npcHunter))continue;
      if(e.regionalDuty&&e.tx==null&&!regionalResidentStep(e,dt))continue;
      if(e.kind==='farmwild'){startleFarmAnimal(e,dt);continue;}
      if(e.npcHunter&&!host.combatSelected?.(e)&&!e.chase){if(e.tx!=null)combatMove(e,null,dt,(e.combat?.profile?.speed||2.65)*(1-(e.combat?.slow||0)));continue;}
      if((e.combat?.phase==='chase'||e.combat?.phase==='return')&&combatEntity(e)&&host.combatEnabled?.())continue;
      if(e.dead && e.dying == null && (e.decay -= dt) <= 0)e.dying = 1;
      if(e.dying != null){e.dying -= dt * 2.4;continue;}
      // Fixtures and stationary bystanders have no distance-dependent work.
      if(!e.wander && !(e.chase>0) && !e.returning && !['boss','guard','keeper'].includes(e.kind))continue;
      const d = Math.hypot(e.fx - P.fx, e.fy - P.fy);
      if(e.chase>0&&!locked&&host.chasing()&&d>26){e.chase=Math.max(0,e.chase-dt);if(!e.chase)endChase(e);}
      if(e.busy || (d > 26 && !e.returning))continue;
      e.t -= dt; if (e.tired > 0) e.tired -= dt; else if (d < 4.4 && e.kind === 'mon' && PREY[e.inst.tpl]) e.t = 0;   // prey reacts at once
      const safeGround=hostile(e)&&host.safeGround&&host.safeGround(e);if(safeGround&&(e.chase>0||e.engaged))endChase(e);
      if (hostile(e) && !host.combatEnabled?.() && !locked && !safeGround && (host.chasing()||host.aggro())) { const v = DIRV[e.dir] || [0, 1], facing = (P.fx - e.fx) * v[0] + (P.fy - e.fy) * v[1] > 0; if (clearSight(e.fx,e.fy,P.fx,P.fy) && (host.detects ? host.detects(d,facing,e.agg) : (d < 3.2 && facing) || (e.agg && d < 6.5))) {e.alert = 4;if(host.noticed)host.noticed();} else if(host.visibility && host.visibility().hidden) {endChase(e);} else if (e.alert > 0) e.alert = Math.max(0, e.alert - dt); if (e.calm > 0) e.calm -= dt;
        if(e.pursuitAnchor && ['boss','guard','keeper'].includes(e.kind) && Math.hypot(e.x-e.pursuitAnchor[0],e.y-e.pursuitAnchor[1])>=CHASE_LEASH)endChase(e);if(e.chase>0){if(sight(e)&&d<16)e.lastSeen=[P.x,P.y];else e.chase=Math.max(0,e.chase-dt);if(!e.chase)endChase(e);} if (e.wait > 0) e.wait -= dt; e.hunt = !(e.wait > 0) && (e.chase > 0 && d < 16 && !locked && host.chasing()) || (e.agg && e.alert > 0 && !(e.calm > 0) && d < 8 && sight(e) && !locked && host.aggro());
        if (e.hunt && interactionAvailable() && d <= InteractionRules.reach && interactionDistance(e) < Infinity) {
          e.hunt = 0; e.engaged = true; e.calm = 0; host.ambush(e); break;
        }
        if (e.hunt && e.tx == null) { const target=e.chase>0&&e.lastSeen?e.lastSeen:[P.x,P.y];if(e.chase>0&&!sight(e)&&e.x===target[0]&&e.y===target[1]){endChase(e);continue;}const ddx = target[0] - e.x, ddy = target[1] - e.y, st = towardsSteps(ddx,ddy); for (const [sx, sy] of st) { if ((!sx && !sy) || !npcStepClear(e,sx,sy)) continue; faceActor(e,sx,sy); sit(map, e, e.x + sx, e.y + sy); e.tx = e.x; e.ty = e.y; break; } e.t = 1; continue; } }
      if(e.returning&&e.tx==null&&!locked&&e.t<=0){const [ax,ay]=e.pursuitAnchor;if(e.x===ax&&e.y===ay)e.returning=false;else{const next=Backstab.returnStep([e.x,e.y],[ax,ay],(x,y)=>!blocked(x,y,e)&&!heroOverlaps(x,y),512,{diagonals:true,edgeClear:creatureEdgeClear});e.t=next ? .15 : 1;if(next){faceActor(e,next[0]-e.x,next[1]-e.y);sit(map,e,...next);e.tx=e.x;e.ty=e.y;}}}
      if (e.tx != null) { const dx = e.tx - e.fx, dy = e.ty - e.fy, dd = Math.hypot(dx, dy), npcRun = !(e.wander >= 2) && !!(e.hunt&&e.chase>0||!e.hunt&&e.run), sp = (e.wander >= 2 ? 1.4 : e.hunt && e.chase > 0 ? (FLY[e.inst && e.inst.tpl] ? 4.0 : SLOW[e.inst && e.inst.tpl] ? 1.9 : 3.6) : e.hunt ? 2.0 : e.run ? 2.4 : e.kind === 'mon' ? (FLY[e.inst.tpl] ? 1.6 : SLOW[e.inst.tpl] ? .5 : .9) : 1.1) * (npcRun?RUN_SCALE:WALK_SCALE) * dt; advanceGait(e,Math.min(sp,dd),npcRun); e.walk = (e.walk || 0) + dt * 7 * (npcRun?RUN_SCALE:WALK_SCALE); if (dd <= sp) { e.fx = e.tx; e.fy = e.ty; e.tx = null; } else { e.fx += dx / dd * sp; e.fy += dy / dd * sp; } }
      else if (e.wander && !e.returning && e.t <= 0 && d > 1.6) { if(livingNpcStep(e,dt))continue;
        if (e.wander >= 2) { const choices=e.npcLook?ACTOR_STEPS:D4; let v = e.mv && Math.random() < .8 ? e.mv : choices[Math.random() * choices.length | 0]; const nx = e.x + v[0], ny = e.y + v[1], tile = nx >= 0 && ny >= 0 && nx < map.w && ny < map.h ? ny * map.w + nx : -1; if ((publicNpcGround(map,e,tile)||e.fieldId&&map===world&&
          (wildSurfaceGround(map,e.r,nx,ny)||e.island&&Geography.lakeIslandAt(nx,ny)?.name===e.island)) &&
          (e.fieldId ? fieldVisitorSpace(map,nx,ny) : npcWanderDestination(map,nx,ny)) && npcStepClear(e,v[0],v[1]) && !(map.doorApproaches && map.doorApproaches.has(ny * map.w + nx)) && !heroOverlaps(nx,ny) && (e.roam ? nx >= e.roam[0] && ny >= e.roam[1] && nx <= e.roam[2] && ny <= e.roam[3] : e.wander === 3 || Math.hypot(nx - TOWN[e.r][0], ny - TOWN[e.r][1]) < 26)) { e.mv = v; e.dir = dirOf(v[0], v[1]); sit(map, e, nx, ny); e.tx = nx; e.ty = ny; e.t = Math.random() < .12 ? 1 + Math.random() * 4 : 0; } else { e.mv = null; e.t = .2 + Math.random() * .8; } }
        else if(e.kind==='mon'&&e.terr?.wilderness&&e.terr.mode){
          if(!locked&&!e.hunt&&!e.engaged)herdIntent(e);
        }
        else if(e.kind==='mon'&&map.dungeonFloor&&!map.tutorial&&e.huntDistrict){
          if(locked||e.hunt||e.chase>0||e.engaged||e.npcHunter||e.combat&&e.combat.phase!=='idle')continue;
          const step=DungeonMovement.idle(map,e,ACTOR_STEPS,npcStepClear);
          if(step){
            faceActor(e,...step);
            sit(map,e,e.x+step[0],e.y+step[1]);
            e.tx=e.x;e.ty=e.y;
          }
        }
        else if (e.kind === 'mon') {   // creatures roam their ground: pick a spot, walk to it, rest, go again. Prey bolts when you come close, then tires.
          const tp = e.inst.tpl, fly = FLY[tp]; if (PREY[tp] && d < 4.4 && !(e.tired > 0)) { e.goal = [e.x + Math.round((e.x - P.x) / d * 5), e.y + Math.round((e.y - P.y) / d * 5)]; e.steps = 0; e.run = 1; e.tired = 4.5; }
          if (!e.goal) { const a = Math.random() * 6.283, rr = 2 + Math.random() * e.range * (fly ? .95 : .65); e.goal = [Math.round(e.home[0] + Math.cos(a) * rr), Math.round(e.home[1] + Math.sin(a) * rr)]; e.steps = 0; e.run = 0; }
          const gx = e.goal[0] - e.x, gy = e.goal[1] - e.y, rest = () => { e.goal = null; e.run = 0; e.t = fly ? .3 + Math.random() * 1.4 : SLOW[tp] ? 1.5 + Math.random() * 3 : .7 + Math.random() * 3.2; };
          if ((!gx && !gy) || e.steps > 16) rest();
          else { const opts = towardsSteps(gx,gy); let went = false; if (e.run) for (const v of ACTOR_STEPS) if (v[0] * (P.x - e.x) + v[1] * (P.y - e.y) <= 0) opts.push(v);   // bolting prey goes round whatever is in its way
            for (const [sx, sy] of opts) { if (!sx && !sy) continue; const nx = e.x + sx, ny = e.y + sy; if (!npcStepClear(e,sx,sy) || map.keep[ny * map.w + nx] || map.doorApproaches?.has(ny * map.w + nx) || Math.hypot(nx - e.home[0], ny - e.home[1]) > e.range + (e.run && !e.terr?.starterGulls ? 5 : 0)) continue; faceActor(e,sx,sy); sit(map, e, nx, ny); e.tx = nx; e.ty = ny; e.steps++; e.t = 0; went = true; break; }
            if (!went) rest(); } }
        else {
          // The rival waits between short walks around their town post.
          const restAtPost=e.kind==='rival'&&map===world&&!e.chase&&!e.engaged&&
            !map.doorApproaches?.has(e.y*map.w+e.x)&&!map.stairApproaches?.has(e.y*map.w+e.x);
          e.t=restAtPost?15+Math.random()*30:1.2+Math.random()*3.5;
          const choices=e.npcLook || e.kind==='stock' ? ACTOR_STEPS : D4;
          const [dx,dy]=choices[Math.random()*choices.length|0], nx=e.x+dx, ny=e.y+dy;
          // A claim protects a homestead from world placement. Its animals
          // can graze in the open yard south of the door and outbuildings.
          const allowed=e.yard
            ? nx>=e.yard[0] && ny>=e.yard[1] && nx<=e.yard[2] && ny<=e.yard[3]
            : e.kind==='rival' || !map.keep[ny*map.w+nx];
          if(allowed && npcWanderDestination(map,nx,ny) && !map.doorApproaches?.has(ny*map.w+nx) && Math.hypot(nx-e.home[0],ny-e.home[1])<=e.range && npcStepClear(e,dx,dy)){
            faceActor(e,dx,dy); sit(map,e,nx,ny); e.tx=nx; e.ty=ny;
          }
        }
      }
    }
    if (map.ents.some(e => e.dying != null && e.dying <= 0)) map.ents = map.ents.filter(e => !(e.dying != null && e.dying <= 0));
    near = contextTarget();
    if(map.dungeonFloor && (map.respawnCheck=(map.respawnCheck||0)-dt)<=0){map.respawnCheck=1;dungeonRespawn(map);}
    advanceRespawns(dt);
    const pi = P.y * map.w + P.x, r = map.dungeon ? map.r : (map.reg[pi] || curReg), nb = map.dungeon ? map.r : (map.b[pi] || curB); visualNorth=map===world&&world.north&&NorthernBiomes.northern(r)?world.north.at(P.fx,P.fy,climateSample):null;
    if (nb !== curB) { if (!visualNorth&&map.pal[nb].fx !== map.pal[curB].fx) parts = []; curB = nb; need(map.pal[nb].ar || r); }
    if (r !== curReg) { curReg=r;need(r);host.entered(r); }
    if (!map.dungeon && (tcheck -= dt) <= 0) { tcheck = .5; let in_ = null; for (const t of map.terr) if (Math.abs(t.x - P.x) < 14 && Math.hypot(t.x - P.x, t.y - P.y) < (t.rad || 7) + 2) { in_ = t; break; } if (in_ !== curT) { curT = in_; if (in_ && in_.name && !banner) banner = { a: in_.name, b: host.monName({ tpl: in_.tpl }) + ' ground', t: 3.2 }; } }
    const bio = map.pal[curB], fx = bio.fx;
    const northern=visualNorth?NorthernBiomes.weather(visualNorth):null;
    ambNow += ((northern?.ambient??bio.amb) - ambNow) * Math.min(1, dt * 1.5);
    environmentWeatherStep(dt, bio, northern);
    stepAmbientWildlife(dt);
  }
  function advanceGait(actor,distance,running) {
    const before=actor.wd||0;
    const ordinarySteps=ActorRig.advance(actor,distance,running);
    if(actor!==P){
      if(!actor.mounted || actor.dead || actor.quarry || actor.tx==null || !(distance>0) || !P)return;
      const dx=actor.fx-P.fx, dy=actor.fy-P.fy, range=Math.hypot(dx,dy);
      if(!(range<12))return;
      // The field renderer phases passing mounts from total travel, even after a remount.
      const stride=MountArt.stride.gallop, cycle=actor.wd/stride;
      if(!MountView.contacts(before/stride,cycle,true))return;
      const lateral=tallyView?tallyView.a*dx+tallyView.c*dy:dx;
      emit('hoof',{
        surface:footSurface(Math.round(actor.fx),Math.round(actor.fy),false,true),
        gain:gallopWeight(cycle%1)*.86*(1-range/12)**1.6,
        pan:.85*lateral/Math.hypot(2,lateral)
      });
      return;
    }
    const riding=host.mounted?.();
    const contacts=riding?MountView.advance(actor,distance,running):ordinarySteps;
    if(!riding)delete actor.mountCycle;
    for(let n=contacts;n>0;n--)footfall(riding,running);
  }
  function gallopWeight(phase) {
    // The last strike before suspension carries the weight. Soften the gathered pair.
    const beats=MountArt.strikes.gallop;
    return phase < beats[1] ? 1 : phase < beats[2] ? .62 : phase < beats[3] ? .81 : .52;
  }
  function footfall(riding,running) {
    const room = (map.blds || []).find(o => o.enter && buildingContainsPlayer(o));
    const surface=footSurface(P.x,P.y,room,riding);
    emit(riding?'hoof':'step',riding&&running?{surface,gain:gallopWeight(P.mountCycle)}:surface);
  }
  function footSurface(x,y,room,riding) {
    const i = y * map.w + x, k = map.t[i], region = map.reg?.[i];
    let surface = 'earth';
    if (room) surface = room.room.fl === 'flag' ? 'stone' : 'wood';
    else if (map.hall || k === 6) surface = 'wood';
    else if (map.cave || map.dungeon || k === 3 || k === 7) surface = 'stone';
    else if (k === 5) surface = riding && map.surface?.[i] === 5 ? 'stone' : 'sand';
    else if (k < 2) surface = region === 7 ? 'snow' : region === 5 || region === 6 ? 'earth' : 'grass';
    return surface;
  }
  function onTile() {
    if (map.dungeonFloor) dungeonReveal(map,P.x,P.y);
    if(map===world){
      for(const [dx,dy] of [[-8,0],[8,0],[0,-8],[0,8]]){
        const x=P.x+dx,y=P.y+dy;
        if(x>=0&&x<map.w&&y>=0&&y<map.h&&map.reg[y*map.w+x]!==curReg)need(map.reg[y*map.w+x]);
      }
    }
    discoverServices();
    host.moved(P.x, P.y, map.dungeon, P.run && !P.swim && !P.waterRide);
  }

  /* ---------- drawing ---------- */
  const OBJK = [null, 'tree0', 'tree1', 'tree2', 'rock0', 'rock1', 'bush', 'flowers', null, null, 'bones'];
  function pastureHorse(e){
    return e.kind==='stock'&&(e.st||e.tpl)==='s4'||e.inst?.wilderness&&e.inst.tpl==='s4'||
      ['farmwild','estateanimal'].includes(e.kind)&&e.sprite==='s4';
  }
  function pastureFrame(e,direction,moving){
    return CharacterField.mount(null,e.breed||Mounts.regionalBreed(Farm.animals[e.species]?.region||e.r),direction,moving,false,e.wd||0);
  }
  const farmRiderFrames=new WeakMap();
  function farmMountedFrame(rider,animal,direction,moving,distance){
    if(!rider||!animal)return null;
    const sprite=monSprite(animal.sprite,true);
    const entry=IllustratedCreatureView.artFor({sprite:animal.sprite},Dungeons.species);
    const facing=FACING_D8[direction] ?? 0;
    const now=performance.now();
    const mount=entry && IllustratedCreatureView.sample(entry,facing,moving,distance,null,now);
    const neutral=entry && IllustratedCreatureView.sample(entry,facing,false,0,null,now);
    if(!sprite?.f && !mount)return null;
    const side=DIRV[direction]?.[0]<0;
    const row=sprite?.[direction]||(side&&sprite?.l)||sprite?.s||sprite?.f;
    const phase=moving && row ? Math.floor(distance*2)%row.length : 0;
    let base=mount || row[phase];
    let stable=neutral||row?.[0]||base;
    const flip=!mount && side && !sprite[direction] && !sprite.l;
    if (!mount && sprite.native) {
      const index=NativeCreatureView.frameIndex(sprite.native,moving,distance/(sprite.msc||1),null);
      base=NativeCreatureView.frame(sprite.native,direction,index,now)||base;
    }else if(!mount && sprite.gaitId && moving){
      base=CreatureMotion.frame(sprite.gaitId,direction,base,distance);
    }else if(!mount && direction.length===2 && !sprite[direction]){
      const tilt=direction[0]==='d'?.25:-.25;
      const sign=side&&sprite.l?-1:1;
      base=projectCreatureProfile(base,tilt*sign);
      stable=projectCreatureProfile(stable,tilt*sign);
    }
    const reference=actorBounds(stable);
    const groundX=stable.originX??stable.width/2,groundY=stable.originY??stable.height;
    const scale=Math.min(1.16,47*K/Math.max(1,reference.right-reference.left+1));
    let cached=farmRiderFrames.get(rider);
    if(!cached){cached=new WeakMap();farmRiderFrames.set(rider,cached);}
    if(cached.has(base))return cached.get(base);
    const c=mk(120*K,108*K),g=c.getContext('2d');
    const by=c.height-1*K;
    const bx=c.width/2;
    const originX=base.originX??base.width/2,originY=base.originY??base.height;
    g.save();
    g.translate(bx,by);if(flip)g.scale(-1,1);
    g.drawImage(base,-originX*scale,-originY*scale,base.width*scale,base.height*scale);
    g.restore();
    const height=(groundY-reference.top)*scale;
    const quadrupedBack = {a2:.57,a6:.58,a17:.54,a35:.56};
    const bodyX = (reference.left+reference.right)/2-groundX;
    const seatX = bx+(flip?-bodyX:bodyX)*scale*.4;
    const seatY = by-height*(quadrupedBack[animal.sprite]||.58);
    const position={facing,lean:0,unsaddled:true};
    const seated=CharacterPoses.rider(g,rider,position,seatX,seatY,()=>{});
    if(seated)c.anchor=[seated.top,seated.x,rider.anchor?.[2]||13*K];
    else{
      const hip=Math.round((rider.originY??rider.height)*.62);
      const top=seatY-hip;
      g.drawImage(rider,0,0,rider.width,hip,seatX-rider.width/2,top,rider.width,hip);
      c.anchor=[top+(rider.anchor?.[0]||0),seatX,13*K];
    }
    c.hr=1;c.originX=bx;c.originY=by;
    if(seated || !rider.riderAppearance)cached.set(base,c);
    return c;
  }
  function drawIllustrated(e,bx,by,depth,now,list) {
    if (e.dead || e.dying != null) return false;
    const entry = IllustratedCreatureView.artFor(e,Dungeons.species);
    if (!entry) return false;
    const moving = e.tx != null;
    const physical = e.npcLook ? npcPose(e).direction : (FACING_D8[e.dir] ?? 0);
    const facing = tallyView ? tallyFacing(physical) : physical;
    let variant = IllustratedCreatureView.variantScale(e,Dungeons.species,entry);
    if(e.wildSize){
      const height=Math.min(...Object.values(entry.bounds).map(([, ,top,bottom])=>bottom-top+1));
      const floor=height>0?CREATURE_MIN_HEIGHT*K/height/(entry.displayScale||1):variant;
      variant=Math.max(floor,variant*e.wildSize);
    }
    const distance = (e.wd || 0)*Math.hypot(1,tallyView?.c || 0)/variant;
    const ordinaryElk = IllustratedCreatureView.identity(e)==='a35' && e.species!=='deep7';
    const combat = e.chase && !ordinaryElk ? e.combat : null;
    const direction = IllustratedCreatureView.directions[facing];
    const [action,index] = IllustratedCreatureView.action(entry,moving,distance,combat);
    const cardinal = action==='walk' && !entry.walk.bearings.includes(direction) ? e.spr?.[direction] : null;
    const frame = cardinal?.[index] || IllustratedCreatureView.sample(entry,facing,moving,distance,combat,now);
    if (!frame) return false;
    const image = IllustratedCreatureView.coat(e,frame);
    const sc = cardinal ? readableCreatureScale(e.spr,e.spr.msc || 1,e) : (entry.displayScale || 1)*variant;
    const unit = image.hr ? K : 1;
    const x = bx-(image.originX ?? image.width/2)/unit*sc;
    const y = by-(image.originY ?? image.height)/unit*sc+1;
    const stable = entry.bounds[facing];
    const factor = (entry.displayScale || 1)*variant/K;
    const [lo,hi,top,bottom] = stable;
    e.rendered = {creature:true,headX:bx+(lo+hi)/2*factor,topY:by+1+top*factor,
      left:bx+lo*factor,right:bx+hi*factor,bottom:by+1+bottom*factor,
      leftX:bx+lo*factor,rightX:bx+hi*factor};
    if(entry.shadow && e.kind!=='estateanimal'){
      const shadow = NativeCreatureView.shadow(direction);
      const scale = entry.shadow*variant;
      list.push([depth-.1,shadow,bx-lw(shadow)*scale/2,by-lh(shadow)*scale/2+1,false,scale]);
    }
    list.push([depth+(bars.some(b=>b.e===e)?4000:0),image,x,y,false,sc,e.flash>0?1:0,1,0,null,null,combatEntity(e)]);
    return true;
  }

  let heroPaintImage=null;

  function placeFieldGuideCat(m,reachable) {
    const e=m.ents.find(e=>e.kind==='fieldcat');
    if(!e)return;
    const [x,y]=m.spots.dock;
    const walk=[[4,5],[5,5],[5,4],[4,4]].map(([dx,dy])=>[x+dx,y+dy]);
    for(const [u,v] of walk){
      const cell=v*m.w+u;
      if(!reachable[cell]||!chartOpen(m,u,v)||m.venueRoofs.has(cell)||m.doorApproaches.has(cell))
        throw Error('Obstructed Dock Cat walk at '+[u,v]);
      m.keep[cell]=1;
    }
    m.dockCat=e;
    Object.assign(e,{x:walk[0][0],y:walk[0][1],fx:walk[0][0],fy:walk[0][1],quayWalk:walk,pace:0,rest:5});
  }

  function stepDockCat(dt){
    const e=world.dockCat;
    if(!e||e.busy||Math.abs(e.x-P.x)>16||Math.abs(e.y-P.y)>16)return;
    if(e.tx==null){
      if((e.rest-=dt)>0||Math.hypot(P.fx-e.fx,P.fy-e.fy)<3)return;
      const [x,y]=e.quayWalk[(e.pace+1)%e.quayWalk.length];
      if(!npcStepClear(e,x-e.x,y-e.y)){e.rest=1;return;}
      faceActor(e,x-e.x,y-e.y);
      e.tx=x;e.ty=y;
    }
    const dx=e.tx-e.fx,dy=e.ty-e.fy,d=Math.hypot(dx,dy),step=Math.min(d,dt*1.2);
    advanceGait(e,step,false);
    if(d<=step){
      sit(world,e,e.tx,e.ty);
      e.fx=e.x;e.fy=e.y;e.tx=null;e.pace=(e.pace+1)%e.quayWalk.length;e.rest=4+e.pace;
    }else{e.fx+=dx*step/d;e.fy+=dy*step/d;}
  }
  const observedFieldActors=new WeakMap();
  function observeFieldActor(e,x,y,width,height) {
    if(map!==world&&!e.caveId||!host.fieldObserved||P.venueFloor||P.venueSteps)return;
    const book=e.kind==='farmplant'?'plants':'creatures';
    const owner=host.fieldOwner();
    if(observedFieldActors.get(e)===owner)return;
    const wild=wildernessObservation(e);
    const id=wild?.id||e.crop||e.species;
    const source=e.kind==='fieldcat'?'dock-cat':e.farmKey||id;
    if(e.kind==='mon'&&!wild)return;
    if(!source||!Number.isSafeInteger(wild?.generation??e.life)||x<0||x>=width||y<0||y>=height||
      !visibleTarget(e)||!clearSight(P.fx,P.fy,e.fx,e.fy))return;
    observedFieldActors.set(e,owner);
    let groupSize=1;
    if(wild&&e.terr.n>1){
      const members=map.wildernessGroups?.get(e.terr)?.members.values()||map.ents;
      for(const other of members){
        if(other===e||other.terr!==e.terr||other.dead||other.kind!=='mon'||!visibleTarget(other))continue;
        const [sx,sy]=tallyView?tallyView.project(other.fx+.5,other.fy+.5,regionalElevation(map,other.fx,other.fy)):
          [x+(other.fx-e.fx)*T,y+(other.fy-e.fy)*T];
        if(sx>=0&&sy>=0&&sx<width&&sy<height&&clearSight(P.fx,P.fy,other.fx,other.fy))groupSize++;
      }
    }
    host.fieldObserved({owner,kind:'seen',book,id,source:'farm:'+source,generation:e.life,...wild,groupSize,
      site:{space:e.caveId?'cave:'+e.caveId:'world',region:e.r,x:e.fx,y:e.fy}});
  }
  let fishingDisplayCache, fishingTargetsCache, fishingChoice = null, fishingKeyboard, fishingAugerButton, fishingIceProbe;
  function fishingAugerTarget(target) {
    if (map!==world || !world.hydrology || !P || !interactionAvailable() || !host.fishingCanAuger?.()) return null;
    if (!FishingIce.canAuger(world,P,target,Hydrology.sample,(x,y)=>sceneEntities().some(e=>
      Math.floor(e.x)===x && Math.floor(e.y)===y))) return null;
    return FishingIce.holeIndex(world,target.x,target.y);
  }

  function nearbyFishingIce() {
    if (map!==world || !P || !world.hydrology || !host.fishingCanAuger?.() ||
      Hydrology.iceAt(world,P.x,P.y)!=='stable') return null;
    const x=Math.floor(P.x), y=Math.floor(P.y);
    return [{x:x,y:y-1},{x:x+1,y:y},{x:x,y:y+1},{x:x-1,y:y}]
      .find(target=>fishingAugerTarget(target)!==null) ?? null;
  }
  let fishingGamepad = [false,false,false];

  function fishingGeometry(x,y,origin,includeDistant=false,pose) {
    if (isSwimming() || P?.boatId && skiffCoversCast(x,y,pose)) return null;
    const water=sceneFishableWater({x,y},origin,includeDistant);
    return water?.bodyId ? {...water,x,y} : null;
  }
  function fishingEncounterAt(x,y) {
    if (map!==world || !world.hydrology || typeof FishingEncounters === 'undefined') return undefined;
    return FishingEncounters.at(world,Hydrology.sample(world,x,y),Hydrology.sample,x,y);
  }
  const fishingWaterProfile=(x,y)=>BoatRoutes.waterProfile?.(world,x,y);

  function findFishingPatch(x,y,includeDistant=false) {
    if (map!==world || !P || !host.fishingEnabled?.() || !Number.isInteger(x) || !Number.isInteger(y)) return null;
    const water=fishingGeometry(x,y,undefined,includeDistant);
    return water ? host.fishingPatches?.([water],fishingWaterProfile)?.[0] || null : null;
  }
  const fishingPatchAt=(x,y)=>findFishingPatch(x,y);
  const fishingAttemptAt=(x,y)=>findFishingPatch(x,y,true);

  function localFishingTargets(now, settling=false) {
    if (map!==world || !P || !host.fishingEnabled?.() || GHOST ||
      !settling&&!interactionAvailable()&&!host.fishingVisual?.()) return [];
    const cache=fishingTargetsCache, spent=host.fishingWaterRecord?.();
    const iceRevision=world.hydrology?.iceRevision;
    if(cache?.player===P&&cache.x===P.x&&cache.y===P.y&&cache.boat===P.boatId&&cache.spent===spent&&cache.iceRevision===iceRevision&&now<cache.until){
      const time=Date.now(), pose=P.boatId&&cache.targets.length?skiffCastPose():null;
      return cache.targets.filter(water=>water.patchExpires>time&&
        !host.fishingCellSpent?.(water.patchCell.join(','),time)&&(!P.boatId||!skiffCoversCast(water.x,water.y,pose)));
    }
    const reachable=[], lanes=new Set();
    const origin=typeof sceneFishingOrigin==='function' ? sceneFishingOrigin() : undefined;
    if (origin===null) return [];
    // Fit the hull once per survey. Player input still resolves a fresh pose.
    const pose=P.boatId?skiffCastPose():null;
    for(const [dx,dy] of fishingShoreOffsets){
      const water=fishingGeometry(P.x+dx,P.y+dy,origin,false,pose);
      if (water) {
        reachable.push(water);
        lanes.add(water.y*world.w+water.x);
      }
    }
    const targets=host.fishingPatches?.(reachable,fishingWaterProfile) || [];
    targets.sort((a,b)=>Math.hypot(a.x-P.x,a.y-P.y)-Math.hypot(b.x-P.x,b.y-P.y) || a.y-b.y || a.x-b.x);
    fishingTargetsCache={player:P,x:P.x,y:P.y,boat:P.boatId,spent,iceRevision,until:now+180,targets,lanes};
    return targets;
  }

  function distantFishingTargets(now, bounds, origin) {
    const spent=host.fishingWaterRecord?.();
    if(fishingDisplayCache?.map!==map||fishingDisplayCache.player!==P||fishingDisplayCache.boat!==P.boatId){
      fishingDisplayCache={map,player:P,boat:P.boatId,blocks:new Map()};
    }
    const {blocks}=fishingDisplayCache, size=16;
    const [minX,minY,maxX,maxY]=bounds;
    const [left,top,right,bottom]=bounds.map(value=>Math.floor(Math.max(0,value)/size)*size);
    const visible=new Set(), targets=[], time=Date.now();
    const local=fishingTargetsCache;
    const lanes=local?.player===P&&local.x===P.x&&local.y===P.y&&local.boat===P.boatId?local.lanes:null;
    let scanned=false,pose;
    for(let y=top;y<=bottom;y+=size)for(let x=left;x<=right;x+=size){
      const key=y*world.w+x;
      visible.add(key);
      let block=blocks.get(key);
      // Refresh one fishing region per paint to spread patch growth in open water.
      if(!scanned&&(!block||now>=block.until)){
        const profiles=block?.profiles||new Map();
        const profile=(tx,ty)=>{
          if(tx<0||ty<0||tx>=world.w||ty>=world.h)return null;
          const tile=ty*world.w+tx;
          if(!profiles.has(tile))profiles.set(tile,fishingWaterProfile(tx,ty));
          return profiles.get(tile);
        };
        const candidates=[];
        for(let ty=y;ty<Math.min(y+size,world.h);ty++)for(let tx=x;tx<Math.min(x+size,world.w);tx++){
          if(world.t[ty*world.w+tx]!==4)continue;
          const water=profile(tx,ty);
          if(water?.patchReachable)candidates.push({...water,x:tx,y:ty});
        }
        // A painted shoal belongs to the water, even if the current shore
        // bends away from it. Exact cast lanes are resolved by the input path.
        const resolve=water=>({...water,waterHabitat:water.habitat,
          access:origin.boatId?'boat':'shore',boatId:origin.boatId,
          waterTile:[water.x,water.y],stance:[origin.x,origin.y]});
        block={profiles,until:now+1800,targets:host.fishingPatches?.(candidates,profile,resolve)||[]};
        blocks.set(key,block);
        scanned=true;
      }
      if(!block)continue;
      for(const target of block.targets){
        const {x,y,patchExpires}=target;
        if(x<minX-1||x>maxX+1||y<minY-1||y>maxY+1)continue;
        const cellKey=target.patchCell.join(',');
        if(patchExpires>time&&!(host.fishingCellSpent?.(cellKey,time)??(spent?.[cellKey]>time))&&!lanes?.has(y*world.w+x)&&
          (!P.boatId||!skiffCoversCast(x,y,pose??=skiffCastPose())))targets.push(target);
      }
    }
    for(const key of blocks.keys())if(!visible.has(key))blocks.delete(key);
    return targets;
  }

  function chooseFishingTarget(targets, advance=0) {
    const current=targets.findIndex(water=>water.x===fishingChoice?.x&&water.y===fishingChoice?.y);
    fishingChoice=targets.length ? targets[(Math.max(0,current)+advance+targets.length)%targets.length] : null;
    return fishingChoice;
  }

  function castInScene(target,inspect=false) {
    if (!target || isSwimming()) return false;
    if(!target.outOfRange){
      clearSceneControls();
      fishingTargetsCache=null;
    }
    host.boatCast(target,{inspect});
    return true;
  }

  function fishingPracticeSite(id) {
    if(map!==world||!P||!id)return null;
    const site=world.ents.find(e=>e.kind==='fish'&&e.fid===id);
    return site&&fishingGeometry(site.x,site.y)?site:null;
  }

  function fishingPracticeNear(water) {
    if(map!==world||!P||!host.fishingEnabled?.())return null;
    const x=water?.x??P.x, y=water?.y??P.y, reach=water?2:BoatRoutes.SHORE_CAST_RANGE;
    for(const site of world.sites){
      if(site.kind!=='fish'||Math.hypot(site.x-x,site.y-y)>reach)continue;
      const named=fishingPracticeSite(site.id);
      if(!named)continue;
      const profile=fishingWaterProfile(named.x,named.y);
      if(!water||profile.bodyId===water.bodyId&&profile.habitat===water.waterHabitat)return named;
    }
    return null;
  }

  function practiceFishableWater(x,y) {
    if(map!==world||!P||!host.fishingEnabled?.())return false;
    const water=fishingGeometry(x,y);
    return !!water&&host.fishingEligible(water);
  }

  function fishingInspectableAt(x,y) {
    if(map!==world||!P||!host.fishingEnabled?.())return null;
    const active=fishingPatchAt(x,y);
    if(active)return active;
    const water=fishingGeometry(x,y);
    if(!water)return null;
    const patch=host.fishingLook?.([water],fishingWaterProfile)?.[0];
    const named=fishingPracticeNear(water);
    return patch||named?{...(patch||water),inspectOnly:true}:null;
  }

  function fishingTargetAtPoint(px,py,body,inspect=false) {
    if(GHOST||body)return null;
    const [wx,wy]=tallyView?tallyView.unproject(px/zoom,py/zoom,0):tallyGroundTap(px,py);
    const x=Math.floor(wx),y=Math.floor(wy);
    return inspect ? fishingInspectableAt(x,y)||fishingAttemptAt(x,y) : fishingAttemptAt(x,y);
  }

  function initFishingControls(element) {
    fishingKeyboard=document.createElement('div');
    fishingKeyboard.className='vh fishing-keyboard';
    fishingKeyboard.tabIndex=0;
    fishingKeyboard.setAttribute('role','group');
    fishingKeyboard.setAttribute('aria-label','Fishing water. Use the arrow keys to select a spot, Enter to cast, or I for fish information.');
    fishingKeyboard.hidden=true;
    fishingKeyboard.addEventListener('keydown',event=>{
      if(event.isComposing || event.altKey || event.ctrlKey || event.metaKey || !interactionAvailable())return;
      const key=event.key.toLowerCase();
      const advance={arrowleft:-1,arrowup:-1,arrowright:1,arrowdown:1}[key];
      if(!advance && key!=='enter' && key!=='i')return;
      event.preventDefault();
      if(event.repeat && !advance)return;
      if(advance){chooseFishingTarget(localFishingTargets(performance.now()),advance);return;}
      const target=fishingChoice||chooseFishingTarget(localFishingTargets(performance.now()));
      if(key==='enter'&&target)castInScene(fishingAttemptAt(target.x,target.y));
      if(key==='i'){
        const site=target||fishingPracticeNear();
        if(site)castInScene(fishingInspectableAt(site.x,site.y),true);
      }
    });
    fishingHabitatNote=document.createElement('p');
    fishingHabitatNote.className='fishing-habitat-note';
    fishingHabitatNote.hidden=true;
    fishingAugerButton=document.createElement('button');
    fishingAugerButton.type='button';
    fishingAugerButton.className='btn fishing-auger';
    fishingAugerButton.textContent='Cut fishing hole';
    fishingAugerButton.hidden=true;
    fishingAugerButton.addEventListener('click',()=>{
      const target=nearbyFishingIce();
      if (target) host.fishingAuger?.(target);
    });
    element.append(fishingKeyboard,fishingHabitatNote,fishingAugerButton);
  }

  function fishingInput(targets) {
    const pads=FishingView.gamepads();
    const next=pads.some(pad=>pad.buttons[3]?.pressed), cast=pads.some(pad=>pad.buttons[0]?.pressed);
    const inspect=pads.some(pad=>pad.buttons[2]?.pressed);
    const available=interactionAvailable()&&(targets.length||fishingPracticeNear());
    if(fishingKeyboard.hidden!==!available)fishingKeyboard.hidden=!available;
    if (fishingAugerButton) {
      const now=performance.now();
      const x=P && Math.floor(P.x), y=P && Math.floor(P.y), revision=map?.hydrology?.iceRevision;
      if (!fishingIceProbe || fishingIceProbe.map!==map || fishingIceProbe.x!==x || fishingIceProbe.y!==y ||
          fishingIceProbe.revision!==revision || now>=fishingIceProbe.until) {
        fishingIceProbe={map,x,y,revision,until:now+200};
        fishingAugerButton.hidden=!nearbyFishingIce();
      }
    }
    if(available){
      const advancing=next&&!fishingGamepad[1], casting=cast&&!fishingGamepad[0];
      // Recheck the cell the player saw selected before choosing a new one.
      const choice=casting&&!advancing&&fishingChoice?fishingChoice:chooseFishingTarget(targets,Number(advancing));
      if(inspect&&!fishingGamepad[2]){
        const site=choice||fishingPracticeNear();
        if(site)castInScene(fishingInspectableAt(site.x,site.y),true);
      }else if(choice&&casting)castInScene(fishingAttemptAt(choice.x,choice.y));
    }
    fishingGamepad=[cast,next,inspect];
    return available&&document.activeElement===fishingKeyboard;
  }


  let fishingMealCache, fishingHabitatNote;

  function fishingMealTargets(meal,now) {
    if (!meal || !['find-freshwater','find-offshore-school'].includes(meal.id) || !host.fishingLook) return [];
    const key=[meal.id,P.x,P.y,P.boatId].join(':');
    if(fishingMealCache?.player===P&&fishingMealCache.key===key&&now<fishingMealCache.until)
      return fishingMealCache.targets;
    const fresh=meal.id==='find-freshwater', range=fresh?6:12;
    const origin=fresh?null:fishingWaterProfile(P.x,P.y);
    if(!fresh&&(!P.boatId||origin?.salinity!=='salt'))return [];
    const candidates=[];
    for(let y=P.y-range;y<=P.y+range;y++)for(let x=P.x-range;x<=P.x+range;x++){
      const distance=Math.hypot(x-P.x,y-P.y);
      if(distance<=2||distance>range)continue;
      const water=fishingWaterProfile(x,y);
      if(water&&(fresh?water.salinity==='fresh':water.openWater&&water.bodyId===origin.bodyId))
        candidates.push({...water,x,y,distance});
    }
    const active=host.fishingLook(candidates,fishingWaterProfile).sort((a,b)=>a.distance-b.distance);
    const visible=fresh?active.slice(0,8):active.filter(target=>{
      const steps=Math.ceil(target.distance)*2;
      for(let i=1;i<=steps;i++){
        const x=Math.round(P.x+(target.x-P.x)*i/steps),y=Math.round(P.y+(target.y-P.y)*i/steps);
        if(fishingWaterProfile(x,y)?.bodyId!==origin.bodyId || !BoatRoutes.passable(world,x,y))return false;
      }
      return true;
    }).slice(0,1);
    fishingMealCache={player:P,key,until:now+800,targets:visible};
    return visible;
  }

  function fishingHabitatText(meal,water,distant) {
    if(meal?.id==='read-bottom'&&water){
      return water.substrate?.replaceAll('-',' ') || '';
    }
    if(meal?.id==='find-offshore-school'&&distant.length){
      const spot=distant[0];
      const angle=Math.round(Math.atan2(spot.y-P.y,spot.x-P.x)/Math.PI*4);
      const cardinal=['east','southeast','south','southwest','west','northwest','north','northeast'][(angle+8)%8];
      return 'Offshore shoal ' + cardinal;
    }
    return '';
  }

  function fishingWaterPoint(x,y,left,top) {
    return tallyView ? tallyView.project(x,y,0) : [x*T-left,y*T-top];
  }

  const castArc=Array.from({length:65},(_,i)=>{
    const angle=Math.PI*(i/64-.5);
    return [Math.cos(angle),Math.sin(angle)];
  });

  let shoreArc;
  function fishingRangeHeading() {
    const direction=Object.keys(FACING_D8)[P.d8]||P.dir;
    const facing=DIRV[direction]||DIRV.f;
    if(P.boatId)return facing;
    if(shoreArc?.map!==map||shoreArc.x!==P.x||shoreArc.y!==P.y){
      let east=0,south=0;
      for(const [dx,dy] of fishingShoreOffsets){
        if(!BoatRoutes.castLane(world,P.x+dx,P.y+dy))continue;
        const distance=Math.hypot(dx,dy)||1;
        east+=dx/distance;
        south+=dy/distance;
      }
      shoreArc={map,x:P.x,y:P.y,heading:Math.hypot(east,south)>1?[east,south]:null};
    }
    return shoreArc.heading||facing;
  }

  let rangeStroke, rangeHeading;
  function fishingRangeLayer(g, left, top, now) {
    const [east,south]=fishingRangeHeading();
    const bearing=Math.atan2(south,east), cx=P.fx+.5, cy=P.fy+.5;
    let angle=bearing;
    const previous=rangeHeading;
    if(previous?.map===map&&previous.actor===P&&previous.boat===P.boatId&&
        Math.hypot(cx-previous.cx,cy-previous.cy)<2&&now-previous.at<250){
      const turn=bearing-previous.angle;
      const change=Math.atan2(Math.sin(turn),Math.cos(turn));
      if(Math.abs(change)>.005)angle=previous.angle+change*(1-Math.exp(-(now-previous.at)/85));
    }
    rangeHeading={map,actor:P,boat:P.boatId,cx,cy,at:now,angle};
    const dx=Math.cos(angle),dy=Math.sin(angle);
    const center=fishingWaterPoint(cx,cy,left,top);
    const key=[cx,cy,angle,tallyView?.a,tallyView?.b,tallyView?.c,tallyView?.d].join();
    if(rangeStroke?.map!==map||rangeStroke.key!==key){
      const path=new Path2D();
      const radius=BoatRoutes.SHORE_CAST_RANGE;
      let pen=false;
      for(const [u,v] of castArc){
        const x=cx+radius*(dx*u-dy*v),y=cy+radius*(dy*u+dx*v);
        const tx=Math.floor(x),ty=Math.floor(y),at=ty*world.w+tx;
        if(!BoatRoutes.castLane(world,tx,ty)||world.boatObstacles?.has(at)){
          pen=false;
          continue;
        }
        const [px,py]=fishingWaterPoint(x,y,left,top);
        if(pen)path.lineTo(px-center[0],py-center[1]);
        else path.moveTo(px-center[0],py-center[1]);
        pen=true;
      }
      rangeStroke={map,key,path};
    }
    g.save();
    g.strokeStyle="rgba(179,234,167,.68)";
    g.lineWidth=1.5/zoom;
    g.lineCap="round";
    g.translate(...center);
    g.stroke(rangeStroke.path);
    g.restore();
  }

  function fishingPatchLayers(g,targets,focused,left,top) {
    const tiles=targets.filter(({x,y,patchTiles})=>!patchTiles||patchTiles.some(([tx,ty])=>tx===x&&ty===y));
    const groups=new Map();
    for(const tile of tiles){
      const id=tile.patchId;
      if(!groups.has(id))groups.set(id,[]);
      groups.get(id).push(tile);
    }
    for(const group of groups.values()){
      const selected=focused&&group.some(t=>t.x===fishingChoice?.x&&t.y===fishingChoice?.y)?fishingChoice:null;
      FishingView.patchField(g,group,(x,y)=>fishingWaterPoint(x,y,left,top),selected);
    }
  }


  function fishingRodSource() {
    const fit=host.fishingRodArt?.();
    const source=fit?.file&&img(fit.file,false,false);
    return source?.ok ? {...fit,image:source.im} : null;
  }

  let fishingStillFocus=null, fishingRestAim=null;
  function fishingStill(canvas) {
    if(!canvas||map!==world)return;
    fishingStillFocus=null;
    draw();
    if(!fishingStillFocus)return;
    const [x,y]=fishingStillFocus;
    const width=Math.min(152,vw),height=Math.min(72,vh);
    canvas.width=width*K;canvas.height=height*K;
    const sx=Math.round(clamp(x-width/2,0,vw-width)*K);
    const sy=Math.round(clamp(y-height/2,0,vh-height)*K);
    canvas.getContext('2d').drawImage(cv,sx,sy,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
    canvas.hidden=false;
  }

  function fishingRodLayer(list,visual,hero,left,top,actor=P) {
    const water=visual.target, rod=fishingRodSource();
    const target=water?fishingWaterPoint(water.x+.5,water.y+.5,left,top):null;
    const from=fishingWaterPoint(actor.fx+.5,actor.fy+.5,left,top);
    if(visual.phase==='hooked')fishingStillFocus=[(target[0]+from[0])/2,(target[1]+from[1])/2-10];
    const [,image,ix,iy,flip,size]=hero || [];
    const scale=size || 1, x=ix-left, y=iy-top;
    const carry=visual.phase==="rodCarry" ? image?.fishingCarry : null;
    const palm=carry?.p || image?.fishingPalms?.rightPalm || (!image?.fishingAuthored&&image?.fishingPalms?.leftPalm);
    const axis=image?.fishingRodAxis||FishingView.rodAxis(visual,[1,2,3,4].includes(visual.facing)?-1:1);
    const socket=p=>p && [
      x+(flip?image.width-p[0]:p[0])*scale/K,
      y+p[1]*scale/K
    ];
    const grip=socket(palm);
    if(rod&&image?.weaponPose&&image.fishingPalms?.leftPalm)
      rod.support=socket(image.fishingPalms.leftPalm);
    const depth=hero?.[0] ?? P.fy*T+15;
    const lineExit=water&&actor===P?skiffLineExit(water):null;
    // A rear-facing shaft disappears behind the player's paint at a crossing.
    // Restore just the fingers at each grip over the handle.
    const rear=carry?.visible===false||[3,4,5].includes(visual.facing);
    const layer=[depth+(rear?-.004:.004),null,g=>{
      FishingView.draw(g,visual,grip,target,grip&&carry?.visible!==false?()=>{
        g.save();
        const radius=1.25*scale;
        g.beginPath();g.arc(...grip,radius,0,Math.PI*2);
        if(rod?.support){
          g.moveTo(rod.support[0]+radius,rod.support[1]);
          g.arc(...rod.support,radius,0,Math.PI*2);
        }
        g.clip();
        g.translate(flip?x+lw(image)*scale:x,y);
        if(flip)g.scale(-1,1);
        g.drawImage(image,0,0,lw(image)*scale,lh(image)*scale);
        g.restore();
      }:null,rod,axis&&[flip?-axis[0]:axis[0],axis[1]],lineExit,false,from);
    }];
    layer.boat=true;
    list.push(layer);
    if(lineExit!=null)boatPaintLayer(list,depth+.012,
      g=>FishingView.draw(g,visual,grip,target,null,rod,axis&&[flip?-axis[0]:axis[0],axis[1]],lineExit,true,from));
  }

  // Some buildings span several screens. Reject unrelated images before
  // applying their alpha to the overlay, including flipped and skewed cuts.
  const actorRects=[];
  function coversActor(t,args,rects){
    const i=args.length===9?5:1;
    const w=args[i+2]??args[0].width,h=args[i+3]??args[0].height;
    const x=args[i]+w/2,y=args[i+1]+h/2;
    const u=t.a*x+t.c*y+t.e,v=t.b*x+t.d*y+t.f;
    const dx=(Math.abs(t.a*w)+Math.abs(t.c*h))/2+1;
    const dy=(Math.abs(t.b*w)+Math.abs(t.d*h))/2+1;
    return rects.some(r=>r.left<u+dx&&r.right>u-dx&&r.top<v+dy&&r.bottom>v-dy);
  }
  // Keep terrain at its normal resolution. Once a person is visible,
  // later scenery also cuts its shape out of the people already drawn.
  // Mirror the drawing operations, including the striped roof's patterned
  // fill and wall clips, without copying a full canvas for every actor.
  function depthPainter(world,overlay,rects=actorRects){
    const mirrored=new Set(['save','restore','translate','scale','rotate','transform',
      'beginPath','closePath','moveTo','lineTo','rect','roundRect','arc','arcTo','ellipse',
      'bezierCurveTo','quadraticCurveTo','clip','fill','stroke','fillRect','strokeRect',
      'drawImage','fillText','strokeText','setLineDash']);
    const methods=Object.create(null);
    const changesMatrix=new Set(['translate','scale','rotate','transform','restore']);
    let matrix,shiftX=0,shiftY=0;
    methods.beginFrame=screen=>{
      matrix=null;
      shiftX=screen?.overlayX??0;
      shiftY=screen?.overlayY??0;
    };
    return new Proxy(world,{
      get(g,key){
        if(methods[key])return methods[key];
        const fn=g[key];
        if(typeof fn!=='function')return fn;
        // Absolute transforms (including rock clips) address world backing pixels.
        // Re-read the ratio on every reset because the painter survives resizes.
        if(key==='setTransform'||key==='resetTransform')return methods[key]=function(...args){
          fn.apply(g,args);
          matrix=g.getTransform();
          const t=matrix,ratio=zoom*dpr/K;
          overlay.setTransform(t.a*ratio,t.b*ratio,t.c*ratio,t.d*ratio,t.e*ratio+shiftX,t.f*ratio+shiftY);
        };
        const invalidate=changesMatrix.has(key);
        return methods[key]=mirrored.has(key)?function(...args){
          fn.apply(g,args);
          if(invalidate)matrix=null;
          if(key==='drawImage'){
            if(!coversActor(matrix??=g.getTransform(),args,rects))return;
            if(TallyportArchitecture.isReveal(args[0])){
              // Blend the faded wall or canopy into the person. Erasing alone
              // would let the ground behind a translucent wall show through.
              overlay.globalCompositeOperation='source-atop';
              overlay.drawImage(...args);
              overlay.globalCompositeOperation='destination-out';
              return;
            }
          }
          overlay[key](...args);
        }:fn.bind(g);
      },
      set(g,key,value){
        g[key]=value;
        if(key!=='globalCompositeOperation')overlay[key]=value;
        return true;
      }
    });
  }
  let depth;
  function beginPeople(){
    ox.clearRect(0,0,ov.width,ov.height);
    const z=zoom*dpr;
    let front=null;
    actorRects.length=0;
    function draw(image,x,y,w,h,flip,alpha,flash,water,clip,hidden){
      const dx=4*w/image.width,dy=4*h/image.height;
      if(x+w+dx<0||y+h+dy<0||x-dx>vw||y-dy>vh)return front||cx;
      actorRects.push({left:(x-dx)*K,right:(x+w+dx)*K,top:(y-dy)*K,bottom:(y+h+dy)*K});
      if(!front){
        depth??=depthPainter(cx,ox);
        const screen=tallyView?.screen;
        depth.beginFrame(screen);
        front=depth;
        ox.save();
        ox.setTransform(z,0,0,z,screen?.overlayX??0,screen?.overlayY??0);
        ox.imageSmoothingEnabled=false;
        ox.globalCompositeOperation='destination-out';
      }
      ox.save();
      ox.globalCompositeOperation='source-over';
      if(clip)ox.clip(clip,'evenodd');
      if(water!=null){
        ox.beginPath();ox.rect(x-4,y-4,w+8,water-y+4);ox.clip();
      }
      ox.globalAlpha=alpha??1;
      ox.imageSmoothingEnabled=true;
      ox.imageSmoothingQuality='high';
      ox.translate(flip?x+w:x,y);
      if(flip)ox.scale(-1,1);
      ox.drawImage(actorEdge(image),-dx,-dy,w+2*dx,h+2*dy);
      if(hidden)ox.filter='grayscale(1) brightness(1.25)';
      ox.drawImage(image.detail,0,0,w,h);
      if(flash){
        ox.globalCompositeOperation='lighter';
        ox.drawImage(image.detail,0,0,w,h);
      }
      ox.restore();
      return front;
    }
    function finish(){
      if(front)ox.restore();
    }
    return {draw,finish};
  }

  // Static geometry is fixed after generation, except for home placement.
  // Keep one padded window of references in paint order. Exact per-frame
  // visibility, room transitions, moving ships and warmup checks stay below.
  function nearbyScenery(m,left,top,right,bottom) {
    const old=m.fieldScenery;
    if(old&&old.source===m.props&&old.buildings===m.blds&&
       old.propCount===m.props.length&&old.buildingCount===m.blds.length&&
       left>=old.left&&right<=old.right&&top>=old.top&&bottom<=old.bottom)return old;
    const pad=12;
    left-=pad;right+=pad;top-=pad;bottom+=pad;
    const props=[],blds=[];
    for(const o of m.props){
      if(o.x>=left&&o.x<=right&&o.y>=top&&o.y<=bottom||
         o.berth||o.kind==='pi_hull'||HARBOUR_VESSELS[o.kind]||o.kind==='lamp')props.push(o);
    }
    // The regular layer reaches ten rows below the camera, seven more than
    // the minimum prop bounds. Walk-in home fades also run offscreen.
    for(const o of m.blds){
      if(o.home||o.walkInEstate||o.x+o.w>=left&&o.x<=right&&o.y+o.h>=top&&o.y<=bottom+7)blds.push(o);
    }
    return m.fieldScenery={left,top,right,bottom,props,blds,source:m.props,buildings:m.blds,
      propCount:m.props.length,buildingCount:m.blds.length};
  }

  // Keep the callback that captures a prop out of the full scenery scan.
  function measuredVenueProp(o){
    return map.blds.some(b=>b.measured&&b.plan.id===o.venueId);
  }

  // Make fresh ordered selections each draw. Map entities can move, vanish,
  // or switch floors between simulation ticks. Neither list owns gameplay.
  function fieldActors(entities,bounds,mini,pursuing){
    const [x0,y0,x1,y1]=bounds,local=[],markers=[];
    // The badge has different pursuit rules. Only skip its search when
    // this pass covers the roster and nobody has even a possible flag.
    let pursuit=null,checkBadge=!pursuing;
    for(const e of entities){
      if(pursuing&&!pursuit&&(e.chase>0||e.engaged||e.combat?.phase==='chase')){
        checkBadge=true;
        if(pursuing(e))pursuit=e;
      }
      if(mini && e.x>=mini.sx0 && e.y>=mini.sy0 &&
          e.x<mini.sx0+mini.mw && e.y<mini.sy0+mini.mh)markers.push(e);
      if(e.fx<x0-6||e.fx>x1+6||e.fy<y0-6||e.fy>y1+6){
        // Retained poses drive charge effects even when outside the camera.
        if(!e.combat?.windup&&!e.mapWallChart&&!e.atlasDesk)continue;
      }
      local.push(e);
    }
    return {local,markers,pursuit,checkBadge};
  }
  function minimapBounds(){
    const MS=44;
    const [a,b,c,d]=chartAxes(),det=a*d-b*c;
    const mw=Math.min(Math.ceil(MS*(Math.abs(d)+Math.abs(c))/det),map.w);
    const mh=Math.min(Math.ceil(MS*(Math.abs(b)+a)/det),map.h);
    const sx0=clamp(P.x-Math.floor(mw/2),0,map.w-mw),sy0=clamp(P.y-Math.floor(mh/2),0,map.h-mh);
    return {MS,a,b,c,d,mw,mh,sx0,sy0};
  }
  let spareChargeActors = [];
  function labStats(){
    if(!fieldLab)return null;
    let terrainBytes=0;
    if(world)for(const tile of world.chunks.values())terrainBytes+=tile.width*tile.height*4;
    const buildings=WORLD_BUILDING_CACHE.stats(), town=TallyportArchitecture.stats(true), region=regionalCacheStats();
    return {
      ...fieldLab, terrainChunks:world?.chunks.size||0, terrainBytes,
      buildingBytes:buildings.bytes+town.bytes+region.bytes+region.surfaces,
      buildingBudget:buildings.budgetBytes+town.budgetBytes+region.budgetBytes+region.surfaceBudget,
      buildingBuilds:buildings.builds+town.builds+region.builds+region.surfaceBuilds,
      stadiumBytes:paintPilgrimageStadium.retainedBytes()
    };
  }

  function labBuildingFootprints(g,ox,oy,x0,y0,x1,y1,dt){
    // Keep the same parcels, occupancy and room transitions. The ground
    // transform already projects the footprints with the current camera.
    g.save();
    for(const b of map.blds){
      if(b.x+b.w<x0-3||b.x>x1+3||b.y+b.h<y0-3||b.y>y1+8)continue;
      if(!b.home?.blueprint||b.walkInEstate)roomFade(b,dt);
      g.fillStyle=b.inside?'#b8a681':'#826c59';
      g.fillRect(b.x*T-ox,b.y*T-oy,b.w*T,b.h*T);
      fieldLab.buildingFootprints++;
    }
    g.restore();
  }

  function draw() {
    heroPaintImage=null;
    const paintedHero = P && host.app?.();
    if (P && host.app) {
      const key = artVer + JSON.stringify(paintedHero);
      if (P.sv !== key) {
        P.sv=key;
        P.gaitProfile=paintedProfile(paintedHero);
        P.spr=heroArt();
      }
    }
    beginRockRelief();
    WORLD_BUILDING_CACHE.beginFrame();
    const chargeActors = spareChargeActors || [];
    spareChargeActors = null;
    try {
    const cast=map===world?host.fishingVisual?.():null;
    const castFocus=cast&&(cast.phase!=='done'||cast.time<740);
    const rodHeld=!castFocus&&host.fishingRodEquipped?.()&&!P.falling&&!(P.atk>0)&&!host.mounted?.();
    const rodReady=rodHeld&&!P.moving&&!P.path.length;
    const fishingVisual=castFocus?cast:rodHeld?{phase:rodReady?'rodReady':'rodCarry'}:null;
    wrap.classList.toggle('fishing-in-motion',!!cast&&cast.phase!=='done');
    let g = cx;
    const visibleW=Math.max(60,vw-(viewportInsets.left+viewportInsets.right)/zoom), vv = Math.max(60, vh - (viewportInsets.top+Math.max(inset,viewportInsets.bottom)) / zoom), now = performance.now();
    const baseX=viewportInsets.left+visibleW*zoom/2,baseY=viewportInsets.top+vv*zoom/2;
    cameraCenter=[baseX,baseY];
    if(!pinch&&now>wheelZoomUntil){
      const keep=Math.exp(-Math.min(250,now-cameraDrawTime)/110);
      cameraShift=cameraShift.map(n=>Math.abs(n)<.1?0:n*keep);
    }
    const environmentDelta = Math.min(.1, (now - (cameraDrawTime || now)) / 1000);
    environmentFrame(environmentDelta);
    cameraDrawTime=now;
    const frame = lessonFrame?.building === currentDojo() ? lessonFrame : null;
    const centerX=(frame?baseX:baseX+cameraShift[0])/zoom;
    const centerY=(frame?baseY+vv*zoom*.10:baseY+cameraShift[1])/zoom;
    const target=!castFocus&&viewportFocus&&viewportFocus.hp!==0?viewportFocus:null;
    const watchCamera=pilgrimageWatchCamera();
    const focusX=watchCamera ? watchCamera[0] : frame ? frame.x : target&&!pilgrimageBout&&Math.abs((target.fx??target.x)-P.fx)*T<visibleW-32?(P.fx+(target.fx??target.x))/2:P.fx;
    const focusY=watchCamera ? watchCamera[1] : frame ? frame.y : target&&!pilgrimageBout&&Math.abs((target.fy??target.y)-P.fy)*T<vv-32?(P.fy+(target.fy??target.y))/2:P.fy;
    setFieldCamera(focusX,focusY,centerX,centerY,visibleW,vv);
    FieldProjection.present(cv,tallyView?.screen,zoom);
    const ox0 = cam.x, oy0 = cam.y; g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = map.dungeonFloor ? map.layout.theme.wall : (map.dungeon || map.cave) ? '#15151b' : '#20303a'; g.fillRect(0, 0, vw, vh);
    if(map.dungeonFloor){g.fillStyle='#070c1266';g.fillRect(0,0,vw,vh);}
    const [x0,y0,x1,y1]=tallyView?.bounds||[Math.max(0,ox0/T|0),Math.max(0,oy0/T|0),Math.min(map.w-1,(ox0+vw)/T|0),Math.min(map.h-1,(oy0+vh)/T|0)];
    if(tallyView){g.save();tallyGroundTransform(g,ox0,oy0);}
    const surface=map===world?surfaceWindow(tallyView,vw,vh):null;
    // A pending overworld entry can stay fully faded for several frames.
    // Spend that time preparing one chunk at a time while art finishes loading.
    let budget = map !== world && fade >= 1 ? 99 : 1, missingGroundPaints;
    if (map.ship) { g.restore(); shipBackdrop(g, now); g.save(); tallyGroundTransform(g,ox0,oy0); budget = -1e9; }
    else if (map.paint) { if (!IMG[map.paint]) img(map.paint); if (have(map.paint)) g.drawImage(IMG[map.paint].im, -ox0, -oy0, map.w * T, map.h * T); else { g.fillStyle = '#6b4a2e'; g.fillRect(-ox0, -oy0, map.w * T, map.h * T); } budget = -1e9; }
    const simpleTerrain=surface&&fieldLab?.simpleTerrain;
    const terrain=surface&&!simpleTerrain&&prepareTerrain(surface,x0,y0,x1,y1,terrainLimit(0));
    const limit=terrain&&terrainLimit(terrain.count);
    if(simpleTerrain)budget=0;
    if(terrain?.next?.on){
      const {x,y}=terrain.next;
      cacheChunk(map,x,y,surface,limit);
      budget--;
    }
    if (!map.paint && !map.ship) for (let cY = y0 / CS | 0; cY <= (y1 / CS | 0); cY++) for (let cX = x0 / CS | 0; cX <= (x1 / CS | 0); cX++) {
      if(surface&&!surface.intersects(cX*CS,cY*CS,CS))continue;
      const key = cY * 1000 + cX;
      let ch = !simpleTerrain&&map.chunks.get(key);
      if (ch && (map === world || map.layout?.diagonal)) { map.chunks.delete(key); map.chunks.set(key,ch); }
      if (!ch) {
        if (budget-- <= 0) {
          if (map === world) {
            canvasTotals.terrainFallbacks++;
            paintMissingWorldGround(map, g, cX, cY, ox0, oy0, missingGroundPaints ||= {});
          }
          else {
            g.fillStyle = colOf(map.pal[map.b[Math.min(map.h - 1, cY * CS + 4) * map.w + Math.min(map.w - 1, cX * CS + 4)]], 0);
            g.fillRect(cX * CS * T - ox0, cY * CS * T - oy0, CS * T, CS * T);
          }
          continue;
        }
        if (map.layout?.diagonal) trim(DIAGONAL_GROUND_CHUNKS - 1);
        ch=cacheChunk(map,cX,cY,surface,limit);
      } else if (!ch.tx && !map.dungeon && budget > 0 && (ch.gv !== gVer || performance.now() >= ch.retryAt)) {
        budget--;
        ch=cacheChunk(map,cX,cY,surface,limit);
      }
      if(!ch){
        canvasTotals.terrainFallbacks++;
        paintMissingWorldGround(map,g,cX,cY,ox0,oy0,missingGroundPaints||={});
        continue;
      }
      if(ch.projected)ProjectedTerrain.draw(g,ch,tallyView,cX*CS,cY*CS,K);
      else g.drawImage(ch, cX * CS * T - ox0, cY * CS * T - oy0, ch.width / K, ch.height / K);
    }
    if(budget>0&&terrain?.next&&terrain.count<limit){
      const {x,y}=terrain.next;
      cacheChunk(map,x,y,surface,limit);
    }
    if (!surface && budget > 0 && !map.dungeon && P.path.length) { const v = DIRV[P.dir], cX = ((v[0] > 0 ? x1 : x0) / CS | 0) + v[0], cY = ((v[1] > 0 ? y1 : y0) / CS | 0) + v[1]; for (let k = -1; k <= 1 && budget > 0; k++) { const X = cX + (v[0] ? 0 : k), Y = cY + (v[1] ? 0 : k), key = Y * 1000 + X; if (X >= 0 && Y >= 0 && X * CS < map.w && Y * CS < map.h && !map.chunks.has(key)) { map.chunks.set(key, paintChunk(map, X, Y)); budget--; } } }
    if (map === world&&!simpleTerrain) trim(limit);
    if(map===world)RiverSurface.paint(g,map,x0,y0,x1,y1,ox0,oy0,tacticalClock,T,hash,
      typeof SeasonalEnvironment==='undefined'?null:SeasonalEnvironment.settings(),
      typeof environmentLight==='undefined'?0:environmentLight.night,surface);
    const ph = now / 520 | 0, vl = [];
    if(!map.ship)for(let y=y0;y<=y1;y++){
      const start=surface?Math.max(x0,surface.first(y)):x0;
      const end=surface?Math.min(x1,surface.last(y)):x1;
      for(let x=start;x<=end;x++){
        const i=y*map.w+x,water=WaterDepth.surfaceWater(map,i);
        if(map===world&&paintEnvironmentGround(g,map,x,y,i,ox0,oy0,water))continue;
        if(!water||map.layout?.diagonal&&map.dt[i]===2)continue;
        const b=map.pal[map.b[i]],lava=b.liquid==='lava';
        if(map===world&&!lava)continue;
        const under=map.regionalWaterUnder?.has(i);
        if(lava&&x%3===2&&y%3===2)vl.push({x:x+.5,y:y+.5,r:34,c:2});

        const calm=map.b[i]===12;
        const pale=calm?'rgba(196,223,209,.14)':b.fx==='snow'?'rgba(255,255,255,.5)':under?'rgba(190,220,225,.21)':'rgba(190,220,225,.34)';
        for(let k=0;k<(calm?1:3);k++){
          const hx=hash(x*3+k,y,ph)*13|0,hy=hash(x,y*3+k,ph+7)*15|0;
          g.fillStyle=lava?(k?'#f0a03a':'#ffe08a'):pale;
          g.fillRect(x*T+hx-ox0,y*T+hy-oy0,lava?2:3,1);
        }
      }
    }
    if(map.layout?.diagonal)diagonalRipples(g,map,x0,y0,x1,y1,ox0,oy0,now);
    const diagonalHouseholds=!!tallyView&&map===world;
    const cullWorldProps=diagonalHouseholds&&!map.layout?.diagonal;
    // Enclose both the regional draw bounds and the wider sprite loading bounds.
    const propLeft=Math.min(x0-3,(ox0-1100)/T-1), propRight=Math.max(x1+3,(ox0+vw+1100)/T+1);
    const propTop=Math.min(y0-3,(oy0-1100)/T-1), propBottom=Math.max(y1+3,(oy0+vh+1100)/T+1);
    const scenery=cullWorldProps?nearbyScenery(map,propLeft,propTop,propRight,propBottom):map;
    const householdCrossing=diagonalHouseholds&&scenery.blds.some(b=>{
      if(!b.walkInEstate||Math.abs(b.y+b.h-P.fy)>2)return false;
      return Math.abs(b.x+estateDoorOffset(b.home)-P.fx)<1.2;
    });
    const rdt = Math.min(.1, (now - (roomT || now)) / 1000); roomT = now;
    environmentRoom = false;
    landscapeGround(g,ox0,oy0,x0,y0,x1,y1);
    if(map===world)paintEnvironmentFootprints(g,ox0,oy0);
    const surfaceEntrances=[...(map.surfaceEntrances?.values()||[])].filter(e=>
      e.x>=x0-6&&e.x<=x1+6&&e.y>=y0-2&&e.y<=y1+6);
    if(tallyView)g.restore();
    for(const e of surfaceEntrances)drawSurfaceEntranceGround(g,e);
    if(tallyView){g.save();tallyGroundTransform(g,ox0,oy0);}
    const simpleBuildings=map===world&&fieldLab?.simpleBuildings;
    if(simpleBuildings)labBuildingFootprints(g,ox0,oy0,x0,y0,x1,y1,rdt);
    else {
      if(diagonalHouseholds)drawEstateGround(g,map,ox0,oy0,x0,y0,x1,y1);
      if(diagonalHouseholds&&map.teachingNursery)paintTallyportNursery(g,ox0,oy0,x0,y0,x1,y1);
      for (const o of scenery.blds) if(diagonalHouseholds&&o.home?.blueprint){if(o.walkInEstate)roomFade(o,rdt);continue;} else if(tallyView&&(o.measured||map===world)){if(o.x+o.w>=x0-3&&o.x<=x1+3&&o.y+o.h>=y0-3&&o.y<=y1+8)roomFade(o,rdt);} else if (o.modular) { if(o.x+o.w>=x0-3&&o.x<=x1+3&&o.y+o.h>=y0-3&&o.y<=y1+5)worldBuildingFloor(o,g,ox0,oy0,rdt); } else if (o.enter) { roomFade(o, rdt); if (o.fa < 1) { const ra = roomArt(o); if (ra) g.drawImage(ra.fl, layerPixel(o.x*T-ox0), layerPixel(o.y*T-oy0), o.w * T, o.h * T); } }
    }
    if(map.estateCourt)drawEstateCourt(g,map,ox0,oy0);
    livingDraw(g,ox0,oy0,now);
    if(tallyView)g.restore();
    if(!simpleBuildings)drawPilgrimageGrounds(g,x0,y0,x1,y1);
    const fishingTargets=localFishingTargets(now).filter(target=>!cast?.patch||String(cast.patch.cell)!==String(target.patchCell)), fishingFocused=fishingInput(fishingTargets);
    const rangeOrigin=map===world&&host.fishingEnabled?.()&&!GHOST&&sceneFishingOrigin();
    drawFieldPlots(g);
    let bankTip='';
    if(rangeOrigin){
      const distant=distantFishingTargets(now,[x0,y0,x1,y1],rangeOrigin);
      if(!fishingTargets.length&&!P.boatId&&!P.moving){
        const at=world.fishingBanks?.get(curReg);
        if(at&&Math.abs(at[0]-P.x)+Math.abs(at[1]-P.y)<=2)
          bankTip=distant.length?'Follow the bank toward green water.':'No bites here yet. Try the next bend.';
      }
      fishingRangeLayer(g,ox0,oy0,now);
      fishingPatchLayers(g,[...fishingTargets,...distant.filter(target=>!cast?.patch||
        String(cast.patch.cell)!==String(target.patchCell))],fishingFocused,ox0,oy0);
    }
    const fishingMeal=rangeOrigin&&host.fishingMeal?.();
    const distantFishing=fishingMealTargets(fishingMeal,now);
    if(fishingMeal?.id==='find-freshwater'&&distantFishing.length)fishingPatchLayers(g,distantFishing,false,ox0,oy0);
    const habitatNote=fishingHabitatText(fishingMeal,fishingChoice,distantFishing)||bankTip;
    if(habitatNote!==fishingHabitatNote.textContent)fishingHabitatNote.textContent=habitatNote;
    const hideHabitat=!habitatNote||!!cast;
    if(fishingHabitatNote.hidden!==hideHabitat)fishingHabitatNote.hidden=hideHabitat;
    const list = [], measuredVisible=[], regionalVisible=[], woodedParcels=[];
    if(map.layout?.diagonal)diagonalWallLayers(list,map,x0,y0,x1,y1);
    const vFloor=revealedVenue(), lift=venueLift();
    const plantActors=map===world&&!tallyView?landscapeActors():[];
    for (let y = y0; y <= Math.min(map.h - 1, y1 + 8); y++) for (let x = Math.max(0, x0 - 7); x <= Math.min(map.w - 1, x1 + 7); x++) {
      const i=y*map.w+x,o=map.o[i];if(!o||map.estates?.building.has(i))continue;
      if(map===world&&o<4){
        if(map.landscape?.buildingCells.has(i))continue;
        const plant=map.landscape&&map.landscape.trees.get(i),foot=y*T+15;
        if(plant){const item=landscapeEntry(plant,foot,plantActors,now);if(item){list.push(item);continue;}}
      }
      const pb=map.pal[map.b[i]],r=(pb&&pb.ar)||map.reg[i]||curReg,s=spr(OBJK[o],r);if(!s)continue;
      if(map===world&&(o===6||o===7)){
        const plant=(o===6?Landscape.shrub:Landscape.flower)(x,y,map.reg[i]||r,map.ecology.at(x,y));
        const item=plant&&landscapeEntry(plant,y*T+15,plantActors,now);
        if(item)list.push(item);
        if(item||o===7)continue;
      }
      const scenery=[y*T+(o===7||o===10?2:15),s.c,x*T+8-s.ax,y*T+15-s.ay];
      list.push(map===world&&(o<4||o===6)?landscapeRoot(scenery,x,y,y*T+15):scenery);
      if(o<4&&map.pal[r].tree==='shroom'&&(x+y)%2===0)vl.push({x:x+.5,y:y-.5,r:22,c:3});
    }
    landscapeLayers(list,now,x0,y0,x1,y1,plantActors);
    kellArchiveLayers(list,vl,x0,y0,x1,y1,ox0,oy0);
    for(let i=0,props=scenery.props;i<props.length;i++){
      const o=props[i];
      if(tallyView&&o.joinedRidge)continue;
      // Preserve long harbour art, berth setup and upper-floor lamp handling.
      if(cullWorldProps&&(o.x<propLeft||o.x>propRight||o.y<propTop||o.y>propBottom)&&
        !o.berth&&o.kind!=='pi_hull'&&!HARBOUR_VESSELS[o.kind]&&!(o.kind==='lamp'&&vFloor?.floor>0))continue;
      if(map.layout?.diagonal&&o.kind.startsWith("diagonal_")){diagonalPropLayer(list,map,o,x0,y0,x1,y1);continue;} if (map.estates?.building.has(o.y*map.w+o.x))continue;
      if(o.kind==='lamp'&&vFloor?.floor>0){
        const b=vFloor.building,x=o.x-b.x,y=o.y-b.y;
        const upper=venueRoom(vFloor).blds[0];
        if(x>=0&&x<upper.w&&y>=0&&y<upper.h&&upper.plan.tiles[y*upper.w+x]===Buildings.FLOOR)continue;
      }
      if(diagonalHouseholds&&!o.berth&&HARBOUR_VESSELS[o.kind])o.berth=harbourVesselSite(o,map);
      if(tallyView&&o.berth){tallyHarbourVessel(list,o);continue;}
      if(tallyView&&map===world&&o.kind==='pi_hull'){tallyWreck(list,o);continue;}
      if(diagonalHouseholds&&(o.townRoomOwned||regionalStreetProp(list,o,x0,y0,x1,y1)))continue;
      if(tallyView&&map===world&&(o.r===1||o.r===8)&&o.kind.startsWith('dock_')&&o.x>=x0-2&&o.x<=x1+2&&o.y>=y0-2&&o.y<=y1+2&&harbourCargo(list,o))continue;
      if(tallyView&&o.measuredBox){
        if(o.x>=x0-3&&o.x<=x1+3&&o.y>=y0-3&&o.y<=y1+3)tallyStreetLayer(list,o.kind==='f1_bench'?'bench':o.kind,o.measuredBox);
        continue;
      } if (vFloor && o.venueId === vFloor.id) continue;
      if(tallyView&&o.venueId&&measuredVenueProp(o))continue;
      if (Math.abs(o.x * T - ox0 - vw / 2) > vw / 2 + 1100 || Math.abs(o.y * T - oy0 - vh / 2) > vh / 2 + 1100) continue;
      if(map===world&&(o.kind==='bush'||o.kind==='flowers')){
        const plant=(o.kind==='bush'?Landscape.shrub:Landscape.flower)(o.x,o.y,o.r,map.ecology.at(o.x,o.y));
        const item=plant&&landscapeEntry(plant,o.y*T+15,plantActors,now);
        if(item)list.push(item);
        if(item||o.kind==='flowers')continue;
      }
      if(map===world&&/^tree[0-2]$/.test(o.kind)){if(map.landscape?.buildingCells.has(o.y*map.w+o.x)||map.estates?.treeClearance.has(o.y*map.w+o.x))continue;const plant=Landscape.tree(o.x,o.y,o.r),item=landscapeEntry(plant,o.y*T+15,plantActors,now);if(item){list.push(item);continue;}} const s = spr(o.kind, o.r); if (!s || !s.c) continue; const sc = o.sc || 1, px = o.x * T + 8 - s.ax * sc, h = o.raisedHeight == null ? lh(s.c) * sc : o.raisedHeight * T, py = o.y * T + (o.hang ? 14 : 15) - (o.raisedHeight == null ? s.ay * sc : h - sc); const margin=o.rockBase==null?12:Math.max(12,Math.ceil((h*1.5+lw(s.c)*sc/2)/T)+1); if (tallyView ? o.x<x0-12||o.x>x1+margin||o.y<y0-12||o.y>y1+margin : px + lw(s.c) * sc < ox0 || px > ox0 + vw || py + h < oy0 || py > oy0 + vh) continue; const actorX=P.fx*T+8,actorY=P.fy*T+10;
      if(o.kind==='sc_oasis'){
        if(tallyView){const [sx,sy]=tallyView.project(o.x+.5,o.y+.5);g.drawImage(s.c,sx-s.ax*sc,sy-s.ay*sc,lw(s.c)*sc,h);}
        else g.drawImage(s.c,px-ox0,py-oy0,lw(s.c)*sc,h);
        continue;
      }
      const fades=o.fade&&actorX>=px&&actorX<=px+lw(s.c)*sc&&actorY>=py&&actorY<o.y*T+10;
      const layer=[o.y*T+15,s.c,px,py,false,o.sc||0,0,fades ? .34 : 1];
      if(tallyView&&map===world&&o.r===1&&o.waterfrontFixture){
        if(o.kind==='dock_7'){
          const [,x,y,w,h]=TallyportPlan.roads.find(([name])=>name==='Middle pier');
          // Move the painted ladder to a usable water edge below its staging tile.
          tallyWaterfrontFixture(list,o.kind,x+w-7,y+h-.72);
        }else tallyWaterfrontFixture(list,o.kind,o.x,o.y);
        continue;
      }
      if(map===world&&/^tree[0-2]$/.test(o.kind))landscapeRoot(layer,o.x,o.y,o.y*T+15);
      if(tallyView){
        const ship=o.kind.startsWith('ship_');
        // Each berth anchor is the last water cell before the deck. The ferry
        // painting's lowest edge is its gangplank, which rests on the first plank.
        const contact=ship?(o.kind==='ship_ferry'?1.12:.94):.5;
        layer.tallyAnchor=[o.x+.5,o.y+contact+(o.campInset||0)];layer.tallyFoot=o.y*T+15;
        if(ship||['dock_5','dock_7','pi_fence','fence','gate'].includes(o.kind))layer.tallyShear=true;
        if(o.rockBase!=null){layer.rockContact=[o.x+.5,o.rockBase];layer.footing=rockFooting(o);}
      }
      if(o.raisedHeight!=null)layer.drawnHeight=h;
      list.push(layer); }
    if(map.rangeIndex)for(const o of MountainTerrain.visibleRanges(map.rangeIndex,x0-1,y0-1,x1+64,y1+64)){
      if(o.joinedRidge&&tallyView)continue;
      // A crest projects towards smaller world coordinates on both axes.
      const margin=Math.ceil((o.w+o.h)/4+.45*o.h)+1;
      if(o.x+o.w<x0-1||o.x>x1+margin||o.y<y0-1||o.y-o.h>y1+margin)continue;
      // Ranges load serially in the background. Keep a stone face on the
      // same footprint during a cold arrival until its own painting loads.
      const im=rangeImg(o.k)||spr('sc_cliff',curR)?.c;
      if(!im)continue;
      const layer=[o.y*T-1,im,o.x*T,(o.y-o.h)*T,o.flip,o.w*T/lw(im)];
      layer.drawnHeight=o.h*T;
      layer.rockContact=[o.x+o.w/2,o.y];
      layer.footing=rockFooting(o);
      list.push(layer);
    }
    if(!simpleBuildings){
      for (const o of scenery.blds) { const extra=o.walkInEstate?Math.max(10,Math.ceil((EstateArt.walkIn?.[o.home.blueprint]?.height||0)/TS)):10; if (o.x + o.w < x0 - 3 || o.x > x1 + 3 || o.y + o.h < y0 - 1 || o.y > y1 + extra) continue; if(map===world&&(o.inside||vFloor?.building===o||tallyView&&o.measured))woodedParcels.push(o); if(tallyView&&o.measured){measuredVisible.push(o);continue;} if(diagonalHouseholds&&o.home?.blueprint){if(!o.inside&&vFloor?.building!==o)woodedParcels.push(o);householdShell(o,list);continue;} if(diagonalHouseholds){regionalVisible.push(o);continue;} if (o.modular) { worldBuildingLayers(o, list); continue; } const s = bldSpr(o); if (o.enter && o.fa < 1) { const ra = roomArt(o); if (ra) { const bx = o.x * T, ty = o.y * T, R = o.room;
          list.push([ty + T - 2, ra.wl, bx, ty + T - WALLH * T]); list.push([o.by - 2, ra.sd, bx - 2, ty - (WALLH - 1) * T]); list.push([o.by - 2, ra.sd, bx + o.w * T - 4, ty - (WALLH - 1) * T]); list.push([o.by - 1.5, ra.fr, bx, o.by - 5]);
          for (const f of R.fur) { const pc = kitPiece('f_' + f.p); if (pc) list.push([ty + (f.y + 1) * T - 3, pc, bx + (f.x + .5) * T - lw(pc) / 2, ty + (f.y + 1) * T - lh(pc) - 1]); } } if (o.fa <= 0) continue; }
        list.push([o.by, s.c, o.x * T - (s.ax || 0), o.by - s.ay + 1, false, s.k, 0, o.enter ? o.fa : undefined]); }
      if(diagonalHouseholds)householdYardLayers(list,map,x0,y0,x1,y1);
    }
    if(diagonalHouseholds&&map.teachingNursery)tallyNurseryCrops(list,ox0,oy0,x0,y0,x1,y1);
    if(!diagonalHouseholds)venueFloorLayers(g,list,ox0,oy0);
    if(map.ship)shipLayers(list);
    if(tallyView&&map===world&&map.ridgeIndex)ridgeLayers(list,x0,y0,x1,y1);
    if(tallyView){tallySceneryLayers(list);tallyLayers=list;
      if(!simpleBuildings){
        if(diagonalHouseholds){regionalDesignLayers(list,x0,y0,x1,y1);pilgrimageTerraceRail(list,x0,y0,x1,y1);tallyPierEdges(list);lakeMooringLayers(list,x0,y0,x1,y1);regionalCityWall(list,x0,y0,x1,y1);for(const b of regionalVisible)regionalBuilding(b,list);}
        tallyBuildings(list,measuredVisible,now);
        if(diagonalHouseholds&&tallyView.passageGuides&&!lessonFrame&&!GHOST)
          tallyPassages(list,measuredVisible,regionalVisible,woodedParcels,vFloor);
      }
    }
    const fr=(now/260|0)%2,heroContact=P.fy*T+15;
    const heroDepth=(tallyView?heroContact:worldHeroSort(heroContact))+(vFloor?1000:0);
    const vision=!frame&&!locked?host.vision?.():null;
    const reduced=vision&&(SeasonalEnvironment.settings().reducedEffects||host.visionReduced?.());
    const visionPositions=vision?[]:null;
    const ent = (e, me) => {
      if(e.kind==='fish')return;
      if(!me && e.mine && P.falling && e.x===P.x && e.y===P.y)return;
      const bx = (e.fx + (e.ax || 0)) * T + 8, by = (e.fy + (e.ay || 0))*T+15-(me?lift:(e.venueFloor?.floor||0)*38);
      if(e.kind==='roadsign')e.obj=roadSignArt(e,!!tallyView)||e.obj;
      if(e.kind==='caveEntry'||e.kind==='caveExit')e.obj=cavePortalArt();
      if(e.portal && e.kind==='pilgrimage-site')e.obj=pilgrimagePortalArt();
      if (e.obj?.c) {
        const sc=e.objectScale||1;
        let alpha=1;
        if(e.curatedEntrance&&tallyView){
          const [doorX,doorY]=tallyView.project(e.fx+.5,e.fy+.5,regionalElevation(map,e.fx,e.fy));
          const [heroX,heroY]=tallyView.project(P.fx+.5,P.fy+.5,tallyPlayerElevation());
          const left=doorX-e.obj.ax*sc,top=doorY-e.obj.ay*sc+1;
          if(P.fx+P.fy<e.fx+e.fy&&heroX>=left&&heroX<=left+lw(e.obj.c)*sc&&
            heroY>=top&&heroY<=top+lh(e.obj.c)*sc)alpha=.76;
        }
        // Keep the usable target and its reach. The original lies beside it.
        if(e.kind==='dummy'&&e.i===0&&e.r===1&&host.lessonWreck?.()){
          const wreck=firstLessonRubble();
          if(wreck)list.push([by-.4,wreck,bx-41,by-25,false,1]);
        }
        const object=[by,environmentCropImage(e,e.obj.c),bx-e.obj.ax*sc,by-e.obj.ay*sc+1,!!e.obj.flip,sc,0,alpha];
        if(tallyView&&(e.kind==='board'||e.kind==='lookout')){object.tallyShear=true;e.tallyShear=tallyView.b;}
        list.push(object);
        return;
      }
      const depth=me?heroDepth:e.venueFloor?e.fy*T+1015:actorFootprint(e)&&Math.abs(e.fx-P.fx)<.65&&Math.abs(e.fy-P.fy)<.65?Math.min(by,heroDepth-.25):by;
      if (!me && !locked && !frame && combatEntity(e) && host.combatSelected?.(e) && visibleTarget(e) && sight(e)) {
        list.push([depth-.5, npcSelectionRing(), bx-8, by-3.5]);
      }
      if(e.kind==='estateanimal'){
        const shadow=humanShadow();
        list.push([depth-.1,shadow,bx-lw(shadow)/2,by-2]);
      }
      const paintedWild=!me&&WildernessMotionArt[e.inst?.tpl||e.sprite];
      if(!me&&!paintedWild&&drawIllustrated(e,bx,by,depth,now,list))return;
      if(e.npcLook){npcDraw(e,bx,by,depth+(bars.some(b=>b.e===e)?4000:0),list,now);return;}
      if(pastureHorse(e)){
        const horse=pastureFrame(e,tallyView?tallyFacing(FACING_D8[e.dir]??0):FACING_D8[e.dir],e.tx!=null);
        if(!horse)return;
        const px=bx-horse.originX/K, py=by-horse.originY/K+1;
        const {left,right,top,bottom}=actorBounds(horse);
        e.rendered={creature:true,headX:px+(left+right)/(2*K),topY:py+top/K,left:px+left/K,right:px+right/K,bottom:py+bottom/K};
        list.push([depth,horse,px,py,false,1]);
        return;
      }
      if (!e.spr) return;
      const binding = !me && !paintedWild && !e.dead && IllustratedCreatureView.binding(e);
      const s = (binding && artMob(binding,true)) || e.spr;
      const moving = me ? (P.moving || P.path.length) && !locked : e.tx != null;
      const facing=me?(castFocus?NpcAppearance.direction(cast.target.x-P.fx,cast.target.y-P.fy,P.d8??0):P.falling?.facing??(P.atk>0?P.atkFacing:null)??P.d8??0):(FACING_D8[e.dir]??0);
      let pictureFacing=tallyView?tallyFacing(facing):facing;
      if(me&&castFocus){
        const [sx,sy]=projectHeading(cast.target.x-P.fx,cast.target.y-P.fy);
        pictureFacing=FishingView.screenBearing(sx,sy,pictureFacing);
        fishingRestAim={actor:P,map,x:P.fx,y:P.fy,heading:P.d8,pictureFacing};
      }else if(me&&rodReady&&fishingRestAim?.actor===P&&fishingRestAim.map===map&&
          fishingRestAim.x===P.fx&&fishingRestAim.y===P.fy&&fishingRestAim.heading===P.d8){
        pictureFacing=fishingRestAim.pictureFacing;
      }else if(me)fishingRestAim=null;
      const direction = tallyView?Object.keys(FACING_D8)[pictureFacing]:e.dir || 'f', left = DIRV[direction]?.[0] < 0;
      const diagonal = !me && direction.length === 2;
      const ordinaryRow = s[direction] || (left && s.l ? s.l : s.s);
      let fl = ordinaryRow;
      if (me && !(P.atk > 0)) {
        if (s.w8) fl = (P.run && moving && s.r8 ? s.r8 : s.w8)[pictureFacing];
        else if (P.dg && s[P.dg]) fl = s[P.dg];
      }
      const fightTarget=me&&!P.falling&&!fishingVisual&&host.guardTarget?.();
      const guardTarget=!moving&&!(P.atk>0)&&fightTarget;
      const guardBearing=guardTarget?npcFacingTarget(P,guardTarget,P.d8):null;
      const live=me&&s.idleFrame&&!P.falling&&!P.swim&&!fishingVisual&&!rodHeld&&!host.mounted?.()&&
        !lessonFrame&&(!map.ship||['walk','arrival'].includes(map.ship.phase));
      const pursuit=live&&(selection&&!vFloor?selection.pursuit:findSceneEntity(chasingPlayer));
      if(live){
        const target=fightTarget||host.fieldTarget?.()||pursuit;
        if(target&&!target.dead){
          const bearing=npcFacingTarget(P,target,P.d8);
          FieldMotion.anticipate(paintedHero,tallyView?tallyFacing(bearing):bearing,host.fieldLoadout?.());
        }else FieldMotion.anticipate(null);
      }
      const context=live?{player:true,engaged:!!(pursuit||fightTarget)}:null;
      const bowPreparation = me && !P.falling ? preparedBow(s,P,moving,now,context) ||
        (guardTarget?s.attackFrame?.(tallyView?tallyFacing(guardBearing):guardBearing,0,context&&{...context,guard:true}):null) : null;
      const fallen=me ? P.falling?.sprites?.fall8?.[pictureFacing] : null;
      const fallImage=fallen?.[Math.max(0,Math.min(fallen.length-1,Math.floor((now-P.falling.started)*fallen.length/450)))];
      const f = s.beast ? fr : (moving ? (me && s.w8 && !(P.atk > 0) ? ActorRig.phase(ActorRig.distance(P),P.run,fl.length,P.gaitProfile) : ((me ? P.walk : e.walk) | 0) % fl.length) : me && s.w8 && fl.length === 8 ? 2 : 0), ak = me && P.atk > 0 && s.af ? s.attack8?s.attack8[pictureFacing]:s['a' + (left ? 'l' : (e.dir || 'f'))] : null, reaction=me&&P.react&&P.react.until>performance.now()?(P.react.row===22?s.block8:s.recoil8)?.[pictureFacing]:null;
      const baseImage = ()=>{
        if(reaction)return reaction[Math.min(reaction.length-1,Math.floor((1-(P.react.until-performance.now())/P.react.duration)*reaction.length))];
        if(ak){
          const t=1-P.atk/(P.atkDuration||.3);
          return s.attackFrame?s.attackFrame(pictureFacing,t,context):ak[Math.min(ak.length-1,Math.floor(t*ak.length))];
        }
        if(bowPreparation)return bowPreparation;
        if(me&&!moving&&s.idle8){
          if(!context)return s.idle8[pictureFacing][0];
          const target=guardTarget||pursuit;
          const bearing=target?npcFacingTarget(P,target,P.d8):null;
          return s.idleFrame(target?(tallyView?tallyFacing(bearing):bearing):pictureFacing,context);
        }
        if(me&&moving&&s.moveFrame)return s.moveFrame(pictureFacing,f,P.run,ActorRig.strideProgress(ActorRig.distance(P),P.run,P.gaitProfile),context);
        return fl[f];
      };
      if(me&&fishingVisual)fishingVisual.facing=pictureFacing;
      const rodPose=me&&rodHeld&&!castFocus&&!rodReady
        ? CharacterField.frame({...host.app(),gear:{...host.app().gear,weapon:'rod',shield:null}},{source:pictureFacing,row:P.run?5:0,progress:ActorRig.strideProgress(ActorRig.distance(P),P.run,P.gaitProfile),frame:f})
        : me&&(castFocus||rodReady)?s.fishingFrame?.(pictureFacing,fishingVisual):null;
      let actorImage=rodPose || fallImage;
      if(me&&host.mounted?.()){
        const animal=host.farmMount?.();
        const farmKey=animal&&Object.entries(Farm.animals).find(([,v])=>v.sprite===animal.sprite)?.[0];
        const breed=({hart:'marsh-hart',ram:'hill-ram',elk:'snow-elk',glasshorn:'glasshorn'})[farmKey]||host.mountedBreed?.()||'highwatch-black';
        actorImage=CharacterField.riding(CharacterIdentity.resolve(host.app()),breed,pictureFacing,moving,P.run&&!P.waterRide,P.wd||0,P.mountCycle,host.mountedPrize?.())||baseImage();
      }else if(me&&P.swim){
        actorImage=CharacterField.swim(host.app(),pictureFacing,P.swimClock||0);
        if(!actorImage){const fallback=baseImage();actorImage=fallback&&shipWaterFrame(fallback);}
      }else if(me&&map.ship?.phase==='rescue'&&map.ship.time<3.7){
        actorImage=CharacterField.rescue(host.app(),pictureFacing,map.ship.time);
        if(!actorImage){const fallback=baseImage();actorImage=fallback&&shipWaterFrame(fallback);}
      }else actorImage ||= baseImage();
      if(me&&P.restSeat){
        if(moving||P.atk>0||P.falling||P.react||host.mounted?.())P.restSeat=null;
        else if(actorImage)actorImage=venueSeatedFrame(actorImage);
      }
      if(me)actorImage=humanFallback(P,!!paintedHero?.murderer,actorImage);
      const baseScale=e.big&&!s.art?2:s.msc||1, creature=combatEntity(e), sc=creature||e.kind==='farmwild'&&e.spr?.art||e.kind==='fieldcat'?
        readableCreatureScale(s,baseScale,e):baseScale;
      if(!actorImage)return;
      const sourceFacesRight = !s.left && (!left || !s.l);
      const tilt = direction[0] === 'd' ? .25 : -.25;
      const strideImage = diagonal && !s[direction] && s.art ?
        projectCreatureProfile(actorImage,sourceFacesRight ? tilt : -tilt) :
        moving && s.gaitId ? CreatureMotion.frame(s.gaitId,direction,actorImage,e.wd) : actorImage;
      const actorFlip=s.left?(DIRV[direction]?.[0]>0&&!e.flip):((left&&!s.l)||e.flip);
      const native=s.native;
      const attackPose=!me&&creature&&!moving&&e.chase;
      const motionIndex=native ? NativeCreatureView.frameIndex(native,moving,(e.wd||0)*Math.hypot(1,tallyView?.c||0)/sc,attackPose?e.combat:null) : -1;
      const nativeFrame=native ? NativeCreatureView.frame(native,direction,motionIndex,now) : null;
      const im=nativeFrame || (attackPose && (!native || motionIndex<0)
        ? CreatureMotion.pose(strideImage,direction,e.combat,LiveCombat.attacks.identity(e),native?false:actorFlip) : strideImage);
      if (e.dead) { const da = artDead(e.inst ? (e.inst.art || e.inst.tpl) : e.tpl); if (da) { const ds = s.msc || 1; list.push([by - 8, da, bx - lw(da) * ds / 2, by - lh(da) * ds + 3, false, ds, 0, e.dying != null ? Math.max(0, e.dying) : 1]); return; } const di = (s.s || s.f)[0]; list.push([by - 8, di, bx - lw(di) * sc / 2, by - lh(di) * sc + 1, false, sc, 0, e.dying != null ? Math.max(0, e.dying) : 1, 1]); return; }
      const flip = native || me && s.w8 && (!(P.atk > 0)||s.attack8) ? false : actorFlip, bob = s.bob ? (moving && !(e.inst && FLY[e.inst.tpl]) ? -Math.round(Math.abs(Math.sin(now / 105 + e.x)) * 3) / K : Math.round(Math.sin(now / 320 + e.x * 2) * 2) / K) : (s.one && moving ? Math.round(Math.abs(Math.sin(now / 90)) * 3) / K : 0);
      const px=bx-(im.originX!=null?im.originX/K:lw(im)/2)*sc,
        py=by-(im.originY!=null?im.originY/K:lh(im))*sc+(s.art?1:2+(s.beast?3*sc:0))+(s.one&&moving?-bob:bob);
      if(me&&P.wading&&moving&&host.mounted?.()){
        const ripple = [depth-.12,null,g=>{
          const phase = (P.wd * .9) % 1;
          g.save();
          g.strokeStyle = 'rgba(218,242,241,'+(1-phase)*.52+')';
          g.lineWidth = .65;
          g.beginPath();
          g.ellipse(bx-ox0,by-oy0,2+phase*6,1+phase*1.8,0,0,Math.PI*2);
          g.stroke();
          g.restore();
        }];
        ripple.waterContact = true;
        list.push(ripple);
      }
      const swimming=!!(e.terr?.shore&&e.terr.shore.wet.has(e.y*map.w+e.x));
      if(swimming){
        list.push([depth-.1,null,g=>{
          g.save();
          g.strokeStyle='rgba(224,249,238,.56)';
          g.lineWidth=.6;
          g.beginPath();
          g.ellipse(bx-ox0,by-oy0,7+Math.sin(now/350),2.2+Math.sin(now/350)*.5,0,0,2*Math.PI);
          g.stroke();g.restore();
        }]);
        list.at(-1).waterContact=true;
      }else if(native){
        const shadow=NativeCreatureView.shadow(direction), scale=sc*1.52;
        list.push([depth-.1,shadow,bx-lw(shadow)*scale/2,by-lh(shadow)*scale/2+1,false,scale]);
      }else if(s.registered&&!(me&&(P.swim||heroWade))){
        const shadow=humanShadow(), scale=sc*1.35;
        list.push([depth-.1,shadow,bx-lw(shadow)*scale/2,by-lh(shadow)*scale*.58,false,scale]);
      }
      if(creature || e.kind === 'stock' || e.kind==='fieldcat'){
        // A lifted foot or folded wing does not move the tap target or nameplate.
        const {left,right,top,bottom}=actorBounds(s.gaitId || native ? actorImage : strideImage), factor=sc/(im.hr?K:1);
        const lo=flip?im.width-right:left, hi=flip?im.width-left:right;
        e.rendered={creature:true,headX:px+(lo+hi)/2*factor,topY:py+top*factor,left:px+lo*factor,right:px+hi*factor,bottom:py+bottom*factor};
      }
      if(me)heroPaintImage=im;
      const concealed=me&&host.visibility?.().hidden;
      list.push([depth + (bars.length && (me || bars.some(b => b.e === e)) ? 4000 : 0), im, px, py, flip, sc, e.flash > 0 ? 1 : 0, e.dying != null ? Math.max(0, e.dying) : concealed ? .68 : 1, 0, me && s.fx && im.mask ? s.fx : null, null, creature]);
      if(concealed)list.at(-1).concealed=true;
      if(swimming&&native?.painted&&native.anchor[1]>im.height*.8){
        const layer=list.at(-1);
        layer.submerged=lh(im)*.26*sc;
        layer[3]+=layer.submerged;
      }
      if(me&&heroWade){
        const layer=list.at(-1);
        layer.wade=heroWade;
        layer[3]+=wadeLowering(heroWade)*sc;
      }
    };
    drawingNpcFrames = true;
    const mini=!locked&&!map.ship&&miniCanvas&&!miniCanvas.parentElement.hidden?minimapBounds():null;
    // Use the existing world pass so pursuit outside the camera still counts.
    // Venue rooms and dungeons use the scoped roster instead.
    const allowed=surface&&!frame&&!vFloor&&sceneRoster().allowed;
    const selection=surface&&!frame?fieldActors(map.ents,tallyView.bounds,mini,
      !vFloor&&(e=>(!allowed||allowed(e))&&chasingPlayer(e))):null;
    const nearby=selection?.local||map.ents;
    const visibleActors=frame?frame.actors:vFloor?nearby.filter(e=>{
      const b=vFloor.building, projectedY=e.fy+vFloor.floor*VENUE_STOREY_HEIGHT/T;
      return !buildingContains(b,e.x,e.y)&&!buildingContains(b,e.fx,projectedY);
    }).concat(venueRoom(vFloor).ents):townWindowVenues.size?nearby.concat(
      [...townWindowVenues].flatMap(v=>venueRoom(v).ents)):nearby;
    NativeCreatureView.trim(now);
    if(fieldLab)fieldLab.visibleNpcs=fieldLab.suppressedNpcs=0;
    for (const e of visibleActors) {
      // Charge effects use the final pose, including retained offscreen poses.
      if(e.combat?.windup&&e.combat.chargedAttack?.magic&&!(fieldLab?.hideNpcs&&e.npcLook))chargeActors.push(e);
      if(e.hidden && e.pokerSeat!=null && tallyView){
        // Empty places use the same painted chair layers as occupied places.
        const start=list.length;
        tallyActorLayers(e,list,start,false,(e.venueFloor?.floor||0)*VENUE_STOREY_HEIGHT,now);
        townWindowCapture(e,list,start);
      }
      if(e.hidden||e.furnishingAnchor)continue;
      const mapFixture=e.mapWallChart||e.atlasDesk;
      if(tallyView&&mapFixture){
        if(!buildingContainsPlayer(mapFixture)||vFloor)e.rendered=null;
        continue;
      }
      if (tallyView ? e.fx<x0-6||e.fx>x1+6||e.fy<y0-6||e.fy>y1+6 : Math.abs(e.fx*T-ox0-vw/2)>vw/2+60 || Math.abs(e.fy*T-oy0-vh/2)>vh/2+70)continue;
      if(fieldLab&&e.npcLook){
        fieldLab.visibleNpcs++;
        if(fieldLab.hideNpcs){
          fieldLab.suppressedNpcs++;
          e.rendered=null;
          continue;
        }
      }
      if (e.sv !== entityArtVer(e)) dress(e); if (e.flash > 0) e.flash -= .016; const start=list.length; e.rendered=null;
      if(e.flight&&tallyView){diagonalStairLayer(list,map,e,ox0,oy0);continue;}
      if(map.layout?.diagonal&&diagonalFurnishingLayer(list,map,e,ox0,oy0))continue;
      if(map.layout?.diagonal&&e.kind==='dgate'){diagonalGateLayer(list,map,e,ox0,oy0);continue;}
      if(map.layout?.diagonal&&e.kind==='dsecret'&&e.cells.length)diagonalGateLayer(list,map,{...e},ox0,oy0);
      if(tallyView&&map===world&&e.r===1&&
          (e.kind==='lookout'||e.kind==='board'&&e.waterfrontFixture)){
        e.tallyShear=0;tallyWaterfrontFixture(list,e.kind,e.x,e.y,e);continue;
      }
      if(diagonalHouseholds&&e.r!==1&&e.kind==='board'){
        tallyWaterfrontFixture(list,'board',e.x,e.y,e);continue;
      }
      if(host.lessonActorHidden?.(e))continue;
      if(diagonalHouseholds&&e.teachingGarden&&!e.tradeRole){
        tallyWaterfrontFixture(list,'board',e.x,e.y,e);
        continue;
      }
      if(tallyView&&e.fittedBench){tallyStreetLayer(list,null,e.fittedBench,e);continue;}
      if(tallyView&&e.measuredFitting){tallyStreetLayer(list,e.measuredFitting,[e.x,e.y,1,1],e);continue;}
      if(diagonalHouseholds&&e.obj?.c&&(e.kind==='farmnursery'||e.kind==='farmplot'&&e.crop)){
        householdCropLayers(e,list,ox0,oy0);continue;
      }
      if(visionPositions&&visionPositions.length<8&&Math.hypot(e.fx-P.fx,e.fy-P.fy)<=7&&visibleTarget(e)&&
          ((vision.id==='dreamveil'&&e.kind==='farmplant')||(vision.id==='starspore'&&e.kind==='farmwild'))&&
          clearSight(P.fx,P.fy,e.fx,e.fy)){
        const [x,y]=tallyEffectPoint(e.fx,e.fy,0,ox0,oy0);
        visionPositions.push([x,y]);
      }
      ent(e);
      if(e.patchSize&&e.patchSize!=='small'&&list.length>start){
        const main=list[start];
        if(main[1]&&Number.isFinite(main[2])&&Number.isFinite(main[3])){
          const offsets=e.patchSize==='large'?[-6,-3,4,7]:[-4,4];
          for(const offset of offsets){
            const clone=main.slice();
            clone[2]+=offset;
            clone[3]+=Math.abs(offset)*.25;
            list.push(clone);
          }
        }
      }
      const angler=e.travelerActivity==='fish'&&list.length>start&&list.at(-1);
      if(tallyView){tallyActorLayers(e,list,start,false,(e.venueFloor?.floor||0)*VENUE_STOREY_HEIGHT,now);townWindowCapture(e,list,start);}
      if(angler?.angler)fishingRodLayer(list,angler.angler,angler,ox0,oy0,e);
      if(!frame&&!locked&&list.length>start&&(e.farmEntity||e.kind==='fieldcat'||e.kind==='mon'&&map===world)&&
        observedFieldActors.get(e)!==host.fieldOwner?.()){
        const [sx,sy]=tallyView?tallyView.project(e.fx+.5,e.fy+.5,regionalElevation(map,e.fx,e.fy)):
          [(e.fx+.5)*T-ox0,(e.fy+.5)*T-oy0];
        observeFieldActor(e,sx,sy,vw,vh);
      }
    }
    const pilotContact=boatLayers(list,ox0,oy0,heroDepth);
    const heroStart=list.length,heroWade=frame?0:wadeDepth();
    if (!frame) {
      if(P.spr&&P.spr.doll&&!heroWade&&!P.swim&&!(host.mounted&&host.mounted()))list.push([heroDepth-1,humanShadow(),P.fx*T+2,P.fy*T+14-lift]);
      if (P.flash > 0) P.flash -= .016; ent(P, true);
    }
    const fishingActorLayer=list.length>heroStart?list.at(-1):null;
    if(tallyView){if(!frame)tallyActorLayers(P,list,heroStart,true,lift);serviceFrame=null;}else{livingLayers(list,now);serviceLayers(list);}
    if(pilotContact&&!frame)placeFleetPilot(list,heroStart,pilotContact);
    if(fishingVisual&&fishingVisual.phase!=='rodCarry'&&!frame)fishingRodLayer(list,fishingVisual,fishingActorLayer,ox0,oy0);
    if(!simpleBuildings)householdPaintLayers(list);
    landscapeOcclusion(list,woodedParcels,ox0,oy0);
    updateAmbientCanopies(list,ox0,oy0,now);
    list.sort((a, c2) => a[0] - c2[0]);
    const people=beginPeople();
    for (const layer of list) { if(layer.householdWindowOnly)continue; if((tallyView||layer.householdFurnishing||layer.boat||layer.waterContact)&&!layer[1]&&typeof layer[2]==='function'){layer[2](g);continue;} const [, im, px, py, flip, sc, fl, al, rot, fx, plant, creature]=layer; if (!im) continue; const X = layerPixel(px - ox0,layer.playerScreen?.logicalX), Y = layerPixel(py - oy0,layer.playerScreen?.logicalY), w = lw(im) * (sc || 1), h = layer.drawnHeight ?? lh(im) * (sc || 1);
    if(im.characterStudy&&im.detail){
      const surface=layer.wade?Y+((im.originY??im.height)/K-wadeHeight(layer.wade))*sc:null;
      g=people.draw(im,X,Y,w,h,flip,al,fl,surface,layer.floorClip,layer.concealed);
      if(layer.wade)wadeContact(g,im,X,Y,flip,sc,layer.wade,al,now);
      continue;
    }
    if(layer.floorClip){
      g.save();g.clip(layer.floorClip,'evenodd');
      if(plant)landscapePaint(g,im,X,Y,flip,al,plant,now,layer[0],householdCrossing);
      else{g.globalAlpha=al??1;g.translate(flip?X+w:X,Y);if(flip)g.scale(-1,1);g.drawImage(im,0,0,w,h);}
      g.restore();continue;
    }
    if(tallyView&&layer.rockContact){
      paintRock(g,layer,im,X,Y,w,h,flip);
      continue;
    }
    if(layer.tallyShear){
      g.save();g.transform(1,tallyView.b,0,1,0,-tallyView.b*(X+w/2));g.drawImage(im,X,Y,w,h);g.restore();continue;
    }
    if(layer.submerged){
      g.save();g.beginPath();g.rect(X-4,Y-4,w+8,h+4-layer.submerged);g.clip();
    }
    if(layer.wade){
      // Clip the existing actor pass, including edge, flash and gear effects.
      // Keep the original canvas and palm metadata for fishingRodLayer.
      const surface=Y+((im.originY??im.height)/K-wadeHeight(layer.wade))*sc;
      g.save();
      g.beginPath();
      g.rect(X-4,Y-4,w+8,surface-Y+4);
      g.clip();
    }
    if(plant){landscapePaint(g,im,X,Y,flip,al,plant,now,layer[0],householdCrossing);continue;} if (al != null && al < 1) g.globalAlpha = al; if(im.human||creature){const edge=actorEdge(im),unit=im.hr?K:1;if(flip){g.save();g.translate(X+w,Y);g.scale(-1,1);g.drawImage(edge,-4/unit,-4/unit,(im.width+8)/unit*(sc||1),(im.height+8)/unit*(sc||1));g.restore();}else g.drawImage(edge,X-4/unit,Y-4/unit,(im.width+8)/unit*(sc||1),(im.height+8)/unit*(sc||1));} if (im.sm) { g.imageSmoothingEnabled = true; if (flip) { g.save(); g.translate(X + w, Y); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h); g.restore(); } else g.drawImage(im, X, Y, w, h); g.imageSmoothingEnabled = false; g.globalAlpha=1; if(layer.wade)g.restore(); continue; } if (rot) { g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(X + w / 2, Y + h - 1, h * .46, 3, 0, 0, 7); g.fill(); g.save(); g.translate(X + w / 2 - h / 2, Y + h - w / 2); g.rotate(Math.PI / 2); g.drawImage(im, -w / 2, -h, w, h); g.restore(); g.globalAlpha = 1; continue; } if (flip) { g.save(); g.translate(X + w, Y); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h); if (fl) { g.globalCompositeOperation = 'lighter'; g.drawImage(im, 0, 0, w, h); } g.restore(); } else { g.drawImage(im, X, Y, w, h); if (fl) { g.globalCompositeOperation = 'lighter'; g.drawImage(im, X, Y, w, h); g.globalCompositeOperation = 'source-over'; } } if (fx) dollFx(g, fx, im.mask, X, Y, w, h, flip, now); g.globalAlpha = 1;
    if(layer.submerged)g.restore();
    if(layer.wade){
      g.restore();
      wadeContact(g,im,X,Y,flip,sc,layer.wade,al,now);
    }
    }
    people.finish();
    // Rope, weather, lighting and effects cover the fully composed scene.
    g=ox;
    g.save();
    try {
    g.setTransform(zoom*dpr,0,0,zoom*dpr,0,0);
    if (map.ship) shipOverlay(g);
    drawingNpcFrames = false;
    for (const canvas of npcRetired) releaseHumanFrame(canvas);
    npcRetired.length = 0;
    paintEnvironmentWeather(g);
    if(tallyView?.screen)g.translate(tallyView.screen.logicalX,tallyView.screen.logicalY);
    paintEnvironmentLight(g, vl, now, ox0, oy0, [x0,y0,x1,y1]);
    if(visionPositions)for(const [x,y] of visionPositions)MushroomView.mark(g,vision,x,y,reduced,now);
    if(vision&&!reduced){
      const [x,y]=tallyEffectPoint(P.fx,P.fy,0,ox0,oy0);
      MushroomView.aura(g,vision,x,y,now);
    }
    drawCreatureCharges(g,chargeActors,ox0,oy0);
    drawCreatureFlights(g,ox0,oy0);
    drawCreatureBreaths(g,ox0,oy0);
    // blows and bolts
    for (const s of slashes) { if(s.breath)continue; const u=s.t/(s.d||.2),[X,Y]=tallyEffectPoint(s.x,s.y,4+(s.rise||0)*u*T,ox0,oy0);
      if(s.paintedCue){drawCombatCue(g,s,u,ox0,oy0,SeasonalEnvironment.settings().reducedEffects);continue;}
      if(s.groundMark){
        g.save();
        g.globalAlpha=.82*(1-u*u);
        g.fillStyle='#752326';
        g.beginPath();
        g.ellipse(X-4,Y+3,2.4,1.35,-.3,0,Math.PI*2);
        g.fill();
        g.fillRect(X-8,Y+4,1.4,1);
        g.restore();
        continue;
      }
      if (s.style) {
        if(s.creature){
          const atlas=combatPaint();
          const [sx,sy]=tallyEffectPoint(...s.from,4,ox0,oy0);
          if(atlas&&CombatVisuals.creature(g,atlas,s.creature,'impact',X,Y,Math.atan2(Y-sy,X-sx),u,
            Math.hypot(Y-sy,X-sx)))continue;
        }
        g.save();
        if(s.line){
          const [sx,sy]=tallyEffectPoint(s.line[0],s.line[1],4,ox0,oy0);
          g.globalAlpha=1-u;g.strokeStyle=s.style.light;g.lineWidth=2;
          g.beginPath();g.moveTo(sx,sy);g.lineTo((X+sx)/2+3,(Y+sy)/2-3);g.lineTo(X,Y);g.stroke();
        }
        g.translate(X,Y);
        if(s.from||s.to){
          const [x,y]=tallyEffectPoint(...(s.from||s.to),4,ox0,oy0);
          g.rotate(s.from?Math.atan2(Y-y,X-x):Math.atan2(y-Y,x-X));
        }
        if(s.large)g.scale(1.65,1.65);
        g.globalAlpha*=s.phase==='cast'?1:(1-u*u)*(s.phase==='fizzle'?.4:1);
        if(!paintStrike(g,materialRow(s.material||s.style.id),s.phase==='cast'?0:3,15+u*11))Effects.drawMagic(g,s.style,s.phase,u);
        g.restore();continue;
      }
      if(!s.row||s.row===1||s.row===3&&s.f===2){
        g.save();g.translate(X,Y-4);
        if(s.from){
          const [a,b]=tallyEffectPoint(s.from[0],s.from[1],4,ox0,oy0);
          g.rotate(Math.atan2(Y-b,X-a));
        }else if(s.flip)g.scale(-1,1);
        g.globalAlpha=1-u*u;
        const painted=paintStrike(g,3,(s.row?2:0)+(u<.48?0:1),s.row?19:25);
        g.restore();
        if(painted)continue;
      }
      const one = s.f != null, fi = artFx(s.row || 0, one ? s.f : Math.min(3, Math.floor(u * 4)));
      if (fi) { const k = one ? .65 + .35 * Math.min(1, u * 3) : 1; g.save(); g.globalAlpha = one ? Math.min(1, (1 - u) * 2.5) : 1; if (s.flip && !s.row) { g.translate(2 * X, 0); g.scale(-1, 1); } g.drawImage(fi, X - lw(fi) * k / 2, Y - lh(fi) * k / 2, lw(fi) * k, lh(fi) * k); g.restore(); continue; } if (s.row) continue; g.strokeStyle = `rgba(255,255,240,${1 - u})`; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.arc(X + (s.flip ? 4 : -4), Y, 9, (s.flip ? Math.PI : 0) - 1.1 + u * 1.6, (s.flip ? Math.PI : 0) + .2 + u * 1.6); g.stroke(); }
    for (const s of shots) { const u=Math.min(1,s.t/FLIGHT),[X,Y]=tallyEffectPoint(s.x+(s.tx-s.x)*u,s.y+(s.ty-s.y)*u,6,ox0,oy0);
      const [x0,y0]=tallyEffectPoint(s.x,s.y,6,ox0,oy0);
      const [x1,y1]=tallyEffectPoint(s.tx,s.ty,6,ox0,oy0);
      g.save(); g.translate(X,Y);g.rotate(Math.atan2(y1-y0,x1-x0));
      if (s.style) {
        if(!paintStrike(g,materialRow(s.style.id),u<.35?1:2,23,-4))Effects.drawMagic(g,s.style,'flight',u);
      }
      else { g.strokeStyle = '#e8d4a3'; g.lineWidth = 1; g.beginPath(); g.moveTo(-9, 0); g.lineTo(7, 0); g.lineTo(3, -2); g.moveTo(7, 0); g.lineTo(3, 2); g.stroke(); }
      g.restore(); }
    paintAmbientWildlife(g,now);
    if(tallyView){g.save();tallyGroundTransform(g,ox0,oy0);}
    if (SHOWB) { g.fillStyle = 'rgba(255,30,30,.32)'; for (let y = Math.max(0, y0 - 1); y <= Math.min(map.h - 1, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x <= Math.min(map.w - 1, x1 + 1); x++) if (map.solid[y * map.w + x]) g.fillRect(x * T - ox0, y * T - oy0, T, T); }   // the blocked-ground switch
    if(tallyView)g.restore();
    if(SHOWB)for(const e of surfaceEntrances)drawSurfaceEntranceGround(g,e,true);
    if(GHOST&&diagonalHouseholds)householdPreview(g,GHOST);
    if (fade > 0) { g.fillStyle = `rgba(5,7,9,${fade})`; g.fillRect(0, 0, vw, vh); }
    } finally { g.restore(); }
    // crisp overlay: names, markers, health bars, damage numbers, corner map
    const o = ox, z = zoom * dpr, plates=[], drawnNpcs=new Set(), dojoWin=host.dojoWin?.()||0; labelTargets = []; o.textAlign = 'center'; o.font = `600 ${12 * dpr}px 'Alegreya Sans', sans-serif`;
    const screen=tallyView?.screen;
    if(screen){o.save();o.translate(screen.overlayX,screen.overlayY);}
    try {
    if(frame)syncGroundButtons([]);
    if (!frame) {drawRoadDirections(o,z,ox0,oy0);drawGroundItems(z);}
    const top = e => tallyView ? (e.rendered ? e.rendered.topY-oy0 : tallyEffectPoint(e.fx,e.fy,20,ox0,oy0)[1])*z : e.curatedEntrance ? (e.y*T-(e.obj?.surfaceFile ? Math.max(13,e.obj.ay-29) : 13)-oy0)*z : e.rendered?(e.rendered.topY-oy0)*z:(e.fy * T - (e.spr && e.spr.art && e.spr.f[0] ? Math.max(6, lh(e.spr.f[0]) * (e.spr.msc || 1) - 13 * Math.min(1, e.spr.msc || 1)) : e.obj?.c?.hr ? lh(e.obj.c)*(e.objectScale||1) - 12 : e.big ? 34 : e.obj ? 8 : 12) - oy0) * z;
    if (frame) {
      o.save();
      for (const [i, actor] of frame.actors.entries()) {
        if (!actor.rendered) continue;
        const standingX = sceneGroundPoint(actor.fx+.5,actor.fy+.5)[0]*z;
        const center = baseX*dpr;
        const sx = center + Math.sign(standingX-center || (i ? 1 : -1))*Math.max(64*dpr,Math.abs(standingX-center));
        const sy = top(actor)-8*dpr;
        const label = frame.roles && i === frame.attacking ? 'Attacking' : frame.roles ? 'Defending' : '';
        const color = i === frame.attacking ? '#ffdc81' : '#b7e5e1';
        o.font = '700 '+14*dpr+'px Alegreya Sans, sans-serif';
        o.lineJoin = 'round'; o.lineWidth = 4*dpr; o.strokeStyle = '#201507'; o.fillStyle = color;
        fieldCaptions.draw(o,actor.name,sx,sy);
        if (label) {
          o.font = '700 '+12*dpr+'px Alegreya Sans, sans-serif';
          fieldCaptions.draw(o,label,sx,sy-15*dpr);
        }
      }
      o.restore();
    }
    function drawQuestMark(mark,sx,sy){
      const y=sy+(-2+Math.sin(now/300)*2)*dpr;
      o.save();o.font='700 '+15*dpr+'px Georgia, serif';o.fillStyle='#0a0c0e';
      fieldCaptions.draw(o,mark[0],sx+dpr,y+dpr,false);o.fillStyle=mark[1];fieldCaptions.draw(o,mark[0],sx,y,false);o.restore();
    }
    if (!frame) for (const e of visibleActors) {
      if(fieldLab?.hideNpcs&&e.npcLook)continue;
      if (e.kind==='fish'||e.hidden||e.dying!=null||e.kind==='dojo'&&currentDojo()) continue;
      const sx = (e.rendered ? e.rendered.headX-ox0 : tallyView ? tallyView.projectX(e.fx+.5,e.fy+.5) : (e.fx+.5)*T-ox0)*z;
      if (sx < -50 || sx > ov.width + 50 || venueHiddenEntity(e)) continue;
      const sy = top(e);
      if (sy < -30 || sy > ov.height) continue;
      const d = Math.hypot(e.fx - P.fx, e.fy - P.fy), mark = e.kind === 'folk' && e.lessonRole!=='tamsin' ? null : host.mark(e);
      const person=npcIdentity(e);
      const named=person&&!locked&&visibleTarget(e)&&sx>=0&&sx<=ov.width&&sy>=0&&(e.rendered||d<3);
      if(mark&&!named)drawQuestMark(mark,sx,sy);
      if(diagonalHouseholds&&e.kind==='myhome'&&d<2.3)continue;
      const selected = !locked && host.combatSelected?.(e);
      const plate = !locked && !person && combatEntity(e) && visibleTarget(e) && sight(e);
      if (person) {
        if (named) {
          const calling=e.kind==='odalys'&&e.r===1&&!!host.dojoCall?.();
          const y=e.rendered?.headY!=null?(e.rendered.headY-oy0)*z:sy;
          renderNpcLabel(e,sx/dpr,y/dpr,e===selectedNpc||!!selected,calling,mark);
          drawnNpcs.add(e);
        }
        if (e.kind === 'rival' && e.alert > 0 && host.thief() && !locked) {
          o.fillStyle = '#e06a50';
          fieldCaptions.draw(o,'sees you',sx,sy-34*dpr,false);
        }
        continue;
      }
      // Living creatures have one identity plate. Losing line of sight
      // must not replace it with a generic red caption through cover.
      if(!plate&&combatEntity(e))continue;
      if(e.kind==='estatestall'&&e!==near)continue;
      if(['roadsign','board','farmnursery','bracket'].includes(e.kind)&&e!==near&&d>2.3)continue;
      // Dungeon stairs carry entrance geometry too. Keep their destination and danger sign.
      if((e.entrance && e.kind!=='stairs')||['door','doorway','hallexit','venueexit','exit','dojo'].includes(e.kind))continue;
      if(e.kind==='dummy'&&(e!==near||host.dojoCall?.()))continue;
      const loot=e.kind==='corpse', gather=e.kind==='farmplant'||e.kind==='node';
      if(loot||gather){
        if(e.empty||(!loot&&e.dead)||locked||!visibleTarget(e))continue;
        if(loot&&!e.mine&&!e.adventurer){
          const [x,y]=tallyEffectPoint(e.fx,e.fy,0,ox0,oy0);
          o.save();
          o.translate(x*z,y*z);o.scale(dpr,dpr);
          o.fillStyle='rgba(69,43,17,.48)';
          o.beginPath();o.ellipse(0,2,6,2,0,0,Math.PI*2);o.fill();
          o.fillStyle='#f4d490';o.fillRect(-3,1,4,1.5);o.fillRect(2,0,1.5,1.5);
          o.restore();
        }else if(loot||d<=7)discoveryGlimmer(o,sx,sy-8*dpr,now,loot);
        if(e!==near&&d>1.8)continue;
      }
      if ((plate || d < (e.kind === 'mon' ? 3.4 : e.kind === 'folk' ? 2.2 : 4.6)) && (plate||!bars.some(b => b.e === e))) {
        let y = sy - (gather||loot?17:plate ? (mark ? 25 : 9) : mark ? 16 : 3) * dpr;
        const danger = !plate && !locked && (e.kind === 'stairs' || e.kind === 'dtravel') &&
          HuntCharts.floorInfo(e.r, e.kind === 'stairs' ? 0 : e.to);
        const measuredCaption=Boolean(e.flight&&danger);
        if (plate) {
          o.font = `700 ${14 * dpr}px 'Alegreya Sans', sans-serif`;
          const circle=host.encounterCircle(e), numeral=circleNumbers[circle];
          const readiness=circleReadiness(circle,dojoWin);
          const text=(e.inst?.elite?'Gilded ':'')+e.name;
          const markWidth=combatLabelTraits(e).mark?19:0;
          const width = Math.max(48 * dpr, o.measureText(text).width + (numeral?32:12) * dpr + markWidth*dpr);
          plates.push({e,text,number:numeral||'',readiness,d,selected,x:sx/dpr,y:sy/dpr,width:Math.ceil(width/dpr)});
          o.font = `600 ${12 * dpr}px 'Alegreya Sans', sans-serif`;
        } else {
          let labelX=sx,captionBand;
          const txt=measuredCaption?danger.caption:e.flight?(e.to<0?'Surface':(e.to>map.f?'Down to Floor ':'Up to Floor ')+(e.to+1)):
            (e.agg&&!e.dead?'⚠ ':'')+(e.inst&&e.inst.elite?'Gilded ':'')+e.name;
          let width = o.measureText(txt).width + 6 * dpr;
          y=tallyLabelY(sx,y,width,z);
          // The Wayfarer's name occupies the same band at shared roadside fires.
          // Move the caption and its tap target together.
          if(e.kind==='camp' && visibleActors.some(a=>a.kind==='peddler' &&
            Math.abs(a.fx-e.fx)<=1 && Math.abs(a.fy-e.fy)<=1)) y-=22*dpr;
          if(e.flight || (e.curatedEntrance && P.fx+P.fy<e.fx+e.fy)){
            const [heroX,heroY]=sceneGroundPoint(P.fx+.5,P.fy+.5).map(n=>n*z);
            y-=6*dpr;
            if(Math.abs(labelX-heroX)<width/2+10*dpr&&y>heroY-42*z&&y<heroY+9*dpr){
              const side=labelX>=heroX?1:-1;
              const next=heroX+side*(width/2+15*dpr);
              if(next>width/2+6*dpr&&next<ov.width-width/2-6*dpr)labelX=next;
              else y=heroY-44*z;
            }
          }
          if (danger) y = Math.max(y, (ov.height < 440*dpr ? 104 : 34)*dpr);
          if (!measuredCaption) {
            o.lineWidth = 3 * dpr;
            o.strokeStyle = 'rgba(8,10,12,.85)';
            o.fillStyle = e.kind === 'mon' || e.kind === 'guard' ? (e.inst && e.inst.elite ? '#f3a53f' : '#e8b0a0') : e.kind === 'boss' ? '#e06a50' : '#ece5d0';
            fieldCaptions.draw(o,txt,labelX,y);
          }
          if (danger) {
            const [heroX,heroY]=sceneGroundPoint(P.fx+.5,P.fy+.5).map(n=>n*z);
            const hero={left:heroX-11*dpr,right:heroX+11*dpr,top:heroY-21*z,bottom:heroY+3*dpr};
            const caption=diagonalCaption(danger.caption,labelX,measuredCaption?y:y-20*dpr,ov.width,ov.height,dpr,
              [...diagonalCaptionHUD(ov,now),hero],line=>o.measureText(line).width);
            if(caption){
              const {left,top,width:w,height,lines,lineHeight}=caption,cx=left+w/2,baseline=top+12*dpr;
              o.fillStyle='rgba(8,15,22,.92)';o.fillRect(left,top,w,height);
              o.fillStyle='#f4dfac';
              lines.forEach((line,i)=>fieldCaptions.draw(o,line,cx,baseline+i*lineHeight,false));
              if(measuredCaption){
                labelX=cx;width=w;y=baseline;
                captionBand={top:top/dpr,bottom:(top+height)/dpr};
              }
            }
          }
          if(!locked&&(!measuredCaption||captionBand))
            labelTargets.push({e,x:labelX/dpr,y:y/dpr,width:width/dpr,plate:false,band:captionBand});
        }
        if ((e.kind === 'mon' || e.kind === 'rival') && e.alert > 0 && host.thief() && !locked) { o.fillStyle = '#e06a50'; fieldCaptions.draw(o,'sees you',sx,y-(plate?20:12)*dpr,false); }
      } }
    if(selectedNpc&&!drawnNpcs.has(selectedNpc))selectedNpc=null;
    for (const [e,{label}] of npcLabels) if (!drawnNpcs.has(e)) { label.remove(); npcLabels.delete(e); }
    for (const b of bars) { const e = b.e === 'me' ? P : b.e, sx = (e.rendered?e.rendered.headX-ox0:sceneGroundPoint(e.fx+.5,e.fy+.5)[0])*z, sy = (b.e === 'me' ? tallyEffectPoint(P.fx,P.fy,22,ox0,oy0)[1]*z : top(e)) - 6 * dpr, w = 44 * dpr, h = 6 * dpr; o.fillStyle = 'rgba(8,10,12,.85)'; o.fillRect(sx - w / 2 - dpr, sy - dpr, w + 2 * dpr, h + 2 * dpr); o.fillStyle = '#3a1c18'; o.fillRect(sx - w / 2, sy, w, h); o.fillStyle = b.e === 'me' ? '#6fbf5a' : '#e0563e'; o.fillRect(sx - w / 2, sy, w * clamp(b.pct, 0, 1), h); if (b.name) { o.lineWidth = 3 * dpr; o.strokeStyle = 'rgba(8,10,12,.85)'; o.fillStyle = '#ece5d0'; fieldCaptions.draw(o,b.name,sx,sy-4*dpr); } }
    // Keep a direct bearing even when the teacher is close enough to call out.
    if (!locked && host.taskTarget) {
      const target=host.taskTarget();
      const selected=target?.starterGulls && plates.some(p=>p.selected && host.guideGull?.(p.e) &&
        p.x>=0 && p.x<ov.width/dpr && p.y>=0 && p.y<ov.height/dpr);
      if(!selected)drawTaskBearing(o, taskHeading(target,true), z, ox0, oy0);
    }
    else { const gt = !locked && host.guide && host.guide(); if (gt) { const [tx,ty]=tallyEffectPoint(gt[0],gt[1],38,ox0,oy0),gx=tx*z,gy=ty*z+Math.sin(now/220)*5*dpr, m = 26 * dpr, W2 = ov.width, H2 = ov.height, inside = gx > m && gx < W2 - m && gy > m && gy < H2 - m;
      o.save(); if (inside) { o.translate(gx, gy); o.rotate(Math.PI / 2); } else { const cx = W2 / 2, cy = H2 / 2, a = Math.atan2(gy - cy, gx - cx), k = Math.min((W2 / 2 - m) / Math.abs(Math.cos(a) || 1e-6), (H2 / 2 - m) / Math.abs(Math.sin(a) || 1e-6)); o.translate(cx + Math.cos(a) * k, cy + Math.sin(a) * k); o.rotate(a); }
      const L = 22 * dpr; o.beginPath(); o.moveTo(L * .55, 0); o.lineTo(-L * .45, -L * .42); o.lineTo(-L * .2, 0); o.lineTo(-L * .45, L * .42); o.closePath(); o.lineWidth = 3 * dpr; o.strokeStyle = 'rgba(20,12,4,.9)'; o.stroke(); o.fillStyle = '#f2c94c'; o.fill(); o.restore(); } }
    if (!frame) cartographyDrawGuide(o);
    floats = floats.filter(f => now - f.born < (f.duration || 1) * 1000);
    o.font = `700 ${17 * dpr}px 'Alegreya Sans', sans-serif`;
    for (const f of floats) {
      const e = f.e === 'me' ? P : f.e, age = Math.max(f.t, (now - f.born) / 1000) / (f.duration || 1);
      if(f.note&&floats.some(other=>other!==f&&other.e==='me'))continue;
      const lessonImpact = frame?.roles && frame.actors.includes(e);
      const [x,y]=tallyEffectPoint(e.fx,e.fy,f.xp ? 48 : lessonImpact ? 10 : 26,ox0,oy0);
      const sx=x*z+(lessonImpact?0:f.dx)*dpr,sy=y*z-age*(lessonImpact?15:34)*dpr;
      o.globalAlpha = Math.min(1, (1 - age) * (f.xp ? 4 : 2.2)); o.lineWidth = 4 * dpr; o.strokeStyle = 'rgba(8,10,12,.9)';
      if(f.note){
        const width=Math.min(o.canvas.width-14*dpr,o.measureText(f.txt).width);
        const cx=clamp(sx,width/2+6*dpr,o.canvas.width-width/2-6*dpr);
        const cy=Math.max(21*dpr,(matchMedia('(prefers-reduced-motion: reduce)').matches?y*z:sy)-25*dpr);
        o.fillStyle=f.col;fieldCaptions.draw(o,f.txt,cx,cy,true,width);
      }else{
        o.fillStyle=f.col;fieldCaptions.draw(o,f.txt,sx,sy);
      }
    }
    o.globalAlpha = 1; o.font = `600 ${12 * dpr}px 'Alegreya Sans', sans-serif`;
    } finally { if(screen)o.restore(); }
    drawBlackwakeSailing(o,now);
    if (mini) {
      const {MS,a,b,c,d,mw,mh,sx0,sy0}=mini;
      const o=miniContext,ms=miniCanvas.width/MS;
      const center=miniCanvas.width/2,midX=sx0+mw/2,midY=sy0+mh/2;
      const point=(x,y)=>[center+ms*(a*(x-midX)+c*(y-midY)),center+ms*(b*(x-midX)+d*(y-midY))];
      const cd = map===world && host.cartography ? host.cartography() : null;
      o.imageSmoothingEnabled = true;
      o.fillStyle = '#0a0c0e';
      o.fillRect(0,0,miniCanvas.width,miniCanvas.height);
      o.save();
      o.translate(center,center);o.transform(a,b,c,d,0,0);o.scale(ms,ms);o.translate(-midX,-midY);
      if(cd) {
        // Keep walking frames on the same sheet until the view crosses an eight-tile band.
        const left=Math.floor(sx0/8)*8, top=Math.floor(sy0/8)*8;
        const bounds=[left,top,Math.min(map.w,left+mw+8),Math.min(map.h,top+mh+8)];
        const scale=Math.ceil(ms),chart=localChart(bounds,scale,cd.mask,cd.maps,cd.revision,'miniDetail');
        o.drawImage(chart,(sx0-left)*scale,(sy0-top)*scale,mw*scale,mh*scale,sx0,sy0,mw,mh);
        if(!P.venueFloor&&!P.venueSteps&&!environmentExposure())
          host.miniLayers?.(o,[sx0,sy0,sx0+mw,sy0+mh]);
      } else {
        const source=map===world?worldMiniImage():map.mini,scale=source.width/map.w;
        o.drawImage(source,sx0*scale,sy0*scale,mw*scale,mh*scale,sx0,sy0,mw,mh);
      }
      o.restore();
      for (const e of selection?.markers||map.ents) {
        if (e.x<sx0 || e.y<sy0 || e.x>=sx0+mw || e.y>=sy0+mh) continue;
        if (map.dungeonFloor && !map.discovered[e.y*map.w+e.x]) continue;
        if (cd && !Cartography.exploredAt(cd.mask,e.x,e.y)) continue;
        const color = e.kind==='caveEntry' ? (host.caveDiscovered?.(e.endpointId)?'#b8a895':null)
          : e.kind==='caveExit' ? '#e5cd92'
          : e.kind==='npc' ? (host.mark(e)?'#f3c95a':'#d8d0c0') : e.kind==='node' ? host.hue(e.r)
          : e.kind==='cache'&&e.ok==='chest' ? '#a98be6' : trackedFarmEntity(e)?'#a4f7c9':miniMarkerColors[e.kind];
        if (!color) continue;
        o.fillStyle=color;o.beginPath();o.arc(...point(e.fx+.5,e.fy+.5),ms*.62,0,2*Math.PI);o.fill();
      }
      serviceMini(o,point,sx0,sy0,ms,mw,mh);
      const radius=ms*1.55,[heroX,heroY]=point(P.fx+.5,P.fy+.5);
      o.beginPath();o.arc(clamp(heroX,radius,miniCanvas.width-radius),
        clamp(heroY,radius,miniCanvas.height-radius),radius,0,2*Math.PI);
      o.fillStyle='#fff9e5';o.fill();o.strokeStyle='#462f24';o.lineWidth=ms*.65;o.stroke(); }
    updateLocationLabel(P.venueFloor||P.venueSteps?true:selection?.checkBadge);
    // Reserve the central banner for dangerous creature territory.
    if (banner && !viewportInsets.right && (ov.height/dpr>=400||ov.width<=ov.height)) {
      const a = Math.min(1, banner.t, (3.2 - banner.t) * 2), by = Math.max(142*dpr,ov.height*.24);
      o.save();o.globalAlpha=Math.max(0,a);
      o.font=`400 ${30*dpr}px 'IM Fell English',Georgia,serif`;const titleWidth=o.measureText(banner.a).width;
      o.font=`italic 400 ${16*dpr}px 'IM Fell English',Georgia,serif`;
      const width=Math.min(ov.width-24*dpr,Math.max(titleWidth,o.measureText(banner.b).width)+32*dpr),left=(ov.width-width)/2;
      // An opaque plate protects the warning against busy terrain.
      o.fillStyle='#12191b';o.fillRect(left,by-34*dpr,width,70*dpr);
      o.strokeStyle='#79633e';o.lineWidth=dpr;o.strokeRect(left+.5*dpr,by-34*dpr+.5*dpr,width-dpr,70*dpr-dpr);
      o.font=`400 ${30*dpr}px 'IM Fell English',Georgia,serif`;o.fillStyle='#f3ead5';o.fillText(banner.a,ov.width/2,by,width-24*dpr);
      o.font=`italic 400 ${16*dpr}px 'IM Fell English',Georgia,serif`;o.fillStyle='#e6c47c';o.fillText(banner.b,ov.width/2,by+24*dpr,width-24*dpr);o.restore();
    }
    drawPilgrimageThreat(o,ov.width,ov.height,dpr);
    const signBounds=tallyView && tallySignFaces.length && (plates.length || drawnNpcs.size)
      ? tallySignFaces.map(({polygon})=>{
        let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
        for(const [x,y] of polygon){
          left=Math.min(left,x);right=Math.max(right,x);
          top=Math.min(top,y);bottom=Math.max(bottom,y);
        }
        return {left:left*zoom,right:right*zoom,top:top*zoom-1,bottom:bottom*zoom+1};
      }).sort((a,b)=>b.top-a.top) : null;
    renderCombatPlates(interactionAvailable()?plates:[],null,drawnNpcs,signBounds);
    const contact = interactionAvailable() ? near : null;
    const targetAt=tallyView&&contact&&tallyView.project(contact.pool?.x??contact.fx+.5,contact.pool?.y??contact.fy+.5,tallyElevation(contact.venueFloor));
    const at = targetAt?{x:(contact.rendered?contact.rendered.headX-ox0:targetAt[0])*zoom,y:targetAt[1]*zoom}:contact && {x:((contact.rendered?.headX ?? ((contact.pool?.x??contact.fx+.5)*T))-ox0)*zoom,
      y:((contact.pool?.y!=null ? contact.pool.y*T : contact.fy*T+6-lift)-oy0)*zoom};
    // Never turn a person's visible name into a fixture button. If the named
    // fixture's ground point is under a plate, use its painted caption instead.
    const fixture=contact && !npcIdentity(contact) && !combatEntity(contact);
    if(placeNpcLabels(drawnNpcs,null,fixture && at,signBounds)){
      const caption=labelTargets.find(t=>t.e===contact && !t.plate);
      if(caption){
        const cy=caption.band?(caption.band.top+caption.band.bottom)/2:caption.y-4;
        if(caption.x>=11 && caption.x<=ov.width/dpr-11 && cy>=11 && cy<=ov.height/dpr-11){
          at.x=caption.x;at.y=cy;
        }
      }
    }
    if(screen&&at){at.x+=screen.dx;at.y+=screen.dy;}
    host.hud(contact,at);host.combatUi?.();
    } finally {
      chargeActors.length = 0;
      spareChargeActors = chargeActors;
      retireHumanFallbacks();
      finishRockRelief();
      WORLD_BUILDING_CACHE.endFrame();
    }
    completedDraws++;
  }
  function trackedFarmEntity(e){
    if(e.kind!=='farmplant'&&e.kind!=='farmwild'&&e.kind!=='mon')return false;
    const distance=Math.hypot(e.x-P.x,e.y-P.y);
    if(distance>(e.kind==='farmplant'?8:12))return false;
    const sense=host.farmSenses?.();
    if(e.kind==='farmplant'&&!e.hidden&&distance<=5&&host.findForage?.(distance)&&
      !P.boatId&&!isSwimming()&&clearSight(P.x,P.y,e.x,e.y))return true;
    if(sense==='hart'&&distance<=8&&e.kind==='farmplant'&&Farm.crops[e.crop]?.regions.includes(2))return true;
    return distance<=12&&(e.kind==='farmwild'||e.kind==='mon')&&(host.farmTracking?.()||sense==='elk'||sense==='glasshorn');
  }
  let farmRefreshAt=0;
  const shoreSteps=[[1,0],[-1,0],[0,1],[0,-1]];
  function tameTerrain(m,x,y,r) {
    let wet=false, stone=false, hedge=false;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++){
      const i=(y+dy)*m.w+x+dx;
      wet ||= m.t[i]===4&&m.pal[m.b[i]]?.liquid!=='lava';
      stone ||= m.b[i]===11;
      hedge ||= m.ecology?m.ecology.at(x+dx,y+dy)==='forest':m.b[i]===9;
    }
    if(wet)return 'bank';
    if(stone)return 'rock';
    if(hedge)return 'hedge';
    return r===6?'hollow':r===7?'snow':'ground';
  }
  function wildTameSite(m,r,a,territories,random=Math.random){
    const [cx,cy]=TOWN[r];
    const anchors=territories.concat([{x:cx,y:cy,rad:34},{x:cx,y:cy,rad:60}]);
    const strict=a.legend||a.rarity===3;
    const wet=a.pose==='water', wetBank=a.habitats.every(h=>h==='bank'||h==='shallows');
    const preferred=territories.filter(t=>t.tpl===a.sprite);
    for(let n=0;n<44;n++){
      const choices=n<12&&preferred.length?preferred:anchors;
      const center=choices[Math.floor(random()*choices.length)];
      const raw=freeNear(m,center,center.rad||9);
      if(!raw)continue;
      const [x,y]=raw, i=y*m.w+x;
      if(m.reg[i]!==r||m.ents.some(e=>(e.farmEntity||e.inst?.tpl===a.sprite||
        ['farmmarket','myhome','banker','stablekeep'].includes(e.kind))&&Math.hypot(e.x-x,e.y-y)<5))continue;
      const terrain=tameTerrain(m,x,y,r);
      if(strict&&!wildSurfaceGround(m,r,x,y))continue;
      if(!wet){
        if(wetBank&&terrain!=='bank')continue;
        if((strict||n<22)&&!a.habitats.includes(terrain))continue;
        return {pos:raw,terrain};
      }
      for(const [dx,dy] of shoreSteps){
        const u=x+dx,v=y+dy,k=v*m.w+u;
        if(m.t[k]===4&&m.pal[m.b[k]]?.liquid!=='lava'&&!m.occ.has(k)&&!m.doorApproaches?.has(k))
          return {pos:[u,v],terrain:'shallows',water:true};
      }
    }
    // A random land sample often misses every shore in a rocky region.
    if(wet&&strict){
      const pos=forageSearch([cx,cy],120,(x,y)=>{
        const i=y*m.w+x;
        return m.t[i]===4&&m.reg[i]===r&&m.pal[m.b[i]]?.liquid!=='lava'&&
          !m.occ.has(i)&&!m.doorApproaches.has(i)&&shoreSteps.some(([dx,dy])=>
            wildSurfaceGround(m,r,x+dx,y+dy)&&forageClear(m,x+dx,y+dy));
      });
      if(pos)return {pos,terrain:'shallows',water:true};
    }
    return null;
  }
  const reidOatVerge=Geography.fromTownSurvey(1,351,902);
  const capitalSouthGate=Geography.fromTownSurvey(8,330,266);
  function forageInTown(m,x,y) {
    const i=y*m.w+x;
    return !!(Geography.inTown(x,y)||m.townPublic[i]||m.regionalGround?.has(i)||
      m.regionalTownNamed?.has(i)||m.publicVenueDistrict?.has(i)||
      m.districts.some(({box:[left,top,right,bottom]})=>x>=left&&x<=right&&y>=top&&y<=bottom));
  }
  function wildSurfaceGround(m,region,x,y,reachable=m.forageReach) {
    if(x<2||y<2||x>=m.w-2||y>=m.h-2)return false;
    const i=y*m.w+x;
    return m.reg[i]===region&&[0,1,5].includes(m.t[i])&&!m.solid[i]&&
      !m.doorApproaches.has(i)&&!forageInTown(m,x,y)&&!m.forageParcels.has(i)&&
      (reachable instanceof Set?reachable.has(i):!!reachable[i]);
  }
  function forageClear(m,x,y) {
    const cell=y*m.w+x, occupant=m.occ.get(cell);
    return !occupant||occupant.wander||['mon','corpse','companion','adventurer'].includes(occupant.kind);
  }
  function forageSearch([ax,ay],limit,suitable) {
    for(let radius=0;radius<=limit;radius++){
      for(let y=ay-radius;y<=ay+radius;y++){
        // Check every cell along the top and bottom, and just the ends of the other rows.
        const step=Math.abs(y-ay)===radius?1:2*radius;
        for(let x=ax-radius;x<=ax+radius;x+=step)if(suitable(x,y))return [x,y];
      }
    }
    return null;
  }
  function cropGround(region,id,x,y) {
    const m=world;
    if(!wildSurfaceGround(m,region,x,y)||!forageClear(m,x,y))return false;
    const legend=OutdoorEcology.landLegends['plant-'+id];
    if(legend?.terrain==='snow')return tameTerrain(m,x,y,region)==='snow';
    if(!/banks|pool|reed/i.test(Farm.crops[id]?.habitat||''))return true;
    for(let dy=-3;dy<=3;dy++)for(let dx=-3;dx<=3;dx++)if(m.t[(y+dy)*m.w+x+dx]===4)return true;
    return false;
  }
  function farmSite(region,id,previous,purpose,available=()=>true,reuse=false) {
    const m=world, species=Farm.animals[id];
    const choices=m.terr.filter(t=>t.r===region&&!t.camp&&!t.lair);
    if(species)return wildTameSite(m,region,species,choices);
    const suitable=(x,y)=>available(x,y)&&cropGround(region,id,x,y);
    if(purpose?.verge){
      const clean=(x,y)=>suitable(x,y)&&!m.keep[y*m.w+x]&&wildernessGround(m,x,y,region);
      if(reuse&&previous&&clean(...previous))return previous;
      return forageSearch(purpose.verge,4,clean);
    }
    if(purpose==='lesson'){
      const [x,y]=reidOatVerge;
      if(reuse&&previous&&Math.max(Math.abs(previous[0]-x),Math.abs(previous[1]-y))<=4&&suitable(...previous))return previous;
      return forageSearch(reidOatVerge,4,suitable);
    }
    if(reuse&&previous&&suitable(...previous))return previous;
    const fresh=(x,y)=>suitable(x,y)&&!m.keep[y*m.w+x]&&
      (!previous||x!==previous[0]||y!==previous[1]);
    for(let j=0;j<choices.length*2;j++){
      const t=choices[Math.floor(Math.random()*choices.length)];
      const pos=freeNear(m,t,t.rad||9,fresh);
      if(pos)return pos;
    }
    for(const t of choices){
      const pos=forageSearch([t.x,t.y],Math.max(12,t.rad||9),fresh);
      if(pos)return pos;
    }
    return forageSearch(TOWN[region],region===8?85:75,fresh);
  }
  function ecologyLandingReach([ax,ay],radius){
    const found=new Set(), queue=[];
    if(typeof BoatRoutes==='undefined')return found;
    const inside=(x,y)=>Math.max(Math.abs(x-ax),Math.abs(y-ay))<=radius;
    const visit=(x,y)=>{
      const i=y*world.w+x;
      if(found.has(i)||!inside(x,y)||!BoatRoutes.dry(world,x,y))return;
      found.add(i);queue.push([x,y]);
    };
    for(let y=ay-radius;y<=ay+radius;y++)for(let x=ax-radius;x<=ax+radius;x++){
      if(BoatRoutes.passable(world,x,y))for(const [lx,ly] of BoatRoutes.landings(world,x,y))visit(lx,ly);
    }
    for(let i=0;i<queue.length;i++)for(const [dx,dy] of [[0,1],[1,0],[0,-1],[-1,0]])
      visit(queue[i][0]+dx,queue[i][1]+dy);
    return found;
  }
  function ecologyGround(ground,region) {
    const m=world;
    const grounds=m.forageGrounds ||= new Map();
    if(grounds.has(ground))return grounds.get(ground);
    const offshore={c:'pier-skerry',i:'reed-cove',r:'black-sand-islet'};
    const dock=PersonalBoats.docks.find(row=>row.id===offshore[ground]);
    if(offshore[ground]&&!dock)return null;
    const water=m.sites.find(row=>row.kind==='fish'&&row.r===region);
    const anchor=dock?[dock.ox,dock.oy]:ground==='h'?reidOatVerge:
      ground==='a'?capitalSouthGate:water?[water.x,water.y]:TOWN[region];
    const radius=dock?5:ground==='h'?14:ground==='a'?24:32;
    const access=dock?ecologyLandingReach(anchor,radius):m.forageReach;
    const site={anchor,radius,access};
    grounds.set(ground,site);
    return site;
  }
  function ecologySite(region,key,previous,available,legend) {
    const [,ground]=key.split(':');
    const site=ecologyGround(ground,region);
    if(!site)return null;
    const {anchor,radius,access}=site;
    const suitable=(x,y)=>available(x,y)&&wildSurfaceGround(world,region,x,y,access)&&forageClear(world,x,y)&&
      (!legend||tameTerrain(world,x,y,region)===legend.terrain)&&
      (ground!=='h'||Math.hypot(x-reidOatVerge[0],y-reidOatVerge[1])>2);
    const movedGround=!!legend||ground==='h'||ground==='a';
    if(previous&&suitable(...previous)&&(!movedGround||
      Math.max(Math.abs(previous[0]-anchor[0]),Math.abs(previous[1]-anchor[1]))<=radius))return previous;
    const fresh=(x,y)=>{
      if(!suitable(x,y))return false;
      if(ground==='h')for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
        if(dx*dx+dy*dy<=4&&!available(x+dx,y+dy))return false;
      }
      return true;
    };
    return forageSearch(anchor,radius,fresh);
  }
  function plantGuideSite(region,entry,origin) {
    if(!world)return null;
    const live=world.ents.filter(e=>e.kind==='farmplant'&&e.r===region&&
      e.crop===(entry.native?entry.key:entry.id)&&!forageInTown(world,e.x,e.y));
    const distance=e=>(e.x-origin.x)**2+(e.y-origin.y)**2;
    if(live.length)return live.sort((a,b)=>distance(a)-distance(b))[0].pos;
    if(entry.native){
      const territories=world.terr.filter(t=>t.r===region&&!t.camp&&!t.lair).sort((a,b)=>distance(a)-distance(b));
      for(const t of territories){
        const pos=forageSearch([t.x,t.y],t.rad||9,(x,y)=>cropGround(region,entry.key,x,y));
        if(pos)return pos;
      }
    }
    const ground=entry.grounds?.find(code=>OutdoorEcology.routes[code]?.region===region);
    return ground?ecologySite(region,'ecology:'+ground,null,()=>true,entry.legend?.art?entry.legend:null):null;
  }
  function ecologyLayoutAudit(){
    if(!world||typeof BoatRoutes==='undefined'||typeof PersonalBoats==='undefined')return null;
    const reach=chartReachable(world), patches={}, waters={}, regionalWaters={}, boatWaters={}, namedWaters={}, boats=[];
    const reserved=new Set();
    for(const [ground,route] of Object.entries(OutdoorEcology.routes)){
      for(const category of ['fungus','plant']){
        if(!OutdoorEcology.land.some(row=>row.category===category&&row.grounds.includes(ground)))continue;
        const key='ecology:'+ground+':'+category+':0';
        const pos=ecologySite(route.region,key,null,(x,y)=>!reserved.has(x+','+y));
        if(pos)reserved.add(pos.join(','));
        patches[ground+':'+category]=pos;
      }
    }
    function water(actor,x,y,fid){
      const target={x,y,fid},row=OutdoorEcology.regionalWater(BoatRoutes.fishableWater(world,actor,target),target,world.sites);
      if(!row)return;
      const ground=OutdoorEcology.fishingGround(row,target);
      const evidence={...row,quota:OutdoorEcology.quota(row,target,world.sites)};
      if(fid&&evidence.quota===fid)namedWaters[fid]=evidence;
      if(!regionalWaters[row.region])regionalWaters[row.region]=evidence;
      if(ground&&!waters[ground])waters[ground]=evidence;
      if(ground&&row.access==='boat'&&!boatWaters[ground])boatWaters[ground]=evidence;
    }
    for(const e of world.ents.filter(e=>e.kind==='fish')){
      if(!e.castAt||!reach[e.castAt[1]*world.w+e.castAt[0]])continue;
      water({x:e.castAt[0],y:e.castAt[1]},e.x,e.y,e.fid);
    }
    // Include open, unnamed shoreline in each valid overland component.
    const {w,h,t}=world;
    for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
      const i=y*w+x;
      if(!reach[i]||t[i]===4||t[i-1]!==4&&t[i+1]!==4&&t[i-w]!==4&&t[i+w]!==4)continue;
      for(const [dx,dy] of fishingShoreOffsets)
        if(t[i+dy*w+dx]===4)water({x,y},x+dx,y+dy);
    }
    for(const dock of PersonalBoats.docks){
      const berth=BoatRoutes.berths(world,dock)[0];
      if(berth)boats.push({region:dock.region,berth});
    }
    for(const dock of PersonalBoats.docks){
      const berth=BoatRoutes.berths(world,dock)[0];
      if(berth)water({x:berth[0],y:berth[1],boatId:1},berth[0],berth[1]);
    }
    for(const ground of PersonalBoats.waters){
      for(let y=ground.y-ground.radius;y<=ground.y+ground.radius;y++)
        for(let x=ground.x-ground.radius;x<=ground.x+ground.radius;x++){
          if(BoatRoutes.passable(world,x,y)&&boats.some(boat=>boat.region===ground.region))
            water({x,y,boatId:1},x,y);
        }
    }
    const nativeCrops=Object.fromEntries(Object.entries(Farm.crops).map(([id,crop])=>[
      id,crop.regions.map(region=>farmSite(region,id)).find(pos=>pos&&reach[pos[1]*world.w+pos[0]])||null,
    ]));
    const species=Object.fromEntries(OutdoorEcology.entries.map(row=>{
      const sites=row.category==='fish'?(row.native?row.regions.map(region=>regionalWaters[region]):row.grounds.map(ground=>waters[ground])).filter(site=>site?.quota):
        row.native?[nativeCrops[row.key]].filter(Boolean):
        row.grounds.map(ground=>patches[ground+':'+row.category]).filter(Boolean);
      return [row.id,sites];
    }));
    const landLegends=Object.fromEntries(Object.entries(OutdoorEcology.landLegends).map(([id,legend])=>{
      const r=OutdoorEcology.routes[legend.ground].region;
      const pos=legend.native?plantGuideSite(r,OutdoorEcology.species(id),{x:TOWN[r][0],y:TOWN[r][1]}):
        ecologySite(r,'ecology:'+legend.ground,null,()=>true,legend.art?legend:null);
      return [id,{region:r,pos,habitat:legend.terrain,hint:legend.hint}];
    }));
    const legendaryCreatures=Object.fromEntries(['glasshorn','a30','marsh-boar','terrace-fox'].map(id=>{
      const animal=Farm.animals[id],r=animal.region;
      const sites=world.terr.filter(row=>row.r===r&&!row.camp&&!row.lair);
      const spot=wildTameSite(world,r,animal,sites);
      return [id,{region:r,spot,habitat:animal.habitat}];
    }));
    return {patches,waters,boatWaters,namedWaters,boats,species,landLegends,legendaryCreatures};
  }
  function refreshCaveWildlife(){
    const site=map?.ruralWildlifeSite;
    if(!site||!host.farmField||!P)return;
    const region=site.region||map.r;
    const specs=host.farmField(region,null,null,site);
    const active=new Set(specs.map(spec=>spec.life));
    map.ents=map.ents.filter(e=>e.kind!=='farmwild'||!e.farmEntity||active.has(e.life));
    for(const spec of specs){
      const existing=map.ents.find(e=>e.farmEntity&&e.life===spec.life);
      if(existing){existing.paid=spec.paid;continue;}
      const [x,y]=spec.pos;
      addEnt(map,{...spec,x,y,r:region,caveId:site.id,solid:0,farmEntity:true,spr:monSprite(spec.sprite,true)});
    }
  }
  function farmRefresh(){
    if(map?.ruralWildlifeSite)refreshCaveWildlife();
    if(map?.cave&&host.farmCave&&typeof CaveSites!=='undefined'){
      const state=caveState();
      if(state?.id){
        const specs=host.farmCave(caveEcologySites());
        const lives=new Set(specs.map(spec=>spec.life));
        map.ents=map.ents.filter(e=>e.kind!=='farmplant'||!e.caveId||!e.farmEntity||lives.has(e.life));
        const existing=new Set(map.ents.filter(e=>e.caveId&&e.farmEntity).map(e=>e.life));
        for(const spec of specs){
          if(!existing.has(spec.life))addEnt(map,{...spec,x:spec.pos[0],y:spec.pos[1],solid:0,farmEntity:true});
        }
        return;
      }
    }
    if(map!==world||!map||!P||!host.farmField||!curReg)return;
    const reserved=new Map();
    // Claim saved positions before moving any old node, so it cannot displace a legal neighbor.
    const saved=host.farmPatches?.()||{};
    const claim=(key,pos)=>{
      const cell=pos?.join(',');
      if(cell&&!reserved.has(cell))reserved.set(cell,key);
    };
    claim(FarmField.lessonOatsKey,reidOatVerge);
    claim(FarmField.lessonOatsKey,saved[FarmField.lessonOatsKey]?.pos);
    for(const [key,patch] of Object.entries(saved)){
      if(!key.startsWith('cave-forage:'))claim(key,patch?.pos);
    }
    const available=key=>(x,y)=>{
      const owner=reserved.get(x+','+y);
      return owner===undefined||owner===key;
    };
    const nearby=typeof PersonalBoats!=='undefined'&&PersonalBoats.docks.find(d=>Math.hypot(P.x-d.ox,P.y-d.oy)<=8);
    const regions=new Set([curReg,nearby?.region].filter(Boolean));
    const specs=[...regions].flatMap(region=>host.farmField(region,(r,id,prev,purpose,key,reuse)=>{
      const pos=farmSite(r,id,prev,purpose,available(key),reuse);
      if(key)claim(key,pos);
      return pos;
    }, (r,key,prev,legend)=>{
      const pos=ecologySite(r,key,prev,available(key),legend);
      claim(key,pos);
      return pos;
    }, null, (map.wilderness||[]).filter(t=>t.r===region&&t.type==='forage')).map(spec=>({...spec,r:region})));
    const byLife=new Map(specs.map(spec=>[spec.life,spec]));
    const existing=new Map();
    map.ents=map.ents.filter(e=>{
      if(!e.farmEntity||!regions.has(e.r))return true;
      const spec=byLife.get(e.life);
      if(!spec||!e.fieldHunt&&(e.x!==spec.pos[0]||e.y!==spec.pos[1])){
        if(e.kind==='farmplant'){
          e.depleted=true;
          const town=map.adventurerRegions?.[e.r];
          if(town)delete town.outings;
        }
        return false;
      }
      e.paid=spec.paid;
      e.young=spec.young;
      e.winterCoat=spec.winterCoat;
      existing.set(spec.life,e);
      return true;
    });
    for(const spec of specs){
      if(existing.has(spec.life))continue;
      if(spec.kind==='farmplant'&&map.adventurerRegions?.[spec.r])delete map.adventurerRegions[spec.r].outings;
      const [x,y]=spec.pos;
      addEnt(map,{...spec,x,y,solid:0,farmEntity:true,
        spr:spec.sprite&&!pastureHorse(spec)?monSprite(spec.sprite,true):null});
    }
    syncFarmParcels();
  }
  function startleFarmAnimal(e,dt){
    if(map!==world||locked||e.r!==curReg||!host.farmTamingSkill)return;
    const skill=host.farmTamingSkill();
    const required=Farm.animals[e.species].gate, distance=Math.hypot(e.x-P.fx,e.y-P.fy);
    if(e.tameFlight){
      const flight=e.tameFlight;
      if(skill>=required||distance>4&&flight.time>=1.2){
        e.tameFlight=null;e.fx=e.x;e.fy=e.y;return;
      }
      flight.time+=dt;
      const p=Math.min(1,Math.max(0,(flight.time-.18)/.65));
      const fx=e.x+(flight.x-e.x)*p,fy=e.y+(flight.y-e.y)*p;
      advanceGait(e,Math.hypot(fx-e.fx,fy-e.fy),true);e.fx=fx;e.fy=fy;
      return;
    }
    if(e.paid||skill>=required||distance>1.5||!farmOfferReach(e))return;
    const candidates=shoreSteps.map(([dx,dy])=>({dx,dy,d:Math.hypot(e.x+2*dx-P.fx,e.y+2*dy-P.fy)})).sort((a,b)=>b.d-a.d);
    let x=e.x,y=e.y;
    const canMove=(u,v)=>u>0&&u<map.w-1&&v>0&&v<map.h-1&&
      !map.occ.has(v*map.w+u)&&(e.water?map.t[v*map.w+u]===4:!map.solid[v*map.w+u]&&map.t[v*map.w+u]!==4);
    for(const {dx,dy} of candidates){
      if(!canMove(x+dx,y+dy))continue;
      faceActor(e,dx,dy);x+=dx;y+=dy;
      if(canMove(x+dx,y+dy)){x+=dx;y+=dy;}
      break;
    }
    e.tameFlight={x,y,time:0};
    const id = Effects.voiceId(e);
    if (id && !greeted.has(e)) { greeted.add(e); emit('animal', id); }
    host.farmStartle(e.name,required);
  }
  function syncFarmParcels(){
    estateSyncAnimals(world);
    const parcels=host.farmParcels?.();
    if(!parcels)return;
    const actual=new Map();
    for(const [homeId,parcel] of Object.entries(parcels)){
      const building=world.blds.find(b=>b.home?.id===homeId);
      if(!building)continue;
      for(const [cell,tile] of Object.entries(parcel.tiles)){
        const [ox,oy]=estatePlotOrigin(building.home),[u,v]=Estates.xy(cell),x=ox+u,y=oy+v;
        const i=y*world.w+x;
        if(x<2||y<2||x>=world.w-2||y>=world.h-2||world.reg[i]!==curReg||world.t[i]>1||!world.seen[i]||world.solid[i]||world.keep[i]||world.occ.has(i)||world.doorApproaches?.has(i))continue;
        const due=tile.crop&&Farm.chore(tile.crop);
        const tending=due&&tile.crop.elapsed>=due.at?due.kind:null;
        const stage=tile.crop?FarmArt.stage(tile.crop):0;
        actual.set(tile.id,{kind:'farmplot',homeId,cell,tileId:tile.id,x,y,r:curReg,solid:0,soil:tile.soil,greenhouse:tile.greenhouse,watered:(tile.crop?.care||0)>0,stage,tending,crop:tile.crop?.id,life:tile.crop?.life,
          name:tile.crop?Farm.crops[tile.crop.id].name:'Farm plot',ok:tile.crop||tile.soil==='tilled'?null:'pi_cabbage'});
      }
    }
    world.ents=world.ents.filter(e=>{
      if(e.kind!=='farmplot'||e.r!==curReg)return true;
      const spec=actual.get(e.tileId);
      if(!spec||spec.x!==e.x||spec.y!==e.y||spec.life!==e.life||spec.soil!==e.soil||spec.greenhouse!==e.greenhouse||spec.watered!==e.watered||spec.stage!==e.stage||spec.tending!==e.tending)return false;
      actual.delete(e.tileId);return true;
    });
    for(const spec of actual.values())addEnt(world,spec);
  }
  function fishingGuideWaters(region){
    if(!world)return [];
    const cached=world.fishingFieldLeads ||= new Map();
    if(cached.has(region))return cached.get(region);
    function water(site,context,target){
      const resolved=OutdoorEcology.regionalWater(context,target,world.sites);
      if(!resolved||resolved.region!==region)return null;
      const fid=OutdoorEcology.quota(resolved,target,world.sites);
      const named=!!target.fid&&target.fid===fid;
      const ground=fid?OutdoorEcology.fishingGround(resolved,{...target,fid:named?fid:undefined}):null;
      const {waterHabitat,depth}=context||{};
      if(!ground&&!named&&!waterHabitat)return null;
      return {...site,tile:[target.x,target.y],ground,named,access:resolved.access,region,waterHabitat,depth,stance:context.stance,
        bodyId:context.bodyId,groundId:context.groundId,openWater:context.openWater,waterTile:context.waterTile,
        boatRequired:!!FishingCatalog.habitats[waterHabitat]?.openWater};
    }
    const targets=world.ents.filter(e=>e.fid&&e.r===region&&e.castAt).map(e=>{
      const [x,y]=e.castAt;
      if(!world.forageReach[y*world.w+x])return null;
      const context=BoatRoutes.fishableWater(world,{x,y},e);
      const name=context?.name||e.name;
      return water({id:e.fid,x:e.x,y:e.y,name},context,e);
    }).filter(Boolean);
    const namedWaters=(world.waterLandmarks||[]).filter(site=>site.kind==='waterside'&&site.r===region);
    for(const site of namedWaters){
      const profiles=new Set();
      for(let y=site.y-5;y<=site.y+5;y++)for(let x=site.x-5;x<=site.x+5;x++){
        if(!world.forageReach[y*world.w+x])continue;
        for(const [dx,dy] of fishingShoreOffsets){
          const target={x:x+dx,y:y+dy};
          const context=BoatRoutes.fishableWater(world,{x,y},target);
          if(!context||context.name!==site.name)continue;
          const key=context.waterHabitat+':'+context.depth;
          if(profiles.has(key))continue;
          const clue=water({id:site.id,x,y,name:site.name,charted:true},context,target);
          if(clue){profiles.add(key);targets.push(clue);}
        }
      }
    }
    const docks=PersonalBoats.launchDocks||PersonalBoats.docks;
    if(docks.some(dock=>dock.region===region&&BoatRoutes.berths(world,dock).length)){
      for(const site of PersonalBoats.waters.filter(s=>s.region===region)){
        // Use the water tile reached by a hull rather than the chart's landfall marker.
        const name=site.id.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase());
        let destination;
        forageSearch([site.x,site.y],site.radius,(x,y)=>{
          if(!BoatRoutes.passable(world,x,y))return false;
          const target={x,y}, context=BoatRoutes.fishableWater(world,{x,y,boatId:'guide'},target);
          if(context?.groundId!==site.id)return false;
          destination=water({id:site.id,x,y,name},context,target);
          return !!destination;
        });
        if(destination)targets.push(destination);
      }
    }
    cached.set(region,targets);
    return targets;
  }
  function farmRange(regions,earlier=false){
    if(!world)return '';
    const [width,height]=earlier?[768,1152]:[world.w,world.h];
    const scale=Math.max(3,Math.ceil(Math.max(width,height)/384));
    const c=mk(Math.ceil(width/scale),Math.ceil(height/scale)), g=c.getContext('2d');
    const colors=new Set(regions);
    for(let y=0;y<height;y+=scale)for(let x=0;x<width;x+=scale){
      const i=y*world.w+x, water=earlier?Geography.surveyedWater(x,y):world.t[i]===4;
      const region=earlier?Geography.surveyedRegion(x,y):world.reg[i];
      g.fillStyle=water?'#172f3b':colors.has(region)?'#d2af69':'#495b55';
      g.fillRect(x/scale,y/scale,1,1);
    }
    return c.toDataURL();
  }
  let frameCapture = null,peakCreatureMs=null;
  let deliveredFrames=0, completedSteps=0, completedDraws=0, stalls=0, wakes=0;
  function crashState(){
    // Nominal RGBA pixels of loaded scene sheets, sampled only on request.
    let sceneBytes=0, scenePending=0;
    if(typeof IMG!=='undefined'){
      for(const {im,ok,failed} of Object.values(IMG)){
        if(ok)sceneBytes+=im.naturalWidth*im.naturalHeight*4;
        else if(!failed)scenePending++;
      }
    }
    const counters=typeof canvasTotals==='undefined'?null:canvasTotals;
    const buildingBuilds=typeof TallyportArchitecture==='undefined'?null:TallyportArchitecture.stats(true).builds;
    const region=typeof regionalCacheStats==='undefined'?null:regionalCacheStats();
    return {running,peakCreatureMs,moving:!!P?.moving,queued:!!raf,pending:!!map?.pending,fadePct:Math.round(fade*100),
      terrainBuilds:counters?.terrainBuilds,terrainFallbacks:counters?.terrainFallbacks,
      regionalBuilds:region?region.builds+region.surfaceBuilds:null,
      canvasAllocs:counters?.canvasAllocs,canvasAllocBytes:counters?.canvasAllocBytes,buildingBuilds,
      callbacks:deliveredFrames,steps:completedSteps,draws:completedDraws,stalls,wakes,sceneBytes,scenePending,
      worldW:cv?.width,worldH:cv?.height,overlayW:ov?.width,overlayH:ov?.height};
  }
  const frameCaptureLimit = 3600;
  function frameEnvironment() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;' +
      'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    wrap.append(probe);
    const style = getComputedStyle(probe);
    const safeArea = [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].map(parseFloat);
    probe.remove();
    const viewport=window.visualViewport;
    return { viewport: [viewport?.width ?? innerWidth, viewport?.height ?? innerHeight],
      safeArea, insets: { ...viewportInsets }, dpr: window.devicePixelRatio,
      world: [cv.width, cv.height], overlay: [ov.width, ov.height], zoom,
      standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true };
  }
  function startFrameCapture() {
    frameCapture = { start: frameEnvironment(), intervals: [], previous: null, interruptions: 0 };
  }
  function interruptFrameCapture() {
    if (frameCapture?.previous != null) {
      frameCapture.previous = null;
      frameCapture.interruptions++;
    }
  }
  function recordFrame(ts) {
    if (document.hidden) { interruptFrameCapture(); return; }
    const sample = frameCapture;
    if (sample.previous !== null) sample.intervals.push(ts - sample.previous);
    sample.previous = ts;
  }
  function finishFrameCapture() {
    const sample = frameCapture;
    frameCapture = null;
    if (!sample) return null;
    const sorted = sample.intervals.slice().sort((a, b) => a - b);
    const percentile = p => sorted.length ? Math.round(sorted[Math.ceil(p * sorted.length) - 1] * 10) / 10 : null;
    return { version: 1, build: document.querySelector('meta[name="brasswake-release"]')?.content,
      start: sample.start, end: frameEnvironment(), samples: sorted.length,
      limit: frameCaptureLimit, interruptions: sample.interruptions, medianMs: percentile(.5), p95Ms: percentile(.95),
      worstMs: percentile(1), over50Ms: sorted.filter(ms => ms > 50).length,
      intervalsMs: sample.intervals.map(ms => Math.round(ms * 10) / 10) };
  }
  // Never replay a partially completed step. Repaint the current state once,
  // then require a successful full frame before another automatic recovery.
  let repaintNeeded=false, frameFailed=false, lostSince=null, displayPaused=false;
  let pausedPaint=false,retryDisplay=false;
  const lostCanvases=new Set();
  // Reuse a single callback until cancellation. A late delivery from the old
  // generation must not clear the new handle or start a second simulation.
  let sceneLoop=newSceneLoop();
  function newSceneLoop(){
    return function loop(ts){
      if(loop===sceneLoop)runSceneFrame(ts);
    };
  }
  function discardSceneFrame(){
    if(raf)cancelAnimationFrame(raf);
    raf=0;
    sceneLoop=newSceneLoop();
  }
  function queueSceneFrame(){
    if(!raf && !document.hidden && !displayPaused && (running||pausedPaint))
      raf=requestAnimationFrame(sceneLoop);
  }
  // Observe delivery independently of rAF. A busy frame can delay this timer
  // too, so require a quiet interval after the last observed progress.
  let observedFrames=0, quietSince=0, repairingStall=false;
  function checkSceneLoop(){
    const now=performance.now();
    if(observedFrames!==deliveredFrames||!running||document.hidden||displayPaused||!map||!P||map.pending){
      observedFrames=deliveredFrames;
      quietSince=now;
      return;
    }
    if(now-quietSince<2000)return;
    if(!wrap.clientWidth||!wrap.clientHeight){quietSince=now;return;}
    stalls++;
    host.recovery?.('stall');
    if(frameFailed){pauseAfterFailure();return;}
    frameFailed=repairingStall=true;
    clearSceneControls();
    wakeSceneDisplay();
  }
  // Returning from the Home Screen can leave a stale animation handle or
  // an empty backing store. Repair even a paused backdrop, without a step.
  function wakeSceneDisplay(){
    discardSceneFrame();
    if(document.hidden||!P||!map||displayPaused)return;
    quietSince=last=performance.now();
    repaintNeeded=pausedPaint=true;
    queueSceneFrame();
  }
  function displayLost(){
    return lostCanvases.size>0 || cx.isContextLost?.() || ox.isContextLost?.();
  }
  function watchSceneContexts() {
    window.setInterval(checkSceneLoop,1000);
    document.addEventListener('visibilitychange',wakeSceneDisplay);
    window.addEventListener('pageshow',wakeSceneDisplay);
    watchCanvas(cv);
    watchCanvas(ov);
  }
  function watchCanvas(canvas){
    // Prevent WebKit's compatibility click from retargeting a world touch.
    canvas.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
    canvas.addEventListener('contextlost',()=>{
      if(canvas!==cv&&canvas!==ov)return;
      if(!lostCanvases.size)lostSince=performance.now();
      lostCanvases.add(canvas);
      repaintNeeded=pausedPaint=true;
      clearSceneControls();
      host.recovery?.('contextlost');
      queueSceneFrame();
    });
    canvas.addEventListener('contextrestored',()=>{
      if(lostCanvases.delete(canvas)){
        host.recovery?.('contextrestored');
        if(!lostCanvases.size)wakeSceneDisplay();
      }
    });
  }
  // A permanently lost context cannot be recovered by drawing to it again.
  // Allocate only the failed surface on explicit retry, keeping all game state.
  function replaceLostDisplay(){
    for(const old of [cv,ov]){
      const ground=old===cv,context=ground?cx:ox;
      if(!lostCanvases.has(old)&&!context.isContextLost?.()&&!(ground&&retryDisplay))continue;
      const next=mk(1,1),brush=next.getContext('2d');
      if(!brush)throw new Error('The display is unavailable. Try again.');
      next.className=old.className;
      watchCanvas(next);
      old.replaceWith(next);
      if(ground){cv=next;cx=brush;}
      else {ov=next;ox=brush;}
      lostCanvases.delete(old);
      old.width=old.height=0;
      depth=null;
      repaintNeeded=true;
      host.recovery?.('replaced');
    }
  }
  function repaintScene() {
    // A failed draw can leave clips, blend modes and unmatched saves behind.
    for(const context of [cx,ox]) {
      if(context.reset)context.reset();
      else context.canvas.width=context.canvas.width;
    }
    depth=null;
    draw();
    verifyDisplay();
    repaintNeeded=false;
  }
  // The world starts with an opaque fill. Read one pixel only at entry or
  // after recovery so a silently discarded draw cannot count as a good frame.
  function verifyDisplay(){
    if(displayLost()||!cv.width||!cv.height||!ov.width||!ov.height)
      throw new Error('The display is unavailable. Try again.');
    if(!cx.getImageData(cv.width>>1,cv.height>>1,1,1).data[3]){
      retryDisplay=true;
      throw new Error('The display is unavailable. Try again.');
    }
    retryDisplay=false;
  }
  function paintArrival() {
    if(!map||!P||map.pending)throw new Error('The scene is not ready. Try again.');
    if(!wrap.clientWidth||!wrap.clientHeight)throw new Error('The display is unavailable. Try again.');
    if(displayPaused||retryDisplay)replaceLostDisplay();
    if(displayLost()){
      displayPaused=true;
      throw new Error('The display is unavailable. Try again.');
    }
    try {
      size(false);
      if(repaintNeeded)repaintScene();
      else {draw();verifyDisplay();}
      repairingStall=frameFailed=pausedPaint=displayPaused=false;
      lostSince=null;
    } catch(error) {
      repaintNeeded=true;
      throw error;
    }
  }
  function pauseAfterFailure() {
    discardSceneFrame();
    pause();
    displayPaused=true;
    pausedPaint=false;
    repairingStall=frameFailed=false;
    host.recovery?.('paused');
  }
  function runSceneFrame(ts) {
    deliveredFrames++;
    raf=0;
    if(document.hidden||displayPaused||(!running&&!pausedPaint)||!map||!P)return;
    try {
      if(displayLost()){
        if(lostSince==null){lostSince=ts;clearSceneControls();host.recovery?.('contextlost');}
        repaintNeeded=pausedPaint=true;
        if(ts-lostSince>=1500)pauseAfterFailure();
        else queueSceneFrame();
        return;
      }
      lostSince=null;
      const onlyPaint=!running;
      pausedPaint=false;
      if(repaintNeeded) {
        if(!size(false))return; // ResizeObserver will wake a hidden stage.
        last=ts;
        repaintScene();
        if(repairingStall){
          repairingStall=false;
          wakes++;
          host.recovery?.('wake');
        }
        if(onlyPaint)frameFailed=false;
      } else if(onlyPaint){
        draw();
        frameFailed=false;
      } else {
        advanceFrame(ts);
        frameFailed=false;
      }
    } catch(error) {
      const persistent=frameFailed||repaintNeeded;
      frameFailed=repaintNeeded=true;
      host.recovery?.('frame');
      if(persistent)pauseAfterFailure();
      else pausedPaint=true;
    }
    // A combat tick can open live loot, pausing and resuming the scene
    // before this frame ends. Reuse the callback already queued by resume.
    queueSceneFrame();
  }
  function advanceFrame(ts) {
    if(typeof fieldLab!=='undefined' && fieldLab)CrashLab.frame(ts);
    if(frameCapture && frameCapture.intervals.length < frameCaptureLimit)recordFrame(ts);
    const elapsed=Math.max(0,(ts-last)/1000||0);
    last=ts;
    if(ts>=farmRefreshAt){farmRefreshAt=ts+1000;farmRefresh();}
    // Town rendering can miss a refresh while building a cold raster. Give
    // active movement up to one extra simulation step to recover that time.
    const movingInTown=elapsed>.05&&map===world&&!map.pending&&!document.hidden&&
      (P.path.length||heldKeys.size||joy?.pointer!=null)&&inputAvailable()&&
      (Geography.inTown(P.x,P.y)||map.townPublic[P.y*map.w+P.x]||
        map.publicVenueDistrict?.has(P.y*map.w+P.x)||map.landmarkCells?.get(P.y*map.w+P.x)?.measured);
    const frameMap=map,framePlayer=P, x=P?.fx, y=P?.fy;
    const travelIntent=!!(P&&inputAvailable()&&(P.tx!=null||P.path.length||heldKeys.size||joy?.pointer!=null));
    const firstStep=Math.min(.05,elapsed);
    step(firstStep);
    completedSteps++;
    const moving=travelIntent&&directedStep&&map===frameMap&&P===framePlayer&&!map.ship;
    const mayWalk=moving&&!P.boatId&&!isSwimming();
    let travelled=moving?CareerContracts.walkingSeconds(P.fx-x,P.fy-y,firstStep):0;
    let walked=mayWalk?travelled:0;
    let simulated=firstStep;
    if(movingInTown&&map===frameMap&&P===framePlayer&&inputAvailable()){
      const x2=P.fx,y2=P.fy,secondStep=Math.min(.05,elapsed-.05);
      simulated+=secondStep;
      step(secondStep);
      completedSteps++;
      if(moving&&directedStep&&P===framePlayer&&map===frameMap){
        const seconds=CareerContracts.walkingSeconds(P.fx-x2,P.fy-y2,secondStep);
        travelled+=seconds;
        if(mayWalk&&!P.boatId&&!isSwimming())walked+=seconds;
      }
    }
    if(elapsed<.5){
      const continuous=P===framePlayer&&map===frameMap&&!document.hidden;
      if(continuous&&travelled)host.calendarTrackTraversal?.(CareerContracts.travelTime(elapsed,simulated,travelled));
      host.farmTick?.(elapsed,travelIntent,continuous?CareerContracts.travelTime(elapsed,simulated,walked):0);
    }
    draw();
  }
  const cameraZoom=Object.freeze({min:115,max:200});
  const cameraLimit=value=>clamp(value,cameraZoom.min/100,cameraZoom.max/100);
  const preferredZoom=h=>cameraLimit(h.cameraDefault?.() ?? cameraZoom.min/100);
  let cameraScale=cameraZoom.min/100,cameraCenter=[0,0],cameraShift=[0,0],cameraDrawTime=0,wheelZoomUntil=0,pinch=null;
  function resetCameraZoom() {
    cameraScale=preferredZoom(host);
    cameraShift=[0,0];
    pinch=null;
    wheelZoomUntil=0;
    size();
  }
  function lessonZoom(w,h) {
    const [a,b]=lessonFrame.actors, dx=a.fx-b.fx, dy=a.fy-b.fy;
    const width=w-viewportInsets.left-viewportInsets.right;
    const height=h-viewportInsets.top-Math.max(inset,viewportInsets.bottom);
    return Math.max(1.35,Math.min(4.25,width/(Math.abs(dx-dy)*T+46),height/(Math.abs(dx+dy)*T/2+62)));
  }
  function size(schedule=true) {
    if (!wrap) return false;
    const width = wrap.clientWidth, height = wrap.clientHeight;
    // Match the task column to the actual map inset, including a landscape cutout.
    const minimap=miniCanvas?.parentElement;
    if(minimap?.offsetWidth)locationLeft=minimap.offsetLeft+minimap.offsetWidth+8;
    if (!width || !height) return false;
    const nextZoom = lessonFrame ? lessonZoom(width, height) : (width >= 1100 ? 3 : 2) * cameraScale * (P?.venueFloor?.type==='tower' ? .72 : 1);
    const nextDpr = Math.min(3, window.devicePixelRatio || 1);
    const nextW=FieldProjection.span(width,nextZoom,nextDpr), nextH=FieldProjection.span(height,nextZoom,nextDpr);
    const overlayW = Math.round(width * nextDpr), overlayH = Math.round(height * nextDpr);
    if (zoom === nextZoom && vw === nextW && vh === nextH && dpr === nextDpr &&
        cv.width === nextW*K && cv.height === nextH*K &&
        ov.width === overlayW && ov.height === overlayH) {
      if(schedule&&repaintNeeded&&map&&P){pausedPaint=true;queueSceneFrame();}
      return true;
    }
    quietSince=performance.now();
    dpr = nextDpr; zoom = nextZoom; vw = nextW; vh = nextH;
    if (cv.width !== vw * K) cv.width = vw * K;
    if (cv.height !== vh * K) cv.height = vh * K;
    cv.style.transform='';
    cv.style.transformOrigin='';
    cv.style.width = vw * zoom + 'px';
    cv.style.height = vh * zoom + 'px';
    if (ov.width !== overlayW) ov.width = overlayW;
    if (ov.height !== overlayH) ov.height = overlayH;
    cx.imageSmoothingEnabled = false;
    if (!lightCv) lightCv = mk(vw, vh);
    if (lightCv.width !== vw) lightCv.width = vw;
    if (lightCv.height !== vh) lightCv.height = vh;
    if(schedule&&map&&P){pausedPaint=true;queueSceneFrame();}
    return true;
  }

  /* ---------- public ---------- */
  function init(el, h) {
    depth=null;
    el.classList.add('world-scene');
    boatControls=document.createElement('div');
    boatControls.className='boat-controls';
    el.append(boatControls);
    host = h; cameraScale=preferredZoom(h); wrap = el; cv = mk(1, 1); ov = mk(1, 1); cv.className = 'game'; ov.className = 'over'; el.prepend(ov); el.prepend(cv); cx = cv.getContext('2d'); ox = ov.getContext('2d');
    watchSceneContexts();
    document.fonts?.addEventListener('loadingdone',fieldCaptions.clear);
    document.addEventListener('visibilitychange', interruptFrameCapture);
    miniCanvas = el.querySelector('#minimap canvas');
    miniContext = miniCanvas?.getContext('2d');
    locationLabel=document.createElement('span');
    locationLabel.className='world-location';
    locationName=document.createElement('span');
    pursuitBadge=document.createElement('span');
    pursuitBadge.className='world-pursuit';
    pursuitBadge.textContent='Being chased';
    pursuitBadge.hidden=locationLabel.hidden=true;
    locationLabel.append(locationName,pursuitBadge);
    el.append(locationLabel);
    combatPlateLayer=document.createElement('div');combatPlateLayer.id='combat-nameplates';el.prepend(combatPlateLayer);
    npcLabelLayer=document.createElement('div');npcLabelLayer.id='npc-nameplates';el.append(npcLabelLayer);
    murdererTauntLabel=document.createElement('div');
    murdererTauntLabel.id='npc-murderer-taunt';
    murdererTauntLabel.setAttribute('role','status');
    npcLabelLayer.append(murdererTauntLabel);
    initSceneControls(el);
    initFishingControls(el);
    const body=el.querySelector('#world-contact');
    const startPress=e=>({id:e.pointerId,x:e.clientX,y:e.clientY,at:performance.now(),moved:false});
    const moved=(press,e)=>Math.hypot(press.x-e.clientX,press.y-e.clientY)>12;
    const shortPress=(press,e)=>!press.moved&&!moved(press,e)&&performance.now()-press.at<500;
    let pressedBody,worldPress;
    body.addEventListener('pointerdown', e => {
      const hit=el.ownerDocument.elementFromPoint(e.clientX,e.clientY);
      // Chromium can target a nearby button and shift its later click inside
      // that button. Keep the original canvas touch and its coordinates.
      pressedBody={...startPress(e),target:near,
        mouseLauncher:e.isTrusted&&e.pointerType==='mouse'&&e.isPrimary&&e.button===0&&body.contains(hit),
        adjustedCanvas:e.pointerType==='touch'&&(hit===cv||hit===ov)};
    });
    window.addEventListener('pointermove',e=>{
      if(pressedBody?.id===e.pointerId)pressedBody.moved ||= moved(pressedBody,e);
      if(worldPress?.id===e.pointerId)worldPress.moved ||= moved(worldPress,e);
    });
    body.addEventListener('pointercancel',()=>{pressedBody=null;});
    body.addEventListener('click', event => {
      const press=pressedBody;
      pressedBody=null;
      if(!near || (event.detail && (near!==press?.target || !shortPress(press,event))))return;
      const rect=cv.getBoundingClientRect();
      if(event.detail){
        const target=near, adjusted=press.adjustedCanvas;
        const activate=()=>tapAt((adjusted?press.x:event.clientX)-rect.left,
          (adjusted?press.y:event.clientY)-rect.top,adjusted?null:target);
        // WebKit does not necessarily focus the button on a native mouse click.
        if(press.mouseLauncher&&event.isTrusted&&(!event.pointerType||event.pointerType==='mouse')&&
            host.withWorldContactLauncher)host.withWorldContactLauncher(body,target,activate);
        else activate();
      }
      else act();
    });
    let placementPointer=null;
    const placeAtPointer=e=>{
      const rect=cv.getBoundingClientRect();
      const px=e.clientX-rect.left,py=e.clientY-rect.top;
      tapAt(px,py);
    };
    const handlesFishingPointer=initWorldPinch(el,placeAtPointer,event=>{
      const bounds=cv.getBoundingClientRect();
      return fishingTargetAtPoint(event.clientX-bounds.left,event.clientY-bounds.top,
        event.target.closest?.('#world-contact')?near:null,true);
    },(target,inspect)=>{
      const water=(inspect?fishingInspectableAt:fishingAttemptAt)(target.x,target.y);
      if(!interactionAvailable()||!water||water.boatId!==target.boatId||
        !inspect&&water.patchId!==target.patchId)return;
      // A drifting vessel may cross a tile during the gesture. Keep the same
      // target and hull, and let this fresh water query enforce actual reach.
      if(!water.boatId&&String(water.stance)!==String(target.stance))return;
      castInScene(water,inspect);
    });
    el.addEventListener('pointerdown', e => {
      if (e.button !== 0 || handlesFishingPointer(e.pointerId) || (e.target !== ov && e.target !== cv)) return;
      if(e.pointerType==='touch'&&!GHOST?.kind)return;
      if(!GHOST?.kind){worldPress=startPress(e);return;}
      if(GHOST?.kind){
        if(placementPointer!==null)return;
        placementPointer=e.pointerId;
        el.setPointerCapture(e.pointerId);
      }
      placeAtPointer(e);
    });
    el.addEventListener('pointermove', e=>{
      if(e.pointerId===placementPointer&&GHOST){placeAtPointer(e);return;}
      if(e.pointerType==='touch'||(e.target!==ov&&e.target!==cv)){fieldPlotHover=null;return;}
      const rect=cv.getBoundingClientRect();
      fieldPlotHover=[e.clientX-rect.left,e.clientY-rect.top];
    });
    el.addEventListener('pointerleave',()=>{fieldPlotHover=null;});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])
      el.addEventListener(event,e=>{
        if(event==='pointercancel')fieldPlotHover=null;
        if(worldPress?.id===e.pointerId){
          const press=worldPress;worldPress=null;
          if(event==='pointerup' && !GHOST?.kind && shortPress(press,e) && (e.target===ov||e.target===cv))placeAtPointer(e);
        }
        if(e.pointerId!==placementPointer)return;
        placementPointer=null;
      });
    window.addEventListener('resize', size);
    new ResizeObserver(size).observe(wrap);
  }
  function place(x,y,onBoat=false,waterRestore=false){
    near=null;
    labelTargets=[];
    renderCombatPlates([]);
    selectedNpc=null;
    npcLabels.clear();
    murdererTaunt=null;
    if(murdererTauntLabel)murdererTauntLabel.textContent='';
    npcLabelLayer?.replaceChildren(murdererTauntLabel);
    if(map.marketDrawbridge)[x,y]=restoreMarketBridge(map,x,y,onBoat);
    const usable=(xx,yy)=>!playerBlocked(xx,yy,waterRestore)&&landmarkStepClear(map,xx,yy,xx,yy)&&
      DungeonDiagonal.fixtureClear(map.layout,xx,yy,xx,yy)&&
      !buildingFloorHit(map,null,xx,yy,xx,yy,Movement.radius)&&householdStepClear(xx,yy);
    // An older position can now overlap a newly placed wall or fitting.
    if(map&&!onBoat&&!usable(x,y)){
      let best=null;
      for(let radius=1;radius<16&&!best;radius++)
        for(let dy=-radius;dy<=radius&&!best;dy++)
          for(let dx=-radius;dx<=radius;dx++){
            const xx=x+dx,yy=y+dy,i=yy*map.w+xx;
            if(usable(xx,yy)&&(!map.seen||map.seen[i])){
              best=[xx,yy];
              break;
            }
          }
      if(best)[x,y]=best;
    }
    P={x,y,fx:x,fy:y,dir:'f',path:[],walk:0,wd:0,spr:heroArt()};
  }
  let SHOWB = false;
  function go(m, x, y, resumeBoat=null, waterRestore=false) { endPilgrimageBout(false);endPilgrimageWatch(false);clearPilgrimageAmbient();if(P?.boatId){if(!resumeBoat&&P.boatOwner===host.activeBoat?.())host.boatOccupy(null);P.boatId=null;P.boatOwner=null;boatGuide=null;} adventurersChangingScene(m,x,y); if(host.relocated)host.relocated(); clearSceneControls(); if(P){const deck=P.venueFloor?.type==='tower';P.venueFloor=null;if(deck)size();P.venueSteps=null;} if(map){map.creatureFlights=[];map.creatureTarget=null;} map = m; visualNorth=null; place(x, y, !!resumeBoat, waterRestore); clearEnvironment(); if(resumeBoat){boatPlace(x,y,resumeBoat.id);P.d8=resumeBoat.heading;} updateDojo(); discoverServices(); if(!m.dungeon && !m.cave && !m.venue && host.revealSurface)host.revealSurface(P.x,P.y); fade = 1; parts = []; clearAmbientWildlife(); anims = []; floats = []; slashes = []; shots = []; bars = []; locked = false; curReg = m.dungeon ? m.r : (m.reg[y * m.w + x] || 1); curB = m.dungeon ? m.r : (m.b[y * m.w + x] || curReg); curT = null; ambNow = m.pal[curB].amb; need(curReg); if (!m.ship) host.entered(curReg); if (AD && !packs(curReg).every(have)) { m.pending = true; const t = setTimeout(() => { m.pending = false; }, 5000); Promise.all(packs(curReg).map(n => img(n).p)).then(() => { clearTimeout(t); m.pending = false; if (P) P.spr = heroArt(); }); } banner = null; }
  function load(pos, r, restorePilot=false) {
    // Start one nonblocking atlas decode with the first scene, never on a hot
    // frame or terrain invalidation. The legacy sheet is already preloaded.
    if(typeof CombatVisuals!=='undefined'&&typeof img==='function')img(CombatVisuals.sheet,true,false);
    if (!world) { resetCameraZoom(); world = genWorld(); }
    const fleet=restorePilot?boatFleet():[];
    let boatsMoved=restorePilot&&BoatRoutes.repairFleet(world,fleet);
    const resume=restorePilot&&host.activeBoat?.();
    if(resume&&BoatRoutes.boatPosition(world,resume))go(world,resume.x,resume.y,resume);
    else{
      if(resume){
        if(resume.trip&&!resume.charterId){
          pos=recoveryBank(resume);
          PersonalBoats.stow(resume);
        }
        host.boatOccupy(null);boatsMoved=true;
      }
      const savedIsland=restorePilot&&pos&&Geography.lakeIslandAt(...pos);
      // A v10 character saved on the old mainland can now overlap an island.
      // A real visitor has an inland skiff tied to the same island.
      const islandVisit=savedIsland&&allHulls().some(boat=>boat.bodyId==='central-lake'&&
        BoatRoutes.landings(world,boat.x,boat.y).some(at=>Geography.lakeIslandAt(...at)===savedIsland));
      const footing = restorePilot && host.savedWaterFooting?.();
      if(restorePilot&&Array.isArray(pos)&&!host.blackwakeKnown?.()&&(resume||footing)){
        const [sx,sy]=pos.map(Math.round);
        if(world.blackwake?.original.get(sy*world.w+sx)?.tile===4){
          const shore=shorelineRing(world,[sx,sy],(x,y)=>{
            const i=y*world.w+x;
            return !world.blackwake.original.has(i)&&world.seen[i]&&chartRouteOpen(world,x,y);
          });
          pos=shore||null;
        }
      }
      const sample = footing && pos && WaterLocomotion.sample(world,...pos,{});
      const savedMode=savedWaterMode(pos,sample,footing);
      const restoreWater=!!sample && sample.ice!=='hole' && footing===footingFor(savedMode,sample);
      const p=restoreWater ? pos.map(Math.round) : safePosition(r==='dock'?world.spots.dock:pos,r,!!savedIsland&&!islandVisit,restorePilot);
      go(world,p[0],p[1],null,restoreWater);
      if(restoreWater && P.x===p[0] && P.y===p[1]){
        const [x,y]=pos;
        if(Movement.clear(x,y,playerMovementTile) && playerMovementClear(P.fx,P.fy,x,y)){
          P.fx=x; P.fy=y;
        }
        const mode=waterMode(P.fx,P.fy,!!host.mounted?.(),waterFoot,footing==='swim'||footing==='wade');
        P.swim=mode==='swim';
        P.wading=mode==='wade'||mode==='ride-water';
        P.waterRide=mode==='ride-water';
        host.waterFooting?.(footingFor(mode,waterFoot));
      }else if(footing==='underpass'&&pos&&Math.round(pos[0])===P.x&&Math.round(pos[1])===P.y&&world.bridgePassages?.has(P.y*world.w+P.x)){
        P.underBridge=world.bridgePassages.get(P.y*world.w+P.x);
      }else host.waterFooting?.(null);
    }
    syncFieldTravelers();
    trim();
    return boatsMoved;
  }
  function dungeonReturn(r,back,strict=false){
    if(!world)world=genWorld();
    const entry=world.surfaceEntrances.get(r);
    if(entry){
      const [x,y]=entry.entrance.landing;
      for(const [a,b] of [[x,y],[x-1,y],[x+1,y],entry.entrance.approach]){
        const cell=b*WW+a;
        if(a>0&&b>0&&a<world.w-1&&b<world.h-1&&(!strict||world.seen[cell])&&
          !world.solid[cell]&&world.t[cell]!==4&&!world.occ.has(cell)&&
          landmarkStepClear(world,a,b,a,b))return [a,b];
      }
      return strict?null:entry.entrance.approach;
    }
    if(strict)return null;
    const land=world.spots['dun'+r];
    const cell=back?.[1]*WW+back?.[0], occupant=world.occ.get(cell);
    const usable=Array.isArray(back)&&back.length===2&&back.every(Number.isInteger)
      && back[0]>1&&back[1]>1&&back[0]<WW-1&&back[1]<WH-1
      && !world.solid[cell]&&world.t[cell]!==4&&world.seen[cell]&&(!occupant||actorFootprint(occupant))
      && landmarkStepClear(world,back[0],back[1],back[0],back[1]);
    return usable?back:land||back;
  }
  function safePosition(pos, r, leaveIsland=false, restoring=false) {
    if (!world) world = genWorld();
    r = r > 0 && r <= 8 ? r : pos && Geography.region(pos[0], pos[1]) || 1;
    const free = (x, y) => x > 1 && y > 1 && x < WW - 1 && y < WH - 1 && !world.solid[y * WW + x]
      && landmarkStepClear(world,x,y,x,y) && !pilgrimageGroundCover(world,x,y) && world.t[y * WW + x] !== 4 && world.seen[y * WW + x] && (!world.occ.has(y * WW + x)||actorFootprint(world.occ.get(y * WW + x)))
      && (!restoring||!world.venueRoofs.get(y*WW+x)?.shopFittings||!buildingFloorHit(world,null,x,y,x,y,Movement.radius));
    if(Array.isArray(pos)&&pos.length===2&&pos.every(Number.isFinite)){
      const [px,py]=pos.map(Math.round), key=py*world.w+px;
      if(leaveIsland||world.freshwater?.has(key)&&!free(px,py)){
        const landmass=Geography.landmass(px,py);
        const bank=shorelineRing(world,pos,(x,y)=>free(x,y)&&!Geography.lakeIslandAt(x,y)&&Geography.landmass(x,y)===landmass);
        if(bank)return bank;
      }
    }
    const find = (p, radius) => {
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
      const x = Math.round(p[0]), y = Math.round(p[1]);
      for (let d = 0; d <= radius; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++)
        if ((Math.abs(dx) === d || Math.abs(dy) === d) && free(x + dx, y + dy)) return [x + dx, y + dy];
      return null;
    };
    if(Array.isArray(pos)&&pos.length===2){
      const x=Math.round(pos[0]),y=Math.round(pos[1]),b=world.landmarkCells?.get(y*WW+x);
      if(b&&!free(x,y)){
        const {outside}=b.plan.doors[0], landing=find([b.x+outside.x,b.y+outside.y],1);
        if(landing)return landing;
      }
      if(restoring&&Number.isFinite(x)&&Number.isFinite(y)&&!free(x,y)){
        // A blocked street or stand should return to public ground, even if
        // the nearest empty tile happens to be inside another building.
        const pitch=world.pilgrimageCells?.get(y*WW+x);
        if(pitch?.approach&&free(...pitch.approach))return pitch.approach.slice();
        const at=TownPosition.street(r,x,y,(u,v)=>free(u,v)&&
          !world.landmarkCells?.has(v*WW+u)&&!world.estates?.building.has(v*WW+u),6);
        if(at)return at;
      }
    }
    return find(pos, 24) || find(townArrival(r), 80) || find(world.spots.dock, 80);
  }
  function enterDungeon(r, options) { const m = genDungeon(r, options), at=options && options.pos || m.entry; go(m, Math.round(at[0]), Math.round(at[1])); if(m.layout.diagonal&&P.x===Math.round(at[0])&&P.y===Math.round(at[1])){[P.fx,P.fy]=at;} dungeonReveal(m,P.x,P.y); }
  function retireTamed(e){
    if(!e.wildSpecies||e.dead||e.kind!=='mon'||map!==world)return;
    const i=e.y*map.w+e.x;
    if(map.occ.get(i)===e)map.occ.delete(i);
    e.dead=1;e.hidden=true;e.solid=0;e.wander=0;
    map.ents=map.ents.filter(v=>v!==e);
    (map.respawn||=[]).push({t:240,node:false,terr:e.terr,slot:e.slot});
  }
  function kill(e, delay) { if (!map) return; { const o = e.y * map.w + e.x; if (map.occ.get(o) === e) map.occ.delete(o); } e.dying = 1; e.wander = 0; if (e.terr && (e.kind === 'mon' || e.kind === 'node')) (map.respawn = map.respawn || []).push({ t: delay || respT(e.terr, e.kind === 'node'), node: e.kind === 'node', terr: e.terr }); }
  // respawn in minutes, UO style: camps 2.5-5 min, lair guards 8 min, lair leaders 15 min, ore and herbs 4 min
  const respT = (t, node) => node ? 240 : t.lead ? 900 : t.lair ? 480 : 150 + Math.random() * 150;
  function emptied(e) { if (!e) return; e.loot = {}; e.decay = Math.min(e.decay || 90, 90); e.sub = 'Picked clean'; e.empty = 1; }
  /* ---------- player homes ---------- */
  const HOMEC = {};
  function hexRgb(h) { const n = parseInt(String(h).slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function homeSpr(o) {
    const h=o.home, key=[h.blueprint,o.w,o.h,h.shape,h.mat,h.wall,h.roof,artVer].join('|');
    if(HOMEC[key])return HOMEC[key];
    const sprite=architectureHome(o)||
      building(o.w,o.h,{wall:h.wall,roof:h.roof},7+h.shape*31+h.mat,null);
    HOMEC[key]=sprite;
    const keys=Object.keys(HOMEC);
    if(keys.length>64)delete HOMEC[keys[0]];
    return sprite;
  }
  function houseGround(m,x,y,w,h,occupants,player){
    if(!Number.isInteger(x)||!Number.isInteger(y))return 'edge';
    for(let yy=y-5;yy<=y+h+1;yy++)for(let xx=x-1;xx<=x+w;xx++){
      if(xx<2||yy<2||xx>=m.w-2||yy>=m.h-2)return 'edge';
      if(Geography.inTown(xx,yy,4))return 'town';
      const i=yy*m.w+xx;
      if(m.solid[i]||m.keep[i]||m.t[i]>1||!m.seen[i]||occupants&&m.occ.has(i))return 'ground';
      if(player&&P?.x===xx&&P.y===yy)return 'you';
    }
    return null;
  }
  function homeFits(x, y, w, h) { const m = world; if (!m) return 'nomap'; if (map !== world) return 'inside';
    for(let yy=y-2;yy<y+h+2;yy++)for(let xx=x-2;xx<x+w+2;xx++)if(m.pilgrimageCells?.has(yy*m.w+xx))return 'ground';
    for (const [xx, yy] of [[x - 2, y - 2], [x + w + 2, y - 2], [x - 2, y + h + 2], [x + w + 2, y + h + 2]]) if (Geography.inTown(xx, yy, 3) || m.districts.some(d => xx >= d.box[0] && xx <= d.box[2] && yy >= d.box[1] && yy <= d.box[3])) return 'town';
    const blocked=houseGround(m,x,y,w,h,true,true);
    if(blocked)return blocked;
    for (const b of m.blds) if (x < b.x + b.w + 2 && x + w + 2 > b.x && y < b.y + b.h + 2 && y + h + 2 > b.y) return 'ground';
    const dx = x + (w >> 1), dy = y + h; if (!P) return null; const solid0 = m.solid.slice(); for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) m.solid[yy * m.w + xx] = 1; const seen = reach(m, [[P.x, P.y]]); m.solid.set(solid0); return seen[dy * m.w + dx] ? null : 'path'; }
  function addHome(h) { const m = world; if (!m || m.blds.some(b => b.home && b.home.id === h.id)) return; const { x, y, w, h: hh } = h;
    estateRemoveScenery(m,h);
    const r = m.reg[y * m.w + x] || 1;
    const o = { x, y, w, h: hh, slot: 'home', home: h, r:h.layout===2?Estates.plan(h.blueprint).style:r, by: (y + hh) * T - 1 };
    if(m.blackwake?.housingCells.has(y*m.w+x))o.blackwake=true;
    estateReserveFoundation(m,o);
    if(h.layout===2)estateBuilding(m,o);
    else for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + w; xx++) m.solid[yy * m.w + xx] = 1;
    m.fieldScenery=null;
    m.blds.push(o); m.lights.push({ x: x + w / 2, y: y + hh - .6, r: 22, c: 1, hid: h.id });
    const ext=h.blueprint?0:legacyRearRows(o); o.ext = []; for (let yy = y - 1; yy >= y - ext; yy--) for (let xx = x; xx < x + w; xx++) { if (yy < 1) continue; const i = yy * m.w + xx; if (m.solid[i] || m.occ.has(i)) continue; m.solid[i] = 1; o.ext.push(i); }
    const dx=x+estateDoorOffset(h);
    addEnt(m, { kind: 'myhome', x:dx, y:y+hh, r, hid:h.id, name:h.name||'Your home', sub:'Your house', solid:0, ok:h.pad?'pi_tpad':null });
    estateAddInstallations(m,h);
    if (m.seen&&!h.blueprint) { const sn = reach(m, [[dx, y + hh]]); for (let i = 0; i < sn.length; i++) if (sn[i]) m.seen[i] = 1; } }
  function dropHome(id) {
    const m=world, k=m?.blds.findIndex(b=>b.home?.id===id)??-1;
    if(k<0)return;
    const o=m.blds[k];
    estateDropInstallations(m,o.home);
    for(let y=o.y;y<o.y+o.h;y++)for(let x=o.x;x<o.x+o.w;x++){
      const i=y*m.w+x;
      m.solid[i]=0;
      m.estates.building.delete(i);
    }
    for(const i of o.ext||[])m.solid[i]=0;
    estateReleaseScenery(m,o);
    for(const v of o.estateStairs||[]){
      m.venues.delete(v.id);
      m.venueStairs.delete(v.stair.y*m.w+v.stair.x);
      if(v.stairEdges){
        const side=v.stairEdges[0]<v.stair.x-.5?-1:1;
        m.wideVenueStairs.delete(v.stair.y*m.w+v.stair.x+side);
      }
    }
    if(o.foundation)for(let y=o.y-1;y<=o.y+o.h;y++)for(let x=o.x-1;x<=o.x+o.w;x++){
      const i=y*m.w+x;
      if(m.landmarkCells.get(i)===o)m.landmarkCells.delete(i);
      const remaining=m.landmarkProximity.get(i)?.filter(b=>b!==o);
      if(remaining?.length)m.landmarkProximity.set(i,remaining);
      else m.landmarkProximity.delete(i);
    }
    m.fieldScenery=null;
    m.blds.splice(k,1);
    m.lights=m.lights.filter(l=>l.hid!==id);
    m.ents=m.ents.filter(e=>e.hid!==id||!['myhome','estateinterior'].includes(e.kind));
  }
  function clearHomes() { if (!world) return; cartographyAtlas(null); for (const b of world.blds.filter(b => b.home)) dropHome(b.home.id);
    for(const [i,s] of estateMap(world).removed){
      world.o[i]=s.scenery;world.fo[i]=s.forest;world.solid[i]=s.solid;
      estateRedraw(world,Estates.cell(i%world.w,Math.floor(i/world.w)));
    }
    estateMap(world).removed.clear();
  }
  function restoreHomes(homes,onMove) {
    if (!world) world = genWorld();
    clearHomes();
    let changed=false;
    const previousEstates=[];
    const fixed=[], affected=[];
    for(const h of Array.isArray(homes)?homes:[]){
      (shorelineEstateNeedsMove(world,h)?affected:fixed).push(h);
    }
    for (const h of [...fixed,...affected]) {
      if(h?.blueprint){
        if(Estates.validHome(h,world.w,world.h)){
          if(affected.includes(h)){
            const moved=relocateShorelineEstate(world,h);
            if(!moved)continue;
            changed=true;
            onMove?.(h,...moved);
          }
          addHome(h);
          if(!h.layout)previousEstates.push(h);
        }
        continue;
      }
      if (!h || typeof h !== 'object' || !Number.isInteger(h.w) || !Number.isInteger(h.h) || h.w < 1 || h.w > 6 || h.h < 1 || h.h > 4) continue;
      const valid=(x,y,occupants=false)=>!houseGround(world,x,y,h.w,h.h,occupants,false);
      if(affected.includes(h)){
        const moved=relocateShorelineEstate(world,h);
        if(!moved)continue;
        changed=true;
        onMove?.(h,...moved);
      }
      if (!valid(h.x, h.y)) {
        const r = Number.isInteger(h.r) && h.r >= 1 && h.r <= 8 ? h.r : Geography.region(h.x, h.y) || 1;
        const t = TOWN[r], origin = Number.isInteger(h.x) && Number.isInteger(h.y) && h.x >= 0 && h.x < WW && h.y >= 0 && h.y < WH ? [h.x,h.y] : t;
        let at = null;
        for (const c of [origin, t]) {
          if (at) break;
          for (let d = 0; d < 300 && !at; d++) for (let dy = -d; dy <= d && !at; dy++) {
            // Top/bottom rows span the whole edge; interior rows need only
            // their endpoints. Visit the complete ring without its interior.
            const step = Math.abs(dy) === d ? 1 : 2 * d;
            for (let dx = -d; dx <= d; dx += step) {
              const x = c[0] + dx, y = c[1] + dy;
              const proposed={...h,x,y};
              if (Geography.region(x, y) === r && valid(x, y, true) && !shorelineEstateNeedsMove(world,proposed)) { at = [x, y]; break; }
            }
          }
        }
        if (!at) throw new Error('No safe house placement in region ' + r);
        h.x = at[0]; h.y = at[1]; h.r = r; changed = true;
      }
      addHome(h);
    }
    for(const h of previousEstates){
      const blueprint=Estates.plan(h.blueprint);
      if(!EstateArt.walkIn?.[blueprint.id])continue;
      const {x,y}=h;
      const quote=estateFits({kind:'upgrade',blueprint,home:h,x,y},true);
      if(quote.why||quote.price)continue;
      dropHome(h.id);
      Object.assign(h,{w:blueprint.w,h:blueprint.h,layout:2});
      addHome(h);
      changed=true;
    }
    return changed;
  }
  function homeDoor(id) {
    const o=world?.blds.find(b=>b.home?.id===id);
    return o?[o.x+estateDoorOffset(o.home),o.y+o.h+Number(!o.walkInEstate)]:null;
  }
  let GHOST = null;
  function ghost(o) { GHOST = o; if (o && P && o.x == null) { o.x = P.x - (o.w >> 1); o.y = P.y - o.h - 2; }
    if (o?.kind){o.quote=estateFits(o);o.why=o.quote.why;}
    else if(o)o.why=homeFits(o.x,o.y,o.w,o.h);
    return o;
  }
  // Tamsin waits at the next stop on the first day’s walk.
  let GUIDE = null;
  function guidePut(x, y, o) {
    const m=world;
    if(!m)return null;
    const free=(a,b)=>{
      const i=b*m.w+a;
      return a>1&&b>1&&a<m.w-2&&b<m.h-2&&!m.solid[i]&&m.t[i]!==4&&!m.occ.has(i)&&
        m.venueRoofs.get(i)?.slot!=='dojo';
    };
    let at = null; for (let d = 0; d < 6 && !at; d++) for (let dy = -d; dy <= d && !at; dy++) for (let dx = -d; dx <= d; dx++) if ((Math.abs(dx) === d || Math.abs(dy) === d) && free(x + dx, y + dy) && !(P && P.x === x + dx && P.y === y + dy)) { at = [x + dx, y + dy]; break; }
    if (!at) return GUIDE; if (!GUIDE || !m.ents.includes(GUIDE)) { GUIDE = addEnt(m, Object.assign({ kind: 'guide', solid: 0, x: at[0], y: at[1], r: 1, name: 'Tamsin', sub: 'Deckhand, the Marigold', ak: AD && AD.chars.country ? AD.chars.country.fisher2 : null, pt: AD && AD.faces ? AD.faces.fisher : undefined }, o || {})); GUIDE.spr = folkSprite(GUIDE.ak, 'Tamsin', { hat: '#2e3a4a', top: '#3a5a6a' }); return GUIDE; }
    const k = GUIDE.y * m.w + GUIDE.x; if (m.occ.get(k) === GUIDE) m.occ.delete(k); GUIDE.x = at[0]; GUIDE.y = at[1]; GUIDE.fx = at[0]; GUIDE.fy = at[1]; GUIDE.tx = null; return GUIDE; }
  function leadWalk(e,dt,walk,distance) {
    const [tx,ty]=walk.at;
    const facePlayer=()=>{
      const dx=P.fx-e.fx,dy=P.fy-e.fy;
      if (Math.abs(dx)+Math.abs(dy)>.05)
        e.dir=Math.abs(dx)>Math.abs(dy)?dirOf(dx,0):dirOf(0,dy);
      e.walk=0;
    };
    // Only the guide moves. Wait within sight, including when rounding a corner.
    if (e.tx==null) {
      if (distance>2.3 || walk.wait) {
        if (distance>5) e.detour=true;
        facePlayer();
        return;
      }
      if (e.detour && distance<2.4) {e.detour=false;host.walkBack?.();}
      const left=Math.abs(tx-e.x)+Math.abs(ty-e.y);
      if (left<=1 || left<=3 && e.noRoute) {
        facePlayer();
        if (Math.hypot(P.fx-tx,P.fy-ty)<=3.1) host.walkStop(walk.role);
        return;
      }
      const free=(x,y)=>!blocked(x,y,e) && world.t[y*world.w+x]!==4 &&
        !world.venueRoofs.has(y*world.w+x);
      if (e.road!==walk.role || !e.path?.length || !free(...e.path[0])) {
        e.repath=(e.repath||0)-dt;
        if (e.road===walk.role && e.repath>0) {facePlayer();return;}
        e.road=walk.role;
        e.repath=.25;
        // A free tile across a railing still needs a walkable approach.
        e.path=Companion.route([e.x,e.y],walk.at,free,16000,1,playerMovementClear,world);
        if (!e.path.length) e.path=Companion.route([e.x,e.y],walk.at,free,16000,3,playerMovementClear,world);
        e.noRoute=!e.path.length;
        if (e.noRoute) {facePlayer();return;}
      }
      const [x,y]=e.path[0];
      if (e.dir!==dirOf(x-e.x,y-e.y) && distance>1.8) {facePlayer();return;}
      e.path.shift();
      e.dir=dirOf(x-e.x,y-e.y);
      e.tx=x;e.ty=y;
    }
    if (blocked(e.tx,e.ty,e)) {
      e.tx=null;e.path=null;e.fx=e.x;e.fy=e.y;facePlayer();return;
    }
    const dx=e.tx-e.fx,dy=e.ty-e.fy,n=Math.hypot(dx,dy),step=WALK*dt;
    advanceGait(e,Math.min(n,step),false);
    e.walk=(e.walk||0)+dt*9*WALK_SCALE;
    if (n<=step) {e.fx=e.x=e.tx;e.fy=e.y=e.ty;e.tx=null;}
    else {e.fx+=dx/n*step;e.fy+=dy/n*step;}
  }
  function guideStep(dt) {
    if (!GUIDE || map !== world || currentDojo() || P.venueFloor || P.venueSteps || locked || !host.guideActive || !host.guideActive()) return;
    const e = GUIDE, d = Math.hypot(e.fx-P.fx,e.fy-P.fy);
    const walk=host.walkTarget?.();
    if (walk) return leadWalk(e,dt,walk,d);
    if (d < 1.8 && e.tx == null) { e.walk=0; return; }
    e.repath = (e.repath || 0) - dt;
    if (e.tx == null && e.repath <= 0) {
      e.repath=.35;
      const path = Companion.route([e.x,e.y],[P.x,P.y],(x,y)=>!blocked(x,y,e)&&world.venueRoofs.get(y*world.w+x)?.slot!=='dojo');
      if (path.length) { const p=path[0];e.dir=dirOf(p[0]-e.x,p[1]-e.y);e.tx=p[0];e.ty=p[1]; }
    }
    if (e.tx != null) {
      if (blocked(e.tx,e.ty,e)) {e.tx=null;return;}
      const dx=e.tx-e.fx,dy=e.ty-e.fy,n=Math.hypot(dx,dy),running=d>4,speed=(running?5.4*RUN_SCALE:2.5*WALK_SCALE)*dt;
      advanceGait(e,Math.min(n,speed),running);e.walk=(e.walk||0)+dt*9*(running?RUN_SCALE:WALK_SCALE);
      if(n<=speed){e.fx=e.x=e.tx;e.fy=e.y=e.ty;e.tx=null;e.repath=0;}
      else{e.fx+=dx/n*speed;e.fy+=dy/n*speed;}
    }
  }
  // Share the normal public-path walk and interaction rules with other people.
  // These travelers are non-blocking and never replace an adventurer or a vendor.
  function syncFieldTravelers() {
    if(!world||map!==world||!host.fieldTravel)return;
    const state=host.fieldTravel();
    if(!state)return;
    const town=world.reidLessonActor;
    if(town&&!!town.hidden!==state.departed){
      const i=town.y*world.w+town.x;
      if(state.departed&&world.occ.get(i)===town)world.occ.delete(i);
      town.hidden=state.departed;
      town.atLessonPier=false;
      town.tx=null;
      if(!town.hidden){
        const [x,y]=forageSearch(town.lessonHome,6,(x,y)=>!world.occ.has(y*world.w+x)&&!world.solid[y*world.w+x])||town.lessonHome;
        sit(world,town,x,y);town.fx=x;town.fy=y;
      }
    }
    function place(person,origin,radius,remote=false){
      const r=person.r;
      const pos=forageSearch(origin,radius,(x,y)=>{
        const i=y*world.w+x;
        return world.reg[i]===r&&!world.solid[i]&&!world.occ.has(i)&&fieldVisitorSpace(world,x,y)&&
          (person.island?Geography.lakeIslandAt(x,y)?.name===person.island&&world.t[i]!==4:
            world.forageReach[i]&&(publicNpcGround(world,person,i)||remote&&wildSurfaceGround(world,r,x,y)))&&
          !world.ents.some(other=>other.fieldId&&Math.hypot(x-other.x,y-other.y)<6);
      });
      if(!pos)return null;
      const [x,y]=pos;
      return addEnt(world,{...person,x,y,kind:'folk',solid:0,wander:3,t:1,roam:[x-14,y-14,x+14,y+14]});
    }
    if(!world.fieldResidents){
      world.fieldResidents=[];
      for(let r=1;r<=8;r++){
        const [cx,cy]=TOWN[r];
        for(const [i,person] of FieldTravelers.residents(r).entries()){
          const shore=world.ents.find(e=>e.r===r&&e.fid&&e.castAt)?.castAt;
          const targets=[shore||[cx+30,cy],[cx-25,cy+19],[cx,cy-32]];
          const e=place(person,targets[i],30,true)||place(person,TOWN[r],70,true);
          if(e)world.fieldResidents.push(e);
        }
      }
    }
    if(world.fieldRoute===state.key)return;
    world.fieldRoute=state.key;
    if(world.travelingReid){
      world.ents=world.ents.filter(e=>e!==world.travelingReid);
      world.travelingReid=null;
    }
    if(!state.route||!state.departed)return;
    const {region:r,index}=state.route;
    const spots=world.terr.filter(t=>t.r===r&&!t.camp&&!t.lair&&Math.hypot(t.x-TOWN[r][0],t.y-TOWN[r][1])>55);
    const islands=Geography.lakeIslands.filter(site=>site.region===r);
    if(islands.length&&index%3===0){
      const site=islands[index%islands.length];
      spots.splice(index%(spots.length+1),0,{x:site.at[0],y:site.at[1],island:site.name});
    }
    for(let n=0;n<spots.length;n++){
      const t=spots[(index+n)%spots.length];
      const guest=place({fieldId:'reid',name:'Reid Wagner',sub:'Traveling naturalist',r,island:t.island},[t.x,t.y],15,true);
      if(guest){guest.npcLook=town?.npcLook||guest.npcLook;world.travelingReid=guest;break;}
    }
  }

  // Construct anchors only from dated observations or identified report regions.
  // A previously heard bird gets a coarse cell, never a singer's exact perch.
  function fieldRange(book,id,entry,info,draw){
    const m=world;
    if(!m)return [];
    if(!draw){
      const sites=[],covered=new Set();
      if(book==='birds')return info.cells.map(c=>({r:c.region,at:[c.x+12,c.y+12]}));
      for(let i=info.events.length-1;i>=0;i--){
        const {site,access}=info.events[i],{region:r,x,y}=site;
        if(site.space!=='world'||x>=m.w||y>=m.h)continue;
        const group=[r,Math.floor(x/10),Math.floor(y/10),access].join(',');
        if(covered.has(group))continue;
        covered.add(group);
        sites.push({r,at:[Math.round(x),Math.round(y)],access});
      }
      for(const r of new Set(info.notes.map(n=>n.region))){
        if(sites.some(s=>s.r===r))continue;
        const anchors=fieldSites(book,id,entry,r,true);
        for(const site of anchors.slice(0,info.notes.filter(n=>n.region===r).length>1?1:3))
          sites.push({...site,r,estimate:true});
      }
      return sites;
    }
    const {g,bounds:[left,top,right,bottom],sites}=draw;
    const cells=new Set();
    for(const site of sites){
        const {at:[cx,cy],r}=site;
        const radius=site.estimate?22:12;
        if(cx+radius<left||cy+radius<top||cx-radius>=right||cy-radius>=bottom)continue;
        const strength=site.estimate?.24:.43;
        if(book==='birds'){
          g.globalAlpha=.18;
          g.fillRect(cx-12,cy-12,24,24);
          g.fillRect(cx-10,cy-10,20,20);
          continue;
        }
        const ground=entry.grounds?.find(code=>OutdoorEcology.routes[code]?.region===r);
        const plot=book==='plants'&&!entry.native&&ground&&ecologyGround(ground,r);
        for(let y=Math.max(top,cy-radius);y<Math.min(bottom,cy+radius);y++)
          for(let x=Math.max(left,cx-radius);x<Math.min(right,cx+radius);x++){
          const i=y*m.w+x;
          if(cells.has(i)||x<3||y<3||x>=m.w-3||y>=m.h-3||(x-cx)**2+(y-cy)**2>radius**2)continue;
          let valid=false;
          if(book==='fishing'){
            if(m.t[i]!==4)continue;
            const profile=BoatRoutes.waterProfile(m,x,y);
            valid=profile?.region===r&&profile.patchReachable&&
              (site.waterHabitat?profile.habitat===site.waterHabitat:entry.waterHabitats?.includes(profile.habitat));
            if(valid&&FishingHabitats.entry(entry.key)){
              const water=site.access==='boat'?BoatRoutes.fishableWater(m,{x:x+1,y,boatId:1,hull:'offshore-boat'},{x,y}):
                {...profile,access:'shore',waterTile:[x,y]};
              valid=FishingHabitats.waterMatches(entry.key,water)&&(water.access!=='shore'||profile.bank<=BoatRoutes.SHORE_CAST_RANGE);
            }
          }else if(book==='plants'){
            valid=entry.native?cropGround(r,entry.key,x,y):!!plot&&wildSurfaceGround(m,r,x,y,plot.access)&&
              (!entry.legend?.art||tameTerrain(m,x,y,r)===entry.legend.terrain);
          }else{
            valid=entry.pose==='water'?m.t[i]===4&&shoreSteps.some(([dx,dy])=>wildSurfaceGround(m,r,x+dx,y+dy)):
              id==='a11'?m.forageReach[i]&&!m.solid[i]&&m.t[i]!==4:
              wildSurfaceGround(m,r,x,y)&&(entry.habitats?.includes(tameTerrain(m,x,y,r))||
                WildernessSpecies.get(id)&&WildernessPopulation.matches(WildernessSpecies.get(id),r,WildernessPopulation.habitat(m,x,y)));
          }
          if(valid){
            cells.add(i);
            g.globalAlpha=(x-cx)**2+(y-cy)**2>(radius-2)**2?strength*.55:strength;
            g.fillRect(x,y,1,1);
          }
        }
    }
  }
  function legendWaters(entry,r){
    const rule=FishingHabitats.entry(entry.key);
    if(!rule||!rule.regions.includes(r))return [];
    const cache=world.legendWaters??=new Map(),key=entry.key+':'+r;
    if(cache.has(key))return cache.get(key);
    const result=[],seen=new Set();
    function accept(context,name){
      if(!context||context.region!==r||!entry.waterHabitats.includes(context.waterHabitat)||
         !FishingHabitats.waterMatches(entry.key,context)||
         context.depth!=='deep'&&entry.layers.every(layer=>layer==='deep'))return;
      const identity=context.bodyId+':'+context.waterHabitat;
      if(seen.has(identity))return;
      seen.add(identity);
      const [x,y]=context.stance;
      result.push({...context,id:context.groundId,at:context.waterTile,name,x,y});
    }
    if(rule.bodies){
      if(!world.guideBanks){
        const banks=world.guideBanks=new Map();
        Geography.forEachFreshwater((x,y,water)=>{
          if(!water||water.bank>BoatRoutes.SHORE_CAST_RANGE)return;
          const k=water.region+':'+water.bodyId;
          if(!banks.has(k))banks.set(k,[]);
          banks.get(k).push({x,y,water});
        });
      }
      for(const body of rule.bodies)for(const {x,y,water} of world.guideBanks.get(r+':'+body)||[]){
        if(!entry.waterHabitats.includes(water.habitat)||seen.has(body+':'+water.habitat))continue;
        for(const [dx,dy] of fishingShoreOffsets){
          const u=x+dx,v=y+dy;
          if(!world.forageReach[v*world.w+u])continue;
          const context=BoatRoutes.fishableWater(world,{x:u,y:v},{x,y});
          if(context){accept(context,water.name);break;}
        }
      }
    }else{
      const targets=rule.bounds?[{x:rule.bounds[0],y:rule.bounds[1],radius:rule.bounds[2],id:'Highwatch outer shelf'}]:
        PersonalBoats.waters.filter(w=>rule.sites?.includes(w.id));
      for(const t of targets){
        forageSearch([t.x,t.y],t.radius,(x,y)=>{
          const context=BoatRoutes.fishableWater(world,{x:x+1,y,hull:'offshore-boat',boatId:1},{x,y});
          accept(context,t.id.replaceAll('-',' '));return result.length>0;
        });
      }
    }
    cache.set(key,result);return result;
  }
  function fieldSites(book,id,entry,r,reportOnly=false){
    if(!world||!entry||!TOWN[r])return [];
    if(book==='fishing'){
      if(FishingHabitats.entry(entry.key))return legendWaters(entry,r);
      return fishingGuideWaters(r).filter(w=>FieldJournal.fishingClue(entry,r,[w],w))
        .map(w=>({...w,at:w.tile||[w.x,w.y]}));
    }
    if(book==='plants'){
      const p=plantGuideSite(r,entry,{x:TOWN[r][0],y:TOWN[r][1]});
      return p?[{at:p,x:p[0],y:p[1]}]:[];
    }
    const species=WildernessSpecies.get(id);
    if(!reportOnly&&species?.site)return world.wilderness.filter(t=>t.wildSite&&t.tpl===species.id&&t.r===r).map(({x,y})=>({x,y,at:[x,y]}));
    if(!reportOnly&&species?.surface&&species.ready){
      const range=world.wilderness.filter(t=>t.r===r&&t.tpl&&WildernessSpecies.canonical(t.tpl)===species.id);
      if(range.length)return range.slice(0,6).map(({x,y})=>({x,y,at:[x,y]}));
    }
    const live=reportOnly?[]:world.ents.filter(e=>(e.kind==='farmwild'||e.kind==='fieldcat')&&e.r===r&&e.species===id&&!e.dead);
    if(live.length)return live.map(e=>({at:[e.x,e.y],x:e.x,y:e.y}));
    if(entry.region!==r||!entry.habitats)return [];
    const anchors=world.terr.filter(t=>t.r===r&&!t.camp&&!t.lair);
    for(const t of anchors){
      const p=forageSearch([t.x,t.y],t.rad||9,(x,y)=>wildSurfaceGround(world,r,x,y)&&
        (entry.pose==='water'?shoreSteps.some(([dx,dy])=>world.t[(y+dy)*world.w+x+dx]===4):
        entry.habitats.includes(tameTerrain(world,x,y,r))));
      if(p)return [{at:p,x:p[0],y:p[1]}];
    }
    return [];
  }
  function reidLessonStep(dt) {
    if(map!==world || locked || currentDojo() || P.venueFloor || P.venueSteps)return;
    const e=world.reidLessonActor, pier=world.spots.piercast||world.spots.pierfish;
    if(!e || !pier||e.hidden)return;
    const distance=Math.hypot(P.fx-pier[0],P.fy-pier[1]);
    const atPier=host.reidAtPier?.();
    if(atPier && distance<=7)e.lessonPlayerAtPier=true;
    if(!atPier)e.lessonPlayerAtPier=false;
    if(atPier && e.lessonPlayerAtPier && distance>9 && !host.fishingBlocking?.() && host.reidLeftPier?.()){
      e.lessonPlayerAtPier=false;
      return;
    }
    const escorting=host.reidEscorting?.();
    const goal=atPier && distance<=5 ? pier : escorting ? [P.x,P.y] : atPier?pier:e.lessonHome;
    e.atLessonPier=!!atPier && Math.hypot(e.fx-pier[0],e.fy-pier[1])<=3;
    e.sub=atPier?'Fishing lesson':escorting?'Walking with you':'Town square';
    if(e.busy)return;
    if(e.tx==null){
      const reach=escorting||atPier?2:0;
      const gap=Math.abs(e.x-goal[0])+Math.abs(e.y-goal[1]);
      if(gap<=reach){e.lessonPath=null;return;}
      const free=(x,y)=>!blocked(x,y,e)&&world.t[y*world.w+x]!==4;
      // Reuse the remaining route until the player moves or an obstacle changes.
      if(!e.lessonPath?.length || !free(...e.lessonPath[0]) ||
          Math.abs(goal[0]-e.lessonGoal[0])+Math.abs(goal[1]-e.lessonGoal[1])>2){
        if((e.lessonRepath=(e.lessonRepath||0)-dt)>0)return;
        e.lessonRepath=.4;
        e.lessonGoal=goal;
        e.lessonPath=Companion.route([e.x,e.y],goal,free,gap>30?16000:4096,reach,playerMovementClear,world);
        if(!e.lessonPath.length)return;
      }
      const [x,y]=e.lessonPath.shift();
      faceActor(e,x-e.x,y-e.y);
      e.tx=x;e.ty=y;
    }
    if(blocked(e.tx,e.ty,e)){e.lessonPath=null;e.tx=null;e.fx=e.x;e.fy=e.y;return;}
    const running=escorting&&Math.hypot(P.fx-e.fx,P.fy-e.fy)>4;
    const dx=e.tx-e.fx,dy=e.ty-e.fy,length=Math.hypot(dx,dy),speed=(running?5.4*RUN_SCALE:3.2*WALK_SCALE)*dt;
    advanceGait(e,Math.min(length,speed),running);
    if(length<=speed){
      sit(map,e,e.tx,e.ty);e.fx=e.x;e.fy=e.y;e.tx=null;e.lessonRepath=0;
    }else{e.fx+=dx/length*speed;e.fy+=dy/length*speed;}
  }
  function guideOff() { const m = world; if (!m || !GUIDE) return; const k = GUIDE.y * m.w + GUIDE.x; if (m.occ.get(k) === GUIDE) m.occ.delete(k); const i = m.ents.indexOf(GUIDE); if (i >= 0) m.ents.splice(i, 1); GUIDE = null; }
  function remains(x, y, loot, secs, name) { if (!map) return null; const e = { kind: 'corpse', x, y, fx: x, fy: y, r: map.dungeon ? map.r : (map.reg[y * map.w + x] || 1), dead: 1, mine: 1, name: name || 'Your body', sub: 'What you were carrying', loot, decay: secs, spr: heroArt(), solid: 0 }; map.ents.push(e); return e; }
  function corpse(e, loot) {
    if (!map || !e || e.dead) return;
    FX.defeat(e);
    // The body is the defeat cue. Keep the guided gull and ambiguous families clear.
    if (CreatureLoot.identity(e) !== 'b102' && Effects.leavesMark(e))
      slashes.push({ x: e.x, y: e.y, t: 0, groundMark: true, d: .32 });
    { const o = e.y * map.w + e.x; if (map.occ.get(o) === e) map.occ.delete(o); } e.solid = 0; e.kind = 'corpse'; e.dead = 1; e.fallenAt=performance.now();e.wander = 0; e.busy = 0; e.alert = 0; e.agg = 0; e.hunt = 0; e.tx = null; e.fx = e.x; e.fy = e.y; e.loot = loot; e.decay = 300; e.sub = 'Body'; e.name += ', dead'; e.flash = 0; e.ax = e.ay = 0;
    if(e.fieldHunt){
      // The farm's existing draw timer owns replacement, never a second spawn.
      e.farmEntity=false;
      host.surfaceBody?.(e,0);
    }else if(e.terr){
      const delay=respT(e.terr);
      (map.respawn ||= []).push({t:delay,node:false,terr:e.terr,slot:e.slot});
      if(e.lifeKey)host.surfaceBody?.(e,delay);
    }
  }
  function refresh() { if (!map) return; if(map.dungeonFloor && host.dungeonState)dungeonApply(map,host.dungeonState()); if (P) P.spr = heroArt(); for (const e of map.ents) if (e.kind === 'cache' && e.ok === 'chest' && host.cacheOpen(e.cid)) { e.ok = 'chestopen'; e.obj = null; e.sv = -1; } const c = map.ents.find(e => e.kind === 'chest'); if (c && host.chestOpen()) { c.ok = 'chestopen'; c.obj = spr('chestopen', c.r); c.sub = 'Open'; } }
  function resume() {
    // Never interrupt a menu transaction with a synchronous world draw.
    if(!map||displayPaused)return;
    if(!running){
      size(false);
      running=true;
      quietSince=last=performance.now();
      if(lostCanvases.size)lostSince=last;
    }
    queueSceneFrame();
  }
  function pause(options) {
    running = false;
    // A conversation can open immediately after loading the ship or the pier.
    // Finish the entry fade before the paused scene becomes its backdrop.
    if (options?.showArrival && map && P && !map.pending && fade > 0) {
      fade = 0;
      pausedPaint=true;
      queueSceneFrame();
    }
    interruptFrameCapture();
    clearSceneControls();
    syncSceneControls(false);
  }
  function act() { if (near) interactNear(near); }
  function portrait(e) { if(pastureHorse(e))return pastureFrame(e,6,false)?.toDataURL()||''; if (e.kind==='boss'&&NpcAppearance.isHuman(e))return ''; if (e.spr && e.spr.big) return 'art/f/' + e.spr.big + '.webp'; if (e.ok && !e.obj) e.obj = spr(e.ok, e.r); const s = e.obj?.c || (e.spr?.f || e.spr)?.[0], k = 4; if (!s) return ''; if (s.hr) { try { return s.toDataURL(); } catch (x) { return ''; } } const c = mk(s.width * k, s.height * k), g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(s, 0, 0, c.width, c.height); return c.toDataURL(); }
  const backdrop = (r, dun) => AD ? 'art/bg/I' + String(dun ? 8 + r : r).padStart(2, '0') + '.jpg' : '';
  // fights are played on the map: the host asks for lunges, hits and health bars
  const who = a => a === 'me' ? P : a;
  const emit = (name, detail) => { if (host && host.sound) host.sound(name, detail); };
  const FLIGHT = .26;
  function drawCreatureCharges(g,actors,ox,oy) {
    for(const e of actors){
      const state=e.combat,attack=state?.chargedAttack;
      if(!state?.windup||!attack?.magic||(!e.chase&&!e.npcHunter)||e.dead||!e.rendered||!sight(e))continue;
      const style=Effects.creatureSpell(attack.style);
      if(!style)continue;
      const u=1-state.windup/state.windupTotal;
      const [groundX,groundY]=tallyEffectPoint(e.fx,e.fy,0,ox,oy);
      const head=e.rendered.topY-oy;
      const muzzle=attack.burst||attack.type==='cone';
      const direction=DIRV[e.dir]||DIRV.f;
      const jaw=muzzle?(e.rendered.right-e.rendered.left)*direction[0]*.27:0;
      const y=groundY+(head-groundY)*(muzzle?.48:.46);
      const x=(e.rendered.headX-ox)*.7+groundX*.3+jaw;
      const mouth=muzzle&&illustratedMouth(e);
      const atlas=combatPaint();
      if(atlas&&CombatVisuals.creature(g,atlas,attack,'cast',
        mouth?groundX+mouth[0]:x,mouth?groundY+mouth[1]:y,0,u))continue;
      const radius=(attack.burst?11:6)*(1+u*.45);
      const glow=g.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,style.light);glow.addColorStop(.22,style.color);glow.addColorStop(1,'transparent');
      g.save();g.globalAlpha=.38+u*.62;g.fillStyle=glow;
      g.fillRect(x-radius,y-radius,radius*2,radius*2);
      g.restore();
    }
  }
  function illustratedMouth(e) {
    if (IllustratedCreatureView.identity(e)!=='ashwing-dragon' || !IllustratedCreatureArt['ashwing-dragon']) return null;
    const bearing = FACING_D8[e.dir] ?? 0;
    const facing = tallyView ? tallyFacing(bearing) : bearing;
    // Measured jaw centers at desktop play scale, relative to ground contact.
    const [x,y] = [[0,-44],[-71,-56],[-79,-88],[-67,-131],[0,-141],[78,-126],[85,-97],[83,-36]][facing];
    return [x/3,y/3];
  }

  // The cut edges are shared between adjacent cells on the 1254 px sheet.
  // Draw directly from source so no per-frame copy of the large atlas is needed.
  const combatSheet='combat-effects.png';
  const effectCuts=[0,314,627,941,1254];
  function paintStrike(g,row,frame,size,offset=0){
    if(typeof img!=='function')return false;
    const art=img(combatSheet,false,false);
    if(!art?.ok)return false;
    const x=effectCuts[frame], y=effectCuts[row];
    g.imageSmoothingEnabled=true;
    g.drawImage(art.im,x,y,effectCuts[frame+1]-x,effectCuts[row+1]-y,offset-size/2,-size/2,size,size);
    return true;
  }
  const materialRow=element=>['fire','sun','light'].includes(element)?0:
    ['poison','marsh','grave'].includes(element)?2:1;
  function combatPaint(){
    if(typeof CombatVisuals==='undefined'||typeof img!=='function')return null;
    const art=img(CombatVisuals.sheet,false,false);
    return art?.ok?art.im:null;
  }
  function drawCombatCue(g,s,u,ox,oy,reduced) {
    const atlas=combatPaint();
    if(atlas&&CombatVisuals.profile(s.action)){
      const a=tallyEffectPoint(s.x,s.y,0,ox,oy),b=tallyEffectPoint(s.tx,s.ty,0,ox,oy);
      if(s.link)s.chain=tallyEffectPoint(...s.link,8,ox,oy);
      if(s.action==='magery.blink'&&s.phase==='impact'&&(P.fx!==s.x||P.fy!==s.y))
        s.exit=tallyEffectPoint(P.fx,P.fy,10,ox,oy);
      if(s.action==='magery.force-wave'&&s.phase==='impact'){
        // A circle in world space has different projected radii on the two axes.
        const right=tallyEffectPoint(s.x+1,s.y,0,ox,oy),down=tallyEffectPoint(s.x,s.y+1,0,ox,oy);
        s.width=7*Math.hypot(right[0]-a[0],down[0]-a[0]);
        s.height=7*Math.hypot(right[1]-a[1],down[1]-a[1]);
      }
      CombatVisuals.draw(g,atlas,s,u,a,b,reduced,projectHeading(...(s.facing||[0,1])));
      return;
    }
    // Legacy cues and the first frames on a cold cache share the old sheet.
    const casting=s.phase==='cast', flying=s.phase==='flight',around=s.shape==='ring';
    const p=casting||around?0:flying?u:1;
    const [sx,sy]=tallyEffectPoint(s.x,s.y,11,ox,oy);
    const [ex,ey]=tallyEffectPoint(s.tx,s.ty,11,ox,oy);
    const dx=ex-sx,dy=ey-sy;
    const x=sx+dx*p,y=sy+dy*p;
    g.save();g.translate(x,y);
    const heading=dx||dy?[dx,dy]:projectHeading(...(s.facing||[0,1]));
    g.rotate(Math.atan2(heading[1],heading[0]));
    if(casting&&Math.hypot(dx,dy)>.01)g.translate(5,0);
    if(s.magic){
      const frame=casting?0:flying?(u<.35?1:2):3;
      const size=casting?8+u*12:flying?(s.element==='fire'?27:21):14+u*17;
      if(!casting&&!flying)g.globalAlpha=1-u*u;
      paintStrike(g,materialRow(s.element),frame,size,flying?-size*.23:0);
    }else if((s.arrow||s.hurl)&&flying){
      paintStrike(g,3,2,s.arrow?9:12);
    }else{
      const frame=s.hurl||s.arrow?(u<.5?2:3):Math.min(3,Math.floor(u*4));
      const size=around?48:s.shape==='arc'?38:22;
      g.globalAlpha=Math.min(1,(1-u)*4);
      for(let i=0;i<(around?3:1);i++){
        if(around)g.rotate(2*Math.PI/3);
        paintStrike(g,3,frame,size);
      }
    }
    g.restore();
  }
  function drawCreatureFlights(g,ox,oy) {
    for(const {attack,origin,at,end,age,artMouth} of map.creatureFlights||[]){
      const style=Effects.creatureSpell(attack.style);
      const lift=attack.type==='mark'?5:attack.burst?14+24*Math.max(0,1-age*2):14;
      let [x,y]=tallyEffectPoint(at[0],at[1],lift,ox,oy);
      const [sx,sy]=tallyEffectPoint(origin[0],origin[1],lift,ox,oy);
      const [ex,ey]=tallyEffectPoint(end[0],end[1],lift,ox,oy);
      if (artMouth) {
        const [gx,gy]=tallyEffectPoint(origin[0],origin[1],0,ox,oy);
        const settle = Math.max(0,1-age/.24);
        x+=(gx+artMouth[0]-sx)*settle;
        y+=(gy+artMouth[1]-sy)*settle;
      }
      const atlas=combatPaint();
      if(atlas&&CombatVisuals.creature(g,atlas,attack,'flight',x,y,Math.atan2(ey-sy,ex-sx),
        Math.min(1,age/(attack.delay||.21))))continue;
      g.save();g.translate(x,y);g.rotate(Math.atan2(ey-sy,ex-sx));
      if(style){
        const shot=attack.type==='shot';
        if(!paintStrike(g,materialRow(attack.style),shot?(age<.12?1:2):0,attack.burst?31:22,shot?-5:0))
          Effects.drawMagic(g,style,attack.type==='line'?'cast':'flight',attack.delay?age/attack.delay:age);
      }else{
        g.strokeStyle='#f5d9a2';g.lineWidth=1.5;
        g.beginPath();g.moveTo(-7,0);g.lineTo(4,0);g.stroke();
      }
      g.restore();
    }
  }
  function drawCreatureBreaths(g,ox,oy) {
    for(const breath of slashes.filter(effect=>effect.breath)){
      const {x,y,aim,cone,t,d}=breath;
      const heading=Math.atan2(aim[1]-y,aim[0]-x),progress=t/d;
      for(let i=0;i<12;i++){
        const phase=progress*1.55-i*.038;
        if(phase<0||phase>1)continue;
        const angle=heading+Math.sin(i*2.4)*cone.angle*phase;
        const reach=phase*cone.range;
        const target=[x+Math.cos(angle)*reach,y+Math.sin(angle)*reach];
        if(!clearSight(x,y,...target))continue;
        const [px,py]=tallyEffectPoint(...target,10+10*(1-phase),ox,oy);
        g.save();g.globalAlpha=(1-phase)*.85;g.translate(px,py);
        const [dx,dy]=projectHeading(target[0]-x,target[1]-y);
        g.rotate(Math.atan2(dy,dx));
        const atlas=combatPaint();
        if(!atlas||!CombatVisuals.creature(g,atlas,breath.attack,'flight',0,0,0,phase))
          paintStrike(g,0,phase<.4?1:phase<.8?2:3,13+phase*14);
        g.restore();
      }
    }
  }
  function creatureBreath(e,attack,aim) {
    const cone=LiveCombat.cone(attack.pattern);
    slashes.push({x:e.fx,y:e.fy,aim,cone,attack:{type:'shot',style:attack.style},breath:true,t:0,d:.44});
    creatureRelease(e,attack);
  }
  function npcFacingTarget(actor, target, fallback = 0) {
    if (!Number.isFinite(target?.fx) || !Number.isFinite(target.fy)) return fallback;
    return NpcAppearance.direction(target.fx - actor.fx, target.fy - actor.fy, fallback);
  }

  const HUMAN_ATTACK_ROWS = {swing:10, thrust:13, cast:16, spell:16};
  const DOJO_DRILL_CONTACT_FRAME = 3;

  function playDojoDrill(attacker,defender) {
    faceActor(attacker,defender.fx-attacker.fx,defender.fy-attacker.fy);
    faceActor(defender,attacker.fx-defender.fx,attacker.fy-defender.fy);
    const drill={attacker,defender,start:Infinity};
    attacker.dojoDrill=defender.dojoDrill=drill;
    // Start the shared clock only once both painted action sheets are ready.
    const ready=(actor,partner,row,frame)=>{
      const look=actor.npcLook,state=PaintedCharacterView.state(look,row);
      const direction=tallyFacing(npcFacingTarget(actor,partner));
      const painting=row===13?'drillJab':'drillHit';
      const pose={source:direction,row,frame,drill:painting};
      const resolve=async()=>{
        // First the body, then the identity masks requested by that body.
        for(let pass=0;pass<12&&actor.dojoDrill===drill;pass++){
          if(CharacterField.frame(look,pose,actor))return true;
          if(!CharacterBank.status().pending)return false;
          await CharacterBank.wait();
        }
        return false;
      };
      return [resolve()];
    };
    if(AD?.painted&&attacker.npcLook&&defender.npcLook)
      Promise.all([...ready(attacker,defender,13,DOJO_DRILL_CONTACT_FRAME),...ready(defender,attacker,20,0)]).then(results=>{
        if(results.every(Boolean)&&attacker.dojoDrill===drill)drill.start=performance.now();
      });
    return () => {
      for(const e of [attacker,defender])if(e.dojoDrill===drill)delete e.dojoDrill;
    };
  }

  function dojoDrillPose(e,now) {
    const drill=e.dojoDrill;
    if(!drill||!e.spar||e.busy||drill.attacker.busy||drill.defender.busy)return null;
    const phase=(now-drill.start)/900;
    if(phase<0||phase>=1)return null;
    const frames=AD.painted.actions||12;
    const contact=DOJO_DRILL_CONTACT_FRAME/frames;
    if(e===drill.attacker){
      // The first extension makes contact. Yield quickly so the deeper
      // frame that follows leaves room for the defender's recoil.
      // The painted W33 extension begins on key three. Keep the prior
      // stance through the windup and reach the partner on that key.
      const load=clamp((phase/contact-.8)/.2,0,1);
      const reach=phase<contact?-.035*Math.sin(Math.PI*phase/contact)+.19*load*load*(3-2*load):
        .19*(1-(phase-contact)/(1-contact))**5;
      return {row:13,frame:Math.floor(phase*frames),push:reach,painting:'drillJab'};
    }
    if(phase<contact)return null;
    const release=(phase-contact)/(1-contact);
    return {row:20,frame:Math.min(frames-1,Math.floor(release*frames)),
      push:-.055*Math.sin(Math.PI*release),painting:'drillHit'};
  }

  function playHumanAction(actor, target, action, duration, kind, definition) {
    const e = who(actor);
    if (!e?.npcLook) return () => {};
    e.npcFacing = npcFacingTarget(e, who(target), e.npcFacing ?? FACING_D8[e.dir] ?? 0);
    const reaction = action === 'hit' || action === 'guard';
    const row = reaction ? (action === 'hit' ? 20 : 22)
      : HUMAN_ATTACK_ROWS[action] ?? HUMAN_ATTACK_ROWS[e.npcLook.style] ?? 10;
    const slot = reaction ? 'react' : 'attack';
    const pose = {row, facing:e.npcFacing, duration, until:performance.now() + duration};
    e[slot] = pose;
    if(!reaction)FieldIntent.remember(pose,definition,kind);
    if (AD?.painted) {
      const direction=tallyView?tallyFacing(e.npcFacing):e.npcFacing;
      CharacterField.frame(e.npcLook,fieldPose(e,{row,frame:0,source:direction}),e);
    }
    return () => { if (e[slot] === pose) delete e[slot]; };
  }

  function creatureRelease(e,attack) {
    const style=Effects.creatureSpell(attack.style);
    if(attack.type!=='shot'||style)emit('creature',Effects.attackSound(e));
    if(style)emit('cast',{...style,material:attack.style});
    if(!AD?.painted||!e.npcLook)return;
    const row=attack.magic?16:e.npcLook.style==='thrust'?13:10;
    e.attack={row,duration:500,until:performance.now()+250};
    FieldIntent.remember(e.attack,null,attack.magic?'spell':e.combat?.profile?.ranged?'archery':null);
    const facing=e.npcFacing??0;
    CharacterField.frame(e.npcLook,fieldPose(e,{row,frame:0,source:tallyView?tallyFacing(facing):facing}),e);
  }
  function creatureImpact(flight) {
    const style=Effects.creatureSpell(flight.attack.style);
    if(!style)return;
    slashes.push({x:flight.at[0],y:flight.at[1],t:0,d:.35,style,phase:'impact',
      from:flight.origin,material:flight.attack.style,
      creature:{type:flight.attack.type,style:flight.attack.style,burst:!!flight.attack.burst},
      line:flight.attack.type==='line'?flight.origin:null,large:!!flight.attack.burst});
    emit('spellHit',{...style,material:flight.attack.style});
  }
  function advanceEffects(dt) {
    for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < (f.duration || 1));
    for (const s of slashes) s.t += dt; slashes = slashes.filter(s => s.t < (s.d || .2));
    for (const s of shots) s.t += dt;
    shots = shots.filter(s => {
      if (s.t < FLIGHT) return true;
      const miss = s.impact && (String(s.impact.txt) === 'miss' || String(s.impact.txt) === '0');
      if (s.style) slashes.push({ x: s.tx, y: s.ty, from:[s.x,s.y], t: 0, style: s.style, phase: miss ? 'fizzle' : 'impact', d: .36 });
      if (s.impact) landHit(s.impact.b, s.impact.txt, s.impact.col, s.style, s.impact.guarded, s.impact.wounded,[s.x,s.y],false,s.impact.quiet,!s.style);
      return false;
    });
  }
  function landHit(b, txt, col, style, guarded=false, wounded=false,from,painted=false,quiet=false,arrow=false) {
    const B = who(b);
    if (!B) return;
    const text=String(txt), healing=text[0]==='+';
    const parry=text==='block'||text==='blocked';
    const miss=text==='miss'||text==='0'||parry;
    if(AD?.painted&&!healing&&(parry||!miss)){
      const block=parry||guarded;
      const duration=block?240:180;
      B.react={row:block?22:20,duration,until:performance.now()+duration};
    }
    if (!healing && !quiet) {
      if (parry) emit('parry');
      else if (arrow) { if (!miss) emit('arrowHit'); }
      else emit(miss ? 'miss' : style ? 'spellHit' : b === 'me' ? 'hurt' : 'hit', style);
    }
    if (wounded && !miss && !healing && !B.dead && !B.dying && b !== 'me') {
      const family = Effects.reaction(B);
      if (family) emit('wound', family);
    }
    if (!miss && !healing) {
      B.flash = .16;
      if(!style&&!painted&&from)slashes.push({x:B.fx,y:B.fy,t:0,from,
        ...(b==='me'?{row:3,f:2,d:.3}:{row:1})});
      anims.push({ t: 0, d: .16, f: u => { B.ax = Math.sin(u * Math.PI * 3) * .07; }, end: () => { B.ax = 0; } });
    }
    floats.push({ e: b, txt: text, col: col || '#fff', born: performance.now(), t: 0, dx: (Math.random() - .5) * 26 });
  }
  function beginPlayerAction(definition,kind,target){
    if(!P)return;
    P.atkDuration=AD?.painted?.actions===12 ? .5 : .3;
    P.atk=P.atkDuration;
    P.atkFacing=target?npcFacingTarget(P,target,P.d8):null;
    FieldIntent.remember(P,definition,kind);
  }
  const FX = {
    endCast(){
      if(!P||!map||!slashes.length)return;
      if(slashes.some(s=>!s.traveler&&s.paintedCue&&s.phase==='cast')){
        slashes=slashes.filter(s=>s.traveler||!s.paintedCue||s.phase!=='cast');
        P.atk=0;
      }
    },
    painted(cue,_weapon,definition){
      if(!P||!map)return;
      const contact=cue.phase==='impact',self=cue.x===cue.tx&&cue.y===cue.ty;
      // The same simulation step can resolve a presentation with a fraction of
      // flight still visible. Retire only its precursor, never a separate hit.
      if(!cue.secondary&&!cue.tick){
        slashes=slashes.filter(s=>s.traveler||!s.paintedCue||s.action!==cue.action||
          s.phase==='impact'&&!cue.retrieval);
      }
      if(cue.action==='magery.chain-lightning'&&cue.secondary){
        const last=slashes.findLast(s=>s.action===cue.action&&s.phase==='impact');
        if(last)cue.link=[last.tx,last.ty];
      }
      const instantSpell=cue.magic&&contact&&!self&&!cue.tick&&!cue.secondary&&!definition?.travel;
      if(!contact||instantSpell||definition?.effect==='pocket-sand'||definition?.effect==='false-footfall'){
        beginPlayerAction(definition,cue.magic?'spell':cue.arrow?'archery':'hit',
          self?null:{fx:cue.tx,fy:cue.ty});
        // The stock cast gathers over its first half. A release continues it.
        // The held arrow is on the sixth key. Resume just beyond that frame.
        if(cue.phase==='cast')P.atk=P.atkDuration=cue.d*2;
        else if(cue.arrow||cue.hurl||cue.magic)P.atk=P.atkDuration*(cue.arrow?.4:.5);
      }
      cue.facing=DIRV[Object.keys(FACING_D8)[P.atkFacing??P.d8??0]];
      slashes.push(cue);
    },
    technique(definition){
      beginPlayerAction(definition);
      if(P&&definition?.cast>0)P.atk*=.5;
    },
    defeat(e) {
      const family = Effects.reaction(e);
      if (family) emit('fall', family);
    },
    fieldNotice(txt) {
      if(!P||locked||floats.some(f=>f.e==='me'))return false;
      floats.push({e:'me',note:true,duration:2,txt:'📖 '+txt,dx:0,col:'#ffdf87',born:performance.now(),t:0});
      return true;
    },
    killXP(amount) {
      if (!P || !Number.isSafeInteger(amount) || amount <= 0) return;
      const now = performance.now();
      const visible = floats.find(f => f.xp && now - f.born < f.duration * 1000);
      const award = visible || {e:'me',xp:0,duration:4,dx:0,col:'#ffe9a0'};
      award.xp += amount;
      Object.assign(award,{txt:'+'+award.xp+' XP',born:now,t:0});
      if (!visible) floats.push(award);
    },
    fall() {
      if(!P || P.falling)return;
      const sprites=heroArt();
      if(!sprites?.fall8)return;
      P.falling={started:performance.now(),facing:P.d8??0,sprites};
    },
    heal(quiet=false) { if (map && P) { if(!quiet)emit('heal'); slashes.push({ x: P.fx, y: P.fy - .5, t: 0, row: 3, f: 0, d: .9, rise: .8 }); } },
    treasure(x, y, {silent=false}={}) {
      if (!map) return;
      if (!silent) emit('coins');
      slashes.push({ x, y: y - .4, t: 0, row: 3, f: 3, d: .8, rise: .6 });
    },
    lesson(actors=null, attacking=0, roles=false) {
      const building = actors && currentDojo(), previous = lessonFrame;
      if (previous && previous.actors !== actors) previous.actors.forEach((actor,i) => { actor.npcFacing = previous.facing[i]; });
      const facing = previous?.actors === actors ? previous.facing : actors?.map(actor => actor.npcFacing);
      lessonFrame = building ? { building, actors, attacking, roles, facing,
        x:(actors[0].fx+actors[1].fx)/2, y:(actors[0].fy+actors[1].fy)/2 } : null;
      if (lessonFrame) for (const [i, actor] of actors.entries()) {
        if (actor.npcLook) actor.npcFacing = npcFacingTarget(actor, actors[1-i], actor.npcFacing);
      }
      size();
    },
    lock(v) { locked = !!v; clearSceneControls(); }, inset(px) { inset = px || 0; }, viewport(edges={},target=null){let changed=viewportFocus!==target;for(const key of ['top','right','bottom','left']){const value=Math.max(0,Number(edges[key])||0);changed=changed||value!==viewportInsets[key];viewportInsets[key]=value;}viewportFocus=target;size();if(changed&&!running&&map&&P){pausedPaint=true;queueSceneFrame();}}, bars(b) { bars = b || []; },
    face(e) { const dx = e.x - P.x, dy = e.y - P.y; P.dg = null; P.d8 = D8(Math.sign(dx), Math.sign(dy)); P.dir = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 's' : 'l') : (dy > 0 ? 'f' : 'b'); faceActor(e,-dx,-dy); e.busy = 1; e.tx = null; e.fx = e.x; e.fy = e.y; },
    free(e) { if (e) e.busy = 0; },
    swing(a, b, kind, style, paintedLanded = false, definition) {
      const A = who(a), B = who(b);
      if (!A || !B) return;
      if (a === 'me'&&kind!=='spell'&&kind!=='archery'&&definition?.effect!=='hurl')beginPlayerAction(definition,kind,B);
      else if(a==='me'&&!definition)beginPlayerAction(definition,kind,B);
      else if (AD?.painted && A.npcLook && !paintedLanded) playHumanAction(A,B,kind === 'spell' ? 'cast' : 'attack',500,kind);
      const dx = B.fx - A.fx, dy = B.fy - A.fy, d = Math.hypot(dx, dy) || 1;
      if (kind === 'spell') {
        if (a !== 'me') emit('creature', Effects.attackSound(A));
        style = style || Effects.spell(1); if(!definition)emit('cast', style);
        if(a==='me'&&definition?.discipline==='magery')return;
        slashes.push({ x: A.fx, y: A.fy, to:[B.fx,B.fy], t: 0, style, phase: 'cast', d: FLIGHT });
        shots.push({ x: A.fx, y: A.fy, tx: B.fx, ty: B.fy, target: b, style, t: 0 }); return;
      }
      if(!definition)emit(a !== 'me' ? 'creature' : kind === 'fencing' ? 'thrust' : kind === 'archery' ? 'bow' : 'swing', a !== 'me' ? Effects.attackSound(A) : null);
      if(a==='me'&&(definition?.discipline==='archery'||['lunge','area','hurl','backstab'].includes(definition?.effect)||
          typeof CombatVisuals!=='undefined'&&CombatVisuals.profile(definition?.id)))return;
      if (kind === 'archery') { shots.push({ x: A.fx, y: A.fy, tx: B.fx, ty: B.fy, target: b, t: 0 }); return; }
      // The baked human performance already contains its weight shift and step.
      if(!AD?.painted||(a!=='me'&&!A.npcLook))anims.push({ t: 0, d: .2, f: u => { const s = Math.sin(u * Math.PI) * .45; A.ax = dx / d * s; A.ay = dy / d * s; }, end: () => { A.ax = A.ay = 0; } });
      slashes.push({ x: B.fx, y: B.fy, t: 0, from:[A.fx,A.fy],flip: dx < 0 });
    },
    hit(b, txt, col, immediate=false, guarded=false, wounded=false,source,painted=false,quiet=false) {
      const s=!immediate&&shots.find(s=>s.target===b&&!s.impact);
      if(s && String(txt)[0]!=='+')s.impact={b,txt,col,guarded,wounded,quiet};
      else landHit(b,txt,col,undefined,guarded,wounded,source&&[source.fx,source.fy],painted,quiet);
    }
  };
  function musicContext() {
    if (!map || !P) return null;
    if (map.ship) return { region: 1, town: false };
    if (map.cave) return { region: map.r, town: false };
    if(P.venueFloor)return {region:P.venueFloor.r,town:true,venue:P.venueFloor.type==='tavern'?'tavern':null};
    if(currentDojo())return { region: currentDojo().r, town: true, venue: 'dojo' };
    if (map.dungeon) return { region: map.r, dun: map.r };
    const r = map.reg[P.y * map.w + P.x] || curReg || 1, t = TOWN[r];
    const room = map.blds.find(b => b.enter && buildingContainsPlayer(b));
    return { region: r, town: !!Geography.inTown(P.x,P.y) || !!map.publicVenueDistrict?.has(P.y*map.w+P.x) || !!(map.districts&&map.districts.some(d=>P.x>=d.box[0]&&P.x<=d.box[2]&&P.y>=d.box[1]&&P.y<=d.box[3])),
      venue: room && room.slot === 'tavern' || r===6 && kellGatheringMusic() ? 'tavern' : null };
  }
  function validFishingMigrationStance({slot,context,target,stance}){
    if(!world||!Array.isArray(stance)||!Array.isArray(target))return false;
    const [x,y]=stance,boatId=context.access==="boat"?context.boatId:null;
    const fleet=PersonalBoats.boats(slot,slot.fishingCast?.world),boat=fleet.find(b=>b.id===boatId);
    // This check maps an already paid legacy cast; entitlement stays with
    // its original boat even if the revised rules recover that hull ashore.
    const hull=boat&&BoatRoutes.riverAt(world,x,y)?PersonalBoats.riverboat.id:boat?.hull;
    if(boatId&&(!boat||!BoatRoutes.sailingSkiff(world,{...boat,hull},x,y,boat.heading,fleet)))return false;
    if(!boatId&&(!world.seen[y*world.w+x]||!landmarkStepClear(world,x,y,x,y)))return false;
    return !!BoatRoutes.fishableWater(world,{x,y,boatId,hull},{x:target[0],y:target[1]});
  }

  function riverFishingQuota(x,y,sites){
    if(!world || map!==world)return null;
    return FishingCast.riverQuota(x,y,
      (tx,ty)=>{
        const flow=RiverSurface.waterway(world,tx,ty);
        return flow && BoatRoutes.castWater(world,tx,ty) ? flow : null;
      },sites);
  }
  // The performance borrows the field renderer, never a mutable scene actor.
  // One small, non-interactive pile on the mat. Keep the training target's
  // collision, practice controls and hit rectangle attached to the upright prop.
  let lessonRubble;
  function firstLessonRubble(){
    if(lessonRubble)return lessonRubble;
    const stump=spr('dj_dummy2',1);
    if(!stump?.c)return null;
    const c=document.createElement('canvas');
    c.width=112;c.height=85;c.hr=true;
    const g=c.getContext('2d');
    g.fillStyle='#24120660';g.beginPath();g.ellipse(54,53,42,16,0,0,Math.PI*2);g.fill();
    for(let i=0;i<32;i++){
      const a=i*2.4,r=18+i%7*4;
      g.save();g.translate(54+Math.sin(a)*r,53+Math.cos(a)*r*.49);g.rotate(i*1.53);
      const w=5+i%5*2;
      g.fillStyle='#401c0c';g.fillRect(-w/2,-1,w,3);
      g.fillStyle=i%3?'#ffd583':'#ad6032';g.fillRect(-w/2,-1,w,1.5);
      g.restore();
    }
    g.drawImage(stump.c,31,4,47,57);
    lessonRubble=c;
    return c;
  }
  function storyCast(region) {
    const roles=new Map(),hero=host.app();
    if(!hero)return null;
    return {
      region, reduced:host.visionReduced?.(),
      prop:key=>artProp(key,region)?.c,
      frame(a){
        let role=roles.get(a.name);
        if(!role){
          const entity=a.name==='You'?undefined:{kind:'folk',name:a.name,r:region};
          if(a.name==='Tamsin')entity.tamsinArt=host.tamsinArt?.();
          const look=entity?NpcAppearance.describe(entity):hero;
          const unarmed={...look,gear:{...look.gear,weapon:null,shield:null},wpn:-1,shield:-1};
          role={entity,look:unarmed,profile:paintedProfile(unarmed)};
          roles.set(a.name,role);
        }
        const progress=a.travel!=null?ActorRig.strideProgress(a.travel/42,a.row===5,role.profile):a.p;
        const pose={cinema:true,source:a.face,row:a.row,frame:Math.min(11,Math.floor(progress*12)),progress};
        return CharacterField.frame(role.look,pose,role.entity);
      }
    };
  }
  return { cameraZoom, useRuralFixture, ruralReach:e=>insideRuralLandmark(e)&&Number.isFinite(interactionDistance(e)), storyCast, isSwimming, swimSeconds:()=>lastSwimSeconds, reconcileWater, dryRecoveryBank, fixedCampSleepSite, worldRouteAudit:()=>worldRouteAudit(world), syncFieldTravelers, wildernessObservation, retireTamed, fieldSites, fieldRange, fishingGuideWaters, plantGuideSite, prepareFishingAppearance, riverFishingQuota, waterProfileAt:(x,y)=>BoatRoutes.waterProfile(world,x,y),validFishingMigrationStance, prepareSurface, ecologyLayoutAudit, householdThumb,householdSeamProof,projectGround,projectHeading,chartAxes,measuredSign:tallyMeasuredSign,measuredDoors:tallyMeasuredDoors,farmRefresh,farmRange,farmOfferReach,farmReach:e=>visibleTarget(e)&&interactionDistance(e)!==Infinity,farmPortrait:id=>portrait({spr:monSprite(id,true)}),theftFacts,combatFacts,combatActions,combatTarget,combatEngage,combatPush,combatLunge,beginCombatApproach,approaching:id=>combatApproach?.entity.id===id,preload,warmScene, init, resetCameraZoom, load, dungeonReturn, resetWorld, previewHuman, humanPortrait, location:locationFacts, safePosition, restoreHomes, clearRemains: () => { if(world)world.ents=world.ents.filter(e=>!e.mine);if(map && map!==world)map.ents=map.ents.filter(e=>!e.mine); }, remains, emptied, musicContext, entryAmbience, tacticalTime:()=>tacticalClock, chase: pursue, endChase, clearPursuits:()=>{for(const e of new Set([...(world?world.ents:[]),...(map?map.ents:[])]))if(e.chase>0||e.returning||e.engaged)endChase(e);}, behind, sight, observed, inDungeonMap: () => !!(map && map.dungeon && !map.ship), mapRegion: () => map ? (map.dungeon ? map.r : 0) : 0, enterDungeon, dungeonFoot: () => [P.fx,P.fy], dungeonRefresh: p => { if(map && map.dungeonFloor)dungeonApply(map,p); }, backdrop, kill, corpse, refresh, resume, pause, portrait, act, FX, towns: () => TOWN, terr: () => world ? world.terr : [], sites: () => world ? world.sites : [], spots: () => world ? world.spots : {}, mini: worldMiniImage, size: [WW, WH], ferries: () => world ? world.ferries : [], districts: () => world ? world.districts : [],
    paintArrival, pilgrimageSite, pilgrimageReturn, resetPilgrimageKeeper,
    pilgrimageGround, pilgrimageGroundAudit, beginPilgrimageBout, endPilgrimageBout, pilgrimageSavePosition,
    watchPilgrimageBout, pilgrimageWatching, endPilgrimageWatch,
    refreshIce, stageSurface, commitSurface, releasedIce,
    groundReach, groundMarker, enterShip, shipStage, inShip: () => !!(map && map.ship),
    venueState, restoreVenue, venueGround:()=>estateInteriorState()?.back||(P?.venueSteps||P?.venueFloor)?.street.slice()||null,
    enterEstate,leaveEstate,estateFloor:()=>estateInteriorState()?.f,
    enterCave, leaveCave, restoreCave, caveState, caveRecovery, caveExitPad, caveEcologySites,
    inCave: () => !!map?.cave,
    householdContext,householdCheck,householdReach,householdUpdate,householdSurfaces,
    householdPreview:piece=>{householdPreviewPiece=piece;},
    inInterior: () => !!(P?.venueFloor||P?.venueSteps||estateInteriorState()), outdoors:()=>!!(P&&map===world&&!world.blds.some(b=>b.enter&&buildingContainsPlayer(b))), venues: () => world && world.venues ? Array.from(world.venues.values()) : [],
    // The same road, paving and bridge tiles used for public route signs.
    onRidingRoad: () => !!(P && map===world && [2,3,6].includes(world.t[Math.round(P.fy)*world.w+Math.round(P.fx)])),
    traveling: () => !!(P && (P.moving||P.path.length)),
    townEntranceAudit: () => world ? townEntrances(world) : [],
    townCatalogAudit: () => ({
      signs:tallySignFaces.map(s=>({id:s.serviceId,side:s.side,anchor:s.anchor,rail:s.rail,polygon:s.polygon})),
      roadPost:{heights:roadPostHeight,variant:roadPostVariant},
      occupiedSightline:tallyView?.occupiedSightline?.building.plan.id||null,
      closedWindows:townClosedWindows
    }),
    walkSign:role=>world?.walkSigns?.get(role)?.slice()||null,
    serviceSignBounds: id => {
      const item=serviceFrame?.list.find(layer=>layer.service?.id===id);
      if(item)return [item[2],item[3],lw(item[1]),lh(item[1])];
      return null;
    },
    waterSurvey:()=>world?.hydrology&&({lines:world.hydrology.lines,sea:(x,y)=>Hydrology.exposure(world,x,y)}),
    piloting, advanceBoatFromDock, riverPracticeStarts, ownedBoatSites, fishableWater:sceneFishableWater, projectWater:(x,y)=>projectGround(x,y,0), fishingPatchAt, fishingAttemptAt, fishingInspectableAt, fishingEncounterAt, fishingAugerTarget, fishingPracticeSite, fishingPracticeNear, practiceFishableWater,
    fishingTargets:settling=>localFishingTargets(performance.now(),settling),
    fleetOffer,fleetHint,takeFleetHelm,syncFleetHelm,
    boatDock, boatHoldAccess, boatBerths:(r,hull)=>{const dock=boatDock(r);return dock?BoatRoutes.availableBerths(world,dock,mooringFleet(),hull):[];},
    cartographyCatalogue, cartographyBounds, cartographyRoute, cartographyGuide, interactionDistance, taskDestination, taskHeading, validateFieldClaim,
    inBlackwake:()=>!!blackwakeAt(), blackwakeMarks, blackwakePassages, blackwakePassageArrival,
    inBlackwakeTerritory, blackwakePlaceVisible, blackwakeVoyageValid,
    blackwakeWarning:entity=>entity?.blackwakeAction==='warning'&&map===world&&world.ents.includes(entity)?
      entity.warning:null,
    viewSettled,moveHumanPursuit,endHumanPursuit,showWidowVisit,widowVisitCurrent,dismissWidowVisit,
    civilianAlarm,theftRisk:e=>travelerTheftRisk(P,e),
    watchActors:()=>world&&map===world?Array.from(world.townWatch?.values()||[]):[],
    surveyedSpot(id){const at=world?.spots[id];return !!(at&&world.seen[at[1]*world.w+at[0]]);}, cartographyMap, townChart, cartographyAtlas, cartographyInsideHome, cartographySign, showRoadDirections, dungeonChart, dungeonChartGuide,
    surfaceEcology:()=>world?.ecology,
    surfaceNursery:r=>world?.ents.find(e=>e.kind==='farmnursery'&&e.r===r),
    pos: () => P ? [P.x, P.y] : null, inDungeon: () => !!(map && map.dungeon && !map.ship), region: () => curReg, find: f => map ? findSceneEntity(f) : null, showBlocked: v => { SHOWB = !!v; }, homeFits, estateFits, estateRegion:(x,y)=>world.reg[y*world.w+x], addHome, dropHome, clearHomes, homeDoor, ghost, ghostNow: () => GHOST, homeSpr, debug: () => ({
      ...(new URLSearchParams(location.search).has('visual_test')&&{environmentFixture:fixture=>{environmentFixture=fixture;clearEnvironment();},
        environmentLight:phase=>{if(phase===null||phase>=0&&phase<1)environmentPhaseOverride=phase;return {phase:environmentPhaseOverride??environmentCalendar?.fraction??clock,ambient:environmentAmbient,particles:parts.length,night:environmentLight.night,interior:environmentInterior,settings:SeasonalEnvironment.settings(),snow:environmentSnowAt(curReg),season:environmentCalendar?.season};}}),
      townWindowSegments, crashWaypoints,
      townSolids:(room,venue)=>[...new Set([...floorSolidIndex(room,venue).values()].flat())]
        .map(({furnishing,points})=>({furnishing,points:points.map(p=>p.slice())})),
      ...(new URLSearchParams(location.search).has('visual_test')&&{kellConditions:conditions=>{
        if(world?.kellArchive)world.kellArchive.visualConditions=conditions;
      }}),
      forageInTown:(x,y)=>forageInTown(world,x,y), householdHeight:tallyPlayerElevation,householdWindows:householdWindowMetrics,householdWindowReach,viewSettled:viewSettled(), adventurers:adventurerView, landscape: {piece:landscapePiece,entry:landscapeEntry,actors:landscapeActors,images:LANDSCAPE_IMAGES}, dungeonCache: () => diagonalCacheStats(map), buildingCache: WORLD_BUILDING_CACHE.stats, measuredBuildingCache:TallyportArchitecture.stats,paintedStats:TallyportArchitecture.paintedStats,measuredFurnishingPlan:TallyportArchitecture.measuredFurnishingPlan,measuredWallDressing:TallyportArchitecture.measuredWallDressing,regionalWallDressing:(b,room,venue)=>[...(regionalInteriorMounts(b,room,regionalShape(room),0,regionalHeight(b),venue)||[])].map(([,kind])=>kind), measuredRearRoomWindowFaces:b=>TallyportArchitecture.rearRoomWindowFaces(b.measured,(x,y,z)=>sceneGroundPoint(x,y,z).map(v=>v*zoom)), regionalBuildingCache:regionalCacheStats, roofWeather:RoofWeather.stats, regionalWall:regionalContinuousWall, regionalWindows:()=>({apertures:townApertures,bytes:townWindowBytes,budget:townWindowBudget,rooms:townWindowRooms.size,actors:[...townWindowActors.values()].reduce((count,layers)=>count+layers.length,0)}), regionalElevation:(x,y)=>regionalElevation(world,x,y), buildingView:worldView, map, P, world, cam, zoom, spr, CS, TS, GCL, gpat, gclass, groundKinds, paintGround, humanSprite:dollSprite, heroPaintImage:()=>heroPaintImage, depthPainter, reveal:TallyportArchitecture.reveal, paintedDollFitting:CharacterPortrait.fitting, bldSpr, effects: { shots, slashes, floats }, interactionDistance, movementClear:playerMovementClear, movementTile:playerMovementTile, interactionTarget: near, labels: labelTargets, advanceEffects, draw, npcPose,
      // Resolve real scene actors by their descriptor object. Synthetic
      // comparisons may intentionally change tone, clothing or equipment.
      npcFrame:(look,pose)=>npcFrame(look,pose,map?.ents.find(e=>e.npcLook===look)),
      npcCache: () => CharacterField.stats() }),
    fishingStill, crashState, labStats, crashStart, crashRoute, startFrameCapture, finishFrameCapture, frameCaptureActive: () => frameCapture !== null,
    warp(x, y) { load([x, y]); }, hop(x, y) { go(map, x, y); }, guidePut, guideOff, guideEnt: () => GUIDE, drawDoll,equipmentIcon, dollKey: () => artVer, enterHall(r,fill){ const b=world?.blds.find(o=>o.r===r&&o.townLandmark==='dojo');if(!b)return null;go(world,...dojoAt(b,6,5));if(fill)dojoRoster(b,fill);return b; }, inHall: () => currentDojo()?.r||0,
    refreshHall(fill){const b=currentDojo();if(b)dojoRoster(b,fill);}, hallHop(x,y){const b=currentDojo();if(b)place(...dojoAt(b,x,y));},
    hallAdd: o => {const b=currentDojo();return b?dojoActor(b,o,true):map?addEnt(map,{r:curReg,...o}):null;}, hallMove(o,x,y){if(currentDojo())moveDojoActor(o,x,y);else if(map){sit(map,o,x,y);o.fx=x;o.fy=y;o.tx=o.ty=null;}}, ents: () => map ? sceneEntities() : [], playHumanAction, playDojoDrill, cancelTravelerEffect };
})();
