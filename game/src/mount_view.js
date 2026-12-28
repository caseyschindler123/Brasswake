/* Compose the painted horse, its rider, and its directional overlap. */
const MountView = (() => {
  // Scene facing order is S, SW, W, NW, N, NE, E, SE.
  const art = typeof MountArt === "undefined" ? require("./artmount") : MountArt;
  const directions = [0, 1, 2, 3, 4, 3, 2, 1];
  const mirrored = [false, true, true, true, false, false, false, false];
  const headings = [0, -.8, -1, -.7, 0, .7, 1, .8];
  const stances = [
    [[-18, 17], [18, 17]], [[-14, 21]], [[-12, 24]], [[0, 24]],
    [[-18, 17], [18, 17]], [[0, 24]], [[12, 24]], [[14, 21]],
  ];
  const riderRise = 58;
  const standingFrames = new WeakMap();
  const riderFrames = new WeakMap();
  const catalog = typeof HorseCatalog === 'undefined' ? require('./horse_catalog') : HorseCatalog;
  const variants = new Map();
  let image;

  function preload(retry=false, breed) {
    if (typeof Image === 'undefined') return null;
    if (typeof CharacterBank !== 'undefined') return CharacterBank.image('horses/stride-'+(Mounts.coat(breed)||'highwatch-black')+'.webp');
    if (breed) {
      if (!Object.hasOwn(catalog, breed)) return null;
      const now=performance.now();
      let sheet = variants.get(breed)?.sheet;
      if (retry && sheet?.complete && !sheet.naturalWidth) sheet = null;
      if (!sheet) {
        sheet = new Image();
        sheet.src = 'art/mount/herd/' + breed + '.webp';
      }
      variants.delete(breed);
      variants.set(breed, {sheet, used:now});
      // Keep every visible coat alive while its frames are being drawn.
      for (const [id,entry] of variants) {
        if (variants.size<=2 || now-entry.used<1000) break;
        variants.delete(id);
      }
      return sheet;
    }
    if(retry&&image?.complete&&!image.naturalWidth)image=null;
    if (!image) {
      image = new Image();
      image.src = 'art/' + art.image;
    }
    return image;
  }

  function advance(actor, distance, running) {
    if (!(distance > 0) || !Number.isFinite(distance)) return 0;
    const from = actor.mountCycle || 0;
    const to = from + distance / (running ? art.stride.gallop : art.stride.walk);
    actor.mountCycle = to % 1;
    return contacts(from, to, running);
  }

  function contacts(from, to, running) {
    const strikes = running ? art.strikes.gallop : art.strikes.walk;
    return strikes.reduce((sum, beat) => sum + Math.floor(to - beat) - Math.floor(from - beat), 0);
  }

  function pose({ direction, distance, cycle, moving, running } = {}) {
    const facing = Number.isInteger(direction) && direction >= 0 && direction < 8 ? direction : 0;
    const stride = running ? art.stride.gallop : art.stride.walk;
    const parts = art.frames;
    const travelled = Number.isFinite(distance) && distance > 0 ? distance : 0;
    const progress = Number.isFinite(cycle) ? cycle % 1 : (travelled % stride) / stride;
    const sample = Math.floor(progress * parts * art.groundBand.subframes);
    const phase = moving ? Math.floor(sample / art.groundBand.subframes) : -1;
    const band = moving ? (directions[facing] * 2 + Number(!!running)) * parts * art.groundBand.subframes + sample : -1;
    return {
      band, facing, row: directions[facing], flip: mirrored[facing], column: phase < 0 ? 0 : 1 + phase + (running ? parts : 0),
      lean: moving && running ? 1.5 * headings[facing] : 0,
    };
  }

  function newFrame(withRider = false) {
    const canvas = document.createElement('canvas');
    const [width, height] = art.size;
    canvas.width = width;
    canvas.height = withRider ? art.groundBand.bottom + riderRise : height;
    canvas.hr = 1;
    [canvas.originX, canvas.originY] = art.origin;
    if (withRider) canvas.originY += riderRise;
    return canvas;
  }

  function horseLayer(g, { column, row, flip, band, sheet, breed, saddled }, y) {
    const [width, height] = art.size;
    g.save();
    if (flip) {
      g.translate(width, 0);
      g.scale(-1, 1);
    }
    const fit = art.groundBand;
    const cropHeight = band >= 0 && row < 5 ? fit.y : height;
    g.drawImage(sheet, column * width, row * height, width, cropHeight, 0, y, width, cropHeight);
    if (cropHeight < height) {
      const bandHeight = fit.bottom - fit.y;
      const x = (band % fit.columns) * width;
      const sourceY = fit.start + Math.floor(band / fit.columns) * bandHeight;
      g.drawImage(sheet, x, sourceY, width, bandHeight, 0, y + fit.y, width, bandHeight);
    }
    if (breed && saddled && row < 5) {
      const tackY = sheet.naturalHeight - 5 * height;
      g.drawImage(sheet, column * width, tackY + row * height, width, height, 0, y, width, height);
    }
    g.restore();
  }

  function drawable(options) {
    const sheet = preload(false, options.breed);
    if (!sheet?.complete || !sheet.naturalWidth) return null;
    return { ...pose(options), sheet, breed: options.breed, saddled: options.saddled !== false };
  }

  function unridden(options={}) {
    if (typeof CharacterField !== 'undefined') return CharacterField.mount(null,options.breed||'highwatch-black',
      options.direction||0,!!options.moving,!!options.running,options.distance||0,options.cycle,options.saddled!==false,!!options.prize);
    const position = drawable(options);
    if (!position) return null;
    let frames = standingFrames.get(position.sheet);
    if (!frames) standingFrames.set(position.sheet, frames = new Map());
    const key = [position.facing, position.saddled, position.band].join('/');
    if (!frames.has(key)) {
      const canvas = newFrame();
      if (options.moving) canvas.height = art.groundBand.bottom;
      horseLayer(canvas.getContext('2d'), position, 0);
      frames.set(key, canvas);
      if (frames.size > art.frames * art.groundBand.subframes * 2 + 2)
        frames.delete(frames.keys().next().value);
    }
    return frames.get(key);
  }

  function standing(direction, options={}) {
    return unridden({ ...options, direction, moving: false });
  }

  function shadow(g, x, y, facing) {
    const heading = facing * Math.PI / 4 + Math.PI / 2;
    g.save();
    g.translate(x, y + 3);
    g.scale(1, .46);
    g.rotate(heading);
    for (const [radiusX, radiusY, alpha] of [[39, 17, .12], [34, 13, .16]]) {
      g.fillStyle = `rgba(21,17,15,${alpha})`;
      g.beginPath();
      g.ellipse(0, 0, radiusX, radiusY, 0, 0, 2 * Math.PI);
      g.fill();
    }
    g.restore();
  }

  function leg(g, rider, hipY, originX, x, y, foot, source, dual) {
    const [shift, length] = foot, [footX, footY] = source;
    const halfWidth = Math.max(4, Math.round((rider.anchor?.[2] || 9) * .48));
    const start = originX + (dual ? Math.sign(shift) * halfWidth : shift * .2);
    const bottom = Math.min(rider.height - 1, Math.ceil(footY + halfWidth));
    for (let row = 0; row < length; row++) {
      const progress = row / (length - 1);
      const bend = shift * (progress < .55 ? progress / .55 : 1 - (progress - .55) * .56);
      const center = start + (footX - start) * progress;
      const left = Math.max(0, Math.round(center - halfWidth));
      const width = Math.min(rider.width - left, halfWidth * 2);
      const sourceY = Math.round(hipY + (bottom - hipY) * progress);
      g.drawImage(rider, left, sourceY, width, 1,
        Math.round(x + bend + start - originX - halfWidth), y + row, width, 1);
    }
  }

  function compose(rider, position) {
    const canvas = newFrame(true), g = canvas.getContext('2d');
    const { facing, row, flip, column, lean } = position;
    const [saddleX, saddleY] = art.registration[row][column];
    const groundX = canvas.originX;
    const x = (flip ? canvas.width - saddleX : saddleX);
    const y = saddleY + riderRise;
    const [headY, headX, headWidth] = rider.anchor || [0, rider.width / 2, 9];
    const groundY = Math.min(rider.height - 1, rider.originY ?? rider.height - 1);
    const hipY = Math.max(1, Math.min(rider.height - 1, Math.round(headY + (groundY - headY) * .58)));
    const originX = Math.round(rider.originX ?? rider.width / 2);
    const upperX = Math.round(x - originX + lean);
    const upperY = y - hipY;

    shadow(g, groundX, canvas.originY, facing);
    horseLayer(g, position, riderRise);
    const foreground = () => {
      if (row < 2) horseLayer(g,{...position,row:row+5},riderRise);
    };
    const seated=CharacterPoses.rider(g,rider,position,x,y,foreground);
    if(seated){canvas.anchor=[seated.top,seated.x,headWidth];return canvas;}
    if(rider.riderAppearance)canvas.pendingParts=true;
    const feet = stances[facing];
    const lower = (rider.feet?.length === 2 ? rider.feet : [[originX - 4, groundY], [originX + 4, groundY]]).slice();
    const dual = feet.length === 2;
    lower.sort((a, b) => dual ? a[0] - b[0] : b[1] - a[1]);
    for (let i = 0; i < feet.length; i++) leg(g, rider, hipY, originX, x, y, feet[i], lower[i], dual);
    g.drawImage(rider, 0, 0, rider.width, hipY, upperX, upperY, rider.width, hipY);
    foreground();
    canvas.anchor = [headY + upperY, headX + upperX, headWidth];
    return canvas;
  }

  function frame(rider, options) {
    if (!rider || rider.height < 2) return null;
    if (typeof CharacterField !== 'undefined' && rider.riderAppearance)
      return CharacterField.mount(rider.riderAppearance,options?.breed||'highwatch-black',options?.direction||0,
        !!options?.moving,!!options?.running,options?.distance||0,options?.cycle);
    const position = drawable(options || {});
    if (!position) return null;
    let frames = riderFrames.get(rider);
    if (!frames) riderFrames.set(rider, frames = new Map());
    const key = `${position.facing}:${position.column}:${position.lean}:${position.band}:${position.breed || ""}:${position.saddled}`;
    let canvas = frames.get(key);
    if (!canvas) {
      canvas = compose(rider, position);
      if(!canvas.pendingParts)frames.set(key, canvas);
      if (frames.size > art.frames * art.groundBand.subframes + 1) frames.delete(frames.keys().next().value);
    }
    return canvas;
  }

  return { preload, advance, contacts, pose, standing, unridden, horse:unridden, frame };
})();
if (typeof module !== 'undefined') module.exports = MountView;
