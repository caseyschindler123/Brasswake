/* Resolves the two painted locomotion fittings and their anatomical attachments. */
const PaintedTwoBody = (() => {
  const outfits = ['tunic', 'robe', 'leather', 'mail', 'plate'];
  const yaw = {S: 0, SE: 45, E: 90, NE: 135, N: 180, NW: -135, W: -90, SW: -45};
  const pitches = {
    walk: [5, -5, -14, -9, 8, 23, 30, 23],
    run: [-42, -81, -91, -68, -29, -16, -20, -27],
  };
  const resolved = new WeakMap();
  const paperFits = new WeakMap();
  const actionFits = new WeakMap();
  const illustratedPages = new Map();
  const illustratedGeometry = new Map();
  const native = ['S','SE','E','NE','N'];
  const opposite = {SW:'SE',W:'E',NW:'NE'};
  const heads = ['m-curly', 'f-ponytail'];
  const HAIRSTYLES = [
    [['shoulder', 'Shoulder-length'], ['gathered', 'Gathered'], ['short', 'Short'], ['shaggy', 'Shaggy']],
    [['ponytail', 'Ponytail'], ['long', 'Long'], ['braid', 'Low braid']],
  ];
  const hairstyles = body => HAIRSTYLES[body] || [];
  const hairstyle = (body, style) => hairstyles(body).find(([id]) => id === style)?.[0] ?? hairstyles(body)[0]?.[0];
  function styleBank(art, appearance) {
    const style = hairstyle(Number(appearance.combo > 5), appearance.hairstyle);
    const base = style === 'shaggy' || style === 'gathered' ? 'short' : style === 'braid' ? 'ponytail' : style;
    return art?.cuts?.[base];
  }
  const fittedState = state => Boolean(pitches[state]) || state === 'idle' || state === 'sit';

  function supports(appearance) {
    return Number.isInteger(appearance?.combo) && appearance.combo >= 1 && appearance.combo <= 10;
  }
  function sourceFiles(art,appearance,states) {
    const family=outfit(appearance), body=Number(appearance.combo>5), actor=body?'woman':'man', files=[];
    const cut=styleBank(art,appearance);
    for(const state of states){
      if(pitches[state]){
        for(const heading of art.heading)for(const [frame] of art.frames[`${actor}/${state}/${heading}`])files.push((cut?.banks[family]?.[frame] || art.banks[family]?.[frame])?.file);
      }else{
        const offset=body?64:0;
        for(let i=0;i<native.length;i++)files.push((cut?.static[family]?.[state]?.[offset+i] || art.static?.[family]?.[state]?.[offset+i])?.file);
      }
    }
    files.push((cut?.dolls[family] || art.dolls?.[family]?.[body])?.file);
    return [...new Set(files.filter(Boolean))];
  }

  function widen(frame, build, root) {
    const width = [1, 1.075, 1.15][build] || 1;
    if (width === 1) return frame;
    const x = value => root + (value - root) * width;
    const point = ([px, py]) => [x(px), py];
    return {
      ...frame,
      head:[frame.head[0], x(frame.head[1]), frame.head[2]],
      feet:frame.feet?.map(([px, ...foot]) => [x(px), ...foot]),
      supports:frame.supports?.map(point),
      sockets:Object.fromEntries(Object.entries(frame.sockets).map(([key, socket]) =>
        [key, {...socket, p:point(socket.p)}])),
      bodyScale:width, bodyRoot:root,
    };
  }

  function phase(delays, progress) {
    const duration = delays.reduce((total, ms) => total + ms, 0);
    let now = progress * duration;
    for (let i = 0; i < delays.length - 1; i++) {
      if (now < delays[i]) return i;
      now -= delays[i];
    }
    return delays.length - 1;
  }

  function outfit(appearance) {
    if (appearance.armorGear === 'armor-knights-plate') return 'knight';
    return outfits[(appearance.combo - 1) % outfits.length];
  }

  function carry(state, heading, index, plated) {
    const direction = yaw[heading] * Math.PI / 180;
    const dx = Math.sin(direction), dz = Math.cos(direction);
    const clearance = plated && state === 'run'
      ? Math.max(0, -dx) * [8, 0, 0, 0, 12, 32, 36, 26][index]
      : 0;
    const pitch = (pitches[state][index] + clearance) * Math.PI / 180;
    const forward = Math.cos(pitch), outward = .26, down = Math.sin(pitch);
    const norm = Math.hypot(1, outward);
    const x = (dx * forward - dz * outward) / norm;
    const y = (.574 * (dz * forward + dx * outward) + .819 * down) / norm;
    return {angle: Math.atan2(x, -y), length: Math.hypot(x, y), width: .72 + .28 * Math.abs(dx)};
  }

  function fittedFeet(soles, mirror, x, y, legacy) {
    const points = mirror ? soles.toReversed() : soles;
    const feet = points.map(([px, py], i) => {
      const [, fromY, floor, height] = legacy.feet[i], reach = y(py);
      return [x(px), reach, reach + (floor - fromY), height];
    });
    const distance = ([px, py], [qx, qy]) => (px-qx)**2+(py-qy)**2;
    const supports = legacy.supports.map(support => {
      const index = distance(support, legacy.feet[0]) <= distance(support, legacy.feet[1]) ? 0 : 1;
      return feet[index].slice(0, 2);
    });
    return {feet, supports};
  }

  function newFrame(art, raw, mirror, family, state, heading, index, legacy, woman) {
    const {scale, cell, ground, origin} = art;
    const x = value => origin[0] + (value - cell / 2) * scale * (mirror ? -1 : 1);
    const y = value => origin[1] + (value - ground) * scale;
    const height = (woman ? 126 : 133) * scale;
    const head = [y(raw.crown[1]), x(raw.crown[0]), height * (woman ? .116 : .121)];
    const torso = {p: [head[1], head[0] + 16], axis: [0, -1, 0], depth: 0};
    const hands = raw.palms.map(([px, py, visible]) => {
      const p = [x(px), y(py)];
      return {
        p,
        visible,
        axis: [0, 1, 0],
        depth: -(p[1] - torso.p[1]) / 48 * .6427876097 / .7660444431 + (visible ? .3 : -.3),
      };
    });
    const [right, left] = mirror ? hands.toReversed() : hands;
    if (heading === 'W' || heading === 'NW' || heading === 'SW' && [0, 4, 5, 6, 7].includes(index) ||
        heading === 'N' && index <= 4) right.depth -= 1;
    const footing = raw.soles ? fittedFeet(raw.soles, mirror, x, y, legacy) : null;
    const sockets = {
      ...legacy.sockets, torso,
      collar: {...legacy.sockets.collar, p: [head[1], head[0] + 11]},
      waist: {...legacy.sockets.waist, p: [head[1], head[0] + 25]},
      rightPalm: right, leftPalm: left,
      rightForearm: {...right, p: [right.p[0], right.p[1] - 4]},
      leftForearm: {...left, p: [left.p[0], left.p[1] - 4]},
    };
    if (footing) {
      sockets.leftFoot = {...sockets.leftFoot, p: footing.feet[0].slice(0, 2)};
      sockets.rightFoot = {...sockets.rightFoot, p: footing.feet[1].slice(0, 2)};
    }
    const offset = mirror ? [origin[0] * 2 - raw.offset[0] - raw.r[2], raw.offset[1]] : raw.offset;
    return {
      ...legacy, ...footing, file: raw.file, r: raw.r, m: raw.m, offset, head, origin, sockets, mirror, angle:0,
      fittedBody:true, gaitState:state, carry: pitches[state] ? carry(state, heading, index, ['plate', 'knight'].includes(family)) : null,
    };
  }

  function indexFor(art, state, progress) {
    return pitches[state]&&art ? phase(art.delays[state],progress) : 0;
  }

  function motion(art, appearance, state, direction, index, legacy) {
    if (!art) return null;
    const family = outfit(appearance), heading = art.heading[direction];
    const actor = appearance.combo > 5 ? 'woman' : 'man', cut = styleBank(art, appearance);
    let source, mirror, raw;
    if (pitches[state]) {
      [source, mirror] = art.frames[actor + '/' + state + '/' + heading][index];
      raw = cut?.banks[family]?.[source] || art.banks[family]?.[source];
    } else {
      mirror = !!opposite[heading];
      source = (actor === 'woman' ? 64 : 0) + native.indexOf(opposite[heading] || heading);
      raw = cut?.static[family]?.[state]?.[source] || art.static?.[family]?.[state]?.[source];
    }
    if (!raw) return null;
    let cache = resolved.get(legacy);
    if (!cache) { cache = new Map(); resolved.set(legacy, cache); }
    const key = [raw.file, family, state, source, heading, index].join('/');
    if (!cache.has(key)) {
      const frame = newFrame(art, raw, mirror, family, state, heading, index, legacy, actor === 'woman');
      if (pitches[state]) frame.shoulders=art.shoulders?.[family]?.[source];
      cache.set(key, {...frame, integratedHair:true});
    }
    return cache.get(key);
  }

  function illustratedAction(art, appearance, action, direction, index) {
    const body = appearance.combo > 5 ? 'woman' : 'man';
    const key = [body, outfit(appearance), direction].join('/');
    const packed = art?.pages?.[key];
    if (!packed) return null;
    if (!illustratedPages.has(key)) {
      if(illustratedPages.size>=48)illustratedPages.delete(illustratedPages.keys().next().value);
      illustratedPages.set(key,JSON.parse(packed));
    }
    const page = illustratedPages.get(key);
    const slot=page.actions[action]?.[index], pose=page.poses[slot];
    if(!Array.isArray(pose))return pose;
    const [id,file,y,width,height]=pose;
    if(!illustratedGeometry.has(id)){
      if(illustratedGeometry.size>=512)illustratedGeometry.delete(illustratedGeometry.keys().next().value);
      const [offset,head,supports,packedSockets,weaponView,drawnString,mirror,archeryGrip,headSeat]
        =JSON.parse(art.geometry[id]);
      const sockets={};
      packedSockets.forEach((socket,i)=>{
        if(!socket)return;
        const [x,y,depth,dx,dy]=socket;
        sockets[art.sockets[i]]=dx===undefined?{p:[x,y],depth}:{p:[x,y],depth,axis:[dx,dy]};
      });
      illustratedGeometry.set(id,{offset,head,supports,sockets,weaponView:weaponView??undefined,
        drawnString:drawnString??undefined,mirror:!!mirror,archeryGrip,headSeat,origin:[128,128],
        gaitState:'action',integratedHair:true,fittedBody:true,illustratedAction:true});
    }
    return page.poses[slot]={...illustratedGeometry.get(id),file:art.files[file],
      r:[0,y,width,height],m:[width,y,width,height]};
  }

  function actionSource(art,appearance,state,direction,index){
    return styleBank(art,appearance)?.actions?.[state]?.[direction*12+index];
  }

  function actionPose(raw,legacy){
    let poses=actionFits.get(raw);
    if(!poses){poses=new WeakMap();actionFits.set(raw,poses);}
    if(!poses.has(legacy))poses.set(legacy,{...legacy,...raw,integratedHair:true,fittedBody:true});
    return poses.get(legacy);
  }

  function doll(art, appearance, legacy) {
    const family=outfit(appearance);
    const raw = styleBank(art,appearance)?.dolls[family] || art?.dolls?.[family]?.[appearance.combo > 5 ? 1 : 0];
    if (!raw || !legacy) return null;
    if (paperFits.has(raw)) return paperFits.get(raw);
    const [x, top] = raw.crown;
    const old = legacy.sockets;
    const [right, left] = raw.palms.map(([pX, pY]) => [pX, pY]);
    const head = [top, x, raw.height * (appearance.combo > 5 ? .097 : .099)];
    const sockets = {
      ...old,
      head: {...old.head, p: [x, top]},
      collar: {...old.collar, p: [x, top + raw.height * .17]},
      torso: {...old.torso, p: [x, top + raw.height * .25]},
      waist: {...old.waist, p: [x, top + raw.height * .39]},
      rightPalm: {...old.rightPalm, p: right},
      leftPalm: {...old.leftPalm, p: left},
      leftForearm: {...old.leftForearm, p: [left[0], left[1] - raw.height * .11]},
    };
    const fitted = {...legacy, ...raw, fittedBody:true, integratedHair:true, head, sockets};
    paperFits.set(raw, fitted);
    return fitted;
  }

  return {motion,illustratedAction,actionSource,actionPose,indexFor,doll,outfit,supports,sourceFiles,widen,fittedState,hairstyles,hairstyle,headStyle:body=>heads[body]};
})();
if (typeof module !== 'undefined') module.exports = PaintedTwoBody;
