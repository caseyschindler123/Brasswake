/* Fitted face, hair and headwear registered to the approved actor pose. */
const PaintedIdentity = (() => {
  const directions = ['south', 'southeast', 'east', 'northeast', 'north', 'northeast', 'east', 'southeast'];
  const openHeadwear = new Set(['head-5', 'dojo-8']);
  const hairCache = new Map();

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
    const [top, x, width] = frame.head;
    const woman = appearance.combo > 5;
    const nominal = (woman ? 126 : 133) * ArtData.twoBodyMovement.scale;
    const expected = nominal * (woman ? .116 : .121);
    const scale = paper
      ? width / (source.figureHeight * (woman ? .097 : .099))
      : nominal * Math.max(.88, Math.min(1.10, width / expected)) / source.figureHeight;
    const mirror = !paper && direction > 0 && direction < 4;
    const profileView = !paper && (direction === 2 || direction === 6);
    return { key, x, top, width, scale, image, source, mirror, profileView,
      angle: frame.angle || 0, style: style(appearance) };
  }

  function layer(fit, name) {
    const data = ArtData.fittedIdentities.items[fit.key + '-' + name];
    if (!data) return null;
    const [x,y,w,h,dx,dy,fw,fh] = data;
    return { rect: [x,y,w,h], offset: [dx,dy], size: [fw,fh], image: fit.image };
  }

  function draw(g, fit, part) {
    if (!part) return false;
    const [cx,cy] = fit.source.crown;
    const [dx,dy] = part.offset;
    g.save();
    g.translate(fit.x,fit.top);
    g.rotate(fit.angle);
    if (fit.mirror) g.scale(-1,1);
    g.drawImage(part.image, ...part.rect, (dx-cx)*fit.scale, (dy-cy)*fit.scale,
      part.size[0]*fit.scale, part.size[1]*fit.scale);
    g.restore();
    return true;
  }

  function tintedHair(g, fit, name, colors) {
    const part = layer(fit,name);
    if (!part || !colors) return part;
    const key = [fit.key,name,...colors].join('|');
    if (hairCache.has(key)) return hairCache.get(key);
    const [x,y,w,h] = part.rect;
    const image = g.canvas.ownerDocument.createElement('canvas');
    image.width = w; image.height = h;
    const paint = image.getContext('2d',{willReadFrequently:true});
    paint.drawImage(part.image,x,y,w,h,0,0,w,h);
    const pixels = paint.getImageData(0,0,w,h);
    PaintedCharacterView.tintStrands(pixels.data,colors);
    paint.putImageData(pixels,0,0);
    const result = { ...part, image, rect: [0,0,w,h] };
    hairCache.set(key,result);
    if (hairCache.size > 96) hairCache.delete(hairCache.keys().next().value);
    return result;
  }

  function drawFace(g, fit, appearance, phase = 0, behind = false) {
    if (behind && !fit.profileView) return;
    const headwear = appearance.gear?.head || PaintedGear.resolve({hat:appearance.hat}).head;
    const covered = headwear && !openHeadwear.has(headwear);
    const name = fit.style + (covered ? '-compressed' : '-free');
    if (!behind) draw(g, fit, layer(fit,'identity'));
    if (fit.style === 'bald') return false;
    const hair = tintedHair(g,fit,name,appearance.hc);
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
    const visible = draw(g,fit,hair);
    g.restore();
    return visible;
  }

  function clearBakedHead(pixels, mask, face, fit) {
    const {rowWidth, x, y, width} = face;
    const old = pixels.slice();
    const cos = Math.cos(face.angle || 0), sin = Math.sin(face.angle || 0);
    const neck = (fit.source.neckTop-fit.source.crown[1])*fit.scale;
    for (let index=0; index<pixels.length; index+=4) {
      if (!pixels[index+3] || mask[index+3] < 64) continue;
      const material = Math.round(mask[index]/24);
      if (material !== 4 && material !== 10) continue;
      const p = index/4, row = Math.floor(p/rowWidth), col = p%rowWidth;
      const across = col+.5-x, down = row+.5-y;
      const horizontal = across*cos+down*sin, vertical = -across*sin+down*cos;
      if (Math.abs(horizontal) > width*1.64 || vertical < -width*.5 || vertical > width*2.8) continue;
      const bakedHair = material === 10 && PaintedCharacterView.component(mask,index) === 7;
      if (!bakedHair && (material !== 4 || vertical >= neck-width*.38 || Math.abs(horizontal)>width*.99)) continue;
      const below = index+rowWidth*4*Math.max(2,Math.round(width*.25));
      const garment = Math.round(mask[below]/24);
      if (bakedHair && vertical>neck && [1,2,3,5].includes(garment) && old[below+3]>200) {
        pixels.set(old.subarray(below,below+4),index);
      } else {
        pixels[index+3] = 0;
      }
    }
  }

  return { file, fit, layer, draw, drawFace, clearBakedHead };
})();
