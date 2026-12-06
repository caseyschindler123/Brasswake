/* Fitted face, hair and headwear registered to the approved actor pose. */
const PaintedIdentity = (() => {
  const directions = ['south', 'southeast', 'east', 'northeast', 'north', 'northeast', 'east', 'southeast'];
  const openHeadwear = new Set(['head-5', 'dojo-8']);
  const hairCache = new Map();
  const shoulderMasks = new WeakMap();

  function shoulderMask(entry, width, height) {
    if (!entry) return null;
    if (shoulderMasks.has(entry)) return shoulderMasks.get(entry);
    const [left,top,w,h,encoded] = entry;
    const bits = atob(encoded), mask = new Uint8Array(width*height);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const bit = y*w+x;
      mask[(top+y)*width+left+x] = (bits.charCodeAt(bit>>3) >> (bit%8)) & 1;
    }
    shoulderMasks.set(entry,mask);
    return mask;
  }
  // Screen-right outline of the actual jaw in the six packed front-quarter
  // paintings. Coordinates are local to the identity rectangle, before mirroring.
  const jawEdges = {
    'man-standard-southeast': [[35,28],[35,31],[34,33],[34,37],[32,40],[28,43],[25,44]],
    'man-dark-southeast': [[35,28],[35,32],[34,35],[35,38],[33,41],[29,43],[26,45]],
    'man-light-southeast': [[34,26],[34,29],[35,31],[33,33],[33,37],[31,40],[26,43]],
    'woman-standard-southeast': [[31,29],[31,32],[30,34],[30,37],[29,40],[24,42],[22,44]],
    'woman-dark-southeast': [[33,33],[33,35],[31,37],[31,40],[30,43],[26,45],[24,46]],
    'woman-light-southeast': [[34,33],[34,35],[32,37],[32,40],[31,43],[28,45],[25,46]],
  };
  const faceCache = new WeakMap();
  const darkManFreeHairScale = {
    loose: [.86, .82],
    gathered: [.94, .90],
    short: [.98, .92],
    shaggy: [.90, .85],
  };

  function profile(appearance) {
    const body = appearance.combo > 5 ? 'woman' : 'man';
    return body + '-' + PaintedCharacterView.skinTone(appearance.skinTone, appearance.skin);
  }

  function file(appearance) {
    return ArtData.fittedIdentities?.pages[profile(appearance)];
  }

  function style(appearance) {
    const cut = appearance.hairstyle;
    if (cut === 'gathered' || cut === 'ponytail') return 'gathered';
    if (cut === 'bald') return 'bald';
    if (cut === 'shaggy' || cut === 'short' || cut === 'braid') return cut;
    return appearance.combo > 5 && !cut ? 'gathered' : 'loose';
  }

  function fit(appearance, frame, direction, paper, image) {
    const body = profile(appearance);
    const view = paper ? 'doll' : directions[direction];
    const key = body + '-' + view;
    const source = ArtData.fittedIdentities?.registration[key];
    if (!source || !frame.head || !image) return null;
    let [top, x, width] = frame.head;
    const woman = appearance.combo > 5;
    const nominal = (woman ? 126 : 133) * ArtData.twoBodyMovement.scale;
    const expected = nominal * (woman ? .116 : .121);
    let scale = paper
      ? width / (source.figureHeight * (woman ? .097 : .099))
      : nominal * Math.max(.88, Math.min(1.10, width / expected)) / source.figureHeight;
    // The original standing front-quarter paintings have 13 (man) and 12
    // (woman) destination pixels from bald crown to collar. Keep that collar
    // fixed when projecting the larger independent portrait onto the town body.
    if (frame.gaitState === 'idle' && view === 'southeast') {
      const identity = ArtData.fittedIdentities.items[key+'-identity'];
      const extent = identity[5]+identity[7]-source.crown[1];
      const span = woman ? 12 : 13;
      const next = span/extent;
      top += (scale-next)*(source.neckTop-source.crown[1]);
      scale = next;
    }
    const mirror = !paper && direction > 0 && direction < 4;
    const profileView = !paper && (direction === 2 || direction === 6);
    return { key, x, top, width, scale, image, source, mirror, profileView,
      gaitState:frame.gaitState, angle:frame.angle || 0, style:style(appearance), movingSide:profileView && !!frame.shoulders };
  }

  // Last clean neck row and neck edges, in the packed frontal identity crop.
  // Lower pixels outside these edges belong to the original portrait's shoulders.
  const paperNecks = {
    'woman-light-doll':[55,11,38], 'woman-standard-doll':[59,12,37], 'woman-dark-doll':[58,11,37],
    'man-light-doll':[65,10,42], 'man-standard-doll':[64,10,43], 'man-dark-doll':[65,9,46],
  };
  function layer(fit, name) {
    const data = ArtData.fittedIdentities.items[fit.key + '-' + name];
    if (!data) return null;
    const [x,y,w,h,dx,dy,fw,fh] = data;
    return { rect: [x,y,w,h], offset: [dx,dy], size: [fw,fh], image: fit.image,
      neck: name==='identity' ? paperNecks[fit.key] : null };
  }

  function draw(g, fit, part, seatOnClothing=false) {
    if (!part) return false;
    const [cx,cy] = fit.source.crown;
    const [dx,dy] = part.offset;
    g.save();
    g.translate(fit.x,fit.top);
    g.rotate(fit.angle);
    if (fit.mirror) g.scale(-1,1);
    if (part.neck) {
      const [row,left,right]=part.neck;
      const xx=i=>(dx-cx+i)*fit.scale, yy=j=>(dy-cy+j)*fit.scale;
      const [w,h]=part.size;
      g.beginPath();g.moveTo(xx(-1),yy(-1));g.lineTo(xx(w+1),yy(-1));
      g.lineTo(xx(w+1),yy(row));g.lineTo(xx(right),yy(row));g.lineTo(xx(right-.8),yy(h));
      g.lineTo(xx(left+.8),yy(h));g.lineTo(xx(left),yy(row));g.lineTo(xx(-1),yy(row));g.closePath();g.clip();
    }
    const left=(dx-cx)*fit.scale, top=(dy-cy)*fit.scale;
    const width=part.size[0]*fit.scale, height=part.size[1]*fit.scale;
    if (seatOnClothing) {
      // The lower mail follows the actual tunic, robe, leather or mail-shirt
      // silhouette. Draw the crown and ears freely above this neckline.
      const seam=fit.source.neckTop-(fit.source.neckTop-cy)*.24;
      const ratio=Math.max(0,Math.min(1,(seam-dy)/part.size[1]));
      const [sx,sy,sw,sh]=part.rect;
      if (ratio>0) g.drawImage(part.image,sx,sy,sw,sh*ratio,left,top,width,height*ratio);
      g.globalCompositeOperation='source-atop';
      if (ratio<1) g.drawImage(part.image,sx,sy+sh*ratio,sw,sh*(1-ratio),
        left,top+height*ratio,width,height*(1-ratio));
    } else {
      g.drawImage(part.image,...part.rect,left,top,width,height);
    }
    g.restore();
    return true;
  }

  function tintedHair(g, fit, name, colors, draped) {
    let part = layer(fit,name);
    if (part && fit.key.startsWith('man-dark-') && name.endsWith('-free')) {
      const [sx, sy] = darkManFreeHairScale[fit.style];
      // Reduce the silhouette around the upper scalp. Keep the face, hats,
      // and the separately registered compressed layers at their fitted size.
      const [cx, crownY] = fit.source.crown;
      const cy = crownY + (fit.source.neckTop - crownY) * .16;
      part = {
        ...part,
        offset: [cx + (part.offset[0] - cx) * sx, cy + (part.offset[1] - cy) * sy],
        size: [part.size[0] * sx, part.size[1] * sy],
      };
    }
    if (!part || !colors && !draped) return part;
    const key = [fit.key,name,draped,...(colors||[])].join('|');
    if (hairCache.has(key)) return hairCache.get(key);
    const [x,y,w,h] = part.rect;
    const image = g.canvas.ownerDocument.createElement('canvas');
    image.width = w; image.height = h;
    const paint = image.getContext('2d',{willReadFrequently:true});
    paint.drawImage(part.image,x,y,w,h,0,0,w,h);
    const pixels = paint.getImageData(0,0,w,h);
    PaintedCharacterView.tintStrands(pixels.data,colors);
    if(draped){
      // The cowl covers the compressed crown and temple. Only ends below its collar emerge.
      const exit=fit.source.neckTop+fit.source.figureHeight*.045;
      let hoodColumns;
      if(draped==='head-3' && fit.profileView){
        const hood=layer(fit,'head-3');
        const [hx,hy,hw,hh]=hood.rect;
        paint.clearRect(0,0,w,h);
        // Project the whole shell onto the hair's horizontal grid to find the
        // columns where strands can emerge from underneath the profile drape.
        paint.drawImage(hood.image,hx,hy,hw,hh,(hood.offset[0]-part.offset[0])*w/part.size[0],
          0,hood.size[0]*w/part.size[0],h);
        const shell=paint.getImageData(0,0,w,h).data;
        hoodColumns=new Uint8Array(w);
        for(let i=0;i<w*h;i++)if(shell[4*i+3]>=96)hoodColumns[i%w]=1;
      }
      for(let y=0;y<h;y++){
        const headY=part.offset[1]+(y+.5)*part.size[1]/h;
        const coverage=Math.max(0,Math.min(1,(headY-exit)/5));
        for(let x=0;x<w;x++)pixels.data[(y*w+x)*4+3]*=hoodColumns&&!hoodColumns[x]?0:coverage;
      }
    }
    paint.putImageData(pixels,0,0);
    const result = { ...part, image, rect: [0,0,w,h] };
    hairCache.set(key,result);
    if (hairCache.size > 96) hairCache.delete(hairCache.keys().next().value);
    return result;
  }

  function faceLayer(g, fit) {
    const face = layer(fit,'identity');
    const jaw = jawEdges[fit.key];
    if (!face || !jaw) return face;
    let faces = faceCache.get(fit.image);
    if (!faces) {
      faces = new Map();
      faceCache.set(fit.image,faces);
    }
    if (faces.has(fit.key)) return faces.get(fit.key);
    const [x,y,w,h] = face.rect;
    const canvas = g.canvas.ownerDocument.createElement('canvas');
    canvas.width=w;
    canvas.height=h;
    const paint=canvas.getContext('2d');
    paint.drawImage(face.image,x,y,w,h,0,0,w,h);
    paint.globalCompositeOperation='destination-out';
    paint.beginPath();
    paint.moveTo(...jaw[0]);
    for (const [px,py] of jaw.slice(1)) paint.lineTo(px,py);
    paint.lineTo(jaw.at(-1)[0],h);
    paint.lineTo(w,h);
    paint.lineTo(w,jaw[0][1]);
    paint.closePath();
    paint.fill();
    const corrected={...face,image:canvas,rect:[0,0,w,h]};
    faces.set(fit.key,corrected);
    return corrected;
  }

  function drawFace(g, fit, appearance, phase = 0, behind = false) {
    if (behind && fit.gaitState && (fit.key.endsWith('-north') || fit.key.endsWith('-northeast'))) {
      // Extend only the middle of the painted nape behind the moving collar.
      // Body/pauldron pixels are composited over this strip in their own pose.
      const skin=layer(fit,'identity'),[sx,sy,sw,sh]=skin.rect;
      const [ox,oy]=skin.offset,[w,h]=skin.size;
      const [cx]=fit.source.crown, y=fit.source.neckTop-8;
      const span=fit.key.startsWith('woman-')?27:32, x=cx-span/2;
      draw(g,fit,{image:skin.image,rect:[sx+(x-ox)*sw/w,sy+(y-oy)*sh/h,span*sw/w,9*sh/h],
        offset:[x,y],size:[span,40]});
    }
    if (behind && !fit.profileView) return;
    const headwear = appearance.gear?.head || PaintedGear.resolve({hat:appearance.hat}).head;
    const covered = headwear && !openHeadwear.has(headwear);
    const capHair = headwear==='head-0' && layer(fit,fit.style+'-cap');
    const name = capHair ? fit.style+'-cap' : fit.style + (covered ? '-compressed' : '-free');
    if (!behind) draw(g,fit,faceLayer(g,fit));
    if (fit.style === 'bald') return false;
    const hair = tintedHair(g,fit,name,appearance.hc,(headwear==='head-1'||headwear==='head-3')&&headwear);
    if (!fit.profileView || !hair) return draw(g,fit,hair);
    // The near shoulder covers the loose ends in profile. Keep the crown and
    // hairline in the head pass and put the ends into the pose's back pass.
    const joint = (fit.source.neckTop-fit.source.crown[1])*fit.scale+fit.width*.18;
    g.save();
    g.translate(fit.x,fit.top);
    g.rotate(fit.angle);
    g.beginPath();
    g.rect(-100,behind?joint:-100,200,behind?120:100+joint);
    g.clip();
    if (behind && !covered && (fit.style === 'loose' || fit.style === 'braid' || fit.style === 'gathered')) {
      const sway = Math.sin(phase*Math.PI*2)*.016;
      g.translate(0,joint);g.rotate(sway);g.translate(0,-joint);
    }
    g.rotate(-fit.angle);
    g.translate(-fit.x,-fit.top);
    if (behind && covered && headwear!=='head-1' && headwear!=='head-3' && fit.movingSide) {
      draw(g,fit,movingStrands(g,fit,appearance.hc));
    }
    const visible = draw(g,fit,hair);
    g.restore();
    return visible;
  }

  function movingStrands(g,fit,colors){
    const id=fit.key+'-'+fit.style,entry=ArtData.twoBodyMovement.strandJoins?.[id];
    if(!entry)return null;
    const key=[id,'moving-strands',...(colors||[])].join('|');
    if(hairCache.has(key))return hairCache.get(key);
    const [left,top,w,h,encoded]=entry,image=g.canvas.ownerDocument.createElement('canvas');
    image.width=w;image.height=h;
    const paint=image.getContext('2d'),pixels=paint.createImageData(w,h),data=atob(encoded);
    for(let i=0;i<data.length;i+=6){
      const p=4*(data.charCodeAt(i)+256*data.charCodeAt(i+1));
      for(let c=0;c<4;c++)pixels.data[p+c]=data.charCodeAt(i+2+c);
    }
    if(colors)PaintedCharacterView.tintStrands(pixels.data,colors);
    paint.putImageData(pixels,0,0);
    const part={image,rect:[0,0,w,h],offset:[left,top],size:[w,h]};
    hairCache.set(key,part);if(hairCache.size>96)hairCache.delete(hairCache.keys().next().value);
    return part;
  }

  function clearPaperUnderlay(pixels, face, woman) {
    // On the six 300 × 450 paper-doll underlays, the original scalp is
    // wholly above the jaw at source row 69 (men) or 85 (women). Lens
    // antialiasing outside the encoded material matte still carries alpha.
    const stride = face.rowWidth;
    const cx = Math.round(face.x);
    const jaw = Math.floor(face.y + (woman ? 39 : 41));
    for (let y = Math.max(0,Math.floor(face.y)-4); y < jaw; y++) {
      for (let x = cx-52; x <= cx+52; x++) pixels[(y*stride+x)*4+3] = 0;
    }
    // Pixel widths below the jaw were measured on the clean neck edge of
    // the 300px underlays. Widen into the collar before the shoulder caps.
    const contour = woman ? [[39,14],[44,12],[50,11],[54,11],[57,13],[60,17],[64,25],[69,39]]
      : [[41,16],[47,15],[52,13],[57,15],[60,19],[64,25],[69,41]];
    for(let band=1; band<contour.length; band++) {
      const [start,narrow]=contour[band-1], [end,wide]=contour[band];
      for(let dy=start;dy<end;dy++) {
        const half=narrow+(wide-narrow)*(dy-start)/(end-start);
        const row=(Math.floor(face.y)+dy)*stride;
        for(let x=cx-45;x<=cx+45;x++) {
          if(Math.abs(x-face.x)>half) pixels[(row+x)*4+3]=0;
        }
      }
    }
  }

  function clearBakedHead(pixels, mask, face, fit, materials = null, shoulders = null, removable = null) {
    const {rowWidth, x, y, width} = face;
    const old = pixels.slice();
    const cos = Math.cos(face.angle || 0), sin = Math.sin(face.angle || 0);
    const neck = (fit.source.neckTop-fit.source.crown[1])*fit.scale;
    const nativeProfile = fit.gaitState && (fit.profileView || fit.key.endsWith('-southeast'));
    const quarterGait = (fit.gaitState === 'walk' || fit.gaitState === 'run') && fit.key.endsWith('-southeast');
    const rear = fit.gaitState && (fit.key.endsWith('-north') || fit.key.endsWith('-northeast'));
    const garmentAt = i => old[i+3]>200 && [1,2,3,5].includes(Math.round(mask[i]/24));
    for (let index=0; index<pixels.length; index+=4) {
      if (!pixels[index+3] || shoulders?.[index/4] || removable && !removable[index/4]) continue;
      const material = Math.round(mask[index]/24);
      const p = index/4, row = Math.floor(p/rowWidth), col = p%rowWidth;
      const across = col+.5-x, down = row+.5-y;
      const horizontal = across*cos+down*sin, vertical = -across*sin+down*cos;
      // A raised far sleeve can enter the baked jaw/hair mask on the two
      // front diagonals. Its registered garment pixels already contain the
      // correct dye, lighting and coverage, including the antialiased edge.
      if (quarterGait && materials?.[p] === 1) continue;
      if (nativeProfile && vertical < width*.77 && vertical > -width*.44 && Math.abs(horizontal)<width*.94) {
        pixels[index+3]=0;
        continue;
      }
      if (fit.gaitState && fit.profileView && vertical>=width*.77 && vertical<width*1.58 &&
          horizontal>width*.23 && horizontal<width*.98) {
        pixels[index+3]=0;
        continue;
      }
      if (mask[index+3]<64 || material !== 4 && material !== 10) continue;
      if (Math.abs(horizontal) > width*1.64 || vertical < -width*.5 || vertical > width*2.8) continue;
      const bakedHair = material === 10 && PaintedCharacterView.component(mask,index) === 7;
      // A preserved strip of the previous jaw used to protrude from the
      // newly fitted face. Clear the source down to its measured neckline;
      // do not use the smaller replacement face to decide where skin ends.
      const jawLimit = nativeProfile ? width*(horizontal>width*.14?1.38:1.05) : neck-width*.38;
      if (!bakedHair && (material !== 4 || vertical >= jawLimit || Math.abs(horizontal)>width*.99)) continue;
      const below = index+rowWidth*4*Math.max(2,Math.round(width*.25));
      const garment = Math.round(mask[below]/24);
      if (rear && bakedHair && vertical>neck && Math.abs(horizontal)<width*1.25) {
        // A long source ponytail can cover several complete rows of armor.
        // Interpolate across the same-row garment, inside its two real edges.
        let left=0,right=0;
        const reach=Math.ceil(width*1.4);
        for(let d=1;d<=reach && (!left||!right);d++) {
          if (!left && col>=d && garmentAt(index-d*4)) left=d;
          if (!right && col+d<rowWidth && garmentAt(index+d*4)) right=d;
        }
        if (left && right) {
          for(let c=0;c<3;c++)pixels[index+c]=(right*old[index-left*4+c]+left*old[index+right*4+c])/(left+right);
          continue;
        }
      }
      if (bakedHair && vertical>neck && [1,2,3,5].includes(garment) && old[below+3]>200) {
        pixels.set(old.subarray(below,below+4),index);
      } else {
        pixels[index+3] = 0;
      }
    }
    if (fit.key.endsWith('-doll') && rowWidth === 300) clearPaperUnderlay(pixels,face,fit.key.startsWith('woman-'));
  }

  function paperGrip(appearance, identity) {
    const catalog=ArtData.fittedIdentities?.paperGrips, equipped=appearance.gear?.weapon;
    const study=ArtData.reviewedArmory?.entries[equipped]?.study || equipped;
    const item=catalog?.weapons[study];
    if (!item || !identity || appearance.build || appearance.armorMaterial || appearance.fx ||
        appearance.gear?.hands || appearance.gear?.cloak || PaintedTwoBody.outfit(appearance)!=='plate') return null;
    const pose=catalog.poses[identity.key]?.[item.side];
    if (!pose) return null;
    const sex=appearance.combo>5?'woman':'man', measure=item.registered[sex];
    const pieces=['clear','arm','fingers'].map(part=>layer(identity,'paper-'+item.side+'-'+part));
    if (pieces.some(part=>!part)) return null;
    return {side:item.side+'Palm',p:pose.p,angle:measure.angle,pivot:measure.pivot,
      height:measure.cm*2.25,pieces};
  }

  return { file, fit, layer, draw, drawFace, clearBakedHead, shoulderMask, paperGrip };
})();
