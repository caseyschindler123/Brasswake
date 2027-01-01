/* W33 casting and W26 whole heads. Coordinates are local to the isolated painted figure. */
const CharacterIdentity = (() => {
  const roster = typeof CharacterRoster !== 'undefined' ? CharacterRoster : require('./character_roster');
  const palettes = typeof PaintedCharacterView !== 'undefined' ? PaintedCharacterView : require('./painted_character_view');
  const gearApi = typeof PaintedGear !== 'undefined' ? PaintedGear : require('./painted_gear');
  const hairColors = [['#1a1412','#5c4a3e'],['#2e1c10','#8f5e34'],['#3c1608','#c4602c'],
    ['#5c4418','#ecd08a'],['#3e3e3e','#cfcfcf'],['#8c8c8c','#ffffff'],['#4a2c14','#bc8c56']];
  const outfits = ['tunic','robe','leather','chain','plate'];
  const cap = {'head-0':'leather','head-1':'head-1','head-2':'steel','head-3':'head-3',
    'head-4':'head-4','head-5':'head-5','wool-cap':'wool','dojo-8':'dojo-8'};
  const cloaks = {'cloak-royal':'royal','cloak-silk':'silk','cloak-travelling':'travelling','cloak-wool':'wool',
    'death-robe':'mark','relic-u_b4':'kraken','relic-u_r4':'road','relic-u_r8':'scribe','relic-u_w7':'storm'};
  const cutAliases = {ponytail:'gathered',gathered:'gathered',bald:'bald',short:'short',shaggy:'shaggy',braid:'braid'};
  const suitName = id => id?.replace(/^gear\//,'').replace(/^(?:armor|ensemble)-/,'')
    .replace('knights-plate','knight').replace('raised-hood','hood');
  const asGear = id => !id ? null : id.startsWith('gear/') ? id : 'gear/'+id;
  function item(it) {
    if (!it) return null;
    const name = it.equipment?.baseName || it.name || '';
    if (it.slot === 'armor') {
      const variants = [['knight','armor-knight'],['studded','ensemble-studded'],['sunburst','ensemble-sunburst'],
        ['gothic','ensemble-gothic'],['milanese','ensemble-milanese'],['leather','armor-leather'],
        ['chain','armor-chain'],['robe','armor-robe'],['plate','armor-plate'],['tunic','armor-tunic']];
      const match = variants.find(([label])=>name.toLowerCase().includes(label));
      if (match) return asGear(match[1]);
    }
    if (/wool cap/i.test(name)) return 'gear/wool-cap';
    if (it.fieldTool && /hoe/i.test(name)) return 'gear/farm-hoe';
    if (/shepherd[’']s crook/i.test(name)) return 'gear/taming-crook';
    return asGear(gearApi.itemId(it));
  }

  const people = new Map();
  const duplicates = new Set();
  for (const [id,row] of Object.entries(roster)) {
    if (id.startsWith('person/') && !row[16]) people.set(row[0],id);
    if (/^extra\/.+\/\d+$/.test(id)) duplicates.add(id.slice(0,id.lastIndexOf('/')));
  }
  // Residents sharing a placement label have no permanent suffix in the
  // world. Keep their individual spawn palettes and only inherit wardrobe
  // slots on which every matching W33 role record agrees.
  const uniforms=new Map();
  for (const base of duplicates) {
    const matches=Object.entries(roster).filter(([key])=>key===base || key.startsWith(base+'/')).map(([,v])=>v);
    if (!roster[base]) continue;
    const common=matches[0].map((value,i)=>matches.every(r=>r[i]===value)?value:undefined);
    uniforms.set(base,common);
  }
  const slug = text => String(text||'').toLowerCase().replace(/[^a-z0-9]+/g,'-');
  function sharedRole(e) {
    if (!e) return null;
    if (e.kind==='capitalpoker') return 'casino-host';
    const id=['extra',e.r,e.kind,e.venueId || e.route || e.zone || 'world',e.side,slug(e.name)].filter(Boolean).join('/');
    return uniforms.has(id) ? id : null;
  }
  function cast(e) {
    if (!e) return null;
    // Life IDs and authored roles survive travel. A roster's numeric duplicate
    // suffix is meaningful only if the scene supplied that permanent identity.
    const life = e.adventurer;
    if (life) {
      const id = 'adventurer/'+life.id+'/'+life.life;
      return roster[id]?.[0] === (life.name || e.name) ? id : null;
    }
    const named = people.get(e.name);
    if (named) return named;
    if (e.kind==='casino' && e.name==='Floor Manager') {
      const key='extra/'+e.r+'/casino/casino-'+e.r+'/croupier';
      if (roster[key]) return key;
    }
    if (e.fieldId === 'reid') return 'person/reid-wagner';
    if (e.kind === 'guide' && !e.name) return 'person/tamsin';
    const species = e.inst?.art || e.inst?.lk || e.species || e.inst?.tpl || e.tpl;
    if (species && roster['encounter/'+species]) return 'encounter/'+species;
    const nativeId = e.fieldId || e.hid || (typeof e.id === 'string' && e.id);
    const base = e.sub === 'Study gallery' ? 'gallery/'+e.r :
      [e.r,e.kind,e.venueId || e.route || e.zone || 'world',e.side,slug(e.name)].filter(Boolean).join('/');
    for (const id of [e.castId,nativeId && 'extra/'+nativeId,'extra/'+base]) {
      if (!id || !Object.hasOwn(roster,id) || roster[id][16]) continue;
      if (id === 'extra/'+base && duplicates.has(id) && id !== e.castId) continue;
      if (id === e.castId || !e.name || roster[id][0] === e.name) return id;
    }
    return null;
  }
  // One guide per household, including while playing a supporting character.
  function tamsinArt(account) {
    const main=account?.slots?.[account.main];
    return (main?.app?.body ?? (main?.look ?? 0)%2)===1 ? 'tamsin-mariner' : 'tamsin';
  }
  function resolve(a,e) {
    const id = cast(e);
    const maleGuide=id==='person/tamsin' && e?.tamsinArt==='tamsin-mariner';
    const row = roster[id];
    const role = id ? null : sharedRole(e);
    const uniform = row || uniforms.get(role);
    const sex = maleGuide ? 'm' : row?.[1] || (a.combo > 5 ? 'w' : 'm');
    const shade = row?.[2] || palettes.skinTone(a.skinTone,a.skin);
    let cut = maleGuide ? 'loose' : row?.[3] || cutAliases[a.hairstyle] || (!a.hairstyle && sex === 'w' ? 'gathered' : 'loose');
    if (sex === 'm' && cut === 'braid') cut = 'gathered';
    const colors = row ? hairColors[row[4]] : a.hc || hairColors[1];
    const suit = suitName(a.armorGear || a.gear?.armor || uniform?.[7] || (role==='casino-host'?'ensemble-embroidered':null)) || outfits[(a.combo-1)%5] || 'tunic';
    const off = {20:'shield-wooden',21:'shield-kite',22:'shield-iron',23:'off-orb',24:'off-book'};
    const legacy = {weapon:off[a.wpn] || (a.wpn>=0 ? 'w'+a.wpn : null),
      shield:off[a.shield] || null,head:a.hat>=0 ? 'head-'+a.hat : null};
    const gear = {...legacy,...a.gear};
    if (uniform) {
      const [, , , , , , , ,head,cloak,right,left, , ,task] = uniform;
      const onTask = !task || (task === 'work' && (e.working || e.onDuty)) || (task === 'drill' && e.training);
      if (head!==undefined && !Object.hasOwn(a.gear||{},'head')) gear.head = head || null;
      if (!Object.hasOwn(a.gear||{},'cloak')) gear.cloak = cloak || null;
      if (!Object.hasOwn(a.gear||{},'weapon')) gear.weapon = onTask && right || null;
      if (!Object.hasOwn(a.gear||{},'shield')) gear.shield = left || null;
    }
    // The lesson supplies a temporary practice sword without changing
    // the NPC's actual inventory or its saved appearance.
    if (e && a.wpn===1 && a.wkind==='sword' && e.npcLook?.wpn<0 && !a.gear?.weapon) gear.weapon='w1';
    if (a.fishingPose) gear.weapon = gear.shield = null;
    if (gear.weapon?.startsWith('off-')) {
      gear.shield ||= gear.weapon;
      gear.weapon = null;
    }
    if (!gear.head && gear.relic==='dojo-8') gear.head='dojo-8';
    if (a.murderer || e?.humanStanding === 'murderer') gear.cloak = 'death-robe';
    const hat = suit === 'hood' || suit === 'death' ? 'head-3' : cap[gear.head] || 'none';
    const named = row?.[15] && (row[8]||null) === (gear.head||null) ? (maleGuide ? e.tamsinArt : id.slice(7)) : null;
    const look = {id,role,sex,shade,cut,colors,suit,hat,named,cloak:cloaks[gear.cloak] || null,
      dye:row?.[5] || a.cloth || null,trim:row?.[6] || null,metal:a.metal || null,
      armorPalette:a.armorMaterial?.palette || null,headPalette:a.headMaterial?.palette || null,
      right:asGear(gear.weapon),left:asGear(gear.shield),gear,build:row?.[12] ?? a.build ?? 0,
      height:row?.[13] ?? a.height ?? 1};
    look.key = JSON.stringify(look);
    return look;
  }
  const projections = {Portrait:0,S:1,SE:2,E:3,NE:4,N:5,NW:4,W:3,SW:2};
  const headPath = (look,cut) => 'folio/people/'+(look.sex === 'w' ? 'woman' : 'man')+'-'+look.shade+'-'+cut+'-'+look.hat+'.webp';
  function paths(look) {
    const files = [headPath(look,look.cut)];
    if (look.named) files.push('roster/images/turn-'+look.named+'.webp');
    if (look.cut !== 'bald' && !['head-1','head-3'].includes(look.hat) && look.colors?.[0] !== hairColors[1][0])
      files.push(headPath(look,'bald'));
    return files;
  }
  const rgb=value=>typeof value==='string' && /^#[0-9a-f]{6}$/i.test(value)
    ? [1,3,5].map(k=>parseInt(value.slice(k,k+2),16)) : null;
  const clamp=v=>Math.min(1,Math.max(0,v));
  function ramp(palette) {
    if(!palette) return null;
    const colors=[palette.shadow,palette.mid,palette.light].map(rgb);
    return colors.every(Boolean)?colors:null;
  }
  // Preserve W26 highlight rolloff and the authored contrast of each metal.
  function material(p,i,l,colors,amount) {
    const v=clamp((l-18)/190)*2, k=v<1?0:1;
    for(let q=0;q<3;q++) {
      const base=colors[k][q]+(colors[k+1][q]-colors[k][q])*(v-k);
      const shade=base*(.45+.55*clamp(l/27))+(255-base)*clamp((l-210)/46);
      p[i+q]+=(shade-p[i+q])*amount*.93;
    }
  }
  function colorGarment(frame,m,look) {
    const metal=['chain','plate','knight','sunburst','gothic','milanese'].includes(look.suit);
    const leather=['leather','studded'].includes(look.suit);
    const robe=['robe','hood'].includes(look.suit);
    const linen=look.suit==='work',courier=look.suit==='courier';
    const colors=ramp(look.armorPalette || (metal && look.metal ? palettes.dyePalette(look.metal) : null));
    const tint=rgb(look.dye);
    if (look.suit==='death' || (metal||leather ? !colors : !tint&&!colors)) return;
    const {width:w,height:h,data:p}=frame;
    const start=linen?.064:.13, end=robe?.888:metal?.81:linen?.65:courier?.59:.443;
    // Keep the original normalized comparison, including fractional pose offsets.
    for(let y=0;y<h;y++) {
      const v=(y-m.y)/m.bodyHeight;
      if (v<start || v>end) continue;
      for(let x=0,i=y*w*4;x<w;x++,i+=4) {
        if (p[i+3]<20) continue;
        const u=Math.abs(x-m.x)/m.bodyHeight;
        if (!linen && v<.194 && u<.064) continue;
        const r=p[i],g=p[i+1],b=p[i+2],l=.27*r+.59*g+.14*b;
        const skin=r-b>36 && r-g>18 && g-b>6;
        if (tint && (linen || courier)) {
          // W26 canvas is warm ivory, not the neutral grey of the tunic.
          // Keep the deep leather belt, shoulder strap and the exposed arms.
          const shoulder=linen?1:clamp((v-.112)*28);
          const hue=linen ? clamp((66-r+g)/20)*clamp((97-r+b)/28)*clamp((l-66)/32) :
            clamp((21-r+g)/13)*clamp((51-r+b)/22);
          const skinHold=!linen ? 0 : ((v>.31 && u>.084) || v>.48) ? clamp((r-g-19)/15)*clamp((r-2*g+b+1)/13) : clamp((r-g-31)/12)*clamp((r-2*g+b-10)/10);
          const area=shoulder*hue*(1-skinHold);
          for(let q=0;q<3;q++) {
            const dye=linen ? .208+tint[q]/331 : .104+tint[q]/102;
            p[i+q]+=area*(l*dye-p[i+q]);
          }
          continue;
        }
        if (skin || r-b>47 || l>235 && !metal) continue;
        if (metal || leather) {
          const area=metal?clamp((39-r+b)/16):clamp((r-b-8)/15)*clamp((44-r+b)/15);
          if (area) material(p,i,l,colors,area);
        } else {
          // Warm areas are the skin, belt, hair, toggles and braid. Restrict
          // dye to cool or neutral woven areas, leaving embroidery legible.
          const area=clamp((b-r+32)/20)*clamp((229-l)/48)*clamp((l-18)/24);
          if (tint) {
            for(let q=0;q<3;q++) p[i+q]+=area*(l*(.26+tint[q]/136)-p[i+q]);
          } else material(p,i,l,colors,area);
        }
      }
    }
  }
  function finish(canvas,look,heading,options={}) {
    const g=canvas.getContext('2d'), frame=g.getImageData(0,0,canvas.width,canvas.height);
    const m=measure(frame,heading,options);
    if (!m) return false;
    colorGarment(frame,m,look);
    g.putImageData(frame,0,0);
    return true;
  }
  function crown(out,look) {
    const colors=ramp(look.headPalette);
    if (!colors || !['steel','head-5'].includes(look.hat)) return;
    const g=out.getContext('2d'),frame=g.getImageData(0,0,256,320),p=frame.data;
    for(let i=0;i<p.length;i+=4) {
      const r=p[i],green=p[i+1],b=p[i+2],l=.27*r+.59*green+.14*b;
      if (p[i+3]<24 || i/1024>178 || r-b>24 || l<38) continue;
      material(p,i,l,colors,clamp((28-r+b)/15));
    }
    g.putImageData(frame,0,0);
  }
  const cache = new Map();
  const blank = (width,height) => Object.assign(document.createElement('canvas'),{width,height});
  // head() is private to a synchronous apply(). Only recycle derived
  // projections after eviction. The shaved comparison never enters cache.
  const spareHeads = new Map();
  let dyeControl;
  function headCanvas(w,h,control=false) {
    const key=w+'x'+h;
    const out=control?dyeControl:spareHeads.get(key);
    if(!out)return blank(w,h);
    if(!control)spareHeads.delete(key);
    const g=out.getContext('2d');
    if(!g||g.isContextLost?.())return blank(w,h);
    if(g.reset)g.reset();else out.width=w;
    return out;
  }
  function cell(source,index,control=false) {
    const out = headCanvas(256,320,control);
    out.getContext('2d').drawImage(source,(index%3)*256,Math.floor(index/3)*320,256,320,0,0,256,320);
    return out;
  }
  function dyeHair(out,control,colors) {
    // Isolate the difference against the identical shaved skull and headwear.
    // Exclude small codec deltas on the face and the edge of the hat.
    const g = out.getContext('2d'), frame = g.getImageData(0,0,256,320);
    const base = control.getContext('2d').getImageData(0,0,256,320).data;
    const dyed = new Uint8ClampedArray(frame.data);
    palettes.tintStrands(dyed,colors);
    const p = frame.data;
    for (let i=0;i<p.length;i+=4) {
      if (!p[i+3]) continue;
      const delta = Math.max(Math.abs(p[i+3]-base[i+3]),Math.abs(p[i]-base[i]),Math.abs(p[i+1]-base[i+1]),Math.abs(p[i+2]-base[i+2]));
      const t = Math.min(1,Math.max(0,(delta-14)/22));
      for (let c=0;c<3;c++) p[i+c] += (dyed[i+c]-p[i+c])*t;
    }
    g.putImageData(frame,0,0);
  }
  function measure(frame,heading,seat={}) {
    const {width:w,height:h,data:p} = frame;
    const [l,t,r,b] = seat.bounds || [0,0,w,h];
    const front = projections[heading] === 1 || projections[heading] === 5;
    const minRun=Math.max(3,(seat.bodyHeight || (b-t)*.68)*.054);
    let top=b,bottom=t,first;
    scan: for (let y=t;y<b;y++) {
      let run=0;
      for (let x=l;x<r;x++) {
        if (p[(y*w+x)*4+3]<105) {run=0;continue;}
        top=Math.min(top,y);
        bottom=y;
        run++;
        if (!first && run >= minRun) {
          let end=x;
          while(end+1<r && p[(y*w+end+1)*4+3]>=105) end++;
          first={x:(x-run+1+end)/2,y};
          // Only poses without a registered height need the lowest opaque row.
          if (seat.bodyHeight) break scan;
        }
      }
    }
    if (!first) return null;
    const height=seat.bodyHeight || bottom-top+1;
    const size=seat.h || height*(heading==='Portrait'?.142:front?.182:.175);
    const y=seat.y ?? Math.max(top,first.y-size*.10);
    // Use crown runs above shoulder level. Hands and tools can cross the
    // row, so accept only contiguous runs near the expected skull.
    const guess=seat.x ?? first.x;
    let total=0,n=0;
    for (let j=Math.ceil(y+.12*size);j<y+.51*size;j++) {
      let a=Math.round(guess),z=a;
      if (p[(j*w+a)*4+3]<95) continue;
      while(a>l && p[(j*w+a-1)*4+3]>95) a--;
      while(z+1<r && p[(j*w+z+1)*4+3]>95) z++;
      if (z-a > size*.38 && z-a < size*1.15) {total+=(a+z)/2;n++;}
    }
    return {x:seat.x ?? (n ? total/n : guess),y,h:size,bodyHeight:height,angle:seat.angle || 0};
  }
  function namedHead(image,index,heading,name) {
    const out=headCanvas(248,344),g=out.getContext('2d');
    g.drawImage(image,(index-1)*248,0,248,344,0,0,248,344);
    const frame=g.getImageData(0,0,248,344);
    const seat=measure(frame,heading);
    if (!seat) return null;
    // Preserve the entire head, including facial hair and spectacles.
    const plume=name==='scrivener-hale-quarto';
    const beard=['old-pell-marrow','oswin-gale'].includes(name) && index<=3;
    // W33 Hale Quarto has an asymmetric plume and a raised crown.
    // The two long beards continue below the jaw to the chest.
    const x=plume?[129,126,123,124,124][index-1]:seat.x;
    const y=seat.y+(plume?15:0),h=seat.h;
    const p=frame.data;
    for (let i=0;i<p.length;i+=4) {
      const v=(Math.floor(i/992)-y)/h, u=Math.abs((i/4%248)-x)/h;
      let fade=Math.min(1,(1.09-v)*14,((plume?.95:.6)-u-Math.max(0,v-.62)*(plume?1.3:.62))*24);
      if (beard && v>.68 && v<2.1) {
        const dx=(i/4%248-x)/h;
        const center=[0,.19,.43][index-1]+[.03,.09,.04][index-1]*(v-1);
        const edge=.23-Math.max(0,v-1)*.13;
        const strand=Math.min(1, (edge-Math.abs(dx-center))*30, ((index===3?1.67:2.00)-v)*10);
        fade=Math.max(fade,strand);
      }
      p[i+3]*=Math.max(0,fade);
    }
    g.putImageData(frame,0,0);
    return {image:out,x,y,h};
  }
  function head(look,heading) {
    const index=projections[heading];
    const useNamed=index>0 && look.named;
    const files=paths(look);
    const key=[index,...files,look.colors,JSON.stringify(look.headPalette)].join('|');
    if (cache.has(key)) return cache.get(key);
    // A named field face comes entirely from its turn sheet. The portrait
    // and the entry check still need the full list from paths().
    const namedOnly=useNamed&&!CharacterBank.legacyImages;
    const images=(namedOnly?[files[1]]:files).map(file=>CharacterBank.image(file));
    if (images.some(im=>!im)) return null;
    let projection;
    if (useNamed) projection=namedHead(images[namedOnly?0:1],index,heading,look.named);
    else {
      const tinted = images.length > (look.named?2:1);
      const isolated=tinted || (look.headPalette && ['steel','head-5'].includes(look.hat));
      const out=isolated ? cell(images[0],index) : images[0];
      if (tinted) {
        dyeControl=cell(images.at(-1),index,true);
        dyeHair(out,dyeControl,look.colors);
      }
      if (isolated) crown(out,look);
      // Native W26 seat in each 256 x 320 cell. The collar height changes
      // with elevation, never with cut, hair color or cap.
      projection={image:out,x:128,y:88,index:isolated?null:index,h:look.sex==='w'?134:144};
    }
    // Bank owns the large source pages and their memory budget. Retain
    // only the derived single-projection canvases.
    if (projection?.index==null) {
      if (cache.size>=40) {
        const [oldKey,old]=cache.entries().next().value;
        cache.delete(oldKey);
        if(old){
          const c=old.image,id=c.width+'x'+c.height;
          if(spareHeads.has(id))c.width=0;
          else spareHeads.set(id,c);
        }
      }
      cache.set(key,projection);
    }
    return projection;
  }
  function paintSkin(frame,seat,look,heading) {
    if (look.shade==='standard') return;
    const {width:w,data:p}=frame;
    const mask=new Uint8ClampedArray(p.length);
    // The warm edge through the neck, wrists and hands is separate from
    // the already painted whole face. Keep leather, trim and boots.
    for (let i=0;i<p.length;i+=4) {
      if (p[i+3]<20) continue;
      const y=(Math.floor(i/4/w)-seat.y)/seat.bodyHeight;
      const x=Math.abs(i/4%w-seat.x)/seat.bodyHeight;
      const neck=y>=.10 && y<.24 && x<.075;
      if (seat.armedAction) {
        // Registered palms cross the shirt and rise above the brow. Include
        // their warm pixels even when the projected wrist crosses the belt.
        const r=p[i],g=p[i+1],b=p[i+2];
        if(r<76||r-g<11||g-b<4||r-b<24||g-b>(r-g)*1.65)continue;
        const dx=i/4%w,dy=Math.floor(i/4/w),radius=seat.bodyHeight*.076;
        const near=([a,b])=>(dx-a)**2+(dy-b)**2<radius*radius;
        const palm=seat.grips.some(near)||seat.free&&near(seat.free);
        const arm=y<.66 && (y>.27||x>.105) && (x>.07||y<.405||r>130) &&
          (r-g>22&&g-b>8||r>154);
        if(!neck&&!palm&&!arm)continue;
        mask[i]=96;mask[i+3]=255;
        continue;
      }
      if (y<.10 || y>.66 || !neck && (y<.28 || x<.06 && y>.37)) continue;
      // W23 has fixed lowered palms. Restrict the arm mask to that
      // silhouette so warm embroidery, the belt and trousers keep their paint.
      if(heading==='Portrait'&&!neck){
        const u=x/(1+.075*(look.build||0));
        const forearm=y>=.345&&y<.405&&u>.118&&u<.211;
        const palm=y>=.405&&y<.492&&u>.083&&u<.232;
        if(!forearm&&!palm)continue;
      }
      const r=p[i],green=p[i+1],b=p[i+2];
      if (look.suit==='work' && (r-green<38 || r-green<(green-b)*1.35)) continue;
      if (r>83 && r-b>37 && r-green>19 && green-b>6 && green-b<(r-green)*1.32) {
        mask[i]=96;
        mask[i+3]=255;
      }
    }
    palettes.tintPixels(p,mask,{combo:look.sex==='w'?6:1,skinTone:look.shade},false);
  }
  // Source pixels in a 384 x 376 W33 activity cell. The topmost opaque
  // run is a foot on a prone body and a hand during the rescue gesture.
  function activitySeat(look,heading,seat) {
    const {activity,phase}=seat;
    const d=projections[heading]-1, female=look.sex==='w';
    const sign=heading.includes('W')?-1:1;
    let a;
    if (activity==='fall' && phase>=2) {
      const last=phase===3;
      if (last) a=female ? [[191,299],[216,293],[258,285],[230,261],[204,259]] :
        [[192,297],[226,284],[262,274],[238,251],[192,235]];
      else a=female ? [[191,226],[230,211],[223,211],[267,210],[229,210]] :
        [[188,224],[240,222],[262,223],[267,212],[204,206]];
      const tunic=['tunic','work','courier','embroidered'].includes(look.suit);
      if (female && !last) {
        // The two hands and hooded shoulders are appreciably lower in
        // this projection than on the plate and mail controls.
        a=tunic?[[187,239],[224,235],[226,234],[266,220],[223,224]]:
          [[191,226],[230,224],[223,224],[267,216],[229,218]];
      }
      if (last && female) a[4]=[205,244];
      if (!last && !female) a[4]=[204,216];
      const h=female?44:49;
      const angle=[0,.16,.42,.24,0][d]*sign*(last?1:.55);
      return {...seat,x:192+sign*(a[d][0]-192)+Math.sin(angle)*h/2,
        y:a[d][1]-h/2,h,angle,overlay:true,visible:d===4?.53:d===3?.69:1.1};
    }
    if (activity==='rescue' && (phase===1 || phase===2)) {
      a=female ? [181,177,194,197,207] : [179,174,177,192,201];
      return {...seat,x:192+sign*(a[d]-192),y:(female?112:102)-(d>1?5:0),h:female?44:49,overlay:true};
    }
    if (activity==='swim') return {...seat,h:female?49:53,overlay:true};
    return seat;
  }
  // Remove original loose hair only where it extends into empty space
  // behind the moving neck. A neutral metal or cloth edge stops the cut.
  function trailingHair(frame,m,heading) {
    const d=projections[heading];
    if (d!==3) return;
    const side=heading.includes('W')?1:-1;
    const {x,y,h}=m;
    const p=frame.data;
    for (let j=Math.max(0,Math.floor(y+h*.28));j<Math.min(frame.height,y+h*1.64);j++) {
      const v=(j-y)/h;
      const edge=v<.85?.46:.48+(v-.85)*.35;
      for(let k=Math.round(h*1.58);k>h*edge;k--) {
        const i=Math.round(x+k*side);
        if (i<0||i>=frame.width) continue;
        const q=(j*frame.width+i)*4;
        if(p[q+3]<16) continue;
        const r=p[q],g=p[q+1],b=p[q+2];
        if (p[q+3]>90 && (r-g<4 || g-b<0 || r>182 || r-b>78)) break;
        p[q+3]=0;
      }
    }
  }
  // W33 supplies complete unarmed turns for both Marigold guides. Keep
  // the rope, satchel and collar on their original paintings at rest.
  function guideTurn(g,look,heading,frame,turn) {
    const {width:w,height:h,data:p}=frame;
    let bottom=h-1,top=0;
    const occupied=y=>{for(let x=0;x<w;x++) if(p[(y*w+x)*4+3]>120) return true;return false};
    while(bottom>0 && !occupied(bottom))bottom--;
    while(top<bottom && !occupied(top))top++;
    const scale=(bottom-top+1)/(look.sex==='w'?282:300);
    const index=projections[heading]-1;
    g.save();
    g.resetTransform();
    g.clearRect(0,0,w,h);
    g.translate(w/2,bottom+1);
    g.scale(heading.includes('W')?-scale:scale,scale);
    g.drawImage(turn,index*248,0,248,344,-124,-335,248,344);
    g.restore();
  }
  // The W33 Tamsin coil follows the shoulder on all five elevations.
  // These are per-projection outlines in the named sheet, including the
  // hollow between the two sides of the loop in profile.
  const coil=[
    [124,54,[80,112,87,100,97,94,108,99,115,124,112,150,105,162,97,163,101,140,102,127,96,112,88,107]],
    [370,54,[325,123,328,110,335,102,344,99,356,103,368,117,372,138,367,157,357,164,349,163,357,146,357,130,351,119,339,112,331,115]],
    [622,54,[590,149,588,129,594,113,604,103,615,99,629,104,640,116,647,132,645,149,638,162,634,153,637,133,631,120,619,115,608,119,601,135,601,151,605,160,596,162]],
    [871,54,[861,162,856,144,857,125,865,110,879,100,889,101,902,111,902,120,892,115,883,118,874,130,869,151,870,163]],
    [1117,54,[1128,165,1123,147,1125,122,1133,104,1144,96,1154,104,1146,108,1139,124,1136,143,1138,162]]
  ];
  // Separate trim for the mariner's higher, more compact coil.
  const marinerCoil=[
    [124,54,[89,115,93,105,101,98,110,103,117,119,117,137,111,150,101,150,105,131,102,115,96,110]],
    [372,54,[329,117,335,105,346,99,358,104,369,119,370,137,362,152,352,150,357,131,349,114,340,111]],
    [620,54,[595,143,591,127,594,112,606,102,619,99,632,107,644,125,643,143,636,153,634,133,627,116,616,112,605,119,602,134,606,146]],
    [868,54,[858,151,856,131,862,113,877,101,887,104,894,114,882,111,874,119,868,137,868,152]],
    [1116,54,[1126,151,1123,139,1125,119,1131,105,1142,100,1150,106,1141,111,1136,126,1136,149]]
  ];
  function tamsinCoil(g,heading,m,turn,named) {
    const [u,v,points]=(named==='tamsin-mariner'?marinerCoil:coil)[projections[heading]-1];
    const sign=heading.includes('W')?-1:1;
    const scale=m.bodyHeight*.86/282;
    g.save();
    g.resetTransform();
    g.translate(m.x-[0,0,0,2,2,0][projections[heading]]*sign*(m.bodyHeight/182),m.y+m.bodyHeight*.021);
    g.scale(sign*scale,scale);
    g.translate(-u,-v);
    g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();
    g.clip();
    g.drawImage(turn,0,0);
    g.restore();
  }
  // Transfer a clear fold from immediately below any hair baked across
  // the shoulder. Keep skin, belt and the transparent outer edge intact.
  function clearLocks(frame,m,look) {
    if (look.sex!=='w' || !['work','courier','tunic','embroidered'].includes(look.suit)) return;
    const {width:w,height:h,data:p}=frame;
    const H=m.bodyHeight, max=Math.min(h,Math.ceil(m.y+.291*H));
    for(let y=Math.max(0,Math.floor(m.y+.135*H));y<max;y++){
      for(let x=Math.max(0,Math.floor(m.x-.092*H));x<Math.min(w,m.x+.092*H);x++){
        const i=(y*w+x)*4;
        if(p[i+3]<85 || p[i]>98 || p[i]-p[i+1]<6 || p[i]-p[i+2]>49) continue;
        const j=(Math.floor(m.y+.313*H+(y%5))*w+x)*4;
        if(p[j+3]<192 || p[j]-p[j+1]>36 || p[j]-p[j+2]>70 || p[j]<44) continue;
        const shadow=.78+.22*clamp((y-m.y-.17*H)/(.12*H));
        for(let q=0;q<3;q++)p[i+q]=p[j+q]*shadow;
      }
    }
  }
  function apply(canvas,look,heading,seat={}) {
    const deckhand=look.named==='tamsin'||look.named==='tamsin-mariner';
    const guide=!look.right && !look.left && ((deckhand && look.suit==='work') || (look.named==='reid-wagner' && look.suit==='courier'));
    const travel=guide && ['turn','walk','run'].includes(seat.activity);
    const turn=travel && CharacterBank.image('roster/images/turn-'+look.named+'.webp');
    if (travel && !turn) return false;
    const projection=head(look,heading);
    if (!projection) return false;
    const g=canvas.getContext('2d');
    const frame=g.getImageData(0,0,canvas.width,canvas.height);
    if (turn && seat.activity==='turn') {
      guideTurn(g,look,heading,frame,turn);
      return true;
    }
    seat=activitySeat(look,heading,seat);
    const m=seat.h && Number.isFinite(seat.x) && Number.isFinite(seat.y) ?
      {...seat,bodyHeight:seat.bodyHeight || seat.h*5.6} : measure(frame,heading,seat);
    if (!m) return true;
    if (['turn','walk','run'].includes(seat.activity)) clearLocks(frame,m,look);
    if (!seat.skinPainted && !seat.skipFinish && !seat.overlay) colorGarment(frame,m,look);
    if (!seat.skinPainted) paintSkin(frame,m,look,heading);
    // The regular gait and armed renderers already compose the fitted cloak.
    // Give the remaining painted poses the same mantle using their own torso fit.
    if (look.cloak === 'mark' && seat.markMantle &&
        !CharacterArmed.markMantle(frame, m, look, heading, seat.markMantle)) return false;
    const {x,y,h}=m,angle=m.angle||0;
    // Save the already tinted near hand before applying the head. A source
    // sheet stamp here would reintroduce the original skin and hair.
    const foreground=[];
    if(seat.grips)for(const [u,v] of seat.grips){
      if(Math.abs(u-x)>h*1.45||v>y+1.5*h)continue;
      const rear=heading==='NW'||heading==='N'||heading==='NE';
      // Preserve the contact patch at the string even on a rear draw,
      // where the rest of the hand is correctly hidden by the head.
      const r=rear&&v>=y+h*.35?5:Math.ceil(h*.31);
      const patch=blank(r*2,r*2),ctx=patch.getContext('2d');
      ctx.putImageData(frame,r-Math.round(u),r-Math.round(v));
      foreground.push({patch,u:Math.round(u),v:Math.round(v),r});
    }
    const cos=Math.cos(angle),sin=Math.sin(angle);
    if (!seat.headless && !seat.overlay) {
      if (look.sex==='w' && heading!=='Portrait' && seat.activity!=='run' &&
          seat.armedAction!=='run' && seat.armedAction!=='action') trailingHair(frame,m,heading);
      const p=frame.data,w=frame.width;
      const rear=projections[heading]>=4;
      for(let j=Math.max(0,Math.floor(y-h*.32));j<Math.min(frame.height,y+h*1.3);j++) {
        for(let i=Math.max(0,Math.floor(x-h*1.4));i<Math.min(w,x+h*1.4);i++) {
          const k=(j*w+i)*4;
          if(!p[k+3]) continue;
          const v=((j-y)*cos-(i-x)*sin)/h;
          const u=Math.abs(((i-x)*cos+(j-y)*sin)/h);
          // Leave the supporting collar and taper into the nape.
          if (v<-.17 || u>(seat.activity==='run'?.47:.65)) continue;
          if(seat.raised){
            const [a,b]=seat.raised,[u0,v0]=seat.grips[0],dx=u0-a,dy=v0-b;
            const t=clamp(((i-a)*dx+(j-b)*dy)/(dx*dx+dy*dy||1));
            if((i-a-dx*t)**2+(j-b-dy*t)**2<(look.sex==='w'?9:12)**2)continue;
          }
          const seam=(rear?.68:.74)-Math.max(0,u-.23)*.44;
          const fade=Math.min(1,Math.max(0,(v-seam+.08)*12));
          p[k+3]*=fade;
        }
      }
    }
    if (!seat.skinPainted || !seat.headless) g.putImageData(frame,0,0);
    if (turn && deckhand) tamsinCoil(g,heading,m,turn,look.named);
    // getImageData and putImageData operate in device pixels. The source
    // crop can leave its westward reflection on the context. Applying it
    // twice puts the replacement neck on the opposite side of the cell.
    g.save();
    g.resetTransform();
    if (seat.s && projection.index!=null && !heading.includes('W') && !angle) {
      const i=projection.index, s=seat.s;
      g.drawImage(projection.image,i%3*256,Math.floor(i/3)*320,256,320,x-64*s,y-44*s,128*s,160*s);
      g.restore();
      return true;
    }
    g.translate(x,y);
    g.rotate(angle);
    if (seat.visible) {
      g.beginPath();g.rect(-2*h,-h,4*h,(1+seat.visible)*h);g.clip();
    }
    const scale=seat.s && !look.named ? seat.s/2 : h/projection.h;
    g.scale(heading.includes('W')?-1:1,1);
    const {image,index}=projection;
    if (index!=null) g.drawImage(image,index%3*256,Math.floor(index/3)*320,256,320,-128*scale,-88*scale,256*scale,320*scale);
    else g.drawImage(image,-projection.x*scale,-projection.y*scale,image.width*scale,image.height*scale);
    g.restore();
    for(const {patch,u,v,r} of foreground){
      g.save();g.resetTransform();g.beginPath();g.arc(u,v,r,0,2*Math.PI);g.clip();
      g.drawImage(patch,u-r,v-r);g.restore();
    }
    return true;
  }
  const riders=new WeakMap();
  function rider(sheet,look,fr,heading) {
    if (!sheet) return null;
    let cells=riders.get(sheet);
    if (!cells) riders.set(sheet,cells=new Map());
    const key=[look.key,fr.x,fr.y,heading].join('|');
    if (cells.has(key)) return cells.get(key);
    const out=blank(288,288);
    out.getContext('2d').drawImage(sheet,fr.x,fr.y,288,288,0,0,288,288);
    if (!apply(out,look,heading,{bodyHeight:240,rider:true,markMantle:'seated'})) return null;
    if (cells.size>=32) cells.delete(cells.keys().next().value);
    cells.set(key,out);
    return out;
  }
  return {resolve,paths,apply,measure,item,rider,finish,tamsinArt};
})();
if (typeof module !== 'undefined') module.exports = CharacterIdentity;
