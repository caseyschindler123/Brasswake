  /* Surveyed outdoor tournaments. One camera-independent raster per visible ground.
  All points, including the shadows and the aisle, are projected from world tiles. */
  const paintPilgrimageStadium = (() => {
    const designs = [
      null,
      // Canvas, folded canvas, heraldry, pitch, edging and seating.
      ['#2c7978', '#206062', 'wave', 'trail', 'wood'],
      ['#568855', '#2d5544', 'reed', 'planks', 'wood'],
      ['#db9f39', '#ae6f26', 'wheat', 'trail', 'grass'],
      ['#af482d', '#762616', 'bridge', 'planks', 'wood'],
      ['#b6381e', '#792322', 'flame', 'dry', 'brick'],
      ['#7266a9', '#453858', 'quarry', 'dry', 'slate'],
      ['#99394d', '#5b263e', 'ridge', 'trail', 'slate'],
      ['#ae4631', '#87342b', 'sun', 'beach', 'marble']
    ];
    // Reuse the textures and body poses already loaded by the region.
    // A missing bitmap leaves a worn base colour and is repainted on arrival.
    const rasters = new Map();
    const fabrics = new Map();
    const baseColours = {planks:'#875d39', trail:'#b9936d', dry:'#9a8071', marble:'#d4c7ad', beach:'#dcbd92', cobble:'#947e6e'};
    const placeholder = new Map();
    function swatch(name) {
      if (!placeholder.has(name)) {
        const c = mk(8, 8), g = c.getContext('2d');
        g.fillStyle = baseColours[name];
        g.fillRect(0, 0, 8, 8);
        placeholder.set(name, c);
      }
      return placeholder.get(name);
    }
    let woodSource, ash, marbleSource, block;
    function materials(region) {
      const textures = {}, parts = {};
      const names = new Set(['marble', 'planks', designs[region][3], 'cobble']);
      let bits = '';
      for (const name of names) {
        const layer = img('g/' + name + '.webp');
        bits += layer.ok ? '1' : '0';
        textures[name] = layer.ok ? layer.im : swatch(name);
      }
      for (const name of ['cornice', 'post_inner', 'roof_surface', 'wall_worn']) {
        parts[name] = architecturePiece(region, name);
        bits += parts[name] ? '1' : '0';
      }
      const [cloth, fold] = designs[region];
      const custom = (w, h, draw) => {
        const c = mk(w, h);
        draw(c.getContext('2d'), w, h);
        return c;
      };

      if (!fabrics.has(region)) fabrics.set(region, custom(144, 96,(g, w, h)=> {
        const pigment = fold;
        g.fillStyle = pigment; g.fillRect(0, 0, w, h);
        for (let i = 0; i<6; i++) {
          const u = i*24; g.fillStyle = i%2===0?cloth:fold; g.fillRect(u, 0, 24, h);
          const grad = g.createLinearGradient(u, 0, u+24, 0);
          for (const [f, k] of [[0, '#130c08a9'], [.13, '#190f0610'], [.45, '#ffe3a630'], [.9, '#fff8e300'], [1, '#170c0c88']])grad.addColorStop(f, k);
          g.fillStyle = grad; g.fillRect(u, 0, 24, h);
          g.fillStyle = '#e5ba78ae'; g.fillRect(u+1, 0, 1, h);
        }
        for (const v of [6, 10, 83, 88]) {g.fillStyle = '#f4c881'; g.fillRect(0, v, w, 1.6)}
        let seed = 42; for (let j = 0; j<2500; j++) {seed = seed*16807%2147483647; g.fillStyle = j%2?'#fdeab61c':'#190e1140'; g.fillRect(seed%w,(seed>>10)%h, 1, 2)}
      }));
      if (marbleSource !== textures.marble) {
        marbleSource = textures.marble;
        block = custom(192, 104,(g, w, h)=> {
          const t = marbleSource; g.drawImage(t, 0, 0, w, h);
          for (let j = 0; j<3; j++)for (let i = -1; i<3; i++) {
            const x = 64*i+(j%2)*32, y = j*35;
            g.fillStyle = ['#82502055', '#b78c5150', '#71533c5a', '#c7976050'][(i+j*3+1)%4]; g.fillRect(x, y, 64, 35);
            g.fillStyle = '#312011a0'; g.fillRect(x, y+32, 64, 3); g.fillRect(x+62, y, 2, 35);
            g.fillStyle = '#fff0cdba'; g.fillRect(x, y, 62, 2); g.fillRect(x, y, 2, 32);
          }
        });
      }
      if (woodSource !== textures.planks) {
        woodSource = textures.planks;
        ash = custom(140, 68,(g, w, h)=> {
          g.drawImage(woodSource, 0, 0, w, h);
          let seed = 37; const r = ()=> ((seed = seed*16807%2147483647)/2147483647);
          for (let j = 0; j<4; j++) {
            const y = j*17;
            g.fillStyle = ['#87421989', '#98643aaa', '#814c20ad', '#945a268c'][j]; g.fillRect(0, y, w, 17);
            for (let l = 0; l<45; l++) {
              const v = y+1+r()*15; g.fillStyle = r()<.52?'#42230f69':'#ffdb934f'; g.fillRect(r()*w, v, r()*54, .7)
            }
            g.fillStyle = '#2e1a0bd4'; g.fillRect(0, y, w, 1.3); g.fillStyle = '#f3ce8499'; g.fillRect(0, y+1.4, w, 1);
            for (const x of [5, 133]) {g.fillStyle = '#2b1c14'; g.fillRect(x, y+7, 2.5, 2.5); g.fillStyle = '#fbcd80'; g.fillRect(x, y+7, 1.3, .7)}
          }
        });
      }


      return {textures, parts, clothIm:fabrics.get(region), bits};
    }
    // A sparse seated audience uses anonymous, already registered town looks.
    // Bake sprites directly into the ground. Retain no references to evictable character frames.
    function audience(pitch, phase) {
      const seated = [[], []];
      if (!pitch.tiers || phase === 'quiet' || typeof fieldLab !== 'undefined' && fieldLab?.hideNpcs) return seated;
      const folk = map.ents.filter(e => e.kind === 'folk' && e.npcLook);
      for (let j = 0; j < Math.min(20, folk.length); j++) {
        const e = folk[Math.floor((j+.5)*folk.length/Math.min(20, folk.length))];
        for (const side of [0, 1]) {
          const dir = side ? 7 : 1;
          const pose = {direction:dir, source:dir, row:23, frame:0, scale:1, flip:0};
          const im = npcFrame(e.npcLook, pose, e);
          if (!im) seated.pending = true;
          seated[side].push(im);
        }
      }
      return seated;
    }
    // Two surfaces may share a view. Cap all retained pixels at 12 MiB,
    // independent of the canvas backing ratio and the number of towns visited.
    const budget = 3 * 1024 * 1024;
    let pixels = 0;
    function evict(pitch) {
      const item = rasters.get(pitch);
      if (!item) return;
      rasters.delete(pitch);
      pixels -= item.c.width * item.c.height;
      item.c.width = item.c.height = 0;
    }
    function raster(pitch, project, options, anchor, art, tag, now) {
      const {left, right, top, bottom} = pitch.bounds;
      const {x, y, w, h} = pitch.parcel || {
        x:left-1, y:top-1-pitch.tiers, w:right-left+3, h:bottom-top+4+pitch.tiers
      };
      const corners = [[x, y], [x+w, y], [x, y+h], [x+w, y+h]].map(([a, b])=> project(a, b, 0));
      const xs = corners.map(p=> p[0]-anchor[0]), ys = corners.map(p=> p[1]-anchor[1]);
      const ox = Math.floor(Math.min(...xs))-32, oy = Math.floor(Math.min(...ys))-(pitch.stands?140:64);
      const width = Math.ceil(Math.max(...xs))+32-ox, height = Math.ceil(Math.max(...ys))+32-oy;
      const scale = Math.min(K, Math.sqrt((budget*.7)/(width*height)));
      const pw = Math.floor(width*scale), ph = Math.floor(height*scale);
      const previous = rasters.get(pitch);
      const delay = previous?.tag === tag ? Math.min(15000, previous.delay * 2) : 300;
      evict(pitch);
      while (rasters.size && pixels + pw*ph > budget) evict(rasters.keys().next().value);
      const c = mk(pw, ph), g = c.getContext('2d');
      if (typeof fieldLab !== 'undefined' && fieldLab) fieldLab.stadiumAllocs++;
      g.scale(scale, scale);
      g.imageSmoothingEnabled = true;
      const local = (u, v, z = 0) => {
        const q = project(u, v, z);
        return [q[0]-anchor[0]-ox, q[1]-anchor[1]-oy];
      };
      const figures = audience(pitch, options.phase);
      compose(g, pitch, local, options, art, figures);
      const item = {c, ox, oy, scale, tag, delay, retry:figures.pending ? now+delay : Infinity};
      pixels += pw*ph;
      rasters.set(pitch, item);
      return item;
    }
    function draw(ctx, pitch, project, options) {
      const anchor = project(...pitch.center, 0);
      const art = materials(pitch.region);
      const tag = [art.bits, options.phase, options.season].join('/');
      const now = performance.now();
      let item = rasters.get(pitch);
      if (!item || item.tag !== tag || item.retry <= now) {
        item = raster(pitch, project, options, anchor, art, tag, now);
      }
      const {c, ox, oy, scale} = item;
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(c, anchor[0]+ox, anchor[1]+oy, c.width/scale, c.height/scale);
      // Never invalidate the seating raster to move the flags or the cast.
      if (options.signal) drawFieldSignal(ctx, pitch, project, options.signal, options.time);
      ctx.restore();
    }

    const ease = n => {
      const t = Math.max(0, Math.min(1, n));
      return t*t*(3-2*t);
    };
    function figure(g, actor, x, y, facing, walked = 0) {
      if (typeof fieldLab !== 'undefined' && fieldLab?.hideNpcs) return;
      const look = actor?.npcLook;
      if (!look) return;
      const height = look.height || 1;
      const progress = walked ? ActorRig.strideProgress(walked/height, false, paintedProfile(look)) : 0;
      const im = npcFrame(look, {source:facing, row:walked ? 0 : -1,
        frame:Math.floor(progress*24), progress}, actor);
      if (!im) return;
      const scale = height*TALLY_ADULT_SCALE/K;
      g.drawImage(humanShadow(), x-6, y-1, 12, 10/3);
      g.drawImage(im.detail||im, x-(im.originX??im.width/2)*scale, y+1-(im.originY??im.height)*scale,
        im.width*scale, im.height*scale);
    }

    // The paired standards turn on their footings. Follow the fly edge with
    // a travelling ripple, leaving the stitched hoist attached to the shaft.
    function standard(g, x, y, side, angle, t, cloth, fold, furl, scale) {
      g.save();
      g.translate(x, y);
      g.scale(side*scale, scale);
      g.rotate(angle);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -35);
      g.lineWidth = 2.4; g.strokeStyle = '#432516'; g.stroke();
      g.lineWidth = 1; g.strokeStyle = '#e0b477'; g.stroke();
      g.beginPath(); g.arc(0, -35, 1.5, 0, Math.PI*2);
      g.fillStyle = '#f9d687'; g.fill();
      // The fabric trails the swing, then streams out on the far side.
      if (furl) g.scale(1-2*furl,1);
      g.beginPath();
      for (let j = 0; j <= 16; j++) {
        const u = j/16;
        const v = -33 + u*(1.6 + 1.85*Math.sin(7*u-8*t));
        g.lineTo(15*u, v);
      }
      for (let j = 16; j >= 0; j--) {
        const u = j/16;
        g.lineTo(15*u, -23 + u*(1.6 + 1.85*Math.sin(7*u-8*t-.4)));
      }
      g.closePath();
      const silk = g.createLinearGradient(0,0,15,0);
      for (const [u,c] of [[0,fold],[.12,cloth],[.35,'#fff3d1'],[.62,cloth],[.84,fold],[1,cloth]])
        silk.addColorStop(u,c);
      g.fillStyle = silk; g.fill();
      g.lineWidth = .8; g.strokeStyle = '#4b2d1f'; g.stroke();
      g.lineWidth = .43; g.strokeStyle = '#ffdfa1'; g.stroke();
      g.restore();
    }

    function drawFieldSignal(g, pitch, project, cue, time) {
      const t = time - cue.start/1000;
      const result = cue.result;
      const awarded = result?.outcome === 'win' && (result.kind === 'mark' || result.kind === 'title');
      // The player already has control on frame one. Stand beyond the
      // fighting boundary, then stage the call beside the real exit tile.
      // The isometric camera projects x-y horizontally. Move down the rail
      // on wider screens to stay below the HUD. Reserve room for both flags.
      const rail = pitch.bounds.left-.45, [sx,sy] = pitch.starts[0];
      const offset = Math.min(sx-rail, Math.max(0, (vw/2-44)/T));
      const [x,y] = result ? project(...pitch.gate, 0) : project(rail,sy-(sx-rail)+offset,0);
      // Place the party on the side opposite the physical tournament board.
      const side = pitch.direction?.[0] === 1 ? -1 : 1;
      const u = result ? x-42*side : x, v = result ? y+5 : y;
      const [cloth,fold] = pitch.region === 6 ? ['#fffef2','#a6977e'] : designs[pitch.region];
      const raise = ease(t/.48), lower = ease((t-1.7)/.85);
      const angle = awarded ? .51-.96*ease((t-.45)/.75) :
        !result || result.outcome === 'win' ? .82-.66*raise+.79*lower : .18+.92*ease(t/.85);
      g.save();
      g.globalAlpha *= ease((pilgrimageSignalMs/1000-t)/.65);
      const scale = !result && pitch.region === 8 ? .66 : 1;
      for (const s of [-1,1]) standard(g,u+s*8,v,s,angle,t,cloth,fold,awarded && ease((t-.72)/.45),scale);
      const step = Math.min(1, t/.68);
      const toward = result ? side : 1;
      figure(g,cue.caller,u-17*(1-step)*toward,v+1,step<1 ? 4+2*toward : (8-toward)%8,
        step<1 ? step*17/(Math.SQRT2*T) : 0);
      if (result) {
        const retreat = ease((t-1.4)/1.3);
        figure(g,cue.opponent,x-(20+12*retreat)*side,y+19+6*retreat,retreat ? (8+side)%8 : 4+2*side,
          retreat && retreat<1 ? retreat*12/T : 0);
      }
      if (awarded) {
        const book = img('i/tome.webp',false,false), wax = img('ui/seal.webp',false,false);
        if (book.ok && wax.ok) {
          const present = ease((t-1.6)/.9);
          g.translate(u + side*(19+12*present),v-17-18*raise+6*present);
          g.rotate(side*(-.33 + .46*present));
          g.drawImage(book.im,-8,-9,16,18);
          if (t > .55) {
            const press = ease((t-.55)/.53);
            const stamp = 12-4*press;
            g.drawImage(wax.im,29,23,115,115,-stamp/2,-stamp/2-19*(1-press),stamp,stamp);
          }
        }
      }
      g.restore();
    }

    function path(ctx, points, project, elevation = 0) {
      ctx.beginPath();
      points.forEach(([x, y], index) => {
        const [sx, sy] = project(x, y, elevation);
        if (index === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
    }
    function line(ctx, points, project, width, color, elevation) {
      path(ctx, points, project, elevation);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
    function polygon(ctx, points, project, color, elevation) {
      path(ctx, points, project, elevation);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }
    function compose(ctx, pitch, project,{phase, season}, art, figures) {
      const {corners, covers, region, gate, bounds, stands} = pitch;
      const {left, top, right, bottom} = bounds;
      const {parts, clothIm, textures} = art;
      const [cloth, fold, emblem, surface, style] = designs[region];
      const grand = region === 8, masonry = region >= 5, trim = corners[0][0]-left;
      const winter = season === 'winter' && (region === 6 || region === 7);
      const floor = winter ? '#bec6c5' : pitch.floor;
      const busy = phase === 'meeting';
      const dark = masonry ? '#473638' : '#473321';
      const wood = ash, orn = parts.cornice || (masonry ? block : ash);
      const skin = masonry ? (grand ? block : parts.wall_worn || block) : wood;
      const point = ([x, y, z]) => project(x, y, z);
      const face = (v, color) => polygon(ctx, v.map(point),(a, b)=> [a, b], color, 0);
      const beam = (a, b, color, width = 1) => line(ctx, [point(a), point(b)],(x, y)=> [x, y], width, color, 0);
      const seated = (g, u, v, i, side) => {
        const row = figures[+side], im = row[i%row.length];
        if (!im) return;
        const scale = TALLY_ADULT_SCALE/K*.86;
        g.drawImage(im.detail||im, u-(im.originX??im.width/2)*scale, v+2-(im.originY??im.height)*scale, im.width*scale, im.height*scale);
      };
      // Shared crests are drawn on their own wall, field or lid planes.
      function crest(stroke) {
        if (emblem==='wave') {
          for (let k = -1; k<=1; k++) {stroke([-.29, .46+k*.095], [0, .35+k*.095]); stroke([0, .35+k*.095], [.29, .46+k*.095]);}
        } else if (emblem==='sun') {
          for (let i = 0; i<12; i++) {
            const f = i*Math.PI/6;
            stroke([Math.sin(f)*.11, .46+Math.cos(f)*.065], [Math.sin(f)*(i%2 ? .26:.36), .46+Math.cos(f)*(i%2 ? .14:.2)]);
          }
        } else {
          const strokes = {
            reed:[[-3, 2,-1,-2], [-1,-2,-2,-3], [0, 3, 0,-4], [3, 2, 1,-2], [1,-2, 2,-3]],
            wheat:[[0, 3, 0,-3], [-3,-2, 0, 0], [3,-2, 0, 0], [-2, 0, 0, 2], [2, 0, 0, 2]],
            bridge:[[-3, 2,-3,-1], [-3,-1, 3,-1], [3,-1, 3, 2], [-2, 2, 0, 0], [0, 0, 2, 2]],
            flame:[[-3, 0, 0, 3], [0, 3, 3, 0], [3, 0, 0,-4], [0,-4,-1, 0], [-1, 0,-3,-2], [-3,-2,-3, 0]],
            quarry:[[0, 3,-3, 0], [-3, 0, 0,-3], [0,-3, 3, 0], [3, 0, 0, 3], [-3, 0, 3, 0]],
            ridge:[[-3, 2, 0,-3], [0,-3, 3, 2], [-2, 2, 0, 0], [0, 0, 2, 2]]
          };
          for (const [a, b, c, d] of strokes[emblem]) stroke([a*.093, .46+b*.07], [c*.093, .46+d*.07]);
        }
      }

      const cut = (a, b, c, im, shade = 0, rx = 1, ry = 1)=> regionalFace(ctx, im, point(a), point(b), point(c), '#886845', shade, [rx, ry]);
      const box = (x, y, w, d, f, t, im = skin, topim = skin)=> regionalBox(ctx, project, im, x, y, w, d, f, t, dark, topim);
      const lintel = (x, y, z, w, d, h, im = skin)=> box(x-w/2, y-d/2, w, d, z, z+h, im, orn);
      const trimline = (a, b, w = 1.7)=> {beam(a, b, '#3c2418', w); beam([...a.slice(0, 2), a[2]+.041], [...b.slice(0, 2), b[2]+.041], '#e3b978', w*.38)};
      const upright = (x, y, z, h, s = .26)=> {
        const base = (a, t, q, im)=> lintel(x, y, a, q, q, t, im);
        base(z, .15, s*1.64, block);
        base(z+.15, h-.19, s, masonry?skin:parts.post_inner||wood);
        for (let a of [.15, h*.73, h-.17])base(z+a, .083, s*1.16, orn);
        base(z+h-.11, .13, s*1.45, orn);
      };
      const sigil = (x, y, t, w, h, side = false)=> {
        const pt = (u, v)=> side===2?[x+u*w*.707, y-u*w*.707, t-v*h]:side?[x, y+u*w, t-v*h]:[x+u*w, y, t-v*h];
        cut(pt(-.5, 0), pt(.5, 0), pt(-.5, .92), clothIm, .06);
        for (let i = 0; i<5; i++) {
          const u = i/5-.5;
          face([pt(u, .9), pt(u+.2, .9), pt(u+.1, 1)], fold);
        }
        trimline(pt(-.62, 0), pt(.62, 0), 1.55);
        for (const a of [-.43, .43])beam(pt(a, .07), pt(a, .88), '#d3a362', .53);
        const stroke = (a, b)=> beam(pt(...a), pt(...b), '#ffe5a5', .87);
        crest(stroke);
      };
      const awning = (at, x0, x1, y, z, depth, drop)=> {
        const steps = 12;
        for (let i = 0; i<steps; i++) {
          const u = i/steps, v = (i+1)/steps, H = f=> z-drop*f-.19*Math.sin(Math.PI*f);
          cut(at(x0, y+u*depth, H(u)), at(x1, y+u*depth, H(u)), at(x0, y+v*depth, H(v)), clothIm, .06+.16*(1-u), Math.ceil((x1-x0)/3.8), 1);
        }
        const Y = y+depth;
        trimline(at(x0, Y, z-drop), at(x1, Y, z-drop), 1.7);
        const n = Math.ceil((x1-x0)/.46);
        for (let j = 0; j<n; j++) {
          const a = x0+(x1-x0)*j/n, b = x0+(x1-x0)*(j+1)/n, h = z-drop;
          face([at(a, Y, h), at(b, Y, h), at(b, Y, h-.21), at((a+b)/2, Y, h-.29), at(a, Y, h-.21)], j%2?fold:cloth);
          beam(at(a, Y, h-.21), at((a+b)/2, Y, h-.29), '#d8b371', .55); beam(at(b, Y, h-.21), at((a+b)/2, Y, h-.29), '#d8b371', .55)
        }
      };
      const shadeF = (x, y, w, d, o = .37)=> {
        const c = project(x, y, 0), a = project(x+w, y, 0), b = project(x, y+d, 0);
        ctx.save(); ctx.transform(a[0]-c[0], a[1]-c[1], b[0]-c[0], b[1]-c[1], ...c);
        const ink = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        ink.addColorStop(0, 'rgba(28, 14, 5, '+o+')'); ink.addColorStop(.7, 'rgba(33, 15, 9, '+o*.71+')'); ink.addColorStop(1, 'rgba(39, 21, 7, 0)'); ctx.fillStyle = ink; ctx.fillRect(-1,-1, 2, 2); ctx.restore();
      }
      const finial = (x, y, z, h = 1.33)=> {
        const u = project(x, y, z+h);
        beam([x, y, z], [x, y, z+h], '#442815', 1.43);
        ctx.beginPath(); ctx.arc(...u, 1.37, 0, 6.3); ctx.fillStyle = '#d3a054'; ctx.fill();
        const ut = (f, v)=> [x+f, y-.18*Math.sin(f*6), z+h-v+.09*Math.sin(f*5.4)-.15*f];
        for (let j = 0; j<11; j++) {
          let f = j*.091;
          face([ut(f, 0), ut(f+.096, 0), ut(f+.096, .53-f*.42), ut(f, .54-f*.42)],([fold, fold, cloth, cloth])[Math.floor((Math.sin(f*7)+1)*1.99)]);
          beam(ut(f, .025), ut(f+.096, .025), '#f6ce7f', .55);
        }
      };
      const bell = (x, y, z)=> {
        beam([x, y, z], [x, y, z-.12], '#34281b', 1.8);
        for (let k = 0; k<8; k++) {
          const r = [.085, .131, .146, .15, .16, .185, .227, .215][k], a = z-.1-k*.051;
          beam([x-r, y, a], [x+r, y, a], ['#73472d', '#be8046', '#986238', '#9e6637', '#9d6329', '#86532d', '#efc580', '#57321e'][k], 1.31);
          beam([x-r*.53, y, a], [x-r*.20, y, a], '#ffe3a2', .83)
        }
        beam([x, y, z-.51], [x, y, z-.62], '#47301d', 1.67);
      };
      const roof = (at, start, end, d, z, deep, rise, fabric = true)=> {
        const mid = (start+end)/2, front = d+deep;
        for (const x of [start, end]) {

          const pt = (s, y)=> at(x+(mid-x)*s, y, z+s*rise-.11*Math.sin(Math.PI*s));
          for (let k = 0; k<7; k++) {
            const f = k/7, r = (k+1)/7;
            cut(pt(f, d), pt(f, front), pt(r, d), fabric?clothIm:parts.roof_surface||skin,(x>mid ? .22:.03)+k*.009, 1, 1);
          }
          face([pt(0, front), pt(1, front), at(mid, front, z)], grand?'#64503e':'#51321b');
          trimline(pt(0, front), pt(1, front), 2.7);
          trimline(pt(1, front), pt(1, d), 2.1);
          trimline(at(x, front, z), at(mid, front, z), 1.5);
        }
        const p = at(mid, d+deep*.68, z+rise);
        finial(...p, grand?1.53:1.19);
      };


      // The entry walk joins the public parcel edge to the gap in the rail.
      const [ex, ey] = pitch.entrance || [gate[0], bottom];
      const [dx, dy] = pitch.direction || [0, 1];
      const atGate = (u, v, z = 0) => [gate[0]+u*Math.abs(dy)+dx*v, gate[1]+u*dx+dy*v, z];
      const distance = Math.abs(ex-gate[0])+Math.abs(ey-gate[1]);
      if (stands) {
        const apron = masonry ? textures.cobble : wood;
        cut(atGate(-1.08,-distance), atGate(1.08,-distance), atGate(-1.08, .5), apron, .12, 1, Math.ceil(distance/2));
        for (const side of [-1, 1]) cut(atGate(side*1.08,-distance), atGate(side*1.28,-distance), atGate(side*1.08, .5), masonry?block:wood, .17, 1, distance);
        if (grand)for (let j = 0; j<3; j++) {
          cut(atGate(-1.32,-1+j*.43), atGate(1.32,-1+j*.43), atGate(-1.32,-.58+j*.43), block, .15, 3);
        }
      }
      ctx.save();
      ctx.lineJoin = 'round';
      polygon(ctx, corners, project, floor, 0);
      let seed = region*719;
      const random = ()=> ((seed = Math.imul(1664525, seed)+1013904223>>>0)/4294967296);
      ctx.save(); ctx.clip();
      {
        const start = project(left, top, 0), xp = project(left+1, top, 0), yp = project(left, top+1, 0);
        const w = right-left, h = bottom-top, W = w*48, H = h*48;
        ctx.transform((xp[0]-start[0])/48,(xp[1]-start[1])/48,(yp[0]-start[0])/48,(yp[1]-start[1])/48, ...start);
        ctx.imageSmoothingEnabled = true;
        const stroke = (ink, width)=> {ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke()};
        const fill = ink=> {ctx.fillStyle = ink; ctx.fill()};
        const trace = pts=> {ctx.beginPath(); for (let i = 0; i<pts.length; i++)ctx[i?'lineTo':'moveTo'](...pts[i])};
        const band = d=> {trace(corners.map(([x, y])=> [(x-left)*48+(x<left+w*.5?d:-d)*(x===left||x===right||!trim?1:.4142),(y-top)*48+(y<top+h*.5?d:-d)*(y===top||y===bottom||!trim?1:.4142)])); ctx.closePath()};
        const rim = grand?53:36;
        const rimSurface=masonry?'marble':'planks';
        ctx.fillStyle = groundPattern(ctx,textures[rimSurface],rimSurface); ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = grand?'#8a593a3f':'#903f191c'; ctx.fillRect(0, 0, W, H);
        for (let j = 0; j<corners.length; j++) {
          const A = corners[j], B = corners[(j+1)%corners.length], dx = B[0]-A[0], dy = B[1]-A[1], L = Math.hypot(dx, dy);
          ctx.save(); ctx.translate((A[0]-left)*48,(A[1]-top)*48); ctx.rotate(Math.atan2(dy, dx));
          const n = Math.round(L*(masonry ? .95:2.85)), step = L*48/n;
          for (let i = 0; i<n; i++) {
            const x = i*step;
            ctx.fillStyle = i%2?'#27180816':'#f3bc701c'; ctx.fillRect(x, 0, step, rim);
            trace([[x, 0], [x, rim]]); stroke('#261b13a1', 1.3);
            trace([[x+1.3, 0], [x+1.3, rim]]); stroke('#ffdea48c', 1);
            if (!masonry)for (let v of [9, rim-5]) {ctx.fillStyle = '#26180ecc'; ctx.fillRect(x+step/2, v, 2, 1.7)}
          }
          ctx.restore();
        }
        if (grand) {band(39); stroke('#6f362bba', 9); stroke('#ffda929c', 2.5)}
        band(rim); fill(groundPattern(ctx,textures[surface],surface));
        fill(winter?'#b0c7d1a3':grand?'#ce965154':style==='grass'?'#adb05775':style==='brick'?'#9f392765':style==='slate'?'#70809960':'#e7b76b5f'); stroke('#392414ad', 3);
        ctx.save(); ctx.clip();
        const shadow = ctx.createLinearGradient(0, 0, 0, 96); shadow.addColorStop(0, '#2d1715a3'); shadow.addColorStop(1, '#38191200');
        ctx.fillStyle = shadow; ctx.fillRect(0, 0, W, 96);
        const step = (x, y, length, width, a, ink)=> {ctx.beginPath(); ctx.ellipse(x, y, length, width, a, 0, Math.PI*2); fill(ink)};
        for (let k = 0; k<80; k++) {
          const x = random()*W, y = random()*H, ang = random()*Math.PI;
          step(x, y, 6+random()*17, 1+random()*4, ang, k%2?'#77471812':'#fff0c31e');
          step(x+3, y+2, 3+random()*6, .84, ang, '#64371b35');
        }
        ctx.save(); ctx.translate(W/2, H/2);
        const polar = (r, a)=> [r*Math.cos(a), r*Math.sin(a)], pi = Math.PI;
        const ring = r=> {ctx.beginPath(); ctx.arc(0, 0, r, 0, 2*pi)};
        if (grand) {
          ring(92); fill('#8036274f'); stroke('#874326ad', 3);
          ring(87); stroke('#f7ce76bf', 4); ring(79); fill('#ddab6b73'); stroke('#6f321cb0', 2);
          for (let i = 0; i<64; i++) {
            const a = i*pi/32; trace([polar(81, a), polar(91, a)]); stroke('#68342472', 1.2);
            if (i%4)continue;
            const b = i%8?57:74;
            trace([polar(27, a-.15), polar(b, a), polar(27, a+.15)]); ctx.closePath(); fill('#89331db3'); stroke('#fff1b180', 1.4);
            trace([polar(27, a), polar(b, a), polar(27, a+.15)]); fill('#efb254ad');
          }
          ring(26); fill('#85311f96'); stroke('#ffdf91b8', 3); ring(19); fill('#edb858b9'); stroke('#5e241c64', 1.6);
          for (let i = 0; i<4; i++) {ctx.rotate(pi/2); const d = (i%2?W:H)/2-rim; trace([[-39,-d], [0,-d+26], [39,-d]]); fill('#832d1d92'); stroke('#fbe2a279', 2)}
        } else {
          ctx.lineCap = 'round';
          if (emblem === 'wheat') {
            ctx.beginPath();
            ctx.ellipse(0, 0, W*.39, H*.37, 0, 0, 2*pi);
            ctx.setLineDash([12, 3, 9, 2]);
            stroke('#fdf7d9a1', 3.2);
            ctx.setLineDash([]);
          }
          for (let i = 0; i<136; i++) {
            const a = i*pi/68, r = 77+Math.sin(a*3)*1.4+random()*.9;
            if (random()>.12) {trace([polar(r, a), polar(r+.45, a+.048)]); stroke(i%3?'#ffebc897':'#fff5d9c2', 1+random()*2.8)}
            const [u, v] = polar(r+random()*8-4, a); ctx.fillStyle = '#ffeed890'; ctx.fillRect(u, v, 1.6, 1.5);
          }
          crest(([u, v], [r, s])=> {
            trace([[100*u, 100*(v-.46)], [100*r, 100*(s-.46)]]);
            stroke('#ffebc794', 3.2); stroke('#fff2d996', 1.2);
          });
        }
        ctx.restore();
        for (const [x, y] of pitch.starts) {
          const a = (x-left)*48, b = (y-top)*48;
          for (const s of [-1, 1]) {trace([[a+s*22, b-18], [a+s*22, b+18]]); stroke(grand?'#8d3a2474':'#fff1c979', 2.6)}
        }
        for (let k = 0; k<w*h*4; k++) {
          const x = random()*W, y = random()*H;
          ctx.fillStyle = k%2?'#fce0aa5e':'#47280e45'; ctx.fillRect(x, y, 1+random()*4, 1.3);
        }
        ctx.restore();
        const tint = ctx.createLinearGradient(0, 0, W, H);
        for (const [f, ink] of [[0, '#28190d8c'], [.32, '#23110417'], [.72, '#ffe6ac18'], [1, '#240f0846']])tint.addColorStop(f, ink);
        ctx.fillStyle = tint; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();


      // The same bank records bound the seats, terraces and walking mask.
      const bank = ({edge, from, to, rows})=> {
        const side = edge==='west', corner = edge==='corner';
        const span = corner ? (trim+rows)*Math.SQRT2 : to-from;
        // Each diagonal course advances exactly one x+y tile toward the rail.
        const at = corner ? (u,d,h) => [left+trim-u/Math.SQRT2+d/2, top-rows+u/Math.SQRT2+d/2, h]
          : side ? (u,d,h) => [left+d, from+u, h] : (u,d,h) => [from+u, top+d, h];
        const back = grand ? (corner ? 0 : -rows) : -.45-rows, height = grand ? 5.15 : 3.39+(rows-2)*.53;
        const n = grand?Math.round(span/2.4):4, cell = span/n;
        const pole = (u, d, h, s)=> {const [x, y] = at(u, d, 0); upright(x, y, 0, h, s)};
        const shade = side ? .165:.085;
        if (!corner) {
          const front = grand ? .02:.2;
          face([at(0, back, 0), at(span, back, 0), at(span+.4, front, 0), at(.26, front, 0)], '#260f0470');
          for (let u = 0; u<span; u+=1)shadeF(...at(u, front-.36, 0).slice(0, 2), 1.1, .61, .2);
        }
        if (grand) {
          cut(at(0, back, height), at(span, back, height), at(0, back, 0), block, shade, n, 2);
          for (let i = 0; i<n; i++) {
            const l = i*cell, m = l+cell/2;
            const A = (f, r)=> at(m+r*Math.cos(f*Math.PI), back+.025, 3.48+r*Math.sin(f*Math.PI));
            const radius = cell*.37;
            const arch = Array.from({length:17},(_, i)=> A(i/16, radius));
            face([...arch, at(m-radius, back, .1), at(m+radius, back, .1)], '#2d201e');
            const R = point(at(m, back, 3.33)); ctx.save();
            const halo = ctx.createRadialGradient(...R, .03, ...R, 8);
            halo.addColorStop(0, '#f7b94a96'); halo.addColorStop(1, '#ef6a1100');
            ctx.fillStyle = halo; ctx.fillRect(R[0]-8, R[1]-8, 16, 16); ctx.restore();
            beam(at(m, back, 3.17), at(m, back, 3.42), '#ffd185', .98);
            face([at(m-radius, back, .1), at(m-radius, back, 3.48), at(m-radius+.19, back, 3.28), at(m-radius+.19, back, .1)], '#78573c');
            for (let j = 0; j<11; j++) {
              const f = j/11, v = (j+.96)/11;
              face([A(f, radius), A(v, radius), A(v, radius+(j===5 ? .32:.19)), A(f, radius+(j===5 ? .32:.19))], ['#c9aa7d', '#e2c79f', '#b79875'][j%3]);
              beam(A(f, radius), A(f, radius+.2), '#583e29', .43);
              beam(A(f, radius), A(v, radius), '#ffe2b4', .6);
            }
            if (!corner||i===0||i===n-1) {
              for (let h of [2.84, 3.06])trimline(at(m-radius, back+.1, h), at(m+radius, back+.1, h), 1.24);
              for (let j = -2; j<=2; j++)beam(at(m+j*.23, back+.1, 2.65), at(m+j*.23, back+.1, 3.09), '#9a7451', .67);
            }
            if (i%2===0)sigil(...at(m, back+.04, 4.12), .82, 1.67, corner?2:side);
          }
          cut(at(0, back, height+.05), at(span, back, height+.05), at(0, back, height-.34), orn, .13, n, 1);
        } else if (masonry) {
          // Cut-stone terraces have a full retaining wall. At Cinderwick the
          // recessed vent grilles share a sill with the upper spectators.
          const sill = height-1.36;
          cut(at(0,back,height),at(span,back,height),at(0,back,0),skin,shade,n,2);
          for (let j=0; j<n; j++) {
            const a = j*cell+.23, b = (j+1)*cell-.23;
            if (region===5) {
              face([at(a,back,sill),at(b,back,sill),at(b,back,sill+.83),at(a,back,sill+.83)],'#3c201d');
              for (let u=a+.09; u<b; u+=.17) {
                beam(at(u,back,sill),at(u,back,sill+.75),'#ca6737',1.5);
                beam(at(u+.05,back,sill),at(u+.05,back,sill+.78),'#25191c',1.1);
              }
            } else if (region===6) {
              const ridge = at((a+b)/2,back+.32,sill);
              face([at(a,back,0),at(a,back,height),ridge,at(b,back,0)],'#2d205041');
              face([at(b,back,0),at(b,back,height),ridge],'#d5d4e039');
            } else {
              cut(at(a,back,height-.2),at(b,back,height-.2),at(a,back,sill),wood,.24);
              trimline(at(a,back,sill),at(b,back,sill),2.1);
            }
          }
          cut(at(0,back,height),at(span,back,height),at(0,back,height-.27),orn,.09,n);
        } else {
          for (let j = 0; j<n; j++) {
            const a = cell*j, b = a+cell;
            for (const [z, t] of [[.12, 1.9], [1.9, .12]]) {beam(at(a, back, z), at(b, back, t), '#382013', 3.2); beam(at(a, back, z+.04), at(b, back, t+.04), '#b6804d', .89);}
            cut(at(a, back, 1.85), at(b, back, 1.85), at(a, back, 1.59), wood, .14);
          }
        }
        for (let i = 0; i<=n; i++)pole(i*cell, back, height, grand ? .33:.18);
        if (corner) {
          trimline(at(0,back,height),at(span,back,height),3);
        } else if (grand || region===6 || region===3) {
          for (let i=0; i<n; i+=2) {
            const a = i*cell, b = Math.min(span,a+cell*(grand?1.75:1.36));
            awning(at,a,b,back,height,1.45,.41);
          }
        } else if (region===7) {
          // The high gallery has a pitched timber shelter with a deep eave.
          cut(at(0,back,height+.47),at(span,back,height+.47),at(0,-.65,height-.46),
            parts.roof_surface||wood,.1,n,1);
          cut(at(0,-.65,height-.46),at(span,-.65,height-.46),at(0,-.65,height-.74),orn,.13,n);
          if (winter) beam(at(0,-.65,height-.46),at(span,-.65,height-.46),'#fff8e8b9',2.2);
        } else {
          awning(at,.04,span-.04,back,height,1.82,.48);
        }
        if (corner) {
          const m = span*.5, low = m-1.8, high = m+1.8;
          cut(at(low,-.18, 6.69), at(high,-.18, 6.69), at(low,-.18, 4.73), block, .08, 2, 1);
          for (let j = 0; j<2; j++) {
            const x = low+.91+j*1.8;
            const P = (s, r)=> at(x+Math.cos(s)*r,-.13, 5.53+Math.sin(s)*r);
            face([at(x+.66,-.13, 4.79), ...Array.from({length:15},(_, i)=> P(Math.PI*i/14, .66)), at(x-.66,-.13, 4.79)], '#36251f');
            for (let i = 0; i<11; i++) {
              const a = Math.PI*i/11, b = a+Math.PI/11;
              face([P(a, .66), P(b, .66), P(b, .8), P(a, .8)], ['#edce97', '#c8ab7e', '#d7b587'][i%3])
            }
          }
          for (let x of [low, m, high]) {const [u, v] = at(x,-.14, 0); upright(u, v, 4.83, 1.82, .23);}
          cut(at(low,-.03, 4.94), at(high,-.03, 4.94), at(low,-.03, 4.57), orn, .08, 3);
          roof(at, low-.3, high+.3,-1.44, 6.57, 1.68, .88, false);
          sigil(...at(m, .23, 5.06), .88, 1.48, 2);
        }
        if (!grand) {
          const a = span/2-1.39, b = span/2+1.39;
          for (let x of [a, b]) {
            const [u, v] = at(x,-.57, 0); upright(u, v, 0, height+.34, .2);
          }
          roof(at, a-.18, b+.18, back-.13, height+.23, .22-back, .8, false);
          sigil(...at(span/2,-.20, height+.34), 1.09, 1.17, side);
        }
        if (!grand) {
          cut(at(.12, back+.57, 1.75), at(span-.12, back+.57, 1.75), at(.12, back+.57, 0), skin, .53, 4);
          for (const u of [0, span]) {
            cut(at(u, back, 1.49), at(u,-.33, 1.49), at(u, back, 0), skin, .33, 1);
            trimline(at(u, back-.03, 1.53), at(u,-.32, 1.53), 1.4)
          }
        }

        for (let k = rows; k>0; k--) {
          const d = (corner ? rows-k : -k)+.70, z = k*(grand ? .55:.53);
          const shift = corner ? d/Math.SQRT2 : 0;
          const low = shift, hi = span-shift;
          const pad = .58;
          for (const [a, b] of [[low, span/2-pad], [span/2+pad, hi]]) {
            if (a+.2>b)continue;
            const depth = grand ? .99:.79;
            if (corner)cut(at(a, d, z), at(b, d, z), at(a, d, 0), block, .27, 2);
            if (!masonry)cut(at(a, d, z-.13), at(b, d, z-.13), at(a, d, z-.51), skin, .51, Math.ceil((b-a)/2));
            if (masonry&&!corner)for (const x of [a, b])cut(at(x, d, z), at(x, d-1, z), at(x, d, .02), block, .29, 1, Math.max(1, k/2));
            if (!masonry) {
              for (let u = a+.2; u<b; u+=1.25) {
                beam(at(u, d-.13, 0), at(u, d-.13, z), '#392519', 3.6);
                beam(at(u, d-.13, 0), at(Math.min(u+.89, b), d-.13, z), '#542e16', 2.25);
              }
            }
            cut(at(a, d, z), at(b, d, z), at(a, d, masonry?z-.65:z-.165), skin, masonry ? .35+shade:.12, Math.ceil((b-a)/2.8));
            cut(at(a, d-depth, z), at(b, d-depth, z), at(a, d, z), skin, shade, Math.ceil((b-a)/2));
            beam(at(a, d, z), at(b, d, z), '#f8dba67a', .92);
            for (let j = 0, u = a+.37; u<b-.11; u+=.77, j++) {
              if (phase==='quiet'||random()<(grand ? .065:.14)||(!busy&&(k>1||j%3)))continue;
              const [px, py] = point(at(u, d-.12, z)); ctx.save(); ctx.fillStyle = '#1f100c60'; ctx.beginPath(); ctx.ellipse(px, py, 6.3, 1.9, 0, 0, 6.29); ctx.fill(); ctx.restore();
              seated(ctx, px, py, Math.floor(random()*20), corner?u<span/2:side);
            }
          }
          for (let step = 0; step<2; step++) {
            const a = span/2-pad, b = span/2+pad, t = z-step*.275, v = d+step*.5-.16;
            cut(at(a, v, t), at(b, v, t), at(a, v, t-.34), skin, .31);
            cut(at(a, v-.5, t), at(b, v-.5, t), at(a, v, t), skin, .05);
          }
        }
        if (!corner&&grand) {
          cut(at(0,-.075, .52), at(span,-.075, .52), at(0,-.075,-.13), block, .2, span/2);
          cut(at(0,-.32, .52), at(span,-.32, .52), at(0,-.075, .52), block, .16, span/2);
        }
        if (!grand) {
          for (let u of [span*.31, span*.69]) {
            const [x, y] = at(u,-.65, 0);
            upright(x, y, 0, 2.94, .116);
            beam(at(u,-.65, 2.41), at(u+.38,-.65, 2.92), '#754928', 1.5);
            beam(at(u,-.65, 2.41), at(u-.38,-.65, 2.92), '#754928', 1.5)
          }
        }
        if (!corner) {
          for (let u of [0, span]) {
            if (grand) {
              if (u===0)continue;
              const [x, y] = at(u,-1.9, 0);
              shadeF(x, y, 1.4, 1.2);
              box(x-.46, y-.46, .92, .92, 0, 1.28, block, orn); upright(x, y, .92, 2.2, .69);
              sigil(x, y+.4, 2.84, .89, 1.56, false);
              finial(x, y, 3.15);
            } else finial(...at(u, back, height));
          }
          for (let i = 0; i<=n; i++)if (grand?i%2===0:i===0||i===n) {
            const x = i*cell, d = back+(grand?1.4:1.79), top = height-(grand ? .4:.47);
            pole(x, d, top, grand ? .18:.115);
            beam(at(x, d, top-.56), at(x, back, top+.22), '#694124', 1.35);
            if (i===0||i===n)sigil(...at(x, d+.09, top-.22), .84, 1.48, side);
          }
        }
      };
      if (stands) {
        const low = stands.find(bank=> bank.edge==='bleachers');
        if (low) {
          const y = low.from+.12, z = low.to+.24;
          for (let k = low.rows-1; k>=0; k--) {
            const x = left-.35-k*.76, h = .52+k*.46;
            cut([x, y, h], [x, z, h], [x, y, 0], skin, .42, 2);
            cut([x-.59, y, h], [x-.59, z, h], [x, y, h], skin, .15, 2);
            for (const v of [y, z]) {upright(x-.07, v, 0, h+.15, .18); trimline([x-.62, v, h], [x, v, h], 1.5);}
            if (busy) for (let i = 0; i<5; i++)seated(ctx, ...project(x-.18, y+.38+i*.79, h), Math.floor(random()*20), true);
          }
        }
        const diagonal = stands.find(bank=> bank.edge==='corner');
        if (diagonal) bank(diagonal);
        for (const stand of stands) if (stand!==low && stand!==diagonal) bank(stand);
      } else if (pitch.tiers) {
        // Adaptive grounds only have room for the reserved northern strip.
        const aisle = pitch.railView[0];
        for (let k=pitch.tiers; k>0; k--) {
          const y = top-k+.42, z = .52*k;
          for (const [a,b] of [[left+.6,aisle-.55],[aisle+.55,right-.6]]) {
            cut([a,y,z],[b,y,z],[a,y,0],skin,.32,2);
            cut([a,y-.8,z],[b,y-.8,z],[a,y,z],skin,.11,2);
            if (busy) for (let u=a+.42; u<b; u+=.85) {
              seated(ctx,...project(u,y-.18,z),Math.floor(random()*20),false);
            }
          }
        }
      }

      for (const [x, y] of covers) {
        shadeF(x+.16, y+.19, .88, .77, .5);
        const p = (r, a, z)=> [x+r*Math.cos(a), y+r*Math.sin(a), z];
        const tau = Math.PI*2;
        const disk = (r, z)=> Array.from({length:24},(_, j)=> p(r, j*tau/24, z));
        const band = (r, s, lo, hi, shades, top, edge)=> {
          for (let j = 0; j<16; j++) {
            const a = -Math.PI/4+j*Math.PI/16, b = a+Math.PI/16;
            face([p(r, a, lo), p(r, b, lo), p(s, b, hi), p(s, a, hi)], shades[(j<7?0:3)+j%3]);
            if (edge&&j%2===0)beam(p(r, a, lo), p(s, a, hi), '#32150886', .5);
          }
          face(disk(s, hi), top);
        };
        const lime = ['#8d6849', '#745739', '#775132', '#d7ad77', '#c4955f', '#bf9262'];
        const brass = ['#8f5b2a', '#6f4320', '#76512b', '#d6a961', '#f3cf84', '#b98442'];
        const z = masonry?1.19:1.12;
        if (masonry) {
          box(x-.46, y-.46, .92, .92, 0, .16, block, orn);
          band(.43, .39, .16, .28, lime, '#c99c60');
          band(.34, .31, .28, .97, lime, '#e6c389', true);
          band(.345, .36, .88, .97, brass, '#e4b461');
          band(.36, .43, .97, 1.1, lime, '#c09964');
          band(.43, .43, 1.1, z, brass, '#e3bd7c');
          face(disk(.37, z+.009), fold);
          crest(([u, v], [r, s])=> beam([x+u, y+v-.46, z+.016], [x+r, y+s-.46, z+.016], '#fbe4a1', .93));
          if (grand) face(disk(.106, z+.018), '#f2bd5c');
        } else {
          face(disk(.445, 0), '#32160386');
          const oak = ['#402315', '#59351d', '#674324', '#87552d', '#9a633a', '#8d542c', '#b87641', '#c28a4b', '#d49a5a', '#b57a43', '#9b6035', '#633c25'];
          const R = v=> .383+.074*Math.sin(Math.PI*v/z);
          const P = (f, v, d = 0)=> p(R(v)+d, Math.PI*(f/12-.25), v);
          const stave = (k, l, h, ink, d = 0)=> {
            face([P(k, l, d), P(k+1, l, d), P(k+1, h, d), P(k, h, d)], ink);
          };
          for (let j = 0; j<12; j++)for (const [l, h] of [[0, .23], [.23, .55], [.55, .9], [.9, z]]) {
            stave(j, l, h, oak[j]);
            beam(P(j, l), P(j, h), '#2f160cd4', .53);
            if (j>2)beam(P(j+.2, l), P(j+.2, h), '#ffe0a743', .47);
          }
          for (const t of [.105, .82])for (let j = 0; j<12; j++) {
            const c = j<5?'#312926':j>9?'#483931':'#655443';
            stave(j, t-.026, t+.092, '#251308a4', .016);
            stave(j, t, t+.086, c, .017);
            beam(P(j, t+.086, .017), P(j+1, t+.086, .017), j>4?'#fed295bd':'#a87846a4', .57);
            if (j%3===1)beam(P(j+.5, t+.021, .021), P(j+.5, t+.057, .021), '#e7b971', .78);
          }
          band(.4, .4, z-.066, z, brass, '#d09a59');
          face(disk(.352, z+.005), '#342318');
          face(disk(.331, z+.01), fold);
          for (let k = 0; k<8; k++)beam(p(.373, k*tau/8, z), p(.373, k*tau/8, z+.026), '#fff1b0', .55);
          crest(([u, v], [r, s])=> beam([x+.72*u, y+.74*(v-.46), z+.017], [x+.72*r, y+.74*(s-.46), z+.017], '#f1d592', .82));
        }
      }


      function barrier(a, b) {
        const count = Math.ceil(Math.hypot(a[0]-b[0], a[1]-b[1])/1.65);
        const at = (u, z)=> [a[0]+(b[0]-a[0])*u, a[1]+(b[1]-a[1])*u, z];
        const len = Math.hypot(a[0]-b[0], a[1]-b[1]), nx = (a[1]-b[1])/len*.2, ny = (b[0]-a[0])/len*.2;
        const outer = (u, z)=> {const [x, y] = at(u, z); return [x-nx, y-ny, z]};
        if (masonry) {
          if (grand&&Math.abs(a[0]-b[0])>1&&Math.abs(a[1]-b[1])>1&&a[0]+a[1]<left+top+9)return;
          if (a[1]===top&&b[1]===top||a[0]===left&&b[0]===left) {
            const q = (f, z)=> {const [x, y] = at(f, z); return [x+nx*.65, y+ny*.65, z]};
            cut(q(0, .49), q(1, .49), q(0,-.03), block, .36, count);
            cut(outer(0, .55), outer(1, .55), q(0, .49), block, .1, count);
          }
          if (Math.abs(a[0]-b[0])>1&&Math.sign(b[0]-a[0])===Math.sign(b[1]-a[1])) {
            const N = count*3;
            for (let j = 0; j<N; j++) {
              const [x, y] = at((j+.5)/N, 0); box(x-.18, y-.18, .36, .36, 0, .49, block, block)
            }
          }
          cut(at(0, .55), at(1, .55), at(0, .01), block, .2, count, 1);
          cut(outer(0, .55), outer(1, .55), outer(0, .015), block, .29, count, 1);
          cut(at(0, .55), at(1, .55), outer(0, .55), orn, .04, count, 1);
          trimline(outer(0, .55), outer(1, .55), .85);
        } else if (region===2) {
          // The reed weave alternates light and shade on each pass.
          for (let k=0;k<6;k++) {
            const z = .09+k*.078;
            for (let j=0;j<count*3;j++) {
              beam(at(j/(count*3),z),at((j+1)/(count*3),z+.025),
                (j+k)%2?'#745333':'#bfa26c',1.12);
            }
          }
        } else for (const h of [.2, .48]) {
          regionalWall(ctx, project, wood, a, b, h-.08, h+.04, dark, .14, count);
          beam(at(0, h+.04), at(1, h+.04), '#fcdca983', .58);
          if (h===.48 && region===4) for (let j=0;j<count;j++) {
            const s = j/count, t = (j+1)/count;
            trimline(at(s,.16),at(t,.49),1.24);
            trimline(at(s,.49),at(t,.16),1.24);
          }
        }
        for (let n = 0; n<=count; n++) {
          const [u, v] = at(n/count, 0);
          shadeF(u, v, .46, .42, .28);
          if (masonry) {
            const x = u-nx/2, y = v-ny/2;
            box(x-.155, y-.155, .31, .31, 0, .68, block);
            box(x-.208, y-.208, .416, .416, .63, .746, orn);
            if (region===7) {
              for (const z of [.43,.5,.57]) {
                beam([x-.16,y+.16,z],[x+.16,y+.16,z],cloth,1);
                beam([x+.16,y+.16,z],[x+.16,y-.16,z],fold,1);
              }
            }
          } else {upright(u, v, 0, .66, .155); shadeF(u+.13, v+.07, .31, .24, .31);}
        }
      }
      for (let i = 0; i<corners.length; i++) {
        const a = corners[i], b = corners[(i+1)%corners.length];

        const gap = dx ? a[0]===ex && b[0]===ex : a[1]===ey && b[1]===ey;
        if (gap) {
          const sx = Math.sign(b[0]-a[0])*.91, sy = Math.sign(b[1]-a[1])*.91;
          barrier(a, [ex-sx, ey-sy]);
          barrier([ex+sx, ey+sy], b);
        } else barrier(a, b);
      }
      if (stands) {
        // Keep the public board one step to the side of the threshold.
        const entry = (u, v, z)=> atGate(u, v-.96, z);
        for (const s of [-1, 1]) {
          const [x, y] = entry(1.43*s, 0, 0);
          shadeF(x, y, .96, .8, .41);
          upright(x, y, 0, grand?2.52:1.97, grand ? .55:.32);
          sigil(x+(dx ? .2:0), y+(dx?0:grand ? .33:.2), grand?2.26:1.72, .75, 1.29,!!dx);
          if (grand) {
            lintel(x, y, 2.54, .55, .55, .16, block);
            upright(x, y, 2.69, .51, .18);
            finial(x, y, 3.23, .88);
          }
        }
        if (grand) {
          for (let i = 0; i<13; i++) {
            const A = (j, r)=> entry(Math.cos(j*Math.PI/13)*r, .12, 1.7+Math.sin(j*Math.PI/13)*r*.83);
            const h = i===6?1.61:1.46;
            const low = (j, r)=> {const q = A(j, r); q[1]-=.34; return q};
            face([low(i, h), low(i+1, h), A(i+1, h), A(i, h)], i%2?'#dfc9a5':'#cfb184');
            beam(A(i, 1.11), A(i+1, 1.11), '#5a3b28', 1.28);
            beam(A(i, h), low(i, h), '#785640', .6);
            face([A(i, 1.11), A(i+1, 1.11), A(i+1, h), A(i, h)], ['#c29e71', '#e6c893', '#bea17b'][i%3]);
            beam(A(i, 1.1), A(i, h), '#604738', .51); beam(A(i, h), A(i+1, h), '#f9dbad', .98);
          }

          for (const s of [-1, 1]) {
            const [x, y] = entry(s*3.5, .55, 0);
            shadeF(x, y, .78, .63, .34);
            upright(x, y, 0, 2.19, .29);
            sigil(x, y+.18, 2.08, .88, 1.5);
            finial(x, y, 2.18, .94);
          }
        } else {
          const [x, y] = entry(0, 0, 0);
          lintel(x, y, 1.87, dx ? .28:3.64, dx?3.64:.28, .26, skin);
          roof(entry,-1.94, 1.94,-.37, 2.15, .76, .52, false);
          bell(x, y+.04, 1.89);
          for (let s of [-1, 1])trimline(entry(s*1.4, 0, 1.22), entry(s*.84, 0, 1.89), 2.82);
        }
      }
      ctx.restore();
    }
    draw.retainedBytes = () => pixels*4;
    return draw;
  })();
