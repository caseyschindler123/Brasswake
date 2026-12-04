/* Bent-arm carry for the native 300 × 450 frontal paper doll. */
const PaperHand = (() => {
  function fit(appearance, frame) {
    const id = appearance.gear ? appearance.gear.weapon : 'w' + appearance.wpn;
    const item = ArtData.paperHand.weapons[id];
    if (!item) return null;
    const outfit = PaintedTwoBody.outfit(appearance);
    const sex = Number(appearance.combo > 5);
    const registered = ArtData.paperHand.fits[[outfit, sex, item.side].join('-')];
    const scale = frame.bodyScale || 1;
    const [x, y] = registered.grip;
    const gloves = appearance.gear?.hands;
    const metal = gloves ? ['hands-plated','hands-gilded','dojo-5'].includes(gloves) : ['plate','knight'].includes(outfit);
    return { registered, scale, side: item.side ? 'leftPalm' : 'rightPalm',
      p: [150 + (x - 150) * scale, y], angle: 0, pivot: item.pivot, height: item.cm * 2.25,
      metal, gloves, appearance };
  }

  function tile(atlas, rect, mirror) {
    const canvas = document.createElement('canvas');
    canvas.width = rect[2]; canvas.height = rect[3];
    const g = canvas.getContext('2d', {willReadFrequently:true});
    if (mirror) { g.translate(canvas.width, 0); g.scale(-1, 1); }
    g.drawImage(atlas, ...rect, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  function erase(ctx, atlas, registered) {
    const [x, y, u, v, w, h] = registered.erase;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.drawImage(atlas, u, v, w, h, x, y, w, h);
    ctx.restore();
  }

  function apply(body, atlas, fit) {
    const {registered:r, appearance:a, scale, gloves, metal} = fit;
    const [x,y] = r.at, [, , w,h] = r.color;
    const arm = tile(atlas, r.color, r.mirror);
    const ctx = arm.getContext('2d');
    const paint = ctx.getImageData(0,0,w,h);
    const mask = tile(atlas,r.mask,r.mirror).getContext('2d').getImageData(0,0,w,h);
    const owners = new Uint8Array(w*h);
    for (let i=0;i<owners.length;i++) {
      const id = Math.round(mask.data[i*4]/24);
      owners[i] = id===4 ? 2 : id===1 ? 1 : 0;
    }
    PaintedCharacterView.tintPixels(paint.data, mask.data, a, false, null, owners);
    ctx.putImageData(paint,0,0);
    const g=body.getContext('2d');
    erase(g,atlas,r);
    g.drawImage(arm,x,y);

    const image = tile(atlas,metal?r.plate:r.bare,r.mirror);
    const front = image.getContext('2d'), hand = front.getImageData(0,0,w,h);
    const mat = a.handMaterial || (gloves==='hands-gilded'?EquipmentRules.MATERIALS.gilded:
      gloves && !metal ? EquipmentRules.MATERIALS[gloves.includes('thief')?'waxed':'hide'] : null);
    const part = gloves?8:metal?3:4;
    for (let i=0;i<owners.length;i++) {
      mask.data[i*4] = part*24;
      mask.data[i*4+2] = part*24;
      mask.data[i*4+3] = 255;
      owners[i] = part===4 ? 2 : 0;
    }
    PaintedCharacterView.tintPixels(hand.data,mask.data,{...a,handMaterial:mat},false,null,owners);
    front.putImageData(hand,0,0);
    // A continuous palm behind the handle also supplies the shadow between fingers.
    g.drawImage(image,x,y);
    return {image,rect:[0,0,w,h],offset:[150+(x-150)*scale,y],size:[w*scale,h]};
  }

  function fitClothEffect(surface, atlas, fit) {
    const r=fit.registered, ctx=surface.getContext('2d');
    erase(ctx,atlas,r);
    const arm=tile(atlas,r.color,r.mirror), g=arm.getContext('2d');
    const w=arm.width,h=arm.height,paint=g.getImageData(0,0,w,h);
    const mask=tile(atlas,r.mask,r.mirror).getContext('2d').getImageData(0,0,w,h);
    for(let i=0;i<paint.data.length;i+=4) {
      if(Math.round(mask.data[i]/24)!==1) paint.data[i+3]=0;
      else {const shade=Math.round((paint.data[i]+paint.data[i+1]+paint.data[i+2])/3);paint.data.fill(shade,i,i+3);}
    }
    g.putImageData(paint,0,0);ctx.drawImage(arm,...r.at);
  }
  return {fit,apply,fitClothEffect};
})();
