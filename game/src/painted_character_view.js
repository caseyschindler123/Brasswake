/* Semantic finish masks retain painted detail when dye/material colors change. */
const PaintedCharacterView = (() => {
  const skin=[[1.03,1.05,1.08],[1,1,1],[.84,.81,.77],[.65,.58,.51],[.49,.41,.35]];
  const skinTones = Object.freeze([
    Object.freeze(['standard', 'Standard']),
    Object.freeze(['dark', 'Dark']),
    Object.freeze(['light', 'Light']),
  ]);
  // Numeric 1 was the default and left the source painting unchanged.
  const legacySkinTones = ['light', 'standard', 'standard', 'dark', 'dark'];
  const validSkinTone = tone => skinTones.some(([id]) => id === tone);
  function skinTone(tone, legacy) {
    if (validSkinTone(tone)) return tone;
    return Number.isInteger(legacy) ? legacySkinTones[legacy] || 'standard' : 'standard';
  }
  const shadeStops = [0, 70, 110, 155, 205, 245, 255];
  const skinRamps = {
    dark: [[25, 13, 11], [79, 42, 31], [119, 68, 49], [156, 98, 72], [194, 133, 104], [231, 174, 146], [245, 194, 166]],
    light: [[43, 23, 20], [113, 73, 61], [161, 111, 92], [211, 157, 133], [242, 199, 174], [253, 230, 214], [255, 238, 225]],
  };
  const luminance = (red, green, blue) => red * .2126 + green * .7152 + blue * .0722;
  const clamp = value => Math.max(0, Math.min(1, value));
  function shadeTable(positions, colors) {
    return Array.from({length:256}, (_, shade) => {
      if (shade >= positions.at(-1)) return colors.at(-1);
      const end = Math.max(1, positions.findIndex(stop => stop >= shade));
      const start = end - 1;
      const amount = (shade - positions[start]) / (positions[end] - positions[start]);
      return colors[start].map((channel, index) => channel + (colors[end][index] - channel) * amount);
    });
  }
  const skinTables = Object.fromEntries(Object.entries(skinRamps).map(([tone, colors]) =>
    [tone, shadeTable(shadeStops, colors)]));
  // The dark female identity has a deeper neutral-brown midtone than the
  // male painting. Match the arms to her cheek without recoloring the face.
  const darkWoman = shadeTable(shadeStops, [
    [24,13,9],[72,40,25],[108,65,40],[145,94,59],[187,129,91],[227,172,136],[243,192,159],
  ]);
  const hairStops = [0, 36, 64, 98, 147, 210];
  const hairRamps = {
    '#1a1412|#5c4a3e': [[17, 15, 15], [27, 24, 23], [42, 37, 34], [65, 57, 50], [104, 94, 82], [154, 144, 128]],
    '#3c1608|#c4602c': [[21, 11, 8], [54, 24, 14], [91, 38, 21], [133, 60, 34], [176, 92, 61], [224, 154, 110]],
    '#5c4418|#ecd08a': [[56, 44, 34], [86, 68, 50], [128, 104, 76], [180, 155, 112], [218, 196, 153], [239, 222, 187]],
    '#3e3e3e|#cfcfcf': [[33, 31, 29], [65, 62, 58], [108, 105, 100], [154, 151, 144], [199, 197, 191], [234, 233, 227]],
    '#8c8c8c|#ffffff': [[47, 46, 44], [95, 91, 86], [149, 146, 139], [191, 190, 182], [229, 226, 217], [250, 249, 243]],
    '#4a2c14|#bc8c56': [[26, 18, 13], [62, 43, 29], [100, 73, 50], [145, 106, 73], [187, 145, 111], [226, 190, 153]],
  };
  const hairTables = Object.fromEntries(Object.entries(hairRamps).map(([key, colors]) =>
    [key, shadeTable(hairStops, colors)]));
  function tintSkin(pixels, offset, table) {
    const red = pixels[offset], green = pixels[offset + 1], blue = pixels[offset + 2];
    // Preserve neutral eye highlights, cool edges and the dark hairline.
    const strength = Math.min(clamp((red - green - 8) / 13), clamp((green - blue - 3) / 13));
    if (!strength) return;
    const mapped = table[Math.round(luminance(red, green, blue))];
    for (let channel = 0; channel < 3; channel++) {
      const source = pixels[offset + channel];
      pixels[offset + channel] = source + (mapped[channel] - source) * strength;
    }
  }
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),valid=hex=>typeof hex==='string'&&/^#[0-9a-f]{6}$/i.test(hex);
  const mix=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t),hex=a=>'#'+a.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');
  const ramps=new Map();
  function ramp(palette){
    if(!palette||![palette.shadow,palette.mid,palette.light].every(valid))return null;
    const key=[palette.shadow,palette.mid,palette.light].join('|');if(ramps.has(key))return ramps.get(key);
    const stops=[0,48,128,205,255],colors=[[0,0,0],rgb(palette.shadow),rgb(palette.mid),rgb(palette.light),[255,255,255]],result=[];
    for(let l=0;l<256;l++){let i=0;while(i<3&&l>stops[i+1])i++;result.push(mix(colors[i],colors[i+1],(l-stops[i])/(stops[i+1]-stops[i])));}
    if(ramps.size>=32)ramps.delete(ramps.keys().next().value);ramps.set(key,result);return result;
  }
  function dye(color){if(!valid(color))return null;const c=rgb(color);return{shadow:hex(c.map(n=>n*.38)),mid:color,light:hex(mix(c,[255,255,255],.48))};}
  const actionRamps=new WeakMap();
  function enemyHands(frame, state) {
    if (state==='walk' || state==='run') return frame.sockets;
    const {leftPalm,rightPalm,leftForearm,rightForearm,...other} = frame.sockets;
    // Idle and action banks predate the anatomical convention in the
    // authored gait. Their hand and forearm attachments use opposite labels.
    return {...other,leftPalm:rightPalm,rightPalm:leftPalm,
      leftForearm:rightForearm || rightPalm,rightForearm:leftForearm || leftPalm};
  }
  function paintAction(pixels,masks,finish,keepTexture=false){
    let colors=actionRamps.get(finish);
    if(!colors){
      colors=finish.map(stops=>stops&&ramp({shadow:hex(stops[0]),mid:hex(stops[1]),light:hex(stops[2])}));
      actionRamps.set(finish,colors);
    }
    for(let i=0;i<pixels.length;i+=4){
      if(!pixels[i+3])continue;
      const id=Math.round(masks[i]/24);
      const shade=Math.round(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722);
      const color=(colors[id]||colors[7])[shade];
      // Enemy outfits use the full painted separation between cloth folds or
      // plate planes, including on the frames where body and costume are fit.
      const detail=keepTexture && id!==4 ? (shade-128)*(id===3?.35:.24) : 0;
      pixels[i]=color[0]+detail;pixels[i+1]=color[1]+detail;pixels[i+2]=color[2]+detail;
    }
  }
  function paintedHair(colors) {
    if (!Array.isArray(colors) || colors.length!==2 || !colors.every(valid) || colors[0]==='#2e1c10'&&colors[1]==='#8f5e34') return null;
    const table = hairTables[colors.join('|').toLowerCase()];
    return table ? {table} : {colors: colors.map(rgb)};
  }
  function tintHair(pixels,i,{table,colors}) {
    if (table) {
      const shade = Math.round(pixels[i] * .299 + pixels[i + 1] * .587 + pixels[i + 2] * .114);
      const mapped = table[shade];
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = mapped[channel];
      return;
    }
    const shade=Math.max(0,Math.min(1,(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722-22)/126));
    for(let c=0;c<3;c++) pixels[i+c]=pixels[i+c]*.18+(colors[0][c]+(colors[1][c]-colors[0][c])*shade)*.82;
  }
  function tintStrands(pixels, colors) {
    const dye = paintedHair(colors);
    if (!dye) return;
    for (let index = 0; index < pixels.length; index += 4) {
      if (pixels[index+3]) tintHair(pixels,index,dye);
    }
  }
  function replaceHair(pixels, strands, masks, appearance, face, foreground) {
    const tint = paintedHair(appearance.hc);
    const protectedFace = facePixels(face);
    const braid = appearance.hairstyle === 'braid';
    const rear = [3,4,5].includes(face.direction);
    const rearward = face.direction >= 5 ? -1 : 1;
    const [cos, sin] = [Math.cos(face.angle || 0), Math.sin(face.angle || 0)];
    for (let i = 0; i < pixels.length; i += 4) {
      const coverage = strands[i + 3] / 255;
      if (!coverage || protectedFace?.(i/4)) continue;
      const material = Math.round(masks[i]/24);
      const part = component(masks,i);
      const oldHair = material === 10 && part === 7;
      const row = Math.floor(i / 4 / face.rowWidth) + .5 - face.y;
      const across = i / 4 % face.rowWidth + .5 - face.x;
      const x = (across * cos + row * sin) / face.width;
      const y = (row * cos - across * sin) / face.width;
      const nape = y > .84 && (rear ? Math.abs(x) < .72 : x * rearward > .16);
      const bareEdge = pixels[i + 3] < 240 && (y < .99 || braid && nape);
      const braidOverCollar = braid && rear && nape && material >= 1 && material <= 3 && ![8,9,10].includes(part);
      if (!oldHair && !bareEdge && !braidOverCollar) continue;
      if (tint) tintHair(strands, i, tint);
      if (foreground && nape) {
        foreground.set(strands.subarray(i, i + 4), i);
        continue;
      }
      const alpha = coverage + pixels[i + 3] / 255 * (1 - coverage);
      for (let c = 0; c < 3; c++) pixels[i+c] += (strands[i+c] - pixels[i+c]) * coverage / alpha;
      pixels[i + 3] = Math.round(alpha * 255);
    }
  }
  function compressHair(pixels, masks, face, fit) {
    if (!face || !fit) return;
    const cos = Math.cos(face.angle || 0), sin = Math.sin(face.angle || 0);
    const protectedFace = facePixels(face);
    for (let i = 0; i < pixels.length; i += 4) {
      if (!pixels[i + 3] || protectedFace?.(i/4)) continue;
      const material = Math.round(masks[i] / 24);
      if (masks[i + 3] >= 64 && (material !== 10 || component(masks,i) !== 7)) continue;
      const across = i / 4 % face.rowWidth + .5 - face.x;
      const row = Math.floor(i / 4 / face.rowWidth) + .5 - face.y;
      const x = (across * cos + row * sin) / face.width;
      const y = (row * cos - across * sin) / face.width;
      const width = fit.width + clamp(y / fit.depth) * .13;
      const pressure = clamp((Math.abs(x) - width) / .09) * clamp((fit.depth - y) / .29);
      pixels[i + 3] *= 1 - pressure;
    }
  }
  function facePixels(region){
    if(!region||region.direction===4)return null;
    const {x,y,width,direction,rowWidth,angle}=region;
    const side=direction===2||direction===6,rear=direction===3||direction===5;
    const shift=[0,-.18,-.31,-.52,0,.52,.31,.18][direction]*width;
    const rx=width*(rear?.29:side?.43:.52),ry=width*(rear?.47:.64),radians=angle||0;
    const c=Math.cos(radians),s=Math.sin(radians);
    return p=>{
      const px=p%rowWidth+.5-x,py=Math.floor(p/rowWidth)+.5-y;
      const dx=(px*c+py*s-shift)/rx,dy=(-px*s+py*c-width*.94)/ry;
      return dx*dx+dy*dy<1;
    };
  }
  function skinPixels(region, outfit) {
    if (!region?.palms) return null;
    const {x,y,width,rowWidth,direction,palms,collar,torso} = region;
    const profile = direction === 2 || direction === 6;
    const frontal = direction === 0 || direction === 4;
    const clothSleeves = outfit === 0 || outfit === 2;
    const shoulder = (torso?.[1] ?? y + width * 1.7);
    const wrist = Math.max(...palms.map(([, py]) => py));
    return index => {
      const px = index % rowWidth + .5, py = Math.floor(index / rowWidth) + .5;
      const offset = Math.abs(px - x), down = py - y;
      const neck = down > width * .25 && py < (collar?.[1] ?? y + width * 1.45) + width * .27;
      if (neck && offset < width * (profile ? .54 : .57)) return true;
      if (outfit > 2) return false;
      for (const [ax, ay] of palms) {
        const dx = px - ax, dy = py - ay;
        if (dx * dx + dy * dy < width * width * .23) return true;
        if (!clothSleeves || dy < -width * 1.85 || dy > 0) continue;
        const handOutside = Math.abs(ax - x) > width * (frontal ? 1.26 : 1);
        if (handOutside && Math.abs(dx) < width * .43 && offset > width * (frontal ? 1.16 : .83)) return true;
      }
      // The upper arm in a short-sleeved frontal pose sits outside the tunic.
      const outer = py < shoulder + width * .82 ? .98 : .88;
      return frontal && clothSleeves && py > shoulder + width * .22 && py < wrist + width * .17 &&
        offset > width * outer;
    };
  }
  // The neutral tunic and robe masks sometimes classify warm fabric flecks as skin.
  // Only bridge holes bracketed by cloth on the torso below the neckline.
  function wovenTorso(mask,region,outfit){
    if(!region?.torso || outfit>1)return null;
    const {rowWidth,width,torso,collar}=region;
    const reach=Math.max(1,Math.min(7,Math.ceil(width*.17)));
    const isCloth=p=>mask[p*4+3]>=64 && Math.round(mask[p*4]/24)===1;
    return p=>{
      const x=p%rowWidth,y=Math.floor(p/rowWidth);
      if(y<collar[1] || y>torso[1]+width*2.8 || Math.abs(x-torso[0])>width*1.38)return false;
      let left=false,right=false,above=false,below=false;
      for(let n=1;n<=reach;n++){
        left ||= x>=n && isCloth(p-n);right ||= x+n<rowWidth && isCloth(p+n);
        above ||= isCloth(p-n*rowWidth);below ||= isCloth(p+n*rowWidth);
        if(left && right || above && below)return true;
      }
      return false;
    };
  }
  function decodeMaterials(packed, length) {
    if (!packed) return null;
    const runs = atob(packed), result = new Uint8Array(length);
    let offset = 0;
    for (let i = 0; i < runs.length; i++) {
      const run = runs.charCodeAt(i), end = offset + (run & 63) + 1;
      result.fill(run >> 6, offset, end);
      offset = end;
    }
    if (offset !== length) throw Error('Material matte does not match the painted frame');
    return result;
  }
  function actionMaterialOwners(mask) {
    const owners = new Uint8Array(mask.length/4);
    for (let pixel=0;pixel<owners.length;pixel++) {
      const offset=pixel*4;
      if (mask[offset+3]<64) continue;
      const material=Math.round(mask[offset]/24);
      if (material===1) owners[pixel]=1;
      if (material===4) owners[pixel]=2;
    }
    return owners;
  }
  function tintPixels(pixels,masks,a,dyeHair=true,face=null,materials=null){
    if(pixels.length!==masks.length)throw Error('Painted color/mask dimensions differ');
    const hair=dyeHair?paintedHair(a.hc):null,faceArea=facePixels(face);
    const outfit=(a.combo-1)%5,mat=a.armorMaterial,cloth=ramp(a.cloth?dye(a.cloth):mat?.family==='cloth'?mat.palette:null),leather=ramp(mat?.family==='leather'?mat.palette:null),metal=ramp(mat?.family==='metal'?mat.palette:a.metal?dye(a.metal):null),gloves=ramp(a.handMaterial?.palette),boots=ramp(a.footMaterial?.palette);
    const tone = validSkinTone(a.skinTone) ? a.skinTone : null;
    const table = tone === 'dark' && a.combo > 5 ? darkWoman : skinTables[tone];
    const legacy = skin[a.skin] || skin[1];
    const clothHoles = !materials && cloth && wovenTorso(masks,face,outfit);
    const skinArea = table || clothHoles ? skinPixels(face, outfit) : null;
    for(let i=0;i<pixels.length;i+=4){if(!pixels[i+3])continue;
      const owner=materials?.[i/4];
      if(owner===1 || owner===2) {
        const paint=owner===1?cloth:table;
        if(paint) {
          const color=paint[Math.round(luminance(pixels[i],pixels[i+1],pixels[i+2]))];
          for(let c=0;c<3;c++)pixels[i+c]=color[c];
        } else if(owner===2 && !tone) {
          for(let c=0;c<3;c++)pixels[i+c]*=legacy[c];
        }
        continue;
      }
      if(masks[i+3]<64)continue;
      const inFace=!owner&&faceArea?.(i/4),part=component(masks,i);
      let id=inFace?4:Math.round(masks[i]/24);
      if(owner===3 && (id===1||id===4||id===8&&!gloves))continue;
      if(id===4 && !inFace && clothHoles && !skinArea?.(i/4) && clothHoles(i/4))id=1;
      if(id===10&&part===7&&hair){tintHair(pixels,i,hair);continue;}if(part===11&&pixels[i]-pixels[i+2]>28&&pixels[i]>pixels[i+1])continue;if(id===4||id===8&&!gloves&&outfit<3){
      if (table && (inFace || skinArea?.(i/4) || !skinArea && !face)) tintSkin(pixels, i, table);
      else if (!tone) for(let c=0;c<3;c++)pixels[i+c]*=legacy[c];
      continue;
    }const colors=id===1?cloth:id===2?leather:id===3?metal:id===8?gloves||(outfit===4?metal:null):id===9||id===6&&part===9?boots||(outfit===4?metal:null):null;if(!colors)continue;
      const light=Math.max(0,Math.min(255,Math.round(pixels[i]*.2126+pixels[i+1]*.7152+pixels[i+2]*.0722))),mapped=colors[light];for(let c=0;c<3;c++)pixels[i+c]=pixels[i+c]*.08+mapped[c]*.92;
    }return pixels;
  }
  /* Camera yaw labels differ from clockwise screen-facing indices. */
  function sourceDirection(direction,art){return art?.sourceDirections?.indexOf(direction)??direction;}
  function state(a,row){let value=row===23?'sit':row===22?'block':row===20?'hit':row===19?'fall':row<0?'idle':row<5?'walk':row<10?'run':row<13?'swing':row<16?'thrust':'cast';
    if(['swing','thrust','cast'].includes(value)){if(a.wpn===27||a.wkind==='crossbow')value='crossbow';else if(a.wkind==='bow')value='bow';else if(a.wkind==='book')value='book';else if(value!=='cast'&&['long','staff'].includes(a.wkind))value+='two';}return value;
  }
  function slotSources(a,art=typeof ArtData!=='undefined'?ArtData.painted:null){
    const build=Number.isInteger(a.build)&&a.build>=0&&a.build<3?a.build:0,sex=Math.floor((a.combo-1)/5),profile=sex*3+build;
    if(art?.slots){const gear=a.gear||{},catalog=art.slots[profile]||{};return[['hands',8,'handMaterial'],['feet',9,'footMaterial'],['cloak',10,'cloakMaterial']].flatMap(([slot,id,key])=>{const bank=catalog[slot]?.[gear[slot]];return bank?[{id,slot,bank,material:a[key],outfit:(a.combo-1)%5}]:[];});}
    const base=sex*15+build*5,outfit=(a.combo-1)%5;return[['handMaterial',8],['footMaterial',9]].filter(([key])=>a[key]).map(([key,id])=>({id,index:base+(a[key].family==='metal'?4:2)+1,outfit:a[key].family==='metal'?4:2})).filter(s=>s.outfit!==outfit);
  }
  const component=(mask,i)=>Math.round((mask[i+2]||mask[i])/24);
  function fitCarry(bounds,grip,hand,angle,scale,preferredFlip){
    const c=Math.cos(angle),s=Math.sin(angle),candidates=[preferredFlip,!preferredFlip].map(flip=>{
      let fit=scale;for(const x of [bounds[0],bounds[2]])for(const y of [bounds[1],bounds[3]]){const dx=((x-grip[0])*c-(y-grip[1])*s)*(flip?-1:1),dy=(x-grip[0])*s+(y-grip[1])*c;fit=Math.min(fit,dx>0?(293-hand[0])/dx:dx<0?(hand[0]-7)/-dx:Infinity,dy>0?(443-hand[1])/dy:dy<0?(hand[1]-7)/-dy:Infinity);}return{flip,scale:Math.max(0,fit)};
    });return candidates[0].scale>=scale?candidates[0]:candidates.sort((a,b)=>b.scale-a.scale)[0];
  }
  return{decodeMaterials,actionMaterialOwners,tintPixels,tintStrands,replaceHair,compressHair,paintAction,enemyHands,state,sourceDirection,slotSources,component,fitCarry,dyePalette:dye,skinTone,skinTones};
})();
if(typeof module!=='undefined')module.exports=PaintedCharacterView;
